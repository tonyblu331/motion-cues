import { useState, useRef, useCallback, useEffect } from 'react'
import { useMotionValue, useSpring, LazyMotion, m, domAnimation } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'

const blastCue = defineCue('blast', { idle: 0, expanding: 0.35, peak: 0.7, fading: 1 })

const shapeTypes = ['circle', 'square', 'triangle', 'hexagon', 'diamond'] as const
type ShapeType = (typeof shapeTypes)[number]
const palette = ['#64748b', '#06b6d4', '#f59e0b', '#f43f5e']

const W = 280
const H = 260
const MAX_RADIUS = 160

const initialNodes = [
  { id: 0, shape: 0, color: 0, rx: 55, ry: 100, size: 24 },
  { id: 1, shape: 2, color: 1, rx: 140, ry: 50, size: 26 },
  { id: 2, shape: 4, color: 2, rx: 225, ry: 100, size: 24 },
  { id: 3, shape: 1, color: 3, rx: 100, ry: 200, size: 22 },
  { id: 4, shape: 3, color: 0, rx: 200, ry: 200, size: 28 },
]

function dist(a: { x: number; y: number }, b: { x: number; y: number }) {
  return Math.sqrt((a.x - b.x) ** 2 + (a.y - b.y) ** 2)
}

function ShapeSVG({ type, size, fill, stroke, strokeW }: {
  type: ShapeType; size: number; fill: string; stroke: string; strokeW: number
}) {
  const r = size
  switch (type) {
    case 'circle':
      return <circle r={r} fill={fill} stroke={stroke} strokeWidth={strokeW} />
    case 'square':
      return <rect x={-r} y={-r} width={r * 2} height={r * 2} fill={fill} stroke={stroke} strokeWidth={strokeW} />
    case 'triangle': {
      const h = r * 1.55
      return <polygon points={`0,${-r * 1.33} ${h},${r * 0.67} ${-h},${r * 0.67}`} fill={fill} stroke={stroke} strokeWidth={strokeW} />
    }
    case 'hexagon': {
      const pts = Array.from({ length: 6 }, (_, i) => {
        const a = (Math.PI / 3) * i - Math.PI / 6
        return `${Math.cos(a) * r},${Math.sin(a) * r}`
      }).join(' ')
      return <polygon points={pts} fill={fill} stroke={stroke} strokeWidth={strokeW} />
    }
    case 'diamond':
      return <polygon points={`0,${-r * 1.2} ${r},0 0,${r * 1.2} ${-r},0`} fill={fill} stroke={stroke} strokeWidth={strokeW} />
  }
}

export default function BlastShapes() {
  const progress = useMotionValue(0)
  const spring = useSpring(progress, { stiffness: 200, damping: 20 })
  const [activeCue, setActiveCue] = useState('idle')

  const [nodes, setNodes] = useState(initialNodes)
  const [blastId, setBlastId] = useState<number | null>(null)
  const [blastR, setBlastR] = useState(0)
  const [affected, setAffected] = useState<Set<number>>(new Set())
  const [quiverIds, setQuiverIds] = useState<Set<number>>(new Set())

  const nodesRef = useRef(nodes)
  nodesRef.current = nodes

  const dragRef = useRef<{ id: number; sx: number; sy: number } | null>(null)
  const posRefs = useRef(new Map<number, { x: number; y: number }>())
  const autoRef = useRef<ReturnType<typeof requestAnimationFrame>>(0)
  const autoIdx = useRef(0)
  const blastAnimRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const affectedAccRef = useRef(new Set<number>())

  const { isPlaying, toggle, containerRef } = useAutoPlay(progress)

  useMountEffect(() => observeCue(spring, blastCue, { onEnter: (key) => setActiveCue(key) }))

  const triggerBlast = useCallback((nodeId: number) => {
    if (blastAnimRef.current) {
      clearTimeout(blastAnimRef.current)
      blastAnimRef.current = null
    }

    const currentNodes = nodesRef.current
    const srcNode = currentNodes.find((n) => n.id === nodeId)
    if (!srcNode) return

    const src = { x: srcNode.rx, y: srcNode.ry }

    setBlastId(nodeId)
    setBlastR(0)
    setAffected(new Set())
    setQuiverIds(new Set())
    affectedAccRef.current = new Set()

    const start = performance.now()
    const duration = 800

    function tick(now: number) {
      const elapsed = now - start
      const v = Math.min(elapsed / duration, 1)
      const ease = 1 - (1 - v) ** 3
      const r = ease * MAX_RADIUS

      const aff = new Set<number>()
      const qv = new Set<number>()
      const curNodes = nodesRef.current

      curNodes.forEach((n) => {
        if (n.id === nodeId) return
        const pos = posRefs.current.get(n.id) ?? { x: n.rx, y: n.ry }
        const d = dist(src, pos)
        if (d <= r + n.size) {
          aff.add(n.id)
          affectedAccRef.current.add(n.id)
          if (Math.abs(d - r) < n.size + 10) qv.add(n.id)
        }
      })

      setAffected(aff)
      setQuiverIds(qv)
      setBlastR(r)

      if (v < 1) {
        blastAnimRef.current = setTimeout(() => tick(performance.now()), 16)
      } else {
        setNodes((prev) =>
          prev.map((n) => {
            if (n.id === nodeId || !affectedAccRef.current.has(n.id)) return n
            return {
              ...n,
              shape: (n.shape + 1) % shapeTypes.length,
              color: (n.color + 1) % palette.length,
            }
          }),
        )
        setBlastId(null)
        setBlastR(0)
        setAffected(new Set())
        setQuiverIds(new Set())
        blastAnimRef.current = null
      }
    }

    blastAnimRef.current = setTimeout(() => tick(performance.now()), 16)
  }, [])

  useEffect(() => {
    posRefs.current.clear()
    nodes.forEach((n) => posRefs.current.set(n.id, { x: n.rx, y: n.ry }))
  }, [nodes])

  useEffect(() => {
    if (!isPlaying) return
    let frame = 0
    const loop = () => {
      frame++
      if (frame % 90 === 0 && blastAnimRef.current === null) {
        const idx = autoIdx.current % nodesRef.current.length
        autoIdx.current++
        triggerBlast(nodesRef.current[idx].id)
      }
      autoRef.current = requestAnimationFrame(loop)
    }
    autoRef.current = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(autoRef.current)
  }, [isPlaying, triggerBlast])

  useEffect(() => {
    return () => {
      cancelAnimationFrame(autoRef.current)
      if (blastAnimRef.current) clearTimeout(blastAnimRef.current)
    }
  }, [])

  const handlePointerDown = useCallback((e: React.PointerEvent, nodeId: number) => {
    e.preventDefault()
    if (blastAnimRef.current === null) triggerBlast(nodeId)
    dragRef.current = { id: nodeId, sx: e.clientX, sy: e.clientY }
  }, [triggerBlast])

  const handlePointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragRef.current) return
    const { id, sx, sy } = dragRef.current
    const dx = e.clientX - sx
    const dy = e.clientY - sy
    setNodes((prev) =>
      prev.map((n) => {
        if (n.id !== id) return n
        const nx = Math.max(20, Math.min(W - 20, n.rx + dx))
        const ny = Math.max(20, Math.min(H - 20, n.ry + dy))
        posRefs.current.set(id, { x: nx, y: ny })
        return { ...n, rx: nx, ry: ny }
      }),
    )
    dragRef.current = { id, sx: e.clientX, sy: e.clientY }
  }, [])

  const handlePointerUp = useCallback(() => {
    if (!dragRef.current) return
    const orig = initialNodes.find((n) => n.id === dragRef.current!.id)
    if (orig) {
      const origId = orig.id
      const current = nodesRef.current.find((n) => n.id === origId)
      if (current) {
        const fromX = current.rx
        const fromY = current.ry
        const toX = orig.rx
        const toY = orig.ry
        const startT = performance.now()
        const dur = 400

        function springBack(now: number) {
          const t = Math.min((now - startT) / dur, 1)
          const ease = 1 - (1 - t) ** 3
          const x = fromX + (toX - fromX) * ease
          const y = fromY + (toY - fromY) * ease
          setNodes((prev) =>
            prev.map((n) => {
              if (n.id !== origId) return n
              posRefs.current.set(n.id, { x, y })
              return { ...n, rx: x, ry: y }
            }),
          )
          if (t < 1) requestAnimationFrame(springBack)
        }
        requestAnimationFrame(springBack)
      }
    }
    dragRef.current = null
  }, [])

  const ring1Opacity = blastR > 0 ? Math.max(0, 1 - (blastR / MAX_RADIUS) * 1.2) : 0
  const ring2Opacity = blastR > 0 ? Math.max(0, 1 - Math.abs(blastR / MAX_RADIUS - 0.5) * 2.5) : 0
  const ring3Opacity = blastR > 0 ? Math.max(0, 1 - Math.abs(blastR / MAX_RADIUS - 0.3) * 3) : 0

  return (
    <LazyMotion features={domAnimation}>
      <div ref={containerRef} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.5rem' }}>
        <svg
          width={W}
          height={H}
          style={{ overflow: 'visible', cursor: dragRef.current ? 'grabbing' : 'default' }}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {nodes.map((node) => {
            const shapeType = shapeTypes[node.shape]
            const fill = palette[node.color]
            const isAffected = affected.has(node.id)
            const isQuiver = quiverIds.has(node.id)
            const isSource = blastId === node.id
            const strokeW = isAffected ? 3 : isQuiver ? 2.5 : 1.5
            const stroke = isAffected ? palette[(node.color + 1) % palette.length] : isSource ? '#ffffff' : fill
            const jitterX = isQuiver ? (Math.random() - 0.5) * 3 : 0
            const jitterY = isQuiver ? (Math.random() - 0.5) * 3 : 0

            return (
              <g
                key={node.id}
                transform={`translate(${node.rx + jitterX},${node.ry + jitterY})`}
                style={{ filter: isSource ? 'drop-shadow(0 0 6px rgba(255,255,255,0.5))' : undefined }}
                onPointerDown={(e) => handlePointerDown(e, node.id)}
              >
                <ShapeSVG type={shapeType} size={node.size} fill={fill} stroke={stroke} strokeW={strokeW} />
              </g>
            )
          })}

          {blastId !== null && (
            <>
              <circle cx={nodes[blastId].rx} cy={nodes[blastId].ry} r={blastR} fill="none" stroke="rgba(255,255,255,0.6)" strokeWidth="2" opacity={ring1Opacity} />
              <circle cx={nodes[blastId].rx} cy={nodes[blastId].ry} r={blastR * 0.7} fill="none" stroke="rgba(255,255,255,0.35)" strokeWidth="1" opacity={ring2Opacity} />
              <circle cx={nodes[blastId].rx} cy={nodes[blastId].ry} r={blastR * 0.4} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth="1.5" opacity={ring3Opacity} />
            </>
          )}
        </svg>

        <div style={{ display: 'flex', gap: '0.5rem' }}>
          {Object.keys(blastCue).map((key) => (
            <span key={key} style={{
              padding: '0.25rem 0.75rem', borderRadius: '999px',
              background: activeCue === key ? '#06b6d4' : 'transparent',
              color: activeCue === key ? '#000' : '#888',
              border: `1px solid ${activeCue === key ? '#06b6d4' : '#333'}`,
              fontSize: '0.875rem', textTransform: 'capitalize',
            }}>
              {key}
            </span>
          ))}
        </div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </div>
    </LazyMotion>
  )
}
