import { useStore } from '../store/store';
import { student } from '../data';
import s from './kit.module.css';

const PRESENCE: Record<string, string> = { online: '#34C759', away: '#FFCC00', dnd: '#FF3B30', invisible: '#8E8E93' };

export function initials(name: string) {
  return name
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0])
    .join('')
    .toUpperCase();
}
const GRADS = [
  'linear-gradient(135deg,#AD54FF,#00BFFF)',
  'linear-gradient(135deg,#FF3A00,#FF52D9)',
  'linear-gradient(135deg,#00D37C,#00BFFF)',
  'linear-gradient(135deg,#FF52D9,#AD54FF)',
  'linear-gradient(135deg,#FFB800,#FF3A00)',
  'linear-gradient(135deg,#00BFFF,#00D37C)',
];
export function gradFor(name: string) {
  let h = 0;
  for (const c of name) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return GRADS[h % GRADS.length];
}

/** The signed-in student's avatar (photo or initials), or another person's with `name`. */
export function Avatar({ size = 36, ring = false, presence, name, photo, emoji }: {
  size?: number;
  ring?: boolean;
  presence?: string | boolean;
  name?: string;
  photo?: string | null;
  emoji?: string;
}) {
  const { state } = useStore();
  const me = !name;
  const nm = name ?? student.name;
  const ph = me ? state.profile.photo : photo;
  const pres = presence === true ? state.profile.status.presence : presence || null;
  return (
    <span
      className={`${s.avatar} ${ring ? s.avatarRing : ''}`}
      style={{ width: size, height: size, fontSize: size * 0.36, background: ph ? undefined : me ? GRADS[0] : gradFor(nm) }}
      aria-hidden
    >
      {ph ? <img src={ph} alt="" /> : emoji ? <span style={{ fontSize: size * 0.5 }}>{emoji}</span> : initials(nm)}
      {pres && <span className={s.presence} style={{ background: PRESENCE[pres] ?? PRESENCE.online, width: size * 0.28, height: size * 0.28 }} />}
    </span>
  );
}
