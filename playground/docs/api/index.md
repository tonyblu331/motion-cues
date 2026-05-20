---
sidebar_position: 1
---

# API Overview

Motion Cues exports two entry points:

| Entry | Exports |
|-------|---------|
| `motion-cues` | `defineCue`, `observeCue`, `createCueBus` |
| `motion-cues/react` | `useCueState` |

## Core Concepts

- **Cue Schema** — A record mapping cue names to threshold values (0–1)
- **Cue Definition** — A branded schema created by `defineCue()`
- **Observer** — Subscribes to a `MotionValue` and fires callbacks on threshold crossings
- **Cue Bus** — Aggregates multiple cue observers into a single event bus

## Modules

- [defineCue](/docs/api/defineCue) — Create a typed cue schema
- [observeCue](/docs/api/observeCue) — Observe a MotionValue against a cue
- [cueBus](/docs/api/cueBus) — Aggregate multiple cue observers
- [useCueState](/docs/api/useCueState) — React hook for cue state
