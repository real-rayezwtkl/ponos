import { X } from 'lucide-react'
import type { ReactNode } from 'react'
import type { Tag } from '../api/types'

interface TagChipProps {
  tag: Pick<Tag, 'name' | 'color'>
  onRemove?: () => void
  onClick?: () => void
  active?: boolean
}

/** A tag label tinted with the tag's own colour. Clickable (filters) and/or removable (editors). */
export function TagChip({ tag, onRemove, onClick, active }: TagChipProps) {
  const style = {
    background: `color-mix(in oklab, ${tag.color} ${active ? 30 : 14}%, transparent)`,
    borderColor: `color-mix(in oklab, ${tag.color} ${active ? 75 : 38}%, transparent)`,
  }
  const body = (
    <>
      <span className="h-1.5 w-1.5 shrink-0 rounded-full" style={{ background: tag.color }} aria-hidden />
      {tag.name}
    </>
  )
  const cls = 'inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-medium text-fg'
  return (
    <span className="inline-flex items-center">
      {onClick ? (
        <button type="button" onClick={onClick} aria-pressed={active} className={`${cls} cursor-pointer`} style={style}>
          {body}
        </button>
      ) : (
        <span className={cls} style={style}>
          {body}
          {onRemove && (
            <button type="button" onClick={onRemove} aria-label={`Remove tag ${tag.name}`} className="-mr-0.5 rounded-full text-muted hover:text-fg">
              <X size={12} />
            </button>
          )}
        </span>
      )}
    </span>
  )
}

/** A pill that toggles on/off (deadline, priority and status filters). */
export function ToggleChip({ active, onClick, children }: { active: boolean; onClick: () => void; children: ReactNode }) {
  return (
    <button type="button" className="chip" data-active={active} aria-pressed={active} onClick={onClick}>
      {children}
    </button>
  )
}
