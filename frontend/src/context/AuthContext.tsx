import { authApi } from '@/api/auth'
import type { User } from '@/types'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'

interface AuthContextValue {
  user: User | null
  isLoading: boolean
  login: (email: string, password: string) => Promise<User>
  logout: () => void
}

const AuthContext = createContext<AuthContextValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('accessToken')
    if (!token) { setIsLoading(false); return }
    authApi.me()
      .then((res) => setUser(res.data))
      .catch(() => { localStorage.removeItem('accessToken'); setUser(null) })
      .finally(() => setIsLoading(false))
  }, [])

  async function login(email: string, password: string): Promise<User> {
    const { data: tokens } = await authApi.login(email, password)
    localStorage.setItem('accessToken', tokens.accessToken)
    localStorage.setItem('refreshToken', tokens.refreshToken)
    const { data: me } = await authApi.me()
    setUser(me)
    return me
  }

  function logout() {
    const refreshToken = localStorage.getItem('refreshToken')
    if (refreshToken) authApi.logout(refreshToken).catch(() => {})
    localStorage.removeItem('accessToken')
    localStorage.removeItem('refreshToken')
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, isLoading, login, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
