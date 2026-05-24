import { lazy, Suspense } from 'react'

const demos = [
  {
    id: 'health-bar', title: 'FPS Health Bar', desc: 'Segmented shield and health bars with motion-driven heartbeat and explosion effects',
    component: lazy(() => import('./HealthBar')),
  },
  {
    id: 'blast-shapes', title: 'Blast Shapes', desc: 'Interactive shape field with shockwave rings, proximity morphing, and drag physics',
    component: lazy(() => import('./BlastShapes')),
  },
  {
    id: 'audio-sync', title: 'Audio Sync', desc: 'Cue-driven orchestration of visual voices synced to live audio FFT',
    component: lazy(() => import('./AudioSync')),
  },
  {
    id: 'orchestra', title: 'Orchestra', desc: 'Multi-layer cue orchestration with particles and waveforms',
    component: lazy(() => import('./Orchestra')),
  },
  {
    id: 'card-stack', title: 'Card Stack', desc: '3D spatial choreography with depth and rotation',
    component: lazy(() => import('./CardStack')),
  },
  {
    id: 'dashboard', title: 'Dashboard', desc: 'Real-time data simulation with cue-driven sparklines',
    component: lazy(() => import('./Dashboard')),
  },
  {
    id: 'nav-morph', title: 'Nav Morph', desc: 'Navigation bar morphing with sliding active indicator',
    component: lazy(() => import('./NavMorph')),
  },
  {
    id: 'shape-morph', title: 'Shape Morph', desc: 'SVG path interpolation driven by cue thresholds',
    component: lazy(() => import('./ShapeMorph')),
  },
  {
    id: 'terminal', title: 'Terminal', desc: 'Sequential cue-driven output with phase indicators',
    component: lazy(() => import('./Terminal')),
  },
]

function Fallback() {
  return <div style={{ minHeight: 300, display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555' }}>...</div>
}

export default function DemosGrid() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(320px, 1fr))', gap: '1.5rem', maxWidth: '1040px', margin: '0 auto' }}>
      {demos.map(({ id, title, desc, component: C }) => (
        <div key={id} style={{ padding: '1.5rem', borderRadius: '12px', background: '#111', border: '1px solid #1a1a1a' }}>
          <h3 style={{ color: '#fff', margin: '0 0 0.5rem', fontFamily: "'Geist', 'Inter', -apple-system, sans-serif" }}>{title}</h3>
          <p style={{ color: '#b3b3b3', margin: '0 0 1.5rem', fontSize: '0.875rem', lineHeight: 1.5 }}>{desc}</p>
          <Suspense fallback={<Fallback />}>
            <C />
          </Suspense>
        </div>
      ))}
    </div>
  )
}
