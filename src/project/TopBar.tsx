import {
  ArrowClockwise,
  ArrowUpRight,
  CaretDown,
  CaretRight,
  Check,
  CheckCircle,
  Cloud,
  PencilSimple,
  Stop,
  WarningCircle,
} from '@phosphor-icons/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { LogoMark } from '../landing/Logo'
import { PROJECT, STAGES } from './data'
import { Spinner } from './ui'
import { jumpToStage } from './Notebook'
import type { RunStatus, StageState } from './useRun'

type Props = {
  name: string
  onRename: (name: string) => void
  status: RunStatus
  current: number
  states: StageState[]
  onRun: () => void
  onStop: () => void
}

function ProjectName({ name, onRename }: { name: string; onRename: (n: string) => void }) {
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(name)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (editing) inputRef.current?.select()
  }, [editing])

  const commit = () => {
    const next = draft.trim()
    if (next) onRename(next)
    else setDraft(name)
    setEditing(false)
  }

  if (editing) {
    return (
      <span className="ps-rename" data-value={draft || ' '}>
        <input
          ref={inputRef}
          value={draft}
          aria-label="Project name"
          maxLength={80}
          onChange={(e) => setDraft(e.target.value)}
          onBlur={commit}
          onKeyDown={(e) => {
            if (e.key === 'Enter') commit()
            if (e.key === 'Escape') {
              setDraft(name)
              setEditing(false)
            }
          }}
        />
      </span>
    )
  }

  return (
    <button
      type="button"
      onClick={() => {
        setDraft(name)
        setEditing(true)
      }}
      className="group flex min-w-0 items-center gap-1.5 rounded-lg px-1.5 py-1 text-left transition-colors hover:bg-ink/[0.04]"
      aria-label={`Rename project, currently ${name}`}
    >
      <span className="truncate font-display text-[15.5px] font-medium tracking-[-0.02em] text-ink">{name}</span>
      <PencilSimple
        size={14}
        className="shrink-0 text-ink-3 opacity-0 transition-[opacity,translate] duration-300 group-hover:opacity-100 group-focus-visible:opacity-100 -translate-x-1 group-hover:translate-x-0"
      />
    </button>
  )
}

function StatusPill({ status, current }: { status: RunStatus; current: number }) {
  if (status === 'running') {
    const stage = STAGES[Math.min(current, STAGES.length - 1)]
    return (
      <span key="running" className="ps-pill ps-pill-run rise-in">
        <Spinner />
        <span>
          Running<span className="hidden sm:inline"> · {stage.short}</span>
        </span>
      </span>
    )
  }
  if (status === 'stopped') {
    return (
      <span key="stopped" className="ps-pill ps-pill-stop rise-in">
        <WarningCircle size={14} weight="fill" /> Stopped
      </span>
    )
  }
  return (
    <span key="done" className="ps-pill ps-pill-done rise-in">
      <CheckCircle size={14} weight="fill" /> Completed
    </span>
  )
}

function PipelineProgress({ states, status }: { states: StageState[]; status: RunStatus }) {
  const [open, setOpen] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const done = states.filter((s) => s === 'done').length
  const running = status === 'running'

  useEffect(() => {
    if (!open) return
    const onDown = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('pointerdown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="dialog"
        aria-label={`Pipeline progress, ${done} of ${STAGES.length} stages done`}
        className="tb-progress group"
        data-open={open || undefined}
      >
        <span className="flex items-center gap-1" aria-hidden="true">
          {states.map((st, i) => (
            <span key={i} className="ag-seg tb-seg" data-state={st} style={{ '--i': i } as CSSProperties} />
          ))}
        </span>
        <span className="hidden font-mono text-[11.5px] text-ink-3 tabular-nums xl:inline">
          <span className="text-ink">{done}</span>/{STAGES.length} stages
        </span>
        <CaretDown size={11} weight="bold" className={`text-ink-3 transition-transform duration-500 ease-expo ${open ? 'rotate-180' : ''}`} />
      </button>

      <div className="tb-pop" data-open={open} inert={!open} role="dialog" aria-label="Pipeline stages">
        <div className="flex items-baseline justify-between gap-3 px-2 pt-1 pb-2">
          <p className="font-display text-[14.5px] font-medium tracking-[-0.01em]">Pipeline</p>
          <p className="font-mono text-[11px] text-ink-3">
            {running ? 'Started just now' : status === 'stopped' ? 'Stopped by you' : `Finished ${PROJECT.finished} · ${PROJECT.total}`}
          </p>
        </div>
        <ol className="ag-steps">
          {STAGES.map((s, i) => {
            const st = states[i]
            return (
              <li key={s.id}>
                <button
                  type="button"
                  onClick={() => {
                    jumpToStage(i)
                    setOpen(false)
                  }}
                  className="ag-step group/step"
                  data-state={st}
                >
                  <span className="ag-dot">
                    {st === 'done' ? (
                      <Check size={11} weight="bold" />
                    ) : st === 'running' ? (
                      <Spinner />
                    ) : st === 'stopped' ? (
                      <WarningCircle size={12} weight="fill" />
                    ) : (
                      <span className="font-mono text-[9.5px]">{i + 1}</span>
                    )}
                  </span>
                  <span className="text-[13.5px] font-medium text-ink">{s.title}</span>
                  <span className="font-mono text-[11px] text-ink-3">
                    {st === 'done' ? (status === 'completed' ? s.duration : 'done') : st}
                  </span>
                  <ArrowUpRight
                    size={13}
                    className="ml-auto text-ink-3 opacity-0 transition-[opacity,translate] duration-300 group-hover/step:translate-x-0.5 group-hover/step:opacity-100"
                  />
                </button>
              </li>
            )
          })}
        </ol>
      </div>
    </div>
  )
}

export default function TopBar(props: Props) {
  const { name, onRename, status, current, states, onRun, onStop } = props
  const running = status === 'running'

  return (
    <header
      className="ps-enter grid h-14 shrink-0 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 px-3 lg:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]"
      style={{ '--d': '0ms' } as CSSProperties}
    >
      {/* Left: identity and status */}
      <div className="flex min-w-0 items-center gap-1.5 md:gap-2">
        <a href="/" className="ps-logo tip grid size-9 shrink-0 place-items-center rounded-xl text-ink" data-tip="EpochsLab home" data-side="start">
          <LogoMark size={24} />
        </a>
        <span className="mx-0.5 hidden h-5 w-px shrink-0 bg-line sm:block" aria-hidden="true" />
        <nav aria-label="Breadcrumb" className="flex min-w-0 items-center gap-0.5 text-[14px]">
          <a href="#projects" className="hidden rounded-lg px-1.5 py-1 text-ink-3 transition-colors hover:text-ink sm:block">
            Projects
          </a>
          <CaretRight size={12} className="hidden shrink-0 text-ink-3/70 sm:block" aria-hidden="true" />
          <ProjectName name={name} onRename={onRename} />
        </nav>
        <span aria-live="polite" className="shrink-0">
          <StatusPill status={status} current={current} />
        </span>
      </div>

      {/* Centre: pipeline progress */}
      <div className="hidden lg:block">
        <PipelineProgress states={states} status={status} />
      </div>

      {/* Right: compute and run controls */}
      <div className="flex shrink-0 items-center justify-end gap-1">
        <span className="mr-1.5 hidden items-center gap-1.5 rounded-full bg-white px-2.5 py-1 text-[12.5px] font-medium text-ink-2 ring-1 ring-line xl:flex">
          <Cloud size={14} weight="duotone" className="text-accent" />
          {PROJECT.compute}
          <span className={`size-1.5 rounded-full ${running ? 'bg-accent' : 'bg-ink-3/50'}`} aria-hidden="true" />
          <span className="sr-only">{running ? 'busy' : 'idle'}</span>
        </span>
        {running ? (
          <button type="button" onClick={onStop} className="ps-btn ps-btn-light">
            <Stop size={15} weight="fill" className="text-[#e5484d]" />
            <span>Stop</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onRun}
            onMouseEnter={(e) => e.currentTarget.classList.add('is-turning')}
            className="ps-btn ps-btn-primary ps-run"
          >
            <ArrowClockwise
              size={16}
              weight="bold"
              className="ps-run-icon"
              onAnimationEnd={(e) => e.currentTarget.closest('.ps-run')?.classList.remove('is-turning')}
            />
            <span>Run again</span>
          </button>
        )}
      </div>
    </header>
  )
}
