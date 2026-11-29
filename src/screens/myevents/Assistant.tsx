import { AnimatePresence, motion } from 'motion/react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { CLEvent, events, shortVenue, student } from '../../data';
import { useNav, useRoute } from '../../app/nav';
import { availability, clashesWith, endOf, isUpcoming, overlaps, startOf } from '../../lib/events';
import { addDays, todayKey, weekday } from '../../lib/clock';
import { dayShort, relDay, time12 } from '../../lib/format';
import { downloadIcs, openMaps } from '../../lib/ics';
import type { State } from '../../store/state';
import { useStore } from '../../store/store';
import { Icon } from '../../ui/Icon';
import { Button, EventThumb, HScroll, Chip } from '../../ui/kit';
import { Page } from '../../ui/TopBar';
import s from './Assistant.module.css';

type Action = 'ticket' | 'register' | 'calendar' | 'directions' | 'cancel' | 'details';
interface Answer {
  text: ReactNode;
  cards?: { e: CLEvent; actions: Action[]; note?: string }[];
  after?: ReactNode;
}
interface Msg {
  id: number;
  role: 'me' | 'ai';
  text?: string;
  answer?: Answer;
}

const PROMPTS = ['Do any of my events clash?', 'Summarize my week', 'What should I bring tomorrow?', 'Suggest an event for Thursday evening'];

const mins = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 60000);

/** Scripted answers computed from the student's real data. */
export function answer(q: string, st: State): Answer {
  const n = q.toLowerCase();
  const mine = events.filter((e) => st.regs[e.id]?.status === 'registered' && isUpcoming(e)).sort((a, b) => startOf(a).getTime() - startOf(b).getTime());

  if (/clash|overlap|conflict/.test(n)) {
    const pairs: [CLEvent, CLEvent][] = [];
    for (let i = 0; i < mine.length; i++) for (let j = i + 1; j < mine.length; j++) if (overlaps(mine[i], mine[j])) pairs.push([mine[i], mine[j]]);
    if (!pairs.length) return { text: `Good news: none of your ${mine.length} upcoming events overlap.` };
    const [a, b] = pairs[0];
    const ov = mins(startOf(b), endOf(a));
    return {
      text: (
        <>
          Yes, one clash. On <b>{dayShort(a.date)}</b>, <b>{a.title}</b> runs until {time12(a.end)}, but <b>{b.title}</b> starts at {time12(b.start)}. That's a {ov}-minute overlap.
          {a.change && (
            <>
              {' '}
              Note: the clean-up moved earlier ({time12(a.change.from)} → {time12(a.change.to)}), which already helps.
            </>
          )}
        </>
      ),
      cards: [
        { e: a, actions: ['ticket'] },
        { e: b, actions: ['ticket', 'cancel'] },
      ],
      after: <>Tip: tell the organizers you'll arrive or leave {ov} minutes early, or cancel one to free the seat for someone on the waitlist.</>,
    };
  }

  if (/week|summar/.test(n)) {
    const end = addDays(todayKey(), 6 - weekday(todayKey()));
    const wk = events
      .filter((e) => ['registered', 'waitlist'].includes(st.regs[e.id]?.status ?? '') && e.date >= todayKey() && e.date <= end)
      .sort((a, b) => startOf(a).getTime() - startOf(b).getTime());
    const hrs = wk.filter((e) => st.regs[e.id]?.status === 'registered').reduce((x, e) => x + e.volunteerHours, 0);
    return {
      text: (
        <>
          Here's your week ({wk.length} events):
          <ul className={s.list}>
            {wk.map((e) => {
              const r = st.regs[e.id];
              return (
                <li key={e.id}>
                  <b>{relDay(e.date)}</b> · {time12(e.start)} · {e.title}
                  {r?.status === 'waitlist' ? ` (waitlist #${r.position ?? 3})` : ''}
                  {e.change ? ' (time changed)' : ''}
                  {clashesWith(st, e).length && r?.status === 'registered' ? ' ⚠️ clash' : ''}
                </li>
              );
            })}
          </ul>
          {hrs > 0 && <>If you attend everything, you'll earn <b>{hrs} volunteer hours</b>.</>}
        </>
      ),
      cards: wk.slice(0, 1).map((e) => ({ e, actions: ['ticket', 'directions'] as Action[], note: 'Next up' })),
    };
  }

  if (/bring|pack|need|wear/.test(n)) {
    const tomorrow = addDays(todayKey(), 1);
    let e = mine.find((x) => x.date === tomorrow);
    let lead: ReactNode = null;
    if (!e) {
      e = mine[0];
      lead = (
        <>
          Nothing on your calendar tomorrow ({dayShort(tomorrow)}). Your next event is <b>{e?.title}</b> {e && e.date === todayKey() ? `tonight at ${time12(e.start)}` : `on ${dayShort(e?.date ?? todayKey())}`}. For that, bring:
        </>
      );
    } else lead = <>For <b>{e.title}</b> tomorrow, bring:</>;
    if (!e) return { text: 'You have no upcoming events yet. Want a suggestion?' };
    const items = whatToBring(e);
    return {
      text: (
        <>
          {lead}
          <ul className={s.list}>
            {items.map((i) => (
              <li key={i}>{i}</li>
            ))}
          </ul>
        </>
      ),
      cards: [{ e, actions: ['ticket', 'directions'] }],
    };
  }

  if (/suggest|recommend|thursday|free|evening|what should i (go|do)/.test(n)) {
    const wd = 4; // Thursday
    const t = todayKey();
    const thu = addDays(t, ((wd - weekday(t) + 7) % 7) || 7);
    const evening = (e: CLEvent) => Number(e.start.slice(0, 2)) >= 16;
    let picks = events.filter((e) => e.date === thu && evening(e) && isUpcoming(e) && !st.regs[e.id]);
    const later = events.filter((e) => weekday(e.date) === 4 && e.date > thu && evening(e) && isUpcoming(e) && !st.regs[e.id]).slice(0, 1);
    return {
      text: (
        <>
          On <b>Thursday {dayShort(thu).split(' ').slice(1).join(' ')}</b> evening you're free.{' '}
          {picks.length ? (
            <>
              <b>{picks[0].title}</b> starts at {time12(picks[0].start)}
              {availability(st, picks[0]) === 'full' ? ", but it's full. You can join the waitlist." : '.'}
            </>
          ) : (
            'Nothing is scheduled that evening yet.'
          )}
          {later.length ? (
            <>
              {' '}
              The week after, <b>{later[0].title}</b> starts {dayShort(later[0].date)} at {time12(later[0].start)} and it matches your interest in {later[0].topic}.
            </>
          ) : null}
        </>
      ),
      cards: [...picks, ...later].map((e) => ({ e, actions: ['register', 'calendar'] as Action[] })),
    };
  }

  if (/hello|hi|hey|salam/.test(n)) return { text: `Hi ${student.firstName}! Ask me about clashes, your week, what to bring, or a free evening.` };
  return {
    text: (
      <>
        I can only help with your own events and public event information. Try one of these: “Do any of my events clash?”, “Summarize my week”, “What should I bring tomorrow?”
      </>
    ),
  };
}

export function whatToBring(e: CLEvent): string[] {
  const d = (e.description + ' ' + e.shortDescription).toLowerCase();
  const out = ['Your QR ticket (My Events → ticket)'];
  if (/arduino|code|program|laptop|hack/.test(d)) out.push('A charged laptop (Arduino IDE installed helps)');
  if (/solder|build/.test(d)) out.push('Closed shoes for the workshop tables');
  if (e.building === 'Off campus' || /beach|outdoor|sun/.test(d)) out.push('Hat, sunscreen and a refillable water bottle', 'Clothes that can get dirty');
  if (/blood|donat/.test(d)) out.push('Your CPR card, and eat a proper breakfast');
  if (e.perks.includes('certificate')) out.push('Your student ID for check-in (certificate)');
  if (e.perks.includes('food')) out.push('No need for dinner: food is provided');
  else out.push('A snack, there is no food at this one');
  if (/bus/.test(e.venue.toLowerCase())) out.push(`Be at the bus on time: ${e.venue.split('(')[1]?.replace(')', '') ?? ''}`);
  return out;
}

export function AssistantScreen() {
  const nav = useNav();
  const route = useRoute();
  const { state } = useStore();
  const [msgs, setMsgs] = useState<Msg[]>(() =>
    route.params.demo
      ? [
          { id: 1, role: 'me', text: PROMPTS[0] },
          { id: 2, role: 'ai', answer: answer(PROMPTS[0], state) },
        ]
      : [],
  );
  const [typing, setTyping] = useState(false);
  const [input, setInput] = useState<string>(route.params.prefill ?? '');
  const scroller = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = scroller.current?.closest('[data-scroller]') as HTMLElement | null;
    el?.scrollTo({ top: el.scrollHeight, behavior: 'smooth' });
  }, [msgs, typing]);

  const ask = (q: string) => {
    if (!q.trim() || typing) return;
    setMsgs((m) => [...m, { id: Date.now(), role: 'me', text: q }]);
    setInput('');
    setTyping(true);
    window.setTimeout(() => {
      setMsgs((m) => [...m, { id: Date.now() + 1, role: 'ai', answer: answer(q, state) }]);
      setTyping(false);
    }, 900 + Math.random() * 600);
  };

  const run = (a: Action, e: CLEvent) => {
    if (a === 'ticket') nav.push(state.regs[e.id] ? 'M3' : 'E1', { event: e.id });
    else if (a === 'register' || a === 'details') nav.push('E1', { event: e.id });
    else if (a === 'calendar') {
      downloadIcs(e);
      nav.toast({ text: 'Added to your calendar' });
    } else if (a === 'directions') openMaps(e.venue);
    else if (a === 'cancel') nav.openSheet('M4', { event: e.id });
  };
  const LABEL: Record<Action, string> = { ticket: 'View ticket', register: 'Register', calendar: 'Add to calendar', directions: 'Directions', cancel: 'Cancel one', details: 'Details' };

  return (
    <Page
      title={
        <span className={s.title}>
          Event assistant <span className={s.ai}>AI</span>
        </span>
      }
      bottom={
        <div className={s.composerWrap}>
          <HScroll className={s.prompts}>
            {PROMPTS.map((p) => (
              <Chip key={p} size="sm" onClick={() => ask(p)}>
                {p}
              </Chip>
            ))}
          </HScroll>
          <form
            className={`${s.composer} glass`}
            onSubmit={(e) => {
              e.preventDefault();
              ask(input);
            }}
          >
            <input value={input} onChange={(e) => setInput(e.target.value)} placeholder="Ask about your events" aria-label="Ask the event assistant" />
            <button type="submit" className={s.send} disabled={!input.trim() || typing} aria-label="Send">
              <Icon name="arrowUp" size={20} stroke={2.6} />
            </button>
          </form>
          <p className={s.disclaimer}>AI can make mistakes. Check event details before you go.</p>
        </div>
      }
    >
      <div className={s.chat} ref={scroller}>
        {msgs.length === 0 && (
          <div className={s.intro}>
            <span className={s.spark}>
              <Icon name="sparkle" size={34} />
            </span>
            <h2>Plan your week in seconds</h2>
            <p>I only look at your own events and public event info. Try a suggestion below.</p>
          </div>
        )}
        {msgs.map((m) =>
          m.role === 'me' ? (
            <motion.div key={m.id} className={s.me} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              {m.text}
            </motion.div>
          ) : (
            <motion.div key={m.id} className={s.aiMsg} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <span className={s.aiAvatar}>
                <Icon name="sparkle" size={16} />
              </span>
              <div className={s.aiBody}>
                <div className={s.bubble}>{m.answer!.text}</div>
                {m.answer!.cards?.map(({ e, actions, note }) => (
                  <div key={e.id} className={s.card}>
                    <div className={s.cardTop}>
                      <EventThumb e={e} size={52} radius={12} />
                      <div>
                        {note && <span className={s.note}>{note}</span>}
                        <strong>{e.title}</strong>
                        <span>
                          {dayShort(e.date)} · {time12(e.start)}–{time12(e.end)} · {shortVenue(e.venue)}
                        </span>
                      </div>
                    </div>
                    <div className={s.cardActions}>
                      {actions.map((a) => (
                        <Button key={a} size="sm" variant={a === 'cancel' ? 'tinted' : a === actions[0] ? 'primary' : 'secondary'} onClick={() => run(a, e)}>
                          {LABEL[a]}
                        </Button>
                      ))}
                    </div>
                  </div>
                ))}
                {m.answer!.after && <div className={s.bubble}>{m.answer!.after}</div>}
              </div>
            </motion.div>
          ),
        )}
        <AnimatePresence>
          {typing && (
            <motion.div className={s.aiMsg} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
              <span className={s.aiAvatar}>
                <Icon name="sparkle" size={16} />
              </span>
              <div className={`${s.bubble} ${s.typing}`} aria-label="Assistant is typing">
                <span />
                <span />
                <span />
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </Page>
  );
}
