'use strict';

// Pure codec helpers (exported under CommonJS for Node tests).
const PRISM_TINTS = { cotton: 'c', washi: 'w', mist: 'm' };
const PRISM_TINT_FROM_CODE = { c: 'cotton', w: 'washi', m: 'mist' };
const MAX_NOTE_CHARS = 240;

function sanitizeNoteText(raw) {
  return String(raw ?? '')
    .replace(/\r\n?/g, '\n')
    .replace(/[\x00-\x08\x0b\x0c\x0e-\x1f\x7f]/g, '')
    .slice(0, MAX_NOTE_CHARS);
}

function bytesToBase64Url(bytes) {
  let bin = '';
  for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlToBytes(str) {
  if (typeof str !== 'string' || !/^[A-Za-z0-9\-_]+$/.test(str) || str.length > 2048) {
    throw Error('Invalid base64url payload');
  }
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '='.repeat((4 - (str.length % 4)) % 4);
  const bin = atob(padded);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

function encodeLetterHash(text, tint = 'cotton') {
  const clean = sanitizeNoteText(text).trim();
  if (!clean) return '';
  const code = PRISM_TINTS[tint] || 'c';
  const bytes = new TextEncoder().encode(clean);
  return '#m=v1.' + code + '.' + bytesToBase64Url(bytes);
}

function decodeLetterHash(hash) {
  if (!hash || typeof hash !== 'string') return { status: 'empty' };
  const raw = hash.startsWith('#') ? hash.slice(1) : hash;
  if (!raw) return { status: 'empty' };
  const params = new URLSearchParams(raw);
  const payload = params.get('m');
  if (payload === null) return { status: 'empty' };
  if (!payload.trim()) return { status: 'invalid' };
  try {
    let tint = 'cotton';
    let encoded = payload.trim();
    if (encoded.startsWith('v1.')) {
      const parts = encoded.split('.');
      if (parts.length !== 3 || !PRISM_TINT_FROM_CODE[parts[1]]) return { status: 'invalid' };
      tint = PRISM_TINT_FROM_CODE[parts[1]];
      encoded = parts[2];
    }
    const bytes = base64UrlToBytes(encoded);
    const decoded = sanitizeNoteText(new TextDecoder('utf-8', { fatal: true }).decode(bytes)).trim();
    if (!decoded) return { status: 'invalid' };
    return { status: 'ok', text: decoded, tint };
  } catch {
    return { status: 'invalid' };
  }
}

if (typeof module !== 'undefined' && module.exports) {
  module.exports = { encodeLetterHash, decodeLetterHash, sanitizeNoteText, MAX_NOTE_CHARS };
}

if (typeof document !== 'undefined') {
  const el = id => document.getElementById(id);
  const storageLangKey = 'prism-letter.language';
  const storageSchemaKey = 'prism-letter.schema';

  const errorBanner = el('errorBanner');
  const language = el('language');
  const helpDialog = el('helpDialog');
  const writeDialog = el('writeDialog');
  const paperStage = el('paperStage');
  const paperGrain = el('paperGrain');
  const prismCanvas = el('prismCanvas');
  const letterGhost = el('letterGhost');
  const letterInk = el('letterInk');
  const stageHint = el('stageHint');
  const noteInput = el('noteInput');
  const charCount = el('charCount');
  const lineHint = el('lineHint');
  const linkBox = el('linkBox');
  const linkOutput = el('linkOutput');
  const toast = el('toast');
  const toastText = el('toastText');
  const toastUndo = el('toastUndo');
  const dialogToast = el('dialogToast');
  const dialogToastText = el('dialogToastText');
  const dialogToastUndo = el('dialogToastUndo');
  const writeLabel = el('writeLabel');
  const tiltBtn = el('tiltBtn');
  const beamBtn = el('beamBtn');
  const beamLabel = el('beamLabel');

  let choice = matchLanguage(new URLSearchParams(location.search).get('lang'));
  try {
    localStorage.setItem(storageSchemaKey, '1');
    if (!choice) choice = matchLanguage(localStorage.getItem(storageLangKey));
  } catch {}

  let currentLang = 'en';
  let beamMode = 'prism'; // 'prism' | 'lantern' | 'daylight'
  let paperTint = 'cotton';
  let draftTint = 'cotton';
  let customText = null; // null => localized sample letter
  let letterMode = 'sample'; // 'sample' | 'received' | 'composed'
  let lastSealedHash = '';
  let toastTimer = null;
  let undoCallback = null;
  let hasInteracted = false;

  // Optical beam state (normalized 0..1 coordinates inside paperStage)
  const reduceMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const beam = { x: 0.42, y: 0.44, tx: 0.42, ty: 0.44, trail: [] };
  let stageW = 360, stageH = 360, dpr = 1;
  let rafId = 0;
  let lastFrame = 0;

  // Tilt sensor state
  let tiltActive = false;
  let tiltProbing = false;
  let tiltKnownUnavailable = false;
  let tiltOrigin = null;
  let tiltCheckTimer = null;

  const dustMotes = Array.from({ length: 14 }, (_, i) => ({
    x: ((i * 73) % 97) / 97,
    y: ((i * 41) % 89) / 89,
    r: 0.9 + (i % 3) * 0.55,
    s: 0.008 + (i % 4) * 0.004,
    p: i * 1.37
  }));

  function showErrorEscape() {
    if (errorBanner) errorBanner.hidden = false;
  }
  window.addEventListener('error', showErrorEscape);
  window.addEventListener('unhandledrejection', showErrorEscape);
  el('errorReload').onclick = () => history.go(0);
  el('errorReset').onclick = () => {
    try {
      localStorage.removeItem(storageLangKey);
      localStorage.removeItem(storageSchemaKey);
    } catch {}
    location.replace(location.pathname);
  };

  // Expose safe update check hook for site.js (don't reload mid-composition).
  window.prismLetterBusy = () => Boolean(writeDialog.open);

  el('version').textContent = typeof RELEASE === 'string' ? RELEASE : 'v001';

  language.add(new Option('', 'auto'));
  for (const [code, text] of Object.entries(messages)) language.add(new Option(text.name, code));

  function t() {
    return messages[currentLang] || messages.en;
  }

  function setMainToastVisible(visible) {
    toast.hidden = !visible;
    if (visible && typeof toast.showPopover === 'function') {
      try { toast.showPopover(); } catch {}
    } else if (!visible && typeof toast.hidePopover === 'function') {
      try { toast.hidePopover(); } catch {}
    }
  }

  function hideToasts() {
    clearTimeout(toastTimer);
    undoCallback = null;
    setMainToastVisible(false);
    dialogToast.hidden = true;
  }

  function showToast(msg, onUndo = null) {
    clearTimeout(toastTimer);
    undoCallback = onUndo;
    const inDialog = Boolean(writeDialog.open);
    if (inDialog) {
      setMainToastVisible(false);
      dialogToastText.textContent = msg;
      dialogToastUndo.hidden = !onUndo;
      dialogToast.hidden = false;
    } else {
      dialogToast.hidden = true;
      toastText.textContent = msg;
      toastUndo.hidden = !onUndo;
      setMainToastVisible(true);
    }
    toastTimer = setTimeout(() => {
      if (inDialog) dialogToast.hidden = true;
      else setMainToastVisible(false);
      undoCallback = null;
    }, onUndo ? 5000 : 2200);
  }

  function triggerUndo() {
    const fn = undoCallback;
    hideToasts();
    if (fn) fn();
  }

  toastUndo.onclick = triggerUndo;
  dialogToastUndo.onclick = triggerUndo;
  writeDialog.addEventListener('close', () => {
    if (!dialogToast.hidden) {
      dialogToast.hidden = true;
      undoCallback = null;
      clearTimeout(toastTimer);
    }
  });

  function updateWriteButtonUI() {
    const words = t();
    if (writeLabel) {
      writeLabel.textContent = letterMode === 'received' ? words.reply : words.write;
    }
  }

  function setLetterText(value) {
    const safe = sanitizeNoteText(value);
    letterInk.textContent = safe;
    const inner = document.createElement('div');
    inner.className = 'letter-ghost-inner';
    inner.textContent = safe;
    letterGhost.replaceChildren(inner);
    drawPaperGrain();
    updateBeamMask();
    scheduleRender();
  }

  function updateBeamUI() {
    const words = t();
    paperStage.dataset.beam = beamMode;
    beamBtn.dataset.mode = beamMode;
    beamLabel.textContent =
      beamMode === 'daylight' ? words.beamDaylight :
      beamMode === 'lantern' ? words.beamLantern :
      words.beamPrism;
    if (beamMode === 'daylight') {
      stageHint.textContent = words.stageHintDaylight;
      stageHint.classList.remove('is-quiet');
    } else {
      stageHint.textContent = words.stageHint;
      stageHint.classList.toggle('is-quiet', hasInteracted);
    }
    updateBeamMask();
    scheduleRender();
  }

  function setTint(tint) {
    paperTint = PRISM_TINTS[tint] ? tint : 'cotton';
    paperStage.dataset.tint = paperTint;
    drawPaperGrain();
    scheduleRender();
  }

  function setDraftTint(tint) {
    draftTint = PRISM_TINTS[tint] ? tint : 'cotton';
    for (const chip of document.querySelectorAll('.tint-chip')) {
      chip.setAttribute('aria-pressed', String(chip.dataset.tint === draftTint));
    }
    updateLinkPreview();
  }

  function buildShareUrl(text, tint) {
    const hash = encodeLetterHash(text, tint);
    const base = location.protocol === 'file:'
      ? location.href.split('#')[0]
      : location.origin + location.pathname + (choice ? '?lang=' + encodeURIComponent(choice) : '');
    return hash ? base + hash : base;
  }

  function updateLinkPreview() {
    const val = noteInput.value;
    charCount.textContent = val.length + ' / ' + MAX_NOTE_CHARS;
    const lineCount = val ? val.replace(/\r\n?/g, '\n').split('\n').length : 0;
    const isLong = lineCount > 3;
    lineHint.textContent = isLong ? t().lineLongHint : t().lineHint;
    lineHint.classList.toggle('is-long', isLong);
    linkBox.hidden = true;
    linkOutput.value = '';
  }

  function translate() {
    currentLang = choice || detectLanguage(navigator.languages, navigator.language);
    const words = t();
    document.documentElement.lang = currentLang;
    document.documentElement.dir = currentLang === 'ar' ? 'rtl' : 'ltr';
    document.title = words.appName;
    language.options[0].textContent = words.auto;
    language.value = choice || 'auto';

    el('language').setAttribute('aria-label', words.language);
    el('help').setAttribute('aria-label', words.help);
    el('close').setAttribute('aria-label', words.close);
    el('writeClose').setAttribute('aria-label', words.close);
    paperStage.setAttribute('aria-label', words.stageLabel);
    noteInput.placeholder = words.notePlaceholder;

    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.dataset.text;
      if (words[key]) node.textContent = words[key];
    }

    const fb = el('feedback');
    if (fb) {
      const ver = typeof RELEASE === 'string' ? RELEASE : 'v001';
      const params = new URLSearchParams({ app: 'prism-letter', v: ver, lang: currentLang });
      fb.setAttribute('href', 'https://peterkuo.github.io/webApps/feedback/?' + params.toString());
    }

    setLetterText(customText === null ? words.sampleLetter : customText);
    updateWriteButtonUI();
    updateBeamUI();
    updateLinkPreview();
  }

  language.onchange = () => {
    choice = matchLanguage(language.value);
    try {
      if (choice) localStorage.setItem(storageLangKey, choice);
      else localStorage.removeItem(storageLangKey);
    } catch {}
    if (location.protocol !== 'file:') {
      const url = new URL(location.href);
      url.searchParams.delete('lang');
      history.replaceState(history.state, '', url.pathname + url.search + url.hash);
    }
    translate();
  };

  window.addEventListener('languagechange', () => {
    if (!choice) translate();
  });

  // Procedural heavy cotton paper texture — zero CSS url(), zero external images.
  function drawPaperGrain() {
    const rect = paperStage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    stageW = Math.max(1, Math.round(rect.width));
    stageH = Math.max(1, Math.round(rect.height));
    dpr = Math.min(window.devicePixelRatio || 1, 2);

    paperGrain.width = Math.round(stageW * dpr);
    paperGrain.height = Math.round(stageH * dpr);
    prismCanvas.width = Math.round(stageW * dpr);
    prismCanvas.height = Math.round(stageH * dpr);

    const ctx = paperGrain.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, stageW, stageH);

    // Deterministic pseudo-random generator for stable tactile fiber texture
    let seed = paperTint === 'washi' ? 3917 : paperTint === 'mist' ? 7411 : 1823;
    const rand = () => {
      seed = (seed * 1664525 + 1013904223) >>> 0;
      return seed / 4294967296;
    };

    const fiberColor = paperTint === 'mist' ? 'rgba(62,76,84,' : 'rgba(116,102,80,';
    const lightColor = 'rgba(255,253,248,';

    const fiberCount = Math.min(420, Math.round((stageW * stageH) / 480));
    ctx.lineCap = 'round';
    for (let i = 0; i < fiberCount; i++) {
      const x = rand() * stageW;
      const y = rand() * stageH;
      const len = 3 + rand() * 14;
      const ang = (rand() - 0.5) * (paperTint === 'washi' ? 1.4 : 3.14);
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
      ctx.lineWidth = 0.5 + rand() * 0.7;
      ctx.strokeStyle = (i % 3 === 0 ? lightColor : fiberColor) + (0.02 + rand() * 0.045).toFixed(3) + ')';
      ctx.stroke();
    }

    // Fine cotton speckle flecks
    const speckCount = Math.min(320, Math.round((stageW * stageH) / 650));
    for (let i = 0; i < speckCount; i++) {
      const x = rand() * stageW;
      const y = rand() * stageH;
      const r = 0.4 + rand() * 0.9;
      ctx.fillStyle = (i % 2 === 0 ? fiberColor : lightColor) + (0.025 + rand() * 0.04).toFixed(3) + ')';
      ctx.fillRect(x, y, r, r);
    }

    // Tiny corner registration ticks matching archival stationery
    ctx.strokeStyle = fiberColor + '0.24)';
    ctx.lineWidth = 1;
    const m = 10, tLen = 8;
    const corners = [
      [m, m, 1, 1], [stageW - m, m, -1, 1],
      [m, stageH - m, 1, -1], [stageW - m, stageH - m, -1, -1]
    ];
    for (const [cx, cy, dx, dy] of corners) {
      ctx.beginPath();
      ctx.moveTo(cx, cy + dy * tLen);
      ctx.lineTo(cx, cy);
      ctx.lineTo(cx + dx * tLen, cy);
      ctx.stroke();
    }
  }

  function currentRadius() {
    const base = Math.min(stageW, stageH);
    if (beamMode === 'lantern') return Math.max(150, Math.min(280, base * 0.62));
    return Math.max(115, Math.min(185, base * 0.42));
  }

  function updateBeamMask() {
    const px = beam.x * stageW;
    const py = beam.y * stageH;
    const r = currentRadius();
    paperStage.style.setProperty('--beam-x', px.toFixed(1) + 'px');
    paperStage.style.setProperty('--beam-y', py.toFixed(1) + 'px');
    paperStage.style.setProperty('--beam-r', r.toFixed(1) + 'px');
  }

  function renderPrism(now) {
    const ctx = prismCanvas.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, stageW, stageH);

    if (beamMode === 'daylight') return;

    const px = beam.x * stageW;
    const py = beam.y * stageH;
    const r = currentRadius();

    // Gentle ambient veil outside the beam so unlit sheet reads like pure blank stationery
    const dimGrad = ctx.createRadialGradient(px, py, r * 0.35, px, py, Math.max(stageW, stageH) * 0.95);
    dimGrad.addColorStop(0, 'rgba(255, 253, 246, 0)');
    dimGrad.addColorStop(0.55, 'rgba(132, 124, 108, 0.02)');
    dimGrad.addColorStop(1, 'rgba(116, 108, 94, 0.085)');
    ctx.fillStyle = dimGrad;
    ctx.fillRect(0, 0, stageW, stageH);

    // Subtle trailing persistence glow for silky hand-sweep sensation
    for (let i = 0; i < beam.trail.length; i++) {
      const pt = beam.trail[i];
      const frac = (i + 1) / (beam.trail.length + 1);
      const tg = ctx.createRadialGradient(pt.x * stageW, pt.y * stageH, 0, pt.x * stageW, pt.y * stageH, r * 0.58);
      tg.addColorStop(0, 'rgba(255, 251, 238, ' + (frac * 0.08).toFixed(3) + ')');
      tg.addColorStop(1, 'rgba(255, 251, 238, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.arc(pt.x * stageW, pt.y * stageH, r * 0.58, 0, Math.PI * 2);
      ctx.fill();
    }

    // Optical chromatic dispersion offset vector driven by beam incidence angle
    const dx = beam.x - 0.5;
    const dy = beam.y - 0.5;
    const dispScale = beamMode === 'prism' ? 38 : 18;
    const ox = dx * dispScale + (beamMode === 'prism' ? 14 : 6);
    const oy = dy * dispScale - (beamMode === 'prism' ? 6 : 2);

    // Delicate ring-weighted spectral fringes (real glass caustic refraction feel)
    const bands = beamMode === 'prism'
      ? [
          { x: px - ox * 1.15, y: py - oy * 0.9, r: r * 1.08, rgb: '234, 168, 84', a: 0.24 },
          { x: px - ox * 0.48, y: py - oy * 0.35, r: r * 1.02, rgb: '216, 134, 164', a: 0.19 },
          { x: px + ox * 0.52, y: py + oy * 0.4, r: r * 1.06, rgb: '96, 184, 206', a: 0.24 },
          { x: px + ox * 1.18, y: py + oy * 0.92, r: r * 1.02, rgb: '142, 130, 204', a: 0.18 }
        ]
      : [
          { x: px - ox * 0.5, y: py - oy * 0.3, r: r * 1.08, rgb: '234, 182, 108', a: 0.15 },
          { x: px + ox * 0.5, y: py + oy * 0.3, r: r * 1.05, rgb: '122, 188, 204', a: 0.13 }
        ];

    for (const band of bands) {
      const g = ctx.createRadialGradient(band.x, band.y, band.r * 0.32, band.x, band.y, band.r);
      g.addColorStop(0, 'rgba(' + band.rgb + ', 0)');
      g.addColorStop(0.45, 'rgba(' + band.rgb + ', ' + (band.a * 0.72).toFixed(3) + ')');
      g.addColorStop(0.72, 'rgba(' + band.rgb + ', ' + band.a.toFixed(3) + ')');
      g.addColorStop(1, 'rgba(' + band.rgb + ', 0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(band.x, band.y, band.r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Crisp sunlit prism core illuminating cotton grain behind the revealed ink
    const core = ctx.createRadialGradient(px, py, 0, px, py, r * 0.86);
    core.addColorStop(0, 'rgba(255, 254, 249, 0.78)');
    core.addColorStop(0.55, 'rgba(255, 252, 242, 0.42)');
    core.addColorStop(1, 'rgba(255, 252, 242, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(px, py, r * 0.86, 0, Math.PI * 2);
    ctx.fill();

    // Very subtle outer glass caustic arc rim (never cuts across text harshly)
    if (beamMode === 'prism') {
      const rim = ctx.createRadialGradient(px, py, r * 0.72, px, py, r * 0.92);
      rim.addColorStop(0, 'rgba(255,255,255,0)');
      rim.addColorStop(0.5, 'rgba(255,253,245,0.28)');
      rim.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = rim;
      ctx.beginPath();
      ctx.arc(px, py, r * 0.92, 0, Math.PI * 2);
      ctx.fill();
    }

    // Quiet dust motes catching light inside the beam (paused on reduced-motion)
    if (!reduceMotion()) {
      const sec = now * 0.001;
      for (const m of dustMotes) {
        const mx = ((m.x + sec * m.s * 0.35) % 1) * stageW;
        const my = ((m.y + Math.sin(sec * 0.4 + m.p) * 0.02 + 1) % 1) * stageH;
        const dist = Math.hypot(mx - px, my - py);
        if (dist > r * 0.82) continue;
        const alpha = (1 - dist / (r * 0.82)) * 0.48;
        ctx.fillStyle = 'rgba(255, 253, 245, ' + alpha.toFixed(3) + ')';
        ctx.beginPath();
        ctx.arc(mx, my, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  function step(now) {
    rafId = 0;
    const dt = lastFrame ? Math.min(0.05, (now - lastFrame) / 1000) : 0.016;
    lastFrame = now;

    if (!hasInteracted && !tiltActive && beamMode !== 'daylight' && !reduceMotion()) {
      // Gentle slow sunlit Lissajous drift inviting interaction within 1 second
      const s = now * 0.00055;
      beam.tx = 0.5 + Math.sin(s) * 0.24;
      beam.ty = 0.46 + Math.sin(s * 0.7 + 0.8) * 0.14;
    }

    const lerp = reduceMotion() ? 1 : 1 - Math.exp(-13 * dt);
    const prevX = beam.x, prevY = beam.y;
    beam.x += (beam.tx - beam.x) * lerp;
    beam.y += (beam.ty - beam.y) * lerp;

    if (Math.hypot(beam.x - prevX, beam.y - prevY) > 0.004 && !reduceMotion()) {
      beam.trail.push({ x: beam.x, y: beam.y });
      if (beam.trail.length > 6) beam.trail.shift();
    } else if (beam.trail.length && (Math.hypot(beam.x - beam.tx, beam.y - beam.ty) < 0.002)) {
      beam.trail.shift();
    }

    updateBeamMask();
    renderPrism(now);

    const settling = Math.hypot(beam.tx - beam.x, beam.ty - beam.y) > 0.001 || beam.trail.length > 0;
    const keepDrifting = !hasInteracted && !tiltActive && beamMode !== 'daylight' && !reduceMotion();
    if ((keepDrifting || settling || tiltActive) && !document.hidden) {
      rafId = requestAnimationFrame(step);
    }
  }

  function scheduleRender() {
    if (!rafId && !document.hidden) {
      lastFrame = 0;
      rafId = requestAnimationFrame(step);
    }
  }

  function markInteracted() {
    if (!hasInteracted) {
      hasInteracted = true;
      stageHint.classList.add('is-quiet');
    }
  }

  function aimAtClientPoint(clientX, clientY) {
    if (tiltActive || tiltProbing) stopTilt(true);
    const rect = paperStage.getBoundingClientRect();
    if (!rect.width || !rect.height) return;
    const nx = (clientX - rect.left) / rect.width;
    const ny = (clientY - rect.top) / rect.height;
    beam.tx = Math.max(0.03, Math.min(0.97, nx));
    beam.ty = Math.max(0.04, Math.min(0.96, ny));
    markInteracted();
    scheduleRender();
  }

  // Pointer & touch handling (ignores interaction when in Daylight copy/select mode)
  paperStage.addEventListener('pointerdown', e => {
    if (beamMode === 'daylight') return;
    aimAtClientPoint(e.clientX, e.clientY);
  });
  paperStage.addEventListener('pointermove', e => {
    if (beamMode === 'daylight') return;
    if (e.pointerType === 'mouse' || e.buttons > 0 || e.pressure > 0 || e.pointerType === 'touch') {
      aimAtClientPoint(e.clientX, e.clientY);
    }
  });

  // Keyboard nudge on the paper stage
  paperStage.addEventListener('keydown', e => {
    const delta = e.shiftKey ? 0.14 : 0.07;
    let moved = false;
    if (e.key === 'ArrowLeft') { beam.tx = Math.max(0.04, beam.tx - delta); moved = true; }
    else if (e.key === 'ArrowRight') { beam.tx = Math.min(0.96, beam.tx + delta); moved = true; }
    else if (e.key === 'ArrowUp') { beam.ty = Math.max(0.05, beam.ty - delta); moved = true; }
    else if (e.key === 'ArrowDown') { beam.ty = Math.min(0.95, beam.ty + delta); moved = true; }
    else if (e.key === ' ') {
      e.preventDefault();
      cycleBeam();
      return;
    }
    if (moved) {
      e.preventDefault();
      if (tiltActive || tiltProbing) stopTilt(true);
      markInteracted();
      scheduleRender();
    }
  });

  // Gyroscope / DeviceOrientation handling
  function handleOrientation(e) {
    if (!tiltActive && !tiltProbing) return;
    if (typeof e.beta !== 'number' || typeof e.gamma !== 'number') {
      if (tiltProbing) {
        tiltKnownUnavailable = true;
        stopTilt(true);
        showToast(t().tiltUnavailable);
      }
      return;
    }
    if (tiltProbing) {
      tiltProbing = false;
      clearTimeout(tiltCheckTimer);
      if (beamMode === 'daylight') {
        beamMode = 'prism';
        updateBeamUI();
      }
      tiltActive = true;
      tiltOrigin = { beta: e.beta, gamma: e.gamma };
      tiltBtn.setAttribute('aria-pressed', 'true');
      showToast(t().tiltOn);
      scheduleRender();
      return;
    }
    if (!tiltOrigin) {
      tiltOrigin = { beta: e.beta, gamma: e.gamma };
    }
    const dg = Math.max(-24, Math.min(24, e.gamma - tiltOrigin.gamma));
    const db = Math.max(-22, Math.min(22, e.beta - tiltOrigin.beta));
    beam.tx = Math.max(0.05, Math.min(0.95, 0.5 + dg / 44));
    beam.ty = Math.max(0.06, Math.min(0.94, 0.48 + db / 40));
    markInteracted();
    scheduleRender();
  }

  function stopTilt(silent = false) {
    const wasActive = tiltActive;
    tiltActive = false;
    tiltProbing = false;
    tiltOrigin = null;
    clearTimeout(tiltCheckTimer);
    window.removeEventListener('deviceorientation', handleOrientation);
    tiltBtn.setAttribute('aria-pressed', 'false');
    if (!silent && wasActive) showToast(t().tiltOff);
  }

  async function toggleTilt() {
    if (tiltActive) {
      stopTilt(false);
      return;
    }
    if (tiltProbing) return;
    if (typeof window.DeviceOrientationEvent === 'undefined' || tiltKnownUnavailable) {
      showToast(t().tiltUnavailable);
      return;
    }
    try {
      if (typeof window.DeviceOrientationEvent.requestPermission === 'function') {
        const res = await window.DeviceOrientationEvent.requestPermission();
        if (res !== 'granted') {
          showToast(t().tiltDenied);
          return;
        }
      }
    } catch {
      showToast(t().tiltDenied);
      return;
    }

    tiltProbing = true;
    tiltOrigin = null;
    window.addEventListener('deviceorientation', handleOrientation);

    tiltCheckTimer = setTimeout(() => {
      if (tiltProbing) {
        tiltKnownUnavailable = true;
        stopTilt(true);
        showToast(t().tiltUnavailable);
      }
    }, 700);
  }

  function cycleBeam() {
    beamMode = beamMode === 'prism' ? 'lantern' : beamMode === 'lantern' ? 'daylight' : 'prism';
    markInteracted();
    updateBeamUI();
  }

  async function copyText(str) {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(str);
        return true;
      }
    } catch {}
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      ta.remove();
      return ok;
    } catch {
      return false;
    }
  }

  function openWriteDialog(prefillOwn = true) {
    if (prefillOwn && letterMode === 'composed' && noteInput.value === '' && customText !== null) {
      noteInput.value = customText;
    }
    setDraftTint(paperTint);
    updateLinkPreview();
    dialogToast.hidden = true;
    writeDialog.showModal();
    noteInput.focus();
  }

  async function shareCurrentLetter() {
    if (letterMode === 'sample' || customText === null) {
      openWriteDialog(false);
      showToast(t().writeBeforeShare);
      return;
    }
    const url = buildShareUrl(customText, paperTint);
    if (navigator.share && navigator.canShare?.({ url })) {
      try {
        await navigator.share({ title: t().sharedTitle, url });
        return;
      } catch (err) {
        if (err?.name === 'AbortError') return;
      }
    }
    const ok = await copyText(url);
    if (ok) {
      showToast(t().linkCopied);
    } else {
      noteInput.value = customText;
      setDraftTint(paperTint);
      updateLinkPreview();
      linkOutput.value = url;
      linkBox.hidden = false;
      writeDialog.showModal();
      showToast(t().copyFailed);
      linkOutput.focus();
      linkOutput.select();
    }
  }

  function sealDraft(val) {
    customText = val;
    letterMode = 'composed';
    setTint(draftTint);
    setLetterText(customText);
    const hash = encodeLetterHash(customText, paperTint);
    lastSealedHash = hash;
    if (location.protocol !== 'file:') {
      history.replaceState(history.state, '', location.pathname + location.search + hash);
    } else {
      location.hash = hash;
    }
    beamMode = 'prism';
    hasInteracted = false;
    stageHint.classList.remove('is-quiet');
    updateWriteButtonUI();
    updateBeamUI();
    return buildShareUrl(customText, paperTint);
  }

  // Dock button wiring
  el('help').onclick = () => helpDialog.showModal();
  el('writeBtn').onclick = () => openWriteDialog(true);
  tiltBtn.onclick = toggleTilt;
  beamBtn.onclick = cycleBeam;
  el('shareBtn').onclick = shareCurrentLetter;

  // Composer controls
  noteInput.addEventListener('input', updateLinkPreview);
  for (const chip of document.querySelectorAll('.tint-chip')) {
    chip.onclick = () => setDraftTint(chip.dataset.tint);
  }
  el('applyBtn').onclick = async () => {
    const val = sanitizeNoteText(noteInput.value).trim();
    if (!val) {
      showToast(t().emptyNote);
      noteInput.focus();
      return;
    }
    const url = sealDraft(val);
    const ok = await copyText(url);
    if (ok) {
      writeDialog.close();
      paperStage.focus({ preventScroll: true });
      showToast(t().sealedCopiedToast);
    } else {
      linkOutput.value = url;
      linkBox.hidden = false;
      showToast(t().copyFailed);
      linkOutput.focus();
      linkOutput.select();
    }
  };
  el('sealOnlyBtn').onclick = () => {
    const val = sanitizeNoteText(noteInput.value).trim();
    if (!val) {
      showToast(t().emptyNote);
      noteInput.focus();
      return;
    }
    sealDraft(val);
    writeDialog.close();
    paperStage.focus({ preventScroll: true });
    showToast(t().sealedToast);
  };
  el('clearDraftBtn').onclick = () => {
    const prev = noteInput.value;
    if (!prev) return;
    noteInput.value = '';
    updateLinkPreview();
    showToast(t().clearedToast, () => {
      noteInput.value = prev;
      updateLinkPreview();
      noteInput.focus();
    });
  };

  // Global keyboard shortcut: ? opens help when not typing
  document.addEventListener('keydown', e => {
    if (e.defaultPrevented || e.ctrlKey || e.metaKey || e.altKey) return;
    const tag = document.activeElement?.tagName;
    if (tag === 'TEXTAREA' || tag === 'INPUT' || tag === 'SELECT') return;
    if (e.key === '?' && !helpDialog.open && !writeDialog.open) {
      e.preventDefault();
      helpDialog.showModal();
    }
  });

  // Load letter from initial URL hash if present
  function applyHash() {
    if (lastSealedHash && location.hash === lastSealedHash && letterMode === 'composed') {
      lastSealedHash = '';
      return;
    }
    const parsed = decodeLetterHash(location.hash);
    if (parsed.status === 'ok') {
      customText = parsed.text;
      letterMode = 'received';
      paperTint = parsed.tint;
      draftTint = parsed.tint;
      paperStage.dataset.tint = paperTint;
      setLetterText(customText);
      beamMode = 'prism';
      hasInteracted = false;
      updateWriteButtonUI();
      updateBeamUI();
    } else if (parsed.status === 'invalid') {
      customText = null;
      letterMode = 'sample';
      translate();
      showToast(t().invalidHash);
    }
  }

  window.addEventListener('hashchange', applyHash);
  window.addEventListener('resize', () => {
    drawPaperGrain();
    updateBeamMask();
    scheduleRender();
  });
  if (typeof ResizeObserver === 'function') {
    new ResizeObserver(() => {
      drawPaperGrain();
      updateBeamMask();
      scheduleRender();
    }).observe(paperStage);
  }
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && rafId) {
      cancelAnimationFrame(rafId);
      rafId = 0;
    } else if (!document.hidden) {
      scheduleRender();
    }
  });

  // Initial boot
  translate();
  drawPaperGrain();
  applyHash();
  scheduleRender();
}

;(() => {
  const b = typeof document !== 'undefined' && document.getElementById('helpShareApp');
  if (!b || b.dataset.boundShareApp) return;
  b.dataset.boundShareApp = '1';
  b.addEventListener('click', async () => {
    const u = (location.protocol === 'http:' || location.protocol === 'https:') ? (location.origin + location.pathname) : location.href;
    const title = document.title || '';
    try {
      if (navigator.share) { await navigator.share({ title, url: u }); return; }
    } catch (e) { if (e && e.name === 'AbortError') return; }
    try { await navigator.clipboard.writeText(u); } catch { window.prompt('URL', u); }
  });
})();
