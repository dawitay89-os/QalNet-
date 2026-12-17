import { IsNumber, IsString, IsOptional, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';

export class DatabaseStatsDto {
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
    stats_reset: string | null;
    cache_hit_ratio: number;
    collected_at: string;
}

export class ConnectionStatsDto {
    active_connections: number;
    idle_connections: number;
    idle_in_transaction_connections: number;
    total_connections: number;
    max_connections: number | null;
    collected_at: string;
}

export class SessionActivityDto {
    pid: number;
    usename: string;
    state: string;
    duration_ms: number;
    collected_at: string;
}

export class ActivityStatsDto {
    session_count: number;
    by_state: Record<string, number>;
    sessions: SessionActivityDto[];
    collected_at: string;
}

export class TableActivityDto {
    relname: string;
    n_live_tup: number;
    n_dead_tup: number;
    seq_scan: number;
    idx_scan: number;
    n_tup_ins: number;
    n_tup_upd: number;
    n_tup_del: number;
}

export class TablesStatsDto {
    tables: TableActivityDto[];
    collected_at: string;
}

export class IndexActivityDto {
    indexrelname: string;
    tablename: string;
    idx_scan: number;
    idx_tup_read: number;
    idx_tup_fetch: number;
}

export class IndexesStatsDto {
    indexes: IndexActivityDto[];
    collected_at: string;
}

export class LockInfoDto {
    mode: string;
    granted: boolean;
    count: number;
}

export class LocksStatsDto {
    locks: LockInfoDto[];
    contention: boolean;
    collected_at: string;
}

export class DatabaseSizeDto {
    database_size_bytes: number;
    database_size_pretty: string;
    collected_at: string;
}

export class TransactionRateDto {
    commits_per_sec: number | null;
    rollbacks_per_sec: number | null;
}

export class MonitoringSummaryDto {
    database: DatabaseStatsDto;
    connections: ConnectionStatsDto;
    activity: ActivityStatsDto;
    tables: TablesStatsDto;
    indexes: IndexesStatsDto;
    locks: LocksStatsDto;
    size: DatabaseSizeDto;
    transaction_rate: TransactionRateDto;
    collected_at: string;
}
