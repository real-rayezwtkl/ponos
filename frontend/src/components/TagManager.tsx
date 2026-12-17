import { useEffect, useRef, useState } from 'react'
import { Trash2 } from 'lucide-react'
import { useTags } from '../api/hooks'
import type { Tag } from '../api/types'
import { ConfirmDialog } from './ConfirmDialog'

function TagRow({ tag, onRename, onRecolor, onDelete }: { tag: Tag; onRename: (name: string) => Promise<string | null>; onRecolor: (hex: string) => void; onDelete: () => void }) {
  const [name, setName] = useState(tag.name)
  const [error, setError] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
  useEffect(() => setName(tag.name), [tag.name])
  useEffect(() => () => clearTimeout(timer.current), [])

  async function commit() {
    const trimmed = name.trim()
    if (!trimmed || trimmed === tag.name) return setName(tag.name)
    const problem = await onRename(trimmed)
    setError(problem)
    if (problem) setName(tag.name)
  }

  return (
    <li className="px-4 py-2.5">
      <div className="flex items-center gap-3">
        <input
          type="color"
          value={tag.color}
          aria-label={`Colour for ${tag.name}`}
          onChange={(e) => {
            const hex = e.target.value
            clearTimeout(timer.current)
            timer.current = setTimeout(() => onRecolor(hex), 400)
          }}
          className="h-7 w-7 shrink-0 cursor-pointer rounded-full border border-border bg-transparent p-0"
        />
        <input
          className="field !py-1"
          value={name}
          maxLength={30}
          aria-label={`Rename ${tag.name}`}
          onChange={(e) => setName(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => e.key === 'Enter' && (e.target as HTMLInputElement).blur()}
        />
        <span className="w-16 shrink-0 text-right font-mono text-xs text-muted">{tag.task_count ?? 0} task{tag.task_count === 1 ? '' : 's'}</span>
        <button onClick={onDelete} aria-label={`Delete tag ${tag.name}`} className="rounded p-1.5 text-muted hover:text-danger">
          <Trash2 size={15} strokeWidth={1.75} />
        </button>
      </div>
      {error && <p className="mt-1 pl-10 text-xs text-danger">{error}</p>}
    </li>
  )
}

/** Rename, recolour and delete your tags. Deleting a tag removes it from every task. */
export function TagManager() {
  const { tags, updateTag, deleteTag } = useTags()
  const [toDelete, setToDelete] = useState<Tag | null>(null)
  const [busy, setBusy] = useState(false)

  async function rename(tag: Tag, name: string): Promise<string | null> {
    try {
      await updateTag(tag.id, { name })
      return null
    } catch (err) {
      const data = (err as { response?: { data?: { name?: string[] } } })?.response?.data
      return data?.name?.[0] ?? "Couldn't rename that tag."
    }
  }

  return (
    <>
      {tags.length === 0 ? (
        <p className="mt-3 text-sm text-muted">No tags yet. Add tags to a task on the To-do page and they'll show up here.</p>
      ) : (
        <ul className="card mt-3 divide-y divide-border">
          {tags.map((t) => (
            <TagRow key={t.id} tag={t} onRename={(n) => rename(t, n)} onRecolor={(hex) => updateTag(t.id, { color: hex })} onDelete={() => setToDelete(t)} />
          ))}
        </ul>
      )}
      <ConfirmDialog
        open={!!toDelete}
        title={`Delete the “${toDelete?.name}” tag?`}
        busy={busy}
        onCancel={() => setToDelete(null)}
        onConfirm={async () => {
          if (!toDelete) return
          setBusy(true)
          try {
            await deleteTag(toDelete.id)
          } finally {
            setBusy(false)
            setToDelete(null)
          }
        }}
      >
        <p>It will be removed from {toDelete?.task_count ?? 0} task{toDelete?.task_count === 1 ? '' : 's'}. The tasks themselves are not deleted.</p>
      </ConfirmDialog>
    </>
  )
}
