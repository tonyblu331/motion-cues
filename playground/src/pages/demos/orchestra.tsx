import React, { useState, useEffect, useMemo } from 'react';
import { useMotionValue, useSpring, useTransform, useMotionValueEvent, motion } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const orchestraCue = defineCue({
  intro: 0, build: 0.25, climax: 0.5, sustain: 0.75, resolve: 1,
});

const particles = Array.from({ length: 24 }, () => ({
  x: Math.random() * 300,
  y: Math.random() * 300,
  size: 2 + Math.random() * 4,
}));

const wavePoints = Array.from({ length: 32 }, (_, i) => (i / 31) * 300);

const statusColors: Record<string, string> = {
  intro: '#6366f1', build: '#8b5cf6', climax: '#ec4899', sustain: '#00ff88', resolve: '#ff4444',
};

export default function OrchestraDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [slider, setSlider] = useState(0);
  const [activeCue, setActiveCue] = useState('intro');

  const ringR1 = useTransform(spring, [0, 0.25, 0.5, 0.75, 1], [20, 40, 60, 80, 100]);
  const ringR2 = useTransform(spring, [0, 0.25, 0.5, 0.75, 1], [30, 55, 80, 105, 130]);
  const ringR3 = useTransform(spring, [0, 0.25, 0.5, 0.75, 1], [40, 70, 100, 130, 160]);
  const particleOpacity = useTransform(spring, [0, 0.25, 0.5, 0.75, 1], [0.2, 0.4, 0.6, 0.8, 1]);
  const particleScale = useTransform(spring, [0, 0.25, 0.5, 0.75, 1], [0.5, 0.7, 0.9, 1.1, 1.3]);

  const waveformPts = useTransform(spring, (v) =>
    wavePoints.map((x) => {
      const baseY = 150 + Math.sin(x * 0.05) * 30;
      const amp = v < 0.25 ? v / 0.25 * 10 : v < 0.5 ? 10 + (v - 0.25) / 0.25 * 50 : v < 0.75 ? 60 + (v - 0.5) / 0.25 * 20 : v < 1 ? 80 - (v - 0.75) / 0.25 * 30 : 50;
      return `${x.toFixed(1)},${(baseY + Math.sin(x * 0.1) * amp).toFixed(1)}`;
    }).join(' ')
  );

  useEffect(() => {
    const unsub = observeCue(spring, orchestraCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  useMotionValueEvent(progress, "change", (v) => setSlider(v));

  return (
    <DemoLayout title="Orchestra" description="Multi-layer cue orchestration with particles and waveform">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <svg width="300" height="300" style={{ overflow: 'visible', alignSelf: 'center' }}>
          {[ringR1, ringR2, ringR3].map((r, i) => (
            <motion.circle key={i} cx="150" cy="150" r={r}
              fill="none" stroke={statusColors[activeCue]}
              strokeWidth={2 - i * 0.5} opacity={0.6 - i * 0.15}
            />
          ))}
          {particles.map((p, i) => (
            <motion.circle key={i} cx={p.x} cy={p.y} r={p.size}
              fill={statusColors[activeCue]}
              style={{ opacity: particleOpacity, scale: particleScale }}
            />
          ))}
          <motion.polyline points={waveformPts}
            fill="none" stroke={statusColors[activeCue]} strokeWidth="2"
          />
        </svg>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {Object.keys(orchestraCue).map((key) => (
            <span key={key} style={{
              padding: '0.2rem 0.5rem',
              background: activeCue === key ? statusColors[key] : 'transparent',
              color: activeCue === key ? '#000' : '#555',
              border: `1px solid ${activeCue === key ? statusColors[key] : '#222'}`,
              fontSize: '0.7rem',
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
