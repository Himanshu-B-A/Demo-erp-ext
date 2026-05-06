import { useMemo, useState } from 'react'
import { Link, Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { useData } from '@/data/store'
import PageHeader from '@/components/PageHeader'
import { PromotionPanel } from '@/components/PromotionPanel'
import {
  canUserExecutePhasePromotion,
  getAllowedYearsForUser,
  phaseLabelForYear,
  phaseSubjectsLineOnly,
} from '@/data/academic'
import type { Student, YearLevel } from '@/types'
import { TrendingUp, Search, ExternalLink } from 'lucide-react'

function canUsePhasePromotionWorkspace(role: string | undefined): boolean {
  return role === 'admin' || role === 'principal' || role === 'hod' || role === 'faculty'
}

export default function PhasePromotionPage() {
  const { user } = useAuth()
  const students = useData((d) => d.students)
  const allResults = useData((d) => d.results)
  const allYears = useData((d) => d.years)

  const [yearFilter, setYearFilter] = useState<YearLevel | 'All'>('All')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string>('')

  if (!user || !canUsePhasePromotionWorkspace(user.role)) {
    return <Navigate to="/dashboard" replace />
  }

  const allowedYears = useMemo<YearLevel[]>(() => {
    const a = getAllowedYearsForUser(user.role, user.department)
    return a.length ? a : allYears
  }, [user.role, user.department, allYears])

  const yearLocked = user.role === 'hod' || user.role === 'faculty'
  const effectiveYearFilter = yearLocked && allowedYears.length === 1 ? allowedYears[0]! : yearFilter

  const candidates = useMemo(() => {
    const q = query.trim().toLowerCase()
    return students.filter((s) => {
      if (!allowedYears.includes(s.year)) return false
      if (effectiveYearFilter !== 'All' && s.year !== effectiveYearFilter) return false
      if (user.role === 'admin' || user.role === 'principal') return true
      return canUserExecutePhasePromotion(user, s, undefined)
    }).filter((s) => {
      if (!q) return true
      return (
        s.name.toLowerCase().includes(q) ||
        s.rollNo.toLowerCase().includes(q) ||
        s.id.toLowerCase().includes(q)
      )
    })
  }, [students, allowedYears, effectiveYearFilter, query, user])

  const selected = useMemo(
    () => candidates.find((s) => s.id === selectedId) ?? students.find((s) => s.id === selectedId),
    [candidates, students, selectedId]
  )

  const resultsForSelected = useMemo(
    () => (selected ? allResults.filter((r) => r.studentId === selected.id) : []),
    [allResults, selected]
  )

  return (
    <div>
      <PageHeader
        title="Phase promotion"
        subtitle="Choose a student from your scoped list, then review clearance and promote to the next MBBS phase."
        icon={TrendingUp}
      />

      <div className="card p-5 mb-4 space-y-4">
        <p className="text-sm text-slate-600 dark:text-slate-400">
          HOD and faculty only see students they are allowed to promote (same department / phase-subject rules as the
          student profile). Admins and the Principal see all students in the selected phase filter.
        </p>
        <div className="flex flex-col lg:flex-row gap-3 lg:items-end flex-wrap">
          <label className="flex flex-col gap-1 text-xs min-w-[14rem] flex-1 max-w-xl">
            <span className="font-medium text-slate-700 dark:text-slate-300">Select student</span>
            <select
              className="input"
              value={selectedId}
              onChange={(e) => setSelectedId(e.target.value)}
              aria-label="Select student for phase promotion"
            >
              <option value="">— Choose a student —</option>
              {candidates.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.rollNo} · {s.name} · {phaseLabelForYear(s.year)} ·{' '}
                  {phaseSubjectsLineOnly(s) ?? s.department}
                </option>
              ))}
            </select>
          </label>
          {!yearLocked && (
            <label className="flex flex-col gap-1 text-xs min-w-[10rem]">
              <span className="font-medium text-slate-700 dark:text-slate-300">Phase filter</span>
              <select
                className="input"
                value={yearFilter}
                onChange={(e) => {
                  setYearFilter(e.target.value as YearLevel | 'All')
                  setSelectedId('')
                }}
              >
                <option value="All">All phases (in your scope)</option>
                {allowedYears.map((y) => (
                  <option key={y} value={y}>
                    {phaseLabelForYear(y)}
                  </option>
                ))}
              </select>
            </label>
          )}
          <div className="relative flex-1 min-w-[12rem] max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              className="input pl-9"
              placeholder="Search name, roll no, ID…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
        <div className="text-xs text-slate-500">
          Showing <strong>{candidates.length}</strong> student{candidates.length !== 1 ? 's' : ''} you may act on.
        </div>
      </div>

      {selected ? (
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-lg font-semibold text-slate-800 dark:text-slate-100">
              {selected.name}{' '}
              <span className="text-sm font-normal text-slate-500">({selected.rollNo})</span>
            </h2>
            <Link
              to={`/students/${selected.id}`}
              className="btn-ghost text-sm inline-flex items-center gap-1.5"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Open full profile
            </Link>
          </div>
          <PromotionPanel
            student={selected}
            allResults={resultsForSelected}
            viewerDept={user.department}
            viewerRole={user.role}
          />
        </div>
      ) : (
        <div className="card p-8 text-center text-slate-500 text-sm border-dashed">
          Select a student above to load promotion tools and exam clearance.
        </div>
      )}
    </div>
  )
}
