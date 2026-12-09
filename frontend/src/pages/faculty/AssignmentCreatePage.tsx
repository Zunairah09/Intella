import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { Plus, Sparkles, Trash2 } from 'lucide-react';
import { assignmentsService, materialsService, subjectsService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { extractErrorMessage } from '@/utils/format';
import type { DifficultyLevel, QuestionType } from '@/types';

interface BlueprintSlot {
  questionType: QuestionType;
  marks: number;
  promptHint: string;
}

export const AssignmentCreatePage: React.FC = () => {
  const navigate = useNavigate();

  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [learningObjectives, setLearningObjectives] = useState<string[]>([]);
  const [customObjective, setCustomObjective] = useState('');
  const [materialIds, setMaterialIds] = useState<string[]>([]);
  const [targetStudentIds, setTargetStudentIds] = useState<string[]>([]);

  const [title, setTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [difficulty, setDifficulty] = useState<DifficultyLevel>('MEDIUM');
  const [totalMarks, setTotalMarks] = useState(10);
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(Date.now() + 7 * 86400000);
    return d.toISOString().slice(0, 16);
  });

  const [questions, setQuestions] = useState<BlueprintSlot[]>([
    { questionType: 'CONCEPTUAL', marks: 5, promptHint: '' },
    { questionType: 'SCENARIO', marks: 5, promptHint: '' },
  ]);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const { data: subjects } = useQuery({ queryKey: ['subjects'], queryFn: subjectsService.list });

  const { data: subjectDetail } = useQuery({
    queryKey: ['subject-detail', subjectId],
    queryFn: () => subjectsService.getById(subjectId),
    enabled: Boolean(subjectId),
  });

  const { data: materials } = useQuery({
    queryKey: ['materials-approved', subjectId],
    queryFn: () => materialsService.list({ subjectId, approvedOnly: true }),
    enabled: Boolean(subjectId),
  });

  useEffect(() => {
    if (subjects && subjects.length > 0 && !subjectId) {
      setSubjectId(subjects[0].id);
    }
  }, [subjects, subjectId]);

  useEffect(() => {
    if (subjectDetail?.enrollments) {
      setTargetStudentIds(subjectDetail.enrollments.map((e) => e.studentId));
    }
  }, [subjectDetail]);

  const chapters = subjectDetail?.chapters || [];
  const topics = chapters.find((c) => c.id === chapterId)?.topics || [];
  const selectedTopic = topics.find((t) => t.id === topicId);

  useEffect(() => {
    if (selectedTopic) {
      setLearningObjectives(selectedTopic.learningObjectives);
    }
  }, [selectedTopic]);

  const currentQuestionMarksSum = questions.reduce((sum, q) => sum + Number(q.marks || 0), 0);
  const marksMatched = currentQuestionMarksSum === Number(totalMarks);

  const handleSubmit = async (mode: 'draft' | 'generate') => {
    setErrorMsg(null);
    if (!marksMatched) {
      setErrorMsg(`Question marks sum (${currentQuestionMarksSum}) must equal Total Marks (${totalMarks}).`);
      return;
    }
    if (materialIds.length === 0) {
      setErrorMsg('Select at least one faculty-approved study material.');
      return;
    }
    if (targetStudentIds.length === 0) {
      setErrorMsg('Assign at least one enrolled student.');
      return;
    }
    if (learningObjectives.length === 0) {
      setErrorMsg('Include at least one learning objective.');
      return;
    }

    setSubmitting(true);
    try {
      const created = await assignmentsService.create({
        title,
        instructions,
        subjectId,
        chapterId: chapterId || null,
        topicId: topicId || null,
        learningObjectives,
        materialIds,
        difficulty,
        totalMarks: Number(totalMarks),
        deadline: new Date(deadline).toISOString(),
        targetStudentIds,
        questions: questions.map((q, idx) => ({
          questionType: q.questionType,
          marks: Number(q.marks),
          orderIndex: idx + 1,
          promptHint: q.promptHint || null,
        })),
        saveAsDraft: mode === 'draft',
      });

      if (mode === 'generate') {
        await assignmentsService.generateQuestions(created.id);
        navigate(`/faculty/assignments/${created.id}/review`);
      } else {
        navigate('/faculty/assignments');
      }
    } catch (err) {
      setErrorMsg(extractErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Create Personalized Assignment</h1>
        <p className="text-sm text-slate-500 mt-1">
          Configure syllabus scope, approved sources, difficulty, and question blueprint. Each student receives distinct questions at equivalent rigor.
        </p>
      </div>

      {errorMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
          {errorMsg}
        </div>
      )}

      <Card>
        <CardHeader>
          <CardTitle>1. Curriculum & Approved Materials</CardTitle>
          <CardDescription>Bind the assignment to your subject hierarchy and approved reading materials</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <Label>Subject</Label>
              <Select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setChapterId('');
                  setTopicId('');
                  setMaterialIds([]);
                }}
              >
                {subjects?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.title}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Chapter</Label>
              <Select
                value={chapterId}
                onChange={(e) => {
                  setChapterId(e.target.value);
                  setTopicId('');
                }}
              >
                <option value="">Select chapter...</option>
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Topic</Label>
              <Select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                <option value="">Select topic...</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label>Learning Objectives</Label>
            <div className="flex gap-2 mb-2">
              <Input
                value={customObjective}
                onChange={(e) => setCustomObjective(e.target.value)}
                placeholder="Add learning objective..."
              />
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  if (customObjective.trim()) {
                    setLearningObjectives((prev) => [...prev, customObjective.trim()]);
                    setCustomObjective('');
                  }
                }}
              >
                Add
              </Button>
            </div>
            <div className="flex flex-wrap gap-2">
              {learningObjectives.map((lo, idx) => (
                <Badge key={idx} variant="indigo" className="py-1 px-2.5">
                  {lo}
                  <button
                    type="button"
                    onClick={() => setLearningObjectives((prev) => prev.filter((_, i) => i !== idx))}
                    className="ml-1.5 text-indigo-500 hover:text-indigo-900"
                  >
                    ×
                  </button>
                </Badge>
              ))}
            </div>
          </div>

          <div>
            <Label>Faculty-Approved Study Materials</Label>
            {!materials || materials.length === 0 ? (
              <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-lg p-3">
                No approved study materials found for this subject. Upload and approve a material first.
              </p>
            ) : (
              <div className="space-y-1.5 rounded-lg border border-slate-200 p-3">
                {materials.map((m) => (
                  <label key={m.id} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={materialIds.includes(m.id)}
                      onChange={() =>
                        setMaterialIds((prev) =>
                          prev.includes(m.id) ? prev.filter((id) => id !== m.id) : [...prev, m.id]
                        )
                      }
                      className="rounded border-slate-300 text-indigo-600"
                    />
                    <span className="font-medium">{m.title}</span>
                    <Badge variant="neutral">{m.type}</Badge>
                  </label>
                ))}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>2. Assignment Details & Difficulty</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div>
            <Label>Assignment Title</Label>
            <Input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Assignment 4: Correlation & Confounding Analysis"
              required
            />
          </div>
          <div>
            <Label>Student Instructions</Label>
            <Textarea
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
              placeholder="Explain all steps clearly using the approved lecture notes..."
              required
            />
          </div>
          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <Label>Difficulty (Uniform Across All Students)</Label>
              <Select value={difficulty} onChange={(e) => setDifficulty(e.target.value as DifficultyLevel)}>
                <option value="EASY">Easy</option>
                <option value="MEDIUM">Medium</option>
                <option value="HARD">Hard</option>
              </Select>
            </div>
            <div>
              <Label>Total Marks</Label>
              <Input
                type="number"
                min={1}
                value={totalMarks}
                onChange={(e) => setTotalMarks(Number(e.target.value))}
              />
            </div>
            <div>
              <Label>Submission Deadline</Label>
              <Input
                type="datetime-local"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle>3. Question Blueprint</CardTitle>
            <CardDescription>
              Marks sum: <strong className={marksMatched ? 'text-emerald-600' : 'text-rose-600'}>{currentQuestionMarksSum}</strong> / {totalMarks}
            </CardDescription>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => setQuestions((prev) => [...prev, { questionType: 'APPLICATION', marks: 5, promptHint: '' }])}
          >
            <Plus className="h-3.5 w-3.5" /> Add Slot
          </Button>
        </CardHeader>
        <CardContent className="space-y-3">
          {questions.map((q, idx) => (
            <div key={idx} className="grid sm:grid-cols-12 gap-3 items-end rounded-lg border border-slate-200 p-3 bg-slate-50/50">
              <div className="sm:col-span-4">
                <Label>Question {idx + 1} Type</Label>
                <Select
                  value={q.questionType}
                  onChange={(e) =>
                    setQuestions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, questionType: e.target.value as QuestionType } : item))
                    )
                  }
                >
                  <option value="CONCEPTUAL">Conceptual</option>
                  <option value="APPLICATION">Application-based</option>
                  <option value="PROBLEM_SOLVING">Problem-solving</option>
                  <option value="SHORT_QUIZ">Short quiz</option>
                  <option value="SCENARIO">Scenario-based</option>
                </Select>
              </div>
              <div className="sm:col-span-2">
                <Label>Marks</Label>
                <Input
                  type="number"
                  min={1}
                  value={q.marks}
                  onChange={(e) =>
                    setQuestions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, marks: Number(e.target.value) } : item))
                    )
                  }
                />
              </div>
              <div className="sm:col-span-5">
                <Label>Focus Guidance (Optional)</Label>
                <Input
                  value={q.promptHint}
                  onChange={(e) =>
                    setQuestions((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, promptHint: e.target.value } : item))
                    )
                  }
                  placeholder="e.g., Confounding variables"
                />
              </div>
              <div className="sm:col-span-1 flex justify-end">
                {questions.length > 1 && (
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => setQuestions((prev) => prev.filter((_, i) => i !== idx))}
                    className="text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </div>
          ))}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>4. Assigned Students ({targetStudentIds.length} selected)</CardTitle>
        </CardHeader>
        <CardContent>
          {!subjectDetail?.enrollments || subjectDetail.enrollments.length === 0 ? (
            <p className="text-sm text-slate-500">No students enrolled in this subject yet.</p>
          ) : (
            <div className="grid sm:grid-cols-2 gap-2">
              {subjectDetail.enrollments.map((enr) => (
                <label key={enr.studentId} className="flex items-center gap-2 rounded-lg border border-slate-200 p-2.5 text-sm cursor-pointer">
                  <input
                    type="checkbox"
                    checked={targetStudentIds.includes(enr.studentId)}
                    onChange={() =>
                      setTargetStudentIds((prev) =>
                        prev.includes(enr.studentId)
                          ? prev.filter((id) => id !== enr.studentId)
                          : [...prev, enr.studentId]
                      )
                    }
                    className="rounded border-slate-300 text-indigo-600"
                  />
                  <span className="font-medium text-slate-900">{enr.student.fullName}</span>
                  <span className="text-xs text-slate-400 ml-auto">{enr.student.studentCode}</span>
                </label>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      <div className="flex flex-wrap justify-end gap-3">
        <Button type="button" variant="outline" disabled={submitting} onClick={() => handleSubmit('draft')}>
          Save as Draft
        </Button>
        <Button type="button" loading={submitting} onClick={() => handleSubmit('generate')}>
          <Sparkles className="h-4 w-4" />
          Save & Generate Personalized Questions
        </Button>
      </div>
    </div>
  );
};
