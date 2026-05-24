import React, { useState } from 'react';
import clsx from 'clsx';
import Link from '@docusaurus/Link';
import useDocusaurusContext from '@docusaurus/useDocusaurusContext';
import Layout from '@theme/Layout';
import Heading from '@theme/Heading';

function InstallCode() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText('npm install motion-cues');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div className="install-code" onClick={copy} role="button" tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && copy()}
      title="Click to copy">
      <span className="install-code-prompt">$</span>
      <span className="install-code-text">npm install motion-cues</span>
      <span className="install-code-copy">{copied ? 'copied!' : 'copy'}</span>
    </div>
  );
}

function HomepageHeader() {
  const { siteConfig } = useDocusaurusContext();
  return (
    <header className={clsx('hero hero--primary')}>
      <div className="container">
        <Heading as="h1" className="hero__title">
          {siteConfig.title}
        </Heading>
        <p className="hero__subtitle">{siteConfig.tagline}</p>
        <InstallCode />
        <div className="buttons" style={{ marginTop: '2rem' }}>
          <Link
            className="button button--secondary button--lg"
            to="/docs/intro"
          >
            Get Started
          </Link>
          <Link
            className="button button--primary button--lg margin-left--md"
            to="/demos"
          >
            View Demos
          </Link>
        </div>
      </div>
    </header>
  );
}

export default function Home(): JSX.Element {
  return (
    <Layout
      title="Motion Cues"
      description="Threshold cues on a MotionValue progress axis"
    >
      <HomepageHeader />
      <main className="container margin-vert--lg">
        <div className="row">
          <div className="col col--4">
            <h3>Threshold-Based</h3>
            <p>
              Define named thresholds on any MotionValue. Get callbacks when
              values cross them — ascending or descending.
            </p>
          </div>
          <div className="col col--4">
            <h3>Zero Overhead</h3>
            <p>
              Pure event detection on MotionValue changes. No RAF loops,
              no React re-renders until you opt in with useCueState.
            </p>
          </div>
          <div className="col col--4">
            <h3>Composable</h3>
            <p>
              Aggregate multiple observers with CueBus. Chain cues together
              for complex orchestration patterns.
            </p>
          </div>
        </div>
      </main>
    </Layout>
  );
}
