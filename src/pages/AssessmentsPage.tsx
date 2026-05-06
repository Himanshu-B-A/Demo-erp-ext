import { useMemo, useState } from 'react'
import PageHeader from '@/components/PageHeader'
import { useData, setData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import { BookOpenCheck, Plus, Upload, ClipboardList, Lock } from 'lucide-react'
import DataTable, { type Column } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import type { Assessment, YearLevel } from '@/types'
import Modal from '@/components/Modal'
import {
  getAllowedSubjectsForYear,
  getAllowedYearsForUser,
  getCurriculumPhaseYears,
  phaseLabelForYear,
} from '@/data/academic'

export default function AssessmentsPage() {
  const { user } = useAuth()
  const assessments = useData((d) => d.assessments)
  const allYears = useData((d) => d.years)
  const [open, setOpen] = useState(false)

  // Year scope: HOD/faculty are pinned to their department's year.
  const allowedYears = useMemo<YearLevel[]>(() => {
    const a = getAllowedYearsForUser(user?.role, user?.department)
    return a.length ? a : allYears
  }, [user?.role, user?.department, allYears])

  const curriculumYears = useMemo(() => getCurriculumPhaseYears(allowedYears), [allowedYears])

  const [yearFilter, setYearFilter] = useState<YearLevel | 'All'>(
    () => (curriculumYears.length === 1 ? curriculumYears[0]! : 'All')
  )

  const isYearLocked = curriculumYears.length === 1
  const isFaculty = user?.role === 'faculty'

  // Faculty only see assessments they themselves created.
  // (`assignedBy` is a faculty name; new ones written by the current user are
  // tagged with their full display name in the create modal.)
  const myName = user?.name?.toLowerCase()
  const visible = useMemo(() => {
    return assessments
      .filter((a) => curriculumYears.includes(a.year))
      .filter((a) => yearFilter === 'All' || a.year === yearFilter)
      .filter((a) => {
        if (!isFaculty) return true
        if (!myName) return false
        return a.assignedBy.toLowerCase() === myName || a.assignedBy === 'You'
      })
  }, [assessments, curriculumYears, yearFilter, isFaculty, myName])

  const columns: Column<Assessment>[] = [
    { key: 'title', header: 'Title', sortable: true },
    { key: 'subject', header: 'Subject', sortable: true },
    {
      key: 'year',
      header: 'Phase',
      sortable: true,
      accessor: (a) => a.year,
      render: (a) => phaseLabelForYear(a.year),
    },
    { key: 'assignedBy', header: 'Faculty' },
    { key: 'dueDate', header: 'Due', sortable: true },
    { key: 'totalMarks', header: 'Marks', sortable: true },
    {
      key: 'submissions',
      header: 'Submissions',
      render: (a) => (
        <div className="flex items-center gap-2">
          <div className="w-20 bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-brand-600 h-full" style={{ width: `${(a.submissions / a.totalStudents) * 100}%` }} />
          </div>
          <span className="text-xs">{a.submissions}/{a.totalStudents}</span>
        </div>
      ),
    },
    { key: 'status', header: 'Status', render: (a) => <StatusBadge status={a.status} /> },
  ]

  return (
    <div>
      <PageHeader
        title="Assessments"
        subtitle={
          isYearLocked
            ? `Assignments, case studies & lab reports for ${phaseLabelForYear(curriculumYears[0]!)}`
            : 'Assignments, case studies, lab reports & tests across all phases'
        }
        icon={BookOpenCheck}
        actions={
          <>
            <button className="btn-secondary">
              <Upload className="w-4 h-4" /> Bulk Upload
            </button>
            <button className="btn-primary" onClick={() => setOpen(true)}>
              <Plus className="w-4 h-4" /> New Assessment
            </button>
          </>
        }
      />

      <div className="card p-4 mb-4 flex items-center gap-3 flex-wrap">
        <select
          className="input !w-auto"
          value={yearFilter}
          onChange={(e) => setYearFilter(e.target.value as YearLevel | 'All')}
          disabled={isYearLocked}
        >
          {!isYearLocked && <option value="All">All phases</option>}
          {curriculumYears.map((y) => (
            <option key={y} value={y}>
              {phaseLabelForYear(y)}
            </option>
          ))}
        </select>
        {isYearLocked && (
          <span className="badge-slate text-[11px]">
            <Lock className="w-3 h-3" /> Locked to {phaseLabelForYear(curriculumYears[0]!)}
          </span>
        )}
        <div className="ml-auto text-sm text-slate-500">
          Showing <b className="text-slate-800">{visible.length}</b> of{' '}
          <b className="text-slate-800">{assessments.length}</b>
        </div>
      </div>

      <DataTable columns={columns} rows={visible} pageSize={10} />

      <CreateAssessmentModal
        open={open}
        onClose={() => setOpen(false)}
        years={curriculumYears}
        authorName={user?.name}
      />
    </div>
  )
}

function CreateAssessmentModal({
  open,
  onClose,
  years,
  authorName,
}: {
  open: boolean
  onClose: () => void
  years: YearLevel[]
  authorName?: string
}) {
  const initialYear = years[0] ?? '1st Year'
  const initialSubjects = getAllowedSubjectsForYear(initialYear)
  const [form, setForm] = useState({
    title: '',
    subject: initialSubjects[0] ?? 'Anatomy',
    year: initialYear,
    dueDate: new Date().toISOString().slice(0, 10),
    totalMarks: 50,
  })

  const subjectOptions = useMemo(
    () => getAllowedSubjectsForYear(form.year),
    [form.year]
  )

  function setYear(y: YearLevel) {
    const subs = getAllowedSubjectsForYear(y)
    setForm((f) => ({ ...f, year: y, subject: subs[0] ?? f.subject }))
  }

  function submit() {
    if (!form.title) return
    setData((d) => {
      d.assessments.unshift({
        id: `ASN${Date.now()}`,
        title: form.title,
        subject: form.subject,
        year: form.year,
        assignedBy: authorName || 'You',
        dueDate: form.dueDate,
        totalMarks: form.totalMarks,
        submissions: 0,
        totalStudents: d.students.filter((s) => s.year === form.year).length,
        status: 'Open',
        createdOn: new Date().toISOString().slice(0, 10),
      })
      return d
    })
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Create Assessment"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={submit}>
            <ClipboardList className="w-4 h-4" /> Publish
          </button>
        </>
      }
    >
      <div className="grid sm:grid-cols-2 gap-3">
        <div className="sm:col-span-2">
          <label className="label">Title</label>
          <input className="input" placeholder="e.g., Case Study - Cardiovascular System" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div>
          <label className="label">Phase</label>
          <select
            className="input"
            value={form.year}
            onChange={(e) => setYear(e.target.value as YearLevel)}
            disabled={years.length === 1}
          >
            {years.map((y) => (
              <option key={y} value={y}>
                {phaseLabelForYear(y)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Subject</label>
          <select
            className="input"
            value={form.subject}
            onChange={(e) => setForm({ ...form, subject: e.target.value })}
          >
            {subjectOptions.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Due Date</label>
          <input className="input" type="date" value={form.dueDate} onChange={(e) => setForm({ ...form, dueDate: e.target.value })} />
        </div>
        <div>
          <label className="label">Total Marks</label>
          <input className="input" type="number" value={form.totalMarks} onChange={(e) => setForm({ ...form, totalMarks: +e.target.value })} />
        </div>
      </div>
    </Modal>
  )
}
