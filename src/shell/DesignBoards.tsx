import { motion } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { SCREEN_IDS, ScreenId } from '../app/nav';
import { Icon } from '../ui/Icon';
import s from './DesignBoards.module.css';

const W = 23760;
const H = 10140;
const BOARDS = [
  { id: 'board-lo', label: 'Low fi', x: 0 },
  { id: 'board-mid', label: 'Mid fi', x: 6090 },
  { id: 'board-hil', label: 'Hi-fi Light', x: 12180 },
  { id: 'board-hid', label: 'Hi-fi Dark', x: 18270 },
];
const BOARD_Y = 900;
const BOARD_W = 5490;
const BOARD_H = 9240;

interface View {
  x: number;
  y: number;
  k: number;
}

/** Full-window pan/zoom viewer for CampusLife_Design_Boards.svg. Clicking a screen ID opens it live. */
export function DesignBoards({ onClose, onOpenScreen }: { onClose: () => void; onOpenScreen: (id: ScreenId) => void }) {
  const wrap = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState<View>({ x: 0, y: 0, k: 0.05 });
  const [loaded, setLoaded] = useState<'loading' | 'ok' | 'error'>('loading');
  const pointers = useRef(new Map<number, { x: number; y: number }>());
  const drag = useRef<{ x: number; y: number; vx: number; vy: number; moved: boolean; dist?: number; k?: number } | null>(null);

  const fitRect = useCallback((rx: number, ry: number, rw: number, rh: number) => {
    const el = wrap.current;
    if (!el) return;
    const vw = el.clientWidth;
    const vh = el.clientHeight - 70;
    const k = Math.min(vw / rw, vh / rh) * 0.94;
    setView({ k, x: (vw - rw * k) / 2 - rx * k, y: 70 + (vh - rh * k) / 2 - ry * k });
  }, []);
  const fitAll = useCallback(() => fitRect(0, 0, W, H), [fitRect]);

  useEffect(() => {
    let alive = true;
    fetch('./design/CampusLife_Design_Boards.svg')
      .then((r) => {
        if (!r.ok) throw new Error(String(r.status));
        return r.text();
      })
      .then((txt) => {
        if (!alive || !host.current) return;
        host.current.innerHTML = txt;
        const svg = host.current.querySelector('svg');
        if (svg) {
          svg.setAttribute('width', String(W));
          svg.setAttribute('height', String(H));
          // Make every screen-ID label clickable.
          svg.querySelectorAll('text').forEach((t) => {
            const v = (t.textContent ?? '').trim();
            if ((SCREEN_IDS as readonly string[]).includes(v) && Number(t.getAttribute('font-size') ?? 0) >= 20) {
              t.classList.add(s.idLabel);
              t.setAttribute('data-screen', v);
              t.setAttribute('role', 'button');
              t.setAttribute('tabindex', '0');
              t.setAttribute('aria-label', `Open ${v} live`);
            }
          });
        }
        setLoaded('ok');
        fitAll();
      })
      .catch(() => alive && setLoaded('error'));
    return () => {
      alive = false;
    };
  }, [fitAll]);

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
      if (e.key === '+' || e.key === '=') zoomBy(1.25);
      if (e.key === '-') zoomBy(0.8);
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  const zoomAt = (cx: number, cy: number, f: number) =>
    setView((v) => {
      const k = Math.min(1.5, Math.max(0.015, v.k * f));
      const r = k / v.k;
      return { k, x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r };
    });
  const zoomBy = (f: number) => {
    const el = wrap.current!;
    zoomAt(el.clientWidth / 2, el.clientHeight / 2, f);
  };

  useEffect(() => {
    const el = wrap.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const rect = el.getBoundingClientRect();
      const f = Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0022));
      zoomAt(e.clientX - rect.left, e.clientY - rect.top, f);
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);

  const onDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('button')) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 1) drag.current = { x: e.clientX, y: e.clientY, vx: view.x, vy: view.y, moved: false };
    else if (pointers.current.size === 2) {
      const [a, b] = [...pointers.current.values()];
      drag.current = { ...(drag.current ?? { x: 0, y: 0, vx: view.x, vy: view.y, moved: true }), moved: true, dist: Math.hypot(a.x - b.x, a.y - b.y), k: view.k };
    }
  };
  const onMove = (e: React.PointerEvent) => {
    if (!pointers.current.has(e.pointerId) || !drag.current) return;
    pointers.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.current.size === 2 && drag.current.dist) {
      const [a, b] = [...pointers.current.values()];
      const d = Math.hypot(a.x - b.x, a.y - b.y);
      const rect = wrap.current!.getBoundingClientRect();
      const target = (drag.current.k ?? view.k) * (d / drag.current.dist);
      zoomAt((a.x + b.x) / 2 - rect.left, (a.y + b.y) / 2 - rect.top, target / view.k);
      return;
    }
    const dx = e.clientX - drag.current.x;
    const dy = e.clientY - drag.current.y;
    if (Math.abs(dx) + Math.abs(dy) > 4) drag.current.moved = true;
    setView((v) => ({ ...v, x: drag.current!.vx + dx, y: drag.current!.vy + dy }));
  };
  const onUp = (e: React.PointerEvent) => {
    pointers.current.delete(e.pointerId);
    const d = drag.current;
    if (pointers.current.size === 0) {
      drag.current = null;
      if (d && !d.moved) {
        const el = document.elementFromPoint(e.clientX, e.clientY) as Element | null;
        const id = el?.closest('[data-screen]')?.getAttribute('data-screen');
        if (id) onOpenScreen(id as ScreenId);
      }
    }
  };

  return (
    <motion.div className={s.root} role="dialog" aria-modal="true" aria-label="Design boards" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
      <div className={s.bar}>
        <strong className={s.title}>Design boards</strong>
        <div className={s.boards}>
          {BOARDS.map((b) => (
            <button key={b.id} onClick={() => fitRect(b.x, BOARD_Y, BOARD_W, BOARD_H)}>
              {b.label}
            </button>
          ))}
        </div>
        <div className={s.zoom}>
          <button onClick={() => zoomBy(0.8)} aria-label="Zoom out">
            <Icon name="minus" size={16} />
          </button>
          <span>{Math.round(view.k * 100)}%</span>
          <button onClick={() => zoomBy(1.25)} aria-label="Zoom in">
            <Icon name="plus" size={16} />
          </button>
          <button onClick={fitAll}>Fit</button>
        </div>
        <span className={s.hint}>Click a screen ID to open it live</span>
        <button className={s.close} onClick={onClose} aria-label="Close design boards (Esc)">
          <Icon name="close" size={18} />
        </button>
      </div>
      <div ref={wrap} className={s.canvas} onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}>
        <div className={s.world} style={{ transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          <div ref={host} className={s.svgHost} />
        </div>
        {loaded === 'loading' && <div className={s.loading}>Loading boards…</div>}
        {loaded === 'error' && <div className={s.loading}>Couldn't load the design boards.</div>}
      </div>
    </motion.div>
  );
}
