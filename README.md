# motion-cues

Threshold cues on a `MotionValue` progress axis. **One** subscription
primitive: `observeCue` — a callback API. No React, no per-frame re-renders,
no hooks shipped from the core package.

> **JTBD**: My `MotionValue` is animating; I want to know when it **crosses**
> named thresholds (not when it changes every frame), so I can branch UI,
> trigger effects, or fan out to a bus — without paying per-frame render cost.

## Install

```sh
npm install motion-cues
```

`motion` is a peer dependency — you bring your own.

## Quickstart

```ts
import { useMotionValue } from "motion/react";
import { defineCue, observeCue } from "motion-cues";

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

```tsx
import { useMotionValue } from "motion/react";
import { defineCue } from "motion-cues";
import { useCueState } from "motion-cues/react";

const FLOOD = defineCue("flood", { half: 0.5, full: 1 });

function Progress() {
  const progress = useMotionValue(0);
  const flags = useCueState(progress, FLOOD);

  return (
    <>
      {flags.half && <span>halfway</span>}
      {flags.full && <span>done</span>}
    </>
  );
}
```

Components only re-render when a threshold flips. No work per Motion frame.
Backed by `useSyncExternalStore` — no `useEffect`.

## Bus fan-out

`observeCue` accepts an optional `bus` so multiple listeners can share a single observer.

```ts
import { createCueBus, defineCue, observeCue } from "motion-cues";

const bus = createCueBus();
const FLOOD = defineCue("flood", { half: 0.5, full: 1 });

const stop = observeCue(progress, FLOOD, { bus });

bus.subscribe(() => console.log(bus.get("flood").triggered));
```

## API

- **`defineCue(name, schema, options?)`** — create a named cue.
- **`observeCue(source, cue, options?)`** — subscribe. Returns `stop()`.
- **`createCueBus()`** — shared store for fan-out.
- **`useCueState(source, cue, options?)`** — React hook (`motion-cues/react`).

## Compatibility

| Package  | Range     |
| -------- | --------- |
| `motion` | `^12.0.0` |

React (`^19.0.0`) is an optional peer — only needed for `/react`.

## Versioning

Pre-1.0: minor bumps may break; patches are additive/fixes.

## License

MIT
