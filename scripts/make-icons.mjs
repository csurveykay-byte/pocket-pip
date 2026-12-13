// Renders the app icons from Pip's Pipling sprite in the handover pack.
// Run: npm run icons (uses the pre-installed Playwright Chromium).
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright'); // set NODE_PATH to the global node_modules if not installed locally
import { readFileSync } from 'node:fs';

const svg = readFileSync(new URL('../handover/sprites/pip/pip.pipling.wild-grey.stand.svg', import.meta.url), 'utf8');
const dataUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;
const out = new URL('../public/icons/', import.meta.url).pathname;

const page = (size, pad, round) => `<!doctype html><html><body style="margin:0">
<div style="width:${size}px;height:${size}px;background:#FBF3E4;${round ? 'border-radius:22%;' : ''}display:flex;align-items:center;justify-content:center;overflow:hidden">
<div style="width:${size * (1 - pad)}px;height:${size * (1 - pad)}px;border-radius:50%;background:radial-gradient(circle at 50% 40%,#FFF9EE,#F3E6CC);display:flex;align-items:center;justify-content:center">
<img src="${dataUrl}" style="width:${size * (1 - pad) * 0.92}px"></div></div></body></html>`;

const browser = await chromium.launch();
const p = await browser.newPage({ deviceScaleFactor: 1 });
for (const [name, size, pad] of [
  ['icon-192.png', 192, 0.08],
  ['icon-512.png', 512, 0.08],
  ['icon-maskable-512.png', 512, 0.24],
  ['apple-touch-icon.png', 180, 0.06],
]) {
  await p.setViewportSize({ width: size, height: size });
  await p.setContent(page(size, pad, false));
  await p.waitForTimeout(50);
  await p.screenshot({ path: out + name, clip: { x: 0, y: 0, width: size, height: size } });
  console.log('wrote', name);
}
await browser.close();
