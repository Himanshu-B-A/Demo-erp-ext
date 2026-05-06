import { useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useData } from '@/data/store'
import { ArrowLeft, Mail, Phone, MapPin, Briefcase, GraduationCap, Award, FileText } from 'lucide-react'
import { StatusBadge } from '@/components/StatusBadge'

const tabs = ['Profile', 'Academic', 'Publications', 'Attendance', 'Payroll'] as const
type Tab = (typeof tabs)[number]

export default function FacultyDetailPage() {
  const { id } = useParams()
  const nav = useNavigate()
  const data = useData((d) => d)
  const f = data.faculty.find((x) => x.id === id)
  const [tab, setTab] = useState<Tab>('Profile')
  const payroll = data.payroll.filter((p) => p.facultyId === id)

  if (!f) {
    return (
      <div className="card p-6 text-center">
        Faculty not found. <Link to="/faculty" className="text-brand-700 underline">Back</Link>
      </div>
    )
  }

  return (
    <div>
      <button className="btn-ghost mb-4" onClick={() => nav(-1)}>
        <ArrowLeft className="w-4 h-4" /> Back
      </button>

      <div className="card p-6 mb-4">
        <div className="flex flex-col md:flex-row md:items-center gap-5">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-indigo-600 to-indigo-800 text-white flex items-center justify-center text-2xl font-bold">
            {f.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
          </div>
          <div className="flex-1">
            <div className="flex items-center gap-3 flex-wrap">
              <h2 className="text-xl font-bold">{f.name}</h2>
              <StatusBadge status={f.status} />
              {f.isPrincipal && <span className="badge-blue">Principal</span>}
              {f.isHOD && !f.isPrincipal && <span className="badge-amber">HOD</span>}
            </div>
            <div className="text-sm text-slate-500 mt-1">
              {f.designation} · {f.department} · Emp ID {f.empId}
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 text-sm">
              <div className="flex items-center gap-2 text-slate-600"><Mail className="w-4 h-4" /> {f.email}</div>
              <div className="flex items-center gap-2 text-slate-600"><Phone className="w-4 h-4" /> {f.phone}</div>
              <div className="flex items-center gap-2 text-slate-600"><Briefcase className="w-4 h-4" /> {f.experience} yrs</div>
              <div className="flex items-center gap-2 text-slate-600"><MapPin className="w-4 h-4" /> {f.address}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="flex gap-1 bg-white rounded-xl p-1 border border-slate-200 mb-4 w-fit flex-wrap">
        {tabs.map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-3 py-1.5 text-sm rounded-lg transition ${
              tab === t ? 'bg-brand-700 text-white' : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t}
          </button>
        ))}
      </div>

      {tab === 'Profile' && (
        <div className="grid lg:grid-cols-2 gap-4">
          <div className="card p-5">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><GraduationCap className="w-4 h-4" /> Qualification & Career</h3>
            <dl className="grid grid-cols-2 gap-y-3 text-sm">
              <dt className="text-slate-500">Qualification</dt><dd>{f.qualification}</dd>
              <dt className="text-slate-500">Date of Birth</dt><dd>{f.dob}</dd>
              <dt className="text-slate-500">Gender</dt><dd>{f.gender}</dd>
              <dt className="text-slate-500">Join Date</dt><dd>{f.joinDate}</dd>
              <dt className="text-slate-500">Experience</dt><dd>{f.experience} years</dd>
              <dt className="text-slate-500">Assigned Years</dt><dd>{f.assignedYears.join(', ')}</dd>
            </dl>
          </div>
          <div className="card p-5">
            <h3 className="font-semibold mb-3">Bank & Finance</h3>
            <dl className="grid grid-cols-2 gap-y-3 text-sm">
              <dt className="text-slate-500">Bank Account</dt><dd className="font-mono text-xs">{f.bankAccount}</dd>
              <dt className="text-slate-500">IFSC</dt><dd className="font-mono text-xs">{f.ifsc}</dd>
              <dt className="text-slate-500">PAN</dt><dd className="font-mono text-xs">{f.pan}</dd>
              <dt className="text-slate-500">Monthly Salary</dt><dd className="font-bold">₹{f.salary.toLocaleString('en-IN')}</dd>
            </dl>
          </div>
          <div className="card p-5 lg:col-span-2">
            <h3 className="font-semibold mb-3 flex items-center gap-2"><Award className="w-4 h-4" /> NMC Establishment Records</h3>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {[
                ['Publications', f.publications],
                ['Seminars', 12],
                ['Conferences', 8],
                ['Workshops', 6],
                ['Paper Presentations', 14],
                ['Research Projects', 3],
                ['FDPs / Refreshers', 5],
                ['Awards', 2],
              ].map(([k, v]) => (
                <div key={k as string} className="p-3 bg-slate-50 rounded-lg">
                  <div className="text-xs text-slate-500">{k}</div>
                  <div className="text-lg font-bold">{v}</div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {tab === 'Academic' && (
        <div className="card p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2"><FileText className="w-4 h-4" /> Teaching & Workload</h3>
          <div className="grid sm:grid-cols-3 gap-3 mb-4">
            <div className="p-4 bg-brand-50 rounded-lg border border-brand-100">
              <div className="text-xs text-brand-700">Weekly Hours</div>
              <div className="text-2xl font-bold text-brand-800">24</div>
            </div>
            <div className="p-4 bg-indigo-50 rounded-lg border border-indigo-100">
              <div className="text-xs text-indigo-700">Subjects Handled</div>
              <div className="text-2xl font-bold text-indigo-800">6</div>
            </div>
            <div className="p-4 bg-emerald-50 rounded-lg border border-emerald-100">
              <div className="text-xs text-emerald-700">Students Mentored</div>
              <div className="text-2xl font-bold text-emerald-800">18</div>
            </div>
          </div>
          <div className="text-xs text-slate-500">
            Includes theory, practical, and clinical sessions based on timetable allocation.
          </div>
        </div>
      )}

      {tab === 'Publications' && (
        <div className="card p-5">
          <h3 className="font-semibold mb-3">Publications</h3>
          <ul className="divide-y divide-slate-100">
            {Array.from({ length: Math.min(f.publications, 8) }).map((_, i) => (
              <li key={i} className="py-3">
                <div className="font-medium text-sm">
                  Paper {i + 1}: Advances in {f.department}
                </div>
                <div className="text-xs text-slate-500">
                  Journal of Medical Research · Vol {20 + i} · {2020 + (i % 5)} · ISSN 1234-{1000 + i * 11}
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}

      {tab === 'Attendance' && (
        <div className="card p-5">
          <div className="grid sm:grid-cols-4 gap-3">
            {[
              ['Working Days', 22],
              ['Present', 20],
              ['Excused absence', 1],
              ['Absent', 1],
            ].map(([k, v]) => (
              <div key={k as string} className="p-4 bg-slate-50 rounded-lg">
                <div className="text-xs text-slate-500">{k}</div>
                <div className="text-2xl font-bold">{v}</div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === 'Payroll' && (
        <div className="card overflow-hidden">
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Basic</th>
                  <th>HRA</th>
                  <th>DA</th>
                  <th>Deductions</th>
                  <th>Net Pay</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {payroll.map((p) => (
                  <tr key={p.id}>
                    <td className="font-medium">{p.month}</td>
                    <td>₹{p.basic.toLocaleString('en-IN')}</td>
                    <td>₹{p.hra.toLocaleString('en-IN')}</td>
                    <td>₹{p.da.toLocaleString('en-IN')}</td>
                    <td>₹{(p.deductions + p.pf + p.tax).toLocaleString('en-IN')}</td>
                    <td className="font-bold">₹{p.netPay.toLocaleString('en-IN')}</td>
                    <td><StatusBadge status={p.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
