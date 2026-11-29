import { AnimatePresence, motion } from 'motion/react';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { CLEvent, eventById, events, shortVenue, student, topicInfo } from '../../data';
import { useNav, useRoute, useViewport } from '../../app/nav';
import { clashesWith, endOf, isPast, isUpcoming, startOf, weekBucket } from '../../lib/events';
import { addDays, bh, dayKey, now, todayKey, weekday } from '../../lib/clock';
import { countdown, dayShort, monthYear, relDay, time12, weekdayShort } from '../../lib/format';
import { downloadIcs, openMaps, share } from '../../lib/ics';
import { downloadCertificate } from '../../lib/certificate';
import { t, useT } from '../../lib/i18n';
import { cancel, setReminders } from '../../store/actions';
import type { MyEventsView, State } from '../../store/state';
import { useStore } from '../../store/store';
import { Icon } from '../../ui/Icon';
import { Button, Chip, EmptyState, EventCover, EventThumb, Group, Menu, MenuItem, QR, Row, Segmented, Sheet, Skeleton, Tag, Toggle } from '../../ui/kit';
import { Page } from '../../ui/TopBar';
import { useEventTitle, when } from '../shared/EventCards';
import type { Tag as TagT } from '../../lib/events';
import s from './MyEvents.module.css';

type TabId = 'upcoming' | 'past' | 'saved' | 'waitlist';

export function myLists(state: State) {
  const by = (a: CLEvent, b: CLEvent) => startOf(a).getTime() - startOf(b).getTime();
  const upcoming = events.filter((e) => ['registered', 'waitlist'].includes(state.regs[e.id]?.status ?? '') && isUpcoming(e)).sort(by);
  const past = events.filter((e) => ['attended', 'rated'].includes(state.regs[e.id]?.status ?? '') || (state.regs[e.id]?.status === 'registered' && isPast(e))).sort((a, b) => -by(a, b));
  const saved = events.filter((e) => state.saved.includes(e.id) && !state.regs[e.id] && isUpcoming(e)).sort(by);
  const waitlist = events.filter((e) => state.regs[e.id]?.status === 'waitlist').sort(by);
  return { upcoming, past, saved, waitlist };
}

export function rowTag(state: State, e: CLEvent): TagT | null {
  const r = state.regs[e.id];
  if (!r) return null;
  if (r.status === 'waitlist') return { text: `Waitlist #${r.position ?? 3}`, tone: 'purple' };
  if (r.status === 'attended') return { text: 'Attended ✓', tone: 'green' };
  if (r.status === 'rated') return { text: `You rated ${r.myRating ?? r.rating?.overall ?? 5}★`, tone: 'grey' };
  if (e.change) return { text: 'Changed', tone: 'orange' };
  if (clashesWith(state, e).length) return { text: 'Clash', tone: 'red' };
  const cd = countdown(startOf(e));
  if (e.date === todayKey()) return { text: cd.text, tone: cd.urgent ? 'orange' : 'green' };
  return { text: 'Registered', tone: 'green' };
}

const VIEWS: { id: MyEventsView; label: string; icon: string }[] = [
  { id: 'list', label: 'List', icon: 'list' },
  { id: 'cards', label: 'Cards', icon: 'cards' },
  { id: 'gallery', label: 'Gallery', icon: 'gallery' },
  { id: 'compact', label: 'Compact', icon: 'compact' },
  { id: 'calendar', label: 'Calendar', icon: 'calendar' },
];

/* ---------- M1 My Events ---------- */
export function MyEventsScreen() {
  const { state, update } = useStore();
  const nav = useNav();
  const route = useRoute();
  const vp = useViewport();
  useT();
  const lists = useMemo(() => myLists(state), [state]);
  const [tab, setTab] = useState<TabId>(route.params.tab ?? 'upcoming');
  const [menu, setMenu] = useState(false);
  const [loading, setLoading] = useState(!route.params.view && !route.params.tab);
  const view: MyEventsView = route.params.view ?? state.settings.myEventsView;
  useEffect(() => {
    if (!loading) return;
    const id = window.setTimeout(() => setLoading(false), 300);
    return () => window.clearTimeout(id);
  }, [loading]);

  const setView = (v: MyEventsView) => {
    update((x) => ({ ...x, settings: { ...x.settings, myEventsView: v } }));
    nav.setParams({ view: undefined });
    setMenu(false);
  };
  const items = lists[tab];
  const TABS: { id: TabId; label: string }[] = [
    { id: 'upcoming', label: 'Upcoming' },
    { id: 'past', label: 'Past' },
    { id: 'saved', label: 'Saved' },
    { id: 'waitlist', label: 'Waitlist' },
  ];

  return (
    <Page
      large
      title={t('My Events')}
      headerExtra={
        <>
          <div className={s.toolsRow}>
            <button className={s.ai} onClick={() => nav.push('M5')}>
              {t('Ask AI')} <Icon name="sparkle" size={18} />
            </button>
            <div style={{ position: 'relative' }}>
              <button className={s.viewBtn} onClick={() => setMenu(true)} aria-label={`View: ${view}`} aria-haspopup="menu">
                <Icon name={VIEWS.find((v) => v.id === view)?.icon ?? 'grid'} size={26} stroke={2.2} />
              </button>
              <Menu open={menu} onClose={() => setMenu(false)}>
                {VIEWS.map((v) => (
                  <MenuItem key={v.id} selected={view === v.id} icon={v.icon} onClick={() => setView(v.id)}>
                    {v.label}
                  </MenuItem>
                ))}
              </Menu>
            </div>
          </div>
          <div className={s.tabs} role="tablist">
            {TABS.map((tb) => (
              <button key={tb.id} role="tab" aria-selected={tab === tb.id} className={`${s.tab} ${tab === tb.id ? s.tabOn : ''}`} onClick={() => setTab(tb.id)}>
                {t(tb.label)} {lists[tb.id].length}
                {tab === tb.id && <motion.span layoutId={`mytab-${nav.instanceId}`} className={s.tabLine} />}
              </button>
            ))}
          </div>
        </>
      }
    >
      {loading ? (
        <div className={s.list}>
          {[0, 1, 2].map((i) => (
            <div key={i} className={s.skRow}>
              <Skeleton w={72} h={72} r={16} />
              <div style={{ flex: 1, display: 'grid', gap: 8 }}>
                <Skeleton w="70%" />
                <Skeleton w="50%" h={13} />
                <Skeleton w={90} h={22} r={11} />
              </div>
            </div>
          ))}
        </div>
      ) : view === 'calendar' ? (
        <CalendarView items={tab === 'upcoming' ? events.filter(isUpcoming) : items} initialDay={route.params.view === 'calendar' ? '2026-12-05' : undefined} />
      ) : items.length === 0 ? (
        <EmptyTab tab={tab} />
      ) : view === 'list' ? (
        <GroupedList items={items} tab={tab} />
      ) : view === 'cards' ? (
        <div className={`${s.cards} ${vp.mode !== 'phone' ? s.cardsGrid : ''}`}>
          {items.map((e) => (
            <BigCard key={e.id} e={e} tab={tab} />
          ))}
        </div>
      ) : view === 'gallery' ? (
        <div className={s.gallery}>
          {items.map((e) => (
            <button key={e.id} className={s.galleryItem} onClick={() => openItem(nav, state, e)}>
              <EventThumb e={e} size={400} radius={22} />
              <span className={s.galleryShade} />
              <span className={s.galleryText}>
                <strong>{e.title}</strong>
                <span>{when(e)}</span>
              </span>
            </button>
          ))}
        </div>
      ) : (
        <div className={s.compact}>
          {items.map((e) => (
            <button key={e.id} className={s.compactItem} onClick={() => openItem(nav, state, e)}>
              <EventThumb e={e} size={200} radius={18} />
              <strong>{e.title}</strong>
              <span>{dayShort(e.date)}</span>
            </button>
          ))}
        </div>
      )}
    </Page>
  );
}

function openItem(nav: ReturnType<typeof useNav>, state: State, e: CLEvent) {
  const r = state.regs[e.id];
  if (r?.status === 'registered' || r?.status === 'waitlist' || r?.status === 'attended') nav.openDetail('M3', { event: e.id });
  else nav.openDetail('E1', { event: e.id });
}

function EmptyTab({ tab }: { tab: TabId }) {
  const nav = useNav();
  const copy: Record<TabId, [string, string, string]> = {
    upcoming: ['🗓️', t('Nothing coming up.'), 'Find something fun this week.'],
    past: ['🕰️', 'No past events yet', 'Events you attend show up here with your certificates.'],
    saved: ['🔖', 'Nothing saved', 'Tap the bookmark on any event to keep it here.'],
    waitlist: ['⏳', 'No waitlists', "When an event is full, join its waitlist and we'll tell you when a spot opens."],
  };
  const [emoji, title, text] = copy[tab];
  return <EmptyState emoji={emoji} title={title} text={text} action={t('Explore events')} onAction={() => nav.tab('X1')} />;
}

function GroupedList({ items, tab }: { items: CLEvent[]; tab: TabId }) {
  const groups: { label: string; items: CLEvent[] }[] = [];
  for (const e of items) {
    const label = tab === 'past' ? new Intl.DateTimeFormat('en-GB', { month: 'long', year: 'numeric', timeZone: 'Asia/Bahrain' }).format(bh(e.date, '12:00')) : weekBucket(e.date < todayKey() ? todayKey() : e.date);
    const g = groups.find((x) => x.label === label);
    if (g) g.items.push(e);
    else groups.push({ label, items: [e] });
  }
  return (
    <div className={s.list}>
      {groups.map((g) => (
        <section key={g.label}>
          <h3 className={s.groupLabel}>{t(g.label)}</h3>
          {g.items.map((e) => (
            <MyRow key={e.id} e={e} tab={tab} />
          ))}
        </section>
      ))}
    </div>
  );
}

/** List row with swipe-left-to-cancel (pointer events, works with mouse drag). */
function MyRow({ e, tab }: { e: CLEvent; tab: TabId }) {
  const { state } = useStore();
  const nav = useNav();
  const title = useEventTitle();
  const tag = rowTag(state, e);
  const r = state.regs[e.id];
  const swipeable = tab === 'upcoming' && r?.status === 'registered';
  const [x, setX] = useState(0);
  const start = useRef<{ x: number; y: number; base: number; moved: boolean; locked?: 'x' | 'y' } | null>(null);
  const W = 96;
  const rtl = state.settings.language === 'ar';
  const dirSign = rtl ? -1 : 1;

  const onDown = (ev: React.PointerEvent) => {
    if (!swipeable) return;
    start.current = { x: ev.clientX, y: ev.clientY, base: x, moved: false };
  };
  const onMove = (ev: React.PointerEvent) => {
    const st = start.current;
    if (!st) return;
    const dx = (ev.clientX - st.x) * dirSign;
    const dy = ev.clientY - st.y;
    if (!st.locked) {
      if (Math.abs(dx) > 8) {
        st.locked = 'x';
        (ev.currentTarget as HTMLElement).setPointerCapture(ev.pointerId);
      } else if (Math.abs(dy) > 8) st.locked = 'y';
    }
    if (st.locked === 'x') {
      st.moved = true;
      setX(Math.max(-W * 1.6, Math.min(0, st.base + dx)));
    }
  };
  const onUp = () => {
    const st = start.current;
    start.current = null;
    if (!st) return;
    if (st.locked === 'x') setX(x < -W * 1.3 ? -W : x < -W / 2 ? -W : 0);
    if (x < -W * 1.3) nav.openSheet('M4', { event: e.id });
  };
  const click = () => {
    if (start.current?.moved) return;
    if (x !== 0) return setX(0);
    openItem(nav, state, e);
  };

  return (
    <div className={s.rowWrap}>
      {swipeable && (
        <button className={s.swipeCancel} style={{ width: Math.max(W, -x) }} onClick={() => { setX(0); nav.openSheet('M4', { event: e.id }); }} aria-label={`Cancel registration for ${e.title}`} tabIndex={x === 0 ? -1 : 0}>
          {t('Cancel')}
        </button>
      )}
      <div
        className={s.row}
        style={{ transform: `translateX(${x * dirSign}px)`, transition: start.current ? 'none' : 'transform 250ms cubic-bezier(.22,1,.36,1)', touchAction: 'pan-y' }}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={onUp}
      >
        <button className={s.rowMain} onClick={click} aria-label={`${e.title}, ${when(e)}${tag ? ', ' + tag.text : ''}`}>
          <EventThumb e={e} size={72} radius={16} />
          <span className={s.rowText}>
            <span className={s.rowTitle}>{title(e)}</span>
            <span className={s.rowMeta}>
              {when(e)} · {shortVenue(e.venue)}
            </span>
            <span className={s.rowTags}>{tag && <Tag tag={tag} />}</span>
          </span>
        </button>
        <RowActions e={e} tab={tab} />
      </div>
    </div>
  );
}

function RowActions({ e, tab }: { e: CLEvent; tab: TabId }) {
  const { state } = useStore();
  const nav = useNav();
  const r = state.regs[e.id];
  if (tab === 'past') {
    return (
      <span className={s.rowBtns}>
        {r?.status === 'attended' && (
          <Button size="sm" onClick={() => nav.push('F1', { event: e.id })}>
            {t('Rate')}
          </Button>
        )}
        {(r?.status === 'attended' || r?.status === 'rated') && e.perks.includes('certificate') && (
          <Button size="sm" variant="secondary" onClick={() => { downloadCertificate(e); nav.toast({ text: 'Certificate downloaded' }); }}>
            {t('Certificate')}
          </Button>
        )}
      </span>
    );
  }
  if (tab === 'saved')
    return (
      <span className={s.rowBtns}>
        <Button size="sm" onClick={() => nav.push('E1', { event: e.id })}>
          {t('Register')}
        </Button>
      </span>
    );
  return null;
}

function BigCard({ e, tab }: { e: CLEvent; tab: TabId }) {
  const { state } = useStore();
  const nav = useNav();
  const title = useEventTitle();
  const tag = rowTag(state, e);
  return (
    <div className={s.bigCard}>
      <button className={s.bigMain} onClick={() => openItem(nav, state, e)}>
        <EventCover e={e} />
        <span className={s.bigBody}>
          <span className={s.bigTitle}>{title(e)}</span>
          <span className={s.rowMeta}>
            <Icon name="calendar" size={15} /> {when(e)}
          </span>
          <span className={s.rowMeta}>
            <Icon name="pin" size={15} /> {shortVenue(e.venue)}
          </span>
          {tag && (
            <span className={s.rowTags}>
              <Tag tag={tag} />
            </span>
          )}
        </span>
      </button>
      <div className={s.bigActions}>
        <RowActions e={e} tab={tab} />
      </div>
    </div>
  );
}

/* ---------- Calendar (Month / Week) ---------- */
function CalendarView({ items, initialDay }: { items: CLEvent[]; initialDay?: string }) {
  const { state } = useStore();
  const nav = useNav();
  const [mode, setMode] = useState<'month' | 'week'>('month');
  const [sel, setSel] = useState(initialDay ?? todayKey());
  const [month, setMonth] = useState((initialDay ?? todayKey()).slice(0, 7));
  const ws = state.settings.weekStart;
  const mine = (e: CLEvent) => !!state.regs[e.id] || state.saved.includes(e.id);
  const onDay = (k: string) => items.filter((e) => e.date <= k && (e.endDate ?? e.date) >= k);
  const dayList = onDay(sel).sort((a, b) => Number(mine(b)) - Number(mine(a)) || startOf(a).getTime() - startOf(b).getTime());
  const clashCount = dayList.filter((e) => state.regs[e.id]?.status === 'registered' && clashesWith(state, e).length).length / 2;

  const first = `${month}-01`;
  const lead = (weekday(first) - ws + 7) % 7;
  const daysIn = new Date(Date.UTC(Number(month.slice(0, 4)), Number(month.slice(5, 7)), 0)).getUTCDate();
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: daysIn }, (_, i) => `${month}-${String(i + 1).padStart(2, '0')}`)];
  const shiftMonth = (n: number) => {
    const d = bh(first, '12:00');
    d.setUTCMonth(d.getUTCMonth() + n);
    setMonth(dayKey(d).slice(0, 7));
  };
  const weekStartKey = addDays(sel, -((weekday(sel) - ws + 7) % 7));
  const weekDays = Array.from({ length: 7 }, (_, i) => addDays(weekStartKey, i));

  return (
    <div className={s.cal}>
      <Segmented
        label="Calendar mode"
        value={mode}
        onChange={setMode}
        options={[
          { id: 'month', label: 'Month' },
          { id: 'week', label: 'Week' },
        ]}
      />
      {mode === 'month' ? (
        <>
          <div className={s.calHead}>
            <h3>{monthYear(first)}</h3>
            <div>
              <button onClick={() => shiftMonth(-1)} aria-label="Previous month">
                <Icon name="back" size={20} />
              </button>
              <button onClick={() => shiftMonth(1)} aria-label="Next month">
                <Icon name="forward" size={20} />
              </button>
            </div>
          </div>
          <div className={s.grid7}>
            {Array.from({ length: 7 }, (_, i) => (
              <span key={i} className={s.wd}>
                {weekdayShort((i + ws) % 7).slice(0, 1)}
              </span>
            ))}
            {cells.map((k, i) =>
              k ? (
                <button key={k} data-pitch={`day-${k}`} className={`${s.day} ${k === sel ? s.daySel : ''} ${k === todayKey() ? s.today : ''}`} onClick={() => setSel(k)} aria-label={`${dayShort(k)}, ${onDay(k).length} events`} aria-pressed={k === sel}>
                  <span className={s.dayNum}>{Number(k.slice(8))}</span>
                  <span className={s.dots}>
                    {onDay(k)
                      .slice(0, 3)
                      .map((e) => (
                        <span key={e.id} style={{ background: topicInfo(e.topic).color }} />
                      ))}
                  </span>
                </button>
              ) : (
                <span key={'e' + i} />
              ),
            )}
          </div>
        </>
      ) : (
        <WeekView days={weekDays} items={items} sel={sel} setSel={setSel} />
      )}
      <div className={s.dayHead}>
        {dayShort(sel).toUpperCase()} · {dayList.length} EVENT{dayList.length === 1 ? '' : 'S'}
        {clashCount >= 1 ? ` · ${Math.round(clashCount)} CLASH` : ''}
      </div>
      {dayList.length === 0 ? (
        <p className={s.noDay}>Nothing on this day.</p>
      ) : (
        dayList.map((e) => {
          const tag = rowTag(state, e);
          return (
            <button key={e.id} className={s.calRow} onClick={() => openItem(nav, state, e)}>
              <EventThumb e={e} size={64} radius={14} />
              <span className={s.rowText}>
                <span className={s.rowTitle}>{e.title}</span>
                <span className={s.rowMeta}>
                  {time12(e.start)} · {shortVenue(e.venue)}
                </span>
                <span className={s.rowTags}>{tag ? <Tag tag={tag} /> : <Tag tone="grey">Not registered</Tag>}</span>
              </span>
            </button>
          );
        })
      )}
    </div>
  );
}

function WeekView({ days, items, sel, setSel }: { days: string[]; items: CLEvent[]; sel: string; setSel: (k: string) => void }) {
  const { state } = useStore();
  const nav = useNav();
  const H0 = 7;
  const H1 = 22;
  const PX = 34;
  const blocks = (k: string) => {
    const list = items.filter((e) => e.date <= k && (e.endDate ?? e.date) >= k);
    return list.map((e, i) => {
      const multi = e.endDate && e.endDate !== e.date;
      const st = multi && e.date !== k ? '08:00' : e.start;
      const en = multi && (e.endDate ?? e.date) !== k ? '20:00' : e.end;
      const [sh, sm] = st.split(':').map(Number);
      const [eh, em] = en.split(':').map(Number);
      const top = (sh + sm / 60 - H0) * PX;
      const height = Math.max(22, (eh + em / 60 - sh - sm / 60) * PX);
      const overl = list.filter((o) => o !== e && o.start < en && st < o.end);
      return { e, top, height, col: overl.length ? list.indexOf(e) % 2 : 0, cols: overl.length ? 2 : 1, clash: overl.length > 0 && !!state.regs[e.id] && overl.some((o) => state.regs[o.id]) };
    });
  };
  return (
    <div className={s.week}>
      <div className={s.weekHead}>
        <span />
        {days.map((k) => (
          <button key={k} className={`${s.weekDay} ${k === sel ? s.daySel : ''}`} onClick={() => setSel(k)}>
            <span>{weekdayShort(weekday(k)).slice(0, 1)}</span>
            <strong>{Number(k.slice(8))}</strong>
          </button>
        ))}
      </div>
      <div className={s.weekBody} style={{ height: (H1 - H0) * PX }}>
        <div className={s.hours}>
          {Array.from({ length: H1 - H0 }, (_, i) => (
            <span key={i} style={{ top: i * PX }}>
              {((H0 + i) % 12 || 12) + ((H0 + i) < 12 ? 'a' : 'p')}
            </span>
          ))}
        </div>
        {days.map((k) => (
          <div key={k} className={s.weekCol}>
            {Array.from({ length: H1 - H0 }, (_, i) => (
              <span key={i} className={s.hourLine} style={{ top: i * PX }} />
            ))}
            {blocks(k).map((b) => (
              <button
                key={b.e.id}
                className={`${s.block} ${b.clash ? s.blockClash : ''} ${state.regs[b.e.id] ? '' : s.blockOther}`}
                style={{ top: b.top, height: b.height, left: `${(b.col / b.cols) * 100}%`, width: `${100 / b.cols}%`, background: topicInfo(b.e.topic).color }}
                onClick={() => openItem(nav, state, b.e)}
                title={`${b.e.title} ${time12(b.e.start)}–${time12(b.e.end)}`}
              >
                {b.e.title}
              </button>
            ))}
          </div>
        ))}
      </div>
      <p className={s.weekNote}>
        <span className={s.legendClash} /> Red outline = clash between your registered events
      </p>
    </div>
  );
}

/* ---------- M3 My ticket ---------- */
export function TicketScreen() {
  const route = useRoute();
  const nav = useNav();
  const { state, update } = useStore();
  const title = useEventTitle();
  useT();
  const e = eventById(route.params.event) ?? events[4];
  const r = state.regs[e.id];
  const [remOpen, setRemOpen] = useState(false);
  const [bright, setBright] = useState(true);
  useEffect(() => {
    const id = window.setTimeout(() => setBright(false), 900);
    return () => window.clearTimeout(id);
  }, []);
  const cd = countdown(startOf(e));
  const past = isPast(e);
  const rem = r?.reminders ?? { day: true, hour: true };
  const fmt = (v: string) => (/^\d\d:\d\d$/.test(v) ? time12(v) : v);

  return (
    <Page title={t('My ticket')}>
      <div className={s.ticket}>
        {r?.status === 'waitlist' ? (
          <div className={s.waitBox}>
            <span>#{r.position ?? 3}</span>
            <p>You're on the waitlist. Your QR ticket appears here if a spot opens.</p>
          </div>
        ) : (
          <div className={`${s.qrWrap} ${bright ? s.bright : ''}`}>
            <QR value={`CAMPUSLIFE|${e.id}|${student.studentId}`} size={190} />
            {r?.status === 'attended' || r?.status === 'rated' ? <span className={s.checkedIn}>Checked in ✓</span> : null}
          </div>
        )}
        {r?.status !== 'waitlist' && <p className={s.door}>{t('Show this at the door')}</p>}
        <h1 className={s.tTitle}>{title(e)}</h1>
        <p className={s.tMeta}>
          {dayShort(e.date)} · {time12(e.start)} · {shortVenue(e.venue)}
          {!past && ` · ${t(cd.text)}`}
        </p>
        {e.change && r?.status === 'registered' && (
          <div className={s.changeBanner}>
            {e.change.field === 'start' ? 'Time' : 'Venue'} changed: now {fmt(e.change.to)} (was {fmt(e.change.from)})
          </div>
        )}
        {r?.status === 'registered' && clashesWith(state, e).length > 0 && (
          <div className={`${s.changeBanner} ${s.clashBanner}`}>Clashes with {clashesWith(state, e).map((c) => c.title).join(', ')}</div>
        )}
        <div className={s.actionsRow}>
          <ActionCircle icon="calendar" label="Calendar" onClick={() => { downloadIcs(e); nav.toast({ text: 'Added to your calendar' }); }} />
          <ActionCircle icon="pin" label="Directions" onClick={() => openMaps(e.venue)} />
          <ActionCircle icon="shareUp" label="Share" onClick={async () => { const res = await share(e.title, `${e.title} · ${dayShort(e.date)}`); if (res === 'copied') nav.toast({ text: 'Link copied' }); }} />
          <ActionCircle icon="bell" label="Reminders" onClick={() => setRemOpen(true)} />
        </div>
        <Button variant="secondary" onClick={() => nav.push('E1', { event: e.id })} style={{ marginTop: 8 }}>
          {t('Event details')}
        </Button>
        {r?.status === 'attended' && (
          <Button onClick={() => nav.push('F1', { event: e.id })} style={{ marginTop: 10 }}>
            {t('Rate this event')}
          </Button>
        )}
        {r?.status === 'registered' && !past && (
          <button className={s.cancelLink} onClick={() => nav.openSheet('M4', { event: e.id })}>
            {t('Cancel registration')}
          </button>
        )}
        {r?.status === 'waitlist' && (
          <button
            className={s.cancelLink}
            onClick={() => {
              const undo = cancel(update, state, e.id);
              nav.pop();
              nav.toast({ text: 'You left the waitlist', action: { label: 'Undo', run: undo } });
            }}
          >
            Leave waitlist
          </button>
        )}
      </div>
      <AnimatePresence>
        {remOpen && (
          <Sheet onClose={() => setRemOpen(false)} title="Reminders">
            <Group>
              <Row label="1 day before" right={<Toggle on={rem.day} onChange={(v) => setReminders(update, e.id, { ...rem, day: v })} label="1 day before" />} />
              <Row label="1 hour before" right={<Toggle on={rem.hour} onChange={(v) => setReminders(update, e.id, { ...rem, hour: v })} label="1 hour before" />} />
            </Group>
            <Button full onClick={() => { setRemOpen(false); nav.toast({ text: 'Reminders updated' }); }}>
              {t('Done')}
            </Button>
          </Sheet>
        )}
      </AnimatePresence>
    </Page>
  );
}
function ActionCircle({ icon, label, onClick }: { icon: string; label: string; onClick: () => void }) {
  return (
    <button className={s.actionCircle} onClick={onClick}>
      <span>
        <Icon name={icon} size={26} stroke={1.8} />
      </span>
      {label}
    </button>
  );
}

/* ---------- M4 Cancel registration ---------- */
export function CancelSheet() {
  const route = useRoute();
  const nav = useNav();
  const { state, update } = useStore();
  const e = eventById(route.params.event) ?? events[5];
  const [reason, setReason] = useState<string | null>(route.params.event ? null : 'Schedule clash');
  const soon = startOf(e).getTime() - now().getTime() < 2 * 3600000 && startOf(e).getTime() > now().getTime();
  const confirm = () => {
    const undo = cancel(update, state, e.id);
    nav.closeSheet();
    const top = nav.state.stack[nav.state.stack.length - 1];
    if (top.id === 'M3' || top.id === 'E1') nav.pop();
    nav.toast({ text: 'Registration cancelled', action: { label: 'Undo', run: undo }, duration: 5000 });
  };
  const article = /^(Campus |Blood |Beach |Startup |Youth |Field )/.test(e.titleFull) ? 'the ' : '';
  return (
    <Sheet onClose={nav.closeSheet} label="Cancel registration">
      <h2 className={s.cTitle}>
        Cancel your spot at {article}
        {e.title}?
      </h2>
      <p className={s.cText}>Your seat will go to the next person on the waitlist.</p>
      {soon && (
        <div className={s.soon}>
          <Icon name="warning" size={18} /> This event starts soon. Organizers count on attendees.
        </div>
      )}
      <div className={s.reasons} role="radiogroup" aria-label="Reason (optional)">
        {['Schedule clash', 'Not interested', 'By mistake', 'Other'].map((x) => (
          <Chip key={x} selected={reason === x} onClick={() => setReason(reason === x ? null : x)}>
            {x}
          </Chip>
        ))}
      </div>
      <div className={s.cActions}>
        <Button variant="danger" full size="lg" onClick={confirm}>
          {t('Cancel registration')}
        </Button>
        <Button variant="secondary" full size="lg" onClick={nav.closeSheet}>
          {t('Keep my spot')}
        </Button>
      </div>
    </Sheet>
  );
}
export type { ReactNode };
