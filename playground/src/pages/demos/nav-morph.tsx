import React, { useState } from 'react';
import { useMotionValue, useSpring, motion, useTransform } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const navCue = defineCue({
  compact: 0,
  normal: 0.3,
  expanded: 0.7,
  full: 1,
});

const navItems = ['Home', 'Projects', 'About', 'Contact'];

export default function NavMorphDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState<string>('compact');
  const [activeNav, setActiveNav] = useState(0);

  React.useEffect(() => {
    const unsub = observeCue(spring, navCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  const navHeight = useTransform(spring, [0, 0.3, 0.7, 1], [48, 56, 72, 96]);
  const indicatorWidth = useTransform(spring, [0, 0.3, 0.7, 1], [40, 60, 80, 100]);
  const fontSize = useTransform(spring, [0, 0.3, 0.7, 1], [12, 14, 16, 18]);

  const handleScrub = (e: React.ChangeEvent<HTMLInputElement>) => {
    progress.set(parseFloat(e.target.value));
  };

  return (
    <DemoLayout
      title="Nav Morph"
      description="Navigation bar morphing with sliding active indicator"
    >
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <motion.div
          style={{ height: navHeight }}
          className="nav-demo"
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '1.5rem',
            background: 'var(--ifm-card-background-color)',
            borderRadius: '12px',
            border: '1px solid var(--ifm-color-emphasis-200)',
            padding: '0 1rem',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <motion.div
            style={{
              position: 'absolute',
              bottom: 0,
              left: `${activeNav * 25}%`,
              width: indicatorWidth,
              height: 3,
              background: 'var(--ifm-color-primary)',
              borderRadius: '3px 3px 0 0',
            }}
          />
          {navItems.map((item, i) => (
            <motion.button
              key={item}
              onClick={() => setActiveNav(i)}
              style={{
                fontSize,
                padding: '0.5rem 1rem',
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                color: activeNav === i ? 'var(--ifm-color-primary)' : 'var(--ifm-color-emphasis-600)',
                fontWeight: activeNav === i ? 'bold' : 'normal',
              }}
            >
              {item}
            </motion.button>
          ))}
        </motion.div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(navCue).map((key) => (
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
