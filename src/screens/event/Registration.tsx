import { motion } from 'motion/react';
import { useState } from 'react';
import { eventById, events, ExtraField, shortVenue, student } from '../../data';
import { useNav, useRoute } from '../../app/nav';
import { startOf } from '../../lib/events';
import { dayShort, time12 } from '../../lib/format';
import { downloadIcs } from '../../lib/ics';
import { t, useT } from '../../lib/i18n';
import { cancel, register, setReminders } from '../../store/actions';
import { useStore } from '../../store/store';
import { Icon } from '../../ui/Icon';
import { Button, Checkbox, Chip, EventThumb, Group, QR, Row, Sheet, TextField, Toggle } from '../../ui/kit';
import { Confetti } from '../../ui/Confetti';
import { Page } from '../../ui/TopBar';
import { useEventTitle } from '../shared/EventCards';
import s from './Registration.module.css';

export const validPhone = (v: string) => /^[0-9]{8}$/.test(v.replace(/\s/g, ''));
const phoneError = 'Enter an 8-digit Bahrain number, e.g. 3XXX XXXX';

function formatPhone(v: string) {
  const d = v.replace(/\D/g, '').slice(0, 8);
  return d.length > 4 ? `${d.slice(0, 4)} ${d.slice(4)}` : d;
}

/* ---------- R1 Registration form ---------- */
export function RegistrationSheet() {
  const route = useRoute();
  const nav = useNav();
  const { update } = useStore();
  const title = useEventTitle();
  useT();
  const e = eventById(route.params.event) ?? events[0];
  const demo = !!route.params.demoError;
  const [phone, setPhone] = useState(demo ? '3912 45' : '');
  const [phoneTouched, setPhoneTouched] = useState(demo);
  const pitchFix = !!route.params.pitchFix;
  const [answers, setAnswers] = useState<Record<string, any>>(() => (demo && !pitchFix && e.id === 'startup-weekend' ? { 'Your role': 'Code' } : {}));
  const [diet, setDiet] = useState(e.perks.includes('food') ? 'None' : '');
  const [allergy, setAllergy] = useState('');
  const [access, setAccess] = useState('');
  const [orgAnswer, setOrgAnswer] = useState('');
  const [consent, setConsent] = useState(demo);
  const [busy, setBusy] = useState(false);
  const [tried, setTried] = useState(false);

  const set = (k: string, v: any) => setAnswers((a) => ({ ...a, [k]: v }));
  const visible = (f: ExtraField) => !f.showIf || !!answers[f.showIf];
  const fieldValid = (f: ExtraField) => {
    if (!visible(f)) return true;
    const v = answers[f.label];
    if (f.kind === 'phone') return validPhone(v ?? '');
    if (!f.required) return true;
    if (f.kind === 'chips' || f.kind === 'text') return !!v && String(v).trim() !== '';
    if (f.kind === 'chips-multi') return Array.isArray(v) && v.length > 0;
    if (f.kind === 'checklist') return Array.isArray(v) && v.length === (f.options ?? []).length;
    if (f.kind === 'checkbox') return !!v;
    return true;
  };
  const phoneOk = phone.trim() === '' || validPhone(phone);
  const allergyOk = diet !== 'Allergies' || allergy.trim() !== '';
  const valid = phoneOk && allergyOk && consent && e.extraFields.every(fieldValid);

  const confirm = () => {
    setTried(true);
    if (!valid) return;
    setBusy(true);
    window.setTimeout(() => {
      register(update, e, { phone, diet, allergy, access, orgAnswer, ...answers });
      nav.closeSheet();
      nav.push('R2', { event: e.id });
    }, 650);
  };

  return (
    <Sheet
      onClose={nav.closeSheet}
      title="Register"
      height="90%"
      footer={
        <Button full size="lg" onClick={confirm} disabled={!valid} loading={busy}>
          {t('Confirm registration')}
        </Button>
      }
    >
      <div className={s.summary}>
        <EventThumb e={e} size={64} radius={14} />
        <div>
          <strong>{title(e)}</strong>
          <span>
            {dayShort(e.date)} · {time12(e.start)} · {shortVenue(e.venue).replace('Business Incubator Centre', 'Incubator')}
          </span>
        </div>
      </div>

      <div className={s.lockHead}>
        <span>{t('From your university profile')}</span>
        <Icon name="lock" size={18} color="var(--text3)" />
      </div>
      <div className={s.locked} data-pitch="locked">
        <Row label={t('Name')} value={student.name} />
        <Row label={t('Student ID')} value={student.studentId} />
        <Row label={t('Major')} value={student.major} />
        <Row label={t('Email')} value={<span className={s.email}>{student.email}</span>} />
      </div>

      <div className={s.fields}>
        <TextField
          label={`${t('Phone')} (optional, for urgent changes)`}
          value={phone}
          onChange={(v) => setPhone(formatPhone(v))}
          onBlur={() => setPhoneTouched(true)}
          onFocus={pitchFix ? () => setPhone('3912 4567') : undefined}
          placeholder="3XXX XXXX"
          inputMode="tel"
          error={phoneTouched && !phoneOk ? phoneError : null}
        />

        {e.extraFields.filter(visible).map((f) => (
          <ExtraFieldInput key={f.label} f={f} value={answers[f.label]} onChange={(v) => set(f.label, v)} showError={tried && !fieldValid(f)} />
        ))}

        {e.perks.includes('food') && (
          <div className={s.block}>
            <span className={s.label}>Dietary needs (food is served)</span>
            <div className={s.chips}>
              {['None', 'Vegetarian', 'Vegan', 'Allergies'].map((d) => (
                <Chip key={d} selected={diet === d} onClick={() => setDiet(d)}>
                  {d}
                </Chip>
              ))}
            </div>
            {diet === 'Allergies' && (
              <TextField value={allergy} onChange={setAllergy} placeholder="Tell the organizer what to avoid" error={tried && !allergyOk ? 'Tell us your allergies' : null} />
            )}
          </div>
        )}

        <TextField label="Accessibility needs (optional)" value={access} onChange={setAccess} placeholder="e.g. step-free access, a seat near the front" />
        {e.organizerQuestion && <TextField label={e.organizerQuestion} value={orgAnswer} onChange={setOrgAnswer} placeholder="Your answer (optional)" multiline rows={2} maxLength={200} />}

        <div>
          <Checkbox checked={consent} onChange={setConsent} invalid={tried && !consent}>
            Share my details with the organizer
          </Checkbox>
          <p className={`${s.required} ${tried && !consent ? s.requiredErr : ''}`}>Required to confirm</p>
        </div>
      </div>
    </Sheet>
  );
}

function ExtraFieldInput({ f, value, onChange, showError }: { f: ExtraField; value: any; onChange: (v: any) => void; showError: boolean }) {
  const label = `${f.label}${f.required || f.kind === 'phone' ? '' : ' (optional)'}`;
  if (f.kind === 'chips' || f.kind === 'chips-multi') {
    const multi = f.kind === 'chips-multi';
    const arr: string[] = multi ? value ?? [] : [];
    return (
      <div className={s.block}>
        <span className={s.label}>{label}</span>
        <div className={s.chips} role={multi ? 'group' : 'radiogroup'} aria-label={f.label}>
          {(f.options ?? []).map((o) => (
            <Chip key={o} selected={multi ? arr.includes(o) : value === o} onClick={() => onChange(multi ? (arr.includes(o) ? arr.filter((x) => x !== o) : [...arr, o]) : o)}>
              {o}
            </Chip>
          ))}
        </div>
        {showError && <span className={s.err}>Choose an option</span>}
      </div>
    );
  }
  if (f.kind === 'checklist') {
    const arr: string[] = value ?? [];
    return (
      <div className={s.block}>
        <span className={s.label}>{label}</span>
        <div className={s.checklist}>
          {(f.options ?? []).map((o) => (
            <Checkbox key={o} checked={arr.includes(o)} onChange={(c) => onChange(c ? [...arr, o] : arr.filter((x) => x !== o))}>
              {o}
            </Checkbox>
          ))}
        </div>
        {showError && <span className={s.err}>Please confirm every item to donate safely</span>}
      </div>
    );
  }
  if (f.kind === 'checkbox')
    return (
      <div>
        <Checkbox checked={!!value} onChange={onChange} invalid={showError}>
          {f.label}
        </Checkbox>
        {showError && <span className={s.err}>Required</span>}
      </div>
    );
  if (f.kind === 'toggle')
    return (
      <div className={s.toggleRow}>
        <span>{f.label}</span>
        <Toggle on={!!value} onChange={onChange} label={f.label} />
      </div>
    );
  if (f.kind === 'phone')
    return (
      <TextField
        label={f.label}
        value={value ?? ''}
        onChange={(v) => onChange(formatPhone(v))}
        placeholder="3XXX XXXX"
        inputMode="tel"
        error={(showError || (value && value.replace(/\s/g, '').length >= 8)) && !validPhone(value ?? '') ? phoneError : null}
      />
    );
  return <TextField label={label} value={value ?? ''} onChange={onChange} error={showError ? 'Required' : null} />;
}

/* ---------- R2 Confirmed + ticket ---------- */
export function ConfirmedScreen() {
  const route = useRoute();
  const nav = useNav();
  const { state, update } = useStore();
  useT();
  const e = eventById(route.params.event) ?? events[0];
  const r = state.regs[e.id];
  const rem = r?.reminders ?? { day: true, hour: true };
  const [main, ...restParts] = e.titleFull.split(':');
  const rest = restParts.join(':').trim();
  const done = () => {
    const stack = nav.state.stack;
    const i = stack.map((x) => x.id).lastIndexOf('E1');
    if (i >= 0) nav.reset(stack.slice(0, i + 1));
    else nav.pop();
  };
  return (
    <Page noHeader className={s.r2}>
      <Confetti count={110} origin={0.12} />
      <div className={s.r2Inner}>
        <motion.div className={s.check} initial={{ scale: 0.3, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 380, damping: 18 }}>
          <svg width="72" height="72" viewBox="0 0 72 72" aria-hidden>
            <circle cx="36" cy="36" r="34" fill="#34C759" />
            <motion.path d="M21 37l10 10 20-22" stroke="#fff" strokeWidth="7" fill="none" strokeLinecap="round" strokeLinejoin="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ delay: 0.2, duration: 0.45 }} />
          </svg>
          <span className={s.ring} />
        </motion.div>
        <h1 className={s.r2Title}>You're in, {student.firstName}! 🎉</h1>
        <motion.div className={s.ticket} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ delay: 0.15 }}>
          <div className={s.ticketHead}>
            <EventThumb e={e} size={88} radius={18} />
            <div>
              <strong>{main}</strong>
              {rest && <span>{rest}</span>}
            </div>
          </div>
          <p className={s.ticketMeta}>
            {dayShort(e.date)} · {time12(e.start)} · {shortVenue(e.venue)}
          </p>
          <div className={s.perf} />
          <QR value={`CAMPUSLIFE|${e.id}|${student.studentId}|${startOf(e).toISOString()}`} size={150} />
          <p className={s.door}>{t('Show this at the door')}</p>
        </motion.div>
        <Group className={s.reminders}>
          <Row label="Remind me 1 day before" right={<Toggle on={rem.day} onChange={(v) => setReminders(update, e.id, { ...rem, day: v })} label="Remind me 1 day before" />} />
          <Row label="Remind me 1 hour before" right={<Toggle on={rem.hour} onChange={(v) => setReminders(update, e.id, { ...rem, hour: v })} label="Remind me 1 hour before" />} />
        </Group>
        <div className={s.actions}>
          <Button variant="secondary" onClick={() => { downloadIcs(e); nav.toast({ text: 'Added to your calendar' }); }}>
            {t('Add to calendar')}
          </Button>
          <Button onClick={done}>{t('Done')}</Button>
        </div>
        <button className={s.link} onClick={() => nav.reset([{ key: 'm1-' + Date.now(), id: 'M1', params: {} }])}>
          {t('View in My Events')}
        </button>
      </div>
    </Page>
  );
}

/* ---------- R3 Joined the waitlist ---------- */
export function WaitlistScreen() {
  const route = useRoute();
  const nav = useNav();
  const { state, update } = useStore();
  const title = useEventTitle();
  const e = eventById(route.params.event) ?? events[1];
  const r = state.regs[e.id];
  const pos = r?.position ?? e.waitlistPosition ?? 3;
  return (
    <Page noHeader>
      <div className={s.r3}>
        <motion.div className={s.wlBadge} initial={{ scale: 0.5, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ type: 'spring', stiffness: 300, damping: 18 }}>
          <span>#{pos}</span>
        </motion.div>
        <h1>You're #{pos} on the waitlist.</h1>
        <p className={s.r3Event}>
          <EventThumb e={e} size={40} radius={10} /> {title(e)} · {dayShort(e.date)}, {time12(e.start)}
        </p>
        <div className={s.steps}>
          <div>
            <span>1</span>
            <p>If a spot opens, we'll notify you right away.</p>
          </div>
          <div>
            <span>2</span>
            <p>We'll hold it for you for 2 hours. Tap “Claim spot” to take it.</p>
          </div>
          <div>
            <span>3</span>
            <p>The event shows in My Events under the Waitlist tab meanwhile.</p>
          </div>
        </div>
        <Button full onClick={() => (nav.state.stack.length > 1 ? nav.pop() : nav.tab('M1'))}>
          {t('Done')}
        </Button>
        {r?.status === 'waitlist' && (
          <button
            className={s.leave}
            onClick={() => {
              const undo = cancel(update, state, e.id);
              nav.pop();
              nav.toast({ text: 'You left the waitlist', action: { label: 'Undo', run: undo } });
            }}
          >
            Leave waitlist
          </button>
        )}
      </div>
    </Page>
  );
}
