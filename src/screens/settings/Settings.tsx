import { AnimatePresence } from 'motion/react';
import { ReactNode, useState } from 'react';
import { student } from '../../data';
import { mkRoute, useNav } from '../../app/nav';
import { APP_VERSION } from '../../config';
import { downloadText } from '../../lib/ics';
import { t, useT } from '../../lib/i18n';
import type { MyEventsView, Settings, ThemePref } from '../../store/state';
import { useStore } from '../../store/store';
import { Avatar } from '../../ui/Avatar';
import { Icon } from '../../ui/Icon';
import { Button, Dialog, Group, Row, Segmented, Sheet, TextField, Toggle } from '../../ui/kit';
import { Page } from '../../ui/TopBar';
import s from './Settings.module.css';

function useSettings() {
  const { state, update } = useStore();
  const set = (patch: Partial<Settings>) => update((x) => ({ ...x, settings: { ...x.settings, ...patch } }));
  return { st: state.settings, set, state, update };
}
const THEME_LABEL: Record<ThemePref, string> = { system: 'System', light: 'Light', dark: 'Dark' };
const LANGS: Record<string, string> = { en: 'English', ar: 'العربية' };

/* ---------- S1 Settings ---------- */
export function SettingsScreen() {
  const nav = useNav();
  const { st, state } = useSettings();
  useT();
  return (
    <Page large title={t('Settings')}>
      <div className={s.wrap}>
        <button className={s.profileCard} onClick={() => nav.push('P2')}>
          <Avatar size={60} />
          <span>
            <strong>{student.name}</strong>
            <span>{t('Edit profile')} ›</span>
          </span>
        </button>
        <Group label={t('Account')}>
          <Row icon={<Icon name="mail" size={20} />} label={t('University email')} value={<span className={s.small}>{student.email}</span>} />
          <Row icon={<Icon name="key" size={20} />} label="Change password" onClick={() => nav.push('A3')} />
          <Row icon={<Icon name="link" size={20} />} label="Connected accounts" value="Microsoft 365" onClick={() => nav.toast({ text: 'Signed in with Microsoft 365 (university SSO)' })} />
        </Group>
        <Group label={t('Preferences')}>
          <Row icon={<Icon name="moon" size={20} />} label={t('Appearance')} value={t(THEME_LABEL[st.theme])} onClick={() => nav.push('S2')} />
          <Row icon={<Icon name="globe" size={20} />} label={t('Language')} value={LANGS[st.language] ?? 'English'} onClick={() => nav.push('S3')} />
          <Row icon={<Icon name="bell" size={20} />} label={t('Notifications')} onClick={() => nav.push('S5')} />
        </Group>
        <Group label={t('Privacy and safety')}>
          <Row icon={<Icon name="shield" size={20} />} label={t('Privacy')} onClick={() => nav.push('S4')} />
          <Row icon={<Icon name="block" size={20} />} label="Blocked members" value={state.blocked.length || 'None'} onClick={() => nav.toast({ text: state.blocked.length ? `${state.blocked.length} blocked. Unblock them from their profile.` : 'You have not blocked anyone' })} />
        </Group>
        <Group label={t('Help')}>
          <Row
            icon={<Icon name="sparkle" size={20} />}
            label={t('Replay tutorial')}
            onClick={() => nav.setNav({ stack: [mkRoute('H1')], sheet: null, detail: null, overlay: mkRoute('T1', { step: 1 }), dir: 1 })}
          />
          <Row icon={<Icon name="help" size={20} />} label="Help center" onClick={() => nav.toast({ text: 'Help center opens in the browser (not in the prototype)' })} />
          <Row icon={<Icon name="chat" size={20} />} label="Send feedback" onClick={() => nav.toast({ text: 'Thanks! Feedback form coming soon.' })} />
          <Row icon={<Icon name="flag" size={20} />} label="Report a problem" onClick={() => nav.toast({ text: 'Problem report started. Screenshot attached.' })} />
          <Row icon={<Icon name="info" size={20} />} label={t("What's new")} onClick={() => nav.openOverlay('N2')} />
        </Group>
        <Group label="About">
          <Row label={t('Version')} value={`${APP_VERSION} (prototype)`} />
          <Row label="Terms" onClick={() => nav.toast({ text: 'Terms of use (placeholder in the prototype)' })} />
          <Row label="Privacy policy" onClick={() => nav.toast({ text: 'Privacy policy (placeholder in the prototype)' })} />
        </Group>
        <Group>
          <Row label={t('Log out')} danger onClick={() => nav.openSheet('S6')} />
        </Group>
        <p className={s.foot}>CampusLife · ITCS316 HCI prototype · University of Bahrain</p>
      </div>
    </Page>
  );
}

/* ---------- S2 Appearance ---------- */
export function AppearanceScreen() {
  const { st, set } = useSettings();
  useT();
  return (
    <Page title={t('Appearance')}>
      <div className={s.wrap}>
        <Group label={t('Theme')}>
          <div className={s.tiles}>
            {(['light', 'dark', 'system'] as ThemePref[]).map((th) => (
              <button key={th} className={`${s.tile} ${st.theme === th ? s.tileOn : ''}`} onClick={() => set({ theme: th })} aria-pressed={st.theme === th}>
                <span className={`${s.mock} ${s['mock_' + th]}`}>
                  <span className={s.mockBar} />
                  <span className={s.mockCard} />
                  <span className={s.mockCard} />
                  <span className={s.mockTab} />
                </span>
                <span className={s.tileLabel}>
                  <span className={s.radio}>{st.theme === th && <span />}</span>
                  {t(THEME_LABEL[th])}
                </span>
                {th === 'system' && <span className={s.tileSub}>Follows your device</span>}
              </button>
            ))}
          </div>
        </Group>
        <Group label={t('Text size')}>
          <div className={s.slider}>
            <span style={{ fontSize: 13 }}>A</span>
            <input type="range" min={0.85} max={1.3} step={0.05} value={st.textScale} onChange={(e) => set({ textScale: Number(e.target.value) })} aria-label={t('Text size')} />
            <span style={{ fontSize: 22 }}>A</span>
          </div>
          <p className={s.previewText}>Build-a-Bot Night starts today at 6:00 PM in the Robotics Lab.</p>
        </Group>
        <Group label={t('Advanced')}>
          <Row label={t('Reduce motion')} sub="Fades instead of animations" right={<Toggle on={st.reduceMotion} onChange={(v) => set({ reduceMotion: v })} label={t('Reduce motion')} />} />
          <div className={s.rowBlock}>
            <span>Default My Events view</span>
            <Segmented<MyEventsView>
              small
              label="Default My Events view"
              value={st.myEventsView}
              onChange={(v) => set({ myEventsView: v })}
              options={[
                { id: 'list', label: 'List' },
                { id: 'cards', label: 'Cards' },
                { id: 'gallery', label: 'Gallery' },
                { id: 'compact', label: 'Compact' },
                { id: 'calendar', label: 'Calendar' },
              ]}
            />
          </div>
          <div className={s.rowBlock}>
            <span>Start week on</span>
            <Segmented<'0' | '1'>
              small
              label="Start week on"
              value={String(st.weekStart) as '0' | '1'}
              onChange={(v) => set({ weekStart: Number(v) as 0 | 1 })}
              options={[
                { id: '0', label: 'Sunday' },
                { id: '1', label: 'Monday' },
              ]}
            />
          </div>
          <Row label="Show seat counts on cards" right={<Toggle on={st.showSeats} onChange={(v) => set({ showSeats: v })} label="Show seat counts on cards" />} />
          <Row label="Compact cards" sub="Fits more events on screen" right={<Toggle on={st.compactCards} onChange={(v) => set({ compactCards: v })} label="Compact cards" />} />
        </Group>
      </div>
    </Page>
  );
}

/* ---------- S3 Language ---------- */
const MORE = [
  ['hi', 'हिन्दी', 'Hindi'],
  ['ur', 'اردو', 'Urdu'],
  ['fil', 'Filipino', 'Filipino'],
  ['fr', 'Français', 'French'],
  ['ml', 'മലയാളം', 'Malayalam'],
];
export function LanguageScreen() {
  const { st, set } = useSettings();
  const [soon, setSoon] = useState<string | null>(null);
  useT();
  return (
    <Page title={t('Language')}>
      <div className={s.wrap}>
        <Group label={t('App language')}>
          {(['en', 'ar'] as const).map((l) => (
            <Row
              key={l}
              label={LANGS[l]}
              sub={l === 'ar' ? 'Arabic · right-to-left' : 'Default'}
              onClick={() => set({ language: l })}
              right={st.language === l ? <Icon name="check" size={20} stroke={2.6} color="var(--purple)" /> : <span />}
            />
          ))}
        </Group>
        <Group label={t('More languages')} footer="Menus and buttons only. Event details stay in their original language.">
          {MORE.map(([id, native, en]) => (
            <Row key={id} label={native} sub={`${en} · ${t('Machine translated')}`} onClick={() => setSoon(en)} right={<span className={s.soon}>{t('Coming soon')}</span>} />
          ))}
        </Group>
        {soon && <div className={s.soonNote}>{soon} is coming soon. CampusLife stays in {LANGS[st.language]} for now.</div>}
        <Group>
          <Row label="Translate event descriptions" sub="Adds a “Show original” link" right={<Toggle on={st.translateDescriptions} onChange={(v) => set({ translateDescriptions: v })} label="Translate event descriptions" />} />
        </Group>
      </div>
    </Page>
  );
}

/* ---------- S4 Privacy ---------- */
export function PrivacyScreen() {
  const { st, set, state } = useSettings();
  const nav = useNav();
  const [del, setDel] = useState(false);
  const [pw, setPw] = useState('');
  const p = st.privacy;
  const sp = (patch: Partial<typeof p>) => set({ privacy: { ...p, ...patch } });
  return (
    <Page title={t('Privacy')}>
      <div className={s.wrap}>
        <Group label="Who can see my profile">
          <div className={s.rowBlock}>
            <Segmented
              label="Who can see my profile"
              value={p.visibility}
              onChange={(v) => sp({ visibility: v })}
              options={[
                { id: 'members', label: 'Members of my clubs' },
                { id: 'officers', label: 'Only club officers' },
              ]}
            />
          </div>
        </Group>
        <Group label="Show on my profile">
          <Row label="My status" right={<Toggle on={p.showStatus} onChange={(v) => sp({ showStatus: v })} label="Show my status" />} />
          <Row label="My clubs" right={<Toggle on={p.showClubs} onChange={(v) => sp({ showClubs: v })} label="Show my clubs" />} />
          <Row label="Events I'm attending" right={<Toggle on={p.showEvents} onChange={(v) => sp({ showEvents: v })} label="Show events I'm attending" />} />
          <Row label="My badges" right={<Toggle on={p.showBadges} onChange={(v) => sp({ showBadges: v })} label="Show my badges" />} />
        </Group>
        <Group label="Allow direct messages from">
          <div className={s.rowBlock}>
            <Segmented
              label="Allow direct messages from"
              value={p.dms}
              onChange={(v) => sp({ dms: v })}
              options={[
                { id: 'members', label: 'Members of my clubs' },
                { id: 'nobody', label: 'Nobody' },
              ]}
            />
          </div>
        </Group>
        <Group label="Your data">
          <Row
            icon={<Icon name="download" size={20} />}
            label="Download my data"
            onClick={() => {
              downloadText('campuslife-my-data.json', JSON.stringify({ student, profile: state.profile, registrations: state.regs, saved: state.saved, clubs: state.clubs, reviews: state.clubReviews, settings: state.settings }, null, 2), 'application/json');
              nav.toast({ text: 'Your data was downloaded' });
            }}
          />
          <Row icon={<Icon name="trash" size={20} />} label="Delete account" danger onClick={() => setDel(true)} />
        </Group>
      </div>
      <AnimatePresence>
        {del && (
          <Sheet onClose={() => setDel(false)} title="Delete account">
            <p className={s.delText}>This deletes your CampusLife profile, registrations, club memberships, chat messages and reviews. Your university record is not affected. This can't be undone.</p>
            <TextField label="Enter your password to confirm" value={pw} onChange={setPw} type="password" />
            <div className={s.delActions}>
              <Button variant="danger" full disabled={!pw} onClick={() => { setDel(false); setPw(''); nav.toast({ text: 'Account deletion is disabled in this prototype' }); }}>
                Delete my account
              </Button>
              <Button variant="secondary" full onClick={() => setDel(false)}>
                {t('Cancel')}
              </Button>
            </div>
          </Sheet>
        )}
      </AnimatePresence>
    </Page>
  );
}

/* ---------- S5 Notification preferences ---------- */
export function NotifPrefsScreen() {
  const { st, set } = useSettings();
  const n = st.notif;
  const sn = (patch: Partial<typeof n>) => set({ notif: { ...n, ...patch } });
  const R = ({ label, sub, k }: { label: string; sub: string; k: keyof typeof n }) => (
    <Row label={label} sub={sub} right={<Toggle on={!!n[k]} onChange={(v) => sn({ [k]: v } as any)} label={label} />} />
  );
  return (
    <Page title={t('Notifications')}>
      <div className={s.wrap}>
        <Group label="Events">
          <R label="Event reminders" sub="Before events you registered for" k="reminders" />
          {n.reminders && (
            <>
              <R label="1 day before" sub="The evening before" k="remindDay" />
              <R label="1 hour before" sub="So you can head over" k="remindHour" />
            </>
          )}
          <R label="Changes and cancellations" sub="Recommended: time, venue or cancellation" k="changes" />
          <R label="Waitlist spots" sub="Claim within 2 hours" k="waitlist" />
          <R label="Certificates" sub="When a certificate is ready" k="certificates" />
        </Group>
        <Group label="Suggestions">
          <div className={s.rowBlock}>
            <span>New events matching my interests</span>
            <Segmented
              small
              label="New events matching my interests"
              value={n.digest}
              onChange={(v) => sn({ digest: v })}
              options={[
                { id: 'daily', label: 'Daily digest' },
                { id: 'off', label: 'Off' },
              ]}
            />
          </div>
        </Group>
        <Group label="Clubs">
          <R label="Club news" sub="Posts from your clubs' officers" k="clubNews" />
          <div className={s.rowBlock}>
            <span>Club chat</span>
            <Segmented
              small
              label="Club chat"
              value={n.clubChat}
              onChange={(v) => sn({ clubChat: v })}
              options={[
                { id: 'mentions', label: 'Mentions only' },
                { id: 'all', label: 'All messages' },
              ]}
            />
          </div>
        </Group>
        <Group label="Quiet hours" footer="Your “Do not disturb” status also mutes notifications.">
          <R label="Quiet hours" sub="11 PM to 7 AM" k="quiet" />
        </Group>
      </div>
    </Page>
  );
}

/* ---------- S6 Log out ---------- */
export function LogoutDialog() {
  const nav = useNav();
  const { update } = useStore();
  return (
    <Dialog title="Log out of CampusLife?" text="You can sign in again any time with your university account." onClose={nav.closeSheet}>
      <Button
        variant="danger"
        full
        onClick={() => {
          update((x) => ({ ...x, signedIn: false }));
          nav.setNav({ stack: [mkRoute('A2')], sheet: null, overlay: null, detail: null, dir: 1 });
        }}
      >
        {t('Log out')}
      </Button>
      <Button variant="tinted" full onClick={nav.closeSheet}>
        {t('Cancel')}
      </Button>
    </Dialog>
  );
}
export type { ReactNode };
