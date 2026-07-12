'use client';

import MeetingForm from '@/components/meetings/MeetingForm';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { FadeIn } from '@/components/ui/MotionContainer';

export default function NewMeetingPage() {
  return (
    <FadeIn className="space-y-6">
      <div className="flex items-center gap-2">
        <Link href="/dashboard" className="text-slate-500 hover:text-slate-800 transition-colors">
          <ChevronLeft className="h-6 w-6" />
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Schedule New Session</h1>
          <p className="text-sm text-slate-500">Configure details, time slots, and invite candidates.</p>
        </div>
      </div>
      <MeetingForm mode="create" />
    </FadeIn>
  );
}
