import { useState, useEffect } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'

const healthCue = defineCue('health', { full: 1, high: 0.75, medium: 0.5, low: 0.25, critical: 0.1 })

const SHIELD_CHUNKS = 5
const HEALTH_CHUNKS = 10

const statusColors: Record<string, string> = {
  full: '#e0e0e0',
  high: '#e0e0e0',
  medium: '#f59e0b',
  low: '#e63946',
  critical: '#e63946',
}

function chunkColor(v: number) {
  if (v <= 0.25) return '#e63946'
  if (v <= 0.5) return '#f59e0b'
  return '#e0e0e0'
}

function chunkProps(active: boolean, flash: boolean, v: number) {
  const base = active ? chunkColor(v) : '#1a1a1a'
  const opacity = flash ? 0.2 : 1
  return { background: base, opacity }
}

export default function HealthBar() {
  const progress = useMotionValue(1)
  const spring = useSpring(progress, { stiffness: 200, damping: 20 })
  const [activeCue, setActiveCue] = useState('full')
  const [progVal, setProgVal] = useState(1)
  const [prevVal, setPrevVal] = useState(1)
  const [flash, setFlash] = useState(false)

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress)

  useMountEffect(() => observeCue(spring, healthCue, { onEnter: (key) => setActiveCue(key) }))
  useMountEffect(() => spring.on('change', (v: number) => {
    setPrevVal(progVal)
    setProgVal(v)
  }))

  const prevChunkCount = Math.round(prevVal * HEALTH_CHUNKS)
  const currChunkCount = Math.round(progVal * HEALTH_CHUNKS)
  useEffect(() => {
    if (currChunkCount < prevChunkCount) {
      setFlash(true)
      const t = setTimeout(() => setFlash(false), 200)
      return () => clearTimeout(t)
    }
  }, [currChunkCount, prevChunkCount])

  const shieldPct = Math.round(progVal * 100)
  const healthPct = Math.round(progVal * 100)
  const isCritical = ['low', 'critical'].includes(activeCue)

  const sChunks = Array.from({ length: SHIELD_CHUNKS }, (_, i) => {
    const threshold = (i + 1) / SHIELD_CHUNKS
    return progVal >= threshold
  })
  const hChunks = Array.from({ length: HEALTH_CHUNKS }, (_, i) => {
    const threshold = (i + 1) / HEALTH_CHUNKS
    return progVal >= threshold
  })

  const pulseAnim = isCritical ? { opacity: [0.6, 1, 0.6] } : { opacity: 1 }
  const pulseTrans = isCritical ? { duration: 0.8, repeat: Infinity } : {}

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
        <div style={{
          transform: 'skewX(-8deg)',
          background: '#151515',
          border: '1px solid #2a2a2a',
          borderRadius: '2px',
          padding: '10px 16px',
          width: '300px',
        }}>
          <div style={{ transform: 'skewX(8deg)', display: 'flex', flexDirection: 'column', gap: '5px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{ color: '#00d4ff', fontSize: '12px', width: '14px', textAlign: 'center', flexShrink: 0 }}>◆</span>
              <div style={{ flex: 1, display: 'flex', gap: '2px', height: '14px' }}>
                {sChunks.map((active, i) => (
                  <m.div
                    key={`s${i}`}
                    style={{
                      flex: 1,
                      background: active ? '#00d4ff' : '#1f1f1f',
                      opacity: flash ? 0.3 : 1,
                    }}
                    animate={flash ? { scaleX: 0.85, scaleY: 0.85 } : { scaleX: 1, scaleY: 1 }}
                    transition={{ duration: 0.15 }}
                  />
                ))}
              </div>
              <span style={{
                color: '#00d4ff',
                fontFamily: "'Geist Mono', monospace",
                fontSize: '13px',
                fontWeight: 600,
                width: '32px',
                textAlign: 'right',
                flexShrink: 0,
              }}>
                {shieldPct}
              </span>
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <span style={{
                color: isCritical ? '#e63946' : '#e0e0e0',
                fontSize: '12px',
                width: '14px',
                textAlign: 'center',
                flexShrink: 0,
              }}>✚</span>
              <div style={{ flex: 1, display: 'flex', gap: '1px', height: '10px' }}>
                {hChunks.map((active, i) => (
                  <m.div
                    key={`h${i}`}
                    style={chunkProps(active, flash, progVal)}
                    animate={flash ? { scaleY: 0.7 } : {}}
                    transition={{ duration: 0.1 }}
                  />
                ))}
              </div>
              <m.span
                style={{
                  color: isCritical ? '#e63946' : '#e0e0e0',
                  fontFamily: "'Geist Mono', monospace",
                  fontSize: '13px',
                  fontWeight: 600,
                  width: '32px',
                  textAlign: 'right',
                  flexShrink: 0,
                }}
                animate={pulseAnim}
                transition={pulseTrans}
              >
                {healthPct}
              </m.span>
            </div>
          </div>
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(healthCue).map((key) => {
            const color = statusColors[key]
            return (
              <span key={key} style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '999px',
                background: activeCue === key ? color : 'transparent',
                color: activeCue === key ? '#000' : '#888',
                border: `1px solid ${activeCue === key ? color : '#333'}`,
                fontSize: '0.875rem',
                textTransform: 'capitalize',
              }}>
                {key}
              </span>
            )
          })}
        </div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
