import { useState } from 'react';
import { useMotionValue, useSpring } from 'motion/react';
import { defineCue, observeCue } from 'motion-cues';
import { useMountEffect } from '../../hooks/useMountEffect';
import { DemoSlider } from './DemoSlider';
import { CueLabels } from './CueLabels';

const dashboardCue = defineCue("dashboard", { idle: 0, active: 0.3, busy: 0.7, peak: 1 });
const dataPoints = Array.from({ length: 32 }, (_, i) => Math.sin(i * 0.5) * 0.5 + 0.5);
const statusColors: Record<string, string> = { idle: '#6b7280', active: '#10b981', busy: '#f59e0b', peak: '#ef4444' };
const metrics = [
  { label: 'CPU', color: '#6366f1' },
  { label: 'Memory', color: '#8b5cf6' },
  { label: 'Network', color: '#ec4899' },
];

function Sparkline({ progress, color }: { progress: number; color: string }) {
  const points = dataPoints.map((v, i) => {
    const x = (i / (dataPoints.length - 1)) * 200;
    return `${x},${40 - v * 30 * progress}`;
  }).join(' ');
  return <svg width="200" height="50"><polyline points={points} fill="none" stroke={color} strokeWidth="2" /></svg>;
}

export default function Dashboard() {
  const progress = useMotionValue(0);
  const spring = useSpring(progress, { stiffness: 200, damping: 20 });
  const [activeCue, setActiveCue] = useState('idle');
  const [progVal, setProgVal] = useState(0);

  useMountEffect(() => observeCue(spring, dashboardCue, { onEnter: (key) => setActiveCue(key) }));
  useMountEffect(() => progress.on('change', setProgVal));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 24, width: '100%' }}>
      <div style={{
        padding: '8px 16px', borderRadius: '4px',
        background: statusColors[activeCue], color: '#fff',
        fontFamily: "'Space Mono', monospace", fontSize: '11px',
        fontWeight: 400, letterSpacing: '0.06em', textTransform: 'uppercase',
        textAlign: 'center', alignSelf: 'flex-start',
      }}>Status: {activeCue}</div>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        {metrics.map((m) => (
          <div key={m.label} style={{ padding: 16, borderRadius: '8px', background: 'var(--nd-surface)', border: '1px solid var(--nd-border)' }}>
            <div style={{ marginBottom: 8, fontFamily: "'Space Mono', monospace", fontSize: '11px', letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--nd-text-secondary)' }}>{m.label}</div>
            <Sparkline progress={progVal} color={m.color} />
          </div>
        ))}
      </div>

      <CueLabels cues={Object.keys(dashboardCue)} active={activeCue} colorMap={statusColors} />
      <DemoSlider progress={progress} />
    </div>
  );
}
