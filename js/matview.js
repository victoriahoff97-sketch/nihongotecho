/* Nihongo Techō – Material neben der Mitschrift: zeigt eine andere Datei derselben Unterrichtsstunde (Folien, Mitschrift, Hausaufgabe)
   zum Anschauen neben dem Schreibblatt (ink.js) und neben den getippten Notizen (App.besideTyped, genutzt von lessons.js). */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const L = App.matviewLogic;
  const KEY = 'nt-matView';
  const load = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const save = (sessionId, fileId, page) => { try { localStorage.setItem(KEY, JSON.stringify(L.remember(load(), sessionId, fileId, page, Date.now()))); } catch (e) { /* Speicher voll/gesperrt: dann eben nicht gemerkt */ } };

  // Füllt host mit Kopfzeile (Auswahl, Zoom, Tauschen, Ausblenden) und den Seiten der gewählten Datei.
  // opts: { sessionId, currentId (offenes Blatt, steht nicht zur Wahl), currentRole, onSwap, onClose } → { destroy }
  App.matView = (host, { sessionId, currentId = null, currentRole = null, onSwap, onClose }) => {
    const grps = L.groups(App.filesFor({ sessionId }), currentId);
    const mem = L.recall(load(), sessionId);
    let cur = L.pick(grps, mem.file, App.fileKind, currentRole);
    let doc = null, pages = [], io = null, zoom = 1, run = 0, dead = false;
    host.innerHTML = `<div class="mv-head">
        ${cur ? `<select class="input" data-mv-file aria-label="Was soll daneben stehen?">${grps.map((g) => `<optgroup label="${esc(g.label)}">${g.files.map((f) => `<option value="${esc(f.id)}" ${f === cur ? 'selected' : ''}>${esc(f.name)}</option>`).join('')}</optgroup>`).join('')}</select>` : '<b class="grow">Material</b>'}
        <button type="button" class="icon-btn sm" data-mv="out" title="Verkleinern">${icon('zoomOut')}</button><button type="button" class="icon-btn sm" data-mv="in" title="Vergrößern">${icon('zoomIn')}</button>
        <button type="button" class="icon-btn sm" data-mv="swap" title="Auf die andere Seite">${icon('shuffle')}</button><button type="button" class="icon-btn sm" data-mv="close" title="Ausblenden">${icon('close')}</button></div>
      <div class="mv-body" tabindex="0" aria-label="Material zum Anschauen"><div class="mv-pages"></div></div><div class="mv-count" hidden></div>`;
    const body = host.querySelector('.mv-body'), wrap = host.querySelector('.mv-pages'), count = host.querySelector('.mv-count');
    const hint = (html) => { wrap.innerHTML = `<div class="mv-hint">${html}</div>`; count.hidden = true; };

    // ---------- Seiten: nur was in der Nähe ist, wird gezeichnet; der Rest gibt seinen Speicher wieder frei ----------
    // Zeichenbreite in Gerätepixeln; höchstens 16 Mio. Pixel je Seite (mehr kann das iPad nicht)
    const pxW = (p) => Math.min(Math.round(p.el.clientWidth * Math.min(window.devicePixelRatio || 1, 2)), Math.floor(Math.sqrt(16e6 / p.ratio)));
    const paint = async (p) => {
      const d = doc, w = pxW(p);
      if (!w || !d || p.busy || p.w === w) return;
      p.busy = true;
      try {
        const cv = await d.paint(p.i, w);
        if (d === doc && p.near) { p.el.replaceChildren(cv); p.w = w; }
      } catch (e) { if (d === doc) console.error(e); }
      p.busy = false;
      // Breite hat sich währenddessen geändert (Zoom, gedreht): gleich noch einmal in der richtigen Schärfe
      if (d === doc && p.near && p.w === w && pxW(p) !== w) paint(p);
    };
    const repaint = App.debounce(() => pages.forEach((p) => { if (p.near) paint(p); }), 200);
    const boxes = () => pages.map((p) => ({ top: p.el.offsetTop, h: p.el.offsetHeight }));
    const page = () => L.pageAt(boxes(), body.scrollTop, body.clientHeight);
    // Stelle in der Datei: Seite + Anteil der Seite, damit sie auch bei anderer Spaltenbreite dieselbe bleibt
    let spot = { i: 0, k: 0 };
    const mark = () => { const i = page(), p = pages[i]; if (p && p.el.offsetHeight) spot = { i, k: (body.scrollTop - p.el.offsetTop) / p.el.offsetHeight }; };
    const toSpot = () => { const p = pages[spot.i]; if (p) body.scrollTop = p.el.offsetTop + spot.k * p.el.offsetHeight; };
    const showCount = () => { if (!pages.length) return; const i = page(); count.hidden = false; count.textContent = L.pageLabel(i, pages.length, pages[i].ratio); };
    const keep = App.debounce(() => { if (!dead && pages.length) save(sessionId, cur.id, page()); }, 300);
    const setZoom = (z, cx = body.clientWidth / 2, cy = body.clientHeight / 2) => {
      z = L.clampZoom(z);
      if (z === zoom) return;
      const k = z / zoom, x = (body.scrollLeft + cx) * k - cx, y = (body.scrollTop + cy) * k - cy;
      zoom = z; wrap.style.width = zoom * 100 + '%';
      body.scrollLeft = x; body.scrollTop = y;
      repaint();
    };
    const unload = () => { if (io) io.disconnect(); io = null; if (doc) doc.close(); doc = null; pages = []; wrap.replaceChildren(); count.hidden = true; };

    const show = async (f, at = 0) => {
      const my = ++run;
      unload(); cur = f; zoom = 1; wrap.style.width = '';
      if (!L.KINDS.includes(App.fileKind(f))) {
        hint(App.fileKind(f) === 'slides'
          ? '<b>PowerPoint lässt sich hier nicht anzeigen.</b><p>In PowerPoint unter „Datei › Speichern unter“ das Format PDF wählen und das PDF in der Stunde bei „Material“ hochladen.</p>'
          : '<b>Diese Datei lässt sich hier nicht anzeigen.</b><p>Das geht mit PDFs, Bildern und Schreibblättern.</p>');
        return;
      }
      hint('Wird geladen …');
      let d;
      try { d = await App.ink.openDoc(f); } catch (e) {
        console.error(e);
        if (my === run) hint('<b>Die Datei konnte nicht geöffnet werden.</b>');
        return;
      }
      if (my !== run || dead) { d.close(); return; } // inzwischen eine andere Datei gewählt oder ausgeblendet
      doc = d;
      pages = d.pages.map((p, i) => { const el = document.createElement('div'); el.className = 'mv-page'; el.style.aspectRatio = String(1 / p.ratio); return { el, i, ratio: p.ratio, near: false, busy: false, w: 0 }; });
      wrap.replaceChildren(...pages.map((p) => p.el));
      body.scrollTop = at && pages[at] ? pages[at].el.offsetTop - 10 : 0;
      mark();
      io = new IntersectionObserver((ents) => ents.forEach((en) => {
        const p = pages.find((x) => x.el === en.target); if (!p) return;
        p.near = en.isIntersecting;
        if (p.near) paint(p); else { p.el.replaceChildren(); p.w = 0; }
      }), { root: body, rootMargin: '800px 0px' });
      pages.forEach((p) => io.observe(p.el));
      showCount();
      save(sessionId, f.id, at && pages[at] ? at : 0);
    };

    // ---------- Bedienung ----------
    const sel = host.querySelector('[data-mv-file]');
    if (sel) sel.addEventListener('change', () => {
      const f = App.store.files.get(sel.value);
      sel.blur(); // sonst gehen Tasten wie Strg+Z an die Auswahl statt ans Blatt
      if (f) show(f, L.recall(load(), sessionId).pages[f.id] || 0);
    });
    host.querySelector('.mv-head').addEventListener('click', (e) => {
      const b = e.target.closest('[data-mv]'); if (!b) return;
      const a = b.dataset.mv;
      if (a === 'in') setZoom(zoom * 1.25);
      if (a === 'out') setZoom(zoom / 1.25);
      if (a === 'swap' && onSwap) onSwap();
      if (a === 'close' && onClose) onClose();
    });
    body.addEventListener('scroll', () => { mark(); showCount(); keep(); }, { passive: true });
    const at = (x, y) => { const r = body.getBoundingClientRect(); return [x - r.left, y - r.top]; };
    body.addEventListener('wheel', (e) => { if (!e.ctrlKey) return; e.preventDefault(); setZoom(zoom * Math.exp(-e.deltaY / 300), ...at(e.clientX, e.clientY)); }, { passive: false });
    // Zwei Finger zoomen, ein Finger scrollt wie gewohnt
    let pinch = null;
    const dist = (t) => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
    body.addEventListener('touchstart', (e) => { pinch = e.touches.length === 2 ? { d: dist(e.touches), z: zoom } : null; }, { passive: true });
    body.addEventListener('touchmove', (e) => {
      if (!pinch || e.touches.length !== 2) return;
      e.preventDefault();
      const t = e.touches;
      setZoom((pinch.z * dist(t)) / pinch.d, ...at((t[0].clientX + t[1].clientX) / 2, (t[0].clientY + t[1].clientY) / 2));
    }, { passive: false });
    body.addEventListener('touchend', () => { pinch = null; });
    // Spalte wird breiter/schmaler: dieselbe Seite bleibt stehen
    let lastW = body.clientWidth;
    const ro = new ResizeObserver(() => {
      const w = body.clientWidth;
      if (!w || w === lastW) return;
      lastW = w; toSpot(); repaint(); showCount();
    });
    ro.observe(body);

    if (cur) show(cur, mem.pages[cur.id] || 0);
    else hint('<b>Zu dieser Stunde gibt es noch nichts anderes.</b><p>Lade die Folien als PDF in der Stunde bei „Material“ hoch, dann stehen sie hier.</p>');
    return {
      destroy: () => {
        if (dead) return;
        if (pages.length && body.clientHeight) save(sessionId, cur.id, page());
        dead = true; run++; ro.disconnect(); unload(); host.innerHTML = '';
      },
    };
  };

  // ---------- Getippte Notizen mit Material daneben ----------
  // Baut in host den Knopf und die zwei Spalten auf und liefert das Element fürs Textfeld. Ob das Material offen ist, bleibt
  // stehen, wenn die Seite neu gezeichnet wird (z. B. nach „＋ Vokabel“); Seite links/rechts wie überall aus exSide.
  let openFor = null;
  App.besideTyped = (host, sessionId) => {
    host.innerHTML = `<div class="mv-bar"><button type="button" class="btn btn-sm" data-mv-open title="Folien, Mitschrift oder Hausaufgabe dieser Stunde neben dem Text zeigen">${icon('columns')} Material daneben</button></div>
      <div class="mv-split"><div data-mv-main></div><aside class="mv-side" hidden></aside></div>`;
    const split = host.querySelector('.mv-split'), side = host.querySelector('.mv-side'), btn = host.querySelector('[data-mv-open]');
    let view = null;
    const layout = () => {
      split.classList.toggle('on', !!view);
      split.classList.toggle('mv-narrow', innerHeight > innerWidth || !App.workbookLogic.keyWidth(host.clientWidth));
      split.classList.toggle('mv-r', App.store.settings.exSide === 'r');
    };
    const set = (on) => {
      openFor = on ? sessionId : null;
      if (view) { view.destroy(); view = null; }
      side.hidden = !on; btn.classList.toggle('btn-sec', on);
      if (on) view = {};
      layout(); // erst die Breite, dann die Seiten
      if (on) view = App.matView(side, {
        sessionId, onClose: () => set(false),
        onSwap: () => { App.saveSettings({ exSide: App.store.settings.exSide === 'r' ? 'l' : 'r' }, { silent: true }); layout(); },
      });
    };
    btn.addEventListener('click', () => set(!view));
    const ro = new ResizeObserver(layout);
    ro.observe(host);
    App.onLeave(() => { ro.disconnect(); if (view) view.destroy(); view = null; });
    if (openFor === sessionId) set(true); else openFor = null;
    return host.querySelector('[data-mv-main]');
  };
})(window.App);
