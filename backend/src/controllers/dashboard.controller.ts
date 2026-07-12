import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import Meeting from '../models/Meeting';
import Attendance from '../models/Attendance';
import User from '../models/User';

export const getTeacherDashboardStats = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const teacherId = req.user!._id;

    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);

    const endOfToday = new Date();
    endOfToday.setUTCHours(23, 59, 59, 999);

    const totalMeetings = await Meeting.countDocuments({ organizer: teacherId });

    const upcomingMeetingsCount = await Meeting.countDocuments({
      organizer: teacherId,
      status: 'Scheduled',
      date: { $gte: startOfToday },
    });

    const completedMeetingsCount = await Meeting.countDocuments({
      organizer: teacherId,
      status: 'Scheduled',
      date: { $lt: startOfToday },
    });

    const cancelledMeetingsCount = await Meeting.countDocuments({
      organizer: teacherId,
      status: 'Cancelled',
    });

    const todayMeetings = await Meeting.find({
      organizer: teacherId,
      status: 'Scheduled',
      date: { $gte: startOfToday, $lte: endOfToday },
    }).populate('candidates', 'name email avatar');

    
    const upcomingMeetingsWidget = await Meeting.find({
      organizer: teacherId,
      status: 'Scheduled',
      date: { $gte: startOfToday },
    })
      .sort({ date: 1, startTime: 1 })
      .limit(5)
      .populate('candidates', 'name email avatar');


    const completedMeetings = await Meeting.find({
      organizer: teacherId,
      status: 'Scheduled',
      date: { $lt: startOfToday },
    });

    const completedMeetingIds = completedMeetings.map((m) => m._id);

    
    let totalExpectedAttendees = 0;
    completedMeetings.forEach((m) => {
      totalExpectedAttendees += m.candidates.length;
    });

  
    const presentLogsCount = await Attendance.countDocuments({
      meeting: { $in: completedMeetingIds },
      status: { $in: ['Present', 'Late', 'Left Early'] },
    });

    const attendancePercentage =
      totalExpectedAttendees > 0
        ? Math.round((presentLogsCount / totalExpectedAttendees) * 100)
        : 100; 
   
    const meetingTypes = [
      'Interview',
      'Technical Assessment',
      'Training',
      'Classroom',
      'Mentorship',
      'Mock Interview',
      'Group Discussion',
    ];

    const typeAnalytics = await Promise.all(
      meetingTypes.map(async (type) => {
        const typeMeetings = completedMeetings.filter((m) => m.meetingType === type);
        const typeMeetingIds = typeMeetings.map((m) => m._id);

        let expected = 0;
        typeMeetings.forEach((m) => {
          expected += m.candidates.length;
        });

        const present = await Attendance.countDocuments({
          meeting: { $in: typeMeetingIds },
          status: { $in: ['Present', 'Late', 'Left Early'] },
        });

        return {
          type,
          count: typeMeetings.length,
          rate: expected > 0 ? Math.round((present / expected) * 100) : 0,
        };
      })
    );

    res.status(200).json({
      success: true,
      data: {
        stats: {
          totalMeetings,
          upcomingMeetings: upcomingMeetingsCount,
          completedMeetings: completedMeetingsCount,
          cancelledMeetings: cancelledMeetingsCount,
          attendancePercentage,
        },
        todayMeetings,
        upcomingMeetingsWidget,
        attendanceAnalytics: typeAnalytics,
      },
    });
  } catch (error: any) {
    console.error('Teacher Stats Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error retrieving teacher stats.',
    });
  }
};


export const getCandidateDashboardStats = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const candidateId = req.user!._id;

    const startOfToday = new Date();
    startOfToday.setUTCHours(0, 0, 0, 0);

   
    const upcomingMeetings = await Meeting.find({
      candidates: candidateId,
      status: 'Scheduled',
      date: { $gte: startOfToday },
    })
      .sort({ date: 1, startTime: 1 })
      .populate('organizer', 'name email avatar');

    
    const attendanceHistory = await Attendance.find({ candidate: candidateId })
      .populate({
        path: 'meeting',
        select: 'title date startTime endTime meetingType organizer',
        populate: { path: 'organizer', select: 'name email' },
      })
      .sort({ createdAt: -1 });

    
    const totalAssigned = await Meeting.countDocuments({
      candidates: candidateId,
      status: 'Scheduled',
    });

    const attendedCount = await Attendance.countDocuments({
      candidate: candidateId,
      status: { $in: ['Present', 'Late', 'Left Early'] },
    });

    const attendanceRate =
      totalAssigned > 0 ? Math.round((attendedCount / totalAssigned) * 100) : 100;

    res.status(200).json({
      success: true,
      data: {
        upcomingMeetings,
        attendanceHistory,
        stats: {
          totalMeetings: totalAssigned,
          attendedMeetings: attendedCount,
          attendanceRate,
        },
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error retrieving candidate stats.',
    });
  }
};
