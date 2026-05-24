import { useState, lazy, Suspense, type FC } from 'react'

import healthBarCode from './HealthBar.tsx?raw'
import blastShapesCode from './BlastShapes.tsx?raw'
import audioSyncCode from './AudioSync.tsx?raw'
import orchestraCode from './Orchestra.tsx?raw'
import cardStackCode from './CardStack.tsx?raw'
import dashboardCode from './Dashboard.tsx?raw'
import navMorphCode from './NavMorph.tsx?raw'
import shapeMorphCode from './ShapeMorph.tsx?raw'
import terminalCode from './Terminal.tsx?raw'

interface DemoDef {
  id: string
  title: string
  desc: string
  span: number
  component: FC
  code: string
}

const demos: DemoDef[] = [
  { id: 'health-bar', title: 'FPS Health Bar', desc: 'Segmented shield and health bars with motion-driven heartbeat and explosion effects', span: 2, component: lazy(() => import('./HealthBar')), code: healthBarCode },
  { id: 'dashboard', title: 'Dashboard', desc: 'Real-time data simulation with cue-driven sparklines', span: 1, component: lazy(() => import('./Dashboard')), code: dashboardCode },
  { id: 'terminal', title: 'Terminal', desc: 'Sequential cue-driven output with phase indicators', span: 1, component: lazy(() => import('./Terminal')), code: terminalCode },
  { id: 'blast-shapes', title: 'Blast Shapes', desc: 'Interactive shape field with shockwave rings, proximity morphing, and drag physics', span: 2, component: lazy(() => import('./BlastShapes')), code: blastShapesCode },
  { id: 'nav-morph', title: 'Nav Morph', desc: 'Navigation bar morphing with sliding active indicator', span: 1, component: lazy(() => import('./NavMorph')), code: navMorphCode },
  { id: 'card-stack', title: 'Card Stack', desc: '3D spatial choreography with depth and rotation', span: 1, component: lazy(() => import('./CardStack')), code: cardStackCode },
  { id: 'audio-sync', title: 'Audio Sync', desc: 'Cue-driven orchestration of visual voices synced to live audio FFT', span: 2, component: lazy(() => import('./AudioSync')), code: audioSyncCode },
  { id: 'orchestra', title: 'Orchestra', desc: 'Multi-layer cue orchestration with particles and waveforms', span: 1, component: lazy(() => import('./Orchestra')), code: orchestraCode },
  { id: 'shape-morph', title: 'Shape Morph', desc: 'SVG path interpolation driven by cue thresholds', span: 1, component: lazy(() => import('./ShapeMorph')), code: shapeMorphCode },
]

function Fallback() {
  return <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#555', height: 160 }}>...</div>
}

function CodeBlock({ code }: { code: string }) {
  const lines = code.split('\n')
  return (
    <pre style={{
      margin: 0, fontSize: '0.65rem', lineHeight: 1.5, overflow: 'auto', maxHeight: '400px',
      color: '#b3b3b3', fontFamily: "'Geist Mono', 'Fira Code', monospace", whiteSpace: 'pre',
    }}>
      {lines.slice(0, 120).map((line, i) => {
        const trimmed = line.trimStart()
        const indent = line.length - trimmed.length
        const isKeyword = /^(import|export|const|let|function|return|if|else|switch|case|default|class|interface|type)\b/.test(trimmed)
        const isString = /^['"`]/.test(trimmed)
        const isComment = /^\/\//.test(trimmed)
        const isJSX = /^<|^\}|^\w+\s*[:=]\s*\(/.test(trimmed) || /\{$/.test(trimmed)
        let color = '#b3b3b3'
        if (isComment) color = '#555'
        else if (isKeyword) color = '#6366f1'
        else if (isString) color = '#10b981'
        else if (isJSX) color = '#e6e6e6'
        else if (/\d/.test(trimmed[0]!)) color = '#f59e0b'
        return (
          <div key={i} style={{ color }}>
            {'\u00A0'.repeat(indent)}{trimmed}
          </div>
        )
      })}
      {lines.length > 120 && <div style={{ color: '#555' }}>... {lines.length - 120} more lines</div>}
    </pre>
  )
}

export default function DemosGrid() {
  const [flipped, setFlipped] = useState<Set<string>>(new Set())

  const toggleFlip = (id: string) => {
    setFlipped(prev => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(2, 1fr)', gap: '1.5rem', maxWidth: '1280px', margin: '0 auto' }}>
      {demos.map(({ id, title, desc, span, component: C, code }) => (
        <div key={id} style={{ gridColumn: `span ${span}`, perspective: '1000px' }}>
          <div style={{
            position: 'relative', transformStyle: 'preserve-3d',
            transition: 'transform 0.45s ease',
            transform: flipped.has(id) ? 'rotateY(180deg)' : 'rotateY(0deg)',
            minHeight: 400, display: 'flex',
          }}>
            {/* Front */}
            <div style={{
              backfaceVisibility: 'hidden',
              padding: '1.5rem', borderRadius: '12px', background: '#111', border: '1px solid #1a1a1a',
              position: 'relative', width: '100%', display: 'flex', flexDirection: 'column',
            }}>
              <h3 style={{ color: '#fff', margin: '0 0 0.35rem', fontFamily: "'Geist', 'Inter', -apple-system, sans-serif", fontSize: '1.05rem' }}>{title}</h3>
              <p style={{ color: '#b3b3b3', margin: '0 0 1rem', fontSize: '0.8rem', lineHeight: 1.5 }}>{desc}</p>
              <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <Suspense fallback={<Fallback />}>
                  <C />
                </Suspense>
              </div>
              <button type="button" onClick={() => toggleFlip(id)}
                style={{
                  position: 'absolute', top: '0.75rem', right: '0.75rem',
                  background: 'rgba(255,255,255,0.04)', border: '1px solid rgba(255,255,255,0.08)',
                  borderRadius: '6px', color: '#666', cursor: 'pointer',
                  fontSize: '0.7rem', padding: '0.25rem 0.5rem',
                  fontFamily: "'Geist Mono', monospace",
                  transition: 'color 0.15s, background 0.15s',
                }}
                onMouseEnter={(e) => { e.currentTarget.style.color = '#888'; e.currentTarget.style.background = 'rgba(255,255,255,0.08)' }}
                onMouseLeave={(e) => { e.currentTarget.style.color = '#666'; e.currentTarget.style.background = 'rgba(255,255,255,0.04)' }}
              >
                {'</>'} code
              </button>
            </div>

            {/* Back */}
            <div style={{
              backfaceVisibility: 'hidden',
              transform: 'rotateY(180deg)',
              padding: '1.5rem', borderRadius: '12px', background: '#111', border: '1px solid #1a1a1a',
              width: '100%', overflow: 'hidden',
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.75rem' }}>
                <span style={{ color: '#555', fontSize: '0.7rem', fontFamily: "'Geist Mono', monospace" }}>{id}.tsx</span>
                <button type="button" onClick={() => toggleFlip(id)}
                  style={{
                    background: 'transparent', border: '1px solid rgba(255,255,255,0.08)',
                    borderRadius: '6px', color: '#666', cursor: 'pointer',
                    fontSize: '0.7rem', padding: '0.2rem 0.5rem',
                    fontFamily: "'Geist Mono', monospace",
                  }}
                >
                  demo
                </button>
              </div>
              <CodeBlock code={code} />
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
