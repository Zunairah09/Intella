import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { Download, FileText } from 'lucide-react';
import { materialsService, subjectsService } from '@/services/endpoints';
import { Card, CardContent } from '@/components/ui/Card';
import { Select } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatDate } from '@/utils/format';

export const StudentMaterialsPage: React.FC = () => {
  const [subjectId, setSubjectId] = useState('');

  const { data: subjects } = useQuery({ queryKey: ['student-subjects'], queryFn: subjectsService.list });

  const { data: materials, isLoading, error, refetch } = useQuery({
    queryKey: ['student-materials', subjectId],
    queryFn: () => materialsService.list(subjectId ? { subjectId } : undefined),
  });

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Approved Study Materials</h1>
        <p className="text-sm text-slate-500 mt-1">
          Read curated notes and download approved PDFs for your enrolled subjects
        </p>
      </div>

      <Card>
        <CardContent className="p-4">
          <div className="w-full sm:w-72">
            <Select value={subjectId} onChange={(e) => setSubjectId(e.target.value)}>
              <option value="">All Enrolled Subjects</option>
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
          title="No approved materials available"
          description="Materials approved by your instructors for your enrolled subjects will appear here."
        />
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {materials.map((m) => (
            <Card key={m.id}>
              <CardContent className="p-5 space-y-3">
                <div className="flex items-center gap-2 flex-wrap">
                  <Badge variant="indigo">{m.subject?.code}</Badge>
                  <Badge variant="neutral">{m.type}</Badge>
                </div>
                <h3 className="font-semibold text-slate-900">{m.title}</h3>
                {m.description && <p className="text-xs text-slate-500">{m.description}</p>}
                {(m.chapter || m.topic) && (
                  <p className="text-xs text-slate-400">
                    {m.chapter?.title} {m.topic ? `→ ${m.topic.title}` : ''}
                  </p>
                )}
                {m.contentText && (
                  <div className="rounded-lg bg-slate-50 border border-slate-100 p-3 text-xs text-slate-700 whitespace-pre-wrap max-h-48 overflow-y-auto">
                    {m.contentText}
                  </div>
                )}
                <div className="flex items-center justify-between pt-2 border-t border-slate-100 text-xs text-slate-400">
                  <span>Published {formatDate(m.createdAt)}</span>
                  {m.fileName && (
                    <a
                      href={materialsService.getDownloadUrl(m.id, false)}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 text-indigo-600 font-medium hover:underline"
                    >
                      <Download className="h-3.5 w-3.5" /> Download {m.fileName}
                    </a>
                  )}
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
};
