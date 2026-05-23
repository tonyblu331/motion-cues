import React, { useState, useEffect } from 'react';
import { useMotionValue, useSpring, useMotionValueEvent } from 'motion/react';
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
  const [transforms, setTransforms] = useState(
    colors.map((_, i) => ({ y: i * 60, rotateX: 0, rotateZ: 0, scale: 1 }))
  );

  useEffect(() => {
    const unsub = observeCue(spring, stackCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  useMotionValueEvent(progress, "change", (v) => setSlider(v));

  useMotionValueEvent(spring, "change", (v) => {
    setTransforms(colors.map((_, i) => {
      const t = Math.min(1, Math.max(0, v));
      const y = t < 0.5
        ? i * 60 * (1 - t / 0.5) + i * 30 * (t / 0.5)
        : i * 30 * (1 - (t - 0.5) / 0.5);
      const rz = t < 0.5
        ? (i - 1.5) * 3 * (t / 0.5)
        : (i - 1.5) * 3 * (1 - (t - 0.5) / 0.5);
      const rx = t < 0.5
        ? -(i + 1) * 5 * (t / 0.5)
        : -(i + 1) * 5 * (1 - (t - 0.5) / 0.5);
      const s = t < 0.5
        ? 1 - (0.05 + i * 0.02) * (t / 0.5)
        : 0.95 - i * 0.02 + (0.05 + i * 0.02) * ((t - 0.5) / 0.5);
      return { y: Math.round(y), rotateX: Math.round(rx), rotateZ: Math.round(rz), scale: Math.max(0.8, s) };
    }));
  });

  return (
    <DemoLayout title="Card Stack" description="3D spatial choreography with depth and rotation">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <div style={{ perspective: '800px', width: '200px', height: '280px', position: 'relative' }}>
          {colors.map((color, i) => (
            <div key={i} style={{
              position: 'absolute', width: '180px', height: '240px',
              background: color, left: '10px', top: '20px',
              borderRadius: '8px', boxShadow: '0 4px 20px rgba(0,0,0,0.4)',
              transform: `translateY(${transforms[i].y}px) rotateX(${transforms[i].rotateX}deg) rotateZ(${transforms[i].rotateZ}deg) scale(${transforms[i].scale})`,
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              color: '#fff', fontSize: '1.5rem', fontWeight: 'bold',
            }}>
              {i + 1}
            </div>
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
