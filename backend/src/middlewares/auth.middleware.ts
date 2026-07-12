import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import User, { IUser } from '../models/User';

declare global {
  namespace Express {
    interface User extends IUser {}
  }
}

type JwtPayload = {
  id: string;
  iat?: number;
  exp?: number;
};

export type AuthenticatedRequest = Request & {
  user?: IUser;
};

const extractBearerToken = (authorizationHeader?: string): string | undefined => {
  if (!authorizationHeader || !authorizationHeader.startsWith('Bearer ')) {
    return undefined;
  }

  return authorizationHeader.split(' ')[1];
};

const extractCookieToken = (cookieHeader?: string): string | undefined => {
  if (!cookieHeader) {
    return undefined;
  }

  const cookiePairs = cookieHeader.split(';').map((part) => part.trim());
  const jwtCookie = cookiePairs.find((part) => part.startsWith('jwt='));
  if (!jwtCookie) {
    return undefined;
  }

  return decodeURIComponent(jwtCookie.slice(4));
};

const getRequestToken = (req: Request): string | undefined =>
  extractBearerToken(req.headers.authorization) || extractCookieToken(req.headers.cookie);

export const protect = async (
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const token = getRequestToken(req);

    if (!token) {
      res.status(401).json({
        success: false,
        message: 'Authentication required. Provide a Bearer token or valid login cookie.',
      });
      return;
    }

    const decoded = jwt.verify(
      token,
      process.env.JWT_SECRET || 'super_secret_jwt_key_123!'
    ) as JwtPayload;

    const currentUser = await User.findById(decoded.id);
    if (!currentUser) {
      res.status(401).json({
        success: false,
        message: 'The user for this token no longer exists.',
      });
      return;
    }

    req.user = currentUser;
    next();
  } catch (error) {
    res.status(401).json({
      success: false,
      message: 'Invalid or expired authentication token.',
    });
  }
};

export const restrictTo = (...roles: ('teacher' | 'candidate')[]) => {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user || !roles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        message: 'Forbidden. You do not have permission to perform this action.',
      });
      return;
    }
    next();
  };
};
