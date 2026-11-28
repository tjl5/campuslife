import { createContext, useContext } from 'react';

export const SCREEN_IDS = [
  'A1', 'A2', 'A3', 'A4', 'A5', 'O1', 'O2', 'O3', 'O4', 'O5', 'O6',
  'H1', 'H2', 'H3', 'T1', 'T2', 'X1', 'X2', 'X3', 'X4', 'E1', 'R1', 'R2', 'R3',
  'M1', 'M2', 'M3', 'M4', 'M5', 'F1', 'F2', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8',
  'N1', 'N2', 'P1', 'P2', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6',
] as const;
export type ScreenId = (typeof SCREEN_IDS)[number];
export type Params = Record<string, any>;
export interface Route {
  key: string;
  id: ScreenId;
  params: Params;
}
export interface NavState {
  stack: Route[];
  sheet: Route | null;
  overlay: Route | null;
  /** pane shown on the right in tablet/web two-pane layouts */
  detail: Route | null;
  dir: 1 | -1;
}

let k = 0;
export const mkRoute = (id: ScreenId, params: Params = {}): Route => ({ key: `${id}-${++k}`, id, params });

export const TAB_ROOTS: ScreenId[] = ['H1', 'X1', 'M1', 'C1', 'S1'];
export type Tab = 'H1' | 'X1' | 'M1' | 'C1' | 'S1';

export interface Nav {
  state: NavState;
  push: (id: ScreenId, params?: Params) => void;
  pop: () => void;
  replace: (id: ScreenId, params?: Params) => void;
  reset: (routes: Route[] | ScreenId, params?: Params) => void;
  tab: (t: Tab) => void;
  openSheet: (id: ScreenId, params?: Params) => void;
  closeSheet: () => void;
  openOverlay: (id: ScreenId, params?: Params) => void;
  closeOverlay: () => void;
  setParams: (params: Params) => void;
  /** open an event: two-pane on tablet/web lists, push on phone */
  openEvent: (eventId: string, from?: ScreenId) => void;
  /** two-pane detail on tablet list roots, push elsewhere */
  openDetail: (id: ScreenId, params?: Params) => void;
  setNav: (s: NavState) => void;
  toast: (t: ToastSpec) => void;
  /** tab currently highlighted (H1 hand-off can show Explore while on H1) */
  activeTab: Tab | null;
  setTabOverride: (t: Tab | null) => void;
  scrollTopSignal: number;
  instanceId: string;
}
export interface ToastSpec {
  text: string;
  action?: { label: string; run: () => void };
  duration?: number;
}

export const NavCtx = createContext<Nav | null>(null);
export function useNav(): Nav {
  const n = useContext(NavCtx);
  if (!n) throw new Error('NavCtx missing');
  return n;
}
/** params of the current route, provided per rendered screen */
export const RouteCtx = createContext<Route | null>(null);
export function useRoute(): Route {
  const r = useContext(RouteCtx);
  if (!r) throw new Error('RouteCtx missing');
  return r;
}

export type LayoutMode = 'phone' | 'tablet' | 'web';
export interface Viewport {
  width: number;
  height: number;
  mode: LayoutMode;
  device: 'iphone' | 'ipad' | 'macbook' | 'full';
  landscape: boolean;
}
export const ViewportCtx = createContext<Viewport>({ width: 390, height: 844, mode: 'phone', device: 'iphone', landscape: false });
export const useViewport = () => useContext(ViewportCtx);
export const modeFor = (w: number): LayoutMode => (w < 600 ? 'phone' : w < 1024 ? 'tablet' : 'web');
