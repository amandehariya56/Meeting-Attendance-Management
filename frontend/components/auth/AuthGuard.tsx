'use client';

import { useEffect } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchMe } from '@/store/slices/authSlice';
import { Loader2 } from 'lucide-react';

export default function AuthGuard({ children }: { children: React.ReactNode }) {
  const dispatch = useAppDispatch();
  const { user, initialized, loading } = useAppSelector((s) => s.auth);
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    const token = localStorage.getItem('ams_token');
    if (token && !user && !initialized) {
      dispatch(fetchMe());
    } else if (!token && !initialized) {
      dispatch({ type: 'auth/fetchMe/rejected', payload: 'No token' });
    }
  }, [dispatch, user, initialized]);

  useEffect(() => {
    if (!initialized) return;
    const token = localStorage.getItem('ams_token');
    if (!token || !user) {
      router.replace('/login');
    }
  }, [initialized, user, router, pathname]);

  if (!initialized || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      </div>
    );
  }

  if (!user) return null;

  return <>{children}</>;
}
