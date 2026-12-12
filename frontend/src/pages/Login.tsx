const API = import.meta.env.VITE_API_URL ?? ''

export default function Login() {
  return (
    <div className="flex h-full items-center justify-center bg-bg px-6">
      <div className="w-full max-w-sm text-center">
        <h1 className="font-display text-4xl font-semibold tracking-tight">Ponos</h1>
        <p className="mt-1 text-sm text-muted">Effort, organized.</p>

        <div className="mt-10 flex flex-col gap-3">
          <a
            href={`${API}/accounts/google/login/`}
            className="rounded-[var(--radius-ponos)] border border-border bg-surface px-4 py-2.5 text-sm font-medium hover:border-accent"
          >
            Continue with Google
          </a>
          <a
            href={`${API}/accounts/github/login/`}
            className="rounded-[var(--radius-ponos)] border border-border bg-surface px-4 py-2.5 text-sm font-medium hover:border-accent"
          >
            Continue with GitHub
          </a>
        </div>
        <p className="mt-6 text-xs text-muted">
          No separate password — you sign in with an account you already have.
        </p>
      </div>
    </div>
  )
}
