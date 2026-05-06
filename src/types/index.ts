export type Role =
  | 'admin'
  | 'principal'
  | 'hod'
  | 'faculty'
  | 'student'
  | 'parent'
  | 'storekeeper'

export interface User {
  id: string
  name: string
  email: string
  role: Role
  department?: string
  avatar?: string
  phone?: string
  linkedId?: string
  password?: string
  passwordIssued?: string
  mustChangePassword?: boolean
}

export type YearLevel = '1st Year' | '2nd Year' | '3rd Year' | '4th Year' | 'Final Year' | 'Internship'

/** Master: physical teaching space (lecture hall / lab). */
export interface RoomMaster {
  id: string
  name: string
  building?: string
  capacity: number
  type: 'Lecture Hall' | 'Laboratory' | 'Seminar' | 'Clinical Skills' | 'Tutorial'
}

/** Master: MBBS admission batch with optional sub-cohort sizes (e.g. 60+60+60+60). */
export interface AcademicBatch {
  id: string
  name: string
  /** Sub-group sizes within the batch (e.g. [60,60,60,60] for Batch 1). */
  cohortSizes: number[]
  academicYearLabel?: string
}

export interface Student {
  id: string
  rollNo: string
  name: string
  email: string
  phone: string
  year: YearLevel
  department: string
  admissionDate: string
  dob: string
  gender: 'Male' | 'Female' | 'Other'
  bloodGroup: string
  address: string
  parentName: string
  parentPhone: string
  photo?: string
  status: 'Active' | 'Dropped' | 'On Leave'
  feesDue: number
  feesPaid: number
  mentor?: string
  documentsVerified: boolean

  courseType?: string
  batch?: string
  seatAlloted?: string
  /** Phase I (1st Year): one of Anatomy / Physiology / Biochemistry — the three mandatory subjects; value is the student’s home department among them. */
  subjectAlloted?: string
  pucRegNo?: string
  motherTongue?: string
  religion?: string
  city?: string
  pinCode?: string
  aadharNumber?: string
  panCardNo?: string
  permanentAddress?: string
  permanentCity?: string
  state?: string
  permanentPincode?: string
  fatherName?: string
  fatherMobile?: string
  fatherAadhar?: string
  fatherPanCard?: string
  fatherEmail?: string
  motherName?: string
  motherMobile?: string
  motherEmail?: string
  studentWhatsapp?: string
  fatherWhatsapp?: string
  motherWhatsapp?: string
  applicationNo?: string
  feesReceiptNo?: string
  permanentState?: string
  /**
   * Phase promotion only: per subject, force cleared (true) or pending (false).
   * Omitted keys use Final / University exam rows as usual.
   */
  phaseSummativeOverrides?: Partial<Record<string, boolean>>
}

export interface Faculty {
  id: string
  empId: string
  name: string
  email: string
  phone: string
  department: string
  designation: string
  qualification: string
  experience: number
  joinDate: string
  dob: string
  gender: 'Male' | 'Female' | 'Other'
  address: string
  bankAccount: string
  ifsc: string
  pan: string
  photo?: string
  salary: number
  status: 'Active' | 'Retired'
  assignedYears: YearLevel[]
  mentorFor: string[]
  publications: number
  isHOD?: boolean
  isPrincipal?: boolean
  /** Clinical faculty allowed to access Internship module (others are hidden). */
  permittedForInternship?: boolean
}

export interface Admission {
  id: string
  applicationNo: string
  name: string
  email: string
  phone: string
  course: string
  appliedOn: string
  status: 'Pending' | 'Under Review' | 'Approved' | 'Rejected' | 'Enrolled'
  documentsUploaded: number
  documentsVerified: number
  caseWorker?: string
  feePackage?: string
  paymentStatus: 'Pending' | 'Paid' | 'Partial'
  remarks?: string
}

export type FeeCategory =
  | 'Admission'
  | 'Tuition'
  | 'Examination'
  | 'Mess'
  | 'Re-totalling'
  | 'Library'
  | 'General'

export interface FeeTransaction {
  id: string
  studentId: string
  studentName: string
  category: FeeCategory
  amount: number
  dueDate: string
  paidDate?: string
  status: 'Paid' | 'Pending' | 'Overdue' | 'Partial'
  mode?: 'Online' | 'Cash' | 'Cheque' | 'NEFT'
  receiptNo?: string
  academicYear: string
}

export type AttendanceStatus = 'Present' | 'Absent' | 'Leave' | 'Late'

export interface AttendanceRecord {
  id: string
  studentId: string
  studentName: string
  date: string
  /** Optional session label, e.g. "08:30–09:30" or "Practical AM". */
  sessionTime?: string
  subject: string
  status: AttendanceStatus
  markedBy: string
  markedVia: 'Mobile' | 'Manual'
}

export interface TimetableSlot {
  id: string
  day: 'Mon' | 'Tue' | 'Wed' | 'Thu' | 'Fri' | 'Sat'
  startTime: string
  endTime: string
  subject: string
  faculty: string
  room: string
  year: YearLevel
  type: 'Lecture' | 'Practical' | 'Clinical' | 'Tutorial' | 'Seminar'
}

export type ExamType = 'Internal Assessment' | 'Final' | 'Practical' | 'Viva' | 'University'

export interface ExamResult {
  id: string
  studentId: string
  studentName: string
  subject: string
  examType: ExamType
  maxMarks: number
  marksObtained: number
  grade: string
  academicYear: string
  examDate: string
  year: YearLevel
}

export interface Assessment {
  id: string
  title: string
  subject: string
  assignedBy: string
  year: YearLevel
  dueDate: string
  totalMarks: number
  submissions: number
  totalStudents: number
  status: 'Open' | 'Closed' | 'Graded'
  createdOn: string
}

export interface Certificate {
  id: string
  studentId: string
  studentName: string
  type:
    | 'Transfer Certificate'
    | 'Character Certificate'
    | 'Bonafide'
    | 'Internship Completion'
    | 'NOC'
    | 'DCI'
    | 'RGUHS'
    | 'Fees Paid'
  issuedDate: string
  status: 'Requested' | 'Approved' | 'Issued' | 'Rejected'
  remarks?: string
  certificateNo: string
}

export interface Internship {
  id: string
  studentId: string
  studentName: string
  department: string
  batch: string
  startDate: string
  endDate: string
  status: 'Upcoming' | 'In Progress' | 'Completed'
  mentor: string
  hospital: string
  rating?: number
}

export interface ClinicalPosting {
  id: string
  studentId: string
  studentName: string
  department: string
  unit: string
  batch: string
  startDate: string
  endDate: string
  staff: string
  hoursCompleted: number
  totalHours: number
}

export interface PayrollEntry {
  id: string
  facultyId: string
  facultyName: string
  month: string
  basic: number
  hra: number
  da: number
  allowances: number
  deductions: number
  pf: number
  tax: number
  netPay: number
  status: 'Pending' | 'Paid' | 'Processed'
  paidOn?: string
}

/* ============================================================
 * STORE & INVENTORY
 * Main Store + Sub Store workflow
 * ==========================================================*/

export type StoreLocation = 'Main Store' | 'Sub Store'

/** Master: purchasing / issuing department. */
export interface StoreDepartment {
  id: string
  name: string
  head?: string
  contact?: string
  location: StoreLocation
  createdAt: string
}

/** Master: category/group an item belongs to. */
export interface StoreGroup {
  id: string
  name: string
  description?: string
  createdAt: string
}

/** Master: vendor / supplier. */
export interface StoreVendor {
  id: string
  name: string
  contactPerson?: string
  phone?: string
  email?: string
  address?: string
  gstin?: string
  createdAt: string
}

/** Master: item. Stock is tracked separately via ledger but we keep a denormalized current value. */
export interface StoreItem {
  id: string
  name: string
  code?: string
  group: string
  unit: string
  minStock: number
  reorderLevel?: number
  unitPrice: number
  hsnCode?: string
  /** Current on-hand stock in the MAIN store. */
  mainStock: number
  /** Current on-hand stock in the SUB store (pharmacy / consumables). */
  subStock: number
  lastPurchase?: string
  notes?: string
}

/** Purchase (inwarding) from a vendor to Main Store. */
export interface StorePurchase {
  id: string
  billNo: string
  vendorId: string
  vendorName: string
  purchaseDate: string
  items: {
    itemId: string
    itemName: string
    quantity: number
    unitPrice: number
    amount: number
  }[]
  subtotal: number
  gst: number
  total: number
  status: 'Draft' | 'Received' | 'Paid' | 'Cancelled'
  remarks?: string
  createdBy: string
}

/** Indent raised by a department / sub-store to Main Store. */
export interface StoreIndent {
  id: string
  indentNo: string
  raisedBy: string
  department: string
  source: 'Department' | 'Sub Store'
  /** Periodicity for sub-store indents. */
  period?: 'Monthly' | 'Half-Yearly' | 'Yearly' | 'Adhoc'
  raisedOn: string
  requiredBy?: string
  items: {
    itemId: string
    itemName: string
    requestedQty: number
    issuedQty?: number
    unit: string
  }[]
  status: 'Pending' | 'Approved' | 'Partially Issued' | 'Issued' | 'Rejected'
  approvedBy?: string
  remarks?: string
}

/** Issue note — stock moving out of a store. */
export interface StoreIssue {
  id: string
  issueNo: string
  from: StoreLocation
  toType: 'Department' | 'Sub Store' | 'Patient'
  toName: string
  /** Linked indent if applicable (sub-store / department issue). */
  indentId?: string
  /** Linked patient id / OPD no for sub-store → patient issues. */
  patientId?: string
  issuedOn: string
  issuedBy: string
  items: {
    itemId: string
    itemName: string
    quantity: number
    unit: string
    unitPrice: number
    amount: number
  }[]
  total: number
  remarks?: string
}

/** A single stock-ledger movement. */
export interface StoreLedgerEntry {
  id: string
  date: string
  itemId: string
  itemName: string
  location: StoreLocation
  type: 'Purchase' | 'Issue-Dept' | 'Issue-SubStore' | 'Issue-Patient' | 'Adjustment' | 'Opening'
  reference?: string
  inQty: number
  outQty: number
  balance: number
  note?: string
}

export interface Feedback {
  id: string
  respondentType: 'Student' | 'Faculty' | 'Parent'
  respondent: string
  subject: string
  rating: number
  comment: string
  date: string
  category: string
}

export interface Notification {
  id: string
  title: string
  message: string
  date: string
  read: boolean
  type: 'info' | 'success' | 'warning' | 'error'
  targetRole?: Role
}

export type LMSResourceKind = 'video' | 'image' | 'link' | 'note'

export type LMSVisibility = 'public' | 'unlisted' | 'restricted'

export interface LMSResource {
  id: string
  title: string
  description?: string
  kind: LMSResourceKind
  /** For video/link: external URL. Ignored for note (uses `body`). */
  url?: string
  /** For image: base64 data URI or remote URL. */
  imageData?: string
  /** Optional poster/thumbnail for videos (base64 or URL). */
  thumbnail?: string
  /** Note body (markdown-lite plain text). */
  body?: string
  subject?: string
  year?: YearLevel | 'All'
  department?: string
  tags?: string[]
  visibility: LMSVisibility
  allowDownload?: boolean
  uploadedBy: string
  uploadedByName: string
  uploadedAt: string
  /** For tracking plays/views locally. */
  views?: number
}
