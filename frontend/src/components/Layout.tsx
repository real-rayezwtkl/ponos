import type { ReactNode } from 'react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { NotificationBell } from './NotificationBell'

const NAV_ITEMS = [
  { to: '/', label: 'To-do', icon: '☐' },
  { to: '/buddies', label: 'Buddies', icon: '◐' },
  { to: '/groups', label: 'Groups', icon: '◈' },
  { to: '/pomodoro', label: 'Pomodoro', icon: '◷' },
  { to: '/calendar', label: 'Calendar', icon: '▦' },
  { to: '/timeline', label: 'Timeline', icon: '≋' },
]

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  return (
    <div className="flex h-full">
      <aside className="flex w-56 shrink-0 flex-col border-r border-border bg-surface">
        <div className="px-5 py-6">
          <h1 className="font-display text-lg font-semibold tracking-tight">Ponos</h1>
          <p className="text-xs text-muted">Effort, organized.</p>
        </div>
        <nav className="flex flex-1 flex-col gap-1 px-3">
          {NAV_ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-[var(--radius-ponos)] px-3 py-2 text-sm transition-colors ${
                  isActive
                    ? 'bg-accent text-accent-fg'
                    : 'text-fg hover:bg-bg'
                }`
              }
            >
              <span aria-hidden className="text-base leading-none">
                {item.icon}
              </span>
              {item.label}
            </NavLink>
          ))}
        </nav>
        <div className="border-t border-border px-3 py-3">
          <NavLink
            to="/settings"
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-[var(--radius-ponos)] px-3 py-2 text-sm transition-colors ${
                isActive ? 'bg-accent text-accent-fg' : 'text-muted hover:bg-bg hover:text-fg'
              }`
            }
          >
            <span aria-hidden className="text-base leading-none">
              ⚙
            </span>
            Settings
          </NavLink>
          <div className="mt-2 flex items-center justify-between px-3 text-xs text-muted">
            <span className="truncate">{user?.first_name || user?.username}</span>
            <button onClick={() => logout()} className="shrink-0 underline hover:text-fg">
              Sign out
            </button>
          </div>
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto bg-bg">
        <div className="flex justify-end border-b border-border px-8 py-3">
          <NotificationBell />
        </div>
        <div className="px-8 py-8">{children}</div>
      </main>
    </div>
  )
}
