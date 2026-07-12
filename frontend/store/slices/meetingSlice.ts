import { createSlice, createAsyncThunk, PayloadAction } from '@reduxjs/toolkit';
import { meetingsApi } from '@/lib/api';
import type { Meeting, CreateMeetingPayload } from '@/lib/types';

interface MeetingState {
  meetings: Meeting[];
  currentMeeting: Meeting | null;
  loading: boolean;
  error: string | null;
}

const initialState: MeetingState = {
  meetings: [],
  currentMeeting: null,
  loading: false,
  error: null,
};

export const fetchMeetings = createAsyncThunk(
  'meetings/fetchAll',
  async (_, { rejectWithValue }) => {
    try {
      const res = await meetingsApi.getAll();
      return res.data.meetings;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Failed to fetch meetings');
    }
  }
);

export const fetchMeetingById = createAsyncThunk(
  'meetings/fetchById',
  async (id: string, { rejectWithValue }) => {
    try {
      const res = await meetingsApi.getById(id);
      return res.data.meeting;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Failed to fetch meeting details');
    }
  }
);

export const createMeeting = createAsyncThunk(
  'meetings/create',
  async (payload: CreateMeetingPayload, { rejectWithValue }) => {
    try {
      const res = await meetingsApi.create(payload);
      return res.data.meeting;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Failed to create meeting');
    }
  }
);

export const updateMeeting = createAsyncThunk(
  'meetings/update',
  async ({ id, payload }: { id: string; payload: Partial<CreateMeetingPayload> }, { rejectWithValue }) => {
    try {
      const res = await meetingsApi.update(id, payload);
      return res.data.meeting;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Failed to update meeting');
    }
  }
);

export const cancelMeeting = createAsyncThunk(
  'meetings/cancel',
  async (id: string, { rejectWithValue }) => {
    try {
      await meetingsApi.cancel(id);
      return id;
    } catch (err: any) {
      return rejectWithValue(err.message || 'Failed to cancel meeting');
    }
  }
);

const meetingSlice = createSlice({
  name: 'meetings',
  initialState,
  reducers: {
    clearCurrentMeeting: (state) => {
      state.currentMeeting = null;
    },
    clearMeetingError: (state) => {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchMeetings.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMeetings.fulfilled, (state, action: PayloadAction<Meeting[]>) => {
        state.loading = false;
        state.meetings = action.payload;
      })
      .addCase(fetchMeetings.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(fetchMeetingById.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchMeetingById.fulfilled, (state, action: PayloadAction<Meeting>) => {
        state.loading = false;
        state.currentMeeting = action.payload;
      })
      .addCase(fetchMeetingById.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(createMeeting.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(createMeeting.fulfilled, (state, action: PayloadAction<Meeting>) => {
        state.loading = false;
        state.meetings.push(action.payload);
      })
      .addCase(createMeeting.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(updateMeeting.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(updateMeeting.fulfilled, (state, action: PayloadAction<Meeting>) => {
        state.loading = false;
        state.meetings = state.meetings.map((m) =>
          m._id === action.payload._id ? action.payload : m
        );
        if (state.currentMeeting && state.currentMeeting._id === action.payload._id) {
          state.currentMeeting = action.payload;
        }
      })
      .addCase(updateMeeting.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      })
      .addCase(cancelMeeting.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(cancelMeeting.fulfilled, (state, action: PayloadAction<string>) => {
        state.loading = false;
        state.meetings = state.meetings.map((m) =>
          m._id === action.payload ? { ...m, status: 'Cancelled' } : m
        );
        if (state.currentMeeting && state.currentMeeting._id === action.payload) {
          state.currentMeeting.status = 'Cancelled';
        }
      })
      .addCase(cancelMeeting.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload as string;
      });
  },
});

export const { clearCurrentMeeting, clearMeetingError } = meetingSlice.actions;
export default meetingSlice.reducer;
