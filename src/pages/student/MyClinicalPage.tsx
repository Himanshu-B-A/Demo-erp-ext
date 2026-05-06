import { Navigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { Stethoscope } from 'lucide-react'
import EmptyState from '@/components/EmptyState'
import { canAccessClinicalPostingNav } from '@/data/academic'

export default function MyClinicalPage() {
  const { user } = useAuth()
  const me = useData((d) => d.students.find((s) => s.id === user?.linkedId))
  const postings = useData((d) => d.postings.filter((p) => p.studentId === user?.linkedId))

  if (!canAccessClinicalPostingNav('student', undefined, me?.year)) {
    return <Navigate to="/dashboard" replace />
  }

  return (
    <div>
      <PageHeader title="My Clinical Postings" icon={Stethoscope} />

      {postings.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Stethoscope}
            title="No clinical postings yet"
            description="Clinical postings apply from Phase III onward (and internship). Check with your HOD for schedule."
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
          {postings.map((p) => {
            const pct = Math.round((p.hoursCompleted / p.totalHours) * 100)
            return (
              <div key={p.id} className="card p-5">
                <div className="flex items-center justify-between">
                  <div>
                    <h3 className="font-semibold dark:text-slate-100">{p.department}</h3>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{p.unit} · {p.batch}</div>
                  </div>
                  <span className="badge-blue">{pct}%</span>
                </div>
                <div className="mt-3">
                  <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span>{p.hoursCompleted} / {p.totalHours} hrs</span>
                    <span>Mentor: {p.staff}</span>
                  </div>
                  <div className="mt-2 h-2 bg-slate-200 dark:bg-surface-700 rounded-full overflow-hidden">
                    <div className="h-full bg-gradient-to-r from-brand-500 to-emerald-500 dark:from-brand-200 dark:to-emerald-200" style={{ width: `${pct}%` }} />
                  </div>
                </div>
                <div className="mt-3 text-xs text-slate-500 dark:text-slate-400">
                  {p.startDate} → {p.endDate}
                </div>
              </div>
            )
          })}
        </div>
      )}
    </div>
  )
}
