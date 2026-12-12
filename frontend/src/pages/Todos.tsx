import { useMemo, useState } from 'react'
import { useBuddies, useCurrentUser, useGroups, useTasks } from '../api/hooks'
import type { TaskScope } from '../api/hooks'
import { NewTaskForm } from '../components/NewTaskForm'
import { TaskItem } from '../components/TaskItem'

export default function Todos() {
  const { user, loading: userLoading } = useCurrentUser()
  const { groups } = useGroups()
  const { buddies } = useBuddies()
  const [scope, setScope] = useState<TaskScope>('self')
  const { tasks, loading, error, createTask, updateTask, setHidden, toggleDone, respondToAssignment } =
    useTasks(scope)

  const activeGroup = useMemo(
    () => (scope === 'self' ? null : groups.find((g) => g.id === scope) ?? null),
    [scope, groups],
  )

  const buddyOptions = useMemo(
    () =>
      buddies.map((b) => {
        const other = b.from_user.id === user?.id ? b.to_user : b.from_user
        return { id: other.id, label: other.first_name || other.username }
      }),
    [buddies, user],
  )

  const groupOptions = useMemo(
    () => activeGroup?.members.map((m) => ({ id: m.user.id, label: m.user.first_name || m.user.username })),
    [activeGroup],
  )

  const awaitingResponse = tasks.filter((t) => t.assignment_status === 'pending' && t.assignee?.id === user?.id)
  const active = tasks.filter((t) => t.status !== 'done' && !awaitingResponse.includes(t))
  const completed = tasks.filter((t) => t.status === 'done')

  if (!userLoading && error === 'not_authenticated') {
    return (
      <div>
        <h2 className="text-2xl font-semibold">To-do</h2>
        <div className="mt-6 rounded-[var(--radius-ponos)] border border-dashed border-border p-8 text-center text-sm text-muted">
          You're not signed in yet.{' '}
          <a href="/accounts/login/" className="text-accent underline">
            Sign in
          </a>{' '}
          to see your tasks.
        </div>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-2xl font-semibold">To-do</h2>
      <p className="mt-1 text-sm text-muted">
        Personal tasks, plus anything assigned or suggested to you from your groups or buddies.
      </p>

      <div className="mt-5 flex flex-wrap gap-1 border-b border-border pb-3">
        <ScopeTab label="My Tasks" active={scope === 'self'} onClick={() => setScope('self')} />
        {groups.map((g) => (
          <ScopeTab key={g.id} label={g.name} active={scope === g.id} onClick={() => setScope(g.id)} />
        ))}
      </div>

      <div className="mt-4">
        <NewTaskForm
          assignees={scope === 'self' ? buddyOptions : groupOptions}
          assigneePlaceholder={scope === 'self' ? 'Assign to buddy…' : 'Assign to…'}
          onSubmit={(input) => createTask(input)}
        />
      </div>

      {loading ? (
        <p className="mt-6 text-sm text-muted">Loading…</p>
      ) : tasks.length === 0 ? (
        <div className="mt-6 rounded-[var(--radius-ponos)] border border-dashed border-border p-8 text-center text-sm text-muted">
          Nothing here yet. Add your first task above.
        </div>
      ) : (
        <div className="mt-4">
          {awaitingResponse.length > 0 && (
            <div className="mb-4">
              <h3 className="mb-1 text-xs font-medium text-muted">Awaiting your response</h3>
              <ul className="rounded-[var(--radius-ponos)] border border-accent/40 bg-surface px-2">
                {awaitingResponse.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    currentUserId={user?.id}
                    onToggleDone={toggleDone}
                    onSetHidden={setHidden}
                    onPriorityChange={(id, priority) => updateTask(id, { priority })}
                    onRespond={respondToAssignment}
                  />
                ))}
              </ul>
            </div>
          )}

          <ul>
            {active.map((task) => (
              <TaskItem
                key={task.id}
                task={task}
                currentUserId={user?.id}
                onToggleDone={toggleDone}
                onSetHidden={setHidden}
                onPriorityChange={(id, priority) => updateTask(id, { priority })}
                onRespond={respondToAssignment}
              />
            ))}
          </ul>

          {completed.length > 0 && (
            <details className="mt-4">
              <summary className="cursor-pointer text-xs text-muted">
                {completed.length} completed
              </summary>
              <ul className="mt-2">
                {completed.map((task) => (
                  <TaskItem
                    key={task.id}
                    task={task}
                    currentUserId={user?.id}
                    onToggleDone={toggleDone}
                    onSetHidden={setHidden}
                    onPriorityChange={(id, priority) => updateTask(id, { priority })}
                  />
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </div>
  )
}

function ScopeTab({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-[var(--radius-ponos)] px-3 py-1.5 text-sm transition-colors ${
        active ? 'bg-accent text-accent-fg' : 'text-muted hover:bg-surface hover:text-fg'
      }`}
    >
      {label}
    </button>
  )
}
