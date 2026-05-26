import { useRef, useState } from 'react'
import type { MotionValue } from 'motion/react'
import { useMountEffect } from '../../hooks/useMountEffect'

export default function DemoControls({
  progress,
  isPlaying,
  onToggle,
}: {
  progress: MotionValue<number>
  isPlaying: boolean
  onToggle: () => void
}) {
  const [val, setVal] = useState(() => progress.get())
  const scrubbingRef = useRef(false)

  useMountEffect(() => progress.on('change', (v: number) => setVal(v)))

  const beginScrub = () => {
    if (scrubbingRef.current) return
    scrubbingRef.current = true
    if (isPlaying) onToggle()
  }

  const endScrub = () => {
    scrubbingRef.current = false
  }

  const scrubTo = (rawValue: string) => {
    if (isPlaying && !scrubbingRef.current) {
      scrubbingRef.current = true
      onToggle()
    }
    const v = parseFloat(rawValue)
    setVal(v)
    progress.set(v)
  }

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        gap: '0.55rem',
        width: '100%',
        maxWidth: '360px',
        padding: '6px',
        border: '1px solid rgba(255,255,255,.08)',
        borderRadius: 999,
        background: 'rgba(0,0,0,.22)',
      }}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-label={isPlaying ? 'Pause animation' : 'Play animation'}
        aria-pressed={isPlaying}
        style={{
          minWidth: '74px',
          height: '30px',
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 6,
          background: isPlaying ? '#f4f4f4' : 'transparent',
          border: '1px solid rgba(255,255,255,.16)',
          borderRadius: 999,
          color: isPlaying ? '#050505' : 'var(--nd-text-secondary, #b3b3b3)',
          cursor: 'pointer',
          fontFamily: "'Space Mono', 'Geist Mono', monospace",
          fontSize: 10,
          letterSpacing: '.09em',
          textTransform: 'uppercase',
          padding: '0 10px',
          flexShrink: 0,
        }}
      >
        <span aria-hidden="true">{isPlaying ? 'Ⅱ' : '▶'}</span>
        {isPlaying ? 'Pause' : 'Play'}
      </button>
      <input
        type="range"
        min="0"
        max="1"
        step="0.001"
        value={val}
        onPointerDown={beginScrub}
        onPointerUp={endScrub}
        onPointerCancel={endScrub}
        onBlur={endScrub}
        onInput={(e) => scrubTo(e.currentTarget.value)}
        onChange={(e) => scrubTo(e.currentTarget.value)}
        style={{
          flex: 1,
          height: '4px',
          background: `linear-gradient(90deg, var(--nd-text-primary, #f4f4f4) 0 ${Math.round(val * 100)}%, #262626 ${Math.round(val * 100)}% 100%)`,
          borderRadius: '2px',
          appearance: 'none',
          cursor: 'ew-resize',
          accentColor: '#f4f4f4',
        }}
        aria-label="Scrub demo progress"
      />
      <span
        aria-hidden="true"
        style={{
          minWidth: 34,
          color: 'var(--nd-text-disabled, #666)',
          fontFamily: "'Space Mono', 'Geist Mono', monospace",
          fontSize: 10,
          letterSpacing: '.06em',
          textAlign: 'right',
        }}
      >
        {Math.round(val * 100)}%
      </span>
    </div>
  )
}
