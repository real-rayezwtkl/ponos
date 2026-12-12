import { useState } from 'react'
import { useAvailability, useScheduleSuggestions } from '../api/hooks'

const WEEKDAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday']

export default function Timeline() {
  const { windows, addWindow, removeWindow } = useAvailability()
  const { suggestions, unscheduled, loading, applied, preview, apply } = useScheduleSuggestions()
  const [weekday, setWeekday] = useState(0)
  const [start, setStart] = useState('09:00')
  const [end, setEnd] = useState('17:00')

  async function handleAddWindow(e: React.FormEvent) {
    e.preventDefault()
    if (start >= end) return
    await addWindow({ weekday, start_time: `${start}:00`, end_time: `${end}:00` })
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h2 className="text-2xl font-semibold">Timeline</h2>
      <p className="mt-1 text-sm text-muted">
        Tell Ponos when you're generally free, and it'll suggest when to fit your pending tasks.
      </p>

      <section className="mt-6">
        <h3 className="text-sm font-medium text-muted">Weekly availability</h3>
        <form onSubmit={handleAddWindow} className="mt-2 flex flex-wrap items-center gap-2">
          <select
            value={weekday}
            onChange={(e) => setWeekday(Number(e.target.value))}
            className="rounded-[var(--radius-ponos)] border border-border bg-surface px-2 py-1.5 text-sm"
          >
            {WEEKDAYS.map((d, i) => (
              <option key={d} value={i}>
                {d}
              </option>
            ))}
          </select>
          <input
            type="time"
            value={start}
            onChange={(e) => setStart(e.target.value)}
            className="rounded-[var(--radius-ponos)] border border-border bg-surface px-2 py-1.5 text-sm"
          />
          <span className="text-sm text-muted">to</span>
          <input
            type="time"
            value={end}
            onChange={(e) => setEnd(e.target.value)}
            className="rounded-[var(--radius-ponos)] border border-border bg-surface px-2 py-1.5 text-sm"
          />
          <button
            type="submit"
            className="rounded-[var(--radius-ponos)] bg-accent px-3 py-1.5 text-sm font-medium text-accent-fg"
          >
            Add
          </button>
        </form>

        <ul className="mt-3 divide-y divide-border rounded-[var(--radius-ponos)] border border-border bg-surface">
          {windows.length === 0 ? (
            <li className="px-4 py-4 text-center text-sm text-muted">
              No availability set yet — add a block above so the planner has something to work with.
            </li>
          ) : (
            windows.map((w) => (
              <li key={w.id} className="flex items-center justify-between px-4 py-2.5 text-sm">
                <span>
                  {WEEKDAYS[w.weekday]} · {w.start_time.slice(0, 5)}–{w.end_time.slice(0, 5)}
                </span>
                <button onClick={() => removeWindow(w.id)} className="text-xs text-muted underline hover:text-fg">
                  Remove
                </button>
              </li>
            ))
          )}
        </ul>
      </section>

      <section className="mt-8">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-muted">Suggested schedule</h3>
          <div className="flex gap-2">
            <button
              onClick={() => preview()}
              disabled={loading}
              className="rounded-[var(--radius-ponos)] border border-border px-3 py-1.5 text-xs text-fg hover:bg-bg disabled:opacity-50"
            >
              Preview
            </button>
            {suggestions.length > 0 && !applied && (
              <button
                onClick={() => apply()}
                disabled={loading}
                className="rounded-[var(--radius-ponos)] bg-accent px-3 py-1.5 text-xs font-medium text-accent-fg disabled:opacity-50"
              >
                Add to calendar
              </button>
            )}
          </div>
        </div>

        {applied && <p className="mt-2 text-xs text-accent">Added to your calendar.</p>}

        {suggestions.length > 0 && (
          <ul className="mt-3 divide-y divide-border rounded-[var(--radius-ponos)] border border-border bg-surface">
            {suggestions.map((s, i) => (
              <li key={i} className="px-4 py-2.5 text-sm">
                <span className="font-medium">{s.title}</span>
                <span className="ml-2 font-mono text-xs text-muted">
                  {new Date(s.start_time).toLocaleString(undefined, {
                    weekday: 'short',
                    month: 'short',
                    day: 'numeric',
                    hour: 'numeric',
                    minute: '2-digit',
                  })}
                </span>
              </li>
            ))}
          </ul>
        )}

        {unscheduled.length > 0 && (
          <div className="mt-3 rounded-[var(--radius-ponos)] border border-dashed border-border p-3 text-xs text-muted">
            Couldn't fit: {unscheduled.map((t) => t.title).join(', ')} — try adding more availability.
          </div>
        )}
      </section>
    </div>
  )
}
