import { useState, type ReactNode } from 'react'
import { Navigate } from 'react-router-dom'
import PageHeader from '@/components/PageHeader'
import { useData, setData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import { Award, Plus, Printer } from 'lucide-react'
import DataTable, { type Column } from '@/components/DataTable'
import { StatusBadge } from '@/components/StatusBadge'
import type { Certificate, Student } from '@/types'
import Modal from '@/components/Modal'
import { phaseLabelForYear } from '@/data/academic'

export default function CertificatesPage() {
  const { user } = useAuth()
  const certs = useData((d) => d.certificates)
  const students = useData((d) => d.students)

  // Certificates are reserved for Admin / Principal — HOD & faculty are blocked.
  if (user && user.role !== 'admin' && user.role !== 'principal') {
    return <Navigate to="/dashboard" replace />
  }
  const [open, setOpen] = useState(false)
  const [printCert, setPrintCert] = useState<Certificate | null>(null)

  function issue(id: string) {
    setData((d) => {
      const c = d.certificates.find((x) => x.id === id)
      if (c) c.status = 'Issued'
      return d
    })
  }

  const columns: Column<Certificate>[] = [
    { key: 'certificateNo', header: 'Cert No', sortable: true },
    { key: 'studentName', header: 'Student', sortable: true },
    { key: 'type', header: 'Type', sortable: true },
    { key: 'issuedDate', header: 'Date', sortable: true },
    { key: 'status', header: 'Status', render: (c) => <StatusBadge status={c.status} /> },
    {
      key: 'action',
      header: '',
      render: (c) => (
        <div className="flex gap-1">
          {c.status !== 'Issued' && (
            <button className="btn-primary !py-1.5" onClick={() => issue(c.id)}>
              Approve
            </button>
          )}
          <button className="btn-secondary !py-1.5" onClick={() => setPrintCert(c)}>
            <Printer className="w-3.5 h-3.5" /> Print
          </button>
        </div>
      ),
    },
  ]

  function request(data: { studentId: string; type: Certificate['type'] }) {
    const s = students.find((x) => x.id === data.studentId)
    if (!s) return
    setData((d) => {
      d.certificates.unshift({
        id: `CRT${Date.now()}`,
        studentId: s.id,
        studentName: s.name,
        type: data.type,
        issuedDate: new Date().toISOString().slice(0, 10),
        status: 'Requested',
        certificateNo: `JJMMC/${data.type.charAt(0)}/${new Date().getFullYear()}/${String(d.certificates.length + 1).padStart(4, '0')}`,
      })
      return d
    })
    setOpen(false)
  }

  return (
    <div>
      <PageHeader
        title="Certificates"
        subtitle="Issue TC, Bonafide, Character, NOC, RGUHS, Internship Completion & more"
        icon={Award}
        actions={
          <button className="btn-primary" onClick={() => setOpen(true)}>
            <Plus className="w-4 h-4" /> Request Certificate
          </button>
        }
      />

      <DataTable columns={columns} rows={certs} pageSize={12} />

      <RequestModal open={open} onClose={() => setOpen(false)} students={students} onSubmit={request} />
      {printCert && <PrintModal cert={printCert} onClose={() => setPrintCert(null)} />}
    </div>
  )
}

function RequestModal({
  open,
  onClose,
  students,
  onSubmit,
}: {
  open: boolean
  onClose: () => void
  students: any[]
  onSubmit: (d: { studentId: string; type: Certificate['type'] }) => void
}) {
  const [studentId, setStudentId] = useState(students[0]?.id || '')
  const [type, setType] = useState<Certificate['type']>('Bonafide')

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Request Certificate"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Cancel</button>
          <button className="btn-primary" onClick={() => onSubmit({ studentId, type })}>Submit Request</button>
        </>
      }
    >
      <div className="space-y-3">
        <div>
          <label className="label">Student</label>
          <select className="input" value={studentId} onChange={(e) => setStudentId(e.target.value)}>
            {students.slice(0, 100).map((s) => (
              <option key={s.id} value={s.id}>{s.name} — {s.rollNo}</option>
            ))}
          </select>
        </div>
        <div>
          <label className="label">Certificate Type</label>
          <select className="input" value={type} onChange={(e) => setType(e.target.value as Certificate['type'])}>
            <option>Transfer Certificate</option>
            <option>Character Certificate</option>
            <option>Bonafide</option>
            <option>Internship Completion</option>
            <option>NOC</option>
            <option>DCI</option>
            <option>RGUHS</option>
            <option>Fees Paid</option>
          </select>
        </div>
      </div>
    </Modal>
  )
}

function PrintModal({ cert, onClose }: { cert: Certificate; onClose: () => void }) {
  const student = useData((d) => d.students.find((s) => s.id === cert.studentId))

  return (
    <Modal
      open={true}
      onClose={onClose}
      title={certificateHeading(cert.type)}
      size="lg"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>Close</button>
          <button className="btn-primary" onClick={() => window.print()}>
            <Printer className="w-4 h-4" /> Print
          </button>
        </>
      }
    >
      <CertificateTemplate cert={cert} student={student} />
    </Modal>
  )
}

const COLLEGE = {
  name: 'J.J.M. MEDICAL COLLEGE',
  parent: 'Bapuji Educational Association (R.)',
  address: 'M.C.C. \u2018B\u2019 Block, Davangere \u2013 577 004, Karnataka, India',
  affiliation: 'Affiliated to Rajiv Gandhi University of Health Sciences, Karnataka',
  recognition: 'Recognised by the National Medical Commission, New Delhi',
  phone: '+91 (8192) 231 285',
  email: 'principal@jjmmc.edu.in',
}

function CertificateTemplate({ cert, student }: { cert: Certificate; student: Student | undefined }) {
  const accent = certificateAccent(cert.type)
  const refNo = cert.certificateNo
  const placeOfIssue = 'Davangere'
  const formalDate = formatLongDate(cert.issuedDate)

  return (
    <div
      className="printable bg-white p-10 border-4 border-double rounded-lg relative overflow-hidden"
      style={{ borderColor: accent.border }}
    >
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 flex items-center justify-center select-none"
        style={{
          color: accent.watermark,
          fontSize: 96,
          fontWeight: 800,
          letterSpacing: '0.18em',
          transform: 'rotate(-22deg)',
          opacity: 0.07,
        }}
      >
        JJMMC
      </div>

      <div className="relative">
        <div className="text-center">
          <div className="text-[10px] tracking-[0.35em] text-slate-500 font-semibold">
            {COLLEGE.parent}
          </div>
          <div
            className="text-2xl font-extrabold mt-1 tracking-wide"
            style={{ color: accent.heading }}
          >
            {COLLEGE.name}
          </div>
          <div className="text-[12px] text-slate-700 mt-0.5">{COLLEGE.address}</div>
          <div className="text-[11px] text-slate-500">{COLLEGE.affiliation}</div>
          <div className="text-[11px] text-slate-500">{COLLEGE.recognition}</div>
          <div className="w-24 h-0.5 mx-auto my-4" style={{ background: accent.border }} />
          <h2
            className="text-[22px] font-bold uppercase"
            style={{ color: accent.heading, letterSpacing: '0.18em' }}
          >
            {certificateHeading(cert.type)}
          </h2>
          <div className="text-[11px] text-slate-500 mt-1">
            Ref. No: <b>{refNo}</b> &nbsp;·&nbsp; Date of Issue: <b>{formalDate}</b>
          </div>
        </div>

        <div className="mt-6 flex gap-6">
          <div
            className="w-28 h-32 border-2 border-dashed flex items-center justify-center text-[10px] text-slate-400 text-center px-2 shrink-0"
            style={{ borderColor: accent.border }}
          >
            Affix recent passport-size photograph
          </div>

          <div className="flex-1 grid grid-cols-2 gap-x-6 gap-y-1.5 text-[12.5px] text-slate-700 self-center">
            {student && (
              <>
                <Field label="Name of the Candidate" value={cert.studentName.toUpperCase()} />
                <Field label="Register No. / Roll No." value={student.rollNo} />
                <Field
                  label={`${student.gender === 'Female' ? 'D' : 'S'}/o`}
                  value={student.fatherName || student.parentName}
                />
                <Field label="Date of Birth" value={formatLongDate(student.dob)} />
                <Field
                  label="Course"
                  value={`M.B.B.S. (${phaseLabelForYear(student.year)})`}
                />
                <Field label="Department" value={student.department} />
                {student.batch && <Field label="Batch" value={student.batch} />}
                {student.applicationNo && (
                  <Field label="Application No." value={student.applicationNo} />
                )}
              </>
            )}
            {!student && (
              <Field label="Name of the Candidate" value={cert.studentName.toUpperCase()} />
            )}
          </div>
        </div>

        <div className="mt-7 text-slate-800 leading-relaxed text-[14px] space-y-3 text-justify">
          <CertificateBody cert={cert} student={student} />
        </div>

        <div className="mt-10 grid grid-cols-3 gap-6 text-[11px] text-slate-700">
          <div>
            <div className="text-slate-500">Place</div>
            <div className="font-semibold mt-0.5">{placeOfIssue}</div>
            <div className="mt-3 text-slate-500">Date</div>
            <div className="font-semibold mt-0.5">{formalDate}</div>
          </div>
          <div className="flex flex-col items-center justify-end">
            <div
              className="w-24 h-24 rounded-full border-2 border-dashed flex items-center justify-center text-[9px] text-slate-400 text-center"
              style={{ borderColor: accent.border }}
            >
              College Seal
            </div>
          </div>
          <div className="text-right">
            <div className="h-12" />
            <div className="border-t border-slate-500 pt-1 inline-block min-w-[160px]">
              <div className="font-semibold">Dr. {fakeAuthorityName(cert.type)}</div>
              <div className="text-slate-500">{authorityFor(cert.type)}</div>
            </div>
          </div>
        </div>

        <div className="mt-6 text-[10px] text-slate-400 border-t border-slate-200 pt-2 flex justify-between">
          <span>This certificate is computer-generated and is valid only when signed and sealed.</span>
          <span>Verify at: {COLLEGE.email}</span>
        </div>
      </div>
    </div>
  )
}

function Field({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="flex gap-1">
      <span className="text-slate-500 min-w-[160px]">{label}</span>
      <span className="font-semibold">: {value}</span>
    </div>
  )
}

function CertificateBody({ cert, student }: { cert: Certificate; student: Student | undefined }) {
  const name = student?.name ?? cert.studentName
  const roll = student?.rollNo ?? '—'
  const year = student ? phaseLabelForYear(student.year) : '—'
  const dept = student?.department ?? '—'
  const acad = academicYearLabel(cert.issuedDate)
  const father = student?.fatherName || student?.parentName || '—'
  const dob = student ? formatLongDate(student.dob) : '—'
  const admission = student ? formatLongDate(student.admissionDate) : '—'
  const formalDate = formatLongDate(cert.issuedDate)

  switch (cert.type) {
    case 'Bonafide':
      return (
        <>
          <p>
            This is to certify that <b>Mr./Ms. {name}</b>, S/o-D/o <b>{father}</b>, born on{' '}
            <b>{dob}</b>, is a <b>BONAFIDE STUDENT</b> of this institution, currently pursuing the{' '}
            <b>{year}</b> of the M.B.B.S. degree course in the Department of <b>{dept}</b> for the
            academic year <b>{acad}</b>.
          </p>
          <p>
            The candidate was admitted to this college on <b>{admission}</b> against Register No.{' '}
            <b>{roll}</b> and is presently on the rolls of this institution.
          </p>
          <p>
            This certificate is issued at the candidate's request for{' '}
            <b>scholarship / passport / educational loan / banking / travel concession</b> purposes
            and for no other purpose whatsoever.
          </p>
        </>
      )

    case 'Transfer Certificate':
      return (
        <>
          <p className="text-center font-bold tracking-wider text-slate-700">
            (Issued under the regulations of the Rajiv Gandhi University of Health Sciences, Karnataka)
          </p>
          <ol className="list-decimal pl-6 space-y-1.5">
            <li>Name of the Candidate (in BLOCK letters): <b>{name.toUpperCase()}</b></li>
            <li>Father's / Guardian's Name: <b>{father}</b></li>
            <li>Nationality / Religion / Caste: <b>Indian</b> / <b>{student?.religion || '—'}</b> / <b>—</b></li>
            <li>Date of Birth (in figures &amp; words): <b>{dob}</b></li>
            <li>Date of First Admission to the College: <b>{admission}</b></li>
            <li>Class / Course in which last studied: <b>M.B.B.S. — {year}</b></li>
            <li>Last examination passed at this institution: <b>As per RGUHS marks card on file</b></li>
            <li>Whether qualified for promotion to a higher class: <b>Yes</b></li>
            <li>Date on which the student last attended the college: <b>{formalDate}</b></li>
            <li>Date of application for Transfer Certificate: <b>{formalDate}</b></li>
            <li>Date of issue of Transfer Certificate: <b>{formalDate}</b></li>
            <li>Conduct &amp; Character of the candidate: <b>SATISFACTORY</b></li>
            <li>Whether all institutional dues have been settled: <b>YES — NO DUES PENDING</b></li>
            <li>Reasons for leaving the institution: <b>On the candidate's own request</b></li>
          </ol>
          <p>
            The original M.B.B.S. degree certificate / marks cards / migration documents have been
            handed over to the candidate. The institution has no objection to the candidate joining
            any other recognised institution / university.
          </p>
        </>
      )

    case 'Character Certificate':
      return (
        <>
          <p>
            <b>TO WHOMSOEVER IT MAY CONCERN</b>
          </p>
          <p>
            I hereby certify that <b>Mr./Ms. {name}</b>, S/o-D/o <b>{father}</b>, was admitted to
            this institution on <b>{admission}</b> against Register No. <b>{roll}</b> for the
            M.B.B.S. degree course of the Rajiv Gandhi University of Health Sciences, Karnataka.
          </p>
          <p>
            During the period of study under my jurisdiction, I have personally known the candidate
            and found <b>her/his moral character, behaviour and general conduct</b> &mdash; both
            within the precincts of the institution and in the affiliated teaching hospitals &mdash;
            to be <b>EXEMPLARY AND BEYOND REPROACH</b>. The candidate has not been involved in any
            indisciplinary activity, ragging, or any act of moral turpitude during the entire
            tenure at this institution.
          </p>
          <p>
            The candidate has been a regular and diligent student and has earned the appreciation
            of the faculty. I wish the candidate every success in all future endeavours.
          </p>
        </>
      )

    case 'Internship Completion':
      return (
        <>
          <p>
            This is to certify that <b>Dr. {name}</b>, S/o-D/o <b>{father}</b>, bearing Register
            No. <b>{roll}</b>, having passed the Final M.B.B.S. (Part-II) examination of the Rajiv
            Gandhi University of Health Sciences, Karnataka, has satisfactorily completed the{' '}
            <b>Compulsory Rotating Medical Internship (CRMI)</b> of <b>twelve (12) calendar months</b>
            &nbsp;under the supervision of the undersigned, in accordance with the National Medical
            Commission (Compulsory Rotating Medical Internship) Regulations, 2021.
          </p>
          <p>
            The internship was undertaken at <b>J.J.M. Medical College &amp; Bapuji Hospital,
            Davangere</b> and at the <b>Chigateri District General Hospital, Davangere</b>, both
            being recognised teaching hospitals, with the following postings:
          </p>
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr style={{ background: '#0f766e', color: 'white' }}>
                <th className="border border-slate-400 px-2 py-1 text-left">Department</th>
                <th className="border border-slate-400 px-2 py-1 text-left">Duration</th>
                <th className="border border-slate-400 px-2 py-1 text-left">Hospital</th>
                <th className="border border-slate-400 px-2 py-1 text-left">Remarks</th>
              </tr>
            </thead>
            <tbody>
              {INTERNSHIP_ROTATIONS.map((r) => (
                <tr key={r.dept}>
                  <td className="border border-slate-300 px-2 py-1">{r.dept}</td>
                  <td className="border border-slate-300 px-2 py-1">{r.duration}</td>
                  <td className="border border-slate-300 px-2 py-1">{r.hospital}</td>
                  <td className="border border-slate-300 px-2 py-1">Satisfactory</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            The candidate's overall conduct, attendance, clinical performance, log-book entries
            and end-of-posting assessments have been found <b>SATISFACTORY</b>. The candidate is
            therefore eligible to apply to the State Medical Council for permanent registration as
            a medical practitioner.
          </p>
        </>
      )

    case 'NOC':
      return (
        <>
          <p>
            <b>TO WHOMSOEVER IT MAY CONCERN</b>
          </p>
          <p>
            This is to certify that <b>Mr./Ms. {name}</b>, S/o-D/o <b>{father}</b>, bearing
            Register No. <b>{roll}</b>, is a student of the M.B.B.S. degree course (<b>{year}</b>)
            in the Department of <b>{dept}</b> at this institution during the academic year{' '}
            <b>{acad}</b>.
          </p>
          <p>
            The institution has <b>NO OBJECTION</b> to the candidate
          </p>
          <ul className="list-disc pl-6 space-y-1">
            <li>appearing for any competitive / entrance / qualifying examination,</li>
            <li>pursuing higher studies in any other recognised institution in India or abroad,</li>
            <li>participating in any approved academic / cultural / sports event, and</li>
            <li>applying for a passport, visa or related travel document,</li>
          </ul>
          <p>
            provided that the candidate's academic obligations to this institution and to the
            Rajiv Gandhi University of Health Sciences, Karnataka, are not adversely affected.
          </p>
          <p>This certificate is issued at the candidate's specific request and bears no liability on the institution.</p>
        </>
      )

    case 'DCI':
      return (
        <>
          <p className="text-center font-bold tracking-wider text-slate-700">
            (Eligibility Certificate for issue to the Council)
          </p>
          <p>
            This is to certify that <b>Dr. {name}</b>, S/o-D/o <b>{father}</b>, born on{' '}
            <b>{dob}</b>, was admitted to the M.B.B.S. degree course at this institution on{' '}
            <b>{admission}</b> under Register No. <b>{roll}</b> and has pursued the prescribed
            curriculum of <b>four-and-a-half (4½) academic years</b> in the regular stream,
            followed by a <b>twelve-month Compulsory Rotating Medical Internship</b>, in accordance
            with the regulations of the Rajiv Gandhi University of Health Sciences and the
            National Medical Commission.
          </p>
          <p>
            The candidate has satisfactorily passed all the prescribed M.B.B.S. examinations and
            has been awarded the M.B.B.S. degree by the Rajiv Gandhi University of Health
            Sciences, Karnataka. The medium of instruction throughout the course was{' '}
            <b>English</b>. Internship has been completed in <b>recognised teaching hospitals</b>{' '}
            attached to this institution.
          </p>
          <p>
            The candidate is hereby declared <b>ELIGIBLE</b> to apply to the Council for permanent
            registration as a medical practitioner. No disciplinary action is pending or has been
            recorded against the candidate during the entire period of study at this institution.
          </p>
        </>
      )

    case 'RGUHS':
      return (
        <>
          <p className="text-center font-bold tracking-wider text-slate-700">
            MIGRATION CERTIFICATE &mdash; Rajiv Gandhi University of Health Sciences, Karnataka
          </p>
          <p>
            This is to certify that <b>Mr./Ms. {name}</b>, S/o-D/o <b>{father}</b>, bearing RGUHS
            University Register No. <b>{roll}</b>, was admitted to the M.B.B.S. degree course of
            the Rajiv Gandhi University of Health Sciences, Karnataka through this institution on{' '}
            <b>{admission}</b> and was on the rolls of this college up to the academic year{' '}
            <b>{acad}</b>.
          </p>
          <p>
            The candidate is hereby <b>permitted to migrate</b> to any other University /
            Institution / Council recognised for the purpose. Conduct and character of the
            candidate during the period of study at this institution have been found{' '}
            <b>satisfactory</b>. All institutional and university dues have been cleared, and the
            originals of all documents lodged with the institution have been returned to the
            candidate.
          </p>
          <p>
            This certificate is issued in lieu of the original Migration Certificate and shall be
            treated as valid for all administrative and academic purposes by the receiving
            institution.
          </p>
        </>
      )

    case 'Fees Paid': {
      const total = (student?.feesPaid ?? 0) + (student?.feesDue ?? 0)
      const paid = student?.feesPaid ?? 0
      const due = student?.feesDue ?? 0
      return (
        <>
          <p>
            This is to certify that <b>Mr./Ms. {name}</b>, S/o-D/o <b>{father}</b>, bearing
            Register No. <b>{roll}</b>, <b>{year}</b> M.B.B.S., Department of <b>{dept}</b>, has
            remitted the following fees to this institution for the academic year <b>{acad}</b>:
          </p>
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr style={{ background: '#0f766e', color: 'white' }}>
                <th className="border border-slate-400 px-2 py-1 text-left">S.No.</th>
                <th className="border border-slate-400 px-2 py-1 text-left">Particulars</th>
                <th className="border border-slate-400 px-2 py-1 text-right">Amount (INR)</th>
              </tr>
            </thead>
            <tbody>
              <FeeRow n={1} label="Tuition Fee" amount={Math.round(paid * 0.62)} />
              <FeeRow n={2} label="University &amp; Examination Fee" amount={Math.round(paid * 0.12)} />
              <FeeRow n={3} label="Laboratory, Library &amp; Internet Fee" amount={Math.round(paid * 0.08)} />
              <FeeRow n={4} label="Hostel &amp; Mess (where applicable)" amount={Math.round(paid * 0.13)} />
              <FeeRow n={5} label="Caution Deposit (refundable)" amount={Math.round(paid * 0.05)} />
              <tr>
                <td colSpan={2} className="border border-slate-400 px-2 py-1 text-right font-bold">
                  Total Amount Paid
                </td>
                <td className="border border-slate-400 px-2 py-1 text-right font-bold">
                  ₹ {paid.toLocaleString('en-IN')}
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="border border-slate-400 px-2 py-1 text-right">
                  Balance Outstanding
                </td>
                <td className="border border-slate-400 px-2 py-1 text-right">
                  ₹ {due.toLocaleString('en-IN')}
                </td>
              </tr>
              <tr>
                <td colSpan={2} className="border border-slate-400 px-2 py-1 text-right text-slate-500">
                  Total Annual Fee
                </td>
                <td className="border border-slate-400 px-2 py-1 text-right text-slate-500">
                  ₹ {total.toLocaleString('en-IN')}
                </td>
              </tr>
            </tbody>
          </table>
          <p>
            The fees indicated above have been received in full and the relevant receipts have
            been issued from time to time. This certificate is issued at the candidate's request
            for <b>income-tax / employer reimbursement / educational loan / scholarship</b>{' '}
            purposes and for no other purpose whatsoever.
          </p>
        </>
      )
    }
  }
}

function FeeRow({ n, label, amount }: { n: number; label: string; amount: number }) {
  return (
    <tr>
      <td className="border border-slate-300 px-2 py-1">{n}</td>
      <td
        className="border border-slate-300 px-2 py-1"
        dangerouslySetInnerHTML={{ __html: label }}
      />
      <td className="border border-slate-300 px-2 py-1 text-right">
        {amount > 0 ? `₹ ${amount.toLocaleString('en-IN')}` : '—'}
      </td>
    </tr>
  )
}

const INTERNSHIP_ROTATIONS: { dept: string; duration: string; hospital: string }[] = [
  { dept: 'General Medicine', duration: '2 months', hospital: 'Bapuji Hospital, Davangere' },
  { dept: 'General Surgery', duration: '2 months', hospital: 'Bapuji Hospital, Davangere' },
  { dept: 'Obstetrics & Gynaecology', duration: '2 months', hospital: 'C.G. Hospital, Davangere' },
  { dept: 'Paediatrics', duration: '1 month', hospital: 'S.S. Institute of Medical Sciences' },
  { dept: 'Community Medicine', duration: '2 months', hospital: 'PHC Anagodu / UHTC, Davangere' },
  { dept: 'Casualty / Emergency Medicine', duration: '15 days', hospital: 'Bapuji Hospital, Davangere' },
  { dept: 'Anaesthesiology', duration: '15 days', hospital: 'Bapuji Hospital, Davangere' },
  { dept: 'Orthopaedics', duration: '1 month', hospital: 'Bapuji Hospital, Davangere' },
  { dept: 'Ophthalmology / ENT', duration: '1 month', hospital: 'Bapuji Hospital, Davangere' },
  { dept: 'Elective Posting', duration: '15 days', hospital: 'Department of choice' },
]

function certificateHeading(type: Certificate['type']): string {
  switch (type) {
    case 'Bonafide':
      return 'Bonafide Certificate'
    case 'Transfer Certificate':
      return 'Transfer Certificate'
    case 'Character Certificate':
      return 'Character & Conduct Certificate'
    case 'Internship Completion':
      return 'Certificate of Internship Completion'
    case 'NOC':
      return 'No Objection Certificate'
    case 'DCI':
      return 'Eligibility Certificate'
    case 'RGUHS':
      return 'Migration Certificate (RGUHS)'
    case 'Fees Paid':
      return 'Certificate of Fee Payment'
  }
}

function certificateAccent(type: Certificate['type']): {
  heading: string
  border: string
  watermark: string
} {
  switch (type) {
    case 'Bonafide':
      return { heading: '#0f766e', border: '#0f766e', watermark: '#0f766e' }
    case 'Transfer Certificate':
      return { heading: '#9a3412', border: '#9a3412', watermark: '#9a3412' }
    case 'Character Certificate':
      return { heading: '#1e3a8a', border: '#1e3a8a', watermark: '#1e3a8a' }
    case 'Internship Completion':
      return { heading: '#166534', border: '#166534', watermark: '#166534' }
    case 'NOC':
      return { heading: '#7c2d12', border: '#7c2d12', watermark: '#7c2d12' }
    case 'DCI':
      return { heading: '#581c87', border: '#581c87', watermark: '#581c87' }
    case 'RGUHS':
      return { heading: '#0c4a6e', border: '#0c4a6e', watermark: '#0c4a6e' }
    case 'Fees Paid':
      return { heading: '#854d0e', border: '#854d0e', watermark: '#854d0e' }
  }
}

function authorityFor(type: Certificate['type']): string {
  switch (type) {
    case 'Internship Completion':
      return 'Medical Superintendent &\nDirector of Internship'
    case 'Fees Paid':
      return 'Accounts Officer'
    case 'Transfer Certificate':
    case 'RGUHS':
      return 'Registrar / Principal'
    default:
      return 'Principal'
  }
}

function fakeAuthorityName(type: Certificate['type']): string {
  switch (type) {
    case 'Fees Paid':
      return 'M. K. Hiremath'
    case 'Internship Completion':
      return 'B. R. Patil'
    default:
      return 'P. S. Bhushannavar'
  }
}

function academicYearLabel(isoDate: string): string {
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return ''
  const y = d.getMonth() >= 5 ? d.getFullYear() : d.getFullYear() - 1
  return `${y}\u2013${String((y + 1) % 100).padStart(2, '0')}`
}

function formatLongDate(isoDate: string): string {
  const d = new Date(isoDate)
  if (Number.isNaN(d.getTime())) return isoDate
  const day = d.getDate()
  const month = d.toLocaleString('en-IN', { month: 'long' })
  const year = d.getFullYear()
  return `${ordinal(day)} ${month}, ${year}`
}

function ordinal(n: number): string {
  const s = ['th', 'st', 'nd', 'rd']
  const v = n % 100
  return `${n}${s[(v - 20) % 10] || s[v] || s[0]}`
}
