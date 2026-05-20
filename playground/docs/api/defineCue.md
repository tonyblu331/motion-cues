---
sidebar_position: 1
---

# defineCue

Creates a typed cue schema — a record mapping cue names to threshold values between 0 and 1.

## Signature

```ts
function defineCue<T extends Record<string, number>>(schema: T): CueDefinition<T>;
```

## Parameters

| Parameter | Type | Description |
|-----------|------|-------------|
| `schema` | `Record<string, number>` | Named thresholds (0–1) |

## Returns

A `CueDefinition<T>` — a branded type that ensures only valid schemas are passed to `observeCue`.

## Example

```ts
import { defineCue } from 'motion-cues';

const navCue = defineCue({
  idle: 0,
  active: 0.2,
  expanded: 0.6,
  full: 1,
});
```

## Notes

- Thresholds are normalized to 0–1 range
- Duplicate thresholds are allowed but may cause simultaneous enter/exit events
- The returned type preserves cue names as literal keys for type-safe callbacks
