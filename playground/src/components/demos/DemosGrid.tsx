import ShapeMorph from './ShapeMorph';
import CardStack from './CardStack';
import Terminal from './Terminal';
import Dashboard from './Dashboard';
import NavMorph from './NavMorph';
import Orchestra from './Orchestra';

interface DemoCardProps {
  title: string;
  label: string;
  children: React.ReactNode;
}

function DemoCard({ title, label, children }: DemoCardProps) {
  return (
    <section style={{
      background: 'var(--nd-surface)',
      border: '1px solid var(--nd-border)',
      borderRadius: '12px',
      padding: '24px',
      display: 'flex',
      flexDirection: 'column',
      gap: '16px',
    }}>
      <div>
        <h2 style={{
          margin: 0,
          fontFamily: "'Space Grotesk', sans-serif",
          fontSize: '18px',
          fontWeight: 500,
          color: 'var(--nd-text-display)',
        }}>{title}</h2>
        <span style={{
          display: 'inline-block',
          marginTop: '4px',
          fontFamily: "'Space Mono', monospace",
          fontSize: '11px',
          fontWeight: 400,
          letterSpacing: '0.08em',
          textTransform: 'uppercase',
          color: 'var(--nd-text-secondary)',
        }}>{label}</span>
      </div>
      <div style={{
        flex: 1,
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        minHeight: '240px',
      }}>
        {children}
      </div>
    </section>
  );
}

const demos: { title: string; label: string; Component: () => React.ReactNode }[] = [
  { title: 'Orchestra', label: 'Particles, rings, waveforms — 4 states', Component: Orchestra },
  { title: 'Card Stack', label: '3D spatial choreography', Component: CardStack },
  { title: 'Dashboard', label: 'Cue-driven sparklines', Component: Dashboard },
  { title: 'Shape Morph', label: 'SVG path interpolation', Component: ShapeMorph },
  { title: 'Nav Morph', label: 'Navigation bar morphing', Component: NavMorph },
  { title: 'Terminal', label: 'Sequential cue output', Component: Terminal },
];

export default function DemosGrid() {
  return (
    <>
      <style>{`
        .demos-grid {
          display: grid;
          grid-template-columns: repeat(auto-fill, minmax(480px, 1fr));
          gap: 24px;
          max-width: 1080px;
          margin: 0 auto;
        }
        @media (max-width: 560px) {
          .demos-grid {
            grid-template-columns: 1fr;
          }
        }
        .demo-slider {
          -webkit-appearance: none;
          appearance: none;
          width: 100%;
          max-width: 400px;
          height: 2px;
          background: var(--nd-border-visible);
          outline: none;
        }
        .demo-slider::-webkit-slider-thumb {
          -webkit-appearance: none;
          appearance: none;
          width: 16px;
          height: 16px;
          border-radius: 8px;
          background: var(--nd-text-primary);
          border: 1px solid var(--nd-border-visible);
          cursor: pointer;
        }
        .demo-slider::-moz-range-thumb {
          width: 16px;
          height: 16px;
          border-radius: 8px;
          background: var(--nd-text-primary);
          border: 1px solid var(--nd-border-visible);
          cursor: pointer;
        }
        .cue-chip {
          padding: 2px 12px;
          border-radius: 999px;
          font-family: 'Space Mono', monospace;
          font-size: 11px;
          letter-spacing: 0.06em;
          text-transform: uppercase;
        }
      `}</style>
      <div class="demos-grid">
        {demos.map(({ title, label, Component }) => (
          <DemoCard key={title} title={title} label={label}>
            <Component />
          </DemoCard>
        ))}
      </div>
    </>
  );
}
