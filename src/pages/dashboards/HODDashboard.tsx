import { useMemo } from 'react'
import { Users, UserCog, BookOpenCheck, ClipboardCheck } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import StatCard from '@/components/StatCard'
import { useData } from '@/data/store'
import { useAuth } from '@/auth/AuthContext'
import { phaseLabelForYear } from '@/data/academic'
import type { YearLevel } from '@/types'

export default function HODDashboard() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const dept = user?.department

  const scoped = useMemo(() => {
    const deptStudents = data.students.filter((s) => s.department === dept)
    const deptFaculty = data.faculty.filter((f) => f.department === dept)
    const deptResults = data.results.filter((r) => deptStudents.some((s) => s.id === r.studentId))
    const avg =
      deptResults.length > 0
        ? deptResults.reduce((a, r) => a + (r.marksObtained / r.maxMarks) * 100, 0) / deptResults.length
        : 0
    return {
      deptStudents,
      deptFaculty,
      deptResults,
      avg,
    }
  }, [data, dept])

  const yearPerf = useMemo(() => {
    const byYear: Record<string, { total: number; count: number }> = {}
    for (const r of scoped.deptResults) {
      const s = scoped.deptStudents.find((s) => s.id === r.studentId)
      if (!s) continue
      byYear[s.year] = byYear[s.year] || { total: 0, count: 0 }
      byYear[s.year].total += (r.marksObtained / r.maxMarks) * 100
      byYear[s.year].count += 1
    }
    return Object.entries(byYear).map(([name, v]) => ({
      name: phaseLabelForYear(name as YearLevel),
      avg: v.count ? Math.round(v.total / v.count) : 0,
    }))
  }, [scoped])

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">HOD – {dept} Department</h1>
        <p className="text-sm text-slate-500 mt-1">Oversight of your department's academics & faculty</p>
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Department Students" value={scoped.deptStudents.length} icon={Users} tone="brand" />
        <StatCard label="Faculty in Dept." value={scoped.deptFaculty.length} icon={UserCog} tone="indigo" />
        <StatCard label="Avg. Performance" value={scoped.avg.toFixed(1) + '%'} icon={BookOpenCheck} tone="emerald" />
        <StatCard label="Attendance Alerts" value={4} icon={ClipboardCheck} tone="amber" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h3 className="font-semibold text-slate-800 mb-3">Phase-wise performance</h3>
          <ResponsiveContainer width="100%" height={260}>
            <BarChart data={yearPerf}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} />
              <YAxis tick={{ fontSize: 12 }} domain={[0, 100]} axisLine={false} tickFormatter={(v) => `${v}%`} />
              <Tooltip formatter={(v: any) => `${v}%`} />
              <Bar dataKey="avg" fill="#0d9488" radius={[6, 6, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
        <div className="card p-5">
          <h3 className="font-semibold text-slate-800 mb-3">Attendance Trend</h3>
          <ResponsiveContainer width="100%" height={260}>
            <LineChart
              data={[
                { w: 'W1', att: 86 },
                { w: 'W2', att: 88 },
                { w: 'W3', att: 91 },
                { w: 'W4', att: 87 },
                { w: 'W5', att: 89 },
                { w: 'W6', att: 92 },
              ]}
            >
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis dataKey="w" tick={{ fontSize: 12 }} axisLine={false} />
              <YAxis tick={{ fontSize: 12 }} domain={[80, 100]} tickFormatter={(v) => `${v}%`} axisLine={false} />
              <Tooltip formatter={(v: any) => `${v}%`} />
              <Line dataKey="att" stroke="#6366f1" strokeWidth={3} dot={{ r: 4 }} name="Attendance" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold text-slate-800 mb-3">Department Faculty</h3>
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr>
                <th>Name</th>
                <th>Designation</th>
                <th>Qualification</th>
                <th>Experience</th>
                <th>Publications</th>
              </tr>
            </thead>
            <tbody>
              {scoped.deptFaculty.slice(0, 10).map((f) => (
                <tr key={f.id}>
                  <td className="font-medium">{f.name}</td>
                  <td>{f.designation}</td>
                  <td>{f.qualification}</td>
                  <td>{f.experience} yrs</td>
                  <td>{f.publications}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
