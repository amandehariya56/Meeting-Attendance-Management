'use client';

import Link from 'next/link';
import { Calendar, Clock, Users, Video, ExternalLink, Trash } from 'lucide-react';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Button from '@/components/ui/Button';
import type { Meeting } from '@/lib/types';
import { formatDate, formatTime, getUserName } from '@/lib/utils';
import { useAppDispatch } from '@/store/hooks';
import { cancelMeeting } from '@/store/slices/meetingSlice';
import { useState } from 'react';

interface MeetingCardProps {
  meeting: Meeting;
  role: 'teacher' | 'candidate';
  showActions?: boolean;
}

export default function MeetingCard({ meeting, role, showActions = true }: MeetingCardProps) {
  const dispatch = useAppDispatch();
  const [deleting, setDeleting] = useState(false);
  const candidates = meeting.candidates as { name: string }[];
  const organizer = meeting.organizer as { name: string };

  const handleDelete = async () => {
    if (window.confirm('Are you sure you want to cancel this meeting?')) {
      setDeleting(true);
      try {
        await dispatch(cancelMeeting(meeting._id)).unwrap();
      } catch (err: any) {
        alert(err || 'Failed to cancel meeting.');
      } finally {
        setDeleting(false);
      }
    }
  };

  return (
    <Card className="hover:shadow-md transition-shadow">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="font-semibold text-slate-900">{meeting.title}</h3>
            <Badge status={meeting.status}>{meeting.status}</Badge>
            <Badge>{meeting.meetingType}</Badge>
          </div>
          {meeting.description && (
            <p className="text-sm text-slate-600 line-clamp-2">{meeting.description}</p>
          )}
          <div className="flex flex-wrap gap-4 text-sm text-slate-500">
            <span className="flex items-center gap-1">
              <Calendar className="h-4 w-4" />
              {formatDate(meeting.date)}
            </span>
            <span className="flex items-center gap-1">
              <Clock className="h-4 w-4" />
              {formatTime(meeting.startTime)} - {formatTime(meeting.endTime)}
            </span>
            {role === 'teacher' ? (
              <span className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                {candidates?.length || 0} candidate(s)
              </span>
            ) : (
              <span className="flex items-center gap-1">
                <Users className="h-4 w-4" />
                {getUserName(organizer)}
              </span>
            )}
          </div>
        </div>
        {showActions && meeting.status === 'Scheduled' && (
          <div className="flex flex-wrap gap-2">
            {meeting.googleMeetLink && (
              <a href={meeting.googleMeetLink} target="_blank" rel="noopener noreferrer">
                <Button size="sm" variant="secondary">
                  <Video className="h-4 w-4" />
                  Join Meet
                  <ExternalLink className="h-3 w-3" />
                </Button>
              </a>
            )}
            <Link href={`/meetings/${meeting._id}`}>
              <Button size="sm" variant="outline">
                View Details
              </Button>
            </Link>
            {role === 'teacher' && (
              <Button
                size="sm"
                variant="outline"
                className="border-red-500/20 text-red-500 hover:bg-red-500/10 hover:text-red-400"
                loading={deleting}
                onClick={handleDelete}
              >
                <Trash className="h-4 w-4 mr-1" />
                Cancel
              </Button>
            )}
          </div>
        )}
      </div>
    </Card>
  );
}
