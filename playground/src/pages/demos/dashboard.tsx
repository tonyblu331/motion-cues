import React, { useState, useEffect } from 'react';
import { useMotionValue, useSpring, useTransform, useMotionValueEvent, motion } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const dashCue = defineCue({
  idle: 0, active: 0.3, busy: 0.7, peak: 1,
});

const data = Array.from({ length: 32 }, (_, i) => Math.sin(i * 0.5) * 0.5 + 0.5);

function Sparkline({ spring, color }: { spring: ReturnType<typeof useSpring>; color: string }) {
  const pointsMV = useTransform(spring, (v) =>
    data.map((p, i) => {
      const x = (i / 31) * 200;
      const y = 40 - p * 30 * v;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    }).join(' ')
  );

  return (
    <svg width="200" height="50">
      <motion.polyline points={pointsMV} fill="none" stroke={color} strokeWidth="1.5" />
    </svg>
  );
}

const statusColors: Record<string, string> = {
  idle: '#666', active: '#00ff88', busy: '#ffaa00', peak: '#ff4444',
};

const metrics = [
  { label: 'cpu', color: '#00ff88' },
  { label: 'mem', color: '#6366f1' },
  { label: 'net', color: '#ffaa00' },
];

export default function DashboardDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [slider, setSlider] = useState(0);
  const [activeCue, setActiveCue] = useState('idle');

  useEffect(() => {
    const unsub = observeCue(spring, dashCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  useMotionValueEvent(progress, "change", (v) => setSlider(v));

  return (
    <DemoLayout title="Dashboard" description="Real-time data simulation with cue-driven sparklines">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div style={{
          padding: '0.75rem 1rem',
          background: activeCue === 'idle' ? '#1a1a1a' : statusColors[activeCue],
          color: activeCue === 'idle' ? '#666' : '#000',
          fontSize: '0.85rem', textTransform: 'uppercase', letterSpacing: '0.1em',
        }}>
          {activeCue}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
          {metrics.map((m) => (
            <div key={m.label} style={{ padding: '1rem', border: '1px solid #1a1a1a' }}>
              <div style={{ marginBottom: '0.5rem', fontSize: '0.75rem', textTransform: 'uppercase', color: '#555' }}>
                {m.label}
              </div>
              <Sparkline spring={spring} color={m.color} />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(dashCue).map((key) => (
            <span key={key} style={{
              padding: '0.25rem 0.75rem',
              background: activeCue === key ? statusColors[key] : 'transparent',
              color: activeCue === key ? '#000' : '#555',
              border: `1px solid ${activeCue === key ? statusColors[key] : '#222'}`,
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
