import { useState } from 'react'

const managers = [
  { key: 'pnpm', cmd: 'pnpm add motion-cues', label: 'pnpm' },
  { key: 'npm', cmd: 'npm install motion-cues', label: 'npm' },
  { key: 'bun', cmd: 'bun add motion-cues', label: 'bun' },
]

export default function InstallCode() {
  const [active, setActive] = useState(0)
  const [copied, setCopied] = useState(false)

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(managers[active].cmd)
      setCopied(true)
      setTimeout(() => setCopied(false), 2000)
    } catch {}
  }

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', alignItems: 'stretch', borderRadius: '10px', overflow: 'hidden', border: '1px solid #262626', background: '#0a0a0a' }}>
      <div style={{ display: 'flex', borderBottom: '1px solid #1a1a1a' }}>
        {managers.map((m, i) => (
          <button key={m.key} type="button" onClick={() => { setActive(i); setCopied(false) }}
            style={{
              flex: 1, padding: '0.4rem 1rem', border: 'none', cursor: 'pointer', fontSize: '0.8rem',
              background: active === i ? '#0a0a0a' : '#111',
              color: active === i ? '#e6e6e6' : '#555',
              fontWeight: active === i ? 600 : 400,
              borderBottom: active === i ? '1px solid #00ff88' : '1px solid transparent',
              marginBottom: '-1px',
              transition: 'color 0.15s, border-color 0.15s',
            }}
          >
            {m.label}
          </button>
        ))}
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', padding: '0.75rem 1rem' }}>
        <span style={{ color: '#555', userSelect: 'none', fontSize: '0.9rem' }}>$</span>
        <code style={{ color: '#e6e6e6', fontSize: '0.9rem', flex: 1 }}>{managers[active].cmd}</code>
        <button type="button" onClick={copy}
          style={{
            fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '0.05em',
            color: copied ? '#00ff88' : '#888',
            padding: '0.2rem 0.5rem', border: `1px solid ${copied ? '#00ff88' : '#4d4d4d'}`,
            borderRadius: '4px', background: 'transparent', cursor: 'pointer', whiteSpace: 'nowrap',
            transition: 'color 0.15s, border-color 0.15s',
          }}
        >
          {copied ? 'copied!' : 'copy'}
        </button>
      </div>
    </div>
  )
}
