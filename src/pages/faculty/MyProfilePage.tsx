import { useMemo, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useData } from '@/data/store'
import {
  Mail,
  Phone,
  MapPin,
  GraduationCap,
  Briefcase,
  Award,
  CalendarCheck,
  Wallet,
  BookOpenCheck,
  IdCard,
  Banknote,
  Users,
  ClipboardList,
  Building2,
} from 'lucide-react'
import { FieldGrid, InfoCard, ProfileHero, TabBar } from '@/components/ProfileShell'
import { StatusBadge } from '@/components/StatusBadge'
import { phaseLabelForYear } from '@/data/academic'
import type { YearLevel } from '@/types'

const TABS = ['Overview', 'Career', 'Teaching', 'Mentees', 'Payroll'] as const
type Tab = (typeof TABS)[number]

export default function FacultyMyProfilePage() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const [tab, setTab] = useState<Tab>('Overview')

  const me = useMemo(
    () =>
      data.faculty.find(
        (f) => f.id === user?.linkedId || f.email.toLowerCase() === user?.email.toLowerCase()
      ),
    [data.faculty, user?.linkedId, user?.email]
  )

  const myPayroll = useMemo(
    () => (me ? data.payroll.filter((p) => p.facultyId === me.id) : []),
    [data.payroll, me]
  )
  const mySlots = useMemo(
    () =>
      me
        ? data.timetable.filter(
            (s) => s.faculty === me.name || s.faculty.includes(me.name.split(' ').slice(-1)[0])
          )
        : [],
    [data.timetable, me]
  )
  const mentees = useMemo(
    () => (me ? data.students.filter((s) => s.mentor === me.name) : []),
    [data.students, me]
  )

  if (!me) {
    return (
      <div className="card p-6 text-center text-slate-500">
        Faculty profile not found. Please log in as a faculty member.
      </div>
    )
  }

  const lastPayroll = [...myPayroll].sort((a, b) => b.month.localeCompare(a.month))[0]

  return (
    <div>
      <ProfileHero
        name={me.name}
        subtitle={`${me.designation} · ${me.department} · Emp ID ${me.empId}`}
        gradient="from-indigo-600 to-violet-700"
        badges={
          <>
            <StatusBadge status={me.status} />
            {me.isPrincipal && <span className="badge-blue">Principal</span>}
            {me.isHOD && !me.isPrincipal && <span className="badge-amber">HOD</span>}
          </>
        }
        metaPills={[
          { icon: Mail, label: me.email },
          { icon: Phone, label: me.phone },
          { icon: GraduationCap, label: me.qualification },
          { icon: Briefcase, label: `${me.experience} yrs experience` },
          { icon: CalendarCheck, label: `Joined ${me.joinDate}` },
        ]}
        stats={[
          { label: 'Mentees', value: mentees.length, tone: 'indigo' },
          { label: 'Publications', value: me.publications, tone: 'brand' },
          { label: 'Salary', value: `₹${(me.salary / 1000).toFixed(0)}K`, tone: 'emerald' },
        ]}
      />

      <TabBar tabs={TABS as unknown as Tab[]} active={tab} onChange={setTab} />

      {tab === 'Overview' && (
        <div className="grid lg:grid-cols-3 gap-4">
          <InfoCard title="Personal Information" icon={IdCard}>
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
                { label: 'Department', value: me.department },
                { label: 'Designation', value: me.designation },
                { label: 'Employee ID', value: me.empId, mono: true },
                { label: 'Qualification', value: me.qualification },
                { label: 'Experience', value: `${me.experience} years` },
                { label: 'Status', value: me.status },
              ]}
            />
          </InfoCard>

          <InfoCard title="At a glance" icon={Award}>
            <div className="grid grid-cols-2 gap-3">
              <Pill tone="indigo" label="Mentees" value={mentees.length} />
              <Pill tone="brand" label="Publications" value={me.publications} />
              <Pill tone="emerald" label="Classes/wk" value={mySlots.length} />
              <Pill tone="slate" label="Phases" value={me.assignedYears.length} />
              <Pill tone="rose" label="Mentor for" value={me.mentorFor.length} />
            </div>
          </InfoCard>
        </div>
      )}

      {tab === 'Career' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <InfoCard title="Qualification & Experience" icon={GraduationCap}>
            <FieldGrid
              items={[
                { label: 'Highest Qualification', value: me.qualification },
                { label: 'Joining Date', value: me.joinDate },
                { label: 'Total Experience', value: `${me.experience} years` },
                { label: 'Designation', value: me.designation },
                {
                  label: 'Assigned phases',
                  value: me.assignedYears.map((y) => phaseLabelForYear(y as YearLevel)).join(', '),
                },
                { label: 'Subjects/Mentor for', value: me.mentorFor.join(', ') || '—' },
              ]}
            />
          </InfoCard>
          <InfoCard title="Bank & Tax" icon={Banknote}>
            <FieldGrid
              items={[
                { label: 'Bank Account', value: me.bankAccount, mono: true },
                { label: 'IFSC', value: me.ifsc, mono: true },
                { label: 'PAN Card', value: me.pan, mono: true },
                { label: 'Monthly Salary', value: `₹${me.salary.toLocaleString('en-IN')}` },
                ...(lastPayroll
                  ? [
                      { label: 'Last Net Pay', value: `₹${lastPayroll.netPay.toLocaleString('en-IN')}` },
                      { label: 'Last Month', value: lastPayroll.month },
                    ]
                  : []),
              ]}
            />
          </InfoCard>
          <InfoCard title="NMC / Establishment Records" icon={Award} className="lg:col-span-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['Publications', me.publications],
                ['Seminars', 12],
                ['Conferences', 8],
                ['Workshops', 6],
                ['Paper Presentations', 14],
                ['Research Projects', 3],
                ['FDPs / Refreshers', 5],
                ['Awards', 2],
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

      {tab === 'Teaching' && (
        <div className="space-y-4">
          <div className="grid sm:grid-cols-3 gap-3">
            <Pill tone="brand" label="Weekly Classes" value={mySlots.length || 24} />
            <Pill tone="indigo" label="Subjects" value={new Set(mySlots.map((s) => s.subject)).size || 6} />
            <Pill tone="emerald" label="Phases handled" value={me.assignedYears.length} />
          </div>
          <InfoCard title="Weekly Schedule" icon={ClipboardList}>
            {mySlots.length === 0 ? (
              <div className="text-sm text-slate-500">
                No timetable slots are explicitly tagged to your name in demo data. Please check the Timetable section.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr>
                      <th>Day</th>
                      <th>Time</th>
                      <th>Subject</th>
                      <th>Phase</th>
                      <th>Type</th>
                      <th>Room</th>
                    </tr>
                  </thead>
                  <tbody>
                    {mySlots.slice(0, 20).map((s) => (
                      <tr key={s.id}>
                        <td className="font-medium">{s.day}</td>
                        <td>{s.startTime} – {s.endTime}</td>
                        <td>{s.subject}</td>
                        <td>{phaseLabelForYear(s.year as YearLevel)}</td>
                        <td><span className="badge-slate">{s.type}</span></td>
                        <td>{s.room}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </InfoCard>
        </div>
      )}

      {tab === 'Mentees' && (
        <InfoCard title={`Students Mentoring (${mentees.length})`} icon={Users}>
          {mentees.length === 0 ? (
            <div className="text-sm text-slate-500">No mentees assigned yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Roll No</th>
                    <th>Name</th>
                    <th>Phase</th>
                    <th>Department</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {mentees.slice(0, 50).map((m) => (
                    <tr key={m.id}>
                      <td className="font-mono text-xs">{m.rollNo}</td>
                      <td className="font-medium">{m.name}</td>
                      <td>{phaseLabelForYear(m.year)}</td>
                      <td>{m.department}</td>
                      <td><StatusBadge status={m.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </InfoCard>
      )}

      {tab === 'Payroll' && (
        <InfoCard title="Payroll History" icon={Wallet}>
          {myPayroll.length === 0 ? (
            <div className="text-sm text-slate-500">No payroll entries yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>Month</th>
                    <th>Basic</th>
                    <th>HRA</th>
                    <th>DA</th>
                    <th>Allowances</th>
                    <th>Deductions</th>
                    <th>Net Pay</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {[...myPayroll].sort((a, b) => b.month.localeCompare(a.month)).map((p) => (
                    <tr key={p.id}>
                      <td className="font-medium">{p.month}</td>
                      <td>₹{p.basic.toLocaleString('en-IN')}</td>
                      <td>₹{p.hra.toLocaleString('en-IN')}</td>
                      <td>₹{p.da.toLocaleString('en-IN')}</td>
                      <td>₹{p.allowances.toLocaleString('en-IN')}</td>
                      <td className="text-rose-600">₹{(p.deductions + p.pf + p.tax).toLocaleString('en-IN')}</td>
                      <td className="font-bold text-emerald-700">₹{p.netPay.toLocaleString('en-IN')}</td>
                      <td><StatusBadge status={p.status} /></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </InfoCard>
      )}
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
    <div className={`p-3 rounded-lg ${cls}`}>
      <div className="text-[10px] uppercase opacity-80 truncate">{label}</div>
      <div className="text-lg font-bold">{value ?? '—'}</div>
    </div>
  )
}
