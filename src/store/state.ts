import { clubs, events, Topic } from '../data';

export type RegStatus = 'registered' | 'waitlist' | 'attended' | 'rated';
export interface Rating {
  overall: number;
  content?: number;
  organization?: number;
  venue?: number;
  chips: string[];
  text: string;
  anonymous: boolean;
}
export interface Reg {
  status: RegStatus;
  position?: number;
  answers?: Record<string, unknown>;
  reminders: { day: boolean; hour: boolean };
  rating?: Rating;
  myRating?: number;
  at?: string;
}
export type Presence = 'online' | 'away' | 'dnd' | 'invisible';
export type MyEventsView = 'list' | 'cards' | 'gallery' | 'compact' | 'calendar';
export type ThemePref = 'system' | 'light' | 'dark';
export interface Settings {
  theme: ThemePref;
  textScale: number;
  reduceMotion: boolean;
  myEventsView: MyEventsView;
  weekStart: 0 | 1;
  language: string;
  showSeats: boolean;
  compactCards: boolean;
  translateDescriptions: boolean;
  privacy: {
    visibility: 'members' | 'officers';
    showStatus: boolean;
    showClubs: boolean;
    showEvents: boolean;
    showBadges: boolean;
    dms: 'members' | 'nobody';
  };
  notif: {
    reminders: boolean;
    remindDay: boolean;
    remindHour: boolean;
    changes: boolean;
    waitlist: boolean;
    certificates: boolean;
    digest: 'daily' | 'off';
    clubNews: boolean;
    clubChat: 'mentions' | 'all';
    quiet: boolean;
  };
}
export interface Profile {
  photo: string | null;
  bio: string;
  status: { emoji: string; text: string; presence: Presence; clearAfter: string };
  interests: Topic[];
  /** specific interests (INTEREST_TAGS ids) */
  tags: string[];
  goals: string[];
  freeTimes: string[];
  hiddenClubs: string[];
  volunteerHoursExtra: number;
}
export interface ClubState {
  membership: 'member' | 'requested' | null;
  role: string | null;
  requestedAt?: number;
  approvedAt?: string;
}
export interface ChatMessage {
  id: string;
  author: string;
  text: string;
  at: string;
  mine?: boolean;
  replyTo?: string;
  reactions?: Record<string, number>;
}
export interface ClubReview {
  overall: number;
  organization?: number;
  communication?: number;
  events?: number;
  text: string;
  anonymous: boolean;
  at: string;
}
export type AppStatus = 'submitted' | 'team' | 'review' | 'coordinator' | 'approved' | 'changes';
export interface Application {
  step: number;
  draft: {
    name: string;
    category: Topic | '';
    emoji: string;
    oneLiner: string;
    mission: string;
    activities: string;
    perMonth: number;
    founders: string[];
    president: string;
    officers: string[];
    coordinator: string;
    agree: boolean;
  };
  status: AppStatus | null;
  submittedAt?: string;
}
export interface State {
  version: number;
  signedIn: boolean;
  onboarded: boolean;
  regs: Record<string, Reg>;
  saved: string[];
  profile: Profile;
  settings: Settings;
  clubs: Record<string, ClubState>;
  clubReviews: Record<string, ClubReview>;
  chat: Record<string, ChatMessage[]>;
  application: Application;
  tourDone: boolean;
  recentSearches: string[];
  notifRead: string[];
  notifDeleted: string[];
  notifUnread: string[];
  lastSeenVersion: string | null;
  certificatesDownloaded: string[];
  blocked: string[];
}

export const STORAGE_KEY = 'campuslife.v1';

export function initialState(): State {
  const regs: Record<string, Reg> = {};
  const saved: string[] = [];
  for (const e of events) {
    const reminders = { day: true, hour: true };
    if (e.demoState === 'registered') regs[e.id] = { status: 'registered', reminders };
    else if (e.demoState === 'waitlist') regs[e.id] = { status: 'waitlist', position: e.waitlistPosition ?? 3, reminders };
    else if (e.demoState === 'attended') regs[e.id] = { status: 'attended', reminders };
    else if (e.demoState === 'rated') regs[e.id] = { status: 'rated', reminders, myRating: e.myRating ?? 5 };
    else if (e.demoState === 'saved') saved.push(e.id);
  }
  const clubState: Record<string, ClubState> = {};
  for (const c of clubs) clubState[c.id] = { membership: c.demoMembership, role: c.demoRole };
  return {
    version: 2,
    signedIn: true,
    onboarded: true,
    regs,
    saved,
    profile: {
      photo: null,
      bio: 'Second-year computer science student into programming and astrophysics.',
      status: { emoji: '🎯', text: 'Looking for events', presence: 'online', clearAfter: 'never' },
      interests: ['tech', 'academic', 'volunteering', 'career'],
      tags: ['programming', 'astrophysics'],
      goals: ['Learn new skills', 'Meet people', 'Earn volunteer hours'],
      freeTimes: ['Afternoon', 'Evening'],
      hiddenClubs: [],
      volunteerHoursExtra: 0,
    },
    settings: {
      theme: 'system',
      textScale: 1,
      reduceMotion: false,
      myEventsView: 'list',
      weekStart: 0,
      language: 'en',
      showSeats: true,
      compactCards: false,
      translateDescriptions: false,
      privacy: { visibility: 'members', showStatus: true, showClubs: true, showEvents: true, showBadges: true, dms: 'members' },
      notif: {
        reminders: true, remindDay: true, remindHour: true, changes: true, waitlist: true, certificates: true,
        digest: 'daily', clubNews: true, clubChat: 'mentions', quiet: false,
      },
    },
    clubs: clubState,
    clubReviews: {},
    chat: {},
    application: {
      step: 0,
      draft: {
        name: '', category: '', emoji: '🧩', oneLiner: '', mission: '', activities: '', perMonth: 2,
        founders: [], president: '', officers: [], coordinator: '', agree: false,
      },
      status: null,
    },
    tourDone: true,
    recentSearches: ['Hackathon', 'Volunteering', 'Robotics Club'],
    notifRead: [],
    notifDeleted: [],
    notifUnread: [],
    lastSeenVersion: '1.1',
    certificatesDownloaded: [],
    blocked: [],
  };
}

/** Starting point for "New student": signed out, onboarding not done, tour not seen, no profile extras. */
export function newStudentState(): State {
  const s = initialState();
  return {
    ...s,
    signedIn: false,
    onboarded: false,
    tourDone: false,
    profile: { ...s.profile, bio: '', interests: [], tags: [], goals: [], freeTimes: [], status: { emoji: '', text: '', presence: 'online', clearAfter: 'never' } },
  };
}
