import { Injectable } from '@nestjs/common';
import { getPool } from '../../config/database.config';

export interface RawDatabaseStats {
    datname: string;
    numbackends: number;
    xact_commit: number;
    xact_rollback: number;
    blks_read: number;
    blks_hit: number;
    tup_returned: number;
    tup_fetched: number;
    tup_inserted: number;
    tup_updated: number;
    tup_deleted: number;
    stats_reset: Date | null;
}

export interface RawConnectionStats {
    state: string;
    count: number;
}

export interface RawTableActivity {
    relname: string;
    n_live_tup: number;
    n_dead_tup: number;
    seq_scan: number;
    idx_scan: number;
    n_tup_ins: number;
    n_tup_upd: number;
    n_tup_del: number;
}

export interface RawIndexActivity {
    indexrelname: string;
    tablename: string;
    idx_scan: number;
    idx_tup_read: number;
    idx_tup_fetch: number;
}

export interface RawLockInfo {
    mode: string;
    granted: boolean;
    count: number;
}

@Injectable()
export class MonitoringRepository {
    private readonly now = () => new Date().toISOString();

    async getDatabaseStats() {
        const sql = getPool();
        const rows = await sql<RawDatabaseStats[]>`
            SELECT
                datname,
                numbackends,
                xact_commit,
                xact_rollback,
                blks_read,
                blks_hit,
                tup_returned,
                tup_fetched,
                tup_inserted,
                tup_updated,
                tup_deleted,
                stats_reset
            FROM pg_stat_database
            WHERE datname = current_database()
        `;
        return rows[0] ?? null;
    }

    async getConnectionStats() {
        const sql = getPool();
        const rows = await sql<RawConnectionStats[]>`
            SELECT
                state,
                COUNT(*)::int AS count
            FROM pg_stat_activity
            GROUP BY state
        `;
        return rows;
    }

    async getActivityStats() {
        const sql = getPool();
        const rows = await sql<{ pid: number; usename: string; state: string; query_start: Date }[]>`
            SELECT
                pid,
                usename,
                state,
                query_start
            FROM pg_stat_activity
            WHERE state IS NOT NULL
            ORDER BY query_start DESC
            LIMIT 10
        `;
        return rows;
    }

    async getTableActivity() {
        const sql = getPool();
        const rows = await sql<RawTableActivity[]>`
            SELECT
                relname,
                n_live_tup,
                n_dead_tup,
                seq_scan,
                idx_scan,
                n_tup_ins,
                n_tup_upd,
                n_tup_del
            FROM pg_stat_user_tables
            ORDER BY (n_tup_ins + n_tup_upd + n_tup_del) DESC
            LIMIT 10
        `;
        return rows;
    }

    async getIndexActivity() {
        const sql = getPool();
        const rows = await sql<RawIndexActivity[]>`
            SELECT
                indexrelname,
                tablename,
                idx_scan,
                idx_tup_read,
                idx_tup_fetch
            FROM pg_stat_user_indexes
            ORDER BY idx_scan DESC
            LIMIT 10
        `;
        return rows;
    }

    async getLockStats() {
        const sql = getPool();
        const rows = await sql<RawLockInfo[]>`
            SELECT
                mode,
                granted,
                COUNT(*)::int AS count
            FROM pg_locks
            GROUP BY mode, granted
            ORDER BY mode, granted DESC
        `;
        return rows;
    }

    async getDatabaseSize() {
        const sql = getPool();
        const rows = await sql<{ size: number }[]>`
            SELECT pg_database_size(current_database()) AS size
        `;
        return rows[0]?.size ?? null;
    }
}
