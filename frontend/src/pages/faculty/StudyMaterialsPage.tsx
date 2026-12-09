import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CheckCircle2, Download, FileText, Plus, ShieldAlert, Trash2, Upload } from 'lucide-react';
import { materialsService, subjectsService } from '@/services/endpoints';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select, Textarea } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatDate } from '@/utils/format';

export const StudyMaterialsPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [subjectFilter, setSubjectFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [subjectId, setSubjectId] = useState('');
  const [chapterId, setChapterId] = useState('');
  const [topicId, setTopicId] = useState('');
  const [contentText, setContentText] = useState('');
  const [isApproved, setIsApproved] = useState(true);
  const [file, setFile] = useState<File | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  const { data: subjects } = useQuery({ queryKey: ['subjects'], queryFn: subjectsService.list });

  const { data: selectedSubjectStructure } = useQuery({
    queryKey: ['subject-structure', subjectId],
    queryFn: () => subjectsService.getStructure(subjectId),
    enabled: Boolean(subjectId),
  });

  const { data: materials, isLoading, error, refetch } = useQuery({
    queryKey: ['materials', subjectFilter],
    queryFn: () => materialsService.list(subjectFilter ? { subjectId: subjectFilter } : undefined),
  });

  const createMutation = useMutation({
    mutationFn: async () => {
      const fd = new FormData();
      fd.append('title', title);
      if (description) fd.append('description', description);
      fd.append('subjectId', subjectId);
      if (chapterId) fd.append('chapterId', chapterId);
      if (topicId) fd.append('topicId', topicId);
      if (contentText) fd.append('contentText', contentText);
      fd.append('isApproved', String(isApproved));
      fd.append('type', file ? (file.name.endsWith('.pdf') ? 'PDF' : 'DOCUMENT') : 'NOTE');
      if (file) fd.append('file', file);
      return materialsService.create(fd);
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['materials'] });
      setModalOpen(false);
      setTitle('');
      setDescription('');
      setContentText('');
      setFile(null);
    },
    onError: (err) => setFormError(extractErrorMessage(err)),
  });

  const toggleApproveMutation = useMutation({
    mutationFn: ({ id, nextApproved }: { id: string; nextApproved: boolean }) =>
      materialsService.update(id, { isApproved: nextApproved }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['materials'] }),
  });

  const deleteMutation = useMutation({
    mutationFn: materialsService.remove,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['materials'] }),
  });

  const chapters = selectedSubjectStructure?.chapters || [];
  const topics = chapters.find((c) => c.id === chapterId)?.topics || [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Study Materials</h1>
          <p className="text-sm text-slate-500 mt-1">
            Upload PDFs, documents, or curated notes. Only faculty-approved materials feed AI questions & hints.
          </p>
        </div>
        <Button
          onClick={() => {
            setFormError(null);
            setSubjectId(subjects?.[0]?.id || '');
            setModalOpen(true);
          }}
        >
          <Plus className="h-4 w-4" />
          Upload / Add Material
        </Button>
      </div>

      <Card>
        <CardContent className="p-4 flex flex-wrap items-center gap-3">
          <div className="w-full sm:w-72">
            <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
              <option value="">All Subjects</option>
              {subjects?.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.code} — {s.title}
                </option>
              ))}
            </Select>
          </div>
        </CardContent>
      </Card>

      {isLoading ? (
        <LoadingState message="Loading study materials..." />
      ) : error ? (
        <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />
      ) : !materials || materials.length === 0 ? (
        <EmptyState
          icon={<FileText className="h-5 w-5" />}
          title="No study materials yet"
          description="Upload a PDF or add lecture notes to make them available to students and AI generation."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {materials.map((mat) => (
            <Card key={mat.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2 flex-wrap">
                      <Badge variant="indigo">{mat.subject?.code}</Badge>
                      <Badge variant="neutral">{mat.type}</Badge>
                      {mat.isApproved ? (
                        <Badge variant="emerald">
                          <CheckCircle2 className="h-3 w-3" /> Approved Source
                        </Badge>
                      ) : (
                        <Badge variant="amber">
                          <ShieldAlert className="h-3 w-3" /> Pending Approval
                        </Badge>
                      )}
                    </div>
                    <h3 className="font-semibold text-slate-900 mt-2">{mat.title}</h3>
                    {mat.description && <p className="text-xs text-slate-500 mt-1">{mat.description}</p>}
                  </div>
                </div>

                {(mat.chapter || mat.topic) && (
                  <p className="text-xs text-slate-500">
                    {mat.chapter?.title} {mat.topic ? `→ ${mat.topic.title}` : ''}
                  </p>
                )}

                {mat.contentText && (
                  <p className="text-xs text-slate-600 bg-slate-50 border border-slate-100 rounded-lg p-3 line-clamp-3">
                    {mat.contentText}
                  </p>
                )}

                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-400">
                  <span>Added {formatDate(mat.createdAt)}</span>
                  <div className="flex items-center gap-2">
                    {mat.fileName && (
                      <a
                        href={materialsService.getDownloadUrl(mat.id, true)}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1 text-indigo-600 hover:underline font-medium"
                      >
                        <Download className="h-3.5 w-3.5" /> {mat.fileName}
                      </a>
                    )}
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => toggleApproveMutation.mutate({ id: mat.id, nextApproved: !mat.isApproved })}
                    >
                      {mat.isApproved ? 'Unapprove' : 'Approve'}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => deleteMutation.mutate(mat.id)}
                      className="text-rose-600 hover:text-rose-700"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Add Study Material"
        subtitle="Upload a PDF/document (up to 10MB) or write curated lecture notes"
        maxWidth="max-w-xl"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            createMutation.mutate();
          }}
          className="space-y-4"
        >
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <Label>Material Title</Label>
            <Input value={title} onChange={(e) => setTitle(e.target.value)} required />
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <Label>Subject</Label>
              <Select
                value={subjectId}
                onChange={(e) => {
                  setSubjectId(e.target.value);
                  setChapterId('');
                  setTopicId('');
                }}
                required
              >
                <option value="">Select...</option>
                {subjects?.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.code} — {s.title}
                  </option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Chapter (Optional)</Label>
              <Select
                value={chapterId}
                onChange={(e) => {
                  setChapterId(e.target.value);
                  setTopicId('');
                }}
              >
                <option value="">All / None</option>
                {chapters.map((c) => (
                  <option key={c.id} value={c.id}>{c.title}</option>
                ))}
              </Select>
            </div>
            <div>
              <Label>Topic (Optional)</Label>
              <Select value={topicId} onChange={(e) => setTopicId(e.target.value)}>
                <option value="">All / None</option>
                {topics.map((t) => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </Select>
            </div>
          </div>

          <div>
            <Label>Description</Label>
            <Input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>

          <div>
            <Label>Upload PDF or Document (Optional)</Label>
            <label className="flex items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 p-4 text-sm text-slate-600 cursor-pointer hover:bg-slate-50">
              <Upload className="h-4 w-4 text-indigo-600" />
              <span>{file ? file.name : 'Choose PDF, TXT, MD, DOC, or DOCX'}</span>
              <input
                type="file"
                accept=".pdf,.txt,.md,.doc,.docx"
                className="hidden"
                onChange={(e) => setFile(e.target.files?.[0] || null)}
              />
            </label>
          </div>

          <div>
            <Label>Manual Notes / Reference Text</Label>
            <Textarea
              rows={5}
              value={contentText}
              onChange={(e) => setContentText(e.target.value)}
              placeholder="Paste or write key syllabus notes here (PDF text is also auto-extracted if uploaded)..."
            />
          </div>

          <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={isApproved}
              onChange={(e) => setIsApproved(e.target.checked)}
              className="rounded border-slate-300 text-indigo-600"
            />
            Mark as Faculty-Approved for AI Question Generation & Hints
          </label>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>Cancel</Button>
            <Button type="submit" loading={createMutation.isPending}>Save Material</Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
