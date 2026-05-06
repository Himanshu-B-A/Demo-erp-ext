import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react'
import type { Role, User } from '@/types'
import { getData } from '@/data/store'

interface AuthContextValue {
  user: User | null
  login: (role: Role) => void
  loginByEmail: (email: string, _password: string) => { ok: boolean; message?: string }
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined)
const STORAGE_KEY = 'jjmmc-erp-auth'

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY)
      return raw ? (JSON.parse(raw) as User) : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    if (user) localStorage.setItem(STORAGE_KEY, JSON.stringify(user))
    else localStorage.removeItem(STORAGE_KEY)
  }, [user])

  const value: AuthContextValue = useMemo(
    () => ({
      user,
      login: (role: Role) => {
        const users = getData().users
        const found = users.find((u) => u.role === role)
        if (found) setUser(found)
      },
      loginByEmail: (email, password) => {
        const users = getData().users
        const found = users.find((u) => u.email.toLowerCase() === email.toLowerCase())
        if (!found) return { ok: false, message: 'No account found for this email.' }
        if (found.password && password && found.password !== password) {
          return { ok: false, message: 'Incorrect password.' }
        }
        setUser(found)
        return { ok: true }
      },
      logout: () => setUser(null),
    }),
    [user]
  )

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
