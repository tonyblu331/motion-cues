import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import * as THREE from 'three'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation, type MotionValue } from 'motion/react'
import { createCueBus, defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'
import CueReadout, { cueItemsFromSchema } from './CueReadout'

const arrangementCue = defineCue('arrangement', { intro: 0, groove: 0.18, lift: 0.38, drop: 0.62, afterglow: 0.86 })
const bassCue = defineCue('bass', { idle: 0, thump: 0.25, drive: 0.55, sub: 0.82 })
const drumCue = defineCue('drums', { ghost: 0, kick: 0.24, snare: 0.5, crash: 0.78 })
const leadCue = defineCue('lead', { rest: 0, phrase: 0.3, arpeggio: 0.58, scream: 0.84 })
const textureCue = defineCue('visualTexture', { dust: 0, grid: 0.32, vortex: 0.64, flare: 0.88 })

const arrangementColors: Record<string, string> = {
  intro: '#64748b',
  groove: '#00d4ff',
  lift: '#00cc6a',
  drop: '#ff2d55',
  afterglow: '#f4f4f4',
}

const voiceColors = {
  bass: '#ffb020',
  drums: '#ff2d55',
  lead: '#00d4ff',
  texture: '#00cc6a',
}

const kickPattern = [1, 0, 0.35, 0, 1, 0, 0.5, 0, 1, 0, 0.25, 0, 1, 0.35, 0, 0.7]
const snarePattern = [0, 0, 0, 0.25, 1, 0, 0, 0.35, 0, 0, 0, 0.3, 1, 0, 0.2, 0.45]
const hatPattern = [0.72, 0.3, 0.84, 0.42, 0.72, 0.34, 0.92, 0.58, 0.74, 0.28, 0.88, 0.44, 0.76, 0.36, 1, 0.62]
const noteNames = ['C1', 'C1', 'G1', 'Bb1', 'C2', 'Eb2', 'G1', 'C2']

interface AudioFrame {
  step: number
  subStep: number
  energy: number
  bass: number
  drums: number
  lead: number
  texture: number
}

function clamp(value: number) {
  return Math.max(0, Math.min(1, value))
}

function bandFor(schema: Readonly<Record<string, number>>, value: number) {
  return Object.entries(schema)
    .sort((a, b) => b[1] - a[1])
    .find(([, threshold]) => value >= threshold)?.[0] ?? Object.keys(schema)[0]!
}

function computeFrame(value: number): AudioFrame {
  const position = clamp(value)
  const subStep = Math.floor(position * 64) % 64
  const step = subStep % 16
  const phrase = Math.floor(subStep / 16)
  const swing = (Math.sin(position * Math.PI * 32) + 1) / 2
  const dropEnvelope = position > 0.62 && position < 0.86 ? 1 : 0
  const buildEnvelope = position < 0.18
    ? 0.18 + position * 1.7
    : position < 0.38
      ? 0.5 + (position - 0.18) * 1.15
      : position < 0.62
        ? 0.7 + (position - 0.38) * 0.7
        : position < 0.86
          ? 0.96
          : 0.7 - (position - 0.86) * 1.5

  const kick = kickPattern[step] ?? 0
  const snare = snarePattern[step] ?? 0
  const hat = hatPattern[step] ?? 0
  const phraseLift = phrase >= 2 ? 0.18 : 0

  return {
    step,
    subStep,
    energy: clamp(buildEnvelope),
    bass: clamp(buildEnvelope * (0.2 + kick * 0.7 + swing * 0.14) + phraseLift + dropEnvelope * 0.12),
    drums: clamp(buildEnvelope * (hat * 0.35 + kick * 0.34 + snare * 0.48) + dropEnvelope * 0.18),
    lead: clamp(buildEnvelope * (position > 0.3 ? 0.2 + swing * 0.54 : 0.07) + (position > 0.58 ? 0.18 : 0) + dropEnvelope * 0.1),
    texture: clamp(0.18 + position * 0.52 + dropEnvelope * 0.3 + Math.sin(position * Math.PI * 10) * 0.08),
  }
}

function AudioParticleField({
  progress,
  bass,
  drums,
  lead,
  texture,
  color,
}: {
  progress: MotionValue<number>
  bass: MotionValue<number>
  drums: MotionValue<number>
  lead: MotionValue<number>
  texture: MotionValue<number>
  color: string
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const colorRef = useRef(color)

  useEffect(() => {
    colorRef.current = color
  }, [color])

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
    renderer.setClearColor(0x000000, 0)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(52, 1, 0.1, 100)
    camera.position.z = 15

    const count = 672
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const baseAngle = new Float32Array(count)
    const baseRadius = new Float32Array(count)
    const seed = new Float32Array(count)
    const binCount = 96
    const lanes = count / binCount

    for (let i = 0; i < count; i += 1) {
      const bin = i % binCount
      const lane = Math.floor(i / binCount)
      const binNorm = bin / (binCount - 1)
      const laneNorm = lane / (lanes - 1)
      baseAngle[i] = binNorm * Math.PI * 2 + laneNorm * 0.45
      baseRadius[i] = 1.2 + laneNorm * 7.4 + Math.sin(bin * 0.73) * 0.22
      seed[i] = ((i * 16807) % 2147483647) / 2147483647
    }

    const positionAttribute = new THREE.BufferAttribute(positions, 3)
    const colorAttribute = new THREE.BufferAttribute(colors, 3)
    const geometry = new THREE.BufferGeometry()
    geometry.setAttribute('position', positionAttribute)
    geometry.setAttribute('color', colorAttribute)

    const material = new THREE.PointsMaterial({
      size: 0.075,
      vertexColors: true,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })
    const points = new THREE.Points(geometry, material)
    scene.add(points)

    const ringGeometry = new THREE.TorusGeometry(5.2, 0.012, 8, 160)
    const ringMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18, blending: THREE.AdditiveBlending })
    const ring = new THREE.Mesh(ringGeometry, ringMaterial)
    scene.add(ring)

    const accent = new THREE.Color()
    const low = new THREE.Color(voiceColors.bass)
    const mid = new THREE.Color(voiceColors.drums)
    const high = new THREE.Color(voiceColors.lead)
    const scratch = new THREE.Color()
    const clock = new THREE.Clock()

    const resize = () => {
      const parent = canvas.parentElement
      const width = Math.max(1, parent?.clientWidth ?? canvas.clientWidth)
      const height = Math.max(1, parent?.clientHeight ?? canvas.clientHeight)
      renderer.setSize(width, height, false)
      camera.aspect = width / height
      camera.updateProjectionMatrix()
    }

    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas.parentElement ?? canvas)
    resize()

    let raf = 0
    const render = () => {
      const time = clock.getElapsedTime()
      const p = progress.get()
      const bassValue = bass.get()
      const drumsValue = drums.get()
      const leadValue = lead.get()
      const textureValue = texture.get()
      const energy = clamp((bassValue + drumsValue + leadValue) / 2.35)
      accent.set(colorRef.current)

      for (let i = 0; i < count; i += 1) {
        const bin = i % binCount
        const binNorm = bin / (binCount - 1)
        const bandValue = binNorm < 0.28 ? bassValue : binNorm < 0.62 ? drumsValue : leadValue
        const fftWave = (Math.sin(binNorm * Math.PI * (5 + leadValue * 6) + p * Math.PI * 18 + seed[i] * 3) + 1) / 2
        const transient = (Math.sin((binNorm * 22 + p * 64 + time * 1.8) * Math.PI) + 1) / 2
        const radius = baseRadius[i] * (0.72 + fftWave * (0.18 + bandValue * 0.82) + transient * 0.12 + textureValue * 0.2)
        const angle = baseAngle[i] + p * (0.9 + textureValue * 2.6) + Math.sin(time * 0.34 + seed[i] * 5) * 0.08
        const ySquash = 0.58 + textureValue * 0.26
        const ix = i * 3
        positions[ix] = Math.cos(angle) * radius
        positions[ix + 1] = Math.sin(angle * 1.04 - p * 0.8) * radius * ySquash
        positions[ix + 2] = Math.sin(time * 0.8 + binNorm * 8 + p * 12 + seed[i] * 4) * (0.44 + bandValue * 1.45)

        scratch.copy(binNorm < 0.28 ? low : binNorm < 0.62 ? mid : high).lerp(accent, 0.45 + energy * 0.25)
        const brightness = 0.3 + bandValue * 0.58 + fftWave * 0.18
        colors[ix] = scratch.r * brightness
        colors[ix + 1] = scratch.g * brightness
        colors[ix + 2] = scratch.b * brightness
      }

      positionAttribute.needsUpdate = true
      colorAttribute.needsUpdate = true
      material.size = 0.055 + energy * 0.045 + drumsValue * 0.018
      ringMaterial.color.set(colorRef.current)
      ringMaterial.opacity = 0.08 + energy * 0.22
      ring.scale.setScalar(0.92 + textureValue * 0.42 + bassValue * 0.08)
      ring.rotation.z = p * Math.PI * 2
      points.rotation.y = Math.sin(time * 0.42) * (0.1 + textureValue * 0.2)
      points.rotation.z = -p * Math.PI * 0.22
      camera.position.z = 15 - drumsValue * 2.2
      camera.position.x = Math.sin(time * 0.28) * textureValue * 0.28
      renderer.render(scene, camera)
      raf = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(raf)
      resizeObserver.disconnect()
      geometry.dispose()
      material.dispose()
      ringGeometry.dispose()
      ringMaterial.dispose()
      renderer.dispose()
    }
  }, [bass, drums, lead, progress, texture])

  return <canvas ref={canvasRef} className="mc-audio-canvas" aria-label="Three.js FFT particle field" />
}

export default function AudioSync() {
  const progress = useMotionValue(0)
  const arrangementSpring = useSpring(progress, { stiffness: 170, damping: 24 })
  const bassMV = useMotionValue(0)
  const drumMV = useMotionValue(0)
  const leadMV = useMotionValue(0)
  const textureMV = useMotionValue(0)
  const bassSpring = useSpring(bassMV, { stiffness: 360, damping: 30 })
  const drumSpring = useSpring(drumMV, { stiffness: 420, damping: 32 })
  const leadSpring = useSpring(leadMV, { stiffness: 300, damping: 26 })
  const textureSpring = useSpring(textureMV, { stiffness: 210, damping: 26 })

  const bus = useMemo(() => createCueBus(), [])
  const [frame, setFrame] = useState<AudioFrame>(() => computeFrame(0))
  const [arrangement, setArrangement] = useState('intro')
  const [bassState, setBassState] = useState('idle')
  const [drumState, setDrumState] = useState('ghost')
  const [leadState, setLeadState] = useState('rest')
  const [textureState, setTextureState] = useState('dust')
  const [events, setEvents] = useState<string[]>(['ready:fft-field'])
  const [busSnapshot, setBusSnapshot] = useState<Record<string, string[]>>({ arrangement: [], bass: [], drums: [], lead: [], visualTexture: [] })

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress, { duration: 7200 })

  const recordEvent = (name: string, key: string, direction: 'enter' | 'exit') => {
    setEvents((prev) => [`${direction}:${name}.${key}`, ...prev].slice(0, 6))
  }

  useMountEffect(() => bus.subscribe(() => {
    setBusSnapshot({
      arrangement: Array.from(bus.get('arrangement').triggered),
      bass: Array.from(bus.get('bass').triggered),
      drums: Array.from(bus.get('drums').triggered),
      lead: Array.from(bus.get('lead').triggered),
      visualTexture: Array.from(bus.get('visualTexture').triggered),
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
  useMountEffect(() => observeCue(textureSpring, textureCue, {
    bus,
    onEnter: (key) => { setTextureState(key); recordEvent('visualTexture', key, 'enter') },
    onExit: (key) => recordEvent('visualTexture', key, 'exit'),
  }))

  useMountEffect(() => progress.on('change', (v: number) => {
    const next = computeFrame(v)
    setFrame(next)
    bassMV.set(next.bass)
    drumMV.set(next.drums)
    leadMV.set(next.lead)
    textureMV.set(next.texture)
    setArrangement(bandFor(arrangementCue.schema, v))
    setBassState(bandFor(bassCue.schema, next.bass))
    setDrumState(bandFor(drumCue.schema, next.drums))
    setLeadState(bandFor(leadCue.schema, next.lead))
    setTextureState(bandFor(textureCue.schema, next.texture))
  }))

  const activeColor = arrangementColors[arrangement] ?? '#00cc6a'
  const note = noteNames[frame.step % noteNames.length]
  const voices = [
    { id: 'bass', label: 'Bass FFT', value: frame.bass, state: bassState, color: voiceColors.bass },
    { id: 'drums', label: 'Drum transients', value: frame.drums, state: drumState, color: voiceColors.drums },
    { id: 'lead', label: 'Lead spectrum', value: frame.lead, state: leadState, color: voiceColors.lead },
    { id: 'texture', label: 'Visual topology', value: frame.texture, state: textureState, color: voiceColors.texture },
  ]
  const fftBins = Array.from({ length: 24 }, (_, index) => {
    const normalized = index / 23
    const voice = normalized < 0.3 ? frame.bass : normalized < 0.62 ? frame.drums : frame.lead
    return clamp(0.08 + voice * 0.74 + Math.sin(frame.subStep * 0.32 + index * 0.55) * 0.12 + frame.texture * 0.12)
  })

  return (
    <LazyMotion features={domAnimation}>
      <style>{`
        .mc-audio-demo {
          --audio-accent: #00d4ff;
          width: min(100%, 720px);
          display: flex;
          flex-direction: column;
          align-items: center;
          gap: 14px;
          box-sizing: border-box;
        }

        .mc-audio-panel {
          position: relative;
          width: 100%;
          min-height: 310px;
          overflow: hidden;
          border: 1px solid var(--nd-border-visible);
          border-radius: 22px;
          background:
            radial-gradient(circle at 50% 42%, color-mix(in srgb, var(--audio-accent), transparent 70%), transparent 42%),
            linear-gradient(180deg, rgba(255,255,255,.075), rgba(255,255,255,.018)),
            #050505;
          box-shadow: 0 24px 80px rgba(0,0,0,.4), 0 0 38px color-mix(in srgb, var(--audio-accent), transparent 88%);
          isolation: isolate;
        }

        .mc-audio-panel::before {
          content: '';
          position: absolute;
          inset: 0;
          z-index: 0;
          pointer-events: none;
          background:
            linear-gradient(90deg, rgba(255,255,255,.045) 1px, transparent 1px) 0 0 / 34px 34px,
            linear-gradient(180deg, rgba(255,255,255,.035) 1px, transparent 1px) 0 0 / 34px 34px;
          mask-image: radial-gradient(circle at center, #000 0 44%, transparent 74%);
          opacity: .55;
        }

        .mc-audio-canvas {
          position: absolute;
          inset: 0;
          z-index: 1;
          width: 100%;
          height: 100%;
          display: block;
        }

        .mc-audio-header,
        .mc-audio-events,
        .mc-audio-fft,
        .mc-audio-note {
          position: relative;
          z-index: 2;
        }

        .mc-audio-header {
          display: flex;
          justify-content: space-between;
          gap: 16px;
          padding: 18px;
          pointer-events: none;
        }

        .mc-audio-kicker,
        .mc-audio-tag,
        .mc-audio-note,
        .mc-audio-voice-label,
        .mc-audio-event,
        .mc-audio-bus-name {
          font-family: 'Space Mono', 'Geist Mono', monospace;
          text-transform: uppercase;
        }

        .mc-audio-kicker {
          display: block;
          color: var(--nd-text-disabled);
          font-size: 9px;
          letter-spacing: .16em;
        }

        .mc-audio-title {
          display: block;
          margin-top: 6px;
          color: var(--nd-text-display);
          font-family: 'Space Grotesk', sans-serif;
          font-size: clamp(26px, 5vw, 48px);
          font-weight: 400;
          letter-spacing: -.07em;
          line-height: .85;
        }

        .mc-audio-tag {
          align-self: flex-start;
          padding: 7px 11px;
          border: 1px solid color-mix(in srgb, var(--audio-accent), transparent 45%);
          border-radius: 999px;
          color: var(--audio-accent);
          background: rgba(0,0,0,.32);
          font-size: 10px;
          letter-spacing: .09em;
        }

        .mc-audio-note {
          position: absolute;
          right: 18px;
          bottom: 18px;
          z-index: 2;
          color: var(--audio-accent);
          font-size: 36px;
          font-weight: 700;
          letter-spacing: -.08em;
          text-shadow: 0 0 24px color-mix(in srgb, var(--audio-accent), transparent 60%);
        }

        .mc-audio-fft {
          position: absolute;
          left: 18px;
          right: 118px;
          bottom: 22px;
          display: flex;
          align-items: end;
          gap: 3px;
          height: 54px;
        }

        .mc-audio-bin {
          flex: 1;
          min-width: 3px;
          border-radius: 999px 999px 0 0;
          background: linear-gradient(180deg, var(--audio-accent), rgba(255,255,255,.08));
          box-shadow: 0 0 14px color-mix(in srgb, var(--audio-accent), transparent 74%);
        }

        .mc-audio-events {
          position: absolute;
          left: 18px;
          top: 90px;
          display: grid;
          gap: 6px;
          width: min(220px, 42%);
          pointer-events: none;
        }

        .mc-audio-event {
          width: max-content;
          max-width: 100%;
          padding: 5px 8px;
          border: 1px solid rgba(255,255,255,.08);
          border-radius: 999px;
          color: var(--nd-text-secondary);
          background: rgba(0,0,0,.32);
          font-size: 9px;
          letter-spacing: .07em;
          overflow: hidden;
          text-overflow: ellipsis;
          white-space: nowrap;
        }

        .mc-audio-mixer {
          width: 100%;
          display: grid;
          grid-template-columns: repeat(4, minmax(0, 1fr));
          gap: 8px;
        }

        .mc-audio-voice {
          min-width: 0;
          padding: 10px;
          border: 1px solid var(--nd-border);
          border-radius: 14px;
          background: rgba(0,0,0,.28);
        }

        .mc-audio-voice-label {
          display: flex;
          justify-content: space-between;
          gap: 8px;
          color: var(--nd-text-secondary);
          font-size: 9px;
          letter-spacing: .08em;
        }

        .mc-audio-voice-label strong {
          color: var(--nd-text-primary);
          font-weight: 700;
        }

        .mc-audio-meter {
          position: relative;
          height: 9px;
          margin-top: 9px;
          overflow: hidden;
          border-radius: 999px;
          background: rgba(255,255,255,.06);
        }

        .mc-audio-meter-fill {
          position: absolute;
          inset: 0 auto 0 0;
          width: 100%;
          transform-origin: left center;
          border-radius: inherit;
          box-shadow: 0 0 16px currentColor;
        }

        .mc-audio-sequencer {
          width: 100%;
          display: grid;
          grid-template-columns: repeat(16, minmax(0, 1fr));
          gap: 4px;
        }

        .mc-audio-step {
          height: 18px;
          border: 1px solid rgba(255,255,255,.08);
          border-radius: 5px;
          background: rgba(255,255,255,.035);
          transition: background 120ms ease, transform 120ms ease, border-color 120ms ease;
        }

        .mc-audio-step.is-active {
          border-color: var(--audio-accent);
          background: var(--audio-accent);
          transform: translateY(-3px);
          box-shadow: 0 0 16px color-mix(in srgb, var(--audio-accent), transparent 60%);
        }

        .mc-audio-bus {
          width: 100%;
          display: grid;
          grid-template-columns: repeat(5, minmax(0, 1fr));
          gap: 6px;
        }

        .mc-audio-bus-card {
          min-width: 0;
          padding: 8px;
          border: 1px solid var(--nd-border);
          border-radius: 12px;
          background: rgba(0,0,0,.22);
        }

        .mc-audio-bus-name {
          display: block;
          color: var(--nd-text-disabled);
          font-size: 8px;
          letter-spacing: .1em;
        }

        .mc-audio-bus-values {
          margin-top: 5px;
          color: var(--nd-text-primary);
          font-family: 'Space Grotesk', sans-serif;
          font-size: 13px;
          line-height: 1.1;
          white-space: nowrap;
          overflow: hidden;
          text-overflow: ellipsis;
        }

        @media (max-width: 680px) {
          .mc-audio-panel { min-height: 340px; }
          .mc-audio-mixer { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .mc-audio-bus { grid-template-columns: repeat(2, minmax(0, 1fr)); }
          .mc-audio-events { width: min(240px, 62%); }
        }
      `}</style>

      <div ref={containerRef} className="mc-audio-demo" style={{ '--audio-accent': activeColor } as CSSProperties}>
        <div className="mc-audio-panel">
          <AudioParticleField progress={progress} bass={bassSpring} drums={drumSpring} lead={leadSpring} texture={textureSpring} color={activeColor} />
          <div className="mc-audio-header">
            <div>
              <span className="mc-audio-kicker">three.js canvas · synthetic FFT · motion-cues</span>
              <span className="mc-audio-title">{arrangement}</span>
            </div>
            <span className="mc-audio-tag">texture/{textureState}</span>
          </div>
          <div className="mc-audio-events" aria-label="Recent cue bus events">
            {events.map((event) => <span key={event} className="mc-audio-event">{event}</span>)}
          </div>
          <div className="mc-audio-fft" aria-hidden="true">
            {fftBins.map((bin, index) => (
              <m.span
                key={index}
                className="mc-audio-bin"
                animate={{ scaleY: bin }}
                transition={{ duration: 0.12, ease: 'easeOut' }}
                style={{ transformOrigin: 'bottom center' }}
              />
            ))}
          </div>
          <span className="mc-audio-note">{note}</span>
        </div>

        <div className="mc-audio-mixer">
          {voices.map((voice) => (
            <div key={voice.id} className="mc-audio-voice">
              <div className="mc-audio-voice-label">
                <span>{voice.label}</span>
                <strong>{voice.state}</strong>
              </div>
              <div className="mc-audio-meter">
                <m.div
                  className="mc-audio-meter-fill"
                  animate={{ scaleX: voice.value }}
                  transition={{ duration: 0.12, ease: 'easeOut' }}
                  style={{ background: voice.color, color: voice.color }}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="mc-audio-sequencer" aria-label={`Sequencer step ${frame.step + 1} of 16`}>
          {Array.from({ length: 16 }, (_, index) => <span key={index} className={`mc-audio-step${index === frame.step ? ' is-active' : ''}`} />)}
        </div>

        <div className="mc-audio-bus" aria-label="CueBus triggered keys">
          {Object.entries(busSnapshot).map(([name, keys]) => (
            <div key={name} className="mc-audio-bus-card">
              <span className="mc-audio-bus-name">{name}</span>
              <div className="mc-audio-bus-values">{keys.length ? keys.join(' / ') : '—'}</div>
            </div>
          ))}
        </div>

        <CueReadout title="Arrangement cue map" cues={cueItemsFromSchema(arrangementCue.schema, arrangementColors)} active={arrangement} progress={progress} eventLabel={`${arrangement} · ${textureState}`} />
        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
