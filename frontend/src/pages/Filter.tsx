import { useEffect, useState } from 'react'
import { Search } from 'lucide-react'
import { useCurrentUser, useGroups, useTags, useTaskList } from '../api/hooks'
import type { Task } from '../api/types'
import { TagChip, ToggleChip } from '../components/Chips'
import { TaskItem } from '../components/TaskItem'
import { canDeleteTask } from '../utils/permissions'

const DEADLINES = [
  { id: 'overdue', label: 'Overdue' },
  { id: 'today', label: 'Today' },
  { id: 'week', label: 'Next 7 days' },
  { id: 'later', label: 'Later' },
  { id: 'none', label: 'No deadline' },
]
const PRIORITIES = [
  { id: 'high', label: 'High' },
  { id: 'medium', label: 'Medium' },
  { id: 'low', label: 'Low' },
]
const STATUSES = [
  { id: 'open', label: 'Open' },
  { id: 'done', label: 'Done' },
  { id: 'all', label: 'All' },
] as const

interface Filters {
  due: string[]
  prio: string[]
  tagIds: number[]
  match: 'any' | 'all'
  status: 'open' | 'done' | 'all'
  ordering: 'due' | 'priority' | 'created'
  showHidden: boolean
}

const DEFAULTS: Filters = { due: [], prio: [], tagIds: [], match: 'any', status: 'open', ordering: 'due', showHidden: false }
const STORAGE_KEY = 'ponos:filters'

function loadFilters(): Filters {
  try {
    return { ...DEFAULTS, ...JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '{}') }
  } catch {
    return DEFAULTS
  }
}

const toggle = <T,>(list: T[], item: T): T[] => (list.includes(item) ? list.filter((x) => x !== item) : [...list, item])

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="eyebrow mb-2">{label}</p>
      <div className="flex flex-wrap items-center gap-1.5">{children}</div>
    </div>
  )
}

export default function Filter() {
  const { user } = useCurrentUser()
  const { groups } = useGroups()
  const { tags, refetch: refetchTags } = useTags()
  const [f, setF] = useState<Filters>(loadFilters)
  const [query, setQuery] = useState('')
  const [debouncedQuery, setDebouncedQuery] = useState('')

  useEffect(() => sessionStorage.setItem(STORAGE_KEY, JSON.stringify(f)), [f])
  useEffect(() => {
    const id = setTimeout(() => setDebouncedQuery(query.trim()), 300)
    return () => clearTimeout(id)
  }, [query])

  const { tasks, loading, error, updateTask, deleteTask, setHidden, toggleDone, respondToAssignment } = useTaskList({
    status: f.status === 'all' ? undefined : f.status,
    due: f.due.join(',') || undefined,
    priority: f.prio.join(',') || undefined,
    tag: f.tagIds.join(',') || undefined,
    tag_match: f.tagIds.length > 1 ? f.match : undefined,
    ordering: f.ordering,
    q: debouncedQuery || undefined,
    include_hidden: f.showHidden ? 'true' : undefined,
  })

  const set = <K extends keyof Filters>(key: K, value: Filters[K]) => setF((prev) => ({ ...prev, [key]: value }))
  const hasFilters = f.due.length > 0 || f.prio.length > 0 || f.tagIds.length > 0 || f.status !== 'open' || f.showHidden || query !== ''
  const clear = () => {
    setF(DEFAULTS)
    setQuery('')
  }
  const groupName = (t: Task) => (t.group ? groups.find((g) => g.id === t.group)?.name : undefined)

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="text-3xl font-semibold">Filter</h2>
      <p className="mt-1 text-sm text-muted">Every task across your lists and groups — narrow it by deadline, priority and tags.</p>

      <section className="card mt-6 space-y-5 p-4" aria-label="Filters">
        <div className="relative">
          <Search size={16} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted" aria-hidden />
          <input className="field !pl-9" placeholder="Search task titles…" aria-label="Search tasks" value={query} onChange={(e) => setQuery(e.target.value)} />
        </div>

        <Row label="Deadline">
          {DEADLINES.map((d) => (
            <ToggleChip key={d.id} active={f.due.includes(d.id)} onClick={() => set('due', toggle(f.due, d.id))}>
              {d.label}
            </ToggleChip>
          ))}
        </Row>

        <Row label="Priority">
          {PRIORITIES.map((p) => (
            <ToggleChip key={p.id} active={f.prio.includes(p.id)} onClick={() => set('prio', toggle(f.prio, p.id))}>
              {p.label}
            </ToggleChip>
          ))}
        </Row>

        <Row label="Tags">
          {tags.length === 0 ? (
            <span className="text-xs text-muted">No tags yet — add some to a task on the To-do page.</span>
          ) : (
            tags.map((t) => <TagChip key={t.id} tag={t} active={f.tagIds.includes(t.id)} onClick={() => set('tagIds', toggle(f.tagIds, t.id))} />)
          )}
          {f.tagIds.length > 1 && (
            <span className="ml-1 inline-flex items-center gap-1 text-xs text-muted">
              Match
              <button className="tab !px-2 !py-0.5 !text-xs" data-active={f.match === 'any'} onClick={() => set('match', 'any')}>
                any
              </button>
              <button className="tab !px-2 !py-0.5 !text-xs" data-active={f.match === 'all'} onClick={() => set('match', 'all')}>
                all
              </button>
            </span>
          )}
        </Row>

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-border pt-4">
          <div className="card inline-flex p-1" role="group" aria-label="Status">
            {STATUSES.map((s) => (
              <button key={s.id} className="tab !py-1 !text-xs" data-active={f.status === s.id} onClick={() => set('status', s.id)}>
                {s.label}
              </button>
            ))}
          </div>
          <label className="flex items-center gap-2 text-xs text-muted">
            Sort by
            <select className="field w-auto !px-2 !py-1 text-xs" value={f.ordering} onChange={(e) => set('ordering', e.target.value as Filters['ordering'])}>
              <option value="due">Deadline (soonest)</option>
              <option value="priority">Priority (highest)</option>
              <option value="created">Newest</option>
            </select>
          </label>
          <label className="flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={f.showHidden} onChange={(e) => set('showHidden', e.target.checked)} />
            Show hidden
          </label>
          {hasFilters && (
            <button className="btn btn-quiet btn-sm ml-auto" onClick={clear}>
              Clear filters
            </button>
          )}
        </div>
      </section>

      <div className="mt-6 flex items-baseline justify-between">
        <h3 className="eyebrow">{loading ? 'Loading…' : `${tasks.length} task${tasks.length === 1 ? '' : 's'}`}</h3>
      </div>

      {error === 'unknown' ? (
        <p className="mt-3 text-sm text-danger">Couldn't load tasks. Try again in a moment.</p>
      ) : !loading && tasks.length === 0 ? (
        <div className="mt-3 rounded-[var(--radius-ponos)] border border-dashed border-border p-8 text-center text-sm text-muted">
          {hasFilters ? 'No tasks match these filters.' : 'No open tasks — nice.'}
          {hasFilters && (
            <div className="mt-3">
              <button className="btn btn-ghost btn-sm" onClick={clear}>
                Clear filters
              </button>
            </div>
          )}
        </div>
      ) : (
        <ul className="card mt-3 px-4">
          {tasks.map((task) => (
            <TaskItem
              key={task.id}
              task={task}
              currentUserId={user?.id}
              tagSuggestions={tags}
              groupName={groupName(task)}
              canDelete={canDeleteTask(task, user?.id, groups)}
              onToggleDone={toggleDone}
              onSetHidden={setHidden}
              onPriorityChange={(id, priority) => updateTask(id, { priority })}
              onRespond={respondToAssignment}
              onDelete={(t) => deleteTask(t.id)}
              onTagsChange={async (id, names) => {
                await updateTask(id, { tag_names: names })
                refetchTags()
              }}
            />
          ))}
        </ul>
      )}
    </div>
  )
}
