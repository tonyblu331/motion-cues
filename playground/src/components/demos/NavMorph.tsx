import { useState } from 'react';
import { useMotionValue, useSpring, useTransform, motion } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';
import { DemoSlider } from './DemoSlider';
import { CueLabels } from './CueLabels';

const navCue = defineCue("nav", { compact: 0, normal: 0.3, expanded: 0.7, full: 1 });
const navItems = ['Home', 'Projects', 'About', 'Contact'];

export default function NavMorph() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('compact');
  const [activeNav, setActiveNav] = useState(0);

  useMountEffect(() => observeCue(spring, navCue, { onEnter: (key) => setActiveCue(key) }));

  const navHeight = useTransform(spring, [0, 0.3, 0.7, 1], [48, 56, 72, 96]);
  const indicatorWidth = useTransform(spring, [0, 0.3, 0.7, 1], [40, 60, 80, 100]);
  const fontSize = useTransform(spring, [0, 0.3, 0.7, 1], [12, 14, 16, 18]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, width: '100%' }}>
      <motion.div style={{
        height: navHeight, display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: 24, background: 'var(--nd-surface)', borderRadius: '12px',
        border: '1px solid var(--nd-border)', padding: '0 16px', position: 'relative', overflow: 'hidden',
      }}>
        <motion.div style={{
          position: 'absolute', bottom: 0, left: `${activeNav * 25}%`,
          width: indicatorWidth, height: 2, background: 'var(--nd-accent)',
        }} />
        {navItems.map((item, i) => (
          <motion.button key={item} onClick={() => setActiveNav(i)} style={{
            fontSize, padding: '0.5rem 1rem', background: 'none', border: 'none', cursor: 'pointer',
            color: activeNav === i ? 'var(--nd-accent)' : 'var(--nd-text-disabled)',
            fontWeight: 400,
            fontFamily: "'Space Mono', monospace",
            textTransform: 'uppercase', letterSpacing: '0.08em',
          }}>{item}</motion.button>
        ))}
      </motion.div>

      <div style={{ padding: '24px', textAlign: 'center', border: '1px solid var(--nd-border)', fontFamily: "'Space Mono', monospace", fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--nd-text-secondary)' }}>
        {activeCue}
      </div>

      <CueLabels cues={Object.keys(navCue)} active={activeCue} color="#00ff88" />
      <DemoSlider progress={progress} />
    </div>
  );
}
