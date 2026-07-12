import { Router } from 'express';
import type { Request, Response, NextFunction } from 'express';
import passport from 'passport';
import { googleCallback, mockLogin, getMe, logout } from '../controllers/auth.controller';
import { protect } from '../middlewares/auth.middleware';
import { googleAuthOptions, isGoogleOAuthConfigured } from '../config/passport';

const router = Router();
const clientBaseUrl = (process.env.CLIENT_URL || 'http://localhost:3000').replace(/\/$/, '');

const ensureGoogleOAuthConfigured = (
  req: Request,
  res: Response,
  next: NextFunction
) => {
  if (!isGoogleOAuthConfigured()) {
    return res.status(503).json({
      success: false,
      message:
        'Google OAuth is not configured on the server. Use mock login for local development until credentials are added.',
    });
  }

  next();
};

router.get(
  '/google',
  ensureGoogleOAuthConfigured,
  passport.authenticate('google', googleAuthOptions)
);

router.get(
  '/google/callback',
  ensureGoogleOAuthConfigured,
  passport.authenticate('google', {
    session: false,
    failureRedirect: `${clientBaseUrl}/login?error=auth_failed`,
  }),
  googleCallback
);

router.post('/mock-login', mockLogin);

router.get('/me', protect, getMe);
router.post('/logout', logout);

export default router;
