import { useMemo, useRef, useSyncExternalStore } from "react";
import type { MotionValue } from "motion/react";

import { observeCue, type Cue } from "./index";

interface Store<K extends string> {
  source: MotionValue<number>;
  signature: string;
  flags: Readonly<Record<K, boolean>>;
}

function cueSignature<K extends string>(
  cue: Cue<Readonly<Record<K, number>>>,
  fallbackRange?: readonly [number, number],
): string {
  const range = fallbackRange ?? cue.range;
  if (cue.name) return `${cue.name}|${range[0]}|${range[1]}`;
  let sig = `|${range[0]}|${range[1]}`;
  for (const [key, threshold] of Object.entries(cue.schema) as [K, number][]) {
    sig += `|${key}:${threshold}`;
  }
  return sig;
}

function initialFlags<K extends string>(
  schema: Readonly<Record<K, number>>,
  progress: number,
): Readonly<Record<K, boolean>> {
  const flags = {} as Record<K, boolean>;
  for (const key in schema) {
    flags[key] = progress >= schema[key];
  }
  return flags;
}

function normalize(value: number, range: readonly [number, number]): number {
  const [start, end] = range;
  const span = end - start;
  if (span === 0) return value >= start ? 1 : 0;
  return (value - start) / span;
}

export interface UseCueStateOptions {
  readonly range?: readonly [number, number];
}

/**
 * Subscribe a React component to threshold-cue flags derived from a `MotionValue`.
 *
 * Backed by `useSyncExternalStore` — no `useEffect`, concurrent-safe,
 * re-renders only on threshold flips.
 */
export function useCueState<K extends string>(
  source: MotionValue<number>,
  cue: Cue<Readonly<Record<K, number>>>,
  options: UseCueStateOptions = {},
): Readonly<Record<K, boolean>> {
  const { range: fallbackRange } = options;
  const sig = useMemo(() => cueSignature(cue, fallbackRange), [cue, fallbackRange]);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableCue = useMemo(() => cue, [sig]);

  const storeRef = useRef<Store<K> | null>(null);
  if (
    storeRef.current === null ||
    storeRef.current.source !== source ||
    storeRef.current.signature !== sig
  ) {
    const progress = normalize(source.get(), fallbackRange ?? cue.range);
    storeRef.current = {
      source,
      signature: sig,
      flags: initialFlags(cue.schema, progress),
    };
  }

  const subscribe = useMemo(
    () => (notify: () => void) =>
      observeCue(source, stableCue, {
        range: fallbackRange,
        initialSync: false,
        emitExitsOnStop: false,
        onEnter: (key) => {
          const store = storeRef.current!;
          if (store.flags[key]) return;
          store.flags = { ...store.flags, [key]: true };
          notify();
        },
        onExit: (key) => {
          const store = storeRef.current!;
          if (!store.flags[key]) return;
          store.flags = { ...store.flags, [key]: false };
          notify();
        },
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [source, stableCue, sig],
  );

  return useSyncExternalStore(subscribe, () => storeRef.current!.flags, () => storeRef.current!.flags);
}
