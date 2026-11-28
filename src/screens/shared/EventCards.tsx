import { motion } from 'motion/react';
import { ReactNode } from 'react';
import { CLEvent, shortVenue } from '../../data';
import { useNav } from '../../app/nav';
import { cardTag, startOf, whenText } from '../../lib/events';
import { countdown, relDay, time12 } from '../../lib/format';
import { todayKey } from '../../lib/clock';
import { t } from '../../lib/i18n';
import { toggleSaved } from '../../store/actions';
import { useStore } from '../../store/store';
import { Icon } from '../../ui/Icon';
import { EventCover, EventThumb, Tag } from '../../ui/kit';
import s from './EventCards.module.css';

export function useEventTitle() {
  const { state } = useStore();
  return (e: CLEvent) => (state.settings.language === 'ar' ? e.titleAr : e.title);
}

/** Short "when": "Today · 6:00 PM", "Wed 9 Dec · 8:30 AM", "Thu 10 – Sat 12 Dec". */
export function when(e: CLEvent) {
  return `${t(relDay(e.date))} · ${time12(e.start)}`;
}

export function SaveButton({ e, size = 26 }: { e: CLEvent; size?: number }) {
  const { state, update } = useStore();
  const nav = useNav();
  const on = state.saved.includes(e.id);
  return (
    <motion.button
      whileTap={{ scale: 0.8 }}
      className={s.save}
      aria-label={on ? `Remove ${e.title} from saved` : `Save ${e.title}`}
      aria-pressed={on}
      onClick={(ev) => {
        ev.stopPropagation();
        toggleSaved(update, e.id);
        nav.toast({ text: on ? 'Removed from saved' : 'Saved to My Events' });
      }}
    >
      <Icon name="bookmark" size={size} stroke={1.8} fill={on ? 'currentColor' : 'none'} />
    </motion.button>
  );
}

/** Full-width slim card (≈96 px) used on Home, Explore, club pages and suggestions. */
export function EventSlimCard({ e, onOpen, tagOverride, tour }: { e: CLEvent; onOpen?: () => void; tagOverride?: ReactNode; tour?: string }) {
  const { state } = useStore();
  const nav = useNav();
  const title = useEventTitle();
  const tag = cardTag(state, e);
  return (
    <div className={s.slimWrap} data-tour={tour}>
      <button className={s.slim} onClick={onOpen ?? (() => nav.openEvent(e.id))} aria-label={`${e.title}, ${when(e)}, ${shortVenue(e.venue)}, ${tag.text}`}>
        <EventThumb e={e} size={72} />
        <span className={s.slimText}>
          <span className={s.slimTitle}>{title(e)}</span>
          <span className={s.slimMeta}>{when(e)}</span>
          <span className={s.slimMeta}>{shortVenue(e.venue)}</span>
        </span>
      </button>
      <div className={s.slimSave}>
        <SaveButton e={e} />
      </div>
      <div className={s.slimTag}>{tagOverride ?? <Tag tag={tag} />}</div>
    </div>
  );
}

/** My events carousel card (85% width, cover on top). */
export function MyEventCard({ e, onOpen }: { e: CLEvent; onOpen: () => void }) {
  const { state } = useStore();
  const title = useEventTitle();
  const cd = countdown(startOf(e));
  const r = state.regs[e.id];
  const status = r?.status === 'waitlist' ? `Waitlist #${r.position ?? 3}` : e.change ? 'Changed' : 'Registered';
  const chip = cd.urgent ? cd.text : e.date === todayKey() ? 'Today' : cd.text;
  return (
    <button className={s.carCard} onClick={onOpen} aria-label={`${e.title}, ${chip}, ${status}`}>
      <span className={s.carCover}>
        <EventCover e={e} />
        <span className={`${s.carChip} ${cd.urgent ? s.urgent : ''}`}>{t(chip)}</span>
      </span>
      <span className={s.carBody}>
        <span className={s.carTitle}>{title(e)}</span>
        <span className={s.carMeta}>
          {time12(e.start)} · {shortVenue(e.venue)} · <span className={status === 'Changed' ? s.changed : r?.status === 'waitlist' ? s.wait : undefined}>{t(status)}</span>
        </span>
      </span>
    </button>
  );
}

/** Square-ish tile for "You might also like" rows. */
export function EventMiniCard({ e }: { e: CLEvent }) {
  const nav = useNav();
  const title = useEventTitle();
  return (
    <button className={s.mini} onClick={() => nav.push('E1', { event: e.id })}>
      <EventCover e={e} radius={18} />
      <span className={s.miniTitle}>{title(e)}</span>
      <span className={s.miniMeta}>{when(e)}</span>
    </button>
  );
}
