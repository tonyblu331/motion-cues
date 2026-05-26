import { useMemo, useState } from 'react'
import {
  LazyMotion,
  domAnimation,
  m,
  useMotionValue,
  useMotionValueEvent,
  useSpring,
} from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'

type TerminalPass = 'receive' | 'resolve' | 'compose' | 'paint' | 'settle'
type CueDirection = 'ascending' | 'descending' | 'none'

interface CueContext {
  readonly progress: number
  readonly direction: CueDirection
}

interface TerminalLine {
  pass: TerminalPass
  at: number
  command: string
}

const terminalCue = defineCue('terminal.pass', {
  receive: 0.08,
  resolve: 0.28,
  compose: 0.48,
  paint: 0.68,
  settle: 0.86,
} satisfies Record<TerminalPass, number>)

const terminalLines: TerminalLine[] = [
  { pass: 'receive', at: 0.08, command: '$ motion-cues stream' },
  { pass: 'resolve', at: 0.28, command: 'cue threshold crossed' },
  { pass: 'compose', at: 0.48, command: 'spring value trails target' },
  { pass: 'paint', at: 0.68, command: 'line enters the buffer' },
  { pass: 'settle', at: 0.86, command: 'terminal rests' },
]

function pct(value: number) {
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`
}

function formatEvent(type: 'enter' | 'exit', pass: string, ctx: CueContext) {
  return `${type} ${pass} · ${ctx.direction} · ${pct(ctx.progress)}`
}

export default function Terminal() {
  const progress = useMotionValue(0)
  const spring = useSpring(progress, { stiffness: 170, damping: 22, mass: 0.7 })
  const [targetProgress, setTargetProgress] = useState(0)
  const [springProgress, setSpringProgress] = useState(0)
  const [activePass, setActivePass] = useState<TerminalPass | ''>('')
  const [lastEvent, setLastEvent] = useState('waiting')

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress)

  useMountEffect(() => observeCue(spring, terminalCue, {
    onEnter: (key, ctx) => {
      setActivePass(key)
      setLastEvent(formatEvent('enter', key, ctx))
    },
    onExit: (key, ctx) => {
      setActivePass((current) => (current === key ? '' : current))
      setLastEvent(formatEvent('exit', key, ctx))
    },
  }))

  useMotionValueEvent(progress, 'change', setTargetProgress)
  useMotionValueEvent(spring, 'change', setSpringProgress)

  const visibleLines = useMemo(
    () => terminalLines.filter((line, index) => index === 0 || springProgress >= line.at - 0.035),
    [springProgress],
  )

  const lag = Math.abs(targetProgress - springProgress)

  return (
    <LazyMotion features={domAnimation}>
      <section ref={containerRef} className="terminal-pass-demo" aria-label="Terminal pass demo">
        <m.div
          className="terminal-pass-demo__window"
          animate={{ y: lag > 0.06 ? -2 : 0 }}
          transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        >
          <header className="terminal-pass-demo__header">
            <span>terminal</span>
            <strong>{activePass || 'waiting'}</strong>
          </header>

          <ol className="terminal-pass-demo__stream">
            {terminalLines.map((line, index) => {
              const isVisible = visibleLines.includes(line)
              const isActive = activePass === line.pass
              const isPast = springProgress >= line.at

              return (
                <m.li
                  key={line.pass}
                  className={isActive ? 'is-active' : ''}
                  initial={false}
                  animate={{
                    opacity: isVisible ? 1 : 0,
                    x: isVisible ? 0 : -18,
                    y: isVisible ? 0 : 14,
                  }}
                  transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.8, delay: isVisible ? index * 0.025 : 0 }}
                  aria-hidden={!isVisible}
                >
                  <span className="terminal-pass-demo__index">{String(index + 1).padStart(2, '0')}</span>
                  <span className="terminal-pass-demo__command">{line.command}</span>
                  <span className="terminal-pass-demo__cursor">{isActive ? '▌' : isPast ? '·' : ''}</span>
                </m.li>
              )
            })}
          </ol>

          <footer className="terminal-pass-demo__footer">
            <span>{lastEvent}</span>
            <span>target {pct(targetProgress)} / spring {pct(springProgress)}</span>
          </footer>
        </m.div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </section>
    </LazyMotion>
  )
}
