import { useState, useMemo } from 'react';
import { useMotionValue, useSpring, LazyMotion, m, domAnimation, useTransform } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';
import { useAutoPlay } from '../../hooks/useAutoPlay';
import DemoControls from './DemoControls';

const orchestraCue = defineCue("orchestra", {
  calm: 0,
  building: 0.3,
  intense: 0.6,
  climax: 1,
});

const generateParticles = () =>
  Array.from({ length: 24 }, (_, id) => ({
    id,
    x: Math.random() * 300,
    y: Math.random() * 300,
    size: 2 + Math.random() * 4,
  }));

const generateWaveformPoints = () =>
  Array.from({ length: 32 }, (_, i) => ({
    x: (i / 31) * 300,
    baseY: 150 + Math.sin(i * 0.5) * 30,
  }));

const statusColors: Record<string, string> = {
  calm: '#6366f1',
  building: '#8b5cf6',
  intense: '#ec4899',
  climax: '#ef4444',
};

export default function Orchestra() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('calm');

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress);

  const particles = useMemo(() => generateParticles(), []);
  const waveformPoints = useMemo(() => generateWaveformPoints(), []);

  useMountEffect(() => observeCue(spring, orchestraCue, {
    onEnter: (key) => setActiveCue(key),
  }));

  const particleOpacity = useTransform(spring, [0, 0.3, 0.6, 1], [0.2, 0.5, 0.8, 1]);
  const particleScale = useTransform(spring, [0, 0.3, 0.6, 1], [0.5, 0.8, 1, 1.2]);
  const ringRadius = useTransform(spring, [0, 0.3, 0.6, 1], [20, 50, 80, 120]);

  const activeColor = statusColors[activeCue];

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <svg width="300" height="300" style={{ overflow: 'visible' }}>
          {[0, 1, 2].map((i) => (
            <m.circle
              key={`ring${i}`}
              cx="150" cy="150"
              r={ringRadius}
              fill="none"
              stroke={activeColor}
              strokeWidth={2 - i * 0.5}
              opacity={0.6 - i * 0.15}
            />
          ))}

          {particles.map((p) => (
            <m.circle
              key={p.id}
              cx={p.x} cy={p.y}
              r={p.size}
              fill={activeColor}
              style={{ opacity: particleOpacity, scale: particleScale }}
            />
          ))}

          <m.polyline
            points={waveformPoints.map((wp) => `${wp.x},${wp.baseY}`).join(' ')}
            fill="none"
            stroke={activeColor}
            strokeWidth="2"
          />
        </svg>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(orchestraCue).map((key) => (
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
