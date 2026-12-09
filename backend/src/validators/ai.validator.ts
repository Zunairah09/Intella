import { z } from 'zod';
import { AiActionType } from '@prisma/client';

export const aiHintRequestSchema = z.object({
  assignmentId: z.string().uuid().optional().nullable(),
  personalizedQuestionId: z.string().uuid().optional().nullable(),
  conversationId: z.string().uuid().optional().nullable(),
  actionType: z.nativeEnum(AiActionType).default(AiActionType.HINT),
  message: z.string().min(2).max(2000).trim(),
  studentAttempt: z.string().max(5000).optional(),
});

export const aiExplainRequestSchema = z.object({
  subjectId: z.string().uuid().optional().nullable(),
  topicId: z.string().uuid().optional().nullable(),
  assignmentId: z.string().uuid().optional().nullable(),
  conversationId: z.string().uuid().optional().nullable(),
  actionType: z.nativeEnum(AiActionType).default(AiActionType.EXPLAIN),
  concept: z.string().min(2).max(1500).trim(),
});
