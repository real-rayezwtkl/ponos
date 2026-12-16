import { createContext, useCallback, useContext, useEffect, useRef, useState } from 'react'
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
  /** The API didn't answer with JSON (server waking up / restarting / misrouted). We keep retrying. */
  unavailable: boolean
  /** Auto-retries are exhausted; the server is still not answering properly. */
  gaveUp: boolean
  retry: () => void
  login: (identifier: string, password: string) => Promise<void>
  register: (input: RegisterInput) => Promise<void>
  logout: () => Promise<void>
}

const AuthContext = createContext<AuthValue | null>(null)
const MAX_AUTO_RETRIES = 40 // ~3.5 minutes at 5s each

function isUser(data: unknown): data is User {
  return !!data && typeof data === 'object' && typeof (data as User).id === 'number'
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [status, setStatus] = useState<'loading' | 'ready' | 'unavailable'>('loading')
  const attempts = useRef(0)
  const [gaveUp, setGaveUp] = useState(false)

  const load = useCallback(async () => {
    try {
      // Prime the csrftoken cookie, then load the session's user.
      await apiClient.get('/api/accounts/csrf/').catch(() => {})
      const res = await apiClient.get('/api/accounts/me/')
      if (!isUser(res.data)) throw new Error('API did not return a user')
      setUser(res.data)
      setStatus('ready')
    } catch (err) {
      const code = (err as { response?: { status?: number } })?.response?.status
      if (code === 401 || code === 403) {
        setUser(null) // reachable, just signed out
        setStatus('ready')
      } else {
        setStatus('unavailable')
      }
    }
  }, [])

  useEffect(() => {
    load()
  }, [load])

  useEffect(() => {
    if (status !== 'unavailable') return
    if (attempts.current >= MAX_AUTO_RETRIES) {
      setGaveUp(true)
      return
    }
    const t = setTimeout(() => {
      attempts.current += 1
      load()
    }, 5000)
    return () => clearTimeout(t)
  }, [status, load])

  const retry = useCallback(() => {
    attempts.current = 0
    setGaveUp(false)
    setStatus('loading')
    load()
  }, [load])

  // Django rotates the CSRF token on login, so re-prime it before the next write.
  const afterAuth = useCallback(async (res: { data: unknown }) => {
    if (!isUser(res.data)) throw new Error('Unexpected response from the server')
    await apiClient.get('/api/accounts/csrf/').catch(() => {})
    setUser(res.data)
  }, [])

  const login = useCallback(
    async (identifier: string, password: string) => {
      await afterAuth(await apiClient.post('/api/accounts/login/', { identifier, password }))
    },
    [afterAuth],
  )

  const register = useCallback(
    async (input: RegisterInput) => {
      await afterAuth(await apiClient.post('/api/accounts/register/', input))
    },
    [afterAuth],
  )

  const logout = useCallback(async () => {
    await apiClient.post('/api/accounts/logout/').catch(() => {})
    setUser(null)
  }, [])

  return (
    <AuthContext.Provider
      value={{ user, loading: status === 'loading', unavailable: status === 'unavailable', gaveUp, retry, login, register, logout }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth(): AuthValue {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider')
  return ctx
}
