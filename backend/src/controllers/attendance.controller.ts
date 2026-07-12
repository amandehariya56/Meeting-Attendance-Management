import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import Attendance from '../models/Attendance';
import Meeting from '../models/Meeting';
import User from '../models/User';
import AuditLog from '../models/AuditLog';
import ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
export const logJoinLeave = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { meetingId, candidateId, joinTime, leaveTime } = req.body;

    if (!meetingId || !candidateId) {
      return res.status(400).json({
        success: false,
        message: 'Meeting ID and Candidate ID are required.',
      });
    }

    const meeting = await Meeting.findById(meetingId);
    if (!meeting) {
      return res.status(404).json({
        success: false,
        message: 'Meeting not found.',
      });
    }

    const candidate = await User.findById(candidateId);
    if (!candidate || candidate.role !== 'candidate') {
      return res.status(404).json({
        success: false,
        message: 'Candidate user not found.',
      });
    }

    let attendance = await Attendance.findOne({ meeting: meetingId, candidate: candidateId });

    const parsedJoin = joinTime ? new Date(joinTime) : undefined;
    const parsedLeave = leaveTime ? new Date(leaveTime) : undefined;

    let duration = 0;
    if (parsedJoin && parsedLeave) {
      duration = Math.max(0, Math.round((parsedLeave.getTime() - parsedJoin.getTime()) / 1000 / 60)); // In minutes
    }

   
    let status: 'Present' | 'Late' | 'Left Early' | 'Absent' = 'Absent';

    if (parsedJoin) {
      const meetingStart = new Date(meeting.date);
      const [startHours, startMinutes] = meeting.startTime.split(':').map(Number);
      meetingStart.setUTCHours(startHours, startMinutes, 0, 0);

      const meetingEnd = new Date(meeting.date);
      const [endHours, endMinutes] = meeting.endTime.split(':').map(Number);
      meetingEnd.setUTCHours(endHours, endMinutes, 0, 0);

      const lateThresholdMs = 10 * 60 * 1000; 
      const leftEarlyThresholdMs = 5 * 60 * 1000; 

      const actualJoinMs = parsedJoin.getTime();
      const actualLeaveMs = parsedLeave ? parsedLeave.getTime() : actualJoinMs;

      if (actualJoinMs > meetingStart.getTime() + lateThresholdMs) {
        status = 'Late';
      } else if (parsedLeave && actualLeaveMs < meetingEnd.getTime() - leftEarlyThresholdMs) {
        status = 'Left Early';
      } else {
        status = 'Present';
      }
    }

    if (attendance) {
      if (parsedJoin) attendance.joinTime = parsedJoin;
      if (parsedLeave) attendance.leaveTime = parsedLeave;
      attendance.duration = duration;
      attendance.status = status;
      await attendance.save();
    } else {
      attendance = await Attendance.create({
        meeting: meetingId,
        candidate: candidateId,
        joinTime: parsedJoin,
        leaveTime: parsedLeave,
        duration,
        status,
      });
    }

    res.status(200).json({
      success: true,
      data: {
        attendance,
      },
    });
  } catch (error: any) {
    console.error('Log Attendance Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error logging attendance.',
    });
  }
};

/**
 * Fetch attendance logs.
 * Teachers see everything, candidates see only their own history.
 */
export const getAttendanceLogs = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const role = req.user!.role;
    const userId = req.user!._id;
    const { meetingId } = req.query;

    const query: any = {};
    if (meetingId) {
      query.meeting = meetingId;
    }

    if (role === 'candidate') {
      query.candidate = userId;
    }

    const logs = await Attendance.find(query)
      .populate('candidate', 'name email avatar')
      .populate({
        path: 'meeting',
        select: 'title date startTime endTime meetingType organizer',
        populate: { path: 'organizer', select: 'name email' },
      });

    res.status(200).json({
      success: true,
      count: logs.length,
      data: {
        logs,
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error retrieving logs.',
    });
  }
};

/**
 * Export Attendance to Excel (.xlsx)
 */
export const exportExcel = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { meetingId } = req.query;
    if (!meetingId) {
      return res.status(400).json({ success: false, message: 'Meeting ID is required for export.' });
    }

    const meeting = await Meeting.findById(meetingId).populate('organizer', 'name email');
    if (!meeting) {
      return res.status(404).json({ success: false, message: 'Meeting not found.' });
    }

    const logs = await Attendance.find({ meeting: meetingId }).populate('candidate', 'name email');

    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet('Attendance Report');

    // Title Block
    worksheet.mergeCells('A1:F1');
    const titleCell = worksheet.getCell('A1');
    titleCell.value = `Attendance Report: ${meeting.title}`;
    titleCell.font = { name: 'Arial', size: 16, bold: true, color: { argb: 'FFFFFF' } };
    titleCell.fill = {
      type: 'pattern',
      pattern: 'solid',
      fgColor: { argb: '4F46E5' },
    };
    titleCell.alignment = { vertical: 'middle', horizontal: 'center' };

    worksheet.addRow([]); // Blank Row

    // Metadata Rows
    worksheet.addRow(['Organizer:', (meeting.organizer as any).name, 'Date:', meeting.date.toDateString()]);
    worksheet.addRow(['Time:', `${meeting.startTime} - ${meeting.endTime}`, 'Meeting Type:', meeting.meetingType]);
    worksheet.addRow([]); // Blank Row

    // Table Headers
    worksheet.addRow(['Candidate Name', 'Candidate Email', 'Join Time', 'Leave Time', 'Duration (mins)', 'Status']);

    // Style Headers
    const headerRow = worksheet.getRow(6);
    headerRow.eachCell((cell) => {
      cell.font = { bold: true, color: { argb: 'FFFFFF' } };
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: '06B6D4' },
      };
      cell.alignment = { horizontal: 'center' };
    });

    // Populate Data
    logs.forEach((log: any) => {
      worksheet.addRow([
        log.candidate.name,
        log.candidate.email,
        log.joinTime ? log.joinTime.toISOString().replace('T', ' ').slice(0, 19) : '-',
        log.leaveTime ? log.leaveTime.toISOString().replace('T', ' ').slice(0, 19) : '-',
        log.duration,
        log.status,
      ]);
    });

    // Formatting widths
    worksheet.columns.forEach((column) => {
      column.width = 24;
    });

    // Set Response headers
    res.setHeader(
      'Content-Type',
      'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    );
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=Attendance_Report_${meetingId}.xlsx`
    );

    await AuditLog.create({
      user: req.user!._id,
      action: 'Report Download',
      details: `Exported Excel sheet for meeting: ${meeting.title}`,
      ipAddress: req.ip,
    });

    await workbook.xlsx.write(res);
    res.end();
  } catch (error) {
    console.error('Excel Export Error:', error);
    res.status(500).json({ success: false, message: 'Server error exporting Excel report.' });
  }
};

/**
 * Export Attendance to PDF
 */
export const exportPDF = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const { meetingId } = req.query;
    if (!meetingId) {
      return res.status(400).json({ success: false, message: 'Meeting ID is required for export.' });
    }

    const meeting = await Meeting.findById(meetingId).populate('organizer', 'name email');
    if (!meeting) {
      return res.status(404).json({ success: false, message: 'Meeting not found.' });
    }

    const logs = await Attendance.find({ meeting: meetingId }).populate('candidate', 'name email');

    // Init PDF Document
    const doc = new PDFDocument({ margin: 30, size: 'A4' });

    // Stream directly to response
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader(
      'Content-Disposition',
      `attachment; filename=Attendance_Report_${meetingId}.pdf`
    );

    doc.pipe(res);

    // Styling & Header Block
    doc.fillColor('#4f46e5').rect(0, 0, doc.page.width, 100).fill();
    doc.font('Helvetica-Bold').fillColor('#ffffff').fontSize(20).text(`Attendance Report`, 30, 25);
    doc.font('Helvetica').fontSize(14).text(meeting.title, 30, 55);

    // Metadata block
    doc.fillColor('#333333').fontSize(11);
    doc.text(`Organizer: ${(meeting.organizer as any).name}`, 30, 120);
    doc.text(`Date: ${meeting.date.toDateString()}`, 30, 135);
    doc.text(`Time: ${meeting.startTime} - ${meeting.endTime}`, 350, 120);
    doc.text(`Meeting Type: ${meeting.meetingType}`, 350, 135);

    doc.moveTo(30, 160).lineTo(565, 160).strokeColor('#e5e7eb').stroke();

    // Table Header
    let yPos = 180;
    doc.fillColor('#06b6d4').rect(30, yPos, 535, 24).fill();
    doc.fillColor('#ffffff').fontSize(9).text('Candidate Name', 35, yPos + 7);
    doc.text('Join Time', 200, yPos + 7);
    doc.text('Leave Time', 330, yPos + 7);
    doc.text('Duration', 460, yPos + 7);
    doc.text('Status', 515, yPos + 7);

    yPos += 24;

    // Draw logs
    doc.fillColor('#333333');
    logs.forEach((log: any, index) => {
      // Alternating row backgrounds
      if (index % 2 === 1) {
        doc.fillColor('#f9fafb').rect(30, yPos, 535, 20).fill();
      }

      doc.fillColor('#333333');
      doc.text(log.candidate.name.substring(0, 22), 35, yPos + 5);
      doc.text(log.joinTime ? log.joinTime.toISOString().substring(11, 16) + ' UTC' : '-', 200, yPos + 5);
      doc.text(log.leaveTime ? log.leaveTime.toISOString().substring(11, 16) + ' UTC' : '-', 330, yPos + 5);
      doc.text(`${log.duration}m`, 460, yPos + 5);

      // Color coding statuses
      let statusColor = '#10b981'; // Green
      if (log.status === 'Absent') statusColor = '#ef4444'; // Red
      if (log.status === 'Late') statusColor = '#f59e0b'; // Amber
      if (log.status === 'Left Early') statusColor = '#3b82f6'; // Blue

      doc.fillColor(statusColor).text(log.status, 515, yPos + 5);

      yPos += 20;

      // Page break check
      if (yPos > 750) {
        doc.addPage();
        yPos = 50;
      }
    });

    await AuditLog.create({
      user: req.user!._id,
      action: 'Report Download',
      details: `Exported PDF document for meeting: ${meeting.title}`,
      ipAddress: req.ip,
    });

    doc.end();
  } catch (error) {
    console.error('PDF Export Error:', error);
    res.status(500).json({ success: false, message: 'Server error exporting PDF report.' });
  }
};
