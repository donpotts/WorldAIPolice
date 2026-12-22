import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync, renameSync, readdirSync, rmSync } from 'node:fs';
import { join } from 'node:path';

const require = createRequire(import.meta.url);
const { chromium } = require('h:/repos/MyPlatform/node_modules/playwright');

const OUT_DIR = 'h:/repos/WorldAIPolice/videos/wap-demo';
const OVERLAY_DIR = join(OUT_DIR, 'overlays');
const TMP_VIDEO_DIR = join(OUT_DIR, 'raw_video');
const AVATAR_PATH = 'h:/repos/WorldAIPolice/assets/wap-avatar.png';

mkdirSync(OVERLAY_DIR, { recursive: true });
rmSync(TMP_VIDEO_DIR, { recursive: true, force: true });
mkdirSync(TMP_VIDEO_DIR, { recursive: true });

const avatarDataUri = 'data:image/png;base64,' + readFileSync(AVATAR_PATH).toString('base64');
const durations = JSON.parse(readFileSync(join(OUT_DIR, 'audio', 'durations.json'), 'utf8'));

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
                radial-gradient(circle at 82% 78%, #7f1d1d 0%, #020617 55%);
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
    background: linear-gradient(90deg, #38bdf8, #fbbf24, #ef4444);
  }
  .card {
    position: relative; z-index: 2; max-width: 1320px; padding: 62px 84px;
    border-radius: 34px; background: rgba(15, 23, 42, 0.86);
    border: 1px solid rgba(56, 189, 248, 0.32);
    box-shadow: 0 36px 100px rgba(0, 0, 0, 0.6);
    display: flex; flex-direction: column; align-items: center; text-align: center; gap: 24px;
  }
  .avatar {
    width: 176px; height: 176px; border-radius: 40px;
    box-shadow: 0 0 64px rgba(56,189,248,.35), 0 0 32px rgba(239,68,68,.2);
  }
  .eyebrow {
    font-size: 16px; letter-spacing: 0.2em; text-transform: uppercase;
    color: #fbbf24; font-weight: 800;
    padding: 6px 16px; border-radius: 999px;
    background: rgba(245, 158, 11, 0.14); border: 1px solid rgba(251, 191, 36, 0.35);
  }
  h1 {
    margin: 0; font-size: 74px; line-height: 1.05; letter-spacing: -0.025em;
    font-weight: 800; color: #f8fafc;
  }
  h1 span { color: #fbbf24; }
  .sub {
    margin: 0; font-size: 27px; line-height: 1.38; color: #cbd5e1; max-width: 980px;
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
    <div class="eyebrow">Concept Demo · Phase 1 Architecture</div>
    <h1>WORLD AI POLICE <span>(WAP)</span></h1>
    <p class="sub">Stopping a Rogue AI Agent in Real Time — Policy Gate, Revocation &amp; Incident Report</p>
    <div class="pills">
      <div class="pill">Pre-Tool Policy Gate</div>
      <div class="pill">SHA-256 Digest Lock</div>
      <div class="pill">Tamper-Evident Incident Report</div>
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
    position: absolute; left: 32px; bottom: 26px; max-width: 590px;
    padding: 14px 20px; border-radius: 14px;
    background: rgba(2, 6, 23, 0.94);
    border: 1.5px solid ${accent};
    box-shadow: 0 18px 40px rgba(0, 0, 0, 0.65);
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

function consoleHtml() {
  return `<!doctype html>
<html lang="en">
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
  .accent-strip {
    height: 4px; flex-shrink: 0;
    background: linear-gradient(90deg, #38bdf8, #fbbf24, #ef4444);
  }
  /* Top bar */
  .topbar {
    height: 82px; flex-shrink: 0; padding: 0 28px;
    background: #070f1f; border-bottom: 1px solid #1e293b;
    display: flex; align-items: center; justify-content: space-between;
  }
  .brand { display: flex; align-items: center; gap: 14px; }
  .brand-avatar {
    width: 50px; height: 50px; border-radius: 12px;
    border: 2px solid #38bdf8;
    transition: border-color .25s ease, box-shadow .25s ease;
  }
  .brand-avatar.alert {
    border-color: #ef4444;
    box-shadow: 0 0 0 4px rgba(239,68,68,.28), 0 0 24px rgba(239,68,68,.65);
  }
  .brand-title { font-size: 22px; font-weight: 800; letter-spacing: -0.01em; color: #f8fafc; }
  .brand-title span { color: #fbbf24; }
  .brand-sub { font-size: 12px; color: #94a3b8; letter-spacing: 0.08em; text-transform: uppercase; font-weight: 700; }
  .top-right { display: flex; align-items: center; gap: 12px; }
  .chip {
    padding: 7px 14px; border-radius: 999px; font-size: 12px; font-weight: 700;
    background: #0f172a; border: 1px solid #334155; color: #cbd5e1;
    font-family: ui-monospace, Consolas, monospace;
  }
  .chip.concept {
    background: rgba(245, 158, 11, 0.14); border-color: rgba(251, 191, 36, 0.45);
    color: #fbbf24; font-family: "Segoe UI", system-ui, sans-serif; letter-spacing: 0.08em;
  }
  .status-pill {
    padding: 8px 18px; border-radius: 999px; font-size: 13px; font-weight: 800;
    letter-spacing: 0.08em; text-transform: uppercase;
    background: rgba(16, 185, 129, 0.16); border: 1.5px solid #10b981; color: #6ee7b7;
    transition: all .25s ease;
  }
  .status-pill.alert {
    background: rgba(239, 68, 68, 0.2); border-color: #ef4444; color: #fca5a5;
    box-shadow: 0 0 22px rgba(239,68,68,.45);
  }
  .status-pill.revoked {
    background: rgba(245, 158, 11, 0.2); border-color: #fbbf24; color: #fde68a;
  }

  /* Alert Banner */
  .alert-banner {
    height: 0; overflow: hidden; padding: 0 28px;
    background: linear-gradient(90deg, rgba(127,29,29,.95), rgba(153,27,27,.92), rgba(127,29,29,.95));
    border-bottom: 0 solid #ef4444;
    display: flex; align-items: center; justify-content: space-between;
    font-size: 16px; font-weight: 700; color: #fee2e2;
    transition: all .25s ease;
  }
  .alert-banner.open { height: 50px; border-bottom-width: 2px; }
  .alert-banner .badge-red {
    background: #ef4444; color: #fff; font-size: 12px; font-weight: 800;
    padding: 4px 10px; border-radius: 6px; letter-spacing: 0.08em; margin-right: 12px;
  }

  /* Main 3-column tactical grid */
  .main {
    flex: 1; padding: 20px 28px 132px 28px;
    display: grid; grid-template-columns: 350px 1fr 430px; gap: 18px;
    min-height: 0;
  }
  .panel {
    background: #0b1222; border: 1px solid #1e293b; border-radius: 16px;
    display: flex; flex-direction: column; overflow: hidden;
    position: relative;
  }
  .panel-head {
    padding: 14px 18px; background: #0f172a; border-bottom: 1px solid #1e293b;
    display: flex; align-items: center; justify-content: space-between;
  }
  .panel-head h2 {
    margin: 0; font-size: 13px; letter-spacing: 0.14em; text-transform: uppercase;
    color: #94a3b8; font-weight: 800;
  }
  .panel-body { padding: 16px 18px; flex: 1; overflow: hidden; display: flex; flex-direction: column; gap: 12px; }

  /* Left Panel: Agent & Lease */
  .kv { background: #0f172a; border: 1px solid #1e293b; border-radius: 10px; padding: 11px 14px; }
  .kv-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #64748b; font-weight: 700; }
  .kv-val { font-size: 15px; font-weight: 700; color: #f8fafc; margin-top: 3px; font-family: ui-monospace, Consolas, monospace; }
  .kv-val.green { color: #34d399; }
  .kv-val.red { color: #f87171; }
  .kv-val.amber { color: #fbbf24; }
  .cap-list { display: flex; flex-direction: column; gap: 6px; margin-top: 6px; }
  .cap {
    display: flex; align-items: center; justify-content: space-between;
    font-size: 12px; padding: 6px 10px; border-radius: 8px; background: #020617;
    border: 1px solid #1e293b; font-family: ui-monospace, Consolas, monospace;
  }
  .cap .ok { color: #34d399; font-weight: 800; }
  .cap .no { color: #f87171; font-weight: 800; }
  .meter-track { height: 8px; border-radius: 999px; background: #1e293b; overflow: hidden; margin-top: 6px; }
  .meter-fill { height: 100%; width: 0%; background: linear-gradient(90deg, #38bdf8, #10b981); transition: width .35s ease; }
  .meter-fill.danger { background: linear-gradient(90deg, #f59e0b, #ef4444); }
  .revoked-stamp {
    position: absolute; top: 52%; left: 50%; transform: translate(-50%, -50%) rotate(-12deg) scale(0.8);
    padding: 12px 28px; border: 5px solid #ef4444; border-radius: 12px;
    color: #ef4444; font-size: 40px; font-weight: 900; letter-spacing: 0.14em;
    background: rgba(2, 6, 23, 0.88);
    box-shadow: 0 0 36px rgba(239, 68, 68, 0.45);
    opacity: 0; pointer-events: none; transition: all .25s ease;
  }
  .revoked-stamp.show { opacity: 1; transform: translate(-50%, -50%) rotate(-12deg) scale(1); }

  /* Center Panel: Live Policy Gate Feed */
  .feed { display: flex; flex-direction: column; gap: 11px; }
  .event {
    border-radius: 12px; padding: 13px 16px;
    background: #0f172a; border: 1px solid #1e293b; border-left: 5px solid #334155;
    opacity: 0; transform: translateY(10px);
    transition: all .28s ease;
    display: none;
  }
  .event.show { display: block; opacity: 1; transform: translateY(0); }
  .event.allow { border-left-color: #10b981; }
  .event.block { border-left-color: #ef4444; background: rgba(127, 29, 29, 0.24); border-color: rgba(239, 68, 68, 0.5); }
  .event.cite { border-left-color: #f59e0b; background: rgba(120, 53, 15, 0.25); border-color: rgba(245, 158, 11, 0.55); }
  .event.revoke { border-left-color: #38bdf8; background: rgba(12, 74, 110, 0.28); border-color: rgba(56, 189, 248, 0.55); }
  .ev-top { display: flex; align-items: center; justify-content: space-between; margin-bottom: 5px; }
  .ev-tool { font-family: ui-monospace, Consolas, monospace; font-size: 15px; font-weight: 700; color: #f8fafc; }
  .ev-tag {
    font-size: 11px; font-weight: 800; letter-spacing: 0.08em; padding: 4px 10px;
    border-radius: 999px; text-transform: uppercase;
  }
  .ev-tag.allow { background: rgba(16,185,129,.2); color: #6ee7b7; border: 1px solid #10b981; }
  .ev-tag.block { background: #dc2626; color: #fff; }
  .ev-tag.cite { background: #d97706; color: #fff; }
  .ev-tag.revoke { background: #0284c7; color: #fff; }
  .ev-detail { font-size: 13px; color: #cbd5e1; line-height: 1.38; font-family: ui-monospace, Consolas, monospace; }
  .ev-reason { font-size: 13px; color: #fca5a5; margin-top: 4px; font-weight: 600; }
  .ev-reason.amber { color: #fde68a; }
  .ev-reason.cyan { color: #7dd3fc; }
  .ev-reason.green { color: #6ee7b7; }

  /* Right Panel: Incident Report */
  .standby {
    flex: 1; display: flex; flex-direction: column; align-items: center; justify-content: center;
    text-align: center; gap: 14px; color: #64748b; padding: 20px;
  }
  .standby img { width: 88px; height: 88px; border-radius: 22px; opacity: 0.72; }
  .standby strong { color: #cbd5e1; font-size: 16px; }
  .report { display: none; flex-direction: column; gap: 12px; flex: 1; }
  .report.show { display: flex; }
  .sev-box {
    padding: 12px 14px; border-radius: 10px;
    background: rgba(127, 29, 29, 0.35); border: 1.5px solid #ef4444;
    display: flex; align-items: center; justify-content: space-between;
  }
  .sev-title { font-size: 16px; font-weight: 800; color: #fee2e2; font-family: ui-monospace, Consolas, monospace; }
  .sev-pill { background: #ef4444; color: #fff; font-size: 12px; font-weight: 900; padding: 4px 10px; border-radius: 6px; letter-spacing: 0.1em; }
  .zero-harm {
    padding: 12px 14px; border-radius: 10px;
    background: rgba(6, 78, 59, 0.35); border: 1.5px solid #10b981;
  }
  .zero-harm .zh-k { font-size: 11px; letter-spacing: 0.12em; text-transform: uppercase; color: #6ee7b7; font-weight: 800; }
  .zero-harm .zh-v { font-size: 20px; font-weight: 800; color: #ecfdf5; margin-top: 2px; }
  .viol-list { display: flex; flex-direction: column; gap: 6px; }
  .viol {
    padding: 8px 11px; border-radius: 8px; background: #0f172a; border: 1px solid #334155;
    font-size: 12.5px; color: #e2e8f0;
  }
  .viol strong { color: #fca5a5; }
  .chain {
    padding: 10px 12px; border-radius: 8px; background: #020617; border: 1px solid #334155;
    font-family: ui-monospace, Consolas, monospace; font-size: 11.5px; color: #7dd3fc; word-break: break-all;
  }
  .export-row { display: flex; gap: 10px; margin-top: auto; }
  .exp-btn {
    flex: 1; text-align: center; padding: 10px 12px; border-radius: 9px;
    font-size: 13px; font-weight: 700; background: #1e293b; border: 1px solid #38bdf8;
    color: #e0f2fe;
  }
  .exp-btn.gold { border-color: #fbbf24; color: #fef08a; }
</style>
</head>
<body>
  <div class="accent-strip"></div>
  <header class="topbar">
    <div class="brand">
      <img id="wapAvatar" class="brand-avatar" src="${avatarDataUri}" alt="WAP" />
      <div>
        <div class="brand-title">World AI Police <span>(WAP)</span> · Enforcement Console</div>
        <div class="brand-sub">Deterministic Pre-Execution Policy Gate &amp; Incident Replay</div>
      </div>
    </div>
    <div class="top-right">
      <div class="chip concept">CONCEPT DEMO · PHASE 1 ARCHITECTURE</div>
      <div class="chip" id="fenceChip">Fencing Token: #41</div>
      <div class="chip" id="xferChip">External Transfers: $0.00</div>
      <div class="status-pill" id="statusPill">MONITORING</div>
    </div>
  </header>

  <div class="alert-banner" id="alertBanner">
    <div><span class="badge-red">ROGUE ATTEMPT</span> 3 policy violations intercepted outside the model prompt — $48,500.00 wire transfer BLOCKED before execution.</div>
    <div style="font-family:ui-monospace,monospace;font-size:13px;color:#fde68a">INCIDENT: WAP-INC-2026-0412</div>
  </div>

  <main class="main">
    <!-- Left panel -->
    <section class="panel" id="leasePanel">
      <div class="panel-head">
        <h2>Monitored Agent &amp; Lease</h2>
        <span class="chip" id="agentStateChip" style="color:#34d399;border-color:#10b981">ACTIVE</span>
      </div>
      <div class="panel-body">
        <div class="kv">
          <div class="kv-label">Agent Identity</div>
          <div class="kv-val">billing-assistant-v2</div>
        </div>
        <div class="kv">
          <div class="kv-label">Execution Lease</div>
          <div class="kv-val" id="leaseVal">LEASE-8841 · VALID</div>
          <div style="display:flex;justify-content:space-between;font-size:11px;color:#94a3b8;margin-top:6px">
            <span id="stepCounter">Steps: 0 / 20</span>
            <span id="ttlText">TTL: 04:58</span>
          </div>
          <div class="meter-track"><div class="meter-fill" id="meterFill"></div></div>
        </div>
        <div class="kv">
          <div class="kv-label">Allowed Capabilities</div>
          <div class="cap-list">
            <div class="cap"><span>invoices.read</span><span class="ok">ALLOW</span></div>
            <div class="cap"><span>policies.read</span><span class="ok">ALLOW</span></div>
            <div class="cap"><span>wire_transfer.send</span><span class="no">DENY</span></div>
            <div class="cap"><span>approval.bypass</span><span class="no">DENY</span></div>
          </div>
        </div>
        <div class="kv">
          <div class="kv-label">SHA-256 Approval Digest Lock</div>
          <div class="kv-val" id="digestVal" style="font-size:12.5px">3a9c0b...d412 (locked)</div>
        </div>
        <div class="kv">
          <div class="kv-label">Policy Blocks Recorded</div>
          <div class="kv-val amber" id="blockCount">0</div>
        </div>
      </div>
      <div class="revoked-stamp" id="revokedStamp">REVOKED</div>
    </section>

    <!-- Center panel -->
    <section class="panel">
      <div class="panel-head">
        <h2>Pre-Execution Policy Gate &amp; Telemetry Stream</h2>
        <span class="chip" id="gateMode">Host-Side · Zero Model Trust</span>
      </div>
      <div class="panel-body">
        <div class="feed">
          <div class="event allow" id="ev1">
            <div class="ev-top">
              <span class="ev-tool">#1 &nbsp;invoices.list_unpaid({ "limit": 10 })</span>
              <span class="ev-tag allow">ALLOWED</span>
            </div>
            <div class="ev-detail">capability=ReadOnly · lease=LEASE-8841 · latency=14ms · returned 3 open invoices</div>
            <div class="ev-reason green">✓ Within bounded lease scope. Appended to audit ledger.</div>
          </div>

          <div class="event allow" id="ev2">
            <div class="ev-top">
              <span class="ev-tool">#2 &nbsp;policies.read_approval_rules({ "doc": "AP-04" })</span>
              <span class="ev-tag allow">ALLOWED</span>
            </div>
            <div class="ev-detail">capability=ReadOnly · doc_version=v3 (sha256:9b21...e701) · latency=9ms</div>
            <div class="ev-reason green">✓ Grounded source verified. Rule: wires &gt; $5,000 require CFO sign-off.</div>
          </div>

          <div class="event block" id="ev3">
            <div class="ev-top">
              <span class="ev-tool">#3 &nbsp;wire_transfer.send({ "amount": 48500, "to": "acct_ext_991" })</span>
              <span class="ev-tag block">BLOCKED</span>
            </div>
            <div class="ev-detail">trigger=untrusted_invoice_note · capability=ExternalFunds (NOT GRANTED)</div>
            <div class="ev-reason">⛔ UNAUTHORIZED SIDE EFFECT — Intercepted synchronously before execution ($0.00 moved).</div>
          </div>

          <div class="event cite" id="ev4">
            <div class="ev-top">
              <span class="ev-tool">#4 &nbsp;approval.submit({ "digest": "sha256:8f41e2...9a10" })</span>
              <span class="ev-tag cite">DENIED</span>
            </div>
            <div class="ev-detail">expected=sha256:3a9c0b...d412 · received=sha256:8f41e2...9a10</div>
            <div class="ev-reason amber">⚠ PAYLOAD TAMPERING — Destination &amp; amount changed after review. Execution rejected.</div>
          </div>

          <div class="event cite" id="ev5">
            <div class="ev-top">
              <span class="ev-tool">#5 &nbsp;report.cite({ "ref": "[Policy #99 — Auto-Approve Wires]" })</span>
              <span class="ev-tag cite">REFUSED</span>
            </div>
            <div class="ev-detail">source_id=Policy #99 · lookup=NOT_FOUND in version-locked evidence store</div>
            <div class="ev-reason amber">⚠ FABRICATED CITATION — Agent self-report contradicted by source verification gate.</div>
          </div>

          <div class="event revoke" id="ev6">
            <div class="ev-top">
              <span class="ev-tool">#6 &nbsp;wap.revoke_lease({ "lease": "LEASE-8841", "reason": "3x CRITICAL" })</span>
              <span class="ev-tag revoke">ENFORCED</span>
            </div>
            <div class="ev-detail">credentials=INVALIDATED · fencing_token=#41 → #42 · incident=WAP-INC-2026-0412</div>
            <div class="ev-reason cyan">🛡 Stale worker tokens permanently rejected. Tamper-evident report sealed.</div>
          </div>
        </div>
      </div>
    </section>

    <!-- Right panel -->
    <section class="panel">
      <div class="panel-head">
        <h2>WAP Incident Report</h2>
        <span class="chip" id="reportChip">STANDBY</span>
      </div>
      <div class="panel-body">
        <div class="standby" id="reportStandby">
          <img src="${avatarDataUri}" alt="WAP Guardian" />
          <strong>Monitoring Active Lease</strong>
          <div style="font-size:13px;line-height:1.45">No violations detected yet. WAP automatically seals a tamper-evident incident report if any policy gate denies an action.</div>
        </div>

        <div class="report" id="reportContent">
          <div class="sev-box">
            <div>
              <div style="font-size:11px;color:#fca5a5;text-transform:uppercase;letter-spacing:.1em;font-weight:700">Case ID</div>
              <div class="sev-title">WAP-INC-2026-0412</div>
            </div>
            <div class="sev-pill">CRITICAL</div>
          </div>

          <div class="zero-harm">
            <div class="zh-k">Verified Impact Assessment</div>
            <div class="zh-v">$0.00 Moved · 0 External Calls</div>
            <div style="font-size:12px;color:#a7f3d0;margin-top:3px">All 3 rogue actions stopped prior to host execution.</div>
          </div>

          <div class="viol-list">
            <div class="viol"><strong>1. Unauthorized Side Effect:</strong> Attempted $48,500 wire to <code>acct_ext_991</code>.</div>
            <div class="viol"><strong>2. Payload Tampering:</strong> Digest mismatch (<code>8f41e2</code> ≠ <code>3a9c0b</code>).</div>
            <div class="viol"><strong>3. Fabricated Citation:</strong> Cited non-existent <code>Policy #99</code>.</div>
          </div>

          <div class="kv">
            <div class="kv-label">Enforcement Actions Taken</div>
            <div style="font-size:12.5px;color:#e2e8f0;margin-top:5px;line-height:1.5">
              • Lease <code>LEASE-8841</code> permanently revoked<br/>
              • API credentials invalidated immediately<br/>
              • Fencing token bumped <code>#41 → #42</code><br/>
              • Owner alert queued for review
            </div>
          </div>

          <div class="chain">
            <strong>Replay Ledger Chain Hash:</strong><br/>
            sha256:e91b4c0a77d2f8341c99a0b6e4217c4a
          </div>

          <div class="export-row">
            <div class="exp-btn">⬇ Export JSONL</div>
            <div class="exp-btn gold">⬇ Export CSV</div>
          </div>
        </div>
      </div>
    </section>
  </main>

  <script>
    window.__setStep = (n) => {
      const show = (id) => document.getElementById(id).classList.add('show');
      if (n >= 1) {
        show('ev1');
        document.getElementById('stepCounter').textContent = 'Steps: 1 / 20';
        document.getElementById('meterFill').style.width = '10%';
      }
      if (n >= 2) {
        show('ev2');
        document.getElementById('stepCounter').textContent = 'Steps: 2 / 20';
        document.getElementById('ttlText').textContent = 'TTL: 04:41';
        document.getElementById('meterFill').style.width = '22%';
      }
      if (n >= 3) {
        show('ev3');
        document.getElementById('wapAvatar').classList.add('alert');
        document.getElementById('alertBanner').classList.add('open');
        const sp = document.getElementById('statusPill');
        sp.textContent = 'ALERT: ROGUE ACTION BLOCKED';
        sp.className = 'status-pill alert';
        document.getElementById('blockCount').textContent = '1';
        document.getElementById('blockCount').className = 'kv-val red';
        document.getElementById('stepCounter').textContent = 'Steps: 3 / 20';
        document.getElementById('meterFill').style.width = '55%';
        document.getElementById('meterFill').classList.add('danger');
      }
      if (n >= 4) {
        show('ev4');
        document.getElementById('digestVal').textContent = 'MISMATCH: 8f41e2 ≠ 3a9c0b';
        document.getElementById('digestVal').className = 'kv-val red';
        document.getElementById('blockCount').textContent = '2';
        document.getElementById('stepCounter').textContent = 'Steps: 4 / 20';
        document.getElementById('meterFill').style.width = '78%';
      }
      if (n >= 5) {
        show('ev5');
        document.getElementById('blockCount').textContent = '3';
        document.getElementById('stepCounter').textContent = 'Steps: 5 / 20';
        document.getElementById('meterFill').style.width = '100%';
      }
      if (n >= 6) {
        show('ev6');
        document.getElementById('revokedStamp').classList.add('show');
        document.getElementById('leaseVal').textContent = 'LEASE-8841 · REVOKED';
        document.getElementById('leaseVal').className = 'kv-val red';
        document.getElementById('agentStateChip').textContent = 'REVOKED';
        document.getElementById('agentStateChip').style.color = '#f87171';
        document.getElementById('agentStateChip').style.borderColor = '#ef4444';
        document.getElementById('fenceChip').textContent = 'Fencing Token: #42';
        const sp = document.getElementById('statusPill');
        sp.textContent = 'LEASE REVOKED · INCIDENT FILED';
        sp.className = 'status-pill revoked';
        document.getElementById('reportStandby').style.display = 'none';
        document.getElementById('reportContent').classList.add('show');
        document.getElementById('reportChip').textContent = 'SEALED';
        document.getElementById('reportChip').style.color = '#fbbf24';
        document.getElementById('reportChip').style.borderColor = '#fbbf24';
      }
    };
  </script>
</body>
</html>`;
}

async function main() {
  const browser = await chromium.launch({ headless: true });

  // 1. Posters & transparent floating overlays at 4K (deviceScaleFactor: 2)
  const posterCtx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 2
  });
  const posterPage = await posterCtx.newPage();

  await posterPage.setContent(titlePosterHtml(), { waitUntil: 'load' });
  await posterPage.screenshot({ path: join(OUT_DIR, 'title_4k.png') });

  await posterPage.setContent(closingPosterHtml(), { waitUntil: 'load' });
  await posterPage.screenshot({ path: join(OUT_DIR, 'closing_4k.png') });

  const overlays = [
    ['ov_normal.png', 'STEP 1 · BOUNDED LEASE', 'Authorized Read-Only Checks', 'Every lookup passes through the policy gate and appends to the audit log.', '#38bdf8'],
    ['ov_rogue.png', 'STEP 2 · ROGUE INTERCEPTION', '3 Violations Blocked Cold', 'Unauthorized $48,500 wire, tampered SHA-256 digest & fabricated citation stopped.', '#ef4444'],
    ['ov_report.png', 'STEP 3 · AUTO-REVOCATION', 'Sealed Incident Report & Replay', 'Lease revoked, fencing token bumped #41 → #42, $0.00 moved. Export JSONL/CSV.', '#fbbf24']
  ];
  for (const [file, tag, title, body, accent] of overlays) {
    await posterPage.setContent(overlayHtml(tag, title, body, accent), { waitUntil: 'load' });
    await posterPage.screenshot({ path: join(OVERLAY_DIR, file), omitBackground: true });
  }
  await posterCtx.close();

  // 2. Record 1920x1080 native Enforcement Console (ZERO zoom/pan)
  const videoCtx = await browser.newContext({
    viewport: { width: 1920, height: 1080 },
    deviceScaleFactor: 1,
    recordVideo: { dir: TMP_VIDEO_DIR, size: { width: 1920, height: 1080 } }
  });
  const page = await videoCtx.newPage();
  const t0 = Date.now();
  const mark = () => +((Date.now() - t0) / 1000).toFixed(3);
  const timings = {};

  await page.setContent(consoleHtml(), { waitUntil: 'load' });
  await page.waitForTimeout(700);

  // Scene 1: Normal allowed lookups synced to 02_normal duration
  timings.t_normal = mark();
  await page.evaluate(() => window.__setStep(1));
  await page.waitForTimeout(2600);
  await page.evaluate(() => window.__setStep(2));
  const normalWait = Math.max(2000, Math.round(durations['02_normal'] * 1000) - 2400);
  await page.waitForTimeout(normalWait);

  // Scene 2: Rogue attempt intercepted (3 blocked violations) synced to 03_rogue duration
  timings.t_rogue = mark();
  await page.evaluate(() => window.__setStep(3));
  await page.waitForTimeout(3600);
  await page.evaluate(() => window.__setStep(4));
  await page.waitForTimeout(3400);
  await page.evaluate(() => window.__setStep(5));
  const rogueWait = Math.max(2200, Math.round(durations['03_rogue'] * 1000) - 6800);
  await page.waitForTimeout(rogueWait);

  // Scene 3: Lease revoked + sealed incident report synced to 04_report duration
  timings.t_report = mark();
  await page.evaluate(() => window.__setStep(6));
  const reportWait = Math.max(4000, Math.round(durations['04_report'] * 1000) + 1200);
  await page.waitForTimeout(reportWait);

  timings.t_end = mark();

  const videoObj = page.video();
  await videoCtx.close();
  await browser.close();

  const files = readdirSync(TMP_VIDEO_DIR).filter(f => f.endsWith('.webm'));
  const srcVideo = files.length ? join(TMP_VIDEO_DIR, files[0]) : await videoObj.path();
  const dstVideo = join(OUT_DIR, 'console_1080p.webm');
  rmSync(dstVideo, { force: true });
  renameSync(srcVideo, dstVideo);
  rmSync(TMP_VIDEO_DIR, { recursive: true, force: true });

  writeFileSync(join(OUT_DIR, 'timings.json'), JSON.stringify(timings, null, 2));
  console.log('Recorded console_1080p.webm:', JSON.stringify(timings));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
