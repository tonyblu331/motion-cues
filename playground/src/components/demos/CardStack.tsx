import { useMemo, useState, type CSSProperties } from 'react'
import { LazyMotion, domAnimation, m, useMotionValue, useMotionValueEvent, useSpring } from 'motion/react'
import { defineCue, observeCue } from 'motion-cues'
import { useMountEffect } from '../../hooks/useMountEffect'
import { useAutoPlay } from '../../hooks/useAutoPlay'
import DemoControls from './DemoControls'

type StackPhase = 'deck' | 'fan' | 'focus' | 'stack'

const stackCue = defineCue('cards.stack', {
  deck: 0,
  fan: 0.24,
  focus: 0.58,
  stack: 0.86,
} satisfies Record<StackPhase, number>)

const cards = [
  { title: 'Observe', meta: 'thresholds', accent: '#7dd3fc' },
  { title: 'Resolve', meta: 'direction', accent: '#00cc6a' },
  { title: 'Compose', meta: 'spring lag', accent: '#ffb020' },
  { title: 'Paint', meta: 'motion cue', accent: '#ff2d55' },
  { title: 'Settle', meta: 'callback', accent: '#f4f4f4' },
] as const

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function clamp01(value: number) {
  return Math.max(0, Math.min(1, value))
}

function cardPose(index: number, progress: number) {
  const center = index - (cards.length - 1) / 2
  const fan = clamp01(progress / 0.58)
  const stack = clamp01((progress - 0.58) / 0.42)
  const spreadX = center * 42 * fan
  const spreadY = Math.abs(center) * 12 * fan
  const focusLift = index === 2 ? -26 * stack : Math.abs(center) * 10 * stack

  return {
    x: lerp(spreadX, center * 10, stack),
    y: lerp(spreadY, index * 9, stack) + focusLift,
    rotateZ: lerp(center * 8 * fan, center * 1.6, stack),
    rotateX: lerp(0, 7, stack),
    scale: lerp(1 - Math.abs(center) * 0.025, 1 - index * 0.018, stack),
    zIndex: index === 2 && progress > 0.5 ? 10 : cards.length - index,
  }
}

export default function CardStack() {
  const progress = useMotionValue(0)
  const spring = useSpring(progress, { stiffness: 170, damping: 24, mass: 0.8 })
  const [value, setValue] = useState(0)
  const [phase, setPhase] = useState<StackPhase>('deck')
  const { isPlaying, toggle, containerRef } = useAutoPlay(progress, { duration: 5200 })

  useMountEffect(() => observeCue(spring, stackCue, {
    onEnter: (key) => setPhase(key),
  }))
  useMotionValueEvent(spring, 'change', setValue)

  const poses = useMemo(() => cards.map((_, index) => cardPose(index, value)), [value])

  return (
    <LazyMotion features={domAnimation}>
      <section ref={containerRef} className="card-stack-demo" aria-label="Card stack choreography demo">
        <div className="card-stack-demo__stage" data-phase={phase}>
          {cards.map((card, index) => {
            const pose = poses[index]
            return (
              <m.article
                key={card.title}
                className="card-stack-demo__card"
                style={{ '--card-accent': card.accent, zIndex: pose.zIndex } as CSSProperties}
                animate={{
                  x: pose.x,
                  y: pose.y,
                  rotateX: pose.rotateX,
                  rotateZ: pose.rotateZ,
                  scale: pose.scale,
                }}
                transition={{ type: 'spring', stiffness: 260, damping: 30, mass: 0.76 }}
              >
                <span>{card.meta}</span>
                <strong>{card.title}</strong>
                <i aria-hidden="true" />
              </m.article>
            )
          })}
        </div>

        <DemoControls progress={progress} isPlaying={isPlaying} onToggle={toggle} />
      </section>
    </LazyMotion>
  )
}