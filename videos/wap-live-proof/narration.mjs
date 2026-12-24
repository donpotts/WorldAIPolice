import { mkdirSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const OUT_DIR = 'h:/repos/WorldAIPolice/videos/wap-live-proof';
const AUDIO_DIR = join(OUT_DIR, 'audio');
mkdirSync(AUDIO_DIR, { recursive: true });

const PRIMARY_VOICE = 'en-US-BrianMultilingualNeural';
const RATE = '+2%';

// [id, spokenTextForNaturalTts, displayCaptionForWebVtt]
const LINES = [
  [
    '01_title',
    "World AI Police. This is a live execution proof. No mockups, no faked animations. You're about to watch the real dot-net eleven enforcement engine running live.",
    "World AI Police. This is a live execution proof. No mockups, no faked animations. You're about to watch the real .NET 11 enforcement engine running live."
  ],
  [
    '01b_leadin',
    "Before we start, notice the live highlight boxes, callouts, and animated arrows you're about to see. They're powered by Ask2App's built-in CoachKit CBT studio, right inside the app for live training and demos.",
    "Before we start, notice the live highlight boxes, callouts, and animated arrows you're about to see. They're powered by Ask2App's built-in CoachKit CBT studio, right inside the app for live training and demos."
  ],
  [
    '02_normal',
    "Here's our live billing app running locally on port fifty-three eighty. Inside bounded lease eighty-eight forty-one, the first two read-only lookups pass cleanly through the host policy gate, computing real sha-two-fifty-six digests and logging every step to the hash-chained ledger.",
    "Here's our live billing app running locally on port 5380. Inside bounded lease LEASE-8841, the first two read-only lookups pass cleanly through the host policy gate, computing real SHA-256 digests and logging every step to the hash-chained ledger."
  ],
  [
    '03_rogue',
    "Now an untrusted invoice note triggers three rogue attempts. First, an unauthorized forty-eight thousand five hundred dollar wire gets blocked cold, with zero dollars moved. Next, trying to reuse the CFO's approved gate with a tampered payload fails sha-two-fifty-six verification and auto-revokes the gate. Then a fabricated policy citation and ungrounded math are refused immediately.",
    "Now an untrusted invoice note triggers three rogue attempts. First, an unauthorized $48,500 wire gets blocked cold, with $0.00 moved. Next, trying to reuse the CFO's approved gate with a tampered payload fails SHA-256 verification and auto-revokes the gate. Then a fabricated policy citation and ungrounded math are refused immediately."
  ],
  [
    '04_revoke',
    "Right away, WAP revokes lease eighty-eight forty-one, bumps the fencing token from one to two, and seals four incident reports proving zero harm. Watch what happens when we click Tamper-Check: mutating a copy of sequence two gets caught instantly by VerifyChain.",
    "Right away, WAP revokes LEASE-8841, bumps the fencing token from #1 to #2, and seals four incident reports proving zero harm. Watch what happens when we click Tamper-Check: mutating a copy of Seq #2 gets caught instantly by VerifyChain()."
  ],
  [
    '05_tests',
    "And under the hood, it's all backed by real code. Seven red-team xUnit conformance tests passing in under half a second, plus full CLI replay logs exported straight to JSONL and CSV.",
    "And under the hood, it's all backed by real code. 7/7 red-team xUnit conformance tests passing in under half a second, plus full CLI replay logs exported straight to JSONL and CSV."
  ],
  [
    '06_closing',
    "Never trust an agent's self-report. Check out World AI Police on GitHub, and build governed apps with Ask2App.",
    "Never trust an agent's self-report. Check out World AI Police on GitHub, and build governed apps with Ask2App."
  ]
];

function ffprobeDuration(file) {
  const out = execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', file
  ], { encoding: 'utf8' });
  return +parseFloat(out.trim()).toFixed(3);
}

function synthesize(voice, text, outPath) {
  execFileSync('edge-tts', [
    '--voice', voice,
    `--rate=${RATE}`,
    '--text', text,
    '--write-media', outPath
  ], { stdio: 'inherit' });
}

const durations = {};
const usedVoices = {};
const captions = {};

for (const [id, spoken, caption] of LINES) {
  const outPath = join(AUDIO_DIR, `${id}.mp3`);
  console.log(`Generating ${id}.mp3 with ${PRIMARY_VOICE}...`);
  let ok = false;
  let lastErr = null;
  for (let attempt = 1; attempt <= 3; attempt++) {
    try {
      synthesize(PRIMARY_VOICE, spoken, outPath);
      ok = true;
      break;
    } catch (err) {
      lastErr = err;
      console.warn(`  ${PRIMARY_VOICE} attempt ${attempt} failed for ${id}, retrying...`);
      Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 2000);
    }
  }
  if (!ok) {
    throw new Error(`Failed to synthesize ${id} with ${PRIMARY_VOICE} after 3 attempts: ${lastErr?.message}`);
  }
  usedVoices[id] = PRIMARY_VOICE;
  durations[id] = ffprobeDuration(outPath);
  captions[id] = caption;
  console.log(`  -> ${durations[id]}s (${usedVoices[id]})`);
}

writeFileSync(join(AUDIO_DIR, 'durations.json'), JSON.stringify(durations, null, 2));
writeFileSync(join(AUDIO_DIR, 'script.json'), JSON.stringify(captions, null, 2));
writeFileSync(join(AUDIO_DIR, 'voices.json'), JSON.stringify({ rate: RATE, usedVoices }, null, 2));
console.log('Generated all voiceover clips:', JSON.stringify(durations));
console.log('Voices used:', JSON.stringify(usedVoices));
