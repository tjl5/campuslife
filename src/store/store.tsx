import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import { load, save } from '../lib/storage';
import { initialState, newStudentState, State, STORAGE_KEY } from './state';

type Action = { type: 'update'; fn: (s: State) => State } | { type: 'replace'; state: State };

function reducer(s: State, a: Action): State {
  if (a.type === 'replace') return a.state;
  return a.fn(s);
}

function hydrate(): State {
  const base = initialState();
  const stored = load<Partial<State>>(STORAGE_KEY);
  if (!stored || stored.version !== base.version) return base;
  return {
    ...base,
    ...stored,
    settings: { ...base.settings, ...(stored.settings ?? {}), privacy: { ...base.settings.privacy, ...(stored.settings?.privacy ?? {}) }, notif: { ...base.settings.notif, ...(stored.settings?.notif ?? {}) } },
    profile: { ...base.profile, ...(stored.profile ?? {}) },
    application: { ...base.application, ...(stored.application ?? {}), draft: { ...base.application.draft, ...(stored.application?.draft ?? {}) } },
  };
}

interface Store {
  state: State;
  update: (fn: (s: State) => State) => void;
  reset: (mode?: 'returning' | 'new') => void;
  /** Replace the whole state (the pitch page restores step snapshots with it). */
  replace: (s: State) => void;
}
const Ctx = createContext<Store | null>(null);

export function StoreProvider({ children, initial, persist = true, seed }: { children: ReactNode; initial?: 'reset'; persist?: boolean; seed?: () => State }) {
  const [state, dispatch] = useReducer(reducer, undefined, () => (seed ? seed() : initial === 'reset' ? initialState() : hydrate()));
  const first = useRef(true);
  useEffect(() => {
    if (first.current) {
      first.current = false;
    }
    if (persist) save(STORAGE_KEY, state);
  }, [state, persist]);
  const update = useCallback((fn: (s: State) => State) => dispatch({ type: 'update', fn }), []);
  const reset = useCallback((mode: 'returning' | 'new' = 'returning') => {
    dispatch({ type: 'replace', state: mode === 'new' ? newStudentState() : initialState() });
  }, []);
  const replace = useCallback((st: State) => dispatch({ type: 'replace', state: st }), []);
  const value = useMemo(() => ({ state, update, reset, replace }), [state, update, reset, replace]);
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export function useStore(): Store {
  const s = useContext(Ctx);
  if (!s) throw new Error('StoreProvider missing');
  return s;
}
