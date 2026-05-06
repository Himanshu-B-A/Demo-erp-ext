import { useMemo, useState } from 'react'
import { useAuth } from '@/auth/AuthContext'
import { useData } from '@/data/store'
import {
  GraduationCap,
  Mail,
  Phone,
  MapPin,
  IdCard,
  HeartPulse,
  Users,
  CalendarDays,
  Wallet,
  ClipboardCheck,
  FileText,
  Award,
  CheckCircle2,
  Building2,
  BookOpen,
  Hash,
  CalendarCheck,
} from 'lucide-react'
import { FieldGrid, InfoCard, ProfileHero, TabBar } from '@/components/ProfileShell'
import { StatusBadge } from '@/components/StatusBadge'
import type { Student } from '@/types'
import { isSubjectAllowedForYear, phaseLabelForYear } from '@/data/academic'

const TABS = ['All Details', 'Overview', 'Academic', 'Family', 'Address', 'Identification', 'Documents'] as const
type Tab = (typeof TABS)[number]

export default function MyProfilePage() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const me = data.students.find((s) => s.id === user?.linkedId)
  const [tab, setTab] = useState<Tab>('All Details')

  const fees = useMemo(() => data.fees.filter((f) => f.studentId === me?.id), [data.fees, me?.id])
  const attendance = useMemo(() => {
    if (!me?.id) return []
    return data.attendance.filter(
      (a) => a.studentId === me.id && isSubjectAllowedForYear(a.subject, me.year)
    )
  }, [data.attendance, me?.id, me?.year])
  const exams = useMemo(() => {
    if (!me?.id) return []
    return data.results.filter(
      (e) => e.studentId === me.id && isSubjectAllowedForYear(e.subject, me.year)
    )
  }, [data.results, me?.id, me?.year])
  const certs = useMemo(() => data.certificates.filter((c) => c.studentId === me?.id), [data.certificates, me?.id])

  if (!me) {
    return (
      <div className="card p-6 text-center text-slate-500 dark:text-slate-400">
        Student profile not found. Please log in as a student.
      </div>
    )
  }

  const presentDays = attendance.filter((a) => a.status === 'Present').length
  const totalDays = attendance.length || 1
  const attendancePct = Math.round((presentDays / totalDays) * 100)
  const totalFees = fees.reduce((s, f) => s + f.amount, 0)

  return (
    <div>
      <ProfileHero
        name={me.name}
        subtitle={`${me.rollNo} · ${phaseLabelForYear(me.year)} · ${me.subjectAlloted || me.department}`}
        gradient="from-brand-600 to-indigo-700"
        badges={
          <>
            <StatusBadge status={me.status} />
            {me.documentsVerified && (
              <span className="inline-flex items-center gap-1 text-xs px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-300/10 dark:text-emerald-200">
                <CheckCircle2 className="w-3 h-3" /> Verified
              </span>
            )}
          </>
        }
        metaPills={[
          { icon: Mail, label: me.email },
          { icon: Phone, label: me.phone || '—' },
          { icon: HeartPulse, label: `Blood: ${me.bloodGroup || '—'}` },
          ...(me.batch ? [{ icon: CalendarDays, label: `Batch ${me.batch}` }] : []),
        ]}
        stats={[
          { label: 'Attendance', value: `${attendancePct}%`, tone: attendancePct >= 75 ? 'emerald' : 'rose' },
          { label: 'Fees Due', value: `₹${(me.feesDue / 1000).toFixed(0)}K`, tone: me.feesDue > 0 ? 'amber' : 'emerald' },
        ]}
      />

      <TabBar tabs={TABS as unknown as Tab[]} active={tab} onChange={setTab} />

      {tab === 'All Details' && <AllDetailsView me={me} />}

      {tab === 'Overview' && (
        <div className="grid lg:grid-cols-3 gap-4">
          <InfoCard title="Personal Information" icon={GraduationCap}>
            <FieldGrid
              items={[
                { label: 'Date of Birth', value: me.dob },
                { label: 'Gender', value: me.gender },
                { label: 'Blood Group', value: me.bloodGroup },
                { label: 'Mother Tongue', value: me.motherTongue },
                { label: 'Religion', value: me.religion },
                { label: 'Admission Date', value: me.admissionDate },
              ]}
            />
          </InfoCard>

          <InfoCard title="Contact" icon={Phone}>
            <FieldGrid
              items={[
                { label: 'Email', value: me.email },
                { label: 'Mobile', value: me.phone },
                { label: 'WhatsApp', value: me.studentWhatsapp },
                { label: 'Mentor', value: me.mentor },
              ]}
            />
          </InfoCard>

          <InfoCard title="Quick Snapshot" icon={Award}>
            <div className="grid grid-cols-2 gap-3">
              <Pill label="Exams Taken" value={exams.length} />
              <Pill label="Certificates" value={certs.length} />
              <Pill label="Fee Records" value={fees.length} />
              <Pill label="Total Billed" value={`₹${(totalFees / 1000).toFixed(0)}K`} />
            </div>
          </InfoCard>
        </div>
      )}

      {tab === 'Academic' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <InfoCard title="Course Details" icon={BookOpen}>
            <FieldGrid
              items={[
                { label: 'Course Type', value: me.courseType },
                { label: 'Batch', value: me.batch },
                { label: 'Phase', value: phaseLabelForYear(me.year) },
                { label: 'Department', value: me.department },
                { label: 'Subject Alloted', value: me.subjectAlloted },
                { label: 'Seat Alloted', value: me.seatAlloted },
                { label: 'PUC Reg No', value: me.pucRegNo, mono: true },
                { label: 'Application No', value: me.applicationNo, mono: true },
              ]}
            />
          </InfoCard>
          <InfoCard title="Performance" icon={ClipboardCheck}>
            <div className="grid grid-cols-2 gap-3 mb-3">
              <Pill tone={attendancePct >= 75 ? 'emerald' : 'rose'} label="Attendance" value={`${attendancePct}%`} />
              <Pill tone="indigo" label="Mentor" value={me.mentor || '—'} />
              <Pill tone="slate" label="Status" value={me.status} />
            </div>
            <div className="text-xs text-slate-500 dark:text-slate-400">
              Detailed exam results, attendance and assessments are available in their respective sections from the sidebar.
            </div>
          </InfoCard>
        </div>
      )}

      {tab === 'Family' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <InfoCard title="Father" icon={Users}>
            <FieldGrid
              items={[
                { label: 'Name', value: me.fatherName || me.parentName },
                { label: 'Mobile', value: me.fatherMobile || me.parentPhone },
                { label: 'WhatsApp', value: me.fatherWhatsapp },
                { label: 'Email', value: me.fatherEmail },
                { label: 'Aadhar', value: me.fatherAadhar, mono: true },
                { label: 'PAN', value: me.fatherPanCard, mono: true },
              ]}
            />
          </InfoCard>
          <InfoCard title="Mother" icon={Users}>
            <FieldGrid
              items={[
                { label: 'Name', value: me.motherName },
                { label: 'Mobile', value: me.motherMobile },
                { label: 'WhatsApp', value: me.motherWhatsapp },
                { label: 'Email', value: me.motherEmail },
              ]}
            />
          </InfoCard>
        </div>
      )}

      {tab === 'Address' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <InfoCard title="Present Address" icon={MapPin}>
            <div className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{me.address || '—'}</div>
            <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 grid grid-cols-3 gap-2">
              <Pill label="City" value={me.city} />
              <Pill label="Pin Code" value={me.pinCode} />
              <Pill label="State" value={me.state} />
            </div>
          </InfoCard>
          <InfoCard title="Permanent Address" icon={Building2}>
            <div className="text-sm text-slate-700 dark:text-slate-200 leading-relaxed">{me.permanentAddress || me.address || '—'}</div>
            <div className="mt-3 text-xs text-slate-500 dark:text-slate-400 grid grid-cols-3 gap-2">
              <Pill label="City" value={me.permanentCity} />
              <Pill label="Pin Code" value={me.permanentPincode} />
              <Pill label="State" value={me.permanentState || me.state} />
            </div>
          </InfoCard>
        </div>
      )}

      {tab === 'Identification' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <InfoCard title="Government IDs" icon={IdCard}>
            <FieldGrid
              items={[
                { label: 'Aadhar Number', value: me.aadharNumber, mono: true },
                { label: 'PAN Card', value: me.panCardNo, mono: true },
                { label: 'PUC Reg No', value: me.pucRegNo, mono: true },
              ]}
            />
          </InfoCard>
          <InfoCard title="JJMMC Records" icon={Hash}>
            <FieldGrid
              items={[
                { label: 'Application No', value: me.applicationNo, mono: true },
                { label: 'Fees Receipt No', value: me.feesReceiptNo, mono: true },
                { label: 'Roll No', value: me.rollNo, mono: true },
                { label: 'Student ID', value: me.id, mono: true },
              ]}
            />
          </InfoCard>
        </div>
      )}

      {tab === 'Documents' && (
        <InfoCard title="Document Verification" icon={FileText}>
          <div className="grid sm:grid-cols-2 gap-3">
            {[
              ['10th Marks Card', true],
              ['12th / PUC Marks Card', true],
              ['Transfer Certificate', me.documentsVerified],
              ['Migration Certificate', me.documentsVerified],
              ['Aadhar Card', !!me.aadharNumber],
              ['PAN Card', !!me.panCardNo],
              ['Passport Photos', true],
              ['Caste Certificate', false],
            ].map(([label, ok]) => (
              <div
                key={label as string}
                className={`flex items-center justify-between p-3 rounded-lg border ${
                  ok
                    ? 'border-emerald-100 bg-emerald-50 dark:border-emerald-300/25 dark:bg-emerald-300/10'
                    : 'border-amber-100 bg-amber-50 dark:border-amber-300/25 dark:bg-amber-300/10'
                }`}
              >
                <span className="text-sm font-medium text-slate-800 dark:text-slate-100">{label}</span>
                <span
                  className={`text-xs font-semibold ${
                    ok ? 'text-emerald-700 dark:text-emerald-200' : 'text-amber-700 dark:text-amber-200'
                  }`}
                >
                  {ok ? 'Verified' : 'Pending'}
                </span>
              </div>
            ))}
          </div>
          {certs.length > 0 && (
            <div className="mt-5">
              <div className="text-xs font-semibold uppercase text-slate-500 dark:text-slate-400 mb-2">My Certificates</div>
              <ul className="divide-y divide-slate-100 dark:divide-surface-800 border border-slate-100 dark:border-surface-800 rounded-lg">
                {certs.map((c) => (
                  <li key={c.id} className="flex items-center justify-between px-3 py-2 text-sm">
                    <div>
                      <div className="font-medium dark:text-slate-100">{c.type}</div>
                      <div className="text-xs text-slate-500 dark:text-slate-400">
                        {c.certificateNo} · {c.issuedDate}
                      </div>
                    </div>
                    <StatusBadge status={c.status} />
                  </li>
                ))}
              </ul>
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
    slate: 'bg-slate-50 text-slate-700 dark:bg-surface-800 dark:text-slate-200',
    brand: 'bg-brand-50 text-brand-700 dark:bg-brand-300/10 dark:text-brand-200',
    emerald: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-300/10 dark:text-emerald-200',
    rose: 'bg-rose-50 text-rose-700 dark:bg-rose-300/10 dark:text-rose-200',
    amber: 'bg-amber-50 text-amber-700 dark:bg-amber-300/10 dark:text-amber-200',
    indigo: 'bg-indigo-50 text-indigo-700 dark:bg-indigo-300/10 dark:text-indigo-200',
  }[tone]
  return (
    <div className={`p-2.5 rounded-lg ${cls}`}>
      <div className="text-[10px] uppercase opacity-80 truncate">{label}</div>
      <div className="text-sm font-bold truncate">{value || '—'}</div>
    </div>
  )
}

function AllDetailsView({ me }: { me: Student }) {
  const sections: { title: string; icon: any; fields: { label: string; value: any; mono?: boolean }[] }[] = [
    {
      title: 'Student Basics',
      icon: GraduationCap,
      fields: [
        { label: 'Student Name', value: me.name },
        { label: 'Email Address', value: me.email },
        { label: 'Sex', value: me.gender },
        { label: 'Date of Birth', value: me.dob },
        { label: 'BLOOD GROUP', value: me.bloodGroup },
        { label: 'MOTHER TONGUE', value: me.motherTongue },
        { label: 'Religion', value: me.religion },
      ],
    },
    {
      title: 'Course & Allotment',
      icon: BookOpen,
      fields: [
        { label: 'Course Type', value: me.courseType },
        { label: 'Batch', value: me.batch },
        { label: 'Seat Alloted', value: me.seatAlloted },
        { label: 'Subject Alloted', value: me.subjectAlloted || me.department },
        { label: 'PUC Reg No', value: me.pucRegNo, mono: true },
      ],
    },
    {
      title: 'Identification',
      icon: IdCard,
      fields: [
        { label: 'AADHAR NUMBER', value: me.aadharNumber, mono: true },
        { label: 'Student Pan Card No', value: me.panCardNo, mono: true },
      ],
    },
    {
      title: 'Present Address',
      icon: MapPin,
      fields: [
        { label: 'Present Address', value: me.address },
        { label: 'City', value: me.city },
        { label: 'Pin Code', value: me.pinCode },
      ],
    },
    {
      title: 'Permanent Address',
      icon: Building2,
      fields: [
        { label: 'Permanent Address', value: me.permanentAddress },
        { label: 'City 2', value: me.permanentCity },
        { label: 'State', value: me.state },
        { label: 'Pincode', value: me.permanentPincode },
        { label: 'State 2', value: me.permanentState },
      ],
    },
    {
      title: 'Father',
      icon: Users,
      fields: [
        { label: 'Father Name', value: me.fatherName || me.parentName },
        { label: 'Father Mobile No', value: me.fatherMobile || me.parentPhone },
        { label: 'FATHER AADHAR NO', value: me.fatherAadhar, mono: true },
        { label: 'Father Pan Card No', value: me.fatherPanCard, mono: true },
        { label: 'Father Email id', value: me.fatherEmail },
      ],
    },
    {
      title: 'Mother',
      icon: Users,
      fields: [
        { label: 'Mother Name', value: me.motherName },
        { label: 'Mother Mobile no', value: me.motherMobile },
        { label: 'Mother Email', value: me.motherEmail },
      ],
    },
    {
      title: 'Communication',
      icon: Phone,
      fields: [
        { label: 'Student Mobile no', value: me.phone },
        { label: 'Student Whatsapp No', value: me.studentWhatsapp },
        { label: 'Father Whatsapp No', value: me.fatherWhatsapp },
        { label: 'Mother Whatsapp No', value: me.motherWhatsapp },
      ],
    },
    {
      title: 'JJMMC Records',
      icon: Hash,
      fields: [
        { label: 'JJMMC Application No', value: me.applicationNo, mono: true },
        { label: 'JJMMC Fees Paid Receipt No', value: me.feesReceiptNo, mono: true },
      ],
    },
  ]

  return (
    <div className="space-y-4">
      <div className="bg-brand-50 border border-brand-100 dark:bg-brand-300/10 dark:border-brand-300/25 rounded-xl px-4 py-3 text-xs text-brand-800 dark:text-brand-200 flex items-center justify-between">
        <span>
          Showing all <b>{sections.reduce((n, s) => n + s.fields.length, 0)}</b> fields captured for this student.
        </span>
        <span className="text-brand-700/70 dark:text-brand-200/80 hidden sm:inline">Empty values display as —</span>
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        {sections.map((sec) => (
          <div key={sec.title} className="card p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2 text-slate-800 dark:text-slate-100">
              <sec.icon className="w-4 h-4 text-brand-700 dark:text-brand-200" /> {sec.title}
              <span className="ml-auto text-[10px] uppercase tracking-wide text-slate-400 dark:text-slate-500 font-medium">
                {sec.fields.length} fields
              </span>
            </h3>
            <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-3 text-sm">
              {sec.fields.map((f, i) => (
                <div key={i} className="flex flex-col">
                  <dt className="text-[11px] uppercase tracking-wide text-slate-500 dark:text-slate-400 font-medium">
                    {f.label}
                  </dt>
                  <dd
                    className={`mt-0.5 ${
                      f.mono ? 'font-mono text-xs break-all' : 'break-words'
                    } ${!f.value ? 'text-slate-300 dark:text-slate-600' : 'text-slate-800 dark:text-slate-100'}`}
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
