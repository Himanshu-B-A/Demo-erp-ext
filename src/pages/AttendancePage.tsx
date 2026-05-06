import { useEffect, useMemo, useState } from 'react'
import { Navigate } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import { useData, setData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import {
  ClipboardCheck, UserCheck, Smartphone, Check, CheckCircle2, CalendarDays, Users, Search,
  Download, X,
} from 'lucide-react'
import StatCard from '@/components/StatCard'
import DataTable, { type Column } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import Modal from '@/components/Modal'
import type { AttendanceRecord, AttendanceStatus, Student, YearLevel } from '@/types'
import {
  departmentsMatch,
  getAllowedYearsForUser,
  getPhaseSubjectPickerOptions,
  phaseLabelForYear,
} from '@/data/academic'

const STATUS_BUTTONS: { key: AttendanceStatus; label: string; cls: string; shortcut: string }[] = [
  { key: 'Present', label: 'Present', cls: 'bg-emerald-600 hover:bg-emerald-700', shortcut: 'P' },
  { key: 'Absent',  label: 'Absent',  cls: 'bg-rose-600 hover:bg-rose-700',      shortcut: 'A' },
  { key: 'Late',    label: 'Late',    cls: 'bg-amber-500 hover:bg-amber-600',    shortcut: 'L' },
  { key: 'Leave',   label: 'Leave',   cls: 'bg-slate-600 hover:bg-slate-700',    shortcut: 'V' },
]

const ALL_SUBJECTS = [
  'Anatomy', 'Physiology', 'Biochemistry',
  'Pathology', 'Microbiology', 'Pharmacology',
  'Community Medicine', 'Forensic Medicine', 'ENT', 'Ophthalmology',
  'General Medicine', 'General Surgery', 'OBG', 'Paediatrics',
]

/** Class time bands for marking (date + slot identifies the session). */
const SESSION_SLOTS = [
  '08:30–09:30',
  '09:30–10:30',
  '10:45–11:45',
  '11:45–12:45',
  '14:00–15:00',
  '15:00–16:00',
]

export default function AttendancePage() {
  const { user } = useAuth()

  // Students / parents cannot access the marking page — they have their own view.
  if (user && (user.role === 'student' || user.role === 'parent')) {
    return <Navigate to="/me/attendance" replace />
  }

  // Admin can VIEW attendance but cannot mark it — marking is reserved for
  // faculty / HOD / principal who actually conduct the classes.
  const canMark = !!user && ['faculty', 'hod', 'principal'].includes(user.role)

  const attendance = useData((d) => d.attendance)
  const students = useData((d) => d.students)
  const allYears = useData((d) => d.years)
  const depts = useData((d) => d.departments)

  // HOD/faculty “home” teaching years; phase dropdown still lists all MBBS years.
  const allowedYears = useMemo<YearLevel[]>(() => {
    const a = getAllowedYearsForUser(user?.role, user?.department)
    return a.length ? a : allYears
  }, [user?.role, user?.department, allYears])

  const years = allYears

  const studentIdToYear = useMemo(() => {
    const m: Record<string, YearLevel> = {}
    students.forEach((s) => { m[s.id] = s.year })
    return m
  }, [students])

  // Faculty are scoped further: they only see records they themselves marked.
  // (i.e. attendance for sessions they conducted).
  const isFaculty = user?.role === 'faculty'
  const myMarkerId = user?.linkedId || user?.id

  // Only attendance records for students in allowed years are visible.
  const visibleAttendance = useMemo(() => {
    return attendance.filter((a) => {
      const y = studentIdToYear[a.studentId]
      if (y && !allowedYears.includes(y)) return false
      if (isFaculty && myMarkerId && a.markedBy !== myMarkerId) return false
      return true
    })
  }, [attendance, studentIdToYear, allowedYears, isFaculty, myMarkerId])

  // Summary view: per-student attendance breakdown for a given year/subject.
  // Designed for Principal (and admin / HOD) — faculty's view is already
  // scoped to their own marked sessions, so summary doesn't apply to them.
  const canSummary = !!user && ['admin', 'principal', 'hod'].includes(user.role)

  const [mode, setMode] = useState<'View' | 'Mark' | 'Summary'>(canMark ? 'View' : 'View')
  const [year, setYear] = useState<YearLevel | 'All'>('All')

  // Subject choices: scoped by selected phase (Phase I always lists all three pre-clinical subjects).
  const subjectOptions = useMemo(() => {
    if (user?.role === 'hod' || user?.role === 'faculty') {
      const scopeYears: YearLevel[] = year === 'All' ? allowedYears : [year as YearLevel]
      const set = new Set<string>()
      scopeYears.forEach((y) => {
        getPhaseSubjectPickerOptions(y, depts).forEach((s) => set.add(s))
      })
      return Array.from(set)
    }
    if (year === 'All') return ALL_SUBJECTS
    return getPhaseSubjectPickerOptions(year as YearLevel, depts)
  }, [user?.role, year, allowedYears, depts])

  const [subject, setSubject] = useState<string>(() => ALL_SUBJECTS[0]!)
  const [search, setSearch] = useState('')
  const [date, setDate] = useState<string>(() => new Date().toISOString().slice(0, 10))
  const [sessionSlot, setSessionSlot] = useState<string>(() => SESSION_SLOTS[0]!)
  const [batchFilter, setBatchFilter] = useState<string>('All')
  const [recentlySaved, setRecentlySaved] = useState<Record<string, number>>({})

  useEffect(() => {
    const first = subjectOptions[0]
    if (first && !subjectOptions.includes(subject)) setSubject(first)
  }, [subjectOptions, subject])

  // Summary mode: independent subject filter that includes "All Subjects".
  const [summarySubject, setSummarySubject] = useState<string>('All')
  const [summaryStudent, setSummaryStudent] = useState<Student | null>(null)

  const today = new Date().toISOString().slice(0, 10)

  const batchOptions = useMemo(() => {
    const set = new Set<string>()
    students.forEach((s) => {
      if (!allowedYears.includes(s.year)) return
      if (s.batch?.trim()) set.add(s.batch.trim())
    })
    return ['All', ...Array.from(set).sort()]
  }, [students, allowedYears])

  const todaysRecords = useMemo(
    () =>
      visibleAttendance.filter((a) => {
        if (a.date !== date) return false
        const slot = (a.sessionTime || '').trim()
        const want = sessionSlot.trim()
        if (!want) return true
        return slot === want || (!slot && want === SESSION_SLOTS[0])
      }),
    [visibleAttendance, date, sessionSlot]
  )

  const overallStats = useMemo(() => {
    const present = visibleAttendance.filter((a) => a.status === 'Present').length
    const absent = visibleAttendance.filter((a) => a.status === 'Absent').length
    const total = visibleAttendance.length
    return { present, absent, total, pct: total ? Math.round((present / total) * 100) : 0 }
  }, [visibleAttendance])

  const todaysStats = useMemo(() => {
    const present = todaysRecords.filter((a) => a.status === 'Present').length
    const absent = todaysRecords.filter((a) => a.status === 'Absent').length
    const late = todaysRecords.filter((a) => a.status === 'Late').length
    const leave = todaysRecords.filter((a) => a.status === 'Leave').length
    return { present, absent, late, leave, total: todaysRecords.length }
  }, [todaysRecords])

  const filteredStudents = useMemo(() => {
    const q = search.trim().toLowerCase()
    const deptScoped = user?.role === 'hod' || user?.role === 'faculty'
    return students.filter((s) => {
      if (year === 'All') {
        if (deptScoped && !allowedYears.includes(s.year)) return false
      } else if (s.year !== year) {
        return false
      }
      if (batchFilter !== 'All' && (s.batch || '').trim() !== batchFilter) return false
      if (deptScoped && user?.department && !departmentsMatch(s.department, user.department)) return false
      if (s.status !== 'Active') return false
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
      )
    })
  }, [students, year, search, allowedYears, batchFilter, user?.role, user?.department])

  const markingsByStudent = useMemo(() => {
    const map: Record<string, AttendanceRecord> = {}
    for (const a of todaysRecords) {
      if (a.subject === subject) map[a.studentId] = a
    }
    return map
  }, [todaysRecords, subject])

  const sessionCounts = useMemo(() => {
    const present = filteredStudents.filter((s) => markingsByStudent[s.id]?.status === 'Present').length
    const absent  = filteredStudents.filter((s) => markingsByStudent[s.id]?.status === 'Absent').length
    const late    = filteredStudents.filter((s) => markingsByStudent[s.id]?.status === 'Late').length
    const leave   = filteredStudents.filter((s) => markingsByStudent[s.id]?.status === 'Leave').length
    const marked  = present + absent + late + leave
    return { present, absent, late, leave, marked, unmarked: filteredStudents.length - marked }
  }, [filteredStudents, markingsByStudent])

  // ---------------- Summary mode --------------------------------------------
  // Per-student attendance % for the selected year (and optionally a subject).
  type StudentSummary = {
    id: string
    name: string
    rollNo: string
    year: YearLevel
    department: string
    total: number
    present: number
    absent: number
    pct: number
  }

  const summaryRows = useMemo<StudentSummary[]>(() => {
    if (mode !== 'Summary') return []
    const yearScope: YearLevel[] =
      year === 'All' ? allowedYears : ([year] as YearLevel[])
    const subj = summarySubject

    const rosterIds = new Set(
      students
        .filter((s) => yearScope.includes(s.year) && s.status === 'Active')
        .map((s) => s.id)
    )

    const counts: Record<string, { total: number; present: number; absent: number }> = {}
    for (const a of visibleAttendance) {
      if (!rosterIds.has(a.studentId)) continue
      if (subj !== 'All' && a.subject !== subj) continue
      const c = counts[a.studentId] || { total: 0, present: 0, absent: 0 }
      c.total += 1
      if (a.status === 'Present') c.present += 1
      else if (a.status === 'Absent') c.absent += 1
      counts[a.studentId] = c
    }

    return students
      .filter((s) => rosterIds.has(s.id))
      .map((s) => {
        const c = counts[s.id] || { total: 0, present: 0, absent: 0 }
        return {
          id: s.id,
          name: s.name,
          rollNo: s.rollNo,
          year: s.year,
          department: s.department,
          total: c.total,
          present: c.present,
          absent: c.absent,
          pct: c.total ? Math.round((c.present / c.total) * 100) : 0,
        }
      })
      .sort((a, b) => b.pct - a.pct)
  }, [mode, year, summarySubject, allowedYears, students, visibleAttendance])

  const summaryColumns: Column<StudentSummary>[] = [
    {
      key: 'name',
      header: 'Student',
      sortable: true,
      accessor: (r) => r.name,
      render: (r) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center text-xs font-semibold">
            {r.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
          </div>
          <div>
            <div className="font-medium text-sm">{r.name}</div>
            <div className="text-[11px] text-slate-500">{r.rollNo}</div>
          </div>
        </div>
      ),
    },
    {
      key: 'year',
      header: 'Phase',
      sortable: true,
      accessor: (r) => r.year,
      render: (r) => phaseLabelForYear(r.year),
    },
    { key: 'department', header: 'Department', sortable: true, accessor: (r) => r.department },
    { key: 'present', header: 'Present', sortable: true, accessor: (r) => r.present },
    { key: 'total', header: 'Total', sortable: true, accessor: (r) => r.total },
    {
      key: 'pct',
      header: 'Attendance %',
      sortable: true,
      accessor: (r) => r.pct,
      render: (r) => (
        <div className="flex items-center gap-2 min-w-[150px]">
          <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
            <div
              className={`h-full rounded-full ${
                r.pct >= 75 ? 'bg-emerald-500' : r.pct >= 60 ? 'bg-amber-500' : 'bg-rose-500'
              }`}
              style={{ width: `${r.pct}%` }}
            />
          </div>
          <span
            className={`text-xs font-semibold ${
              r.pct >= 75 ? 'text-emerald-700' : r.pct >= 60 ? 'text-amber-700' : 'text-rose-700'
            }`}
          >
            {r.pct}%
          </span>
        </div>
      ),
    },
  ]

  function openSummaryFor(row: StudentSummary) {
    const s = students.find((x) => x.id === row.id) || null
    setSummaryStudent(s)
  }

  // Detail records for the drill-down modal — scoped by the same subject filter.
  const summaryStudentRecords = useMemo(() => {
    if (!summaryStudent) return [] as AttendanceRecord[]
    return visibleAttendance
      .filter((a) => a.studentId === summaryStudent.id)
      .filter((a) => summarySubject === 'All' || a.subject === summarySubject)
      .sort((a, b) => b.date.localeCompare(a.date))
  }, [summaryStudent, summarySubject, visibleAttendance])

  const summaryStudentStats = useMemo(() => {
    const rs = summaryStudentRecords
    const total = rs.length
    const present = rs.filter((r) => r.status === 'Present').length
    const absent = rs.filter((r) => r.status === 'Absent').length
    const late = rs.filter((r) => r.status === 'Late').length
    const leave = rs.filter((r) => r.status === 'Leave').length
    return {
      total, present, absent, late, leave,
      pct: total ? Math.round((present / total) * 100) : 0,
    }
  }, [summaryStudentRecords])

  const summaryStudentBySubject = useMemo(() => {
    if (!summaryStudent) return [] as { subject: string; total: number; present: number; pct: number }[]
    const m: Record<string, { total: number; present: number }> = {}
    for (const r of visibleAttendance) {
      if (r.studentId !== summaryStudent.id) continue
      if (!m[r.subject]) m[r.subject] = { total: 0, present: 0 }
      m[r.subject].total += 1
      if (r.status === 'Present') m[r.subject].present += 1
    }
    return Object.entries(m)
      .map(([subject, v]) => ({
        subject,
        total: v.total,
        present: v.present,
        pct: v.total ? Math.round((v.present / v.total) * 100) : 0,
      }))
      .sort((a, b) => b.pct - a.pct)
  }, [summaryStudent, visibleAttendance])

  // Real-time mark: writes to the store immediately. Clicking the current status
  // again clears the record (toggle-off). Editing existing status updates in place.
  function markStudent(studentId: string, status: AttendanceStatus) {
    const student = students.find((s) => s.id === studentId)
    if (!student) return
    const markedBy = user?.linkedId || user?.id || 'ADMIN'

    setData((d) => {
      const att = [...d.attendance]
      const existing = att.findIndex(
        (a) =>
          a.studentId === studentId &&
          a.date === date &&
          a.subject === subject &&
          (a.sessionTime || '').trim() === sessionSlot.trim()
      )
      if (existing >= 0) {
        if (att[existing]!.status === status) {
          att.splice(existing, 1)
        } else {
          att[existing] = {
            ...att[existing]!,
            status,
            markedBy,
            markedVia: 'Manual',
            sessionTime: sessionSlot.trim() || undefined,
          }
        }
      } else {
        att.unshift({
          id: `ATT${Date.now()}-${studentId}`,
          studentId,
          studentName: student.name,
          date,
          sessionTime: sessionSlot.trim() || undefined,
          subject,
          status,
          markedBy,
          markedVia: 'Manual',
        })
      }
      d.attendance = att
      return d
    })
    setRecentlySaved((prev) => ({ ...prev, [studentId]: Date.now() }))
  }

  function markAllRemaining(status: AttendanceStatus) {
    if (!confirm(`Mark all ${sessionCounts.unmarked} un-marked students as ${status}?`)) return
    filteredStudents.forEach((s) => {
      if (!markingsByStudent[s.id]) markStudent(s.id, status)
    })
  }

  function exportSession() {
    const headers = ['Roll No', 'Name', 'Phase', 'Batch', 'Subject', 'Date', 'Session', 'Status', 'Marked By', 'Method']
    const rows = filteredStudents.map((s) => {
      const rec = markingsByStudent[s.id]
      return [
        s.rollNo,
        s.name,
        phaseLabelForYear(s.year),
        s.batch || '—',
        subject,
        date,
        sessionSlot,
        rec?.status || '—',
        rec?.markedBy || '—',
        rec?.markedVia || '—',
      ]
    })
    const csv = [
      headers.join(','),
      ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
    ].join('\n')
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `attendance-${subject}-${date}.csv`
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const columns: Column<AttendanceRecord>[] = [
    { key: 'date', header: 'Date', sortable: true },
    {
      key: 'sessionTime',
      header: 'Session',
      sortable: true,
      accessor: (a) => a.sessionTime || '—',
      render: (a) => <span className="text-xs text-slate-500">{a.sessionTime || '—'}</span>,
    },
    { key: 'studentName', header: 'Student', sortable: true },
    { key: 'subject', header: 'Subject', sortable: true },
    {
      key: 'status',
      header: 'Status',
      render: (a) => <StatusBadge status={a.status} />,
    },
    {
      key: 'markedVia',
      header: 'Method',
      render: (a) => {
        const Icon = a.markedVia === 'Mobile' ? Smartphone : UserCheck
        return (
          <span className="inline-flex items-center gap-1.5 text-xs text-slate-600">
            <Icon className="w-3.5 h-3.5" /> {a.markedVia}
          </span>
        )
      },
    },
    { key: 'markedBy', header: 'Marked By' },
  ]

  return (
    <div>
      <PageHeader
        title="Attendance"
        subtitle="Track student attendance in real time — every tap is saved instantly"
        icon={ClipboardCheck}
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Overall Attendance" value={overallStats.pct + '%'} icon={ClipboardCheck} tone="brand" />
        <StatCard label="Present Today" value={todaysStats.present} icon={UserCheck} tone="emerald" sub={`for ${date}`} />
        <StatCard label="Absent Today" value={todaysStats.absent} icon={UserCheck} tone="rose" sub={`for ${date}`} />
        <StatCard label="Total Records" value={overallStats.total} icon={CalendarDays} tone="indigo" sub="all time" />
      </div>

      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <div className="flex gap-1 bg-white rounded-xl p-1 border border-slate-200 w-fit">
          {(['View', 'Mark', 'Summary'] as const).map((t) => {
            const disabled =
              (t === 'Mark' && !canMark) || (t === 'Summary' && !canSummary)
            const labels: Record<typeof t, string> = {
              View: 'View Attendance',
              Mark: 'Mark Attendance',
              Summary: 'Student Summary',
            }
            return (
              <button
                key={t}
                disabled={disabled}
                onClick={() => !disabled && setMode(t)}
                title={
                  disabled && t === 'Mark'
                    ? 'Marking is restricted to faculty, HOD and principal'
                    : disabled && t === 'Summary'
                    ? 'Student summary is reserved for admin / principal / HOD'
                    : undefined
                }
                className={`px-3 py-1.5 text-sm rounded-lg transition ${
                  disabled
                    ? 'text-slate-300 cursor-not-allowed'
                    : mode === t
                    ? 'bg-brand-700 text-white'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
              >
                {labels[t]}
              </button>
            )
          })}
        </div>
        {!canMark && (
          <div className="text-xs text-slate-500 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200">
            <ClipboardCheck className="w-3.5 h-3.5" />
            View-only access · marking reserved for faculty
          </div>
        )}
      </div>

      {mode === 'Summary' && canSummary ? (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <select
              className="input !w-auto"
              value={year}
              onChange={(e) => setYear(e.target.value as YearLevel | 'All')}
            >
              <option value="All">All phases</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {phaseLabelForYear(y)}
                </option>
              ))}
            </select>
            <select
              className="input !w-auto"
              value={summarySubject}
              onChange={(e) => setSummarySubject(e.target.value)}
            >
              <option value="All">All Subjects</option>
              {subjectOptions.map((s) => (
                <option key={s} value={s}>{s}</option>
              ))}
            </select>
            <div className="ml-auto text-xs text-slate-500">
              {summaryRows.length} student{summaryRows.length !== 1 ? 's' : ''} ·
              click a row for detailed records
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-4">
            <SummaryStat
              label="Avg Attendance"
              value={
                summaryRows.length
                  ? Math.round(
                      summaryRows.reduce((a, r) => a + r.pct, 0) / summaryRows.length
                    ) + '%'
                  : '—'
              }
              tone="brand"
            />
            <SummaryStat
              label="Below 75%"
              value={summaryRows.filter((r) => r.pct < 75 && r.total > 0).length}
              tone="rose"
            />
            <SummaryStat
              label="Above 90%"
              value={summaryRows.filter((r) => r.pct >= 90).length}
              tone="emerald"
            />
            <SummaryStat
              label="No Records"
              value={summaryRows.filter((r) => r.total === 0).length}
              tone="slate"
            />
          </div>

          <DataTable
            columns={summaryColumns}
            rows={summaryRows}
            pageSize={15}
            onRowClick={openSummaryFor}
          />
        </div>
      ) : mode === 'View' || !canMark ? (
        <DataTable columns={columns} rows={visibleAttendance} pageSize={12} />
      ) : (
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-4 flex-wrap">
            <select
              className="input !w-auto"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
            >
              {subjectOptions.map((s) => <option key={s}>{s}</option>)}
            </select>
            <select
              className="input !w-auto"
              value={year}
              onChange={(e) => setYear(e.target.value as YearLevel | 'All')}
            >
              <option value="All">All phases</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {phaseLabelForYear(y)}
                </option>
              ))}
            </select>
            <input
              type="date"
              className="input !w-auto"
              value={date}
              max={today}
              onChange={(e) => setDate(e.target.value)}
            />
            <select
              className="input !w-auto min-w-[10rem]"
              value={sessionSlot}
              onChange={(e) => setSessionSlot(e.target.value)}
              title="Class time band"
            >
              {SESSION_SLOTS.map((slot) => (
                <option key={slot} value={slot}>
                  {slot}
                </option>
              ))}
            </select>
            <select
              className="input !w-auto min-w-[8rem]"
              value={batchFilter}
              onChange={(e) => setBatchFilter(e.target.value)}
              title="Filter roster by admission batch"
            >
              {batchOptions.map((b) => (
                <option key={b} value={b}>
                  {b === 'All' ? 'All batches' : b}
                </option>
              ))}
            </select>
            <div className="relative flex-1 min-w-[180px] max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                className="input !pl-8"
                placeholder="Search by name, roll no…"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>
            <button className="btn-secondary" onClick={exportSession}>
              <Download className="w-4 h-4" /> Export
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 mb-4">
            <SessionStat label="Students" value={filteredStudents.length} icon={Users} tone="slate" />
            <SessionStat label="Marked" value={sessionCounts.marked} icon={CheckCircle2} tone="brand" />
            <SessionStat label="Present" value={sessionCounts.present} tone="emerald" />
            <SessionStat label="Absent" value={sessionCounts.absent} tone="rose" />
            <SessionStat label="Late / Leave" value={sessionCounts.late + sessionCounts.leave} tone="amber" />
          </div>

          {sessionCounts.unmarked > 0 && (
            <div className="flex flex-wrap items-center gap-2 p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 mb-4">
              <span className="font-medium">
                {sessionCounts.unmarked} student{sessionCounts.unmarked !== 1 ? 's' : ''} not marked yet
              </span>
              <span className="opacity-60">·</span>
              <span>Mark all as:</span>
              {STATUS_BUTTONS.map((b) => (
                <button
                  key={b.key}
                  onClick={() => markAllRemaining(b.key)}
                  className={`text-[11px] px-2 py-1 rounded text-white font-medium ${b.cls}`}
                >
                  {b.label}
                </button>
              ))}
            </div>
          )}

          {filteredStudents.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm border-2 border-dashed border-slate-200 rounded-lg">
              No students match the current filters.
            </div>
          ) : (
            <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-2">
              {filteredStudents.map((s) => {
                const rec = markingsByStudent[s.id]
                const recentStamp = recentlySaved[s.id]
                const isRecent = recentStamp && Date.now() - recentStamp < 2000
                return (
                  <div
                    key={s.id}
                    className={`flex items-center justify-between p-3 border rounded-lg transition ${
                      rec?.status === 'Present' ? 'border-emerald-300 bg-emerald-50/40'
                      : rec?.status === 'Absent' ? 'border-rose-300 bg-rose-50/40'
                      : rec?.status === 'Late' ? 'border-amber-300 bg-amber-50/40'
                      : rec?.status === 'Leave' ? 'border-slate-300 bg-slate-50/40'
                      : 'border-slate-200'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="w-8 h-8 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center text-xs font-semibold shrink-0">
                        {s.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                      </div>
                      <div className="min-w-0">
                        <div className="text-sm font-medium truncate">{s.name}</div>
                        <div className="text-[11px] text-slate-500 flex items-center gap-2">
                          <span>{s.rollNo}</span>
                          {rec && (
                            <span className={`inline-flex items-center gap-0.5 ${
                              isRecent ? 'text-emerald-600 font-semibold' : 'text-slate-400'
                            }`}>
                              <Check className="w-3 h-3" /> saved
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                    <div className="flex gap-1 ml-2 shrink-0">
                      {STATUS_BUTTONS.map((b) => {
                        const active = rec?.status === b.key
                        return (
                          <button
                            key={b.key}
                            onClick={() => markStudent(s.id, b.key)}
                            title={`${b.label} (toggle)`}
                            className={`text-[10px] w-7 h-7 rounded font-semibold transition ${
                              active
                                ? `${b.cls} text-white`
                                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                            }`}
                          >
                            {b.shortcut}
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )
              })}
            </div>
          )}

          <div className="mt-5 text-[11px] text-slate-400 flex items-center gap-2">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500" />
            All marks save instantly. Students see their records update in real time. Click the same
            status again to unmark.
          </div>
        </div>
      )}

      <Modal
        open={!!summaryStudent}
        onClose={() => setSummaryStudent(null)}
        title={summaryStudent ? `${summaryStudent.name} — Attendance Detail` : ''}
        footer={
          <button className="btn-secondary" onClick={() => setSummaryStudent(null)}>
            <X className="w-4 h-4" /> Close
          </button>
        }
      >
        {summaryStudent && (
          <div className="space-y-4">
            <div className="flex items-center gap-3 pb-3 border-b border-slate-100">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center text-base font-semibold">
                {summaryStudent.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
              </div>
              <div className="min-w-0">
                <div className="font-semibold">{summaryStudent.name}</div>
                <div className="text-xs text-slate-500">
                  {summaryStudent.rollNo} · {summaryStudent.year} · {summaryStudent.department}
                </div>
              </div>
              <div className="ml-auto text-right">
                <div
                  className={`text-3xl font-bold ${
                    summaryStudentStats.pct >= 75
                      ? 'text-emerald-700'
                      : summaryStudentStats.pct >= 60
                      ? 'text-amber-700'
                      : 'text-rose-700'
                  }`}
                >
                  {summaryStudentStats.pct}%
                </div>
                <div className="text-[11px] text-slate-500">
                  {summaryStudent && summarySubject !== 'All'
                    ? `for ${summarySubject}`
                    : 'overall'}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <SessionStat label="Present" value={summaryStudentStats.present} tone="emerald" />
              <SessionStat label="Absent" value={summaryStudentStats.absent} tone="rose" />
              <SessionStat label="Late" value={summaryStudentStats.late} tone="amber" />
              <SessionStat label="Total" value={summaryStudentStats.total} tone="slate" />
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Subject-wise breakdown
              </div>
              {summaryStudentBySubject.length === 0 ? (
                <div className="text-xs text-slate-400 italic">No records yet.</div>
              ) : (
                <div className="space-y-1.5">
                  {summaryStudentBySubject.map((s) => (
                    <div key={s.subject} className="flex items-center gap-2">
                      <div className="w-32 text-xs text-slate-600 truncate">{s.subject}</div>
                      <div className="flex-1 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                        <div
                          className={`h-full ${
                            s.pct >= 75 ? 'bg-emerald-500' : s.pct >= 60 ? 'bg-amber-500' : 'bg-rose-500'
                          }`}
                          style={{ width: `${s.pct}%` }}
                        />
                      </div>
                      <div className="text-[11px] text-slate-500 tabular-nums w-20 text-right">
                        {s.present}/{s.total} · {s.pct}%
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div>
              <div className="text-xs font-semibold text-slate-700 mb-2">
                Recent records {summarySubject !== 'All' ? `(${summarySubject})` : ''}
              </div>
              {summaryStudentRecords.length === 0 ? (
                <div className="text-xs text-slate-400 italic">No records.</div>
              ) : (
                <div className="max-h-64 overflow-auto border border-slate-100 rounded-lg">
                  <table className="w-full text-xs">
                    <thead className="bg-slate-50 sticky top-0">
                      <tr>
                        <th className="text-left px-3 py-1.5 text-slate-500 font-medium">Date</th>
                        <th className="text-left px-3 py-1.5 text-slate-500 font-medium">Subject</th>
                        <th className="text-left px-3 py-1.5 text-slate-500 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {summaryStudentRecords.slice(0, 50).map((r) => (
                        <tr key={r.id} className="border-t border-slate-100">
                          <td className="px-3 py-1.5">{r.date}</td>
                          <td className="px-3 py-1.5">{r.subject}</td>
                          <td className="px-3 py-1.5">
                            <StatusBadge status={r.status} />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}

function SummaryStat({
  label, value, tone,
}: {
  label: string
  value: number | string
  tone: 'slate' | 'brand' | 'emerald' | 'rose'
}) {
  const toneMap: Record<string, string> = {
    slate: 'bg-slate-50 border-slate-200 text-slate-700',
    brand: 'bg-brand-50 border-brand-200 text-brand-700',
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    rose: 'bg-rose-50 border-rose-200 text-rose-700',
  }
  return (
    <div className={`rounded-lg border p-2.5 ${toneMap[tone]}`}>
      <div className="text-[10px] uppercase tracking-wide opacity-70">{label}</div>
      <div className="text-xl font-bold leading-tight">{value}</div>
    </div>
  )
}

function SessionStat({
  label, value, icon: Icon, tone,
}: {
  label: string
  value: number
  icon?: any
  tone: 'slate' | 'brand' | 'emerald' | 'rose' | 'amber'
}) {
  const toneMap: Record<string, string> = {
    slate: 'bg-slate-50 border-slate-200 text-slate-700',
    brand: 'bg-brand-50 border-brand-200 text-brand-700',
    emerald: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    rose: 'bg-rose-50 border-rose-200 text-rose-700',
    amber: 'bg-amber-50 border-amber-200 text-amber-700',
  }
  return (
    <div className={`rounded-lg border p-2.5 ${toneMap[tone]}`}>
      <div className="text-[10px] uppercase tracking-wide opacity-70 flex items-center gap-1">
        {Icon && <Icon className="w-3 h-3" />} {label}
      </div>
      <div className="text-xl font-bold leading-tight">{value}</div>
    </div>
  )
}
