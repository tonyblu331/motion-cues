import { useState } from 'react';
import { useMotionValue, useSpring, LazyMotion, m, domAnimation, useTransform } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';

const stackCue = defineCue("stack", { spread: 0, fanned: 0.5, stacked: 1 });
const cardColors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b'];

export default function CardStack() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('spread');

  useMountEffect(() => observeCue(spring, stackCue, { onEnter: (key) => setActiveCue(key) }));

  const c0y = useTransform(spring, [0, 0.5, 1], [0, 0, 0]);
  const c0rx = useTransform(spring, [0, 0.5, 1], [0, -5, 0]);
  const c0rz = useTransform(spring, [0, 0.5, 1], [0, -4.5, 0]);
  const c0s = useTransform(spring, [0, 0.5, 1], [1, 0.95, 1]);
  const c1y = useTransform(spring, [0, 0.5, 1], [60, 30, 0]);
  const c1rx = useTransform(spring, [0, 0.5, 1], [0, -10, 0]);
  const c1rz = useTransform(spring, [0, 0.5, 1], [0, -1.5, 0]);
  const c1s = useTransform(spring, [0, 0.5, 1], [1, 0.93, 1]);
  const c2y = useTransform(spring, [0, 0.5, 1], [120, 60, 0]);
  const c2rx = useTransform(spring, [0, 0.5, 1], [0, -15, 0]);
  const c2rz = useTransform(spring, [0, 0.5, 1], [0, 1.5, 0]);
  const c2s = useTransform(spring, [0, 0.5, 1], [1, 0.91, 1]);
  const c3y = useTransform(spring, [0, 0.5, 1], [180, 90, 0]);
  const c3rx = useTransform(spring, [0, 0.5, 1], [0, -20, 0]);
  const c3rz = useTransform(spring, [0, 0.5, 1], [0, 4.5, 0]);
  const c3s = useTransform(spring, [0, 0.5, 1], [1, 0.89, 1]);

  const cardTransforms = [
    { y: c0y, rotateX: c0rx, rotateZ: c0rz, scale: c0s },
    { y: c1y, rotateX: c1rx, rotateZ: c1rz, scale: c1s },
    { y: c2y, rotateX: c2rx, rotateZ: c2rz, scale: c2s },
    { y: c3y, rotateX: c3rx, rotateZ: c3rz, scale: c3s },
  ];

  return (
    <LazyMotion features={domAnimation}>
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <div style={{ perspective: '800px', width: '200px', height: '280px', position: 'relative' }}>
          {cardColors.map((color, i) => (
            <div key={color} style={{ position: 'absolute', width: '180px', height: '240px', borderRadius: '12px', background: color, left: '10px', top: '20px', boxShadow: '0 8px 32px rgba(0,0,0,0.2)' }}>
              <m.div style={{
                ...cardTransforms[i],
                width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: '#fff', fontSize: '1.5rem', fontWeight: 'bold',
              }}>{i + 1}</m.div>
            </div>
          ))}
        </div>
        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {['spread', 'fanned', 'stacked'].map((key) => (
            <span key={key} style={{ padding: '0.25rem 0.75rem', borderRadius: '999px', background: activeCue === key ? '#00ff88' : 'transparent', color: activeCue === key ? '#000' : '#888', border: `1px solid ${activeCue === key ? '#00ff88' : '#333'}`, fontSize: '0.875rem', textTransform: 'capitalize' }}>{key}</span>
          ))}
        </div>
        <Slider progress={progress} />
      </div>
    </LazyMotion>
  );
}

function Slider({ progress }: { progress: ReturnType<typeof useMotionValue> }) {
  const [val, setVal] = useState(0);
  useMountEffect(() => progress.on('change', setVal));
  return <input type="range" min="0" max="1" step="0.001" value={val} onChange={(e) => progress.set(parseFloat(e.target.value))} style={{ width: '100%', maxWidth: '400px' }} aria-label="Card stack progress" />;
}
