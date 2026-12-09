import React, { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { AlertCircle, CheckCircle2, ClipboardCheck, RotateCcw, Sparkles } from 'lucide-react';
import { aiService, submissionsService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, statusBadgeVariant } from '@/components/ui/Badge';
import { Input, Label, Textarea } from '@/components/ui/Input';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatDateTime, formatLabel } from '@/utils/format';

export const SubmissionsEvaluationPage: React.FC = () => {
  const { id: paramSubId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [totalMarksAwarded, setTotalMarksAwarded] = useState<number>(0);
  const [overallFeedback, setOverallFeedback] = useState('');
  const [isReleased, setIsReleased] = useState(true);
  const [aiSuggestion, setAiSuggestion] = useState<{
    suggestedTotalMarks: number;
    reasoning: string;
  } | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  const { data: submissions, isLoading, error, refetch } = useQuery({
    queryKey: ['faculty-submissions'],
    queryFn: () => submissionsService.listFacultySubmissions(),
  });

  const activeSubmissionId = paramSubId || submissions?.[0]?.id || '';

  const { data: detail, isLoading: loadingDetail } = useQuery({
    queryKey: ['submission-detail', activeSubmissionId],
    queryFn: () => submissionsService.getById(activeSubmissionId),
    enabled: Boolean(activeSubmissionId),
  });

  useEffect(() => {
    setAiSuggestion(null);
    setActionMessage(null);
    if (detail?.evaluation) {
      setTotalMarksAwarded(detail.evaluation.totalMarksAwarded);
      setOverallFeedback(detail.evaluation.overallFeedback || '');
      setIsReleased(detail.evaluation.isReleased);
    } else {
      setTotalMarksAwarded(0);
      setOverallFeedback('');
      setIsReleased(true);
    }
  }, [detail]);

  const evalMutation = useMutation({
    mutationFn: () =>
      submissionsService.evaluate(activeSubmissionId, {
        totalMarksAwarded: Number(totalMarksAwarded),
        overallFeedback,
        isReleased,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['submission-detail', activeSubmissionId] });
      queryClient.invalidateQueries({ queryKey: ['faculty-submissions'] });
      setActionMessage({ type: 'success', text: 'Evaluation and final marks confirmed.' });
    },
    onError: (err) => setActionMessage({ type: 'error', text: extractErrorMessage(err) }),
  });

  const aiSuggestMutation = useMutation({
    mutationFn: () => aiService.requestEvaluationSuggestion(activeSubmissionId),
    onSuccess: (res) => {
      setAiSuggestion({ suggestedTotalMarks: res.suggestedTotalMarks, reasoning: res.reasoning });
      setTotalMarksAwarded(res.suggestedTotalMarks);
    },
    onError: (err) => setActionMessage({ type: 'error', text: extractErrorMessage(err) }),
  });

  const flagMutation = useMutation({
    mutationFn: ({ flagId, status }: { flagId: string; status: string }) =>
      submissionsService.updateAiFlag(flagId, { status }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['submission-detail', activeSubmissionId] });
      queryClient.invalidateQueries({ queryKey: ['faculty-submissions'] });
    },
  });

  const reopenMutation = useMutation({
    mutationFn: () => submissionsService.reopen(activeSubmissionId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['submission-detail', activeSubmissionId] });
      queryClient.invalidateQueries({ queryKey: ['faculty-submissions'] });
      setActionMessage({ type: 'success', text: 'Submission reopened for student revision.' });
    },
  });

  if (isLoading) return <LoadingState message="Loading student submissions..." />;
  if (error) return <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Submissions & Evaluation</h1>
        <p className="text-sm text-slate-500 mt-1">
          Review personalized student answers, inspect supporting AI-use indicators, and confirm final marks
        </p>
      </div>

      {!submissions || submissions.length === 0 ? (
        <EmptyState
          icon={<ClipboardCheck className="h-5 w-5" />}
          title="No submissions received yet"
          description="Student submissions will appear here as soon as students submit their assignments."
        />
      ) : (
        <div className="grid lg:grid-cols-12 gap-6">
          {/* Submission Queue */}
          <div className="lg:col-span-4 space-y-2.5">
            {submissions.map((sub) => {
              const selected = sub.id === activeSubmissionId;
              const pendingFlags = sub.aiFlags?.filter((f) => f.status === 'PENDING_REVIEW').length || 0;
              return (
                <button
                  key={sub.id}
                  type="button"
                  onClick={() => navigate(`/faculty/submissions/${sub.id}`)}
                  className={`w-full text-left rounded-xl border p-4 transition-all ${
                    selected
                      ? 'bg-indigo-50/70 border-indigo-300 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-semibold text-sm text-slate-900">{sub.student?.fullName}</span>
                    <Badge variant={statusBadgeVariant(sub.status)}>
                      {sub.evaluation
                        ? `${sub.evaluation.totalMarksAwarded}/${sub.evaluation.maxMarks}`
                        : formatLabel(sub.status)}
                    </Badge>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 truncate">{sub.assignment?.title}</p>
                  <div className="flex items-center justify-between mt-2 text-[11px] text-slate-400">
                    <span>{formatDateTime(sub.submittedAt)}</span>
                    {pendingFlags > 0 && <Badge variant="amber">Review Indicator</Badge>}
                  </div>
                </button>
              );
            })}
          </div>

          {/* Evaluation Detail */}
          <div className="lg:col-span-8 space-y-5">
            {loadingDetail ? (
              <LoadingState message="Loading submission details..." />
            ) : detail ? (
              <>
                {actionMessage && (
                  <div
                    className={`rounded-xl border px-4 py-3 text-sm ${
                      actionMessage.type === 'success'
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : 'border-rose-200 bg-rose-50 text-rose-700'
                    }`}
                  >
                    {actionMessage.text}
                  </div>
                )}

                <Card>
                  <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <CardTitle>{detail.assignment?.title}</CardTitle>
                      <CardDescription>
                        Student: <strong>{detail.student?.fullName}</strong> ({detail.student?.studentCode || detail.student?.email}) · Submitted {formatDateTime(detail.submittedAt)}
                      </CardDescription>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      loading={reopenMutation.isPending}
                      onClick={() => reopenMutation.mutate()}
                    >
                      <RotateCcw className="h-3.5 w-3.5" /> Reopen Submission
                    </Button>
                  </CardHeader>
                </Card>

                {/* Supporting AI-Use Review Indicators (Non-accusatory) */}
                {detail.aiFlags && detail.aiFlags.length > 0 && (
                  <Card className="border-amber-200 bg-amber-50/40">
                    <CardHeader>
                      <CardTitle className="text-sm flex items-center gap-2 text-amber-900">
                        <AlertCircle className="h-4 w-4 text-amber-600" />
                        Supporting AI-Use Review Indicators
                      </CardTitle>
                      <CardDescription className="text-amber-800/80">
                        Automated indicators are supporting signals only — not proof of misconduct and never affect marks automatically.
                      </CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {detail.aiFlags.map((flag) => (
                        <div key={flag.id} className="rounded-lg bg-white border border-amber-200 p-3 text-sm space-y-2">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-medium text-slate-900">{flag.indicatorLabel}</span>
                            <Badge variant={statusBadgeVariant(flag.status)}>{formatLabel(flag.status)}</Badge>
                          </div>
                          <p className="text-xs text-slate-600">{flag.reason}</p>
                          <div className="flex flex-wrap gap-2 pt-1">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => flagMutation.mutate({ flagId: flag.id, status: 'REVIEWED' })}
                            >
                              Mark Reviewed
                            </Button>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => flagMutation.mutate({ flagId: flag.id, status: 'UNRESOLVED' })}
                            >
                              Keep Unresolved
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={() => flagMutation.mutate({ flagId: flag.id, status: 'DISMISSED' })}
                            >
                              Dismiss
                            </Button>
                          </div>
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                )}

                {/* Questions & Answers */}
                <Card>
                  <CardHeader>
                    <CardTitle className="text-base">Personalized Questions & Student Answers</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    {detail.questionSet?.questions.map((q) => {
                      const ans = detail.answers?.find((a) => a.personalizedQuestionId === q.id);
                      return (
                        <div key={q.id} className="rounded-xl border border-slate-200 p-4 space-y-2.5">
                          <div className="flex items-center justify-between">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-indigo-600">Q{q.orderIndex}</span>
                              <Badge variant="neutral">{formatLabel(q.questionType)}</Badge>
                            </div>
                            <Badge variant="indigo">{q.marks} marks</Badge>
                          </div>
                          <p className="text-sm font-medium text-slate-900">{q.promptText}</p>
                          {q.expectedRubric && (
                            <p className="text-xs text-slate-500">Rubric: {q.expectedRubric}</p>
                          )}
                          <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 mb-1">
                              Student Answer
                            </p>
                            <p className="text-sm text-slate-800 whitespace-pre-wrap">
                              {ans?.answerText || <span className="italic text-slate-400">No answer provided.</span>}
                            </p>
                          </div>
                        </div>
                      );
                    })}
                  </CardContent>
                </Card>

                {/* Faculty Grading Form */}
                <Card>
                  <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div>
                      <CardTitle className="text-base">Faculty Evaluation & Final Marks</CardTitle>
                      <CardDescription>
                        Maximum possible marks: {detail.assignment?.totalMarks}
                      </CardDescription>
                    </div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      loading={aiSuggestMutation.isPending}
                      onClick={() => aiSuggestMutation.mutate()}
                    >
                      <Sparkles className="h-3.5 w-3.5" /> AI Assessment Suggestion
                    </Button>
                  </CardHeader>
                  <CardContent>
                    {aiSuggestion && (
                      <div className="mb-4 rounded-lg border border-indigo-200 bg-indigo-50/60 p-3 text-xs text-indigo-900">
                        <p className="font-semibold">
                          AI Suggested Marks: {aiSuggestion.suggestedTotalMarks}/{detail.assignment?.totalMarks}
                        </p>
                        <p className="mt-1">{aiSuggestion.reasoning}</p>
                      </div>
                    )}

                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        evalMutation.mutate();
                      }}
                      className="space-y-4"
                    >
                      <div className="grid sm:grid-cols-2 gap-4 items-end">
                        <div>
                          <Label>Final Marks Awarded (0 – {detail.assignment?.totalMarks})</Label>
                          <Input
                            type="number"
                            step="0.5"
                            min={0}
                            max={detail.assignment?.totalMarks}
                            value={totalMarksAwarded}
                            onChange={(e) => setTotalMarksAwarded(Number(e.target.value))}
                            required
                          />
                        </div>
                        <label className="flex items-center gap-2 text-sm text-slate-700 pb-2.5 cursor-pointer">
                          <input
                            type="checkbox"
                            checked={isReleased}
                            onChange={(e) => setIsReleased(e.target.checked)}
                            className="rounded border-slate-300 text-indigo-600"
                          />
                          Release marks & feedback to student immediately
                        </label>
                      </div>

                      <div>
                        <Label>Faculty Feedback</Label>
                        <Textarea
                          rows={3}
                          value={overallFeedback}
                          onChange={(e) => setOverallFeedback(e.target.value)}
                          placeholder="Provide constructive feedback on conceptual reasoning and areas to improve..."
                        />
                      </div>

                      <Button type="submit" loading={evalMutation.isPending}>
                        <CheckCircle2 className="h-4 w-4" />
                        Confirm Final Marks
                      </Button>
                    </form>

                    {detail.evaluation?.history && detail.evaluation.history.length > 0 && (
                      <div className="mt-6 pt-4 border-t border-slate-100">
                        <h4 className="text-xs font-semibold uppercase tracking-wide text-slate-500 mb-2">
                          Evaluation History
                        </h4>
                        <div className="space-y-1.5">
                          {detail.evaluation.history.map((h) => (
                            <div key={h.id} className="text-xs text-slate-600 flex justify-between">
                              <span>
                                {h.evaluator.fullName}: {h.previousMarks !== null ? `${h.previousMarks} → ` : ''}
                                <strong>{h.newMarks}</strong> ({h.note})
                              </span>
                              <span className="text-slate-400">{formatDateTime(h.createdAt)}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </CardContent>
                </Card>
              </>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
