---
sidebar_position: 4
---

# useCueState

React hook that tracks which cues are currently active. Returns a record of cue names to boolean flags.

## Signature

```ts
function useCueState<T extends CueDefinition>(
  source: MotionValue<number> | SpringValue<number>,
  cue: T,
  options?: UseCueStateOptions
): Record<keyof T, boolean>;
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `source` | `MotionValue<number> \| SpringValue<number>` | The animated value to observe |
| `cue` | `CueDefinition` | A cue schema created by `defineCue()` |
| `options` | `UseCueStateOptions` | Optional configuration |

## Options

| Option | Type | Description |
|--------|------|-------------|
| `range` | `[number, number]` | Custom value range (default: `[0, 1]`) |

## Returns

A record mapping each cue key to a boolean indicating whether it's currently active.

## Example

```tsx
import { defineCue } from 'motion-cues';
import { useCueState } from 'motion-cues/react';
import { useMotionValue, useSpring } from 'motion/react';

const scrollCue = defineCue({
  hero: 0,
  content: 0.2,
  footer: 0.8,
});

function ScrollIndicator() {
  const scrollY = useMotionValue(0);
  const spring = useSpring(scrollY, { stiffness: 100, damping: 20 });
  const active = useCueState(spring, scrollCue);

  return (
    <nav>
      <span className={active.hero ? 'active' : ''}>Hero</span>
      <span className={active.content ? 'active' : ''}>Content</span>
      <span className={active.footer ? 'active' : ''}>Footer</span>
    </nav>
  );
}
```
