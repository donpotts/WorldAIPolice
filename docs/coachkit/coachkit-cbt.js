// Built-in CBT Recorder (screen capture, audio mixer, coaching cues, MP4/WebM export).
// The app supplies its own words and screens through window.CoachKitCbtConfig (see cbt-config.js): { appId, prefix, script:[...], routes:{...} }.
// A script line is a cue ("0:07 Open Shows") or a checklist item ("Open Shows"); routes: { "Open Shows": "/shows" } gives a checklist item a Go button.
(() => {
  const CFG = window.CoachKitCbtConfig || {};
  const APP_ID = String(CFG.appId || 'app').replace(/[^a-zA-Z0-9_-]/g, '-');
  const FILE_PREFIX = String(CFG.prefix || (APP_ID + '-cbt'));
  const CBT_SETTINGS_KEY = APP_ID + '.cbt.settings.v1';
  const DEFAULT_SCRIPT = (Array.isArray(CFG.script) ? CFG.script : []).join('\n');

  const MP4_TYPES = [
    'video/mp4;codecs=avc3.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc3,mp4a.40.2',
    'video/mp4;codecs=avc3',
    'video/mp4;codecs=avc1.42E01E,mp4a.40.2',
    'video/mp4;codecs=avc1,mp4a.40.2',
    'video/mp4;codecs=avc1',
    'video/mp4'
  ];
  const WEBM_TYPES = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm'
  ];

  function defaultSettings() {
    return {
      configured: false,
      autoStart: true,
      autoRecord: true,
      countdownSeconds: 0,
      maxDurationSeconds: 0,
      autoDownload: false,
      showPreview: true,
      maxHeight: 1080,
      preferredFormat: 'mp4',
      captureSource: 'this-app',
      frameRate: 30,
      videoBitrateKbps: 4000,
      fileNamePrefix: FILE_PREFIX,
      hotkeysEnabled: true,
      toggleHotkey: 'Alt+Shift+R',
      pauseHotkey: 'Alt+Shift+P',
      coachingEnabled: true,
      coachingCueSeconds: 6,
      coachingScript: DEFAULT_SCRIPT,
      systemAudio: false,
      systemGainPercent: 100,
      microphone: false,
      micDeviceId: '',
      micGainPercent: 100,
      echoCancellation: true,
      noiseSuppression: true,
      autoGainControl: true,
      audioBitrateKbps: 128
    };
  }

  function loadSettings() {
    const def = defaultSettings();
    try {
      const raw = localStorage.getItem(CBT_SETTINGS_KEY);
      if (!raw) return def;
      return Object.assign(def, JSON.parse(raw));
    } catch {
      return def;
    }
  }

  const cbt = {
    settings: loadSettings(),
    phase: 'idle', // idle | requesting | ready | countdown | recording | complete
    paused: false,
    countdown: 0,
    elapsedMs: 0,
    startedAt: 0,
    pausedAt: 0,
    pausedMs: 0,
    screenStream: null,
    micStream: null,
    audioCtx: null,
    mixedStream: null,
    recorder: null,
    chunks: [],
    ext: 'mp4',
    timerId: null,
    countdownId: null,
    recordings: [],
    latest: null,
    plan: { cues: [], checklist: [] },
    checkedItems: new Set(),
    micTest: null,
    pipWin: null,
    hudPinned: false,
    hudHidden: false,
    hudCollapsed: false,
    bindingHotkey: null,
    notice: '',
    isError: false,
    activeSegmentId: null,
    editingSegmentId: null,
    eventCaptureOnly: false,
    eventCaptureStartedAt: 0,
    lastMomentLabel: '',
    lastPlanNotice: '',
    reviewedMixByPlan: {},
    studyDeckId: null,
    studyCardIndex: 0,
    studyFlipped: false,
    studyHintOpen: false,
    studySessionDone: false,
    studyLastXp: 0
  };

  let _planEngine = null;
  function getPlanEngine() {
    if (_planEngine) return _planEngine;
    if (window.CoachKitPlan && typeof window.CoachKitPlan.createPlanEngine === 'function') {
      _planEngine = window.CoachKitPlan.createPlanEngine(typeof localStorage !== 'undefined' ? localStorage : null, APP_ID);
    }
    return _planEngine;
  }

  function isCapturingActions() {
    return !!(window.CoachKitPlan && typeof window.CoachKitPlan.isCapturingEvents === 'function' && window.CoachKitPlan.isCapturingEvents());
  }

  function notifyUser(msg) {
    if (typeof showToast === 'function') showToast(msg);
    else setNotice(msg, false);
  }

  function firstSupported(types) {
    if (typeof MediaRecorder === 'undefined') return null;
    return types.find(t => MediaRecorder.isTypeSupported(t)) || null;
  }

  function fmtTime(ms) {
    const totalSec = Math.max(0, Math.floor(ms / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function fmtSize(bytes) {
    if (!bytes) return '0 B';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(2)} MB`;
  }

  function parseCoachingPlan(script) {
    const cues = [];
    const checklist = [];
    const lines = String(script || '').split(/\r?\n/);
    for (const raw of lines) {
      const line = raw.trim();
      if (!line) continue;
      const m = line.match(/^(\d{1,2}):(\d{2})\s+(.+)$/);
      if (m) {
        const sec = parseInt(m[1], 10) * 60 + parseInt(m[2], 10);
        cues.push({ atMs: sec * 1000, label: `${m[1]}:${m[2]}`, text: m[3].trim() });
      } else {
        checklist.push(line);
      }
    }
    cues.sort((a, b) => a.atMs - b.atMs);
    return { cues, checklist };
  }

  function getActiveCue() {
    if (cbt.phase !== 'recording') return null;
    const windowMs = (cbt.settings.coachingCueSeconds || 6) * 1000;
    let active = null;
    for (const cue of cbt.plan.cues) {
      if (cbt.elapsedMs >= cue.atMs && cbt.elapsedMs <= cue.atMs + windowMs) {
        active = cue;
      }
    }
    return active;
  }

  function getNextCue() {
    if (cbt.phase !== 'recording' && cbt.phase !== 'countdown') {
      return cbt.plan.cues[0] || null;
    }
    const refMs = cbt.phase === 'recording' ? cbt.elapsedMs : 0;
    return cbt.plan.cues.find(c => c.atMs > refMs) || null;
  }

  function setNotice(msg, isErr = false) {
    cbt.notice = msg || '';
    cbt.isError = !!isErr;
    // Tell the app too (its top-bar button can show this while the dialog is closed), and keep a console line for diagnosis.
    try { if (msg) { if (isErr) console.warn('CBT recorder:', msg); window.dispatchEvent(new CustomEvent('cbt-notice', { detail: { text: msg, isError: !!isErr } })); } } catch {}
    const el = document.getElementById('cbtStatusNotice');
    if (!el) return;
    if (!cbt.notice) {
      el.style.display = 'none';
      return;
    }
    el.style.display = 'block';
    el.style.borderColor = isErr ? '#ef4444' : '';
    el.textContent = cbt.notice;
  }

  function populateFormFromSettings() {
    const s = cbt.settings;
    const setVal = (id, val) => { const el = document.getElementById(id); if (el) el.value = val; };
    const setChk = (id, val) => { const el = document.getElementById(id); if (el) el.checked = !!val; };

    setChk('cbtOptAutoStart', s.autoStart);
    setChk('cbtOptAutoRecord', s.autoRecord);
    setChk('cbtOptAutoDownload', s.autoDownload);
    setChk('cbtOptHotkeys', s.hotkeysEnabled);
    setVal('cbtOptToggleHotkey', s.toggleHotkey || 'Alt+Shift+R');
    setVal('cbtOptPauseHotkey', s.pauseHotkey || 'Alt+Shift+P');
    setVal('cbtOptCountdown', s.countdownSeconds);
    setVal('cbtOptMaxDuration', s.maxDurationSeconds);
    setChk('cbtOptPreview', s.showPreview);
    setVal('cbtOptMaxHeight', String(s.maxHeight));
    setVal('cbtOptFormat', s.preferredFormat);
    setVal('cbtOptCaptureSource', s.captureSource || 'this-app');
    setVal('cbtOptFps', String(s.frameRate));
    setVal('cbtOptVideoBitrate', s.videoBitrateKbps);
    setVal('cbtOptPrefix', s.fileNamePrefix);
    setChk('cbtOptCoachingEnabled', s.coachingEnabled);
    setVal('cbtOptCueSeconds', s.coachingCueSeconds);
    setVal('cbtCoachingScript', s.coachingScript);

    setChk('cbtOptSystemAudio', s.systemAudio);
    setVal('cbtOptSystemGain', s.systemGainPercent);
    const valSys = document.getElementById('cbtValSystemGain');
    if (valSys) valSys.textContent = String(s.systemGainPercent);

    setChk('cbtOptMic', s.microphone);
    setVal('cbtOptMicDevice', s.micDeviceId);
    setVal('cbtOptMicGain', s.micGainPercent);
    const valMic = document.getElementById('cbtValMicGain');
    if (valMic) valMic.textContent = String(s.micGainPercent);

    setChk('cbtOptEcho', s.echoCancellation);
    setChk('cbtOptNoise', s.noiseSuppression);
    setChk('cbtOptAgc', s.autoGainControl);
    setVal('cbtOptAudioBitrate', String(s.audioBitrateKbps));

    const mp4Badge = document.getElementById('cbtMp4SupportBadge');
    if (mp4Badge) {
      const ok = !!firstSupported(MP4_TYPES);
      mp4Badge.innerHTML = `Browser MP4 encoding: <strong>${ok ? 'supported' : 'not supported (will use WebM)'}</strong>`;
    }

    cbtSyncAudioInputs();
    if (document.getElementById('cbtOptAutoRecord')) cbt._formHydrated = true;
  }

  function readSettingsFromForm() {
    if (!cbt._formHydrated) return;
    const s = cbt.settings;
    const getVal = (id, fb) => { const el = document.getElementById(id); return el ? el.value : fb; };
    const getNum = (id, fb) => { const n = parseInt(getVal(id, fb), 10); return Number.isFinite(n) ? n : fb; };
    const getChk = (id, fb) => { const el = document.getElementById(id); return el ? !!el.checked : fb; };

    s.autoStart = getChk('cbtOptAutoStart', s.autoStart);
    s.autoRecord = getChk('cbtOptAutoRecord', s.autoRecord);
    s.autoDownload = getChk('cbtOptAutoDownload', s.autoDownload);
    s.hotkeysEnabled = getChk('cbtOptHotkeys', s.hotkeysEnabled);
    s.toggleHotkey = (getVal('cbtOptToggleHotkey', s.toggleHotkey || 'Alt+Shift+R') || 'Alt+Shift+R').trim();
    s.pauseHotkey = (getVal('cbtOptPauseHotkey', s.pauseHotkey || 'Alt+Shift+P') || 'Alt+Shift+P').trim();
    s.countdownSeconds = Math.max(0, Math.min(30, getNum('cbtOptCountdown', 3)));
    s.maxDurationSeconds = Math.max(0, Math.min(7200, getNum('cbtOptMaxDuration', 0)));
    s.showPreview = getChk('cbtOptPreview', s.showPreview);
    s.maxHeight = getNum('cbtOptMaxHeight', 1080);
    s.preferredFormat = getVal('cbtOptFormat', 'mp4');
    s.captureSource = getVal('cbtOptCaptureSource', 'this-app');
    s.frameRate = getNum('cbtOptFps', 30);
    s.videoBitrateKbps = Math.max(250, Math.min(20000, getNum('cbtOptVideoBitrate', 4000)));
    s.fileNamePrefix = (getVal('cbtOptPrefix', FILE_PREFIX) || FILE_PREFIX).trim();
    s.coachingEnabled = getChk('cbtOptCoachingEnabled', s.coachingEnabled);
    s.coachingCueSeconds = Math.max(1, Math.min(60, getNum('cbtOptCueSeconds', 6)));
    s.coachingScript = getVal('cbtCoachingScript', DEFAULT_SCRIPT);

    s.systemAudio = getChk('cbtOptSystemAudio', false);
    s.systemGainPercent = getNum('cbtOptSystemGain', 100);
    s.microphone = getChk('cbtOptMic', false);
    s.micDeviceId = getVal('cbtOptMicDevice', '');
    s.micGainPercent = getNum('cbtOptMicGain', 100);
    s.echoCancellation = getChk('cbtOptEcho', true);
    s.noiseSuppression = getChk('cbtOptNoise', true);
    s.autoGainControl = getChk('cbtOptAgc', true);
    s.audioBitrateKbps = getNum('cbtOptAudioBitrate', 128);

    cbt.plan = parseCoachingPlan(s.coachingScript);
  }

  window.cbtSyncAudioInputs = function() {
    const sysOn = document.getElementById('cbtOptSystemAudio')?.checked;
    const micOn = document.getElementById('cbtOptMic')?.checked;
    const sysGain = document.getElementById('cbtOptSystemGain');
    const micDev = document.getElementById('cbtOptMicDevice');
    const micGain = document.getElementById('cbtOptMicGain');
    if (sysGain) sysGain.disabled = !sysOn;
    if (micDev) micDev.disabled = !micOn;
    if (micGain) micGain.disabled = !micOn;
  };

  window.cbtSaveSettings = function(notify = false) {
    readSettingsFromForm();
    try {
      localStorage.setItem(CBT_SETTINGS_KEY, JSON.stringify(cbt.settings));
    } catch { /* ignore storage quota */ }
    renderUI();
    if (notify && typeof showToast === 'function') showToast('CBT Recorder settings saved.');
  };

  // Lets the host app supply its own steps. Unlike Save, this does not mark the recorder as set up by the person.
  window.cbtSetCoachingScript = function(script) {
    cbt.settings.coachingScript = String(script || '');
    const box = document.getElementById('cbtCoachingScript');
    if (box) box.value = cbt.settings.coachingScript;
    cbt.plan = parseCoachingPlan(cbt.settings.coachingScript);
    renderChecklist();
  };

  window.cbtResetDefaultScript = function() {
    const ta = document.getElementById('cbtCoachingScript');
    if (ta) ta.value = DEFAULT_SCRIPT;
    cbtSaveSettings(true);
  };

  window.cbtResetAudio = function() {
    const def = defaultSettings();
    Object.assign(cbt.settings, {
      systemAudio: def.systemAudio,
      systemGainPercent: def.systemGainPercent,
      microphone: def.microphone,
      micDeviceId: def.micDeviceId,
      micGainPercent: def.micGainPercent,
      echoCancellation: def.echoCancellation,
      noiseSuppression: def.noiseSuppression,
      autoGainControl: def.autoGainControl,
      audioBitrateKbps: def.audioBitrateKbps
    });
    try { localStorage.setItem(CBT_SETTINGS_KEY, JSON.stringify(cbt.settings)); } catch {}
    populateFormFromSettings();
    renderUI();
    if (typeof showToast === 'function') showToast('Audio settings reset to defaults.');
  };

  window.cbtResetDefaults = function() {
    cbt.settings = defaultSettings();
    try { localStorage.setItem(CBT_SETTINGS_KEY, JSON.stringify(cbt.settings)); } catch {}
    cbt.plan = parseCoachingPlan(cbt.settings.coachingScript);
    populateFormFromSettings();
    renderUI();
    if (typeof showToast === 'function') showToast('CBT Recorder options reset to defaults.');
  };

  window.cbtMarkReadyAndClose = function() {
    cbt.settings.configured = true;
    cbtSaveSettings(false);
    if (typeof closeModals === 'function') closeModals();
    renderUI();
    if (typeof showToast === 'function') showToast('CBT configured. Click CBT in the topbar to start or pause.');
  };

  window.cbtSetTab = function(tab) {
    ['recorder', 'plan', 'training', 'study', 'audio', 'options'].forEach(t => {
      const btn = document.getElementById(`cbtTab-${t}`);
      const pane = document.getElementById(`cbtPane-${t}`);
      if (btn) btn.classList.toggle('active', t === tab);
      if (pane) pane.style.display = t === tab ? 'flex' : 'none';
    });
    if (tab !== 'audio' && cbt.micTest) {
      cbtToggleMicTest();
    }
    if (tab === 'plan') {
      renderPlanTab();
    } else if (tab === 'training') {
      renderTrainingTab();
    } else if (tab === 'study') {
      renderStudyTab();
    }
    renderUI();
  };

  window.cbtResetCoachingScript = function() {
    if (typeof window.cbtResetDefaultScript === 'function') window.cbtResetDefaultScript();
  };

  window.cbtResetAll = function() {
    if (typeof window.cbtResetDefaults === 'function') window.cbtResetDefaults();
  };

  window.cbtRestoreFromHud = function() {
    if (typeof window.openCbtCoachModal === 'function') window.openCbtCoachModal(null, true);
  };

  const CBT_CHECKED_KEY = APP_ID + '.cbt.checked.v1';
  try {
    const savedChk = JSON.parse(localStorage.getItem(CBT_CHECKED_KEY) || '[]');
    if (Array.isArray(savedChk)) savedChk.forEach(i => cbt.checkedItems.add(i));
  } catch {}

  function routeOf(text) {
    // The screen a checklist item opens is data in the config (routes), not text the person sees.
    const routes = CFG.routes || {};
    return routes[String(text || '').trim()] || null;
  }

  function detectTargetNavForChecklist(text) { return routeOf(text); }

  window.cbtJumpToChecklistItem = function(navId, idx) {
    cbtToggleChecklist(idx, true);
    // A route written in the script: the app navigates itself (a Blazor app through its router, any other by address).
    if (navId && navId.startsWith('/')) {
      if (window.Blazor && window.Blazor.navigateTo) window.Blazor.navigateTo(navId.replace(/^\//, ''));
      else window.location.assign(navId);
    } else {
      const navBtn = navId ? document.getElementById(navId) : null;
      if (navBtn) navBtn.click();
    }
    if (cbt.phase === 'recording' || cbt.phase === 'ready') {
      cbtMinimizeToHud();
    } else if (typeof closeModals === 'function') {
      closeModals();
    }
  };

  function renderChecklist() {
    const panel = document.getElementById('cbtCoachingPanel');
    const listEl = document.getElementById('cbtChecklist');
    if (!panel || !listEl) return;
    const hasContent = cbt.settings.coachingEnabled && (cbt.plan.cues.length > 0 || cbt.plan.checklist.length > 0);
    panel.style.display = hasContent ? 'flex' : 'none';
    if (!hasContent) return;

    const sig = JSON.stringify([cbt.plan.checklist, Array.from(cbt.checkedItems).sort()]);
    if (cbt.lastChecklistSig === sig) return;
    cbt.lastChecklistSig = sig;

    listEl.innerHTML = cbt.plan.checklist.map((item, idx) => {
      const checked = cbt.checkedItems.has(idx) ? 'checked' : '';
      const navId = detectTargetNavForChecklist(item);
      const goBtn = navId
        ? `<button type="button" class="btn btn-outline btn-sm" style="margin-left:auto; padding:2px 8px; font-size:12px;" data-cbt-go="${navId}" data-cbt-idx="${idx}">Go</button>`
        : '';
      return `<div style="display:flex; align-items:center; gap:8px;">
        <label class="cbt-switch-row" style="flex:1; margin:0;"><input type="checkbox" ${checked} data-cbt-toggle="${idx}" /><span style="${checked ? 'text-decoration:line-through; opacity:0.65;' : ''}">${escHtml(String(item).trim())}</span></label>
        ${goBtn}
      </div>`;
    }).join('');
  }

  // CSP-safe delegated handlers (no inline event attributes)
  document.addEventListener('click', ev => {
    const go = ev.target.closest('[data-cbt-go]');
    if (go && window.cbtJumpToChecklistItem) { window.cbtJumpToChecklistItem(go.dataset.cbtGo, Number(go.dataset.cbtIdx)); return; }
    const rm = ev.target.closest('[data-cbt-remove]');
    if (rm && window.cbtDeleteRecording) window.cbtDeleteRecording(Number(rm.dataset.cbtRemove));
  });
  document.addEventListener('change', ev => {
    const t = ev.target.closest && ev.target.closest('[data-cbt-toggle]');
    if (t && window.cbtToggleChecklist) window.cbtToggleChecklist(Number(t.dataset.cbtToggle), t.checked);
  });

  window.cbtToggleChecklist = function(idx, checked) {
    if (checked) cbt.checkedItems.add(idx);
    else cbt.checkedItems.delete(idx);
    try { localStorage.setItem(CBT_CHECKED_KEY, JSON.stringify(Array.from(cbt.checkedItems))); } catch {}
    cbt.lastChecklistSig = null;
    renderChecklist();
  };

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch]));
  }

  function renderRecordingsList() {
    const sec = document.getElementById('cbtRecordingsSection');
    const list = document.getElementById('cbtRecordingsList');
    if (!sec || !list) return;
    if (cbt.recordings.length === 0) {
      sec.style.display = 'none';
      list.innerHTML = '';
      return;
    }
    sec.style.display = 'flex';
    list.innerHTML = cbt.recordings.map((r, idx) => `
      <div class="cbt-rec-item">
        <div style="display:flex; justify-content:space-between; align-items:center; gap:8px; flex-wrap:wrap;">
          <strong style="font-size:12.5px;">${escHtml(r.fileName)}</strong>
          <span style="font-size:12px; color:var(--myui-text-muted, var(--ink-muted));">${fmtTime(r.durationMs)} &middot; ${fmtSize(r.sizeBytes)} &middot; ${r.ext.toUpperCase()}</span>
        </div>
        <video src="${r.url}" controls style="width:100%; max-height:240px; border-radius:8px; background:#000;"></video>
        <div style="display:flex; gap:8px;">
          <a class="btn btn-primary btn-sm" href="${r.url}" download="${escHtml(r.fileName)}">Download ${r.ext.toUpperCase()}</a>
          <button type="button" class="btn btn-outline btn-sm" data-cbt-remove="${idx}">Remove</button>
        </div>
      </div>
    `).join('');
  }

  window.cbtDeleteRecording = function(idx) {
    const item = cbt.recordings[idx];
    if (item) URL.revokeObjectURL(item.url);
    cbt.recordings.splice(idx, 1);
    if (cbt.latest === item) cbt.latest = cbt.recordings[0] || null;
    renderUI();
  };

  function renderUI() {
    const s = cbt.settings;
    const videoEl = document.getElementById('cbtPreviewVideo');
    const badgeEl = document.getElementById('cbtStageBadge');
    const overlayEl = document.getElementById('cbtStageOverlay');
    if (videoEl) videoEl.style.visibility = s.showPreview ? 'visible' : 'hidden';

    if (badgeEl && overlayEl) {
      badgeEl.style.display = 'none';
      overlayEl.style.display = 'none';
      if (cbt.phase === 'idle') {
        overlayEl.style.display = 'flex';
        overlayEl.innerHTML = '<span>Click <strong>Share Screen</strong> to pick this window, a tab, or your display.</span>';
      } else if (cbt.phase === 'requesting') {
        overlayEl.style.display = 'flex';
        overlayEl.innerHTML = '<span>Choose a screen, window, or browser tab in the prompt&hellip;</span>';
      } else if (cbt.phase === 'ready') {
        badgeEl.style.display = 'inline-flex';
        badgeEl.textContent = 'Sharing — Ready to record';
      } else if (cbt.phase === 'countdown') {
        badgeEl.style.display = 'inline-flex';
        badgeEl.textContent = `Starting in ${cbt.countdown}s…`;
      } else if (cbt.phase === 'recording') {
        badgeEl.style.display = 'inline-flex';
        const maxStr = s.maxDurationSeconds > 0 ? ` / ${fmtTime(s.maxDurationSeconds * 1000)}` : '';
        badgeEl.innerHTML = cbt.paused
          ? `<span>&#10074;&#10074; PAUSED</span> <span>${fmtTime(cbt.elapsedMs)}${maxStr}</span>`
          : `<span class="cbt-rec-dot"></span> <span>REC</span> <span>${fmtTime(cbt.elapsedMs)}${maxStr}</span>`;
      } else if (cbt.phase === 'complete') {
        overlayEl.style.display = 'flex';
        overlayEl.innerHTML = cbt.latest
          ? `<span>Saved <strong>${escHtml(cbt.latest.fileName)}</strong> (${fmtSize(cbt.latest.sizeBytes)})</span>`
          : '<span>Recording complete.</span>';
      }
    }

    const showBtn = (id, on) => {
      const el = document.getElementById(id);
      if (el) el.style.display = on ? 'inline-flex' : 'none';
    };
    showBtn('btnCbtShare', cbt.phase === 'idle' || cbt.phase === 'complete');
    const shareBtn = document.getElementById('btnCbtShare');
    if (shareBtn) {
      shareBtn.innerHTML = cbt.phase === 'complete' ? '&#8635;' : '&#128421;';
      shareBtn.title = cbt.phase === 'complete' ? 'Record again (pick screen)' : 'Share screen / pick source';
    }

    showBtn('btnCbtRecord', cbt.phase === 'ready' || cbt.phase === 'countdown');
    const recBtn = document.getElementById('btnCbtRecord');
    if (recBtn) {
      recBtn.innerHTML = cbt.phase === 'countdown' ? '&#9654;' : '&#9679;';
      recBtn.title = cbt.phase === 'countdown' ? 'Start recording now' : 'Start recording';
    }
    showBtn('btnCbtChange', cbt.phase === 'ready' || cbt.phase === 'countdown');
    showBtn('btnCbtStopShare', cbt.phase === 'ready');
    showBtn('btnCbtCancelCount', cbt.phase === 'countdown');
    showBtn('btnCbtPause', cbt.phase === 'recording');
    const pauseBtn = document.getElementById('btnCbtPause');
    if (pauseBtn) {
      pauseBtn.innerHTML = cbt.paused ? '&#9654;' : '&#10074;&#10074;';
      pauseBtn.title = cbt.paused ? 'Resume recording' : 'Pause recording';
      pauseBtn.className = cbt.paused ? 'cbt-media-btn primary' : 'cbt-media-btn';
    }
    showBtn('btnCbtStop', cbt.phase === 'recording');
    showBtn('btnCbtMarkMoment', cbt.phase === 'recording' || cbt.eventCaptureOnly);
    const evCapBtn = document.getElementById('btnCbtEventCapture');
    if (evCapBtn) {
      if (cbt.eventCaptureOnly) {
        evCapBtn.textContent = 'Stop Actions Capture';
        evCapBtn.classList.add('myui-btn-primary');
      } else {
        evCapBtn.textContent = 'Record Actions Only';
        evCapBtn.classList.remove('myui-btn-primary');
      }
      evCapBtn.disabled = cbt.phase === 'recording';
    }

    const dlBtn = document.getElementById('btnCbtDownloadLatest');
    if (dlBtn) {
      if (cbt.phase === 'complete' && cbt.latest) {
        dlBtn.style.display = 'inline-flex';
        dlBtn.href = cbt.latest.url;
        dlBtn.download = cbt.latest.fileName;
        dlBtn.innerHTML = '&#11015;';
        dlBtn.title = `Download ${cbt.latest.ext.toUpperCase()} (${cbt.latest.fileName})`;
      } else {
        dlBtn.style.display = 'none';
      }
    }

    const summaryEl = document.getElementById('cbtSummaryLine');
    if (summaryEl) {
      const audioParts = [];
      if (s.systemAudio) audioParts.push(`System ${s.systemGainPercent}%`);
      if (s.microphone) audioParts.push(`Mic ${s.micGainPercent}%`);
      const audioDesc = audioParts.length ? audioParts.join(' + ') : 'No audio';
      const maxDesc = s.maxDurationSeconds > 0 ? `${s.maxDurationSeconds}s` : 'manual';
      const hkDesc = s.hotkeysEnabled ? `${s.toggleHotkey || 'Alt+Shift+R'} / ${s.pauseHotkey || 'Alt+Shift+P'}` : 'off';
      summaryEl.textContent = `Format: ${s.preferredFormat.toUpperCase()} (${s.frameRate} fps) · Countdown: ${s.countdownSeconds}s · Max: ${maxDesc} · Audio: ${audioDesc} · Hotkeys: ${hkDesc}`;
    }

    // Update coaching cue
    const cue = getActiveCue();
    const next = getNextCue();
    const cueEl = document.getElementById('cbtActiveCue');
    const nextEl = document.getElementById('cbtNextCue');
    if (cueEl) {
      if (cue) {
        cueEl.style.display = 'block';
        cueEl.innerHTML = `<strong>${escHtml(cue.label)}</strong> &mdash; ${escHtml(cue.text)}`;
      } else {
        cueEl.style.display = 'none';
      }
    }
    if (nextEl) {
      nextEl.textContent = next ? `Next (${next.label}): ${next.text}` : '';
    }

    renderChecklist();
    renderRecordingsList();
    updateTopButtonAndHud(cue);
  }

  function updateTopButtonAndHud(cue) {
    const topBtn = document.getElementById('btnTopCbt');
    const topStop = document.getElementById('btnTopCbtStop');
    const topCfg = document.getElementById('btnTopCbtConfig');
    const topVisible = topBtn && topBtn.style.display !== 'none';
    if (topBtn) {
      if (cbt.phase === 'recording') {
        topBtn.innerHTML = cbt.paused
          ? `&#10074;&#10074; ${fmtTime(cbt.elapsedMs)}`
          : `<span class="cbt-rec-dot"></span> ${fmtTime(cbt.elapsedMs)}`;
        topBtn.title = cbt.paused
          ? 'Paused — click to resume, or click ■ to stop & download'
          : 'Recording — click to pause';
      } else if (cbt.phase === 'ready') {
        topBtn.textContent = 'CBT (Ready)';
        topBtn.title = 'Click to start recording';
      } else if (!cbt.settings.configured) {
        topBtn.textContent = 'CBT (Setup)';
        topBtn.title = 'Configure CBT Recorder options';
      } else {
        topBtn.textContent = 'CBT';
        topBtn.title = 'Click to start CBT recording';
      }
    }
    if (topStop) {
      topStop.style.display = (topVisible && cbt.phase === 'recording') ? 'inline-flex' : 'none';
    }
    if (topCfg) {
      topCfg.style.display = (topVisible && cbt.settings.configured) ? 'inline-flex' : 'none';
    }

    const modal = document.getElementById('modalCbtCoach');
    const modalOpen = modal && modal.style.display === 'flex';
    const hud = document.getElementById('cbtFloatingHud');
    if (!hud) return;

    const pipOpen = !!(cbt.pipWin && !cbt.pipWin.closed);
    const showHud = !modalOpen && !pipOpen && !cbt.hudHidden && cbt.hudPinned;
    hud.style.display = showHud ? 'flex' : 'none';
    if (!showHud) {
      syncPopoutWindow(cue);
      return;
    }

    hud.classList.toggle('collapsed', !!cbt.hudCollapsed);
    const hudBody = document.getElementById('cbtHudBody');
    const collapseBtn = document.getElementById('btnCbtHudCollapse');
    if (hudBody) hudBody.style.display = cbt.hudCollapsed ? 'none' : 'flex';
    if (collapseBtn) collapseBtn.textContent = cbt.hudCollapsed ? '+' : '_';

    const statusEl = document.getElementById('cbtHudStatus');
    const cueEl = document.getElementById('cbtHudCue');
    if (statusEl) {
      if (cbt.phase === 'recording') {
        statusEl.innerHTML = cbt.paused
          ? `&#10074;&#10074; PAUSED &middot; ${fmtTime(cbt.elapsedMs)}`
          : `<span class="cbt-rec-dot"></span> REC &middot; ${fmtTime(cbt.elapsedMs)}`;
      } else if (cbt.phase === 'countdown') {
        statusEl.textContent = `Starting in ${cbt.countdown}s…`;
      } else if (cbt.phase === 'ready') {
        statusEl.textContent = 'Screen Shared — Ready';
      } else if (cbt.phase === 'complete') {
        statusEl.textContent = cbt.latest ? `Saved ${cbt.latest.fileName}` : 'Recording Complete';
      } else {
        statusEl.textContent = 'CBT Ready (Idle)';
      }
    }
    if (cueEl) {
      if (cbt.settings.coachingEnabled && cue) {
        cueEl.style.display = 'block';
        cueEl.innerHTML = `<strong>${escHtml(cue.label)}:</strong> ${escHtml(cue.text)}`;
      } else {
        cueEl.style.display = 'none';
      }
    }

    const hudShare = document.getElementById('btnCbtHudShare');
    const hudPause = document.getElementById('btnCbtHudPause');
    const hudStop = document.getElementById('btnCbtHudStop');
    const hudRec = document.getElementById('btnCbtHudRecord');
    if (hudShare) hudShare.style.display = (cbt.phase === 'idle' || cbt.phase === 'complete') ? 'inline-flex' : 'none';
    if (hudPause) {
      hudPause.style.display = cbt.phase === 'recording' ? 'inline-flex' : 'none';
      hudPause.innerHTML = cbt.paused ? '&#9654;' : '&#10074;&#10074;';
      hudPause.title = cbt.paused ? 'Resume recording' : 'Pause recording';
      hudPause.className = cbt.paused ? 'cbt-media-btn primary' : 'cbt-media-btn';
    }
    if (hudStop) hudStop.style.display = (cbt.phase === 'recording' || cbt.eventCaptureOnly) ? 'inline-flex' : 'none';
    const hudMoment = document.getElementById('btnCbtHudMoment');
    if (hudMoment) hudMoment.style.display = (cbt.phase === 'recording' || cbt.eventCaptureOnly) ? 'inline-flex' : 'none';
    if (hudRec) hudRec.style.display = cbt.phase === 'ready' ? 'inline-flex' : 'none';
    if (cbt.eventCaptureOnly && statusEl) {
      const st = window.CoachKitPlan ? window.CoachKitPlan.getCaptureStatus() : { actionCount: 0, momentCount: 0 };
      statusEl.innerHTML = `<span class="cbt-rec-dot"></span> ACTIONS &middot; ${fmtTime(Math.round((st.elapsedSec || 0) * 1000))} (${st.actionCount} acts, ${st.momentCount} flags)`;
    }

    syncPopoutWindow(cue);
  }

  function syncPopoutWindow(cue) {
    const win = cbt.pipWin;
    if (!win || win.closed) {
      cbt.pipWin = null;
      return;
    }
    const doc = win.document;
    const status = doc.getElementById('pipStatus');
    const cueBox = doc.getElementById('pipCue');
    const btnShare = doc.getElementById('pipShare');
    const btnRec = doc.getElementById('pipRec');
    const btnPause = doc.getElementById('pipPause');
    const btnStop = doc.getElementById('pipStop');
    const btnDl = doc.getElementById('pipDownload');
    if (status) {
      if (cbt.phase === 'recording') {
        status.textContent = cbt.paused ? `PAUSED · ${fmtTime(cbt.elapsedMs)}` : `REC · ${fmtTime(cbt.elapsedMs)}`;
        status.style.color = cbt.paused ? '#f59e0b' : '#ef4444';
      } else if (cbt.phase === 'countdown') {
        status.textContent = `Starting in ${cbt.countdown}s…`;
        status.style.color = '#38bdf8';
      } else if (cbt.phase === 'ready') {
        status.textContent = 'Sharing — Ready';
        status.style.color = '#22c55e';
      } else if (cbt.phase === 'complete') {
        status.textContent = cbt.latest ? `Saved ${cbt.latest.fileName}` : 'Complete';
        status.style.color = '#22c55e';
      } else {
        status.textContent = 'Ready — Pick screen to start';
        status.style.color = '#94a3b8';
      }
    }
    if (cueBox) {
      if (cbt.settings.coachingEnabled && cue) {
        cueBox.style.display = 'block';
        cueBox.textContent = `${cue.label} — ${cue.text}`;
      } else {
        cueBox.style.display = 'none';
      }
    }
    if (btnShare) {
      btnShare.style.display = (cbt.phase === 'idle' || cbt.phase === 'complete' || cbt.phase === 'ready') ? 'inline-flex' : 'none';
      btnShare.innerHTML = cbt.phase === 'ready' ? '&#8635;' : '&#128421;';
      btnShare.title = cbt.phase === 'ready' ? 'Change screen' : 'Share screen';
    }
    if (btnRec) {
      btnRec.style.display = 'inline-flex';
      btnRec.disabled = cbt.phase === 'recording' || cbt.phase === 'requesting' || cbt.phase === 'countdown';
      btnRec.innerHTML = '&#9679;';
      btnRec.title = cbt.phase === 'ready' ? 'Start recording' : 'Share & start recording';
    }
    if (btnPause) {
      btnPause.style.display = cbt.phase === 'recording' ? 'inline-flex' : 'none';
      btnPause.innerHTML = cbt.paused ? '&#9654;' : '&#10074;&#10074;';
      btnPause.title = cbt.paused ? 'Resume recording' : 'Pause recording';
    }
    if (btnStop) {
      btnStop.style.display = 'inline-flex';
      btnStop.disabled = cbt.phase !== 'recording' && !cbt.eventCaptureOnly;
      btnStop.innerHTML = '&#9632;';
      btnStop.title = 'Stop & save recording';
    }
    const btnMoment = doc.getElementById('pipMoment');
    if (btnMoment) {
      btnMoment.style.display = (cbt.phase === 'recording' || cbt.eventCaptureOnly) ? 'inline-flex' : 'none';
    }
    if (btnDl) {
      if (cbt.phase === 'complete' && cbt.latest) {
        btnDl.style.display = 'inline-flex';
        btnDl.href = cbt.latest.url;
        btnDl.download = cbt.latest.fileName;
        btnDl.innerHTML = '&#11015;';
        btnDl.title = `Download ${cbt.latest.ext.toUpperCase()}`;
      } else {
        btnDl.style.display = 'none';
      }
    }
  }

  window.cbtOpenPopoutControls = async function() {
    if (cbt.pipWin && !cbt.pipWin.closed) {
      cbt.pipWin.focus();
      return;
    }
    if (!('documentPictureInPicture' in window)) {
      cbt.hudPinned = true;
      cbtMinimizeToHud();
      if (typeof showToast === 'function') showToast('Opened floating CBT Start/Stop controls.');
      return;
    }
    try {
      const pip = await window.documentPictureInPicture.requestWindow({ width: 390, height: 225 });
      cbt.pipWin = pip;
      pip.document.head.innerHTML = `<style>
        body{margin:0;padding:10px 12px;font-family:system-ui,-apple-system,sans-serif;background:#0f172a;color:#f8fafc;display:flex;flex-direction:column;gap:8px;}
        .row{display:flex;gap:6px;flex-wrap:wrap;align-items:center;}
        button,a.btn{border:1px solid #334155;background:#1e293b;color:#f8fafc;width:32px;height:30px;padding:0;border-radius:8px;font-weight:600;cursor:pointer;font-size:13px;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;}
        button.txt{width:auto;padding:0 10px;font-size:12px;}
        button:disabled{opacity:0.4;cursor:not-allowed;}
        .primary{background:#2563eb;border-color:#2563eb;}
        .danger{background:#dc2626;border-color:#dc2626;}
        .cue{background:rgba(245,158,11,0.16);border:1px solid rgba(245,158,11,0.45);padding:6px 8px;border-radius:8px;font-size:12px;display:none;}
      </style>`;
      pip.document.body.innerHTML = `
        <div class="row" style="justify-content:space-between;">
          <strong id="pipStatus" style="font-size:12.5px;">Ready</strong>
          <button class="txt" id="pipFocus" title="Focus this app window">App</button>
        </div>
        <div class="cue" id="pipCue"></div>
        <div class="row">
          <button class="primary" id="pipShare" title="Share screen">&#128421;</button>
          <button class="danger" id="pipRec" title="Start recording">&#9679;</button>
          <button id="pipPause" style="display:none;" title="Pause recording">&#10074;&#10074;</button>
          <button class="danger" id="pipStop" title="Stop &amp; save">&#9632;</button>
          <button id="pipMoment" style="display:none;" title="Mark a moment (M)">&#9873;</button>
          <a class="btn primary" id="pipDownload" style="display:none;" download="" title="Download recording">&#11015;</a>
        </div>`;
      pip.document.getElementById('pipShare').onclick = () => window.cbtShareScreen();
      pip.document.getElementById('pipRec').onclick = () => {
        if (cbt.phase === 'ready') window.cbtStartRecordingFlow();
        else window.cbtShareScreen();
      };
      pip.document.getElementById('pipPause').onclick = () => window.cbtTogglePause();
      pip.document.getElementById('pipStop').onclick = () => {
        if (cbt.eventCaptureOnly) window.cbtToggleEventOnlyCapture();
        else window.cbtStopRecording();
      };
      pip.document.getElementById('pipMoment').onclick = () => window.cbtMarkMoment();
      pip.document.getElementById('pipFocus').onclick = () => window.focus();
      pip.document.addEventListener('keydown', handleCbtKeydown);
      pip.addEventListener('pagehide', () => { cbt.pipWin = null; renderUI(); });
      cbt.hudPinned = false;
      const m = document.getElementById('modalCbtCoach');
      if (m) m.style.display = 'none';
      renderUI();
      syncPopoutWindow(getActiveCue());
    } catch {
      cbt.hudPinned = true;
      cbt.hudHidden = false;
      cbtMinimizeToHud();
    }
  };

  function hasLiveShare() {
    if (!cbt.screenStream) return false;
    if (!cbt.screenStream.getVideoTracks().some(t => t.readyState === 'live')) return false;
    if (cbt.audioCtx && cbt.audioCtx.state === 'closed') return false;
    return true;
  }

  function prepareMixedStream() {
    if (!hasLiveShare()) return false;
    if (cbt.audioCtx && cbt.audioCtx.state === 'suspended') {
      cbt.audioCtx.resume().catch(() => {});
    }
    const videoTracks = cbt.screenStream.getVideoTracks().filter(t => t.readyState === 'live');
    if (videoTracks.length === 0) return false;
    const audioTracks = [];
    if (cbt.audioCtx && cbt.mixedStream) {
      audioTracks.push(...cbt.mixedStream.getAudioTracks().filter(t => t.readyState === 'live'));
    } else {
      if (cbt.screenStream) {
        audioTracks.push(...cbt.screenStream.getAudioTracks().filter(t => t.readyState === 'live'));
      }
      if (cbt.micStream) {
        audioTracks.push(...cbt.micStream.getAudioTracks().filter(t => t.readyState === 'live'));
      }
    }
    cbt.mixedStream = new MediaStream([...videoTracks, ...audioTracks]);
    const videoEl = document.getElementById('cbtPreviewVideo');
    if (videoEl) {
      videoEl.srcObject = cbt.mixedStream;
      videoEl.muted = true;
    }
    return true;
  }

  function releaseCapture() {
    if (cbt.timerId) { clearInterval(cbt.timerId); cbt.timerId = null; }
    if (cbt.countdownId) { clearInterval(cbt.countdownId); cbt.countdownId = null; }
    if (cbt.screenStream) {
      cbt.screenStream.getTracks().forEach(t => { t.onended = null; t.stop(); });
      cbt.screenStream = null;
    }
    if (cbt.micStream) {
      cbt.micStream.getTracks().forEach(t => t.stop());
      cbt.micStream = null;
    }
    if (cbt.audioCtx) {
      cbt.audioCtx.close().catch(() => {});
      cbt.audioCtx = null;
    }
    cbt.mixedStream = null;
    cbt.recorder = null;
    const videoEl = document.getElementById('cbtPreviewVideo');
    if (videoEl) videoEl.srcObject = null;
  }

  window.cbtShareScreen = async function() {
    readSettingsFromForm();
    const s = cbt.settings;
    setNotice('');
    cbt.phase = 'requesting';
    renderUI();

    const videoConstraints = { frameRate: s.frameRate || 30 };
    if (s.maxHeight > 0) videoConstraints.height = { max: s.maxHeight };
    const displayOptions = {
      video: videoConstraints,
      audio: !!s.systemAudio,
      selfBrowserSurface: 'include',
      monitorTypeSurfaces: 'include',
      preferCurrentTab: (s.captureSource || 'this-app') === 'this-app'
    };

    let screen;
    try {
      screen = await navigator.mediaDevices.getDisplayMedia(displayOptions);
    } catch (err) {
      cbt.phase = cbt.screenStream ? 'ready' : 'idle';
      setNotice(`Screen share cancelled or blocked: ${err.message || err.name}`, true);
      if (window.CoachKitOverlay && window.CoachKitOverlay.getMode() === 'record') {
        window.CoachKitOverlay.setMode('edit');
      }
      renderUI();
      return;
    }

    let mic = null;
    if (s.microphone) {
      try {
        const audioC = {
          echoCancellation: !!s.echoCancellation,
          noiseSuppression: !!s.noiseSuppression,
          autoGainControl: !!s.autoGainControl
        };
        if (s.micDeviceId) audioC.deviceId = { exact: s.micDeviceId };
        mic = await navigator.mediaDevices.getUserMedia({ audio: audioC });
      } catch (err) {
        screen.getTracks().forEach(t => t.stop());
        cbt.phase = 'idle';
        setNotice(`Microphone error: ${err.message || err.name}`, true);
        renderUI();
        return;
      }
    }

    releaseCapture();
    cbt.screenStream = screen;
    cbt.micStream = mic;

    const tracks = [...screen.getVideoTracks()];
    const inputs = [
      { stream: screen, gain: s.systemGainPercent },
      { stream: mic, gain: s.micGainPercent }
    ].filter(i => i.stream && i.stream.getAudioTracks().length > 0);

    if (inputs.length > 0) {
      const ctx = new AudioContext();
      await ctx.resume();
      const dest = ctx.createMediaStreamDestination();
      inputs.forEach(i => {
        const g = ctx.createGain();
        g.gain.value = (i.gain ?? 100) / 100;
        ctx.createMediaStreamSource(i.stream).connect(g).connect(dest);
      });
      tracks.push(...dest.stream.getAudioTracks());
      cbt.audioCtx = ctx;
    }

    cbt.mixedStream = new MediaStream(tracks);
    const videoEl = document.getElementById('cbtPreviewVideo');
    if (videoEl) {
      videoEl.srcObject = cbt.mixedStream;
      videoEl.muted = true;
    }

    screen.getVideoTracks()[0].onended = () => {
      if (cbt.recorder && cbt.recorder.state !== 'inactive') {
        cbt.recorder.stop();
      } else {
        releaseCapture();
        cbt.phase = 'idle';
        renderUI();
      }
    };

    cbt.phase = 'ready';
    renderUI();
    if (s.autoRecord) {
      cbtStartRecordingFlow();
      const m = document.getElementById('modalCbtCoach');
      if (m) m.style.display = 'none';
      renderUI();
    }
  };

  window.cbtCancelShare = function() {
    releaseCapture();
    cbt.phase = 'idle';
    renderUI();
  };

  window.cbtStartRecordingFlow = function() {
    if (!cbt.mixedStream) return;
    if (cbt.phase === 'countdown') {
      if (cbt.countdownId) { clearInterval(cbt.countdownId); cbt.countdownId = null; }
      beginMediaRecorder();
      return;
    }
    readSettingsFromForm();
    const cd = cbt.settings.countdownSeconds || 0;
    if (cd <= 0) {
      beginMediaRecorder();
      return;
    }
    cbt.phase = 'countdown';
    cbt.countdown = cd;
    renderUI();
    cbt.countdownId = setInterval(() => {
      cbt.countdown -= 1;
      if (cbt.countdown <= 0) {
        clearInterval(cbt.countdownId);
        cbt.countdownId = null;
        beginMediaRecorder();
      } else {
        renderUI();
      }
    }, 1000);
  };

  window.cbtCancelCountdown = function() {
    if (cbt.countdownId) { clearInterval(cbt.countdownId); cbt.countdownId = null; }
    cbt.phase = cbt.mixedStream ? 'ready' : 'idle';
    renderUI();
  };

  function beginMediaRecorder() {
    const wasReused = cbt.recordings.length > 0 || cbt.phase === 'complete';
    if (!prepareMixedStream()) {
      releaseCapture();
      cbt.phase = 'idle';
      renderUI();
      if (cbt.settings.autoStart && typeof window.cbtShareScreen === 'function') {
        window.cbtShareScreen();
      }
      return;
    }
    if (cbt.timerId) { clearInterval(cbt.timerId); cbt.timerId = null; }
    cbt.recorder = null;

    const s = cbt.settings;
    const wantMp4 = (s.preferredFormat || 'mp4') === 'mp4';
    const mp4 = firstSupported(MP4_TYPES);
    const webm = firstSupported(WEBM_TYPES);
    const mime = (wantMp4 ? mp4 : webm) || mp4 || webm;
    cbt.ext = mime && mime.startsWith('video/mp4') ? 'mp4' : 'webm';

    const options = {
      videoBitsPerSecond: (s.videoBitrateKbps || 4000) * 1000,
      audioBitsPerSecond: (s.audioBitrateKbps || 128) * 1000
    };
    if (mime) options.mimeType = mime;

    const handleStartFailure = (err) => {
      if (cbt.timerId) { clearInterval(cbt.timerId); cbt.timerId = null; }
      cbt.recorder = null;
      cbt.paused = false;
      cbt.pausedAt = 0;
      if (wasReused) {
        releaseCapture();
        cbt.phase = 'idle';
        renderUI();
        if (typeof window.cbtShareScreen === 'function') {
          window.cbtShareScreen();
        }
        return;
      }
      setNotice(`MediaRecorder failed: ${err?.message || err}`, true);
      cbt.phase = hasLiveShare() ? 'ready' : 'idle';
      renderUI();
    };

    let recorder;
    try {
      recorder = new MediaRecorder(cbt.mixedStream, options);
    } catch (err) {
      handleStartFailure(err);
      return;
    }

    cbt.chunks = [];
    cbt.paused = false;
    cbt.elapsedMs = 0;
    cbt.pausedMs = 0;
    cbt.pausedAt = 0;
    cbt.startedAt = performance.now();

    recorder.ondataavailable = e => {
      if (e.data && e.data.size > 0) cbt.chunks.push(e.data);
    };

    recorder.onerror = ev => {
      if (cbt.timerId) { clearInterval(cbt.timerId); cbt.timerId = null; }
      cbt.recorder = null;
      cbt.paused = false;
      cbt.pausedAt = 0;
      if (window.CoachKitPlan && window.CoachKitPlan.isCapturingEvents()) {
        window.CoachKitPlan.stopEventCapture();
      }
      releaseCapture();
      cbt.phase = 'idle';
      if (window.CoachKitOverlay && window.CoachKitOverlay.getMode() === 'record') {
        window.CoachKitOverlay.setMode('edit');
      }
      setNotice(`Recording error: ${ev?.error?.message || ev?.error?.name || 'MediaRecorder error'}`, true);
      renderUI();
    };

    recorder.onstop = () => {
      if (cbt.timerId) { clearInterval(cbt.timerId); cbt.timerId = null; }
      cbt.recorder = null;
      cbt.paused = false;
      const pausedNow = cbt.pausedAt ? performance.now() - cbt.pausedAt : 0;
      cbt.pausedAt = 0;

      const capturedEvents = (window.CoachKitPlan && window.CoachKitPlan.isCapturingEvents())
        ? window.CoachKitPlan.stopEventCapture()
        : null;

      // "Start over": throw this take away without saving it or opening the playback.
      if (cbt.discardNext) {
        cbt.discardNext = false; cbt.chunks = [];
        releaseCapture(); cbt.phase = 'idle'; cbt.paused = false; cbt.hudPinned = false; renderUI();
        const again = cbt.restartAfterDiscard; cbt.restartAfterDiscard = false;
        if (again && typeof window.cbtShareScreen === 'function') window.cbtShareScreen();
        return;
      }
      const type = recorder.mimeType || mime || 'video/webm';
      const blob = new Blob(cbt.chunks, { type });
      const url = URL.createObjectURL(blob);
      const now = new Date();
      const stamp = now.toISOString().replace(/[-:T]/g, '').slice(0, 14);
      const prefix = (s.fileNamePrefix || FILE_PREFIX).replace(/[^a-zA-Z0-9_-]/g, '-');
      const fileName = `${prefix}-${stamp}.${cbt.ext}`;
      const durationMs = Math.max(0, Math.round(performance.now() - cbt.startedAt - cbt.pausedMs - pausedNow));

      const item = { url, fileName, ext: cbt.ext, sizeBytes: blob.size, durationMs, events: capturedEvents };
      cbt.recordings.unshift(item);
      cbt.latest = item;

      const engine = getPlanEngine();
      const activePlan = engine ? engine.getActivePlan() : null;
      let savedToPlan = false;
      if (engine && activePlan && cbt.activeSegmentId) {
        const take = engine.recordTake(activePlan.id, cbt.activeSegmentId, {
          durationMs,
          captureKind: 'video+events',
          fileName,
          ext: cbt.ext,
          sizeBytes: blob.size,
          events: capturedEvents
        });
        if (take) savedToPlan = true;
      }

      // Keep the screen share after a recording so the next one starts at once with no new prompt. It ends when the person stops sharing
      // (the browser's own Stop sharing button, or Stop sharing in the recorder), which the track's ended handler already handles.
      if (!hasLiveShare()) {
        releaseCapture();
      }
      cbt.phase = 'complete';
      cbt.hudPinned = false;
      if (window.CoachKitOverlay && window.CoachKitOverlay.getMode() === 'record') {
        window.CoachKitOverlay.setMode('edit');
      }
      const m = document.getElementById('modalCbtCoach');
      if (m && (!cbt.pipWin || cbt.pipWin.closed)) {
        m.style.display = 'flex';
        cbtSetTab(savedToPlan ? 'plan' : 'recorder');
      }
      renderPlanTab();
      renderUI();

      if (s.autoDownload) {
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
      }
      if (typeof showToast === 'function') showToast(`Saved ${fileName} (${fmtSize(blob.size)})`);
    };

    cbt.recorder = recorder;
    try {
      recorder.start(1000);
    } catch (err) {
      handleStartFailure(err);
      return;
    }
    cbt.phase = 'recording';
    if (window.CoachKitPlan && typeof window.CoachKitPlan.startEventCapture === 'function') {
      window.CoachKitPlan.startEventCapture({});
    }
    if (window.CoachKitOverlay && window.CoachKitOverlay.hasItems && window.CoachKitOverlay.hasItems()) {
      window.CoachKitOverlay.setMode('record');
    }
    // The big dialog must never be in the recording: shrink it to the small floating controls as soon as recording starts.
    { const dlg = document.getElementById('modalCbtCoach'); if (dlg && dlg.style.display !== 'none') { cbt.hudPinned = true; cbt.hudHidden = false; dlg.style.display = 'none'; } }
    renderUI();

    cbt.timerId = setInterval(() => {
      if (cbt.phase !== 'recording') return;
      if (!cbt.paused) {
        cbt.elapsedMs = Math.max(0, Math.round(performance.now() - cbt.startedAt - cbt.pausedMs));
        if (window.CoachKitOverlay && typeof window.CoachKitOverlay.syncRecordingTime === 'function') {
          window.CoachKitOverlay.syncRecordingTime(cbt.elapsedMs / 1000);
        }
        if (s.maxDurationSeconds > 0 && cbt.elapsedMs >= s.maxDurationSeconds * 1000) {
          cbtStopRecording();
          return;
        }
        renderUI();
      }
    }, 250);
  }

  window.cbtTogglePause = function() {
    if (!cbt.recorder || cbt.phase !== 'recording') return;
    try {
      if (cbt.recorder.state === 'recording') {
        cbt.recorder.pause();
        cbt.paused = true;
        cbt.pausedAt = performance.now();
        if (window.CoachKitPlan) window.CoachKitPlan.pauseEventCapture();
      } else if (cbt.recorder.state === 'paused') {
        cbt.recorder.resume();
        cbt.paused = false;
        if (cbt.pausedAt) {
          cbt.pausedMs += performance.now() - cbt.pausedAt;
          cbt.pausedAt = 0;
        }
        if (window.CoachKitPlan) window.CoachKitPlan.resumeEventCapture();
      }
    } catch (err) {
      setNotice(`Pause/Resume unavailable: ${err.message || err.name}`, true);
    }
    renderUI();
  };

  window.cbtStopRecording = function() {
    if (cbt.eventCaptureOnly) {
      window.cbtToggleEventOnlyCapture();
      return;
    }
    if (cbt.recorder && cbt.recorder.state !== 'inactive') {
      try {
        cbt.recorder.stop();
      } catch (err) {
        if (cbt.timerId) { clearInterval(cbt.timerId); cbt.timerId = null; }
        cbt.recorder = null;
        cbt.paused = false;
        cbt.pausedAt = 0;
        cbt.phase = hasLiveShare() ? 'ready' : 'idle';
        setNotice(`Stop recording failed: ${err?.message || err}`, true);
        renderUI();
      }
    }
  };

  window.cbtMarkMoment = function(customLabel) {
    if (!window.CoachKitPlan || !isCapturingActions()) {
      notifyUser('Start recording or action capture before marking a moment.');
      return null;
    }
    const moment = window.CoachKitPlan.markMoment(customLabel);
    if (moment) {
      const label = fmtTime(Math.round(moment.t * 1000));
      cbt.lastMomentLabel = `${label} — ${moment.label}`;
      notifyUser(`Marked moment at ${label}`);
      renderUI();
    }
    return moment;
  };

  window.cbtToggleEventOnlyCapture = function(segmentId) {
    if (!window.CoachKitPlan) {
      notifyUser('Plan engine is still loading.');
      return;
    }
    if (cbt.phase === 'recording') {
      notifyUser('Stop the active video recording first.');
      return;
    }
    if (cbt.eventCaptureOnly) {
      const captured = window.CoachKitPlan.stopEventCapture();
      const durationMs = Math.max(0, Math.round(performance.now() - (cbt.eventCaptureStartedAt || performance.now())));
      cbt.eventCaptureOnly = false;
      cbt.eventCaptureStartedAt = 0;
      cbt.hudPinned = false;
      if (cbt.timerId) { clearInterval(cbt.timerId); cbt.timerId = null; }

      const engine = getPlanEngine();
      const plan = engine ? engine.getActivePlan() : null;
      let targetSegId = cbt.activeSegmentId;
      if (engine && plan && !targetSegId && plan.segments.length > 0) {
        targetSegId = plan.segments[0].id;
      }
      if (engine && plan && targetSegId) {
        engine.recordTake(plan.id, targetSegId, {
          durationMs,
          captureKind: 'events-only',
          fileName: '',
          ext: 'json',
          sizeBytes: JSON.stringify(captured || {}).length,
          events: captured
        });
      }
      const m = document.getElementById('modalCbtCoach');
      if (m && (!cbt.pipWin || cbt.pipWin.closed)) {
        m.style.display = 'flex';
        cbtSetTab('plan');
      }
      renderPlanTab();
      renderUI();
      const actCount = captured?.actions?.length || 0;
      const momCount = captured?.moments?.length || 0;
      notifyUser(`Captured ${actCount} action(s) and ${momCount} moment(s).`);
      return;
    }

    if (segmentId) {
      cbt.activeSegmentId = segmentId;
    }
    cbt.eventCaptureOnly = true;
    cbt.eventCaptureStartedAt = performance.now();
    window.CoachKitPlan.startEventCapture({});
    cbt.hudPinned = true;
    cbt.hudHidden = false;
    const m = document.getElementById('modalCbtCoach');
    if (m) m.style.display = 'none';
    if (cbt.timerId) clearInterval(cbt.timerId);
    cbt.timerId = setInterval(() => {
      if (!cbt.eventCaptureOnly) { clearInterval(cbt.timerId); cbt.timerId = null; return; }
      renderUI();
    }, 500);
    renderUI();
    notifyUser('Action capture started. Walk through the steps, press M to flag a moment, then click Stop.');
  };

  function navigateToRoute(route) {
    if (!route) return;
    if (route.startsWith('/')) {
      if (window.Blazor && window.Blazor.navigateTo) window.Blazor.navigateTo(route.replace(/^\//, ''));
      else window.location.assign(route);
    } else {
      const btn = document.getElementById(route);
      if (btn) btn.click();
    }
  }

  function downloadJsonFile(fileName, content) {
    const blob = new Blob([content], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function statusLabel(status) {
    if (status === 'recorded') return 'Recorded';
    if (status === 'skipped') return 'Skipped';
    if (status === 'excluded') return 'Excluded';
    return 'Not recorded';
  }

  function renderPlanTab() {
    const engine = getPlanEngine();
    const selPlan = document.getElementById('cbtPlanSelect');
    const selTpl = document.getElementById('cbtPlanTemplateSelect');
    const delBtn = document.getElementById('btnCbtPlanDelete');
    const banner = document.getElementById('cbtPlanActiveBanner');
    const segList = document.getElementById('cbtPlanSegments');
    if (!selPlan || !segList || !engine) return;

    const templates = engine.listTemplates();
    if (selTpl && selTpl.options.length !== templates.length) {
      selTpl.innerHTML = templates.map(t => `<option value="${escHtml(t.id)}">${escHtml(t.name)}</option>`).join('');
    }

    const plans = engine.listPlans();
    const activePlan = engine.getActivePlan();

    if (plans.length === 0) {
      selPlan.innerHTML = '<option value="">No plans yet</option>';
      selPlan.disabled = true;
      if (delBtn) delBtn.disabled = true;
      if (banner) banner.style.display = 'none';
      segList.innerHTML = `<div class="myui-card"><div class="myui-muted">Choose a starter template above and click <strong>New Plan</strong>, or import a saved plan JSON file.</div></div>`;
      return;
    }

    selPlan.disabled = false;
    if (delBtn) delBtn.disabled = false;
    selPlan.innerHTML = plans.map(p => `<option value="${escHtml(p.id)}" ${activePlan && p.id === activePlan.id ? 'selected' : ''}>${escHtml(p.name)} (${(p.segments || []).length} steps)</option>`).join('');

    if (!activePlan) return;
    if (cbt.activeSegmentId && !activePlan.segments.some(s => s.id === cbt.activeSegmentId)) {
      cbt.activeSegmentId = null;
    }

    const armedSeg = cbt.activeSegmentId ? activePlan.segments.find(s => s.id === cbt.activeSegmentId) : null;
    if (banner) {
      if (armedSeg) {
        banner.style.display = 'flex';
        banner.innerHTML = `<span>Armed step for next take: <strong>${escHtml(armedSeg.title)}</strong></span><button type="button" class="myui-btn" data-plan-action="disarm">Clear</button>`;
      } else {
        banner.style.display = 'none';
      }
    }

    segList.innerHTML = activePlan.segments.map((seg, idx) => {
      const isArmed = seg.id === cbt.activeSegmentId;
      const isEditing = seg.id === cbt.editingSegmentId;
      const takes = Array.isArray(seg.takes) ? seg.takes : [];
      const activeTake = seg.activeTakeId ? takes.find(t => t.id === seg.activeTakeId) : null;
      const actions = activeTake?.events?.actions || [];
      const moments = activeTake?.events?.moments || [];

      if (isEditing) {
        return `<div class="cbt-plan-seg ${isArmed ? 'armed' : ''}" data-seg-id="${escHtml(seg.id)}">
          <div class="myui-stack">
            <div class="myui-row">
              <div style="flex:2; min-width:160px;"><label class="myui-label">Step Title</label><input type="text" class="myui-input" data-plan-field="title" value="${escHtml(seg.title)}" /></div>
              <div style="flex:1; min-width:120px;"><label class="myui-label">Page Route (optional)</label><input type="text" class="myui-input" data-plan-field="route" value="${escHtml(seg.route || '')}" placeholder="/dashboard" /></div>
            </div>
            <div><label class="myui-label">Coaching Script</label><textarea class="myui-textarea" rows="2" data-plan-field="script">${escHtml(seg.script || '')}</textarea></div>
            <div><label class="myui-label">Author Notes (private)</label><textarea class="myui-textarea" rows="2" data-plan-field="notes">${escHtml(seg.notes || '')}</textarea></div>
            <div class="myui-row" style="justify-content:flex-end;">
              <button type="button" class="myui-btn" data-plan-action="cancel-edit" data-seg-id="${escHtml(seg.id)}">Cancel</button>
              <button type="button" class="myui-btn myui-btn-primary" data-plan-action="save-edit" data-seg-id="${escHtml(seg.id)}">Save Step</button>
            </div>
          </div>
        </div>`;
      }

      const takeOptions = takes.map(t => {
        const dur = fmtTime(t.durationMs || 0);
        const kind = t.captureKind === 'events-only' ? 'Actions' : 'Video+Actions';
        return `<option value="${escHtml(t.id)}" ${t.id === seg.activeTakeId ? 'selected' : ''}>${escHtml(t.name)} · ${kind} · ${dur}</option>`;
      }).join('');

      const momentBadges = moments.map(m => `<span class="cbt-moment-badge">&#9873; ${escHtml(fmtTime(Math.round((m.t || 0) * 1000)))} ${escHtml(m.label)}</span>`).join(' ');

      const previewHtml = activeTake ? `
        <details class="cbt-events-preview">
          <summary>${actions.length} action(s), ${moments.length} moment(s)</summary>
          ${momentBadges ? `<div class="myui-row" style="margin-top:6px;">${momentBadges}</div>` : ''}
          <div class="cbt-events-list">
            ${actions.length === 0 ? '<div>No page actions captured for this take.</div>' : actions.slice(0, 60).map(a => `<div>${escHtml(fmtTime(Math.round((a.t || 0) * 1000)))} [${escHtml(a.kind)}] ${escHtml(a.label || a.selector || a.route)}${a.valueSummary ? ` = "${escHtml(a.valueSummary)}"` : ''}</div>`).join('')}
            ${actions.length > 60 ? `<div>&hellip;and ${actions.length - 60} more action(s)</div>` : ''}
          </div>
          <div class="myui-row" style="margin-top:6px;">
            <button type="button" class="myui-btn" data-plan-action="download-events" data-seg-id="${escHtml(seg.id)}" data-take-id="${escHtml(activeTake.id)}">Download Events JSON</button>
            <button type="button" class="myui-btn" data-plan-action="delete-take" data-seg-id="${escHtml(seg.id)}" data-take-id="${escHtml(activeTake.id)}">Delete Take</button>
          </div>
        </details>` : '';

      const skipLabel = (seg.status === 'skipped' || seg.status === 'excluded') ? 'Include' : 'Skip';
      return `<div class="cbt-plan-seg ${escHtml(seg.status)} ${isArmed ? 'armed' : ''}" data-seg-id="${escHtml(seg.id)}">
        <div class="cbt-plan-seg-head">
          <div class="myui-row">
            <strong>${idx + 1}. ${escHtml(seg.title)}</strong>
            <span class="cbt-status-pill ${escHtml(seg.status)}">${escHtml(statusLabel(seg.status))}</span>
            ${seg.route ? `<span class="myui-muted" style="font-size:12px;">${escHtml(seg.route)}</span>` : ''}
          </div>
          <div class="myui-row">
            <button type="button" class="myui-btn" data-plan-action="move-up" data-seg-id="${escHtml(seg.id)}" ${idx === 0 ? 'disabled' : ''} title="Move step up">&uarr;</button>
            <button type="button" class="myui-btn" data-plan-action="move-down" data-seg-id="${escHtml(seg.id)}" ${idx === activePlan.segments.length - 1 ? 'disabled' : ''} title="Move step down">&darr;</button>
            <button type="button" class="myui-btn" data-plan-action="edit" data-seg-id="${escHtml(seg.id)}">Edit</button>
            <button type="button" class="myui-btn" data-plan-action="toggle-skip" data-seg-id="${escHtml(seg.id)}">${skipLabel}</button>
            <button type="button" class="myui-btn" data-plan-action="delete-seg" data-seg-id="${escHtml(seg.id)}">Remove</button>
          </div>
        </div>
        ${seg.script ? `<div class="myui-muted" style="font-size:12.5px;">${escHtml(seg.script)}</div>` : ''}
        <div class="myui-row" style="justify-content:space-between;">
          <div class="myui-row">
            <button type="button" class="myui-btn myui-btn-primary" data-plan-action="record-video" data-seg-id="${escHtml(seg.id)}">Record Video + Actions</button>
            <button type="button" class="myui-btn" data-plan-action="record-actions" data-seg-id="${escHtml(seg.id)}">Record Actions Only</button>
            ${seg.route ? `<button type="button" class="myui-btn" data-plan-action="go" data-seg-id="${escHtml(seg.id)}">Go</button>` : ''}
          </div>
          ${takes.length > 0 ? `<select class="myui-select" style="width:auto; min-width:190px;" data-plan-take-select="${escHtml(seg.id)}">${takeOptions}</select>` : ''}
        </div>
        ${previewHtml}
      </div>`;
    }).join('');
    renderPlanAttempts(activePlan);
    updateKitCard(activePlan);
  }

  function getKitCustomPhrases() {
    const raw = document.getElementById('cbtKitCustomPhrases')?.value || '';
    return raw.split(',').map(p => p.trim()).filter(Boolean);
  }

  function updateKitMaskStatus(msg) {
    const el = document.getElementById('cbtKitMaskStatus');
    if (el) el.textContent = msg || '';
    const shieldBtn = document.getElementById('btnCbtPrivacyShield');
    if (shieldBtn && window.CoachKitKit) {
      const n = window.CoachKitKit.getMaskedCount();
      shieldBtn.textContent = n > 0 ? `Clear Masks (${n})` : 'Mask Sensitive Data';
    }
  }

  function updateKitCard(activePlan) {
    const pill = document.getElementById('cbtKitCaptionStatus');
    const kit = window.CoachKitKit;
    if (!pill || !kit) return;
    if (!activePlan) {
      pill.className = 'cbt-status-pill notRecorded';
      pill.textContent = 'No active plan';
      return;
    }
    const cues = kit.buildCuesFromPlan(activePlan);
    if (cues.length === 0) {
      pill.className = 'cbt-status-pill notRecorded';
      pill.textContent = 'No recorded steps';
      return;
    }
    const fp = kit.computePlanMixFingerprint(activePlan);
    const prev = cbt.reviewedMixByPlan[activePlan.id];
    if (!prev) {
      pill.className = 'cbt-status-pill recorded';
      pill.textContent = 'Captions ready';
    } else if (prev === fp) {
      pill.className = 'cbt-status-pill recorded';
      pill.textContent = 'Reviewed';
    } else {
      pill.className = 'cbt-status-pill due-soon';
      pill.textContent = 'Needs review';
    }
    const n = kit.getMaskedCount();
    if (n > 0) updateKitMaskStatus(`${n} masked`);
  }

  window.cbtTogglePrivacyShield = function() {
    const kit = window.CoachKitKit;
    if (!kit) {
      notifyUser('Privacy scanner is still loading.');
      return;
    }
    if (kit.getMaskedCount() > 0) {
      const cleared = kit.clearPrivacyMasks();
      updateKitMaskStatus('');
      notifyUser(`Cleared ${cleared} privacy mask(s).`);
      return;
    }
    const res = kit.applyPrivacyMasks(document.body, getKitCustomPhrases());
    if (res.maskedCount > 0) {
      updateKitMaskStatus(`${res.maskedCount} masked`);
      notifyUser(`Masked ${res.maskedCount} sensitive item(s).`);
    } else {
      updateKitMaskStatus('No matches found');
      notifyUser('No sensitive text found on this page.');
    }
  };

  function renderPlanAttempts(activePlan) {
    const host = document.getElementById('cbtPlanAttempts');
    if (!host) return;
    if (!activePlan || !window.CoachKitPlayer || typeof window.CoachKitPlayer.loadAttempts !== 'function') {
      host.innerHTML = '';
      return;
    }
    const attempts = window.CoachKitPlayer
      .loadAttempts(typeof localStorage !== 'undefined' ? localStorage : null, APP_ID)
      .filter(a => a && a.planId === activePlan.id);
    if (attempts.length === 0) {
      host.innerHTML = '';
      return;
    }
    const rows = attempts.slice(0, 8).map(a => {
      const modeText = a.mode === 'assessment' ? 'Skill Check' : 'Guided Practice';
      const badgeCls = a.passed ? 'recorded' : 'skipped';
      const badgeText = a.passed ? 'Passed' : 'Needs Review';
      const when = a.completedAt ? new Date(a.completedAt).toLocaleString() : '';
      return `<div class="cbt-attempt-row">
        <div class="myui-row">
          <strong>${escHtml(modeText)}</strong>
          <span class="cbt-status-pill ${badgeCls}">${escHtml(badgeText)} &middot; ${a.scorePct}%</span>
          <span class="myui-muted" style="font-size:12px;">${fmtTime(a.totalDurationMs || 0)} &middot; ${a.wrongClicks || 0} miss(es) &middot; ${a.hintsUsed || 0} hint(s)</span>
        </div>
        <span class="myui-muted" style="font-size:11.5px;">${escHtml(when)}</span>
      </div>`;
    }).join('');
    host.innerHTML = `<div class="myui-card myui-stack"><strong>Recent Attempts</strong>${rows}</div>`;
  }

  function startPlanPlayback(mode) {
    if (!window.CoachKitPlayer || typeof window.CoachKitPlayer.start !== 'function') {
      notifyUser('Interactive player is still loading.');
      return;
    }
    const engine = getPlanEngine();
    const plan = engine ? engine.getActivePlan() : null;
    if (!plan) {
      notifyUser('Create or select a training plan first.');
      return;
    }
    const res = window.CoachKitPlayer.start(plan, {
      mode,
      appId: APP_ID,
      onComplete: () => renderPlanTab()
    });
    if (!res || !res.ok) {
      notifyUser(res?.error || 'Record at least one step before starting playback.');
      return;
    }
    const m = document.getElementById('modalCbtCoach');
    if (m) m.style.display = 'none';
  }

  function wirePlanHandlers() {
    const pane = document.getElementById('cbtPane-plan');
    if (!pane || pane.dataset.cbtPlanWired) return;
    pane.dataset.cbtPlanWired = '1';

    document.getElementById('btnCbtPlanPlayGuided')?.addEventListener('click', () => startPlanPlayback('guided'));
    document.getElementById('btnCbtPlanPlayTest')?.addEventListener('click', () => startPlanPlayback('assessment'));

    const exportKitItem = (key) => {
      const kit = window.CoachKitKit;
      const engine = getPlanEngine();
      const plan = engine ? engine.getActivePlan() : null;
      if (!kit || !plan) {
        notifyUser('Create or select a training plan first.');
        return;
      }
      const bundle = kit.buildDemoKitFiles(plan);
      const targets = key === 'all' ? bundle.files : bundle.files.filter(f => f.key === key);
      targets.forEach((f, idx) => {
        setTimeout(() => downloadTextFile(f.fileName, f.content, f.mimeType), idx * 140);
      });
      cbt.reviewedMixByPlan[plan.id] = bundle.mixFingerprint;
      updateKitCard(plan);
      notifyUser(key === 'all' ? `Exported Demo Kit (${targets.length} files).` : `Exported ${targets[0]?.fileName || 'file'}.`);
    };

    document.getElementById('btnCbtKitVtt')?.addEventListener('click', () => exportKitItem('vtt'));
    document.getElementById('btnCbtKitSrt')?.addEventListener('click', () => exportKitItem('srt'));
    document.getElementById('btnCbtKitGuide')?.addEventListener('click', () => exportKitItem('guideMarkdown'));
    document.getElementById('btnCbtKitBundle')?.addEventListener('click', () => exportKitItem('all'));

    document.getElementById('btnCbtKitScanMask')?.addEventListener('click', () => {
      const kit = window.CoachKitKit;
      if (!kit) return;
      kit.clearPrivacyMasks();
      const res = kit.applyPrivacyMasks(document.body, getKitCustomPhrases());
      updateKitMaskStatus(res.maskedCount > 0 ? `${res.maskedCount} masked` : 'No matches found');
      notifyUser(res.maskedCount > 0 ? `Masked ${res.maskedCount} sensitive item(s).` : 'No sensitive text found on this page.');
    });
    document.getElementById('btnCbtKitClearMask')?.addEventListener('click', () => {
      const kit = window.CoachKitKit;
      if (!kit) return;
      const cleared = kit.clearPrivacyMasks();
      updateKitMaskStatus('');
      notifyUser(`Cleared ${cleared} privacy mask(s).`);
    });

    document.getElementById('cbtPlanSelect')?.addEventListener('change', e => {
      const engine = getPlanEngine();
      if (!engine || !e.target.value) return;
      engine.setActivePlan(e.target.value);
      cbt.activeSegmentId = null;
      cbt.editingSegmentId = null;
      renderPlanTab();
    });

    document.getElementById('btnCbtPlanNew')?.addEventListener('click', () => {
      const engine = getPlanEngine();
      if (!engine) return;
      const tplId = document.getElementById('cbtPlanTemplateSelect')?.value || 'app-walkthrough';
      const tpl = engine.listTemplates().find(t => t.id === tplId);
      const customName = typeof prompt === 'function' ? prompt('Name for this training plan:', tpl ? tpl.name : 'New Plan') : (tpl ? tpl.name : 'New Plan');
      if (customName === null) return;
      engine.createPlanFromTemplate(tplId, customName);
      cbt.activeSegmentId = null;
      cbt.editingSegmentId = null;
      renderPlanTab();
      notifyUser('Created new training plan.');
    });

    document.getElementById('btnCbtPlanDelete')?.addEventListener('click', () => {
      const engine = getPlanEngine();
      const plan = engine ? engine.getActivePlan() : null;
      if (!engine || !plan) return;
      if (typeof confirm === 'function' && !confirm(`Delete plan "${plan.name}" and its saved takes?`)) return;
      engine.deletePlan(plan.id);
      cbt.activeSegmentId = null;
      cbt.editingSegmentId = null;
      renderPlanTab();
      notifyUser('Deleted training plan.');
    });

    document.getElementById('btnCbtPlanAddStep')?.addEventListener('click', () => {
      const engine = getPlanEngine();
      let plan = engine ? engine.getActivePlan() : null;
      if (!engine) return;
      if (!plan) plan = engine.createPlanFromTemplate('app-walkthrough', 'New Plan');
      const seg = engine.addSegment(plan.id, { title: `Step ${plan.segments.length + 1}` });
      if (seg) {
        cbt.editingSegmentId = seg.id;
        renderPlanTab();
      }
    });

    document.getElementById('btnCbtPlanCopyChapters')?.addEventListener('click', async () => {
      const engine = getPlanEngine();
      const plan = engine ? engine.getActivePlan() : null;
      if (!engine || !plan) return;
      const ch = engine.generateChapters(plan);
      if (!ch.text) {
        notifyUser('Record at least one step to generate chapter timestamps.');
        return;
      }
      let copied = false;
      if (navigator.clipboard && navigator.clipboard.writeText) {
        try { await navigator.clipboard.writeText(ch.text); copied = true; } catch {}
      }
      notifyUser(copied ? `Copied ${ch.rows.length} chapter(s).` : ch.text);
    });

    document.getElementById('btnCbtPlanExport')?.addEventListener('click', () => {
      const engine = getPlanEngine();
      const plan = engine ? engine.getActivePlan() : null;
      if (!engine || !plan) return;
      const json = engine.exportPlanJson(plan);
      const slug = plan.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'plan';
      downloadJsonFile(`${slug}.coachkit-plan.json`, json);
      notifyUser(`Exported ${slug}.coachkit-plan.json`);
    });

    const fileInput = document.getElementById('cbtPlanImportFile');
    document.getElementById('btnCbtPlanImport')?.addEventListener('click', () => {
      if (fileInput) { fileInput.value = ''; fileInput.click(); }
    });
    fileInput?.addEventListener('change', async () => {
      const engine = getPlanEngine();
      const file = fileInput.files && fileInput.files[0];
      if (!engine || !file) return;
      const text = await file.text();
      const res = engine.importPlanJson(text);
      if (!res.ok) {
        notifyUser(`Import failed: ${res.error}`);
        return;
      }
      cbt.activeSegmentId = null;
      cbt.editingSegmentId = null;
      renderPlanTab();
      notifyUser(`Imported plan "${res.plan.name}".`);
    });

    pane.addEventListener('change', ev => {
      const takeSel = ev.target.closest('[data-plan-take-select]');
      if (takeSel) {
        const engine = getPlanEngine();
        const plan = engine ? engine.getActivePlan() : null;
        if (engine && plan) {
          engine.selectTake(plan.id, takeSel.dataset.planTakeSelect, takeSel.value);
          renderPlanTab();
        }
      }
    });

    pane.addEventListener('click', ev => {
      const btn = ev.target.closest('[data-plan-action]');
      if (!btn) return;
      const action = btn.dataset.planAction;
      const segId = btn.dataset.segId;
      const engine = getPlanEngine();
      const plan = engine ? engine.getActivePlan() : null;
      if (action === 'disarm') {
        cbt.activeSegmentId = null;
        renderPlanTab();
        return;
      }
      if (!engine || !plan) return;
      const seg = plan.segments.find(s => s.id === segId);

      if (action === 'move-up') engine.moveSegment(plan.id, segId, -1);
      else if (action === 'move-down') engine.moveSegment(plan.id, segId, 1);
      else if (action === 'edit') cbt.editingSegmentId = segId;
      else if (action === 'cancel-edit') cbt.editingSegmentId = null;
      else if (action === 'save-edit') {
        const card = btn.closest('.cbt-plan-seg');
        if (card) {
          engine.updateSegment(plan.id, segId, {
            title: card.querySelector('[data-plan-field="title"]')?.value || '',
            route: card.querySelector('[data-plan-field="route"]')?.value || '',
            script: card.querySelector('[data-plan-field="script"]')?.value || '',
            notes: card.querySelector('[data-plan-field="notes"]')?.value || ''
          });
        }
        cbt.editingSegmentId = null;
      } else if (action === 'toggle-skip' && seg) {
        const nextStatus = (seg.status === 'skipped' || seg.status === 'excluded')
          ? (seg.activeTakeId ? 'recorded' : 'notRecorded')
          : 'skipped';
        engine.setSegmentStatus(plan.id, segId, nextStatus);
      } else if (action === 'delete-seg') {
        if (cbt.activeSegmentId === segId) cbt.activeSegmentId = null;
        engine.removeSegment(plan.id, segId);
      } else if (action === 'go' && seg && seg.route) {
        navigateToRoute(seg.route);
        return;
      } else if (action === 'record-video') {
        cbt.activeSegmentId = segId;
        cbtSetTab('recorder');
        window.cbtShareScreen();
        return;
      } else if (action === 'record-actions') {
        cbt.activeSegmentId = segId;
        if (seg && seg.route) navigateToRoute(seg.route);
        window.cbtToggleEventOnlyCapture(segId);
        return;
      } else if (action === 'download-events' && seg) {
        const take = seg.takes.find(t => t.id === btn.dataset.takeId);
        if (take && take.events) {
          const slug = seg.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'step';
          downloadJsonFile(`${slug}-events.json`, JSON.stringify(take.events, null, 2));
        }
        return;
      } else if (action === 'delete-take') {
        engine.deleteTake(plan.id, segId, btn.dataset.takeId);
      }
      renderPlanTab();
    });
  }

  window.cbtRenderPlanTab = renderPlanTab;

  function downloadTextFile(fileName, content, mimeType) {
    const blob = new Blob([content], { type: mimeType || 'text/plain' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function scheduleStatusLabel(status) {
    if (status === 'current') return 'Up to date';
    if (status === 'due-soon') return 'Due soon';
    if (status === 'overdue') return 'Overdue';
    return 'Not completed';
  }

  function renderTrainingTab() {
    const kpiHost = document.getElementById('cbtTrainingKpis');
    const schedHost = document.getElementById('cbtTrainingSchedule');
    const fricHost = document.getElementById('cbtTrainingFriction');
    const syncBtn = document.getElementById('btnCbtTrainingSync');
    if (!kpiHost || !schedHost || !fricHost) return;

    const tel = window.CoachKitTelemetry;
    const engine = getPlanEngine();
    const storage = typeof localStorage !== 'undefined' ? localStorage : null;
    const attempts = (window.CoachKitPlayer && typeof window.CoachKitPlayer.loadAttempts === 'function')
      ? window.CoachKitPlayer.loadAttempts(storage, APP_ID)
      : [];
    const plans = engine ? engine.listPlans() : [];

    if (!tel) {
      kpiHost.innerHTML = '';
      schedHost.innerHTML = '<div class="myui-card myui-muted">Training analytics are still loading.</div>';
      fricHost.innerHTML = '';
      return;
    }

    const schedules = plans.map(p => tel.computePlanSchedule(p, attempts));
    const currentCount = schedules.filter(s => s.status === 'current').length;
    const dueSoonCount = schedules.filter(s => s.status === 'due-soon').length;
    const overdueCount = schedules.filter(s => s.status === 'overdue').length;
    const analytics = tel.computePerformanceAnalytics(attempts);

    kpiHost.innerHTML = `
      <div class="cbt-kpi-card"><div class="cbt-kpi-val">${currentCount}</div><div class="cbt-kpi-label">Up to Date</div></div>
      <div class="cbt-kpi-card"><div class="cbt-kpi-val">${dueSoonCount}</div><div class="cbt-kpi-label">Due Soon</div></div>
      <div class="cbt-kpi-card"><div class="cbt-kpi-val">${overdueCount}</div><div class="cbt-kpi-label">Overdue</div></div>
      <div class="cbt-kpi-card"><div class="cbt-kpi-val">${analytics.passRatePct}%</div><div class="cbt-kpi-label">Pass Rate</div></div>
      <div class="cbt-kpi-card"><div class="cbt-kpi-val">${analytics.avgScorePct}%</div><div class="cbt-kpi-label">Avg Score</div></div>`;

    const endpoint = (window.CoachKitCbtConfig || {}).telemetryEndpoint || '';
    const pending = tel.getPendingQueue(storage, APP_ID);
    if (syncBtn) {
      syncBtn.style.display = (endpoint || pending.length > 0) ? 'inline-flex' : 'none';
      syncBtn.textContent = pending.length > 0 ? `Sync Now (${pending.length})` : 'Sync Now';
    }

    if (plans.length === 0) {
      schedHost.innerHTML = '<div class="myui-card myui-muted">Create a plan in the <strong>Plan</strong> tab to track periodic training schedules.</div>';
    } else {
      const freqOptions = [
        [0, 'One-time'],
        [30, 'Every 30 days'],
        [90, 'Every 90 days'],
        [180, 'Every 180 days'],
        [365, 'Yearly']
      ];
      schedHost.innerHTML = `<div class="myui-card myui-stack"><strong>Periodic Refresher Schedule</strong>${schedules.map(s => {
        const lastTxt = s.lastPassedAt ? `Last passed: ${new Date(s.lastPassedAt).toLocaleDateString()}` : 'Not passed yet';
        const dueTxt = s.nextDueAt ? ` · Next due: ${new Date(s.nextDueAt).toLocaleDateString()}` : '';
        const optsHtml = freqOptions.map(([val, lbl]) => `<option value="${val}" ${Number(s.recurrenceDays) === val ? 'selected' : ''}>${lbl}</option>`).join('');
        return `<div class="cbt-schedule-row">
          <div class="myui-stack" style="gap:2px; flex:1; min-width:180px;">
            <div class="myui-row">
              <strong>${escHtml(s.planName)}</strong>
              <span class="cbt-status-pill ${escHtml(s.status === 'current' ? 'recorded' : (s.status === 'not-completed' ? 'notRecorded' : s.status))}">${escHtml(scheduleStatusLabel(s.status))}</span>
            </div>
            <div class="myui-muted" style="font-size:12px;">${escHtml(lastTxt + dueTxt)} · Best: ${s.bestScorePct}% (${s.attemptCount} attempt(s))</div>
          </div>
          <div class="myui-row">
            <select class="myui-select" style="width:auto; min-width:140px;" data-training-recurrence="${escHtml(s.planId)}">${optsHtml}</select>
            <button type="button" class="myui-btn myui-btn-primary" data-training-start="${escHtml(s.planId)}">Start Skill Check</button>
          </div>
        </div>`;
      }).join('')}</div>`;
    }

    const hotspots = analytics.stepFriction.filter(h => h.frictionScore > 0).slice(0, 5);
    if (hotspots.length === 0) {
      fricHost.innerHTML = '<div class="myui-card myui-muted">No step friction hotspots yet. Complete a Guided Practice or Skill Check to see where learners need help.</div>';
    } else {
      fricHost.innerHTML = `<div class="myui-card myui-stack"><strong>Top Step Friction Hotspots</strong>${hotspots.map(h => `
        <div class="cbt-friction-row">
          <div><strong>${escHtml(h.segmentTitle || 'Step')}</strong>${h.label ? ` <span class="myui-muted">&middot; ${escHtml(h.label)}</span>` : ''}</div>
          <div class="myui-muted" style="font-size:12px;">${h.totalWrongClicks} miss(es) &middot; ${h.totalHintsUsed} hint(s) &middot; ${h.skipCount} skip(s) &middot; avg ${fmtTime(h.avgDurationMs)}</div>
        </div>`).join('')}</div>`;
    }
  }

  function wireTrainingHandlers() {
    const pane = document.getElementById('cbtPane-training');
    if (!pane || pane.dataset.cbtTrainingWired) return;
    pane.dataset.cbtTrainingWired = '1';

    document.getElementById('btnCbtTrainingExportCsv')?.addEventListener('click', () => {
      const tel = window.CoachKitTelemetry;
      const storage = typeof localStorage !== 'undefined' ? localStorage : null;
      const attempts = (window.CoachKitPlayer && typeof window.CoachKitPlayer.loadAttempts === 'function')
        ? window.CoachKitPlayer.loadAttempts(storage, APP_ID)
        : [];
      if (!tel) return;
      const csv = tel.formatPerformanceCsv(attempts);
      downloadTextFile(`${APP_ID}-training-attempts.csv`, csv, 'text/csv;charset=utf-8');
      notifyUser('Exported training performance CSV.');
    });

    document.getElementById('btnCbtTrainingExportJson')?.addEventListener('click', () => {
      const storage = typeof localStorage !== 'undefined' ? localStorage : null;
      const attempts = (window.CoachKitPlayer && typeof window.CoachKitPlayer.loadAttempts === 'function')
        ? window.CoachKitPlayer.loadAttempts(storage, APP_ID)
        : [];
      downloadJsonFile(`${APP_ID}-training-attempts.json`, JSON.stringify(attempts, null, 2));
      notifyUser('Exported training performance JSON.');
    });

    document.getElementById('btnCbtTrainingSync')?.addEventListener('click', async () => {
      const tel = window.CoachKitTelemetry;
      const storage = typeof localStorage !== 'undefined' ? localStorage : null;
      const endpoint = (window.CoachKitCbtConfig || {}).telemetryEndpoint || '';
      if (!tel) return;
      const res = await tel.syncPendingAttempts({ storage, appId: APP_ID, endpoint });
      renderTrainingTab();
      notifyUser(`Synced ${res.synced} attempt(s), ${res.remaining} pending.`);
    });

    document.getElementById('btnCbtTrainingClear')?.addEventListener('click', () => {
      const tel = window.CoachKitTelemetry;
      const storage = typeof localStorage !== 'undefined' ? localStorage : null;
      if (!tel) return;
      if (typeof confirm === 'function' && !confirm('Clear local training attempt history for this app?')) return;
      tel.clearAttempts(storage, APP_ID);
      renderTrainingTab();
      renderPlanTab();
      notifyUser('Local training history cleared.');
    });

    pane.addEventListener('change', ev => {
      const sel = ev.target.closest('[data-training-recurrence]');
      if (!sel) return;
      const engine = getPlanEngine();
      if (engine && typeof engine.updatePlan === 'function') {
        engine.updatePlan(sel.dataset.trainingRecurrence, { recurrenceDays: Number(sel.value) || 0 });
        renderTrainingTab();
      }
    });

    pane.addEventListener('click', ev => {
      const btn = ev.target.closest('[data-training-start]');
      if (!btn) return;
      const engine = getPlanEngine();
      if (!engine) return;
      engine.setActivePlan(btn.dataset.trainingStart);
      startPlanPlayback('assessment');
    });

    window.addEventListener('coachkit:attempt-completed', () => {
      renderTrainingTab();
    });
  }

  window.cbtRenderTrainingTab = renderTrainingTab;

  let _deckStore = null;
  let _lmsStore = null;
  function getDeckStore() {
    if (!_deckStore && window.CoachKitStudy && typeof window.CoachKitStudy.createDeckStore === 'function') {
      _deckStore = window.CoachKitStudy.createDeckStore(typeof localStorage !== 'undefined' ? localStorage : null, APP_ID);
    }
    return _deckStore;
  }
  function getLmsStore() {
    if (!_lmsStore && window.CoachKitStudy && typeof window.CoachKitStudy.createLmsProgressStore === 'function') {
      const user = (window.CoachKitCbtConfig || {}).currentUser || 'learner';
      _lmsStore = window.CoachKitStudy.createLmsProgressStore(typeof localStorage !== 'undefined' ? localStorage : null, APP_ID, user);
    }
    return _lmsStore;
  }

  function renderStudyTab() {
    const banner = document.getElementById('cbtStudyLmsBanner');
    const selDeck = document.getElementById('cbtStudyDeckSelect');
    const delBtn = document.getElementById('btnCbtStudyDeleteDeck');
    const expDeckBtn = document.getElementById('btnCbtStudyExportDeck');
    const stage = document.getElementById('cbtStudyStage');
    if (!banner || !selDeck || !stage) return;

    const study = window.CoachKitStudy;
    const deckStore = getDeckStore();
    const lmsStore = getLmsStore();
    if (!study || !deckStore || !lmsStore) {
      stage.innerHTML = '<div class="myui-card myui-muted">Study tools are still loading.</div>';
      return;
    }

    const prog = lmsStore.getProgress();
    const xpInfo = study.xpToNextRank(prog.totalXp);
    const nextText = xpInfo.next ? `${xpInfo.current} / ${xpInfo.needed} XP to ${xpInfo.next}` : `${xpInfo.current} XP · Top rank reached`;
    banner.innerHTML = `
      <div class="myui-between" style="flex-wrap:wrap;">
        <div class="myui-row">
          <span class="cbt-rank-badge">${escHtml(xpInfo.rank)}</span>
          <strong>${xpInfo.current} XP</strong>
          <span class="myui-muted">${prog.knowledgePoints} Knowledge Points &middot; ${(prog.completedTopicIds || []).length} topic(s) completed</span>
        </div>
        <span class="myui-muted" style="font-size:12px;">${escHtml(nextText)}</span>
      </div>
      <div class="cbt-xp-bar"><div class="cbt-xp-fill" style="width:${xpInfo.pct}%;"></div></div>`;

    const decks = deckStore.listDecks();
    if (decks.length === 0) {
      cbt.studyDeckId = null;
      selDeck.innerHTML = '<option value="">No decks yet</option>';
      selDeck.disabled = true;
      if (delBtn) delBtn.disabled = true;
      if (expDeckBtn) expDeckBtn.disabled = true;
      stage.innerHTML = `<div class="myui-card myui-muted">Click <strong>Generate from Plan</strong> to build flashcards from your active lesson plan, or <strong>Import Deck / Topic</strong> to load a Flashcards JSON or My LMS topic JSON file.</div>`;
      return;
    }

    selDeck.disabled = false;
    if (delBtn) delBtn.disabled = false;
    if (expDeckBtn) expDeckBtn.disabled = false;
    if (!cbt.studyDeckId || !decks.some(d => d.id === cbt.studyDeckId)) {
      cbt.studyDeckId = decks[0].id;
      cbt.studyCardIndex = 0;
      cbt.studyFlipped = false;
      cbt.studyHintOpen = false;
      cbt.studySessionDone = false;
    }

    selDeck.innerHTML = decks.map(d => `<option value="${escHtml(d.id)}" ${d.id === cbt.studyDeckId ? 'selected' : ''}>${escHtml(d.deckName)} (${(d.cards || []).length} cards)</option>`).join('');

    const deck = decks.find(d => d.id === cbt.studyDeckId);
    const cards = Array.isArray(deck?.cards) ? deck.cards : [];
    const reviews = deckStore.getReviews();
    const dueCards = study.getDueCards(deck, reviews);

    if (cards.length === 0) {
      stage.innerHTML = '<div class="myui-card myui-muted">This deck has no cards.</div>';
      return;
    }

    if (cbt.studySessionDone) {
      stage.innerHTML = `<div class="cbt-flashcard" style="text-align:center;">
        <div class="cbt-flashcard-q">Deck complete!</div>
        <div class="myui-muted">Earned <strong>+${cbt.studyLastXp} XP</strong> toward your ${escHtml(xpInfo.rank)} rank. ${dueCards.length} card(s) due right now.</div>
        <div class="myui-row" style="justify-content:center; margin-top:6px;">
          <button type="button" class="myui-btn myui-btn-primary" data-study-action="restart">Study Again</button>
        </div>
      </div>`;
      return;
    }

    const idx = Math.max(0, Math.min(cbt.studyCardIndex, cards.length - 1));
    const card = cards[idx];
    const diff = card.difficulty || 'Easy';

    stage.innerHTML = `<div class="cbt-flashcard">
      <div class="myui-between" style="flex-wrap:wrap;">
        <div class="myui-row">
          <span class="myui-muted" style="font-size:12px;">Card ${idx + 1} of ${cards.length}</span>
          <span class="cbt-diff-pill ${escHtml(diff)}">${escHtml(diff)}</span>
        </div>
        <span class="myui-muted" style="font-size:12px;">${dueCards.length} due for review</span>
      </div>
      <div class="cbt-flashcard-q">${escHtml(card.question)}</div>
      ${cbt.studyHintOpen && card.hint ? `<div class="cbt-cue-banner"><strong>Hint:</strong> ${escHtml(card.hint)}</div>` : ''}
      ${cbt.studyFlipped ? `<div class="cbt-flashcard-a">${escHtml(card.answer)}</div>` : ''}
      <div class="myui-row" style="justify-content:space-between; flex-wrap:wrap;">
        <div class="myui-row">
          ${card.hint ? `<button type="button" class="myui-btn" data-study-action="hint">${cbt.studyHintOpen ? 'Hide Hint' : 'Show Hint'}</button>` : ''}
          <button type="button" class="myui-btn myui-btn-primary" data-study-action="flip">${cbt.studyFlipped ? 'Show Question' : 'Flip Card'}</button>
        </div>
        ${cbt.studyFlipped ? `<div class="myui-row">
          <button type="button" class="myui-btn" data-study-rate="again" data-card-id="${escHtml(card.id)}">Again</button>
          <button type="button" class="myui-btn" data-study-rate="good" data-card-id="${escHtml(card.id)}">Good</button>
          <button type="button" class="myui-btn myui-btn-primary" data-study-rate="easy" data-card-id="${escHtml(card.id)}">Easy</button>
        </div>` : ''}
      </div>
    </div>`;
  }

  function wireStudyHandlers() {
    const pane = document.getElementById('cbtPane-study');
    if (!pane || pane.dataset.cbtStudyWired) return;
    pane.dataset.cbtStudyWired = '1';

    document.getElementById('cbtStudyDeckSelect')?.addEventListener('change', e => {
      cbt.studyDeckId = e.target.value || null;
      cbt.studyCardIndex = 0;
      cbt.studyFlipped = false;
      cbt.studyHintOpen = false;
      cbt.studySessionDone = false;
      renderStudyTab();
    });

    document.getElementById('btnCbtStudyFromPlan')?.addEventListener('click', () => {
      const study = window.CoachKitStudy;
      const deckStore = getDeckStore();
      const engine = getPlanEngine();
      const plan = engine ? engine.getActivePlan() : null;
      if (!study || !deckStore || !plan) {
        notifyUser('Create or select a plan in the Plan tab first.');
        return;
      }
      const storage = typeof localStorage !== 'undefined' ? localStorage : null;
      const attempts = (window.CoachKitPlayer && typeof window.CoachKitPlayer.loadAttempts === 'function')
        ? window.CoachKitPlayer.loadAttempts(storage, APP_ID)
        : [];
      const friction = (window.CoachKitTelemetry && typeof window.CoachKitTelemetry.computePerformanceAnalytics === 'function')
        ? window.CoachKitTelemetry.computePerformanceAnalytics(attempts, plan.id).stepFriction
        : [];
      const deck = study.generateDeckFromPlan(plan, friction);
      deckStore.saveDeck(deck);
      cbt.studyDeckId = deck.id;
      cbt.studyCardIndex = 0;
      cbt.studyFlipped = false;
      cbt.studyHintOpen = false;
      cbt.studySessionDone = false;
      renderStudyTab();
      notifyUser(`Generated "${deck.deckName}" (${deck.cards.length} cards).`);
    });

    document.getElementById('btnCbtStudyDeleteDeck')?.addEventListener('click', () => {
      const deckStore = getDeckStore();
      if (!deckStore || !cbt.studyDeckId) return;
      deckStore.deleteDeck(cbt.studyDeckId);
      cbt.studyDeckId = null;
      renderStudyTab();
      notifyUser('Deleted flashcard deck.');
    });

    document.getElementById('btnCbtStudyExportDeck')?.addEventListener('click', () => {
      const study = window.CoachKitStudy;
      const deckStore = getDeckStore();
      const deck = deckStore && cbt.studyDeckId ? deckStore.getDeck(cbt.studyDeckId) : null;
      if (!study || !deck) return;
      const slug = deck.deckName.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'deck';
      downloadJsonFile(`${slug}.json`, study.exportDeckJson(deck));
      notifyUser(`Exported ${slug}.json`);
    });

    document.getElementById('btnCbtStudyExportLms')?.addEventListener('click', () => {
      const study = window.CoachKitStudy;
      const engine = getPlanEngine();
      const plan = engine ? engine.getActivePlan() : null;
      if (!study || !plan) {
        notifyUser('Create or select a plan in the Plan tab first.');
        return;
      }
      const topic = study.exportPlanAsLmsTopic(plan);
      const slug = plan.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'topic';
      downloadJsonFile(`${slug}-lms-topic.json`, JSON.stringify(topic, null, 2));
      notifyUser(`Exported ${slug}-lms-topic.json`);
    });

    const fileInput = document.getElementById('cbtStudyImportFile');
    document.getElementById('btnCbtStudyImport')?.addEventListener('click', () => {
      if (fileInput) { fileInput.value = ''; fileInput.click(); }
    });
    fileInput?.addEventListener('change', async () => {
      const study = window.CoachKitStudy;
      const deckStore = getDeckStore();
      const file = fileInput.files && fileInput.files[0];
      if (!study || !deckStore || !file) return;
      const text = await file.text();
      let res = study.validateDeckJson(text);
      if (!res.ok) {
        res = study.importLmsTopicToDeck(text);
      }
      if (!res.ok) {
        notifyUser(`Import failed: ${res.error}`);
        return;
      }
      deckStore.saveDeck(res.deck);
      cbt.studyDeckId = res.deck.id;
      cbt.studyCardIndex = 0;
      cbt.studyFlipped = false;
      cbt.studyHintOpen = false;
      cbt.studySessionDone = false;
      renderStudyTab();
      notifyUser(`Imported "${res.deck.deckName}" (${res.deck.cards.length} cards).`);
    });

    pane.addEventListener('click', ev => {
      const actBtn = ev.target.closest('[data-study-action]');
      if (actBtn) {
        const act = actBtn.dataset.studyAction;
        if (act === 'flip') cbt.studyFlipped = !cbt.studyFlipped;
        else if (act === 'hint') cbt.studyHintOpen = !cbt.studyHintOpen;
        else if (act === 'restart') {
          cbt.studyCardIndex = 0;
          cbt.studyFlipped = false;
          cbt.studyHintOpen = false;
          cbt.studySessionDone = false;
        }
        renderStudyTab();
        return;
      }

      const rateBtn = ev.target.closest('[data-study-rate]');
      if (rateBtn) {
        const study = window.CoachKitStudy;
        const deckStore = getDeckStore();
        const lmsStore = getLmsStore();
        const deck = deckStore && cbt.studyDeckId ? deckStore.getDeck(cbt.studyDeckId) : null;
        if (!study || !deckStore || !lmsStore || !deck) return;
        deckStore.reviewCard(rateBtn.dataset.cardId, rateBtn.dataset.studyRate);
        const cards = deck.cards || [];
        if (cbt.studyCardIndex + 1 >= cards.length) {
          const curProg = lmsStore.getProgress();
          const beforeXp = curProg.totalXp;
          const nextProg = study.awardStudyXp(curProg, { topicId: deck.id, minutesStudied: 2, baseXp: 30 });
          lmsStore.saveProgress(nextProg);
          cbt.studyLastXp = nextProg.totalXp - beforeXp;
          cbt.studySessionDone = true;
        } else {
          cbt.studyCardIndex += 1;
        }
        cbt.studyFlipped = false;
        cbt.studyHintOpen = false;
        renderStudyTab();
      }
    });

    window.addEventListener('coachkit:attempt-completed', () => {
      renderStudyTab();
    });
  }

  window.cbtRenderStudyTab = renderStudyTab;

  // Used by an app's own top-bar button: what the recorder is doing now, and a way to throw the take away (optionally starting again).
  window.cbtGetPhase = function() { return { phase: cbt.phase, paused: !!cbt.paused, configured: !!cbt.settings.configured, sharing: hasLiveShare() }; };
  window.cbtDiscardRecording = function(startAgain) {
    if (!cbt.recorder || cbt.recorder.state === 'inactive') return;
    cbt.discardNext = true; cbt.restartAfterDiscard = !!startAgain;
    window.cbtStopRecording();
  };

  window.cbtMinimizeToHud = function() {
    cbt.hudPinned = true;
    cbt.hudHidden = false;
    const m = document.getElementById('modalCbtCoach');
    if (m) m.style.display = 'none';
    renderUI();
  };

  window.cbtToggleHudCollapse = function() {
    cbt.hudCollapsed = !cbt.hudCollapsed;
    renderUI();
  };

  window.cbtHideHud = function() {
    cbt.hudHidden = true;
    cbt.hudPinned = false;
    renderUI();
  };

  window.cbtOnModalClosed = function() {
    if (cbt.micTest) cbtToggleMicTest();
    renderUI();
  };

  window.cbtDetectMicrophones = async function() {
    const sel = document.getElementById('cbtOptMicDevice');
    if (!sel || !navigator.mediaDevices?.enumerateDevices) return;
    try {
      const probe = await navigator.mediaDevices.getUserMedia({ audio: true });
      probe.getTracks().forEach(t => t.stop());
    } catch { /* user may have blocked or no mic; still enumerate */ }
    const devs = await navigator.mediaDevices.enumerateDevices();
    const mics = devs.filter(d => d.kind === 'audioinput');
    const current = cbt.settings.micDeviceId || '';
    sel.innerHTML = '<option value="">Default microphone</option>' +
      mics.map((m, i) => `<option value="${escHtml(m.deviceId)}">${escHtml(m.label || `Microphone ${i + 1}`)}</option>`).join('');
    sel.value = current;
  };

  window.cbtToggleMicTest = async function() {
    const btn = document.getElementById('btnCbtMicTest');
    const status = document.getElementById('cbtMicTestStatus');
    const fill = document.getElementById('cbtMicMeterFill');
    if (cbt.micTest) {
      cancelAnimationFrame(cbt.micTest.raf);
      cbt.micTest.stream.getTracks().forEach(t => t.stop());
      cbt.micTest.ctx.close().catch(() => {});
      cbt.micTest = null;
      if (fill) fill.style.width = '0%';
      if (btn) btn.textContent = 'Test Microphone';
      if (status) status.textContent = 'Idle';
      return;
    }

    readSettingsFromForm();
    const s = cbt.settings;
    try {
      const audioC = {
        echoCancellation: !!s.echoCancellation,
        noiseSuppression: !!s.noiseSuppression,
        autoGainControl: !!s.autoGainControl
      };
      if (s.micDeviceId) audioC.deviceId = { exact: s.micDeviceId };
      const stream = await navigator.mediaDevices.getUserMedia({ audio: audioC });
      const ctx = new AudioContext();
      await ctx.resume();
      const src = ctx.createMediaStreamSource(stream);
      const gain = ctx.createGain();
      gain.gain.value = (s.micGainPercent ?? 100) / 100;
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      src.connect(gain).connect(analyser);

      const data = new Uint8Array(analyser.frequencyBinCount);
      const tick = () => {
        if (!cbt.micTest) return;
        analyser.getByteTimeDomainData(data);
        let peak = 0;
        for (let i = 0; i < data.length; i++) {
          const v = Math.abs(data[i] - 128) / 128;
          if (v > peak) peak = v;
        }
        const pct = Math.min(100, Math.round(peak * 180));
        if (fill) fill.style.width = `${pct}%`;
        cbt.micTest.raf = requestAnimationFrame(tick);
      };
      cbt.micTest = { stream, ctx, raf: requestAnimationFrame(tick) };
      if (btn) btn.textContent = 'Stop Test';
      if (status) status.textContent = 'Listening…';
    } catch (err) {
      if (status) status.textContent = `Mic error: ${err.message || err.name}`;
    }
  };

  window.copyCbtCoachingScript = async function() {
    const text = cbt.settings.coachingScript || document.getElementById('cbtCoachingScript')?.value || DEFAULT_SCRIPT;
    let copied = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(text);
        copied = true;
      } catch {}
    }
    if (!copied) {
      const tmp = document.createElement('textarea');
      tmp.value = text;
      tmp.style.cssText = 'position:fixed;left:-9999px;top:0;';
      document.body.appendChild(tmp);
      tmp.select();
      try { copied = document.execCommand('copy'); } catch {}
      tmp.remove();
    }
    if (typeof showToast === 'function') {
      showToast(copied ? 'CBT coaching script copied to clipboard.' : 'Could not access clipboard.');
    }
  };

  window.onTopCbtClick = function() {
    if (!cbt.settings.configured) {
      openCbtCoachModal('options');
      return;
    }
    if (cbt.phase === 'recording') {
      cbtTogglePause();
      return;
    }
    if (cbt.phase === 'ready') {
      if (hasLiveShare()) {
        cbtStartRecordingFlow();
        return;
      }
      releaseCapture();
      cbt.phase = 'idle';
    }
    // Still sharing from the last recording: record again straight away, nothing to choose.
    if (cbt.phase === 'complete' && hasLiveShare()) {
      cbtStartRecordingFlow();
      return;
    }
    if (cbt.settings.autoStart) {
      cbtShareScreen();
    } else {
      openCbtCoachModal('recorder');
    }
  };

  window.openCbtCoachModal = function(initialTab = null, skipAutoStart = false) {
    if (typeof closeModals === 'function') closeModals();
    cbt.hudPinned = false;
    cbt.plan = parseCoachingPlan(cbt.settings.coachingScript);
    populateFormFromSettings();
    const m = document.getElementById('modalCbtCoach');
    if (m) m.style.display = 'flex';
    const tab = initialTab || (!cbt.settings.configured ? 'options' : 'recorder');
    cbtSetTab(tab);
    renderUI();
    if (!skipAutoStart && tab === 'recorder' && cbt.settings.configured && cbt.settings.autoStart && (cbt.phase === 'idle' || cbt.phase === 'complete')) {
      cbtShareScreen();
    }
  };

  function formatHotkeyEvent(e) {
    const key = e.key;
    if (['Control', 'Shift', 'Alt', 'Meta'].includes(key)) return null;
    const parts = [];
    if (e.ctrlKey) parts.push('Ctrl');
    if (e.altKey) parts.push('Alt');
    if (e.shiftKey) parts.push('Shift');
    let main = '';
    if (e.code && e.code.startsWith('Key')) main = e.code.slice(3).toUpperCase();
    else if (e.code && e.code.startsWith('Digit')) main = e.code.slice(5);
    else main = key.length === 1 ? key.toUpperCase() : key;
    parts.push(main);
    return parts.join('+');
  }

  function matchesHotkey(e, combo) {
    if (!combo) return false;
    const parts = combo.split('+').map(p => p.trim().toLowerCase()).filter(Boolean);
    if (parts.length === 0) return false;
    const needCtrl = parts.includes('ctrl') || parts.includes('control');
    const needAlt = parts.includes('alt');
    const needShift = parts.includes('shift');
    const main = parts.find(p => !['ctrl', 'control', 'alt', 'shift'].includes(p));
    if (!main) return false;
    if (!!e.ctrlKey !== needCtrl || !!e.altKey !== needAlt || !!e.shiftKey !== needShift) return false;
    const codeKey = e.code?.startsWith('Key') ? e.code.slice(3).toLowerCase()
      : e.code?.startsWith('Digit') ? e.code.slice(5).toLowerCase()
      : (e.code || '').toLowerCase();
    const eventKey = (e.key || '').toLowerCase();
    return eventKey === main || codeKey === main;
  }

  window.cbtCaptureHotkey = function(kind) {
    cbt.bindingHotkey = kind;
    const btnId = kind === 'toggle' ? 'btnBindToggleHotkey' : 'btnBindPauseHotkey';
    const btn = document.getElementById(btnId);
    if (btn) btn.textContent = 'Press key…';
  };

  function handleCbtKeydown(e) {
    if (cbt.bindingHotkey) {
      e.preventDefault();
      e.stopPropagation();
      if (e.key === 'Escape') {
        cbt.bindingHotkey = null;
        populateFormFromSettings();
        return;
      }
      const combo = formatHotkeyEvent(e);
      if (!combo) return;
      if (cbt.bindingHotkey === 'toggle') cbt.settings.toggleHotkey = combo;
      else cbt.settings.pauseHotkey = combo;
      cbt.bindingHotkey = null;
      const b1 = document.getElementById('btnBindToggleHotkey');
      const b2 = document.getElementById('btnBindPauseHotkey');
      if (b1) b1.textContent = 'Set';
      if (b2) b2.textContent = 'Set';
      populateFormFromSettings();
      cbtSaveSettings(true);
      return;
    }

    if (!cbt.settings.hotkeysEnabled) return;
    const tag = (e.target?.tagName || '').toUpperCase();
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;

    if (matchesHotkey(e, cbt.settings.toggleHotkey || 'Alt+Shift+R')) {
      e.preventDefault();
      if (cbt.phase === 'recording') cbtStopRecording();
      else if (cbt.eventCaptureOnly) window.cbtToggleEventOnlyCapture();
      else if ((cbt.phase === 'ready' || cbt.phase === 'complete') && hasLiveShare()) cbtStartRecordingFlow();
      else if (cbt.phase === 'countdown') cbtCancelCountdown();
      else cbtShareScreen();
    } else if (matchesHotkey(e, cbt.settings.pauseHotkey || 'Alt+Shift+P')) {
      e.preventDefault();
      if (cbt.phase === 'recording') cbtTogglePause();
    } else if (!e.ctrlKey && !e.altKey && !e.metaKey && (e.key === 'm' || e.key === 'M')) {
      if (cbt.phase === 'recording' || cbt.eventCaptureOnly) {
        e.preventDefault();
        window.cbtMarkMoment();
      }
    }
  }

  document.addEventListener('keydown', handleCbtKeydown);

  // Auto-persist every Audio and Options input/change immediately to localStorage
  function wireAutoPersist() {
    ['cbtPane-audio', 'cbtPane-options'].forEach(paneId => {
      const pane = document.getElementById(paneId);
      if (!pane || pane.dataset.cbtWired) return;
      pane.dataset.cbtWired = '1';
      const persist = () => cbtSaveSettings(false);
      pane.addEventListener('change', persist);
      pane.addEventListener('input', persist);
    });
    const srcSel = document.getElementById('cbtOptCaptureSource');
    if (srcSel && !srcSel.dataset.cbtWired) {
      srcSel.dataset.cbtWired = '1';
      srcSel.addEventListener('change', () => cbtSaveSettings(false));
    }

    watchTopButton();

    // Make #cbtFloatingHud draggable anywhere (including screen edges)
    const hud = document.getElementById('cbtFloatingHud');
    const handle = document.getElementById('cbtHudDragHandle');
    if (hud && handle && !handle.dataset.cbtWired) {
      handle.dataset.cbtWired = '1';
      let drag = null;
      handle.addEventListener('pointerdown', e => {
        if (e.target.closest('button')) return;
        const rect = hud.getBoundingClientRect();
        drag = { dx: e.clientX - rect.left, dy: e.clientY - rect.top };
        hud.style.right = 'auto';
        hud.style.bottom = 'auto';
        hud.style.left = `${rect.left}px`;
        hud.style.top = `${rect.top}px`;
        handle.setPointerCapture(e.pointerId);
      });
      handle.addEventListener('pointermove', e => {
        if (!drag) return;
        hud.style.left = `${e.clientX - drag.dx}px`;
        hud.style.top = `${e.clientY - drag.dy}px`;
      });
      const endDrag = () => { drag = null; };
      handle.addEventListener('pointerup', endDrag);
      handle.addEventListener('pointercancel', endDrag);
    }

    wirePlanHandlers();
    wireTrainingHandlers();
    wireStudyHandlers();
    populateFormFromSettings();
    renderPlanTab();
    renderTrainingTab();
    renderStudyTab();
    renderUI();
  }

  // The header button may be drawn after this script has run (Blazor, React) or drawn again later, showing its
  // first-visit text. Each new button is brought up to date and then followed for show/hide.
  function watchTopButton() {
    if (typeof MutationObserver === 'undefined' || !document.body) return;
    const adopt = () => {
      const topBtn = document.getElementById('btnTopCbt');
      if (!topBtn || topBtn.dataset.cbtWired) return;
      topBtn.dataset.cbtWired = '1';
      new MutationObserver(() => updateTopButtonAndHud(getActiveCue()))
        .observe(topBtn, { attributes: true, attributeFilter: ['style'] });
      updateTopButtonAndHud(getActiveCue());
    };
    if (!document.body.dataset.cbtWatching) {
      document.body.dataset.cbtWatching = '1';
      new MutationObserver(adopt).observe(document.body, { childList: true, subtree: true });
    }
    adopt();
  }

  window.cbtWireModalDom = wireAutoPersist;

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', wireAutoPersist);
  } else {
    wireAutoPersist();
  }

  // Initialize plan on load
  cbt.plan = parseCoachingPlan(cbt.settings.coachingScript);
})();

