import React from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  FilePlus2,
  TrendingUp,
  Users,
} from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { analyticsService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge, statusBadgeVariant } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatDate, formatLabel } from '@/utils/format';

export const FacultyDashboardPage: React.FC = () => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['faculty-analytics', 'dashboard'],
    queryFn: () => analyticsService.getFacultyAnalytics(),
  });

  if (isLoading) return <LoadingState message="Loading faculty dashboard..." />;
  if (error || !data) return <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  const { overview, completionChart, recentSubmissions, upcomingDeadlines, studentsNeedingSupport } = data;

  const kpis = [
    { label: 'Total Students', value: overview.totalStudents, icon: Users, accent: 'text-indigo-600 bg-indigo-50' },
    { label: 'Subjects', value: overview.totalSubjects, icon: BookOpen, accent: 'text-sky-600 bg-sky-50' },
    { label: 'Assignments', value: overview.totalAssignments, icon: ClipboardList, accent: 'text-violet-600 bg-violet-50' },
    { label: 'Pending Grading', value: overview.pendingSubmissions, icon: CalendarClock, accent: 'text-amber-600 bg-amber-50' },
    { label: 'Completed / Graded', value: overview.completedAssignments, icon: CheckCircle2, accent: 'text-emerald-600 bg-emerald-50' },
    { label: 'Avg Performance', value: `${overview.averagePerformance}%`, icon: TrendingUp, accent: 'text-indigo-600 bg-indigo-50' },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Faculty Dashboard</h1>
          <p className="text-sm text-slate-500 mt-1">
            Overview of personalized assignments, student submissions, and academic progress
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Link to="/faculty/assignments/new">
            <Button>
              <FilePlus2 className="h-4 w-4" />
              New Assignment
            </Button>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        {kpis.map((kpi) => {
          const Icon = kpi.icon;
          return (
            <Card key={kpi.label}>
              <CardContent className="p-4">
                <div className={`h-8 w-8 rounded-lg flex items-center justify-center mb-3 ${kpi.accent}`}>
                  <Icon className="h-4 w-4" />
                </div>
                <p className="text-2xl font-bold text-slate-900">{kpi.value}</p>
                <p className="text-xs text-slate-500 mt-0.5">{kpi.label}</p>
              </CardContent>
            </Card>
          );
        })}
      </div>

      <div className="grid lg:grid-cols-3 gap-6">
        {/* Completion Chart */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle>Assignment Completion Overview</CardTitle>
            <CardDescription>Submitted, pending, and overdue counts across published assignments</CardDescription>
          </CardHeader>
          <CardContent>
            {completionChart.length === 0 ? (
              <EmptyState
                title="No published assignments yet"
                description="Create, approve, and publish an assignment to track completion metrics."
              />
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={completionChart} margin={{ top: 10, right: 16, left: 0, bottom: 10 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="title" tick={{ fontSize: 12, fill: '#64748b' }} />
                    <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#64748b' }} />
                    <Tooltip />
                    <Bar dataKey="submitted" name="Submitted" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="pending" name="Pending" fill="#94a3b8" radius={[4, 4, 0, 0]} />
                    <Bar dataKey="overdue" name="Overdue" fill="#e11d48" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Upcoming Deadlines */}
        <Card>
          <CardHeader>
            <CardTitle>Upcoming Deadlines</CardTitle>
            <CardDescription>Active assignment submission windows</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {upcomingDeadlines.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No upcoming assignment deadlines.</p>
            ) : (
              upcomingDeadlines.map((d) => (
                <Link
                  key={d.id}
                  to="/faculty/assignments"
                  className="block rounded-lg border border-slate-200 p-3 hover:border-indigo-300 transition-colors"
                >
                  <div className="flex items-center justify-between gap-2 mb-1">
                    <Badge variant="indigo">{d.subjectCode}</Badge>
                    <Badge variant={statusBadgeVariant(d.status)}>{formatLabel(d.status)}</Badge>
                  </div>
                  <p className="text-sm font-medium text-slate-900 line-clamp-1">{d.title}</p>
                  <div className="flex items-center justify-between text-xs text-slate-500 mt-1.5">
                    <span>Due {formatDate(d.deadline)}</span>
                    <span>
                      {d.submittedCount}/{d.assignedCount} submitted
                    </span>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      <div className="grid lg:grid-cols-2 gap-6">
        {/* Recent Submissions */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Submissions</CardTitle>
              <CardDescription>Latest student work awaiting evaluation or graded</CardDescription>
            </div>
            <Link to="/faculty/submissions" className="text-xs font-medium text-indigo-600 hover:underline flex items-center gap-1">
              View All <ArrowRight className="h-3 w-3" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-3">
            {recentSubmissions.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">No student submissions recorded yet.</p>
            ) : (
              recentSubmissions.map((s) => (
                <Link
                  key={s.id}
                  to={`/faculty/submissions/${s.id}`}
                  className="flex items-center justify-between rounded-lg border border-slate-200 p-3 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900 truncate">{s.studentName}</p>
                    <p className="text-xs text-slate-500 truncate">
                      {s.subjectCode} · {s.assignmentTitle}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {s.pendingFlagsCount > 0 && (
                      <Badge variant="amber">Review Signal</Badge>
                    )}
                    <Badge variant={statusBadgeVariant(s.status)}>
                      {s.marksAwarded !== null ? `${s.marksAwarded}/${s.maxMarks}` : formatLabel(s.status)}
                    </Badge>
                  </div>
                </Link>
              ))
            )}
          </CardContent>
        </Card>

        {/* Students Requiring Support */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-600" />
              Students Requiring Academic Support
            </CardTitle>
            <CardDescription>Students with overdue tasks or average scores below 65%</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {studentsNeedingSupport.length === 0 ? (
              <p className="text-sm text-slate-500 py-4">
                All students are currently on track with no overdue work or low score alerts.
              </p>
            ) : (
              studentsNeedingSupport.map((s) => (
                <div
                  key={s.studentId}
                  className="flex items-center justify-between rounded-lg border border-amber-200 bg-amber-50/40 p-3"
                >
                  <div>
                    <p className="text-sm font-medium text-slate-900">{s.fullName}</p>
                    <p className="text-xs text-slate-500">
                      {s.studentCode || s.email} · {s.completedCount}/{s.assignedCount} completed
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    {s.overdueCount > 0 && <Badge variant="rose">{s.overdueCount} Overdue</Badge>}
                    {s.averagePercentage !== null && (
                      <Badge variant="amber">{s.averagePercentage}% Avg</Badge>
                    )}
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
};
