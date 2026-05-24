const demos = [
  { id: 'health-bar', title: 'FPS Health', desc: 'Segmented shield and health bars with damage flash and gunmetal chassis', color: '#e63946' },
  { id: 'blast-shapes', title: 'Blast Shapes', desc: 'Interactive shape field with shockwave rings, proximity morphing, and drag physics', color: '#06b6d4' },
  { id: 'audio-sync', title: 'Audio Sync', desc: 'Real-time FFT spectrum analyser synced to chord progression', color: '#f59e0b' },
  { id: 'orchestra', title: 'Orchestra', desc: 'Multi-layer cue orchestration with particles and waveforms', color: '#ec4899' },
  { id: 'card-stack', title: 'Card Stack', desc: '3D spatial choreography with depth and rotation', color: '#6366f1' },
  { id: 'dashboard', title: 'Dashboard', desc: 'Real-time data simulation with cue-driven sparklines', color: '#10b981' },
  { id: 'nav-morph', title: 'Nav Morph', desc: 'Navigation bar morphing with sliding active indicator', color: '#ef4444' },
  { id: 'shape-morph', title: 'Shape Morph', desc: 'SVG path interpolation driven by cue thresholds', color: '#10b981' },
  { id: 'terminal', title: 'Terminal', desc: 'Sequential cue-driven output with phase indicators', color: '#8b5cf6' },
];

export default function DemosGrid() {
  return (
    <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: '1.5rem', maxWidth: '960px', margin: '0 auto' }}>
      {demos.map((demo) => (
        <a
          key={demo.id}
          href={`/motion-cues/demos/${demo.id}`}
          style={{
            display: 'block',
            padding: '1.5rem',
            borderRadius: '12px',
            background: '#111',
            border: `2px solid ${demo.color}`,
            textDecoration: 'none',
            transition: 'transform 0.2s ease, box-shadow 0.2s ease',
          }}
        >
          <h3 style={{ color: demo.color, margin: '0 0 0.5rem', fontFamily: "'Geist', 'Inter', -apple-system, sans-serif" }}>
            {demo.title}
          </h3>
          <p style={{ color: '#b3b3b3', margin: 0, fontSize: '0.875rem', lineHeight: 1.5 }}>
            {demo.desc}
          </p>
        </a>
      ))}
    </div>
  );
}
