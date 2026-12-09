import { NextFunction, Request, Response } from 'express';
import { AssignmentStatus, QuestionSetStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { sendSuccess } from '../utils/response';
import { AppError, ForbiddenError, NotFoundError, ValidationError } from '../utils/errors';
import { generateQuestionSetsForAssignment, regenerateSinglePersonalizedQuestion } from '../services/questionGen.service';
import { createNotificationsForUsers } from '../services/notification.service';
import { recordAuditLog } from '../middleware/audit';

export async function createAssignment(req: Request, res: Response, next: NextFunction) {
  try {
    const {
      title,
      instructions,
      subjectId,
      chapterId,
      topicId,
      learningObjectives,
      materialIds,
      difficulty,
      totalMarks,
      deadline,
      targetStudentIds,
      questions,
      saveAsDraft,
    } = req.body;

    const subject = await prisma.subject.findUnique({ where: { id: subjectId } });
    if (!subject) return next(new NotFoundError('Subject not found'));
    if (subject.facultyId !== req.user!.id) return next(new ForbiddenError('You do not manage this subject'));

    const questionSum = questions.reduce((sum: number, q: { marks: number }) => sum + q.marks, 0);
    if (questionSum !== totalMarks) {
      return next(
        new ValidationError(`Total question marks (${questionSum}) must equal configured total marks (${totalMarks})`)
      );
    }

    const approvedMaterials = await prisma.studyMaterial.findMany({
      where: {
        id: { in: materialIds },
        subjectId,
        isApproved: true,
      },
    });
    if (approvedMaterials.length === 0) {
      return next(new ValidationError('At least one faculty-approved study material from this subject is required'));
    }

    const assignment = await prisma.$transaction(async (tx) => {
      const created = await tx.assignment.create({
        data: {
          title,
          instructions,
          subjectId,
          chapterId: chapterId || null,
          topicId: topicId || null,
          learningObjectives,
          difficulty,
          totalMarks,
          deadline: new Date(deadline),
          status: saveAsDraft ? AssignmentStatus.DRAFT : AssignmentStatus.PENDING_APPROVAL,
          facultyId: req.user!.id,
        },
      });

      await tx.assignmentMaterial.createMany({
        data: approvedMaterials.map((m) => ({
          assignmentId: created.id,
          materialId: m.id,
        })),
      });

      await tx.assignmentTarget.createMany({
        data: targetStudentIds.map((studentId: string) => ({
          assignmentId: created.id,
          studentId,
        })),
      });

      await tx.assignmentQuestion.createMany({
        data: questions.map((q: { questionType: any; marks: number; orderIndex?: number; promptHint?: string }, idx: number) => ({
          assignmentId: created.id,
          questionType: q.questionType,
          marks: q.marks,
          orderIndex: q.orderIndex ?? idx + 1,
          promptHint: q.promptHint || null,
        })),
      });

      return tx.assignment.findUnique({
        where: { id: created.id },
        include: {
          subject: { select: { id: true, code: true, title: true } },
          chapter: { select: { id: true, title: true } },
          topic: { select: { id: true, title: true } },
          questions: { orderBy: { orderIndex: 'asc' } },
          targetStudents: { include: { student: { select: { id: true, fullName: true, studentCode: true } } } },
          materials: { include: { material: { select: { id: true, title: true, type: true } } } },
        },
      });
    });

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'CREATE_ASSIGNMENT',
      entityType: 'Assignment',
      entityId: assignment!.id,
      metadata: { title, status: assignment!.status, totalMarks },
    });

    return sendSuccess(res, assignment, 201, saveAsDraft ? 'Assignment saved as draft' : 'Assignment created');
  } catch (err) {
    return next(err);
  }
}

export async function listAssignments(req: Request, res: Response, next: NextFunction) {
  try {
    const subjectId = req.query.subjectId as string | undefined;
    const status = req.query.status as AssignmentStatus | undefined;

    const assignments = await prisma.assignment.findMany({
      where: {
        facultyId: req.user!.id,
        ...(subjectId ? { subjectId } : {}),
        ...(status ? { status } : {}),
      },
      include: {
        subject: { select: { id: true, code: true, title: true } },
        chapter: { select: { id: true, title: true } },
        topic: { select: { id: true, title: true } },
        _count: {
          select: {
            targetStudents: true,
            questionSets: true,
            submissions: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return sendSuccess(res, assignments);
  } catch (err) {
    return next(err);
  }
}

export async function getAssignmentById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        subject: { select: { id: true, code: true, title: true } },
        chapter: { select: { id: true, title: true } },
        topic: { select: { id: true, title: true } },
        questions: { orderBy: { orderIndex: 'asc' } },
        materials: { include: { material: true } },
        targetStudents: {
          include: {
            student: { select: { id: true, fullName: true, email: true, studentCode: true, classYear: true } },
          },
        },
        questionSets: {
          include: {
            student: { select: { id: true, fullName: true, email: true, studentCode: true } },
            questions: { orderBy: { orderIndex: 'asc' } },
          },
        },
        submissions: {
          include: {
            student: { select: { id: true, fullName: true, studentCode: true } },
            evaluation: true,
            aiFlags: true,
          },
        },
      },
    });

    if (!assignment) return next(new NotFoundError('Assignment not found'));
    if (assignment.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    return sendSuccess(res, assignment);
  } catch (err) {
    return next(err);
  }
}

export async function updateAssignment(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const existing = await prisma.assignment.findUnique({ where: { id } });
    if (!existing) return next(new NotFoundError('Assignment not found'));
    if (existing.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    const { title, instructions, difficulty, totalMarks, deadline, learningObjectives, saveAsDraft } = req.body;

    const updated = await prisma.assignment.update({
      where: { id },
      data: {
        ...(title !== undefined ? { title } : {}),
        ...(instructions !== undefined ? { instructions } : {}),
        ...(difficulty !== undefined ? { difficulty } : {}),
        ...(totalMarks !== undefined ? { totalMarks } : {}),
        ...(deadline !== undefined ? { deadline: new Date(deadline) } : {}),
        ...(learningObjectives !== undefined ? { learningObjectives } : {}),
        ...(saveAsDraft !== undefined
          ? { status: saveAsDraft ? AssignmentStatus.DRAFT : existing.status }
          : {}),
      },
    });

    return sendSuccess(res, updated, 200, 'Assignment updated');
  } catch (err) {
    return next(err);
  }
}

export async function generateQuestions(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const sets = await generateQuestionSetsForAssignment(id, req.user!.id);

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'GENERATE_PERSONALIZED_QUESTIONS',
      entityType: 'Assignment',
      entityId: id,
      metadata: { questionSetsCount: sets.length },
    });

    return sendSuccess(res, sets, 200, `Generated personalized question sets for ${sets.length} student(s)`);
  } catch (err) {
    return next(err);
  }
}

export async function getAssignmentQuestionSets(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const assignment = await prisma.assignment.findUnique({ where: { id } });
    if (!assignment) return next(new NotFoundError('Assignment not found'));
    if (assignment.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    const sets = await prisma.studentQuestionSet.findMany({
      where: { assignmentId: id },
      include: {
        student: { select: { id: true, fullName: true, email: true, studentCode: true, classYear: true } },
        questions: { orderBy: { orderIndex: 'asc' } },
      },
      orderBy: { student: { fullName: 'asc' } },
    });

    return sendSuccess(res, sets);
  } catch (err) {
    return next(err);
  }
}

export async function updatePersonalizedQuestion(req: Request, res: Response, next: NextFunction) {
  try {
    const { questionId } = req.params;
    const question = await prisma.personalizedQuestion.findUnique({
      where: { id: questionId },
      include: { questionSet: { include: { assignment: true } } },
    });

    if (!question) return next(new NotFoundError('Question not found'));
    if (question.questionSet.assignment.facultyId !== req.user!.id) {
      return next(new ForbiddenError('Unauthorized'));
    }

    const updated = await prisma.personalizedQuestion.update({
      where: { id: questionId },
      data: {
        ...req.body,
        isEditedByFaculty: true,
      },
    });

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'EDIT_PERSONALIZED_QUESTION',
      entityType: 'PersonalizedQuestion',
      entityId: questionId,
    });

    return sendSuccess(res, updated, 200, 'Question updated');
  } catch (err) {
    return next(err);
  }
}

export async function regeneratePersonalizedQuestionHandler(req: Request, res: Response, next: NextFunction) {
  try {
    const { questionId } = req.params;
    const updated = await regenerateSinglePersonalizedQuestion(questionId, req.user!.id);

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'REGENERATE_PERSONALIZED_QUESTION',
      entityType: 'PersonalizedQuestion',
      entityId: questionId,
    });

    return sendSuccess(res, updated, 200, 'Question regenerated');
  } catch (err) {
    return next(err);
  }
}

export async function deletePersonalizedQuestion(req: Request, res: Response, next: NextFunction) {
  try {
    const { questionId } = req.params;
    const question = await prisma.personalizedQuestion.findUnique({
      where: { id: questionId },
      include: { questionSet: { include: { assignment: true } } },
    });

    if (!question) return next(new NotFoundError('Question not found'));
    if (question.questionSet.assignment.facultyId !== req.user!.id) {
      return next(new ForbiddenError('Unauthorized'));
    }

    await prisma.personalizedQuestion.delete({ where: { id: questionId } });
    return sendSuccess(res, { deleted: true }, 200, 'Question removed');
  } catch (err) {
    return next(err);
  }
}

export async function approveAssignment(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: { questionSets: { include: { questions: true } } },
    });

    if (!assignment) return next(new NotFoundError('Assignment not found'));
    if (assignment.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));
    if (assignment.questionSets.length === 0) {
      return next(new AppError('Generate personalized question sets before approving', 400, 'NO_QUESTION_SETS'));
    }

    for (const qs of assignment.questionSets) {
      const sum = qs.questions.reduce((acc, q) => acc + q.marks, 0);
      if (sum !== assignment.totalMarks) {
        return next(
          new ValidationError(
            `Student question set marks (${sum}) do not match assignment total marks (${assignment.totalMarks}). Adjust question marks before approving.`
          )
        );
      }
    }

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      await tx.studentQuestionSet.updateMany({
        where: { assignmentId: id },
        data: { status: QuestionSetStatus.APPROVED, approvedAt: now },
      });

      return tx.assignment.update({
        where: { id },
        data: { status: AssignmentStatus.APPROVED, approvedAt: now },
      });
    });

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'APPROVE_ASSIGNMENT',
      entityType: 'Assignment',
      entityId: id,
    });

    return sendSuccess(res, updated, 200, 'Assignment approved');
  } catch (err) {
    return next(err);
  }
}

export async function publishAssignment(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        targetStudents: true,
        questionSets: true,
      },
    });

    if (!assignment) return next(new NotFoundError('Assignment not found'));
    if (assignment.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));
    if (!assignment.approvedAt && assignment.status !== AssignmentStatus.APPROVED) {
      return next(new AppError('Assignment must be approved by faculty before publishing', 400, 'NOT_APPROVED'));
    }

    const now = new Date();
    const updated = await prisma.$transaction(async (tx) => {
      await tx.studentQuestionSet.updateMany({
        where: { assignmentId: id },
        data: { status: QuestionSetStatus.PUBLISHED },
      });

      return tx.assignment.update({
        where: { id },
        data: { status: AssignmentStatus.PUBLISHED, publishedAt: now },
      });
    });

    await createNotificationsForUsers(
      assignment.targetStudents.map((t) => t.studentId),
      {
        type: 'NEW_ASSIGNMENT',
        title: `New Assignment: ${assignment.title}`,
        message: `Your personalized assignment has been published. Deadline: ${assignment.deadline.toLocaleDateString()}.`,
        link: `/student/assignments/${assignment.id}`,
      }
    );

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'PUBLISH_ASSIGNMENT',
      entityType: 'Assignment',
      entityId: id,
    });

    return sendSuccess(res, updated, 200, 'Assignment published to students');
  } catch (err) {
    return next(err);
  }
}
