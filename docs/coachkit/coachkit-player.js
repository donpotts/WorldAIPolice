// CoachKit CBT Interactive Walkthrough Player.
// Replays recorded lesson plans in Guided Practice or Skill Check mode,
// validates live DOM actions, tracks per-step timing/misses/hints,
// and persists attempt summaries locally.
// Zero external dependencies. Runs identically in browser or Node tests.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CoachKitPlayer = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, () => {
  const MAX_ATTEMPTS = 50;
  const IGNORED_SELECTORS = [
    '#cbtPlayerOverlay',
    '#modalCbtCoach',
    '#cbtFloatingHud',
    '#ckOvRoot',
    '[data-coachkit-ignore]'
  ];

  function makeId(prefix = 'att') {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function nowIso() {
    return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  function defaultNowMs() {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  function normalizeRoute(route) {
    const raw = String(route || '').trim();
    if (!raw) return '';
    if (raw.startsWith('/')) return raw.replace(/\/+$/, '') || '/';
    return `/${raw}`.replace(/\/+$/, '') || '/';
  }

  function normalizeLabel(label) {
    return String(label || '').replace(/\s+/g, ' ').trim().toLowerCase();
  }

  function currentRoute() {
    if (typeof window === 'undefined' || !window.location) return '/';
    return normalizeRoute((window.location.pathname || '/') + (window.location.hash || ''));
  }

  function fmtTime(ms) {
    const totalSec = Math.max(0, Math.floor((Number(ms) || 0) / 1000));
    const m = Math.floor(totalSec / 60);
    const s = totalSec % 60;
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function escHtml(s) {
    return String(s ?? '').replace(/[&<>"']/g, ch => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  function buildPlayableSteps(plan) {
    const steps = [];
    if (!plan || !Array.isArray(plan.segments)) return steps;

    for (const seg of plan.segments) {
      if (!seg || seg.status !== 'recorded' || !seg.activeTakeId) continue;
      const takes = Array.isArray(seg.takes) ? seg.takes : [];
      const take = takes.find(t => t && t.id === seg.activeTakeId);
      if (!take) continue;

      const rawActions = Array.isArray(take.events?.actions) ? take.events.actions : [];
      if (rawActions.length === 0) {
        steps.push({
          stepIndex: steps.length,
          segmentId: seg.id,
          segmentTitle: seg.title || 'Untitled step',
          script: seg.script || '',
          route: seg.route || take.events?.capture?.startRoute || '',
          actionKind: 'acknowledge',
          selector: '',
          label: 'Continue',
          tag: '',
          expectedValueSummary: '',
          strictValue: false,
          x: 0,
          y: 0,
          takeId: take.id
        });
        continue;
      }

      for (let i = 0; i < rawActions.length; i++) {
        const action = rawActions[i];
        if (!action || typeof action !== 'object') continue;
        const actionRoute = action.route || seg.route || '';

        // Collapse a navigate action when the very next action in the same take is already on that route.
        if (action.kind === 'navigate' && i + 1 < rawActions.length) {
          const next = rawActions[i + 1];
          const nextRoute = next?.route || seg.route || '';
          if (normalizeRoute(actionRoute) && normalizeRoute(actionRoute) === normalizeRoute(nextRoute)) {
            continue;
          }
        }

        steps.push({
          stepIndex: steps.length,
          segmentId: seg.id,
          segmentTitle: seg.title || 'Untitled step',
          script: seg.script || '',
          route: actionRoute,
          actionKind: action.kind || 'click',
          selector: action.selector || '',
          label: action.label || '',
          tag: String(action.tag || '').toLowerCase(),
          expectedValueSummary: action.valueSummary || '',
          strictValue: !!action.strictValue,
          x: Number(action.x) || 0,
          y: Number(action.y) || 0,
          takeId: take.id
        });
      }
    }

    return steps;
  }

  function targetMatches(step, observed) {
    if (observed.targetMatchesSelector === true) return true;
    if (step.selector && observed.selector && step.selector === observed.selector) return true;
    const stepTag = String(step.tag || '').toLowerCase();
    const obsTag = String(observed.tag || '').toLowerCase();
    const stepLabel = normalizeLabel(step.label);
    const obsLabel = normalizeLabel(observed.label);
    if (stepLabel && obsLabel && stepLabel === obsLabel && (!stepTag || !obsTag || stepTag === obsTag)) {
      return true;
    }
    return false;
  }

  function evaluateActionMatch(step, observed) {
    if (!step || !observed) {
      return { matched: false, reason: 'Missing step or action.' };
    }
    const kind = step.actionKind || 'click';
    const obsKind = observed.kind || '';

    if (kind === 'acknowledge') {
      if (obsKind === 'acknowledge') return { matched: true, reason: 'Acknowledged.' };
      return { matched: false, reason: 'Click Continue to move to the next step.' };
    }

    if (kind === 'navigate') {
      const expected = normalizeRoute(step.route);
      const actual = normalizeRoute(observed.route);
      if (!expected || expected === actual) {
        return { matched: true, reason: 'Reached expected page.' };
      }
      return { matched: false, reason: `Go to ${step.route || expected}.` };
    }

    if (kind === 'click' || kind === 'submit') {
      if (obsKind !== kind) {
        return { matched: false, reason: `Expected a ${kind} action.` };
      }
      if (targetMatches(step, observed)) {
        return { matched: true, reason: 'Matched target control.' };
      }
      return { matched: false, reason: `That was not "${step.label || step.selector || 'the target control'}".` };
    }

    if (kind === 'change' || kind === 'input') {
      if (obsKind !== 'change' && obsKind !== 'input') {
        return { matched: false, reason: 'Enter or choose a value in the target field.' };
      }
      if (!targetMatches(step, observed)) {
        return { matched: false, reason: `Update "${step.label || step.selector || 'the target field'}".` };
      }
      const expected = String(step.expectedValueSummary || '');
      const actual = String(observed.valueSummary || '');
      if (expected && expected !== '[redacted]') {
        if (step.strictValue === true) {
          if (actual.trim().toLowerCase() !== expected.trim().toLowerCase()) {
            return { matched: false, reason: `Expected "${expected}".` };
          }
        } else if (!actual.trim()) {
          return { matched: false, reason: 'Enter a value before continuing.' };
        }
      }
      return { matched: true, reason: 'Matched field update.' };
    }

    return { matched: false, reason: 'Action did not match this step.' };
  }

  function computeAttemptSummary(rawResult, options = {}) {
    const mode = rawResult?.mode === 'assessment' ? 'assessment' : 'guided';
    const passThreshold = Number.isFinite(options.passThreshold)
      ? Math.max(0, Math.min(100, options.passThreshold))
      : (Number.isFinite(rawResult?.passThreshold) ? Math.max(0, Math.min(100, rawResult.passThreshold)) : 80);

    const stepMetrics = Array.isArray(rawResult?.stepMetrics)
      ? rawResult.stepMetrics.map(m => ({
          stepIndex: Number(m.stepIndex) || 0,
          segmentId: m.segmentId || '',
          segmentTitle: m.segmentTitle || '',
          actionKind: m.actionKind || 'click',
          label: m.label || '',
          durationMs: Math.max(0, Math.round(Number(m.durationMs) || 0)),
          wrongClicks: Math.max(0, Math.floor(Number(m.wrongClicks) || 0)),
          hintsUsed: Math.max(0, Math.floor(Number(m.hintsUsed) || 0)),
          completed: !!m.completed,
          skipped: !!m.skipped
        }))
      : [];

    const totalSteps = stepMetrics.length;
    let completedSteps = 0;
    let skippedSteps = 0;
    let wrongClicks = 0;
    let hintsUsed = 0;
    let totalDurationMs = 0;
    let penalty = 0;

    for (const m of stepMetrics) {
      if (m.completed) completedSteps += 1;
      if (m.skipped) skippedSteps += 1;
      wrongClicks += m.wrongClicks;
      hintsUsed += m.hintsUsed;
      totalDurationMs += m.durationMs;
      if (mode === 'assessment') {
        penalty += Math.min(15, m.wrongClicks * 5);
        penalty += Math.min(20, m.hintsUsed * 10);
      }
    }

    const baseScore = totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 100;
    const scorePct = Math.max(0, Math.min(100, Math.round(baseScore - penalty)));
    const passed = mode === 'guided'
      ? (completedSteps === totalSteps && totalSteps > 0)
      : (scorePct >= passThreshold && completedSteps === totalSteps && totalSteps > 0);

    return {
      id: rawResult?.id || makeId('att'),
      planId: rawResult?.planId || '',
      planName: rawResult?.planName || '',
      appId: options.appId || rawResult?.appId || 'app',
      mode,
      startedAt: rawResult?.startedAt || nowIso(),
      completedAt: rawResult?.completedAt || nowIso(),
      totalDurationMs,
      totalSteps,
      completedSteps,
      skippedSteps,
      wrongClicks,
      hintsUsed,
      scorePct,
      passThreshold,
      passed,
      stepMetrics
    };
  }

  function createPlayerSession(plan, opts = {}) {
    const mode = opts.mode === 'assessment' ? 'assessment' : 'guided';
    const appId = opts.appId || plan?.appId || 'app';
    const passThreshold = Number.isFinite(opts.passThreshold) ? opts.passThreshold : 80;
    const nowFn = typeof opts.nowFn === 'function' ? opts.nowFn : defaultNowMs;
    const steps = buildPlayableSteps(plan);
    const startedAtIso = nowIso();
    const stepMetrics = steps.map(s => ({
      stepIndex: s.stepIndex,
      segmentId: s.segmentId,
      segmentTitle: s.segmentTitle,
      actionKind: s.actionKind,
      label: s.label,
      durationMs: 0,
      wrongClicks: 0,
      hintsUsed: 0,
      completed: false,
      skipped: false
    }));

    let currentIndex = 0;
    let stepStartedAt = nowFn();
    let finished = steps.length === 0;
    let cachedSummary = null;

    function finishSession() {
      finished = true;
      cachedSummary = computeAttemptSummary({
        planId: plan?.id || '',
        planName: plan?.name || '',
        appId,
        mode,
        startedAt: startedAtIso,
        completedAt: nowIso(),
        passThreshold,
        stepMetrics
      }, { appId, passThreshold });
      return cachedSummary;
    }

    function commitStepDuration() {
      const m = stepMetrics[currentIndex];
      if (m) {
        m.durationMs += Math.max(0, Math.round(nowFn() - stepStartedAt));
      }
      stepStartedAt = nowFn();
    }

    function advance(markCompleted) {
      const m = stepMetrics[currentIndex];
      if (!m) return { status: 'completed', step: null, summary: finishSession() };
      commitStepDuration();
      if (markCompleted) m.completed = true;
      else m.skipped = true;
      currentIndex += 1;
      if (currentIndex >= steps.length) {
        return { status: 'completed', step: null, summary: finishSession() };
      }
      return { status: 'advanced', step: steps[currentIndex], summary: null };
    }

    if (finished) finishSession();

    return {
      mode,
      getCurrentStep() {
        if (finished || currentIndex >= steps.length) return null;
        return steps[currentIndex];
      },
      getProgress() {
        return {
          currentIndex,
          stepNumber: steps.length === 0 ? 0 : Math.min(currentIndex + 1, steps.length),
          totalSteps: steps.length,
          finished,
          currentStepWrongClicks: stepMetrics[currentIndex]?.wrongClicks || 0,
          currentStepHintsUsed: stepMetrics[currentIndex]?.hintsUsed || 0
        };
      },
      handleObservedEvent(observed) {
        if (finished || currentIndex >= steps.length) {
          return { status: 'ignored', step: null, summary: cachedSummary };
        }
        const step = steps[currentIndex];
        const m = stepMetrics[currentIndex];
        const check = evaluateActionMatch(step, observed);
        if (check.matched) {
          return advance(true);
        }
        if (observed && observed.kind === 'navigate' && step.actionKind !== 'navigate') {
          return { status: 'ignored', step, reason: '', summary: null };
        }
        if (m) m.wrongClicks += 1;
        return { status: 'missed', step, reason: check.reason, summary: null };
      },
      requestHint() {
        if (finished || currentIndex >= steps.length) return 0;
        const m = stepMetrics[currentIndex];
        if (m) m.hintsUsed += 1;
        return m ? m.hintsUsed : 0;
      },
      skipCurrentStep() {
        if (finished || currentIndex >= steps.length) {
          return { status: 'completed', step: null, summary: cachedSummary };
        }
        return advance(false);
      },
      acknowledgeCurrentStep() {
        if (finished || currentIndex >= steps.length) {
          return { status: 'completed', step: null, summary: cachedSummary };
        }
        return this.handleObservedEvent({ kind: 'acknowledge' });
      },
      abort() {
        if (!finished) {
          commitStepDuration();
          return finishSession();
        }
        return cachedSummary;
      },
      getSummary() {
        if (cachedSummary) return cachedSummary;
        return computeAttemptSummary({
          planId: plan?.id || '',
          planName: plan?.name || '',
          appId,
          mode,
          startedAt: startedAtIso,
          completedAt: nowIso(),
          passThreshold,
          stepMetrics
        }, { appId, passThreshold });
      }
    };
  }

  function attemptsKey(appId) {
    const safe = String(appId || 'app').replace(/[^a-zA-Z0-9_-]/g, '-');
    return `${safe}.cbt.attempts.v1`;
  }

  function loadAttempts(storage, appId = 'app') {
    if (!storage || typeof storage.getItem !== 'function') return [];
    try {
      const raw = storage.getItem(attemptsKey(appId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function saveAttempt(storage, appId, summary) {
    if (!storage || typeof storage.setItem !== 'function' || !summary) return [];
    const list = loadAttempts(storage, appId);
    list.unshift(summary);
    const trimmed = list.slice(0, MAX_ATTEMPTS);
    try {
      storage.setItem(attemptsKey(appId), JSON.stringify(trimmed));
    } catch { /* ignore storage quota errors */ }
    return trimmed;
  }

  // --- In-Browser Interactive Overlay Runtime ---
  const runtime = {
    active: false,
    session: null,
    plan: null,
    opts: null,
    overlayEl: null,
    spotlightEl: null,
    cardEl: null,
    timerId: null,
    startedAt: 0,
    hintVisibleForIndex: -1,
    lastMissReason: '',
    listeners: []
  };

  function isIgnoredDom(el) {
    if (!el || typeof el.closest !== 'function') return true;
    for (const sel of IGNORED_SELECTORS) {
      try {
        if (el.closest(sel)) return true;
      } catch { /* ignore invalid selector */ }
    }
    return false;
  }

  function safeQuery(selector) {
    if (!selector || typeof document === 'undefined') return null;
    try {
      return document.querySelector(selector);
    } catch {
      return null;
    }
  }

  function safeMatches(el, selector) {
    if (!el || !selector) return false;
    try {
      if (typeof el.matches === 'function' && el.matches(selector)) return true;
      if (typeof el.closest === 'function' && el.closest(selector)) return true;
    } catch { /* ignore invalid selector */ }
    return false;
  }

  function getElLabel(el) {
    if (!el) return '';
    const aria = el.getAttribute?.('aria-label')?.trim();
    if (aria) return aria;
    const title = el.getAttribute?.('title')?.trim();
    if (title) return title;
    const placeholder = el.getAttribute?.('placeholder')?.trim();
    const tag = String(el.tagName || '').toLowerCase();
    if ((tag === 'input' || tag === 'textarea') && placeholder) return placeholder;
    const text = String(el.innerText ?? el.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (text) return text.slice(0, 80);
    return el.getAttribute?.('name') || tag || '';
  }

  function navigateTo(route) {
    if (!route || typeof window === 'undefined') return;
    if (route.startsWith('/')) {
      if (window.Blazor && typeof window.Blazor.navigateTo === 'function') {
        window.Blazor.navigateTo(route.replace(/^\//, ''));
      } else {
        window.location.assign(route);
      }
    }
  }

  function promptForStep(step) {
    if (!step) return '';
    if (step.actionKind === 'acknowledge') return 'Review this step, then click Continue.';
    if (step.actionKind === 'navigate') return `Open ${step.route || 'the next page'}.`;
    if (step.actionKind === 'submit') return `Submit "${step.label || 'the form'}".`;
    if (step.actionKind === 'change' || step.actionKind === 'input') {
      const val = step.expectedValueSummary && step.expectedValueSummary !== '[redacted]'
        ? ` (e.g. "${step.expectedValueSummary}")`
        : '';
      return `Update "${step.label || step.selector || 'the field'}"${val}.`;
    }
    return `Click "${step.label || step.selector || 'the highlighted control'}".`;
  }

  function ensureOverlay() {
    if (typeof document === 'undefined') return;
    let rootEl = document.getElementById('cbtPlayerOverlay');
    if (!rootEl) {
      rootEl = document.createElement('div');
      rootEl.id = 'cbtPlayerOverlay';
      rootEl.setAttribute('data-coachkit-ignore', '1');
      rootEl.innerHTML = `<div class="cbt-player-spotlight" id="cbtPlayerSpotlight" style="display:none;"></div><div class="cbt-player-card" id="cbtPlayerCard"></div>`;
      document.body.appendChild(rootEl);
    }
    runtime.overlayEl = rootEl;
    runtime.spotlightEl = document.getElementById('cbtPlayerSpotlight');
    runtime.cardEl = document.getElementById('cbtPlayerCard');
  }

  function updateSpotlight() {
    const spot = runtime.spotlightEl;
    if (!spot || !runtime.session) return;
    const step = runtime.session.getCurrentStep();
    const prog = runtime.session.getProgress();
    if (!step || !step.selector || step.actionKind === 'acknowledge' || step.actionKind === 'navigate') {
      spot.style.display = 'none';
      return;
    }
    const shouldShow = runtime.session.mode === 'guided'
      || runtime.hintVisibleForIndex === prog.currentIndex
      || prog.currentStepWrongClicks >= 2;
    if (!shouldShow) {
      spot.style.display = 'none';
      return;
    }
    const target = safeQuery(step.selector);
    if (!target || typeof target.getBoundingClientRect !== 'function') {
      spot.style.display = 'none';
      return;
    }
    const rect = target.getBoundingClientRect();
    if (rect.width === 0 && rect.height === 0) {
      spot.style.display = 'none';
      return;
    }
    const pad = 6;
    spot.style.display = 'block';
    spot.style.left = `${Math.max(0, rect.left - pad)}px`;
    spot.style.top = `${Math.max(0, rect.top - pad)}px`;
    spot.style.width = `${rect.width + pad * 2}px`;
    spot.style.height = `${rect.height + pad * 2}px`;
  }

  function renderCard() {
    const card = runtime.cardEl;
    if (!card || !runtime.session) return;
    const step = runtime.session.getCurrentStep();
    const prog = runtime.session.getProgress();
    if (!step) return;

    const modeLabel = runtime.session.mode === 'assessment' ? 'Skill Check' : 'Guided Practice';
    const modeClass = runtime.session.mode === 'assessment' ? 'assessment' : 'guided';
    const elapsed = fmtTime(defaultNowMs() - runtime.startedAt);
    const routeMismatch = step.route && normalizeRoute(step.route) !== currentRoute();
    const showHintDetail = runtime.session.mode === 'guided'
      || runtime.hintVisibleForIndex === prog.currentIndex
      || prog.currentStepWrongClicks >= 2;

    card.innerHTML = `
      <div class="cbt-player-head">
        <span class="cbt-player-mode ${modeClass}">${escHtml(modeLabel)}</span>
        <span class="cbt-player-meta">Step ${prog.stepNumber} of ${prog.totalSteps} &middot; ${elapsed}</span>
      </div>
      <div class="cbt-player-title">${escHtml(step.segmentTitle)}</div>
      ${step.script ? `<div class="cbt-player-script">${escHtml(step.script)}</div>` : ''}
      <div class="cbt-player-prompt">${showHintDetail || step.actionKind === 'acknowledge' ? escHtml(promptForStep(step)) : 'Complete the next step in the workflow.'}</div>
      ${runtime.lastMissReason ? `<div class="cbt-player-miss">${escHtml(runtime.lastMissReason)}</div>` : ''}
      <div class="cbt-player-actions">
        ${step.actionKind === 'acknowledge' ? '<button type="button" class="cbt-pbtn primary" data-player-btn="continue">Continue</button>' : ''}
        ${routeMismatch ? `<button type="button" class="cbt-pbtn primary" data-player-btn="go">Go to Page</button>` : ''}
        ${step.actionKind !== 'acknowledge' ? '<button type="button" class="cbt-pbtn" data-player-btn="hint">Show Hint</button>' : ''}
        <button type="button" class="cbt-pbtn" data-player-btn="skip">Skip</button>
        <button type="button" class="cbt-pbtn" data-player-btn="exit">Exit</button>
      </div>`;

    card.querySelector('[data-player-btn="continue"]')?.addEventListener('click', () => {
      const res = runtime.session.acknowledgeCurrentStep();
      handleSessionResult(res);
    });
    card.querySelector('[data-player-btn="go"]')?.addEventListener('click', () => {
      navigateTo(step.route);
    });
    card.querySelector('[data-player-btn="hint"]')?.addEventListener('click', () => {
      showHint();
    });
    card.querySelector('[data-player-btn="skip"]')?.addEventListener('click', () => {
      skipStep();
    });
    card.querySelector('[data-player-btn="exit"]')?.addEventListener('click', () => {
      stop();
    });

    updateSpotlight();
  }

  function renderSummary(summary) {
    ensureOverlay();
    if (runtime.spotlightEl) runtime.spotlightEl.style.display = 'none';
    const card = runtime.cardEl;
    if (!card) return;
    const badge = summary.passed ? 'Passed' : 'Needs Review';
    const badgeCls = summary.passed ? 'passed' : 'failed';
    const rows = summary.stepMetrics.map((m, i) => `
      <tr>
        <td>${i + 1}. ${escHtml(m.segmentTitle)}</td>
        <td>${m.skipped ? 'Skipped' : (m.completed ? 'Done' : 'Open')}</td>
        <td>${fmtTime(m.durationMs)}</td>
        <td>${m.wrongClicks}</td>
        <td>${m.hintsUsed}</td>
      </tr>`).join('');

    card.classList.add('cbt-player-summary');
    card.innerHTML = `
      <div class="cbt-player-head">
        <strong>${escHtml(summary.planName || 'Training Summary')}</strong>
        <span class="cbt-player-badge ${badgeCls}">${escHtml(badge)} &middot; ${summary.scorePct}%</span>
      </div>
      <div class="cbt-player-meta">
        Time: ${fmtTime(summary.totalDurationMs)} &middot;
        Completed: ${summary.completedSteps}/${summary.totalSteps} &middot;
        Misses: ${summary.wrongClicks} &middot;
        Hints: ${summary.hintsUsed}
      </div>
      <div class="cbt-player-table-wrap">
        <table class="cbt-player-table">
          <thead><tr><th>Step</th><th>Status</th><th>Time</th><th>Misses</th><th>Hints</th></tr></thead>
          <tbody>${rows}</tbody>
        </table>
      </div>
      <div class="cbt-player-actions" style="justify-content:flex-end;">
        <button type="button" class="cbt-pbtn" data-player-btn="retry">Try Again</button>
        <button type="button" class="cbt-pbtn primary" data-player-btn="close">Close</button>
      </div>`;

    card.querySelector('[data-player-btn="retry"]')?.addEventListener('click', () => {
      const plan = runtime.plan;
      const opts = runtime.opts;
      stop();
      if (plan) start(plan, opts);
    });
    card.querySelector('[data-player-btn="close"]')?.addEventListener('click', () => {
      stop();
    });
  }

  function detachListeners() {
    while (runtime.listeners.length > 0) {
      const fn = runtime.listeners.pop();
      try { fn(); } catch { /* ignore */ }
    }
    if (runtime.timerId) {
      clearInterval(runtime.timerId);
      runtime.timerId = null;
    }
  }

  function handleSessionResult(res) {
    if (!res) return;
    if (res.status === 'completed' && res.summary) {
      detachListeners();
      runtime.active = false;
      const appId = runtime.opts?.appId || runtime.plan?.appId || 'app';
      if (typeof localStorage !== 'undefined') {
        saveAttempt(localStorage, appId, res.summary);
      }
      if (typeof window !== 'undefined' && typeof window.dispatchEvent === 'function' && typeof CustomEvent === 'function') {
        window.dispatchEvent(new CustomEvent('coachkit:attempt-completed', { detail: res.summary }));
      }
      if (typeof runtime.opts?.onComplete === 'function') {
        runtime.opts.onComplete(res.summary);
      }
      renderSummary(res.summary);
      return;
    }
    if (res.status === 'advanced') {
      runtime.lastMissReason = '';
      runtime.hintVisibleForIndex = -1;
      renderCard();
    } else if (res.status === 'missed') {
      runtime.lastMissReason = res.reason || 'Try clicking the highlighted control.';
      renderCard();
    }
  }

  function buildObservedFromDomEvent(kind, ev) {
    const el = ev?.target;
    const step = runtime.session?.getCurrentStep();
    const selector = (typeof window !== 'undefined' && window.CoachKitPlan && typeof window.CoachKitPlan.buildSelector === 'function')
      ? window.CoachKitPlan.buildSelector(el)
      : '';
    let valueSummary = '';
    if (kind === 'change' || kind === 'input') {
      const type = el?.getAttribute?.('type')?.toLowerCase() || '';
      if (type === 'checkbox' || type === 'radio') {
        valueSummary = el.checked ? 'checked' : 'unchecked';
      } else if (typeof window !== 'undefined' && window.CoachKitPlan && typeof window.CoachKitPlan.maskSensitiveInput === 'function') {
        valueSummary = window.CoachKitPlan.maskSensitiveInput(el, el.value);
      } else {
        valueSummary = String(el?.value || '').trim();
      }
    }
    return {
      kind,
      selector,
      label: getElLabel(el),
      tag: String(el?.tagName || '').toLowerCase(),
      route: currentRoute(),
      valueSummary,
      targetMatchesSelector: step ? safeMatches(el, step.selector) : false
    };
  }

  function start(plan, opts = {}) {
    stop();
    const steps = buildPlayableSteps(plan);
    if (steps.length === 0) {
      return { ok: false, error: 'Record at least one step before starting playback.' };
    }
    runtime.plan = plan;
    runtime.opts = opts;
    runtime.session = createPlayerSession(plan, opts);
    runtime.active = true;
    runtime.startedAt = defaultNowMs();
    runtime.hintVisibleForIndex = -1;
    runtime.lastMissReason = '';

    ensureOverlay();
    if (runtime.cardEl) runtime.cardEl.classList.remove('cbt-player-summary');

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      const onAction = (kind) => (ev) => {
        if (!runtime.active || !runtime.session) return;
        const el = ev?.target;
        if (isIgnoredDom(el)) return;
        const obs = buildObservedFromDomEvent(kind, ev);
        const res = runtime.session.handleObservedEvent(obs);
        handleSessionResult(res);
      };
      const onClick = onAction('click');
      const onChange = onAction('change');
      const onSubmit = onAction('submit');
      const onNav = () => {
        if (!runtime.active || !runtime.session) return;
        const res = runtime.session.handleObservedEvent({ kind: 'navigate', route: currentRoute() });
        if (res.status === 'advanced' || res.status === 'completed') {
          handleSessionResult(res);
        } else {
          updateSpotlight();
        }
      };
      const onReposition = () => updateSpotlight();

      document.addEventListener('click', onClick, true);
      document.addEventListener('change', onChange, true);
      document.addEventListener('submit', onSubmit, true);
      runtime.listeners.push(
        () => document.removeEventListener('click', onClick, true),
        () => document.removeEventListener('change', onChange, true),
        () => document.removeEventListener('submit', onSubmit, true)
      );
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('popstate', onNav);
        window.addEventListener('hashchange', onNav);
        window.addEventListener('resize', onReposition);
        window.addEventListener('scroll', onReposition, true);
        runtime.listeners.push(
          () => window.removeEventListener('popstate', onNav),
          () => window.removeEventListener('hashchange', onNav),
          () => window.removeEventListener('resize', onReposition),
          () => window.removeEventListener('scroll', onReposition, true)
        );
      }
      runtime.timerId = setInterval(() => {
        if (!runtime.active) return;
        renderCard();
      }, 1000);
    }

    renderCard();
    return { ok: true, totalSteps: steps.length };
  }

  function showHint() {
    if (!runtime.active || !runtime.session) return;
    runtime.session.requestHint();
    runtime.hintVisibleForIndex = runtime.session.getProgress().currentIndex;
    renderCard();
  }

  function skipStep() {
    if (!runtime.active || !runtime.session) return;
    const res = runtime.session.skipCurrentStep();
    handleSessionResult(res);
  }

  function stop() {
    detachListeners();
    runtime.active = false;
    runtime.session = null;
    runtime.hintVisibleForIndex = -1;
    runtime.lastMissReason = '';
    if (runtime.overlayEl && runtime.overlayEl.parentNode) {
      runtime.overlayEl.parentNode.removeChild(runtime.overlayEl);
    }
    runtime.overlayEl = null;
    runtime.spotlightEl = null;
    runtime.cardEl = null;
  }

  function isPlaying() {
    return !!runtime.active;
  }

  return {
    buildPlayableSteps,
    evaluateActionMatch,
    computeAttemptSummary,
    createPlayerSession,
    loadAttempts,
    saveAttempt,
    start,
    stop,
    isPlaying,
    showHint,
    skipStep
  };
});
