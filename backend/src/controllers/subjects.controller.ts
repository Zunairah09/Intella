import { NextFunction, Request, Response } from 'express';
import { UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { sendSuccess } from '../utils/response';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { recordAuditLog } from '../middleware/audit';

export async function listSubjects(req: Request, res: Response, next: NextFunction) {
  try {
    const user = req.user!;

    const subjects = await prisma.subject.findMany({
      where:
        user.role === UserRole.FACULTY
          ? { facultyId: user.id }
          : { enrollments: { some: { studentId: user.id } } },
      include: {
        faculty: { select: { id: true, fullName: true, email: true } },
        _count: {
          select: {
            chapters: true,
            enrollments: true,
            materials: true,
            assignments: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, subjects);
  } catch (err) {
    return next(err);
  }
}

export async function createSubject(req: Request, res: Response, next: NextFunction) {
  try {
    const { code, title, description } = req.body;
    const subject = await prisma.subject.create({
      data: {
        code,
        title,
        description: description || null,
        facultyId: req.user!.id,
      },
    });

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'CREATE_SUBJECT',
      entityType: 'Subject',
      entityId: subject.id,
      metadata: { code: subject.code, title: subject.title },
    });

    return sendSuccess(res, subject, 201, 'Subject created successfully');
  } catch (err) {
    return next(err);
  }
}

export async function getSubjectById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const user = req.user!;

    const subject = await prisma.subject.findUnique({
      where: { id },
      include: {
        faculty: { select: { id: true, fullName: true, email: true } },
        chapters: {
          orderBy: { orderIndex: 'asc' },
          include: {
            topics: { orderBy: { orderIndex: 'asc' } },
          },
        },
        enrollments: {
          include: {
            student: {
              select: { id: true, fullName: true, email: true, studentCode: true, classYear: true, status: true },
            },
          },
        },
        materials: {
          where: user.role === UserRole.STUDENT ? { isApproved: true } : undefined,
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!subject) {
      return next(new NotFoundError('Subject not found'));
    }

    if (user.role === UserRole.FACULTY && subject.facultyId !== user.id) {
      return next(new ForbiddenError('You do not manage this subject'));
    }
    if (user.role === UserRole.STUDENT && !subject.enrollments.some((e) => e.studentId === user.id)) {
      return next(new ForbiddenError('You are not enrolled in this subject'));
    }

    return sendSuccess(res, subject);
  } catch (err) {
    return next(err);
  }
}

export async function updateSubject(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const existing = await prisma.subject.findUnique({ where: { id } });
    if (!existing) return next(new NotFoundError('Subject not found'));
    if (existing.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    const updated = await prisma.subject.update({
      where: { id },
      data: req.body,
    });

    return sendSuccess(res, updated, 200, 'Subject updated');
  } catch (err) {
    return next(err);
  }
}

export async function deleteSubject(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const existing = await prisma.subject.findUnique({ where: { id } });
    if (!existing) return next(new NotFoundError('Subject not found'));
    if (existing.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    await prisma.subject.delete({ where: { id } });
    return sendSuccess(res, { deleted: true }, 200, 'Subject deleted');
  } catch (err) {
    return next(err);
  }
}

export async function getSubjectStructure(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const user = req.user!;

    const subject = await prisma.subject.findUnique({
      where: { id },
      include: {
        enrollments: { select: { studentId: true } },
        chapters: {
          orderBy: { orderIndex: 'asc' },
          include: {
            topics: {
              orderBy: { orderIndex: 'asc' },
              include: {
                materials: {
                  where: user.role === UserRole.STUDENT ? { isApproved: true } : undefined,
                  select: { id: true, title: true, type: true, isApproved: true },
                },
              },
            },
          },
        },
      },
    });

    if (!subject) return next(new NotFoundError('Subject not found'));
    if (user.role === UserRole.FACULTY && subject.facultyId !== user.id) {
      return next(new ForbiddenError('Unauthorized'));
    }
    if (user.role === UserRole.STUDENT && !subject.enrollments.some((e) => e.studentId === user.id)) {
      return next(new ForbiddenError('You are not enrolled in this subject'));
    }

    return sendSuccess(res, subject);
  } catch (err) {
    return next(err);
  }
}

export async function createChapter(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: subjectId } = req.params;
    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject) return next(new NotFoundError('Subject not found'));
    if (subject.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    const existingCount = await prisma.chapter.count({ where: { subjectId } });
    const chapter = await prisma.chapter.create({
      data: {
        subjectId,
        title: req.body.title,
        description: req.body.description || null,
        orderIndex: req.body.orderIndex ?? existingCount + 1,
      },
    });

    return sendSuccess(res, chapter, 201, 'Chapter created');
  } catch (err) {
    return next(err);
  }
}

export async function createTopic(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: chapterId } = req.params;
    const chapter = await prisma.chapter.findUnique({
      where: { id: chapterId },
      include: { subject: true },
    });
    if (!chapter) return next(new NotFoundError('Chapter not found'));
    if (chapter.subject.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    const existingCount = await prisma.topic.count({ where: { chapterId } });
    const topic = await prisma.topic.create({
      data: {
        chapterId,
        title: req.body.title,
        description: req.body.description || null,
        learningObjectives: req.body.learningObjectives,
        orderIndex: req.body.orderIndex ?? existingCount + 1,
      },
    });

    return sendSuccess(res, topic, 201, 'Topic created');
  } catch (err) {
    return next(err);
  }
}

export async function assignStudentsToSubject(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: subjectId } = req.params;
    const { studentIds } = req.body as { studentIds: string[] };

    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject) return next(new NotFoundError('Subject not found'));
    if (subject.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    await prisma.$transaction(async (tx) => {
      await tx.enrollment.deleteMany({ where: { subjectId } });
      if (studentIds.length > 0) {
        await tx.enrollment.createMany({
          data: studentIds.map((studentId) => ({ subjectId, studentId })),
          skipDuplicates: true,
        });
      }
    });

    return sendSuccess(res, { subjectId, enrolledCount: studentIds.length }, 200, 'Subject enrollments updated');
  } catch (err) {
    return next(err);
  }
}
