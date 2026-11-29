import { AnimatePresence, motion } from 'motion/react';
import { CSSProperties, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppInstance, Controller } from '../app/AppInstance';
import { mkRoute, NavState, Params, ScreenId } from '../app/nav';
import { jumpState, JumpOpts } from '../app/screens';
import { useResolvedTheme } from '../lib/theme';
import { useStore } from '../store/store';
import { initialState } from '../store/state';
import { Icon } from '../ui/Icon';
import { DesignBoards } from './DesignBoards';
import { frameSize, LaptopFrame, PhoneFrame, TabletFrame } from './DeviceFrame';
import { Device, HashState, parseHash, writeHash } from './hashState';
import { JumpToScreen } from './JumpToScreen';
import s from './Showcase.module.css';
import leadersLogo from '../../assets/brand/leaders-logo.svg';

const DEVICES: { id: Device; label: string; icon: string }[] = [
  { id: 'iphone', label: 'iPhone', icon: 'M8 3h8a2 2 0 012 2v14a2 2 0 01-2 2H8a2 2 0 01-2-2V5a2 2 0 012-2zM10.5 5.5h3' },
  { id: 'duo', label: 'iPhone Duo', icon: 'M4 4h6a1.5 1.5 0 011.5 1.5v13A1.5 1.5 0 0110 20H4a1.5 1.5 0 01-1.5-1.5v-13A1.5 1.5 0 014 4zM14 4h6a1.5 1.5 0 011.5 1.5v13A1.5 1.5 0 0120 20h-6a1.5 1.5 0 01-1.5-1.5v-13A1.5 1.5 0 0114 4z' },
  { id: 'ipad', label: 'iPad', icon: 'M6 2.5h12a2 2 0 012 2v15a2 2 0 01-2 2H6a2 2 0 01-2-2v-15a2 2 0 012-2zM11 18.5h2' },
  { id: 'macbook', label: 'MacBook', icon: 'M5 5h14a1 1 0 011 1v10H4V6a1 1 0 011-1zM2 18h20l-1 2H3z' },
  { id: 'full', label: 'Full screen', icon: 'M4 9V4h5M15 4h5v5M20 15v5h-5M9 20H4v-5' },
];

const bgImage = (t: 'light' | 'dark') =>
  CSS.supports('background-image', 'image-set(url("a.webp") type("image/webp"))')
    ? `image-set(url("./backgrounds/background-${t}.webp") type("image/webp"), url("./backgrounds/background-${t}.jpg") type("image/jpeg"))`
    : `url("./backgrounds/background-${t}.jpg")`;

export function Showcase() {
  const initial = useMemo<HashState>(() => parseHash(), []);
  const { state, update, reset } = useStore();
  const [device, setDevice] = useState<Device>(initial.device);
  const [orientation, setOrientation] = useState(initial.orientation);
  const chrome = initial.chrome;
  const bg = initial.bg;
  const [duoFlip, setDuoFlip] = useState(false);
  const [active, setActive] = useState('a');
  const [jumpOpen, setJumpOpen] = useState(false);
  const [boardsOpen, setBoardsOpen] = useState(false);
  const [startOpen, setStartOpen] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);
  const [stage, setStage] = useState({ w: window.innerWidth, h: window.innerHeight - 90 });
  const prevDevice = useRef<Device>(device === 'full' ? 'iphone' : device);
  const controllers = useRef<Record<string, Controller>>({});
  const snapshots = useRef<Record<string, NavState>>({});
  const current = useRef<Record<string, { id: ScreenId; params: Params }>>({});
  const pendingJump = useRef<Record<string, ScreenId | null>>({});
  const [hashTick, setHashTick] = useState(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const rotated = useRef(false);

  // Theme pref from the URL applies to the app's Appearance setting.
  useEffect(() => {
    if (initial.theme) update((x) => ({ ...x, settings: { ...x.settings, theme: initial.theme! } }));
    if (initial.start === 'new') reset('new');
    if (initial.start === 'returning') update((x) => ({ ...x, signedIn: true, onboarded: true }));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const theme = useResolvedTheme(state.settings.theme);
  const opposite = theme === 'dark' ? 'light' : 'dark';

  // Initial navigation for each device instance.
  const initialNav = useCallback(
    (id: string): NavState => {
      if (snapshots.current[id]) return snapshots.current[id];
      if (initial.screen && id === 'a') return jumpState(initial.screen, { event: initial.event, club: initial.club, tour: initial.tour });
      if (initial.start === 'new') return jumpState('A1');
      if (!state.signedIn) return id === 'a' ? jumpState('A1') : jumpState('A2');
      if (id === 'b') return jumpState('M1');
      const st = jumpState('H1');
      if (state.lastSeenVersion !== '1.2' && chrome && !initial.screen) {
        st.overlay = mkRoute('N2', { firstRun: true });
      }
      return st;
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  );

  const register = useCallback((id: string, c: Controller | null) => {
    if (c) controllers.current[id] = c;
    else delete controllers.current[id];
  }, []);
  const snapshotAll = () => {
    for (const [id, c] of Object.entries(controllers.current)) snapshots.current[id] = c.snapshot();
  };
  const onScreen = useCallback((id: string, screen: ScreenId, params: Params) => {
    if (pendingJump.current[id]) {
      current.current[id] = { id: pendingJump.current[id]!, params };
      pendingJump.current[id] = null;
    } else current.current[id] = { id: screen, params };
    setHashTick((x) => x + 1);
  }, []);

  const jump = useCallback(
    (id: ScreenId, opts: JumpOpts = {}, target = active) => {
      const c = controllers.current[target] ?? controllers.current.a;
      if (!c) return;
      pendingJump.current[target] = id;
      c.jump(id, opts);
    },
    [active],
  );

  // Stage size → frame scale
  useEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => setStage({ w: e.contentRect.width, h: e.contentRect.height }));
    ro.observe(el);
    return () => ro.disconnect();
  }, [device, chrome]);

  const landscape = orientation === 'landscape' && (device === 'iphone' || device === 'duo' || device === 'ipad');
  const natural = useMemo(() => {
    if (device === 'duo') {
      const p = frameSize('iphone', landscape);
      return landscape ? { w: p.w, h: p.h * 2 + 48 + 52 } : { w: p.w * 2 + 56, h: p.h + 52 };
    }
    if (device === 'full') return { w: stage.w, h: stage.h };
    return frameSize(device, landscape);
  }, [device, landscape, stage]);
  const pad = chrome ? 40 : 24;
  const scale = device === 'full' ? 1 : Math.min(1, (stage.w - pad * 2) / natural.w, (stage.h - pad * 2) / natural.h);

  // Keep the URL hash shareable.
  useEffect(() => {
    const cur = current.current[active] ?? current.current.a;
    writeHash({
      device,
      theme: state.settings.theme === 'system' ? undefined : state.settings.theme,
      screen: cur?.id,
      event: cur?.params?.event,
      club: cur?.params?.club,
      orientation: landscape ? 'landscape' : 'portrait',
      chrome,
      bg,
    });
  }, [device, state.settings.theme, landscape, hashTick, active, chrome, bg]);

  // Keyboard shortcuts
  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setJumpOpen((o) => !o);
      } else if (e.key === 'Escape' && device === 'full' && !jumpOpen && !boardsOpen) {
        const tgt = e.target as HTMLElement;
        if (tgt.closest('[role="dialog"],[role="alertdialog"]')) return;
        switchDevice(prevDevice.current);
      }
    };
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  // Respond to manual hash edits (e.g. pasting a link into the same tab).
  useEffect(() => {
    const on = () => {
      const h = parseHash();
      if (h.device !== device) switchDevice(h.device);
      if (h.theme && h.theme !== state.settings.theme) update((x) => ({ ...x, settings: { ...x.settings, theme: h.theme! } }));
      const cur = current.current[active];
      if (h.screen && h.screen !== cur?.id) jump(h.screen, { event: h.event, club: h.club, tour: h.tour });
    };
    window.addEventListener('hashchange', on);
    return () => window.removeEventListener('hashchange', on);
  });

  function switchDevice(d: Device) {
    snapshotAll();
    if (d !== 'full' && device !== 'full') prevDevice.current = d;
    if (device !== 'full' && d === 'full') prevDevice.current = device;
    setDevice(d);
    setActive('a');
  }
  function setTheme(t: 'system' | 'light' | 'dark') {
    update((x) => ({ ...x, settings: { ...x.settings, theme: t } }));
  }
  function startAs(mode: 'new' | 'returning') {
    setStartOpen(false);
    if (mode === 'new') {
      reset('new');
      for (const id of Object.keys(controllers.current)) jump('A1', {}, id);
    } else {
      update((x) => ({ ...x, signedIn: true, onboarded: true }));
      for (const id of Object.keys(controllers.current)) jump(id === 'b' ? 'M1' : 'H1', {}, id);
    }
  }
  function doReset() {
    setConfirmReset(false);
    reset('returning');
    update(() => ({ ...initialState(), signedIn: false }));
    for (const id of Object.keys(controllers.current)) jump('A2', {}, id);
  }

  const bgStyle: CSSProperties = bg ? {} : { background: 'transparent' };
  if (!bg) document.body.style.background = 'transparent';
  const appProps = { register, onScreen, onActivate: setActive };

  return (
    <div className={s.showcase} data-theme={theme} style={bgStyle} data-bg={bg ? '1' : '0'}>
      {bg && (
        <>
          <div className={s.bg} style={{ opacity: theme === 'light' ? 1 : 0, backgroundImage: bgImage('light') }} />
          <div className={s.bg} style={{ opacity: theme === 'dark' ? 1 : 0, backgroundImage: bgImage('dark') }} />
        </>
      )}

      {chrome && device !== 'full' && (
        <div className={s.toolbarWrap}>
          <div className={`${s.toolbar}`} role="toolbar" aria-label="Showcase">
            <div className={s.seg} role="radiogroup" aria-label="Device">
              {DEVICES.map((d) => (
                <button key={d.id} role="radio" aria-checked={device === d.id} className={`${s.segBtn} ${device === d.id ? s.on : ''}`} onClick={() => switchDevice(d.id)} title={d.label}>
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
                    <path d={d.icon} />
                  </svg>
                  <span className={s.segLabel}>{d.label}</span>
                </button>
              ))}
            </div>
            <button
              className={s.tool}
              disabled={device === 'macbook'}
              onClick={() => {
                snapshotAll();
                rotated.current = true;
                setOrientation((o) => (o === 'portrait' ? 'landscape' : 'portrait'));
              }}
              aria-label="Rotate"
              title="Rotate"
            >
              <Icon name="rotate" size={18} />
            </button>
            <span className={s.scale} title="Current scale">
              {Math.round(scale * 100)}%
            </span>
            <span className={s.divider} />
            <div className={s.seg} role="radiogroup" aria-label="Appearance">
              {(['system', 'light', 'dark'] as const).map((t) => (
                <button key={t} role="radio" aria-checked={state.settings.theme === t} className={`${s.segBtn} ${state.settings.theme === t ? s.on : ''}`} onClick={() => setTheme(t)} title={t}>
                  <Icon name={t === 'system' ? 'globe' : t === 'light' ? 'sun' : 'moon'} size={16} />
                  <span className={s.segLabel}>{t[0].toUpperCase() + t.slice(1)}</span>
                </button>
              ))}
            </div>
            <span className={s.divider} />
            <div className={s.menuWrap}>
              <button className={s.textTool} onClick={() => setStartOpen((o) => !o)} aria-expanded={startOpen}>
                Start as <Icon name="chevronDown" size={14} />
              </button>
              {startOpen && (
                <>
                  <div className={s.catcher} onClick={() => setStartOpen(false)} />
                  <div className={s.dropdown} role="menu">
                    <button role="menuitem" onClick={() => startAs('returning')}>
                      <b>Returning student</b>
                      <span>Home, already signed in</span>
                    </button>
                    <button role="menuitem" onClick={() => startAs('new')}>
                      <b>New student</b>
                      <span>Splash → sign-up → onboarding → tour</span>
                    </button>
                  </div>
                </>
              )}
            </div>
            <button className={s.textTool} onClick={() => setJumpOpen(true)} title="Jump to screen (⌘K)">
              <Icon name="search" size={16} /> Jump <kbd>⌘K</kbd>
            </button>
            <button className={s.textTool} onClick={() => setBoardsOpen(true)}>
              <Icon name="grid" size={16} /> Design boards
            </button>
            <button className={s.tool} onClick={() => setConfirmReset(true)} aria-label="Reset demo data" title="Reset demo data">
              <Icon name="trash" size={17} />
            </button>
            <span className={s.divider} />
            <a className={`${s.textTool} ${s.pitchBtn}`} href="#/pitch" title="Open the guided pitch">
              <Icon name="sparkle" size={16} /> Pitch
            </a>
            <span className={s.leaders} title="Team Leaders">
              <img src={leadersLogo} alt="Team Leaders" />
              <span className={s.leadersName}>Team Leaders</span>
            </span>
          </div>
        </div>
      )}

      {device === 'full' && chrome && (
        <button className={s.exitFull} onClick={() => switchDevice(prevDevice.current)} aria-label="Exit full screen (Esc)" title="Exit full screen (Esc)">
          <Icon name="close" size={18} />
        </button>
      )}

      <div ref={stageRef} className={`${s.stage} ${!chrome || device === 'full' ? s.stageFull : ''}`}>
        {device === 'full' ? (
          <div className={s.fullApp}>
            <AppInstance key="full-a" instanceId="a" device="full" landscape={false} theme={theme} initial={initialNav('a')} {...appProps} />
          </div>
        ) : (
          <div className={s.fit} style={{ width: natural.w * scale, height: natural.h * scale }}>
            <div className={s.scaler} style={{ width: natural.w, height: natural.h, transform: `scale(${scale})` }}>
                <motion.div
                  key={device + orientation}
                  className={s.rotor}
                  initial={rotated.current ? { rotate: landscape ? 90 : -90, opacity: 0.6, scale: 0.92 } : false}
                  onAnimationComplete={() => (rotated.current = false)}
                  animate={{ rotate: 0, opacity: 1, scale: 1 }}
                  transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
                >
                  {device === 'iphone' && (
                    <PhoneFrame landscape={landscape}>
                      <AppInstance instanceId="a" device="iphone" width={landscape ? 844 : 390} height={landscape ? 390 : 844} landscape={landscape} theme={theme} initial={initialNav('a')} {...appProps} />
                    </PhoneFrame>
                  )}
                  {device === 'duo' && (
                    <div className={`${s.duo} ${landscape ? s.duoLand : ''}`}>
                      <div className={s.duoCol}>
                        <div className={s.duoLabel}>{active === 'a' ? 'Active' : ' '}</div>
                        <PhoneFrame landscape={landscape}>
                          <AppInstance instanceId="a" device="iphone" width={landscape ? 844 : 390} height={landscape ? 390 : 844} landscape={landscape} theme={theme} initial={initialNav('a')} {...appProps} />
                        </PhoneFrame>
                      </div>
                      <div className={s.duoCol}>
                        <button className={s.themePill} onClick={() => setDuoFlip((f) => !f)} aria-pressed={duoFlip}>
                          <Icon name={duoFlip ? (opposite === 'dark' ? 'moon' : 'sun') : 'globe'} size={14} />
                          Theme: {duoFlip ? `${opposite[0].toUpperCase()}${opposite.slice(1)}` : 'Same'}
                        </button>
                        <PhoneFrame landscape={landscape}>
                          <AppInstance instanceId="b" device="iphone" width={landscape ? 844 : 390} height={landscape ? 390 : 844} landscape={landscape} theme={duoFlip ? opposite : theme} initial={initialNav('b')} {...appProps} />
                        </PhoneFrame>
                      </div>
                    </div>
                  )}
                  {device === 'ipad' && (
                    <TabletFrame landscape={landscape}>
                      <AppInstance instanceId="a" device="ipad" width={landscape ? 1180 : 820} height={landscape ? 820 : 1180} landscape={landscape} theme={theme} initial={initialNav('a')} {...appProps} />
                    </TabletFrame>
                  )}
                  {device === 'macbook' && (
                    <LaptopFrame>
                      <AppInstance instanceId="a" device="macbook" width={1440} height={900} landscape theme={theme} initial={initialNav('a')} {...appProps} />
                    </LaptopFrame>
                  )}
                </motion.div>
            </div>
          </div>
        )}
      </div>

      <AnimatePresence>
        {jumpOpen && (
          <JumpToScreen
            onClose={() => setJumpOpen(false)}
            onPick={(id, opts) => {
              setJumpOpen(false);
              if (opts?.advanceApp) {
                update((x) => ({ ...x, application: { ...x.application, status: opts.advanceApp, submittedAt: x.application.submittedAt ?? new Date().toISOString() } }));
              }
              jump(id, opts);
            }}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {boardsOpen && (
          <DesignBoards
            onClose={() => setBoardsOpen(false)}
            onOpenScreen={(id) => {
              setBoardsOpen(false);
              jump(id);
            }}
          />
        )}
      </AnimatePresence>
      {confirmReset && (
        <div className={s.confirm} role="alertdialog" aria-label="Reset demo data">
          <div className={s.catcher} onClick={() => setConfirmReset(false)} />
          <div className={s.confirmBox}>
            <h2>Reset demo data?</h2>
            <p>Signs out and restores every registration, club, setting and message from the sample data.</p>
            <div>
              <button onClick={() => setConfirmReset(false)}>Cancel</button>
              <button className={s.danger} onClick={doReset}>
                Reset
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
