import { AnimatePresence, motion } from 'motion/react';
import { useRef, useState } from 'react';
import { clubById, clubs, eventById, events, student, tagInfo, topicInfo, Topic } from '../../data';
import { useNav, useRoute } from '../../app/nav';
import { APP_VERSION } from '../../config';
import { downloadCertificate } from '../../lib/certificate';
import { ago } from '../../lib/format';
import { t, useT } from '../../lib/i18n';
import { Notif, NotifFilter, notifGroup, useNotifications } from '../../lib/notifications';
import { useStore } from '../../store/store';
import { Avatar } from '../../ui/Avatar';
import { Icon, LogoSymbol } from '../../ui/Icon';
import { Button, Chip, CircleButton, Dialog, EmptyState, Group, HScroll, Row, Toggle } from '../../ui/kit';
import { Page } from '../../ui/TopBar';
import { ClubLogo } from '../clubs/Clubs';
import { InterestPicker, StatusEditor } from '../onboarding/Onboarding';
import s from './Shared.module.css';

/* ---------- N1 Notifications ---------- */
export function NotificationsScreen() {
  const nav = useNav();
  const { update } = useStore();
  const all = useNotifications();
  useT();
  const [filter, setFilter] = useState<'all' | NotifFilter>('all');
  const list = all.filter((n) => filter === 'all' || n.filter === filter);
  const groups = (['Today', 'This week', 'Earlier'] as const).map((g) => ({ g, items: list.filter((n) => notifGroup(n.at) === g) })).filter((x) => x.items.length);
  const markAll = () => update((x) => ({ ...x, notifRead: Array.from(new Set([...x.notifRead, ...all.map((n) => n.id)])), notifUnread: [] }));
  return (
    <Page
      title={t('Notifications')}
      right={<CircleButton icon="gear" label="Notification settings" onClick={() => nav.push('S5')} />}
    >
      <div className={s.markRow}>
        <span>{all.filter((n) => n.unread).length} unread</span>
        <button className={s.markAll} onClick={markAll} disabled={!all.some((n) => n.unread)}>
          {t('Mark all read')}
        </button>
      </div>
      <HScroll className={s.filters}>
        {(
          [
            ['all', 'All'],
            ['events', 'Events'],
            ['clubs', 'Clubs'],
            ['certificates', 'Certificates'],
            ['updates', 'Updates'],
          ] as const
        ).map(([id, label]) => (
          <Chip key={id} selected={filter === id} onClick={() => setFilter(id)}>
            {t(label)}
          </Chip>
        ))}
      </HScroll>
      {groups.length === 0 && <EmptyState emoji="🔕" title="You're all caught up" text="New reminders, changes and certificates show up here." />}
      {groups.map(({ g, items }) => (
        <section key={g}>
          <h3 className={s.groupLabel}>{t(g)}</h3>
          <AnimatePresence initial={false}>
            {items.map((n) => (
              <NotifRow key={n.id} n={n} />
            ))}
          </AnimatePresence>
        </section>
      ))}
      <p className={s.swipeHint}>Swipe left to delete · swipe right to mark read or unread</p>
    </Page>
  );
}

function NotifRow({ n }: { n: Notif }) {
  const nav = useNav();
  const { update } = useStore();
  const [x, setX] = useState(0);
  const st = useRef<{ x: number; y: number; lock?: 'x' | 'y' } | null>(null);
  const act = () => {
    update((s) => ({ ...s, notifRead: Array.from(new Set([...s.notifRead, n.id])), notifUnread: s.notifUnread.filter((i) => i !== n.id) }));
    const a = n.action;
    if (a.screen === 'cert') {
      const e = eventById(a.params?.event);
      if (e) downloadCertificate(e);
      nav.toast({ text: 'Certificate downloaded' });
    } else if (a.screen === 'N2') nav.openOverlay('N2');
    else nav.push(a.screen as any, a.params ?? {});
  };
  const toggleRead = () =>
    update((s) =>
      n.unread
        ? { ...s, notifRead: Array.from(new Set([...s.notifRead, n.id])), notifUnread: s.notifUnread.filter((i) => i !== n.id) }
        : { ...s, notifUnread: [...s.notifUnread, n.id], notifRead: s.notifRead.filter((i) => i !== n.id) },
    );
  const del = () => {
    update((s) => ({ ...s, notifDeleted: [...s.notifDeleted, n.id] }));
    nav.toast({ text: 'Notification deleted', action: { label: 'Undo', run: () => update((s) => ({ ...s, notifDeleted: s.notifDeleted.filter((i) => i !== n.id) })) } });
  };
  return (
    <motion.div className={s.nWrap} layout exit={{ height: 0, opacity: 0 }} transition={{ duration: 0.2 }}>
      <div className={s.nBgLeft} style={{ opacity: x > 20 ? 1 : 0 }}>
        <Icon name="check" size={20} /> {n.unread ? 'Read' : 'Unread'}
      </div>
      <div className={s.nBgRight} style={{ opacity: x < -20 ? 1 : 0 }}>
        <Icon name="trash" size={20} /> Delete
      </div>
      <div
        className={`${s.nRow} ${n.unread ? s.unread : ''}`}
        style={{ transform: `translateX(${x}px)`, transition: st.current ? 'none' : 'transform 220ms cubic-bezier(.22,1,.36,1)', touchAction: 'pan-y' }}
        onPointerDown={(e) => (st.current = { x: e.clientX, y: e.clientY })}
        onPointerMove={(e) => {
          const c = st.current;
          if (!c) return;
          const dx = e.clientX - c.x;
          if (!c.lock) {
            if (Math.abs(dx) > 8) {
              c.lock = 'x';
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
            } else if (Math.abs(e.clientY - c.y) > 8) c.lock = 'y';
          }
          if (c.lock === 'x') setX(Math.max(-160, Math.min(140, dx)));
        }}
        onPointerUp={() => {
          const c = st.current;
          st.current = null;
          if (c?.lock === 'x') {
            if (x < -100) del();
            else if (x > 80) toggleRead();
          }
          setX(0);
        }}
        onPointerCancel={() => {
          st.current = null;
          setX(0);
        }}
      >
        <span className={s.nIcon}>{n.icon}</span>
        <div className={s.nText}>
          <div className={s.nHead}>
            <strong>{n.title}</strong>
            <span>{ago(n.at)}</span>
          </div>
          <p>{n.text}</p>
          <Button size="sm" variant={n.unread ? 'primary' : 'secondary'} onClick={act}>
            {n.action.label}
          </Button>
        </div>
        {n.unread && <span className={s.dot} aria-label="Unread" />}
      </div>
    </motion.div>
  );
}

/* ---------- N2 What's new ---------- */
export function WhatsNewScreen() {
  const nav = useNav();
  const { update } = useStore();
  const [all, setAll] = useState(false);
  const close = () => {
    update((x) => ({ ...x, lastSeenVersion: APP_VERSION }));
    nav.closeOverlay();
  };
  const items = [
    ['✨', 'Ask AI about your events', 'Plan your week in seconds: clashes, what to bring, free evenings.'],
    ['🗓️', 'Calendar view', 'See your month and week in My Events. Clashes are outlined in red.'],
    ['🏆', 'Club rankings', 'See which clubs are on the rise, and how the score works.'],
    ['🌙', 'Liquid Glass design', 'A fresh look in light and dark, with larger text options.'],
  ];
  const older = [
    ['1.1', 'Waitlists with 2-hour holds, and certificates in your profile.'],
    ['1.0', 'CampusLife launches: discover, register and rate campus events.'],
  ];
  return (
    <motion.div className={s.whatsNew} initial={{ opacity: 0, y: 40 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: 40 }} role="dialog" aria-label="What's new">
      <div className={s.wnArt}>
        <LogoSymbol size={110} />
        <span className={s.wnBadge}>1.2</span>
      </div>
      <h1>What's new in CampusLife {APP_VERSION}</h1>
      <p className={s.wnDate}>27 November 2026</p>
      <div className={s.wnList}>
        {items.map(([e, h, d], i) => (
          <motion.div key={h} className={s.wnItem} initial={{ opacity: 0, x: -16 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.15 + i * 0.08 }}>
            <span>{e}</span>
            <div>
              <strong>{h}</strong>
              <p>{d}</p>
            </div>
          </motion.div>
        ))}
        {all &&
          older.map(([v, d]) => (
            <div key={v} className={s.wnOld}>
              <strong>Version {v}</strong>
              <p>{d}</p>
            </div>
          ))}
      </div>
      <div className={s.wnFoot}>
        <Button full size="lg" onClick={close}>
          {t('Got it')}
        </Button>
        {!all && (
          <button className={s.wnLink} onClick={() => setAll(true)}>
            See all release notes
          </button>
        )}
      </div>
    </motion.div>
  );
}

/* ---------- P1 My profile ---------- */
const BADGES = [
  ['🎟️', 'First event'],
  ['🌅', 'Early bird'],
  ['🤝', '5 volunteer hours'],
  ['🔟', '10 events'],
];
export function ProfileScreen() {
  const nav = useNav();
  const route = useRoute();
  const { state } = useStore();
  useT();
  const preview = !!route.params.preview;
  const attended = events.filter((e) => ['attended', 'rated'].includes(state.regs[e.id]?.status ?? ''));
  const hours = attended.reduce((x, e) => x + e.volunteerHours, 0) + state.profile.volunteerHoursExtra;
  const myClubs = clubs.filter((c) => state.clubs[c.id]?.membership === 'member' && !state.profile.hiddenClubs.includes(c.id));
  const certs = attended.filter((e) => e.perks.includes('certificate'));
  const p = state.profile;
  const priv = state.settings.privacy;
  return (
    <Page title={preview ? 'Preview' : t('My profile')} right={!preview ? <CircleButton icon="pencil" label={t('Edit profile')} onClick={() => nav.push('P2')} /> : undefined}>
      {preview && <div className={s.previewBanner}>This is how club members see you</div>}
      <div className={s.profile}>
        <Avatar size={112} presence={priv.showStatus || !preview ? true : undefined} />
        <h1>{student.name}</h1>
        <p className={s.meta}>
          {student.major} · Year {student.year}
        </p>
        {(priv.showStatus || !preview) && p.status.text && (
          <p className={s.status}>
            {p.status.emoji} {p.status.text}
          </p>
        )}
        {p.bio && <p className={s.bio}>{p.bio}</p>}
      </div>
      {!preview && (
        <div className={s.stats}>
          <div>
            <b>{attended.length}</b>
            <span>Events attended</span>
          </div>
          <div>
            <b>{hours}</b>
            <span>Volunteer hours</span>
          </div>
          <div>
            <b>{clubs.filter((c) => state.clubs[c.id]?.membership === 'member').length}</b>
            <span>Clubs</span>
          </div>
        </div>
      )}
      {p.interests.length > 0 && (
        <Group label="Interests">
          <div className={s.chips}>
            {(p.tags ?? []).map((i) => tagInfo(i)).filter(Boolean).map((tg) => (
              <span key={tg!.id} className={s.interest}>
                {tg!.emoji} {tg!.label}
              </span>
            ))}
            {p.interests.map((i) => (
              <span key={i} className={s.interest}>
                {topicInfo(i).emoji} {topicInfo(i).short}
              </span>
            ))}
          </div>
        </Group>
      )}
      {(priv.showClubs || !preview) && myClubs.length > 0 && (
        <Group label="My clubs">
          {myClubs.map((c) => (
            <Row key={c.id} icon={<ClubLogo c={c} size={32} />} label={c.name} value={state.clubs[c.id].role} onClick={preview ? undefined : () => nav.push('C2', { club: c.id })} />
          ))}
        </Group>
      )}
      {(priv.showBadges || !preview) && (
        <Group label="Badges">
          <div className={s.badges}>
            {BADGES.map(([e, b], i) => (
              <span key={b} className={`${s.badge} ${i === 3 ? s.locked : ''}`} title={i === 3 ? 'Attend 10 events to unlock' : undefined}>
                <span>{e}</span>
                {b}
              </span>
            ))}
          </div>
        </Group>
      )}
      {!preview && (
        <Group label="Certificates">
          {certs.length === 0 && <Row label="No certificates yet" />}
          {certs.map((e) => (
            <Row
              key={e.id}
              icon={<span style={{ fontSize: 22 }}>🎓</span>}
              label={e.title}
              sub={e.organizer.split(',')[0]}
              right={
                <Button size="sm" variant="secondary" icon="download" onClick={() => { downloadCertificate(e); nav.toast({ text: 'Certificate downloaded' }); }}>
                  PDF
                </Button>
              }
            />
          ))}
        </Group>
      )}
      {!preview && (
        <div className={s.pActions}>
          <Button full onClick={() => nav.push('P2')}>
            {t('Edit profile')}
          </Button>
          <button className={s.link} onClick={() => nav.push('P1', { preview: true })}>
            Preview as others see it
          </button>
        </div>
      )}
    </Page>
  );
}

/* ---------- P2 Edit profile ---------- */
export function EditProfileScreen() {
  const nav = useNav();
  const { state, update } = useStore();
  const [draft, setDraft] = useState(state.profile);
  const [confirm, setConfirm] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const dirty = JSON.stringify(draft) !== JSON.stringify(state.profile);
  const save = () => {
    update((x) => ({ ...x, profile: draft }));
    nav.pop();
    nav.toast({ text: 'Profile saved' });
  };
  const memberOf = clubs.filter((c) => state.clubs[c.id]?.membership === 'member');
  return (
    <Page
      title={t('Edit profile')}
      onBack={() => (dirty ? setConfirm(true) : nav.pop())}
      right={
        <button className={s.save} disabled={!dirty} onClick={save}>
          {t('Save')}
        </button>
      }
    >
      <div className={s.edit}>
        <div className={s.photoRow}>
          <span className={s.photoPreview}>
            {draft.photo ? <img src={draft.photo} alt="" /> : <Avatar size={96} />}
          </span>
          <div className={s.photoBtns}>
            <Button size="sm" variant="secondary" icon="image" onClick={() => fileRef.current?.click()}>
              Change photo
            </Button>
            {draft.photo && (
              <Button size="sm" variant="plain" onClick={() => setDraft({ ...draft, photo: null })}>
                Remove
              </Button>
            )}
          </div>
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            hidden
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (!f) return;
              const r = new FileReader();
              r.onload = () => {
                const img = new Image();
                img.onload = () => {
                  const cv = document.createElement('canvas');
                  cv.width = cv.height = 256;
                  const k = Math.max(256 / img.width, 256 / img.height);
                  cv.getContext('2d')!.drawImage(img, (256 - img.width * k) / 2, (256 - img.height * k) / 2, img.width * k, img.height * k);
                  setDraft((d) => ({ ...d, photo: cv.toDataURL('image/jpeg', 0.85) }));
                };
                img.src = String(r.result);
              };
              r.readAsDataURL(f);
            }}
          />
        </div>
        <label className={s.fieldLabel}>
          Bio <span>{draft.bio.length}/150</span>
        </label>
        <textarea className={s.textarea} value={draft.bio} maxLength={150} rows={3} onChange={(e) => setDraft({ ...draft, bio: e.target.value })} />
        <h3 className={s.h3}>Status</h3>
        <StatusEditor value={draft.status} onChange={(v) => setDraft({ ...draft, status: v })} />
        <h3 className={s.h3}>Interests</h3>
        <p className={s.meta}>Changing these updates your suggestions.</p>
        <InterestPicker value={draft.interests} onChange={(v: Topic[]) => setDraft({ ...draft, interests: v })} tags={draft.tags ?? []} onTags={(v: string[]) => setDraft({ ...draft, tags: v })} />
        <h3 className={s.h3}>Public clubs</h3>
        <Group>
          {memberOf.map((c) => (
            <Row
              key={c.id}
              icon={<ClubLogo c={c} size={30} />}
              label={c.name}
              right={
                <Toggle
                  on={!draft.hiddenClubs.includes(c.id)}
                  onChange={(v) => setDraft({ ...draft, hiddenClubs: v ? draft.hiddenClubs.filter((x) => x !== c.id) : [...draft.hiddenClubs, c.id] })}
                  label={`Show ${c.name} on my profile`}
                />
              }
            />
          ))}
        </Group>
      </div>
      <AnimatePresence>
        {confirm && (
          <Dialog title="Discard changes?" text="Your edits to your profile won't be saved." onClose={() => setConfirm(false)}>
            <Button variant="danger" full onClick={() => { setConfirm(false); nav.pop(); }}>
              Discard
            </Button>
            <Button variant="tinted" full onClick={() => setConfirm(false)}>
              Keep editing
            </Button>
          </Dialog>
        )}
      </AnimatePresence>
    </Page>
  );
}
export { clubById };
