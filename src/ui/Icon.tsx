import { CSSProperties } from 'react';

const navUrls = import.meta.glob('../../assets/icons/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const navIcon = (name: string, active: boolean) => navUrls[`../../assets/icons/${name}-${active ? 'active' : 'inactive'}.svg`];

const logoUrls = import.meta.glob('../../assets/logo/*.svg', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
export const logoUrl = (name: 'logo-full-light' | 'logo-full-dark' | 'logo-symbol') => logoUrls[`../../assets/logo/${name}.svg`];

/** Stroke icons (24 × 24 grid, 2 px). */
const P: Record<string, string> = {
  back: 'M15 5l-7 7 7 7',
  forward: 'M9 5l7 7-7 7',
  chevronDown: 'M6 9l6 6 6-6',
  chevronUp: 'M6 15l6-6 6 6',
  close: 'M6 6l12 12M18 6L6 18',
  check: 'M5 12.5l4.5 4.5L19 7.5',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  share: 'M12 15V3M7.5 7.5L12 3l4.5 4.5M5 12v7a2 2 0 002 2h10a2 2 0 002-2v-7',
  shareUp: 'M12 19V5M5 12l7-7 7 7',
  bookmark: 'M6 4h12v17l-6-4.5L6 21z',
  calendar: 'M4 6.5A1.5 1.5 0 015.5 5h13A1.5 1.5 0 0120 6.5V19a1.5 1.5 0 01-1.5 1.5h-13A1.5 1.5 0 014 19zM4 10h16M8.5 3v4M15.5 3v4',
  pin: 'M12 21s-7-6.2-7-11.5a7 7 0 0114 0C19 14.8 12 21 12 21zM12 12.2a2.6 2.6 0 100-5.2 2.6 2.6 0 000 5.2z',
  building: 'M5 21V9.5L12 4l7 5.5V21M9.5 21v-5a2.5 2.5 0 015 0v5M3 21h18',
  people: 'M9 11a3.5 3.5 0 100-7 3.5 3.5 0 000 7zM2.5 20a6.5 6.5 0 0113 0M16 4.5a3.5 3.5 0 010 6.5M18 14a5.5 5.5 0 013.5 6',
  search: 'M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15zM16 16l5 5',
  filter: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 9.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5zM9 19.5a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  lock: 'M6.5 10.5h11a1.5 1.5 0 011.5 1.5v7.5a1.5 1.5 0 01-1.5 1.5h-11A1.5 1.5 0 015 19.5V12a1.5 1.5 0 011.5-1.5zM8 10.5V7.5a4 4 0 018 0v3',
  star: 'M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.3-4.1 5.9-.9z',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 11v5.5M12 7.5v.5',
  warning: 'M12 4l9 16H3zM12 10v4.5M12 17.5v.5',
  bell: 'M6 16V11a6 6 0 0112 0v5l1.5 2h-15zM10 20.5a2 2 0 004 0',
  gear: 'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 13.5l1.6 1.2-2 3.4-1.9-.7a7.5 7.5 0 01-2.2 1.3L14.5 21h-4l-.4-2.3a7.5 7.5 0 01-2.2-1.3l-1.9.7-2-3.4 1.6-1.2a7.6 7.6 0 010-3L4 9.3l2-3.4 1.9.7a7.5 7.5 0 012.2-1.3L10.5 3h4l.4 2.3a7.5 7.5 0 012.2 1.3l1.9-.7 2 3.4-1.6 1.2a7.6 7.6 0 010 3z',
  sparkle: 'M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8zM19 16l.7 1.8 1.8.7-1.8.7L19 21l-.7-1.8-1.8-.7 1.8-.7z',
  grid: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z',
  list: 'M8 6h12M8 12h12M8 18h12M4 6h.01M4 12h.01M4 18h.01',
  cards: 'M4 4h16v9H4zM4 16h16M4 20h10',
  gallery: 'M4 4h7v9H4zM13 4h7v6h-7zM13 12h7v8h-7zM4 15h7v5H4z',
  compact: 'M4 4h4v4H4zM10 4h4v4h-4zM16 4h4v4h-4zM4 10h4v4H4zM10 10h4v4h-4zM16 10h4v4h-4z',
  trash: 'M4 7h16M9 7V4.5h6V7M6 7l1 13h10l1-13',
  send: 'M4 12l16-8-6 16-2.5-6.5z',
  paperclip: 'M20 11.5l-8 8a5 5 0 01-7-7l8.5-8.5a3.3 3.3 0 014.7 4.7L9.7 17a1.7 1.7 0 01-2.4-2.4L15 7',
  camera: 'M4 8h3l2-3h6l2 3h3v11H4zM12 16.5a3.5 3.5 0 100-7 3.5 3.5 0 000 7z',
  image: 'M4 5h16v14H4zM4 16l5-5 4 4 2.5-2.5L20 17M15.5 9.5a1.5 1.5 0 100-3 1.5 1.5 0 000 3z',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12zM12 15a3 3 0 100-6 3 3 0 000 6z',
  eyeOff: 'M3 3l18 18M10.6 5.1A10 10 0 0112 5c6.4 0 10 7 10 7a17 17 0 01-3 3.9M6.6 6.6C3.7 8.4 2 12 2 12s3.6 7 10 7a9.6 9.6 0 004.8-1.3M9.9 9.9a3 3 0 004.2 4.2',
  download: 'M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19h14',
  pencil: 'M4 20h4L19 9l-4-4L4 16zM13.5 6.5l4 4',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  ticket: 'M4 7a2 2 0 012-2h12a2 2 0 012 2v2.5a2.5 2.5 0 000 5V17a2 2 0 01-2 2H6a2 2 0 01-2-2v-2.5a2.5 2.5 0 000-5zM14 5v14',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3 12h18M12 3c2.5 2.5 3.8 5.5 3.8 9s-1.3 6.5-3.8 9c-2.5-2.5-3.8-5.5-3.8-9S9.5 5.5 12 3z',
  moon: 'M20 14.5A8 8 0 019.5 4 8 8 0 1020 14.5z',
  sun: 'M12 16a4 4 0 100-8 4 4 0 000 8zM12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4',
  shield: 'M12 3l7.5 3v6c0 4.5-3.2 7.8-7.5 9-4.3-1.2-7.5-4.5-7.5-9V6z',
  help: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.5 9.5a2.5 2.5 0 114 2c-.9.6-1.5 1.1-1.5 2.5M12 17v.5',
  logout: 'M15 4h3.5A1.5 1.5 0 0120 5.5v13a1.5 1.5 0 01-1.5 1.5H15M10 16.5L5.5 12 10 7.5M5.5 12H16',
  mail: 'M4 6h16v12H4zM4 7l8 6 8-6',
  key: 'M14.5 13a4.5 4.5 0 10-4.3-3.2L4 16v4h4v-2h2v-2h2l1.2-1.2A4.5 4.5 0 0014.5 13z',
  link: 'M10 14a4 4 0 005.7 0l3-3a4 4 0 00-5.7-5.7l-1 1M14 10a4 4 0 00-5.7 0l-3 3a4 4 0 005.7 5.7l1-1',
  chat: 'M5 5h14a1 1 0 011 1v10a1 1 0 01-1 1H9l-4 3.5V17H5a1 1 0 01-1-1V6a1 1 0 011-1z',
  hash: 'M9 4L7 20M17 4l-2 16M4 9h16M3.5 15h16',
  pinned: 'M15 4l5 5-3 1.5-3.5 3.5.5 4.5-1.5 1.5-4-4L4 20M9.5 10.5L14 6',
  flag: 'M5 21V4M5 4h11l-2 4 2 4H5',
  block: 'M12 21a9 9 0 100-18 9 9 0 000 18zM5.6 5.6l12.8 12.8',
  rotate: 'M4 12a8 8 0 0113.7-5.7L20 8.5M20 4v4.5h-4.5M20 12a8 8 0 01-13.7 5.7L4 15.5M4 20v-4.5h4.5',
  trophy: 'M8 4h8v5a4 4 0 01-8 0zM8 6H4.5a3 3 0 003.5 4M16 6h3.5a3 3 0 01-3.5 4M12 13v4M8.5 20h7M10 17h4',
  arrowUp: 'M12 19V5M6 11l6-6 6 6',
  arrowDown: 'M12 5v14M6 13l6 6 6-6',
  dash: 'M7 12h10',
  qr: 'M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 14h2v2h-2zM14 18h2v2h-2zM18 18h2v2h-2zM16 16h2v2h-2z',
  heart: 'M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7a4.3 4.3 0 017.5 3c0 5.4-7.5 10-7.5 10z',
  bus: 'M5 17V6a2 2 0 012-2h10a2 2 0 012 2v11M5 17h14M5 12h14M7.5 20v-3M16.5 20v-3M8 14.5h.01M16 14.5h.01',
  food: 'M7 3v8M5 3v4a2 2 0 004 0V3M7 11v10M16 3c-2 1.5-2.5 4-2.5 7H17V3zM17 10v11',
  award: 'M12 15a6 6 0 100-12 6 6 0 000 12zM8.5 13.5L7 21l5-2.5 5 2.5-1.5-7.5',
  hand: 'M8 13V6a1.5 1.5 0 013 0v5V4.5a1.5 1.5 0 013 0V11V6a1.5 1.5 0 013 0v8a7 7 0 01-7 7 6 6 0 01-5-2.7L3.5 14a1.5 1.5 0 012.5-1.7z',
};

export function Icon({ name, size = 22, stroke = 2, color = 'currentColor', fill = 'none', style, className, label }: {
  name: keyof typeof P | string;
  size?: number;
  stroke?: number;
  color?: string;
  fill?: string;
  style?: CSSProperties;
  className?: string;
  label?: string;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
      stroke={color}
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ flexShrink: 0, ...style }}
      className={className}
      aria-hidden={label ? undefined : true}
      aria-label={label}
      role={label ? 'img' : undefined}
    >
      <path d={P[name] ?? P.info} />
    </svg>
  );
}

/** The woven CampusLife symbol, optionally animated (strands draw in one after another). */
export function LogoSymbol({ size = 48, animate = false, weave = false }: { size?: number; animate?: boolean; weave?: boolean }) {
  const cls = animate ? 'logo-draw' : weave ? 'logo-weave' : '';
  return (
    <svg width={size * (94 / 145)} height={size} viewBox="0 0 94 145" className={cls} aria-label="CampusLife" role="img">
      <g className="s1"><path d="M41.9294 5.1186C44.6816 0.9605 49.1437 0.960463 51.8959 5.11851L2.0642 80.4075C-0.68801 76.2495 -0.688074 69.5079 2.06406 65.3498L41.9294 5.1186Z" fill="#FF3A00" /><path d="M91.7624 65.349C94.5146 69.507 94.5147 76.2486 91.7625 80.4067L41.9294 5.1186C44.6816 0.9605 49.1437 0.960463 51.8959 5.11851L91.7624 65.349Z" fill="#FF3A00" /></g>
      <g className="s2"><path d="M61.8625 20.1761L66.8459 27.7049L17.0141 102.994L12.0308 95.4651L61.8625 20.1761Z" fill="#AD54FF" /><path d="M81.7962 95.4645L76.813 102.993L31.9632 35.2341C29.211 31.0761 29.211 24.3345 31.9631 20.1764L81.7962 95.4645Z" fill="#AD54FF" /></g>
      <g className="s3"><path d="M76.8125 42.7626C79.5647 46.9206 79.5647 53.6622 76.8126 57.8203L31.9641 125.58L26.9807 118.052L76.8125 42.7626Z" fill="#00BFFF" /><path d="M66.8467 118.051L61.8635 125.58L12.0304 50.292L17.0136 42.7631L66.8467 118.051Z" fill="#00BFFF" /></g>
      <g className="s4"><path d="M91.7624 65.349C94.5146 69.507 94.5147 76.2486 91.7625 80.4067L51.8972 140.638C49.145 144.796 44.6829 144.796 41.9307 140.638L91.7624 65.349Z" fill="#00D37C" /><path d="M51.8972 140.638C49.145 144.796 44.6829 144.796 41.9307 140.638L2.0642 80.4075C-0.68801 76.2495 -0.688074 69.5079 2.06406 65.3498L51.8972 140.638Z" fill="#00D37C" /></g>
      <g className="s5"><path d="M12.0304 50.292L17.0136 42.7631L21.9969 50.2919L17.0137 57.8208L12.0304 50.292Z" fill="#FF3A00" /><path d="M56.8802 118.051L61.8634 110.522C64.6156 114.68 64.6156 121.422 61.8635 125.58L56.8802 118.051Z" fill="#00BFFF" /><path d="M17.0141 102.994C14.2619 98.8359 14.2619 92.0943 17.014 87.9362L21.9973 95.4651L17.0141 102.994Z" fill="#AD54FF" /><path d="M56.8794 27.705L61.8625 20.1761L66.8459 27.7049L61.8627 35.2338L56.8794 27.705Z" fill="#FF3A00" /><path d="M86.7792 72.8779L91.7624 65.349C94.5146 69.507 94.5147 76.2486 91.7625 80.4067L86.7792 72.8779Z" fill="#FF3A00" /></g>
    </svg>
  );
}
