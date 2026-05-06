import PageHeader from '@/components/PageHeader'
import { setData, useData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import { Briefcase, Plus, Lock } from 'lucide-react'
import { Navigate } from 'react-router-dom'
import DataTable, { type Column } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import type { Internship } from '@/types'
import StatCard from '@/components/StatCard'
import { useMemo } from 'react'
import {
  canAccessInternshipForUser,
  canUserEditInternshipStatus,
  canUserMarkInternshipCompleted,
  departmentsMatch,
  INTERNSHIP_CRMI_ROTATIONS,
  isClinicalDepartment,
} from '@/data/academic'

export default function InternshipPage() {
  const { user } = useAuth()
  const internships = useData((d) => d.internships)
  const faculty = useData((d) => d.faculty)

  // Clinical HOD / permitted faculty see interns rotating through their department.
  const isDeptScoped =
    (user?.role === 'hod' && isClinicalDepartment(user.department)) || user?.role === 'faculty'
  const visible = useMemo(() => {
    if (!user) return internships
    if (isDeptScoped && user.department) {
      return internships.filter((i) => departmentsMatch(i.department, user.department))
    }
    return internships
  }, [internships, user, isDeptScoped])

  const stats = useMemo(() => {
    return {
      total: visible.length,
      inProgress: visible.filter((i) => i.status === 'In Progress').length,
      completed: visible.filter((i) => i.status === 'Completed').length,
      upcoming: visible.filter((i) => i.status === 'Upcoming').length,
    }
  }, [visible])

  if (user && !canAccessInternshipForUser(user, faculty)) {
    return <Navigate to="/dashboard" replace />
  }

  const canEditStatus = canUserEditInternshipStatus(user?.role)
  const canMarkCompleted = canUserMarkInternshipCompleted(user?.role)

  const columns: Column<Internship>[] = useMemo(
    () => [
      { key: 'studentName', header: 'Student', sortable: true },
      { key: 'department', header: 'Department', sortable: true },
      { key: 'hospital', header: 'Hospital' },
      { key: 'batch', header: 'Batch' },
      { key: 'startDate', header: 'Start', sortable: true },
      { key: 'endDate', header: 'End', sortable: true },
      { key: 'mentor', header: 'Mentor' },
      {
        key: 'status',
        header: 'Status',
        render: (row) => {
          if (!canEditStatus) return <StatusBadge status={row.status} />
          const statusChoices: Internship['status'][] = canMarkCompleted
            ? ['Upcoming', 'In Progress', 'Completed']
            : row.status === 'Completed'
              ? ['Completed', 'Upcoming', 'In Progress']
              : ['Upcoming', 'In Progress']
          return (
            <select
              className="input !py-1 !text-xs !w-auto min-w-[132px] max-w-[160px]"
              value={row.status}
              aria-label={`Status for ${row.studentName}`}
              onClick={(e) => e.stopPropagation()}
              onMouseDown={(e) => e.stopPropagation()}
              onChange={(e) => {
                const next = e.target.value as Internship['status']
                if (next === 'Completed' && !canUserMarkInternshipCompleted(user?.role)) {
                  alert('Only Principal, HOD, or Faculty can mark a rotation as Completed.')
                  return
                }
                setData((d) => {
                  const idx = d.internships.findIndex((x) => x.id === row.id)
                  if (idx >= 0) d.internships[idx] = { ...d.internships[idx], status: next }
                  return d
                })
              }}
            >
              {statusChoices.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          )
        },
      },
    ],
    [user?.role, canEditStatus, canMarkCompleted]
  )

  // Only admin/principal can create new internship batches.
  const canCreate = user?.role === 'admin' || user?.role === 'principal'

  return (
    <div>
      <PageHeader
        title="Internship"
        subtitle={
          isDeptScoped && user?.department
            ? `${user.department} department interns (CRMI rotations)`
            : 'CRMI runs after Phase 3 Part 2; rotation monitoring below'
        }
        icon={Briefcase}
        actions={
          canCreate ? (
            <button className="btn-primary">
              <Plus className="w-4 h-4" /> Create Batch
            </button>
          ) : null
        }
      />

      {isDeptScoped && user?.department && (
        <div className="mb-3 inline-flex items-center gap-1.5 text-[11px] text-slate-500 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded">
          <Lock className="w-3 h-3" /> Scoped to {user.department}
        </div>
      )}

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total Interns" value={stats.total} icon={Briefcase} tone="brand" />
        <StatCard label="In Progress" value={stats.inProgress} icon={Briefcase} tone="indigo" />
        <StatCard label="Completed" value={stats.completed} icon={Briefcase} tone="emerald" />
        <StatCard label="Upcoming" value={stats.upcoming} icon={Briefcase} tone="amber" />
      </div>

      <div className="card p-5 mb-4">
        <h3 className="font-semibold text-slate-800 dark:text-slate-100 mb-1">CRMI posting schedule (reference)</h3>
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          Compulsory Rotating Medical Internship begins after completion of Phase 3 Part 2 (4th Year / Final Year clinical
          phase). Standard posting blocks and durations:
        </p>
        <div className="overflow-x-auto rounded-lg border border-slate-200 dark:border-surface-700">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-surface-800/80">
              <tr>
                <th className="text-left px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">Posting</th>
                <th className="text-left px-3 py-2 font-semibold text-slate-700 dark:text-slate-200">Duration</th>
              </tr>
            </thead>
            <tbody>
              {INTERNSHIP_CRMI_ROTATIONS.map((row) => (
                <tr key={row.posting} className="border-t border-slate-100 dark:border-surface-700">
                  <td className="px-3 py-2 text-slate-800 dark:text-slate-200">{row.posting}</td>
                  <td className="px-3 py-2 text-slate-600 dark:text-slate-400">{row.duration}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {canEditStatus && !canMarkCompleted && (
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-2">
          Completed can only be set by Principal, HOD, or Faculty. You can schedule Upcoming / In Progress or reopen a
          completed rotation to an earlier state.
        </p>
      )}

      <DataTable columns={columns} rows={visible} pageSize={12} />
    </div>
  )
}
