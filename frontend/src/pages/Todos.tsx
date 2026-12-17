import { useEffect, useMemo, useState } from 'react'
import { useBuddies, useCurrentUser, useGroups, useTags, useTasks } from '../api/hooks'
import type { TaskScope } from '../api/hooks'
import type { Task } from '../api/types'
import { NewTaskForm } from '../components/NewTaskForm'
import { TaskItem } from '../components/TaskItem'
import { canDeleteTask } from '../utils/permissions'

export default function Todos() {
  const { user, loading: userLoading } = useCurrentUser()
  const { groups, loading: groupsLoading } = useGroups()
  const { buddies } = useBuddies()
  const { tags, refetch: refetchTags } = useTags()
  const [scope, setScope] = useState<TaskScope>('self')
  const [showHidden, setShowHidden] = useState(false)
  const { tasks, loading, error, createTask, updateTask, deleteTask, setHidden, toggleDone, respondToAssignment } = useTasks(scope, showHidden)

  // If the group you were viewing was deleted (or you left it), fall back to your own tasks.
  useEffect(() => {
    if (!groupsLoading && scope !== 'self' && !groups.some((g) => g.id === scope)) setScope('self')
  }, [groups, groupsLoading, scope])

  const activeGroup = useMemo(() => (scope === 'self' ? null : groups.find((g) => g.id === scope) ?? null), [scope, groups])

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

  const renderTask = (task: Task) => (
    <TaskItem
      key={task.id}
      task={task}
      currentUserId={user?.id}
      tagSuggestions={tags}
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
  )

  if (!userLoading && error === 'not_authenticated') {
    return (
      <div>
        <h2 className="text-3xl font-semibold">To-do</h2>
        <div className="mt-6 rounded-[var(--radius-ponos)] border border-dashed border-border p-8 text-center text-sm text-muted">
          You're not signed in. Reload the page to sign in again.
        </div>
      </div>
    )
  }

  return (
    <div>
      <h2 className="text-3xl font-semibold">To-do</h2>
      <p className="mt-1 text-sm text-muted">Personal tasks, plus anything assigned or suggested to you from your groups or buddies.</p>

      <div className="mt-5 flex flex-wrap items-center gap-1 border-b border-border pb-3">
        <button data-active={scope === 'self'} className="tab" onClick={() => setScope('self')}>
          My Tasks
        </button>
        {groups.map((g) => (
          <button key={g.id} data-active={scope === g.id} className="tab" onClick={() => setScope(g.id)}>
            {g.name}
          </button>
        ))}
        <label className="ml-auto flex items-center gap-2 text-xs text-muted">
          <input type="checkbox" checked={showHidden} onChange={(e) => setShowHidden(e.target.checked)} />
          Show hidden
        </label>
      </div>

      <div className="mt-4">
        <NewTaskForm
          assignees={scope === 'self' ? buddyOptions : groupOptions}
          assigneePlaceholder={scope === 'self' ? 'Assign to buddy…' : 'Assign to…'}
          tagSuggestions={tags}
          onSubmit={async (input) => {
            await createTask(input)
            refetchTags()
          }}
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
              <ul className="rounded-[var(--radius-ponos)] border border-accent/40 bg-surface px-2">{awaitingResponse.map(renderTask)}</ul>
            </div>
          )}

          <ul className="card px-4 empty:hidden">{active.map(renderTask)}</ul>

          {completed.length > 0 && (
            <details className="mt-4">
              <summary className="cursor-pointer text-xs text-muted">{completed.length} completed</summary>
              <ul className="card mt-2 px-4">{completed.map(renderTask)}</ul>
            </details>
          )}
        </div>
      )}
    </div>
  )
}
