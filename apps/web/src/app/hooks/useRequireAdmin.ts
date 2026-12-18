'use client';

import { useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useAuth } from '@/app/context/AuthContext';

/**
 * Route guard for /admin/* pages.
 *
 * Authenticates against the real backend session (JWT from AuthContext).
 * When the current user is not an authenticated admin:
 * - already on /admin (the login page): stay put so the login form remains reachable
 * - anywhere else under /admin/*: redirect to home (/) — e.g. after sign-out.
 * Returns `authorized` so callers can render a loading placeholder.
 */
export function useRequireAdmin() {
  const { user, isLoading } = useAuth();
  const router = useRouter();
  const pathname = usePathname();

  const authorized = !!user && user.role === 'admin';

  useEffect(() => {
    if (!isLoading && !authorized) {
      router.replace(pathname === '/admin' ? '/admin' : '/');
    }
  }, [isLoading, authorized, router, pathname]);

  return { authorized, isLoading };
}
