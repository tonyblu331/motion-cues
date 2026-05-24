import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';

const demos = [
  {
    id: 'shape-morph',
    title: 'Shape Morph',
    description: 'SVG path interpolation driven by cue thresholds',
    color: '#6366f1',
  },
  {
    id: 'card-stack',
    title: 'Card Stack',
    description: '3D spatial choreography with depth and rotation',
    color: '#8b5cf6',
  },
  {
    id: 'terminal',
    title: 'Terminal',
    description: 'Sequential cue-driven output with phase indicators',
    color: '#10b981',
  },
  {
    id: 'dashboard',
    title: 'Dashboard',
    description: 'Real-time data simulation with cue-driven sparklines',
    color: '#f59e0b',
  },
  {
    id: 'nav-morph',
    title: 'Nav Morph',
    description: 'Navigation bar morphing with sliding active indicator',
    color: '#ef4444',
  },
  {
    id: 'orchestra',
    title: 'Orchestra',
    description: 'Multi-layer cue orchestration with particles and waveforms',
    color: '#ec4899',
  },
];

export default function Demos(): JSX.Element {
  return (
    <Layout title="Demos" description="Interactive Motion Cues demos">
      <main className="container margin-vert--lg">
        <h1>Demos</h1>
        <p className="hero__subtitle">
          Interactive examples showcasing cue-driven animations
        </p>
        <div className="row" style={{ marginTop: '2rem' }}>
          {demos.map((demo) => (
            <div className="col col--4 margin-bottom--lg" key={demo.id}>
              <Link
                to={`/demos/${demo.id}`}
                className="card-demo"
                style={{
                  display: 'block',
                  padding: '1.5rem',
                  borderRadius: '12px',
                  border: `2px solid ${demo.color}`,
                  textDecoration: 'none',
                  color: 'inherit',
                  transition: 'transform 0.2s ease, box-shadow 0.2s ease',
                }}
              >
                <h3 style={{ color: demo.color, margin: '0 0 0.5rem' }}>
                  {demo.title}
                </h3>
                <p style={{ margin: 0, color: '#999' }}>{demo.description}</p>
              </Link>
            </div>
          ))}
        </div>
      </main>
    </Layout>
  );
}
