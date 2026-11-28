import { useStore } from '../store/store';
import { ar } from './i18n.ar';

let lang: 'en' | 'ar' = 'en';
export function setLang(l: 'en' | 'ar') {
  lang = l;
}
/** Translate a UI string. English text is the key; Arabic comes from the dictionary when the language is Arabic. */
const PATTERNS: [RegExp, (m: RegExpMatchArray) => string][] = [
  [/^(\d+) seats left$/, (m) => `${m[1]} مقاعد متبقية`],
  [/^Waitlist #(\d+)$/, (m) => `قائمة الانتظار #${m[1]}`],
  [/^Starts in (\d+) h$/, (m) => `يبدأ خلال ${m[1]} س`],
  [/^Starts in (\d+) min$/, (m) => `يبدأ خلال ${m[1]} د`],
  [/^In (\d+) days$/, (m) => `خلال ${m[1]} أيام`],
  [/^You rated (\d)★$/, (m) => `قيّمتها ${m[1]}★`],
  [/^(\d+) events$/, (m) => `${m[1]} فعالية`],
];
export function t(text: string, vars?: Record<string, string | number>): string {
  let out = text;
  if (lang === 'ar') {
    if (ar[text]) out = ar[text];
    else
      for (const [re, f] of PATTERNS) {
        const m = text.match(re);
        if (m) {
          out = f(m);
          break;
        }
      }
  }
  if (vars) for (const [k, v] of Object.entries(vars)) out = out.replace(`{${k}}`, String(v));
  return out;
}
/** Re-render on language change. */
export function useT() {
  const { state } = useStore();
  setLang(state.settings.language === 'ar' ? 'ar' : 'en');
  return t;
}
export const isAr = () => lang === 'ar';
