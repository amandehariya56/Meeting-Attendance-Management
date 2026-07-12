'use client';

import { useEffect, useState } from 'react';
import { useAppDispatch, useAppSelector } from '@/store/hooks';
import { fetchMeetings } from '@/store/slices/meetingSlice';
import { downloadReport } from '@/lib/api';
import Card, { CardHeader } from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import Input, { Select } from '@/components/ui/Input';
import { FileDown, FileSpreadsheet, Search, Loader2, Calendar, Clock } from 'lucide-react';
import { formatDate, formatTime } from '@/lib/utils';

export default function ReportsPage() {
  const dispatch = useAppDispatch();
  const { meetings, loading } = useAppSelector((s) => s.meetings);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('All');
  const [downloadingId, setDownloadingId] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchMeetings());
  }, [dispatch]);

  const filteredMeetings = meetings.filter((meeting) => {
    const matchesSearch = meeting.title.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesType = typeFilter === 'All' || meeting.meetingType === typeFilter;
    return matchesSearch && matchesType;
  });

  const handleDownload = async (meetingId: string, format: 'pdf' | 'excel') => {
    try {
      setDownloadingId(`${meetingId}_${format}`);
      await downloadReport(meetingId, format);
    } catch (err: any) {
      alert(err.message || 'Report download failed.');
    } finally {
      setDownloadingId(null);
    }
  };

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
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Attendance Reports</h1>
        <p className="text-slate-500">Download formatted PDF summaries or Excel sheets for your conducted sessions.</p>
      </div>

      {/* Filters */}
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="relative flex items-center">
          <Search className="absolute left-3 h-4 w-4 text-slate-400" />
          <Input
            placeholder="Search meetings by title..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="pl-9 w-full"
          />
        </div>
        <Select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          options={[
            { value: 'All', label: 'All Types' },
            ...meetingTypes.map((type) => ({ value: type, label: type })),
          ]}
        />
      </div>

      {}
      {loading && meetings.length === 0 ? (
        <div className="flex h-[40vh] items-center justify-center">
          <Loader2 className="h-8 w-8 animate-spin text-indigo-600" />
        </div>
      ) : filteredMeetings.length > 0 ? (
        <Card>
          <CardHeader title="Available Reports" subtitle="Click on format badge to initiate download." />
          <div className="p-5 pt-0">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm text-slate-600">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 px-2">Meeting Title</th>
                    <th className="py-3 px-2">Scheduled Date</th>
                    <th className="py-3 px-2">Participants</th>
                    <th className="py-3 px-2">Status</th>
                    <th className="py-3 px-2 text-right">Downloads</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {filteredMeetings.map((meeting) => (
                    <tr key={meeting._id} className="hover:bg-slate-50/50">
                      <td className="py-3 px-2">
                        <p className="font-semibold text-slate-900">{meeting.title}</p>
                        <p className="text-xs text-slate-400">{meeting.meetingType}</p>
                      </td>
                      <td className="py-3 px-2 text-xs">
                        <div className="flex flex-col">
                          <span className="flex items-center gap-1 font-medium">
                            <Calendar className="h-3 w-3 text-indigo-500" />
                            {formatDate(meeting.date)}
                          </span>
                          <span className="flex items-center gap-1 text-slate-400 mt-0.5">
                            <Clock className="h-3 w-3" />
                            {formatTime(meeting.startTime)}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-2 text-xs">
                        {meeting.candidates.length} candidate(s)
                      </td>
                      <td className="py-3 px-2">
                        <Badge status={meeting.status}>{meeting.status}</Badge>
                      </td>
                      <td className="py-3 px-2 text-right">
                        <div className="flex justify-end gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            loading={downloadingId === `${meeting._id}_pdf`}
                            onClick={() => handleDownload(meeting._id, 'pdf')}
                          >
                            <FileDown className="mr-1 h-3.5 w-3.5" />
                            PDF
                          </Button>
                          <Button
                            variant="outline"
                            size="sm"
                            loading={downloadingId === `${meeting._id}_excel`}
                            onClick={() => handleDownload(meeting._id, 'excel')}
                          >
                            <FileSpreadsheet className="mr-1 h-3.5 w-3.5" />
                            Excel
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      ) : (
        <div className="rounded-xl border border-dashed border-slate-200 bg-white p-12 text-center">
          <FileSpreadsheet className="mx-auto h-12 w-12 text-slate-300" />
          <h3 className="mt-4 text-base font-semibold text-slate-900 font-medium">No Reports Available</h3>
          <p className="mt-2 text-sm text-slate-500">
            {searchTerm || typeFilter !== 'All'
              ? 'Try modifying your search query.'
              : 'Create meetings and candidate schedules to start downloading report digests.'}
          </p>
        </div>
      )}
    </div>
  );
}
