import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { RouteCtx, Route, Tab, TAB_ROOTS, useNav, useViewport } from '../nav';
import { ScreenComponent } from '../registry';
import { Icon, logoUrl, navIcon } from '../../ui/Icon';
import { t, useT } from '../../lib/i18n';
import { useStore } from '../../store/store';
import { Avatar } from '../../ui/Avatar';
import { BellButton } from '../../ui/TopBar';
import type { ToastItem } from '../AppInstance';
import { now } from '../../lib/clock';
import { useNotifications } from '../../lib/notifications';
import s from './AppShellLayout.module.css';

export const TABS: { id: Tab; icon: string; label: string }[] = [
  { id: 'H1', icon: 'home', label: 'Home' },
  { id: 'X1', icon: 'explore', label: 'Explore' },
  { id: 'M1', icon: 'calendar', label: 'My Events' },
  { id: 'C1', icon: 'clubs', label: 'Clubs' },
  { id: 'S1', icon: 'settings', label: 'Settings' },
];

/** Which tab a screen belongs to (for highlighting). */
export function tabFor(stack: Route[]): Tab | null {
  for (let i = stack.length - 1; i >= 0; i--) {
    const id = stack[i].id;
    if ((TAB_ROOTS as string[]).includes(id)) return id as Tab;
  }
  return null;
}

const NO_CHROME = ['A1', 'A2', 'A3', 'A4', 'A5', 'O1', 'O2', 'O3', 'O4', 'O5', 'O6'];

export function AppShellLayout({ toasts, dismissToast }: { toasts: ToastItem[]; dismissToast: (id: number) => void }) {
  const nav = useNav();
  const vp = useViewport();
  const stack = nav.state.stack;
  const top = stack[stack.length - 1];
  const inApp = !NO_CHROME.includes(top.id);
  const isRoot = stack.length === 1 && (TAB_ROOTS as string[]).includes(top.id);
  const showTabBar = vp.mode === 'phone' && inApp && isRoot;

  return (
    <div className={s.app}>
      {vp.device !== 'macbook' && vp.device !== 'full' && <StatusBar />}
      <div className={s.body}>
        {vp.mode === 'tablet' && inApp && <Rail />}
        {vp.mode === 'web' && inApp && <Sidebar />}
        <div className={s.main}>
          {vp.mode === 'web' && inApp && <WebTopBar />}
          <div className={s.stackWrap}>
            <StackView />
          </div>
        </div>
      </div>
      {vp.mode === 'phone' && <TabBar visible={showTabBar} />}
      <SheetHost />
      <OverlayHost />
      <Toasts toasts={toasts} dismiss={dismissToast} raised={showTabBar} />
      {vp.device === 'iphone' && <div className={s.homeIndicator} aria-hidden />}
    </div>
  );
}

function StatusBar() {
  const vp = useViewport();
  const tm = now();
  const hh = new Intl.DateTimeFormat('en-GB', { hour: 'numeric', minute: '2-digit', hour12: true, timeZone: 'Asia/Bahrain' })
    .format(tm)
    .replace(/\s?[ap]m/i, '');
  const date = new Intl.DateTimeFormat('en-GB', { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'Asia/Bahrain' }).format(tm);
  if (vp.device === 'iphone' && vp.landscape) return null;
  return (
    <div className={`${s.status} ${vp.device === 'ipad' ? s.statusPad : ''}`} aria-hidden>
      <span className={s.time}>
        {hh}
        {vp.device === 'ipad' && <span className={s.date}>{date}</span>}
      </span>
      <span className={s.statusIcons}>
        <svg width="18" height="12" viewBox="0 0 18 12">
          <rect x="0" y="8" width="3" height="4" rx="1" fill="currentColor" />
          <rect x="5" y="5.5" width="3" height="6.5" rx="1" fill="currentColor" />
          <rect x="10" y="3" width="3" height="9" rx="1" fill="currentColor" />
          <rect x="15" y="0" width="3" height="12" rx="1" fill="currentColor" />
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12">
          <path d="M8 11.5l2.4-2.9a3.6 3.6 0 00-4.8 0zM3.4 6.1a7 7 0 019.2 0l1.4-1.6a9.2 9.2 0 00-12 0zM.6 2.8a11.3 11.3 0 0114.8 0L16 2.1A12.5 12.5 0 000 2.1z" fill="currentColor" />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13">
          <rect x="0.5" y="0.5" width="23" height="12" rx="3.8" fill="none" stroke="currentColor" opacity=".4" />
          <rect x="2" y="2" width="20" height="9" rx="2.5" fill="currentColor" />
          <path d="M25 4.5v4a2.2 2.2 0 000-4z" fill="currentColor" opacity=".45" />
        </svg>
      </span>
    </div>
  );
}

function StackView() {
  const nav = useNav();
  const vp = useViewport();
  const stack = nav.state.stack;
  const { state } = useStore();
  const rtl = state.settings.language === 'ar';
  const sign = rtl ? -1 : 1;
  const dir = nav.state.dir;
  const twoPane = vp.mode === 'tablet' && stack.length === 1 && (stack[0].id === 'X1' || stack[0].id === 'M1');
  return (
    <div className={s.stack}>
      <AnimatePresence initial={false} custom={dir}>
        {stack.map((r, i) => {
          const isTop = i === stack.length - 1;
          const hidden = i < stack.length - 2;
          return (
            <motion.div
              key={r.key}
              className={s.layer}
              custom={dir}
              style={{ visibility: hidden ? 'hidden' : 'visible', zIndex: i }}
              initial={i === 0 ? false : { x: `${100 * sign}%` }}
              animate={{ x: isTop ? '0%' : `${-22 * sign}%`, opacity: 1 }}
              exit={{ x: `${100 * sign}%`, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
              aria-hidden={!isTop}
              {...(!isTop ? { inert: '' } : {})}
            >
              <RouteCtx.Provider value={r}>
                {twoPane && i === 0 ? (
                  <div className={s.twoPane}>
                    <div className={s.paneList}>
                      <ScreenComponent route={r} />
                    </div>
                    <div className={s.paneDetail}>
                      {nav.state.detail ? (
                        <RouteCtx.Provider value={nav.state.detail}>
                          <ScreenComponent route={nav.state.detail} key={nav.state.detail.key} />
                        </RouteCtx.Provider>
                      ) : (
                        <div className={s.paneEmpty}>
                          <img src={logoUrl('logo-symbol')} alt="" width={48} />
                          <p>{stack[0].id === 'X1' ? 'Pick an event to see the details here.' : 'Pick one of your events to see the ticket here.'}</p>
                        </div>
                      )}
                    </div>
                  </div>
                ) : (
                  <ScreenComponent route={r} />
                )}
              </RouteCtx.Provider>
            </motion.div>
          );
        })}
      </AnimatePresence>
    </div>
  );
}

function useActiveTab(): Tab | null {
  const nav = useNav();
  return nav.activeTab ?? tabFor(nav.state.stack);
}

function TabBar({ visible }: { visible: boolean }) {
  const nav = useNav();
  const active = useActiveTab();
  const [hint, setHint] = useState<Tab | null>(null);
  const timer = useRef<number>();
  useT();
  return (
    <AnimatePresence>
      {visible && (
        <motion.nav
          className={s.tabbarWrap}
          initial={{ y: 120 }}
          animate={{ y: 0 }}
          exit={{ y: 120 }}
          transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
          aria-label="Main"
        >
          <div className={s.tabFade} />
          <div className={`${s.tabbar} glass`} data-tour="tabbar">
            {TABS.map((tb) => {
              const on = active === tb.id;
              return (
                <button
                  key={tb.id}
                  className={s.tab}
                  aria-label={t(tb.label)}
                  aria-current={on ? 'page' : undefined}
                  data-tour={`tab-${tb.id}`}
                  onClick={() => nav.tab(tb.id)}
                  onPointerDown={() => {
                    window.clearTimeout(timer.current);
                    timer.current = window.setTimeout(() => setHint(tb.id), 450);
                  }}
                  onPointerUp={() => {
                    window.clearTimeout(timer.current);
                    window.setTimeout(() => setHint(null), 900);
                  }}
                  onPointerLeave={() => window.clearTimeout(timer.current)}
                  onContextMenu={(e) => e.preventDefault()}
                >
                  {on && <motion.span layoutId={`pill-${nav.instanceId}`} className={s.tabPill} transition={{ type: 'spring', stiffness: 500, damping: 38 }} />}
                  <img src={navIcon(tb.icon, on)} alt="" width={28} height={28} draggable={false} />
                  <AnimatePresence>
                    {hint === tb.id && (
                      <motion.span className={s.tabHint} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
                        {t(tb.label)}
                      </motion.span>
                    )}
                  </AnimatePresence>
                </button>
              );
            })}
          </div>
        </motion.nav>
      )}
    </AnimatePresence>
  );
}

function Rail() {
  const nav = useNav();
  const active = useActiveTab();
  useT();
  return (
    <nav className={`${s.rail}`} aria-label="Main">
      <img src={logoUrl('logo-symbol')} alt="CampusLife" className={s.railLogo} />
      {TABS.map((tb) => {
        const on = active === tb.id;
        return (
          <button key={tb.id} className={`${s.railTab} ${on ? s.on : ''}`} aria-label={t(tb.label)} aria-current={on ? 'page' : undefined} data-tour={`tab-${tb.id}`} onClick={() => nav.tab(tb.id)}>
            <span className={s.railIcon}>
              <img src={navIcon(tb.icon, on)} alt="" width={26} height={26} />
            </span>
            <span className={s.railLabel}>{t(tb.label)}</span>
          </button>
        );
      })}
      <div style={{ flex: 1 }} />
      <button className={s.railTab} aria-label={t('My profile')} onClick={() => nav.push('P1')}>
        <Avatar size={34} />
      </button>
    </nav>
  );
}

function Sidebar() {
  const nav = useNav();
  const active = useActiveTab();
  const vp = useViewport();
  const { state } = useStore();
  useT();
  const dark = document.querySelector(`[data-theme]`) && false;
  void dark;
  return (
    <nav className={s.sidebar} aria-label="Main">
      <div className={s.sideLogo}>
        <img className={s.logoLight} src={logoUrl('logo-full-light')} alt="CampusLife" />
        <img className={s.logoDark} src={logoUrl('logo-full-dark')} alt="CampusLife" />
      </div>
      {TABS.map((tb) => {
        const on = active === tb.id;
        return (
          <button key={tb.id} className={`${s.sideTab} ${on ? s.on : ''}`} aria-current={on ? 'page' : undefined} data-tour={`tab-${tb.id}`} onClick={() => nav.tab(tb.id)}>
            <img src={navIcon(tb.icon, on)} alt="" width={24} height={24} />
            <span>{t(tb.label)}</span>
          </button>
        );
      })}
      <div style={{ flex: 1 }} />
      <div className={s.sideFoot}>
        <span>{state.settings.language === 'ar' ? 'الأحد 29 نوفمبر' : 'Sun 29 Nov · 9:41 AM'}</span>
        <span>{vp.width >= 1024 ? 'CampusLife 1.2' : ''}</span>
      </div>
    </nav>
  );
}

const PAGE_TITLES: Record<string, string> = {
  H1: 'Home', X1: 'Explore', M1: 'My Events', C1: 'Clubs', S1: 'Settings', N1: 'Notifications', P1: 'My profile',
};

function WebTopBar() {
  const nav = useNav();
  const top = nav.state.stack[nav.state.stack.length - 1];
  const tab = useActiveTab();
  useT();
  const title = PAGE_TITLES[top.id] ?? PAGE_TITLES[tab ?? 'H1'];
  return (
    <header className={s.webTop}>
      <h1 className={s.webTitle}>{t(title)}</h1>
      <button className={`${s.webSearch} glass`} onClick={() => nav.reset([{ key: 'x', id: 'X1', params: {} }, { key: 'x2' + Date.now(), id: 'X2', params: {} }])}>
        <Icon name="search" size={18} />
        <span>{t('Search events, clubs, places')}</span>
        <kbd>/</kbd>
      </button>
      <div className={s.webActions}>
        <BellButton />
        <button aria-label={t('My profile')} onClick={() => nav.push('P1')} data-tour="profile">
          <Avatar size={40} ring />
        </button>
      </div>
    </header>
  );
}

function SheetHost() {
  const nav = useNav();
  const sheet = nav.state.sheet;
  return (
    <AnimatePresence>
      {sheet && (
        <RouteCtx.Provider value={sheet} key={sheet.key}>
          <ScreenComponent route={sheet} />
        </RouteCtx.Provider>
      )}
    </AnimatePresence>
  );
}

function OverlayHost() {
  const nav = useNav();
  const o = nav.state.overlay;
  return (
    <AnimatePresence>
      {o && (
        <RouteCtx.Provider value={o} key={o.key}>
          <ScreenComponent route={o} />
        </RouteCtx.Provider>
      )}
    </AnimatePresence>
  );
}

function Toasts({ toasts, dismiss, raised }: { toasts: ToastItem[]; dismiss: (id: number) => void; raised: boolean }) {
  useT();
  return (
    <div className={`${s.toasts} ${raised ? s.toastsRaised : ''}`} aria-live="polite">
      <AnimatePresence>
        {toasts.map((x) => (
          <motion.div key={x.id} className={s.toast} initial={{ y: 40, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ y: 20, opacity: 0 }} layout>
            <span>{t(x.text)}</span>
            {x.action && (
              <button
                className={s.toastAction}
                onClick={() => {
                  x.action!.run();
                  dismiss(x.id);
                }}
              >
                {t(x.action.label)}
              </button>
            )}
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}

export function useNotifBadge() {
  return useNotifications().filter((n) => n.unread).length;
}
