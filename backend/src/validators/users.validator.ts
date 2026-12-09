import { z } from 'zod';
import { AccountStatus, UserRole } from '@prisma/client';

export const createUserSchema = z.object({
  email: z.string().email('Valid email is required').trim().toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  fullName: z.string().min(2, 'Full name is required').max(120).trim(),
  role: z.nativeEnum(UserRole).default(UserRole.STUDENT),
  studentCode: z.string().trim().min(2).max(40).optional().nullable(),
  classYear: z.string().trim().max(60).optional().nullable(),
  department: z.string().trim().max(100).optional().nullable(),
  status: z.nativeEnum(AccountStatus).default(AccountStatus.ACTIVE),
  subjectIds: z.array(z.string().uuid()).optional(),
});

export const updateUserSchema = z.object({
  email: z.string().email().trim().toLowerCase().optional(),
  fullName: z.string().min(2).max(120).trim().optional(),
  studentCode: z.string().trim().max(40).optional().nullable(),
  classYear: z.string().trim().max(60).optional().nullable(),
  department: z.string().trim().max(100).optional().nullable(),
  status: z.nativeEnum(AccountStatus).optional(),
  password: z.string().min(8).max(128).optional(),
  subjectIds: z.array(z.string().uuid()).optional(),
});

export const enrollSubjectsSchema = z.object({
  subjectIds: z.array(z.string().uuid()).min(0),
});
