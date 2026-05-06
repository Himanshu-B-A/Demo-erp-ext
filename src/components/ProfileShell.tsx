import type { LucideIcon } from 'lucide-react'
import type { ReactNode } from 'react'

export function initials(name: string) {
  return name
    .split(' ')
    .map((n) => n[0])
    .filter(Boolean)
    .slice(0, 2)
    .join('')
    .toUpperCase()
}

export function ProfileHero({
  name,
  subtitle,
  metaPills,
  stats,
  gradient = 'from-brand-600 to-brand-800',
  badges,
}: {
  name: string
  subtitle: string
  metaPills?: { icon?: LucideIcon; label: string }[]
  stats?: { label: string; value: ReactNode; tone?: 'brand' | 'emerald' | 'rose' | 'amber' | 'indigo' | 'slate' }[]
  gradient?: string
  badges?: ReactNode
}) {
  const toneCls = {
    brand: 'bg-brand-50 text-brand-700 border-brand-100 dark:bg-brand-300/10 dark:text-brand-200 dark:border-brand-300/25',
    emerald: 'bg-emerald-50 text-emerald-700 border-emerald-100 dark:bg-emerald-300/10 dark:text-emerald-200 dark:border-emerald-300/25',
    rose: 'bg-rose-50 text-rose-700 border-rose-100 dark:bg-rose-300/10 dark:text-rose-200 dark:border-rose-300/25',
    amber: 'bg-amber-50 text-amber-700 border-amber-100 dark:bg-amber-300/10 dark:text-amber-200 dark:border-amber-300/25',
    indigo: 'bg-indigo-50 text-indigo-700 border-indigo-100 dark:bg-indigo-300/10 dark:text-indigo-200 dark:border-indigo-300/25',
    slate: 'bg-slate-50 text-slate-700 border-slate-200 dark:bg-surface-800 dark:text-slate-200 dark:border-surface-700',
  } as const
  return (
    <div className="card overflow-hidden mb-4">
      <div className={`bg-gradient-to-r ${gradient} h-24`} />
      <div className="px-6 pb-5 -mt-12">
        <div className="flex flex-col md:flex-row md:items-end gap-4">
          <div
            className={`w-24 h-24 rounded-2xl bg-gradient-to-br ${gradient} text-white flex items-center justify-center text-3xl font-bold ring-4 ring-white dark:ring-surface-900 shadow-card dark:shadow-card-dark shrink-0`}
          >
            {initials(name)}
          </div>
          <div className="flex-1 pt-3 md:pt-12">
            <div className="flex items-center gap-2 flex-wrap">
              <h2 className="text-2xl font-bold text-slate-900 dark:text-slate-100">{name}</h2>
              {badges}
            </div>
            <div className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">{subtitle}</div>
            {metaPills && metaPills.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-3">
                {metaPills.map((p, i) => {
                  const Icon = p.icon
                  return (
                    <div
                      key={i}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-slate-100 text-slate-700 text-xs dark:bg-surface-800 dark:text-slate-300"
                    >
                      {Icon && <Icon className="w-3.5 h-3.5" />} {p.label}
                    </div>
                  )
                })}
              </div>
            )}
          </div>
          {stats && stats.length > 0 && (
            <div className="grid grid-cols-3 gap-2 md:pt-12">
              {stats.map((s, i) => (
                <div
                  key={i}
                  className={`px-4 py-2 rounded-xl border text-center min-w-[90px] ${
                    toneCls[s.tone || 'slate']
                  }`}
                >
                  <div className="text-[10px] uppercase tracking-wide opacity-80">{s.label}</div>
                  <div className="text-lg font-bold leading-tight">{s.value}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

export function TabBar<T extends string>({
  tabs,
  active,
  onChange,
}: {
  tabs: T[]
  active: T
  onChange: (t: T) => void
}) {
  return (
    <div className="flex gap-1 bg-white dark:bg-surface-900 rounded-xl p-1 border border-slate-200 dark:border-surface-800 mb-4 w-fit max-w-full overflow-x-auto">
      {tabs.map((t) => (
        <button
          key={t}
          onClick={() => onChange(t)}
          className={`px-3 py-1.5 text-sm rounded-lg transition whitespace-nowrap ${
            active === t
              ? 'bg-brand-700 text-white dark:bg-brand-300 dark:text-surface-950'
              : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-surface-800'
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  )
}

export function InfoCard({
  title,
  icon: Icon,
  children,
  className = '',
}: {
  title: string
  icon?: LucideIcon
  children: ReactNode
  className?: string
}) {
  return (
    <div className={`card p-5 ${className}`}>
      <h3 className="font-semibold mb-3 flex items-center gap-2 text-slate-800 dark:text-slate-100">
        {Icon && <Icon className="w-4 h-4 text-brand-700 dark:text-brand-200" />} {title}
      </h3>
      {children}
    </div>
  )
}

export function FieldGrid({ items }: { items: { label: string; value: ReactNode; mono?: boolean }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-y-3 gap-x-4 text-sm">
      {items.map((it, i) => (
        <div key={i} className="contents">
          <dt className="text-slate-500 dark:text-slate-400">{it.label}</dt>
          <dd className={`${it.mono ? 'font-mono text-xs break-all' : 'break-words'} text-slate-700 dark:text-slate-200`}>
            {it.value || <span className="text-slate-300 dark:text-slate-600">—</span>}
          </dd>
        </div>
      ))}
    </dl>
  )
}
