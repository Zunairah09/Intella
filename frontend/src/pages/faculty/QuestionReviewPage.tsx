import React, { useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Edit3, RefreshCw, Send, Sparkles, Trash2 } from 'lucide-react';
import { assignmentsService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge, statusBadgeVariant } from '@/components/ui/Badge';
import { Input, Label, Select, Textarea } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatLabel } from '@/utils/format';
import type { PersonalizedQuestion } from '@/types';

export const QuestionReviewPage: React.FC = () => {
  const { id: paramAssignmentId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const queryClient = useQueryClient();

  const [editingQuestion, setEditingQuestion] = useState<PersonalizedQuestion | null>(null);
  const [editPrompt, setEditPrompt] = useState('');
  const [editRubric, setEditRubric] = useState('');
  const [editMarks, setEditMarks] = useState(5);
  const [bannerError, setBannerError] = useState<string | null>(null);

  const { data: assignments } = useQuery({
    queryKey: ['faculty-assignments'],
    queryFn: () => assignmentsService.list(),
  });

  const activeAssignmentId = paramAssignmentId || assignments?.[0]?.id || '';

  const { data: assignment, isLoading, error, refetch } = useQuery({
    queryKey: ['assignment-detail', activeAssignmentId],
    queryFn: () => assignmentsService.getById(activeAssignmentId),
    enabled: Boolean(activeAssignmentId),
  });

  const generateMutation = useMutation({
    mutationFn: () => assignmentsService.generateQuestions(activeAssignmentId),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['assignment-detail', activeAssignmentId] }),
    onError: (err) => setBannerError(extractErrorMessage(err)),
  });

  const editMutation = useMutation({
    mutationFn: () =>
      assignmentsService.updatePersonalizedQuestion(editingQuestion!.id, {
        promptText: editPrompt,
        expectedRubric: editRubric,
        marks: Number(editMarks),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignment-detail', activeAssignmentId] });
      setEditingQuestion(null);
    },
    onError: (err) => setBannerError(extractErrorMessage(err)),
  });

  const regenerateMutation = useMutation({
    mutationFn: assignmentsService.regeneratePersonalizedQuestion,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['assignment-detail', activeAssignmentId] }),
    onError: (err) => setBannerError(extractErrorMessage(err)),
  });

  const deleteQuestionMutation = useMutation({
    mutationFn: assignmentsService.deletePersonalizedQuestion,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['assignment-detail', activeAssignmentId] }),
  });

  const approveMutation = useMutation({
    mutationFn: () => assignmentsService.approve(activeAssignmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignment-detail', activeAssignmentId] });
      queryClient.invalidateQueries({ queryKey: ['faculty-assignments'] });
    },
    onError: (err) => setBannerError(extractErrorMessage(err)),
  });

  const publishMutation = useMutation({
    mutationFn: () => assignmentsService.publish(activeAssignmentId),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['assignment-detail', activeAssignmentId] });
      queryClient.invalidateQueries({ queryKey: ['faculty-assignments'] });
    },
    onError: (err) => setBannerError(extractErrorMessage(err)),
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Question Review & Approval</h1>
          <p className="text-sm text-slate-500 mt-1">
            Inspect each student’s personalized question set, verify marks and difficulty consistency, approve, and publish
          </p>
        </div>

        <div className="w-full lg:w-80">
          <Select
            value={activeAssignmentId}
            onChange={(e) => navigate(`/faculty/assignments/${e.target.value}/review`)}
          >
            {assignments?.map((a) => (
              <option key={a.id} value={a.id}>
                {a.subject.code} — {a.title}
              </option>
            ))}
          </Select>
        </div>
      </div>

      {bannerError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {bannerError}
        </div>
      )}

      {!activeAssignmentId ? (
        <EmptyState
          title="No assignments available"
          description="Create an assignment first to generate and review personalized questions."
        />
      ) : isLoading ? (
        <LoadingState message="Loading personalized question sets..." />
      ) : error || !assignment ? (
        <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />
      ) : (
        <>
          <Card>
            <CardContent className="p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="indigo">{assignment.subject.code}</Badge>
                  <Badge variant={statusBadgeVariant(assignment.status)}>{formatLabel(assignment.status)}</Badge>
                  <Badge variant={statusBadgeVariant(assignment.difficulty)}>{assignment.difficulty}</Badge>
                  <span className="text-xs text-slate-500">Target Marks: {assignment.totalMarks}</span>
                </div>
                <h2 className="text-lg font-semibold text-slate-900 mt-1.5">{assignment.title}</h2>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  loading={generateMutation.isPending}
                  onClick={() => generateMutation.mutate()}
                >
                  <Sparkles className="h-3.5 w-3.5" />
                  {assignment.questionSets && assignment.questionSets.length > 0 ? 'Regenerate All' : 'Generate Sets'}
                </Button>

                {assignment.status !== 'APPROVED' && assignment.status !== 'PUBLISHED' && assignment.status !== 'GRADED' && (
                  <Button
                    size="sm"
                    variant="secondary"
                    loading={approveMutation.isPending}
                    onClick={() => approveMutation.mutate()}
                  >
                    <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                    Approve Assignment
                  </Button>
                )}

                {assignment.status === 'APPROVED' && (
                  <Button size="sm" loading={publishMutation.isPending} onClick={() => publishMutation.mutate()}>
                    <Send className="h-3.5 w-3.5" />
                    Publish to Students
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>

          {!assignment.questionSets || assignment.questionSets.length === 0 ? (
            <EmptyState
              title="No personalized question sets generated yet"
              description="Click Generate Sets above to create distinct, syllabus-aligned questions for each assigned student."
            />
          ) : (
            <div className="space-y-4">
              {assignment.questionSets.map((qs) => {
                const setMarks = qs.questions.reduce((sum, q) => sum + q.marks, 0);
                const marksOk = setMarks === assignment.totalMarks;
                return (
                  <Card key={qs.id}>
                    <CardHeader className="flex flex-row items-center justify-between">
                      <div>
                        <CardTitle className="text-base">
                          {qs.student?.fullName}{' '}
                          <span className="text-xs font-normal text-slate-400">
                            ({qs.student?.studentCode || qs.student?.email})
                          </span>
                        </CardTitle>
                        <CardDescription className="flex items-center gap-2 mt-1">
                          <Badge variant={qs.generationSource === 'AI' ? 'indigo' : 'amber'}>
                            Source: {qs.generationSource === 'DEV_FALLBACK' ? 'Dev Fallback (No API Key)' : qs.generationSource}
                          </Badge>
                          <span className={marksOk ? 'text-emerald-700 font-medium text-xs' : 'text-rose-600 font-medium text-xs'}>
                            Total Marks: {setMarks}/{assignment.totalMarks}
                          </span>
                        </CardDescription>
                      </div>
                      <Badge variant={statusBadgeVariant(qs.status)}>{formatLabel(qs.status)}</Badge>
                    </CardHeader>
                    <CardContent className="space-y-3">
                      {qs.questions.map((q) => (
                        <div key={q.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4">
                          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                            <div className="flex items-center gap-2">
                              <span className="text-xs font-bold text-indigo-600">Q{q.orderIndex}</span>
                              <Badge variant="neutral">{formatLabel(q.questionType)}</Badge>
                              <Badge variant="indigo">{q.marks} marks</Badge>
                              {q.isEditedByFaculty && <Badge variant="sky">Edited</Badge>}
                            </div>
                            <div className="flex items-center gap-1.5">
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => {
                                  setEditingQuestion(q);
                                  setEditPrompt(q.promptText);
                                  setEditRubric(q.expectedRubric || '');
                                  setEditMarks(q.marks);
                                }}
                              >
                                <Edit3 className="h-3.5 w-3.5" /> Edit
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                loading={regenerateMutation.isPending}
                                onClick={() => regenerateMutation.mutate(q.id)}
                              >
                                <RefreshCw className="h-3.5 w-3.5" /> Regenerate
                              </Button>
                              <Button
                                variant="ghost"
                                size="sm"
                                className="text-rose-600"
                                onClick={() => deleteQuestionMutation.mutate(q.id)}
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                          <p className="text-sm text-slate-900 leading-relaxed">{q.promptText}</p>
                          {q.expectedRubric && (
                            <p className="text-xs text-slate-500 mt-2">
                              <strong>Rubric:</strong> {q.expectedRubric}
                            </p>
                          )}
                        </div>
                      ))}
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          )}
        </>
      )}

      <Modal open={Boolean(editingQuestion)} onClose={() => setEditingQuestion(null)} title="Edit Personalized Question">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            editMutation.mutate();
          }}
          className="space-y-4"
        >
          <div>
            <Label>Question Prompt</Label>
            <Textarea rows={4} value={editPrompt} onChange={(e) => setEditPrompt(e.target.value)} required />
          </div>
          <div>
            <Label>Expected Assessment Rubric</Label>
            <Textarea rows={2} value={editRubric} onChange={(e) => setEditRubric(e.target.value)} />
          </div>
          <div>
            <Label>Marks</Label>
            <Input type="number" min={1} value={editMarks} onChange={(e) => setEditMarks(Number(e.target.value))} required />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setEditingQuestion(null)}>Cancel</Button>
            <Button type="submit" loading={editMutation.isPending}>Save Question</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
