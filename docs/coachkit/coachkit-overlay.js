// CoachKit Teaching Overlay Studio — 100% original in-app overlay controls, toolbar, property inspector,
// preview/record workflow, and IndexedDB-backed media uploads (images, video, Lottie JSON, Skia scripts).
(() => {
  if (window.CoachKitOverlay) return;
  window.CoachKitOverlayVersion = '2.0.0-beta.1';

  const CFG = window.CoachKitCbtConfig || {};
  const APP_ID = String(CFG.appId || 'app').replace(/[^a-zA-Z0-9_-]/g, '-');
  const ACTIVE_KEY = `${APP_ID}.cbt.overlays.active.v1`;
  const SCENES_KEY = `${APP_ID}.cbt.overlays.scenes.v1`;
  const DB_NAME = 'CoachKitMediaDB';
  const DB_STORE = 'media';

  // --- Built-in starter Lottie animation (zero-dependency animated pulse ring + check badge) ---
  const STARTER_LOTTIE = {
    v: '5.7.4',
    fr: 30,
    ip: 0,
    op: 60,
    w: 200,
    h: 200,
    nm: 'Teaching Pulse Ring',
    layers: [
      {
        ty: 4,
        nm: 'Outer Pulse',
        ip: 0,
        op: 60,
        ks: {
          a: { a: 0, k: [0, 0] },
          p: { a: 0, k: [100, 100] },
          s: {
            a: 1,
            k: [
              { t: 0, s: [60, 60] },
              { t: 45, s: [125, 125] },
              { t: 60, s: [60, 60] }
            ]
          },
          r: { a: 0, k: 0 },
          o: {
            a: 1,
            k: [
              { t: 0, s: [95] },
              { t: 45, s: [10] },
              { t: 60, s: [95] }
            ]
          }
        },
        shapes: [
          {
            ty: 'gr',
            nm: 'Ring',
            it: [
              { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [120, 120] } },
              { ty: 'st', c: { a: 0, k: [0.22, 0.74, 0.97, 1] }, w: { a: 0, k: 10 }, o: { a: 0, k: 100 } },
              { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }
            ]
          }
        ]
      },
      {
        ty: 4,
        nm: 'Core Badge',
        ip: 0,
        op: 60,
        ks: {
          a: { a: 0, k: [0, 0] },
          p: { a: 0, k: [100, 100] },
          s: {
            a: 1,
            k: [
              { t: 0, s: [92, 92] },
              { t: 15, s: [108, 108] },
              { t: 30, s: [92, 92] },
              { t: 60, s: [92, 92] }
            ]
          },
          r: { a: 0, k: 0 },
          o: { a: 0, k: 100 }
        },
        shapes: [
          {
            ty: 'gr',
            nm: 'Dot',
            it: [
              { ty: 'el', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [68, 68] } },
              { ty: 'fl', c: { a: 0, k: [0.31, 0.27, 0.9, 1] }, o: { a: 0, k: 100 } },
              { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 0 }, o: { a: 0, k: 100 } }
            ]
          },
          {
            ty: 'gr',
            nm: 'Star',
            it: [
              { ty: 'rc', p: { a: 0, k: [0, 0] }, s: { a: 0, k: [20, 20] }, r: { a: 0, k: 4 } },
              { ty: 'fl', c: { a: 0, k: [1, 1, 1, 1] }, o: { a: 0, k: 100 } },
              { ty: 'tr', p: { a: 0, k: [0, 0] }, a: { a: 0, k: [0, 0] }, s: { a: 0, k: [100, 100] }, r: { a: 0, k: 45 }, o: { a: 0, k: 100 } }
            ]
          }
        ]
      }
    ]
  };

  // --- Built-in Sound, Music & Celebration Presets ---
  const SOUND_PRESETS = [
    { id: 'chime', label: 'Chime' },
    { id: 'pop', label: 'Pop' },
    { id: 'click', label: 'Click' },
    { id: 'whoosh', label: 'Whoosh' },
    { id: 'ding', label: 'Ding' },
    { id: 'success', label: 'Success' },
    { id: 'alert', label: 'Alert' },
    { id: 'applause', label: 'Applause' }
  ];

  const MUSIC_PRESETS = [
    { id: 'upbeat-tech', label: 'Upbeat Tech', bpm: 116, notes: [261.63, 329.63, 392.00, 523.25, 293.66, 369.99, 440.00, 587.33] },
    { id: 'calm-focus', label: 'Calm Focus', bpm: 84, notes: [220.00, 261.63, 329.63, 392.00, 196.00, 246.94, 293.66, 392.00] },
    { id: 'corporate-bright', label: 'Corporate Bright', bpm: 110, notes: [293.66, 369.99, 440.00, 587.33, 329.63, 415.30, 493.88, 659.25] },
    { id: 'lofi-chill', label: 'Lo-Fi Chill', bpm: 78, notes: [246.94, 293.66, 369.99, 440.00, 220.00, 261.63, 329.63, 392.00] }
  ];

  const CELEBRATION_PRESETS = [
    { id: 'confetti', label: 'Confetti', icon: '🎊', banner: 'Great Job!' },
    { id: 'fireworks', label: 'Fireworks', icon: '🎆', banner: 'Woohoo!' },
    { id: 'sparkles', label: 'Sparkles', icon: '✨', banner: 'Well Done!' },
    { id: 'balloons', label: 'Balloons', icon: '🎈', banner: 'Awesome!' },
    { id: 'trophy', label: 'Trophy', icon: '🏆', banner: 'Milestone Complete!' }
  ];

  function getSharedAudioCtx() {
    try {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      if (!state.sharedAudioCtx || state.sharedAudioCtx.state === 'closed') {
        state.sharedAudioCtx = new AC();
      }
      if (state.sharedAudioCtx.state === 'suspended') {
        state.sharedAudioCtx.resume().catch(() => {});
      }
      return state.sharedAudioCtx;
    } catch {
      return null;
    }
  }

  function playSynthSound(preset = 'chime', volume = 0.6) {
    const ctx = getSharedAudioCtx();
    if (!ctx) return;
    const vol = clamp(Number(volume) || 0.6, 0.02, 1);
    const now = ctx.currentTime;
    const tone = (freq, start, dur, type = 'sine', peak = vol) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.linearRampToValueAtTime(peak, start + 0.012);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + dur + 0.02);
    };
    const noise = (start, dur, peak = vol * 0.35) => {
      const len = Math.max(1, Math.floor(ctx.sampleRate * dur));
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = ctx.createBufferSource();
      src.buffer = buf;
      const g = ctx.createGain();
      g.gain.setValueAtTime(peak, start);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dur);
      src.connect(g).connect(ctx.destination);
      src.start(start);
    };
    if (preset === 'pop') tone(520, now, 0.11, 'triangle', vol);
    else if (preset === 'click') tone(980, now, 0.045, 'square', vol * 0.35);
    else if (preset === 'whoosh') noise(now, 0.28, vol * 0.45);
    else if (preset === 'ding') { tone(880, now, 0.45, 'sine', vol); tone(1320, now + 0.02, 0.38, 'sine', vol * 0.4); }
    else if (preset === 'success') { tone(523.25, now, 0.18, 'triangle', vol); tone(659.25, now + 0.12, 0.18, 'triangle', vol); tone(783.99, now + 0.24, 0.32, 'triangle', vol); }
    else if (preset === 'alert') { tone(440, now, 0.12, 'sawtooth', vol * 0.4); tone(330, now + 0.14, 0.22, 'sawtooth', vol * 0.4); }
    else if (preset === 'applause') { for (let i = 0; i < 6; i++) noise(now + i * 0.09, 0.12, vol * 0.28); }
    else { tone(659.25, now, 0.32, 'sine', vol); tone(987.77, now + 0.08, 0.38, 'sine', vol * 0.55); }
  }

  function startMusicLoop(it) {
    stopMusicLoop(it.id);
    const customUrl = getMediaUrl(it);
    const vol = clamp(Number(it.volume ?? 0.45), 0.05, 1);
    if (customUrl && it.musicPreset === 'custom') {
      const a = new Audio(customUrl);
      a.loop = it.loop !== false;
      a.volume = it.fadeInSec > 0 ? 0.01 : vol;
      a.play().catch(() => {});
      if (it.fadeInSec > 0) {
        const steps = 12;
        let k = 0;
        const iv = setInterval(() => {
          k++;
          a.volume = clamp((k / steps) * vol, 0, vol);
          if (k >= steps) clearInterval(iv);
        }, (Number(it.fadeInSec) * 1000) / steps);
      }
      state.musicLoops.set(it.id, { audioEl: a, timer: null });
      getPlayState(it).playing = true;
      return;
    }
    const preset = MUSIC_PRESETS.find(p => p.id === it.musicPreset) || MUSIC_PRESETS[0];
    const bpm = clamp(Number(it.bpm) || preset.bpm || 116, 60, 160);
    const beatMs = Math.round((60 / bpm) * 500); // eighth-note pulse
    const initCtx = getSharedAudioCtx();
    if (initCtx && initCtx.state === 'suspended') initCtx.resume().catch(() => {});
    let step = 0;
    const playStep = () => {
      const ctx = getSharedAudioCtx();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      const freq = preset.notes[step % preset.notes.length];
      const now = ctx.currentTime;
      const isDownbeat = step % 4 === 0;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = it.musicPreset === 'calm-focus' ? 'sine' : 'triangle';
      osc.frequency.setValueAtTime(freq, now);
      const peak = clamp(vol * (isDownbeat ? 0.85 : 0.55), 0.05, 0.9);
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.linearRampToValueAtTime(peak, now + 0.015);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + (beatMs / 1000) * 1.6);
      osc.connect(gain).connect(ctx.destination);
      osc.start(now);
      osc.stop(now + (beatMs / 1000) * 1.7);
      if (isDownbeat && it.musicPreset !== 'calm-focus') {
        const bass = ctx.createOscillator();
        const bGain = ctx.createGain();
        bass.type = 'sine';
        bass.frequency.setValueAtTime(freq * 0.5, now);
        bGain.gain.setValueAtTime(0.0001, now);
        bGain.gain.linearRampToValueAtTime(clamp(vol * 0.48, 0.04, 0.6), now + 0.012);
        bGain.gain.exponentialRampToValueAtTime(0.0001, now + (beatMs / 1000) * 1.9);
        bass.connect(bGain).connect(ctx.destination);
        bass.start(now);
        bass.stop(now + (beatMs / 1000) * 2.0);
      }
      step++;
    };
    playStep();
    const timer = setInterval(playStep, beatMs);
    state.musicLoops.set(it.id, { timer, audioEl: null });
    getPlayState(it).playing = true;
  }

  function stopMusicLoop(id) {
    const entry = state.musicLoops.get(id);
    if (!entry) return;
    if (entry.timer) clearInterval(entry.timer);
    if (entry.audioEl) { entry.audioEl.pause(); entry.audioEl.src = ''; }
    state.musicLoops.delete(id);
    const it = state.items.find(x => x.id === id);
    if (it) getPlayState(it).playing = false;
  }

  function stopAllMusic() {
    for (const id of Array.from(state.musicLoops.keys())) stopMusicLoop(id);
  }

  // --- 60fps Celebration Particle Engine ---
  const CEL_COLORS = ['#38bdf8', '#818cf8', '#f59e0b', '#ec4899', '#22c55e', '#facc15', '#fb7185'];
  function spawnCelebrationBurst(it, countOverride) {
    const w = Math.max(80, Number(it.width) || 320);
    const h = Math.max(80, Number(it.height) || 220);
    const mult = it.intensity === 'high' ? 1.7 : (it.intensity === 'low' ? 0.55 : 1);
    const count = Math.round((countOverride || 42) * mult);
    const eff = it.celebrationEffect || 'confetti';
    const arr = state.celebrateParticles.get(it.id) || [];
    for (let i = 0; i < count; i++) {
      const ang = eff === 'fireworks' ? (Math.PI * 2 * i) / count : (-Math.PI / 2 + (Math.random() - 0.5) * 1.8);
      const spd = eff === 'balloons' ? (28 + Math.random() * 44) : (60 + Math.random() * 140);
      arr.push({
        x: eff === 'balloons' ? Math.random() * w : w / 2 + (Math.random() - 0.5) * (eff === 'sparkles' ? w * 0.8 : 24),
        y: eff === 'balloons' ? h + 10 : (eff === 'sparkles' ? Math.random() * h : h * 0.55),
        vx: eff === 'balloons' ? (Math.random() - 0.5) * 20 : Math.cos(ang) * spd,
        vy: eff === 'balloons' ? -spd : (eff === 'sparkles' ? -20 - Math.random() * 30 : Math.sin(ang) * spd - 35),
        size: eff === 'balloons' ? (12 + Math.random() * 10) : (5 + Math.random() * 7),
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() - 0.5) * 8,
        color: CEL_COLORS[i % CEL_COLORS.length],
        life: 0,
        maxLife: eff === 'balloons' ? 3.6 : (1.5 + Math.random() * 1.2)
      });
    }
    state.celebrateParticles.set(it.id, arr);
  }

  function renderCelebrationFrame(canvas, it, dt) {
    if (!canvas) return;
    const w = Math.max(80, Math.round(it.width || 320));
    const h = Math.max(80, Math.round(it.height || 220));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    let arr = state.celebrateParticles.get(it.id);
    if (!arr || (arr.length === 0 && it.loop !== false && getPlayState(it).playing)) {
      spawnCelebrationBurst(it, it.celebrationEffect === 'balloons' ? 14 : 36);
      arr = state.celebrateParticles.get(it.id) || [];
    }
    const eff = it.celebrationEffect || 'confetti';
    const next = [];
    for (const p of arr) {
      p.life += dt;
      if (p.life >= p.maxLife) continue;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (eff === 'confetti' || eff === 'fireworks' || eff === 'trophy') p.vy += 170 * dt;
      p.rot += p.vr * dt;
      const alpha = clamp(1 - p.life / p.maxLife, 0, 1);
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      if (eff === 'sparkles') {
        ctx.beginPath();
        for (let s = 0; s < 4; s++) {
          ctx.lineTo(0, -p.size);
          ctx.lineTo(p.size * 0.35, -p.size * 0.35);
          ctx.rotate(Math.PI / 2);
        }
        ctx.closePath();
        ctx.fill();
      } else if (eff === 'balloons') {
        ctx.rotate(-p.rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, p.size * 0.85, p.size, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.6)';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.moveTo(0, p.size);
        ctx.lineTo(0, p.size + 14);
        ctx.stroke();
      } else if (eff === 'fireworks') {
        ctx.beginPath();
        ctx.arc(0, 0, p.size * 0.55, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.fillRect(-p.size / 2, -p.size * 0.35, p.size, p.size * 0.7);
      }
      ctx.restore();
      next.push(p);
    }
    state.celebrateParticles.set(it.id, next);

    if (eff === 'trophy') {
      ctx.save();
      ctx.font = `${Math.round(Math.min(w, h) * 0.34)}px system-ui, sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('🏆', w / 2, h * 0.36);
      ctx.restore();
    }
  }

  // --- Built-in Skia 2D Command Script Presets ---
  const SKIA_PRESETS = {
    reticle: {
      name: 'Focus Reticle',
      width: 240,
      height: 240,
      duration: 2.0,
      loop: true,
      commands: [
        { op: 'clear' },
        { op: 'save' },
        { op: 'translate', x: 120, y: 120 },
        { op: 'rotate', degExpr: 't*360' },
        { op: 'drawArc', cx: 0, cy: 0, r: 86, startDeg: 0, sweepDeg: 240, stroke: '#38bdf8', strokeWidth: 8, cap: 'round' },
        { op: 'drawArc', cx: 0, cy: 0, r: 66, startDeg: 180, sweepDeg: 200, stroke: '#818cf8', strokeWidth: 6, cap: 'round' },
        { op: 'restore' },
        { op: 'drawCircle', cx: 120, cy: 120, rExpr: '22+sin*8', fill: 'rgba(56,189,248,0.28)', stroke: '#38bdf8', strokeWidth: 3 },
        { op: 'drawLine', x1: 120, y1: 14, x2: 120, y2: 36, stroke: '#f8fafc', strokeWidth: 3 },
        { op: 'drawLine', x1: 120, y1: 204, x2: 120, y2: 226, stroke: '#f8fafc', strokeWidth: 3 },
        { op: 'drawLine', x1: 14, y1: 120, x2: 36, y2: 120, stroke: '#f8fafc', strokeWidth: 3 },
        { op: 'drawLine', x1: 204, y1: 120, x2: 226, y2: 120, stroke: '#f8fafc', strokeWidth: 3 }
      ]
    },
    'progress-ring': {
      name: 'Progress Ring',
      width: 240,
      height: 240,
      duration: 3.0,
      loop: true,
      commands: [
        { op: 'clear' },
        { op: 'drawCircle', cx: 120, cy: 120, r: 84, stroke: 'rgba(148,163,184,0.35)', strokeWidth: 16 },
        { op: 'drawArc', cx: 120, cy: 120, r: 84, startDeg: -90, sweepDegExpr: 't*360', stroke: '#22c55e', strokeWidth: 16, cap: 'round' },
        { op: 'drawText', x: 120, y: 120, textExpr: 'pct', font: '700 36px system-ui, sans-serif', fill: '#f8fafc', align: 'center' }
      ]
    },
    'callout-wave': {
      name: 'Callout Wave',
      width: 240,
      height: 240,
      duration: 1.8,
      loop: true,
      commands: [
        { op: 'clear' },
        { op: 'drawCircle', cx: 120, cy: 120, rExpr: '20+t*90', stroke: '#f59e0b', strokeWidth: 5, alphaExpr: '1-t' },
        { op: 'drawCircle', cx: 120, cy: 120, rExpr: '20+t2*90', stroke: '#f59e0b', strokeWidth: 4, alphaExpr: '1-t2' },
        { op: 'drawCircle', cx: 120, cy: 120, r: 22, fill: '#f59e0b', stroke: '#ffffff', strokeWidth: 4 }
      ]
    }
  };

  // --- Safe IndexedDB Media Store ---
  let mediaDbPromise = null;
  function openMediaDb() {
    if (mediaDbPromise) return mediaDbPromise;
    mediaDbPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('IndexedDB unavailable'));
      const req = indexedDB.open(DB_NAME, 1);
      req.onupgradeneeded = () => {
        const db = req.result;
        if (!db.objectStoreNames.contains(DB_STORE)) {
          db.createObjectStore(DB_STORE, { keyPath: 'id' });
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
    return mediaDbPromise;
  }

  async function dbPutMedia(record) {
    try {
      const db = await openMediaDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).put(record);
        tx.oncomplete = () => resolve(record.id);
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      return null;
    }
  }

  async function dbGetMedia(id) {
    try {
      const db = await openMediaDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readonly');
        const req = tx.objectStore(DB_STORE).get(id);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch {
      return null;
    }
  }

  async function dbDeleteMedia(id) {
    try {
      const db = await openMediaDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(DB_STORE, 'readwrite');
        tx.objectStore(DB_STORE).delete(id);
        tx.oncomplete = () => resolve(true);
        tx.onerror = () => reject(tx.error);
      });
    } catch {
      return false;
    }
  }

  // --- Utilities ---
  let seqId = 1;
  function makeId(prefix = 'ov') {
    return `${prefix}-${Date.now().toString(36)}-${(seqId++).toString(36)}`;
  }

  function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
  function escHtml(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  // Safe HTML sanitizer for Rich Text / HTML boxes and pasted RTF/Word HTML
  const ALLOWED_RT_TAGS = new Set([
    'b', 'strong', 'i', 'em', 'u', 's', 'strike', 'span', 'div', 'p', 'br',
    'ul', 'ol', 'li', 'h1', 'h2', 'h3', 'code', 'pre', 'blockquote', 'mark', 'font', 'a'
  ]);
  const ALLOWED_RT_STYLES = new Set([
    'color', 'background-color', 'background', 'font-size', 'font-weight',
    'font-style', 'text-decoration', 'text-align'
  ]);
  function sanitizeRichHtml(raw) {
    const tpl = document.createElement('template');
    tpl.innerHTML = String(raw ?? '');
    function walk(node) {
      const children = Array.from(node.childNodes);
      for (const ch of children) {
        if (ch.nodeType === Node.COMMENT_NODE) {
          ch.remove();
          continue;
        }
        if (ch.nodeType !== Node.ELEMENT_NODE) continue;
        const tag = ch.tagName.toLowerCase();
        if (tag === 'script' || tag === 'style' || tag === 'iframe' || tag === 'object' || tag === 'embed' || tag === 'svg') {
          ch.remove();
          continue;
        }
        walk(ch);
        if (!ALLOWED_RT_TAGS.has(tag)) {
          while (ch.firstChild) node.insertBefore(ch.firstChild, ch);
          ch.remove();
          continue;
        }
        for (const attr of Array.from(ch.attributes)) {
          const name = attr.name.toLowerCase();
          if (name === 'style') {
            const safeParts = [];
            for (const part of attr.value.split(';')) {
              const idx = part.indexOf(':');
              if (idx < 0) continue;
              const k = part.slice(0, idx).trim().toLowerCase();
              const v = part.slice(idx + 1).trim();
              if (ALLOWED_RT_STYLES.has(k) && !/url\s*\(|expression\s*\(|javascript:/i.test(v)) {
                safeParts.push(`${k}: ${v}`);
              }
            }
            if (safeParts.length) ch.setAttribute('style', safeParts.join('; '));
            else ch.removeAttribute('style');
          } else if (tag === 'a' && name === 'href') {
            const val = attr.value.trim();
            if (/^(https?:|mailto:|\/|#)/i.test(val)) {
              ch.setAttribute('href', val);
              ch.setAttribute('target', '_blank');
              ch.setAttribute('rel', 'noopener noreferrer');
            } else {
              ch.removeAttribute('href');
            }
          } else if (tag === 'font' && (name === 'color' || name === 'size')) {
            // keep basic color/size for pasted RTF
          } else {
            ch.removeAttribute(attr.name);
          }
        }
      }
    }
    walk(tpl.content);
    return tpl.innerHTML;
  }

  function emit(name, detail) {
    try { window.dispatchEvent(new CustomEvent(name, { detail })); } catch {}
  }

  function defaultPropsForType(type, x, y, extra = {}) {
    const cx = Number.isFinite(x) ? Math.round(x) : Math.round(window.innerWidth * 0.35);
    const cy = Number.isFinite(y) ? Math.round(y) : Math.round(window.innerHeight * 0.28);
    const base = {
      id: extra.id || makeId(type),
      type,
      x: cx,
      y: cy,
      width: 220,
      height: 86,
      rotation: 0,
      zIndex: state.items.length + 1,
      route: '',
      anchorSelector: '',
      text: '',
      subtext: '',
      fill: '#0f172a',
      stroke: '#38bdf8',
      strokeWidth: 2,
      textColor: '#f8fafc',
      fontSize: 15,
      opacity: 1,
      borderRadius: 14,
      visible: true,
      stepOrder: 0,
      showAtSec: '',
      hideAtSec: '',
      animation: 'pop',
      arrowStyle: 'animated',
      symbol: 'click',
      stepNumber: nextStepNumber(),
      tailX: cx + 40,
      tailY: cy + 126,
      x1: cx,
      y1: cy,
      x2: cx + 190,
      y2: cy + 60,
      cx: cx + 95,
      cy: cy - 35,
      points: [],
      mediaId: '',
      mediaSrc: '',
      mediaKind: '',
      mediaName: '',
      html: '',
      objectFit: 'contain',
      soundPreset: 'chime',
      musicPreset: 'upbeat-tech',
      bpm: 116,
      fadeInSec: 0.5,
      visibleInPreview: false,
      triggerOnStep: true,
      celebrationEffect: 'confetti',
      intensity: 'medium',
      playSoundOnTrigger: 'success',
      maskShape: 'rounded',
      autoplay: true,
      loop: true,
      muted: true,
      volume: 1,
      playbackRate: 1,
      syncWithCbt: true,
      lottieData: null,
      skiaScript: null,
      skiaPreset: 'reticle'
    };

    if (type === 'balloon') {
      base.width = 240;
      base.height = 96;
      base.text = 'Click here to continue';
      base.subtext = 'Helpful teaching note';
      base.fill = '#1e293b';
      base.stroke = '#38bdf8';
      base.textColor = '#f8fafc';
      base.tailX = cx + 46;
      base.tailY = cy + 132;
    } else if (type === 'richtext') {
      base.width = 300;
      base.height = 140;
      base.fill = '#0f172a';
      base.stroke = '#38bdf8';
      base.strokeWidth = 2;
      base.textColor = '#f8fafc';
      base.fontSize = 15;
      base.borderRadius = 12;
      base.html = '<h3>Title</h3><p>Double-click to type <strong>rich text</strong> or edit <code>HTML</code>.</p>';
      base.animation = 'fade';
    } else if (type === 'arrow') {
      base.x = 0; base.y = 0; base.width = 0; base.height = 0;
      base.stroke = '#f59e0b';
      base.strokeWidth = 4;
      base.arrowStyle = 'animated';
      base.animation = 'none';
    } else if (type === 'step') {
      base.width = 200;
      base.height = 48;
      base.fill = '#4f46e5';
      base.stroke = '#c7d2fe';
      base.textColor = '#ffffff';
      base.text = `Step ${base.stepNumber}`;
      base.stepOrder = base.stepNumber;
    } else if (type === 'spotlight') {
      base.width = 260;
      base.height = 120;
      base.fill = 'rgba(15,23,42,0.62)';
      base.stroke = '#38bdf8';
      base.strokeWidth = 3;
      base.borderRadius = 14;
      base.animation = 'fade';
    } else if (type === 'box') {
      base.width = 210;
      base.height = 90;
      base.fill = 'rgba(56,189,248,0.10)';
      base.stroke = '#38bdf8';
      base.strokeWidth = 3;
      base.text = '';
      base.animation = 'pulse';
    } else if (type === 'symbol') {
      base.width = 96;
      base.height = 96;
      base.fill = '#4f46e5';
      base.stroke = '#38bdf8';
      base.textColor = '#f8fafc';
      base.text = 'Click';
      base.fontSize = 13;
      base.symbol = 'click';
    } else if (type === 'pen') {
      base.x = 0; base.y = 0; base.width = 0; base.height = 0;
      base.stroke = '#f59e0b';
      base.strokeWidth = 4;
      base.animation = 'none';
    } else if (type === 'image') {
      base.width = 260;
      base.height = 180;
      base.fill = 'transparent';
      base.stroke = 'transparent';
      base.strokeWidth = 0;
      base.borderRadius = 12;
    } else if (type === 'video') {
      base.width = 280;
      base.height = 160;
      base.fill = '#000000';
      base.stroke = '#38bdf8';
      base.strokeWidth = 2;
      base.borderRadius = 14;
    } else if (type === 'lottie') {
      base.width = 180;
      base.height = 180;
      base.fill = 'transparent';
      base.stroke = 'transparent';
      base.strokeWidth = 0;
      base.lottieData = STARTER_LOTTIE;
      base.mediaName = 'Teaching Pulse Ring';
      base.animation = 'none';
    } else if (type === 'skia') {
      base.width = 200;
      base.height = 200;
      base.fill = 'transparent';
      base.stroke = 'transparent';
      base.strokeWidth = 0;
      base.skiaPreset = 'reticle';
      base.skiaScript = SKIA_PRESETS.reticle;
      base.mediaName = 'Focus Reticle';
      base.animation = 'none';
    } else if (type === 'sound') {
      base.width = 176;
      base.height = 46;
      base.fill = '#0f172a';
      base.stroke = '#38bdf8';
      base.textColor = '#f8fafc';
      base.soundPreset = 'chime';
      base.text = 'Chime SFX';
      base.volume = 0.6;
      base.loop = false;
      base.autoplay = false;
      base.visibleInPreview = false;
      base.triggerOnStep = true;
      base.animation = 'none';
    } else if (type === 'music') {
      base.width = 210;
      base.height = 48;
      base.fill = '#1e1b4b';
      base.stroke = '#a855f7';
      base.textColor = '#f8fafc';
      base.musicPreset = 'upbeat-tech';
      base.bpm = 116;
      base.text = 'Upbeat Tech (116 BPM)';
      base.volume = 0.45;
      base.fadeInSec = 0.5;
      base.loop = true;
      base.autoplay = false;
      base.visibleInPreview = false;
      base.syncWithCbt = true;
      base.animation = 'none';
    } else if (type === 'celebration') {
      base.width = 320;
      base.height = 220;
      base.fill = 'transparent';
      base.stroke = '#f59e0b';
      base.strokeWidth = 0;
      base.text = 'Great Job!';
      base.celebrationEffect = 'confetti';
      base.intensity = 'medium';
      base.playSoundOnTrigger = 'success';
      base.loop = true;
      base.autoplay = true;
      base.visibleInPreview = true;
      base.syncWithCbt = true;
      base.animation = 'pop';
    } else if (type === 'camera') {
      base.width = 240;
      base.height = 280;
      base.cameraMode = 'avatar'; // webcam | avatar
      base.maskShape = 'oval';    // oval | circle | rounded | rect
      base.mirror = true;
      base.speakingGlow = true;
      base.showNameplate = true;
      base.text = 'Presenter';
      base.subtext = 'Live Demo';
      base.mediaSrc = '';
      base.fill = '#0f172a';
      base.stroke = '#38bdf8';
      base.strokeWidth = 3;
      base.borderRadius = 22;
      base.visibleInPreview = true;
      base.animation = 'none';
    } else if (type === 'blur') {
      base.width = 280;
      base.height = 68;
      base.blurPx = 14;
      base.borderRadius = 10;
      base.text = 'REDACTED';
      base.showLabel = true;
      base.fill = 'rgba(15,23,42,0.35)';
      base.stroke = 'rgba(148,163,184,0.45)';
      base.strokeWidth = 1;
      base.visibleInPreview = true;
      base.animation = 'none';
    }
    return Object.assign(base, extra);
  }

  function nextStepNumber() {
    let max = 0;
    for (const it of state.items) {
      if (it.type === 'step' && Number(it.stepNumber) > max) max = Number(it.stepNumber);
      if (Number(it.stepOrder) > max) max = Number(it.stepOrder);
    }
    return max + 1;
  }

  // --- Safe expression evaluator for Skia 2D Command Script (NO eval / new Function) ---
  function evalSkiaExpr(expr, vars) {
    if (typeof expr === 'number') return expr;
    if (typeof expr !== 'string') return 0;
    if (expr === 'pct') return `${Math.round(vars.t * 100)}%`;
    // Support simple linear sums/products like "20+t*90", "22+sin*8", "1-t", "t*360"
    const clean = expr.replace(/\s+/g, '');
    const tokens = clean.match(/(\d+(?:\.\d+)?|[a-zA-Z_]\w*|[+\-*/()])/g);
    if (!tokens) return 0;
    let pos = 0;
    function parseExpr() {
      let val = parseTerm();
      while (tokens[pos] === '+' || tokens[pos] === '-') {
        const op = tokens[pos++];
        const r = parseTerm();
        val = op === '+' ? val + r : val - r;
      }
      return val;
    }
    function parseTerm() {
      let val = parseFactor();
      while (tokens[pos] === '*' || tokens[pos] === '/') {
        const op = tokens[pos++];
        const r = parseFactor();
        val = op === '*' ? val * r : (r === 0 ? 0 : val / r);
      }
      return val;
    }
    function parseFactor() {
      const tk = tokens[pos++];
      if (tk === '(') {
        const v = parseExpr();
        if (tokens[pos] === ')') pos++;
        return v;
      }
      if (tk === '-') return -parseFactor();
      if (tk === undefined) return 0;
      if (Object.prototype.hasOwnProperty.call(vars, tk)) return Number(vars[tk]) || 0;
      const num = parseFloat(tk);
      return Number.isFinite(num) ? num : 0;
    }
    return parseExpr();
  }

  // --- Pure-JS Lottie JSON Canvas Renderer ---
  function evalLottieProp(prop, frame) {
    if (!prop) return 0;
    if (!prop.a) return prop.k;
    const kfs = Array.isArray(prop.k) ? prop.k : [];
    if (kfs.length === 0) return 0;
    if (frame <= kfs[0].t) return kfs[0].s;
    for (let i = 0; i < kfs.length - 1; i++) {
      const a = kfs[i];
      const b = kfs[i + 1];
      if (frame >= a.t && frame <= b.t) {
        const span = Math.max(0.0001, b.t - a.t);
        const u = clamp((frame - a.t) / span, 0, 1);
        const s0 = a.s;
        const s1 = a.e || b.s;
        if (Array.isArray(s0) && Array.isArray(s1)) {
          return s0.map((v, idx) => v + ((s1[idx] ?? v) - v) * u);
        }
        if (typeof s0 === 'number' && typeof s1 === 'number') return s0 + (s1 - s0) * u;
        return s0;
      }
    }
    return kfs[kfs.length - 1].s;
  }

  function lottieColor(c, opacityPct = 100) {
    if (!Array.isArray(c)) return `rgba(56,189,248,${opacityPct / 100})`;
    const r = Math.round((c[0] ?? 0) * 255);
    const g = Math.round((c[1] ?? 0) * 255);
    const b = Math.round((c[2] ?? 0) * 255);
    const a = ((c[3] ?? 1) * clamp(opacityPct, 0, 100)) / 100;
    return `rgba(${r},${g},${b},${a})`;
  }

  function drawLottieShapeItems(ctx, items, frame) {
    if (!Array.isArray(items)) return;
    let fill = null;
    let stroke = null;
    let tr = null;
    const primitives = [];

    for (const it of items) {
      if (it.ty === 'tr') tr = it;
      else if (it.ty === 'fl') fill = it;
      else if (it.ty === 'st') stroke = it;
      else primitives.push(it);
    }

    ctx.save();
    if (tr) {
      const p = evalLottieProp(tr.p, frame) || [0, 0];
      const a = evalLottieProp(tr.a, frame) || [0, 0];
      const s = evalLottieProp(tr.s, frame) || [100, 100];
      const r = evalLottieProp(tr.r, frame) || 0;
      const o = evalLottieProp(tr.o, frame);
      ctx.translate(p[0] || 0, p[1] || 0);
      ctx.rotate(((Array.isArray(r) ? r[0] : r) * Math.PI) / 180);
      ctx.scale((s[0] ?? 100) / 100, (s[1] ?? 100) / 100);
      ctx.translate(-(a[0] || 0), -(a[1] || 0));
      if (o !== undefined) {
        ctx.globalAlpha *= clamp((Array.isArray(o) ? o[0] : o) / 100, 0, 1);
      }
    }

    let drewPath = false;
    for (const it of primitives) {
      if (it.ty === 'gr') {
        drawLottieShapeItems(ctx, it.it, frame);
      } else if (it.ty === 'el') {
        const p = evalLottieProp(it.p, frame) || [0, 0];
        const s = evalLottieProp(it.s, frame) || [60, 60];
        if (!drewPath) ctx.beginPath();
        ctx.ellipse(p[0] || 0, p[1] || 0, Math.abs((s[0] || 0) / 2), Math.abs((s[1] || 0) / 2), 0, 0, Math.PI * 2);
        drewPath = true;
      } else if (it.ty === 'rc') {
        const p = evalLottieProp(it.p, frame) || [0, 0];
        const s = evalLottieProp(it.s, frame) || [60, 60];
        const r = Math.max(0, Number(evalLottieProp(it.r, frame)) || 0);
        const w = Math.abs(s[0] || 0);
        const h = Math.abs(s[1] || 0);
        const x = (p[0] || 0) - w / 2;
        const y = (p[1] || 0) - h / 2;
        if (!drewPath) ctx.beginPath();
        if (ctx.roundRect) ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2));
        else ctx.rect(x, y, w, h);
        drewPath = true;
      } else if (it.ty === 'sh' && it.ks) {
        const sh = evalLottieProp(it.ks, frame);
        if (sh && Array.isArray(sh.v) && sh.v.length > 0) {
          if (!drewPath) ctx.beginPath();
          const v = sh.v;
          const i = sh.i || [];
          const o = sh.o || [];
          ctx.moveTo(v[0][0], v[0][1]);
          for (let idx = 1; idx < v.length; idx++) {
            const p0 = v[idx - 1];
            const p1 = v[idx];
            const cp1 = [p0[0] + (o[idx - 1]?.[0] || 0), p0[1] + (o[idx - 1]?.[1] || 0)];
            const cp2 = [p1[0] + (i[idx]?.[0] || 0), p1[1] + (i[idx]?.[1] || 0)];
            ctx.bezierCurveTo(cp1[0], cp1[1], cp2[0], cp2[1], p1[0], p1[1]);
          }
          if (sh.c) {
            const last = v.length - 1;
            const p0 = v[last];
            const p1 = v[0];
            const cp1 = [p0[0] + (o[last]?.[0] || 0), p0[1] + (o[last]?.[1] || 0)];
            const cp2 = [p1[0] + (i[0]?.[0] || 0), p1[1] + (i[0]?.[1] || 0)];
            ctx.bezierCurveTo(cp1[0], cp1[1], cp2[0], cp2[1], p1[0], p1[1]);
            ctx.closePath();
          }
          drewPath = true;
        }
      }
    }

    if (drewPath && fill) {
      const c = evalLottieProp(fill.c, frame);
      const o = evalLottieProp(fill.o, frame);
      ctx.fillStyle = lottieColor(c, Array.isArray(o) ? o[0] : (o ?? 100));
      ctx.fill();
    }
    if (drewPath && stroke) {
      const c = evalLottieProp(stroke.c, frame);
      const w = evalLottieProp(stroke.w, frame);
      const o = evalLottieProp(stroke.o, frame);
      ctx.strokeStyle = lottieColor(c, Array.isArray(o) ? o[0] : (o ?? 100));
      ctx.lineWidth = Math.max(0.5, Array.isArray(w) ? w[0] : (w || 2));
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      ctx.stroke();
    }
    ctx.restore();
  }

  function renderLottieFrame(canvas, data, frame) {
    if (!canvas || !data) return;
    const w = data.w || 200;
    const h = data.h || 200;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, w, h);

    const layers = Array.isArray(data.layers) ? [...data.layers].reverse() : [];
    for (const layer of layers) {
      if (layer.hd) continue;
      if (layer.ip !== undefined && frame < layer.ip) continue;
      if (layer.op !== undefined && frame > layer.op) continue;
      ctx.save();
      const ks = layer.ks || {};
      const p = evalLottieProp(ks.p, frame) || [0, 0];
      const a = evalLottieProp(ks.a, frame) || [0, 0];
      const s = evalLottieProp(ks.s, frame) || [100, 100];
      const r = evalLottieProp(ks.r, frame) || 0;
      const o = evalLottieProp(ks.o, frame);
      ctx.translate(p[0] || 0, p[1] || 0);
      ctx.rotate(((Array.isArray(r) ? r[0] : r) * Math.PI) / 180);
      ctx.scale((s[0] ?? 100) / 100, (s[1] ?? 100) / 100);
      ctx.translate(-(a[0] || 0), -(a[1] || 0));
      if (o !== undefined) {
        ctx.globalAlpha = clamp((Array.isArray(o) ? o[0] : o) / 100, 0, 1);
      }
      if (layer.ty === 1 && layer.sc) {
        ctx.fillStyle = layer.sc;
        ctx.fillRect(0, 0, layer.sw || w, layer.sh || h);
      } else if (layer.ty === 4) {
        drawLottieShapeItems(ctx, layer.shapes, frame);
      }
      ctx.restore();
    }
  }

  // --- Pure-JS Skia 2D Command Script Renderer ---
  function renderSkiaFrame(canvas, script, elapsedSec) {
    if (!canvas || !script) return;
    const w = script.width || 240;
    const h = script.height || 240;
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const dur = Math.max(0.1, Number(script.duration) || 2.0);
    const loop = script.loop !== false;
    const t = loop ? (elapsedSec % dur) / dur : clamp(elapsedSec / dur, 0, 1);
    const t2 = (t + 0.5) % 1;
    const vars = {
      time: elapsedSec,
      t,
      t2,
      w,
      h,
      sin: Math.sin(t * Math.PI * 2),
      cos: Math.cos(t * Math.PI * 2)
    };

    const cmds = Array.isArray(script.commands) ? script.commands : [];
    for (const cmd of cmds) {
      if (!cmd || !cmd.op) continue;
      const alpha = cmd.alphaExpr !== undefined ? clamp(evalSkiaExpr(cmd.alphaExpr, vars), 0, 1) : (cmd.alpha ?? 1);
      if (cmd.op === 'clear') {
        ctx.clearRect(0, 0, w, h);
        if (cmd.color) { ctx.fillStyle = cmd.color; ctx.fillRect(0, 0, w, h); }
      } else if (cmd.op === 'save') {
        ctx.save();
      } else if (cmd.op === 'restore') {
        ctx.restore();
      } else if (cmd.op === 'translate') {
        ctx.translate(cmd.xExpr ? evalSkiaExpr(cmd.xExpr, vars) : (cmd.x || 0), cmd.yExpr ? evalSkiaExpr(cmd.yExpr, vars) : (cmd.y || 0));
      } else if (cmd.op === 'rotate') {
        const deg = cmd.degExpr ? evalSkiaExpr(cmd.degExpr, vars) : (cmd.deg || 0);
        ctx.rotate((deg * Math.PI) / 180);
      } else if (cmd.op === 'scale') {
        ctx.scale(cmd.sx ?? 1, cmd.sy ?? cmd.sx ?? 1);
      } else {
        ctx.save();
        ctx.globalAlpha *= alpha;
        if (cmd.blur) ctx.filter = `blur(${cmd.blur}px)`;
        if (cmd.op === 'drawRect' || cmd.op === 'drawRRect') {
          const x = cmd.x || 0, y = cmd.y || 0;
          const rw = cmd.wExpr ? evalSkiaExpr(cmd.wExpr, vars) : (cmd.w || 60);
          const rh = cmd.hExpr ? evalSkiaExpr(cmd.hExpr, vars) : (cmd.h || 40);
          ctx.beginPath();
          if (cmd.op === 'drawRRect' && ctx.roundRect) ctx.roundRect(x, y, rw, rh, cmd.r || 8);
          else ctx.rect(x, y, rw, rh);
          if (cmd.fill) { ctx.fillStyle = cmd.fill; ctx.fill(); }
          if (cmd.stroke) { ctx.strokeStyle = cmd.stroke; ctx.lineWidth = cmd.strokeWidth || 2; ctx.stroke(); }
        } else if (cmd.op === 'drawCircle') {
          const cx = cmd.cx || 0, cy = cmd.cy || 0;
          const r = Math.max(0.5, cmd.rExpr ? evalSkiaExpr(cmd.rExpr, vars) : (cmd.r || 24));
          ctx.beginPath();
          ctx.arc(cx, cy, r, 0, Math.PI * 2);
          if (cmd.fill) { ctx.fillStyle = cmd.fill; ctx.fill(); }
          if (cmd.stroke) { ctx.strokeStyle = cmd.stroke; ctx.lineWidth = cmd.strokeWidth || 2; ctx.stroke(); }
        } else if (cmd.op === 'drawOval') {
          ctx.beginPath();
          ctx.ellipse(cmd.cx || 0, cmd.cy || 0, Math.max(1, cmd.rx || 30), Math.max(1, cmd.ry || 20), 0, 0, Math.PI * 2);
          if (cmd.fill) { ctx.fillStyle = cmd.fill; ctx.fill(); }
          if (cmd.stroke) { ctx.strokeStyle = cmd.stroke; ctx.lineWidth = cmd.strokeWidth || 2; ctx.stroke(); }
        } else if (cmd.op === 'drawArc') {
          const r = Math.max(1, cmd.rExpr ? evalSkiaExpr(cmd.rExpr, vars) : (cmd.r || 40));
          const sd = ((cmd.startDegExpr ? evalSkiaExpr(cmd.startDegExpr, vars) : (cmd.startDeg || 0)) * Math.PI) / 180;
          const sw = ((cmd.sweepDegExpr ? evalSkiaExpr(cmd.sweepDegExpr, vars) : (cmd.sweepDeg || 180)) * Math.PI) / 180;
          ctx.beginPath();
          ctx.arc(cmd.cx || 0, cmd.cy || 0, r, sd, sd + sw);
          if (cmd.stroke) {
            ctx.strokeStyle = cmd.stroke;
            ctx.lineWidth = cmd.strokeWidth || 4;
            ctx.lineCap = cmd.cap || 'round';
            ctx.stroke();
          }
        } else if (cmd.op === 'drawLine') {
          ctx.beginPath();
          ctx.moveTo(cmd.x1 || 0, cmd.y1 || 0);
          ctx.lineTo(cmd.x2 || 0, cmd.y2 || 0);
          ctx.strokeStyle = cmd.stroke || '#38bdf8';
          ctx.lineWidth = cmd.strokeWidth || 3;
          ctx.lineCap = cmd.cap || 'round';
          ctx.stroke();
        } else if (cmd.op === 'drawPath' && Array.isArray(cmd.points) && cmd.points.length > 1) {
          ctx.beginPath();
          ctx.moveTo(cmd.points[0][0], cmd.points[0][1]);
          for (let i = 1; i < cmd.points.length; i++) ctx.lineTo(cmd.points[i][0], cmd.points[i][1]);
          if (cmd.close) ctx.closePath();
          if (cmd.fill) { ctx.fillStyle = cmd.fill; ctx.fill(); }
          if (cmd.stroke) { ctx.strokeStyle = cmd.stroke; ctx.lineWidth = cmd.strokeWidth || 3; ctx.stroke(); }
        } else if (cmd.op === 'drawText') {
          ctx.font = cmd.font || '700 18px system-ui, sans-serif';
          ctx.fillStyle = cmd.fill || '#f8fafc';
          ctx.textAlign = cmd.align || 'center';
          ctx.textBaseline = 'middle';
          const txt = cmd.textExpr ? String(evalSkiaExpr(cmd.textExpr, vars)) : String(cmd.text || '');
          ctx.fillText(txt, cmd.x || 0, cmd.y || 0);
        }
        ctx.restore();
      }
    }
  }

  // --- Learning Symbols SVG definitions ---
  const SYMBOLS = [
    { id: 'click', label: 'Click / Tap' },
    { id: 'doubleclick', label: 'Double-Click' },
    { id: 'warning', label: 'Warning' },
    { id: 'tip', label: 'Tip / Idea' },
    { id: 'check', label: 'Checkmark' },
    { id: 'stop', label: 'Stop / Avoid' },
    { id: 'info', label: 'Info / Note' },
    { id: 'keycap', label: 'Keycap' }
  ];

  function renderSymbolSvg(sym, stroke, fill) {
    const s = escHtml(stroke || '#38bdf8');
    const f = escHtml(fill || '#4f46e5');
    switch (sym) {
      case 'doubleclick':
        return `<svg viewBox="0 0 64 64" width="56" height="56"><circle cx="24" cy="24" r="14" fill="none" stroke="${s}" stroke-width="3" opacity="0.7"/><circle cx="24" cy="24" r="21" fill="none" stroke="${s}" stroke-width="2" opacity="0.4"/><path d="M24 22 L24 52 L32 45 L38 56 L44 53 L38 42 L48 42 Z" fill="${f}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
      case 'warning':
        return `<svg viewBox="0 0 64 64" width="58" height="58"><path d="M32 6 L59 54 L5 54 Z" fill="#f59e0b" stroke="#fff" stroke-width="3" stroke-linejoin="round"/><rect x="29" y="22" width="6" height="17" rx="3" fill="#0f172a"/><circle cx="32" cy="46" r="3.5" fill="#0f172a"/></svg>`;
      case 'tip':
        return `<svg viewBox="0 0 64 64" width="56" height="56"><circle cx="32" cy="26" r="16" fill="#facc15" stroke="#fff" stroke-width="2.5"/><rect x="24" y="42" width="16" height="7" rx="3" fill="#94a3b8"/><rect x="26" y="51" width="12" height="5" rx="2.5" fill="#64748b"/><path d="M26 24 Q32 16 38 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linecap="round"/></svg>`;
      case 'check':
        return `<svg viewBox="0 0 64 64" width="56" height="56"><circle cx="32" cy="32" r="25" fill="#16a34a" stroke="#fff" stroke-width="3"/><path d="M20 33 L28 41 L45 23" fill="none" stroke="#fff" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
      case 'stop':
        return `<svg viewBox="0 0 64 64" width="56" height="56"><circle cx="32" cy="32" r="25" fill="#dc2626" stroke="#fff" stroke-width="3"/><path d="M18 18 L46 46" stroke="#fff" stroke-width="6" stroke-linecap="round"/></svg>`;
      case 'info':
        return `<svg viewBox="0 0 64 64" width="56" height="56"><circle cx="32" cy="32" r="25" fill="#0284c7" stroke="#fff" stroke-width="3"/><circle cx="32" cy="20" r="4" fill="#fff"/><rect x="28.5" y="28" width="7" height="19" rx="3.5" fill="#fff"/></svg>`;
      case 'click':
      default:
        return `<svg viewBox="0 0 64 64" width="56" height="56"><circle cx="24" cy="24" r="14" fill="none" stroke="${s}" stroke-width="3" opacity="0.75"/><path d="M24 20 L24 52 L32 45 L38 56 L44 53 L38 42 L48 42 Z" fill="${f}" stroke="#fff" stroke-width="2.5" stroke-linejoin="round"/></svg>`;
    }
  }

  // --- Custom Control Wrapper Class ---
  class CoachKitOverlayControl {
    constructor(props) {
      Object.assign(this, props);
    }
    get(key) { return this[key]; }
    set(props) { return api.update(this.id, props); }
    show() { return api.show(this.id); }
    hide() { return api.hide(this.id); }
    remove() { return api.remove(this.id); }
    duplicate() { return api.duplicate(this.id); }
    animate(effect) { return api.animate(this.id, effect); }
    setHtml(html) { return api.setHtml(this.id, html); }
    trigger() { return api.trigger(this.id); }
    burst() { return api.burst(this.id); }
    play() { return api.play(this.id); }
    pause() { return api.pause(this.id); }
    seek(sec) { return api.seek(this.id, sec); }
    setSpeed(rate) { return api.setSpeed(this.id, rate); }
    pointTo(target) { return api.pointTo(this.id, target); }
    snapToElement(selector) { return api.snapToElement(this.id, selector); }
  }

  // --- State ---
  const state = {
    open: false,
    mode: 'edit', // edit | preview | record
    tool: 'select', // select | balloon | arrow | step | spotlight | box | symbol | pen | media
    items: [],
    selectedId: null,
    editingTextId: null,
    history: [],
    future: [],
    stepIdx: -1,
    seqTimer: null,
    pickingAnchor: false,
    lastElapsedSec: 0,
    mediaUrls: new Map(), // mediaId -> objectURL
    mediaPlay: new Map(), // id -> { playing, time, speed }
    celebrateParticles: new Map(), // id -> particle[]
    musicLoops: new Map(), // id -> { timer, audioEl }
    cameraStreams: new Map(), // id -> MediaStream
    clickRippleEnabled: false,
    keystrokeHudEnabled: false,
    keystrokeEl: null,
    keystrokeTimer: null,
    listenersWired: false,
    firedCues: new Set(),
    sharedAudioCtx: null,
    rafId: null,
    lastRafMs: 0
  };

  function pushHistory() {
    state.history.push(JSON.stringify(state.items));
    if (state.history.length > 40) state.history.shift();
    state.future = [];
  }

  function saveActive() {
    try {
      // Strip transient object URLs before saving; IndexedDB holds uploaded binaries
      const clean = state.items.map(it => {
        const copy = Object.assign({}, it);
        if (copy.mediaId && typeof copy.mediaSrc === 'string' && copy.mediaSrc.startsWith('blob:')) {
          copy.mediaSrc = '';
        }
        return copy;
      });
      localStorage.setItem(ACTIVE_KEY, JSON.stringify(clean));
    } catch {}
    emit('cbt-overlay-change', { count: state.items.length, mode: state.mode });
  }

  function loadActive() {
    try {
      const raw = localStorage.getItem(ACTIVE_KEY);
      if (!raw) return;
      const arr = JSON.parse(raw);
      if (Array.isArray(arr)) {
        state.items = arr;
        hydrateMediaUrls();
      }
    } catch {}
  }

  async function hydrateMediaUrls() {
    let changed = false;
    for (const it of state.items) {
      if (!it.mediaId) continue;
      if (state.mediaUrls.has(it.mediaId)) continue;
      const rec = await dbGetMedia(it.mediaId);
      if (!rec) continue;
      if (rec.blob) {
        state.mediaUrls.set(it.mediaId, URL.createObjectURL(rec.blob));
        changed = true;
      } else if (rec.json) {
        if (it.type === 'lottie') it.lottieData = rec.json;
        if (it.type === 'skia') it.skiaScript = rec.json;
        changed = true;
      }
    }
    if (changed) renderStage();
  }

  function getMediaUrl(it) {
    if (it.mediaId && state.mediaUrls.has(it.mediaId)) return state.mediaUrls.get(it.mediaId);
    return it.mediaSrc || '';
  }

  function getPlayState(it) {
    if (!state.mediaPlay.has(it.id)) {
      state.mediaPlay.set(it.id, {
        playing: it.autoplay !== false,
        time: 0,
        speed: Number(it.playbackRate) || 1
      });
    }
    return state.mediaPlay.get(it.id);
  }

  // --- DOM scaffolding ---
  let els = {};
  function ensureDom() {
    if (els.stage) return;

    const stage = document.createElement('div');
    stage.id = 'cbtOverlayStage';
    stage.dataset.cbtOverlayMode = state.mode;
    stage.innerHTML = `<svg id="cbtOverlaySpotlightSvg"></svg><div id="cbtOverlayCanvas"></div>`;
    document.body.appendChild(stage);

    const pickHi = document.createElement('div');
    pickHi.id = 'cbtOverlayPickHighlight';
    document.body.appendChild(pickHi);

    const dropHint = document.createElement('div');
    dropHint.id = 'cbtOverlayDropHint';
    dropHint.textContent = 'Drop image, video, Lottie (.json), or Skia (.skia.json) to add overlay';
    document.body.appendChild(dropHint);

    const dragGhost = document.createElement('div');
    dragGhost.id = 'cbtOverlayDragGhost';
    document.body.appendChild(dragGhost);

    const sizeBadge = document.createElement('div');
    sizeBadge.id = 'cbtOverlaySizeBadge';
    document.body.appendChild(sizeBadge);

    const richBar = document.createElement('div');
    richBar.id = 'cbtOverlayRichBar';
    richBar.innerHTML = `
      <button type="button" data-rt="bold" title="Bold (Ctrl+B)"><strong>B</strong></button>
      <button type="button" data-rt="italic" title="Italic (Ctrl+I)"><em>I</em></button>
      <button type="button" data-rt="underline" title="Underline (Ctrl+U)"><u>U</u></button>
      <button type="button" data-rt="h3" title="Heading">H</button>
      <button type="button" data-rt="ul" title="Bullet list">• List</button>
      <button type="button" data-rt="code" title="Inline code">&lt;/&gt;</button>
      <button type="button" data-rt="mark" title="Highlight">Hi</button>
      <button type="button" data-rt="left" title="Align left">≡</button>
      <button type="button" data-rt="center" title="Align center">☰</button>
      <button type="button" data-rt="right" title="Align right">⫶</button>
      <button type="button" class="done" data-rt="done" title="Finish editing (Esc)">Done</button>`;
    document.body.appendChild(richBar);

    const toolbar = document.createElement('div');
    toolbar.id = 'cbtOverlayToolbar';
    toolbar.innerHTML = `
      <span class="cbt-ov-grip" title="Drag toolbar">⋮⋮</span>
      <button type="button" class="cbt-ov-tbtn active" data-tool="select" title="Select / Move (V)">↖ Select</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="balloon" data-draggable-tool="1" title="Click or drag onto screen: Balloon Caption (B)">💬 Balloon</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="richtext" data-draggable-tool="1" title="Click or drag onto screen: Rich Text / HTML Box (T)">T Text</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="arrow" data-draggable-tool="1" title="Click or drag onto screen: Arrow Pointer (A)">↗ Arrow</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="step" data-draggable-tool="1" title="Click or drag onto screen: Step Badge (N)">① Step</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="spotlight" data-draggable-tool="1" title="Click or drag onto screen: Spotlight Mask (S)">◉ Spotlight</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="box" data-draggable-tool="1" title="Click or drag onto screen: Highlight Box (R)">▢ Box</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="symbol" data-draggable-tool="1" title="Click to pick or drag onto screen: Learning Symbol (I)">★ Symbol</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="pen" title="Freehand Highlighter (P)">✎ Pen</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="media" title="Upload Media: Image, Video, Lottie, Skia, Audio (M)">📎 Media</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="sound" data-draggable-tool="1" title="Click or drag: Sound Effects (U)">🔊 Sound</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="music" data-draggable-tool="1" title="Click or drag: Background Music Loop (G)">♪ Music</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="celebration" data-draggable-tool="1" title="Click or drag: Celebration Effects (C)">🎉 Celebrate</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="camera" title="Add OBS-style Camera / Avatar Presenter Bubble">📷 Cam</button>
      <button type="button" class="cbt-ov-tbtn" data-tool="blur" title="Add Privacy Blur / Redact Box">▨ Blur</button>
      <span class="cbt-ov-sep"></span>
      <button type="button" class="cbt-ov-tbtn" data-act="ripple" title="Toggle Live Click Ripples">◎ Ripple</button>
      <button type="button" class="cbt-ov-tbtn" data-act="keys" title="Toggle Keystroke HUD">⌨ Keys</button>
      <button type="button" class="cbt-ov-tbtn" data-act="export-json" title="Export Scene JSON (.cbt-scene.json)">⬇ Export</button>
      <span class="cbt-ov-sep"></span>
      <button type="button" class="cbt-ov-tbtn" data-act="undo" title="Undo (Ctrl+Z)">↶</button>
      <button type="button" class="cbt-ov-tbtn" data-act="redo" title="Redo (Ctrl+Y)">↷</button>
      <button type="button" class="cbt-ov-tbtn" data-act="scene" title="Save / Load / Export Scene">💾 Scene</button>
      <button type="button" class="cbt-ov-tbtn" data-act="clear" title="Clear all overlays">🗑</button>
      <span class="cbt-ov-sep"></span>
      <button type="button" class="cbt-ov-tbtn primary" data-act="preview" title="Preview overlays & click through app">▶ Preview</button>
      <button type="button" class="cbt-ov-tbtn danger" data-act="record" title="Record screen with CBT">● Record</button>
      <button type="button" class="cbt-ov-tbtn" data-act="close" title="Close Teaching Overlays">✕</button>
    `;
    document.body.appendChild(toolbar);

    const symPop = document.createElement('div');
    symPop.id = 'cbtOverlaySymbolPop';
    symPop.className = 'cbt-ov-popover';
    symPop.innerHTML = `<div style="font-weight:700;margin-bottom:6px;">Click or drag a learning symbol</div><div class="cbt-ov-pop-grid">${
      SYMBOLS.map(s => `<button type="button" class="cbt-ov-pop-btn" data-sym="${s.id}" data-draggable-tool="1">${escHtml(s.label)}</button>`).join('')
    }</div>`;
    document.body.appendChild(symPop);

    const mediaPop = document.createElement('div');
    mediaPop.id = 'cbtOverlayMediaPop';
    mediaPop.className = 'cbt-ov-popover';
    mediaPop.innerHTML = `
      <div style="font-weight:700;margin-bottom:6px;">Add Media Overlay</div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        <button type="button" class="cbt-ov-pop-btn" data-media="upload">📁 Upload Image, Video, Audio, Lottie, Skia</button>
        <input type="file" id="cbtOverlayFileInput" accept="image/*,video/*,audio/*,.mp3,.wav,.ogg,.m4a,.json,.lottie,.skia.json,.skp" style="display:none;" />
        <div style="display:flex;gap:4px;">
          <input type="text" id="cbtOverlayMediaUrl" placeholder="Or paste media URL..." style="flex:1;padding:5px 7px;border-radius:7px;border:1px solid rgba(148,163,184,0.35);background:rgba(30,41,59,0.92);color:#fff;font-size:11.5px;" />
          <button type="button" class="cbt-ov-mini-btn" data-media="url">Add</button>
        </div>
        <div style="font-size:10.5px;color:#94a3b8;margin-top:2px;">Built-in animated presets (click or drag)</div>
        <div class="cbt-ov-pop-grid">
          <button type="button" class="cbt-ov-pop-btn" data-media="lottie-starter" data-draggable-tool="1">✨ Lottie Pulse</button>
          <button type="button" class="cbt-ov-pop-btn" data-media="skia-reticle" data-draggable-tool="1">◎ Skia Reticle</button>
          <button type="button" class="cbt-ov-pop-btn" data-media="skia-progress" data-draggable-tool="1">◔ Skia Progress</button>
          <button type="button" class="cbt-ov-pop-btn" data-media="skia-wave" data-draggable-tool="1">◉ Skia Wave</button>
        </div>
      </div>`;
    document.body.appendChild(mediaPop);

    const soundPop = document.createElement('div');
    soundPop.id = 'cbtOverlaySoundPop';
    soundPop.className = 'cbt-ov-popover';
    soundPop.innerHTML = `<div style="font-weight:700;margin-bottom:6px;">Sound Effects (click or drag)</div><div class="cbt-ov-pop-grid">${
      SOUND_PRESETS.map(p => `<button type="button" class="cbt-ov-pop-btn" data-sfx="${p.id}" data-draggable-tool="1">🔊 ${escHtml(p.label)}</button>`).join('')
    }</div><button type="button" class="cbt-ov-pop-btn" data-sfx="upload" style="width:100%;margin-top:6px;">📁 Upload Audio (.mp3/.wav/.ogg)</button><input type="file" id="cbtOverlaySoundFile" accept="audio/*,.mp3,.wav,.ogg,.m4a" style="display:none;" />`;
    document.body.appendChild(soundPop);

    const musicPop = document.createElement('div');
    musicPop.id = 'cbtOverlayMusicPop';
    musicPop.className = 'cbt-ov-popover';
    musicPop.innerHTML = `<div style="font-weight:700;margin-bottom:6px;">Background Music Loops (click or drag)</div><div class="cbt-ov-pop-grid">${
      MUSIC_PRESETS.map(p => `<button type="button" class="cbt-ov-pop-btn" data-music="${p.id}" data-draggable-tool="1">♪ ${escHtml(p.label)}</button>`).join('')
    }</div><button type="button" class="cbt-ov-pop-btn" data-music="upload" style="width:100%;margin-top:6px;">📁 Upload Music Track (.mp3/.wav/.ogg)</button><input type="file" id="cbtOverlayMusicFile" accept="audio/*,.mp3,.wav,.ogg,.m4a" style="display:none;" />`;
    document.body.appendChild(musicPop);

    const celPop = document.createElement('div');
    celPop.id = 'cbtOverlayCelebratePop';
    celPop.className = 'cbt-ov-popover';
    celPop.innerHTML = `<div style="font-weight:700;margin-bottom:6px;">Celebration Effects (click or drag)</div><div class="cbt-ov-pop-grid">${
      CELEBRATION_PRESETS.map(p => `<button type="button" class="cbt-ov-pop-btn" data-cel="${p.id}" data-draggable-tool="1">${p.icon} ${escHtml(p.label)}</button>`).join('')
    }</div>`;
    document.body.appendChild(celPop);

    const scenePop = document.createElement('div');
    scenePop.id = 'cbtOverlayScenePop';
    scenePop.className = 'cbt-ov-popover';
    scenePop.innerHTML = `
      <div style="font-weight:700;margin-bottom:6px;">Scenes</div>
      <div style="display:flex;gap:4px;margin-bottom:6px;">
        <input type="text" id="cbtOverlaySceneName" placeholder="Scene name..." style="flex:1;padding:5px 7px;border-radius:7px;border:1px solid rgba(148,163,184,0.35);background:rgba(30,41,59,0.92);color:#fff;font-size:11.5px;" />
        <button type="button" class="cbt-ov-mini-btn" data-scene="save">Save</button>
      </div>
      <div id="cbtOverlaySceneList" style="display:flex;flex-direction:column;gap:4px;max-height:140px;overflow-y:auto;margin-bottom:6px;"></div>
      <div class="cbt-ov-mini-actions">
        <button type="button" class="cbt-ov-mini-btn" data-scene="export">Export JSON</button>
        <button type="button" class="cbt-ov-mini-btn" data-scene="import">Import JSON</button>
        <input type="file" id="cbtOverlaySceneImport" accept=".json,.cbtscene.json" style="display:none;" />
      </div>`;
    document.body.appendChild(scenePop);

    const inspector = document.createElement('div');
    inspector.id = 'cbtOverlayInspector';
    document.body.appendChild(inspector);

    const previewBar = document.createElement('div');
    previewBar.id = 'cbtOverlayPreviewBar';
    previewBar.innerHTML = `
      <span>Preview Mode</span>
      <span class="cbt-ov-sep" style="height:18px;"></span>
      <button type="button" class="cbt-ov-tbtn" data-pv="prev">◀ Prev Step</button>
      <button type="button" class="cbt-ov-tbtn" data-pv="next">Next Step ▶</button>
      <button type="button" class="cbt-ov-tbtn" data-pv="play">⟳ Sequence</button>
      <button type="button" class="cbt-ov-tbtn danger" data-pv="record">● Record</button>
      <button type="button" class="cbt-ov-tbtn primary" data-pv="edit">✎ Back to Edit</button>`;
    document.body.appendChild(previewBar);

    els = {
      stage,
      spotlightSvg: stage.querySelector('#cbtOverlaySpotlightSvg'),
      canvas: stage.querySelector('#cbtOverlayCanvas'),
      pickHi,
      dropHint,
      dragGhost,
      sizeBadge,
      richBar,
      toolbar,
      symPop,
      mediaPop,
      soundPop,
      musicPop,
      celPop,
      scenePop,
      inspector,
      previewBar,
      fileInput: mediaPop.querySelector('#cbtOverlayFileInput'),
      soundFileInput: soundPop.querySelector('#cbtOverlaySoundFile'),
      musicFileInput: musicPop.querySelector('#cbtOverlayMusicFile'),
      mediaUrl: mediaPop.querySelector('#cbtOverlayMediaUrl'),
      sceneName: scenePop.querySelector('#cbtOverlaySceneName'),
      sceneList: scenePop.querySelector('#cbtOverlaySceneList'),
      sceneImport: scenePop.querySelector('#cbtOverlaySceneImport')
    };

    wireDomEvents();
    startAnimLoop();
  }

  function closePopovers() {
    if (!els.symPop) return;
    els.symPop.style.display = 'none';
    els.mediaPop.style.display = 'none';
    if (els.soundPop) els.soundPop.style.display = 'none';
    if (els.musicPop) els.musicPop.style.display = 'none';
    if (els.celPop) els.celPop.style.display = 'none';
    els.scenePop.style.display = 'none';
  }

  function placePopover(pop, anchorBtn) {
    closePopovers();
    const r = anchorBtn.getBoundingClientRect();
    pop.style.display = 'block';
    const pw = pop.offsetWidth || 240;
    const ph = pop.offsetHeight || 160;
    const left = clamp(r.left, 12, window.innerWidth - pw - 12);
    const top = (r.top - ph - 10 > 12) ? (r.top - ph - 10) : (r.bottom + 10);
    pop.style.left = `${left}px`;
    pop.style.top = `${Math.max(12, top)}px`;
  }

  function wireDomEvents() {
    // Drag toolbar by grip
    const grip = els.toolbar.querySelector('.cbt-ov-grip');
    grip.addEventListener('pointerdown', e => {
      e.preventDefault();
      const r = els.toolbar.getBoundingClientRect();
      els.toolbar.style.left = `${r.left}px`;
      els.toolbar.style.top = `${r.top}px`;
      els.toolbar.style.bottom = 'auto';
      els.toolbar.style.transform = 'none';
      const dx = e.clientX - r.left;
      const dy = e.clientY - r.top;
      els.toolbar.classList.add('dragging');
      grip.setPointerCapture(e.pointerId);
      const move = ev => {
        els.toolbar.style.left = `${clamp(ev.clientX - dx, 6, window.innerWidth - 120)}px`;
        els.toolbar.style.top = `${clamp(ev.clientY - dy, 6, window.innerHeight - 44)}px`;
      };
      const up = () => {
        els.toolbar.classList.remove('dragging');
        grip.removeEventListener('pointermove', move);
        grip.removeEventListener('pointerup', up);
      };
      grip.addEventListener('pointermove', move);
      grip.addEventListener('pointerup', up);
    });

    // Drag-and-drop placement from toolbar tools, symbol popover, and media presets
    let suppressClickOnce = false;
    function wirePaletteDrag(container) {
      container.addEventListener('pointerdown', e => {
        if (e.button !== 0) return;
        const btn = e.target.closest('[data-draggable-tool="1"]');
        if (!btn) return;
        const sx = e.clientX;
        const sy = e.clientY;
        let dragging = false;
        const label = btn.textContent.trim();

        const move = ev => {
          const dist = Math.hypot(ev.clientX - sx, ev.clientY - sy);
          if (!dragging && dist > 6) {
            dragging = true;
            suppressClickOnce = true;
            els.dragGhost.textContent = label;
            els.dragGhost.style.display = 'inline-flex';
          }
          if (!dragging) return;
          els.dragGhost.style.left = `${ev.clientX}px`;
          els.dragGhost.style.top = `${ev.clientY}px`;
          if (ev.shiftKey) {
            const oldPe = els.stage.style.pointerEvents;
            els.stage.style.pointerEvents = 'none';
            const t = document.elementFromPoint(ev.clientX, ev.clientY);
            els.stage.style.pointerEvents = oldPe;
            if (t && !isOverlayDom(t)) {
              const r = t.getBoundingClientRect();
              els.pickHi.style.display = 'block';
              els.pickHi.style.left = `${r.left}px`;
              els.pickHi.style.top = `${r.top}px`;
              els.pickHi.style.width = `${r.width}px`;
              els.pickHi.style.height = `${r.height}px`;
            } else {
              els.pickHi.style.display = 'none';
            }
          } else {
            els.pickHi.style.display = 'none';
          }
        };

        const up = ev => {
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          els.dragGhost.style.display = 'none';
          els.pickHi.style.display = 'none';
          if (!dragging) return;
          setTimeout(() => { suppressClickOnce = false; }, 0);

          const droppedOnChrome = ev.target && (
            ev.target.closest?.('#cbtOverlayToolbar') ||
            ev.target.closest?.('.cbt-ov-popover')
          );
          if (droppedOnChrome) return;

          const cx = Math.round(ev.clientX);
          const cy = Math.round(ev.clientY);
          const tool = btn.dataset.tool;
          const sym = btn.dataset.sym;
          const media = btn.dataset.media;
          const sfx = btn.dataset.sfx;
          const mus = btn.dataset.music;
          const cel = btn.dataset.cel;
          let created = null;

          if (sfx && sfx !== 'upload') {
            const p = SOUND_PRESETS.find(x => x.id === sfx);
            created = api.add('sound', { x: cx - 88, y: cy - 23, soundPreset: sfx, text: p ? p.label : sfx });
            api.trigger(created.id);
          } else if (mus && mus !== 'upload') {
            const p = MUSIC_PRESETS.find(x => x.id === mus);
            created = api.add('music', { x: cx - 105, y: cy - 24, musicPreset: mus, bpm: p?.bpm || 116, text: p ? p.label : mus });
            api.toggleMusic(created.id);
          } else if (cel) {
            const p = CELEBRATION_PRESETS.find(x => x.id === cel);
            created = api.add('celebration', { x: cx - 160, y: cy - 110, celebrationEffect: cel, text: p?.banner || 'Great Job!' });
            api.burst(created.id);
          } else if (sym) {
            const props = { symbol: sym, text: sym === 'keycap' ? 'Ctrl+S' : (SYMBOLS.find(s => s.id === sym)?.label || '') };
            if (sym === 'keycap') { props.width = 110; props.height = 56; }
            created = api.add('symbol', { ...props, x: cx - (props.width || 96) / 2, y: cy - (props.height || 96) / 2 });
          } else if (media === 'lottie-starter') {
            created = api.add('lottie', { x: cx - 90, y: cy - 90, lottieData: STARTER_LOTTIE, mediaName: 'Teaching Pulse Ring' });
          } else if (media === 'skia-reticle' || media === 'skia-progress' || media === 'skia-wave') {
            const key = media === 'skia-progress' ? 'progress-ring' : (media === 'skia-wave' ? 'callout-wave' : 'reticle');
            const preset = SKIA_PRESETS[key];
            created = api.add('skia', { x: cx - 100, y: cy - 100, skiaPreset: key, skiaScript: preset, mediaName: preset.name });
          } else if (tool === 'balloon') {
            created = api.add('balloon', { x: cx - 120, y: Math.max(12, cy - 126), tailX: cx, tailY: cy });
          } else if (tool === 'richtext') {
            created = api.add('richtext', { x: cx - 150, y: cy - 70 });
          } else if (tool === 'arrow') {
            created = api.add('arrow', { x1: cx - 95, y1: cy + 35, x2: cx + 95, y2: cy - 35, cx: cx - 10, cy: cy - 35 });
          } else if (tool === 'step') {
            created = api.add('step', { x: cx - 100, y: cy - 24 });
          } else if (tool === 'spotlight') {
            created = api.add('spotlight', { x: cx - 130, y: cy - 60 });
          } else if (tool === 'box') {
            created = api.add('box', { x: cx - 105, y: cy - 45 });
          } else if (tool === 'symbol') {
            created = api.add('symbol', { x: cx - 48, y: cy - 48 });
          } else if (tool === 'sound') {
            created = api.add('sound', { x: cx - 88, y: cy - 23 });
            api.trigger(created.id);
          } else if (tool === 'music') {
            created = api.add('music', { x: cx - 105, y: cy - 24 });
            api.toggleMusic(created.id);
          } else if (tool === 'celebration') {
            created = api.add('celebration', { x: cx - 160, y: cy - 110 });
            api.burst(created.id);
          }

          if (created) {
            closePopovers();
            if (ev.shiftKey) {
              const oldPe = els.stage.style.pointerEvents;
              els.stage.style.pointerEvents = 'none';
              const target = document.elementFromPoint(cx, cy);
              els.stage.style.pointerEvents = oldPe;
              if (target && !isOverlayDom(target)) {
                const sel = buildSelector(target);
                if (sel) api.snapToElement(created.id, sel);
              }
            }
            api.setTool('select');
            api.select(created.id);
          }
        };

        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
      });
    }
    wirePaletteDrag(els.toolbar);
    wirePaletteDrag(els.symPop);
    wirePaletteDrag(els.mediaPop);
    wirePaletteDrag(els.soundPop);
    wirePaletteDrag(els.musicPop);
    wirePaletteDrag(els.celPop);

    els.soundPop.addEventListener('click', e => {
      if (suppressClickOnce) { suppressClickOnce = false; return; }
      const b = e.target.closest('[data-sfx]');
      if (!b) return;
      const sfx = b.dataset.sfx;
      if (sfx === 'upload') { els.soundFileInput.value = ''; els.soundFileInput.click(); return; }
      const p = SOUND_PRESETS.find(x => x.id === sfx);
      const item = api.add('sound', { x: Math.round(window.innerWidth / 2 - 88), y: Math.round(window.innerHeight / 2 - 23), soundPreset: sfx, text: p ? p.label : sfx });
      api.trigger(item.id);
      api.select(item.id);
      closePopovers();
    });
    els.soundFileInput.addEventListener('change', async () => {
      const f = els.soundFileInput.files?.[0];
      if (!f) return;
      closePopovers();
      await api.uploadMediaFile(f, { asType: 'sound' });
    });

    els.musicPop.addEventListener('click', e => {
      if (suppressClickOnce) { suppressClickOnce = false; return; }
      const b = e.target.closest('[data-music]');
      if (!b) return;
      const mus = b.dataset.music;
      if (mus === 'upload') { els.musicFileInput.value = ''; els.musicFileInput.click(); return; }
      const p = MUSIC_PRESETS.find(x => x.id === mus);
      const item = api.add('music', { x: Math.round(window.innerWidth / 2 - 105), y: Math.round(window.innerHeight / 2 - 24), musicPreset: mus, bpm: p?.bpm || 116, text: p ? p.label : mus });
      api.toggleMusic(item.id);
      api.select(item.id);
      closePopovers();
    });
    els.musicFileInput.addEventListener('change', async () => {
      const f = els.musicFileInput.files?.[0];
      if (!f) return;
      closePopovers();
      await api.uploadMediaFile(f, { asType: 'music' });
    });

    els.celPop.addEventListener('click', e => {
      if (suppressClickOnce) { suppressClickOnce = false; return; }
      const b = e.target.closest('[data-cel]');
      if (!b) return;
      const cel = b.dataset.cel;
      const p = CELEBRATION_PRESETS.find(x => x.id === cel);
      const item = api.add('celebration', { x: Math.round(window.innerWidth / 2 - 160), y: Math.round(window.innerHeight / 2 - 110), celebrationEffect: cel, text: p?.banner || 'Great Job!' });
      api.burst(item.id);
      api.select(item.id);
      closePopovers();
    });

    // Rich Text formatting bar commands (keep selection focus inside contenteditable)
    els.richBar.addEventListener('mousedown', e => {
      if (e.target.closest('button')) e.preventDefault();
    });
    els.richBar.addEventListener('click', e => {
      const btn = e.target.closest('[data-rt]');
      if (!btn) return;
      const cmd = btn.dataset.rt;
      if (cmd === 'done') {
        stopInlineEdit();
        return;
      }
      if (!state.editingTextId) return;
      const editable = els.canvas?.querySelector(`[data-ov-id="${state.editingTextId}"] .cbt-ov-richtext-inner`);
      if (!editable) return;
      editable.focus();
      if (cmd === 'bold') document.execCommand('bold', false);
      else if (cmd === 'italic') document.execCommand('italic', false);
      else if (cmd === 'underline') document.execCommand('underline', false);
      else if (cmd === 'h3') document.execCommand('formatBlock', false, 'h3');
      else if (cmd === 'ul') document.execCommand('insertUnorderedList', false);
      else if (cmd === 'left') document.execCommand('justifyLeft', false);
      else if (cmd === 'center') document.execCommand('justifyCenter', false);
      else if (cmd === 'right') document.execCommand('justifyRight', false);
      else if (cmd === 'code') {
        const sel = window.getSelection()?.toString() || 'code';
        document.execCommand('insertHTML', false, `<code>${escHtml(sel)}</code>`);
      } else if (cmd === 'mark') {
        const sel = window.getSelection()?.toString() || 'note';
        document.execCommand('insertHTML', false, `<mark>${escHtml(sel)}</mark>`);
      }
      const it = state.items.find(x => x.id === state.editingTextId);
      if (it) {
        it.html = sanitizeRichHtml(editable.innerHTML);
        saveActive();
        const ta = els.inspector?.querySelector('[data-prop="html"]');
        if (ta && document.activeElement !== ta) ta.value = it.html;
      }
    });

    // Click outside active inline rich-text editor finishes editing cleanly
    document.addEventListener('pointerdown', e => {
      if (!state.editingTextId) return;
      if (e.target.closest?.('#cbtOverlayRichBar')) return;
      const node = els.canvas?.querySelector(`[data-ov-id="${state.editingTextId}"]`);
      if (node && node.contains(e.target)) return;
      stopInlineEdit();
    }, true);

    // Toolbar buttons
    els.toolbar.addEventListener('click', e => {
      if (suppressClickOnce) { suppressClickOnce = false; return; }
      const tbtn = e.target.closest('[data-tool]');
      if (tbtn) {
        const tool = tbtn.dataset.tool;
        if (tool === 'symbol') {
          placePopover(els.symPop, tbtn);
          return;
        }
        if (tool === 'media') {
          placePopover(els.mediaPop, tbtn);
          return;
        }
        if (tool === 'sound') {
          placePopover(els.soundPop, tbtn);
          return;
        }
        if (tool === 'music') {
          placePopover(els.musicPop, tbtn);
          return;
        }
        if (tool === 'celebration') {
          placePopover(els.celPop, tbtn);
          return;
        }
        if (tool === 'camera') {
          closePopovers();
          const item = api.add('camera', {
            x: Math.max(16, window.innerWidth - 272),
            y: Math.max(16, window.innerHeight - 312)
          });
          api.select(item.id);
          return;
        }
        if (tool === 'blur') {
          closePopovers();
          const item = api.add('blur', {
            x: Math.round(window.innerWidth / 2 - 140),
            y: Math.round(window.innerHeight / 2 - 34)
          });
          api.select(item.id);
          return;
        }
        closePopovers();
        api.setTool(tool);
        return;
      }
      const abtn = e.target.closest('[data-act]');
      if (!abtn) return;
      const act = abtn.dataset.act;
      if (act === 'undo') api.undo();
      else if (act === 'redo') api.redo();
      else if (act === 'ripple') {
        const next = !state.clickRippleEnabled;
        api.enableClickRipple(next);
        abtn.classList.toggle('active', next);
      } else if (act === 'keys') {
        const next = !state.keystrokeHudEnabled;
        api.enableKeystrokeHud(next);
        abtn.classList.toggle('active', next);
      } else if (act === 'export-json') {
        api.downloadScene();
      } else if (act === 'scene') {
        renderSceneList();
        placePopover(els.scenePop, abtn);
      } else if (act === 'clear') {
        api.clear();
      } else if (act === 'preview') {
        closePopovers();
        api.setMode('preview');
      } else if (act === 'record') {
        closePopovers();
        api.startCbtRecording();
      } else if (act === 'close') {
        api.close();
      }
    });

    // Symbol picker
    els.symPop.addEventListener('click', e => {
      if (suppressClickOnce) { suppressClickOnce = false; return; }
      const b = e.target.closest('[data-sym]');
      if (!b) return;
      const sym = b.dataset.sym;
      closePopovers();
      const props = { symbol: sym, text: sym === 'keycap' ? 'Ctrl+S' : (SYMBOLS.find(s => s.id === sym)?.label || '') };
      if (sym === 'keycap') { props.width = 110; props.height = 56; }
      const item = api.add('symbol', { ...props, x: Math.round(window.innerWidth / 2 - 48), y: Math.round(window.innerHeight / 2 - 48) });
      api.select(item.id);
    });

    // Media picker
    els.mediaPop.addEventListener('click', e => {
      if (suppressClickOnce) { suppressClickOnce = false; return; }
      const b = e.target.closest('[data-media]');
      if (!b) return;
      const kind = b.dataset.media;
      if (kind === 'upload') {
        els.fileInput.value = '';
        els.fileInput.click();
      } else if (kind === 'url') {
        const url = els.mediaUrl.value.trim();
        if (!url) return;
        api.addMediaUrl(url);
        els.mediaUrl.value = '';
        closePopovers();
      } else if (kind === 'lottie-starter') {
        const item = api.add('lottie', { x: Math.round(window.innerWidth / 2 - 90), y: Math.round(window.innerHeight / 2 - 90), lottieData: STARTER_LOTTIE, mediaName: 'Teaching Pulse Ring' });
        api.select(item.id);
        closePopovers();
      } else if (kind === 'skia-reticle' || kind === 'skia-progress' || kind === 'skia-wave') {
        const key = kind === 'skia-progress' ? 'progress-ring' : (kind === 'skia-wave' ? 'callout-wave' : 'reticle');
        const preset = SKIA_PRESETS[key];
        const item = api.add('skia', { x: Math.round(window.innerWidth / 2 - 100), y: Math.round(window.innerHeight / 2 - 100), skiaPreset: key, skiaScript: preset, mediaName: preset.name });
        api.select(item.id);
        closePopovers();
      }
    });

    els.fileInput.addEventListener('change', async () => {
      const file = els.fileInput.files?.[0];
      if (!file) return;
      closePopovers();
      await api.uploadMediaFile(file);
    });

    // Scene picker
    els.scenePop.addEventListener('click', e => {
      const b = e.target.closest('[data-scene]');
      if (!b) return;
      const act = b.dataset.scene;
      if (act === 'save') {
        const name = els.sceneName.value.trim() || `Scene ${Object.keys(readScenesMap()).length + 1}`;
        api.saveScene(name);
        els.sceneName.value = '';
        renderSceneList();
      } else if (act === 'export') {
        const json = api.exportScene();
        const blob = new Blob([json], { type: 'application/json' });
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob);
        a.download = `${APP_ID}-overlays.cbtscene.json`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else if (act === 'import') {
        els.sceneImport.value = '';
        els.sceneImport.click();
      } else if (act === 'load') {
        api.loadScene(b.dataset.name);
        closePopovers();
      } else if (act === 'del') {
        const map = readScenesMap();
        delete map[b.dataset.name];
        localStorage.setItem(SCENES_KEY, JSON.stringify(map));
        renderSceneList();
      }
    });

    els.sceneImport.addEventListener('change', async () => {
      const file = els.sceneImport.files?.[0];
      if (!file) return;
      const text = await file.text();
      api.importScene(text);
      closePopovers();
    });

    // Preview bar buttons
    els.previewBar.addEventListener('click', e => {
      const b = e.target.closest('[data-pv]');
      if (!b) return;
      const act = b.dataset.pv;
      if (act === 'prev') api.prevStep();
      else if (act === 'next') api.nextStep();
      else if (act === 'play') api.playSequence();
      else if (act === 'record') api.startCbtRecording();
      else if (act === 'edit') api.setMode('edit');
    });

    // Stage placement & pen drawing
    els.stage.addEventListener('pointerdown', e => {
      if (state.mode !== 'edit') return;
      if (state.pickingAnchor) {
        e.preventDefault();
        e.stopPropagation();
        els.stage.classList.remove('cbt-ov-picking');
        els.pickHi.style.display = 'none';
        const target = document.elementFromPoint(e.clientX, e.clientY);
        state.pickingAnchor = false;
        if (target && !isOverlayDom(target) && state.selectedId) {
          const sel = buildSelector(target);
          if (sel) api.snapToElement(state.selectedId, sel);
        }
        return;
      }
      if (state.tool === 'select') {
        if (e.target === els.stage || e.target === els.canvas) {
          api.select(null);
          closePopovers();
        }
        return;
      }
      if (state.tool === 'pen') {
        e.preventDefault();
        const pts = [[Math.round(e.clientX), Math.round(e.clientY)]];
        const item = api.add('pen', { points: pts });
        const move = ev => {
          pts.push([Math.round(ev.clientX), Math.round(ev.clientY)]);
          item.points = pts;
          renderStage();
        };
        const up = () => {
          saveActive();
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          api.setTool('select');
          api.select(item.id);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        return;
      }
      if (state.tool === 'arrow') {
        e.preventDefault();
        const x1 = Math.round(e.clientX), y1 = Math.round(e.clientY);
        const item = api.add('arrow', { x1, y1, x2: x1 + 40, y2: y1 + 10, cx: x1 + 20, cy: y1 - 24 });
        const move = ev => {
          item.x2 = Math.round(ev.clientX);
          item.y2 = Math.round(ev.clientY);
          item.cx = Math.round((x1 + item.x2) / 2);
          item.cy = Math.round((y1 + item.y2) / 2 - 28);
          renderStage();
        };
        const up = () => {
          saveActive();
          window.removeEventListener('pointermove', move);
          window.removeEventListener('pointerup', up);
          api.setTool('select');
          api.select(item.id);
        };
        window.addEventListener('pointermove', move);
        window.addEventListener('pointerup', up);
        return;
      }
      // Click-to-place other tools
      const item = api.add(state.tool, { x: Math.round(e.clientX - 100), y: Math.round(e.clientY - 40) });
      api.setTool('select');
      api.select(item.id);
    });

    // Anchor picker hover highlight
    window.addEventListener('pointermove', e => {
      if (!state.pickingAnchor) return;
      const oldPe = els.stage.style.pointerEvents;
      els.stage.style.pointerEvents = 'none';
      const target = document.elementFromPoint(e.clientX, e.clientY);
      els.stage.style.pointerEvents = oldPe;
      if (target && !isOverlayDom(target)) {
        const r = target.getBoundingClientRect();
        els.pickHi.style.display = 'block';
        els.pickHi.style.left = `${r.left}px`;
        els.pickHi.style.top = `${r.top}px`;
        els.pickHi.style.width = `${r.width}px`;
        els.pickHi.style.height = `${r.height}px`;
      } else {
        els.pickHi.style.display = 'none';
      }
    }, true);

    // Drag & drop media files onto viewport while open
    let dragDepth = 0;
    window.addEventListener('dragenter', e => {
      if (!state.open || state.mode !== 'edit') return;
      if (!e.dataTransfer?.types?.includes('Files')) return;
      dragDepth++;
      els.dropHint.style.display = 'flex';
    });
    window.addEventListener('dragover', e => {
      if (!state.open || state.mode !== 'edit') return;
      if (e.dataTransfer?.types?.includes('Files')) e.preventDefault();
    });
    window.addEventListener('dragleave', () => {
      if (dragDepth > 0) dragDepth--;
      if (dragDepth === 0 && els.dropHint) els.dropHint.style.display = 'none';
    });
    window.addEventListener('drop', async e => {
      dragDepth = 0;
      if (els.dropHint) els.dropHint.style.display = 'none';
      if (!state.open || state.mode !== 'edit') return;
      const file = e.dataTransfer?.files?.[0];
      if (!file) return;
      e.preventDefault();
      await api.uploadMediaFile(file, { x: Math.round(e.clientX - 120), y: Math.round(e.clientY - 80) });
    });

    // Keyboard shortcuts
    window.addEventListener('keydown', e => {
      if (!state.open) return;
      const tag = (e.target?.tagName || '').toUpperCase();
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || e.target?.isContentEditable) return;

      if (state.mode === 'preview') {
        if (e.key === 'ArrowRight') { e.preventDefault(); api.nextStep(); }
        else if (e.key === 'ArrowLeft') { e.preventDefault(); api.prevStep(); }
        else if (e.key === 'Escape') { e.preventDefault(); api.setMode('edit'); }
        return;
      }
      if (state.mode !== 'edit') return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); api.undo(); return; }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'y') { e.preventDefault(); api.redo(); return; }
      if ((e.key === 'Delete' || e.key === 'Backspace') && state.selectedId) { e.preventDefault(); api.remove(state.selectedId); return; }
      if (e.key === 'Escape') {
        closePopovers();
        if (state.editingTextId) stopInlineEdit();
        else if (state.pickingAnchor) { state.pickingAnchor = false; els.stage.classList.remove('cbt-ov-picking'); els.pickHi.style.display = 'none'; }
        else if (state.tool !== 'select') api.setTool('select');
        else api.select(null);
        return;
      }
      const map = { KeyV: 'select', KeyB: 'balloon', KeyT: 'richtext', KeyA: 'arrow', KeyN: 'step', KeyS: 'spotlight', KeyR: 'box', KeyI: 'symbol', KeyP: 'pen', KeyM: 'media', KeyU: 'sound', KeyG: 'music', KeyC: 'celebration' };
      if (!e.ctrlKey && !e.altKey && !e.metaKey && map[e.code]) {
        e.preventDefault();
        if (map[e.code] === 'symbol') {
          const btn = els.toolbar.querySelector('[data-tool="symbol"]');
          if (btn) placePopover(els.symPop, btn);
        } else if (map[e.code] === 'media') {
          const btn = els.toolbar.querySelector('[data-tool="media"]');
          if (btn) placePopover(els.mediaPop, btn);
        } else if (map[e.code] === 'sound') {
          const btn = els.toolbar.querySelector('[data-tool="sound"]');
          if (btn) placePopover(els.soundPop, btn);
        } else if (map[e.code] === 'music') {
          const btn = els.toolbar.querySelector('[data-tool="music"]');
          if (btn) placePopover(els.musicPop, btn);
        } else if (map[e.code] === 'celebration') {
          const btn = els.toolbar.querySelector('[data-tool="celebration"]');
          if (btn) placePopover(els.celPop, btn);
        } else {
          api.setTool(map[e.code]);
        }
      }
    });

    // Keep anchored overlays locked on scroll / resize
    const syncAnchors = () => {
      if (!state.open && state.mode !== 'record') return;
      let moved = false;
      for (const it of state.items) {
        if (!it.anchorSelector) continue;
        const t = safeQuery(it.anchorSelector);
        if (!t) continue;
        const r = t.getBoundingClientRect();
        const nx = Math.round(r.left - (it.type === 'spotlight' || it.type === 'box' ? 6 : 0));
        const ny = Math.round(r.top - (it.type === 'spotlight' || it.type === 'box' ? 6 : 0));
        if (it.x !== nx || it.y !== ny) {
          it.x = nx; it.y = ny; moved = true;
        }
      }
      if (moved) renderStage();
    };
    window.addEventListener('scroll', syncAnchors, true);
    window.addEventListener('resize', syncAnchors);
  }

  function isOverlayDom(el) {
    if (!el || !el.closest) return false;
    return !!(
      el.closest('#cbtOverlayStage') ||
      el.closest('#cbtOverlayToolbar') ||
      el.closest('#cbtOverlayInspector') ||
      el.closest('#cbtOverlayPreviewBar') ||
      el.closest('#cbtOverlayRichBar') ||
      el.closest('.cbt-ov-popover') ||
      el.closest('#cbtOverlayPickHighlight')
    );
  }

  function safeQuery(sel) {
    try { return document.querySelector(sel); } catch { return null; }
  }

  function buildSelector(el) {
    if (!el || el === document.body) return '';
    if (el.id) return `#${CSS.escape(el.id)}`;
    const tid = el.getAttribute('data-testid');
    if (tid) return `[data-testid="${CSS.escape(tid)}"]`;
    const parts = [];
    let cur = el;
    for (let i = 0; i < 4 && cur && cur !== document.body; i++) {
      let part = cur.tagName.toLowerCase();
      if (cur.id) { parts.unshift(`#${CSS.escape(cur.id)}`); break; }
      const parent = cur.parentElement;
      if (parent) {
        const sibs = Array.from(parent.children).filter(c => c.tagName === cur.tagName);
        if (sibs.length > 1) part += `:nth-of-type(${sibs.indexOf(cur) + 1})`;
      }
      parts.unshift(part);
      cur = parent;
    }
    return parts.join(' > ');
  }

  function isVisibleNow(it) {
    if (it.visible === false) return false;
    if (it.route && !window.location.pathname.startsWith(it.route)) return false;
    if (state.mode === 'record') {
      const sh = it.showAtSec === '' || it.showAtSec === null || it.showAtSec === undefined ? null : Number(it.showAtSec);
      const hi = it.hideAtSec === '' || it.hideAtSec === null || it.hideAtSec === undefined ? null : Number(it.hideAtSec);
      if (sh !== null && Number.isFinite(sh) && state.lastElapsedSec < sh) return false;
      if (hi !== null && Number.isFinite(hi) && state.lastElapsedSec > hi) return false;
    }
    return true;
  }

  // The name a person sees for an item's kind: the toolbar's own word for it (without its icon).
  function typeName(type) {
    const words = els.toolbar?.querySelector(`[data-tool="${type}"]`)?.textContent.trim().match(/[A-Za-z]{2,}$/)?.[0];
    return words || type.charAt(0).toUpperCase() + type.slice(1);
  }

  function startInlineEdit(id) {
    const it = state.items.find(x => x.id === id);
    if (!it || it.type !== 'richtext') return;
    ensureDom();
    state.editingTextId = id;
    api.select(id);
    const node = els.canvas?.querySelector(`[data-ov-id="${id}"]`);
    const box = node?.querySelector('.cbt-ov-richtext-inner');
    if (!box) return;
    box.contentEditable = 'true';
    box.classList.add('editing');
    box.focus();
    const r = node.getBoundingClientRect();
    els.richBar.style.display = 'inline-flex';
    const bw = els.richBar.offsetWidth || 380;
    els.richBar.style.left = `${clamp(r.left, 8, window.innerWidth - bw - 8)}px`;
    els.richBar.style.top = `${Math.max(8, r.top - 42)}px`;
  }

  function stopInlineEdit() {
    if (!state.editingTextId) return;
    const id = state.editingTextId;
    const it = state.items.find(x => x.id === id);
    const box = els.canvas?.querySelector(`[data-ov-id="${id}"] .cbt-ov-richtext-inner`);
    if (box) {
      if (it) it.html = sanitizeRichHtml(box.innerHTML);
      box.contentEditable = 'false';
      box.classList.remove('editing');
    }
    state.editingTextId = null;
    if (els.richBar) els.richBar.style.display = 'none';
    saveActive();
    renderStage();
  }

  // --- Stage Rendering ---
  function renderStage() {
    ensureDom();
    const showStage = state.open || state.mode === 'record';
    els.stage.style.display = showStage ? 'block' : 'none';
    els.stage.dataset.cbtOverlayMode = state.mode;
    els.stage.classList.toggle('cbt-ov-placing', state.open && state.mode === 'edit' && state.tool !== 'select');

    els.toolbar.style.display = state.open && state.mode === 'edit' ? 'flex' : 'none';
    els.previewBar.style.display = state.open && state.mode === 'preview' ? 'flex' : 'none';
    els.inspector.style.display = state.open && state.mode === 'edit' && state.selectedId ? 'flex' : 'none';
    if (state.mode !== 'edit' && state.editingTextId) stopInlineEdit();

    els.toolbar.querySelectorAll('[data-tool]').forEach(btn => {
      btn.classList.toggle('active', btn.dataset.tool === state.tool);
    });

    if (!showStage) return;

    // Spotlight mask SVG
    const spots = state.items.filter(it => it.type === 'spotlight' && isVisibleNow(it));
    if (spots.length > 0) {
      const maskRects = spots.map(s => `<rect x="${s.x}" y="${s.y}" width="${Math.max(10, s.width)}" height="${Math.max(10, s.height)}" rx="${s.borderRadius || 12}" fill="#000"/>`).join('');
      const rings = spots.map(s => `<rect x="${s.x}" y="${s.y}" width="${Math.max(10, s.width)}" height="${Math.max(10, s.height)}" rx="${s.borderRadius || 12}" fill="none" stroke="${escHtml(s.stroke || '#38bdf8')}" stroke-width="${s.strokeWidth || 3}"/>`).join('');
      const fill = escHtml(spots[0].fill || 'rgba(15,23,42,0.62)');
      els.spotlightSvg.innerHTML = `<defs><mask id="cbtOvSpotMask"><rect x="0" y="0" width="100%" height="100%" fill="#fff"/>${maskRects}</mask></defs><rect x="0" y="0" width="100%" height="100%" fill="${fill}" mask="url(#cbtOvSpotMask)"/>${rings}`;
    } else {
      els.spotlightSvg.innerHTML = '';
    }

    // Preserve live <video>/<canvas> DOM nodes across re-renders where possible
    const existing = new Map();
    Array.from(els.canvas.children).forEach(ch => { if (ch.dataset.ovId) existing.set(ch.dataset.ovId, ch); });

    const ordered = [...state.items].sort((a, b) => (a.zIndex || 0) - (b.zIndex || 0));
    const keepIds = new Set();
    for (const it of ordered) {
      if (!isVisibleNow(it)) continue;
      keepIds.add(it.id);
      let node = existing.get(it.id);
      if (!node || node.dataset.ovType !== it.type) {
        if (node) node.remove();
        node = document.createElement('div');
        node.className = 'cbt-ov-item';
        node.dataset.ovId = it.id;
        node.dataset.ovType = it.type;
        if (it.type === 'arrow' || it.type === 'pen') node.classList.add('cbt-ov-arrow-item');
        wireItemDrag(node, it.id);
        els.canvas.appendChild(node);
      }
      updateItemNode(node, it);
    }
    for (const [id, ch] of existing) {
      if (!keepIds.has(id)) ch.remove();
    }
    renderInspector();
  }

  function updateItemNode(node, it) {
    const isSel = it.id === state.selectedId && state.mode === 'edit';
    node.classList.toggle('selected', isSel);
    node.classList.toggle('cbt-ov-anim-fade', it.animation === 'fade');
    node.classList.toggle('cbt-ov-anim-pop', it.animation === 'pop');
    node.classList.toggle('cbt-ov-anim-pulse', it.animation === 'pulse');
    node.classList.toggle('cbt-ov-anim-bounce', it.animation === 'bounce');
    node.style.opacity = String(clamp(Number(it.opacity ?? 1), 0, 1));
    node.style.zIndex = String(it.zIndex || 1);

    if (it.type === 'arrow' || it.type === 'pen') {
      node.style.left = '0px';
      node.style.top = '0px';
      node.style.width = '100vw';
      node.style.height = '100vh';
      node.style.transform = '';
      if (it.type === 'arrow') {
        const mid = `cbtArr_${it.id.replace(/[^a-zA-Z0-9_]/g, '')}`;
        const dash = it.arrowStyle === 'dashed' ? 'stroke-dasharray="9 6"' : '';
        const animCls = it.arrowStyle === 'animated' ? 'cbt-ov-arrow-animated' : '';
        const d = `M ${it.x1} ${it.y1} Q ${it.cx} ${it.cy} ${it.x2} ${it.y2}`;
        node.innerHTML = `<svg width="100%" height="100%" style="position:fixed;inset:0;overflow:visible;pointer-events:none;">
          <defs><marker id="${mid}" markerWidth="10" markerHeight="10" refX="7" refY="3.5" orient="auto"><polygon points="0 0, 8 3.5, 0 7" fill="${escHtml(it.stroke || '#f59e0b')}"/></marker></defs>
          <path d="${d}" fill="none" stroke="transparent" stroke-width="18" style="pointer-events:${state.mode === 'edit' ? 'stroke' : 'none'};cursor:move;" data-ov-hit="1"/>
          <path d="${d}" fill="none" stroke="${escHtml(it.stroke || '#f59e0b')}" stroke-width="${it.strokeWidth || 4}" stroke-linecap="round" marker-end="url(#${mid})" ${dash} class="${animCls}"/>
        </svg>
        <div class="cbt-ov-handle" data-h="p1" style="left:${it.x1}px;top:${it.y1}px;position:fixed;" title="Drag arrow start"></div>
        <div class="cbt-ov-handle" data-h="ctrl" style="left:${it.cx}px;top:${it.cy}px;position:fixed;" title="Drag curve"></div>
        <div class="cbt-ov-handle" data-h="p2" style="left:${it.x2}px;top:${it.y2}px;position:fixed;" title="Drag arrow tip"></div>`;
      } else {
        const d = (it.points || []).map((p, i) => `${i === 0 ? 'M' : 'L'} ${p[0]} ${p[1]}`).join(' ');
        node.innerHTML = `<svg width="100%" height="100%" style="position:fixed;inset:0;overflow:visible;pointer-events:none;">
          <path d="${d}" fill="none" stroke="transparent" stroke-width="18" style="pointer-events:${state.mode === 'edit' ? 'stroke' : 'none'};cursor:move;" data-ov-hit="1"/>
          <path d="${d}" fill="none" stroke="${escHtml(it.stroke || '#f59e0b')}" stroke-width="${it.strokeWidth || 4}" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>`;
      }
      return;
    }

    node.style.left = `${Math.round(it.x)}px`;
    node.style.top = `${Math.round(it.y)}px`;
    node.style.width = `${Math.max(24, Math.round(it.width))}px`;
    node.style.height = `${Math.max(24, Math.round(it.height))}px`;
    node.style.transform = it.rotation ? `rotate(${it.rotation}deg)` : '';

    const handlesHtml = '<div class="cbt-ov-handle" data-h="nw" title="Resize"></div>'
      + '<div class="cbt-ov-handle" data-h="n" title="Resize height"></div>'
      + '<div class="cbt-ov-handle" data-h="ne" title="Resize"></div>'
      + '<div class="cbt-ov-handle" data-h="e" title="Resize width"></div>'
      + '<div class="cbt-ov-handle" data-h="se" title="Resize"></div>'
      + '<div class="cbt-ov-handle" data-h="s" title="Resize height"></div>'
      + '<div class="cbt-ov-handle" data-h="sw" title="Resize"></div>'
      + '<div class="cbt-ov-handle" data-h="w" title="Resize width"></div>'
      + '<div class="cbt-ov-handle" data-h="rot" title="Rotate"></div>';

    if (it.type === 'balloon') {
      const w = Math.max(40, it.width);
      const h = Math.max(40, it.height);
      const r = Math.min(Number(it.borderRadius) || 14, h / 2, w / 2);
      const relTx = (it.tailX ?? (it.x + 44)) - it.x;
      const relTy = (it.tailY ?? (it.y + h + 34)) - it.y;
      const baseX = clamp(relTx, r + 14, w - r - 14);
      const baseY = relTy >= h / 2 ? h : 0;
      const fill = escHtml(it.fill || '#1e293b');
      const stroke = escHtml(it.stroke || '#38bdf8');
      const sw = Number(it.strokeWidth) || 2;
      node.innerHTML = `<div class="cbt-ov-anim-body">
        <svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" style="overflow:visible;position:absolute;inset:0;filter:drop-shadow(0 10px 24px rgba(0,0,0,0.32));">
          <polygon points="${baseX - 10},${baseY} ${baseX + 10},${baseY} ${relTx},${relTy}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}" stroke-linejoin="round"/>
          <rect x="0" y="0" width="${w}" height="${h}" rx="${r}" ry="${r}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>
          <polygon points="${baseX - 9},${baseY + (baseY === 0 ? 1 : -1)} ${baseX + 9},${baseY + (baseY === 0 ? 1 : -1)} ${relTx},${relTy}" fill="${fill}"/>
        </svg>
        <div class="cbt-ov-balloon-text" style="color:${escHtml(it.textColor || '#f8fafc')};font-size:${Number(it.fontSize) || 15}px;font-weight:700;" data-ov-editable="text">${escHtml(it.text || '')}${it.subtext ? `<span class="cbt-ov-balloon-sub" style="font-weight:500;">${escHtml(it.subtext)}</span>` : ''}</div>
      </div>${handlesHtml}<div class="cbt-ov-handle" data-h="tail" style="left:${relTx}px;top:${relTy}px;" title="Drag balloon tail"></div>`;
    } else if (it.type === 'richtext') {
      const isEditing = state.editingTextId === it.id;
      let rtBox = node.querySelector('.cbt-ov-richtext-inner');
      if (!rtBox) {
        node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-richtext-inner"></div></div>${handlesHtml}`;
        rtBox = node.querySelector('.cbt-ov-richtext-inner');
        rtBox.addEventListener('input', () => {
          const cur = state.items.find(x => x.id === it.id);
          if (!cur) return;
          cur.html = sanitizeRichHtml(rtBox.innerHTML);
          saveActive();
          const ta = els.inspector?.querySelector('[data-prop="html"]');
          if (ta && document.activeElement !== ta) ta.value = cur.html;
        });
        rtBox.addEventListener('paste', ev => {
          const clipHtml = ev.clipboardData?.getData('text/html');
          if (!clipHtml) return;
          ev.preventDefault();
          document.execCommand('insertHTML', false, sanitizeRichHtml(clipHtml));
        });
      }
      rtBox.style.background = it.fill || '#0f172a';
      rtBox.style.color = it.textColor || '#f8fafc';
      rtBox.style.fontSize = `${Number(it.fontSize) || 15}px`;
      rtBox.style.borderRadius = `${Number(it.borderRadius) || 12}px`;
      rtBox.style.border = it.strokeWidth > 0 ? `${it.strokeWidth}px solid ${it.stroke || '#38bdf8'}` : 'none';
      if (!isEditing) {
        const clean = sanitizeRichHtml(it.html || '');
        if (rtBox.innerHTML !== clean) rtBox.innerHTML = clean;
      }
    } else if (it.type === 'step') {
      node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-step-wrap">
        <div class="cbt-ov-step-circle" style="background:${escHtml(it.fill || '#4f46e5')};color:${escHtml(it.textColor || '#fff')};border:2px solid ${escHtml(it.stroke || '#c7d2fe')};">${escHtml(it.stepNumber ?? 1)}</div>
        ${it.text ? `<div class="cbt-ov-step-label" style="background:${escHtml(it.fill || '#4f46e5')};color:${escHtml(it.textColor || '#fff')};border:1px solid ${escHtml(it.stroke || '#c7d2fe')};font-size:${Number(it.fontSize) || 14}px;">${escHtml(it.text)}</div>` : ''}
      </div></div>${handlesHtml}`;
    } else if (it.type === 'spotlight') {
      node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-box-inner" style="border-radius:${Number(it.borderRadius) || 14}px;border:${state.mode === 'edit' ? '1px dashed rgba(56,189,248,0.65)' : 'none'};"></div></div>${handlesHtml}`;
    } else if (it.type === 'box') {
      node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-box-inner" style="border-radius:${Number(it.borderRadius) || 12}px;background:${escHtml(it.fill || 'rgba(56,189,248,0.10)')};border:${Number(it.strokeWidth) || 3}px solid ${escHtml(it.stroke || '#38bdf8')};box-shadow:0 0 0 3px rgba(56,189,248,0.18);">
        ${it.text ? `<span class="cbt-ov-box-tag" style="background:${escHtml(it.stroke || '#38bdf8')};color:#0f172a;">${escHtml(it.text)}</span>` : ''}
      </div></div>${handlesHtml}`;
    } else if (it.type === 'symbol') {
      const inner = it.symbol === 'keycap'
        ? `<div class="cbt-ov-keycap" style="font-size:${Math.max(12, Number(it.fontSize) || 16)}px;">${escHtml(it.text || 'Ctrl+S')}</div>`
        : `${renderSymbolSvg(it.symbol, it.stroke, it.fill)}${it.text ? `<div style="font-size:${Number(it.fontSize) || 12}px;font-weight:700;color:${escHtml(it.textColor || '#f8fafc')};background:rgba(15,23,42,0.78);padding:2px 7px;border-radius:6px;white-space:nowrap;">${escHtml(it.text)}</div>` : ''}`;
      node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-symbol-inner">${inner}</div></div>${handlesHtml}`;
    } else if (it.type === 'image') {
      const src = getMediaUrl(it);
      const rad = it.maskShape === 'circle' ? '50%' : (it.maskShape === 'rect' ? '0px' : `${Number(it.borderRadius) || 12}px`);
      let img = node.querySelector('img');
      if (!img) {
        node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-media-inner"><img alt="${escHtml(it.mediaName || 'overlay')}" /><span class="cbt-ov-media-badge">IMG</span></div></div>${handlesHtml}`;
        img = node.querySelector('img');
      }
      const wrap = node.querySelector('.cbt-ov-media-inner');
      if (wrap) {
        wrap.style.borderRadius = rad;
        wrap.style.border = it.strokeWidth > 0 ? `${it.strokeWidth}px solid ${it.stroke || '#38bdf8'}` : 'none';
      }
      if (img && src && img.getAttribute('src') !== src) img.src = src;
      if (img) img.style.objectFit = it.objectFit || 'contain';
    } else if (it.type === 'video') {
      const src = getMediaUrl(it);
      const rad = it.maskShape === 'circle' ? '50%' : (it.maskShape === 'rect' ? '0px' : `${Number(it.borderRadius) || 14}px`);
      let vid = node.querySelector('video');
      if (!vid) {
        node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-media-inner"><video playsinline></video><span class="cbt-ov-media-badge">VIDEO</span></div></div>${handlesHtml}`;
        vid = node.querySelector('video');
      }
      const wrap = node.querySelector('.cbt-ov-media-inner');
      if (wrap) {
        wrap.style.borderRadius = rad;
        wrap.style.background = it.fill || '#000';
        wrap.style.border = it.strokeWidth > 0 ? `${it.strokeWidth}px solid ${it.stroke || '#38bdf8'}` : 'none';
      }
      if (vid) {
        if (src && vid.getAttribute('src') !== src) vid.src = src;
        vid.loop = it.loop !== false;
        vid.muted = it.muted !== false;
        vid.volume = clamp(Number(it.volume ?? 1), 0, 1);
        vid.playbackRate = clamp(Number(it.playbackRate ?? 1), 0.25, 4);
        vid.style.objectFit = it.objectFit || 'cover';
        const ps = getPlayState(it);
        if (ps.playing && vid.paused && src) vid.play().catch(() => {});
        else if (!ps.playing && !vid.paused) vid.pause();
      }
    } else if (it.type === 'sound' || it.type === 'music') {
        const isMusic = it.type === 'music';
        const playing = getPlayState(it).playing || state.musicLoops.has(it.id);
        const hideLive = it.visibleInPreview ? '0' : '1';
        node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-audio-pill ${isMusic ? 'music' : ''} ${playing ? 'playing' : ''}" data-hide-live="${hideLive}" style="border-color:${escHtml(it.stroke || (isMusic ? '#a855f7' : '#38bdf8'))};color:${escHtml(it.textColor || '#f8fafc')};">
          <span>${isMusic ? '♪' : '🔊'}</span>
          <span style="overflow:hidden;text-overflow:ellipsis;">${escHtml(it.text || (isMusic ? it.musicPreset : it.soundPreset))}</span>
          <span class="cbt-ov-eq"><span></span><span></span><span></span></span>
        </div></div>${handlesHtml}`;
      } else if (it.type === 'camera') {
        const rad = (it.maskShape === 'circle' || it.maskShape === 'oval') ? '50%' : (it.maskShape === 'rect' ? '0px' : `${Number(it.borderRadius ?? 22)}px`);
        const liveStream = state.cameraStreams.get(it.id);
        const mirrored = it.mirror !== false;
        const glow = it.speakingGlow !== false;
        const borderCss = it.strokeWidth > 0 ? `${it.strokeWidth}px solid ${escHtml(it.stroke || '#38bdf8')}` : 'none';
        const avatarSrc = getMediaUrl(it) || it.mediaSrc || '';
        const showPlate = it.showNameplate !== false && (it.text || it.subtext);
        let inner = '';
        if (it.cameraMode === 'webcam' && liveStream) {
          inner = `<video autoplay playsinline muted></video>`;
        } else if (avatarSrc) {
          inner = `<img src="${escHtml(avatarSrc)}" alt="${escHtml(it.text || 'Presenter')}" />`;
        } else {
          inner = `<div class="cbt-ov-camera-placeholder"><span style="font-size:36px;">👤</span><span>${escHtml(it.text || 'Presenter')}</span></div>`;
        }
        const plate = showPlate
          ? `<div class="cbt-ov-camera-nameplate">${escHtml(it.text || '')}${it.subtext ? `<small>${escHtml(it.subtext)}</small>` : ''}</div>`
          : '';
        node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-camera ${mirrored ? 'mirrored' : ''} ${glow ? 'speaking' : ''}" style="border-radius:${rad};border:${borderCss};">${inner}${plate}</div></div>${handlesHtml}`;
        if (it.cameraMode === 'webcam' && liveStream) {
          const vid = node.querySelector('video');
          if (vid && vid.srcObject !== liveStream) {
            try {
              vid.srcObject = liveStream;
              vid.play().catch(() => {});
            } catch {}
          }
        }
      } else if (it.type === 'blur') {
        const px = clamp(Number(it.blurPx ?? 14), 2, 48);
        const rad = `${Number(it.borderRadius ?? 10)}px`;
        const borderCss = it.strokeWidth > 0 ? `${it.strokeWidth}px solid ${escHtml(it.stroke || 'rgba(148,163,184,0.45)')}` : 'none';
        const label = it.showLabel !== false && it.text
          ? `<span class="cbt-ov-blur-label">${escHtml(it.text)}</span>`
          : '';
        node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-blur" style="border-radius:${rad};border:${borderCss};backdrop-filter:blur(${px}px);-webkit-backdrop-filter:blur(${px}px);background:${escHtml(it.fill || 'rgba(15,23,42,0.35)')};">${label}</div></div>${handlesHtml}`;
      } else if (it.type === 'celebration') {
        let cvs = node.querySelector('canvas');
        if (!cvs) {
          node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-celebrate-wrap"><canvas></canvas>${it.text ? `<div class="cbt-ov-celebrate-banner">${escHtml(it.text)}</div>` : ''}</div></div>${handlesHtml}`;
          cvs = node.querySelector('canvas');
          spawnCelebrationBurst(it);
        } else {
          const wrap = node.querySelector('.cbt-ov-celebrate-wrap');
          let bn = node.querySelector('.cbt-ov-celebrate-banner');
          if (it.text) {
            if (!bn && wrap) { bn = document.createElement('div'); bn.className = 'cbt-ov-celebrate-banner'; wrap.appendChild(bn); }
            if (bn) bn.textContent = it.text;
          } else if (bn) {
            bn.remove();
          }
        }
        renderCelebrationFrame(cvs, it, 0.016);
      } else if (it.type === 'lottie' || it.type === 'skia') {
      let cvs = node.querySelector('canvas');
      if (!cvs) {
        const badge = it.type === 'lottie' ? 'LOTTIE' : 'SKIA';
        node.innerHTML = `<div class="cbt-ov-anim-body"><div class="cbt-ov-media-inner" style="box-shadow:none;"><canvas></canvas><span class="cbt-ov-media-badge">${badge}</span></div></div>${handlesHtml}`;
        cvs = node.querySelector('canvas');
      }
      const wrap = node.querySelector('.cbt-ov-media-inner');
      if (wrap) {
        wrap.style.borderRadius = it.maskShape === 'circle' ? '50%' : `${Number(it.borderRadius) || 0}px`;
        wrap.style.border = it.strokeWidth > 0 ? `${it.strokeWidth}px solid ${it.stroke || '#38bdf8'}` : 'none';
      }
      if (cvs) {
        const ps = getPlayState(it);
        if (it.type === 'lottie') {
          const data = it.lottieData || STARTER_LOTTIE;
          const fr = Number(data.fr) || 30;
          const ip = Number(data.ip) || 0;
          const op = Number(data.op) || 60;
          const span = Math.max(1, op - ip);
          const f = it.loop !== false ? ip + ((ps.time * fr) % span) : clamp(ip + ps.time * fr, ip, op);
          renderLottieFrame(cvs, data, f);
        } else {
          renderSkiaFrame(cvs, it.skiaScript || SKIA_PRESETS[it.skiaPreset] || SKIA_PRESETS.reticle, ps.time);
        }
      }
    }
  }

  function startAnimLoop() {
    if (state.rafId) return;
    state.lastRafMs = performance.now();
    const tick = now => {
      const dt = Math.min(0.1, (now - state.lastRafMs) / 1000);
      state.lastRafMs = now;
      if (state.open || state.mode === 'record') {
        for (const it of state.items) {
          if (it.type === 'celebration') {
            const node = els.canvas?.querySelector(`[data-ov-id="${it.id}"]`);
            const cvs = node?.querySelector('canvas');
            if (cvs) renderCelebrationFrame(cvs, it, dt);
            continue;
          }
          if (it.type !== 'lottie' && it.type !== 'skia') continue;
          const ps = getPlayState(it);
          if (ps.playing) ps.time += dt * (Number(it.playbackRate ?? ps.speed) || 1);
          const node = els.canvas?.querySelector(`[data-ov-id="${it.id}"]`);
          const cvs = node?.querySelector('canvas');
          if (!cvs) continue;
          if (it.type === 'lottie') {
            const data = it.lottieData || STARTER_LOTTIE;
            const fr = Number(data.fr) || 30;
            const ip = Number(data.ip) || 0;
            const op = Number(data.op) || 60;
            const span = Math.max(1, op - ip);
            const f = it.loop !== false ? ip + ((ps.time * fr) % span) : clamp(ip + ps.time * fr, ip, op);
            renderLottieFrame(cvs, data, f);
          } else {
            renderSkiaFrame(cvs, it.skiaScript || SKIA_PRESETS[it.skiaPreset] || SKIA_PRESETS.reticle, ps.time);
          }
        }
      }
      state.rafId = requestAnimationFrame(tick);
    };
    state.rafId = requestAnimationFrame(tick);
  }

  function wireItemDrag(node, id) {
    node.addEventListener('pointerdown', e => {
      if (state.mode !== 'edit' || state.tool !== 'select') return;
      const it = state.items.find(x => x.id === id);
      if (!it) return;

      const handle = e.target.closest('.cbt-ov-handle')?.dataset?.h || null;
      if (state.editingTextId === id && !handle) return;
      const isHit = handle || e.target.closest('[data-ov-hit]') || (it.type !== 'arrow' && it.type !== 'pen');
      if (!isHit) return;

      e.preventDefault();
      e.stopPropagation();
      api.select(id);
      pushHistory();

      const sx = e.clientX, sy = e.clientY;
      const orig = Object.assign({}, it, { points: (it.points || []).map(p => [...p]) });
      const origAspect = (orig.width > 0 && orig.height > 0) ? (orig.width / orig.height) : 1;
      const minSize = 32;
      const showSize = (txt, px, py) => {
        if (!els.sizeBadge) return;
        els.sizeBadge.textContent = txt;
        els.sizeBadge.style.left = `${Math.round(px + 14)}px`;
        els.sizeBadge.style.top = `${Math.round(py + 14)}px`;
        els.sizeBadge.style.display = 'block';
      };

      const move = ev => {
        const dx = ev.clientX - sx;
        const dy = ev.clientY - sy;
        const isResize = ['nw', 'n', 'ne', 'e', 'se', 's', 'sw', 'w'].includes(handle);
        if (isResize) {
          let nx = orig.x, ny = orig.y, nw = orig.width, nh = orig.height;
          if (handle.includes('e')) nw = Math.max(minSize, Math.round(orig.width + dx));
          if (handle.includes('s')) nh = Math.max(minSize, Math.round(orig.height + dy));
          if (handle.includes('w')) {
            nw = Math.max(minSize, Math.round(orig.width - dx));
            nx = Math.round(orig.x + (orig.width - nw));
          }
          if (handle.includes('n')) {
            nh = Math.max(minSize, Math.round(orig.height - dy));
            ny = Math.round(orig.y + (orig.height - nh));
          }
          if (ev.shiftKey && handle.length === 2) {
            if (Math.abs(nw - orig.width) >= Math.abs(nh - orig.height)) {
              const adjH = Math.max(minSize, Math.round(nw / origAspect));
              if (handle.includes('n')) ny = Math.round(orig.y + (orig.height - adjH));
              nh = adjH;
            } else {
              const adjW = Math.max(minSize, Math.round(nh * origAspect));
              if (handle.includes('w')) nx = Math.round(orig.x + (orig.width - adjW));
              nw = adjW;
            }
          }
          it.x = nx; it.y = ny; it.width = nw; it.height = nh;
          showSize(`${nw} × ${nh}`, ev.clientX, ev.clientY);
        } else if (handle === 'rot') {
          const cx = orig.x + orig.width / 2;
          const cy = orig.y + orig.height / 2;
          it.rotation = Math.round((Math.atan2(ev.clientY - cy, ev.clientX - cx) * 180) / Math.PI + 90);
          showSize(`${it.rotation}°`, ev.clientX, ev.clientY);
        } else if (handle === 'tail') {
          it.tailX = Math.round(orig.tailX + dx);
          it.tailY = Math.round(orig.tailY + dy);
        } else if (handle === 'p1') {
          it.x1 = Math.round(orig.x1 + dx);
          it.y1 = Math.round(orig.y1 + dy);
        } else if (handle === 'p2') {
          it.x2 = Math.round(orig.x2 + dx);
          it.y2 = Math.round(orig.y2 + dy);
        } else if (handle === 'ctrl') {
          it.cx = Math.round(orig.cx + dx);
          it.cy = Math.round(orig.cy + dy);
        } else if (it.type === 'arrow') {
          it.x1 = Math.round(orig.x1 + dx); it.y1 = Math.round(orig.y1 + dy);
          it.x2 = Math.round(orig.x2 + dx); it.y2 = Math.round(orig.y2 + dy);
          it.cx = Math.round(orig.cx + dx); it.cy = Math.round(orig.cy + dy);
        } else if (it.type === 'pen') {
          it.points = orig.points.map(p => [Math.round(p[0] + dx), Math.round(p[1] + dy)]);
        } else {
          it.x = Math.round(orig.x + dx);
          it.y = Math.round(orig.y + dy);
          if (it.type === 'balloon') {
            it.tailX = Math.round((orig.tailX ?? orig.x + 44) + dx);
            it.tailY = Math.round((orig.tailY ?? orig.y + orig.height + 34) + dy);
          }
          if (ev.shiftKey) {
            const oldPe = els.stage.style.pointerEvents;
            els.stage.style.pointerEvents = 'none';
            const t = document.elementFromPoint(ev.clientX, ev.clientY);
            els.stage.style.pointerEvents = oldPe;
            if (t && !isOverlayDom(t)) {
              const r = t.getBoundingClientRect();
              els.pickHi.style.display = 'block';
              els.pickHi.style.left = `${r.left}px`;
              els.pickHi.style.top = `${r.top}px`;
              els.pickHi.style.width = `${r.width}px`;
              els.pickHi.style.height = `${r.height}px`;
            } else {
              els.pickHi.style.display = 'none';
            }
          }
        }
        renderStage();
      };
      const up = ev => {
        if (els.sizeBadge) els.sizeBadge.style.display = 'none';
        if (els.pickHi) els.pickHi.style.display = 'none';
        if (!handle && ev.shiftKey && it.type !== 'pen') {
          const oldPe = els.stage.style.pointerEvents;
          els.stage.style.pointerEvents = 'none';
          const t = document.elementFromPoint(ev.clientX, ev.clientY);
          els.stage.style.pointerEvents = oldPe;
          if (t && !isOverlayDom(t)) {
            const sel = buildSelector(t);
            if (sel) api.snapToElement(it.id, sel);
          }
        }
        saveActive();
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', up);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', up);
    });

    // Double-click to inline-edit caption or Rich Text / HTML box
    node.addEventListener('dblclick', e => {
      if (state.mode !== 'edit') return;
      const it = state.items.find(x => x.id === id);
      if (!it) return;
      if (it.type === 'richtext') {
        e.stopPropagation();
        startInlineEdit(id);
        return;
      }
      if (!['balloon', 'step', 'box', 'symbol'].includes(it.type)) return;
      e.stopPropagation();
      const input = els.inspector.querySelector('[data-prop="text"]');
      if (input) { input.focus(); input.select(); }
    });
  }

  // --- Property Inspector ---
  function renderInspector() {
    if (!els.inspector || !state.open || state.mode !== 'edit' || !state.selectedId) {
      if (els.inspector) els.inspector.style.display = 'none';
      return;
    }
    const it = state.items.find(x => x.id === state.selectedId);
    if (!it) { els.inspector.style.display = 'none'; return; }
    // Avoid rebuilding while the user is actively typing inside the inspector
    if (els.inspector.contains(document.activeElement) && els.inspector.dataset.forId === it.id) {
      return;
    }
    els.inspector.dataset.forId = it.id;
    els.inspector.style.display = 'flex';

    const isMedia = ['image', 'video', 'lottie', 'skia'].includes(it.type);
    const isAnimMedia = ['video', 'lottie', 'skia'].includes(it.type);
    const ps = isAnimMedia ? getPlayState(it) : null;

    els.inspector.innerHTML = `
      <div class="cbt-ov-insp-head">
        <strong style="text-transform:uppercase;font-size:11.5px;letter-spacing:0.04em;">${escHtml(typeName(it.type))} Control</strong>
      </div>
      <div class="cbt-ov-mini-actions">
        <button type="button" class="cbt-ov-mini-btn" data-iact="front">Front</button>
        <button type="button" class="cbt-ov-mini-btn" data-iact="back">Back</button>
        <button type="button" class="cbt-ov-mini-btn" data-iact="dup">Duplicate</button>
        <button type="button" class="cbt-ov-mini-btn danger" data-iact="del">Delete</button>
      </div>
      ${['balloon', 'step', 'box', 'symbol'].includes(it.type) ? `
      <div class="cbt-ov-field"><label>Text</label><input type="text" data-prop="text" value="${escHtml(it.text || '')}" /></div>` : ''}
      ${it.type === 'richtext' ? `
      <div class="cbt-ov-mini-actions">
        <button type="button" class="cbt-ov-mini-btn" data-iact="edit-rt">✎ Edit Inline</button>
      </div>
      <div class="cbt-ov-field"><label>HTML / Rich Text Source</label><textarea rows="4" data-prop="html">${escHtml(it.html || '')}</textarea></div>` : ''}
      ${it.type === 'balloon' ? `<div class="cbt-ov-field"><label>Subtext</label><input type="text" data-prop="subtext" value="${escHtml(it.subtext || '')}" /></div>` : ''}
      ${it.type === 'step' ? `<div class="cbt-ov-field"><label>Step Number</label><input type="number" data-prop="stepNumber" value="${escHtml(it.stepNumber ?? 1)}" /></div>` : ''}
      ${it.type === 'symbol' ? `<div class="cbt-ov-field"><label>Symbol</label><select data-prop="symbol">${SYMBOLS.map(s => `<option value="${s.id}" ${it.symbol === s.id ? 'selected' : ''}>${escHtml(s.label)}</option>`).join('')}</select></div>` : ''}
      ${it.type === 'arrow' ? `<div class="cbt-ov-field"><label>Arrow Style</label><select data-prop="arrowStyle"><option value="solid" ${it.arrowStyle === 'solid' ? 'selected' : ''}>Solid</option><option value="dashed" ${it.arrowStyle === 'dashed' ? 'selected' : ''}>Dashed</option><option value="animated" ${it.arrowStyle === 'animated' ? 'selected' : ''}>Animated Flow</option></select></div>` : ''}
      ${it.type !== 'arrow' && it.type !== 'pen' ? `
      <div class="cbt-ov-insp-row4">
        <div class="cbt-ov-field"><label>X</label><input type="number" data-prop="x" value="${Math.round(it.x)}" /></div>
        <div class="cbt-ov-field"><label>Y</label><input type="number" data-prop="y" value="${Math.round(it.y)}" /></div>
        <div class="cbt-ov-field"><label>W</label><input type="number" data-prop="width" value="${Math.round(it.width)}" /></div>
        <div class="cbt-ov-field"><label>H</label><input type="number" data-prop="height" value="${Math.round(it.height)}" /></div>
      </div>` : ''}
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>Fill</label><input type="color" data-prop="fill" value="${toHexColor(it.fill, '#1e293b')}" /></div>
        <div class="cbt-ov-field"><label>Stroke</label><input type="color" data-prop="stroke" value="${toHexColor(it.stroke, '#38bdf8')}" /></div>
      </div>
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>Stroke W</label><input type="number" min="0" max="20" data-prop="strokeWidth" value="${Number(it.strokeWidth ?? 2)}" /></div>
        <div class="cbt-ov-field"><label>Opacity</label><input type="number" min="0" max="1" step="0.05" data-prop="opacity" value="${Number(it.opacity ?? 1)}" /></div>
      </div>
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>Font Size</label><input type="number" min="8" max="64" data-prop="fontSize" value="${Number(it.fontSize ?? 15)}" /></div>
        <div class="cbt-ov-field"><label>Radius</label><input type="number" min="0" max="200" data-prop="borderRadius" value="${Number(it.borderRadius ?? 12)}" /></div>
      </div>
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>Animation</label><select data-prop="animation"><option value="none" ${it.animation === 'none' ? 'selected' : ''}>None</option><option value="fade" ${it.animation === 'fade' ? 'selected' : ''}>Fade</option><option value="pop" ${it.animation === 'pop' ? 'selected' : ''}>Pop</option><option value="pulse" ${it.animation === 'pulse' ? 'selected' : ''}>Pulse</option><option value="bounce" ${it.animation === 'bounce' ? 'selected' : ''}>Bounce</option></select></div>
        <div class="cbt-ov-field"><label>Step Order</label><input type="number" min="0" data-prop="stepOrder" value="${Number(it.stepOrder ?? 0)}" /></div>
      </div>
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>Show at (s)</label><input type="number" min="0" step="0.5" data-prop="showAtSec" placeholder="always" value="${escHtml(it.showAtSec ?? '')}" /></div>
        <div class="cbt-ov-field"><label>Hide at (s)</label><input type="number" min="0" step="0.5" data-prop="hideAtSec" placeholder="never" value="${escHtml(it.hideAtSec ?? '')}" /></div>
      </div>
      <div class="cbt-ov-field"><label>Anchor Selector</label><div style="display:flex;gap:4px;"><input type="text" data-prop="anchorSelector" placeholder="#my-btn" value="${escHtml(it.anchorSelector || '')}" /><button type="button" class="cbt-ov-mini-btn" data-iact="pick">Pick</button></div></div>
      ${isMedia ? `
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>Mask Shape</label><select data-prop="maskShape"><option value="rounded" ${it.maskShape === 'rounded' ? 'selected' : ''}>Rounded</option><option value="circle" ${it.maskShape === 'circle' ? 'selected' : ''}>Circle</option><option value="rect" ${it.maskShape === 'rect' ? 'selected' : ''}>Rectangle</option></select></div>
        <div class="cbt-ov-field"><label>Object Fit</label><select data-prop="objectFit"><option value="contain" ${it.objectFit === 'contain' ? 'selected' : ''}>Contain</option><option value="cover" ${it.objectFit === 'cover' ? 'selected' : ''}>Cover</option></select></div>
      </div>` : ''}
      ${isAnimMedia ? `
      <div class="cbt-ov-mini-actions">
        <button type="button" class="cbt-ov-mini-btn" data-iact="${ps.playing ? 'pause' : 'play'}">${ps.playing ? '⏸ Pause' : '▶ Play'}</button>
        <button type="button" class="cbt-ov-mini-btn" data-iact="restart">⏮ Restart</button>
      </div>
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>Speed</label><input type="number" min="0.25" max="4" step="0.25" data-prop="playbackRate" value="${Number(it.playbackRate ?? 1)}" /></div>
        <label class="cbt-ov-chk" style="margin-top:16px;"><input type="checkbox" data-prop="loop" ${it.loop !== false ? 'checked' : ''} /> Loop</label>
      </div>
      <label class="cbt-ov-chk"><input type="checkbox" data-prop="syncWithCbt" ${it.syncWithCbt !== false ? 'checked' : ''} /> Sync play/reset with CBT recording</label>` : ''}
      ${it.type === 'sound' ? `
      <div class="cbt-ov-mini-actions">
        <button type="button" class="cbt-ov-mini-btn" data-iact="trigger">▶ Test Sound</button>
      </div>
      <div class="cbt-ov-field"><label>Sound Preset</label><select data-prop="soundPreset">${SOUND_PRESETS.map(p => `<option value="${p.id}" ${it.soundPreset === p.id ? 'selected' : ''}>${escHtml(p.label)}</option>`).join('')}<option value="custom" ${it.soundPreset === 'custom' ? 'selected' : ''}>Uploaded Audio</option></select></div>
      <div class="cbt-ov-field"><label>Volume (0-1)</label><input type="number" min="0" max="1" step="0.05" data-prop="volume" value="${Number(it.volume ?? 0.6)}" /></div>
      <label class="cbt-ov-chk"><input type="checkbox" data-prop="triggerOnStep" ${it.triggerOnStep !== false ? 'checked' : ''} /> Trigger on Step / Show</label>
      <label class="cbt-ov-chk"><input type="checkbox" data-prop="visibleInPreview" ${it.visibleInPreview ? 'checked' : ''} /> Visible in Preview / Record</label>` : ''}
      ${it.type === 'music' ? `
      <div class="cbt-ov-mini-actions">
        <button type="button" class="cbt-ov-mini-btn" data-iact="${state.musicLoops.has(it.id) ? 'stop-music' : 'play-music'}">${state.musicLoops.has(it.id) ? '⏸ Stop Music' : '▶ Play Music'}</button>
      </div>
      <div class="cbt-ov-field"><label>Music Track</label><select data-prop="musicPreset">${MUSIC_PRESETS.map(p => `<option value="${p.id}" ${it.musicPreset === p.id ? 'selected' : ''}>${escHtml(p.label)}</option>`).join('')}<option value="custom" ${it.musicPreset === 'custom' ? 'selected' : ''}>Uploaded Music</option></select></div>
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>BPM</label><input type="number" min="60" max="160" data-prop="bpm" value="${Number(it.bpm ?? 116)}" /></div>
        <div class="cbt-ov-field"><label>Volume</label><input type="number" min="0" max="1" step="0.05" data-prop="volume" value="${Number(it.volume ?? 0.25)}" /></div>
      </div>
      <label class="cbt-ov-chk"><input type="checkbox" data-prop="syncWithCbt" ${it.syncWithCbt !== false ? 'checked' : ''} /> Auto-play/stop with CBT recording</label>
      <label class="cbt-ov-chk"><input type="checkbox" data-prop="visibleInPreview" ${it.visibleInPreview ? 'checked' : ''} /> Visible in Preview / Record</label>` : ''}
      ${it.type === 'celebration' ? `
      <div class="cbt-ov-mini-actions">
        <button type="button" class="cbt-ov-mini-btn" data-iact="burst">🎉 Test Burst</button>
      </div>
      <div class="cbt-ov-field"><label>Effect</label><select data-prop="celebrationEffect">${CELEBRATION_PRESETS.map(p => `<option value="${p.id}" ${it.celebrationEffect === p.id ? 'selected' : ''}>${p.icon} ${escHtml(p.label)}</option>`).join('')}</select></div>
      <div class="cbt-ov-field"><label>Banner Text</label><input type="text" data-prop="text" value="${escHtml(it.text || '')}" /></div>
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>Intensity</label><select data-prop="intensity"><option value="low" ${it.intensity === 'low' ? 'selected' : ''}>Low</option><option value="medium" ${it.intensity === 'medium' ? 'selected' : ''}>Medium</option><option value="high" ${it.intensity === 'high' ? 'selected' : ''}>High</option></select></div>
        <div class="cbt-ov-field"><label>Sound</label><select data-prop="playSoundOnTrigger"><option value="success" ${it.playSoundOnTrigger === 'success' ? 'selected' : ''}>Success</option><option value="applause" ${it.playSoundOnTrigger === 'applause' ? 'selected' : ''}>Applause</option><option value="chime" ${it.playSoundOnTrigger === 'chime' ? 'selected' : ''}>Chime</option><option value="none" ${it.playSoundOnTrigger === 'none' ? 'selected' : ''}>None</option></select></div>
      </div>
      <label class="cbt-ov-chk"><input type="checkbox" data-prop="loop" ${it.loop !== false ? 'checked' : ''} /> Loop Particles</label>` : ''}
      ${it.type === 'camera' ? `
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>Camera Mode</label><select data-prop="cameraMode"><option value="avatar" ${it.cameraMode !== 'webcam' ? 'selected' : ''}>Avatar / Image</option><option value="webcam" ${it.cameraMode === 'webcam' ? 'selected' : ''}>Live Webcam</option></select></div>
        <div class="cbt-ov-field"><label>Shape</label><select data-prop="maskShape"><option value="oval" ${it.maskShape === 'oval' ? 'selected' : ''}>Oval</option><option value="circle" ${it.maskShape === 'circle' ? 'selected' : ''}>Circle</option><option value="rounded" ${it.maskShape === 'rounded' ? 'selected' : ''}>Rounded Box</option><option value="rect" ${it.maskShape === 'rect' ? 'selected' : ''}>Rectangle</option></select></div>
      </div>
      <div class="cbt-ov-field"><label>Avatar URL</label><input type="text" data-prop="mediaSrc" placeholder="https://... or /avatar.png" value="${escHtml(it.mediaSrc || '')}" /></div>
      <div class="cbt-ov-field"><label>Nameplate Title</label><input type="text" data-prop="text" value="${escHtml(it.text || '')}" /></div>
      <div class="cbt-ov-field"><label>Nameplate Subtitle</label><input type="text" data-prop="subtext" value="${escHtml(it.subtext || '')}" /></div>
      <div class="cbt-ov-mini-actions">
        <button type="button" class="cbt-ov-mini-btn" data-iact="cam-start">▶ Start Cam</button>
        <button type="button" class="cbt-ov-mini-btn" data-iact="cam-stop">■ Stop Cam</button>
      </div>
      <div class="cbt-ov-mini-actions">
        <button type="button" class="cbt-ov-mini-btn" data-iact="snap-tl">↖ TL</button>
        <button type="button" class="cbt-ov-mini-btn" data-iact="snap-tr">↗ TR</button>
        <button type="button" class="cbt-ov-mini-btn" data-iact="snap-bl">↙ BL</button>
        <button type="button" class="cbt-ov-mini-btn" data-iact="snap-br">↘ BR</button>
      </div>
      <label class="cbt-ov-chk"><input type="checkbox" data-prop="mirror" ${it.mirror !== false ? 'checked' : ''} /> Mirror webcam</label>
      <label class="cbt-ov-chk"><input type="checkbox" data-prop="speakingGlow" ${it.speakingGlow !== false ? 'checked' : ''} /> Speaking glow ring</label>
      <label class="cbt-ov-chk"><input type="checkbox" data-prop="showNameplate" ${it.showNameplate !== false ? 'checked' : ''} /> Show nameplate</label>` : ''}
      ${it.type === 'blur' ? `
      <div class="cbt-ov-insp-row">
        <div class="cbt-ov-field"><label>Blur (px)</label><input type="number" min="2" max="48" data-prop="blurPx" value="${Number(it.blurPx ?? 14)}" /></div>
        <div class="cbt-ov-field"><label>Label</label><input type="text" data-prop="text" value="${escHtml(it.text || '')}" /></div>
      </div>
      <label class="cbt-ov-chk"><input type="checkbox" data-prop="showLabel" ${it.showLabel !== false ? 'checked' : ''} /> Show redact label</label>` : ''}
      ${it.type === 'skia' ? `
      <div class="cbt-ov-field"><label>Skia Preset</label><select data-prop="skiaPreset">
        <option value="reticle" ${it.skiaPreset === 'reticle' ? 'selected' : ''}>Focus Reticle</option>
        <option value="progress-ring" ${it.skiaPreset === 'progress-ring' ? 'selected' : ''}>Progress Ring</option>
        <option value="callout-wave" ${it.skiaPreset === 'callout-wave' ? 'selected' : ''}>Callout Wave</option>
      </select></div>` : ''}
    `;

    els.inspector.querySelectorAll('[data-prop]').forEach(inp => {
      inp.addEventListener('input', () => {
        const key = inp.dataset.prop;
        let val = inp.type === 'checkbox' ? inp.checked : inp.value;
        if (['x', 'y', 'width', 'height', 'strokeWidth', 'opacity', 'fontSize', 'borderRadius', 'stepOrder', 'stepNumber', 'playbackRate', 'volume', 'bpm', 'fadeInSec', 'blurPx'].includes(key)) {
          val = Number(val);
        }
        const patch = { [key]: val };
        if (key === 'html') patch.html = sanitizeRichHtml(val);
        if (key === 'skiaPreset' && SKIA_PRESETS[val]) {
          patch.skiaScript = SKIA_PRESETS[val];
          patch.mediaName = SKIA_PRESETS[val].name;
        }
        api.update(it.id, patch);
      });
    });

    els.inspector.querySelectorAll('[data-iact]').forEach(btn => {
      btn.addEventListener('click', () => {
        const act = btn.dataset.iact;
        if (act === 'front') api.bringToFront(it.id);
        else if (act === 'back') api.sendToBack(it.id);
        else if (act === 'dup') api.duplicate(it.id);
        else if (act === 'del') api.remove(it.id);
        else if (act === 'edit-rt') startInlineEdit(it.id);
        else if (act === 'trigger') api.trigger(it.id);
        else if (act === 'burst') api.burst(it.id);
        else if (act === 'play-music') { startMusicLoop(it); els.inspector.dataset.forId = ''; renderStage(); }
        else if (act === 'stop-music') { stopMusicLoop(it.id); els.inspector.dataset.forId = ''; renderStage(); }
        else if (act === 'play') { api.play(it.id); els.inspector.dataset.forId = ''; renderInspector(); }
        else if (act === 'pause') { api.pause(it.id); els.inspector.dataset.forId = ''; renderInspector(); }
        else if (act === 'restart') { api.seek(it.id, 0); api.play(it.id); els.inspector.dataset.forId = ''; renderInspector(); }
        else if (act === 'pick') {
          state.pickingAnchor = true;
          els.stage.classList.add('cbt-ov-picking');
        }
        else if (act === 'cam-start') api.startCamera(it.id);
        else if (act === 'cam-stop') api.stopCamera(it.id);
        else if (act === 'snap-tl') api.snapCorner(it.id, 'tl');
        else if (act === 'snap-tr') api.snapCorner(it.id, 'tr');
        else if (act === 'snap-bl') api.snapCorner(it.id, 'bl');
        else if (act === 'snap-br') api.snapCorner(it.id, 'br');
      });
    });
  }

  function toHexColor(c, fallback) {
    if (typeof c === 'string' && /^#[0-9a-f]{6}$/i.test(c)) return c;
    return fallback;
  }

  function readScenesMap() {
    try { return JSON.parse(localStorage.getItem(SCENES_KEY) || '{}') || {}; } catch { return {}; }
  }

  function renderSceneList() {
    if (!els.sceneList) return;
    const map = readScenesMap();
    const names = Object.keys(map);
    if (names.length === 0) {
      els.sceneList.innerHTML = '<div style="color:#94a3b8;font-size:11px;">No saved scenes yet.</div>';
      return;
    }
    els.sceneList.innerHTML = names.map(name => `
      <div style="display:flex;gap:4px;align-items:center;">
        <button type="button" class="cbt-ov-pop-btn" style="flex:1;padding:5px 7px;" data-scene="load" data-name="${escHtml(name)}">${escHtml(name)} (${map[name].length})</button>
        <button type="button" class="cbt-ov-mini-btn danger" data-scene="del" data-name="${escHtml(name)}">✕</button>
      </div>`).join('');
  }

  // --- Public Custom Control API ---
  const api = {
    open() {
      ensureDom();
      state.open = true;
      state.mode = 'edit';
      renderStage();
      emit('cbt-overlay-mode', { mode: state.mode, open: true });
      return api;
    },
    close() {
      closePopovers();
      state.open = false;
      state.selectedId = null;
      if (state.seqTimer) { clearInterval(state.seqTimer); state.seqTimer = null; }
      renderStage();
      emit('cbt-overlay-mode', { mode: state.mode, open: false });
      return api;
    },
    toggle() {
      return state.open ? api.close() : api.open();
    },
    hasItems() {
      return state.items.length > 0;
    },
    getMode() {
      return state.mode;
    },
    setMode(mode) {
      if (!['edit', 'preview', 'record'].includes(mode)) return api;
      ensureDom();
      closePopovers();
      state.mode = mode;
      if (mode === 'record') {
        state.lastElapsedSec = 0;
        state.firedCues.clear();
        for (const it of state.items) {
          if (it.syncWithCbt !== false && ['video', 'lottie', 'skia'].includes(it.type)) {
            api.seek(it.id, 0);
            api.play(it.id);
          }
          if (it.type === 'music' && it.syncWithCbt !== false) {
            startMusicLoop(it);
          }
          if (it.type === 'celebration' && it.syncWithCbt !== false) {
            spawnCelebrationBurst(it);
          }
        }
      } else if (mode === 'preview') {
        state.open = true;
        state.stepIdx = -1;
      } else if (mode === 'edit') {
        stopAllMusic();
        if (state.seqTimer) { clearInterval(state.seqTimer); state.seqTimer = null; }
      }
      renderStage();
      emit('cbt-overlay-mode', { mode: state.mode, open: state.open });
      return api;
    },
    setTool(tool) {
      state.tool = tool;
      renderStage();
      return api;
    },
    add(type, props = {}) {
      ensureDom();
      pushHistory();
      const item = defaultPropsForType(type, props.x, props.y, props);
      state.items.push(item);
      state.open = true;
      saveActive();
      renderStage();
      return new CoachKitOverlayControl(item);
    },
    update(id, props = {}) {
      const it = state.items.find(x => x.id === id);
      if (!it) return null;
      Object.assign(it, props);
      if (props.mediaSrc && props.mediaId === undefined && it.mediaId) {
        it.mediaId = '';
      }
      saveActive();
      renderStage();
      return new CoachKitOverlayControl(it);
    },
    remove(id) {
      const idx = state.items.findIndex(x => x.id === id);
      if (idx < 0) return false;
      pushHistory();
      const [removed] = state.items.splice(idx, 1);
      if (removed?.mediaId) {
        const stillUsed = state.items.some(x => x.mediaId === removed.mediaId);
        if (!stillUsed) {
          const url = state.mediaUrls.get(removed.mediaId);
          if (url) URL.revokeObjectURL(url);
          state.mediaUrls.delete(removed.mediaId);
          dbDeleteMedia(removed.mediaId);
        }
      }
      if (state.cameraStreams.has(id)) {
        state.cameraStreams.get(id).getTracks().forEach(t => t.stop());
        state.cameraStreams.delete(id);
      }
      if (state.selectedId === id) state.selectedId = null;
      saveActive();
      renderStage();
      return true;
    },
    duplicate(id) {
      const it = state.items.find(x => x.id === id);
      if (!it) return null;
      const copy = Object.assign({}, it, {
        id: makeId(it.type),
        x: (it.x || 0) + 24,
        y: (it.y || 0) + 24,
        zIndex: state.items.length + 1
      });
      if (it.type === 'balloon') {
        copy.tailX = (it.tailX ?? it.x + 44) + 24;
        copy.tailY = (it.tailY ?? it.y + it.height + 34) + 24;
      }
      if (it.type === 'arrow') {
        copy.x1 += 24; copy.y1 += 24; copy.x2 += 24; copy.y2 += 24; copy.cx += 24; copy.cy += 24;
      }
      pushHistory();
      state.items.push(copy);
      api.select(copy.id);
      saveActive();
      renderStage();
      return new CoachKitOverlayControl(copy);
    },
    select(id) {
      state.selectedId = id || null;
      if (els.inspector) els.inspector.dataset.forId = '';
      renderStage();
      emit('cbt-overlay-select', { id: state.selectedId });
      return api;
    },
    get(id) {
      const it = state.items.find(x => x.id === id);
      return it ? new CoachKitOverlayControl(it) : null;
    },
    list() {
      return state.items.map(it => new CoachKitOverlayControl(it));
    },
    bringToFront(id) {
      const it = state.items.find(x => x.id === id);
      if (!it) return api;
      const maxZ = state.items.reduce((m, x) => Math.max(m, x.zIndex || 0), 0);
      it.zIndex = maxZ + 1;
      saveActive();
      renderStage();
      return api;
    },
    sendToBack(id) {
      const it = state.items.find(x => x.id === id);
      if (!it) return api;
      const minZ = state.items.reduce((m, x) => Math.min(m, x.zIndex || 0), 1);
      it.zIndex = minZ - 1;
      saveActive();
      renderStage();
      return api;
    },
    clear() {
      if (state.items.length === 0) return api;
      pushHistory();
      for (const stream of state.cameraStreams.values()) {
        stream.getTracks().forEach(t => t.stop());
      }
      state.cameraStreams.clear();
      state.items = [];
      state.selectedId = null;
      saveActive();
      renderStage();
      return api;
    },
    show(id) { return api.update(id, { visible: true }); },
    hide(id) { return api.update(id, { visible: false }); },
    animate(id, effect) { return api.update(id, { animation: effect || 'pop' }); },
    setHtml(id, html) { return api.update(id, { html: sanitizeRichHtml(html) }); },
    pointTo(id, target) {
      const it = state.items.find(x => x.id === id);
      if (!it) return null;
      let tx = 0, ty = 0;
      if (typeof target === 'string') {
        const el = safeQuery(target);
        if (!el) return null;
        const r = el.getBoundingClientRect();
        tx = Math.round(r.left + r.width / 2);
        ty = Math.round(r.top + r.height / 2);
      } else if (target && Number.isFinite(target.x) && Number.isFinite(target.y)) {
        tx = Math.round(target.x);
        ty = Math.round(target.y);
      } else return null;
      if (it.type === 'balloon') return api.update(id, { tailX: tx, tailY: ty });
      if (it.type === 'arrow') return api.update(id, { x2: tx, y2: ty, cx: Math.round((it.x1 + tx) / 2), cy: Math.round((it.y1 + ty) / 2 - 28) });
      return api.update(id, { x: tx, y: ty });
    },
    snapToElement(id, selector) {
      const it = state.items.find(x => x.id === id);
      const el = safeQuery(selector);
      if (!it || !el) return null;
      const r = el.getBoundingClientRect();
      if (it.type === 'spotlight' || it.type === 'box') {
        return api.update(id, { anchorSelector: selector, x: Math.round(r.left - 6), y: Math.round(r.top - 6), width: Math.round(r.width + 12), height: Math.round(r.height + 12) });
      }
      if (it.type === 'balloon') {
        return api.update(id, { anchorSelector: selector, x: Math.round(r.left), y: Math.max(12, Math.round(r.top - it.height - 26)), tailX: Math.round(r.left + r.width / 2), tailY: Math.round(r.top - 4) });
      }
      if (it.type === 'arrow') {
        return api.pointTo(id, selector);
      }
      return api.update(id, { anchorSelector: selector, x: Math.round(r.left), y: Math.round(r.top) });
    },
    nextStep() {
      const ordered = state.items.filter(it => Number(it.stepOrder) > 0).sort((a, b) => Number(a.stepOrder) - Number(b.stepOrder));
      if (ordered.length === 0) return null;
      state.stepIdx = (state.stepIdx + 1) % ordered.length;
      const active = ordered[state.stepIdx];
      state.items.forEach(it => {
        if (Number(it.stepOrder) > 0) it.visible = Number(it.stepOrder) <= Number(active.stepOrder);
      });
      renderStage();
      if (active.type === 'sound' && active.triggerOnStep !== false) api.trigger(active.id);
      if (active.type === 'celebration') api.burst(active.id);
      emit('cbt-overlay-step', { index: state.stepIdx, id: active.id, stepOrder: active.stepOrder });
      return new CoachKitOverlayControl(active);
    },
    prevStep() {
      const ordered = state.items.filter(it => Number(it.stepOrder) > 0).sort((a, b) => Number(a.stepOrder) - Number(b.stepOrder));
      if (ordered.length === 0) return null;
      state.stepIdx = state.stepIdx <= 0 ? ordered.length - 1 : state.stepIdx - 1;
      const active = ordered[state.stepIdx];
      state.items.forEach(it => {
        if (Number(it.stepOrder) > 0) it.visible = Number(it.stepOrder) <= Number(active.stepOrder);
      });
      renderStage();
      if (active.type === 'sound' && active.triggerOnStep !== false) api.trigger(active.id);
      if (active.type === 'celebration') api.burst(active.id);
      emit('cbt-overlay-step', { index: state.stepIdx, id: active.id, stepOrder: active.stepOrder });
      return new CoachKitOverlayControl(active);
    },
    playSequence(intervalMs = 1500) {
      if (state.seqTimer) clearInterval(state.seqTimer);
      state.stepIdx = -1;
      api.nextStep();
      state.seqTimer = setInterval(() => {
        const ordered = state.items.filter(it => Number(it.stepOrder) > 0);
        if (ordered.length === 0 || state.mode !== 'preview') {
          clearInterval(state.seqTimer); state.seqTimer = null; return;
        }
        api.nextStep();
      }, intervalMs);
      return api;
    },
    syncRecordingTime(elapsedSec) {
      state.lastElapsedSec = Math.max(0, Number(elapsedSec) || 0);
      if (state.mode === 'record') {
        for (const it of state.items) {
          if (it.showAtSec === '' || it.showAtSec === null || it.showAtSec === undefined) continue;
          const cue = Number(it.showAtSec);
          if (Number.isFinite(cue) && state.lastElapsedSec >= cue && !state.firedCues.has(it.id)) {
            state.firedCues.add(it.id);
            if (it.type === 'sound') api.trigger(it.id);
            if (it.type === 'celebration') api.burst(it.id);
          }
        }
        renderStage();
      }
    },
    trigger(id) {
      const it = state.items.find(x => x.id === id);
      if (!it) return api;
      if (it.type === 'music') {
        if (state.musicLoops.has(id)) stopMusicLoop(id);
        else startMusicLoop(it);
        renderStage();
        return api;
      }
      if (it.type === 'celebration') return api.burst(id);
      const customUrl = getMediaUrl(it);
      if (customUrl && it.soundPreset === 'custom') {
        const a = new Audio(customUrl);
        a.volume = clamp(Number(it.volume ?? 0.6), 0, 1);
        a.loop = !!it.loop;
        a.play().catch(() => {});
        return api;
      }
      playSynthSound(it.soundPreset || 'chime', it.volume ?? 0.6);
      return api;
    },
    toggleMusic(id) {
      const it = state.items.find(x => x.id === id);
      if (!it || it.type !== 'music') return api;
      if (state.musicLoops.has(id)) stopMusicLoop(id);
      else startMusicLoop(it);
      renderStage();
      return api;
    },
    async startCamera(id, deviceId) {
      const it = state.items.find(x => x.id === id);
      if (!it || it.type !== 'camera') return false;
      api.stopCamera(id);
      if (!navigator.mediaDevices || typeof navigator.mediaDevices.getUserMedia !== 'function') {
        it.cameraMode = 'avatar';
        renderStage();
        return false;
      }
      let stream;
      try {
        const video = deviceId ? { deviceId: { exact: deviceId } } : true;
        stream = await navigator.mediaDevices.getUserMedia({ video, audio: false });
      } catch {
        it.cameraMode = 'avatar';
        renderStage();
        return false;
      }
      state.cameraStreams.set(id, stream);
      it.cameraMode = 'webcam';
      saveActive();
      renderStage();
      return true;
    },
    stopCamera(id) {
      const stream = state.cameraStreams.get(id);
      if (stream) {
        stream.getTracks().forEach(t => t.stop());
        state.cameraStreams.delete(id);
      }
      const it = state.items.find(x => x.id === id);
      if (it && it.type === 'camera') it.cameraMode = 'avatar';
      renderStage();
      return api;
    },
    snapCorner(id, corner = 'br', pad = 26) {
      const it = state.items.find(x => x.id === id);
      if (!it) return null;
      const w = Number(it.width) || 240;
      const h = Number(it.height) || 240;
      let x = pad, y = pad;
      if (corner === 'br') { x = Math.max(pad, window.innerWidth - w - pad); y = Math.max(pad, window.innerHeight - h - pad); }
      else if (corner === 'tr') { x = Math.max(pad, window.innerWidth - w - pad); y = pad; }
      else if (corner === 'bl') { x = pad; y = Math.max(pad, window.innerHeight - h - pad); }
      return api.update(id, { x: Math.round(x), y: Math.round(y) });
    },
    enableClickRipple(enabled = true) {
      state.clickRippleEnabled = !!enabled;
      wireGlobalAssistListeners();
      return api;
    },
    enableKeystrokeHud(enabled = true) {
      state.keystrokeHudEnabled = !!enabled;
      wireGlobalAssistListeners();
      if (!state.keystrokeHudEnabled && state.keystrokeEl) {
        state.keystrokeEl.remove();
        state.keystrokeEl = null;
      }
      return api;
    },
    triggerKeystroke(label) {
      if (!label) return api;
      if (!state.keystrokeEl) {
        state.keystrokeEl = document.createElement('div');
        state.keystrokeEl.className = 'cbt-keystroke-hud';
        document.body.appendChild(state.keystrokeEl);
      }
      state.keystrokeEl.textContent = String(label);
      state.keystrokeEl.style.opacity = '1';
      if (state.keystrokeTimer) clearTimeout(state.keystrokeTimer);
      state.keystrokeTimer = setTimeout(() => {
        if (state.keystrokeEl) state.keystrokeEl.style.opacity = '0';
      }, 1800);
      return api;
    },
    downloadScene(filename) {
      const json = api.exportScene();
      const blob = new Blob([json], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename || `${APP_ID}.cbt-scene.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
      return api;
    },
    burst(id) {
      const it = state.items.find(x => x.id === id);
      if (!it || it.type !== 'celebration') return api;
      getPlayState(it).playing = true;
      spawnCelebrationBurst(it);
      if (it.playSoundOnTrigger && it.playSoundOnTrigger !== 'none') {
        playSynthSound(it.playSoundOnTrigger, 0.55);
      }
      renderStage();
      return api;
    },
    play(id) {
      const it = state.items.find(x => x.id === id);
      if (!it) return api;
      getPlayState(it).playing = true;
      const vid = els.canvas?.querySelector(`[data-ov-id="${id}"] video`);
      if (vid) vid.play().catch(() => {});
      return api;
    },
    pause(id) {
      const it = state.items.find(x => x.id === id);
      if (!it) return api;
      getPlayState(it).playing = false;
      const vid = els.canvas?.querySelector(`[data-ov-id="${id}"] video`);
      if (vid) vid.pause();
      return api;
    },
    seek(id, sec) {
      const it = state.items.find(x => x.id === id);
      if (!it) return api;
      const s = Math.max(0, Number(sec) || 0);
      getPlayState(it).time = s;
      const vid = els.canvas?.querySelector(`[data-ov-id="${id}"] video`);
      if (vid && Number.isFinite(vid.duration)) vid.currentTime = Math.min(s, vid.duration);
      renderStage();
      return api;
    },
    setSpeed(id, rate) {
      const r = clamp(Number(rate) || 1, 0.25, 4);
      const it = state.items.find(x => x.id === id);
      if (!it) return api;
      it.playbackRate = r;
      getPlayState(it).speed = r;
      saveActive();
      renderStage();
      return api;
    },
    async uploadMediaFile(file, opts = {}) {
      if (!file) return null;
      ensureDom();
      const name = file.name || 'media';
      const lower = name.toLowerCase();
      const mime = (file.type || '').toLowerCase();
      const x = opts.x ?? Math.round(window.innerWidth / 2 - 130);
      const y = opts.y ?? Math.round(window.innerHeight / 2 - 90);

      // Skia JSON command script
      if (lower.endsWith('.skia.json') || lower.endsWith('.skp')) {
        if (lower.endsWith('.skia.json')) {
          const text = await file.text();
          const json = JSON.parse(text);
          const id = makeId('skia-media');
          await dbPutMedia({ id, name, kind: 'skia', json });
          const item = api.add('skia', { ...opts, x, y, mediaId: id, mediaName: name, skiaScript: json, skiaPreset: 'custom' });
          api.select(item.id);
          return item;
        }
        // Binary .skp stored in IndexedDB for optional CanvasKit WASM playback
        const id = makeId('skp-media');
        await dbPutMedia({ id, name, kind: 'skp', blob: file });
        state.mediaUrls.set(id, URL.createObjectURL(file));
        const item = api.add('skia', { ...opts, x, y, mediaId: id, mediaName: name, mediaKind: 'skp' });
        api.select(item.id);
        return item;
      }

      // Lottie JSON / .lottie
      if (lower.endsWith('.json') || lower.endsWith('.lottie') || mime === 'application/json') {
        const text = await file.text();
        const json = JSON.parse(text);
        const isSkia = Array.isArray(json.commands) && !Array.isArray(json.layers);
        if (isSkia) {
          const id = makeId('skia-media');
          await dbPutMedia({ id, name, kind: 'skia', json });
          const item = api.add('skia', { ...opts, x, y, mediaId: id, mediaName: name, skiaScript: json, skiaPreset: 'custom' });
          api.select(item.id);
          return item;
        }
        const id = makeId('lottie-media');
        await dbPutMedia({ id, name, kind: 'lottie', json });
        const item = api.add('lottie', { ...opts, x, y, mediaId: id, mediaName: name, lottieData: json });
        api.select(item.id);
        return item;
      }

      // Audio (MP3/WAV/OGG/M4A) -> Sound or Music control
      if (mime.startsWith('audio/') || /\.(mp3|wav|ogg|m4a)$/i.test(lower)) {
        const asType = opts.asType === 'music' ? 'music' : 'sound';
        const id = makeId(asType === 'music' ? 'mus-media' : 'sfx-media');
        await dbPutMedia({ id, name, kind: 'audio', blob: file });
        state.mediaUrls.set(id, URL.createObjectURL(file));
        const item = api.add(asType, asType === 'music'
          ? { ...opts, x, y, mediaId: id, mediaName: name, musicPreset: 'custom', text: name }
          : { ...opts, x, y, mediaId: id, mediaName: name, soundPreset: 'custom', text: name });
        api.select(item.id);
        return item;
      }

      // Video
      if (mime.startsWith('video/') || /\.(mp4|webm|mov|ogg)$/i.test(lower)) {
        const id = makeId('vid-media');
        await dbPutMedia({ id, name, kind: 'video', blob: file });
        state.mediaUrls.set(id, URL.createObjectURL(file));
        const item = api.add('video', { ...opts, x, y, mediaId: id, mediaName: name, mediaKind: 'video' });
        api.select(item.id);
        return item;
      }

      // Image (PNG/JPG/WebP/GIF/SVG)
      const id = makeId('img-media');
      await dbPutMedia({ id, name, kind: 'image', blob: file });
      state.mediaUrls.set(id, URL.createObjectURL(file));
      const item = api.add('image', { ...opts, x, y, mediaId: id, mediaName: name, mediaKind: 'image' });
      api.select(item.id);
      return item;
    },
    addMediaUrl(url, kind, opts = {}) {
      const lower = String(url || '').toLowerCase();
      let type = kind;
      if (!type) {
        if (/\.(mp4|webm|mov|ogg)(\?|$)/.test(lower)) type = 'video';
        else if (/\.skia\.json(\?|$)/.test(lower)) type = 'skia';
        else if (/\.(json|lottie)(\?|$)/.test(lower)) type = 'lottie';
        else type = 'image';
      }
      const item = api.add(type, { ...opts, mediaSrc: url, mediaName: url.split('/').pop() || type });
      api.select(item.id);
      return item;
    },
    undo() {
      if (state.history.length === 0) return api;
      state.future.push(JSON.stringify(state.items));
      state.items = JSON.parse(state.history.pop());
      state.selectedId = null;
      saveActive();
      renderStage();
      return api;
    },
    redo() {
      if (state.future.length === 0) return api;
      state.history.push(JSON.stringify(state.items));
      state.items = JSON.parse(state.future.pop());
      state.selectedId = null;
      saveActive();
      renderStage();
      return api;
    },
    saveScene(name) {
      const map = readScenesMap();
      map[name] = state.items;
      localStorage.setItem(SCENES_KEY, JSON.stringify(map));
      return api;
    },
    loadScene(name) {
      const map = readScenesMap();
      if (!Array.isArray(map[name])) return false;
      pushHistory();
      state.items = JSON.parse(JSON.stringify(map[name]));
      state.selectedId = null;
      hydrateMediaUrls();
      saveActive();
      renderStage();
      return true;
    },
    listScenes() {
      return Object.keys(readScenesMap());
    },
    exportScene() {
      return JSON.stringify({ version: 1, appId: APP_ID, items: state.items }, null, 2);
    },
    importScene(json) {
      const parsed = typeof json === 'string' ? JSON.parse(json) : json;
      const items = Array.isArray(parsed) ? parsed : parsed?.items;
      if (!Array.isArray(items)) return false;
      pushHistory();
      state.items = items;
      state.selectedId = null;
      hydrateMediaUrls();
      saveActive();
      renderStage();
      return true;
    },
    startCbtRecording() {
      if (state.items.length > 0) api.setMode('record');
      if (typeof window.onTopCbtClick === 'function') {
        window.onTopCbtClick();
      } else if (typeof window.openCbtCoachModal === 'function') {
        window.openCbtCoachModal('recorder');
      }
    },
    presets: {
      lottie: STARTER_LOTTIE,
      skia: SKIA_PRESETS
    }
  };

  function wireGlobalAssistListeners() {
    if (state.listenersWired) return;
    state.listenersWired = true;
    document.addEventListener('pointerdown', e => {
      if (!state.clickRippleEnabled) return;
      const r = document.createElement('div');
      r.className = 'cbt-click-ripple';
      r.style.left = `${e.clientX}px`;
      r.style.top = `${e.clientY}px`;
      document.body.appendChild(r);
      setTimeout(() => r.remove(), 600);
    }, true);
    document.addEventListener('keydown', e => {
      if (!state.keystrokeHudEnabled) return;
      const parts = [];
      if (e.ctrlKey) parts.push('Ctrl');
      if (e.altKey) parts.push('Alt');
      if (e.shiftKey) parts.push('Shift');
      if (e.metaKey) parts.push('Meta');
      const k = e.key;
      if (['Control', 'Alt', 'Shift', 'Meta'].includes(k)) return;
      const label = k.length === 1 ? k.toUpperCase() : k;
      if (parts.length > 0 || ['Enter', 'Escape', 'Tab', 'Backspace', 'Space', ' '].includes(k)) {
        api.triggerKeystroke([...parts, label === ' ' ? 'Space' : label].join(' + '));
      }
    }, true);
  }

  loadActive();
  window.CoachKitOverlay = api;

  // Registered when the script loads, not with the editor's own events: the editor does not exist until first opened.
  window.addEventListener('keydown', e => {
    if (e.altKey && e.shiftKey && e.code === 'KeyO') {
      e.preventDefault();
      api.toggle();
    }
  });
  window.CoachKitOverlayControl = CoachKitOverlayControl;
})();
