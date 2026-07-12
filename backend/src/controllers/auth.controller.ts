import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import AuditLog from '../models/AuditLog';

type AuthSource = 'google' | 'mock';

const signToken = (id: string): string => {
  return jwt.sign(
    { id },
    process.env.JWT_SECRET || 'super_secret_jwt_key_123!',
    { expiresIn: (process.env.JWT_EXPIRES_IN || '7d') as any }
  );
};

const getClientBaseUrl = (): string =>
  (process.env.CLIENT_URL || 'http://localhost:3000').replace(/\/$/, '');

const buildClientUrl = (path: string): string => `${getClientBaseUrl()}${path}`;

const getCookieOptions = (req: Request) => ({
  expires: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
  httpOnly: true,
  secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
  sameSite: 'lax' as const,
});

const sanitizeUser = (user: any) => {
  const safeUser = typeof user.toObject === 'function' ? user.toObject() : { ...user };
  delete safeUser.googleId;
  delete safeUser.googleAccessToken;
  delete safeUser.googleRefreshToken;
  delete safeUser.googleTokenExpiry;
  delete safeUser.googleTokenScope;
  delete safeUser.__v;
  return safeUser;
};

const logSuccessfulLogin = async (
  userId: string,
  source: AuthSource,
  req: Request,
  details?: string
) => {
  await AuditLog.create({
    user: userId,
    action: 'User Login',
    details:
      details ||
      `User logged in successfully via ${source === 'google' ? 'Google OAuth' : 'Mock Login'}`,
    ipAddress: req.ip || req.socket.remoteAddress,
  });
};

const sendTokenResponse = async (
  user: any,
  statusCode: number,
  req: Request,
  res: Response,
  source: AuthSource
) => {
  const token = signToken(user._id);
  res.cookie('jwt', token, getCookieOptions(req));
  await logSuccessfulLogin(user._id.toString(), source, req);

  res.status(statusCode).json({
    success: true,
    token,
    data: {
      user: sanitizeUser(user),
    },
  });
};

export const googleCallback = async (req: Request, res: Response) => {
  try {
    if (!req.user) {
      return res.redirect(buildClientUrl('/login?error=auth_failed'));
    }

    const token = signToken((req.user as any)._id);
    res.cookie('jwt', token, getCookieOptions(req));
    await logSuccessfulLogin(
      (req.user as any)._id.toString(),
      'google',
      req,
      'User logged in successfully via Google OAuth callback'
    );

    res.redirect(
      buildClientUrl(`/login-callback?token=${encodeURIComponent(token)}`)
    );
  } catch (error: any) {
    console.error('Google Callback Error:', error);
    res.redirect(buildClientUrl('/login?error=server_error'));
  }
};

export const mockLogin = async (req: Request, res: Response) => {
  try {
    const { email, name, role } = req.body;

    if (!email || !name || !role) {
      return res.status(400).json({
        success: false,
        message: 'Please provide email, name, and role (teacher/candidate) for mock login.',
      });
    }

    if (role !== 'teacher' && role !== 'candidate') {
      return res.status(400).json({
        success: false,
        message: 'Invalid role. Must be either teacher or candidate.',
      });
    }

    let user = await User.findOne({ email: email.toLowerCase() });

    if (user) {
     
      user.lastLogin = new Date();
    
      user.role = role;
      user.googleAccessToken = 'mock_access_token';
      await user.save();
    } else {
   
      user = await User.create({
        name,
        email: email.toLowerCase(),
        role,
        lastLogin: new Date(),
        avatar: `https://ui-avatars.com/api/?name=${encodeURIComponent(name)}&background=random`,
        googleAccessToken: 'mock_access_token',
      });
    }

    await sendTokenResponse(user, 200, req, res, 'mock');
  } catch (error: any) {
    console.error('Mock Login Error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error during mock login setup.',
    });
  }
};

export const getMe = async (req: Request | any, res: Response) => {
  try {
    res.status(200).json({
      success: true,
      data: {
        user: sanitizeUser(req.user),
      },
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: 'Server error retrieving profile details.',
    });
  }
};

export const logout = async (req: Request, res: Response) => {
  res.clearCookie('jwt', {
    httpOnly: true,
    secure: req.secure || req.headers['x-forwarded-proto'] === 'https',
    sameSite: 'lax',
  });

  res.status(200).json({
    success: true,
    message: 'Logged out successfully.',
  });
};
