#!/usr/bin/env node
/**
 * Captures every screen ID in iPhone light and dark at 2× into captures/<theme>/<ID>.png,
 * plus a few iPad and MacBook views into captures/devices/.
 *
 *   npm run build && npm run preview      (in one terminal)
 *   npm run capture                       (in another)
 *
 * Options: --base=http://localhost:4173/  --ids=H1,E1  --themes=light  --out=captures  --devices=0
 */
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';
import { join } from 'node:path';

const arg = (k, d) => {
  const a = process.argv.find((x) => x.startsWith(`--${k}=`));
  return a ? a.slice(k.length + 3) : d;
};
const BASE = arg('base', 'http://localhost:4173/');
const OUT = arg('out', 'captures');
const THEMES = arg('themes', 'light,dark').split(',');
const ALL = [
  'A1', 'A2', 'A3', 'A4', 'A5', 'O1', 'O2', 'O3', 'O4', 'O5', 'O6', 'H1', 'H2', 'H3', 'T1', 'T2', 'X1', 'X2', 'X3', 'X4',
  'E1', 'R1', 'R2', 'R3', 'M1', 'M2', 'M3', 'M4', 'M5', 'F1', 'F2', 'C1', 'C2', 'C3', 'C4', 'C5', 'C6', 'C7', 'C8',
  'N1', 'N2', 'P1', 'P2', 'S1', 'S2', 'S3', 'S4', 'S5', 'S6',
];
const IDS = arg('ids', ALL.join(',')).split(',');
const DEVICES = arg('devices', '1') !== '0';
const WAIT = { A1: 600, O6: 900, T2: 1400, R2: 1400, M5: 2600, T1: 900 };

const url = (q) => `${BASE}#/?${new URLSearchParams({ chrome: '0', bg: '0', state: 'reset', ...q })}`;

const browser = await chromium.launch();
try {
  for (const theme of THEMES) {
    mkdirSync(join(OUT, theme), { recursive: true });
    const ctx = await browser.newContext({ viewport: { width: 466, height: 920 }, deviceScaleFactor: 2, colorScheme: theme });
    const page = await ctx.newPage();
    page.on('pageerror', (e) => console.log(`\n[pageerror] ${e.message}`));
    page.on('console', (m) => m.type() === 'error' && console.log(`\n[console] ${m.text().slice(0, 200)}`));
    for (const id of IDS) {
      await page.goto('about:blank');
      await page.goto(url({ device: 'iphone', theme, screen: id }));
      await page.waitForTimeout(WAIT[id] ?? 700);
      const frame = page.locator('[data-device="iphone"]').first();
      await frame.screenshot({ path: join(OUT, theme, `${id}.png`), animations: 'disabled' }).catch(async () => {
        await page.screenshot({ path: join(OUT, theme, `${id}.png`) });
      });
      process.stdout.write(`${theme}/${id} `);
    }
    await ctx.close();
  }
  if (DEVICES) {
    mkdirSync(join(OUT, 'devices'), { recursive: true });
    const views = [
      { name: 'ipad-X1', q: { device: 'ipad', screen: 'X1' }, vp: { width: 900, height: 1300 } },
      { name: 'ipad-E1', q: { device: 'ipad', screen: 'E1' }, vp: { width: 900, height: 1300 } },
      { name: 'ipad-landscape-M1', q: { device: 'ipad', screen: 'M1', orientation: 'landscape' }, vp: { width: 1300, height: 900 } },
      { name: 'macbook-H1', q: { device: 'macbook', screen: 'H1' }, vp: { width: 1700, height: 1060 } },
      { name: 'macbook-E1', q: { device: 'macbook', screen: 'E1' }, vp: { width: 1700, height: 1060 } },
      { name: 'macbook-X1', q: { device: 'macbook', screen: 'X1' }, vp: { width: 1700, height: 1060 } },
    ];
    for (const theme of THEMES) {
      for (const v of views) {
        const ctx = await browser.newContext({ viewport: v.vp, deviceScaleFactor: 2, colorScheme: theme });
        const page = await ctx.newPage();
        await page.goto(url({ ...v.q, theme }));
        await page.waitForTimeout(1800);
        await page.screenshot({ path: join(OUT, 'devices', `${v.name}-${theme}.png`) });
        await ctx.close();
        process.stdout.write(`${v.name}-${theme} `);
      }
    }
  }
  console.log('\nDone →', OUT);
} finally {
  await browser.close();
}
