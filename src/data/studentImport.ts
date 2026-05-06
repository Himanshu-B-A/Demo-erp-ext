import type { Student, YearLevel } from '@/types'

export interface ImportField {
  key: keyof Student | 'ignore'
  header: string
  aliases: string[]
  required?: boolean
}

export const IMPORT_FIELDS: ImportField[] = [
  { key: 'email', header: 'Email Address', aliases: ['email', 'email address', 'student email'], required: true },
  { key: 'gender', header: 'Sex', aliases: ['sex', 'gender'] },
  { key: 'courseType', header: 'Course Type', aliases: ['course type', 'course', 'program'] },
  { key: 'batch', header: 'Batch', aliases: ['batch', 'year', 'academic year'] },
  { key: 'name', header: 'Student Name', aliases: ['student name', 'name', 'full name'], required: true },
  { key: 'seatAlloted', header: 'Seat Alloted', aliases: ['seat alloted', 'seat allotted', 'seat'] },
  { key: 'subjectAlloted', header: 'Subject Alloted', aliases: ['subject alloted', 'subject allotted', 'subject', 'department'] },
  { key: 'dob', header: 'Date of Birth', aliases: ['date of birth', 'dob', 'birth date'] },
  { key: 'bloodGroup', header: 'Blood Group', aliases: ['blood group', 'blood', 'bloodgroup'] },
  { key: 'pucRegNo', header: 'PUC Reg No', aliases: ['puc reg no', 'puc registration', 'puc no'] },
  { key: 'motherTongue', header: 'Mother Tongue', aliases: ['mother tongue', 'mothertongue', 'language'] },
  { key: 'religion', header: 'Religion', aliases: ['religion'] },
  { key: 'address', header: 'Present Address', aliases: ['present address', 'current address', 'address'] },
  { key: 'city', header: 'City', aliases: ['city', 'town'] },
  { key: 'pinCode', header: 'Pin Code', aliases: ['pin code', 'pincode', 'postal code', 'zip'] },
  { key: 'phone', header: 'Student Mobile No', aliases: ['student mobile no', 'student mobile', 'mobile', 'phone', 'contact', 'student phone'] },
  { key: 'aadharNumber', header: 'Aadhar Number', aliases: ['aadhar number', 'aadhar', 'aadhar no', 'aadhaar'] },
  { key: 'panCardNo', header: 'Student Pan Card No', aliases: ['student pan card no', 'pan card', 'pan no', 'pan'] },
  { key: 'permanentAddress', header: 'Permanent Address', aliases: ['permanent address'] },
  { key: 'permanentCity', header: 'Permanent City', aliases: ['city 2', 'permanent city'] },
  { key: 'state', header: 'State', aliases: ['state'] },
  { key: 'permanentPincode', header: 'Permanent Pincode', aliases: ['pincode', 'permanent pincode', 'permanent pin code'] },
  { key: 'fatherName', header: 'Father Name', aliases: ['father name', "father's name"] },
  { key: 'fatherMobile', header: 'Father Mobile No', aliases: ['father mobile no', 'father mobile', 'father phone'] },
  { key: 'fatherAadhar', header: 'Father Aadhar No', aliases: ['father aadhar no', 'father aadhar', 'father aadhaar'] },
  { key: 'fatherPanCard', header: 'Father Pan Card No', aliases: ['father pan card no', 'father pan'] },
  { key: 'fatherEmail', header: 'Father Email Id', aliases: ['father email id', 'father email'] },
  { key: 'motherName', header: 'Mother Name', aliases: ['mother name', "mother's name"] },
  { key: 'motherMobile', header: 'Mother Mobile No', aliases: ['mother mobile no', 'mother mobile', 'mother phone'] },
  { key: 'motherEmail', header: 'Mother Email', aliases: ['mother email'] },
  { key: 'studentWhatsapp', header: 'Student Whatsapp No', aliases: ['student whatsapp no', 'student whatsapp'] },
  { key: 'fatherWhatsapp', header: 'Father Whatsapp No', aliases: ['father whatsapp no', 'father whatsapp'] },
  { key: 'motherWhatsapp', header: 'Mother Whatsapp No', aliases: ['mother whatsapp no', 'mother whatsapp'] },
  { key: 'applicationNo', header: 'JJMMC Application No', aliases: ['jjmmc application no', 'application no', 'application number'] },
  { key: 'feesReceiptNo', header: 'JJMMC Fees Paid Receipt No', aliases: ['jjmmc fees paid receipt no', 'fees receipt no', 'receipt no'] },
  { key: 'permanentState', header: 'Permanent State', aliases: ['state 2', 'permanent state'] },
]

export const TEMPLATE_HEADERS = [
  'Email Address', 'Sex', 'Course Type', 'Batch', 'Student Name', 'Seat Alloted',
  'Subject Alloted', 'Date of Birth', 'BLOOD GROUP', 'PUC Reg No', 'MOTHER TONGUE',
  'Religion', 'Present Address', 'City', 'Pin Code', 'Student Mobile no',
  'AADHAR NUMBER', 'Student Pan Card No', 'Permanent Address', 'City 2', 'State',
  'Pincode', 'Father Name', 'Father Mobile No', 'FATHER AADHAR NO', 'Father Pan Card No',
  'Father Email id', 'Mother Name', 'Mother Mobile no', 'Mother Email',
  'Student Whatsapp No', 'Father Whatsapp No', 'Mother Whatsapp No',
  'JJMMC Application No', 'JJMMC Fees Paid Receipt No', 'State 2',
]

export const TEMPLATE_SAMPLE: string[][] = [
  [
    'aarav.sharma@example.com', 'Male', 'MBBS', '2025-26', 'Aarav Sharma', 'GOVT-MBBS-001',
    'MBBS', '15/08/2006', 'O+', 'PUC2023145678', 'Kannada', 'Hindu',
    '#12, 5th Main, MG Road', 'Bangalore', '560001', '9845012345',
    '1234 5678 9012', 'ABCDE1234F', '#12, 5th Main, MG Road', 'Bangalore', 'Karnataka',
    '560001', 'Rajesh Sharma', '9845011111', '2345 6789 0123', 'ABCDE2345G',
    'rajesh@example.com', 'Priya Sharma', '9845022222', 'priya@example.com',
    '9845012345', '9845011111', '9845022222',
    'JJMMC2025001', 'RCPT123456', 'Karnataka',
  ],
]

export function normalizeHeader(h: string) {
  return String(h || '')
    .trim()
    .toLowerCase()
    .replace(/[_\-]+/g, ' ')
    .replace(/\s+/g, ' ')
}

export function autoMap(headers: string[]): Record<number, string> {
  const map: Record<number, string> = {}
  headers.forEach((h, i) => {
    const norm = normalizeHeader(h)
    if (!norm) {
      map[i] = 'ignore'
      return
    }
    const hit = IMPORT_FIELDS.find((f) => f.aliases.some((a) => a === norm))
    map[i] = hit ? (hit.key as string) : 'ignore'
  })
  return map
}

export function parseCSV(text: string): string[][] {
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
      if (c === '"') {
        inQuotes = true
        i++
        continue
      }
      if (c === ',') {
        row.push(cur)
        cur = ''
        i++
        continue
      }
      if (c === '\r') {
        i++
        continue
      }
      if (c === '\n') {
        row.push(cur)
        rows.push(row)
        row = []
        cur = ''
        i++
        continue
      }
      cur += c
      i++
    }
  }
  if (cur.length > 0 || row.length > 0) {
    row.push(cur)
    rows.push(row)
  }
  return rows.filter((r) => r.some((c) => String(c).trim() !== ''))
}

export function parseDateString(val: string): string {
  if (!val) return ''
  const s = String(val).trim()
  const iso = /^\d{4}-\d{2}-\d{2}/
  if (iso.test(s)) return s.slice(0, 10)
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

export function coerceGender(v: string): Student['gender'] {
  const s = String(v || '').trim().toLowerCase()
  if (['m', 'male', 'boy'].includes(s)) return 'Male'
  if (['f', 'female', 'girl'].includes(s)) return 'Female'
  return 'Other'
}

export function coerceYear(batch: string | undefined, courseType: string | undefined): YearLevel {
  const s = (batch || courseType || '').toLowerCase()
  if (s.includes('intern')) return 'Internship'
  // Phase wording (Arabic or Roman) — check before loose digit matching.
  if (/phase\s*3\s*(?:\(|,|\s)*part\s*2|phase\s*iii\s*(?:\(|,|\s)*part\s*2|phase\s*iv\b|phase\s*4\b/.test(s)) {
    return '4th Year'
  }
  if (/phase\s*3\s*(?:\(|,|\s)*part\s*1|phase\s*iii\s*(?:\(|,|\s)*part\s*1/.test(s)) {
    return '3rd Year'
  }
  if (/\bphase\s*3\b/.test(s) && !/part\s*2/.test(s)) return '3rd Year'
  if (/\bphase\s*2\b|phase\s*ii\b/.test(s)) return '2nd Year'
  if (/\bphase\s*1\b|phase\s*i\b/.test(s)) return '1st Year'
  // `Final Year` is an alias of `4th Year` (Phase 3 Part 2 — clinicals).
  if (s.includes('final')) return '4th Year'
  if (s.includes('4')) return '4th Year'
  if (s.includes('3')) return '3rd Year'
  if (s.includes('2')) return '2nd Year'
  return '1st Year'
}

export interface MappedRow {
  data: Partial<Student>
  errors: string[]
  raw: Record<string, string>
}

export function mapRow(
  headers: string[],
  colMap: Record<number, string>,
  row: string[]
): MappedRow {
  const raw: Record<string, string> = {}
  const data: Partial<Student> = {}
  const errors: string[] = []

  headers.forEach((h, i) => {
    const val = String(row[i] ?? '').trim()
    raw[h || `col${i}`] = val
    const key = colMap[i]
    if (!key || key === 'ignore') return
    if (val === '') return

    switch (key) {
      case 'gender':
        data.gender = coerceGender(val)
        break
      case 'dob':
        data.dob = parseDateString(val)
        break
      default:
        ;(data as any)[key] = val
    }
  })

  if (!data.name) errors.push('Missing Student Name')
  if (!data.email) errors.push('Missing Email Address')

  return { data, errors, raw }
}
