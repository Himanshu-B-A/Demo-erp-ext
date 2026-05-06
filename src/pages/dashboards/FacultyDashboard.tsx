import { useMemo } from 'react'
import { Users, BookOpenCheck, ClipboardCheck, CalendarDays } from 'lucide-react'
import StatCard from '@/components/StatCard'
import { useData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import { Link } from 'react-router-dom'
import { phaseLabelForYear } from '@/data/academic'
import type { YearLevel } from '@/types'

export default function FacultyDashboard() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const me = data.faculty.find((f) => f.id === user?.linkedId)

  const today = useMemo(() => {
    const day = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'][new Date().getDay()]
    return data.timetable.filter((t) => t.day === (day === 'Sun' ? 'Mon' : day as any)).slice(0, 6)
  }, [data])

  const myAssessments = data.assessments.slice(0, 4)
  const myStudents = data.students.filter((s) => s.department === me?.department).slice(0, 6)

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Welcome, {me?.name}</h1>
        <p className="text-sm text-slate-500">
          {me?.designation} · {me?.department}
        </p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Classes Today" value={today.length} icon={CalendarDays} tone="brand" />
        <StatCard label="Assigned Students" value={myStudents.length + 60} icon={Users} tone="indigo" />
        <StatCard label="Open Assessments" value={data.assessments.filter((a) => a.status === 'Open').length} icon={BookOpenCheck} tone="amber" />
        <StatCard label="Avg. Attendance" value="89%" icon={ClipboardCheck} tone="emerald" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slate-800">Today's Schedule</h3>
            <Link to="/timetable" className="text-xs text-brand-700 hover:underline">View all</Link>
          </div>
          <ul className="divide-y divide-slate-100">
            {today.map((t) => (
              <li key={t.id} className="py-3 flex items-center gap-3">
                <div className="w-16 text-xs text-slate-500 font-medium">
                  {t.startTime}<br />{t.endTime}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm">{t.subject}</div>
                  <div className="text-xs text-slate-500">
                    {t.type} · {t.room} · {phaseLabelForYear(t.year as YearLevel)}
                  </div>
                </div>
                <span className="badge-blue">{t.type}</span>
              </li>
            ))}
            {today.length === 0 && <li className="py-8 text-center text-sm text-slate-400">No classes today</li>}
          </ul>
        </div>

        <div className="card p-5">
          <div className="flex items-center justify-between mb-3">
            <h3 className="font-semibold text-slate-800">Recent Assessments</h3>
            <Link to="/assessments" className="text-xs text-brand-700 hover:underline">View all</Link>
          </div>
          <ul className="space-y-3">
            {myAssessments.map((a) => (
              <li key={a.id} className="p-3 rounded-lg bg-slate-50 hover:bg-slate-100">
                <div className="flex items-center justify-between">
                  <div className="font-medium text-sm">{a.title}</div>
                  <span className={`text-xs ${a.status === 'Open' ? 'badge-blue' : a.status === 'Graded' ? 'badge-green' : 'badge-slate'}`}>
                    {a.status}
                  </span>
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {a.subject} · {phaseLabelForYear(a.year)} · Due {a.dueDate}
                </div>
                <div className="mt-2 h-1.5 bg-slate-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-brand-600"
                    style={{ width: `${(a.submissions / a.totalStudents) * 100}%` }}
                  />
                </div>
                <div className="text-xs text-slate-500 mt-1">
                  {a.submissions}/{a.totalStudents} submitted
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-center justify-between mb-3">
          <h3 className="font-semibold text-slate-800">My Mentees</h3>
          <Link to="/mentor" className="text-xs text-brand-700 hover:underline">Open mentorship</Link>
        </div>
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {myStudents.map((s) => (
            <div key={s.id} className="p-3 border border-slate-200 rounded-lg hover:border-brand-300 hover:bg-brand-50/40 transition">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center font-semibold">
                  {s.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
                </div>
                <div className="flex-1">
                  <div className="font-medium text-sm">{s.name}</div>
                  <div className="text-xs text-slate-500">{s.rollNo} · {phaseLabelForYear(s.year)}</div>
                </div>
              </div>
              <div className="mt-2 text-xs flex items-center justify-between text-slate-500">
                <span>Phase <b className="text-slate-700">{s.year}</b></span>
                <span>Att. <b className="text-slate-700">{85 + (s.id.charCodeAt(3) % 15)}%</b></span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
