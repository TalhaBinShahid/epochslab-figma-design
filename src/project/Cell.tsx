import { CaretRight, Check, CheckCircle, Copy, PencilSimple, TerminalWindow, Trophy } from '@phosphor-icons/react'
import { memo, useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import type { Cell, Output } from './data'
import { highlightLine } from './highlight'
import { IconButton, Spinner } from './ui'
import type { StageState } from './useRun'

export type OutputSignal = { open: boolean; v: number }

function TextOut({ text }: { text: string }) {
  return <pre className="nb-pre">{text}</pre>
}

function TableOut({ columns, rows }: { columns: string[]; rows: (string | number)[][] }) {
  return (
    <div className="overflow-x-auto rounded-xl ring-1 ring-line">
      <table className="w-full border-collapse font-mono text-[12.5px]">
        <thead>
          <tr className="bg-subtle text-left text-ink-3">
            {columns.map((c, i) => (
              <th key={i} className={`px-3 py-2 font-medium ${i > 0 && typeof rows[0][i] === 'number' ? 'text-right' : ''}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row, r) => (
            <tr key={r} className="border-t border-line transition-colors hover:bg-accent-soft/50">
              {row.map((v, i) => (
                <td
                  key={i}
                  className={`px-3 py-1.5 whitespace-nowrap ${i === 0 && columns[0] === '' ? 'text-ink-3' : 'text-ink'} ${typeof v === 'number' && i > 0 ? 'text-right tabular-nums' : ''} ${
                    v === 'malignant' ? 'text-[#c01048]' : ''
                  }`}
                >
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

function BarsOut({ title, items, format }: { title: string; items: { label: string; value: number }[]; format: 'pct' | 'num' }) {
  const max = Math.max(...items.map((i) => i.value))
  const min = format === 'pct' ? Math.min(...items.map((i) => i.value)) - 0.03 : 0
  return (
    <figure>
      <figcaption className="mb-3 font-mono text-[11px] tracking-[0.04em] text-ink-3 uppercase">{title}</figcaption>
      <ul className="space-y-2">
        {items.map((item, i) => {
          const best = item.value === max
          const width = (item.value - min) / (max - min)
          return (
            <li key={item.label} className="grid grid-cols-[minmax(0,10.5rem)_1fr_3.5rem] items-center gap-3 text-[12.5px]">
              <span className={`truncate ${best ? 'font-medium text-ink' : 'text-ink-2'}`}>{item.label}</span>
              <span className="relative h-6 overflow-hidden rounded-md bg-subtle">
                <span
                  className={`nb-bar absolute inset-y-0 left-0 rounded-md ${best ? 'bg-accent' : 'bg-accent-tint'}`}
                  style={{ width: `${Math.max(4, width * 100)}%`, '--d': `${i * 70}ms` } as CSSProperties}
                />
                {best && <Trophy size={13} weight="fill" className="absolute top-1/2 left-2 -translate-y-1/2 text-white" />}
              </span>
              <span className={`text-right font-mono tabular-nums ${best ? 'text-ink' : 'text-ink-3'}`}>
                {format === 'pct' ? `${(item.value * 100).toFixed(1)}%` : item.value.toFixed(3)}
              </span>
            </li>
          )
        })}
      </ul>
    </figure>
  )
}

function MetricsOut({ items }: { items: { label: string; value: string }[] }) {
  return (
    <dl className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
      {items.map((m, i) => (
        <div key={m.label} className="nb-metric rounded-xl bg-subtle px-3.5 py-3" style={{ '--d': `${i * 60}ms` } as CSSProperties}>
          <dt className="font-mono text-[10.5px] tracking-[0.05em] text-ink-3 uppercase">{m.label}</dt>
          <dd className="mt-1.5 font-display text-[24px] leading-none font-medium tracking-[-0.03em] text-ink tabular-nums">{m.value}</dd>
        </div>
      ))}
    </dl>
  )
}

function MatrixOut({ labels, values, caption }: { labels: string[]; values: number[][]; caption: string }) {
  const max = Math.max(...values.flat())
  return (
    <figure className="flex flex-wrap items-center gap-6">
      <div className="grid grid-cols-[auto_repeat(2,5.5rem)] gap-1.5 text-[12px]">
        <span />
        {labels.map((l) => (
          <span key={l} className="pb-1 text-center font-mono text-[11px] text-ink-3">
            {l}
          </span>
        ))}
        {values.map((row, r) => (
          <div key={r} className="contents">
            <span className="flex items-center pr-2 font-mono text-[11px] text-ink-3">{labels[r]}</span>
            {row.map((v, c) => {
              const hit = r === c
              const strength = v / max
              return (
                <span
                  key={c}
                  className="grid h-14 place-items-center rounded-xl font-display text-[20px] font-medium tabular-nums"
                  style={{
                    background: hit ? `rgb(48 72 255 / ${0.25 + strength * 0.75})` : v > 0 ? 'rgb(240 68 56 / 0.12)' : 'var(--color-subtle)',
                    color: hit && strength > 0.4 ? '#fff' : hit ? 'var(--color-ink)' : '#b42318',
                  }}
                >
                  {v}
                </span>
              )
            })}
          </div>
        ))}
      </div>
      <figcaption className="max-w-[14rem] text-[12.5px] leading-[1.5] text-ink-3">
        {caption}. 111 of 114 correct.
      </figcaption>
    </figure>
  )
}

function OutputView({ output }: { output: Output }) {
  switch (output.kind) {
    case 'text':
      return <TextOut text={output.text} />
    case 'table':
      return <TableOut columns={output.columns} rows={output.rows} />
    case 'bars':
      return <BarsOut title={output.title} items={output.items} format={output.format} />
    case 'metrics':
      return <MetricsOut items={output.items} />
    case 'matrix':
      return <MatrixOut labels={output.labels} values={output.values} caption={output.caption} />
  }
}

type Props = { cell: Cell; state: StageState; signal: OutputSignal }

function NotebookCell({ cell, state, signal }: Props) {
  const [open, setOpen] = useState(true)
  const [code, setCode] = useState(cell.code)
  const [editing, setEditing] = useState(false)
  const [draft, setDraft] = useState(code)
  const [copied, setCopied] = useState(false)
  const areaRef = useRef<HTMLTextAreaElement>(null)
  const lines = useMemo(() => code.split('\n').map(highlightLine), [code])

  useEffect(() => {
    if (signal.v) setOpen(signal.open)
  }, [signal])

  useEffect(() => {
    if (!copied) return
    const t = window.setTimeout(() => setCopied(false), 1600)
    return () => window.clearTimeout(t)
  }, [copied])

  useEffect(() => {
    const area = areaRef.current
    if (!editing || !area) return
    area.focus()
    area.style.height = 'auto'
    area.style.height = `${area.scrollHeight}px`
  }, [editing, draft])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(code)
    } catch {
      /* Clipboard can be blocked in embedded previews; the feedback still confirms the intent. */
    }
    setCopied(true)
  }

  const save = () => {
    setCode(draft.replace(/\s+$/, ''))
    setEditing(false)
  }

  const running = state === 'running'
  const queued = state === 'queued'

  return (
    <article className="nb-cell nb-reveal group/cell" data-state={state} aria-label={`Cell ${cell.n}`}>
      {running && <span className="nb-run-bar" aria-hidden="true" />}
      <header className="flex h-11 items-center gap-2.5 border-b border-line pr-2 pl-3.5">
        <span className="rounded-md bg-subtle px-1.5 py-0.5 font-mono text-[11.5px] text-ink-2">
          In [{queued || running ? ' ' : cell.n}]
        </span>
        <span className="text-[12.5px] text-ink-3">Python</span>
        <span className="ml-1 flex items-center gap-1.5 font-mono text-[11px]">
          {running ? (
            <span className="flex items-center gap-1.5 text-accent">
              <Spinner /> Running
            </span>
          ) : queued ? (
            <span className="text-ink-3">Queued</span>
          ) : state === 'stopped' ? (
            <span className="text-[#b54708]">Stopped</span>
          ) : (
            <span className="flex items-center gap-1 text-ink-3">
              <CheckCircle size={13} weight="fill" className="text-[#12b76a]" /> {cell.duration}
            </span>
          )}
        </span>
        <div className="ml-auto flex items-center gap-0.5 opacity-60 transition-opacity duration-300 group-hover/cell:opacity-100 group-focus-within/cell:opacity-100">
          <IconButton label={copied ? 'Copied' : 'Copy code'} onClick={copy} className="size-8!">
            <span className="nb-swap" data-on={copied}>
              <Copy size={15} />
              <Check size={15} weight="bold" className="text-[#079455]" />
            </span>
          </IconButton>
          <IconButton
            label={editing ? 'Editing' : 'Edit cell'}
            active={editing}
            onClick={() => {
              setDraft(code)
              setEditing(true)
            }}
            className="size-8!"
          >
            <PencilSimple size={15} />
          </IconButton>
        </div>
      </header>

      {editing ? (
        <div className="bg-[#fbfbfd] p-3">
          <textarea
            ref={areaRef}
            value={draft}
            spellCheck={false}
            aria-label={`Edit code for cell ${cell.n}`}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Escape') setEditing(false)
              if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) save()
              if (e.key === 'Tab') {
                e.preventDefault()
                const el = e.currentTarget
                const { selectionStart: s, selectionEnd: end } = el
                setDraft(draft.slice(0, s) + '    ' + draft.slice(end))
                requestAnimationFrame(() => el.setSelectionRange(s + 4, s + 4))
              }
            }}
            className="nb-editor"
          />
          <div className="mt-2 flex items-center justify-end gap-2">
            <span className="mr-auto font-mono text-[11px] text-ink-3">Ctrl/Cmd + Enter to save, Esc to cancel</span>
            <button type="button" onClick={() => setEditing(false)} className="ps-btn ps-btn-light ps-btn-xs">
              Cancel
            </button>
            <button type="button" onClick={save} className="ps-btn ps-btn-primary ps-btn-xs">
              Save
            </button>
          </div>
        </div>
      ) : (
        <div className="nb-code">
          <pre className="min-w-max py-3">
            {lines.map((tokens, i) => (
              <div key={i} className="nb-line">
                <span className="nb-ln">{i + 1}</span>
                <code>
                  {tokens.map((t, j) =>
                    t.cls ? (
                      <span key={j} className={t.cls}>
                        {t.text}
                      </span>
                    ) : (
                      t.text
                    ),
                  )}
                  {tokens.length === 0 && ' '}
                </code>
              </div>
            ))}
          </pre>
        </div>
      )}

      <div className="border-t border-line">
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-expanded={open}
          className="flex w-full items-center gap-2 px-3.5 py-2.5 text-left text-[12.5px] text-ink-2 transition-colors hover:bg-subtle/60"
        >
          <CaretRight size={12} weight="bold" className={`text-ink-3 transition-transform duration-500 ease-expo ${open ? 'rotate-90' : ''}`} />
          <TerminalWindow size={14} className="text-ink-3" />
          Output <span className="font-mono text-[11px] text-ink-3">({cell.outputs.length})</span>
          {queued && <span className="ml-auto font-mono text-[11px] text-ink-3">from the last run</span>}
        </button>
        <div className="nb-collapse" data-open={open}>
          <div className="min-h-0 overflow-hidden">
            {running ? (
              <div className="space-y-2 px-4 pt-1 pb-4" aria-label="Waiting for output">
                <span className="nb-skel w-3/4" />
                <span className="nb-skel w-1/2" />
              </div>
            ) : (
              <div className="nb-outputs space-y-3 px-4 pt-1 pb-4">
                {cell.outputs.map((o, i) => (
                  <OutputView key={i} output={o} />
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </article>
  )
}

export default memo(NotebookCell)
