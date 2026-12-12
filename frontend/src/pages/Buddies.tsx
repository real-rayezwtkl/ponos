import { useState } from 'react'
import { useBuddies, useCurrentUser } from '../api/hooks'

export default function Buddies() {
  const { user } = useCurrentUser()
  const { buddies, incoming, sent, loading, sendRequest, respond, cancelRequest } = useBuddies()
  const [username, setUsername] = useState('')
  const [sendError, setSendError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  async function handleSend(e: React.FormEvent) {
    e.preventDefault()
    if (!username.trim()) return
    setSubmitting(true)
    setSendError(null)
    try {
      await sendRequest(username.trim())
      setUsername('')
    } catch (err: unknown) {
      const message =
        (err as { response?: { data?: Record<string, string[]> } })?.response?.data?.to_username?.[0] ??
        "Couldn't send that request."
      setSendError(message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h2 className="text-2xl font-semibold">Buddies</h2>
      <p className="mt-1 text-sm text-muted">
        Connect one-to-one with someone to assign each other tasks and keep each other accountable.
      </p>

      <form onSubmit={handleSend} className="mt-6 flex gap-2">
        <input
          value={username}
          onChange={(e) => setUsername(e.target.value)}
          placeholder="Their username"
          className="flex-1 rounded-[var(--radius-ponos)] border border-border bg-surface px-3 py-1.5 text-sm outline-none placeholder:text-muted"
        />
        <button
          type="submit"
          disabled={submitting || !username.trim()}
          className="rounded-[var(--radius-ponos)] bg-accent px-4 py-1.5 text-sm font-medium text-accent-fg disabled:opacity-50"
        >
          Send request
        </button>
      </form>
      {sendError && <p className="mt-2 text-xs text-danger">{sendError}</p>}

      {incoming.length > 0 && (
        <section className="mt-8">
          <h3 className="text-sm font-medium text-muted">Incoming requests</h3>
          <ul className="mt-2 divide-y divide-border rounded-[var(--radius-ponos)] border border-border bg-surface">
            {incoming.map((r) => (
              <li key={r.id} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm">{r.from_user.first_name || r.from_user.username}</span>
                <div className="flex gap-1.5">
                  <button
                    onClick={() => respond(r.id, 'accept')}
                    className="rounded-[var(--radius-ponos)] bg-accent px-2.5 py-1 text-xs font-medium text-accent-fg"
                  >
                    Accept
                  </button>
                  <button
                    onClick={() => respond(r.id, 'decline')}
                    className="rounded-[var(--radius-ponos)] border border-border px-2.5 py-1 text-xs text-muted hover:text-fg"
                  >
                    Decline
                  </button>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {sent.length > 0 && (
        <section className="mt-8">
          <h3 className="text-sm font-medium text-muted">Sent requests</h3>
          <ul className="mt-2 divide-y divide-border rounded-[var(--radius-ponos)] border border-border bg-surface">
            {sent.map((r) => (
              <li key={r.id} className="flex items-center justify-between px-4 py-3">
                <span className="text-sm text-muted">{r.to_user.first_name || r.to_user.username}</span>
                <button onClick={() => cancelRequest(r.id)} className="text-xs text-muted underline hover:text-fg">
                  Cancel
                </button>
              </li>
            ))}
          </ul>
        </section>
      )}

      <section className="mt-8">
        <h3 className="text-sm font-medium text-muted">Your buddies</h3>
        {loading ? (
          <p className="mt-2 text-sm text-muted">Loading…</p>
        ) : buddies.length === 0 ? (
          <div className="mt-2 rounded-[var(--radius-ponos)] border border-dashed border-border p-6 text-center text-sm text-muted">
            No buddies yet — send a request above to get started.
          </div>
        ) : (
          <ul className="mt-2 divide-y divide-border rounded-[var(--radius-ponos)] border border-border bg-surface">
            {buddies.map((b) => {
              const other = b.from_user.id === user?.id ? b.to_user : b.from_user
              return (
                <li key={b.id} className="px-4 py-3 text-sm">
                  {other.first_name || other.username}
                </li>
              )
            })}
          </ul>
        )}
      </section>
    </div>
  )
}
