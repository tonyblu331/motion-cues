import { useEffect, useId, useMemo, useRef, useState, type CSSProperties } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'
import CueReadout, { cueItemsFromSchema } from './CueReadout'

const healthCue = defineCue('health', { critical: 0.02, low: 0.15, medium: 0.34, high: 0.67, full: 1 })

const HEART_PATH = 'M12,21.35 C6.5,16.5 2,12.3 2,8.5 C2,5.4 4.4,3 7.5,3 C9.2,3 10.9,3.8 12,5 C13.1,3.8 14.8,3 16.5,3 C19.6,3 22,5.4 22,8.5 C22,12.3 17.5,16.5 12,21.35 Z'
const HEART_THRESHOLDS = [0.67, 0.34, 0.08]
const SEGMENTS = 14

type HealthStatus = 'full' | 'high' | 'medium' | 'low' | 'critical'

const statusMeta: Record<HealthStatus, { label: string; accent: string; fill: string; text: string }> = {
  full: { label: 'FULL SYNC', accent: '#f4f4f4', fill: '#f4f4f4', text: '#050505' },
  high: { label: 'STABLE', accent: '#00d4ff', fill: '#dff8ff', text: '#001015' },
  medium: { label: 'ARMOR CRACK', accent: '#ffb020', fill: '#ffb020', text: '#160d00' },
  low: { label: 'DANGER', accent: '#ff5d2f', fill: '#ff5d2f', text: '#190500' },
  critical: { label: 'CRITICAL', accent: '#ff2d55', fill: '#ff2d55', text: '#190008' },
}
const cueColors: Record<HealthStatus, string> = {
  critical: '#ff2d55',
  low: '#ff5d2f',
  medium: '#ffb020',
  high: '#00d4ff',
  full: '#f4f4f4',
}

function clampHealth(value: number) {
  return Math.max(0, Math.min(1, value))
}

function getHealthStatus(value: number): HealthStatus {
  if (value >= 0.96) return 'full'
  if (value >= 0.67) return 'high'
  if (value >= 0.34) return 'medium'
  if (value >= 0.15) return 'low'
  return 'critical'
}

export default function HealthBar() {
  const progress = useMotionValue(1)
  const spring = useSpring(progress, { stiffness: 150, damping: 24 })
  const [progVal, setProgVal] = useState(1)
  const [lastCue, setLastCue] = useState('enter:full')
  const [impact, setImpact] = useState(false)
  const previousChunkRef = useRef(SEGMENTS)
  const gradientPrefix = useId().replace(/:/g, '')

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress, { duration: 5600, from: 1, to: 0.02 })

  useMountEffect(() => observeCue(spring, healthCue, {
    onEnter: (key) => setLastCue(`enter:${key}`),
    onExit: (key) => setLastCue(`exit:${key}`),
  }))

  useMountEffect(() => spring.on('change', (v: number) => setProgVal(clampHealth(v))))

  const healthPct = Math.round(progVal * 100)
  const status = getHealthStatus(progVal)
  const meta = statusMeta[status]
  const activeHearts = HEART_THRESHOLDS.map((threshold) => progVal >= threshold)
  const chunkCount = Math.ceil(progVal * SEGMENTS)

  useEffect(() => {
    if (chunkCount < previousChunkRef.current) setImpact(true)
    previousChunkRef.current = chunkCount
  }, [chunkCount])

  useEffect(() => {
    if (!impact) return
    const timeout = window.setTimeout(() => setImpact(false), 180)
    return () => window.clearTimeout(timeout)
  }, [impact])

  const segments = useMemo(() => Array.from({ length: SEGMENTS }, (_, index) => index < chunkCount), [chunkCount])
  const hudVars = {
    '--health-accent': meta.accent,
    '--health-fill': meta.fill,
    '--health-chip-text': meta.text,
  } as CSSProperties

  return (
    <LazyMotion features={domAnimation}>
      <style>{`
        .mc-health-demo {
          width: min(100%, 430px);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 16px;
          box-sizing: border-box;
        }

        .mc-health-hud {
          position: relative;
          width: 100%;
          box-sizing: border-box;
          isolation: isolate;
          overflow: hidden;
          border: 1px solid var(--nd-border-visible);
          border-radius: 0;
          clip-path: polygon(7% 0, 100% 0, 93% 100%, 0 100%);
          background:
            linear-gradient(180deg, rgba(255,255,255,.08), transparent 32%),
            radial-gradient(circle at 18% 18%, color-mix(in srgb, var(--health-accent), transparent 78%), transparent 34%),
            #070707;
          box-shadow:
            0 0 0 1px rgba(255,255,255,.03) inset,
            0 22px 60px rgba(0,0,0,.38),
            0 0 32px color-mix(in srgb, var(--health-accent), transparent 88%);
        }

        .mc-health-hud::before {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          z-index: -1;
          background:
            radial-gradient(circle at 1px 1px, rgba(255,255,255,.09) 1px, transparent 0) 0 0 / 16px 16px,
            linear-gradient(90deg, transparent 0 48%, rgba(255,255,255,.035) 49% 51%, transparent 52% 100%);
          opacity: .55;
          animation: mcHealthGridDrift 1.8s linear infinite;
        }

        .mc-health-hud::after {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          background: linear-gradient(180deg, transparent 0 49%, rgba(255,255,255,.045) 50%, transparent 51% 100%) 0 0 / 100% 9px;
          mix-blend-mode: screen;
          opacity: .26;
        }

        .mc-health-topbar {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 30px 10px 36px;
          border-bottom: 1px solid rgba(255,255,255,.07);
        }

        .mc-health-label,
        .mc-health-cue,
        .mc-health-readout,
        .mc-health-side-label,
        .mc-health-status-chip {
          font-family: 'Space Mono', 'Geist Mono', monospace;
          text-transform: uppercase;
        }

        .mc-health-label {
          display: block;
          color: var(--nd-text-disabled);
          font-size: 9px;
          letter-spacing: .14em;
          line-height: 1;
        }

        .mc-health-cue {
          display: block;
          margin-top: 5px;
          color: var(--health-accent);
          font-size: 11px;
          letter-spacing: .08em;
        }

        .mc-health-status-chip {
          flex: 0 0 auto;
          clip-path: polygon(12% 0, 100% 0, 88% 100%, 0 100%);
          border: 1px solid color-mix(in srgb, var(--health-accent), transparent 45%);
          background: var(--health-fill);
          color: var(--health-chip-text);
          padding: 7px 14px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .09em;
          box-shadow: 0 0 18px color-mix(in srgb, var(--health-accent), transparent 72%);
        }

        .mc-health-screen {
          position: relative;
          z-index: 1;
          min-height: 218px;
          padding: 16px 30px 16px 34px;
          box-sizing: border-box;
        }

        .mc-health-hearts {
          position: absolute;
          top: 16px;
          left: 34px;
          display: flex;
          gap: 7px;
          z-index: 2;
        }

        .mc-health-heart {
          display: block;
          overflow: visible;
        }

        .mc-health-readout {
          position: absolute;
          top: 18px;
          right: 30px;
          z-index: 2;
          color: var(--health-accent);
          font-size: 30px;
          font-weight: 700;
          line-height: .9;
          letter-spacing: -.08em;
          text-shadow: 0 0 18px color-mix(in srgb, var(--health-accent), transparent 66%);
        }

        .mc-health-readout small {
          margin-left: 3px;
          color: var(--nd-text-disabled);
          font-size: 10px;
          letter-spacing: .08em;
        }

        .mc-health-reticle {
          position: absolute;
          inset: 56px 46px 74px;
          display: grid;
          place-items: center;
          border: 1px solid color-mix(in srgb, var(--health-accent), transparent 76%);
          border-radius: 999px;
          background: radial-gradient(circle, color-mix(in srgb, var(--health-accent), transparent 84%) 0 18%, transparent 19% 100%);
          animation: mcHealthReticleSweep 2.3s ease-in-out infinite;
        }

        .mc-health-reticle::before,
        .mc-health-reticle::after {
          content: '';
          position: absolute;
          inset: 16px;
          border-radius: inherit;
          border: 1px dashed color-mix(in srgb, var(--health-accent), transparent 68%);
        }

        .mc-health-reticle::after {
          inset: 36px;
          border-style: solid;
          opacity: .42;
        }

        .mc-health-core {
          width: clamp(44px, 18vw, 72px);
          height: clamp(44px, 18vw, 72px);
          border-radius: 50%;
          background:
            radial-gradient(circle at 35% 28%, rgba(255,255,255,.82), transparent 0 14%, transparent 15%),
            radial-gradient(circle, var(--health-fill), color-mix(in srgb, var(--health-fill), #000 72%));
          box-shadow: 0 0 32px color-mix(in srgb, var(--health-accent), transparent 48%);
        }

        .mc-health-bottom {
          position: absolute;
          left: 34px;
          right: 30px;
          bottom: 16px;
          z-index: 2;
        }

        .mc-health-bar-meta {
          display: flex;
          justify-content: space-between;
          align-items: center;
          margin-bottom: 7px;
          color: var(--nd-text-secondary);
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: .1em;
          text-transform: uppercase;
        }

        .mc-health-bar {
          position: relative;
          overflow: hidden;
          height: 24px;
          border: 1px solid rgba(255,255,255,.09);
          border-radius: 0;
          clip-path: polygon(5% 0, 100% 0, 95% 100%, 0 100%);
          background: rgba(255,255,255,.055);
        }

        .mc-health-fill {
          position: absolute;
          inset: 0 auto 0 0;
          width: 100%;
          transform-origin: left center;
          border-radius: 0;
          background: linear-gradient(90deg, var(--health-fill), color-mix(in srgb, var(--health-fill), #ffffff 22%));
          box-shadow: inset 0 1px 0 rgba(255,255,255,.32), 0 0 20px color-mix(in srgb, var(--health-accent), transparent 58%);
        }

        .mc-health-fill::after {
          content: '';
          position: absolute;
          inset: 0;
          background:
            linear-gradient(110deg, transparent 0 20%, rgba(0,0,0,.24) 21% 26%, transparent 27% 46%, rgba(255,255,255,.42) 47% 50%, transparent 51% 100%);
          background-size: 56px 100%;
          mix-blend-mode: overlay;
          animation: mcHealthFlow 720ms linear infinite;
        }

        .mc-health-segments {
          position: absolute;
          inset: 3px;
          display: grid;
          grid-template-columns: repeat(14, 1fr);
          gap: 3px;
          pointer-events: none;
        }

        .mc-health-segment {
          border-radius: 0;
          clip-path: polygon(18% 0, 100% 0, 82% 100%, 0 100%);
          background: rgba(0,0,0,.3);
          box-shadow: inset 1px 0 0 rgba(255,255,255,.06);
        }

        .mc-health-segment.is-empty {
          background: rgba(0,0,0,.5);
        }

        .mc-health-impact {
          position: absolute;
          inset: 0;
          z-index: 3;
          pointer-events: none;
          opacity: 0;
          background: radial-gradient(ellipse at center, transparent 42%, color-mix(in srgb, var(--health-accent), transparent 72%) 100%);
        }

        .mc-health-impact.is-active {
          animation: mcHealthImpact 180ms ease-out;
        }

        @keyframes mcHealthImpact {
          0% { opacity: .8; }
          100% { opacity: 0; }
        }

        @keyframes mcHealthFlow {
          from { background-position: 0 0; }
          to { background-position: 56px 0; }
        }

        @keyframes mcHealthGridDrift {
          from { background-position: 0 0, 0 0; }
          to { background-position: 16px 16px, 22px 0; }
        }

        @keyframes mcHealthReticleSweep {
          0%, 100% { transform: translateY(0) scale(1); }
          50% { transform: translateY(-3px) scale(1.015); }
        }

        @media (max-width: 390px) {
          .mc-health-screen {
            min-height: 236px;
          }

          .mc-health-reticle {
            inset-inline: 24px;
          }
        }
      `}</style>

      <div ref={containerRef} className="mc-health-demo">
        <m.div
          className="mc-health-hud"
          style={hudVars}
          animate={impact ? { x: [-2, 2, -1, 1, 0], y: 0, rotate: 0 } : { y: [0, -3, 0], rotate: [-0.18, 0.18, -0.18] }}
          transition={impact ? { duration: 0.18, ease: 'easeOut' } : { duration: 2.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <div className="mc-health-topbar">
            <div>
              <span className="mc-health-label">motion-cues / health</span>
              <span className="mc-health-cue">{lastCue}</span>
            </div>
            <span className="mc-health-status-chip">{meta.label}</span>
          </div>

          <div className="mc-health-screen">
            <div className="mc-health-hearts" aria-label={`${activeHearts.filter(Boolean).length} hearts active`}>
              {activeHearts.map((active, index) => {
                const gradientId = `${gradientPrefix}-heart-${index}`
                return (
                  <m.svg
                    key={index}
                    className="mc-health-heart"
                    width="26"
                    height="26"
                    viewBox="0 0 24 24"
                    animate={{ scale: active ? [1, 1.08, 1] : 0.78, opacity: active ? 1 : 0.24 }}
                    transition={active ? { duration: status === 'critical' ? 0.36 : 0.9, repeat: Infinity, ease: 'easeInOut' } : { duration: 0.2 }}
                    style={{ filter: active ? `drop-shadow(0 0 7px ${meta.accent}88)` : 'none' }}
                  >
                    <defs>
                      <linearGradient id={gradientId} x1="0" x2="1" y1="0" y2="1">
                        <stop offset="0%" stopColor="#ffffff" />
                        <stop offset="100%" stopColor={meta.fill} />
                      </linearGradient>
                    </defs>
                    <path
                      d={HEART_PATH}
                      fill={active ? `url(#${gradientId})` : 'transparent'}
                      stroke={active ? meta.fill : 'rgba(255,255,255,.26)'}
                      strokeWidth="1"
                    />
                  </m.svg>
                )
              })}
            </div>

            <div className="mc-health-readout">
              {healthPct}<small>%</small>
            </div>

            <m.div
              className="mc-health-reticle"
              animate={{ opacity: status === 'critical' ? [0.72, 1, 0.72] : 1 }}
              transition={status === 'critical' ? { duration: 0.42, repeat: Infinity } : { duration: 0.2 }}
              aria-hidden="true"
            >
              <m.div
                className="mc-health-core"
                animate={{ scale: status === 'critical' ? [1, 1.13, 1] : [1, 1.04, 1] }}
                transition={{ duration: status === 'critical' ? 0.4 : 1.4, repeat: Infinity, ease: 'easeInOut' }}
              />
            </m.div>

            <div className="mc-health-bottom">
              <div className="mc-health-bar-meta">
                <span>Vitals armor</span>
                <span>{SEGMENTS - chunkCount} dmg</span>
              </div>
              <div className="mc-health-bar" role="meter" aria-valuemin={0} aria-valuemax={100} aria-valuenow={healthPct} aria-label="Health level">
                <m.div
                  className="mc-health-fill"
                  animate={{ scaleX: progVal }}
                  transition={{ duration: 0.12, ease: 'easeOut' }}
                />
                <div className="mc-health-segments" aria-hidden="true">
                  {segments.map((active, index) => (
                    <span key={index} className={`mc-health-segment${active ? '' : ' is-empty'}`} />
                  ))}
                </div>
              </div>
            </div>

            <div className={`mc-health-impact${impact ? ' is-active' : ''}`} />
          </div>
        </m.div>

        <CueReadout title="Health cue bands" cues={cueItemsFromSchema(healthCue.schema, cueColors)} active={status} progress={progress} eventLabel={lastCue} />
        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
