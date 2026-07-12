import { Worker, Job } from 'bullmq';
import { connection } from '../services/queue.service';
import emailService from '../services/email.service';

const initWorkers = () => {
  if (!connection) {
    console.warn(
      'WARNING: Redis connection is inactive. Workers will not be initialized.'
    );
    return;
  }
  const reminderWorker = new Worker(
    'meeting-reminders',
    async (job: Job) => {
      const { candidateEmails, title, date, startTime, meetLink, reminderType } = job.data;
      

      for (const email of candidateEmails) {
        await emailService.sendMeetingReminder(email, {
          title,
          date,
          startTime,
          meetLink,
          reminderType,
        });
      }
    },
    { connection }
  );
  const invitationWorker = new Worker(
    'email-invitations',
    async (job: Job) => {
      const {
        candidateEmails,
        title,
        description,
        date,
        startTime,
        endTime,
        meetLink,
        organizerName,
      } = job.data;

      

      for (const email of candidateEmails) {
        await emailService.sendMeetingInvitation(email, {
          title,
          description,
          date,
          startTime,
          endTime,
          meetLink,
          organizerName,
        });
      }
    },
    { connection }
  );

  reminderWorker.on('completed', (job) => {
    
  });

  reminderWorker.on('failed', (job, err) => {
    console.error(`[WORKER] Failed reminder job: ${job?.id}. Error: ${err.message}`);
  });

  reminderWorker.on('error', (err) => {
    console.error('[WORKER] Redis connection error on reminderWorker:', err.message);
  });

  invitationWorker.on('completed', (job) => {
    
  });

  invitationWorker.on('failed', (job, err) => {
    console.error(`[WORKER] Failed invitation job: ${job?.id}. Error: ${err.message}`);
  });

  invitationWorker.on('error', (err) => {
    console.error('[WORKER] Redis connection error on invitationWorker:', err.message);
  });
};

export default initWorkers;
