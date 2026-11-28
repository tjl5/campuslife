import { bh, dayKey, daysBetween, now, TIME_ZONE, todayKey } from './clock';

let locale = 'en-GB';
export function setFormatLocale(lang: string) {
  locale = lang === 'ar' ? 'ar-BH' : 'en-GB';
}

const cache = new Map<string, Intl.DateTimeFormat>();
function fmt(opts: Intl.DateTimeFormatOptions) {
  const k = locale + JSON.stringify(opts);
  let f = cache.get(k);
  if (!f) {
    f = new Intl.DateTimeFormat(locale, { timeZone: TIME_ZONE, ...opts });
    cache.set(k, f);
  }
  return f;
}

/** "6:00 PM" from "18:00". */
export function time12(hhmm: string): string {
  if (locale.startsWith('ar')) return fmt({ hour: 'numeric', minute: '2-digit' }).format(bh('2026-01-01', hhmm));
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${ap}`;
}
/** "Wed 9 Dec" */
export function dayShort(key: string): string {
  if (locale.startsWith('ar')) return fmt({ weekday: 'short', day: 'numeric', month: 'short' }).format(bh(key, '12:00'));
  const d = bh(key, '12:00');
  const wd = fmt({ weekday: 'short' }).format(d);
  const day = fmt({ day: 'numeric' }).format(d);
  const mon = fmt({ month: 'short' }).format(d);
  return `${wd} ${day} ${mon}`;
}
/** "Wed 9 Dec 2026" */
export function dayLong(key: string): string {
  const d = bh(key, '12:00');
  return `${dayShort(key)} ${fmt({ year: 'numeric' }).format(d)}`;
}
/** "Sunday, 29 November" */
export function dayFull(key: string): string {
  const d = bh(key, '12:00');
  if (locale.startsWith('ar')) return fmt({ weekday: 'long', day: 'numeric', month: 'long' }).format(d);
  return `${fmt({ weekday: 'long' }).format(d)}, ${fmt({ day: 'numeric' }).format(d)} ${fmt({ month: 'long' }).format(d)}`;
}
export function monthYear(key: string): string {
  return fmt({ month: 'long', year: 'numeric' }).format(bh(key, '12:00'));
}
export function monthName(key: string): string {
  return fmt({ month: 'long' }).format(bh(key, '12:00'));
}
export function weekdayShort(i: number): string {
  // 2026-11-29 is a Sunday
  const d = bh('2026-11-29', '12:00');
  d.setUTCDate(d.getUTCDate() + i);
  return fmt({ weekday: 'short' }).format(d);
}
/** "Today", "Tomorrow", "Wed 9 Dec" relative to now(). */
export function relDay(key: string): string {
  const diff = daysBetween(todayKey(), key);
  if (diff === 0) return 'Today';
  if (diff === 1) return 'Tomorrow';
  if (diff === -1) return 'Yesterday';
  return dayShort(key);
}
/** Countdown chip for a start Date: "Starts in 45 min", "In 8 h", "Tomorrow", "In 3 days". */
export function countdown(start: Date): { text: string; urgent: boolean } {
  const ms = start.getTime() - now().getTime();
  const min = Math.round(ms / 60000);
  if (ms < 0) return { text: 'Now', urgent: true };
  if (min < 60) return { text: `Starts in ${min} min`, urgent: true };
  const days = daysBetween(todayKey(), dayKey(start));
  if (days === 0) return { text: `Starts in ${Math.round(min / 60)} h`, urgent: false };
  if (days === 1) return { text: 'Tomorrow', urgent: false };
  return { text: `In ${days} days`, urgent: false };
}
export function ago(iso: string): string {
  const d = new Date(iso.length === 16 ? iso + ':00+03:00' : iso);
  const min = Math.round((now().getTime() - d.getTime()) / 60000);
  if (min < 1) return 'now';
  if (min < 60) return `${min} min ago`;
  const h = Math.round(min / 60);
  if (h < 24) return `${h} h ago`;
  const days = Math.round(h / 24);
  if (days < 7) return `${days} d ago`;
  return dayShort(dayKey(d));
}
export function plural(n: number, one: string, many = one + 's') {
  return `${n} ${n === 1 ? one : many}`;
}
