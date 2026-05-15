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

interface InternalState {
  triggered: Set<string>;
}

function empty(): InternalState {
  return { triggered: new Set<string>() };
}

/**
 * Create a bus so multiple listeners can share a single observer.
 *
 * Pass `bus` to `observeCue`; subscribe to the bus for fan-out.
 */
export function createCueBus(): CueBus {
  const cues = new Map<string, InternalState>();
  const listeners = new Set<() => void>();

  const ensure = (name: string): InternalState => {
    let state = cues.get(name);
    if (!state) {
      state = empty();
      cues.set(name, state);
    }
    return state;
  };

  const notify = () => {
    for (const fn of listeners) fn();
  };

  const enter = (name: string, key: string) => {
    const state = ensure(name);
    if (state.triggered.has(key)) return;
    state.triggered.add(key);
    notify();
  };

  const exit = (name: string, key: string) => {
    const state = ensure(name);
    if (!state.triggered.has(key)) return;
    state.triggered.delete(key);
    notify();
  };

  return {
    enter,
    exit,
    reset(name: string) {
      const state = ensure(name);
      if (state.triggered.size === 0) return;
      state.triggered.clear();
      notify();
    },
    has(name: string, key: string) {
      const state = cues.get(name);
      return state ? state.triggered.has(key) : false;
    },
    get(name: string): CueBusSnapshot {
      return { triggered: new Set(ensure(name).triggered) };
    },
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
