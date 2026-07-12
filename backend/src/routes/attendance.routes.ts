import { Router } from 'express';
import {
  logJoinLeave,
  getAttendanceLogs,
  exportExcel,
  exportPDF,
} from '../controllers/attendance.controller';
import { protect, restrictTo } from '../middlewares/auth.middleware';

const router = Router();

router.post('/log', protect, logJoinLeave);

router.get('/logs', protect, getAttendanceLogs);

router.get('/export/excel', protect, restrictTo('teacher'), exportExcel);
router.get('/export/pdf', protect, restrictTo('teacher'), exportPDF);

export default router;
