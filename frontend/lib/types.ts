export type UserRole = 'teacher' | 'candidate';

export type MeetingType =
  | 'Interview'
  | 'Technical Assessment'
  | 'Training'
  | 'Classroom'
  | 'Mentorship'
  | 'Mock Interview'
  | 'Group Discussion';

export type MeetingStatus = 'Scheduled' | 'Cancelled';
export type Recurrence = 'none' | 'daily' | 'weekly' | 'monthly';
export type AttendanceStatus = 'Present' | 'Late' | 'Left Early' | 'Absent';

export interface User {
  _id: string;
  name: string;
  email: string;
  avatar?: string;
  role: UserRole;
  lastLogin?: string;
  createdAt?: string;
}

export interface Meeting {
  _id: string;
  title: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  meetingType: MeetingType;
  calendarEventId?: string;
  googleMeetLink?: string;
  organizer: User | string;
  candidates: User[] | string[];
  notes?: string;
  recurrence: Recurrence;
  status: MeetingStatus;
  createdAt?: string;
  updatedAt?: string;
}

export interface Attendance {
  _id: string;
  meeting: Meeting | string;
  candidate: User | string;
  joinTime?: string;
  leaveTime?: string;
  duration: number;
  status: AttendanceStatus;
  createdAt?: string;
}

export interface TeacherDashboardData {
  stats: {
    totalMeetings: number;
    upcomingMeetings: number;
    completedMeetings: number;
    cancelledMeetings: number;
    attendancePercentage: number;
  };
  todayMeetings: Meeting[];
  upcomingMeetingsWidget: Meeting[];
  attendanceAnalytics: { type: string; count: number; rate: number }[];
}

export interface CandidateDashboardData {
  upcomingMeetings: Meeting[];
  attendanceHistory: Attendance[];
  stats: {
    totalMeetings: number;
    attendedMeetings: number;
    attendanceRate: number;
  };
}

export interface CreateMeetingPayload {
  title: string;
  description?: string;
  date: string;
  startTime: string;
  endTime: string;
  meetingType: MeetingType;
  candidates: string[];
  notes?: string;
  recurrence?: Recurrence;
}

export interface ApiResponse<T> {
  success: boolean;
  message?: string;
  count?: number;
  token?: string;
  data: T;
}

export const MEETING_TYPES: MeetingType[] = [
  'Interview',
  'Technical Assessment',
  'Training',
  'Classroom',
  'Mentorship',
  'Mock Interview',
  'Group Discussion',
];

export const RECURRENCE_OPTIONS: { value: Recurrence; label: string }[] = [
  { value: 'none', label: 'One-time' },
  { value: 'daily', label: 'Daily' },
  { value: 'weekly', label: 'Weekly' },
  { value: 'monthly', label: 'Monthly' },
];
