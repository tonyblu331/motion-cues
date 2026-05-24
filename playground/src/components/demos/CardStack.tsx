import { useState } from 'react';
import { useMotionValue, useSpring, LazyMotion, m, domAnimation, useTransform } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';
import { useAutoPlay } from '../../hooks/useAutoPlay';
import DemoControls from './DemoControls';

const stackCue = defineCue("stack", {
  spread: 0,
  fanned: 0.5,
  stacked: 1,
});

const cardColors = ['#6366f1', '#8b5cf6', '#ec4899', '#f59e0b'];

const cardConfigs = [
  { y: [0, 0, 0], rotateX: [0, -5, 0], rotateZ: [0, -4.5, 0], scale: [1, 0.95, 1] },
  { y: [60, 30, 0], rotateX: [0, -10, 0], rotateZ: [0, -1.5, 0], scale: [1, 0.93, 1] },
  { y: [120, 60, 0], rotateX: [0, -15, 0], rotateZ: [0, 1.5, 0], scale: [1, 0.91, 1] },
  { y: [180, 90, 0], rotateX: [0, -20, 0], rotateZ: [0, 4.5, 0], scale: [1, 0.89, 1] },
];

export default function CardStack() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('spread');

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress);

  useMountEffect(() => observeCue(spring, stackCue, {
    onEnter: (key) => setActiveCue(key),
  }));

  const transforms = cardConfigs.map((c) => ({
    y: useTransform(spring, [0, 0.5, 1], c.y),
    rotateX: useTransform(spring, [0, 0.5, 1], c.rotateX),
    rotateZ: useTransform(spring, [0, 0.5, 1], c.rotateZ),
    scale: useTransform(spring, [0, 0.5, 1], c.scale),
  }));

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <div
          style={{
            perspective: '800px',
            width: '200px',
            height: '280px',
            position: 'relative',
          }}
        >
          {cardColors.map((color, i) => (
            <div
              key={color}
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
              <m.div
                style={{
                  y: transforms[i].y,
                  rotateX: transforms[i].rotateX,
                  rotateZ: transforms[i].rotateZ,
                  scale: transforms[i].scale,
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
              </m.div>
            </div>
          ))}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {['spread', 'fanned', 'stacked'].map((key) => (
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
