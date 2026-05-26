import { useRef, useState, useCallback, useEffect } from 'react'
import { animate, type AnimationPlaybackControls, type MotionValue } from 'motion/react'

export function useAutoPlay(progress: MotionValue<number>, opts?: { duration?: number; from?: number; to?: number }) {
  const duration = opts?.duration ?? 4000
  const durationSeconds = duration / 1000
  const fromValue = opts?.from
  const toValue = opts?.to ?? 1
  const containerRef = useRef<HTMLDivElement>(null)
  const animRef = useRef<AnimationPlaybackControls | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const pauseRef = useRef(false)

  const stop = useCallback(() => {
    animRef.current?.stop()
    animRef.current = null
    setIsPlaying(false)
  }, [])

  const start = useCallback(() => {
    stop()
    const from = fromValue ?? progress.get()
    if (fromValue !== undefined) progress.set(fromValue)
    const controls = animate(progress, [from, toValue], {
      duration: durationSeconds / 2,
      repeat: Infinity,
      repeatType: 'mirror',
      ease: 'easeInOut',
    })
    animRef.current = controls
    setIsPlaying(true)
  }, [progress, durationSeconds, fromValue, toValue, stop])

  const toggle = useCallback(() => {
    if (isPlaying) {
      pauseRef.current = true
      stop()
    } else {
      pauseRef.current = false
      start()
    }
  }, [isPlaying, stop, start])

  useEffect(() => {
    const el = containerRef.current
    if (!el) return

    const observer = new IntersectionObserver(
      ([entry]) => {
        const visible = entry.isIntersecting
        if (visible && !pauseRef.current) start()
        else if (!visible) stop()
      },
      { threshold: 0.2 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [start, stop])

  useEffect(() => {
    return () => animRef.current?.stop()
  }, [])

  return { isPlaying, toggle, containerRef }
}
