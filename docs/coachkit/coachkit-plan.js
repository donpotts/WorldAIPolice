// CoachKit CBT Plan Engine & Semantic DOM Event Recorder.
// Manages structured step plans, multi-take recordings, moment markers,
// portable JSON import/export, and in-app action capture.
// Zero external dependencies. Runs identically in browser or Node tests.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CoachKitPlan = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, () => {
  const PLAN_FORMAT = 'coachkit-cbt-plan';
  const PLAN_VERSION = 1;
  const MAX_SEGMENTS = 50;
  const MAX_NAME_LEN = 120;
  const MAX_TITLE_LEN = 140;
  const MAX_TEXT_LEN = 20000;
  const MAX_VALUE_LEN = 80;
  const VALID_STATUSES = ['notRecorded', 'recorded', 'skipped', 'excluded'];

  const SENSITIVE_ATTR_RE = /(passw(or)?d|pwd|secret|token|api[-_]?key|auth|bearer|credit|card[-_]?num|cc[-_]?|cvv|cvc|ssn|pin)/i;
  const IGNORED_CONTAINER_SELECTORS = [
    '#modalCbtCoach',
    '#cbtFloatingHud',
    '#ckOvRoot',
    '[data-coachkit-ignore]'
  ];

  const BUILTIN_TEMPLATES = [
    {
      id: 'app-walkthrough',
      name: 'App Walkthrough',
      description: 'Introduce the workspace, walk through the primary flow, and wrap up with next steps.',
      recurrenceDays: 0,
      segments: [
        {
          title: 'Overview',
          notes: 'State what learners will accomplish and where key controls live.',
          script: 'Welcome! In this walkthrough, you will learn how to navigate the main workspace.',
          route: '/'
        },
        {
          title: 'Core Workflow',
          notes: 'Demonstrate the main task step by step at a steady pace.',
          script: 'Next, let us complete the primary task from start to finish.',
          route: ''
        },
        {
          title: 'Summary & Next Steps',
          notes: 'Recap the outcome and point out where learners can practice.',
          script: 'You are all set! Review the result and try it yourself.',
          route: ''
        }
      ]
    },
    {
      id: 'step-tutorial',
      name: 'Step-by-Step Tutorial',
      description: 'Teach a focused task one step at a time so any step can be re-recorded independently.',
      recurrenceDays: 0,
      segments: [
        {
          title: 'Goal',
          notes: 'Briefly explain the outcome before touching any controls.',
          script: 'By the end of this lesson, you will be able to finish this task confidently.',
          route: '/'
        },
        {
          title: 'Setup',
          notes: 'Show any prerequisite page, filter, or record selection.',
          script: 'Before starting, make sure you are on the right screen with the needed record open.',
          route: ''
        },
        {
          title: 'Walk Through the Task',
          notes: 'Perform each required click or entry slowly so actions capture cleanly.',
          script: 'Follow each highlighted step carefully to complete the change.',
          route: ''
        },
        {
          title: 'Verify the Result',
          notes: 'Confirm the saved output, status badge, or summary view.',
          script: 'Finally, verify that the change appears as expected.',
          route: ''
        }
      ]
    },
    {
      id: 'periodic-refresher',
      name: 'Periodic Refresher Drill',
      description: 'A repeatable training drill designed for quarterly or scheduled skill refreshers.',
      recurrenceDays: 90,
      segments: [
        {
          title: 'Key Policy & Goal',
          notes: 'Highlight any compliance or quality requirement for this cycle.',
          script: 'This refresher covers the essential standard steps to keep your workflow accurate.',
          route: '/'
        },
        {
          title: 'Guided Practice',
          notes: 'Capture the exact actions learners should repeat during practice.',
          script: 'Walk through the scenario using the standard controls.',
          route: ''
        },
        {
          title: 'Final Check',
          notes: 'Confirm the final state and remind learners to submit or save.',
          script: 'Double-check your work before finishing the drill.',
          route: ''
        }
      ]
    }
  ];

  function clone(obj) {
    if (obj === undefined) return undefined;
    return JSON.parse(JSON.stringify(obj));
  }

  function makeId(prefix = 'id') {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
    }
    return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
  }

  function nowIso() {
    return new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');
  }

  function fmtChapterTime(totalSeconds) {
    const sec = Math.max(0, Math.floor(Number(totalSeconds) || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h > 0) {
      return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
    }
    return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }

  function round3(n) {
    const v = Number(n);
    if (!Number.isFinite(v)) return 0;
    return Math.round(v * 1000) / 1000;
  }

  function escapeAttrValue(val) {
    return String(val ?? '').replace(/\\/g, '\\\\').replace(/"/g, '\\"');
  }

  function cssEscapeIdent(val) {
    const s = String(val ?? '');
    if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
      return CSS.escape(s);
    }
    return s.replace(/([^\w-])/g, '\\$1');
  }

  function queryMatchCount(doc, selector) {
    if (!doc || typeof doc.querySelectorAll !== 'function') return 1;
    try {
      return doc.querySelectorAll(selector).length;
    } catch {
      return 0;
    }
  }

  function getAttr(el, name) {
    if (!el) return '';
    if (typeof el.getAttribute === 'function') {
      return el.getAttribute(name) || '';
    }
    if (el.attributes && el.attributes[name] != null) {
      return String(el.attributes[name]);
    }
    if (name === 'id' && el.id) return String(el.id);
    if (name === 'name' && el.name) return String(el.name);
    if (name === 'type' && el.type) return String(el.type);
    return '';
  }

  function isIgnoredElement(el) {
    if (!el) return true;
    if (typeof el.closest === 'function') {
      for (const sel of IGNORED_CONTAINER_SELECTORS) {
        try {
          if (el.closest(sel)) return true;
        } catch { /* ignore unsupported selector */ }
      }
      return false;
    }
    let cur = el;
    while (cur) {
      const id = getAttr(cur, 'id');
      if (id === 'modalCbtCoach' || id === 'cbtFloatingHud' || id === 'ckOvRoot') return true;
      if (getAttr(cur, 'data-coachkit-ignore') !== '') return true;
      cur = cur.parentElement || null;
    }
    return false;
  }

  function buildSelector(el, docOverride) {
    if (!el) return '';
    const doc = docOverride || el.ownerDocument || (typeof document !== 'undefined' ? document : null);

    const testId = getAttr(el, 'data-testid').trim();
    if (testId) {
      return `[data-testid="${escapeAttrValue(testId)}"]`;
    }

    const id = getAttr(el, 'id').trim();
    if (id) {
      const sel = `#${cssEscapeIdent(id)}`;
      if (queryMatchCount(doc, sel) <= 1) return sel;
    }

    const name = getAttr(el, 'name').trim();
    if (name) {
      const tag = String(el.tagName || '').toLowerCase();
      const sel = tag ? `${tag}[name="${escapeAttrValue(name)}"]` : `[name="${escapeAttrValue(name)}"]`;
      if (queryMatchCount(doc, sel) <= 1) return sel;
    }

    const ariaLabel = getAttr(el, 'aria-label').trim();
    if (ariaLabel) {
      const sel = `[aria-label="${escapeAttrValue(ariaLabel)}"]`;
      if (queryMatchCount(doc, sel) <= 1) return sel;
    }

    const parts = [];
    let cur = el;
    let depth = 0;
    while (cur && depth < 4) {
      const tag = String(cur.tagName || '').toLowerCase();
      if (!tag || tag === 'body' || tag === 'html') break;

      const curTestId = getAttr(cur, 'data-testid').trim();
      if (curTestId) {
        parts.unshift(`[data-testid="${escapeAttrValue(curTestId)}"]`);
        break;
      }

      const curId = getAttr(cur, 'id').trim();
      if (curId) {
        const idSel = `#${cssEscapeIdent(curId)}`;
        if (queryMatchCount(doc, idSel) <= 1) {
          parts.unshift(idSel);
          break;
        }
      }

      let piece = tag;
      const parent = cur.parentElement;
      if (parent && parent.children) {
        const siblings = [];
        for (let i = 0; i < parent.children.length; i++) {
          const sib = parent.children[i];
          if (sib && String(sib.tagName || '').toLowerCase() === tag) {
            siblings.push(sib);
          }
        }
        if (siblings.length > 1) {
          const idx = siblings.indexOf(cur);
          if (idx >= 0) piece = `${tag}:nth-of-type(${idx + 1})`;
        }
      }
      parts.unshift(piece);
      cur = parent;
      depth += 1;
    }
    return parts.join(' > ');
  }

  function maskSensitiveInput(el, rawVal) {
    const val = rawVal == null ? '' : String(rawVal);
    if (!val) return '';
    if (el) {
      const type = getAttr(el, 'type').toLowerCase();
      if (type === 'password') return '[redacted]';
      const checkText = [
        getAttr(el, 'name'),
        getAttr(el, 'id'),
        getAttr(el, 'autocomplete'),
        getAttr(el, 'aria-label'),
        getAttr(el, 'placeholder')
      ].join(' ');
      if (SENSITIVE_ATTR_RE.test(checkText)) return '[redacted]';
    }
    const trimmed = val.trim();
    return trimmed.length > MAX_VALUE_LEN ? `${trimmed.slice(0, MAX_VALUE_LEN)}…` : trimmed;
  }

  function getElementLabel(el) {
    if (!el) return '';
    const aria = getAttr(el, 'aria-label').trim();
    if (aria) return aria.slice(0, 80);
    const title = getAttr(el, 'title').trim();
    if (title) return title.slice(0, 80);
    const placeholder = getAttr(el, 'placeholder').trim();
    const tag = String(el.tagName || '').toLowerCase();
    if ((tag === 'input' || tag === 'textarea') && placeholder) return placeholder.slice(0, 80);
    const text = String(el.innerText ?? el.textContent ?? '').replace(/\s+/g, ' ').trim();
    if (text) return text.slice(0, 80);
    const name = getAttr(el, 'name').trim();
    if (name) return name.slice(0, 80);
    return tag || 'element';
  }

  function currentRoute() {
    if (typeof window === 'undefined' || !window.location) return '/';
    return (window.location.pathname || '/') + (window.location.hash || '');
  }

  function normalizeSegment(seg, idx = 0) {
    const out = seg && typeof seg === 'object' ? clone(seg) : {};
    out.id = typeof out.id === 'string' && out.id.trim() ? out.id.trim() : makeId('seg');
    out.title = typeof out.title === 'string' && out.title.trim() ? out.title.trim().slice(0, MAX_TITLE_LEN) : `Step ${idx + 1}`;
    out.notes = typeof out.notes === 'string' ? out.notes.slice(0, MAX_TEXT_LEN) : '';
    out.script = typeof out.script === 'string' ? out.script.slice(0, MAX_TEXT_LEN) : '';
    out.route = typeof out.route === 'string' ? out.route.trim() : '';
    out.status = VALID_STATUSES.includes(out.status) ? out.status : 'notRecorded';
    out.takes = Array.isArray(out.takes) ? out.takes : [];
    if (out.activeTakeId && !out.takes.some(t => t && t.id === out.activeTakeId)) {
      out.activeTakeId = null;
    }
    if (out.status === 'recorded' && !out.activeTakeId) {
      out.status = 'notRecorded';
    }
    if (out.activeTakeId === undefined) out.activeTakeId = null;
    return out;
  }

  function validatePlanObject(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return { ok: false, plan: null, error: 'Plan file must contain a JSON object.' };
    }
    if (obj.format !== PLAN_FORMAT) {
      return { ok: false, plan: null, error: `Invalid plan format. Expected "${PLAN_FORMAT}".` };
    }
    if (typeof obj.version !== 'number' || !Number.isInteger(obj.version)) {
      return { ok: false, plan: null, error: 'Plan version must be an integer.' };
    }
    if (obj.version > PLAN_VERSION) {
      return { ok: false, plan: null, error: `Plan version ${obj.version} was created by a newer version.` };
    }
    if (obj.version < 1) {
      return { ok: false, plan: null, error: 'Plan version must be at least 1.' };
    }
    const name = typeof obj.name === 'string' ? obj.name.trim() : '';
    if (!name) {
      return { ok: false, plan: null, error: 'Plan name is required.' };
    }
    if (name.length > MAX_NAME_LEN) {
      return { ok: false, plan: null, error: `Plan name must be ${MAX_NAME_LEN} characters or fewer.` };
    }
    if (!Array.isArray(obj.segments) || obj.segments.length < 1 || obj.segments.length > MAX_SEGMENTS) {
      return { ok: false, plan: null, error: `Plan must contain between 1 and ${MAX_SEGMENTS} steps.` };
    }

    // Clone so unknown properties anywhere on plan, segments, takes, and events survive round-trip.
    const plan = clone(obj);
    plan.format = PLAN_FORMAT;
    plan.version = PLAN_VERSION;
    plan.id = typeof plan.id === 'string' && plan.id.trim() ? plan.id.trim() : makeId('plan');
    plan.name = name;
    plan.description = typeof plan.description === 'string' ? plan.description : '';
    plan.appId = typeof plan.appId === 'string' ? plan.appId : '';
    plan.recurrenceDays = typeof plan.recurrenceDays === 'number' && Number.isFinite(plan.recurrenceDays) && plan.recurrenceDays >= 0
      ? Math.floor(plan.recurrenceDays)
      : 0;
    plan.createdAt = typeof plan.createdAt === 'string' && plan.createdAt ? plan.createdAt : nowIso();
    plan.updatedAt = typeof plan.updatedAt === 'string' && plan.updatedAt ? plan.updatedAt : nowIso();

    const seenSegIds = new Set();
    const seenTakeIds = new Set();
    for (let i = 0; i < plan.segments.length; i++) {
      const rawSeg = plan.segments[i];
      if (!rawSeg || typeof rawSeg !== 'object' || Array.isArray(rawSeg)) {
        return { ok: false, plan: null, error: `Step ${i + 1} must be an object.` };
      }
      if (typeof rawSeg.title !== 'string' || !rawSeg.title.trim()) {
        return { ok: false, plan: null, error: `Step ${i + 1} is missing a title.` };
      }
      const seg = normalizeSegment(rawSeg, i);
      if (seenSegIds.has(seg.id)) {
        return { ok: false, plan: null, error: `Duplicate step id "${seg.id}".` };
      }
      seenSegIds.add(seg.id);

      for (let j = 0; j < seg.takes.length; j++) {
        const take = seg.takes[j];
        if (!take || typeof take !== 'object' || Array.isArray(take)) {
          return { ok: false, plan: null, error: `Step "${seg.title}" has an invalid take at index ${j + 1}.` };
        }
        if (typeof take.id !== 'string' || !take.id.trim()) {
          take.id = makeId('take');
        }
        if (seenTakeIds.has(take.id)) {
          return { ok: false, plan: null, error: `Duplicate take id "${take.id}".` };
        }
        seenTakeIds.add(take.id);
      }
      plan.segments[i] = seg;
    }

    return { ok: true, plan, error: null };
  }

  function validatePlanJson(jsonString) {
    if (typeof jsonString !== 'string' || !jsonString.trim()) {
      return { ok: false, plan: null, error: 'Plan JSON is empty.' };
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch (err) {
      return { ok: false, plan: null, error: `Invalid JSON: ${err.message || 'parse error'}` };
    }
    return validatePlanObject(parsed);
  }

  function generateChapters(plan) {
    const rows = [];
    if (!plan || !Array.isArray(plan.segments)) {
      return { rows, text: '' };
    }
    let cursorSec = 0;
    for (const seg of plan.segments) {
      if (!seg || seg.status !== 'recorded' || !seg.activeTakeId) continue;
      const take = Array.isArray(seg.takes) ? seg.takes.find(t => t && t.id === seg.activeTakeId) : null;
      if (!take) continue;
      const timeSec = round3(cursorSec);
      const timeLabel = fmtChapterTime(timeSec);
      const title = String(seg.title || 'Untitled step').trim() || 'Untitled step';
      rows.push({ timeSec, timeLabel, title, segmentId: seg.id });
      const durSec = Math.max(0, (Number(take.durationMs) || 0) / 1000);
      cursorSec += durSec;
    }
    const text = rows.map(r => `${r.timeLabel} ${r.title}`).join('\n');
    return { rows, text };
  }

  function createPlanEngine(storage, appId = 'app') {
    const safeAppId = String(appId || 'app').replace(/[^a-zA-Z0-9_-]/g, '-');
    const storageKey = `${safeAppId}.cbt.plans.v1`;

    function readState() {
      if (!storage || typeof storage.getItem !== 'function') {
        return { activePlanId: null, plans: [] };
      }
      try {
        const raw = storage.getItem(storageKey);
        if (!raw) return { activePlanId: null, plans: [] };
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return { activePlanId: null, plans: [] };
        const plans = Array.isArray(parsed.plans) ? parsed.plans : [];
        const activePlanId = typeof parsed.activePlanId === 'string' && plans.some(p => p && p.id === parsed.activePlanId)
          ? parsed.activePlanId
          : (plans[0]?.id || null);
        return { activePlanId, plans };
      } catch {
        return { activePlanId: null, plans: [] };
      }
    }

    function writeState(state) {
      if (!storage || typeof storage.setItem !== 'function') return;
      try {
        storage.setItem(storageKey, JSON.stringify(state));
      } catch { /* ignore storage quota errors */ }
    }

    let state = readState();

    function persist() {
      writeState(state);
    }

    function findPlan(planId) {
      if (!planId) return null;
      return state.plans.find(p => p && p.id === planId) || null;
    }

    function findSegment(plan, segId) {
      if (!plan || !Array.isArray(plan.segments)) return null;
      return plan.segments.find(s => s && s.id === segId) || null;
    }

    function nextTakeName(seg) {
      let maxNum = 0;
      for (const t of seg.takes) {
        const m = String(t?.name || '').match(/^Take\s+(\d+)$/i);
        if (m) {
          const n = parseInt(m[1], 10);
          if (n > maxNum) maxNum = n;
        }
      }
      return `Take ${maxNum + 1}`;
    }

    return {
      storageKey,

      reload() {
        state = readState();
        return clone(state.plans);
      },

      listTemplates() {
        return clone(BUILTIN_TEMPLATES);
      },

      listPlans() {
        return clone(state.plans);
      },

      getActivePlan() {
        const found = findPlan(state.activePlanId) || state.plans[0] || null;
        return found ? clone(found) : null;
      },

      getActivePlanId() {
        const found = findPlan(state.activePlanId) || state.plans[0] || null;
        return found ? found.id : null;
      },

      setActivePlan(planId) {
        const found = findPlan(planId);
        if (!found) return null;
        state.activePlanId = found.id;
        persist();
        return clone(found);
      },

      createPlanFromTemplate(templateId, customName) {
        const tpl = BUILTIN_TEMPLATES.find(t => t.id === templateId) || BUILTIN_TEMPLATES[0];
        const ts = nowIso();
        const name = (typeof customName === 'string' && customName.trim())
          ? customName.trim().slice(0, MAX_NAME_LEN)
          : tpl.name;
        const plan = {
          format: PLAN_FORMAT,
          version: PLAN_VERSION,
          id: makeId('plan'),
          name,
          description: tpl.description || '',
          appId: safeAppId,
          recurrenceDays: Number.isFinite(tpl.recurrenceDays) ? tpl.recurrenceDays : 0,
          createdAt: ts,
          updatedAt: ts,
          segments: tpl.segments.map((s, idx) => normalizeSegment({
            id: makeId('seg'),
            title: s.title,
            notes: s.notes || '',
            script: s.script || '',
            route: s.route || '',
            status: 'notRecorded',
            activeTakeId: null,
            takes: []
          }, idx))
        };
        state.plans.push(plan);
        state.activePlanId = plan.id;
        persist();
        return clone(plan);
      },

      deletePlan(planId) {
        const idx = state.plans.findIndex(p => p && p.id === planId);
        if (idx < 0) return false;
        state.plans.splice(idx, 1);
        if (state.activePlanId === planId) {
          state.activePlanId = state.plans[0]?.id || null;
        }
        persist();
        return true;
      },

      updatePlan(planId, patch = {}) {
        const plan = findPlan(planId);
        if (!plan) return null;
        if (Object.prototype.hasOwnProperty.call(patch, 'name') && typeof patch.name === 'string') {
          const trimmed = patch.name.trim().slice(0, MAX_NAME_LEN);
          if (trimmed) plan.name = trimmed;
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'description') && typeof patch.description === 'string') {
          plan.description = patch.description;
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'recurrenceDays')) {
          const n = Number(patch.recurrenceDays);
          if (Number.isFinite(n) && n >= 0) {
            plan.recurrenceDays = Math.floor(n);
          }
        }
        plan.updatedAt = nowIso();
        persist();
        return clone(plan);
      },

      addSegment(planId, seg = {}) {
        const plan = findPlan(planId);
        if (!plan) return null;
        if (plan.segments.length >= MAX_SEGMENTS) return null;
        const newSeg = normalizeSegment({
          ...clone(seg),
          id: seg.id || makeId('seg'),
          title: (typeof seg.title === 'string' && seg.title.trim()) ? seg.title.trim() : `Step ${plan.segments.length + 1}`,
          status: 'notRecorded',
          activeTakeId: null,
          takes: Array.isArray(seg.takes) ? clone(seg.takes) : []
        }, plan.segments.length);
        plan.segments.push(newSeg);
        plan.updatedAt = nowIso();
        persist();
        return clone(newSeg);
      },

      updateSegment(planId, segId, patch = {}) {
        const plan = findPlan(planId);
        const seg = findSegment(plan, segId);
        if (!plan || !seg) return null;
        const allowed = ['title', 'notes', 'script', 'route'];
        for (const k of allowed) {
          if (Object.prototype.hasOwnProperty.call(patch, k) && typeof patch[k] === 'string') {
            if (k === 'title') seg.title = patch[k].trim().slice(0, MAX_TITLE_LEN) || seg.title;
            else if (k === 'route') seg.route = patch[k].trim();
            else seg[k] = patch[k].slice(0, MAX_TEXT_LEN);
          }
        }
        if (Object.prototype.hasOwnProperty.call(patch, 'status') && VALID_STATUSES.includes(patch.status)) {
          seg.status = patch.status;
        }
        plan.updatedAt = nowIso();
        persist();
        return clone(seg);
      },

      moveSegment(planId, segId, delta) {
        const plan = findPlan(planId);
        if (!plan) return null;
        const idx = plan.segments.findIndex(s => s && s.id === segId);
        if (idx < 0) return null;
        const target = idx + Number(delta || 0);
        if (target < 0 || target >= plan.segments.length) return clone(plan);
        const [item] = plan.segments.splice(idx, 1);
        plan.segments.splice(target, 0, item);
        plan.updatedAt = nowIso();
        persist();
        return clone(plan);
      },

      removeSegment(planId, segId) {
        const plan = findPlan(planId);
        if (!plan) return false;
        const idx = plan.segments.findIndex(s => s && s.id === segId);
        if (idx < 0) return false;
        plan.segments.splice(idx, 1);
        plan.updatedAt = nowIso();
        persist();
        return true;
      },

      setSegmentStatus(planId, segId, status) {
        if (!VALID_STATUSES.includes(status)) return null;
        const plan = findPlan(planId);
        const seg = findSegment(plan, segId);
        if (!plan || !seg) return null;
        if (status === 'recorded' && !seg.activeTakeId && seg.takes.length > 0) {
          seg.activeTakeId = seg.takes[seg.takes.length - 1].id;
        }
        if (status === 'recorded' && !seg.activeTakeId) {
          return clone(seg);
        }
        seg.status = status;
        plan.updatedAt = nowIso();
        persist();
        return clone(seg);
      },

      recordTake(planId, segId, takeData = {}) {
        const plan = findPlan(planId);
        const seg = findSegment(plan, segId);
        if (!plan || !seg) return null;
        const take = {
          id: takeData.id || makeId('take'),
          name: (typeof takeData.name === 'string' && takeData.name.trim()) ? takeData.name.trim() : nextTakeName(seg),
          createdAt: takeData.createdAt || nowIso(),
          durationMs: Math.max(0, Math.round(Number(takeData.durationMs) || 0)),
          captureKind: takeData.captureKind === 'events-only' ? 'events-only' : 'video+events',
          fileName: takeData.fileName || '',
          ext: takeData.ext || '',
          sizeBytes: Math.max(0, Math.round(Number(takeData.sizeBytes) || 0)),
          events: takeData.events ? clone(takeData.events) : {
            schemaVersion: 1,
            capture: { width: 0, height: 0, devicePixelRatio: 1, startRoute: seg.route || '/' },
            actions: [],
            moments: []
          }
        };
        seg.takes.push(take);
        seg.activeTakeId = take.id;
        seg.status = 'recorded';
        plan.updatedAt = nowIso();
        persist();
        return clone(take);
      },

      selectTake(planId, segId, takeId) {
        const plan = findPlan(planId);
        const seg = findSegment(plan, segId);
        if (!plan || !seg) return null;
        const exists = seg.takes.some(t => t && t.id === takeId);
        if (!exists) return null;
        seg.activeTakeId = takeId;
        seg.status = 'recorded';
        plan.updatedAt = nowIso();
        persist();
        return clone(seg);
      },

      deleteTake(planId, segId, takeId) {
        const plan = findPlan(planId);
        const seg = findSegment(plan, segId);
        if (!plan || !seg) return null;
        const idx = seg.takes.findIndex(t => t && t.id === takeId);
        if (idx < 0) return null;
        seg.takes.splice(idx, 1);
        if (seg.activeTakeId === takeId) {
          if (seg.takes.length > 0) {
            seg.activeTakeId = seg.takes[seg.takes.length - 1].id;
            seg.status = 'recorded';
          } else {
            seg.activeTakeId = null;
            seg.status = 'notRecorded';
          }
        }
        plan.updatedAt = nowIso();
        persist();
        return clone(seg);
      },

      generateChapters(planOrId) {
        const plan = typeof planOrId === 'string' ? findPlan(planOrId) : planOrId;
        return generateChapters(plan);
      },

      exportPlanJson(planOrId) {
        const plan = typeof planOrId === 'string' ? findPlan(planOrId) : planOrId;
        if (!plan) return '';
        const out = clone(plan);
        out.format = PLAN_FORMAT;
        out.version = PLAN_VERSION;
        return JSON.stringify(out, null, 2);
      },

      importPlanJson(jsonString) {
        const result = validatePlanJson(jsonString);
        if (!result.ok) return result;
        const incoming = result.plan;
        // Avoid overwriting an existing plan ID silently.
        if (state.plans.some(p => p && p.id === incoming.id)) {
          incoming.id = makeId('plan');
        }
        if (!incoming.appId) incoming.appId = safeAppId;
        incoming.updatedAt = nowIso();
        state.plans.push(incoming);
        state.activePlanId = incoming.id;
        persist();
        return { ok: true, plan: clone(incoming), error: null };
      }
    };
  }

  // --- Semantic DOM Event Recorder ---
  const captureState = {
    active: false,
    paused: false,
    startedAt: 0,
    pausedAt: 0,
    pausedMs: 0,
    lastRoute: '/',
    events: null,
    listeners: [],
    onEvent: null
  };

  function nowMs() {
    if (typeof performance !== 'undefined' && typeof performance.now === 'function') {
      return performance.now();
    }
    return Date.now();
  }

  function getElapsedSec() {
    if (!captureState.active) return 0;
    const pausedNow = captureState.pausedAt ? (nowMs() - captureState.pausedAt) : 0;
    return round3(Math.max(0, (nowMs() - captureState.startedAt - captureState.pausedMs - pausedNow) / 1000));
  }

  function recordNavigationIfChanged() {
    if (!captureState.active || captureState.paused || !captureState.events) return;
    const route = currentRoute();
    if (route !== captureState.lastRoute) {
      captureState.lastRoute = route;
      const entry = {
        t: getElapsedSec(),
        kind: 'navigate',
        route,
        x: 0,
        y: 0,
        selector: '',
        label: route,
        tag: '',
        valueSummary: ''
      };
      captureState.events.actions.push(entry);
      if (typeof captureState.onEvent === 'function') captureState.onEvent(entry);
    }
  }

  function normPoint(ev) {
    const w = (typeof window !== 'undefined' && window.innerWidth) || 1;
    const h = (typeof window !== 'undefined' && window.innerHeight) || 1;
    const cx = typeof ev?.clientX === 'number' ? ev.clientX : 0;
    const cy = typeof ev?.clientY === 'number' ? ev.clientY : 0;
    return {
      x: round3(Math.max(0, Math.min(1, cx / w))),
      y: round3(Math.max(0, Math.min(1, cy / h)))
    };
  }

  function pushAction(kind, ev) {
    if (!captureState.active || captureState.paused || !captureState.events) return;
    recordNavigationIfChanged();
    const el = ev?.target;
    if (!el || isIgnoredElement(el)) return;
    const tag = String(el.tagName || '').toLowerCase();
    const pt = normPoint(ev);
    let valueSummary = '';
    if (kind === 'change' || kind === 'input') {
      const type = getAttr(el, 'type').toLowerCase();
      if (type === 'checkbox' || type === 'radio') {
        valueSummary = el.checked ? 'checked' : 'unchecked';
      } else {
        valueSummary = maskSensitiveInput(el, el.value);
      }
    }
    const entry = {
      t: getElapsedSec(),
      kind,
      route: currentRoute(),
      x: pt.x,
      y: pt.y,
      selector: buildSelector(el),
      label: getElementLabel(el),
      tag,
      valueSummary
    };
    captureState.events.actions.push(entry);
    if (typeof captureState.onEvent === 'function') captureState.onEvent(entry);
  }

  function startEventCapture(opts = {}) {
    if (captureState.active) stopEventCapture();
    const route = opts.startRoute || currentRoute();
    captureState.active = true;
    captureState.paused = false;
    captureState.startedAt = nowMs();
    captureState.pausedAt = 0;
    captureState.pausedMs = 0;
    captureState.lastRoute = route;
    captureState.onEvent = typeof opts.onEvent === 'function' ? opts.onEvent : null;
    captureState.events = {
      schemaVersion: 1,
      capture: {
        width: (typeof window !== 'undefined' && window.innerWidth) || 0,
        height: (typeof window !== 'undefined' && window.innerHeight) || 0,
        devicePixelRatio: (typeof window !== 'undefined' && window.devicePixelRatio) || 1,
        startRoute: route
      },
      actions: [],
      moments: []
    };

    if (typeof document !== 'undefined' && typeof document.addEventListener === 'function') {
      const onClick = ev => pushAction('click', ev);
      const onChange = ev => pushAction('change', ev);
      const onSubmit = ev => pushAction('submit', ev);
      const onNav = () => recordNavigationIfChanged();

      document.addEventListener('click', onClick, true);
      document.addEventListener('change', onChange, true);
      document.addEventListener('submit', onSubmit, true);
      captureState.listeners.push(
        () => document.removeEventListener('click', onClick, true),
        () => document.removeEventListener('change', onChange, true),
        () => document.removeEventListener('submit', onSubmit, true)
      );
      if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
        window.addEventListener('popstate', onNav);
        window.addEventListener('hashchange', onNav);
        captureState.listeners.push(
          () => window.removeEventListener('popstate', onNav),
          () => window.removeEventListener('hashchange', onNav)
        );
      }
    }
    return clone(captureState.events);
  }

  function pauseEventCapture() {
    if (!captureState.active || captureState.paused) return false;
    captureState.paused = true;
    captureState.pausedAt = nowMs();
    return true;
  }

  function resumeEventCapture() {
    if (!captureState.active || !captureState.paused) return false;
    captureState.paused = false;
    if (captureState.pausedAt) {
      captureState.pausedMs += nowMs() - captureState.pausedAt;
      captureState.pausedAt = 0;
    }
    return true;
  }

  function markMoment(label) {
    if (!captureState.active || !captureState.events) return null;
    const t = getElapsedSec();
    const route = currentRoute();
    const idx = captureState.events.moments.length + 1;
    const moment = {
      t,
      label: (typeof label === 'string' && label.trim()) ? label.trim().slice(0, 120) : `Moment ${idx}`,
      route
    };
    captureState.events.moments.push(moment);
    if (typeof captureState.onEvent === 'function') captureState.onEvent({ kind: 'moment', ...moment });
    return clone(moment);
  }

  function stopEventCapture() {
    if (!captureState.active) return null;
    recordNavigationIfChanged();
    while (captureState.listeners.length > 0) {
      const cleanup = captureState.listeners.pop();
      try { cleanup(); } catch { /* ignore */ }
    }
    const result = clone(captureState.events);
    captureState.active = false;
    captureState.paused = false;
    captureState.startedAt = 0;
    captureState.pausedAt = 0;
    captureState.pausedMs = 0;
    captureState.events = null;
    captureState.onEvent = null;
    return result;
  }

  function isCapturingEvents() {
    return !!captureState.active;
  }

  function getCaptureStatus() {
    return {
      active: !!captureState.active,
      paused: !!captureState.paused,
      elapsedSec: getElapsedSec(),
      actionCount: captureState.events ? captureState.events.actions.length : 0,
      momentCount: captureState.events ? captureState.events.moments.length : 0
    };
  }

  return {
    PLAN_FORMAT,
    PLAN_VERSION,
    BUILTIN_TEMPLATES,
    createPlanEngine,
    buildSelector,
    maskSensitiveInput,
    generateChapters,
    validatePlanJson,
    startEventCapture,
    pauseEventCapture,
    resumeEventCapture,
    markMoment,
    stopEventCapture,
    isCapturingEvents,
    getCaptureStatus
  };
});
