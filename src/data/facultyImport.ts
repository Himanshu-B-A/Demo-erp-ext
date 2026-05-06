import type { Faculty } from '@/types'

export interface FacultyImportField {
  key: keyof Faculty | 'ignore'
  header: string
  aliases: string[]
  required?: boolean
}

export const FACULTY_IMPORT_FIELDS: FacultyImportField[] = [
  { key: 'name', header: 'Faculty Name', aliases: ['faculty name', 'faculty names', 'name', 'name of the faculty', 'full name'], required: true },
  { key: 'designation', header: 'Designation', aliases: ['designation', 'disignation', 'role'] },
  { key: 'department', header: 'Department', aliases: ['department', 'dept', 'subject'] },
  { key: 'phone', header: 'Mobile Number', aliases: ['mobile number', 'mobile', 'phone', 'contact', 'phone number', 'cell'] },
  { key: 'email', header: 'Email Id', aliases: ['email id', 'mail id', 'email', 'email address', 'mail'] },
  { key: 'empId', header: 'Employee ID', aliases: ['employee id', 'emp id', 'employee no', 'staff id', 'staff no'] },
  { key: 'qualification', header: 'Qualification', aliases: ['qualification', 'qualifications', 'highest qualification', 'degree'] },
  { key: 'experience', header: 'Experience', aliases: ['experience', 'experience years', 'exp', 'years of experience', 'total experience'] },
  { key: 'joinDate', header: 'Join Date', aliases: ['join date', 'date of joining', 'joining date', 'doj'] },
  { key: 'dob', header: 'Date of Birth', aliases: ['date of birth', 'dob', 'birth date'] },
  { key: 'gender', header: 'Gender', aliases: ['gender', 'sex'] },
  { key: 'address', header: 'Address', aliases: ['address', 'permanent address', 'residence'] },
  { key: 'pan', header: 'PAN', aliases: ['pan', 'pan card', 'pan no', 'pan number'] },
  { key: 'bankAccount', header: 'Bank Account', aliases: ['bank account', 'account number', 'a/c no', 'account no'] },
  { key: 'ifsc', header: 'IFSC', aliases: ['ifsc', 'ifsc code'] },
  { key: 'salary', header: 'Salary', aliases: ['salary', 'monthly salary', 'pay', 'gross salary'] },
]

export const FACULTY_TEMPLATE_HEADERS = [
  'Department', 'Faculty Name', 'Designation', 'Mobile Number', 'Email Id',
  'Qualification', 'Experience', 'Join Date', 'Date of Birth', 'Gender',
  'Address', 'PAN', 'Bank Account', 'IFSC', 'Salary',
]

export const FACULTY_TEMPLATE_SAMPLE: string[][] = [
  [
    'Pathology', 'Dr. Varadendra Kulkarni', 'Professor & HOD', '9731501466', 'vardendrak@gmail.com',
    'MD Pathology', '22', '2003-06-15', '1970-04-12', 'Male',
    '#101, Saraswathipuram, Davangere', 'ABCDE1234F', '11223344556677', 'SBIN0001234', '120000',
  ],
  [
    'Pathology', 'Dr. Suresh Hanagavadi', 'Professor', '9341004109', 'drhanagavadi@gmail.com',
    'MD Pathology', '18', '2007-08-01', '1973-11-05', 'Male',
    '', '', '', '', '95000',
  ],
  [
    'Anatomy', 'Dr. Nirmala D', 'Professor & HOD', '9844272583', 'drnirmala2024@gmail.com',
    'MD Anatomy', '24', '2001-07-10', '1968-09-22', 'Female',
    '', '', '', '', '125000',
  ],
]

const HEADER_HINT_RE = /^(sl\.?\s*no|s\.?\s*no|s\.?\s*n\b|faculty name|faculty names|name of the faculty|disignation|designation|mobile|email|mail id)$/i

function normalizeHeader(h: string) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[_\-]+/g, ' ')
    .replace(/\s+/g, ' ')
}

export function autoMapFaculty(headers: string[]): Record<number, string> {
  const map: Record<number, string> = {}
  headers.forEach((h, i) => {
    const norm = normalizeHeader(h)
    if (!norm || /^sl\.?\s*no$/i.test(norm) || /^s\.?\s*n\b/i.test(norm)) {
      map[i] = 'ignore'
      return
    }
    const hit = FACULTY_IMPORT_FIELDS.find((f) => f.aliases.some((a) => a === norm))
    map[i] = hit ? (hit.key as string) : 'ignore'
  })
  return map
}

export interface ParsedSheet {
  headers: string[]
  rows: string[][]
  rowDepartments: (string | null)[]
}

/**
 * Smart parser: handles both flat sheets (with Department column) and
 * department-grouped sheets (where a row "Pathology" precedes section headers
 * like "Sl No · Faculty Names · Designation · Mobile Number · Mail ID").
 */
export function parseFacultySheet(matrix: string[][]): ParsedSheet {
  const cleanedRows = matrix
    .map((r) => r.map((v) => String(v ?? '').trim()))
    .filter((r) => r.some((c) => c !== ''))

  if (cleanedRows.length === 0) return { headers: [], rows: [], rowDepartments: [] }

  let headers: string[] = []
  const dataRows: string[][] = []
  const rowDepartments: (string | null)[] = []
  let currentDept: string | null = null

  for (let i = 0; i < cleanedRows.length; i++) {
    const row = cleanedRows[i]
    const filled = row.filter((c) => c !== '')

    if (filled.length === 1) {
      const v = filled[0]
      if (HEADER_HINT_RE.test(v)) {
        if (headers.length === 0) headers = row
        continue
      }
      currentDept = v.replace(/^Department of\s+/i, '').trim()
      continue
    }

    const isHeaderRow = row.some((c) => HEADER_HINT_RE.test(c))
    if (isHeaderRow) {
      if (headers.length === 0) headers = row
      continue
    }

    dataRows.push(row)
    rowDepartments.push(currentDept)
  }

  if (headers.length === 0) headers = cleanedRows[0]

  return { headers, rows: dataRows, rowDepartments }
}

export function parseCSVMatrix(text: string): string[][] {
  const rows: string[][] = []
  let i = 0
  let cur = ''
  let row: string[] = []
  let inQuotes = false
  while (i < text.length) {
    const c = text[i]
    if (inQuotes) {
      if (c === '"' && text[i + 1] === '"') {
        cur += '"'
        i += 2
        continue
      }
      if (c === '"') {
        inQuotes = false
        i++
        continue
      }
      cur += c
      i++
    } else {
      if (c === '"') { inQuotes = true; i++; continue }
      if (c === ',') { row.push(cur); cur = ''; i++; continue }
      if (c === '\r') { i++; continue }
      if (c === '\n') { row.push(cur); rows.push(row); row = []; cur = ''; i++; continue }
      cur += c
      i++
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur)
    rows.push(row)
  }
  return rows
}

export function coerceGender(v: string): Faculty['gender'] {
  const s = String(v || '').trim().toLowerCase()
  if (['m', 'male'].includes(s)) return 'Male'
  if (['f', 'female'].includes(s)) return 'Female'
  return 'Other'
}

export function parseDateString(val: string): string {
  if (!val) return ''
  const s = String(val).trim()
  if (/^\d{4}-\d{2}-\d{2}/.test(s)) return s.slice(0, 10)
  const dmy = s.match(/^(\d{1,2})[\/\-](\d{1,2})[\/\-](\d{2,4})$/)
  if (dmy) {
    let [, d, m, y] = dmy
    if (y.length === 2) y = (parseInt(y) > 40 ? '19' : '20') + y
    return `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`
  }
  const dt = new Date(s)
  if (!isNaN(dt.getTime())) return dt.toISOString().slice(0, 10)
  return s
}

export interface MappedFacultyRow {
  data: Partial<Faculty>
  department: string
  errors: string[]
}

export function mapFacultyRow(
  headers: string[],
  colMap: Record<number, string>,
  row: string[],
  fallbackDept: string,
  rowDept: string | null
): MappedFacultyRow {
  const data: Partial<Faculty> = {}
  headers.forEach((_h, i) => {
    const val = String(row[i] ?? '').trim()
    const key = colMap[i]
    if (!key || key === 'ignore') return
    if (val === '') return

    switch (key) {
      case 'gender':
        data.gender = coerceGender(val)
        break
      case 'dob':
      case 'joinDate':
        ;(data as any)[key] = parseDateString(val)
        break
      case 'experience':
      case 'salary': {
        const n = parseInt(String(val).replace(/[^\d.]/g, ''), 10)
        if (!isNaN(n)) (data as any)[key] = n
        break
      }
      default:
        ;(data as any)[key] = val
    }
  })

  const department = data.department || rowDept || fallbackDept || 'Anatomy'
  data.department = department

  const designation = (data.designation || '').toLowerCase()
  data.isHOD = /\bhod\b/.test(designation) || designation.includes('head of')
  data.isPrincipal = designation.includes('principal') || designation.includes('director')

  const errors: string[] = []
  if (!data.name) errors.push('Missing Faculty Name')

  return { data, department, errors }
}
