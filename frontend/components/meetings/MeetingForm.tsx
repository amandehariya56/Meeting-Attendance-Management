'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Input, { Select, Textarea } from '@/components/ui/Input';
import Button from '@/components/ui/Button';
import Card, { CardHeader } from '@/components/ui/Card';
import { usersApi, meetingsApi } from '@/lib/api';
import type { CreateMeetingPayload, Meeting, MeetingType, User, Recurrence } from '@/lib/types';
import { MEETING_TYPES, RECURRENCE_OPTIONS } from '@/lib/types';
import { getUserId } from '@/lib/utils';

interface MeetingFormProps {
  meeting?: Meeting;
  mode: 'create' | 'edit';
}

export default function MeetingForm({ meeting, mode }: MeetingFormProps) {
  const router = useRouter();
  const [candidates, setCandidates] = useState<User[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: meeting?.title || '',
    description: meeting?.description || '',
    date: meeting?.date ? new Date(meeting.date).toISOString().split('T')[0] : '',
    startTime: meeting?.startTime || '09:00',
    endTime: meeting?.endTime || '10:00',
    meetingType: (meeting?.meetingType || 'Interview') as MeetingType,
    notes: meeting?.notes || '',
    recurrence: meeting?.recurrence || 'none',
    selectedCandidates: meeting?.candidates
      ? (meeting.candidates as User[]).map((c) => getUserId(c))
      : ([] as string[]),
  });

  useEffect(() => {
    usersApi
      .getCandidates()
      .then((res) => setCandidates(res.data.candidates))
      .catch(() => setCandidates([]));
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    const payload: CreateMeetingPayload = {
      title: form.title,
      description: form.description,
      date: form.date,
      startTime: form.startTime,
      endTime: form.endTime,
      meetingType: form.meetingType,
      candidates: form.selectedCandidates,
      notes: form.notes,
      recurrence: form.recurrence as CreateMeetingPayload['recurrence'],
    };

    console.log('[FRONTEND] Form submitted. Payload:', payload);

    try {
      if (mode === 'create') {
        console.log('[FRONTEND] Calling meetingsApi.create...');
        const response = await meetingsApi.create(payload);
        console.log('[FRONTEND] meetingsApi.create response:', response);
        router.push('/meetings');
      } else if (meeting) {
        console.log('[FRONTEND] Calling meetingsApi.update for ID:', meeting._id);
        const response = await meetingsApi.update(meeting._id, payload);
        console.log('[FRONTEND] meetingsApi.update response:', response);
        router.push(`/meetings/${meeting._id}`);
      }
    } catch (err: unknown) {
      console.error('[FRONTEND] Error submitting meeting form:', err);
      setError(err instanceof Error ? err.message : 'Failed to save meeting');
    } finally {
      setLoading(false);
    }
  };

  const toggleCandidate = (id: string) => {
    setForm((prev) => ({
      ...prev,
      selectedCandidates: prev.selectedCandidates.includes(id)
        ? prev.selectedCandidates.filter((c) => c !== id)
        : [...prev.selectedCandidates, id],
    }));
  };

  return (
    <Card>
      <CardHeader
        title={mode === 'create' ? 'Schedule New Meeting' : 'Edit Meeting'}
        subtitle="Working hours: 9:00 AM - 6:00 PM. Conflicts will be detected automatically."
      />
      <form onSubmit={handleSubmit} className="space-y-5">
        {error && (
          <div className="rounded-lg bg-red-50 p-3 text-sm text-red-700">{error}</div>
        )}

        <Input
          label="Meeting Title *"
          name="title"
          value={form.title}
          onChange={(e) => setForm({ ...form, title: e.target.value })}
          required
          placeholder="e.g. Technical Interview - Round 1"
        />

        <Textarea
          label="Description"
          name="description"
          value={form.description}
          onChange={(e) => setForm({ ...form, description: e.target.value })}
          placeholder="Meeting agenda and details..."
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Date *"
            type="date"
            name="date"
            value={form.date}
            onChange={(e) => setForm({ ...form, date: e.target.value })}
            required
          />
          <Input
            label="Start Time *"
            type="time"
            name="startTime"
            value={form.startTime}
            onChange={(e) => setForm({ ...form, startTime: e.target.value })}
            required
          />
          <Input
            label="End Time *"
            type="time"
            name="endTime"
            value={form.endTime}
            onChange={(e) => setForm({ ...form, endTime: e.target.value })}
            required
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <Select
            label="Meeting Type *"
            name="meetingType"
            value={form.meetingType}
            onChange={(e) => setForm({ ...form, meetingType: e.target.value as MeetingType })}
            options={MEETING_TYPES.map((t) => ({ value: t, label: t }))}
          />
          <Select
            label="Recurrence"
            name="recurrence"
            value={form.recurrence}
            onChange={(e) => setForm({ ...form, recurrence: e.target.value as Recurrence })}
            options={RECURRENCE_OPTIONS}
          />
        </div>

        <Textarea
          label="Notes (Optional)"
          name="notes"
          value={form.notes}
          onChange={(e) => setForm({ ...form, notes: e.target.value })}
          placeholder="Internal notes for organizer..."
        />

        <div>
          <label className="mb-2 block text-sm font-medium text-slate-700">
            Select Candidates *
          </label>
          {candidates.length === 0 ? (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-700">
              No candidates found. Use Mock Login to create candidate accounts first.
            </p>
          ) : (
            <div className="grid gap-2 sm:grid-cols-2">
              {candidates.map((c) => (
                <label
                  key={c._id}
                  className={`flex cursor-pointer items-center gap-3 rounded-lg border p-3 transition-colors ${
                    form.selectedCandidates.includes(c._id)
                      ? 'border-indigo-500 bg-indigo-50'
                      : 'border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={form.selectedCandidates.includes(c._id)}
                    onChange={() => toggleCandidate(c._id)}
                    className="h-4 w-4 rounded border-slate-300 text-indigo-600"
                  />
                  {c.avatar && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={c.avatar} alt={c.name} className="h-8 w-8 rounded-full" />
                  )}
                  <div>
                    <p className="text-sm font-medium text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.email}</p>
                  </div>
                </label>
              ))}
            </div>
          )}
        </div>

        <div className="flex gap-3 pt-2">
          <Button type="submit" loading={loading} disabled={form.selectedCandidates.length === 0}>
            {mode === 'create' ? 'Create Meeting' : 'Save Changes'}
          </Button>
          <Button type="button" variant="outline" onClick={() => router.back()}>
            Cancel
          </Button>
        </div>
      </form>
    </Card>
  );
}
