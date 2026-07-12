import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import Meeting, { IMeeting } from '../models/Meeting';
import User from '../models/User';
import AuditLog from '../models/AuditLog';
import googleService from '../services/google.service';
import queueService from '../services/queue.service';
import emailService from '../services/email.service';

const hasTimeOverlap = (
  start1: string,
  end1: string,
  start2: string,
  end2: string
): boolean => {
  return start1 < end2 && end1 > start2;
};

const checkMeetingConflict = async (
  date: Date,
  startTime: string,
  endTime: string,
  organizerId: string,
  candidateIds: string[],
  excludeMeetingId?: string
): Promise<string | null> => {
  console.log('[CONFLICT CHECK] Checking conflict for:', { date, startTime, endTime, organizerId, candidateIds, excludeMeetingId });
  const startOfDay = new Date(date);
  startOfDay.setUTCHours(0, 0, 0, 0);
  const endOfDay = new Date(date);
  endOfDay.setUTCHours(23, 59, 59, 999);

  const query: any = {
    date: { $gte: startOfDay, $lte: endOfDay },
  };

  if (excludeMeetingId) {
    query._id = { $ne: excludeMeetingId };
  }

  const existingMeetings = await Meeting.find(query);
  console.log('[CONFLICT CHECK] Existing meetings on this date:', existingMeetings.map(m => ({ id: m._id, title: m.title, startTime: m.startTime, endTime: m.endTime, organizer: m.organizer })));

  for (const meet of existingMeetings) {
    const overlap = hasTimeOverlap(startTime, endTime, meet.startTime, meet.endTime);
    console.log(`[CONFLICT CHECK] Checking overlap with "${meet.title}" (${meet.startTime} - ${meet.endTime}):`, overlap);
    if (overlap) {
      if (meet.organizer.toString() === organizerId.toString()) {
        return `Conflict: Organizer has another meeting scheduled at this time (${meet.title}: ${meet.startTime} - ${meet.endTime}).`;
      }


      if (startTime < '09:00' || endTime > '18:00') {
        return 'Conflict: Meeting must be scheduled within working hours (09:00 AM - 06:00 PM).';
      }


      const overlapCandidate = meet.candidates.find((c) =>
        candidateIds.includes(c.toString())
      );
      if (overlapCandidate) {
        const candidateUser = await User.findById(overlapCandidate);
        return `Conflict: Candidate ${candidateUser?.name || 'Participant'} is already invited to another meeting at this time (${meet.title}).`;
      }
    }
  }

  return null;
};


export const createMeeting = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, date, startTime, endTime, meetingType, candidates, notes, recurrence } = req.body;
    const organizerId = req.user!._id;

    console.log('[CREATE MEETING] Received body:', req.body);
    console.log('[CREATE MEETING] Organizer ID:', organizerId);

    if (!title || !date || !startTime || !endTime || !meetingType || !candidates || !Array.isArray(candidates)) {
      console.log('[CREATE MEETING] Validation failed: missing required fields');
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields: title, date, startTime, endTime, meetingType, and candidates.',
      });
    }

    const candidateUsers = await User.find({ _id: { $in: candidates }, role: 'candidate' });
    console.log('[CREATE MEETING] Found candidates:', candidateUsers.map(c => ({ id: c._id, email: c.email })));
    if (candidateUsers.length !== candidates.length) {
      console.log('[CREATE MEETING] Validation failed: one or more invalid candidates');
      return res.status(400).json({
        success: false,
        message: 'One or more selected candidates are invalid.',
      });
    }

    const parsedDate = new Date(date);
    console.log('[CREATE MEETING] Parsed Date:', parsedDate);

    const conflictMessage = await checkMeetingConflict(
      parsedDate,
      startTime,
      endTime,
      organizerId.toString(),
      candidates
    );
    console.log('[CREATE MEETING] Conflict check message:', conflictMessage);

    if (conflictMessage) {
      return res.status(409).json({
        success: false,
        message: conflictMessage,
      });
    }

    const organizer = await User.findById(organizerId).select(
      '+googleAccessToken +googleRefreshToken +googleTokenExpiry +googleTokenScope'
    );
    const authContext = organizer ? {
      userId: organizer._id.toString(),
      accessToken: organizer.googleAccessToken,
      refreshToken: organizer.googleRefreshToken,
      tokenExpiry: organizer.googleTokenExpiry,
    } : undefined;
    const candidateEmails = candidateUsers.map((c) => c.email);

    console.log('[CREATE MEETING] Calling googleService.createCalendarEvent');
    const { eventId, meetLink } = await googleService.createCalendarEvent(authContext, {
      title,
      description,
      startDateTime: new Date(`${date}T${startTime}:00Z`),
      endDateTime: new Date(`${date}T${endTime}:00Z`),
      attendeeEmails: candidateEmails,
    });
    console.log('[CREATE MEETING] googleService response:', { eventId, meetLink });

    const newMeeting = await Meeting.create({
      title,
      description,
      date: parsedDate,
      startTime,
      endTime,
      meetingType,
      calendarEventId: eventId,
      googleMeetLink: meetLink,
      organizer: organizerId,
      candidates,
      notes,
      recurrence: recurrence || 'none',
    });
    console.log('[CREATE MEETING] Created Meeting in DB:', newMeeting);

    // await queueService.queueMeetingInvitations(newMeeting, candidateEmails, req.user!.name);
    // console.log('[CREATE MEETING] Queued meeting invitations');
    await queueService.scheduleMeetingReminders(newMeeting, candidateEmails);
    console.log('[CREATE MEETING] Scheduled meeting reminders');

    await AuditLog.create({
      user: organizerId,
      action: 'Meeting Creation',
      details: `Scheduled meeting: ${title} (${meetingType}) with ${candidates.length} candidates.`,
      ipAddress: req.ip,
    });

    res.status(201).json({
      success: true,
      data: {
        meeting: newMeeting,
      },
    });
  } catch (error: any) {
    console.error('Create Meeting Error:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Server error creating meeting.',
    });
  }
};


export const getMeetings = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const userId = req.user!._id;
    const role = req.user!.role;

    let meetings;
    if (role === 'teacher') {
      meetings = await Meeting.find({ organizer: userId })
        .populate('candidates', 'name email avatar')
        .sort({ date: 1, startTime: 1 });
    } else {
      meetings = await Meeting.find({ candidates: userId })
        .populate('organizer', 'name email avatar')
        .sort({ date: 1, startTime: 1 });
    }

    res.status(200).json({
      success: true,
      count: meetings.length,
      data: {
        meetings,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error retrieving meetings.',
    });
  }
};


export const getMeetingById = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meeting = await Meeting.findById(req.params.id)
      .populate('organizer', 'name email avatar')
      .populate('candidates', 'name email avatar');

    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found.',
      });
    }


    const isOrganizer = meeting.organizer._id.toString() === req.user!._id.toString();
    const isCandidate = meeting.candidates.some(
      (c) => c._id.toString() === req.user!._id.toString()
    );

    if (!isOrganizer && !isCandidate) {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You are not authorized to view this meeting.',
      });
    }

    res.status(200).json({
      success: true,
      data: {
        meeting,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error retrieving meeting details.',
    });
  }
};


export const updateMeeting = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { title, description, date, startTime, endTime, meetingType, candidates, notes, recurrence } = req.body;
    const meetingId = req.params.id;
    const organizerId = req.user!._id;

    let meeting = await Meeting.findById(meetingId);
    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found.',
      });
    }

    if (meeting.organizer.toString() !== organizerId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Only the organizer can reschedule this meeting.',
      });
    }

    const updatedDate = date ? new Date(date) : meeting.date;
    const updatedStartTime = startTime || meeting.startTime;
    const updatedEndTime = endTime || meeting.endTime;
    const updatedCandidates = candidates || meeting.candidates;


    const conflictMessage = await checkMeetingConflict(
      updatedDate,
      updatedStartTime,
      updatedEndTime,
      organizerId.toString(),
      updatedCandidates,
      meetingId
    );

    if (conflictMessage) {
      return res.status(409).json({
        success: false,
        message: conflictMessage,
      });
    }

    const candidateUsers = await User.find({ _id: { $in: updatedCandidates } });
    const candidateEmails = candidateUsers.map((c) => c.email);


    if (meeting.calendarEventId) {
      const organizer = await User.findById(organizerId).select(
        '+googleAccessToken +googleRefreshToken +googleTokenExpiry +googleTokenScope'
      );
      const authContext = organizer ? {
        userId: organizer._id.toString(),
        accessToken: organizer.googleAccessToken,
        refreshToken: organizer.googleRefreshToken,
        tokenExpiry: organizer.googleTokenExpiry,
      } : undefined;

      await googleService.updateCalendarEvent(authContext, meeting.calendarEventId, {
        title: title || meeting.title,
        description: description || meeting.description,
        startDateTime: new Date(`${date || meeting.date.toISOString().split('T')[0]}T${updatedStartTime}:00Z`),
        endDateTime: new Date(`${date || meeting.date.toISOString().split('T')[0]}T${updatedEndTime}:00Z`),
        attendeeEmails: candidateEmails,
      });
    }


    meeting.title = title || meeting.title;
    meeting.description = description || meeting.description;
    meeting.date = updatedDate;
    meeting.startTime = updatedStartTime;
    meeting.endTime = updatedEndTime;
    meeting.meetingType = meetingType || meeting.meetingType;
    meeting.candidates = updatedCandidates;
    meeting.notes = notes || meeting.notes;
    meeting.recurrence = recurrence || meeting.recurrence;

    await meeting.save();


    await queueService.cancelMeetingReminders(meetingId);
    await queueService.scheduleMeetingReminders(meeting, candidateEmails);


    // for (const email of candidateEmails) {
    //   await emailService.sendEmail({
    //     to: email,
    //     subject: `Rescheduled: ${meeting.title}`,
    //     html: `<p>The meeting <strong>${meeting.title}</strong> has been rescheduled by <strong>${req.user!.name}</strong> to <strong>${meeting.date.toDateString()}</strong> at <strong>${meeting.startTime} - ${meeting.endTime}</strong>.</p>
    //            <p><a href="${meeting.googleMeetLink}">Join Google Meet</a></p>`,
    //   });
    // }

    await AuditLog.create({
      user: organizerId,
      action: 'Meeting Update',
      details: `Rescheduled meeting: ${meeting.title} to ${meeting.date.toDateString()} ${meeting.startTime}`,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      data: {
        meeting,
      },
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Server error updating meeting.',
    });
  }
};


export const deleteMeeting = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const meetingId = req.params.id;
    const organizerId = req.user!._id;

    const meeting = await Meeting.findById(meetingId);
    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found.',
      });
    }

    if (meeting.organizer.toString() !== organizerId.toString()) {
      return res.status(403).json({
        success: false,
        message: 'Forbidden. Only the organizer can cancel this meeting.',
      });
    }


    if (meeting.calendarEventId) {
      const organizer = await User.findById(organizerId).select(
        '+googleAccessToken +googleRefreshToken +googleTokenExpiry +googleTokenScope'
      );
      const authContext = organizer ? {
        userId: organizer._id.toString(),
        accessToken: organizer.googleAccessToken,
        refreshToken: organizer.googleRefreshToken,
        tokenExpiry: organizer.googleTokenExpiry,
      } : undefined;

      await googleService.deleteCalendarEvent(authContext, meeting.calendarEventId);
    }

    const candidateUsers = await User.find({ _id: { $in: meeting.candidates } });
    const candidateEmails = candidateUsers.map((c) => c.email);


    await queueService.cancelMeetingReminders(meetingId);


    // for (const email of candidateEmails) {
    //   await emailService.sendMeetingCancellation(email, {
    //     title: meeting.title,
    //     date: meeting.date.toDateString(),
    //     startTime: meeting.startTime,
    //     organizerName: req.user!.name,
    //   });
    // }


    meeting.status = 'Cancelled';
    await meeting.save();


    await AuditLog.create({
      user: organizerId,
      action: 'Meeting Cancellation',
      details: `Cancelled meeting: ${meeting.title}`,
      ipAddress: req.ip,
    });

    res.status(200).json({
      success: true,
      message: 'Meeting cancelled successfully.',
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || 'Server error cancelling meeting.',
    });
  }
};
