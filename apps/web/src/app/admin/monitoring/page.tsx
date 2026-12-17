'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  monitoringAPI,
  APIError,
  MonitoringSummary,
  MonitoringDatabaseStats,
  MonitoringConnectionStats,
  MonitoringActivityStats,
  MonitoringTablesStats,
  MonitoringIndexesStats,
  MonitoringLocksStats,
  MonitoringDatabaseSize,
} from '@/app/services/api';
import KpiCard from '@/app/components/admin/KpiCard';
import { StatusBadge, BadgeTone } from '@/app/components/admin/StatusBadge';
import { AreaChart } from '@/app/components/admin/DashboardCharts';
import { ErrorState } from '@/app/components/admin/States';
import { useRequireAdmin } from '@/app/hooks/useRequireAdmin';
import { AdminRouteLoading } from '@/app/components/admin/AdminGate';

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

const kpiIcon = (path: string) => (
  <svg viewBox="0 0 24 24" className="w-5 h-5" {...stroke}>
    <path d={path} />
  </svg>
);

function money(n: number | string) {
  return Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

function formatNumber(n: number) {
  return Number(n).toLocaleString('en-US');
}

function formatPercent(n: number) {
  return (n * 100).toFixed(2) + '%';
}

function timeAgo(d: Date | string | null) {
  if (!d) return 'never';
  const s = Math.floor((Date.now() - new Date(d).getTime()) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  return `${Math.floor(s / 3600)} hr ago`;
}

function formatShortDate(iso: string) {
  try {
    return new Date(iso).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  } catch {
    return '—';
  }
}

function formatTime(iso: string) {
  try {
    return new Date(iso).toLocaleTimeString('en-US', {
      hour: 'numeric',
      minute: '2-digit',
    });
  } catch {
    return '—';
  }
}

const CARD_CLS = 'bg-admin-card rounded-card border border-admin-border';
const CARD_TITLE_CLS = 'text-base font-black text-admin-text';
const CARD_SUB_CLS = 'text-xs text-admin-muted';

export default function MonitoringPage() {
  const { authorized } = useRequireAdmin();
  const [summary, setSummary] = useState<MonitoringSummary | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);
  const refreshIntervalRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const refreshInFlight = useRef(false);

  if (!authorized) return <AdminRouteLoading />;

  const load = useCallback(async (showSpinner = false) => {
    if (refreshInFlight.current) return;
    refreshInFlight.current = true;
    if (showSpinner) setLoading(true);
    setRefreshing(true);
    setError(null);
    try {
      const res = await monitoringAPI.getSummary();
      setSummary(res);
      setLastUpdated(new Date());
    } catch (err) {
      const message =
        err instanceof APIError
          ? err.data?.message || err.message
          : err instanceof Error
            ? err.message
            : 'Failed to load monitoring data.';
      setError(message);
    } finally {
      refreshInFlight.current = false;
      setRefreshing(false);
      if (!showSpinner) setLoading(false);
    }
  }, []);

  useEffect(() => {
    load(true);
    refreshIntervalRef.current = setInterval(() => load(false), 60_000);
    return () => {
      if (refreshIntervalRef.current) clearInterval(refreshIntervalRef.current);
    };
  }, [load]);

  const handleRefresh = () => void load(true);

  const db = summary?.database;
  const conn = summary?.connections;
  const activity = summary?.activity;
  const tables = summary?.tables;
  const indexes = summary?.indexes;
  const locks = summary?.locks;
  const size = summary?.size;
  const rate = summary?.transaction_rate ?? { commits_per_sec: null, rollbacks_per_sec: null };

  const cacheHitRatio = db?.cache_hit_ratio ?? 0;
  const dbSizeGb = size?.database_size_bytes ? size.database_size_bytes / 1024 ** 3 : 0;

  return (
    <>
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
        <div>
          <h1 className="text-2xl font-black text-admin-text">Database Monitoring</h1>
          <p className="mt-1 text-sm text-admin-muted">
            PostgreSQL infrastructure metrics for production database
          </p>
        </div>
        <div className="flex items-center gap-3">
          <span className={`px-3 py-1 rounded-md text-xs font-bold border ${
            error ? 'border-danger-500 text-danger-500' : 'border-success-500 text-success-500'
          }`}>
            {error ? 'Error' : 'Online'}
          </span>
          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 text-white text-sm font-bold hover:bg-brand-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <svg viewBox="0 0 24 24" className={`w-4 h-4 ${refreshing ? 'animate-spin' : ''}`} {...stroke}>
              <path d="M21 12a9 9 0 1 1-6.849-8.394M3 3v10h10" />
            </svg>
            Refresh
          </button>
        </div>
      </div>

      {error && !loading && (
        <ErrorState
          title="Could not load monitoring data"
          description={error}
          onRetry={() => void load(true)}
          variant="dark"
        />
      )}

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <KpiCard
          label="Active Connections"
          value={loading && !db ? '—' : formatNumber(conn?.total_connections ?? 0)}
          hint={`${conn?.active_connections ?? 0} active · ${conn?.idle_connections ?? 0} idle`}
          accent="brand"
          variant="dark"
          icon={kpiIcon('M17 21v-1a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v1m8-9a4 4 0 1 0 0-8 4 4 0 0 0 0 8Zm7 3a3 3 0 1 0 0-6m1 7a4 4 0 0 1 3 4')}
        />
        <KpiCard
          label="Cache Hit Ratio"
          value={loading && !db ? '—' : formatPercent(cacheHitRatio)}
          hint={`${formatNumber(db?.blks_hit ?? 0)} hits / ${formatNumber(db?.blks_read ?? 0)} reads`}
          accent={cacheHitRatio > 0.9 ? 'success' : cacheHitRatio > 0.7 ? 'warning' : 'danger'}
          variant="dark"
          icon={kpiIcon('M12 8c-4 0-7 1.3-7 3s3 3 7 3 7-1.3 7-3-3-3-7-3Zm-7 3v5c0 1.7 3 3 7 3s7-1.3 7-3v-5')}
        />
        <KpiCard
          label="Tx Commits /sec"
          value={loading && !db ? '—' : (rate?.commits_per_sec ?? 0).toFixed(2)}
          hint={rate?.commits_per_sec === null ? 'First reading — baseline only' : 'Transaction commits per second'}
          accent="success"
          variant="dark"
          icon={kpiIcon('M5 13l4 4L19 3')}
        />
        <KpiCard
          label="Database Size"
          value={loading && !size ? '—' : size?.database_size_pretty ?? '0 B'}
          hint={formatNumber(dbSizeGb) + ' GB · ' + formatNumber(size?.database_size_bytes ?? 0) + ' bytes'}
          accent="accent"
          variant="dark"
          icon={kpiIcon('M4 7c0 1.7 3.6 3 8 3s8-1.3 8-3-3.6-3-8-3-8 1.3-8 3Zm0 0v10c0 1.7 3.6 3 8 3s8-1.3 8-3V7')}
        />
      </div>

      {/* ── Metrics Grid ── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Connection Monitoring */}
        <section className={`${CARD_CLS} p-5 lg:col-span-1`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className={CARD_TITLE_CLS}>Connection Monitoring</h3>
              <p className={CARD_SUB_CLS}>PostgreSQL backend connections</p>
            </div>
          </div>
          {loading && !conn ? (
            <div className="h-32 animate-pulse rounded-lg bg-admin-elevated" />
          ) : conn ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg border border-admin-border bg-admin-card">
                <span className="text-sm font-semibold text-admin-text">Active</span>
                <span className="text-xl font-black text-danger-600">{formatNumber(conn.active_connections)}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-admin-border bg-admin-card">
                <span className="text-sm font-semibold text-admin-text">Idle</span>
                <span className="text-xl font-black text-brand-600">{formatNumber(conn.idle_connections)}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-admin-border bg-admin-card">
                <span className="text-sm font-semibold text-admin-text">Idle in Transaction</span>
                <span className="text-xl font-black text-warning-600">{formatNumber(conn.idle_in_transaction_connections)}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-admin-border bg-admin-card">
                <span className="text-sm font-semibold text-admin-text">Total</span>
                <span className="text-xl font-black text-admin-text">{formatNumber(conn.total_connections)}</span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-admin-muted text-center py-8">No connection data available.</p>
          )}
        </section>

        {/* Transaction Statistics */}
        <section className={`${CARD_CLS} p-5 lg:col-span-1`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className={CARD_TITLE_CLS}>Transaction Statistics</h3>
              <p className={CARD_SUB_CLS}>Commits and rollbacks</p>
            </div>
          </div>
          {loading && !db ? (
            <div className="h-32 animate-pulse rounded-lg bg-admin-elevated" />
          ) : db ? (
            <div className="space-y-3">
              <div className="flex items-center justify-between p-3 rounded-lg border border-admin-border bg-admin-card">
                <span className="text-sm font-semibold text-admin-text">Commits (total)</span>
                <span className="text-xl font-black text-success-600">{formatNumber(db.xact_commit)}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-admin-border bg-admin-card">
                <span className="text-sm font-semibold text-admin-text">Rollbacks (total)</span>
                <span className="text-xl font-black text-danger-600">{formatNumber(db.xact_rollback)}</span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-admin-border bg-admin-card">
                <span className="text-sm font-semibold text-admin-text">Commits / sec</span>
                <span className="text-xl font-black text-brand-600">
                  {rate?.commits_per_sec === null ? '—' : rate.commits_per_sec.toFixed(2)}
                </span>
              </div>
              <div className="flex items-center justify-between p-3 rounded-lg border border-admin-border bg-admin-card">
                <span className="text-sm font-semibold text-admin-text">Rollbacks / sec</span>
                <span className="text-xl font-black text-brand-600">
                  {rate?.rollbacks_per_sec === null ? '—' : rate.rollbacks_per_sec.toFixed(2)}
                </span>
              </div>
            </div>
          ) : (
            <p className="text-sm text-admin-muted text-center py-8">No transaction data available.</p>
          )}
        </section>

        {/* Cache Hit Ratio */}
        <section className={`${CARD_CLS} p-5 lg:col-span-1`}>
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className={CARD_TITLE_CLS}>Cache Hit Ratio</h3>
              <p className={CARD_SUB_CLS}>Buffer cache efficiency</p>
            </div>
          </div>
          {loading && !db ? (
            <div className="h-32 animate-pulse rounded-lg bg-admin-elevated" />
          ) : db ? (
            <div className="flex flex-col items-center justify-center py-4">
              <div className="text-4xl font-black text-admin-text mb-1">
                {formatPercent(cacheHitRatio)}
              </div>
              <div className="w-full bg-admin-elevated rounded-full h-2 mb-3 overflow-hidden">
                <div
                  className={`h-full bg-brand-600 transition-all duration-500`}
                  style={{ width: Math.min(cacheHitRatio * 100, 100) + '%' }}
                />
              </div>
              <p className="text-sm text-admin-muted">
                {formatNumber(db.blks_hit)} hits · {formatNumber(db.blks_read)} reads
              </p>
            </div>
          ) : (
            <p className="text-sm text-admin-muted text-center py-8">No cache data available.</p>
          )}
        </section>
      </div>

      {/* ── Database Size ── */}
      <section className={`${CARD_CLS} p-5 mb-6`}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className={CARD_TITLE_CLS}>Database Size</h3>
            <p className={CARD_SUB_CLS}>Current storage consumption</p>
          </div>
        </div>
        {loading && !size ? (
          <div className="h-32 animate-pulse rounded-lg bg-admin-elevated" />
        ) : size ? (
          <div className="flex items-center justify-between p-4 rounded-lg border border-admin-border bg-admin-card">
            <div>
              <p className="text-sm font-semibold text-admin-text">Current Size</p>
              <p className="text-2xl font-black text-admin-text">{size.database_size_pretty}</p>
              <p className="text-xs text-admin-muted">{formatNumber(size.database_size_bytes)} bytes</p>
            </div>
            <div className="text-right">
              <p className="text-xs font-semibold text-admin-muted">Updated</p>
              <p className="text-sm text-admin-muted">{timeAgo(size.collected_at)}</p>
            </div>
          </div>
        ) : (
          <p className="text-sm text-admin-muted text-center py-8">No size data available.</p>
        )}
      </section>

      {/* ── Table Activity ── */}
      <section className={`${CARD_CLS} p-5 mb-6`}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className={CARD_TITLE_CLS}>Table Activity</h3>
            <p className={CARD_SUB_CLS}>Top 10 tables by row activity</p>
          </div>
        </div>
        {loading && !tables ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="w-10 h-10 rounded-full bg-admin-elevated animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-64 rounded bg-admin-elevated animate-pulse" />
                  <div className="h-3 w-48 rounded bg-admin-elevated animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : tables && tables.tables.length > 0 ? (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-admin-border">
                <th className="px-4 py-3 text-xs font-bold text-admin-muted">Table</th>
                <th className="px-4 py-3 text-xs font-bold text-admin-muted text-right">Live Tuples</th>
                <th className="px-4 py-3 text-xs font-bold text-admin-muted text-right">Dead Tuples</th>
                <th className="px-4 py-3 text-xs font-bold text-admin-muted text-right">Seq Scan</th>
                <th className="px-4 py-3 text-xs font-bold text-admin-muted text-right">Idx Scan</th>
                <th className="px-4 py-3 text-xs font-bold text-admin-muted text-right">Ins / Upd / Del</th>
              </tr>
            </thead>
            <tbody>
              {tables.tables.map((t) => (
                <tr key={t.relname} className="border-b border-admin-border-subtle hover:bg-admin-card-hover transition-colors">
                  <td className="px-4 py-3 text-sm font-medium text-admin-text truncate">{t.relname}</td>
                  <td className="px-4 py-3 text-sm text-admin-text text-right">{formatNumber(t.n_live_tup)}</td>
                  <td className="px-4 py-3 text-sm text-admin-text text-right">{formatNumber(t.n_dead_tup)}</td>
                  <td className="px-4 py-3 text-sm text-admin-text text-right">{formatNumber(t.seq_scan)}</td>
                  <td className="px-4 py-3 text-sm text-admin-text text-right">{formatNumber(t.idx_scan)}</td>
                  <td className="px-4 py-3 text-sm text-admin-text text-right">
                    {formatNumber(t.n_tup_ins)} / {formatNumber(t.n_tup_upd)} / {formatNumber(t.n_tup_del)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-admin-muted text-center py-8">No table activity data available.</p>
        )}
      </section>

      {/* ── Index Usage ── */}
      <section className={`${CARD_CLS} p-5 mb-6`}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className={CARD_TITLE_CLS}>Index Usage</h3>
            <p className={CARD_SUB_CLS}>Top 10 indexes by scan count</p>
          </div>
        </div>
        {loading && !indexes ? (
          <div className="space-y-3">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="w-10 h-10 rounded-full bg-admin-elevated animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-64 rounded bg-admin-elevated animate-pulse" />
                  <div className="h-3 w-32 rounded bg-admin-elevated animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : indexes && indexes.indexes.length > 0 ? (
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-admin-border">
                <th className="px-4 py-3 text-xs font-bold text-admin-muted">Index</th>
                <th className="px-4 py-3 text-xs font-bold text-admin-muted">Table</th>
                <th className="px-4 py-3 text-xs font-bold text-admin-muted text-right">Scans</th>
                <th className="px-4 py-3 text-xs font-bold text-admin-muted text-right">Tuples Read</th>
                <th className="px-4 py-3 text-xs font-bold text-admin-muted text-right">Tuples Fetched</th>
              </tr>
            </thead>
            <tbody>
              {indexes.indexes.map((idx) => (
                <tr key={idx.indexrelname} className="border-b border-admin-border-subtle hover:bg-admin-card-hover transition-colors">
                  <td className="px-4 py-3 text-sm font-medium text-admin-text truncate">{idx.indexrelname}</td>
                  <td className="px-4 py-3 text-sm text-admin-text truncate">{idx.tablename}</td>
                  <td className="px-4 py-3 text-sm text-admin-text text-right">{formatNumber(idx.idx_scan)}</td>
                  <td className="px-4 py-3 text-sm text-admin-text text-right">{formatNumber(idx.idx_tup_read)}</td>
                  <td className="px-4 py-3 text-sm text-admin-text text-right">{formatNumber(idx.idx_tup_fetch)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="text-sm text-admin-muted text-center py-8">No index usage data available.</p>
        )}
      </section>

      {/* ── Lock Monitoring ── */}
      <section className={`${CARD_CLS} p-5 mb-6`}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className={CARD_TITLE_CLS}>Lock Monitoring</h3>
            <p className={CARD_SUB_CLS}>Lock modes and contention status</p>
          </div>
          <div className={`px-3 py-1 rounded-md text-xs font-bold ${
            locks?.contention ? 'bg-danger-100 text-danger-600 border border-danger-200' : 'bg-success-100 text-success-600 border border-success-200'
          }`}>
            {locks?.contention ? 'Waiting Locks Detected' : 'No Lock Contention'}
          </div>
        </div>
        {loading && !locks ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="w-10 h-10 rounded-full bg-admin-elevated animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-48 rounded bg-admin-elevated animate-pulse" />
                  <div className="h-3 w-32 rounded bg-admin-elevated animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : locks && locks.locks.length > 0 ? (
          <div className="space-y-2">
            {locks.locks.map((l) => (
              <div key={`${l.mode}-${l.granted}`} className="flex items-center justify-between px-4 py-3 rounded-lg border border-admin-border bg-admin-card">
                <div className="flex items-center gap-3">
                  <span className="text-sm font-medium text-admin-text">{l.mode}</span>
                  <StatusBadge
                    tone={l.granted ? ('success' as BadgeTone) : ('danger' as BadgeTone)}
                    variant="dark"
                  >
                    {l.granted ? 'Granted' : 'Waiting'}
                  </StatusBadge>
                </div>
                <span className="text-xl font-black text-admin-text">{formatNumber(l.count)}</span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-sm text-admin-muted text-center py-8">No lock data available.</p>
        )}
      </section>

      {/* ── Recent Session Activity ── */}
      <section className={`${CARD_CLS} p-5 mb-6`}>
        <div className="flex items-center justify-between mb-4">
          <div>
            <h3 className={CARD_TITLE_CLS}>Recent Session Activity</h3>
            <p className={CARD_SUB_CLS}>Current backend sessions</p>
          </div>
        </div>
        {loading && !activity ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center gap-4 px-5 py-4">
                <div className="w-10 h-10 rounded-full bg-admin-elevated animate-pulse" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-64 rounded bg-admin-elevated animate-pulse" />
                  <div className="h-3 w-48 rounded bg-admin-elevated animate-pulse" />
                </div>
              </div>
            ))}
          </div>
        ) : activity && activity.sessions.length > 0 ? (
          <div className="space-y-2">
            {activity.sessions.map((s) => (
              <div key={s.pid} className="flex items-center justify-between px-4 py-3 rounded-lg border border-admin-border bg-admin-card">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-brand-100 text-brand-700 flex items-center justify-center text-[11px] font-black shrink-0">
                    {s.usename?.[0]?.toUpperCase() ?? 'U'}
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-bold text-admin-text truncate">PID {s.pid}</p>
                    <p className="text-xs text-admin-muted">{s.usename}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm font-bold text-admin-text">{s.state}</p>
                  <p className="text-xs text-admin-muted">{s.duration_ms}ms</p>
                </div>
              </div>
            ))}
            <div className="mt-3 pt-3 border-t border-admin-border-subtle">
              <p className="text-xs text-admin-muted">
                Total sessions: <span className="font-bold text-admin-text">{activity.session_count}</span>
              </p>
              {Object.entries(activity.by_state).map(([state, count]) => (
                <p key={state} className="text-xs text-admin-muted">
                  {state}: <span className="font-bold text-admin-text">{count}</span>
                </p>
              ))}
            </div>
          </div>
        ) : (
          <p className="text-sm text-admin-muted text-center py-8">No session data available.</p>
        )}
      </section>

      <div className="flex items-center justify-between pt-6 border-t border-admin-border-subtle">
        <span className="text-xs text-admin-muted">
          Last updated: {lastUpdated ? timeAgo(lastUpdated.toISOString()) : 'Never'}
        </span>
        <span className="text-xs text-admin-muted">
          Neon Free plan · PostgreSQL built-in statistics
        </span>
      </div>
    </>
  );
}
