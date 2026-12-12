import { CheckCircle, WarningCircle } from '@phosphor-icons/react'
import type { CSSProperties } from 'react'
import { STAGES } from './data'
import { jumpToSection, jumpToStage } from './Notebook'
import { CollapseButton, Spinner } from './ui'
import type { StageState } from './useRun'

type Props = { active: number; states: StageState[]; onCollapse: () => void }

/** Colab-style table of contents: stages and their sections, tracking the notebook scroll. */
export default function ContentsPanel({ active, states, onCollapse }: Props) {
  return (
    <div className="ps-card flex h-full flex-col overflow-hidden">
      <div className="flex h-[52px] shrink-0 items-center justify-between border-b border-line pr-2 pl-4">
        <h2 className="flex items-baseline gap-2 font-display text-[15px] font-medium tracking-[-0.015em]">
          Contents
          <span className="font-sans text-[12px] font-normal text-ink-3">{STAGES.length} stages</span>
        </h2>
        <CollapseButton side="left" onClick={onCollapse} />
      </div>

      <nav aria-label="Notebook contents" className="ps-scroll flex-1 overflow-y-auto px-2 py-3">
        <ol className="space-y-1">
          {STAGES.map((stage, si) => {
            const st = states[si]
            const on = si === active
            return (
              <li key={stage.id} className="ps-stagger" style={{ '--i': si } as CSSProperties}>
                <button type="button" onClick={() => jumpToStage(si)} className="toc-stage" data-active={on || undefined} aria-current={on ? 'location' : undefined}>
                  <span className="toc-num">
                    {st === 'running' ? (
                      <Spinner />
                    ) : st === 'stopped' ? (
                      <WarningCircle size={14} weight="fill" className="text-[#dc6803]" />
                    ) : st === 'done' && !on ? (
                      <CheckCircle size={14} weight="fill" className="text-[#12b76a]" />
                    ) : (
                      String(si + 1).padStart(2, '0')
                    )}
                  </span>
                  <span className="min-w-0 flex-1 truncate">{stage.title}</span>
                  <span className="font-mono text-[10.5px] font-normal text-ink-3">{st === 'done' ? stage.duration : st}</span>
                </button>
                <div className="nb-collapse" data-open={on}>
                  <div className="min-h-0 overflow-hidden">
                    <ul className="toc-sections">
                      {stage.sections.map((sec, k) => (
                        <li key={sec.heading}>
                          <button type="button" onClick={() => jumpToSection(si, k)} className="toc-sec">
                            {sec.heading}
                          </button>
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              </li>
            )
          })}
        </ol>
      </nav>
    </div>
  )
}
