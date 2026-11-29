import { MotionConfig } from 'motion/react';
import { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useStore } from '../store/store';
import { usePrefersReducedMotion } from '../lib/theme';
import { setFormatLocale } from '../lib/format';
import { setLang } from '../lib/i18n';
import { eventById } from '../data';
import { mkRoute, Nav, NavCtx, NavState, Params, Route, ScreenId, Tab, TAB_ROOTS, ToastSpec, Viewport, ViewportCtx, modeFor } from './nav';
import { jumpState, JumpOpts } from './screens';
import { AppShellLayout } from './layouts/AppShellLayout';
import s from './AppInstance.module.css';

export interface Controller {
  jump: (id: ScreenId, opts?: JumpOpts) => void;
  current: () => ScreenId;
  snapshot: () => NavState;
  set: (n: NavState) => void;
}
export interface AppInstanceProps {
  instanceId: string;
  device: Viewport['device'];
  width?: number;
  height?: number;
  landscape: boolean;
  theme: 'light' | 'dark';
  initial: NavState;
  register: (id: string, c: Controller | null) => void;
  onScreen?: (id: string, screen: ScreenId, params: Params) => void;
  onActivate?: (id: string) => void;
}

export interface ToastItem extends ToastSpec {
  id: number;
}

let toastId = 0;

export function AppInstance(p: AppInstanceProps) {
  const { state } = useStore();
  const rootRef = useRef<HTMLDivElement>(null);
  const [nav, setNavState] = useState<NavState>(p.initial);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [tabOverride, setTabOverride] = useState<Tab | null>(null);
  const [scrollTopSignal, setScrollTopSignal] = useState(0);
  const [measured, setMeasured] = useState<{ w: number; h: number } | null>(null);
  const navRef = useRef(nav);
  navRef.current = nav;

  // Full screen: lay out from the real element size.
  useEffect(() => {
    if (p.width && p.height) return;
    const el = rootRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setMeasured({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [p.width, p.height]);

  const width = p.width ?? measured?.w ?? window.innerWidth;
  const height = p.height ?? measured?.h ?? window.innerHeight;
  const viewport: Viewport = useMemo(
    () => ({ width, height, mode: p.device === 'iphone' ? 'phone' : p.device === 'ipad' ? 'tablet' : p.device === 'macbook' ? 'web' : modeFor(width), device: p.device, landscape: p.landscape }),
    [width, height, p.device, p.landscape],
  );

  const setNav = useCallback((n: NavState) => {
    setTabOverride(null);
    setNavState(n);
  }, []);

  const toast = useCallback((t: ToastSpec) => {
    const id = ++toastId;
    setToasts((ts) => [...ts.slice(-1), { ...t, id }]);
    window.setTimeout(() => setToasts((ts) => ts.filter((x) => x.id !== id)), t.duration ?? (t.action ? 5000 : 2600));
  }, []);

  const api: Nav = useMemo(() => {
    const upd = (fn: (n: NavState) => NavState) => setNavState((n) => fn(n));
    const twoPane = (id: ScreenId) => viewport.mode !== 'phone' && (id === 'X1' || id === 'M1' || id === 'H1');
    return {
      state: nav,
      instanceId: p.instanceId,
      push: (id, params = {}) => upd((n) => ({ ...n, stack: [...n.stack, mkRoute(id, params)], sheet: null, dir: 1 })),
      pop: () =>
        upd((n) => {
          if (n.stack.length <= 1) return n;
          return { ...n, stack: n.stack.slice(0, -1), dir: -1 };
        }),
      replace: (id, params = {}) => upd((n) => ({ ...n, stack: [...n.stack.slice(0, -1), mkRoute(id, params)], sheet: null, dir: 1 })),
      reset: (routes: Route[] | ScreenId, params: Params = {}) => {
        setTabOverride(null);
        upd((n) => ({ ...n, stack: typeof routes === 'string' ? [mkRoute(routes, params)] : routes, sheet: null, detail: null, dir: 1 }));
      },
      tab: (t: Tab) => {
        const cur = navRef.current;
        setTabOverride(null);
        if (cur.stack.length === 1 && cur.stack[0].id === t && !cur.stack[0].params.empty && !cur.stack[0].params.preset) {
          setScrollTopSignal((x) => x + 1);
          return;
        }
        setNavState((n) => ({ ...n, stack: [mkRoute(t)], sheet: null, detail: null, dir: 1 }));
      },
      openSheet: (id, params = {}) => upd((n) => ({ ...n, sheet: mkRoute(id, params) })),
      closeSheet: () => upd((n) => ({ ...n, sheet: null })),
      openOverlay: (id, params = {}) => upd((n) => ({ ...n, overlay: mkRoute(id, params) })),
      closeOverlay: () => upd((n) => ({ ...n, overlay: null })),
      setParams: (params) =>
        upd((n) => {
          const top = n.stack[n.stack.length - 1];
          return { ...n, stack: [...n.stack.slice(0, -1), { ...top, params: { ...top.params, ...params } }] };
        }),
      openEvent: (eventId, from) => {
        const top = navRef.current.stack[navRef.current.stack.length - 1];
        const base = from ?? top.id;
        if (viewport.mode === 'tablet' && twoPane(base) && base !== 'H1') {
          upd((n) => ({ ...n, detail: mkRoute('E1', { event: eventId }) }));
        } else upd((n) => ({ ...n, stack: [...n.stack, mkRoute('E1', { event: eventId })], dir: 1 }));
      },
      openDetail: (id, params = {}) => {
        const st = navRef.current.stack;
        if (viewport.mode === 'tablet' && st.length === 1 && (st[0].id === 'X1' || st[0].id === 'M1')) upd((n) => ({ ...n, detail: mkRoute(id, params) }));
        else upd((n) => ({ ...n, stack: [...n.stack, mkRoute(id, params)], dir: 1 }));
      },
      setNav,
      toast,
      activeTab: tabOverride,
      setTabOverride,
      scrollTopSignal,
    };
  }, [nav, p.instanceId, viewport.mode, setNav, toast, tabOverride, scrollTopSignal]);

  // Controller for the shell (Jump to screen, hash, design boards).
  useEffect(() => {
    p.register(p.instanceId, {
      jump: (id, opts) => setNav(jumpState(id, opts)),
      snapshot: () => navRef.current,
      set: (n) => setNav(n),
      current: () => {
        const n = navRef.current;
        return (n.overlay?.id ?? n.sheet?.id ?? n.stack[n.stack.length - 1].id) as ScreenId;
      },
    });
    return () => p.register(p.instanceId, null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [p.instanceId]);

  // Report the visible screen so the shell can keep the URL hash shareable.
  const top = nav.stack[nav.stack.length - 1];
  const visible = nav.overlay ?? nav.sheet ?? top;
  useEffect(() => {
    p.onScreen?.(p.instanceId, visible.id, visible.params);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [visible.key]);

  const sysReduce = usePrefersReducedMotion();
  const reduce = state.settings.reduceMotion || sysReduce;
  const lang = state.settings.language === 'ar' ? 'ar' : 'en';
  setLang(lang);
  setFormatLocale(lang);

  const safe = safeArea(p.device, p.landscape);
  const style = {
    '--ts': state.settings.textScale,
    '--safe-top': safe.top + 'px',
    '--safe-bottom': safe.bottom + 'px',
    '--safe-left': safe.left + 'px',
    '--safe-right': safe.right + 'px',
    fontFamily: lang === 'ar' ? 'var(--font-ar)' : 'var(--font)',
  } as CSSProperties;

  // Keep a valid event param for event screens.
  if (top.params.event && !eventById(top.params.event)) top.params.event = 'startup-weekend';

  return (
    <div
      ref={rootRef}
      className={s.root}
      data-theme={p.theme}
      data-mode={viewport.mode}
      data-device={p.device}
      data-reduce-motion={reduce ? 'true' : 'false'}
      data-compact={state.settings.compactCards ? 'true' : 'false'}
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      lang={lang}
      style={style}
      onPointerDownCapture={() => p.onActivate?.(p.instanceId)}
    >
      <MotionConfig reducedMotion={reduce ? 'always' : 'never'} transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}>
        <ViewportCtx.Provider value={viewport}>
          <NavCtx.Provider value={api}>
            <AppShellLayout toasts={toasts} dismissToast={(id) => setToasts((t) => t.filter((x) => x.id !== id))} />
          </NavCtx.Provider>
        </ViewportCtx.Provider>
      </MotionConfig>
    </div>
  );
}

function safeArea(device: Viewport['device'], landscape: boolean) {
  if (device === 'iphone') return landscape ? { top: 12, bottom: 21, left: 52, right: 52 } : { top: 54, bottom: 34, left: 0, right: 0 };
  if (device === 'ipad') return { top: 24, bottom: 20, left: 0, right: 0 };
  return { top: 0, bottom: 0, left: 0, right: 0 };
}

export { TAB_ROOTS };
