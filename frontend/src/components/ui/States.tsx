import React from 'react';
import { AlertCircle, Inbox, Loader2, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export const LoadingState: React.FC<{ message?: string }> = ({ message = 'Loading...' }) => (
  <div className="flex flex-col items-center justify-center py-16 text-center">
    <Loader2 className="h-7 w-7 animate-spin text-indigo-600 mb-3" />
    <p className="text-sm text-slate-500">{message}</p>
  </div>
);

export const ErrorState: React.FC<{ message: string; onRetry?: () => void }> = ({ message, onRetry }) => (
  <div className="rounded-xl border border-rose-200 bg-rose-50/60 p-6 text-center">
    <AlertCircle className="h-7 w-7 text-rose-600 mx-auto mb-2" />
    <p className="text-sm font-medium text-rose-900 mb-1">Unable to load data</p>
    <p className="text-sm text-rose-700 mb-4">{message}</p>
    {onRetry && (
      <Button variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="h-3.5 w-3.5" />
        Try Again
      </Button>
    )}
  </div>
);

export const EmptyState: React.FC<{
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}> = ({ icon, title, description, action }) => (
  <div className="rounded-xl border border-dashed border-slate-200 bg-white py-12 px-6 text-center">
    <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-slate-100 text-slate-500">
      {icon || <Inbox className="h-5 w-5" />}
    </div>
    <h4 className="text-sm font-semibold text-slate-900">{title}</h4>
    <p className="text-sm text-slate-500 max-w-md mx-auto mt-1">{description}</p>
    {action && <div className="mt-4">{action}</div>}
  </div>
);
