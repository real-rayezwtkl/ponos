import { useCallback, useEffect, useRef, useState } from 'react'
import { apiClient } from '../api/client'
import type { Paginated, Task } from '../api/types'

type Mode = 'focus' | 'short_break' | 'long_break'

const LABELS: Record<Mode, string> = { focus: 'Focus', short_break: 'Short break', long_break: 'Long break' }
const DEFAULTS: Record<Mode, number> = { focus: 25, short_break: 5, long_break: 15 }
const STORAGE_KEY = 'ponos:pomodoro'

interface SessionRow {
  id: number
  session_type: Mode
  status: string
  started_at: string
}

function loadDurations(): Record<Mode, number> {
  try {
    return { ...DEFAULTS, ...JSON.parse(localStorage.getItem(STORAGE_KEY) ?? '{}') }
  } catch {
    return DEFAULTS
  }
}

function fmt(totalSeconds: number): string {
  const m = Math.floor(totalSeconds / 60)
  const s = totalSeconds % 60
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}

export default function Pomodoro() {
  const [durations, setDurations] = useState(loadDurations)
  const [mode, setMode] = useState<Mode>('focus')
  const [remaining, setRemaining] = useState(durations.focus * 60) // seconds
  const [running, setRunning] = useState(false)
  const [tasks, setTasks] = useState<Task[]>([])
  const [taskId, setTaskId] = useState<string>('')
  const [todayCount, setTodayCount] = useState(0)

  const endAt = useRef<number>(0) // wall-clock end time, so background tabs don't drift
  const sessionId = useRef<number | null>(null)

  const total = durations[mode] * 60
  const progress = total === 0 ? 0 : 1 - remaining / total

  const loadToday = useCallback(() => {
    apiClient
      .get<Paginated<SessionRow>>('/api/pomodoro/sessions/')
      .then((res) => {
        const today = new Date().toDateString()
        setTodayCount(
          res.data.results.filter(
            (s) => s.session_type === 'focus' && s.status === 'completed' && new Date(s.started_at).toDateString() === today,
          ).length,
        )
      })
      .catch(() => {})
  }, [])

  useEffect(() => {
    loadToday()
    apiClient
      .get<Paginated<Task>>('/api/tasks/', { params: { scope: 'self' } })
      .then((res) => setTasks(res.data.results.filter((t) => t.status !== 'done' && t.assignment_status !== 'pending')))
      .catch(() => {})
  }, [loadToday])

  const finish = useCallback(async () => {
    setRunning(false)
    if (sessionId.current) {
      await apiClient.post(`/api/pomodoro/sessions/${sessionId.current}/complete/`).catch(() => {})
      sessionId.current = null
      loadToday()
    }
    document.title = 'Ponos'
  }, [loadToday])

  // Tick off the wall clock (accurate even if the tab was throttled).
  useEffect(() => {
    if (!running) return
    const id = setInterval(() => {
      const left = Math.max(0, Math.round((endAt.current - Date.now()) / 1000))
      setRemaining(left)
      document.title = `${fmt(left)} · Ponos`
      if (left === 0) finish()
    }, 250)
    return () => clearInterval(id)
  }, [running, finish])

  async function start() {
    endAt.current = Date.now() + remaining * 1000
    setRunning(true)
    if (!sessionId.current) {
      const res = await apiClient
        .post<SessionRow>('/api/pomodoro/sessions/', {
          session_type: mode,
          duration_minutes: durations[mode],
          task: mode === 'focus' && taskId ? Number(taskId) : null,
        })
        .catch(() => null)
      sessionId.current = res?.data.id ?? null
    }
  }

  function pause() {
    setRunning(false)
    document.title = 'Ponos'
  }

  async function reset(nextMode: Mode = mode, nextDurations = durations) {
    setRunning(false)
    if (sessionId.current) {
      await apiClient.post(`/api/pomodoro/sessions/${sessionId.current}/cancel/`).catch(() => {})
      sessionId.current = null
    }
    setMode(nextMode)
    setRemaining(nextDurations[nextMode] * 60)
    document.title = 'Ponos'
  }

  function updateDuration(value: string) {
    const minutes = Math.min(180, Math.max(1, Number(value) || 1))
    const next = { ...durations, [mode]: minutes }
    setDurations(next)
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next))
    if (!running) setRemaining(minutes * 60)
  }

  const R = 100
  const C = 2 * Math.PI * R

  return (
    <div className="mx-auto max-w-md text-center">
      <h2 className="text-left text-2xl font-semibold">Pomodoro</h2>
      <p className="mt-1 text-left text-sm text-muted">Focus sessions, optionally tied to a task.</p>

      <div className="mt-6 inline-flex rounded-[var(--radius-ponos)] border border-border bg-surface p-1">
        {(Object.keys(LABELS) as Mode[]).map((m) => (
          <button
            key={m}
            onClick={() => reset(m)}
            className={`rounded-[calc(var(--radius-ponos)-2px)] px-3 py-1.5 text-sm transition-colors ${
              mode === m ? 'bg-accent text-accent-fg' : 'text-fg hover:bg-bg'
            }`}
          >
            {LABELS[m]}
          </button>
        ))}
      </div>

      <div className="relative mx-auto mt-8 h-64 w-64">
        <svg viewBox="0 0 220 220" className="h-full w-full -rotate-90">
          <circle cx="110" cy="110" r={R} fill="none" stroke="var(--color-border)" strokeWidth="3" />
          <circle
            cx="110"
            cy="110"
            r={R}
            fill="none"
            stroke="var(--color-accent)"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={C}
            strokeDashoffset={C * (1 - progress)}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono text-5xl tracking-tight">{fmt(remaining)}</span>
          <span className="mt-1 text-xs text-muted">{LABELS[mode]}</span>
        </div>
      </div>

      <div className="mt-6 flex justify-center gap-2">
        {running ? (
          <button onClick={pause} className="rounded-[var(--radius-ponos)] border border-border px-5 py-2 text-sm hover:border-accent">
            Pause
          </button>
        ) : (
          <button onClick={start} disabled={remaining === 0} className="rounded-[var(--radius-ponos)] bg-accent px-5 py-2 text-sm font-medium text-accent-fg disabled:opacity-50">
            {remaining < total ? 'Resume' : 'Start'}
          </button>
        )}
        <button onClick={() => reset()} className="rounded-[var(--radius-ponos)] border border-border px-5 py-2 text-sm text-muted hover:text-fg">
          Reset
        </button>
      </div>

      <div className="mt-8 flex flex-wrap items-center justify-center gap-3 text-sm">
        <label className="flex items-center gap-2 text-muted">
          Minutes
          <input
            type="number"
            min={1}
            max={180}
            value={durations[mode]}
            onChange={(e) => updateDuration(e.target.value)}
            disabled={running}
            className="w-16 rounded-[var(--radius-ponos)] border border-border bg-surface px-2 py-1 font-mono text-sm text-fg"
          />
        </label>
        {mode === 'focus' && (
          <select
            value={taskId}
            onChange={(e) => setTaskId(e.target.value)}
            disabled={running}
            className="max-w-[12rem] rounded-[var(--radius-ponos)] border border-border bg-surface px-2 py-1 text-sm"
          >
            <option value="">No linked task</option>
            {tasks.map((t) => (
              <option key={t.id} value={t.id}>
                {t.title}
              </option>
            ))}
          </select>
        )}
      </div>

      <p className="mt-6 text-xs text-muted">
        <span className="font-mono text-fg">{todayCount}</span> focus session{todayCount === 1 ? '' : 's'} completed today
      </p>
    </div>
  )
}
