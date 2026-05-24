import { useState } from 'react';
import { useMotionValue, useSpring, useTransform, LazyMotion, m, domAnimation } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';
import { useAutoPlay } from '../../hooks/useAutoPlay';
import DemoControls from './DemoControls';

const navCue = defineCue("nav", {
  compact: 0,
  normal: 0.3,
  expanded: 0.7,
  full: 1,
});

const navItems = ['Home', 'Projects', 'About', 'Contact'];

const contentByCue: Record<string, string> = {
  compact: 'Compact navigation bar',
  normal: 'Standard navigation',
  expanded: 'Expanded with more space',
  full: 'Full-size navigation',
};

export default function NavMorph() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('compact');
  const [activeNav, setActiveNav] = useState(0);

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress);

  useMountEffect(() => observeCue(spring, navCue, {
    onEnter: (key) => setActiveCue(key),
  }));

  const navHeight = useTransform(spring, [0, 0.3, 0.7, 1], [48, 56, 72, 96]);
  const indicatorWidth = useTransform(spring, [0, 0.3, 0.7, 1], [40, 60, 80, 100]);
  const fontSize = useTransform(spring, [0, 0.3, 0.7, 1], [12, 14, 16, 18]);

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
        <m.div
          style={{
            height: navHeight,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1.5rem',
            background: '#111',
            borderRadius: '12px',
            border: '1px solid #1a1a1a',
            padding: '0 1rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <m.div
            style={{
              position: 'absolute',
              bottom: 0,
              left: `${activeNav * 25}%`,
              width: indicatorWidth,
              height: 3,
              background: '#00ff88',
              borderRadius: '3px 3px 0 0',
            }}
          />
          {navItems.map((item, i) => (
            <m.button
              key={item}
              onClick={() => setActiveNav(i)}
              style={{
                fontSize,
                padding: '0.5rem 1rem',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: activeNav === i ? '#00ff88' : '#888',
                fontWeight: activeNav === i ? 'bold' : 'normal',
                textTransform: 'uppercase',
                letterSpacing: '0.1em',
              }}
            >
              {item}
            </m.button>
          ))}
        </m.div>

        <div
          style={{
            padding: '3rem',
            textAlign: 'center',
            border: '1px solid #1a1a1a',
            borderRadius: '8px',
            fontSize: '1rem',
            color: '#aaa',
            width: '100%',
          }}
        >
          {contentByCue[activeCue]}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(navCue).map((key) => (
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
