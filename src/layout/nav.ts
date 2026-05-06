import type { Role } from '@/types'
import {
  LayoutDashboard,
  GraduationCap,
  Users,
  UserCog,
  Wallet,
  CalendarDays,
  ClipboardCheck,
  FileText,
  Award,
  Building2,
  Stethoscope,
  Banknote,
  Store,
  MessageSquare,
  BookOpenCheck,
  Briefcase,
  type LucideIcon,
  BadgePercent,
  UserCircle2,
  PlayCircle,
  ListChecks,
} from 'lucide-react'

export interface NavItem {
  label: string
  to: string
  icon: LucideIcon
  group?: string
  roles: Role[]
}

export const NAV_ITEMS: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: LayoutDashboard, roles: ['admin', 'principal', 'hod', 'faculty', 'student', 'parent', 'storekeeper'] },

  // Admin/Principal/HOD
  { label: 'Admissions', to: '/admissions', icon: BadgePercent, group: 'Academics', roles: ['admin', 'principal'] },
  { label: 'Students', to: '/students', icon: Users, group: 'Academics', roles: ['admin', 'principal', 'hod'] },
  {
    label: 'Phase promotion',
    to: '/phase-promotion',
    icon: ListChecks,
    group: 'Academics',
    roles: ['admin', 'principal', 'hod', 'faculty'],
  },
  { label: 'Faculty', to: '/faculty', icon: UserCog, group: 'Academics', roles: ['admin', 'principal', 'hod'] },
  { label: 'Timetable', to: '/timetable', icon: CalendarDays, group: 'Academics', roles: ['admin', 'principal', 'hod', 'faculty'] },
  { label: 'Attendance', to: '/attendance', icon: ClipboardCheck, group: 'Academics', roles: ['admin', 'principal', 'hod', 'faculty'] },
  { label: 'Assessments', to: '/assessments', icon: BookOpenCheck, group: 'Academics', roles: ['admin', 'principal', 'hod', 'faculty'] },
  { label: 'Examinations', to: '/examinations', icon: FileText, group: 'Academics', roles: ['admin', 'principal', 'hod', 'faculty'] },
  { label: 'Certificates', to: '/certificates', icon: Award, group: 'Academics', roles: ['admin', 'principal'] },
  { label: 'LMS', to: '/lms', icon: PlayCircle, group: 'Academics', roles: ['admin', 'principal', 'hod', 'faculty', 'student'] },

  { label: 'Fees', to: '/fees', icon: Wallet, group: 'Finance', roles: ['admin', 'principal'] },
  { label: 'Payroll', to: '/payroll', icon: Banknote, group: 'Finance', roles: ['admin', 'hod'] },

  { label: 'Internship', to: '/internship', icon: Briefcase, group: 'Clinical', roles: ['admin', 'principal', 'hod', 'faculty'] },
  { label: 'Clinical Posting', to: '/clinical', icon: Stethoscope, group: 'Clinical', roles: ['admin', 'principal', 'hod', 'faculty'] },

  { label: 'Store & Inventory', to: '/store', icon: Store, group: 'Operations', roles: ['admin', 'principal', 'storekeeper', 'hod'] },

  { label: 'Feedback', to: '/feedback', icon: MessageSquare, group: 'Engagement', roles: ['admin', 'principal', 'hod'] },

  // Faculty-specific
  { label: 'My Profile', to: '/me/profile', icon: UserCircle2, group: 'My Classes', roles: ['faculty'] },
  { label: 'Assigned Students', to: '/assigned', icon: Users, group: 'My Classes', roles: ['faculty'] },
  { label: 'Mentorship', to: '/mentor', icon: UserCircle2, group: 'My Classes', roles: ['faculty'] },

  // HOD-specific
  { label: 'My Profile', to: '/me/profile', icon: UserCircle2, group: 'My Department', roles: ['hod'] },

  // Student
  { label: 'My Profile', to: '/me/profile', icon: GraduationCap, group: 'Student', roles: ['student'] },
  { label: 'My Fees', to: '/me/fees', icon: Wallet, group: 'Student', roles: ['student', 'parent'] },
  { label: 'My Timetable', to: '/me/timetable', icon: CalendarDays, group: 'Student', roles: ['student', 'parent'] },
  { label: 'My Attendance', to: '/me/attendance', icon: ClipboardCheck, group: 'Student', roles: ['student', 'parent'] },
  { label: 'My Results', to: '/me/results', icon: ListChecks, group: 'Student', roles: ['student', 'parent'] },
  { label: 'Assignments', to: '/me/assessments', icon: BookOpenCheck, group: 'Student', roles: ['student'] },
  { label: 'Internship', to: '/me/internship', icon: Briefcase, group: 'Student', roles: ['student'] },
  { label: 'Clinical Posting', to: '/me/clinical', icon: Stethoscope, group: 'Student', roles: ['student'] },
]
export const BRAND = {
  name: 'JJMMC ERP',
  sub: 'Medical College',
  icon: Building2,
}
