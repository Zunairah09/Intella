import { NextFunction, Request, Response } from 'express';
import { AssignmentStatus, QuestionSetStatus, SubmissionStatus, UserRole } from '@prisma/client';
import { prisma } from '../config/prisma';
import { sendSuccess } from '../utils/response';
import { AppError, ForbiddenError, NotFoundError, ValidationError } from '../utils/errors';
import { scanSubmissionForAiSignals } from '../services/aiFlag.service';
import { createNotification } from '../services/notification.service';
import { recordAuditLog } from '../middleware/audit';

export async function saveDraft(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: assignmentId } = req.params;
    const studentId = req.user!.id;
    const { answers } = req.body as { answers: Array<{ personalizedQuestionId: string; answerText: string }> };

    const assignment = await prisma.assignment.findUnique({ where: { id: assignmentId } });
    if (!assignment) return next(new NotFoundError('Assignment not found'));

    const questionSet = await prisma.studentQuestionSet.findUnique({
      where: { assignmentId_studentId: { assignmentId, studentId } },
      include: { questions: true },
    });
    if (!questionSet) return next(new ForbiddenError('You do not have a question set for this assignment'));

    const validQuestionIds = new Set(questionSet.questions.map((q) => q.id));
    for (const ans of answers) {
      if (!validQuestionIds.has(ans.personalizedQuestionId)) {
        return next(new ForbiddenError('Cannot save answers for questions outside your assigned question set'));
      }
    }

    const existingSub = await prisma.submission.findUnique({
      where: { assignmentId_studentId: { assignmentId, studentId } },
    });

    if (
      existingSub &&
      existingSub.status !== SubmissionStatus.DRAFT &&
      existingSub.status !== SubmissionStatus.REOPENED
    ) {
      return next(new AppError('Cannot modify answers after submission unless reopened by faculty', 400, 'ALREADY_SUBMITTED'));
    }

    const submission = await prisma.$transaction(async (tx) => {
      const sub = existingSub
        ? await tx.submission.update({
            where: { id: existingSub.id },
            data: { lastSavedAt: new Date() },
          })
        : await tx.submission.create({
            data: {
              assignmentId,
              studentId,
              questionSetId: questionSet.id,
              status: SubmissionStatus.DRAFT,
              lastSavedAt: new Date(),
            },
          });

      for (const ans of answers) {
        await tx.submissionAnswer.upsert({
          where: {
            submissionId_personalizedQuestionId: {
              submissionId: sub.id,
              personalizedQuestionId: ans.personalizedQuestionId,
            },
          },
          update: { answerText: ans.answerText },
          create: {
            submissionId: sub.id,
            personalizedQuestionId: ans.personalizedQuestionId,
            answerText: ans.answerText,
          },
        });
      }

      return tx.submission.findUnique({
        where: { id: sub.id },
        include: { answers: true },
      });
    });

    return sendSuccess(res, submission, 200, 'Draft saved');
  } catch (err) {
    return next(err);
  }
}

export async function saveDraftBySubmissionId(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: submissionId } = req.params;
    const studentId = req.user!.id;

    const existing = await prisma.submission.findUnique({
      where: { id: submissionId },
      select: { assignmentId: true, studentId: true },
    });
    if (!existing) return next(new NotFoundError('Submission not found'));
    if (existing.studentId !== studentId) return next(new ForbiddenError('Unauthorized'));

    req.params.id = existing.assignmentId;
    return saveDraft(req, res, next);
  } catch (err) {
    return next(err);
  }
}

export async function submitAssignment(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: assignmentId } = req.params;
    const studentId = req.user!.id;
    const answers = (req.body?.answers || []) as Array<{ personalizedQuestionId: string; answerText: string }>;

    const assignment = await prisma.assignment.findUnique({
      where: { id: assignmentId },
      include: { subject: true },
    });
    if (!assignment) return next(new NotFoundError('Assignment not found'));

    if (
      assignment.status !== AssignmentStatus.PUBLISHED &&
      assignment.status !== AssignmentStatus.IN_PROGRESS &&
      assignment.status !== AssignmentStatus.SUBMITTED
    ) {
      return next(new AppError('This assignment is not accepting submissions', 400, 'ASSIGNMENT_NOT_OPEN'));
    }

    const existingSub = await prisma.submission.findUnique({
      where: { assignmentId_studentId: { assignmentId, studentId } },
    });

    // Deadline validation (allow if faculty explicitly reopened the submission)
    if (new Date() > new Date(assignment.deadline) && existingSub?.status !== SubmissionStatus.REOPENED) {
      return next(new AppError('The submission deadline for this assignment has passed', 400, 'DEADLINE_PASSED'));
    }

    if (
      existingSub &&
      existingSub.status !== SubmissionStatus.DRAFT &&
      existingSub.status !== SubmissionStatus.REOPENED
    ) {
      return next(new AppError('You have already submitted this assignment', 400, 'DUPLICATE_SUBMISSION'));
    }

    const questionSet = await prisma.studentQuestionSet.findUnique({
      where: { assignmentId_studentId: { assignmentId, studentId } },
      include: { questions: true },
    });
    if (!questionSet) return next(new ForbiddenError('No question set assigned to you'));

    const validQuestionIds = new Set(questionSet.questions.map((q) => q.id));
    for (const ans of answers) {
      if (!validQuestionIds.has(ans.personalizedQuestionId)) {
        return next(new ForbiddenError('Invalid question ID for your question set'));
      }
    }

    const now = new Date();
    const submission = await prisma.$transaction(async (tx) => {
      const sub = existingSub
        ? await tx.submission.update({
            where: { id: existingSub.id },
            data: { status: SubmissionStatus.SUBMITTED, submittedAt: now, lastSavedAt: now },
          })
        : await tx.submission.create({
            data: {
              assignmentId,
              studentId,
              questionSetId: questionSet.id,
              status: SubmissionStatus.SUBMITTED,
              submittedAt: now,
              lastSavedAt: now,
            },
          });

      for (const ans of answers) {
        await tx.submissionAnswer.upsert({
          where: {
            submissionId_personalizedQuestionId: {
              submissionId: sub.id,
              personalizedQuestionId: ans.personalizedQuestionId,
            },
          },
          update: { answerText: ans.answerText },
          create: {
            submissionId: sub.id,
            personalizedQuestionId: ans.personalizedQuestionId,
            answerText: ans.answerText,
          },
        });
      }

      await tx.studentQuestionSet.update({
        where: { id: questionSet.id },
        data: { status: QuestionSetStatus.SUBMITTED },
      });

      return tx.submission.findUnique({
        where: { id: sub.id },
        include: { answers: true },
      });
    });

    // Run neutral AI-use review scan (non-blocking indicator)
    const flagsCreated = await scanSubmissionForAiSignals(submission!.id);

    await createNotification({
      userId: assignment.facultyId,
      type: 'NEW_SUBMISSION',
      title: `New Submission: ${assignment.title}`,
      message: `${req.user!.fullName} submitted "${assignment.title}" (${assignment.subject.code})${flagsCreated > 0 ? ' — review signal attached' : ''}.`,
      link: `/faculty/submissions/${submission!.id}`,
    });

    await createNotification({
      userId: studentId,
      type: 'SUBMISSION_CONFIRMED',
      title: `Submission Confirmed: ${assignment.title}`,
      message: `Your submission for "${assignment.title}" was received at ${now.toLocaleString()}.`,
      link: `/student/assignments/${assignment.id}`,
    });

    return sendSuccess(res, submission, 201, 'Assignment submitted successfully');
  } catch (err) {
    return next(err);
  }
}

export async function getSubmissionById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const user = req.user!;

    const submission = await prisma.submission.findUnique({
      where: { id },
      include: {
        student: { select: { id: true, fullName: true, email: true, studentCode: true, classYear: true } },
        assignment: {
          include: {
            subject: { select: { id: true, code: true, title: true } },
            topic: { select: { id: true, title: true } },
          },
        },
        questionSet: {
          include: {
            questions: { orderBy: { orderIndex: 'asc' } },
          },
        },
        answers: true,
        evaluation: {
          include: {
            history: {
              include: { evaluator: { select: { id: true, fullName: true } } },
              orderBy: { createdAt: 'desc' },
            },
          },
        },
        aiFlags: {
          include: { reviewedBy: { select: { id: true, fullName: true } } },
          orderBy: { createdAt: 'desc' },
        },
      },
    });

    if (!submission) return next(new NotFoundError('Submission not found'));

    if (user.role === UserRole.STUDENT) {
      if (submission.studentId !== user.id) {
        return next(new ForbiddenError('You cannot view another student submission'));
      }
      // Hide AI flags & unreleased evaluations from students
      return sendSuccess(res, {
        ...submission,
        aiFlags: [],
        evaluation: submission.evaluation?.isReleased ? submission.evaluation : null,
      });
    }

    if (submission.assignment.facultyId !== user.id) {
      return next(new ForbiddenError('Unauthorized to view this submission'));
    }

    return sendSuccess(res, submission);
  } catch (err) {
    return next(err);
  }
}

export async function listFacultySubmissions(req: Request, res: Response, next: NextFunction) {
  try {
    const assignmentId = req.query.assignmentId as string | undefined;
    const status = req.query.status as SubmissionStatus | undefined;

    const submissions = await prisma.submission.findMany({
      where: {
        assignment: { facultyId: req.user!.id },
        status: status || { not: SubmissionStatus.DRAFT },
        ...(assignmentId ? { assignmentId } : {}),
      },
      include: {
        student: { select: { id: true, fullName: true, email: true, studentCode: true, classYear: true } },
        assignment: {
          select: {
            id: true,
            title: true,
            totalMarks: true,
            deadline: true,
            subject: { select: { id: true, code: true, title: true } },
          },
        },
        evaluation: true,
        aiFlags: true,
      },
      orderBy: { submittedAt: 'desc' },
    });

    return sendSuccess(res, submissions);
  } catch (err) {
    return next(err);
  }
}

export async function evaluateSubmission(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: submissionId } = req.params;
    const { totalMarksAwarded, overallFeedback, isReleased, questionFeedback, note } = req.body;

    const submission = await prisma.submission.findUnique({
      where: { id: submissionId },
      include: {
        assignment: true,
        evaluation: true,
      },
    });

    if (!submission) return next(new NotFoundError('Submission not found'));
    if (submission.assignment.facultyId !== req.user!.id) {
      return next(new ForbiddenError('Unauthorized to evaluate this submission'));
    }

    if (totalMarksAwarded > submission.assignment.totalMarks) {
      return next(
        new ValidationError(
          `Awarded marks (${totalMarksAwarded}) cannot exceed maximum assignment marks (${submission.assignment.totalMarks})`
        )
      );
    }

    if (questionFeedback && Array.isArray(questionFeedback)) {
      for (const qf of questionFeedback) {
        if (qf.marksAwarded > qf.maxMarks) {
          return next(
            new ValidationError(`Question marks (${qf.marksAwarded}) cannot exceed question max marks (${qf.maxMarks})`)
          );
        }
      }
    }

    const evaluation = await prisma.$transaction(async (tx) => {
      const previousMarks = submission.evaluation?.totalMarksAwarded ?? null;

      const evalRecord = await tx.evaluation.upsert({
        where: { submissionId },
        update: {
          evaluatorId: req.user!.id,
          totalMarksAwarded,
          maxMarks: submission.assignment.totalMarks,
          overallFeedback: overallFeedback ?? null,
          questionFeedbackJson: questionFeedback ?? undefined,
          isReleased: isReleased ?? true,
          evaluatedAt: new Date(),
        },
        create: {
          submissionId,
          evaluatorId: req.user!.id,
          totalMarksAwarded,
          maxMarks: submission.assignment.totalMarks,
          overallFeedback: overallFeedback ?? null,
          questionFeedbackJson: questionFeedback ?? undefined,
          isReleased: isReleased ?? true,
        },
      });

      await tx.evaluationHistory.create({
        data: {
          evaluationId: evalRecord.id,
          evaluatorId: req.user!.id,
          previousMarks,
          newMarks: totalMarksAwarded,
          feedback: overallFeedback ?? null,
          note: note || (previousMarks === null ? 'Initial faculty evaluation' : 'Updated faculty evaluation'),
        },
      });

      await tx.submission.update({
        where: { id: submissionId },
        data: { status: SubmissionStatus.GRADED },
      });

      await tx.studentQuestionSet.update({
        where: { id: submission.questionSetId },
        data: { status: QuestionSetStatus.GRADED },
      });

      return tx.evaluation.findUnique({
        where: { id: evalRecord.id },
        include: {
          history: {
            include: { evaluator: { select: { id: true, fullName: true } } },
            orderBy: { createdAt: 'desc' },
          },
        },
      });
    });

    if (isReleased !== false) {
      await createNotification({
        userId: submission.studentId,
        type: 'MARKS_RELEASED',
        title: `Marks Released: ${submission.assignment.title}`,
        message: `You received ${totalMarksAwarded}/${submission.assignment.totalMarks} marks. View faculty feedback in your assignment workspace.`,
        link: `/student/assignments/${submission.assignmentId}`,
      });
    }

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'EVALUATE_SUBMISSION',
      entityType: 'Submission',
      entityId: submissionId,
      metadata: { totalMarksAwarded, maxMarks: submission.assignment.totalMarks },
    });

    return sendSuccess(res, evaluation, 200, 'Evaluation saved');
  } catch (err) {
    return next(err);
  }
}

export async function getSubmissionEvaluation(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: submissionId } = req.params;
    const submission = await prisma.submission.findUnique({
      where: { id: submissionId },
      include: {
        assignment: true,
        evaluation: {
          include: {
            history: {
              include: { evaluator: { select: { id: true, fullName: true } } },
              orderBy: { createdAt: 'desc' },
            },
          },
        },
      },
    });

    if (!submission) return next(new NotFoundError('Submission not found'));
    if (req.user!.role === UserRole.STUDENT) {
      if (submission.studentId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));
      if (!submission.evaluation || !submission.evaluation.isReleased) {
        return sendSuccess(res, null);
      }
    } else if (submission.assignment.facultyId !== req.user!.id) {
      return next(new ForbiddenError('Unauthorized'));
    }

    return sendSuccess(res, submission.evaluation);
  } catch (err) {
    return next(err);
  }
}

export async function updateAiFlag(req: Request, res: Response, next: NextFunction) {
  try {
    const { flagId } = req.params;
    const { status, facultyNote } = req.body;

    const flag = await prisma.aiFlag.findUnique({
      where: { id: flagId },
      include: { submission: { include: { assignment: true } } },
    });

    if (!flag) return next(new NotFoundError('AI review flag not found'));
    if (flag.submission.assignment.facultyId !== req.user!.id) {
      return next(new ForbiddenError('Unauthorized'));
    }

    const updated = await prisma.aiFlag.update({
      where: { id: flagId },
      data: {
        status,
        facultyNote: facultyNote ?? null,
        reviewedById: req.user!.id,
        reviewedAt: new Date(),
      },
    });

    await recordAuditLog({
      actorId: req.user!.id,
      action: 'REVIEW_AI_FLAG',
      entityType: 'AiFlag',
      entityId: flagId,
      metadata: { status },
    });

    return sendSuccess(res, updated, 200, 'AI review flag updated');
  } catch (err) {
    return next(err);
  }
}

export async function reopenSubmission(req: Request, res: Response, next: NextFunction) {
  try {
    const { id: submissionId } = req.params;
    const submission = await prisma.submission.findUnique({
      where: { id: submissionId },
      include: { assignment: true },
    });

    if (!submission) return next(new NotFoundError('Submission not found'));
    if (submission.assignment.facultyId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    const updated = await prisma.submission.update({
      where: { id: submissionId },
      data: { status: SubmissionStatus.REOPENED, reopenedAt: new Date() },
    });

    await createNotification({
      userId: submission.studentId,
      type: 'SUBMISSION_REOPENED',
      title: `Assignment Reopened: ${submission.assignment.title}`,
      message: 'Your instructor has reopened your submission so you can revise and resubmit.',
      link: `/student/assignments/${submission.assignmentId}`,
    });

    return sendSuccess(res, updated, 200, 'Submission reopened for student');
  } catch (err) {
    return next(err);
  }
}
