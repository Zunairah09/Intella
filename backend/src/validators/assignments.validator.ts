import { z } from 'zod';
import { DifficultyLevel, QuestionType } from '@prisma/client';

export const blueprintQuestionSchema = z.object({
  questionType: z.nativeEnum(QuestionType),
  marks: z.number().int().min(1).max(100),
  orderIndex: z.number().int().min(1).optional(),
  promptHint: z.string().max(500).optional().nullable(),
});

export const createAssignmentSchema = z.object({
  title: z.string().min(3).max(200).trim(),
  instructions: z.string().min(5).max(5000).trim(),
  subjectId: z.string().uuid('Valid subjectId is required'),
  chapterId: z.string().uuid().optional().nullable(),
  topicId: z.string().uuid().optional().nullable(),
  learningObjectives: z.array(z.string().min(2).max(400).trim()).min(1, 'Select at least one learning objective'),
  materialIds: z.array(z.string().uuid()).min(1, 'Select at least one approved study material'),
  difficulty: z.nativeEnum(DifficultyLevel),
  totalMarks: z.number().int().min(1).max(1000),
  deadline: z.string().datetime('Valid ISO deadline timestamp is required'),
  targetStudentIds: z.array(z.string().uuid()).min(1, 'Assign at least one student'),
  questions: z.array(blueprintQuestionSchema).min(1, 'Add at least one question blueprint'),
  saveAsDraft: z.boolean().optional(),
});

export const updateAssignmentSchema = createAssignmentSchema.partial();

export const updatePersonalizedQuestionSchema = z.object({
  promptText: z.string().min(5).max(4000).trim().optional(),
  expectedRubric: z.string().max(3000).trim().optional().nullable(),
  learningObjective: z.string().max(400).trim().optional().nullable(),
  marks: z.number().int().min(1).max(100).optional(),
  questionType: z.nativeEnum(QuestionType).optional(),
});
