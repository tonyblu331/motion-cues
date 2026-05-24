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
    <button type="button" className="install-code" onClick={copy}>
      <span className="prompt">$</span>
      <span>npm install motion-cues</span>
      <span className="copy">{copied ? 'copied!' : 'copy'}</span>
    </button>
  );
}
