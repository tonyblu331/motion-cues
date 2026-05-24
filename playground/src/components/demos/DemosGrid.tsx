import ShapeMorph from './ShapeMorph';
import CardStack from './CardStack';
import Terminal from './Terminal';
import Dashboard from './Dashboard';
import NavMorph from './NavMorph';
import Orchestra from './Orchestra';

const demos: { title: string; desc: string; component: React.FC }[] = [
  { title: 'Orchestra', desc: 'Multi-layer cue orchestration with particles and waveforms', component: Orchestra },
  { title: 'Card Stack', desc: '3D spatial choreography with depth and rotation', component: CardStack },
  { title: 'Dashboard', desc: 'Real-time data simulation with cue-driven sparklines', component: Dashboard },
  { title: 'Nav Morph', desc: 'Navigation bar morphing with sliding active indicator', component: NavMorph },
  { title: 'Shape Morph', desc: 'SVG path interpolation driven by cue thresholds', component: ShapeMorph },
  { title: 'Terminal', desc: 'Sequential cue-driven output with phase indicators', component: Terminal },
];

export default function DemosGrid() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(440px, 1fr))', gap: '1.5rem', maxWidth: '960px', margin: '0 auto' }}>
      {demos.map(({ title, desc, component: Component }) => (
        <div key={title} style={{ padding: '1.5rem', borderRadius: '12px', background: '#111', border: '1px solid #1a1a1a' }}>
          <h3 style={{ color: '#fff', margin: '0 0 0.5rem', fontFamily: "'Geist', 'Inter', -apple-system, sans-serif" }}>{title}</h3>
          <p style={{ color: '#b3b3b3', margin: '0 0 1.5rem', fontSize: '0.875rem', lineHeight: 1.5 }}>{desc}</p>
          <div style={{ display: 'flex', justifyContent: 'center' }}>
            <Component />
          </div>
        </div>
      ))}
    </div>
  );
}
