'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';
import api from '@/app/services/api';
import type { EqubFormat } from '@qalnet/shared-types';
import AuthModal from '@/app/components/modals/AuthModal';

const FALLBACK_FORMATS: Record<string, EqubFormat> = {
  'daily-300': { id: 'daily-300', name: 'Daily 300', description: 'Save 300 ETB daily and receive 30,900 ETB at the end of 103 days', cadence: 'daily', contribution_amount: 300, total_rounds: 103, payout_amount: 30900, is_active: true, sort_order: 10, created_at: '', updated_at: '', active_circles: 3, open_seats: 12, members: 45 },
  'daily-500': { id: 'daily-500', name: 'Daily 500', description: 'Save 500 ETB daily and receive 51,500 ETB at the end of 103 days', cadence: 'daily', contribution_amount: 500, total_rounds: 103, payout_amount: 51500, is_active: true, sort_order: 15, created_at: '', updated_at: '', active_circles: 5, open_seats: 8, members: 62 },
  'daily-1500': { id: 'daily-1500', name: 'Daily 1,500', description: 'Save 1,500 ETB daily and receive 154,500 ETB at the end of 103 days', cadence: 'daily', contribution_amount: 1500, total_rounds: 103, payout_amount: 154500, is_active: true, sort_order: 20, created_at: '', updated_at: '', active_circles: 2, open_seats: 5, members: 28 },
  'weekly-1000': { id: 'weekly-1000', name: 'Weekly 1,000', description: 'Save 1,000 ETB weekly and receive 12,000 ETB after 12 weeks', cadence: 'weekly', contribution_amount: 1000, total_rounds: 12, payout_amount: 12000, is_active: true, sort_order: 25, created_at: '', updated_at: '', active_circles: 4, open_seats: 16, members: 32 },
  'weekly-2000': { id: 'weekly-2000', name: 'Weekly 2,000', description: 'Save 2,000 ETB weekly and receive 24,000 ETB after 12 weeks', cadence: 'weekly', contribution_amount: 2000, total_rounds: 12, payout_amount: 24000, is_active: true, sort_order: 30, created_at: '', updated_at: '', active_circles: 3, open_seats: 10, members: 26 },
  'weekly-5000': { id: 'weekly-5000', name: 'Weekly 5,000', description: 'Save 5,000 ETB weekly and receive 60,000 ETB after 12 weeks', cadence: 'weekly', contribution_amount: 5000, total_rounds: 12, payout_amount: 60000, is_active: true, sort_order: 35, created_at: '', updated_at: '', active_circles: 1, open_seats: 6, members: 18 },
  'monthly-5000': { id: 'monthly-5000', name: 'Monthly 5,000', description: 'Save 5,000 ETB monthly and receive 30,000 ETB after 6 months', cadence: 'monthly', contribution_amount: 5000, total_rounds: 6, payout_amount: 30000, is_active: true, sort_order: 38, created_at: '', updated_at: '', active_circles: 6, open_seats: 20, members: 48 },
  'monthly-10000': { id: 'monthly-10000', name: 'Monthly 10,000', description: 'Save 10,000 ETB monthly and receive 60,000 ETB after 6 months', cadence: 'monthly', contribution_amount: 10000, total_rounds: 6, payout_amount: 60000, is_active: true, sort_order: 40, created_at: '', updated_at: '', active_circles: 4, open_seats: 14, members: 34 },
  'monthly-20000': { id: 'monthly-20000', name: 'Monthly 20,000', description: 'Save 20,000 ETB monthly and receive 120,000 ETB after 6 months', cadence: 'monthly', contribution_amount: 20000, total_rounds: 6, payout_amount: 120000, is_active: true, sort_order: 45, created_at: '', updated_at: '', active_circles: 2, open_seats: 8, members: 16 },
};

function formatETB(n: number) { return n.toLocaleString('en-US'); }

function cadenceGradient(c: string) {
  if (c === 'daily') return 'from-blue-600 via-blue-700 to-indigo-700';
  if (c === 'weekly') return 'from-emerald-600 via-emerald-700 to-teal-700';
  return 'from-purple-600 via-purple-700 to-indigo-700';
}

function cadenceBadge(c: string) {
  if (c === 'daily') return 'bg-blue-100 text-blue-700';
  if (c === 'weekly') return 'bg-emerald-100 text-emerald-700';
  return 'bg-purple-100 text-purple-700';
}

function cadenceLabel(c: string) {
  if (c === 'daily') return 'Daily';
  if (c === 'weekly') return 'Weekly';
  return 'Monthly';
}

export default function EqubFormatDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { user } = useAuth();
  const formatId = params.id as string;

  const [format, setFormat] = useState<EqubFormat | null>(null);
  const [loading, setLoading] = useState(false);
  const [joining, setJoining] = useState(false);
  const [showAuth, setShowAuth] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  useEffect(() => {
    let cancelled = false;
    api.equbAPI.listFormats()
      .then((formats) => {
        if (cancelled) return;
        // The URL may carry a UUID or a stable slug (e.g. "daily-300").
        const found = formats.find((f) => f.id === formatId || f.slug === formatId);
        if (found) {
          setFormat(found);
        } else if (FALLBACK_FORMATS[formatId]) {
          setFormat(FALLBACK_FORMATS[formatId]);
        } else {
          setFormat(null);
        }
      })
      .catch(() => {
        if (cancelled) return;
        if (FALLBACK_FORMATS[formatId]) {
          setFormat(FALLBACK_FORMATS[formatId]);
        } else {
          setFormat(null);
        }
      })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [formatId]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const handleJoin = useCallback(async () => {
    if (!format) return;
    if (!user) {
      setShowAuth(true);
      return;
    }
    setJoining(true);
    try {
      // Prefer the stable slug so the join survives UUID rotation.
      const { equbId } = await api.equbAPI.joinFormat(format.slug || format.id);
      setToast({ message: 'Successfully joined! Redirecting...', type: 'success' });
      setTimeout(() => router.push(`/equbs/${equbId}`), 1200);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Failed to join';
      setToast({ message: msg, type: 'error' });
    } finally {
      setJoining(false);
    }
  }, [format, user, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex items-center justify-center">
        <div className="w-10 h-10 border-4 border-white/20 border-t-white rounded-full animate-spin" />
      </div>
    );
  }

  if (!format) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-900 via-gray-800 to-gray-900 flex flex-col items-center justify-center text-white p-4">
        <svg className="w-16 h-16 text-white/20 mb-4" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
          <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
        </svg>
        <h1 className="text-2xl font-bold mb-2">Format Not Found</h1>
        <p className="text-white/60 mb-6 text-center max-w-sm">This equb format doesn&apos;t exist or is no longer available.</p>
        <div className="flex flex-col sm:flex-row gap-2 pt-4">
          <button onClick={() => router.push('/')} className="flex-1 py-2 rounded-lg border-2 border-gray-200 text-gray-700 font-semibold text-sm hover:bg-gray-50 transition-colors">
            Back to Home
          </button>
          <a
            href="/join-equb"
            className="flex-1 py-2 rounded-lg bg-[#314fa0] text-white font-semibold hover:bg-[#2a4183] transition-colors"
          >
            Browse Available Formats
          </a>
        </div>
      </div>
    );
  }

  const openSeats = format.open_seats ?? 0;
  const members = format.members ?? 0;
  const circles = format.active_circles ?? 0;
  const isFull = openSeats === 0;
  const totalCapacity = format.total_rounds;
  const seatPercent = totalCapacity > 0 ? Math.round((members / totalCapacity) * 100) : 0;
  const durationLabel = format.cadence === 'daily' ? 'days' : format.cadence === 'weekly' ? 'weeks' : 'months';
  const profit = format.payout_amount - format.contribution_amount * format.total_rounds;
  const profitPercent = Math.round((profit / (format.contribution_amount * format.total_rounds)) * 100);

  const steps = [
    {
      num: '1',
      title: 'Choose Your Plan',
      desc: `You selected the ${format.name} plan. Contribute ${formatETB(format.contribution_amount)} ETB ${cadenceLabel(format.cadence).toLowerCase()}.`,
    },
    {
      num: '2',
      title: 'Join a Circle',
      desc: 'You\'ll be placed in a circle with other members. Each circle has a fixed number of seats.',
    },
    {
      num: '3',
      title: 'Contribute Each Round',
      desc: `Pay ${formatETB(format.contribution_amount)} ETB every ${durationLabel.replace(/s$/, '')}. Payments are tracked automatically.`,
    },
    {
      num: '4',
      title: 'Receive Your Payout',
      desc: `When your turn arrives, you receive the full ${formatETB(format.payout_amount)} ETB pot.`,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero */}
      <div className={`bg-gradient-to-r ${cadenceGradient(format.cadence)} text-white`}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-12 md:py-16">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-white/70 hover:text-white text-sm font-medium mb-6 transition-colors"
          >
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
            </svg>
            Back
          </button>

          <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-4">
            <div>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${cadenceBadge(format.cadence)} mb-3`}>
                {cadenceLabel(format.cadence)}
              </span>
              <h1 className="text-3xl sm:text-4xl md:text-5xl font-black tracking-tight">{format.name}</h1>
              {format.description && (
                <p className="mt-2 text-white/70 text-sm sm:text-base max-w-lg">{format.description}</p>
              )}
            </div>
            <div className="text-left sm:text-right shrink-0">
              <p className="text-sm text-white/60 font-medium">Payout Amount</p>
              <p className="text-3xl sm:text-4xl font-black">{formatETB(format.payout_amount)}</p>
              <p className="text-sm text-white/60">ETB</p>
            </div>
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-8 sm:py-10 md:py-12">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">

          {/* Left: Details */}
          <div className="lg:col-span-2 space-y-6">

            {/* Quick Stats */}
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="bg-white rounded-xl p-4 text-center shadow-sm border border-gray-100">
                <p className="text-2xl font-black text-gray-900">{formatETB(format.contribution_amount)}</p>
                <p className="text-xs text-gray-500 mt-1 font-medium">ETB per {durationLabel.replace(/s$/, '')}</p>
              </div>
              <div className="bg-white rounded-xl p-4 text-center shadow-sm border border-gray-100">
                <p className="text-2xl font-black text-gray-900">{format.total_rounds}</p>
                <p className="text-xs text-gray-500 mt-1 font-medium">{durationLabel}</p>
              </div>
              <div className="bg-white rounded-xl p-4 text-center shadow-sm border border-gray-100">
                <p className="text-2xl font-black text-emerald-600">{profitPercent}%</p>
                <p className="text-xs text-gray-500 mt-1 font-medium">Total Return</p>
              </div>
              <div className="bg-white rounded-xl p-4 text-center shadow-sm border border-gray-100">
                <p className={`text-2xl font-black ${isFull ? 'text-red-500' : 'text-blue-600'}`}>{openSeats}</p>
                <p className="text-xs text-gray-500 mt-1 font-medium">Seats Open</p>
              </div>
            </div>

            {/* How It Works */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-5">How It Works</h2>
              <div className="space-y-4">
                {steps.map((step) => (
                  <div key={step.num} className="flex gap-4">
                    <div className={`w-8 h-8 rounded-full flex items-center justify-center text-sm font-bold shrink-0 ${
                      cadenceGradient(format.cadence).includes('blue') ? 'bg-blue-100 text-blue-700' :
                      cadenceGradient(format.cadence).includes('emerald') ? 'bg-emerald-100 text-emerald-700' :
                      'bg-purple-100 text-purple-700'
                    }`}>
                      {step.num}
                    </div>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{step.title}</p>
                      <p className="text-sm text-gray-500 mt-0.5">{step.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Availability */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Availability</h2>
              <div className="space-y-3">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Active Circles</span>
                  <span className="font-semibold text-gray-900">{circles}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Members Joined</span>
                  <span className="font-semibold text-gray-900">{members}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-500">Open Seats</span>
                  <span className={`font-semibold ${isFull ? 'text-red-500' : 'text-emerald-600'}`}>
                    {isFull ? 'Full' : `${openSeats} available`}
                  </span>
                </div>
                <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden mt-2">
                  <div
                    className={`h-2.5 rounded-full transition-all duration-700 ${
                      isFull ? 'bg-red-400' : seatPercent > 70 ? 'bg-amber-400' : 'bg-emerald-400'
                    }`}
                    style={{ width: `${Math.min(seatPercent, 100)}%` }}
                  />
                </div>
              </div>
            </div>

            {/* Trust */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6">
              <h2 className="text-lg font-bold text-gray-900 mb-4">Why QalNet?</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  { icon: '🔒', title: 'Secure & Transparent', desc: 'All payments tracked digitally. No cash handling.' },
                  { icon: '👥', title: 'Community Trust', desc: 'Join verified circles with real members.' },
                  { icon: '📱', title: 'Easy Payments', desc: 'Pay via TeleBirr, CBE Birr, or bank transfer.' },
                  { icon: '🏆', title: 'Fair Rotation', desc: 'Payout order determined by the circle. Everyone gets a turn.' },
                ].map((item) => (
                  <div key={item.title} className="flex gap-3">
                    <span className="text-2xl shrink-0">{item.icon}</span>
                    <div>
                      <p className="font-semibold text-gray-900 text-sm">{item.title}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{item.desc}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Right: Sticky CTA */}
          <div className="lg:col-span-1">
            <div className="lg:sticky lg:top-24">
              <div className="bg-white rounded-2xl shadow-sm border border-gray-100 p-5 sm:p-6 space-y-4">
                <div className="text-center sm:text-left">
                  <p className="text-sm text-gray-500 font-medium">Contribution</p>
                  <p className="text-3xl font-black text-gray-900">
                    {formatETB(format.contribution_amount)} <span className="text-base font-semibold text-gray-500">ETB</span>
                  </p>
                  <p className="text-xs text-gray-400 mt-1">per {durationLabel.replace(/s$/, '')}</p>
                </div>

                <div className="border-t border-gray-100" />

                <div className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-500">Total Payout</span>
                    <span className="font-bold text-emerald-600">{formatETB(format.payout_amount)} ETB</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Duration</span>
                    <span className="font-semibold text-gray-900">{format.total_rounds} {durationLabel}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Frequency</span>
                    <span className="font-semibold text-gray-900">{cadenceLabel(format.cadence)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-500">Seats Open</span>
                    <span className={`font-semibold ${isFull ? 'text-red-500' : 'text-emerald-600'}`}>
                      {isFull ? 'Full' : openSeats}
                    </span>
                  </div>
                </div>

                <div className="border-t border-gray-100" />

                <button
                  onClick={handleJoin}
                  disabled={joining || isFull}
                  className={`
                    w-full py-3.5 rounded-xl font-bold text-sm transition-all duration-200
                    flex items-center justify-center gap-2
                    focus:outline-none focus:ring-2 focus:ring-offset-2
                    ${
                      joining
                        ? 'bg-blue-500 text-white cursor-wait'
                        : isFull
                        ? 'bg-gray-100 text-gray-400 cursor-not-allowed'
                        : 'bg-blue-600 text-white hover:bg-blue-700 active:scale-[0.98] focus:ring-blue-500 shadow-sm hover:shadow-md'
                    }
                  `}
                >
                  {joining ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      Joining...
                    </>
                  ) : isFull ? (
                    'Circle Full'
                  ) : user ? (
                    'Join Now'
                  ) : (
                    'Sign Up to Join'
                  )}
                </button>

                {!user && !isFull && (
                  <p className="text-xs text-gray-400 text-center">
                    Create a free account to join this equb
                  </p>
                )}

                {user && !isFull && (
                  <p className="text-xs text-gray-400 text-center">
                    You&apos;ll be placed in a circle automatically
                  </p>
                )}
              </div>

              <button
                onClick={() => router.push('/')}
                className="w-full mt-3 py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold text-sm hover:bg-gray-50 transition-colors text-center"
              >
                Browse Other Plans
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Auth Modal */}
      <AuthModal
        isOpen={showAuth}
        onClose={() => setShowAuth(false)}
        initialTab="signin"
      />

      {/* Toast */}
      {toast && (
        <div className="fixed bottom-6 left-4 right-4 sm:left-auto sm:right-6 z-[70] animate-[eth-slide-up_0.3s_ease-out]">
          <div className={`flex items-start gap-3 px-5 py-3.5 rounded-xl shadow-2xl text-sm font-semibold max-w-full sm:max-w-sm ${
            toast.type === 'success' ? 'bg-emerald-600 text-white' : 'bg-red-600 text-white'
          }`}>
            {toast.type === 'success' ? (
              <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
              </svg>
            ) : (
              <svg className="w-5 h-5 shrink-0" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
              </svg>
            )}
            <span className="min-w-0 flex-1 break-words">{toast.message}</span>
            <button onClick={() => setToast(null)} className="ml-2 p-0.5 hover:bg-white/20 rounded shrink-0">
              <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
