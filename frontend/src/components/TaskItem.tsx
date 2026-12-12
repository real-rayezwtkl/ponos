import { useState } from 'react'
import { useTaskAttachments } from '../api/hooks'
import type { Task, TaskPriority } from '../api/types'

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  high: 'border-danger text-danger',
  medium: 'border-accent text-accent',
  low: 'border-border text-muted',
}

function formatDueDate(iso: string | null): string | null {
  if (!iso) return null
  const date = new Date(iso)
  const today = new Date()
  const isToday = date.toDateString() === today.toDateString()
  if (isToday) return 'Today'
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

interface TaskItemProps {
  task: Task
  currentUserId: number | undefined
  onToggleDone: (task: Task) => void
  onSetHidden: (id: number, hidden: boolean) => void
  onPriorityChange: (id: number, priority: TaskPriority) => void
  onRespond?: (id: number, decision: 'accept' | 'decline') => void
}

export function TaskItem({
  task,
  currentUserId,
  onToggleDone,
  onSetHidden,
  onPriorityChange,
  onRespond,
}: TaskItemProps) {
  const isDone = task.status === 'done'
  const isFromSomeoneElse = task.owner.id !== currentUserId
  const dueLabel = formatDueDate(task.due_date)
  const awaitingMyResponse = task.assignment_status === 'pending' && task.assignee?.id === currentUserId
  const awaitingTheirResponse = task.assignment_status === 'pending' && task.assignee?.id !== currentUserId
  const [showAttachments, setShowAttachments] = useState(false)

  return (
    <li className="border-b border-border px-1 last:border-b-0">
      <div className="group flex items-center gap-3 py-3">
        <button
          onClick={() => onToggleDone(task)}
          disabled={awaitingMyResponse}
          aria-label={isDone ? 'Mark as not done' : 'Mark as done'}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border transition-colors disabled:opacity-30 ${
            isDone ? 'border-accent bg-accent text-accent-fg' : 'border-border hover:border-accent'
          }`}
        >
          {isDone && (
            <svg viewBox="0 0 16 16" className="h-3 w-3" fill="none" aria-hidden>
              <path d="M3 8.5L6.5 12L13 4.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </button>

        <div className="min-w-0 flex-1">
          <p className={`truncate text-sm ${isDone ? 'text-muted line-through' : 'text-fg'}`}>{task.title}</p>
          <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-muted">
            {isFromSomeoneElse && (
              <span>
                {task.suggested_by ? 'Suggested' : 'Assigned'} by {task.owner.first_name || task.owner.username}
              </span>
            )}
            {awaitingTheirResponse && <span className="text-accent">Awaiting their response</span>}
            {dueLabel && <span className="font-mono">{dueLabel}</span>}
          </div>
        </div>

        {awaitingMyResponse && onRespond ? (
          <div className="flex shrink-0 gap-1.5">
            <button
              onClick={() => onRespond(task.id, 'accept')}
              className="rounded-[var(--radius-ponos)] bg-accent px-2.5 py-1 text-xs font-medium text-accent-fg"
            >
              Accept
            </button>
            <button
              onClick={() => onRespond(task.id, 'decline')}
              className="rounded-[var(--radius-ponos)] border border-border px-2.5 py-1 text-xs text-muted hover:text-fg"
            >
              Decline
            </button>
          </div>
        ) : (
          <select
            value={task.priority}
            onChange={(e) => onPriorityChange(task.id, e.target.value as TaskPriority)}
            className={`shrink-0 rounded-full border bg-surface px-2 py-0.5 text-xs capitalize ${PRIORITY_STYLES[task.priority]}`}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        )}

        <button
          onClick={() => setShowAttachments((v) => !v)}
          className="shrink-0 text-xs text-muted opacity-0 transition-opacity hover:text-fg group-hover:opacity-100"
          title="Attachments"
        >
          📎
        </button>

        {isFromSomeoneElse && !awaitingMyResponse && (
          <button
            onClick={() => onSetHidden(task.id, !task.is_hidden)}
            className="shrink-0 text-xs text-muted opacity-0 transition-opacity hover:text-fg group-hover:opacity-100"
            title={task.is_hidden ? 'Unhide this task' : 'Hide this task from your list'}
          >
            {task.is_hidden ? 'Unhide' : 'Hide'}
          </button>
        )}
      </div>

      {showAttachments && <AttachmentPanel taskId={task.id} />}
    </li>
  )
}

function AttachmentPanel({ taskId }: { taskId: number }) {
  const { attachments, uploadError, upload, remove } = useTaskAttachments(taskId)

  return (
    <div className="mb-3 ml-8 rounded-[var(--radius-ponos)] border border-border bg-surface p-3">
      <ul className="space-y-1.5">
        {attachments.map((a) => (
          <li key={a.id} className="flex items-center justify-between text-xs">
            <a href={a.file} target="_blank" rel="noreferrer" className="truncate text-accent hover:underline">
              {a.original_name}
            </a>
            <div className="flex shrink-0 items-center gap-2 text-muted">
              <span className="font-mono">{formatSize(a.size_bytes)}</span>
              <button onClick={() => remove(a.id)} className="hover:text-fg">
                Remove
              </button>
            </div>
          </li>
        ))}
        {attachments.length === 0 && <li className="text-xs text-muted">No files attached.</li>}
      </ul>

      <label className="mt-2 inline-block cursor-pointer text-xs text-accent hover:underline">
        Attach a file (max 5 MB)
        <input
          type="file"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) upload(file)
            e.target.value = ''
          }}
        />
      </label>
      {uploadError && <p className="mt-1 text-xs text-danger">{uploadError}</p>}
    </div>
  )
}
