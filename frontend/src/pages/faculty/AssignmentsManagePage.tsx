import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckSquare, Eye, FilePlus2, Send, Sparkles } from 'lucide-react';
import { assignmentsService } from '@/services/endpoints';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Input';
import { Badge, statusBadgeVariant } from '@/components/ui/Badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatDate, formatLabel } from '@/utils/format';

export const AssignmentsManagePage: React.FC = () => {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const [statusFilter, setStatusFilter] = useState('');

  const { data: assignments, isLoading, error, refetch } = useQuery({
    queryKey: ['faculty-assignments', statusFilter],
    queryFn: () => assignmentsService.list(statusFilter ? { status: statusFilter } : undefined),
  });

  const generateMutation = useMutation({
    mutationFn: assignmentsService.generateQuestions,
    onSuccess: (_data, assignmentId) => {
      queryClient.invalidateQueries({ queryKey: ['faculty-assignments'] });
      navigate(`/faculty/assignments/${assignmentId}/review`);
    },
  });

  const publishMutation = useMutation({
    mutationFn: assignmentsService.publish,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['faculty-assignments'] }),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Assignment Management</h1>
          <p className="text-sm text-slate-500 mt-1">
            Track drafts, generate personalized sets, approve questions, and publish assignments
          </p>
        </div>
        <Link to="/faculty/assignments/new">
          <Button>
            <FilePlus2 className="h-4 w-4" /> Create Assignment
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="w-full sm:w-64">
            <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">All Workflow Statuses</option>
              <option value="DRAFT">Draft</option>
              <option value="PENDING_APPROVAL">Pending Approval</option>
              <option value="APPROVED">Approved</option>
              <option value="PUBLISHED">Published</option>
              <option value="GRADED">Graded</option>
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <LoadingState message="Loading assignments..." />
      ) : error ? (
        <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />
      ) : !assignments || assignments.length === 0 ? (
        <EmptyState
          icon={<CheckSquare className="h-5 w-5" />}
          title="No assignments found"
          description="Create your first personalized assignment to get started."
          action={
            <Link to="/faculty/assignments/new">
              <Button>Create Assignment</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {assignments.map((a) => (
            <Card key={a.id}>
              <CardContent className="p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Badge variant="indigo">{a.subject.code}</Badge>
                    <Badge variant={statusBadgeVariant(a.status)}>{formatLabel(a.status)}</Badge>
                    <Badge variant={statusBadgeVariant(a.difficulty)}>{a.difficulty}</Badge>
                    <span className="text-xs text-slate-500">{a.totalMarks} marks</span>
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">{a.title}</h3>
                  <p className="text-xs text-slate-500">
                    Deadline: {formatDate(a.deadline)} · {a._count?.targetStudents || 0} student(s) ·{' '}
                    {a._count?.questionSets || 0} personalized set(s) · {a._count?.submissions || 0} submission(s)
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {(a._count?.questionSets || 0) === 0 ? (
                    <Button
                      size="sm"
                      loading={generateMutation.isPending}
                      onClick={() => generateMutation.mutate(a.id)}
                    >
                      <Sparkles className="h-3.5 w-3.5" /> Generate Questions
                    </Button>
                  ) : (
                    <Link to={`/faculty/assignments/${a.id}/review`}>
                      <Button variant="outline" size="sm">
                        <Eye className="h-3.5 w-3.5" /> Review Questions
                      </Button>
                    </Link>
                  )}

                  {a.status === 'APPROVED' && (
                    <Button
                      size="sm"
                      loading={publishMutation.isPending}
                      onClick={() => publishMutation.mutate(a.id)}
                    >
                      <Send className="h-3.5 w-3.5" /> Publish
                    </Button>
                  )}

                  <Link to="/faculty/submissions">
                    <Button variant="ghost" size="sm">Submissions</Button>
                  </Link>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
