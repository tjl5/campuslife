import { useEffect, useRef, useState } from 'react';
import { resolve, Target } from './targets';
import s from './Pitch.module.css';

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Nearest ancestor that actually scrolls vertically. */
function scrollerOf(el: HTMLElement): HTMLElement | null {
  let p = el.parentElement;
  while (p) {
    if (p.hasAttribute('data-scroller')) return p;
    const oy = getComputedStyle(p).overflowY;
    if ((oy === 'auto' || oy === 'scroll') && p.scrollHeight > p.clientHeight + 2) return p;
    p = p.parentElement;
  }
  return null;
}

/** Nearest ancestor that scrolls horizontally (chip rows, carousels). */
function hScrollerOf(el: HTMLElement): HTMLElement | null {
  let p = el.parentElement;
  while (p) {
    const ox = getComputedStyle(p).overflowX;
    if ((ox === 'auto' || ox === 'scroll') && p.scrollWidth > p.clientWidth + 2) return p;
    p = p.parentElement;
  }
  return null;
}

/**
 * The pitch version of the T1 spotlight: same measuring approach (the box follows the real
 * element every frame, in the phone's unscaled coordinates). On each new target it dims the
 * rest of the screen for ~0.8 s and pulses the ring twice, then only a thin glow stays.
 */
export function Spotlight({ root, targets, cue, scrollTarget }: { root: HTMLElement | null; targets: Target[] | null; cue: string; scrollTarget?: Target | null }) {
  const [box, setBox] = useState<Box | null>(null);
  const [intro, setIntro] = useState(true);
  const scrolled = useRef<string>('');

  useEffect(() => {
    setIntro(true);
    setBox(null);
    const id = window.setTimeout(() => setIntro(false), 900);
    return () => window.clearTimeout(id);
  }, [cue]);

  useEffect(() => {
    if (!root || !targets || !targets.length) {
      setBox(null);
      return;
    }
    let raf = 0;
    const started = performance.now();
    const measure = () => {
      const rr = root.getBoundingClientRect();
      const scale = rr.width / root.offsetWidth || 1;
      const W = root.offsetWidth;
      const H = root.offsetHeight;
      const els = targets.map((t) => resolve(root, t)).filter(Boolean) as HTMLElement[];
      if (els.length) {
        // Bring the first target into view once per cue.
        const st = scrollTarget ? resolve(root, scrollTarget) : els[0];
        if (scrolled.current !== cue && st) {
          const el = st;
          const sc = scrollerOf(el);
          if (sc) {
            const er = el.getBoundingClientRect();
            const sr = sc.getBoundingClientRect();
            const top = (er.top - sr.top) / scale;
            const bottom = (er.bottom - sr.top) / scale;
            const vh = sr.height / scale;
            if (top < 90 || bottom > vh - 130) {
              sc.scrollTo({ top: Math.max(0, sc.scrollTop + top - vh * 0.3), behavior: 'smooth' });
            }
          }
          const hs = hScrollerOf(el);
          if (hs) {
            const er = el.getBoundingClientRect();
            const hr = hs.getBoundingClientRect();
            if (er.left < hr.left + 8 || er.right > hr.right - 8) hs.scrollTo({ left: Math.max(0, hs.scrollLeft + (er.left - hr.left) / scale - 40), behavior: 'smooth' });
          }
          scrolled.current = cue;
        }
        const rects = els.map((e) => e.getBoundingClientRect());
        const pad = 6;
        let x1 = (Math.min(...rects.map((r) => r.left)) - rr.left) / scale - pad;
        let y1 = (Math.min(...rects.map((r) => r.top)) - rr.top) / scale - pad;
        let x2 = (Math.max(...rects.map((r) => r.right)) - rr.left) / scale + pad;
        let y2 = (Math.max(...rects.map((r) => r.bottom)) - rr.top) / scale + pad;
        x1 = Math.max(4, x1);
        y1 = Math.max(6, y1);
        x2 = Math.min(W - 4, x2);
        y2 = Math.min(H - 6, y2);
        const b = { x: x1, y: y1, w: Math.max(30, x2 - x1), h: Math.max(30, y2 - y1) };
        setBox((o) => (o && Math.abs(o.x - b.x) < 0.5 && Math.abs(o.y - b.y) < 0.5 && Math.abs(o.w - b.w) < 0.5 && Math.abs(o.h - b.h) < 0.5 ? o : b));
      } else if (performance.now() - started > 150) setBox(null);
      raf = requestAnimationFrame(measure);
    };
    raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [root, targets, cue, scrollTarget]);

  if (!box) return null;
  const st = { left: box.x, top: box.y, width: box.w, height: box.h };
  return (
    <div className={s.spotLayer} aria-hidden>
      <div className={`${s.spotDim} ${intro ? s.spotDimOn : ''}`} style={st} />
      <div className={s.spotGlow} style={st}>
        {intro && <span key={cue} className={s.spotRing} />}
      </div>
    </div>
  );
}
