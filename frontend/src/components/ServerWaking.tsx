import { Wordmark } from './Logo'

export function ServerWaking({ onRetry, gaveUp = false }: { onRetry: () => void; gaveUp?: boolean }) {
  return (
    <div className="flex h-full items-center justify-center px-6">
      <div className="card w-full max-w-sm p-8 text-center">
        <div className="flex justify-center">
          <Wordmark />
        </div>
        <div className="mx-auto mt-6 h-1 w-24 overflow-hidden rounded-full bg-raised" aria-hidden>
          <div className="h-full w-1/2 animate-pulse rounded-full bg-accent" />
        </div>
        <h1 className="mt-6 text-lg font-semibold">{gaveUp ? "Still can't reach the server" : "Waking up the server…"}</h1>
        <p className="mt-2 text-sm text-muted">
          {gaveUp
            ? 'The server has not answered properly for several minutes. It may be down or misconfigured — try again, and if it keeps happening check the deployment.'
            : "The free server sleeps when it's idle, or may be restarting. This usually takes under a minute — we'll keep trying automatically."}
        </p>
        <button onClick={onRetry} className="btn btn-ghost btn-sm mt-6">
          Try again now
        </button>
      </div>
    </div>
  )
}
