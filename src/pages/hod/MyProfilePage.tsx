import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { useData } from '@/data/store'
import {
  Mail,
  Phone,
  GraduationCap,
  Briefcase,
  Award,
  Building2,
  Users,
  UserCog,
  ClipboardList,
  ChartBar,
  CalendarCheck,
  IdCard,
  Banknote,
  TrendingUp,
  BookOpenCheck,
} from 'lucide-react'
import { FieldGrid, InfoCard, ProfileHero, TabBar } from '@/components/ProfileShell'
import { StatusBadge } from '@/components/StatusBadge'
import { phaseLabelForYear } from '@/data/academic'
import type { YearLevel } from '@/types'

const TABS = ['Overview', 'Department', 'Faculty', 'Students', 'KPIs', 'Career'] as const
type Tab = (typeof TABS)[number]

export default function HODMyProfilePage() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const [tab, setTab] = useState<Tab>('Overview')

  const me = useMemo(
    () =>
      data.faculty.find(
        (f) =>
          (f.id === user?.linkedId || f.email.toLowerCase() === user?.email.toLowerCase()) &&
          (f.isHOD || user?.role === 'hod')
      ) ||
      data.faculty.find((f) => f.department === user?.department && f.isHOD) ||
      data.faculty.find((f) => f.department === user?.department),
    [data.faculty, user]
  )

  const dept = me?.department || user?.department || ''

  const deptFaculty = useMemo(
    () => data.faculty.filter((f) => f.department === dept),
    [data.faculty, dept]
  )
  const deptStudents = useMemo(
    () =>
      data.students.filter((s) => (s.subjectAlloted || s.department) === dept || s.department === dept),
    [data.students, dept]
  )
  const deptResults = useMemo(
    () => data.results.filter((r) => deptStudents.some((s) => s.id === r.studentId)),
    [data.results, deptStudents]
  )
  const deptAttendance = useMemo(
    () => data.attendance.filter((a) => deptStudents.some((s) => s.id === a.studentId)),
    [data.attendance, deptStudents]
  )
  if (!me) {
    return (
      <div className="card p-6 text-center text-slate-500">
        HOD profile not found. Please log in as an HOD.
      </div>
    )
  }

  const totalAttendance = deptAttendance.length || 1
  const presentCount = deptAttendance.filter((a) => a.status === 'Present').length
  const attendancePct = Math.round((presentCount / totalAttendance) * 100)
  const passCount = deptResults.filter((r) => r.marksObtained / r.maxMarks >= 0.5).length
  const passPct = deptResults.length ? Math.round((passCount / deptResults.length) * 100) : 0

  return (
    <div>
      <ProfileHero
        name={me.name}
        subtitle={`HOD · ${dept} · ${me.designation}`}
        gradient="from-amber-500 to-rose-600"
        badges={
          <>
            <span className="badge-amber">HOD</span>
            <StatusBadge status={me.status} />
          </>
        }
        metaPills={[
          { icon: Mail, label: me.email },
          { icon: Phone, label: me.phone },
          { icon: GraduationCap, label: me.qualification },
          { icon: Briefcase, label: `${me.experience} yrs` },
          { icon: Building2, label: dept },
        ]}
        stats={[
          { label: 'Faculty', value: deptFaculty.length, tone: 'indigo' },
          { label: 'Students', value: deptStudents.length, tone: 'brand' },
          { label: 'Pass rate', value: `${passPct}%`, tone: 'emerald' },
        ]}
      />

      <TabBar tabs={TABS as unknown as Tab[]} active={tab} onChange={setTab} />

      {tab === 'Overview' && (
        <div className="grid lg:grid-cols-3 gap-4">
          <InfoCard title="Personal" icon={IdCard}>
            <FieldGrid
              items={[
                { label: 'Date of Birth', value: me.dob },
                { label: 'Gender', value: me.gender },
                { label: 'PAN', value: me.pan, mono: true },
                { label: 'Address', value: me.address },
                { label: 'Email', value: me.email },
                { label: 'Phone', value: me.phone },
              ]}
            />
          </InfoCard>
          <InfoCard title="Position" icon={Briefcase}>
            <FieldGrid
              items={[
                { label: 'Department', value: dept },
                { label: 'Designation', value: me.designation },
                { label: 'Employee ID', value: me.empId, mono: true },
                { label: 'Qualification', value: me.qualification },
                { label: 'Joined', value: me.joinDate },
                { label: 'Experience', value: `${me.experience} yrs` },
              ]}
            />
          </InfoCard>
          <InfoCard title="Department Snapshot" icon={ChartBar}>
            <div className="grid grid-cols-2 gap-3">
              <Pill tone="indigo" label="Faculty" value={deptFaculty.length} />
              <Pill tone="brand" label="Students" value={deptStudents.length} />
              <Pill tone="emerald" label="Pass rate" value={`${passPct}%`} />
              <Pill tone={attendancePct >= 75 ? 'emerald' : 'rose'} label="Attendance" value={`${attendancePct}%`} />
              <Pill tone="rose" label="Active Internships" value={data.internships.filter((i) => i.department === dept && i.status === 'In Progress').length} />
            </div>
          </InfoCard>
        </div>
      )}

      {tab === 'Department' && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-4 gap-3">
            <KPI label="Faculty Members" value={deptFaculty.length} tone="indigo" icon={UserCog} />
            <KPI label="Total Students" value={deptStudents.length} tone="brand" icon={Users} />
            <KPI label="Active Postings" value={data.postings.filter((p) => p.department === dept).length} tone="emerald" icon={ClipboardList} />
            <KPI label="Internships" value={data.internships.filter((i) => i.department === dept).length} tone="amber" icon={Briefcase} />
          </div>

          <InfoCard title="Phase-wise breakdown" icon={GraduationCap}>
            <div className="grid sm:grid-cols-3 lg:grid-cols-6 gap-2">
              {data.years.map((y) => {
                const count = deptStudents.filter((s) => s.year === y).length
                return (
                  <div key={y} className="p-3 rounded-lg bg-slate-50 text-center">
                    <div className="text-xs text-slate-500">{phaseLabelForYear(y as YearLevel)}</div>
                    <div className="text-lg font-bold">{count}</div>
                  </div>
                )
              })}
            </div>
          </InfoCard>
        </div>
      )}

      {tab === 'Faculty' && (
        <InfoCard title={`Faculty in ${dept} (${deptFaculty.length})`} icon={UserCog}>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Emp ID</th>
                  <th>Name</th>
                  <th>Designation</th>
                  <th>Qualification</th>
                  <th>Exp.</th>
                  <th>Publications</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {deptFaculty.map((f) => (
                  <tr key={f.id}>
                    <td className="font-mono text-xs">{f.empId}</td>
                    <td className="font-medium">
                      {f.name}
                      {f.isHOD && <span className="badge-amber ml-2 !text-[10px]">HOD</span>}
                    </td>
                    <td>{f.designation}</td>
                    <td>{f.qualification}</td>
                    <td>{f.experience}y</td>
                    <td>{f.publications}</td>
                    <td><StatusBadge status={f.status} /></td>
                    <td>
                      <Link to={`/faculty/${f.id}`} className="text-brand-700 text-xs underline">View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </InfoCard>
      )}

      {tab === 'Students' && (
        <InfoCard title={`Students in ${dept} (${deptStudents.length})`} icon={Users}>
          <div className="overflow-x-auto max-h-[60vh]">
            <table className="table-base">
              <thead className="sticky top-0 bg-white">
                <tr>
                  <th>Roll No</th>
                  <th>Name</th>
                  <th>Phase</th>
                  <th>Mentor</th>
                  <th>Status</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                {deptStudents.slice(0, 100).map((s) => (
                  <tr key={s.id}>
                    <td className="font-mono text-xs">{s.rollNo}</td>
                    <td className="font-medium">{s.name}</td>
                    <td>{phaseLabelForYear(s.year)}</td>
                    <td className="text-xs">{s.mentor || '—'}</td>
                    <td><StatusBadge status={s.status} /></td>
                    <td>
                      <Link to={`/students/${s.id}`} className="text-brand-700 text-xs underline">View</Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {deptStudents.length > 100 && (
            <div className="text-xs text-slate-400 mt-2 text-center">
              Showing first 100 of {deptStudents.length} students.
            </div>
          )}
        </InfoCard>
      )}

      {tab === 'KPIs' && (
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <KPI label="Attendance" value={`${attendancePct}%`} tone={attendancePct >= 75 ? 'emerald' : 'rose'} icon={CalendarCheck} />
          <KPI label="Pass Rate" value={`${passPct}%`} tone="emerald" icon={TrendingUp} />
          <KPI label="Total Publications" value={deptFaculty.reduce((s, f) => s + f.publications, 0)} tone="indigo" icon={Award} />
          <KPI label="Active Assessments" value={data.assessments.filter((a) => a.status === 'Open').length} tone="brand" icon={BookOpenCheck} />
          <KPI label="Faculty (active)" value={deptFaculty.filter((f) => f.status === 'Active').length} tone="emerald" icon={UserCog} />
        </div>
      )}

      {tab === 'Career' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <InfoCard title="Qualification & Experience" icon={GraduationCap}>
            <FieldGrid
              items={[
                { label: 'Highest Qualification', value: me.qualification },
                { label: 'Joining Date', value: me.joinDate },
                { label: 'Experience', value: `${me.experience} years` },
                { label: 'Designation', value: me.designation },
                {
                  label: 'Phases handled',
                  value: me.assignedYears.map((y) => phaseLabelForYear(y as YearLevel)).join(', '),
                },
                { label: 'Mentor For', value: me.mentorFor.join(', ') || '—' },
              ]}
            />
          </InfoCard>
          <InfoCard title="Bank & Tax" icon={Banknote}>
            <FieldGrid
              items={[
                { label: 'Bank Account', value: me.bankAccount, mono: true },
                { label: 'IFSC', value: me.ifsc, mono: true },
                { label: 'PAN', value: me.pan, mono: true },
                { label: 'Monthly Salary', value: `₹${me.salary.toLocaleString('en-IN')}` },
              ]}
            />
          </InfoCard>
          <InfoCard title="Achievements" icon={Award} className="lg:col-span-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['Publications', me.publications],
                ['Seminars', 18],
                ['Conferences', 12],
                ['Workshops', 9],
                ['Paper Presentations', 22],
                ['Research Projects', 5],
                ['FDPs / Refreshers', 7],
                ['Awards', 4],
              ].map(([k, v]) => (
                <div key={k as string} className="p-3 bg-slate-50 rounded-lg border border-slate-100">
                  <div className="text-xs text-slate-500">{k}</div>
                  <div className="text-xl font-bold">{v}</div>
                </div>
              ))}
            </div>
          </InfoCard>
        </div>
      )}
    </div>
  )
}

function KPI({
  label,
  value,
  tone,
  icon: Icon,
}: {
  label: string
  value: string | number
  tone: 'slate' | 'brand' | 'emerald' | 'rose' | 'amber' | 'indigo'
  icon: any
}) {
  const cls = {
    slate: 'bg-slate-50 text-slate-700 border-slate-200',
    brand: 'bg-brand-50 text-brand-700 border-brand-100',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100',
    rose: 'bg-rose-50 text-rose-700 border-rose-100',
    amber: 'bg-amber-50 text-amber-700 border-amber-100',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100',
  }[tone]
  return (
    <div className={`p-4 rounded-xl border ${cls}`}>
      <div className="flex items-center justify-between mb-1">
        <Icon className="w-4 h-4 opacity-80" />
        <span className="text-[10px] uppercase opacity-70">{label}</span>
      </div>
      <div className="text-2xl font-bold leading-none">{value}</div>
    </div>
  )
}

function Pill({
  label,
  value,
  tone = 'slate',
}: {
  label: string
  value: string | number | undefined
  tone?: 'slate' | 'brand' | 'emerald' | 'rose' | 'amber' | 'indigo'
}) {
  const cls = {
    slate: 'bg-slate-50 text-slate-700',
    brand: 'bg-brand-50 text-brand-700',
    emerald: 'bg-emerald-50 text-emerald-700',
    rose: 'bg-rose-50 text-rose-700',
    amber: 'bg-amber-50 text-amber-700',
    indigo: 'bg-indigo-50 text-indigo-700',
  }[tone]
  return (
    <div className={`p-2.5 rounded-lg ${cls}`}>
      <div className="text-[10px] uppercase opacity-80 truncate">{label}</div>
      <div className="text-sm font-bold truncate">{value ?? '—'}</div>
    </div>
  )
}
