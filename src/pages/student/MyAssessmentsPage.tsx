import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { BookOpenCheck, Upload } from 'lucide-react'

export default function MyAssessmentsPage() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const me = data.students.find((s) => s.id === user?.linkedId)
  const mine = data.assessments.filter((a) => a.year === me?.year).slice(0, 10)

  return (
    <div>
      <PageHeader title="My Assignments" icon={BookOpenCheck} />

      <div className="grid md:grid-cols-2 gap-3">
        {mine.map((a) => (
          <div key={a.id} className="card p-5">
            <div className="flex items-center justify-between">
              <div>
                <div className="font-semibold dark:text-slate-100">{a.title}</div>
                <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">{a.subject} · Due {a.dueDate}</div>
              </div>
              <span className={a.status === 'Open' ? 'badge-blue' : a.status === 'Graded' ? 'badge-green' : 'badge-slate'}>
                {a.status}
              </span>
            </div>
            <div className="mt-3 text-xs text-slate-600 dark:text-slate-300">Total Marks: <b>{a.totalMarks}</b></div>
            <div className="mt-3 flex gap-2">
              <button className="btn-primary flex-1"><Upload className="w-4 h-4" /> Submit</button>
              <button className="btn-secondary">View Brief</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
