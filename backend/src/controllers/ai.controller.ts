import { NextFunction, Request, Response } from 'express';
import { prisma } from '../config/prisma';
import { sendSuccess } from '../utils/response';
import { ForbiddenError, NotFoundError } from '../utils/errors';
import { getAiStatus } from '../services/ai.service';
import { processStudentAiAssistance } from '../services/aiHint.service';
import { generateAiEvaluationSuggestion } from '../services/aiEval.service';

export async function getAiProviderStatus(_req: Request, res: Response) {
  return sendSuccess(res, getAiStatus());
}

export async function requestAiHint(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await processStudentAiAssistance({
      studentId: req.user!.id,
      assignmentId: req.body.assignmentId,
      personalizedQuestionId: req.body.personalizedQuestionId,
      conversationId: req.body.conversationId,
      actionType: req.body.actionType,
      message: req.body.message,
      studentAttempt: req.body.studentAttempt,
    });

    return sendSuccess(res, result, 200);
  } catch (err) {
    return next(err);
  }
}

export async function requestAiExplanation(req: Request, res: Response, next: NextFunction) {
  try {
    const result = await processStudentAiAssistance({
      studentId: req.user!.id,
      assignmentId: req.body.assignmentId,
      conversationId: req.body.conversationId,
      actionType: req.body.actionType,
      message: req.body.concept,
    });

    return sendSuccess(res, result, 200);
  } catch (err) {
    return next(err);
  }
}

export async function requestAiEvaluationSuggestion(req: Request, res: Response, next: NextFunction) {
  try {
    const { submissionId } = req.body as { submissionId: string };
    const suggestion = await generateAiEvaluationSuggestion(submissionId, req.user!.id);
    return sendSuccess(res, suggestion);
  } catch (err) {
    return next(err);
  }
}

export async function listAiConversations(req: Request, res: Response, next: NextFunction) {
  try {
    const assignmentId = req.query.assignmentId as string | undefined;
    const conversations = await prisma.aiConversation.findMany({
      where: {
        studentId: req.user!.id,
        ...(assignmentId ? { assignmentId } : {}),
      },
      include: {
        assignment: { select: { id: true, title: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
      orderBy: { updatedAt: 'desc' },
    });

    return sendSuccess(res, conversations);
  } catch (err) {
    return next(err);
  }
}

export async function getAiConversationById(req: Request, res: Response, next: NextFunction) {
  try {
    const { id } = req.params;
    const conversation = await prisma.aiConversation.findUnique({
      where: { id },
      include: {
        assignment: { select: { id: true, title: true } },
        messages: { orderBy: { createdAt: 'asc' } },
      },
    });

    if (!conversation) return next(new NotFoundError('Conversation not found'));
    if (conversation.studentId !== req.user!.id) return next(new ForbiddenError('Unauthorized'));

    return sendSuccess(res, conversation);
  } catch (err) {
    return next(err);
  }
}
