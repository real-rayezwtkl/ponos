import { createContext, useCallback, useContext, useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { apiClient } from '../api/client'
import type { User } from '../api/types'

export interface RegisterInput {
  username: string
  email: string
  password: string
  first_name?: string
}

interface AuthValue {
  user: User | null
  loading: boolean
  login: (identifier: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let cancelled = false
    // Prime the csrftoken cookie, then load the session's user (401/403 => signed out).
    apiClient
      .get('/api/accounts/csrf/')
      .catch(() => {})
      .then(() => apiClient.get<User>('/api/accounts/me/'))
      .then((res) => !cancelled && setUser(res.data))
      .catch(() => !cancelled && setUser(null))
      .finally(() => !cancelled && setLoading(false))
    return () => {
      cancelled = true
    }
  }, [])

  // Django rotates the CSRF token on login, so re-prime it before the next write.
  const afterAuth = useCallback(async (res: { data: User }) => {
    await apiClient.get('/api/accounts/csrf/').catch(() => {})
    setUser(res.data)
  }, [])

  const login = useCallback(
    async (identifier: string, password: string) => {
      await afterAuth(await apiClient.post<User>('/api/accounts/login/', { identifier, password }))
    },
    [afterAuth],
  )

  const register = useCallback(
    async (input: RegisterInput) => {
      await afterAuth(await apiClient.post<User>('/api/accounts/register/', input))
    },
    [afterAuth],
  )

  const logout = useCallback(async () => {
    await apiClient.post('/api/accounts/logout/').catch(() => {})
    setUser(null)
  }, [])

  return <AuthContext.Provider value={{ user, loading, login, register, logout }}>{children}</AuthContext.Provider>
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
