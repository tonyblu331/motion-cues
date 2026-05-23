import React, { useState, useEffect } from 'react';
import { useMotionValue, useSpring, useTransform, useMotionValueEvent, motion } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const stackCue = defineCue({
  spread: 0, fanned: 0.5, stacked: 1,
});

const colors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b'];

export default function CardStackDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [slider, setSlider] = useState(0);
  const [activeCue, setActiveCue] = useState('spread');

  useEffect(() => {
    const unsub = observeCue(spring, stackCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  useMotionValueEvent(progress, "change", (v) => setSlider(v));

  return (
    <DemoLayout title="Card Stack" description="3D spatial choreography with depth and rotation">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <div style={{ perspective: '800px', width: '200px', height: '280px', position: 'relative' }}>
          {colors.map((color, i) => (
            <motion.div
              key={i}
              style={{
                position: 'absolute', width: '180px', height: '240px',
                background: color, left: '10px', top: '20px',
                borderRadius: '8px', boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontSize: '1.5rem', fontWeight: 'bold',
                y: useTransform(spring, [0, 0.5, 1], [i * 60, i * 30, 0]),
                rotateX: useTransform(spring, [0, 0.5, 1], [0, -(i + 1) * 5, 0]),
                rotateZ: useTransform(spring, [0, 0.5, 1], [0, (i - 1.5) * 3, 0]),
                scale: useTransform(spring, [0, 0.5, 1], [1, 0.95 - i * 0.02, 1]),
              }}
            >
              {i + 1}
            </motion.div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {['spread', 'fanned', 'stacked'].map((key) => (
            <span key={key} style={{
              padding: '0.25rem 0.75rem',
              background: activeCue === key ? '#00ff88' : 'transparent',
              color: activeCue === key ? '#000' : '#555',
              border: `1px solid ${activeCue === key ? '#00ff88' : '#222'}`,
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
