'use client';

import { useEffect, useState } from 'react';
import { dashboardApi, attendanceApi } from '@/lib/api';
import type { CandidateDashboardData, Meeting, Attendance } from '@/lib/types';
import Card, { CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import { useAppSelector } from '@/store/hooks';
import {
  Video,
  CheckCircle,
  Percent,
  XCircle,
  Loader2,
  Calendar,
  Clock,
  User,
  LogIn,
  LogOut,
  ExternalLink,
} from 'lucide-react';
import { formatDate, formatTime, statusColor } from '@/lib/utils';
import { FadeIn, HoverLift, StaggerContainer, StaggerItem } from '@/components/ui/MotionContainer';

export default function CandidateDashboard() {
  const { user } = useAppSelector((state) => state.auth);
  const [data, setData] = useState<CandidateDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const fetchCandidateData = async () => {
    try {
      setLoading(true);
      const res = await dashboardApi.candidate();
      setData(res.data);
    } catch (err: any) {
      setError(err.message || 'Failed to load dashboard statistics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchCandidateData();
  }, []);

  const handleSimulateAttendance = async (meetingId: string, action: 'join' | 'leave') => {
    if (!user) return;
    try {
      setActionLoading(`${meetingId}_${action}`);
      const payload: { meetingId: string; candidateId: string; joinTime?: string; leaveTime?: string } = {
        meetingId,
        candidateId: user._id,
      };

      if (action === 'join') {
        payload.joinTime = new Date().toISOString();
      } else {
        const activeLog = data?.attendanceHistory.find((h) => {
          const mId = typeof h.meeting === 'string' ? h.meeting : h.meeting._id;
          return mId === meetingId;
        });
        payload.joinTime = activeLog?.joinTime;
        payload.leaveTime = new Date().toISOString();
      }

      await attendanceApi.log(payload);
      const res = await dashboardApi.candidate();
      setData(res.data);
    } catch (err: any) {
      alert(err.message || 'Failed to simulate attendance.');
    } finally {
      setActionLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
        <p className="text-sm font-medium text-slate-500">Loading your profile statistics...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-center">
        <XCircle className="mx-auto h-12 w-12 text-red-500" />
        <h3 className="mt-4 text-lg font-semibold text-slate-900">Dashboard Error</h3>
        <p className="mt-2 text-sm text-red-600">{error}</p>
        <Button onClick={fetchCandidateData} className="mt-4" variant="outline">
          Try Again
        </Button>
      </div>
    );
  }

  const stats = data?.stats || {
    totalMeetings: 0,
    attendedMeetings: 0,
    attendanceRate: 0,
  };

  return (
    <div className="space-y-8">
      {}
      <div>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Welcome, {user?.name}</h1>
        <p className="text-slate-500">View your scheduled meetings and review your attendance scorecard.</p>
      </div>

      {/* Metrics Row */}
      <StaggerContainer className="grid gap-4 sm:grid-cols-3">
        {[
          {
            title: 'Assigned Sessions',
            value: stats.totalMeetings,
            icon: Calendar,
            color: 'text-indigo-600',
            bg: 'bg-indigo-50',
          },
          {
            title: 'Sessions Attended',
            value: stats.attendedMeetings,
            icon: CheckCircle,
            color: 'text-emerald-600',
            bg: 'bg-emerald-50',
          },
          {
            title: 'Attendance Rate',
            value: `${stats.attendanceRate}%`,
            icon: Percent,
            color: 'text-cyan-600',
            bg: 'bg-cyan-50',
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

      {/* Lists */}
      <div className="grid gap-8 lg:grid-cols-3">
        <FadeIn className="lg:col-span-2 space-y-6" delay={0.2}>
          <Card>
            <CardHeader
              title="Your Scheduled Meetings"
              subtitle="Meetings assigned to you. Click to join or simulate attendance actions."
            />
            <div className="space-y-4 p-5 pt-0">
              {data?.upcomingMeetings && data.upcomingMeetings.length > 0 ? (
                <StaggerContainer className="space-y-4">
                  {data.upcomingMeetings.map((meeting) => {
                    const mId = meeting._id;
                    const log = data.attendanceHistory.find((h) => {
                      const id = typeof h.meeting === 'string' ? h.meeting : h.meeting._id;
                      return id === mId;
                    });

                    return (
                      <StaggerItem key={mId}>
                        <HoverLift>
                          <div className="rounded-xl border border-slate-100 bg-white p-5 shadow-sm hover:shadow transition-shadow flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                            <div className="space-y-2 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-semibold text-slate-900">{meeting.title}</h3>
                                <Badge>{meeting.meetingType}</Badge>
                                {log && (
                                  <Badge className={statusColor(log.status)}>
                                    Logged: {log.status}
                                  </Badge>
                                )}
                              </div>
                              {meeting.description && (
                                <p className="text-sm text-slate-600 line-clamp-2">{meeting.description}</p>
                              )}
                              <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                                <span className="flex items-center gap-1">
                                  <Calendar className="h-3.5 w-3.5" />
                                  {formatDate(meeting.date)}
                                </span>
                                <span className="flex items-center gap-1">
                                  <Clock className="h-3.5 w-3.5" />
                                  {formatTime(meeting.startTime)} - {formatTime(meeting.endTime)}
                                </span>
                                <span className="flex items-center gap-1">
                                  <User className="h-3.5 w-3.5" />
                                  Organizer: {typeof meeting.organizer === 'object' ? meeting.organizer.name : 'Teacher'}
                                </span>
                              </div>
                            </div>

                            <div className="flex flex-wrap items-center gap-2">
                              {meeting.googleMeetLink && (
                                <a href={meeting.googleMeetLink} target="_blank" rel="noopener noreferrer">
                                  <Button size="sm" variant="outline" className="flex items-center gap-1">
                                    <Video className="h-3.5 w-3.5" />
                                    Meet Link
                                    <ExternalLink className="h-2.5 w-2.5" />
                                  </Button>
                                </a>
                              )}

                              {/* Simulation Join Action */}
                              {!log?.joinTime ? (
                                <Button
                                  size="sm"
                                  loading={actionLoading === `${mId}_join`}
                                  onClick={() => handleSimulateAttendance(mId, 'join')}
                                >
                                  <LogIn className="mr-1.5 h-3.5 w-3.5" />
                                  Simulate Join
                                </Button>
                              ) : !log?.leaveTime ? (
                                <Button
                                  size="sm"
                                  variant="secondary"
                                  loading={actionLoading === `${mId}_leave`}
                                  onClick={() => handleSimulateAttendance(mId, 'leave')}
                                >
                                  <LogOut className="mr-1.5 h-3.5 w-3.5" />
                                  Simulate Leave
                                </Button>
                              ) : (
                                <Badge className="bg-slate-100 text-slate-700">Completed</Badge>
                              )}
                            </div>
                          </div>
                        </HoverLift>
                      </StaggerItem>
                    );
                  })}
                </StaggerContainer>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500">
                  <p>You have no scheduled meetings assigned.</p>
                </div>
              )}
            </div>
          </Card>
        </FadeIn>
        <FadeIn className="space-y-6" delay={0.3}>
          <Card>
            <CardHeader
              title="Attendance History"
              subtitle="All past sessions you were invited to"
            />
            <div className="space-y-4 p-5 pt-0">
              {data?.attendanceHistory && data.attendanceHistory.length > 0 ? (
                <StaggerContainer className="space-y-4">
                  {data.attendanceHistory.map((log) => {
                    const meetingObj = typeof log.meeting === 'object' ? log.meeting : null;
                    return (
                      <StaggerItem key={log._id}>
                        <HoverLift>
                          <div className="flex items-center justify-between rounded-xl border border-slate-50 p-4">
                            <div className="min-w-0 flex-1">
                              <h4 className="font-medium text-slate-900 truncate">
                                {meetingObj ? meetingObj.title : 'Session'}
                              </h4>
                              <div className="flex items-center gap-1.5 text-xs text-slate-500 mt-1">
                                <span>{meetingObj ? formatDate(meetingObj.date) : ''}</span>
                                <span>•</span>
                                <span>Duration: {log.duration}m</span>
                              </div>
                            </div>
                            <Badge className={statusColor(log.status)}>
                              {log.status}
                            </Badge>
                          </div>
                        </HoverLift>
                      </StaggerItem>
                    );
                  })}
                </StaggerContainer>
              ) : (
                <div className="py-12 text-center text-sm text-slate-500">
                  <p>No history records found.</p>
                </div>
              )}
            </div>
          </Card>
        </FadeIn>
      </div>
    </div>
  );
}
