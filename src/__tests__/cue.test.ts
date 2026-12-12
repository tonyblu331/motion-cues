import { describe, expect, test, vi } from "vitest";
import { defineCue, observeCue, DEFAULT_CUE_RANGE } from "../cue";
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

// --- Public API tests ---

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

  test("has opaque brand", () => {
    const cue = defineCue("x", { k: 0.5 });
    expect(cue).toHaveProperty("name", "x");
    expect(cue).toHaveProperty("schema");
    expect(cue).toHaveProperty("range");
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

  test("throws in dev on non-finite threshold", () => {
    const mv = createMockMotionValue(0);
    const cue = defineCue("bad", { ok: 0.5, bad: NaN });

    expect(() => observeCue(mv as never, cue)).toThrow("bad");
  });

  test("throws in dev on bus + unnamed cue", () => {
    const mv = createMockMotionValue(0);
    const bus = createCueBus();

    // Raw object without the brand — simulate a non-defineCue input
    const rawCue = {
      name: "",
      schema: { a: 0.5 },
      range: [0, 1] as const,
      // no brand
    } as never;

    expect(() => observeCue(mv as never, rawCue, { bus })).toThrow("unnamed");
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

test("a listener added during dispatch starts with the next change", () => {
  const bus = createCueBus();
  const late = vi.fn();
  bus.subscribe(() => bus.subscribe(late));
  bus.enter("intro", "title");
  expect(late).not.toHaveBeenCalled();
  bus.exit("intro", "title");
  expect(late).toHaveBeenCalledTimes(1);
});

test("crosses tied thresholds in reverse order on return and stops mid-jump", () => {
  const mv = createMockMotionValue(0);
  const log: string[] = [];
  const stop = observeCue(mv as never, defineCue("jump", { a: .2, b: .2, c: .8 }), {
    onEnter(key) { log.push(key); if (log.length === 5) stop(); },
    onExit(key) { log.push("-" + key); },
  });
  mv.set(.2);
  mv.set(0);
  mv.set(1);
  expect(log).toEqual(["a", "b", "-b", "-a", "a"]);
});

test("the cached interval handles reversed ranges and exact boundary changes", () => {
  const mv = createMockMotionValue(100);
  const events: string[] = [];
  const stop = observeCue(mv as never, defineCue("reverse", { a: 0.25, b: 0.75 }), {
    range: [100, 0],
    onEnter: key => events.push(key),
    onExit: key => events.push("-" + key),
  });
  for (const value of [76, 75, 75, 74, 25, 24, 25, 26, 100]) mv.set(value);
  stop();
  expect(events).toEqual(["a", "b", "-b", "-a"]);
});
