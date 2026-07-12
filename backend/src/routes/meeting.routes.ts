import { Router } from 'express';
import {
  createMeeting,
  getMeetings,
  getMeetingById,
  updateMeeting,
  deleteMeeting,
} from '../controllers/meeting.controller';
import { protect, restrictTo } from '../middlewares/auth.middleware';

const router = Router();

router.get('/', protect, getMeetings);

router.get('/:id', protect, getMeetingById);

router.post('/', protect, restrictTo('teacher'), createMeeting);
router.put('/:id', protect, restrictTo('teacher'), updateMeeting);
router.delete('/:id', protect, restrictTo('teacher'), deleteMeeting);

export default router;
