import { useCallback, useEffect, useMemo, useState } from 'react'
import { apiClient } from '../api/client'
import { useGroups } from '../api/hooks'
import type { Paginated } from '../api/types'

interface EventRow {
  id: number
  title: string
  start_time: string
  end_time: string | null
  group: number | null
  linked_task: number | null
}

export default function CalendarPage() {
  const { groups } = useGroups()
  const [scope, setScope] = useState<'self' | number>('self')
  const [events, setEvents] = useState<EventRow[]>([])
  const [title, setTitle] = useState('')
  const [start, setStart] = useState('')
  const [end, setEnd] = useState('')

  const load = useCallback(() => {
    const params = scope === 'self' ? { scope: 'self' } : { group: scope }
    apiClient
      .get<Paginated<EventRow>>('/api/calendar/events/', { params })
      .then((res) => setEvents(res.data.results))
      .catch(() => {})
  }, [scope])

  useEffect(load, [load])

  async function addEvent(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim() || !start) return
    await apiClient.post('/api/calendar/events/', {
      title: title.trim(),
      start_time: new Date(start).toISOString(),
      end_time: end ? new Date(end).toISOString() : null,
      group: scope === 'self' ? null : scope,
    })
    setTitle('')
    setStart('')
    setEnd('')
    load()
  }

  async function removeEvent(id: number) {
    await apiClient.delete(`/api/calendar/events/${id}/`)
    load()
  }

  const byDay = useMemo(() => {
    const map = new Map<string, EventRow[]>()
    for (const ev of events) {
      const key = new Date(ev.start_time).toDateString()
      map.set(key, [...(map.get(key) ?? []), ev])
    }
    return [...map.entries()].sort((a, b) => new Date(a[0]).getTime() - new Date(b[0]).getTime())
  }, [events])

  const timeFmt: Intl.DateTimeFormatOptions = { hour: 'numeric', minute: '2-digit' }

  return (
    <div className="mx-auto max-w-2xl">
      <h2 className="text-2xl font-semibold">Calendar</h2>
      <p className="mt-1 text-sm text-muted">Your own calendar, plus a separate one per group.</p>

      <div className="mt-5 flex flex-wrap gap-1 border-b border-border pb-3">
        {[{ id: 'self' as const, name: 'My calendar' }, ...groups.map((g) => ({ id: g.id, name: g.name }))].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setScope(tab.id)}
            className={`rounded-[var(--radius-ponos)] px-3 py-1.5 text-sm transition-colors ${
              scope === tab.id ? 'bg-accent text-accent-fg' : 'text-muted hover:bg-surface hover:text-fg'
            }`}
          >
            {tab.name}
          </button>
        ))}
      </div>

      <form onSubmit={addEvent} className="mt-4 flex flex-wrap items-center gap-2 rounded-[var(--radius-ponos)] border border-border bg-surface p-3">
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Add an event…"
          className="min-w-[10rem] flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
        />
        <input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} className="rounded-[var(--radius-ponos)] border border-border bg-transparent px-2 py-1 text-xs" />
        <input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} className="rounded-[var(--radius-ponos)] border border-border bg-transparent px-2 py-1 text-xs" />
        <button disabled={!title.trim() || !start} className="rounded-[var(--radius-ponos)] bg-accent px-3 py-1 text-xs font-medium text-accent-fg disabled:opacity-50">
          Add
        </button>
      </form>

      {byDay.length === 0 ? (
        <div className="mt-6 rounded-[var(--radius-ponos)] border border-dashed border-border p-8 text-center text-sm text-muted">
          Nothing scheduled. Add an event above, or let the Timeline planner fill your week.
        </div>
      ) : (
        <div className="mt-5 space-y-5">
          {byDay.map(([day, items]) => (
            <section key={day}>
              <h3 className="text-xs font-medium uppercase tracking-wide text-muted">
                {new Date(day).toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' })}
              </h3>
              <ul className="mt-1 divide-y divide-border rounded-[var(--radius-ponos)] border border-border bg-surface">
                {items.map((ev) => (
                  <li key={ev.id} className="group flex items-center justify-between px-3 py-2.5 text-sm">
                    <div>
                      <span>{ev.title}</span>
                      {ev.linked_task && <span className="ml-2 text-xs text-accent">task</span>}
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-mono text-xs text-muted">
                        {new Date(ev.start_time).toLocaleTimeString(undefined, timeFmt)}
                        {ev.end_time && `–${new Date(ev.end_time).toLocaleTimeString(undefined, timeFmt)}`}
                      </span>
                      <button onClick={() => removeEvent(ev.id)} className="text-xs text-muted opacity-0 hover:text-fg group-hover:opacity-100">
                        Delete
                      </button>
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  )
}
