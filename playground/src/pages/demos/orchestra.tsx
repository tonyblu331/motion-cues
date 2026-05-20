import React, { useState, useMemo } from 'react';
import { useMotionValue, useSpring, motion, useTransform } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const orchestraCue = defineCue({
  calm: 0,
  building: 0.3,
  intense: 0.6,
  climax: 1,
});

// Pre-generate particle positions
const generateParticles = () =>
  Array.from({ length: 24 }, () => ({
    x: Math.random() * 300,
    y: Math.random() * 300,
    size: 2 + Math.random() * 4,
  }));

// Pre-generate waveform points
const generateWaveformPoints = () =>
  Array.from({ length: 32 }, (_, i) => ({
    x: (i / 31) * 300,
    baseY: 150 + Math.sin(i * 0.5) * 30,
  }));

export default function OrchestraDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState<string>('calm');

  const particles = useMemo(() => generateParticles(), []);
  const waveformPoints = useMemo(() => generateWaveformPoints(), []);

  React.useEffect(() => {
    const unsub = observeCue(spring, orchestraCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  const particleOpacity = useTransform(spring, [0, 0.3, 0.6, 1], [0.2, 0.5, 0.8, 1]);
  const particleScale = useTransform(spring, [0, 0.3, 0.6, 1], [0.5, 0.8, 1, 1.2]);
  const waveAmplitude = useTransform(spring, [0, 0.3, 0.6, 1], [10, 30, 60, 80]);
  const ringRadius = useTransform(spring, [0, 0.3, 0.6, 1], [20, 50, 80, 120]);

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    progress.set(parseFloat(e.target.value));
  };

  const statusColors: Record<string, string> = {
    calm: '#6366f1',
    building: '#8b5cf6',
    intense: '#ec4899',
    climax: '#ef4444',
  };

  return (
    <DemoLayout
      title="Orchestra"
      description="Multi-layer cue orchestration with particles and waveforms"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <svg width="300" height="300" style={{ overflow: 'visible' }}>
          {/* Rings */}
          {[0, 1, 2].map((i) => (
            <motion.circle
              key={i}
              cx="150"
              cy="150"
              r={ringRadius}
              fill="none"
              stroke={statusColors[activeCue]}
              strokeWidth={2 - i * 0.5}
              opacity={0.6 - i * 0.15}
            />
          ))}

          {/* Particles */}
          {particles.map((p, i) => (
            <motion.circle
              key={i}
              cx={p.x}
              cy={p.y}
              r={p.size}
              fill={statusColors[activeCue]}
              style={{ opacity: particleOpacity, scale: particleScale }}
            />
          ))}

          {/* Waveform */}
          <motion.polyline
            points={waveformPoints.map((wp) => `${wp.x},${wp.baseY}`).join(' ')}
            fill="none"
            stroke={statusColors[activeCue]}
            strokeWidth="2"
            style={{
              d: useTransform(spring, [0, 0.3, 0.6, 1], [
                waveformPoints.map((wp) => `${wp.x},${wp.baseY}`).join(' '),
                waveformPoints.map((wp) => `${wp.x},${wp.baseY + Math.sin(wp.x * 0.1) * 30}`).join(' '),
                waveformPoints.map((wp) => `${wp.x},${wp.baseY + Math.sin(wp.x * 0.1) * 60}`).join(' '),
                waveformPoints.map((wp) => `${wp.x},${wp.baseY + Math.sin(wp.x * 0.1) * 80}`).join(' '),
              ]),
            }}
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
                color: activeCue === key ? '#fff' : 'var(--ifm-color-emphasis-600)',
                border: `1px solid ${activeCue === key ? statusColors[key] : 'var(--ifm-color-emphasis-300)'}`,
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
