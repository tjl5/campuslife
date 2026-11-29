import { motion } from 'motion/react';
import { useEffect, useRef, useState } from 'react';
import { CLEvent, clubById, eventById, events, student, topicInfo, typeLabel, shortVenue } from '../../data';
import { useNav, useRoute, useViewport } from '../../app/nav';
import { availability, clashesWith, closesAt, isUpcoming, seatsLeft, startOf } from '../../lib/events';
import { dayLong, dayShort, time12 } from '../../lib/format';
import { downloadIcs, openMaps, share } from '../../lib/ics';
import { t, useT } from '../../lib/i18n';
import { joinWaitlist, toggleSaved } from '../../store/actions';
import { useStore } from '../../store/store';
import { Icon } from '../../ui/Icon';
import { Avatar } from '../../ui/Avatar';
import { Button, CircleButton, EventCover, HScroll, Stars, Tag } from '../../ui/kit';
import { Page, PageHandle } from '../../ui/TopBar';
import { EventMiniCard, useEventTitle } from '../shared/EventCards';
import s from './Event.module.css';

const PERK_CHIP: Record<string, string> = { certificate: '🎓 Certificate', 'volunteer-hours': '🤝 Volunteer hours', food: '🍽️ Food provided' };

export function eventDateLine(e: CLEvent) {
  if (e.endDate && e.endDate !== e.date) {
    const a = dayShort(e.date).split(' ');
    return { main: `${a[0]} ${a[1]} – ${dayLong(e.endDate)}`, sub: `${dayShort(e.date).split(' ')[0]} ${time12(e.start)} – ${dayShort(e.endDate).split(' ')[0]} ${time12(e.end)}` };
  }
  return { main: dayLong(e.date), sub: `${time12(e.start)} – ${time12(e.end)}` };
}

function friendsGoing(e: CLEvent) {
  return 3 + ((e.seatsTaken * 7) % 9);
}

export function useRegisterAction(e: CLEvent) {
  const { state, update } = useStore();
  const nav = useNav();
  const r = state.regs[e.id];
  const av = availability(state, e);
  if (r?.status === 'registered') return { label: `${t('Registered ✓')} · ${t('View ticket')}`, variant: 'success' as const, run: () => nav.push('M3', { event: e.id }) };
  if (r?.status === 'waitlist') return { label: `Waitlist #${r.position ?? 3} · View`, variant: 'secondary' as const, run: () => nav.push('R3', { event: e.id }) };
  if (r?.status === 'attended') return { label: t('Rate this event'), variant: 'primary' as const, run: () => nav.push('F1', { event: e.id }) };
  if (r?.status === 'rated') return { label: `You rated it ${r.myRating ?? r.rating?.overall ?? 5}★`, variant: 'secondary' as const, disabled: true, run: () => {} };
  if (av === 'past' || av === 'closed') return { label: t('Registration closed'), variant: 'primary' as const, disabled: true, run: () => {} };
  if (av === 'full')
    return {
      label: t('Join waitlist'),
      variant: 'secondary' as const,
      run: () => {
        joinWaitlist(update, e);
        nav.push('R3', { event: e.id });
      },
    };
  return { label: t('Register'), variant: 'primary' as const, run: () => nav.openSheet('R1', { event: e.id }) };
}

export function EventDetailsScreen() {
  const route = useRoute();
  const nav = useNav();
  const vp = useViewport();
  const { state, update } = useStore();
  const title = useEventTitle();
  useT();
  const e = eventById(route.params.event) ?? events[0];
  const pageRef = useRef<PageHandle>(null);
  const [more, setMore] = useState(false);
  const isDetailPane = nav.state.detail?.key === route.key;
  const r = state.regs[e.id];
  const left = seatsLeft(state, e);
  const av = availability(state, e);
  const action = useRegisterAction(e);
  const club = clubById(e.organizerClubId);
  const clashes = clashesWith(state, e);
  const dl = eventDateLine(e);
  const pct = Math.min(100, Math.round(((e.seatsTotal - left) / e.seatsTotal) * 100));
  const saved = state.saved.includes(e.id);
  const similar = events.filter((x) => x.id !== e.id && isUpcoming(x) && (x.topic === e.topic || x.type === e.type)).slice(0, 4);
  const similarAll = similar.length >= 2 ? similar : [...similar, ...events.filter((x) => x.id !== e.id && isUpcoming(x) && !similar.includes(x))].slice(0, 4);
  const seatTone = av === 'full' || av === 'closed' || av === 'past' ? 'grey' : av === 'few' || av === 'closing' ? 'orange' : 'green';
  const statusLabel = av === 'past' ? 'Ended' : av === 'closed' ? 'Closed' : av === 'full' ? 'Full' : av === 'few' ? 'Few seats' : av === 'closing' ? 'Closing soon' : 'Open';
  const web = vp.mode === 'web';

  // Tour step 9 auto-scroll hook: the tour drives scrolling through this attribute.
  useEffect(() => {
    const el = pageRef.current?.scrollEl();
    if (el) (el as any).__eventScroller = true;
  }, []);

  const onShare = async () => {
    const res = await share(e.titleFull, `${e.title} · ${dayShort(e.date)} · ${shortVenue(e.venue)}`);
    if (res === 'copied') nav.toast({ text: 'Link copied' });
  };

  const registerPanel = (
    <div className={`${s.registerBar} ${web ? s.registerPanel : 'glass'}`} data-tour="register">
      <div className={s.price}>
        <strong>{e.cost === 0 ? t('Free') : `BD ${e.cost}`}</strong>
        <span className={`${s.seatsMini} ${s['tone_' + seatTone]}`}>
          {av === 'past' ? 'Event ended' : av === 'closed' ? 'Registration closed' : av === 'full' ? `Full · ${e.seatsTotal} seats` : `${left} seats left`}
        </span>
      </div>
      <Button variant={action.variant} onClick={action.run} disabled={action.disabled} className={s.regBtn}>
        {action.label}
      </Button>
      {web && (
        <div className={s.panelInfo}>
          <div>
            <Icon name="calendar" size={18} /> {dl.main}, {dl.sub}
          </div>
          <div>
            <Icon name="pin" size={18} /> {shortVenue(e.venue)}
          </div>
          <div>
            <Icon name="clock" size={18} /> Registration closes {dayShort(e.registrationCloses.slice(0, 10))}, {time12(e.registrationCloses.slice(11))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <Page
      ref={pageRef}
      title={title(e)}
      floatingHeader
      onBack={isDetailPane ? () => nav.setNav({ ...nav.state, detail: null }) : undefined}
      back={!(isDetailPane && false)}
      right={
        <>
          <CircleButton icon="shareUp" label={t('Share')} onClick={onShare} />
          <CircleButton
            icon="bookmark"
            label={saved ? 'Remove from saved' : 'Save'}
            active={saved}
            onClick={() => {
              toggleSaved(update, e.id);
              nav.toast({ text: saved ? 'Removed from saved' : 'Saved to My Events' });
            }}
          />
        </>
      }
      bottom={web ? undefined : registerPanel}
      bodyClassName={s.body}
    >
      <div className={web ? s.webCols : undefined}>
        <div className={s.mainCol}>
          <div className={s.hero}>
            <EventCover e={e} radius={28} />
          </div>
          <h1 className={s.title}>{title(e)}</h1>
          {e.titleFull !== e.title && <p className={s.titleFull}>{e.titleFull}</p>}
          <div className={s.tags}>
            <span className={`${s.pill} glass`}>
              <span>{t(topicInfo(e.topic).label)}</span>
            </span>
            <span className={`${s.pill} glass`}>
              <span>{typeLabel(e.type)}</span>
            </span>
            {r?.status === 'registered' && e.change && <Tag tone="orange">Changed</Tag>}
          </div>
          {e.rating && (
            <div className={s.ratingLine} data-pitch="rating">
              <span className={s.star}>★ {e.rating.average.toFixed(1)}</span>
              <span>
                {e.rating.count} reviews{e.rating.note ? ` · ${e.rating.note}` : ''}
              </span>
            </div>
          )}

          {e.change && r?.status === 'registered' && (
            <div className={s.banner}>
              <Icon name="info" size={18} />
              <span>
                Time changed: now <b>{time12(e.change.to)}</b> (was {time12(e.change.from)}). {e.change.reason}.
              </span>
            </div>
          )}
          {clashes.length > 0 && r?.status !== 'attended' && r?.status !== 'rated' && isUpcoming(e) && (
            <div className={`${s.banner} ${s.bannerRed}`}>
              <Icon name="warning" size={18} />
              <span>
                Clashes with <b>{clashes.map((c) => c.title).join(', ')}</b> ({clashes.map((c) => `${time12(c.start)}–${time12(c.end)}`).join(', ')})
              </span>
            </div>
          )}

          <div className={s.info} data-tour="when-where">
            <InfoRow icon="calendar" main={dl.main} sub={dl.sub} action={t('Add')} onAction={() => { downloadIcs(e); nav.toast({ text: 'Added to your calendar' }); }} />
            <InfoRow icon="pin" main={shortVenue(e.venue)} sub={e.building === 'Off campus' ? e.venue.includes('(') ? e.venue.split('(')[1].replace(')', '') : 'Off campus' : 'Sakhir Campus'} action={t('Map')} onAction={() => openMaps(e.venue)} />
            <InfoRow
              icon="building"
              main={e.organizer.split(/,| with /)[0]}
              sub={e.organizer.includes(' with ') ? 'with ' + e.organizer.split(' with ')[1] : club ? `${club.members} members` : 'University of Bahrain'}
              action={club ? t('View') : undefined}
              onAction={club ? () => nav.push('C2', { club: club.id }) : undefined}
              tour="organizer"
            />
          </div>

          <div className={s.seats} data-tour="seats">
            <div className={s.bar}>
              <motion.span className={`${s.fill} ${s['fill_' + seatTone]}`} initial={{ width: 0 }} animate={{ width: `${pct}%` }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }} />
            </div>
            <div className={s.seatsRow}>
              <strong>{av === 'full' ? `Full · ${e.seatsTotal} seats` : t('{n} of {t} seats left', { n: left, t: e.seatsTotal })}</strong>
              <Tag tone={seatTone === 'green' ? 'green' : seatTone}>{t(statusLabel)}</Tag>
            </div>
            <p className={s.closes}>
              {av === 'closed' || av === 'past' ? 'Registration closed ' : 'Registration closes '}
              {dayShort(e.registrationCloses.slice(0, 10))}, {time12(e.registrationCloses.slice(11))}
            </p>
            {isUpcoming(e) && (
              <div className={s.friends} data-pitch="friends">
                <span className={s.faces}>
                  <span style={{ background: '#FF3A00' }}>👤</span>
                  <span style={{ background: '#FF52D9' }}>👤</span>
                  <span style={{ background: '#AD54FF' }}>👤</span>
                </span>
                {friendsGoing(e)} students from your college are going
              </div>
            )}
          </div>

          <section className={s.section} data-tour="about">
            <h2>{t('About')}</h2>
            <div className={`${s.about} ${more ? s.aboutOpen : ''}`} data-selectable>
              {e.description.split('\n\n').map((p, i) => (
                <p key={i}>{p}</p>
              ))}
            </div>
            <button className={s.more} onClick={() => setMore((m) => !m)}>
              {more ? t('Show less') : t('Read more')}
            </button>
            {e.sourceUrl && (
              <a className={s.source} href={e.sourceUrl} target="_blank" rel="noopener noreferrer">
                <Icon name="link" size={15} /> Based on a real UoB event
              </a>
            )}
            {e.sample && <p className={s.sample}>Sample club event for this prototype.</p>}
          </section>

          {e.agenda.length > 0 && (
            <section className={s.section} data-tour="agenda">
              <h2>{t('Agenda')}</h2>
              <ol className={s.agenda}>
                {e.agenda.map((a, i) => (
                  <li key={i}>
                    <span className={s.aTime}>{time12(a.time)}</span>
                    <span className={s.aDot} />
                    <span className={s.aItem}>{a.item}</span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          {e.speaker && (
            <section className={s.section}>
              <h2>{t('Speaker')}</h2>
              <div className={s.speaker}>
                <Avatar name={e.speaker.name} size={56} />
                <div>
                  <strong>{e.speaker.name}</strong>
                  <span>{e.speaker.role}</span>
                </div>
              </div>
            </section>
          )}

          <section className={s.section}>
            <h2>{t('Good to know')}</h2>
            <div className={s.chips}>
              <span className={`${s.pill} glass`}>{e.cost === 0 ? '🆓 Free' : `💳 BD ${e.cost}`}</span>
              <span className={`${s.pill} glass`}>{e.language === 'en' ? '🇬🇧 English' : '🇧🇭 Arabic'}</span>
              <span className={`${s.pill} glass`}>{e.format === 'in-person' ? '📍 In person' : e.format === 'hybrid' ? '🛰️ Hybrid' : '💻 Online'}</span>
              {e.perks.map((p) => (
                <span key={p} className={`${s.pill} glass`}>
                  {PERK_CHIP[p]}
                  {p === 'volunteer-hours' && e.volunteerHours ? ` · ${e.volunteerHours} h` : ''}
                </span>
              ))}
              <span className={`${s.pill} glass`}>👥 {e.audience.includes('all') ? 'All students' : e.audience.map((a) => a.replace('College of ', '')).join(', ')}</span>
            </div>
            {e.costNote && <p className={s.note}>{e.costNote}</p>}
          </section>

          <section className={s.section}>
            <h2>Location</h2>
            <button className={s.map} onClick={() => openMaps(e.venue)} aria-label={`Open ${shortVenue(e.venue)} in Maps`}>
              <MapArt />
              <span className={s.mapLabel}>
                <Icon name="pin" size={16} /> {shortVenue(e.venue)}
              </span>
            </button>
          </section>

          {e.rating && (
            <section className={s.section}>
              <h2>Ratings</h2>
              <div className={s.ratingCard}>
                <span className={s.bigRating}>{e.rating.average.toFixed(1)}</span>
                <div>
                  <Stars value={Math.round(e.rating.average)} size={20} gap={2} />
                  <span>
                    from {e.rating.count} reviews{e.rating.note ? ` · ${e.rating.note}` : ''}
                  </span>
                </div>
              </div>
            </section>
          )}

          <section className={s.section}>
            <h2>{t('You might also like')}</h2>
          </section>
          <HScroll gap={14}>
            {similarAll.map((x) => (
              <EventMiniCard key={x.id} e={x} />
            ))}
          </HScroll>
        </div>
        {web && <aside className={s.sideCol}>{registerPanel}</aside>}
      </div>
    </Page>
  );
}

function InfoRow({ icon, main, sub, action, onAction, tour }: { icon: string; main: string; sub: string; action?: string; onAction?: () => void; tour?: string }) {
  return (
    <div className={s.infoRow} data-tour={tour}>
      <span className={s.infoIcon}>
        <Icon name={icon} size={24} stroke={1.8} />
      </span>
      <span className={s.infoText}>
        <strong>{main}</strong>
        <span>{sub}</span>
      </span>
      {action && (
        <button className={`${s.infoBtn} glass`} onClick={onAction}>
          <span>{action}</span>
        </button>
      )}
    </div>
  );
}

function MapArt() {
  return (
    <svg viewBox="0 0 360 150" preserveAspectRatio="xMidYMid slice" className={s.mapArt} aria-hidden>
      <rect width="360" height="150" fill="var(--map-bg)" />
      <path d="M0 105 C80 90 120 130 200 110 S320 70 360 85 V150 H0z" fill="var(--map-water)" />
      <path d="M-10 40 L370 62" stroke="var(--map-road)" strokeWidth="10" />
      <path d="M120 -10 L150 160" stroke="var(--map-road)" strokeWidth="8" />
      <path d="M260 -10 L235 160" stroke="var(--map-road)" strokeWidth="6" />
      <rect x="164" y="70" width="44" height="26" rx="6" fill="var(--map-block)" />
      <rect x="40" y="58" width="56" height="30" rx="6" fill="var(--map-block)" />
      <rect x="270" y="22" width="60" height="28" rx="6" fill="var(--map-block)" />
      <circle cx="186" cy="58" r="16" fill="#FF3A00" />
      <circle cx="186" cy="58" r="6" fill="#fff" />
    </svg>
  );
}
export { student };
