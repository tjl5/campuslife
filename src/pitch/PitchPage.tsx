import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppInstance, Controller } from '../app/AppInstance';
import { NavState, Params, ScreenId } from '../app/nav';
import { jumpState } from '../app/screens';
import { usePrefersReducedMotion, useResolvedTheme } from '../lib/theme';
import { State } from '../store/state';
import { StoreProvider, useStore } from '../store/store';
import { PhoneFrame } from '../shell/DeviceFrame';
import { CtaScene, Chapter0Scene, ValueScene } from './scenes';
import { Spotlight } from './Spotlight';
import { CHAPTERS, Ctx, Gate, pitchSeed, Step, STEPS } from './steps';
import { resolve } from './targets';
import leadersLogo from '../../assets/brand/leaders-logo.svg';
import logoDark from '../../assets/logo/logo-full-dark.svg';
import logoLight from '../../assets/logo/logo-full-light.svg';
import s from './Pitch.module.css';

export function PitchApp() {
  return (
    <StoreProvider persist={false} seed={pitchSeed}>
      <PitchPage />
    </StoreProvider>
  );
}

interface Snap {
  state: State;
  nav: NavState | null;
}

const bgImage = (t: 'light' | 'dark') => `image-set(url("./backgrounds/background-${t}.webp") type("image/webp"), url("./backgrounds/background-${t}.jpg") type("image/jpeg"))`;

/** "Tap **Register**" → Tap <b>Register</b> */
export function rich(text: string): ReactNode {
  return text.split(/\*\*(.+?)\*\*/g).map((part, i) => (i % 2 ? <b key={i}>{part}</b> : part));
}

function startIndex(): number {
  const m = window.location.hash.match(/step=([\w-]+)/);
  if (!m) return 0;
  const i = STEPS.findIndex((x) => x.id === m[1]);
  return i < 0 ? 0 : i;
}

function PitchPage() {
  const { state, update, replace } = useStore();
  const stateRef = useRef(state);
  stateRef.current = state;
  const theme = useResolvedTheme(state.settings.theme);
  const reduce = usePrefersReducedMotion();

  const [idx, setIdx] = useState(startIndex);
  const [gi, setGi] = useState(0);
  const [done, setDone] = useState(() => !STEPS[startIndex()].gates?.length);
  const [flags, setFlags] = useState<Record<string, boolean>>({});
  const [bounce, setBounce] = useState(0);
  const [phoneKey, setPhoneKey] = useState(0);
  const [phoneInit, setPhoneInit] = useState<NavState>(() => jumpState('A2'));
  const [screen, setScreen] = useState<ScreenId | null>(null);
  const [timerOn, setTimerOn] = useState(false);
  const [now, setNow] = useState(Date.now());
  const [phoneRoot, setPhoneRoot] = useState<HTMLElement | null>(null);
  const [vp, setVp] = useState({ w: window.innerWidth, h: window.innerHeight });

  const step = STEPS[idx];
  const gates = step.gates ?? [];
  const gate: Gate | undefined = done ? undefined : gates[gi];

  const ctrl = useRef<Controller | null>(null);
  const snaps = useRef<Record<number, Snap>>({});
  const timers = useRef<number[]>([]);
  /** a finished gate is about to move on by itself: ignore manual forward input */
  const advancing = useRef(false);
  const pendingEnter = useRef<{ i: number; forced: boolean } | null>(startIndex() ? { i: startIndex(), forced: true } : null);
  const screenRef = useRef<ScreenId | null>(null);
  const t0 = useRef<number | null>(null);
  const chStart = useRef<Record<number, number>>({});
  const live = useRef({ idx, gi, done, gate, step, flags });
  live.current = { idx, gi, done, gate, step, flags };

  /* ---------- timers scoped to the current step ---------- */
  const clearTimers = () => {
    timers.current.forEach((t) => window.clearTimeout(t));
    timers.current = [];
  };
  const later = useCallback((fn: () => void, ms: number) => {
    timers.current.push(window.setTimeout(fn, ms));
  }, []);

  /* ---------- navigation between steps ---------- */
  const visibleNext = (from: number, fl: Record<string, boolean>) => {
    for (let i = from + 1; i < STEPS.length; i++) if (!STEPS[i].optional || fl[STEPS[i].optional!]) return i;
    return null;
  };
  const visiblePrev = (from: number, fl: Record<string, boolean>) => {
    for (let i = from - 1; i >= 0; i--) if (!STEPS[i].optional || fl[STEPS[i].optional!]) return i;
    return null;
  };

  const markChapter = (i: number) => {
    const ch = STEPS[i].ch;
    if (chStart.current[ch] == null) chStart.current[ch] = Date.now();
    if (t0.current == null && i > 0) t0.current = Date.now();
  };

  const goTo = (i: number, forced: boolean, fl = live.current.flags) => {
    clearTimers();
    advancing.current = false;
    const st = STEPS[i];
    let nf = fl;
    if (st.option && fl[st.option.flag]) {
      nf = { ...fl, [st.option.flag]: false };
      setFlags(nf);
    }
    pendingEnter.current = { i, forced };
    markChapter(i);
    setIdx(i);
    setGi(0);
    setDone(!st.gates?.length);
  };

  const next = useCallback((force = false, fl?: Record<string, boolean>) => {
    const { idx: i, done: d, step: st, flags: f } = live.current;
    const flg = fl ?? f;
    if (!force && advancing.current) return;
    if (!force && st.gates?.length && !d) {
      setBounce((b) => b + 1);
      return;
    }
    const n = visibleNext(i, flg);
    if (n == null) return;
    goTo(n, force && !d, flg);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const prev = useCallback(() => {
    const { idx: i, flags: f } = live.current;
    const p = visiblePrev(i, f);
    if (p == null) return;
    clearTimers();
    advancing.current = false;
    pendingEnter.current = null;
    const snap = snaps.current[p];
    const st = STEPS[p];
    let nf = f;
    if (st.option && f[st.option.flag]) {
      nf = { ...f, [st.option.flag]: false };
      setFlags(nf);
    }
    if (snap) {
      replace(snap.state);
      if (st.phone && snap.nav) {
        setPhoneInit(snap.nav);
        setPhoneKey((k) => k + 1);
      }
    }
    setIdx(p);
    setGi(0);
    setDone(!st.gates?.length);
    // live hooks run again after a restore
    window.setTimeout(() => {
      if (live.current.idx === p) STEPS[p].live?.(ctx);
    }, 60);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replace]);

  const restart = () => {
    clearTimers();
    snaps.current = {};
    t0.current = null;
    chStart.current = {};
    setFlags({});
    replace(pitchSeed());
    pendingEnter.current = null;
    setIdx(0);
    setGi(0);
    setDone(true);
  };

  /* ---------- context given to the steps ---------- */
  const ctx: Ctx = useMemo(
    () => ({
      state: () => stateRef.current,
      update,
      replace,
      nav: () => ctrl.current?.snapshot() ?? phoneInit,
      setNav: (n) => {
        if (ctrl.current) ctrl.current.set(n);
        else {
          setPhoneInit(n);
          setPhoneKey((k) => k + 1);
        }
      },
      current: () => screenRef.current,
      root: () => phoneRootRef.current,
      later,
      advance: (force) => next(!!force),
      completeGate: () => completeGate(),
    }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [update, replace, later, next],
  );
  const phoneRootRef = useRef<HTMLElement | null>(null);
  phoneRootRef.current = phoneRoot;

  /* ---------- entering a step: set up the app, then snapshot it ---------- */
  useEffect(() => {
    const pe = pendingEnter.current;
    if (!pe || pe.i !== idx) return;
    pendingEnter.current = null;
    const st = STEPS[idx];
    st.enter?.(ctx, pe.forced);
    st.live?.(ctx);
    // (not cancelled on cleanup: StrictMode re-runs effects and the enter already happened)
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        if (live.current.idx !== idx) return;
        snaps.current[idx] = { state: stateRef.current, nav: st.phone ? ctrl.current?.snapshot() ?? null : null };
      }),
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx, phoneKey]);

  // The very first step has no enter, so snapshot it once.
  useEffect(() => {
    if (!snaps.current[idx] && !pendingEnter.current) snaps.current[idx] = { state: stateRef.current, nav: null };
  });

  /* ---------- gates ---------- */
  const completeGate = () => {
    const { gi: g, step: st, idx: i, done: d } = live.current;
    if (d) return;
    const gs = st.gates ?? [];
    if (g < gs.length - 1) {
      setGi(g + 1);
      return;
    }
    setDone(true);
    if (st.autoNext === false) return;
    advancing.current = true;
    const t = Date.now();
    const wait = () => {
      if (live.current.idx !== i) return;
      if (!st.waitFor || st.waitFor(ctx) || Date.now() - t > 4000) later(() => live.current.idx === i && next(true), 550);
      else later(wait, 100);
    };
    wait();
  };

  // Only the gate target is clickable inside the phone.
  const wrapRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return;
    const handler = (ev: Event) => {
      const g = live.current.gate;
      const root = phoneRootRef.current;
      const allowed = g?.target ? resolve(root, g.target) : null;
      const tgt = ev.target as Node;
      if (allowed && allowed.contains(tgt)) {
        if (ev.type === 'click') {
          if (g!.consume) {
            ev.preventDefault();
            ev.stopPropagation();
            g!.after?.(ctx);
          } else if (g!.after) window.setTimeout(() => g!.after!(ctx), 0);
          completeGate();
        }
        return;
      }
      ev.preventDefault();
      ev.stopPropagation();
      if (ev.type === 'click' && g) setBounce((b) => b + 1);
    };
    const types = ['pointerdown', 'mousedown', 'touchstart', 'click', 'dblclick', 'contextmenu'];
    types.forEach((t) => el.addEventListener(t, handler, true));
    return () => types.forEach((t) => el.removeEventListener(t, handler, true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step.phone]);

  /* ---------- input: wheel, touch, keys ---------- */
  useEffect(() => {
    let acc = 0;
    let locked = false;
    let quiet = 0;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      window.clearTimeout(quiet);
      quiet = window.setTimeout(() => {
        locked = false;
        acc = 0;
      }, 220);
      if (locked) return;
      acc += e.deltaY;
      if (acc > 40) {
        locked = true;
        next();
      } else if (acc < -40) {
        locked = true;
        prev();
      }
    };
    let ty: number | null = null;
    const onTs = (e: TouchEvent) => (ty = e.touches[0].clientY);
    const onTe = (e: TouchEvent) => {
      if (ty == null) return;
      const dy = ty - e.changedTouches[0].clientY;
      ty = null;
      if (dy > 50) next();
      else if (dy < -50) prev();
    };
    const onKey = (e: KeyboardEvent) => {
      const tgt = e.target as HTMLElement;
      const typing = tgt && (tgt.tagName === 'INPUT' || tgt.tagName === 'TEXTAREA' || tgt.isContentEditable);
      if (e.key === 'PageDown' || (!typing && (e.key === 'ArrowDown' || e.key === ' ' || e.key === 'ArrowRight'))) {
        e.preventDefault();
        next();
      } else if (e.key === 'PageUp' || (!typing && (e.key === 'ArrowUp' || e.key === 'ArrowLeft'))) {
        e.preventDefault();
        prev();
      } else if (typing) return;
      else if (e.key === 'N' && e.shiftKey) next(true);
      else if (e.key === 't' || e.key === 'T') setTimerOn((x) => !x);
      else if (e.key === 'r' || e.key === 'R') restart();
      else if (e.key === 'Escape') window.location.hash = '#/';
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('touchstart', onTs, { passive: true });
    window.addEventListener('touchend', onTe);
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('wheel', onWheel);
      window.removeEventListener('touchstart', onTs);
      window.removeEventListener('touchend', onTe);
      window.removeEventListener('keydown', onKey);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    const on = () => setVp({ w: window.innerWidth, h: window.innerHeight });
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  useEffect(() => {
    if (!timerOn) return;
    const id = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(id);
  }, [timerOn]);
  useEffect(() => {
    document.title = 'CampusLife · Pitch';
    return () => {
      document.title = 'CampusLife prototype';
    };
  }, []);

  /* ---------- layout ---------- */
  const register = useCallback((_id: string, c: Controller | null) => {
    ctrl.current = c;
  }, []);
  const onScreen = useCallback((_id: string, sc: ScreenId, _p: Params) => {
    screenRef.current = sc;
    setScreen(sc);
  }, []);

  const phoneScale = Math.min((vp.h * 0.8) / 872, (vp.w * 0.34) / 418);
  const mirror = step.ch === 3 || step.ch === 6;
  const inCh = STEPS.filter((x) => x.ch === step.ch && (!x.optional || flags[x.optional]));
  const posInCh = inCh.indexOf(step) + 1;
  const spotTargets = step.phone ? (gate ? gate.show ?? (gate.target ? [gate.target] : null) : done && step.doneHighlight ? step.doneHighlight : step.highlight ?? null) : null;
  const cue = `${step.id}-${gi}-${done ? 'd' : 'g'}-${phoneKey}`;
  const pageTheme = step.scene === 'cta' ? 'dark' : theme;
  const hint = gate ? gate.hint : step.phone && step.autoNext === false && done ? 'Scroll to continue' : null;

  // Read-only hook for scripts/pitch-run.mjs (Playwright).
  (window as any).__pitch = {
    id: step.id,
    ch: step.ch,
    gated: !!gate,
    panel: gate?.panel ?? null,
    screen,
    say: step.say,
    gates: gates.length,
    stays: step.autoNext === false,
    advancing: advancing.current,
    target: () => {
      const el = gate?.target ? resolve(phoneRootRef.current, gate.target) : null;
      if (!el) return null;
      const r = el.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + Math.min(r.height / 2, 24) };
    },
  };

  return (
    <MotionConfig reducedMotion={reduce ? 'always' : 'never'}>
      <div className={s.page} data-theme={pageTheme} data-pitch-step={step.id} data-gated={gate ? 'true' : 'false'}>
        <div className={s.bg} style={{ opacity: pageTheme === 'light' ? 1 : 0, backgroundImage: bgImage('light') }} />
        <div className={s.bg} style={{ opacity: pageTheme === 'dark' ? 1 : 0, backgroundImage: bgImage('dark') }} />

        <header className={s.header}>
          <img src={pageTheme === 'dark' ? logoDark : logoLight} alt="CampusLife" className={s.headLogo} />
          <span className={s.leadersMark} title="Team Leaders">
            <img src={leadersLogo} alt="" />
            <span>Team Leaders</span>
          </span>
        </header>

        <nav className={s.rail} aria-label="Chapters">
          {CHAPTERS.map((c, i) => (
            <div key={i} className={`${s.railItem} ${i === step.ch ? s.railOn : ''} ${i < step.ch ? s.railPast : ''}`}>
              <span className={s.railDot} />
              <span className={s.railLabel}>{c.label}</span>
            </div>
          ))}
        </nav>

        <main className={s.stage}>
          {step.scene === 'ch0' && <Chapter0Scene sub={step.sub ?? 0} step={step} />}
          {step.scene === 'value' && <ValueScene />}
          {step.scene === 'cta' && <CtaScene />}

          {step.phone && (
            <div className={`${s.demo} ${mirror ? s.mirror : ''}`}>
              <motion.div layout className={s.phoneCol} initial={{ x: -260, opacity: 0 }} animate={{ x: 0, opacity: 1 }} transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1] }}>
                <div className={s.phoneFit} style={{ width: 418 * phoneScale, height: 872 * phoneScale }}>
                  <div ref={wrapRef} className={s.phoneScaler} style={{ transform: `scale(${phoneScale})` }}>
                    <PhoneFrame landscape={false}>
                      <div className={s.phoneInner} ref={(el) => el && el !== phoneRoot && setPhoneRoot(el)}>
                        <AppInstance key={phoneKey} instanceId="pitch" device="iphone" width={390} height={844} landscape={false} theme={theme} initial={phoneInit} register={register} onScreen={onScreen} />
                        <Spotlight root={phoneRoot} targets={spotTargets} cue={cue} scrollTarget={gate?.target ?? null} />
                      </div>
                    </PhoneFrame>
                  </div>
                </div>
              </motion.div>

              <div className={s.panelCol}>
                <AnimatePresence mode="wait">
                  <motion.section key={step.id} className={s.panel} initial="in" animate="show" exit="out" variants={{ in: {}, show: { transition: { staggerChildren: 0.07 } }, out: { opacity: 0, transition: { duration: 0.15 } } }}>
                    <Line className={s.kicker}>
                      {step.ch} · {CHAPTERS[step.ch].label} · {posInCh} of {inCh.length}
                      {step.tag && <span className={s.tag}>{step.tag}</span>}
                    </Line>
                    <Line as="h1" className={s.headline}>
                      {step.title}
                    </Line>
                    {step.text && <Line className={s.body}>{step.text}</Line>}
                    {step.chips && (
                      <Line className={s.chips}>
                        {step.chips.map((c) => (
                          <span key={c} className={s.chip}>
                            {c}
                          </span>
                        ))}
                      </Line>
                    )}
                    {step.why && (
                      <Line className={s.why}>
                        <b>Why</b> {step.why}
                      </Line>
                    )}
                    {(gate?.panel || step.option) && (
                      <Line className={s.panelBtns}>
                        {gate?.panel && (
                          <button className={s.panelBtn} onClick={() => completeGate()}>
                            {gate.panel}
                          </button>
                        )}
                        {step.option && !done && (
                          <button
                            className={s.optionBtn}
                            onClick={() => {
                              const nf = { ...flags, [step.option!.flag]: true };
                              setFlags(nf);
                              const n = visibleNext(idx, nf);
                              if (n != null) goTo(n, true, nf);
                            }}
                          >
                            {step.option.label}
                          </button>
                        )}
                      </Line>
                    )}
                  </motion.section>
                </AnimatePresence>
                <AnimatePresence>
                  {hint && (
                    <motion.div key={hint + bounce} className={`${s.hint} ${gate ? s.hintGate : ''}`} initial={{ opacity: 0, y: 10 }} animate={bounce && gate ? { opacity: 1, y: [0, -14, 0, -6, 0] } : { opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.45 }}>
                      {gate ? <span className={s.hand}>👆</span> : <span className={s.arrowDown}>↓</span>}
                      <span>{rich(hint)}</span>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          )}
        </main>

        {timerOn && <PresenterTimer step={step} t0={t0.current} chStart={chStart.current[step.ch]} now={now} />}
      </div>
    </MotionConfig>
  );
}

function Line({ children, className, as = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'h1' }) {
  const M = as === 'h1' ? motion.h1 : motion.div;
  return (
    <M className={className} variants={{ in: { opacity: 0, y: 14 }, show: { opacity: 1, y: 0, transition: { duration: 0.25, ease: [0.22, 1, 0.36, 1] } } }}>
      {children}
    </M>
  );
}

const mmss = (ms: number) => {
  const t = Math.max(0, Math.floor(ms / 1000));
  return `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`;
};
function PresenterTimer({ step, t0, chStart, now }: { step: Step; t0: number | null; chStart?: number; now: number }) {
  const chEl = chStart ? now - chStart : 0;
  const over = chEl / 1000 > CHAPTERS[step.ch].budget;
  return (
    <div className={`${s.timer} ${over ? s.timerOver : ''}`} role="status">
      <strong>{t0 ? mmss(now - t0) : '0:00'}</strong>
      <span>
        {CHAPTERS[step.ch].label}: {mmss(chEl)} / {mmss(CHAPTERS[step.ch].budget * 1000)}
      </span>
      <em>{step.say}</em>
    </div>
  );
}
