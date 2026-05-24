import { useState } from 'react';
import { useMotionValue, useSpring, useTransform, motion } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';
import { DemoSlider } from './DemoSlider';
import { CueLabels } from './CueLabels';

const stackCue = defineCue("stack", { spread: 0, fanned: 0.5, stacked: 1 });
const cardColors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b'];

export default function CardStack() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('spread');

  useMountEffect(() => observeCue(spring, stackCue, { onEnter: (key) => setActiveCue(key) }));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, width: '100%' }}>
      <div style={{ perspective: '800px', width: '200px', height: '280px', position: 'relative' }}>
        {cardColors.map((color, i) => (
          <div key={i} style={{
            position: 'absolute', width: '180px', height: '240px',
            borderRadius: '12px', background: color,
            left: '10px', top: '20px', boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
          }}>
            <motion.div style={{
              y: useTransform(spring, [0, 0.5, 1], [i * 60, i * 30, 0]),
              rotateX: useTransform(spring, [0, 0.5, 1], [0, -5 * (i + 1), 0]),
              rotateZ: useTransform(spring, [0, 0.5, 1], [0, (i - 1.5) * 3, 0]),
              scale: useTransform(spring, [0, 0.5, 1], [1, 0.95 - i * 0.02, 1]),
              width: '100%', height: '100%', display: 'flex',
              alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: '1.5rem', fontWeight: 'bold',
            }}>{i + 1}</motion.div>
          </div>
        ))}
      </div>
      <CueLabels cues={['spread', 'fanned', 'stacked']} active={activeCue} color="#00ff88" />
      <DemoSlider progress={progress} />
    </div>
  );
}
