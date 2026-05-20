---
sidebar_position: 2
---

# observeCue

Subscribes to a `MotionValue` and fires `onEnter`/`onExit` callbacks when the value crosses cue thresholds.

## Signature

```ts
function observeCue<T extends CueDefinition>(
  source: MotionValue<number>,
  cue: T,
  options?: ObserveCueOptions<T>
): () => void;
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `source` | `MotionValue<number>` | The animated value to observe |
| `cue` | `CueDefinition` | A cue schema created by `defineCue()` |
| `options` | `ObserveCueOptions` | Optional callbacks and configuration |

## Options

| Option | Type | Description |
|--------|------|-------------|
| `onEnter` | `(key: string, ctx: CueEventContext) => void` | Called when a cue becomes active |
| `onExit` | `(key: string, ctx: CueEventContext) => void` | Called when a cue becomes inactive |
| `range` | `[number, number]` | Custom value range (default: `[0, 1]`) |
| `initialSync` | `boolean` | Fire `onEnter` for already-active cues on setup (default: `true`) |
| `emitExitsOnStop` | `boolean` | Emit exit events when the observer is stopped (default: `false`) |
| `bus` | `CueBus` | Optional cue bus for aggregated events |
| `name` | `string` | Observer name for bus events |

## Returns

An unsubscribe function. Call it to stop observing.

## Example

```ts
import { defineCue, observeCue } from 'motion-cues';
import { useMotionValue, useSpring } from 'motion/react';

const cue = defineCue({ start: 0, mid: 0.5, end: 1 });
const progress = useMotionValue(0);
const spring = useSpring(progress);

const unsub = observeCue(spring, cue, {
  onEnter: (key, ctx) => {
    console.log(`Entered ${key}`, ctx);
  },
  onExit: (key, ctx) => {
    console.log(`Exited ${key}`, ctx);
  },
});

// Later: unsub();
```

## CueEventContext

| Property | Type | Description |
|----------|------|-------------|
| `value` | `number` | Current raw value |
| `progress` | `number` | Normalized progress (0–1) |
| `wasActive` | `boolean` | Whether the cue was active before this event |
| `direction` | `'ascending' \| 'descending' \| 'none'` | Direction of travel |
| `velocity` | `number \| undefined` | Current velocity (if available) |
