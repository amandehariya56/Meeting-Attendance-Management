import { format, parseISO, isToday, isPast, startOfDay } from 'date-fns';
import type { AttendanceStatus, Meeting } from './types';

export function cn(...classes: (string | false | undefined | null)[]) {
  return classes.filter(Boolean).join(' ');
}

export function formatDate(dateStr: string) {
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy');
  } catch {
    return dateStr;
  }
}

export function formatTime(time: string) {
  const [h, m] = time.split(':').map(Number);
  const period = h >= 12 ? 'PM' : 'AM';
  const hour = h % 12 || 12;
  return `${hour}:${String(m).padStart(2, '0')} ${period}`;
}

export function formatDateTime(dateStr?: string) {
  if (!dateStr) return '-';
  try {
    return format(parseISO(dateStr), 'dd MMM yyyy, hh:mm a');
  } catch {
    return dateStr;
  }
}

export function getMeetingDateKey(meeting: Meeting) {
  return format(parseISO(meeting.date), 'yyyy-MM-dd');
}

export function isMeetingUpcoming(meeting: Meeting) {
  if (meeting.status === 'Cancelled') return false;
  const meetingDate = startOfDay(parseISO(meeting.date));
  const today = startOfDay(new Date());
  return meetingDate >= today;
}

export function isMeetingToday(meeting: Meeting) {
  if (meeting.status === 'Cancelled') return false;
  return isToday(parseISO(meeting.date));
}

export function isMeetingPast(meeting: Meeting) {
  if (meeting.status === 'Cancelled') return false;
  return isPast(startOfDay(parseISO(meeting.date))) && !isToday(parseISO(meeting.date));
}

export function statusColor(status: AttendanceStatus | string) {
  switch (status) {
    case 'Present':
    case 'Scheduled':
      return 'bg-emerald-100 text-emerald-800';
    case 'Late':
      return 'bg-amber-100 text-amber-800';
    case 'Left Early':
      return 'bg-blue-100 text-blue-800';
    case 'Absent':
    case 'Cancelled':
      return 'bg-red-100 text-red-800';
    default:
      return 'bg-slate-100 text-slate-800';
  }
}

export function getUserId(user: { _id: string } | string) {
  return typeof user === 'string' ? user : user._id;
}

export function getUserName(user: { name: string } | string) {
  return typeof user === 'string' ? 'Unknown' : user.name;
}
