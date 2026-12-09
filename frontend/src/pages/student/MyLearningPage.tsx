import React, { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { BookOpen, GraduationCap, Target } from 'lucide-react';
import { subjectsService } from '@/services/endpoints';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage } from '@/utils/format';

export const MyLearningPage: React.FC = () => {
  const [selectedSubjectId, setSelectedSubjectId] = useState<string | null>(null);

  const { data: subjects, isLoading, error, refetch } = useQuery({
    queryKey: ['student-subjects'],
    queryFn: subjectsService.list,
  });

  const activeSubjectId = selectedSubjectId || subjects?.[0]?.id || null;

  const { data: structure, isLoading: loadingStruct } = useQuery({
    queryKey: ['subject-structure', activeSubjectId],
    queryFn: () => subjectsService.getStructure(activeSubjectId!),
    enabled: Boolean(activeSubjectId),
  });

  if (isLoading) return <LoadingState message="Loading your courses..." />;
  if (error) return <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />;

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">My Learning</h1>
        <p className="text-sm text-slate-500 mt-1">
          Explore chapters, topics, and learning objectives for your enrolled subjects
        </p>
      </div>

      {!subjects || subjects.length === 0 ? (
        <EmptyState
          icon={<GraduationCap className="h-5 w-5" />}
          title="No enrolled subjects yet"
          description="Once your instructor assigns you to a subject, its syllabus and topics will appear here."
        />
      ) : (
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="space-y-3">
            {subjects.map((s) => (
              <button
                key={s.id}
                type="button"
                onClick={() => setSelectedSubjectId(s.id)}
                className={`w-full text-left rounded-xl border p-4 transition-all ${
                  s.id === activeSubjectId
                    ? 'bg-indigo-50/70 border-indigo-300 shadow-sm'
                    : 'bg-white border-slate-200 hover:border-slate-300'
                }`}
              >
                <Badge variant="indigo">{s.code}</Badge>
                <h3 className="font-semibold text-slate-900 mt-2">{s.title}</h3>
                {s.description && <p className="text-xs text-slate-500 mt-1 line-clamp-2">{s.description}</p>}
              </button>
            ))}
          </div>

          <div className="lg:col-span-2">
            {loadingStruct ? (
              <LoadingState message="Loading syllabus..." />
            ) : structure ? (
              <Card>
                <CardHeader>
                  <div className="flex items-center gap-2">
                    <BookOpen className="h-5 w-5 text-indigo-600" />
                    <CardTitle>{structure.title}</CardTitle>
                  </div>
                  <CardDescription>{structure.description}</CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  {!structure.chapters || structure.chapters.length === 0 ? (
                    <p className="text-sm text-slate-500">No chapters published in this subject yet.</p>
                  ) : (
                    structure.chapters.map((ch) => (
                      <div key={ch.id} className="rounded-xl border border-slate-200 bg-slate-50/50 p-4 space-y-3">
                        <h4 className="font-semibold text-slate-900">{ch.title}</h4>
                        {ch.description && <p className="text-xs text-slate-500">{ch.description}</p>}
                        <div className="space-y-2.5 pl-3 border-l-2 border-indigo-200">
                          {ch.topics.map((t) => (
                            <div key={t.id} className="rounded-lg bg-white border border-slate-200 p-3.5">
                              <h5 className="font-medium text-sm text-slate-900">{t.title}</h5>
                              {t.description && <p className="text-xs text-slate-500 mt-0.5">{t.description}</p>}
                              <div className="mt-2">
                                <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-400 flex items-center gap-1 mb-1">
                                  <Target className="h-3 w-3 text-indigo-600" /> Learning Objectives
                                </p>
                                <ul className="list-disc list-inside text-xs text-slate-700 space-y-0.5">
                                  {t.learningObjectives.map((lo, idx) => (
                                    <li key={idx}>{lo}</li>
                                  ))}
                                </ul>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    ))
                  )}
                </CardContent>
              </Card>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
};
