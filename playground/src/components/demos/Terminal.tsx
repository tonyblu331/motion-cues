import { useState } from 'react';
import { useMotionValue, useSpring } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';

const terminalCue = defineCue("terminal", { init: 0, loading: 0.2, processing: 0.5, complete: 0.8 });
const lines = [
  { cue: 'init', text: '$ initializing system...' },
  { cue: 'loading', text: '> Loading modules... done' },
  { cue: 'processing', text: '> Processing data... done' },
  { cue: 'complete', text: '✓ System ready.' },
];

export default function Terminal() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('');
  const [completed, setCompleted] = useState(new Set<string>());

  useMountEffect(() => observeCue(spring, terminalCue, {
    onEnter: (key) => {
      setActiveCue(key);
      setCompleted((prev) => new Set(prev).add(key));
    },
  }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
      <div style={{ background: '#1e1e1e', borderRadius: '8px', padding: '1.5rem', fontFamily: 'monospace', fontSize: '0.875rem', minHeight: '200px' }}>
        {lines.map((line) => {
          const isActive = activeCue === line.cue;
          const done = completed.has(line.cue);
          return (
            <div key={line.cue} style={{ color: done ? '#10b981' : isActive ? '#f59e0b' : '#666', marginBottom: '0.5rem', opacity: done || isActive ? 1 : 0.3 }}>{line.text}</div>
          );
        })}
      </div>
      <div style={{ display: 'flex', gap: '0.5rem' }}>
        {Object.keys(terminalCue).map((key) => (
          <span key={key} style={{ padding: '0.25rem 0.75rem', borderRadius: '999px', background: activeCue === key ? '#00ff88' : 'transparent', color: activeCue === key ? '#000' : '#888', border: `1px solid ${activeCue === key ? '#00ff88' : '#333'}`, fontSize: '0.875rem', textTransform: 'capitalize' }}>{key}</span>
        ))}
      </div>
      <Slider progress={progress} />
    </div>
  );
}

function Slider({ progress }: { progress: ReturnType<typeof useMotionValue> }) {
  const [val, setVal] = useState(0);
  useMountEffect(() => progress.on('change', setVal));
  return <input type="range" min="0" max="1" step="0.001" value={val} onChange={(e) => progress.set(parseFloat(e.target.value))} style={{ width: '100%', maxWidth: '400px' }} aria-label="Terminal progress" />;
}
