import { useRef, useState, useCallback, useEffect } from 'react'
import { animate, type AnimationPlaybackControls } from 'motion/react'

export function useAutoPlay(progress: { set: (v: number) => void }, opts?: { duration?: number }) {
  const duration = opts?.duration ?? 4000
  const containerRef = useRef<HTMLDivElement>(null)
  const animRef = useRef<AnimationPlaybackControls | null>(null)
  const [isPlaying, setIsPlaying] = useState(false)
  const [isInView, setIsInView] = useState(false)
  const pauseRef = useRef(false)

  const stop = useCallback(() => {
    animRef.current?.stop()
    animRef.current = null
    setIsPlaying(false)
  }, [])

  const start = useCallback(() => {
    stop()
    progress.set(0)
    const controls = animate(progress as Parameters<typeof animate>[0], 1, {
      duration: duration / 2,
      repeat: Infinity,
      repeatType: 'mirror',
      ease: 'easeInOut',
    })
    animRef.current = controls
    setIsPlaying(true)
  }, [progress, duration, stop])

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
        setIsInView(visible)
        if (visible && !pauseRef.current) {
          start()
        } else if (!visible) {
          stop()
        }
      },
      { threshold: 0.3 },
    )

    observer.observe(el)
    return () => observer.disconnect()
  }, [start, stop])

  useEffect(() => {
    return () => {
      animRef.current?.stop()
    }
  }, [])

  return { isPlaying, toggle, containerRef, isInView }
}
