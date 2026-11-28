import { AnimatePresence, motion } from 'motion/react';
import { ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import extras from '../../../data/club-extras.json';
import { Club, clubById, clubs, events, student, topicInfo, TOPICS, Topic } from '../../data';
import { useNav, useRoute, useViewport } from '../../app/nav';
import { isUpcoming, startOf } from '../../lib/events';
import { now } from '../../lib/clock';
import { ago, dayShort, time12 } from '../../lib/format';
import { t, useT } from '../../lib/i18n';
import type { AppStatus, ChatMessage, State } from '../../store/state';
import { useStore } from '../../store/store';
import { Avatar } from '../../ui/Avatar';
import { Icon } from '../../ui/Icon';
import { Button, Checkbox, Chip, CircleButton, EmptyState, Group, HScroll, Menu, MenuItem, Row, Sheet, Stars, Tag, TextField, Toggle } from '../../ui/kit';
import { Page } from '../../ui/TopBar';
import { EventSlimCard } from '../shared/EventCards';
import { ReviewWarning, useModeratedText } from '../feedback/Feedback';
import s from './Clubs.module.css';

/* ---------- data helpers ---------- */
export interface Person {
  id: string;
  name: string;
  major: string;
  year: number;
  bio: string;
  status: { emoji: string; text: string; presence: string };
  clubs: Record<string, string>;
  badges: string[];
}
export const people = extras.people as unknown as Person[];
export const personById = (id?: string) => people.find((p) => p.id === id);
type Channel = { id: string; name: string; officersOnly?: boolean; unread: number };
export const channelsOf = (club: string): Channel[] => ((extras.channels as any)[club] ?? extras.channels.default) as Channel[];
const seedMessages = (key: string): (ChatMessage & { pinned?: boolean })[] =>
  (((extras.messages as any)[key] ?? []) as any[]).map((m) => ({ ...m, at: m.at }));
const postsOf = (club: string) => (((extras.posts as any)[club] ?? []) as { id: string; author: string; at: string; text: string; eventId?: string; reactions?: Record<string, number> }[]);
const reviewsOf = (club: string) => (((extras.reviews as any)[club] ?? extras.reviews.default) as { author: string; stars: number; text: string; at: string }[]);
export const membersOf = (club: string) => people.filter((p) => p.clubs[club]);
const ROLE_ORDER = ['President', 'Officer', 'Member'];

function myRole(st: State, club: string) {
  return st.clubs[club]?.membership === 'member' ? st.clubs[club].role ?? 'Member' : null;
}
function nextClubEvent(club: string) {
  return events.filter((e) => e.organizerClubId === club && isUpcoming(e)).sort((a, b) => startOf(a).getTime() - startOf(b).getTime())[0];
}

export function ClubLogo({ c, size = 52 }: { c: Club; size?: number }) {
  const col = topicInfo(c.category).color;
  return (
    <span className={s.logo} style={{ width: size, height: size, fontSize: size * 0.5, background: `linear-gradient(135deg, ${col}, color-mix(in srgb, ${col} 55%, #000))` }} aria-hidden>
      {c.emoji}
    </span>
  );
}

function useJoin() {
  const { state, update } = useStore();
  const nav = useNav();
  return (c: Club) => {
    const cur = state.clubs[c.id]?.membership;
    if (cur === 'member') return;
    if (cur === 'requested') {
      update((x) => ({ ...x, clubs: { ...x.clubs, [c.id]: { membership: null, role: null } } }));
      nav.toast({ text: 'Request withdrawn' });
      return;
    }
    if (c.joinPolicy === 'open') {
      update((x) => ({ ...x, clubs: { ...x.clubs, [c.id]: { membership: 'member', role: 'Member' } } }));
      nav.toast({ text: `You joined ${c.name}` });
    } else {
      update((x) => ({ ...x, clubs: { ...x.clubs, [c.id]: { membership: 'requested', role: null, requestedAt: Date.now() } } }));
      nav.toast({ text: 'Request sent. Officers usually reply within a day.' });
    }
  };
}

/** Auto-approves join requests 5 s after they are sent (demo). Mounted once per store. */
export function ClubAutoApprove() {
  const { state, update } = useStore();
  useEffect(() => {
    const timers: number[] = [];
    for (const [id, c] of Object.entries(state.clubs)) {
      if (c.membership === 'requested' && c.requestedAt) {
        const wait = Math.max(0, c.requestedAt + 5000 - Date.now());
        timers.push(
          window.setTimeout(() => {
            update((x) =>
              x.clubs[id]?.membership === 'requested'
                ? { ...x, clubs: { ...x.clubs, [id]: { membership: 'member', role: 'Member', approvedAt: now().toISOString() } }, notifRead: x.notifRead.filter((n) => n !== 'joined-' + id) }
                : x,
            );
          }, wait),
        );
      }
    }
    return () => timers.forEach((t) => window.clearTimeout(t));
  }, [state.clubs, update]);
  return null;
}

/* ---------- C1 Clubs ---------- */
const APP_STEPS: { id: AppStatus; label: string }[] = [
  { id: 'submitted', label: 'Submitted' },
  { id: 'team', label: 'Founding team confirmed' },
  { id: 'review', label: 'Under review by Student Affairs' },
  { id: 'coordinator', label: 'Coordinator assigned' },
  { id: 'approved', label: 'Approved 🎉' },
];
const STATUS_SHORT: Record<string, string> = { submitted: 'Submitted', team: 'Team confirmed', review: 'Under review', coordinator: 'Coordinator assigned', approved: 'Approved', changes: 'Changes requested' };

export function ClubsScreen() {
  const { state } = useStore();
  const nav = useNav();
  const route = useRoute();
  useT();
  const [tab, setTab] = useState<'mine' | 'discover' | 'rankings'>(route.params.tab ?? (Object.values(state.clubs).some((c) => c.membership === 'member') ? 'mine' : 'discover'));
  const [q, setQ] = useState('');
  const [cat, setCat] = useState<Topic | 'all'>('all');
  const [how, setHow] = useState(false);
  const join = useJoin();
  const mine = clubs.filter((c) => state.clubs[c.id]?.membership === 'member');
  const app = state.application;

  return (
    <Page
      large
      title={t('Clubs')}
      headerExtra={
        <div className={s.c1Head}>
          <Button size="sm" variant="secondary" icon="plus" onClick={() => nav.push(app.status ? 'C7' : 'C6')}>
            {t('New club')}
          </Button>
          {app.status && (
            <button className={s.appBanner} onClick={() => nav.push('C7')}>
              <span>📝</span>
              <span>
                Your club application: <b>{STATUS_SHORT[app.status]}</b>
              </span>
              <Icon name="forward" size={16} />
            </button>
          )}
          {!app.status && app.step > 0 && (
            <button className={s.appBanner} onClick={() => nav.push('C6')}>
              <span>✏️</span>
              <span>
                Continue your club application draft (step {app.step + 1} of 5)
              </span>
              <Icon name="forward" size={16} />
            </button>
          )}
          <div className={s.tabs} role="tablist">
            {(
              [
                ['mine', 'My clubs'],
                ['discover', 'Discover'],
                ['rankings', 'Rankings'],
              ] as const
            ).map(([id, label]) => (
              <button key={id} role="tab" aria-selected={tab === id} className={`${s.tab} ${tab === id ? s.tabOn : ''}`} onClick={() => setTab(id)}>
                {t(label)}
                {tab === id && <motion.span layoutId={`clubtab-${nav.instanceId}`} className={s.tabLine} />}
              </button>
            ))}
          </div>
        </div>
      }
    >
      {tab === 'mine' &&
        (mine.length === 0 ? (
          <EmptyState emoji="🧑‍🤝‍🧑" title="You haven't joined a club yet" text="Find your people in Discover." action="Discover clubs" onAction={() => setTab('discover')} />
        ) : (
          <div className={s.list}>
            {mine.map((c) => {
              const nx = nextClubEvent(c.id);
              const unread = channelsOf(c.id).reduce((x, ch) => x + ch.unread, 0);
              return (
                <button key={c.id} className={s.clubRow} onClick={() => nav.push('C2', { club: c.id })}>
                  <ClubLogo c={c} />
                  <span className={s.clubText}>
                    <span className={s.clubName}>
                      {c.name} <Tag tone={state.clubs[c.id].role === 'Member' ? 'grey' : 'purple'}>{state.clubs[c.id].role}</Tag>
                    </span>
                    <span className={s.meta}>{nx ? `Next: ${nx.title}, ${dayShort(nx.date).split(' ')[0]}` : c.meets}</span>
                  </span>
                  {unread > 0 && <span className={s.unread}>{unread}</span>}
                </button>
              );
            })}
          </div>
        ))}
      {tab === 'discover' && (
        <>
          <div className={s.search}>
            <Icon name="search" size={18} />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search clubs" aria-label="Search clubs" />
          </div>
          <CatChips value={cat} onChange={setCat} />
          <div className={s.grid}>
            {clubs
              .filter((c) => (cat === 'all' || c.category === cat) && c.name.toLowerCase().includes(q.toLowerCase()))
              .map((c) => {
                const m = state.clubs[c.id]?.membership;
                return (
                  <div key={c.id} className={s.clubCard}>
                    <button className={s.cardMain} onClick={() => nav.push('C2', { club: c.id })}>
                      <ClubLogo c={c} size={56} />
                      <span className={s.clubText}>
                        <span className={s.clubName}>{c.name}</span>
                        <span className={s.meta}>
                          {c.members} members · ★ {c.rating.average}
                        </span>
                        <span className={s.desc}>{c.description}</span>
                      </span>
                    </button>
                    <Button size="sm" variant={m ? 'tinted' : 'primary'} onClick={() => join(c)} disabled={m === 'member'}>
                      {m === 'member' ? t('Joined') + ' ✓' : m === 'requested' ? t('Requested') : c.joinPolicy === 'open' ? t('Join') : t('Request to join')}
                    </Button>
                  </div>
                );
              })}
          </div>
        </>
      )}
      {tab === 'rankings' && (
        <>
          <CatChips value={cat} onChange={setCat} />
          <button className={s.how} onClick={() => setHow(true)}>
            <Icon name="info" size={16} /> How rankings work
          </button>
          <div className={s.list}>
            {[...clubs]
              .filter((c) => cat === 'all' || c.category === cat)
              .sort((a, b) => a.rank - b.rank)
              .map((c, i) => (
                <button key={c.id} className={s.rankRow} onClick={() => nav.push('C2', { club: c.id })}>
                  <span className={`${s.rank} ${i < 3 ? s['rank' + (i + 1)] : ''}`}>{cat === 'all' ? c.rank : i + 1}</span>
                  <ClubLogo c={c} size={44} />
                  <span className={s.clubText}>
                    <span className={s.clubName}>{c.name}</span>
                    <span className={s.meta}>{topicInfo(c.category).short}</span>
                  </span>
                  <span className={s.score}>{score(c)}</span>
                  <span className={`${s.trend} ${s['trend_' + c.trend]}`} aria-label={`Trend ${c.trend}`}>
                    <Icon name={c.trend === 'up' ? 'arrowUp' : c.trend === 'down' ? 'arrowDown' : 'dash'} size={16} stroke={2.6} />
                  </span>
                </button>
              ))}
          </div>
        </>
      )}
      <AnimatePresence>
        {how && (
          <Sheet onClose={() => setHow(false)} title="How rankings work">
            <p className={s.howText}>Each club gets a score out of 100, updated on the 1st of every month:</p>
            <div className={s.formula}>
              {[
                ['⭐', 'Average review rating, last 6 months', '40%'],
                ['📅', 'Events hosted', '20%'],
                ['🙋', 'Attendance rate', '20%'],
                ['📈', 'Member growth', '20%'],
              ].map(([e, l, p]) => (
                <div key={l}>
                  <span>{e}</span>
                  <span>{l}</span>
                  <b>{p}</b>
                </div>
              ))}
            </div>
            <p className={s.howText}>Arrows compare with last month. Only verified members can review a club, once per semester.</p>
            <Button full onClick={() => setHow(false)}>
              Got it
            </Button>
          </Sheet>
        )}
      </AnimatePresence>
    </Page>
  );
}
const score = (c: Club) => Math.round(c.rating.average * 8 + Math.min(20, c.members / 8) + 40 - c.rank * 3);

function CatChips({ value, onChange }: { value: Topic | 'all'; onChange: (v: Topic | 'all') => void }) {
  return (
    <HScroll className={s.cats}>
      <Chip size="sm" selected={value === 'all'} onClick={() => onChange('all')}>
        All
      </Chip>
      {TOPICS.filter((tp) => clubs.some((c) => c.category === tp.id)).map((tp) => (
        <Chip key={tp.id} size="sm" selected={value === tp.id} onClick={() => onChange(tp.id)} color={tp.color}>
          {tp.short}
        </Chip>
      ))}
    </HScroll>
  );
}

/* ---------- C2 Club page ---------- */
type ClubTab = 'news' | 'events' | 'chat' | 'members' | 'reviews';
export function ClubPage() {
  const route = useRoute();
  const nav = useNav();
  const { state, update } = useStore();
  useT();
  const c = clubById(route.params.club) ?? clubs[0];
  const [tab, setTab] = useState<ClubTab>(route.params.tab ?? 'news');
  const [menu, setMenu] = useState(false);
  const [mq, setMq] = useState('');
  const m = state.clubs[c.id]?.membership;
  const role = myRole(state, c.id);
  const join = useJoin();
  const member = m === 'member';
  const ups = events.filter((e) => e.organizerClubId === c.id && isUpcoming(e));
  const past = events.filter((e) => e.organizerClubId === c.id && !isUpcoming(e));
  const myReview = state.clubReviews[c.id];
  const revs = reviewsOf(c.id);
  const dist = [5, 4, 3, 2, 1].map((st) => {
    const base = st === 5 ? 0.68 : st === 4 ? 0.22 : st === 3 ? 0.07 : st === 2 ? 0.02 : 0.01;
    return { st, n: Math.round(c.rating.count * base * (c.rating.average / 4.7)) };
  });
  const members = membersOf(c.id);

  return (
    <Page title={c.name} floatingHeader hideHeaderTitle={false}>
      <div className={s.banner} style={{ background: `linear-gradient(135deg, ${topicInfo(c.category).color}, color-mix(in srgb, ${topicInfo(c.category).color} 35%, #000))` }}>
        <span className={s.bannerEmoji}>{c.emoji}</span>
      </div>
      <div className={s.c2Head}>
        <ClubLogo c={c} size={84} />
        <h1>{c.name}</h1>
        <p className={s.meta}>
          {topicInfo(c.category).label} · ★ {c.rating.average} ({c.rating.count} reviews) · {c.members + (member && !c.demoMembership ? 1 : 0)} members
        </p>
        <p className={s.coord}>
          Coordinator: {c.coordinator} <span className={s.faculty}>Faculty</span>
        </p>
        <p className={s.desc2}>{c.description}</p>
        <p className={s.meets}>
          <Icon name="clock" size={15} /> Meets {c.meets}
        </p>
        <div className={s.mainBtn}>
          {member ? (
            <div style={{ position: 'relative' }}>
              <Button variant="secondary" onClick={() => setMenu(true)}>
                {t('Joined')} <Icon name="chevronDown" size={16} />
              </Button>
              <Menu open={menu} onClose={() => setMenu(false)} align="start">
                <MenuItem onClick={() => { setMenu(false); nav.push('S5'); }} icon="bell">
                  Notification settings
                </MenuItem>
                <MenuItem danger onClick={() => { setMenu(false); nav.openSheet('C8', { club: c.id }); }} icon="logout">
                  {t('Leave club')}
                </MenuItem>
              </Menu>
            </div>
          ) : (
            <Button variant={m === 'requested' ? 'tinted' : 'primary'} onClick={() => join(c)}>
              {m === 'requested' ? `${t('Requested')} · Withdraw` : c.joinPolicy === 'open' ? t('Join') : t('Request to join')}
            </Button>
          )}
          {role && role !== 'Member' && <Tag tone="purple">{role}</Tag>}
        </div>
        {m === 'requested' && <p className={s.reqNote}>This club approves new members. You'll get a notification when they accept.</p>}
      </div>

      <HScroll className={s.c2Tabs}>
        {(['news', 'events', 'chat', 'members', 'reviews'] as ClubTab[]).map((x) => (
          <Chip key={x} selected={tab === x} onClick={() => setTab(x)}>
            {t(x[0].toUpperCase() + x.slice(1))}
          </Chip>
        ))}
      </HScroll>

      <div className={s.tabBody}>
        {tab === 'news' && (
          <>
            {role && role !== 'Member' && (
              <Button size="sm" variant="secondary" icon="plus" onClick={() => nav.toast({ text: 'Post composer: officers only (demo)' })}>
                Post
              </Button>
            )}
            {postsOf(c.id).length === 0 && <EmptyState emoji="📰" title="No posts yet" />}
            {postsOf(c.id).map((p) => (
              <Post key={p.id} p={p} />
            ))}
          </>
        )}
        {tab === 'events' && (
          <>
            <h3 className={s.sub}>Upcoming</h3>
            {ups.length ? ups.map((e) => <EventSlimCard key={e.id} e={e} onOpen={() => nav.push('E1', { event: e.id })} />) : <p className={s.none}>No upcoming events.</p>}
            {past.length > 0 && <h3 className={s.sub}>Past</h3>}
            {past.map((e) => (
              <EventSlimCard key={e.id} e={e} onOpen={() => nav.push('E1', { event: e.id })} />
            ))}
          </>
        )}
        {tab === 'chat' &&
          (member ? (
            <>
              <Group>
                {channelsOf(c.id).map((ch) => (
                  <Row
                    key={ch.id}
                    icon={<Icon name="hash" size={20} />}
                    label={ch.name}
                    sub={ch.officersOnly ? 'Officers post here' : lastMessage(state, c.id, ch.id)}
                    value={ch.unread ? <span className={s.unread}>{ch.unread}</span> : undefined}
                    onClick={() => nav.push('C3', { club: c.id, channel: ch.id })}
                  />
                ))}
              </Group>
              <Button size="sm" variant="secondary" icon="plus" onClick={() => nav.toast({ text: 'Channel suggestion sent to the officers' })}>
                Suggest a channel
              </Button>
            </>
          ) : (
            <Locked onJoin={() => join(c)} label={c.joinPolicy === 'open' ? 'Join' : 'Request to join'} />
          ))}
        {tab === 'members' &&
          (member ? (
            <>
              <div className={s.search} style={{ margin: 0 }}>
                <Icon name="search" size={18} />
                <input value={mq} onChange={(e) => setMq(e.target.value)} placeholder="Search members" aria-label="Search members" />
              </div>
              <Group label="Coordinator">
                <Row icon={<Avatar name={c.coordinator} size={36} />} label={c.coordinator} value={<span className={s.faculty}>Faculty</span>} />
              </Group>
              {ROLE_ORDER.map((r) => {
                const list = [...members.filter((p) => p.clubs[c.id] === r && p.name.toLowerCase().includes(mq.toLowerCase()))];
                const meHere = r === (role === 'President' || role === 'Officer' ? role : 'Member') && student.name.toLowerCase().includes(mq.toLowerCase());
                if (!list.length && !meHere) return null;
                return (
                  <Group key={r} label={r === 'Member' ? 'Members' : r === 'Officer' ? 'Officers' : 'President'}>
                    {meHere && <Row icon={<Avatar size={36} presence />} label={`${student.name} (you)`} sub={`${state.profile.status.emoji} ${state.profile.status.text}`} onClick={() => nav.push('P1')} />}
                    {list.map((p) => (
                      <Row key={p.id} icon={<Avatar name={p.name} size={36} presence={p.status.presence} />} label={p.name} sub={`${p.status.emoji} ${p.status.text || p.major}`} onClick={() => nav.push('C4', { club: c.id, member: p.id })} />
                    ))}
                  </Group>
                );
              })}
            </>
          ) : (
            <Locked onJoin={() => join(c)} label={c.joinPolicy === 'open' ? 'Join' : 'Request to join'} />
          ))}
        {tab === 'reviews' && (
          <>
            <div className={s.ratingSum}>
              <div>
                <span className={s.big}>{c.rating.average}</span>
                <Stars value={Math.round(c.rating.average)} size={18} gap={2} />
                <span className={s.meta}>{c.rating.count} reviews</span>
              </div>
              <div className={s.bars}>
                {dist.map((d) => (
                  <div key={d.st}>
                    <span>{d.st}</span>
                    <span className={s.barTrack}>
                      <span style={{ width: `${(d.n / c.rating.count) * 100}%` }} />
                    </span>
                  </div>
                ))}
              </div>
            </div>
            {member && (
              <Button variant="secondary" icon="pencil" onClick={() => nav.push('C5', { club: c.id })}>
                {myReview ? 'Edit your review' : t('Write a review')}
              </Button>
            )}
            {myReview && <ReviewCard author={myReview.anonymous ? 'Anonymous (you)' : `${student.name} (you)`} stars={myReview.overall} text={myReview.text} at={myReview.at.slice(0, 10)} />}
            {revs.map((r, i) => (
              <ReviewCard key={i} {...r} />
            ))}
          </>
        )}
      </div>
    </Page>
  );
}
function lastMessage(st: State, club: string, ch: string) {
  const key = `${club}/${ch}`;
  const all = [...seedMessages(key), ...(st.chat[key] ?? [])];
  const m = all[all.length - 1];
  if (!m) return 'No messages yet';
  const who = m.mine ? 'You' : personById(m.author)?.name.split(' ')[0] ?? m.author;
  return `${who}: ${m.text}`;
}
function Locked({ onJoin, label }: { onJoin: () => void; label: string }) {
  return (
    <EmptyState emoji="🔒" title="Join to see this" text="Chat and the member list are for club members only.">
      <Button onClick={onJoin}>{label}</Button>
    </EmptyState>
  );
}
function ReviewCard({ author, stars, text, at }: { author: string; stars: number; text: string; at: string }) {
  return (
    <div className={s.review}>
      <div className={s.reviewHead}>
        <Avatar name={author} size={32} />
        <strong>{author}</strong>
        <Stars value={stars} size={14} gap={1} />
      </div>
      {text && <p>{text}</p>}
      <span className={s.meta}>{dayShort(at)}</span>
    </div>
  );
}
function Post({ p }: { p: { id: string; author: string; at: string; text: string; eventId?: string; reactions?: Record<string, number> } }) {
  const nav = useNav();
  const [mine, setMine] = useState<string | null>(null);
  const a = personById(p.author);
  const e = events.find((x) => x.id === p.eventId);
  return (
    <article className={s.post}>
      <div className={s.postHead}>
        <Avatar name={a?.name ?? p.author} size={38} />
        <div>
          <strong>{a?.name}</strong>
          <span className={s.meta}>
            {a && Object.values(a.clubs)[0]} · {ago(p.at)}
          </span>
        </div>
      </div>
      <p>{p.text}</p>
      {e && (
        <button className={s.postEvent} onClick={() => nav.push('E1', { event: e.id })}>
          <EventCoverLazy id={e.id} />
        </button>
      )}
      <div className={s.reactions}>
        {Object.entries(p.reactions ?? {}).map(([em, n]) => (
          <button key={em} className={`${s.reaction} ${mine === em ? s.reactionOn : ''}`} onClick={() => setMine(mine === em ? null : em)}>
            {em} {n + (mine === em ? 1 : 0)}
          </button>
        ))}
        <button className={s.reaction} onClick={() => setMine(mine === '👍' ? null : '👍')} aria-label="Add reaction">
          {mine === '👍' ? '👍 1' : '＋'}
        </button>
      </div>
    </article>
  );
}
import { EventCover } from '../../ui/kit';
function EventCoverLazy({ id }: { id: string }) {
  const e = events.find((x) => x.id === id)!;
  return <EventCover e={e} radius={18} />;
}

/* ---------- C3 Discussion channel ---------- */
const REACTS = ['👍', '❤️', '😂', '🔥', '🎉'];
export function ChannelScreen() {
  const route = useRoute();
  const nav = useNav();
  const { state, update } = useStore();
  const c = clubById(route.params.club) ?? clubs[0];
  const dm = String(route.params.channel ?? '').startsWith('dm-');
  const ch = dm ? null : channelsOf(c.id).find((x) => x.id === route.params.channel) ?? channelsOf(c.id)[0];
  const key = dm ? String(route.params.channel) : `${c.id}/${ch!.id}`;
  const dmPerson = dm ? personById(String(route.params.channel).slice(3)) : null;
  const role = myRole(state, c.id);
  const officer = role === 'President' || role === 'Officer';
  const [text, setText] = useState('');
  const [replyTo, setReplyTo] = useState<ChatMessage | null>(null);
  const [menuFor, setMenuFor] = useState<ChatMessage | null>(null);
  const [hidden, setHidden] = useState<string[]>([]);
  const [extraPins, setExtraPins] = useState<string[]>([]);
  const [reacts, setReacts] = useState<Record<string, string>>({});
  const bottom = useRef<HTMLDivElement>(null);
  const msgs = [...(dm ? [] : seedMessages(key)), ...(state.chat[key] ?? [])].filter((m) => !hidden.includes(m.id));
  const pinned = msgs.filter((m) => (m as any).pinned || extraPins.includes(m.id));
  const canPost = dm || !ch!.officersOnly || officer;
  useEffect(() => {
    const sc = bottom.current?.closest('[data-scroller]') as HTMLElement | null;
    if (sc) sc.scrollTop = sc.scrollHeight;
  }, [msgs.length]);
  const press = useRef<number>();

  const send = () => {
    const v = text.trim();
    if (!v) return;
    const msg: ChatMessage = { id: 'm' + Date.now(), author: 'me', text: v, at: now().toISOString(), mine: true, replyTo: replyTo?.id };
    update((x) => ({ ...x, chat: { ...x.chat, [key]: [...(x.chat[key] ?? []), msg] } }));
    setText('');
    setReplyTo(null);
  };
  const nameOf = (m: ChatMessage) => (m.mine ? student.name : personById(m.author)?.name ?? m.author);
  const roleOf = (m: ChatMessage) => (m.mine ? role : personById(m.author)?.clubs[c.id]);

  return (
    <Page
      title={
        <span className={s.chTitle}>
          <span>{dm ? dmPerson?.name : `#${ch!.name}`}</span>
          <small>{dm ? 'Direct message' : c.name}</small>
        </span>
      }
      bottom={
        <div className={s.composerWrap}>
          {replyTo && (
            <div className={s.replying}>
              Replying to <b>{nameOf(replyTo)}</b>
              <button onClick={() => setReplyTo(null)} aria-label="Cancel reply">
                <Icon name="close" size={14} />
              </button>
            </div>
          )}
          {canPost ? (
            <form className={`${s.composer} glass`} onSubmit={(e) => { e.preventDefault(); send(); }}>
              <button type="button" className={s.attach} aria-label="Attach image or file" onClick={() => nav.toast({ text: 'Attachments are disabled in the prototype' })}>
                <Icon name="paperclip" size={20} />
              </button>
              <input value={text} onChange={(e) => setText(e.target.value)} placeholder={dm ? `Message ${dmPerson?.name.split(' ')[0]}` : `Message #${ch!.name}`} aria-label="Message" />
              <button type="submit" className={s.sendBtn} disabled={!text.trim()} aria-label="Send">
                <Icon name="arrowUp" size={18} stroke={2.6} />
              </button>
            </form>
          ) : (
            <p className={s.readonly}>Only officers can post in #{ch!.name}.</p>
          )}
        </div>
      }
    >
      {pinned.length > 0 && (
        <div className={s.pinned}>
          <Icon name="pinned" size={16} />
          <span>{pinned[pinned.length - 1].text}</span>
        </div>
      )}
      <div className={s.msgs}>
        {msgs.length === 0 && <EmptyState emoji="👋" title="Say hi" text={dm ? `Start a conversation with ${dmPerson?.name}.` : 'Be the first to post here.'} />}
        {msgs.map((m) => {
          const rep = m.replyTo ? msgs.find((x) => x.id === m.replyTo) : null;
          const r = roleOf(m);
          const reactions = { ...(m.reactions ?? {}) };
          if (reacts[m.id]) reactions[reacts[m.id]] = (reactions[reacts[m.id]] ?? 0) + 1;
          return (
            <div
              key={m.id}
              className={`${s.msg} ${m.mine ? s.msgMine : ''}`}
              onPointerDown={() => (press.current = window.setTimeout(() => setMenuFor(m), 480))}
              onPointerUp={() => window.clearTimeout(press.current)}
              onPointerLeave={() => window.clearTimeout(press.current)}
              onContextMenu={(e) => {
                e.preventDefault();
                setMenuFor(m);
              }}
            >
              <Avatar name={m.mine ? undefined : nameOf(m)} size={36} />
              <div className={s.msgBody}>
                <div className={s.msgHead}>
                  <strong>{nameOf(m)}</strong>
                  {r && r !== 'Member' && <span className={s.roleBadge}>{r}</span>}
                  <span className={s.meta}>{ago(m.at)}</span>
                </div>
                {rep && <div className={s.quote}>↪ {nameOf(rep)}: {rep.text}</div>}
                <p data-selectable>{m.text}</p>
                {Object.keys(reactions).length > 0 && (
                  <div className={s.reactions}>
                    {Object.entries(reactions).map(([em, n]) => (
                      <button key={em} className={`${s.reaction} ${reacts[m.id] === em ? s.reactionOn : ''}`} onClick={() => setReacts((x) => ({ ...x, [m.id]: x[m.id] === em ? '' : em }))}>
                        {em} {n}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>
          );
        })}
        <div ref={bottom} />
      </div>
      <AnimatePresence>
        {menuFor && (
          <Sheet onClose={() => setMenuFor(null)} title="Message">
            <div className={s.reactPick}>
              {REACTS.map((em) => (
                <button key={em} onClick={() => { setReacts((x) => ({ ...x, [menuFor.id]: em })); setMenuFor(null); }} aria-label={`React ${em}`}>
                  {em}
                </button>
              ))}
            </div>
            <Group>
              <Row icon={<Icon name="back" size={18} />} label="Reply" onClick={() => { setReplyTo(menuFor); setMenuFor(null); }} chevron={false} />
              <Row icon={<Icon name="link" size={18} />} label="Copy" onClick={() => { navigator.clipboard?.writeText(menuFor.text).catch(() => {}); setMenuFor(null); nav.toast({ text: 'Copied' }); }} chevron={false} />
              <Row icon={<Icon name="flag" size={18} />} label="Report" onClick={() => { setMenuFor(null); nav.toast({ text: 'Reported to the officers. Thanks.' }); }} chevron={false} />
              {officer && <Row icon={<Icon name="pinned" size={18} />} label="Pin" onClick={() => { setExtraPins((x) => [...x, menuFor.id]); setMenuFor(null); }} chevron={false} />}
              {(officer || menuFor.mine) && <Row icon={<Icon name="trash" size={18} />} label="Delete" danger onClick={() => { setHidden((x) => [...x, menuFor.id]); if (menuFor.mine) update((x) => ({ ...x, chat: { ...x.chat, [key]: (x.chat[key] ?? []).filter((y) => y.id !== menuFor.id) } })); setMenuFor(null); }} />}
            </Group>
          </Sheet>
        )}
      </AnimatePresence>
    </Page>
  );
}

/* ---------- C4 Member profile ---------- */
export function MemberScreen() {
  const route = useRoute();
  const nav = useNav();
  const { state, update } = useStore();
  const p = personById(route.params.member) ?? people[1];
  const [menu, setMenu] = useState(false);
  const shared = Object.keys(p.clubs).filter((id) => state.clubs[id]?.membership === 'member');
  const blocked = state.blocked.includes(p.id);
  return (
    <Page
      title={p.name}
      right={
        <div style={{ position: 'relative' }}>
          <CircleButton icon="more" label="More" onClick={() => setMenu(true)} />
          <Menu open={menu} onClose={() => setMenu(false)}>
            <MenuItem icon="flag" onClick={() => { setMenu(false); nav.toast({ text: 'Report sent. Thanks for keeping clubs safe.' }); }}>
              Report
            </MenuItem>
            <MenuItem
              icon="block"
              danger
              onClick={() => {
                setMenu(false);
                update((x) => ({ ...x, blocked: blocked ? x.blocked.filter((b) => b !== p.id) : [...x.blocked, p.id] }));
                nav.toast({ text: blocked ? `Unblocked ${p.name}` : `Blocked ${p.name}` });
              }}
            >
              {blocked ? 'Unblock' : 'Block'}
            </MenuItem>
          </Menu>
        </div>
      }
    >
      <div className={s.profile}>
        <Avatar name={p.name} size={112} presence={p.status.presence} />
        <h1>{p.name}</h1>
        {p.status.text && (
          <p className={s.status}>
            {p.status.emoji} {p.status.text}
          </p>
        )}
        <p className={s.meta}>
          {p.major} · Year {p.year}
        </p>
        <p className={s.bio}>{p.bio}</p>
        <Button icon="chat" onClick={() => nav.push('C3', { club: route.params.club ?? shared[0], channel: 'dm-' + p.id })} disabled={blocked}>
          Message
        </Button>
      </div>
      <Group label="Shared clubs">
        {shared.map((id) => {
          const c = clubById(id)!;
          return <Row key={id} icon={<ClubLogo c={c} size={32} />} label={c.name} value={p.clubs[id]} onClick={() => nav.push('C2', { club: id })} />;
        })}
      </Group>
      <Group label="Public clubs">
        {Object.entries(p.clubs).map(([id, r]) => {
          const c = clubById(id)!;
          return <Row key={id} icon={<ClubLogo c={c} size={32} />} label={c.name} value={r} />;
        })}
      </Group>
      <Group label="Badges">
        <div className={s.badges}>
          {p.badges.map((b) => (
            <span key={b} className={s.badge}>
              🏅 {b}
            </span>
          ))}
        </div>
      </Group>
      <p className={s.privacy}>What you see here follows {p.name.split(' ')[0]}'s privacy settings.</p>
    </Page>
  );
}

/* ---------- C5 Write a club review ---------- */
export function ClubReviewScreen() {
  const route = useRoute();
  const nav = useNav();
  const { state, update } = useStore();
  const c = clubById(route.params.club) ?? clubs[0];
  const prev = state.clubReviews[c.id];
  const [overall, setOverall] = useState(prev?.overall ?? 0);
  const [d, setD] = useState({ organization: prev?.organization ?? 0, communication: prev?.communication ?? 0, events: prev?.events ?? 0 });
  const [anon, setAnon] = useState(prev?.anonymous ?? false);
  const mod = useModeratedText();
  useEffect(() => {
    if (prev?.text) mod.setText(prev.text);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const submit = () => {
    if (!mod.check()) return;
    update((x) => ({ ...x, clubReviews: { ...x.clubReviews, [c.id]: { overall, ...d, text: mod.text, anonymous: anon, at: now().toISOString() } } }));
    nav.pop();
    nav.toast({ text: prev ? 'Review updated' : 'Review posted. Thanks!' });
  };
  return (
    <Page title={prev ? 'Edit your review' : 'Write a review'}>
      <div className={s.form}>
        <div className={s.reviewClub}>
          <ClubLogo c={c} size={52} />
          <div>
            <strong>{c.name}</strong>
            <span className={s.meta}>One review per member per semester</span>
          </div>
        </div>
        <h2 className={s.how2}>Overall</h2>
        <div className={s.center}>
          <Stars value={overall} onChange={setOverall} size={44} gap={10} label="Overall rating" />
        </div>
        {(['organization', 'communication', 'events'] as const).map((k) => (
          <div key={k} className={s.detailRow}>
            <span>{k[0].toUpperCase() + k.slice(1)}</span>
            <Stars value={d[k]} onChange={(v) => setD((x) => ({ ...x, [k]: v }))} size={28} gap={4} label={`${k} rating`} />
          </div>
        ))}
        <TextField value={mod.text} onChange={mod.setText} placeholder="What's it like to be a member? (optional)" multiline rows={4} maxLength={500} label=" " />
        <div className={s.detailRow}>
          <span>Post anonymously</span>
          <Toggle on={anon} onChange={setAnon} label="Post anonymously" />
        </div>
        <AnimatePresence>{mod.warn && <ReviewWarning />}</AnimatePresence>
        <Button full size="lg" disabled={!overall || mod.warn} onClick={submit}>
          {prev ? 'Update review' : 'Post review'}
        </Button>
      </div>
    </Page>
  );
}

/* ---------- C6 Create a club ---------- */
export function CreateClubScreen() {
  const route = useRoute();
  const nav = useNav();
  const { state, update } = useStore();
  const app = state.application;
  const [step, setStepState] = useState<number>(route.params.step != null ? Number(route.params.step) : app.step);
  const d = app.draft;
  const set = (patch: Partial<typeof d>) => update((x) => ({ ...x, application: { ...x.application, draft: { ...x.application.draft, ...patch } } }));
  const setStep = (n: number) => {
    setStepState(n);
    update((x) => ({ ...x, application: { ...x.application, step: n } }));
  };
  const [invite, setInvite] = useState('');
  const dup = clubs.some((c) => c.name.toLowerCase().replace(/^uob /, '') === d.name.trim().toLowerCase().replace(/^uob /, ''));
  const valid = [
    d.name.trim().length >= 3 && !dup && !!d.category && d.oneLiner.trim().length > 5,
    d.mission.trim().length > 10 && d.activities.trim().length > 3,
    d.founders.length >= 4 && !!d.president && d.officers.length >= 2,
    true,
    d.agree,
  ];
  const titles = ['Basics', 'Purpose', 'Founding team', 'Faculty coordinator', 'Review and submit'];
  const founders = [student.studentId, ...d.founders];
  const label = (id: string) => (id === student.studentId ? `${student.name} (you)` : `Student ${id}`);

  return (
    <Page
      title="New club"
      onBack={step > 0 ? () => setStep(step - 1) : undefined}
      right={
        <button className={s.saveDraft} onClick={() => { nav.pop(); nav.toast({ text: 'Draft saved' }); }}>
          Save draft
        </button>
      }
      bottom={
        <div className={s.footer}>
          {step < 4 ? (
            <Button full size="lg" disabled={!valid[step]} onClick={() => setStep(step + 1)}>
              Continue
            </Button>
          ) : (
            <Button
              full
              size="lg"
              disabled={!valid[4]}
              onClick={() => {
                update((x) => ({ ...x, application: { ...x.application, status: 'submitted', submittedAt: now().toISOString(), step: 0 } }));
                nav.replace('C7');
                nav.toast({ text: 'Application submitted' });
              }}
            >
              Submit application
            </Button>
          )}
        </div>
      }
    >
      <div className={s.form}>
        <div className={s.progress} aria-label={`Step ${step + 1} of 5`}>
          {titles.map((_, i) => (
            <span key={i} className={i <= step ? s.segOn : undefined} />
          ))}
        </div>
        <p className={s.stepLabel}>
          Step {step + 1} of 5 · {titles[step]}
        </p>
        <AnimatePresence mode="wait">
          <motion.div key={step} className={s.stepBody} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }}>
            {step === 0 && (
              <>
                <TextField label="Club name" value={d.name} onChange={(v) => set({ name: v })} placeholder="e.g. UoB Astronomy Club" error={dup ? 'A club with this name already exists' : null} hint={d.name.trim().length >= 3 && !dup ? '✓ Name is available' : undefined} />
                <span className={s.flabel}>Category</span>
                <div className={s.chipsWrap}>
                  {TOPICS.map((tp) => (
                    <Chip key={tp.id} size="sm" selected={d.category === tp.id} onClick={() => set({ category: tp.id })} color={tp.color}>
                      {tp.short}
                    </Chip>
                  ))}
                </div>
                <span className={s.flabel}>Logo</span>
                <div className={s.chipsWrap}>
                  {['🧩', '🔭', '📷', '🎮', '🎭', '🧪', '🌱', '♟️'].map((e) => (
                    <button key={e} className={`${s.emojiPick} ${d.emoji === e ? s.emojiOn : ''}`} onClick={() => set({ emoji: e })} aria-label={`Logo ${e}`}>
                      {e}
                    </button>
                  ))}
                </div>
                <TextField label="One-line description" value={d.oneLiner} onChange={(v) => set({ oneLiner: v })} maxLength={80} placeholder="What does your club do?" />
              </>
            )}
            {step === 1 && (
              <>
                <TextField label="Mission" value={d.mission} onChange={(v) => set({ mission: v })} multiline rows={4} maxLength={300} placeholder="Why should this club exist?" />
                <TextField label="Planned activities this semester" value={d.activities} onChange={(v) => set({ activities: v })} multiline rows={3} placeholder="Workshops, trips, competitions…" />
                <span className={s.flabel}>Expected events per month</span>
                <div className={s.stepper}>
                  <CircleButton icon="minus" label="Fewer" size={40} onClick={() => set({ perMonth: Math.max(1, d.perMonth - 1) })} />
                  <b>{d.perMonth}</b>
                  <CircleButton icon="plus" label="More" size={40} onClick={() => set({ perMonth: Math.min(12, d.perMonth + 1) })} />
                </div>
              </>
            )}
            {step === 2 && (
              <>
                <p className={s.note2}>At least 5 founding students, invited by student ID. Invitees must accept within 7 days.</p>
                <div className={s.inviteRow}>
                  <TextField value={invite} onChange={(v) => setInvite(v.replace(/\D/g, '').slice(0, 9))} placeholder="Student ID (9 digits)" inputMode="numeric" />
                  <Button
                    disabled={invite.length !== 9 || founders.includes(invite)}
                    onClick={() => {
                      set({ founders: [...d.founders, invite] });
                      setInvite('');
                    }}
                  >
                    Invite
                  </Button>
                </div>
                <button className={s.quickFill} onClick={() => set({ founders: Array.from(new Set([...d.founders, '202204511', '202301876', '202105432', '202300217'])) })}>
                  + Add 4 sample classmates
                </button>
                <Group label={`Founders (${founders.length} of 5)`}>
                  {founders.map((id, i) => (
                    <Row
                      key={id}
                      icon={<Avatar name={id === student.studentId ? undefined : label(id)} size={32} />}
                      label={label(id)}
                      sub={id === student.studentId ? 'Accepted' : i % 2 ? 'Invite pending' : 'Accepted'}
                      right={
                        id !== student.studentId ? (
                          <button className={s.removeX} onClick={() => set({ founders: d.founders.filter((f) => f !== id), officers: d.officers.filter((o) => o !== id), president: d.president === id ? '' : d.president })} aria-label={`Remove ${label(id)}`}>
                            <Icon name="close" size={16} />
                          </button>
                        ) : undefined
                      }
                    />
                  ))}
                </Group>
                <span className={s.flabel}>President</span>
                <div className={s.chipsWrap}>
                  {founders.map((id) => (
                    <Chip key={id} size="sm" selected={d.president === id} onClick={() => set({ president: id, officers: d.officers.filter((o) => o !== id) })}>
                      {label(id)}
                    </Chip>
                  ))}
                </div>
                <span className={s.flabel}>Two officers</span>
                <div className={s.chipsWrap}>
                  {founders
                    .filter((id) => id !== d.president)
                    .map((id) => (
                      <Chip
                        key={id}
                        size="sm"
                        selected={d.officers.includes(id)}
                        onClick={() => set({ officers: d.officers.includes(id) ? d.officers.filter((o) => o !== id) : [...d.officers, id].slice(-2) })}
                      >
                        {label(id)}
                      </Chip>
                    ))}
                </div>
              </>
            )}
            {step === 3 && (
              <>
                <TextField label="Preferred coordinator (optional)" value={d.coordinator} onChange={(v) => set({ coordinator: v })} placeholder="e.g. Dr. Ali Hasan" />
                <div className={s.infoBox}>
                  <Icon name="info" size={18} /> The university assigns the final coordinator.
                </div>
              </>
            )}
            {step === 4 && (
              <>
                <Group label="Basics">
                  <Row label="Name" value={d.name || '—'} />
                  <Row label="Category" value={d.category ? topicInfo(d.category as Topic).short : '—'} />
                  <Row label="Logo" value={d.emoji} />
                </Group>
                <Group label="Purpose">
                  <Row label="Mission" sub={d.mission || '—'} />
                  <Row label="Events per month" value={d.perMonth} />
                </Group>
                <Group label="Team">
                  <Row label="Founders" value={founders.length} />
                  <Row label="President" value={d.president ? label(d.president) : '—'} />
                  <Row label="Officers" value={d.officers.map(label).join(', ') || '—'} />
                </Group>
                <Checkbox checked={d.agree} onChange={(v) => set({ agree: v })}>
                  I agree to the Student Clubs Policy
                </Checkbox>
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
    </Page>
  );
}

/* ---------- C7 Application status ---------- */
export function ApplicationStatusScreen() {
  const nav = useNav();
  const route = useRoute();
  const { state, update } = useStore();
  const status: AppStatus = route.params.demoStatus ?? state.application.status ?? 'review';
  const idx = status === 'changes' ? 2 : APP_STEPS.findIndex((x) => x.id === status);
  const advance = () => {
    const order: AppStatus[] = ['submitted', 'team', 'review', 'coordinator', 'approved'];
    const next = order[Math.min(order.length - 1, Math.max(0, order.indexOf(status === 'changes' ? 'review' : status) + 1))];
    update((x) => ({ ...x, application: { ...x.application, status: next }, notifRead: x.notifRead.filter((n) => !n.startsWith('app-')) }));
    nav.setParams({ demoStatus: undefined });
    nav.toast({ text: `Status: ${STATUS_SHORT[next]}` });
  };
  const name = state.application.draft.name || 'UoB Astronomy Club';
  const dates = ['Sun 22 Nov', 'Tue 24 Nov', 'Thu 26 Nov', 'Sun 29 Nov', ''];
  return (
    <Page title="Application status">
      <div className={s.form}>
        <div className={s.reviewClub}>
          <span className={s.logo} style={{ width: 52, height: 52, fontSize: 26, background: 'linear-gradient(135deg,#AD54FF,#00BFFF)' }}>
            {state.application.draft.emoji || '🔭'}
          </span>
          <div>
            <strong>{name}</strong>
            <span className={s.meta}>Application #CL-2611</span>
          </div>
        </div>
        <ol className={s.tracker}>
          {APP_STEPS.map((st, i) => {
            const done = i < idx || (status === 'approved' && i === idx);
            const cur = i === idx && status !== 'approved';
            const changes = status === 'changes' && i === 2;
            return (
              <li key={st.id} className={`${done ? s.done : ''} ${cur ? s.cur : ''} ${changes ? s.changes : ''}`}>
                <span className={s.node}>{done ? <Icon name="check" size={14} stroke={3} /> : i + 1}</span>
                <div>
                  <strong>{changes ? 'Changes requested' : st.label}</strong>
                  {st.id === 'submitted' && <span>{dates[0]}</span>}
                  {st.id === 'team' && (
                    <span>
                      {i < idx ? '5 of 5 accepted' : '4 of 5 accepted'}
                      {i >= idx && (
                        <button className={s.inline} onClick={() => nav.toast({ text: 'Reminder sent to 1 founder' })}>
                          Send reminder
                        </button>
                      )}
                    </span>
                  )}
                  {st.id === 'review' && !changes && <span>{i <= idx ? 'Student Affairs is reading your application' : ''}</span>}
                  {changes && (
                    <>
                      <span className={s.reviewer}>“Please add two more planned activities and the meeting place.” — Student Affairs</span>
                      <Button size="sm" onClick={() => nav.push('C6', { step: 1 })}>
                        Edit application
                      </Button>
                    </>
                  )}
                  {st.id === 'coordinator' && i <= idx && <span>Dr. Noora Al-Sayed</span>}
                  {st.id === 'approved' && status === 'approved' && <span>Your club page is live!</span>}
                </div>
              </li>
            );
          })}
        </ol>
        <p className={s.meta}>Every status change also sends a notification (Notifications → Clubs).</p>
        {status !== 'approved' && (
          <Button variant="secondary" onClick={advance}>
            Demo: advance status
          </Button>
        )}
      </div>
    </Page>
  );
}

/* ---------- C8 Leave club ---------- */
export function LeaveClubSheet() {
  const route = useRoute();
  const nav = useNav();
  const { state, update } = useStore();
  const c = clubById(route.params.club) ?? clubs[1];
  const president = route.params.asPresident || state.clubs[c.id]?.role === 'President';
  const [handover, setHandover] = useState<string | null>(null);
  const [picking, setPicking] = useState(false);
  const officers = membersOf(c.id).filter((p) => p.clubs[c.id] !== 'President');
  const leave = () => {
    const prev = state.clubs[c.id];
    update((x) => ({ ...x, clubs: { ...x.clubs, [c.id]: { membership: null, role: null } } }));
    nav.closeSheet();
    nav.toast({ text: `You left ${c.name}`, action: { label: 'Undo', run: () => update((x) => ({ ...x, clubs: { ...x.clubs, [c.id]: prev } })) } });
  };
  return (
    <Sheet onClose={nav.closeSheet} label="Leave club">
      <h2 className={s.leaveTitle}>Leave {c.name}?</h2>
      <p className={s.leaveText}>You'll lose access to member chats. Your past reviews stay posted.</p>
      {president && (
        <div className={s.presBox}>
          <strong>Hand over the President role before leaving</strong>
          {handover ? <span>New president: {personById(handover)?.name} ✓</span> : <span>Leaving is disabled until someone else is President.</span>}
          {!handover && (
            <Button size="sm" variant="secondary" onClick={() => setPicking((p) => !p)}>
              Choose new president
            </Button>
          )}
          {picking && !handover && (
            <div className={s.chipsWrap}>
              {officers.map((p) => (
                <Chip key={p.id} size="sm" onClick={() => setHandover(p.id)}>
                  {p.name}
                </Chip>
              ))}
            </div>
          )}
        </div>
      )}
      <div className={s.leaveActions}>
        <Button variant="danger" full size="lg" disabled={president && !handover} onClick={leave}>
          {t('Leave club')}
        </Button>
        <Button variant="secondary" full size="lg" onClick={nav.closeSheet}>
          {t('Stay')}
        </Button>
      </div>
    </Sheet>
  );
}
export type { ReactNode };
export { useMemo, useViewport, time12 };
