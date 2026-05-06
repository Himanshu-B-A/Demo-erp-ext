import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { CalendarDays } from 'lucide-react'
import { useMemo } from 'react'
import { phaseLabelForYear } from '@/data/academic'
import type { YearLevel } from '@/types'

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'] as const
const SLOTS = [
  ['08:30', '09:30'],
  ['09:30', '10:30'],
  ['10:45', '11:45'],
  ['11:45', '12:45'],
  ['14:00', '15:00'],
  ['15:00', '16:00'],
]

const TYPE_COLORS: Record<string, string> = {
  Lecture:
    'bg-brand-50 border-brand-200 text-brand-800 dark:bg-brand-300/10 dark:border-brand-300/25 dark:text-brand-200',
  Practical:
    'bg-amber-50 border-amber-200 text-amber-800 dark:bg-amber-300/10 dark:border-amber-300/25 dark:text-amber-200',
  Clinical:
    'bg-emerald-50 border-emerald-200 text-emerald-800 dark:bg-emerald-300/10 dark:border-emerald-300/25 dark:text-emerald-200',
  Tutorial:
    'bg-indigo-50 border-indigo-200 text-indigo-800 dark:bg-indigo-300/10 dark:border-indigo-300/25 dark:text-indigo-200',
  Seminar:
    'bg-rose-50 border-rose-200 text-rose-800 dark:bg-rose-300/10 dark:border-rose-300/25 dark:text-rose-200',
}

export default function MyTimetablePage() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const me = data.students.find((s) => s.id === user?.linkedId)
  const year = me?.year || '1st Year'

  const grid = useMemo(() => {
    const m: Record<string, any> = {}
    for (const s of data.timetable.filter((t) => t.year === year)) {
      m[`${s.day}-${s.startTime}`] = s
    }
    return m
  }, [data.timetable, year])

  return (
    <div>
      <PageHeader
        title="My Timetable"
        subtitle={`Weekly schedule · ${phaseLabelForYear(year as YearLevel)}`}
        icon={CalendarDays}
      />

      <div className="card overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 dark:bg-surface-900/80">
              <tr>
                <th className="px-3 py-3 text-left font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase">Time</th>
                {DAYS.map((d) => (
                  <th key={d} className="px-3 py-3 text-left font-semibold text-slate-500 dark:text-slate-400 text-xs uppercase min-w-[150px]">
                    {d}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {SLOTS.map(([start, end]) => (
                <tr key={start} className="border-t border-slate-100 dark:border-surface-800">
                  <td className="px-3 py-3 text-xs font-semibold text-slate-500 dark:text-slate-400">
                    {start}<br />– {end}
                  </td>
                  {DAYS.map((d) => {
                    const slot = grid[`${d}-${start}`]
                    return (
                      <td key={d} className="px-2 py-2">
                        {slot ? (
                          <div className={`h-20 rounded-lg border p-2 text-xs ${TYPE_COLORS[slot.type]}`}>
                            <div className="font-semibold leading-tight">{slot.subject}</div>
                            <div className="text-[10px] opacity-70 mt-0.5 truncate">{slot.faculty}</div>
                            <div className="flex items-center justify-between mt-1">
                              <span className="text-[10px] opacity-70">{slot.room}</span>
                              <span className="text-[10px] font-semibold uppercase">{slot.type}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="h-20 rounded-lg bg-slate-50/60 dark:bg-surface-800/40" />
                        )}
                      </td>
                    )
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
