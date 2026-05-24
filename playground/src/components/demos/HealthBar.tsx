import { useState, useEffect, useRef } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'

const healthCue = defineCue('health', { full: 1, high: 0.67, medium: 0.34, low: 0.15, critical: 0.02 })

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
  const shieldColor = activeCue === 'full' || activeCue === 'high' ? '#00d4ff'
    : activeCue === 'medium' ? '#0891b2' : '#1a3a4a'

  const heartThresholds = [0.67, 0.34, 0.01]
  const heartActive = heartThresholds.map(t => progVal >= t)

  useEffect(() => {
    for (let i = 0; i < 3; i++) {
      if (prevActiveRef.current.has(i) && !heartActive[i]) {
        setDead(prev => new Set(prev).add(i))
        const newPs: Particle[] = []
        for (let j = 0; j < 12; j++) {
          const a = (j / 12) * Math.PI * 2 + (Math.random() - 0.5) * 0.6
          const d = 25 + Math.random() * 50
          newPs.push({ id: pidRef.current++, dx: Math.cos(a) * d, dy: Math.sin(a) * d, r: 1.5 + Math.random() * 3 })
        }
        setParticles(prev => [...prev, ...newPs])
        setTimeout(() => setParticles(prev => prev.slice(newPs.length * -1)), 500)
      }
    }
    prevActiveRef.current = new Set(heartActive.flatMap((a, i) => a ? [i] : []))
  }, [progVal])

  const hColor = (idx: number) => {
    if (dead.has(idx)) return '#1a1a1a'
    if (activeCue === 'critical' || activeCue === 'low') return '#dc2626'
    if (activeCue === 'medium' && idx < 2) return '#f59e0b'
    return '#e0e0e0'
  }
  const barColor = isCritical ? '#dc2626' : activeCue === 'medium' ? '#f59e0b' : '#e0e0e0'
  const pct = Math.round(progVal * 100)

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
        <div style={{
          padding: '3px', borderRadius: '4px',
          background: `linear-gradient(135deg, ${shieldColor} 0%, ${shieldColor}44 50%, ${shieldColor}11 100%)`,
          transition: 'background 0.3s',
          boxShadow: activeCue !== 'critical' ? `0 0 12px ${shieldColor}33` : 'none',
          width: '100%', maxWidth: '580px',
        }}>
          <div style={{
            transform: 'skewX(-8deg)', background: '#0a0a0a', borderRadius: '2px',
            height: '210px', position: 'relative', overflow: 'hidden',
          }}>
            <div style={{ transform: 'skewX(8deg)', height: '100%', position: 'relative' }}>
              {isCritical && (
                <div style={{
                  position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 2,
                  background: 'radial-gradient(ellipse at center, transparent 40%, rgba(220,38,38,0.25) 100%)',
                }} />
              )}

              {/* Top-left: hearts */}
              <div style={{
                position: 'absolute', top: '14px', left: '16px', zIndex: 1,
                display: 'flex', gap: '6px', alignItems: 'center',
              }}>
                {[0, 1, 2].map((i) => {
                  const active = heartActive[i]
                  const d = dead.has(i)
                  const col = hColor(i)
                  return (
                    <m.svg
                      key={i}
                      width="28" height="28" viewBox="0 0 24 24"
                      animate={d ? { scale: [1.2, 0], opacity: [1, 0] } : active ? { scale: [1, 1.1, 1] } : { scale: 0, opacity: 0.1 }}
                      transition={d ? { duration: 0.35, ease: 'easeOut' } : active ? { duration: 0.7, repeat: Infinity, ease: 'easeInOut' } : {}}
                      style={{ filter: active && !d ? (isCritical ? 'drop-shadow(0 0 5px rgba(220,38,38,0.7))' : undefined) : undefined }}
                    >
                      <defs>
                        <linearGradient id={`hg${i}`}>
                          <stop offset="0%" stopColor={col} />
                          <stop offset="100%" stopColor={col} stopOpacity="0.5" />
                        </linearGradient>
                      </defs>
                      <path d={HEART_PATH} fill={d ? '#1a1a1a' : `url(#hg${i})`} stroke={d ? '#2a2a2a' : col} strokeWidth="0.4" opacity={d ? 0.2 : 1} />
                      {active && !d && <path d={HEART_PATH} fill="rgba(255,255,255,0.15)" transform="scale(0.65) translate(6, 3)" />}
                    </m.svg>
                  )
                })}
              </div>

              {/* Top-right: shield */}
              <div style={{
                position: 'absolute', top: '16px', right: '18px', zIndex: 1,
                fontFamily: "'Geist Mono', monospace", fontSize: '10px', letterSpacing: '0.05em',
                color: shieldColor,
              }}>
                ◆ SHIELD {pct}
              </div>

              {/* Bottom: health bar */}
              <div style={{
                position: 'absolute', bottom: '16px', left: '14px', right: '14px', zIndex: 1,
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '4px', fontFamily: "'Geist Mono', monospace", fontSize: '10px' }}>
                  <span style={{ color: barColor }}>HP</span>
                  <span style={{ color: barColor }}>{pct}</span>
                </div>
                <div style={{ height: '20px', background: '#111', borderRadius: '2px', position: 'relative', overflow: 'hidden' }}>
                  <m.div
                    style={{
                      height: '100%', borderRadius: '2px',
                      background: `linear-gradient(90deg, ${barColor} 0%, ${barColor}cc 60%, ${barColor}88 100%)`,
                      boxShadow: isCritical ? `inset 0 0 8px ${barColor}44, 0 0 6px ${barColor}33` : `inset 0 0 4px ${barColor}22`,
                    }}
                    animate={{ width: `${pct}%` }}
                    transition={{ duration: 0.1, ease: 'easeOut' }}
                  >
                    <div style={{ height: '7px', background: 'rgba(255,255,255,0.1)', borderRadius: '2px 2px 0 0', margin: '0 2px' }} />
                  </m.div>
                  <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none', display: 'flex' }}>
                    {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => (
                      <div key={i} style={{ flex: 1, borderRight: '1px solid rgba(0,0,0,0.25)' }} />
                    ))}
                  </div>
                </div>
              </div>

              {/* Particle overlay over hearts */}
              {particles.map((p) => (
                <m.div
                  key={p.id}
                  initial={{ x: 60, y: 30, opacity: 1, scale: 1 }}
                  animate={{ x: 60 + p.dx, y: 30 + p.dy, opacity: 0, scale: 0 }}
                  transition={{ duration: 0.4, ease: 'easeOut' }}
                  style={{
                    position: 'absolute', pointerEvents: 'none',
                    width: p.r * 2, height: p.r * 2, borderRadius: '50%',
                    background: '#f43f5e', marginLeft: -p.r, marginTop: -p.r,
                    zIndex: 3,
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
