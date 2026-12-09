import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { analyticsService, subjectsService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Input, Label, Select } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage } from '@/utils/format';

export const FacultyAnalyticsPage: React.FC = () => {
  const [subjectId, setSubjectId] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');

  const { data: subjects } = useQuery({ queryKey: ['subjects'], queryFn: subjectsService.list });

  const { data, isLoading, error, refetch } = useQuery({
    queryKey: ['faculty-analytics', subjectId, startDate, endDate],
    queryFn: () =>
      analyticsService.getFacultyAnalytics({
        ...(subjectId ? { subjectId } : {}),
        ...(startDate ? { startDate } : {}),
        ...(endDate ? { endDate } : {}),
      }),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Academic Analytics</h1>
        <p className="text-sm text-slate-500 mt-1">
          Real-time completion rates, submission trends, subject/topic mastery, and support insights
        </p>
      </div>

      <Card>
        <CardContent className="p-4 grid sm:grid-cols-3 gap-4">
          <div>
            <Label>Filter by Subject</Label>
            <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">All Subjects</option>
              {subjects?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.title}
                </option>
              ))}
            </Select>
          </div>
          <div>
            <Label>Start Date</Label>
            <Input type="date" value={startDate} onChange={(e) => setStartDate(e.target.value)} />
          </div>
          <div>
            <Label>End Date</Label>
            <Input type="date" value={endDate} onChange={(e) => setEndDate(e.target.value)} />
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <LoadingState message="Calculating analytics..." />
      ) : error || !data ? (
        <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />
      ) : (
        <>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-slate-500">Overall Completion Rate</p>
                <p className="text-2xl font-bold text-indigo-600 mt-1">{data.overview.overallCompletionRate}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-slate-500">Average Marks</p>
                <p className="text-2xl font-bold text-slate-900 mt-1">{data.overview.averagePerformance}%</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-slate-500">Pending Grading</p>
                <p className="text-2xl font-bold text-amber-600 mt-1">{data.overview.pendingSubmissions}</p>
              </CardContent>
            </Card>
            <Card>
              <CardContent className="p-5">
                <p className="text-xs text-slate-500">Overdue Tasks</p>
                <p className="text-2xl font-bold text-rose-600 mt-1">{data.overview.overdueAssignments}</p>
              </CardContent>
            </Card>
          </div>

          <div className="grid lg:grid-cols-2 gap-6">
            <Card>
              <CardHeader>
                <CardTitle>Subject-Wise Average Performance (%)</CardTitle>
                <CardDescription>Computed from evaluated submissions</CardDescription>
              </CardHeader>
              <CardContent>
                {data.subjectPerformance.length === 0 ? (
                  <EmptyState title="No evaluated data yet" description="Evaluate submissions to see subject averages." />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={data.subjectPerformance}>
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
                <CardTitle>Submission Trends</CardTitle>
                <CardDescription>Daily submission volume across active courses</CardDescription>
              </CardHeader>
              <CardContent>
                {data.submissionTrends.length === 0 ? (
                  <EmptyState title="No submission trend data" description="Trend points appear as students submit assignments." />
                ) : (
                  <div className="h-64 w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <LineChart data={data.submissionTrends}>
                        <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
                        <XAxis dataKey="date" tick={{ fontSize: 12 }} />
                        <YAxis allowDecimals={false} tick={{ fontSize: 12 }} />
                        <Tooltip />
                        <Line type="monotone" dataKey="submissions" stroke="#4f46e5" strokeWidth={2} />
                      </LineChart>
                    </ResponsiveContainer>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          <Card>
            <CardHeader>
              <CardTitle>Topic-Wise Performance</CardTitle>
            </CardHeader>
            <CardContent>
              {data.topicPerformance.length === 0 ? (
                <p className="text-sm text-slate-500">No topic evaluation metrics available yet.</p>
              ) : (
                <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
                  {data.topicPerformance.map((t) => (
                    <div key={t.topicId} className="rounded-xl border border-slate-200 p-4">
                      <Badge variant="indigo">{t.subjectCode}</Badge>
                      <h4 className="font-semibold text-sm text-slate-900 mt-2">{t.title}</h4>
                      <p className="text-2xl font-bold text-slate-900 mt-2">{t.averagePercentage}%</p>
                      <p className="text-xs text-slate-500">{t.evaluatedCount} evaluated submission(s)</p>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </>
      )}
    </div>
  );
};
