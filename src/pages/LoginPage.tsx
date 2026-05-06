import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '@/auth/AuthContext'
import { useData, repairDemoAccounts } from '@/data/store'
import type { Role } from '@/types'
import ThemeToggle from '@/components/ThemeToggle'
import {
  Building2,
  GraduationCap,
  Shield,
  UserCog,
  Users,
  UserSquare2,
  BookOpen,
  LogIn,
  Sparkles,
  Store,
  Mail,
  Lock,
  Eye,
  EyeOff,
  ChevronDown,
  ChevronUp,
  AlertCircle,
  RefreshCcw,
  Stethoscope,
  Activity,
  ClipboardList,
} from 'lucide-react'

const ROLE_META: Record<Role, { label: string; icon: typeof Shield; color: string; note?: string }> = {
  admin: {
    label: 'Administrator',
    icon: Shield,
    color:
      'bg-rose-100 text-rose-700 border-rose-200 dark:bg-rose-300/10 dark:text-rose-200 dark:border-rose-300/25',
  },
  principal: {
    label: 'Principal',
    icon: Building2,
    color:
      'bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-300/10 dark:text-indigo-200 dark:border-indigo-300/25',
  },
  hod: {
    label: 'Head of Department',
    icon: UserCog,
    color:
      'bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-300/10 dark:text-violet-200 dark:border-violet-300/25',
  },
  faculty: {
    label: 'Faculty',
    icon: BookOpen,
    color:
      'bg-emerald-100 text-emerald-700 border-emerald-200 dark:bg-emerald-300/10 dark:text-emerald-200 dark:border-emerald-300/25',
  },
  student: {
    label: 'Student',
    icon: GraduationCap,
    color:
      'bg-sky-100 text-sky-700 border-sky-200 dark:bg-sky-300/10 dark:text-sky-200 dark:border-sky-300/25',
  },
  parent: {
    label: 'Parent / Guardian',
    icon: UserSquare2,
    color:
      'bg-amber-100 text-amber-700 border-amber-200 dark:bg-amber-300/10 dark:text-amber-200 dark:border-amber-300/25',
  },
  storekeeper: {
    label: 'Store Keeper',
    icon: Store,
    color:
      'bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-300/10 dark:text-teal-200 dark:border-teal-300/25',
  },
}

export default function LoginPage() {
  const { loginByEmail, user } = useAuth()
  const navigate = useNavigate()
  const users = useData((d) => d.users)

  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [showDemoList, setShowDemoList] = useState(false)

  if (user) {
    navigate('/', { replace: true })
  }

  const demoAccounts = useMemo(() => {
    const order: Role[] = ['admin', 'principal', 'hod', 'faculty', 'student', 'parent', 'storekeeper']
    return order
      .map((r) => {
        const u = users.find((x) => x.role === r)
        if (!u) return null
        return {
          role: r,
          name: u.name,
          email: u.email,
          password: u.password || 'any password',
        }
      })
      .filter(Boolean) as { role: Role; name: string; email: string; password: string }[]
  }, [users])

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    setError('')
    if (!email.trim()) {
      setError('Please enter your email.')
      return
    }
    if (!password) {
      setError('Please enter your password.')
      return
    }
    setLoading(true)
    const result = loginByEmail(email.trim(), password)
    setLoading(false)
    if (!result.ok) {
      setError(result.message || 'Unable to sign in.')
      return
    }
    navigate('/', { replace: true })
  }

  function fillDemo(acc: { email: string; password: string }) {
    setEmail(acc.email)
    setPassword(acc.password === 'any password' ? 'demo' : acc.password)
    setError('')
  }

  const inputClass =
    'w-full h-11 rounded-lg border border-slate-200 bg-white pl-10 pr-3 text-sm text-slate-800 placeholder:text-slate-400 outline-none transition focus:border-brand-500 focus:ring-2 focus:ring-brand-100 dark:border-surface-700 dark:bg-surface-900 dark:text-slate-100 dark:placeholder:text-slate-500 dark:focus:border-brand-300 dark:focus:ring-brand-500/20'

  return (
    <div className="min-h-screen bg-slate-100 dark:bg-surface-950 flex flex-col">
      <div className="absolute top-4 right-4 z-50">
        <ThemeToggle />
      </div>

      <main className="flex-1 flex items-center justify-center p-4 sm:p-6 lg:p-10">
        <div className="w-full max-w-5xl flex flex-col md:flex-row min-h-[min(100vh-2rem,760px)] md:min-h-[560px] rounded-2xl overflow-hidden shadow-[0_25px_60px_-15px_rgba(15,23,42,0.25)] dark:shadow-[0_25px_60px_-15px_rgba(0,0,0,0.5)] border border-slate-200/90 dark:border-surface-800 bg-white dark:bg-surface-900">
          {/* Form panel (left on md+, top on mobile) */}
          <div className="flex-1 flex flex-col justify-center px-8 py-10 sm:px-10 sm:py-12 lg:px-14 bg-white dark:bg-surface-950">
            <div className="flex items-center gap-3 mb-8">
              <div className="w-11 h-11 rounded-xl bg-slate-900 dark:bg-brand-300 flex items-center justify-center text-white dark:text-surface-950 shadow-sm">
                <Users className="w-5 h-5" />
              </div>
              <div>
                <div className="text-lg font-bold tracking-tight text-slate-900 dark:text-slate-100">JJMMC ERP</div>
                <div className="text-xs text-slate-500 dark:text-slate-400">Medical College Management</div>
              </div>
            </div>

            <h1 className="text-2xl sm:text-[1.65rem] font-bold text-slate-900 dark:text-slate-100 tracking-tight">
              Sign in to your account
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
              Enter your credentials to access the dashboard. Your role is detected automatically after sign-in.
            </p>

            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-600 dark:text-slate-300 mb-1.5">
                  Email address
                </label>
                <div className="relative">
                  <Mail className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type="email"
                    className={inputClass}
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@jjmmc.edu.in"
                    autoComplete="email"
                    required
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <label className="text-xs font-semibold text-slate-600 dark:text-slate-300">Password</label>
                  <button
                    type="button"
                    className="text-xs font-medium text-sky-600 hover:text-sky-700 dark:text-sky-400 dark:hover:text-sky-300"
                    onClick={() => alert('Please contact the administrator to reset your password.')}
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <Lock className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    className={`${inputClass} pr-11`}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2 top-1/2 -translate-y-1/2 p-2 rounded-md text-slate-400 hover:bg-slate-100 hover:text-slate-600 dark:hover:bg-surface-800 dark:hover:text-slate-200"
                    aria-label={showPassword ? 'Hide password' : 'Show password'}
                  >
                    {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700 dark:bg-red-300/10 dark:border-red-300/25 dark:text-red-200">
                  <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                  <span>{error}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={loading}
                className="w-full h-11 rounded-lg bg-[#0a0a3c] hover:bg-[#12124a] text-white text-sm font-semibold shadow-sm transition disabled:opacity-60 dark:bg-brand-300 dark:text-surface-950 dark:hover:bg-brand-200 flex items-center justify-center gap-2"
              >
                <LogIn className="w-4 h-4" />
                {loading ? 'Signing in…' : 'Sign in'}
              </button>
            </form>

            <div className="relative my-8">
              <div className="absolute inset-0 flex items-center">
                <div className="w-full border-t border-slate-200 dark:border-surface-800" />
              </div>
              <div className="relative flex justify-center text-xs">
                <span className="bg-white dark:bg-surface-950 px-3 text-slate-400 font-medium uppercase tracking-wide">
                  or
                </span>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setShowDemoList((v) => !v)}
              className="w-full h-11 rounded-lg border border-slate-200 bg-white text-sm font-medium text-slate-700 hover:bg-slate-50 flex items-center justify-center gap-2 transition dark:bg-surface-900 dark:border-surface-700 dark:text-slate-200 dark:hover:bg-surface-800"
            >
              <Sparkles className="w-4 h-4 text-amber-500" />
              Continue with demo account
              {showDemoList ? <ChevronUp className="w-4 h-4 ml-auto opacity-60" /> : <ChevronDown className="w-4 h-4 ml-auto opacity-60" />}
            </button>

            {showDemoList && (
              <div className="mt-4 space-y-1.5 max-h-[220px] overflow-y-auto pr-1">
                {demoAccounts.map((acc) => {
                  const meta = ROLE_META[acc.role]
                  const Icon = meta.icon
                  return (
                    <button
                      key={acc.role}
                      type="button"
                      onClick={() => fillDemo(acc)}
                      className="w-full flex items-center gap-3 p-2.5 rounded-lg border border-slate-200 bg-slate-50/80 hover:border-brand-300 hover:bg-white text-left transition dark:border-surface-700 dark:bg-surface-900 dark:hover:border-brand-300/40 dark:hover:bg-surface-800"
                    >
                      <div
                        className={`w-9 h-9 rounded-lg flex items-center justify-center border shrink-0 ${meta.color}`}
                      >
                        <Icon className="w-4 h-4" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold text-slate-800 dark:text-slate-100">{meta.label}</div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">{acc.email}</div>
                      </div>
                      <div className="text-[10px] font-mono text-slate-500 bg-white px-2 py-1 rounded border border-slate-100 dark:bg-surface-950 dark:border-surface-700 dark:text-slate-400 shrink-0">
                        {acc.password}
                      </div>
                    </button>
                  )
                })}
                <div className="flex items-center justify-between gap-2 pt-2">
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 leading-snug">
                    Tap a role to fill email & password. Local demo data; optional Firestore sync.
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      repairDemoAccounts()
                      setError('')
                    }}
                    title="Restore the seven demo accounts to their default emails and passwords"
                    className="text-[10px] inline-flex items-center gap-1 text-sky-600 hover:text-sky-700 font-semibold whitespace-nowrap dark:text-sky-400"
                  >
                    <RefreshCcw className="w-3 h-3" /> Reset
                  </button>
                </div>
              </div>
            )}

            <p className="text-xs text-slate-400 dark:text-slate-500 mt-8 text-center">
              Need an account?{' '}
              <span className="text-sky-600 dark:text-sky-400 font-medium">Contact your administrator.</span>
            </p>
          </div>

          {/* Brand panel (right on md+, below form on mobile) */}
          <div className="relative flex-1 min-h-[240px] md:min-h-0 bg-gradient-to-br from-[#06061f] via-[#0a0a3c] to-[#12125a] text-white flex flex-col justify-between p-8 sm:p-10 lg:p-12 overflow-hidden">
            <div
              className="pointer-events-none absolute inset-0 opacity-[0.12]"
              style={{
                backgroundImage: `radial-gradient(circle at 20% 30%, rgba(99, 102, 241, 0.5), transparent 45%),
                  radial-gradient(circle at 80% 20%, rgba(56, 189, 248, 0.35), transparent 40%),
                  radial-gradient(circle at 60% 80%, rgba(167, 139, 250, 0.4), transparent 50%)`,
              }}
            />

            <div className="relative flex-1 flex items-center justify-center py-6 md:py-4">
              <div className="relative w-full max-w-[280px] aspect-[4/3] flex items-center justify-center">
                <div className="absolute inset-0 rounded-2xl bg-white/[0.06] border border-white/10 backdrop-blur-sm" />
                <div className="relative flex items-end justify-center gap-3 sm:gap-4 px-4">
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-xl bg-white/95 text-[#0a0a3c] flex items-center justify-center shadow-lg">
                      <Stethoscope className="w-7 h-7 sm:w-8 sm:h-8" />
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-white/50">Clinical</span>
                  </div>
                  <div className="flex flex-col items-center gap-2 -mb-2">
                    <div className="w-16 h-24 sm:w-[4.5rem] sm:h-28 rounded-xl bg-sky-400/90 text-[#0a0a3c] flex items-center justify-center shadow-lg">
                      <ClipboardList className="w-8 h-8 sm:w-9 sm:h-9" />
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-white/50">Records</span>
                  </div>
                  <div className="flex flex-col items-center gap-2">
                    <div className="w-14 h-20 sm:w-16 sm:h-24 rounded-xl bg-white/90 text-[#0a0a3c] flex items-center justify-center shadow-lg">
                      <Activity className="w-7 h-7 sm:w-8 sm:h-8" />
                    </div>
                    <span className="text-[10px] uppercase tracking-wider text-white/50">Analytics</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="relative text-center space-y-3 pb-2">
              <h2 className="text-xl sm:text-2xl font-bold leading-snug px-2">Join the Future of Healthcare</h2>
              <p className="text-sm text-white/75 max-w-sm mx-auto leading-relaxed">
                Simplify, organize, and thrive with JJMMC ERP — one platform for academics, clinicals, and
                operations.
              </p>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
