import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { INTERNSHIP_CRMI_ROTATIONS } from '@/data/academic'
import { Briefcase } from 'lucide-react'
import EmptyState from '@/components/EmptyState'
import { StatusBadge } from '@/components/StatusBadge'

export default function MyInternshipPage() {
  const { user } = useAuth()
  const internships = useData((d) => d.internships.filter((i) => i.studentId === user?.linkedId))

  return (
    <div>
      <PageHeader title="My Internship" subtitle="Compulsory Rotating Medical Internship progress" icon={Briefcase} />

      <div className="card p-4 mb-4">
        <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 mb-2">Standard CRMI postings</h3>
        <p className="text-xs text-slate-500 dark:text-slate-400 mb-3">
          CRMI starts after Phase 3 Part 2. Your assigned blocks appear below when scheduled.
        </p>
        <ul className="grid sm:grid-cols-2 gap-x-6 gap-y-1 text-xs text-slate-700 dark:text-slate-300">
          {INTERNSHIP_CRMI_ROTATIONS.map((row) => (
            <li key={row.posting} className="flex justify-between gap-2 border-b border-slate-100 dark:border-surface-700 py-1">
              <span>{row.posting}</span>
              <span className="text-slate-500 dark:text-slate-400 shrink-0">{row.duration}</span>
            </li>
          ))}
        </ul>
      </div>

      {internships.length === 0 ? (
        <div className="card">
          <EmptyState
            icon={Briefcase}
            title="Internship not yet scheduled"
            description="Internship rotations are assigned after Phase 3 Part 2 is complete. Contact your academic coordinator if you believe this is an error."
          />
        </div>
      ) : (
        <div className="grid md:grid-cols-2 gap-3">
          {internships.map((i) => (
            <div key={i.id} className="card p-5">
              <div className="flex items-center justify-between mb-3">
                <div>
                  <h3 className="font-semibold dark:text-slate-100">{i.department}</h3>
                  <div className="text-xs text-slate-500 dark:text-slate-400">{i.hospital} · Batch {i.batch}</div>
                </div>
                <StatusBadge status={i.status} />
              </div>
              <dl className="grid grid-cols-2 gap-y-2 text-sm">
                <dt className="text-slate-500 dark:text-slate-400">Start</dt>
                <dd className="dark:text-slate-200">{i.startDate}</dd>
                <dt className="text-slate-500 dark:text-slate-400">End</dt>
                <dd className="dark:text-slate-200">{i.endDate}</dd>
                <dt className="text-slate-500 dark:text-slate-400">Mentor</dt>
                <dd className="dark:text-slate-200">{i.mentor}</dd>
                {i.rating && (
                  <>
                    <dt className="text-slate-500 dark:text-slate-400">Rating</dt>
                    <dd className="dark:text-slate-200">{i.rating} / 5</dd>
                  </>
                )}
              </dl>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
