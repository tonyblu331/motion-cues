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
          color: 'var(--nd-accent)',
          textDecoration: 'none',
          fontSize: '0.875rem',
          display: 'inline-block',
          marginBottom: '1.5rem',
          fontFamily: "'Space Mono', monospace",
          letterSpacing: '0.04em',
        }}
      >
        ← Back to Demos
      </a>
      <h1 style={{ fontFamily: "'Space Grotesk', 'Geist', 'Inter', -apple-system, sans-serif", fontWeight: 300, letterSpacing: '-0.03em', margin: '0 0 0.5rem' }}>
        {title}
      </h1>
      <p style={{ color: 'var(--nd-text-secondary)', margin: '0 0 2rem', fontSize: '1rem', lineHeight: 1.5 }}>
        {description}
      </p>
      <div
        style={{
          padding: '2rem',
          borderRadius: '12px',
          background: 'var(--nd-surface)',
          border: '1px solid var(--nd-border)',
          minHeight: '400px',
        }}
      >
        {children}
      </div>
    </div>
  );
}
