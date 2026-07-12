'use client';

import { useEffect, useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchMeetingById, cancelMeeting, clearCurrentMeeting } from '@/store/slices/meetingSlice';
import { fetchAttendanceLogs, logAttendance } from '@/store/slices/attendanceSlice';
import { downloadReport } from '@/lib/api';
import Card, { CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import {
  Calendar,
  Clock,
  Video,
  FileDown,
  Trash2,
  ChevronLeft,
  Loader2,
  Users,
  Edit2,
  X,
  ExternalLink,
} from 'lucide-react';
import Link from 'next/link';
import { formatDate, formatTime, statusColor } from '@/lib/utils';

export default function MeetingDetails() {
  const { id } = useParams() as { id: string };
  const router = useRouter();
  const dispatch = useAppDispatch();

  const { user } = useAppSelector((s) => s.auth);
  const { currentMeeting, loading: meetingLoading } = useAppSelector((s) => s.meetings);
  const { logs, loading: attendanceLoading } = useAppSelector((s) => s.attendance);

  const [overrideModal, setOverrideModal] = useState<{
    open: boolean;
    candidateId: string;
    candidateName: string;
    joinTime: string;
    leaveTime: string;
  }>({
    open: false,
    candidateId: '',
    candidateName: '',
    joinTime: '',
    leaveTime: '',
  });

  const [actionLoading, setActionLoading] = useState(false);

  useEffect(() => {
    if (id) {
      dispatch(fetchMeetingById(id));
      dispatch(fetchAttendanceLogs(id));
    }
    return () => {
      dispatch(clearCurrentMeeting());
    };
  }, [id, dispatch]);

  const handleCancelMeeting = async () => {
    if (!window.confirm('Are you sure you want to cancel this meeting?')) return;
    try {
      setActionLoading(true);
      await dispatch(cancelMeeting(id)).unwrap();
      dispatch(fetchMeetingById(id));
    } catch (err: any) {
      alert(err.message || 'Failed to cancel meeting.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDownloadReport = async (format: 'pdf' | 'excel') => {
    try {
      setActionLoading(true);
      await downloadReport(id, format);
    } catch (err: any) {
      alert(err.message || 'Failed to download report.');
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenOverride = (candidateId: string, name: string, joinTime?: string, leaveTime?: string) => {
    setOverrideModal({
      open: true,
      candidateId,
      candidateName: name,
      joinTime: joinTime ? new Date(joinTime).toISOString().slice(0, 16) : '',
      leaveTime: leaveTime ? new Date(leaveTime).toISOString().slice(0, 16) : '',
    });
  };

  const handleSaveOverride = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setActionLoading(true);
      await dispatch(
        logAttendance({
          meetingId: id,
          candidateId: overrideModal.candidateId,
          joinTime: overrideModal.joinTime ? new Date(overrideModal.joinTime).toISOString() : undefined,
          leaveTime: overrideModal.leaveTime ? new Date(overrideModal.leaveTime).toISOString() : undefined,
        })
      ).unwrap();
      setOverrideModal({ open: false, candidateId: '', candidateName: '', joinTime: '', leaveTime: '' });
      dispatch(fetchAttendanceLogs(id));
    } catch (err: any) {
      alert(err.message || 'Failed to override attendance.');
    } finally {
      setActionLoading(false);
    }
  };

  if (meetingLoading) {
    return (
      <div className="flex h-[70vh] flex-col items-center justify-center gap-3">
        <Loader2 className="h-10 w-10 animate-spin text-indigo-600" />
        <p className="text-sm font-medium text-slate-500">Loading meeting details...</p>
      </div>
    );
  }

  if (!currentMeeting) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-12 text-center">
        <h3 className="text-lg font-semibold text-slate-900 font-medium">Meeting Not Found</h3>
        <p className="mt-2 text-sm text-slate-500">This session has been deleted or does not exist.</p>
        <Link href="/dashboard">
          <Button className="mt-4">Back to Dashboard</Button>
        </Link>
      </div>
    );
  }

  const isTeacher = user?.role === 'teacher';

  return (
    <div className="space-y-8">
      {/* Header Back Link */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <Link href="/dashboard" className="text-slate-500 hover:text-slate-800 transition-colors">
            <ChevronLeft className="h-6 w-6" />
          </Link>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              {currentMeeting.title}
            </h1>
            <p className="text-sm text-slate-500">Session details and participant status logs.</p>
          </div>
        </div>

        {/* Action triggers */}
        <div className="flex flex-wrap gap-2">
          {isTeacher && currentMeeting.status === 'Scheduled' && (
            <Button variant="danger" size="sm" onClick={handleCancelMeeting} disabled={actionLoading}>
              <Trash2 className="mr-1.5 h-4 w-4" />
              Cancel Session
            </Button>
          )}
          {isTeacher && (
            <>
              <Button variant="outline" size="sm" onClick={() => handleDownloadReport('pdf')} disabled={actionLoading}>
                <FileDown className="mr-1.5 h-4 w-4" />
                PDF Report
              </Button>
              <Button variant="outline" size="sm" onClick={() => handleDownloadReport('excel')} disabled={actionLoading}>
                <FileDown className="mr-1.5 h-4 w-4" />
                Excel Report
              </Button>
            </>
          )}
        </div>
      </div>

      {}
      <div className="grid gap-8 lg:grid-cols-3">
        {}
        <div className="space-y-6">
          <Card>
            <CardHeader title="Meeting Details" />
            <div className="space-y-4 p-5 pt-0 text-sm text-slate-600">
              <div className="flex items-center gap-2">
                <Badge status={currentMeeting.status}>{currentMeeting.status}</Badge>
                <Badge>{currentMeeting.meetingType}</Badge>
              </div>

              {currentMeeting.description && (
                <div>
                  <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-1">
                    Description
                  </h4>
                  <p>{currentMeeting.description}</p>
                </div>
              )}

              <div className="space-y-2 border-t border-slate-100 pt-3">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-indigo-500" />
                  <span>{formatDate(currentMeeting.date)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock className="h-4 w-4 text-indigo-500" />
                  <span>
                    {formatTime(currentMeeting.startTime)} - {formatTime(currentMeeting.endTime)}
                  </span>
                </div>
              </div>

              {currentMeeting.googleMeetLink && currentMeeting.status === 'Scheduled' && (
                <div className="border-t border-slate-100 pt-3 space-y-2">
                  <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider">
                    Google Meet
                  </h4>
                  <a
                    href={currentMeeting.googleMeetLink}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-indigo-50 px-3 py-2 text-indigo-700 hover:bg-indigo-100 transition-colors font-medium text-xs"
                  >
                    <Video className="h-4 w-4" />
                    Join Google Meet
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                </div>
              )}

              {currentMeeting.notes && (
                <div className="border-t border-slate-100 pt-3">
                  <h4 className="font-semibold text-slate-900 text-xs uppercase tracking-wider mb-1">
                    Notes
                  </h4>
                  <p className="bg-slate-50 rounded-lg p-3 text-xs italic">{currentMeeting.notes}</p>
                </div>
              )}
            </div>
          </Card>
        </div>

        {/* Attendance Log List */}
        <div className="lg:col-span-2 space-y-6">
          <Card>
            <CardHeader
              title={`Attendance Logs (${logs.length})`}
              subtitle="Timestamps of candidates who joined or left this session."
            />
            <div className="p-5 pt-0">
              {attendanceLoading ? (
                <div className="flex justify-center py-8">
                  <Loader2 className="h-6 w-6 animate-spin text-indigo-600" />
                </div>
              ) : logs.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-slate-600">
                    <thead>
                      <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                        <th className="py-3 px-2">Candidate</th>
                        <th className="py-3 px-2">Join Time</th>
                        <th className="py-3 px-2">Leave Time</th>
                        <th className="py-3 px-2">Duration</th>
                        <th className="py-3 px-2">Status</th>
                        {isTeacher && <th className="py-3 px-2 text-right">Actions</th>}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50">
                      {logs.map((log) => {
                        const cand = typeof log.candidate === 'object' ? log.candidate : { name: 'Unknown', email: '' };
                        return (
                          <tr key={log._id} className="hover:bg-slate-50/50">
                            <td className="py-3 px-2">
                              <p className="font-medium text-slate-900">{cand.name}</p>
                              <p className="text-xs text-slate-400">{cand.email}</p>
                            </td>
                            <td className="py-3 px-2 text-xs">
                              {log.joinTime ? new Date(log.joinTime).toLocaleTimeString() : '-'}
                            </td>
                            <td className="py-3 px-2 text-xs">
                              {log.leaveTime ? new Date(log.leaveTime).toLocaleTimeString() : '-'}
                            </td>
                            <td className="py-3 px-2 text-xs">{log.duration || 0}m</td>
                            <td className="py-3 px-2">
                              <Badge className={statusColor(log.status)}>{log.status}</Badge>
                            </td>
                            {isTeacher && (
                              <td className="py-3 px-2 text-right">
                                <Button
                                  variant="outline"
                                  size="sm"
                                  className="h-8 px-2"
                                  onClick={() =>
                                    handleOpenOverride(
                                      typeof log.candidate === 'object' ? log.candidate._id : (log.candidate as string),
                                      cand.name,
                                      log.joinTime,
                                      log.leaveTime
                                    )
                                  }
                                >
                                  <Edit2 className="h-3.5 w-3.5" />
                                </Button>
                              </td>
                            )}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="py-8 text-center text-sm text-slate-500">
                  <Users className="mx-auto h-8 w-8 text-slate-300" />
                  <p className="mt-2">No attendance logs found for this meeting.</p>
                </div>
              )}
            </div>
          </Card>
        </div>
      </div>

      {}
      {overrideModal.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl relative animate-in fade-in zoom-in duration-200">
            <button
              onClick={() => setOverrideModal({ ...overrideModal, open: false })}
              className="absolute right-4 top-4 rounded-full p-1 hover:bg-slate-100 text-slate-400 hover:text-slate-600 transition-colors"
            >
              <X className="h-5 w-5" />
            </button>
            <h3 className="text-lg font-bold text-slate-900">Manual Override</h3>
            <p className="text-sm text-slate-500 mb-6">
              Update timestamps for <strong>{overrideModal.candidateName}</strong>
            </p>

            <form onSubmit={handleSaveOverride} className="space-y-4">
              <Input
                label="Join Time"
                type="datetime-local"
                value={overrideModal.joinTime}
                onChange={(e) => setOverrideModal({ ...overrideModal, joinTime: e.target.value })}
              />
              <Input
                label="Leave Time"
                type="datetime-local"
                value={overrideModal.leaveTime}
                onChange={(e) => setOverrideModal({ ...overrideModal, leaveTime: e.target.value })}
              />
              <div className="flex justify-end gap-2 pt-4">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setOverrideModal({ ...overrideModal, open: false })}
                >
                  Cancel
                </Button>
                <Button type="submit" loading={actionLoading}>
                  Save Changes
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
