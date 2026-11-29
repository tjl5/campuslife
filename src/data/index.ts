import eventsJson from '../../data/events.json';
import clubsJson from '../../data/clubs.json';
import studentJson from '../../data/student.json';

export type Topic =
  | 'academic' | 'career' | 'tech' | 'business' | 'arts' | 'sports'
  | 'wellbeing' | 'volunteering' | 'clubs-social' | 'student-services';
export type EventType =
  | 'workshop' | 'seminar' | 'guest-lecture' | 'conference' | 'exhibition' | 'competition'
  | 'career-fair' | 'info-session' | 'performance' | 'tournament' | 'trip' | 'volunteering' | 'training';
export type Perk = 'certificate' | 'volunteer-hours' | 'food';
export type ExtraField = {
  label: string;
  kind: 'chips' | 'chips-multi' | 'checklist' | 'checkbox' | 'toggle' | 'text' | 'phone';
  options?: string[];
  required: boolean;
  showIf?: string;
};
export interface CLEvent {
  id: string;
  title: string;
  titleFull: string;
  titleAr: string;
  topic: Topic;
  type: EventType;
  date: string;
  endDate: string | null;
  start: string;
  end: string;
  venue: string;
  building: string;
  format: 'in-person' | 'online' | 'hybrid';
  organizer: string;
  organizerClubId: string | null;
  seatsTotal: number;
  seatsTaken: number;
  registrationCloses: string;
  cost: number;
  costNote: string | null;
  language: 'en' | 'ar';
  audience: string[];
  perks: Perk[];
  volunteerHours: number;
  shortDescription: string;
  description: string;
  agenda: { time: string; item: string }[];
  speaker: { name: string; role: string } | null;
  organizerQuestion: string | null;
  extraFields: ExtraField[];
  rating: { average: number; count: number; note?: string } | null;
  demoState: 'registered' | 'waitlist' | 'saved' | 'attended' | 'rated' | null;
  waitlistPosition: number | null;
  myRating: number | null;
  change: { field: string; from: string; to: string; reason: string; notifiedAt: string } | null;
  sourceUrl: string | null;
  sample: boolean;
}
export interface Club {
  id: string;
  name: string;
  nameAr: string;
  category: Topic;
  emoji: string;
  joinPolicy: 'open' | 'approval';
  members: number;
  rating: { average: number; count: number };
  rank: number;
  trend: 'up' | 'down' | 'same';
  demoMembership: 'member' | 'requested' | null;
  demoRole: string | null;
  description: string;
  coordinator: string;
  meets: string;
}
export type Student = typeof studentJson;

export const events = eventsJson as unknown as CLEvent[];
export const clubs = clubsJson as unknown as Club[];
export const student: Student = studentJson;

export const eventById = (id?: string | null) => events.find((e) => e.id === id);
export const clubById = (id?: string | null) => clubs.find((c) => c.id === id);

export const TOPICS: { id: Topic; label: string; short: string; emoji: string; color: string }[] = [
  { id: 'academic', label: 'Academic & Research', short: 'Academic', emoji: '📖', color: '#8E8E93' },
  { id: 'career', label: 'Career & Internships', short: 'Career', emoji: '💼', color: '#FF3A00' },
  { id: 'tech', label: 'Tech & Innovation', short: 'Tech', emoji: '💻', color: '#00BFFF' },
  { id: 'business', label: 'Business & Entrepreneurship', short: 'Business', emoji: '📈', color: '#AD54FF' },
  { id: 'arts', label: 'Arts & Culture', short: 'Arts', emoji: '🎨', color: '#FF52D9' },
  { id: 'sports', label: 'Sports & Fitness', short: 'Sports', emoji: '⚽', color: '#FF3A00' },
  { id: 'wellbeing', label: 'Health & Wellbeing', short: 'Wellbeing', emoji: '🧘', color: 'rgba(173,84,255,.7)' },
  { id: 'volunteering', label: 'Volunteering & Community', short: 'Volunteering', emoji: '🤝', color: '#00D37C' },
  { id: 'clubs-social', label: 'Clubs & Social', short: 'Clubs & Social', emoji: '🎉', color: '#FFD60A' },
  { id: 'student-services', label: 'Student Services', short: 'Student Services', emoji: '🎓', color: '#8E8E93' },
];
/** Specific interests shown under the topics in O4 / P2. Each one counts toward its topic for suggestions. */
export const INTEREST_TAGS: { id: string; label: string; emoji: string; topic: Topic; color: string }[] = [
  { id: 'programming', label: 'Programming', emoji: '⌨️', topic: 'tech', color: '#00BFFF' },
  { id: 'astrophysics', label: 'Astrophysics', emoji: '🔭', topic: 'academic', color: '#AD54FF' },
  { id: 'robotics', label: 'Robotics', emoji: '🤖', topic: 'tech', color: '#00BFFF' },
  { id: 'ai', label: 'AI & Data', emoji: '🧠', topic: 'tech', color: '#00BFFF' },
  { id: 'photography', label: 'Photography', emoji: '📷', topic: 'arts', color: '#FF52D9' },
  { id: 'startups', label: 'Startups', emoji: '🚀', topic: 'business', color: '#AD54FF' },
];
export const tagInfo = (id: string) => INTEREST_TAGS.find((x) => x.id === id);
export const topicInfo = (t: Topic) => TOPICS.find((x) => x.id === t)!;

export const TYPES: { id: EventType; label: string }[] = [
  { id: 'workshop', label: 'Workshop' },
  { id: 'seminar', label: 'Seminar/Talk' },
  { id: 'guest-lecture', label: 'Guest lecture' },
  { id: 'conference', label: 'Conference' },
  { id: 'exhibition', label: 'Exhibition' },
  { id: 'competition', label: 'Competition/Hackathon' },
  { id: 'career-fair', label: 'Career fair' },
  { id: 'info-session', label: 'Info session' },
  { id: 'performance', label: 'Performance/Show' },
  { id: 'tournament', label: 'Tournament/Match' },
  { id: 'trip', label: 'Trip/Field visit' },
  { id: 'volunteering', label: 'Volunteering' },
  { id: 'training', label: 'Training/Certification' },
];
export const typeLabel = (t: EventType) => {
  const l = TYPES.find((x) => x.id === t)?.label ?? t;
  return l.split('/')[0];
};

export const BUILDINGS = Array.from(new Set(events.map((e) => e.building))).sort((a, b) =>
  a === 'Off campus' ? 1 : b === 'Off campus' ? -1 : a.localeCompare(b),
);
export const ORGANIZERS = Array.from(new Set(events.map((e) => e.organizer))).sort();

/** Short venue for cards: "Robotics Lab, College of Engineering" → "Robotics Lab". */
export function shortVenue(v: string): string {
  let s = v.split('(')[0].trim();
  const parts = s.split(',').map((p) => p.trim());
  if (parts.length > 1 && /^(College|near)/.test(parts[1])) s = parts[0];
  return s;
}

const coverUrls = import.meta.glob('../../assets/events/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const thumbUrls = import.meta.glob('../../assets/events/thumbs/*.{webp,jpg}', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export function coverOf(id: string) {
  return { webp: coverUrls[`../../assets/events/${id}.webp`], jpg: coverUrls[`../../assets/events/${id}.jpg`] };
}
export function thumbOf(id: string) {
  return { webp: thumbUrls[`../../assets/events/thumbs/${id}.webp`], jpg: thumbUrls[`../../assets/events/thumbs/${id}.jpg`] };
}
