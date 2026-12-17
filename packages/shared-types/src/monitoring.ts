export interface DatabaseStats {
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

export interface ConnectionStats {
    active_connections: number;
    idle_connections: number;
    idle_in_transaction_connections: number;
    total_connections: number;
    max_connections: number | null;
    collected_at: string;
}

export interface SessionActivity {
    pid: number;
    usename: string;
    state: string;
    duration_ms: number;
    collected_at: string;
}

export interface ActivityStats {
    session_count: number;
    by_state: Record<string, number>;
    sessions: SessionActivity[];
    collected_at: string;
}

export interface TableActivity {
    relname: string;
    n_live_tup: number;
    n_dead_tup: number;
    seq_scan: number;
    idx_scan: number;
    n_tup_ins: number;
    n_tup_upd: number;
    n_tup_del: number;
}

export interface TablesStats {
    tables: TableActivity[];
    collected_at: string;
}

export interface IndexActivity {
    indexrelname: string;
    tablename: string;
    idx_scan: number;
    idx_tup_read: number;
    idx_tup_fetch: number;
}

export interface IndexesStats {
    indexes: IndexActivity[];
    collected_at: string;
}

export interface LockInfo {
    mode: string;
    granted: boolean;
    count: number;
}

export interface LocksStats {
    locks: LockInfo[];
    contention: boolean;
    collected_at: string;
}

export interface DatabaseSize {
    database_size_bytes: number;
    database_size_pretty: string;
    collected_at: string;
}

export interface TransactionRate {
    commits_per_sec: number | null;
    rollbacks_per_sec: number | null;
}

export interface MonitoringSummary {
    database: DatabaseStats;
    connections: ConnectionStats;
    activity: ActivityStats;
    tables: TablesStats;
    indexes: IndexesStats;
    locks: LocksStats;
    size: DatabaseSize;
    transaction_rate: TransactionRate;
    collected_at: string;
}
