import React, { useState } from 'react';
import { useMotionValue, useSpring } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const dashboardCue = defineCue("dashboard", {
  idle: 0, active: 0.3, busy: 0.7, peak: 1,
});

const dataPoints = Array.from({ length: 32 }, (_, i) => Math.sin(i * 0.5) * 0.5 + 0.5);

function Sparkline({ progress, color }: { progress: number; color: string }) {
  const points = dataPoints.map((v, i) => {
    const x = (i / (dataPoints.length - 1)) * 200;
    const y = 40 - v * 30 * progress;
    return `${x},${y}`;
  }).join(' ');

  return (
    <svg width="200" height="50">
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" />
    </svg>
  );
}

const statusColors: Record<string, string> = {
  idle: '#6b7280', active: '#10b981', busy: '#f59e0b', peak: '#ef4444',
};

const metrics = [
  { label: 'CPU', color: '#6366f1' },
  { label: 'Memory', color: '#8b5cf6' },
  { label: 'Network', color: '#ec4899' },
];

export default function DashboardDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('idle');
  const [progVal, setProgVal] = useState(0);

  React.useEffect(() => {
    const unsub = observeCue(spring, dashboardCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  React.useEffect(() => {
    const unsub = progress.on('change', (v) => setProgVal(v));
    return unsub;
  }, [progress]);

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    progress.set(parseFloat(e.target.value));
  };

  return (
    <DemoLayout title="Dashboard" description="Real-time data simulation with cue-driven sparklines">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div style={{
          padding: '1rem 1.5rem', borderRadius: '8px',
          background: statusColors[activeCue], color: '#fff',
          fontWeight: 'bold', textTransform: 'capitalize', textAlign: 'center',
        }}>
          Status: {activeCue}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          {metrics.map((m) => (
            <div key={m.label} style={{
              padding: '1rem', borderRadius: '8px',
              background: '#111', border: '1px solid #1a1a1a',
            }}>
              <div style={{ marginBottom: '0.5rem', fontWeight: 'bold' }}>{m.label}</div>
              <Sparkline progress={progVal} color={m.color} />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(dashboardCue).map((key) => (
            <span key={key} style={{
              padding: '0.25rem 0.75rem',
              borderRadius: '999px',
              background: activeCue === key ? statusColors[key] : 'transparent',
              color: activeCue === key ? '#fff' : '#888',
              border: `1px solid ${activeCue === key ? statusColors[key] : '#333'}`,
              fontSize: '0.875rem', textTransform: 'capitalize',
            }}>
              {key}
            </span>
          ))}
        </div>

        <input type="range" min="0" max="1" step="0.001" defaultValue="0"
          onChange={handleScrub}
          style={{ width: '100%', maxWidth: '400px' }} />
      </div>
    </DemoLayout>
  );
}
