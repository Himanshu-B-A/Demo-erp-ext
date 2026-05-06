import type { LucideIcon } from 'lucide-react'

export default function StatCard({
  label,
  value,
  icon: Icon,
  trend,
  sub,
  tone = 'brand',
}: {
  label: string
  value: string | number
  icon: LucideIcon
  trend?: string
  sub?: string
  tone?: 'brand' | 'indigo' | 'rose' | 'amber' | 'emerald' | 'sky' | 'slate'
}) {
  const tones: Record<string, string> = {
    brand:
      'from-brand-50 to-brand-100 text-brand-700 border-brand-100 dark:from-brand-300/10 dark:to-brand-300/15 dark:text-brand-200 dark:border-brand-300/25',
    indigo:
      'from-indigo-50 to-indigo-100 text-indigo-700 border-indigo-100 dark:from-indigo-300/10 dark:to-indigo-300/15 dark:text-indigo-200 dark:border-indigo-300/25',
    rose:
      'from-rose-50 to-rose-100 text-rose-700 border-rose-100 dark:from-rose-300/10 dark:to-rose-300/15 dark:text-rose-200 dark:border-rose-300/25',
    amber:
      'from-amber-50 to-amber-100 text-amber-700 border-amber-100 dark:from-amber-300/10 dark:to-amber-300/15 dark:text-amber-200 dark:border-amber-300/25',
    emerald:
      'from-emerald-50 to-emerald-100 text-emerald-700 border-emerald-100 dark:from-emerald-300/10 dark:to-emerald-300/15 dark:text-emerald-200 dark:border-emerald-300/25',
    sky:
      'from-sky-50 to-sky-100 text-sky-700 border-sky-100 dark:from-sky-300/10 dark:to-sky-300/15 dark:text-sky-200 dark:border-sky-300/25',
    slate:
      'from-slate-50 to-slate-100 text-slate-700 border-slate-200 dark:from-surface-800 dark:to-surface-700 dark:text-slate-200 dark:border-surface-700',
  }
  return (
    <div className="stat-card">
      <div className="min-w-0 flex-1">
        <div className="text-xs text-slate-500 dark:text-slate-400 font-medium">{label}</div>
        <div className="text-2xl font-bold text-slate-800 dark:text-slate-100 mt-1">{value}</div>
        {sub && <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{sub}</div>}
        {trend && <div className="text-xs text-emerald-600 dark:text-emerald-200 font-semibold mt-1">{trend}</div>}
      </div>
      <div
        className={`w-11 h-11 shrink-0 rounded-xl bg-gradient-to-br border flex items-center justify-center ${tones[tone]}`}
      >
        <Icon className="w-5 h-5" />
      </div>
    </div>
  )
}
