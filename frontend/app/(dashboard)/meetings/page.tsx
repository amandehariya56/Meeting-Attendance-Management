'use client';

import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchMeetings } from '@/store/slices/meetingSlice';
import MeetingCard from '@/components/meetings/MeetingCard';
import Button from '@/components/ui/Button';
import Input, { Select } from '@/components/ui/Input';
import { Plus, Video, Search, Loader2 } from 'lucide-react';
import Link from 'next/link';
import { FadeIn, HoverLift, StaggerContainer, StaggerItem } from '@/components/ui/MotionContainer';

export default function MeetingsPage() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((s) => s.auth);
  const { meetings, loading, error } = useAppSelector((s) => s.meetings);

  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [typeFilter, setTypeFilter] = useState('All');

  useEffect(() => {
    dispatch(fetchMeetings());
  }, [dispatch]);

  const filteredMeetings = meetings.filter((meeting) => {
    const matchesSearch = meeting.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (meeting.description && meeting.description.toLowerCase().includes(searchTerm.toLowerCase()));
    
    const matchesStatus = statusFilter === 'All' || meeting.status === statusFilter;
    const matchesType = typeFilter === 'All' || meeting.meetingType === typeFilter;

    return matchesSearch && matchesStatus && matchesType;
  });

  const meetingTypes = [
    'Interview',
    'Technical Assessment',
    'Training',
    'Classroom',
    'Mentorship',
    'Mock Interview',
    'Group Discussion',
  ];

  return (
    <div className="space-y-6">
      <FadeIn className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            {user?.role === 'teacher' ? 'Manage Meetings' : 'My Meetings'}
          </h1>
          <p className="text-slate-500">List of all scheduled, completed, and cancelled sessions.</p>
        </div>
        {user?.role === 'teacher' && (
          <Link href="/meetings/new">
            <Button size="sm">
              <Plus className="mr-2 h-4 w-4" />
              Schedule Session
            </Button>
          </Link>
        )}
      </FadeIn>

      {/* Filter Row */}
      <FadeIn className="grid gap-4 sm:grid-cols-3" delay={0.1}>
        <div className="relative flex items-center">
          <Search className="absolute left-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search meetings..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 w-full"
          />
        </div>
        <Select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          options={[
            { value: 'All', label: 'All Statuses' },
            { value: 'Scheduled', label: 'Scheduled' },
            { value: 'Cancelled', label: 'Cancelled' },
          ]}
        />
        <Select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          options={[
            { value: 'All', label: 'All Types' },
            ...meetingTypes.map((type) => ({ value: type, label: type })),
          ]}
        />
      </FadeIn>

      {/* Meetings List */}
      {loading ? (
        <div className="flex h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      ) : error ? (
        <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center text-red-700">
          <p className="font-semibold">Error Loading Meetings</p>
          <p className="text-sm mt-1">{error}</p>
        </div>
      ) : filteredMeetings.length > 0 ? (
        <StaggerContainer className="space-y-4">
          {filteredMeetings.map((meeting) => (
            <StaggerItem key={meeting._id}>
              <HoverLift>
                <MeetingCard meeting={meeting} role={user?.role || 'candidate'} />
              </HoverLift>
            </StaggerItem>
          ))}
        </StaggerContainer>
      ) : (
        <FadeIn className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center" delay={0.2}>
          <Video className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-4 text-base font-semibold text-slate-900 font-medium">No Meetings Found</h3>
          <p className="mt-2 text-sm text-slate-500">
            {searchTerm || statusFilter !== 'All' || typeFilter !== 'All'
              ? 'Try modifying your search filters.'
              : 'No scheduled meetings found in your account.'}
          </p>
        </FadeIn>
      )}
    </div>
  );
}
