'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Language, defaultLanguage } from '@/i18n/config';
import { useAuth } from '@/app/context/AuthContext';
import Header from '@/app/components/Header';
import Footer from '@/app/components/Footer';
import api from '@/app/services/api';

interface EqubTemplate {
  name: string;
  description: string;
  contribution_amount: number;
  total_rounds: number;
  cycle_days: number;
  label: string;
  labelAm: string;
}

const TEMPLATES: EqubTemplate[] = [
  { name: 'Daily Micro Saver', description: 'Small daily contributions for consistent savers. Build discipline with a low daily amount.', contribution_amount: 100, total_rounds: 100, cycle_days: 1, label: 'Daily 100', labelAm: 'ዕለታዊ 100' },
  { name: 'Daily 500 Circle', description: 'Moderate daily savings for those with daily income. Meaningful payouts after 100 days.', contribution_amount: 500, total_rounds: 100, cycle_days: 1, label: 'Daily 500', labelAm: 'ዕለታዊ 500' },
  { name: 'Weekly Team Savings', description: 'Weekly contributions aligned with business cycles. Great for shop owners and vendors.', contribution_amount: 1000, total_rounds: 12, cycle_days: 7, label: 'Weekly 1K', labelAm: 'ሳምንታዊ 1,000' },
  { name: 'Weekly Premium', description: 'Higher weekly contributions for bigger payouts. Ideal for established professionals.', contribution_amount: 3000, total_rounds: 12, cycle_days: 7, label: 'Weekly 3K', labelAm: 'ሳምንታዊ 3,000' },
  { name: 'Monthly Starter', description: 'Monthly savings for beginners. Low barrier entry with a solid 6-month commitment.', contribution_amount: 1000, total_rounds: 6, cycle_days: 30, label: 'Monthly 1K × 6', labelAm: 'ወርሃዊ 1,000 × 6' },
  { name: 'Monthly Builder', description: 'Medium monthly contributions for serious savers. Build real wealth over 12 months.', contribution_amount: 5000, total_rounds: 12, cycle_days: 30, label: 'Monthly 5K × 12', labelAm: 'ወርሃዊ 5,000 × 12' },
  { name: 'Monthly Elite', description: 'High-value monthly circle for executives and business owners. Maximum payout potential.', contribution_amount: 15000, total_rounds: 12, cycle_days: 30, label: 'Monthly 15K × 12', labelAm: 'ወርሃዊ 15,000 × 12' },
  { name: 'Monthly Mega', description: 'Premium monthly savings circle for high earners. ETB 1.8M payout when you win.', contribution_amount: 25000, total_rounds: 12, cycle_days: 30, label: 'Monthly 25K × 12', labelAm: 'ወርሃዊ 25,000 × 12' },
];

function formatETB(amount: number): string {
  return amount.toLocaleString('en-US');
}

export default function CreateEqubPage() {
  const { isAuthenticated, user } = useAuth();
  const router = useRouter();
  const [lang, setLang] = useState<Language>(defaultLanguage);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);
  const [form, setForm] = useState({
    name: '',
    description: '',
    contribution_amount: '1000',
    total_rounds: '10',
    cycle_days: '30',
  });

  const isAdmin = user?.role === 'admin';

  const set = (field: string, value: string) =>
    setForm((prev) => ({ ...prev, [field]: value }));

  const applyTemplate = (template: EqubTemplate) => {
    setForm({
      name: template.name,
      description: template.description,
      contribution_amount: String(template.contribution_amount),
      total_rounds: String(template.total_rounds),
      cycle_days: String(template.cycle_days),
    });
  };

  const totalPot = Number(form.contribution_amount) * Number(form.total_rounds);
  const totalDuration = Number(form.cycle_days) * Number(form.total_rounds);

  const handleSubmit = async () => {
    setError(null);
    const name = form.name.trim();
    if (!name) return setError('Equb name is required');
    const contribution = Number(form.contribution_amount);
    const totalRounds = Number(form.total_rounds);
    const cycleDays = Number(form.cycle_days);
    if (!contribution || contribution <= 0) return setError('Enter a valid contribution amount');
    if (!totalRounds || totalRounds <= 0) return setError('Enter a valid number of rounds');
    if (!cycleDays || cycleDays < 1) return setError('Cycle must be at least 1 day');

    const payload = {
      name,
      description: form.description.trim() || undefined,
      contribution_amount: contribution,
      total_rounds: totalRounds,
      cycle_days: cycleDays,
    };

    setLoading(true);
    try {
      if (isAdmin) {
        await api.equbAPI.create(payload);
        setSuccess(true);
        setTimeout(() => router.push('/dashboard'), 1500);
      } else {
        await api.equbAPI.requestCreate(payload);
        setSuccess(true);
        setTimeout(() => router.push('/dashboard'), 1500);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to submit request');
    } finally {
      setLoading(false);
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
              {lang === 'en' ? 'Sign in to create an Equb' : 'እቁብ ለመፍጠር ይግቡ'}
            </p>
            <Link href="/" className="inline-flex items-center gap-2 px-6 py-3 bg-[#314fa0] text-white font-bold rounded-xl hover:bg-[#2a4183] transition-colors mt-4">
              {lang === 'en' ? 'Go to Home' : 'ወደ ቤት ሂድ'}
            </Link>
          </div>
        </div>
        <Footer lang={lang} />
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-gray-50 flex flex-col">
      <Header lang={lang} onLanguageChange={setLang} isAuthenticated={true} />

      <div className="flex-grow py-8 px-4">
        <div className="max-w-2xl mx-auto">
          {isAdmin ? (
            <h1 className="text-3xl sm:text-4xl font-black text-[#314fa0] mb-2">
              {lang === 'en' ? 'Create an Equb' : 'እቁብ ይፍጠሩ'}
            </h1>
          ) : (
            <h1 className="text-3xl sm:text-4xl font-black text-[#314fa0] mb-2">
              {lang === 'en' ? 'Request an Equb' : 'እቁብ ይጠይቁ'}
            </h1>
          )}

          {isAdmin ? (
            <p className="text-gray-600 mb-8">
              {lang === 'en'
                ? 'Launch a new Equb circle. You will host it, approve members, and manage rounds.'
                : 'አዲስ የእቁብ ክበብ ይፍጠሩ። እርስዎ ያስተናግዱታል፣ አባላቱን ያጸድቃሉ።'}
            </p>
          ) : (
            <p className="text-gray-600 mb-8">
              {lang === 'en'
                ? 'Only admins create Equbs directly. Submit your preferred details and the admin will review and set it up for you.'
                : 'እቁብ የሚፈጥሩት አስተዳዳሪዎች ብቻ ናቸው። የሚፈልጉትን ዝርዝር ይላኩ፣ አስተዳዳሪው ይመረምራል።'}
            </p>
          )}

          {success ? (
            <div className="bg-white border-2 border-emerald-400 rounded-xl p-8 text-center shadow-md">
              <div className="w-16 h-16 mx-auto mb-4 rounded-full bg-emerald-100 flex items-center justify-center">
                <svg className="w-8 h-8 text-emerald-600" fill="none" viewBox="0 0 24 24" strokeWidth={2} stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" d="M4.5 12.75l6 6 9-13.5" />
                </svg>
              </div>
              <h3 className="text-2xl font-black text-emerald-800 mb-2">
                {isAdmin
                  ? (lang === 'en' ? 'Equb Created!' : 'እቁብ ተፈጥሯል!')
                  : (lang === 'en' ? 'Request Submitted!' : 'ጥያቄ ቀርቧል!')}
              </h3>
              <p className="text-emerald-600">
                {isAdmin
                  ? (lang === 'en' ? 'Redirecting to your dashboard...' : 'ወደ ዳሽቦርድዎ በመሄድ ላይ...')
                  : (lang === 'en' ? 'The admin will review shortly. Redirecting...' : 'አስተዳዳሪው በቅርቡ ይመለከታል። በመሄድ ላይ...')}
              </p>
            </div>
          ) : (
            <>
              {/* Quick Templates */}
              {!isAdmin && (
                <div className="mb-6">
                  <h2 className="text-sm font-bold text-gray-700 mb-3 flex items-center gap-2">
                    <svg className="w-4 h-4 text-[#314fa0]" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M3.75 6A2.25 2.25 0 016 3.75h2.25A2.25 2.25 0 0110.5 6v2.25a2.25 2.25 0 01-2.25 2.25H6a2.25 2.25 0 01-2.25-2.25V6zM3.75 15.75A2.25 2.25 0 016 13.5h2.25a2.25 2.25 0 012.25 2.25V18a2.25 2.25 0 01-2.25 2.25H6A2.25 2.25 0 013.75 18v-2.25zM13.5 6a2.25 2.25 0 012.25-2.25H18A2.25 2.25 0 0120.25 6v2.25A2.25 2.25 0 0118 10.5h-2.25a2.25 2.25 0 01-2.25-2.25V6zM13.5 15.75a2.25 2.25 0 012.25-2.25H18a2.25 2.25 0 012.25 2.25V18A2.25 2.25 0 0118 20.25h-2.25A2.25 2.25 0 0113.5 18v-2.25z" />
                    </svg>
                    Quick Start Templates
                  </h2>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                    {TEMPLATES.slice(0, 8).map((template) => (
                      <button
                        key={template.name}
                        onClick={() => applyTemplate(template)}
                        className="p-3 rounded-xl border-2 border-gray-200 text-left hover:border-[#314fa0] hover:bg-[#314fa0]/5 transition-all group"
                      >
                        <p className="text-xs font-black text-[#314fa0] group-hover:text-[#314fa0] truncate">
                          {lang === 'en' ? template.label : template.labelAm}
                        </p>
                        <p className="text-[10px] text-gray-500 mt-0.5">
                          ETB {formatETB(template.contribution_amount)}/×{template.total_rounds}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="bg-white rounded-xl shadow-md p-6 sm:p-8 border-t-4 border-[#314fa0]">
                <div className="space-y-5">
                  <div>
                    <label className="block text-sm font-bold text-[#314fa0] mb-1.5">
                      {lang === 'en' ? 'Equb Name' : 'የእቁብ ስም'} *
                    </label>
                    <input
                      type="text"
                      value={form.name}
                      onChange={(e) => set('name', e.target.value)}
                      placeholder={lang === 'en' ? 'e.g. Family Savings Circle, Office Equb' : 'ለምሳሌ የቤተሰብ ቁጠባ, የሠራተኞች እቁብ'}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#314fa0] text-sm font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-[#314fa0] mb-1.5">
                      {lang === 'en' ? 'Description (optional)' : 'መግለጫ (አማራጭ)'}
                    </label>
                    <textarea
                      value={form.description}
                      onChange={(e) => set('description', e.target.value)}
                      rows={3}
                      placeholder={lang === 'en' ? 'Who is this Equb for? What are the goals?' : 'ይህ እቁብ ለማን ነው? ዓላማው ምንድን ነው?'}
                      className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#314fa0] text-sm font-medium"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-[#314fa0] mb-1.5">
                        {lang === 'en' ? 'Contribution (ETB)' : 'መዋጮ (ETB)'} *
                      </label>
                      <input
                        type="number"
                        value={form.contribution_amount}
                        onChange={(e) => set('contribution_amount', e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#314fa0] text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#314fa0] mb-1.5">
                        {lang === 'en' ? 'Total Rounds' : 'ጠቅላላ ዙሮች'} *
                      </label>
                      <input
                        type="number"
                        value={form.total_rounds}
                        onChange={(e) => set('total_rounds', e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#314fa0] text-sm font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-[#314fa0] mb-1.5">
                        {lang === 'en' ? 'Cycle (days)' : 'ዑደት (ቀናት)'} *
                      </label>
                      <input
                        type="number"
                        min={1}
                        value={form.cycle_days}
                        onChange={(e) => set('cycle_days', e.target.value)}
                        className="w-full px-4 py-3 border-2 border-gray-200 rounded-xl bg-gray-50 focus:outline-none focus:border-[#314fa0] text-sm font-bold"
                      />
                      <div className="mt-2 grid grid-cols-3 gap-1.5">
                        {[
                          { days: 1, label: lang === 'en' ? 'Daily' : lang === 'am' ? 'ዕለታዊ' : 'Guyyuu' },
                          { days: 7, label: lang === 'en' ? 'Weekly' : lang === 'am' ? 'ሳምንታዊ' : 'Torban' },
                          { days: 30, label: lang === 'en' ? 'Monthly' : lang === 'am' ? 'ወርሃዊ' : "Ji'a" },
                        ].map((preset) => (
                          <button
                            key={preset.days}
                            type="button"
                            onClick={() => set('cycle_days', String(preset.days))}
                            className={`px-2 py-1.5 text-[10px] font-bold rounded-lg border-2 transition-all ${
                              form.cycle_days === String(preset.days)
                                ? 'bg-[#314fa0] text-white border-[#314fa0]'
                                : 'bg-white text-gray-600 border-gray-200 hover:border-[#314fa0]'
                            }`}
                          >
                            {preset.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Preview */}
                  {Number(form.contribution_amount) > 0 && Number(form.total_rounds) > 0 && (
                    <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                      <p className="text-xs font-bold text-gray-600 mb-2">Preview</p>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-center">
                        <div>
                          <p className="text-lg font-black text-[#314fa0]">ETB {formatETB(totalPot)}</p>
                          <p className="text-[10px] text-gray-500">Total Payout</p>
                        </div>
                        <div>
                          <p className="text-lg font-black text-emerald-600">{totalDuration}</p>
                          <p className="text-[10px] text-gray-500">
                            {Number(form.cycle_days) <= 3 ? 'Days' : Number(form.cycle_days) <= 14 ? 'Weeks' : 'Months'} Total
                          </p>
                        </div>
                        <div>
                          <p className="text-lg font-black text-[#d4af37]">ETB {formatETB(totalPot - Number(form.contribution_amount) * Number(form.total_rounds) + Number(form.contribution_amount))}</p>
                          <p className="text-[10px] text-gray-500">Your Payout</p>
                        </div>
                      </div>
                    </div>
                  )}

                  {error && (
                    <div className="bg-red-50 border-l-4 border-red-500 text-red-700 p-4 rounded-xl text-sm font-medium">
                      {error}
                    </div>
                  )}

                  <button
                    onClick={handleSubmit}
                    disabled={loading}
                    className="w-full py-3.5 bg-gradient-to-r from-[#314fa0] to-[#2a4183] text-white font-black rounded-xl hover:shadow-lg hover:scale-[1.01] active:scale-[0.99] transition-all disabled:opacity-50 disabled:cursor-not-allowed text-sm"
                  >
                    {loading
                      ? (lang === 'en' ? 'Submitting...' : 'በመላክ ላይ...')
                      : isAdmin
                        ? (lang === 'en' ? '🚀 Create Equb' : '🚀 እቁብ ይፍጠሩ')
                        : (lang === 'en' ? '📨 Submit Request to Admin' : '📨 ጥያቄ ለአስተዳዳሪ ይላኩ')}
                  </button>
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <Footer lang={lang} />
    </main>
  );
}
