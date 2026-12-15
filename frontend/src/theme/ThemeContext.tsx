import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react'
import type { ReactNode } from 'react'
import { apiClient } from '../api/client'

export type ThemeMode = 'light' | 'dark' | 'system'

const DEFAULT_ACCENT = '#7A66C9'
const STORAGE_KEY = 'ponos:theme'

interface StoredTheme {
  mode: ThemeMode
  accent: string
}

interface ThemeContextValue {
  mode: ThemeMode
  accent: string
  resolvedMode: 'light' | 'dark'
  setMode: (mode: ThemeMode) => void
  setAccent: (hex: string) => void
  resetAccent: () => void
  hydrate: (mode: ThemeMode, accent: string) => void
}

const ThemeContext = createContext<ThemeContextValue | null>(null)

function readStoredTheme(): StoredTheme {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) return JSON.parse(raw) as StoredTheme
  } catch {
    // ignore malformed storage
  }
  return { mode: 'system', accent: DEFAULT_ACCENT }
}

/** Pick white or near-black text for a given accent, so any custom colour stays readable. */
function readableOn(hex: string): string {
  const n = parseInt(hex.slice(1), 16)
  const lin = (c: number) => {
    const v = c / 255
    return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4)
  }
  const lum = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
  return lum > 0.4 ? '#17161f' : '#ffffff'
}

function systemPrefersDark(): boolean {
  return window.matchMedia('(prefers-color-scheme: dark)').matches
}

export function ThemeProvider({ children }: { children: ReactNode }) {
  const [mode, setModeState] = useState<ThemeMode>(() => readStoredTheme().mode)
  const [accent, setAccentState] = useState<string>(() => readStoredTheme().accent)
  const resolvedMode = mode === 'system' ? (systemPrefersDark() ? 'dark' : 'light') : mode

  // Apply to the DOM whenever mode/accent change.
  useEffect(() => {
    document.documentElement.setAttribute('data-theme', resolvedMode)
    document.documentElement.style.setProperty('--color-accent', accent)
    document.documentElement.style.setProperty('--color-accent-fg', readableOn(accent))
  }, [resolvedMode, accent])

  // Track OS-level scheme changes when in "system" mode.
  useEffect(() => {
    if (mode !== 'system') return
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    const listener = () => {
      document.documentElement.setAttribute('data-theme', systemPrefersDark() ? 'dark' : 'light')
    }
    mq.addEventListener('change', listener)
    return () => mq.removeEventListener('change', listener)
  }, [mode])

  const persist = useCallback((next: StoredTheme) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    // Best-effort sync to the backend so preferences follow the user across
    // devices. Silently ignored if the user isn't logged in yet.
    apiClient
      .patch('/api/accounts/me/', { theme_mode: next.mode, accent_color: next.accent })
      .catch(() => {})
  }, [])

  const setMode = useCallback(
    (next: ThemeMode) => {
      setModeState(next)
      persist({ mode: next, accent })
    },
    [accent, persist],
  )

  const setAccent = useCallback(
    (hex: string) => {
      setAccentState(hex)
      persist({ mode, accent: hex })
    },
    [mode, persist],
  )

  const resetAccent = useCallback(() => setAccent(DEFAULT_ACCENT), [setAccent])

  // Adopt the theme saved on the account (e.g. set on another device) without writing it back.
  const hydrate = useCallback((nextMode: ThemeMode, nextAccent: string) => {
    setModeState(nextMode)
    setAccentState(nextAccent)
    localStorage.setItem(STORAGE_KEY, JSON.stringify({ mode: nextMode, accent: nextAccent }))
  }, [])

  const value = useMemo(
    () => ({ mode, accent, resolvedMode, setMode, setAccent, resetAccent, hydrate }),
    [mode, accent, resolvedMode, setMode, setAccent, resetAccent, hydrate],
  )

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
}

export function useTheme(): ThemeContextValue {
  const ctx = useContext(ThemeContext)
  if (!ctx) throw new Error('useTheme must be used within a ThemeProvider')
  return ctx
}

export const DEFAULT_ACCENT_COLOR = DEFAULT_ACCENT
