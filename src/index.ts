/**
 * Threshold cues on a `MotionValue` progress axis.
 *
 * ## API
 *
 * - `defineCue(name, schema, options?)` — create a named cue.
 * - `observeCue(source, cue, options?)` — subscribe. Returns `stop()`.
 * - `createCueBus()` — fan-out for multiple listeners.
 *
 * React bindings: `import { useCueState } from "motion-cues/react"`.
 */

export { defineCue, observeCue } from "./cue";
export type { Cue, ObserveCueOptions } from "./cue";

export { createCueBus } from "./cueBus";
export type { CueBus } from "./cueBus";
