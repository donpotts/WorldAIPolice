// CoachKit CBT Periodic Training & Performance Telemetry.
// Computes refresher schedules (up to date / due soon / overdue / not completed),
// step-level friction analytics, CSV exports, and an offline-first sync queue.
// Zero external dependencies. Runs identically in browser or Node tests.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CoachKitTelemetry = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, () => {
  const MS_PER_DAY = 86400000;
  const MAX_QUEUE = 100;

  function safeAppId(appId) {
    return String(appId || 'app').replace(/[^a-zA-Z0-9_-]/g, '-');
  }

  function queueKey(appId) {
    return `${safeAppId(appId)}.cbt.syncQueue.v1`;
  }

  function attemptsKey(appId) {
    return `${safeAppId(appId)}.cbt.attempts.v1`;
  }

  function toIso(ms) {
    return new Date(ms).toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  function csvCell(val) {
    const str = val == null ? '' : String(val);
    if (/[",\r\n]/.test(str)) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  }

  function computePlanSchedule(plan, attempts = [], opts = {}) {
    const nowMs = typeof opts.nowMs === 'number' ? opts.nowMs : Date.now();
    const dueSoonDays = Number.isFinite(opts.dueSoonDays) ? opts.dueSoonDays : 14;
    const requireAssessment = opts.requireAssessment !== false;
    const recurrenceDays = Math.max(0, Math.floor(Number(plan?.recurrenceDays) || 0));
    const planId = plan?.id || '';
    const planName = plan?.name || '';

    const list = Array.isArray(attempts)
      ? attempts.filter(a => a && a.planId === planId)
      : [];

    let attemptCount = 0;
    let passCount = 0;
    let bestScorePct = 0;
    let lastAttemptMs = -1;
    let lastAttemptAt = null;
    let lastPassedMs = -1;
    let lastPassedAt = null;

    for (const a of list) {
      attemptCount += 1;
      const score = Number(a.scorePct);
      if (Number.isFinite(score) && score > bestScorePct) {
        bestScorePct = Math.round(score);
      }

      const ts = Date.parse(a.completedAt || a.startedAt || '');
      if (Number.isFinite(ts) && ts > lastAttemptMs) {
        lastAttemptMs = ts;
        lastAttemptAt = toIso(ts);
      }

      const qualifies = !!a.passed && (recurrenceDays > 0 && requireAssessment ? a.mode === 'assessment' : true);
      if (qualifies) {
        passCount += 1;
        if (Number.isFinite(ts) && ts > lastPassedMs) {
          lastPassedMs = ts;
          lastPassedAt = toIso(ts);
        }
      }
    }

    let nextDueAt = null;
    let daysUntilDue = null;
    let status = 'not-completed';

    if (lastPassedAt && recurrenceDays > 0 && lastPassedMs >= 0) {
      const nextDueMs = lastPassedMs + recurrenceDays * MS_PER_DAY;
      nextDueAt = toIso(nextDueMs);
      daysUntilDue = Math.floor((nextDueMs - nowMs) / MS_PER_DAY);
      if (daysUntilDue < 0) status = 'overdue';
      else if (daysUntilDue <= dueSoonDays) status = 'due-soon';
      else status = 'current';
    } else if (lastPassedAt) {
      status = 'current';
    }

    return {
      planId,
      planName,
      recurrenceDays,
      status,
      attemptCount,
      passCount,
      bestScorePct,
      lastAttemptAt,
      lastPassedAt,
      nextDueAt,
      daysUntilDue
    };
  }

  function computePerformanceAnalytics(attempts = [], planId = null) {
    const filtered = Array.isArray(attempts)
      ? attempts.filter(a => a && (!planId || a.planId === planId))
      : [];

    const totalAttempts = filtered.length;
    let assessmentAttempts = 0;
    let guidedAttempts = 0;
    let passedCount = 0;
    let scoreSum = 0;
    let bestScorePct = 0;
    let durationSum = 0;

    const frictionMap = new Map();

    for (const a of filtered) {
      if (a.mode === 'assessment') assessmentAttempts += 1;
      else guidedAttempts += 1;

      if (a.passed) passedCount += 1;

      const score = Number(a.scorePct) || 0;
      scoreSum += score;
      if (score > bestScorePct) bestScorePct = Math.round(score);

      durationSum += Math.max(0, Number(a.totalDurationMs) || 0);

      const metrics = Array.isArray(a.stepMetrics) ? a.stepMetrics : [];
      for (const m of metrics) {
        if (!m) continue;
        const key = `${m.segmentId || ''}::${m.stepIndex ?? 0}`;
        let entry = frictionMap.get(key);
        if (!entry) {
          entry = {
            segmentId: m.segmentId || '',
            stepIndex: Number(m.stepIndex) || 0,
            segmentTitle: m.segmentTitle || '',
            label: m.label || '',
            attempts: 0,
            durationSum: 0,
            totalWrongClicks: 0,
            totalHintsUsed: 0,
            skipCount: 0
          };
          frictionMap.set(key, entry);
        }
        entry.attempts += 1;
        entry.durationSum += Math.max(0, Number(m.durationMs) || 0);
        entry.totalWrongClicks += Math.max(0, Math.floor(Number(m.wrongClicks) || 0));
        entry.totalHintsUsed += Math.max(0, Math.floor(Number(m.hintsUsed) || 0));
        if (m.skipped) entry.skipCount += 1;
      }
    }

    const stepFriction = Array.from(frictionMap.values())
      .map(e => ({
        segmentId: e.segmentId,
        stepIndex: e.stepIndex,
        segmentTitle: e.segmentTitle,
        label: e.label,
        attempts: e.attempts,
        avgDurationMs: e.attempts > 0 ? Math.round(e.durationSum / e.attempts) : 0,
        totalWrongClicks: e.totalWrongClicks,
        totalHintsUsed: e.totalHintsUsed,
        skipCount: e.skipCount,
        frictionScore: e.totalWrongClicks * 2 + e.totalHintsUsed * 3 + e.skipCount * 4
      }))
      .sort((a, b) => (b.frictionScore - a.frictionScore) || (b.avgDurationMs - a.avgDurationMs));

    return {
      totalAttempts,
      assessmentAttempts,
      guidedAttempts,
      passedCount,
      passRatePct: totalAttempts > 0 ? Math.round((passedCount / totalAttempts) * 100) : 0,
      avgScorePct: totalAttempts > 0 ? Math.round(scoreSum / totalAttempts) : 0,
      bestScorePct,
      avgDurationMs: totalAttempts > 0 ? Math.round(durationSum / totalAttempts) : 0,
      stepFriction
    };
  }

  function formatPerformanceCsv(attempts = []) {
    const header = 'AttemptId,PlanName,Mode,Learner,CompletedAt,ScorePct,Passed,DurationSec,CompletedSteps,TotalSteps,WrongClicks,HintsUsed';
    const rows = (Array.isArray(attempts) ? attempts : [])
      .filter(Boolean)
      .map(a => {
        const durSec = Math.round((Math.max(0, Number(a.totalDurationMs) || 0)) / 100) / 10;
        return [
          a.id || '',
          a.planName || '',
          a.mode || '',
          a.learner || '',
          a.completedAt || '',
          Number.isFinite(Number(a.scorePct)) ? Math.round(Number(a.scorePct)) : 0,
          a.passed ? 'true' : 'false',
          durSec,
          Number(a.completedSteps) || 0,
          Number(a.totalSteps) || 0,
          Number(a.wrongClicks) || 0,
          Number(a.hintsUsed) || 0
        ].map(csvCell).join(',');
      });
    return [header, ...rows].join('\n');
  }

  function getPendingQueue(storage, appId = 'app') {
    if (!storage || typeof storage.getItem !== 'function') return [];
    try {
      const raw = storage.getItem(queueKey(appId));
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }

  function writeQueue(storage, appId, queue) {
    if (!storage || typeof storage.setItem !== 'function') return;
    try {
      storage.setItem(queueKey(appId), JSON.stringify(queue.slice(0, MAX_QUEUE)));
    } catch { /* ignore storage quota errors */ }
  }

  function enqueueAttempt(storage, appId, attemptSummary) {
    if (!storage || !attemptSummary || !attemptSummary.id) return [];
    const queue = getPendingQueue(storage, appId).filter(item => item && item.id !== attemptSummary.id);
    queue.unshift(attemptSummary);
    const trimmed = queue.slice(0, MAX_QUEUE);
    writeQueue(storage, appId, trimmed);
    return trimmed;
  }

  async function syncPendingAttempts({ storage, appId = 'app', endpoint = '', fetchImpl } = {}) {
    const queue = getPendingQueue(storage, appId);
    if (!endpoint) {
      return { synced: 0, failed: 0, remaining: queue.length };
    }
    const doFetch = typeof fetchImpl === 'function'
      ? fetchImpl
      : (typeof fetch === 'function' ? fetch : null);
    if (!doFetch) {
      return { synced: 0, failed: queue.length, remaining: queue.length };
    }

    let synced = 0;
    let failed = 0;
    const retained = [];

    for (const item of queue) {
      try {
        const res = await doFetch(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(item)
        });
        if (res && res.ok) {
          synced += 1;
        } else {
          failed += 1;
          retained.push(item);
        }
      } catch {
        failed += 1;
        retained.push(item);
      }
    }

    writeQueue(storage, appId, retained);
    return { synced, failed, remaining: retained.length };
  }

  function clearAttempts(storage, appId = 'app') {
    if (!storage || typeof storage.removeItem !== 'function') return false;
    try {
      storage.removeItem(attemptsKey(appId));
      return true;
    } catch {
      return false;
    }
  }

  // Browser auto-hook: enqueue and attempt async sync when a server endpoint is configured.
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('coachkit:attempt-completed', ev => {
      const cfg = window.CoachKitCbtConfig || {};
      const endpoint = cfg.telemetryEndpoint || '';
      if (!endpoint) return;
      const detail = ev && ev.detail;
      if (!detail || typeof detail !== 'object') return;
      const appId = detail.appId || cfg.appId || 'app';
      const payload = detail.learner
        ? detail
        : Object.assign({}, detail, { learner: cfg.currentUser || '' });
      const storage = typeof localStorage !== 'undefined' ? localStorage : null;
      if (!storage) return;
      enqueueAttempt(storage, appId, payload);
      syncPendingAttempts({ storage, appId, endpoint }).catch(() => {});
    });
  }

  return {
    computePlanSchedule,
    computePerformanceAnalytics,
    formatPerformanceCsv,
    enqueueAttempt,
    getPendingQueue,
    syncPendingAttempts,
    clearAttempts
  };
});
