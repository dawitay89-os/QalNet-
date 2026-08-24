'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Language, defaultLanguage } from '@/i18n/config';
import { translations } from '@/i18n/translations';
import { useAuth } from '@/app/context/AuthContext';
import Header from '@/app/components/Header';
import Footer from '@/app/components/Footer';
import { LotteryPanel } from '@/app/components/lottery/LotteryPanel';
import { AuctionPanel } from '@/app/components/auction/AuctionPanel';
import PaymentFlow from '@/app/components/payment/PaymentFlow';
import api from '@/app/services/api';
import type { EqubGroup } from '@qalnet/shared-types';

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

export default function EqubDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated, user } = useAuth();
  const [lang, setLang] = useState<Language>(defaultLanguage);
  const [equb, setEqub] = useState<EqubGroup | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [joining, setJoining] = useState(false);
  const [activating, setActivating] = useState(false);
  const [showPayment, setShowPayment] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const t = translations[lang];

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    api.equbAPI
      .getById(params.id)
      .then((data) => {
        if (!cancelled) { setEqub(data); setLoading(false); }
      })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load Equb');
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [params.id, isAuthenticated]);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(timer);
  }, [toast]);

  const handleJoin = async () => {
    setJoining(true);
    setNotice(null);
    try {
      const result = await api.equbAPI.join(params.id);
      if (result?.pending) {
        setNotice('Join request submitted — awaiting admin approval.');
        setToast({ message: lang === 'en' ? 'Join request submitted!' : 'ጥያቄ ቀርቧል!', type: 'success' });
      } else {
        setNotice('Successfully joined the Equb!');
        setToast({ message: lang === 'en' ? 'Welcome to the Equb!' : 'እንኳን ደህና መጡ!', type: 'success' });
      }
      const fresh = await api.equbAPI.getById(params.id);
      setEqub(fresh);
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to join Equb.');
      setToast({ message: err instanceof Error ? err.message : 'Failed to join', type: 'error' });
    } finally {
      setJoining(false);
    }
  };

  const reloadEqub = async () => {
    try {
      const fresh = await api.equbAPI.getById(params.id);
      setEqub(fresh);
    } catch { /* keep current data */ }
  };

  const handleActivate = async () => {
    setActivating(true);
    setNotice(null);
    try {
      await api.equbAPI.activateEqub(params.id);
      setNotice('Equb activated — Round 1 is now live!');
      setToast({ message: lang === 'en' ? 'Equb activated!' : 'እቁቡ አግብርቷል!', type: 'success' });
      await reloadEqub();
    } catch (err) {
      setNotice(err instanceof Error ? err.message : 'Failed to activate Equb.');
      setToast({ message: err instanceof Error ? err.message : 'Failed to activate', type: 'error' });
    } finally {
      setActivating(false);
    }
  };

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen flex flex-col">
        <Header lang={lang} onLanguageChange={setLang} />
        <div className="flex-grow flex items-center justify-center">
          <div className="text-center max-w-md mx-auto px-4">
            <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-gray-100 flex items-center justify-center">
              <svg className="w-8 h-8 text-gray-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M16.5 10.5V6.75a4.5 4.5 0 10-9 0v3.75m-.75 11.25h10.5a2.25 2.25 0 002.25-2.25v-6.75a2.25 2.25 0 00-2.25-2.25H6.75a2.25 2.25 0 00-2.25 2.25v6.75a2.25 2.25 0 002.25 2.25z" />
              </svg>
            </div>
            <p className="text-xl font-bold text-gray-800 mb-2">
              {lang === 'en' ? 'Sign in to view this Equb' : 'ይህን እቁብ ለማየት ይግቡ'}
            </p>
            <p className="text-gray-500 text-sm mb-6">
              {lang === 'en' ? 'You need an account to join and manage Equbs.' : 'እቁቦችን ለመቀላቀል እና ለማስተዳደር መለያ ያስፈልጋል።'}
            </p>
            <Link href="/" className="inline-flex items-center gap-2 px-6 py-3 bg-[#314fa0] text-white font-bold rounded-xl hover:bg-[#2a4183] transition-colors">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
              </svg>
              {lang === 'en' ? 'Go to Home' : 'ወደ ቤት ሂድ'}
            </Link>
          </div>
        </div>
        <Footer lang={lang} />
      </main>
    );
  }

  const ct = equb ? cadenceType(equb.cycle_days) : 'monthly';
  const totalPot = equb ? Number(equb.contribution_amount) * equb.total_rounds : 0;
  const progress = equb && equb.total_rounds > 0 ? Math.round((equb.current_round / equb.total_rounds) * 100) : 0;
  const totalDuration = equb ? equb.cycle_days * equb.total_rounds : 0;
  const durationLabel = ct === 'daily' ? (lang === 'en' ? 'days' : 'ቀናት')
    : ct === 'weekly' ? (lang === 'en' ? 'weeks' : 'ሳምንታት')
    : (lang === 'en' ? 'months' : 'ወራት');

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      <Header lang={lang} onLanguageChange={setLang} isAuthenticated={true} />

      <div className="flex-grow py-8 px-4">
        <div className="max-w-4xl mx-auto">
          <button onClick={() => router.back()} className="text-sm text-[#314fa0] font-bold hover:underline mb-6 flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            {lang === 'en' ? 'Back' : 'ተመለስ'}
          </button>

          {loading ? (
            <div className="space-y-4">
              <div className="bg-white rounded-xl shadow-md p-8">
                <div className="space-y-4">
                  <div className="h-8 bg-gray-100 rounded animate-pulse w-1/3" />
                  <div className="h-4 bg-gray-100 rounded animate-pulse w-1/2" />
                  <div className="grid grid-cols-3 gap-4">
                    {Array.from({ length: 6 }).map((_, i) => (
                      <div key={i} className="h-20 bg-gray-50 rounded-lg animate-pulse" />
                    ))}
                  </div>
                </div>
              </div>
            </div>
          ) : error ? (
            <div className="bg-white rounded-xl shadow-md p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
                <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
              </div>
              <p className="font-bold text-red-700 mb-1">{lang === 'en' ? 'Something went wrong' : 'ስህተት ተከስቷል'}</p>
              <p className="text-sm text-red-500">{error}</p>
            </div>
          ) : equb ? (
            <>
              {/* Hero Card */}
              <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
                <div className={`bg-gradient-to-r ${cadenceGradient(ct)} text-white p-6`}>
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="flex-1 min-w-0">
                      <h1 className="text-2xl sm:text-3xl font-black mb-1 truncate">{equb.name}</h1>
                      <p className="text-sm text-white/70">
                        {lang === 'en' ? 'Hosted by' : 'አዘጋጅ'}: {equb.host_first_name} {equb.host_last_name}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`px-3 py-1 rounded-full text-xs font-black uppercase ${
                        equb.status === 'open' ? 'bg-white/20 text-white' :
                        equb.status === 'active' ? 'bg-emerald-500/30 text-emerald-100' :
                        'bg-white/10 text-white/60'
                      }`}>
                        {equb.status === 'open' ? (lang === 'en' ? '🟢 Open' : '🟢 ክፍት') :
                         equb.status === 'active' ? (lang === 'en' ? '🔵 Active' : '🔵 ንቅ') :
                         equb.status === 'completed' ? (lang === 'en' ? '✅ Completed' : '✅ ተጠናቅቋል') :
                         equb.status}
                      </span>
                      <span className="px-2.5 py-1 bg-white/20 rounded-full text-xs font-bold uppercase">
                        {ct}
                      </span>
                    </div>
                  </div>
                  {equb.description && (
                    <p className="mt-3 text-sm text-white/80 leading-relaxed">{equb.description}</p>
                  )}
                </div>

                {/* Progress — seats while forming, rounds once active */}
                <div className="px-6 py-4 border-b border-gray-100">
                  {equb.status === 'open' ? (() => {
                    const seatPct = equb.total_rounds > 0
                      ? Math.round((equb.member_count / equb.total_rounds) * 100)
                      : 0;
                    return (
                      <>
                        <div className="flex items-center justify-between mb-2">
                          <span className="text-sm font-bold text-gray-700">
                            {lang === 'en' ? 'Seats Filled' : 'የተሞሉ ቦታዎች'}
                          </span>
                          <span className="text-sm font-black text-[#314fa0]">
                            {equb.member_count}/{equb.total_rounds} ({seatPct}%)
                          </span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-700 ${seatPct >= 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#314fa0] to-[#d4af37]'}`}
                            style={{ width: `${Math.min(100, Math.max(0, seatPct))}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                          <span>🕐 {lang === 'en' ? 'Circle forming' : 'ክበብ እየተሟላ ነው'}</span>
                          <span>{lang === 'en' ? 'Duration' : 'ጊዜ'}: {totalDuration} {durationLabel}</span>
                        </div>
                      </>
                    );
                  })() : (
                    <>
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-sm font-bold text-gray-700">
                          {lang === 'en' ? 'Round Progress' : 'የዙር ግስጋስ'}
                        </span>
                        <span className="text-sm font-black text-[#314fa0]">
                          {equb.current_round}/{equb.total_rounds} ({progress}%)
                        </span>
                      </div>
                      <div className="w-full bg-gray-100 rounded-full h-3 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-[#314fa0] to-[#d4af37] transition-all duration-700"
                          style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between mt-2 text-xs text-gray-500">
                        <span>{lang === 'en' ? 'Started' : 'ጀመረ'}: {equb.created_at ? new Date(equb.created_at).toLocaleDateString() : '—'}</span>
                        <span>{lang === 'en' ? 'Duration' : 'ጊዜ'}: {totalDuration} {durationLabel}</span>
                      </div>
                    </>
                  )}
                </div>

                {/* Stats Grid */}
                <div className="p-6">
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
                    <div className="bg-gradient-to-br from-[#314fa0]/5 to-[#314fa0]/10 rounded-xl p-4 text-center">
                      <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">
                        {lang === 'en' ? 'Contribution' : 'መዋጮ'}
                      </p>
                      <p className="text-lg sm:text-xl font-black text-[#314fa0]">
                        {formatETB(Number(equb.contribution_amount))} <span className="text-xs">ETB</span>
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-emerald-50 to-emerald-100/50 rounded-xl p-4 text-center">
                      <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">
                        {lang === 'en' ? 'Total Pot' : 'ጠቅላላ ማሰባሰብያ'}
                      </p>
                      <p className="text-lg sm:text-xl font-black text-emerald-700">
                        {formatETB(totalPot)} <span className="text-xs">ETB</span>
                      </p>
                    </div>
                    <div className="bg-gradient-to-br from-purple-50 to-purple-100/50 rounded-xl p-4 text-center">
                      <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">
                        {lang === 'en' ? 'Members' : 'አባላት'}
                      </p>
                      <p className="text-lg sm:text-xl font-black text-purple-700">
                        {equb.member_count}/{equb.total_rounds}
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4 text-center">
                      <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">
                        {lang === 'en' ? 'Round' : 'ዙር'}
                      </p>
                      <p className="text-lg sm:text-xl font-black text-gray-900">
                        {equb.current_round}/{equb.total_rounds}
                      </p>
                    </div>
                    <div className="bg-gray-50 rounded-xl p-4 text-center">
                      <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">
                        {lang === 'en' ? 'Cycle' : 'ዑደት'}
                      </p>
                      <p className="text-lg sm:text-xl font-black text-gray-900">
                        {equb.cycle_days} {durationLabel}
                      </p>
                    </div>
                    <div className={`rounded-xl p-4 text-center ${equb.open_slots === 0 ? 'bg-red-50' : 'bg-emerald-50'}`}>
                      <p className="text-[10px] text-gray-500 uppercase font-bold mb-1">
                        {lang === 'en' ? 'Open Slots' : 'ክፍት ቦታ'}
                      </p>
                      <p className={`text-lg sm:text-xl font-black ${equb.open_slots === 0 ? 'text-red-600' : 'text-emerald-600'}`}>
                        {equb.open_slots}
                      </p>
                    </div>
                  </div>

                  {notice && (
                    <div className={`border rounded-xl p-4 mt-4 ${
                      notice.startsWith('Failed') || notice.startsWith('You are already')
                        ? 'bg-red-50 border-red-200 text-red-700'
                        : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                    }`}>
                      <div className="flex items-start gap-2">
                        {notice.startsWith('Failed') ? (
                          <svg className="w-5 h-5 text-red-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                          </svg>
                        ) : (
                          <svg className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                        )}
                        <span className="text-sm font-medium">{notice}</span>
                      </div>
                    </div>
                  )}

                  {(() => {
                    const membership = equb.membership_status;
                    const isFull = equb.open_slots === 0;
                    const isPending = membership === 'pending';
                    const isMember = membership === 'approved';
                    const isHost = equb.is_host;
                    const canAdminister = isHost || user?.role === 'admin';

                    let label = lang === 'en' ? 'Request to Join' : 'መቀላቀል ጠይቅ';
                    const disabled = isFull || isPending || isMember || joining;
                    if (isHost) label = lang === 'en' ? 'You host this Equb' : 'ይህን እቁብ ያስተናግዳሉ';
                    else if (isMember) label = lang === 'en' ? '✅ You are a member' : '✅ አባል ነዎት';
                    else if (isPending) label = lang === 'en' ? '⏳ Awaiting admin approval' : '⏳ የአስተዳዳሪ ማጽደቅ በመጠበቅ ላይ';
                    else if (isFull) label = lang === 'en' ? 'Equb is Full' : 'እቁቡ ሞልቷል';

                    return (
                      <div className="space-y-3 mt-6">
                        <button
                          onClick={handleJoin}
                          disabled={disabled}
                          className={`w-full py-3.5 font-black rounded-xl transition-all text-sm ${
                            disabled
                              ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                              : 'bg-gradient-to-r from-[#314fa0] to-[#2a4183] text-white hover:shadow-lg hover:scale-[1.01] active:scale-[0.99]'
                          }`}
                        >
                          {joining ? (
                            <span className="flex items-center justify-center gap-2">
                              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
                              </svg>
                              {lang === 'en' ? 'Submitting...' : 'በመላክ ላይ...'}
                            </span>
                          ) : label}
                        </button>

                        {canAdminister && equb.status === 'open' && (
                          <button
                            onClick={handleActivate}
                            disabled={activating}
                            className={`w-full py-3.5 font-black rounded-xl transition-all text-sm ${
                              activating
                                ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                                : 'bg-gradient-to-r from-emerald-500 to-emerald-600 text-white hover:shadow-lg hover:scale-[1.01] active:scale-[0.99]'
                            }`}
                          >
                            {activating
                              ? (lang === 'en' ? 'Activating...' : 'በማግበር ላይ...')
                              : (lang === 'en' ? '🚀 Activate Equb — Start Round 1' : '🚀 እቁቡን አግብር — ዙር 1 ጀምር')}
                          </button>
                        )}

                        {isMember && equb.status === 'active' && equb.current_round >= 1 && (
                          <button
                            onClick={() => setShowPayment(true)}
                            className="w-full py-3.5 font-black rounded-xl bg-gradient-to-r from-[#314fa0] to-[#2a4183] text-white hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all text-sm flex items-center justify-center gap-2"
                          >
                            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z" />
                            </svg>
                            {lang === 'en' ? `Pay ETB ${formatETB(Number(equb.contribution_amount))} for Round ${equb.current_round}` : `ለዙር ${equb.current_round} ይክፈሉ`}
                          </button>
                        )}

                        {isMember && equb.status === 'open' && (
                          <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 text-sm text-amber-800 flex items-start gap-2">
                            <svg className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
                            </svg>
                            <span>
                              {lang === 'en'
                                ? `You're in! This circle is still forming (${equb.member_count} of ${equb.total_rounds} seats filled). Contributions, the lottery and auctions open as soon as the host activates it.`
                                : `ደህና መጡ! ይህ ክበብ አሁንም እየተሟላ ነው (ከ${equb.total_rounds} ውስጥ ${equb.member_count})። አስተዳዳሪው ስለሚያነሳው ክፍያዎች እና ቅጥሮች ይከፈታሉ።`}
                            </span>
                          </div>
                        )}

                        {isMember && equb.status !== 'completed' && equb.status !== 'cancelled' && (
                          <Link
                            href={`/equbs/${equb.id}/members`}
                            className="w-full py-3 font-bold rounded-xl border-2 border-gray-200 text-gray-700 hover:bg-gray-50 transition-all text-sm text-center block"
                          >
                            {lang === 'en' ? '👥 View Members' : '👥 አባላትን ይመልከቱ'}
                          </Link>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>

              {/* Info Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
                <div className="bg-white rounded-xl shadow-md p-5">
                  <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-[#314fa0]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {lang === 'en' ? 'Financial Overview' : 'የገንዘብ አጠቃላይ ዕይታ'}
                  </h3>
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{lang === 'en' ? 'Your Contribution' : 'የእርስዎ መዋጮ'}</span>
                      <span className="font-bold text-[#314fa0]">ETB {formatETB(Number(equb.contribution_amount))}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{lang === 'en' ? 'Your Payout (when won)' : 'የእርስዎ ክፍያ (ስለ ስለት)'}</span>
                      <span className="font-bold text-emerald-600">ETB {formatETB(totalPot)}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{lang === 'en' ? 'Potential Profit' : 'የሚችል ትርፍ'}</span>
                      <span className="font-bold text-[#d4af37]">ETB {formatETB(totalPot - Number(equb.contribution_amount))}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{lang === 'en' ? 'Social Fund Balance' : 'የማህበረሰብ ፀንდ ቀሪ'}</span>
                      <span className="font-bold text-gray-900">ETB {formatETB(Number(equb.social_fund_balance))}</span>
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl shadow-md p-5">
                  <h3 className="font-bold text-gray-900 text-sm mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-[#314fa0]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605" />
                    </svg>
                    {lang === 'en' ? 'Schedule' : 'ሰዓታት'}
                  </h3>
                  <div className="space-y-2.5">
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{lang === 'en' ? 'Cycle Length' : 'የዑደት ርዝመት'}</span>
                      <span className="font-bold text-gray-900">{equb.cycle_days} {durationLabel}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{lang === 'en' ? 'Total Rounds' : 'ጠቅላላ ዙሮች'}</span>
                      <span className="font-bold text-gray-900">{equb.total_rounds}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{lang === 'en' ? 'Current Round' : 'የአሁኑ ዙር'}</span>
                      <span className="font-bold text-[#314fa0]">{equb.current_round}</span>
                    </div>
                    <div className="flex justify-between text-sm">
                      <span className="text-gray-500">{lang === 'en' ? 'Completed Rounds' : 'የተጠናቁ ዙሮች'}</span>
                      <span className="font-bold text-gray-900">{equb.current_round}</span>
                    </div>
                  </div>
                </div>
              </div>

              {equb.status !== 'open' && (
                <LotteryPanel
                  equbId={equb.id}
                  isHost={!!equb.is_host}
                  isAdmin={user?.role === 'admin'}
                  isActive={equb.status === 'active'}
                  currentRound={equb.current_round}
                  totalRounds={equb.total_rounds}
                  potAmount={totalPot}
                  onChange={reloadEqub}
                />
              )}

              {equb.status !== 'open' && (
                <AuctionPanel
                  equbId={equb.id}
                  roundNumber={equb.current_round}
                  potValue={totalPot}
                  isHost={!!equb.is_host}
                  isAdmin={user?.role === 'admin'}
                  isActive={equb.status === 'active'}
                  isMember={equb.membership_status === 'approved'}
                  onChange={reloadEqub}
                />
              )}

              {showPayment && (
                <PaymentFlow
                  equbId={equb.id}
                  roundNumber={equb.current_round}
                  amount={Number(equb.contribution_amount)}
                  onSuccess={(result) => {
                    setShowPayment(false);
                    setNotice(result.message || 'Payment successful!');
                    setToast({ message: lang === 'en' ? 'Payment successful!' : 'ክፍያ ተሳክቷል!', type: 'success' });
                    reloadEqub();
                  }}
                  onCancel={() => setShowPayment(false)}
                  language={lang}
                />
              )}
            </>
          ) : null}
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
