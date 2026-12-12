import { ArrowDown, Check, SidebarSimple } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type ButtonHTMLAttributes, type ReactNode } from 'react'

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  label: string
  kbd?: string
  active?: boolean
  tipSide?: 'bottom' | 'top' | 'left'
  children: ReactNode
}

/** Square ghost button with an accessible label and a hover tooltip. */
export function IconButton({ label, kbd, active, tipSide = 'bottom', className = '', children, ...rest }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      data-tip={label}
      data-kbd={kbd}
      data-side={tipSide}
      data-active={active || undefined}
      className={`ps-icon-btn tip ${className}`}
      {...rest}
    >
      {children}
    </button>
  )
}

export function Spinner({ className = '' }: { className?: string }) {
  return <span className={`ps-spinner ${className}`} aria-hidden="true" />
}

export function useMediaQuery(query: string) {
  const [matches, setMatches] = useState(() => window.matchMedia(query).matches)
  useEffect(() => {
    const media = window.matchMedia(query)
    const onChange = () => setMatches(media.matches)
    onChange()
    media.addEventListener('change', onChange)
    return () => media.removeEventListener('change', onChange)
  }, [query])
  return matches
}

export type FakeState = 'idle' | 'busy' | 'done'

/** Plays a short busy, then done, sequence for actions the mock can't really perform. */
export function useFakeAction(busyMs = 1100, doneMs = 1800) {
  const [state, setState] = useState<FakeState>('idle')
  const timers = useRef<number[]>([])
  useEffect(() => () => timers.current.forEach(window.clearTimeout), [])
  const run = () => {
    if (state !== 'idle') return
    setState('busy')
    timers.current.push(
      window.setTimeout(() => setState('done'), busyMs),
      window.setTimeout(() => setState('idle'), busyMs + doneMs),
    )
  }
  return [state, run] as const
}

/** Round download control: arrow, then a filling ring, then a check. */
export function DownloadIcon({ label }: { label: string }) {
  const [state, run] = useFakeAction()
  return (
    <button
      type="button"
      onClick={run}
      aria-label={state === 'done' ? `${label} downloaded` : `Download ${label}`}
      data-tip={state === 'done' ? 'Downloaded' : 'Download'}
      data-side="left"
      data-state={state}
      className="ps-dl tip"
    >
      <svg viewBox="0 0 32 32" className="ps-dl-ring" aria-hidden="true">
        <circle cx="16" cy="16" r="14" pathLength={1} />
      </svg>
      <span className="ps-dl-icon" aria-hidden="true">
        {state === 'done' ? <Check size={14} weight="bold" /> : <ArrowDown size={14} weight="bold" />}
      </span>
    </button>
  )
}

export function nowTime() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })
}

export function nowStamp() {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false })
}

/** Collapse control used in side panel headers; the icon mirrors to match the panel's side. */
export function CollapseButton({ side, onClick }: { side: 'left' | 'right'; onClick: () => void }) {
  return (
    <IconButton label="Collapse panel" kbd={side === 'left' ? '[' : ']'} onClick={onClick} className="ps-collapse" data-side-panel={side}>
      <SidebarSimple size={17} className={side === 'right' ? '-scale-x-100' : ''} />
    </IconButton>
  )
}
