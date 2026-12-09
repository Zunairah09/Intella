import { z } from 'zod';
import { UserRole } from '@prisma/client';

export const registerSchema = z.object({
  email: z.string().email('Valid email is required').trim().toLowerCase(),
  password: z.string().min(8, 'Password must be at least 8 characters').max(128),
  fullName: z.string().min(2, 'Full name is required').max(120).trim(),
  role: z.nativeEnum(UserRole).default(UserRole.STUDENT),
  studentCode: z.string().trim().max(40).optional(),
  classYear: z.string().trim().max(60).optional(),
  department: z.string().trim().max(100).optional(),
});

export const loginSchema = z.object({
  email: z.string().email('Valid email is required').trim().toLowerCase(),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  fullName: z.string().min(2).max(120).trim().optional(),
  classYear: z.string().trim().max(60).optional().nullable(),
  department: z.string().trim().max(100).optional().nullable(),
  currentPassword: z.string().optional(),
  newPassword: z.string().min(8).max(128).optional(),
});
