import { useMemo } from 'react';
import { clubById, eventById, events } from '../data';
import { useStore } from '../store/store';
import type { State } from '../store/state';
import { addDays, now, todayKey } from './clock';
import { endOf, isUpcoming, startOf } from './events';
import { time12 } from './format';

export type NotifFilter = 'events' | 'clubs' | 'certificates' | 'updates';
export interface Notif {
  id: string;
  kind: 'reminder' | 'change' | 'confirm' | 'waitlist' | 'certificate' | 'rate' | 'club' | 'application' | 'update' | 'joined';
  filter: NotifFilter;
  title: string;
  text: string;
  at: string; // ISO
  action: { label: string; screen: string; params?: Record<string, any> };
  eventId?: string;
  clubId?: string;
  unread: boolean;
  icon: string;
}

const iso = (d: Date) => d.toISOString();
const STATUS_TEXT: Record<string, string> = {
  submitted: 'Submitted',
  team: 'Founding team confirmed',
  review: 'Under review',
  coordinator: 'Coordinator assigned',
  approved: 'Approved 🎉',
  changes: 'Changes requested',
};

export function buildNotifications(s: State): Notif[] {
  const out: Omit<Notif, 'unread'>[] = [];
  const n = now();
  for (const e of events) {
    const r = s.regs[e.id];
    if (!r) continue;
    const st = startOf(e);
    if (r.status === 'registered' && isUpcoming(e)) {
      const diff = st.getTime() - n.getTime();
      if (diff > 0 && diff < 36 * 3600000 && s.settings.notif.reminders) {
        const at = new Date(Math.max(st.getTime() - 24 * 3600000, n.getTime() - 15 * 3600000));
        out.push({
          id: 'rem-' + e.id, kind: 'reminder', filter: 'events', icon: '⏰',
          title: 'Reminder',
          text: `${e.title} starts ${e.date === todayKey() ? 'today' : 'tomorrow'} at ${time12(e.start)}`,
          at: iso(at), action: { label: 'View ticket', screen: 'M3', params: { event: e.id } }, eventId: e.id,
        });
      }
      if (e.change && s.settings.notif.changes) {
        const field = e.change.field === 'start' ? 'Time' : e.change.field === 'venue' ? 'Venue' : 'Event';
        const fmt = (v: string) => (/^\d\d:\d\d$/.test(v) ? time12(v) : v);
        out.push({
          id: 'chg-' + e.id, kind: 'change', filter: 'events', icon: '🔔',
          title: `${e.title} updated`,
          text: `${field} changed: now ${fmt(e.change.to)} (was ${fmt(e.change.from)}). ${e.change.reason}.`,
          at: iso(new Date(e.change.notifiedAt + ':00+03:00')), action: { label: 'See changes', screen: 'M3', params: { event: e.id } }, eventId: e.id,
        });
      }
      if ((r as any).at) {
        out.push({
          id: 'conf-' + e.id, kind: 'confirm', filter: 'events', icon: '✅',
          title: 'Registration confirmed', text: `You're registered for ${e.title}`,
          at: (r as any).at, action: { label: 'View ticket', screen: 'M3', params: { event: e.id } }, eventId: e.id,
        });
      }
    }
    if (r.status === 'waitlist' && s.settings.notif.waitlist) {
      out.push({
        id: 'wait-' + e.id, kind: 'waitlist', filter: 'events', icon: '⏳',
        title: 'On the waitlist', text: `You're #${r.position ?? 3} for ${e.title}. We'll tell you the moment a spot opens.`,
        at: (r as any).at ?? iso(new Date('2026-11-27T13:20:00+03:00')), action: { label: 'View', screen: 'E1', params: { event: e.id } }, eventId: e.id,
      });
    }
    if ((r.status === 'attended' || r.status === 'rated') && e.perks.includes('certificate') && s.settings.notif.certificates) {
      out.push({
        id: 'cert-' + e.id, kind: 'certificate', filter: 'certificates', icon: '🎓',
        title: 'Your certificate is ready', text: `Certificate of attendance for ${e.title}`,
        at: iso(new Date(endOf(e).getTime() + 20 * 3600000)), action: { label: 'Download PDF', screen: 'cert', params: { event: e.id } }, eventId: e.id,
      });
    }
    if (r.status === 'attended') {
      out.push({
        id: 'rate-' + e.id, kind: 'rate', filter: 'events', icon: '⭐',
        title: 'How was it?', text: `How was ${e.title}? Rate it in 30 seconds.`,
        at: iso(new Date(endOf(e).getTime() + 3600000)), action: { label: 'Rate', screen: 'F1', params: { event: e.id } }, eventId: e.id,
      });
    }
  }
  if (s.settings.notif.clubNews) {
    if (s.clubs['robotics-club']?.membership === 'member')
      out.push({
        id: 'club-robotics-post', kind: 'club', filter: 'clubs', icon: '🤖', clubId: 'robotics-club',
        title: 'UoB Robotics Club posted', text: 'Kits are ready for tonight. Bring a laptop with the Arduino IDE installed.',
        at: iso(new Date('2026-11-29T08:45:00+03:00')), action: { label: 'Open post', screen: 'C2', params: { club: 'robotics-club' } },
      });
    if (s.clubs['volunteering-club']?.membership === 'member')
      out.push({
        id: 'club-vol-post', kind: 'club', filter: 'clubs', icon: '🤝', clubId: 'volunteering-club',
        title: 'UoB Volunteering Club posted', text: 'Saturday bus now leaves campus at 06:50. Hats and water are on us.',
        at: iso(new Date('2026-11-28T19:30:00+03:00')), action: { label: 'Open post', screen: 'C2', params: { club: 'volunteering-club' } },
      });
  }
  for (const [id, c] of Object.entries(s.clubs)) {
    if ((c as any).approvedAt && c.membership === 'member') {
      const club = clubById(id);
      out.push({
        id: 'joined-' + id, kind: 'joined', filter: 'clubs', icon: club?.emoji ?? '🎉', clubId: id,
        title: 'Request accepted', text: `You're now a member of ${club?.name}.`,
        at: (c as any).approvedAt, action: { label: 'Open club', screen: 'C2', params: { club: id } },
      });
    }
  }
  if (s.application.status) {
    out.push({
      id: 'app-' + s.application.status, kind: 'application', filter: 'clubs', icon: '📝',
      title: 'Club application', text: `Your club application moved to ${STATUS_TEXT[s.application.status]}`,
      at: s.application.submittedAt ?? iso(n), action: { label: 'View status', screen: 'C7' },
    });
  }
  out.push({
    id: 'update-1.2', kind: 'update', filter: 'updates', icon: '✨',
    title: 'New in CampusLife 1.2', text: 'Ask AI about your events, plus calendar views and club rankings.',
    at: iso(new Date('2026-11-27T09:00:00+03:00')), action: { label: "See what's new", screen: 'N2' },
  });

  const recent = n.getTime() - 26 * 3600000;
  return out
    .filter((x) => !s.notifDeleted.includes(x.id) && new Date(x.at).getTime() <= n.getTime() + 60000)
    .map((x) => ({
      ...x,
      unread: s.notifUnread.includes(x.id) || (!s.notifRead.includes(x.id) && new Date(x.at).getTime() > recent),
    }))
    .sort((a, b) => b.at.localeCompare(a.at));
}

export function useNotifications(): Notif[] {
  const { state } = useStore();
  return useMemo(() => buildNotifications(state), [state]);
}

export function notifGroup(at: string): 'Today' | 'This week' | 'Earlier' {
  const d = new Date(at);
  const t = todayKey();
  const key = new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Bahrain' }).format(d);
  if (key === t) return 'Today';
  if (key >= addDays(t, -6)) return 'This week';
  return 'Earlier';
}
export { eventById };
