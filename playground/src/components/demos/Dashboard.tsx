import { useState } from 'react';
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';
import { useAutoPlay } from '../../hooks/useAutoPlay';
import DemoControls from './DemoControls';

const dashboardCue = defineCue("dashboard", {
  idle: 0,
  active: 0.3,
  busy: 0.7,
  peak: 1,
});

const dataPoints = Array.from({ length: 32 }, (_, i) => Math.sin(i * 0.5) * 0.5 + 0.5);

const statusColors: Record<string, string> = {
  idle: '#6b7280',
  active: '#10b981',
  busy: '#f59e0b',
  peak: '#ef4444',
};

const metrics = [
  { label: 'CPU', color: '#6366f1' },
  { label: 'Memory', color: '#8b5cf6' },
  { label: 'Network', color: '#ec4899' },
];

function Sparkline({ progress, color }: { progress: number; color: string }) {
  const points = dataPoints
    .map((v, i) => {
      const x = (i / (dataPoints.length - 1)) * 200;
      const y = 40 - v * 30 * progress;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg width="200" height="50" style={{ overflow: 'visible' }}>
      <polyline points={points} fill="none" stroke={color} strokeWidth="2" />
    </svg>
  );
}

export default function Dashboard() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('idle');
  const [sliderVal, setSliderVal] = useState(0);

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress);

  useMountEffect(() => observeCue(spring, dashboardCue, {
    onEnter: (key) => setActiveCue(key),
  }));
  useMountEffect(() => spring.on('change', (v: number) => setSliderVal(v)));

  const activeStatusColor = statusColors[activeCue];

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <div
          style={{
            padding: '1rem 1.5rem',
            borderRadius: '8px',
            background: activeStatusColor,
            color: '#fff',
            fontWeight: 'bold',
            textTransform: 'capitalize',
            textAlign: 'center',
          }}
        >
          Status: {activeCue}
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem', width: '100%' }}>
          {metrics.map((m) => (
            <div
              key={m.label}
              style={{
                padding: '1rem',
                borderRadius: '8px',
                background: '#1a1a1a',
                border: '1px solid #2a2a2a',
              }}
            >
              <div style={{ marginBottom: '0.5rem', fontWeight: 'bold', color: m.color }}>
                {m.label}
              </div>
              <Sparkline progress={sliderVal} color={m.color} />
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(dashboardCue).map((key) => (
            <span
              key={key}
              style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '999px',
                background: activeCue === key ? statusColors[key] : 'transparent',
                color: activeCue === key ? '#fff' : '#888',
                border: `1px solid ${activeCue === key ? statusColors[key] : '#333'}`,
                fontSize: '0.875rem',
                textTransform: 'capitalize',
              }}
            >
              {key}
            </span>
          ))}
        </div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  );
}
