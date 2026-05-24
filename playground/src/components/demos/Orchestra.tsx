import { useState, useMemo } from 'react';
import { useMotionValue, useSpring, useTransform, motion } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';
import { DemoSlider } from './DemoSlider';
import { CueLabels } from './CueLabels';

const orchestraCue = defineCue("orchestra", { calm: 0, building: 0.3, intense: 0.6, climax: 1 });
const statusColors: Record<string, string> = { calm: '#6366f1', building: '#8b5cf6', intense: '#ec4899', climax: '#ef4444' };

function genParticles() {
  return Array.from({ length: 24 }, () => ({ x: Math.random() * 300, y: Math.random() * 300, size: 2 + Math.random() * 4 }));
}

export default function Orchestra() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('calm');
  const particles = useMemo(() => genParticles(), []);

  const forcedBase = useMemo(() =>
    Array.from({ length: 32 }, (_, i) => ({
      x: (i / 31) * 300,
      baseY: 150 + Math.sin(i * 0.5) * 30,
    })),
  []);

  useMountEffect(() => observeCue(spring, orchestraCue, { onEnter: (key) => setActiveCue(key) }));

  const particleOpacity = useTransform(spring, [0, 0.3, 0.6, 1], [0.2, 0.5, 0.8, 1]);
  const particleScale = useTransform(spring, [0, 0.3, 0.6, 1], [0.5, 0.8, 1, 1.2]);
  const ringRadius = useTransform(spring, [0, 0.3, 0.6, 1], [20, 50, 80, 120]);
  const waveformPoints = useTransform(spring, (v) => {
    const amp = v < 0.3 ? 10 + (v / 0.3) * 20 : v < 0.6 ? 30 + ((v - 0.3) / 0.3) * 30 : 60 + ((v - 0.6) / 0.4) * 40;
    return forcedBase.map(({ x, baseY }) => `${x},${baseY + Math.sin(x * 0.1) * amp}`).join(' ');
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, width: '100%' }}>
      <svg width="300" height="300" style={{ overflow: 'visible' }}>
        {[0, 1, 2].map((i) => (
          <motion.circle key={i} cx="150" cy="150" r={ringRadius}
            fill="none" stroke={statusColors[activeCue]}
            strokeWidth={2 - i * 0.5} opacity={0.6 - i * 0.15} />
        ))}
        {particles.map((p, i) => (
          <motion.circle key={i} cx={p.x} cy={p.y} r={p.size}
            fill={statusColors[activeCue]}
            style={{ opacity: particleOpacity, scale: particleScale }} />
        ))}
        <motion.polyline
          points={waveformPoints}
          fill="none" stroke={statusColors[activeCue]} strokeWidth="2" />
      </svg>

      <CueLabels cues={Object.keys(orchestraCue)} active={activeCue} colorMap={statusColors} />
      <DemoSlider progress={progress} />
    </div>
  );
}
