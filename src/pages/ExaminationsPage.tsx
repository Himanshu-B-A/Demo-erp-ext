import { useEffect, useMemo, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import { FileText, Download, Upload, Trophy, Lock } from 'lucide-react'
import DataTable, { type Column } from '@/components/DataTable'
import type { ExamResult, ExamType, YearLevel } from '@/types'
import StatCard from '@/components/StatCard'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
  Cell,
} from 'recharts'
import {
  FORMATIVE_EXAM_TYPES,
  PHASE_BY_YEAR,
  canonicalStudentYear,
  getAllowedSubjectsForYear,
  getAllowedYearsForUser,
  getCurriculumPhaseYears,
  isInternshipYear,
  isSubjectAllowedForYear,
  phaseLabelForYear,
  subjectBelongsToDepartment,
} from '@/data/academic'

const GRADE_COLORS: Record<string, string> = {
  O: '#10b981',
  'A+': '#0d9488',
  A: '#0ea5e9',
  'B+': '#6366f1',
  B: '#f59e0b',
  F: '#ef4444',
}

export default function ExaminationsPage() {
  const { user } = useAuth()
  const results = useData((d) => d.results)
  const allYears = useData((d) => d.years)

  // Years a HOD / faculty are allowed to view; admin & principal see all.
  const allowedYears = useMemo<YearLevel[]>(() => {
    const a = getAllowedYearsForUser(user?.role, user?.department)
    return a.length ? a : allYears
  }, [user?.role, user?.department, allYears])

  /** Internship has no subject exams in this module (per MBBS workflow). */
  const examPhaseYears = useMemo(() => getCurriculumPhaseYears(allowedYears), [allowedYears])
  const isExamYearLocked = examPhaseYears.length === 1

  // Faculty & HOD: internal, practical & viva only — no summative finals in this view.
  const formativeOnly = user?.role === 'faculty' || user?.role === 'hod'
  const allowedExamTypes = useMemo<ExamType[]>(
    () =>
      formativeOnly
        ? [...FORMATIVE_EXAM_TYPES]
        : ['Internal Assessment', 'Final', 'Practical', 'University', 'Viva'],
    [formativeOnly]
  )

  const [year, setYear] = useState<YearLevel | 'All'>('All')

  useEffect(() => {
    if (isExamYearLocked && examPhaseYears[0]) setYear(examPhaseYears[0])
  }, [isExamYearLocked, examPhaseYears])
  const [examType, setExamType] = useState<ExamType | 'All'>('All')
  const [subject, setSubject] = useState<string>('All')

  // Restrict the displayed result set by:
  //   1. The years this user is allowed to see, and
  //   2. The subject rule — Anatomy/Physiology/Biochemistry only count for 1st
  //      year, Pathology/Microbiology/Pharmacology only for 2nd year, etc.
  const visibleResults = useMemo(() => {
    return results.filter((r) => {
      if (isInternshipYear(r.year)) return false
      if (!examPhaseYears.includes(r.year)) return false
      if (!allowedExamTypes.includes(r.examType)) return false
      if (
        (user?.role === 'hod' || user?.role === 'faculty') &&
        user?.department &&
        !subjectBelongsToDepartment(r.subject, user.department)
      ) {
        return false
      }
      const phase = PHASE_BY_YEAR[r.year]
      if (
        phase?.subjects?.length &&
        !phase.subjects.some((s) => s.toLowerCase() === r.subject.toLowerCase())
      ) {
        const isLockedElsewhere = (Object.keys(PHASE_BY_YEAR) as YearLevel[]).some(
          (y) =>
            canonicalStudentYear(y) !== canonicalStudentYear(r.year) &&
            isSubjectAllowedForYear(r.subject, y)
        )
        if (isLockedElsewhere) return false
      }
      return true
    })
  }, [results, examPhaseYears, allowedExamTypes, user?.role, user?.department])

  // Subjects available in the dropdown depend on the chosen year scope.
  const subjectOptions = useMemo(() => {
    if (year === 'All') {
      const set = new Set<string>()
      examPhaseYears.forEach((y) => getAllowedSubjectsForYear(y).forEach((s) => set.add(s)))
      return ['All', ...Array.from(set).sort()]
    }
    return ['All', ...getAllowedSubjectsForYear(year as YearLevel)]
  }, [year, examPhaseYears])

  const filtered = useMemo(
    () =>
      visibleResults.filter(
        (r) =>
          (year === 'All' || r.year === year) &&
          (examType === 'All' || r.examType === examType) &&
          (subject === 'All' || r.subject === subject)
      ),
    [visibleResults, year, examType, subject]
  )

  const gradeDist = useMemo(() => {
    const m: Record<string, number> = {}
    for (const r of filtered) m[r.grade] = (m[r.grade] || 0) + 1
    return Object.entries(m).map(([name, value]) => ({ name, value }))
  }, [filtered])

  const passPct = useMemo(() => {
    if (!filtered.length) return 0
    return Math.round((filtered.filter((r) => r.grade !== 'F').length / filtered.length) * 100)
  }, [filtered])

  const toppers = useMemo(() => {
    const bySubject: Record<string, ExamResult[]> = {}
    for (const r of filtered) {
      bySubject[r.subject] = bySubject[r.subject] || []
      bySubject[r.subject].push(r)
    }
    return Object.entries(bySubject).map(([sub, rs]) => {
      const top = [...rs].sort((a, b) => (b.marksObtained / b.maxMarks) - (a.marksObtained / a.maxMarks))[0]
      return { subject: sub, topper: top }
    }).slice(0, 6)
  }, [filtered])

  const columns: Column<ExamResult>[] = [
    { key: 'studentName', header: 'Student', sortable: true },
    { key: 'subject', header: 'Subject', sortable: true },
    { key: 'examType', header: 'Type', sortable: true },
    {
      key: 'year',
      header: 'Phase',
      accessor: (r) => r.year,
      render: (r) => phaseLabelForYear(r.year),
    },
    {
      key: 'marks',
      header: 'Marks',
      render: (r) => (
        <span className={r.grade === 'F' ? 'text-rose-600 font-semibold' : 'font-semibold'}>
          {r.marksObtained}/{r.maxMarks}
        </span>
      ),
    },
    {
      key: 'grade',
      header: 'Grade',
      render: (r) => <span className="badge" style={{ background: (GRADE_COLORS[r.grade] || '#64748b') + '20', color: GRADE_COLORS[r.grade] || '#64748b' }}>{r.grade}</span>,
    },
    { key: 'examDate', header: 'Date' },
  ]

  return (
    <div>
      <PageHeader
        title="Examinations"
        subtitle={
          formativeOnly
            ? `Internal Assessment, Practical & Viva — ${examPhaseYears.map((y) => phaseLabelForYear(y)).join(', ')}`
            : isExamYearLocked
            ? `Results for ${phaseLabelForYear(examPhaseYears[0]!)} — IA, Final, Practical & University`
            : 'IA + Final exams · RGUHS integration · Result analytics'
        }
        icon={FileText}
        actions={
          <>
            <button className="btn-secondary">
              <Upload className="w-4 h-4" /> Import Results
            </button>
            <button className="btn-secondary">
              <Download className="w-4 h-4" /> Result Sheet
            </button>
          </>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total Records" value={filtered.length} icon={FileText} tone="brand" />
        <StatCard label="Pass Rate" value={passPct + '%'} icon={Trophy} tone="emerald" />
        <StatCard label="Distinctions" value={filtered.filter((r) => r.grade === 'O' || r.grade === 'A+').length} icon={Trophy} tone="amber" />
        <StatCard label="Failures" value={filtered.filter((r) => r.grade === 'F').length} icon={FileText} tone="rose" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4 mb-4">
        <div className="card p-5">
          <h3 className="font-semibold mb-3">Grade Distribution</h3>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={gradeDist}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="name" axisLine={false} tick={{ fontSize: 12 }} />
              <YAxis axisLine={false} tick={{ fontSize: 12 }} />
              <Tooltip />
              <Bar dataKey="value" radius={[6, 6, 0, 0]}>
                {gradeDist.map((g, i) => (
                  <Cell key={i} fill={GRADE_COLORS[g.name] || '#64748b'} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card p-5">
          <h3 className="font-semibold mb-3">Subject-wise Toppers</h3>
          <ul className="divide-y divide-slate-100">
            {toppers.map(({ subject, topper }) => (
              <li key={subject} className="py-2.5 flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">{subject}</div>
                  <div className="text-xs text-slate-500">{topper?.studentName}</div>
                </div>
                <div className="text-right">
                  <div className="text-sm font-bold">{topper?.marksObtained}/{topper?.maxMarks}</div>
                  <div className="text-[11px] text-slate-500">Grade {topper?.grade}</div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card p-4 mb-4 flex items-center gap-3 flex-wrap">
        <select
          className="input !w-auto"
          value={year}
          onChange={(e) => {
            setYear(e.target.value as YearLevel | 'All')
            setSubject('All')
          }}
          disabled={isExamYearLocked}
        >
          {!isExamYearLocked && <option value="All">All phases</option>}
          {examPhaseYears.map((y) => (
            <option key={y} value={y}>
              {phaseLabelForYear(y)}
            </option>
          ))}
        </select>
        {isExamYearLocked && (
          <span className="badge-slate text-[11px]">
            <Lock className="w-3 h-3" /> Locked to {phaseLabelForYear(examPhaseYears[0]!)}
          </span>
        )}
        <select className="input !w-auto" value={examType} onChange={(e) => setExamType(e.target.value as any)}>
          <option value="All">All Types</option>
          {allowedExamTypes.map((t) => (
            <option key={t}>{t}</option>
          ))}
        </select>
        <select className="input !w-auto" value={subject} onChange={(e) => setSubject(e.target.value)}>
          {subjectOptions.map((s) => (
            <option key={s} value={s}>
              {s === 'All' ? 'All Subjects' : s}
            </option>
          ))}
        </select>
      </div>

      <DataTable columns={columns} rows={filtered} pageSize={12} />
    </div>
  )
}
