/** How a pitch step points at something inside the phone. */
export type Target =
  | string
  | { css: string; text: string | RegExp; exact?: boolean; last?: boolean }
  | ((root: HTMLElement) => HTMLElement | null);

const visible = (el: Element) => !el.closest('[aria-hidden="true"]') && el.getClientRects().length > 0;
const norm = (s: string | null) => (s ?? '').replace(/\s+/g, ' ').trim();

export function resolve(root: HTMLElement | null, t: Target): HTMLElement | null {
  if (!root) return null;
  if (typeof t === 'function') return t(root);
  if (typeof t === 'string') return (Array.from(root.querySelectorAll<HTMLElement>(t)).find(visible) as HTMLElement) ?? null;
  const all = Array.from(root.querySelectorAll<HTMLElement>(t.css)).filter(visible);
  const hits = all.filter((el) => {
    const s = norm(el.textContent);
    if (typeof t.text !== 'string') return t.text.test(s);
    return t.exact ? s === t.text : s.includes(t.text);
  });
  if (!hits.length) return null;
  if (t.last) return hits[hits.length - 1];
  // the innermost match is the most specific one
  return hits.sort((a, b) => norm(a.textContent).length - norm(b.textContent).length)[0];
}

export const P = (id: string) => `[data-pitch="${id}"]`;
export const TOUR = (id: string) => `[data-tour="${id}"]`;
export const btn = (text: string | RegExp, exact = true, last = false): Target => ({ css: 'button', text, exact, last });
/** The smallest element that contains this text. */
export const textEl = (text: string): Target => ({ css: 'div, span, p, strong, h1, h2, h3, b', text, exact: false });
