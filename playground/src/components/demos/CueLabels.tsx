export function CueLabels({
  cues, active, color, colorMap,
}: {
  cues: string[]; active: string; color?: string; colorMap?: Record<string, string>;
}) {
  return (
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', justifyContent: 'center' }}>
      {cues.map((key) => {
        const c = colorMap?.[key] ?? color ?? 'var(--nd-accent)';
        const isActive = active === key;
        return (
          <span key={key} className="cue-chip" style={{
            background: isActive ? c : 'transparent',
            color: isActive ? '#000' : 'var(--nd-text-disabled)',
            border: `1px solid ${isActive ? c : 'var(--nd-border-visible)'}`,
          }}>{key}</span>
        );
      })}
    </div>
  );
}
