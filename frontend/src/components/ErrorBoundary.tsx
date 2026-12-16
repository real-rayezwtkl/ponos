import { Component } from 'react'
import type { ErrorInfo, ReactNode } from 'react'

interface State {
  error: Error | null
}

/** Catches render crashes so users see a message (and we get a console trace), never a blank page. */
export class ErrorBoundary extends Component<{ children: ReactNode }, State> {
  state: State = { error: null }

  static getDerivedStateFromError(error: Error): State {
    return { error }
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('[ponos] render crash:', error, info.componentStack)
  }

  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="flex min-h-full items-center justify-center p-6">
        <div className="card w-full max-w-md p-6">
          <h1 className="text-xl font-semibold">Something went wrong</h1>
          <p className="mt-2 text-sm text-muted">
            Ponos hit an unexpected error. Reloading usually fixes it; if it keeps happening, the server may be
            restarting or misconfigured.
          </p>
          <pre className="mt-4 max-h-32 overflow-auto rounded-[var(--radius-ponos)] bg-raised p-3 font-mono text-xs text-text">
            {this.state.error.message}
          </pre>
          <div className="mt-5 flex gap-2">
            <button className="btn btn-primary" onClick={() => window.location.reload()}>
              Reload
            </button>
            <button
              className="btn btn-ghost"
              onClick={() => {
                localStorage.clear()
                window.location.reload()
              }}
            >
              Reset &amp; reload
            </button>
          </div>
        </div>
      </div>
    )
  }
}
