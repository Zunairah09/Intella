import { NextFunction, Request, Response } from 'express';
import { AccountStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { hashPassword, verifyPassword } from '../utils/password';
import { signAccessToken } from '../utils/jwt';
import { sendSuccess } from '../utils/response';
import { AppError, UnauthorizedError, ValidationError } from '../utils/errors';

export async function register(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password, fullName, role, studentCode, classYear, department } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return next(new AppError('An account with this email already exists', 409, 'EMAIL_EXISTS'));
    }

    const passwordHash = await hashPassword(password);
    const assignedRole = role === UserRole.FACULTY ? UserRole.FACULTY : UserRole.STUDENT;

    const user = await prisma.user.create({
      data: {
        email,
        passwordHash,
        fullName,
        role: assignedRole,
        studentCode: assignedRole === UserRole.STUDENT ? studentCode || `INT-${Date.now().toString().slice(-6)}` : null,
        classYear: classYear || null,
        department: department || null,
      },
      select: {
        id: true,
        email: true,
        fullName: true,
        role: true,
        studentCode: true,
        classYear: true,
        department: true,
        status: true,
        createdAt: true,
      },
    });

    const token = signAccessToken({ userId: user.id, role: user.role, email: user.email });
    return sendSuccess(res, { user, token }, 201, 'Registration successful');
  } catch (err) {
    return next(err);
  }
}

export async function login(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password } = req.body;

    const user = await prisma.user.findUnique({ where: { email } });
    if (!user) {
      return next(new UnauthorizedError('Invalid email or password'));
    }

    if (user.status !== AccountStatus.ACTIVE) {
      return next(new UnauthorizedError('Your account is currently inactive. Contact faculty or support.'));
    }

    const valid = await verifyPassword(password, user.passwordHash);
    if (!valid) {
      return next(new UnauthorizedError('Invalid email or password'));
    }

    const token = signAccessToken({ userId: user.id, role: user.role, email: user.email });
    return sendSuccess(
      res,
      {
        user: {
          id: user.id,
          email: user.email,
          fullName: user.fullName,
          role: user.role,
          studentCode: user.studentCode,
          classYear: user.classYear,
          department: user.department,
          status: user.status,
        },
        token,
      },
      200,
      'Login successful'
    );
  } catch (err) {
    return next(err);
  }
}

export async function logout(_req: Request, res: Response) {
  return sendSuccess(res, { loggedOut: true }, 200, 'Logged out successfully');
}

export async function getCurrentUser(req: Request, res: Response) {
  return sendSuccess(res, { user: req.user });
}

export async function updateCurrentUser(req: Request, res: Response, next: NextFunction) {
  try {
    const userId = req.user!.id;
    const { fullName, classYear, department, currentPassword, newPassword } = req.body;

    const updateData: Record<string, unknown> = {};
    if (fullName !== undefined) updateData.fullName = fullName;
    if (classYear !== undefined) updateData.classYear = classYear;
    if (department !== undefined) updateData.department = department;

    if (newPassword) {
      if (!currentPassword) {
        return next(new ValidationError('Current password is required to set a new password'));
      }
      const existing = await prisma.user.findUnique({ where: { id: userId } });
      if (!existing || !(await verifyPassword(currentPassword, existing.passwordHash))) {
        return next(new UnauthorizedError('Current password is incorrect'));
      }
      updateData.passwordHash = await hashPassword(newPassword);
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: updateData,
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

    return sendSuccess(res, { user: updated }, 200, 'Profile updated');
  } catch (err) {
    return next(err);
  }
}
