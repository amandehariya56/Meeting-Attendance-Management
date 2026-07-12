import { Router } from 'express';
import { protect, restrictTo } from '../middlewares/auth.middleware';
import { getCandidates } from '../controllers/user.controller';

const router = Router();

router.get('/candidates', protect, restrictTo('teacher'), getCandidates);

export default router;
