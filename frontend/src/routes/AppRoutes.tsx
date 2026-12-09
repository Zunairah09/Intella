import React from 'react';
import { Navigate, Route, Routes } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { DashboardLayout } from '@/layouts/DashboardLayout';
import { LandingPage } from '@/pages/LandingPage';
import { LoginPage } from '@/pages/LoginPage';
import { RegisterPage } from '@/pages/RegisterPage';
import { NotificationsPage } from '@/pages/shared/NotificationsPage';
import { ProfileSettingsPage } from '@/pages/shared/ProfileSettingsPage';

// Faculty Pages
import { FacultyDashboardPage } from '@/pages/faculty/FacultyDashboardPage';
import { StudentManagementPage } from '@/pages/faculty/StudentManagementPage';
import { SubjectsTopicsPage } from '@/pages/faculty/SubjectsTopicsPage';
import { StudyMaterialsPage } from '@/pages/faculty/StudyMaterialsPage';
import { AssignmentCreatePage } from '@/pages/faculty/AssignmentCreatePage';
import { AssignmentsManagePage } from '@/pages/faculty/AssignmentsManagePage';
import { QuestionReviewPage } from '@/pages/faculty/QuestionReviewPage';
import { SubmissionsEvaluationPage } from '@/pages/faculty/SubmissionsEvaluationPage';
import { FacultyAnalyticsPage } from '@/pages/faculty/FacultyAnalyticsPage';

// Student Pages
import { StudentDashboardPage } from '@/pages/student/StudentDashboardPage';
import { MyLearningPage } from '@/pages/student/MyLearningPage';
import { StudentMaterialsPage } from '@/pages/student/StudentMaterialsPage';
import { MyAssignmentsPage } from '@/pages/student/MyAssignmentsPage';
import { AssignmentWorkspacePage } from '@/pages/student/AssignmentWorkspacePage';
import { AiAssistantPage } from '@/pages/student/AiAssistantPage';
import { MyProgressPage } from '@/pages/student/MyProgressPage';

export const AppRoutes: React.FC = () => {
  return (
    <Routes>
      {/* Public Routes */}
      <Route path="/" element={<LandingPage />} />
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />

      {/* Faculty Portal */}
      <Route element={<ProtectedRoute allowedRoles={['FACULTY']} />}>
        <Route path="/faculty" element={<DashboardLayout />}>
          <Route index element={<FacultyDashboardPage />} />
          <Route path="students" element={<StudentManagementPage />} />
          <Route path="subjects" element={<SubjectsTopicsPage />} />
          <Route path="materials" element={<StudyMaterialsPage />} />
          <Route path="assignments/new" element={<AssignmentCreatePage />} />
          <Route path="assignments" element={<AssignmentsManagePage />} />
          <Route path="assignments/:id/review" element={<QuestionReviewPage />} />
          <Route path="question-review" element={<QuestionReviewPage />} />
          <Route path="submissions" element={<SubmissionsEvaluationPage />} />
          <Route path="submissions/:id" element={<SubmissionsEvaluationPage />} />
          <Route path="analytics" element={<FacultyAnalyticsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="settings" element={<ProfileSettingsPage />} />
        </Route>
      </Route>

      {/* Student Portal */}
      <Route element={<ProtectedRoute allowedRoles={['STUDENT']} />}>
        <Route path="/student" element={<DashboardLayout />}>
          <Route index element={<StudentDashboardPage />} />
          <Route path="learning" element={<MyLearningPage />} />
          <Route path="materials" element={<StudentMaterialsPage />} />
          <Route path="assignments" element={<MyAssignmentsPage />} />
          <Route path="assignments/:id" element={<AssignmentWorkspacePage />} />
          <Route path="assistant" element={<AiAssistantPage />} />
          <Route path="progress" element={<MyProgressPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="settings" element={<ProfileSettingsPage />} />
        </Route>
      </Route>

      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
