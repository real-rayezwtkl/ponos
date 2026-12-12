import { useState } from 'react'
import { useNotifications } from '../api/hooks'
import type { Notification } from '../api/types'

function timeAgo(iso: string): string {
  const diffMs = Date.now() - new Date(iso).getTime()
  const mins = Math.round(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.round(mins / 60)
  if (hours < 24) return `${hours}h ago`
  return `${Math.round(hours / 24)}d ago`
}

export function NotificationBell() {
  const { notifications, unreadCount, markRead, markAllRead } = useNotifications()
  const [open, setOpen] = useState(false)

  function handleClick(n: Notification) {
    if (!n.is_read) markRead(n.id)
  }

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((o) => !o)}
        aria-label="Notifications"
        className="relative flex h-8 w-8 items-center justify-center rounded-[var(--radius-ponos)] text-muted hover:bg-bg hover:text-fg"
      >
        <span aria-hidden className="text-base leading-none">
          ◎
        </span>
        {unreadCount > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-accent px-1 text-[10px] font-medium text-accent-fg">
            {unreadCount > 9 ? '9+' : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute right-0 z-20 mt-2 w-80 rounded-[var(--radius-ponos)] border border-border bg-surface shadow-lg">
            <div className="flex items-center justify-between border-b border-border px-3 py-2">
              <span className="text-xs font-medium text-muted">Notifications</span>
              {unreadCount > 0 && (
                <button onClick={() => markAllRead()} className="text-xs text-accent hover:underline">
                  Mark all read
                </button>
              )}
            </div>
            <ul className="max-h-80 overflow-y-auto">
              {notifications.length === 0 ? (
                <li className="px-3 py-6 text-center text-xs text-muted">You're all caught up.</li>
              ) : (
                notifications.slice(0, 20).map((n) => (
                  <li
                    key={n.id}
                    onClick={() => handleClick(n)}
                    className={`cursor-pointer border-b border-border px-3 py-2.5 text-sm last:border-b-0 hover:bg-bg ${
                      n.is_read ? 'text-muted' : 'text-fg'
                    }`}
                  >
                    <div className="flex items-start gap-2">
                      {!n.is_read && <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-accent" />}
                      <div className={n.is_read ? 'ml-3.5' : ''}>
                        <p>{n.message}</p>
                        <p className="mt-0.5 text-xs text-muted">{timeAgo(n.created_at)}</p>
                      </div>
                    </div>
                  </li>
                ))
              )}
            </ul>
          </div>
        </>
      )}
    </div>
  )
}
