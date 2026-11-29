import { AnimatePresence, motion, PanInfo, useDragControls } from 'motion/react';
import QRCode from 'qrcode';
import { CSSProperties, ReactNode, useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { coverOf, thumbOf, topicInfo, CLEvent } from '../data';
import { useViewport } from '../app/nav';
import { Icon } from './Icon';
import { t } from '../lib/i18n';
import type { Tag as TagT } from '../lib/events';
import s from './kit.module.css';

/* ---------- buttons ---------- */
type BtnVariant = 'primary' | 'secondary' | 'danger' | 'plain' | 'tinted' | 'success' | 'outline';
export function Button({ children, variant = 'primary', onClick, disabled, full, size = 'md', icon, style, className, type = 'button', loading, ...rest }: {
  children?: ReactNode;
  variant?: BtnVariant;
  onClick?: () => void;
  disabled?: boolean;
  full?: boolean;
  size?: 'sm' | 'md' | 'lg';
  icon?: string;
  style?: CSSProperties;
  className?: string;
  type?: 'button' | 'submit';
  loading?: boolean;
  [k: string]: any;
}) {
  return (
    <button
      type={type}
      className={`${s.btn} ${s['btn_' + variant]} ${s['btn_' + size]} ${full ? s.full : ''} ${variant === 'secondary' ? 'glass' : ''} ${className ?? ''}`}
      onClick={onClick}
      disabled={disabled || loading}
      style={style}
      {...rest}
    >
      {loading ? <span className={s.spinner} /> : icon ? <Icon name={icon} size={18} /> : null}
      {children}
    </button>
  );
}
export function CircleButton({ icon, label, onClick, active, size = 44, children, className, ...rest }: {
  icon?: string;
  label: string;
  onClick?: () => void;
  active?: boolean;
  size?: number;
  children?: ReactNode;
  className?: string;
  [k: string]: any;
}) {
  return (
    <button className={`${s.circle} glass ${className ?? ''}`} style={{ width: size, height: size }} aria-label={label} onClick={onClick} aria-pressed={active} {...rest}>
      {children ?? <Icon name={icon!} size={size * 0.48} fill={active && icon === 'bookmark' ? 'currentColor' : 'none'} />}
    </button>
  );
}
export function BackButton({ onClick, label = 'Back' }: { onClick: () => void; label?: string }) {
  return <CircleButton icon="back" label={t(label)} onClick={onClick} className={s.flipRtl} />;
}

/* ---------- chips & tags ---------- */
export function Chip({ children, selected, onClick, onRemove, dropdown, color, icon, className, size, ...rest }: {
  children: ReactNode;
  selected?: boolean;
  onClick?: () => void;
  onRemove?: () => void;
  dropdown?: boolean;
  color?: string;
  icon?: ReactNode;
  className?: string;
  size?: 'sm' | 'lg';
  [k: string]: any;
}) {
  return (
    <button
      className={`${s.chip} ${selected ? s.chipOn : 'glass'} ${size === 'sm' ? s.chipSm : size === 'lg' ? s.chipLg : ''} ${className ?? ''}`}
      onClick={onRemove && !onClick ? onRemove : onClick}
      aria-pressed={onRemove ? undefined : !!selected}
      {...rest}
    >
      {color && <span className={s.dot} style={{ background: color }} />}
      {icon}
      <span>{children}</span>
      {dropdown && <Icon name="chevronDown" size={14} stroke={2.6} />}
      {onRemove && <Icon name="close" size={14} stroke={2.6} />}
    </button>
  );
}

/** Horizontal scroller that fades only the edges that have hidden content. */
export function HScroll({ children, className, gap = 8, padding = 16, style, snap, onScroll, innerRef }: {
  children: ReactNode;
  className?: string;
  gap?: number;
  padding?: number;
  style?: CSSProperties;
  snap?: boolean;
  onScroll?: (el: HTMLDivElement) => void;
  innerRef?: (el: HTMLDivElement | null) => void;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState<'none' | 'end' | 'both' | 'start'>('none');
  const update = useCallback(() => {
    const el = ref.current;
    if (!el) return;
    const max = el.scrollWidth - el.clientWidth;
    const x = Math.abs(el.scrollLeft);
    const rtl = getComputedStyle(el).direction === 'rtl';
    const atStart = x <= 2;
    const atEnd = x >= max - 2;
    let f: typeof fade = max <= 2 ? 'none' : atStart ? 'end' : atEnd ? 'start' : 'both';
    if (rtl && f === 'end') f = 'end';
    setFade(f);
  }, []);
  useLayoutEffect(() => {
    const el0 = ref.current;
    const sel = el0?.querySelector('[aria-pressed="true"]') as HTMLElement | null;
    if (el0 && sel && sel.offsetLeft + sel.offsetWidth > el0.clientWidth) el0.scrollLeft = sel.offsetLeft - padding;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  useLayoutEffect(() => {
    update();
    const el = ref.current;
    if (!el) return;
    const ro = new ResizeObserver(update);
    ro.observe(el);
    if (el.firstElementChild) ro.observe(el.firstElementChild);
    return () => ro.disconnect();
  }, [update, children]);
  return (
    <div
      ref={(el) => {
        (ref as any).current = el;
        innerRef?.(el);
      }}
      className={`${s.hscroll} ${s['fade_' + fade]} ${snap ? s.snap : ''} ${className ?? ''}`}
      style={{ gap, paddingInline: padding, scrollPaddingInline: padding, ...style }}
      onScroll={(e) => {
        update();
        onScroll?.(e.currentTarget);
      }}
    >
      {children}
    </div>
  );
}

export function Tag({ tag, children, tone }: { tag?: TagT; children?: ReactNode; tone?: TagT['tone'] }) {
  const tn = tag?.tone ?? tone ?? 'grey';
  return <span className={`${s.tag} ${s['tag_' + tn]}`}>{tag ? t(tag.text) : children}</span>;
}
export function TopicTag({ topic }: { topic: CLEvent['topic'] }) {
  const ti = topicInfo(topic);
  return (
    <span className={s.topicTag}>
      <span className={s.dot} style={{ background: ti.color }} />
      {t(ti.short)}
    </span>
  );
}

/* ---------- controls ---------- */
export function Toggle({ on, onChange, label, disabled }: { on: boolean; onChange: (v: boolean) => void; label: string; disabled?: boolean }) {
  return (
    <button role="switch" aria-checked={on} aria-label={label} disabled={disabled} className={`${s.toggle} ${on ? s.toggleOn : ''}`} onClick={() => onChange(!on)}>
      <span className={s.knob} />
    </button>
  );
}
export function Checkbox({ checked, onChange, children, invalid }: { checked: boolean; onChange: (v: boolean) => void; children: ReactNode; invalid?: boolean }) {
  return (
    <label className={`${s.checkRow} ${invalid ? s.invalid : ''}`}>
      <button role="checkbox" aria-checked={checked} className={`${s.check} ${checked ? s.checkOn : ''}`} onClick={() => onChange(!checked)} type="button">
        {checked && <Icon name="check" size={18} stroke={3} />}
      </button>
      <span onClick={() => onChange(!checked)}>{children}</span>
    </label>
  );
}
export function Segmented<T extends string>({ options, value, onChange, label, small }: {
  options: { id: T; label: ReactNode }[];
  value: T;
  onChange: (v: T) => void;
  label: string;
  small?: boolean;
}) {
  return (
    <div className={`${s.seg} ${small ? s.segSm : ''}`} role="radiogroup" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} role="radio" aria-checked={value === o.id} className={`${s.segBtn} ${value === o.id ? s.segOn : ''}`} onClick={() => onChange(o.id)}>
          {o.label}
        </button>
      ))}
    </div>
  );
}
export function Stars({ value, onChange, size = 40, label = 'Rating', gap = 8 }: { value: number; onChange?: (v: number) => void; size?: number; label?: string; gap?: number }) {
  return (
    <div className={s.stars} role={onChange ? 'radiogroup' : 'img'} aria-label={onChange ? label : `${value} of 5 stars`} style={{ gap }}>
      {[1, 2, 3, 4, 5].map((i) =>
        onChange ? (
          <motion.button key={i} whileTap={{ scale: 0.85 }} role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? 's' : ''}`} onClick={() => onChange(i)} className={s.starBtn}>
            <StarShape size={size} filled={i <= value} />
          </motion.button>
        ) : (
          <StarShape key={i} size={size} filled={i <= value} />
        ),
      )}
    </div>
  );
}
function StarShape({ size, filled }: { size: number; filled: boolean }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden>
      <path
        d="M12 2.8l2.75 5.6 6.15.9-4.45 4.33 1.05 6.12L12 16.85l-5.5 2.9 1.05-6.12L3.1 9.3l6.15-.9z"
        fill={filled ? '#FF9500' : 'none'}
        stroke={filled ? '#FF9500' : 'var(--text3)'}
        strokeWidth="1.6"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function TextField({ label, value, onChange, placeholder, error, hint, type = 'text', maxLength, multiline, inputMode, right, autoFocus, rows = 3, id, onBlur, onFocus, readOnly }: {
  label?: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  error?: string | null;
  hint?: string;
  type?: string;
  maxLength?: number;
  multiline?: boolean;
  inputMode?: 'text' | 'tel' | 'numeric' | 'email';
  right?: ReactNode;
  autoFocus?: boolean;
  rows?: number;
  id?: string;
  onBlur?: () => void;
  onFocus?: () => void;
  readOnly?: boolean;
}) {
  const fid = id ?? 'f' + (label ?? placeholder ?? '').replace(/\W/g, '');
  return (
    <div className={s.field}>
      {label && (
        <label className={s.fieldLabel} htmlFor={fid}>
          {label}
          {maxLength && <span className={s.counter}>{value.length}/{maxLength}</span>}
        </label>
      )}
      <div className={`${s.inputWrap} ${error ? s.inputErr : ''}`}>
        {multiline ? (
          <textarea id={fid} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={maxLength} rows={rows} onBlur={onBlur} autoFocus={autoFocus} aria-invalid={!!error} readOnly={readOnly} />
        ) : (
          <input id={fid} type={type} value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} maxLength={maxLength} inputMode={inputMode} onBlur={onBlur} onFocus={onFocus} autoFocus={autoFocus} aria-invalid={!!error} readOnly={readOnly} />
        )}
        {right}
      </div>
      {error ? (
        <div className={s.fieldError} role="alert">
          <Icon name="warning" size={15} stroke={2.4} /> {error}
        </div>
      ) : hint ? (
        <div className={s.fieldHint}>{hint}</div>
      ) : null}
    </div>
  );
}

/* ---------- lists ---------- */
export function SectionHeader({ title, sub, action, onAction, className }: { title: string; sub?: string; action?: string; onAction?: () => void; className?: string }) {
  return (
    <div className={`${s.sectionHead} ${className ?? ''}`}>
      <div>
        <h2>{title}</h2>
        {sub && <p>{sub}</p>}
      </div>
      {action && (
        <button className={s.sectionAction} onClick={onAction}>
          {action}
        </button>
      )}
    </div>
  );
}
export function GroupLabel({ children }: { children: ReactNode }) {
  return <div className={s.groupLabel}>{children}</div>;
}
export function Group({ children, label, footer, className }: { children: ReactNode; label?: ReactNode; footer?: ReactNode; className?: string }) {
  return (
    <div className={`${s.groupWrap} ${className ?? ''}`}>
      {label && <GroupLabel>{label}</GroupLabel>}
      <div className={s.group}>{children}</div>
      {footer && <div className={s.groupFoot}>{footer}</div>}
    </div>
  );
}
export function Row({ label, value, onClick, chevron, right, icon, danger, sub, disabled }: {
  label: ReactNode;
  value?: ReactNode;
  onClick?: () => void;
  chevron?: boolean;
  right?: ReactNode;
  icon?: ReactNode;
  danger?: boolean;
  sub?: ReactNode;
  disabled?: boolean;
}) {
  const Tag = onClick ? 'button' : 'div';
  return (
    <Tag className={`${s.row} ${danger ? s.rowDanger : ''}`} onClick={onClick} disabled={disabled as any}>
      {icon && <span className={s.rowIcon}>{icon}</span>}
      <span className={s.rowMain}>
        <span className={s.rowLabel}>{label}</span>
        {sub && <span className={s.rowSub}>{sub}</span>}
      </span>
      {value != null && <span className={s.rowValue}>{value}</span>}
      {right}
      {(chevron ?? !!onClick) && !right && !danger && <Icon name="forward" size={18} className={`${s.rowChevron} ${s.flipRtl}`} />}
    </Tag>
  );
}

export function Skeleton({ w = '100%', h = 16, r = 8, style }: { w?: number | string; h?: number; r?: number; style?: CSSProperties }) {
  return <div className="skeleton" style={{ width: w, height: h, borderRadius: r, ...style }} />;
}
export function SlimSkeleton() {
  return (
    <div className={s.slimCard} aria-hidden>
      <Skeleton w={72} h={72} r={16} />
      <div style={{ flex: 1, display: 'grid', gap: 8 }}>
        <Skeleton w="75%" h={16} />
        <Skeleton w="50%" h={13} />
        <Skeleton w="40%" h={13} />
      </div>
    </div>
  );
}
export function EmptyState({ emoji, title, text, action, onAction, children }: { emoji?: string; title: string; text?: string; action?: string; onAction?: () => void; children?: ReactNode }) {
  return (
    <div className={s.empty}>
      {emoji && <div className={s.emptyEmoji}>{emoji}</div>}
      <h3>{title}</h3>
      {text && <p>{text}</p>}
      {action && (
        <Button variant="primary" onClick={onAction}>
          {action}
        </Button>
      )}
      {children}
    </div>
  );
}
export function ErrorState({ onRetry, what = 'events' }: { onRetry: () => void; what?: string }) {
  return (
    <div className={s.empty}>
      <div className={s.emptyEmoji}>📡</div>
      <h3>Couldn't load {what}</h3>
      <p>Check your connection and try again.</p>
      <Button variant="secondary" onClick={onRetry}>
        Retry
      </Button>
    </div>
  );
}
export function OfflineBanner() {
  return <div className={s.offline}>You're offline. Showing saved info.</div>;
}

/* ---------- event media ---------- */
export function EventThumb({ e, size = 72, radius = 16 }: { e: CLEvent; size?: number; radius?: number }) {
  const th = thumbOf(e.id);
  const ti = topicInfo(e.topic);
  return (
    <span className={s.thumb} style={{ width: size, height: size, borderRadius: radius }}>
      {th.webp || th.jpg ? (
        <picture>
          {th.webp && <source srcSet={th.webp} type="image/webp" />}
          <img src={th.jpg ?? th.webp} alt="" loading="lazy" draggable={false} />
        </picture>
      ) : (
        <span className={s.fallback} style={{ background: `linear-gradient(135deg, ${ti.color}, #00000055)` }}>
          {ti.emoji}
        </span>
      )}
    </span>
  );
}
export function EventCover({ e, radius = 0, className, style }: { e: CLEvent; radius?: number; className?: string; style?: CSSProperties }) {
  const c = coverOf(e.id);
  const ti = topicInfo(e.topic);
  return (
    <span className={`${s.cover} ${className ?? ''}`} style={{ borderRadius: radius, ...style }}>
      {c.webp || c.jpg ? (
        <picture>
          {c.webp && <source srcSet={c.webp} type="image/webp" />}
          <img src={c.jpg ?? c.webp} alt={e.title} loading="lazy" draggable={false} />
        </picture>
      ) : (
        <span className={s.fallback} style={{ background: `linear-gradient(135deg, ${ti.color}, #00000066)`, fontSize: 64 }}>
          {ti.emoji}
        </span>
      )}
    </span>
  );
}

/* ---------- QR ---------- */
export function QR({ value, size = 200 }: { value: string; size?: number }) {
  const [svg, setSvg] = useState('');
  useEffect(() => {
    let alive = true;
    QRCode.toString(value, { type: 'svg', margin: 0, errorCorrectionLevel: 'M', color: { dark: '#000000', light: '#ffffff' } })
      .then((x) => alive && setSvg(x))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, [value]);
  return (
    <div className={s.qr} style={{ width: size + 40, height: size + 40 }} role="img" aria-label="Ticket QR code">
      <div style={{ width: size, height: size }} dangerouslySetInnerHTML={{ __html: svg }} />
    </div>
  );
}

/* ---------- sheet / modal ---------- */
export function Sheet({ onClose, children, title, height = 'auto', footer, label, left, right, noHandle, className }: {
  onClose: () => void;
  children: ReactNode;
  title?: ReactNode;
  height?: 'auto' | '90%' | 'full';
  footer?: ReactNode;
  label?: string;
  left?: ReactNode;
  right?: ReactNode;
  noHandle?: boolean;
  className?: string;
}) {
  const vp = useViewport();
  const controls = useDragControls();
  const modal = vp.mode !== 'phone';
  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose();
  };
  useEffect(() => {
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [onClose]);
  return (
    <div className={s.sheetRoot} role="dialog" aria-modal="true" aria-label={label ?? (typeof title === 'string' ? title : 'Sheet')}>
      <motion.div className={s.scrim} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      {modal ? (
        <motion.div
          className={`${s.modal} ${className ?? ''}`}
          style={{ maxHeight: height === 'auto' ? '86%' : '90%', height: height === 'auto' ? undefined : '86%' }}
          initial={{ opacity: 0, scale: 0.94, y: 20 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          exit={{ opacity: 0, scale: 0.96, y: 10 }}
        >
          <SheetInner title={title} left={left} right={right ?? <CircleButton icon="close" label="Close" size={36} onClick={onClose} />} footer={footer}>
            {children}
          </SheetInner>
        </motion.div>
      ) : (
        <motion.div
          className={`${s.sheet} ${className ?? ''}`}
          style={{ height: height === 'auto' ? undefined : height === 'full' ? 'calc(100% - var(--safe-top))' : '90%' }}
          initial={{ y: '100%' }}
          animate={{ y: 0 }}
          exit={{ y: '100%' }}
          drag="y"
          dragListener={false}
          dragControls={controls}
          dragConstraints={{ top: 0, bottom: 0 }}
          dragElastic={{ top: 0, bottom: 0.9 }}
          onDragEnd={onDragEnd}
        >
          {!noHandle && (
            <div className={s.grabber} onPointerDown={(e) => controls.start(e)} style={{ touchAction: 'none' }}>
              <span />
            </div>
          )}
          <SheetInner title={title} left={left} right={right} footer={footer} onHeaderPointer={(e) => controls.start(e)}>
            {children}
          </SheetInner>
        </motion.div>
      )}
    </div>
  );
}
function SheetInner({ title, left, right, children, footer, onHeaderPointer }: { title?: ReactNode; left?: ReactNode; right?: ReactNode; children: ReactNode; footer?: ReactNode; onHeaderPointer?: (e: React.PointerEvent) => void }) {
  return (
    <>
      {(title || left || right) && (
        <div className={s.sheetHead} onPointerDown={onHeaderPointer} style={{ touchAction: onHeaderPointer ? 'none' : undefined }}>
          <div className={s.sheetSide}>{left}</div>
          <h2 className={s.sheetTitle}>{title}</h2>
          <div className={`${s.sheetSide} ${s.sheetSideR}`}>{right}</div>
        </div>
      )}
      <div className={s.sheetBody}>{children}</div>
      {footer && <div className={s.sheetFoot}>{footer}</div>}
    </>
  );
}

/** Dialog (centered alert) used for S6 and confirmations. */
export function Dialog({ title, text, children, onClose }: { title: string; text?: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className={s.sheetRoot} role="alertdialog" aria-modal="true" aria-label={title}>
      <motion.div className={s.scrim} onClick={onClose} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} />
      <motion.div className={s.dialog} initial={{ opacity: 0, scale: 1.08 }} animate={{ opacity: 1, scale: 1 }} exit={{ opacity: 0, scale: 0.96 }}>
        <h2>{title}</h2>
        {text && <p>{text}</p>}
        <div className={s.dialogActions}>{children}</div>
      </motion.div>
    </div>
  );
}

/** Small popover menu anchored under a button. */
export function Menu({ open, onClose, children, align = 'end', style }: { open: boolean; onClose: () => void; children: ReactNode; align?: 'start' | 'end'; style?: CSSProperties }) {
  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  }, [open, onClose]);
  return (
    <AnimatePresence>
      {open && (
        <>
          <div className={s.menuCatcher} onClick={onClose} />
          <motion.div
            className={`${s.menu} glass ${align === 'start' ? s.menuStart : ''}`}
            role="menu"
            style={style}
            initial={{ opacity: 0, scale: 0.92, y: -6 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95 }}
            transition={{ duration: 0.16 }}
          >
            {children}
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
}
export function MenuItem({ children, onClick, selected, danger, icon }: { children: ReactNode; onClick: () => void; selected?: boolean; danger?: boolean; icon?: string }) {
  return (
    <button role="menuitemradio" aria-checked={selected} className={`${s.menuItem} ${danger ? s.rowDanger : ''}`} onClick={onClick}>
      <span className={s.menuCheck}>{selected && <Icon name="check" size={16} stroke={2.6} />}</span>
      <span style={{ flex: 1 }}>{children}</span>
      {icon && <Icon name={icon} size={18} />}
    </button>
  );
}

export { s as kit };
