import { Injectable, Logger } from '@nestjs/common';
import { MonitoringRepository } from './monitoring.repository';
import {
    DatabaseStatsDto,
    ConnectionStatsDto,
    ActivityStatsDto,
    TablesStatsDto,
    IndexesStatsDto,
    LocksStatsDto,
    DatabaseSizeDto,
    TransactionRateDto,
    MonitoringSummaryDto,
} from './dto/database-stats.dto';

interface Snapshot {
    xact_commit: number;
    xact_rollback: number;
    collected_at: Date;
}

@Injectable()
export class MonitoringService {
    private readonly logger = new Logger(MonitoringService.name);
    private lastSnapshot: Snapshot | null = null;

    constructor(private readonly repo: MonitoringRepository) {}

    private now(): string {
        return new Date().toISOString();
    }

    private humanReadableSize(bytes: number): string {
        if (bytes === 0) return '0 B';
        const k = 1024;
        const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
        const i = Math.floor(Math.log(bytes) / Math.log(k));
        return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
    }

    private computeRate(current: number, last: number, elapsedSec: number): number | null {
        if (elapsedSec <= 0) return null;
        const delta = current - last;
        // Handle statistics reset (negative delta)
        if (delta < 0) return null;
        return Math.round((delta / elapsedSec) * 100) / 100;
    }

    async getDatabaseStats(): Promise<DatabaseStatsDto> {
        const raw = await this.repo.getDatabaseStats();
        if (!raw) {
            throw new Error('No database statistics available');
        }

        const totalBlks = raw.blks_read + raw.blks_hit;
        const cacheHitRatio = totalBlks > 0 ? raw.blks_hit / totalBlks : 0;

        return {
            datname: raw.datname,
            numbackends: raw.numbackends,
            xact_commit: raw.xact_commit,
            xact_rollback: raw.xact_rollback,
            blks_read: raw.blks_read,
            blks_hit: raw.blks_hit,
            tup_returned: raw.tup_returned,
            tup_fetched: raw.tup_fetched,
            tup_inserted: raw.tup_inserted,
            tup_updated: raw.tup_updated,
            tup_deleted: raw.tup_deleted,
            stats_reset: raw.stats_reset ? raw.stats_reset.toISOString() : null,
            cache_hit_ratio: Math.round(cacheHitRatio * 10000) / 10000,
            collected_at: this.now(),
        };
    }

    async getConnectionStats(): Promise<ConnectionStatsDto> {
        const rows = await this.repo.getConnectionStats();
        let active = 0;
        let idle = 0;
        let idleInTransaction = 0;
        let total = 0;

        for (const row of rows) {
            total += row.count;
            const state = (row.state ?? '').toLowerCase();
            if (state === 'active') active += row.count;
            else if (state === 'idle') idle += row.count;
            else if (state === 'idle in transaction') idleInTransaction += row.count;
        }

        return {
            active_connections: active,
            idle_connections: idle,
            idle_in_transaction_connections: idleInTransaction,
            total_connections: total,
            max_connections: null,
            collected_at: this.now(),
        };
    }

    async getActivityStats(): Promise<ActivityStatsDto> {
        const rows = await this.repo.getActivityStats();
        const byState: Record<string, number> = {};
        const sessions = rows.map((row) => {
            const state = row.state ?? 'unknown';
            byState[state] = (byState[state] ?? 0) + 1;
            const durationMs = row.query_start
                ? Date.now() - new Date(row.query_start).getTime()
                : 0;
            return {
                pid: row.pid,
                usename: row.usename,
                state,
                duration_ms: Math.max(0, durationMs),
                collected_at: this.now(),
            };
        });

        return {
            session_count: rows.length,
            by_state: byState,
            sessions,
            collected_at: this.now(),
        };
    }

    async getTableStats(): Promise<TablesStatsDto> {
        const rows = await this.repo.getTableActivity();
        return {
            tables: rows.map((row) => ({
                relname: row.relname,
                n_live_tup: row.n_live_tup,
                n_dead_tup: row.n_dead_tup,
                seq_scan: row.seq_scan,
                idx_scan: row.idx_scan,
                n_tup_ins: row.n_tup_ins,
                n_tup_upd: row.n_tup_upd,
                n_tup_del: row.n_tup_del,
            })),
            collected_at: this.now(),
        };
    }

    async getIndexStats(): Promise<IndexesStatsDto> {
        const rows = await this.repo.getIndexActivity();
        return {
            indexes: rows.map((row) => ({
                indexrelname: row.indexrelname,
                tablename: row.tablename,
                idx_scan: row.idx_scan,
                idx_tup_read: row.idx_tup_read,
                idx_tup_fetch: row.idx_tup_fetch,
            })),
            collected_at: this.now(),
        };
    }

    async getLockStats(): Promise<LocksStatsDto> {
        const rows = await this.repo.getLockStats();
        const locks = rows.map((row) => ({
            mode: row.mode,
            granted: row.granted,
            count: row.count,
        }));
        const contention = locks.some((l) => !l.granted && l.count > 0);
        return {
            locks,
            contention,
            collected_at: this.now(),
        };
    }

    async getDatabaseSize(): Promise<DatabaseSizeDto> {
        const size = await this.repo.getDatabaseSize();
        return {
            database_size_bytes: size ?? 0,
            database_size_pretty: size ? this.humanReadableSize(size) : '0 B',
            collected_at: this.now(),
        };
    }

    async getTransactionRate(): Promise<TransactionRateDto> {
        const dbStats = await this.repo.getDatabaseStats();
        if (!dbStats) {
            return { commits_per_sec: null, rollbacks_per_sec: null };
        }

        const now = new Date();
        if (!this.lastSnapshot) {
            this.lastSnapshot = {
                xact_commit: dbStats.xact_commit,
                xact_rollback: dbStats.xact_rollback,
                collected_at: now,
            };
            return { commits_per_sec: null, rollbacks_per_sec: null };
        }

        const elapsedSec = (now.getTime() - this.lastSnapshot.collected_at.getTime()) / 1000;
        const commitsPerSec = this.computeRate(
            dbStats.xact_commit,
            this.lastSnapshot.xact_commit,
            elapsedSec,
        );
        const rollbacksPerSec = this.computeRate(
            dbStats.xact_rollback,
            this.lastSnapshot.xact_rollback,
            elapsedSec,
        );

        this.lastSnapshot = {
            xact_commit: dbStats.xact_commit,
            xact_rollback: dbStats.xact_rollback,
            collected_at: now,
        };

        return {
            commits_per_sec: commitsPerSec,
            rollbacks_per_sec: rollbacksPerSec,
        };
    }

    async getSummary(): Promise<MonitoringSummaryDto> {
        const [
            database,
            connections,
            activity,
            tables,
            indexes,
            locks,
            size,
            transactionRate,
        ] = await Promise.allSettled([
            this.getDatabaseStats(),
            this.getConnectionStats(),
            this.getActivityStats(),
            this.getTableStats(),
            this.getIndexStats(),
            this.getLockStats(),
            this.getDatabaseSize(),
            this.getTransactionRate(),
        ]);

        return {
            database: database.status === 'fulfilled' ? database.value : this.emptyDatabaseStats(),
            connections: connections.status === 'fulfilled' ? connections.value : this.emptyConnectionStats(),
            activity: activity.status === 'fulfilled' ? activity.value : this.emptyActivityStats(),
            tables: tables.status === 'fulfilled' ? tables.value : this.emptyTablesStats(),
            indexes: indexes.status === 'fulfilled' ? indexes.value : this.emptyIndexesStats(),
            locks: locks.status === 'fulfilled' ? locks.value : this.emptyLocksStats(),
            size: size.status === 'fulfilled' ? size.value : this.emptyDatabaseSize(),
            transaction_rate:
                transactionRate.status === 'fulfilled' ? transactionRate.value : { commits_per_sec: null, rollbacks_per_sec: null },
            collected_at: this.now(),
        };
    }

    private emptyDatabaseStats(): DatabaseStatsDto {
        return {
            datname: 'neondb',
            numbackends: 0,
            xact_commit: 0,
            xact_rollback: 0,
            blks_read: 0,
            blks_hit: 0,
            tup_returned: 0,
            tup_fetched: 0,
            tup_inserted: 0,
            tup_updated: 0,
            tup_deleted: 0,
            stats_reset: null,
            cache_hit_ratio: 0,
            collected_at: this.now(),
        };
    }

    private emptyConnectionStats(): ConnectionStatsDto {
        return {
            active_connections: 0,
            idle_connections: 0,
            idle_in_transaction_connections: 0,
            total_connections: 0,
            max_connections: null,
            collected_at: this.now(),
        };
    }

    private emptyActivityStats(): ActivityStatsDto {
        return {
            session_count: 0,
            by_state: {},
            sessions: [],
            collected_at: this.now(),
        };
    }

    private emptyTablesStats(): TablesStatsDto {
        return { tables: [], collected_at: this.now() };
    }

    private emptyIndexesStats(): IndexesStatsDto {
        return { indexes: [], collected_at: this.now() };
    }

    private emptyLocksStats(): LocksStatsDto {
        return { locks: [], contention: false, collected_at: this.now() };
    }

    private emptyDatabaseSize(): DatabaseSizeDto {
        return { database_size_bytes: 0, database_size_pretty: '0 B', collected_at: this.now() };
    }
}
