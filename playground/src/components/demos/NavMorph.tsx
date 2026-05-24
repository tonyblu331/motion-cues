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
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '2rem' }}>
      <motion.div style={{
        height: navHeight, display: 'flex', alignItems: 'center', justifyContent: 'center',
        gap: '1.5rem', background: '#111', borderRadius: '12px',
        border: '1px solid #1a1a1a', padding: '0 1rem', position: 'relative', overflow: 'hidden',
      }}>
        <motion.div style={{
          position: 'absolute', bottom: 0, left: `${activeNav * 25}%`,
          width: indicatorWidth, height: 3, background: '#00ff88',
          borderRadius: '3px 3px 0 0',
        }} />
        {navItems.map((item, i) => (
          <motion.button key={item} onClick={() => setActiveNav(i)} style={{
            fontSize, padding: '0.5rem 1rem', background: 'none', border: 'none', cursor: 'pointer',
            color: activeNav === i ? '#00ff88' : '#888',
            fontWeight: activeNav === i ? 'bold' : 'normal',
            textTransform: 'uppercase', letterSpacing: '0.1em',
          }}>{item}</motion.button>
        ))}
      </motion.div>

      <div style={{ padding: '3rem', textAlign: 'center', border: '1px solid #1a1a1a', fontSize: '1rem', color: '#aaa' }}>
        {activeCue === 'compact' && 'Compact navigation bar'}
        {activeCue === 'normal' && 'Standard navigation'}
        {activeCue === 'expanded' && 'Expanded with more space'}
        {activeCue === 'full' && 'Full-size navigation'}
      </div>

      <CueLabels cues={Object.keys(navCue)} active={activeCue} color="#00ff88" />
      <DemoSlider progress={progress} />
    </div>
  );
}
