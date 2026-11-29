import { mkRoute, NavState, Params, ScreenId } from '../app/nav';
import { now } from '../lib/clock';
import { initialState, newStudentState, State } from '../store/state';
import { btn, P, Target, textEl, TOUR } from './targets';

/* ---------- types ---------- */

export interface Ctx {
  state: () => State;
  update: (fn: (s: State) => State) => void;
  replace: (s: State) => void;
  nav: () => NavState;
  setNav: (n: NavState) => void;
  /** visible screen: overlay, then sheet, then top of the stack */
  current: () => ScreenId | null;
  root: () => HTMLElement | null;
  /** run later; cancelled automatically when the step changes */
  later: (fn: () => void, ms: number) => void;
  advance: (force?: boolean) => void;
  completeGate: () => void;
}

export interface Gate {
  /** what must be tapped (the only clickable thing in the phone) */
  target?: Target;
  /** what the spotlight shows, if not the target itself */
  show?: Target[];
  hint: string;
  /** stop the app from handling the tap and run `after` instead */
  consume?: boolean;
  after?: (c: Ctx) => void;
  /** a button in the explanation panel instead of a tap in the phone */
  panel?: string;
}

export interface Step {
  id: string;
  ch: number;
  phone?: boolean;
  scene?: 'ch0' | 'value' | 'cta';
  sub?: number;
  title: string;
  text?: string;
  chips?: string[];
  why?: string;
  tag?: string;
  highlight?: Target[];
  /** spotlight once every gate is done (for steps that stay) */
  doneHighlight?: Target[];
  gates?: Gate[];
  /** after the last gate, go on by itself (default true) */
  autoNext?: boolean;
  /** before going on by itself, wait for this (max 4 s) */
  waitFor?: (c: Ctx) => boolean;
  /** forward entry only: put the app into the state this step starts from */
  enter?: (c: Ctx, forced: boolean) => void;
  /** every entry (forward and back): timers, live demos */
  live?: (c: Ctx) => void;
  optional?: string;
  option?: { label: string; flag: string };
  /** presenter script, used for the timer notes and the run-time estimate */
  say: string;
}

export const CHAPTERS = [
  { label: 'The problem', budget: 50 },
  { label: 'Joining', budget: 35 },
  { label: 'Home', budget: 30 },
  { label: 'Explore', budget: 60 },
  { label: 'My Events', budget: 40 },
  { label: 'Feedback', budget: 25 },
  { label: 'Clubs & you', budget: 35 },
  { label: 'Your vote', budget: 25 },
];

export const QR_URL = 'https://tjl5.github.io/campuslife/#/open';

/* ---------- state helpers ---------- */

const SW = 'startup-weekend';
const CHINA = 'china-youth-forum';

const nav = (stack: [ScreenId, Params?][], extra: Partial<NavState> = {}): NavState => ({
  stack: stack.map(([id, p]) => mkRoute(id, p ?? {})),
  sheet: null,
  overlay: null,
  detail: null,
  dir: 1,
  ...extra,
});
const ensure = (c: Ctx, id: ScreenId, n: () => NavState, forced: boolean) => {
  if (forced || c.current() !== id) c.setNav(n());
};

const dark = (s: State): State => ({ ...s, lastSeenVersion: '1.2', settings: { ...s.settings, theme: 'dark', language: 'en' } });
export const pitchSeed = (): State => dark(initialState());
const demoStart = (): State => dark(newStudentState());

const joined = (s: State): State => ({
  ...s,
  signedIn: true,
  onboarded: true,
  tourDone: true,
  profile: s.profile.interests.length || s.profile.tags?.length ? s.profile : { ...s.profile, interests: ['tech'], tags: ['programming', 'astrophysics'] },
});
const registered = (s: State): State =>
  s.regs[SW]?.status === 'registered'
    ? s
    : { ...s, regs: { ...s.regs, [SW]: { status: 'registered', answers: { 'Your role': 'Code', phone: '3912 4567' }, reminders: { day: true, hour: true }, at: now().toISOString() } } };
const rated = (s: State): State =>
  s.regs[CHINA]?.status === 'rated'
    ? s
    : { ...s, regs: { ...s.regs, [CHINA]: { ...s.regs[CHINA], status: 'rated', myRating: 4, rating: { overall: 4, chips: ['Great speaker'], text: REVIEW, anonymous: false } } } };

const REVIEW = 'Inspiring speakers and a fresh look at youth exchange. Well organized!';

const backBtn: Target = 'button[aria-label="Back"]';
const answerBubble: Target = (root) => {
  const hit = Array.from(root.querySelectorAll<HTMLElement>('div')).filter((d) => (d.textContent ?? '').trim().startsWith('Yes, one clash'));
  return hit.length ? hit[hit.length - 1] : null;
};
const channels: Target = (root) => {
  const b = Array.from(root.querySelectorAll<HTMLElement>('button')).find((x) => (x.textContent ?? '').includes('Suggest a channel'));
  return (b?.previousElementSibling as HTMLElement) ?? null;
};

/* ---------- the steps ---------- */

export const STEPS: Step[] = [
  /* 0 · The problem */
  { id: 'noor', ch: 0, scene: 'ch0', sub: 0, title: 'Meet Noor.', text: 'First year. Busy campus. No idea where she fits in.', say: "This is Noor. Like most of us, she's on a busy campus, and she's lonely." },
  { id: 'robotics', ch: 0, scene: 'ch0', sub: 1, title: 'She loves robotics.', text: 'But where do people like her meet?', say: 'She loves robotics, but has no idea where people like her meet.' },
  { id: 'friend', ch: 0, scene: 'ch0', sub: 2, title: 'Pure luck.', text: 'She only hears about CampusLife because a friend happened to mention it.', say: 'She only finds out about anything when a friend happens to tell her.' },
  { id: 'p-scattered', ch: 0, scene: 'ch0', sub: 3, title: 'Four problems.', say: 'When we looked closer, we found four problems. Events are scattered across a dozen channels,' },
  { id: 'p-alone', ch: 0, scene: 'ch0', sub: 4, title: 'Four problems.', say: "there's no easy way to find your people," },
  { id: 'p-uncertain', ch: 0, scene: 'ch0', sub: 5, title: 'Four problems.', say: "you never know if there's a seat or whether the time changed," },
  { id: 'p-forgotten', ch: 0, scene: 'ch0', sub: 6, title: 'Four problems.', say: 'and after the event, nothing you say goes anywhere.' },
  { id: 'designed', ch: 0, scene: 'ch0', sub: 7, title: 'We designed every screen around these four problems.', text: "Let's see it through Mohammed's eyes: second year, Computer Science.", say: 'We designed CampusLife around exactly these four. Let me show you, as Mohammed.' },

  /* 1 · Joining */
  {
    id: 'signin',
    ch: 1,
    phone: true,
    title: 'One tap with your university account.',
    text: 'No new password, nothing to type.',
    chips: ['Use familiar metaphors and language', 'Form fill-in: ask for less'],
    why: 'Students already have a university login, so we reuse it instead of asking for another.',
    enter: (c) => {
      c.replace(demoStart());
      c.setNav(nav([['A2']]));
    },
    gates: [{ target: btn('Continue with Microsoft 365'), hint: 'Tap **Continue with Microsoft 365**' }],
    waitFor: (c) => c.current() === 'O1',
    say: "One tap with the university account, and the app already knows who you are, so there's nothing to type.",
  },
  {
    id: 'about',
    ch: 1,
    phone: true,
    title: 'Already filled in for you.',
    text: 'Mohammed Badi · Computer Science · Year 2, locked from the university record.',
    chips: ['Prevent errors', 'Form fill-in: prefilled data'],
    why: 'Data the university already has is never typed again, so it can never be typed wrong.',
    enter: (c) => {
      c.update((s) => ({ ...s, signedIn: true }));
      c.setNav(nav([['O2']]));
    },
    gates: [{ target: btn('Continue'), show: [P('uni')], hint: 'Tap **Continue**' }],
    say: 'Your profile comes straight from the university.',
  },
  {
    id: 'interests',
    ch: 1,
    phone: true,
    title: 'Pick three interests.',
    text: 'Tech, Programming, Astrophysics. The button counts down until you have enough.',
    chips: ['Show status', 'Prevent errors'],
    why: 'A disabled button that explains itself never leaves you guessing.',
    enter: (c) => c.setNav(nav([['O4']])),
    gates: [
      { target: P('interest-tech'), hint: 'Pick **Tech**' },
      { target: P('tag-programming'), hint: 'Pick **Programming**' },
      { target: P('tag-astrophysics'), hint: 'Pick **Astrophysics**' },
      { target: btn('Continue'), hint: 'Tap **Continue**' },
    ],
    say: "You pick three interests, here programming and astrophysics, and the button counts down so you always know what's left.",
  },
  {
    id: 'loader',
    ch: 1,
    phone: true,
    title: 'It talks while it loads.',
    text: "The woven logo and rotating lines say what's being prepared.",
    chips: ['Expressive interface'],
    enter: (c, forced) => {
      if (forced) c.update((s) => ({ ...s, profile: { ...s.profile, interests: ['tech'], tags: ['programming', 'astrophysics'] } }));
      c.setNav(nav([['O6']]));
    },
    highlight: [P('loader')],
    live: (c) => {
      const t0 = Date.now();
      const tick = () => {
        if (c.current() === 'T1' && Date.now() - t0 > 3000) c.advance(true);
        else c.later(tick, 200);
      };
      c.later(tick, 200);
    },
    say: 'While it prepares your feed, the loader talks to you,',
  },
  {
    id: 'tour',
    ch: 1,
    phone: true,
    title: 'A short tour shows you around.',
    text: 'Ten steps on the real screens, and Skip is always there.',
    chips: ['Provide help'],
    why: 'Help appears in context, on the real screens, and never traps the user.',
    enter: (c) => {
      c.update((s) => ({ ...s, signedIn: true, onboarded: true }));
      c.setNav(nav([['H1']], { overlay: mkRoute('T1', { step: 2 }) }));
    },
    gates: [
      {
        target: { css: '[data-tour-overlay] button', text: 'Next', exact: true },
        hint: 'Tap **Next**',
        consume: true,
        after: (c) => {
          c.update((s) => ({ ...s, tourDone: true }));
          c.setNav({ ...c.nav(), overlay: mkRoute('T2') });
        },
      },
    ],
    say: 'and a short tour shows you around',
  },
  {
    id: 'tour-done',
    ch: 1,
    phone: true,
    title: 'And a little celebration.',
    text: 'Joining should feel fun, not like paperwork.',
    chips: ['UX goal: Fun'],
    enter: (c) => {
      c.update((s) => ({ ...s, signedIn: true, onboarded: true, tourDone: true }));
      ensure(c, 'T2', () => nav([['H1']], { overlay: mkRoute('T2') }), false);
    },
    gates: [{ target: btn('Start exploring'), hint: 'Tap **Start exploring**', consume: true }],
    say: 'and ends with a little celebration, because joining should feel fun, not like paperwork.',
  },

  /* 2 · Home */
  {
    id: 'greeting',
    ch: 2,
    phone: true,
    title: 'Hello, Mohammed.',
    text: "Home greets you by name, with today's date.",
    chips: ['Communication with a customer'],
    enter: (c) => {
      c.update(joined);
      c.setNav(nav([['H1']]));
    },
    highlight: [TOUR('greeting')],
    say: 'Home greets you by name.',
  },
  {
    id: 'carousel',
    ch: 2,
    phone: true,
    title: 'Your next event comes first.',
    text: 'Build-a-Bot Night is today. The next card peeks out, so you know you can swipe.',
    chips: ['Recognition over recall', 'Visual design: affordance'],
    enter: (c, f) => {
      if (f) c.update(joined);
      ensure(c, 'H1', () => nav([['H1']]), f);
    },
    highlight: [TOUR('my-events')],
    say: 'Your next event is right at the top, with the next card peeking so you know you can swipe.',
  },
  {
    id: 'suggested',
    ch: 2,
    phone: true,
    title: 'Picked from your interests.',
    text: 'Programming and astrophysics put tech and science events first.',
    chips: ['Persuasive: personalisation'],
    enter: (c, f) => {
      if (f) c.update(joined);
      ensure(c, 'H1', () => nav([['H1']]), f);
    },
    highlight: [TOUR('feed')],
    say: 'Below are suggestions based on the interests you just picked.',
  },
  {
    id: 'tabbar',
    ch: 2,
    phone: true,
    title: 'One tab bar, everywhere.',
    text: 'Grey icons when inactive, our woven logo when active.',
    chips: ['Consistency', 'Visual design: 60-30-10'],
    enter: (c, f) => {
      if (f) c.update(joined);
      ensure(c, 'H1', () => nav([['H1']]), f);
    },
    gates: [{ target: TOUR('tab-X1'), show: [TOUR('tabbar')], hint: 'Tap **Explore**' }],
    waitFor: (c) => c.current() === 'X1',
    say: 'And the tab bar is the same on every screen: grey when inactive, our woven logo when active.',
  },

  /* 3 · Explore → E1 → R1 → R2 */
  {
    id: 'filters',
    ch: 3,
    phone: true,
    title: 'The whole campus, two taps away.',
    text: 'Business, then Open seats. The results update live.',
    chips: ['Usability goal: Efficiency', 'Flexibility and efficiency'],
    enter: (c, f) => {
      c.update(joined);
      ensure(c, 'X1', () => nav([['X1']]), f);
    },
    gates: [
      { target: btn('Business'), hint: 'Tap **Business**' },
      { target: btn('Open seats'), hint: 'Tap **Open seats**' },
    ],
    autoNext: false,
    say: "Explore is the whole campus board. Two taps on chips and we're down to open business events, no typing.",
  },
  {
    id: 'pick',
    ch: 3,
    phone: true,
    title: 'Startup Weekend looks right.',
    text: 'One tap opens everything about it.',
    chips: ['Recognition over recall'],
    enter: (c, f) => ensure(c, 'X1', () => nav([['X1', { filters: { topic: 'business', openSeats: true } }]]), f),
    gates: [{ target: { css: 'button', text: 'Startup Weekend' }, hint: 'Tap **Startup Weekend**' }],
    waitFor: (c) => c.current() === 'E1',
    say: 'Startup Weekend:',
  },
  {
    id: 'seats',
    ch: 3,
    phone: true,
    title: 'Honest scarcity.',
    text: 'Only 4 seats left, “Few seats”, and the deadline, before you commit.',
    chips: ['Persuasive interface (honest scarcity)', 'Show status'],
    enter: (c, f) => ensure(c, 'E1', () => nav([['X1'], ['E1', { event: SW }]]), f),
    highlight: [TOUR('seats')],
    say: 'the seats bar shows honestly that only four are left,',
  },
  {
    id: 'social',
    ch: 3,
    phone: true,
    title: 'Social proof.',
    text: 'Rated 4.6 by 32 students, and 8 from your college are going.',
    chips: ['Social proof'],
    enter: (c, f) => ensure(c, 'E1', () => nav([['X1'], ['E1', { event: SW }]]), f),
    highlight: [P('rating'), P('friends')],
    say: 'and eight students from my college are going.',
  },
  {
    id: 'register',
    ch: 3,
    phone: true,
    title: 'Register never scrolls away.',
    text: 'The main action stays pinned to the bottom of the screen.',
    chips: ['Visibility: the main action never scrolls away'],
    enter: (c, f) => ensure(c, 'E1', () => nav([['X1'], ['E1', { event: SW }]]), f),
    gates: [
      {
        target: `${TOUR('register')} button`,
        hint: 'Tap **Register**',
        consume: true,
        after: (c) => c.setNav({ ...c.nav(), sheet: mkRoute('R1', { event: SW, demoError: true, pitchFix: true }) }),
      },
    ],
    say: 'Register stays at the bottom the whole time.',
  },
  {
    id: 'form',
    ch: 3,
    phone: true,
    title: 'The form already knows you.',
    text: 'Name, ID, major and email come locked from the university.',
    chips: ['Form fill-in guidelines', 'Prevent errors'],
    enter: (c, f) => ensure(c, 'R1', () => nav([['X1'], ['E1', { event: SW }]], { sheet: mkRoute('R1', { event: SW, demoError: true, pitchFix: true }) }), f),
    highlight: [P('locked')],
    say: 'The form already knows my name and ID;',
  },
  {
    id: 'validate',
    ch: 3,
    phone: true,
    title: 'Errors caught as you type.',
    text: 'A short number is flagged right away. Confirm lights up only when everything is valid.',
    chips: ['Prevent errors', 'Form fill-in guidelines'],
    enter: (c, f) => ensure(c, 'R1', () => nav([['X1'], ['E1', { event: SW }]], { sheet: mkRoute('R1', { event: SW, demoError: true, pitchFix: true }) }), f),
    gates: [
      { target: 'input[inputmode="tel"]', hint: 'Tap the **phone field** to fix it' },
      { target: btn('Code'), hint: 'Pick **Code** as your role' },
      { target: btn('Confirm registration'), hint: 'Tap **Confirm registration**' },
    ],
    waitFor: (c) => c.current() === 'R2',
    say: 'if I mistype my number it tells me right away, and Confirm only lights up when everything is valid.',
  },
  {
    id: 'ticket',
    ch: 3,
    phone: true,
    title: "You're in, Mohammed!",
    text: 'A real QR ticket, with reminders already on.',
    chips: ['Communication with a customer', 'Show status'],
    enter: (c, f) => {
      c.update(registered);
      ensure(c, 'R2', () => nav([['X1'], ['E1', { event: SW }], ['R2', { event: SW }]]), f);
    },
    gates: [{ target: btn('View in My Events'), show: ['[aria-label="Ticket QR code"]'], hint: 'Tap **View in My Events**' }],
    waitFor: (c) => c.current() === 'M1',
    option: { label: 'Show cancel (optional)', flag: 'cancel' },
    say: "And I'm in: a QR ticket, reminders already on.",
  },
  {
    id: 'cancel',
    ch: 3,
    phone: true,
    optional: 'cancel',
    title: '“Keep my spot” is the default.',
    text: 'Cancelling takes a deliberate second tap, and Undo stays for 5 seconds.',
    chips: ['Nielsen: User Control and Freedom (Action)'],
    enter: (c) => {
      c.update(registered);
      c.setNav(nav([['M1'], ['M3', { event: SW }]], { sheet: mkRoute('M4', { event: SW }) }));
    },
    gates: [{ target: btn('Cancel registration', true, true), show: [btn('Keep my spot')], hint: 'Tap **Cancel registration** to see Undo' }],
    say: 'If I change my mind, Keep my spot is the default,',
  },
  {
    id: 'undo',
    ch: 3,
    phone: true,
    optional: 'cancel',
    title: 'Undo, for five seconds.',
    text: 'Mistakes are cheap to reverse.',
    chips: ['User Control and Freedom'],
    gates: [{ target: btn('Undo'), hint: 'Tap **Undo**' }],
    live: (c) =>
      c.later(() => {
        c.update(registered);
        c.completeGate();
      }, 5200),
    say: 'and cancelling still gives me Undo.',
  },

  /* 4 · My Events */
  {
    id: 'myevents',
    ch: 4,
    phone: true,
    title: "Everything you're part of.",
    text: 'Upcoming, Past, Saved and Waitlist, each with a live count.',
    chips: ['Show status'],
    enter: (c, f) => {
      c.update((s) => ({ ...registered(joined(s)), settings: { ...s.settings, myEventsView: 'list' } }));
      ensure(c, 'M1', () => nav([['M1']]), f || c.nav().stack.length > 1);
    },
    highlight: ['[role="tablist"]'],
    say: "Everything I'm part of lives in My Events, with clear tabs.",
  },
  {
    id: 'views',
    ch: 4,
    phone: true,
    title: 'Five ways to see it.',
    text: 'List, cards, gallery, compact or calendar. Your choice is remembered.',
    chips: ['Flexibility and efficiency'],
    enter: (c, f) => ensure(c, 'M1', () => nav([['M1']]), f),
    gates: [
      { target: 'button[aria-label^="View:"]', hint: 'Tap the **view switcher**' },
      {
        target: { css: '[role="menuitemradio"]', text: 'Calendar', exact: true },
        hint: 'Choose **Calendar**',
        consume: true,
        after: (c) => {
          c.update((s) => ({ ...s, settings: { ...s.settings, myEventsView: 'calendar' } }));
          c.setNav(nav([['M1', { view: 'calendar' }]]));
        },
      },
    ],
    say: 'Switch to the calendar',
  },
  {
    id: 'clash',
    ch: 4,
    phone: true,
    title: 'Two events, same morning.',
    text: 'The Beach Clean-up and the Sustainability Challenge overlap on Saturday.',
    chips: ['Prevent errors', 'Flexibility and efficiency'],
    enter: (c, f) => {
      if (f) c.update((s) => ({ ...s, settings: { ...s.settings, myEventsView: 'calendar' } }));
      ensure(c, 'M1', () => nav([['M1', { view: 'calendar' }]]), f);
    },
    highlight: [P('day-2026-12-05')],
    say: "and you can see I've double-booked Saturday morning.",
  },
  {
    id: 'assistant',
    ch: 4,
    phone: true,
    title: 'Ask the assistant.',
    text: 'It checks your own events, finds the clash and offers to fix it.',
    chips: ['AI only uses your own events', 'Usability goal: Efficiency'],
    enter: (c, f) => ensure(c, 'M1', () => nav([['M1', { view: 'calendar' }]]), f),
    gates: [
      {
        target: btn(/^Ask AI/, false),
        hint: 'Tap **Ask AI**',
        consume: true,
        after: (c) => c.setNav({ ...c.nav(), stack: [...c.nav().stack, mkRoute('M5', { prefill: 'Do any of my events clash?' })], dir: 1 }),
      },
      { target: 'button[aria-label="Send"]', hint: '**Send** the question' },
    ],
    autoNext: false,
    doneHighlight: [answerBubble],
    say: "I don't have to work that out myself: I ask the assistant, and it finds the clash and offers to fix it.",
  },

  /* 5 · Feedback */
  {
    id: 'rate',
    ch: 5,
    phone: true,
    title: 'Rating takes thirty seconds.',
    text: 'Events you attended wait for your stars.',
    chips: ['Recognition over recall'],
    enter: (c) => {
      c.update((s) => ({ ...s, settings: { ...s.settings, myEventsView: 'list' } }));
      c.setNav(nav([['M1', { tab: 'past' }]]));
    },
    gates: [
      {
        target: btn('Rate'),
        hint: 'Tap **Rate** on China in the Eyes of Youth',
        consume: true,
        after: (c) => c.setNav({ ...c.nav(), stack: [...c.nav().stack, mkRoute('F1', { event: CHINA, prefill: REVIEW })], dir: 1 }),
      },
    ],
    say: 'After an event, rating takes thirty seconds:',
  },
  {
    id: 'review',
    ch: 5,
    phone: true,
    title: 'Stars, a chip, submit.',
    text: 'Every review is checked for insults before it is posted.',
    chips: ['Recognition over recall', 'Usability goal: Efficiency'],
    enter: (c, f) => ensure(c, 'F1', () => nav([['M1', { tab: 'past' }], ['F1', { event: CHINA, prefill: REVIEW }]]), f),
    gates: [
      { target: '[aria-label="4 stars"]', hint: 'Tap **4 stars**' },
      { target: btn('Great speaker'), hint: 'Tap **Great speaker**' },
      { target: btn('Submit review'), hint: 'Tap **Submit review**' },
    ],
    waitFor: (c) => c.current() === 'F2',
    say: 'stars, a quick chip, submit.',
  },
  {
    id: 'certificate',
    ch: 5,
    phone: true,
    title: 'Your certificate, one tap away.',
    text: 'A real PDF, made right on the phone.',
    chips: ['Rewarding', 'Closure'],
    enter: (c, f) => {
      c.update(rated);
      ensure(c, 'F2', () => nav([['M1', { tab: 'past' }], ['F2', { event: CHINA, stars: 4 }]]), f);
    },
    gates: [{ target: btn('Download certificate'), hint: 'Tap **Download certificate**' }],
    autoNext: false,
    say: "And the certificate is right there. That's the proof students usually chase by email.",
  },

  /* 6 · Clubs, then settings */
  {
    id: 'clubs',
    ch: 6,
    phone: true,
    tag: 'Extra',
    title: 'Events are a start.',
    text: 'Clubs are where students like Noor find their people.',
    chips: ['UX goal: Engaging'],
    enter: (c, f) => {
      c.update(rated);
      ensure(c, 'F2', () => nav([['M1', { tab: 'past' }], ['F2', { event: CHINA, stars: 4 }]]), f);
    },
    gates: [
      { target: btn('Done'), hint: 'Tap **Done**' },
      { target: TOUR('tab-C1'), hint: 'Tap **Clubs**' },
    ],
    waitFor: (c) => c.current() === 'C1',
    say: 'We went beyond events.',
  },
  {
    id: 'club-list',
    ch: 6,
    phone: true,
    tag: 'Extra',
    title: 'My clubs, Discover, Rankings.',
    text: 'Open clubs join in one tap. Rankings explain how they are scored.',
    chips: ['Belonging'],
    enter: (c, f) => ensure(c, 'C1', () => nav([['C1']]), f),
    gates: [{ target: btn('UoB Robotics Club', false), show: ['[role="tablist"]', btn('UoB Robotics Club', false)], hint: 'Tap **UoB Robotics Club**' }],
    waitFor: (c) => c.current() === 'C2',
    say: 'Clubs give students a home:',
  },
  {
    id: 'chat',
    ch: 6,
    phone: true,
    tag: 'Extra',
    title: 'Chat with your club.',
    text: 'Channels for announcements and ideas, inside the app.',
    chips: ['UX goal: Engaging', 'Belonging'],
    enter: (c, f) => ensure(c, 'C2', () => nav([['C1'], ['C2', { club: 'robotics-club' }]]), f),
    gates: [{ target: btn('Chat'), hint: 'Tap **Chat**' }],
    autoNext: false,
    doneHighlight: [channels],
    say: 'join, chat and find your people, which is exactly what Noor was missing.',
  },
  {
    id: 'settings',
    ch: 6,
    phone: true,
    title: "And it's yours.",
    text: 'Look, language, privacy and status, all in Settings.',
    chips: ['User control'],
    enter: (c, f) => ensure(c, 'C2', () => nav([['C1'], ['C2', { club: 'robotics-club' }]]), f),
    gates: [
      { target: backBtn, hint: 'Tap **Back**' },
      { target: TOUR('tab-S1'), hint: 'Tap **Settings**' },
      { target: btn('Appearance', false), hint: 'Tap **Appearance**' },
    ],
    waitFor: (c) => c.current() === 'S2',
    say: "And it's yours:",
  },
  {
    id: 'light',
    ch: 6,
    phone: true,
    title: 'Light mode, for everyone.',
    text: 'The app and this whole page switch together, live.',
    chips: ['Accessibility', 'User control'],
    enter: (c, f) => ensure(c, 'S2', () => nav([['S1'], ['S2']]), f),
    gates: [{ target: btn('Light'), hint: 'Tap **Light** and watch the whole page' }],
    autoNext: false,
    say: 'light or dark,',
  },
  {
    id: 'arabic',
    ch: 6,
    phone: true,
    title: 'Arabic, right to left.',
    text: 'The whole layout mirrors, set in IBM Plex Sans Arabic.',
    chips: ['Accessibility'],
    enter: (c) => c.setNav(nav([['S1'], ['S3']])),
    highlight: [{ css: 'button', text: 'العربية' }],
    live: (c) => {
      c.update((s) => ({ ...s, settings: { ...s.settings, language: 'en' } }));
      c.later(() => c.update((s) => ({ ...s, settings: { ...s.settings, language: 'ar' } })), 900);
      c.later(() => c.update((s) => ({ ...s, settings: { ...s.settings, language: 'en' } })), 2700);
    },
    say: 'Arabic with a right-to-left layout,',
  },
  {
    id: 'status',
    ch: 6,
    phone: true,
    title: 'Your status, your privacy.',
    text: '“Studying for finals” tells clubmates how you are. Privacy decides who sees it.',
    chips: ['User control', 'Privacy settings'],
    enter: (c) => {
      c.update((s) => ({ ...s, settings: { ...s.settings, language: 'en' }, profile: { ...s.profile, status: { emoji: '📚', text: 'Studying for finals', presence: 'dnd', clearAfter: 'never' } } }));
      c.setNav(nav([['S1'], ['P1']]));
    },
    gates: [{ panel: 'Finish demo', show: [textEl('Studying for finals')], hint: 'Click **Finish demo**' }],
    say: "privacy controls, and a status that shows how you're doing. It's a complete campus app.",
  },

  /* 7 · Value and call to action */
  { id: 'value', ch: 7, scene: 'value', title: 'Four problems, four answers.', say: 'So: four problems, four answers. One board instead of scattered posts, a way to find your people, always knowing where you stand, and every event counting after it ends.' },
  { id: 'cta', ch: 7, scene: 'cta', title: 'Your vote? Consider it registered.', say: "If that's the campus you want, scan the code, try it yourself, and vote Leaders. Your vote? Consider it registered." },
];

export const PROBLEMS = [
  { icon: '🧩', title: 'Scattered', line: 'Events are spread across WhatsApp groups, Instagram pages, emails and posters.', answer: 'One board', answerLine: 'Every event in one place, filtered in three taps.', answerIcon: '📋' },
  { icon: '🫥', title: 'Alone', line: 'There is no easy way to find people and clubs that share your interests.', answer: 'Your people', answerLine: 'Interests, suggestions and clubs with chat.', answerIcon: '🤝' },
  { icon: '❓', title: 'Uncertain', line: 'Is there still a seat? Did the time change? Does it clash with something else?', answer: 'Always in the know', answerLine: 'Live seats, change alerts and clash detection.', answerIcon: '🔔' },
  { icon: '🗂️', title: 'Forgotten', line: 'After an event, feedback goes nowhere and certificates and hours are hard to track.', answer: 'Every event counts', answerLine: 'Ratings that matter, certificates in one tap.', answerIcon: '🏅' },
];
