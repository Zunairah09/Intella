import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { ArrowLeft, Bot, CheckCircle2, Clock, Save, Send } from 'lucide-react';
import { aiService, assignmentsService, submissionsService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, statusBadgeVariant } from '@/components/ui/Badge';
import { Textarea } from '@/components/ui/Input';
import { ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatDateTime, formatLabel } from '@/utils/format';

export const AssignmentWorkspacePage: React.FC = () => {
  const { id } = useParams<{ id: string }>();
  const queryClient = useQueryClient();

  const [answersMap, setAnswersMap] = useState<Record<string, string>>({});
  const [statusMessage, setStatusMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [hintPrompt, setHintPrompt] = useState('');
  const [hintQuestionId, setHintQuestionId] = useState<string | null>(null);
  const [hintReply, setHintReply] = useState<string | null>(null);
  const [hintError, setHintError] = useState<string | null>(null);

  const { data: workspace, isLoading, error, refetch } = useQuery({
    queryKey: ['student-assignment-workspace', id],
    queryFn: () => assignmentsService.getStudentAssignmentWorkspace(id!),
    enabled: Boolean(id),
  });

  useEffect(() => {
    if (workspace?.submission?.answers) {
      const initial: Record<string, string> = {};
      for (const ans of workspace.submission.answers) {
        initial[ans.personalizedQuestionId] = ans.answerText;
      }
      setAnswersMap(initial);
    }
  }, [workspace]);

  const buildAnswersPayload = () =>
    (workspace?.questionSet.questions || []).map((q) => ({
      personalizedQuestionId: q.id,
      answerText: answersMap[q.id] || '',
    }));

  const saveDraftMutation = useMutation({
    mutationFn: () => submissionsService.saveDraft(id!, buildAnswersPayload()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-assignment-workspace', id] });
      setStatusMessage({ type: 'success', text: `Draft saved at ${new Date().toLocaleTimeString()}` });
    },
    onError: (err) => setStatusMessage({ type: 'error', text: extractErrorMessage(err) }),
  });

  const submitMutation = useMutation({
    mutationFn: () => submissionsService.submit(id!, buildAnswersPayload()),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['student-assignment-workspace', id] });
      queryClient.invalidateQueries({ queryKey: ['student-assignments'] });
      queryClient.invalidateQueries({ queryKey: ['student-progress'] });
      setStatusMessage({
        type: 'success',
        text: 'Assignment submitted successfully! Submission confirmation has been recorded.',
      });
    },
    onError: (err) => setStatusMessage({ type: 'error', text: extractErrorMessage(err) }),
  });

  const hintMutation = useMutation({
    mutationFn: () =>
      aiService.requestHint({
        assignmentId: id!,
        personalizedQuestionId: hintQuestionId || undefined,
        actionType: 'HINT',
        message: hintPrompt || 'Give me a conceptual hint without revealing the final answer.',
        studentAttempt: hintQuestionId ? answersMap[hintQuestionId] || '' : '',
      }),
    onSuccess: (res) => {
      setHintError(null);
      setHintReply(res.message.content);
    },
    onError: (err) => {
      setHintReply(null);
      setHintError(extractErrorMessage(err));
    },
  });

  if (isLoading) return <LoadingState message="Loading your personalized assignment workspace..." />;
  if (error || !workspace) return <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  const subStatus = workspace.submission?.status;
  const isLocked = subStatus === 'SUBMITTED' || subStatus === 'UNDER_REVIEW' || subStatus === 'GRADED';
  const deadlinePassed = new Date() > new Date(workspace.deadline) && subStatus !== 'REOPENED';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link to="/student/assignments" className="inline-flex items-center gap-1.5 text-sm text-slate-600 hover:text-slate-900">
          <ArrowLeft className="h-4 w-4" /> Back to My Assignments
        </Link>
        <Badge variant={statusBadgeVariant(subStatus || 'DRAFT')}>
          {subStatus ? formatLabel(subStatus) : 'Not Submitted'}
        </Badge>
      </div>

      {/* Header Card */}
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center gap-2 mb-1">
            <Badge variant="indigo">{workspace.subject.code}</Badge>
            {workspace.topic && <Badge variant="neutral">{workspace.topic.title}</Badge>}
            <Badge variant={statusBadgeVariant(workspace.difficulty)}>{workspace.difficulty}</Badge>
            <span className="text-xs text-slate-500 ml-auto flex items-center gap-1">
              <Clock className="h-3.5 w-3.5" /> Deadline: {formatDateTime(workspace.deadline)}
            </span>
          </div>
          <CardTitle className="text-xl">{workspace.title}</CardTitle>
          <CardDescription className="text-slate-600 mt-1">{workspace.instructions}</CardDescription>
        </CardHeader>
        <CardContent className="pt-0 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
          <span>Total Marks: {workspace.totalMarks}</span>
          {workspace.submission?.lastSavedAt && (
            <span>Last saved: {formatDateTime(workspace.submission.lastSavedAt)}</span>
          )}
        </CardContent>
      </Card>

      {statusMessage && (
        <div
          className={`rounded-xl border px-4 py-3 text-sm ${
            statusMessage.type === 'success'
              ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
              : 'border-rose-200 bg-rose-50 text-rose-700'
          }`}
        >
          {statusMessage.text}
        </div>
      )}

      {/* Released Evaluation */}
      {workspace.submission?.evaluation && (
        <Card className="border-emerald-200 bg-emerald-50/40">
          <CardHeader>
            <CardTitle className="text-base text-emerald-900 flex items-center justify-between">
              <span className="flex items-center gap-2">
                <CheckCircle2 className="h-5 w-5 text-emerald-600" />
                Evaluation & Faculty Feedback
              </span>
              <Badge variant="emerald">
                {workspace.submission.evaluation.totalMarksAwarded} / {workspace.submission.evaluation.maxMarks}
              </Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm text-slate-800">
              {workspace.submission.evaluation.overallFeedback || 'No additional feedback provided.'}
            </p>
          </CardContent>
        </Card>
      )}

      {/* Personalized Questions */}
      <div className="space-y-4">
        {workspace.questionSet.questions.map((q) => (
          <Card key={q.id}>
            <CardHeader className="flex flex-row items-start justify-between gap-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2">
                  <span className="text-xs font-bold text-indigo-600">Question {q.orderIndex}</span>
                  <Badge variant="neutral">{formatLabel(q.questionType)}</Badge>
                </div>
                <p className="text-sm sm:text-base font-medium text-slate-900 pt-1">{q.promptText}</p>
              </div>
              <Badge variant="indigo" className="shrink-0">
                {q.marks} marks
              </Badge>
            </CardHeader>
            <CardContent className="space-y-3">
              <Textarea
                rows={5}
                disabled={isLocked || deadlinePassed}
                value={answersMap[q.id] || ''}
                onChange={(e) => setAnswersMap((prev) => ({ ...prev, [q.id]: e.target.value }))}
                placeholder="Write your clear, well-reasoned response here..."
              />
              {!isLocked && (
                <div className="flex justify-end">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setHintQuestionId(q.id);
                      setHintPrompt(`Give me a progressive hint for Question ${q.orderIndex}`);
                      setHintReply(null);
                      setHintError(null);
                    }}
                  >
                    <Bot className="h-3.5 w-3.5 text-indigo-600" />
                    Need a guided hint for Q{q.orderIndex}?
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Inline Quick Hint Box */}
      {hintQuestionId && !isLocked && (
        <Card className="border-indigo-200 bg-indigo-50/40">
          <CardHeader>
            <CardTitle className="text-sm flex items-center gap-2">
              <Bot className="h-4 w-4 text-indigo-600" /> Guided AI Hint (No Complete Answers)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex gap-2">
              <Textarea
                rows={2}
                value={hintPrompt}
                onChange={(e) => setHintPrompt(e.target.value)}
                placeholder="Ask what part of the concept you're stuck on..."
              />
              <Button
                type="button"
                loading={hintMutation.isPending}
                onClick={() => hintMutation.mutate()}
                className="shrink-0"
              >
                Ask Hint
              </Button>
            </div>
            {hintError && (
              <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
                {hintError}
              </div>
            )}
            {hintReply && (
              <div className="rounded-lg border border-indigo-200 bg-white p-3 text-sm text-slate-800 whitespace-pre-wrap">
                {hintReply}
              </div>
            )}
          </CardContent>
        </Card>
      )}

      {/* Action Footer */}
      {!isLocked && (
        <div className="flex flex-wrap items-center justify-between gap-4 pt-2">
          <p className="text-xs text-slate-500">
            {deadlinePassed
              ? 'The deadline for this assignment has passed.'
              : 'Save drafts anytime. Once submitted, answers lock unless reopened by your instructor.'}
          </p>
          <div className="flex items-center gap-3">
            <Button
              type="button"
              variant="outline"
              disabled={deadlinePassed}
              loading={saveDraftMutation.isPending}
              onClick={() => saveDraftMutation.mutate()}
            >
              <Save className="h-4 w-4" /> Save Draft
            </Button>
            <Button
              type="button"
              disabled={deadlinePassed}
              loading={submitMutation.isPending}
              onClick={() => submitMutation.mutate()}
            >
              <Send className="h-4 w-4" /> Submit Assignment
            </Button>
          </div>
        </div>
      )}
    </div>
  );
};
