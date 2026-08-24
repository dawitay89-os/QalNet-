'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { Language, defaultLanguage } from '@/i18n/config';
import { useAuth } from '@/app/context/AuthContext';
import Header from '@/app/components/Header';
import Footer from '@/app/components/Footer';
import api from '@/app/services/api';
import type { EqubMembersResponse, EqubMember } from '@/app/services/api';

function initials(first?: string | null, last?: string | null): string {
  const a = (first ?? '').trim().charAt(0);
  const b = (last ?? '').trim().charAt(0);
  return (a + b).toUpperCase() || '?';
}

const AVATAR_COLORS = [
  'from-blue-500 to-blue-700',
  'from-emerald-500 to-emerald-700',
  'from-purple-500 to-purple-700',
  'from-amber-500 to-orange-600',
  'from-pink-500 to-rose-600',
  'from-cyan-500 to-sky-600',
];

function colorFor(id: string): string {
  let hash = 0;
  for (let i = 0; i < id.length; i++) hash = (hash * 31 + id.charCodeAt(i)) >>> 0;
  return AVATAR_COLORS[hash % AVATAR_COLORS.length];
}

export default function EqubMembersPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { isAuthenticated } = useAuth();
  const [lang, setLang] = useState<Language>(defaultLanguage);
  const [data, setData] = useState<EqubMembersResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [refreshKey, setRefreshKey] = useState(0);

  const en = lang === 'en';

  useEffect(() => {
    if (!isAuthenticated) return;
    let cancelled = false;
    api.equbAPI
      .getMembers(params.id)
      .then((d) => { if (!cancelled) { setData(d); setLoading(false); } })
      .catch((err) => {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load members');
          setLoading(false);
        }
      });
    return () => { cancelled = true; };
  }, [params.id, isAuthenticated, refreshKey]);

  const retry = () => {
    setLoading(true);
    setError(null);
    setRefreshKey((k) => k + 1);
  };

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen flex flex-col bg-gray-50">
        <Header lang={lang} onLanguageChange={setLang} />
        <div className="flex-grow flex items-center justify-center px-4">
          <div className="text-center max-w-md">
            <p className="text-xl font-bold text-gray-800 mb-4">{en ? 'Sign in to view members' : 'አባላትን ለማየት ይግቡ'}</p>
            <button onClick={() => router.push('/')} className="px-6 py-3 bg-[#314fa0] text-white font-bold rounded-xl hover:bg-[#2a4183] transition-colors">
              {en ? 'Go to Home' : 'ወደ ቤት ሂድ'}
            </button>
          </div>
        </div>
        <Footer lang={lang} />
      </main>
    );
  }

  const fillPercent = data && data.capacity > 0 ? Math.round((data.member_count / data.capacity) * 100) : 0;

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      <Header lang={lang} onLanguageChange={setLang} isAuthenticated={true} />

      <div className="flex-grow py-8 px-4">
        <div className="max-w-3xl mx-auto">
          <button onClick={() => router.back()} className="text-sm text-[#314fa0] font-bold hover:underline mb-6 flex items-center gap-1">
            <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            {en ? 'Back to Equb' : 'ወደ እቁቡ ተመለስ'}
          </button>

          {loading ? (
            <div className="bg-white rounded-xl shadow-md p-6 space-y-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="flex items-center gap-3">
                  <div className="w-11 h-11 rounded-full bg-gray-100 animate-pulse shrink-0" />
                  <div className="flex-1 space-y-2">
                    <div className="h-4 bg-gray-100 rounded animate-pulse w-1/3" />
                    <div className="h-3 bg-gray-100 rounded animate-pulse w-1/5" />
                  </div>
                </div>
              ))}
            </div>
          ) : error ? (
            <div className="bg-white rounded-xl shadow-md p-8 text-center">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-red-50 flex items-center justify-center">
                <svg className="w-8 h-8 text-red-400" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
                </svg>
              </div>
              <p className="font-bold text-red-700 mb-1">{en ? 'Something went wrong' : 'ስህተት ተከስቷል'}</p>
              <p className="text-sm text-red-500 mb-4">{error}</p>
              <button onClick={retry} className="px-5 py-2.5 bg-[#314fa0] text-white font-bold rounded-lg hover:bg-[#2a4183] transition-colors text-sm">
                {en ? 'Try Again' : 'እንደገና ሞክር'}
              </button>
            </div>
          ) : data ? (
            <>
              {/* Header card */}
              <div className="bg-white rounded-xl shadow-md overflow-hidden mb-6">
                <div className="bg-gradient-to-r from-[#314fa0] to-[#2a4183] text-white p-6">
                  <h1 className="text-xl sm:text-2xl font-black mb-1">👥 {data.equb_name}</h1>
                  <p className="text-sm text-white/70">
                    {en ? 'Members' : 'አባላት'} · {data.member_count}/{data.capacity}
                    {' · '}
                    {en ? 'Round' : 'ዙር'} {data.current_round}/{data.total_rounds}
                  </p>
                </div>
                <div className="px-6 py-4">
                  <div className="flex items-center justify-between mb-2 text-xs font-bold text-gray-500 uppercase tracking-wide">
                    <span>{en ? 'Seats filled' : 'የተሞሉ ቦታዎች'}</span>
                    <span>{fillPercent}%</span>
                  </div>
                  <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden">
                    <div
                      className={`h-full rounded-full transition-all duration-700 ${fillPercent >= 100 ? 'bg-emerald-500' : 'bg-gradient-to-r from-[#314fa0] to-[#d4af37]'}`}
                      style={{ width: `${Math.min(100, fillPercent)}%` }}
                    />
                  </div>
                  {data.current_round === 0 && (
                    <p className="mt-3 text-xs text-gray-500">
                      🕐 {en
                        ? 'This circle is still forming — contributions and the lottery open once it activates.'
                        : 'ይህ ክበብ አሁንም እየተሟላ ነው — ክፍያዎች እና ቅጥር እስኪነሳ ይጠበቃል።'}
                    </p>
                  )}
                </div>
              </div>

              {/* Member list */}
              <div className="bg-white rounded-xl shadow-md divide-y divide-gray-100 overflow-hidden">
                {data.items.length === 0 ? (
                  <p className="p-8 text-center text-gray-400 text-sm">{en ? 'No members yet.' : 'እስካሁን አባላት የሉም።'}</p>
                ) : (
                  data.items.map((m: EqubMember, i: number) => (
                    <div key={m.membership_id} className="flex items-center gap-3 px-4 sm:px-6 py-4">
                      <div className={`w-11 h-11 rounded-full bg-gradient-to-br ${colorFor(m.user_id)} text-white flex items-center justify-center font-black text-sm shrink-0`}>
                        {initials(m.first_name, m.last_name)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="font-bold text-gray-900 text-sm truncate">
                          {i === 0 && <span className="text-amber-500 mr-1">👑</span>}
                          {m.first_name} {m.last_name}
                        </p>
                        <p className="text-xs text-gray-400">
                          {en ? 'Joined' : 'ተቀላቀለ'} {new Date(m.joined_at).toLocaleDateString()}
                        </p>
                      </div>
                      {data.current_round >= 1 && (
                        m.paid_current_round ? (
                          <span className="shrink-0 px-2.5 py-1 rounded-full bg-emerald-50 text-emerald-700 text-xs font-bold border border-emerald-100">
                            ✓ {en ? `Paid R${data.current_round}` : `ተከፍሏል`}
                          </span>
                        ) : (
                          <span className="shrink-0 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold border border-amber-100">
                            ⏳ {en ? 'Awaiting payment' : 'ክፍያ በመጠበቅ ላይ'}
                          </span>
                        )
                      )}
                    </div>
                  ))
                )}
              </div>
            </>
          ) : null}
        </div>
      </div>

      <Footer lang={lang} />
    </main>
  );
}
