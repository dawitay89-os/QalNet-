'use client';

import { useState } from 'react';
import { Language, defaultLanguage } from '@/i18n/config';
import { useAuth } from '@/app/context/AuthContext';
import Header from '@/app/components/Header';
import Footer from '@/app/components/Footer';
import api from '@/app/services/api';
import { useEffect } from 'react';
import type { EqubGroup } from '@qalnet/shared-types';

export default function JoinEqubPage() {
  const { isAuthenticated } = useAuth();
  const [lang, setLang] = useState<Language>(defaultLanguage);
  const [equbs, setEqubs] = useState<EqubGroup[]>([]);
  const [filter, setFilter] = useState<'all' | 'daily' | 'weekly' | 'monthly'>('all');

  useEffect(() => {
    if (isAuthenticated) {
      api.equbAPI.getAll()
        .then((data) => setEqubs(data))
        .catch(console.error);
    }
  }, [isAuthenticated]);

  const cycleType = (d: number) => (d <= 3 ? 'daily' : d <= 13 ? 'weekly' : 'monthly') as 'daily' | 'weekly' | 'monthly';
  const cycleLabel = (d: number) =>
    lang === 'am'
      ? cycleType(d) === 'daily' ? 'ዕለታዊ' : cycleType(d) === 'weekly' ? 'ሳምንታዊ' : 'ወርሃዊ'
      : lang === 'om'
        ? cycleType(d) === 'daily' ? 'Guyyuu' : cycleType(d) === 'weekly' ? 'Torban' : 'Ji\x27a'
        : cycleType(d) === 'daily' ? 'Daily' : cycleType(d) === 'weekly' ? 'Weekly' : 'Monthly';

  const filtered = filter === 'all' ? equbs : equbs.filter((e) => cycleType(e.cycle_days) === filter);

  const filters: { key: 'all' | 'daily' | 'weekly' | 'monthly'; label: string }[] = [
    { key: 'all', label: lang === 'en' ? 'All' : lang === 'am' ? 'ሁሉም' : 'Hunda' },
    { key: 'daily', label: lang === 'en' ? 'Daily' : lang === 'am' ? 'ዕለታዊ' : 'Guyyuu' },
    { key: 'weekly', label: lang === 'en' ? 'Weekly' : lang === 'am' ? 'ሳምንታዊ' : 'Torban' },
    { key: 'monthly', label: lang === 'en' ? 'Monthly' : lang === 'am' ? 'ወርሃዊ' : 'Ji\x27a' },
  ];

  const handleJoin = async (equbId: string) => {
    try {
      const result = await api.equbAPI.join(equbId);
      if (result?.alreadyMember) {
        alert(lang === 'en' ? 'You are already a member of this Equb.' : 'ቀድሞውኑ የዚህ ኢቁብ አባል ነዎት።');
      } else if (result?.pending) {
        alert(lang === 'en' ? 'Join request already submitted — awaiting admin approval.' : 'የመቀላቀል ጥያቄ ቀርቧል — የአስተዳዳሪ ማጽደቅ በመጠበቅ ላይ።');
      } else {
        alert(lang === 'en' ? 'Successfully joined the Equb!' : 'በተሳካ ሁኔታ ተቀላቅለዋል!');
      }
      // Refresh list
      const data = await api.equbAPI.getAll();
      setEqubs(data);
    } catch (err) {
      console.error(err);
      alert(err instanceof Error ? err.message : 'Failed to join Equb.');
    }
  };

  if (!isAuthenticated) {
    return (
      <main className="min-h-screen flex items-center justify-center">
        <p className="text-lg font-bold">{lang === 'en' ? 'Please log in' : 'ግባ'}</p>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      <Header lang={lang} onLanguageChange={setLang} isAuthenticated={true} />

      <div className="flex-grow py-8 px-4">
        <div className="max-w-6xl mx-auto">
          <h1 className="text-3xl sm:text-4xl font-black text-[#314fa0] mb-2">
            {lang === 'en' ? 'Join an Equb ➕' : 'Equb ይቀላቀሉ ➕'}
          </h1>
          <p className="text-gray-600 mb-8">
            {lang === 'en' ? 'Browse available Equb groups and join one that fits your needs' : 'Equb ቡድን ይመልከቱ'}
          </p>

          {/* Cycle Filter Options */}
          <div className="bg-white rounded-xl shadow-md p-6 mb-8">
            <div className="flex flex-wrap gap-2">
              {filters.map((f) => (
                <button
                  key={f.key}
                  onClick={() => setFilter(f.key)}
                  className={`px-5 py-2 rounded-full font-bold transition-all ${
                    filter === f.key
                      ? 'bg-[#314fa0] text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>
          </div>

          {/* Equb Listings */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.length > 0 ? filtered.map((equb, idx) => (
              <div key={idx} className="bg-white rounded-xl shadow-md p-6 hover:shadow-lg transition-all border-t-4 border-[#314fa0]">
                <div className="flex items-start justify-between gap-3 mb-3">
                  <h3 className="text-lg font-bold text-gray-900">{equb.name || 'Unnamed Equb'}</h3>
                  <span className="shrink-0 px-2 py-1 bg-[#d4af37]/20 text-[#8a6d1d] text-[10px] font-black uppercase rounded-full">
                    {cycleLabel(equb.cycle_days)}
                  </span>
                </div>
                <div className="space-y-2 text-sm mb-4">
                  <div className="flex justify-between">
                    <span className="text-gray-600">{lang === 'en' ? 'Members' : 'አባሎች'}</span>
                    <span className="font-bold">{equb.member_count ?? 0}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">{lang === 'en' ? 'Contribution' : 'መዋጮ'}</span>
                    <span className="font-bold text-[#314fa0]">ETB {equb.contribution_amount}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">{lang === 'en' ? 'Cycle' : 'ዑደት'}</span>
                    <span className="font-bold">{cycleLabel(equb.cycle_days)} · {equb.cycle_days} {lang === 'en' ? 'days' : 'ቀናት'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">{lang === 'en' ? 'Duration' : 'ጊዜ'}</span>
                    <span className="font-bold">{equb.cycle_days * equb.total_rounds} {lang === 'en' ? 'days' : 'ቀናት'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">{lang === 'en' ? 'Open Slots' : 'ክፍት ቦታ'}</span>
                    <span className={`font-bold ${equb.open_slots === 0 ? 'text-red-600' : 'text-green-600'}`}>
                      {equb.open_slots}
                    </span>
                  </div>
                </div>
                <button
                  disabled={equb.open_slots === 0}
                  onClick={() => handleJoin(equb.id)}
                  className={`w-full font-bold py-2 rounded-lg transition-all ${
                    equb.open_slots === 0
                      ? 'bg-gray-300 text-gray-600 cursor-not-allowed'
                      : 'bg-[#314fa0] text-white hover:bg-[#2a4183]'
                  }`}
                >
                  {equb.open_slots === 0 ? (lang === 'en' ? 'Full' : 'ሙላ') : (lang === 'en' ? 'Join Now' : 'ተቀላቀል')}
                </button>
              </div>
            )) : (
              <p className="text-gray-500 italic">No Equbs found. Check back later.</p>
            )}
          </div>
        </div>
      </div>

      <Footer lang={lang} />
    </main>
  );
}
