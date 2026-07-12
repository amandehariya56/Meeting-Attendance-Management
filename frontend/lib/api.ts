import type {
  ApiResponse,
  Attendance,
  CandidateDashboardData,
  CreateMeetingPayload,
  Meeting,
  TeacherDashboardData,
  User,
} from './types';

const API_BASE = process.env.NEXT_PUBLIC_API_BASE || 'http://localhost:5000/api';
export const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

export class ApiError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('ams_token');
}

export function setToken(token: string) {
  localStorage.setItem('ams_token', token);
}

export function clearToken() {
  localStorage.removeItem('ams_token');
}

async function request<T>(endpoint: string, options: RequestInit = {}): Promise<T> {
  const token = getToken();
  const headers: HeadersInit = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const res = await fetch(`${API_BASE}${endpoint}`, { ...options, headers });
  const data = await res.json().catch(() => ({ success: false, message: 'Invalid response' }));

  if (!res.ok) {
    throw new ApiError(data.message || 'Request failed', res.status);
  }

  return data as T;
}

export const authApi = {
  getMe: () => request<ApiResponse<{ user: User }>>('/auth/me'),
  mockLogin: (body: { email: string; name: string; role: 'teacher' | 'candidate' }) =>
    request<ApiResponse<{ user: User }> & { token: string }>('/auth/mock-login', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  googleLoginUrl: () => `${API_BASE}/auth/google`,
};

export const usersApi = {
  getCandidates: () =>
    request<ApiResponse<{ candidates: User[] }>>('/users/candidates'),
};

export const meetingsApi = {
  getAll: () => request<ApiResponse<{ meetings: Meeting[] }>>('/meetings'),
  getById: (id: string) => request<ApiResponse<{ meeting: Meeting }>>(`/meetings/${id}`),
  create: (payload: CreateMeetingPayload) =>
    request<ApiResponse<{ meeting: Meeting }>>('/meetings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  update: (id: string, payload: Partial<CreateMeetingPayload>) =>
    request<ApiResponse<{ meeting: Meeting }>>(`/meetings/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    }),
  cancel: (id: string) =>
    request<{ success: boolean; message: string }>(`/meetings/${id}`, { method: 'DELETE' }),
};

export const attendanceApi = {
  log: (body: { meetingId: string; candidateId: string; joinTime?: string; leaveTime?: string }) =>
    request<ApiResponse<{ attendance: Attendance }>>('/attendance/log', {
      method: 'POST',
      body: JSON.stringify(body),
    }),
  getLogs: (meetingId?: string) => {
    const query = meetingId ? `?meetingId=${meetingId}` : '';
    return request<ApiResponse<{ logs: Attendance[] }>>(`/attendance/logs${query}`);
  },
};

export const dashboardApi = {
  teacher: () => request<ApiResponse<TeacherDashboardData>>('/dashboards/teacher'),
  candidate: () => request<ApiResponse<CandidateDashboardData>>('/dashboards/candidate'),
};

export async function downloadReport(meetingId: string, format: 'excel' | 'pdf') {
  const token = getToken();
  const endpoint = format === 'excel' ? '/attendance/export/excel' : '/attendance/export/pdf';
  const res = await fetch(`${API_BASE}${endpoint}?meetingId=${meetingId}`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {},
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({ message: 'Download failed' }));
    throw new ApiError(err.message || 'Download failed', res.status);
  }

  const blob = await res.blob();
  const url = window.URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `Attendance_Report_${meetingId}.${format === 'excel' ? 'xlsx' : 'pdf'}`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  window.URL.revokeObjectURL(url);
}
