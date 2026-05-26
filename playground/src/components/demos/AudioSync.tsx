import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import * as THREE from 'three'
import { LazyMotion, domAnimation, m, type MotionValue, useMotionValue, useSpring } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import DemoControls from './DemoControls'

declare global {
  interface Window {
    webkitAudioContext?: typeof AudioContext
  }
}

const AUDIO_SRC = '/motion-cues/audio/technological-messup.ogg'
const arrangementCue = defineCue('arrangement', { intro: 0, build: 0.2, drop: 0.46, bloom: 0.72, outro: 0.9 })
const beatCue = defineCue('beat', { rest: 0, ghost: 0.22, pulse: 0.42, hit: 0.68, slam: 0.86 })

const arrangementColors: Record<string, string> = {
  intro: '#7dd3fc',
  build: '#00cc6a',
  drop: '#ff2d55',
  bloom: '#f4f4f4',
  outro: '#ffb020',
}

const voiceColors = {
  bass: '#ffb020',
  beat: '#ff2d55',
  lead: '#7dd3fc',
}

const notePaths = [
  'M10 4h3v19a5 5 0 1 1-3-4.58V4Zm3 2v3.2l8-2.4V3.6L13 6Z',
  'M14 3h3v16.6a4.7 4.7 0 1 1-3-4.2V3Zm3 2.4v2.9l6-1.8V3.6l-6 1.8Z',
  'M8 6h3v14a4.6 4.6 0 1 1-3-4.34V6Zm11-2h3v14a4.6 4.6 0 1 1-3-4.34V4ZM11 7.2l8-2.1v3.2l-8 2.1V7.2Z',
] as const

interface AudioFrame {
  step: number
  phrase: number
  energy: number
  bass: number
  beat: number
  lead: number
  space: number
}

type AudioStyle = CSSProperties & {
  '--audio-accent': string
  '--audio-energy': number
  '--audio-bass': number
  '--audio-space': number
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

function cueFor(schema: Readonly<Record<string, number>>, value: number) {
  return Object.entries(schema)
    .sort((a, b) => b[1] - a[1])
    .find(([, threshold]) => value >= threshold)?.[0] ?? Object.keys(schema)[0]!
}

function computeIdleFrame(value: number): AudioFrame {
  const p = clamp01(value)
  const subStep = Math.floor(p * 128) % 128
  const step = subStep % 16
  const phrase = Math.floor(subStep / 16)
  const lfo = (Math.sin(p * Math.PI * 18) + 1) / 2
  const build = p < 0.46 ? 0.32 + p * 1.2 : p < 0.72 ? 0.9 : 0.62
  const bass = clamp01(build * (0.22 + lfo * 0.3))
  const beat = clamp01(build * (0.18 + Math.max(0, Math.sin(p * Math.PI * 32)) * 0.5))
  const lead = clamp01(0.18 + lfo * 0.32)
  const space = clamp01(0.26 + p * 0.45 + lfo * 0.12)

  return {
    step,
    phrase,
    energy: clamp01(bass * 0.34 + beat * 0.38 + lead * 0.18 + space * 0.16),
    bass,
    beat,
    lead,
    space,
  }
}

function averageBand(data: Uint8Array, from: number, to: number) {
  let total = 0
  const start = Math.max(0, Math.min(data.length - 1, from))
  const end = Math.max(start + 1, Math.min(data.length, to))
  for (let i = start; i < end; i += 1) total += data[i] ?? 0
  return clamp01((total / (end - start)) / 255)
}

function computeAudioFrame(progressValue: number, frequencyData: Uint8Array, timeData: Uint8Array): AudioFrame {
  const fallback = computeIdleFrame(progressValue)
  const bass = clamp01(averageBand(frequencyData, 1, 10) * 1.8)
  const lowMid = averageBand(frequencyData, 10, 38)
  const highMid = averageBand(frequencyData, 38, 92)
  const air = averageBand(frequencyData, 92, 180)
  let rms = 0

  for (let i = 0; i < timeData.length; i += 1) {
    const centered = ((timeData[i] ?? 128) - 128) / 128
    rms += centered * centered
  }

  const transient = clamp01(Math.sqrt(rms / timeData.length) * 2.8)
  const beat = clamp01(transient * 0.72 + lowMid * 0.62)
  const lead = clamp01(highMid * 1.18 + air * 0.62)
  const space = clamp01(0.18 + air * 1.1 + highMid * 0.32)

  return {
    ...fallback,
    bass,
    beat,
    lead,
    space,
    energy: clamp01(bass * 0.34 + beat * 0.36 + lead * 0.22 + space * 0.16),
  }
}

function AudioParticleField({
  progress,
  bass,
  beat,
  lead,
  space,
  color,
}: {
  progress: MotionValue<number>
  bass: MotionValue<number>
  beat: MotionValue<number>
  lead: MotionValue<number>
  space: MotionValue<number>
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

    const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: false, powerPreference: 'high-performance' })
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5))
    renderer.setClearColor(0x000000, 0)

    const scene = new THREE.Scene()
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 120)
    camera.position.set(0, 0, 22)

    const count = 960
    const bins = 96
    const lanes = count / bins
    const positions = new Float32Array(count * 3)
    const colors = new Float32Array(count * 3)
    const baseAngle = new Float32Array(count)
    const baseRadius = new Float32Array(count)
    const seed = new Float32Array(count)

    for (let i = 0; i < count; i += 1) {
      const bin = i % bins
      const lane = Math.floor(i / bins)
      const binNorm = bin / (bins - 1)
      const laneNorm = lane / (lanes - 1)
      baseAngle[i] = binNorm * Math.PI * 2 + laneNorm * 0.28
      baseRadius[i] = 1.4 + laneNorm * 9.4 + Math.sin(bin * 0.41) * 0.24
      seed[i] = ((i * 48271) % 2147483647) / 2147483647
    }

    const geometry = new THREE.BufferGeometry()
    const positionAttribute = new THREE.BufferAttribute(positions, 3)
    const colorAttribute = new THREE.BufferAttribute(colors, 3)
    geometry.setAttribute('position', positionAttribute)
    geometry.setAttribute('color', colorAttribute)

    const material = new THREE.PointsMaterial({
      size: 0.12,
      vertexColors: true,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    })

    const particles = new THREE.Points(geometry, material)
    scene.add(particles)

    const orbitalGeometry = new THREE.TorusGeometry(7.4, 0.01, 8, 160)
    const orbitalMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, blending: THREE.AdditiveBlending })
    const orbital = new THREE.Mesh(orbitalGeometry, orbitalMaterial)
    scene.add(orbital)

    const accent = new THREE.Color()
    const bassColor = new THREE.Color(voiceColors.bass)
    const beatColor = new THREE.Color(voiceColors.beat)
    const leadColor = new THREE.Color(voiceColors.lead)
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

    const observer = new ResizeObserver(resize)
    observer.observe(canvas.parentElement ?? canvas)
    resize()

    let raf = 0
    const render = () => {
      const t = clock.getElapsedTime()
      const p = progress.get()
      const bassValue = bass.get()
      const beatValue = beat.get()
      const leadValue = lead.get()
      const spaceValue = space.get()
      const energy = clamp01((bassValue + beatValue + leadValue) / 2.25)
      accent.set(colorRef.current)

      for (let i = 0; i < count; i += 1) {
        const bin = i % bins
        const binNorm = bin / (bins - 1)
        const band = binNorm < 0.28 ? bassValue : binNorm < 0.62 ? beatValue : leadValue
        const fft = (Math.sin(binNorm * Math.PI * (6 + leadValue * 10) + p * Math.PI * 26 + seed[i] * 6) + 1) / 2
        const spatialNoise = Math.sin(seed[i] * 11 + t * (0.55 + spaceValue) + binNorm * 9 + p * 14)
        const transient = Math.max(0, Math.sin((p * 128 + binNorm * 18 + seed[i] * 2) * Math.PI))
        const radius = baseRadius[i] * (0.64 + fft * (0.22 + band * 0.72) + transient * beatValue * 0.2 + spaceValue * 0.18)
        const angle = baseAngle[i] + p * (1.1 + spaceValue * 3.4) + spatialNoise * 0.08
        const ix = i * 3

        positions[ix] = Math.cos(angle) * radius
        positions[ix + 1] = Math.sin(angle * 1.06 + spatialNoise * 0.28) * radius * (0.48 + spaceValue * 0.28)
        positions[ix + 2] = spatialNoise * (1.4 + band * 5.2 + energy * 2.4)

        scratch.copy(binNorm < 0.28 ? bassColor : binNorm < 0.62 ? beatColor : leadColor).lerp(accent, 0.28 + spaceValue * 0.28)
        const brightness = 0.42 + band * 0.7 + fft * 0.3
        colors[ix] = scratch.r * brightness
        colors[ix + 1] = scratch.g * brightness
        colors[ix + 2] = scratch.b * brightness
      }

      positionAttribute.needsUpdate = true
      colorAttribute.needsUpdate = true
      material.size = 0.09 + energy * 0.065 + beatValue * 0.045
      particles.rotation.y = Math.sin(t * 0.28) * (0.1 + spaceValue * 0.35)
      particles.rotation.z = -p * Math.PI * (0.15 + spaceValue * 0.18)
      orbitalMaterial.color.set(colorRef.current)
      orbitalMaterial.opacity = 0.05 + energy * 0.18
      orbital.scale.setScalar(0.82 + spaceValue * 0.46 + bassValue * 0.12)
      orbital.rotation.z = p * Math.PI * 2
      camera.position.z = 22 - beatValue * 4.2
      renderer.render(scene, camera)
      raf = requestAnimationFrame(render)
    }

    render()

    return () => {
      cancelAnimationFrame(raf)
      observer.disconnect()
      geometry.dispose()
      material.dispose()
      orbitalGeometry.dispose()
      orbitalMaterial.dispose()
      renderer.dispose()
    }
  }, [bass, beat, lead, progress, space])

  return <canvas ref={canvasRef} className="audio-sync__canvas" aria-label="3D FFT particle field" />
}

export default function AudioSync() {
  const initialFrame = computeIdleFrame(0)
  const containerRef = useRef<HTMLElement>(null)
  const audioRef = useRef<HTMLAudioElement>(null)
  const audioContextRef = useRef<AudioContext | null>(null)
  const analyserRef = useRef<AnalyserNode | null>(null)
  const sourceRef = useRef<MediaElementAudioSourceNode | null>(null)
  const rafRef = useRef(0)
  const isPlayingRef = useRef(false)
  const lastUiStepRef = useRef(-1)
  const progress = useMotionValue(0)
  const arrangementSpring = useSpring(progress, { stiffness: 150, damping: 24 })
  const bassMV = useMotionValue(initialFrame.bass)
  const beatMV = useMotionValue(initialFrame.beat)
  const leadMV = useMotionValue(initialFrame.lead)
  const spaceMV = useMotionValue(initialFrame.space)
  const beatPulseMV = useMotionValue(Math.max(initialFrame.beat, initialFrame.bass * 0.74))
  const bassSpring = useSpring(bassMV, { stiffness: 360, damping: 30 })
  const beatSpring = useSpring(beatMV, { stiffness: 470, damping: 28 })
  const leadSpring = useSpring(leadMV, { stiffness: 290, damping: 26 })
  const spaceSpring = useSpring(spaceMV, { stiffness: 190, damping: 24 })
  const beatPulseSpring = useSpring(beatPulseMV, { stiffness: 520, damping: 30 })
  const [frame, setFrame] = useState<AudioFrame>(() => initialFrame)
  const [arrangement, setArrangement] = useState('intro')
  const [isPlaying, setIsPlaying] = useState(false)

  const applyFrame = (next: AudioFrame, position: number, forceUi = false) => {
    bassMV.set(next.bass)
    beatMV.set(next.beat)
    leadMV.set(next.lead)
    spaceMV.set(next.space)
    beatPulseMV.set(Math.max(next.beat, next.bass * 0.74))
    setArrangement(cueFor(arrangementCue.schema, position))

    if (forceUi || next.step !== lastUiStepRef.current) {
      lastUiStepRef.current = next.step
      setFrame(next)
    }
  }

  const ensureAudioGraph = async () => {
    const audio = audioRef.current
    if (!audio) return null

    const AudioContextCtor = window.AudioContext || window.webkitAudioContext
    const context = audioContextRef.current ?? new AudioContextCtor()
    audioContextRef.current = context

    if (!analyserRef.current) {
      const analyser = context.createAnalyser()
      analyser.fftSize = 1024
      analyser.smoothingTimeConstant = 0.72
      analyserRef.current = analyser
      sourceRef.current = context.createMediaElementSource(audio)
      sourceRef.current.connect(analyser)
      analyser.connect(context.destination)
    }

    if (context.state === 'suspended') await context.resume()
    return analyserRef.current
  }

  const sampleAudio = () => {
    const audio = audioRef.current
    const analyser = analyserRef.current
    if (!audio || !analyser) return

    const frequencyData = new Uint8Array(analyser.frequencyBinCount)
    const timeData = new Uint8Array(analyser.fftSize)

    const tick = () => {
      if (!audio.duration || Number.isNaN(audio.duration)) {
        rafRef.current = requestAnimationFrame(tick)
        return
      }

      analyser.getByteFrequencyData(frequencyData)
      analyser.getByteTimeDomainData(timeData)
      const position = clamp01(audio.currentTime / audio.duration)
      progress.set(position)
      applyFrame(computeAudioFrame(position, frequencyData, timeData), position)

      if (!audio.paused) rafRef.current = requestAnimationFrame(tick)
    }

    cancelAnimationFrame(rafRef.current)
    rafRef.current = requestAnimationFrame(tick)
  }

  const toggle = async () => {
    const audio = audioRef.current
    if (!audio) return

    if (isPlayingRef.current) {
      audio.pause()
      isPlayingRef.current = false
      setIsPlaying(false)
      return
    }

    const analyser = await ensureAudioGraph()
    if (!analyser) return
    if (audio.ended) audio.currentTime = 0
    await audio.play()
    isPlayingRef.current = true
    setIsPlaying(true)
    sampleAudio()
  }

  useMountEffect(() => observeCue(arrangementSpring, arrangementCue, {
    onEnter: (key) => setArrangement(key),
  }))
  useMountEffect(() => observeCue(beatPulseSpring, beatCue, {
    onEnter: () => setFrame((current) => ({ ...current })),
  }))

  useMountEffect(() => progress.on('change', (value: number) => {
    const audio = audioRef.current
    if (audio?.duration && !isPlayingRef.current) {
      const nextTime = value * audio.duration
      if (Math.abs(audio.currentTime - nextTime) > 0.25) audio.currentTime = nextTime
    }
    if (!isPlayingRef.current) applyFrame(computeIdleFrame(value), value, true)
  }))

  useEffect(() => () => {
    cancelAnimationFrame(rafRef.current)
    void audioContextRef.current?.close()
  }, [])

  useEffect(() => {
    const audio = audioRef.current
    if (!audio) return

    const handleEnded = () => {
      isPlayingRef.current = false
      setIsPlaying(false)
      progress.set(0)
    }

    audio.addEventListener('ended', handleEnded)
    return () => audio.removeEventListener('ended', handleEnded)
  }, [progress])

  const activeColor = arrangementColors[arrangement] ?? arrangementColors.intro
  const notes = useMemo(() => Array.from({ length: 7 }, (_, index) => ({
    id: `${frame.phrase}-${frame.step}-${index}`,
    path: notePaths[(frame.step + index) % notePaths.length]!,
    x: 14 + ((index * 19 + frame.step * 7) % 72),
    y: 28 + ((index * 11 + frame.phrase * 9) % 42),
    delay: index * 0.045,
  })), [frame.phrase, frame.step])
  const style: AudioStyle = {
    '--audio-accent': activeColor,
    '--audio-energy': frame.energy,
    '--audio-bass': frame.bass,
    '--audio-space': frame.space,
  }

  return (
    <LazyMotion features={domAnimation}>
      <m.section
        ref={containerRef}
        className="audio-sync"
        style={style}
        animate={{ scale: 1 + frame.beat * 0.004 }}
        transition={{ duration: 0.12, ease: 'easeOut' }}
        aria-label="Audio reactive FFT particle demo using a CC0 music track"
      >
        <audio ref={audioRef} src={AUDIO_SRC} preload="auto" />
        <AudioParticleField progress={progress} bass={bassSpring} beat={beatSpring} lead={leadSpring} space={spaceSpring} color={activeColor} />

        <div className="audio-sync__shade" aria-hidden="true" />
        <div className="audio-sync__rings" aria-hidden="true" />

        <div className="audio-sync__notes" aria-hidden="true">
          {notes.map((note) => (
            <m.svg
              key={note.id}
              className="audio-sync__note"
              viewBox="0 0 28 28"
              style={{ left: `${note.x}%`, top: `${note.y}%` }}
              animate={{ y: [26, -36], opacity: [0, 0.82, 0], scale: [0.72, 1.18, 0.92], rotate: [-6, 4, 10] }}
              transition={{ duration: 1.38, delay: note.delay, repeat: Infinity, repeatDelay: 0.72, ease: 'easeOut' }}
            >
              <path d={note.path} />
            </m.svg>
          ))}
        </div>

        <div className="audio-sync__controls">
          <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
        </div>
      </m.section>
    </LazyMotion>
  )
}
