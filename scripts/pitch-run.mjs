// Runs the whole #/pitch with Playwright, the way a presenter would: PageDown on explanation
// steps, a real tap on the highlighted target on gated steps. Checks that gates block, that
// going back restores state, that nothing overflows at three projector sizes, and estimates
// the run time from the presenter script.
//   npm run dev  (or preview)   then   node scripts/pitch-run.mjs [baseUrl]
import { chromium } from 'playwright';
import { mkdirSync } from 'node:fs';

const BASE = process.argv[2] ?? 'http://localhost:5173/';
const OUT = 'captures/pitch';
mkdirSync(OUT, { recursive: true });

const browser = await chromium.launch();
const errors = [];
const fail = (m) => {
  errors.push(m);
  console.log('  ✗ ' + m);
};
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/* ---------- 1. full run at 1920 × 1080 ---------- */
const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, acceptDownloads: true });
const page = await ctx.newPage();
page.on('pageerror', (e) => fail('page error: ' + e.message));
page.on('console', (m) => m.type() === 'error' && fail('console: ' + m.text()));
await page.goto(BASE + '#/pitch');
await page.waitForFunction(() => window.__pitch);
const info = () => page.evaluate(() => ({ ...window.__pitch, target: window.__pitch.target() }));

const run = [];
let downloads = 0;
page.on('download', () => downloads++);
let n = 0;
let testedBlock = false;
let testedBack = false;
const seen = new Set();
while (n++ < 200) {
  let s = await info();
  if (!seen.has(s.id)) {
    seen.add(s.id);
    run.push({ id: s.id, ch: s.ch, say: s.say, gates: s.gates });
    await sleep(s.ch === 7 && s.id === 'cta' ? 3500 : 700);
    await page.screenshot({ path: `${OUT}/${String(run.length).padStart(2, '0')}-${s.id}.png` });
  }
  if (s.id === 'cta') break;
  if (s.gated) {
    // Gate check: scrolling forward must not move on.
    if (!testedBlock) {
      await page.keyboard.press('PageDown');
      await page.mouse.wheel(0, 400);
      await sleep(400);
      const after = await info();
      if (after.id !== s.id) fail(`gate on ${s.id} did not block`);
      else console.log(`  ✓ gate on ${s.id} blocks scrolling`);
      testedBlock = true;
    }
    if (s.panel) {
      await page.getByRole('button', { name: s.panel }).click();
    } else {
      let t = s.target;
      for (let i = 0; !t && i < 30; i++) {
        await sleep(150);
        t = (await info()).target;
      }
      if (!t) {
        fail(`no target found on ${s.id} (screen ${s.screen})`);
        await page.keyboard.press('Shift+N');
        await sleep(800);
        continue;
      }
      await sleep(800); // let the spotlight scroll it into view
      t = (await info()).target ?? t;
      await page.mouse.click(t.x, t.y);
    }
    await sleep(900);
    let after = await info();
    for (let i = 0; i < 40 && after.id === s.id && !after.gated && !after.stays; i++) {
      await sleep(150);
      after = await info();
    }
    if (after.id === s.id && !after.gated && after.stays) {
      // gate done but the step stays: move on like the presenter
      await page.keyboard.press('PageDown');
      await sleep(700);
    }
  } else {
    // Back test once, after the registration: going up must restore R1 with the wrong number.
    if (s.id === 'ticket' && !testedBack) testedBack = true;
    await page.keyboard.press('PageDown');
    await sleep(s.id === 'loader' ? 3800 : 650);
  }
  // wait for auto steps
  for (let i = 0; i < 40; i++) {
    const x = await info();
    if (x.id !== 'loader') break;
    await sleep(200);
  }
}
console.log(`Ran ${run.length} steps, ${downloads} download(s).`);
if (!seen.has('cta')) fail('did not reach the CTA');
if (downloads < 1) fail('certificate did not download');

/* ---------- 2. back restores state ---------- */
await page.goto(BASE + '#/pitch?step=validate');
await page.reload();
await sleep(1500);
const phoneBefore = await page.evaluate(() => document.querySelector('input[inputmode="tel"]')?.value);
let s = await info();
let t = s.target;
await page.mouse.click(t.x, t.y); // phone field → fixed
await sleep(400);
s = await info();
await page.mouse.click(s.target.x, s.target.y); // Code
await sleep(400);
s = await info();
await page.mouse.click(s.target.x, s.target.y); // Confirm
await sleep(2200);
const atTicket = (await info()).id;
await page.keyboard.press('PageUp');
await sleep(1200);
const back = await info();
const phoneAfter = await page.evaluate(() => document.querySelector('input[inputmode="tel"]')?.value);
if (atTicket !== 'ticket') fail('validate did not lead to ticket: ' + atTicket);
if (back.id !== 'validate' || back.screen !== 'R1' || phoneAfter !== phoneBefore) fail(`back did not restore R1 (${back.id}, ${back.screen}, "${phoneAfter}")`);
else console.log(`  ✓ PageUp from the ticket restores R1 with "${phoneAfter}"`);
await ctx.close();

/* ---------- 3. overflow and type size ---------- */
const sizes = [
  [1920, 1080],
  [1440, 900],
  [1280, 720],
];
for (const [w, h] of sizes) {
  const c = await browser.newContext({ viewport: { width: w, height: h } });
  const p = await c.newPage();
  let bad = 0;
  for (const st of run) {
    await p.goto(`${BASE}#/pitch?step=${st.id}`);
    await p.reload();
    await sleep(st.id === 'cta' ? 3200 : st.id === 'value' ? 5200 : 900);
    const res = await p.evaluate(() => {
      const out = [];
      const W = innerWidth;
      const H = innerHeight;
      const els = document.querySelectorAll('main h1, main h2, main p, main b, main strong, main span, main button, main img');
      for (const el of els) {
        if (el.closest('[class*="phoneCol"]') || el.closest('[class*="strip"]')) continue;
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) continue;
        if (r.right > W + 1 || r.bottom > H + 1 || r.left < -1 || r.top < -1) out.push(`${el.tagName} "${(el.textContent || '').slice(0, 30)}" ${Math.round(r.right)}×${Math.round(r.bottom)}`);
        if (el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).overflow !== 'visible') out.push(`${el.tagName} clipped "${(el.textContent || '').slice(0, 30)}"`);
      }
      const ph = document.querySelector('[class*="phoneCol"]');
      if (ph) {
        const r = ph.getBoundingClientRect();
        if (r.bottom > H + 1 || r.top < 0) out.push('phone off screen');
      }
      const body = document.querySelector('main section [class*="_body_"]');
      const fs = body ? parseFloat(getComputedStyle(body).fontSize) : null;
      return { out, fs };
    });
    if (res.out.length) {
      bad++;
      fail(`${w}×${h} ${st.id}: ${res.out.slice(0, 3).join('; ')}`);
    }
    if (w === 1920 && res.fs != null && res.fs < 22) fail(`body text ${res.fs}px on ${st.id}`);
    if (w !== 1920) await p.screenshot({ path: `${OUT}/${w}-${st.id}.png` });
  }
  console.log(`${w}×${h}: ${bad ? bad + ' step(s) with overflow' : 'no overflow'}`);
  await c.close();
}

/* ---------- 4. timing estimate ---------- */
// ~150 words per minute spoken, plus ~1.6 s per tap and the built-in waits.
const words = run.reduce((a, s) => a + s.say.split(/\s+/).filter(Boolean).length, 0);
const taps = run.reduce((a, s) => a + s.gates, 0);
const waits = 3.2 /* loader */ + 1 /* sign-in */ + 1.5 /* AI */ + 2.5 /* CTA draw */ + 4.5 /* value flips */;
const secs = (words / 150) * 60 + taps * 1.6 + waits + run.length * 0.6;
const mmss = (x) => `${Math.floor(x / 60)}:${String(Math.round(x % 60)).padStart(2, '0')}`;
console.log(`Script: ${words} words, ${taps} taps, ${run.length} steps → about ${mmss(secs)} at a normal pace`);

await browser.close();
if (errors.length) {
  console.log(`\n${errors.length} problem(s).`);
  process.exit(1);
}
console.log('\nAll checks passed.');
