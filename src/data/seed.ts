import type {
  AcademicBatch,
  Admission,
  Assessment,
  AttendanceRecord,
  Certificate,
  ClinicalPosting,
  ExamResult,
  Faculty,
  Feedback,
  FeeTransaction,
  Internship,
  LMSResource,
  Notification,
  PayrollEntry,
  Role,
  RoomMaster,
  Student,
  StoreDepartment,
  StoreGroup,
  StoreIndent,
  StoreIssue,
  StoreItem,
  StoreLedgerEntry,
  StorePurchase,
  StoreVendor,
  TimetableSlot,
  User,
  YearLevel,
} from '@/types'
import { getAllowedSubjectsForYear, isClinicalDepartment } from './academic'

/** MBBS batch master rows (sizes per handwritten intake plan). */
export function defaultAcademicBatches(): AcademicBatch[] {
  return [
    { id: 'BATCH-1', name: 'Batch 1', cohortSizes: [60, 60, 60, 60], academicYearLabel: '2024–28' },
    { id: 'BATCH-2', name: 'Batch 2', cohortSizes: [120, 120], academicYearLabel: '2023–27' },
    { id: 'BATCH-3', name: 'Batch 3', cohortSizes: [245], academicYearLabel: '2022–26' },
  ]
}

/** Room master — linked from timetable / allocation modules. */
export function defaultRoomMasters(): RoomMaster[] {
  return [
    { id: 'RM-LH1', name: 'Lecture Hall 1', building: 'Academic Block A', capacity: 180, type: 'Lecture Hall' },
    { id: 'RM-LH2', name: 'Lecture Hall 2', building: 'Academic Block A', capacity: 120, type: 'Lecture Hall' },
    { id: 'RM-DH', name: 'Dissection Hall A', building: 'Anatomy Wing', capacity: 60, type: 'Laboratory' },
    { id: 'RM-PATH-LAB', name: 'Pathology Lab', building: 'Para-clinical Block', capacity: 90, type: 'Laboratory' },
    { id: 'RM-SKILLS', name: 'Clinical Skills Lab', building: 'Hospital Annex', capacity: 40, type: 'Clinical Skills' },
    { id: 'RM-SEM1', name: 'Seminar Room 101', building: 'Academic Block B', capacity: 24, type: 'Seminar' },
  ]
}

function applyHandwrittenStudentCleanups(students: Student[]) {
  for (let i = students.length - 1; i >= 0; i--) {
    const s = students[i]!
    if (s.name === 'Rohit Deshmukh') {
      students.splice(i, 1)
      continue
    }
    if (s.name === 'Rohan Reddy' && s.department === 'Microbiology') {
      students.splice(i, 1)
    }
  }
}

function sanitizeInternshipHospitals(rows: Internship[]) {
  for (const row of rows) {
    const h = row.hospital?.trim().toLowerCase()
    if (h === 'hospital') row.hospital = 'JJM General Hospital'
  }
}

function markClinicalFacultyInternshipPermit(faculty: Faculty[]) {
  let n = 0
  for (const f of faculty) {
    if (!isClinicalDepartment(f.department)) continue
    if (f.isPrincipal || f.isHOD) continue
    if (n >= 4) break
    f.permittedForInternship = true
    n++
  }
}

const DEPARTMENTS = [
  'Anatomy',
  'Physiology',
  'Biochemistry',
  'Pathology',
  'Microbiology',
  'Pharmacology',
  'Community Medicine',
  'Forensic Medicine',
  'ENT',
  'Ophthalmology',
  'General Medicine',
  'General Surgery',
  'OBG',
  'Obstetrics & Gynaecology',
  'Paediatrics',
]

// MBBS structure: 1st → 4th year + 1 year of compulsory rotating internship.
// `Final Year` is intentionally omitted — it is a legacy alias of `4th Year`
// and is no longer generated. See `PHASE_BY_YEAR` in `academic.ts`.
const YEAR_LEVELS: YearLevel[] = [
  '1st Year',
  '2nd Year',
  '3rd Year',
  '4th Year',
  'Internship',
]

const FIRST_NAMES = [
  'Aarav',
  'Aditya',
  'Ananya',
  'Arjun',
  'Diya',
  'Ishaan',
  'Kavya',
  'Krishna',
  'Meera',
  'Nikhil',
  'Priya',
  'Rahul',
  'Riya',
  'Rohan',
  'Sanya',
  'Siddharth',
  'Tanvi',
  'Vihaan',
  'Yash',
  'Zara',
  'Pranav',
  'Shreya',
  'Karthik',
  'Divya',
  'Rohit',
  'Swathi',
  'Vikram',
  'Neha',
]
const LAST_NAMES = [
  'Sharma',
  'Patel',
  'Kumar',
  'Singh',
  'Reddy',
  'Rao',
  'Iyer',
  'Shah',
  'Gowda',
  'Nair',
  'Menon',
  'Pillai',
  'Joshi',
  'Verma',
  'Gupta',
  'Hegde',
  'Deshmukh',
  'Naidu',
  'Pai',
  'Prabhu',
]

let seededRandom = 42
function rand() {
  seededRandom = (seededRandom * 9301 + 49297) % 233280
  return seededRandom / 233280
}
function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)]
}
function between(min: number, max: number) {
  return Math.floor(rand() * (max - min + 1)) + min
}
function dateMinusDays(days: number) {
  const d = new Date()
  d.setDate(d.getDate() - days)
  return d.toISOString().slice(0, 10)
}
function dateAddDays(days: number) {
  const d = new Date()
  d.setDate(d.getDate() + days)
  return d.toISOString().slice(0, 10)
}

function buildName() {
  return `${pick(FIRST_NAMES)} ${pick(LAST_NAMES)}`
}

// Departments to choose from when a student is on internship (CRMI rotates
// through every clinical discipline).
const INTERNSHIP_ROTATIONS = [
  'General Medicine',
  'General Surgery',
  'OBG',
  'Paediatrics',
  'Community Medicine',
  'ENT',
  'Ophthalmology',
]

function buildStudents(count: number): Student[] {
  const students: Student[] = []
  for (let i = 0; i < count; i++) {
    const name = buildName()
    const year = pick(YEAR_LEVELS)
    // A student's department reflects the discipline they are currently
    // posted under in their phase. This keeps the rest of the app coherent:
    // year-filtered subject lists, department dashboards, mentor mappings
    // all line up with the MBBS phase structure.
    //   1st Year → Anatomy / Physiology / Biochemistry
    //   2nd Year → Pathology / Microbiology / Pharmacology
    //   3rd Year → Community Medicine / Forensic Medicine / ENT / Ophthalmology
    //   4th Year → General Medicine / General Surgery / OBG / Paediatrics
    //   Internship → any clinical rotation
    const phaseSubjects = getAllowedSubjectsForYear(year)
    const department =
      year === 'Internship' ? pick(INTERNSHIP_ROTATIONS) : pick(phaseSubjects)
    const totalFees = between(150000, 450000)
    const paid = between(0, totalFees)
    students.push({
      id: `STU${String(i + 1).padStart(4, '0')}`,
      rollNo: `MBBS${String(year.charAt(0))}${String(i + 1).padStart(3, '0')}`,
      name,
      email: name.toLowerCase().replace(' ', '.') + '@jjmmc.edu.in',
      phone: `+91 ${between(7000000000, 9999999999)}`,
      year,
      department,
      admissionDate: dateMinusDays(between(30, 1500)),
      dob: `200${between(0, 5)}-${String(between(1, 12)).padStart(2, '0')}-${String(between(1, 28)).padStart(2, '0')}`,
      gender: pick(['Male', 'Female', 'Female', 'Male']),
      bloodGroup: pick(['A+', 'B+', 'O+', 'AB+', 'A-', 'O-', 'B-']),
      address: `${between(1, 500)}, ${pick(['Bangalore', 'Mysore', 'Hubli', 'Mangalore', 'Davangere'])}, Karnataka`,
      parentName: buildName(),
      parentPhone: `+91 ${between(7000000000, 9999999999)}`,
      status: 'Active',
      feesDue: totalFees - paid,
      feesPaid: paid,
      mentor: `FAC${String(between(1, 40)).padStart(4, '0')}`,
      documentsVerified: rand() > 0.15,
      batch: pick(['Batch 1', 'Batch 2', 'Batch 3']),
    })
  }
  return students
}

function buildFaculty(count: number): Faculty[] {
  const list: Faculty[] = []
  for (let i = 0; i < count; i++) {
    const name = buildName()
    const department = pick(DEPARTMENTS)
    const designation = pick([
      'Professor',
      'Associate Professor',
      'Assistant Professor',
      'Lecturer',
      'Tutor',
    ])
    list.push({
      id: `FAC${String(i + 1).padStart(4, '0')}`,
      empId: `EMP${String(1000 + i)}`,
      name,
      email: name.toLowerCase().replace(' ', '.') + '@jjmmc.edu.in',
      phone: `+91 ${between(7000000000, 9999999999)}`,
      department,
      designation,
      qualification: pick(['MBBS, MD', 'MBBS, MS', 'MBBS, MD, DM', 'MBBS, MS, MCh', 'MBBS, PhD']),
      experience: between(2, 30),
      joinDate: dateMinusDays(between(365, 7000)),
      dob: `19${between(60, 90)}-${String(between(1, 12)).padStart(2, '0')}-${String(between(1, 28)).padStart(2, '0')}`,
      gender: pick(['Male', 'Female']),
      address: `${between(1, 500)}, ${pick(['Bangalore', 'Davangere', 'Hubli', 'Mangalore'])}`,
      bankAccount: String(between(10000000000, 99999999999)),
      ifsc: 'SBIN000' + between(1000, 9999),
      pan: 'ABCDE' + between(1000, 9999) + 'F',
      salary: between(60000, 250000),
      status: 'Active',
      assignedYears: [pick(YEAR_LEVELS), pick(YEAR_LEVELS)].filter((v, idx, a) => a.indexOf(v) === idx),
      mentorFor: [],
      publications: between(0, 45),
      isHOD: i < 14 && i === 0,
      isPrincipal: false,
    })
  }
  if (list[0]) {
    list[0].isPrincipal = true
    list[0].designation = 'Principal'
  }
  // mark an HOD per department
  const seen = new Set<string>()
  for (const f of list) {
    if (!seen.has(f.department) && !f.isPrincipal) {
      f.isHOD = true
      seen.add(f.department)
    }
  }
  return list
}

function buildAdmissions(count: number): Admission[] {
  const out: Admission[] = []
  for (let i = 0; i < count; i++) {
    const name = buildName()
    const uploaded = between(5, 10)
    const verified = between(0, uploaded)
    const status = pick<Admission['status']>([
      'Pending',
      'Under Review',
      'Approved',
      'Rejected',
      'Enrolled',
    ])
    out.push({
      id: `ADM${String(i + 1).padStart(4, '0')}`,
      applicationNo: `APP2025${String(1000 + i)}`,
      name,
      email: name.toLowerCase().replace(' ', '.') + '@gmail.com',
      phone: `+91 ${between(7000000000, 9999999999)}`,
      course: 'MBBS',
      appliedOn: dateMinusDays(between(1, 120)),
      status,
      documentsUploaded: uploaded,
      documentsVerified: verified,
      caseWorker: pick(['Kavya R.', 'Rohan P.', 'Neha S.', 'Vikram D.']),
      feePackage: pick(['MBBS 2025-26', 'Management Quota', 'Government Quota', 'NRI Quota']),
      paymentStatus: pick(['Pending', 'Paid', 'Partial']),
      remarks: '',
    })
  }
  return out
}

function buildFees(students: Student[]): FeeTransaction[] {
  const out: FeeTransaction[] = []
  const categories: FeeTransaction['category'][] = [
    'Admission',
    'Tuition',
    'Examination',
    'Library',
  ]
  let id = 1
  for (const s of students.slice(0, 220)) {
    for (const cat of categories) {
      const amount = between(5000, 100000)
      const isPaid = rand() > 0.35
      const overdue = !isPaid && rand() > 0.55
      out.push({
        id: `FEE${String(id++).padStart(5, '0')}`,
        studentId: s.id,
        studentName: s.name,
        category: cat,
        amount,
        dueDate: dateAddDays(between(-60, 60)),
        paidDate: isPaid ? dateMinusDays(between(1, 90)) : undefined,
        status: isPaid ? 'Paid' : overdue ? 'Overdue' : 'Pending',
        mode: isPaid ? pick(['Online', 'NEFT', 'Cash', 'Cheque']) : undefined,
        receiptNo: isPaid ? `RCPT${between(100000, 999999)}` : undefined,
        academicYear: '2025-26',
      })
    }
  }
  return out
}

function buildTimetable(): TimetableSlot[] {
  const out: TimetableSlot[] = []
  const days: TimetableSlot['day'][] = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
  const times = [
    ['08:30', '09:30'],
    ['09:30', '10:30'],
    ['10:45', '11:45'],
    ['11:45', '12:45'],
    ['14:00', '15:00'],
    ['15:00', '16:00'],
  ]
  let id = 1
  for (const year of YEAR_LEVELS) {
    // Each year only gets its phase-correct subjects (see academic.ts).
    const subjects = getAllowedSubjectsForYear(year)
    if (subjects.length === 0) continue
    for (const day of days) {
      for (const slot of times) {
        if (rand() > 0.25) {
          out.push({
            id: `TT${String(id++).padStart(5, '0')}`,
            day,
            startTime: slot[0],
            endTime: slot[1],
            subject: pick(subjects),
            faculty: `Dr. ${buildName()}`,
            room: `Room ${between(101, 510)}`,
            year,
            type: pick(['Lecture', 'Practical', 'Clinical', 'Tutorial', 'Seminar']),
          })
        }
      }
    }
  }
  return out
}

function buildAttendance(students: Student[]): AttendanceRecord[] {
  const out: AttendanceRecord[] = []
  let id = 1
  for (const s of students.slice(0, 80)) {
    // Attendance is recorded only for the student's phase-correct subjects.
    const subjects = getAllowedSubjectsForYear(s.year)
    if (subjects.length === 0) continue
    for (let d = 0; d < 20; d++) {
      const r = rand()
      const status: AttendanceRecord['status'] =
        r > 0.12 ? 'Present' : r > 0.07 ? 'Absent' : r > 0.03 ? 'Leave' : 'Late'
      out.push({
        id: `ATT${String(id++).padStart(6, '0')}`,
        studentId: s.id,
        studentName: s.name,
        date: dateMinusDays(d),
        subject: pick(subjects),
        status,
        markedBy: `FAC${String(between(1, 40)).padStart(4, '0')}`,
        markedVia: pick(['Mobile', 'Manual']),
      })
    }
  }
  return out
}

function buildExamResults(students: Student[]): ExamResult[] {
  const out: ExamResult[] = []
  const examTypes: ExamResult['examType'][] = ['Internal Assessment', 'Final', 'Practical', 'University']
  let id = 1
  for (const s of students.slice(0, 200)) {
    // Each student is examined only on their phase's prescribed subjects.
    const subjects = getAllowedSubjectsForYear(s.year)
    if (subjects.length === 0) continue
    for (const sub of subjects) {
      for (const et of examTypes) {
        const max = et === 'Internal Assessment' ? 40 : 100
        const obtained = between(Math.floor(max * 0.35), max - 2)
        const pct = (obtained / max) * 100
        const grade = pct >= 90 ? 'O' : pct >= 80 ? 'A+' : pct >= 70 ? 'A' : pct >= 60 ? 'B+' : pct >= 50 ? 'B' : 'F'
        out.push({
          id: `EXM${String(id++).padStart(6, '0')}`,
          studentId: s.id,
          studentName: s.name,
          subject: sub,
          examType: et,
          maxMarks: max,
          marksObtained: obtained,
          grade,
          academicYear: '2025-26',
          examDate: dateMinusDays(between(10, 120)),
          year: s.year,
        })
      }
    }
  }
  return out
}

function buildAssessments(count: number): Assessment[] {
  const out: Assessment[] = []
  for (let i = 0; i < count; i++) {
    // Assessments only target subjects valid for the assigned year.
    const year = pick(YEAR_LEVELS)
    const subjects = getAllowedSubjectsForYear(year)
    if (subjects.length === 0) continue
    const subject = pick(subjects)
    out.push({
      id: `ASN${String(i + 1).padStart(4, '0')}`,
      title:
        pick(['Case Study', 'Lab Report', 'Clinical Discussion', 'Assignment', 'Presentation']) +
        ' - ' +
        subject,
      subject,
      assignedBy: `Dr. ${buildName()}`,
      year,
      dueDate: dateAddDays(between(-10, 30)),
      totalMarks: pick([10, 20, 25, 50]),
      submissions: between(10, 90),
      totalStudents: between(80, 120),
      status: pick(['Open', 'Closed', 'Graded']),
      createdOn: dateMinusDays(between(1, 45)),
    })
  }
  return out
}

function buildCertificates(students: Student[]): Certificate[] {
  const out: Certificate[] = []
  const types: Certificate['type'][] = [
    'Transfer Certificate',
    'Character Certificate',
    'Bonafide',
    'Internship Completion',
    'NOC',
    'DCI',
    'RGUHS',
    'Fees Paid',
  ]
  for (let i = 0; i < 60; i++) {
    const s = pick(students)
    out.push({
      id: `CRT${String(i + 1).padStart(4, '0')}`,
      studentId: s.id,
      studentName: s.name,
      type: pick(types),
      issuedDate: dateMinusDays(between(0, 180)),
      status: pick(['Requested', 'Approved', 'Issued', 'Rejected']),
      certificateNo: `JJMMC/${pick(['TC', 'BF', 'CC', 'NOC'])}/${2025}/${String(i + 1).padStart(4, '0')}`,
      remarks: '',
    })
  }
  return out
}

function buildInternships(students: Student[]): Internship[] {
  const out: Internship[] = []
  // Internship rotations apply only to CRMI students (post-4th-year).
  const interns = students.filter((s) => s.year === 'Internship')
  for (let i = 0; i < interns.length; i++) {
    const s = interns[i]
    out.push({
      id: `INT${String(i + 1).padStart(4, '0')}`,
      studentId: s.id,
      studentName: s.name,
      department: pick(DEPARTMENTS),
      batch: `Batch ${between(1, 10)}`,
      startDate: dateMinusDays(between(0, 90)),
      endDate: dateAddDays(between(10, 300)),
      status: pick(['Upcoming', 'In Progress', 'Completed']),
      mentor: `Dr. ${buildName()}`,
      hospital: pick(['JJM General Hospital', 'Bapuji Hospital', 'District Hospital']),
      rating: rand() > 0.4 ? between(3, 5) : undefined,
    })
  }
  return out
}

function buildClinicalPostings(students: Student[]): ClinicalPosting[] {
  const out: ClinicalPosting[] = []
  // Clinical postings: Phase III (3rd & 4th) + CRMI (internship rotations).
  const upper = students.filter((s) => ['3rd Year', '4th Year', 'Final Year'].includes(s.year))
  const interns = students.filter((s) => s.year === 'Internship')
  let seq = 0
  const pushPosting = (s: Student) => {
    const total = between(80, 200)
    seq += 1
    out.push({
      id: `CPS${String(seq).padStart(4, '0')}`,
      studentId: s.id,
      studentName: s.name,
      department: pick(['General Medicine', 'General Surgery', 'OBG', 'Paediatrics', 'ENT', 'Ophthalmology']),
      unit: pick(['Unit 1', 'Unit 2', 'Unit 3']),
      batch: s.batch || `CP-${between(1, 8)}`,
      startDate: dateMinusDays(between(0, 60)),
      endDate: dateAddDays(between(0, 60)),
      staff: `Dr. ${buildName()}`,
      hoursCompleted: between(10, total),
      totalHours: total,
    })
  }
  for (const s of upper) pushPosting(s)
  for (const s of interns.slice(0, Math.min(interns.length, 120))) pushPosting(s)
  return out
}

function buildPayroll(faculty: Faculty[]): PayrollEntry[] {
  const months = ['Jan 2026', 'Feb 2026', 'Mar 2026', 'Apr 2026']
  const out: PayrollEntry[] = []
  let id = 1
  for (const f of faculty) {
    for (const m of months) {
      const basic = Math.floor(f.salary * 0.5)
      const hra = Math.floor(f.salary * 0.2)
      const da = Math.floor(f.salary * 0.15)
      const allowances = Math.floor(f.salary * 0.1)
      const deductions = between(1000, 3000)
      const pf = Math.floor(basic * 0.12)
      const tax = Math.floor(f.salary * 0.08)
      const net = basic + hra + da + allowances - deductions - pf - tax
      const isPaid = m !== 'Apr 2026'
      out.push({
        id: `PAY${String(id++).padStart(5, '0')}`,
        facultyId: f.id,
        facultyName: f.name,
        month: m,
        basic,
        hra,
        da,
        allowances,
        deductions,
        pf,
        tax,
        netPay: net,
        status: isPaid ? 'Paid' : 'Pending',
        paidOn: isPaid ? dateMinusDays(between(1, 30)) : undefined,
      })
    }
  }
  return out
}

/* ============================================================
 * STORE & INVENTORY — full workflow seed
 * ==========================================================*/

interface StoreBundle {
  departments: StoreDepartment[]
  groups: StoreGroup[]
  vendors: StoreVendor[]
  items: StoreItem[]
  purchases: StorePurchase[]
  indents: StoreIndent[]
  issues: StoreIssue[]
  ledger: StoreLedgerEntry[]
}

function buildStore(): StoreBundle {
  const departments: StoreDepartment[] = [
    { id: 'SDEP001', name: 'Main Store', head: 'Store Keeper', contact: '+91 98450 11555', location: 'Main Store', createdAt: dateMinusDays(500) },
    { id: 'SDEP002', name: 'Pharmacy (Sub Store)', head: 'Ramya B', contact: '+91 98450 11111', location: 'Sub Store', createdAt: dateMinusDays(400) },
    { id: 'SDEP003', name: 'OT Complex', head: 'Dr. Naveen K', contact: '+91 98450 11222', location: 'Main Store', createdAt: dateMinusDays(380) },
    { id: 'SDEP004', name: 'Pathology Lab', head: 'Dr. Suresh H', contact: '+91 98450 11333', location: 'Main Store', createdAt: dateMinusDays(360) },
    { id: 'SDEP005', name: 'Radiology', head: 'Dr. Lata V', contact: '+91 98450 11444', location: 'Main Store', createdAt: dateMinusDays(340) },
  ]

  const groups: StoreGroup[] = [
    { id: 'SGRP001', name: 'Medicines & Pharmacy', description: 'Tablets, syrups, injections, IV fluids', createdAt: dateMinusDays(400) },
    { id: 'SGRP002', name: 'Consumables', description: 'Gloves, syringes, gauze, cotton, masks', createdAt: dateMinusDays(400) },
    { id: 'SGRP003', name: 'Lab Reagents', description: 'Chemicals, stains, reagents', createdAt: dateMinusDays(400) },
    { id: 'SGRP004', name: 'Surgical Instruments', description: 'Reusable surgical instruments', createdAt: dateMinusDays(400) },
    { id: 'SGRP005', name: 'Stationery', description: 'Office & academic stationery', createdAt: dateMinusDays(400) },
    { id: 'SGRP006', name: 'Equipment', description: 'Machines, monitors, furniture', createdAt: dateMinusDays(400) },
  ]

  const vendors: StoreVendor[] = [
    { id: 'VEN001', name: 'MediSupply Co.', contactPerson: 'Rahul Shah', phone: '+91 98200 11001', email: 'sales@medisupply.in', address: 'Bangalore', gstin: '29ABCDE1234F1Z5', createdAt: dateMinusDays(500) },
    { id: 'VEN002', name: 'Karnataka Medical Traders', contactPerson: 'Anita K', phone: '+91 98200 11002', email: 'orders@kmtraders.in', address: 'Davangere', gstin: '29KMNOP5678G1Z9', createdAt: dateMinusDays(450) },
    { id: 'VEN003', name: 'Apex Laboratory Suppliers', contactPerson: 'Praveen M', phone: '+91 98200 11003', email: 'praveen@apexlabs.in', address: 'Mysore', gstin: '29APEXQ4567H1Z2', createdAt: dateMinusDays(420) },
    { id: 'VEN004', name: 'Lab Essentials Pvt Ltd', contactPerson: 'Geeta R', phone: '+91 98200 11004', email: 'contact@labessentials.in', address: 'Bangalore', gstin: '29LABXY1234J1Z0', createdAt: dateMinusDays(400) },
    { id: 'VEN005', name: 'Surgicare Instruments', contactPerson: 'Vinod P', phone: '+91 98200 11005', email: 'sales@surgicare.in', address: 'Hubli', gstin: '29SURGI9876K1Z3', createdAt: dateMinusDays(380) },
  ]

  const itemSeeds: { name: string; group: string; unit: string; unitPrice: number; hsn?: string }[] = [
    { name: 'Paracetamol 500mg Tab', group: 'Medicines & Pharmacy', unit: 'Tab', unitPrice: 1.2, hsn: '3004' },
    { name: 'Amoxicillin 500mg Cap', group: 'Medicines & Pharmacy', unit: 'Cap', unitPrice: 3.5, hsn: '3004' },
    { name: 'IV Fluid NS 500ml', group: 'Medicines & Pharmacy', unit: 'Bottle', unitPrice: 45, hsn: '3004' },
    { name: 'Insulin Inj 10ml', group: 'Medicines & Pharmacy', unit: 'Vial', unitPrice: 180 },
    { name: 'Surgical Gloves (Pair)', group: 'Consumables', unit: 'Pair', unitPrice: 8, hsn: '4015' },
    { name: 'Disposable Syringe 5ml', group: 'Consumables', unit: 'Pcs', unitPrice: 4, hsn: '9018' },
    { name: 'Cotton Roll 500g', group: 'Consumables', unit: 'Roll', unitPrice: 95 },
    { name: 'Gauze Bandage 4in', group: 'Consumables', unit: 'Roll', unitPrice: 22 },
    { name: 'Surgical Mask 3-Ply', group: 'Consumables', unit: 'Pcs', unitPrice: 2 },
    { name: 'Hydrogen Peroxide 500ml', group: 'Lab Reagents', unit: 'Bottle', unitPrice: 80, hsn: '2847' },
    { name: "Giemsa Stain 500ml", group: 'Lab Reagents', unit: 'Bottle', unitPrice: 320 },
    { name: 'Petri Dish 90mm', group: 'Lab Reagents', unit: 'Pcs', unitPrice: 18 },
    { name: 'Microscope Slides (Pack 50)', group: 'Lab Reagents', unit: 'Pack', unitPrice: 145 },
    { name: 'Surgical Scissor 6in', group: 'Surgical Instruments', unit: 'Pcs', unitPrice: 480 },
    { name: 'Scalpel Handle #3', group: 'Surgical Instruments', unit: 'Pcs', unitPrice: 220 },
    { name: 'Stethoscope Standard', group: 'Equipment', unit: 'Pcs', unitPrice: 1850 },
    { name: 'BP Monitor Digital', group: 'Equipment', unit: 'Pcs', unitPrice: 2400 },
    { name: 'A4 Paper Ream', group: 'Stationery', unit: 'Ream', unitPrice: 285 },
    { name: 'Whiteboard Marker (Pack 10)', group: 'Stationery', unit: 'Pack', unitPrice: 145 },
    { name: 'Prescription Pad', group: 'Stationery', unit: 'Pad', unitPrice: 35 },
  ]

  const items: StoreItem[] = itemSeeds.map((s, i) => {
    const mainStock = between(50, 3000)
    const subStock = between(10, 400)
    return {
      id: `ITM${String(i + 1).padStart(4, '0')}`,
      name: s.name,
      code: `IT-${String(i + 1).padStart(4, '0')}`,
      group: s.group,
      unit: s.unit,
      minStock: between(30, 150),
      reorderLevel: between(80, 200),
      unitPrice: s.unitPrice,
      hsnCode: s.hsn,
      mainStock,
      subStock,
      lastPurchase: dateMinusDays(between(2, 180)),
    }
  })

  const purchases: StorePurchase[] = []
  for (let i = 0; i < 12; i++) {
    const vendor = pick(vendors)
    const poItems = Array.from({ length: between(2, 5) }).map(() => {
      const it = pick(items)
      const qty = between(20, 400)
      return {
        itemId: it.id,
        itemName: it.name,
        quantity: qty,
        unitPrice: it.unitPrice,
        amount: Number((qty * it.unitPrice).toFixed(2)),
      }
    })
    const subtotal = Number(poItems.reduce((a, r) => a + r.amount, 0).toFixed(2))
    const gst = Number((subtotal * 0.12).toFixed(2))
    purchases.push({
      id: `PO${String(i + 1).padStart(4, '0')}`,
      billNo: `BILL/2026/${String(1000 + i)}`,
      vendorId: vendor.id,
      vendorName: vendor.name,
      purchaseDate: dateMinusDays(between(5, 120)),
      items: poItems,
      subtotal,
      gst,
      total: Number((subtotal + gst).toFixed(2)),
      status: pick(['Received', 'Received', 'Paid', 'Draft']),
      remarks: '',
      createdBy: 'Store Keeper',
    })
  }

  const indents: StoreIndent[] = []
  for (let i = 0; i < 10; i++) {
    const source: StoreIndent['source'] = i % 3 === 0 ? 'Sub Store' : 'Department'
    const dept = source === 'Sub Store' ? 'Pharmacy (Sub Store)' : pick(['OT Complex', 'Pathology Lab', 'Radiology', 'Casualty'])
    const period: StoreIndent['period'] =
      source === 'Sub Store' ? pick(['Monthly', 'Half-Yearly', 'Yearly']) : 'Adhoc'
    const inItems = Array.from({ length: between(2, 4) }).map(() => {
      const it = pick(items)
      const req = between(20, 200)
      return {
        itemId: it.id,
        itemName: it.name,
        requestedQty: req,
        issuedQty: rand() > 0.3 ? req : undefined,
        unit: it.unit,
      }
    })
    const fullyIssued = inItems.every((r) => r.issuedQty === r.requestedQty)
    const anyIssued = inItems.some((r) => r.issuedQty)
    indents.push({
      id: `IND${String(i + 1).padStart(4, '0')}`,
      indentNo: `IND/2026/${String(500 + i)}`,
      raisedBy: pick(['Dr. Naveen K', 'Dr. Suresh H', 'Ramya B', 'Dr. Lata V']),
      department: dept,
      source,
      period,
      raisedOn: dateMinusDays(between(1, 90)),
      requiredBy: dateAddDays(between(3, 30)),
      items: inItems,
      status: fullyIssued ? 'Issued' : anyIssued ? 'Partially Issued' : pick(['Pending', 'Approved']),
      approvedBy: anyIssued ? 'Store Keeper' : undefined,
    })
  }

  const issues: StoreIssue[] = []
  // department / sub-store issues
  for (let i = 0; i < 8; i++) {
    const ind = pick(indents.filter((x) => x.status !== 'Pending'))
    const issuedItems = ind.items
      .filter((r) => r.issuedQty)
      .map((r) => {
        const it = items.find((it) => it.id === r.itemId)!
        const qty = r.issuedQty!
        return {
          itemId: r.itemId,
          itemName: r.itemName,
          quantity: qty,
          unit: r.unit,
          unitPrice: it.unitPrice,
          amount: Number((qty * it.unitPrice).toFixed(2)),
        }
      })
    if (issuedItems.length === 0) continue
    issues.push({
      id: `ISU${String(i + 1).padStart(4, '0')}`,
      issueNo: `IS/2026/${String(700 + i)}`,
      from: 'Main Store',
      toType: ind.source === 'Sub Store' ? 'Sub Store' : 'Department',
      toName: ind.department,
      indentId: ind.id,
      issuedOn: dateMinusDays(between(1, 60)),
      issuedBy: 'Store Keeper',
      items: issuedItems,
      total: Number(issuedItems.reduce((a, r) => a + r.amount, 0).toFixed(2)),
    })
  }
  // sub-store → patient issues
  for (let i = 0; i < 6; i++) {
    const its = Array.from({ length: between(1, 3) }).map(() => {
      const it = pick(items.filter((x) => x.group === 'Medicines & Pharmacy'))
      const qty = between(1, 20)
      return {
        itemId: it.id,
        itemName: it.name,
        quantity: qty,
        unit: it.unit,
        unitPrice: it.unitPrice,
        amount: Number((qty * it.unitPrice).toFixed(2)),
      }
    })
    issues.push({
      id: `ISU-P${String(i + 1).padStart(4, '0')}`,
      issueNo: `PH/2026/${String(900 + i)}`,
      from: 'Sub Store',
      toType: 'Patient',
      toName: `OPD-${between(1000, 9999)}`,
      patientId: `P${between(10000, 99999)}`,
      issuedOn: dateMinusDays(between(0, 20)),
      issuedBy: 'Pharmacy',
      items: its,
      total: Number(its.reduce((a, r) => a + r.amount, 0).toFixed(2)),
    })
  }

  const ledger: StoreLedgerEntry[] = []
  let ledgerId = 1
  // Opening balances
  for (const it of items) {
    ledger.push({
      id: `LG${String(ledgerId++).padStart(5, '0')}`,
      date: dateMinusDays(180),
      itemId: it.id,
      itemName: it.name,
      location: 'Main Store',
      type: 'Opening',
      reference: '—',
      inQty: it.mainStock,
      outQty: 0,
      balance: it.mainStock,
      note: 'Opening balance',
    })
    ledger.push({
      id: `LG${String(ledgerId++).padStart(5, '0')}`,
      date: dateMinusDays(180),
      itemId: it.id,
      itemName: it.name,
      location: 'Sub Store',
      type: 'Opening',
      reference: '—',
      inQty: it.subStock,
      outQty: 0,
      balance: it.subStock,
      note: 'Opening balance',
    })
  }
  // from purchases (main store in)
  for (const p of purchases) {
    for (const r of p.items) {
      ledger.push({
        id: `LG${String(ledgerId++).padStart(5, '0')}`,
        date: p.purchaseDate,
        itemId: r.itemId,
        itemName: r.itemName,
        location: 'Main Store',
        type: 'Purchase',
        reference: p.billNo,
        inQty: r.quantity,
        outQty: 0,
        balance: 0,
      })
    }
  }
  // from issues (out + optional sub-store in)
  for (const is of issues) {
    for (const r of is.items) {
      ledger.push({
        id: `LG${String(ledgerId++).padStart(5, '0')}`,
        date: is.issuedOn,
        itemId: r.itemId,
        itemName: r.itemName,
        location: is.from,
        type:
          is.toType === 'Patient'
            ? 'Issue-Patient'
            : is.toType === 'Sub Store'
            ? 'Issue-SubStore'
            : 'Issue-Dept',
        reference: is.issueNo,
        inQty: 0,
        outQty: r.quantity,
        balance: 0,
      })
      if (is.toType === 'Sub Store') {
        ledger.push({
          id: `LG${String(ledgerId++).padStart(5, '0')}`,
          date: is.issuedOn,
          itemId: r.itemId,
          itemName: r.itemName,
          location: 'Sub Store',
          type: 'Purchase',
          reference: is.issueNo,
          inQty: r.quantity,
          outQty: 0,
          balance: 0,
        })
      }
    }
  }
  // Re-compute running balances per (item, location)
  ledger.sort((a, b) => (a.date < b.date ? -1 : 1))
  const running: Record<string, number> = {}
  for (const e of ledger) {
    const key = `${e.itemId}|${e.location}`
    running[key] = (running[key] || 0) + e.inQty - e.outQty
    e.balance = running[key]
  }

  return { departments, groups, vendors, items, purchases, indents, issues, ledger }
}

function buildFeedbacks(): Feedback[] {
  const out: Feedback[] = []
  for (let i = 0; i < 40; i++) {
    out.push({
      id: `FB${String(i + 1).padStart(4, '0')}`,
      respondentType: pick(['Student', 'Faculty', 'Parent']),
      respondent: buildName(),
      subject: pick([
        'Teaching Quality',
        'Infrastructure',
        'Clinical Exposure',
        'Hostel Facilities',
        'Administration',
        'Library Resources',
      ]),
      rating: between(3, 5),
      comment: pick([
        'Excellent experience overall.',
        'Could use more lab equipment.',
        'Faculty is very supportive.',
        'Canteen food quality needs improvement.',
        'Hostel Wi-Fi needs upgrade.',
        'Great clinical exposure at the hospital.',
      ]),
      date: dateMinusDays(between(1, 90)),
      category: pick(['Academic', 'Infrastructure', 'Administration', 'Co-curricular']),
    })
  }
  return out
}

function buildNotifications(): Notification[] {
  return [
    {
      id: 'N1',
      title: 'Fee Due Reminder',
      message: 'Tuition fee for Q2 is due in 5 days.',
      date: dateMinusDays(1),
      read: false,
      type: 'warning',
    },
    {
      id: 'N2',
      title: 'New Assessment Posted',
      message: 'Pathology Case Study has been assigned.',
      date: dateMinusDays(2),
      read: false,
      type: 'info',
    },
    {
      id: 'N3',
      title: 'Attendance Shortage',
      message: 'Your attendance is below 75% in Physiology.',
      date: dateMinusDays(3),
      read: true,
      type: 'error',
    },
    {
      id: 'N4',
      title: 'Exam Results Published',
      message: 'Internal Assessment 2 results are now available.',
      date: dateMinusDays(5),
      read: true,
      type: 'success',
    },
    {
      id: 'N5',
      title: 'Clinical Posting Schedule',
      message: 'New posting schedule released for Medicine department.',
      date: dateMinusDays(7),
      read: true,
      type: 'info',
    },
  ]
}

function buildUsers(faculty: Faculty[], students: Student[]): User[] {
  return buildDemoUsers(faculty, students)
}

// Canonical demo accounts shown on the login page. Each is keyed by a
// stable id so we can repair them in place if they ever get corrupted.
// Names, emails and passwords are deliberately fixed (not random) so
// the login screen always shows sensible credentials.
export const DEMO_ACCOUNT_IDS = {
  ADMIN: 'U-ADMIN',
  PRINCIPAL: 'U-PRINCIPAL',
  HOD: 'U-HOD-0',
  FACULTY: 'U-FACULTY',
  STUDENT: 'U-STUDENT',
  PARENT: 'U-PARENT',
  STORE: 'U-STORE',
} as const

const TODAY = () => new Date().toISOString().slice(0, 10)

export function buildDemoUsers(faculty: Faculty[], students: Student[]): User[] {
  const users: User[] = []

  users.push({
    id: DEMO_ACCOUNT_IDS.ADMIN,
    name: 'Dr. Anil Kumar Reddy',
    email: 'admin@jjmmc.edu.in',
    role: 'admin',
    department: 'Administration',
    phone: '+91 98450 12345',
    password: 'Admin@123',
    passwordIssued: TODAY(),
  })

  // Principal — link to the seeded principal faculty record so role-based
  // pages still work, but use a fixed display email and password.
  const principal = faculty.find((f) => f.isPrincipal)
  users.push({
    id: DEMO_ACCOUNT_IDS.PRINCIPAL,
    name: 'Dr. Suresh M. Bhushannavar',
    email: 'principal@jjmmc.edu.in',
    role: 'principal',
    department: principal?.department || 'General Medicine',
    phone: '+91 98450 56700',
    linkedId: principal?.id,
    password: 'Principal@123',
    passwordIssued: TODAY(),
  })

  // HOD — Anatomy department, the canonical "first year" department.
  const hodAnatomy = faculty.find((f) => f.isHOD && !f.isPrincipal && f.department === 'Anatomy')
    || faculty.find((f) => f.isHOD && !f.isPrincipal)
  users.push({
    id: DEMO_ACCOUNT_IDS.HOD,
    name: 'Dr. Divya R. Menon',
    email: 'hod.anatomy@jjmmc.edu.in',
    role: 'hod',
    department: hodAnatomy?.department || 'Anatomy',
    phone: '+91 98450 33401',
    linkedId: hodAnatomy?.id,
    password: 'Hod@123',
    passwordIssued: TODAY(),
  })

  const facDemo = faculty[3]
  users.push({
    id: DEMO_ACCOUNT_IDS.FACULTY,
    name: 'Dr. Ananya S. Iyer',
    email: 'faculty@jjmmc.edu.in',
    role: 'faculty',
    department: facDemo?.department || 'Physiology',
    phone: '+91 98450 88210',
    linkedId: facDemo?.id,
    password: 'Faculty@123',
    passwordIssued: TODAY(),
  })

  // Student & Parent — linked to the first seeded student so all the
  // demo pages (timetable, attendance, fees, exams …) have rich data.
  const stu = students[0]
  users.push({
    id: DEMO_ACCOUNT_IDS.STUDENT,
    name: stu?.name || 'Aarav Sharma',
    email: 'student@jjmmc.edu.in',
    role: 'student',
    department: stu?.department || 'Anatomy',
    phone: stu?.phone || '+91 98450 77810',
    linkedId: stu?.id,
    password: 'Student@123',
    passwordIssued: TODAY(),
  })

  users.push({
    id: DEMO_ACCOUNT_IDS.PARENT,
    name: stu?.parentName || stu?.fatherName || 'Rajesh Sharma',
    email: 'parent@jjmmc.edu.in',
    role: 'parent',
    phone: stu?.parentPhone || stu?.fatherMobile || '+91 98450 77811',
    linkedId: stu?.id,
    password: 'Parent@123',
    passwordIssued: TODAY(),
  })

  users.push({
    id: DEMO_ACCOUNT_IDS.STORE,
    name: 'Rajesh Patil',
    email: 'store@jjmmc.edu.in',
    role: 'storekeeper',
    department: 'Store',
    phone: '+91 98450 11555',
    password: 'Store@123',
    passwordIssued: TODAY(),
  })

  return users
}

// True if a user record looks corrupted / not "demo-quality".
export function isDemoUserBroken(u: User | undefined): boolean {
  if (!u) return true
  if (!u.email || !u.email.includes('@') || u.email.length < 5) return true
  if (!u.name || u.name.trim().length < 3) return true
  return false
}

export function buildSeed() {
  const students = buildStudents(320)
  applyHandwrittenStudentCleanups(students)
  const faculty = buildFaculty(60)
  markClinicalFacultyInternshipPermit(faculty)
  const admissions = buildAdmissions(45)
  const fees = buildFees(students)
  const timetable = buildTimetable()
  const attendance = buildAttendance(students)
  const results = buildExamResults(students)
  const assessments = buildAssessments(22)
  const certificates = buildCertificates(students)
  const internships = buildInternships(students)
  sanitizeInternshipHospitals(internships)
  const postings = buildClinicalPostings(students)
  const payroll = buildPayroll(faculty)
  const storeBundle = buildStore()
  const feedback = buildFeedbacks()
  const notifications = buildNotifications()
  const lms = buildLMSResources()
  const users = buildUsers(faculty, students)
  const batches = defaultAcademicBatches()
  const rooms = defaultRoomMasters()

  return {
    users,
    students,
    faculty,
    admissions,
    fees,
    timetable,
    attendance,
    results,
    assessments,
    certificates,
    internships,
    postings,
    payroll,
    // Legacy single-list shortcut for older pages.
    store: storeBundle.items,
    // Full store sub-entity graph.
    storeDepartments: storeBundle.departments,
    storeGroups: storeBundle.groups,
    storeVendors: storeBundle.vendors,
    storeItems: storeBundle.items,
    storePurchases: storeBundle.purchases,
    storeIndents: storeBundle.indents,
    storeIssues: storeBundle.issues,
    storeLedger: storeBundle.ledger,
    feedback,
    lms,
    notifications,
    departments: DEPARTMENTS,
    years: YEAR_LEVELS,
    batches,
    rooms,
  }
}

function buildLMSResources(): LMSResource[] {
  const now = new Date()
  const iso = (daysAgo: number) => {
    const d = new Date(now)
    d.setDate(d.getDate() - daysAgo)
    return d.toISOString().slice(0, 10)
  }
  return [
    {
      id: 'LMS001',
      title: 'Introduction to Human Anatomy',
      description:
        'Overview of the human body, anatomical planes and terminology. Recommended for 1st year MBBS students.',
      kind: 'video',
      url: 'https://www.youtube.com/watch?v=2uRaUnZPbDI',
      subject: 'Anatomy',
      year: '1st Year',
      department: 'Anatomy',
      tags: ['foundation', 'orientation'],
      visibility: 'unlisted',
      uploadedBy: 'U-FAC0002',
      uploadedByName: 'Dr. Suresh Hanagavadi',
      uploadedAt: iso(8),
      views: 184,
    },
    {
      id: 'LMS002',
      title: 'Cardiovascular Physiology — Lecture 3',
      description:
        'Detailed walkthrough of the cardiac cycle, ECG waveforms and heart sounds.',
      kind: 'video',
      url: 'https://www.youtube.com/watch?v=CWFyxn0qDEU',
      subject: 'Physiology',
      year: '1st Year',
      department: 'Physiology',
      tags: ['heart', 'ECG'],
      visibility: 'unlisted',
      uploadedBy: 'U-FAC0001',
      uploadedByName: 'Dr. Varadendra Kulkarni',
      uploadedAt: iso(5),
      views: 96,
    },
    {
      id: 'LMS003',
      title: 'Histology slides — Epithelial tissue',
      description: 'Reference slide set covering simple, stratified and pseudostratified epithelia.',
      kind: 'image',
      imageData:
        'https://images.unsplash.com/photo-1559757175-08eeb7b5db0a?auto=format&fit=crop&w=1200&q=60',
      subject: 'Anatomy',
      year: '1st Year',
      department: 'Anatomy',
      tags: ['histology', 'slides'],
      visibility: 'public',
      allowDownload: true,
      uploadedBy: 'U-FAC0002',
      uploadedByName: 'Dr. Suresh Hanagavadi',
      uploadedAt: iso(14),
      views: 42,
    },
    {
      id: 'LMS004',
      title: 'Pharmacology Reference — Antihypertensives',
      description: 'External open-access reference from NIH / PubMed for quick revision.',
      kind: 'link',
      url: 'https://www.ncbi.nlm.nih.gov/books/NBK554579/',
      subject: 'Pharmacology',
      year: '2nd Year',
      department: 'Pharmacology',
      tags: ['reference', 'revision'],
      visibility: 'public',
      uploadedBy: 'U-admin',
      uploadedByName: 'Administrator',
      uploadedAt: iso(2),
      views: 21,
    },
    {
      id: 'LMS005',
      title: 'OSCE Examination Guidelines — 2025 Batch',
      description:
        'Important instructions for the upcoming OSCE stations. Please read thoroughly before the exam.',
      kind: 'note',
      body:
        'Dear Students,\n\nThe OSCE rotation for the 2025 batch will be held from March 10–20.\n\nStations:\n1. History taking\n2. General examination\n3. System-specific examination\n4. Communication skills\n5. Procedural skill (Suturing / Cannulation)\n\nReport 30 minutes early. Carry hall ticket, ID card, stethoscope and pen-torch.',
      year: 'All',
      department: 'General Medicine',
      visibility: 'restricted',
      tags: ['OSCE', 'exam'],
      uploadedBy: 'U-principal',
      uploadedByName: 'Principal',
      uploadedAt: iso(1),
      views: 211,
    },
  ]
}

export type SeedData = ReturnType<typeof buildSeed>
