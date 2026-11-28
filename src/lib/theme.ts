import { useEffect, useState } from 'react';
import type { ThemePref } from '../store/state';

function sys(): 'light' | 'dark' {
  try {
    return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
  } catch {
    return 'light';
  }
}
/** Resolve System / Light / Dark to an actual theme, following the OS live. */
export function useResolvedTheme(pref: ThemePref): 'light' | 'dark' {
  const [system, setSystem] = useState(sys);
  useEffect(() => {
    let mq: MediaQueryList;
    try {
      mq = window.matchMedia('(prefers-color-scheme: dark)');
    } catch {
      return;
    }
    const on = () => setSystem(mq.matches ? 'dark' : 'light');
    mq.addEventListener?.('change', on);
    return () => mq.removeEventListener?.('change', on);
  }, []);
  return pref === 'system' ? system : pref;
}
export function usePrefersReducedMotion() {
  const [r, setR] = useState(() => {
    try {
      return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    } catch {
      return false;
    }
  });
  useEffect(() => {
    try {
      const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
      const on = () => setR(mq.matches);
      mq.addEventListener?.('change', on);
      return () => mq.removeEventListener?.('change', on);
    } catch {
      /* ignore */
    }
  }, []);
  return r;
}
