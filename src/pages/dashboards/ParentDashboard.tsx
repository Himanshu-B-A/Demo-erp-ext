import { Link } from 'react-router-dom'
import { useData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import { BookOpen, CalendarDays, ClipboardCheck, Wallet, MessageCircle, Phone } from 'lucide-react'
import StatCard from '@/components/StatCard'
import { useMemo } from 'react'
import { phaseLabelForYear } from '@/data/academic'

export default function ParentDashboard() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const child = data.students.find((s) => s.id === user?.linkedId)!

  const myFees = data.fees.filter((f) => f.studentId === child.id)
  const due = myFees.filter((f) => f.status !== 'Paid').reduce((a, f) => a + f.amount, 0)
  const paid = myFees.filter((f) => f.status === 'Paid').reduce((a, f) => a + f.amount, 0)
  const attendance = data.attendance.filter((a) => a.studentId === child.id)
  const attPct = attendance.length
    ? Math.round((attendance.filter((a) => a.status === 'Present').length / attendance.length) * 100)
    : 88
  const recentResults = useMemo(() => data.results.filter((r) => r.studentId === child.id).slice(0, 6), [data.results, child.id])

  return (
    <div className="space-y-6">
      <div className="card p-6">
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
          <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white flex items-center justify-center text-2xl font-bold">
            {child.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
          </div>
          <div className="flex-1">
            <div className="text-xs text-slate-500">Parent View</div>
            <h1 className="text-2xl font-bold">{child.name}</h1>
            <div className="text-sm text-slate-600">
              {child.rollNo} · {child.year} · {child.department}
            </div>
          </div>
          <div className="flex gap-2">
            <a href={`tel:${child.phone}`} className="btn-secondary">
              <Phone className="w-4 h-4" /> Call
            </a>
            <Link to="/notifications" className="btn-primary">
              <MessageCircle className="w-4 h-4" /> Message
            </Link>
          </div>
        </div>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Phase" value={phaseLabelForYear(child.year)} icon={BookOpen} tone="emerald" />
        <StatCard label="Attendance" value={attPct + '%'} icon={ClipboardCheck} tone={attPct >= 75 ? 'brand' : 'rose'} sub="Min 75% required" />
        <StatCard label="Fees Paid" value={'₹' + (paid / 1000).toFixed(0) + 'K'} icon={Wallet} tone="indigo" sub={`Due: ₹${(due / 1000).toFixed(0)}K`} />
        <StatCard label="Year" value={child.year} icon={CalendarDays} tone="slate" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h3 className="font-semibold mb-3">Recent Academic Performance</h3>
          <div className="overflow-x-auto">
            <table className="table-base">
              <thead>
                <tr>
                  <th>Subject</th>
                  <th>Exam</th>
                  <th>Marks</th>
                  <th>Grade</th>
                </tr>
              </thead>
              <tbody>
                {recentResults.map((r) => (
                  <tr key={r.id}>
                    <td className="font-medium">{r.subject}</td>
                    <td>{r.examType}</td>
                    <td>{r.marksObtained}/{r.maxMarks}</td>
                    <td><span className="badge-blue">{r.grade}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold mb-3">Fee Summary</h3>
          <ul className="divide-y divide-slate-100">
            {myFees.slice(0, 6).map((f) => (
              <li key={f.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">{f.category}</div>
                  <div className="text-xs text-slate-500">Due: {f.dueDate}</div>
                </div>
                <div className="text-right">
                  <div className="font-semibold">₹{f.amount.toLocaleString('en-IN')}</div>
                  <div className={`text-xs ${
                    f.status === 'Paid' ? 'text-emerald-600' : f.status === 'Overdue' ? 'text-rose-600' : 'text-amber-600'
                  }`}>{f.status}</div>
                </div>
              </li>
            ))}
          </ul>
          <Link to="/me/fees" className="btn-primary w-full mt-3">Pay Now</Link>
        </div>
      </div>
    </div>
  )
}
