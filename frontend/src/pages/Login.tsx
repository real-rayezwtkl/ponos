import { useState } from 'react'
import { CalendarDays, Eye, EyeOff, HeartHandshake, Timer } from 'lucide-react'
import { useAuth } from '../auth/AuthContext'
import { Wordmark } from '../components/Logo'

const API = import.meta.env.VITE_API_URL ?? ''
type Mode = 'signin' | 'signup'
type FieldErrors = Partial<Record<'username' | 'email' | 'password' | 'detail', string>>

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden>
      <path fill="#4285F4" d="M23.52 12.27c0-.85-.08-1.67-.22-2.45H12v4.63h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.8Z" />
      <path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.94-2.91l-3.88-3a7.2 7.2 0 0 1-10.7-3.78H1.35v3.09A12 12 0 0 0 12 24Z" />
      <path fill="#FBBC05" d="M5.36 14.31a7.2 7.2 0 0 1 0-4.62V6.6H1.35a12 12 0 0 0 0 10.8l4.01-3.09Z" />
      <path fill="#EA4335" d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44A11.97 11.97 0 0 0 1.35 6.6l4.01 3.09A7.15 7.15 0 0 1 12 4.75Z" />
    </svg>
  )
}

function GitHubMark() {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden>
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.39 7.86 10.91.58.1.79-.25.79-.56v-2c-3.2.7-3.87-1.37-3.87-1.37-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.77 2.7 1.26 3.36.96.1-.75.4-1.26.73-1.55-2.55-.29-5.24-1.28-5.24-5.69 0-1.26.45-2.28 1.18-3.09-.12-.29-.51-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.76 0c2.2-1.49 3.17-1.18 3.17-1.18.62 1.59.23 2.76.11 3.05.74.81 1.18 1.83 1.18 3.09 0 4.42-2.69 5.39-5.25 5.68.41.36.78 1.06.78 2.14v3.17c0 .31.21.67.8.56A11.5 11.5 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5Z" />
    </svg>
  )
}

function Field({
  label,
  error,
  children,
}: {
  label: string
  error?: string
  children: React.ReactNode
}) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-medium text-muted">{label}</span>
      {children}
      {error && (
        <span role="alert" className="mt-1 block text-xs text-danger">
          {error}
        </span>
      )}
    </label>
  )
}

export default function Login() {
  const { login, register } = useAuth()
  const [mode, setMode] = useState<Mode>('signin')
  const [identifier, setIdentifier] = useState('')
  const [name, setName] = useState('')
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [errors, setErrors] = useState<FieldErrors>({})
  const [busy, setBusy] = useState(false)

  function switchMode(next: Mode) {
    setMode(next)
    setErrors({})
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    setBusy(true)
    setErrors({})
    try {
      if (mode === 'signin') await login(identifier.trim(), password)
      else await register({ username: username.trim(), email: email.trim(), password, first_name: name.trim() })
    } catch (err) {
      const resp = (err as { response?: { status: number; data: unknown } })?.response
      console.error('[auth] request failed', { status: resp?.status, err })
      if (!resp) {
        // No response at all: offline, blocked by CORS/an extension, or the API URL is wrong.
        setErrors({ detail: "Couldn't reach the server. Check your connection and try again." })
      } else if (resp.data && typeof resp.data === 'object') {
        // Normal API error: {username: "..."} / {detail: "..."}
        const d = resp.data as FieldErrors
        setErrors(d.detail || d.username || d.email || d.password ? d : { detail: `Something went wrong (HTTP ${resp.status}).` })
      } else {
        // The server answered with a non-JSON page (misconfigured host, gateway error, cold start…)
        setErrors({ detail: `The server returned an unexpected response (HTTP ${resp.status}). If this keeps happening, the deployment may be misconfigured.` })
      }
    } finally {
      setBusy(false)
    }
  }

  const features = [
    { icon: Timer, text: 'Focus sessions tied to the work that matters' },
    { icon: HeartHandshake, text: 'Buddies who keep you accountable' },
    { icon: CalendarDays, text: 'A timeline that fits tasks into your real week' },
  ]

  return (
    <div className="grid min-h-full lg:grid-cols-[1.1fr_1fr]">
      {/* Brand panel */}
      <section className="relative hidden overflow-hidden border-r border-border lg:flex lg:flex-col lg:justify-between lg:p-14">
        <svg
          aria-hidden
          viewBox="0 0 600 600"
          className="pointer-events-none absolute -bottom-40 -right-40 h-[44rem] w-[44rem] opacity-90"
        >
          <defs>
            <linearGradient id="ringSilver" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="var(--color-border)" />
              <stop offset="1" stopColor="color-mix(in oklab, var(--color-muted) 55%, transparent)" />
            </linearGradient>
            <linearGradient id="ringAccent" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0" stopColor="color-mix(in oklab, var(--color-accent) 60%, white)" />
              <stop offset="1" stopColor="var(--color-accent)" />
            </linearGradient>
          </defs>
          {[250, 205, 160].map((r) => (
            <circle key={r} cx="300" cy="300" r={r} fill="none" stroke="url(#ringSilver)" strokeWidth="1.25" />
          ))}
          <circle
            cx="300"
            cy="300"
            r="250"
            fill="none"
            stroke="url(#ringAccent)"
            strokeWidth="5"
            strokeLinecap="round"
            strokeDasharray="1180 392"
            transform="rotate(-90 300 300)"
          />
          <circle cx="300" cy="50" r="8" fill="var(--color-accent)" />
        </svg>

        <Wordmark size="lg" />

        <div className="relative max-w-md">
          <h1 className="font-display text-5xl font-semibold leading-[1.05] tracking-tight">
            Effort,
            <br />
            <span className="silver-text">organized.</span>
          </h1>
          <p className="mt-5 text-base text-muted">
            One calm place for your tasks, your people and your time — built for students and working professionals.
          </p>
          <ul className="mt-10 space-y-4">
            {features.map(({ icon: Icon, text }) => (
              <li key={text} className="flex items-center gap-3 text-sm">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[var(--radius-ponos)] border border-border bg-surface text-accent-ink">
                  <Icon size={17} strokeWidth={1.75} aria-hidden />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        <p className="relative text-xs text-muted">Open source · MIT licensed</p>
      </section>

      {/* Form panel */}
      <section className="flex items-center justify-center px-5 py-10">
        <div className="w-full max-w-sm">
          <div className="mb-8 lg:hidden">
            <Wordmark />
          </div>

          <h2 className="text-2xl font-semibold">{mode === 'signin' ? 'Welcome back' : 'Create your account'}</h2>
          <p className="mt-1 text-sm text-muted">
            {mode === 'signin' ? 'Sign in to pick up where you left off.' : 'It takes under a minute.'}
          </p>

          <div role="tablist" aria-label="Sign in or create account" className="mt-6 grid grid-cols-2 gap-1 rounded-[var(--radius-card)] border border-border bg-surface p-1">
            {(['signin', 'signup'] as Mode[]).map((m) => (
              <button
                key={m}
                role="tab"
                aria-selected={mode === m}
                data-active={mode === m}
                onClick={() => switchMode(m)}
                className="tab !rounded-[10px] text-center"
              >
                {m === 'signin' ? 'Sign in' : 'Create account'}
              </button>
            ))}
          </div>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <a href={`${API}/accounts/google/login/`} className="btn btn-ghost">
              <GoogleMark /> Google
            </a>
            <a href={`${API}/accounts/github/login/`} className="btn btn-ghost">
              <GitHubMark /> GitHub
            </a>
          </div>

          <div className="my-6 flex items-center gap-3 text-xs text-muted">
            <span className="h-px flex-1 bg-border" />
            or with email
            <span className="h-px flex-1 bg-border" />
          </div>

          <form onSubmit={submit} className="space-y-4" noValidate>
            {mode === 'signin' ? (
              <Field label="Email or username">
                <input
                  className="field"
                  value={identifier}
                  onChange={(e) => setIdentifier(e.target.value)}
                  autoComplete="username"
                  required
                />
              </Field>
            ) : (
              <>
                <Field label="Name (optional)">
                  <input className="field" value={name} onChange={(e) => setName(e.target.value)} autoComplete="given-name" />
                </Field>
                <Field label="Username — friends find you with this" error={errors.username}>
                  <input
                    className="field"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    autoComplete="username"
                    required
                  />
                </Field>
                <Field label="Email" error={errors.email}>
                  <input
                    className="field"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    autoComplete="email"
                    required
                  />
                </Field>
              </>
            )}

            <Field label="Password" error={mode === 'signup' ? errors.password : undefined}>
              <span className="relative block">
                <input
                  className="field pr-10"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete={mode === 'signin' ? 'current-password' : 'new-password'}
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-1 text-muted hover:text-fg"
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </span>
            </Field>

            {errors.detail && (
              <p role="alert" className="rounded-[var(--radius-ponos)] border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger">
                {errors.detail}
              </p>
            )}

            <button type="submit" disabled={busy} className="btn btn-primary w-full">
              {busy ? 'Please wait…' : mode === 'signin' ? 'Sign in' : 'Create account'}
            </button>
          </form>

          <p className="mt-6 text-center text-sm text-muted">
            {mode === 'signin' ? "New to Ponos? " : 'Already have an account? '}
            <button onClick={() => switchMode(mode === 'signin' ? 'signup' : 'signin')} className="text-accent-ink underline-offset-2 hover:underline">
              {mode === 'signin' ? 'Create an account' : 'Sign in'}
            </button>
          </p>
          <p className="mt-8 text-center text-xs text-muted">
            <a href="/privacy" className="hover:text-fg hover:underline">Privacy Policy</a> · <a href="/terms" className="hover:text-fg hover:underline">Terms of Service</a>
          </p>
        </div>
      </section>
    </div>
  )
}
