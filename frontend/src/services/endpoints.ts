import { api } from './api';
import type {
  AiActionType,
  AiConversation,
  Assignment,
  FacultyAnalytics,
  NotificationItem,
  PersonalizedQuestion,
  StudentProgress,
  StudentQuestionSet,
  StudyMaterial,
  Subject,
  Submission,
  User,
} from '@/types';

export const authService = {
  async login(payload: { email: string; password: string }) {
    const { data } = await api.post('/auth/login', payload);
    return data.data as { user: User; token: string };
  },
  async register(payload: {
    email: string;
    password: string;
    fullName: string;
    role: 'FACULTY' | 'STUDENT';
    studentCode?: string;
    classYear?: string;
    department?: string;
  }) {
    const { data } = await api.post('/auth/register', payload);
    return data.data as { user: User; token: string };
  },
  async logout() {
    await api.post('/auth/logout');
  },
  async me() {
    const { data } = await api.get('/auth/me');
    return data.data.user as User;
  },
  async updateProfile(payload: Record<string, unknown>) {
    const { data } = await api.put('/auth/me', payload);
    return data.data.user as User;
  },
};

export const usersService = {
  async list(params?: { role?: string; search?: string; status?: string; subjectId?: string; classYear?: string }) {
    const { data } = await api.get('/users', { params });
    return data.data as User[];
  },
  async getById(id: string) {
    const { data } = await api.get(`/users/${id}`);
    return data.data as User & { progress?: StudentProgress | null; submissions?: Submission[] };
  },
  async create(payload: Record<string, unknown>) {
    const { data } = await api.post('/users', payload);
    return data.data as User;
  },
  async update(id: string, payload: Record<string, unknown>) {
    const { data } = await api.put(`/users/${id}`, payload);
    return data.data as User;
  },
  async remove(id: string) {
    await api.delete(`/users/${id}`);
  },
};

export const subjectsService = {
  async list() {
    const { data } = await api.get('/subjects');
    return data.data as Subject[];
  },
  async getById(id: string) {
    const { data } = await api.get(`/subjects/${id}`);
    return data.data as Subject;
  },
  async getStructure(id: string) {
    const { data } = await api.get(`/subjects/${id}/structure`);
    return data.data as Subject;
  },
  async create(payload: { code: string; title: string; description?: string }) {
    const { data } = await api.post('/subjects', payload);
    return data.data as Subject;
  },
  async update(id: string, payload: Partial<{ code: string; title: string; description: string }>) {
    const { data } = await api.put(`/subjects/${id}`, payload);
    return data.data as Subject;
  },
  async createChapter(subjectId: string, payload: { title: string; description?: string }) {
    const { data } = await api.post(`/subjects/${subjectId}/chapters`, payload);
    return data.data;
  },
  async createTopic(chapterId: string, payload: { title: string; description?: string; learningObjectives: string[] }) {
    const { data } = await api.post(`/chapters/${chapterId}/topics`, payload);
    return data.data;
  },
  async assignStudents(subjectId: string, studentIds: string[]) {
    const { data } = await api.put(`/subjects/${subjectId}/enrollments`, { studentIds });
    return data.data;
  },
};

export const materialsService = {
  async list(params?: { subjectId?: string; approvedOnly?: boolean }) {
    const { data } = await api.get('/materials', { params });
    return data.data as StudyMaterial[];
  },
  async create(formData: FormData) {
    const { data } = await api.post('/materials', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data.data as StudyMaterial;
  },
  async update(id: string, payload: Record<string, unknown>) {
    const { data } = await api.put(`/materials/${id}`, payload);
    return data.data as StudyMaterial;
  },
  async remove(id: string) {
    await api.delete(`/materials/${id}`);
  },
  getDownloadUrl(id: string, preview = false) {
    const base = import.meta.env.VITE_API_URL || '/api/v1';
    return `${base}/materials/${id}/download${preview ? '?preview=true' : ''}`;
  },
};

export const assignmentsService = {
  async list(params?: { subjectId?: string; status?: string }) {
    const { data } = await api.get('/assignments', { params });
    return data.data as Assignment[];
  },
  async getById(id: string) {
    const { data } = await api.get(`/assignments/${id}`);
    return data.data as Assignment;
  },
  async create(payload: Record<string, unknown>) {
    const { data } = await api.post('/assignments', payload);
    return data.data as Assignment;
  },
  async generateQuestions(id: string) {
    const { data } = await api.post(`/assignments/${id}/generate-questions`);
    return data.data as StudentQuestionSet[];
  },
  async getQuestionSets(id: string) {
    const { data } = await api.get(`/assignments/${id}/question-sets`);
    return data.data as StudentQuestionSet[];
  },
  async updatePersonalizedQuestion(questionId: string, payload: Partial<PersonalizedQuestion>) {
    const { data } = await api.put(`/personalized-questions/${questionId}`, payload);
    return data.data as PersonalizedQuestion;
  },
  async regeneratePersonalizedQuestion(questionId: string) {
    const { data } = await api.post(`/personalized-questions/${questionId}/regenerate`);
    return data.data as PersonalizedQuestion;
  },
  async deletePersonalizedQuestion(questionId: string) {
    await api.delete(`/personalized-questions/${questionId}`);
  },
  async approve(id: string) {
    const { data } = await api.post(`/assignments/${id}/approve`);
    return data.data as Assignment;
  },
  async publish(id: string) {
    const { data } = await api.post(`/assignments/${id}/publish`);
    return data.data as Assignment;
  },
  async listStudentAssignments() {
    const { data } = await api.get('/students/me/assignments');
    return data.data as Array<
      Assignment & {
        questionSetId: string | null;
        submission: {
          id: string;
          status: string;
          submittedAt?: string | null;
          lastSavedAt: string;
          evaluation?: { totalMarksAwarded: number; maxMarks: number; overallFeedback?: string | null } | null;
        } | null;
      }
    >;
  },
  async getStudentAssignmentWorkspace(id: string) {
    const { data } = await api.get(`/students/me/assignments/${id}`);
    return data.data as Assignment & {
      materials: StudyMaterial[];
      questionSet: StudentQuestionSet;
      submission: Submission | null;
    };
  },
};

export const submissionsService = {
  async saveDraft(assignmentId: string, answers: Array<{ personalizedQuestionId: string; answerText: string }>) {
    const { data } = await api.put(`/assignments/${assignmentId}/draft`, { answers });
    return data.data as Submission;
  },
  async submit(assignmentId: string, answers: Array<{ personalizedQuestionId: string; answerText: string }>) {
    const { data } = await api.post(`/assignments/${assignmentId}/submissions`, { answers });
    return data.data as Submission;
  },
  async listFacultySubmissions(params?: { assignmentId?: string; status?: string }) {
    const { data } = await api.get('/faculty/submissions', { params });
    return data.data as Submission[];
  },
  async getById(id: string) {
    const { data } = await api.get(`/submissions/${id}`);
    return data.data as Submission;
  },
  async evaluate(
    id: string,
    payload: {
      totalMarksAwarded: number;
      overallFeedback?: string;
      isReleased?: boolean;
      questionFeedback?: Array<{ questionId: string; marksAwarded: number; maxMarks: number; comment?: string }>;
      note?: string;
    }
  ) {
    const { data } = await api.post(`/submissions/${id}/evaluate`, payload);
    return data.data;
  },
  async reopen(id: string) {
    const { data } = await api.post(`/submissions/${id}/reopen`);
    return data.data as Submission;
  },
  async updateAiFlag(flagId: string, payload: { status: string; facultyNote?: string }) {
    const { data } = await api.patch(`/ai-flags/${flagId}`, payload);
    return data.data;
  },
};

export const aiService = {
  async getStatus() {
    const { data } = await api.get('/ai/status');
    return data.data as { configured: boolean; provider: string; model: string };
  },
  async requestHint(payload: {
    assignmentId?: string;
    personalizedQuestionId?: string;
    conversationId?: string;
    actionType: AiActionType;
    message: string;
    studentAttempt?: string;
  }) {
    const { data } = await api.post('/ai/hints', payload);
    return data.data as {
      conversationId: string;
      message: AiConversation['messages'][number];
      sourceUsed: string;
    };
  },
  async requestEvaluationSuggestion(submissionId: string) {
    const { data } = await api.post('/ai/evaluate', { submissionId });
    return data.data as {
      suggestedTotalMarks: number;
      reasoning: string;
      perQuestionSuggestions: Array<{ questionId: string; suggestedMarks: number; maxMarks: number; comment: string }>;
    };
  },
  async listConversations(assignmentId?: string) {
    const { data } = await api.get('/ai/conversations', { params: { assignmentId } });
    return data.data as AiConversation[];
  },
};

export const analyticsService = {
  async getStudentProgress() {
    const { data } = await api.get('/students/me/progress');
    return data.data as StudentProgress;
  },
  async getFacultyAnalytics(params?: { subjectId?: string; startDate?: string; endDate?: string }) {
    const { data } = await api.get('/faculty/analytics', { params });
    return data.data as FacultyAnalytics;
  },
};

export const notificationsService = {
  async list() {
    const { data } = await api.get('/notifications');
    return {
      items: data.data as NotificationItem[],
      unreadCount: (data.meta?.unreadCount as number) || 0,
    };
  },
  async markRead(id: string) {
    await api.patch(`/notifications/${id}/read`);
  },
  async markAllRead() {
    await api.patch('/notifications/read-all');
  },
};
