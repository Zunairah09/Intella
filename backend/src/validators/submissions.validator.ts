import { z } from 'zod';
import { AiFlagStatus } from '@prisma/client';

export const saveDraftSchema = z.object({
  answers: z.array(
    z.object({
      personalizedQuestionId: z.string().uuid(),
      answerText: z.string().max(20000),
    })
  ),
});

export const submitAssignmentSchema = z.object({
  answers: z
    .array(
      z.object({
        personalizedQuestionId: z.string().uuid(),
        answerText: z.string().max(20000),
      })
    )
    .optional(),
});

export const evaluateSubmissionSchema = z.object({
  totalMarksAwarded: z.number().min(0),
  overallFeedback: z.string().max(5000).optional().nullable(),
  isReleased: z.boolean().default(true),
  questionFeedback: z
    .array(
      z.object({
        questionId: z.string().uuid(),
        marksAwarded: z.number().min(0),
        maxMarks: z.number().positive(),
        comment: z.string().max(2000).optional(),
      })
    )
    .optional(),
  note: z.string().max(500).optional(),
});

export const updateAiFlagSchema = z.object({
  status: z.nativeEnum(AiFlagStatus),
  facultyNote: z.string().max(1000).optional().nullable(),
});
