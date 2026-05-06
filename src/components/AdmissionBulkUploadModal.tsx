import { useMemo, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import Modal from '@/components/Modal'
import {
  IMPORT_FIELDS,
  MappedRow,
  TEMPLATE_HEADERS,
  TEMPLATE_SAMPLE,
  autoMap,
  coerceYear,
  mapRow,
  parseCSV,
} from '@/data/studentImport'
import type { Admission, Student, User, YearLevel } from '@/types'
import { setData } from '@/data/store'
import { phaseLabelForYear, STUDENTS_DIRECTORY_YEAR_LEVELS } from '@/data/academic'
import { generatePassword } from '@/data/password'
import {
  AlertCircle,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileUp,
  KeyRound,
  RefreshCcw,
  UploadCloud,
  X,
} from 'lucide-react'

type Step = 'upload' | 'map' | 'preview' | 'done'

interface CredentialRecord {
  applicationNo: string
  studentId: string
  rollNo: string
  name: string
  email: string
  password: string
}

export default function AdmissionBulkUploadModal({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const fileRef = useRef<HTMLInputElement>(null)
  const [step, setStep] = useState<Step>('upload')
  const [fileName, setFileName] = useState<string>('')
  const [rows, setRows] = useState<string[][]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [colMap, setColMap] = useState<Record<number, string>>({})
  const [defaultYear, setDefaultYear] = useState<YearLevel>('1st Year')
  const [defaultDept, setDefaultDept] = useState<string>('Anatomy')
  const [autoApprove, setAutoApprove] = useState<boolean>(true)
  const [createUserAccounts, setCreateUserAccounts] = useState<boolean>(true)
  const [credentials, setCredentials] = useState<CredentialRecord[]>([])
  const [skipped, setSkipped] = useState(0)

  const mapped: MappedRow[] = useMemo(() => {
    if (!rows.length) return []
    return rows.map((r) => mapRow(headers, colMap, r))
  }, [rows, headers, colMap])

  const validCount = mapped.filter((m) => m.errors.length === 0).length
  const invalidCount = mapped.length - validCount

  function reset() {
    setStep('upload')
    setFileName('')
    setRows([])
    setHeaders([])
    setColMap({})
    setCredentials([])
    setSkipped(0)
    if (fileRef.current) fileRef.current.value = ''
  }

  async function handleFile(file: File) {
    setFileName(file.name)
    const ext = file.name.split('.').pop()?.toLowerCase()
    try {
      if (ext === 'csv' || ext === 'txt') {
        const text = await file.text()
        const parsed = parseCSV(text)
        if (parsed.length < 2) throw new Error('CSV appears empty or has no data rows')
        const hdrs = parsed[0].map((h) => String(h || '').trim())
        const body = parsed.slice(1)
        setHeaders(hdrs)
        setRows(body)
        setColMap(autoMap(hdrs))
      } else if (ext === 'xlsx' || ext === 'xls') {
        const buf = await file.arrayBuffer()
        const wb = XLSX.read(buf, { type: 'array', cellDates: true })
        const sheet = wb.Sheets[wb.SheetNames[0]]
        const arr = XLSX.utils.sheet_to_json<any[]>(sheet, {
          header: 1,
          defval: '',
          raw: false,
        })
        const cleaned = arr
          .map((r) => r.map((v) => (v == null ? '' : String(v))))
          .filter((r) => r.some((c) => String(c).trim() !== ''))
        if (cleaned.length < 2) throw new Error('Sheet appears empty or has no data rows')
        const hdrs = cleaned[0].map((h) => String(h || '').trim())
        setHeaders(hdrs)
        setRows(cleaned.slice(1))
        setColMap(autoMap(hdrs))
      } else {
        throw new Error('Unsupported file type. Please upload .csv, .xlsx, or .xls')
      }
      setStep('map')
    } catch (e: any) {
      alert(e?.message || 'Failed to read file')
    }
  }

  function downloadTemplate(format: 'csv' | 'xlsx') {
    if (format === 'csv') {
      const csv = [
        TEMPLATE_HEADERS.join(','),
        ...TEMPLATE_SAMPLE.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
      ].join('\n')
      saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'jjmmc-admission-template.csv')
    } else {
      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.aoa_to_sheet([TEMPLATE_HEADERS, ...TEMPLATE_SAMPLE])
      ws['!cols'] = TEMPLATE_HEADERS.map(() => ({ wch: 20 }))
      XLSX.utils.book_append_sheet(wb, ws, 'Admissions')
      const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
      saveBlob(new Blob([out], { type: 'application/octet-stream' }), 'jjmmc-admission-template.xlsx')
    }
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

  function downloadCredentials(format: 'csv' | 'xlsx') {
    if (!credentials.length) return
    const headers = ['Application No', 'Roll No', 'Name', 'Email', 'Password', 'Login URL']
    const loginUrl = `${window.location.origin}/login`
    const rows = credentials.map((c) => [c.applicationNo, c.rollNo, c.name, c.email, c.password, loginUrl])
    if (format === 'csv') {
      const csv = [
        headers.join(','),
        ...rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
      ].join('\n')
      saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'jjmmc-credentials.csv')
    } else {
      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.aoa_to_sheet([headers, ...rows])
      ws['!cols'] = [{ wch: 18 }, { wch: 14 }, { wch: 24 }, { wch: 28 }, { wch: 14 }, { wch: 32 }]
      XLSX.utils.book_append_sheet(wb, ws, 'Credentials')
      const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
      saveBlob(
        new Blob([out], { type: 'application/octet-stream' }),
        'jjmmc-credentials.xlsx'
      )
    }
  }

  function copyCredentials() {
    if (!credentials.length) return
    const text =
      'Email,Password\n' + credentials.map((c) => `${c.email},${c.password}`).join('\n')
    navigator.clipboard.writeText(text).then(
      () => alert('Copied credentials to clipboard'),
      () => alert('Could not copy to clipboard')
    )
  }

  function doImport() {
    const valid = mapped.filter((m) => m.errors.length === 0)
    const invalid = mapped.length - valid.length
    const generated: CredentialRecord[] = []

    setData((d) => {
      let admN = d.admissions.length
      let stuN = d.students.length

      for (const m of valid) {
        const dt = m.data
        admN++
        stuN++
        const year: YearLevel = dt.batch ? coerceYear(dt.batch, dt.courseType) : defaultYear
        const password = generatePassword()
        const studentId = `STU${String(stuN).padStart(4, '0')}`
        const rollNo = `MBBS${year.charAt(0)}${String(stuN).padStart(3, '0')}`
        const applicationNo =
          dt.applicationNo || `APP${new Date().getFullYear()}${String(1000 + admN)}`

        const admission: Admission = {
          id: `ADM${String(admN).padStart(4, '0')}`,
          applicationNo,
          name: dt.name!,
          email: dt.email!,
          phone: dt.phone || '',
          course: 'MBBS',
          appliedOn: new Date().toISOString().slice(0, 10),
          status: autoApprove ? 'Approved' : 'Under Review',
          documentsUploaded: 8,
          documentsVerified: autoApprove ? 8 : 0,
          paymentStatus: dt.feesReceiptNo ? 'Paid' : 'Pending',
          remarks: 'Imported via bulk upload',
        }
        d.admissions.unshift(admission)

        const student: Student = {
          id: studentId,
          rollNo,
          name: dt.name!,
          email: dt.email!,
          phone: dt.phone || '',
          year,
          department: dt.subjectAlloted || defaultDept,
          admissionDate: new Date().toISOString().slice(0, 10),
          dob: dt.dob || '2005-01-01',
          gender: dt.gender || 'Other',
          bloodGroup: dt.bloodGroup || '',
          address: dt.address || '',
          parentName: dt.fatherName || dt.motherName || '',
          parentPhone: dt.fatherMobile || dt.motherMobile || '',
          status: 'Active',
          feesDue: 0,
          feesPaid: 0,
          documentsVerified: autoApprove,
          courseType: 'MBBS',
          batch: dt.batch,
          seatAlloted: dt.seatAlloted,
          subjectAlloted: dt.subjectAlloted,
          pucRegNo: dt.pucRegNo,
          motherTongue: dt.motherTongue,
          religion: dt.religion,
          city: dt.city,
          pinCode: dt.pinCode,
          aadharNumber: dt.aadharNumber,
          panCardNo: dt.panCardNo,
          permanentAddress: dt.permanentAddress,
          permanentCity: dt.permanentCity,
          state: dt.state,
          permanentPincode: dt.permanentPincode,
          fatherName: dt.fatherName,
          fatherMobile: dt.fatherMobile,
          fatherAadhar: dt.fatherAadhar,
          fatherPanCard: dt.fatherPanCard,
          fatherEmail: dt.fatherEmail,
          motherName: dt.motherName,
          motherMobile: dt.motherMobile,
          motherEmail: dt.motherEmail,
          studentWhatsapp: dt.studentWhatsapp,
          fatherWhatsapp: dt.fatherWhatsapp,
          motherWhatsapp: dt.motherWhatsapp,
          applicationNo,
          feesReceiptNo: dt.feesReceiptNo,
          permanentState: dt.permanentState,
        }
        if (autoApprove) d.students.unshift(student)

        if (createUserAccounts) {
          const user: User = {
            id: `U-${studentId}`,
            name: dt.name!,
            email: dt.email!,
            role: 'student',
            phone: dt.phone || '',
            linkedId: studentId,
            password,
            passwordIssued: new Date().toISOString().slice(0, 10),
            mustChangePassword: true,
          }
          d.users.push(user)
        }

        generated.push({
          applicationNo,
          studentId,
          rollNo,
          name: dt.name!,
          email: dt.email!,
          password,
        })
      }
      return d
    })

    setCredentials(generated)
    setSkipped(invalid)
    setStep('done')
  }

  return (
    <Modal
      open={open}
      onClose={() => {
        reset()
        onClose()
      }}
      title="Bulk Admission Upload"
      size="xl"
      footer={
        step === 'upload' ? (
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
        ) : step === 'map' ? (
          <>
            <button className="btn-secondary" onClick={reset}>
              <RefreshCcw className="w-4 h-4" /> Start Over
            </button>
            <button
              className="btn-primary"
              onClick={() => setStep('preview')}
              disabled={!mapped.length}
            >
              Preview ({mapped.length} rows)
            </button>
          </>
        ) : step === 'preview' ? (
          <>
            <button className="btn-secondary" onClick={() => setStep('map')}>Back</button>
            <button
              className="btn-primary"
              onClick={doImport}
              disabled={validCount === 0}
            >
              <KeyRound className="w-4 h-4" /> Create {validCount} admissions + passwords
            </button>
          </>
        ) : (
          <>
            <button className="btn-secondary" onClick={copyCredentials}>
              <Copy className="w-4 h-4" /> Copy
            </button>
            <button className="btn-secondary" onClick={() => downloadCredentials('csv')}>
              <Download className="w-4 h-4" /> CSV
            </button>
            <button className="btn-primary" onClick={() => downloadCredentials('xlsx')}>
              <Download className="w-4 h-4" /> Download XLSX
            </button>
          </>
        )
      }
    >
      <Stepper step={step} />

      {step === 'upload' && (
        <UploadStep
          onSelect={(f) => handleFile(f)}
          onTemplate={downloadTemplate}
          fileRef={fileRef}
        />
      )}

      {step === 'map' && (
        <MapStep
          headers={headers}
          colMap={colMap}
          setColMap={setColMap}
          fileName={fileName}
          rowCount={rows.length}
          defaultYear={defaultYear}
          setDefaultYear={setDefaultYear}
          defaultDept={defaultDept}
          setDefaultDept={setDefaultDept}
          autoApprove={autoApprove}
          setAutoApprove={setAutoApprove}
          createUserAccounts={createUserAccounts}
          setCreateUserAccounts={setCreateUserAccounts}
          sampleRow={rows[0]}
        />
      )}

      {step === 'preview' && (
        <PreviewStep
          mapped={mapped}
          validCount={validCount}
          invalidCount={invalidCount}
          autoApprove={autoApprove}
          createUserAccounts={createUserAccounts}
        />
      )}

      {step === 'done' && (
        <DoneStep credentials={credentials} skipped={skipped} createdUsers={createUserAccounts} />
      )}
    </Modal>
  )
}

function Stepper({ step }: { step: Step }) {
  const steps: { id: Step; label: string }[] = [
    { id: 'upload', label: 'Upload' },
    { id: 'map', label: 'Map' },
    { id: 'preview', label: 'Preview' },
    { id: 'done', label: 'Credentials' },
  ]
  const currentIdx = steps.findIndex((s) => s.id === step)
  return (
    <div className="flex items-center gap-2 mb-5">
      {steps.map((s, i) => {
        const done = i < currentIdx
        const active = i === currentIdx
        return (
          <div key={s.id} className="flex items-center gap-2 flex-1">
            <div
              className={`w-7 h-7 rounded-full flex items-center justify-center text-[11px] font-bold ${
                done ? 'bg-emerald-600 text-white' : active ? 'bg-brand-700 text-white' : 'bg-slate-100 text-slate-400'
              }`}
            >
              {done ? <CheckCircle2 className="w-4 h-4" /> : i + 1}
            </div>
            <div className={`text-xs font-medium ${active ? 'text-slate-800' : 'text-slate-400'}`}>{s.label}</div>
            {i < steps.length - 1 && <div className={`h-px flex-1 ${done ? 'bg-emerald-300' : 'bg-slate-200'}`} />}
          </div>
        )
      })}
    </div>
  )
}

function UploadStep({
  onSelect,
  onTemplate,
  fileRef,
}: {
  onSelect: (f: File) => void
  onTemplate: (fmt: 'csv' | 'xlsx') => void
  fileRef: React.RefObject<HTMLInputElement>
}) {
  const [dragging, setDragging] = useState(false)
  return (
    <div>
      <div className="grid md:grid-cols-2 gap-4">
        <div
          onDragOver={(e) => { e.preventDefault(); setDragging(true) }}
          onDragLeave={() => setDragging(false)}
          onDrop={(e) => {
            e.preventDefault()
            setDragging(false)
            const f = e.dataTransfer.files?.[0]
            if (f) onSelect(f)
          }}
          className={`border-2 border-dashed rounded-xl p-8 text-center transition ${
            dragging ? 'border-brand-500 bg-brand-50' : 'border-slate-200 bg-slate-50'
          }`}
        >
          <div className="mx-auto w-12 h-12 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-brand-700 mb-3">
            <FileUp className="w-5 h-5" />
          </div>
          <div className="font-semibold text-slate-800">Drop CSV or Excel file here</div>
          <div className="text-xs text-slate-500 mt-1">or click to browse</div>
          <button className="btn-primary mt-4" onClick={() => fileRef.current?.click()}>
            <UploadCloud className="w-4 h-4" /> Select File
          </button>
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.xlsx,.xls,.txt"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0]
              if (f) onSelect(f)
            }}
          />
          <div className="text-[11px] text-slate-400 mt-4">.csv · .xlsx · .xls</div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-slate-800 font-semibold">
            <FileSpreadsheet className="w-4 h-4 text-brand-700" /> Admission Template
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Download the template with all 36 admission fields and a sample row.
          </p>
          <div className="flex gap-2 mt-3">
            <button className="btn-secondary flex-1" onClick={() => onTemplate('xlsx')}>
              <Download className="w-4 h-4" /> Excel
            </button>
            <button className="btn-secondary flex-1" onClick={() => onTemplate('csv')}>
              <Download className="w-4 h-4" /> CSV
            </button>
          </div>
          <div className="mt-4 p-3 bg-amber-50 border border-amber-200 rounded-lg text-[11px] text-amber-800 flex items-start gap-2">
            <KeyRound className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              For each row a unique <b>password is auto-generated</b> and a student login account is created. You'll be able to download the full credentials list at the end.
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function MapStep({
  headers,
  colMap,
  setColMap,
  fileName,
  rowCount,
  defaultYear,
  setDefaultYear,
  defaultDept,
  setDefaultDept,
  autoApprove,
  setAutoApprove,
  createUserAccounts,
  setCreateUserAccounts,
  sampleRow,
}: {
  headers: string[]
  colMap: Record<number, string>
  setColMap: (m: Record<number, string>) => void
  fileName: string
  rowCount: number
  defaultYear: YearLevel
  setDefaultYear: (y: YearLevel) => void
  defaultDept: string
  setDefaultDept: (d: string) => void
  autoApprove: boolean
  setAutoApprove: (v: boolean) => void
  createUserAccounts: boolean
  setCreateUserAccounts: (v: boolean) => void
  sampleRow: string[]
}) {
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-4 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <div className="text-sm font-semibold">{fileName}</div>
          <div className="text-xs text-slate-500">
            {rowCount} data rows · {headers.length} columns
          </div>
        </div>
        <div>
          <label className="label">Default phase</label>
          <select
            className="input !py-1.5 !w-48"
            value={defaultYear}
            onChange={(e) => setDefaultYear(e.target.value as YearLevel)}
          >
            {STUDENTS_DIRECTORY_YEAR_LEVELS.map((y) => (
              <option key={y} value={y}>
                {phaseLabelForYear(y)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Default Dept.</label>
          <select
            className="input !py-1.5 !w-44"
            value={defaultDept}
            onChange={(e) => setDefaultDept(e.target.value)}
          >
            {['Anatomy', 'Physiology', 'Biochemistry', 'Pathology', 'Microbiology', 'Pharmacology', 'Medicine', 'Surgery'].map((d) => (
              <option key={d}>{d}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 gap-2 mb-4">
        <label className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100">
          <input
            type="checkbox"
            checked={autoApprove}
            onChange={(e) => setAutoApprove(e.target.checked)}
            className="w-4 h-4 accent-brand-700"
          />
          <div>
            <div className="text-sm font-medium">Auto-approve & enroll</div>
            <div className="text-xs text-slate-500">
              Mark each admission as Approved and immediately add the student to the directory.
            </div>
          </div>
        </label>
        <label className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100">
          <input
            type="checkbox"
            checked={createUserAccounts}
            onChange={(e) => setCreateUserAccounts(e.target.checked)}
            className="w-4 h-4 accent-brand-700"
          />
          <div>
            <div className="text-sm font-medium flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" /> Auto-generate passwords
            </div>
            <div className="text-xs text-slate-500">
              Create a student login account for each row with a strong random password.
            </div>
          </div>
        </label>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto max-h-[40vh]">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wide text-slate-500 font-semibold">CSV Column</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wide text-slate-500 font-semibold">Sample</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wide text-slate-500 font-semibold">Maps To</th>
              </tr>
            </thead>
            <tbody>
              {headers.map((h, i) => {
                const current = colMap[i] || 'ignore'
                const isAuto = IMPORT_FIELDS.find((f) => f.key === current)
                return (
                  <tr key={i} className="border-t border-slate-100">
                    <td className="px-3 py-2 font-medium text-slate-700">
                      <div className="flex items-center gap-2">
                        {h || <span className="text-slate-400 italic">(empty)</span>}
                        {isAuto && current !== 'ignore' && (
                          <span className="badge-green !py-0 !text-[10px]">auto</span>
                        )}
                      </div>
                    </td>
                    <td className="px-3 py-2 text-xs text-slate-500 truncate max-w-[200px]">
                      {sampleRow?.[i] || <span className="text-slate-300">—</span>}
                    </td>
                    <td className="px-3 py-2">
                      <select
                        className="input !py-1 !text-sm"
                        value={current}
                        onChange={(e) => setColMap({ ...colMap, [i]: e.target.value })}
                      >
                        <option value="ignore">— Ignore —</option>
                        {IMPORT_FIELDS.map((f) => (
                          <option key={String(f.key)} value={String(f.key)}>
                            {f.header}{f.required ? ' *' : ''}
                          </option>
                        ))}
                      </select>
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}

function PreviewStep({
  mapped,
  validCount,
  invalidCount,
  autoApprove,
  createUserAccounts,
}: {
  mapped: MappedRow[]
  validCount: number
  invalidCount: number
  autoApprove: boolean
  createUserAccounts: boolean
}) {
  return (
    <div>
      <div className="grid sm:grid-cols-3 gap-3 mb-4">
        <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
          <div className="text-xs text-slate-500">Total Rows</div>
          <div className="text-2xl font-bold">{mapped.length}</div>
        </div>
        <div className="p-3 rounded-lg bg-emerald-50 border border-emerald-200">
          <div className="text-xs text-emerald-700">Will create</div>
          <div className="text-2xl font-bold text-emerald-700">{validCount}</div>
          <div className="text-[10px] text-emerald-700/80 mt-0.5">
            admissions{autoApprove ? ' + students' : ''}{createUserAccounts ? ' + accounts' : ''}
          </div>
        </div>
        <div className="p-3 rounded-lg bg-rose-50 border border-rose-200">
          <div className="text-xs text-rose-700">Will skip</div>
          <div className="text-2xl font-bold text-rose-700">{invalidCount}</div>
        </div>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto max-h-[45vh]">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">#</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Name</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Email</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Course</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Batch</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {mapped.slice(0, 200).map((m, i) => (
                <tr key={i} className={`border-t border-slate-100 ${m.errors.length ? 'bg-rose-50/40' : ''}`}>
                  <td className="px-3 py-2 text-slate-400">{i + 1}</td>
                  <td className="px-3 py-2 font-medium">{m.data.name || <em className="text-slate-400">—</em>}</td>
                  <td className="px-3 py-2 text-xs">{m.data.email || <em className="text-slate-400">—</em>}</td>
                  <td className="px-3 py-2 text-xs">{m.data.courseType || 'MBBS'}</td>
                  <td className="px-3 py-2 text-xs">{m.data.batch || '—'}</td>
                  <td className="px-3 py-2">
                    {m.errors.length ? (
                      <span className="inline-flex items-center gap-1 text-rose-600 text-xs">
                        <X className="w-3 h-3" /> {m.errors.join(', ')}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-emerald-600 text-xs">
                        <CheckCircle2 className="w-3 h-3" /> Ready
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {mapped.length > 200 && (
        <div className="text-xs text-slate-400 mt-2 text-center">
          Showing first 200 rows · {mapped.length - 200} more will be processed silently
        </div>
      )}
    </div>
  )
}

function DoneStep({
  credentials,
  skipped,
  createdUsers,
}: {
  credentials: CredentialRecord[]
  skipped: number
  createdUsers: boolean
}) {
  const [revealed, setRevealed] = useState(false)
  return (
    <div>
      <div className="text-center pt-2 pb-4">
        <div className="w-14 h-14 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto">
          <CheckCircle2 className="w-7 h-7" />
        </div>
        <h3 className="text-lg font-bold text-slate-800 mt-3">Admissions Created</h3>
        <p className="text-sm text-slate-500 mt-1">
          Created <b className="text-emerald-600">{credentials.length}</b> admission{credentials.length !== 1 ? 's' : ''}
          {createdUsers ? <> with <b className="text-emerald-600">login accounts</b></> : ''}
          {skipped > 0 && <> · skipped <b className="text-rose-600">{skipped}</b></>}
        </p>
      </div>

      {createdUsers && credentials.length > 0 && (
        <>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-3 text-xs text-amber-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              These passwords are shown <b>only once</b>. Download or copy them now to share with students.
              Students will be required to change their password on first login.
            </div>
          </div>
          <div className="card overflow-hidden">
            <div className="flex items-center justify-between px-4 py-2 border-b border-slate-100">
              <div className="text-sm font-semibold flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-brand-700" /> Generated Credentials ({credentials.length})
              </div>
              <button
                className="btn-ghost !py-1 !px-2 text-xs"
                onClick={() => setRevealed((r) => !r)}
              >
                {revealed ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                {revealed ? 'Hide' : 'Reveal'}
              </button>
            </div>
            <div className="overflow-x-auto max-h-[40vh]">
              <table className="w-full text-sm">
                <thead className="bg-slate-50 sticky top-0">
                  <tr>
                    <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">App No</th>
                    <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Roll No</th>
                    <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Name</th>
                    <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Email</th>
                    <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Password</th>
                  </tr>
                </thead>
                <tbody>
                  {credentials.map((c) => (
                    <tr key={c.studentId} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-mono text-xs">{c.applicationNo}</td>
                      <td className="px-3 py-2 font-mono text-xs">{c.rollNo}</td>
                      <td className="px-3 py-2 font-medium">{c.name}</td>
                      <td className="px-3 py-2 text-xs">{c.email}</td>
                      <td className="px-3 py-2 font-mono">
                        <span className={revealed ? 'text-rose-700 font-semibold' : 'text-slate-400 tracking-widest'}>
                          {revealed ? c.password : '••••••••'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
