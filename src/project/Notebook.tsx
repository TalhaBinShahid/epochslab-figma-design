import {
  ArrowsInLineVertical,
  ArrowsOutLineVertical,
  CheckCircle,
  Copy,
  Notebook as NotebookIcon,
  SealCheck,
  Terminal,
  WarningCircle,
  X,
} from '@phosphor-icons/react'
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react'
import NotebookCell, { type OutputSignal } from './Cell'
import { CELL_COUNT, PROJECT, STAGES, type LogLine } from './data'
import { IconButton, Spinner } from './ui'
import type { RunStatus, StageState } from './useRun'

export const SCROLL_ID = 'nb-scroll'

function jumpTo(id: string) {
  const scroller = document.getElementById(SCROLL_ID)
  const target = document.getElementById(id)
  if (!scroller || !target) return
  // offsetTop of nested headings is relative to the stage section, so measure against the scroller instead.
  const top = target.getBoundingClientRect().top - scroller.getBoundingClientRect().top + scroller.scrollTop
  scroller.scrollTo({ top: top - 20, behavior: 'smooth' })
}

export const jumpToStage = (index: number) => jumpTo(`stage-${index}`)
export const jumpToSection = (stage: number, section: number) => jumpTo(`sec-${stage}-${section}`)

function StageIcon({ state, index }: { state: StageState; index: number }) {
  if (state === 'running') return <Spinner />
  if (state === 'done') return <CheckCircle size={14} weight="fill" className="text-[#12b76a]" />
  if (state === 'stopped') return <WarningCircle size={14} weight="fill" className="text-[#dc6803]" />
  return <span className="grid size-3.5 place-items-center rounded-full ring-1 ring-line-strong font-mono text-[8.5px] text-ink-3">{index + 1}</span>
}

function StageTabs({ active, states }: { active: number; states: StageState[] }) {
  const listRef = useRef<HTMLDivElement>(null)
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([])

  useLayoutEffect(() => {
    const list = listRef.current
    const tab = tabRefs.current[active]
    if (!list || !tab) return
    const place = () => {
      list.style.setProperty('--ind-x', `${tab.offsetLeft}px`)
      list.style.setProperty('--ind-w', `${tab.offsetWidth}px`)
    }
    place()
    // Keep the active tab in view when the strip scrolls horizontally.
    const left = tab.offsetLeft - list.clientWidth / 2 + tab.offsetWidth / 2
    list.scrollTo({ left, behavior: 'smooth' })
    const observer = new ResizeObserver(place)
    observer.observe(list)
    return () => observer.disconnect()
  }, [active])

  return (
    <div ref={listRef} className="nb-tabs ps-scroll-x relative flex min-w-0 items-center gap-0.5" role="tablist" aria-label="Notebook stages">
      <span className="nb-tab-ind" aria-hidden="true" />
      {STAGES.map((s, i) => (
        <button
          key={s.id}
          ref={(el) => {
            tabRefs.current[i] = el
          }}
          type="button"
          role="tab"
          aria-selected={i === active}
          onClick={() => jumpToStage(i)}
          className={`nb-tab ${i === active ? 'is-active' : ''}`}
          data-state={states[i]}
        >
          <StageIcon state={states[i]} index={i} />
          {s.short}
        </button>
      ))}
    </div>
  )
}

function LogsDrawer({ open, logs, running, onClose }: { open: boolean; logs: LogLine[]; running: boolean; onClose: () => void }) {
  const bodyRef = useRef<HTMLDivElement>(null)
  const [copied, setCopied] = useState(false)

  useEffect(() => {
    const body = bodyRef.current
    if (body) body.scrollTo({ top: body.scrollHeight, behavior: open ? 'smooth' : 'auto' })
  }, [logs.length, open])

  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 1500)
    return () => window.clearTimeout(t)
  }, [copied])

  return (
    <div className="nb-logs" data-open={open} inert={!open} aria-label="Run logs" role="region">
      <div className="flex h-11 shrink-0 items-center gap-2.5 border-b border-white/10 pr-2 pl-4">
        <Terminal size={15} className="text-white/60" />
        <span className="text-[13px] font-medium text-white">Logs</span>
        {running ? (
          <span className="flex items-center gap-1.5 rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10.5px] text-white/80">
            <span className="live-dot" /> streaming
          </span>
        ) : (
          <span className="font-mono text-[11px] text-white/40">{logs.length} lines</span>
        )}
        <div className="ml-auto flex items-center gap-0.5">
          <IconButton
            label={copied ? 'Copied' : 'Copy logs'}
            tipSide="top"
            className="ps-icon-btn-dark"
            onClick={() => {
              navigator.clipboard?.writeText(logs.map((l) => `${l.t} ${l.text}`).join('\n')).catch(() => {})
              setCopied(true)
            }}
          >
            <span className="nb-swap" data-on={copied}>
              <Copy size={15} />
              <CheckCircle size={15} weight="fill" className="text-[#7d8cff]" />
            </span>
          </IconButton>
          <IconButton label="Close logs" kbd="L" tipSide="top" className="ps-icon-btn-dark" onClick={onClose}>
            <X size={15} />
          </IconButton>
        </div>
      </div>
      <div ref={bodyRef} className="ps-scroll-dark flex-1 overflow-y-auto px-4 py-3 font-mono text-[12px] leading-[1.75]">
        {logs.map((line, i) => (
          <div key={`${line.t}-${i}`} className="nb-log-line flex gap-4">
            <span className="shrink-0 text-white/30 tabular-nums">{line.t}</span>
            <span className={line.level === 'ok' ? 'text-[#7ce0b0]' : line.level === 'warn' ? 'text-[#fdc56b]' : 'text-white/75'}>{line.text}</span>
          </div>
        ))}
        {running && <span className="caret ml-0! bg-white/70!" />}
      </div>
    </div>
  )
}

type Props = {
  states: StageState[]
  status: RunStatus
  current: number
  logs: LogLine[]
  logsOpen: boolean
  onToggleLogs: () => void
  onActive?: (index: number) => void
}

export default function Notebook({ states, status, current, logs, logsOpen, onToggleLogs, onActive }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(0)
  const [signal, setSignal] = useState<OutputSignal>({ open: true, v: 0 })
  const [progress, setProgress] = useState(0)

  // Scroll spy: the stage whose header crosses the upper third becomes active.
  useEffect(() => {
    const root = scrollRef.current
    if (!root) return
    const sections = Array.from(root.querySelectorAll<HTMLElement>('[data-stage]'))
    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting)
        if (visible.length) setActive(Number((visible[0].target as HTMLElement).dataset.stage))
      },
      { root, rootMargin: '-12% 0px -78% 0px' },
    )
    sections.forEach((s) => observer.observe(s))

    const reveal = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          e.target.classList.add('is-in')
          reveal.unobserve(e.target)
        }
      },
      { root, rootMargin: '0px 0px -4% 0px', threshold: 0.02 },
    )
    root.querySelectorAll('.nb-reveal').forEach((el) => reveal.observe(el))

    let raf = 0
    const onScroll = () => {
      if (raf) return
      raf = requestAnimationFrame(() => {
        raf = 0
        const max = root.scrollHeight - root.clientHeight
        setProgress(max > 0 ? root.scrollTop / max : 0)
      })
    }
    root.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      observer.disconnect()
      reveal.disconnect()
      cancelAnimationFrame(raf)
      root.removeEventListener('scroll', onScroll)
    }
  }, [])

  useEffect(() => {
    onActive?.(active)
  }, [active, onActive])

  // While a run is live, follow the stage that's executing.
  useEffect(() => {
    if (status === 'running' && current < STAGES.length) jumpToStage(current)
  }, [status, current])

  const allOpen = signal.open

  return (
    <section className="ps-card relative flex h-full flex-col overflow-hidden" aria-label="Notebook">
      <div className="relative flex h-[52px] shrink-0 items-center gap-3 border-b border-line pr-2 pl-4">
        <h2 className="flex shrink-0 items-center gap-2 font-display text-[15px] font-medium tracking-[-0.015em]">
          <NotebookIcon size={17} weight="duotone" className="text-accent" />
          Notebook
          <span className="font-sans text-[12.5px] font-normal text-ink-3">{CELL_COUNT} cells</span>
        </h2>
        <span className="mx-1 hidden h-5 w-px bg-line md:block" aria-hidden="true" />
        <div className="hidden min-w-0 flex-1 md:flex">
          <StageTabs active={active} states={states} />
        </div>
        <div className="ml-auto flex shrink-0 items-center gap-0.5">
          <IconButton
            label={allOpen ? 'Collapse all outputs' : 'Expand all outputs'}
            onClick={() => setSignal((s) => ({ open: !s.open, v: s.v + 1 }))}
          >
            {allOpen ? <ArrowsInLineVertical size={17} /> : <ArrowsOutLineVertical size={17} />}
          </IconButton>
          <button type="button" onClick={onToggleLogs} data-active={logsOpen || undefined} aria-pressed={logsOpen} className="ps-logs-btn">
            <Terminal size={15} />
            Logs
            {status === 'running' && <span className="live-dot scale-75" aria-hidden="true" />}
          </button>
        </div>
        <span className="nb-progress" style={{ transform: `scaleX(${progress})` }} aria-hidden="true" />
      </div>

      <div
        ref={scrollRef}
        id={SCROLL_ID}
        className="ps-scroll relative flex-1 overflow-y-auto transition-[padding] duration-500 ease-expo"
        style={{ paddingBottom: logsOpen ? 280 : 0 }}
      >
        <div className="mx-auto max-w-[1320px] px-5 pt-8 pb-16 md:px-10 md:pt-10">
          {STAGES.map((stage, si) => {
            const state = states[si]
            return (
              <section key={stage.id} id={`stage-${si}`} data-stage={si} className={si > 0 ? 'mt-16' : ''} aria-labelledby={`stage-title-${si}`}>
                <div className="nb-reveal">
                  <div className="flex items-center gap-3">
                    <span className="rounded-md bg-accent-soft px-2 py-1 font-mono text-[11px] font-medium tracking-[0.06em] text-accent uppercase">
                      Stage {si + 1} of {STAGES.length}
                    </span>
                    <span className="flex items-center gap-1.5 font-mono text-[11px] text-ink-3">
                      {state === 'running' ? (
                        <>
                          <Spinner /> <span className="text-accent">Running</span>
                        </>
                      ) : state === 'queued' ? (
                        'Queued'
                      ) : state === 'stopped' ? (
                        <span className="text-[#b54708]">Stopped</span>
                      ) : (
                        `Done in ${stage.duration}`
                      )}
                    </span>
                  </div>
                  <h2 id={`stage-title-${si}`} className="mt-4 font-display text-[clamp(1.6rem,2.6vw,2rem)] leading-[1.1] font-medium tracking-[-0.03em]">
                    {stage.title}
                  </h2>
                  <p className="mt-2.5 max-w-[60ch] text-[15px] leading-[1.6] text-ink-2">{stage.text}</p>
                </div>

                {stage.sections.map((sec, k) => (
                  <Fragment key={sec.heading}>
                    <div id={`sec-${si}-${k}`} className="nb-reveal mt-9">
                      <h3 className="font-display text-[18px] font-medium tracking-[-0.02em]">{sec.heading}</h3>
                      {sec.text && <p className="mt-1.5 text-[14.5px] leading-[1.55] text-ink-2">{sec.text}</p>}
                    </div>
                    <div className="mt-4 space-y-4">
                      {sec.cells.map((c) => (
                        <NotebookCell key={c.id} cell={c} state={state} signal={signal} />
                      ))}
                    </div>
                  </Fragment>
                ))}
              </section>
            )
          })}

          <div className="nb-reveal mt-16 flex items-center gap-4">
            <span className="h-px flex-1 bg-line" />
            <span className="flex items-center gap-2 rounded-full bg-white px-3.5 py-1.5 text-[12.5px] text-ink-2 ring-1 ring-line">
              {status === 'completed' ? (
                <>
                  <SealCheck size={15} weight="fill" className="text-accent" /> Pipeline complete in {PROJECT.total}
                </>
              ) : status === 'running' ? (
                <>
                  <Spinner /> Running stage {current + 1} of {STAGES.length}
                </>
              ) : (
                <>
                  <WarningCircle size={15} weight="fill" className="text-[#dc6803]" /> Run stopped
                </>
              )}
            </span>
            <span className="h-px flex-1 bg-line" />
          </div>
        </div>
      </div>

      <LogsDrawer open={logsOpen} logs={logs} running={status === 'running'} onClose={onToggleLogs} />
    </section>
  )
}
