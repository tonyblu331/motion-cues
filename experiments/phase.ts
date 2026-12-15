// Experimental. Uses the MotionValue subscription surface without a frame loop.
type NumericSource = {
    get(): number
    on(event: "change", notify: (value: number) => void): () => void
}

export function phase(start: number, end: number) {
    if (!Number.isFinite(start) || !Number.isFinite(end) || start === end)
        throw new RangeError("Expected two distinct finite endpoints")
    const span = end - start
    if (!Number.isFinite(span)) throw new RangeError("Window too wide")
    return {
        at: (progress: number) => start + progress * span,
        progress: (value: number) => Math.max(0, Math.min(1, (value - start) / span)),
        window: (a: number, b: number) => phase(start + a * span, start + b * span),
    }
}

export function onCross<K extends string>(
    source: NumericSource,
    points: Record<K, number>,
    notify: (name: K, direction: 1 | -1) => void
) {
    const keys = (Object.keys(points) as K[]).map(name => ({name, at: points[name]}))
    if (keys.some(key => !Number.isFinite(key.at))) throw new RangeError("Invalid threshold")
    keys.sort((a, b) => a.at - b.at)
    const upper = (value: number) => {
        let lo = 0, hi = keys.length
        while (lo < hi) {
            const mid = (lo + hi) >>> 1
            if (keys[mid].at <= value) lo = mid + 1
            else hi = mid
        }
        return lo
    }
    const initial = source.get()
    if (!Number.isFinite(initial)) throw new RangeError("Invalid initial value")
    let cursor = upper(initial)
    let active = true, running = false
    const pending: number[] = []
    const off = source.on("change", value => {
        if (!active || !Number.isFinite(value)) return
        if (running) { pending.push(value); return }
        if ((cursor === 0 || keys[cursor - 1].at <= value) &&
            (cursor === keys.length || value < keys[cursor].at)) return
        running = true
        try {
            for (let next = 0; active; next++) {
                const target = upper(value)
                const direction = target > cursor ? 1 : -1
                const from = cursor
                cursor = target
                for (let i = from; active && i !== target; i += direction)
                    notify(keys[direction === 1 ? i : i - 1].name, direction)
                if (next === pending.length) break
                value = pending[next]
            }
        } finally {
            running = false
            pending.length = 0
        }
    })
    return () => { if (active) { active = false; off() } }
}
