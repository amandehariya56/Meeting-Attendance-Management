import { Response } from 'express';
import { AuthenticatedRequest } from '../middlewares/auth.middleware';
import User from '../models/User';

export const getCandidates = async (req: AuthenticatedRequest, res: Response) => {
  try {
    const candidates = await User.find({ role: 'candidate' })
      .select('name email avatar role')
      .sort({ name: 1 });

    res.status(200).json({
      success: true,
      count: candidates.length,
      data: { candidates },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error retrieving candidates.',
    });
  }
};
