# Changelog

All notable changes to `@antonio-bonet/cues` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Pre-1.0 versioning policy

While the package is in the `0.x` range:

- **Minor** bumps (`0.1.0` → `0.2.0`) may include breaking changes.
- **Patch** bumps (`0.1.0` → `0.1.1`) are additive or fixes only.
- APIs annotated `@experimental` in JSDoc are excluded from semver guarantees.

## [0.1.0] - Unreleased

### Added

- Initial extraction from `@antonio-bonet/ui`.
- Callback-only subscription primitive: `observeCue` with `onEnter` / `onExit`,
  optional `CueSink` bus, `initialSync` and `emitExitsOnStop` controls.
- Cue authoring: `defineCue`, `resolveCue`, `DEFAULT_CUE_RANGE`.
- Helpers for binding state at the call site: `getInitialFlags`,
  `normalizeProgress`, `clampProgress`.
- `createCueBus` for fan-out of named cue entries/exits.

### Design

- **No React in this package.** No `useCueState`, no `useCueEvent`, no
  wrapper hook. Hosts bind to React at the call site with `useState` +
  their own mount-effect helper, keeping a single subscription mental model
  and respecting host-level `no-direct-useEffect` rules.
