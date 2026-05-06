import { useMemo, useState } from 'react'
import { Link, NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { useData } from '@/data/store'
import { NAV_ITEMS, BRAND } from './nav'
import { canAccessClinicalPostingNav, canAccessInternshipForUser } from '@/data/academic'
import {
  Bell,
  ChevronDown,
  LogOut,
  Menu,
  Search,
  Settings,
  User,
  X,
  Database,
  RotateCcw,
} from 'lucide-react'
import { resetData } from '@/data/store'
import ThemeToggle from '@/components/ThemeToggle'

export default function AppLayout() {
  const { user, logout } = useAuth()
  const faculty = useData((d) => d.faculty)
  const linkedStudent = useData((d) => {
    if (!user?.linkedId) return undefined
    if (user.role !== 'student' && user.role !== 'parent') return undefined
    return d.students.find((s) => s.id === user.linkedId)
  })
  const [open, setOpen] = useState(false)
  const [userMenu, setUserMenu] = useState(false)
  const location = useLocation()
  const navigate = useNavigate()

  const items = useMemo(() => {
    if (!user) return []
    const internshipPaths = new Set(['/internship'])
    const clinicalPaths = new Set(['/clinical', '/me/clinical'])
    const internshipOk = canAccessInternshipForUser(user, faculty)
    const clinicalOk = canAccessClinicalPostingNav(user.role, user.department, linkedStudent?.year)
    return NAV_ITEMS.filter((n) => {
      if (!n.roles.includes(user.role)) return false
      if (internshipPaths.has(n.to) && !internshipOk) return false
      if (clinicalPaths.has(n.to) && !clinicalOk) return false
      return true
    })
  }, [user, faculty, linkedStudent?.year])

  const grouped = useMemo(() => {
    const g: Record<string, typeof items> = {}
    for (const it of items) {
      const key = it.group || 'Main'
      g[key] = g[key] || []
      g[key].push(it)
    }
    return g
  }, [items])

  function handleLogout() {
    logout()
    navigate('/login', { replace: true })
  }

  function handleReset() {
    if (confirm('Reset demo data? This will regenerate all students, faculty, and records.')) {
      resetData()
      window.location.reload()
    }
  }

  if (!user) return null

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-surface-950">
      {/* Sidebar */}
      <aside
        className={`fixed lg:sticky top-0 left-0 z-40 h-screen w-72 shrink-0 border-r border-slate-200 bg-white dark:bg-surface-900 dark:border-surface-800 flex flex-col transition-transform ${
          open ? 'translate-x-0' : '-translate-x-full'
        } lg:translate-x-0`}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100 dark:border-surface-800">
          <Link to="/" className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-gradient-to-br from-brand-600 to-brand-800 dark:from-brand-300 dark:to-brand-400 text-white dark:text-surface-950 flex items-center justify-center shadow-soft">
              <BRAND.icon className="w-4.5 h-4.5" />
            </div>
            <div>
              <div className="text-sm font-bold text-slate-800 dark:text-slate-100">{BRAND.name}</div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 -mt-0.5">{BRAND.sub}</div>
            </div>
          </Link>
          <button onClick={() => setOpen(false)} className="lg:hidden text-slate-500 dark:text-slate-400">
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-4">
          {Object.entries(grouped).map(([group, list]) => (
            <div key={group} className="mb-5">
              <div className="text-[11px] uppercase tracking-wider text-slate-400 dark:text-slate-500 px-3 mb-2 font-semibold">
                {group}
              </div>
              <ul className="space-y-0.5">
                {list.map((it) => {
                  const Icon = it.icon
                  return (
                    <li key={it.to}>
                      <NavLink
                        to={it.to}
                        onClick={() => setOpen(false)}
                        className={({ isActive }) =>
                          `flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition min-h-[2.25rem] ${
                            isActive
                              ? 'bg-brand-50 text-brand-800 font-semibold border border-brand-100 dark:bg-brand-300/10 dark:text-brand-200 dark:border-brand-300/25'
                              : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900 dark:text-slate-300 dark:hover:bg-surface-800 dark:hover:text-slate-100'
                          }`
                        }
                      >
                        <Icon className="w-4 h-4 shrink-0 opacity-90" />
                        <span className="leading-snug">{it.label}</span>
                      </NavLink>
                    </li>
                  )
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="border-t border-slate-100 dark:border-surface-800 p-3">
          <div className="bg-amber-50 border border-amber-200 dark:bg-amber-300/10 dark:border-amber-300/25 rounded-lg px-3 py-2.5">
            <div className="flex items-center gap-2 text-amber-800 dark:text-amber-200 text-xs font-semibold">
              <Database className="w-3.5 h-3.5" /> Demo Mode
            </div>
            <div className="text-[11px] text-amber-700/80 dark:text-amber-200/80 mt-1">
              All data is stored locally. Firebase integration pending.
            </div>
            <button onClick={handleReset} className="mt-2 text-[11px] text-amber-800 dark:text-amber-200 hover:underline inline-flex items-center gap-1">
              <RotateCcw className="w-3 h-3" /> Reset demo data
            </button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Topbar */}
        <header className="sticky top-0 z-30 h-16 bg-white/85 dark:bg-surface-900/85 backdrop-blur border-b border-slate-200 dark:border-surface-800">
          <div className="h-full px-4 lg:px-6 flex items-center gap-2 sm:gap-3 min-h-16">
            <button
              type="button"
              className="lg:hidden shrink-0 h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-surface-800"
              onClick={() => setOpen(true)}
              aria-label="Open menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="flex-1 flex items-center min-w-0 max-w-md">
              <div className="relative w-full">
                <Search className="w-4 h-4 text-slate-400 dark:text-slate-500 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 bg-slate-50 text-sm text-slate-800 placeholder:text-slate-400 focus:bg-white focus:border-brand-500 outline-none dark:border-surface-700 dark:bg-surface-800 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:bg-surface-900 dark:focus:border-brand-300"
                  placeholder="Search students, faculty, fees…"
                />
              </div>
            </div>
            <div className="flex items-center gap-0.5 sm:gap-1 shrink-0 h-10">
              <ThemeToggle className="!p-0 h-10 w-10 shrink-0 inline-flex items-center justify-center" />
              <Link
                to="/notifications"
                className="relative shrink-0 h-10 w-10 inline-flex items-center justify-center rounded-lg text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-surface-800"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-2 right-2 w-2 h-2 rounded-full bg-rose-500 ring-2 ring-white dark:ring-surface-900" />
              </Link>
              <div className="relative h-10 flex items-center">
              <button
                type="button"
                onClick={() => setUserMenu((o) => !o)}
                className="flex h-10 items-center gap-2 pl-1 pr-2 rounded-lg hover:bg-slate-100 dark:hover:bg-surface-800"
              >
                <div className="w-8 h-8 shrink-0 rounded-full bg-gradient-to-br from-brand-500 to-brand-700 dark:from-brand-300 dark:to-brand-400 text-white dark:text-surface-950 text-sm font-semibold flex items-center justify-center">
                  {user.name
                    .split(' ')
                    .map((n) => n[0])
                    .slice(0, 2)
                    .join('')}
                </div>
                <div className="hidden sm:block text-left min-w-0 max-w-[140px] md:max-w-[200px]">
                  <div className="text-xs font-semibold text-slate-800 dark:text-slate-100 truncate leading-tight">{user.name}</div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400 capitalize leading-tight truncate">{user.role}</div>
                </div>
                <ChevronDown className="w-4 h-4 shrink-0 text-slate-500 dark:text-slate-400 hidden sm:block" />
              </button>
              {userMenu && (
                <div
                  className="absolute right-0 mt-2 w-56 bg-white dark:bg-surface-900 border border-slate-200 dark:border-surface-800 rounded-xl shadow-card dark:shadow-card-dark py-1 z-50"
                  onMouseLeave={() => setUserMenu(false)}
                >
                  <div className="px-3 py-2 border-b border-slate-100 dark:border-surface-800">
                    <div className="text-sm font-semibold dark:text-slate-100">{user.name}</div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">{user.email}</div>
                  </div>
                  <Link
                    to="/profile"
                    onClick={() => setUserMenu(false)}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-surface-800"
                  >
                    <User className="w-4 h-4" /> My Profile
                  </Link>
                  <Link
                    to="/settings"
                    onClick={() => setUserMenu(false)}
                    className="flex items-center gap-2 px-3 py-2 text-sm text-slate-700 hover:bg-slate-50 dark:text-slate-200 dark:hover:bg-surface-800"
                  >
                    <Settings className="w-4 h-4" /> Settings
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full flex items-center gap-2 px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 dark:text-rose-200 dark:hover:bg-rose-300/10"
                  >
                    <LogOut className="w-4 h-4" /> Log out
                  </button>
                </div>
              )}
              </div>
            </div>
          </div>
        </header>

        <main className="flex-1 px-4 lg:px-6 py-6">
          <div key={location.pathname}>
            <Outlet />
          </div>
        </main>

        <footer className="px-6 py-4 text-center text-xs text-slate-400 dark:text-slate-500 border-t border-slate-200 dark:border-surface-800 bg-white dark:bg-surface-900">
          © {new Date().getFullYear()} JJMMC ERP · Demo build · v1.0.0
        </footer>
      </div>

      {open && <div className="fixed inset-0 bg-slate-900/50 dark:bg-black/70 z-30 lg:hidden" onClick={() => setOpen(false)} />}
    </div>
  )
}
