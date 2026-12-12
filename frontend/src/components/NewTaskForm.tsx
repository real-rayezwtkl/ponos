import { useState } from 'react'
import type { TaskPriority } from '../api/types'

interface AssignableUser {
  id: number
  label: string
}

interface NewTaskFormProps {
  assignees?: AssignableUser[] // present when adding within a group or to a buddy
  assigneePlaceholder?: string
  onSubmit: (input: {
    title: string
    priority: TaskPriority
    due_date: string | null
    assignee_id: number | null
  }) => Promise<void>
}

export function NewTaskForm({ assignees, assigneePlaceholder = 'Assign to…', onSubmit }: NewTaskFormProps) {
  const [title, setTitle] = useState('')
  const [priority, setPriority] = useState<TaskPriority>('medium')
  const [dueDate, setDueDate] = useState('')
  const [assigneeId, setAssigneeId] = useState<string>('')
  const [submitting, setSubmitting] = useState(false)

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault()
    if (!title.trim()) return
    setSubmitting(true)
    try {
      await onSubmit({
        title: title.trim(),
        priority,
        due_date: dueDate ? new Date(dueDate).toISOString() : null,
        assignee_id: assigneeId ? Number(assigneeId) : null,
      })
      setTitle('')
      setDueDate('')
      setAssigneeId('')
      setPriority('medium')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-wrap items-center gap-2 rounded-[var(--radius-ponos)] border border-border bg-surface p-3">
      <input
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        placeholder={assignees ? 'Suggest or assign a task…' : 'Add a task…'}
        className="min-w-[10rem] flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
      />

      <input
        type="date"
        value={dueDate}
        onChange={(e) => setDueDate(e.target.value)}
        className="rounded-[var(--radius-ponos)] border border-border bg-transparent px-2 py-1 text-xs text-muted"
      />

      <select
        value={priority}
        onChange={(e) => setPriority(e.target.value as TaskPriority)}
        className="rounded-[var(--radius-ponos)] border border-border bg-transparent px-2 py-1 text-xs capitalize"
      >
        <option value="low">Low</option>
        <option value="medium">Medium</option>
        <option value="high">High</option>
      </select>

      {assignees && (
        <select
          value={assigneeId}
          onChange={(e) => setAssigneeId(e.target.value)}
          className="rounded-[var(--radius-ponos)] border border-border bg-transparent px-2 py-1 text-xs"
        >
          <option value="">{assigneePlaceholder}</option>
          {assignees.map((a) => (
            <option key={a.id} value={a.id}>
              {a.label}
            </option>
          ))}
        </select>
      )}

      <button
        type="submit"
        disabled={submitting || !title.trim()}
        className="rounded-[var(--radius-ponos)] bg-accent px-3 py-1 text-xs font-medium text-accent-fg disabled:opacity-50"
      >
        Add
      </button>
    </form>
  )
}
