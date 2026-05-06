import { Navigate, Route, Routes } from 'react-router-dom'
import { AuthProvider, useAuth } from '@/auth/AuthContext'
import LoginPage from '@/pages/LoginPage'
import AppLayout from '@/layout/AppLayout'
import DashboardRouter from '@/pages/DashboardRouter'
import AdmissionsPage from '@/pages/AdmissionsPage'
import StudentsPage from '@/pages/StudentsPage'
import StudentDetailPage from '@/pages/StudentDetailPage'
import PhasePromotionPage from '@/pages/PhasePromotionPage'
import FacultyPage from '@/pages/FacultyPage'
import FacultyDetailPage from '@/pages/FacultyDetailPage'
import FeesPage from '@/pages/FeesPage'
import TimetablePage from '@/pages/TimetablePage'
import AttendancePage from '@/pages/AttendancePage'
import AssessmentsPage from '@/pages/AssessmentsPage'
import ExaminationsPage from '@/pages/ExaminationsPage'
import CertificatesPage from '@/pages/CertificatesPage'
import InternshipPage from '@/pages/InternshipPage'
import ClinicalPostingPage from '@/pages/ClinicalPostingPage'
import PayrollPage from '@/pages/PayrollPage'
import StorePage from '@/pages/StorePage'
import FeedbackPage from '@/pages/FeedbackPage'
import LMSPage from '@/pages/LMSPage'
import ProfilePage from '@/pages/ProfilePage'
import NotificationsPage from '@/pages/NotificationsPage'
import SettingsPage from '@/pages/SettingsPage'
import MyFeesPage from '@/pages/student/MyFeesPage'
import MyTimetablePage from '@/pages/student/MyTimetablePage'
import MyAttendancePage from '@/pages/student/MyAttendancePage'
import MyExamsPage from '@/pages/student/MyExamsPage'
import MyAssessmentsPage from '@/pages/student/MyAssessmentsPage'
import MyInternshipPage from '@/pages/student/MyInternshipPage'
import MyClinicalPage from '@/pages/student/MyClinicalPage'
import MentorshipPage from '@/pages/faculty/MentorshipPage'
import AssignedStudentsPage from '@/pages/faculty/AssignedStudentsPage'
import MyProfileRouter from '@/pages/MyProfileRouter'

function Protected({ children }: { children: React.ReactNode }) {
  const { user } = useAuth()
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route
        path="/"
        element={
          <Protected>
            <AppLayout />
          </Protected>
        }
      >
        <Route index element={<DashboardRouter />} />
        <Route path="dashboard" element={<DashboardRouter />} />

        {/* Admin / Principal / HOD routes */}
        <Route path="admissions" element={<AdmissionsPage />} />
        <Route path="students" element={<StudentsPage />} />
        <Route path="students/:id" element={<StudentDetailPage />} />
        <Route path="phase-promotion" element={<PhasePromotionPage />} />
        <Route path="faculty" element={<FacultyPage />} />
        <Route path="faculty/:id" element={<FacultyDetailPage />} />
        <Route path="fees" element={<FeesPage />} />
        <Route path="timetable" element={<TimetablePage />} />
        <Route path="attendance" element={<AttendancePage />} />
        <Route path="assessments" element={<AssessmentsPage />} />
        <Route path="examinations" element={<ExaminationsPage />} />
        <Route path="certificates" element={<CertificatesPage />} />
        <Route path="internship" element={<InternshipPage />} />
        <Route path="clinical" element={<ClinicalPostingPage />} />
        <Route path="payroll" element={<PayrollPage />} />
        <Route path="store" element={<StorePage />} />
        <Route path="feedback" element={<FeedbackPage />} />
        <Route path="lms" element={<LMSPage />} />

        {/* Faculty-specific */}
        <Route path="mentor" element={<MentorshipPage />} />
        <Route path="assigned" element={<AssignedStudentsPage />} />

        {/* Student-specific */}
        <Route path="me/profile" element={<MyProfileRouter />} />
        <Route path="me/fees" element={<MyFeesPage />} />
        <Route path="me/timetable" element={<MyTimetablePage />} />
        <Route path="me/attendance" element={<MyAttendancePage />} />
        <Route path="me/results" element={<MyExamsPage />} />
        <Route path="me/exams" element={<Navigate to="/me/results" replace />} />
        <Route path="me/assessments" element={<MyAssessmentsPage />} />
        <Route path="me/internship" element={<MyInternshipPage />} />
        <Route path="me/clinical" element={<MyClinicalPage />} />

        {/* Common */}
        <Route path="profile" element={<MyProfileRouter />} />
        <Route path="notifications" element={<NotificationsPage />} />
        <Route path="settings" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  )
}
