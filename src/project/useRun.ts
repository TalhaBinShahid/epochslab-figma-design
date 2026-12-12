import { useCallback, useEffect, useRef, useState } from 'react'
import { STAGES } from './data'

export type StageState = 'done' | 'running' | 'queued' | 'stopped'
export type RunStatus = 'completed' | 'running' | 'stopped'

type Handlers = {
  onStart?: () => void
  onStageDone?: (index: number) => void
  onFinish?: () => void
  onStop?: (index: number) => void
}

// Simulated stage lengths in ms; long enough to watch, short enough not to bore.
const PACE = [1400, 2600, 3000, 3400, 2000, 2400]

/** Drives a pretend re-run so the screen can show its running states. */
export default function useRun(handlers: Handlers) {
  const [status, setStatus] = useState<RunStatus>('completed')
  const [current, setCurrent] = useState(STAGES.length)
  const ref = useRef(handlers)
  ref.current = handlers
  const currentRef = useRef(current)
  currentRef.current = current

  useEffect(() => {
    if (status !== 'running') return
    if (current >= STAGES.length) {
      setStatus('completed')
      ref.current.onFinish?.()
      return
    }
    const timer = window.setTimeout(() => {
      ref.current.onStageDone?.(current)
      setCurrent((c) => c + 1)
    }, PACE[current] ?? 2000)
    return () => window.clearTimeout(timer)
  }, [status, current])

  const start = useCallback(() => {
    setCurrent(0)
    setStatus('running')
    ref.current.onStart?.()
  }, [])

  const stop = useCallback(() => {
    setStatus('stopped')
    ref.current.onStop?.(currentRef.current)
  }, [])

  const states: StageState[] = STAGES.map((_, i) => {
    if (status === 'completed') return 'done'
    if (i < current) return 'done'
    if (i === current) return status === 'running' ? 'running' : 'stopped'
    return 'queued'
  })

  return { status, current, states, start, stop }
}
