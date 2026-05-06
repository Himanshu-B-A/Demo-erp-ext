import { useAuth } from '@/auth/AuthContext'
import PageHeader from '@/components/PageHeader'
import { useData } from '@/data/store'
import { FileText, GraduationCap, ClipboardList, Shield } from 'lucide-react'
import DataTable, { type Column } from '@/components/DataTable'
import type { ExamResult, ExamType } from '@/types'
import { useMemo, useState } from 'react'
import StatCard from '@/components/StatCard'
import { isSubjectAllowedForYear } from '@/data/academic'

type Tab = 'ia' | 'final'

// Internal Assessment grouping covers all formative work: IA, Practical, Viva.
// Final grouping covers summative results: Final & University.
const TAB_TYPES: Record<Tab, ExamType[]> = {
  ia: ['Internal Assessment', 'Practical', 'Viva'],
  final: ['Final', 'University'],
}

const TABS: { id: Tab; label: string; sub: string; icon: typeof FileText }[] = [
  { id: 'ia', label: 'Internal Assessment', sub: 'IA · Practical · Viva', icon: ClipboardList },
  { id: 'final', label: 'Final Exam', sub: 'Final · University', icon: GraduationCap },
]

export default function MyExamsPage() {
  const { user } = useAuth()
  const data = useData((d) => d)
  const me = data.students.find((s) => s.id === user?.linkedId)
  const allResults = useMemo(() => {
    if (!me) return []
    return data.results.filter(
      (r) => r.studentId === me.id && isSubjectAllowedForYear(r.subject, me.year)
    )
  }, [data.results, me?.id, me?.year])

  const [tab, setTab] = useState<Tab>('ia')

  const tabResults = useMemo(
    () => allResults.filter((r) => TAB_TYPES[tab].includes(r.examType)),
    [allResults, tab]
  )

  const tabStats = useMemo(() => {
    if (!tabResults.length) return { count: 0, avg: 0, pass: 0 }
    const avg = Math.round(
      tabResults.reduce((a, r) => a + (r.marksObtained / r.maxMarks) * 100, 0) /
        tabResults.length
    )
    const pass = Math.round(
      (tabResults.filter((r) => r.grade !== 'F').length / tabResults.length) * 100
    )
    return { count: tabResults.length, avg, pass }
  }, [tabResults])

  const tabCounts = useMemo(() => {
    const m: Record<Tab, number> = { ia: 0, final: 0 }
    for (const r of allResults) {
      if (TAB_TYPES.ia.includes(r.examType)) m.ia += 1
      else if (TAB_TYPES.final.includes(r.examType)) m.final += 1
    }
    return m
  }, [allResults])

  const columns: Column<ExamResult>[] = [
    { key: 'subject', header: 'Subject', sortable: true },
    { key: 'examType', header: 'Type', sortable: true },
    {
      key: 'marks',
      header: 'Marks',
      render: (r) => (
        <div className="flex items-center gap-2">
          <div className="w-20 h-1.5 bg-slate-200 dark:bg-surface-700 rounded-full">
            <div
              className={`h-full rounded-full ${
                r.marksObtained / r.maxMarks >= 0.5
                  ? 'bg-emerald-500 dark:bg-emerald-300'
                  : 'bg-rose-500 dark:bg-rose-300'
              }`}
              style={{ width: `${(r.marksObtained / r.maxMarks) * 100}%` }}
            />
          </div>
          <span className="font-medium dark:text-slate-200">
            {r.marksObtained}/{r.maxMarks}
          </span>
        </div>
      ),
    },
    {
      key: 'grade',
      header: 'Grade',
      render: (r) => <span className="badge-blue">{r.grade}</span>,
    },
    { key: 'examDate', header: 'Date' },
  ]

  return (
    <div>
      <PageHeader
        title="My Results"
        subtitle="Private list: only your rows (or your linked child’s if you are a parent). URL is /me/results — different from staff Examinations."
        icon={FileText}
      />

      <div className="mb-4 flex gap-3 rounded-xl border-l-4 border-emerald-600 bg-emerald-50/90 dark:bg-emerald-950/35 dark:border-emerald-500 px-4 py-3 text-sm text-emerald-950 dark:text-emerald-50">
        <Shield className="w-5 h-5 shrink-0 text-emerald-700 dark:text-emerald-300 mt-0.5" aria-hidden />
        <div>
          <div className="font-semibold text-emerald-950 dark:text-emerald-100">This is your personal results page</div>
          <p className="mt-1 text-emerald-900/90 dark:text-emerald-100/85 leading-relaxed">
            Nothing here is class-wide or anonymous: every row is tied to your login (students) or your linked ward
            (parents). College staff use <strong>Academics → Examinations</strong> to work with all students — that is a
            different screen.
          </p>
        </div>
      </div>

      <div className="card p-1 mb-4 inline-flex gap-1 flex-wrap">
        {TABS.map((t) => {
          const Icon = t.icon
          const on = tab === t.id
          return (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition ${
                on
                  ? 'bg-brand-700 text-white dark:bg-brand-300 dark:text-surface-950'
                  : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-surface-800'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>
                {t.label}
                <span
                  className={`ml-1.5 inline-flex items-center justify-center text-[10px] px-1.5 py-0.5 rounded-full ${
                    on ? 'bg-white/20' : 'bg-slate-200 dark:bg-surface-700'
                  }`}
                >
                  {tabCounts[t.id]}
                </span>
              </span>
              <span
                className={`text-[10px] hidden sm:inline ${
                  on ? 'text-white/80' : 'text-slate-400 dark:text-slate-500'
                }`}
              >
                · {t.sub}
              </span>
            </button>
          )
        })}
      </div>

      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
        <StatCard
          label={tab === 'ia' ? 'IA Records' : 'Final Records'}
          value={tabStats.count}
          icon={FileText}
          tone="brand"
        />
        <StatCard label="Average" value={tabStats.avg + '%'} icon={FileText} tone="indigo" />
        <StatCard label="Pass Rate" value={tabStats.pass + '%'} icon={FileText} tone="emerald" />
      </div>

      <DataTable columns={columns} rows={tabResults} pageSize={12} />
    </div>
  )
}
