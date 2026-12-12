import { LogoMark } from '../landing/Logo'

type Props = { show: boolean; running: boolean; unread: number; lifted: boolean; onOpen: () => void }

/** Floating launcher shown while the agent panel is collapsed. */
export default function AgentFab({ show, running, unread, lifted, onOpen }: Props) {
  return (
    <button
      type="button"
      onClick={onOpen}
      className="ag-fab"
      data-show={show}
      data-lifted={lifted || undefined}
      tabIndex={show ? 0 : -1}
      aria-hidden={!show}
      aria-label={unread ? `Open agent, ${unread} new` : 'Open agent'}
    >
      <span className="ag-avatar ag-fab-avatar" data-running={running}>
        <LogoMark size={18} />
      </span>
      <span className="flex flex-col items-start leading-tight">
        <span className="text-[13.5px] font-medium">Agent</span>
        <span className="text-[11px] text-white/55">{running ? 'Running now' : 'Ask anything'}</span>
      </span>
      {unread > 0 && (
        <span key={unread} className="ag-fab-badge">
          {unread}
        </span>
      )}
    </button>
  )
}
