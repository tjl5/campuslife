import { CLEvent, events, EventType, Perk, tagInfo, Topic, student } from '../data';
import type { State } from '../store/state';
import { addDays, bh, dayKey, now, todayKey, weekday } from './clock';
import { dayShort, time12 } from './format';

export const startOf = (e: CLEvent) => bh(e.date, e.start);
export const endOf = (e: CLEvent) => bh(e.endDate ?? e.date, e.end);
export const closesAt = (e: CLEvent) => new Date(e.registrationCloses + ':00+03:00');
export const isPast = (e: CLEvent) => endOf(e).getTime() < now().getTime();
export const isUpcoming = (e: CLEvent) => !isPast(e);

export function regOf(s: State, id: string) {
  return s.regs[id];
}
export function isRegistered(s: State, id: string) {
  return s.regs[id]?.status === 'registered';
}
export function seatsLeft(s: State, e: CLEvent): number {
  const was = e.demoState === 'registered' || e.demoState === 'attended' || e.demoState === 'rated' ? 1 : 0;
  const nowReg = ['registered', 'attended', 'rated'].includes(s.regs[e.id]?.status ?? '') ? 1 : 0;
  return Math.max(0, e.seatsTotal - e.seatsTaken - (nowReg - was));
}

export type Availability = 'past' | 'closed' | 'full' | 'few' | 'closing' | 'open';
export function availability(s: State, e: CLEvent): Availability {
  if (isPast(e)) return 'past';
  if (closesAt(e).getTime() < now().getTime()) return 'closed';
  const left = seatsLeft(s, e);
  if (left <= 0) return 'full';
  if (left <= e.seatsTotal * 0.1) return 'few';
  if (closesAt(e).getTime() - now().getTime() < 48 * 3600000) return 'closing';
  return 'open';
}

export type TagTone = 'green' | 'orange' | 'grey' | 'purple' | 'red' | 'blue';
export interface Tag {
  text: string;
  tone: TagTone;
}
/** The status tag shown on event cards (Explore, Home feed). */
export function cardTag(s: State, e: CLEvent): Tag {
  const r = s.regs[e.id];
  if (r?.status === 'registered' && e.change) return { text: 'Changed', tone: 'orange' };
  if (r?.status === 'registered') return { text: 'Registered ✓', tone: 'green' };
  if (r?.status === 'waitlist') return { text: `Waitlist #${r.position ?? 3}`, tone: 'purple' };
  const a = availability(s, e);
  const left = seatsLeft(s, e);
  if (a === 'past') return { text: 'Ended', tone: 'grey' };
  if (a === 'closed') return { text: 'Closed', tone: 'grey' };
  if (a === 'full') return { text: 'Full', tone: 'grey' };
  if (a === 'few') return { text: 'Few seats', tone: 'orange' };
  if (a === 'closing') return { text: 'Closing soon', tone: 'orange' };
  if (left < 10 && s.settings.showSeats) return { text: `${left} seats left`, tone: 'orange' };
  return { text: 'Open', tone: 'grey' };
}

export function overlaps(a: CLEvent, b: CLEvent) {
  return startOf(a) < endOf(b) && startOf(b) < endOf(a);
}
/** Registered upcoming events that overlap this one (excluding itself). */
export function clashesWith(s: State, e: CLEvent): CLEvent[] {
  return events.filter((o) => o.id !== e.id && s.regs[o.id]?.status === 'registered' && isUpcoming(o) && overlaps(o, e));
}

export function whenText(e: CLEvent): string {
  if (e.endDate && e.endDate !== e.date) return `${dayShort(e.date)} – ${dayShort(e.endDate)}`;
  return `${dayShort(e.date)} · ${time12(e.start)}`;
}

/* ---------- filters ---------- */
export type DatePreset = 'any' | 'today' | 'tomorrow' | 'week' | 'weekend' | '30d' | 'custom';
export type TimeOfDay = 'morning' | 'afternoon' | 'evening';
export type Duration = 'lt1' | '1to3' | 'half' | 'full';
export interface Filters {
  topic: 'for-you' | 'all' | Topic;
  date: DatePreset;
  from?: string;
  to?: string;
  openSeats: boolean;
  fitsSchedule: boolean;
  sort: 'soonest' | 'popular' | 'newest' | 'closing';
  query: string;
  types: EventType[];
  times: TimeOfDay[];
  buildings: string[];
  format: 'any' | 'in-person' | 'online' | 'hybrid';
  cost: 'any' | 'free' | 'paid';
  organizers: string[];
  onlyMyClubs: boolean;
  audience: string[];
  registration: 'any' | 'required' | 'walkin';
  perks: Perk[];
  language: 'any' | 'en' | 'ar';
  durations: Duration[];
}
export const defaultFilters: Filters = {
  topic: 'for-you', date: 'any', openSeats: false, fitsSchedule: false, sort: 'soonest', query: '',
  types: [], times: [], buildings: [], format: 'any', cost: 'any', organizers: [], onlyMyClubs: false,
  audience: [], registration: 'any', perks: [], language: 'any', durations: [],
};

export function dateRange(f: Filters): [string, string] | null {
  const t = todayKey();
  switch (f.date) {
    case 'today': return [t, t];
    case 'tomorrow': return [addDays(t, 1), addDays(t, 1)];
    case 'week': {
      // until the coming Saturday (UoB week runs Sunday → Thursday, weekend Fri–Sat)
      const wd = weekday(t);
      return [t, addDays(t, 6 - wd)];
    }
    case 'weekend': {
      const wd = weekday(t);
      const fri = addDays(t, (5 - wd + 7) % 7);
      return [fri, addDays(fri, 1)];
    }
    case '30d': return [t, addDays(t, 30)];
    case 'custom': return f.from && f.to ? [f.from, f.to] : null;
    default: return null;
  }
}

const hour = (hhmm: string) => Number(hhmm.split(':')[0]);
export function timeOfDay(e: CLEvent): TimeOfDay {
  const h = hour(e.start);
  return h < 12 ? 'morning' : h < 17 ? 'afternoon' : 'evening';
}
export function durationOf(e: CLEvent): Duration {
  const hrs = (endOf(e).getTime() - startOf(e).getTime()) / 3600000;
  if (e.endDate && e.endDate !== e.date) return 'full';
  if (hrs < 1) return 'lt1';
  if (hrs <= 3) return '1to3';
  if (hrs <= 5) return 'half';
  return 'full';
}
function audienceMatch(e: CLEvent, a: string) {
  if (a === 'all') return e.audience.includes('all');
  if (a === 'my-college') return e.audience.includes('all') || e.audience.includes(student.college);
  if (a === 'first-year') return e.audience.includes('all');
  if (a === 'postgraduate') return e.audience.includes('postgraduate');
  if (a === 'public') return e.audience.includes('public');
  return true;
}
export function interestScore(s: State, e: CLEvent) {
  let sc = 0;
  if (s.profile.interests.includes(e.topic)) sc += 2;
  if ((s.profile.tags ?? []).some((t) => tagInfo(t)?.topic === e.topic)) sc += 1;
  if (e.audience.includes(student.college)) sc += 1;
  return sc;
}

type Pred = (e: CLEvent) => boolean;
export interface FilterPart {
  key: string;
  label: string;
  pred: Pred;
  remove: (f: Filters) => Filters;
  advanced: boolean;
}

export const TIME_LABEL: Record<TimeOfDay, string> = { morning: 'Morning', afternoon: 'Afternoon', evening: 'Evening' };
export const DURATION_LABEL: Record<Duration, string> = { lt1: 'Under 1 hr', '1to3': '1 to 3 hrs', half: 'Half day', full: 'Full or multi-day' };
export const AUDIENCE_OPTIONS = [
  { id: 'all', label: 'All students' },
  { id: 'my-college', label: 'My college/major' },
  { id: 'first-year', label: 'First-year' },
  { id: 'postgraduate', label: 'Postgraduate' },
  { id: 'public', label: 'Open to public' },
];
export const DATE_LABEL: Record<DatePreset, string> = {
  any: 'Any date', today: 'Today', tomorrow: 'Tomorrow', week: 'This week', weekend: 'This weekend', '30d': 'Next 30 days', custom: 'Custom range',
};
export const SORT_LABEL = { soonest: 'Soonest', popular: 'Popular', newest: 'Newest', closing: 'Closing soon' };

/** Every active filter as a removable part (used for active chips and X4 suggestions). */
export function filterParts(s: State, f: Filters): FilterPart[] {
  const parts: FilterPart[] = [];
  const myClubs = Object.entries(s.clubs).filter(([, c]) => c.membership === 'member').map(([id]) => id);
  if (f.topic !== 'for-you' && f.topic !== 'all') {
    const t = f.topic;
    parts.push({ key: 'topic', label: 'Topic', pred: (e) => e.topic === t, remove: (x) => ({ ...x, topic: 'all' }), advanced: false });
  }
  if (f.query.trim()) {
    const q = f.query.trim().toLowerCase();
    parts.push({
      key: 'query', label: `“${f.query.trim()}”`,
      pred: (e) => [e.title, e.titleFull, e.venue, e.organizer, e.shortDescription, e.topic, e.type].join(' ').toLowerCase().includes(q),
      remove: (x) => ({ ...x, query: '' }), advanced: false,
    });
  }
  const range = dateRange(f);
  if (range) {
    const [a, b] = range;
    parts.push({
      key: 'date', label: f.date === 'custom' ? `${dayShort(a)} – ${dayShort(b)}` : DATE_LABEL[f.date],
      pred: (e) => (e.endDate ?? e.date) >= a && e.date <= b, remove: (x) => ({ ...x, date: 'any' }), advanced: false,
    });
  }
  if (f.openSeats) parts.push({ key: 'openSeats', label: 'Open seats', pred: (e) => { const a = availability(s, e); return a !== 'full' && a !== 'closed' && a !== 'past'; }, remove: (x) => ({ ...x, openSeats: false }), advanced: false });
  if (f.fitsSchedule) parts.push({ key: 'fits', label: 'Fits my schedule', pred: (e) => s.regs[e.id]?.status === 'registered' || clashesWith(s, e).length === 0, remove: (x) => ({ ...x, fitsSchedule: false }), advanced: false });
  for (const t of f.types) parts.push({ key: 'type:' + t, label: typeName(t), pred: (e) => f.types.includes(e.type), remove: (x) => ({ ...x, types: x.types.filter((y) => y !== t) }), advanced: true });
  for (const t of f.times) parts.push({ key: 'time:' + t, label: TIME_LABEL[t], pred: (e) => f.times.includes(timeOfDay(e)), remove: (x) => ({ ...x, times: x.times.filter((y) => y !== t) }), advanced: true });
  for (const b of f.buildings) parts.push({ key: 'bld:' + b, label: b, pred: (e) => f.buildings.includes(e.building), remove: (x) => ({ ...x, buildings: x.buildings.filter((y) => y !== b) }), advanced: true });
  if (f.format !== 'any') parts.push({ key: 'format', label: f.format === 'in-person' ? 'In person' : f.format === 'online' ? 'Online' : 'Hybrid', pred: (e) => e.format === f.format, remove: (x) => ({ ...x, format: 'any' }), advanced: true });
  if (f.cost !== 'any') parts.push({ key: 'cost', label: f.cost === 'free' ? 'Free' : 'Paid', pred: (e) => (f.cost === 'free' ? e.cost === 0 : e.cost > 0), remove: (x) => ({ ...x, cost: 'any' }), advanced: true });
  for (const o of f.organizers) parts.push({ key: 'org:' + o, label: o.split(',')[0], pred: (e) => f.organizers.includes(e.organizer), remove: (x) => ({ ...x, organizers: x.organizers.filter((y) => y !== o) }), advanced: true });
  if (f.onlyMyClubs) parts.push({ key: 'myclubs', label: 'Clubs I’m in', pred: (e) => !!e.organizerClubId && myClubs.includes(e.organizerClubId), remove: (x) => ({ ...x, onlyMyClubs: false }), advanced: true });
  for (const a of f.audience) parts.push({ key: 'aud:' + a, label: AUDIENCE_OPTIONS.find((o) => o.id === a)!.label, pred: (e) => f.audience.some((x) => audienceMatch(e, x)), remove: (x) => ({ ...x, audience: x.audience.filter((y) => y !== a) }), advanced: true });
  if (f.registration !== 'any') parts.push({ key: 'reg', label: f.registration === 'required' ? 'Registration required' : 'Walk-in', pred: () => f.registration === 'required', remove: (x) => ({ ...x, registration: 'any' }), advanced: true });
  for (const p of f.perks) parts.push({ key: 'perk:' + p, label: PERK_LABEL[p], pred: (e) => e.perks.includes(p), remove: (x) => ({ ...x, perks: x.perks.filter((y) => y !== p) }), advanced: true });
  if (f.language !== 'any') parts.push({ key: 'lang', label: f.language === 'en' ? 'English' : 'Arabic', pred: (e) => e.language === f.language, remove: (x) => ({ ...x, language: 'any' }), advanced: true });
  for (const d of f.durations) parts.push({ key: 'dur:' + d, label: DURATION_LABEL[d], pred: (e) => f.durations.includes(durationOf(e)), remove: (x) => ({ ...x, durations: x.durations.filter((y) => y !== d) }), advanced: true });
  // de-duplicate multi-value predicates (they are OR inside a group, so keep one predicate per group for filtering)
  return parts;
}
export const PERK_LABEL: Record<Perk, string> = { certificate: 'Certificate', 'volunteer-hours': 'Volunteer hours', food: 'Food provided' };
export function typeName(t: EventType) {
  const m: Record<string, string> = {
    workshop: 'Workshop', seminar: 'Seminar/Talk', 'guest-lecture': 'Guest lecture', conference: 'Conference', exhibition: 'Exhibition',
    competition: 'Competition/Hackathon', 'career-fair': 'Career fair', 'info-session': 'Info session', performance: 'Performance/Show',
    tournament: 'Tournament/Match', trip: 'Trip/Field visit', volunteering: 'Volunteering', training: 'Training/Certification',
  };
  return m[t] ?? t;
}

export function applyFilters(s: State, f: Filters, base: CLEvent[] = events): CLEvent[] {
  const parts = filterParts(s, f);
  let list = base.filter((e) => isUpcoming(e) && parts.every((p) => p.pred(e)));
  const sorters: Record<Filters['sort'], (a: CLEvent, b: CLEvent) => number> = {
    soonest: (a, b) => startOf(a).getTime() - startOf(b).getTime(),
    popular: (a, b) => b.seatsTaken / b.seatsTotal - a.seatsTaken / a.seatsTotal,
    newest: (a, b) => b.registrationCloses.localeCompare(a.registrationCloses),
    closing: (a, b) => closesAt(a).getTime() - closesAt(b).getTime(),
  };
  list = [...list].sort(sorters[f.sort]);
  return list;
}
export function advancedCount(f: Filters) {
  return (
    f.types.length + f.times.length + f.buildings.length + (f.format !== 'any' ? 1 : 0) + (f.cost !== 'any' ? 1 : 0) +
    f.organizers.length + (f.onlyMyClubs ? 1 : 0) + f.audience.length + (f.registration !== 'any' ? 1 : 0) + f.perks.length +
    (f.language !== 'any' ? 1 : 0) + f.durations.length
  );
}

/** Group a sorted list by day: "Today", "Tomorrow", "Mon 30 Nov". */
export function groupByDay(list: CLEvent[]) {
  const groups: { key: string; items: CLEvent[] }[] = [];
  for (const e of list) {
    const k = e.date < todayKey() ? todayKey() : e.date;
    const g = groups.find((x) => x.key === k);
    if (g) g.items.push(e);
    else groups.push({ key: k, items: [e] });
  }
  return groups;
}

/** "This week", "Next week", "December", … for My Events. */
export function weekBucket(key: string): string {
  const t = todayKey();
  const wd = weekday(t);
  const endThis = addDays(t, 6 - wd);
  const endNext = addDays(endThis, 7);
  if (key <= endThis) return 'This week';
  if (key <= endNext) return 'Next week';
  return new Intl.DateTimeFormat('en-GB', { month: 'long', timeZone: 'Asia/Bahrain' }).format(bh(key, '12:00'));
}

export function suggested(s: State): CLEvent[] {
  return events
    .filter((e) => isUpcoming(e) && !s.regs[e.id])
    .sort((a, b) => interestScore(s, b) - interestScore(s, a) || startOf(a).getTime() - startOf(b).getTime());
}
export function todayDayKey() {
  return dayKey(now());
}
