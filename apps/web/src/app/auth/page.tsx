'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import AuthModal, { AuthTab } from '../components/modals/AuthModal';

export default function AuthPage() {
  const router = useRouter();
  const [initialTab, setInitialTab] = useState<AuthTab>('signin');

  useEffect(() => {
    const mode = new URLSearchParams(window.location.search).get('mode');
    if (mode === 'register') {
      setInitialTab('signup');
    } else if (mode === 'forgot') {
      setInitialTab('forgot');
    }
  }, []);

  return (
    <AuthModal
      isOpen
      onClose={() => router.push('/')}
      initialTab={initialTab}
      mode="tabs"
    />
  );
}
