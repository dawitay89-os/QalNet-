'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Language, defaultLanguage } from '@/i18n/config';
import Header from './components/Header';
import Footer from './components/Footer';
import AuthModal from './components/modals/AuthModal';
import AvailableEqubs from './components/public/AvailableEqubs';
import { homePathForStoredUser } from './lib/roleHome';

function tl(lang: Language, en: string, am: string, om?: string): string {
  if (lang === 'am') return am;
  if (lang === 'om' && om) return om;
  return en;
}

const STEPS = [
  { step: 1, key: 'signup', path: 'M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z' },
  { step: 2, key: 'choose', path: 'M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
  { step: 3, key: 'contribute', path: 'M2.25 18.75a60.07 60.07 0 0115.797 2.101c.727.198 1.453-.342 1.453-1.096V18.75M3.75 4.5v.75A.75.75 0 013 6h-.75m0 0v-.375c0-.621.504-1.125 1.125-1.125H20.25M2.25 6v9m18-10.5v.75c0 .414.336.75.75.75h.75m-1.5-1.5h.375c.621 0 1.125.504 1.125 1.125v9.75c0 .621-.504 1.125-1.125 1.125h-.375m1.5-1.5H21a.75.75 0 00-.75.75v.75m0 0H3.75m0 0h-.375a1.125 1.125 0 01-1.125-1.125V15m1.5 1.5v-.75A.75.75 0 003 15h-.75M15 10.5a3 3 0 11-6 0 3 3 0 016 0zm3 0h.008v.008H18V10.5zm-12 0h.008v.008H6V10.5z' },
  { step: 4, key: 'receive', path: 'M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z' },
];

const FEATURES = [
  { key: 'security', path: 'M9 12.75L11.25 15 15 9.75m-3-7.036A11.959 11.959 0 013.598 6 11.99 11.99 0 003 9.749c0 5.592 3.824 10.29 9 11.623 5.176-1.332 9-6.03 9-11.622 0-1.31-.21-2.571-.598-3.751h-.152c-3.196 0-6.1-1.248-8.25-3.285z' },
  { key: 'transparency', path: 'M3.75 3v11.25A2.25 2.25 0 006 16.5h2.25M3.75 3h-1.5m1.5 0h16.5m0 0h1.5m-1.5 0v11.25A2.25 2.25 0 0118 16.5h-2.25m-7.5 0h7.5m-7.5 0l-1 3m8.5-3l1 3m0 0l.5 1.5m-.5-1.5h-9.5m0 0l-.5 1.5m.75-9l3-3 2.148 2.148A12.061 12.061 0 0116.5 7.605' },
  { key: 'community', path: 'M18 18.72a9.094 9.094 0 003.741-.479 3 3 0 00-4.682-2.72m.94 3.198l.001.031c0 .225-.012.447-.037.666A11.944 11.944 0 0112 21c-2.17 0-4.207-.576-5.963-1.584A6.062 6.062 0 016 18.719m12 0a5.971 5.971 0 00-.941-3.197m0 0A5.995 5.995 0 0012 12.75a5.995 5.995 0 00-5.058 2.772m0 0a3 3 0 00-4.681 2.72 8.986 8.986 0 003.74.477m.94-3.197a5.971 5.971 0 00-.94 3.197M15 6.75a3 3 0 11-6 0 3 3 0 016 0zm6 3a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0zm-13.5 0a2.25 2.25 0 11-4.5 0 2.25 2.25 0 014.5 0z' },
  { key: 'flexible', path: 'M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z' },
  { key: 'fast', path: 'M3.75 13.5l10.5-11.25L12 10.5h8.25L9.75 21.75 12 13.5H3.75z' },
  { key: 'mobile', path: 'M10.5 1.5H8.25A2.25 2.25 0 006 3.75v16.5a2.25 2.25 0 002.25 2.25h7.5A2.25 2.25 0 0018 20.25V3.75a2.25 2.25 0 00-2.25-2.25H13.5m-3 0V3h3V1.5m-3 0h3m-3 18.75h3' },
];

function stepLabel(key: string, lang: Language): string {
  const labels: Record<string, Record<Language, string>> = {
    signup: { en: 'Create Account', am: 'መለያ ፍጠር', om: 'Herrega Cuqaasi', ti: 'መለያ ፍጠር' },
    choose: { en: 'Choose Format', am: 'ቅርጸት ምረጥ', om: 'Fooramaatii Filadhu', ti: 'ቅርጸት ምረጥ' },
    contribute: { en: 'Contribute', am: 'አስተዋይ አድርግ', om: 'Galii Godhi', ti: 'አስተዋይ አድርግ' },
    receive: { en: 'Receive Payout', am: 'ክፍያ ተቀበል', om: 'Baasii Fudhadhu', ti: 'ክፍያ ተቀበል' },
  };
  return labels[key]?.[lang] ?? key;
}

function stepDesc(key: string, lang: Language): string {
  const descs: Record<string, Record<Language, string>> = {
    signup: { en: 'Register with your phone number and set a secure PIN.', am: 'በስልክ ቁጥር ተመዝግበው ደህንነቱ የተጠበቀ PIN ያስኩ።', om: 'Lakkoofsa kee waliin herrega cuqaasi PIN kee hunduu godhi.', ti: 'በስልክ ቁጥር ተመዝግበው ደህንነቱ የተጠበቀ PIN ያስኩ።' },
    choose: { en: 'Pick a daily, weekly, or monthly plan that fits your budget.', am: 'ከበጀትዎ ጋር የሚስማማ ዕለታዊ፣ ሳምንታዊ ወይም ወርሃዊ ዕቅድ ይምረጡ።', om: 'Bajata kee wajjin walsimu guyyaa, torban walaaf ji\'a filadhu.', ti: 'ከበጀትዎ ጋር የሚስማማ ዕለታዊ፣ ሳምንታዊ ወይም ወርሃዊ ዕቅድ ይምረጡ።' },
    contribute: { en: 'Your contribution is collected automatically each cycle.', am: 'በየግዜው አስተዋዩ በራስ-ሰር ይሰበስባል።', om: 'Galii kee yeroo hundaa ofiin isaan gatamaa.', ti: 'በየግዜው አስተዋዩ በራስ-ሰር ይሰበስባል።' },
    receive: { en: 'When your turn comes, receive the full pot to your wallet.', am: 'ጊዜዎ ሲደርስ ሙሉ በሙሉ ወለድዎን ይቀበሉ።', om: 'Yeroon kee yoomsu, baasii guutuu wallet kee irratti fudhadhu.', ti: 'ጊዜዎ ሲደርስ ሙሉ በሙሉ ወለድዎን ይቀበሉ።' },
  };
  return descs[key]?.[lang] ?? key;
}

function featureLabel(key: string, lang: Language): string {
  const labels: Record<string, Record<Language, string>> = {
    security: { en: 'Bank-Level Security', am: 'የባንክ ደረጃ ደህንነት', om: 'Kabaja Bankii', ti: 'የባንክ ደረጃ ደህንነት' },
    transparency: { en: 'Full Transparency', am: 'ሙሉ ግልጽነት', om: 'Shaalina Guutuu', ti: 'ሙሉ ግልጽነት' },
    community: { en: 'Community Trust', am: 'የማህበረሰብ ታማኝነት', om: 'Amantin Keeyyaa', ti: 'የማህበረሰብ ታማኝነት' },
    flexible: { en: 'Flexible Plans', am: 'ተለዋዋጭ ዕቅዶች', om: 'Meeshaalee Keenxuu', ti: 'ተለዋዋጭ ዕቅዶች' },
    fast: { en: 'Instant Processing', am: 'ፈጣን ሂደት', om: 'Hojjedha Babal\'aa', ti: 'ፈጣን ሂደት' },
    mobile: { en: 'Mobile-First', am: 'በሞባይል ላይ የተመሰረታ', om: 'Mobayil Keessa', ti: 'በሞባይል ላይ የተመሰረታ' },
  };
  return labels[key]?.[lang] ?? key;
}

function featureDesc(key: string, lang: Language): string {
  const descs: Record<string, Record<Language, string>> = {
    security: { en: 'End-to-end encryption and secure PIN authentication protect your funds.', am: 'የተጠበቀ ስርዓት እና PIN ቁጥር ወለድዎን ይጠብቃል።', om: 'Ijaarsa uumamaa fi PIN kabajaas hin raafamu wallet kee eegaa.', ti: 'የተጠበቀ ስርዓት እና PIN ቁጥር ወለድዎን ይጠብቃል።' },
    transparency: { en: 'Track every contribution and payout in real-time with full audit trails.', am: 'ሁሉንም አስተዋይ እና ክፍያ በእውነተኛ ጊዜ ይከታተሉ።', om: 'Galii fi baasii hundaa yeroon gammadiinsa tuqi.', ti: 'ሁሉንም አስተዋይ እና ክፍያ በእውነተኛ ጊዜ ይከታተሉ።' },
    community: { en: 'Join thousands of Ethiopians building financial security together.', am: 'ከሺህ ዓላማ ኢትዮጵያውያን ጋር የገንዘብ ደህንነት ይገነጹ።', om: 'Amantiin feyyaa gamoo ta\'uun Itoophiyoota kumaatame waliin godhu.', ti: 'ከሺህ ዓላማ ኢትዮጵያውያን ጋር የገንዘብ ደህንነት ይገነጹ።' },
    flexible: { en: 'Daily, weekly, or monthly contribution schedules to match your income.', am: 'የገቢዎን ጋር የሚስማማ ዕለታዊ፣ ሳምንታዊ ወይም ወርሃዊ የአስተዋይ መርሆዎች።', om: 'Galii kee wajjin walsimu guyyaa, torban walaaf ji\'a adda baasii.', ti: 'የገቢዎን ጋር የሚስማማ ዕለታዊ፣ ሳምንታዊ ወይም ወርሃዊ የአስተዋይ መርሆዎች።' },
    fast: { en: 'Automated payouts processed within minutes, not days.', am: 'በቀን ሳይሆን በደቂቃ የሚከናወን የራስ-ሰር ክፍያ።', om: "Gara sa'aatii keessatti hojjedhamu, guyyaa miti.", ti: 'በቀን ሳይሆን በደቂቃ የሚከናወን የራስ-ሰር ክፍያ።' },
    mobile: { en: 'Manage everything from your phone — join, pay, and track effortlessly.', am: 'ከስልክዎ ሁሉንም ያስተዳድሩ — ተቀላቀሉ፣ ይክፈሉ፣ ይከታተሉ።', om: 'Telefoon kee irraa hunda fully haqadhu — galmaa\'uu, kaffaluu, hordofuu.', ti: 'ከስልክዎ ሁሉንም ያስተዳድሩ — ተቀላቀሉ፣ ይክፈሉ፣ ይከታተሉ።' },
  };
  return descs[key]?.[lang] ?? key;
}

export default function Home() {
  const router = useRouter();
  const [lang, setLang] = useState<Language>(defaultLanguage);
  const [showAuthModal, setShowAuthModal] = useState(false);
  const [authModalMode, setAuthModalMode] = useState<'tabs' | 'choice'>('choice');
  const [authModalTab, setAuthModalTab] = useState<'signup' | 'signin'>('signin');

  const handleAuthSuccess = () => {
    setShowAuthModal(false);
    setTimeout(() => router.push(homePathForStoredUser()), 500);
  };

  return (
    <main className="home-bg flex flex-col min-h-screen w-full">
      <Header
        lang={lang}
        onLanguageChange={setLang}
        onSignUpClick={() => { setAuthModalMode('choice'); setShowAuthModal(true); }}
        onSignInClick={() => { setAuthModalMode('tabs'); setAuthModalTab('signin'); setShowAuthModal(true); }}
        isAuthenticated={false}
      />

      <AuthModal
        isOpen={showAuthModal}
        onClose={() => setShowAuthModal(false)}
        initialTab={authModalTab}
        mode={authModalMode}
        lang={lang}
        onSuccess={handleAuthSuccess}
        onError={() => {}}
      />

      <div className="flex-grow w-full">
        {/* Hero */}
        <section className="relative w-full overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-[#314fa0] via-[#2a4183] to-[#141d36]" />
          <div className="absolute inset-0 opacity-10">
            <div className="absolute top-0 left-1/4 w-96 h-96 bg-[#d4af37] rounded-full blur-3xl" />
            <div className="absolute bottom-0 right-1/4 w-80 h-80 bg-[#ce1126] rounded-full blur-3xl" />
          </div>
          <div className="relative w-full max-w-6xl mx-auto text-center py-16 sm:py-20 md:py-28 lg:py-32 px-4">
            <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full bg-white/10 backdrop-blur-sm border border-white/20 text-white/90 text-sm font-medium mb-6">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              {tl(lang, 'Trusted by 50,000+ Ethiopians', 'በ50,000+ ኢትዮጵያውያን ታማኝ')}
            </div>
            <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black text-white mb-4 sm:mb-6 leading-tight">
              {tl(lang, 'Ethiopia\'s Digital Equb Platform', 'የኢትዮጵያ ዲጂታል እቁብ መድረክ')}
            </h1>
            <p className="text-base sm:text-lg md:text-xl text-white/70 max-w-2xl mx-auto mb-8 sm:mb-10 leading-relaxed">
              {tl(
                lang,
                'Join transparent savings circles. Contribute daily, weekly, or monthly and receive a lump-sum payout.',
                'በግልጽነት የተቀመጠ ስርዓት ጋር ይቀላቀሉ። በየግዜው አስተዋይ አድርጉ እና ክፍያ ይቀበሉ።',
              )}
            </p>
            <div className="flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => setShowAuthModal(true)}
                className="w-full sm:w-auto px-8 py-4 bg-gradient-to-r from-[#d4af37] via-[#ecc860] to-[#d4af37] text-[#314fa0] font-black text-base sm:text-lg rounded-xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all active:scale-95"
              >
                {tl(lang, 'Get Started Free', 'ነፃ ቀን ጀምር')}
              </button>
              <button
                onClick={() => document.getElementById('available-equbs')?.scrollIntoView({ behavior: 'smooth' })}
                className="w-full sm:w-auto px-8 py-4 border-2 border-white/30 text-white font-semibold text-base sm:text-lg rounded-xl hover:bg-white/10 transition-all"
              >
                {tl(lang, 'Browse Equbs', 'እቁቦችን ይጎብኙ')}
              </button>
            </div>
          </div>
        </section>

        {/* Available Equbs */}
        <div id="available-equbs">
          <AvailableEqubs lang={lang} onJoinClick={() => setShowAuthModal(true)} />
        </div>

        {/* How It Works */}
        <section className="w-full py-14 sm:py-20 px-4">
          <div className="w-full max-w-6xl mx-auto">
            <div className="text-center mb-10 sm:mb-14">
              <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white mb-3 drop-shadow-lg">
                {tl(lang, 'How It Works', 'እንዴት ይሠራል')}
              </h2>
              <p className="text-sm sm:text-base text-white/60 max-w-lg mx-auto">
                {tl(lang, 'Four simple steps to start saving', 'የእቁብ ጉዞዎን ለመጀመር 4 ቀላል እርምጃዎች')}
              </p>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {STEPS.map((item) => (
                <div key={item.step} className="relative bg-white/95 backdrop-blur-sm rounded-2xl p-6 text-center shadow-lg hover:shadow-xl transition-shadow group">
                  <div className="w-14 h-14 mx-auto mb-4 rounded-2xl bg-gradient-to-br from-[#314fa0] to-[#2a4183] text-white flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform">
                    <svg className="w-7 h-7" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d={item.path} />
                    </svg>
                  </div>
                  <div className="absolute -top-3 -right-3 w-8 h-8 rounded-full bg-[#d4af37] text-[#314fa0] font-black text-sm flex items-center justify-center shadow-md">
                    {item.step}
                  </div>
                  <h3 className="font-bold text-gray-900 text-base mb-2">
                    {stepLabel(item.key, lang)}
                  </h3>
                  <p className="text-sm text-gray-500 leading-relaxed">
                    {stepDesc(item.key, lang)}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Features */}
        <section className="w-full py-14 sm:py-20 px-4">
          <div className="w-full max-w-6xl mx-auto">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black text-white mb-10 sm:mb-14 text-center drop-shadow-lg">
              {tl(lang, 'Why QalNet?', 'ለምን QalNet?')}
            </h2>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
              {FEATURES.map((f) => (
                <div key={f.key} className="bg-white/95 backdrop-blur-sm p-6 rounded-2xl shadow-lg hover:shadow-xl transition-shadow border-l-4 border-[#d4af37]">
                  <div className="w-12 h-12 mb-4 rounded-xl bg-[#314fa0]/10 text-[#314fa0] flex items-center justify-center">
                    <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" strokeWidth={1.5} stroke="currentColor">
                      <path strokeLinecap="round" strokeLinejoin="round" d={f.path} />
                    </svg>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">{featureLabel(f.key, lang)}</h3>
                  <p className="text-sm text-gray-500 leading-relaxed">{featureDesc(f.key, lang)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="w-full bg-gradient-to-r from-[#314fa0]/80 to-[#2a4183]/80 text-white py-14 sm:py-20 px-4">
          <div className="w-full max-w-4xl mx-auto text-center">
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-black mb-4 sm:mb-6 drop-shadow-lg">
              {tl(lang, 'Ready to Start Saving?', 'መቀመጥ ይፈልጋሉ?')}
            </h2>
            <p className="text-white/70 max-w-xl mx-auto mb-8">
              {tl(lang, 'Join thousands of Ethiopians building wealth together.', 'ከሺህ ዓላማ ኢትዮጵያውያን ጋር ሀብት ይገነጹ።')}
            </p>
            <button
              onClick={() => setShowAuthModal(true)}
              className="px-10 py-4 bg-gradient-to-r from-[#d4af37] via-[#ecc860] to-[#d4af37] text-[#314fa0] font-black text-lg rounded-xl shadow-xl hover:shadow-2xl hover:scale-105 transition-all active:scale-95"
            >
              {tl(lang, 'Create Free Account', 'ነፃ መለያ ፍጠር')}
            </button>
          </div>
        </section>
      </div>

      <Footer lang={lang} />
    </main>
  );
}
