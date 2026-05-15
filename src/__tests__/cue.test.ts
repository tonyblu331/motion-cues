import { describe, expect, test, vi } from "vitest";
import {
  DEFAULT_CUE_RANGE,
  clampProgress,
  defineCue,
  getInitialFlags,
  normalizeProgress,
  observeCue,
  resolveCue,
} from "../cue";
import { createCueBus } from "../cueBus";

// --- MotionValue mock factory ---

function createMockMotionValue(initialValue: number, initialVelocity?: number) {
  let value = initialValue;
  const velocity = initialVelocity;
  const listeners = new Set<(v: number) => void>();

  return {
    get: () => value,
    getVelocity: () => velocity,
    set: (v: number) => {
      value = v;
      for (const cb of listeners) cb(v);
    },
    on: (_event: string, cb: (v: number) => void) => {
      listeners.add(cb);
      return () => {
        listeners.delete(cb);
      };
    },
  };
}

// --- Helpers ---

describe("DEFAULT_CUE_RANGE", () => {
  test("is unit interval", () => {
    expect(DEFAULT_CUE_RANGE).toEqual([0, 1]);
  });
});

describe("defineCue", () => {
  test("merges default range", () => {
    const cue = defineCue("demo", { a: 0.25, b: 0.75 });
    expect(cue.name).toBe("demo");
    expect(cue.range).toBe(DEFAULT_CUE_RANGE);
  });

  test("accepts custom range", () => {
    const cue = defineCue("demo", { a: 0.25 }, { range: [0, 100] });
    expect(cue.range).toEqual([0, 100]);
  });

  test("has brand marker", () => {
    const cue = defineCue("x", { k: 0.5 });
    expect(cue).toHaveProperty("name", "x");
    expect(cue).toHaveProperty("schema");
    expect(cue).toHaveProperty("range");
  });
});

describe("resolveCue", () => {
  test("preserves named cue range unless overridden", () => {
    const cue = defineCue("x", { k: 0.5 }, { range: [0, 2] });
    const r = resolveCue(cue);
    expect(r.range).toEqual([0, 2]);
    const r2 = resolveCue(cue, [1, 3]);
    expect(r2.range).toEqual([1, 3]);
  });

  test("accepts raw schema with fallback range", () => {
    const r = resolveCue({ a: 0.1 }, [10, 20]);
    expect(r.name).toBeUndefined();
    expect(r.schema.a).toBe(0.1);
    expect(r.range).toEqual([10, 20]);
  });
});

describe("normalizeProgress", () => {
  test("maps linearly inside range", () => {
    expect(normalizeProgress(5, [0, 10])).toBe(0.5);
    expect(normalizeProgress(75, [50, 100])).toBe(0.5);
  });

  test("handles zero-span range", () => {
    expect(normalizeProgress(10, [10, 10])).toBe(1);
    expect(normalizeProgress(5, [10, 10])).toBe(0);
  });

  test("returns values outside [0,1] for out-of-range inputs", () => {
    expect(normalizeProgress(-5, [0, 10])).toBe(-0.5);
    expect(normalizeProgress(15, [0, 10])).toBe(1.5);
  });
});

describe("clampProgress", () => {
  test("saturates below 0", () => {
    expect(clampProgress(-1)).toBe(0);
    expect(clampProgress(-100)).toBe(0);
  });

  test("passes through [0,1]", () => {
    expect(clampProgress(0)).toBe(0);
    expect(clampProgress(0.5)).toBe(0.5);
    expect(clampProgress(1)).toBe(1);
  });

  test("saturates above 1", () => {
    expect(clampProgress(2)).toBe(1);
    expect(clampProgress(100)).toBe(1);
  });
});

describe("getInitialFlags", () => {
  test("returns correct boolean map for given progress", () => {
    const schema = { low: 0.25, mid: 0.5, high: 0.75 };

    expect(getInitialFlags(schema, 0)).toEqual({ low: false, mid: false, high: false });
    expect(getInitialFlags(schema, 0.3)).toEqual({ low: true, mid: false, high: false });
    expect(getInitialFlags(schema, 0.6)).toEqual({ low: true, mid: true, high: false });
    expect(getInitialFlags(schema, 1)).toEqual({ low: true, mid: true, high: true });
  });

  test("exact threshold is active", () => {
    const schema = { a: 0.5 };
    expect(getInitialFlags(schema, 0.5)).toEqual({ a: true });
  });
});

describe("observeCue", () => {
  test("fires onEnter when crossing ascending", () => {
    const mv = createMockMotionValue(0);
    const onEnter = vi.fn();
    const cue = defineCue("test", { half: 0.5 });

    observeCue(mv as never, cue, { initialSync: false, onEnter });

    expect(onEnter).not.toHaveBeenCalled();
    mv.set(0.6);
    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onEnter).toHaveBeenCalledWith(
      "half",
      expect.objectContaining({
        progress: 0.6,
        direction: "ascending",
      }),
    );
  });

  test("fires onExit when crossing descending", () => {
    const mv = createMockMotionValue(0.6);
    const onEnter = vi.fn();
    const onExit = vi.fn();
    const cue = defineCue("test", { half: 0.5 });

    observeCue(mv as never, cue, { initialSync: false, onEnter, onExit });

    expect(onEnter).not.toHaveBeenCalled();
    mv.set(0.4);
    expect(onExit).toHaveBeenCalledTimes(1);
    expect(onExit).toHaveBeenCalledWith(
      "half",
      expect.objectContaining({
        progress: 0.4,
        direction: "descending",
      }),
    );
  });

  test("initialSync fires enters for already-active thresholds", () => {
    const mv = createMockMotionValue(0.7);
    const onEnter = vi.fn();
    const cue = defineCue("test", { a: 0.3, b: 0.8 });

    observeCue(mv as never, cue, { onEnter });

    expect(onEnter).toHaveBeenCalledTimes(1);
    expect(onEnter).toHaveBeenCalledWith("a", expect.anything());
  });

  test("initialSync: false skips initial fires", () => {
    const mv = createMockMotionValue(0.7);
    const onEnter = vi.fn();
    const cue = defineCue("test", { a: 0.3 });

    observeCue(mv as never, cue, { initialSync: false, onEnter });

    expect(onEnter).not.toHaveBeenCalled();
  });

  test("emitExitsOnStop fires exits on stop()", () => {
    const mv = createMockMotionValue(0.7);
    const onExit = vi.fn();
    const cue = defineCue("test", { a: 0.3 });

    const stop = observeCue(mv as never, cue, {
      initialSync: true,
      emitExitsOnStop: true,
      onExit,
    });

    expect(onExit).not.toHaveBeenCalled();
    stop();
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  test("emitExitsOnStop: false skips exits on stop()", () => {
    const mv = createMockMotionValue(0.7);
    const onExit = vi.fn();
    const cue = defineCue("test", { a: 0.3 });

    const stop = observeCue(mv as never, cue, {
      initialSync: true,
      emitExitsOnStop: false,
      onExit,
    });

    stop();
    expect(onExit).not.toHaveBeenCalled();
  });

  test("stop() is idempotent", () => {
    const mv = createMockMotionValue(0.7);
    const onExit = vi.fn();
    const cue = defineCue("test", { a: 0.3 });

    const stop = observeCue(mv as never, cue, {
      initialSync: true,
      emitExitsOnStop: true,
      onExit,
    });

    stop();
    stop();
    stop();
    expect(onExit).toHaveBeenCalledTimes(1);
  });

  test("bus integration — enter/exit propagates to CueSink", () => {
    const bus = createCueBus();
    const mv = createMockMotionValue(0);
    const cue = defineCue("test", { half: 0.5 });

    observeCue(mv as never, cue, { initialSync: false, bus });

    expect(bus.has("test", "half")).toBe(false);
    mv.set(0.6);
    expect(bus.has("test", "half")).toBe(true);
    mv.set(0.4);
    expect(bus.has("test", "half")).toBe(false);
  });

  test("no per-frame work when value unchanged", () => {
    const mv = createMockMotionValue(0.3);
    const onEnter = vi.fn();
    const cue = defineCue("test", { a: 0.5 });

    observeCue(mv as never, cue, { initialSync: false, onEnter });

    mv.set(0.3);
    mv.set(0.3);
    expect(onEnter).not.toHaveBeenCalled();
  });

  test("fires multiple thresholds in order ascending", () => {
    const mv = createMockMotionValue(0);
    const onEnter = vi.fn();
    const cue = defineCue("test", { first: 0.3, second: 0.6, third: 0.9 });

    observeCue(mv as never, cue, { initialSync: false, onEnter });

    mv.set(1);
    expect(onEnter).toHaveBeenCalledTimes(3);
    expect(onEnter.mock.calls[0][0]).toBe("first");
    expect(onEnter.mock.calls[1][0]).toBe("second");
    expect(onEnter.mock.calls[2][0]).toBe("third");
  });

  test("fires multiple thresholds in order descending", () => {
    const mv = createMockMotionValue(1);
    const onExit = vi.fn();
    const cue = defineCue("test", { first: 0.3, second: 0.6, third: 0.9 });

    observeCue(mv as never, cue, { initialSync: false, onExit });

    mv.set(0);
    expect(onExit).toHaveBeenCalledTimes(3);
    expect(onExit.mock.calls[0][0]).toBe("third");
    expect(onExit.mock.calls[1][0]).toBe("second");
    expect(onExit.mock.calls[2][0]).toBe("first");
  });
});

describe("createCueBus", () => {
  test("tracks keys per cue name", () => {
    const bus = createCueBus();
    expect(bus.has("c", "a")).toBe(false);
    bus.enter("c", "a");
    expect(bus.has("c", "a")).toBe(true);
    bus.exit("c", "a");
    expect(bus.has("c", "a")).toBe(false);
  });

  test("duplicate enter is idempotent", () => {
    const bus = createCueBus();
    bus.enter("c", "a");
    bus.enter("c", "a");
    bus.enter("c", "a");
    expect(bus.has("c", "a")).toBe(true);
  });

  test("duplicate exit is idempotent", () => {
    const bus = createCueBus();
    bus.enter("c", "a");
    bus.exit("c", "a");
    bus.exit("c", "a");
    bus.exit("c", "a");
    expect(bus.has("c", "a")).toBe(false);
  });

  test("reset clears all triggered keys", () => {
    const bus = createCueBus();
    bus.enter("c", "a");
    bus.enter("c", "b");
    expect(bus.has("c", "a")).toBe(true);
    expect(bus.has("c", "b")).toBe(true);
    bus.reset("c");
    expect(bus.has("c", "a")).toBe(false);
    expect(bus.has("c", "b")).toBe(false);
  });

  test("get returns a defensive copy", () => {
    const bus = createCueBus();
    bus.enter("c", "a");
    const snap = bus.get("c");
    (snap.triggered as Set<string>).add("b");
    expect(bus.has("c", "b")).toBe(false);
  });

  test("subscribe fires on enter/exit/reset", () => {
    const bus = createCueBus();
    const fn = vi.fn();
    bus.subscribe(fn);

    bus.enter("c", "a");
    expect(fn).toHaveBeenCalledTimes(1);

    bus.exit("c", "a");
    expect(fn).toHaveBeenCalledTimes(2);

    bus.enter("c", "b");
    bus.reset("c");
    expect(fn).toHaveBeenCalledTimes(4);
  });

  test("subscribe unsubscribe stops notifications", () => {
    const bus = createCueBus();
    const fn = vi.fn();
    const unsub = bus.subscribe(fn);

    bus.enter("c", "a");
    expect(fn).toHaveBeenCalledTimes(1);

    unsub();
    bus.enter("c", "b");
    expect(fn).toHaveBeenCalledTimes(1);
  });

  test("multiple cue names are isolated", () => {
    const bus = createCueBus();
    bus.enter("c1", "a");
    expect(bus.has("c1", "a")).toBe(true);
    expect(bus.has("c2", "a")).toBe(false);
  });
});
