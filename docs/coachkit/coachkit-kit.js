// CoachKit CBT Privacy Redaction, Timed Captions (SRT/WebVTT) & Demo Kit Builder.
// Detects and masks sensitive data with solid opaque masks, generates subtitle cues
// with change-detection fingerprints, and builds sanitized public Demo Kit deliverables.
// Zero external dependencies. Runs identically in browser or Node tests.
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  if (root) {
    root.CoachKitKit = api;
  }
})(typeof window !== 'undefined' ? window : globalThis, () => {
  const MASK_CLASS = 'cbt-privacy-mask';
  const MASK_ATTR = 'data-cbt-masked';
  const IGNORED_SELECTORS = [
    '#modalCbtCoach',
    '#cbtFloatingHud',
    '#cbtPlayerOverlay',
    '#ckOvRoot',
    '[data-coachkit-ignore]'
  ];

  function luhnValid(rawDigits) {
    const digits = String(rawDigits || '').replace(/\D/g, '');
    if (digits.length < 13 || digits.length > 19) return false;
    let sum = 0;
    let dbl = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let d = digits.charCodeAt(i) - 48;
      if (d < 0 || d > 9) return false;
      if (dbl) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
      dbl = !dbl;
    }
    return sum % 10 === 0;
  }

  function isValidIpv4(ip) {
    const parts = String(ip).split('.');
    if (parts.length !== 4) return false;
    return parts.every(p => {
      if (!/^\d{1,3}$/.test(p)) return false;
      const n = Number(p);
      return n >= 0 && n <= 255;
    });
  }

  function scanSensitiveText(text, customPhrases = []) {
    const src = String(text ?? '');
    if (!src) return [];
    const candidates = [];

    const patterns = [
      { kind: 'token', re: /\beyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{4,}\b/g },
      { kind: 'token', re: /\b(?:sk_live_|sk_test_|ghp_|github_pat_)[A-Za-z0-9_]{12,}\b/g },
      { kind: 'token', re: /\bAKIA[0-9A-Z]{16}\b/g },
      { kind: 'token', re: /\bBearer\s+[A-Za-z0-9\-._~+/]+=*/g },
      { kind: 'email', re: /\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/g },
      { kind: 'ssn', re: /\b\d{3}-\d{2}-\d{4}\b/g },
      { kind: 'ipv4', re: /\b(?:\d{1,3}\.){3}\d{1,3}\b/g, check: isValidIpv4 },
      { kind: 'card', re: /(?<!\d)(?:\d[ -]?){13,18}\d(?!\d)/g, check: luhnValid },
      { kind: 'phone', re: /(?:\+?1[-.\s]?)?(?:\(\d{3}\)|\d{3})[-.\s]\d{3}[-.\s]\d{4}\b/g }
    ];

    for (const p of patterns) {
      let m;
      p.re.lastIndex = 0;
      while ((m = p.re.exec(src)) !== null) {
        const matchStr = m[0];
        if (p.check && !p.check(matchStr)) continue;
        candidates.push({ kind: p.kind, match: matchStr, start: m.index, end: m.index + matchStr.length });
      }
    }

    const phrases = Array.isArray(customPhrases) ? customPhrases : [];
    const lowerSrc = src.toLowerCase();
    for (const rawPhrase of phrases) {
      const phrase = String(rawPhrase || '').trim();
      if (!phrase) continue;
      const lowerPhrase = phrase.toLowerCase();
      let from = 0;
      while (from <= lowerSrc.length - lowerPhrase.length) {
        const idx = lowerSrc.indexOf(lowerPhrase, from);
        if (idx < 0) break;
        candidates.push({
          kind: 'custom',
          match: src.slice(idx, idx + phrase.length),
          start: idx,
          end: idx + phrase.length
        });
        from = idx + phrase.length;
      }
    }

    // Sort by start index ascending, longer match first on tie, and drop overlaps.
    candidates.sort((a, b) => (a.start - b.start) || ((b.end - b.start) - (a.end - a.start)));
    const merged = [];
    for (const c of candidates) {
      if (merged.length > 0 && c.start < merged[merged.length - 1].end) continue;
      merged.push(c);
    }
    return merged;
  }

  function redactText(text, customPhrases = [], replacement = '██████') {
    const src = String(text ?? '');
    const matches = scanSensitiveText(src, customPhrases);
    if (matches.length === 0) return src;
    let out = src;
    for (let i = matches.length - 1; i >= 0; i--) {
      const m = matches[i];
      out = out.slice(0, m.start) + replacement + out.slice(m.end);
    }
    return out;
  }

  function isIgnoredElement(el) {
    if (!el) return true;
    const tag = String(el.tagName || '').toUpperCase();
    if (tag === 'SCRIPT' || tag === 'STYLE' || tag === 'NOSCRIPT' || tag === 'TEMPLATE') return true;
    if (typeof el.closest === 'function') {
      for (const sel of IGNORED_SELECTORS) {
        try {
          if (el.closest(sel)) return true;
        } catch { /* ignore */ }
      }
    }
    return false;
  }

  function scanDomForSensitiveData(rootEl, customPhrases = []) {
    const rootNode = rootEl || (typeof document !== 'undefined' ? document.body : null);
    if (!rootNode || typeof document === 'undefined') return [];
    const results = [];
    const seen = new Set();

    const inputs = rootNode.querySelectorAll ? rootNode.querySelectorAll('input, textarea') : [];
    for (const inp of inputs) {
      if (isIgnoredElement(inp)) continue;
      const val = String(inp.value || '');
      if (!val) continue;
      const matches = scanSensitiveText(val, customPhrases);
      if (matches.length > 0 && !seen.has(inp)) {
        seen.add(inp);
        results.push({ element: inp, kinds: Array.from(new Set(matches.map(m => m.kind))) });
      }
    }

    if (typeof document.createTreeWalker === 'function' && typeof NodeFilter !== 'undefined') {
      const walker = document.createTreeWalker(rootNode, NodeFilter.SHOW_TEXT);
      let node;
      while ((node = walker.nextNode())) {
        const parent = node.parentElement;
        if (!parent || isIgnoredElement(parent) || seen.has(parent)) continue;
        const txt = String(node.nodeValue || '').trim();
        if (!txt) continue;
        const matches = scanSensitiveText(txt, customPhrases);
        if (matches.length > 0) {
          seen.add(parent);
          results.push({ element: parent, kinds: Array.from(new Set(matches.map(m => m.kind))) });
        }
      }
    }
    return results;
  }

  function applyPrivacyMasks(rootEl, customPhrases = []) {
    const found = scanDomForSensitiveData(rootEl, customPhrases);
    const kindsSummary = {};
    let maskedCount = 0;
    for (const item of found) {
      if (item.element && item.element.classList) {
        item.element.classList.add(MASK_CLASS);
        item.element.setAttribute(MASK_ATTR, '1');
        maskedCount += 1;
        for (const k of item.kinds) {
          kindsSummary[k] = (kindsSummary[k] || 0) + 1;
        }
      }
    }
    return { maskedCount, kindsSummary };
  }

  function clearPrivacyMasks(rootEl) {
    const rootNode = rootEl || (typeof document !== 'undefined' ? document.body : null);
    if (!rootNode || typeof rootNode.querySelectorAll !== 'function') return 0;
    const els = rootNode.querySelectorAll(`[${MASK_ATTR}="1"]`);
    let cleared = 0;
    for (const el of els) {
      el.classList.remove(MASK_CLASS);
      el.removeAttribute(MASK_ATTR);
      cleared += 1;
    }
    return cleared;
  }

  function getMaskedCount(rootEl) {
    const rootNode = rootEl || (typeof document !== 'undefined' ? document.body : null);
    if (!rootNode || typeof rootNode.querySelectorAll !== 'function') return 0;
    return rootNode.querySelectorAll(`[${MASK_ATTR}="1"]`).length;
  }

  // --- Timed Captions (SRT / WebVTT) & Mix Fingerprint ---
  function round3(n) {
    const v = Number(n);
    if (!Number.isFinite(v)) return 0;
    return Math.round(v * 1000) / 1000;
  }

  function fmtSubtitleTime(sec, decimalSep) {
    const totalMs = Math.max(0, Math.round((Number(sec) || 0) * 1000));
    const h = Math.floor(totalMs / 3600000);
    const m = Math.floor((totalMs % 3600000) / 60000);
    const s = Math.floor((totalMs % 60000) / 1000);
    const ms = totalMs % 1000;
    return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}${decimalSep}${String(ms).padStart(3, '0')}`;
  }

  function parseSubtitleTime(raw) {
    const m = String(raw || '').trim().match(/^(?:(\d{1,2}):)?(\d{2}):(\d{2})[,.](\d{3})$/);
    if (!m) return null;
    const h = m[1] ? parseInt(m[1], 10) : 0;
    const min = parseInt(m[2], 10);
    const sec = parseInt(m[3], 10);
    const ms = parseInt(m[4], 10);
    return round3(h * 3600 + min * 60 + sec + ms / 1000);
  }

  function splitScriptChunks(text, maxWords = 12, maxChars = 70) {
    const words = String(text || '').replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    if (words.length === 0) return [];
    const chunks = [];
    let current = [];
    let curLen = 0;
    for (const w of words) {
      const nextLen = curLen === 0 ? w.length : curLen + 1 + w.length;
      if (current.length > 0 && (current.length >= maxWords || nextLen > maxChars)) {
        chunks.push(current.join(' '));
        current = [w];
        curLen = w.length;
      } else {
        current.push(w);
        curLen = nextLen;
      }
    }
    if (current.length > 0) chunks.push(current.join(' '));
    return chunks;
  }

  function buildCuesFromPlan(plan, opts = {}) {
    const maxWords = Number.isFinite(opts.maxWords) ? opts.maxWords : 12;
    const maxChars = Number.isFinite(opts.maxChars) ? opts.maxChars : 70;
    const cues = [];
    if (!plan || !Array.isArray(plan.segments)) return cues;

    let cursorSec = 0;
    for (const seg of plan.segments) {
      if (!seg || seg.status !== 'recorded' || !seg.activeTakeId) continue;
      const take = Array.isArray(seg.takes) ? seg.takes.find(t => t && t.id === seg.activeTakeId) : null;
      if (!take) continue;

      const durSec = take.durationMs > 0 ? Math.max(0.5, take.durationMs / 1000) : 2;
      const text = String(seg.script || '').trim() || String(seg.title || 'Step').trim();
      const chunks = splitScriptChunks(text, maxWords, maxChars);
      const totalChars = chunks.reduce((acc, c) => acc + c.length, 0) || 1;

      let localStart = cursorSec;
      for (let i = 0; i < chunks.length; i++) {
        const isLast = i === chunks.length - 1;
        const share = (chunks[i].length / totalChars) * durSec;
        const localEnd = isLast ? (cursorSec + durSec) : (localStart + share);
        cues.push({
          id: `cue-${cues.length + 1}`,
          startSec: round3(localStart),
          endSec: round3(localEnd),
          text: chunks[i],
          segmentId: seg.id
        });
        localStart = localEnd;
      }
      cursorSec += durSec;
    }
    return cues;
  }

  function formatSrt(cues = []) {
    return (Array.isArray(cues) ? cues : [])
      .filter(c => c && c.text)
      .map((c, idx) => `${idx + 1}\n${fmtSubtitleTime(c.startSec, ',')} --> ${fmtSubtitleTime(c.endSec, ',')}\n${c.text}`)
      .join('\n\n');
  }

  function formatVtt(cues = []) {
    const body = (Array.isArray(cues) ? cues : [])
      .filter(c => c && c.text)
      .map(c => `${fmtSubtitleTime(c.startSec, '.')} --> ${fmtSubtitleTime(c.endSec, '.')}\n${c.text}`)
      .join('\n\n');
    return body ? `WEBVTT\n\n${body}` : 'WEBVTT';
  }

  function parseSubtitles(raw) {
    const cleaned = String(raw || '').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n').replace(/\r/g, '\n').trim();
    if (!cleaned) return [];
    const blocks = cleaned.split(/\n{2,}/);
    const cues = [];
    for (const block of blocks) {
      const lines = block.split('\n').map(l => l.trimEnd());
      if (lines.length === 0) continue;
      if (lines[0].trim().startsWith('WEBVTT')) continue;
      let timeLineIdx = lines.findIndex(l => l.includes('-->'));
      if (timeLineIdx < 0) continue;
      const [rawStart, rawEnd] = lines[timeLineIdx].split('-->').map(p => p.trim().split(/\s+/)[0]);
      const startSec = parseSubtitleTime(rawStart);
      const endSec = parseSubtitleTime(rawEnd);
      if (startSec === null || endSec === null) continue;
      const text = lines.slice(timeLineIdx + 1).join('\n').trim();
      if (!text) continue;
      cues.push({
        id: `cue-${cues.length + 1}`,
        startSec,
        endSec,
        text
      });
    }
    return cues;
  }

  function computePlanMixFingerprint(plan) {
    const parts = [];
    if (plan && Array.isArray(plan.segments)) {
      for (const seg of plan.segments) {
        if (!seg || seg.status !== 'recorded' || !seg.activeTakeId) continue;
        const take = Array.isArray(seg.takes) ? seg.takes.find(t => t && t.id === seg.activeTakeId) : null;
        if (!take) continue;
        parts.push([
          seg.id || '',
          seg.activeTakeId || '',
          Math.max(0, Math.round(Number(take.durationMs) || 0)),
          String(seg.script || '')
        ].join('|'));
      }
    }
    const payload = parts.join('\n');

    // Deterministic 64-bit FNV-1a implemented with two 32-bit unsigned hashes.
    let h1 = 0x811c9dc5;
    let h2 = 0x811c9dc5 ^ 0x9e3779b9;
    for (let i = 0; i < payload.length; i++) {
      const ch = payload.charCodeAt(i);
      h1 ^= ch;
      h1 = Math.imul(h1, 0x01000193) >>> 0;
      h2 ^= (ch + (i & 0xff)) & 0xff;
      h2 = Math.imul(h2, 0x01000193) >>> 0;
    }
    return `mix1:${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}`;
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

  function buildDemoKitFiles(plan, opts = {}) {
    const name = String(plan?.name || 'training-plan').trim() || 'training-plan';
    const slug = name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'training-plan';
    const mixFingerprint = computePlanMixFingerprint(plan);

    const recordedSegments = [];
    const chapterLines = [];
    let cursorSec = 0;

    if (plan && Array.isArray(plan.segments)) {
      for (const seg of plan.segments) {
        if (!seg || seg.status !== 'recorded' || !seg.activeTakeId) continue;
        const take = Array.isArray(seg.takes) ? seg.takes.find(t => t && t.id === seg.activeTakeId) : null;
        if (!take) continue;

        chapterLines.push(`${fmtChapterTime(cursorSec)} ${seg.title || 'Step'}`);
        const sanitizedTake = {
          id: take.id,
          name: take.name,
          createdAt: take.createdAt,
          durationMs: take.durationMs || 0,
          captureKind: take.captureKind || 'video+events',
          events: take.events || { schemaVersion: 1, actions: [], moments: [] }
        };
        // Strip private notes and inactive/stashed takes from public deliverables.
        recordedSegments.push({
          id: seg.id,
          title: seg.title,
          script: seg.script || '',
          route: seg.route || '',
          status: 'recorded',
          activeTakeId: take.id,
          takes: [sanitizedTake]
        });
        cursorSec += Math.max(0, (Number(take.durationMs) || 0) / 1000);
      }
    }

    const sanitizedPlan = {
      format: 'coachkit-cbt-plan',
      version: 1,
      id: plan?.id || '',
      name,
      description: plan?.description || '',
      appId: plan?.appId || '',
      recurrenceDays: Number(plan?.recurrenceDays) || 0,
      segments: recordedSegments
    };

    const cues = buildCuesFromPlan(plan, opts);
    const vtt = formatVtt(cues);
    const srt = formatSrt(cues);
    const chapters = chapterLines.join('\n');

    const mdLines = [`# ${name}`, ''];
    if (plan?.description) {
      mdLines.push(plan.description, '');
    }
    if (chapterLines.length > 0) {
      mdLines.push('## Chapters', '');
      for (const line of chapterLines) {
        mdLines.push(`- ${line}`);
      }
      mdLines.push('');
    }
    mdLines.push('## Steps', '');
    recordedSegments.forEach((seg, idx) => {
      mdLines.push(`### ${idx + 1}. ${seg.title}`, '');
      if (seg.route) mdLines.push(`**Page:** \`${seg.route}\``, '');
      if (seg.script) mdLines.push(seg.script, '');
      const actions = seg.takes[0]?.events?.actions || [];
      if (actions.length > 0) {
        mdLines.push('**Actions:**', '');
        actions.forEach((a, ai) => {
          mdLines.push(`${ai + 1}. [${a.kind}] ${a.label || a.selector || a.route}`);
        });
        mdLines.push('');
      }
    });
    const guideMarkdown = mdLines.join('\n');

    const files = [
      { key: 'planJson', fileName: `${slug}.coachkit-plan.json`, mimeType: 'application/json', content: JSON.stringify(sanitizedPlan, null, 2) },
      { key: 'vtt', fileName: `${slug}.vtt`, mimeType: 'text/vtt;charset=utf-8', content: vtt },
      { key: 'srt', fileName: `${slug}.srt`, mimeType: 'application/x-subrip;charset=utf-8', content: srt },
      { key: 'chapters', fileName: `${slug}-chapters.txt`, mimeType: 'text/plain;charset=utf-8', content: chapters },
      { key: 'guideMarkdown', fileName: `${slug}-guide.md`, mimeType: 'text/markdown;charset=utf-8', content: guideMarkdown }
    ];

    return { slug, mixFingerprint, files };
  }

  return {
    luhnValid,
    scanSensitiveText,
    redactText,
    scanDomForSensitiveData,
    applyPrivacyMasks,
    clearPrivacyMasks,
    getMaskedCount,
    buildCuesFromPlan,
    formatSrt,
    formatVtt,
    parseSubtitles,
    computePlanMixFingerprint,
    buildDemoKitFiles
  };
});
