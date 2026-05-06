import { Link } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { phaseLabelForYear } from '@/data/academic'
import { UserCircle2, MessageCircle, Phone, ExternalLink } from 'lucide-react'

export default function MentorshipPage() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const me = data.faculty.find((f) => f.id === user?.linkedId)
  const mentees = data.students.filter((s) => s.department === me?.department).slice(0, 15)

  return (
    <div>
      <PageHeader
        title="Mentorship"
        subtitle="Track mentees in your department — open Full student details for the same record as on Students."
        icon={UserCircle2}
      />

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {mentees.map((s) => (
          <div key={s.id} className="card p-5">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 text-white flex items-center justify-center font-semibold">
                {s.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
              </div>
              <div className="flex-1">
                <div className="font-semibold">{s.name}</div>
                <div className="text-xs text-slate-500">{s.rollNo} · {phaseLabelForYear(s.year)}</div>
              </div>
            </div>
            <div className="grid grid-cols-3 gap-2 mt-4 text-center">
              <div>
                <div className="text-xs text-slate-500">Phase</div>
                <div className="font-bold">{s.year}</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Att.</div>
                <div className="font-bold text-emerald-600">{80 + (s.id.charCodeAt(3) % 20)}%</div>
              </div>
              <div>
                <div className="text-xs text-slate-500">Due</div>
                <div className="font-bold text-rose-600">₹{(s.feesDue / 1000).toFixed(0)}K</div>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2 mt-3">
              <a href={`tel:${s.phone}`} className="btn-secondary !py-1.5 !text-xs"><Phone className="w-3.5 h-3.5" /> Call</a>
              <button type="button" className="btn-primary !py-1.5 !text-xs"><MessageCircle className="w-3.5 h-3.5" /> Message</button>
            </div>
            <Link
              to={`/students/${s.id}`}
              className="mt-3 flex items-center justify-center gap-1.5 w-full btn-secondary !py-2 !text-xs font-semibold text-brand-800 dark:text-brand-200"
            >
              <ExternalLink className="w-3.5 h-3.5" />
              Full student details
            </Link>
          </div>
        ))}
      </div>
    </div>
  )
}
