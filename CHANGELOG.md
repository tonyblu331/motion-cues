# Changelog

All notable changes to `@antonio-bonet/cues` will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## Pre-1.0 versioning policy

While the package is in the `0.x` range:

- **Minor** bumps (`0.1.0` → `0.2.0`) may include breaking changes.
- **Patch** bumps (`0.1.0` → `0.1.1`) are additive or fixes only.
- APIs annotated `@experimental` in JSDoc are excluded from semver guarantees.

## [0.1.1] - 2026-05-24

### Fixed

- Rules-of-hooks violation on `useTransform` inside `Array.map` in demo CardStack — extracted to individual hook calls at component top level.
- Missing `className` (used `class` attribute) and non-semantic `div[role=button]` in the install-code snippet — replaced with semantic `<button>`.
- Array index keys (`key={i}`) in CardStack and Orchestra demos — replaced with stable identifiers (color, generated id).
- Exhaustive-deps warning in `useMountEffect` — stabilized callback via `useRef` pattern.
- Lazy-loading opportunity: replaced barrel `motion` imports with `LazyMotion` + `m` + `domAnimation`, saving ~30 kB per demo.

### Added

- `aria-label` on all range sliders across 6 demo components (WCAG 4.1.2).
- `prefers-reduced-motion` media query in global CSS (WCAG 2.3.3).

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
