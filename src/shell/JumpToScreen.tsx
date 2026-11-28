import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ScreenId } from '../app/nav';
import { JumpOpts, SCREENS } from '../app/screens';
import { Icon } from '../ui/Icon';
import s from './JumpToScreen.module.css';

interface Item {
  id: ScreenId;
  name: string;
  area: string;
  opts?: JumpOpts;
  extra?: string;
}

/** Extra demo variants listed after the 49 screens. */
const VARIANTS: Item[] = [
  { id: 'E1', name: 'Event details: Beach Clean-up (changed time)', area: 'Variants', opts: { event: 'beach-clean-up' } },
  { id: 'E1', name: 'Event details: Blood Donation Drive (full)', area: 'Variants', opts: { event: 'blood-donation-drive' } },
  { id: 'E1', name: 'Event details: ICSIBF 2026 (registration closed)', area: 'Variants', opts: { event: 'icsibf-2026' } },
  { id: 'E1', name: 'Event details: China in the Eyes of Youth (rate)', area: 'Variants', opts: { event: 'china-youth-forum' } },
  { id: 'M2', name: 'My Events: Cards view', area: 'Variants', opts: { view: 'cards' } },
  { id: 'M2', name: 'My Events: Gallery view', area: 'Variants', opts: { view: 'gallery' } },
  { id: 'M2', name: 'My Events: Compact view', area: 'Variants', opts: { view: 'compact' } },
  { id: 'C8', name: 'Leave club: as President (handover guard)', area: 'Variants', opts: { asPresident: true } },
  { id: 'C7', name: 'Application status: Under review', area: 'Variants', opts: { advanceApp: 'review' } },
  { id: 'C7', name: 'Application status: Coordinator assigned', area: 'Variants', opts: { advanceApp: 'coordinator' } },
  { id: 'C7', name: 'Application status: Approved', area: 'Variants', opts: { advanceApp: 'approved' } },
  { id: 'C7', name: 'Application status: Changes requested', area: 'Variants', opts: { advanceApp: 'changes' } },
  ...[2, 3, 4, 5, 6, 7, 8, 9, 10].map((n) => ({ id: 'T1' as ScreenId, name: `Guided tour: step ${n} of 10`, area: 'Variants', opts: { tour: n } })),
];

export function JumpToScreen({ onClose, onPick }: { onClose: () => void; onPick: (id: ScreenId, opts?: JumpOpts) => void }) {
  const [q, setQ] = useState('');
  const [sel, setSel] = useState(0);
  const listRef = useRef<HTMLDivElement>(null);
  const items: Item[] = useMemo(() => {
    const all: Item[] = [...SCREENS.map((x) => ({ ...x })), ...VARIANTS];
    const n = q.trim().toLowerCase();
    if (!n) return all;
    return all.filter((x) => `${x.id} ${x.name} ${x.area}`.toLowerCase().includes(n));
  }, [q]);
  useEffect(() => {
    setSel(0);
  }, [q]);
  useEffect(() => {
    const el = listRef.current?.querySelector(`[data-i="${sel}"]`) as HTMLElement | null;
    const box = listRef.current;
    if (el && box) {
      if (el.offsetTop < box.scrollTop) box.scrollTop = el.offsetTop - 30;
      else if (el.offsetTop + el.offsetHeight > box.scrollTop + box.clientHeight) box.scrollTop = el.offsetTop + el.offsetHeight - box.clientHeight + 6;
    }
  }, [sel]);

  let lastArea = '';
  return (
    <div className={s.root} role="dialog" aria-modal="true" aria-label="Jump to screen">
      <motion.div className={s.scrim} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div className={s.box} initial={{ opacity: 0, y: -12, scale: 0.98 }} animate={{ opacity: 1, y: 0, scale: 1 }} exit={{ opacity: 0, y: -8 }} transition={{ duration: 0.18 }}>
        <div className={s.search}>
          <Icon name="search" size={18} />
          <input
            autoFocus
            value={q}
            onChange={(e) => setQ(e.target.value)}
            placeholder="Jump to screen: type an ID or a name (E1, ticket, filters…)"
            onKeyDown={(e) => {
              if (e.key === 'ArrowDown') {
                e.preventDefault();
                setSel((x) => Math.min(items.length - 1, x + 1));
              } else if (e.key === 'ArrowUp') {
                e.preventDefault();
                setSel((x) => Math.max(0, x - 1));
              } else if (e.key === 'Enter' && items[sel]) onPick(items[sel].id, items[sel].opts);
              else if (e.key === 'Escape') onClose();
            }}
            aria-label="Search screens"
          />
          <kbd>esc</kbd>
        </div>
        <div className={s.list} ref={listRef} role="listbox">
          {items.length === 0 && <div className={s.none}>No screens match “{q}”.</div>}
          {items.map((it, i) => {
            const head = it.area !== lastArea;
            lastArea = it.area;
            return (
              <div key={it.id + it.name}>
                {head && <div className={s.area}>{it.area}</div>}
                <button
                  data-i={i}
                  role="option"
                  aria-selected={i === sel}
                  className={`${s.item} ${i === sel ? s.sel : ''}`}
                  onMouseMove={() => setSel(i)}
                  onClick={() => onPick(it.id, it.opts)}
                >
                  <span className={s.id}>{it.id}</span>
                  <span className={s.name}>{it.name}</span>
                  <Icon name="forward" size={16} />
                </button>
              </div>
            );
          })}
        </div>
      </motion.div>
    </div>
  );
}
