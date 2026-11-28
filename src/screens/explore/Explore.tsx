import { AnimatePresence, motion } from 'motion/react';
import { ReactNode, useEffect, useMemo, useState } from 'react';
import { BUILDINGS, clubs, events, ORGANIZERS, TOPICS, TYPES, Topic } from '../../data';
import { useNav, useRoute, useViewport } from '../../app/nav';
import {
  advancedCount, applyFilters, AUDIENCE_OPTIONS, DATE_LABEL, DatePreset, defaultFilters, DURATION_LABEL, Duration,
  filterParts, Filters, PERK_LABEL, SORT_LABEL, TIME_LABEL, TimeOfDay, weekBucket,
} from '../../lib/events';
import { todayKey, addDays } from '../../lib/clock';
import { t, useT } from '../../lib/i18n';
import { useStore } from '../../store/store';
import { Icon } from '../../ui/Icon';
import { Button, Chip, CircleButton, EmptyState, HScroll, Menu, MenuItem, Sheet, SlimSkeleton, Toggle, kit } from '../../ui/kit';
import { Page } from '../../ui/TopBar';
import { EventSlimCard } from '../shared/EventCards';
import s from './Explore.module.css';
import { Perk, EventType } from '../../data';

export const PRESET_NONE: Partial<Filters> = { topic: 'arts', openSeats: true, date: 'week' };

/** Filters live in the X1 route params so the X3 sheet and back navigation keep them. */
export function useExploreFilters(): [Filters, (f: Filters) => void] {
  const route = useRoute();
  const nav = useNav();
  const base: Filters = {
    ...defaultFilters,
    ...(route.params.preset === 'none' ? PRESET_NONE : {}),
    ...(route.params.topic ? { topic: route.params.topic } : {}),
    ...(route.params.filters ?? {}),
  };
  return [base, (f) => nav.setParams({ filters: f, preset: undefined, topic: undefined })];
}

/* ---------- shared controls (also used by the Home → Explore hand-off header) ---------- */
export function SearchRow({ filters, onSearch, onFilter, query }: { filters: Filters; onSearch: () => void; onFilter: () => void; query?: string }) {
  useT();
  const n = advancedCount(filters);
  return (
    <div className={s.searchRow}>
      <button className={`${s.search} glass`} onClick={onSearch} data-tour="search">
        <Icon name="search" size={22} />
        <span className={query ? s.query : undefined}>{query || t('Search events, clubs, places')}</span>
      </button>
      <CircleButton icon="filter" label={`${t('Filters')}${n ? `, ${n} on` : ''}`} size={52} onClick={onFilter} data-tour="filter">
        <Icon name="filter" size={24} />
        {n > 0 && <span className={s.filterBadge}>{n}</span>}
      </CircleButton>
    </div>
  );
}

export function TopicChips({ value, onChange }: { value: Filters['topic']; onChange: (t: Filters['topic']) => void }) {
  useT();
  return (
    <HScroll className={s.chips}>
      <Chip selected={value === 'for-you'} onClick={() => onChange('for-you')}>
        {t('For you')}
      </Chip>
      <Chip selected={value === 'all'} onClick={() => onChange('all')}>
        {t('All')}
      </Chip>
      {TOPICS.map((tp) => (
        <Chip key={tp.id} selected={value === tp.id} onClick={() => onChange(tp.id)}>
          {t(tp.short)}
        </Chip>
      ))}
    </HScroll>
  );
}

function QuickChips({ f, set }: { f: Filters; set: (f: Filters) => void }) {
  const [dateOpen, setDateOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  useT();
  return (
    <>
      <HScroll className={s.chips} style={{ overflow: dateOpen ? 'visible' : undefined }}>
        <div className={s.menuAnchor} data-tour="quick">
          <Chip selected={f.date !== 'any'} dropdown onClick={() => setDateOpen((o) => !o)} aria-haspopup="menu" aria-expanded={dateOpen}>
            {f.date === 'custom' && f.from ? `${f.from.slice(8)}/${f.from.slice(5, 7)} – ${f.to?.slice(8)}/${f.to?.slice(5, 7)}` : t(DATE_LABEL[f.date])}
          </Chip>
        </div>
        <Chip selected={f.openSeats} onClick={() => set({ ...f, openSeats: !f.openSeats })}>
          {t('Open seats')}
        </Chip>
        <Chip selected={f.fitsSchedule} onClick={() => set({ ...f, fitsSchedule: !f.fitsSchedule })}>
          {t('Fits my schedule')}
        </Chip>
      </HScroll>
      <div className={s.dateMenuHost}>
        <Menu open={dateOpen} onClose={() => setDateOpen(false)} align="start">
          {(Object.keys(DATE_LABEL) as DatePreset[]).map((d) => (
            <MenuItem
              key={d}
              selected={f.date === d}
              onClick={() => {
                setDateOpen(false);
                if (d === 'custom') setCustom(true);
                else set({ ...f, date: d });
              }}
            >
              {t(DATE_LABEL[d])}
            </MenuItem>
          ))}
        </Menu>
      </div>
      <AnimatePresence>{custom && <CustomRange f={f} set={set} onClose={() => setCustom(false)} />}</AnimatePresence>
    </>
  );
}

function CustomRange({ f, set, onClose }: { f: Filters; set: (f: Filters) => void; onClose: () => void }) {
  const [from, setFrom] = useState(f.from ?? todayKey());
  const [to, setTo] = useState(f.to ?? addDays(todayKey(), 7));
  return (
    <Sheet onClose={onClose} title="Custom range" footer={<Button full onClick={() => { set({ ...f, date: 'custom', from, to: to < from ? from : to }); onClose(); }}>Apply</Button>}>
      <div className={s.rangeRow}>
        <label>
          From
          <input type="date" value={from} min={todayKey()} onChange={(e) => setFrom(e.target.value)} />
        </label>
        <label>
          To
          <input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} />
        </label>
      </div>
    </Sheet>
  );
}

function ActiveFilterChips({ f, set }: { f: Filters; set: (f: Filters) => void }) {
  const { state } = useStore();
  const parts = filterParts(state, f).filter((p) => p.advanced);
  if (!parts.length) return null;
  return (
    <HScroll className={s.chips}>
      {parts.map((p) => (
        <Chip key={p.key} size="sm" selected onRemove={() => set(p.remove(f))} aria-label={`Remove filter ${p.label}`}>
          {p.label}
        </Chip>
      ))}
      <button className={s.clearAll} onClick={() => set({ ...defaultFilters, topic: f.topic, query: f.query })}>
        {t('Clear all')}
      </button>
    </HScroll>
  );
}

/** Group results like the hi-fi: Today, Tomorrow, This week, Next week, then by month. */
export function groupResults<T extends { date: string }>(list: T[]) {
  const today = todayKey();
  const groups: { label: string; items: T[] }[] = [];
  for (const e of list) {
    const label = e.date <= today ? 'Today' : e.date === addDays(today, 1) ? 'Tomorrow' : weekBucket(e.date);
    const g = groups.find((x) => x.label === label);
    if (g) g.items.push(e);
    else groups.push({ label, items: [e] });
  }
  return groups;
}

/* ---------- X1 Explore ---------- */
export function ExploreScreen() {
  const { state } = useStore();
  const nav = useNav();
  const route = useRoute();
  const vp = useViewport();
  const [f, set] = useExploreFilters();
  const [sortOpen, setSortOpen] = useState(false);
  const [loading, setLoading] = useState(!route.params.preset && !route.params.filters);
  useT();
  useEffect(() => {
    if (!loading) return;
    const id = window.setTimeout(() => setLoading(false), 350);
    return () => window.clearTimeout(id);
  }, [loading]);

  const results = useMemo(() => applyFilters(state, f), [state, f]);
  const groups = groupResults(results);
  const pickId = results.find((e) => !state.regs[e.id])?.id;

  return (
    <Page
      large
      title={t('Explore')}
      headerExtra={
        <div className={s.controls}>
          <SearchRow filters={f} query={f.query} onSearch={() => nav.push('X2', { query: f.query })} onFilter={() => nav.openSheet('X3')} />
          <TopicChips value={f.topic} onChange={(tp) => set({ ...f, topic: tp })} />
          <QuickChips f={f} set={set} />
          <ActiveFilterChips f={f} set={set} />
          {f.query && (
            <div className={s.queryRow}>
              <span>
                Results for <b>“{f.query}”</b>
              </span>
              <button onClick={() => set({ ...f, query: '' })}>{t('Clear')}</button>
            </div>
          )}
        </div>
      }
    >
      {results.length > 0 || loading ? (
        <>
          <div className={s.resultsHead}>
            <span className={s.count}>{loading ? ' ' : t('{n} events', { n: results.length })}</span>
            <div className={s.menuAnchor}>
              <button className={s.sort} onClick={() => setSortOpen(true)} aria-haspopup="menu">
                {t('Sort: {s}', { s: t(SORT_LABEL[f.sort]) })} <Icon name="chevronDown" size={14} stroke={2.6} />
              </button>
              <Menu open={sortOpen} onClose={() => setSortOpen(false)}>
                {(Object.keys(SORT_LABEL) as Filters['sort'][]).map((k) => (
                  <MenuItem key={k} selected={f.sort === k} onClick={() => { set({ ...f, sort: k }); setSortOpen(false); }}>
                    {t(SORT_LABEL[k])}
                  </MenuItem>
                ))}
              </Menu>
            </div>
          </div>
          {loading ? (
            <>
              <SlimSkeleton />
              <SlimSkeleton />
              <SlimSkeleton />
              <SlimSkeleton />
            </>
          ) : f.sort === 'soonest' ? (
            <div className={vp.mode === 'web' ? s.grid : undefined}>
              {groups.map((g) => (
                <section key={g.label} className={s.group}>
                  <h3 className={s.groupLabel}>{t(g.label)}</h3>
                  <div className={s.groupItems}>
                    {g.items.map((e, i) => (
                      <EventSlimCard key={e.id} e={e} tour={e.id === pickId ? 'tour-pick' : i === 0 && g === groups[0] ? 'first-result' : undefined} />
                    ))}
                  </div>
                </section>
              ))}
            </div>
          ) : (
            <div className={`${s.groupItems} ${vp.mode === 'web' ? s.gridItems : ''}`}>
              {results.map((e) => (
                <EventSlimCard key={e.id} e={e} />
              ))}
            </div>
          )}
        </>
      ) : (
        <NoResults f={f} set={set} />
      )}
    </Page>
  );
}

/* ---------- X4 No results ---------- */
function NoResults({ f, set }: { f: Filters; set: (f: Filters) => void }) {
  const { state } = useStore();
  const parts = filterParts(state, f);
  const suggestions = parts
    .map((p) => {
      const next = p.remove(f);
      return { p, next, n: applyFilters(state, next).length };
    })
    .filter((x) => x.n > 0)
    .sort((a, b) => b.n - a.n)
    .slice(0, 4);
  const label = (key: string, l: string) => {
    if (key === 'openSeats') return 'Turn off Open seats';
    if (key === 'fits') return 'Turn off Fits my schedule';
    if (key === 'date') return 'Any date';
    if (key === 'topic') return 'All topics';
    if (key === 'query') return 'Clear the search';
    return `Remove “${l}”`;
  };
  return (
    <div className={s.noResults}>
      <svg width="120" height="96" viewBox="0 0 120 96" aria-hidden>
        <circle cx="52" cy="44" r="30" fill="none" stroke="var(--sep)" strokeWidth="8" />
        <path d="M74 66l22 22" stroke="var(--sep)" strokeWidth="10" strokeLinecap="round" />
        <path d="M40 36l24 16M64 36L40 52" stroke="#AD54FF" strokeWidth="5" strokeLinecap="round" />
        <circle cx="100" cy="18" r="5" fill="#00BFFF" />
        <circle cx="14" cy="80" r="4" fill="#00D37C" />
        <circle cx="108" cy="52" r="3" fill="#FF3A00" />
      </svg>
      <h3>No events match these filters.</h3>
      <p>Try one of these:</p>
      <div className={s.suggestions}>
        {suggestions.map(({ p, next, n }) => (
          <button key={p.key} className={`${s.suggestion} glass`} onClick={() => set(next)}>
            <span>{label(p.key, p.label)}</span>
            <span className={s.sugCount}>
              {n} event{n === 1 ? '' : 's'}
            </span>
          </button>
        ))}
      </div>
      <button className={s.clearLink} onClick={() => set({ ...defaultFilters, topic: 'all' })}>
        Clear all filters
      </button>
    </div>
  );
}

/* ---------- X2 Search ---------- */
const TRENDING = ['Career fair', 'Hackathon', 'Football', 'Volunteering', 'Robotics'];
const PLACES = Array.from(new Set(events.map((e) => e.venue.split('(')[0].trim())));

function Bold({ text, q }: { text: string; q: string }) {
  const i = text.toLowerCase().indexOf(q.toLowerCase());
  if (!q || i < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, i)}
      <b>{text.slice(i, i + q.length)}</b>
      {text.slice(i + q.length)}
    </>
  );
}

export function SearchScreen() {
  const nav = useNav();
  const route = useRoute();
  const { state, update } = useStore();
  const [q, setQ] = useState<string>(route.params.query ?? route.params.demoQuery ?? '');
  useT();
  const n = q.trim().toLowerCase();
  const evs = n ? events.filter((e) => [e.title, e.titleFull, e.shortDescription, e.organizer, e.type, e.topic].join(' ').toLowerCase().includes(n)).slice(0, 5) : [];
  const cls = n ? clubs.filter((c) => [c.name, c.category, c.description].join(' ').toLowerCase().includes(n)).slice(0, 3) : [];
  const places = n ? PLACES.filter((p) => p.toLowerCase().includes(n)).slice(0, 3) : [];

  const submit = (term: string) => {
    const v = term.trim();
    if (!v) return;
    update((s) => ({ ...s, recentSearches: [v, ...s.recentSearches.filter((x) => x.toLowerCase() !== v.toLowerCase())].slice(0, 8) }));
    const stack = nav.state.stack;
    const x1 = stack.findIndex((r) => r.id === 'X1');
    if (x1 >= 0) {
      const base = stack[x1];
      const filters = { ...defaultFilters, ...(base.params.filters ?? {}), query: v, topic: 'all' as const };
      nav.reset([...stack.slice(0, x1), { ...base, params: { ...base.params, filters, preset: undefined } }]);
    } else nav.reset([{ key: 'x1-' + Date.now(), id: 'X1', params: { filters: { ...defaultFilters, query: v, topic: 'all' } } }]);
  };

  return (
    <div className={s.searchPage}>
      <div className={s.searchHead}>
        <div className={`${s.search} ${s.searchActive} glass`}>
          <Icon name="search" size={20} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && submit(q)}
            placeholder={t('Search events, clubs, places')}
            aria-label={t('Search events, clubs, places')}
            enterKeyHint="search"
          />
          {q && (
            <button onClick={() => setQ('')} aria-label="Clear search" className={s.clearQ}>
              <Icon name="close" size={14} stroke={3} />
            </button>
          )}
        </div>
        <button className={s.cancel} onClick={nav.pop}>
          {t('Cancel')}
        </button>
      </div>
      <div className={s.searchBody}>
        {!n ? (
          <>
            {state.recentSearches.length > 0 && (
              <section>
                <h3 className={s.searchSection}>Recent searches</h3>
                {state.recentSearches.map((r) => (
                  <div key={r} className={s.recent}>
                    <button className={s.recentMain} onClick={() => submit(r)}>
                      <Icon name="clock" size={18} />
                      <span>{r}</span>
                    </button>
                    <button
                      className={s.recentX}
                      aria-label={`Remove ${r} from recent searches`}
                      onClick={() => update((x) => ({ ...x, recentSearches: x.recentSearches.filter((y) => y !== r) }))}
                    >
                      <Icon name="close" size={16} />
                    </button>
                  </div>
                ))}
              </section>
            )}
            <section>
              <h3 className={s.searchSection}>Trending</h3>
              <div className={s.trending}>
                {TRENDING.map((tr) => (
                  <Chip key={tr} onClick={() => submit(tr)} icon={<span>🔥</span>}>
                    {tr}
                  </Chip>
                ))}
              </div>
            </section>
          </>
        ) : evs.length + cls.length + places.length === 0 ? (
          <EmptyState emoji="🔎" title={`No matches for “${q}”`} text="Try a club name, a topic like “tech”, or a place." />
        ) : (
          <>
            {evs.length > 0 && (
              <Suggest title="Events">
                {evs.map((e) => (
                  <button key={e.id} className={s.sugRow} onClick={() => { submit(q); nav.push('E1', { event: e.id }); }}>
                    <Icon name="calendar" size={18} />
                    <span>
                      <Bold text={e.title} q={q} />
                    </span>
                  </button>
                ))}
              </Suggest>
            )}
            {cls.length > 0 && (
              <Suggest title="Clubs">
                {cls.map((c) => (
                  <button key={c.id} className={s.sugRow} onClick={() => nav.push('C2', { club: c.id })}>
                    <span className={s.sugEmoji}>{c.emoji}</span>
                    <span>
                      <Bold text={c.name} q={q} />
                    </span>
                  </button>
                ))}
              </Suggest>
            )}
            {places.length > 0 && (
              <Suggest title="Places">
                {places.map((p) => (
                  <button key={p} className={s.sugRow} onClick={() => submit(p)}>
                    <Icon name="pin" size={18} />
                    <span>
                      <Bold text={p} q={q} />
                    </span>
                  </button>
                ))}
              </Suggest>
            )}
            <button className={s.seeAll} onClick={() => submit(q)}>
              See all results for “{q}” <Icon name="forward" size={16} />
            </button>
          </>
        )}
      </div>
    </div>
  );
}
function Suggest({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section>
      <h3 className={s.searchSection}>{title}</h3>
      {children}
    </section>
  );
}

/* ---------- X3 Advanced filters ---------- */
function Collapsible({ title, children, defaultOpen = true, count }: { title: string; children: ReactNode; defaultOpen?: boolean; count?: number }) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <section className={s.fSection}>
      <button className={s.fHead} onClick={() => setOpen((o) => !o)} aria-expanded={open}>
        <span>
          {title}
          {count ? <span className={s.fCount}>{count}</span> : null}
        </span>
        <Icon name={open ? 'chevronUp' : 'chevronDown'} size={18} />
      </button>
      <AnimatePresence initial={false}>
        {open && (
          <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} style={{ overflow: 'hidden' }}>
            <div className={s.fBody}>{children}</div>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  );
}
function toggleIn<T>(arr: T[], v: T): T[] {
  return arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v];
}

export function FiltersSheet() {
  const nav = useNav();
  const { state } = useStore();
  const stack = nav.state.stack;
  const top = stack[stack.length - 1];
  const fromX1 = top.id === 'X1';
  const start: Filters = fromX1
    ? { ...defaultFilters, ...(top.params.preset === 'none' ? PRESET_NONE : {}), ...(top.params.topic ? { topic: top.params.topic } : {}), ...(top.params.filters ?? {}) }
    : { ...defaultFilters };
  const [f, setF] = useState<Filters>(start);
  const [orgQ, setOrgQ] = useState('');
  const count = applyFilters(state, f).length;
  const apply = () => {
    if (fromX1) {
      nav.setParams({ filters: f, preset: undefined, topic: undefined });
      nav.closeSheet();
    } else nav.reset([{ key: 'x1-' + Date.now(), id: 'X1', params: { filters: f } }]);
  };
  const orgs = ORGANIZERS.filter((o) => o.toLowerCase().includes(orgQ.toLowerCase()));
  return (
    <Sheet
      onClose={nav.closeSheet}
      title={t('Filters')}
      height="90%"
      left={
        <button className={s.reset} onClick={() => setF({ ...defaultFilters, topic: f.topic, query: f.query })}>
          {t('Reset')}
        </button>
      }
      right={<CircleButton icon="close" label="Close" size={40} onClick={nav.closeSheet} />}
      footer={
        <Button full size="lg" onClick={apply} disabled={count === 0}>
          {count === 0 ? t('No events') : t('Show {n} events', { n: count })}
        </Button>
      }
    >
      <Collapsible title="Event type" count={f.types.length}>
        <div className={s.chipWrap}>
          {TYPES.map((tp) => (
            <Chip key={tp.id} size="sm" selected={f.types.includes(tp.id)} onClick={() => setF({ ...f, types: toggleIn<EventType>(f.types, tp.id) })}>
              {tp.label}
            </Chip>
          ))}
        </div>
      </Collapsible>
      <Collapsible title="Time of day" count={f.times.length}>
        <div className={s.chipWrap}>
          {(Object.keys(TIME_LABEL) as TimeOfDay[]).map((x) => (
            <Chip key={x} size="sm" selected={f.times.includes(x)} onClick={() => setF({ ...f, times: toggleIn(f.times, x) })}>
              {TIME_LABEL[x]}
            </Chip>
          ))}
        </div>
      </Collapsible>
      <Collapsible title="Location" count={f.buildings.length}>
        <div className={kit.group}>
          {BUILDINGS.map((b) => (
            <label key={b} className={s.checkLine}>
              <input type="checkbox" checked={f.buildings.includes(b)} onChange={() => setF({ ...f, buildings: toggleIn(f.buildings, b) })} />
              <span>{b}</span>
            </label>
          ))}
        </div>
      </Collapsible>
      <Collapsible title="Format" count={f.format !== 'any' ? 1 : 0} defaultOpen={false}>
        <div className={s.chipWrap}>
          {(['any', 'in-person', 'online', 'hybrid'] as const).map((x) => (
            <Chip key={x} size="sm" selected={f.format === x} onClick={() => setF({ ...f, format: x })}>
              {x === 'any' ? 'Any' : x === 'in-person' ? 'In person' : x[0].toUpperCase() + x.slice(1)}
            </Chip>
          ))}
        </div>
      </Collapsible>
      <Collapsible title="Cost" count={f.cost !== 'any' ? 1 : 0} defaultOpen={false}>
        <div className={s.chipWrap}>
          {(['any', 'free', 'paid'] as const).map((x) => (
            <Chip key={x} size="sm" selected={f.cost === x} onClick={() => setF({ ...f, cost: x })}>
              {x[0].toUpperCase() + x.slice(1)}
            </Chip>
          ))}
        </div>
      </Collapsible>
      <Collapsible title="Organizer" count={f.organizers.length + (f.onlyMyClubs ? 1 : 0)} defaultOpen={false}>
        <div className={s.orgSearch}>
          <Icon name="search" size={16} />
          <input value={orgQ} onChange={(e) => setOrgQ(e.target.value)} placeholder="Search clubs and departments" aria-label="Search organizers" />
        </div>
        <div className={s.toggleLine}>
          <span>Only clubs I'm in</span>
          <Toggle on={f.onlyMyClubs} onChange={(v) => setF({ ...f, onlyMyClubs: v })} label="Only clubs I'm in" />
        </div>
        <div className={kit.group}>
          {orgs.map((o) => (
            <label key={o} className={s.checkLine}>
              <input type="checkbox" checked={f.organizers.includes(o)} onChange={() => setF({ ...f, organizers: toggleIn(f.organizers, o) })} />
              <span>{o}</span>
            </label>
          ))}
        </div>
      </Collapsible>
      <Collapsible title="Audience" count={f.audience.length} defaultOpen={false}>
        <div className={s.chipWrap}>
          {AUDIENCE_OPTIONS.map((a) => (
            <Chip key={a.id} size="sm" selected={f.audience.includes(a.id)} onClick={() => setF({ ...f, audience: toggleIn(f.audience, a.id) })}>
              {a.label}
            </Chip>
          ))}
        </div>
      </Collapsible>
      <Collapsible title="Registration" count={f.registration !== 'any' ? 1 : 0} defaultOpen={false}>
        <div className={s.chipWrap}>
          {(['any', 'required', 'walkin'] as const).map((x) => (
            <Chip key={x} size="sm" selected={f.registration === x} onClick={() => setF({ ...f, registration: x })}>
              {x === 'any' ? 'Any' : x === 'required' ? 'Registration required' : 'Walk-in'}
            </Chip>
          ))}
        </div>
      </Collapsible>
      <Collapsible title="Perks" count={f.perks.length} defaultOpen={false}>
        <div className={s.chipWrap}>
          {(Object.keys(PERK_LABEL) as Perk[]).map((p) => (
            <Chip key={p} size="sm" selected={f.perks.includes(p)} onClick={() => setF({ ...f, perks: toggleIn(f.perks, p) })}>
              {PERK_LABEL[p]}
            </Chip>
          ))}
        </div>
      </Collapsible>
      <Collapsible title="Language" count={f.language !== 'any' ? 1 : 0} defaultOpen={false}>
        <div className={s.chipWrap}>
          {(['any', 'en', 'ar'] as const).map((x) => (
            <Chip key={x} size="sm" selected={f.language === x} onClick={() => setF({ ...f, language: x })}>
              {x === 'any' ? 'Any' : x === 'en' ? 'English' : 'Arabic'}
            </Chip>
          ))}
        </div>
      </Collapsible>
      <Collapsible title="Duration" count={f.durations.length} defaultOpen={false}>
        <div className={s.chipWrap}>
          {(Object.keys(DURATION_LABEL) as Duration[]).map((d) => (
            <Chip key={d} size="sm" selected={f.durations.includes(d)} onClick={() => setF({ ...f, durations: toggleIn(f.durations, d) })}>
              {DURATION_LABEL[d]}
            </Chip>
          ))}
        </div>
      </Collapsible>
    </Sheet>
  );
}
export type { Topic };
