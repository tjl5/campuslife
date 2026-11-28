import type { ScreenId } from '../app/nav';
import { SCREEN_IDS } from '../app/nav';

export type Device = 'iphone' | 'duo' | 'ipad' | 'macbook' | 'full';
export interface HashState {
  device: Device;
  theme?: 'light' | 'dark' | 'system';
  screen?: ScreenId;
  event?: string;
  club?: string;
  orientation: 'portrait' | 'landscape';
  chrome: boolean;
  bg: boolean;
  tour?: number;
  state?: 'reset';
  start?: 'new' | 'returning';
}
const DEVICES: Device[] = ['iphone', 'duo', 'ipad', 'macbook', 'full'];

export function parseHash(h = window.location.hash): HashState {
  const q = new URLSearchParams(h.replace(/^#\/?\??/, ''));
  const device = q.get('device') as Device;
  const screen = (q.get('screen') ?? '').toUpperCase() as ScreenId;
  const theme = q.get('theme');
  const tour = q.get('tour');
  return {
    device: DEVICES.includes(device) ? device : 'iphone',
    theme: theme === 'light' || theme === 'dark' || theme === 'system' ? theme : undefined,
    screen: (SCREEN_IDS as readonly string[]).includes(screen) ? screen : tour ? 'T1' : undefined,
    event: q.get('event') ?? undefined,
    club: q.get('club') ?? undefined,
    orientation: q.get('orientation') === 'landscape' ? 'landscape' : 'portrait',
    chrome: q.get('chrome') !== '0',
    bg: q.get('bg') !== '0',
    tour: tour ? Number(tour) || 1 : undefined,
    state: q.get('state') === 'reset' ? 'reset' : undefined,
    start: q.get('start') === 'new' ? 'new' : q.get('start') === 'returning' ? 'returning' : undefined,
  };
}

export function writeHash(s: Partial<HashState> & { device: Device }) {
  const q = new URLSearchParams();
  q.set('device', s.device);
  if (s.theme) q.set('theme', s.theme);
  if (s.screen) q.set('screen', s.screen);
  if (s.event) q.set('event', s.event);
  if (s.club) q.set('club', s.club);
  if (s.orientation === 'landscape') q.set('orientation', 'landscape');
  if (s.chrome === false) q.set('chrome', '0');
  if (s.bg === false) q.set('bg', '0');
  const next = '#/?' + q.toString();
  if (next !== window.location.hash) history.replaceState(null, '', next);
}
