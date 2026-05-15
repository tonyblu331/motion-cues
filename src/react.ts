import { useMemo, useRef, useSyncExternalStore } from "react";
import type { MotionValue } from "motion/react";

import {
  getInitialFlags,
  normalizeProgress,
  observeCue,
  resolveCue,
  type CueDefinition,
  type CueRange,
} from "./index";

interface ResolvedWithSignature<K extends string> {
  readonly resolved: ReturnType<typeof resolveCue<K>>;
  readonly signature: string;
}

function resolveWithSignature<K extends string>(
  cueInput: Readonly<Record<K, number>> | CueDefinition<Readonly<Record<K, number>>>,
  fallbackRange?: CueRange,
): ResolvedWithSignature<K> {
  const resolved = resolveCue(cueInput, fallbackRange);

  if (resolved.name) {
    return {
      resolved,
      signature: `${resolved.name}|${resolved.range[0]}|${resolved.range[1]}`,
    };
  }

  let signature = `|${resolved.range[0]}|${resolved.range[1]}`;
  for (const [key, threshold] of Object.entries(resolved.schema) as [K, number][]) {
    signature += `|${key}:${threshold}`;
  }

  return { resolved, signature };
}

export interface UseCueStateOptions {
  readonly range?: CueRange;
}

interface CueStore<K extends string> {
  source: MotionValue<number>;
  signature: string;
  flags: Readonly<Record<K, boolean>>;
}

/**
 * Subscribe a React component to threshold-cue flags derived from a `MotionValue`.
 *
 * Backed by `useSyncExternalStore` — concurrent-safe, no effect cascade,
 * stable snapshot identity between threshold crossings.
 */
export function useCueState<K extends string>(
  source: MotionValue<number>,
  cueInput: Readonly<Record<K, number>> | CueDefinition<Readonly<Record<K, number>>>,
  options: UseCueStateOptions = {},
): Readonly<Record<K, boolean>> {
  const { range: fallbackRange } = options;
  const { resolved, signature: cueSignature } = resolveWithSignature(cueInput, fallbackRange);

  // eslint-disable-next-line react-hooks/exhaustive-deps
  const stableCue = useMemo(() => cueInput, [cueSignature]);

  const storeRef = useRef<CueStore<K> | null>(null);
  if (
    storeRef.current === null ||
    storeRef.current.source !== source ||
    storeRef.current.signature !== cueSignature
  ) {
    const progress = normalizeProgress(source.get(), resolved.range);
    storeRef.current = {
      source,
      signature: cueSignature,
      flags: getInitialFlags(resolved.schema, progress),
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
    [source, stableCue, cueSignature],
  );

  const getSnapshot = () => storeRef.current!.flags;

  return useSyncExternalStore(subscribe, getSnapshot, getSnapshot);
}
