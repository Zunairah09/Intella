import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { ArrowRight, BookOpen, Bot, CheckCircle2, Clock, TrendingUp } from 'lucide-react';
import { useAuth } from '@/contexts/AuthContext';
import { analyticsService, assignmentsService, subjectsService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge, statusBadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatDate, formatLabel } from '@/utils/format';

export const StudentDashboardPage: React.FC = () => {
  const { user } = useAuth();

  const { data: progress, isLoading: loadingProg, error: progError, refetch } = useQuery({
    queryKey: ['student-progress'],
    queryFn: analyticsService.getStudentProgress,
  });

  const { data: subjects } = useQuery({
    queryKey: ['student-subjects'],
    queryFn: subjectsService.list,
  });

  const { data: assignments } = useQuery({
    queryKey: ['student-assignments'],
    queryFn: assignmentsService.listStudentAssignments,
  });

  if (loadingProg) return <LoadingState message="Loading your learning dashboard..." />;
  if (progError || !progress) return <ErrorState message={extractErrorMessage(progError)} onRetry={() => refetch()} />;

  const { summary } = progress;
  const upcomingAssignments = (assignments || []).filter(
    (a) => !a.submission || a.submission.status === 'DRAFT' || a.submission.status === 'REOPENED'
  );
  const recentGraded = (assignments || []).filter((a) => a.submission?.evaluation);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Welcome back, {user?.fullName.split(' ')[0]}</h1>
          <p className="text-sm text-slate-500 mt-1">
            Stay on top of your personalized assignments, study materials, and learning milestones.
          </p>
        </div>
        <Link to="/student/assistant">
          <Button variant="outline">
            <Bot className="h-4 w-4 text-indigo-600" />
            Ask AI Learning Assistant
          </Button>
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2.5">
              <BookOpen className="h-4 w-4" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{subjects?.length || 0}</p>
            <p className="text-xs text-slate-500">Enrolled Subjects</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="h-8 w-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center mb-2.5">
              <Clock className="h-4 w-4" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{summary.pendingAssignments}</p>
            <p className="text-xs text-slate-500">Pending Assignments</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="h-8 w-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center mb-2.5">
              <CheckCircle2 className="h-4 w-4" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{summary.completedAssignments}</p>
            <p className="text-xs text-slate-500">Completed Assignments</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <div className="h-8 w-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-2.5">
              <TrendingUp className="h-4 w-4" />
            </div>
            <p className="text-2xl font-bold text-slate-900">{summary.averagePercentage}%</p>
            <p className="text-xs text-slate-500">
              Avg Marks ({summary.marksObtained}/{summary.totalMarks})
            </p>
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Upcoming & Pending Assignments */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Upcoming & Pending Assignments</CardTitle>
              <CardDescription>Your active personalized question sets</CardDescription>
            </div>
            <Link to="/student/assignments" className="text-xs font-medium text-indigo-600 hover:underline flex items-center gap-1">
              All Assignments <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingAssignments.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No pending assignments right now. Great job!</p>
            ) : (
              upcomingAssignments.map((a) => (
                <Link
                  key={a.id}
                  to={`/student/assignments/${a.id}`}
                  className="block rounded-xl border border-slate-200 p-4 hover:border-indigo-300 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge variant="indigo">{a.subject.code}</Badge>
                    <Badge variant={statusBadgeVariant(a.submission?.status || 'PENDING')}>
                      {a.submission ? formatLabel(a.submission.status) : 'Not Started'}
                    </Badge>
                  </div>
                  <h4 className="font-semibold text-sm text-slate-900">{a.title}</h4>
                  <div className="flex items-center justify-between text-xs text-slate-500 mt-1.5">
                    <span>Deadline: {formatDate(a.deadline)}</span>
                    <span>{a.totalMarks} marks</span>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Recent Marks & Enrolled Subjects */}
        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Recent Marks & Feedback</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {recentGraded.length === 0 ? (
                <p className="text-sm text-slate-500 py-2">No released evaluations yet.</p>
              ) : (
                recentGraded.map((a) => (
                  <Link
                    key={a.id}
                    to={`/student/assignments/${a.id}`}
                    className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">{a.title}</p>
                      <p className="text-xs text-slate-500">{a.subject.code}</p>
                    </div>
                    <Badge variant="emerald">
                      {a.submission!.evaluation!.totalMarksAwarded}/{a.submission!.evaluation!.maxMarks}
                    </Badge>
                  </Link>
                ))
              )}
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between">
              <CardTitle>Enrolled Subjects</CardTitle>
              <Link to="/student/learning" className="text-xs font-medium text-indigo-600 hover:underline">
                Explore Syllabus
              </Link>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {!subjects || subjects.length === 0 ? (
                <p className="text-sm text-slate-500">No subjects assigned yet.</p>
              ) : (
                subjects.map((s) => (
                  <div key={s.id} className="flex items-center justify-between rounded-lg border border-slate-200 p-3">
                    <div>
                      <Badge variant="indigo">{s.code}</Badge>
                      <p className="text-sm font-medium text-slate-900 mt-1">{s.title}</p>
                    </div>
                    <span className="text-xs text-slate-500">{s._count?.chapters || 0} chapters</span>
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};
