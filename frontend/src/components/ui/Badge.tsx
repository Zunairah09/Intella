import React from 'react';
import { cn } from '@/utils/cn';

type BadgeVariant = 'neutral' | 'indigo' | 'emerald' | 'amber' | 'rose' | 'sky';

const VARIANT_CLASSES: Record<BadgeVariant, string> = {
  neutral: 'bg-slate-100 text-slate-700 border-slate-200',
  indigo: 'bg-indigo-50 text-indigo-700 border-indigo-200',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  amber: 'bg-amber-50 text-amber-800 border-amber-200',
  rose: 'bg-rose-50 text-rose-700 border-rose-200',
  sky: 'bg-sky-50 text-sky-700 border-sky-200',
};

export const Badge: React.FC<{
  children: React.ReactNode;
  variant?: BadgeVariant;
  className?: string;
}> = ({ children, variant = 'neutral', className }) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium',
      VARIANT_CLASSES[variant],
      className
    )}
  >
    {children}
  </span>
);

export function statusBadgeVariant(status?: string): BadgeVariant {
  switch (status) {
    case 'GRADED':
    case 'PUBLISHED':
    case 'APPROVED':
    case 'ACTIVE':
    case 'REVIEWED':
      return 'emerald';
    case 'SUBMITTED':
    case 'PENDING_APPROVAL':
    case 'UNDER_REVIEW':
    case 'PENDING_REVIEW':
    case 'MEDIUM':
      return 'amber';
    case 'DRAFT':
    case 'IN_PROGRESS':
    case 'DISMISSED':
      return 'sky';
    case 'OVERDUE':
    case 'HARD':
    case 'INACTIVE':
    case 'UNRESOLVED':
      return 'rose';
    default:
      return 'indigo';
  }
}
