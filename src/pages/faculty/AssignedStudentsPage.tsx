import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { Users, Filter, Search } from 'lucide-react'
import DataTable, { type Column } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import type { Student } from '@/types'
import { getYearForDepartment, phaseLabelForYear, MBBS_PROGRESSION_YEARS } from '@/data/academic'

export default function AssignedStudentsPage() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const me = data.faculty.find((f) => f.id === user?.linkedId)

  const [phaseFilter, setPhaseFilter] = useState<string>('All')
  const [deptFilter, setDeptFilter] = useState<string>('All')
  const [studentQuery, setStudentQuery] = useState('')

  const rows = useMemo<Student[]>(() => {
    if (!me) return []
    const yearsTaught = new Set(me.assignedYears)
    const deptYear = getYearForDepartment(me.department)
    if (deptYear) yearsTaught.add(deptYear)
    if (yearsTaught.size === 0) return []
    return data.students.filter((s) => yearsTaught.has(s.year))
  }, [data.students, me])

  const deptOptions = useMemo(() => {
    const set = new Set<string>()
    for (const s of rows) {
      set.add(s.department)
    }
    return Array.from(set).sort()
  }, [rows])

  const filtered = useMemo(() => {
    const q = studentQuery.trim().toLowerCase()
    return rows.filter((s) => {
      const matchesPhase = phaseFilter === 'All' || s.year === phaseFilter
      const matchesDept = deptFilter === 'All' || s.department === deptFilter
      const matchesText =
        !q ||
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        (s.email && s.email.toLowerCase().includes(q))
      return matchesPhase && matchesDept && matchesText
    })
  }, [rows, phaseFilter, deptFilter, studentQuery])

  const columns: Column<Student>[] = [
    {
      key: 'name',
      header: 'Student',
      render: (s) => (
        <Link to={`/students/${s.id}`} className="flex items-center gap-3 group text-left w-full">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center font-semibold text-sm group-hover:ring-2 group-hover:ring-brand-400">
            {s.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
          </div>
          <div>
            <div className="font-medium text-brand-800 dark:text-brand-200 group-hover:underline">{s.name}</div>
            <div className="text-xs text-slate-500">{s.rollNo}</div>
          </div>
        </Link>
      ),
    },
    {
      key: 'year',
      header: 'Phase',
      sortable: true,
      accessor: (s) => s.year,
      render: (s) => phaseLabelForYear(s.year),
    },
    { key: 'department', header: 'Department', sortable: true },
    {
      key: 'status',
      header: 'Status',
      render: (s) => <StatusBadge status={s.status} />,
    },
    {
      key: 'profile',
      header: '',
      render: (s) => (
        <Link to={`/students/${s.id}`} className="text-brand-700 text-xs font-semibold hover:underline whitespace-nowrap">
          Full details →
        </Link>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Assigned Students"
        subtitle={
          me
            ? `Students in phases you teach (${me.department}). Open any row for the full student record (all tabs).`
            : 'Faculty profile not linked.'
        }
        icon={Users}
      />

      <div className="card p-4 mb-4 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center">
        <div className="flex items-center gap-2 text-slate-600 text-sm shrink-0">
          <Filter className="w-4 h-4" />
          <span className="font-medium text-slate-700">Filters</span>
        </div>
        <select
          className="input !w-auto"
          value={phaseFilter}
          onChange={(e) => setPhaseFilter(e.target.value)}
          aria-label="Filter by phase"
        >
          <option value="All">All phases</option>
          {MBBS_PROGRESSION_YEARS.map((y) => (
            <option key={y} value={y}>
              {phaseLabelForYear(y)}
            </option>
          ))}
        </select>
        <select
          className="input !w-auto min-w-[10rem]"
          value={deptFilter}
          onChange={(e) => setDeptFilter(e.target.value)}
          aria-label="Filter by department"
        >
          <option value="All">All departments</option>
          {deptOptions.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        <div className="flex flex-1 min-w-[200px] items-center gap-2 border border-slate-200 dark:border-surface-700 rounded-lg px-2 py-1 bg-white dark:bg-surface-900">
          <Search className="w-4 h-4 text-slate-400 shrink-0" aria-hidden />
          <input
            type="search"
            className="flex-1 min-w-0 border-0 bg-transparent text-sm py-1.5 focus:ring-0 focus:outline-none placeholder:text-slate-400"
            placeholder="Search name, roll, email…"
            value={studentQuery}
            onChange={(e) => setStudentQuery(e.target.value)}
            aria-label="Search students"
          />
        </div>
        <div className="text-sm text-slate-500 sm:ml-auto">
          Showing <b>{filtered.length}</b> of <b>{rows.length}</b>
        </div>
      </div>

      <DataTable columns={columns} rows={filtered} pageSize={12} />
    </div>
  )
}
