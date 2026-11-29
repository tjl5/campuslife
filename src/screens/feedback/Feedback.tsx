import { AnimatePresence, motion } from 'motion/react';
import { useMemo, useState } from 'react';
import { eventById, events, student } from '../../data';
import { useNav, useRoute } from '../../app/nav';
import { isUpcoming } from '../../lib/events';
import { dayShort } from '../../lib/format';
import { checkReview } from '../../lib/moderation';
import { downloadCertificate } from '../../lib/certificate';
import { t, useT } from '../../lib/i18n';
import { rate } from '../../store/actions';
import { useStore } from '../../store/store';
import { Icon } from '../../ui/Icon';
import { Button, Chip, EventThumb, Stars, TextField, Toggle } from '../../ui/kit';
import { Page } from '../../ui/TopBar';
import { EventSlimCard, useEventTitle } from '../shared/EventCards';
import s from './Feedback.module.css';

const LABELS = ['', 'Poor', 'Fair', 'Good', 'Great', 'Amazing'];
const HIGH = ['Great speaker', 'Learned a lot', 'Well organized', 'Met new people'];
const LOW = ['Too long', 'Hard to follow', 'Started late', 'Too crowded'];

/** Warning card shown when the review check fails (shared with C5). */
export function ReviewWarning() {
  return (
    <motion.div className={s.warning} role="alert" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 8 }}>
      <span className={s.warnIcon}>⚠️</span>
      <div>
        <strong>This review can't be posted because it includes personal insults.</strong>
        <span>Try focusing on the event itself.</span>
        <em className={s.aiLabel}>
          <Icon name="sparkle" size={12} /> Checked by AI
        </em>
      </div>
    </motion.div>
  );
}

/** Review text that must be edited after a failed check before Submit unlocks. */
export function useModeratedText(initial = '') {
  const [text, setText] = useState(initial);
  const [blocked, setBlocked] = useState<string | null>(null);
  const result = useMemo(() => checkReview(text), [text]);
  const onChange = (v: string) => {
    setText(v);
    if (blocked !== null && v !== blocked) setBlocked(checkReview(v).ok ? null : v);
  };
  /** Run the check before submitting; returns true when the text can be posted. */
  const check = () => {
    if (!result.ok) {
      setBlocked(text);
      return false;
    }
    return true;
  };
  return { text, setText: onChange, blocked: blocked !== null || (!result.ok && text.length > 0 && blocked !== null), warn: blocked !== null, check, live: result };
}

export function RateScreen() {
  const route = useRoute();
  const nav = useNav();
  const { update } = useStore();
  const title = useEventTitle();
  useT();
  const e = eventById(route.params.event) ?? events[12];
  const [overall, setOverall] = useState(0);
  const [details, setDetails] = useState({ content: 0, organization: 0, venue: 0 });
  const [chips, setChips] = useState<string[]>([]);
  const [anon, setAnon] = useState(false);
  const mod = useModeratedText(route.params.prefill ?? '');
  const options = overall >= 4 ? HIGH : overall > 0 && overall <= 2 ? LOW : overall === 3 ? [...HIGH.slice(0, 2), ...LOW.slice(0, 2)] : HIGH;

  const submit = () => {
    if (!mod.check()) return;
    rate(update, e.id, { overall, ...details, chips, text: mod.text, anonymous: anon });
    nav.replace('F2', { event: e.id, stars: overall });
  };

  return (
    <Page title="Rate event">
      <div className={s.wrap}>
        <div className={s.summary}>
          <EventThumb e={e} size={72} radius={14} />
          <div>
            <strong>{title(e)}</strong>
            <span>You attended on {dayShort(e.date)}</span>
          </div>
        </div>

        <h2 className={s.how}>How was it?</h2>
        <div className={s.bigStars}>
          <Stars value={overall} onChange={(v) => { setOverall(v); setChips([]); }} size={48} gap={12} label={t('Overall rating')} />
        </div>
        <p className={s.starLabel} aria-live="polite">
          {overall ? LABELS[overall] : 'Tap a star to rate'}
        </p>

        <div className={s.details}>
          {(['content', 'organization', 'venue'] as const).map((k) => (
            <div key={k} className={s.detailRow}>
              <span>{k[0].toUpperCase() + k.slice(1)}</span>
              <Stars value={details[k]} onChange={(v) => setDetails((d) => ({ ...d, [k]: v }))} size={30} gap={4} label={`${k} rating`} />
            </div>
          ))}
        </div>

        <h3 className={s.h3}>What stood out?</h3>
        <div className={s.chips}>
          {options.map((c) => (
            <Chip key={c} selected={chips.includes(c)} onClick={() => setChips((x) => (x.includes(c) ? x.filter((y) => y !== c) : [...x, c]))}>
              {c}
            </Chip>
          ))}
        </div>

        <TextField value={mod.text} onChange={mod.setText} placeholder="Tell us more (optional)" multiline rows={3} maxLength={500} label=" " />

        <div className={s.anon}>
          <div>
            <span>{t('Post anonymously')}</span>
            <small>The organizer sees your rating but not your name.</small>
          </div>
          <Toggle on={anon} onChange={setAnon} label={t('Post anonymously')} />
        </div>

        <AnimatePresence>{mod.warn && <ReviewWarning />}</AnimatePresence>
        <Button full size="lg" disabled={!overall || mod.warn} onClick={submit}>
          {t('Submit review')}
        </Button>
      </div>
    </Page>
  );
}

export function ThanksScreen() {
  const route = useRoute();
  const nav = useNav();
  const { state } = useStore();
  const e = eventById(route.params.event) ?? events[12];
  const cert = e.perks.includes('certificate');
  const similar = events.filter((x) => x.id !== e.id && isUpcoming(x) && !state.regs[x.id] && (x.topic === e.topic || x.type === e.type)).slice(0, 3);
  const more = similar.length ? similar : events.filter((x) => isUpcoming(x) && !state.regs[x.id]).slice(0, 3);
  return (
    <Page noHeader>
      <div className={s.thanks}>
        <motion.div className={s.heart} initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 14 }}>
          💜
        </motion.div>
        <h1>Thanks, {student.firstName}!</h1>
        <p>Your feedback helps organizers improve.</p>
        {route.params.stars && <Stars value={Number(route.params.stars)} size={26} gap={4} />}
        {cert && (
          <Button variant="secondary" icon="download" onClick={() => { downloadCertificate(e); nav.toast({ text: 'Certificate downloaded' }); }}>
            Download certificate
          </Button>
        )}
        {e.volunteerHours > 0 && <div className={s.hours}>+{e.volunteerHours} volunteer hours added to your profile</div>}
      </div>
      <h2 className={s.alsoTitle}>{t('You might also like')}</h2>
      {more.map((x) => (
        <EventSlimCard key={x.id} e={x} onOpen={() => nav.push('E1', { event: x.id })} />
      ))}
      <div className={s.doneWrap}>
        <Button full size="lg" onClick={() => (nav.state.stack.length > 1 ? nav.pop() : nav.tab('M1'))}>
          {t('Done')}
        </Button>
      </div>
    </Page>
  );
}
