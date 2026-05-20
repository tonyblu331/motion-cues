import React, { useState } from 'react';
import { useMotionValue, useSpring, useTransform, motion } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const morphCue = defineCue({
  circle: 0,
  square: 0.33,
  triangle: 0.66,
});

// SVG paths for each shape
const paths = {
  circle: 'M 50 10 A 40 40 0 1 1 50 90 A 40 40 0 1 1 50 10',
  square: 'M 15 15 L 85 15 L 85 85 L 15 85 Z',
  triangle: 'M 50 10 L 90 85 L 10 85 Z',
};

const pathKeys = Object.keys(paths);

export default function ShapeMorphDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });

  const [activeCue, setActiveCue] = useState<string>('circle');

  React.useEffect(() => {
    const unsub = observeCue(spring, morphCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  const pathIndex = useTransform(spring, [0, 0.33, 0.66, 1], [0, 1, 2, 2]);
  const opacity = useTransform(spring, [0, 0.05, 0.95, 1], [0.5, 1, 1, 0.5]);

  const [path, setPath] = useState(paths.circle);

  React.useEffect(() => {
    const unsub = pathIndex.on('change', (val) => {
      const idx = Math.round(val) % pathKeys.length;
      setPath(paths[pathKeys[idx] as keyof typeof paths]);
    });
    return unsub;
  }, [pathIndex]);

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    progress.set(parseFloat(e.target.value));
  };

  return (
    <DemoLayout
      title="Shape Morph"
      description="SVG path interpolation driven by cue thresholds"
    >
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <motion.svg
          width="200"
          height="200"
          viewBox="0 0 100 100"
          style={{ opacity }}
        >
          <motion.path
            d={path}
            fill="none"
            stroke="var(--ifm-color-primary)"
            strokeWidth="2"
            transition={{ duration: 0.3 }}
          />
        </motion.svg>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {pathKeys.map((key) => (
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
