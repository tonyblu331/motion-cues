/**
 * Threshold cues on a `MotionValue` progress axis. Callback-only public API:
 * `observeCue` is the single subscription primitive. React bindings live at
 * the call site (see `useMountEffect + useState + observeCue` pattern in
 * the docs).
 */

export {
  DEFAULT_CUE_RANGE,
  defineCue,
  resolveCue,
  normalizeProgress,
  clampProgress,
  getInitialFlags,
  observeCue,
} from "./cue";

export type {
  CueSchema,
  CueRange,
  CueDefinition,
  DefineCueOptions,
  ResolvedCue,
  CueDirection,
  CueEventContext,
  ObserveCueOptions,
} from "./cue";

export { createCueBus } from "./cueBus";
export type { CueSink, CueBus, CueBusSnapshot } from "./cueBus";
