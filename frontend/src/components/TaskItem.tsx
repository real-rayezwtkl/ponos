import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import { Paperclip, Tag as TagIcon, Trash2 } from 'lucide-react'
import { useTaskAttachments } from '../api/hooks'
import type { Tag, Task, TaskPriority } from '../api/types'
import { TagChip } from './Chips'
import { ConfirmDialog } from './ConfirmDialog'
import { TagInput } from './TagInput'

const PRIORITY_STYLES: Record<TaskPriority, string> = {
  high: 'border-danger text-danger',
  medium: 'border-accent text-accent-ink',
  low: 'border-border text-muted',
}

/** Friendly due label + whether it's overdue (a day or more late). */
function dueInfo(iso: string | null, done: boolean): { label: string; tone: 'overdue' | 'today' | 'normal' } | null {
  if (!iso) return null
  const due = new Date(iso)
  const startOfToday = new Date()
  startOfToday.setHours(0, 0, 0, 0)
  const dayDiff = Math.round((new Date(due.getFullYear(), due.getMonth(), due.getDate()).getTime() - startOfToday.getTime()) / 86400000)
  if (dayDiff === 0) return { label: 'Today', tone: done ? 'normal' : 'today' }
  if (dayDiff === 1) return { label: 'Tomorrow', tone: 'normal' }
  if (dayDiff < 0) return { label: due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), tone: done ? 'normal' : 'overdue' }
  return { label: due.toLocaleDateString(undefined, { month: 'short', day: 'numeric' }), tone: 'normal' }
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function IconButton({ label, onClick, danger, active, children }: { label: string; onClick: () => void; danger?: boolean; active?: boolean; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      aria-pressed={active}
      className={`flex h-8 w-8 items-center justify-center rounded-[var(--radius-ponos)] transition-colors hover:bg-raised ${
        danger ? 'text-muted hover:text-danger' : active ? 'text-accent-ink' : 'text-muted hover:text-fg'
      }`}
    >
      {children}
    </button>
  )
}

interface TaskItemProps {
  task: Task
  currentUserId: number | undefined
  tagSuggestions?: Tag[]
  groupName?: string
  canDelete?: boolean
  onToggleDone: (task: Task) => void
  onSetHidden: (id: number, hidden: boolean) => void
  onPriorityChange: (id: number, priority: TaskPriority) => void
  onRespond?: (id: number, decision: 'accept' | 'decline') => void
  onDelete?: (task: Task) => Promise<void> | void
  onTagsChange?: (id: number, names: string[]) => Promise<void> | void
}

export function TaskItem({
  task,
  currentUserId,
  tagSuggestions = [],
  groupName,
  canDelete,
  onToggleDone,
  onSetHidden,
  onPriorityChange,
  onRespond,
  onDelete,
  onTagsChange,
}: TaskItemProps) {
  const isDone = task.status === 'done'
  const isFromSomeoneElse = task.owner.id !== currentUserId
  const due = dueInfo(task.due_date, isDone)
  const awaitingMyResponse = task.assignment_status === 'pending' && task.assignee?.id === currentUserId
  const awaitingTheirResponse = task.assignment_status === 'pending' && task.assignee?.id !== currentUserId
  const tags = task.tags ?? []
  const mayDelete = !!onDelete && (canDelete ?? !isFromSomeoneElse)

  const [panel, setPanel] = useState<'tags' | 'files' | null>(null)
  const [confirmDelete, setConfirmDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [tagNames, setTagNames] = useState(tags.map((t) => t.name))
  useEffect(() => setTagNames((task.tags ?? []).map((t) => t.name)), [task.tags])

  async function handleDelete() {
    setDeleting(true)
    try {
      await onDelete?.(task)
    } finally {
      setDeleting(false)
      setConfirmDelete(false)
    }
  }

  return (
    <li className="border-b border-border px-1 last:border-b-0">
      <div className="group flex items-center gap-3 py-3">
        <button
          onClick={() => onToggleDone(task)}
          disabled={awaitingMyResponse}
          aria-label={isDone ? 'Mark as not done' : 'Mark as done'}
          className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-[4px] border transition-colors disabled:opacity-30 ${
            isDone ? 'border-success bg-success text-success-fg' : 'border-border hover:border-accent'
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
            {awaitingTheirResponse && <span className="text-accent-ink">Awaiting their response</span>}
            {due && (
              <span className={`font-mono ${due.tone === 'overdue' ? 'text-danger' : due.tone === 'today' ? 'text-accent-ink' : ''}`}>
                {due.tone === 'overdue' ? `Overdue · ${due.label}` : due.label}
              </span>
            )}
            {groupName && <span>· {groupName}</span>}
          </div>
          {tags.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1">
              {tags.map((t) => (
                <TagChip key={t.id} tag={t} />
              ))}
            </div>
          )}
        </div>

        {awaitingMyResponse && onRespond ? (
          <div className="flex shrink-0 gap-1.5">
            <button onClick={() => onRespond(task.id, 'accept')} className="btn btn-primary btn-sm">
              Accept
            </button>
            <button onClick={() => onRespond(task.id, 'decline')} className="btn btn-ghost btn-sm">
              Decline
            </button>
          </div>
        ) : (
          <select
            value={task.priority}
            onChange={(e) => onPriorityChange(task.id, e.target.value as TaskPriority)}
            aria-label="Priority"
            className={`shrink-0 rounded-full border bg-surface px-2 py-0.5 text-xs capitalize ${PRIORITY_STYLES[task.priority]}`}
          >
            <option value="low">Low</option>
            <option value="medium">Medium</option>
            <option value="high">High</option>
          </select>
        )}

        {/* Always visible on touch screens; revealed on hover/focus on desktop */}
        <div className="flex shrink-0 items-center md:opacity-0 md:transition-opacity md:group-hover:opacity-100 focus-within:opacity-100">
          {onTagsChange && (
            <IconButton label="Edit tags" active={panel === 'tags'} onClick={() => setPanel(panel === 'tags' ? null : 'tags')}>
              <TagIcon size={15} strokeWidth={1.75} />
            </IconButton>
          )}
          <IconButton label="Attachments" active={panel === 'files'} onClick={() => setPanel(panel === 'files' ? null : 'files')}>
            <Paperclip size={15} strokeWidth={1.75} />
          </IconButton>
          {isFromSomeoneElse && !awaitingMyResponse && (
            <button
              onClick={() => onSetHidden(task.id, !task.is_hidden)}
              className="px-2 text-xs text-muted hover:text-fg"
              title={task.is_hidden ? 'Unhide this task' : 'Hide this task from your list'}
            >
              {task.is_hidden ? 'Unhide' : 'Hide'}
            </button>
          )}
          {mayDelete && (
            <IconButton label="Delete task" danger onClick={() => setConfirmDelete(true)}>
              <Trash2 size={15} strokeWidth={1.75} />
            </IconButton>
          )}
        </div>
      </div>

      {panel === 'tags' && onTagsChange && (
        <div className="mb-3 ml-8">
          <TagInput
            value={tagNames}
            suggestions={tagSuggestions}
            onChange={(names) => {
              setTagNames(names)
              onTagsChange(task.id, names)
            }}
            autoFocus
          />
        </div>
      )}
      {panel === 'files' && <AttachmentPanel taskId={task.id} />}

      <ConfirmDialog open={confirmDelete} title="Delete this task?" busy={deleting} onConfirm={handleDelete} onCancel={() => setConfirmDelete(false)}>
        <p>
          “{task.title}” will be permanently deleted
          {task.assignee || task.group ? ' for everyone it’s shared with' : ''}, along with its attachments and calendar entries. This can’t be undone.
        </p>
      </ConfirmDialog>
    </li>
  )
}

function AttachmentPanel({ taskId }: { taskId: number }) {
  const { attachments, uploadError, upload, remove } = useTaskAttachments(taskId)

  return (
    <div className="card mb-3 ml-8 p-3">
      <ul className="space-y-1.5">
        {attachments.map((a) => (
          <li key={a.id} className="flex items-center justify-between text-xs">
            <a href={a.file} target="_blank" rel="noreferrer" className="truncate text-accent-ink hover:underline">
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

      <label className="mt-2 inline-block cursor-pointer text-xs text-accent-ink hover:underline">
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
