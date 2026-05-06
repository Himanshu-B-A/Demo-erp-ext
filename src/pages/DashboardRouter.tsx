import { Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import AdminDashboard from './dashboards/AdminDashboard'
import PrincipalDashboard from './dashboards/PrincipalDashboard'
import HODDashboard from './dashboards/HODDashboard'
import FacultyDashboard from './dashboards/FacultyDashboard'
import StudentDashboard from './dashboards/StudentDashboard'
import ParentDashboard from './dashboards/ParentDashboard'

export default function DashboardRouter() {
  const { user } = useAuth()
  if (!user) return null
  switch (user.role) {
    case 'admin':
      return <AdminDashboard />
    case 'principal':
      return <PrincipalDashboard />
    case 'hod':
      return <HODDashboard />
    case 'faculty':
      return <FacultyDashboard />
    case 'student':
      return <StudentDashboard />
    case 'parent':
      return <ParentDashboard />
    case 'storekeeper':
      // Store keeper lands directly on the Store module.
      return <Navigate to="/store" replace />
    default:
      return null
  }
}
