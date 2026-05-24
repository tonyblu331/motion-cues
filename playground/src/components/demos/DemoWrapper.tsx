import type { ReactNode } from 'react';

interface DemoWrapperProps {
  title: string;
  description: string;
  children: ReactNode;
}

export default function DemoWrapper({ title, description, children }: DemoWrapperProps) {
  return (
    <div style={{ maxWidth: '720px', margin: '0 auto', padding: '2rem 1rem' }}>
      <a
        href="/motion-cues/demos"
        style={{
          color: '#00cc6a',
          textDecoration: 'none',
          fontSize: '0.875rem',
          display: 'inline-block',
          marginBottom: '1.5rem',
        }}
      >
        ← Back to Demos
      </a>
      <h1 style={{ fontFamily: "'Geist', 'Inter', -apple-system, sans-serif", margin: '0 0 0.5rem' }}>
        {title}
      </h1>
      <p style={{ color: '#b3b3b3', margin: '0 0 2rem', fontSize: '1rem', lineHeight: 1.5 }}>
        {description}
      </p>
      <div
        style={{
          padding: '2rem',
          borderRadius: '12px',
          background: '#111',
          border: '1px solid #1a1a1a',
          minHeight: '400px',
        }}
      >
        {children}
      </div>
    </div>
  );
}
