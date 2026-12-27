/**
 * CodeFrame — Zero-Dependency Direct HTML5 Canvas 2D Code Image Studio
 * - Safe detached DOMParser tokenization from Highlight.js (never injects raw HTML)
 * - Single-source scene layout shared 1:1 between Canvas 2D (2x/3x) and XML-safe SVG
 * - Real-time Secret Shield with true text omission inside SVG exports
 * - 5-state interactive line storytelling, multi-file tabs, drag-and-drop auto-shield
 * - Zero-login gzip URL-hash sharing + localStorage preferences + Asset Studio (?assets=1)
 */
(function () {
  'use strict';

  /* ── Constants & Configuration ─────────────────────────────────────────── */
  const STORAGE_KEY = 'codeframe.prefs.v1';
  const MAX_TABS = 4;
  const MAX_FILE_BYTES = 250 * 1024;
  const TAB_SIZE = 2;

  const THEMES = window.CODEFRAME_THEMES || [];
  const THEME_MAP = window.CODEFRAME_THEME_MAP || {};
  const DEFAULT_THEME_ID = 'obsidian';

  const LINE_STATES = ['normal', 'highlight', 'dim', 'added', 'removed'];
  const LINE_STATE_CODE = { normal: 0, highlight: 1, dim: 2, added: 3, removed: 4 };
  const CODE_TO_LINE_STATE = ['normal', 'highlight', 'dim', 'added', 'removed'];

  const FONT_STACKS = {
    'JetBrains Mono': "'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    'Fira Code': "'Fira Code', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace",
    'System Mono': "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', monospace"
  };

  // Top 25 languages + Auto-detect (all bundled in highlight.js 11.11.1 common)
  const LANGUAGES = [
    { id: 'auto', label: 'Auto-detect' },
    { id: 'javascript', label: 'JavaScript' },
    { id: 'typescript', label: 'TypeScript' },
    { id: 'python', label: 'Python' },
    { id: 'java', label: 'Java' },
    { id: 'csharp', label: 'C#' },
    { id: 'cpp', label: 'C++' },
    { id: 'c', label: 'C' },
    { id: 'go', label: 'Go' },
    { id: 'rust', label: 'Rust' },
    { id: 'php', label: 'PHP' },
    { id: 'ruby', label: 'Ruby' },
    { id: 'swift', label: 'Swift' },
    { id: 'kotlin', label: 'Kotlin' },
    { id: 'sql', label: 'SQL' },
    { id: 'bash', label: 'Bash / Shell' },
    { id: 'json', label: 'JSON' },
    { id: 'yaml', label: 'YAML' },
    { id: 'xml', label: 'HTML / XML' },
    { id: 'css', label: 'CSS' },
    { id: 'scss', label: 'SCSS' },
    { id: 'markdown', label: 'Markdown' },
    { id: 'graphql', label: 'GraphQL' },
    { id: 'ini', label: 'INI / .env' },
    { id: 'diff', label: 'Diff' },
    { id: 'plaintext', label: 'Plain Text' }
  ];

  const LANG_LABEL_MAP = Object.fromEntries(LANGUAGES.map((l) => [l.id, l.label]));
  const VALID_LANGS = new Set(LANGUAGES.map((l) => l.id));

  const EXT_TO_LANG = {
    js: 'javascript', mjs: 'javascript', cjs: 'javascript', jsx: 'javascript',
    ts: 'typescript', mts: 'typescript', cts: 'typescript', tsx: 'typescript',
    py: 'python', java: 'java', cs: 'csharp',
    cpp: 'cpp', cc: 'cpp', cxx: 'cpp', hpp: 'cpp',
    c: 'c', h: 'c', go: 'go', rs: 'rust', php: 'php',
    rb: 'ruby', swift: 'swift', kt: 'kotlin', kts: 'kotlin',
    sql: 'sql', sh: 'bash', bash: 'bash', zsh: 'bash',
    json: 'json', yml: 'yaml', yaml: 'yaml',
    html: 'xml', htm: 'xml', xml: 'xml', svg: 'xml',
    css: 'css', scss: 'scss', md: 'markdown', markdown: 'markdown',
    graphql: 'graphql', gql: 'graphql',
    env: 'ini', ini: 'ini', toml: 'ini', cfg: 'ini', conf: 'ini',
    diff: 'diff', patch: 'diff', txt: 'plaintext',
    dockerfile: 'bash'
  };

  // Realistic 12-line first-load showcase snippet (fake credentials)
  const SHOWCASE_SNIPPET = [
    '// Initialize client with runtime credentials',
    'const client = createClient({',
    "  baseUrl: 'https://api.acme-dev.io/v2',",
    "  apiKey: 'sk_live_98a7f6d5c4b3a210fe9d',",
    "  supportEmail: 'alerts@acme-dev.io',",
    '  timeoutMs: 8000,',
    '});',
    '',
    'export async function syncOrg(orgId) {',
    '  const res = await client.post(`/orgs/${orgId}/sync`);',
    '  if (!res.ok) throw new Error(`Sync failed: ${res.status}`);',
    '  return res.json();',
    '}'
  ].join('\n');

  const DIFF_DEMO_SNIPPET = [
    '// Harden webhook auth & strip legacy static token',
    'const WEBHOOK_IP = "203.0.113.42";',
    'const headers = {',
    '  Authorization: "Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9",',
    '  "X-Legacy-Key": "ghp_a1b2c3d4e5f6g7h8i9j0k1l2m3n4",',
    '  "X-Signature": signPayload(body, env.WEBHOOK_SECRET),',
    '};',
    '',
    'export function verifySender(req) {',
    '  const envPassword = "PASSWORD=super_secret_demo_pass";',
    '  return req.ip === WEBHOOK_IP && hasValidHmac(req);',
    '}'
  ].join('\n');

  const LIGHT_DEMO_SNIPPET = [
    '// Zero-dependency client-side image export',
    'export function exportCanvasPng(canvas, scale = 2) {',
    '  return new Promise((resolve, reject) => {',
    '    canvas.toBlob((blob) => {',
    '      if (!blob) return reject(new Error("Export failed"));',
    '      resolve({ blob, scale, bytes: blob.size });',
    "    }, 'image/png');",
    '  });',
    '}'
  ].join('\n');

  /* ── Secret Shield Rule Registry ───────────────────────────────────────── */
  const SECRET_RULES = [
    {
      kind: 'api_key',
      regex: /\b(sk_(?:live|test)_[A-Za-z0-9_-]{8,})\b/g,
      group: 1
    },
    {
      kind: 'api_key',
      regex: /\b(sk-[A-Za-z0-9_-]{16,})\b/g,
      group: 1
    },
    {
      kind: 'github_token',
      regex: /\b(gh[opusr]_[A-Za-z0-9]{16,}|github_pat_[A-Za-z0-9_]{20,})\b/g,
      group: 1
    },
    {
      kind: 'google_key',
      regex: /\b(AIza[0-9A-Za-z_-]{20,})\b/g,
      group: 1
    },
    {
      kind: 'aws_key',
      regex: /\b(AKIA[0-9A-Z]{16})\b/g,
      group: 1
    },
    {
      kind: 'slack_token',
      regex: /\b(xox[baprs]-[A-Za-z0-9-]{10,})\b/g,
      group: 1
    },
    {
      kind: 'bearer',
      regex: /\bBearer\s+([A-Za-z0-9._~+/=-]{12,})/gi,
      group: 1
    },
    {
      kind: 'assignment',
      regex: /\b(?:API_?KEY|APIKEY|PASSWORD|PASSWD|PWD|SECRET|TOKEN|ACCESS_KEY|PRIVATE_KEY|CLIENT_SECRET|AUTH_TOKEN|DATABASE_URL)\s*[:=]\s*(['"`]?)([^\s'"`,;}\])]{4,})\1/gi,
      group: 2
    },
    {
      kind: 'email',
      regex: /\b([A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,})\b/g,
      group: 1
    },
    {
      kind: 'ipv4',
      regex: /\b((?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d))\b/g,
      group: 1,
      boundaryCheck: (line, start, end) => {
        const prev = start > 0 ? line[start - 1] : '';
        const next = end < line.length ? line[end] : '';
        if (prev === '.' || next === '.' || /[A-Za-z0-9_]/.test(prev) || /[A-Za-z0-9_]/.test(next)) {
          return false;
        }
        return true;
      }
    }
  ];

  /* ── Default State ─────────────────────────────────────────────────────── */
  function createDefaultState() {
    return {
      workspaceTheme: 'dark',
      theme: DEFAULT_THEME_ID,
      aspectRatio: 'auto',
      padding: 48,
      radius: 14,
      fontSize: 14,
      fontFamily: 'JetBrains Mono',
      windowControls: 'dots',
      showLineNumbers: true,
      showTabs: true,
      softWrap: true,
      blurSecrets: true,
      exportScale: 2,
      footerHandle: '',
      activeTabIndex: 0,
      tabs: [
        {
          id: 'tab-1',
          name: 'api-client.js',
          language: 'auto',
          code: SHOWCASE_SNIPPET,
          // 0-indexed logical lines: line 10 highlight, line 11 git added (+)
          marks: { 9: 'highlight', 10: 'added' }
        }
      ]
    };
  }

  let state = createDefaultState();
  let lastLayout = null;
  let lastDetectedLang = 'javascript';
  let lastSecretCount = 0;
  let rafId = null;
  let dragDepth = 0;
  let editingTabId = null;
  let tabIdSeq = 2;

  /* ── DOM References ────────────────────────────────────────────────────── */
  const el = {
    html: document.documentElement,
    themeColorMeta: document.getElementById('themeColorMeta'),
    assetStudioBar: document.getElementById('assetStudioBar'),
    assetExportOgBtn: document.getElementById('assetExportOgBtn'),
    assetExportHeroBtn: document.getElementById('assetExportHeroBtn'),
    assetExportDiffBtn: document.getElementById('assetExportDiffBtn'),
    assetExportLightBtn: document.getElementById('assetExportLightBtn'),
    assetExportAllBtn: document.getElementById('assetExportAllBtn'),

    workspaceThemeBtn: document.getElementById('workspaceThemeBtn'),
    copyLinkBtn: document.getElementById('copyLinkBtn'),
    copyImageBtn: document.getElementById('copyImageBtn'),
    exportMenuBtn: document.getElementById('exportMenuBtn'),
    exportMenu: document.getElementById('exportMenu'),
    downloadPngBtn: document.getElementById('downloadPngBtn'),
    downloadSvgBtn: document.getElementById('downloadSvgBtn'),
    copyAltMdBtn: document.getElementById('copyAltMdBtn'),
    scaleBtns: Array.from(document.querySelectorAll('.scale-btn')),

    shieldCard: document.getElementById('shieldCard'),
    blurSecretsToggle: document.getElementById('blurSecretsToggle'),
    secretCountPill: document.getElementById('secretCountPill'),

    themeGrid: document.getElementById('themeGrid'),
    activeThemeName: document.getElementById('activeThemeName'),
    aspectBtns: Array.from(document.querySelectorAll('.aspect-btn')),
    paddingRange: document.getElementById('paddingRange'),
    paddingValue: document.getElementById('paddingValue'),
    radiusRange: document.getElementById('radiusRange'),
    radiusValue: document.getElementById('radiusValue'),

    windowBtns: Array.from(document.querySelectorAll('.window-btn')),
    languageSelect: document.getElementById('languageSelect'),
    fontSelect: document.getElementById('fontSelect'),
    fontSizeRange: document.getElementById('fontSizeRange'),
    fontSizeValue: document.getElementById('fontSizeValue'),
    exportScaleReadout: document.getElementById('exportScaleReadout'),
    footerHandleInput: document.getElementById('footerHandleInput'),
    lineNumbersToggle: document.getElementById('lineNumbersToggle'),
    showTabsToggle: document.getElementById('showTabsToggle'),
    softWrapToggle: document.getElementById('softWrapToggle'),

    previewCanvas: document.getElementById('previewCanvas'),
    dimensionsReadout: document.getElementById('dimensionsReadout'),
    detectedLangBadge: document.getElementById('detectedLangBadge'),
    lineMarksSummary: document.getElementById('lineMarksSummary'),
    shortcutsOpenBtn: document.getElementById('shortcutsOpenBtn'),

    tabsList: document.getElementById('tabsList'),
    addTabBtn: document.getElementById('addTabBtn'),
    fileInput: document.getElementById('fileInput'),
    loadFileBtn: document.getElementById('loadFileBtn'),
    clearMarksBtn: document.getElementById('clearMarksBtn'),
    lineGutter: document.getElementById('lineGutter'),
    codeInput: document.getElementById('codeInput'),

    dropOverlay: document.getElementById('dropOverlay'),
    shortcutsDialog: document.getElementById('shortcutsDialog'),
    shortcutsCloseBtn: document.getElementById('shortcutsCloseBtn'),
    toastRegion: document.getElementById('toastRegion')
  };

  /* ── Helpers ───────────────────────────────────────────────────────────── */
  function clamp(num, min, max, fallback) {
    const n = Number(num);
    if (!Number.isFinite(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function activeTab() {
    if (!state.tabs.length) {
      state.tabs = createDefaultState().tabs;
    }
    state.activeTabIndex = clamp(state.activeTabIndex, 0, state.tabs.length - 1, 0);
    return state.tabs[state.activeTabIndex];
  }

  function getTheme() {
    return THEME_MAP[state.theme] || THEMES[0];
  }

  function normalizeNewlines(text) {
    return String(text || '').replace(/\r\n?/g, '\n');
  }

  function expandTabs(text, startCol) {
    let col = startCol || 0;
    let out = '';
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (ch === '\t') {
        const spaces = TAB_SIZE - (col % TAB_SIZE);
        out += ' '.repeat(spaces);
        col += spaces;
      } else {
        out += ch;
        col += 1;
      }
    }
    return { text: out, col };
  }

  function escapeXml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function sanitizeFilename(name, ext) {
    const base = String(name || 'snippet')
      .replace(/\.[^.]+$/, '')
      .replace(/[^a-zA-Z0-9_-]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 48);
    return `${base || 'snippet'}-codeframe.${ext}`;
  }

  function segmentGraphemes(text) {
    if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
      const seg = new Intl.Segmenter(undefined, { granularity: 'grapheme' });
      return Array.from(seg.segment(text), (s) => s.segment);
    }
    return Array.from(text);
  }

  function detectLanguageFromFilename(filename) {
    const lower = String(filename || '').toLowerCase();
    if (lower === 'dockerfile' || lower.endsWith('/dockerfile')) return 'bash';
    if (lower === '.env' || lower.startsWith('.env.') || lower.includes('.env')) return 'ini';
    const dot = lower.lastIndexOf('.');
    if (dot >= 0) {
      const ext = lower.slice(dot + 1);
      if (EXT_TO_LANG[ext]) return EXT_TO_LANG[ext];
    }
    return 'auto';
  }

  function getFontString(size, weight) {
    const stack = FONT_STACKS[state.fontFamily] || FONT_STACKS['JetBrains Mono'];
    return `${weight || 400} ${size}px ${stack}`;
  }

  /* ── Toast Notifications ───────────────────────────────────────────────── */
  function showToast(message, variant) {
    const toast = document.createElement('div');
    toast.className = `toast${variant ? ` toast-${variant}` : ''}`;
    toast.setAttribute('role', variant === 'error' ? 'alert' : 'status');
    toast.textContent = message;
    el.toastRegion.appendChild(toast);
    window.setTimeout(() => {
      toast.style.opacity = '0';
      toast.style.transition = 'opacity 180ms ease';
      window.setTimeout(() => toast.remove(), 200);
    }, 2800);
  }

  /* ── Secret Shield Detection Engine ────────────────────────────────────── */
  function detectSecretsInLine(lineText) {
    const matches = [];
    for (const rule of SECRET_RULES) {
      rule.regex.lastIndex = 0;
      let m;
      while ((m = rule.regex.exec(lineText)) !== null) {
        const value = m[rule.group];
        if (!value) continue;
        // Locate exact capture group offset within m[0]
        const relOffset = rule.group === 0 ? 0 : m[0].lastIndexOf(value);
        const start = m.index + Math.max(0, relOffset);
        const end = start + value.length;
        if (rule.boundaryCheck && !rule.boundaryCheck(lineText, start, end)) {
          continue;
        }
        matches.push({ start, end, kind: rule.kind });
        if (m[0].length === 0) rule.regex.lastIndex += 1;
      }
    }
    if (!matches.length) return [];

    // Sort and merge overlapping spans so a secret matched by two rules counts once
    matches.sort((a, b) => a.start - b.start || b.end - a.end);
    const merged = [matches[0]];
    for (let i = 1; i < matches.length; i++) {
      const prev = merged[merged.length - 1];
      const cur = matches[i];
      if (cur.start <= prev.end) {
        if (cur.end > prev.end) prev.end = cur.end;
      } else {
        merged.push({ ...cur });
      }
    }
    return merged;
  }

  function redactRawText(code) {
    const lines = normalizeNewlines(code).split('\n');
    return lines
      .map((rawLine) => {
        const expanded = expandTabs(rawLine, 0).text;
        const spans = detectSecretsInLine(expanded);
        if (!spans.length) return rawLine;
        let out = '';
        let pos = 0;
        for (const s of spans) {
          out += expanded.slice(pos, s.start) + '[REDACTED]';
          pos = s.end;
        }
        out += expanded.slice(pos);
        return out;
      })
      .join('\n');
  }

  /* ── Safe Highlight.js Tokenizer (Detached DOMParser) ──────────────────── */
  function mapHljsClassToRole(className) {
    if (!className) return 'plain';
    const classes = String(className).split(/\s+/);
    for (let i = classes.length - 1; i >= 0; i--) {
      const c = classes[i];
      if (!c.startsWith('hljs-')) continue;
      const base = c.slice(5).replace(/_+$/, '');
      if (base === 'keyword' || base === 'selector-tag') return 'keyword';
      if (base === 'string' || base === 'template-variable') return 'string';
      if (base === 'number') return 'number';
      if (base === 'comment' || base === 'quote') return 'comment';
      if (base === 'title' || base === 'section') return 'title';
      if (base === 'type' || base === 'class' || base === 'params') return 'type';
      if (base === 'attr' || base === 'attribute' || base === 'selector-attr' || base === 'property') return 'attr';
      if (base === 'variable' || base === 'subst') return 'variable';
      if (base === 'built_in' || base === 'builtin-name') return 'built_in';
      if (base === 'literal' || base === 'boolean') return 'literal';
      if (base === 'meta' || base === 'doctag' || base === 'meta-keyword') return 'meta';
      if (base === 'operator' || base === 'punctuation') return 'operator';
      if (base === 'regexp') return 'regexp';
      if (base === 'name' || base === 'tag') return 'tag';
      if (base === 'symbol' || base === 'bullet' || base === 'link') return 'symbol';
      if (base === 'addition') return 'addition';
      if (base === 'deletion') return 'deletion';
    }
    return 'plain';
  }

  function tokenizeCodeSafe(rawCode, requestedLang) {
    const normalized = normalizeNewlines(rawCode);
    const plainLines = normalized.split('\n').map((l) => expandTabs(l, 0).text);
    const hljs = window.hljs;

    if (!hljs || typeof hljs.highlight !== 'function') {
      return {
        detectedLang: requestedLang === 'auto' ? 'plaintext' : requestedLang,
        lines: plainLines.map((text) => ({
          raw: text,
          tokens: text ? [{ text, role: 'plain' }] : []
        }))
      };
    }

    let resultHtml = '';
    let detected = requestedLang;
    try {
      if (requestedLang && requestedLang !== 'auto' && hljs.getLanguage(requestedLang)) {
        const res = hljs.highlight(normalized, { language: requestedLang, ignoreIllegals: true });
        resultHtml = res.value;
        detected = requestedLang;
      } else {
        const subset = LANGUAGES.filter((l) => l.id !== 'auto' && l.id !== 'plaintext' && hljs.getLanguage(l.id)).map((l) => l.id);
        const res = hljs.highlightAuto(normalized, subset);
        resultHtml = res.value;
        detected = res.language || 'plaintext';
      }
    } catch (_err) {
      return {
        detectedLang: 'plaintext',
        lines: plainLines.map((text) => ({
          raw: text,
          tokens: text ? [{ text, role: 'plain' }] : []
        }))
      };
    }

    // Parse inside an inert detached document — zero script execution, zero live innerHTML
    const parser = new DOMParser();
    const doc = parser.parseFromString(`<pre>${resultHtml}</pre>`, 'text/html');
    const root = doc.body.firstChild;

    const lines = [[]];
    let col = 0;

    function pushSegment(text, role) {
      const parts = text.split('\n');
      for (let i = 0; i < parts.length; i++) {
        if (i > 0) {
          lines.push([]);
          col = 0;
        }
        const chunk = parts[i];
        if (!chunk) continue;
        const expanded = expandTabs(chunk, col);
        col = expanded.col;
        const cur = lines[lines.length - 1];
        if (cur.length && cur[cur.length - 1].role === role) {
          cur[cur.length - 1].text += expanded.text;
        } else {
          cur.push({ text: expanded.text, role });
        }
      }
    }

    function walk(node, activeRole) {
      if (node.nodeType === Node.TEXT_NODE) {
        pushSegment(node.nodeValue || '', activeRole);
        return;
      }
      if (node.nodeType === Node.ELEMENT_NODE) {
        const nextRole = node.className ? mapHljsClassToRole(node.className) : activeRole;
        const effectiveRole = nextRole === 'plain' ? activeRole : nextRole;
        const children = node.childNodes;
        for (let i = 0; i < children.length; i++) {
          walk(children[i], effectiveRole);
        }
      }
    }

    if (root) walk(root, 'plain');

    // Keep exact line parity with normalized input
    while (lines.length < plainLines.length) lines.push([]);
    const structured = plainLines.map((raw, idx) => ({
      raw,
      tokens: lines[idx] || []
    }));

    return { detectedLang: detected, lines: structured };
  }

  /* ── Scene Layout Engine (Single Source of Truth: Canvas + SVG) ────────── */
  function truncateToWidth(ctx, text, maxWidth) {
    if (ctx.measureText(text).width <= maxWidth) return text;
    const ellipsis = '…';
    const eW = ctx.measureText(ellipsis).width;
    let out = '';
    for (const g of segmentGraphemes(text)) {
      if (ctx.measureText(out + g).width + eW > maxWidth) break;
      out += g;
    }
    return out + ellipsis;
  }

  function wrapLogicalLine(tokens, maxCodeWidth, softWrap, ctx) {
    // Flatten tokens into grapheme units carrying exact UTF-16 char indices
    const units = [];
    let charIdx = 0;
    for (const tok of tokens) {
      const graphemes = segmentGraphemes(tok.text);
      for (const g of graphemes) {
        const w = ctx.measureText(g).width;
        units.push({
          text: g,
          role: tok.role,
          start: charIdx,
          end: charIdx + g.length,
          w
        });
        charIdx += g.length;
      }
    }

    if (!units.length) {
      return [{ startChar: 0, endChar: 0, segments: [], width: 0 }];
    }

    if (!softWrap || maxCodeWidth <= 40) {
      const width = units.reduce((acc, u) => acc + u.w, 0);
      return [{
        startChar: 0,
        endChar: charIdx,
        segments: mergeUnitSegments(units),
        width
      }];
    }

    const wrappedRows = [];
    let rowUnits = [];
    let rowW = 0;
    let lastSpaceIdx = -1;

    function flushRow(cutCount) {
      const slice = rowUnits.slice(0, cutCount);
      const width = slice.reduce((acc, u) => acc + u.w, 0);
      const startChar = slice.length ? slice[0].start : 0;
      const endChar = slice.length ? slice[slice.length - 1].end : startChar;
      wrappedRows.push({
        startChar,
        endChar,
        segments: mergeUnitSegments(slice),
        width
      });
      rowUnits = rowUnits.slice(cutCount);
      rowW = rowUnits.reduce((acc, u) => acc + u.w, 0);
      lastSpaceIdx = -1;
      for (let k = 0; k < rowUnits.length; k++) {
        if (/\s/.test(rowUnits[k].text)) lastSpaceIdx = k;
      }
    }

    for (let i = 0; i < units.length; i++) {
      const u = units[i];
      if (rowUnits.length > 0 && rowW + u.w > maxCodeWidth) {
        // Prefer breaking after last whitespace if it keeps row reasonably full
        if (lastSpaceIdx >= 0 && lastSpaceIdx >= Math.floor(rowUnits.length * 0.45)) {
          flushRow(lastSpaceIdx + 1);
        } else {
          flushRow(rowUnits.length);
        }
      }
      rowUnits.push(u);
      rowW += u.w;
      if (/\s/.test(u.text)) lastSpaceIdx = rowUnits.length - 1;
    }

    if (rowUnits.length) {
      flushRow(rowUnits.length);
    }
    return wrappedRows;
  }

  function mergeUnitSegments(units) {
    const segs = [];
    for (const u of units) {
      const prev = segs[segs.length - 1];
      if (prev && prev.role === u.role) {
        prev.text += u.text;
        prev.end = u.end;
        prev.w += u.w;
      } else {
        segs.push({
          text: u.text,
          role: u.role,
          start: u.start,
          end: u.end,
          w: u.w
        });
      }
    }
    return segs;
  }

  function computeSceneLayout(ctx, opts) {
    const theme = opts?.theme || getTheme();
    const tab = opts?.tab || activeTab();
    const tabs = opts?.tabs || state.tabs;
    const activeTabIdx = opts?.activeTabIndex ?? state.activeTabIndex;
    const padding = opts?.padding ?? state.padding;
    const radius = opts?.radius ?? state.radius;
    const fontSize = opts?.fontSize ?? state.fontSize;
    const windowControls = opts?.windowControls ?? state.windowControls;
    const showLineNumbers = opts?.showLineNumbers ?? state.showLineNumbers;
    const showTabs = opts?.showTabs ?? state.showTabs;
    const softWrap = opts?.softWrap ?? state.softWrap;
    const blurSecrets = opts?.blurSecrets ?? state.blurSecrets;
    const aspectRatio = opts?.aspectRatio ?? state.aspectRatio;
    const footerHandle = String(opts?.footerHandle ?? state.footerHandle).trim();

    const lineHeight = Math.round(fontSize * 1.62);
    const codeFont = getFontString(fontSize, 400);
    const uiFont = "500 12.5px 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    const footerFont = getFontString(Math.max(11, fontSize - 2), 400);

    const { detectedLang, lines } = tokenizeCodeSafe(tab.code, tab.language);
    const secretSpansPerLine = lines.map((l) => detectSecretsInLine(l.raw));
    const totalSecrets = secretSpansPerLine.reduce((acc, s) => acc + s.length, 0);

    ctx.font = codeFont;
    const charW = ctx.measureText('M').width || fontSize * 0.6;
    const digits = Math.max(2, String(lines.length).length);
    const gutterWidth = showLineNumbers
      ? Math.ceil(digits * charW + 30)
      : 16; // space for diff glyph bar
    const codeLeftPad = showLineNumbers ? 16 : 18;
    const codeRightPad = 24;

    // Measure natural widest line
    let naturalLongest = 0;
    for (const l of lines) {
      const w = ctx.measureText(l.raw).width;
      if (w > naturalLongest) naturalLongest = w;
    }

    const baseCardMinW = 540;
    const autoCardMaxW = softWrap ? 760 : 1240;
    const preferredCardW = Math.min(
      autoCardMaxW,
      Math.max(baseCardMinW, Math.ceil(gutterWidth + codeLeftPad + naturalLongest + codeRightPad + 8))
    );

    const hasHeader = windowControls !== 'none' || showTabs;
    const headerHeight = hasHeader ? 44 : 0;
    const codeTopPad = 18;
    const codeBottomPad = 20;
    const hasFooter = footerHandle.length > 0;
    const footerHeight = hasFooter ? 34 : 0;

    // Determine card width and wrap lines accurately
    let cardW = preferredCardW;
    if (opts?.forceCardWidth) {
      cardW = opts.forceCardWidth;
    }
    const maxCodeW = Math.max(120, cardW - gutterWidth - codeLeftPad - codeRightPad);

    const visualRows = [];
    for (let i = 0; i < lines.length; i++) {
      const lineObj = lines[i];
      const lineState = tab.marks && LINE_STATES.includes(tab.marks[i]) ? tab.marks[i] : 'normal';
      const wrapped = wrapLogicalLine(lineObj.tokens, maxCodeW, softWrap, ctx);
      const secrets = secretSpansPerLine[i];

      for (let wIdx = 0; wIdx < wrapped.length; wIdx++) {
        const wRow = wrapped[wIdx];
        visualRows.push({
          lineIndex: i,
          lineNumber: i + 1,
          isFirstWrap: wIdx === 0,
          lineState,
          raw: lineObj.raw,
          startChar: wRow.startChar,
          endChar: wRow.endChar,
          segments: wRow.segments,
          rowWidth: wRow.width,
          secrets
        });
      }
    }

    const codeAreaHeight = visualRows.length * lineHeight;
    const cardH = headerHeight + codeTopPad + codeAreaHeight + codeBottomPad + footerHeight;

    // Compute outer backdrop dimensions respecting Aspect Ratio preset without clipping
    let outerW = cardW + padding * 2;
    let outerH = cardH + padding * 2;
    const ratioMap = { '16:9': 16 / 9, '4:5': 4 / 5, '1:1': 1 };
    const targetRatio = ratioMap[aspectRatio];

    if (targetRatio) {
      const curRatio = outerW / outerH;
      if (curRatio < targetRatio) {
        outerW = Math.ceil(outerH * targetRatio);
      } else if (curRatio > targetRatio) {
        outerH = Math.ceil(outerW / targetRatio);
      }
    }

    // Center card inside backdrop
    const cardX = Math.round((outerW - cardW) / 2);
    const cardY = Math.round((outerH - cardH) / 2);
    const codeOriginX = cardX + gutterWidth + codeLeftPad;
    const codeOriginY = cardY + headerHeight + codeTopPad;

    // Build header dots & tab geometry
    const dots = [];
    let dotsRightEdge = cardX + 16;
    if (windowControls !== 'none') {
      const dotY = cardY + Math.round(headerHeight / 2);
      const dotRadius = 5.5;
      const dotGap = 19;
      for (let d = 0; d < 3; d++) {
        dots.push({
          cx: cardX + 20 + d * dotGap,
          cy: dotY,
          r: dotRadius,
          filled: windowControls === 'dots',
          color: windowControls === 'dots' ? theme.dotColors[d] : theme.dotOutline
        });
      }
      dotsRightEdge = cardX + 20 + 2 * dotGap + 20;
    }

    const tabItems = [];
    if (showTabs && tabs.length) {
      ctx.font = uiFont;
      const availW = Math.max(80, cardX + cardW - dotsRightEdge - 14);
      const maxPerTab = Math.min(180, Math.floor(availW / tabs.length) - 4);
      let tx = dotsRightEdge;
      const ty = cardY + 7;
      const th = headerHeight - 14;
      for (let t = 0; t < tabs.length; t++) {
        const label = truncateToWidth(ctx, tabs[t].name || `file-${t + 1}.js`, Math.max(40, maxPerTab - 20));
        const tw = Math.min(maxPerTab, Math.ceil(ctx.measureText(label).width + 22));
        if (tx + tw > cardX + cardW - 10 && t > 0) break;
        tabItems.push({
          label,
          active: t === activeTabIdx,
          x: tx,
          y: ty,
          w: tw,
          h: th
        });
        tx += tw + 5;
      }
    }

    // Build positioned rows, tokens, and exact redaction rectangles
    ctx.font = codeFont;
    const rows = visualRows.map((vr, rowIdx) => {
      const y = codeOriginY + rowIdx * lineHeight;
      const textBaselineY = y + Math.round((lineHeight + fontSize * 0.72) / 2);
      const opacity = vr.lineState === 'dim' ? 0.35 : 1;

      const positionedTokens = [];
      let tx = codeOriginX;
      for (const seg of vr.segments) {
        const color = theme.syntax[seg.role] || theme.syntax.plain;
        positionedTokens.push({
          x: tx,
          y: textBaselineY,
          w: seg.w,
          start: seg.start,
          end: seg.end,
          text: seg.text,
          color,
          role: seg.role
        });
        tx += seg.w;
      }

      // Compute exact redaction pills intersecting this visual row
      const redactions = [];
      if (blurSecrets && vr.secrets.length) {
        for (const sec of vr.secrets) {
          const ovStart = Math.max(sec.start, vr.startChar);
          const ovEnd = Math.min(sec.end, vr.endChar);
          if (ovEnd <= ovStart) continue;
          const prefix = vr.raw.slice(vr.startChar, ovStart);
          const matchText = vr.raw.slice(ovStart, ovEnd);
          const rx = codeOriginX + ctx.measureText(prefix).width - 2;
          const rw = Math.max(18, ctx.measureText(matchText).width + 4);
          const rh = Math.max(16, Math.round(fontSize * 1.24));
          const ry = y + Math.round((lineHeight - rh) / 2);
          redactions.push({
            x: rx,
            y: ry,
            w: rw,
            h: rh,
            r: 5,
            start: ovStart,
            end: ovEnd,
            kind: sec.kind
          });
        }
      }

      // Diff glyph and line number
      let glyph = '';
      let glyphColor = theme.gutterText;
      if (vr.isFirstWrap) {
        if (vr.lineState === 'added') {
          glyph = '+';
          glyphColor = theme.lineAddedGlyph;
        } else if (vr.lineState === 'removed') {
          glyph = '−';
          glyphColor = theme.lineRemovedGlyph;
        }
      }

      return {
        y,
        h: lineHeight,
        textBaselineY,
        lineIndex: vr.lineIndex,
        lineNumber: vr.lineNumber,
        isFirstWrap: vr.isFirstWrap,
        lineState: vr.lineState,
        opacity,
        glyph,
        glyphColor,
        tokens: positionedTokens,
        redactions
      };
    });

    const footer = hasFooter
      ? {
          y: cardY + cardH - footerHeight,
          h: footerHeight,
          text: truncateToWidth(ctx, footerHandle, cardW - 40),
          langLabel: LANG_LABEL_MAP[detectedLang] || detectedLang.toUpperCase(),
          font: footerFont
        }
      : null;

    return {
      width: outerW,
      height: outerH,
      card: { x: cardX, y: cardY, w: cardW, h: cardH, r: radius },
      header: hasHeader ? { y: cardY, h: headerHeight, dots, tabs: tabItems } : null,
      gutter: { width: gutterWidth, showLineNumbers },
      code: {
        font: codeFont,
        fontSize,
        lineHeight,
        originX: codeOriginX,
        originY: codeOriginY
      },
      uiFont,
      rows,
      footer,
      meta: {
        detectedLang,
        totalSecrets,
        lineCount: lines.length,
        blurSecrets,
        themeId: theme.id,
        themeName: theme.name,
        fontFamily: state.fontFamily
      }
    };
  }

  /* ── Canvas 2D Renderer (2x / 3x Retina) ───────────────────────────────── */
  function roundRectPath(ctx, x, y, w, h, r) {
    const rr = Math.min(r, w / 2, h / 2);
    ctx.beginPath();
    ctx.moveTo(x + rr, y);
    ctx.lineTo(x + w - rr, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + rr);
    ctx.lineTo(x + w, y + h - rr);
    ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);
    ctx.lineTo(x + rr, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - rr);
    ctx.lineTo(x, y + rr);
    ctx.quadraticCurveTo(x, y, x + rr, y);
    ctx.closePath();
  }

  function drawMosaicPillCanvas(ctx, pill, theme) {
    ctx.save();
    roundRectPath(ctx, pill.x, pill.y, pill.w, pill.h, pill.r);
    ctx.fillStyle = theme.secretFill;
    ctx.fill();
    ctx.clip();

    // Deterministic pixelated frosted block pattern (matches SVG 1:1)
    const cell = 5;
    const cols = Math.ceil(pill.w / cell);
    const rows = Math.ceil(pill.h / cell);
    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const hash = ((r * 31 + c * 17 + Math.round(pill.y)) % 7);
        if (hash < 2) {
          ctx.fillStyle = theme.secretMosaicA;
        } else if (hash < 4) {
          ctx.fillStyle = theme.secretMosaicB;
        } else {
          continue;
        }
        ctx.fillRect(pill.x + c * cell, pill.y + r * cell, cell, cell);
      }
    }
    ctx.restore();

    ctx.save();
    roundRectPath(ctx, pill.x, pill.y, pill.w, pill.h, pill.r);
    ctx.lineWidth = 1;
    ctx.strokeStyle = theme.secretBorder;
    ctx.stroke();
    ctx.restore();
  }

  function renderToCanvas(layout, theme, ctx, scale) {
    ctx.save();
    ctx.setTransform(scale, 0, 0, scale, 0, 0);
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';

    // 1. Flat outer backdrop
    ctx.fillStyle = theme.backdrop;
    ctx.fillRect(0, 0, layout.width, layout.height);

    // 2. Calibrated soft shadow + code card surface
    const c = layout.card;
    ctx.save();
    ctx.shadowColor = theme.shadowColor;
    ctx.shadowBlur = 32;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 14;
    roundRectPath(ctx, c.x, c.y, c.w, c.h, c.r);
    ctx.fillStyle = theme.surface;
    ctx.fill();
    ctx.restore();

    // Clip card internals for header/rows/footer
    ctx.save();
    roundRectPath(ctx, c.x, c.y, c.w, c.h, c.r);
    ctx.clip();

    // 3. Optional Header Bar (Dots + Multi-file Tabs)
    if (layout.header) {
      ctx.fillStyle = theme.headerBg;
      ctx.fillRect(c.x, layout.header.y, c.w, layout.header.h);
      ctx.fillStyle = theme.headerBorder;
      ctx.fillRect(c.x, layout.header.y + layout.header.h - 1, c.w, 1);

      for (const dot of layout.header.dots) {
        ctx.beginPath();
        ctx.arc(dot.cx, dot.cy, dot.r, 0, Math.PI * 2);
        if (dot.filled) {
          ctx.fillStyle = dot.color;
          ctx.fill();
        } else {
          ctx.lineWidth = 1.4;
          ctx.strokeStyle = dot.color;
          ctx.stroke();
        }
      }

      if (layout.header.tabs.length) {
        ctx.font = layout.uiFont;
        ctx.textBaseline = 'middle';
        for (const tab of layout.header.tabs) {
          if (tab.active) {
            roundRectPath(ctx, tab.x, tab.y, tab.w, tab.h, 7);
            ctx.fillStyle = theme.tabActiveBg;
            ctx.fill();
            ctx.fillStyle = theme.tabAccent;
            ctx.fillRect(tab.x + 8, tab.y + tab.h - 2, Math.max(12, tab.w - 16), 2);
          }
          ctx.fillStyle = tab.active ? theme.tabActiveText : theme.tabInactiveText;
          ctx.fillText(tab.label, tab.x + 11, tab.y + tab.h / 2 + 0.5);
        }
        ctx.textBaseline = 'alphabetic';
      }
    }

    // 4. Code Rows (line tints, accent bars, gutter, tokens, secret pills)
    ctx.font = layout.code.font;
    for (const row of layout.rows) {
      // Row background tint & left bar
      if (row.lineState === 'highlight') {
        ctx.fillStyle = theme.lineHighlightBg;
        ctx.fillRect(c.x, row.y, c.w, row.h);
        ctx.fillStyle = theme.lineHighlightBar;
        ctx.fillRect(c.x, row.y, 3.5, row.h);
      } else if (row.lineState === 'added') {
        ctx.fillStyle = theme.lineAddedBg;
        ctx.fillRect(c.x, row.y, c.w, row.h);
        ctx.fillStyle = theme.lineAddedBar;
        ctx.fillRect(c.x, row.y, 3.5, row.h);
      } else if (row.lineState === 'removed') {
        ctx.fillStyle = theme.lineRemovedBg;
        ctx.fillRect(c.x, row.y, c.w, row.h);
        ctx.fillStyle = theme.lineRemovedBar;
        ctx.fillRect(c.x, row.y, 3.5, row.h);
      }

      ctx.save();
      ctx.globalAlpha = row.opacity;

      // Gutter diff glyph & line number
      if (row.glyph) {
        ctx.fillStyle = row.glyphColor;
        ctx.textAlign = 'center';
        ctx.fillText(row.glyph, c.x + 13, row.textBaselineY);
      }
      if (layout.gutter.showLineNumbers && row.isFirstWrap) {
        ctx.fillStyle = row.glyph ? row.glyphColor : theme.gutterText;
        ctx.textAlign = 'right';
        ctx.fillText(String(row.lineNumber), c.x + layout.gutter.width - 2, row.textBaselineY);
      }

      // Syntax tokens (omit characters covered by Secret Shield redactions)
      ctx.textAlign = 'left';
      for (const tok of row.tokens) {
        if (!row.redactions.length) {
          ctx.fillStyle = tok.color;
          ctx.fillText(tok.text, tok.x, tok.y);
        } else {
          drawTokenWithRedactionGaps(ctx, tok, row.redactions);
        }
      }

      // Redaction mosaic pills
      for (const pill of row.redactions) {
        drawMosaicPillCanvas(ctx, pill, theme);
      }

      ctx.restore();
    }

    // 5. Optional Footer Watermark
    if (layout.footer) {
      ctx.fillStyle = theme.headerBorder;
      ctx.fillRect(c.x, layout.footer.y, c.w, 1);
      ctx.font = layout.footer.font;
      ctx.textBaseline = 'middle';
      ctx.fillStyle = theme.footerText;
      ctx.textAlign = 'left';
      ctx.fillText(layout.footer.text, c.x + 18, layout.footer.y + layout.footer.h / 2);
      ctx.textAlign = 'right';
      ctx.fillText(layout.footer.langLabel, c.x + c.w - 18, layout.footer.y + layout.footer.h / 2);
      ctx.textAlign = 'left';
      ctx.textBaseline = 'alphabetic';
    }

    ctx.restore(); // end clip

    // 6. Crisp 1px outer card border
    roundRectPath(ctx, c.x + 0.5, c.y + 0.5, c.w - 1, c.h - 1, c.r);
    ctx.lineWidth = 1;
    ctx.strokeStyle = theme.border;
    ctx.stroke();

    ctx.restore();
  }

  function drawTokenWithRedactionGaps(ctx, tok, redactions) {
    let cursor = tok.start;
    let drawX = tok.x;
    for (const r of redactions) {
      if (r.end <= cursor || r.start >= tok.end) continue;
      if (r.start > cursor) {
        const before = tok.text.slice(cursor - tok.start, r.start - tok.start);
        ctx.fillStyle = tok.color;
        ctx.fillText(before, drawX, tok.y);
        drawX += ctx.measureText(before).width;
      }
      const hidden = tok.text.slice(Math.max(cursor, r.start) - tok.start, Math.min(tok.end, r.end) - tok.start);
      drawX += ctx.measureText(hidden).width;
      cursor = Math.min(tok.end, r.end);
    }
    if (cursor < tok.end) {
      const after = tok.text.slice(cursor - tok.start);
      ctx.fillStyle = tok.color;
      ctx.fillText(after, drawX, tok.y);
    }
  }

  /* ── 1:1 XML-Safe SVG Exporter (Omits Redacted Characters) ─────────────── */
  function renderToSvg(layout, theme) {
    const c = layout.card;
    const monoStack = escapeXml(FONT_STACKS[layout.meta.fontFamily] || FONT_STACKS['JetBrains Mono']);
    const uiStack = escapeXml("'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif");
    const fontSize = layout.code.fontSize;
    const tab = activeTab();
    const titleText = escapeXml(`${tab.name} — CodeFrame`);
    const descText = escapeXml(buildAltText(layout));

    const parts = [];
    parts.push(`<svg xmlns="http://www.w3.org/2000/svg" width="${layout.width}" height="${layout.height}" viewBox="0 0 ${layout.width} ${layout.height}" role="img" aria-labelledby="cf-title cf-desc">`);
    parts.push(`<title id="cf-title">${titleText}</title>`);
    parts.push(`<desc id="cf-desc">${descText}</desc>`);
    parts.push('<defs>');
    parts.push(`<clipPath id="cf-card-clip"><rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="${c.r}" ry="${c.r}"/></clipPath>`);
    parts.push('<filter id="cf-shadow" x="-12%" y="-12%" width="124%" height="132%"><feDropShadow dx="0" dy="14" stdDeviation="16" flood-color="#000000" flood-opacity="0.28"/></filter>');
    parts.push('</defs>');

    // Outer backdrop
    parts.push(`<rect width="${layout.width}" height="${layout.height}" fill="${escapeXml(theme.backdrop)}"/>`);
    // Card base + shadow
    parts.push(`<rect x="${c.x}" y="${c.y}" width="${c.w}" height="${c.h}" rx="${c.r}" ry="${c.r}" fill="${escapeXml(theme.surface)}" filter="url(#cf-shadow)"/>`);

    parts.push('<g clip-path="url(#cf-card-clip)">');

    // Header
    if (layout.header) {
      parts.push(`<rect x="${c.x}" y="${layout.header.y}" width="${c.w}" height="${layout.header.h}" fill="${escapeXml(theme.headerBg)}"/>`);
      parts.push(`<rect x="${c.x}" y="${layout.header.y + layout.header.h - 1}" width="${c.w}" height="1" fill="${escapeXml(theme.headerBorder)}"/>`);
      for (const dot of layout.header.dots) {
        if (dot.filled) {
          parts.push(`<circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}" fill="${escapeXml(dot.color)}"/>`);
        } else {
          parts.push(`<circle cx="${dot.cx}" cy="${dot.cy}" r="${dot.r}" fill="none" stroke="${escapeXml(dot.color)}" stroke-width="1.4"/>`);
        }
      }
      for (const t of layout.header.tabs) {
        if (t.active) {
          parts.push(`<rect x="${t.x}" y="${t.y}" width="${t.w}" height="${t.h}" rx="7" fill="${escapeXml(theme.tabActiveBg)}"/>`);
          parts.push(`<rect x="${t.x + 8}" y="${t.y + t.h - 2}" width="${Math.max(12, t.w - 16)}" height="2" fill="${escapeXml(theme.tabAccent)}"/>`);
        }
        const tColor = t.active ? theme.tabActiveText : theme.tabInactiveText;
        parts.push(`<text x="${t.x + 11}" y="${t.y + t.h / 2 + 4.5}" font-family="${uiStack}" font-size="12.5" font-weight="500" fill="${escapeXml(tColor)}">${escapeXml(t.label)}</text>`);
      }
    }

    // Rows
    const measCtx = el.previewCanvas.getContext('2d');
    measCtx.font = layout.code.font;

    layout.rows.forEach((row, rowIdx) => {
      if (row.lineState === 'highlight') {
        parts.push(`<rect x="${c.x}" y="${row.y}" width="${c.w}" height="${row.h}" fill="${escapeXml(theme.lineHighlightBg)}"/>`);
        parts.push(`<rect x="${c.x}" y="${row.y}" width="3.5" height="${row.h}" fill="${escapeXml(theme.lineHighlightBar)}"/>`);
      } else if (row.lineState === 'added') {
        parts.push(`<rect x="${c.x}" y="${row.y}" width="${c.w}" height="${row.h}" fill="${escapeXml(theme.lineAddedBg)}"/>`);
        parts.push(`<rect x="${c.x}" y="${row.y}" width="3.5" height="${row.h}" fill="${escapeXml(theme.lineAddedBar)}"/>`);
      } else if (row.lineState === 'removed') {
        parts.push(`<rect x="${c.x}" y="${row.y}" width="${c.w}" height="${row.h}" fill="${escapeXml(theme.lineRemovedBg)}"/>`);
        parts.push(`<rect x="${c.x}" y="${row.y}" width="3.5" height="${row.h}" fill="${escapeXml(theme.lineRemovedBar)}"/>`);
      }

      const opAttr = row.opacity < 1 ? ` opacity="${row.opacity}"` : '';
      parts.push(`<g${opAttr}>`);

      if (row.glyph) {
        parts.push(`<text x="${c.x + 13}" y="${row.textBaselineY}" text-anchor="middle" font-family="${monoStack}" font-size="${fontSize}" fill="${escapeXml(row.glyphColor)}">${escapeXml(row.glyph)}</text>`);
      }
      if (layout.gutter.showLineNumbers && row.isFirstWrap) {
        const gColor = row.glyph ? row.glyphColor : theme.gutterText;
        parts.push(`<text x="${c.x + layout.gutter.width - 2}" y="${row.textBaselineY}" text-anchor="end" font-family="${monoStack}" font-size="${fontSize}" fill="${escapeXml(gColor)}">${row.lineNumber}</text>`);
      }

      for (const tok of row.tokens) {
        // Compute exact x offsets when splitting around redactions (true omission — no secret text in SVG!)
        let cursor = tok.start;
        let dx = tok.x;
        const pieces = [];
        for (const r of row.redactions) {
          if (r.end <= cursor || r.start >= tok.end) continue;
          if (r.start > cursor) {
            const before = tok.text.slice(cursor - tok.start, r.start - tok.start);
            pieces.push({ text: before, x: dx });
            dx += measCtx.measureText(before).width;
          }
          const hidden = tok.text.slice(Math.max(cursor, r.start) - tok.start, Math.min(tok.end, r.end) - tok.start);
          dx += measCtx.measureText(hidden).width;
          cursor = Math.min(tok.end, r.end);
        }
        if (cursor < tok.end) {
          pieces.push({ text: tok.text.slice(cursor - tok.start), x: dx });
        }
        for (const p of pieces) {
          if (!p.text) continue;
          parts.push(`<text x="${p.x.toFixed(2)}" y="${row.textBaselineY}" xml:space="preserve" font-family="${monoStack}" font-size="${fontSize}" fill="${escapeXml(tok.color)}">${escapeXml(p.text)}</text>`);
        }
      }

      // Redaction mosaic pills
      row.redactions.forEach((pill, pillIdx) => {
        const clipId = `cf-pill-${rowIdx}-${pillIdx}`;
        parts.push(`<clipPath id="${clipId}"><rect x="${pill.x.toFixed(2)}" y="${pill.y.toFixed(2)}" width="${pill.w.toFixed(2)}" height="${pill.h.toFixed(2)}" rx="${pill.r}"/></clipPath>`);
        parts.push(`<rect x="${pill.x.toFixed(2)}" y="${pill.y.toFixed(2)}" width="${pill.w.toFixed(2)}" height="${pill.h.toFixed(2)}" rx="${pill.r}" fill="${escapeXml(theme.secretFill)}"/>`);
        parts.push(`<g clip-path="url(#${clipId})">`);
        const cell = 5;
        const cols = Math.ceil(pill.w / cell);
        const rowsN = Math.ceil(pill.h / cell);
        for (let r = 0; r < rowsN; r++) {
          for (let col = 0; col < cols; col++) {
            const h = ((r * 31 + col * 17 + Math.round(pill.y)) % 7);
            if (h >= 4) continue;
            const fill = h < 2 ? theme.secretMosaicA : theme.secretMosaicB;
            parts.push(`<rect x="${(pill.x + col * cell).toFixed(2)}" y="${(pill.y + r * cell).toFixed(2)}" width="${cell}" height="${cell}" fill="${escapeXml(fill)}"/>`);
          }
        }
        parts.push('</g>');
        parts.push(`<rect x="${pill.x.toFixed(2)}" y="${pill.y.toFixed(2)}" width="${pill.w.toFixed(2)}" height="${pill.h.toFixed(2)}" rx="${pill.r}" fill="none" stroke="${escapeXml(theme.secretBorder)}" stroke-width="1"/>`);
      });

      parts.push('</g>');
    });

    // Footer
    if (layout.footer) {
      const fSize = Math.max(11, fontSize - 2);
      parts.push(`<rect x="${c.x}" y="${layout.footer.y}" width="${c.w}" height="1" fill="${escapeXml(theme.headerBorder)}"/>`);
      parts.push(`<text x="${c.x + 18}" y="${layout.footer.y + layout.footer.h / 2 + 4}" font-family="${monoStack}" font-size="${fSize}" fill="${escapeXml(theme.footerText)}">${escapeXml(layout.footer.text)}</text>`);
      parts.push(`<text x="${c.x + c.w - 18}" y="${layout.footer.y + layout.footer.h / 2 + 4}" text-anchor="end" font-family="${monoStack}" font-size="${fSize}" fill="${escapeXml(theme.footerText)}">${escapeXml(layout.footer.langLabel)}</text>`);
    }

    parts.push('</g>');
    parts.push(`<rect x="${c.x + 0.5}" y="${c.y + 0.5}" width="${c.w - 1}" height="${c.h - 1}" rx="${c.r}" ry="${c.r}" fill="none" stroke="${escapeXml(theme.border)}" stroke-width="1"/>`);
    parts.push('</svg>');

    return parts.join('\n');
  }

  /* ── Render Pipeline (rAF throttled + DPR crispness) ───────────────────── */
  function renderNow() {
    rafId = null;
    const canvas = el.previewCanvas;
    const ctx = canvas.getContext('2d');
    const theme = getTheme();
    const layout = computeSceneLayout(ctx);

    const previewDpr = Math.min(3, Math.max(2, window.devicePixelRatio || 2));
    canvas.width = Math.round(layout.width * previewDpr);
    canvas.height = Math.round(layout.height * previewDpr);
    canvas.style.width = `${layout.width}px`;
    canvas.style.height = `${layout.height}px`;
    canvas.setAttribute('aria-label', buildAltText(layout));

    renderToCanvas(layout, theme, ctx, previewDpr);

    lastLayout = layout;
    lastDetectedLang = layout.meta.detectedLang;
    lastSecretCount = layout.meta.totalSecrets;

    // Update live readouts
    updateStatusReadouts(layout);
  }

  function scheduleRender() {
    if (rafId !== null) return;
    rafId = window.requestAnimationFrame(renderNow);
  }

  function updateStatusReadouts(layout) {
    const outW = Math.round(layout.width * state.exportScale);
    const outH = Math.round(layout.height * state.exportScale);
    el.dimensionsReadout.textContent = `${outW} × ${outH} · ${state.exportScale}×`;
    el.detectedLangBadge.textContent = LANG_LABEL_MAP[layout.meta.detectedLang] || layout.meta.detectedLang;
    el.activeThemeName.textContent = layout.meta.themeName;
    el.exportScaleReadout.textContent = `${state.exportScale}× PNG`;

    const tab = activeTab();
    const markCount = Object.values(tab.marks || {}).filter((s) => s && s !== 'normal').length;
    el.lineMarksSummary.textContent = markCount === 1 ? '1 marked line' : `${markCount} marked lines`;

    const n = layout.meta.totalSecrets;
    if (state.blurSecrets) {
      el.secretCountPill.textContent = `${n} hidden`;
      el.shieldCard.classList.add('is-active');
    } else {
      el.secretCountPill.textContent = `${n} found`;
      el.shieldCard.classList.remove('is-active');
    }
  }

  /* ── Export Utilities ──────────────────────────────────────────────────── */
  function renderExportCanvas(scale) {
    const theme = getTheme();
    const off = document.createElement('canvas');
    const ctx = off.getContext('2d');
    const layout = computeSceneLayout(ctx);
    off.width = Math.round(layout.width * scale);
    off.height = Math.round(layout.height * scale);
    renderToCanvas(layout, theme, ctx, scale);
    return { canvas: off, layout, theme };
  }

  function canvasToPngBlob(canvas) {
    return new Promise((resolve, reject) => {
      canvas.toBlob((blob) => {
        if (blob) resolve(blob);
        else reject(new Error('Could not encode PNG blob.'));
      }, 'image/png');
    });
  }

  function triggerDownload(blob, filename) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1500);
  }

  async function handleDownloadPng() {
    closeExportMenu();
    await ensureFontsLoaded();
    try {
      const { canvas } = renderExportCanvas(state.exportScale);
      const blob = await canvasToPngBlob(canvas);
      const name = sanitizeFilename(activeTab().name, 'png');
      triggerDownload(blob, name);
      showToast(`Downloaded ${name} (${state.exportScale}×)`, 'success');
    } catch (err) {
      showToast(`PNG export failed: ${err.message}`, 'error');
    }
  }

  async function handleDownloadSvg() {
    closeExportMenu();
    await ensureFontsLoaded();
    try {
      const ctx = el.previewCanvas.getContext('2d');
      const theme = getTheme();
      const layout = computeSceneLayout(ctx);
      const svgString = renderToSvg(layout, theme);
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const name = sanitizeFilename(activeTab().name, 'svg');
      triggerDownload(blob, name);
      showToast(`Downloaded ${name}`, 'success');
    } catch (err) {
      showToast(`SVG export failed: ${err.message}`, 'error');
    }
  }

  async function handleCopyImage() {
    await ensureFontsLoaded();
    if (!navigator.clipboard || typeof navigator.clipboard.write !== 'function' || typeof ClipboardItem === 'undefined') {
      showToast('Clipboard image copy blocked in this browser — use Download PNG instead.', 'error');
      return;
    }
    try {
      const { canvas } = renderExportCanvas(state.exportScale);
      const blob = await canvasToPngBlob(canvas);
      await navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })]);
      showToast(`Copied ${state.exportScale}× PNG to clipboard`, 'success');
    } catch (_err) {
      showToast('Clipboard permission denied — try Download PNG instead.', 'error');
    }
  }

  function buildAltText(layout) {
    const tab = activeTab();
    const langLabel = LANG_LABEL_MAP[layout.meta.detectedLang] || layout.meta.detectedLang;
    const markValues = Object.values(tab.marks || {});
    const hlCount = markValues.filter((s) => s === 'highlight').length;
    const addCount = markValues.filter((s) => s === 'added').length;
    const remCount = markValues.filter((s) => s === 'removed').length;
    const extras = [];
    if (hlCount) extras.push(`${hlCount} highlighted`);
    if (addCount) extras.push(`${addCount} added`);
    if (remCount) extras.push(`${remCount} removed`);
    if (layout.meta.blurSecrets && layout.meta.totalSecrets) {
      extras.push(`${layout.meta.totalSecrets} secret${layout.meta.totalSecrets === 1 ? '' : 's'} redacted`);
    }
    const extraStr = extras.length ? ` (${extras.join(', ')})` : '';
    return `${langLabel} code snippet from ${tab.name}, ${layout.meta.lineCount} lines${extraStr}, rendered in the ${layout.meta.themeName} theme.`;
  }

  async function handleCopyAltAndMarkdown() {
    closeExportMenu();
    const layout = lastLayout || computeSceneLayout(el.previewCanvas.getContext('2d'));
    const tab = activeTab();
    const alt = buildAltText(layout);
    const fenceLang = layout.meta.detectedLang === 'plaintext' ? '' : layout.meta.detectedLang;
    const safeCode = state.blurSecrets ? redactRawText(tab.code) : tab.code;
    const payload = `Alt text: ${alt}\n\n\`\`\`${fenceLang}\n${safeCode}\n\`\`\``;
    try {
      await navigator.clipboard.writeText(payload);
      showToast('Copied accessible Alt Text + Markdown', 'success');
    } catch (_err) {
      showToast('Clipboard write blocked — grant clipboard permission to copy text.', 'error');
    }
  }

  /* ── Serverless URL-Hash Sharing (gzip + Base64url fallback) ───────────── */
  function bytesToBase64Url(bytes) {
    let bin = '';
    for (let i = 0; i < bytes.length; i++) {
      bin += String.fromCharCode(bytes[i]);
    }
    return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }

  function base64UrlToBytes(str) {
    const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
    const bin = atob(padded);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    return bytes;
  }

  async function serializeStateToHash() {
    const payload = {
      v: 1,
      wt: state.workspaceTheme,
      t: state.theme,
      ar: state.aspectRatio,
      p: state.padding,
      r: state.radius,
      fs: state.fontSize,
      fm: state.fontFamily,
      wc: state.windowControls,
      ln: state.showLineNumbers ? 1 : 0,
      st: state.showTabs ? 1 : 0,
      sw: state.softWrap ? 1 : 0,
      bs: state.blurSecrets ? 1 : 0,
      fh: state.footerHandle,
      es: state.exportScale,
      at: state.activeTabIndex,
      tabs: state.tabs.map((tab) => {
        const marks = {};
        for (const [k, v] of Object.entries(tab.marks || {})) {
          if (v && v !== 'normal' && LINE_STATE_CODE[v]) {
            marks[k] = LINE_STATE_CODE[v];
          }
        }
        return { n: tab.name, l: tab.language, c: tab.code, m: marks };
      })
    };

    const jsonBytes = new TextEncoder().encode(JSON.stringify(payload));
    if (typeof CompressionStream === 'function') {
      try {
        const cs = new CompressionStream('gzip');
        const writer = cs.writable.getWriter();
        writer.write(jsonBytes);
        writer.close();
        const buf = await new Response(cs.readable).arrayBuffer();
        return `#s=gz.${bytesToBase64Url(new Uint8Array(buf))}`;
      } catch (_err) {
        // fall through to uncompressed Base64url
      }
    }
    return `#s=b64.${bytesToBase64Url(jsonBytes)}`;
  }

  async function hydrateFromHash() {
    const hash = window.location.hash || '';
    if (!hash.startsWith('#s=')) return false;
    const raw = hash.slice(3);
    if (!raw || raw.length > 180000) return false;

    try {
      let jsonText = '';
      if (raw.startsWith('gz.')) {
        if (typeof DecompressionStream !== 'function') return false;
        const bytes = base64UrlToBytes(raw.slice(3));
        const ds = new DecompressionStream('gzip');
        const writer = ds.writable.getWriter();
        writer.write(bytes);
        writer.close();
        jsonText = await new Response(ds.readable).text();
      } else if (raw.startsWith('b64.')) {
        const bytes = base64UrlToBytes(raw.slice(4));
        jsonText = new TextDecoder().decode(bytes);
      } else {
        // Backward-safe fallback if raw base64
        const bytes = base64UrlToBytes(raw);
        jsonText = new TextDecoder().decode(bytes);
      }

      const data = JSON.parse(jsonText);
      if (!data || typeof data !== 'object' || !Array.isArray(data.tabs) || !data.tabs.length) {
        return false;
      }

      const sanitizedTabs = data.tabs.slice(0, MAX_TABS).map((t, i) => {
        const marks = {};
        if (t && t.m && typeof t.m === 'object') {
          for (const [k, v] of Object.entries(t.m)) {
            const idx = Number(k);
            if (!Number.isInteger(idx) || idx < 0 || idx > 5000) continue;
            if (typeof v === 'number' && CODE_TO_LINE_STATE[v] && CODE_TO_LINE_STATE[v] !== 'normal') {
              marks[idx] = CODE_TO_LINE_STATE[v];
            } else if (typeof v === 'string' && LINE_STATES.includes(v) && v !== 'normal') {
              marks[idx] = v;
            }
          }
        }
        return {
          id: `tab-${tabIdSeq++}`,
          name: String(t?.n || `snippet-${i + 1}.js`).slice(0, 48),
          language: VALID_LANGS.has(t?.l) ? t.l : 'auto',
          code: normalizeNewlines(String(t?.c ?? '')).slice(0, 60000),
          marks
        };
      });

      state.workspaceTheme = data.wt === 'light' ? 'light' : 'dark';
      state.theme = THEME_MAP[data.t] ? data.t : DEFAULT_THEME_ID;
      state.aspectRatio = ['auto', '16:9', '4:5', '1:1'].includes(data.ar) ? data.ar : 'auto';
      state.padding = clamp(data.p, 16, 96, 48);
      state.radius = clamp(data.r, 0, 24, 14);
      state.fontSize = clamp(data.fs, 12, 20, 14);
      state.fontFamily = FONT_STACKS[data.fm] ? data.fm : 'JetBrains Mono';
      state.windowControls = ['dots', 'outline', 'none'].includes(data.wc) ? data.wc : 'dots';
      state.showLineNumbers = Boolean(data.ln);
      state.showTabs = Boolean(data.st);
      state.softWrap = data.sw === undefined ? true : Boolean(data.sw);
      state.blurSecrets = Boolean(data.bs);
      state.footerHandle = String(data.fh || '').slice(0, 48);
      state.exportScale = data.es === 3 ? 3 : 2;
      state.tabs = sanitizedTabs;
      state.activeTabIndex = clamp(data.at, 0, sanitizedTabs.length - 1, 0);
      return true;
    } catch (_err) {
      showToast('Share link could not be decoded — loaded default snippet.', 'error');
      return false;
    }
  }

  async function handleCopyShareLink() {
    try {
      const hash = await serializeStateToHash();
      const base = window.location.href.split('#')[0];
      const url = `${base}${hash}`;
      window.history.replaceState(null, '', hash);
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(url);
        showToast('Share link copied to clipboard', 'success');
      } else {
        showToast('Link updated in address bar — copy URL to share.', 'success');
      }
    } catch (_err) {
      showToast('Could not generate share link.', 'error');
    }
  }

  /* ── Local Preferences Persistence ─────────────────────────────────────── */
  function savePrefs() {
    try {
      const prefs = {
        theme: state.theme,
        aspectRatio: state.aspectRatio,
        padding: state.padding,
        radius: state.radius,
        fontSize: state.fontSize,
        fontFamily: state.fontFamily,
        windowControls: state.windowControls,
        showLineNumbers: state.showLineNumbers,
        showTabs: state.showTabs,
        softWrap: state.softWrap,
        workspaceTheme: state.workspaceTheme,
        footerHandle: state.footerHandle,
        exportScale: state.exportScale
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(prefs));
    } catch (_err) {
      // Ignore quota/private-mode storage errors
    }
  }

  function loadPrefs() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const p = JSON.parse(raw);
      if (!p || typeof p !== 'object') return;
      if (THEME_MAP[p.theme]) state.theme = p.theme;
      if (['auto', '16:9', '4:5', '1:1'].includes(p.aspectRatio)) state.aspectRatio = p.aspectRatio;
      state.padding = clamp(p.padding, 16, 96, state.padding);
      state.radius = clamp(p.radius, 0, 24, state.radius);
      state.fontSize = clamp(p.fontSize, 12, 20, state.fontSize);
      if (FONT_STACKS[p.fontFamily]) state.fontFamily = p.fontFamily;
      if (['dots', 'outline', 'none'].includes(p.windowControls)) state.windowControls = p.windowControls;
      if (typeof p.showLineNumbers === 'boolean') state.showLineNumbers = p.showLineNumbers;
      if (typeof p.showTabs === 'boolean') state.showTabs = p.showTabs;
      if (typeof p.softWrap === 'boolean') state.softWrap = p.softWrap;
      if (p.workspaceTheme === 'light' || p.workspaceTheme === 'dark') state.workspaceTheme = p.workspaceTheme;
      if (typeof p.footerHandle === 'string') state.footerHandle = p.footerHandle.slice(0, 48);
      if (p.exportScale === 2 || p.exportScale === 3) state.exportScale = p.exportScale;
    } catch (_err) {
      // Ignore malformed storage
    }
  }

  /* ── UI Builders & Synchronization ─────────────────────────────────────── */
  function buildThemeGrid() {
    el.themeGrid.replaceChildren();
    for (const theme of THEMES) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'theme-swatch';
      btn.dataset.themeId = theme.id;
      btn.title = `${theme.name} (${theme.mode === 'dark' ? 'Dark' : 'Light'})`;
      btn.setAttribute('aria-label', `${theme.name} ${theme.mode} theme`);
      btn.setAttribute('aria-pressed', String(theme.id === state.theme));

      const inner = document.createElement('span');
      inner.className = 'swatch-inner';
      inner.style.backgroundColor = theme.surface;

      const l1 = document.createElement('span');
      l1.className = 'swatch-line';
      l1.style.width = '78%';
      l1.style.backgroundColor = theme.syntax.keyword;

      const l2 = document.createElement('span');
      l2.className = 'swatch-line';
      l2.style.width = '56%';
      l2.style.backgroundColor = theme.syntax.string;

      const l3 = document.createElement('span');
      l3.className = 'swatch-line';
      l3.style.width = '68%';
      l3.style.backgroundColor = theme.syntax.number;

      inner.append(l1, l2, l3);
      btn.appendChild(inner);
      btn.addEventListener('click', () => {
        state.theme = theme.id;
        syncControlsFromState();
        savePrefs();
        scheduleRender();
      });
      el.themeGrid.appendChild(btn);
    }
  }

  function buildLanguageSelect() {
    el.languageSelect.replaceChildren();
    for (const lang of LANGUAGES) {
      const opt = document.createElement('option');
      opt.value = lang.id;
      opt.textContent = lang.label;
      el.languageSelect.appendChild(opt);
    }
  }

  function renderTabsBar() {
    el.tabsList.replaceChildren();
    state.tabs.forEach((tab, idx) => {
      const isActive = idx === state.activeTabIndex;
      const btn = document.createElement('div');
      btn.className = `editor-tab${isActive ? ' is-active' : ''}`;
      btn.setAttribute('role', 'tab');
      btn.setAttribute('aria-selected', String(isActive));
      btn.tabIndex = isActive ? 0 : -1;

      if (editingTabId === tab.id) {
        const input = document.createElement('input');
        input.type = 'text';
        input.className = 'tab-rename-input';
        input.value = tab.name;
        input.maxLength = 40;
        input.setAttribute('aria-label', 'Rename tab');
        const commit = () => {
          const val = input.value.trim();
          if (val) {
            tab.name = val;
            const inferred = detectLanguageFromFilename(val);
            if (inferred !== 'auto' && tab.language === 'auto') {
              tab.language = inferred;
            }
          }
          editingTabId = null;
          renderTabsBar();
          syncControlsFromState();
          scheduleRender();
        };
        input.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') { ev.preventDefault(); commit(); }
          if (ev.key === 'Escape') { editingTabId = null; renderTabsBar(); }
        });
        input.addEventListener('blur', commit);
        btn.appendChild(input);
        window.setTimeout(() => { input.focus(); input.select(); }, 0);
      } else {
        const titleSpan = document.createElement('span');
        titleSpan.textContent = tab.name;
        titleSpan.title = 'Double-click to rename';
        btn.appendChild(titleSpan);

        if (state.tabs.length > 1) {
          const close = document.createElement('button');
          close.type = 'button';
          close.className = 'tab-close';
          close.setAttribute('aria-label', `Close ${tab.name}`);
          close.textContent = '×';
          close.addEventListener('click', (ev) => {
            ev.stopPropagation();
            state.tabs.splice(idx, 1);
            if (state.activeTabIndex >= state.tabs.length) {
              state.activeTabIndex = state.tabs.length - 1;
            }
            syncEditorFromTab();
            renderTabsBar();
            scheduleRender();
          });
          btn.appendChild(close);
        }

        btn.addEventListener('click', () => {
          if (state.activeTabIndex === idx) return;
          state.activeTabIndex = idx;
          syncEditorFromTab();
          renderTabsBar();
          scheduleRender();
        });
        btn.addEventListener('dblclick', () => {
          editingTabId = tab.id;
          renderTabsBar();
        });
        btn.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter' || ev.key === ' ') {
            ev.preventDefault();
            state.activeTabIndex = idx;
            syncEditorFromTab();
            renderTabsBar();
            scheduleRender();
          } else if (ev.key === 'F2') {
            ev.preventDefault();
            editingTabId = tab.id;
            renderTabsBar();
          }
        });
      }

      el.tabsList.appendChild(btn);
    });

    el.addTabBtn.disabled = state.tabs.length >= MAX_TABS;
  }

  function renderGutter() {
    const tab = activeTab();
    const lineCount = normalizeNewlines(tab.code).split('\n').length;
    el.lineGutter.replaceChildren();

    const frag = document.createDocumentFragment();
    for (let i = 0; i < lineCount; i++) {
      const st = tab.marks && LINE_STATES.includes(tab.marks[i]) ? tab.marks[i] : 'normal';
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'gutter-btn';
      btn.dataset.line = String(i);
      btn.dataset.state = st;
      btn.setAttribute('aria-label', `Line ${i + 1} (${st}). Click to cycle state.`);
      btn.title = `Line ${i + 1}: ${st} — click to cycle`;

      const glyph = document.createElement('span');
      glyph.className = 'gutter-glyph';
      glyph.textContent = st === 'added' ? '+' : st === 'removed' ? '−' : st === 'highlight' ? '●' : st === 'dim' ? '◐' : '';

      const num = document.createElement('span');
      num.textContent = String(i + 1);

      btn.append(glyph, num);
      btn.addEventListener('click', () => cycleLineState(i));
      frag.appendChild(btn);
    }
    el.lineGutter.appendChild(frag);
    el.lineGutter.scrollTop = el.codeInput.scrollTop;
  }

  function cycleLineState(lineIdx) {
    const tab = activeTab();
    if (!tab.marks) tab.marks = {};
    const cur = LINE_STATES.includes(tab.marks[lineIdx]) ? tab.marks[lineIdx] : 'normal';
    const next = LINE_STATES[(LINE_STATES.indexOf(cur) + 1) % LINE_STATES.length];
    if (next === 'normal') {
      delete tab.marks[lineIdx];
    } else {
      tab.marks[lineIdx] = next;
    }
    renderGutter();
    scheduleRender();
  }

  function syncEditorFromTab() {
    const tab = activeTab();
    el.codeInput.value = tab.code;
    el.languageSelect.value = VALID_LANGS.has(tab.language) ? tab.language : 'auto';
    renderGutter();
  }

  function syncControlsFromState() {
    el.html.dataset.workspace = state.workspaceTheme;
    el.themeColorMeta.setAttribute('content', state.workspaceTheme === 'dark' ? '#14171c' : '#ffffff');

    for (const sw of el.themeGrid.querySelectorAll('.theme-swatch')) {
      sw.setAttribute('aria-pressed', String(sw.dataset.themeId === state.theme));
    }
    for (const btn of el.aspectBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.ratio === state.aspectRatio));
    }
    for (const btn of el.windowBtns) {
      btn.setAttribute('aria-pressed', String(btn.dataset.window === state.windowControls));
    }
    for (const btn of el.scaleBtns) {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.scale) === state.exportScale));
    }

    el.paddingRange.value = String(state.padding);
    el.paddingValue.textContent = `${state.padding}px`;
    el.radiusRange.value = String(state.radius);
    el.radiusValue.textContent = `${state.radius}px`;
    el.fontSizeRange.value = String(state.fontSize);
    el.fontSizeValue.textContent = `${state.fontSize}px`;
    el.fontSelect.value = state.fontFamily;
    el.footerHandleInput.value = state.footerHandle;
    el.lineNumbersToggle.checked = state.showLineNumbers;
    el.showTabsToggle.checked = state.showTabs;
    el.softWrapToggle.checked = state.softWrap;
    el.blurSecretsToggle.checked = state.blurSecrets;
    el.shieldCard.classList.toggle('is-active', state.blurSecrets);
    el.languageSelect.value = VALID_LANGS.has(activeTab().language) ? activeTab().language : 'auto';
    el.activeThemeName.textContent = getTheme().name;
    el.exportScaleReadout.textContent = `${state.exportScale}× PNG`;
  }

  function toggleWorkspaceTheme() {
    state.workspaceTheme = state.workspaceTheme === 'dark' ? 'light' : 'dark';
    syncControlsFromState();
    savePrefs();
  }

  /* ── Export Menu Helpers ───────────────────────────────────────────────── */
  function closeExportMenu() {
    el.exportMenu.hidden = true;
    el.exportMenuBtn.setAttribute('aria-expanded', 'false');
  }

  function toggleExportMenu() {
    const nextOpen = el.exportMenu.hidden;
    el.exportMenu.hidden = !nextOpen;
    el.exportMenuBtn.setAttribute('aria-expanded', String(nextOpen));
  }

  /* ── File Import (Drag-and-Drop + File Picker) ─────────────────────────── */
  function importFileObject(file) {
    if (!file) return;
    if (file.size > MAX_FILE_BYTES) {
      showToast('File exceeds 250 KB limit — paste a focused snippet instead.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const content = normalizeNewlines(String(reader.result || ''));
      const tab = activeTab();
      tab.name = file.name.slice(0, 48);
      tab.code = content;
      tab.marks = {};
      const detectedLang = detectLanguageFromFilename(file.name);
      tab.language = detectedLang;

      const lower = file.name.toLowerCase();
      let autoShieldTriggered = false;
      if (lower.includes('.env') || lower.includes('secret')) {
        state.blurSecrets = true;
        autoShieldTriggered = true;
      }

      syncEditorFromTab();
      renderTabsBar();
      syncControlsFromState();
      scheduleRender();

      if (autoShieldTriggered) {
        showToast(`Loaded ${file.name} — Secret Shield enabled automatically`, 'success');
      } else {
        showToast(`Loaded ${file.name}`, 'success');
      }
    };
    reader.onerror = () => {
      showToast(`Could not read ${file.name}.`, 'error');
    };
    reader.readAsText(file);
  }

  /* ── Asset Studio Mode (?assets=1) ─────────────────────────────────────── */
  function renderOgBannerCanvas() {
    const W = 1200;
    const H = 630;
    const canvas = document.createElement('canvas');
    canvas.width = W;
    canvas.height = H;
    const ctx = canvas.getContext('2d');
    const theme = THEME_MAP.obsidian || THEMES[0];

    // Flat precision dark background + subtle dot grid
    ctx.fillStyle = '#0d0f12';
    ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = '#1f2530';
    for (let y = 20; y < H; y += 24) {
      for (let x = 20; x < W; x += 24) {
        ctx.fillRect(x, y, 2, 2);
      }
    }

    // Crisp outer border accent
    ctx.strokeStyle = '#252c38';
    ctx.lineWidth = 2;
    ctx.strokeRect(24, 24, W - 48, H - 48);

    // Brand mark (matches assets/favicon.svg geometry)
    const lx = 72;
    const ly = 96;
    roundRectPath(ctx, lx, ly, 58, 58, 14);
    ctx.fillStyle = '#141923';
    ctx.fill();
    ctx.strokeStyle = '#3b82f6';
    ctx.lineWidth = 2.5;
    ctx.stroke();
    ctx.strokeStyle = '#60a5fa';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(lx + 15, ly + 22); ctx.lineTo(lx + 15, ly + 15); ctx.lineTo(lx + 22, ly + 15);
    ctx.moveTo(lx + 43, ly + 22); ctx.lineTo(lx + 43, ly + 15); ctx.lineTo(lx + 36, ly + 15);
    ctx.moveTo(lx + 15, ly + 36); ctx.lineTo(lx + 15, ly + 43); ctx.lineTo(lx + 22, ly + 43);
    ctx.moveTo(lx + 43, ly + 36); ctx.lineTo(lx + 43, ly + 43); ctx.lineTo(lx + 36, ly + 43);
    ctx.stroke();
    ctx.fillStyle = '#f1f5f9';
    roundRectPath(ctx, lx + 21, ly + 22, 12, 3.5, 1.75); ctx.fill();
    ctx.fillStyle = '#60a5fa';
    roundRectPath(ctx, lx + 21, ly + 28, 17, 3.5, 1.75); ctx.fill();
    ctx.fillStyle = '#34d399';
    roundRectPath(ctx, lx + 21, ly + 34, 10, 3.5, 1.75); ctx.fill();

    // Title & copy on left column
    ctx.textBaseline = 'alphabetic';
    ctx.textAlign = 'left';
    ctx.fillStyle = '#f8fafc';
    ctx.font = "700 58px 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText('CodeFrame', 72, 240);

    ctx.fillStyle = '#93c5fd';
    ctx.font = "600 22px 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText('Zero-Dependency Code Image Studio', 72, 286);

    ctx.fillStyle = '#9aa7bc';
    ctx.font = "400 21px 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";
    ctx.fillText('Direct Canvas 2D rendering, Git +/- diffs,', 72, 344);
    ctx.fillText('instant Secret Shield blur, and 1:1 SVG export.', 72, 376);

    // Feature pills
    const pills = [
      { text: '2x / 3x Retina', bg: '#182235', bd: '#2f4670', fg: '#93c5fd' },
      { text: 'Secret Shield', bg: '#12261b', bd: '#265c3b', fg: '#86efac' },
      { text: 'Git +/- Diffs', bg: '#261821', bd: '#5c2d41', fg: '#fda4af' }
    ];
    let px = 72;
    const py = 432;
    ctx.font = "600 15px 'JetBrains Mono', ui-monospace, monospace";
    for (const p of pills) {
      const pw = Math.ceil(ctx.measureText(p.text).width + 26);
      roundRectPath(ctx, px, py, pw, 36, 999);
      ctx.fillStyle = p.bg;
      ctx.fill();
      ctx.strokeStyle = p.bd;
      ctx.lineWidth = 1.5;
      ctx.stroke();
      ctx.fillStyle = p.fg;
      ctx.textBaseline = 'middle';
      ctx.fillText(p.text, px + 13, py + 18);
      px += pw + 12;
    }

    // Repo footer link
    ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = '#7a879c';
    ctx.font = "500 16px 'JetBrains Mono', ui-monospace, monospace";
    ctx.fillText('github.com/kikku25/codeframe  ·  MIT License', 72, 548);

    // Right column: real live-rendered code card
    const ogTab = {
      name: 'api-client.js',
      language: 'javascript',
      code: [
        'const client = createClient({',
        "  baseUrl: 'https://api.acme-dev.io',",
        "  apiKey: 'sk_live_98a7f6d5c4b3a210',",
        "  email: 'alerts@acme-dev.io',",
        '});',
        '',
        'export async function sync(org) {',
        '  const res = await client.post(org);',
        '  if (!res.ok) throw new Error("Fail");',
        '  return res.json();',
        '}'
      ].join('\n'),
      marks: { 7: 'highlight', 8: 'added', 1: 'dim' }
    };

    const cardScratch = document.createElement('canvas');
    const cCtx = cardScratch.getContext('2d');
    const layout = computeSceneLayout(cCtx, {
      theme,
      tab: ogTab,
      tabs: [ogTab],
      activeTabIndex: 0,
      padding: 0,
      radius: 16,
      fontSize: 13.5,
      windowControls: 'dots',
      showLineNumbers: true,
      showTabs: true,
      softWrap: true,
      blurSecrets: true,
      aspectRatio: 'auto',
      footerHandle: 'Secret Shield: 2 hidden',
      forceCardWidth: 516
    });
    cardScratch.width = layout.width * 2;
    cardScratch.height = layout.height * 2;
    renderToCanvas(layout, theme, cCtx, 2);

    const drawX = 612;
    const drawY = Math.round((H - layout.height) / 2);
    ctx.drawImage(cardScratch, drawX, drawY, layout.width, layout.height);

    return canvas;
  }

  function applyShowcasePreset(preset) {
    if (preset === 'hero') {
      state.workspaceTheme = 'dark';
      state.theme = 'obsidian';
      state.aspectRatio = 'auto';
      state.padding = 48;
      state.radius = 14;
      state.fontSize = 14;
      state.windowControls = 'dots';
      state.showLineNumbers = true;
      state.showTabs = true;
      state.softWrap = true;
      state.blurSecrets = true;
      state.footerHandle = '';
      state.tabs = [{
        id: 'tab-hero',
        name: 'api-client.js',
        language: 'auto',
        code: SHOWCASE_SNIPPET,
        marks: { 9: 'highlight', 10: 'added' }
      }];
      state.activeTabIndex = 0;
    } else if (preset === 'diff') {
      state.workspaceTheme = 'dark';
      state.theme = 'tokyo-ink';
      state.aspectRatio = 'auto';
      state.padding = 40;
      state.radius = 14;
      state.fontSize = 14;
      state.windowControls = 'dots';
      state.showLineNumbers = true;
      state.showTabs = true;
      state.softWrap = true;
      state.blurSecrets = true;
      state.footerHandle = 'PR #142 · Security Hardening';
      state.tabs = [{
        id: 'tab-diff',
        name: 'webhook-auth.js',
        language: 'javascript',
        code: DIFF_DEMO_SNIPPET,
        marks: { 1: 'dim', 3: 'added', 4: 'removed', 5: 'highlight', 9: 'removed', 10: 'added' }
      }];
      state.activeTabIndex = 0;
    } else if (preset === 'light') {
      state.workspaceTheme = 'light';
      state.theme = 'paper-white';
      state.aspectRatio = 'auto';
      state.padding = 48;
      state.radius = 14;
      state.fontSize = 14;
      state.windowControls = 'outline';
      state.showLineNumbers = true;
      state.showTabs = true;
      state.softWrap = true;
      state.blurSecrets = true;
      state.footerHandle = '@kikku25';
      state.tabs = [{
        id: 'tab-light',
        name: 'export-png.js',
        language: 'javascript',
        code: LIGHT_DEMO_SNIPPET,
        marks: { 3: 'highlight', 5: 'added' }
      }];
      state.activeTabIndex = 0;
    }
    syncEditorFromTab();
    renderTabsBar();
    syncControlsFromState();
    renderNow();
  }

  function initAssetStudioIfEnabled() {
    const params = new URLSearchParams(window.location.search);
    if (params.get('assets') !== '1') return;

    el.assetStudioBar.hidden = false;

    const dlOg = async () => {
      await ensureFontsLoaded();
      const canvas = renderOgBannerCanvas();
      const blob = await canvasToPngBlob(canvas);
      triggerDownload(blob, 'og-banner.png');
      showToast('Exported og-banner.png (1200×630)', 'success');
    };
    const dlPreset = async (preset, filename, scale) => {
      await ensureFontsLoaded();
      applyShowcasePreset(preset);
      const { canvas } = renderExportCanvas(scale);
      const blob = await canvasToPngBlob(canvas);
      triggerDownload(blob, filename);
      showToast(`Exported ${filename}`, 'success');
    };

    el.assetExportOgBtn.addEventListener('click', dlOg);
    el.assetExportHeroBtn.addEventListener('click', () => dlPreset('hero', 'hero-dark.png', 2));
    el.assetExportDiffBtn.addEventListener('click', () => dlPreset('diff', 'diff-and-blur.png', 2));
    el.assetExportLightBtn.addEventListener('click', () => dlPreset('light', 'light-workspace.png', 2));
    el.assetExportAllBtn.addEventListener('click', async () => {
      await dlOg();
      await dlPreset('hero', 'hero-dark.png', 2);
      await dlPreset('diff', 'diff-and-blur.png', 2);
      await dlPreset('light', 'light-workspace.png', 2);
      applyShowcasePreset('hero');
    });

    // Expose pure asset rendering helper strictly in ?assets=1 mode for automated capture
    window.__codeframeAssets = {
      applyPreset: applyShowcasePreset,
      renderOgBannerDataUrl: async () => {
        await ensureFontsLoaded();
        return renderOgBannerCanvas().toDataURL('image/png');
      }
    };
  }

  /* ── Font Readiness Lock ───────────────────────────────────────────────── */
  async function ensureFontsLoaded() {
    if (!document.fonts || !document.fonts.ready) return;
    try {
      const fontName = state.fontFamily;
      if (fontName !== 'System Mono' && typeof document.fonts.load === 'function') {
        await Promise.race([
          document.fonts.load(`400 ${state.fontSize}px "${fontName}"`),
          new Promise((res) => window.setTimeout(res, 1500))
        ]);
      }
      await Promise.race([
        document.fonts.ready,
        new Promise((res) => window.setTimeout(res, 1500))
      ]);
    } catch (_err) {
      // Fallback font stack renders immediately if fonts cannot load offline
    }
  }

  /* ── Event Wiring ──────────────────────────────────────────────────────── */
  function bindEvents() {
    el.workspaceThemeBtn.addEventListener('click', toggleWorkspaceTheme);
    el.copyLinkBtn.addEventListener('click', handleCopyShareLink);
    el.copyImageBtn.addEventListener('click', handleCopyImage);

    el.exportMenuBtn.addEventListener('click', (ev) => {
      ev.stopPropagation();
      toggleExportMenu();
    });
    document.addEventListener('click', (ev) => {
      if (!el.exportMenu.hidden && !el.exportMenu.contains(ev.target) && ev.target !== el.exportMenuBtn) {
        closeExportMenu();
      }
    });

    el.downloadPngBtn.addEventListener('click', handleDownloadPng);
    el.downloadSvgBtn.addEventListener('click', handleDownloadSvg);
    el.copyAltMdBtn.addEventListener('click', handleCopyAltAndMarkdown);

    el.scaleBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.exportScale = Number(btn.dataset.scale) === 3 ? 3 : 2;
        syncControlsFromState();
        savePrefs();
        if (lastLayout) updateStatusReadouts(lastLayout);
      });
    });

    el.blurSecretsToggle.addEventListener('change', () => {
      state.blurSecrets = el.blurSecretsToggle.checked;
      syncControlsFromState();
      scheduleRender();
    });

    el.aspectBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.aspectRatio = btn.dataset.ratio;
        syncControlsFromState();
        savePrefs();
        scheduleRender();
      });
    });

    el.paddingRange.addEventListener('input', () => {
      state.padding = clamp(el.paddingRange.value, 16, 96, 48);
      el.paddingValue.textContent = `${state.padding}px`;
      savePrefs();
      scheduleRender();
    });

    el.radiusRange.addEventListener('input', () => {
      state.radius = clamp(el.radiusRange.value, 0, 24, 14);
      el.radiusValue.textContent = `${state.radius}px`;
      savePrefs();
      scheduleRender();
    });

    el.windowBtns.forEach((btn) => {
      btn.addEventListener('click', () => {
        state.windowControls = btn.dataset.window;
        syncControlsFromState();
        savePrefs();
        scheduleRender();
      });
    });

    el.languageSelect.addEventListener('change', () => {
      activeTab().language = el.languageSelect.value;
      scheduleRender();
    });

    el.fontSelect.addEventListener('change', async () => {
      state.fontFamily = el.fontSelect.value;
      savePrefs();
      await ensureFontsLoaded();
      renderNow();
    });

    el.fontSizeRange.addEventListener('input', () => {
      state.fontSize = clamp(el.fontSizeRange.value, 12, 20, 14);
      el.fontSizeValue.textContent = `${state.fontSize}px`;
      savePrefs();
      scheduleRender();
    });

    el.footerHandleInput.addEventListener('input', () => {
      state.footerHandle = el.footerHandleInput.value.slice(0, 48);
      savePrefs();
      scheduleRender();
    });

    el.lineNumbersToggle.addEventListener('change', () => {
      state.showLineNumbers = el.lineNumbersToggle.checked;
      savePrefs();
      scheduleRender();
    });

    el.showTabsToggle.addEventListener('change', () => {
      state.showTabs = el.showTabsToggle.checked;
      savePrefs();
      scheduleRender();
    });

    el.softWrapToggle.addEventListener('change', () => {
      state.softWrap = el.softWrapToggle.checked;
      savePrefs();
      scheduleRender();
    });

    // Code Editor events
    el.codeInput.addEventListener('input', () => {
      activeTab().code = normalizeNewlines(el.codeInput.value);
      renderGutter();
      scheduleRender();
    });

    el.codeInput.addEventListener('scroll', () => {
      el.lineGutter.scrollTop = el.codeInput.scrollTop;
    });

    el.codeInput.addEventListener('keydown', (ev) => {
      if (ev.key === 'Escape') {
        el.codeInput.blur();
        return;
      }
      if (ev.key === 'Tab' && !ev.shiftKey) {
        ev.preventDefault();
        const start = el.codeInput.selectionStart;
        const end = el.codeInput.selectionEnd;
        const val = el.codeInput.value;
        el.codeInput.value = val.slice(0, start) + '  ' + val.slice(end);
        el.codeInput.selectionStart = el.codeInput.selectionEnd = start + 2;
        activeTab().code = normalizeNewlines(el.codeInput.value);
        scheduleRender();
      }
    });

    // Tabs & Toolbar
    el.addTabBtn.addEventListener('click', () => {
      if (state.tabs.length >= MAX_TABS) return;
      const num = state.tabs.length + 1;
      state.tabs.push({
        id: `tab-${tabIdSeq++}`,
        name: `snippet-${num}.js`,
        language: 'auto',
        code: `// File ${num}\nconsole.log('Hello from CodeFrame!');\n`,
        marks: {}
      });
      state.activeTabIndex = state.tabs.length - 1;
      syncEditorFromTab();
      renderTabsBar();
      scheduleRender();
      el.codeInput.focus();
    });

    el.clearMarksBtn.addEventListener('click', () => {
      activeTab().marks = {};
      renderGutter();
      scheduleRender();
      showToast('Cleared all line highlights and diff marks');
    });

    el.loadFileBtn.addEventListener('click', () => el.fileInput.click());
    el.fileInput.addEventListener('change', () => {
      if (el.fileInput.files && el.fileInput.files[0]) {
        importFileObject(el.fileInput.files[0]);
      }
      el.fileInput.value = '';
    });

    // Drag-and-Drop anywhere on window
    window.addEventListener('dragenter', (ev) => {
      if (!ev.dataTransfer || !Array.from(ev.dataTransfer.types).includes('Files')) return;
      ev.preventDefault();
      dragDepth += 1;
      el.dropOverlay.classList.add('is-visible');
      el.dropOverlay.setAttribute('aria-hidden', 'false');
    });
    window.addEventListener('dragover', (ev) => {
      if (!ev.dataTransfer || !Array.from(ev.dataTransfer.types).includes('Files')) return;
      ev.preventDefault();
    });
    window.addEventListener('dragleave', (ev) => {
      if (!ev.dataTransfer || !Array.from(ev.dataTransfer.types).includes('Files')) return;
      dragDepth = Math.max(0, dragDepth - 1);
      if (dragDepth === 0) {
        el.dropOverlay.classList.remove('is-visible');
        el.dropOverlay.setAttribute('aria-hidden', 'true');
      }
    });
    window.addEventListener('drop', (ev) => {
      ev.preventDefault();
      dragDepth = 0;
      el.dropOverlay.classList.remove('is-visible');
      el.dropOverlay.setAttribute('aria-hidden', 'true');
      const file = ev.dataTransfer && ev.dataTransfer.files && ev.dataTransfer.files[0];
      if (file) importFileObject(file);
    });

    // Shortcuts Dialog
    el.shortcutsOpenBtn.addEventListener('click', () => {
      if (typeof el.shortcutsDialog.showModal === 'function') {
        el.shortcutsDialog.showModal();
      }
    });
    el.shortcutsCloseBtn.addEventListener('click', () => el.shortcutsDialog.close());
    el.shortcutsDialog.addEventListener('click', (ev) => {
      if (ev.target === el.shortcutsDialog) el.shortcutsDialog.close();
    });

    // Global Keyboard Shortcuts
    window.addEventListener('keydown', (ev) => {
      const mod = ev.ctrlKey || ev.metaKey;
      if (ev.key === 'Escape' && !el.exportMenu.hidden) {
        closeExportMenu();
        return;
      }
      if (!mod) return;

      const key = ev.key.toLowerCase();
      if (key === 's' && !ev.shiftKey) {
        ev.preventDefault();
        handleDownloadPng();
      } else if (key === 'c' && ev.shiftKey) {
        ev.preventDefault();
        handleCopyImage();
      } else if (key === 'k' && !ev.shiftKey) {
        ev.preventDefault();
        toggleWorkspaceTheme();
      }
    });
  }

  /* ── Bootstrap ─────────────────────────────────────────────────────────── */
  async function init() {
    buildThemeGrid();
    buildLanguageSelect();

    loadPrefs();
    const hydrated = await hydrateFromHash();
    syncEditorFromTab();
    renderTabsBar();
    syncControlsFromState();
    bindEvents();
    initAssetStudioIfEnabled();

    await ensureFontsLoaded();
    renderNow();

    if (hydrated) {
      showToast('Restored shared CodeFrame snippet', 'success');
    }

    // Re-draw cleanly if web fonts finish slightly after timeout
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => scheduleRender()).catch(() => {});
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
