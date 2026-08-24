/**
 * database.config.ts
 *
 * Configures the Neon serverless Postgres connection pool.
 *
 * Key responsibilities:
 *  1. Opens a pooled connection to Neon using the DATABASE_URL secret.
 *  2. Injects the RLS session variables (app.current_user_id,
 *     app.current_user_role) before every query so Postgres RLS
 *     policies can enforce tenant isolation at the database layer.
 *  3. Exposes a typed query helper used by all repository classes.
 *
 * Architecture note:
 *  The connection string is resolved from VaultConfig (AWS Secrets
 *  Manager in production, .env in development) — never hardcoded here.
 */

import postgres, { Sql, TransactionSql } from 'postgres';
import { VaultConfig, QalNetSecrets } from './vault.config';

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

/** Session context injected into every Postgres connection before a query. */
export interface RlsContext {
    userId: string;
    userRole: 'participant' | 'host' | 'admin';
}

/** A scoped query function — either a top-level pool or an open transaction. */
export type QueryScope = Sql | TransactionSql;

// ---------------------------------------------------------------------------
// Module-level singleton
// ---------------------------------------------------------------------------

let _sql: Sql | null = null;

/**
 * Returns the initialised postgres.js connection pool.
 * Lazily created on first call and reused for the lifetime of the process.
 *
 * Must be called AFTER VaultConfig.load() has been awaited in main.ts.
 */
export function getPool(): Sql {
    if (_sql) return _sql;

    const url = process.env._DB_URL_CACHE; // set by initDatabase()
    if (!url) {
        throw new Error(
            '[DatabaseConfig] getPool() called before initDatabase(). ' +
            'Call initDatabase() once at application bootstrap.',
        );
    }

    _sql = postgres(url, {
        // Neon recommends a modest pool size for serverless workloads
        max: 10,
        idle_timeout: 300,  // seconds before an idle connection is closed
                            // (kept high so the pooler stays warm and the
                            // frequent cold-starts/ETIMEDOUTs are avoided)
        max_lifetime: 1800, // seconds before a connection is recycled (30 min)
        connect_timeout: 60, // raised from 10s — Neon pooler can take up to ~30s on cold start

        // SSL — defer to the connection string flags (sslmode + channel_binding)
        // Setting ssl:'require' here conflicts with channel_binding=require on the pooler.
        // Local Postgres servers don't support SSL — skip it for localhost connections.
        ssl: /^postgres(ql)?:\/\/[^@/]*@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url)
            ? false
            : { rejectUnauthorized: false },

        // Log unexpected connection closures (pool reconnects automatically
        // on the next query)
        onclose: (connId) =>
            console.warn(`[DatabaseConfig] Connection ${connId} closed.`),

        // Automatically parse numeric columns as JS numbers
        // (Postgres returns NUMERIC as strings by default)
        types: {
            numeric: {
                to: 0,
                from: [1700],
                serialize: (x: number) => String(x),
                parse: (x: string) => parseFloat(x),
            },
        },

        // Log slow queries in development for performance visibility
        onnotice: process.env.NODE_ENV !== 'production'
            ? (notice) => console.debug('[PG Notice]', notice.message)
            : undefined,
    });

    return _sql;
}

/**
 * Bootstrap function called once in main.ts.
 * Resolves the DATABASE_URL from VaultConfig and warms the pool.
 *
 * The warm-up probe is retried with backoff so a slow Neon pooler cold start
 * (or a transient network blip) does not crash the process on first attempt.
 */
export async function initDatabase(): Promise<void> {
    const secrets: QalNetSecrets = await VaultConfig.load();

    // Cache the URL in process.env so getPool() can access it synchronously
    process.env._DB_URL_CACHE = secrets.DATABASE_URL;

    // Warm the pool with a lightweight probe — retry up to 6 times with
    // exponential backoff (max 10 s per attempt). This tolerates a transient
    // DNS blip or a Neon cold-start without crashing the process.
    const sql = getPool();
    const maxAttempts = 6;
    let lastError: unknown;

    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
        try {
            await sql`SELECT 1`;
            console.log('[DatabaseConfig] Neon connection pool initialised.');

            // Auto-apply critical missing columns/tables on startup.
            // Uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS so it is safe
            // to run repeatedly — idempotent and non-destructive.
            await autoMigrate(sql);
            return;
        } catch (err) {
            lastError = err;
            if (attempt < maxAttempts) {
                const delayMs = Math.min(attempt * 2000, 10_000);
                console.warn(
                    `[DatabaseConfig] Warm-up probe failed (attempt ${attempt}/${maxAttempts}). ` +
                    `Retrying in ${delayMs}ms…`,
                );
                await new Promise((resolve) => setTimeout(resolve, delayMs));
            }
        }
    }

    const detail =
        lastError instanceof Error ? ` Last error: ${lastError.message}` : '';
    throw new Error(
        '[DatabaseConfig] Unable to connect to Neon after multiple attempts. ' +
        'Check that outbound TCP 5432 is reachable from this network and that ' +
        'DATABASE_URL points to the correct pooled endpoint.' + detail,
    );
}

// ---------------------------------------------------------------------------
// RLS Context Injection
// ---------------------------------------------------------------------------

/**
 * Wraps a database operation with RLS session variable injection.
 *
 * Before running `operation`, it sets:
 *   SET LOCAL app.current_user_id  = '<userId>';
 *   SET LOCAL app.current_user_role = '<userRole>';
 *
 * These are read by the current_user_id() and current_user_role()
 * Postgres functions that power the RLS isolation policies.
 *
 * Use this for every query that touches RLS-protected tables
 * (users, wallets, payments).
 *
 * Example:
 *   const rows = await withRlsContext(
 *     { userId: jwt.sub, userRole: jwt.role },
 *     (sql) => sql`SELECT * FROM payments WHERE user_id = ${jwt.sub}`
 *   );
 */
export async function withRlsContext<T>(
    context: RlsContext,
    operation: (sql: QueryScope) => Promise<T>,
): Promise<T> {
    const sql = getPool();

    return sql.begin(async (tx) => {
        // SET LOCAL scopes the variable to this transaction only —
        // it is automatically cleared when the transaction ends.
        await tx`SELECT set_config('app.current_user_id',  ${context.userId},   true)`;
        await tx`SELECT set_config('app.current_user_role', ${context.userRole}, true)`;

        return operation(tx);
    }) as Promise<T>;
}

/**
 * Wraps a database operation with Admin-level RLS context.
 * Used for admin-only operations (fee config updates, CRB flagging, etc.)
 */
export async function withAdminContext<T>(
    adminId: string,
    operation: (sql: QueryScope) => Promise<T>,
): Promise<T> {
    return withRlsContext({ userId: adminId, userRole: 'admin' }, operation);
}

/**
 * Raw transaction helper for the payment double-prevention pipeline.
 * Gives the caller a TransactionSql so they can issue
 * SELECT ... FOR UPDATE and commit/rollback explicitly.
 *
 * Example:
 *   await inTransaction(context, async (tx) => {
 *     const [payment] = await tx`
 *       SELECT * FROM payments WHERE id = ${id} FOR UPDATE
 *     `;
 *     // ... validate and update
 *   });
 */
export async function inTransaction<T>(
    context: RlsContext,
    operation: (tx: TransactionSql) => Promise<T>,
): Promise<T> {
    const sql = getPool();

    return sql.begin(async (tx) => {
        await tx`SELECT set_config('app.current_user_id',  ${context.userId},   true)`;
        await tx`SELECT set_config('app.current_user_role', ${context.userRole}, true)`;

        return operation(tx);
    }) as Promise<T>;
}

/**
 * Gracefully closes the connection pool.
 * Called in application shutdown hooks.
 */
export async function closeDatabase(): Promise<void> {
    if (_sql) {
        await _sql.end();
        _sql = null;
        console.log('[DatabaseConfig] Neon connection pool closed.');
    }
}

// ---------------------------------------------------------------------------
// Auto-Migration (idempotent)
// ---------------------------------------------------------------------------

/**
 * Runs critical idempotent DDL statements on startup so the backend never
 * crashes because a column or table from migrations 008/009 is missing.
 *
 * Every statement uses IF NOT EXISTS / ADD COLUMN IF NOT EXISTS so it is
 * safe to run on every boot — no-op when the schema is already up to date.
 */
async function autoMigrate(sql: Sql): Promise<void> {
    try {
        // Migration 008: login lockout columns
        await sql.unsafe(`
            ALTER TABLE users
                ADD COLUMN IF NOT EXISTS failed_login_attempts INTEGER NOT NULL DEFAULT 0,
                ADD COLUMN IF NOT EXISTS lockout_stage         INTEGER NOT NULL DEFAULT 0,
                ADD COLUMN IF NOT EXISTS locked_until          TIMESTAMPTZ
        `);
        await sql.unsafe(`
            CREATE INDEX IF NOT EXISTS idx_users_locked_until
                ON users (locked_until) WHERE locked_until IS NOT NULL
        `);

        // Migration 009: pin_reset_codes table + fayda_id_hash column
        await sql.unsafe(`
            CREATE TABLE IF NOT EXISTS pin_reset_codes (
                id          UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
                phone       VARCHAR(20) NOT NULL,
                purpose     VARCHAR(32) NOT NULL DEFAULT 'pin_reset',
                code_hash   VARCHAR(64) NOT NULL,
                expires_at  TIMESTAMPTZ NOT NULL,
                attempts    INTEGER     NOT NULL DEFAULT 0,
                consumed_at TIMESTAMPTZ,
                created_at  TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP
            )
        `);
        await sql.unsafe(`
            CREATE INDEX IF NOT EXISTS idx_pin_reset_codes_phone_active
                ON pin_reset_codes (phone, created_at DESC)
                WHERE consumed_at IS NULL
        `);
        await sql.unsafe(`
            ALTER TABLE users
                ADD COLUMN IF NOT EXISTS fayda_id_hash VARCHAR(64)
        `);

        // Migration 018: activated_at anchors the first lottery window of
        // each Equb (see tasks/lottery.task.ts).
        await sql.unsafe(`
            ALTER TABLE equb_groups
                ADD COLUMN IF NOT EXISTS activated_at TIMESTAMPTZ
        `);
        await sql.unsafe(`
            UPDATE equb_groups
            SET activated_at = updated_at
            WHERE activated_at IS NULL
              AND status IN ('active', 'completed')
        `);
        await sql.unsafe(`
            CREATE INDEX IF NOT EXISTS idx_users_fayda_id_hash
                ON users (fayda_id_hash) WHERE fayda_id_hash IS NOT NULL
        `);

        console.log('[DatabaseConfig] Auto-migration complete.');
    } catch (err) {
        // Non-fatal — log and continue. The endpoints that depend on
        // these columns will fail gracefully (the service/repository
        // layers catch column-not-found errors).
        console.warn('[DatabaseConfig] Auto-migration encountered issues:', err);
    }
}
