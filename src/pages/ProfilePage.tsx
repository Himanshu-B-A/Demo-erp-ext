import PageHeader from '@/components/PageHeader'
import { useAuth } from '@/auth/AuthContext'
import { User } from 'lucide-react'

export default function ProfilePage() {
  const { user } = useAuth()
  if (!user) return null
  return (
    <div>
      <PageHeader title="My Profile" subtitle="Your account details and preferences" icon={User} />

      <div className="card p-6">
        <div className="flex items-center gap-4">
          <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-brand-600 to-brand-800 text-white flex items-center justify-center text-2xl font-bold">
            {user.name.split(' ').map((n) => n[0]).slice(0, 2).join('')}
          </div>
          <div>
            <h2 className="text-xl font-bold">{user.name}</h2>
            <div className="text-sm text-slate-500 capitalize">{user.role} · {user.department || '—'}</div>
          </div>
        </div>
        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-y-3 mt-6 text-sm max-w-2xl">
          <dt className="text-slate-500">Email</dt>
          <dd>{user.email}</dd>
          <dt className="text-slate-500">Phone</dt>
          <dd>{user.phone || '—'}</dd>
          <dt className="text-slate-500">Role</dt>
          <dd className="capitalize">{user.role}</dd>
          <dt className="text-slate-500">Linked ID</dt>
          <dd>{user.linkedId || '—'}</dd>
        </dl>
      </div>
    </div>
  )
}
