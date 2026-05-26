import { useState } from 'react'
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

  useMountEffect(() => progress.on('change', (v: number) => setVal(v)))

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', width: '100%', maxWidth: '320px' }}>
      <button
        type="button"
        onClick={onToggle}
        aria-label={isPlaying ? 'Pause' : 'Play'}
        style={{
          width: '28px',
          height: '28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: 'transparent',
          border: '1px solid #333',
          borderRadius: '4px',
          color: '#808080',
          cursor: 'pointer',
          fontSize: '0.75rem',
          padding: 0,
          flexShrink: 0,
        }}
      >
        {isPlaying ? '⏸' : '▶'}
      </button>
      <input
        type="range"
        min="0"
        max="1"
        step="0.001"
        value={val}
        onChange={(e) => {
          const v = parseFloat(e.target.value)
          setVal(v)
          progress.set(v)
        }}
        style={{
          flex: 1,
          height: '4px',
          background: '#262626',
          borderRadius: '2px',
          appearance: 'none',
          cursor: 'pointer',
          accentColor: '#808080',
        }}
        aria-label="Progress"
      />
    </div>
  )
}
