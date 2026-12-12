import {
  ArrowDown,
  ArrowUp,
  ArrowUpRight,
  Check,
  CheckCircle,
  FileZip,
  Package,
  SealCheck,
  Sparkle,
} from '@phosphor-icons/react'
import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { LogoMark } from '../landing/Logo'
import { BUNDLE, SUGGESTIONS, type ThreadItem } from './data'
import { jumpToStage } from './Notebook'
import { CollapseButton, useFakeAction } from './ui'
import type { RunStatus } from './useRun'

function BundleCard({ time }: { time: string }) {
  const [state, run] = useFakeAction(1300, 2200)
  return (
    <div className="ag-bundle">
      <div className="flex items-start gap-3">
        <span className="ag-bundle-icon grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-white">
          <Package size={20} weight="duotone" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex items-center gap-2 font-display text-[15.5px] font-medium tracking-[-0.015em] text-ink">
            Model bundle ready
            <span className="font-sans text-[11px] font-normal text-ink-3">{time}</span>
          </p>
          <p className="mt-0.5 text-[13px] text-ink-2">Your model is packaged and ready to download.</p>
        </div>
      </div>

      <div className="mt-4 flex items-center gap-3 rounded-xl bg-subtle px-3 py-2.5">
        <FileZip size={18} weight="duotone" className="shrink-0 text-ink-2" />
        <span className="min-w-0 flex-1 truncate font-mono text-[12.5px] text-ink">{BUNDLE.name}</span>
        <span className="shrink-0 font-mono text-[11px] text-ink-3">
          {BUNDLE.files} files · {BUNDLE.size}
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-1.5">
        {BUNDLE.contents.map((f) => (
          <span key={f} className="rounded-md bg-white px-2 py-0.5 font-mono text-[11px] text-ink-2 ring-1 ring-line">
            {f}
          </span>
        ))}
        <span className="px-1 py-0.5 font-mono text-[11px] text-ink-3">+{BUNDLE.files - BUNDLE.contents.length}</span>
      </div>

      <ul className="mt-4 space-y-2">
        {BUNDLE.checks.map((c) => (
          <li key={c} className="flex items-start gap-2 text-[12.5px] leading-[1.45] text-ink-2">
            <CheckCircle size={15} weight="fill" className="mt-px shrink-0 text-[#12b76a]" />
            {c}
          </li>
        ))}
      </ul>

      <div className="mt-4 flex items-center gap-3 border-t border-line pt-4">
        <span className="text-[12px] text-ink-3">Saved with your project</span>
        <button type="button" onClick={run} data-state={state} className="ps-btn ps-btn-primary ag-dl-btn ml-auto">
          <span className="ag-dl-fill" aria-hidden="true" />
          {state === 'done' ? <Check size={15} weight="bold" /> : <ArrowDown size={15} weight="bold" className={state === 'busy' ? 'ag-dl-bounce' : ''} />}
          <span>{state === 'busy' ? 'Preparing' : state === 'done' ? 'Downloaded' : 'Download bundle'}</span>
        </button>
      </div>
    </div>
  )
}

function ThreadView({ item }: { item: ThreadItem }) {
  switch (item.kind) {
    case 'user':
      return (
        <div className="ag-in flex flex-col items-end">
          <p className="max-w-[88%] rounded-[18px] rounded-br-md bg-ink px-3.5 py-2.5 text-[13.5px] leading-[1.5] text-white">{item.text}</p>
          <span className="mt-1 mr-1 font-mono text-[10.5px] text-ink-3">{item.time}</span>
        </div>
      )
    case 'agent':
      return (
        <div className="ag-in flex gap-2.5">
          <span className="ag-avatar-sm" aria-hidden="true">
            <LogoMark size={14} />
          </span>
          <div className="min-w-0 flex-1 pt-0.5 text-[13.5px] leading-[1.55] text-ink">
            <p>{item.text}</p>
            {item.list && (
              <ol className="mt-2.5 flex flex-wrap gap-1.5">
                {item.list.map((l, i) => (
                  <li key={l} className="flex items-center gap-1.5 rounded-lg bg-subtle py-1 pr-2 pl-1.5 text-[12px] text-ink-2">
                    <span className="grid size-4 place-items-center rounded bg-white font-mono text-[9.5px] text-ink-3 ring-1 ring-line">{i + 1}</span>
                    {l}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      )
    case 'event':
      return (
        <button type="button" onClick={() => jumpToStage(item.stage)} className="ag-in ag-event group/ev" aria-label={`${item.title}. ${item.detail}. View in notebook`}>
          <span className="ag-event-dot">
            <Check size={10} weight="bold" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-ink">{item.title}</span>
              <span className="ml-auto font-mono text-[10.5px] text-ink-3 transition-opacity duration-300 group-hover/ev:opacity-0">{item.time}</span>
            </span>
            <span className="mt-0.5 block truncate text-[12px] text-ink-3">{item.detail}</span>
          </span>
          <span className="ag-event-go" aria-hidden="true">
            View <ArrowUpRight size={11} weight="bold" />
          </span>
        </button>
      )
    case 'approval':
      return (
        <div className="ag-in rounded-2xl bg-white p-3.5 ring-1 ring-line">
          <p className="flex items-center gap-2 text-[13px] font-medium text-ink">
            <Sparkle size={14} weight="fill" className="text-accent" />
            {item.question}
          </p>
          <ul className="mt-3 space-y-1.5" aria-label="Options">
            {item.options.map((o, i) => {
              const chosen = i === item.chosen
              return (
                <li
                  key={o.label}
                  className={`flex items-center gap-2.5 rounded-xl px-3 py-2 text-[12.5px] ${
                    chosen ? 'bg-accent-soft font-medium text-ink ring-1 ring-accent/40' : 'text-ink-3'
                  }`}
                >
                  <span className={`grid size-4 place-items-center rounded-full ${chosen ? 'bg-accent text-white' : 'ring-1 ring-line-strong'}`}>
                    {chosen && <Check size={9} weight="bold" />}
                  </span>
                  {o.label}
                  <span className="ml-auto font-mono text-[11px] tabular-nums">{o.score}</span>
                </li>
              )
            })}
          </ul>
          <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-ink-3">
            <SealCheck size={13} weight="fill" className="text-accent" /> Approved by you
          </p>
        </div>
      )
    case 'bundle':
      return (
        <div className="ag-in">
          <BundleCard time={item.time} />
        </div>
      )
    case 'divider':
      return (
        <div className="ag-in flex items-center gap-3 py-1">
          <span className="h-px flex-1 bg-line" />
          <span className="font-mono text-[10.5px] tracking-[0.05em] text-ink-3 uppercase">{item.label}</span>
          <span className="h-px flex-1 bg-line" />
        </div>
      )
    case 'typing':
      return (
        <div className="ag-in flex items-center gap-2.5" aria-label="Agent is typing">
          <span className="ag-avatar-sm" aria-hidden="true">
            <LogoMark size={14} />
          </span>
          <span className="ag-typing" aria-hidden="true">
            <span />
            <span />
            <span />
          </span>
        </div>
      )
  }
}

type Props = {
  thread: ThreadItem[]
  status: RunStatus
  onSend: (text: string) => void
  onCollapse: () => void
}

export default function AgentPanel({ thread, status, onSend, onCollapse }: Props) {
  const scrollRef = useRef<HTMLDivElement>(null)
  const areaRef = useRef<HTMLTextAreaElement>(null)
  const [value, setValue] = useState('')
  const running = status === 'running'
  const busy = thread[thread.length - 1]?.kind === 'typing'

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'smooth' })
  }, [thread.length])

  useEffect(() => {
    const el = scrollRef.current
    if (el) el.scrollTop = el.scrollHeight
  }, [])

  useEffect(() => {
    const area = areaRef.current
    if (!area) return
    area.style.height = 'auto'
    area.style.height = `${Math.min(area.scrollHeight, 140)}px`
  }, [value])

  const send = (text: string) => {
    const t = text.trim()
    if (!t || busy) return
    onSend(t)
    setValue('')
  }

  return (
    <section className="ps-card flex h-full flex-col overflow-hidden" aria-label="Agent">
      <div className="flex h-[60px] shrink-0 items-center gap-3 border-b border-line pr-2 pl-4">
        <span className="ag-avatar" data-running={running} aria-hidden="true">
          <LogoMark size={20} />
        </span>
        <div className="min-w-0">
          <h2 className="font-display text-[15px] leading-tight font-medium tracking-[-0.015em]">Agent</h2>
          <p className="truncate text-[12px] text-ink-3">Plans, runs and asks before big steps</p>
        </div>
        <span className="ml-auto flex items-center gap-1.5 rounded-full bg-[#ecfdf3] px-2.5 py-1 text-[11.5px] font-medium text-[#067647] ring-1 ring-[#abefc6]">
          <span className="relative size-1.5 rounded-full bg-[#12b76a]">
            <span className="absolute inset-0 animate-ping rounded-full bg-[#12b76a]/70" />
          </span>
          Live
        </span>
        <CollapseButton side="right" onClick={onCollapse} />
      </div>

      <div ref={scrollRef} className="ps-scroll flex-1 overflow-y-auto px-4 py-5" aria-live="polite">
        <div className="space-y-4">
          {thread.map((item) => (
            <ThreadView key={item.id} item={item} />
          ))}
        </div>
      </div>

      <div className="shrink-0 px-3 pt-2 pb-3">
        <div className={`ag-suggest ps-scroll-x ${value ? 'is-hidden' : ''}`}>
          {SUGGESTIONS.map((s, i) => (
            <button key={s.label} type="button" onClick={() => send(s.label)} disabled={busy} className="ag-chip" style={{ '--i': i } as CSSProperties}>
              {s.label}
            </button>
          ))}
        </div>
        <form
          className="ag-composer"
          onSubmit={(e) => {
            e.preventDefault()
            send(value)
          }}
        >
          <textarea
            ref={areaRef}
            rows={1}
            value={value}
            onChange={(e) => setValue(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
                e.preventDefault()
                send(value)
              }
            }}
            placeholder={running ? 'Ask while it runs...' : 'Message the agent...'}
            aria-label="Message the agent"
            className="ag-input ps-scroll"
          />
          <button type="submit" disabled={!value.trim() || busy} aria-label="Send message" className="ag-send">
            <ArrowUp size={16} weight="bold" />
          </button>
        </form>
        <p className="mt-2 px-1 text-[11px] text-ink-3">
          <kbd className="ps-kbd">Enter</kbd> to send, <kbd className="ps-kbd">Shift</kbd> + <kbd className="ps-kbd">Enter</kbd> for a new line
        </p>
      </div>
    </section>
  )
}
