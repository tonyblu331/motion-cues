---
sidebar_position: 1
---

# Getting Started

Motion Cues is a lightweight library that provides **threshold-based event detection** for [Motion](https://motion.dev/) `MotionValue` animations.

## What are Cues?

A cue is a named threshold on a progress axis (0–1). When a spring or animated value crosses that threshold, the library fires `onEnter` and `onExit` callbacks — enabling you to trigger animations, state changes, or side effects at precise moments in an animation.

## Installation

```bash
npm install motion-cues motion
```

## Quick Start

```ts
import { defineCue, observeCue } from 'motion-cues';
import { useMotionValue, useSpring } from 'motion/react';

// 1. Define a cue schema
const myCue = defineCue("progress", {
  start: 0,
  mid: 0.5,
  end: 1,
});

// 2. Create a MotionValue
const progress = useMotionValue(0);
const spring = useSpring(progress, { stiffness: 200, damping: 20 });

// 3. Observe the cue
observeCue(spring, myCue, {
  onEnter: (key, ctx) => {
    console.log(`Entered ${key} at ${ctx.progress.toFixed(2)}`);
  },
  onExit: (key, ctx) => {
    console.log(`Exited ${key} at ${ctx.progress.toFixed(2)}`);
  },
});
```

## React Hook

For React components, use `useCueState`:

```tsx
import { useCueState } from 'motion-cues/react';

function MyComponent() {
  const active = useCueState(spring, myCue);

  return (
    <div>
      {active.start && <p>Started!</p>}
      {active.mid && <p>Halfway!</p>}
      {active.end && <p>Done!</p>}
    </div>
  );
}
```

## Next Steps

- [API Reference](/docs/api/defineCue) — Full API documentation
- [Demos](/demos) — Interactive examples
