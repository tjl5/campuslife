import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useEffect, useState } from 'react';
import { Confetti } from '../ui/Confetti';
import { QR } from '../ui/kit';
import { PROBLEMS, QR_URL, Step } from './steps';
import p1 from '../../assets/storyboard/panel_1.jpg';
import p2 from '../../assets/storyboard/panel_2.jpg';
import p3 from '../../assets/storyboard/panel_3.jpg';
import leadersCard from '../../assets/brand/leaders-logo-card.jpg';
import madeByWhite from '../../assets/brand/made-by-alhasan-white.png';
import madeByBlack from '../../assets/brand/made-by-alhasan-black.png';
import s from './Pitch.module.css';

const PANELS = [p1, p2, p3];
const EASE = [0.22, 1, 0.36, 1] as const;

/** 1 unit = 1 px at 1920 × 1080, scaled down to fit the window. */
export function useU() {
  const calc = () => Math.min(window.innerWidth / 1920, window.innerHeight / 1080);
  const [u, setU] = useState(calc);
  useEffect(() => {
    const on = () => setU(calc());
    window.addEventListener('resize', on);
    return () => window.removeEventListener('resize', on);
  }, []);
  return u;
}

export function Credit({ dark = true }: { dark?: boolean }) {
  return (
    <div className={s.credit}>
      <img src={dark ? madeByWhite : madeByBlack} alt="" />
      <span>Made by Alhasan</span>
    </div>
  );
}

/* ---------- chapter 0: Noor's story ---------- */
export function Chapter0Scene({ sub, step }: { sub: number; step: Step }) {
  const u = useU();
  const story = sub <= 2;
  const shown = Math.max(0, sub - 2); // problem cards visible
  // Panels never grow past twice their natural size (they're small scans).
  const panelH = Math.min(500 * u, 500);
  const slot = panelH * 1.36 + 40 * u;

  return (
    <div className={s.ch0}>
      {story ? (
        <div className={s.storyWrap}>
          <motion.div className={s.strip} animate={{ x: -sub * slot }} transition={{ duration: 0.7, ease: EASE }} style={{ paddingLeft: `calc(50% - ${slot / 2}px)` }}>
            {PANELS.map((src, i) => (
              <motion.div
                key={i}
                className={s.panelSlot}
                style={{ width: slot }}
                initial={false}
                animate={{ opacity: i === sub ? 1 : i < sub ? 0.28 : 0, scale: i === sub ? 1 : 0.84, y: i === sub ? 0 : 24 * u }}
                transition={{ duration: 0.7, ease: EASE }}
              >
                <motion.img layoutId={`panel-${i}`} src={src} alt={`Storyboard panel ${i + 1}`} className={s.storyImg} style={{ height: panelH }} />
              </motion.div>
            ))}
          </motion.div>
          <AnimatePresence mode="wait">
            <motion.div key={sub} className={s.storyText} initial={{ opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0, y: -10 }} transition={{ duration: 0.3, ease: EASE }}>
              <h1>{step.title}</h1>
              {step.text && <p>{step.text}</p>}
            </motion.div>
          </AnimatePresence>
          {sub === 0 && <Credit />}
        </div>
      ) : (
        <div className={s.problemsWrap}>
          <div className={s.miniStrip}>
            {PANELS.map((src, i) => (
              <motion.img key={i} layoutId={`panel-${i}`} src={src} alt={`Storyboard panel ${i + 1}`} className={s.miniImg} transition={{ duration: 0.6, ease: EASE }} />
            ))}
          </div>
          <AnimatePresence mode="wait">
            <motion.h1 key={sub === 7 ? 'designed' : 'four'} className={s.sceneTitle} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ duration: 0.3 }}>
              {sub === 7 ? step.title : 'Four problems.'}
            </motion.h1>
          </AnimatePresence>
          <div className={s.cards4}>
            {PROBLEMS.map((p, i) => (
              <motion.div key={p.title} className={s.problemCard} initial={{ opacity: 0, y: 30 }} animate={i < shown ? { opacity: sub === 7 ? 0.9 : 1, y: 0 } : { opacity: 0, y: 30 }} transition={{ duration: 0.4, ease: EASE }}>
                <span className={s.pIcon}>{p.icon}</span>
                <h2>{p.title}</h2>
                <p>{p.line}</p>
              </motion.div>
            ))}
          </div>
          <AnimatePresence>
            {sub === 7 && step.text && (
              <motion.p className={s.sceneSub} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }} transition={{ delay: 0.25, duration: 0.3 }}>
                {step.text}
              </motion.p>
            )}
          </AnimatePresence>
        </div>
      )}
    </div>
  );
}

/* ---------- chapter 7: value statement ---------- */
export function ValueScene() {
  const [flipped, setFlipped] = useState(0);
  useEffect(() => {
    const ids = PROBLEMS.map((_, i) => window.setTimeout(() => setFlipped(i + 1), 700 + i * 1100));
    return () => ids.forEach((x) => window.clearTimeout(x));
  }, []);
  return (
    <div className={s.valueWrap}>
      <motion.h1 className={s.sceneTitle} initial={{ opacity: 0, y: 14 }} animate={{ opacity: 1, y: 0 }}>
        Four problems, four answers.
      </motion.h1>
      <div className={s.cards4}>
        {PROBLEMS.map((p, i) => (
          <div key={p.title} className={`${s.flip} ${i < flipped ? s.flipped : ''}`}>
            <div className={s.flipInner}>
              <div className={`${s.problemCard} ${s.face}`}>
                <span className={s.pIcon}>{p.icon}</span>
                <h2>{p.title}</h2>
                <p>{p.line}</p>
              </div>
              <div className={`${s.problemCard} ${s.face} ${s.back}`}>
                <span className={s.pIcon}>{p.answerIcon}</span>
                <h2>{p.answer}</h2>
                <p>{p.answerLine}</p>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

/* ---------- chapter 7: call to action ---------- */
const STRANDS: [string, string][][] = [
  [
    ['#FF3A00', 'M41.9294 5.1186C44.6816 0.9605 49.1437 0.960463 51.8959 5.11851L2.0642 80.4075C-0.68801 76.2495 -0.688074 69.5079 2.06406 65.3498L41.9294 5.1186Z'],
    ['#FF3A00', 'M91.7624 65.349C94.5146 69.507 94.5147 76.2486 91.7625 80.4067L41.9294 5.1186C44.6816 0.9605 49.1437 0.960463 51.8959 5.11851L91.7624 65.349Z'],
  ],
  [
    ['#AD54FF', 'M61.8625 20.1761L66.8459 27.7049L17.0141 102.994L12.0308 95.4651L61.8625 20.1761Z'],
    ['#AD54FF', 'M81.7962 95.4645L76.813 102.993L31.9632 35.2341C29.211 31.0761 29.211 24.3345 31.9631 20.1764L81.7962 95.4645Z'],
  ],
  [
    ['#00BFFF', 'M76.8125 42.7626C79.5647 46.9206 79.5647 53.6622 76.8126 57.8203L31.9641 125.58L26.9807 118.052L76.8125 42.7626Z'],
    ['#00BFFF', 'M66.8467 118.051L61.8635 125.58L12.0304 50.292L17.0136 42.7631L66.8467 118.051Z'],
  ],
  [
    ['#00D37C', 'M91.7624 65.349C94.5146 69.507 94.5147 76.2486 91.7625 80.4067L51.8972 140.638C49.145 144.796 44.6829 144.796 41.9307 140.638L91.7624 65.349Z'],
    ['#00D37C', 'M51.8972 140.638C49.145 144.796 44.6829 144.796 41.9307 140.638L2.0642 80.4075C-0.68801 76.2495 -0.688074 69.5079 2.06406 65.3498L51.8972 140.638Z'],
  ],
  [
    ['#FF3A00', 'M12.0304 50.292L17.0136 42.7631L21.9969 50.2919L17.0137 57.8208L12.0304 50.292Z'],
    ['#00BFFF', 'M56.8802 118.051L61.8634 110.522C64.6156 114.68 64.6156 121.422 61.8635 125.58L56.8802 118.051Z'],
    ['#AD54FF', 'M17.0141 102.994C14.2619 98.8359 14.2619 92.0943 17.014 87.9362L21.9973 95.4651L17.0141 102.994Z'],
    ['#FF3A00', 'M56.8794 27.705L61.8625 20.1761L66.8459 27.7049L61.8627 35.2338L56.8794 27.705Z'],
    ['#FF3A00', 'M86.7792 72.8779L91.7624 65.349C94.5146 69.507 94.5147 76.2486 91.7625 80.4067L86.7792 72.8779Z'],
  ],
];

function DrawnLogo({ size }: { size: number }) {
  const reduce = useReducedMotion();
  const per = 1.5 / STRANDS.length;
  return (
    <motion.svg
      className={s.drawnLogo}
      width={size * (94 / 145)}
      height={size}
      viewBox="-2 -2 98 149"
      aria-label="CampusLife"
      role="img"
      animate={reduce ? undefined : { scale: [1, 1.035, 1] }}
      transition={{ delay: 2.2, duration: 3.2, repeat: Infinity, ease: 'easeInOut' }}
    >
      {STRANDS.map((g, gi) =>
        g.map(([c, d], i) => (
          <motion.path
            key={`${gi}-${i}`}
            d={d}
            stroke={c}
            strokeWidth={1.4}
            strokeLinejoin="round"
            initial={reduce ? { pathLength: 1, fillOpacity: 1, opacity: 0 } : { pathLength: 0, fillOpacity: 0 }}
            animate={{ pathLength: 1, fillOpacity: 1, opacity: 1 }}
            fill={c}
            transition={{
              pathLength: { delay: 0.2 + gi * per, duration: per * 1.6, ease: [0.65, 0, 0.35, 1] },
              fillOpacity: { delay: 0.2 + gi * per + per * 1.2, duration: 0.5 },
              opacity: { duration: 0.4 },
            }}
          />
        )),
      )}
    </motion.svg>
  );
}

export function CtaScene() {
  const u = useU();
  const [burst, setBurst] = useState(false);
  useEffect(() => {
    const id = window.setTimeout(() => setBurst(true), 1700);
    return () => window.clearTimeout(id);
  }, []);
  const appear = (d: number) => ({ initial: { opacity: 0, y: 18 }, animate: { opacity: 1, y: 0 }, transition: { delay: d, duration: 0.45, ease: EASE } });
  return (
    <div className={s.cta}>
      {burst && (
        <div className={s.confetti}>
          <Confetti count={220} duration={4200} origin={0.25} />
        </div>
      )}
      <div className={s.ctaMain}>
        <div className={s.ctaLeft}>
          <DrawnLogo size={300 * u} />
          <motion.h1 {...appear(1.9)}>Your vote? Consider it registered.</motion.h1>
          <motion.p {...appear(2.15)}>
            Vote for <b>Team Leaders</b> and try CampusLife yourself.
          </motion.p>
        </div>
        <motion.div className={s.ctaRight} {...appear(2.4)}>
          <QR value={QR_URL} size={Math.round(330 * u)} />
          <strong>Scan to try it</strong>
          <span className={s.url}>tjl5.github.io/campuslife</span>
        </motion.div>
      </div>
      <motion.div className={s.ctaFoot} {...appear(2.6)}>
        <div className={s.leaders}>
          <img src={leadersCard} alt="" className={s.leadersCard} />
          <span>Team Leaders</span>
        </div>
        <Credit />
      </motion.div>
    </div>
  );
}
