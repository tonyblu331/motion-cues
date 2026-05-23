import React, { useState, useEffect } from 'react';
import { useMotionValue, useSpring, useMotionValueEvent } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import DemoLayout from '../../components/DemoLayout';

const orchestraCue = defineCue({
  intro: 0, build: 0.25, climax: 0.5, sustain: 0.75, resolve: 1,
});

const actors = [
  { name: 'bass', start: 0, end: 1, color: '#6366f1' },
  { name: 'pads', start: 0.15, end: 0.85, color: '#8b5cf6' },
  { name: 'lead', start: 0.25, end: 1, color: '#ec4899' },
  { name: 'arp', start: 0.3, end: 0.9, color: '#00ff88' },
  { name: 'perc', start: 0.5, end: 0.7, color: '#f59e0b' },
  { name: 'outro', start: 0.85, end: 1, color: '#ff4444' },
];

export default function OrchestraDemo(): JSX.Element {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [slider, setSlider] = useState(0);
  const [activeCue, setActiveCue] = useState('intro');
  const [activeActors, setActiveActors] = useState(new Set<string>());

  useEffect(() => {
    const unsub = observeCue(spring, orchestraCue, {
      onEnter: (key) => setActiveCue(key),
    });
    return unsub;
  }, [spring]);

  useMotionValueEvent(progress, "change", (v) => setSlider(v));

  useMotionValueEvent(spring, "change", (v) => {
    setActiveActors(new Set(
      actors.filter((a) => v >= a.start && v <= a.end).map((a) => a.name)
    ));
  });

  return (
    <DemoLayout title="Orchestra" description="Multi-layer actor composition with overlapping cue ranges">
      <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.5rem' }}>
          {actors.map((actor) => {
            const isActive = activeActors.has(actor.name);
            return (
              <div key={actor.name} style={{
                display: 'flex', alignItems: 'center', gap: '1rem',
                opacity: isActive ? 1 : 0.25,
              }}>
                <span style={{
                  width: '80px', fontSize: '0.75rem',
                  textTransform: 'uppercase', color: actor.color,
                }}>
                  {actor.name}
                </span>
                <div style={{
                  flex: 1, height: '8px', background: '#111', position: 'relative',
                }}>
                  <div style={{
                    position: 'absolute', left: `${actor.start * 100}%`,
                    width: `${(actor.end - actor.start) * 100}%`, height: '100%',
                    background: actor.color, opacity: isActive ? 1 : 0.3,
                  }} />
                </div>
                <span style={{ fontSize: '0.7rem', color: '#555', width: '60px', textAlign: 'right' }}>
                  {actor.start.toFixed(2)}-{actor.end.toFixed(2)}
                </span>
              </div>
            );
          })}
        </div>

        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          {Object.keys(orchestraCue).map((key) => (
            <span key={key} style={{
              padding: '0.2rem 0.5rem',
              background: activeCue === key ? '#00ff88' : 'transparent',
              color: activeCue === key ? '#000' : '#555',
              border: `1px solid ${activeCue === key ? '#00ff88' : '#222'}`,
              fontSize: '0.7rem',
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
