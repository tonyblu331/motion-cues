import { useState } from 'react'
import type { MotionValue } from 'motion/react'
import { useMountEffect } from '../../hooks/useMountEffect'

export interface CueReadoutItem {
  key: string
  threshold: number
  label?: string
  color?: string
}

export function cueItemsFromSchema(schema: Readonly<Record<string, number>>, colors?: Record<string, string>): CueReadoutItem[] {
  return Object.entries(schema)
    .map(([key, threshold]) => ({ key, threshold, color: colors?.[key] }))
    .sort((a, b) => a.threshold - b.threshold)
}

export default function CueReadout({
  title,
  cues,
  active,
  progress,
  eventLabel,
}: {
  title: string
  cues: CueReadoutItem[]
  active: string
  progress: MotionValue<number>
  eventLabel?: string
}) {
  const [value, setValue] = useState(() => progress.get())

  useMountEffect(() => progress.on('change', (v: number) => setValue(v)))

  return (
    <div
      style={{
        width: 'min(100%, 430px)',
        boxSizing: 'border-box',
        display: 'grid',
        gap: 10,
        padding: '11px 12px',
        border: '1px solid var(--nd-border)',
        borderRadius: 14,
        background: 'rgba(0,0,0,.32)',
        boxShadow: 'inset 0 1px 0 rgba(255,255,255,.035)',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'center' }}>
        <span
          style={{
            color: 'var(--nd-text-disabled)',
            fontFamily: "'Space Mono', 'Geist Mono', monospace",
            fontSize: 9,
            letterSpacing: '.14em',
            textTransform: 'uppercase',
          }}
        >
          {title}
        </span>
        <span
          style={{
            color: 'var(--nd-text-secondary)',
            fontFamily: "'Space Mono', 'Geist Mono', monospace",
            fontSize: 10,
            letterSpacing: '.08em',
            textTransform: 'uppercase',
          }}
        >
          {eventLabel ?? active} · {Math.round(value * 100)}%
        </span>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
        {cues.map((cue) => {
          const isActive = cue.key === active
          const color = cue.color ?? 'var(--nd-accent)'
          return (
            <button
              key={cue.key}
              type="button"
              aria-pressed={isActive}
              onClick={() => progress.set(cue.threshold)}
              title={`Jump to ${cue.key} (${Math.round(cue.threshold * 100)}%)`}
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 6,
                minHeight: 26,
                padding: '0 9px',
                borderRadius: 999,
                border: `1px solid ${isActive ? color : 'var(--nd-border-visible)'}`,
                background: isActive ? color : 'rgba(255,255,255,.025)',
                color: isActive ? '#050505' : 'var(--nd-text-secondary)',
                cursor: 'pointer',
                fontFamily: "'Space Mono', 'Geist Mono', monospace",
                fontSize: 9,
                fontWeight: isActive ? 700 : 400,
                letterSpacing: '.08em',
                textTransform: 'uppercase',
                transition: 'border-color .16s ease, color .16s ease, background .16s ease, transform .16s ease',
              }}
            >
              <span>{cue.label ?? cue.key}</span>
              <span style={{ opacity: isActive ? .62 : .45 }}>{Math.round(cue.threshold * 100)}</span>
            </button>
          )
        })}
      </div>
    </div>
  )
}
