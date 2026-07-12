'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchMeetings } from '@/store/slices/meetingSlice';
import CalendarView from '@/components/calendar/CalendarView';
import { Loader2 } from 'lucide-react';

export default function CalendarPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { meetings, loading } = useAppSelector((s) => s.meetings);

  useEffect(() => {
    dispatch(fetchMeetings());
  }, [dispatch]);

  if (loading && meetings.length === 0) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
        <p className="text-sm font-medium text-slate-500">Loading calendar events...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Meeting Calendar</h1>
        <p className="text-slate-500">View and track all scheduled meetings interactively.</p>
      </div>
      <CalendarView
        meetings={meetings}
        onMeetingClick={(meeting) => router.push(`/meetings/${meeting._id}`)}
      />
    </div>
  );
}
