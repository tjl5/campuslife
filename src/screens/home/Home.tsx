import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { events, student } from '../../data';
import { useNav, useRoute, useViewport } from '../../app/nav';
import { defaultFilters, isUpcoming, startOf, suggested } from '../../lib/events';
import { todayKey } from '../../lib/clock';
import { dayFull } from '../../lib/format';
import { t, useT } from '../../lib/i18n';
import { useStore } from '../../store/store';
import { logoUrl } from '../../ui/Icon';
import { Button, HScroll, SectionHeader, SlimSkeleton } from '../../ui/kit';
import { Page, PageHandle } from '../../ui/TopBar';
import { EventSlimCard, MyEventCard } from '../shared/EventCards';
import { SearchRow, TopicChips } from '../explore/Explore';
import s from './Home.module.css';

const PAGE = 10;

export function HomeScreen() {
  const { state } = useStore();
  const nav = useNav();
  const route = useRoute();
  const vp = useViewport();
  useT();
  const pageRef = useRef<PageHandle>(null);
  const myRef = useRef<HTMLDivElement>(null);
  const sentinel = useRef<HTMLDivElement>(null);
  const [exploreMode, setExploreMode] = useState(false);
  const [shown, setShown] = useState(route.params.toEnd ? 99 : 5);
  const [loadingMore, setLoadingMore] = useState(false);
  const [dot, setDot] = useState(0);

  const mine = useMemo(
    () =>
      route.params.empty
        ? []
        : events.filter((e) => state.regs[e.id]?.status === 'registered' && isUpcoming(e)).sort((a, b) => startOf(a).getTime() - startOf(b).getTime()),
    [state.regs, route.params.empty],
  );
  // Feed: suggestions first, then the rest of the upcoming events (Explore "For you").
  const feed = useMemo(() => {
    const sug = suggested(state);
    const rest = events.filter((e) => isUpcoming(e) && !sug.includes(e)).sort((a, b) => startOf(a).getTime() - startOf(b).getTime());
    return [...sug, ...rest];
  }, [state]);
  const visible = feed.slice(0, shown);
  const done = shown >= feed.length;

  // Home → Explore hand-off: when both the greeting and My events are fully out of view.
  useEffect(() => {
    const root = pageRef.current?.scrollEl();
    if (!root || vp.mode !== 'phone') return;
    const greeting = root.querySelector('[data-tour="greeting"]');
    const targets = [greeting, myRef.current].filter(Boolean) as Element[];
    const vis = new Map<Element, boolean>();
    const io = new IntersectionObserver(
      (entries) => {
        for (const en of entries) vis.set(en.target, en.isIntersecting);
        const anyVisible = targets.some((t) => vis.get(t) !== false);
        setExploreMode(!anyVisible);
      },
      { root, threshold: 0 },
    );
    targets.forEach((t) => io.observe(t));
    return () => io.disconnect();
  }, [vp.mode]);
  useEffect(() => {
    nav.setTabOverride(exploreMode ? 'X1' : null);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [exploreMode]);

  // Infinite feed with skeletons.
  useEffect(() => {
    const root = pageRef.current?.scrollEl();
    const el = sentinel.current;
    if (!root || !el || done) return;
    const io = new IntersectionObserver(
      ([en]) => {
        if (en.isIntersecting && !loadingMore) {
          setLoadingMore(true);
          window.setTimeout(() => {
            setShown((n) => n + PAGE);
            setLoadingMore(false);
          }, 800);
        }
      },
      { root, rootMargin: '0px 0px 120px 0px' },
    );
    io.observe(el);
    return () => io.disconnect();
  }, [done, loadingMore, shown]);

  // H3: jump to the end of the feed.
  useEffect(() => {
    if (!route.params.toEnd) return;
    const id = window.setTimeout(() => {
      const el = pageRef.current?.scrollEl();
      if (el) el.scrollTo({ top: el.scrollHeight, behavior: 'auto' });
    }, 80);
    return () => window.clearTimeout(id);
  }, [route.params.toEnd]);

  // Tapping Home while in Explore mode scrolls to the top (handled by Page) and restores Home.
  const goExplore = (topic: string) => nav.reset([{ key: 'x1-' + Date.now(), id: 'X1', params: { filters: { ...defaultFilters, topic } } }]);

  return (
    <Page
      ref={pageRef}
      large
      title={t('Hello, {name}', { name: student.firstName })}
      largeSub={dayFull(todayKey())}
      overlay={
        <AnimatePresence>
          {exploreMode && (
            <motion.div
              className={s.exploreHeader}
              initial={{ y: '-100%' }}
              animate={{ y: 0 }}
              exit={{ y: '-100%' }}
              transition={{ duration: 0.25, ease: [0.22, 1, 0.36, 1] }}
            >
              <SearchRow filters={defaultFilters} onSearch={() => nav.push('X2')} onFilter={() => nav.openSheet('X3')} />
              <TopicChips value="for-you" onChange={(tp) => tp !== 'for-you' && goExplore(tp)} />
            </motion.div>
          )}
        </AnimatePresence>
      }
    >
      <div ref={myRef} className={s.mySection} data-tour="my-events">
        <SectionHeader title={t('My events')} action={t('See all')} onAction={() => nav.tab('M1')} className={s.firstHead} />
        {mine.length === 0 ? (
          <button className={s.emptyCard} onClick={() => nav.tab('X1')}>
            <span className={s.bigPlus} aria-hidden>
              <svg width="64" height="64" viewBox="0 0 64 64">
                <path d="M32 6v52" stroke="#FF3A00" strokeWidth="9" strokeLinecap="round" />
                <path d="M6 32h52" stroke="#00BFFF" strokeWidth="9" strokeLinecap="round" />
                <circle cx="32" cy="32" r="5" fill="#AD54FF" />
              </svg>
            </span>
            <span className={s.emptyTitle}>No events yet.</span>
            <span className={s.emptyText}>Find your first one!</span>
          </button>
        ) : (
          <>
            <HScroll
              snap
              gap={12}
              className={s.carousel}
              onScroll={(el) => {
                const card = el.firstElementChild as HTMLElement | null;
                if (!card) return;
                setDot(Math.round(Math.abs(el.scrollLeft) / (card.offsetWidth + 12)));
              }}
            >
              {mine.map((e) => (
                <MyEventCard key={e.id} e={e} onOpen={() => nav.push('M3', { event: e.id })} />
              ))}
            </HScroll>
            {mine.length > 1 && vp.mode === 'phone' && (
              <div className={s.dots} aria-hidden>
                {mine.map((e, i) => (
                  <span key={e.id} className={i === Math.min(dot, mine.length - 1) ? s.dotOn : undefined} />
                ))}
              </div>
            )}
          </>
        )}
      </div>

      <SectionHeader title={t('Suggested for you')} sub={t('Based on your interests')} />
      <div className={s.feed} data-tour="feed">
        {visible.map((e, i) => (
          <EventSlimCard key={e.id} e={e} tour={i === 0 ? 'first-suggested' : undefined} />
        ))}
      </div>
      {!done && (
        <div ref={sentinel} className={s.loading} aria-label="Loading more events">
          <SlimSkeleton />
          <SlimSkeleton />
        </div>
      )}
      {done && (
        <div className={s.end}>
          <img src={logoUrl('logo-symbol')} alt="" width={44} />
          <h3>{t("You're all caught up 🎉")}</h3>
          <div className={s.endActions}>
            <Button onClick={() => goExplore('all')}>{t('Browse all events')}</Button>
            <Button variant="secondary" onClick={() => nav.push('P2')}>
              {t('Update your interests')}
            </Button>
          </div>
        </div>
      )}
    </Page>
  );
}
