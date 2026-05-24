import { useState } from 'react';
import { useMotionValue, useSpring, useTransform, LazyMotion, m, domAnimation } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';
import { useAutoPlay } from '../../hooks/useAutoPlay';
import DemoControls from './DemoControls';

const morphCue = defineCue("morph", {
  circle: 0,
  square: 0.33,
  triangle: 0.66,
});

const paths: Record<string, string> = {
  circle: 'M 50 10 A 40 40 0 1 1 50 90 A 40 40 0 1 1 50 10',
  square: 'M 15 15 L 85 15 L 85 85 L 15 85 Z',
  triangle: 'M 50 10 L 90 85 L 10 85 Z',
};

const pathKeys = Object.keys(paths);

export default function ShapeMorph() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('circle');
  const [path, setPath] = useState(paths.circle);

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress);

  useMountEffect(() => observeCue(spring, morphCue, {
    onEnter: (key) => setActiveCue(key),
  }));

  const pathIndex = useTransform(spring, [0, 0.33, 0.66, 1], [0, 1, 2, 2]);
  useMountEffect(() => pathIndex.on('change', (val) => {
    const idx = Math.round(val) % pathKeys.length;
    setPath(paths[pathKeys[idx]!]!);
  }));

  const opacity = useTransform(spring, [0, 0.05, 0.95, 1], [0.5, 1, 1, 0.5]);

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <m.svg width="200" height="200" viewBox="0 0 100 100" style={{ opacity }}>
          <m.path
            d={path}
            fill="none"
            stroke="#00ff88"
            strokeWidth="2"
            transition={{ duration: 0.3 }}
          />
        </m.svg>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {pathKeys.map((key) => (
            <span
              key={key}
              style={{
                padding: '0.25rem 0.75rem',
                borderRadius: '999px',
                background: activeCue === key ? '#00ff88' : 'transparent',
                color: activeCue === key ? '#000' : '#888',
                border: `1px solid ${activeCue === key ? '#00ff88' : '#333'}`,
                fontSize: '0.875rem',
                textTransform: 'capitalize',
              }}
            >
              {key}
            </span>
          ))}
        </div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  );
}
