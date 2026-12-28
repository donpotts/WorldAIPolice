// CoachKit CBT v2.0.0 Loader — zero-config drop-in loader with auto base-URL detection and versioned cache-busting.
// Works identically from /coachkit/, /_content/Ask2App.CoachKit.Cbt/, or any CDN path.
(async () => {
  const VERSION = '2.5.0-beta.1';
  window.CoachKitCbtVersion = VERSION;

  if (document.getElementById('modalCbtCoach')) return;

  const current = document.currentScript;
  let BASE = 'coachkit/';
  if (current && current.src) {
    BASE = current.src.replace(/cbt-loader\.js(\?.*)?$/i, '');
  }
  window.CoachKitCbtBaseUrl = BASE;

  // Allow zero-JS configuration via data-* attributes on the <script> tag when window.CoachKitCbtConfig is omitted.
  if (!window.CoachKitCbtConfig && current) {
    const appId = current.dataset.appId;
    const appName = current.dataset.appName;
    if (appId || appName) {
      window.CoachKitCbtConfig = {
        appId: appId || 'app',
        appName: appName || 'App',
        defaultCaptureSource: current.dataset.captureSource || 'this-app',
        coachingScript: []
      };
    }
  }

  try {
    const response = await fetch(`${BASE}cbt-ui.html?v=${VERSION}`, { cache: 'no-cache' });
    if (!response.ok) throw new Error('The recorder dialog could not be loaded (' + response.status + ').');
    document.body.insertAdjacentHTML('beforeend', await response.text());

    if (!document.getElementById('cbtMainCss')) {
      const cbtCss = document.createElement('link');
      cbtCss.id = 'cbtMainCss';
      cbtCss.rel = 'stylesheet';
      cbtCss.href = `${BASE}coachkit-cbt.css?v=${VERSION}`;
      document.head.appendChild(cbtCss);
    }
    if (!document.getElementById('cbtOverlayCss')) {
      const ovCss = document.createElement('link');
      ovCss.id = 'cbtOverlayCss';
      ovCss.rel = 'stylesheet';
      ovCss.href = `${BASE}coachkit-overlay.css?v=${VERSION}`;
      document.head.appendChild(ovCss);
    }

    const planScript = document.createElement('script');
    planScript.src = `${BASE}coachkit-plan.js?v=${VERSION}`;
    const loadRecorder = () => {
      const script = document.createElement('script');
      script.src = `${BASE}coachkit-cbt.js?v=${VERSION}`;
      script.onload = wire;
      document.body.appendChild(script);
    };
    const loadStudy = () => {
      const studyScript = document.createElement('script');
      studyScript.src = `${BASE}coachkit-study.js?v=${VERSION}`;
      studyScript.onload = loadRecorder;
      studyScript.onerror = loadRecorder;
      document.body.appendChild(studyScript);
    };
    const loadKit = () => {
      const kitScript = document.createElement('script');
      kitScript.src = `${BASE}coachkit-kit.js?v=${VERSION}`;
      kitScript.onload = loadStudy;
      kitScript.onerror = loadStudy;
      document.body.appendChild(kitScript);
    };
    const loadTelemetry = () => {
      const telScript = document.createElement('script');
      telScript.src = `${BASE}coachkit-telemetry.js?v=${VERSION}`;
      telScript.onload = loadKit;
      telScript.onerror = loadKit;
      document.body.appendChild(telScript);
    };
    const loadPlayer = () => {
      const playerScript = document.createElement('script');
      playerScript.src = `${BASE}coachkit-player.js?v=${VERSION}`;
      playerScript.onload = loadTelemetry;
      playerScript.onerror = loadTelemetry;
      document.body.appendChild(playerScript);
    };
    planScript.onload = loadPlayer;
    planScript.onerror = loadPlayer;
    document.body.appendChild(planScript);

    if (!window.CoachKitOverlay) {
      const ovJs = document.createElement('script');
      ovJs.src = `${BASE}coachkit-overlay.js?v=${VERSION}`;
      document.body.appendChild(ovJs);
    }
  } catch (error) {
    console.error('CBT recorder:', error);
  }

  function wire() {
    window.closeModals = function () {
      const m = document.getElementById('modalCbtCoach');
      if (m) m.style.display = 'none';
    };
    const verEl = document.getElementById('cbtVersionBadge');
    if (verEl) verEl.textContent = `CoachKit CBT v${VERSION}`;

    const call = (name, ...args) => () => {
      const f = window[name];
      if (typeof f === 'function') f(...args);
    };
    const buttons = {
      btnCbtMinimize: call('cbtMinimizeToHud'), btnCbtClose: call('closeModals'),
      'cbtTab-recorder': call('cbtSetTab', 'recorder'), 'cbtTab-plan': call('cbtSetTab', 'plan'), 'cbtTab-training': call('cbtSetTab', 'training'), 'cbtTab-study': call('cbtSetTab', 'study'), 'cbtTab-audio': call('cbtSetTab', 'audio'), 'cbtTab-options': call('cbtSetTab', 'options'),
      btnCbtShare: call('cbtShareScreen'), btnCbtRecord: call('cbtStartRecordingFlow'), btnCbtPause: call('cbtTogglePause'), btnCbtStop: call('cbtStopRecording'),
      btnCbtChange: call('cbtShareScreen'), btnCbtStopShare: call('cbtCancelShare'), btnCbtCancelCount: call('cbtCancelCountdown'), btnCbtPopout: call('cbtOpenPopoutControls'),
      btnCbtMarkMoment: call('cbtMarkMoment'), btnCbtEventCapture: call('cbtToggleEventOnlyCapture'), btnCbtPrivacyShield: call('cbtTogglePrivacyShield'),
      btnCbtJumpAudio: call('cbtSetTab', 'audio'), btnCbtJumpOptions: call('cbtSetTab', 'options'), btnCbtCopyScript: call('copyCbtCoachingScript'),
      btnCbtDetectMic: call('cbtDetectMicrophones'), btnCbtMicTest: call('cbtToggleMicTest'), btnCbtResetAudio: call('cbtResetAudio'), btnCbtSaveAudio: () => window.cbtSaveSettings && window.cbtSaveSettings(true),
      btnBindToggleHotkey: call('cbtCaptureHotkey', 'toggle'), btnBindPauseHotkey: call('cbtCaptureHotkey', 'pause'),
      btnCbtResetScript: call('cbtResetDefaultScript'), btnCbtResetAll: call('cbtResetDefaults'), btnCbtSaveOptions: () => window.cbtSaveSettings && window.cbtSaveSettings(true),
      btnCbtSaveReady: call('cbtMarkReadyAndClose'), btnCbtHudOpen: call('openCbtCoachModal', null, true), btnCbtHudHide: call('cbtHideHud'),
      btnCbtHudShare: call('cbtShareScreen'), btnCbtHudRecord: call('cbtStartRecordingFlow'), btnCbtHudPause: call('cbtTogglePause'), btnCbtHudStop: call('cbtStopRecording'),
      btnCbtHudMoment: call('cbtMarkMoment'),
    };
    for (const [id, handler] of Object.entries(buttons)) {
      document.getElementById(id)?.addEventListener('click', handler);
    }
    if (typeof window.cbtWireModalDom === 'function') window.cbtWireModalDom();
    document.addEventListener('keydown', (e) => {
      const m = document.getElementById('modalCbtCoach');
      if (e.key === 'Escape' && m && getComputedStyle(m).display !== 'none' && !document.querySelector('.cbt-capturing')) window.closeModals();
    });
  }
})();
