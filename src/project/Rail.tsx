import { FolderSimple, ListBullets } from '@phosphor-icons/react'
import type { CSSProperties } from 'react'

export type LeftView = 'contents' | 'files'

const ITEMS: { id: LeftView; label: string; icon: typeof FolderSimple }[] = [
  { id: 'contents', label: 'Contents', icon: ListBullets },
  { id: 'files', label: 'Files', icon: FolderSimple },
]

type Props = { view: LeftView | null; onSelect: (view: LeftView) => void }

/** Always-visible icon rail, like Colab's: pick a view to open the side panel, pick it again to close. */
export default function Rail({ view, onSelect }: Props) {
  const index = ITEMS.findIndex((i) => i.id === view)
  return (
    <nav aria-label="Side panel" className="ps-rail" style={{ '--rail-i': Math.max(0, index) } as CSSProperties}>
      <span className="rail-tile" data-on={index >= 0 || undefined} aria-hidden="true" />
      {ITEMS.map((item) => {
        const Icon = item.icon
        const on = item.id === view
        return (
          <button
            key={item.id}
            type="button"
            onClick={() => onSelect(item.id)}
            aria-pressed={on}
            aria-label={on ? `Hide ${item.label.toLowerCase()}` : `Show ${item.label.toLowerCase()}`}
            data-tip={item.label}
            data-kbd={item.id === 'files' ? '[' : undefined}
            data-side="right"
            className={`rail-btn tip ${on ? 'is-on' : ''}`}
          >
            <Icon size={19} weight={on ? 'fill' : 'regular'} />
          </button>
        )
      })}
    </nav>
  )
}
