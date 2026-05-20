import { MotionValue } from "motion";

//#region src/cueBus.d.ts
/** Internal interface — consumers pass a bus, they don't construct it. */
interface CueSink {
  enter(name: string, key: string): void;
  exit(name: string, key: string): void;
}
/** Read-only snapshot of a cue's triggered keys. */
interface CueBusSnapshot {
  readonly triggered: ReadonlySet<string>;
}
/**
 * Shared store for fan-out of cue enter/exit events.
 * Created via `createCueBus()`.
 */
interface CueBus extends CueSink {
  reset(name: string): void;
  has(name: string, key: string): boolean;
  get(name: string): CueBusSnapshot;
  subscribe(listener: () => void): () => void;
}
/**
 * Create a bus so multiple listeners can share a single observer.
 *
 * Pass `bus` to `observeCue`; subscribe to the bus for fan-out.
 */
declare function createCueBus(): CueBus;
//#endregion
//#region src/cue.d.ts
/**
 * Threshold-based cues on a normalized progress axis
 * (typically driven by a Framer Motion `MotionValue`).
 *
 * Callback-only public API — React bindings (if any) belong at the call site.
 */
declare const CUE_BRAND: unique symbol;
type CueRange = readonly [number, number];
interface Cue<S extends Record<string, number> = Record<string, number>> {
  readonly [CUE_BRAND]: true;
  readonly name: string;
  readonly schema: Readonly<S>;
  readonly range: CueRange;
}
interface DefineCueOptions {
  /** Override the default `[0, 1]` range. */
  readonly range?: CueRange;
}
interface CueEventContext {
  readonly value: number;
  readonly progress: number;
  readonly wasActive: boolean;
  readonly direction: "ascending" | "descending" | "none";
  readonly velocity?: number;
}
interface ObserveCueOptions<K extends string> {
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
/**
 * Create a named cue with threshold values.
 *
 * @param name — identifier for bus publication
 * @param schema — map of threshold names to numeric values
 * @param options — optional range override
 */
declare function defineCue<S extends Record<string, number>>(name: string, schema: S, options?: DefineCueOptions): Cue<S>;
/**
 * Subscribe to threshold crossings on a `MotionValue`.
 *
 * Fires `onEnter` when progress crosses a threshold upward,
 * `onExit` when it crosses downward.
 *
 * Returns a `stop()` function to unsubscribe.
 */
declare function observeCue<K extends string>(source: MotionValue<number>, cue: Cue<Readonly<Record<K, number>>>, options?: ObserveCueOptions<K>): () => void;
//#endregion
export { CueBus as a, observeCue as i, ObserveCueOptions as n, createCueBus as o, defineCue as r, Cue as t };