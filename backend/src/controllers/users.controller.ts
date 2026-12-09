import { NextFunction, Request, Response } from 'express';
import { AccountStatus, Prisma, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { hashPassword } from '../utils/password';
import { sendSuccess } from '../utils/response';
import { AppError, NotFoundError } from '../utils/errors';
import { calculateStudentProgress } from '../services/progress.service';
import { recordAuditLog } from '../middleware/audit';

export async function listUsers(req: Request, res: Response, next: NextFunction) {
  try {
    const role = req.query.role as UserRole | undefined;
    const status = req.query.status as AccountStatus | undefined;
    const search = (req.query.search as string | undefined)?.trim();
    const classYear = (req.query.classYear as string | undefined)?.trim();
    const subjectId = (req.query.subjectId as string | undefined)?.trim();
    const page = Math.max(1, Number(req.query.page || 1));
    const limit = Math.min(100, Math.max(1, Number(req.query.limit || 25)));

    const where: Prisma.UserWhereInput = {
      ...(role ? { role } : {}),
      ...(status ? { status } : {}),
      ...(classYear ? { classYear: { contains: classYear, mode: 'insensitive' } } : {}),
      ...(subjectId ? { enrollments: { some: { subjectId } } } : {}),
      ...(search
        ? {
            OR: [
              { fullName: { contains: search, mode: 'insensitive' } },
              { email: { contains: search, mode: 'insensitive' } },
              { studentCode: { contains: search, mode: 'insensitive' } },
            ],
          }
        : {}),
    };

    const [users, total] = await Promise.all([
      prisma.user.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: 'desc' },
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
          enrollments: {
            include: {
              subject: { select: { id: true, code: true, title: true } },
            },
          },
        },
      }),
      prisma.user.count({ where }),
    ]);

    return sendSuccess(res, users, 200, undefined, {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    });
  } catch (err) {
    return next(err);
  }
}

export async function createUser(req: Request, res: Response, next: NextFunction) {
  try {
    const { email, password, fullName, role, studentCode, classYear, department, status, subjectIds } = req.body;

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return next(new AppError('A user with this email already exists', 409, 'EMAIL_EXISTS'));
    }

    const passwordHash = await hashPassword(password);

    const created = await prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email,
          passwordHash,
          fullName,
          role: role || UserRole.STUDENT,
          studentCode: studentCode || (role === UserRole.STUDENT ? `INT-${Date.now().toString().slice(-6)}` : null),
          classYear: classYear || null,
          department: department || null,
          status: status || AccountStatus.ACTIVE,
        },
      });

      if (subjectIds && subjectIds.length > 0 && user.role === UserRole.STUDENT) {
        await tx.enrollment.createMany({
          data: subjectIds.map((subjectId: string) => ({
            studentId: user.id,
            subjectId,
          })),
          skipDuplicates: true,
        });
      }

      return tx.user.findUnique({
        where: { id: user.id },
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
          enrollments: {
            include: { subject: { select: { id: true, code: true, title: true } } },
          },
        },
      });
    });

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'CREATE_USER',
      entityType: 'User',
      entityId: created!.id,
      metadata: { email: created!.email, role: created!.role },
    });

    return sendSuccess(res, created, 201, 'Student account created successfully');
  } catch (err) {
    return next(err);
  }
}

export async function getUserById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const user = await prisma.user.findUnique({
      where: { id },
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
        enrollments: {
          include: {
            subject: { select: { id: true, code: true, title: true } },
          },
        },
        submissions: {
          include: {
            assignment: {
              select: {
                id: true,
                title: true,
                totalMarks: true,
                deadline: true,
                subject: { select: { code: true, title: true } },
              },
            },
            evaluation: true,
          },
          orderBy: { updatedAt: 'desc' },
        },
      },
    });

    if (!user) {
      return next(new NotFoundError('User not found'));
    }

    const progress = user.role === UserRole.STUDENT ? await calculateStudentProgress(user.id) : null;

    return sendSuccess(res, { ...user, progress });
  } catch (err) {
    return next(err);
  }
}

export async function updateUser(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const { email, fullName, studentCode, classYear, department, status, password, subjectIds } = req.body;

    const existing = await prisma.user.findUnique({ where: { id } });
    if (!existing) {
      return next(new NotFoundError('User not found'));
    }

    const updateData: Prisma.UserUpdateInput = {};
    if (email !== undefined) updateData.email = email;
    if (fullName !== undefined) updateData.fullName = fullName;
    if (studentCode !== undefined) updateData.studentCode = studentCode;
    if (classYear !== undefined) updateData.classYear = classYear;
    if (department !== undefined) updateData.department = department;
    if (status !== undefined) updateData.status = status;
    if (password) updateData.passwordHash = await hashPassword(password);

    const updated = await prisma.$transaction(async (tx) => {
      await tx.user.update({ where: { id }, data: updateData });

      if (subjectIds !== undefined && existing.role === UserRole.STUDENT) {
        await tx.enrollment.deleteMany({ where: { studentId: id } });
        if (subjectIds.length > 0) {
          await tx.enrollment.createMany({
            data: subjectIds.map((subjectId: string) => ({ studentId: id, subjectId })),
            skipDuplicates: true,
          });
        }
      }

      return tx.user.findUnique({
        where: { id },
        select: {
          id: true,
          email: true,
          fullName: true,
          role: true,
          studentCode: true,
          classYear: true,
          department: true,
          status: true,
          enrollments: {
            include: { subject: { select: { id: true, code: true, title: true } } },
          },
        },
      });
    });

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'UPDATE_USER',
      entityType: 'User',
      entityId: id,
    });

    return sendSuccess(res, updated, 200, 'User updated successfully');
  } catch (err) {
    return next(err);
  }
}

export async function deleteUser(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    if (id === req.user!.id) {
      return next(new AppError('You cannot delete your own account', 400, 'CANNOT_DELETE_SELF'));
    }

    await prisma.user.delete({ where: { id } });
    await recordAuditLog({
      actorId: req.user!.id,
      action: 'DELETE_USER',
      entityType: 'User',
      entityId: id,
    });

    return sendSuccess(res, { deleted: true }, 200, 'User deleted');
  } catch (err) {
    return next(err);
  }
}
