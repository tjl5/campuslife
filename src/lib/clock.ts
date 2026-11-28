import { CLOCK_MODE, DEMO_NOW, TIME_ZONE } from '../config';

const demo = new Date(DEMO_NOW).getTime();

/** The only source of "now" in the app. Never call new Date() for the current time elsewhere. */
export function now(): Date {
  return CLOCK_MODE === 'live' ? new Date() : new Date(demo);
}

/** Parse a Bahrain wall-clock date + time into an absolute Date. */
export function bh(date: string, time = '00:00'): Date {
  return new Date(`${date}T${time.length === 5 ? time + ':00' : time}+03:00`);
}

const keyFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TIME_ZONE, year: 'numeric', month: '2-digit', day: '2-digit' });
/** "YYYY-MM-DD" of a Date in Bahrain time. */
export function dayKey(d: Date): string {
  return keyFmt.format(d);
}
export function todayKey(): string {
  return dayKey(now());
}
/** Add days to a YYYY-MM-DD key. */
export function addDays(key: string, n: number): string {
  const d = bh(key, '12:00');
  d.setUTCDate(d.getUTCDate() + n);
  return dayKey(d);
}
/** 0 = Sunday … 6 = Saturday, for a day key. */
export function weekday(key: string): number {
  return bh(key, '12:00').getUTCDay();
}
export function daysBetween(a: string, b: string): number {
  return Math.round((bh(b, '12:00').getTime() - bh(a, '12:00').getTime()) / 86400000);
}
export { TIME_ZONE };
