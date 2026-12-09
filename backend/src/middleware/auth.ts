import { NextFunction, Request, Response } from 'express';
import { AccountStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { verifyAccessToken } from '../utils/jwt';
import { ForbiddenError, UnauthorizedError } from '../utils/errors';

export interface AuthenticatedUser {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  studentCode: string | null;
  classYear: string | null;
  department: string | null;
  status: AccountStatus;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    const authHeader = req.headers.authorization;
    const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7).trim() : null;

    if (!token) {
      return next(new UnauthorizedError('Missing or invalid authorization token'));
    }

    const decoded = verifyAccessToken(token);
    const user = await prisma.user.findUnique({
      where: { id: decoded.userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        studentCode: true,
        classYear: true,
        department: true,
        status: true,
      },
    });

    if (!user || user.status !== AccountStatus.ACTIVE) {
      return next(new UnauthorizedError('Account not found or inactive'));
    }

    req.user = user;
    return next();
  } catch {
    return next(new UnauthorizedError('Invalid or expired authentication token'));
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new UnauthorizedError());
    }
    if (!roles.includes(req.user.role)) {
      return next(new ForbiddenError(`Access restricted to ${roles.join(' or ')} role`));
    }
    return next();
  };
}
