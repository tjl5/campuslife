import { useEffect, useRef } from 'react';

const COLORS = ['#FF3A00', '#AD54FF', '#00BFFF', '#00D37C', '#FF52D9'];

/** Canvas confetti burst in the brand colors. Skipped when reduced motion is on. */
export function Confetti({ count = 140, duration = 3200, origin = 0.3 }: { count?: number; duration?: number; origin?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current;
    if (!cv) return;
    const reduce = cv.closest('[data-reduce-motion="true"]') || window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
    if (reduce) return;
    const ctx = cv.getContext('2d');
    if (!ctx) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const w = cv.clientWidth;
    const h = cv.clientHeight;
    cv.width = w * dpr;
    cv.height = h * dpr;
    ctx.scale(dpr, dpr);
    const parts = Array.from({ length: count }, () => ({
      x: w / 2 + (Math.random() - 0.5) * 40,
      y: h * origin,
      vx: (Math.random() - 0.5) * 11,
      vy: -Math.random() * 12 - 4,
      r: Math.random() * Math.PI,
      vr: (Math.random() - 0.5) * 0.3,
      s: 6 + Math.random() * 7,
      c: COLORS[Math.floor(Math.random() * COLORS.length)],
      shape: Math.random() > 0.5 ? 0 : 1,
    }));
    const t0 = performance.now();
    let raf = 0;
    const tick = (t: number) => {
      const el = t - t0;
      ctx.clearRect(0, 0, w, h);
      const fade = Math.max(0, 1 - Math.max(0, el - duration * 0.6) / (duration * 0.4));
      for (const p of parts) {
        p.vy += 0.32;
        p.vx *= 0.99;
        p.x += p.vx;
        p.y += p.vy;
        p.r += p.vr;
        ctx.save();
        ctx.globalAlpha = fade;
        ctx.translate(p.x, p.y);
        ctx.rotate(p.r);
        ctx.fillStyle = p.c;
        if (p.shape) ctx.fillRect(-p.s / 2, -p.s / 4, p.s, p.s / 2);
        else {
          ctx.beginPath();
          ctx.moveTo(0, -p.s / 2);
          ctx.lineTo(p.s / 2, 0);
          ctx.lineTo(0, p.s / 2);
          ctx.lineTo(-p.s / 2, 0);
          ctx.fill();
        }
        ctx.restore();
      }
      if (el < duration) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [count, duration, origin]);
  return <canvas ref={ref} style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', pointerEvents: 'none', zIndex: 5 }} aria-hidden />;
}
