'use client';

import { useEffect, useState } from 'react';
import { dashboardApi } from '@/lib/api';
import type { Attendance } from '@/lib/types';
import Card, { CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import { ClipboardList, Loader2, Calendar, Clock, User } from 'lucide-react';
import { formatDate, formatTime, statusColor } from '@/lib/utils';

export default function CandidateAttendancePage() {
  const [history, setHistory] = useState<Attendance[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    dashboardApi
      .candidate()
      .then((res) => setHistory(res.data.attendanceHistory || []))
      .catch(() => setHistory([]))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Your Attendance Records</h1>
        <p className="text-slate-500">Review your past attendance logs, durations, and statuses.</p>
      </div>

      {loading ? (
        <div className="flex h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      ) : history.length > 0 ? (
        <Card>
          <CardHeader title="Attendance Logs" subtitle="List of all completed sessions and your attendance records." />
          <div className="p-5 pt-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-2">Session Title</th>
                    <th className="py-3 px-2">Date</th>
                    <th className="py-3 px-2">Timings</th>
                    <th className="py-3 px-2">Duration</th>
                    <th className="py-3 px-2 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {history.map((log) => {
                    const meetingObj = typeof log.meeting === 'object' ? log.meeting : null;
                    return (
                      <tr key={log._id} className="hover:bg-slate-50/50">
                        <td className="py-3 px-2 font-medium text-slate-900">
                          {meetingObj ? meetingObj.title : 'Session'}
                        </td>
                        <td className="py-3 px-2 text-xs">
                          {meetingObj ? formatDate(meetingObj.date) : '-'}
                        </td>
                        <td className="py-3 px-2 text-xs">
                          {meetingObj ? `${formatTime(meetingObj.startTime)} - ${formatTime(meetingObj.endTime)}` : '-'}
                        </td>
                        <td className="py-3 px-2 text-xs font-medium">
                          {log.duration || 0} mins
                        </td>
                        <td className="py-3 px-2 text-right">
                          <Badge className={statusColor(log.status)}>{log.status}</Badge>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <ClipboardList className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-4 text-base font-semibold text-slate-900 font-medium">No Logs Yet</h3>
          <p className="mt-2 text-sm text-slate-500">You haven't attended any scheduled sessions yet.</p>
        </div>
      )}
    </div>
  );
}
