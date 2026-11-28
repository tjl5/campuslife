import { CLEvent, eventById } from '../data';
import { now } from '../lib/clock';
import type { Rating, State } from './state';

type U = (fn: (s: State) => State) => void;

export const toggleSaved = (u: U, id: string) =>
  u((s) => ({ ...s, saved: s.saved.includes(id) ? s.saved.filter((x) => x !== id) : [...s.saved, id] }));

export function register(u: U, e: CLEvent, answers: Record<string, unknown>) {
  u((s) => ({
    ...s,
    regs: { ...s.regs, [e.id]: { status: 'registered', answers, reminders: { day: true, hour: true }, at: now().toISOString() } },
    notifRead: s.notifRead.filter((x) => x !== 'conf-' + e.id),
  }));
}
export function joinWaitlist(u: U, e: CLEvent) {
  u((s) => ({
    ...s,
    regs: { ...s.regs, [e.id]: { status: 'waitlist', position: e.waitlistPosition ?? 3, reminders: { day: true, hour: true }, at: now().toISOString() } },
  }));
}
/** Cancel a registration or leave a waitlist. Returns an undo function. */
export function cancel(u: U, s: State, id: string): () => void {
  const prev = s.regs[id];
  u((x) => {
    const regs = { ...x.regs };
    delete regs[id];
    return { ...x, regs };
  });
  return () => u((x) => ({ ...x, regs: { ...x.regs, [id]: prev } }));
}
export function setReminders(u: U, id: string, r: { day: boolean; hour: boolean }) {
  u((s) => (s.regs[id] ? { ...s, regs: { ...s.regs, [id]: { ...s.regs[id], reminders: r } } } : s));
}
export function rate(u: U, id: string, rating: Rating) {
  const e = eventById(id);
  u((s) => ({
    ...s,
    regs: { ...s.regs, [id]: { ...(s.regs[id] ?? { reminders: { day: false, hour: false } }), status: 'rated', rating, myRating: rating.overall } },
    notifRead: [...s.notifRead, 'rate-' + id],
    profile: e && e.volunteerHours && s.regs[id]?.status === 'attended' ? { ...s.profile } : s.profile,
  }));
}
