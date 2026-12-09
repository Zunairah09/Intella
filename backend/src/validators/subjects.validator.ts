import { z } from 'zod';

export const createSubjectSchema = z.object({
  code: z.string().min(2).max(24).trim().toUpperCase(),
  title: z.string().min(2).max(150).trim(),
  description: z.string().max(2000).trim().optional().nullable(),
});

export const updateSubjectSchema = createSubjectSchema.partial();

export const createChapterSchema = z.object({
  title: z.string().min(2).max(150).trim(),
  description: z.string().max(2000).trim().optional().nullable(),
  orderIndex: z.number().int().min(1).optional(),
});

export const createTopicSchema = z.object({
  title: z.string().min(2).max(150).trim(),
  description: z.string().max(2000).trim().optional().nullable(),
  learningObjectives: z.array(z.string().min(2).max(400).trim()).min(1, 'At least one learning objective is required'),
  orderIndex: z.number().int().min(1).optional(),
});

export const assignStudentsToSubjectSchema = z.object({
  studentIds: z.array(z.string().uuid()),
});
