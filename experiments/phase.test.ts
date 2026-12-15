import { test } from "node:test"
import assert from "node:assert/strict"
import { onCross, phase } from "./phase.ts"

function source(initial: number) {
    const observers = new Set<(n: number) => void>()
    return {
        get: () => initial,
        on(_: "change", fn: (n: number) => void) {
            observers.add(fn)
            return () => { observers.delete(fn) }
        },
        set(n: number) { initial = n; observers.forEach(fn => fn(n)) },
    }
}
test("signed, nested and reversed windows", () => {
    const a = phase(-2, 6).window(0.75, 0.25)
    assert.deepEqual([a.at(0), a.at(1)], [4, 0])
    assert.deepEqual([8, 2, -1].map(a.progress), [0, 0.5, 1])
    assert.throws(() => phase(0, 0))
})
test("no initial events, ties reverse and exact thresholds belong to upper interval", () => {
    const value = source(-1), events: string[] = []
    const off = onCross(value, { a: 0, b: 0, c: 1 }, (k,d) => events.push(k+d))
    for (const n of [0, 0, NaN, 2, 1, -1]) value.set(n)
    off(); off(); value.set(2)
    assert.deepEqual(events, ["a1","b1","c1","c-1","b-1","a-1"])
})
test("finish a jump before handling nested writes", () => {
    const value = source(0), events: string[] = []
    onCross(value, {a: 1, b: 2}, (k,d) => {
        events.push(k+d)
        if (k === "a" && d === 1) value.set(0)
    })
    value.set(3)
    assert.deepEqual(events, ["a1","b1","b-1","a-1"])
})
test("cancel during dispatch", () => {
    const value = source(0), events: string[] = []
    const off = onCross(value, {a: 1, b: 2}, k => {events.push(k); off()})
    value.set(2); value.set(0)
    assert.deepEqual(events, ["a"])
})
