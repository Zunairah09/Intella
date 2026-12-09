import { NextFunction, Request, Response } from 'express';
import { AssignmentStatus } from '@prisma/client';
import { prisma } from '../config/prisma';
import { sendSuccess } from '../utils/response';
import { ForbiddenError, NotFoundError } from '../utils/errors';

const PUBLISHED_STATUSES: AssignmentStatus[] = [
  AssignmentStatus.PUBLISHED,
  AssignmentStatus.IN_PROGRESS,
  AssignmentStatus.SUBMITTED,
  AssignmentStatus.UNDER_REVIEW,
  AssignmentStatus.GRADED,
];

export async function listMyAssignments(req: Request, res: Response, next: NextFunction) {
  try {
    const studentId = req.user!.id;

    const targets = await prisma.assignmentTarget.findMany({
      where: {
        studentId,
        assignment: {
          status: { in: PUBLISHED_STATUSES },
        },
      },
      include: {
        assignment: {
          include: {
            subject: { select: { id: true, code: true, title: true } },
            chapter: { select: { id: true, title: true } },
            topic: { select: { id: true, title: true } },
            questionSets: {
              where: { studentId },
              select: { id: true, status: true, generationSource: true },
            },
            submissions: {
              where: { studentId },
              include: {
                evaluation: {
                  select: {
                    id: true,
                    totalMarksAwarded: true,
                    maxMarks: true,
                    overallFeedback: true,
                    isReleased: true,
                    evaluatedAt: true,
                  },
                },
              },
            },
          },
        },
      },
      orderBy: { assignment: { deadline: 'asc' } },
    });

    const formatted = targets.map((t) => {
      const a = t.assignment;
      const submission = a.submissions[0] || null;
      return {
        id: a.id,
        title: a.title,
        instructions: a.instructions,
        difficulty: a.difficulty,
        totalMarks: a.totalMarks,
        deadline: a.deadline,
        status: a.status,
        publishedAt: a.publishedAt,
        subject: a.subject,
        chapter: a.chapter,
        topic: a.topic,
        learningObjectives: a.learningObjectives,
        questionSetId: a.questionSets[0]?.id || null,
        submission: submission
          ? {
              id: submission.id,
              status: submission.status,
              submittedAt: submission.submittedAt,
              lastSavedAt: submission.lastSavedAt,
              evaluation: submission.evaluation?.isReleased ? submission.evaluation : null,
            }
          : null,
      };
    });

    return sendSuccess(res, formatted);
  } catch (err) {
    return next(err);
  }
}

export async function getMyAssignmentDetail(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const studentId = req.user!.id;

    const assignment = await prisma.assignment.findUnique({
      where: { id },
      include: {
        subject: { select: { id: true, code: true, title: true } },
        chapter: { select: { id: true, title: true } },
        topic: { select: { id: true, title: true } },
        materials: {
          include: {
            material: {
              select: {
                id: true,
                title: true,
                description: true,
                type: true,
                isApproved: true,
                fileName: true,
              },
            },
          },
        },
        targetStudents: { where: { studentId } },
      },
    });

    if (!assignment) {
      return next(new NotFoundError('Assignment not found'));
    }

    if (!PUBLISHED_STATUSES.includes(assignment.status)) {
      return next(new ForbiddenError('This assignment has not been published yet'));
    }

    if (assignment.targetStudents.length === 0) {
      return next(new ForbiddenError('You are not assigned to this assignment'));
    }

    const questionSet = await prisma.studentQuestionSet.findUnique({
      where: {
        assignmentId_studentId: {
          assignmentId: id,
          studentId,
        },
      },
      include: {
        questions: {
          orderBy: { orderIndex: 'asc' },
          select: {
            id: true,
            questionType: true,
            promptText: true,
            learningObjective: true,
            marks: true,
            orderIndex: true,
          },
        },
      },
    });

    if (!questionSet) {
      return next(new NotFoundError('Personalized question set not found for your account'));
    }

    const submission = await prisma.submission.findUnique({
      where: {
        assignmentId_studentId: {
          assignmentId: id,
          studentId,
        },
      },
      include: {
        answers: true,
        evaluation: true,
      },
    });

    return sendSuccess(res, {
      id: assignment.id,
      title: assignment.title,
      instructions: assignment.instructions,
      difficulty: assignment.difficulty,
      totalMarks: assignment.totalMarks,
      deadline: assignment.deadline,
      status: assignment.status,
      subject: assignment.subject,
      chapter: assignment.chapter,
      topic: assignment.topic,
      learningObjectives: assignment.learningObjectives,
      materials: assignment.materials.map((m) => m.material).filter((m) => m.isApproved),
      questionSet,
      submission: submission
        ? {
            ...submission,
            evaluation: submission.evaluation?.isReleased ? submission.evaluation : null,
          }
        : null,
    });
  } catch (err) {
    return next(err);
  }
}
