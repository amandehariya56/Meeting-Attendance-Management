import { Queue, QueueEvents, ConnectionOptions } from 'bullmq';
import { IMeeting } from '../models/Meeting';
import User from '../models/User';

const redisHost = process.env.REDIS_HOST || '127.0.0.1';
const redisPort = parseInt(process.env.REDIS_PORT || '6379', 10);

const connection: ConnectionOptions = {
  host: redisHost,
  port: redisPort,
  maxRetriesPerRequest: null,
};

let reminderQueue: Queue | null = null;
let invitationQueue: Queue | null = null;

try {
  reminderQueue = new Queue('meeting-reminders', { connection });
  invitationQueue = new Queue('email-invitations', { connection });

  reminderQueue.on('error', (err) => {
    console.error('[QUEUE] Redis connection error on meeting-reminders queue:', err.message);
  });
  invitationQueue.on('error', (err) => {
    console.error('[QUEUE] Redis connection error on email-invitations queue:', err.message);
  });
} catch (error: any) {
  console.warn(
    'WARNING: Redis connection configuration failed. Background job queues will be disabled.',
    error.message
  );
}

class QueueService {

  private areQueuesActive(): boolean {
    return reminderQueue !== null && invitationQueue !== null;
  }


  async queueMeetingInvitations(meeting: IMeeting, candidateEmails: string[], organizerName: string) {
    if (!this.areQueuesActive()) {
      return;
    }

    try {
      await invitationQueue!.add(`invite-${meeting._id}`, {
        meetingId: meeting._id,
        title: meeting.title,
        description: meeting.description,
        date: meeting.date.toDateString(),
        startTime: meeting.startTime,
        endTime: meeting.endTime,
        meetLink: meeting.googleMeetLink,
        organizerName,
        candidateEmails,
      });

    } catch (error: any) {
      console.error('Error adding invitation job to queue:', error.message);
    }
  }


  async scheduleMeetingReminders(meeting: IMeeting, candidateEmails: string[]) {
    if (!this.areQueuesActive()) {

      return;
    }

    try {
      const now = Date.now();
      const meetingStart = new Date(meeting.date);
      const [hours, minutes] = meeting.startTime.split(':').map(Number);
      meetingStart.setUTCHours(hours, minutes, 0, 0);
      const meetingStartTimeMs = meetingStart.getTime();

      const reminderConfigs = [
        { type: '24 Hours', offsetMs: 24 * 60 * 60 * 1000, jobId: `reminder-24h-${meeting._id}` },
        { type: '1 Hour', offsetMs: 60 * 60 * 1000, jobId: `reminder-1h-${meeting._id}` },
        { type: '15 Minutes', offsetMs: 15 * 60 * 1000, jobId: `reminder-15m-${meeting._id}` },
      ];

      for (const config of reminderConfigs) {
        const triggerTime = meetingStartTimeMs - config.offsetMs;
        const delay = triggerTime - now;

        if (delay > 0) {
          await reminderQueue!.add(
            config.jobId,
            {
              meetingId: meeting._id,
              title: meeting.title,
              date: meeting.date.toDateString(),
              startTime: meeting.startTime,
              meetLink: meeting.googleMeetLink,
              candidateEmails,
              reminderType: config.type,
            },
            {
              delay,
              jobId: config.jobId,
            }
          );

        } else {

        }
      }
    } catch (error: any) {
      console.error('Error scheduling reminders in queue:', error.message);
    }
  }
  async cancelMeetingReminders(meetingId: string) {
    if (!this.areQueuesActive()) {

      return;
    }

    try {
      const jobIds = [`reminder-24h-${meetingId}`, `reminder-1h-${meetingId}`, `reminder-15m-${meetingId}`];
      for (const jobId of jobIds) {
        const job = await reminderQueue!.getJob(jobId);
        if (job) {
          await job.remove();

        }
      }
    } catch (error: any) {
      console.error('Error removing jobs from queue:', error.message);
    }
  }
}

export default new QueueService();
export { connection };
