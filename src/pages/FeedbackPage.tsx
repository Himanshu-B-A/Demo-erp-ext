import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { MessageSquare, Star } from 'lucide-react'
import StatCard from '@/components/StatCard'
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { useMemo } from 'react'

export default function FeedbackPage() {
  const feedback = useData((d) => d.feedback)

  const avgRating = useMemo(() => {
    const t = feedback.reduce((a, f) => a + f.rating, 0)
    return feedback.length ? (t / feedback.length).toFixed(1) : 0
  }, [feedback])

  const byCat = useMemo(() => {
    const m: Record<string, { count: number; total: number }> = {}
    for (const f of feedback) {
      m[f.subject] = m[f.subject] || { count: 0, total: 0 }
      m[f.subject].count += 1
      m[f.subject].total += f.rating
    }
    return Object.entries(m).map(([name, v]) => ({
      name,
      avg: Number((v.total / v.count).toFixed(2)),
    }))
  }, [feedback])

  return (
    <div>
      <PageHeader
        title="Feedback"
        subtitle="Gather insights from students, faculty & parents"
        icon={MessageSquare}
      />

      <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-4">
        <StatCard label="Total Responses" value={feedback.length} icon={MessageSquare} tone="brand" />
        <StatCard label="Avg. Rating" value={avgRating + ' / 5'} icon={Star} tone="amber" />
        <StatCard label="Students" value={feedback.filter((f) => f.respondentType === 'Student').length} icon={MessageSquare} tone="indigo" />
        <StatCard label="Faculty" value={feedback.filter((f) => f.respondentType === 'Faculty').length} icon={MessageSquare} tone="emerald" />
      </div>

      <div className="card p-5 mb-4">
        <h3 className="font-semibold mb-3">Satisfaction by Area</h3>
        <ResponsiveContainer width="100%" height={280}>
          <BarChart data={byCat}>
            <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} axisLine={false} angle={-15} textAnchor="end" height={60} />
            <YAxis tick={{ fontSize: 12 }} axisLine={false} domain={[0, 5]} />
            <Tooltip />
            <Bar dataKey="avg" fill="#0d9488" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card p-5">
        <h3 className="font-semibold mb-3">Recent Feedback</h3>
        <div className="grid md:grid-cols-2 gap-3">
          {feedback.slice(0, 10).map((f) => (
            <div key={f.id} className="p-4 border border-slate-200 rounded-lg">
              <div className="flex items-center justify-between">
                <div>
                  <div className="font-medium text-sm">{f.respondent}</div>
                  <div className="text-xs text-slate-500">{f.respondentType} · {f.subject}</div>
                </div>
                <div className="flex items-center gap-0.5 text-amber-500">
                  {Array.from({ length: 5 }).map((_, i) => (
                    <Star key={i} className={`w-3.5 h-3.5 ${i < f.rating ? 'fill-current' : ''}`} />
                  ))}
                </div>
              </div>
              <p className="text-sm text-slate-600 mt-2">"{f.comment}"</p>
              <div className="text-[11px] text-slate-400 mt-2">{f.date}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
