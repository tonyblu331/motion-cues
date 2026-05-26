import { useMemo, useState, type CSSProperties } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react'
import { createCueBus, defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'
import CueReadout, { cueItemsFromSchema } from './CueReadout'

const arrangementCue = defineCue('arrangement', { intro: 0, groove: 0.22, build: 0.46, drop: 0.7, resolve: 0.9 })
const bassCue = defineCue('bass', { mute: 0, pulse: 0.26, drive: 0.55, sub: 0.82 })
const drumCue = defineCue('drums', { ghost: 0, kick: 0.22, snare: 0.52, crash: 0.85 })
const leadCue = defineCue('lead', { rest: 0, phrase: 0.3, arpeggio: 0.62, scream: 0.88 })

const arrangementColors: Record<string, string> = {
  intro: '#64748b',
  groove: '#00d4ff',
  build: '#00cc6a',
  drop: '#ffb020',
  resolve: '#f4f4f4',
}

const channelColors = {
  bass: '#ffb020',
  drums: '#ff2d55',
  lead: '#00d4ff',
}

const kickPattern = [1, 0, 0, 0, 1, 0, 0, 0, 1, 0, 1, 0, 1, 0, 0, 0]
const snarePattern = [0, 0, 0, 0, 1, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, 0]
const hatPattern = [1, 0.35, 1, 0.5, 1, 0.35, 1, 0.65, 1, 0.35, 1, 0.5, 1, 0.35, 1, 0.85]
const bassNotes = ['C1', 'C1', 'G1', 'Bb1', 'C1', 'Eb1', 'G1', 'C2']

interface SongFrame {
  step: number
  subStep: number
  energy: number
  bass: number
  drums: number
  lead: number
}

function clamp(v: number) {
  return Math.max(0, Math.min(1, v))
}

function bandFor(schema: Readonly<Record<string, number>>, value: number) {
  return Object.entries(schema)
    .sort((a, b) => b[1] - a[1])
    .find(([, threshold]) => value >= threshold)?.[0] ?? Object.keys(schema)[0]!
}

function computeFrame(v: number): SongFrame {
  const position = clamp(v)
  const subStep = Math.floor(position * 64) % 64
  const step = subStep % 16
  const phrase = Math.floor(subStep / 16)
  const sectionEnergy = position < 0.22
    ? 0.18 + position * 1.4
    : position < 0.46
      ? 0.48 + (position - 0.22) * 1.25
      : position < 0.7
        ? 0.7 + Math.sin((position - 0.46) * Math.PI * 8) * 0.16
        : position < 0.9
          ? 0.96
          : 0.58 + (1 - position) * 1.4

  const kick = kickPattern[step] ?? 0
  const snare = snarePattern[step] ?? 0
  const hat = hatPattern[step] ?? 0
  const swing = (Math.sin(position * Math.PI * 32) + 1) / 2
  const phraseLift = phrase >= 2 ? 0.22 : 0

  return {
    step,
    subStep,
    energy: clamp(sectionEnergy),
    bass: clamp(sectionEnergy * (kick ? 0.86 : 0.22 + swing * 0.24) + phraseLift),
    drums: clamp(sectionEnergy * (hat * 0.42 + kick * 0.34 + snare * 0.5)),
    lead: clamp(sectionEnergy * (position > 0.34 ? 0.38 + swing * 0.55 : 0.08) + (position > 0.72 ? 0.2 : 0)),
  }
}

export default function AudioSync() {
  const progress = useMotionValue(0)
  const arrangementSpring = useSpring(progress, { stiffness: 170, damping: 24 })
  const bassMV = useMotionValue(0)
  const drumMV = useMotionValue(0)
  const leadMV = useMotionValue(0)
  const bassSpring = useSpring(bassMV, { stiffness: 360, damping: 30 })
  const drumSpring = useSpring(drumMV, { stiffness: 420, damping: 32 })
  const leadSpring = useSpring(leadMV, { stiffness: 300, damping: 26 })

  const bus = useMemo(() => createCueBus(), [])
  const [frame, setFrame] = useState<SongFrame>(() => computeFrame(0))
  const [arrangement, setArrangement] = useState('intro')
  const [bassState, setBassState] = useState('mute')
  const [drumState, setDrumState] = useState('ghost')
  const [leadState, setLeadState] = useState('rest')
  const [events, setEvents] = useState<string[]>(['ready'])
  const [busSnapshot, setBusSnapshot] = useState<Record<string, string[]>>({ arrangement: [], bass: [], drums: [], lead: [] })

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress, { duration: 6400 })

  const recordEvent = (name: string, key: string, direction: 'enter' | 'exit') => {
    setEvents((prev) => [`${direction}:${name}.${key}`, ...prev].slice(0, 6))
  }

  useMountEffect(() => bus.subscribe(() => {
    setBusSnapshot({
      arrangement: Array.from(bus.get('arrangement').triggered),
      bass: Array.from(bus.get('bass').triggered),
      drums: Array.from(bus.get('drums').triggered),
      lead: Array.from(bus.get('lead').triggered),
    })
  }))

  useMountEffect(() => observeCue(arrangementSpring, arrangementCue, {
    bus,
    onEnter: (key) => { setArrangement(key); recordEvent('arrangement', key, 'enter') },
    onExit: (key) => recordEvent('arrangement', key, 'exit'),
  }))
  useMountEffect(() => observeCue(bassSpring, bassCue, {
    bus,
    onEnter: (key) => { setBassState(key); recordEvent('bass', key, 'enter') },
    onExit: (key) => recordEvent('bass', key, 'exit'),
  }))
  useMountEffect(() => observeCue(drumSpring, drumCue, {
    bus,
    onEnter: (key) => { setDrumState(key); recordEvent('drums', key, 'enter') },
    onExit: (key) => recordEvent('drums', key, 'exit'),
  }))
  useMountEffect(() => observeCue(leadSpring, leadCue, {
    bus,
    onEnter: (key) => { setLeadState(key); recordEvent('lead', key, 'enter') },
    onExit: (key) => recordEvent('lead', key, 'exit'),
  }))

  useMountEffect(() => progress.on('change', (v: number) => {
    const next = computeFrame(v)
    setFrame(next)
    bassMV.set(next.bass)
    drumMV.set(next.drums)
    leadMV.set(next.lead)
    setArrangement(bandFor(arrangementCue.schema, v))
    setBassState(bandFor(bassCue.schema, next.bass))
    setDrumState(bandFor(drumCue.schema, next.drums))
    setLeadState(bandFor(leadCue.schema, next.lead))
  }))

  const note = bassNotes[frame.step % bassNotes.length]
  const activeColor = arrangementColors[arrangement] ?? '#00cc6a'
  const wavePoints = Array.from({ length: 44 }, (_, index) => {
    const x = (index / 43) * 300
    const amp = 7 + frame.energy * 28 + frame.lead * 12
    const y = 58 + Math.sin(index * 0.66 + frame.subStep * 0.42) * amp * (0.35 + frame.bass)
    return `${x},${y}`
  }).join(' ')

  return (
    <LazyMotion features={domAnimation}>
      <style>{`
        .mc-audio-demo {
          width: min(100%, 430px);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
          box-sizing: border-box;
        }

        .mc-audio-engine {
          width: 100%;
          box-sizing: border-box;
          overflow: hidden;
          border: 1px solid var(--nd-border-visible);
          border-radius: 20px;
          background:
            radial-gradient(circle at 20% 8%, color-mix(in srgb, var(--song-color), transparent 70%), transparent 28%),
            linear-gradient(180deg, #090909, #050505);
          box-shadow: 0 22px 60px rgba(0,0,0,.42), inset 0 1px 0 rgba(255,255,255,.06);
        }

        .mc-audio-engine * { box-sizing: border-box; }

        .mc-audio-top {
          display: flex;
          justify-content: space-between;
          gap: 12px;
          padding: 14px 16px 10px;
          border-bottom: 1px solid rgba(255,255,255,.07);
        }

        .mc-audio-kicker,
        .mc-audio-chip,
        .mc-audio-mini,
        .mc-audio-event,
        .mc-audio-note {
          font-family: 'Space Mono', 'Geist Mono', monospace;
          text-transform: uppercase;
        }

        .mc-audio-kicker {
          display: block;
          color: var(--nd-text-disabled);
          font-size: 9px;
          letter-spacing: .14em;
        }

        .mc-audio-title {
          margin-top: 5px;
          color: var(--song-color);
          font-family: 'Space Mono', 'Geist Mono', monospace;
          font-size: 11px;
          letter-spacing: .09em;
          text-transform: uppercase;
        }

        .mc-audio-chip {
          align-self: flex-start;
          border: 1px solid color-mix(in srgb, var(--song-color), transparent 42%);
          border-radius: 999px;
          background: var(--song-color);
          color: #050505;
          padding: 7px 10px;
          font-size: 10px;
          font-weight: 700;
          letter-spacing: .09em;
          box-shadow: 0 0 22px color-mix(in srgb, var(--song-color), transparent 72%);
        }

        .mc-audio-stage {
          position: relative;
          padding: 14px 16px 16px;
          background: radial-gradient(circle at 1px 1px, rgba(255,255,255,.075) 1px, transparent 0) 0 0 / 16px 16px;
        }

        .mc-audio-scope {
          width: 100%;
          height: 120px;
          border: 1px solid rgba(255,255,255,.08);
          border-radius: 16px;
          background: rgba(0,0,0,.38);
          overflow: hidden;
        }

        .mc-audio-note {
          position: absolute;
          top: 32px;
          right: 34px;
          color: var(--song-color);
          font-size: 34px;
          font-weight: 700;
          letter-spacing: -.08em;
          text-shadow: 0 0 18px color-mix(in srgb, var(--song-color), transparent 62%);
        }

        .mc-audio-sequencer {
          display: grid;
          grid-template-columns: repeat(16, 1fr);
          gap: 5px;
          margin-top: 12px;
        }

        .mc-audio-step {
          height: 22px;
          border: 1px solid rgba(255,255,255,.07);
          border-radius: 7px;
          background: rgba(255,255,255,.04);
          opacity: .55;
        }

        .mc-audio-step.is-hit { opacity: .95; }
        .mc-audio-step.is-now {
          border-color: var(--song-color);
          box-shadow: 0 0 16px color-mix(in srgb, var(--song-color), transparent 64%);
        }

        .mc-audio-mix {
          display: grid;
          grid-template-columns: repeat(3, 1fr);
          gap: 9px;
          margin-top: 12px;
        }

        .mc-audio-strip {
          min-width: 0;
          padding: 9px;
          border: 1px solid rgba(255,255,255,.075);
          border-radius: 13px;
          background: rgba(255,255,255,.035);
        }

        .mc-audio-mini {
          display: flex;
          justify-content: space-between;
          color: var(--nd-text-secondary);
          font-size: 9px;
          letter-spacing: .1em;
        }

        .mc-audio-meter {
          position: relative;
          height: 8px;
          margin-top: 8px;
          overflow: hidden;
          border-radius: 999px;
          background: rgba(255,255,255,.08);
        }

        .mc-audio-meter > span {
          position: absolute;
          inset: 0 auto 0 0;
          width: 100%;
          transform-origin: left center;
          border-radius: inherit;
        }

        .mc-audio-bus {
          display: grid;
          grid-template-columns: 1fr 1fr;
          gap: 8px;
          margin-top: 12px;
        }

        .mc-audio-event {
          min-height: 24px;
          display: flex;
          align-items: center;
          overflow: hidden;
          white-space: nowrap;
          text-overflow: ellipsis;
          border: 1px solid rgba(255,255,255,.07);
          border-radius: 999px;
          padding: 0 9px;
          color: var(--nd-text-secondary);
          background: rgba(0,0,0,.28);
          font-size: 9px;
          letter-spacing: .08em;
        }

        @media (max-width: 390px) {
          .mc-audio-mix,
          .mc-audio-bus { grid-template-columns: 1fr; }
          .mc-audio-note { font-size: 26px; }
        }
      `}</style>

      <div ref={containerRef} className="mc-audio-demo">
        <div className="mc-audio-engine" style={{ '--song-color': activeColor } as CSSProperties}>
          <div className="mc-audio-top">
            <div>
              <span className="mc-audio-kicker">cue bus / synthetic song</span>
              <span className="mc-audio-title">{events[0]}</span>
            </div>
            <span className="mc-audio-chip">{arrangement}</span>
          </div>

          <div className="mc-audio-stage">
            <svg className="mc-audio-scope" viewBox="0 0 300 120" preserveAspectRatio="none" aria-label="Cue-driven song scope">
              <defs>
                <linearGradient id="songWave" x1="0" x2="1">
                  <stop offset="0" stopColor={channelColors.bass} />
                  <stop offset="0.5" stopColor={channelColors.lead} />
                  <stop offset="1" stopColor={channelColors.drums} />
                </linearGradient>
              </defs>
              <m.polyline
                points={wavePoints}
                fill="none"
                stroke="url(#songWave)"
                strokeWidth="3"
                strokeLinecap="round"
                animate={{ opacity: isPlaying ? [0.72, 1, 0.72] : 0.72 }}
                transition={{ duration: 0.9, repeat: Infinity }}
              />
              <m.circle
                cx={40 + frame.energy * 210}
                cy={58}
                r={12 + frame.bass * 30}
                fill={activeColor}
                opacity={0.12 + frame.energy * 0.22}
              />
              <m.circle
                cx={150}
                cy={58}
                r={16 + frame.lead * 34}
                fill="none"
                stroke={activeColor}
                strokeWidth="1.5"
                opacity={0.42}
              />
            </svg>

            <div className="mc-audio-note">{note}</div>

            <div className="mc-audio-sequencer" aria-label="16-step cue sequencer">
              {kickPattern.map((kick, index) => {
                const hit = kick || snarePattern[index] || (hatPattern[index] ?? 0) > 0.6
                return (
                  <m.span
                    key={index}
                    className={`mc-audio-step${hit ? ' is-hit' : ''}${frame.step === index ? ' is-now' : ''}`}
                    style={{ background: hit ? activeColor : 'rgba(255,255,255,.04)' }}
                    animate={frame.step === index ? { scaleY: [1, 1.35, 1] } : { scaleY: 1 }}
                    transition={{ duration: 0.12 }}
                  />
                )
              })}
            </div>

            <div className="mc-audio-mix">
              {[
                ['bass', bassState, frame.bass, channelColors.bass],
                ['drums', drumState, frame.drums, channelColors.drums],
                ['lead', leadState, frame.lead, channelColors.lead],
              ].map(([name, state, level, color]) => (
                <div key={name as string} className="mc-audio-strip">
                  <div className="mc-audio-mini"><span>{name}</span><span>{state}</span></div>
                  <div className="mc-audio-meter"><m.span style={{ background: color as string }} animate={{ scaleX: level as number }} transition={{ duration: 0.1 }} /></div>
                </div>
              ))}
            </div>

            <div className="mc-audio-bus">
              {Object.entries(busSnapshot).map(([name, keys]) => (
                <div key={name} className="mc-audio-event">{name}: {keys.length ? keys.join('+') : '—'}</div>
              ))}
            </div>
          </div>
        </div>

        <CueReadout
          title="Arrangement cue map"
          cues={cueItemsFromSchema(arrangementCue.schema, arrangementColors)}
          active={arrangement}
          progress={progress}
          eventLabel={events[0]}
        />
        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
