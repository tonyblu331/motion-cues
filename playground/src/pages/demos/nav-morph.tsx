import React, { useState, useEffect } from 'react';
import { useMotionValue, useSpring, useMotionValueEvent } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const navCue = defineCue({
  home: 0, search: 0.33, profile: 0.66, settings: 1,
});

const tabs = ['home', 'search', 'profile', 'settings'];

export default function NavMorphDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [slider, setSlider] = useState(0);
  const [activeCue, setActiveCue] = useState('home');
  const [indicatorStyle, setIndicatorStyle] = useState({ left: '0%', width: '25%' });

  useEffect(() => {
    const unsub = observeCue(spring, navCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  useMotionValueEvent(progress, "change", (v) => setSlider(v));

  useMotionValueEvent(spring, "change", (v) => {
    const idx = Math.min(3, Math.floor(v * 4));
    const frac = (v * 4) - idx;
    setIndicatorStyle({
      left: `${(idx + frac) * 25}%`,
      width: `${25 + (frac > 0.5 ? (frac - 0.5) * 10 : (0.5 - frac) * 10)}%`,
    });
  });

  return (
    <DemoLayout title="Nav Morph" description="Navigation indicator tracking progress through app states">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div style={{
          position: 'relative', borderBottom: '1px solid #1a1a1a', paddingBottom: '0.5rem',
        }}>
          <div style={{
            position: 'absolute', bottom: '0', height: '2px',
            background: '#00ff88', transition: 'none',
            ...indicatorStyle,
          }} />
          <div style={{ display: 'flex', justifyContent: 'space-around' }}>
            {tabs.map((tab) => (
              <button key={tab} style={{
                background: 'none', border: 'none',
                color: activeCue === tab ? '#00ff88' : '#555',
                fontSize: '0.8rem', textTransform: 'uppercase',
                letterSpacing: '0.1em', cursor: 'pointer', padding: '0.5rem 1rem',
              }}>
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div style={{
          padding: '3rem', textAlign: 'center',
          border: '1px solid #1a1a1a', fontSize: '1rem', color: '#aaa',
        }}>
          {activeCue === 'home' && 'Welcome to the app'}
          {activeCue === 'search' && 'Searching...'}
          {activeCue === 'profile' && 'User profile'}
          {activeCue === 'settings' && 'Settings panel'}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {tabs.map((key) => (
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
