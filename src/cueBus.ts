/** Internal interface — consumers pass a bus, they don't construct it. */
export interface CueSink {
  enter(name: string, key: string): void;
  exit(name: string, key: string): void;
}

/** Read-only snapshot of a cue's triggered keys. */
export interface CueBusSnapshot {
  readonly triggered: ReadonlySet<string>;
}

/**
 * Shared store for fan-out of cue enter/exit events.
 * Created via `createCueBus()`.
 */
export interface CueBus extends CueSink {
  reset(name: string): void;
  has(name: string, key: string): boolean;
  get(name: string): CueBusSnapshot;
  subscribe(listener: () => void): () => void;
}

/**
 * Create a bus so multiple listeners can share a single observer.
 *
 * Pass `bus` to `observeCue`; subscribe to the bus for fan-out.
 */
export function createCueBus(): CueBus {
  const cues = new Map<string, Set<string>>();
  const listeners = new Set<() => void>();

  // Copy on subscription changes only. Dispatch sees a stable listener set.
  let snapshot: Array<() => void> | undefined;
  const notify = () => {
    for (const fn of (snapshot ??= [...listeners])) fn();
  };

  const enter = (name: string, key: string) => {
    let state = cues.get(name);
    if (!state) cues.set(name, (state = new Set()));
    if (state.has(key)) return;
    state.add(key);
    notify();
  };

  const exit = (name: string, key: string) => {
    const state = cues.get(name);
    if (!state?.delete(key)) return;
    if (!state.size) cues.delete(name);
    notify();
  };

  return {
    enter,
    exit,
    reset(name: string) {
      if (!cues.delete(name)) return;
      notify();
    },
    has(name: string, key: string) {
      return cues.get(name)?.has(key) ?? false;
    },
    get(name: string): CueBusSnapshot {
      return { triggered: new Set(cues.get(name)) };
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      snapshot = undefined;
      return () => {
        if (listeners.delete(listener)) snapshot = undefined;
      };
    },
  };
}
