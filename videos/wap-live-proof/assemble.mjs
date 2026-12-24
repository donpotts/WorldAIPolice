import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { join } from 'node:path';

const DIR = 'h:/repos/WorldAIPolice/videos/wap-live-proof';
const AUDIO_DIR = join(DIR, 'audio');
const OVERLAY_DIR = join(DIR, 'overlays');
const FINAL_MP4 = 'h:/repos/WorldAIPolice/videos/wap-live-proof-4k.mp4';
const FINAL_VTT = 'h:/repos/WorldAIPolice/videos/wap-live-proof-4k.vtt';

const timings = JSON.parse(readFileSync(join(DIR, 'timings.json'), 'utf8'));
const durations = JSON.parse(readFileSync(join(AUDIO_DIR, 'durations.json'), 'utf8'));
const script = JSON.parse(readFileSync(join(AUDIO_DIR, 'script.json'), 'utf8'));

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

const VOCAL_CHAIN = 'highpass=f=75,acompressor=threshold=-18dB:ratio=2.2:attack=10:release=120,volume=1.15';

// 1. Title segment (4K 30fps)
const titleDur = +(durations['01_title'] + 0.8).toFixed(3);
const titleMp4 = join(DIR, 'seg_title.mp4');
runFfmpeg([
  '-loop', '1', '-t', String(titleDur), '-i', join(DIR, 'title_4k.png'),
  '-i', join(AUDIO_DIR, '01_title.mp3'),
  '-filter_complex',
  `[0:v]fps=30,format=yuv420p[v];[1:a]${VOCAL_CHAIN},adelay=200|200,apad=whole_dur=${titleDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a]`,
  '-map', '[v]', '-map', '[a]',
  '-t', String(titleDur),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k',
  titleMp4
]);

// 1b. CoachKit CBT Lead-In Card (4K 30fps)
const leadinDur = +(durations['01b_leadin'] + 0.8).toFixed(3);
const leadinMp4 = join(DIR, 'seg_leadin.mp4');
runFfmpeg([
  '-loop', '1', '-t', String(leadinDur), '-i', join(DIR, 'leadin_4k.png'),
  '-i', join(AUDIO_DIR, '01b_leadin.mp3'),
  '-filter_complex',
  `[0:v]fps=30,format=yuv420p[v];[1:a]${VOCAL_CHAIN},adelay=200|200,apad=whole_dur=${leadinDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a]`,
  '-map', '[v]', '-map', '[a]',
  '-t', String(leadinDur),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k',
  leadinMp4
]);

// 2. Real Live App segment (1920x1080 -> 3840x2160 Lanczos, ZERO zoom/pan)
const liveWebm = join(DIR, 'live_app_1080p.webm');
const cDur = ffprobeDuration(liveWebm);

const tNormal = timings.t_normal ?? 0.7;
const tRogue = timings.t_rogue ?? 10.0;
const tRevoke = timings.t_revoke ?? 25.0;

const aNormal = tNormal;
const aRogue = Math.max(aNormal + durations['02_normal'] + 0.25, tRogue);
const aRevoke = Math.max(aRogue + durations['03_rogue'] + 0.25, tRevoke);

const minDur = Math.max(cDur, aRevoke + durations['04_revoke'] + 0.8);
const padSec = Math.max(0, +(minDur - cDur).toFixed(3));
const finalLiveDur = +(cDur + padSec).toFixed(3);

const dNormalMs = Math.round(aNormal * 1000);
const dRogueMs = Math.round(aRogue * 1000);
const dRevokeMs = Math.round(aRevoke * 1000);

const liveMp4 = join(DIR, 'seg_live.mp4');
const tpadFilter = padSec > 0 ? `,tpad=stop_mode=clone:stop_duration=${padSec}` : '';

const filterComplex = [
  `[0:v]fps=30,scale=3840:2160:flags=lanczos${tpadFilter},format=yuv420p[v]`,
  `[1:a]${VOCAL_CHAIN},adelay=${dNormalMs}|${dNormalMs},apad=whole_dur=${finalLiveDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a1]`,
  `[2:a]${VOCAL_CHAIN},adelay=${dRogueMs}|${dRogueMs},apad=whole_dur=${finalLiveDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a2]`,
  `[3:a]${VOCAL_CHAIN},adelay=${dRevokeMs}|${dRevokeMs},apad=whole_dur=${finalLiveDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a3]`,
  `[a1][a2][a3]amix=inputs=3:normalize=0:dropout_transition=0,alimiter=limit=0.95[a]`
].join(';');

runFfmpeg([
  '-i', liveWebm,
  '-i', join(AUDIO_DIR, '02_normal.mp3'),
  '-i', join(AUDIO_DIR, '03_rogue.mp3'),
  '-i', join(AUDIO_DIR, '04_revoke.mp3'),
  '-filter_complex', filterComplex,
  '-map', '[v]', '-map', '[a]',
  '-t', String(finalLiveDur),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k',
  liveMp4
]);

// 3. Verbatim Terminal Proof (4K 30fps, ZERO zoom/pan)
const testsDur = +(durations['05_tests'] + 1.0).toFixed(3);
const testsMp4 = join(DIR, 'seg_tests.mp4');
runFfmpeg([
  '-loop', '1', '-t', String(testsDur), '-i', join(DIR, 'terminal_4k.png'),
  '-loop', '1', '-t', String(testsDur), '-i', join(OVERLAY_DIR, 'ov_tests.png'),
  '-i', join(AUDIO_DIR, '05_tests.mp3'),
  '-filter_complex',
  `[0:v][1:v]overlay=0:0,fps=30,format=yuv420p[v];[2:a]${VOCAL_CHAIN},adelay=200|200,apad=whole_dur=${testsDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a]`,
  '-map', '[v]', '-map', '[a]',
  '-t', String(testsDur),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k',
  testsMp4
]);

// 4. Ask2App Closing Screen (4K 30fps)
const closeDur = +(durations['06_closing'] + 1.0).toFixed(3);
const closeMp4 = join(DIR, 'seg_closing.mp4');
runFfmpeg([
  '-loop', '1', '-t', String(closeDur), '-i', join(DIR, 'closing_4k.png'),
  '-i', join(AUDIO_DIR, '06_closing.mp3'),
  '-filter_complex',
  `[0:v]fps=30,format=yuv420p[v];[1:a]${VOCAL_CHAIN},adelay=200|200,apad=whole_dur=${closeDur},aformat=sample_fmts=fltp:sample_rates=48000:channel_layouts=stereo[a]`,
  '-map', '[v]', '-map', '[a]',
  '-t', String(closeDur),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '18', '-pix_fmt', 'yuv420p',
  '-c:a', 'aac', '-b:a', '192k',
  closeMp4
]);

// 5. Concatenate into final 4K MP4
const concatList = join(DIR, 'concat.txt');
writeFileSync(concatList, [
  `file '${titleMp4.replace(/\\/g, '/')}'`,
  `file '${leadinMp4.replace(/\\/g, '/')}'`,
  `file '${liveMp4.replace(/\\/g, '/')}'`,
  `file '${testsMp4.replace(/\\/g, '/')}'`,
  `file '${closeMp4.replace(/\\/g, '/')}'`
].join('\n'));

runFfmpeg([
  '-f', 'concat', '-safe', '0', '-i', concatList,
  '-c:v', 'copy', '-c:a', 'copy',
  '-movflags', '+faststart',
  FINAL_MP4
]);

// 6. Synchronized WebVTT captions
const cues = [
  { start: 0.2, end: 0.2 + durations['01_title'], text: script['01_title'] },
  { start: titleDur + 0.2, end: titleDur + 0.2 + durations['01b_leadin'], text: script['01b_leadin'] },
  { start: titleDur + leadinDur + aNormal, end: titleDur + leadinDur + aNormal + durations['02_normal'], text: script['02_normal'] },
  { start: titleDur + leadinDur + aRogue, end: titleDur + leadinDur + aRogue + durations['03_rogue'], text: script['03_rogue'] },
  { start: titleDur + leadinDur + aRevoke, end: titleDur + leadinDur + aRevoke + durations['04_revoke'], text: script['04_revoke'] },
  { start: titleDur + leadinDur + finalLiveDur + 0.2, end: titleDur + leadinDur + finalLiveDur + 0.2 + durations['05_tests'], text: script['05_tests'] },
  { start: titleDur + leadinDur + finalLiveDur + testsDur + 0.2, end: titleDur + leadinDur + finalLiveDur + testsDur + 0.2 + durations['06_closing'], text: script['06_closing'] }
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
const meta = { titleDur, leadinDur, finalLiveDur, testsDur, closeDur, finalDur, tNormal, tRogue, tRevoke, aNormal, aRogue, aRevoke };
writeFileSync(join(DIR, 'final_meta.json'), JSON.stringify(meta, null, 2));
console.log(`FINAL_MP4: ${FINAL_MP4} (${finalDur.toFixed(2)}s)`);
console.log(`FINAL_VTT: ${FINAL_VTT}`);
