import { useMemo, useRef, useState } from 'react'
import * as XLSX from 'xlsx'
import Modal from '@/components/Modal'
import {
  FACULTY_IMPORT_FIELDS,
  FACULTY_TEMPLATE_HEADERS,
  FACULTY_TEMPLATE_SAMPLE,
  MappedFacultyRow,
  autoMapFaculty,
  mapFacultyRow,
  parseCSVMatrix,
  parseFacultySheet,
} from '@/data/facultyImport'
import type { Faculty, User } from '@/types'
import { setData } from '@/data/store'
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
  empId: string
  name: string
  email: string
  department: string
  designation: string
  password: string
}

const DEPT_OPTIONS = [
  'Anatomy', 'Physiology', 'Biochemistry', 'Pathology', 'Microbiology', 'Pharmacology',
  'Community Medicine', 'Forensic Medicine', 'ENT', 'Ophthalmology', 'General Medicine',
  'General Surgery', 'Orthopaedics', 'Paediatrics', 'OBGY', 'DVL', 'Psychiatry',
  'Radiology', 'Anaesthesiology',
]

export default function FacultyBulkUploadModal({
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
  const [rowDepartments, setRowDepartments] = useState<(string | null)[]>([])
  const [headers, setHeaders] = useState<string[]>([])
  const [colMap, setColMap] = useState<Record<number, string>>({})
  const [fallbackDept, setFallbackDept] = useState<string>('Anatomy')
  const [createUserAccounts, setCreateUserAccounts] = useState<boolean>(true)
  const [credentials, setCredentials] = useState<CredentialRecord[]>([])
  const [skipped, setSkipped] = useState(0)

  const mapped: MappedFacultyRow[] = useMemo(() => {
    if (!rows.length) return []
    return rows.map((r, i) =>
      mapFacultyRow(headers, colMap, r, fallbackDept, rowDepartments[i] || null)
    )
  }, [rows, headers, colMap, fallbackDept, rowDepartments])

  const validCount = mapped.filter((m) => m.errors.length === 0).length
  const invalidCount = mapped.length - validCount

  function reset() {
    setStep('upload')
    setFileName('')
    setRows([])
    setRowDepartments([])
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
      let matrix: string[][] = []
      if (ext === 'csv' || ext === 'txt') {
        const text = await file.text()
        matrix = parseCSVMatrix(text)
      } else if (ext === 'xlsx' || ext === 'xls') {
        const buf = await file.arrayBuffer()
        const wb = XLSX.read(buf, { type: 'array', cellDates: true })
        const sheet = wb.Sheets[wb.SheetNames[0]]
        const arr = XLSX.utils.sheet_to_json<any[]>(sheet, {
          header: 1,
          defval: '',
          raw: false,
        })
        matrix = arr.map((r) => r.map((v: any) => (v == null ? '' : String(v))))
      } else {
        throw new Error('Unsupported file type. Please upload .csv, .xlsx, or .xls')
      }

      const parsed = parseFacultySheet(matrix)
      if (!parsed.rows.length) throw new Error('Sheet appears empty or has no data rows')

      setHeaders(parsed.headers)
      setRows(parsed.rows)
      setRowDepartments(parsed.rowDepartments)
      setColMap(autoMapFaculty(parsed.headers))
      setStep('map')
    } catch (e: any) {
      alert(e?.message || 'Failed to read file')
    }
  }

  function downloadTemplate(format: 'csv' | 'xlsx') {
    if (format === 'csv') {
      const csv = [
        FACULTY_TEMPLATE_HEADERS.join(','),
        ...FACULTY_TEMPLATE_SAMPLE.map((r) =>
          r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')
        ),
      ].join('\n')
      saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'jjmmc-faculty-template.csv')
    } else {
      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.aoa_to_sheet([FACULTY_TEMPLATE_HEADERS, ...FACULTY_TEMPLATE_SAMPLE])
      ws['!cols'] = FACULTY_TEMPLATE_HEADERS.map(() => ({ wch: 20 }))
      XLSX.utils.book_append_sheet(wb, ws, 'Faculty')
      const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
      saveBlob(new Blob([out], { type: 'application/octet-stream' }), 'jjmmc-faculty-template.xlsx')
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
    const hdrs = ['Employee ID', 'Name', 'Department', 'Designation', 'Email', 'Password', 'Login URL']
    const loginUrl = `${window.location.origin}/login`
    const rs = credentials.map((c) => [
      c.empId, c.name, c.department, c.designation, c.email, c.password, loginUrl,
    ])
    if (format === 'csv') {
      const csv = [
        hdrs.join(','),
        ...rs.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')),
      ].join('\n')
      saveBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'jjmmc-faculty-credentials.csv')
    } else {
      const wb = XLSX.utils.book_new()
      const ws = XLSX.utils.aoa_to_sheet([hdrs, ...rs])
      ws['!cols'] = [{ wch: 12 }, { wch: 26 }, { wch: 18 }, { wch: 20 }, { wch: 28 }, { wch: 14 }, { wch: 32 }]
      XLSX.utils.book_append_sheet(wb, ws, 'Credentials')
      const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' })
      saveBlob(
        new Blob([out], { type: 'application/octet-stream' }),
        'jjmmc-faculty-credentials.xlsx'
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
      let facN = d.faculty.length

      for (const m of valid) {
        const dt = m.data
        facN++
        const empId = dt.empId || `FAC${String(facN).padStart(4, '0')}`
        const password = generatePassword()
        const email =
          dt.email ||
          `${String(dt.name || 'faculty').toLowerCase().replace(/[^a-z]+/g, '')}@jjmmc.edu`

        const faculty: Faculty = {
          id: empId,
          empId,
          name: dt.name!,
          email,
          phone: dt.phone || '',
          department: m.department,
          designation: dt.designation || 'Assistant Professor',
          qualification: dt.qualification || 'MD',
          experience: typeof dt.experience === 'number' ? dt.experience : 0,
          joinDate: dt.joinDate || new Date().toISOString().slice(0, 10),
          dob: dt.dob || '1980-01-01',
          gender: dt.gender || 'Other',
          address: dt.address || '',
          bankAccount: dt.bankAccount || '',
          ifsc: dt.ifsc || '',
          pan: dt.pan || '',
          salary: typeof dt.salary === 'number' ? dt.salary : 0,
          status: 'Active',
          assignedYears: [],
          mentorFor: [],
          publications: 0,
          isHOD: !!dt.isHOD,
          isPrincipal: !!dt.isPrincipal,
        }
        d.faculty.unshift(faculty)

        if (createUserAccounts) {
          const role = faculty.isPrincipal
            ? 'principal'
            : faculty.isHOD
            ? 'hod'
            : 'faculty'
          const user: User = {
            id: `U-${empId}`,
            name: faculty.name,
            email: faculty.email,
            role: role as User['role'],
            phone: faculty.phone,
            linkedId: empId,
            password,
            passwordIssued: new Date().toISOString().slice(0, 10),
            mustChangePassword: true,
          }
          d.users.push(user)
        }

        generated.push({
          empId,
          name: faculty.name,
          email: faculty.email,
          department: faculty.department,
          designation: faculty.designation,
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
      title="Bulk Faculty Upload"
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
              <KeyRound className="w-4 h-4" /> Create {validCount} faculty + passwords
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
          fallbackDept={fallbackDept}
          setFallbackDept={setFallbackDept}
          createUserAccounts={createUserAccounts}
          setCreateUserAccounts={setCreateUserAccounts}
          sampleRow={rows[0]}
          detectedDepts={Array.from(new Set(rowDepartments.filter((x): x is string => !!x)))}
        />
      )}

      {step === 'preview' && (
        <PreviewStep
          mapped={mapped}
          validCount={validCount}
          invalidCount={invalidCount}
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
          <div className="text-[11px] text-slate-400 mt-4">
            .csv · .xlsx · .xls · department-grouped sheets supported
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="flex items-center gap-2 text-slate-800 font-semibold">
            <FileSpreadsheet className="w-4 h-4 text-brand-700" /> Faculty Template
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Standard columns: Department, Faculty Name, Designation, Mobile Number, Email Id + optional details.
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
              A unique <b>password is auto-generated</b> for each faculty row and a login account (role =
              HOD/Principal/Faculty based on designation) is created. Download the full credential list at the end.
            </div>
          </div>
          <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded-lg text-[11px] text-blue-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              Existing JJMMC department-grouped sheets (e.g. "Pathology" then header row, then "Anatomy"...)
              are auto-detected — no reformatting needed.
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
  fallbackDept,
  setFallbackDept,
  createUserAccounts,
  setCreateUserAccounts,
  sampleRow,
  detectedDepts,
}: {
  headers: string[]
  colMap: Record<number, string>
  setColMap: (m: Record<number, string>) => void
  fileName: string
  rowCount: number
  fallbackDept: string
  setFallbackDept: (d: string) => void
  createUserAccounts: boolean
  setCreateUserAccounts: (v: boolean) => void
  sampleRow: string[]
  detectedDepts: string[]
}) {
  return (
    <div>
      <div className="flex flex-col sm:flex-row sm:items-end gap-3 mb-4 flex-wrap">
        <div className="flex-1 min-w-[200px]">
          <div className="text-sm font-semibold">{fileName}</div>
          <div className="text-xs text-slate-500">
            {rowCount} data rows · {headers.length} columns
            {detectedDepts.length > 0 && (
              <> · <b>{detectedDepts.length}</b> department sections detected</>
            )}
          </div>
        </div>
        <div>
          <label className="label">Default Department</label>
          <select
            className="input !py-1.5 !w-56"
            value={fallbackDept}
            onChange={(e) => setFallbackDept(e.target.value)}
          >
            {DEPT_OPTIONS.map((d) => <option key={d}>{d}</option>)}
          </select>
        </div>
      </div>

      {detectedDepts.length > 0 && (
        <div className="mb-4 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-xs text-emerald-900">
          <b>Auto-detected departments:</b>{' '}
          {detectedDepts.map((d, i) => (
            <span key={d} className="inline-block">
              <span className="badge-green !ml-0 !mr-1">{d}</span>
              {i < detectedDepts.length - 1 ? ' ' : ''}
            </span>
          ))}
        </div>
      )}

      <div className="mb-4">
        <label className="flex items-center gap-2 p-3 rounded-lg bg-slate-50 border border-slate-200 cursor-pointer hover:bg-slate-100">
          <input
            type="checkbox"
            checked={createUserAccounts}
            onChange={(e) => setCreateUserAccounts(e.target.checked)}
            className="w-4 h-4 accent-brand-700"
          />
          <div>
            <div className="text-sm font-medium flex items-center gap-1">
              <KeyRound className="w-3.5 h-3.5" /> Auto-generate passwords + login accounts
            </div>
            <div className="text-xs text-slate-500">
              HOD, Principal, and Faculty roles are assigned automatically from the Designation column.
            </div>
          </div>
        </label>
      </div>

      <div className="card overflow-hidden">
        <div className="overflow-x-auto max-h-[40vh]">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 sticky top-0">
              <tr>
                <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wide text-slate-500 font-semibold">Sheet Column</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wide text-slate-500 font-semibold">Sample</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase tracking-wide text-slate-500 font-semibold">Maps To</th>
              </tr>
            </thead>
            <tbody>
              {headers.map((h, i) => {
                const current = colMap[i] || 'ignore'
                const isAuto = FACULTY_IMPORT_FIELDS.find((f) => f.key === current)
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
                        {FACULTY_IMPORT_FIELDS.map((f) => (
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
  createUserAccounts,
}: {
  mapped: MappedFacultyRow[]
  validCount: number
  invalidCount: number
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
            faculty{createUserAccounts ? ' + accounts' : ''}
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
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Dept</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Designation</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Mobile</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Email</th>
                <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Status</th>
              </tr>
            </thead>
            <tbody>
              {mapped.slice(0, 200).map((m, i) => (
                <tr key={i} className={`border-t border-slate-100 ${m.errors.length ? 'bg-rose-50/40' : ''}`}>
                  <td className="px-3 py-2 text-slate-400">{i + 1}</td>
                  <td className="px-3 py-2 font-medium">
                    {m.data.name || <em className="text-slate-400">—</em>}
                    {m.data.isPrincipal && <span className="badge-blue ml-1 !text-[9px]">Principal</span>}
                    {m.data.isHOD && !m.data.isPrincipal && <span className="badge-amber ml-1 !text-[9px]">HOD</span>}
                  </td>
                  <td className="px-3 py-2 text-xs">{m.department}</td>
                  <td className="px-3 py-2 text-xs">{m.data.designation || '—'}</td>
                  <td className="px-3 py-2 text-xs font-mono">{m.data.phone || '—'}</td>
                  <td className="px-3 py-2 text-xs">{m.data.email || <em className="text-slate-400">—</em>}</td>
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
        <h3 className="text-lg font-bold text-slate-800 mt-3">Faculty Created</h3>
        <p className="text-sm text-slate-500 mt-1">
          Created <b className="text-emerald-600">{credentials.length}</b> faculty member{credentials.length !== 1 ? 's' : ''}
          {createdUsers ? <> with <b className="text-emerald-600">login accounts</b></> : ''}
          {skipped > 0 && <> · skipped <b className="text-rose-600">{skipped}</b></>}
        </p>
      </div>

      {createdUsers && credentials.length > 0 && (
        <>
          <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 mb-3 text-xs text-amber-800 flex items-start gap-2">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <div>
              These passwords are shown <b>only once</b>. Download or copy them now to share with faculty.
              Each user will be required to change the password on first login.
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
                    <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Emp ID</th>
                    <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Name</th>
                    <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Dept</th>
                    <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Email</th>
                    <th className="px-3 py-2 text-left text-[11px] uppercase text-slate-500 font-semibold">Password</th>
                  </tr>
                </thead>
                <tbody>
                  {credentials.map((c) => (
                    <tr key={c.empId} className="border-t border-slate-100">
                      <td className="px-3 py-2 font-mono text-xs">{c.empId}</td>
                      <td className="px-3 py-2 font-medium">{c.name}</td>
                      <td className="px-3 py-2 text-xs">{c.department}</td>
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
