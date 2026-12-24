import { createRequire } from 'node:module';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('h:/repos/MyPlatform/node_modules/playwright');

const OUT_DIR = 'h:/repos/WorldAIPolice/videos/wap-live-proof';

const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; width: 1920px; height: 1080px; overflow: hidden;
    background: radial-gradient(circle at 22% 24%, #312e81 0%, #020617 55%),
                radial-gradient(circle at 80% 78%, #0e7490 0%, #020617 58%);
    color: #f8fafc; font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    display: flex; align-items: center; justify-content: center;
  }
  .grid {
    position: absolute; inset: 0;
    background-image: linear-gradient(rgba(129,140,248,.07) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(129,140,248,.07) 1px, transparent 1px);
    background-size: 64px 64px;
    mask-image: radial-gradient(circle at center, black 42%, transparent 94%);
  }
  .bar {
    position: absolute; top: 0; left: 0; right: 0; height: 8px;
    background: linear-gradient(90deg, #818cf8, #38bdf8, #10b981);
  }
  .card {
    position: relative; z-index: 2; max-width: 1380px; padding: 72px 92px;
    border-radius: 36px; background: rgba(15, 23, 42, 0.9);
    border: 1.5px solid rgba(129, 140, 248, 0.48);
    box-shadow: 0 36px 100px rgba(0, 0, 0, 0.62);
    display: flex; flex-direction: column; align-items: center; text-align: center; gap: 26px;
  }
  .eyebrow {
    font-size: 16px; letter-spacing: 0.2em; text-transform: uppercase;
    color: #c7d2fe; font-weight: 800;
    padding: 8px 20px; border-radius: 999px;
    background: rgba(79, 70, 229, 0.22); border: 1px solid rgba(129, 140, 248, 0.55);
  }
  h1 {
    margin: 0; font-size: 76px; line-height: 1.05; letter-spacing: -0.025em;
    font-weight: 800; color: #f8fafc;
  }
  h1 span { color: #38bdf8; }
  .sub {
    margin: 0; font-size: 29px; line-height: 1.4; color: #cbd5e1; max-width: 1080px;
  }
  .preview-row {
    display: flex; gap: 20px; align-items: center; justify-content: center; margin-top: 4px;
  }
  .mini {
    padding: 14px 24px; border-radius: 16px; font-size: 19px; font-weight: 700;
    background: rgba(2, 6, 23, 0.92);
    border: 2px solid #38bdf8; color: #e2e8f0;
  }
  .mini.indigo { border-color: #818cf8; background: rgba(49, 46, 129, 0.55); color: #e0e7ff; }
  .mini.green { border-color: #10b981; color: #d1fae5; }
  .mini.amber { border-color: #fbbf24; color: #fef3c7; }
</style>
</head>
<body>
  <div class="bar"></div>
  <div class="grid"></div>
  <div class="card">
    <div class="eyebrow">● Built-In Training &amp; Demo Engine</div>
    <h1>Ask2App <span>CoachKit CBT</span></h1>
    <p class="sub">Every highlight box, callout balloon, and animated arrow in this demo runs live inside the app &mdash; zero external editors required.</p>
    <div class="preview-row">
      <div class="mini indigo">● In-App CBT Recorder</div>
      <div class="mini amber">Live Teaching Overlays</div>
      <div class="mini green">Included Free in Ask2App</div>
    </div>
  </div>
</body>
</html>`;

async function main() {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 });
  const page = await ctx.newPage();
  await page.setContent(html, { waitUntil: 'load' });
  await page.screenshot({ path: join(OUT_DIR, 'leadin_4k.png') });
  await browser.close();
  console.log('Saved leadin_4k.png');
}

main().catch(err => { console.error(err); process.exit(1); });
