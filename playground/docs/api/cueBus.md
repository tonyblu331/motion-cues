---
sidebar_position: 3
---

# createCueBus

Aggregates multiple cue observers into a single event bus for centralized event handling.

## Signature

```ts
function createCueBus(): CueBus;
```

## Methods

| Method | Description |
|--------|-------------|
| `on(event, handler)` | Subscribe to bus events |
| `off(event, handler)` | Unsubscribe from bus events |
| `enter(observerName, cueKey)` | Internal: fire enter event |
| `exit(observerName, cueKey)` | Internal: fire exit event |

## Example

```ts
import { defineCue, observeCue, createCueBus } from 'motion-cues';

const bus = createCueBus();

bus.on('enter', ({ observer, cueKey }) => {
  console.log(`${observer} entered ${cueKey}`);
});

const cue1 = defineCue({ a: 0.3, b: 0.7 });
const cue2 = defineCue({ x: 0.5 });

observeCue(spring1, cue1, { bus, name: 'nav' });
observeCue(spring2, cue2, { bus, name: 'card' });
```
