import { mkRoute, NavState, Params, Route, ScreenId } from './nav';

export interface ScreenMeta {
  id: ScreenId;
  name: string;
  area: string;
}
export const SCREENS: ScreenMeta[] = [
  { id: 'A1', name: 'Splash', area: 'Start' },
  { id: 'A2', name: 'Sign in', area: 'Start' },
  { id: 'A3', name: 'Forgot password', area: 'Start' },
  { id: 'A4', name: 'Create account', area: 'Start' },
  { id: 'A5', name: 'Verify email', area: 'Start' },
  { id: 'O1', name: 'Add a profile photo', area: 'Onboarding' },
  { id: 'O2', name: 'About you', area: 'Onboarding' },
  { id: 'O3', name: 'Set your status', area: 'Onboarding' },
  { id: 'O4', name: 'Your interests', area: 'Onboarding' },
  { id: 'O5', name: 'What are you looking for?', area: 'Onboarding' },
  { id: 'O6', name: 'Whipping up your suggestions', area: 'Onboarding' },
  { id: 'H1', name: 'Home', area: 'Home' },
  { id: 'H2', name: 'Home, no events yet', area: 'Home' },
  { id: 'H3', name: 'End of feed', area: 'Home' },
  { id: 'T1', name: 'Guided tour', area: 'Home' },
  { id: 'T2', name: 'Tour complete', area: 'Home' },
  { id: 'X1', name: 'Explore', area: 'Explore' },
  { id: 'X2', name: 'Search', area: 'Explore' },
  { id: 'X3', name: 'Advanced filters', area: 'Explore' },
  { id: 'X4', name: 'No results', area: 'Explore' },
  { id: 'E1', name: 'Event details', area: 'Events' },
  { id: 'R1', name: 'Registration form', area: 'Events' },
  { id: 'R2', name: 'Registration confirmed + ticket', area: 'Events' },
  { id: 'R3', name: 'Joined the waitlist', area: 'Events' },
  { id: 'M1', name: 'My Events (list view)', area: 'My Events' },
  { id: 'M2', name: 'My Events views', area: 'My Events' },
  { id: 'M3', name: 'My ticket', area: 'My Events' },
  { id: 'M4', name: 'Cancel registration', area: 'My Events' },
  { id: 'M5', name: 'AI event assistant', area: 'My Events' },
  { id: 'F1', name: 'Rate and review event', area: 'Feedback' },
  { id: 'F2', name: 'Thanks for your feedback', area: 'Feedback' },
  { id: 'C1', name: 'Clubs', area: 'Clubs' },
  { id: 'C2', name: 'Club page', area: 'Clubs' },
  { id: 'C3', name: 'Discussion channel', area: 'Clubs' },
  { id: 'C4', name: 'Member profile', area: 'Clubs' },
  { id: 'C5', name: 'Write a club review', area: 'Clubs' },
  { id: 'C6', name: 'Create a club (application)', area: 'Clubs' },
  { id: 'C7', name: 'Application status', area: 'Clubs' },
  { id: 'C8', name: 'Leave club', area: 'Clubs' },
  { id: 'N1', name: 'Notifications', area: 'Shared' },
  { id: 'N2', name: "What's new", area: 'Shared' },
  { id: 'P1', name: 'My profile', area: 'Shared' },
  { id: 'P2', name: 'Edit profile', area: 'Shared' },
  { id: 'S1', name: 'Settings', area: 'Settings' },
  { id: 'S2', name: 'Appearance', area: 'Settings' },
  { id: 'S3', name: 'Language', area: 'Settings' },
  { id: 'S4', name: 'Privacy', area: 'Settings' },
  { id: 'S5', name: 'Notification preferences', area: 'Settings' },
  { id: 'S6', name: 'Log out', area: 'Settings' },
];
export const screenName = (id: string) => SCREENS.find((s) => s.id === id)?.name ?? id;

export interface JumpOpts {
  event?: string;
  club?: string;
  tour?: number;
  [k: string]: any;
}
const st = (stack: Route[], extra: Partial<NavState> = {}): NavState => ({ stack, sheet: null, overlay: null, detail: null, dir: 1, ...extra });
const r = (id: ScreenId, p: Params = {}) => mkRoute(id, p);

/** Navigation state that shows a screen ID exactly (used by Jump to screen, the URL hash and the design boards). */
export function jumpState(id: ScreenId, o: JumpOpts = {}): NavState {
  const ev = o.event;
  const club = o.club ?? 'robotics-club';
  switch (id) {
    case 'A1': return st([r('A1', { stay: true })]);
    case 'A2': return st([r('A2')]);
    case 'A3': return st([r('A2'), r('A3')]);
    case 'A4': return st([r('A2'), r('A4')]);
    case 'A5': return st([r('A2'), r('A4'), r('A5', { email: '202401234@stu.uob.edu.bh' })]);
    case 'O1': case 'O2': case 'O3': case 'O4': case 'O5': return st([r(id)]);
    case 'O6': return st([r('O6', { stay: true })]);
    case 'H1': return st([r('H1')]);
    case 'H2': return st([r('H1', { empty: true })]);
    case 'H3': return st([r('H1', { toEnd: true })]);
    case 'T1': return st([r('H1')], { overlay: r('T1', { step: o.tour ?? 1 }) });
    case 'T2': return st([r('X1'), r('E1', { event: ev ?? 'board-games-karak-night' })], { overlay: r('T2') });
    case 'X1': return st([r('X1')]);
    case 'X2': return st([r('X1'), r('X2', { demoQuery: o.q ?? '' })]);
    case 'X3': return st([r('X1')], { sheet: r('X3') });
    case 'X4': return st([r('X1', { preset: 'none' })]);
    case 'E1': return st([r('X1'), r('E1', { event: ev ?? 'startup-weekend' })]);
    case 'R1': return st([r('X1'), r('E1', { event: ev ?? 'startup-weekend' })], { sheet: r('R1', { event: ev ?? 'startup-weekend', demoError: !ev }) });
    case 'R2': return st([r('X1'), r('E1', { event: ev ?? 'build-a-bot-night' }), r('R2', { event: ev ?? 'build-a-bot-night' })]);
    case 'R3': return st([r('X1'), r('E1', { event: ev ?? 'blood-donation-drive' }), r('R3', { event: ev ?? 'blood-donation-drive' })]);
    case 'M1': return st([r('M1')]);
    case 'M2': return st([r('M1', { view: o.view ?? 'calendar' })]);
    case 'M3': return st([r('M1'), r('M3', { event: ev ?? 'beach-clean-up' })]);
    case 'M4': return st([r('M1'), r('M3', { event: ev ?? 'sustainability-challenge' })], { sheet: r('M4', { event: ev ?? 'sustainability-challenge' }) });
    case 'M5': return st([r('M1'), r('M5', { demo: true })]);
    case 'F1': return st([r('M1', { tab: 'past' }), r('F1', { event: ev ?? 'china-youth-forum' })]);
    case 'F2': return st([r('M1', { tab: 'past' }), r('F2', { event: ev ?? 'china-youth-forum', stars: 5 })]);
    case 'C1': return st([r('C1')]);
    case 'C2': return st([r('C1'), r('C2', { club })]);
    case 'C3': return st([r('C1'), r('C2', { club }), r('C3', { club, channel: o.channel ?? 'event-ideas' })]);
    case 'C4': return st([r('C1'), r('C2', { club, tab: 'members' }), r('C4', { club, member: o.member ?? 'sara' })]);
    case 'C5': return st([r('C1'), r('C2', { club, tab: 'reviews' }), r('C5', { club })]);
    case 'C6': return st([r('C1'), r('C6', { step: o.step })]);
    case 'C7': return st([r('C1'), r('C7', { demoStatus: o.status })]);
    case 'C8': return st([r('C1'), r('C2', { club: o.club ?? 'volunteering-club' })], { sheet: r('C8', { club: o.club ?? 'volunteering-club', asPresident: o.asPresident }) });
    case 'N1': return st([r('H1'), r('N1')]);
    case 'N2': return st([r('H1')], { overlay: r('N2') });
    case 'P1': return st([r('H1'), r('P1')]);
    case 'P2': return st([r('S1'), r('P2')]);
    case 'S1': return st([r('S1')]);
    case 'S2': case 'S3': case 'S4': case 'S5': return st([r('S1'), r(id)]);
    case 'S6': return st([r('S1')], { sheet: r('S6') });
  }
}
