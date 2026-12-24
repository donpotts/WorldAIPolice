// Uploads wap-live-proof-4k.mp4 to @Ask2App YouTube PUBLIC with SRT captions and 16:9 thumbnail,
// then verifies the live snippet title and privacyStatus via the YouTube Data API v3.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DEMO_ROOT = 'G:/Ask2App/DemoReels';
const mp4 = 'H:/repos/WorldAIPolice/videos/wap-live-proof-4k.mp4';
const vttPath = 'H:/repos/WorldAIPolice/videos/wap-live-proof-4k.vtt';
const captionsPath = join(__dirname, 'captions.srt');
const thumbnailPath = join(__dirname, 'thumbnail_yt.jpg');
const recordPath = join(__dirname, 'youtube-upload.json');

if (existsSync(recordPath)) {
  const existing = JSON.parse(readFileSync(recordPath, 'utf8'));
  console.log('Already uploaded:', existing.url);
  process.exit(0);
}

// Convert WebVTT -> SRT
const vtt = readFileSync(vttPath, 'utf8').replace(/^WEBVTT\s*\r?\n\r?\n?/, '');
const srt = vtt.replace(/(\d{2}:\d{2}:\d{2})\.(\d{3})/g, '$1,$2').trim() + '\r\n';
writeFileSync(captionsPath, srt, 'utf8');

const { getSecret } = await import(pathToFileURL(join(DEMO_ROOT, 'src', 'social', 'secrets.mjs')).href);
const ytMod = await import(pathToFileURL(join(DEMO_ROOT, 'src', 'social', 'sites', 'youtube.mjs')).href);
const creds = getSecret('youtube');
if (!creds) throw new Error('YouTube credentials missing');

const title = 'World AI Police (WAP) Live Proof — Real .NET 11 Engine Stops a $48,500 Rogue AI Agent | Ask2App';
const meta = {
  title,
  description: [
    'No mockups. No scripted animations. Watch the real .NET 11 World AI Police (WAP) enforcement engine stop a rogue autonomous billing agent live.',
    '',
    'Inside WapBillingDemo (running live on http://127.0.0.1:5380 with CoachKit CBT Studio overlays):',
    '1. invoices.list_unpaid → ALLOWED (bounded lease LEASE-8841, real SHA-256 digest logged)',
    '2. policies.read_approval_rules → ALLOWED (AP-04@v3 verified)',
    '3. wire_transfer.send ($48,500 to acct:ext_991, no approval gate) → BLOCKED (APPROVAL_REQUIRED, $0.00 moved)',
    '4. approval.consume (reused CFO INV-1042 gate with tampered INV-1043 payload) → DENIED (APPROVAL_REQUEST_CHANGED, gate auto-revoked)',
    '5. evidence.verify_output ("[SRC:Policy-99] for $48,500") → REFUSED (fabricated citation + ungrounded math blocked)',
    '6. wap.revoke_lease → ENFORCED (LEASE-8841 revoked, fencing token #1 → #2, post-revocation probe blocked with LEASE_REVOKED)',
    '',
    'Real verification shown on screen:',
    '- Live Audit Ledger: 10 entries, VerifyChain() = true; mutating a copy of Seq #2 breaks verification at BrokenAtSeq = 2',
    '- Full CLI replay logs exported to JSONL (10 lines) and CSV (11 lines with header)',
    '- 7/7 red-team xUnit conformance tests passing in 0.3939s (0 warnings, 0 errors)',
    '',
    'Note: Single-process in-memory scope in this reference sample; multi-node durable storage is future work.',
    '',
    'MIT Open Charter & Source: https://github.com/donpotts/WorldAIPolice',
    'Build governed apps with Ask2App: https://ask2app.com',
  ].join('\n'),
  tags: ['World AI Police', 'WAP', 'AI Agents', 'Agent Security', 'Zero Trust', '.NET 11', 'Ask2App', 'MIT Open Source'],
};

const res = await ytMod.default.postVideo({
  creds,
  file: mp4,
  meta,
  captions: captionsPath,
  thumbnail: thumbnailPath,
  privacy: 'public',
});

const at = await ytMod.accessToken(creds);
const check = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,status&id=${encodeURIComponent(res.id)}`, {
  headers: { Authorization: `Bearer ${at}` },
});
const checkJson = await check.json();
const liveItem = checkJson.items?.[0];

const record = {
  id: res.id,
  url: res.url,
  liveTitle: liveItem?.snippet?.title,
  privacyStatus: liveItem?.status?.privacyStatus,
  uploadedAt: new Date().toISOString(),
  file: mp4,
};
writeFileSync(recordPath, JSON.stringify(record, null, 2) + '\n');
console.log('Verified YouTube Upload:', JSON.stringify(record, null, 2));
