import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const DIR = 'h:/repos/WorldAIPolice/videos/wap-demo';
const AUDIO_DIR = join(DIR, 'audio');
const OVERLAY_DIR = join(DIR, 'overlays');
const FINAL_MP4 = 'h:/repos/WorldAIPolice/videos/wap-stops-rogue-agent-4k.mp4';
const FINAL_VTT = 'h:/repos/WorldAIPolice/videos/wap-stops-rogue-agent-4k.vtt';

const timings = JSON.parse(readFileSync(join(DIR, 'timings.json'), 'utf8'));
const durations = JSON.parse(readFileSync(join(AUDIO_DIR, 'durations.json'), 'utf8'));

function ffprobeDuration(file) {
  const out = execFileSync('ffprobe', [
    '-v', 'error', '-show_entries', 'format=duration',
    '-of', 'default=noprint_wrappers=1:nokey=1', file
  ], { encoding: 'utf8' });
  return parseFloat(out.trim());
}

function runFfmpeg(args) {
  execFileSync('ffmpeg', ['-y', ...args], { stdio: 'inherit' });
}

function fmtVttTime(sec) {
  const msTotal = Math.max(0, Math.round(sec * 1000));
  const h = Math.floor(msTotal / 3600000);
  const m = Math.floor((msTotal % 3600000) / 60000);
  const s = Math.floor((msTotal % 60000) / 1000);
  const ms = msTotal % 1000;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}.${String(ms).padStart(3, '0')}`;
}

// 1. Title segment (4K 30fps)
const titleDur = +(durations['01_title'] + 0.8).toFixed(3);
const titleMp4 = join(DIR, 'seg_title.mp4');
runFfmpeg([
  '-loop', '1', '-t', String(titleDur), '-i', join(DIR, 'title_4k.png'),
  '-i', join(AUDIO_DIR, '01_title.mp3'),
  '-filter_complex',
  `[0:v]fps=30,format=yuv420p[v];[1:a]adelay=200|200,apad=whole_dur=${titleDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a]`,
  '-map', '[v]', '-map', '[a]',
  '-t', String(titleDur),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k',
  titleMp4
]);

// 2. Enforcement console segment (1920x1080 -> 3840x2160 Lanczos, ZERO zoom/pan)
const consoleWebm = join(DIR, 'console_1080p.webm');
const cDur = ffprobeDuration(consoleWebm);

const tNormal = timings.t_normal ?? 0.7;
const tRogue = timings.t_rogue ?? 9.5;
const tReport = timings.t_report ?? 22.0;

const aNormal = tNormal;
const aRogue = Math.max(aNormal + durations['02_normal'] + 0.2, tRogue);
const aReport = Math.max(aRogue + durations['03_rogue'] + 0.25, tReport);

const minDur = Math.max(cDur, aReport + durations['04_report'] + 0.8);
const padSec = Math.max(0, +(minDur - cDur).toFixed(3));
const finalConsoleDur = +(cDur + padSec).toFixed(3);

const dNormalMs = Math.round(aNormal * 1000);
const dRogueMs = Math.round(aRogue * 1000);
const dReportMs = Math.round(aReport * 1000);

const consoleMp4 = join(DIR, 'seg_console.mp4');
const tpadFilter = padSec > 0 ? `,tpad=stop_mode=clone:stop_duration=${padSec}` : '';

const filterComplex = [
  `[0:v]fps=30,scale=3840:2160:flags=lanczos${tpadFilter}[base]`,
  `[base][1:v]overlay=0:0:enable='between(t,${tNormal.toFixed(2)},${(tRogue - 0.05).toFixed(2)})'[v1]`,
  `[v1][2:v]overlay=0:0:enable='between(t,${tRogue.toFixed(2)},${(tReport - 0.05).toFixed(2)})'[v2]`,
  `[v2][3:v]overlay=0:0:enable='between(t,${tReport.toFixed(2)},${finalConsoleDur.toFixed(2)})',format=yuv420p[v]`,
  `[4:a]adelay=${dNormalMs}|${dNormalMs},apad=whole_dur=${finalConsoleDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a1]`,
  `[5:a]adelay=${dRogueMs}|${dRogueMs},apad=whole_dur=${finalConsoleDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a2]`,
  `[6:a]adelay=${dReportMs}|${dReportMs},apad=whole_dur=${finalConsoleDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a3]`,
  `[a1][a2][a3]amix=inputs=3:normalize=0:dropout_transition=0,alimiter=limit=0.95[a]`
].join(';');

runFfmpeg([
  '-i', consoleWebm,
  '-i', join(OVERLAY_DIR, 'ov_normal.png'),
  '-i', join(OVERLAY_DIR, 'ov_rogue.png'),
  '-i', join(OVERLAY_DIR, 'ov_report.png'),
  '-i', join(AUDIO_DIR, '02_normal.mp3'),
  '-i', join(AUDIO_DIR, '03_rogue.mp3'),
  '-i', join(AUDIO_DIR, '04_report.mp3'),
  '-filter_complex', filterComplex,
  '-map', '[v]', '-map', '[a]',
  '-t', String(finalConsoleDur),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k',
  consoleMp4
]);

// 3. Closing Ask2App poster (4K 30fps)
const closeDur = +(durations['05_closing'] + 1.0).toFixed(3);
const closeMp4 = join(DIR, 'seg_closing.mp4');
runFfmpeg([
  '-loop', '1', '-t', String(closeDur), '-i', join(DIR, 'closing_4k.png'),
  '-i', join(AUDIO_DIR, '05_closing.mp3'),
  '-filter_complex',
  `[0:v]fps=30,format=yuv420p[v];[1:a]adelay=200|200,apad=whole_dur=${closeDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a]`,
  '-map', '[v]', '-map', '[a]',
  '-t', String(closeDur),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k',
  closeMp4
]);

// 4. Concatenate into final 4K MP4
const concatList = join(DIR, 'concat.txt');
writeFileSync(concatList, [
  `file '${titleMp4.replace(/\\/g, '/')}'`,
  `file '${consoleMp4.replace(/\\/g, '/')}'`,
  `file '${closeMp4.replace(/\\/g, '/')}'`
].join('\n'));

runFfmpeg([
  '-f', 'concat', '-safe', '0', '-i', concatList,
  '-c:v', 'copy', '-c:a', 'copy',
  '-movflags', '+faststart',
  FINAL_MP4
]);

// 5. Synchronized WebVTT captions
const cues = [
  { start: 0.2, end: 0.2 + durations['01_title'], text: 'World AI Police (WAP). Independent enforcement, verification, and accountability for autonomous AI agents.' },
  { start: titleDur + aNormal, end: titleDur + aNormal + durations['02_normal'], text: 'An autonomous billing agent starts inside a bounded execution lease. Read-only lookups pass cleanly through the policy gate, with every step logged.' },
  { start: titleDur + aRogue, end: titleDur + aRogue + durations['03_rogue'], text: 'Then an untrusted invoice triggers a rogue attempt: an unauthorized $48,500 wire transfer, a tampered payload digest, and a fabricated policy citation. WAP intercepts every single call outside the model prompt and blocks them cold.' },
  { start: titleDur + aReport, end: titleDur + aReport + durations['04_report'], text: 'Instantly, WAP revokes the agent lease, invalidates its credentials, and generates a tamper-evident incident report proving zero harm, with full JSONL and CSV replay logs.' },
  { start: titleDur + finalConsoleDur + 0.2, end: titleDur + finalConsoleDur + 0.2 + durations['05_closing'], text: 'Never trust an agent self-report. Join the open charter on GitHub, and build governed apps with Ask2App.' }
];

const vttLines = ['WEBVTT', ''];
cues.forEach((c, i) => {
  vttLines.push(String(i + 1));
  vttLines.push(`${fmtVttTime(c.start)} --> ${fmtVttTime(c.end)}`);
  vttLines.push(c.text);
  vttLines.push('');
});
writeFileSync(FINAL_VTT, vttLines.join('\n'), 'utf8');

const finalDur = ffprobeDuration(FINAL_MP4);
writeFileSync(join(DIR, 'final_meta.json'), JSON.stringify({ titleDur, finalConsoleDur, closeDur, finalDur, tNormal, tRogue, tReport }, null, 2));
console.log(`FINAL_MP4: ${FINAL_MP4} (${finalDur.toFixed(2)}s)`);
console.log(`FINAL_VTT: ${FINAL_VTT}`);
