import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, CheckSquare } from 'lucide-react';
import { assignmentsService } from '@/services/endpoints';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, statusBadgeVariant } from '@/components/ui/Badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatDate, formatLabel } from '@/utils/format';

export const MyAssignmentsPage: React.FC = () => {
  const { data: assignments, isLoading, error, refetch } = useQuery({
    queryKey: ['student-assignments'],
    queryFn: assignmentsService.listStudentAssignments,
  });

  if (isLoading) return <LoadingState message="Loading your assignments..." />;
  if (error) return <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Assignments</h1>
        <p className="text-sm text-slate-500 mt-1">
          Open your personalized question sets, save drafts, and view released evaluations
        </p>
      </div>

      {!assignments || assignments.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-5 w-5" />}
          title="No published assignments yet"
          description="Assignments published by your faculty will appear here."
        />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => {
            const subStatus = a.submission?.status || 'NOT_STARTED';
            const evalResult = a.submission?.evaluation;
            return (
              <Card key={a.id}>
                <CardContent className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1.5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="indigo">{a.subject.code}</Badge>
                      <Badge variant={statusBadgeVariant(subStatus)}>{formatLabel(subStatus)}</Badge>
                      <Badge variant={statusBadgeVariant(a.difficulty)}>{a.difficulty}</Badge>
                      {evalResult && (
                        <Badge variant="emerald">
                          Score: {evalResult.totalMarksAwarded}/{evalResult.maxMarks}
                        </Badge>
                      )}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900">{a.title}</h3>
                    <p className="text-xs text-slate-500">
                      {a.topic?.title ? `${a.topic.title} · ` : ''}Deadline: {formatDate(a.deadline)} · Total Marks: {a.totalMarks}
                    </p>
                  </div>

                  <Link to={`/student/assignments/${a.id}`} className="shrink-0">
                    <Button variant={subStatus === 'SUBMITTED' || subStatus === 'GRADED' ? 'outline' : 'primary'}>
                      {subStatus === 'GRADED' || subStatus === 'SUBMITTED' ? 'View Submission' : 'Open Workspace'}
                      <ArrowRight className="h-4 w-4" />
                    </Button>
                  </Link>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}
    </div>
  );
};
