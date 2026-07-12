'use client';

import { useEffect, useState } from 'react';
import { dashboardApi, downloadReport } from '@/lib/api';
import type { TeacherDashboardData, Meeting } from '@/lib/types';
import Card, { CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import AnalyticsChart from '@/components/dashboard/AnalyticsChart';
import MeetingCard from '@/components/meetings/MeetingCard';
import {
  Video,
  Calendar,
  Users,
  CheckCircle2,
  XCircle,
  FileBarChart,
  Plus,
  Loader2,
  CalendarIcon,
  Clock,
  ArrowRight,
} from 'lucide-react';
import Link from 'next/link';
import { formatDate, formatTime } from '@/lib/utils';
import { FadeIn, HoverLift, StaggerContainer, StaggerItem } from '@/components/ui/MotionContainer';

export default function TeacherDashboard() {
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchDashboardData = async () => {
    try {
      setLoading(true);
      const res = await dashboardApi.teacher();
      setData(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
        <p className="text-sm font-medium text-slate-500">Loading dashboard data...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <XCircle className="mx-auto h-12 w-12 text-red-500" />
        <h3 className="mt-4 text-lg font-semibold text-slate-900">Dashboard Error</h3>
        <p className="mt-2 text-sm text-red-600">{error}</p>
        <Button onClick={fetchDashboardData} className="mt-4" variant="outline">
          Try Again
        </Button>
      </div>
    );
  }

  const stats = data?.stats || {
    totalMeetings: 0,
    upcomingMeetings: 0,
    completedMeetings: 0,
    cancelledMeetings: 0,
    attendancePercentage: 0,
  };

  return (
    <div className="space-y-8">
      {}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">Teacher Dashboard</h1>
          <p className="text-slate-500">Manage your sessions, candidates, and check analytics.</p>
        </div>
        <div className="flex flex-wrap gap-3">
          <Link href="/meetings/new">
            <Button className="shadow-sm">
              <Plus className="mr-2 h-4 w-4" />
              Schedule Session
            </Button>
          </Link>
        </div>
      </div>

      {}
      <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {[
          {
            title: 'Total Meetings',
            value: stats.totalMeetings,
            icon: Video,
            color: 'text-indigo-600',
            bg: 'bg-indigo-50',
          },
          {
            title: 'Upcoming',
            value: stats.upcomingMeetings,
            icon: Calendar,
            color: 'text-cyan-600',
            bg: 'bg-cyan-50',
          },
          {
            title: 'Completed',
            value: stats.completedMeetings,
            icon: CheckCircle2,
            color: 'text-emerald-600',
            bg: 'bg-emerald-50',
          },
          {
            title: 'Cancelled',
            value: stats.cancelledMeetings,
            icon: XCircle,
            color: 'text-rose-600',
            bg: 'bg-rose-50',
          },
          {
            title: 'Avg Attendance',
            value: `${stats.attendancePercentage}%`,
            icon: Users,
            color: 'text-amber-600',
            bg: 'bg-amber-50',
          },
        ].map((stat) => {
          const Icon = stat.icon;
          return (
            <StaggerItem key={stat.title}>
              <HoverLift>
                <Card className="p-5 h-full">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-medium text-slate-500">{stat.title}</span>
                    <div className={`${stat.bg} ${stat.color} rounded-lg p-2`}>
                      <Icon className="h-5 w-5" />
                    </div>
                  </div>
                  <div className="mt-3">
                    <span className="text-2xl font-bold text-slate-900">{stat.value}</span>
                  </div>
                </Card>
              </HoverLift>
            </StaggerItem>
          );
        })}
      </StaggerContainer>

      {}
      <div className="grid gap-8 lg:grid-cols-3">
        {}
        <FadeIn className="lg:col-span-2 space-y-8" delay={0.2}>
          <AnalyticsChart data={data?.attendanceAnalytics || []} />

          {/* Today's Meetings */}
          <Card>
            <CardHeader
              title="Today's Scheduled Meetings"
              subtitle="Meetings happening today"
            />
            <div className="space-y-4 p-5 pt-0">
              {data?.todayMeetings && data.todayMeetings.length > 0 ? (
                data.todayMeetings.map((meeting) => (
                  <MeetingCard key={meeting._id} meeting={meeting} role="teacher" />
                ))
              ) : (
                <div className="py-8 text-center text-sm text-slate-500">
                  <CalendarIcon className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2">No meetings scheduled for today.</p>
                </div>
              )}
            </div>
          </Card>
        </FadeIn>

        {/* Right Column - Upcoming widgets */}
        <FadeIn className="space-y-8" delay={0.3}>
          <Card className="h-full">
            <CardHeader
              title="Next Upcoming Sessions"
              subtitle="Your next 5 scheduled meetings"
            />
            <div className="space-y-4 p-5 pt-0">
              {data?.upcomingMeetingsWidget && data.upcomingMeetingsWidget.length > 0 ? (
                <StaggerContainer className="space-y-4">
                  {data.upcomingMeetingsWidget.map((meeting) => (
                    <StaggerItem key={meeting._id}>
                      <HoverLift>
                        <div className="flex flex-col gap-2 rounded-xl border border-slate-100 bg-white p-4 shadow-sm transition-shadow hover:shadow">
                          <div className="flex items-start justify-between gap-2">
                            <h4 className="font-semibold text-slate-900 truncate">{meeting.title}</h4>
                            <Badge>{meeting.meetingType}</Badge>
                          </div>
                          <div className="flex flex-col gap-1 text-xs text-slate-500">
                            <div className="flex items-center gap-1.5">
                              <CalendarIcon className="h-3.5 w-3.5" />
                              {formatDate(meeting.date)}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Clock className="h-3.5 w-3.5" />
                              {formatTime(meeting.startTime)} - {formatTime(meeting.endTime)}
                            </div>
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-2 border-t border-slate-50 pt-3">
                            <span className="text-xs text-slate-400">
                              {meeting.candidates.length} Candidate(s)
                            </span>
                            <Link href={`/meetings/${meeting._id}`} className="inline-flex items-center text-xs font-semibold text-indigo-600 hover:text-indigo-800">
                              Details <ArrowRight className="ml-1 h-3.5 w-3.5" />
                            </Link>
                          </div>
                        </div>
                      </HoverLift>
                    </StaggerItem>
                  ))}
                </StaggerContainer>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500">
                  <p>No upcoming meetings found.</p>
                </div>
              )}
            </div>
          </Card>
        </FadeIn>
      </div>
    </div>
  );
}
