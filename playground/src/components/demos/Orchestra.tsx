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

  useMountEffect(() => observeCue(spring, orchestraCue, { onEnter: (key) => setActiveCue(key) }));

  const particleOpacity = useTransform(spring, [0, 0.3, 0.6, 1], [0.2, 0.5, 0.8, 1]);
  const particleScale = useTransform(spring, [0, 0.3, 0.6, 1], [0.5, 0.8, 1, 1.2]);
  const ringRadius = useTransform(spring, [0, 0.3, 0.6, 1], [20, 50, 80, 120]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
      <svg width="300" height="300" style={{ overflow: 'visible', alignSelf: 'center' }}>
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
          points="0,150 9.7,132 19.4,155 29,168 38.7,142 48.4,125 58.1,158 67.7,171 77.4,140 87.1,123 96.8,160 106.5,173 116.1,138 125.8,120 135.5,162 145.2,175 154.8,150 164.5,132 174.2,155 183.9,168 193.5,142 203.2,125 212.9,158 222.6,171 232.3,140 241.9,123 251.6,160 261.3,173 271,138 280.6,120 290.3,162 300,175"
          fill="none" stroke={statusColors[activeCue]} strokeWidth="2" />
      </svg>

      <CueLabels cues={Object.keys(orchestraCue)} active={activeCue} colorMap={statusColors} />
      <DemoSlider progress={progress} />
    </div>
  );
}
