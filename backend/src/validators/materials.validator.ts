import { z } from 'zod';
import { MaterialType } from '@prisma/client';

export const createMaterialSchema = z.object({
  title: z.string().min(2).max(200).trim(),
  description: z.string().max(2000).trim().optional().nullable(),
  type: z.nativeEnum(MaterialType).optional(),
  contentText: z.string().max(50000).optional().nullable(),
  subjectId: z.string().uuid('Valid subjectId is required'),
  chapterId: z.string().uuid().optional().nullable().or(z.literal('')),
  topicId: z.string().uuid().optional().nullable().or(z.literal('')),
  isApproved: z
    .union([z.boolean(), z.enum(['true', 'false']).transform((v) => v === 'true')])
    .optional(),
});

export const updateMaterialSchema = z.object({
  title: z.string().min(2).max(200).trim().optional(),
  description: z.string().max(2000).trim().optional().nullable(),
  contentText: z.string().max(50000).optional().nullable(),
  chapterId: z.string().uuid().optional().nullable().or(z.literal('')),
  topicId: z.string().uuid().optional().nullable().or(z.literal('')),
  isApproved: z.boolean().optional(),
});
