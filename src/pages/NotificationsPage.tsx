import PageHeader from '@/components/PageHeader'
import { useData, setData } from '@/data/store'
import { Bell, CheckCheck } from 'lucide-react'

export default function NotificationsPage() {
  const notifs = useData((d) => d.notifications)

  function markAllRead() {
    setData((d) => {
      d.notifications.forEach((n) => (n.read = true))
      return d
    })
  }

  const typeColor: Record<string, string> = {
    info: 'bg-blue-50 border-blue-200 text-blue-700',
    success: 'bg-emerald-50 border-emerald-200 text-emerald-700',
    warning: 'bg-amber-50 border-amber-200 text-amber-700',
    error: 'bg-rose-50 border-rose-200 text-rose-700',
  }

  return (
    <div>
      <PageHeader
        title="Notifications"
        subtitle="Alerts, reminders and updates"
        icon={Bell}
        actions={
          <button className="btn-secondary" onClick={markAllRead}>
            <CheckCheck className="w-4 h-4" /> Mark all read
          </button>
        }
      />
      <div className="card divide-y divide-slate-100">
        {notifs.map((n) => (
          <div key={n.id} className={`p-4 flex items-start gap-3 ${!n.read ? 'bg-brand-50/40' : ''}`}>
            <div className={`w-2 h-2 rounded-full mt-2 ${!n.read ? 'bg-brand-600' : 'bg-slate-300'}`} />
            <div className="flex-1">
              <div className="flex items-center justify-between">
                <div className="font-medium">{n.title}</div>
                <div className="text-xs text-slate-400">{n.date}</div>
              </div>
              <p className="text-sm text-slate-600 mt-0.5">{n.message}</p>
              <span className={`inline-block mt-2 text-[11px] px-2 py-0.5 rounded border ${typeColor[n.type]}`}>
                {n.type}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
