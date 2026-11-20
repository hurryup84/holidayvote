// Store + website graphics (uses the local Chrome via Playwright):
//   node assets/src/store-graphics.mjs
// → ios/fastlane/creative-assets/ (App Store "Header and Search Results": header.jpg 3840 × 1646,
//   <locale>/search-results.jpg 3840 × 2560) – upload by hand in App Store Connect
// Photos: assets/demo-photos/ (already without metadata).
import { chromium } from '@playwright/test';
import { mkdirSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const photo = (name) => pathToFileURL(join(root, 'assets/demo-photos', `${name}.jpg`)).href;
const icon = pathToFileURL(join(root, 'assets/icon-only.png')).href;

const TEXT = {
  'de-DE': { name: 'HolidayVote', tagline: 'Ferienhäuser gemeinsam aussuchen', sub: 'Ferienhäuser sammeln, Familie oder Freunde einladen, gemeinsam bewerten.' },
  'en-US': { name: 'HolidayVote', tagline: 'Choose the holiday home together', sub: 'Collect holiday homes and invite family or friends to rate them.' },
};

const page = (w, h, t, extra = '') => `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: ${w}px; height: ${h}px; overflow: hidden; font-family: -apple-system, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif;
    background: radial-gradient(circle at 18% 30%, #fffaf3 0%, #fbf3e8 45%, #f3e6d6 100%); color: #2a211b; position: relative; }
  .text { position: absolute; left: ${w * 0.055}px; top: 50%; transform: translateY(-50%); width: ${w * 0.5}px; }
  .text img { width: ${h * 0.24}px; height: ${h * 0.24}px; border-radius: 22%; box-shadow: 0 8px 22px rgba(60, 35, 15, 0.25); }
  h1 { font-size: ${h * 0.15}px; line-height: 1.05; letter-spacing: -0.02em; color: #0e7c86; margin-top: ${h * 0.05}px; }
  .tagline { font-size: ${h * 0.075}px; font-weight: 700; margin-top: ${h * 0.02}px; }
  .sub { font-size: ${h * 0.044}px; color: #6b7178; margin-top: ${h * 0.03}px; line-height: 1.35; }
  .photos { position: absolute; right: ${w * 0.03}px; top: 0; bottom: 0; width: ${w * 0.45}px; }
  .photos div { position: absolute; background: #fff; padding: ${h * 0.018}px; box-shadow: 0 10px 26px rgba(60, 35, 15, 0.28); border-radius: 6px; }
  .photos img { display: block; object-fit: cover; border-radius: 3px; }
  ${extra}
</style></head><body>
  <div class="text"><img src="${icon}" alt=""><h1>${t.name}</h1><div class="tagline">${t.tagline}</div><div class="sub">${t.sub}</div></div>
  <div class="photos">
    <div style="left:2%; top:16%; transform:rotate(-7deg)"><img src="${photo('schweden')}" style="width:${h * 0.42}px;height:${h * 0.42}px"></div>
    <div style="left:36%; top:6%; transform:rotate(4deg); z-index:2"><img src="${photo('daenemark')}" style="width:${h * 0.48}px;height:${h * 0.48}px"></div>
    <div style="left:14%; top:52%; transform:rotate(3deg); z-index:3"><img src="${photo('toscana')}" style="width:${h * 0.4}px;height:${h * 0.4}px"></div>
    <div style="left:52%; top:50%; transform:rotate(-5deg); z-index:1"><img src="${photo('oesterreich')}" style="width:${h * 0.42}px;height:${h * 0.42}px"></div>
  </div>
</body></html>`;

// App Store "Header and Search Results" (iOS 27 creative assets; upload by hand in App Store Connect →
// version → Product Page Information → Header and Search Results; no alpha → JPEG).
// Header 3840 × 1646 (21:9): no headline (app icon + name sit right below it); photos centred, because
// the edges (~8 % per side) and the top corners are covered on iPhone.
const header = () => `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 3840px; height: 1646px; overflow: hidden; position: relative;
    background: radial-gradient(ellipse at 50% 45%, #fffaf3 0%, #f8eee1 55%, #ecdcc7 100%); }
  .p { position: absolute; background: #fff; padding: 22px; border-radius: 10px; box-shadow: 0 24px 60px rgba(60, 35, 15, 0.28); }
  .p img { display: block; width: 640px; height: 640px; object-fit: cover; border-radius: 5px; }
</style></head><body>
  ${[
    ['schweden', 340, 560, -6],
    ['daenemark', 880, 420, 4],
    ['toscana', 1440, 540, -3],
    ['oesterreich', 1950, 400, 5],
    ['schweden', 2470, 560, -4],
    ['daenemark', 2900, 430, 6],
  ]
    .map(([n, x, y, r]) => `<div class="p" style="left:${x}px; top:${y}px; transform:rotate(${r}deg)"><img src="${photo(n)}"></div>`)
    .join('')}
</body></html>`;

// Search results 3:2 (3840 × 2560): shown whole – icon, name, tagline + photos.
const search = (t) => `<!doctype html><html><head><meta charset="utf-8"><style>
  * { box-sizing: border-box; margin: 0; }
  body { width: 3840px; height: 2560px; overflow: hidden; position: relative; font-family: -apple-system, 'SF Pro Display', 'Helvetica Neue', Arial, sans-serif;
    background: radial-gradient(circle at 25% 35%, #fffaf3 0%, #fbf3e8 45%, #f0e1cd 100%); color: #2a211b; }
  .text { position: absolute; left: 300px; top: 50%; transform: translateY(-50%); width: 1700px; }
  .text img { width: 420px; height: 420px; border-radius: 22%; box-shadow: 0 20px 50px rgba(60, 35, 15, 0.25); }
  h1 { font-size: 300px; line-height: 1.02; letter-spacing: -0.02em; color: #0e7c86; margin-top: 90px; }
  .tagline { font-size: 150px; font-weight: 700; margin-top: 30px; }
  .sub { font-size: 84px; color: #6b7178; margin-top: 50px; line-height: 1.35; }
  .p { position: absolute; background: #fff; padding: 26px; border-radius: 12px; box-shadow: 0 24px 60px rgba(60, 35, 15, 0.28); }
  .p img { display: block; object-fit: cover; border-radius: 6px; }
</style></head><body>
  <div class="text"><img src="${icon}" alt=""><h1>${t.name}</h1><div class="tagline">${t.tagline}</div><div class="sub">${t.sub}</div></div>
  <div class="p" style="left:2050px; top:330px; transform:rotate(-6deg)"><img src="${photo('schweden')}" style="width:880px;height:880px"></div>
  <div class="p" style="left:2700px; top:250px; transform:rotate(5deg); z-index:2"><img src="${photo('daenemark')}" style="width:860px;height:860px"></div>
  <div class="p" style="left:2200px; top:1330px; transform:rotate(4deg); z-index:3"><img src="${photo('toscana')}" style="width:820px;height:820px"></div>
  <div class="p" style="left:2850px; top:1300px; transform:rotate(-4deg); z-index:1"><img src="${photo('oesterreich')}" style="width:780px;height:780px"></div>
</body></html>`;

const browser = await chromium.launch({ channel: 'chrome' });
const tab = await browser.newPage({ deviceScaleFactor: 1 });
async function render(html, w, h, out, type = 'png') {
  mkdirSync(dirname(out), { recursive: true });
  await tab.setViewportSize({ width: w, height: h });
  const file = join(root, 'assets/src', '.render.html');
  (await import('node:fs')).writeFileSync(file, html);
  await tab.goto(pathToFileURL(file).href);
  await tab.waitForLoadState('networkidle');
  await tab.screenshot({ path: out, type, ...(type === 'jpeg' && { quality: 90 }) });
  (await import('node:fs')).rmSync(file);
  console.log('wrote', out.replace(root + '/', ''));
}

const creative = join(root, 'ios/fastlane/creative-assets');
await render(header(), 3840, 1646, join(creative, 'header.jpg'), 'jpeg'); // same for all languages (no text)
for (const [locale, t] of Object.entries(TEXT)) {
  await render(search(t), 3840, 2560, join(creative, locale, 'search-results.jpg'), 'jpeg');
}
await browser.close();
