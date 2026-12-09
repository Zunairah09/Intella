import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { BookOpen, ChevronRight, FolderPlus, Layers, Plus, Target, Users } from 'lucide-react';
import { subjectsService, usersService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label, Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage } from '@/utils/format';

export const SubjectsTopicsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  const [subjectModal, setSubjectModal] = useState(false);
  const [chapterModal, setChapterModal] = useState(false);
  const [topicModalChapterId, setTopicModalChapterId] = useState<string | null>(null);
  const [enrollModalOpen, setEnrollModalOpen] = useState(false);

  const [subjCode, setSubjCode] = useState('');
  const [subjTitle, setSubjTitle] = useState('');
  const [subjDesc, setSubjDesc] = useState('');

  const [chapTitle, setChapTitle] = useState('');
  const [chapDesc, setChapDesc] = useState('');

  const [topicTitle, setTopicTitle] = useState('');
  const [topicDesc, setTopicDesc] = useState('');
  const [topicObjectivesText, setTopicObjectivesText] = useState('');

  const [enrolledStudentIds, setEnrolledStudentIds] = useState<string[]>([]);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: subjects, isLoading, error, refetch } = useQuery({
    queryKey: ['subjects'],
    queryFn: subjectsService.list,
  });

  const activeSubjectId = selectedSubjectId || subjects?.[0]?.id || null;

  const { data: subjectDetail, isLoading: loadingDetail } = useQuery({
    queryKey: ['subject-detail', activeSubjectId],
    queryFn: () => subjectsService.getById(activeSubjectId!),
    enabled: Boolean(activeSubjectId),
  });

  const { data: allStudents } = useQuery({
    queryKey: ['students-all'],
    queryFn: () => usersService.list({ role: 'STUDENT' }),
  });

  const createSubjectMutation = useMutation({
    mutationFn: () => subjectsService.create({ code: subjCode, title: subjTitle, description: subjDesc }),
    onSuccess: (created) => {
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setSelectedSubjectId(created.id);
      setSubjectModal(false);
      setSubjCode('');
      setSubjTitle('');
      setSubjDesc('');
    },
    onError: (err) => setErrorMsg(extractErrorMessage(err)),
  });

  const createChapterMutation = useMutation({
    mutationFn: () => subjectsService.createChapter(activeSubjectId!, { title: chapTitle, description: chapDesc }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subject-detail', activeSubjectId] });
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setChapterModal(false);
      setChapTitle('');
      setChapDesc('');
    },
    onError: (err) => setErrorMsg(extractErrorMessage(err)),
  });

  const createTopicMutation = useMutation({
    mutationFn: () => {
      const learningObjectives = topicObjectivesText
        .split('\n')
        .map((s) => s.trim())
        .filter(Boolean);
      return subjectsService.createTopic(topicModalChapterId!, {
        title: topicTitle,
        description: topicDesc,
        learningObjectives,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subject-detail', activeSubjectId] });
      setTopicModalChapterId(null);
      setTopicTitle('');
      setTopicDesc('');
      setTopicObjectivesText('');
    },
    onError: (err) => setErrorMsg(extractErrorMessage(err)),
  });

  const enrollMutation = useMutation({
    mutationFn: () => subjectsService.assignStudents(activeSubjectId!, enrolledStudentIds),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['subject-detail', activeSubjectId] });
      queryClient.invalidateQueries({ queryKey: ['subjects'] });
      setEnrollModalOpen(false);
    },
  });

  if (isLoading) return <LoadingState message="Loading subjects and curriculum structure..." />;
  if (error) return <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Subjects & Curriculum Structure</h1>
          <p className="text-sm text-slate-500 mt-1">
            Organize Subject → Chapter → Topic → Learning Objectives and assign enrolled students
          </p>
        </div>
        <Button onClick={() => { setErrorMsg(null); setSubjectModal(true); }}>
          <Plus className="h-4 w-4" />
          New Subject
        </Button>
      </div>

      {!subjects || subjects.length === 0 ? (
        <EmptyState
          icon={<BookOpen className="h-5 w-5" />}
          title="No subjects created yet"
          description="Create a subject first, then add chapters, topics, and learning objectives."
          action={<Button onClick={() => setSubjectModal(true)}>Create Subject</Button>}
        />
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          {/* Subject List */}
          <div className="space-y-3">
            {subjects.map((subj) => {
              const active = subj.id === activeSubjectId;
              return (
                <button
                  key={subj.id}
                  type="button"
                  onClick={() => setSelectedSubjectId(subj.id)}
                  className={`w-full text-left rounded-xl border p-4 transition-all ${
                    active
                      ? 'bg-indigo-50/70 border-indigo-300 shadow-sm'
                      : 'bg-white border-slate-200 hover:border-slate-300'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Badge variant={active ? 'indigo' : 'neutral'}>{subj.code}</Badge>
                    <ChevronRight className={`h-4 w-4 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                  </div>
                  <h3 className="font-semibold text-slate-900 mt-2">{subj.title}</h3>
                  <div className="flex items-center gap-3 text-xs text-slate-500 mt-2">
                    <span>{subj._count?.chapters || 0} chapters</span>
                    <span>{subj._count?.enrollments || 0} students</span>
                    <span>{subj._count?.materials || 0} materials</span>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Selected Subject Hierarchy */}
          <div className="lg:col-span-2">
            {loadingDetail ? (
              <LoadingState message="Loading curriculum..." />
            ) : subjectDetail ? (
              <Card>
                <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <Badge variant="indigo">{subjectDetail.code}</Badge>
                      <CardTitle>{subjectDetail.title}</CardTitle>
                    </div>
                    {subjectDetail.description && (
                      <CardDescription className="mt-1">{subjectDetail.description}</CardDescription>
                    )}
                  </div>
                  <div className="flex items-center gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        setEnrolledStudentIds(subjectDetail.enrollments?.map((e) => e.studentId) || []);
                        setEnrollModalOpen(true);
                      }}
                    >
                      <Users className="h-3.5 w-3.5" />
                      Enrollments ({subjectDetail.enrollments?.length || 0})
                    </Button>
                    <Button size="sm" onClick={() => { setErrorMsg(null); setChapterModal(true); }}>
                      <FolderPlus className="h-3.5 w-3.5" />
                      Add Chapter
                    </Button>
                  </div>
                </CardHeader>

                <CardContent className="space-y-4">
                  {!subjectDetail.chapters || subjectDetail.chapters.length === 0 ? (
                    <EmptyState
                      icon={<Layers className="h-5 w-5" />}
                      title="No chapters yet"
                      description="Add chapters to structure topics and learning objectives for this subject."
                    />
                  ) : (
                    subjectDetail.chapters.map((ch) => (
                      <div key={ch.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                          <div>
                            <h4 className="font-semibold text-slate-900">{ch.title}</h4>
                            {ch.description && <p className="text-xs text-slate-500">{ch.description}</p>}
                          </div>
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setErrorMsg(null);
                              setTopicModalChapterId(ch.id);
                            }}
                          >
                            <Plus className="h-3.5 w-3.5" /> Add Topic
                          </Button>
                        </div>

                        {ch.topics.length === 0 ? (
                          <p className="text-xs text-slate-400 italic">No topics added to this chapter yet.</p>
                        ) : (
                          <div className="space-y-2 pl-2 border-l-2 border-indigo-200">
                            {ch.topics.map((topic) => (
                              <div key={topic.id} className="rounded-lg bg-white border border-slate-200 p-3">
                                <p className="font-medium text-sm text-slate-900">{topic.title}</p>
                                {topic.description && (
                                  <p className="text-xs text-slate-500 mt-0.5">{topic.description}</p>
                                )}
                                <div className="mt-2 space-y-1">
                                  <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1">
                                    <Target className="h-3 w-3 text-indigo-600" /> Learning Objectives
                                  </p>
                                  <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5">
                                    {topic.learningObjectives.map((lo, idx) => (
                                      <li key={idx}>{lo}</li>
                                    ))}
                                  </ul>
                                </div>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      )}

      {/* Create Subject Modal */}
      <Modal open={subjectModal} onClose={() => setSubjectModal(false)} title="Create Subject">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createSubjectMutation.mutate();
          }}
          className="space-y-4"
        >
          {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}
          <div>
            <Label>Subject Code</Label>
            <Input value={subjCode} onChange={(e) => setSubjCode(e.target.value)} placeholder="STAT-201" required />
          </div>
          <div>
            <Label>Subject Title</Label>
            <Input
              value={subjTitle}
              onChange={(e) => setSubjTitle(e.target.value)}
              placeholder="Applied Statistics & Data Analysis"
              required
            />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={subjDesc} onChange={(e) => setSubjDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setSubjectModal(false)}>Cancel</Button>
            <Button type="submit" loading={createSubjectMutation.isPending}>Create Subject</Button>
          </div>
        </form>
      </Modal>

      {/* Create Chapter Modal */}
      <Modal open={chapterModal} onClose={() => setChapterModal(false)} title="Add Chapter">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createChapterMutation.mutate();
          }}
          className="space-y-4"
        >
          {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}
          <div>
            <Label>Chapter Title</Label>
            <Input value={chapTitle} onChange={(e) => setChapTitle(e.target.value)} placeholder="Chapter 1: Foundations" required />
          </div>
          <div>
            <Label>Description</Label>
            <Textarea value={chapDesc} onChange={(e) => setChapDesc(e.target.value)} />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setChapterModal(false)}>Cancel</Button>
            <Button type="submit" loading={createChapterMutation.isPending}>Save Chapter</Button>
          </div>
        </form>
      </Modal>

      {/* Create Topic Modal */}
      <Modal open={Boolean(topicModalChapterId)} onClose={() => setTopicModalChapterId(null)} title="Add Topic & Learning Objectives">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createTopicMutation.mutate();
          }}
          className="space-y-4"
        >
          {errorMsg && <p className="text-xs text-rose-600">{errorMsg}</p>}
          <div>
            <Label>Topic Title</Label>
            <Input value={topicTitle} onChange={(e) => setTopicTitle(e.target.value)} placeholder="Pearson Correlation" required />
          </div>
          <div>
            <Label>Description (Optional)</Label>
            <Input value={topicDesc} onChange={(e) => setTopicDesc(e.target.value)} />
          </div>
          <div>
            <Label>Learning Objectives (one per line)</Label>
            <Textarea
              value={topicObjectivesText}
              onChange={(e) => setTopicObjectivesText(e.target.value)}
              placeholder={"Distinguish positive and negative correlation.\nExplain why correlation does not imply causation."}
              required
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setTopicModalChapterId(null)}>Cancel</Button>
            <Button type="submit" loading={createTopicMutation.isPending}>Save Topic</Button>
          </div>
        </form>
      </Modal>

      {/* Enroll Students Modal */}
      <Modal
        open={enrollModalOpen}
        onClose={() => setEnrollModalOpen(false)}
        title="Assign Students to Subject"
        subtitle={subjectDetail ? `${subjectDetail.code} — ${subjectDetail.title}` : undefined}
      >
        <div className="space-y-4">
          <div className="max-h-64 overflow-y-auto space-y-2 border border-slate-200 rounded-lg p-3">
            {allStudents?.map((s) => (
              <label key={s.id} className="flex items-center justify-between text-sm cursor-pointer py-1">
                <span className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={enrolledStudentIds.includes(s.id)}
                    onChange={() =>
                      setEnrolledStudentIds((prev) =>
                        prev.includes(s.id) ? prev.filter((id) => id !== s.id) : [...prev, s.id]
                      )
                    }
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-medium text-slate-800">{s.fullName}</span>
                </span>
                <span className="text-xs text-slate-400">{s.studentCode || s.email}</span>
              </label>
            ))}
          </div>
          <div className="flex justify-end gap-2">
            <Button variant="outline" onClick={() => setEnrollModalOpen(false)}>Cancel</Button>
            <Button loading={enrollMutation.isPending} onClick={() => enrollMutation.mutate()}>
              Save Enrollments
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
};
