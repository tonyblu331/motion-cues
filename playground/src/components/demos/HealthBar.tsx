import { useState, useEffect, useRef } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'

const healthCue = defineCue('health', { full: 1, high: 0.67, medium: 0.34, low: 0.15, critical: 0.02 })

const heartData = [
  { id: 0, threshold: 0.67 },
  { id: 1, threshold: 0.34 },
  { id: 2, threshold: 0.01 },
]

const HEART_PATH = 'M12,21.35 C6.5,16.5 2,12.3 2,8.5 C2,5.4 4.4,3 7.5,3 C9.2,3 10.9,3.8 12,5 C13.1,3.8 14.8,3 16.5,3 C19.6,3 22,5.4 22,8.5 C22,12.3 17.5,16.5 12,21.35 Z'

interface Particle {
  id: number
  dx: number
  dy: number
  r: number
}

export default function HealthBar() {
  const progress = useMotionValue(1)
  const spring = useSpring(progress, { stiffness: 160, damping: 24 })
  const [activeCue, setActiveCue] = useState('full')
  const [progVal, setProgVal] = useState(1)
  const [particles, setParticles] = useState<Particle[]>([])
  const [dead, setDead] = useState<Set<number>>(new Set())

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress)
  const pidRef = useRef(0)
  const prevActiveRef = useRef<Set<number>>(new Set([0, 1, 2]))

  useMountEffect(() => observeCue(spring, healthCue, { onEnter: (key) => setActiveCue(key) }))
  useMountEffect(() => spring.on('change', (v: number) => setProgVal(v)))

  const isCritical = activeCue === 'critical' || activeCue === 'low'

  useEffect(() => {
    const nowActive = new Set(heartData.filter(h => progVal >= h.threshold).map(h => h.id))
    const prevActive = prevActiveRef.current
    for (const id of heartData.map(h => h.id)) {
      if (prevActive.has(id) && !nowActive.has(id)) {
        setDead(prev => new Set(prev).add(id))
        const newPs: Particle[] = []
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.6
          const d = 25 + Math.random() * 50
          newPs.push({ id: pidRef.current++, dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: 1.5 + Math.random() * 3 })
        }
        setParticles(prev => [...prev, ...newPs])
        setTimeout(() => setParticles(prev => prev.slice(newPs.length * -1)), 500)
      }
    }
    prevActiveRef.current = nowActive
  }, [progVal])

  const shieldColor = activeCue === 'full' || activeCue === 'high' ? '#00d4ff'
    : activeCue === 'medium' ? '#0891b2'
    : '#1a3a4a'
  const shieldPct = Math.round(progVal * 100)
  const healthPct = Math.round(progVal * 100)

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
        {/* Outer gradient border (shield) */}
        <div style={{
          padding: '3px', borderRadius: '4px',
          background: `linear-gradient(135deg, ${shieldColor} 0%, ${shieldColor}44 50%, ${shieldColor}11 100%)`,
          transition: 'background 0.3s',
          boxShadow: activeCue !== 'critical' ? `0 0 10px ${shieldColor}33` : 'none',
          width: '320px',
        }}>
          {/* Parallelogram panel */}
          <div style={{
            transform: 'skewX(-8deg)',
            background: '#0d0d0d',
            borderRadius: '2px',
            padding: '14px 18px',
            position: 'relative',
          }}>
            <div style={{ transform: 'skewX(8deg)' }}>
              {/* Status row */}
              <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '10px', fontFamily: "'Geist Mono', monospace", fontSize: '10px', letterSpacing: '0.05em' }}>
                <span style={{ color: shieldColor }}>◆ SHIELD {shieldPct}</span>
                <span style={{ color: isCritical ? '#dc2626' : '#e0e0e0' }}>HP {healthPct}</span>
              </div>

              {/* Hearts row */}
              <div style={{ display: 'flex', justifyContent: 'center', gap: '14px', position: 'relative', minHeight: 52, alignItems: 'center' }}>
                {heartData.map((h) => {
                  const active = progVal >= h.threshold
                  const fill = dead.has(h.id) ? '#1a1a1a' : isCritical ? '#dc2626' : activeCue === 'medium' ? '#f59e0b' : '#e0e0e0'
                  const stroke = dead.has(h.id) ? '#2a2a2a' : fill
                  return (
                    <m.svg
                      key={h.id}
                      width="36"
                      height="36"
                      viewBox="0 0 24 24"
                      animate={dead.has(h.id) ? { scale: [1.15, 0], opacity: [1, 0] } : active ? { scale: [1, 1.08, 1] } : { scale: 0, opacity: 0.15 }}
                      transition={dead.has(h.id) ? { duration: 0.35, ease: 'easeOut' } : active ? { duration: 0.8, repeat: Infinity, ease: 'easeInOut' } : {}}
                      style={{ filter: active && !dead.has(h.id) ? (isCritical ? 'drop-shadow(0 0 6px rgba(220,38,38,0.6))' : 'drop-shadow(0 0 4px rgba(0,0,0,0.2))') : undefined }}
                    >
                      <defs>
                        <linearGradient id={`hg${h.id}`}>
                          <stop offset="0%" stopColor={fill} stopOpacity="1" />
                          <stop offset="100%" stopColor={fill} stopOpacity="0.6" />
                        </linearGradient>
                      </defs>
                      <path d={HEART_PATH} fill={`url(#hg${h.id})`} stroke={stroke} strokeWidth="0.3" opacity={dead.has(h.id) ? 0 : 1} />
                      {active && !dead.has(h.id) && (
                        <path d={HEART_PATH} fill="rgba(255,255,255,0.12)" transform="scale(0.65) translate(6, 3)" />
                      )}
                    </m.svg>
                  )
                })}

                {/* Particles */}
                {particles.map((p) => (
                  <m.div
                    key={p.id}
                    initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
                    animate={{ x: p.dx * 1.8, y: p.dy * 1.8, opacity: 0, scale: 0 }}
                    transition={{ duration: 0.4, ease: 'easeOut' }}
                    style={{
                      position: 'absolute', left: '50%', top: '50%',
                      width: p.r * 2, height: p.r * 2, borderRadius: '50%',
                      background: '#f43f5e', marginLeft: -p.r, marginTop: -p.r,
                      pointerEvents: 'none',
                    }}
                  />
                ))}
              </div>

              {/* Blood vignette */}
              {isCritical && (
                <div style={{
                  position: 'absolute', inset: 0, borderRadius: '2px', pointerEvents: 'none',
                  background: 'radial-gradient(ellipse at center, transparent 50%, rgba(220,38,38,0.18) 100%)',
                }} />
              )}
            </div>
          </div>
        </div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
