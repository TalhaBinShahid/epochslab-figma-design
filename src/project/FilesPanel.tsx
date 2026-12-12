import { CheckCircle, Cube, Database, FileCsv, FolderDashed, Package, Plus, Stack, UploadSimple, WarningCircle } from '@phosphor-icons/react'
import { useEffect, useRef, useState, type CSSProperties, type DragEvent, type ReactNode } from 'react'
import { ARTIFACTS, DATASET, PROJECT } from './data'
import { CollapseButton, DownloadIcon, IconButton } from './ui'

type DatasetState = { phase: 'cleared' | 'uploading' | 'ready'; name: string; progress: number }

function SectionLabel({ icon, children, count }: { icon: ReactNode; children: ReactNode; count?: number }) {
  return (
    <h3 className="flex items-center gap-2 px-1 font-mono text-[11px] font-medium tracking-[0.06em] text-ink-3 uppercase">
      <span className="text-ink-3">{icon}</span>
      {children}
      {count !== undefined && <span className="ml-auto rounded-md bg-subtle px-1.5 py-px text-[10.5px] tracking-normal text-ink-2 tabular-nums">{count}</span>}
    </h3>
  )
}

function DatasetCard({ data, onPick }: { data: DatasetState; onPick: () => void }) {
  const ready = data.phase === 'ready'
  return (
    <div className={`ps-dataset mt-3 rounded-2xl bg-white p-3 ring-1 transition-shadow duration-500 ${ready ? 'ring-line' : 'ring-[#f5d9a8]'}`} data-phase={data.phase}>
      <div className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-[#ecfdf3] text-[#079455]">
          <FileCsv size={20} weight="duotone" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="truncate text-[13.5px] font-medium text-ink" title={data.name}>
            {data.name}
          </p>
          <p className="mt-0.5 text-[12px] text-ink-3">
            {DATASET.meta} · {DATASET.size}
          </p>
        </div>
      </div>

      {data.phase === 'cleared' && (
        <div className="rise-in mt-3 rounded-xl bg-[#fff8eb] p-2.5 text-[12px] text-[#93370d]">
          <p className="flex items-start gap-2 leading-[1.4]">
            <WarningCircle size={15} weight="fill" className="mt-px shrink-0 text-[#dc6803]" />
            <span>
              <span className="font-medium">Cleared by a restart.</span> Upload it again before the next run.
            </span>
          </p>
          <button type="button" onClick={onPick} className="ps-mini-btn mt-2.5 w-full justify-center">
            <UploadSimple size={13} weight="bold" /> Upload again
          </button>
        </div>
      )}

      {data.phase === 'uploading' && (
        <div className="rise-in mt-3" role="status">
          <div className="flex items-center justify-between font-mono text-[11px] text-ink-3">
            <span>Uploading</span>
            <span className="tabular-nums text-ink">{Math.round(data.progress * 100)}%</span>
          </div>
          <span className="mt-1.5 block h-1 overflow-hidden rounded-full bg-mist">
            <span className="block h-full origin-left rounded-full bg-accent transition-transform duration-200" style={{ transform: `scaleX(${data.progress})` }} />
          </span>
        </div>
      )}

      {ready && (
        <p className="rise-in mt-3 flex items-center gap-1.5 text-[12px] font-medium text-[#067647]">
          <CheckCircle size={15} weight="fill" /> Ready for the next run
        </p>
      )}
    </div>
  )
}

export default function FilesPanel({ running, onCollapse }: { running: boolean; onCollapse: () => void }) {
  const inputRef = useRef<HTMLInputElement>(null)
  const [dragging, setDragging] = useState(false)
  const [dataset, setDataset] = useState<DatasetState>({ phase: 'cleared', name: DATASET.name, progress: 0 })
  const rafRef = useRef(0)

  useEffect(() => () => cancelAnimationFrame(rafRef.current), [])

  // Uploads are simulated in this mock: a short eased progress, then ready.
  const upload = (name: string) => {
    cancelAnimationFrame(rafRef.current)
    const start = performance.now()
    const tick = (now: number) => {
      const t = Math.min(1, (now - start) / 1500)
      const eased = 1 - Math.pow(1 - t, 2)
      setDataset({ phase: t < 1 ? 'uploading' : 'ready', name, progress: eased })
      if (t < 1) rafRef.current = requestAnimationFrame(tick)
    }
    rafRef.current = requestAnimationFrame(tick)
  }

  const onDrop = (event: DragEvent) => {
    event.preventDefault()
    setDragging(false)
    const file = event.dataTransfer.files[0]
    if (file) upload(file.name)
  }

  return (
    <div
      className="ps-card relative flex h-full flex-col overflow-hidden"
      onDragOver={(e) => {
        e.preventDefault()
        setDragging(true)
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) setDragging(false)
      }}
      onDrop={onDrop}
    >
      <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-line pr-2 pl-4">
        <h2 className="font-display text-[15px] font-medium tracking-[-0.015em]">Files</h2>
        <div className="flex items-center gap-0.5">
          <IconButton label="Upload a file" onClick={() => inputRef.current?.click()}>
            <Plus size={16} />
          </IconButton>
          <CollapseButton side="left" onClick={onCollapse} />
        </div>
        <input
          ref={inputRef}
          type="file"
          accept=".csv,.tsv,.json,.parquet,.xlsx"
          className="sr-only"
          tabIndex={-1}
          onChange={(e) => {
            const file = e.target.files?.[0]
            if (file) upload(file.name)
            e.target.value = ''
          }}
        />
      </div>

      <div className="ps-scroll flex-1 overflow-y-auto px-3 py-4">
        <section className="ps-stagger" style={{ '--i': 0 } as CSSProperties}>
          <SectionLabel icon={<Database size={13} weight="bold" />}>Dataset</SectionLabel>
          <DatasetCard data={dataset} onPick={() => inputRef.current?.click()} />
        </section>

        <section className="ps-stagger mt-7" style={{ '--i': 1 } as CSSProperties}>
          <SectionLabel icon={<Stack size={13} weight="bold" />} count={ARTIFACTS.length}>
            Artifacts
          </SectionLabel>
          <ul className="mt-2 space-y-0.5">
            {ARTIFACTS.map((a) => {
              const bundle = a.kind === 'bundle'
              return (
                <li key={a.id} className="ps-row group">
                  <span
                    className={`grid size-9 shrink-0 place-items-center rounded-xl transition-transform duration-500 ease-expo group-hover:scale-105 ${
                      bundle ? 'bg-accent text-white shadow-[0_6px_14px_-6px_rgb(48_72_255/0.7)]' : 'bg-accent-soft text-accent'
                    }`}
                  >
                    {bundle ? <Package size={17} weight="duotone" /> : <Cube size={17} weight="duotone" />}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-[13.5px] font-medium text-ink">{a.name}</p>
                    <p className="mt-0.5 truncate text-[12px] text-ink-3">
                      {bundle && running ? (
                        <span key="up" className="rise-in inline-flex items-center gap-1.5 text-accent">
                          <span className="live-dot scale-75" /> Updates after export
                        </span>
                      ) : (
                        `${a.note} · ${a.size}`
                      )}
                    </p>
                  </div>
                  <DownloadIcon label={a.name} />
                </li>
              )
            })}
          </ul>
        </section>

        <section className="ps-stagger mt-7" style={{ '--i': 2 } as CSSProperties}>
          <SectionLabel icon={<FolderDashed size={13} weight="bold" />}>Files</SectionLabel>
          <div className="mt-3 flex flex-col items-center rounded-2xl border border-dashed border-line-strong px-5 py-6 text-center">
            <span className="ps-empty-icon grid size-10 place-items-center rounded-xl bg-subtle text-ink-3">
              <FolderDashed size={20} weight="duotone" />
            </span>
            <p className="mt-3 text-[12.5px] leading-[1.5] text-ink-3">Your dataset and everything the pipeline writes show up here.</p>
          </div>
        </section>
      </div>

      <div className="flex shrink-0 items-center gap-2.5 border-t border-line px-4 py-3 text-[12.5px]">
        <span className={`relative size-2 rounded-full ${running ? 'bg-accent' : 'bg-[#12b76a]'}`}>
          {running && <span className="absolute inset-0 animate-ping rounded-full bg-accent/60" />}
        </span>
        <span className="font-medium text-ink">{PROJECT.compute}</span>
        <span className="ml-auto font-mono text-[11px] text-ink-3">{running ? 'Busy' : 'Idle'}</span>
      </div>

      <div className={`ps-drop ${dragging ? 'is-on' : ''}`} aria-hidden={!dragging}>
        <span className="grid size-12 place-items-center rounded-2xl bg-accent text-white shadow-[0_12px_24px_-10px_rgb(48_72_255/0.8)]">
          <UploadSimple size={22} weight="bold" />
        </span>
        <p className="mt-3 font-display text-[16px] font-medium text-ink">Drop to upload</p>
        <p className="mt-1 text-[12.5px] text-ink-3">CSV, JSON, Parquet or Excel</p>
      </div>
    </div>
  )
}
