'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Language } from '@/i18n/config';
import { useAuth } from '@/app/context/AuthContext';
import api from '@/app/services/api';
import { formatETB } from '@/app/components/dashboard/format';
import type { EqubFormat } from '@qalnet/shared-types';

type CycleFilter = 'all' | 'daily' | 'weekly' | 'monthly';

const CYCLE_BADGE: Record<Exclude<CycleFilter, 'all'>, string> = {
  daily: 'bg-[#d4af37]/15 text-[#8a6d1d]',
  weekly: 'bg-brand-50 text-brand-700',
  monthly: 'bg-success-50 text-success-700',
};

const CYCLE_DOT: Record<Exclude<CycleFilter, 'all'>, string> = {
  daily: 'bg-[#d4af37]',
  weekly: 'bg-brand-600',
  monthly: 'bg-success-500',
};

const CYCLE_ORDER: Exclude<CycleFilter, 'all'>[] = ['daily', 'weekly', 'monthly'];

function typeLabel(type: Exclude<CycleFilter, 'all'>, lang: Language): string {
  if (lang === 'am') {
    return type === 'daily' ? 'ዕለታዊ' : type === 'weekly' ? 'ሳምንታዊ' : 'ወርሃዊ';
  }
  if (lang === 'om') {
    return type === 'daily' ? 'Guyyuu' : type === 'weekly' ? 'Torban' : 'Ji\x27a';
  }
  return type === 'daily' ? 'Daily' : type === 'weekly' ? 'Weekly' : 'Monthly';
}

/** "per day" / "per week" / "per month" — the contribution unit. */
function perUnit(type: Exclude<CycleFilter, 'all'>, lang: Language): string {
  if (lang === 'am') {
    return type === 'daily' ? 'በቀን' : type === 'weekly' ? 'በሳምንት' : 'በወር';
  }
  if (lang === 'om') {
    return type === 'daily' ? 'guyyaatti' : type === 'weekly' ? 'torbatti' : 'ji\x27atti';
  }
  return type === 'daily' ? 'per day' : type === 'weekly' ? 'per week' : 'per month';
}

/** "for 103 days" / "for 12 weeks" / "for 6 months" — the full run. */
function forDuration(format: EqubFormat, lang: Language): string {
  const n = format.total_rounds;
  if (lang === 'am') {
    const unit = format.cadence === 'daily' ? 'ቀናት' : format.cadence === 'weekly' ? 'ሳምንታት' : 'ወራት';
    return `ለ ${n} ${unit}`;
  }
  if (lang === 'om') {
    const unit = format.cadence === 'daily' ? 'guyyaa' : format.cadence === 'weekly' ? 'torban' : 'ji\x27a';
    return `${unit} ${n}f`;
  }
  const unit = format.cadence === 'daily' ? 'days' : format.cadence === 'weekly' ? 'weeks' : 'months';
  return `for ${n} ${unit}`;
}

interface Plan {
  type: Exclude<CycleFilter, 'all'>;
  en: string;
  am: string;
  om: string;
  tagEn: string;
  tagAm: string;
  tagOm: string;
}

/** Cadence tiles — modeled on how leading Ethiopian equb apps (My Ekub,
 *  Hageregna, Atrafi) present contribution formats as tappable plans. */
const PLANS: Plan[] = [
  {
    type: 'daily',
    en: 'Daily Equbs',
    am: 'ዕለታዊ እቁቦች',
    om: 'Guyyuu Equb',
    tagEn: 'Small daily contributions, quick cash flow.',
    tagAm: 'አነስተኛ ዕለታዊ መዋጮ፣ ፈጣን የገንዘብ ማዞር።',
    tagOm: 'Gumaacha guyyaa xiqqaa, qarshii saffisaan naanna\u27aa.',
  },
  {
    type: 'weekly',
    en: 'Weekly Equbs',
    am: 'ሳምንታዊ እቁቦች',
    om: 'Torban Equb',
    tagEn: 'Balanced weekly savings, dependable payout.',
    tagAm: 'የተመጣጠነ ሳምንታዊ ቁጠባ፣ የተረጋገጠ ክፍያ።',
    tagOm: 'Qusannaa torbanii mijaa\u27aa, kafaltii amanamtuu.',
  },
  {
    type: 'monthly',
    en: 'Monthly Equbs',
    am: 'ወርሃዊ እቁቦች',
    om: 'Ji\x27a Equb',
    tagEn: 'One contribution a month for big goals.',
    tagAm: 'ለትላልቅ ግቦች በወር አንድ መዋጮ።',
    tagOm: 'Gumaacha tokko ji\x27aan kaayyoo guddaa galchuuf.',
  },
];

interface AvailableEqubsProps {
  lang: Language;
  onJoinClick: () => void;
}

/**
 * Offline preview of the curated catalogue — mirrors the migration 015 seed.
 * Shown ONLY when the backend is unreachable so the landing page never goes
 * blank. Live stats are masked (`null` → "—") so the preview never shows
 * fake seat/member counts; joining still requires the real API.
 */
const FALLBACK_FORMATS: EqubFormat[] = [
  {
    id: 'offline-daily-300',
    name: 'Daily 300',
    description: 'Daily 300 Birr for 103 days — a small daily contribution that builds a steady payout pot.',
    cadence: 'daily',
    contribution_amount: 300,
    total_rounds: 103,
    payout_amount: 30900,
    is_active: true,
    sort_order: 10,
    created_at: '',
    updated_at: '',
    active_circles: null,
    open_seats: null,
    members: null,
  },
  {
    id: 'offline-daily-1500',
    name: 'Daily 1,500',
    description: 'Daily 1,500 Birr for 103 days — bigger daily saving, bigger payout.',
    cadence: 'daily',
    contribution_amount: 1500,
    total_rounds: 103,
    payout_amount: 154500,
    is_active: true,
    sort_order: 20,
    created_at: '',
    updated_at: '',
    active_circles: null,
    open_seats: null,
    members: null,
  },
  {
    id: 'offline-weekly-2000',
    name: 'Weekly 2,000',
    description: 'Weekly 2,000 Birr for 12 weeks — balanced weekly saving with a dependable payout.',
    cadence: 'weekly',
    contribution_amount: 2000,
    total_rounds: 12,
    payout_amount: 24000,
    is_active: true,
    sort_order: 30,
    created_at: '',
    updated_at: '',
    active_circles: null,
    open_seats: null,
    members: null,
  },
  {
    id: 'offline-monthly-10000',
    name: 'Monthly 10,000',
    description: 'Monthly 10,000 Birr for 6 months — one contribution a month toward a large payout.',
    cadence: 'monthly',
    contribution_amount: 10000,
    total_rounds: 6,
    payout_amount: 60000,
    is_active: true,
    sort_order: 40,
    created_at: '',
    updated_at: '',
    active_circles: null,
    open_seats: null,
    members: null,
  },
];

export default function AvailableEqubs({ lang, onJoinClick }: AvailableEqubsProps) {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [formats, setFormats] = useState<EqubFormat[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const [filter, setFilter] = useState<CycleFilter>('all');
  const [query, setQuery] = useState('');
  const [joiningId, setJoiningId] = useState<string | null>(null);

  const t = (en: string, am: string, om: string) =>
    lang === 'am' ? am : lang === 'om' ? om : en;

  useEffect(() => {
    let cancelled = false;
    api.equbAPI
      .listFormats()
      .then((data) => {
        if (!cancelled) {
          setFormats(data);
          setOffline(false);
        }
      })
      .catch(() => {
        // Backend unreachable (e.g. DB down) — keep the landing page alive
        // with an honest offline preview of the curated catalogue.
        if (!cancelled) {
          setFormats(FALLBACK_FORMATS);
          setOffline(true);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const counts = useMemo(() => {
    const c: Record<CycleFilter, number> = { all: formats.length, daily: 0, weekly: 0, monthly: 0 };
    for (const f of formats) c[f.cadence] += 1;
    return c;
  }, [formats]);

  const stats = useMemo(() => {
    const openSeats =
      formats.length > 0 && formats.every((f) => f.open_seats != null)
        ? formats.reduce((sum, f) => sum + (f.open_seats ?? 0), 0)
        : null;
    const largestPayout = formats.reduce((max, f) => Math.max(max, Number(f.payout_amount) || 0), 0);
    return { openSeats, largestPayout };
  }, [formats]);

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase();
    return formats.filter((f) => {
      if (filter !== 'all' && f.cadence !== filter) return false;
      if (q && !f.name.toLowerCase().includes(q)) return false;
      return true;
    });
  }, [formats, filter, query]);

  /** Groups visible formats by cadence so the list reads like a menu of
   *  concrete formats ("Daily 300 for 103 days"), the My Ekub approach. */
  const groups = useMemo(
    () =>
      CYCLE_ORDER.map((type) => ({
        type,
        items: visible.filter((f) => f.cadence === type),
      })).filter((g) => g.items.length > 0),
    [visible],
  );

  const handleJoin = async (format: EqubFormat) => {
    if (offline) {
      setJoinError('The Equb catalogue is in preview mode. Reconnect to the service to join a live circle.');
      return;
    }
    if (!isAuthenticated) {
      onJoinClick();
      return;
    }
    setJoiningId(format.id);
    try {
      const { equbId } = await api.equbAPI.joinFormat(format.id);
      router.push(`/equbs/${equbId}`);
    } catch (err) {
      setJoinError(err instanceof Error ? err.message : 'Failed to join this format');
      setJoiningId(null);
    }
  };

  const renderFormatCard = (format: EqubFormat) => {
    const type = format.cadence;
    const amount = Number(format.contribution_amount).toLocaleString('en-US');
    return (
      <article
        key={format.id}
        className="group bg-white rounded-2xl border border-slate-200 shadow-sm hover:shadow-2xl hover:shadow-brand-900/10 hover:-translate-y-1.5 transition-all duration-300 overflow-hidden flex flex-col"
      >
        <div className="h-1.5 w-full bg-gradient-to-r from-brand-600 via-[#d4af37] to-brand-600" />
        <div className="p-4 sm:p-5 flex-1 flex flex-col">
          <div className="flex items-center justify-between gap-2">
            <span
              className={`inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[10px] sm:text-[11px] font-black ${CYCLE_BADGE[type]}`}
            >
              <span className={`w-1.5 h-1.5 rounded-full ${CYCLE_DOT[type]}`} aria-hidden="true" />
              {typeLabel(type, lang)}
            </span>
            <span
              className={`inline-flex items-center gap-1 text-[11px] font-black ${format.open_seats === null ? 'text-slate-400' : (format.open_seats ?? 0) > 0 ? 'text-success-600' : 'text-slate-500'}`}
            >
              <span
                className={`w-1.5 h-1.5 rounded-full ${format.open_seats === null ? 'bg-slate-300' : (format.open_seats ?? 0) > 0 ? 'bg-success-500' : 'bg-slate-400'}`}
                aria-hidden="true"
              />
              {format.open_seats === null
                ? t('Preview', 'ቅድመ-እይታ', 'Ilaalcha')
                : (format.open_seats ?? 0) > 0
                  ? `${format.open_seats} ${t('seats open', 'ክፍት ቦታ', 'bakka bana')}`
                  : t('Starting soon', 'በቅርቡ ይጀምራል', 'Dafan jalqaba')}
            </span>
          </div>

          {/* Format: "Daily 300" + "for 103 days" — the My Ekub product look */}
          <div className="mt-4">
            <p className="text-2xl sm:text-3xl font-black text-slate-900 leading-none">
              {amount}
              <span className="ml-1.5 text-base sm:text-lg font-black text-brand-600">ETB</span>
            </p>
            <p className="mt-2 text-sm text-slate-500">
              {perUnit(type, lang)} ·{' '}
              <span className="font-bold text-slate-700">{forDuration(format, lang)}</span>
            </p>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="bg-brand-50 rounded-xl p-3 min-w-0">
              <p className="text-[10px] sm:text-[11px] font-semibold text-brand-700/70 uppercase tracking-wider">
                {t('Payout', 'ክፍያ', 'Kafaltii')}
              </p>
              <p className="mt-0.5 text-sm sm:text-base font-black text-brand-700 truncate">
                {formatETB(Number(format.payout_amount))}
              </p>
            </div>
            <div className="bg-slate-50 rounded-xl p-3 min-w-0">
              <p className="text-[10px] sm:text-[11px] font-semibold text-slate-400 uppercase tracking-wider">
                {t('Members', 'አባላት', 'Miemba')}
              </p>
              <p className="mt-0.5 text-sm sm:text-base font-black text-slate-800 truncate">
                {format.members === null ? '—' : format.members}
                {format.members !== null && (
                  <span className="text-slate-400"> {t('joined', 'ተቀላቅለዋል', 'galmaa\u27aan')}</span>
                )}
              </p>
            </div>
          </div>

          {format.description && (
            <p className="mt-3 text-xs sm:text-sm text-slate-500 leading-relaxed line-clamp-2">
              {format.description}
            </p>
          )}

          <div className="mt-auto pt-4 border-t border-slate-100 flex gap-2">
            <button
              type="button"
              disabled={offline || joiningId === format.id}
              onClick={() => void handleJoin(format)}
              className={
                isAuthenticated
                  ? 'flex-1 px-3 py-2.5 rounded-xl bg-brand-600 text-white text-sm font-bold hover:bg-brand-700 shadow-lg shadow-brand-600/25 transition-all disabled:opacity-60 disabled:cursor-wait'
                  : 'flex-1 px-3 py-2.5 rounded-xl bg-gradient-to-r from-[#d4af37] via-[#ecc860] to-[#d4af37] text-[#314fa0] text-sm font-black hover:shadow-lg hover:shadow-[#d4af37]/30 transition-all disabled:opacity-60 disabled:cursor-wait'
              }
            >
              {offline
                ? 'Preview only'
                : joiningId === format.id
                ? t('Joining...', 'በመቀላቀል ላይ...', 'Galmaa\x27aa jira...')
                : isAuthenticated
                  ? t('Join this Equb', 'ይህን እቁብ ተቀላቀል', 'Equb kana qabadhu')
                  : t('Join to Save', 'ተቀላቀል እና ቆጥበ', 'Galmaa\x27iitii qusadhu')}
            </button>
          </div>
        </div>
      </article>
    );
  };

  return (
    <section id="available-equbs" className="py-14 sm:py-20 px-3 sm:px-4">
      <div className="max-w-7xl mx-auto">
        {/* ── Section header + key stats ─────────────────────────────────── */}
        <div className="flex flex-col lg:flex-row lg:items-end lg:justify-between gap-5 sm:gap-6 mb-8 sm:mb-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-sm text-white text-[11px] sm:text-xs font-bold uppercase tracking-widest">
              <span className="w-1.5 h-1.5 rounded-full bg-[#d4af37]" aria-hidden="true" />
              {t('Equb formats', 'የእቁብ አይነቶች', 'Gosa Equb')}
            </span>
            <h2 className="mt-3 sm:mt-4 text-2xl sm:text-4xl lg:text-5xl font-black text-white drop-shadow-lg tracking-tight">
              {t('Available Equbs', 'የሚገኙ እቁቦች', 'Equb\x27u jiran')}
            </h2>
            <p className="mt-2 sm:mt-3 text-white/90 text-sm sm:text-lg drop-shadow-md">
              {t(
                'Choose a daily, weekly or monthly format that fits your budget.',
                'ከበጀትዎ ጋር የሚስማማ ዕለታዊ፣ ሳምንታዊ ወይም ወርሃዊ አይነት ይምረጡ።',
                'Gosa guyyaa, torbanii ykn ji\x27aa bajata kee wajjin walsimu filadhu.',
              )}
            </p>
          </div>

          {/* Stats — scrollable on the smallest screens so nothing overflows */}
          <div className="-mx-3 sm:mx-0 px-3 sm:px-0 overflow-x-auto no-scrollbar">
            <div className="grid grid-cols-3 gap-2 sm:gap-3 w-full min-w-[300px] sm:min-w-0">
              {[
                { value: loading ? '—' : formats.length, label: t('Formats', 'አይነቶች', 'Gosa') },
                { value: loading ? '—' : stats.openSeats === null ? '—' : stats.openSeats, label: t('Open seats', 'ክፍት ቦታ', 'Bakka baname') },
                { value: loading ? '—' : stats.largestPayout ? formatETB(stats.largestPayout) : '—', label: t('Largest pot', 'ትልቁ ማሰባሰብያ', 'Guddaan kiyya') },
              ].map((s) => (
                <div
                  key={s.label}
                  className="glass-panel rounded-2xl px-3 py-3 sm:px-4 sm:py-3.5 text-center min-w-0"
                >
                  <p className="text-base sm:text-xl font-black text-brand-700 truncate">{s.value}</p>
                  <p className="mt-0.5 text-[10px] sm:text-[11px] font-bold text-slate-500 uppercase tracking-wide truncate">
                    {s.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ── Search ─────────────────────────────────────────────────────── */}
        <div className="glass-panel rounded-2xl p-2.5 sm:p-3 mb-6 sm:mb-8">
          <div className="relative">
            <svg
              className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400"
              fill="none"
              stroke="currentColor"
              strokeWidth={2}
              viewBox="0 0 24 24"
              aria-hidden="true"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z"
              />
            </svg>
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t('Search formats...', 'አይነቶችን ይፈልጉ...', 'Gosa barbaadi...')}
              className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-white border border-slate-200 text-sm text-slate-800 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-brand-500/40 focus:border-brand-400 transition-all"
            />
            {query && (
              <button
                onClick={() => setQuery('')}
                aria-label={t('Clear search', 'ፍለጋ አጽዳ', 'Barbaaddi qulqullessi')}
                className="absolute right-3 top-1/2 -translate-y-1/2 w-6 h-6 flex items-center justify-center rounded-full text-slate-400 hover:bg-slate-100 hover:text-slate-600 transition-colors"
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            )}
          </div>
        </div>

        {/* ── Daily / Weekly / Monthly plan tiles ────────────────────────── */}
        <div
          className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4 mb-8 sm:mb-10"
          role="tablist"
          aria-label={t('Equb cadence', 'የእቁብ እብነበረድ', 'Saffisa Equb')}
        >
          {PLANS.map((plan) => {
            const type = plan.type;
            const active = filter === type;
            return (
              <button
                key={type}
                role="tab"
                aria-selected={active}
                onClick={() => setFilter(active ? 'all' : type)}
                className={`group text-left rounded-2xl p-4 sm:p-5 border-2 transition-all duration-300 ${
                  active
                    ? 'border-brand-600 bg-brand-50 ring-2 ring-brand-600/25 shadow-lg shadow-brand-900/10'
                    : 'border-slate-200 bg-white hover:border-brand-300 hover:shadow-lg hover:-translate-y-0.5'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-black ${CYCLE_BADGE[type]}`}
                  >
                    <span className={`w-1.5 h-1.5 rounded-full ${CYCLE_DOT[type]}`} aria-hidden="true" />
                    {t(plan.en, plan.am, plan.om)}
                  </span>
                  {active && (
                    <span className="inline-flex items-center justify-center w-5 h-5 rounded-full bg-brand-600 text-white">
                      <svg className="w-3 h-3" fill="none" stroke="currentColor" strokeWidth={3} viewBox="0 0 24 24" aria-hidden="true">
                        <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                  )}
                </div>

                <p className={`mt-3 text-base sm:text-lg font-black ${active ? 'text-brand-700' : 'text-slate-900'}`}>
                  {t(plan.en, plan.am, plan.om)}
                </p>
                <p className={`mt-1 text-xs sm:text-sm leading-relaxed ${active ? 'text-brand-700/80' : 'text-slate-500'}`}>
                  {t(plan.tagEn, plan.tagAm, plan.tagOm)}
                </p>

                <div className={`mt-4 pt-3 flex items-center justify-between border-t ${active ? 'border-brand-100' : 'border-slate-100'}`}>
                  <span className={`text-[11px] sm:text-xs font-bold ${active ? 'text-brand-700' : 'text-slate-500'}`}>
                    {loading ? '…' : counts[type] > 0
                      ? t(`${counts[type]} formats`, `${counts[type]} አይነቶች`, `${counts[type]} gosa`)
                      : t('No formats yet', 'እስካሁን የለም', 'Hanga amma hin jiru')}
                  </span>
                  <span
                    className={`inline-flex items-center gap-1 text-[11px] sm:text-xs font-black uppercase tracking-wide transition-colors ${
                      active ? 'text-brand-600' : 'text-slate-400 group-hover:text-brand-600'
                    }`}
                  >
                    {t('Browse', 'ይመልከቱ', 'Ilaali')}
                    <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" strokeWidth={2.5} viewBox="0 0 24 24" aria-hidden="true">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </span>
                </div>
              </button>
            );
          })}
        </div>

        {/* ── Cards / states ─────────────────────────────────────────────── */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
            {Array.from({ length: 6 }).map((_, i) => (
              <div
                key={i}
                className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4"
                aria-hidden="true"
              >
                <div className="h-5 w-2/3 rounded bg-slate-100 animate-pulse" />
                <div className="h-3 w-1/3 rounded bg-slate-100 animate-pulse" />
                <div className="grid grid-cols-2 gap-3 pt-2">
                  <div className="h-10 rounded-lg bg-slate-100 animate-pulse" />
                  <div className="h-10 rounded-lg bg-slate-100 animate-pulse" />
                </div>
                <div className="h-10 rounded-xl bg-slate-100 animate-pulse" />
              </div>
            ))}
          </div>
        ) : visible.length === 0 ? (
          <div className="glass-panel max-w-xl mx-auto rounded-2xl p-8 sm:p-10 text-center">
            <div className="mx-auto w-14 sm:w-16 h-14 sm:h-16 rounded-full bg-brand-50 flex items-center justify-center mb-4">
              <span className="text-2xl sm:text-3xl">🤝</span>
            </div>
            <h3 className="text-lg sm:text-xl font-black text-slate-900 mb-2">
              {query || filter !== 'all'
                ? t('No matches found', 'ምንም አልተገኘም', 'Walitti hin dhufne')
                : t('No formats available', 'አሁን ምንም አይነት የለም', 'Amma gosa hin jiru')}
            </h3>
            <p className="text-sm text-slate-600 mb-6">
              {query || filter !== 'all'
                ? t('Try a different search or cadence.', 'በሌላ ፍለጋ ወይም እብነበረድ ይሞክሩ።', 'Barbaaddii ykn saffisa addaan itti yaali.')
                : t('New formats open regularly. Check back soon!', 'አዳዲስ አይነቶች በመደበኛነት ይከፈታሉ። በቅርቡ ይመለሱ!', 'Gosa haaraan yeroo yeroo banamu. Yeroo dhiyoo deebi\x27aa!')}
            </p>
            {(query || filter !== 'all') && (
              <button
                onClick={() => {
                  setQuery('');
                  setFilter('all');
                }}
                className="px-5 py-2 rounded-xl bg-brand-600 text-white text-sm font-bold hover:bg-brand-700 transition-all"
              >
                {t('Reset filters', 'ማጣሪያዎችን አስተካክል', 'Filtira deebisi')}
              </button>
            )}
          </div>
        ) : (
          <>
            {offline && (
              <div className="glass-panel rounded-2xl px-4 py-3 mb-6 text-sm font-semibold text-slate-600" role="status">
                {t(
                  'Preview mode — live seat & member counts appear once the database is online.',
                  'የቅድመ-እይታ ሁነታ — የቀጥታ ቦታ እና አባል ብዛት ዳታቤዝ ሲገናኝ ይታያል።',
                  'Haala ilaalchaa — lakkoofsi bakkaa fi miembaa yeroodha amma daata baasiin dhiyaatu.',
                )}
              </div>
            )}
            {joinError && (
              <div className="rounded-2xl px-4 py-3 mb-6 bg-danger-50 border border-danger-200 text-sm font-semibold text-danger-700">
                {joinError}
              </div>
            )}
            <div className="space-y-10 sm:space-y-12">
              {groups.map((group) => (
                <div key={group.type}>
                  <div className="flex items-center gap-3 mb-4 sm:mb-6">
                    <span className={`w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full ${CYCLE_DOT[group.type]}`} aria-hidden="true" />
                    <h3 className="text-xl sm:text-2xl lg:text-3xl font-black text-white drop-shadow-lg tracking-tight">
                      {group.items.length} {typeLabel(group.type, lang)}{' '}
                      {t('formats', 'አይነቶች', 'gosa')}
                    </h3>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {group.items.map((format) => renderFormatCard(format))}
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
