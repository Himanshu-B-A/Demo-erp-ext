import { useAuth } from '@/auth/AuthContext'
import StudentMyProfile from '@/pages/student/MyProfilePage'
import FacultyMyProfile from '@/pages/faculty/MyProfilePage'
import HODMyProfile from '@/pages/hod/MyProfilePage'
import ProfilePage from '@/pages/ProfilePage'

export default function MyProfileRouter() {
  const { user } = useAuth()
  if (!user) return null

  switch (user.role) {
    case 'student':
    case 'parent':
      return <StudentMyProfile />
    case 'hod':
      return <HODMyProfile />
    case 'faculty':
      return <FacultyMyProfile />
    default:
      return <ProfilePage />
  }
}
