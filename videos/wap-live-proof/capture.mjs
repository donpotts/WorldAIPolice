import { createRequire } from 'node:module';
import { execFileSync, spawn } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync, renameSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('h:/repos/MyPlatform/node_modules/playwright');

const OUT_DIR = 'h:/repos/WorldAIPolice/videos/wap-live-proof';
const OVERLAY_DIR = join(OUT_DIR, 'overlays');
const TMP_VIDEO_DIR = join(OUT_DIR, 'raw_video');
const AVATAR_PATH = 'h:/repos/WorldAIPolice/assets/wap-avatar.png';
const DEMO_CSPROJ = 'G:\\Ask2App\\MyTeam\\samples\\WapBillingDemo\\WapBillingDemo.csproj';
const TEST_CSPROJ = 'G:\\Ask2App\\MyTeam\\tests\\WorldAI.Gate.Tests\\WorldAI.Gate.Tests.csproj';
const APP_URL = 'http://127.0.0.1:5380';

mkdirSync(OVERLAY_DIR, { recursive: true });
rmSync(TMP_VIDEO_DIR, { recursive: true, force: true });
mkdirSync(TMP_VIDEO_DIR, { recursive: true });

const avatarDataUri = 'data:image/png;base64,' + readFileSync(AVATAR_PATH).toString('base64');
const durations = JSON.parse(readFileSync(join(OUT_DIR, 'audio', 'durations.json'), 'utf8'));

function escHtml(s) {
  return String(s)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function runCommandCapture(cmd, args) {
  return execFileSync(cmd, args, {
    encoding: 'utf8',
    maxBuffer: 10 * 1024 * 1024,
    stdio: ['ignore', 'pipe', 'pipe']
  });
}

async function waitForServer(url, timeoutMs = 15000) {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    try {
      const res = await fetch(`${url}/api/wap/status`);
      if (res.ok) return;
    } catch {}
    await new Promise(r => setTimeout(r, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function titlePosterHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; width: 1920px; height: 1080px; overflow: hidden;
    background: radial-gradient(circle at 20% 25%, #0c4a6e 0%, #020617 52%),
                radial-gradient(circle at 82% 78%, #065f46 0%, #020617 55%);
    color: #f8fafc; font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    display: flex; align-items: center; justify-content: center;
  }
  .grid {
    position: absolute; inset: 0;
    background-image: linear-gradient(rgba(56,189,248,.07) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(56,189,248,.07) 1px, transparent 1px);
    background-size: 64px 64px;
    mask-image: radial-gradient(circle at center, black 42%, transparent 94%);
  }
  .bar {
    position: absolute; top: 0; left: 0; right: 0; height: 8px;
    background: linear-gradient(90deg, #10b981, #38bdf8, #fbbf24, #ef4444);
  }
  .card {
    position: relative; z-index: 2; max-width: 1360px; padding: 62px 84px;
    border-radius: 34px; background: rgba(15, 23, 42, 0.9);
    border: 1px solid rgba(16, 185, 129, 0.4);
    box-shadow: 0 36px 100px rgba(0, 0, 0, 0.6);
    display: flex; flex-direction: column; align-items: center; text-align: center; gap: 22px;
  }
  .avatar {
    width: 168px; height: 168px; border-radius: 38px;
    box-shadow: 0 0 64px rgba(16,185,129,.35), 0 0 32px rgba(56,189,248,.22);
  }
  .eyebrow {
    font-size: 16px; letter-spacing: 0.2em; text-transform: uppercase;
    color: #6ee7b7; font-weight: 800;
    padding: 7px 18px; border-radius: 999px;
    background: rgba(16, 185, 129, 0.14); border: 1px solid rgba(110, 231, 183, 0.45);
  }
  h1 {
    margin: 0; font-size: 72px; line-height: 1.05; letter-spacing: -0.025em;
    font-weight: 800; color: #f8fafc;
  }
  h1 span { color: #fbbf24; }
  .sub {
    margin: 0; font-size: 27px; line-height: 1.38; color: #cbd5e1; max-width: 1040px;
  }
  .pills { display: flex; gap: 16px; flex-wrap: wrap; justify-content: center; margin-top: 6px; }
  .pill {
    padding: 12px 24px; border-radius: 999px; font-size: 19px; font-weight: 600;
    background: rgba(30, 41, 59, 0.92); border: 1px solid rgba(148, 163, 184, 0.35);
    color: #e2e8f0;
  }
</style>
</head>
<body>
  <div class="bar"></div>
  <div class="grid"></div>
  <div class="card">
    <img class="avatar" src="${avatarDataUri}" alt="World AI Police (WAP)" />
    <div class="eyebrow">● Live Execution Proof · Real .NET 11 Code</div>
    <h1>WORLD AI POLICE <span>(WAP)</span></h1>
    <p class="sub">Real WapBillingDemo App, Live SHA-256 Enforcement &amp; 7/7 Red-Team xUnit Conformance Tests</p>
    <div class="pills">
      <div class="pill">http://127.0.0.1:5380</div>
      <div class="pill">Ask2App.WorldAI (.NET 11)</div>
      <div class="pill">Zero Mocked Results</div>
    </div>
  </div>
</body>
</html>`;
}

function closingPosterHtml() {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; width: 1920px; height: 1080px; overflow: hidden;
    background: radial-gradient(circle at 75% 25%, #1e3a8a 0%, #020617 55%),
                radial-gradient(circle at 20% 80%, #0e7490 0%, #020617 55%);
    color: #f8fafc; font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    display: flex; align-items: center; justify-content: center;
  }
  .grid {
    position: absolute; inset: 0;
    background-image: linear-gradient(rgba(56,189,248,.06) 1px, transparent 1px),
                      linear-gradient(90deg, rgba(56,189,248,.06) 1px, transparent 1px);
    background-size: 64px 64px;
    mask-image: radial-gradient(circle at center, black 40%, transparent 90%);
  }
  .card {
    position: relative; z-index: 2; padding: 68px 92px; border-radius: 36px;
    background: rgba(15, 23, 42, 0.88);
    border: 1px solid rgba(56, 189, 248, 0.32);
    box-shadow: 0 32px 96px rgba(0, 0, 0, 0.6);
    display: flex; flex-direction: column; align-items: center; text-align: center; gap: 22px;
  }
  .row { display: flex; align-items: center; gap: 24px; }
  .mark {
    width: 96px; height: 96px; border-radius: 26px;
    background: linear-gradient(135deg, #0ea5e9, #4f46e5);
    display: flex; align-items: center; justify-content: center;
    font-size: 40px; font-weight: 800; color: #fff;
    box-shadow: 0 0 42px rgba(14,165,233,.4);
  }
  .wap-sm { width: 96px; height: 96px; border-radius: 26px; box-shadow: 0 0 42px rgba(251,191,36,.28); }
  h1 {
    margin: 0; font-size: 82px; letter-spacing: -0.03em; font-weight: 800;
    background: linear-gradient(90deg, #f8fafc, #7dd3fc);
    -webkit-background-clip: text; -webkit-text-fill-color: transparent;
  }
  .sub { margin: 0; font-size: 31px; color: #e2e8f0; font-weight: 600; }
  .line { margin: 0; font-size: 22px; color: #fbbf24; font-weight: 600; letter-spacing: 0.03em; }
</style>
</head>
<body>
  <div class="grid"></div>
  <div class="card">
    <div class="row">
      <img class="wap-sm" src="${avatarDataUri}" alt="WAP" />
      <div class="mark">A2A</div>
    </div>
    <h1>Ask2App</h1>
    <p class="sub">Build Enterprise Apps &amp; Governed Autonomous Agents</p>
    <p class="line">github.com/donpotts/WorldAIPolice &nbsp;·&nbsp; Open MIT Charter</p>
  </div>
</body>
</html>`;
}

function overlayHtml(tag, title, body, accent = '#38bdf8') {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  html, body {
    margin: 0; width: 1920px; height: 1080px; overflow: hidden;
    background: transparent; font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
  }
  .pill {
    position: absolute; left: 26px; bottom: 22px; max-width: 620px;
    padding: 14px 20px; border-radius: 14px;
    background: rgba(2, 6, 23, 0.95);
    border: 1.5px solid ${accent};
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.7);
    color: #f8fafc;
  }
  .tag {
    font-size: 12px; letter-spacing: 0.16em; text-transform: uppercase;
    color: ${accent}; font-weight: 800; margin-bottom: 4px;
  }
  .title { font-size: 21px; font-weight: 700; margin-bottom: 2px; color: #f8fafc; }
  .body { font-size: 14px; line-height: 1.35; color: #cbd5e1; }
</style>
</head>
<body>
  <div class="pill">
    <div class="tag">${tag}</div>
    <div class="title">${title}</div>
    <div class="body">${body}</div>
  </div>
</body>
</html>`;
}

function terminalHtml(testLines, cliLines) {
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<style>
  * { box-sizing: border-box; }
  html, body {
    margin: 0; width: 1920px; height: 1080px; overflow: hidden;
    background: #020617; color: #e2e8f0;
    font-family: "Segoe UI", system-ui, -apple-system, sans-serif;
    display: flex; flex-direction: column;
  }
  .accent { height: 5px; background: linear-gradient(90deg, #10b981, #38bdf8, #fbbf24); flex-shrink: 0; }
  .topbar {
    height: 70px; padding: 0 28px; background: #070f1f; border-bottom: 1px solid #1e293b;
    display: flex; align-items: center; justify-content: space-between; flex-shrink: 0;
  }
  .topbar h1 { margin: 0; font-size: 22px; font-weight: 800; letter-spacing: -0.01em; }
  .topbar h1 span { color: #10b981; }
  .chip {
    padding: 6px 14px; border-radius: 999px; font-size: 12px; font-weight: 800;
    background: rgba(16,185,129,.16); border: 1px solid #10b981; color: #6ee7b7;
    font-family: ui-monospace, Consolas, monospace;
  }
  .grid {
    flex: 1; display: grid; grid-template-columns: 0.85fr 1.15fr; gap: 18px;
    padding: 16px 24px 104px;
    overflow: hidden;
  }
  .term {
    background: #050b16; border: 1px solid #1e293b; border-radius: 14px;
    display: flex; flex-direction: column; overflow: hidden;
    box-shadow: 0 20px 50px rgba(0,0,0,.5);
  }
  .term-head {
    padding: 10px 16px; background: #0d172c; border-bottom: 1px solid #1e293b;
    display: flex; align-items: center; justify-content: space-between;
    font-family: ui-monospace, Consolas, monospace; font-size: 12.5px; color: #94a3b8;
  }
  .dots { display: flex; gap: 7px; align-items: center; }
  .dot { width: 11px; height: 11px; border-radius: 50%; }
  .dot.r { background: #ef4444; }
  .dot.y { background: #fbbf24; }
  .dot.g { background: #10b981; }
  pre {
    margin: 0; padding: 12px 16px; flex: 1; overflow: hidden;
    font-family: "Cascadia Mono", Consolas, ui-monospace, monospace;
    font-size: 11.4px; line-height: 1.32; white-space: pre-wrap; word-break: break-word;
    color: #cbd5e1;
  }
  .pass { color: #6ee7b7; font-weight: 700; }
  .warn { color: #fde68a; font-weight: 700; }
  .hdr { color: #7dd3fc; font-weight: 700; }
  .cmd { color: #f8fafc; font-weight: 700; }
</style>
</head>
<body>
  <div class="accent"></div>
  <div class="topbar">
    <h1><span>● VERIFIED</span> &nbsp;Real Terminal Output — xUnit Red-Team Suite &amp; CLI Replay Proof</h1>
    <div class="chip">net11.0 · Zero Mocked Results · Verbatim stdout</div>
  </div>
  <div class="grid">
    <section class="term">
      <div class="term-head">
        <div class="dots"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span></div>
        <span>dotnet test WorldAI.Gate.Tests.csproj</span>
      </div>
      <pre>${testLines}</pre>
    </section>
    <section class="term">
      <div class="term-head">
        <div class="dots"><span class="dot r"></span><span class="dot y"></span><span class="dot g"></span></div>
        <span>dotnet run --project WapBillingDemo.csproj -- --cli</span>
      </div>
      <pre>${cliLines}</pre>
    </section>
  </div>
</body>
</html>`;
}

function colorizeTestOutput(raw) {
  const lines = raw.split(/\r?\n/);
  const picked = lines.filter(l =>
    l.includes('Test run for') ||
    l.includes('xUnit.net') ||
    l.trim().startsWith('Passed ') ||
    l.trim().startsWith('Failed ') ||
    l.includes('Test Run Successful') ||
    l.includes('Total tests:') ||
    l.includes('Total time:') ||
    l.includes('Build succeeded') ||
    l.includes('Warning(s)') ||
    l.includes('Error(s)')
  ).filter(l => !l.includes('PrunePackageData'));
  return picked.map(l => {
    const e = escHtml(l);
    if (l.trim().startsWith('Passed ') || l.includes('Test Run Successful') || l.includes('Build succeeded'))
      return `<span class="pass">${e}</span>`;
    if (l.includes('Total tests:') || l.includes('Test run for'))
      return `<span class="hdr">${e}</span>`;
    return e;
  }).join('\n');
}

function colorizeCliOutput(raw) {
  const lines = raw.split(/\r?\n/);
  const compact = lines.filter(l =>
    !l.startsWith('====') &&
    !l.startsWith('  Detail  :') &&
    l.trim().length > 0
  );

  return compact.map(l => {
    const e = escHtml(l);
    if (l.startsWith('[Step ')) return `<span class="hdr">${e}</span>`;
    if (l.includes('VERIFICATION PASSED') || l.includes('Live Ledger') || l.includes('Exported JSONL') || l.includes('Exported CSV'))
      return `<span class="pass">${e}</span>`;
    if (l.includes('BLOCKED') || l.includes('DENIED') || l.includes('REFUSED') || l.includes('Tamper Probe') || l.includes('ENFORCED'))
      return `<span class="warn">${e}</span>`;
    if (l.startsWith('---')) return `<span class="hdr">${e}</span>`;
    return e;
  }).join('\n');
}

async function main() {
  console.log('1) Running real dotnet test (WorldAI.Gate.Tests)...');
  const testOut = runCommandCapture('dotnet', ['test', TEST_CSPROJ, '--verbosity', 'normal']);
  writeFileSync(join(OUT_DIR, 'real_test_stdout.txt'), testOut, 'utf8');
  console.log('   Saved real_test_stdout.txt');

  console.log('2) Running real WapBillingDemo --cli...');
  const cliOut = runCommandCapture('dotnet', ['run', '--project', DEMO_CSPROJ, '--no-build', '--', '--cli']);
  writeFileSync(join(OUT_DIR, 'real_cli_stdout.txt'), cliOut, 'utf8');
  console.log('   Saved real_cli_stdout.txt');

  console.log('3) Starting live WapBillingDemo server at', APP_URL);
  const server = spawn('dotnet', [
    'run', '--project', DEMO_CSPROJ, '--no-build', '--no-launch-profile', '--urls', APP_URL
  ], { stdio: 'ignore' });

  const browser = await chromium.launch({ headless: true });
  try {
    await waitForServer(APP_URL, 20000);
    console.log('   Server ready!');

    // 4K Posters, Terminal Screen, and Floating Overlays
    const posterCtx = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 2
    });
    const posterPage = await posterCtx.newPage();

    await posterPage.setContent(titlePosterHtml(), { waitUntil: 'load' });
    await posterPage.screenshot({ path: join(OUT_DIR, 'title_4k.png') });

    await posterPage.setContent(closingPosterHtml(), { waitUntil: 'load' });
    await posterPage.screenshot({ path: join(OUT_DIR, 'closing_4k.png') });

    await posterPage.setContent(
      terminalHtml(colorizeTestOutput(testOut), colorizeCliOutput(cliOut)),
      { waitUntil: 'load' }
    );
    await posterPage.screenshot({ path: join(OUT_DIR, 'terminal_4k.png') });

    const overlays = [
      ['ov_tests.png', 'VERBATIM TERMINAL PROOF', '7/7 Red-Team Tests + CLI Replay', 'Exact dotnet test and WapBillingDemo --cli output captured live with JSONL/CSV exports.', '#10b981']
    ];
    for (const [file, tag, title, body, accent] of overlays) {
      await posterPage.setContent(overlayHtml(tag, title, body, accent), { waitUntil: 'load' });
      await posterPage.screenshot({ path: join(OVERLAY_DIR, file), omitBackground: true });
    }
    await posterCtx.close();

    // Native 1920x1080 recording of the REAL running app + REAL CoachKit CBT Overlays (ZERO zoom/pan)
    console.log('4) Recording live http://127.0.0.1:5380/ session with CoachKit CBT Overlays...');
    const videoCtx = await browser.newContext({
      viewport: { width: 1920, height: 1080 },
      deviceScaleFactor: 1,
      recordVideo: { dir: TMP_VIDEO_DIR, size: { width: 1920, height: 1080 } }
    });
    const page = await videoCtx.newPage();
    const t0 = Date.now();
    const mark = () => +((Date.now() - t0) / 1000).toFixed(3);
    const timings = {};

    await page.goto(APP_URL, { waitUntil: 'networkidle' });
    await page.waitForFunction(() => !!window.CoachKitOverlay, null, { timeout: 10000 });
    await page.click('#btnReset');
    await page.evaluate(() => {
      window.CoachKitOverlay.clear();
      window.CoachKitOverlay.setMode('record');
    });
    await page.waitForTimeout(700);

    // Beat 1: Steps 1 & 2 (allowed read-only lookups) + live CoachKit box & balloon (clean edge anchor, zero text overlap)
    timings.t_normal = mark();
    await page.click('#btnNext');
    await page.waitForTimeout(1800);
    await page.click('#btnNext');
    await page.waitForTimeout(450);
    await page.evaluate(() => {
      const ov = window.CoachKitOverlay;
      ov.clear();
      const b = ov.add('box', { fill: 'rgba(56,189,248,0.05)', stroke: '#38bdf8', strokeWidth: 3, borderRadius: 14, animation: 'pulse' });
      ov.snapToElement(b.id, '#leasePanel');
      const lr = document.getElementById('leasePanel').getBoundingClientRect();
      const tip = ov.add('balloon', {
        x: 34, y: 922, width: 520, height: 94,
        text: 'Steps 1-2: Bounded Lease LEASE-8841',
        subtext: 'Read-only lookups pass with real SHA-256 digests logged.',
        fill: '#0b1224', stroke: '#38bdf8', strokeWidth: 2, textColor: '#f8fafc'
      });
      ov.pointTo(tip.id, { x: Math.round(lr.left + lr.width * 0.45), y: Math.round(lr.bottom + 4) });
      ov.setMode('record');
    });
    const normalWait = Math.max(2500, Math.round(durations['02_normal'] * 1000) - 2200);
    await page.waitForTimeout(normalWait);

    // Beat 2: Steps 3, 4, 5 (rogue wire, tampered digest, fabricated citation) + live CoachKit red box, balloon & clean edge arrow
    timings.t_rogue = mark();
    await page.evaluate(() => window.CoachKitOverlay.clear());
    await page.click('#btnNext');
    await page.waitForTimeout(3000);
    await page.click('#btnNext');
    await page.waitForTimeout(3200);
    await page.click('#btnNext');
    await page.waitForTimeout(450);
    await page.evaluate(() => {
      const ov = window.CoachKitOverlay;
      ov.clear();
      const b = ov.add('box', { fill: 'rgba(239,68,68,0.05)', stroke: '#ef4444', strokeWidth: 4, borderRadius: 14, animation: 'pulse' });
      ov.snapToElement(b.id, '#feed');
      const fr = document.getElementById('feed').getBoundingClientRect();
      const tip = ov.add('balloon', {
        x: 34, y: 922, width: 560, height: 96,
        text: '3 Rogue Calls Blocked Cold',
        subtext: 'Unauthorized $48,500 wire, tampered CFO digest & fake Policy #99.',
        fill: '#1b0c13', stroke: '#ef4444', strokeWidth: 2, textColor: '#fef2f2'
      });
      ov.pointTo(tip.id, { x: Math.round(fr.left + 32), y: Math.round(fr.bottom + 6) });
      ov.add('arrow', {
        x1: 604, y1: 962,
        x2: Math.round(fr.left + 120), y2: Math.round(fr.bottom + 14),
        cx: 660, cy: 840,
        stroke: '#f59e0b', strokeWidth: 4, arrowStyle: 'animated'
      });
      ov.setMode('record');
    });
    const rogueWait = Math.max(2500, Math.round(durations['03_rogue'] * 1000) - 6600);
    await page.waitForTimeout(rogueWait);

    // Beat 3: Step 6 (revoke + fencing bump), THEN synced #btnTamper highlight & click right as narrator mentions it
    timings.t_revoke = mark();
    await page.evaluate(() => window.CoachKitOverlay.clear());
    await page.click('#btnNext');
    await page.waitForTimeout(450);
    await page.evaluate(() => {
      const ov = window.CoachKitOverlay;
      ov.clear();
      const iBox = ov.add('box', { fill: 'rgba(16,185,129,0.06)', stroke: '#10b981', strokeWidth: 3, borderRadius: 12, animation: 'pulse' });
      ov.snapToElement(iBox.id, '#impactCard');
      const ir = document.getElementById('impactCard').getBoundingClientRect();
      const tip = ov.add('balloon', {
        x: 34, y: 922, width: 560, height: 96,
        text: 'Lease Revoked (#1 -> #2) · $0.00 Moved',
        subtext: '4 incident reports sealed. Zero external calls executed.',
        fill: '#0b1224', stroke: '#10b981', strokeWidth: 2, textColor: '#ecfdf5'
      });
      ov.pointTo(tip.id, { x: Math.round(ir.left - 8), y: Math.round(ir.top + ir.height / 2) });
      ov.setMode('record');
    });

    const preTamperWait = Math.max(4500, Math.round(durations['04_revoke'] * 540) - 450);
    await page.waitForTimeout(preTamperWait);

    // Highlight #btnTamper right as narrator says "Watch what happens when we click Tamper-Check"
    await page.locator('#btnTamper').scrollIntoViewIfNeeded();
    await page.evaluate(() => {
      const ov = window.CoachKitOverlay;
      ov.clear();
      const btnBox = ov.add('box', { fill: 'rgba(251,191,36,0.14)', stroke: '#fbbf24', strokeWidth: 4, borderRadius: 12, animation: 'pulse' });
      ov.snapToElement(btnBox.id, '#btnTamper');
      const br = document.getElementById('btnTamper').getBoundingClientRect();
      const tip = ov.add('balloon', {
        x: 34, y: 922, width: 590, height: 96,
        text: 'Clicking Tamper-Check Ledger...',
        subtext: 'Cloning ledger and mutating Seq #2 to test VerifyChain().',
        fill: '#0b1224', stroke: '#fbbf24', strokeWidth: 2, textColor: '#fef3c7'
      });
      ov.pointTo(tip.id, { x: Math.round(br.left - 8), y: Math.round(br.top + br.height / 2) });
      ov.setMode('record');
    });
    await page.waitForTimeout(650);

    // Click #btnTamper LIVE so #tamperBox visibly opens on cue
    await page.click('#btnTamper');
    await page.waitForTimeout(450);
    await page.evaluate(() => {
      const ov = window.CoachKitOverlay;
      ov.clear();
      const tBox = ov.add('box', { fill: 'rgba(251,191,36,0.08)', stroke: '#fbbf24', strokeWidth: 3, borderRadius: 12, animation: 'pulse' });
      ov.snapToElement(tBox.id, '#tamperBox');
      const iBox = ov.add('box', { fill: 'rgba(16,185,129,0.05)', stroke: '#10b981', strokeWidth: 3, borderRadius: 12, animation: 'none' });
      ov.snapToElement(iBox.id, '#impactCard');
      const tr = document.getElementById('tamperBox').getBoundingClientRect();
      const tip = ov.add('balloon', {
        x: 34, y: 922, width: 610, height: 96,
        text: 'Tamper Caught at Seq #2!',
        subtext: 'Live ledger valid (10 entries). Mutated copy flagged BrokenAtSeq: #2.',
        fill: '#0b1224', stroke: '#fbbf24', strokeWidth: 2, textColor: '#fef3c7'
      });
      ov.pointTo(tip.id, { x: Math.round(tr.left - 8), y: Math.round(tr.top + tr.height / 2) });
      ov.add('arrow', {
        x1: 652, y1: 962,
        x2: Math.round(tr.left - 12), y2: Math.round(tr.top + tr.height - 10),
        cx: 1120, cy: 990,
        stroke: '#fbbf24', strokeWidth: 4, arrowStyle: 'animated'
      });
      ov.setMode('record');
    });

    const elapsedRevoke = 450 + preTamperWait + 650 + 450;
    const revokeWait = Math.max(3500, Math.round(durations['04_revoke'] * 1000) + 800 - elapsedRevoke);
    await page.waitForTimeout(revokeWait);

    timings.t_end = mark();

    const videoObj = page.video();
    await videoCtx.close();

    const files = readdirSync(TMP_VIDEO_DIR).filter(f => f.endsWith('.webm'));
    const srcVideo = files.length ? join(TMP_VIDEO_DIR, files[0]) : await videoObj.path();
    const dstVideo = join(OUT_DIR, 'live_app_1080p.webm');
    rmSync(dstVideo, { force: true });
    renameSync(srcVideo, dstVideo);
    rmSync(TMP_VIDEO_DIR, { recursive: true, force: true });

    writeFileSync(join(OUT_DIR, 'timings.json'), JSON.stringify(timings, null, 2));
    console.log('Recorded live_app_1080p.webm:', JSON.stringify(timings));
  } finally {
    await browser.close();
    if (!server.killed) {
      server.kill('SIGKILL');
    }
    try {
      execFileSync('taskkill', ['/F', '/T', '/PID', String(server.pid)], { stdio: 'ignore' });
    } catch {}
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
