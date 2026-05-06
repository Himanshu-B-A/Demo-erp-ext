import { useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import * as XLSX from 'xlsx'
import { useData, setData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { StatusBadge } from '@/components/StatusBadge'
import DataTable, { type Column } from '@/components/DataTable'
import Modal from '@/components/Modal'
import FacultyBulkUploadModal from '@/components/FacultyBulkUploadModal'
import { generatePassword } from '@/data/password'
import type { Faculty, User } from '@/types'
import { isClinicalDepartment, isInvalidHodAssistantProfessorCombo } from '@/data/academic'
import {
  UserCog,
  Plus,
  Download,
  UploadCloud,
  KeyRound,
  CheckCircle2,
  Eye,
  EyeOff,
  Copy,
  FileSpreadsheet,
  ChevronDown,
  Filter,
} from 'lucide-react'

const DEPT_OPTIONS = [
  'Anatomy', 'Physiology', 'Biochemistry', 'Pathology', 'Microbiology', 'Pharmacology',
  'Community Medicine', 'Forensic Medicine', 'ENT', 'Ophthalmology', 'General Medicine',
  'General Surgery', 'Orthopaedics', 'Paediatrics', 'OBGY', 'DVL', 'Psychiatry',
  'Radiology', 'Anaesthesiology',
]

const DESIGNATION_OPTIONS = [
  'Professor & HOD', 'Principal', 'Professor', 'Associate Professor', 'Assistant Professor',
  'Senior Resident', 'Junior Resident', 'Tutor', 'Lecturer',
]

export default function FacultyPage() {
  const { user } = useAuth()
  const allFaculty = useData((d) => d.faculty)
  const users = useData((d) => d.users)
  const allDepts = useData((d) => d.departments)
  const nav = useNavigate()

  // HODs are pinned to their own department; the dept filter becomes read-only.
  const isHODScoped = user?.role === 'hod' && !!user.department
  const scopedFaculty = useMemo(
    () => (isHODScoped ? allFaculty.filter((f) => f.department === user!.department) : allFaculty),
    [allFaculty, isHODScoped, user]
  )
  const depts = isHODScoped ? [user!.department!] : allDepts

  const [dept, setDept] = useState<string>(() => (isHODScoped ? user!.department! : 'All'))
  const [showAdd, setShowAdd] = useState(false)
  const [showBulk, setShowBulk] = useState(false)
  const [exportOpen, setExportOpen] = useState(false)

  const passwordsByEmpId = useMemo(() => {
    const m: Record<string, string | undefined> = {}
    users.forEach((u) => {
      if (u.linkedId && u.password) m[u.linkedId] = u.password
    })
    return m
  }, [users])

  const filtered = useMemo(
    () => scopedFaculty.filter((f) => dept === 'All' || f.department === dept),
    [scopedFaculty, dept]
  )

  const columns: Column<Faculty>[] = [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      render: (f) => (
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gradient-to-br from-indigo-500 to-indigo-700 text-white flex items-center justify-center font-semibold text-sm">
            {f.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
          </div>
          <div>
            <div className="font-medium flex items-center gap-2">
              {f.name}
              {f.isPrincipal && <span className="badge-blue">Principal</span>}
              {f.isHOD && !f.isPrincipal && <span className="badge-amber">HOD</span>}
            </div>
            <div className="text-xs text-slate-500">{f.empId}</div>
          </div>
        </div>
      ),
    },
    { key: 'department', header: 'Department', sortable: true },
    { key: 'designation', header: 'Designation', sortable: true },
    { key: 'qualification', header: 'Qualification' },
    { key: 'experience', header: 'Exp (yrs)', sortable: true },
    { key: 'publications', header: 'Publications', sortable: true },
    {
      key: 'status',
      header: 'Status',
      render: (f) => <StatusBadge status={f.status} />,
    },
  ]

  function exportFaculty(format: 'csv' | 'xlsx', withPasswords: boolean) {
    const headers = [
      'Employee ID', 'Name', 'Department', 'Designation', 'Qualification',
      'Experience (yrs)', 'Mobile', 'Email', 'Gender', 'DOB', 'Join Date',
      'Address', 'PAN', 'Bank A/C', 'IFSC', 'Salary', 'Status',
      'Is HOD', 'Is Principal',
      ...(withPasswords ? ['Password', 'Login URL'] : []),
    ]
    const loginUrl = `${window.location.origin}/login`
    const rows = filtered.map((f) => {
      const base = [
        f.empId, f.name, f.department, f.designation, f.qualification,
        String(f.experience), f.phone, f.email, f.gender, f.dob, f.joinDate,
        f.address, f.pan, f.bankAccount, f.ifsc, String(f.salary), f.status,
        f.isHOD ? 'Yes' : '', f.isPrincipal ? 'Yes' : '',
      ]
      if (withPasswords) {
        base.push(passwordsByEmpId[f.empId] || '—', loginUrl)
      }
      return base
    })
    if (format === 'csv') {
      const csv = [
        headers.join(','),
        ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
      ].join('\n')
      saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'jjmmc-faculty.csv')
    } else {
      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
      ws['!cols'] = headers.map(() => ({ wch: 18 }))
      XLSX.utils.book_append_sheet(wb, ws, 'Faculty')
      const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
      saveBlob(new Blob([out], { type: 'application/octet-stream' }), 'jjmmc-faculty.xlsx')
    }
    setExportOpen(false)
  }

  return (
    <div>
      <PageHeader
        title="Faculty"
        subtitle={
          isHODScoped
            ? `${user!.department} department faculty directory`
            : 'Complete faculty directory with qualifications and workload'
        }
        icon={UserCog}
        actions={
          <>
            <div className="relative">
              <button className="btn-secondary" onClick={() => setExportOpen((v) => !v)}>
                <Download className="w-4 h-4" /> Export
                <ChevronDown className="w-3.5 h-3.5 opacity-70" />
              </button>
              {exportOpen && (
                <>
                  <div className="fixed inset-0 z-40" onClick={() => setExportOpen(false)} />
                  <div className="absolute right-0 mt-1 z-50 w-64 rounded-lg border border-slate-200 bg-white shadow-lg p-1.5">
                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-wide text-slate-400 font-semibold">
                      Without passwords
                    </div>
                    <button
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-slate-100 text-sm flex items-center gap-2"
                      onClick={() => exportFaculty('xlsx', false)}
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-700" /> Excel (.xlsx)
                    </button>
                    <button
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-slate-100 text-sm flex items-center gap-2"
                      onClick={() => exportFaculty('csv', false)}
                    >
                      <Download className="w-4 h-4 text-slate-600" /> CSV
                    </button>
                    <div className="h-px bg-slate-100 my-1" />
                    <div className="px-3 py-1.5 text-[10px] uppercase tracking-wide text-amber-600 font-semibold">
                      With passwords (sensitive)
                    </div>
                    <button
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-amber-50 text-sm flex items-center gap-2"
                      onClick={() => exportFaculty('xlsx', true)}
                    >
                      <KeyRound className="w-4 h-4 text-amber-700" /> Excel + Credentials
                    </button>
                    <button
                      className="w-full text-left px-3 py-2 rounded-md hover:bg-amber-50 text-sm flex items-center gap-2"
                      onClick={() => exportFaculty('csv', true)}
                    >
                      <KeyRound className="w-4 h-4 text-amber-700" /> CSV + Credentials
                    </button>
                  </div>
                </>
              )}
            </div>

            {!isHODScoped && (
              <>
                <button className="btn-secondary" onClick={() => setShowBulk(true)}>
                  <UploadCloud className="w-4 h-4" /> Bulk Upload
                </button>
                <button className="btn-primary" onClick={() => setShowAdd(true)}>
                  <Plus className="w-4 h-4" /> Add Faculty
                </button>
              </>
            )}
          </>
        }
      />

      <div className="card p-4 mb-4 flex items-center gap-3 flex-wrap">
        <div className="flex items-center gap-2 text-slate-600 text-sm">
          <Filter className="w-4 h-4 shrink-0" />
          <span className="font-medium text-slate-700">Department</span>
        </div>
        <select
          className="input !w-auto min-w-[12rem]"
          value={dept}
          onChange={(e) => setDept(e.target.value)}
          disabled={isHODScoped}
          aria-label="Filter faculty by department"
        >
          {!isHODScoped && <option value="All">All departments</option>}
          {depts.map((d) => (
            <option key={d} value={d}>
              {d}
            </option>
          ))}
        </select>
        {isHODScoped && (
          <span className="text-[11px] inline-flex items-center gap-1 text-slate-500 bg-slate-50 border border-slate-200 px-2 py-1 rounded">
            Locked to {user!.department}
          </span>
        )}
        <div className="text-sm text-slate-500 ml-auto">
          Showing <b className="text-slate-800">{filtered.length}</b> of{' '}
          <b className="text-slate-800">{scopedFaculty.length}</b> faculty members
        </div>
      </div>

      <DataTable
        columns={columns}
        rows={filtered}
        pageSize={12}
        onRowClick={(f) => nav(`/faculty/${f.id}`)}
      />

      <AddFacultyModal open={showAdd} onClose={() => setShowAdd(false)} />
      <FacultyBulkUploadModal open={showBulk} onClose={() => setShowBulk(false)} />
    </div>
  )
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

type AddTab = 'basic' | 'academic' | 'payroll' | 'access'

interface CreatedFaculty {
  empId: string
  name: string
  email: string
  department: string
  designation: string
  password: string
}

function AddFacultyModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [tab, setTab] = useState<AddTab>('basic')
  const [created, setCreated] = useState<CreatedFaculty | null>(null)
  const submittedRef = useRef(false)

  // Basic tab
  const [name, setName] = useState('')
  const [designation, setDesignation] = useState('Assistant Professor')
  const [department, setDepartment] = useState('Anatomy')
  const [phone, setPhone] = useState('')
  const [email, setEmail] = useState('')
  const [gender, setGender] = useState<'Male' | 'Female' | 'Other'>('Male')
  const [dob, setDob] = useState('')
  const [address, setAddress] = useState('')

  // Academic tab
  const [qualification, setQualification] = useState('MD')
  const [experience, setExperience] = useState('0')
  const [joinDate, setJoinDate] = useState(new Date().toISOString().slice(0, 10))
  const [publications, setPublications] = useState('0')
  const [empId, setEmpId] = useState('')

  // Payroll tab
  const [salary, setSalary] = useState('0')
  const [pan, setPan] = useState('')
  const [bankAccount, setBankAccount] = useState('')
  const [ifsc, setIfsc] = useState('')

  // Access tab
  const [autoPassword, setAutoPassword] = useState(true)
  const [customPassword, setCustomPassword] = useState('')
  const [createAccount, setCreateAccount] = useState(true)
  const [mustChange, setMustChange] = useState(true)
  const [internshipPermit, setInternshipPermit] = useState(false)

  function resetAll() {
    setTab('basic')
    setCreated(null)
    submittedRef.current = false
    setName('')
    setDesignation('Assistant Professor')
    setDepartment('Anatomy')
    setPhone('')
    setEmail('')
    setGender('Male')
    setDob('')
    setAddress('')
    setQualification('MD')
    setExperience('0')
    setJoinDate(new Date().toISOString().slice(0, 10))
    setPublications('0')
    setEmpId('')
    setSalary('0')
    setPan('')
    setBankAccount('')
    setIfsc('')
    setAutoPassword(true)
    setCustomPassword('')
    setCreateAccount(true)
    setMustChange(true)
    setInternshipPermit(false)
  }

  function handleClose() {
    resetAll()
    onClose()
  }

  function submit() {
    if (submittedRef.current) return
    if (!name.trim()) {
      alert('Faculty name is required')
      setTab('basic')
      return
    }
    const desigLower = designation.toLowerCase()
    const isHOD = /\bhod\b/.test(desigLower) || desigLower.includes('head of')
    const isPrincipal = desigLower.includes('principal') || desigLower.includes('director')

    if (isInvalidHodAssistantProfessorCombo(isHOD, designation)) {
      alert('HOD cannot hold Assistant Professor designation. Choose Professor & HOD or similar.')
      submittedRef.current = false
      setTab('basic')
      return
    }

    const password = autoPassword ? generatePassword() : customPassword || generatePassword()
    let result: CreatedFaculty | null = null
    submittedRef.current = true

    setData((d) => {
      const nextNum = d.faculty.length + 1
      const finalEmpId = empId.trim() || `FAC${String(nextNum).padStart(4, '0')}`
      const finalEmail =
        email.trim() ||
        `${name.toLowerCase().replace(/[^a-z]+/g, '')}@jjmmc.edu`

      const fac: Faculty = {
        id: finalEmpId,
        empId: finalEmpId,
        name: name.trim(),
        email: finalEmail,
        phone: phone.trim(),
        department,
        designation,
        qualification,
        experience: parseInt(experience, 10) || 0,
        joinDate,
        dob: dob || '1980-01-01',
        gender,
        address,
        bankAccount,
        ifsc,
        pan,
        salary: parseInt(salary, 10) || 0,
        status: 'Active',
        assignedYears: [],
        mentorFor: [],
        publications: parseInt(publications, 10) || 0,
        isHOD,
        isPrincipal,
        permittedForInternship:
          internshipPermit && isClinicalDepartment(department) && !isHOD && !isPrincipal,
      }
      d.faculty.unshift(fac)

      if (createAccount) {
        const role: User['role'] = isPrincipal ? 'principal' : isHOD ? 'hod' : 'faculty'
        const user: User = {
          id: `U-${finalEmpId}`,
          name: fac.name,
          email: fac.email,
          role,
          phone: fac.phone,
          linkedId: finalEmpId,
          password,
          passwordIssued: new Date().toISOString().slice(0, 10),
          mustChangePassword: mustChange,
        }
        d.users.push(user)
      }

      result = {
        empId: finalEmpId,
        name: fac.name,
        email: fac.email,
        department: fac.department,
        designation: fac.designation,
        password,
      }
      return d
    })

    if (result) setCreated(result)
  }

  if (created) {
    return (
      <Modal
        open={open}
        onClose={handleClose}
        title="Faculty Added"
        size="md"
        footer={
          <>
            <button className="btn-secondary" onClick={resetAll}>Add Another</button>
            <button className="btn-primary" onClick={handleClose}>Done</button>
          </>
        }
      >
        <SuccessView created={created} createdUser={createAccount} />
      </Modal>
    )
  }

  const tabs: { id: AddTab; label: string }[] = [
    { id: 'basic', label: 'Basic' },
    { id: 'academic', label: 'Academic' },
    { id: 'payroll', label: 'Payroll' },
    { id: 'access', label: 'Access' },
  ]

  return (
    <Modal
      open={open}
      onClose={handleClose}
      title="Add Faculty"
      size="xl"
      footer={
        <>
          <button className="btn-secondary" onClick={handleClose}>Cancel</button>
          <button className="btn-primary" onClick={submit}>
            <KeyRound className="w-4 h-4" /> Create Faculty {createAccount ? '+ Login' : ''}
          </button>
        </>
      }
    >
      <div className="flex items-center gap-1 mb-4 border-b border-slate-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-sm font-medium border-b-2 -mb-px transition ${
              tab === t.id
                ? 'text-brand-700 border-brand-700'
                : 'text-slate-500 border-transparent hover:text-slate-700'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === 'basic' && (
        <div className="grid md:grid-cols-2 gap-3">
          <Field label="Full Name *" value={name} onChange={setName} placeholder="Dr. Varadendra Kulkarni" />
          <Select label="Designation *" value={designation} onChange={setDesignation} options={DESIGNATION_OPTIONS} />
          <Select label="Department *" value={department} onChange={setDepartment} options={DEPT_OPTIONS} />
          <Field label="Mobile Number" value={phone} onChange={setPhone} placeholder="9731501466" />
          <Field label="Email ID" value={email} onChange={setEmail} placeholder="vardendrak@gmail.com" type="email" />
          <Select
            label="Gender"
            value={gender}
            onChange={(v) => setGender(v as any)}
            options={['Male', 'Female', 'Other']}
          />
          <Field label="Date of Birth" value={dob} onChange={setDob} type="date" />
          <Field label="Address" value={address} onChange={setAddress} placeholder="Residence address" />
        </div>
      )}

      {tab === 'academic' && (
        <div className="grid md:grid-cols-2 gap-3">
          <Field label="Employee ID" value={empId} onChange={setEmpId} placeholder="Auto-generated if blank" />
          <Field label="Qualification" value={qualification} onChange={setQualification} placeholder="MD Pathology" />
          <Field label="Experience (years)" value={experience} onChange={setExperience} type="number" />
          <Field label="Date of Joining" value={joinDate} onChange={setJoinDate} type="date" />
          <Field label="Publications" value={publications} onChange={setPublications} type="number" />
        </div>
      )}

      {tab === 'payroll' && (
        <div className="grid md:grid-cols-2 gap-3">
          <Field label="Monthly Salary" value={salary} onChange={setSalary} type="number" placeholder="95000" />
          <Field label="PAN Card No" value={pan} onChange={setPan} placeholder="ABCDE1234F" />
          <Field label="Bank Account No" value={bankAccount} onChange={setBankAccount} />
          <Field label="IFSC Code" value={ifsc} onChange={setIfsc} placeholder="SBIN0001234" />
        </div>
      )}

      {tab === 'access' && (
        <div className="space-y-3">
          {isClinicalDepartment(department) && (
            <label className="flex items-start gap-3 p-3 rounded-lg bg-emerald-50/80 border border-emerald-200 cursor-pointer hover:bg-emerald-50">
              <input
                type="checkbox"
                checked={internshipPermit}
                onChange={(e) => setInternshipPermit(e.target.checked)}
                className="w-4 h-4 accent-emerald-700 mt-1"
              />
              <div>
                <div className="text-sm font-medium">Allow Internship module access</div>
                <div className="text-xs text-slate-600">
                  Only clinical faculty who supervise CRMI should have this enabled.
                </div>
              </div>
            </label>
          )}
          <label className="flex items-start gap-3 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100">
            <input
              type="checkbox"
              checked={createAccount}
              onChange={(e) => setCreateAccount(e.target.checked)}
              className="w-4 h-4 accent-brand-700 mt-1"
            />
            <div>
              <div className="text-sm font-medium flex items-center gap-1">
                <KeyRound className="w-3.5 h-3.5" /> Create login account
              </div>
              <div className="text-xs text-slate-500">
                The role (Principal / HOD / Faculty) is inferred from designation.
              </div>
            </div>
          </label>

          <div className={`rounded-lg border p-3 ${createAccount ? 'bg-white border-slate-200' : 'bg-slate-50 border-slate-200 opacity-60'}`}>
            <div className="flex items-center gap-4 mb-3">
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  checked={autoPassword}
                  onChange={() => setAutoPassword(true)}
                  disabled={!createAccount}
                  className="accent-brand-700"
                />
                Auto-generate strong password
              </label>
              <label className="flex items-center gap-2 text-sm">
                <input
                  type="radio"
                  checked={!autoPassword}
                  onChange={() => setAutoPassword(false)}
                  disabled={!createAccount}
                  className="accent-brand-700"
                />
                Set custom password
              </label>
            </div>
            {!autoPassword && (
              <Field
                label="Custom Password"
                value={customPassword}
                onChange={setCustomPassword}
                placeholder="Optional — leave blank to auto-generate"
              />
            )}
            <label className="flex items-center gap-2 mt-3 text-sm">
              <input
                type="checkbox"
                checked={mustChange}
                onChange={(e) => setMustChange(e.target.checked)}
                disabled={!createAccount}
                className="w-4 h-4 accent-brand-700"
              />
              Require password change on first login
            </label>
          </div>

          <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
            <KeyRound className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              After creating, the generated password is displayed <b>once</b>. Copy or download it
              before closing the dialog.
            </div>
          </div>
        </div>
      )}
    </Modal>
  )
}

function Field({
  label,
  value,
  onChange,
  placeholder,
  type = 'text',
}: {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <input
        className="input"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        type={type}
      />
    </div>
  )
}

function Select({
  label,
  value,
  onChange,
  options,
}: {
  label: string
  value: string
  onChange: (v: string) => void
  options: string[]
}) {
  return (
    <div>
      <label className="label">{label}</label>
      <select className="input" value={value} onChange={(e) => onChange(e.target.value)}>
        {options.map((o) => <option key={o} value={o}>{o}</option>)}
      </select>
    </div>
  )
}

function SuccessView({
  created,
  createdUser,
}: {
  created: CreatedFaculty
  createdUser: boolean
}) {
  const [reveal, setReveal] = useState(false)
  const loginUrl = `${window.location.origin}/login`

  function copyAll() {
    const text = `Employee ID: ${created.empId}\nName: ${created.name}\nEmail: ${created.email}\nPassword: ${created.password}\nLogin: ${loginUrl}`
    navigator.clipboard.writeText(text).then(
      () => alert('Copied to clipboard'),
      () => alert('Could not copy')
    )
  }

  return (
    <div>
      <div className="text-center pt-2 pb-4">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mt-3">
          {created.name} added to {created.department}
        </h3>
        <p className="text-sm text-slate-500 mt-1">
          {created.designation} · Employee ID <b className="text-slate-700 font-mono">{created.empId}</b>
        </p>
      </div>

      {createdUser && (
        <>
          <div className="card p-4 space-y-2">
            <Row k="Email" v={created.email} mono />
            <Row
              k="Password"
              v={reveal ? created.password : '••••••••••'}
              mono
              right={
                <button
                  className="btn-ghost !py-1 !px-2 text-xs"
                  onClick={() => setReveal((r) => !r)}
                >
                  {reveal ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                  {reveal ? 'Hide' : 'Reveal'}
                </button>
              }
            />
            <Row k="Login URL" v={loginUrl} mono />
          </div>
          <div className="flex gap-2 mt-3">
            <button className="btn-secondary flex-1" onClick={copyAll}>
              <Copy className="w-4 h-4" /> Copy Credentials
            </button>
          </div>
          <div className="mt-3 p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-start gap-2">
            <KeyRound className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              This password is shown <b>only once</b>. Copy it now and share securely with the faculty member.
            </div>
          </div>
        </>
      )}
    </div>
  )
}

function Row({
  k,
  v,
  mono,
  right,
}: {
  k: string
  v: string
  mono?: boolean
  right?: React.ReactNode
}) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div className="text-xs uppercase tracking-wide text-slate-400 font-semibold min-w-[80px]">{k}</div>
      <div className={`flex-1 text-sm text-slate-800 ${mono ? 'font-mono' : ''}`}>{v}</div>
      {right}
    </div>
  )
}
