'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { adminAPI, APIError } from '@/app/services/api';
import type { EqubFormat } from '@qalnet/shared-types';
import { StatusBadge, BadgeTone } from '@/app/components/admin/StatusBadge';
import { SkeletonTable, EmptyState, ErrorState } from '@/app/components/admin/States';
import { useRequireAdmin } from '@/app/hooks/useRequireAdmin';
import { AdminRouteLoading } from '@/app/components/admin/AdminGate';

const stroke = {
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.8,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

function money(n: number | string) {
  return Number(n).toLocaleString('en-US', { maximumFractionDigits: 2 });
}

const CADENCE_TONE: Record<string, BadgeTone> = {
  daily: 'warning',
  weekly: 'info',
  monthly: 'success',
};

interface FormatFormState {
  id?: string;
  name: string;
  description: string;
  cadence: 'daily' | 'weekly' | 'monthly';
  contribution_amount: string;
  total_rounds: string;
  is_active: boolean;
  sort_order: string;
}

const EMPTY_FORM: FormatFormState = {
  name: '',
  description: '',
  cadence: 'daily',
  contribution_amount: '',
  total_rounds: '',
  is_active: true,
  sort_order: '0',
};

const inputCls =
  'w-full py-2.5 px-3 rounded-lg bg-admin-card border border-admin-border text-sm text-admin-text placeholder:text-admin-disabled focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-500';

export default function AdminEqubFormatsPage() {
  const { authorized } = useRequireAdmin();
  const [formats, setFormats] = useState<EqubFormat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [form, setForm] = useState<FormatFormState | null>(null);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState<EqubFormat | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setFormats(await adminAPI.listFormats());
    } catch (err) {
      setError(err instanceof APIError ? err.data?.message || err.message : 'Failed to load formats.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const t = setTimeout(() => void load(), 0);
    return () => clearTimeout(t);
  }, [load]);

  const visible = useMemo(() => {
    const q = search.trim().toLowerCase();
    return q ? formats.filter((f) => f.name.toLowerCase().includes(q) || f.cadence.includes(q)) : formats;
  }, [formats, search]);

  if (!authorized) return <AdminRouteLoading />;

  const openCreate = () => {
    setFormError(null);
    setForm({ ...EMPTY_FORM });
  };

  const openEdit = (f: EqubFormat) => {
    setFormError(null);
    setForm({
      id: f.id,
      name: f.name,
      description: f.description ?? '',
      cadence: f.cadence,
      contribution_amount: String(f.contribution_amount),
      total_rounds: String(f.total_rounds),
      is_active: f.is_active,
      sort_order: String(f.sort_order),
    });
  };

  const submitForm = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form) return;
    setFormError(null);
    const contribution = Number(form.contribution_amount);
    const rounds = Number(form.total_rounds);
    const sortOrder = Number(form.sort_order);
    if (!form.name.trim()) return setFormError('Format name is required.');
    if (form.name.trim().length > 100) return setFormError('Format name must be 100 characters or fewer.');
    if (form.description.trim().length > 1000) return setFormError('Description must be 1,000 characters or fewer.');
    if (!Number.isFinite(contribution) || contribution <= 0) return setFormError('Contribution must be a positive number.');
    if (!Number.isSafeInteger(rounds) || rounds <= 0 || rounds > 100000) return setFormError('Rounds must be a whole number between 1 and 100,000.');
    if (!Number.isSafeInteger(sortOrder) || sortOrder < 0 || sortOrder > 1000000) return setFormError('Sort order must be a whole number between 0 and 1,000,000.');

    const payload = {
      name: form.name.trim(),
      description: form.description.trim() || undefined,
      cadence: form.cadence,
      contribution_amount: contribution,
      total_rounds: rounds,
      is_active: form.is_active,
      sort_order: sortOrder,
    };

    setSaving(true);
    try {
      if (form.id) {
        await adminAPI.updateFormat(form.id, payload);
      } else {
        await adminAPI.createFormat(payload);
      }
      setForm(null);
      await load();
    } catch (err) {
      setFormError(err instanceof APIError ? err.data?.message || err.message : 'Failed to save format.');
    } finally {
      setSaving(false);
    }
  };

  const removeFormat = async () => {
    if (!confirmDelete) return;
    setSaving(true);
    setFormError(null);
    try {
      await adminAPI.deleteFormat(confirmDelete.id);
      setConfirmDelete(null);
      await load();
    } catch (err) {
      setFormError(err instanceof APIError ? err.data?.message || err.message : 'Failed to delete format.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-black text-admin-text">Equb Formats</h2>
          <p className="mt-1 text-sm text-admin-muted">
            Curated &quot;money &amp; time&quot; options members can join — My Ekub style. Each format feeds shared circles.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row gap-3 sm:items-center">
          <div className="relative w-full sm:w-64">
            <svg viewBox="0 0 24 24" className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-admin-disabled" {...stroke}>
              <circle cx="11" cy="11" r="7" />
              <path d="m20 20-3.2-3.2" />
            </svg>
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search formats…"
              className={inputCls + ' pl-9'}
            />
          </div>
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-brand-600 text-white text-sm font-bold hover:bg-brand-700 transition-colors"
          >
            <svg viewBox="0 0 24 24" className="w-4 h-4" {...stroke}>
              <path d="M12 5v14M5 12h14" />
            </svg>
            New Format
          </button>
        </div>
      </div>

      {error ? (
        <ErrorState title="Could not load formats" description={error} onRetry={() => void load()} variant="dark" />
      ) : loading ? (
        <SkeletonTable rows={8} columns={6} variant="dark" />
      ) : !visible.length ? (
        <EmptyState
          title={formats.length ? 'No formats match' : 'No formats yet'}
          description={
            formats.length
              ? 'Adjust your search query.'
              : 'Create your first curated Equb format to offer members a ready-made savings plan.'
          }
          variant="dark"
        />
      ) : (
        <div className="bg-admin-card rounded-card border border-admin-border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-admin-elevated text-left text-xs uppercase tracking-wider text-admin-muted">
                  <th className="px-5 py-3 font-bold">Format</th>
                  <th className="px-5 py-3 font-bold">Cadence</th>
                  <th className="px-5 py-3 font-bold text-right">Contribution</th>
                  <th className="px-5 py-3 font-bold text-right">Rounds</th>
                  <th className="px-5 py-3 font-bold text-right">Payout</th>
                  <th className="px-5 py-3 font-bold text-right">Seats</th>
                  <th className="px-5 py-3 font-bold text-right">Circles</th>
                  <th className="px-5 py-3 font-bold">Status</th>
                  <th className="px-5 py-3 font-bold text-right">Sort</th>
                  <th className="px-5 py-3 font-bold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-admin-border-subtle">
                {visible.map((f) => (
                  <tr key={f.id} className="hover:bg-admin-card-hover transition-colors">
                    <td className="px-5 py-3.5">
                      <p className="font-bold text-admin-text max-w-[200px] truncate">{f.name}</p>
                      {f.description && (
                        <p className="text-xs text-admin-muted max-w-[200px] truncate mt-0.5">{f.description}</p>
                      )}
                    </td>
                    <td className="px-5 py-3.5">
                      <StatusBadge tone={CADENCE_TONE[f.cadence] ?? 'neutral'} variant="dark">
                        {f.cadence.charAt(0).toUpperCase() + f.cadence.slice(1)}
                      </StatusBadge>
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-admin-text whitespace-nowrap">
                      ETB {money(f.contribution_amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right text-admin-text-secondary">{f.total_rounds}</td>
                    <td className="px-5 py-3.5 text-right font-bold text-admin-text whitespace-nowrap">
                      ETB {money(f.payout_amount)}
                    </td>
                    <td className="px-5 py-3.5 text-right font-bold text-admin-text">{f.open_seats}</td>
                    <td className="px-5 py-3.5 text-right text-admin-text-secondary">{f.active_circles}</td>
                    <td className="px-5 py-3.5">
                      <StatusBadge tone={f.is_active ? 'success' : 'neutral'} variant="dark">
                        {f.is_active ? 'Active' : 'Hidden'}
                      </StatusBadge>
                    </td>
                    <td className="px-5 py-3.5 text-right text-admin-muted">{f.sort_order}</td>
                    <td className="px-5 py-3.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => openEdit(f)}
                          className="p-2 rounded-lg text-admin-muted hover:text-brand-600 hover:bg-admin-card-hover transition-colors"
                          aria-label={`Edit ${f.name}`}
                        >
                          <svg viewBox="0 0 24 24" className="w-4 h-4" {...stroke}>
                            <path d="M12 20h9M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
                          </svg>
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmDelete(f)}
                          className="p-2 rounded-lg text-admin-muted hover:text-danger-500 hover:bg-admin-card-hover transition-colors"
                          aria-label={`Delete ${f.name}`}
                        >
                          <svg viewBox="0 0 24 24" className="w-4 h-4" {...stroke}>
                            <path d="M3 6h18M8 6V4h8v2m1 0v14a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V6M10 11v6m4-6v6" />
                          </svg>
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ── Create / edit modal ─────────────────────────────────────────── */}
      {form && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => !saving && setForm(null)} aria-hidden="true" />
          <form
            onSubmit={(e) => void submitForm(e)}
            role="dialog"
            aria-modal="true"
            aria-labelledby="format-dialog-title"
            className="relative w-full max-w-lg rounded-card border border-admin-border bg-admin-card p-6 space-y-4 shadow-2xl"
          >
            <div className="flex items-center justify-between">
              <h3 id="format-dialog-title" className="text-lg font-black text-admin-text">{form.id ? 'Edit Format' : 'New Equb Format'}</h3>
              <button
                type="button"
                onClick={() => setForm(null)}
                disabled={saving}
                className="p-2 rounded-lg text-admin-muted hover:text-admin-text hover:bg-admin-card-hover transition-colors disabled:opacity-40"
                aria-label="Close"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" {...stroke}>
                  <path d="M18 6 6 18M6 6l12 12" />
                </svg>
              </button>
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-admin-muted mb-1.5">Name</label>
              <input
                type="text"
                maxLength={100}
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="Daily 300"
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-admin-muted mb-1.5">Description</label>
              <textarea
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                rows={2}
                maxLength={1000}
                placeholder="Daily 300 Birr for 103 days…"
                className={inputCls + ' resize-none'}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-admin-muted mb-1.5">Cadence</label>
                <select
                  value={form.cadence}
                  onChange={(e) => setForm({ ...form, cadence: e.target.value as FormatFormState['cadence'] })}
                  className={inputCls}
                >
                  <option value="daily">Daily</option>
                  <option value="weekly">Weekly</option>
                  <option value="monthly">Monthly</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-admin-muted mb-1.5">Sort order</label>
                <input
                  type="number"
                  min={0}
                  max={1000000}
                  step={1}
                  required
                  value={form.sort_order}
                  onChange={(e) => setForm({ ...form, sort_order: e.target.value })}
                  className={inputCls}
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-admin-muted mb-1.5">Contribution (ETB)</label>
                <input
                  type="number"
                  min={1}
                  step="0.01"
                  required
                  value={form.contribution_amount}
                  onChange={(e) => setForm({ ...form, contribution_amount: e.target.value })}
                  placeholder="300"
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-admin-muted mb-1.5">Rounds</label>
                <input
                  type="number"
                  min={1}
                  step={1}
                  max={100000}
                  required
                  value={form.total_rounds}
                  onChange={(e) => setForm({ ...form, total_rounds: e.target.value })}
                  placeholder="103"
                  className={inputCls}
                />
              </div>
            </div>

            <label className="flex items-center gap-2.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={form.is_active}
                onChange={(e) => setForm({ ...form, is_active: e.target.checked })}
                className="w-4 h-4 rounded border-admin-border text-brand-600 focus:ring-brand-500/40"
              />
              <span className="text-sm font-semibold text-admin-text">
                Visible to members on the landing page
              </span>
            </label>

            {formError && <p className="text-sm font-semibold text-danger-500">{formError}</p>}

            <div className="flex gap-3 pt-1">
              <button
                type="button"
                onClick={() => setForm(null)}
                disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-lg bg-admin-elevated text-admin-text-secondary text-sm font-bold hover:bg-admin-card-hover transition-colors disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-lg bg-brand-600 text-white text-sm font-bold hover:bg-brand-700 transition-colors disabled:opacity-40 disabled:cursor-wait"
              >
                {saving ? 'Saving…' : form.id ? 'Save changes' : 'Create format'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* ── Delete confirmation ─────────────────────────────────────────── */}
      {confirmDelete && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
          <div className="absolute inset-0 bg-black/60" onClick={() => !saving && setConfirmDelete(null)} aria-hidden="true" />
          <div
            className="relative w-full max-w-md rounded-card border border-admin-border bg-admin-card p-6 shadow-2xl"
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-format-dialog-title"
          >
            <h3 id="delete-format-dialog-title" className="text-lg font-black text-admin-text">Delete &quot;{confirmDelete.name}&quot;?</h3>
            <p className="mt-2 text-sm text-admin-muted">
              The format is removed from the catalogue. Members who already joined keep their running circles.
            </p>
            {formError && <p className="mt-3 text-sm font-semibold text-danger-500">{formError}</p>}
            <div className="mt-5 flex gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete(null)}
                disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-lg bg-admin-elevated text-admin-text-secondary text-sm font-bold hover:bg-admin-card-hover transition-colors disabled:opacity-40"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => void removeFormat()}
                disabled={saving}
                className="flex-1 px-4 py-2.5 rounded-lg bg-danger-500 text-white text-sm font-bold hover:bg-danger-600 transition-colors disabled:opacity-40 disabled:cursor-wait"
              >
                {saving ? 'Deleting…' : 'Delete format'}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
