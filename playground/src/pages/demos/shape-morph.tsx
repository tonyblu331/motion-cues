import React, { useState, useEffect } from 'react';
import { useMotionValue, useSpring, useMotionValueEvent } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const morphCue = defineCue({
  circle: 0, square: 0.33, triangle: 0.66,
});

const paths = {
  circle: 'M 50 10 A 40 40 0 1 1 50 90 A 40 40 0 1 1 50 10',
  square: 'M 15 15 L 85 15 L 85 85 L 15 85 Z',
  triangle: 'M 50 10 L 90 85 L 10 85 Z',
};

const shapeKeys = ['circle', 'square', 'triangle'];

export default function ShapeMorphDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [slider, setSlider] = useState(0);
  const [activeCue, setActiveCue] = useState('circle');
  const [path, setPath] = useState(paths.circle);
  const [opacity, setOpacity] = useState(0.5);

  useEffect(() => {
    const unsub = observeCue(spring, morphCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  useMotionValueEvent(progress, "change", (v) => setSlider(v));

  useMotionValueEvent(spring, "change", (v) => {
    if (v < 0.33) setPath(paths.circle);
    else if (v < 0.66) setPath(paths.square);
    else setPath(paths.triangle);

    if (v < 0.05) setOpacity(0.5 + (v / 0.05) * 0.5);
    else if (v > 0.95) setOpacity(1 - ((v - 0.95) / 0.05) * 0.5);
    else setOpacity(1);
  });

  return (
    <DemoLayout title="Shape Morph" description="SVG path interpolation driven by cue thresholds">
      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <svg width="200" height="200" viewBox="0 0 100 100" style={{ opacity }}>
          <path d={path} fill="none" stroke="#00ff88" strokeWidth="2" />
        </svg>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {shapeKeys.map((key) => (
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
