import { useMemo, useState, type CSSProperties } from 'react'
import { LazyMotion, domAnimation, m, useMotionValue, useMotionValueEvent, useSpring } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'

type DashboardMode = 'quiet' | 'live' | 'load' | 'incident'

const dashboardCue = defineCue('dashboard.mode', {
  quiet: 0,
  live: 0.22,
  load: 0.58,
  incident: 0.86,
} satisfies Record<DashboardMode, number>)

const modeColor: Record<DashboardMode, string> = {
  quiet: '#64748b',
  live: '#00cc6a',
  load: '#ffb020',
  incident: '#ff2d55',
}

const panels = [
  { label: 'requests', base: 18, unit: 'k', color: '#7dd3fc' },
  { label: 'latency', base: 42, unit: 'ms', color: '#ffb020' },
  { label: 'errors', base: 2.4, unit: '%', color: '#ff2d55' },
  { label: 'workers', base: 128, unit: '', color: '#00cc6a' },
] as const

const regions = ['iad', 'fra', 'sin', 'gru', 'syd'] as const

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

function sparkPath(index: number, value: number) {
  return Array.from({ length: 34 }, (_, i) => {
    const x = (i / 33) * 180
    const wave = Math.sin(i * 0.55 + index * 0.8 + value * 4.2) * 0.5 + 0.5
    const pulse = Math.sin(i * 0.18 + value * 7 + index) * 0.5 + 0.5
    const y = 38 - (8 + wave * 18 + pulse * value * 18)
    return `${x.toFixed(1)},${y.toFixed(1)}`
  }).join(' ')
}

export default function Dashboard() {
  const progress = useMotionValue(0)
  const spring = useSpring(progress, { stiffness: 185, damping: 24 })
  const [value, setValue] = useState(0)
  const [mode, setMode] = useState<DashboardMode>('quiet')
  const { isPlaying, toggle, containerRef } = useAutoPlay(progress, { duration: 6200 })

  useMountEffect(() => observeCue(spring, dashboardCue, {
    onEnter: (key) => setMode(key),
  }))
  useMotionValueEvent(spring, 'change', setValue)

  const rows = useMemo(() => regions.map((region, index) => {
    const load = clamp01(0.16 + value * 0.72 + Math.sin(value * 8 + index) * 0.12)
    return { region, load, color: load > 0.82 ? '#ff2d55' : load > 0.58 ? '#ffb020' : '#00cc6a' }
  }), [value])

  return (
    <LazyMotion features={domAnimation}>
      <section ref={containerRef} className="dashboard-demo" style={{ '--dashboard-accent': modeColor[mode] } as CSSProperties} aria-label="Operational dashboard demo">
        <div className="dashboard-demo__shell">
          <header className="dashboard-demo__topline">
            <span>edge telemetry</span>
            <strong>{mode}</strong>
          </header>

          <div className="dashboard-demo__grid">
            {panels.map((panel, index) => {
              const metric = panel.base + value * panel.base * (index === 2 ? 2.4 : 1.8)
              return (
                <m.article
                  key={panel.label}
                  className="dashboard-demo__metric"
                  animate={{ y: mode === 'incident' && index === 2 ? [-2, 2, 0] : 0 }}
                  transition={{ duration: 0.18 }}
                >
                  <span>{panel.label}</span>
                  <strong>{metric.toFixed(index === 2 ? 1 : 0)}{panel.unit}</strong>
                  <svg viewBox="0 0 180 44" aria-hidden="true">
                    <polyline points={sparkPath(index, value)} stroke={panel.color} />
                  </svg>
                </m.article>
              )
            })}
          </div>

          <div className="dashboard-demo__main">
            <section className="dashboard-demo__traffic" aria-label="Regional traffic load">
              {rows.map((row) => (
                <div key={row.region}>
                  <span>{row.region}</span>
                  <i style={{ '--row-load': row.load, '--row-color': row.color } as CSSProperties} />
                  <strong>{Math.round(row.load * 100)}%</strong>
                </div>
              ))}
            </section>

            <section className="dashboard-demo__radar" aria-label="System pressure radar">
              {Array.from({ length: 24 }, (_, index) => (
                <m.i
                  key={index}
                  animate={{ scaleY: 0.18 + clamp01(value + Math.sin(index * 0.7 + value * 5) * 0.24) }}
                  transition={{ duration: 0.12, ease: 'easeOut' }}
                />
              ))}
            </section>
          </div>
        </div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </section>
    </LazyMotion>
  )
}
