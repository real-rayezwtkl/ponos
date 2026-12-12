import { useState } from 'react'
import { DEFAULT_ACCENT_COLOR, useTheme } from '../theme/ThemeContext'
import type { ThemeMode } from '../theme/ThemeContext'

const MODE_OPTIONS: { value: ThemeMode; label: string }[] = [
  { value: 'light', label: 'Light' },
  { value: 'dark', label: 'Dark' },
  { value: 'system', label: 'Match system' },
]

// A small, deliberate set of accents that read well against both themes —
// not just a generic rainbow swatch strip.
const ACCENT_PRESETS = [
  { label: 'Bronze (default)', hex: DEFAULT_ACCENT_COLOR },
  { label: 'Slate blue', hex: '#4C6B8A' },
  { label: 'Moss', hex: '#5C7A4F' },
  { label: 'Clay', hex: '#B3441E' },
  { label: 'Plum', hex: '#6E4C6E' },
  { label: 'Charcoal', hex: '#3F3F46' },
]

export default function Settings() {
  const { mode, setMode, accent, setAccent, resetAccent } = useTheme()
  const [customHex, setCustomHex] = useState(accent)

  function applyCustomHex() {
    if (/^#[0-9A-Fa-f]{6}$/.test(customHex)) {
      setAccent(customHex)
    }
  }

  return (
    <div className="mx-auto max-w-xl">
      <h2 className="text-2xl font-semibold">Settings</h2>
      <p className="mt-1 text-sm text-muted">Appearance preferences sync to your account.</p>

      <section className="mt-8">
        <h3 className="text-sm font-medium text-muted">Theme</h3>
        <div className="mt-3 inline-flex rounded-[var(--radius-ponos)] border border-border bg-surface p-1">
          {MODE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              onClick={() => setMode(opt.value)}
              className={`rounded-[calc(var(--radius-ponos)-2px)] px-4 py-1.5 text-sm transition-colors ${
                mode === opt.value ? 'bg-accent text-accent-fg' : 'text-fg hover:bg-bg'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </section>

      <section className="mt-8">
        <div className="flex items-baseline justify-between">
          <h3 className="text-sm font-medium text-muted">Accent color</h3>
          <button onClick={resetAccent} className="text-xs text-muted underline hover:text-fg">
            Reset to default
          </button>
        </div>

        <div className="mt-3 grid grid-cols-3 gap-2">
          {ACCENT_PRESETS.map((preset) => (
            <button
              key={preset.hex}
              onClick={() => {
                setAccent(preset.hex)
                setCustomHex(preset.hex)
              }}
              className={`flex items-center gap-2 rounded-[var(--radius-ponos)] border px-3 py-2 text-left text-sm transition-colors ${
                accent.toLowerCase() === preset.hex.toLowerCase()
                  ? 'border-accent'
                  : 'border-border hover:border-muted'
              }`}
            >
              <span
                className="h-4 w-4 shrink-0 rounded-full border border-border"
                style={{ backgroundColor: preset.hex }}
                aria-hidden
              />
              {preset.label}
            </button>
          ))}
        </div>

        <div className="mt-4 flex items-center gap-3">
          <input
            type="color"
            value={/^#[0-9A-Fa-f]{6}$/.test(customHex) ? customHex : '#000000'}
            onChange={(e) => {
              setCustomHex(e.target.value)
              setAccent(e.target.value)
            }}
            className="h-9 w-9 cursor-pointer rounded-[var(--radius-ponos)] border border-border bg-transparent"
            aria-label="Pick a custom accent color"
          />
          <input
            type="text"
            value={customHex}
            onChange={(e) => setCustomHex(e.target.value)}
            onBlur={applyCustomHex}
            onKeyDown={(e) => e.key === 'Enter' && applyCustomHex()}
            placeholder="#B08D3E"
            className="w-32 rounded-[var(--radius-ponos)] border border-border bg-surface px-3 py-1.5 font-mono text-sm"
          />
          <span className="text-xs text-muted">Custom hex</span>
        </div>
      </section>
    </div>
  )
}
