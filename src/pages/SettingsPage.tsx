import PageHeader from '@/components/PageHeader'
import { resetData } from '@/data/store'
import { Database, Settings as SettingsIcon, RotateCcw, Flame, Moon, Sun, Monitor, Palette } from 'lucide-react'
import { useTheme, type ThemeMode } from '@/theme/ThemeContext'

export default function SettingsPage() {
  const { mode, resolved, setMode } = useTheme()

  function handleReset() {
    if (confirm('Reset all demo data? This action cannot be undone.')) {
      resetData()
      window.location.reload()
    }
  }

  const themeOptions: { id: ThemeMode; label: string; description: string; icon: typeof Sun }[] = [
    {
      id: 'light',
      label: 'Light',
      description: 'Crisp, high-saturation palette for daytime use.',
      icon: Sun,
    },
    {
      id: 'dark',
      label: 'Dark',
      description: 'Same brand hues, desaturated for low-light comfort.',
      icon: Moon,
    },
    {
      id: 'system',
      label: 'System',
      description: 'Follow your operating-system preference.',
      icon: Monitor,
    },
  ]

  return (
    <div>
      <PageHeader title="Settings" subtitle="Manage your account & system preferences" icon={SettingsIcon} />

      <div className="grid lg:grid-cols-2 gap-4">
        <div className="card p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2 dark:text-slate-100">
            <Palette className="w-4 h-4" /> Appearance
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mb-4">
            Choose how JJMMC ERP looks. Currently rendering as
            <span className="font-semibold text-slate-700 dark:text-slate-200"> {resolved} </span>
            mode.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {themeOptions.map((opt) => {
              const Icon = opt.icon
              const active = mode === opt.id
              return (
                <button
                  key={opt.id}
                  onClick={() => setMode(opt.id)}
                  className={`text-left p-3 rounded-xl border transition ${
                    active
                      ? 'border-brand-500 bg-brand-50 ring-2 ring-brand-200 dark:bg-brand-300/10 dark:border-brand-300 dark:ring-brand-300/25'
                      : 'border-slate-200 hover:border-brand-300 hover:bg-brand-50/40 dark:border-surface-700 dark:hover:border-brand-300/40 dark:hover:bg-brand-300/5'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <Icon
                      className={`w-4 h-4 ${
                        active ? 'text-brand-700 dark:text-brand-200' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    />
                    <span
                      className={`text-sm font-semibold ${
                        active ? 'text-brand-800 dark:text-brand-200' : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {opt.label}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1.5 leading-snug">
                    {opt.description}
                  </p>
                </button>
              )
            })}
          </div>

          <div className="mt-4 p-3 rounded-lg bg-slate-50 border border-slate-200 dark:bg-surface-800 dark:border-surface-700">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">
              Tip: click the sun / moon icon in the top bar for a quick toggle. Hold
              <kbd className="mx-1 px-1.5 py-0.5 rounded bg-white border border-slate-200 text-[10px] font-mono dark:bg-surface-900 dark:border-surface-700">
                Shift
              </kbd>
              while clicking it to switch to System.
            </div>
          </div>
        </div>

        <div className="card p-5">
          <h3 className="font-semibold mb-3 flex items-center gap-2 dark:text-slate-100">
            <Database className="w-4 h-4" /> Backend / Data Source
          </h3>
          <div className="bg-amber-50 border border-amber-200 dark:bg-amber-300/10 dark:border-amber-300/25 rounded-lg p-4">
            <div className="text-sm font-semibold text-amber-800 dark:text-amber-200">
              Currently running: Demo Mode
            </div>
            <p className="text-xs text-amber-700 dark:text-amber-200/90 mt-1">
              All data is stored in browser localStorage and is regenerated on reset. To connect to
              Firebase, update the data layer to use Firebase Firestore & Authentication.
            </p>
            <ol className="list-decimal list-inside text-xs text-amber-700 dark:text-amber-200/90 mt-3 space-y-1">
              <li>Add Firebase project credentials via environment variables.</li>
              <li>Replace <code>src/data/store.ts</code> with Firestore adapters.</li>
              <li>Update <code>AuthContext</code> to use Firebase Auth JWT.</li>
            </ol>
          </div>

          <div className="flex items-center gap-2 mt-4">
            <button className="btn-secondary" onClick={handleReset}>
              <RotateCcw className="w-4 h-4" /> Reset Demo Data
            </button>
          </div>
        </div>

        <div className="card p-5 lg:col-span-2">
          <h3 className="font-semibold mb-3 dark:text-slate-100">Other preferences</h3>
          <div className="flex items-center justify-between p-3 border border-slate-200 dark:border-surface-700 rounded-lg">
            <div>
              <div className="font-medium text-sm flex items-center gap-2 dark:text-slate-100">
                <Flame className="w-4 h-4" /> Compact Tables
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                Show more rows per page.
              </div>
            </div>
            <span className="text-xs text-slate-400 dark:text-slate-500">Coming soon</span>
          </div>
        </div>
      </div>
    </div>
  )
}
