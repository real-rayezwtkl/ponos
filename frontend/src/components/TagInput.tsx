import { useState } from 'react'
import type { KeyboardEvent } from 'react'
import type { Tag } from '../api/types'
import { TagChip } from './Chips'

interface TagInputProps {
  value: string[]
  onChange: (names: string[]) => void
  suggestions?: Tag[]
  max?: number
  placeholder?: string
  autoFocus?: boolean
}

/** Type a tag and press Enter (or comma). Existing tags are offered as one-tap suggestions. */
export function TagInput({ value, onChange, suggestions = [], max = 10, placeholder = 'Add tags…', autoFocus }: TagInputProps) {
  const [draft, setDraft] = useState('')
  const colorOf = (name: string) => suggestions.find((t) => t.name.toLowerCase() === name.toLowerCase())?.color ?? '#8A8FA3'

  function add(raw: string) {
    const typed = raw.trim().replace(/\s+/g, ' ').slice(0, 30)
    if (!typed || value.length >= max) return
    const name = suggestions.find((t) => t.name.toLowerCase() === typed.toLowerCase())?.name ?? typed
    if (value.some((v) => v.toLowerCase() === name.toLowerCase())) return
    onChange([...value, name])
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if ((e.key === 'Enter' || e.key === ',') && draft.trim()) {
      e.preventDefault() // don't submit the surrounding form
      add(draft)
      setDraft('')
    } else if (e.key === 'Backspace' && !draft && value.length) {
      onChange(value.slice(0, -1))
    }
  }

  const unused = suggestions.filter((t) => !value.some((v) => v.toLowerCase() === t.name.toLowerCase())).slice(0, 8)

  return (
    <div>
      <div className="field flex flex-wrap items-center gap-1.5 !py-1.5">
        {value.map((name) => (
          <TagChip key={name} tag={{ name, color: colorOf(name) }} onRemove={() => onChange(value.filter((v) => v !== name))} />
        ))}
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value.replace(',', ''))}
          onKeyDown={onKeyDown}
          onBlur={() => {
            if (draft.trim()) {
              add(draft)
              setDraft('')
            }
          }}
          placeholder={value.length ? '' : placeholder}
          aria-label="Add a tag"
          autoFocus={autoFocus}
          disabled={value.length >= max}
          className="min-w-[6rem] flex-1 bg-transparent text-sm outline-none placeholder:text-muted"
        />
      </div>
      {unused.length > 0 && value.length < max && (
        <div className="mt-1.5 flex flex-wrap gap-1">
          {unused.map((t) => (
            <button
              type="button"
              key={t.id}
              onClick={() => add(t.name)}
              className="rounded-full border border-dashed border-border px-2 py-0.5 text-[11px] text-muted hover:border-accent hover:text-fg"
            >
              + {t.name}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
