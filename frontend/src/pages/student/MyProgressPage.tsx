import React from 'react';
import { useQuery } from '@tanstack/react-query';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { analyticsService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge, statusBadgeVariant } from '@/components/ui/Badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatDate, formatLabel } from '@/utils/format';

export const MyProgressPage: React.FC = () => {
  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['student-progress'],
    queryFn: analyticsService.getStudentProgress,
  });

  if (isLoading) return <LoadingState message="Calculating your academic progress..." />;
  if (error || !data) return <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  const { summary, subjectPerformance, topicPerformance, assignments } = data;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Academic Progress</h1>
        <p className="text-sm text-slate-500 mt-1">
          Live completion rates, marks obtained, and subject/topic performance calculated from your database records
        </p>
      </div>

      {/* Summary Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Total Assignments</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{summary.totalAssignments}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Completed</p>
            <p className="text-2xl font-bold text-emerald-600 mt-1">{summary.completedAssignments}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Pending</p>
            <p className="text-2xl font-bold text-amber-600 mt-1">{summary.pendingAssignments}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Overdue</p>
            <p className="text-2xl font-bold text-rose-600 mt-1">{summary.overdueAssignments}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Marks Obtained</p>
            <p className="text-2xl font-bold text-indigo-600 mt-1">
              {summary.marksObtained}/{summary.totalMarks}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-4">
            <p className="text-xs text-slate-500">Completion Rate</p>
            <p className="text-2xl font-bold text-slate-900 mt-1">{summary.completionRate}%</p>
          </CardContent>
        </Card>
      </div>

      {/* Subject & Topic Charts */}
      <div className="grid lg:grid-cols-2 gap-6">
        <Card>
          <CardHeader>
            <CardTitle>Subject-Wise Performance (%)</CardTitle>
            <CardDescription>Average percentage across graded assignments per subject</CardDescription>
          </CardHeader>
          <CardContent>
            {subjectPerformance.length === 0 ? (
              <EmptyState title="No subject grades yet" description="Scores appear once assignments are graded." />
            ) : (
              <div className="h-64 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={subjectPerformance}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                    <XAxis dataKey="code" tick={{ fontSize: 12 }} />
                    <YAxis domain={[0, 100]} tick={{ fontSize: 12 }} />
                    <Tooltip />
                    <Bar dataKey="averagePercentage" name="Average %" fill="#4f46e5" radius={[4, 4, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Topic-Wise Breakdown</CardTitle>
            <CardDescription>Marks obtained per syllabus topic</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            {topicPerformance.length === 0 ? (
              <p className="text-sm text-slate-500">No topic scores recorded yet.</p>
            ) : (
              topicPerformance.map((t) => (
                <div key={t.topicId} className="rounded-lg border border-slate-200 p-3 flex items-center justify-between">
                  <div>
                    <Badge variant="indigo">{t.subjectCode}</Badge>
                    <p className="text-sm font-medium text-slate-900 mt-1">{t.title}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-sm font-bold text-slate-900">
                      {t.totalMarks > 0 ? `${t.marksObtained}/${t.totalMarks}` : 'Pending'}
                    </p>
                    <p className="text-xs text-slate-500">{t.averagePercentage}%</p>
                  </div>
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Assignment Breakdown Table */}
      <Card className="overflow-hidden">
        <CardHeader>
          <CardTitle>Assignment Score History</CardTitle>
        </CardHeader>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-slate-50 border-y border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="px-5 py-3">Assignment</th>
                <th className="px-5 py-3">Subject</th>
                <th className="px-5 py-3">Deadline</th>
                <th className="px-5 py-3">Status</th>
                <th className="px-5 py-3 text-right">Marks</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {assignments.map((a) => (
                <tr key={a.assignmentId}>
                  <td className="px-5 py-3.5 font-medium text-slate-900">{a.title}</td>
                  <td className="px-5 py-3.5">
                    <Badge variant="indigo">{a.subjectCode}</Badge>
                  </td>
                  <td className="px-5 py-3.5 text-slate-600">{formatDate(a.deadline)}</td>
                  <td className="px-5 py-3.5">
                    <Badge variant={statusBadgeVariant(a.status)}>{formatLabel(a.status)}</Badge>
                  </td>
                  <td className="px-5 py-3.5 text-right font-semibold text-slate-900">
                    {a.marksObtained !== null ? `${a.marksObtained}/${a.totalMarks}` : `— / ${a.totalMarks}`}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};
