import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { NotificationProvider } from './context/NotificationContext';
import ProtectedRoute from './components/common/ProtectedRoute';
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import UploadResumePage from './pages/UploadResumePage';
import AnalysesPage from './pages/AnalysesPage';
import AnalysisResultPage from './pages/AnalysisResultPage';
import JobsMatchesPage from './pages/JobsMatchesPage';
import SkillGapsPage from './pages/SkillGapsPage';
import ProfilePage from './pages/ProfilePage';
import AdminJobsPage from './pages/AdminJobsPage';
import AdminSkillsPage from './pages/AdminSkillsPage';
import AdminUsersPage from './pages/AdminUsersPage';
import AdminActivityPage from './pages/AdminActivityPage';
import NotFoundPage from './pages/NotFoundPage';
import ResumeCvConverterPage from './pages/ResumeCvConverterPage';
export default function App() {
  return (
    <BrowserRouter future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <AuthProvider>
        <NotificationProvider>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<LoginPage />} />
            <Route path="/dashboard" element={<ProtectedRoute allowedRole="JOB_SEEKER"><DashboardPage /></ProtectedRoute>} />
            <Route path="/upload" element={<ProtectedRoute allowedRole="JOB_SEEKER"><UploadResumePage /></ProtectedRoute>} />
            <Route path="/analyses/:id" element={<ProtectedRoute allowedRole="JOB_SEEKER"><AnalysisResultPage /></ProtectedRoute>} />
            <Route path="/analyses" element={<ProtectedRoute allowedRole="JOB_SEEKER"><AnalysesPage /></ProtectedRoute>} />
            <Route path="/jobs" element={<ProtectedRoute allowedRole="JOB_SEEKER"><JobsMatchesPage /></ProtectedRoute>} />
            <Route path="/skill-gaps" element={<ProtectedRoute allowedRole="JOB_SEEKER"><SkillGapsPage /></ProtectedRoute>} />
            <Route path="/profile" element={<ProtectedRoute allowedRole="JOB_SEEKER"><ProfilePage /></ProtectedRoute>} />
            <Route path="/converter" element={<ProtectedRoute allowedRole="JOB_SEEKER"><ResumeCvConverterPage /></ProtectedRoute>} />
            <Route path="/admin/jobs" element={<ProtectedRoute allowedRole="ADMIN"><AdminJobsPage /></ProtectedRoute>} />
            <Route path="/admin/skills" element={<ProtectedRoute allowedRole="ADMIN"><AdminSkillsPage /></ProtectedRoute>} />
            <Route path="/admin/users" element={<ProtectedRoute allowedRole="ADMIN"><AdminUsersPage /></ProtectedRoute>} />
            <Route path="/admin/activity" element={<ProtectedRoute allowedRole="ADMIN"><AdminActivityPage /></ProtectedRoute>} />
            <Route path="/admin" element={<Navigate to="/admin/activity" replace />} />
            <Route path="/" element={<LandingPage />} />
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </NotificationProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
