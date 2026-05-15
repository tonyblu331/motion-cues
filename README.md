# @antonio-bonet/cues

Threshold cues on a `MotionValue` progress axis. **One** subscription
primitive: `observeCue` — a callback API. No React, no per-frame re-renders,
no hooks shipped from this package.

> **JTBD**: My `MotionValue` is animating; I want to know when it **crosses**
> named thresholds (not when it changes every frame), so I can branch UI,
> trigger effects, or fan out to a bus — without paying per-frame render cost.

## Install

```sh
pnpm add @antonio-bonet/cues motion
```

`motion` is a peer dependency — you bring your own.

## Quickstart

```ts
import { useMotionValue } from "motion/react";
import { defineCue, observeCue } from "@antonio-bonet/cues";

const FLOOD = defineCue("flood", { half: 0.5, full: 1 });

const progress = useMotionValue(0);

const stop = observeCue(progress, FLOOD, {
  onEnter: (key) => console.log(`entered ${key}`),
  onExit: (key) => console.log(`exited ${key}`),
});

// later — observer is a `stop()` cleanup.
stop();
```

`observeCue` registers a single `.on("change", ...)` listener on the source,
keeps thresholds sorted, and fires `onEnter` / `onExit` only on crossings — not
on every frame.

## Using cue state in React

`@antonio-bonet/cues` deliberately ships **no React hooks**. There is no
`useCueState` or `useCueEvent`. One subscription primitive, one mental model.

If you need flags in JSX, bind at the call site using your project's mount
helper plus React's primitives:

```tsx
import { useState } from "react";
import { useMotionValue } from "motion/react";
import { defineCue, getInitialFlags, normalizeProgress, observeCue } from "@antonio-bonet/cues";
import { useMountEffect } from "./hooks/useMountEffect"; // your own — see below

const FLOOD = defineCue("flood", { half: 0.5, full: 1 });

function Progress() {
  const progress = useMotionValue(0);

  const [flags, setFlags] = useState(() =>
    getInitialFlags(FLOOD.schema, normalizeProgress(progress.get(), FLOOD.range)),
  );

  useMountEffect(() =>
    observeCue(progress, FLOOD, {
      initialSync: false,
      onEnter: (key) => setFlags((f) => ({ ...f, [key]: true })),
      onExit: (key) => setFlags((f) => ({ ...f, [key]: false })),
    }),
  );

  return (
    <>
      {flags.half && <span>halfway</span>}
      {flags.full && <span>done</span>}
    </>
  );
}
```

```ts
// hooks/useMountEffect.ts
import { useEffect } from "react";

export function useMountEffect(effect: () => void | (() => void)): void {
  /* eslint-disable react-hooks/exhaustive-deps */
  useEffect(effect, []);
  /* eslint-enable react-hooks/exhaustive-deps */
}
```

Components only re-render when a threshold flips. No work per Motion frame.

### Why no hook?

- Keeps the package callback-only: one API, one contract.
- Hosts that already ban direct `useEffect` (e.g. via lint rules) keep that ban
  end-to-end — the package doesn't smuggle one in.
- The "right" React binding depends on the host (lazy init vs `initialSync`,
  `useEffect` vs `useInsertionEffect` vs `useSyncExternalStore`). Owning it at
  the call site is ~10 lines and avoids API churn here.

## Bus fan-out

`observeCue` accepts an optional `CueSink` (typically a `CueBus`) so multiple
listeners can share a single observer.

```ts
import { createCueBus, defineCue, observeCue } from "@antonio-bonet/cues";

const bus = createCueBus();
const FLOOD = defineCue("flood", { half: 0.5, full: 1 });

const stop = observeCue(progress, FLOOD, { bus });

bus.subscribe(() => console.log(bus.get("flood").triggered));
```

## BYO reactive source

`observeCue` is typed against `MotionValue<number>`, but the public surface it
consumes is structural:

```ts
interface ReactiveScalarLike {
  get(): number;
  on(event: "change", cb: (v: number) => void): () => void;
  getVelocity?(): number | undefined;
}
```

Any object satisfying this shape works. Documented escape hatch — Motion's
`MotionValue` is the supported source.

## API

- `defineCue(name, schema, options?)` — named threshold schema.
- `resolveCue(input, fallbackRange?)` — normalize raw schema or named cue.
- `observeCue(source, cue, options?)` — **the** subscription. Returns `stop()`.
- `createCueBus()` — shared store for fan-out.
- `getInitialFlags(schema, progress)` / `normalizeProgress(value, range)` / `clampProgress(p)` — helpers for binding state at the call site.

## Compatibility

| Package  | Range     |
| -------- | --------- |
| `motion` | `^12.0.0` |

React is not a peer — the package contains no React code.

## Versioning

Pre-1.0: minor bumps may break; patches are additive/fixes. APIs marked
`@experimental` in JSDoc are excluded from semver. See [CHANGELOG.md](./CHANGELOG.md).

## License

MIT
