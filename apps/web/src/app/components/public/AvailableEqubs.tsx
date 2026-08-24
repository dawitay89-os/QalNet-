'use client';

import { useEffect, useMemo, useState, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import type { Language } from '@/i18n/config';
import api from '@/app/services/api';
import type { EqubFormat } from '@qalnet/shared-types';

type CycleFilter = 'all' | 'daily' | 'weekly' | 'monthly';

interface AvailableEqubsProps {
  lang: Language;
}

function typeLabel(type: Exclude<CycleFilter, 'all'>, lang: Language): string {
  const labels: Record<Language, Record<Exclude<CycleFilter, 'all'>, string>> = {
    en: { daily: 'Daily', weekly: 'Weekly', monthly: 'Monthly' },
    am: { daily: 'ዕለታዊ', weekly: 'ሳምንታዊ', monthly: 'ወርሃዊ' },
    om: { daily: 'Guyyuu', weekly: 'Torban', monthly: "Ji'a" },
    ti: { daily: 'ዕለታዊ', weekly: 'ሳምንታዊ', monthly: 'ወርሃዊ' },
  };
  return labels[lang]?.[type] ?? type;
}

function t(lang: Language, en: string, am: string, om: string, ti?: string): string {
  if (lang === 'am') return am;
  if (lang === 'om') return om;
  if (lang === 'ti' && ti) return ti;
  return en;
}

function formatETB(amount: number): string {
  return amount.toLocaleString('en-US');
}

function cadenceGradient(cadence: string): string {
  switch (cadence) {
    case 'daily': return 'from-blue-600 to-blue-700';
    case 'weekly': return 'from-emerald-600 to-emerald-700';
    case 'monthly': return 'from-purple-600 to-purple-700';
    default: return 'from-gray-600 to-gray-700';
  }
}

function cadenceIcon(cadence: string, cls = 'w-5 h-5'): React.ReactNode {
  switch (cadence) {
    case 'daily':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      );
    case 'weekly':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M6.75 3v2.25M17.25 3v2.25M3 18.75V7.5a2.25 2.25 0 012.25-2.25h13.5A2.25 2.25 0 0121 7.5v11.25m-18 0A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75m-18 0v-7.5A2.25 2.25 0 015.25 9h13.5A2.25 2.25 0 0121 11.25v7.5" />
        </svg>
      );
    case 'monthly':
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
        </svg>
      );
    default:
      return null;
  }
}

function UsersIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z" />
    </svg>
  );
}

function ArrowRightIcon({ className = 'w-4 h-4' }: { className?: string }) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
      <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
    </svg>
  );
}

const FALLBACK_FORMATS: EqubFormat[] = [
  { id: 'daily-300', name: 'Daily 300', description: 'Save 300 ETB daily and receive 30,900 ETB at the end of 103 days', cadence: 'daily', contribution_amount: 300, total_rounds: 103, payout_amount: 30900, is_active: true, sort_order: 10, created_at: '', updated_at: '', active_circles: 3, open_seats: 12, members: 45 },
  { id: 'daily-500', name: 'Daily 500', description: 'Save 500 ETB daily and receive 51,500 ETB at the end of 103 days', cadence: 'daily', contribution_amount: 500, total_rounds: 103, payout_amount: 51500, is_active: true, sort_order: 15, created_at: '', updated_at: '', active_circles: 5, open_seats: 8, members: 62 },
  { id: 'daily-1500', name: 'Daily 1,500', description: 'Save 1,500 ETB daily and receive 154,500 ETB at the end of 103 days', cadence: 'daily', contribution_amount: 1500, total_rounds: 103, payout_amount: 154500, is_active: true, sort_order: 20, created_at: '', updated_at: '', active_circles: 2, open_seats: 5, members: 28 },
  { id: 'weekly-1000', name: 'Weekly 1,000', description: 'Save 1,000 ETB weekly and receive 12,000 ETB after 12 weeks', cadence: 'weekly', contribution_amount: 1000, total_rounds: 12, payout_amount: 12000, is_active: true, sort_order: 25, created_at: '', updated_at: '', active_circles: 4, open_seats: 16, members: 32 },
  { id: 'weekly-2000', name: 'Weekly 2,000', description: 'Save 2,000 ETB weekly and receive 24,000 ETB after 12 weeks', cadence: 'weekly', contribution_amount: 2000, total_rounds: 12, payout_amount: 24000, is_active: true, sort_order: 30, created_at: '', updated_at: '', active_circles: 3, open_seats: 10, members: 26 },
  { id: 'weekly-5000', name: 'Weekly 5,000', description: 'Save 5,000 ETB weekly and receive 60,000 ETB after 12 weeks', cadence: 'weekly', contribution_amount: 5000, total_rounds: 12, payout_amount: 60000, is_active: true, sort_order: 35, created_at: '', updated_at: '', active_circles: 1, open_seats: 6, members: 18 },
  { id: 'monthly-5000', name: 'Monthly 5,000', description: 'Save 5,000 ETB monthly and receive 30,000 ETB after 6 months', cadence: 'monthly', contribution_amount: 5000, total_rounds: 6, payout_amount: 30000, is_active: true, sort_order: 38, created_at: '', updated_at: '', active_circles: 6, open_seats: 20, members: 48 },
  { id: 'monthly-10000', name: 'Monthly 10,000', description: 'Save 10,000 ETB monthly and receive 60,000 ETB after 6 months', cadence: 'monthly', contribution_amount: 10000, total_rounds: 6, payout_amount: 60000, is_active: true, sort_order: 40, created_at: '', updated_at: '', active_circles: 4, open_seats: 14, members: 34 },
  { id: 'monthly-20000', name: 'Monthly 20,000', description: 'Save 20,000 ETB monthly and receive 120,000 ETB after 6 months', cadence: 'monthly', contribution_amount: 20000, total_rounds: 6, payout_amount: 120000, is_active: true, sort_order: 45, created_at: '', updated_at: '', active_circles: 2, open_seats: 8, members: 16 },
];

function FormatCard({
  format,
  lang,
  onNavigate,
  index,
}: {
  format: EqubFormat;
  lang: Language;
  onNavigate: (id: string) => void;
  index: number;
}) {
  const amount = formatETB(format.contribution_amount);
  const payout = formatETB(format.payout_amount);
  const openSeats = format.open_seats ?? 0;
  const members = format.members ?? 0;
  const isFull = openSeats === 0;
  const totalCapacity = format.total_rounds;
  const seatPercent = totalCapacity > 0 ? Math.round((members / totalCapacity) * 100) : 0;
  const durationLabel = format.cadence === 'daily' ? t(lang, 'days', 'ቀናት', 'guyyaa')
    : format.cadence === 'weekly' ? t(lang, 'weeks', 'ሳምንታት', 'torban')
    : t(lang, 'months', 'ወራት', "ji'aa");

  return (
    <div
      className="bg-white rounded-2xl overflow-hidden shadow-md hover:shadow-xl transition-all duration-300 flex flex-col group"
      style={{ animationDelay: `${index * 60}ms` }}
    >
      <div className={`bg-gradient-to-r ${cadenceGradient(format.cadence)} text-white p-4`}>
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-2xl font-black tracking-tight">
              {amount} <span className="text-sm font-semibold opacity-80">{t(lang, 'ETB', 'ብር', 'Birr')}</span>
            </p>
            <p className="text-xs text-white/60 mt-0.5 font-medium">
              {t(lang, 'Payout', 'ክፍያ', 'Baasii')} {payout} {t(lang, 'ETB', 'ብር', 'Birr')}
            </p>
          </div>
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-white/20 text-white backdrop-blur-sm">
            {cadenceIcon(format.cadence, 'w-3.5 h-3.5')}
            {typeLabel(format.cadence as Exclude<CycleFilter, 'all'>, lang)}
          </span>
        </div>
      </div>

      <div className="p-4 flex-1 flex flex-col">
        <h4 className="font-bold text-gray-900 text-base mb-1">{format.name}</h4>
        {format.description && (
          <p className="text-xs text-gray-500 mb-3 leading-relaxed line-clamp-2">{format.description}</p>
        )}

        <div className="space-y-2 mb-4 text-sm flex-1">
          <div className="flex items-center justify-between">
            <span className="text-gray-500 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
              {t(lang, 'Goal', 'ግ涣ስ', 'Tureedhaa')}
            </span>
            <span className="font-bold text-gray-900">{payout} {t(lang, 'ETB', 'ብር', 'Birr')}</span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 flex items-center gap-1.5">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
              {t(lang, 'Duration', 'ጊዜ', 'Yeroo')}
            </span>
            <span className="font-semibold text-gray-900">
              {format.total_rounds} {durationLabel}
            </span>
          </div>
          <div className="flex items-center justify-between">
            <span className="text-gray-500 flex items-center gap-1.5">
              <UsersIcon className="w-4 h-4" />
              {t(lang, 'Members', 'አባላት', 'Meechaloota')}
            </span>
            <span className="font-semibold text-gray-900">
              {members} {t(lang, 'joined', 'ተቀላቀሉ', "galmaa'aman")}
            </span>
          </div>
        </div>

        <div className="mb-4">
          <div className="w-full bg-gray-100 rounded-full h-2 overflow-hidden">
            <div
              className={`h-2 rounded-full transition-all duration-700 ${
                isFull ? 'bg-red-400' : seatPercent > 70 ? 'bg-amber-400' : 'bg-emerald-400'
              }`}
              style={{ width: `${Math.min(seatPercent, 100)}%` }}
            />
          </div>
          <div className="flex items-center justify-between mt-1.5">
            <p className="text-xs text-gray-500">
              {members}/{totalCapacity} {t(lang, 'seats', 'ቦታዎች', 'fakkiin')}
            </p>
            {openSeats > 0 ? (
              <p className="text-xs font-semibold text-emerald-600">
                {openSeats} {t(lang, 'open', 'ክፍት', 'banuu')}
              </p>
            ) : (
              <p className="text-xs font-semibold text-red-500">
                {t(lang, 'Full', 'ሙሉ', 'Guutuu')}
              </p>
            )}
          </div>
        </div>

        <div className="mt-auto">
          <button
            onClick={() => onNavigate(format.id)}
            disabled={isFull}
            className={`
              w-full font-bold rounded-xl transition-all duration-200
              py-3 px-4 text-sm
              flex items-center justify-center gap-2
              focus:outline-none focus:ring-2 focus:ring-offset-2
              ${
                isFull
                  ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.98] focus:ring-blue-500 shadow-sm hover:shadow-md'
              }
            `}
          >
            {isFull ? (
              t(lang, 'Circle Full', 'ክብሎ ሙሉ ነው', 'Golaa Guutuu')
            ) : (
              <>
                {t(lang, 'View Details', 'ዝርዝር ይመልከቱ', "Fayyadama ilaali")}
                <ArrowRightIcon className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

function LoadingSkeleton() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="bg-white/10 rounded-2xl overflow-hidden">
          <div className="h-24 bg-white/5 animate-pulse" />
          <div className="p-4 space-y-3">
            <div className="h-5 bg-white/5 rounded animate-pulse w-1/3" />
            <div className="space-y-2">
              <div className="h-4 bg-white/5 rounded animate-pulse" />
              <div className="h-4 bg-white/5 rounded animate-pulse w-2/3" />
              <div className="h-4 bg-white/5 rounded animate-pulse w-1/2" />
            </div>
            <div className="h-2 bg-white/5 rounded-full animate-pulse" />
            <div className="h-10 bg-white/5 rounded-xl animate-pulse" />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function AvailableEqubs({ lang }: AvailableEqubsProps) {
  const router = useRouter();
  const [formats, setFormats] = useState<EqubFormat[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [filter, setFilter] = useState<CycleFilter>('all');
  const [animating, setAnimating] = useState(false);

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
        if (!cancelled) {
          setFormats(FALLBACK_FORMATS);
          setOffline(true);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
          setTimeout(() => setAnimating(true), 50);
        }
      });
    return () => { cancelled = true; };
  }, []);

  const visible = useMemo(() => {
    return formats.filter((f) => filter === 'all' || f.cadence === filter);
  }, [formats, filter]);

  const groups = useMemo(() => {
    const order: Exclude<CycleFilter, 'all'>[] = ['daily', 'weekly', 'monthly'];
    return order
      .map((type) => ({ type, items: visible.filter((f) => f.cadence === type) }))
      .filter((g) => g.items.length > 0);
  }, [visible]);

  const totalMembers = useMemo(() => formats.reduce((sum, f) => sum + (f.members ?? 0), 0), [formats]);
  const totalOpenSeats = useMemo(() => formats.reduce((sum, f) => sum + (f.open_seats ?? 0), 0), [formats]);
  const totalCircles = useMemo(() => formats.reduce((sum, f) => sum + (f.active_circles ?? 0), 0), [formats]);

  const handleViewDetails = useCallback((formatId: string) => {
    router.push(`/equb-formats/${formatId}`);
  }, [router]);

  const filterOptions: { key: CycleFilter; label: string }[] = [
    { key: 'all', label: t(lang, 'All', 'ሁሉንም', 'Hunda') },
    { key: 'daily', label: typeLabel('daily', lang) },
    { key: 'weekly', label: typeLabel('weekly', lang) },
    { key: 'monthly', label: typeLabel('monthly', lang) },
  ];

  return (
    <section className="w-full py-8 sm:py-10 md:py-14 px-4 sm:px-6">
      <div className="w-full max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <div className="flex items-center gap-2 mb-3">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center">
              <svg className="w-5 h-5 text-white" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            </div>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white drop-shadow-lg">
              {t(lang, 'Available Equbs', 'የሚገኙ እቁቦች', "Equbu Jiran")}
            </h2>
          </div>
          <p className="text-sm sm:text-base text-white/70 max-w-xl ml-10">
            {t(
              lang,
              'Pick a savings plan that fits your budget. Join a circle, contribute regularly, and receive the full pot when your turn arrives.',
              'ከበጀትዎ ጋር የሚስማማ የቁጠባ ዕቅድ ይምረጡ። በክበብ ውስጥ ተቀላቀሉ፣ በየግዜው አስተዋይ አድርጉ፣ ጊዜዎ ሲደርስ ሙሉ በሙሉ ይቀበሉ።',
              'Bajata kee wajjin walsimu filadhu. Golaa keessatti galmaa\'u, yeroo hundaa kaffali, yeroon kee guutuu fudhadhu.',
            )}
          </p>
        </div>

        {!loading && !offline && formats.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
            <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/10">
              <p className="text-2xl font-black text-white">{totalMembers.toLocaleString()}</p>
              <p className="text-xs text-white/50 font-medium">{t(lang, 'Active Members', 'ንቅ አባላት', 'Miseensa Hojirra')}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/10">
              <p className="text-2xl font-black text-white">{totalCircles}</p>
              <p className="text-xs text-white/50 font-medium">{t(lang, 'Active Circles', 'ንቅ ክበቦች', 'Golaa Hojirra')}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/10">
              <p className="text-2xl font-black text-emerald-400">{totalOpenSeats}</p>
              <p className="text-xs text-white/50 font-medium">{t(lang, 'Open Seats', 'ክፍት ቦታ', 'Fakkiin Banuu')}</p>
            </div>
            <div className="bg-white/10 backdrop-blur-sm rounded-xl px-4 py-3 border border-white/10">
              <p className="text-2xl font-black text-white">{formats.length}</p>
              <p className="text-xs text-white/50 font-medium">{t(lang, 'Plans Available', 'የሚገኙ ዕቅዶች', 'Filannoo Jira')}</p>
            </div>
          </div>
        )}

        {offline && (
          <div className="mb-6 bg-amber-500/20 border border-amber-400/40 rounded-xl px-4 py-3 flex items-center gap-3">
            <svg className="w-5 h-5 text-amber-300 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
            </svg>
            <p className="text-sm text-amber-200">
              {t(
                lang,
                'Showing demo data — the server is currently unavailable.',
                'የዲሞ መረጃ እየተቀመጠ ነው — ሰርቨሩ በሁኔታው አይደለም።',
                'Daata demo agarsiisa — sarvee amma keessatti hin jiru.',
              )}
            </p>
          </div>
        )}

        <div className="mb-6 flex flex-wrap gap-2 sm:gap-3">
          {filterOptions.map((opt) => (
            <button
              key={opt.key}
              onClick={() => setFilter(opt.key)}
              className={`
                px-4 py-2 rounded-xl text-sm font-semibold transition-all duration-200
                ${
                  filter === opt.key
                    ? 'bg-white text-blue-700 shadow-md'
                    : 'bg-white/10 text-white hover:bg-white/20 backdrop-blur-sm'
                }
              `}
            >
              {opt.label}
            </button>
          ))}
        </div>

        {loading ? (
          <LoadingSkeleton />
        ) : (
          <div className={`transition-opacity duration-500 ${animating ? 'opacity-100' : 'opacity-0'}`}>
            {groups.map((group, gi) => (
              <div key={group.type} className="mb-8 sm:mb-10">
                <div className="flex items-center gap-3 mb-4">
                  <span className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-bold ${
                    group.type === 'daily' ? 'bg-blue-500/20 text-blue-300' :
                    group.type === 'weekly' ? 'bg-emerald-500/20 text-emerald-300' :
                    'bg-purple-500/20 text-purple-300'
                  }`}>
                    {cadenceIcon(group.type)}
                    {typeLabel(group.type, lang)}
                  </span>
                  <span className="text-sm text-white/50 font-medium">
                    {group.items.length} {t(lang, 'formats', 'አይነቶች', 'gosoota')}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5 md:gap-6">
                  {group.items.map((format, fi) => (
                    <FormatCard
                      key={format.id}
                      format={format}
                      lang={lang}
                      onNavigate={handleViewDetails}
                      index={gi * 3 + fi}
                    />
                  ))}
                </div>
              </div>
            ))}

            {groups.length === 0 && (
              <div className="text-center py-16">
                <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-white/10 flex items-center justify-center">
                  <svg className="w-8 h-8 text-white/30" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                    <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                  </svg>
                </div>
                <p className="text-white/50 text-sm font-medium">
                  {t(lang, 'No formats available for this filter', 'ለዚህ ማጣሪያ ምንም አይነት የለም', "Gosa filannoo kana hin jiru")}
                </p>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
