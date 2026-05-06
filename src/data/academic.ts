import type { ExamResult, ExamType, Faculty, Role, Student, User, YearLevel } from '@/types'

/** Summative exams used for phase promotion (cleared all professional exams). */
const SUMMATIVE_EXAM_TYPES: ExamType[] = ['Final', 'University']

/**
 * MBBS curriculum phase metadata.
 *
 *   1st Year  → Phase 1              · 13 Months · Anatomy, Physiology, Biochemistry
 *   2nd Year  → Phase 2              · 12 Months · Pathology, Microbiology, Pharmacology
 *   3rd Year  → Phase 3 Part 1       · 12 Months · Community Medicine, Forensic Medicine (FMT),
 *                                                    ENT, Ophthalmology
 *   4th Year  → Phase 3 Part 2       · 13 Months · General Medicine, General Surgery, OBG,
 *                                                    Paediatrics  (FINAL CLINICAL YEAR)
 *   Internship → CRMI                · 12 Months · Compulsory Rotating Medical Internship
 *
 * NOTE on `Final Year`: the YearLevel union still carries the legacy
 * `Final Year` label so older student records keep validating, but it is
 * treated as an alias of `4th Year` here and is no longer surfaced in any
 * dropdown or seed generator.
 */
export interface PhaseInfo {
  /** Short phase tag shown in UI, e.g. "Phase 1". */
  phase: string
  /** Long-form description. */
  description: string
  /** Subjects fixed to this phase / year. */
  subjects: string[]
}

/**
 * MBBS Phase I (1st Year): fixed trio of mandatory professional subjects.
 * Every student takes all three; subject allotment only picks the administrative
 * home department (Anatomy vs Physiology vs Biochemistry) — not electives.
 */
export const PHASE_I_MANDATORY_SUBJECTS = ['Anatomy', 'Physiology', 'Biochemistry'] as const

const PHASE_III_PART_2: PhaseInfo = {
  phase: 'Phase 3 Part 2',
  description: 'Clinical (13 Months)',
  subjects: ['General Medicine', 'General Surgery', 'OBG', 'Paediatrics'],
}

export const PHASE_BY_YEAR: Record<YearLevel, PhaseInfo> = {
  '1st Year': {
    phase: 'Phase 1',
    description: 'Pre-Clinical (13 Months) — Anatomy, Physiology & Biochemistry (all mandatory)',
    subjects: [...PHASE_I_MANDATORY_SUBJECTS],
  },
  '2nd Year': {
    phase: 'Phase 2',
    description: 'Para-Clinical (12 Months)',
    subjects: ['Pathology', 'Microbiology', 'Pharmacology'],
  },
  '3rd Year': {
    phase: 'Phase 3 Part 1',
    description: 'Clinical Foundation (12 Months)',
    subjects: ['Community Medicine', 'Forensic Medicine', 'ENT', 'Ophthalmology'],
  },
  '4th Year': PHASE_III_PART_2,
  // Legacy alias — kept identical to 4th Year for back-compat with older data.
  'Final Year': PHASE_III_PART_2,
  Internship: {
    phase: 'Internship',
    description: 'Compulsory Rotating Medical Internship (12 Months)',
    /** Internship has no fixed subject list — students rotate by department only. */
    subjects: [],
  },
}

/**
 * Map every department alias used across the codebase to the canonical year
 * the department teaches. Keep all spellings (OBG / OBGY / Paediatrics /
 * Pediatrics / Obstetrics & Gynaecology …) so user data stays compatible.
 */
export const DEPARTMENT_TO_YEAR: Record<string, YearLevel> = {
  Anatomy: '1st Year',
  Physiology: '1st Year',
  Biochemistry: '1st Year',

  Pathology: '2nd Year',
  Microbiology: '2nd Year',
  Pharmacology: '2nd Year',

  'Community Medicine': '3rd Year',
  'Forensic Medicine': '3rd Year',
  FMT: '3rd Year',
  ENT: '3rd Year',
  Ophthalmology: '3rd Year',

  // Phase III Part 2 — clinical subjects (13 Months)
  'General Medicine': '4th Year',
  Medicine: '4th Year',
  'General Surgery': '4th Year',
  Surgery: '4th Year',
  Orthopaedics: '4th Year',
  Paediatrics: '4th Year',
  Pediatrics: '4th Year',
  OBG: '4th Year',
  OBGY: '4th Year',
  'Obstetrics & Gynaecology': '4th Year',
  DVL: '4th Year',
  Psychiatry: '4th Year',
  Radiology: '4th Year',
  Anaesthesiology: '4th Year',
}

/** Departments that participate in compulsory rotating internship. */
export const CLINICAL_DEPARTMENTS = new Set<string>([
  'General Medicine',
  'Medicine',
  'General Surgery',
  'Surgery',
  'Orthopaedics',
  'Paediatrics',
  'Pediatrics',
  'OBG',
  'OBGY',
  'Obstetrics & Gynaecology',
  'Community Medicine',
  'ENT',
  'Ophthalmology',
  'Forensic Medicine',
  'FMT',
  'Anaesthesiology',
  'Radiology',
  'DVL',
  'Psychiatry',
])

export function isClinicalDepartment(dept?: string | null): boolean {
  return !!dept && CLINICAL_DEPARTMENTS.has(dept)
}

export function getYearForDepartment(dept?: string | null): YearLevel | null {
  if (!dept) return null
  return DEPARTMENT_TO_YEAR[dept] ?? null
}

/**
 * Subjects allowed to appear for a given year.
 * Used to scope Examinations / Assessments / Timetable etc.
 *
 * For **1st Year (Phase I)** this list is exactly the three mandatory subjects
 * (`PHASE_I_MANDATORY_SUBJECTS`); students complete all three — not electives.
 *
 * Clinical Phase III subjects are deliberately *not* allowed in earlier years –
 * matches the constraint:
 *   • Anatomy/Physiology/Biochemistry only show in 1st Year
 *   • Pathology/Microbiology/Pharmacology only show in 2nd Year
 */
export function getAllowedSubjectsForYear(year: YearLevel): string[] {
  return PHASE_BY_YEAR[year]?.subjects ?? []
}

/** True when the year level is CRMI (department-based, no phase subject list). */
export function isInternshipYear(year: YearLevel | undefined | null): boolean {
  if (!year) return false
  return canonicalStudentYear(year) === 'Internship'
}

/** Phases that appear in curriculum-based exam / assessment pickers (excludes internship). */
export function getCurriculumPhaseYears(years: YearLevel[]): YearLevel[] {
  return years.filter((y) => !isInternshipYear(y))
}

/** Internal / practical / viva only — no summative university rows in staff-facing exam UI. */
export const FORMATIVE_EXAM_TYPES: ExamType[] = ['Internal Assessment', 'Practical', 'Viva']

/** Normalize department / subject labels for strict matching (HOD, LMS, timetable). */
const DEPT_NORMALIZE: Record<string, string> = {
  medicine: 'general medicine',
  surgery: 'general surgery',
  pediatrics: 'paediatrics',
  obgy: 'obg',
  'obstetrics & gynaecology': 'obg',
  'obstetrics and gynaecology': 'obg',
  fmt: 'forensic medicine',
  'forensic medicine': 'forensic medicine',
}

export function normalizeDepartmentKey(name: string): string {
  const t = name.trim().toLowerCase()
  return (DEPT_NORMALIZE[t] ?? t).replace(/\s+/g, ' ').trim()
}

/** Canonical curriculum department name for a timetable/LMS subject string. */
export function canonicalDepartmentForSubject(subject: string): string | null {
  const raw = subject.trim()
  if (!raw) return null
  const lower = raw.toLowerCase()
  for (const d of Object.keys(DEPARTMENT_TO_YEAR)) {
    if (d.toLowerCase() === lower) return d
  }
  const alias: Record<string, string> = {
    fmt: 'Forensic Medicine',
    obgy: 'OBG',
    medicine: 'General Medicine',
    surgery: 'General Surgery',
    pediatrics: 'Paediatrics',
  }
  const mapped = alias[lower]
  if (mapped && DEPARTMENT_TO_YEAR[mapped]) return mapped
  return null
}

export function departmentsMatch(a: string | undefined, b: string | undefined): boolean {
  if (!a?.trim() || !b?.trim()) return false
  return normalizeDepartmentKey(a) === normalizeDepartmentKey(b)
}

/** Whether a curriculum subject belongs to the given teaching department (strict isolation). */
export function subjectBelongsToDepartment(subject: string, department: string | undefined | null): boolean {
  if (!department?.trim()) return true
  const canon = canonicalDepartmentForSubject(subject)
  if (!canon) return false
  return departmentsMatch(canon, department)
}

/** Timetable / attendance slot subject visible to HOD or faculty in `department`. */
export function slotSubjectVisibleForDepartment(slotSubject: string, department: string | undefined | null): boolean {
  return subjectBelongsToDepartment(slotSubject, department)
}

/** Case-insensitive subject match that handles common aliases. */
export function isSubjectAllowedForYear(subject: string, year: YearLevel): boolean {
  if (!subject) return false
  const subj = subject.trim().toLowerCase()
  const allowed = getAllowedSubjectsForYear(year).map((s) => s.toLowerCase())

  // alias normalisation
  const aliases: Record<string, string> = {
    'obstetrics & gynaecology': 'obg',
    obgy: 'obg',
    pediatrics: 'paediatrics',
    medicine: 'general medicine',
    surgery: 'general surgery',
    fmt: 'forensic medicine',
  }
  const norm = aliases[subj] ?? subj
  return allowed.some((a) => (aliases[a] ?? a) === norm || a === subj)
}

/**
 * Returns the year(s) a user is allowed to view / manage.
 *
 *  • admin/principal → every year
 *  • HOD/faculty     → only the year that matches their department.
 *                      Clinical departments additionally include Internship.
 *  • student/parent  → carried from their student record (handled by callers).
 */
/** MBBS cohort years used in forms and imports (internal `YearLevel` values). */
export const MBBS_PROGRESSION_YEARS: YearLevel[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Internship',
]

/**
 * Main **Students** directory: Phase 1 through Phase 3 Part 2 (incl. legacy Final Year).
 * **Internship (CRMI)** interns are managed only under the Internship module, not here.
 */
export const STUDENTS_DIRECTORY_YEAR_LEVELS: YearLevel[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Final Year',
]

/** Compulsory Rotating Medical Internship — posting blocks after Phase 3 Part 2 (reference schedule). */
export const INTERNSHIP_CRMI_ROTATIONS: readonly { posting: string; duration: string }[] = [
  { posting: 'Community Medicine', duration: '2 months' },
  { posting: 'General Medicine', duration: '1.5 months' },
  { posting: 'Psychiatry', duration: '2 weeks' },
  { posting: 'Pediatrics', duration: '1 month' },
  { posting: 'General Surgery', duration: '1.5 months' },
  { posting: 'Anaesthesia', duration: '2 weeks' },
  { posting: 'OBG', duration: '1.5 months' },
  { posting: 'Orthopedics', duration: '2 weeks' },
  { posting: 'Trauma/Casualty', duration: '2 weeks' },
  { posting: 'Forensic Medicine', duration: '1 week' },
  { posting: 'Dermatology', duration: '1 week' },
  { posting: 'ENT', duration: '2 weeks' },
  { posting: 'Ophthalmology', duration: '2 weeks' },
]

export function getAllowedYearsForUser(
  role: Role | undefined,
  department?: string | null
): YearLevel[] {
  if (role === 'admin' || role === 'principal') {
    return [...MBBS_PROGRESSION_YEARS]
  }
  if (role === 'hod' || role === 'faculty') {
    const y = getYearForDepartment(department)
    if (!y) return []
    return isClinicalDepartment(department) ? [y, 'Internship'] : [y]
  }
  return []
}

/**
 * True if the role/department combination should see Internship pages at all.
 *
 * Rules:
 *   • admin / principal / student / parent → always
 *   • HOD       → only clinical departments
 *   • faculty   → never (internship oversight is reserved for HODs)
 */
export function canAccessInternship(
  role: Role | undefined,
  department?: string | null,
  facultyPermitted?: boolean
): boolean {
  if (role === 'admin' || role === 'principal' || role === 'student' || role === 'parent') {
    return true
  }
  if (role === 'hod') return isClinicalDepartment(department)
  if (role === 'faculty') {
    return !!facultyPermitted && isClinicalDepartment(department)
  }
  return false
}

/** Resolve internship menu access using linked faculty flags. */
export function canAccessInternshipForUser(
  user: User | null | undefined,
  faculty: Faculty[]
): boolean {
  if (!user) return false
  if (user.role === 'faculty' && user.linkedId) {
    const f = faculty.find((x) => x.id === user.linkedId)
    return canAccessInternship('faculty', user.department ?? f?.department, f?.permittedForInternship)
  }
  return canAccessInternship(user.role, user.department)
}

/**
 * Only Principal, HOD, and Faculty may set a CRMI posting to **Completed** (clinical teaching sign-off).
 * Admin may schedule Upcoming / In Progress but must not mark rotations completed from the UI.
 */
export function canUserMarkInternshipCompleted(role: Role | undefined): boolean {
  return role === 'principal' || role === 'hod' || role === 'faculty'
}

/** Roles allowed to change internship status at all on the Internship module (not student/parent). */
export function canUserEditInternshipStatus(role: Role | undefined): boolean {
  return role === 'admin' || role === 'principal' || role === 'hod' || role === 'faculty'
}

const PHASE3_YEARS = new Set<YearLevel>(['3rd Year', '4th Year', 'Final Year'])

/** Clinical posting + advanced clinical tools: Phase III (incl. legacy Final Year) and internship only. */
export function canAccessClinicalPostingNav(
  role: Role | undefined,
  department: string | undefined | null,
  studentYear: YearLevel | undefined | null
): boolean {
  if (role === 'admin' || role === 'principal') return true
  if (role === 'student' || role === 'parent') {
    if (!studentYear) return false
    if (isInternshipYear(studentYear)) return true
    return PHASE3_YEARS.has(studentYear)
  }
  if (role === 'hod' || role === 'faculty') {
    const y = getYearForDepartment(department)
    if (!y) return false
    if (isInternshipYear(y)) return isClinicalDepartment(department)
    return PHASE3_YEARS.has(y)
  }
  return false
}

/** HOD cannot simultaneously be tagged as Assistant Professor (designation clash). */
export function isInvalidHodAssistantProfessorCombo(isHOD: boolean, designation: string): boolean {
  if (!isHOD) return false
  const d = designation.toLowerCase()
  return d.includes('assistant professor')
}

/** Internship students see LMS items tagged to their current rotation department only. */
export function internshipLmsVisibleToStudent(
  resourceDepartment: string | undefined,
  resourceSubject: string | undefined,
  studentRotationDepartment: string | undefined
): boolean {
  if (!studentRotationDepartment?.trim()) return false
  if (resourceDepartment?.trim() && departmentsMatch(resourceDepartment, studentRotationDepartment)) {
    return true
  }
  if (resourceSubject?.trim()) {
    const subjDept = canonicalDepartmentForSubject(resourceSubject)
    if (subjDept && departmentsMatch(subjDept, studentRotationDepartment)) return true
  }
  return false
}

/** Convenience: human-readable phase line, used in subtitles / UI tooltips. */
export function describePhase(year: YearLevel): string {
  const p = PHASE_BY_YEAR[year]
  if (!p) return year
  return `${p.phase}: ${p.description} — Subjects: ${p.subjects.join(', ')}`
}

/** Table / badge label, e.g. "Phase 1", "Phase 2", "Internship". */
export function phaseLabelForYear(year: YearLevel): string {
  return PHASE_BY_YEAR[year]?.phase ?? year
}

/** Treat legacy `Final Year` like `4th Year` for progression rules. */
export function canonicalStudentYear(year: YearLevel): Exclude<YearLevel, 'Final Year'> {
  return year === 'Final Year' ? '4th Year' : year
}

const MBBS_YEAR_CHAIN: Exclude<YearLevel, 'Final Year'>[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Internship',
]

/** Next year after successful phase promotion; `null` if already at internship end. */
export function getNextMbbsYear(year: YearLevel): YearLevel | null {
  const y = canonicalStudentYear(year)
  const idx = MBBS_YEAR_CHAIN.indexOf(y)
  if (idx < 0 || idx >= MBBS_YEAR_CHAIN.length - 1) return null
  return MBBS_YEAR_CHAIN[idx + 1]!
}

/**
 * Phase I (1st Year) only: HOD promotion permission uses `subjectAlloted` (Anatomy /
 * Physiology / Biochemistry). Internship has no curriculum subjects — use `department`
 * for current rotation; HOD matching uses department like other clinical years.
 */
export function phaseUsesSubjectAllotmentLock(year: YearLevel): boolean {
  return canonicalStudentYear(year) === '1st Year'
}

/**
 * Department / subject dropdown options for forms.
 * **Phase I (1st Year)** always returns Anatomy, Physiology, and Biochemistry — all
 * three mandatory departments — even if the master `departments` list is missing
 * any of them. Other years intersect phase subjects with `departmentMasterList` when
 * it is non-empty.
 */
export function getPhaseSubjectPickerOptions(
  year: YearLevel,
  departmentMasterList?: readonly string[] | string[] | null
): string[] {
  const phase = getAllowedSubjectsForYear(year)
  if (phaseUsesSubjectAllotmentLock(year)) {
    return [...phase]
  }
  if (!departmentMasterList?.length) return [...phase]
  const set = new Set(departmentMasterList.map((d) => String(d).trim()).filter(Boolean))
  return phase.filter((s) => set.has(s))
}

/**
 * Phase I promotion gate: use draft (unsaved dropdown), then `subjectAlloted`, then
 * `department` when it matches one of the three Phase I subjects (legacy rows often
 * only had department set).
 */
export function resolvePhaseSubjectForPromotion(student: Student, draftPhaseSubject?: string): string {
  if (!phaseUsesSubjectAllotmentLock(student.year)) return ''
  const allowed = getAllowedSubjectsForYear(student.year)
  const candidates = [draftPhaseSubject?.trim(), student.subjectAlloted?.trim(), student.department?.trim()]
  for (const c of candidates) {
    if (c && allowed.includes(c)) return c
  }
  return ''
}

/**
 * Profile / tables: every curriculum subject for the student’s MBBS year, plus their
 * current department / posting (Phase I uses resolved phase subject when applicable).
 * Returns `null` for internship (no fixed subject list).
 */
export function phaseSubjectsDisplayParts(
  student: Student
): { subjectsLine: string; posting: string } | null {
  const canon = canonicalStudentYear(student.year)
  const subjects = getAllowedSubjectsForYear(canon)
  if (subjects.length === 0) return null
  const subjectsLine = subjects.join(' · ')
  let posting =
    student.subjectAlloted?.trim() || student.department?.trim() || '—'
  if (phaseUsesSubjectAllotmentLock(student.year)) {
    posting = resolvePhaseSubjectForPromotion(student, '') || posting
  }
  return { subjectsLine, posting }
}

/**
 * Tables / exports / pickers for the “Subject / Department” label: **only** the fixed
 * curriculum subjects for that MBBS year (e.g. Phase I → Anatomy, Physiology,
 * Biochemistry). No student department or posting in this string.
 */
export function phaseSubjectsLineOnly(student: Student): string | null {
  const p = phaseSubjectsDisplayParts(student)
  if (!p) return null
  return p.subjectsLine.replace(/\s·\s/g, ', ')
}

const HOD_DEPT_ALIAS_TO_CANON: Record<string, string> = {
  medicine: 'General Medicine',
  surgery: 'General Surgery',
  pediatrics: 'Paediatrics',
  obgy: 'OBG',
  fmt: 'Forensic Medicine',
  'forensic medicine': 'Forensic Medicine',
  'obstetrics & gynaecology': 'OBG',
}

/** Whether an HOD's department matches the student's allotted phase subject. */
export function hodDepartmentMatchesSubjectAllotment(
  hodDepartment: string | undefined,
  subjectAlloted: string | undefined
): boolean {
  if (!hodDepartment?.trim() || !subjectAlloted?.trim()) return false
  const canon = (s: string) => {
    const t = s.trim()
    const key = t.toLowerCase()
    return HOD_DEPT_ALIAS_TO_CANON[key] ?? t
  }
  const a = canon(hodDepartment)
  const b = canon(subjectAlloted)
  return a.toLowerCase() === b.toLowerCase()
}

/** Admin / Principal always; HOD & faculty use same department / phase-subject rules as the promotion UI. */
export function canUserExecutePhasePromotion(
  user: User | null | undefined,
  student: Student,
  draftPhaseSubject?: string
): boolean {
  if (!user) return false
  if (user.role === 'admin' || user.role === 'principal') return true
  if (user.role === 'hod' || user.role === 'faculty') {
    if (phaseUsesSubjectAllotmentLock(student.year)) {
      const subj = resolvePhaseSubjectForPromotion(student, draftPhaseSubject)
      if (!subj) return false
      return hodDepartmentMatchesSubjectAllotment(user.department, subj)
    }
    return departmentsMatch(user.department, student.department)
  }
  return false
}

/**
 * Per subject: cleared if the student has at least one passing Final/University
 * result for that subject in the given phase year (matches MBBS promotion flow).
 */
export function summativePhaseClearance(
  year: YearLevel,
  results: ExamResult[],
  overrides?: Partial<Record<string, boolean>>
): { subject: string; cleared: boolean }[] {
  const canon = canonicalStudentYear(year)
  const subjects = getAllowedSubjectsForYear(canon)
  return subjects.map((subject) => {
    const forced = overrides?.[subject]
    if (forced !== undefined) {
      return { subject, cleared: forced }
    }
    const rows = results.filter(
      (r) =>
        canonicalStudentYear(r.year) === canon &&
        r.subject === subject &&
        SUMMATIVE_EXAM_TYPES.includes(r.examType)
    )
    const cleared = rows.some((r) => r.grade !== 'F')
    return { subject, cleared }
  })
}

export function hasClearedAllSummativeForPhase(
  year: YearLevel,
  results: ExamResult[],
  overrides?: Partial<Record<string, boolean>>
): boolean {
  const checklist = summativePhaseClearance(year, results, overrides)
  return checklist.length > 0 && checklist.every((x) => x.cleared)
}

/** True when the student may move to the next phase (exams cleared; not already intern). */
export function canPromoteStudentByResults(
  year: YearLevel,
  results: ExamResult[],
  overrides?: Partial<Record<string, boolean>>
): boolean {
  if (canonicalStudentYear(year) === 'Internship') return false
  return hasClearedAllSummativeForPhase(year, results, overrides)
}

/**
 * Forces `department` (and optional `subjectAlloted`) onto the official phase
 * subject list for each student's year. Repairs cached demo data or bad
 * imports (e.g. 1st Year + ENT).
 */
export function repairStudentsPhaseDepartments(students: Student[]): boolean {
  let changed = false
  for (const s of students) {
    const allowed = getAllowedSubjectsForYear(s.year)
    if (!allowed.length) continue
    if (!allowed.includes(s.department)) {
      const n = parseInt(s.id.replace(/\D+/g, '') || '0', 10)
      s.department = allowed[n % allowed.length]!
      changed = true
    }
    if (s.subjectAlloted && !allowed.includes(s.subjectAlloted)) {
      s.subjectAlloted = undefined
      changed = true
    }
  }
  return changed
}
