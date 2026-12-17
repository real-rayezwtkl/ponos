import { useEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router-dom'
import { useAuth } from './auth/AuthContext'
import { useTheme } from './theme/ThemeContext'
import { Layout } from './components/Layout'
import { ServerWaking } from './components/ServerWaking'
import Buddies from './pages/Buddies'
import CalendarPage from './pages/Calendar'
import Filter from './pages/Filter'
import Groups from './pages/Groups'
import Legal from './pages/Legal'
import Login from './pages/Login'
import Pomodoro from './pages/Pomodoro'
import Settings from './pages/Settings'
import Timeline from './pages/Timeline'
import Todos from './pages/Todos'

export default function App() {
  const { user, loading, unavailable, gaveUp, retry } = useAuth()
  const { hydrate } = useTheme()
  const path = useLocation().pathname.replace(/\/$/, '')

  useEffect(() => {
    if (user) hydrate(user.theme_mode, user.accent_color)
  }, [user, hydrate])

  // Public pages: reachable signed out (Google requires a public privacy policy).
  if (path === '/privacy') return <Legal kind="privacy" />
  if (path === '/terms') return <Legal kind="terms" />

  if (loading) return <div className="p-8 text-sm text-muted">Loading…</div>
  if (unavailable) return <ServerWaking onRetry={retry} gaveUp={gaveUp} />
  if (!user) return <Login />

  return (
    <Layout>
      <Routes>
        <Route path="/" element={<Todos />} />
        <Route path="/filter" element={<Filter />} />
        <Route path="/buddies" element={<Buddies />} />
        <Route path="/groups" element={<Groups />} />
        <Route path="/pomodoro" element={<Pomodoro />} />
        <Route path="/calendar" element={<CalendarPage />} />
        <Route path="/timeline" element={<Timeline />} />
        <Route path="/settings" element={<Settings />} />
      </Routes>
    </Layout>
  )
}
