import { useCallback, useEffect, useState } from 'react'
import { LogOut, Trash2, UserMinus } from 'lucide-react'
import { apiClient, asList } from '../api/client'
import { useAuth } from '../auth/AuthContext'
import { ConfirmDialog } from '../components/ConfirmDialog'
import { useGroups } from '../api/hooks'
import type { Paginated } from '../api/types'
import type { Group } from '../api/types'

interface NoteRow {
  id: number
  group: number | null
  title: string
  content: string
  is_shared: boolean
  author: { id: number; username: string; first_name: string }
  updated_at: string
}

function errorText(err: unknown, fallback: string): string {
  const data = (err as { response?: { data?: Record<string, unknown> } })?.response?.data
  if (data) {
    const first = Object.values(data)[0]
    return String(Array.isArray(first) ? first[0] : first)
  }
  return fallback
}

export default function Groups() {
  const { groups, refetch } = useGroups()
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [newName, setNewName] = useState('')
  const [createError, setCreateError] = useState<string | null>(null)

  const selected = groups.find((g) => g.id === selectedId) ?? groups[0] ?? null

  async function createGroup(e: React.FormEvent) {
    e.preventDefault()
    if (!newName.trim()) return
    setCreateError(null)
    try {
      const res = await apiClient.post<Group>('/api/groups/', { name: newName.trim() })
      setNewName('')
      await refetch()
      setSelectedId(res.data.id)
    } catch (err) {
      setCreateError(errorText(err, "Couldn't create the group."))
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h2 className="text-3xl font-semibold">Groups</h2>
      <p className="mt-1 text-sm text-muted">
        Assign or suggest tasks (from the To-do tab), and keep shared notes with each group.
      </p>

      <form onSubmit={createGroup} className="mt-6 flex gap-2">
        <input
          value={newName}
          onChange={(e) => setNewName(e.target.value)}
          placeholder="New group name"
          className="flex-1 field"
        />
        <button
          type="submit"
          disabled={!newName.trim()}
          className="btn btn-primary"
        >
          Create
        </button>
      </form>
      {createError && <p className="mt-2 text-xs text-danger">{createError}</p>}

      {groups.length === 0 ? (
        <div className="mt-6 rounded-[var(--radius-ponos)] border border-dashed border-border p-8 text-center text-sm text-muted">
          No groups yet. Create one above, then add members by username.
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-wrap gap-1 border-b border-border pb-3">
            {groups.map((g) => (
              <button
                key={g.id}
                onClick={() => setSelectedId(g.id)}
                data-active={selected?.id === g.id} className="tab"
              >
                {g.name}
              </button>
            ))}
          </div>
          {selected && <GroupDetail key={selected.id} group={selected} onChanged={refetch} />}
        </>
      )}
    </div>
  )
}

type Confirm = { kind: 'delete' } | { kind: 'leave' } | { kind: 'remove'; membershipId: number; name: string }

function GroupDetail({ group, onChanged }: { group: Group; onChanged: () => Promise<unknown> }) {
  const { user } = useAuth()
  const myRole = group.members.find((m) => m.user.id === user?.id)?.role
  const [confirm, setConfirm] = useState<Confirm | null>(null)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const canRemove = (role: string, memberUserId: number) =>
    memberUserId !== user?.id && ((myRole === 'owner' && role !== 'owner') || (myRole === 'admin' && role === 'member'))

  async function runConfirmed() {
    if (!confirm) return
    setBusy(true)
    setActionError(null)
    try {
      if (confirm.kind === 'delete') {
        await apiClient.delete(`/api/groups/${group.id}/`)
      } else if (confirm.kind === 'leave') {
        const mine = group.members.find((m) => m.user.id === user?.id)
        if (mine) await apiClient.delete(`/api/memberships/${mine.id}/`)
      } else {
        await apiClient.delete(`/api/memberships/${confirm.membershipId}/`)
      }
      setConfirm(null)
      await onChanged()
    } catch (err) {
      setConfirm(null)
      setActionError(errorText(err, "That didn't work."))
    } finally {
      setBusy(false)
    }
  }

  const [username, setUsername] = useState('')
  const [memberError, setMemberError] = useState<string | null>(null)
  const [notes, setNotes] = useState<NoteRow[]>([])
  const [title, setTitle] = useState('')
  const [content, setContent] = useState('')
  const [shared, setShared] = useState(true)

  const loadNotes = useCallback(() => {
    apiClient
      .get<Paginated<NoteRow>>('/api/notes/')
      .then((res) => setNotes(asList<NoteRow>(res.data).filter((n) => n.group === group.id)))
      .catch(() => {})
  }, [group.id])

  useEffect(loadNotes, [loadNotes])

  async function addMember(e: React.FormEvent) {
    e.preventDefault()
    if (!username.trim()) return
    setMemberError(null)
    try {
      await apiClient.post('/api/memberships/', { group: group.id, username: username.trim() })
      setUsername('')
      await onChanged()
    } catch (err) {
      setMemberError(errorText(err, "Couldn't add that member."))
    }
  }

  async function addNote(e: React.FormEvent) {
    e.preventDefault()
    if (!content.trim()) return
    await apiClient.post('/api/notes/', { group: group.id, title: title.trim(), content: content.trim(), is_shared: shared })
    setTitle('')
    setContent('')
    loadNotes()
  }

  async function removeNote(id: number) {
    await apiClient.delete(`/api/notes/${id}/`)
    loadNotes()
  }

  return (
    <div className="mt-5">
      <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-lg font-semibold">{group.name}</h3>
          {group.description && <p className="text-sm text-muted">{group.description}</p>}
        </div>
        {myRole === 'owner' ? (
          <button className="btn btn-ghost btn-sm hover:!border-danger hover:text-danger" onClick={() => setConfirm({ kind: 'delete' })}>
            <Trash2 size={14} /> Delete group
          </button>
        ) : (
          <button className="btn btn-ghost btn-sm" onClick={() => setConfirm({ kind: 'leave' })}>
            <LogOut size={14} /> Leave group
          </button>
        )}
      </div>
      {actionError && <p className="mb-3 text-xs text-danger">{actionError}</p>}
    <div className="grid gap-8 md:grid-cols-[1fr_1.4fr]">
      <section>
        <h3 className="text-sm font-medium text-muted">Members ({group.member_count})</h3>
        <ul className="card mt-2 divide-y divide-border">
          {group.members.map((m) => (
            <li key={m.id} className="flex items-center justify-between px-3 py-2 text-sm">
              <span>{m.user.first_name || m.user.username}</span>
              <span className="flex items-center gap-2">
                <span className="text-xs capitalize text-muted">{m.role}</span>
                {canRemove(m.role, m.user.id) && (
                  <button
                    onClick={() => setConfirm({ kind: 'remove', membershipId: m.id, name: m.user.first_name || m.user.username })}
                    aria-label={`Remove ${m.user.first_name || m.user.username} from the group`}
                    className="rounded p-1 text-muted hover:text-danger"
                  >
                    <UserMinus size={14} />
                  </button>
                )}
              </span>
            </li>
          ))}
        </ul>
        <form onSubmit={addMember} className="mt-3 flex gap-2">
          <input
            value={username}
            onChange={(e) => setUsername(e.target.value)}
            placeholder="Add by username"
            className="min-w-0 flex-1 field"
          />
          <button className="rounded-[var(--radius-ponos)] border border-border px-3 py-1.5 text-sm hover:border-accent">
            Add
          </button>
        </form>
        {memberError && <p className="mt-1 text-xs text-danger">{memberError}</p>}
      </section>

      <section>
        <h3 className="text-sm font-medium text-muted">Notes</h3>
        <form onSubmit={addNote} className="mt-2 space-y-2 card p-3">
          <input
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Title (optional)"
            className="w-full bg-transparent text-sm outline-none placeholder:text-muted"
          />
          <textarea
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write a note…"
            rows={3}
            className="w-full resize-none bg-transparent text-sm outline-none placeholder:text-muted"
          />
          <div className="flex items-center justify-between">
            <label className="flex items-center gap-2 text-xs text-muted">
              <input type="checkbox" checked={shared} onChange={(e) => setShared(e.target.checked)} />
              Share with the group
            </label>
            <button
              disabled={!content.trim()}
              className="btn btn-primary btn-sm"
            >
              Save note
            </button>
          </div>
        </form>

        <ul className="mt-3 space-y-2">
          {notes.map((n) => (
            <li key={n.id} className="card p-3 text-sm">
              <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{n.title || 'Untitled'}</p>
                {(n.author.id === user?.id || myRole === 'owner' || myRole === 'admin') && (
                  <button onClick={() => removeNote(n.id)} className="text-xs text-muted hover:text-fg">
                  Delete
                </button>
                )}
              </div>
              <p className="mt-1 whitespace-pre-wrap text-fg">{n.content}</p>
              <p className="mt-2 text-xs text-muted">
                {n.author.first_name || n.author.username} · {n.is_shared ? 'Shared' : 'Private'}
              </p>
            </li>
          ))}
          {notes.length === 0 && <li className="text-xs text-muted">No notes in this group yet.</li>}
        </ul>
      </section>
    </div>

      <ConfirmDialog
        open={!!confirm}
        title={confirm?.kind === 'delete' ? `Delete “${group.name}”?` : confirm?.kind === 'leave' ? `Leave “${group.name}”?` : 'Remove this member?'}
        confirmLabel={confirm?.kind === 'delete' ? 'Delete group' : confirm?.kind === 'leave' ? 'Leave' : 'Remove'}
        busy={busy}
        onConfirm={runConfirmed}
        onCancel={() => setConfirm(null)}
      >
        {confirm?.kind === 'delete' && (
          <p>
            This permanently deletes the group for all {group.member_count} member{group.member_count === 1 ? '' : 's'}, along with its shared notes, its
            calendar events and its {group.task_count} task{group.task_count === 1 ? '' : 's'}. This can’t be undone.
          </p>
        )}
        {confirm?.kind === 'leave' && <p>You’ll lose access to this group’s notes and tasks. An owner or admin can add you back.</p>}
        {confirm?.kind === 'remove' && <p>{confirm.name} will lose access to this group. Their tasks stay in the group.</p>}
      </ConfirmDialog>
    </div>
  )
}

