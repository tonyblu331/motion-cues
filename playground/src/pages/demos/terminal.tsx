import React, { useState, useEffect } from 'react';
import { useMotionValue, useSpring, useMotionValueEvent } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const terminalCue = defineCue({
  init: 0, loading: 0.2, processing: 0.5, complete: 0.8,
});

const lines = [
  { cue: 'init', text: '$ initializing system...' },
  { cue: 'loading', text: '> Loading modules... done' },
  { cue: 'processing', text: '> Processing data... done' },
  { cue: 'complete', text: '> System ready.' },
];

export default function TerminalDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [slider, setSlider] = useState(0);
  const [activeCue, setActiveCue] = useState('');
  const [completed, setCompleted] = useState(new Set<string>());

  useEffect(() => {
    const unsub = observeCue(spring, terminalCue, {
      onEnter: (key) => {
        setActiveCue(key);
        setCompleted((prev) => new Set([...prev, key]));
      },
    });
    return unsub;
  }, [spring]);

  useMotionValueEvent(progress, "change", (v) => setSlider(v));

  return (
    <DemoLayout title="Terminal" description="Sequential cue-driven output with phase indicators">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div style={{
          background: '#0a0a0a', border: '1px solid #1a1a1a',
          padding: '1.5rem', fontFamily: 'monospace', fontSize: '0.85rem',
          minHeight: '180px',
        }}>
          {lines.map((line) => {
            const isActive = activeCue === line.cue;
            const done = completed.has(line.cue);
            return (
              <div key={line.cue} style={{
                color: done ? '#00ff88' : isActive ? '#ffaa00' : '#333',
                marginBottom: '0.5rem',
                opacity: done || isActive ? 1 : 0,
              }}>
                {line.text}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(terminalCue).map((key) => (
            <span key={key} style={{
              padding: '0.25rem 0.75rem',
              background: activeCue === key ? '#00ff88' : 'transparent',
              color: activeCue === key ? '#000' : '#555',
              border: `1px solid ${activeCue === key ? '#00ff88' : '#222'}`,
              fontSize: '0.75rem', textTransform: 'uppercase',
            }}>
              {key}
            </span>
          ))}
        </div>

        <input type="range" min="0" max="1" step="0.001"
          value={slider}
          onChange={(e) => progress.set(parseFloat(e.target.value))}
          style={{ width: '100%', maxWidth: '400px' }} />
      </div>
    </DemoLayout>
  );
}
