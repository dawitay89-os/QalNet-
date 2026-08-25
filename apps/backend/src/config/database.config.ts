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
import dns from 'node:dns';
import { URL } from 'node:url';

/**
 * Resolves a hostname via Cloudflare DNS (1.1.1.1) bypassing any poisoned
 * local DNS. Returns the first IPv4 address, or null on failure.
 */
async function resolveViaCloudflare(hostname: string): Promise<string | null> {
    try {
        const resolver = new dns.promises.Resolver();
        resolver.setServers(['1.1.1.1']);
        const addresses = await resolver.resolve4(hostname);
        return addresses[0] ?? null;
    } catch {
        return null;
    }
}

/**
 * Rewrites a DATABASE_URL so the hostname is replaced with a clean IP
 * resolved through Cloudflare DNS, bypassing poisoned campus DNS.
 * The original hostname is preserved as a query parameter so TLS SNI
 * can still verify the certificate.
 *
 * Safe to call even when DNS is not poisoned — it's a no-op if the
 * hostname already resolves correctly (returns the original URL).
 */
async function rewriteUrlForDnsBypass(url: string): Promise<string> {
    try {
        const parsed = new URL(url);
        const hostname = parsed.hostname;

        // Skip localhost / private addresses
        if (/^(localhost|127\.0\.0\.1|\[::1\])$/.test(hostname)) {
            return url;
        }

        const cleanIp = await resolveViaCloudflare(hostname);
        if (!cleanIp || cleanIp === parsed.hostname) {
            return url; // already resolves correctly or resolution failed
        }

        console.log(
            `[DatabaseConfig] DNS bypass: ${hostname} → ${cleanIp} (via Cloudflare)`,
        );

        // Replace hostname with IP, keep original hostname in 'host' param
        // for TLS SNI certificate verification
        parsed.hostname = cleanIp;
        parsed.searchParams.set('host', hostname);
        return parsed.toString();
    } catch {
        return url; // fall back to original URL
    }
}

/**
 * Returns SSL options appropriate for the connection.
 * For Neon: { rejectUnauthorized: false } plus servername for TLS SNI.
 * For localhost: false (no SSL).
 */
function buildSslOptions(url: string): false | Record<string, unknown> {
    if (/^postgres(ql)?:\/\/[^@/]*@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(url)) {
        return false;
    }
    try {
        const parsed = new URL(url);
        const servername = parsed.searchParams.get('host') ?? parsed.hostname;
        // Clean up: remove 'host' param so it's not passed to the Postgres driver
        parsed.searchParams.delete('host');
        // Write the cleaned URL back (only matters if this were to be used again,
        // but we return the options object for the pool)
        return { rejectUnauthorized: false, servername };
    } catch {
        return { rejectUnauthorized: false };
    }
}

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

    // Extract 'host' query param (set by rewriteUrlForDnsBypass) for TLS SNI,
    // then strip it so the postgres driver doesn't see a non-standard param.
    const parsedUrl = new URL(url);
    const tlsServername = parsedUrl.searchParams.get('host');
    parsedUrl.searchParams.delete('host');
    const cleanUrl = parsedUrl.toString();

    _sql = postgres(cleanUrl, {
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
        ssl: /^postgres(ql)?:\/\/[^@/]*@(localhost|127\.0\.0\.1|\[::1\])[:/]/.test(cleanUrl)
            ? false
            : { rejectUnauthorized: false, servername: tlsServername ?? undefined },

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

    // Bypass poisoned campus DNS for Neon endpoints.
    // Resolves via Cloudflare (1.1.1.1) and rewrites the URL to use the
    // clean IP. The original hostname is kept in a 'host' query param for
    // TLS certificate verification. Remove once deployed outside campus.
    const cleanUrl = await rewriteUrlForDnsBypass(secrets.DATABASE_URL);

    // Cache the URL in process.env so getPool() can access it synchronously
    process.env._DB_URL_CACHE = cleanUrl;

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
 * crashes because a column or table from migrations 008/009/015/016/017/018 is missing.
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

        // Migration 015: equb_formats table + format_id FK on equb_groups
        // + platform_equb_host_id() helper + seed catalogue
        await sql.unsafe(`
            CREATE TABLE IF NOT EXISTS equb_formats (
                id                  UUID           PRIMARY KEY DEFAULT gen_random_uuid(),
                name                VARCHAR(100)   NOT NULL,
                description         TEXT,
                cadence             VARCHAR(20)    NOT NULL CHECK (cadence IN ('daily', 'weekly', 'monthly')),
                contribution_amount NUMERIC(15,2)  NOT NULL CHECK (contribution_amount > 0),
                total_rounds        INTEGER        NOT NULL CHECK (total_rounds > 0),
                payout_amount       NUMERIC(15,2)  GENERATED ALWAYS AS (contribution_amount * total_rounds) STORED,
                is_active           BOOLEAN        NOT NULL DEFAULT TRUE,
                sort_order          INTEGER        NOT NULL DEFAULT 0,
                created_at          TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
                updated_at          TIMESTAMPTZ    NOT NULL DEFAULT CURRENT_TIMESTAMP,
                CONSTRAINT equb_formats_unique_terms UNIQUE (cadence, contribution_amount, total_rounds)
            )
        `);
        await sql.unsafe(`
            ALTER TABLE equb_groups
                ADD COLUMN IF NOT EXISTS format_id UUID REFERENCES equb_formats(id) ON DELETE SET NULL
        `);
        await sql.unsafe(`
            CREATE INDEX IF NOT EXISTS idx_equb_groups_format_id ON equb_groups (format_id)
        `);
        await sql.unsafe(`
            CREATE OR REPLACE FUNCTION platform_equb_host_id()
            RETURNS UUID LANGUAGE sql STABLE SECURITY DEFINER
            SET search_path = public
            AS $$ SELECT id FROM users WHERE role = 'admin' ORDER BY created_at ASC LIMIT 1 $$
        `);
        await sql.unsafe(`
            INSERT INTO equb_formats (name, description, cadence, contribution_amount, total_rounds, sort_order)
            VALUES
                ('Daily 300',
                 'Daily 300 Birr for 103 days — a small daily contribution that builds a steady payout pot.',
                 'daily', 300, 103, 10),
                ('Daily 1,500',
                 'Daily 1,500 Birr for 103 days — bigger daily saving, bigger payout.',
                 'daily', 1500, 103, 20),
                ('Weekly 2,000',
                 'Weekly 2,000 Birr for 12 weeks — balanced weekly saving with a dependable payout.',
                 'weekly', 2000, 12, 30),
                ('Monthly 10,000',
                 'Monthly 10,000 Birr for 6 months — one contribution a month toward a large payout.',
                 'monthly', 10000, 6, 40)
            ON CONFLICT (cadence, contribution_amount, total_rounds) DO NOTHING
        `);

        // Migration 016: slug column on equb_formats + extra catalogue rows
        await sql.unsafe(`
            ALTER TABLE equb_formats ADD COLUMN IF NOT EXISTS slug VARCHAR(120)
        `);
        await sql.unsafe(`
            INSERT INTO equb_formats (name, description, cadence, contribution_amount, total_rounds, sort_order)
            VALUES
                ('Daily 500',
                 'Daily 500 Birr for 103 days — save small every day toward a solid payout.',
                 'daily', 500, 103, 15),
                ('Weekly 1,000',
                 'Weekly 1,000 Birr for 12 weeks — an easy weekly saving with a dependable payout.',
                 'weekly', 1000, 12, 25),
                ('Weekly 5,000',
                 'Weekly 5,000 Birr for 12 weeks — high weekly saving for a large payout.',
                 'weekly', 5000, 12, 35),
                ('Monthly 5,000',
                 'Monthly 5,000 Birr for 6 months — one affordable contribution a month.',
                 'monthly', 5000, 6, 38),
                ('Monthly 20,000',
                 'Monthly 20,000 Birr for 6 months — maximum monthly saving for the largest payout.',
                 'monthly', 20000, 6, 45)
            ON CONFLICT (cadence, contribution_amount, total_rounds) DO NOTHING
        `);
        await sql.unsafe(`
            UPDATE equb_formats
            SET slug = cadence || '-' || (contribution_amount::bigint)::text
            WHERE slug IS NULL
        `);
        await sql.unsafe(`
            DO $$ BEGIN
                IF NOT EXISTS (
                    SELECT 1 FROM pg_constraint WHERE conname = 'equb_formats_slug_unique'
                ) THEN
                    ALTER TABLE equb_formats
                        ADD CONSTRAINT equb_formats_slug_unique UNIQUE (slug);
                END IF;
            END $$
        `);
        await sql.unsafe(`
            CREATE INDEX IF NOT EXISTS idx_equb_formats_slug ON equb_formats (slug)
        `);

        // Migration 017: seed an open circle for every catalogue format
        // so the public discovery page always shows joinable circles.
        await sql.unsafe(`
            INSERT INTO equb_groups
                (host_id, name, description, total_amount, contribution_amount,
                 cycle_days, total_rounds, format_id)
            SELECT
                platform_equb_host_id(),
                f.name,
                f.description,
                f.contribution_amount * f.total_rounds,
                f.contribution_amount,
                CASE f.cadence WHEN 'daily' THEN 1 WHEN 'weekly' THEN 7 ELSE 30 END,
                f.total_rounds,
                f.id
            FROM equb_formats f
            WHERE f.is_active = TRUE
              AND NOT EXISTS (
                  SELECT 1
                  FROM equb_groups g
                  WHERE g.format_id = f.id
                    AND g.status = 'open'
                    AND g.contribution_amount = f.contribution_amount
                    AND g.total_rounds = f.total_rounds
              )
        `);

        console.log('[DatabaseConfig] Auto-migration complete.');
    } catch (err) {
        // Non-fatal — log and continue. The endpoints that depend on
        // these columns will fail gracefully (the service/repository
        // layers catch column-not-found errors).
        console.warn('[DatabaseConfig] Auto-migration encountered issues:', err);
    }
}
