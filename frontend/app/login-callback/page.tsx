'use client';

import { Suspense, useEffect } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { setToken } from '@/lib/api';
import { useAppDispatch } from '@/store/hooks';
import { setCredentials, fetchMe } from '@/store/slices/authSlice';
import { Loader2 } from 'lucide-react';

function CallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();

  useEffect(() => {
    const token = searchParams.get('token');
    if (token) {
      setToken(token);
      dispatch(fetchMe())
        .unwrap()
        .then((user) => {
          dispatch(setCredentials({ user, token }));
          router.replace('/dashboard');
        })
        .catch(() => router.replace('/login?error=auth_failed'));
    } else {
      router.replace('/login?error=auth_failed');
    }
  }, [searchParams, dispatch, router]);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-slate-50">
      <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
      <p className="text-slate-600">Completing login...</p>
    </div>
  );
}

export default function LoginCallbackPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      }
    >
      <CallbackHandler />
    </Suspense>
  );
}
