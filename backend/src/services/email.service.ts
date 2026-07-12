import nodemailer from 'nodemailer';

export interface EmailOptions {
  to: string;
  subject: string;
  html: string;
}

class EmailService {
  private transporter: nodemailer.Transporter | null = null;

  constructor() {
    this.initTransporter();
  }

  private initTransporter() {
    const user = process.env.EMAIL_USER;
    const pass = process.env.EMAIL_PASS;

    if (!user || user === 'mock_user@gmail.com' || !pass || pass === 'mock_password') {
      console.warn(
        'WARNING: Email service credentials are not configured. Emails will be logged to the console.'
      );
      return;
    }

    this.transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || 'gmail',
      auth: {
        user,
        pass,
      },
    });
  }

  async sendEmail(options: EmailOptions): Promise<boolean> {
    if (!this.transporter) {
      
      
      
      
      
      
      return true;
    }

    try {
      await this.transporter.sendMail({
        from: `"Live Meet" <${process.env.EMAIL_USER}>`,
        to: options.to,
        subject: options.subject,
        html: options.html,
      });
      return true;
    } catch (error) {
      console.error('Error sending email:', error);
      return false;
    }
  }

  async sendMeetingInvitation(
    to: string,
    details: {
      title: string;
      description?: string;
      date: string;
      startTime: string;
      endTime: string;
      meetLink: string;
      organizerName: string;
    }
  ) {
    const subject = `Invitation: ${details.title} - ${details.date}`;
    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.05);">
        <div style="background: linear-gradient(135deg, #4f46e5, #06b6d4); color: white; padding: 20px; text-align: center;">
          <h2 style="margin: 0; font-size: 24px;">New Meeting Scheduled</h2>
        </div>
        <div style="padding: 25px; background-color: #ffffff;">
          <p>Hello,</p>
          <p>You have been invited to a meeting scheduled by <strong>${details.organizerName}</strong>.</p>
          <div style="background-color: #f3f4f6; padding: 15px; border-radius: 6px; margin: 20px 0;">
            <p style="margin: 4px 0;"><strong>Title:</strong> ${details.title}</p>
            ${details.description ? `<p style="margin: 4px 0;"><strong>Description:</strong> ${details.description}</p>` : ''}
            <p style="margin: 4px 0;"><strong>Date:</strong> ${details.date}</p>
            <p style="margin: 4px 0;"><strong>Time:</strong> ${details.startTime} - ${details.endTime} (UTC)</p>
          </div>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${details.meetLink}" target="_blank" style="background-color: #4f46e5; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Join Google Meet</a>
          </p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
          <p style="font-size: 12px; color: #666; text-align: center;">Please add this to your calendar and join on time.</p>
        </div>
      </div>
    `;

    return this.sendEmail({ to, subject, html });
  }

  async sendMeetingReminder(
    to: string,
    details: {
      title: string;
      date: string;
      startTime: string;
      meetLink: string;
      reminderType: '24 Hours' | '1 Hour' | '15 Minutes';
    }
  ) {
    const subject = `Reminder (${details.reminderType}): ${details.title} starts soon!`;
    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.05);">
        <div style="background: linear-gradient(135deg, #f59e0b, #d97706); color: white; padding: 20px; text-align: center;">
          <h2 style="margin: 0; font-size: 24px;">Meeting Reminder - ${details.reminderType} Left</h2>
        </div>
        <div style="padding: 25px; background-color: #ffffff;">
          <p>Hello,</p>
          <p>This is a reminder that the meeting <strong>${details.title}</strong> is starting in <strong>${details.reminderType}</strong>.</p>
          <div style="background-color: #fffbeb; padding: 15px; border-radius: 6px; margin: 20px 0; border-left: 4px solid #f59e0b;">
            <p style="margin: 4px 0;"><strong>Meeting:</strong> ${details.title}</p>
            <p style="margin: 4px 0;"><strong>Date:</strong> ${details.date}</p>
            <p style="margin: 4px 0;"><strong>Starts At:</strong> ${details.startTime} (UTC)</p>
          </div>
          <p style="text-align: center; margin: 30px 0;">
            <a href="${details.meetLink}" target="_blank" style="background-color: #d97706; color: white; padding: 12px 24px; text-decoration: none; border-radius: 5px; font-weight: bold; display: inline-block;">Join Now</a>
          </p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
        </div>
      </div>
    `;

    return this.sendEmail({ to, subject, html });
  }

  async sendMeetingCancellation(
    to: string,
    details: {
      title: string;
      date: string;
      startTime: string;
      organizerName: string;
    }
  ) {
    const subject = `Cancelled: ${details.title}`;
    const html = `
      <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333; max-width: 600px; margin: 0 auto; border: 1px solid #ddd; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 10px rgba(0,0,0,0.05);">
        <div style="background: linear-gradient(135deg, #ef4444, #b91c1c); color: white; padding: 20px; text-align: center;">
          <h2 style="margin: 0; font-size: 24px;">Meeting Cancelled</h2>
        </div>
        <div style="padding: 25px; background-color: #ffffff;">
          <p>Hello,</p>
          <p>We regret to inform you that the meeting <strong>${details.title}</strong>, originally scheduled by <strong>${details.organizerName}</strong> for <strong>${details.date}</strong> at <strong>${details.startTime}</strong>, has been <strong>cancelled</strong>.</p>
          <p>No action is required from your side. The event has been removed from calendars.</p>
          <hr style="border: 0; border-top: 1px solid #eee; margin: 20px 0;" />
        </div>
      </div>
    `;

    return this.sendEmail({ to, subject, html });
  }
}

export default new EmailService();
