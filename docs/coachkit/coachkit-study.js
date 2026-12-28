// CoachKit CBT Study Engine — Flashcards & My LMS Integration.
// Converts CBT lesson plans into Flashcards decks and My LMS study topics,
// runs spaced-repetition flip-card review, and tracks XP, ranks, and knowledge points.
// Zero external dependencies. Runs identically in browser or Node tests.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CoachKitStudy = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, () => {
  const MS_PER_DAY = 86400000;
  const BOX_INTERVAL_DAYS = [0, 1, 3, 7, 14, 30];
  const VALID_DIFFICULTIES = ['Easy', 'Medium', 'Hard'];

  const RANK_THRESHOLDS = [
    { rank: 'Apprentice', min: 0 },
    { rank: 'Adept', min: 150 },
    { rank: 'Mage', min: 400 },
    { rank: 'Archmage', min: 1000 }
  ];

  function safeAppId(appId) {
    return String(appId || 'app').replace(/[^a-zA-Z0-9_-]/g, '-');
  }

  function clone(obj) {
    if (obj === undefined) return undefined;
    return JSON.parse(JSON.stringify(obj));
  }

  function slugify(str, fallback = 'study-item') {
    return String(str || '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || fallback;
  }

  function rankForXp(totalXp) {
    const xp = Math.max(0, Number(totalXp) || 0);
    let rank = 'Apprentice';
    for (const r of RANK_THRESHOLDS) {
      if (xp >= r.min) rank = r.rank;
    }
    return rank;
  }

  function xpToNextRank(totalXp) {
    const current = Math.max(0, Math.round(Number(totalXp) || 0));
    const rank = rankForXp(current);
    const idx = RANK_THRESHOLDS.findIndex(r => r.rank === rank);
    const nextDef = idx >= 0 && idx < RANK_THRESHOLDS.length - 1 ? RANK_THRESHOLDS[idx + 1] : null;
    if (!nextDef) {
      return { current, needed: current, pct: 100, rank, next: null };
    }
    const prevMin = RANK_THRESHOLDS[idx].min;
    const span = Math.max(1, nextDef.min - prevMin);
    const pct = Math.max(0, Math.min(100, Math.round(((current - prevMin) / span) * 100)));
    return { current, needed: nextDef.min, pct, rank, next: nextDef.rank };
  }

  function normalizeDifficulty(val) {
    const s = String(val || '').trim().toLowerCase();
    if (s === 'hard') return 'Hard';
    if (s === 'medium') return 'Medium';
    return 'Easy';
  }

  function generateDeckFromPlan(plan, stepFriction = []) {
    if (!plan || !Array.isArray(plan.segments)) {
      return { id: 'deck-empty', deckName: 'Study Deck', category: 'Training', description: '', cards: [] };
    }
    const recorded = plan.segments.filter(s => s && s.status === 'recorded' && s.activeTakeId);
    const sourceSegments = recorded.length > 0 ? recorded : plan.segments.filter(Boolean);
    const frictionList = Array.isArray(stepFriction) ? stepFriction : [];

    const cards = sourceSegments.map(seg => {
      const activeTake = Array.isArray(seg.takes)
        ? seg.takes.find(t => t && t.id === seg.activeTakeId)
        : null;
      const actions = Array.isArray(activeTake?.events?.actions) ? activeTake.events.actions : [];

      const fricScore = frictionList
        .filter(f => f && f.segmentId === seg.id)
        .reduce((max, f) => Math.max(max, Number(f.frictionScore) || 0), 0);

      let difficulty = 'Easy';
      if (fricScore >= 6 || actions.length >= 4) difficulty = 'Hard';
      else if (actions.length >= 2 || fricScore > 0) difficulty = 'Medium';

      const actionSummary = actions.length > 0
        ? ` Steps: ${actions.map(a => `[${a.kind}] ${a.label || a.selector || a.route}`).join(' → ')}.`
        : '';
      const answer = `${String(seg.script || seg.title || '').trim()}${actionSummary}`.trim();

      const hintParts = [];
      if (seg.route) hintParts.push(`Go to ${seg.route}`);
      if (actions[0]?.label) hintParts.push(`Look for "${actions[0].label}"`);
      const hint = hintParts.join(' · ') || 'Review the step inside the Plan tab.';

      return {
        id: `card-${seg.id}`,
        question: `In "${plan.name || 'this plan'}", how do you complete "${seg.title || 'this step'}"?`,
        answer,
        hint,
        difficulty
      };
    });

    return {
      id: `deck-${plan.id || slugify(plan.name)}`,
      deckName: `${plan.name || 'Training Plan'} Flashcards`,
      category: 'Training',
      description: plan.description || `Review cards generated from ${plan.name || 'training plan'}.`,
      planId: plan.id || '',
      cards
    };
  }

  function validateDeckObject(obj) {
    if (!obj || typeof obj !== 'object' || Array.isArray(obj)) {
      return { ok: false, deck: null, error: 'Deck file must contain a JSON object.' };
    }
    const deckName = typeof obj.deckName === 'string' ? obj.deckName.trim() : '';
    if (!deckName) {
      return { ok: false, deck: null, error: 'Deck name (deckName) is required.' };
    }
    if (!Array.isArray(obj.cards) || obj.cards.length === 0) {
      return { ok: false, deck: null, error: 'Deck must contain at least one card in cards[].' };
    }
    const out = clone(obj);
    out.id = typeof out.id === 'string' && out.id.trim() ? out.id.trim() : `deck-${slugify(deckName)}`;
    out.deckName = deckName;
    out.category = typeof out.category === 'string' && out.category.trim() ? out.category.trim() : 'Custom';
    out.description = typeof out.description === 'string' ? out.description : '';

    const normalizedCards = [];
    for (let i = 0; i < obj.cards.length; i++) {
      const c = obj.cards[i];
      if (!c || typeof c !== 'object') {
        return { ok: false, deck: null, error: `Card ${i + 1} must be an object.` };
      }
      const q = typeof c.question === 'string' ? c.question.trim() : '';
      const a = typeof c.answer === 'string' ? c.answer.trim() : '';
      if (!q || !a) {
        return { ok: false, deck: null, error: `Card ${i + 1} requires non-empty question and answer.` };
      }
      const cardOut = clone(c);
      cardOut.id = typeof c.id === 'string' && c.id.trim() ? c.id.trim() : `${out.id}-c${i + 1}`;
      cardOut.question = q;
      cardOut.answer = a;
      cardOut.hint = typeof c.hint === 'string' ? c.hint : '';
      cardOut.difficulty = VALID_DIFFICULTIES.includes(c.difficulty) ? c.difficulty : normalizeDifficulty(c.difficulty);
      normalizedCards.push(cardOut);
    }
    out.cards = normalizedCards;
    return { ok: true, deck: out, error: null };
  }

  function validateDeckJson(jsonString) {
    if (typeof jsonString !== 'string' || !jsonString.trim()) {
      return { ok: false, deck: null, error: 'Deck JSON is empty.' };
    }
    let parsed;
    try {
      parsed = JSON.parse(jsonString);
    } catch (err) {
      return { ok: false, deck: null, error: `Invalid JSON: ${err.message || 'parse error'}` };
    }
    return validateDeckObject(parsed);
  }

  function exportDeckJson(deck) {
    const out = {
      deckName: String(deck?.deckName || 'Custom Deck'),
      category: String(deck?.category || 'Custom'),
      description: String(deck?.description || ''),
      cards: (Array.isArray(deck?.cards) ? deck.cards : []).map(c => ({
        question: String(c?.question || ''),
        answer: String(c?.answer || ''),
        hint: String(c?.hint || ''),
        difficulty: VALID_DIFFICULTIES.includes(c?.difficulty) ? c.difficulty : normalizeDifficulty(c?.difficulty)
      }))
    };
    return JSON.stringify(out, null, 2);
  }

  function recordCardReview(prevState, rating, nowMs = Date.now()) {
    const prev = prevState && typeof prevState === 'object'
      ? prevState
      : { box: 1, nextReviewAt: 0, correct: 0, misses: 0 };
    const r = String(rating || 'good').toLowerCase();
    let box = Math.max(1, Math.min(5, Math.floor(Number(prev.box) || 1)));
    let correct = Math.max(0, Math.floor(Number(prev.correct) || 0));
    let misses = Math.max(0, Math.floor(Number(prev.misses) || 0));
    let nextReviewAt = nowMs;

    if (r === 'again') {
      box = 1;
      misses += 1;
      nextReviewAt = nowMs;
    } else if (r === 'easy') {
      box = Math.min(5, box + 2);
      correct += 1;
      nextReviewAt = nowMs + BOX_INTERVAL_DAYS[box] * MS_PER_DAY;
    } else {
      box = Math.min(5, box + 1);
      correct += 1;
      nextReviewAt = nowMs + BOX_INTERVAL_DAYS[box] * MS_PER_DAY;
    }

    return { box, nextReviewAt, correct, misses, lastReviewedAt: new Date(nowMs).toISOString().replace(/\.\d{3}Z$/, 'Z') };
  }

  function getDueCards(deck, reviewMap = {}, nowMs = Date.now()) {
    if (!deck || !Array.isArray(deck.cards)) return [];
    return deck.cards.filter(c => {
      if (!c) return false;
      const st = reviewMap ? reviewMap[c.id] : null;
      if (!st || !Number.isFinite(Number(st.nextReviewAt))) return true;
      return Number(st.nextReviewAt) <= nowMs;
    });
  }

  function createDeckStore(storage, appId = 'app') {
    const safe = safeAppId(appId);
    const decksKey = `${safe}.cbt.decks.v1`;
    const reviewsKey = `${safe}.cbt.cardReviews.v1`;

    function readJson(key, fallback) {
      if (!storage || typeof storage.getItem !== 'function') return fallback;
      try {
        const raw = storage.getItem(key);
        if (!raw) return fallback;
        const parsed = JSON.parse(raw);
        return parsed ?? fallback;
      } catch {
        return fallback;
      }
    }

    function writeJson(key, val) {
      if (!storage || typeof storage.setItem !== 'function') return;
      try {
        storage.setItem(key, JSON.stringify(val));
      } catch { /* ignore quota */ }
    }

    return {
      listDecks() {
        const list = readJson(decksKey, []);
        return Array.isArray(list) ? clone(list) : [];
      },
      getDeck(id) {
        return this.listDecks().find(d => d && d.id === id) || null;
      },
      saveDeck(deck) {
        if (!deck || !deck.id) return null;
        const list = this.listDecks().filter(d => d && d.id !== deck.id);
        const saved = clone(deck);
        list.unshift(saved);
        writeJson(decksKey, list);
        return clone(saved);
      },
      deleteDeck(id) {
        const list = this.listDecks();
        const next = list.filter(d => d && d.id !== id);
        if (next.length === list.length) return false;
        writeJson(decksKey, next);
        return true;
      },
      getReviews() {
        const map = readJson(reviewsKey, {});
        return map && typeof map === 'object' && !Array.isArray(map) ? clone(map) : {};
      },
      reviewCard(cardId, rating, nowMs = Date.now()) {
        const map = this.getReviews();
        const updated = recordCardReview(map[cardId], rating, nowMs);
        map[cardId] = updated;
        writeJson(reviewsKey, map);
        return clone(updated);
      }
    };
  }

  // --- My LMS Topic Bridge & Gamified XP Progress ---
  function exportPlanAsLmsTopic(plan, opts = {}) {
    const title = String(plan?.name || 'Training Lesson').trim();
    const id = String(opts.id || plan?.id || slugify(title));
    const segments = Array.isArray(plan?.segments) ? plan.segments.filter(Boolean) : [];
    const recorded = segments.filter(s => s.status === 'recorded' && s.activeTakeId);
    const active = recorded.length > 0 ? recorded : segments;

    const totalMs = active.reduce((sum, s) => {
      const t = Array.isArray(s.takes) ? s.takes.find(tk => tk && tk.id === s.activeTakeId) : null;
      return sum + Math.max(0, Number(t?.durationMs) || 0);
    }, 0);
    const estimatedMinutes = Math.max(1, Math.round(totalMs / 60000) || active.length * 2 || 5);

    const contentLines = [];
    const keyTakeaways = [];
    active.forEach((seg, idx) => {
      contentLines.push(`## ${idx + 1}. ${seg.title || 'Step'}`);
      if (seg.route) contentLines.push(`Page: ${seg.route}`);
      if (seg.script) contentLines.push(seg.script);
      contentLines.push('');
      keyTakeaways.push(seg.script ? `${seg.title}: ${seg.script}` : String(seg.title || 'Step'));
    });

    const first = active[0];
    return {
      id,
      subject: opts.subject || 'custom',
      title,
      description: String(plan?.description || `Interactive CBT lesson for ${title}.`),
      tier: Number(opts.tier) || 1,
      xpReward: Number(opts.xpReward) || 100,
      costToUnlock: 0,
      icon: 'book-open',
      estimatedMinutes,
      isCustom: true,
      content: contentLines.join('\n').trim(),
      keyTakeaways,
      challengeTitle: `Practice: ${title}`,
      challengeScenario: first ? `Start at ${first.route || 'the main screen'} and complete "${first.title}".` : `Complete the guided walkthrough for ${title}.`,
      challengeHint: first?.route ? `Navigate to ${first.route} first.` : 'Use the Plan tab to launch Guided Practice or Skill Check.'
    };
  }

  function importLmsTopicToDeck(topicOrJson) {
    let topic = topicOrJson;
    if (typeof topicOrJson === 'string') {
      if (!topicOrJson.trim()) {
        return { ok: false, deck: null, error: 'Topic JSON is empty.' };
      }
      try {
        topic = JSON.parse(topicOrJson);
      } catch (err) {
        return { ok: false, deck: null, error: `Invalid JSON: ${err.message || 'parse error'}` };
      }
    }
    if (!topic || typeof topic !== 'object' || Array.isArray(topic) || !String(topic.title || '').trim()) {
      return { ok: false, deck: null, error: 'Invalid study topic: title is required.' };
    }

    const title = String(topic.title).trim();
    const deckId = `deck-lms-${slugify(topic.id || title)}`;
    const cards = [];

    if (Array.isArray(topic.keyTakeaways)) {
      topic.keyTakeaways.forEach((tk, idx) => {
        const text = String(tk || '').trim();
        if (!text) return;
        const colonIdx = text.indexOf(':');
        const q = colonIdx > 0 && colonIdx < 60
          ? `What is the key takeaway for "${text.slice(0, colonIdx).trim()}"?`
          : `Key takeaway #${idx + 1} from "${title}"?`;
        const a = colonIdx > 0 && colonIdx < 60 ? text.slice(colonIdx + 1).trim() : text;
        cards.push({
          id: `${deckId}-tk${idx + 1}`,
          question: q,
          answer: a || text,
          hint: topic.subject ? `Subject: ${topic.subject}` : '',
          difficulty: 'Easy'
        });
      });
    }

    if (topic.quizQuestion && Array.isArray(topic.quizOptions) && topic.quizOptions.length > 0) {
      const ansIdx = Number(topic.quizAnswerIndex);
      const ansText = Number.isInteger(ansIdx) && topic.quizOptions[ansIdx] != null
        ? String(topic.quizOptions[ansIdx])
        : String(topic.quizOptions[0]);
      const fullAns = topic.quizExplanation ? `${ansText} — ${topic.quizExplanation}` : ansText;
      cards.push({
        id: `${deckId}-quiz`,
        question: String(topic.quizQuestion),
        answer: fullAns,
        hint: `Options: ${topic.quizOptions.join(' | ')}`,
        difficulty: 'Medium'
      });
    }

    if (topic.challengeQuestion && Array.isArray(topic.challengeOptions) && topic.challengeOptions.length > 0) {
      const ansIdx = Number(topic.challengeAnswerIndex);
      const ansText = Number.isInteger(ansIdx) && topic.challengeOptions[ansIdx] != null
        ? String(topic.challengeOptions[ansIdx])
        : String(topic.challengeOptions[0]);
      const fullAns = topic.challengeExplanation ? `${ansText} — ${topic.challengeExplanation}` : ansText;
      cards.push({
        id: `${deckId}-challenge`,
        question: String(topic.challengeQuestion),
        answer: fullAns,
        hint: String(topic.challengeHint || ''),
        difficulty: 'Hard'
      });
    }

    if (cards.length === 0 && topic.description) {
      cards.push({
        id: `${deckId}-overview`,
        question: `Summarize "${title}".`,
        answer: String(topic.description),
        hint: '',
        difficulty: 'Easy'
      });
    }

    if (cards.length === 0) {
      return { ok: false, deck: null, error: 'Topic had no takeaways, quiz, or challenge to convert.' };
    }

    return {
      ok: true,
      deck: {
        id: deckId,
        deckName: `${title} (Study Deck)`,
        category: topic.subject || 'My LMS',
        description: String(topic.description || ''),
        cards
      },
      error: null
    };
  }

  function createEmptyProgress(userId = 'learner') {
    return {
      userId,
      rank: 'Apprentice',
      totalXp: 0,
      knowledgePoints: 0,
      unlockedTopicIds: [],
      completedTopicIds: [],
      log: [],
      lastSyncedAt: null
    };
  }

  function awardStudyXp(progress, { topicId = 'study', minutesStudied = 1, baseXp = 50, completedAt } = {}) {
    const base = progress && typeof progress === 'object' ? clone(progress) : createEmptyProgress();
    const tid = String(topicId || 'study');
    const unlocked = Array.isArray(base.unlockedTopicIds) ? base.unlockedTopicIds : [];
    const completed = Array.isArray(base.completedTopicIds) ? base.completedTopicIds : [];
    const log = Array.isArray(base.log) ? base.log : [];

    const isFirst = !completed.includes(tid);
    const rawBase = Math.max(0, Math.round(Number(baseXp) || 0));
    const xpEarned = isFirst ? rawBase : Math.round(rawBase * 0.25);
    const kpEarned = isFirst ? Math.round(xpEarned / 2) : Math.round(xpEarned / 8);

    const totalXp = Math.max(0, Math.round((Number(base.totalXp) || 0) + xpEarned));
    const knowledgePoints = Math.max(0, Math.round((Number(base.knowledgePoints) || 0) + kpEarned));

    const entry = {
      topicId: tid,
      completedAt: completedAt || new Date().toISOString().replace(/\.\d{3}Z$/, 'Z'),
      minutesStudied: Math.max(1, Math.round(Number(minutesStudied) || 1)),
      xpEarned
    };

    const nextUnlocked = unlocked.includes(tid) ? unlocked : [...unlocked, tid];
    const nextCompleted = isFirst ? [...completed, tid] : completed;

    return {
      ...base,
      rank: rankForXp(totalXp),
      totalXp,
      knowledgePoints,
      unlockedTopicIds: nextUnlocked,
      completedTopicIds: nextCompleted,
      log: [...log, entry]
    };
  }

  function createLmsProgressStore(storage, appId = 'app', userId = 'learner') {
    const key = `${safeAppId(appId)}.cbt.lmsProgress.v1`;

    function getProgress() {
      if (!storage || typeof storage.getItem !== 'function') return createEmptyProgress(userId);
      try {
        const raw = storage.getItem(key);
        if (!raw) return createEmptyProgress(userId);
        const parsed = JSON.parse(raw);
        if (!parsed || typeof parsed !== 'object') return createEmptyProgress(userId);
        return {
          ...createEmptyProgress(userId),
          ...parsed,
          rank: rankForXp(parsed.totalXp)
        };
      } catch {
        return createEmptyProgress(userId);
      }
    }

    function saveProgress(progress) {
      const next = {
        ...createEmptyProgress(userId),
        ...(progress || {}),
        rank: rankForXp(progress?.totalXp)
      };
      if (storage && typeof storage.setItem === 'function') {
        try {
          storage.setItem(key, JSON.stringify(next));
        } catch { /* ignore quota */ }
      }
      return clone(next);
    }

    function resetProgress() {
      return saveProgress(createEmptyProgress(userId));
    }

    return { getProgress, saveProgress, resetProgress };
  }

  // Browser auto-hook: award My LMS XP automatically when an interactive attempt completes.
  if (typeof window !== 'undefined' && typeof window.addEventListener === 'function') {
    window.addEventListener('coachkit:attempt-completed', ev => {
      const detail = ev && ev.detail;
      if (!detail || typeof detail !== 'object') return;
      const cfg = window.CoachKitCbtConfig || {};
      const appId = detail.appId || cfg.appId || 'app';
      const storage = typeof localStorage !== 'undefined' ? localStorage : null;
      if (!storage) return;

      const store = createLmsProgressStore(storage, appId, detail.learner || cfg.currentUser || 'learner');
      const cur = store.getProgress();
      let baseXp = 15;
      if (detail.mode === 'assessment' && detail.passed) baseXp = 100;
      else if (detail.mode === 'guided' && detail.passed) baseXp = 40;
      const mins = Math.max(1, Math.round((Number(detail.totalDurationMs) || 60000) / 60000));
      const updated = awardStudyXp(cur, {
        topicId: detail.planId || 'cbt-practice',
        minutesStudied: mins,
        baseXp
      });
      store.saveProgress(updated);
    });
  }

  return {
    RANK_THRESHOLDS,
    rankForXp,
    xpToNextRank,
    generateDeckFromPlan,
    validateDeckJson,
    exportDeckJson,
    recordCardReview,
    getDueCards,
    createDeckStore,
    exportPlanAsLmsTopic,
    importLmsTopicToDeck,
    createLmsProgressStore,
    awardStudyXp
  };
});
