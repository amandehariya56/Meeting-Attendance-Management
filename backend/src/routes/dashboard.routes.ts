import { Router } from 'express';
import {
  getTeacherDashboardStats,
  getCandidateDashboardStats,
} from '../controllers/dashboard.controller';
import { protect, restrictTo } from '../middlewares/auth.middleware';

const router = Router();

router.get('/teacher', protect, restrictTo('teacher'), getTeacherDashboardStats);
router.get('/candidate', protect, restrictTo('candidate'), getCandidateDashboardStats);

export default router;
