'use client';

import { useState } from 'react';
import {
  format,
  startOfMonth,
  endOfMonth,
  eachDayOfInterval,
  isSameMonth,
  isSameDay,
  addMonths,
  subMonths,
  startOfWeek,
  endOfWeek,
  addDays,
  parseISO,
} from 'date-fns';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import Card, { CardHeader } from '@/components/ui/Card';
import Button from '@/components/ui/Button';
import type { Meeting } from '@/lib/types';
import { cn } from '@/lib/utils';

type ViewMode = 'month' | 'week' | 'day';

interface CalendarViewProps {
  meetings: Meeting[];
  onMeetingClick?: (meeting: Meeting) => void;
}

export default function CalendarView({ meetings, onMeetingClick }: CalendarViewProps) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [view, setView] = useState<ViewMode>('month');

  const scheduledMeetings = meetings.filter((m) => m.status === 'Scheduled');

  const getMeetingsForDate = (date: Date) =>
    scheduledMeetings.filter((m) => isSameDay(parseISO(m.date), date));

  const renderMonthView = () => {
    const monthStart = startOfMonth(currentDate);
    const monthEnd = endOfMonth(currentDate);
    const calendarStart = startOfWeek(monthStart);
    const calendarEnd = endOfWeek(monthEnd);
    const days = eachDayOfInterval({ start: calendarStart, end: calendarEnd });

    return (
      <div className="grid grid-cols-7 gap-px overflow-hidden rounded-lg border border-slate-200 bg-slate-200">
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
          <div key={d} className="bg-slate-50 p-2 text-center text-xs font-semibold text-slate-600">
            {d}
          </div>
        ))}
        {days.map((day) => {
          const dayMeetings = getMeetingsForDate(day);
          return (
            <div
              key={day.toISOString()}
              className={cn(
                'min-h-24 bg-white p-2',
                !isSameMonth(day, currentDate) && 'bg-slate-50/50 text-slate-400'
              )}
            >
              <span className="text-sm font-medium">{format(day, 'd')}</span>
              <div className="mt-1 space-y-1">
                {dayMeetings.slice(0, 3).map((m) => (
                  <button
                    key={m._id}
                    onClick={() => onMeetingClick?.(m)}
                    className="block w-full truncate rounded bg-indigo-100 px-1 py-0.5 text-left text-xs text-indigo-800 hover:bg-indigo-200"
                  >
                    {m.startTime} {m.title}
                  </button>
                ))}
                {dayMeetings.length > 3 && (
                  <span className="text-xs text-slate-500">+{dayMeetings.length - 3} more</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderWeekView = () => {
    const weekStart = startOfWeek(currentDate);
    const days = Array.from({ length: 7 }, (_, i) => addDays(weekStart, i));

    return (
      <div className="grid grid-cols-7 gap-2">
        {days.map((day) => {
          const dayMeetings = getMeetingsForDate(day);
          return (
            <div key={day.toISOString()} className="rounded-lg border border-slate-200 bg-white p-3">
              <p className="mb-2 text-sm font-semibold text-slate-900">
                {format(day, 'EEE, MMM d')}
              </p>
              <div className="space-y-2">
                {dayMeetings.length === 0 ? (
                  <p className="text-xs text-slate-400">No meetings</p>
                ) : (
                  dayMeetings.map((m) => (
                    <button
                      key={m._id}
                      onClick={() => onMeetingClick?.(m)}
                      className="block w-full rounded-lg bg-indigo-50 p-2 text-left text-xs hover:bg-indigo-100"
                    >
                      <p className="font-medium text-indigo-900">{m.title}</p>
                      <p className="text-indigo-600">
                        {m.startTime} - {m.endTime}
                      </p>
                    </button>
                  ))
                )}
              </div>
            </div>
          );
        })}
      </div>
    );
  };

  const renderDayView = () => {
    const dayMeetings = getMeetingsForDate(currentDate);

    return (
      <div className="space-y-3">
        <p className="text-lg font-semibold text-slate-900">{format(currentDate, 'EEEE, MMMM d, yyyy')}</p>
        {dayMeetings.length === 0 ? (
          <p className="text-slate-500">No meetings scheduled for this day.</p>
        ) : (
          dayMeetings.map((m) => (
            <button
              key={m._id}
              onClick={() => onMeetingClick?.(m)}
              className="block w-full rounded-lg border border-slate-200 bg-white p-4 text-left hover:border-indigo-300 hover:shadow-sm"
            >
              <p className="font-semibold text-slate-900">{m.title}</p>
              <p className="text-sm text-slate-500">
                {m.startTime} - {m.endTime} | {m.meetingType}
              </p>
            </button>
          ))
        )}
      </div>
    );
  };

  return (
    <Card>
      <CardHeader
        title="Calendar"
        subtitle="View your meetings by month, week, or day"
        action={
          <div className="flex gap-1 rounded-lg border border-slate-200 p-1">
            {(['month', 'week', 'day'] as ViewMode[]).map((v) => (
              <button
                key={v}
                onClick={() => setView(v)}
                className={cn(
                  'rounded-md px-3 py-1 text-xs font-medium capitalize',
                  view === v ? 'bg-indigo-600 text-white' : 'text-slate-600 hover:bg-slate-100'
                )}
              >
                {v}
              </button>
            ))}
          </div>
        }
      />

      <div className="mb-4 flex items-center justify-between">
        <Button variant="ghost" size="sm" onClick={() => setCurrentDate(subMonths(currentDate, 1))}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <h3 className="text-lg font-semibold text-slate-900">{format(currentDate, 'MMMM yyyy')}</h3>
        <Button variant="ghost" size="sm" onClick={() => setCurrentDate(addMonths(currentDate, 1))}>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>

      {view === 'month' && renderMonthView()}
      {view === 'week' && renderWeekView()}
      {view === 'day' && renderDayView()}
    </Card>
  );
}
