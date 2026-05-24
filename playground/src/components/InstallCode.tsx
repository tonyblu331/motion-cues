import { useState } from 'react';

export default function InstallCode() {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText('npm install motion-cues');
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  };

  return (
    <div class="install-code" onClick={copy} role="button" tabIndex={0}
      onKeyDown={(e) => e.key === 'Enter' && copy()}>
      <span class="prompt">$</span>
      <span>npm install motion-cues</span>
      <span class="copy">{copied ? 'copied!' : 'copy'}</span>
    </div>
  );
}
