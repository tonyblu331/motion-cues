import { useState, useRef, useEffect, useCallback, useMemo } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'

const bassCue = defineCue('bass', { silence: 0, low: 0.25, medium: 0.55, high: 0.78, peak: 1 })
const midCue = defineCue('mid', { silence: 0, low: 0.25, medium: 0.55, high: 0.78, peak: 1 })
const trebleCue = defineCue('treble', { silence: 0, low: 0.25, medium: 0.55, high: 0.78, peak: 1 })

const chords = [
  { name: 'C', freqs: [261.63, 329.63, 392.00] },
  { name: 'Am', freqs: [440.00, 261.63, 329.63] },
  { name: 'F', freqs: [349.23, 440.00, 523.25] },
  { name: 'G', freqs: [392.00, 493.88, 587.33] },
]

const W = 260
const H = 200
const CX = W / 2
const CY = H / 2

const orbCounts: Record<string, number> = { silence: 0, low: 3, medium: 6, high: 9, peak: 12 }
const orbDistances: Record<string, number> = { silence: 30, low: 45, medium: 60, high: 72, peak: 85 }
const glowScale: Record<string, number> = { silence: 0, low: 1, medium: 2, high: 3.5, peak: 6 }

function avgBins(bins: Uint8Array, start: number, end: number): number {
  let sum = 0
  for (let i = start; i < Math.min(end, bins.length); i++) sum += bins[i]
  return sum / Math.max(end - start, 1) / 255
}

export default function AudioSync() {
  const progress = useMotionValue(0.5)

  const bassMV = useMotionValue(0)
  const bassSpring = useSpring(bassMV, { stiffness: 300, damping: 28 })
  const midMV = useMotionValue(0)
  const midSpring = useSpring(midMV, { stiffness: 300, damping: 28 })
  const trebleMV = useMotionValue(0)
  const trebleSpring = useSpring(trebleMV, { stiffness: 300, damping: 28 })

  const [bassState, setBassState] = useState('silence')
  const [midState, setMidState] = useState('silence')
  const [trebleState, setTrebleState] = useState('silence')
  const [chordLabel, setChordLabel] = useState('C')
  const [beat, setBeat] = useState(false)
  const [bassVal, setBassVal] = useState(0)
  const [midVal, setMidVal] = useState(0)
  const [trebleVal, setTrebleVal] = useState(0)

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress, { duration: 3000 })

  const audioRef = useRef<{
    ctx: AudioContext
    oscs: OscillatorNode[]
    gain: GainNode
    analyser: AnalyserNode
  } | null>(null)
  const rafRef = useRef(0)
  const energyRef = useRef<number[]>([])
  const beatTimeout = useRef<ReturnType<typeof setTimeout>>(0)

  useMountEffect(() => observeCue(bassSpring, bassCue, { onEnter: (k) => setBassState(k) }))
  useMountEffect(() => observeCue(midSpring, midCue, { onEnter: (k) => setMidState(k) }))
  useMountEffect(() => observeCue(trebleSpring, trebleCue, { onEnter: (k) => setTrebleState(k) }))

  const startAudio = useCallback(() => {
    if (audioRef.current) return
    const ctx = new AudioContext()
    const analyser = ctx.createAnalyser()
    analyser.fftSize = 256
    analyser.smoothingTimeConstant = 0.8

    const gain = ctx.createGain()
    gain.gain.value = 0.12
    gain.connect(analyser)
    analyser.connect(ctx.destination)

    const oscs = [0, 1, 2].map(() => {
      const osc = ctx.createOscillator()
      osc.type = 'sawtooth'
      osc.connect(gain)
      return osc
    })

    const chord = chords[0]
    oscs.forEach((osc, i) => osc.frequency.setValueAtTime(chord.freqs[i], ctx.currentTime))
    oscs.forEach((o) => o.start())
    setChordLabel(chord.name)

    audioRef.current = { ctx, oscs, gain, analyser }

    const freqBins = new Uint8Array(analyser.frequencyBinCount)
    let lastSwitch = performance.now()
    let chordIdx = 0

    const loop = () => {
      analyser.getByteFrequencyData(freqBins)

      const bAvg = avgBins(freqBins, 0, 4)
      const mAvg = avgBins(freqBins, 4, 41)
      const tAvg = avgBins(freqBins, 41, 128)

      bassMV.set(bAvg)
      midMV.set(mAvg)
      trebleMV.set(tAvg)
      setBassVal(bAvg)
      setMidVal(mAvg)
      setTrebleVal(tAvg)

      const energy = freqBins.reduce((a, v) => a + v, 0) / freqBins.length
      energyRef.current.push(energy)
      if (energyRef.current.length > 30) energyRef.current.shift()
      const avgEnergy = energyRef.current.reduce((a, b) => a + b, 0) / energyRef.current.length

      if (energy > avgEnergy * 1.35 && energy > 18) {
        setBeat(true)
        clearTimeout(beatTimeout.current)
        beatTimeout.current = setTimeout(() => setBeat(false), 100)
      }

      const now = performance.now()
      if (now - lastSwitch > 2000) {
        lastSwitch = now
        chordIdx = (chordIdx + 1) % chords.length
        const ch = chords[chordIdx]
        oscs.forEach((osc, i) => osc.frequency.linearRampToValueAtTime(ch.freqs[i], ctx.currentTime + 0.05))
        setChordLabel(ch.name)
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
  }, [bassMV, midMV, trebleMV])

  const stopAudio = useCallback(() => {
    if (!audioRef.current) return
    cancelAnimationFrame(rafRef.current)
    clearTimeout(beatTimeout.current)
    const { ctx, oscs, gain, analyser } = audioRef.current
    try {
      oscs.forEach((o) => { try { o.stop() } catch { /* ok */ } })
      gain.disconnect()
      analyser.disconnect()
      ctx.close()
    } catch { /* ok */ }
    audioRef.current = null
    bassMV.set(0)
    midMV.set(0)
    trebleMV.set(0)
    setBassVal(0)
    setMidVal(0)
    setTrebleVal(0)
    setBassState('silence')
    setMidState('silence')
    setTrebleState('silence')
    setBeat(false)
  }, [bassMV, midMV, trebleMV])

  useEffect(() => {
    if (isPlaying) startAudio()
    else stopAudio()
    return () => stopAudio()
  }, [isPlaying, startAudio, stopAudio])

  useEffect(() => {
    const unsub = progress.on('change', (v: number) => {
      if (audioRef.current) audioRef.current.gain.gain.value = v * 0.25
    })
    return unsub
  }, [progress])

  const orbCount = orbCounts[midState]
  const orbDist = orbDistances[midState]
  const orbitAngle = (performance.now() * 0.03 * (midVal + 0.2)) % 360

  const bassRadius = 18 + bassVal * 52
  const bassColor = bassState === 'silence' ? '#1a1a1a' : bassState === 'peak' ? '#fbbf24' : bassState === 'high' ? '#f59e0b' : bassState === 'medium' ? '#d97706' : '#78350f'
  const bassGlow = glowScale[bassState]
  const bassOpacity = bassState === 'silence' ? 0.15 : 1

  const midColor = midState === 'silence' ? '#1a1a1a' : midState === 'peak' ? '#22d3ee' : midState === 'high' ? '#06b6d4' : midState === 'medium' ? '#0891b2' : '#155e75'

  const trebleCount = { silence: 0, low: 4, medium: 8, high: 14, peak: 20 }[trebleState]
  const trebleColor = trebleState === 'silence' ? '#1a1a1a' : trebleState === 'peak' ? '#fb7185' : trebleState === 'high' ? '#f43f5e' : trebleState === 'medium' ? '#e11d48' : '#881337'

  const trebleParticles = useMemo(() =>
    Array.from({ length: 24 }, (_, i) => ({
      id: i,
      angle: (i / 24) * Math.PI * 2,
      dist: 90 + Math.sin(i * 3.7) * 20,
    })), [])

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem',
        background: '#0d0d0d', padding: '1rem 1rem 0.75rem', borderRadius: '8px',
      }}>
        <div style={{
          fontFamily: "'Geist Mono', monospace", fontSize: '10px', color: '#555',
          textTransform: 'uppercase', letterSpacing: '0.15em',
          display: 'flex', gap: '1rem',
        }}>
          <span style={{ color: '#f59e0b' }}>{chordLabel}</span>
          <span style={{ color: bassState !== 'silence' ? '#f59e0b' : '#333' }}>b</span>
          <span style={{ color: midState !== 'silence' ? '#06b6d4' : '#333' }}>m</span>
          <span style={{ color: trebleState !== 'silence' ? '#f43f5e' : '#333' }}>t</span>
        </div>

        <svg width={W} height={H} style={{ overflow: 'visible' }}>
          {/* Background glow */}
          <m.circle
            cx={CX} cy={CY}
            r={bassRadius + 15}
            fill={bassColor}
            opacity={bassOpacity * 0.08}
            style={{ filter: bassState !== 'silence' ? `blur(${bassGlow * 3}px)` : 'none' }}
          />

          {/* Treble particles */}
          {trebleParticles.slice(0, trebleCount).map((p) => {
            const tx = CX + Math.cos(p.angle + (performance.now() * 0.002 * (trebleVal + 0.1)) % (Math.PI * 2)) * p.dist
            const ty = CY + Math.sin(p.angle + (performance.now() * 0.002 * (trebleVal + 0.1)) % (Math.PI * 2)) * p.dist
            return (
              <m.circle
                key={`t${p.id}`}
                cx={tx} cy={ty} r={1.5 + trebleVal * 2.5}
                fill={trebleColor}
                opacity={0.3 + trebleVal * 0.7}
              />
            )
          })}

          {/* Mid orbit ring */}
          {orbCount > 0 && (
            <g transform={`rotate(${orbitAngle}, ${CX}, ${CY})`}>
              {Array.from({ length: orbCount }, (_, i) => {
                const angle = (i / orbCount) * Math.PI * 2
                const ox = CX + Math.cos(angle) * orbDist
                const oy = CY + Math.sin(angle) * orbDist
                return (
                  <m.circle
                    key={`o${i}`}
                    cx={ox} cy={oy} r={3 + midVal * 5}
                    fill={midColor}
                    opacity={0.4 + midVal * 0.6}
                  />
                )
              })}
            </g>
          )}

          {/* Bass core */}
          <m.circle
            cx={CX} cy={CY}
            r={bassRadius}
            fill={bassColor}
            opacity={bassOpacity}
            style={{ filter: bassState !== 'silence' ? `drop-shadow(0 0 ${bassGlow}px ${bassColor})` : 'none' }}
            animate={beat ? { scale: [1, 1.08, 1] } : {}}
            transition={{ duration: 0.1 }}
          />

          {/* Inner ring accent */}
          {bassState !== 'silence' && (
            <m.circle
              cx={CX} cy={CY}
              r={bassRadius * 0.6}
              fill="none"
              stroke={bassColor}
              strokeWidth="1"
              opacity={0.3}
            />
          )}
        </svg>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
