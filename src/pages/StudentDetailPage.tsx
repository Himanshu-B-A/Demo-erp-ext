import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { useData } from '@/data/store'
import {
  isSubjectAllowedForYear,
  phaseSubjectsDisplayParts,
  phaseLabelForYear,
  phaseUsesSubjectAllotmentLock,
} from '@/data/academic'
import { PromotionPanel } from '@/components/PromotionPanel'
import {
  ArrowLeft,
  BookOpen,
  Building2,
  CalendarDays,
  ClipboardCheck,
  FileText,
  GraduationCap,
  Hash,
  IdCard,
  Mail,
  MapPin,
  Phone,
  TrendingUp,
  User,
  Users,
  Wallet,
} from 'lucide-react'
import { StatusBadge } from '@/components/StatusBadge'
import type { Student, User as AppUser } from '@/types'

const BASE_TABS = ['All Details', 'Overview', 'Academic', 'Fees', 'Attendance', 'Documents'] as const
type BaseTab = (typeof BASE_TABS)[number]
type Tab = BaseTab | 'Promotion'

function baseTabsForRole(role: AppUser['role'] | undefined): BaseTab[] {
  if (role === 'hod') {
    return BASE_TABS.filter((t) => t !== 'Fees') as BaseTab[]
  }
  return [...BASE_TABS]
}

/** Who may open the Promotion tab at all */
function canViewPromotionTab(user: AppUser | null | undefined): boolean {
  if (!user) return false
  return (
    user.role === 'admin' ||
    user.role === 'principal' ||
    user.role === 'hod' ||
    user.role === 'faculty'
  )
}

export default function StudentDetailPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const { user } = useAuth()
  const data = useData((d) => d)
  const [tab, setTab] = useState<Tab>('All Details')

  const fees = useMemo(() => data.fees.filter((f) => f.studentId === id), [data.fees, id])
  const attendance = useMemo(() => data.attendance.filter((a) => a.studentId === id), [data.attendance, id])
  const results = useMemo(() => data.results.filter((r) => r.studentId === id), [data.results, id])

  const s = data.students.find((st) => st.id === id)
  const studentYear = s?.year

  const attendanceForYear = useMemo(
    () =>
      !studentYear
        ? []
        : data.attendance.filter(
            (a) => a.studentId === id && isSubjectAllowedForYear(a.subject, studentYear)
          ),
    [data.attendance, id, studentYear]
  )
  const resultsForYear = useMemo(
    () =>
      !studentYear
        ? []
        : data.results.filter(
            (r) => r.studentId === id && isSubjectAllowedForYear(r.subject, studentYear)
          ),
    [data.results, id, studentYear]
  )

  const showPromotionTab = canViewPromotionTab(user)
  const baseTabs = useMemo(() => baseTabsForRole(user?.role), [user?.role])
  const tabs: Tab[] = useMemo(
    () => (showPromotionTab ? [...baseTabs, 'Promotion'] : [...baseTabs]),
    [showPromotionTab, baseTabs]
  )

  useEffect(() => {
    if (tab === 'Promotion' && !showPromotionTab) setTab('All Details')
  }, [tab, showPromotionTab])

  useEffect(() => {
    if (user?.role === 'hod' && tab === 'Fees') setTab('All Details')
  }, [tab, user?.role])

  const attPct = attendanceForYear.length
    ? Math.round(
        (attendanceForYear.filter((a) => a.status === 'Present').length / attendanceForYear.length) * 100
      )
    : 0

  if (!s) {
    return (
      <div className="card p-6 text-center">
        Student not found. <Link to="/students" className="text-brand-700 underline">Back to list</Link>
      </div>
    )
  }

  const phaseSubjectsDisplay = phaseSubjectsDisplayParts(s)

  return (
    <div>
      <button className="btn-ghost mb-4" onClick={() => nav(-1)}>
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="card p-6 mb-4">
        <div className="flex flex-col md:flex-row md:items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white flex items-center justify-center text-2xl font-bold">
            {s.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl font-bold">{s.name}</h2>
              <StatusBadge status={s.status} />
              {s.documentsVerified ? <span className="badge-green">Docs Verified</span> : <span className="badge-amber">Docs Pending</span>}
            </div>
            <div className="text-sm text-slate-500 mt-1">
              {s.rollNo} · {phaseLabelForYear(s.year)}
              {phaseSubjectsDisplay ? (
                <>
                  <br />
                  <span className="text-slate-600 dark:text-slate-300">{phaseSubjectsDisplay.subjectsLine}</span>
                </>
              ) : (
                <> · {s.department}</>
              )}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-sm">
              <div className="flex items-center gap-2 text-slate-600"><Mail className="w-4 h-4" /> {s.email}</div>
              <div className="flex items-center gap-2 text-slate-600"><Phone className="w-4 h-4" /> {s.phone}</div>
              <div className="flex items-center gap-2 text-slate-600"><User className="w-4 h-4" /> {s.parentName}</div>
              <div className="flex items-center gap-2 text-slate-600"><MapPin className="w-4 h-4" /> {s.address}</div>
            </div>
          </div>
          <div
            className={`grid gap-3 md:text-right ${user?.role === 'hod' ? 'grid-cols-1 max-w-[10rem] md:ml-auto' : 'grid-cols-2'}`}
          >
            <div className="text-center md:text-right">
              <div className="text-xs text-slate-500">Attendance</div>
              <div className={`text-2xl font-bold ${attPct >= 75 ? 'text-emerald-600' : 'text-rose-600'}`}>{attPct}%</div>
            </div>
            {user?.role !== 'hod' && (
              <div className="text-center md:text-right">
                <div className="text-xs text-slate-500">Fees Due</div>
                <div className="text-2xl font-bold text-rose-600">₹{(s.feesDue / 1000).toFixed(0)}K</div>
              </div>
            )}
          </div>
        </div>
      </div>

      {user?.role === 'faculty' && (
        <div className="mb-4 text-sm rounded-xl border border-indigo-200 bg-indigo-50/90 dark:bg-indigo-950/40 dark:border-indigo-800 px-4 py-2.5 text-indigo-950 dark:text-indigo-100">
          <strong className="text-indigo-950 dark:text-white">Faculty access:</strong> full tabs below. Use{' '}
          <Link to="/phase-promotion" className="text-brand-800 dark:text-brand-200 font-semibold underline">
            Phase promotion
          </Link>{' '}
          in the sidebar to pick a student from a list, or the <strong>Phase ↑ promotion</strong> tab here when you
          have permission for this student&apos;s department / phase subject.
        </div>
      )}

      {showPromotionTab && (
        <div className="mb-4 text-sm rounded-xl border border-slate-200 bg-slate-50 dark:bg-surface-800 dark:border-surface-700 px-4 py-2.5 text-slate-700 dark:text-slate-200">
          <strong className="text-slate-900 dark:text-white">Phase promotion:</strong> use the{' '}
          <strong className="text-brand-800 dark:text-brand-200">Phase ↑ promotion</strong> tab below (stands out from
          other tabs). Admin and Principal can promote after exams clear; an HOD or faculty member can use Promote when{' '}
          {phaseUsesSubjectAllotmentLock(s.year) ? (
            <>
              the student&apos;s <strong>phase subject</strong> (Phase I only) matches the HOD&apos;s
              department — set via <strong>Edit</strong> on that tab.
            </>
          ) : (
            <>
              this student&apos;s department <strong>{s.department}</strong> matches the HOD login&apos;s department.
            </>
          )}
        </div>
      )}

      <div className="flex gap-1 bg-white dark:bg-surface-900 rounded-xl p-1 border border-slate-200 dark:border-surface-800 mb-4 w-fit flex-wrap">
        {tabs.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 text-sm rounded-lg transition flex items-center gap-1.5 ${
              tab === t
                ? 'bg-brand-700 text-white dark:bg-brand-300 dark:text-surface-950'
                : t === 'Promotion'
                  ? 'text-brand-900 dark:text-brand-100 ring-2 ring-brand-400/70 bg-brand-50 dark:bg-brand-950/50 hover:bg-brand-100 dark:hover:bg-brand-900/60 font-semibold'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-surface-800'
            }`}
          >
            {t === 'Promotion' && <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden />}
            {t === 'Promotion' ? 'Phase ↑ promotion' : t}
          </button>
        ))}
      </div>

      {tab === 'All Details' && <AllDetailsView s={s} phaseSubjectsDisplay={phaseSubjectsDisplay} />}

      {tab === 'Overview' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Personal Information</h3>
            <dl className="grid grid-cols-2 gap-y-3 text-sm">
              <dt className="text-slate-500">Date of Birth</dt><dd>{s.dob}</dd>
              <dt className="text-slate-500">Gender</dt><dd>{s.gender}</dd>
              <dt className="text-slate-500">Blood Group</dt><dd>{s.bloodGroup}</dd>
              <dt className="text-slate-500">Mother Tongue</dt><dd>{s.motherTongue || '—'}</dd>
              <dt className="text-slate-500">Religion</dt><dd>{s.religion || '—'}</dd>
              <dt className="text-slate-500">Admission Date</dt><dd>{s.admissionDate}</dd>
              <dt className="text-slate-500">Mentor</dt><dd>{s.mentor || '—'}</dd>
            </dl>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Course & Identification</h3>
            <dl className="grid grid-cols-2 gap-y-3 text-sm">
              <dt className="text-slate-500">Course Type</dt><dd>{s.courseType || '—'}</dd>
              <dt className="text-slate-500">Batch</dt><dd>{s.batch || '—'}</dd>
              <dt className="text-slate-500">Seat Alloted</dt><dd>{s.seatAlloted || '—'}</dd>
              {phaseSubjectsDisplay ? (
                <>
                  <dt className="text-slate-500">Subject / Department</dt>
                  <dd className="text-slate-800 dark:text-slate-100">{phaseSubjectsDisplay.subjectsLine}</dd>
                  <dt className="text-slate-500">Department</dt>
                  <dd>{phaseSubjectsDisplay.posting}</dd>
                </>
              ) : (
                <>
                  <dt className="text-slate-500">Department</dt>
                  <dd>{s.department}</dd>
                  <dt className="text-slate-500">Subject Alloted</dt>
                  <dd>{s.subjectAlloted || '—'}</dd>
                </>
              )}
              <dt className="text-slate-500">PUC Reg No</dt><dd className="font-mono text-xs">{s.pucRegNo || '—'}</dd>
              <dt className="text-slate-500">Aadhar</dt><dd className="font-mono text-xs">{s.aadharNumber || '—'}</dd>
              <dt className="text-slate-500">PAN</dt><dd className="font-mono text-xs">{s.panCardNo || '—'}</dd>
              <dt className="text-slate-500">Application No</dt><dd className="font-mono text-xs">{s.applicationNo || '—'}</dd>
              <dt className="text-slate-500">Fees Receipt</dt><dd className="font-mono text-xs">{s.feesReceiptNo || '—'}</dd>
            </dl>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Addresses</h3>
            <div className="space-y-3 text-sm">
              <div>
                <div className="text-xs text-slate-500 mb-1">Present Address</div>
                <div>{s.address || '—'}</div>
                <div className="text-xs text-slate-500">
                  {[s.city, s.pinCode].filter(Boolean).join(' · ')}
                </div>
              </div>
              <div>
                <div className="text-xs text-slate-500 mb-1">Permanent Address</div>
                <div>{s.permanentAddress || '—'}</div>
                <div className="text-xs text-slate-500">
                  {[s.permanentCity, s.permanentState || s.state, s.permanentPincode].filter(Boolean).join(' · ')}
                </div>
              </div>
            </div>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Parents & Contact</h3>
            <dl className="grid grid-cols-2 gap-y-3 text-sm">
              <dt className="text-slate-500">Student Whatsapp</dt><dd>{s.studentWhatsapp || '—'}</dd>
              <dt className="text-slate-500">Father Name</dt><dd>{s.fatherName || s.parentName || '—'}</dd>
              <dt className="text-slate-500">Father Mobile</dt><dd>{s.fatherMobile || s.parentPhone || '—'}</dd>
              <dt className="text-slate-500">Father Whatsapp</dt><dd>{s.fatherWhatsapp || '—'}</dd>
              <dt className="text-slate-500">Father Email</dt><dd className="truncate">{s.fatherEmail || '—'}</dd>
              <dt className="text-slate-500">Father Aadhar</dt><dd className="font-mono text-xs">{s.fatherAadhar || '—'}</dd>
              <dt className="text-slate-500">Father PAN</dt><dd className="font-mono text-xs">{s.fatherPanCard || '—'}</dd>
              <dt className="text-slate-500">Mother Name</dt><dd>{s.motherName || '—'}</dd>
              <dt className="text-slate-500">Mother Mobile</dt><dd>{s.motherMobile || '—'}</dd>
              <dt className="text-slate-500">Mother Whatsapp</dt><dd>{s.motherWhatsapp || '—'}</dd>
              <dt className="text-slate-500">Mother Email</dt><dd className="truncate">{s.motherEmail || '—'}</dd>
            </dl>
          </div>
          <div className="card p-5 lg:col-span-2">
            <h3 className="font-semibold mb-3">Quick Actions</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              <button className="btn-secondary"><CalendarDays className="w-4 h-4" /> View Timetable</button>
              <button className="btn-secondary"><ClipboardCheck className="w-4 h-4" /> Mark Attendance</button>
              <button className="btn-secondary"><FileText className="w-4 h-4" /> Issue Certificate</button>
              {user?.role !== 'hod' && (
                <button className="btn-secondary"><Wallet className="w-4 h-4" /> Add Fee</button>
              )}
            </div>
          </div>
        </div>
      )}

      {tab === 'Academic' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Exam Type</th>
                  <th>Marks</th>
                  <th>Grade</th>
                  <th>Date</th>
                </tr>
              </thead>
              <tbody>
                {resultsForYear.slice(0, 30).map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium">{r.subject}</td>
                    <td>{r.examType}</td>
                    <td>{r.marksObtained}/{r.maxMarks}</td>
                    <td><span className="badge-blue">{r.grade}</span></td>
                    <td>{r.examDate}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'Fees' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Category</th>
                  <th>Amount</th>
                  <th>Due Date</th>
                  <th>Status</th>
                  <th>Receipt</th>
                </tr>
              </thead>
              <tbody>
                {fees.map((f) => (
                  <tr key={f.id}>
                    <td className="font-medium">{f.category}</td>
                    <td>₹{f.amount.toLocaleString('en-IN')}</td>
                    <td>{f.dueDate}</td>
                    <td><StatusBadge status={f.status} /></td>
                    <td>{f.receiptNo || '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'Attendance' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Subject</th>
                  <th>Status</th>
                  <th>Marked Via</th>
                </tr>
              </thead>
              <tbody>
                {attendanceForYear.slice(0, 40).map((a) => (
                  <tr key={a.id}>
                    <td>{a.date}</td>
                    <td>{a.subject}</td>
                    <td><StatusBadge status={a.status} /></td>
                    <td>{a.markedVia}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {tab === 'Promotion' && showPromotionTab && (
        <PromotionPanel
          student={s}
          allResults={results}
          viewerDept={user?.department}
          viewerRole={user?.role}
        />
      )}

      {tab === 'Documents' && (
        <div className="card p-5">
          <h3 className="font-semibold mb-3">Document Verification</h3>
          <ul className="space-y-2">
            {[
              '10th Marks Card',
              '12th Marks Card',
              'Transfer Certificate',
              'Migration Certificate',
              'Aadhaar',
              'NEET Scorecard',
              'Caste Certificate',
              'Income Certificate',
            ].map((doc, i) => (
              <li
                key={doc}
                className="flex items-center justify-between p-3 rounded-lg bg-slate-50 dark:bg-surface-800 border border-slate-100 dark:border-surface-700"
              >
                <div className="text-sm text-slate-800 dark:text-slate-200">{doc}</div>
                <span className={i % 3 === 0 ? 'badge-amber' : 'badge-green'}>
                  {i % 3 === 0 ? 'Pending' : 'Verified'}
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  )
}

function AllDetailsView({
  s,
  phaseSubjectsDisplay,
}: {
  s: Student
  phaseSubjectsDisplay: ReturnType<typeof phaseSubjectsDisplayParts>
}) {
  const sections: { title: string; icon: any; fields: { label: string; value: any; mono?: boolean }[] }[] = [
    {
      title: 'Student Basics',
      icon: GraduationCap,
      fields: [
        { label: 'Student Name', value: s.name },
        { label: 'Email Address', value: s.email },
        { label: 'Sex', value: s.gender },
        { label: 'Date of Birth', value: s.dob },
        { label: 'BLOOD GROUP', value: s.bloodGroup },
        { label: 'MOTHER TONGUE', value: s.motherTongue },
        { label: 'Religion', value: s.religion },
      ],
    },
    {
      title: 'Course & Allotment',
      icon: BookOpen,
      fields: [
        { label: 'Course Type', value: s.courseType },
        { label: 'Batch', value: s.batch },
        { label: 'Seat Alloted', value: s.seatAlloted },
        ...(phaseSubjectsDisplay
          ? [
              { label: 'Subject / Department', value: phaseSubjectsDisplay.subjectsLine },
              { label: 'Department', value: phaseSubjectsDisplay.posting },
            ]
          : [
              { label: 'Department', value: s.department },
              { label: 'Subject Alloted', value: s.subjectAlloted || '—' },
            ]),
        { label: 'PUC Reg No', value: s.pucRegNo, mono: true },
      ],
    },
    {
      title: 'Identification',
      icon: IdCard,
      fields: [
        { label: 'AADHAR NUMBER', value: s.aadharNumber, mono: true },
        { label: 'Student Pan Card No', value: s.panCardNo, mono: true },
      ],
    },
    {
      title: 'Present Address',
      icon: MapPin,
      fields: [
        { label: 'Present Address', value: s.address },
        { label: 'City', value: s.city },
        { label: 'Pin Code', value: s.pinCode },
      ],
    },
    {
      title: 'Permanent Address',
      icon: Building2,
      fields: [
        { label: 'Permanent Address', value: s.permanentAddress },
        { label: 'City 2', value: s.permanentCity },
        { label: 'State', value: s.state },
        { label: 'Pincode', value: s.permanentPincode },
        { label: 'State 2', value: s.permanentState },
      ],
    },
    {
      title: 'Father',
      icon: Users,
      fields: [
        { label: 'Father Name', value: s.fatherName || s.parentName },
        { label: 'Father Mobile No', value: s.fatherMobile || s.parentPhone },
        { label: 'FATHER AADHAR NO', value: s.fatherAadhar, mono: true },
        { label: 'Father Pan Card No', value: s.fatherPanCard, mono: true },
        { label: 'Father Email id', value: s.fatherEmail },
      ],
    },
    {
      title: 'Mother',
      icon: Users,
      fields: [
        { label: 'Mother Name', value: s.motherName },
        { label: 'Mother Mobile no', value: s.motherMobile },
        { label: 'Mother Email', value: s.motherEmail },
      ],
    },
    {
      title: 'Communication',
      icon: Phone,
      fields: [
        { label: 'Student Mobile no', value: s.phone },
        { label: 'Student Whatsapp No', value: s.studentWhatsapp },
        { label: 'Father Whatsapp No', value: s.fatherWhatsapp },
        { label: 'Mother Whatsapp No', value: s.motherWhatsapp },
      ],
    },
    {
      title: 'JJMMC Records',
      icon: Hash,
      fields: [
        { label: 'JJMMC Application No', value: s.applicationNo, mono: true },
        { label: 'JJMMC Fees Paid Receipt No', value: s.feesReceiptNo, mono: true },
      ],
    },
  ]

  const totalFields = sections.reduce((n, sec) => n + sec.fields.length, 0)
  const filledFields = sections.reduce(
    (n, sec) => n + sec.fields.filter((f) => f.value && String(f.value).trim() !== '').length,
    0
  )

  return (
    <div className="space-y-4">
      <div className="bg-brand-50 border border-brand-100 rounded-xl px-4 py-3 text-xs text-brand-800 flex items-center justify-between flex-wrap gap-2">
        <span>
          Showing all <b>{totalFields}</b> fields ·{' '}
          <b className="text-emerald-700">{filledFields}</b> filled ·{' '}
          <b className="text-amber-700">{totalFields - filledFields}</b> empty
        </span>
        <span className="text-brand-700/70 hidden sm:inline">
          {Math.round((filledFields / totalFields) * 100)}% complete
        </span>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {sections.map((sec) => (
          <div key={sec.title} className="card p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2 text-slate-800">
              <sec.icon className="w-4 h-4 text-brand-700" /> {sec.title}
              <span className="ml-auto text-[10px] uppercase tracking-wide text-slate-400 font-medium">
                {sec.fields.length} fields
              </span>
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {sec.fields.map((f, i) => (
                <div key={i} className="flex flex-col">
                  <dt className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">
                    {f.label}
                  </dt>
                  <dd
                    className={`mt-0.5 ${
                      f.mono ? 'font-mono text-xs break-all' : 'break-words'
                    } ${!f.value ? 'text-slate-300' : 'text-slate-800'}`}
                  >
                    {f.value || '—'}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))}
      </div>
    </div>
  )
}
