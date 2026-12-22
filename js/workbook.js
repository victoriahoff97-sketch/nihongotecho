/* Nihongo Techō – Kanji-Workbook (Kanji Look and Learn): Paket einlesen, Abschnitte zeigen, Seiten mit dem Stift beschreiben, Lösung daneben */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const L = App.workbookLogic;
  const XL = App.exercisesLogic;
  const W = App.workbook = {};
  const SOURCE = 'Kanji Look and Learn';

  let dir = null;
  const urls = new Map();
  const dropUrls = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); };

  // ---------- Paket ----------
  W.init = async () => { const r = await App.db.get('exblobs', L.DIR_KEY); dir = (r && r.dir) || null; };
  W.dir = () => dir;
  W.sections = () => (dir ? dir.sections : []);
  W.get = (id) => W.sections().find((s) => s.id === id);
  const ownKeys = () => W.sections().flatMap((s) => [L.pdfKey(s.id), L.keyKey(s.id)]).concat(L.DIR_KEY);

  // Paket-Datei einlesen. Alles oder nichts; die Genki-Buchaufgaben im selben Speicher bleiben unberührt.
  W.load = async (file, encV) => {
    const p = XL.parsePack(new Uint8Array(await file.arrayBuffer()), L.PACK);
    const parts = L.unpack(p);
    const rows = parts.flatMap(({ sec, key, pdf }) => [
      { id: L.pdfKey(sec.id), blob: new Blob([pdf], { type: 'application/pdf' }) },
      { id: L.keyKey(sec.id), blob: new Blob([key], { type: 'image/webp' }) },
    ]);
    const d = { pack: p.dir.pack, title: p.dir.title, stand: p.dir.stand, sections: p.dir.sections, encV: encV || null };
    await App.db.replace([{ store: 'exblobs', del: ownKeys(), put: rows.concat({ id: L.DIR_KEY, dir: d }) }]);
    dir = d;
    dropUrls();
    return d.sections.length;
  };
  // Web-Version: das Workbook liegt verschlüsselt bei (build-web.mjs setzt window.KLL_ENC = { url, v }).
  // Ist Genki freigeschaltet, holt die App es einmal selbst, entschlüsselt es mit dem Genki-Schlüssel und legt es ab –
  // kein Einlesen einer Datei nötig. Kommt eine neue Fassung (anderes v), wird sie beim nächsten Start ersetzt.
  let autoRun = null;
  W.encPending = () => !!(window.KLL_ENC && !(dir && dir.encV === window.KLL_ENC.v));
  W.autoload = () => {
    if (!W.encPending() || autoRun) return autoRun || Promise.resolve(false);
    autoRun = (async () => {
      const key = App.genki && App.genki.key ? await App.genki.key() : null;
      if (!key) return false;
      const res = await fetch(window.KLL_ENC.url);
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const bytes = new Uint8Array(await res.arrayBuffer());
      const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.slice(0, 12) }, key, bytes.slice(12));
      await W.load(new Blob([plain]), window.KLL_ENC.v);
      return true;
    })().catch((e) => { console.error('Kanji-Workbook: Laden fehlgeschlagen', e); return false; })
      .then((ok) => { autoRun = null; if (ok) { App.toast('Kanji-Workbook ist da – unter Üben'); App.render(true); } return ok; });
    return autoRun;
  };
  // Entfernt nur die Buchseiten – was du geschrieben hast, bleibt
  W.remove = async () => { await App.db.delMany('exblobs', ownKeys()); dir = null; dropUrls(); };

  W.pdfBlob = async (secId) => ((await App.db.get('exblobs', L.pdfKey(secId))) || {}).blob;
  W.keyUrl = async (secId) => {
    const k = L.keyKey(secId);
    if (urls.has(k)) return urls.get(k);
    const b = ((await App.db.get('exblobs', k)) || {}).blob;
    if (!b) return '';
    if (!urls.has(k)) urls.set(k, URL.createObjectURL(b));
    return urls.get(k);
  };

  // ---------- Versuche ----------
  // Ein Versuch ist ein Datei-Eintrag ohne eigenen Blob (wbId): die Seiten kommen aus dem Paket, die Schrift liegt wie immer in 'ink'
  W.attempts = (secId) => L.attemptsOf(Array.from(App.store.files.values()), secId);
  W.newAttempt = async (secId) => {
    const sec = W.get(secId);
    if (!sec) return null;
    const f = {
      id: App.uid('f'), name: L.attemptName(sec, W.attempts(secId).length + 1), mime: 'application/pdf', size: 0,
      source: SOURCE, lesson: sec.lesson, section: 'exercise', tags: [], sessionId: '', itemId: '', role: 'exercise', note: '',
      created: Date.now(), pages: sec.pages, paper: '', wbId: secId,
    };
    await App.updateFile(f);
    return f;
  };
  W.open = async (fileId) => {
    const f = App.store.files.get(fileId);
    if (!f) return;
    const sec = W.get(f.wbId);
    const root = document.createElement('div');
    document.getElementById('overlay-root').appendChild(root);
    const keyUrl = sec ? await W.keyUrl(sec.id) : '';
    const ctrl = await App.ink.mount(root, fileId, {
      embedded: false,
      // Lösung: erst auf Knopfdruck, daneben (Seite wie bei den Buchaufgaben: Einstellung exSide)
      solution: { url: keyUrl, title: sec ? `${sec.label} · ${L.bookPages(sec)}` : '', missing: sec ? '' : 'Workbook-Paket nicht geladen' },
      onClose: () => { ctrl.destroy(); root.remove(); App.render(true); },
    });
    if (!ctrl) root.remove();
  };

  // ---------- Paket-Karte (Seite „Pakete“) ----------
  // Web-Version (KLL_ENC): kommt mit der Genki-Freischaltung, keine Datei zum Einlesen
  const encCard = () => `<div class="card" data-wb-pack>
      <div class="row between"><h3>${esc(L.TITLE)}</h3>${dir ? '<span class="pack-status ok">Geladen</span>' : ''}</div>
      <p class="small muted">${dir && !W.encPending()
    ? `${W.sections().length} Abschnitte aus ${L.lessons(W.sections()).length} Lektionen. Kommt mit der Genki-Freischaltung und bleibt auf dem Gerät. <a href="#/ueben/workbook">Zum Workbook</a>`
    : autoRun ? 'Wird gerade geladen und entschlüsselt (etwa 50 MB) …'
      : 'Die Seiten des Kanji-Workbooks zum Beschreiben mit dem Stift, mit dem Lösungsheft zum Vergleichen. Kommt automatisch, sobald Genki mit deinem Code freigeschaltet ist.'}</p>
      ${dir ? `<div class="row"><a class="btn" href="#/ueben/workbook">${icon('edit')} Öffnen</a></div>` : ''}</div>`;
  W.card = () => (window.KLL_ENC ? encCard() : fileCard());
  const fileCard = () => `<div class="card" data-wb-pack>
      <div class="row between"><h3>${esc(L.TITLE)}</h3>${dir ? '<span class="pack-status ok">Geladen</span>' : ''}</div>
      <p class="small muted">${dir
    ? `${W.sections().length} Abschnitte aus ${L.lessons(W.sections()).length} Lektion(en) · Stand ${esc(App.fmtDate(dir.stand))}. <a href="#/ueben/workbook">Zum Workbook</a>`
    : 'Die Seiten des Kanji-Workbooks zum Beschreiben mit dem Stift, mit dem Lösungsheft zum Vergleichen. Die Paket-Datei (.ntpaket) wird einmal pro Gerät eingelesen.'}</p>
      <div class="row"><button class="btn ${dir ? '' : 'btn-primary'}" data-wb-pick>${icon('upload')} ${dir ? 'Neu einlesen' : 'Paket-Datei wählen'}</button>
      ${dir ? `<a class="btn" href="#/ueben/workbook">${icon('edit')} Öffnen</a><button class="btn" data-wb-remove>${icon('trash')} Entfernen</button>` : ''}</div>
      <p class="small" role="alert" data-wb-err hidden style="color:var(--shu)"></p></div>`;
  const pickPack = (card) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.onchange = async () => {
      const file = inp.files && inp.files[0];
      if (!file) return;
      const err = card.querySelector('[data-wb-err]');
      err.hidden = true;
      try {
        const n = await W.load(file);
        App.toast(`${L.TITLE}: ${n} Abschnitte geladen`);
        App.render(true);
      } catch (e) {
        if (!e.code) console.error(e);
        err.textContent = e.code ? e.message : 'Die Datei konnte nicht eingelesen werden.';
        err.hidden = false;
      }
    };
    inp.click();
  };

  // ---------- Übersicht #/workbook ----------
  const when = (t) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
  const secCard = (sec) => {
    const atts = W.attempts(sec.id);
    return `<div class="card wb-sec">
      <div class="row between" style="align-items:flex-start"><div><h3 style="margin:0" lang="ja">${esc(sec.label)}</h3>
        <div class="small muted">${esc(L.bookPages(sec))}${sec.kanji ? ` · <span lang="ja">${esc(sec.kanji.split('').join(' '))}</span>` : ''}</div></div>
        <div class="row" style="flex-wrap:wrap;justify-content:flex-end">${atts.length ? `<button class="btn btn-primary" data-wb-open="${esc(atts[0].id)}">${icon('edit')} Weiterschreiben</button><button class="btn" data-wb-new="${esc(sec.id)}">${icon('plus')} Neuer Versuch</button>`
    : `<button class="btn btn-primary" data-wb-new="${esc(sec.id)}">${icon('edit')} Bearbeiten</button>`}</div></div>
      ${atts.length ? `<div class="wb-atts">${atts.map((f, i) => `<div class="wb-att" data-wb-open="${esc(f.id)}"><b>Versuch ${atts.length - i}</b><span class="small muted">${esc(when(f.created))}</span>
        <button class="icon-btn" data-wb-del="${esc(f.id)}" title="Versuch löschen">${icon('trash')}</button></div>`).join('')}</div>` : ''}
    </div>`;
  };
  App.route('/workbook', () => { location.replace('#/ueben/workbook'); }); // alte Adresse
  // Welches Kapitel zeigen: ?l=… aus der Leiste, sonst das zuletzt bearbeitete, sonst das erste
  const lastLesson = (secs) => {
    const f = Array.from(App.store.files.values()).filter((x) => x.wbId).sort((a, b) => b.created - a.created)[0];
    const s = f && secs.find((x) => x.id === f.wbId);
    return s ? s.lesson : (secs[0] || {}).lesson;
  };
  const lessonBar = (secs, cur) => {
    const done = new Set(Array.from(App.store.files.values()).filter((x) => x.wbId).map((x) => (secs.find((s) => s.id === x.wbId) || {}).lesson));
    return `<div class="chips wb-lessons">${L.lessons(secs).map((l) => `<a class="chip${String(l) === String(cur) ? ' on' : ''}${done.has(l) ? ' wb-done' : ''}" href="#/ueben/workbook?l=${l}" title="${esc(L.lessonTitle(l))}${done.has(l) ? ' – schon bearbeitet' : ''}" lang="ja">${esc(L.lessonChip(l))}</a>`).join('')}</div>`;
  };
  App.route('/ueben/workbook', (view, p, q) => {
    const secs = W.sections();
    const cur = q && q.l && L.lessons(secs).some((l) => String(l) === String(q.l)) ? +q.l : lastLesson(secs);
    const orphans = Array.from(App.store.files.values()).some((f) => f.wbId);
    view.innerHTML = `<div class="sec-kanji"><div class="crumbs"><a href="#/ueben">Üben</a> › Kanji-Workbook</div><div class="page-head"><div class="titles"><h1>Kanji-Workbook <span class="jp-title">練</span></h1>
      <p>Kanji Look and Learn: Seiten mit dem Stift bearbeiten, dann im Blatt mit „Lösung“ das Lösungsheft daneben aufklappen.</p></div></div>
      ${!dir ? `<div class="empty-state"><div class="big">練</div><h3>${window.KLL_ENC ? (autoRun ? 'Workbook wird geladen …' : 'Kommt mit der Genki-Freischaltung') : 'Workbook-Paket nicht geladen'}</h3><p class="muted">${window.KLL_ENC ? 'Sobald Genki mit deinem Code freigeschaltet ist, lädt die App die Seiten einmal selbst.' : 'Die Seiten kommen aus der Paket-Datei „Kanji-Workbook“.'} <a href="#/pakete">Zu den Paketen</a>${orphans ? ' – deine Versuche bleiben erhalten.' : ''}</p></div>`
    : `${lessonBar(secs, cur)}<div class="group-head"><h2 lang="ja">${esc(L.lessonTitle(cur))}</h2><span class="line"></span></div><div class="stack">${L.forLesson(secs, cur).map(secCard).join('')}</div>`}</div>`;
  });

  document.addEventListener('click', async (e) => {
    const pick = e.target.closest('[data-wb-pick]');
    if (pick) { pickPack(pick.closest('[data-wb-pack]')); return; }
    if (e.target.closest('[data-wb-remove]')) {
      if (await App.confirm('Workbook-Paket von diesem Gerät entfernen? Was du geschrieben hast, bleibt; die Seiten kommen zurück, sobald du die Paket-Datei wieder einliest.', { ok: 'Entfernen' })) { await W.remove(); App.toast('Workbook-Paket entfernt'); App.render(true); }
      return;
    }
    const del = e.target.closest('[data-wb-del]');
    if (del) {
      e.stopPropagation();
      if (await App.confirm('Diesen Versuch mit allem, was du darauf geschrieben hast, löschen?')) await App.deleteFile(del.dataset.wbDel);
      return;
    }
    const nw = e.target.closest('[data-wb-new]');
    if (nw) { const f = await W.newAttempt(nw.dataset.wbNew); if (f) W.open(f.id); return; }
    const open = e.target.closest('[data-wb-open]');
    if (open) W.open(open.dataset.wbOpen);
  });
})(window.App);
window.KLL_ENC = {"url":"packs/kll-workbook.bin?v=483b173704c8","v":"483b173704c8"}; // Web-Version: Workbook verschlüsselt (build-web.mjs)
