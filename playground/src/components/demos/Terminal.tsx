import { useState } from 'react';
import { useMotionValue, useSpring } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';
import { DemoSlider } from './DemoSlider';
import { CueLabels } from './CueLabels';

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
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, width: '100%' }}>
      <div style={{
        background: 'var(--nd-surface-raised)', borderRadius: '8px', padding: 20,
        fontFamily: "'Space Mono', monospace", fontSize: '12px', minHeight: '200px',
      }}>
        {lines.map((line) => {
          const isActive = activeCue === line.cue;
          const done = completed.has(line.cue);
          return (
            <div key={line.cue} style={{
              color: done ? '#10b981' : isActive ? '#f59e0b' : '#666',
              marginBottom: '0.5rem', opacity: done || isActive ? 1 : 0.3,
            }}>{line.text}</div>
          );
        })}
      </div>
      <CueLabels cues={Object.keys(terminalCue)} active={activeCue} color="#00ff88" />
      <DemoSlider progress={progress} />
    </div>
  );
}
