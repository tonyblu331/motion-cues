import { useState } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'
import CueReadout, { cueItemsFromSchema } from './CueReadout'

const terminalCue = defineCue('terminal', { init: 0, loading: 0.2, processing: 0.5, complete: 0.8 })

const lines = [
  { cue: 'init', text: '$ initializing system...' },
  { cue: 'loading', text: '> Loading modules... done' },
  { cue: 'processing', text: '> Processing data... done' },
  { cue: 'complete', text: '✓ System ready.' },
]

export default function Terminal() {
  const progress = useMotionValue(0)
  const spring = useSpring(progress, { stiffness: 200, damping: 20 })
  const [activeCue, setActiveCue] = useState('')
  const [completed, setCompleted] = useState(new Set<string>())

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress)

  useMountEffect(() => observeCue(spring, terminalCue, {
    onEnter: (key) => {
      setActiveCue(key)
      setCompleted((prev) => new Set(prev).add(key))
    },
  }))

  const statusColors: Record<string, string> = {
    init: '#888',
    loading: '#f59e0b',
    processing: '#10b981',
    complete: '#10b981',
  }

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
        <div style={{
          background: '#1a1a1a', borderRadius: '8px', padding: '1.25rem',
          fontFamily: "'Geist Mono', 'Courier New', monospace", fontSize: '0.875rem',
          minHeight: '180px', width: '100%', display: 'flex', flexDirection: 'column',
        }}>
          <div style={{ flex: 1 }}>
            {lines.map((line) => {
              const isActive = activeCue === line.cue
              const done = completed.has(line.cue)
              return (
                <div
                  key={line.cue}
                  style={{
                    color: done ? '#10b981' : isActive ? '#f59e0b' : '#555',
                    marginBottom: '0.5rem',
                    opacity: done || isActive ? 1 : 0.25,
                    transition: 'color 0.3s, opacity 0.3s',
                  }}
                >
                  {line.text}
                </div>
              )
            })}
          </div>
          <div style={{
            marginTop: 'auto', paddingTop: '0.75rem',
            borderTop: '1px solid #222',
            fontSize: '0.7rem', color: statusColors[activeCue] || '#555',
            fontStyle: 'italic',
          }}>
            {activeCue ? `▸ state: ${activeCue}` : '▸ waiting...'}
          </div>
        </div>

        <CueReadout title="Terminal cue map" cues={cueItemsFromSchema(terminalCue.schema, statusColors)} active={activeCue} progress={progress} />
        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
