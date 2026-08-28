'use client';

import { useRouter } from 'next/navigation';
import { useState, useEffect, useMemo } from 'react';
import Link from 'next/link';
import { Language, defaultLanguage } from '@/i18n/config';
import { useAuth } from '@/app/context/AuthContext';
import Header from '@/app/components/Header';
import Footer from '@/app/components/Footer';
import api from '@/app/services/api';
import type { EqubGroup, EqubFormat } from '@qalnet/shared-types';

type SortOption = 'newest' | 'contribution_low' | 'contribution_high' | 'open_slots';

function tl(lang: Language, en: string, am: string, om: string, ti?: string): string {
  if (lang === 'am') return am;
  if (lang === 'om') return om;
  if (lang === 'ti' && ti) return ti;
  return en;
}

function formatETB(amount: number): string {
  return amount.toLocaleString('en-US');
}

function cadenceType(days: number): 'daily' | 'weekly' | 'monthly' {
  if (days <= 3) return 'daily';
  if (days <= 14) return 'weekly';
  return 'monthly';
}

function cadenceGradient(type: string): string {
  switch (type) {
    case 'daily': return 'from-blue-600 to-blue-700';
    case 'weekly': return 'from-emerald-600 to-emerald-700';
    case 'monthly': return 'from-purple-600 to-purple-700';
    default: return 'from-gray-600 to-gray-700';
  }
}

function cadenceIcon(type: string, cls = 'w-4 h-4') {
  switch (type) {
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
    default:
      return (
        <svg className={cls} fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z" />
        </svg>
      );
  }
}

export default function JoinEqubPage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [lang, setLang] = useState<Language>(defaultLanguage);
  const [equbs, setEqubs] = useState<EqubGroup[]>([]);
  const [formats, setFormats] = useState<EqubFormat[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<'all' | 'daily' | 'weekly' | 'monthly'>('all');
  const [sort, setSort] = useState<SortOption>('newest');
  const [search, setSearch] = useState('');
  const [joiningId, setJoiningId] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    const promises: Promise<void>[] = [];

    if (isAuthenticated) {
      promises.push(
        api.equbAPI.getAll()
          .then((data) => setEqubs(data))
          .catch(() => setEqubs([]))
      );
    }

    promises.push(
      api.equbAPI.listFormats()
        .then((data) => setFormats(data))
        .catch(() => setFormats([]))
    );

    Promise.all(promises).finally(() => setLoading(false));
  }, [isAuthenticated]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const filteredEqubs = useMemo(() => {
    let result = [...equbs];

    if (filter !== 'all') {
      result = result.filter((e) => cadenceType(e.cycle_days) === filter);
    }

    if (search.trim()) {
      const q = search.toLowerCase();
      result = result.filter((e) =>
        (e.name || '').toLowerCase().includes(q) ||
        (e.description || '').toLowerCase().includes(q)
      );
    }

    switch (sort) {
      case 'contribution_low':
        result.sort((a, b) => Number(a.contribution_amount) - Number(b.contribution_amount));
        break;
      case 'contribution_high':
        result.sort((a, b) => Number(b.contribution_amount) - Number(a.contribution_amount));
        break;
      case 'open_slots':
        result.sort((a, b) => (b.open_slots ?? 0) - (a.open_slots ?? 0));
        break;
      case 'newest':
      default:
        result.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
        break;
    }

    return result;
  }, [equbs, filter, sort, search]);

  const filteredFormats = useMemo(() => {
    if (filter === 'all') return formats;
    return formats.filter((f) => f.cadence === filter);
  }, [formats, filter]);

  const handleJoin = async (equbId: string) => {
    if (!isAuthenticated) {
      setToast({ message: tl(lang, 'Please sign in first to join an Equb', 'ለመቀላቀል ይግቡ', "Galmaa'uu jalqabuu"), type: 'error' });
      return;
    }
    setJoiningId(equbId);
    try {
      const result = await api.equbAPI.join(equbId);
      if (result?.alreadyMember) {
        setToast({ message: tl(lang, 'You are already a member of this Equb', 'ቀድሞውኑ የዚህ ኢቁብ አባል ነዎት', "Osoo galmaa'e jirta"), type: 'error' });
      } else if (result?.pending || result?.alreadyRequested) {
        setToast({ message: tl(lang, 'Join request submitted — awaiting admin approval', 'የመቀላቀል ጥያቄ ቀርቧል — የአስተዳዳሪ ማጽደቅ በመጠበቅ ላይ', "Galmaa'uu gaafii ergame — eeggamaa"), type: 'success' });
      } else {
        setToast({ message: tl(lang, 'Successfully joined the Equb!', 'በተሳካ ሁኔታ ተቀላቅለዋል!', "Amttu galmaa'e!"), type: 'success' });
      }
      const data = await api.equbAPI.getAll();
      setEqubs(data);
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Failed to join Equb', type: 'error' });
    } finally {
      setJoiningId(null);
    }
  };

  const handleJoinFormat = async (formatId: string) => {
    if (!isAuthenticated) {
      setToast({ message: tl(lang, 'Please sign in first to join an Equb', 'ለመቀላቀል ይግቡ', "Galmaa'uu jalqabuu"), type: 'error' });
      return;
    }
    setJoiningId(formatId);
    try {
      const { equbId } = await api.equbAPI.joinFormat(formatId);
      setToast({ message: tl(lang, 'Successfully joined! Redirecting...', 'በተሳካ ሁኔታ ተቀላቅለዋል!', "Amttu galmaa'e! Ayraabaa..."), type: 'success' });
      router.push(`/equbs/${equbId}`);
    } catch (err) {
      setToast({ message: err instanceof Error ? err.message : 'Failed to join', type: 'error' });
      setJoiningId(null);
    }
  };

  const filters: { key: 'all' | 'daily' | 'weekly' | 'monthly'; label: string }[] = [
    { key: 'all', label: tl(lang, 'All', 'ሁሉም', 'Hunda') },
    { key: 'daily', label: tl(lang, 'Daily', 'ዕለታዊ', 'Guyyuu') },
    { key: 'weekly', label: tl(lang, 'Weekly', 'ሳምንታዊ', 'Torban') },
    { key: 'monthly', label: tl(lang, 'Monthly', 'ወርሃዊ', "Ji'a") },
  ];

  const sortOptions: { key: SortOption; label: string }[] = [
    { key: 'newest', label: tl(lang, 'Newest', 'አዲሱ', 'Haaraa') },
    { key: 'contribution_low', label: tl(lang, 'Lowest Contribution', 'ዝቅተኛ መዋጮ', 'Gatii xinnoo') },
    { key: 'contribution_high', label: tl(lang, 'Highest Contribution', 'ከፍተኛ መዋጮ', 'Gatii olaa') },
    { key: 'open_slots', label: tl(lang, 'Most Open Slots', 'ብዙ ክፍት ቦታ', 'Fakkiin baay\'ee') },
  ];

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      <Header lang={lang} onLanguageChange={setLang} isAuthenticated={isAuthenticated} />

      <div className="flex-grow py-8 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="mb-8">
            <h1 className="text-3xl sm:text-4xl font-black text-[#314fa0] mb-2">
              {tl(lang, 'Find Your Equb', 'እቁብዎን ያግኙ', 'Qubii Keerratti Barbaadi')}
            </h1>
            <p className="text-gray-600 max-w-xl">
              {tl(
                lang,
                'Browse available Equb groups and formats, then join one that fits your savings goal.',
                'የሚገኙ የእቁብ ቡድኖችንና ቅርጾችን ይመልከቱ፣ የቁጠባ ዓላማዎን የሚስማማ አንዱን ይቀላቀሉ።',
                'Golaa fi fooramaatii Qubii jiran ilaalii, kan bajata keerratti walsimu galmaa\'u.',
              )}
            </p>
          </div>

          <div className="bg-white rounded-xl shadow-md p-4 sm:p-6 mb-6">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 relative">
                <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                </svg>
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder={tl(lang, 'Search Equb by name...', 'በስም ይፈትሹ...', 'Maqaa qubii qabbixi...')}
                  className="w-full pl-10 pr-4 py-2.5 border-2 border-gray-200 rounded-lg focus:outline-none focus:border-[#314fa0] text-sm font-medium"
                />
              </div>
              <div className="flex flex-wrap gap-2">
                {filters.map((f) => (
                  <button
                    key={f.key}
                    onClick={() => setFilter(f.key)}
                    className={`px-4 py-2 rounded-full font-bold text-sm transition-all ${
                      filter === f.key
                        ? 'bg-[#314fa0] text-white shadow-md'
                        : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                    }`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs text-gray-500">
              <span className="font-semibold">{tl(lang, 'Sort by:', 'ደርድር:', 'Filannoo:')}</span>
              {sortOptions.map((opt) => (
                <button
                  key={opt.key}
                  onClick={() => setSort(opt.key)}
                  className={`px-2.5 py-1 rounded-md font-semibold transition-all ${
                    sort === opt.key
                      ? 'bg-[#314fa0]/10 text-[#314fa0]'
                      : 'hover:bg-gray-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="bg-white rounded-xl shadow-md overflow-hidden">
                  <div className={`h-20 bg-gradient-to-r ${cadenceType(7)} animate-pulse opacity-50`} />
                  <div className="p-5 space-y-3">
                    <div className="h-5 bg-gray-100 rounded animate-pulse w-2/3" />
                    <div className="space-y-2">
                      <div className="h-4 bg-gray-100 rounded animate-pulse" />
                      <div className="h-4 bg-gray-100 rounded animate-pulse w-1/2" />
                    </div>
                    <div className="h-2 bg-gray-100 rounded-full animate-pulse" />
                    <div className="h-10 bg-gray-100 rounded-lg animate-pulse" />
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <>
              {filteredFormats.length > 0 && (
                <div className="mb-8">
                  <h2 className="text-lg font-black text-gray-900 mb-4 flex items-center gap-2">
                    <div className="w-6 h-6 rounded bg-[#314fa0] text-white flex items-center justify-center text-xs font-black">★</div>
                    {tl(lang, 'Quick-Join Formats', 'ፈጣን ቅርጾች', 'Fooramaatii Saffisaa')}
                  </h2>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
                    {filteredFormats.map((format) => {
                      const ct = format.cadence;
                      const openSeats = format.open_seats ?? 0;
                      const members = format.members ?? 0;
                      const isFull = openSeats === 0;
                      const durationLabel = ct === 'daily' ? tl(lang, 'days', 'ቀናት', 'guyyaa')
                        : ct === 'weekly' ? tl(lang, 'weeks', 'ሳምንታት', 'torban')
                        : tl(lang, 'months', 'ወራት', "ji'aa");
                      return (
                        <div key={format.id} className="bg-white rounded-xl shadow-md overflow-hidden border-t-4 border-t-[#314fa0]">
                          <div className={`bg-gradient-to-r ${cadenceGradient(ct)} text-white p-3 flex items-center justify-between`}>
                            <div>
                              <p className="text-xl font-black">{formatETB(format.contribution_amount)} <span className="text-xs opacity-80">ETB</span></p>
                              <p className="text-[10px] opacity-60">{tl(lang, 'Payout', 'ክፍያ', 'Baasii')} {formatETB(format.payout_amount)} ETB</p>
                            </div>
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-white/20">
                              {cadenceIcon(ct, 'w-3 h-3')}
                              {ct.charAt(0).toUpperCase() + ct.slice(1)}
                            </span>
                          </div>
                          <div className="p-4">
                            <h3 className="font-bold text-gray-900 text-sm mb-1">{format.name}</h3>
                            <div className="flex items-center justify-between text-xs text-gray-500 mb-2">
                              <span>{format.total_rounds} {durationLabel}</span>
                              <span>{members} {tl(lang, 'joined', 'ተቀላቀሉ', "galmaa'e")}</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-1.5 mb-2 overflow-hidden">
                              <div className={`h-full rounded-full ${isFull ? 'bg-red-400' : 'bg-emerald-400'}`} style={{ width: `${members > 0 ? Math.min((members / format.total_rounds) * 100, 100) : 0}%` }} />
                            </div>
                            <button
                              onClick={() => handleJoinFormat(format.id)}
                              disabled={joiningId === format.id || isFull}
                              className={`w-full py-2 rounded-lg text-sm font-bold transition-all ${
                                isFull ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                                  : 'bg-[#314fa0] text-white hover:bg-[#2a4183]'
                              }`}
                            >
                              {joiningId === format.id ? tl(lang, 'Joining...', 'በመቀላቀል ላይ...', "Galmaa'aa jira...")
                                : isFull ? tl(lang, 'Full', 'ሙሉ', 'Guutuu')
                                : tl(lang, 'Join', 'ተቀላቀል', "Galmaa'uu")}
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}

              <div>
                <h2 className="text-lg font-black text-gray-900 mb-4 flex items-center gap-2">
                  <div className="w-6 h-6 rounded bg-emerald-600 text-white flex items-center justify-center text-xs font-black">
                    <svg className="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z" />
                    </svg>
                  </div>
                  {tl(lang, 'Community Equbs', 'የማህበረሰብ እቁቦች', 'Qubii Dorgommii')}
                </h2>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {filteredEqubs.length > 0 ? filteredEqubs.map((equb) => {
                    const ct = cadenceType(equb.cycle_days);
                    const totalPot = Number(equb.contribution_amount) * equb.total_rounds;
                    const progress = equb.total_rounds > 0 ? Math.round((equb.current_round / equb.total_rounds) * 100) : 0;
                    const isFull = equb.open_slots === 0;
                    const isJoining = joiningId === equb.id;

                    return (
                      <div key={equb.id} className="bg-white rounded-xl shadow-md overflow-hidden hover:shadow-lg transition-all border-t-4 border-[#314fa0]">
                        <div className={`bg-gradient-to-r ${cadenceGradient(ct)} text-white p-4 flex items-center justify-between`}>
                          <div>
                            <p className="font-bold text-sm">{equb.name || tl(lang, 'Unnamed Equb', 'ያልተሰየመ እቁብ', 'Maqaa hin qabne')}</p>
                            <p className="text-xs opacity-70 mt-0.5">
                              {tl(lang, 'Hosted by', 'አዘጋጅ', 'Kan qabu')} {equb.host_first_name} {equb.host_last_name}
                            </p>
                          </div>
                          <span className="px-2 py-0.5 bg-white/20 rounded-full text-[10px] font-bold uppercase">
                            {tl(lang, ct, ct, ct)}
                          </span>
                        </div>

                        <div className="p-4">
                          <div className="grid grid-cols-2 gap-3 mb-3">
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase font-bold">{tl(lang, 'Contribution', 'መዋጮ', 'Galii')}</p>
                              <p className="text-base font-black text-[#314fa0]">ETB {formatETB(Number(equb.contribution_amount))}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase font-bold">{tl(lang, 'Total Pot', 'ጠቅላላ', 'Guutuu')}</p>
                              <p className="text-base font-black text-gray-900">ETB {formatETB(totalPot)}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase font-bold">{tl(lang, 'Members', 'አባላት', 'Miseensa')}</p>
                              <p className="text-sm font-bold text-gray-900">{equb.member_count}/{equb.total_rounds}</p>
                            </div>
                            <div>
                              <p className="text-[10px] text-gray-500 uppercase font-bold">{tl(lang, 'Open Slots', 'ክፍት ቦታ', 'Fakkiin')}</p>
                              <p className={`text-sm font-bold ${isFull ? 'text-red-600' : 'text-green-600'}`}>
                                {equb.open_slots}
                              </p>
                            </div>
                          </div>

                          <div className="mb-3">
                            <div className="flex items-center justify-between text-[10px] font-semibold mb-1">
                              <span className="text-gray-500">{tl(lang, 'Round', 'ዙር', "Ji'awiin")} {equb.current_round}/{equb.total_rounds}</span>
                              <span className="text-gray-400">{progress}%</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-1.5 overflow-hidden">
                              <div className="h-full rounded-full bg-[#314fa0] transition-all" style={{ width: `${Math.min(100, Math.max(0, progress))}%` }} />
                            </div>
                          </div>

                          <div className="flex gap-2">
                            <Link
                              href={`/equbs/${equb.id}`}
                              className="flex-1 text-center py-2 rounded-lg border-2 border-gray-200 text-sm font-bold text-gray-700 hover:bg-gray-50 transition-colors"
                            >
                              {tl(lang, 'View', 'መመልከት', 'Ilaali')}
                            </Link>
                            <button
                              onClick={() => handleJoin(equb.id)}
                              disabled={isJoining || isFull || !isAuthenticated}
                              className={`flex-1 py-2 rounded-lg text-sm font-bold transition-all ${
                                isFull ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                  : isJoining ? 'bg-blue-400 text-white cursor-wait'
                                  : 'bg-[#314fa0] text-white hover:bg-[#2a4183]'
                              }`}
                            >
                              {isFull ? tl(lang, 'Full', 'ሙሉ', 'Guutuu')
                                : isJoining ? tl(lang, 'Joining...', 'በመቀላቀል ላይ...', "Galmaa'aa jira...")
                                : tl(lang, 'Join', 'ተቀላቀል', "Galmaa'uu")}
                            </button>
                          </div>
                        </div>
                      </div>
                    );
                  }) : (
                    <div className="col-span-full text-center py-16">
                      <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
                        <svg className="w-8 h-8 text-gray-300" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-5.197-5.197m0 0A7.5 7.5 0 105.196 5.196a7.5 7.5 0 0010.607 10.607z" />
                        </svg>
                      </div>
                      <p className="text-gray-500 font-bold mb-1">
                        {tl(lang, 'No Equbs found', 'ምንም እቁብ አልተገኘም', "Qubni hin argamne")}
                      </p>
                      <p className="text-gray-400 text-sm">
                        {search ? tl(lang, 'Try a different search term', 'የተለየ ፍለጋ ይሞክሩ', 'Jechoo barbaachisa garlatti yaali')
                          : tl(lang, 'Check back later or create a new Equb', 'በኋላ ይመለከቱ ወይም አዲስ እቁብ ይፍጠሩ', 'Danbooda ilaali yookiin Qubii haaraa uumi')}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <Footer lang={lang} />

      {toast && (
        <div className="fixed bottom-6 right-6 z-[70] animate-[eth-slide-up_0.3s_ease-out]">
          <div className={`flex items-center gap-3 px-5 py-3.5 rounded-xl shadow-2xl text-sm font-semibold ${
            toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
          }`}>
            {toast.type === 'success' ? (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            )}
            {toast.message}
            <button onClick={() => setToast(null)} className="ml-2 p-0.5 hover:bg-white/20 rounded">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
