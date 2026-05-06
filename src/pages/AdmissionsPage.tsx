import { useMemo, useState } from 'react'
import * as XLSX from 'xlsx'
import { useData, setData } from '@/data/store'
import PageHeader from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import DataTable, { type Column } from '@/components/DataTable'
import { BadgePercent, Plus, CheckCircle2, XCircle, FileCheck2, UploadCloud, Download, ChevronDown, KeyRound, Copy, Eye, EyeOff, RefreshCcw, AlertCircle } from 'lucide-react'
import type { Admission, Student, User, YearLevel } from '@/types'
import Modal from '@/components/Modal'
import StatCard from '@/components/StatCard'
import AdmissionBulkUploadModal from '@/components/AdmissionBulkUploadModal'
import { generatePassword } from '@/data/password'
import { coerceYear } from '@/data/studentImport'
import {
  getAllowedSubjectsForYear,
  getPhaseSubjectPickerOptions,
  MBBS_PROGRESSION_YEARS,
  phaseUsesSubjectAllotmentLock,
} from '@/data/academic'

export default function AdmissionsPage() {
  const admissions = useData((d) => d.admissions)
  const students = useData((d) => d.students)
  const [filter, setFilter] = useState('All')
  const [showAdd, setShowAdd] = useState(false)
  const [showBulk, setShowBulk] = useState(false)
  const [exportMenu, setExportMenu] = useState(false)
  const [addMenu, setAddMenu] = useState(false)

  const stats = useMemo(
    () => ({
      total: admissions.length,
      pending: admissions.filter((a) => a.status === 'Pending' || a.status === 'Under Review').length,
      approved: admissions.filter((a) => a.status === 'Approved').length,
      enrolled: admissions.filter((a) => a.status === 'Enrolled').length,
    }),
    [admissions]
  )

  const filtered = useMemo(
    () => (filter === 'All' ? admissions : admissions.filter((a) => a.status === filter)),
    [admissions, filter]
  )

  function updateStatus(id: string, status: Admission['status']) {
    setData((d) => {
      const a = d.admissions.find((x) => x.id === id)
      if (a) a.status = status
      return d
    })
  }

  function exportData(format: 'csv' | 'xlsx') {
    const rows = filtered.map((a) => {
      const s = students.find((x) => x.applicationNo === a.applicationNo || x.email === a.email)
      return {
        'Application No': a.applicationNo,
        'Applicant': a.name,
        'Email': a.email,
        'Phone': a.phone,
        'Course': a.course,
        'Applied On': a.appliedOn,
        'Status': a.status,
        'Documents Verified': `${a.documentsVerified}/${a.documentsUploaded}`,
        'Payment Status': a.paymentStatus,
        'Case Worker': a.caseWorker || '',
        'Fee Package': a.feePackage || '',
        'Remarks': a.remarks || '',
        'Sex': s?.gender || '',
        'Date of Birth': s?.dob || '',
        'Blood Group': s?.bloodGroup || '',
        'Mother Tongue': s?.motherTongue || '',
        'Religion': s?.religion || '',
        'Batch': s?.batch || '',
        'Seat Alloted': s?.seatAlloted || '',
        'Subject Alloted': s?.subjectAlloted || '',
        'PUC Reg No': s?.pucRegNo || '',
        'Aadhar': s?.aadharNumber || '',
        'PAN': s?.panCardNo || '',
        'Present Address': s?.address || '',
        'City': s?.city || '',
        'Pin Code': s?.pinCode || '',
        'Permanent Address': s?.permanentAddress || '',
        'Permanent City': s?.permanentCity || '',
        'State': s?.state || '',
        'Permanent Pincode': s?.permanentPincode || '',
        'Permanent State': s?.permanentState || '',
        'Father Name': s?.fatherName || '',
        'Father Mobile': s?.fatherMobile || '',
        'Father Aadhar': s?.fatherAadhar || '',
        'Father PAN': s?.fatherPanCard || '',
        'Father Email': s?.fatherEmail || '',
        'Mother Name': s?.motherName || '',
        'Mother Mobile': s?.motherMobile || '',
        'Mother Email': s?.motherEmail || '',
        'Student Whatsapp': s?.studentWhatsapp || '',
        'Father Whatsapp': s?.fatherWhatsapp || '',
        'Mother Whatsapp': s?.motherWhatsapp || '',
        'JJMMC Fees Receipt No': s?.feesReceiptNo || '',
      }
    })

    if (rows.length === 0) {
      alert('No admissions to export with current filter.')
      return
    }

    const headers = Object.keys(rows[0])
    const stamp = new Date().toISOString().slice(0, 10)

    if (format === 'csv') {
      const csv = [
        headers.join(','),
        ...rows.map((r) =>
          headers
            .map((h) => `"${String((r as any)[h] ?? '').replace(/"/g, '""')}"`)
            .join(',')
        ),
      ].join('\n')
      saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), `jjmmc-admissions-${stamp}.csv`)
    } else {
      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.json_to_sheet(rows)
      ws['!cols'] = headers.map((h) => ({ wch: Math.min(28, Math.max(h.length + 2, 14)) }))
      XLSX.utils.book_append_sheet(wb, ws, 'Admissions')
      const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
      saveBlob(
        new Blob([out], { type: 'application/octet-stream' }),
        `jjmmc-admissions-${stamp}.xlsx`
      )
    }
    setExportMenu(false)
  }

  function saveBlob(blob: Blob, filename: string) {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    a.remove()
    URL.revokeObjectURL(url)
  }

  const columns: Column<Admission>[] = [
    { key: 'applicationNo', header: 'App No', sortable: true },
    { key: 'name', header: 'Applicant', sortable: true },
    { key: 'course', header: 'Course', sortable: true },
    { key: 'appliedOn', header: 'Applied', sortable: true },
    {
      key: 'documents',
      header: 'Documents',
      render: (a) => (
        <div className="flex items-center gap-2">
          <div className="w-24 bg-slate-200 h-1.5 rounded-full overflow-hidden">
            <div className="bg-brand-600 h-full" style={{ width: `${(a.documentsVerified / a.documentsUploaded) * 100}%` }} />
          </div>
          <span className="text-xs">{a.documentsVerified}/{a.documentsUploaded}</span>
        </div>
      ),
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (a) => <StatusBadge status={a.paymentStatus} />,
    },
    {
      key: 'status',
      header: 'Status',
      render: (a) => <StatusBadge status={a.status} />,
    },
    {
      key: 'action',
      header: 'Actions',
      render: (a) => (
        <div className="flex gap-1">
          <button
            onClick={() => updateStatus(a.id, 'Approved')}
            className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded"
            title="Approve"
          >
            <CheckCircle2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => updateStatus(a.id, 'Enrolled')}
            className="p-1.5 text-brand-700 hover:bg-brand-50 rounded"
            title="Enroll"
          >
            <FileCheck2 className="w-4 h-4" />
          </button>
          <button
            onClick={() => updateStatus(a.id, 'Rejected')}
            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded"
            title="Reject"
          >
            <XCircle className="w-4 h-4" />
          </button>
        </div>
      ),
    },
  ]

  return (
    <div>
      <PageHeader
        title="Admissions"
        subtitle="Online applications, document verification, fee packages & enrollment"
        icon={BadgePercent}
        actions={
          <>
            <div className="relative">
              <button className="btn-secondary" onClick={() => setExportMenu((o) => !o)}>
                <Download className="w-4 h-4" /> Export
                <ChevronDown className="w-3 h-3 ml-0.5 opacity-70" />
              </button>
              {exportMenu && (
                <div
                  className="absolute right-0 mt-1 w-48 bg-white border border-slate-200 rounded-xl shadow-card py-1 z-20"
                  onMouseLeave={() => setExportMenu(false)}
                >
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => exportData('xlsx')}
                  >
                    <Download className="w-4 h-4" /> Excel (.xlsx)
                  </button>
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => exportData('csv')}
                  >
                    <Download className="w-4 h-4" /> CSV (.csv)
                  </button>
                  <div className="border-t border-slate-100 my-1" />
                  <div className="px-3 py-1 text-[10px] text-slate-400 uppercase tracking-wide">
                    Exports current filter
                  </div>
                </div>
              )}
            </div>
            <button className="btn-secondary" onClick={() => setShowBulk(true)}>
              <UploadCloud className="w-4 h-4" /> Bulk Upload
            </button>
            <div className="relative">
              <div className="flex">
                <button className="btn-primary !rounded-r-none" onClick={() => setShowAdd(true)}>
                  <Plus className="w-4 h-4" /> New Application
                </button>
                <button
                  type="button"
                  className="btn-primary !rounded-l-none border-l border-brand-900/30 !px-2"
                  onClick={() => setAddMenu((o) => !o)}
                  aria-label="More options"
                >
                  <ChevronDown className="w-4 h-4" />
                </button>
              </div>
              {addMenu && (
                <div
                  className="absolute right-0 mt-1 w-56 bg-white border border-slate-200 rounded-xl shadow-card py-1 z-20"
                  onMouseLeave={() => setAddMenu(false)}
                >
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => { setAddMenu(false); setShowAdd(true) }}
                  >
                    <Plus className="w-4 h-4" /> New Single Application
                  </button>
                  <button
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                    onClick={() => { setAddMenu(false); setShowBulk(true) }}
                  >
                    <UploadCloud className="w-4 h-4" /> Bulk Upload (CSV/Excel)
                  </button>
                </div>
              )}
            </div>
          </>
        }
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total Applications" value={stats.total} icon={BadgePercent} tone="brand" />
        <StatCard label="In Review" value={stats.pending} icon={BadgePercent} tone="amber" />
        <StatCard label="Approved" value={stats.approved} icon={BadgePercent} tone="indigo" />
        <StatCard label="Enrolled" value={stats.enrolled} icon={BadgePercent} tone="emerald" />
      </div>

      <div className="card p-4 mb-4 flex items-center gap-2 flex-wrap">
        {['All', 'Pending', 'Under Review', 'Approved', 'Enrolled', 'Rejected'].map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`px-3 py-1.5 rounded-lg text-sm border ${
              filter === s ? 'bg-brand-700 text-white border-brand-700' : 'bg-white border-slate-200 text-slate-600 hover:border-slate-300'
            }`}
          >
            {s}
          </button>
        ))}
      </div>

      <DataTable columns={columns} rows={filtered} pageSize={10} />

      <NewApplicationModal open={showAdd} onClose={() => setShowAdd(false)} />
      <AdmissionBulkUploadModal open={showBulk} onClose={() => setShowBulk(false)} />
    </div>
  )
}

type Section = 'basic' | 'contact' | 'address' | 'parent' | 'admin'

const initialForm = () => ({
  name: '',
  email: '',
  phone: '',
  gender: 'Male' as Student['gender'],
  courseType: 'MBBS',
  batch: '2025-26',
  year: '1st Year' as YearLevel,
  seatAlloted: '',
  subjectAlloted: getAllowedSubjectsForYear('1st Year')[0] || 'Anatomy',
  dob: '',
  bloodGroup: '',
  pucRegNo: '',
  motherTongue: '',
  religion: '',
  address: '',
  city: '',
  pinCode: '',
  aadharNumber: '',
  panCardNo: '',
  permanentAddress: '',
  permanentCity: '',
  state: '',
  permanentPincode: '',
  permanentState: '',
  fatherName: '',
  fatherMobile: '',
  fatherAadhar: '',
  fatherPanCard: '',
  fatherEmail: '',
  motherName: '',
  motherMobile: '',
  motherEmail: '',
  studentWhatsapp: '',
  fatherWhatsapp: '',
  motherWhatsapp: '',
  applicationNo: '',
  feesReceiptNo: '',
  autoApprove: true,
  createUserAccount: true,
})

function NewApplicationModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const depts = useData((d) => d.departments)
  const [section, setSection] = useState<Section>('basic')
  const [form, setForm] = useState(initialForm())
  const [submitted, setSubmitted] = useState<{
    applicationNo: string
    rollNo?: string
    name: string
    email: string
    password?: string
  } | null>(null)
  const [revealed, setRevealed] = useState(false)

  function upd<K extends keyof typeof form>(k: K, v: (typeof form)[K]) {
    setForm({ ...form, [k]: v })
  }

  function reset() {
    setForm(initialForm())
    setSubmitted(null)
    setRevealed(false)
    setSection('basic')
  }

  function submit() {
    if (!form.name.trim() || !form.email.trim()) {
      alert('Student Name and Email Address are required')
      setSection('basic')
      return
    }

    const password = form.createUserAccount ? generatePassword() : undefined
    let result: { applicationNo: string; rollNo?: string; name: string; email: string; password?: string } | null = null

    setData((d) => {
      const admN = d.admissions.length + 1
      const stuN = d.students.length + 1
      const year = form.batch ? coerceYear(form.batch, form.courseType) : form.year
      const studentId = `STU${String(stuN).padStart(4, '0')}`
      const rollNo = `MBBS${year.charAt(0)}${String(stuN).padStart(3, '0')}`
      const applicationNo =
        form.applicationNo.trim() || `APP${new Date().getFullYear()}${String(1000 + admN)}`

      const admission: Admission = {
        id: `ADM${String(admN).padStart(4, '0')}`,
        applicationNo,
        name: form.name.trim(),
        email: form.email.trim(),
        phone: form.phone,
        course: 'MBBS',
        appliedOn: new Date().toISOString().slice(0, 10),
        status: form.autoApprove ? 'Approved' : 'Pending',
        documentsUploaded: 8,
        documentsVerified: form.autoApprove ? 8 : 0,
        paymentStatus: form.feesReceiptNo ? 'Paid' : 'Pending',
        remarks: 'Submitted via New Application form',
      }
      d.admissions.unshift(admission)

      if (form.autoApprove) {
        const phaseSubjects = getAllowedSubjectsForYear(year)
        const dept =
          form.subjectAlloted && phaseSubjects.includes(form.subjectAlloted)
            ? form.subjectAlloted
            : phaseSubjects[0] || 'Anatomy'
        const student: Student = {
          id: studentId,
          rollNo,
          name: form.name.trim(),
          email: form.email.trim(),
          phone: form.phone,
          year,
          department: dept,
          admissionDate: new Date().toISOString().slice(0, 10),
          dob: form.dob || '2005-01-01',
          gender: form.gender,
          bloodGroup: form.bloodGroup || '',
          address: form.address || '',
          parentName: form.fatherName || '',
          parentPhone: form.fatherMobile || '',
          status: 'Active',
          feesDue: 0,
          feesPaid: 0,
          documentsVerified: true,
          courseType: 'MBBS',
          batch: form.batch,
          seatAlloted: form.seatAlloted,
          subjectAlloted: dept,
          pucRegNo: form.pucRegNo,
          motherTongue: form.motherTongue,
          religion: form.religion,
          city: form.city,
          pinCode: form.pinCode,
          aadharNumber: form.aadharNumber,
          panCardNo: form.panCardNo,
          permanentAddress: form.permanentAddress,
          permanentCity: form.permanentCity,
          state: form.state,
          permanentPincode: form.permanentPincode,
          permanentState: form.permanentState,
          fatherName: form.fatherName,
          fatherMobile: form.fatherMobile,
          fatherAadhar: form.fatherAadhar,
          fatherPanCard: form.fatherPanCard,
          fatherEmail: form.fatherEmail,
          motherName: form.motherName,
          motherMobile: form.motherMobile,
          motherEmail: form.motherEmail,
          studentWhatsapp: form.studentWhatsapp,
          fatherWhatsapp: form.fatherWhatsapp,
          motherWhatsapp: form.motherWhatsapp,
          applicationNo,
          feesReceiptNo: form.feesReceiptNo,
        }
        d.students.unshift(student)
      }

      if (form.createUserAccount && password) {
        const user: User = {
          id: `U-${studentId}`,
          name: form.name.trim(),
          email: form.email.trim(),
          role: 'student',
          phone: form.phone,
          linkedId: studentId,
          password,
          passwordIssued: new Date().toISOString().slice(0, 10),
          mustChangePassword: true,
        }
        d.users.push(user)
      }

      result = {
        applicationNo,
        rollNo: form.autoApprove ? rollNo : undefined,
        name: form.name.trim(),
        email: form.email.trim(),
        password,
      }
      return d
    })

    setSubmitted(result)
  }

  function copyCreds() {
    if (!submitted?.password) return
    navigator.clipboard
      .writeText(`${submitted.email},${submitted.password}`)
      .then(() => alert('Credentials copied to clipboard'))
  }

  const sections: { id: Section; label: string; count?: number }[] = [
    { id: 'basic', label: 'Student Basics' },
    { id: 'contact', label: 'Contact & ID' },
    { id: 'address', label: 'Address' },
    { id: 'parent', label: 'Parents' },
    { id: 'admin', label: 'Admission' },
  ]

  return (
    <Modal
      open={open}
      onClose={() => {
        reset()
        onClose()
      }}
      title={submitted ? 'Application Created' : 'New Admission Application'}
      size="xl"
      footer={
        submitted ? (
          <>
            {submitted.password && (
              <button className="btn-secondary" onClick={copyCreds}>
                <Copy className="w-4 h-4" /> Copy
              </button>
            )}
            <button className="btn-secondary" onClick={reset}>
              <RefreshCcw className="w-4 h-4" /> Add Another
            </button>
            <button className="btn-primary" onClick={() => { reset(); onClose() }}>
              Done
            </button>
          </>
        ) : (
          <>
            <button className="btn-secondary" onClick={onClose}>Cancel</button>
            <button className="btn-primary" onClick={submit}>
              <Plus className="w-4 h-4" /> Create Application
            </button>
          </>
        )
      }
    >
      {submitted ? (
        <SuccessView submitted={submitted} revealed={revealed} setRevealed={setRevealed} />
      ) : (
        <>
          <div className="flex gap-1 bg-slate-100 rounded-xl p-1 mb-4 w-fit flex-wrap">
            {sections.map((s) => (
              <button
                key={s.id}
                onClick={() => setSection(s.id)}
                className={`px-3 py-1.5 text-sm rounded-lg transition ${
                  section === s.id
                    ? 'bg-white shadow-soft text-slate-800 font-semibold'
                    : 'text-slate-600 hover:text-slate-800'
                }`}
              >
                {s.label}
              </button>
            ))}
          </div>

          {section === 'basic' && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="label">Student Name *</label>
                <input className="input" value={form.name} onChange={(e) => upd('name', e.target.value)} placeholder="Full name as per Aadhar" />
              </div>
              <div>
                <label className="label">Email Address *</label>
                <input className="input" type="email" value={form.email} onChange={(e) => upd('email', e.target.value)} />
              </div>
              <div>
                <label className="label">Sex</label>
                <select className="input" value={form.gender} onChange={(e) => upd('gender', e.target.value as any)}>
                  <option>Male</option>
                  <option>Female</option>
                  <option>Other</option>
                </select>
              </div>
              <div>
                <label className="label">Course</label>
                <input className="input bg-slate-50" readOnly value="MBBS" title="UG admissions are MBBS only" />
              </div>
              <div>
                <label className="label">Batch</label>
                <input className="input" value={form.batch} onChange={(e) => upd('batch', e.target.value)} placeholder="2025-26" />
              </div>
              <div>
                <label className="label">Entry phase (year)</label>
                <select
                  className="input"
                  value={form.year}
                  onChange={(e) => {
                    const y = e.target.value as YearLevel
                    const opts = getPhaseSubjectPickerOptions(y, depts)
                    setForm({
                      ...form,
                      year: y,
                      subjectAlloted: opts.includes(form.subjectAlloted) ? form.subjectAlloted : opts[0] || '',
                    })
                  }}
                >
                  {MBBS_PROGRESSION_YEARS.filter((y) => y !== 'Internship').map((y) => (
                    <option key={y} value={y}>
                      {y}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label">Seat Alloted</label>
                <input className="input" value={form.seatAlloted} onChange={(e) => upd('seatAlloted', e.target.value)} />
              </div>
              <div>
                <label className="label">
                  {phaseUsesSubjectAllotmentLock(form.year)
                    ? 'Home department (Phase I — Anatomy / Physiology / Biochemistry)'
                    : 'Subject / Department (phase)'}
                </label>
                <select
                  className="input"
                  value={form.subjectAlloted}
                  onChange={(e) => upd('subjectAlloted', e.target.value)}
                >
                  {getPhaseSubjectPickerOptions(form.year, depts).map((sub) => (
                    <option key={sub} value={sub}>
                      {sub}
                    </option>
                  ))}
                </select>
                {phaseUsesSubjectAllotmentLock(form.year) && (
                  <p className="text-[11px] text-slate-500 mt-1">
                    For 1st Year, <strong>Anatomy</strong>, <strong>Physiology</strong>, and <strong>Biochemistry</strong>{' '}
                    are all <strong>mandatory</strong> curriculum subjects—not optional electives. This field selects the
                    student&apos;s administrative home among those three.
                  </p>
                )}
              </div>
              <div>
                <label className="label">Date of Birth</label>
                <input className="input" type="date" value={form.dob} onChange={(e) => upd('dob', e.target.value)} />
              </div>
              <div>
                <label className="label">Blood Group</label>
                <input className="input" value={form.bloodGroup} onChange={(e) => upd('bloodGroup', e.target.value)} placeholder="O+ / A- / B+" />
              </div>
              <div>
                <label className="label">PUC Reg No</label>
                <input className="input" value={form.pucRegNo} onChange={(e) => upd('pucRegNo', e.target.value)} />
              </div>
              <div>
                <label className="label">Mother Tongue</label>
                <input className="input" value={form.motherTongue} onChange={(e) => upd('motherTongue', e.target.value)} />
              </div>
              <div>
                <label className="label">Religion</label>
                <input className="input" value={form.religion} onChange={(e) => upd('religion', e.target.value)} />
              </div>
            </div>
          )}

          {section === 'contact' && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="label">Student Mobile No</label>
                <input className="input" value={form.phone} onChange={(e) => upd('phone', e.target.value)} />
              </div>
              <div>
                <label className="label">Student Whatsapp No</label>
                <input className="input" value={form.studentWhatsapp} onChange={(e) => upd('studentWhatsapp', e.target.value)} />
              </div>
              <div>
                <label className="label">Aadhar Number</label>
                <input className="input" value={form.aadharNumber} onChange={(e) => upd('aadharNumber', e.target.value)} />
              </div>
              <div>
                <label className="label">Student PAN Card No</label>
                <input className="input" value={form.panCardNo} onChange={(e) => upd('panCardNo', e.target.value)} />
              </div>
            </div>
          )}

          {section === 'address' && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2">
                <label className="label">Present Address</label>
                <textarea className="input" rows={2} value={form.address} onChange={(e) => upd('address', e.target.value)} />
              </div>
              <div>
                <label className="label">City</label>
                <input className="input" value={form.city} onChange={(e) => upd('city', e.target.value)} />
              </div>
              <div>
                <label className="label">Pin Code</label>
                <input className="input" value={form.pinCode} onChange={(e) => upd('pinCode', e.target.value)} />
              </div>
              <div className="sm:col-span-2">
                <label className="label">Permanent Address</label>
                <textarea className="input" rows={2} value={form.permanentAddress} onChange={(e) => upd('permanentAddress', e.target.value)} />
              </div>
              <div>
                <label className="label">City (Permanent)</label>
                <input className="input" value={form.permanentCity} onChange={(e) => upd('permanentCity', e.target.value)} />
              </div>
              <div>
                <label className="label">State</label>
                <input className="input" value={form.state} onChange={(e) => upd('state', e.target.value)} />
              </div>
              <div>
                <label className="label">Pincode (Permanent)</label>
                <input className="input" value={form.permanentPincode} onChange={(e) => upd('permanentPincode', e.target.value)} />
              </div>
              <div>
                <label className="label">State (Permanent)</label>
                <input className="input" value={form.permanentState} onChange={(e) => upd('permanentState', e.target.value)} />
              </div>
            </div>
          )}

          {section === 'parent' && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div className="sm:col-span-2 text-xs font-semibold uppercase text-slate-500 tracking-wide">Father</div>
              <div>
                <label className="label">Father Name</label>
                <input className="input" value={form.fatherName} onChange={(e) => upd('fatherName', e.target.value)} />
              </div>
              <div>
                <label className="label">Father Mobile No</label>
                <input className="input" value={form.fatherMobile} onChange={(e) => upd('fatherMobile', e.target.value)} />
              </div>
              <div>
                <label className="label">Father Whatsapp No</label>
                <input className="input" value={form.fatherWhatsapp} onChange={(e) => upd('fatherWhatsapp', e.target.value)} />
              </div>
              <div>
                <label className="label">Father Email Id</label>
                <input className="input" type="email" value={form.fatherEmail} onChange={(e) => upd('fatherEmail', e.target.value)} />
              </div>
              <div>
                <label className="label">Father Aadhar No</label>
                <input className="input" value={form.fatherAadhar} onChange={(e) => upd('fatherAadhar', e.target.value)} />
              </div>
              <div>
                <label className="label">Father PAN Card No</label>
                <input className="input" value={form.fatherPanCard} onChange={(e) => upd('fatherPanCard', e.target.value)} />
              </div>

              <div className="sm:col-span-2 text-xs font-semibold uppercase text-slate-500 tracking-wide mt-3">Mother</div>
              <div>
                <label className="label">Mother Name</label>
                <input className="input" value={form.motherName} onChange={(e) => upd('motherName', e.target.value)} />
              </div>
              <div>
                <label className="label">Mother Mobile No</label>
                <input className="input" value={form.motherMobile} onChange={(e) => upd('motherMobile', e.target.value)} />
              </div>
              <div>
                <label className="label">Mother Whatsapp No</label>
                <input className="input" value={form.motherWhatsapp} onChange={(e) => upd('motherWhatsapp', e.target.value)} />
              </div>
              <div>
                <label className="label">Mother Email</label>
                <input className="input" type="email" value={form.motherEmail} onChange={(e) => upd('motherEmail', e.target.value)} />
              </div>
            </div>
          )}

          {section === 'admin' && (
            <div className="grid sm:grid-cols-2 gap-3">
              <div>
                <label className="label">JJMMC Application No</label>
                <input className="input" value={form.applicationNo} onChange={(e) => upd('applicationNo', e.target.value)} placeholder="Auto-generated if blank" />
              </div>
              <div>
                <label className="label">JJMMC Fees Paid Receipt No</label>
                <input className="input" value={form.feesReceiptNo} onChange={(e) => upd('feesReceiptNo', e.target.value)} />
              </div>
              <div className="sm:col-span-2 grid gap-2 mt-2">
                <label className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={form.autoApprove}
                    onChange={(e) => upd('autoApprove', e.target.checked)}
                    className="w-4 h-4 accent-brand-700"
                  />
                  <div>
                    <div className="text-sm font-medium">Auto-approve & enroll</div>
                    <div className="text-xs text-slate-500">
                      Mark admission as Approved and immediately add the student to the directory.
                    </div>
                  </div>
                </label>
                <label className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100">
                  <input
                    type="checkbox"
                    checked={form.createUserAccount}
                    onChange={(e) => upd('createUserAccount', e.target.checked)}
                    className="w-4 h-4 accent-brand-700"
                  />
                  <div>
                    <div className="text-sm font-medium flex items-center gap-1">
                      <KeyRound className="w-3.5 h-3.5" /> Auto-generate password
                    </div>
                    <div className="text-xs text-slate-500">
                      Create a student login account and generate a strong random password.
                    </div>
                  </div>
                </label>
              </div>
            </div>
          )}
        </>
      )}
    </Modal>
  )
}

function SuccessView({
  submitted,
  revealed,
  setRevealed,
}: {
  submitted: { applicationNo: string; rollNo?: string; name: string; email: string; password?: string }
  revealed: boolean
  setRevealed: (v: boolean) => void
}) {
  return (
    <div>
      <div className="text-center pt-2 pb-4">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mt-3">{submitted.name} created</h3>
        <p className="text-sm text-slate-500 mt-1">
          Application No: <b className="text-slate-800 font-mono">{submitted.applicationNo}</b>
          {submitted.rollNo && (
            <>
              {' '}· Roll No: <b className="text-slate-800 font-mono">{submitted.rollNo}</b>
            </>
          )}
        </p>
      </div>

      {submitted.password ? (
        <>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-3 text-xs text-amber-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              This password is shown <b>only once</b>. Copy it now and share it with the student through a secure channel.
            </div>
          </div>
          <div className="card overflow-hidden">
            <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-slate-100">
              <div className="p-4">
                <div className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">Email</div>
                <div className="text-sm font-mono mt-0.5">{submitted.email}</div>
              </div>
              <div className="p-4 flex items-center justify-between gap-2">
                <div className="flex-1 min-w-0">
                  <div className="text-[11px] uppercase tracking-wide text-slate-500 font-medium">Generated Password</div>
                  <div className={`text-base font-mono mt-0.5 ${revealed ? 'text-rose-700 font-bold' : 'text-slate-400 tracking-widest'}`}>
                    {revealed ? submitted.password : '••••••••'}
                  </div>
                </div>
                <button
                  className="btn-ghost !p-2"
                  onClick={() => setRevealed(!revealed)}
                  aria-label={revealed ? 'Hide password' : 'Reveal password'}
                >
                  {revealed ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>
          </div>
        </>
      ) : (
        <div className="text-center text-sm text-slate-500">
          No login account was created. You can enable "Auto-generate password" while creating to issue credentials.
        </div>
      )}
    </div>
  )
}
