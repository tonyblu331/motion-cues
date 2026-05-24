export function CueLabels({
  cues, active, color, colorMap,
}: {
  cues: string[]; active: string; color?: string; colorMap?: Record<string, string>;
}) {
  return (
    <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
      {cues.map((key) => {
        const c = colorMap?.[key] ?? color ?? '#00ff88';
        return (
          <span key={key} style={{
            padding: '0.25rem 0.75rem', borderRadius: '999px',
            background: active === key ? c : 'transparent',
            color: active === key ? '#fff' : '#888',
            border: `1px solid ${active === key ? c : '#333'}`,
            fontSize: '0.875rem', textTransform: 'capitalize',
          }}>{key}</span>
        );
      })}
    </div>
  );
}
