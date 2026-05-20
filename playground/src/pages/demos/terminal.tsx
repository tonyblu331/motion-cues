import React, { useState } from 'react';
import { useMotionValue, useSpring } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const terminalCue = defineCue({
  init: 0,
  loading: 0.2,
  processing: 0.5,
  complete: 0.8,
});

const lines = [
  { cue: 'init', text: '$ initializing system...' },
  { cue: 'loading', text: '> Loading modules... done' },
  { cue: 'processing', text: '> Processing data... done' },
  { cue: 'complete', text: '✓ System ready.' },
];

export default function TerminalDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState<string>('');
  const [completedCues, setCompletedCues] = useState<Set<string>>(new Set());

  React.useEffect(() => {
    const unsub = observeCue(spring, terminalCue, {
      onEnter: (key) => {
        setActiveCue(key);
        setCompletedCues((prev) => new Set(prev).add(key));
      },
    });
    return unsub;
  }, [spring]);

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    progress.set(parseFloat(e.target.value));
  };

  return (
    <DemoLayout
      title="Terminal"
      description="Sequential cue-driven output with phase indicators"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div
          style={{
            background: '#1e1e1e',
            borderRadius: '8px',
            padding: '1.5rem',
            fontFamily: 'monospace',
            fontSize: '0.875rem',
            minHeight: '200px',
          }}
        >
          {lines.map((line) => {
            const isActive = activeCue === line.cue;
            const isCompleted = completedCues.has(line.cue);
            return (
              <div
                key={line.cue}
                style={{
                  color: isCompleted ? '#10b981' : isActive ? '#f59e0b' : '#666',
                  marginBottom: '0.5rem',
                  opacity: isCompleted || isActive ? 1 : 0.3,
                }}
              >
                {line.text}
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(terminalCue).map((key) => (
            <span
              key={key}
              style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '999px',
                background: activeCue === key ? 'var(--ifm-color-primary)' : 'transparent',
                color: activeCue === key ? '#fff' : 'var(--ifm-color-emphasis-600)',
                border: `1px solid ${activeCue === key ? 'var(--ifm-color-primary)' : 'var(--ifm-color-emphasis-300)'}`,
                fontSize: '0.875rem',
                textTransform: 'capitalize',
              }}
            >
              {key}
            </span>
          ))}
        </div>

        <input
          type="range"
          min="0"
          max="1"
          step="0.001"
          defaultValue="0"
          onChange={handleScrub}
          style={{ width: '100%', maxWidth: '400px' }}
        />
      </div>
    </DemoLayout>
  );
}
