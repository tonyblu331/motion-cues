import type { MotionValue } from "motion";

import type { CueSink } from "./cueBus";

/**
 * Threshold-based cues on a normalized progress axis (typically driven by a Framer Motion `MotionValue`).
 * Callback-only public API — React bindings (if any) belong at the call site.
 */
export type CueSchema = Readonly<Record<string, number>>;
export type CueRange = readonly [number, number];

const CUE_DEFINITION_BRAND = Symbol.for("motion-cues/definition");

export interface CueDefinition<S extends CueSchema = CueSchema> {
  readonly name: string;
  readonly schema: S;
  readonly range: CueRange;
  readonly [CUE_DEFINITION_BRAND]: true;
}

export interface DefineCueOptions {
  readonly range?: CueRange;
}

export interface ResolvedCue<K extends string = string> {
  readonly name?: string;
  readonly schema: Readonly<Record<K, number>>;
  readonly range: CueRange;
}

export type CueDirection = "ascending" | "descending" | "none";

export interface CueEventContext {
  readonly value: number;
  readonly progress: number;
  readonly wasActive: boolean;
  readonly direction: CueDirection;
  readonly velocity?: number;
}

export interface ObserveCueOptions<K extends string> {
  readonly range?: CueRange;
  /**
   * Emit enter callbacks immediately for thresholds already active at observer start.
   * Defaults to true.
   *
   * When false:
   * - no initial enter callbacks are emitted
   * - future transitions are still tracked from current truth
   * - stop cleanup only exits cues that were actually announced during this observer lifetime
   */
  readonly initialSync?: boolean;
  /**
   * Emit exit callbacks for announced active cues when observation stops.
   * Defaults to false.
   */
  readonly emitExitsOnStop?: boolean;
  readonly bus?: CueSink;
  readonly onEnter?: (key: K, ctx: CueEventContext) => void;
  readonly onExit?: (key: K, ctx: CueEventContext) => void;
}

/** Default `[0, 1]` range for `defineCue` / `resolveCue` when none is supplied. */
export const DEFAULT_CUE_RANGE: CueRange = [0, 1] as const;

export function defineCue<const S extends CueSchema>(
  name: string,
  schema: S,
  options?: DefineCueOptions,
): CueDefinition<S> {
  return {
    name,
    schema,
    range: options?.range ?? DEFAULT_CUE_RANGE,
    [CUE_DEFINITION_BRAND]: true,
  };
}

export function resolveCue<K extends string>(
  cue: Readonly<Record<K, number>> | CueDefinition<Readonly<Record<K, number>>>,
  fallbackRange?: CueRange,
): ResolvedCue<K> {
  if (isCueDefinition(cue)) {
    return {
      name: cue.name,
      schema: cue.schema,
      range: fallbackRange ?? cue.range,
    };
  }

  return {
    schema: cue,
    range: fallbackRange ?? DEFAULT_CUE_RANGE,
  };
}

/**
 * Normalize a raw value from an arbitrary range `[start, end]` into `[0, 1]`.
 *
 * When `start === end`, returns `1` if `value >= start`, otherwise `0`.
 */
export function normalizeProgress(value: number, range: CueRange): number {
  const [start, end] = range;
  const span = end - start;

  if (span === 0) {
    return value >= start ? 1 : 0;
  }

  return (value - start) / span;
}

/**
 * Clamp a progress value to the closed interval `[0, 1]`.
 *
 * Handy after `normalizeProgress` when the source may overshoot its range.
 */
export function clampProgress(progress: number): number {
  if (progress <= 0) return 0;
  if (progress >= 1) return 1;
  return progress;
}

function isCueActive(threshold: number, progress: number): boolean {
  return progress >= threshold;
}

/**
 * Compute the initial active/inactive flags for every threshold in a cue schema
 * at a given normalized progress value.
 *
 * Use this to seed React state before subscribing via `observeCue`.
 */
export function getInitialFlags<K extends string>(
  schema: Readonly<Record<K, number>>,
  progress: number,
): Readonly<Record<K, boolean>> {
  const flags = {} as Record<K, boolean>;

  for (const key in schema) {
    flags[key] = isCueActive(schema[key], progress);
  }

  return flags;
}

function validateCueSchema<K extends string>(
  schema: Readonly<Record<K, number>>,
): readonly string[] {
  const errors: string[] = [];

  for (const key in schema) {
    const threshold = schema[key];
    if (typeof threshold !== "number" || !Number.isFinite(threshold)) {
      errors.push(`Cue "${key}" must be a finite number`);
    }
  }

  return errors;
}

const IS_DEV =
  (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !==
  "production";

export function observeCue<K extends string>(
  source: MotionValue<number>,
  cueInput: Readonly<Record<K, number>> | CueDefinition<Readonly<Record<K, number>>>,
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

  const { name, schema, range } = resolveCue(cueInput, fallbackRange);

  if (IS_DEV) {
    const errors = validateCueSchema(schema);
    if (errors.length > 0) {
      throw new Error(`[motion-cues] Invalid cue schema:\n- ${errors.join("\n- ")}`);
    }

    if (bus && !name) {
      throw new Error(
        "[motion-cues] observeCue received `bus` with an unnamed raw schema. " +
          "Use defineCue(name, schema, ...) for bus publication.",
      );
    }
  }

  let stopped = false;
  let previousProgress = normalizeProgress(source.get(), range);

  const sortedAsc = (Object.entries(schema) as [K, number][]).sort((a, b) => a[1] - b[1]);
  const sortedDesc = [...sortedAsc].reverse();

  const activeFlags = getInitialFlags(schema, previousProgress) as Record<K, boolean>;

  const announcedKeys = emitExitsOnStop ? new Set<K>() : null;

  if (initialSync) {
    const value = source.get();
    const velocity = source.getVelocity?.();

    for (const key in activeFlags) {
      if (!activeFlags[key]) continue;

      announcedKeys?.add(key);

      const ctx: CueEventContext = {
        value,
        progress: previousProgress,
        wasActive: false,
        direction: "none",
        velocity,
      };

      onEnter?.(key, ctx);
      if (bus && name) bus.enter(name, key);
    }
  }

  const unsubscribe = source.on("change", (value) => {
    const nextProgress = normalizeProgress(value, range);
    if (nextProgress === previousProgress) return;

    const direction: CueDirection = nextProgress > previousProgress ? "ascending" : "descending";
    const entries = direction === "ascending" ? sortedAsc : sortedDesc;
    const velocity = source.getVelocity?.();

    for (const [key, threshold] of entries) {
      const prev = isCueActive(threshold, previousProgress);
      const next = isCueActive(threshold, nextProgress);
      if (prev === next) continue;

      activeFlags[key] = next;

      const ctx: CueEventContext = {
        value,
        progress: nextProgress,
        wasActive: prev,
        direction,
        velocity,
      };

      if (next) {
        announcedKeys?.add(key);
        onEnter?.(key, ctx);
        if (bus && name) bus.enter(name, key);
      } else {
        announcedKeys?.delete(key);
        onExit?.(key, ctx);
        if (bus && name) bus.exit(name, key);
      }
    }

    previousProgress = nextProgress;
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
      const ctx: CueEventContext = {
        value,
        progress,
        wasActive: true,
        direction: "none",
        velocity,
      };

      onExit?.(key, ctx);
      if (bus && name) bus.exit(name, key);
    }

    announcedKeys.clear();
  };
}

function isCueDefinition<K extends string>(
  value: unknown,
): value is CueDefinition<Readonly<Record<K, number>>> {
  return typeof value === "object" && value !== null && CUE_DEFINITION_BRAND in value;
}
