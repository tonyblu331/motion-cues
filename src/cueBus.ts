export interface CueSink {
  enter(name: string, key: string): void;
  exit(name: string, key: string): void;
}

export interface CueBusSnapshot {
  readonly triggered: ReadonlySet<string>;
}

export interface CueBus extends CueSink {
  reset(name: string): void;
  has(name: string, key: string): boolean;
  get(name: string): CueBusSnapshot;
  subscribe(listener: () => void): () => void;
}

interface InternalBusState {
  triggered: Set<string>;
}

function createEmptyBusState(): InternalBusState {
  return {
    triggered: new Set<string>(),
  };
}

export function createCueBus(): CueBus {
  const cues = new Map<string, InternalBusState>();
  const listeners = new Set<() => void>();

  const ensure = (name: string): InternalBusState => {
    let state = cues.get(name);
    if (!state) {
      state = createEmptyBusState();
      cues.set(name, state);
    }
    return state;
  };

  const notify = (): void => {
    for (const listener of listeners) {
      listener();
    }
  };

  const enter = (name: string, key: string): void => {
    const state = ensure(name);
    if (state.triggered.has(key)) return;

    state.triggered.add(key);
    notify();
  };

  const exit = (name: string, key: string): void => {
    const state = ensure(name);
    if (!state.triggered.has(key)) return;

    state.triggered.delete(key);
    notify();
  };

  return {
    enter,
    exit,

    reset(name: string): void {
      const state = ensure(name);
      if (state.triggered.size === 0) return;

      state.triggered.clear();
      notify();
    },

    has(name: string, key: string): boolean {
      const state = cues.get(name);
      return state ? state.triggered.has(key) : false;
    },

    get(name: string): CueBusSnapshot {
      const state = ensure(name);

      return {
        triggered: new Set(state.triggered),
      };
    },

    subscribe(listener: () => void): () => void {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
  };
}
