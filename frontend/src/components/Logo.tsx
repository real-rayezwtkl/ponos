import { useId } from 'react'

/** The Ponos mark: an open ring (a focus session in progress) with a centre pin. */
export function LogoMark({ size = 28 }: { size?: number }) {
  const id = useId()
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden>
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="color-mix(in oklab, var(--color-accent) 55%, white)" />
          <stop offset="1" stopColor="var(--color-accent)" />
        </linearGradient>
      </defs>
      <circle cx="32" cy="32" r="22" fill="none" stroke="var(--color-border)" strokeWidth="5" />
      <circle
        cx="32"
        cy="32"
        r="22"
        fill="none"
        stroke={`url(#${id})`}
        strokeWidth="5"
        strokeLinecap="round"
        strokeDasharray="104 35"
        transform="rotate(-90 32 32)"
      />
      <circle cx="32" cy="32" r="4" fill="var(--color-fg)" opacity="0.85" />
    </svg>
  )
}

export function Wordmark({ size = 'md' }: { size?: 'md' | 'lg' }) {
  return (
    <span className="inline-flex items-center gap-2.5">
      <LogoMark size={size === 'lg' ? 40 : 28} />
      <span className={`font-display font-semibold silver-text ${size === 'lg' ? 'text-4xl' : 'text-xl'}`}>Ponos</span>
    </span>
  )
}
