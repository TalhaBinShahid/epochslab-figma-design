import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import AgentFab from './AgentFab'
import AgentPanel from './AgentPanel'
import ContentsPanel from './ContentsPanel'
import { DEFAULT_REPLY, LOGS, PROJECT, STAGE_EVENTS, STAGES, SUGGESTIONS, THREAD, type LogLine, type ThreadItem } from './data'
import FilesPanel from './FilesPanel'
import Notebook from './Notebook'
import Rail, { type LeftView } from './Rail'
import TopBar from './TopBar'
import { nowStamp, nowTime, useMediaQuery } from './ui'
import useRun from './useRun'

let uid = 0
const id = () => `n${++uid}`

export default function ProjectScreen() {
  const desktop = useMediaQuery('(min-width: 1024px)')
  const [leftView, setLeftView] = useState<LeftView | null>(() => (window.matchMedia('(min-width: 1280px)').matches ? 'files' : null))
  const lastView = useRef<LeftView>('files')
  const [activeStage, setActiveStage] = useState(0)
  const left = leftView !== null
  const [right, setRight] = useState(() => window.matchMedia('(min-width: 1024px)').matches)
  const [name, setName] = useState(PROJECT.name)
  const [thread, setThread] = useState<ThreadItem[]>(THREAD)
  const [logs, setLogs] = useState<LogLine[]>(LOGS)
  const [logsOpen, setLogsOpen] = useState(false)
  const runCount = useRef(1)
  const replyTimer = useRef(0)

  const log = (level: LogLine['level'], text: string) => setLogs((l) => [...l, { t: nowStamp(), level, text }])
  const post = (...items: ThreadItem[]) => setThread((t) => [...t.filter((i) => i.kind !== 'typing'), ...items])

  const run = useRun({
    onStart: () => {
      runCount.current += 1
      post(
        { id: id(), kind: 'divider', label: `Run ${runCount.current} · ${nowTime()}` },
        { id: id(), kind: 'agent', text: `Re-running all ${STAGES.length} stages on ${PROJECT.compute}. I'll reuse your model approval.` },
      )
      log('info', `Run ${runCount.current} requested on ${PROJECT.compute}`)
      log('info', `Stage 1/${STAGES.length} ${STAGES[0].title.toLowerCase()}`)
    },
    onStageDone: (i) => {
      post({ id: id(), kind: 'event', stage: i, time: nowTime(), ...STAGE_EVENTS[i] })
      log('ok', STAGE_EVENTS[i].detail)
      if (i + 1 < STAGES.length) log('info', `Stage ${i + 2}/${STAGES.length} ${STAGES[i + 1].title.toLowerCase()}`)
    },
    onFinish: () => {
      post({ id: id(), kind: 'agent', text: 'All done. The new bundle replaced the previous one and passed the smoke test again.' })
      log('ok', 'Pipeline complete')
    },
    onStop: (i) => {
      const stage = STAGES[Math.min(i, STAGES.length - 1)]
      post({ id: id(), kind: 'agent', text: `Stopped during ${stage.title.toLowerCase()}. Results from earlier stages are still saved.` })
      log('warn', `Run stopped by you during ${stage.title.toLowerCase()}`)
    },
  })

  const onSend = useCallback((text: string) => {
    setThread((t) => [...t, { id: id(), kind: 'user', text, time: nowTime() }, { id: 'typing', kind: 'typing' }])
    const reply = SUGGESTIONS.find((s) => s.label === text)?.reply ?? DEFAULT_REPLY
    window.clearTimeout(replyTimer.current)
    replyTimer.current = window.setTimeout(() => {
      setThread((t) => [...t.filter((i) => i.kind !== 'typing'), { id: id(), kind: 'agent', text: reply }])
    }, 1100 + Math.min(1400, reply.length * 6))
  }, [])

  useEffect(() => () => window.clearTimeout(replyTimer.current), [])

  // On small screens the side panels are overlays, so only one is open at a time.
  const selectView = useCallback(
    (view: LeftView) => {
      setLeftView((v) => (v === view ? null : view))
      lastView.current = view
      if (!desktop) setRight(false)
    },
    [desktop],
  )
  const toggleLeft = useCallback(() => {
    setLeftView((v) => (v ? null : lastView.current))
    if (!desktop) setRight(false)
  }, [desktop])
  const toggleRight = useCallback(() => {
    setRight((v) => !v)
    if (!desktop) setLeftView(null)
  }, [desktop])
  const collapseLeft = useCallback(() => setLeftView(null), [])
  const collapseRight = useCallback(() => setRight(false), [])

  // Count agent messages that arrive while the panel is collapsed.
  const visibleCount = thread.filter((i) => i.kind !== 'typing').length
  const [seen, setSeen] = useState(visibleCount)
  useEffect(() => {
    if (right) setSeen(visibleCount)
  }, [right, visibleCount])
  const unread = right ? 0 : Math.max(0, visibleCount - seen)

  useEffect(() => {
    if (!desktop) {
      setLeftView(null)
      setRight(false)
    }
  }, [desktop])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const target = e.target instanceof Element ? e.target : null
      if (target?.closest('input, textarea, select, [contenteditable]') || e.metaKey || e.ctrlKey || e.altKey) return
      if (e.key === '[') toggleLeft()
      else if (e.key === ']') toggleRight()
      else if (e.key.toLowerCase() === 'l') setLogsOpen((o) => !o)
      else if (e.key === 'Escape' && !desktop) {
        setLeftView(null)
        setRight(false)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [toggleLeft, toggleRight, desktop])

  useEffect(() => {
    document.title = `${name} · EpochsLab`
  }, [name])

  const running = run.status === 'running'

  return (
    <div className="ps flex h-dvh flex-col overflow-hidden bg-subtle text-ink">
      <TopBar
        name={name}
        onRename={setName}
        status={run.status}
        current={run.current}
        states={run.states}
        onRun={run.start}
        onStop={run.stop}
      />

      <div
        className="ps-grid relative min-h-0 flex-1 pr-2 pb-2"
        style={{ '--ps-l': left && desktop ? '304px' : '0px', '--ps-r': right && desktop ? '412px' : '0px' } as CSSProperties}
      >
        <Rail view={leftView} onSelect={selectView} />

        <aside className="ps-side ps-left ps-enter" data-open={left} inert={!left} aria-label="Side panel" style={{ '--d': '60ms' } as CSSProperties}>
          <div className="ps-side-inner">
            <div key={leftView ?? lastView.current} className="h-full ps-view">
              {(leftView ?? lastView.current) === 'files' ? (
                <FilesPanel running={running} onCollapse={collapseLeft} />
              ) : (
                <ContentsPanel active={activeStage} states={run.states} onCollapse={collapseLeft} />
              )}
            </div>
          </div>
        </aside>

        <main className="ps-enter min-w-0" style={{ '--d': '120ms' } as CSSProperties}>
          <Notebook
            states={run.states}
            status={run.status}
            current={run.current}
            logs={logs}
            logsOpen={logsOpen}
            onToggleLogs={() => setLogsOpen((o) => !o)}
            onActive={setActiveStage}
          />
        </main>

        <aside className="ps-side ps-right ps-enter" data-open={right} inert={!right} aria-label="Agent" style={{ '--d': '180ms' } as CSSProperties}>
          <div className="ps-side-inner">
            <AgentPanel thread={thread} status={run.status} onSend={onSend} onCollapse={collapseRight} />
          </div>
        </aside>

        {!desktop && (
          <button
            type="button"
            aria-label="Close panel"
            className={`ps-scrim ${left || right ? 'is-on' : ''}`}
            tabIndex={left || right ? 0 : -1}
            onClick={() => {
              setLeftView(null)
              setRight(false)
            }}
          />
        )}
      </div>

      <AgentFab show={!right} running={running} unread={unread} lifted={logsOpen} onOpen={toggleRight} />
    </div>
  )
}
