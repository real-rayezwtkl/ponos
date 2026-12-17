import type { ReactNode } from 'react'
import { CalendarDays, HeartHandshake, ListFilter, ListTodo, Route, Settings, Timer, UsersRound } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { useAuth } from '../auth/AuthContext'
import { Wordmark } from './Logo'
import { NotificationBell } from './NotificationBell'

const NAV_ITEMS = [
  { to: '/', label: 'To-do', icon: ListTodo },
  { to: '/filter', label: 'Filter', icon: ListFilter },
  { to: '/buddies', label: 'Buddies', icon: HeartHandshake },
  { to: '/groups', label: 'Groups', icon: UsersRound },
  { to: '/pomodoro', label: 'Pomodoro', icon: Timer },
  { to: '/calendar', label: 'Calendar', icon: CalendarDays },
  { to: '/timeline', label: 'Timeline', icon: Route },
]

export function Layout({ children }: { children: ReactNode }) {
  const { user, logout } = useAuth()
  const name = user?.first_name || user?.username || ''

  return (
    <div className="flex h-full">
      {/* Desktop sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border bg-surface/70 backdrop-blur md:flex">
        <div className="px-5 pb-4 pt-6">
          <Wordmark />
          <p className="mt-1 pl-[38px] text-xs text-muted">Effort, organized.</p>
        </div>

        <nav className="flex flex-1 flex-col gap-1 px-3 pt-2" aria-label="Main">
          {NAV_ITEMS.map(({ to, label, icon: Icon }) => (
            <NavLink key={to} to={to} end={to === '/'}>
              {({ isActive }) => (
                <span data-active={isActive} className="tab flex w-full items-center gap-3 !px-3 !py-2">
                  <Icon size={18} strokeWidth={1.75} aria-hidden />
                  {label}
                </span>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-border p-3">
          <NavLink to="/settings">
            {({ isActive }) => (
              <span data-active={isActive} className="tab flex w-full items-center gap-3 !px-3 !py-2">
                <Settings size={18} strokeWidth={1.75} aria-hidden />
                Settings
              </span>
            )}
          </NavLink>
          <div className="mt-3 flex items-center gap-3 px-3">
            <span
              aria-hidden
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-raised font-display text-sm font-semibold"
            >
              {name.charAt(0).toUpperCase()}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm">{name}</p>
              <button onClick={() => logout()} className="text-xs text-muted underline-offset-2 hover:text-fg hover:underline">
                Sign out
              </button>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex h-14 shrink-0 items-center justify-between border-b border-border/70 px-4 backdrop-blur md:justify-end md:px-8">
          <span className="md:hidden">
            <Wordmark />
          </span>
          <NotificationBell />
        </header>
        <main className="flex-1 overflow-y-auto px-4 py-6 pb-28 md:px-8 md:py-8 md:pb-8">{children}</main>
      </div>

      {/* Mobile bottom navigation */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-30 flex justify-around border-t border-border bg-surface/90 px-1 pt-1 backdrop-blur md:hidden"
        style={{ paddingBottom: 'max(0.25rem, env(safe-area-inset-bottom))' }}
      >
        {[...NAV_ITEMS, { to: '/settings', label: 'Settings', icon: Settings }].map(({ to, label, icon: Icon }) => (
          <NavLink key={to} to={to} end={to === '/'} aria-label={label} className="flex-1">
            {({ isActive }) => (
              <span
                className={`flex flex-col items-center gap-0.5 rounded-[var(--radius-ponos)] py-2 text-[10px] ${
                  isActive ? 'text-accent-ink' : 'text-muted'
                }`}
              >
                <Icon size={20} strokeWidth={isActive ? 2.2 : 1.75} aria-hidden />
                <span className="hidden min-[420px]:inline">{label}</span>
              </span>
            )}
          </NavLink>
        ))}
      </nav>
    </div>
  )
}
