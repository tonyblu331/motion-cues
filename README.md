# motion-cues

[![npm version](https://img.shields.io/npm/v/motion-cues?labelColor=0d0d0d&color=00ff88)](https://www.npmjs.com/package/motion-cues)
[![npm weekly downloads](https://img.shields.io/npm/dw/motion-cues?labelColor=0d0d0d&color=00ff88)](https://www.npmjs.com/package/motion-cues)
[![bundle size](https://img.shields.io/bundlephobia/minzip/motion-cues?labelColor=0d0d0d&color=00ff88)](https://bundlephobia.com/package/motion-cues)
[![license](https://img.shields.io/npm/l/motion-cues?labelColor=0d0d0d&color=00ff88)](LICENSE)
[![CI](https://img.shields.io/github/actions/workflow/status/tonyblu331/motion-cues/ci.yml?branch=master&labelColor=0d0d0d&color=00ff88)](https://github.com/tonyblu331/motion-cues/actions/workflows/ci.yml)
[![playground](https://img.shields.io/website?url=https%3A%2F%2Ftonyblu331.github.io%2Fmotion-cues%2F&label=playground&labelColor=0d0d0d&color=00ff88)](https://tonyblu331.github.io/motion-cues/)

Threshold-based event detection for Motion `MotionValue` animations.

Subscribe once. Get `onEnter` / `onExit` callbacks when a value crosses named thresholds. Zero per-frame overhead after setup.

```sh
npm install motion-cues
```

`motion` is a peer dependency. React (`^19.0.0`) is optional — only needed for `/react`.

## The Problem

You animate something with Motion. At specific points in that animation, you need to trigger side effects — show an element at 50%, fire an announcement when done, stagger children by progress.

```ts
progress.on("change", (v) => {
  if (v > 0.5 && !wasHalf) { /* entered half */ }
  if (v < 0.5 && wasHalf)   { /* exited half */ }
  wasHalf = v > 0.5;
});
```

This works for one threshold. With three or four thresholds, per-element stagger, and bidirectional travel, you're managing sorted lists, direction flags, deduplication, and cleanup — every time.

## What `motion-cues` Does

| Instead of… | `motion-cues` does… |
|---|---|
| Tracking `wasHalf`-style flags per threshold | Declare thresholds by name, once |
| Filtering noise from 36+ per-frame callbacks | Fire **only** on crossings (4–8 calls) |
| Writing direction-detection logic | Built-in ascending/descending awareness |
| One `.on("change", ...)` per concern | One subscription, any number of cues |

### How It Stacks Up

| Approach | Fires on… | Threshold tracking | Direction | Bundle |
|---|---|---|---|---|
| Raw `.on("change", ...)` | Every frame | Manual | Manual | 0 |
| `useEffect` + state bridge | Every render | Manual | No | 0 |
| Per-frame helpers | Every frame | Manual | Manual | ~1 kB |
| **`motion-cues`** | **Crossings only** | **Declarative** | **Automatic** | **~1.2 kB** |

### Pick the Right Tool

| When you need… | Use… |
|---|---|
| Current value once | `motionValue.get()` |
| One value to drive another | `useTransform` |
| **Side effects at specific progress points** | **`motion-cues`** |
| Every intermediate DOM value | `motionValue.on("change", ...)` |
| **Conditional render by progress** | **`useCueState`** |
| **One observer, many consumers** | **`motion-cues` + `createCueBus`** |

## Performance

When a 600ms animation runs at 60fps, `.on("change", ...)` fires ~36 callbacks. With 4 thresholds, that's 144 manual comparisons.

`motion-cues` front-loads the work — thresholds are sorted once at `defineCue`, and the hot path walks a pre-sorted array. Zero allocations per frame. Only crossings fire callbacks.

```
defineCue("wave", { a: 0.1, b: 0.4, c: 0.7 })
  → sorts once: [a, b, c] ascending / [c, b, a] descending

observeCue(progress, wave, { onEnter, onExit })
  → one .on("change", ...) listener
  → each frame: compare, skip if unchanged, fire only on crossing
```

| Metric | `.on("change", ...)` | `motion-cues` |
|---|---|---|
| Callbacks | ~36 | 4–8 |
| Objects allocated | 36+ | 4–8 |
| Threshold comparisons | 144 | 36 |

One cue, small difference. Compound across multiple cues and staggered children — `motion-cues` stays at one subscription.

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

// progress.set(0.6)  → logs "entered half"
// progress.set(1.0)  → logs "entered full"
// progress.set(0.3)  → logs "exited full", "exited half"

stop(); // cleanup
```

## React Usage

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

`useCueState` is backed by `useSyncExternalStore` — concurrent-safe, no `useEffect`, re-renders only when a threshold flips.

## Examples

### Staggered Children

Drive multiple children from a single progress value without per-key delays:

```tsx
import { useMotionValue, animate } from "motion/react";
import { defineCue, observeCue } from "motion-cues";

const WAVE = defineCue("wave", { item0: 0.1, item1: 0.4, item2: 0.7 });

function StaggeredList() {
  const progress = useMotionValue(0);
  const [visible, setVisible] = useState([false, false, false]);

  useEffect(() =>
    observeCue(progress, WAVE, {
      onEnter: (key) => {
        const i = Number(key.replace("item", ""));
        setVisible((v) => v.map((s, j) => (j === i ? true : s)));
      },
    }),
  []);

  const open = () => animate(progress, 1, { duration: 0.6 });
}
```

### Accessibility Announcements

Announce state changes to screen readers at the right moment:

```ts
import { announcePolite } from "./a11y";
import { defineCue, observeCue } from "motion-cues";

const TRANSITION = defineCue("transition", {
  started: 0.05,
  complete: 0.95,
});

observeCue(progress, TRANSITION, {
  onEnter: (key) => {
    if (key === "complete") {
      announcePolite("Content loaded");
    }
  },
});
```

### Custom Ranges

Cues work with any numeric range, not just `[0, 1]`:

```ts
const SCROLL = defineCue("scroll", {
  headerHidden: 200,
  backToTopVisible: 600,
}, { range: [0, 1200] });

const OVERLAY = defineCue("overlay", {
  visible: 15,
  full: 0,
}, { range: [100, 0] });
```

### Bus Fan-Out

Share one observer across multiple listeners:

```ts
import { createCueBus, defineCue, observeCue } from "motion-cues";

const bus = createCueBus();
const FLOOD = defineCue("flood", { half: 0.5, full: 1 });

observeCue(progress, FLOOD, { bus });

bus.subscribe(() => {
  if (bus.has("flood", "full")) startNextPhase();
});

bus.subscribe(() => {
  if (bus.has("flood", "half")) track("halfway");
});
```

### Conditional UI Branching

Show different UI based on how far along an animation has progressed:

```tsx
const INTERACTION = defineCue("interaction", {
  peek: 0.15,
  commit: 0.85,
}, { range: [100, 0] });

function EmailButton() {
  const overlayX = useMotionValue(100);
  const flags = useCueState(overlayX, INTERACTION);

  const variant = flags.commit ? "commit" : flags.peek ? "peek" : "idle";

  return <button className={variant}>Email Me</button>;
}
```

## API

### `defineCue(name, schema, options?)`

Create a named cue with threshold values.

```ts
const CUE = defineCue("my-cue", {
  first: 0.25,
  second: 0.5,
  third: 0.75,
});

const SCROLL = defineCue("scroll", { visible: 200 }, { range: [0, 1000] });
```

### `observeCue(source, cue, options?)`

Subscribe to threshold crossings. Returns `stop()`.

```ts
const stop = observeCue(motionValue, CUE, {
  initialSync: true,
  emitExitsOnStop: false,
  bus: myBus,
  onEnter: (key, ctx) => {},
  onExit: (key, ctx) => {},
});

stop(); // unsubscribe
```

`ctx` provides: `value`, `progress` (normalized 0-1), `wasActive`, `direction` (`"ascending" | "descending" | "none"`), `velocity`.

### `createCueBus()`

Shared store for fan-out. Pass `bus` to `observeCue`, then subscribe.

```ts
const bus = createCueBus();
bus.has("cue-name", "threshold");
bus.get("cue-name");
bus.reset("cue-name");
bus.subscribe(() => {});
```

### `useCueState(source, cue, options?)`

React hook. Returns `Record<K, boolean>` of active thresholds.

```ts
const flags = useCueState(motionValue, CUE);
```

Backed by `useSyncExternalStore`. No `useEffect`. Re-renders only on threshold flips.

## Compatibility

| Package  | Range     |
| -------- | --------- |
| `motion` | `^12.0.0` |

React (`^19.0.0`) is an optional peer — only needed for `/react`.

## Versioning

Pre-1.0: minor bumps may break; patches are additive/fixes.

## License

MIT
