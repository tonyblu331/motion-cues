import React, { useState } from 'react';
import { useMotionValue, useSpring, motion, useTransform } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const stackCue = defineCue({
  spread: 0,
  fanned: 0.5,
  stacked: 1,
});

const cardColors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b'];

export default function CardStackDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState<string>('spread');

  React.useEffect(() => {
    const unsub = observeCue(spring, stackCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    progress.set(parseFloat(e.target.value));
  };

  return (
    <DemoLayout
      title="Card Stack"
      description="3D spatial choreography with depth and rotation"
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <div
          style={{
            perspective: '800px',
            width: '200px',
            height: '280px',
            position: 'relative',
          }}
        >
          {cardColors.map((color, i) => (
            <motion.div
              key={i}
              style={{
                position: 'absolute',
                width: '180px',
                height: '240px',
                borderRadius: '12px',
                background: color,
                left: '10px',
                top: '20px',
                boxShadow: '0 8px 32px rgba(0,0,0,0.2)',
              }}
            >
              <motion.div
                style={{
                  y: useTransform(spring, [0, 0.5, 1], [i * 60, i * 30, 0]),
                  rotateX: useTransform(spring, [0, 0.5, 1], [0, -5 * (i + 1), 0]),
                  rotateZ: useTransform(spring, [0, 0.5, 1], [0, (i - 1.5) * 3, 0]),
                  scale: useTransform(spring, [0, 0.5, 1], [1, 0.95 - i * 0.02, 1]),
                }}
                className="card-inner"
                style={{
                  width: '100%',
                  height: '100%',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  color: '#fff',
                  fontSize: '1.5rem',
                  fontWeight: 'bold',
                }}
              >
                {i + 1}
              </motion.div>
            </motion.div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {['spread', 'fanned', 'stacked'].map((key) => (
            <span
              key={key}
              style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '999px',
                background: activeCue === key ? 'var(--ifm-color-primary)' : 'transparent',
                color: activeCue === key ? '#fff' : 'var(--ifm-color-emphasis-600)',
                border: `1px solid ${activeCue === key ? 'var(--ifm-color-primary)' : 'var(--ifm-color-emphasis-300)'}`,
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
