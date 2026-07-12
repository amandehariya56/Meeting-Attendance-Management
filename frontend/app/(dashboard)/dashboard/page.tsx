'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector } from '@/store/hooks';
import { Loader2 } from 'lucide-react';

export default function DashboardRedirect() {
  const router = useRouter();
  const { user, initialized } = useAppSelector((state) => state.auth);

  useEffect(() => {
    if (initialized) {
      if (user) {
        if (user.role === 'teacher') {
          router.replace('/dashboard/teacher');
        } else {
          router.replace('/dashboard/candidate');
        }
      } else {
        router.replace('/login');
      }
    }
  }, [user, initialized, router]);

  return (
    <div className="flex h-[60vh] items-center justify-center">
      <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
      <span className="ml-3 text-slate-600 font-medium">Redirecting to your dashboard...</span>
    </div>
  );
}
