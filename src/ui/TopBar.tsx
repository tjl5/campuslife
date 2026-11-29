import { AnimatePresence, motion } from 'motion/react';
import { forwardRef, ReactNode, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { useNav, useRoute, useViewport } from '../app/nav';
import { t, useT } from '../lib/i18n';
import { useNotifications } from '../lib/notifications';
import { Avatar } from './Avatar';
import { navIcon } from './Icon';
import { BackButton } from './kit';
import s from './TopBar.module.css';

export function BellButton() {
  const nav = useNav();
  const count = useNotifications().filter((n) => n.unread).length;
  const vp = useViewport();
  return (
    <button className={`${s.bell} glass`} aria-label={`${t('Notifications')}${count ? `, ${count} unread` : ''}`} onClick={() => nav.push('N1')} data-tour="bell">
      <img src={navIcon('notifications', false)} alt="" width={26} height={26} />
      {count > 0 && (vp.mode === 'web' ? <span className={s.badge}>{count}</span> : <span className={s.badgeDot} />)}
    </button>
  );
}

export interface PageHandle {
  scrollEl: () => HTMLDivElement | null;
  scrollTo: (top: number, smooth?: boolean) => void;
}

/**
 * Screen scaffold.
 * - `large`: main tab page with a large title, bell and profile photo; a compact title appears when scrolled.
 * - otherwise a pushed page with a glass back button and a centered title.
 */
export const Page = forwardRef<PageHandle, {
  title?: ReactNode;
  large?: boolean;
  largeSub?: ReactNode;
  children: ReactNode;
  right?: ReactNode;
  bottom?: ReactNode;
  overlay?: ReactNode;
  onScroll?: (el: HTMLDivElement) => void;
  back?: boolean;
  onBack?: () => void;
  noHeader?: boolean;
  bg?: 'grouped' | 'plain';
  className?: string;
  bodyClassName?: string;
  hideHeaderTitle?: boolean;
  floatingHeader?: boolean;
  headerExtra?: ReactNode;
  scrollTopOnSignal?: boolean;
}>(function Page(p, ref) {
  const nav = useNav();
  const vp = useViewport();
  const route = useRoute();
  const isDetail = nav.state.detail?.key === route.key;
  const onBack = p.onBack ?? (isDetail ? () => nav.setNav({ ...nav.state, detail: null }) : nav.pop);
  const scroller = useRef<HTMLDivElement>(null);
  const [scrolled, setScrolled] = useState(false);
  useT();
  useImperativeHandle(ref, () => ({
    scrollEl: () => scroller.current,
    scrollTo: (top, smooth = true) => scroller.current?.scrollTo({ top, behavior: smooth ? 'smooth' : 'auto' }),
  }));
  // Tapping the selected tab scrolls the page to the top.
  const sig = nav.scrollTopSignal;
  const firstSig = useRef(sig);
  useEffect(() => {
    if (p.large && sig !== firstSig.current) scroller.current?.scrollTo({ top: 0, behavior: 'smooth' });
  }, [sig, p.large]);

  const web = vp.mode === 'web';
  const showLargeHeader = p.large && !web;
  return (
    <div className={`${s.page} ${p.bg === 'grouped' ? s.grouped : ''} ${p.className ?? ''}`}>
      {!p.noHeader && !p.large && (
        <header className={`${s.navbar} ${scrolled || !p.floatingHeader ? s.navbarSolid : ''} ${p.floatingHeader ? s.floating : ''}`}>
          <div className={s.navSide}>{p.back !== false && <BackButton onClick={onBack} />}</div>
          <AnimatePresence>
            {(!p.floatingHeader || scrolled) && !p.hideHeaderTitle && (
              <motion.h1 className={s.navTitle} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
                {p.title}
              </motion.h1>
            )}
          </AnimatePresence>
          <div className={`${s.navSide} ${s.navRight}`}>{p.right}</div>
        </header>
      )}
      {showLargeHeader && (
        <AnimatePresence>
          {scrolled && (
            <motion.header className={s.compact} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              <span>{typeof p.title === 'string' ? p.title : t('Home')}</span>
            </motion.header>
          )}
        </AnimatePresence>
      )}
      <div
        ref={scroller}
        data-scroller
        className={`${s.scroll} ${p.large ? s.scrollLarge : ''} ${p.noHeader ? s.scrollNoHeader : ''} ${p.floatingHeader ? s.scrollFloating : ''} ${p.bottom ? s.hasBottom : ''} ${p.bodyClassName ?? ''}`}
        onScroll={(e) => {
          const el = e.currentTarget;
          const sc = el.scrollTop > (p.large ? 56 : p.floatingHeader ? 200 : 8);
          if (sc !== scrolled) setScrolled(sc);
          p.onScroll?.(el);
        }}
      >
        {showLargeHeader && (
          <div className={s.largeHead}>
            <div className={s.largeTitles} data-tour="greeting">
              <h1 className={`${s.largeTitle} ${typeof p.title === 'string' && p.title.length > 13 ? s.largeTitleLong : ''}`}>{p.title}</h1>
              {p.largeSub && <p className={s.largeSub}>{p.largeSub}</p>}
            </div>
            <div className={s.largeActions}>
              {p.right}
              <BellButton />
              <button className={s.avatarBtn} aria-label={t('My profile')} onClick={() => nav.push('P1')} data-tour="profile">
                <Avatar size={52} ring />
              </button>
            </div>
          </div>
        )}
        {p.large && web && p.largeSub && <p className={s.webSub}>{p.largeSub}</p>}
        {p.headerExtra}
        {p.children}
      </div>
      {p.bottom}
      {p.overlay}
    </div>
  );
});
