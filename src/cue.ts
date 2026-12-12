import type { MotionValue } from "motion";

import type { CueSink } from "./cueBus";

/**
 * Threshold-based cues on a normalized progress axis
 * (typically driven by a Framer Motion `MotionValue`).
 *
 * Callback-only public API — React bindings (if any) belong at the call site.
 */

// --- Opaque cue type ---

const CUE_BRAND = Symbol.for("motion-cues/cue");

type CueRange = readonly [number, number];

export interface Cue<S extends Record<string, number> = Record<string, number>> {
  readonly [CUE_BRAND]: true;
  readonly name: string;
  readonly schema: Readonly<S>;
  readonly range: CueRange;
}

export interface DefineCueOptions {
  /** Override the default `[0, 1]` range. */
  readonly range?: CueRange;
}

export interface CueEventContext {
  readonly value: number;
  readonly progress: number;
  readonly wasActive: boolean;
  readonly direction: "ascending" | "descending" | "none";
  readonly velocity?: number;
}

export interface ObserveCueOptions<K extends string> {
  /** Override the cue's range. */
  readonly range?: CueRange;
  /**
   * Emit `onEnter` immediately for thresholds already active at observer start.
   * Defaults to `true`.
   */
  readonly initialSync?: boolean;
  /**
   * Emit `onExit` for all announced cues when `stop()` is called.
   * Defaults to `false`.
   */
  readonly emitExitsOnStop?: boolean;
  /** Optional fan-out bus. */
  readonly bus?: CueSink;
  /** Called when a threshold becomes active. */
  readonly onEnter?: (key: K, ctx: CueEventContext) => void;
  /** Called when a threshold becomes inactive. */
  readonly onExit?: (key: K, ctx: CueEventContext) => void;
}

/** Default `[0, 1]` range. */
export const DEFAULT_CUE_RANGE: CueRange = [0, 1] as const;

// --- Internal helpers (not exported) ---

function normalizeProgress(value: number, range: CueRange): number {
  const [start, end] = range;
  const span = end - start;
  if (span === 0) return value >= start ? 1 : 0;
  return (value - start) / span;
}

function validateSchema<K extends string>(schema: Readonly<Record<K, number>>): string[] {
  const errors: string[] = [];
  for (const key in schema) {
    const t = schema[key];
    if (typeof t !== "number" || !Number.isFinite(t)) {
      errors.push(`Cue "${key}" must be a finite number`);
    }
  }
  return errors;
}

const IS_DEV =
  (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !==
  "production";

// --- Public API ---

/**
 * Create a named cue with threshold values.
 *
 * @param name — identifier for bus publication
 * @param schema — map of threshold names to numeric values
 * @param options — optional range override
 */
export function defineCue<S extends Record<string, number>>(
  name: string,
  schema: S,
  options?: DefineCueOptions,
): Cue<S> {
  return {
    [CUE_BRAND]: true,
    name,
    schema,
    range: options?.range ?? DEFAULT_CUE_RANGE,
  };
}

/**
 * Subscribe to threshold crossings on a `MotionValue`.
 *
 * Fires `onEnter` when progress crosses a threshold upward,
 * `onExit` when it crosses downward.
 *
 * Returns a `stop()` function to unsubscribe.
 */
export function observeCue<K extends string>(
  source: MotionValue<number>,
  cue: Cue<Readonly<Record<K, number>>>,
  options: ObserveCueOptions<K> = {},
): () => void {
  const {
    range: fallbackRange,
    initialSync = true,
    emitExitsOnStop = false,
    bus,
    onEnter,
    onExit,
  } = options;

  const range = fallbackRange ?? cue.range;
  const { name, schema } = cue;

  if (IS_DEV) {
    const errors = validateSchema(schema);
    if (errors.length > 0) {
      throw new Error(`[motion-cues] Invalid cue schema:\n- ${errors.join("\n- ")}`);
    }
    if (bus && !name) {
      throw new Error(
        "[motion-cues] observeCue received `bus` with an unnamed cue. " +
          "Use defineCue(name, schema, ...) for bus publication.",
      );
    }
  }

  let stopped = false;
  const previousProgress = normalizeProgress(source.get(), range);

  const sortedAsc = (Object.entries(schema) as [K, number][]).sort((a, b) => a[1] - b[1]);
  // The cursor separates active thresholds from inactive ones.
  let cursor = 0;
  while (cursor < sortedAsc.length && sortedAsc[cursor]![1] <= previousProgress) cursor++;
  const announcedKeys = emitExitsOnStop ? new Set<K>() : null;

  if (initialSync) {
    const value = source.get();
    const velocity = source.getVelocity?.();

    for (const key of Object.keys(schema) as K[]) {
      if (!(schema[key] <= previousProgress)) continue;
      announcedKeys?.add(key);
      onEnter?.(key, {
        value,
        progress: previousProgress,
        wasActive: false,
        direction: "none",
        velocity,
      });
      if (bus && name) bus.enter(name, key);
    }
  }

  // Most updates stay in the same interval. Avoid touching the sorted array until a crossing.
  let lower = sortedAsc[cursor - 1]?.[1] ?? -Infinity;
  let upper = sortedAsc[cursor]?.[1] ?? Infinity;
  const unitRange = range[0] === 0 && range[1] === 1;
  const unsubscribe = source.on("change", (value) => {
    const nextProgress = unitRange ? value : normalizeProgress(value, range);
    if (nextProgress >= lower && nextProgress < upper) return;

    const start = cursor;
    while (cursor < sortedAsc.length && sortedAsc[cursor]![1] <= nextProgress) cursor++;
    while (cursor && !(sortedAsc[cursor - 1]![1] <= nextProgress)) cursor--;
    lower = sortedAsc[cursor - 1]?.[1] ?? -Infinity;
    upper = sortedAsc[cursor]?.[1] ?? Infinity;
    const end = cursor;
    if (start === end) return;

    const next = end > start;
    const direction = next ? ("ascending" as const) : ("descending" as const);
    const velocity = source.getVelocity?.();
    for (let i = start; i !== end && !stopped; i += next ? 1 : -1) {
      const key = sortedAsc[next ? i : i - 1]![0];
      const ctx = { value, progress: nextProgress, wasActive: !next, direction, velocity };

      if (next) {
        announcedKeys?.add(key);
        onEnter?.(key, ctx);
        if (!stopped && bus && name) bus.enter(name, key);
      } else {
        announcedKeys?.delete(key);
        onExit?.(key, ctx);
        if (bus && name) bus.exit(name, key);
      }
    }
  });

  return () => {
    if (stopped) return;
    stopped = true;
    unsubscribe();

    if (!emitExitsOnStop || !announcedKeys) return;

    const value = source.get();
    const progress = normalizeProgress(value, range);
    const velocity = source.getVelocity?.();

    for (const key of announcedKeys) {
      onExit?.(key, { value, progress, wasActive: true, direction: "none", velocity });
      if (bus && name) bus.exit(name, key);
    }
    announcedKeys.clear();
  };
}
