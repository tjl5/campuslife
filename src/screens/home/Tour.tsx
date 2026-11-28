import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { mkRoute, Route, useNav, useRoute, useViewport } from '../../app/nav';
import { useStore } from '../../store/store';
import { LogoSymbol } from '../../ui/Icon';
import { Button } from '../../ui/kit';
import { Confetti } from '../../ui/Confetti';
import s from './Tour.module.css';

export const TOUR_EVENT = 'board-games-karak-night';

interface Step {
  targets: string[];
  text: string | string[];
  screen: 'H1' | 'X1' | 'E1';
  tap?: boolean;
  auto?: boolean;
}
const STEPS: Step[] = [
  { targets: ['greeting', 'my-events'], text: 'Your upcoming events live here. Swipe to see them all.', screen: 'H1' },
  { targets: ['tabbar'], text: 'Home, Explore, My Events, Clubs and Settings. Long-press any tab to see its name.', screen: 'H1' },
  { targets: ['bell', 'profile'], text: 'Notifications and certificates here, your profile next to it.', screen: 'H1' },
  { targets: ['feed'], text: 'Picked for you from your interests. Keep scrolling for more.', screen: 'H1' },
  { targets: ['tab-X1'], text: "Let's find something. Tap Explore.", screen: 'H1', tap: true },
  { targets: ['filter'], text: 'Filter by type, place, time and more.', screen: 'X1' },
  { targets: ['quick'], text: 'One-tap filters: date, open seats, and events that fit your schedule.', screen: 'X1' },
  { targets: ['tour-pick'], text: 'This one looks good for you. Tap it.', screen: 'X1', tap: true },
  {
    targets: ['when-where', 'seats', 'about', 'organizer'],
    text: ['When and where', 'How many spots are left', 'What happens there', 'Who runs it; tap for their club page'],
    screen: 'E1',
    auto: true,
  },
  { targets: ['register'], text: "When you're ready, register here. It's always at the bottom.", screen: 'E1' },
];

interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

function stackFor(screen: Step['screen']): Route[] {
  if (screen === 'H1') return [mkRoute('H1')];
  if (screen === 'X1') return [mkRoute('X1')];
  return [mkRoute('X1'), mkRoute('E1', { event: TOUR_EVENT })];
}

/* ---------- T1 Guided tour ---------- */
export function TourOverlay() {
  const route = useRoute();
  const nav = useNav();
  const vp = useViewport();
  const { update } = useStore();
  const [step, setStep] = useState<number>(Math.min(10, Math.max(1, Number(route.params.step) || 1)));
  const [sub, setSub] = useState(0);
  const [box, setBox] = useState<Box | null>(null);
  const [appSize, setAppSize] = useState({ w: vp.width, h: vp.height });
  const ref = useRef<HTMLDivElement>(null);
  const cfg = STEPS[step - 1];
  const navRef = useRef(nav);
  navRef.current = nav;

  // Make sure the right screen is underneath the current step.
  useEffect(() => {
    const top = navRef.current.state.stack[navRef.current.state.stack.length - 1];
    if (top.id !== cfg.screen || (cfg.screen === 'H1' && navRef.current.state.stack.length > 1)) {
      if (!(cfg.tap && step === 8 && top.id === 'E1')) navRef.current.reset(stackFor(cfg.screen));
    }
    setSub(0);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  // Measure the highlighted element(s) every frame so the box follows scrolling.
  useEffect(() => {
    let raf = 0;
    const root = ref.current?.closest('[data-device]') as HTMLElement | null;
    const measure = () => {
      if (!root) return;
      const rr = root.getBoundingClientRect();
      const scale = rr.width / root.offsetWidth || 1;
      setAppSize((a) => (a.w !== root.offsetWidth || a.h !== root.offsetHeight ? { w: root.offsetWidth, h: root.offsetHeight } : a));
      const names = cfg.auto ? [cfg.targets[sub]] : cfg.targets;
      const rects: DOMRect[] = [];
      for (const n of names) {
        const els = Array.from(root.querySelectorAll<HTMLElement>(`[data-tour="${n}"]`)).filter((el) => !el.closest('[aria-hidden="true"]') && el.getClientRects().length);
        if (els[0]) rects.push(els[0].getBoundingClientRect());
      }
      if (rects.length) {
        const x1 = Math.min(...rects.map((r) => r.left));
        const y1 = Math.min(...rects.map((r) => r.top));
        const x2 = Math.max(...rects.map((r) => r.right));
        const y2 = Math.max(...rects.map((r) => r.bottom));
        const pad = 6;
        const H = root.offsetHeight;
        const W = root.offsetWidth;
        let bx = (x1 - rr.left) / scale - pad;
        let by = (y1 - rr.top) / scale - pad;
        let bw = (x2 - x1) / scale + pad * 2;
        let bh = (y2 - y1) / scale + pad * 2;
        // clip to the screen
        const top = Math.max(by, 8);
        const bottom = Math.min(by + bh, H - 8);
        by = top;
        bh = Math.max(40, bottom - top);
        bx = Math.max(4, bx);
        bw = Math.min(W - 4 - bx, bw);
        setBox((b) => (b && Math.abs(b.x - bx) < 0.5 && Math.abs(b.y - by) < 0.5 && Math.abs(b.w - bw) < 0.5 && Math.abs(b.h - bh) < 0.5 ? b : { x: bx, y: by, w: bw, h: bh }));
      }
      raf = requestAnimationFrame(measure);
    };
    raf = requestAnimationFrame(measure);
    return () => cancelAnimationFrame(raf);
  }, [cfg, sub]);

  // Step 9: auto-scroll the event page while the box follows the info sections.
  useEffect(() => {
    if (!cfg.auto) return;
    const root = ref.current?.closest('[data-device]') as HTMLElement | null;
    const scrollTo = (n: string) => {
      const el = Array.from(root?.querySelectorAll<HTMLElement>(`[data-tour="${n}"]`) ?? []).find((x) => !x.closest('[aria-hidden="true"]'));
      const sc = el?.closest('[data-scroller]') as HTMLElement | null;
      if (!el || !sc) return;
      const scale = (root!.getBoundingClientRect().width / root!.offsetWidth) || 1;
      const delta = (el.getBoundingClientRect().top - sc.getBoundingClientRect().top) / scale;
      sc.scrollTo({ top: sc.scrollTop + delta - 150, behavior: 'smooth' });
    };
    scrollTo(cfg.targets[sub]);
    if (sub >= cfg.targets.length - 1) return;
    const id = window.setTimeout(() => setSub((x) => x + 1), 2400);
    return () => window.clearTimeout(id);
  }, [cfg, sub]);

  // Tap steps wait for the real tap on the highlighted element.
  useEffect(() => {
    if (!cfg.tap) return;
    const root = ref.current?.closest('[data-device]') as HTMLElement | null;
    if (!root) return;
    const on = (e: Event) => {
      const tgt = e.target as HTMLElement;
      if (tgt.closest(`[data-tour="${cfg.targets[0]}"]`)) window.setTimeout(() => setStep((x) => x + 1), 380);
    };
    root.addEventListener('click', on, true);
    return () => root.removeEventListener('click', on, true);
  }, [cfg]);

  const finish = () => {
    update((x) => ({ ...x, tourDone: true }));
    nav.closeOverlay();
  };
  const next = () => {
    if (cfg.auto && sub < cfg.targets.length - 1) return setSub((x) => x + 1);
    if (step >= 10) {
      update((x) => ({ ...x, tourDone: true }));
      nav.openOverlay('T2');
    } else setStep((x) => x + 1);
  };
  const text = Array.isArray(cfg.text) ? cfg.text[sub] : cfg.text;

  // Tooltip placement
  const W = appSize.w;
  const H = appSize.h;
  const tipW = Math.min(W - 32, 380);
  const below = box ? box.y + box.h / 2 < H / 2 : true;
  const tipX = box ? Math.min(Math.max(16, box.x + box.w / 2 - tipW / 2), W - tipW - 16) : 16;
  const arrowX = box ? Math.min(Math.max(28, box.x + box.w / 2 - tipX), tipW - 28) : tipW / 2;

  const blockers = useMemo(() => {
    if (!box) return [{ left: 0, top: 0, width: '100%', height: '100%' }];
    return [
      { left: 0, top: 0, width: '100%', height: box.y },
      { left: 0, top: box.y + box.h, width: '100%', height: Math.max(0, H - box.y - box.h) },
      { left: 0, top: box.y, width: box.x, height: box.h },
      { left: box.x + box.w, top: box.y, width: Math.max(0, W - box.x - box.w), height: box.h },
    ];
  }, [box, W, H]);

  return (
    <div ref={ref} className={s.root} role="dialog" aria-label={`Guided tour, step ${step} of 10`} data-tour-overlay>
      {blockers.map((b, i) => (
        <div key={i} className={s.blocker} style={b as React.CSSProperties} onClick={(e) => e.stopPropagation()} />
      ))}
      {box && (
        <motion.div
          className={`${s.spot} ${cfg.tap ? s.pulse : ''}`}
          initial={false}
          animate={{ left: box.x, top: box.y, width: box.w, height: box.h }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        />
      )}
      {box && (
        <motion.div
          className={s.tip}
          style={{ width: tipW }}
          initial={false}
          animate={below ? { left: tipX, top: box.y + box.h + 16, bottom: 'auto' } : { left: tipX, top: box.y - 16, y: '-100%' }}
          transition={{ duration: 0.3, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className={`${s.arrow} ${below ? s.arrowUp : s.arrowDown}`} style={{ left: arrowX - 9 }} />
          <div className={s.count}>
            {step} of 10
          </div>
          <AnimatePresence mode="wait">
            <motion.p key={step + '-' + sub} className={s.text} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.15 }}>
              {text}
            </motion.p>
          </AnimatePresence>
          <div className={s.actions}>
            <button className={s.skip} onClick={finish}>
              Skip tour
            </button>
            {cfg.tap ? (
              <span className={s.tapHint}>Tap the highlighted spot</span>
            ) : (
              <Button size="sm" variant="primary" onClick={next} className={s.next}>
                {step === 10 ? 'Finish' : 'Next'}
              </Button>
            )}
          </div>
        </motion.div>
      )}
    </div>
  );
}

/* ---------- T2 Tour complete ---------- */
const PUNS = [
  "You're officially event-ually awesome.",
  'Achievement unlocked: Professional Event-goer.',
  "You've got the RSVP-ower.",
  'Club-tastic! Go find your people.',
  'Volunteering to be amazed was the right call.',
  "Seats are limited. Your potential isn't.",
];
export function TourComplete() {
  const nav = useNav();
  const [pun] = useState(() => PUNS[Math.floor(Math.random() * PUNS.length)]);
  return (
    <motion.div className={s.done} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} role="dialog" aria-label="Tutorial complete">
      <Confetti count={180} duration={3600} origin={0.35} />
      <motion.div initial={{ y: -260, scale: 0.6 }} animate={{ y: 0, scale: 1 }} transition={{ type: 'spring', stiffness: 260, damping: 11, delay: 0.1 }}>
        <LogoSymbol size={150} />
      </motion.div>
      <motion.h1 initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.45 }}>
        Tutorial complete!
      </motion.h1>
      <motion.p initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.6 }}>
        {pun}
      </motion.p>
      <motion.div className={s.doneBtn} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.75 }}>
        <Button full size="lg" onClick={() => {
          const top = nav.state.stack[nav.state.stack.length - 1];
          if (top.id !== 'E1') nav.reset(stackFor('E1'));
          nav.closeOverlay();
        }}>
          Start exploring
        </Button>
      </motion.div>
    </motion.div>
  );
}
