import React from 'react';
import Layout from '@theme/Layout';
import Link from '@docusaurus/Link';
import type { ReactNode } from 'react';

interface DemoLayoutProps {
  title: string;
  description: string;
  children: ReactNode;
}

export default function DemoLayout({
  title,
  description,
  children,
}: DemoLayoutProps): JSX.Element {
  return (
    <Layout title={title} description={description}>
      <main className="container margin-vert--lg">
        <div style={{ marginBottom: '1rem' }}>
          <Link to="/demos">← Back to Demos</Link>
        </div>
        <h1>{title}</h1>
        <p className="hero__subtitle">{description}</p>
        <div
          style={{
            marginTop: '2rem',
            padding: '2rem',
            borderRadius: '12px',
            background: 'var(--ifm-card-background-color)',
            border: '1px solid var(--ifm-color-emphasis-200)',
            minHeight: '400px',
          }}
        >
          {children}
        </div>
      </main>
    </Layout>
  );
}
