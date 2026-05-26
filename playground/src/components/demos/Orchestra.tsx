import { useMemo, useState, type CSSProperties } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation, useTransform } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'
import CueReadout, { cueItemsFromSchema } from './CueReadout'

const orchestraCue = defineCue('orchestra', {
  intro: 0,
  build: 0.22,
  lift: 0.42,
  climax: 0.63,
  sustain: 0.78,
  resolve: 0.94,
})

const cueColors: Record<string, string> = {
  intro: '#64748b',
  build: '#8b5cf6',
  lift: '#00d4ff',
  climax: '#ff2d55',
  sustain: '#00cc6a',
  resolve: '#f4f4f4',
}

const lanes = [
  { key: 'camera', label: 'Camera rig', threshold: 0.12 },
  { key: 'rings', label: 'Shock rings', threshold: 0.28 },
  { key: 'particles', label: 'Particle choir', threshold: 0.46 },
  { key: 'wave', label: 'Waveform line', threshold: 0.62 },
  { key: 'lighting', label: 'Lighting hit', threshold: 0.82 },
]

function clamp(value: number) {
  return Math.max(0, Math.min(1, value))
}

function generateParticles() {
  return Array.from({ length: 34 }, (_, index) => {
    const angle = index * 2.3999632297
    const radius = 24 + (index % 8) * 13
    return {
      id: index,
      x: 180 + Math.cos(angle) * radius,
      y: 136 + Math.sin(angle) * radius * 0.7,
      size: 1.6 + (index % 5) * 0.55,
      delay: (index % 7) * 0.03,
    }
  })
}

const wavePoints = Array.from({ length: 42 }, (_, i) => (i / 41) * 320)

export default function Orchestra() {
  const progress = useMotionValue(0)
  const spring = useSpring(progress, { stiffness: 190, damping: 22 })
  const [activeCue, setActiveCue] = useState('intro')
  const [eventLabel, setEventLabel] = useState('enter:intro')
  const [value, setValue] = useState(0)

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress, { duration: 6200 })
  const particles = useMemo(() => generateParticles(), [])

  useMountEffect(() => observeCue(spring, orchestraCue, {
    onEnter: (key) => { setActiveCue(key); setEventLabel(`enter:${key}`) },
    onExit: (key) => setEventLabel(`exit:${key}`),
  }))

  useMountEffect(() => progress.on('change', (v: number) => setValue(v)))

  const ringOne = useTransform(spring, [0, 0.22, 0.42, 0.63, 0.78, 1], [24, 48, 72, 104, 88, 42])
  const ringTwo = useTransform(spring, [0, 0.22, 0.42, 0.63, 0.78, 1], [38, 70, 102, 132, 118, 62])
  const ringThree = useTransform(spring, [0, 0.22, 0.42, 0.63, 0.78, 1], [52, 88, 126, 158, 142, 76])
  const particleOpacity = useTransform(spring, [0, 0.22, 0.42, 0.63, 0.78, 1], [0.22, 0.42, 0.7, 1, 0.72, 0.36])
  const particleScale = useTransform(spring, [0, 0.22, 0.42, 0.63, 0.78, 1], [0.58, 0.82, 1, 1.36, 1.08, 0.72])
  const batonRotate = useTransform(spring, [0, 0.22, 0.42, 0.63, 0.78, 1], [-24, -8, 12, 34, 18, -18])
  const waveformPts = useTransform(spring, (v) => {
    const activeBoost = activeCue === 'climax' ? 1.25 : activeCue === 'sustain' ? 0.92 : 0.72
    const amp = 8 + v * 46 * activeBoost
    return wavePoints.map((x, index) => {
      const y = 214 + Math.sin(index * 0.62 + v * Math.PI * 9) * amp + Math.sin(index * 0.21 + v * 8) * amp * 0.22
      return `${(x + 20).toFixed(1)},${y.toFixed(1)}`
    }).join(' ')
  })

  const activeColor = cueColors[activeCue] ?? '#00d4ff'
  const laneLevels = lanes.map((lane, index) => clamp((value - lane.threshold + 0.22) / 0.28 + Math.sin(value * Math.PI * 6 + index) * 0.08))

  return (
    <LazyMotion features={domAnimation}>
      <style>{`
        .mc-orchestra {
          --orch-accent: #00d4ff;
          width: min(100%, 560px);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
          box-sizing: border-box;
        }

        .mc-orch-board {
          width: 100%;
          display: grid;
          grid-template-columns: .88fr 1.12fr;
          gap: 12px;
          padding: 12px;
          box-sizing: border-box;
          border: 1px solid var(--nd-border-visible);
          border-radius: 20px;
          background:
            radial-gradient(circle at 70% 34%, color-mix(in srgb, var(--orch-accent), transparent 74%), transparent 46%),
            linear-gradient(180deg, rgba(255,255,255,.07), rgba(255,255,255,.02)),
            #050505;
          box-shadow: 0 22px 70px rgba(0,0,0,.38);
        }

        .mc-orch-console {
          min-width: 0;
          display: flex;
          flex-direction: column;
          gap: 10px;
        }

        .mc-orch-kicker,
        .mc-orch-cue,
        .mc-orch-lane-name,
        .mc-orch-event,
        .mc-orch-step {
          font-family: 'Space Mono', 'Geist Mono', monospace;
          text-transform: uppercase;
        }

        .mc-orch-hero {
          min-height: 112px;
          padding: 12px;
          border: 1px solid var(--nd-border);
          border-radius: 16px;
          background: rgba(0,0,0,.28);
        }

        .mc-orch-kicker {
          display: block;
          color: var(--nd-text-disabled);
          font-size: 8px;
          letter-spacing: .16em;
        }

        .mc-orch-cue {
          display: block;
          margin-top: 8px;
          color: var(--orch-accent);
          font-size: clamp(22px, 4vw, 36px);
          font-weight: 700;
          letter-spacing: -.08em;
          line-height: .9;
          text-shadow: 0 0 24px color-mix(in srgb, var(--orch-accent), transparent 64%);
        }

        .mc-orch-event {
          display: inline-flex;
          margin-top: 10px;
          padding: 5px 8px;
          border: 1px solid color-mix(in srgb, var(--orch-accent), transparent 55%);
          border-radius: 999px;
          color: var(--nd-text-secondary);
          background: rgba(0,0,0,.28);
          font-size: 8px;
          letter-spacing: .08em;
        }

        .mc-orch-lanes {
          display: grid;
          gap: 7px;
        }

        .mc-orch-lane {
          padding: 8px;
          border: 1px solid var(--nd-border);
          border-radius: 12px;
          background: rgba(255,255,255,.025);
          cursor: pointer;
          text-align: left;
        }

        .mc-orch-lane-name {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          color: var(--nd-text-secondary);
          font-size: 8px;
          letter-spacing: .08em;
        }

        .mc-orch-lane-meter {
          position: relative;
          height: 7px;
          margin-top: 7px;
          overflow: hidden;
          border-radius: 999px;
          background: rgba(255,255,255,.06);
        }

        .mc-orch-lane-fill {
          position: absolute;
          inset: 0 auto 0 0;
          width: 100%;
          transform-origin: left center;
          border-radius: inherit;
          background: var(--orch-accent);
          box-shadow: 0 0 16px color-mix(in srgb, var(--orch-accent), transparent 60%);
        }

        .mc-orch-stage {
          position: relative;
          min-height: 290px;
          overflow: hidden;
          border: 1px solid var(--nd-border);
          border-radius: 16px;
          background:
            linear-gradient(90deg, rgba(255,255,255,.035) 1px, transparent 1px) 0 0 / 28px 28px,
            linear-gradient(180deg, rgba(255,255,255,.025) 1px, transparent 1px) 0 0 / 28px 28px,
            rgba(0,0,0,.2);
        }

        .mc-orch-stage svg {
          width: 100%;
          height: 100%;
          min-height: 290px;
          display: block;
          overflow: visible;
        }

        .mc-orch-step-row {
          position: absolute;
          left: 12px;
          right: 12px;
          bottom: 10px;
          display: grid;
          grid-template-columns: repeat(12, minmax(0, 1fr));
          gap: 4px;
          z-index: 2;
        }

        .mc-orch-step {
          height: 14px;
          border: 1px solid rgba(255,255,255,.08);
          border-radius: 4px;
          background: rgba(255,255,255,.035);
          color: transparent;
        }

        .mc-orch-step.is-active {
          background: var(--orch-accent);
          border-color: var(--orch-accent);
          box-shadow: 0 0 14px color-mix(in srgb, var(--orch-accent), transparent 60%);
        }

        @media (max-width: 560px) {
          .mc-orch-board { grid-template-columns: 1fr; }
          .mc-orch-stage { min-height: 260px; }
          .mc-orch-stage svg { min-height: 260px; }
        }
      `}</style>

      <div ref={containerRef} className="mc-orchestra" style={{ '--orch-accent': activeColor } as CSSProperties}>
        <div className="mc-orch-board">
          <div className="mc-orch-console">
            <div className="mc-orch-hero">
              <span className="mc-orch-kicker">verified old cue shape · intro/build/climax/sustain/resolve</span>
              <span className="mc-orch-cue">{activeCue}</span>
              <span className="mc-orch-event">{eventLabel}</span>
            </div>

            <div className="mc-orch-lanes">
              {lanes.map((lane, index) => (
                <button key={lane.key} type="button" className="mc-orch-lane" onClick={() => progress.set(lane.threshold)}>
                  <span className="mc-orch-lane-name">
                    <span>{lane.label}</span>
                    <span>{Math.round(laneLevels[index]! * 100)}</span>
                  </span>
                  <span className="mc-orch-lane-meter" aria-hidden="true">
                    <m.span className="mc-orch-lane-fill" animate={{ scaleX: laneLevels[index]! }} transition={{ duration: 0.14, ease: 'easeOut' }} />
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="mc-orch-stage" aria-label="Cue orchestration stage">
            <svg viewBox="0 0 360 280" role="img" aria-label={`Orchestra cue ${activeCue}`}>
              <defs>
                <radialGradient id="orch-core" cx="50%" cy="45%" r="55%">
                  <stop offset="0%" stopColor="#ffffff" stopOpacity="0.95" />
                  <stop offset="45%" stopColor={activeColor} stopOpacity="0.6" />
                  <stop offset="100%" stopColor={activeColor} stopOpacity="0" />
                </radialGradient>
              </defs>

              <rect x="16" y="18" width="328" height="226" rx="18" fill="rgba(255,255,255,.018)" stroke="rgba(255,255,255,.06)" />
              {[ringOne, ringTwo, ringThree].map((radius, index) => (
                <m.circle
                  key={index}
                  cx="180"
                  cy="136"
                  r={radius}
                  fill="none"
                  stroke={activeColor}
                  strokeWidth={2 - index * 0.45}
                  opacity={0.62 - index * 0.14}
                />
              ))}

              <m.g style={{ rotate: batonRotate, transformOrigin: '180px 136px' }}>
                <line x1="180" y1="136" x2="318" y2="136" stroke={activeColor} strokeWidth="2" strokeLinecap="round" opacity="0.78" />
                <circle cx="180" cy="136" r="5" fill={activeColor} />
              </m.g>

              {particles.map((particle) => (
                <m.circle
                  key={particle.id}
                  cx={particle.x}
                  cy={particle.y}
                  r={particle.size}
                  fill={activeColor}
                  style={{ opacity: particleOpacity, scale: particleScale, transformOrigin: `${particle.x}px ${particle.y}px` }}
                  transition={{ delay: particle.delay }}
                />
              ))}

              <circle cx="180" cy="136" r="38" fill="url(#orch-core)" opacity="0.78" />
              <m.polyline points={waveformPts} fill="none" stroke={activeColor} strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" opacity="0.9" />
            </svg>
            <div className="mc-orch-step-row" aria-hidden="true">
              {Array.from({ length: 12 }, (_, index) => {
                const activeStep = Math.floor(value * 12) % 12
                return <span key={index} className={`mc-orch-step${index <= activeStep ? ' is-active' : ''}`}>.</span>
              })}
            </div>
          </div>
        </div>

        <CueReadout title="Orchestra cue map" cues={cueItemsFromSchema(orchestraCue.schema, cueColors)} active={activeCue} progress={progress} eventLabel={eventLabel} />
        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
