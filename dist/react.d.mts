import { t as Cue } from "./index-d84-8GbL.mjs";
import { MotionValue } from "motion/react";

//#region src/react.d.ts
interface UseCueStateOptions {
  readonly range?: readonly [number, number];
}
/**
 * Subscribe a React component to threshold-cue flags derived from a `MotionValue`.
 *
 * Backed by `useSyncExternalStore` — no `useEffect`, concurrent-safe,
 * re-renders only on threshold flips.
 */
declare function useCueState<K extends string>(source: MotionValue<number>, cue: Cue<Readonly<Record<K, number>>>, options?: UseCueStateOptions): Readonly<Record<K, boolean>>;
//#endregion
export { UseCueStateOptions, useCueState };