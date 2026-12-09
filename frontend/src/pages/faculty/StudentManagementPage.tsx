import React, { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Edit2, Eye, Plus, Search, UserPlus } from 'lucide-react';
import { subjectsService, usersService } from '@/services/endpoints';
import { Card, CardContent } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label, Select } from '@/components/ui/Input';
import { Badge, statusBadgeVariant } from '@/components/ui/Badge';
import { Modal } from '@/components/ui/Modal';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { extractErrorMessage, formatDate } from '@/utils/format';
import type { User } from '@/types';

export const StudentManagementPage: React.FC = () => {
  const queryClient = useQueryClient();
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<User | null>(null);
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [formError, setFormError] = useState<string | null>(null);

  // Form state
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [studentCode, setStudentCode] = useState('');
  const [classYear, setClassYear] = useState('');
  const [password, setPassword] = useState('');
  const [status, setStatus] = useState<'ACTIVE' | 'INACTIVE'>('ACTIVE');
  const [selectedSubjectIds, setSelectedSubjectIds] = useState<string[]>([]);

  const { data: students, isLoading, error, refetch } = useQuery({
    queryKey: ['students', search, subjectFilter, statusFilter],
    queryFn: () =>
      usersService.list({
        role: 'STUDENT',
        ...(search ? { search } : {}),
        ...(subjectFilter ? { subjectId: subjectFilter } : {}),
        ...(statusFilter ? { status: statusFilter } : {}),
      }),
  });

  const { data: subjects } = useQuery({
    queryKey: ['subjects'],
    queryFn: subjectsService.list,
  });

  const { data: studentProfile, isLoading: loadingProfile } = useQuery({
    queryKey: ['student-profile', selectedStudentId],
    queryFn: () => usersService.getById(selectedStudentId!),
    enabled: Boolean(selectedStudentId),
  });

  const saveMutation = useMutation({
    mutationFn: async () => {
      if (editingStudent) {
        return usersService.update(editingStudent.id, {
          fullName,
          email,
          studentCode: studentCode || null,
          classYear: classYear || null,
          status,
          ...(password ? { password } : {}),
          subjectIds: selectedSubjectIds,
        });
      }
      return usersService.create({
        fullName,
        email,
        password,
        role: 'STUDENT',
        studentCode: studentCode || undefined,
        classYear: classYear || undefined,
        status,
        subjectIds: selectedSubjectIds,
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['students'] });
      setModalOpen(false);
    },
    onError: (err) => setFormError(extractErrorMessage(err)),
  });

  const openCreateModal = () => {
    setEditingStudent(null);
    setFullName('');
    setEmail('');
    setStudentCode('');
    setClassYear('Year 2 - Section A');
    setPassword('');
    setStatus('ACTIVE');
    setSelectedSubjectIds([]);
    setFormError(null);
    setModalOpen(true);
  };

  const openEditModal = (s: User) => {
    setEditingStudent(s);
    setFullName(s.fullName);
    setEmail(s.email);
    setStudentCode(s.studentCode || '');
    setClassYear(s.classYear || '');
    setPassword('');
    setStatus(s.status);
    setSelectedSubjectIds(s.enrollments?.map((e) => e.subjectId) || []);
    setFormError(null);
    setModalOpen(true);
  };

  const toggleSubjectSelection = (id: string) => {
    setSelectedSubjectIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Student Management</h1>
          <p className="text-sm text-slate-500 mt-1">Create student accounts, enroll in subjects, and inspect individual progress</p>
        </div>
        <Button onClick={openCreateModal}>
          <UserPlus className="h-4 w-4" />
          Add Student
        </Button>
      </div>

      {/* Filters */}
      <Card>
        <CardContent className="p-4 grid sm:grid-cols-3 gap-3">
          <div className="relative">
            <Search className="h-4 w-4 text-slate-400 absolute left-3 top-3" />
            <Input
              className="pl-9"
              placeholder="Search name, email, or student ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <Select value={subjectFilter} onChange={(e) => setSubjectFilter(e.target.value)}>
            <option value="">All Subjects</option>
            {subjects?.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} — {s.title}
              </option>
            ))}
          </Select>
          <Select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
            <option value="">All Statuses</option>
            <option value="ACTIVE">Active</option>
            <option value="INACTIVE">Inactive</option>
          </Select>
        </CardContent>
      </Card>

      {isLoading ? (
        <LoadingState message="Loading students..." />
      ) : error ? (
        <ErrorState message={extractErrorMessage(error)} onRetry={() => refetch()} />
      ) : !students || students.length === 0 ? (
        <EmptyState
          title="No students found"
          description="Create your first student account or adjust your search filters."
          action={
            <Button onClick={openCreateModal}>
              <Plus className="h-4 w-4" /> Add Student
            </Button>
          }
        />
      ) : (
        <Card className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-slate-50 border-b border-slate-200 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-5 py-3.5 font-semibold">Student</th>
                  <th className="px-5 py-3.5 font-semibold">Student ID</th>
                  <th className="px-5 py-3.5 font-semibold">Class / Year</th>
                  <th className="px-5 py-3.5 font-semibold">Enrolled Subjects</th>
                  <th className="px-5 py-3.5 font-semibold">Status</th>
                  <th className="px-5 py-3.5 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {students.map((s) => (
                  <tr key={s.id} className="hover:bg-slate-50/70">
                    <td className="px-5 py-3.5">
                      <p className="font-medium text-slate-900">{s.fullName}</p>
                      <p className="text-xs text-slate-500">{s.email}</p>
                    </td>
                    <td className="px-5 py-3.5 font-mono text-xs text-slate-700">{s.studentCode || '—'}</td>
                    <td className="px-5 py-3.5 text-slate-600">{s.classYear || '—'}</td>
                    <td className="px-5 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {s.enrollments && s.enrollments.length > 0 ? (
                          s.enrollments.map((e) => (
                            <Badge key={e.id} variant="indigo">
                              {e.subject.code}
                            </Badge>
                          ))
                        ) : (
                          <span className="text-xs text-slate-400">None</span>
                        )}
                      </div>
                    </td>
                    <td className="px-5 py-3.5">
                      <Badge variant={statusBadgeVariant(s.status)}>{s.status}</Badge>
                    </td>
                    <td className="px-5 py-3.5 text-right space-x-2">
                      <Button variant="ghost" size="sm" onClick={() => setSelectedStudentId(s.id)}>
                        <Eye className="h-3.5 w-3.5" /> Profile
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => openEditModal(s)}>
                        <Edit2 className="h-3.5 w-3.5" /> Edit
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {/* Create/Edit Student Modal */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingStudent ? 'Edit Student Account' : 'Create Student Account'}
        subtitle="Manage credentials, academic metadata, and subject enrollments"
      >
        <form
          onSubmit={(e) => {
            e.preventDefault();
            saveMutation.mutate();
          }}
          className="space-y-4"
        >
          {formError && (
            <div className="rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
              {formError}
            </div>
          )}

          <div>
            <Label>Full Name</Label>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} required />
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Email</Label>
              <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div>
              <Label>Student ID</Label>
              <Input value={studentCode} onChange={(e) => setStudentCode(e.target.value)} placeholder="INT-2026-005" />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-3">
            <div>
              <Label>Class / Year</Label>
              <Input value={classYear} onChange={(e) => setClassYear(e.target.value)} placeholder="Year 2 - Section A" />
            </div>
            <div>
              <Label>Account Status</Label>
              <Select value={status} onChange={(e) => setStatus(e.target.value as 'ACTIVE' | 'INACTIVE')}>
                <option value="ACTIVE">Active</option>
                <option value="INACTIVE">Inactive</option>
              </Select>
            </div>
          </div>

          <div>
            <Label>{editingStudent ? 'Reset Password (Optional)' : 'Initial Password'}</Label>
            <Input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required={!editingStudent}
              placeholder="Minimum 8 characters"
            />
          </div>

          <div>
            <Label>Assign to Subjects</Label>
            <div className="max-h-36 overflow-y-auto rounded-lg border border-slate-200 p-2.5 space-y-1.5">
              {subjects?.map((subj) => (
                <label key={subj.id} className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={selectedSubjectIds.includes(subj.id)}
                    onChange={() => toggleSubjectSelection(subj.id)}
                    className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                  />
                  <span>
                    <strong>{subj.code}</strong> — {subj.title}
                  </span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={saveMutation.isPending}>
              {editingStudent ? 'Save Changes' : 'Create Student'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Student Profile & Progress Modal */}
      <Modal
        open={Boolean(selectedStudentId)}
        onClose={() => setSelectedStudentId(null)}
        title={studentProfile?.fullName || 'Student Profile'}
        subtitle={studentProfile ? `${studentProfile.studentCode || 'No ID'} · ${studentProfile.email}` : undefined}
        maxWidth="max-w-2xl"
      >
        {loadingProfile ? (
          <LoadingState message="Loading student academic record..." />
        ) : studentProfile ? (
          <div className="space-y-5">
            {studentProfile.progress && (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <p className="text-xs text-slate-500">Completion</p>
                  <p className="text-lg font-bold text-slate-900">
                    {studentProfile.progress.summary.completedAssignments}/{studentProfile.progress.summary.totalAssignments}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <p className="text-xs text-slate-500">Overdue</p>
                  <p className="text-lg font-bold text-rose-600">
                    {studentProfile.progress.summary.overdueAssignments}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <p className="text-xs text-slate-500">Total Marks</p>
                  <p className="text-lg font-bold text-slate-900">
                    {studentProfile.progress.summary.marksObtained}/{studentProfile.progress.summary.totalMarks}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 border border-slate-200 p-3">
                  <p className="text-xs text-slate-500">Average</p>
                  <p className="text-lg font-bold text-indigo-600">
                    {studentProfile.progress.summary.averagePercentage}%
                  </p>
                </div>
              </div>
            )}

            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-2">Assignment Submissions & Feedback</h4>
              {!studentProfile.submissions || studentProfile.submissions.length === 0 ? (
                <p className="text-sm text-slate-500">No submissions recorded yet.</p>
              ) : (
                <div className="space-y-2">
                  {studentProfile.submissions.map((sub) => (
                    <div key={sub.id} className="rounded-lg border border-slate-200 p-3 text-sm">
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-medium text-slate-900">{sub.assignment?.title}</span>
                        <Badge variant={statusBadgeVariant(sub.status)}>
                          {sub.evaluation
                            ? `${sub.evaluation.totalMarksAwarded}/${sub.evaluation.maxMarks}`
                            : sub.status}
                        </Badge>
                      </div>
                      <p className="text-xs text-slate-500 mt-1">
                        Submitted: {formatDate(sub.submittedAt)}
                      </p>
                      {sub.evaluation?.overallFeedback && (
                        <p className="text-xs text-slate-700 bg-slate-50 rounded p-2 mt-2">
                          Feedback: {sub.evaluation.overallFeedback}
                        </p>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        ) : null}
      </Modal>
    </div>
  );
};
