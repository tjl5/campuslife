import { AnimatePresence, motion } from 'motion/react';
import { ReactNode, useEffect, useRef, useState } from 'react';
import { INTEREST_TAGS, student, TOPICS, Topic } from '../../data';
import { mkRoute, useNav, useRoute } from '../../app/nav';
import { useT } from '../../lib/i18n';
import { useStore } from '../../store/store';
import type { Presence } from '../../store/state';
import { Avatar, initials } from '../../ui/Avatar';
import { Icon, LogoSymbol } from '../../ui/Icon';
import { BackButton, Button, Chip, Segmented, TextField } from '../../ui/kit';
import s from './Onboarding.module.css';

const ORDER = ['O1', 'O2', 'O3', 'O4', 'O5'] as const;

function Shell({ step, title, sub, children, canSkip, onContinue, continueLabel = 'Continue', disabled }: {
  step: number;
  title: string;
  sub?: string;
  children: ReactNode;
  canSkip?: boolean;
  onContinue: () => void;
  continueLabel?: string;
  disabled?: boolean;
}) {
  const nav = useNav();
  useT();
  const next = () => (step < 5 ? nav.push(ORDER[step]) : nav.reset([mkRoute('O6')]));
  return (
    <div className={s.page}>
      <div className={s.top}>
        <div className={s.progress} role="progressbar" aria-valuemin={1} aria-valuemax={5} aria-valuenow={step} aria-label={`Step ${step} of 5`}>
          {ORDER.map((_, i) => (
            <span key={i} className={i < step ? s.segOn : undefined} />
          ))}
        </div>
        <div className={s.bar}>
          {nav.state.stack.length > 1 ? <BackButton onClick={nav.pop} /> : <span style={{ width: 44 }} />}
          {canSkip ? (
            <button className={s.skip} onClick={next}>
              Skip
            </button>
          ) : (
            <span />
          )}
        </div>
      </div>
      <div className={s.body}>
        <h1 className={s.title}>{title}</h1>
        {sub && <p className={s.sub}>{sub}</p>}
        {children}
      </div>
      <div className={s.foot}>
        <Button full size="lg" disabled={disabled} onClick={onContinue}>
          {continueLabel}
        </Button>
      </div>
    </div>
  );
}
function useNext(step: number) {
  const nav = useNav();
  return () => (step < 5 ? nav.push(ORDER[step]) : nav.reset([mkRoute('O6')]));
}

/* ---------- O1 Photo ---------- */
export function PhotoScreen() {
  const { state, update } = useStore();
  const next = useNext(1);
  const fileRef = useRef<HTMLInputElement>(null);
  const camRef = useRef<HTMLInputElement>(null);
  const [src, setSrc] = useState<string | null>(null);
  const [zoom, setZoom] = useState(1.2);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number; px: number; py: number } | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const [dims, setDims] = useState<{ w: number; h: number } | null>(null);

  const pick = (f?: File) => {
    if (!f) return;
    const r = new FileReader();
    r.onload = () => {
      setSrc(String(r.result));
      setZoom(1.2);
      setPan({ x: 0, y: 0 });
    };
    r.readAsDataURL(f);
  };
  const save = () => {
    if (src && imgRef.current) {
      const img = imgRef.current;
      const S = 256;
      const cv = document.createElement('canvas');
      cv.width = S;
      cv.height = S;
      const ctx = cv.getContext('2d')!;
      const box = 220;
      const base = Math.max(box / img.naturalWidth, box / img.naturalHeight) * zoom;
      const w = img.naturalWidth * base;
      const h = img.naturalHeight * base;
      const k = S / box;
      ctx.drawImage(img, (box / 2 - w / 2 + pan.x) * k, (box / 2 - h / 2 + pan.y) * k, w * k, h * k);
      try {
        const data = cv.toDataURL('image/jpeg', 0.85);
        update((x) => ({ ...x, profile: { ...x.profile, photo: data } }));
      } catch {
        /* ignore */
      }
    }
    next();
  };
  return (
    <Shell step={1} title="Add a profile photo" sub="Add a photo so club members recognize you." canSkip onContinue={save} disabled={!src && !state.profile.photo}>
      <div className={s.photoArea}>
        {src ? (
          <div
            className={s.crop}
            onPointerDown={(e) => {
              (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX, y: e.clientY, px: pan.x, py: pan.y };
            }}
            onPointerMove={(e) => drag.current && setPan({ x: drag.current.px + e.clientX - drag.current.x, y: drag.current.py + e.clientY - drag.current.y })}
            onPointerUp={() => (drag.current = null)}
            onWheel={(e) => setZoom((z) => Math.min(3, Math.max(1, z - e.deltaY * 0.002)))}
          >
            <img
              ref={imgRef}
              src={src}
              alt="Your photo"
              onLoad={(e) => {
                const im = e.currentTarget;
                const c = Math.max(220 / im.naturalWidth, 220 / im.naturalHeight);
                setDims({ w: im.naturalWidth * c, h: im.naturalHeight * c });
              }}
              style={{ width: dims?.w, height: dims?.h, transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
              draggable={false}
            />
          </div>
        ) : state.profile.photo ? (
          <Avatar size={220} />
        ) : (
          <button className={s.emptyPhoto} onClick={() => fileRef.current?.click()} aria-label="Choose a photo">
            <Icon name="camera" size={56} stroke={1.6} />
          </button>
        )}
        {src && (
          <label className={s.zoom}>
            <Icon name="minus" size={16} />
            <input type="range" min={1} max={3} step={0.01} value={zoom} onChange={(e) => setZoom(Number(e.target.value))} aria-label="Zoom" />
            <Icon name="plus" size={16} />
          </label>
        )}
        {src && <p className={s.cropHint}>Drag to move · pinch or scroll to zoom</p>}
        <div className={s.photoBtns}>
          <Button variant="secondary" icon="camera" onClick={() => camRef.current?.click()}>
            Take photo
          </Button>
          <Button variant="secondary" icon="image" onClick={() => fileRef.current?.click()}>
            Choose from library
          </Button>
        </div>
        <p className={s.skipNote}>
          Skip and we'll use your initials <span className={s.initials}>{initials(student.name)}</span>
        </p>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={(e) => pick(e.target.files?.[0])} />
        <input ref={camRef} type="file" accept="image/*" capture="user" hidden onChange={(e) => pick(e.target.files?.[0])} />
      </div>
    </Shell>
  );
}

/* ---------- O2 About you ---------- */
export function BioScreen() {
  const { state, update } = useStore();
  const next = useNext(2);
  const [bio, setBio] = useState(state.profile.bio);
  return (
    <Shell step={2} title="About you" canSkip onContinue={() => { update((x) => ({ ...x, profile: { ...x.profile, bio } })); next(); }}>
      <div className={s.uni} data-pitch="uni">
        <span className={s.uniLabel}>
          <Icon name="lock" size={14} /> From your university profile
        </span>
        <strong>{student.name}</strong>
        <span>
          {student.major} · Year {student.year}
        </span>
      </div>
      <TextField label="Write a short bio" value={bio} onChange={setBio} placeholder="Computer science student who loves robotics and coffee" multiline rows={4} maxLength={150} />
    </Shell>
  );
}

/* ---------- O3 Status ---------- */
export const PRESENCE: { id: Presence; label: string; color: string }[] = [
  { id: 'online', label: 'Online', color: '#34C759' },
  { id: 'away', label: 'Away', color: '#FFCC00' },
  { id: 'dnd', label: 'Do not disturb', color: '#FF3B30' },
  { id: 'invisible', label: 'Invisible', color: '#8E8E93' },
];
const EMOJIS = ['🎯', '📚', '☕', '🤖', '🎨', '⚽', '🎉', '🧘', '💼', '🚀', '🌊', '🎧', '🍕', '✈️', '🔥', '💡', '🌙', '😴'];

export function StatusEditor({ value, onChange }: { value: { emoji: string; text: string; presence: Presence; clearAfter: string }; onChange: (v: typeof value) => void }) {
  const [picker, setPicker] = useState(false);
  const pres = PRESENCE.find((p) => p.id === value.presence)!;
  return (
    <div className={s.status}>
      <div className={s.preview} aria-label="Status preview">
        <Avatar size={52} presence={value.presence} />
        <div>
          <strong>{student.name}</strong>
          <span>
            <span className={s.pDot} style={{ background: pres.color }} /> {value.emoji} {value.text || pres.label}
          </span>
        </div>
      </div>
      <div className={s.statusRow}>
        <button className={`${s.emojiBtn} glass`} onClick={() => setPicker((p) => !p)} aria-label="Choose emoji" aria-expanded={picker}>
          <span>{value.emoji || '🙂'}</span>
        </button>
        <div style={{ flex: 1 }}>
          <TextField value={value.text} onChange={(v) => onChange({ ...value, text: v })} placeholder="What's up?" maxLength={60} />
        </div>
      </div>
      <AnimatePresence>
        {picker && (
          <motion.div className={s.picker} initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
            {EMOJIS.map((e) => (
              <button key={e} onClick={() => { onChange({ ...value, emoji: e }); setPicker(false); }} aria-label={e}>
                {e}
              </button>
            ))}
          </motion.div>
        )}
      </AnimatePresence>
      <div className={s.chips}>
        {[['📚', 'Studying'], ['🎯', 'Looking for events'], ['☕', 'Free to chat']].map(([e, tx]) => (
          <Chip key={tx} selected={value.text === tx} onClick={() => onChange({ ...value, emoji: e, text: tx })}>
            {e} {tx}
          </Chip>
        ))}
      </div>
      <span className={s.label}>Presence</span>
      <Segmented
        label="Presence"
        small
        value={value.presence}
        onChange={(v) => onChange({ ...value, presence: v })}
        options={PRESENCE.map((p) => ({
          id: p.id,
          label: (
            <span className={s.presOpt}>
              <span className={s.pDot} style={{ background: p.color }} />
              {p.id === 'dnd' ? 'DND' : p.label}
            </span>
          ),
        }))}
      />
      {value.presence === 'dnd' && <p className={s.note}>Do not disturb mutes notifications.</p>}
      {value.presence === 'invisible' && <p className={s.note}>You'll appear offline to other members.</p>}
      <span className={s.label}>Clear status after</span>
      <div className={s.chips}>
        {['Never', '1 hour', 'Today', 'This week'].map((c) => (
          <Chip key={c} size="sm" selected={value.clearAfter === c.toLowerCase()} onClick={() => onChange({ ...value, clearAfter: c.toLowerCase() })}>
            {c}
          </Chip>
        ))}
      </div>
    </div>
  );
}

export function StatusScreen() {
  const { state, update } = useStore();
  const next = useNext(3);
  const [v, setV] = useState({ ...state.profile.status, emoji: state.profile.status.emoji || '🎯', text: state.profile.status.text });
  return (
    <Shell step={3} title="Set your status" canSkip onContinue={() => { update((x) => ({ ...x, profile: { ...x.profile, status: v } })); next(); }}>
      <StatusEditor value={v} onChange={setV} />
    </Shell>
  );
}

/* ---------- O4 Interests ---------- */
export function InterestPicker({ value, onChange, tags, onTags }: { value: Topic[]; onChange: (v: Topic[]) => void; tags?: string[]; onTags?: (v: string[]) => void }) {
  return (
    <>
      <div className={s.interests} data-pitch="interests">
        {TOPICS.map((tp) => {
          const on = value.includes(tp.id);
          return (
            <motion.button
              key={tp.id}
              whileTap={{ scale: 0.95 }}
              className={`${s.interest} ${on ? s.interestOn : 'glass'}`}
              style={on ? { background: tp.color, borderColor: tp.color } : undefined}
              aria-pressed={on}
              data-pitch={`interest-${tp.id}`}
              onClick={() => onChange(on ? value.filter((x) => x !== tp.id) : [...value, tp.id])}
            >
              <span>{tp.emoji}</span>
              <span>{tp.short}</span>
            </motion.button>
          );
        })}
      </div>
      {tags && onTags && (
        <>
          <h3 className={s.tagHead}>More specific</h3>
          <div className={s.tagRow} data-pitch="interest-tags">
            {INTEREST_TAGS.map((tg) => {
              const on = tags.includes(tg.id);
              return (
                <Chip key={tg.id} size="lg" selected={on} onClick={() => onTags(on ? tags.filter((x) => x !== tg.id) : [...tags, tg.id])} data-pitch={`tag-${tg.id}`}>
                  {tg.emoji} {tg.label}
                </Chip>
              );
            })}
          </div>
        </>
      )}
    </>
  );
}
export function InterestsScreen() {
  const { state, update } = useStore();
  const next = useNext(4);
  const [v, setV] = useState<Topic[]>(state.profile.interests);
  const [tg, setTg] = useState<string[]>(state.profile.tags ?? []);
  const left = Math.max(0, 3 - v.length - tg.length);
  return (
    <Shell step={4} title="Your interests" sub="What are you into? Pick at least 3." onContinue={() => { update((x) => ({ ...x, profile: { ...x.profile, interests: v, tags: tg } })); next(); }} disabled={left > 0} continueLabel={left > 0 ? `Pick ${left} more` : 'Continue'}>
      <InterestPicker value={v} onChange={setV} tags={tg} onTags={setTg} />
    </Shell>
  );
}

/* ---------- O5 Goals ---------- */
const GOALS = ['Learn new skills', 'Meet people', 'Boost my career', 'Earn volunteer hours', 'Have fun', 'Get certificates'];
const TIMES = ['Morning', 'Afternoon', 'Evening'];
export function GoalsScreen() {
  const { state, update } = useStore();
  const next = useNext(5);
  const [g, setG] = useState<string[]>(state.profile.goals);
  const [tm, setTm] = useState<string[]>(state.profile.freeTimes);
  const tog = (arr: string[], v: string) => (arr.includes(v) ? arr.filter((x) => x !== v) : [...arr, v]);
  return (
    <Shell step={5} title="What are you looking for?" sub="What do you want from events? Pick any." continueLabel="Finish" onContinue={() => { update((x) => ({ ...x, profile: { ...x.profile, goals: g, freeTimes: tm } })); next(); }}>
      <div className={s.chips}>
        {GOALS.map((x) => (
          <Chip key={x} size="lg" selected={g.includes(x)} onClick={() => setG(tog(g, x))}>
            {x}
          </Chip>
        ))}
      </div>
      <h2 className={s.h2}>When are you usually free?</h2>
      <div className={s.chips}>
        {TIMES.map((x) => (
          <Chip key={x} size="lg" selected={tm.includes(x)} onClick={() => setTm(tog(tm, x))} icon={<span>{x === 'Morning' ? '🌅' : x === 'Afternoon' ? '☀️' : '🌙'}</span>}>
            {x}
          </Chip>
        ))}
      </div>
    </Shell>
  );
}

/* ---------- O6 Loader ---------- */
const LINES = [
  'Whipping up your suggestions…',
  'Sorting events by vibe…',
  'Checking which clubs need you…',
  'Asking the library nicely…',
  'Matching events to your free time…',
  'Warming up the confetti…',
];
export function LoaderScreen() {
  const nav = useNav();
  const route = useRoute();
  const { update } = useStore();
  const [i, setI] = useState(0);
  useEffect(() => {
    const id = window.setInterval(() => setI((x) => (x + 1) % LINES.length), 1500);
    return () => window.clearInterval(id);
  }, []);
  useEffect(() => {
    if (route.params.stay) return;
    const id = window.setTimeout(() => {
      update((x) => ({ ...x, onboarded: true, signedIn: true, tourDone: false }));
      nav.setNav({ stack: [mkRoute('H1')], sheet: null, detail: null, overlay: mkRoute('T1', { step: 1 }), dir: 1 });
    }, 4500);
    return () => window.clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <div className={s.loader} data-pitch="loader">
      <LogoSymbol size={150} weave />
      <div className={s.indeterminate} aria-hidden>
        <span />
      </div>
      <div className={s.lineBox} aria-live="polite">
        <AnimatePresence mode="wait">
          <motion.p key={i} initial={{ opacity: 0, y: 6 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -6 }} transition={{ duration: 0.35 }}>
            {LINES[i]}
          </motion.p>
        </AnimatePresence>
      </div>
    </div>
  );
}
