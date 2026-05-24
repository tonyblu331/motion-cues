import { useState, useEffect, useMemo } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'

const healthCue = defineCue('health', { full: 1, high: 0.7, medium: 0.45, low: 0.2, critical: 0.08 })

const SHIELD_CHUNKS = 5
const HEALTH_CHUNKS = 10

const statusColors: Record<string, string> = {
  full: '#e0e0e0',
  high: '#a3e635',
  medium: '#f59e0b',
  low: '#f43f5e',
  critical: '#dc2626',
}

export default function HealthBar() {
  const progress = useMotionValue(1)
  const spring = useSpring(progress, { stiffness: 180, damping: 22 })
  const [activeCue, setActiveCue] = useState('full')
  const [progVal, setProgVal] = useState(1)
  const [prevVal, setPrevVal] = useState(1)
  const [flash, setFlash] = useState(false)

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress)

  useMountEffect(() => observeCue(spring, healthCue, { onEnter: (key) => setActiveCue(key) }))
  useMountEffect(() => spring.on('change', (v: number) => {
    setPrevVal((p) => { setProgVal(v); return p })
    setProgVal(v)
  }))

  useEffect(() => {
    if (progVal < prevVal) {
      setFlash(true)
      const t = setTimeout(() => setFlash(false), 180)
      return () => clearTimeout(t)
    }
  }, [progVal, prevVal])

  const isCritical = activeCue === 'critical' || activeCue === 'low'
  const isPeak = activeCue === 'full' || activeCue === 'high'

  const shieldPct = Math.round(progVal * 100)
  const healthPct = Math.round(progVal * 100)
  const healthColor = isCritical ? '#dc2626' : activeCue === 'medium' ? '#f59e0b' : '#e0e0e0'

  const sChunks = useMemo(() =>
    Array.from({ length: SHIELD_CHUNKS }, (_, i) => {
      const threshold = (i + 1) / SHIELD_CHUNKS
      return progVal >= threshold
    }), [progVal])

  const hChunks = useMemo(() =>
    Array.from({ length: HEALTH_CHUNKS }, (_, i) => {
      const threshold = (i + 1) / HEALTH_CHUNKS
      return progVal >= threshold
    }), [progVal])

  const heartScale = isCritical ? [1, 1.15, 1] : [1, 1.04, 1]
  const heartDur = isCritical ? 0.35 : 0.8
  const shieldGlow = isPeak ? '0 0 6px rgba(0,212,255,0.3)' : 'none'

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
        <div style={{
          transform: 'skewX(-8deg)',
          background: '#151515',
          border: '1px solid #2a2a2a',
          borderRadius: '2px',
          padding: '10px 16px',
          width: '300px',
          position: 'relative',
        }}>
          <div style={{ transform: 'skewX(8deg)', display: 'flex', flexDirection: 'column', gap: '5px' }}>
            {/* Shield bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <m.span
                style={{ color: '#00d4ff', fontSize: '13px', width: '16px', textAlign: 'center', flexShrink: 0, filter: shieldGlow }}
                animate={{ scale: [1, 1.12, 1] }}
                transition={{ duration: 1.2, repeat: Infinity, ease: 'easeInOut' }}
              >◆</m.span>
              <div style={{ flex: 1, display: 'flex', gap: '2px', height: '14px' }}>
                {sChunks.map((active, i) => (
                  <m.div
                    key={`s${i}`}
                    style={{
                      flex: 1,
                      background: active ? '#00d4ff' : '#1f1f1f',
                      boxShadow: active ? 'inset 0 0 3px rgba(0,212,255,0.4)' : 'none',
                    }}
                    animate={flash ? { scaleX: 0.85, scaleY: 0.8 } : { scaleX: 1, scaleY: 1 }}
                    transition={{ duration: 0.12 }}
                  />
                ))}
              </div>
              <m.span style={{
                color: '#00d4ff', fontFamily: "'Geist Mono', monospace",
                fontSize: '13px', fontWeight: 600, width: '32px', textAlign: 'right', flexShrink: 0,
              }}>
                {shieldPct}
              </m.span>
            </div>

            {/* Health bar */}
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
              <m.span
                style={{
                  color: healthColor, fontSize: '14px', width: '16px', textAlign: 'center', flexShrink: 0,
                  filter: isCritical ? 'drop-shadow(0 0 4px rgba(220,38,38,0.6))' : 'none',
                }}
                animate={{ scale: heartScale }}
                transition={{ duration: heartDur, repeat: Infinity, ease: 'easeInOut' }}
              >♥</m.span>
              <div style={{ flex: 1, display: 'flex', gap: '1px', height: '10px' }}>
                {hChunks.map((active, i) => (
                  <m.div
                    key={`h${i}`}
                    style={{
                      flex: 1,
                      background: active ? healthColor : '#1a1a1a',
                      boxShadow: active && isCritical ? 'inset 0 0 2px rgba(220,38,38,0.5)' : 'none',
                    }}
                    animate={flash && active ? { scaleY: 0.6 } : {}}
                    transition={{ duration: 0.08 }}
                  />
                ))}
              </div>
              <m.span
                style={{
                  color: healthColor, fontFamily: "'Geist Mono', monospace",
                  fontSize: '13px', fontWeight: 600, width: '32px', textAlign: 'right', flexShrink: 0,
                }}
                animate={isCritical ? { opacity: [0.5, 1, 0.5] } : { opacity: 1 }}
                transition={isCritical ? { duration: 0.5, repeat: Infinity } : {}}
              >
                {healthPct}
              </m.span>
            </div>
          </div>

          {/* Screen-edge blood vignette at critical */}
          {isCritical && (
            <div style={{
              position: 'absolute', inset: 0, borderRadius: '2px', pointerEvents: 'none',
              background: 'radial-gradient(ellipse at center, transparent 40%, rgba(220,38,38,0.15) 100%)',
            }} />
          )}
        </div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
