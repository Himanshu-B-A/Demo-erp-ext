import { useEffect, useMemo, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { setData } from '@/data/store'
import {
  canPromoteStudentByResults,
  canUserExecutePhasePromotion,
  getAllowedSubjectsForYear,
  getNextMbbsYear,
  PHASE_I_MANDATORY_SUBJECTS,
  phaseLabelForYear,
  phaseUsesSubjectAllotmentLock,
  resolvePhaseSubjectForPromotion,
  summativePhaseClearance,
} from '@/data/academic'
import { Pencil } from 'lucide-react'
import type { ExamResult, Student, User as AppUser } from '@/types'

export function PromotionPanel({
  student,
  allResults,
  viewerDept,
  viewerRole,
}: {
  student: Student
  allResults: ExamResult[]
  viewerDept?: string
  viewerRole?: AppUser['role']
}) {
  const { user } = useAuth()
  const [editingAllotment, setEditingAllotment] = useState(false)
  const [draftSubject, setDraftSubject] = useState(
    () => resolvePhaseSubjectForPromotion(student, '') || ''
  )

  const summativeOverrides = student.phaseSummativeOverrides
  const checklist = summativePhaseClearance(student.year, allResults, summativeOverrides)
  const eligible = canPromoteStudentByResults(student.year, allResults, summativeOverrides)
  const nextYear = getNextMbbsYear(student.year)
  const clearedCount = checklist.filter((x) => x.cleared).length
  const totalSubjects = checklist.length
  const pendingCount = totalSubjects - clearedCount
  const showClearanceStats =
    viewerRole === 'admin' ||
    viewerRole === 'principal' ||
    viewerRole === 'hod' ||
    viewerRole === 'faculty'

  const canEditSummativeClearance =
    user?.role === 'admin' || user?.role === 'principal' || user?.role === 'hod'

  // Admin / Principal may promote without full summative clearance or Phase I subject match (admin override).
  const adminPrincipal = user?.role === 'admin' || user?.role === 'principal'
  const phaseSubjectLock = phaseUsesSubjectAllotmentLock(student.year)
  const allowedPhaseSubjects = getAllowedSubjectsForYear(student.year)
  const resolvedPhaseSubject = useMemo(
    () => resolvePhaseSubjectForPromotion(student, draftSubject),
    [student, draftSubject]
  )
  const hasPhaseSubject = !phaseSubjectLock || !!resolvedPhaseSubject
  const subjectGateOk = hasPhaseSubject
  const canExecute = useMemo(
    () => canUserExecutePhasePromotion(user ?? undefined, student, draftSubject),
    [user, student, draftSubject]
  )
  const promotionGatesOk = eligible && subjectGateOk
  const promoteDisabled =
    !nextYear || !canExecute || (!adminPrincipal && !promotionGatesOk)

  useEffect(() => {
    if (!editingAllotment) {
      setDraftSubject(resolvePhaseSubjectForPromotion(student, '') || '')
    }
  }, [student.subjectAlloted, student.department, student.id, student.year, editingAllotment])

  function savePhaseSubjectAllotment() {
    const v = draftSubject.trim()
    if (!v || !allowedPhaseSubjects.includes(v)) return
    setData((d) => {
      const st = d.students.find((x) => x.id === student.id)
      if (!st) return d
      st.subjectAlloted = v
      st.department = v
      return d
    })
    setEditingAllotment(false)
  }

  function setSummativeOverrideForSubject(subject: string, mode: 'auto' | 'cleared' | 'pending') {
    if (!canEditSummativeClearance) return
    setData((d) => {
      const st = d.students.find((x) => x.id === student.id)
      if (!st) return d
      const cur = { ...(st.phaseSummativeOverrides ?? {}) }
      if (mode === 'auto') delete cur[subject]
      else cur[subject] = mode === 'cleared'
      st.phaseSummativeOverrides = Object.keys(cur).length > 0 ? cur : undefined
      return d
    })
  }

  function promote() {
    if (!nextYear || !canExecute) return
    if (!adminPrincipal && (!eligible || !subjectGateOk)) return
    setData((d) => {
      const st = d.students.find((x) => x.id === student.id)
      if (!st) return d
      st.year = nextYear
      const allowed = getAllowedSubjectsForYear(nextYear)
      if (allowed.length) {
        const n = parseInt(st.id.replace(/\D+/g, '') || '0', 10)
        st.department = allowed[n % allowed.length]!
        st.subjectAlloted = st.department
      } else {
        st.subjectAlloted = undefined
      }
      return d
    })
    setEditingAllotment(false)
  }

  return (
    <div className="space-y-4">
      <div className="card p-5">
        <h3 className="font-semibold mb-2">Phase promotion (MBBS)</h3>
        {adminPrincipal && (
          <p className="text-xs rounded-lg bg-slate-100 dark:bg-surface-800 border border-slate-200 dark:border-surface-600 text-slate-700 dark:text-slate-200 px-3 py-2 mb-4">
            <strong>Admin / Principal:</strong> you can use <strong>Promote</strong> even when summative exams are not
            all cleared or Phase I subject is unset — for administrative corrections or demo data. HOD and faculty
            still follow the usual gates.
          </p>
        )}
        <p className="text-sm text-slate-600 dark:text-slate-400 mb-4">
          When the student has cleared all <strong>Final</strong> and <strong>University</strong> exams for every subject
          in <strong>{phaseLabelForYear(student.year)}</strong>, use <strong>Promote</strong> to move them to the next
          MBBS year. After promotion, their phase <strong>subject</strong> is aligned with the new year&apos;s curriculum
          list. Phase I uses <strong>subject allotment</strong> (home department among the three mandatory pre-clinical
          subjects); internship and other years use <strong>department</strong> for HOD / faculty matching.
        </p>
        {phaseSubjectLock && (
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 rounded-lg bg-slate-100/80 dark:bg-surface-800/80 border border-slate-200 dark:border-surface-600 px-3 py-2">
            <strong>Phase I (1st Year):</strong> {PHASE_I_MANDATORY_SUBJECTS.join(', ')} are{' '}
            <strong>mandatory</strong> for every MBBS student—none are optional electives. The checklist below must show
            all three cleared (from exams or allowed overrides). Allotment only indicates which of these departments is
            the student&apos;s administrative home for HOD routing.
          </p>
        )}
        {student.year === 'Internship' && (
          <p className="text-sm text-slate-600 dark:text-slate-400 mb-4 rounded-lg bg-slate-100/80 dark:bg-surface-800/80 border border-slate-200 dark:border-surface-600 px-3 py-2">
            <strong>Internship:</strong> curriculum subjects do not apply. This phase uses the student&apos;s current{' '}
            <strong>Department</strong> (rotation) only. There is no &quot;subject for this phase&quot; dropdown here.
          </p>
        )}
        {!canExecute && (
          <p className="text-xs rounded-lg bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800 text-amber-950 dark:text-amber-100 px-3 py-2 mb-4">
            You can review the checklist below. The <strong>Promote</strong> button stays off until you are Admin /
            Principal
            {phaseSubjectLock ? (
              <>
                , or an HOD / faculty member whose department matches this student&apos;s <strong>phase subject</strong>{' '}
                (not the legacy department field alone){' '}
                {resolvedPhaseSubject ? (
                  <>
                    — recognized phase subject <strong>{resolvedPhaseSubject}</strong>
                    {!student.subjectAlloted?.trim() && student.department?.trim() === resolvedPhaseSubject ? (
                      <span className="text-slate-500"> (from department until saved)</span>
                    ) : null}
                  </>
                ) : (
                  <>— set phase subject with Edit below</>
                )}
                .
              </>
            ) : (
              <>
                , or an HOD / faculty member whose department is <strong>{student.department}</strong>
                {viewerDept ? (
                  <>
                    {' '}
                    (your profile department is <strong>{viewerDept}</strong>)
                  </>
                ) : null}
                .
              </>
            )}
          </p>
        )}
        {showClearanceStats && phaseSubjectLock && (
          <div className="mb-4 rounded-lg border border-slate-200 dark:border-surface-700 bg-slate-50 dark:bg-surface-900/50 px-4 py-3">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="text-xs font-medium uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  Phase subject — mandatory (Phase I / 1st Year only)
                </div>
                <p className="text-sm text-slate-600 dark:text-slate-400 mt-1">
                  Pick the student&apos;s home department among {PHASE_I_MANDATORY_SUBJECTS.join(', ')}—the same three
                  appear in the summative clearance list below; all are compulsory. HOD / faculty actions use this match
                  for promotion — not the legacy department field alone.
                </p>
                {!editingAllotment && (
                  <div className="mt-2 text-sm font-semibold text-slate-900 dark:text-white">
                    {resolvedPhaseSubject ? (
                      <>
                        {resolvedPhaseSubject}
                        {!student.subjectAlloted?.trim() ? (
                          <span className="text-slate-500 dark:text-slate-400 font-normal text-xs ml-1">
                            (matches department — Save optional)
                          </span>
                        ) : null}
                      </>
                    ) : (
                      <span className="text-rose-600 dark:text-rose-400 font-medium">Not set — use Edit</span>
                    )}
                  </div>
                )}
              </div>
              {!editingAllotment ? (
                <button
                  type="button"
                  className="btn-ghost text-sm shrink-0 inline-flex items-center gap-1.5"
                  onClick={() => {
                    setDraftSubject(
                      resolvePhaseSubjectForPromotion(student, '') || allowedPhaseSubjects[0] || ''
                    )
                    setEditingAllotment(true)
                  }}
                >
                  <Pencil className="w-3.5 h-3.5" aria-hidden />
                  Edit
                </button>
              ) : null}
            </div>
            {editingAllotment && (
              <div className="mt-3 flex flex-wrap items-end gap-2 pt-3 border-t border-slate-200 dark:border-surface-700">
                <label className="flex flex-col gap-1 text-xs min-w-[12rem] flex-1">
                  <span className="text-slate-600 dark:text-slate-400">Subject for this phase</span>
                  <select
                    className="input text-sm"
                    value={draftSubject}
                    onChange={(e) => setDraftSubject(e.target.value)}
                  >
                    <option value="">— Select subject —</option>
                    {allowedPhaseSubjects.map((sub) => (
                      <option key={sub} value={sub}>
                        {sub}
                      </option>
                    ))}
                  </select>
                </label>
                <button
                  type="button"
                  className="btn-primary text-sm"
                  disabled={!draftSubject.trim() || !allowedPhaseSubjects.includes(draftSubject.trim())}
                  onClick={savePhaseSubjectAllotment}
                >
                  Save
                </button>
                <button
                  type="button"
                  className="btn-ghost text-sm"
                  onClick={() => {
                    setEditingAllotment(false)
                    setDraftSubject(resolvePhaseSubjectForPromotion(student, '') || '')
                  }}
                >
                  Cancel
                </button>
              </div>
            )}
          </div>
        )}
        {nextYear ? (
          <>
            {showClearanceStats && (
              <>
                <div className="mb-4 flex flex-wrap gap-3">
                  <div className="flex-1 min-w-[10rem] rounded-lg border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/35 px-4 py-3 text-center">
                    <div className="text-xs font-medium uppercase tracking-wide text-emerald-800 dark:text-emerald-200">
                      Cleared
                    </div>
                    <div className="text-2xl font-bold tabular-nums text-emerald-900 dark:text-emerald-100">
                      {clearedCount}
                    </div>
                    <div className="text-[11px] text-emerald-800/80 dark:text-emerald-200/90">
                      subject{clearedCount === 1 ? '' : 's'} ({phaseLabelForYear(student.year)})
                    </div>
                  </div>
                  <div className="flex-1 min-w-[10rem] rounded-lg border border-amber-200 dark:border-amber-800 bg-amber-50 dark:bg-amber-950/35 px-4 py-3 text-center">
                    <div className="text-xs font-medium uppercase tracking-wide text-amber-900 dark:text-amber-200">
                      Pending
                    </div>
                    <div className="text-2xl font-bold tabular-nums text-amber-950 dark:text-amber-100">
                      {pendingCount}
                    </div>
                    <div className="text-[11px] text-amber-950/80 dark:text-amber-100/90">
                      subject{pendingCount === 1 ? '' : 's'} remaining
                    </div>
                  </div>
                </div>
                <div className="text-sm font-medium text-slate-800 dark:text-slate-200 mb-2">
                  Summative exam clearance — {phaseLabelForYear(student.year)}
                </div>
                <ul className="space-y-2 mb-4">
                  {checklist.map((row) => (
                    <li
                      key={row.subject}
                      className="flex justify-between items-center text-sm border border-slate-100 dark:border-surface-700 rounded-lg px-3 py-2"
                    >
                      <span>{row.subject}</span>
                      <span className={row.cleared ? 'badge-green' : 'badge-amber'}>
                        {row.cleared ? 'Cleared' : 'Pending'}
                      </span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                className="btn-primary disabled:opacity-50"
                disabled={promoteDisabled}
                onClick={promote}
              >
                Promote to {phaseLabelForYear(nextYear)}
              </button>
              {!eligible && !adminPrincipal && (
                <span className="text-xs text-amber-700 dark:text-amber-300">
                  All subjects must read Cleared (from exams or, for Admin / Principal / HOD, Pass overrides above).
                </span>
              )}
              {!eligible && adminPrincipal && (
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Summative checklist incomplete — you may still promote as Admin / Principal.
                </span>
              )}
              {eligible && phaseSubjectLock && !hasPhaseSubject && !adminPrincipal && (
                <span className="text-xs text-rose-700 dark:text-rose-300">
                  Set the mandatory phase subject (Edit above) before promoting.
                </span>
              )}
              {eligible && phaseSubjectLock && !hasPhaseSubject && adminPrincipal && (
                <span className="text-xs text-slate-600 dark:text-slate-400">
                  Phase I subject not set — you may still promote as Admin / Principal.
                </span>
              )}
              {eligible && subjectGateOk && !canExecute && (
                <span className="text-xs text-amber-800 dark:text-amber-200">
                  {phaseSubjectLock ? (
                    <>
                      Exams are clear — log in as Admin / Principal, or as HOD / faculty for phase subject{' '}
                      <strong>{resolvedPhaseSubject || '—'}</strong>.
                    </>
                  ) : (
                    <>
                      Exams are clear — log in as Admin / Principal or as HOD / faculty of {student.department} to
                      promote.
                    </>
                  )}
                </span>
              )}
            </div>
          </>
        ) : (
          <p className="text-sm text-emerald-700 dark:text-emerald-300">
            No further year promotion from this stage (already at internship or end of chain).
          </p>
        )}
      </div>
    </div>
  )
}
