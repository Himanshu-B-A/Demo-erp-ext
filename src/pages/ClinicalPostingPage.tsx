import { useMemo } from 'react'
import { Navigate } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import { Stethoscope, Plus } from 'lucide-react'
import DataTable, { type Column } from '@/components/DataTable'
import type { ClinicalPosting } from '@/types'
import StatCard from '@/components/StatCard'
import { canAccessClinicalPostingNav, departmentsMatch } from '@/data/academic'

export default function ClinicalPostingPage() {
  const { user } = useAuth()
  const postings = useData((d) => d.postings)

  if (user && !canAccessClinicalPostingNav(user.role, user.department, undefined)) {
    return <Navigate to="/dashboard" replace />
  }

  const visible = useMemo(() => {
    if (!user) return postings
    if (user.role === 'hod' || user.role === 'faculty') {
      const dept = user.department
      if (!dept) return postings
      return postings.filter((p) => departmentsMatch(p.department, dept))
    }
    return postings
  }, [postings, user])

  const columns: Column<ClinicalPosting>[] = [
    { key: 'studentName', header: 'Student', sortable: true },
    { key: 'department', header: 'Department', sortable: true },
    { key: 'unit', header: 'Unit' },
    { key: 'batch', header: 'Batch' },
    { key: 'startDate', header: 'Start', sortable: true },
    { key: 'endDate', header: 'End' },
    { key: 'staff', header: 'Staff' },
    {
      key: 'hours',
      header: 'Progress',
      render: (p) => (
        <div className="flex items-center gap-2 min-w-[140px]">
          <div className="w-24 bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div
              className="h-full bg-gradient-to-r from-brand-500 to-brand-700"
              style={{ width: `${Math.round((p.hoursCompleted / p.totalHours) * 100)}%` }}
            />
          </div>
          <span className="text-xs">
            {p.hoursCompleted}/{p.totalHours} hrs
          </span>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Clinical Posting"
        subtitle="Phase III & internship — structured hospital postings"
        icon={Stethoscope}
        actions={
          <button className="btn-primary">
            <Plus className="w-4 h-4" /> Generate Timetable
          </button>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Active Postings" value={visible.length} icon={Stethoscope} tone="brand" />
        <StatCard label="Departments" value={6} icon={Stethoscope} tone="indigo" />
        <StatCard label="Avg. Hours/Week" value={28} icon={Stethoscope} tone="amber" sub="Target: 30" />
        <StatCard label="Compliance" value="96%" icon={Stethoscope} tone="emerald" />
      </div>

      <DataTable columns={columns} rows={visible} pageSize={12} />
    </div>
  )
}
