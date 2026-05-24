import { useState, useRef, useEffect, useCallback } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'

const bassCue = defineCue('bass', { silence: 0, low: 0.25, medium: 0.55, high: 0.78, peak: 1 })
const midCue = defineCue('mid', { silence: 0, low: 0.25, medium: 0.55, high: 0.78, peak: 1 })
const trebleCue = defineCue('treble', { silence: 0, low: 0.25, medium: 0.55, high: 0.78, peak: 1 })

const chords = [
  { name: 'C', freqs: [261.63, 329.63, 392.00] },
  { name: 'Am', freqs: [440.00, 261.63, 329.63] },
  { name: 'F', freqs: [349.23, 440.00, 523.25] },
  { name: 'G', freqs: [392.00, 493.88, 587.33] },
]

const FFT_SIZE = 256
const BARS = 16
const BEAT_COUNT = 16

function binsToBars(bins: Uint8Array, start: number, end: number): number[] {
  const range = end - start
  const bars: number[] = []
  for (let i = 0; i < BARS; i++) {
    const bs = start + Math.floor((i * range) / BARS)
    const be = start + Math.floor(((i + 1) * range) / BARS)
    let sum = 0
    for (let j = bs; j < Math.min(be, bins.length); j++) sum += bins[j]
    bars.push(sum / Math.max(be - bs, 1) / 255)
  }
  return bars
}

export default function AudioSync() {
  const progress = useMotionValue(0.5)
  const spring = useSpring(progress, { stiffness: 200, damping: 20 })

  const bassMV = useMotionValue(0)
  const bassSpring = useSpring(bassMV, { stiffness: 300, damping: 30 })
  const midMV = useMotionValue(0)
  const midSpring = useSpring(midMV, { stiffness: 300, damping: 30 })
  const trebleMV = useMotionValue(0)
  const trebleSpring = useSpring(trebleMV, { stiffness: 300, damping: 30 })

  const [bassBars, setBassBars] = useState<number[]>(Array(BARS).fill(0))
  const [midBars, setMidBars] = useState<number[]>(Array(BARS).fill(0))
  const [trebleBars, setTrebleBars] = useState<number[]>(Array(BARS).fill(0))
  const [waveform, setWaveform] = useState<number[]>(Array(64).fill(0.5))
  const [beats, setBeats] = useState<boolean[]>(Array(BEAT_COUNT).fill(false))
  const [bassCueState, setBassCueState] = useState('silence')
  const [midCueState, setMidCueState] = useState('silence')
  const [trebleCueState, setTrebleCueState] = useState('silence')
  const [chordLabel, setChordLabel] = useState('C')
  const [bassLevel, setBassLevel] = useState(0)

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress, { duration: 3000 })

  const audioRef = useRef<{
    ctx: AudioContext
    oscs: OscillatorNode[]
    gain: GainNode
    analyser: AnalyserNode
  } | null>(null)
  const rafRef = useRef(0)
  const chordIdxRef = useRef(0)
  const chordTimerRef = useRef(0)
  const beatIdxRef = useRef(0)
  const energyRef = useRef<number[]>([])

  useMountEffect(() => observeCue(bassSpring, bassCue, { onEnter: (k) => setBassCueState(k) }))
  useMountEffect(() => observeCue(midSpring, midCue, { onEnter: (k) => setMidCueState(k) }))
  useMountEffect(() => observeCue(trebleSpring, trebleCue, { onEnter: (k) => setTrebleCueState(k) }))

  const startAudio = useCallback(() => {
    if (audioRef.current) return
    const ctx = new AudioContext()
    const analyser = ctx.createAnalyser()
    analyser.fftSize = FFT_SIZE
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
    oscs.forEach((osc, i) => {
      osc.frequency.setValueAtTime(chord.freqs[i], ctx.currentTime)
      osc.start()
    })
    setChordLabel(chord.name)

    audioRef.current = { ctx, oscs, gain, analyser }

    const freqBins = new Uint8Array(analyser.frequencyBinCount)
    const timeData = new Uint8Array(analyser.fftSize)
    let lastSwitch = performance.now()

    const loop = () => {
      analyser.getByteFrequencyData(freqBins)
      analyser.getByteTimeDomainData(timeData)

      const bBars = binsToBars(freqBins, 0, 4)
      const mBars = binsToBars(freqBins, 4, 41)
      const tBars = binsToBars(freqBins, 41, 128)

      const bAvg = bBars.reduce((a, b) => a + b, 0) / BARS
      const mAvg = mBars.reduce((a, b) => a + b, 0) / BARS
      const tAvg = tBars.reduce((a, b) => a + b, 0) / BARS

      setBassBars(bBars)
      setMidBars(mBars)
      setTrebleBars(tBars)

      bassMV.set(bAvg)
      midMV.set(mAvg)
      trebleMV.set(tAvg)
      setBassLevel(bAvg)

      const waveVals: number[] = []
      for (let i = 0; i < 64; i++) {
        waveVals.push(timeData[Math.floor((i / 64) * timeData.length)] / 255)
      }
      setWaveform(waveVals)

      const energy = freqBins.reduce((a, v) => a + v, 0) / freqBins.length
      energyRef.current.push(energy)
      if (energyRef.current.length > 30) energyRef.current.shift()

      const avgEnergy = energyRef.current.reduce((a, b) => a + b, 0) / energyRef.current.length
      if (energy > avgEnergy * 1.4 && energy > 20) {
        setBeats((prev) => {
          const next = [...prev]
          next[beatIdxRef.current % BEAT_COUNT] = true
          return next
        })
        beatIdxRef.current++
        setTimeout(() => {
          setBeats((prev) => {
            const next = [...prev]
            next[(beatIdxRef.current - 1 + BEAT_COUNT) % BEAT_COUNT] = false
            return next
          })
        }, 120)
      }

      const now = performance.now()
      if (now - lastSwitch > 2000) {
        lastSwitch = now
        chordIdxRef.current = (chordIdxRef.current + 1) % chords.length
        const ch = chords[chordIdxRef.current]
        oscs.forEach((osc, i) => {
          osc.frequency.linearRampToValueAtTime(ch.freqs[i], ctx.currentTime + 0.05)
        })
        setChordLabel(ch.name)
      }

      rafRef.current = requestAnimationFrame(loop)
    }

    rafRef.current = requestAnimationFrame(loop)
  }, [bassMV, midMV, trebleMV])

  const stopAudio = useCallback(() => {
    if (!audioRef.current) return
    cancelAnimationFrame(rafRef.current)
    const { ctx, oscs, gain, analyser } = audioRef.current
    try {
      oscs.forEach((o) => { try { o.stop() } catch { /* already stopped */ } })
      gain.disconnect()
      analyser.disconnect()
      ctx.close()
    } catch { /* cleanup */ }
    audioRef.current = null
    setBassBars(Array(BARS).fill(0))
    setMidBars(Array(BARS).fill(0))
    setTrebleBars(Array(BARS).fill(0))
    setWaveform(Array(64).fill(0.5))
    setBeats(Array(BEAT_COUNT).fill(false))
    setBassLevel(0)
    bassMV.set(0)
    midMV.set(0)
    trebleMV.set(0)
  }, [bassMV, midMV, trebleMV])

  useEffect(() => {
    if (isPlaying) startAudio()
    else stopAudio()
    return () => stopAudio()
  }, [isPlaying, startAudio, stopAudio])

  useEffect(() => {
    const unsub = spring.on('change', (v: number) => {
      if (audioRef.current) {
        audioRef.current.gain.gain.value = v * 0.25
      }
    })
    return unsub
  }, [spring])

  const barGap = 2
  const barW = (280 - (BARS - 1) * barGap) / BARS
  const maxH = 40

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{
        display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1rem',
        background: '#0d0d0d', padding: '1rem 1.25rem', borderRadius: '8px',
      }}>
        <div style={{
          display: 'flex', alignItems: 'center', gap: '0.75rem',
          fontFamily: "'Geist Mono', monospace", fontSize: '11px', color: '#555',
          textTransform: 'uppercase', letterSpacing: '0.1em',
        }}>
          <span style={{ color: '#f59e0b' }}>{chordLabel}</span>
          <span style={{ width: '1px', height: '12px', background: '#222' }} />
          <span style={{ color: bassCueState !== 'silence' ? '#f59e0b' : '#333' }}>bass</span>
          <span style={{ color: midCueState !== 'silence' ? '#06b6d4' : '#333' }}>mid</span>
          <span style={{ color: trebleCueState !== 'silence' ? '#f43f5e' : '#333' }}>treb</span>
        </div>

        <svg width="280" height="150" style={{ overflow: 'visible' }}>
          {/* Bass bars */}
          <g transform="translate(0, 10)">
            {bassBars.map((v, i) => (
              <m.rect
                key={`b${i}`}
                x={i * (barW + barGap)}
                y={maxH - v * maxH}
                width={barW}
                height={v * maxH}
                fill="#f59e0b"
                rx={1}
              />
            ))}
          </g>

          {/* Mid bars */}
          <g transform="translate(0, 55)">
            {midBars.map((v, i) => (
              <m.rect
                key={`m${i}`}
                x={i * (barW + barGap)}
                y={maxH - v * maxH}
                width={barW}
                height={v * maxH}
                fill="#06b6d4"
                rx={1}
              />
            ))}
          </g>

          {/* Treble bars */}
          <g transform="translate(0, 100)">
            {trebleBars.map((v, i) => (
              <m.rect
                key={`t${i}`}
                x={i * (barW + barGap)}
                y={maxH - v * maxH}
                width={barW}
                height={v * maxH}
                fill="#f43f5e"
                rx={1}
              />
            ))}
          </g>
        </svg>

        {/* Waveform */}
        <svg width="280" height="32" style={{ overflow: 'visible' }}>
          <rect x="0" y="0" width="280" height="32" fill="#111" rx="2" />
          <polyline
            fill="none"
            stroke="#333"
            strokeWidth="1"
            points={waveform.map((v, i) => `${(i / 63) * 280},${4 + v * 24}`).join(' ')}
          />
        </svg>

        {/* Beat dots */}
        <div style={{ display: 'flex', gap: '3px', justifyContent: 'center' }}>
          {beats.map((b, i) => (
            <div
              key={i}
              style={{
                width: '6px', height: '6px', borderRadius: '50%',
                background: b ? '#f59e0b' : '#1a1a1a',
                transition: 'background 0.08s',
              }}
            />
          ))}
        </div>

        {/* Cue indicators */}
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(bassCue).map((key) => {
            const active = [bassCueState, midCueState, trebleCueState].includes(key)
            const color = bassCueState === key ? '#f59e0b' : midCueState === key ? '#06b6d4' : '#f43f5e'
            return (
              <span key={key} style={{
                padding: '0.2rem 0.6rem', borderRadius: '999px',
                background: active ? color : 'transparent',
                color: active ? '#000' : '#555',
                border: `1px solid ${active ? color : '#222'}`,
                fontSize: '0.75rem', textTransform: 'capitalize',
              }}>
                {key}
              </span>
            )
          })}
        </div>

        {/* Controls */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', maxWidth: '280px' }}>
          <button
            type="button"
            onClick={toggle}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            style={{
              width: '28px', height: '28px', display: 'flex', alignItems: 'center', justifyContent: 'center',
              background: 'transparent', border: '1px solid #333', borderRadius: '4px',
              color: '#808080', cursor: 'pointer', fontSize: '0.75rem', padding: 0, flexShrink: 0,
            }}
          >
            {isPlaying ? '⏸' : '▶'}
          </button>
          <input
            type="range"
            min="0"
            max="1"
            step="0.01"
            defaultValue="0.5"
            onChange={(e) => progress.set(parseFloat(e.target.value))}
            style={{ flex: 1, height: '4px', accentColor: '#808080', cursor: 'pointer' }}
            aria-label="Gain"
          />
        </div>
      </div>
    </LazyMotion>
  )
}
