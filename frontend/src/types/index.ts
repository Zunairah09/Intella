export type UserRole = 'FACULTY' | 'STUDENT';
export type AccountStatus = 'ACTIVE' | 'INACTIVE';
export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD';
export type QuestionType = 'CONCEPTUAL' | 'APPLICATION' | 'PROBLEM_SOLVING' | 'SHORT_QUIZ' | 'SCENARIO';
export type AssignmentStatus =
  | 'DRAFT'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'PUBLISHED'
  | 'IN_PROGRESS'
  | 'SUBMITTED'
  | 'UNDER_REVIEW'
  | 'GRADED';
export type SubmissionStatus = 'DRAFT' | 'SUBMITTED' | 'UNDER_REVIEW' | 'GRADED' | 'REOPENED';
export type AiFlagStatus = 'PENDING_REVIEW' | 'REVIEWED' | 'UNRESOLVED' | 'DISMISSED';
export type AiActionType = 'HINT' | 'EXPLAIN' | 'SIMPLIFY' | 'GUIDING_QUESTION' | 'UNDERSTAND_MISTAKE' | 'GENERAL';

export interface User {
  id: string;
  email: string;
  fullName: string;
  role: UserRole;
  studentCode?: string | null;
  classYear?: string | null;
  department?: string | null;
  status: AccountStatus;
  createdAt?: string;
  enrollments?: Array<{
    id: string;
    subjectId: string;
    subject: { id: string; code: string; title: string };
  }>;
}

export interface Subject {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  facultyId: string;
  faculty?: { id: string; fullName: string; email: string };
  _count?: {
    chapters: number;
    enrollments: number;
    materials: number;
    assignments: number;
  };
  chapters?: Chapter[];
  enrollments?: Array<{
    id: string;
    studentId: string;
    student: User;
  }>;
}

export interface Chapter {
  id: string;
  subjectId: string;
  title: string;
  description?: string | null;
  orderIndex: number;
  topics: Topic[];
}

export interface Topic {
  id: string;
  chapterId: string;
  title: string;
  description?: string | null;
  learningObjectives: string[];
  orderIndex: number;
  materials?: StudyMaterial[];
}

export interface StudyMaterial {
  id: string;
  title: string;
  description?: string | null;
  type: 'PDF' | 'DOCUMENT' | 'NOTE';
  contentText?: string | null;
  fileName?: string | null;
  mimeType?: string | null;
  fileSize?: number | null;
  isApproved: boolean;
  subjectId: string;
  chapterId?: string | null;
  topicId?: string | null;
  subject?: { id: string; code: string; title: string };
  chapter?: { id: string; title: string } | null;
  topic?: { id: string; title: string } | null;
  uploadedBy?: { id: string; fullName: string };
  createdAt: string;
}

export interface PersonalizedQuestion {
  id: string;
  questionSetId: string;
  questionType: QuestionType;
  promptText: string;
  expectedRubric?: string | null;
  learningObjective?: string | null;
  marks: number;
  orderIndex: number;
  isEditedByFaculty?: boolean;
}

export interface StudentQuestionSet {
  id: string;
  assignmentId: string;
  studentId: string;
  status: string;
  generationSource: 'AI' | 'DEV_FALLBACK' | 'MANUAL';
  generationLog?: string | null;
  student?: { id: string; fullName: string; email: string; studentCode?: string | null; classYear?: string | null };
  questions: PersonalizedQuestion[];
}

export interface Assignment {
  id: string;
  title: string;
  instructions: string;
  subjectId: string;
  chapterId?: string | null;
  topicId?: string | null;
  learningObjectives: string[];
  difficulty: DifficultyLevel;
  totalMarks: number;
  deadline: string;
  status: AssignmentStatus;
  approvedAt?: string | null;
  publishedAt?: string | null;
  createdAt: string;
  subject: { id: string; code: string; title: string };
  chapter?: { id: string; title: string } | null;
  topic?: { id: string; title: string } | null;
  _count?: { targetStudents: number; questionSets: number; submissions: number };
  questions?: Array<{ id: string; questionType: QuestionType; marks: number; orderIndex: number; promptHint?: string | null }>;
  questionSets?: StudentQuestionSet[];
  targetStudents?: Array<{ student: User }>;
  materials?: Array<{ material: StudyMaterial }>;
}

export interface AiFlag {
  id: string;
  submissionId: string;
  answerId?: string | null;
  reason: string;
  confidenceLevel: 'LOW' | 'MEDIUM' | 'HIGH';
  indicatorLabel: string;
  status: AiFlagStatus;
  facultyNote?: string | null;
  createdAt: string;
  reviewedAt?: string | null;
  reviewedBy?: { id: string; fullName: string } | null;
}

export interface Evaluation {
  id: string;
  submissionId: string;
  totalMarksAwarded: number;
  maxMarks: number;
  aiSuggestedMarks?: number | null;
  aiReasoning?: string | null;
  overallFeedback?: string | null;
  questionFeedbackJson?: Array<{
    questionId: string;
    marksAwarded: number;
    maxMarks: number;
    comment?: string;
  }>;
  isReleased: boolean;
  evaluatedAt: string;
  history?: Array<{
    id: string;
    previousMarks: number | null;
    newMarks: number;
    feedback?: string | null;
    note?: string | null;
    createdAt: string;
    evaluator: { id: string; fullName: string };
  }>;
}

export interface Submission {
  id: string;
  assignmentId: string;
  studentId: string;
  questionSetId: string;
  status: SubmissionStatus;
  submittedAt?: string | null;
  lastSavedAt: string;
  student?: User;
  assignment?: Assignment;
  questionSet?: StudentQuestionSet;
  answers?: Array<{
    id: string;
    personalizedQuestionId: string;
    answerText: string;
  }>;
  evaluation?: Evaluation | null;
  aiFlags?: AiFlag[];
}

export interface StudentProgress {
  summary: {
    totalAssignments: number;
    completedAssignments: number;
    pendingAssignments: number;
    overdueAssignments: number;
    marksObtained: number;
    totalMarks: number;
    averagePercentage: number;
    completionRate: number;
  };
  subjectPerformance: Array<{
    subjectId: string;
    code: string;
    title: string;
    assignmentsCount: number;
    completedCount: number;
    marksObtained: number;
    totalMarks: number;
    averagePercentage: number;
    completionRate: number;
  }>;
  topicPerformance: Array<{
    topicId: string;
    title: string;
    subjectCode: string;
    assignmentsCount: number;
    completedCount: number;
    marksObtained: number;
    totalMarks: number;
    averagePercentage: number;
  }>;
  assignments: Array<{
    assignmentId: string;
    title: string;
    subjectCode: string;
    subjectTitle: string;
    topicTitle: string | null;
    deadline: string;
    status: string;
    marksObtained: number | null;
    totalMarks: number;
    isOverdue: boolean;
  }>;
}

export interface FacultyAnalytics {
  overview: {
    totalStudents: number;
    totalSubjects: number;
    totalAssignments: number;
    pendingSubmissions: number;
    completedAssignments: number;
    overdueAssignments: number;
    overallCompletionRate: number;
    averagePerformance: number;
  };
  completionChart: Array<{
    assignmentId: string;
    title: string;
    subjectCode: string;
    submitted: number;
    pending: number;
    overdue: number;
    total: number;
  }>;
  submissionTrends: Array<{ date: string; submissions: number }>;
  subjectPerformance: Array<{
    subjectId: string;
    code: string;
    title: string;
    marks: number;
    maxMarks: number;
    submissions: number;
    averagePercentage: number;
  }>;
  topicPerformance: Array<{
    topicId: string;
    title: string;
    subjectCode: string;
    marks: number;
    maxMarks: number;
    evaluatedCount: number;
    averagePercentage: number;
  }>;
  recentSubmissions: Array<{
    id: string;
    assignmentId: string;
    assignmentTitle: string;
    subjectCode: string;
    studentName: string;
    studentCode: string | null;
    status: string;
    submittedAt: string | null;
    marksAwarded: number | null;
    maxMarks: number;
    pendingFlagsCount: number;
  }>;
  upcomingDeadlines: Array<{
    id: string;
    title: string;
    subjectCode: string;
    deadline: string;
    status: string;
    assignedCount: number;
    submittedCount: number;
  }>;
  studentsNeedingSupport: Array<{
    studentId: string;
    fullName: string;
    studentCode: string | null;
    email: string;
    assignedCount: number;
    completedCount: number;
    overdueCount: number;
    marksObtained: number;
    totalMarks: number;
    averagePercentage: number | null;
  }>;
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: string;
  title: string;
  message: string;
  link?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface AiConversation {
  id: string;
  studentId: string;
  assignmentId?: string | null;
  title: string;
  createdAt: string;
  updatedAt: string;
  assignment?: { id: string; title: string } | null;
  messages: Array<{
    id: string;
    sender: 'STUDENT' | 'ASSISTANT';
    actionType: AiActionType;
    content: string;
    sourceUsed?: string | null;
    createdAt: string;
  }>;
}
