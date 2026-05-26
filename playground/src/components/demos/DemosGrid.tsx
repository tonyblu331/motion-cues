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
  span: 1 | 2
  component: FC
  code: string
}

const demos: DemoDef[] = [
  { id: 'health-bar', title: 'FPS Health Bar', desc: 'Videogame parallelogram vitals HUD with cue-driven damage, pulse, and moving armor segments', span: 2, component: lazy(() => import('./HealthBar')), code: healthBarCode },
  { id: 'dashboard', title: 'Dashboard', desc: 'Real-time data simulation with cue-driven sparklines', span: 1, component: lazy(() => import('./Dashboard')), code: dashboardCode },
  { id: 'terminal', title: 'Terminal', desc: 'Sequential cue-driven output with phase indicators', span: 1, component: lazy(() => import('./Terminal')), code: terminalCode },
  { id: 'blast-shapes', title: 'Blast Shapes', desc: 'Interactive shape field with shockwave rings and drag physics', span: 2, component: lazy(() => import('./BlastShapes')), code: blastShapesCode },
  { id: 'nav-morph', title: 'Nav Morph', desc: 'Navigation bar morphing with sliding indicator', span: 1, component: lazy(() => import('./NavMorph')), code: navMorphCode },
  { id: 'card-stack', title: 'Card Stack', desc: '3D spatial choreography with depth and rotation', span: 1, component: lazy(() => import('./CardStack')), code: cardStackCode },
  { id: 'audio-sync', title: 'Audio Sync', desc: 'Three.js FFT particle field driven by arrangement, bass, drums, lead, and CueBus events', span: 2, component: lazy(() => import('./AudioSync')), code: audioSyncCode },
  { id: 'orchestra', title: 'Orchestra', desc: 'Conductor-style cue choreography with rings, lanes, waveforms, and event routing', span: 1, component: lazy(() => import('./Orchestra')), code: orchestraCode },
  { id: 'shape-morph', title: 'Shape Morph', desc: 'SVG path interpolation driven by cue thresholds', span: 1, component: lazy(() => import('./ShapeMorph')), code: shapeMorphCode },
]

function Fallback() {
  return <div className="mc-demo-fallback">loading cue…</div>
}

function CodeBlock({ code }: { code: string }) {
  const lines = code.split('\n')
  return (
    <pre className="mc-demo-code" aria-label="Demo source code preview">
      {lines.slice(0, 180).map((line, i) => {
        const trimmed = line.trimStart()
        const indent = line.length - trimmed.length
        const isKeyword = /^(import|export|const|let|function|return|if|else|switch|case|default|class|interface|type)\b/.test(trimmed)
        const isString = /^['"`]/.test(trimmed)
        const isComment = /^\/\//.test(trimmed)
        const isJSX = /^<|^\}|^\w+\s*[:=]\s*\(/.test(trimmed) || /\{$/.test(trimmed)
        let color = 'var(--nd-text-secondary)'
        if (isComment) color = 'var(--nd-text-disabled)'
        else if (isKeyword) color = 'var(--nd-accent)'
        else if (isString) color = '#8bd5ff'
        else if (isJSX) color = 'var(--nd-text-primary)'
        else if (/\d/.test(trimmed[0] ?? '')) color = 'var(--nd-warning)'

        return (
          <div key={i} style={{ color }}>
            {'\u00A0'.repeat(indent)}{trimmed || '\u00A0'}
          </div>
        )
      })}
      {lines.length > 180 && <div style={{ color: 'var(--nd-text-disabled)' }}>… {lines.length - 180} more lines</div>}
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
    <>
      <style>{`
        .mc-demos-grid {
          display: grid;
          grid-template-columns: repeat(2, minmax(0, 1fr));
          gap: 24px;
          max-width: 1280px;
          margin: 0 auto;
          align-items: stretch;
        }

        .mc-demo-shell {
          --card-h: 600px;
          --stage-h: 414px;
          perspective: 1400px;
          min-height: var(--card-h);
        }

        .mc-demo-shell[data-span='2'] {
          --card-h: 640px;
          --stage-h: 452px;
          grid-column: span 2;
        }

        .mc-demo-shell[data-span='1'] {
          --card-h: 560px;
          --stage-h: 374px;
        }

        .mc-demo-card {
          position: relative;
          min-height: var(--card-h);
          transform-style: preserve-3d;
          transition: transform 520ms cubic-bezier(.2,.8,.2,1);
        }

        .mc-demo-card.is-flipped {
          transform: rotateY(180deg);
        }

        .mc-demo-face {
          position: absolute;
          inset: 0;
          box-sizing: border-box;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          backface-visibility: hidden;
          pointer-events: auto;
          border: 1px solid var(--nd-border);
          border-radius: 18px;
          background:
            radial-gradient(circle at 1px 1px, rgba(255,255,255,.055) 1px, transparent 0) 0 0 / 18px 18px,
            linear-gradient(180deg, var(--nd-surface-raised), var(--nd-surface));
          box-shadow: 0 24px 80px rgba(0,0,0,.35);
        }

        .mc-demo-face::before {
          content: '';
          position: absolute;
          inset: 0;
          pointer-events: none;
          border-radius: inherit;
          background: linear-gradient(135deg, rgba(255,255,255,.08), transparent 34%, rgba(0,204,106,.07));
          opacity: .75;
        }

        .mc-demo-face--back {
          transform: rotateY(180deg);
        }

        .mc-demo-card:not(.is-flipped) .mc-demo-face--back,
        .mc-demo-card.is-flipped .mc-demo-face:not(.mc-demo-face--back) {
          pointer-events: none;
        }

        .mc-demo-card:not(.is-flipped) .mc-demo-face:not(.mc-demo-face--back),
        .mc-demo-card.is-flipped .mc-demo-face--back {
          pointer-events: auto;
        }

        .mc-demo-head,
        .mc-demo-source-head {
          position: relative;
          z-index: 1;
          display: flex;
          align-items: flex-start;
          justify-content: space-between;
          gap: 1rem;
          padding: 20px 20px 0;
        }

        .mc-demo-head-actions {
          display: flex;
          flex-wrap: wrap;
          justify-content: flex-end;
          gap: 8px;
        }

        .mc-demo-eyebrow {
          margin: 0 0 8px;
          color: var(--nd-text-disabled);
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: .14em;
          text-transform: uppercase;
        }

        .mc-demo-title {
          margin: 0;
          color: var(--nd-text-display);
          font-family: 'Space Grotesk', sans-serif;
          font-size: 22px;
          font-weight: 400;
          letter-spacing: -.025em;
        }

        .mc-demo-desc {
          position: relative;
          z-index: 1;
          margin: 10px 20px 0;
          color: var(--nd-text-secondary);
          font-size: 13px;
          line-height: 1.55;
        }

        .mc-demo-stage {
          position: relative;
          z-index: 1;
          flex: 1;
          min-height: var(--stage-h);
          display: flex;
          align-items: center;
          justify-content: center;
          padding: 20px;
          overflow: hidden;
        }

        .mc-demo-link,
        .mc-demo-button {
          display: inline-flex;
          align-items: center;
          justify-content: center;
          min-height: 34px;
          padding: 0 13px;
          border-radius: 999px;
          border: 1px solid var(--nd-border-visible);
          background: rgba(255,255,255,.025);
          color: var(--nd-text-secondary);
          cursor: pointer;
          font-family: 'Space Mono', monospace;
          font-size: 10px;
          letter-spacing: .1em;
          text-transform: uppercase;
          text-decoration: none;
          transition: border-color 160ms ease, color 160ms ease, background 160ms ease, transform 160ms ease;
        }

        .mc-demo-link:hover,
        .mc-demo-button:hover {
          border-color: var(--nd-text-primary);
          color: var(--nd-text-display);
          background: rgba(255,255,255,.06);
          transform: translateY(-1px);
        }

        .mc-demo-source-wrap {
          position: relative;
          z-index: 1;
          flex: 1;
          min-height: 0;
          margin: 16px 20px 20px;
          padding: 14px;
          border: 1px solid var(--nd-border);
          border-radius: 14px;
          background: rgba(0,0,0,.42);
          overflow: auto;
        }

        .mc-demo-code {
          margin: 0;
          min-width: 520px;
          color: var(--nd-text-secondary);
          font-family: 'Space Mono', 'Geist Mono', monospace;
          font-size: 10.5px;
          line-height: 1.6;
          white-space: pre;
        }

        .mc-demo-fallback {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 180px;
          color: var(--nd-text-disabled);
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: .12em;
          text-transform: uppercase;
        }

        @media (max-width: 900px) {
          .mc-demos-grid {
            grid-template-columns: 1fr;
            max-width: 720px;
          }

          .mc-demo-shell,
          .mc-demo-shell[data-span='1'],
          .mc-demo-shell[data-span='2'] {
            --card-h: 660px;
            --stage-h: 474px;
            grid-column: span 1;
          }
        }

        @media (max-width: 420px) {
          .mc-demo-shell,
          .mc-demo-shell[data-span='1'],
          .mc-demo-shell[data-span='2'] {
            --card-h: 720px;
            --stage-h: 510px;
          }

          .mc-demo-head,
          .mc-demo-head-actions {
            flex-direction: column;
            align-items: stretch;
          }
        }
      `}</style>

      <div className="mc-demos-grid">
        {demos.map(({ id, title, desc, span, component: C, code }, index) => {
          const isFlipped = flipped.has(id)
          return (
            <article key={id} className="mc-demo-shell" data-span={span}>
              <div className={`mc-demo-card${isFlipped ? ' is-flipped' : ''}`}>
                <div className="mc-demo-face" aria-hidden={isFlipped}>
                  <div className="mc-demo-head">
                    <div>
                      <p className="mc-demo-eyebrow">Demo {String(index + 1).padStart(2, '0')}</p>
                      <h3 className="mc-demo-title">{title}</h3>
                    </div>
                    <div className="mc-demo-head-actions">
                      <a className="mc-demo-link" href={`/motion-cues/demos/${id}`}>Open</a>
                      <button type="button" className="mc-demo-button" onClick={() => toggleFlip(id)}>
                        {'</>'} code
                      </button>
                    </div>
                  </div>
                  <p className="mc-demo-desc">{desc}</p>
                  <div className="mc-demo-stage">
                    <Suspense fallback={<Fallback />}>
                      <C />
                    </Suspense>
                  </div>
                </div>

                <div className="mc-demo-face mc-demo-face--back" aria-hidden={!isFlipped}>
                  <div className="mc-demo-source-head">
                    <div>
                      <p className="mc-demo-eyebrow">Source</p>
                      <h3 className="mc-demo-title">{id}.tsx</h3>
                    </div>
                    <button type="button" className="mc-demo-button" onClick={() => toggleFlip(id)}>
                      Back to demo
                    </button>
                  </div>
                  <div className="mc-demo-source-wrap">
                    <CodeBlock code={code} />
                  </div>
                </div>
              </div>
            </article>
          )
        })}
      </div>
    </>
  )
}
