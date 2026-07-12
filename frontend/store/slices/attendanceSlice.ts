import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { attendanceApi } from '@/lib/api';
import type { Attendance } from '@/lib/types';

interface AttendanceState {
  logs: Attendance[];
  loading: boolean;
  error: string | null;
}

const initialState: AttendanceState = {
  logs: [],
  loading: false,
  error: null,
};

export const fetchAttendanceLogs = createAsyncThunk(
  'attendance/fetchLogs',
  async (meetingId: string | undefined, { rejectWithValue }) => {
    try {
      const res = await attendanceApi.getLogs(meetingId);
      return res.data.logs;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Failed to fetch attendance logs');
    }
  }
);

export const logAttendance = createAsyncThunk(
  'attendance/log',
  async (
    payload: { meetingId: string; candidateId: string; joinTime?: string; leaveTime?: string },
    { rejectWithValue }
  ) => {
    try {
      const res = await attendanceApi.log(payload);
      return res.data.attendance;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Failed to update attendance');
    }
  }
);

const attendanceSlice = createSlice({
  name: 'attendance',
  initialState,
  reducers: {
    clearAttendanceLogs: (state) => {
      state.logs = [];
    },
    clearAttendanceError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchAttendanceLogs.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAttendanceLogs.fulfilled, (state, action: PayloadAction<Attendance[]>) => {
        state.loading = false;
        state.logs = action.payload;
      })
      .addCase(fetchAttendanceLogs.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(logAttendance.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(logAttendance.fulfilled, (state, action: PayloadAction<Attendance>) => {
        state.loading = false;
        const exists = state.logs.some((l) => l._id === action.payload._id);
        if (exists) {
          state.logs = state.logs.map((l) =>
            l._id === action.payload._id ? action.payload : l
          );
        } else {
          state.logs.push(action.payload);
        }
      })
      .addCase(logAttendance.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearAttendanceLogs, clearAttendanceError } = attendanceSlice.actions;
export default attendanceSlice.reducer;
