import { useMemo, useState } from 'react'
import { LazyMotion, domAnimation, m, useMotionValue, useMotionValueEvent, useSpring } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'

type TerminalPhase = 'boot' | 'install' | 'compile' | 'serve' | 'ready'

interface TerminalLine {
  phase: TerminalPhase
  at: number
  text: string
}

const terminalCue = defineCue('terminal.text', {
  boot: 0.06,
  install: 0.24,
  compile: 0.46,
  serve: 0.68,
  ready: 0.88,
} satisfies Record<TerminalPhase, number>)

const lines: TerminalLine[] = [
  { phase: 'boot', at: 0.06, text: '$ pnpm dev --filter playground' },
  { phase: 'boot', at: 0.14, text: 'loading workspace graph...' },
  { phase: 'install', at: 0.24, text: 'resolving motion-cues package' },
  { phase: 'install', at: 0.34, text: 'linking local library build' },
  { phase: 'compile', at: 0.46, text: 'compiling demo islands' },
  { phase: 'compile', at: 0.56, text: 'hydrating terminal stream' },
  { phase: 'serve', at: 0.68, text: 'serving /motion-cues/demos' },
  { phase: 'serve', at: 0.78, text: 'waiting for file changes' },
  { phase: 'ready', at: 0.88, text: 'ready in 428ms' },
]

function pct(value: number) {
  return `${Math.round(Math.max(0, Math.min(1, value)) * 100)}%`
}

export default function Terminal() {
  const progress = useMotionValue(0)
  const spring = useSpring(progress, { stiffness: 155, damping: 24, mass: 0.72 })
  const [springProgress, setSpringProgress] = useState(0)
  const [phase, setPhase] = useState<TerminalPhase>('boot')
  const { isPlaying, toggle, containerRef } = useAutoPlay(progress)

  useMountEffect(() => observeCue(spring, terminalCue, {
    onEnter: (key) => setPhase(key),
  }))

  useMotionValueEvent(spring, 'change', setSpringProgress)

  const visibleLines = useMemo(
    () => lines.filter((line) => springProgress >= line.at - 0.035),
    [springProgress],
  )
  const loadingWidth = pct(springProgress)

  return (
    <LazyMotion features={domAnimation}>
      <section ref={containerRef} className="terminal-stream-demo" aria-label="Terminal text loading demo">
        <m.div
          className="terminal-stream-demo__window"
          animate={{ y: phase === 'compile' ? [-1, 1, 0] : 0 }}
          transition={{ duration: 0.18, ease: 'easeOut' }}
        >
          <div className="terminal-stream-demo__scan" aria-hidden="true" />
          <div className="terminal-stream-demo__body">
            {visibleLines.map((line, index) => (
              <m.p
                key={line.text}
                className={line.phase === phase ? 'is-current' : ''}
                initial={{ opacity: 0, y: 12, filter: 'blur(2px)' }}
                animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
                transition={{ type: 'spring', stiffness: 360, damping: 34, mass: 0.8, delay: index * 0.018 }}
              >
                <span aria-hidden="true">›</span>{line.text}
              </m.p>
            ))}
            <m.p
              key={`loader-${phase}`}
              className="terminal-stream-demo__typing"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ duration: 0.12 }}
            >
              <span aria-hidden="true">›</span>loading<span className="terminal-stream-demo__dots">...</span>
            </m.p>
          </div>
          <div className="terminal-stream-demo__bar" aria-label={`Loading ${loadingWidth}`}>
            <m.i style={{ scaleX: spring }} />
          </div>
        </m.div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </section>
    </LazyMotion>
  )
}