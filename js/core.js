/* Nihongo Techō – Kern: Hilfsfunktionen, Datenbank, Speicher, Router */
'use strict';
window.App = window.App || {};

// Ältere iPads (Safari vor iPadOS 16) kennen AbortSignal.timeout nicht – ohne Ersatz scheitert dort jede Anfrage
// (Handschrift-Erkennung, Übersetzung, Tatoeba, WaniKani) still mit „nicht erreichbar“
if (window.AbortController && window.AbortSignal && !AbortSignal.timeout) {
  AbortSignal.timeout = (ms) => { const c = new AbortController(); setTimeout(() => c.abort(), ms); return c.signal; };
}

(function (App) {
  // ---------- kleine Helfer ----------
  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = (p = 'u') => p + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  const debounce = (fn, ms = 300) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const fmtDate = (d) => { if (!d) return ''; const x = new Date(d); return isNaN(x) ? d : x.toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric' }); };
  const fmtSize = (n) => n > 1e6 ? (n / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(n / 1e3)) + ' KB';
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  // Lokales Kalenderdatum (nicht UTC) – sonst landen Einträge nach Mitternacht in Deutschland auf dem Vortag.
  const today = (d = new Date()) => new Date(d - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10);
  Object.assign(App, { $, $$, esc, uid, debounce, clamp, fmtDate, fmtSize, shuffle, pick, today });

  // ---------- iPad/iPhone: Bildschirmtastatur ----------
  // Safari schiebt beim Tippen die ganze Seite für die Tastatur nach oben (samt Seitenleiste und oberer Leiste) und
  // lässt sie danach oft so stehen. Daher auf iPad/iPhone: kein automatisches Antippen von Feldern (Tastatur kommt erst
  // beim eigenen Tippen) und ein „Tastatur-Modus“, solange die Bildschirmtastatur offen ist: die App wird auf den
  // sichtbaren Bereich über der Tastatur verkleinert, Safaris Verschieben sofort zurückgenommen, nur der Inhalt rollt
  // (gerade so weit, dass das Feld sichtbar ist). Beim Schließen steht alles wieder da, wo es vorher war.
  const nav = typeof navigator === 'undefined' ? {} : navigator, ua = nav.userAgent || '';
  const isIOS = /iPad|iPhone|iPod/.test(ua) || (/Macintosh/.test(ua) && nav.maxTouchPoints > 1);
  const autoFocus = (el) => { if (el && el.isConnected && !isIOS) el.focus({ preventScroll: true }); };
  const kb = { on: false };
  Object.assign(App, { isIOS, autoFocus, kb });
  if (isIOS && typeof document !== 'undefined' && window.visualViewport) {
    const vv = window.visualViewport, root = document.documentElement;
    const typing = () => { const a = document.activeElement; return !!a && (a.matches('input:not([type=checkbox]):not([type=radio]):not([type=range]):not([type=button]), textarea, select') || a.isContentEditable); };
    const kbUp = () => window.innerHeight - vv.height > 120; // Hardware-Tastatur (nur Leiste unten) zählt nicht
    let lastY = window.scrollY, exitT = 0, ownAt = 0, moved = false; // moved: selbst gerollt, während die Tastatur offen war
    const main = () => document.getElementById('main');
    const scroller = (a) => (a && a.closest('.modal-body')) || main();
    // Feld nur minimal in Sicht holen (unter der oberen Leiste, über der Tastatur)
    const keepInView = () => {
      const a = document.activeElement, sc = scroller(a);
      if (!kb.on || !a || !sc || a === document.body) return;
      const r = a.getBoundingClientRect(), box = sc.getBoundingClientRect();
      const tb = sc === main() ? (document.getElementById('topbar') || { offsetHeight: 0 }).offsetHeight : 0;
      const top = Math.max(box.top, 0) + tb + 8, bottom = Math.min(box.bottom, vv.height) - 12;
      ownAt = Date.now();
      if (r.bottom > bottom && r.height < bottom - top) sc.scrollTop += r.bottom - bottom;
      else if (r.top < top || r.bottom > bottom) sc.scrollTop += r.top - top;
    };
    const pin = () => { if (window.scrollY || window.scrollX) window.scrollTo(0, 0); };
    const setH = () => root.style.setProperty('--vvh', Math.round(vv.height) + 'px');
    const enter = () => {
      const m = main(); if (!m) return;
      kb.on = true; moved = false; ownAt = Date.now(); setH(); root.classList.add('kb-open');
      if (!m.dataset.kbWatch) { m.dataset.kbWatch = 1; m.addEventListener('scroll', () => { if (kb.on && Date.now() - ownAt > 300) moved = true; }, { passive: true }); }
      m.scrollTop = lastY; pin();
      requestAnimationFrame(() => { pin(); keepInView(); });
    };
    const exit = () => {
      if (!kb.on) return;
      const m = main(), y = moved && m ? m.scrollTop : lastY; // nicht selbst gerollt → genau an die alte Stelle zurück
      kb.on = false; root.classList.remove('kb-open'); root.style.removeProperty('--vvh');
      const back = () => { const se = document.scrollingElement || root; window.scrollTo(0, Math.min(y, Math.max(0, se.scrollHeight - window.innerHeight))); };
      back(); requestAnimationFrame(back); setTimeout(back, 120); lastY = y;
    };
    const check = () => {
      clearTimeout(exitT);
      if (typing() && kbUp()) { if (kb.on) { setH(); pin(); keepInView(); } else enter(); }
      else if (kb.on) exitT = setTimeout(() => { if (!(typing() && kbUp())) exit(); }, 180); // Feldwechsel nicht als Schließen werten
    };
    window.addEventListener('scroll', () => { if (kb.on) pin(); else if (!typing() || !kbUp()) lastY = window.scrollY; }, { passive: true });
    document.addEventListener('focusin', () => { if (!kb.on && !kbUp()) lastY = window.scrollY; setTimeout(check, 60); }, true);
    document.addEventListener('focusout', () => setTimeout(check, 150), true);
    vv.addEventListener('resize', check);
    vv.addEventListener('scroll', () => { if (kb.on) pin(); });
    window.addEventListener('hashchange', () => { if (kb.on) { const m = main(); if (m) m.scrollTop = 0; lastY = 0; moved = false; } });
  }

  // ---------- Icons (Linien-Icons, 24er Raster) ----------
  const P = {
    home: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    grammar: '<path d="M4 5h11a3 3 0 013 3v12H7a3 3 0 01-3-3z"/><path d="M4 17a3 3 0 013-3h11"/><path d="M8 8h6"/>',
    vocab: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M7 9h6M7 13h10"/>',
    kanji: '<path d="M12 2.5v2.5"/><path d="M4 8.5v-3h16v3"/><path d="M7.5 9.5h8.5l-4 3.5"/><path d="M12 13v7c0 1.2-.9 1.7-2.4 1.3"/><path d="M4 16h16"/>', // 字
    phrase: '<path d="M21 12a8 8 0 01-11.5 7.2L4 20l1-4.5A8 8 0 1121 12z"/><path d="M9 11h6M9 14h4"/>',
    session: '<path d="M3 7l9-4 9 4-9 4z"/><path d="M7 9.5V15c0 1.5 2.5 3 5 3s5-1.5 5-3V9.5"/><path d="M21 7v6"/>',
    library: '<path d="M4 4h5v16H4zM10 4h4v16h-4z"/><path d="M15.5 5l3.8-1 3 15.5-3.8 1z"/>',
    practice: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1.5"/>',
    map: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
    settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.7 1.7 0 00-1.8-.3 1.7 1.7 0 00-1 1.5V21a2 2 0 11-4 0v-.1a1.7 1.7 0 00-1.1-1.5 1.7 1.7 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.7 1.7 0 00.3-1.8 1.7 1.7 0 00-1.5-1H3a2 2 0 110-4h.1a1.7 1.7 0 001.5-1.1 1.7 1.7 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.7 1.7 0 001.8.3H9a1.7 1.7 0 001-1.5V3a2 2 0 114 0v.1a1.7 1.7 0 001 1.5 1.7 1.7 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.7 1.7 0 00-.3 1.8V9a1.7 1.7 0 001.5 1H21a2 2 0 110 4h-.1a1.7 1.7 0 00-1.5 1z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    bulb: '<path d="M9 18h6M10 21h4"/><path d="M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z"/>',
    chevR: '<path d="M9 6l6 6-6 6"/>',
    chevD: '<path d="M6 9l6 6 6-6"/>',
    users: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0 1 13 0"/><path d="M16 4.6a3.5 3.5 0 0 1 0 6.8M17.5 14.2A6.5 6.5 0 0 1 21.5 20"/>',
    help: '<circle cx="12" cy="12" r="9"/><path d="M9.6 9.4a2.5 2.5 0 114 2c-.9.7-1.6 1.2-1.6 2.4"/><path d="M12 17h.01"/>',
    moon: '<path d="M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z"/>',
    thought: '<path d="M7 15.5a3.5 3.5 0 0 1-.6-6.95A4.5 4.5 0 0 1 15 6.6a3.6 3.6 0 0 1 2.6 6.4 2.8 2.8 0 0 1-2.6 2.5z"/><circle cx="6" cy="19" r="1.3"/><circle cx="3.3" cy="21.8" r=".7"/>',
    chat: '<path d="M20 11.5a7.5 7.5 0 0 1-11 6.6L4 19.5l1.4-4.4A7.5 7.5 0 1 1 20 11.5z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
    sidebar: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M9 4v16"/>',
    close: '<path d="M18 6L6 18M6 6l12 12"/>',
    mini: '<rect x="3" y="4" width="18" height="16" rx="2"/><rect x="12" y="12" width="7" height="6" rx="1" fill="currentColor" stroke="none"/>',
    expand: '<path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/>',
    announce: '<path d="M3 10v4a1 1 0 001 1h3l6 5V4L7 9H4a1 1 0 00-1 1z"/><path d="M16.5 8.5a5 5 0 010 7"/><path d="M19.5 5.5a9 9 0 010 13"/>',
    mic: '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0014 0M12 18v3"/>',
    back: '<path d="M15 18l-6-6 6-6"/>',
    next: '<path d="M9 18l6-6-6-6"/>',
    up: '<path d="M6 15l6-6 6 6"/>',
    down: '<path d="M6 9l6 6 6-6"/>',
    edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 013 3L7 19l-4 1 1-4z"/>',
    trash: '<path d="M3 6h18"/><path d="M8 6V4h8v2"/><path d="M19 6l-1 14H6L5 6"/><path d="M10 11v6M14 11v6"/>',
    star: '<path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
    sort: '<path d="M7 4v16M3.5 7.5L7 4l3.5 3.5"/><path d="M17 20V4M13.5 16.5L17 20l3.5-3.5"/>',
    starFill: '<path fill="currentColor" d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"/>',
    speak: '<path d="M11 5L6 9H3v6h3l5 4z"/><path d="M15.5 8.5a5 5 0 010 7M18.5 5.5a9 9 0 010 13"/>',
    upload: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M17 8l-5-5-5 5"/><path d="M12 3v12"/>',
    download: '<path d="M21 15v4a2 2 0 01-2 2H5a2 2 0 01-2-2v-4"/><path d="M7 10l5 5 5-5"/><path d="M12 15V3"/>',
    file: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6"/>',
    keyboard: '<rect x="2" y="6" width="20" height="12" rx="2"/><path d="M6 10h.01M10 10h.01M14 10h.01M18 10h.01M7 14h10"/>',
    pen: '<path d="M12 19l7-7 3 3-7 7z"/><path d="M18 13l-1.5-7.5L2 2l3.5 14.5L13 18z"/><path d="M2 2l7.6 7.6"/><circle cx="11" cy="11" r="2"/>',
    compare: '<path d="M4 8h15"/><path d="M15 4l4 4-4 4"/><path d="M20 16H5"/><path d="M9 12l-4 4 4 4"/>',
    pin: '<path d="M9 4h6l-1 6 3 3H7l3-3z"/><path d="M12 13v7"/>',
    ballpen: '<path d="M17.5 3.5l3 3L9 18l-4.5 1.5L6 15z"/><path d="M15.5 5.5l3 3"/><path d="M19 2l3 3"/>',
    fountain: '<path d="M12 21.5l-5.5-9.5L9 4.5h6l2.5 7.5z"/><path d="M12 21.5V13"/><circle cx="12" cy="11.5" r="1.4"/><path d="M9 4.5V2h6v2.5"/>',
    brush: '<path d="M20.5 3.5c-3 1.6-7.4 5.4-9.6 8.6l1.9 1.9c3.2-2.2 7-6.6 8.6-9.6z"/><path d="M10.4 12.6c-2.4.1-3.9 1.6-4 3.7-.1 1.8-1.1 3-2.9 3.7 3.6 1.2 7.6.2 8.6-3.3.4-1.5-.1-2.9-1.7-4.1z"/>',
    nib: '<path d="M12 21.5l-6-8 3.5-9h5l3.5 9z"/><path d="M12 21.5V14"/><circle cx="12" cy="12.5" r="1.4"/><path d="M8.5 7.5h7"/>',
    highlighter: '<path d="M14 3l7 7-6.5 6.5-7-7z"/><path d="M8 9.5L4.5 17l2.5 2.5L14.5 16"/><path d="M3 21.5h8"/>',
    lasso: '<path stroke-dasharray="3 2.6" d="M12 3.5c-4.7 0-8.5 2.6-8.5 5.9s3.8 5.9 8.5 5.9 8.5-2.6 8.5-5.9S16.7 3.5 12 3.5z"/><path d="M7.5 14.6c-.6 1.4.9 2.2.9 3.9 0 1.2-.8 2-1.9 2"/>',
    pointer: '<path d="M5 3l6.5 17 2.6-7.2L21 10.2z"/><path d="M14.3 13l5.2 5.2"/>',
    imagePlus: '<path d="M21 12V5a2 2 0 00-2-2H5a2 2 0 00-2 2v14a2 2 0 002 2h7"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/><path d="M19 16v6M16 19h6"/>',
    marker: '<path d="M9 11l-6 6v3h9l3-3"/><path d="M22 12l-4.6 4.6a2 2 0 01-2.8 0l-5.2-5.2a2 2 0 010-2.8L14 4"/>',
    eraser: '<path d="M20 20H7L3 16a2 2 0 010-2.8L13.2 3a2 2 0 012.8 0l5 5a2 2 0 010 2.8L12 20"/><path d="M6 11l7 7"/>',
    tag: '<path d="M3 12V4a1 1 0 011-1h8l9 9-9 9-9-9z"/><circle cx="7.5" cy="7.5" r="1.2"/>',
    ruler: '<path d="M3 17L17 3l4 4L7 21z"/><path d="M7.5 12.5l2 2M10.5 9.5l2 2M13.5 6.5l2 2"/>',
    sticker: '<path d="M20 13V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2h7z"/><path d="M20 13h-5a2 2 0 00-2 2v5"/><path d="M9 10h.01M15 10h.01"/>',
    eraserDot: '<path d="M12 20H7L3 16a2 2 0 010-2.8L13.2 3a2 2 0 012.8 0l5 5a2 2 0 010 2.8L12 20"/><path d="M6 11l7 7"/><circle cx="19" cy="19.6" r="1.5" fill="currentColor"/>',
    undo: '<path d="M9 14L4 9l5-5"/><path d="M4 9h11a5 5 0 010 10h-3"/>',
    redo: '<path d="M15 14l5-5-5-5"/><path d="M20 9H9a5 5 0 000 10h3"/>',
    zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M11 8v6M8 11h6"/>',
    zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3M8 11h6"/>',
    hand: '<path d="M18 11V6a2 2 0 00-4 0v5M14 10V4a2 2 0 00-4 0v6M10 10.5V6a2 2 0 00-4 0v8"/><path d="M18 8a2 2 0 014 0v6a8 8 0 01-8 8h-2c-2.8 0-4.5-.9-6-2.4l-3.6-3.6a2 2 0 012.8-2.8L7 15"/>',
    play: '<path d="M6 4l14 8-14 8z"/>',
    listen: '<path d="M4 15v-3a8 8 0 0116 0v3"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/>',
    mic: '<rect x="9" y="2" width="6" height="12" rx="3"/><path d="M5 10a7 7 0 0014 0M12 17v4M8 21h8"/>',
    pause: '<path d="M7 4h3v16H7zM14 4h3v16h-3z"/>',
    replay: '<path d="M3 12a9 9 0 109-9 9.7 9.7 0 00-6.7 2.8L3 8"/><path d="M3 3v5h5"/>',
    step: '<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>',
    link: '<path d="M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7"/><path d="M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7"/>',
    check: '<path d="M20 6L9 17l-5-5"/>',
    backup: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/><path d="M9 13l2 2 4-4"/>',
    alert: '<path d="M12 3.5l9.5 16.5h-19z"/><path d="M12 10v4M12 17h.01"/>',
    print: '<path d="M6 9V2h12v7"/><path d="M6 18H4a2 2 0 01-2-2v-5a2 2 0 012-2h16a2 2 0 012 2v5a2 2 0 01-2 2h-2"/><path d="M6 14h12v8H6z"/>',
    copy: '<rect x="9" y="9" width="13" height="13" rx="2"/><path d="M5 15H4a2 2 0 01-2-2V4a2 2 0 012-2h9a2 2 0 012 2v1"/>',
    sparkle: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
    list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
    cards: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
    eye: '<path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/>',
    eyeOff: '<path d="M17.9 17.9A10 10 0 0112 20c-7 0-11-8-11-8a18 18 0 015.1-5.9M9.9 4.2A9 9 0 0112 4c7 0 11 8 11 8a18 18 0 01-2.2 3.2"/><path d="M1 1l22 22"/>',
    chart: '<path d="M4 20h16"/><path d="M7 16v-4M12 16V6M17 16v-7"/>',
    rewind: '<path d="M11 18l-7-6 7-6v12z"/><path d="M20 18l-7-6 7-6v12z"/>',
    vacation: '<path d="M12 11v10"/><path d="M3.5 11a8.5 8 0 0117 0z"/><path d="M7 21h10"/>',
    calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
    bold: '<path d="M6 4h8a4 4 0 010 8H6zM6 12h9a4 4 0 010 8H6z"/>',
    italic: '<path d="M19 4h-9M14 20H5M15 4L9 20"/>',
    underline: '<path d="M6 3v7a6 6 0 0012 0V3M4 21h16"/>',
    h: '<path d="M6 4v16M18 4v16M6 12h12"/>',
    ul: '<path d="M9 6h11M9 12h11M9 18h11"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
    ol: '<path d="M10 6h11M10 12h11M10 18h11M4 6h1v4M4 10h2M6 18H4c0-1 2-2 2-3s-1-1.5-2-1"/>',
    highlight: '<path d="M9 11l-6 6v3h9l3-3"/><path d="M22 12l-4.6 4.6a2 2 0 01-2.8 0l-5.2-5.2a2 2 0 010-2.8L14 4"/>',
    ruby: '<path d="M4 20l5-12 5 12M5.5 16h7"/><path d="M15 4h5M17.5 4v4"/>',
    box: '<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 3v18"/>',
    image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="8.5" cy="8.5" r="1.5"/><path d="M21 15l-5-5L5 21"/>',
    folder: '<path d="M3 7a2 2 0 012-2h4l2 2h8a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2z"/>',
    notebook: '<path d="M6 3h13v18H6z"/><path d="M3 7h3M3 12h3M3 17h3M10 8h6M10 12h6"/>', openBook: '<path d="M12 6c-2-1.5-5-2-9-2v14c4 0 7 .5 9 2 2-1.5 5-2 9-2V4c-4 0-7 .5-9 2z"/><path d="M12 6v14"/>', columns: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M12 4v16"/>',
    shuffle: '<path d="M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5"/>',
    grid: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 12h18M12 3v18"/>',
    lines: '<path d="M3 6h18M3 12h18M3 18h18"/>',
    more: '<path d="M5 12h.01M12 12h.01M19 12h.01" stroke-width="3"/>',
    filePlus: '<path d="M14 3H6a2 2 0 00-2 2v14a2 2 0 002 2h12a2 2 0 002-2V9z"/><path d="M14 3v6h6M12 12v6M9 15h6"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    package: '<path d="M21 8l-9-5-9 5 9 5z"/><path d="M3 8v8l9 5 9-5V8"/><path d="M12 13v8"/><path d="M7.5 5.5l9 5"/>',
  };
  App.icon = (name, cls = '') => `<span class="ico ${cls}"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">${P[name] || P.info}</svg></span>`;
  App.hydrateIcons = (root = document) => $$('[data-ico]', root).forEach((el) => { el.outerHTML = App.icon(el.dataset.ico); });

  // ---------- IndexedDB ----------
  const DB_NAME = 'nihongo-techo';
  let dbp = null;
  function openDB() {
    if (dbp) return dbp;
    dbp = new Promise((res, rej) => {
      // v2: Store 'dict' (Wörterbuch-Pakete), v3: Store 'thumbs' (PDF-Vorschaubilder, jederzeit neu erzeugbar – nicht in der Sicherung),
      // v4: Store 'exblobs' (Bilder des Buchaufgaben-Pakets, aus der Paket-Datei wiederherstellbar – nicht in der Sicherung).
      // Upgrade legt nur fehlende Stores an – vorhandene Daten bleiben unberührt.
      const r = indexedDB.open(DB_NAME, 4);
      r.onupgradeneeded = () => {
        const db = r.result;
        const need = (name, keyPath) => (db.objectStoreNames.contains(name) ? null : db.createObjectStore(name, { keyPath }));
        need('items', 'id');
        need('files', 'id');
        need('blobs', 'id');
        need('ink', 'key');
        need('srs', 'id');
        need('meta', 'key');
        need('thumbs', 'id');
        need('exblobs', 'id');
        const dict = need('dict', 'id');
        if (dict) {
          dict.createIndex('k', 'k', { multiEntry: true });
          dict.createIndex('r', 'r', { multiEntry: true });
        }
      };
      // Upgrade blockiert (App in einem anderen Tab mit alter Version offen): sichtbar melden und weiter warten –
      // die Anfrage läuft von selbst weiter, sobald der andere Tab geschlossen ist
      r.onblocked = () => {
        console.warn('Datenbank-Upgrade wartet: bitte andere Tabs von Nihongo Techō schließen.');
        const view = document.getElementById('view');
        if (view) view.innerHTML = '<div class="card"><h3>Bitte andere Tabs schließen</h3><p>Nihongo Techō ist noch in einem anderen Tab/Fenster geöffnet. Bitte alle anderen Tabs schließen – die App lädt dann automatisch weiter.</p></div>';
      };
      r.onsuccess = () => {
        const db = r.result;
        // Ein anderer Tab will die Datenbank aktualisieren: Verbindung freigeben, damit er nicht blockiert, und um Neuladen bitten
        db.onversionchange = () => {
          db.close();
          const box = document.getElementById('toasts') || document.body;
          const t = document.createElement('div');
          t.className = 'toast';
          t.innerHTML = '<span>Nihongo Techō wurde in einem anderen Tab aktualisiert. Bitte diese Seite neu laden.</span><button>Neu laden</button>';
          t.querySelector('button').onclick = () => location.reload();
          box.appendChild(t);
        };
        res(db);
      };
      r.onerror = () => rej(r.error);
    });
    return dbp;
  }
  async function tx(store, mode, fn) {
    const db = await openDB();
    return new Promise((res, rej) => {
      const t = db.transaction(store, mode);
      const s = t.objectStore(store);
      let out;
      const r = fn(s);
      if (r && 'onsuccess' in r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out);
      t.onerror = () => rej(t.error);
      t.onabort = () => rej(t.error);
    });
  }
  // Jeder gelungene Schreibzugriff wird an App.dbWritten(store, schlüssel) gemeldet (Ordner-Sicherung);
  // schlüssel = null heißt „der ganze Store kann betroffen sein“
  const keyOf = (store, v) => (store === 'ink' || store === 'meta' ? v.key : v.id);
  const wrote = (store, keys) => (r) => {
    if (App.dbWritten) { try { App.dbWritten(store, keys); } catch (e) { console.error(e); } }
    return r;
  };
  App.db = {
    get: (store, key) => tx(store, 'readonly', (s) => s.get(key)),
    all: (store) => tx(store, 'readonly', (s) => s.getAll()),
    keys: (store) => tx(store, 'readonly', (s) => s.getAllKeys()),
    put: (store, val) => tx(store, 'readwrite', (s) => s.put(val)).then(wrote(store, [keyOf(store, val)])),
    del: (store, key) => tx(store, 'readwrite', (s) => s.delete(key)).then(wrote(store, [key])),
    putMany: (store, vals) => tx(store, 'readwrite', (s) => { vals.forEach((v) => s.put(v)); }).then(wrote(store, vals.map((v) => keyOf(store, v)))),
    clear: (store) => tx(store, 'readwrite', (s) => s.clear()).then(wrote(store, null)),
    delMany: (store, keys) => tx(store, 'readwrite', (s) => { keys.forEach((k) => s.delete(k)); }).then(wrote(store, keys)),
    // Mehrere Stores in EINER Transaktion leeren und/oder füllen – entweder alles oder nichts (Wiederherstellen aus der Sicherung).
    // ops = [{ store, clear?, del?: [Schlüssel], put?: [] }]
    replace: async (ops) => {
      const db = await openDB();
      await new Promise((res, rej) => {
        const t = db.transaction(ops.map((o) => o.store), 'readwrite');
        t.oncomplete = () => res();
        t.onerror = () => rej(t.error);
        t.onabort = () => rej(t.error || new Error('Transaktion abgebrochen'));
        try {
          ops.forEach((o) => { const s = t.objectStore(o.store); if (o.clear) s.clear(); (o.del || []).forEach((k) => s.delete(k)); (o.put || []).forEach((v) => s.put(v)); });
        } catch (e) { try { t.abort(); } catch (e2) { /* schon abgebrochen */ } rej(e); }
      });
      ops.forEach((o) => wrote(o.store, null)());
    },
    // mehrere Schlüssel in einer Transaktion lesen (Ergebnis in derselben Reihenfolge, fehlende = undefined)
    getMany: (store, keys) => {
      const out = new Array(keys.length);
      return tx(store, 'readonly', (s) => { keys.forEach((k, i) => { const r = s.get(k); r.onsuccess = () => { out[i] = r.result; }; }); }).then(() => out);
    },
    // Cursor über den ganzen Store: fn(wert) → null = löschen, Objekt = ersetzen, sonst unverändert
    update: (store, fn) => tx(store, 'readwrite', (s) => {
      const r = s.openCursor();
      r.onsuccess = () => {
        const c = r.result;
        if (!c) return;
        const v = fn(c.value);
        if (v === null) c.delete(); else if (v) c.update(v);
        c.continue();
      };
    }).then(wrote(store, null)),
    // je Schlüssel alle Datensätze über mehrere Indizes (vereinigt, ohne Doppelte) in einer readonly-Transaktion
    byIndex: (store, indexNames, keys) => {
      const out = new Map(keys.map((k) => [k, new Map()]));
      return tx(store, 'readonly', (s) => {
        keys.forEach((k) => indexNames.forEach((ix) => {
          const r = s.index(ix).getAll(k);
          r.onsuccess = () => { r.result.forEach((v) => out.get(k).set(v.id, v)); };
        }));
      }).then(() => new Map([...out].map(([k, m]) => [k, [...m.values()]])));
    },
  };

  // ---------- Speicher im Arbeitsspeicher ----------
  const S = App.store = {
    items: new Map(),   // alle Wissenseinträge (vocab, grammar, kanji, phrase, session)
    files: new Map(),   // Datei-Metadaten (Blob separat)
    srs: new Map(),
    inkCount: new Map(), // fileId -> Anzahl Seiten mit Notizen
    settings: null,
    listeners: new Set(),
    packs: {},          // meta.packs: installierte Pakete {id: {version, installed, chunksDone?, complete?}}
  };
  // Genki-Bücher: Lektionen laufen durch, Genki II beginnt mit Lektion 13
  App.isGenkiSrc = (src) => src === 'Genki I' || src === 'Genki II';
  App.genkiBook = (lesson) => (+lesson >= 13 ? 'Genki II' : 'Genki I');
  App.DEFAULT_SOURCES = [
    { name: 'Genki I', color: '#c8402a' },
    { name: 'Genki II', color: '#a23a55' },
    { name: 'Marugoto', color: '#2b8a8f' },
    { name: 'Minato', color: '#3f7fbf' },
    { name: 'VHS-Kurs', color: '#d0567a' },
    { name: 'NHK Easy', color: '#1f6f50' },
    { name: 'Anki', color: '#4c6ef5' },
    { name: 'WaniKani', color: '#d6338f' },
    { name: 'KaniWani', color: '#7a4b93' },
    { name: 'KameSame', color: '#2f9e44' },
    { name: 'Anime & Serien', color: '#e67700' },
    { name: 'JLPT', color: '#6741d9' },
    { name: 'Tagebuch', color: '#c8641e' },
    { name: 'Smalltalk', color: '#e0892f' },
    { name: 'Eigene', color: '#9c6b30' },
    { name: 'Sonstiges', color: '#7d7f89' },
  ];
  const DEFAULT_SETTINGS = {
    name: '', theme: 'auto', furigana: 'on', course: 'VHS Japanisch A1', level: 12,
    sources: App.DEFAULT_SOURCES, penOnly: true, ttsRate: 0.9, newPerDay: 15, reviewBrake: 80, pensum: '', pensumSize: 25, checkBatch: 15, tidySeen: {}, sidebarCollapsed: false,
    tourAsked: false,   // Frage „Rundgang?“ beim ersten Start schon gestellt
    vacation: null, // Urlaubsmodus { since, until, upTo } (js/pause-logic.js)
    srsAnchor: 0, // bis zu diesem Tag sind verpasste Tage schon übersprungen (Rückspul-Symbol, Urlaub)
    kanjiFocus: 'both', // Kanji-Schwerpunkt: both | read | write
    wkLevels: [],       // freigeschaltete WaniKani-Level
    wkVocabLevels: [],  // WaniKani-Vokabeln Deutsch → Japanisch: freigeschaltete Level
    furiKnown: 'hide', // Furigana in der Abfrage über Kanji, die man lesen kann: hide | show
    listenEp: null, // 今日のリスニング: Stelle in der Hör-Kette, zählt ganze Videos und Folgen (js/listening-logic.js L.state)
    listenPos: 0, // alt (bis 2026-12-26): zählte Video-Teile – nur noch zum Umrechnen, solange listenEp fehlt
    dayLog: null, // Tagesliste „今日“ auf der Startseite: was heute erledigt ist (js/daycheck-logic.js)
    dayGoals: null, // Tagesliste: eigene Ziele – Ziel / Mag / Aus pro Punkt, Zahlen, eigene Punkte (js/daycheck-logic.js D.goals)
    refresh: null, // Auffrischen der Zahlen-Ausdrücke alle 14 Tage: { last, seen, miss } (js/refresh-logic.js)
    grammarRefresh: null, // nicht mehr benutzt (Grammatik auffrischen entfiel 2026-11-29, ersetzt durch die Grammatik-Lernschlange) – bleibt, damit alte Sicherungen nichts vermissen
    counters: null, // Zähler-Tabellen in den Ausdrücken: selbst gesetztes „Kann ich“ je Zähler { <id>: true/false } (js/counter-data.js)
    listenAt: null, // 今日のリスニング: gemerkte Stelle im offenen Stück { pos, t } (Sekunde)
    shunHeard: [], // Seite „Hören“: gehörte Folgen von Japanese with Shun (Folgen-IDs, js/shun-logic.js)
    shunAt: null, // Seite „Hören“: gemerkte Stelle in der zuletzt offenen Shun-Folge { id, t } (Sekunde)
    inkPen: null, // Schreibblatt, alt: zuletzt gewählter Stift { tool, wIdx, widths, color, mcolor } – nur noch Vorlage für die ersten eigenen Stifte
    inkPens: null, // Schreibblatt: Meine Stifte { list, def, last } (js/ink-pen.js normPens)
    libFolders: [], // Bibliothek: eigene Ordner [{ id, name }], Dateien merken sich f.folder (js/library-logic.js)
    importSource: '', // Vokabeln importieren: zuletzt benutzte Quelle, wird beim nächsten Import vorgeschlagen (js/vocabcheck.js)
    manhole: null, // Gullideckel: gesammelte Deckel { <id>: 'JJJJ-MM-TT' } – einmal gesammelt bleibt gesammelt (js/manhole.js)
    stats: null, // Gullideckel: Lebenszeit-Zähler { reviews, kanjiWritten, translations, listenSec, openDays, lastOpen, forumPosts, … } (js/manhole-logic.js)
  };

  App.onChange = (fn) => S.listeners.add(fn);
  const emit = App.emit = (what) => S.listeners.forEach((fn) => { try { fn(what); } catch (e) { console.error(e); } });

  App.saveSettings = async (patch, { silent } = {}) => {
    Object.assign(S.settings, patch);
    await App.db.put('meta', { key: 'settings', value: S.settings });
    if (!silent) emit('settings');
  };
  App.sources = () => S.settings.sources;
  App.sourceColor = (name) => {
    const n = /^JLPT\b/.test(name || '') ? 'JLPT' : name; // „JLPT N5“ usw. teilen sich die Farbe der Quelle „JLPT“
    return (S.settings.sources.find((s) => s.name === name) || S.settings.sources.find((s) => s.name === n) || {}).color || '#7d7f89';
  };

  // ---------- Einträge ----------
  App.item = (id) => S.items.get(id);
  App.itemsOf = (type) => { const out = []; S.items.forEach((it) => { if (it.type === type) out.push(it); }); return out; };
  // Beim Nachschlagen gemerkte Sätze (wild: 1, js/grammar-spot-logic.js) überleben Seed- und Paket-Updates: an die neue Liste anhängen, ohne Duplikat
  App.keepWildExamples = (oldList, newList) => {
    const plain = (s) => String(s || '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, '');
    const wild = (Array.isArray(oldList) ? oldList : []).filter((ex) => ex && ex.wild && ex.jp);
    const out = Array.isArray(newList) ? newList.slice() : [];
    const add = wild.filter((ex) => !out.some((x) => x && plain(x.jp) === plain(ex.jp)));
    return add.length ? out.concat(add) : newList;
  };
  // Eintrag trägt gemerkte Sätze → gehört ins Backup, obwohl er sonst unberührt ist
  App.hasWildExamples = (it) => !!it && Array.isArray(it.examples) && it.examples.some((ex) => ex && ex.wild);
  // keepSeed: Ergänzung, die Seed-/Paket-Updates nicht abschalten soll (gemerkter Beispielsatz) – kein _edited
  App.saveItem = async (it, { silent, keepSeed } = {}) => {
    const now = Date.now();
    // neue eigene Vokabel ohne Beispielsatz: den geprüften aus dem Satz-Index der Pakete eintragen (js/examples.js)
    if (!it.created && it.type === 'vocab' && App.exampleFill) await App.exampleFill(it);
    // eigenes Verb ohne Partikel-Muster oder Verbklasse: aus dem Verb-Index der Pakete ergänzen (js/verbs.js)
    if (it.type === 'vocab' && App.verbFill) await App.verbFill(it);
    // Lautwort (ごろごろ, わくわく …): Schlagwort „onomatopoesie“ (js/ono.js)
    if (it.type === 'vocab' && App.onoFill) App.onoFill(it);
    if (!it.id) it.id = uid(it.type[0]);
    const isNew = !it.created;
    if (isNew) it.created = now;
    it.updated = now;
    if (!keepSeed && (it._seed || it._pack || it._wk || it.imported)) it._edited = true; // Nutzeränderung: Seed-/Paket-Updates überschreiben den Eintrag nicht mehr (_wk: wird nicht mehr automatisch entfernt; imported: geht nicht in einem Genki-Eintrag auf)
    if ((it.type === 'vocab' || it.type === 'kanji') && !it.levelManual && App.levelFor) it.level = App.levelFor(it);
    S.items.set(it.id, it);
    await App.db.put('items', it);
    // neuer eigener Eintrag (Vokabel, Ausdruck): direkt in die Lernschlange (js/vocabcheck.js)
    if (isNew && App.enqueueOwn) await App.enqueueOwn(it);
    if (!silent) emit('items');
    return it;
  };
  App.deleteItem = async (id) => {
    const it = S.items.get(id);
    if (!it) return;
    S.items.delete(id);
    await App.db.del('items', id);
    await App.db.del('srs', id);
    S.srs.delete(id);
    if (S.srs.delete(App.writeLogic.id(id))) await App.db.del('srs', App.writeLogic.id(id)); // Schreib-Stand
    if (it._seed) {
      const m = (await App.db.get('meta', 'deletedSeeds')) || { key: 'deletedSeeds', value: [] };
      m.value.push(id);
      await App.db.put('meta', m);
    }
    if (it._pack) {
      // Paket-Eintrag bewusst gelöscht: beim erneuten Freischalten/Aktualisieren nicht wieder hinzufügen
      const m = (await App.db.get('meta', 'deletedPackItems')) || { key: 'deletedPackItems', value: [] };
      if (!m.value.includes(id)) m.value.push(id);
      await App.db.put('meta', m);
    }
    // Verweise in Unterrichtsstunden entfernen
    for (const s of App.itemsOf('session')) {
      let ch = false;
      ['grammarIds', 'vocabIds', 'kanjiIds', 'phraseIds'].forEach((k) => {
        if (s[k] && s[k].includes(id)) { s[k] = s[k].filter((x) => x !== id); ch = true; }
      });
      if (ch) await App.saveItem(s, { silent: true });
    }
    // Verweise in Antworten/Tagebucheinträgen entfernen (dieselben Schlüssel wie bei Unterrichtsstunden)
    for (const a of [...App.itemsOf('answer'), ...App.itemsOf('journal')]) {
      let ch = false;
      ['vocabIds', 'grammarIds', 'kanjiIds', 'phraseIds', 'newIds'].forEach((k) => {
        if (a[k] && a[k].includes(id)) { a[k] = a[k].filter((x) => x !== id); ch = true; }
      });
      if (ch) await App.saveItem(a, { silent: true });
    }
    // Wird eine Antwort/ein Tagebucheintrag selbst gelöscht: zugehöriges Notizblatt mitlöschen
    if ((it.type === 'answer' || it.type === 'journal') && App.filesFor) {
      for (const f of App.filesFor({ itemId: id })) await App.deleteFile(f.id);
    }
    // Wird eine Unterrichtsstunde gelöscht: ihre Mitschriften, Hausaufgaben und Materialien mitlöschen (sonst stehen sie verwaist in der Bibliothek)
    if (it.type === 'session') await App.deleteFiles(Array.from(S.files.values()).filter((f) => f.sessionId === id).map((f) => f.id));
    emit('items');
  };

  // ---------- Dateien ----------
  App.addFile = async (blob, meta = {}) => {
    const id = uid('f');
    const f = {
      id, name: meta.name || blob.name || 'Datei', mime: blob.type || meta.mime || 'application/octet-stream', size: blob.size,
      source: meta.source || '', lesson: meta.lesson ?? '', section: meta.section || 'library', tags: meta.tags || [],
      sessionId: meta.sessionId || '', itemId: meta.itemId || '', role: meta.role || '', note: meta.note || '',
      created: Date.now(), pages: meta.pages || 0, paper: meta.paper || '',
    };
    if (meta.bookId) f.bookId = meta.bookId; // Kapitel eines eigenen Notizbuchs (heft.js)
    if (meta.folder) f.folder = meta.folder; // Ordner in der Bibliothek (js/library-logic.js)
    if (meta.orient === 'land') f.orient = 'land'; // Notizblatt im Querformat (js/unterricht-logic.js, sheetRatio)
    await App.db.put('blobs', { id, blob });
    await App.db.put('files', f);
    S.files.set(id, f);
    emit('files');
    if (App.pdfText && App.fileKind(f) === 'pdf') App.pdfText.enqueue(id); // Text für die Suche einlesen
    return f;
  };
  App.updateFile = async (f) => { S.files.set(f.id, f); await App.db.put('files', f); emit('files'); };
  // Buchseiten aus dem Buchaufgaben-Paket (f.packFile) haben keinen eigenen Blob – ihr Inhalt liegt im Paket-Speicher;
  // ebenso Versuche im Kanji-Workbook (f.wbId): ihre Seiten kommen aus dem Workbook-Paket
  App.fileBlob = async (id) => {
    const f = S.files.get(id);
    if (f && f.wbId) return App.workbook ? App.workbook.pdfBlob(f.wbId) : undefined;
    return (await (f && f.packFile ? App.db.get('exblobs', f.packFile) : App.db.get('blobs', id)))?.blob;
  };
  // Mehrere Dateien in einem Rutsch löschen (samt Vorschaubild und Handschrift) – die Ansicht wird nur einmal neu gezeichnet
  App.deleteFiles = async (ids) => {
    ids = Array.from(new Set(ids));
    if (!ids.length) return;
    const gone = new Set(ids);
    ids.forEach((id) => S.files.delete(id));
    await App.db.delMany('files', ids);
    await App.db.delMany('blobs', ids);
    await App.db.delMany('thumbs', ids);
    if (App.pdfThumb) ids.forEach((id) => App.pdfThumb.forget(id));
    const inkKeys = (await App.db.all('ink')).filter((x) => gone.has(x.fileId)).map((x) => x.key);
    if (inkKeys.length) await App.db.delMany('ink', inkKeys);
    ids.forEach((id) => S.inkCount.delete(id));
    emit('files');
  };
  App.deleteFile = (id) => App.deleteFiles([id]);
  App.fileKind = (f) => {
    const n = (f.name || '').toLowerCase();
    if (f.mime === 'application/x-notebook') return 'notebook';
    if (f.mime === 'application/pdf' || n.endsWith('.pdf')) return 'pdf';
    if ((f.mime || '').startsWith('image/')) return 'image';
    if ((f.mime || '').startsWith('video/')) return 'video';
    if ((f.mime || '').startsWith('audio/')) return 'audio';
    if (/\.(pptx?|key|odp)$/.test(n)) return 'slides';
    if (/\.(docx?|odt|rtf|txt|md)$/.test(n)) return 'doc';
    if (/\.(apkg|csv|tsv|xlsx?)$/.test(n)) return 'deck';
    return 'other';
  };

  // ---------- SRS (vereinfachtes SM-2) ----------
  App.srsOf = (id) => S.srs.get(id);
  // Zwillings-Ausdrücke (App.writeLogic.twins): einmal je Stand der Ausdrücke berechnet
  let twinCache = null, twinSig = '';
  App.twins = () => {
    const ph = App.itemsOf('phrase');
    const sig = ph.length + ':' + ph.reduce((a, p) => a + (p.updated || 0) % 1e6, 0);
    if (!twinCache || sig !== twinSig) { twinCache = App.writeLogic.twins(ph, (a, b) => App.ord(a) - App.ord(b)); twinSig = sig; }
    return twinCache;
  };
  // Lernstand auf die Zwillinge spiegeln (nach Bewerten, Einstufen, Rückgängig): gleicher Stand, oder gelöscht wie das Original
  App.twinMirror = async (ids) => {
    const tw = App.twins();
    if (!tw.of.size) return;
    const puts = [], dels = [];
    for (const id of ids) {
      const s = S.srs.get(id);
      for (const t of App.writeLogic.twinsOf(tw, id)) {
        if (s) { const c = { ...s, id: t }; S.srs.set(t, c); puts.push(c); } else if (S.srs.delete(t)) dels.push(t);
      }
    }
    if (puts.length) await App.db.putMany('srs', puts);
    if (dels.length) await App.db.delMany('srs', dels);
  };
  // Beim Start angleichen; beim ersten Mal (meta twinSrsV1) gewinnt der weiter fortgeschrittene Stand
  async function syncTwinsOnStart() {
    const done = !!((await App.db.get('meta', 'twinSrsV1')) || {}).value;
    const puts = App.writeLogic.twinSync(S.srs, App.twins(), !done);
    puts.forEach((s) => S.srs.set(s.id, s));
    if (puts.length) await App.db.putMany('srs', puts);
    if (!done) await App.db.put('meta', { key: 'twinSrsV1', value: true });
  }
  App.grade = async (id, g) => {
    const wasNew = App.dayCheckLogic ? App.dayCheckLogic.isNewCard(S.srs.get(id)) : false; // Tagesliste: „Neue Wörter gelernt“
    const now = Date.now();
    const DAY = 864e5;
    const prev = S.srs.get(id);
    const s = prev || { id, ivl: 0, ease: 2.5, reps: 0, lapses: 0, due: now };
    // Neues bremsen: über „neue lernen“ dazugekommen (noch nie in der Lernschlange) – zählt fürs heutige Budget.
    // Was schon in der Lernschlange war (Einstufen, eigene Einträge, Importe) oder ein nd trägt, zählt hier nicht (noch einmal).
    if (!s.nd && !s.queued && !s.reps && !s.lapses && s.check !== 'known' && !String(id).startsWith('w:kana:')) s.nd = App.writeLogic.dayStart(now);
    if (s.check === 'unchecked') delete s.check; // wer eine Karte übt, prüft sie damit
    if (g === 0 && s.check === 'known') s.check = 'learn'; // als gelernt eingestuft, aber nicht gewusst: wird wieder gelernt
    if (g === 0) { s.lapses++; s.reps = 0; s.ivl = 0; s.ease = Math.max(1.3, s.ease - 0.2); s.due = now + 10 * 60e3; }
    else {
      if (s.reps === 0) s.ivl = g === 1 ? 0.5 : g === 2 ? 1 : 4;
      else if (s.reps === 1) s.ivl = g === 1 ? 2 : g === 2 ? 3 : 6;
      else s.ivl = s.ivl * (g === 1 ? 1.2 : g === 2 ? s.ease : s.ease * 1.3);
      if (g === 1) s.ease = Math.max(1.3, s.ease - 0.15);
      if (g === 3) s.ease += 0.15;
      s.reps++;
      // Gewusstes kommt frühestens morgen wieder: fällig gilt für den ganzen Tag, sonst stünde die Karte gleich wieder an
      const tomorrow = new Date(now); tomorrow.setHours(24, 0, 0, 0);
      s.due = Math.max(now + s.ivl * DAY, tomorrow.getTime());
    }
    // Vokabeln, Ausdrücke und Kanji (Lesen): einmal bewertet heißt in der Lernschlange – auch nach „Nochmal“ fällt nichts zurück
    const W = App.writeLogic, it = S.items.get(W.isId(id) ? W.itemId(id) : id);
    if (it && W.queueOnLearn(it.type, id)) s.queued = 1;
    s.last = now;
    S.srs.set(id, s);
    await App.db.put('srs', s);
    // Lesen hat eine Woche Abstand erreicht: Deutsch → Japanisch kommt von selbst dazu
    const follow = W.isId(id) ? null : W.activeFollow(it, S.srs, now);
    if (follow) { S.srs.set(follow.id, follow); await App.db.put('srs', follow); }
    await App.twinMirror(follow ? [id, follow.id] : [id]); // derselbe Ausdruck in einer zweiten Gruppe lernt mit
    if (App.backup && App.backup.noteChange) App.backup.noteChange(); // Üben zählt als Änderung (kein emit: die Runde soll nicht neu zeichnen)
    if (App.dayCheck) App.dayCheck.graded(id, wasNew);
    if (App.manhole) App.manhole.graded(); // Gullideckel: Wiederholungen, Uhrzeit, Comeback (wirft nie)
    return s;
  };
  App.srsStage = (id) => { const s = S.srs.get(id); if (!s || !s.reps) return 0; return s.ivl >= App.writeLogic.KNOWN_IVL ? 2 : 1; };

  // ---------- Seed-Daten einspielen ----------
  const ORD = new Map();
  App.ord = (it) => (ORD.has(it.id) ? ORD.get(it.id) : 1e6 + (it.created || 0) / 1e7);
  const hash = (o) => { const s = JSON.stringify(o); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
  // Liefert die Zahl der neu angelegten Einträge; stat.changed sagt, ob sich überhaupt etwas geändert hat
  async function seed(stat = {}) {
    const deleted = new Set(((await App.db.get('meta', 'deletedSeeds')) || {}).value || []);
    const puts = [];
    let created = 0;
    (window.SEED || []).forEach((raw, i) => { if (raw) ORD.set(raw.id, i); });
    const first = await genkiFirst(deleted);
    const absorbed = await absorbPackItems(deleted, first);
    const fromImport = await absorbImported(deleted);
    for (const raw of (window.SEED || [])) {
      if (!raw || !raw.id || deleted.has(raw.id)) continue;
      const h = hash(raw);
      const cur = S.items.get(raw.id);
      const takes = !!App.seedTakesKanji && App.seedTakesKanji(cur, raw); // Kanji aus WaniKani oder einem Paket: Genki geht vor
      if (cur && !takes && (cur._edited || cur._seedHash === h)) continue;
      const it = Object.assign({}, cur || {}, JSON.parse(JSON.stringify(raw)), { _seed: true, _seedHash: h });
      if (takes) App.keepOwnKanji(it, cur);
      if (cur) { const ex = App.keepWildExamples(cur.examples, it.examples); if (ex) it.examples = ex; } // gemerkte Sätze bleiben
      if (it._ownTags) it.tags = [...new Set([...(it.tags || []), ...it._ownTags])]; // Schlagwörter des Nutzers (App.planGenkiFirst)
      if (!it.created) it.created = 0;
      // Seed-Daten tragen pauschal level:"N5" – das JLPT-Niveau kommt aus dem Index (außer bei manueller Wahl)
      if (it.levelManual && cur) it.level = cur.level; // manuelle Wahl bleibt
      else if ((it.type === 'vocab' || it.type === 'kanji') && App.levelFor) it.level = App.levelFor(it);
      // Eintrag ersetzt einen unberührten Paket-Eintrag: Paket-Kennung und -Niveau wie nach einer Paket-Installation
      const t = absorbed.tag.get(raw.id);
      if (t) {
        it.packs = [...new Set([...(Array.isArray(it.packs) ? it.packs : []), ...t.packs])];
        if (!it.levelManual && t.level !== undefined) it.level = t.level;
      }
      const ti = fromImport.tag.get(raw.id);
      if (ti) it.packs = [...new Set([...(Array.isArray(it.packs) ? it.packs : []), ...ti.packs])];
      if (!cur) created++;
      S.items.set(it.id, it);
      puts.push(it);
    }
    if (puts.length) await App.db.putMany('items', puts);
    const cleaned = await cleanupMergedSeeds(fromImport.map);
    const taken = await foldGenkiFirst(first);
    const folded = await foldWk();
    stat.changed = !!(taken || puts.length || absorbed.changed || fromImport.changed || cleaned || folded);
    return created;
  }

  // Seed-Einträge kommen erst nach einem Level-Paket dazu (Genki-Freischaltung im Web, neue Seed-Einträge nach
  // einem Update): dasselbe Wort soll nicht doppelt stehen. Unberührte Paket-Einträge werden gelöscht und ihr
  // Seed-Eintrag übernimmt Paket-Kennung und Niveau (tag); führt ein berührter Paket-Eintrag das Wort schon,
  // wird der Seed-Eintrag wie ein gelöschter behandelt (deleted + meta.deletedSeeds). Regeln: App.planSeedAbsorb.
  // Vokabeln, die wirklich dasselbe Wort sind, übernimmt vorher schon genkiFirst – auch berührte.
  // first: Plan von genkiFirst – seeds: Genki-IDs, die schon einen gelernten Paket-Eintrag übernehmen · map: diese Einträge
  async function absorbPackItems(deleted, first) {
    const none = { tag: new Map(), changed: false };
    if (!App.planSeedAbsorb || !App.allRefs) return none;
    let hasPack = false;
    for (const it of S.items.values()) if (it._pack) { hasPack = true; break; }
    if (!hasPack) return none;
    const fresh = (window.SEED || []).filter((raw) => raw && raw.id && !deleted.has(raw.id) && !S.items.has(raw.id) && !first.seeds.has(raw.id));
    if (!fresh.length) return none;
    // „berührt“ weiter gefasst als beim Paket-Entfernen: hier löscht die App von sich aus, also bleibt auch stehen,
    // worauf Tagebuch, Antworten oder Verknüpfungen zeigen und woran eine Datei hängt (App.allRefs)
    const all = Array.from(S.items.values());
    const r = App.planSeedAbsorb(fresh, all, { srs: S.srs, sessionRefs: App.allRefs(all, S.files.values()), moving: new Set(Object.keys(first.map)) });
    await skipSeeds(deleted, r.skip);
    if (r.del.length) {
      // nicht über App.deleteItem: der Nutzer hat nichts gelöscht (kein Eintrag in meta.deletedPackItems)
      // erst die Datenbank, dann der Speicher: scheitert das Löschen, bleiben beide gleich
      const delSrs = [];
      r.del.forEach((id) => [id, 'w:' + id].forEach((k) => { if (S.srs.has(k)) delSrs.push(k); })); // unberührt = ohne Lernstand, nur zur Sicherheit
      await App.db.delMany('items', r.del);
      r.del.forEach((id) => S.items.delete(id));
      if (delSrs.length) {
        await App.db.delMany('srs', delSrs);
        delSrs.forEach((k) => S.srs.delete(k));
      }
    }
    return { tag: r.tag, changed: !!(r.skip.length || r.del.length) };
  }

  // Genki geht vor: gelernte Paket-Einträge und eigene Vokabeln, die es auch in Genki gibt (Regeln: App.planGenkiFirst).
  // Plan vor dem Einspielen; früher übersprungene Genki-Einträge kommen dabei von der Löschliste. Der Durchgang über alle
  // eigenen Wörter läuft einmal je Datenbestand (settings.genkiFirst, wandert mit dem Backup).
  async function genkiFirst(deleted) {
    const seeds = window.SEED || [];
    if (!App.planGenkiFirst || !App.vocabKey || !seeds.some((s) => s && s.type === 'vocab' && /^Genki/.test(s.source || ''))) return { map: {}, seeds: new Set() };
    const all = Array.from(S.items.values());
    const once = !S.settings.genkiFirst;
    const r = App.planGenkiFirst(seeds, all, { deleted, once, ctx: { srs: S.srs, sessionRefs: App.allRefs(all, S.files.values()) } });
    if (r.revive.length) {
      r.revive.forEach((id) => deleted.delete(id));
      const m = (await App.db.get('meta', 'deletedSeeds')) || { key: 'deletedSeeds', value: [] };
      await App.db.put('meta', Object.assign({}, m, { value: m.value.filter((id) => !r.revive.includes(id)) }));
    }
    return Object.assign(r, { once });
  }
  // … und nach dem Einspielen ausführen: Lernstand, Verweise und Dateien umhängen, Eigenes übernehmen, alte Einträge weg
  async function foldGenkiFirst(first) {
    let changed = false;
    if (Object.keys(first.map).length) {
      changed = await applyCleanup(App.planSeedCleanup(first.map, Array.from(S.items.values()), S.srs, { force: first.force, bare: true }), first.patch);
      const files = Array.from(S.files.values()).filter((f) => f && first.map[f.itemId]).map((f) => Object.assign({}, f, { itemId: first.map[f.itemId] }));
      files.forEach((f) => S.files.set(f.id, f));
      if (files.length) await App.db.putMany('files', files);
    }
    if (first.once) await App.saveSettings({ genkiFirst: 1 }, { silent: true });
    return changed;
  }

  // Seed-Einträge gelten als gelöscht (meta.deletedSeeds), weil ein Eintrag des Nutzers das Wort schon führt
  async function skipSeeds(deleted, ids) {
    if (!ids.length) return;
    const m = (await App.db.get('meta', 'deletedSeeds')) || { key: 'deletedSeeds', value: [] };
    ids.forEach((id) => { deleted.add(id); if (!m.value.includes(id)) m.value.push(id); });
    await App.db.put('meta', m);
  }

  // Seed-Einträge kommen nach einem Teilen-Paket (Genki-Freischaltung nach Duolingo): unberührte importierte Wörter
  // gehen im Seed-Eintrag auf (map → cleanupMergedSeeds, mit Lernstand und Verweisen), bearbeitete bleiben und der
  // Seed-Eintrag wird übersprungen. Regeln: App.planImportAbsorb
  async function absorbImported(deleted) {
    const none = { map: {}, tag: new Map(), changed: false };
    if (!App.planImportAbsorb || !App.autofillLogic) return none;
    const fresh = (window.SEED || []).filter((raw) => raw && raw.id && !deleted.has(raw.id) && !S.items.has(raw.id));
    if (!fresh.length) return none;
    const r = App.planImportAbsorb(fresh, Array.from(S.items.values()), App.autofillLogic.dupes);
    await skipSeeds(deleted, r.skip);
    return { map: r.map, tag: r.tag, changed: r.skip.length > 0 };
  }

  // Seed erneut einspielen (nach dem Freischalten von Genki): liefert die Zahl der neu angelegten Einträge
  App.reseed = async () => {
    const stat = {};
    const created = await seed(stat);
    if (stat.changed) emit('items');
    return created;
  };

  // Früher doppelt geführte Seed-Einträge (SEED_MERGED) aus dem Bestand entfernen, Lernstand und Verweise umhängen –
  // ebenso Paket-Vokabeln, die es als Ausdruck gibt (App.packPhraseMap) und importierte Wörter aus absorbImported (extra)
  async function cleanupMergedSeeds(extra) {
    if (!App.planSeedCleanup) return false;
    const all = Array.from(S.items.values());
    const fold = App.planGrammarFold(all); // JLPT-Grammatik, die es auch als Genki-Punkt gibt
    const map = Object.assign({}, window.SEED_MERGED, App.packPhraseMap ? App.packPhraseMap(all) : null, fold.map, extra);
    const r = App.planSeedCleanup(map, all, S.srs);
    return applyCleanup(r, fold.patch);
  }

  // Ergebnis von planSeedCleanup übernehmen: Speicher und Datenbank. patch: ID → was der bleibende Eintrag übernimmt
  async function applyCleanup(r, patch) {
    if (!r.delItems.length && !r.delSrs.length) return false;
    r.putItems = App.patchPuts(r.putItems, patch, (id) => S.items.get(id));
    r.putSrs.forEach((s) => S.srs.set(s.id, s));
    r.delSrs.forEach((id) => S.srs.delete(id));
    r.putItems.forEach((it) => S.items.set(it.id, it));
    r.delItems.forEach((id) => S.items.delete(id));
    if (r.putSrs.length) await App.db.putMany('srs', r.putSrs);
    if (r.putItems.length) await App.db.putMany('items', r.putItems);
    await App.db.delMany('srs', r.delSrs);
    await App.db.delMany('items', r.delItems);
    return true;
  }

  // WaniKani-Vokabeln, die es inzwischen auch aus Genki, einem Paket oder als Ausdruck gibt (App.wkLogic.vFolds): sie gehen
  // samt Lernstand im anderen Eintrag auf. Lesen lernt man WaniKani-Wörter dort – war das Wort hier schon aktiv in Übung,
  // gilt der bleibende Eintrag als lesbar, sofern er noch keinen Lese-Stand hat. alts = andere Schreibweisen (js/wanikani.js)
  async function foldWk(alts) {
    if (!App.wkLogic || !App.wkLogic.vFolds || !App.planSeedCleanup) return false;
    const all = Array.from(S.items.values());
    const f = App.wkLogic.vFolds(all, S.srs, alts);
    if (!Object.keys(f.map).length) return false;
    const r = App.planSeedCleanup(f.map, all, S.srs);
    const now = Date.now(), ivl = App.writeLogic.KNOWN_IVL;
    new Set(f.read).forEach((id) => {
      const s = S.srs.get(id);
      if (!s || s.check === 'unchecked') r.putSrs.push({ id, check: 'known', ivl, ease: 2.6, reps: 3, lapses: 0, due: now + ivl * 864e5, last: now, checked: now });
    });
    return applyCleanup(r, f.patch);
  }
  App.foldWk = foldWk;

  // JLPT-Niveau einmalig pro Index-Version für alle Einträge setzen (Einträge mit levelManual bleiben unverändert)
  async function applyJlptIndexOnce() {
    const idx = window.JLPT_INDEX;
    if (!idx || !App.applyJlptIndex) return;
    const m = await App.db.get('meta', 'jlptIndexVersion');
    if (m && m.value === idx.version) return;
    const changed = App.applyJlptIndex(Array.from(S.items.values()));
    if (changed.length) await App.db.putMany('items', changed);
    await App.db.put('meta', { key: 'jlptIndexVersion', value: idx.version });
  }

  // Einmalig: die Stundennummer aus dem Feld „Lektion“ der Unterrichts-Einträge und -Dateien entfernen (App.uLogic.clearClassLessons)
  async function clearClassLessonsOnce() {
    if (await App.db.get('meta', 'classLessonsCleared')) return;
    const r = App.uLogic.clearClassLessons(Array.from(S.items.values()), Array.from(S.files.values()));
    const now = Date.now();
    r.items.forEach((it) => { it.updated = now; });
    if (r.items.length) await App.db.putMany('items', r.items);
    if (r.files.length) await App.db.putMany('files', r.files);
    await App.db.put('meta', { key: 'classLessonsCleared', value: true });
  }

  App.load = async () => {
    const [items, files, srs, settings, inks, packs] = await Promise.all([
      App.db.all('items'), App.db.all('files'), App.db.all('srs'), App.db.get('meta', 'settings'), App.db.all('ink'), App.db.get('meta', 'packs'),
    ]);
    S.packs = (packs && packs.value) || {};
    items.forEach((it) => S.items.set(it.id, it));
    files.forEach((f) => S.files.set(f.id, f));
    srs.forEach((s) => S.srs.set(s.id, s));
    inks.forEach((k) => { if (App.inkImages.hasInk(k)) S.inkCount.set(k.fileId, (S.inkCount.get(k.fileId) || 0) + 1); });
    S.settings = Object.assign({}, DEFAULT_SETTINGS, settings ? settings.value : {});
    // eigene Kopie, damit Umbenennen/Löschen nie die Standardliste verändert
    S.settings.sources = (S.settings.sources || []).map((s) => ({ ...s }));
    // neue Standardquellen ergänzen – nur solche, die dieses Gerät noch nie angeboten hat; gelöschte bleiben weg
    const seen = new Set(S.settings.sourcesSeen || []);
    App.DEFAULT_SOURCES.forEach((d) => { if (!seen.has(d.name) && !S.settings.sources.some((s) => s.name === d.name)) S.settings.sources.push({ ...d }); });
    S.settings.sourcesSeen = App.DEFAULT_SOURCES.map((d) => d.name);
    // Genki-Daten (nur Web-Version): schon freigeschaltet? Ein Fehler hier darf den Start nie verhindern
    if (App.genki) { try { await App.genki.loadIfOpen(); } catch (e) { console.error('Genki: Laden fehlgeschlagen', e); } }
    // WaniKani-Verbindung (nur lokal): ein Fehler hier darf den Start nie verhindern
    if (App.wk) { try { await App.wk.load(); } catch (e) { console.error('WaniKani: Laden fehlgeschlagen', e); } }
    // Buchaufgaben-Paket: ein Fehler hier darf den Start nie verhindern
    if (App.exercises) { try { await App.exercises.init(); } catch (e) { console.error('Buchaufgaben: Laden fehlgeschlagen', e); } }
    if (App.workbook) { try { await App.workbook.init(); } catch (e) { console.error('Workbooks: Laden fehlgeschlagen', e); } }
    if (App.workbook) App.workbook.autoload(); // Web-Version: verschlüsselte Buch-Pakete (Buchaufgaben, Workbooks, Lösungen) im Hintergrund holen (wartet nicht)
    await seed();
    try { await syncTwinsOnStart(); } catch (e) { console.error('Zwillinge: Angleichen fehlgeschlagen', e); }
    await applyJlptIndexOnce();
    await clearClassLessonsOnce();
    try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist(); } catch (e) { /* egal */ }
  };

  // ---------- Router ----------
  const routes = [];
  App.route = (pattern, handler) => {
    const keys = [];
    const re = new RegExp('^' + pattern.replace(/:(\w+)/g, (_, k) => { keys.push(k); return '([^/]+)'; }) + '/?$');
    routes.push({ re, keys, handler });
  };
  App.parseHash = () => {
    const h = location.hash.replace(/^#/, '') || '/';
    const [path, qs] = h.split('?');
    const query = Object.fromEntries(new URLSearchParams(qs || ''));
    return { path, query };
  };
  App.go = (hash) => { if (location.hash === hash) App.render(); else location.hash = hash; };
  App.setQuery = (patch, replace = true) => {
    const { path, query } = App.parseHash();
    Object.entries(patch).forEach(([k, v]) => { if (v === '' || v == null || v === false) delete query[k]; else query[k] = v; });
    const qs = new URLSearchParams(query).toString();
    const h = '#' + path + (qs ? '?' + qs : '');
    if (replace) { history.replaceState(history.state, '', h); App.render(true); } else location.hash = h;
  };
  // Herkunft einer Lernrunde (Seite, von der man in den Lernbereich kam) – gilt für diesen Tab, übersteht Neuladen
  App.origin = () => App.originLogic.read((k) => sessionStorage.getItem(k));
  App.setOrigin = (o) => { try { if (o) sessionStorage.setItem('nt-origin', JSON.stringify(o)); else sessionStorage.removeItem('nt-origin'); } catch (e) { /* egal */ } };
  // Zeile oben und Abschluss-Knopf der Lernseiten: zurück zur Herkunft, sonst zur Üben-Übersicht
  App.backCrumb = () => { const o = App.origin(); return o ? `<a href="${esc(o.hash)}">${esc(App.originLogic.label(o.hash).name)}</a>` : '<a href="#/ueben">Üben</a>'; };
  App.backBtn = (fallback = 'Zur Übersicht') => { const o = App.origin(); return o ? `<a class="btn" href="${esc(o.hash)}">${App.icon('back')} Zurück ${esc(App.originLogic.label(o.hash).to)}</a>` : `<a class="btn" href="#/ueben">${fallback}</a>`; };
  // Name der Übung in der Zeile oben: läuft eine Runde, führt er zur Auswahl zurück (sonst nur Text, css .crumbs)
  App.selfCrumb = (html) => `<a href="${esc(location.hash)}" data-to-choice>${html}</a>`;
  let cleanup = [];
  App.onLeave = (fn) => cleanup.push(fn);
  const findRoute = (path) => {
    for (const r of routes) {
      const m = path.match(r.re);
      if (m) {
        const params = {};
        r.keys.forEach((k, i) => (params[k] = decodeURIComponent(m[i + 1])));
        return { r, params };
      }
    }
    return null;
  };
  // choosing: aus einer Runde zurück zur Auswahl (main.js) – dann startet hier nichts von selbst und die geparkte Runde bleibt liegen
  // drawing: die Seite wird gerade gezeichnet; eine Runde, die dabei startet (Direktstart, Fortsetzen), hatte keine Auswahl davor
  App.choosing = false;
  App.drawing = false;
  App.render = (keepScroll) => {
    const { path, query } = App.parseHash();
    if (App.choosing) ['auto', 'round', 'lernen'].forEach((k) => delete query[k]);
    cleanup.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
    cleanup = [];
    const view = $('#view');
    const scroll = window.scrollY;
    const hit = findRoute(path);
    if (hit) {
      App.drawing = true;
      try { hit.r.handler(view, hit.params, query); } catch (e) { console.error(e); view.innerHTML = `<div class="card"><h3>Upps – Fehler beim Anzeigen</h3><pre class="small">${esc(e.stack || e)}</pre></div>`; }
      App.drawing = false;
      App.afterRender && App.afterRender(path);
      if (keepScroll) window.scrollTo(0, scroll); else window.scrollTo(0, 0);
      return;
    }
    view.innerHTML = '<div class="empty-state"><div class="big">迷</div><h3>Seite nicht gefunden</h3><a class="btn" href="#/">Zur Startseite</a></div>';
  };
  // Neue Seite um ein Element der alten herum einsetzen: Das Element (z. B. das Suchfeld) bleibt im Dokument –
  // Fokus, Bildschirmtastatur und eine halbfertige japanische Eingabe gehen nicht verloren. false = Aufbau passt nicht.
  const graft = (oldRoot, newRoot, keepOld, keepNew) => {
    const oldPath = [], newPath = [];
    for (let n = keepOld; n !== oldRoot; n = n.parentNode) { if (!n) return false; oldPath.unshift(n); }
    for (let n = keepNew; n !== newRoot; n = n.parentNode) { if (!n) return false; newPath.unshift(n); }
    if (oldPath.length !== newPath.length || oldPath.some((n, i) => n.nodeName !== newPath[i].nodeName)) return false;
    let op = oldRoot, np = newRoot;
    oldPath.forEach((oc, i) => {
      const nc = newPath[i];
      Array.from(op.childNodes).forEach((c) => { if (c !== oc) c.remove(); });
      Array.from(np.childNodes).forEach((c) => { if (c !== nc) op.insertBefore(c, nc.compareDocumentPosition(c) & Node.DOCUMENT_POSITION_PRECEDING ? oc : null); });
      if (oc !== keepOld) {
        Array.from(oc.attributes).forEach((a) => { if (!nc.hasAttribute(a.name)) oc.removeAttribute(a.name); });
        Array.from(nc.attributes).forEach((a) => oc.setAttribute(a.name, a.value));
      }
      op = oc; np = nc;
    });
    return true;
  };
  // Wie setQuery, aber das gerade benutzte Eingabefeld bleibt stehen (Suchfelder: Tastatur klappt nicht zu)
  App.setQueryKeep = (patch, el, sel) => {
    const { path, query } = App.parseHash();
    Object.entries(patch).forEach(([k, v]) => { if (v === '' || v == null || v === false) delete query[k]; else query[k] = v; });
    const qs = new URLSearchParams(query).toString();
    history.replaceState(history.state, '', '#' + path + (qs ? '?' + qs : ''));
    const view = $('#view');
    const hit = findRoute(path);
    if (hit && view.contains(el)) {
      cleanup.forEach((fn) => { try { fn(); } catch (e) { console.error(e); } });
      cleanup = [];
      const tmp = document.createElement('div');
      let ok = true;
      try { hit.r.handler(tmp, hit.params, query); } catch (e) { console.error(e); ok = false; }
      const nu = ok && tmp.querySelector(sel);
      if (nu && graft(view, tmp, el, nu)) { App.afterRender && App.afterRender(path); return; }
    }
    App.render(true);
    const g = $(sel);
    if (g) { g.focus(); g.setSelectionRange(g.value.length, g.value.length); }
  };
  // Suchfeld, das beim Tippen filtert: wartet, bis die japanische Eingabe (IME) fertig ist, und baut die Seite
  // um das Feld herum neu auf
  App.bindLiveFilter = (input, sel, key = 'f', wait = 350) => {
    if (!input) return;
    const run = App.debounce(() => { if (!input.isConnected || composing) return; App.setQueryKeep({ [key]: input.value }, input, sel); }, wait);
    let composing = false;
    input.addEventListener('compositionstart', () => { composing = true; });
    input.addEventListener('compositionend', () => { composing = false; run(); });
    input.addEventListener('input', (e) => { if (!e.isComposing) run(); });
  };
})(window.App);
