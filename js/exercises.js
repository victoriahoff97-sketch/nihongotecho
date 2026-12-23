/* Nihongo Techō – Buchaufgaben: Paket einlesen, Aufgaben an der Grammatik zeigen, Versuche mit Stift oder Tastatur */
'use strict';
(function (App) {
  const { $, esc, icon } = App;
  const L = App.exercisesLogic;
  const X = App.exercises = {};
  // Das Verzeichnis liegt mit im Store 'exblobs' (nicht in meta): so bleibt es beim Wiederherstellen einer Sicherung bei seinen Bildern.
  const DIR_KEY = '__dir';
  const TITLE = 'Genki – Buchaufgaben';

  let dir = null;
  const urls = new Map();
  const dropUrls = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); };

  // ---------- Paket ----------
  X.init = async () => {
    const r = await App.db.get('exblobs', DIR_KEY);
    dir = (r && r.dir) || null;
    if (dir && dir.pages) {
      const have = new Set();
      for (const p of dir.pages) if (await App.db.get('exblobs', p.id)) have.add(p.id);
      if (!L.readyPages(dir.pages, have).length) { dir = Object.assign({}, dir); delete dir.pages; }
    }
    await syncPages();
  };
  X.dir = () => dir;
  X.all = () => (dir ? dir.exercises : []);
  X.get = (id) => X.all().find((e) => e.id === id);
  X.pages = () => (dir && dir.pages) || [];

  // Buchseiten (PDF) als Dateien bei den Vokabeln: Einträge an das geladene Paket angleichen.
  // Beim Abräumen bleibt, was auf die Seiten geschrieben wurde – liest man das Paket wieder ein, ist es wieder da.
  const syncPages = async (fresh) => {
    const plan = L.planPages(X.pages(), Array.from(App.store.files.values()), Date.parse(dir && dir.stand) || 0);
    const touched = fresh ? X.pages().map((p) => L.pageFileId(p.id)) : plan.put.map((f) => f.id);
    if (!plan.put.length && !plan.del.length && !touched.length) return;
    plan.put.forEach((f) => App.store.files.set(f.id, f));
    plan.del.forEach((id) => App.store.files.delete(id));
    if (plan.put.length) await App.db.putMany('files', plan.put);
    if (plan.del.length) await App.db.delMany('files', plan.del);
    // Vorschaubilder gehören zum alten Inhalt
    for (const id of plan.del.concat(touched)) { await App.db.del('thumbs', id); if (App.pdfThumb) App.pdfThumb.forget(id); }
    App.emit('files');
  };

  // Paket-Datei einlesen. Alles oder nichts: bei einem Fehler bleibt der bisherige Stand.
  X.load = async (file, encV) => {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const p = L.parsePack(bytes);
    const pages = p.dir.pages || [];
    const rows = p.dir.exercises.map((e, i) => ({ id: e.id, blob: new Blob([p.image(i)], { type: 'image/webp' }) }))
      .concat(pages.map((e, i) => ({ id: e.id, blob: new Blob([p.file(i)], { type: 'application/pdf' }) })));
    const d = Object.assign({}, p.dir, { exercises: p.dir.exercises.map((e) => { const c = Object.assign({}, e); delete c.offset; delete c.size; return c; }) },
      p.dir.pages ? { pages: pages.map((e) => { const c = Object.assign({}, e); delete c.offset; return c; }) } : {}, enc() ? { encV: encV || await App.encPack.vOf(bytes, enc()) } : {});
    // Im selben Speicher liegt das Kanji-Workbook: nur die eigenen Schlüssel ersetzen
    await App.db.replace([{ store: 'exblobs', del: await ownKeys(), put: rows.concat({ id: DIR_KEY, dir: d }) }]);
    dir = d;
    dropUrls();
    await syncPages(true);
    return d.exercises.length;
  };
  // Web-Version: das Paket liegt verschlüsselt bei (build-web.mjs setzt window.GKA_ENC = { url, v }) und kommt mit der
  // Genki-Freischaltung von selbst, wie die Workbooks (js/workbook.js). Neue Fassung = anderes v → wird einmal ersetzt.
  const enc = () => window.GKA_ENC;
  let autoRun = null;
  X.encPending = () => !!(enc() && !(dir && dir.encV === enc().v));
  X.autoload = () => {
    if (!X.encPending() || autoRun) return autoRun || Promise.resolve(false);
    const first = !dir;
    autoRun = (async () => {
      const blob = await App.encPack.fetch(enc());
      if (!blob) return false;
      await X.load(blob, enc().v);
      return true;
    })().catch((e) => { console.error('Genki-Buchaufgaben: Laden fehlgeschlagen', e); return false; })
      .then((ok) => { autoRun = null; if (ok) { if (first) App.toast('Genki-Buchaufgaben sind da – bei der Grammatik unter „Üben“'); App.render(true); } return ok; });
    return autoRun;
  };
  // Entfernt nur die Buchbilder – die eigenen Versuche bleiben
  X.remove = async () => { await App.db.delMany('exblobs', await ownKeys()); dir = null; dropUrls(); await syncPages(); };

  const ownKeys = async () => (await App.db.keys('exblobs')).filter((k) => !App.workbookLogic.isOwnKey(k));
  X.blobOf = async (id) => (id === DIR_KEY ? undefined : ((await App.db.get('exblobs', id)) || {}).blob);
  X.url = async (id) => {
    if (urls.has(id)) return urls.get(id);
    const b = await X.blobOf(id);
    if (!b) return '';
    if (!urls.has(id)) urls.set(id, URL.createObjectURL(b));
    return urls.get(id);
  };

  // ---------- Versuche ----------
  // Ein Versuch ist ein Datei-Eintrag ohne eigenen Blob: Seite 1 = Ausschnitt aus dem Paket (ink.js), dahinter ein Schreibblatt.
  X.attempts = (exId) => Array.from(App.store.files.values()).filter((f) => f.exerciseId === exId).sort((a, b) => b.created - a.created);
  X.newAttempt = async (exId) => {
    const ex = X.get(exId);
    if (!ex) return null;
    const f = {
      id: App.uid('f'), name: L.attemptName(ex, X.attempts(exId).length + 1), mime: 'image/webp', size: 0,
      source: L.bookOf(ex.lesson), lesson: ex.lesson, section: 'exercise', tags: [], sessionId: '', itemId: '', role: 'exercise', note: '',
      created: Date.now(), pages: 0, paper: '', exerciseId: exId, exW: ex.w, exH: ex.h, extraPages: 1,
      extraPapers: [App.uLogic.knownPaper(App.store.settings.exercisePaper)], // zuletzt gewähltes Papier (umstellen: im Blatt, ink.js)
    };
    await App.updateFile(f);
    return f;
  };
  // Verknüpfen wie in der Mitschrift: „+ Vokabel“/„+ Grammatik“ und „Erkennen“ → Wort verknüpfen.
  // Die Vokabel merkt sich die Aufgabe als Fundort; „Lektion“ bleibt leer (eigenes Wort, kein Buch-Eintrag).
  const attemptDefaults = (f) => {
    const ex = f && X.get(f.exerciseId);
    const label = ex ? L.bookOf(ex.lesson) + ' · ' + L.title(ex) : (f ? f.name : '');
    const base = { source: ex ? L.bookOf(ex.lesson) : (f && f.source) || 'Genki I', sourceRef: label };
    return (type) => (type === 'vocab' && f
      ? Object.assign({}, base, { contexts: [{ exerciseId: f.exerciseId, label, date: App.today(), text: '' }] })
      : base);
  };
  // auch wenn ein Versuch als Datei geöffnet wird (Bibliothek, Suche)
  App.sheetHome((f) => (f.exerciseId ? { newDefaults: attemptDefaults(f), newPhrase: true } : null));
  // typed: true = mit dem Antwortfeld öffnen (Knopf „Tippen“); sonst so, wie der Versuch geschrieben wurde bzw. wie zuletzt
  const openAttempt = async (fileId, typed) => {
    const f = App.store.files.get(fileId);
    const defaultsFor = attemptDefaults(f);
    const root = document.createElement('div');
    $('#overlay-root').appendChild(root);
    // Lösung aus dem Genki-Lösungsheft: Knopf nur, wenn es zu dieser Aufgabe eine gibt (freie Sprechübungen haben keine)
    const S = App.exSolutions, ex = f && X.get(f.exerciseId);
    const solUrl = S && ex && S.has(ex.id) ? await S.url(ex.id) : '';
    const solution = solUrl ? { url: solUrl, title: `${L.bookOf(ex.lesson)} · ${L.title(ex)}` } : undefined;
    const ctrl = await App.ink.mount(root, fileId, { embedded: false, extraInMenu: true, typed, solution, // die Leiste bleibt einzeilig
      // onClick(text): markierter Text aus der getippten Antwort füllt das Formular vor
      extraTools: [['vocab', 'Neue Vokabel'], ['grammar', 'Neue Grammatik'], ['phrase', 'Neuer Ausdruck']].map(([type, label]) => ({ id: type, label, icon: 'plus',
        onClick: (t) => App.newLinked(type, App.selDefaults(type, defaultsFor(type), t)) })),
      onLinkWord: App.wordLinker(defaultsFor),
      onClose: () => { ctrl.destroy(); root.remove(); App.render(true); } });
    if (!ctrl) root.remove();
  };

  // ---------- Paket-Karte (Seite „Pakete“) ----------
  const ABOUT = 'Übungsaufgaben aus dem Lehrbuch als Bildausschnitte, zum Lösen mit dem Stift oder der Tastatur.';
  const encCard = () => `<div class="card" data-ex-pack>
      <div class="row between"><h3>${esc(TITLE)}</h3>${dir ? '<span class="pack-status ok">Geladen</span>' : ''}</div>
      <p class="small muted">${dir
    ? `${X.all().length} Aufgaben${X.pages().length ? ` · ${X.pages().length} Buchseiten-PDFs` : ''}. Kommt mit der Genki-Freischaltung und bleibt auf dem Gerät. Die Aufgaben stehen bei den Grammatik-Einträgen unter „Üben“${X.pages().length ? ', die Vokabelseiten und „Useful Expressions“ bei den <a href="#/vokabeln?tab=files">Vokabeln unter „Dateien“</a>' : ''}.`
    : App.encPack.status(autoRun, ABOUT)}</p></div>`;
  X.card = () => {
    if (enc()) return encCard();
    const n = X.all().length;
    return `<div class="card" data-ex-pack>
      <div class="row between"><h3>${esc(TITLE)}</h3>${dir ? '<span class="pack-status ok">Geladen</span>' : ''}</div>
      <p class="small muted">${dir
    ? `${n} Aufgaben${X.pages().length ? ` · ${X.pages().length} Buchseiten-PDFs` : ''} · Stand ${esc(App.fmtDate(dir.stand))}. Die Aufgaben stehen bei den Grammatik-Einträgen unter „Üben“${X.pages().length ? ', die Vokabelseiten und „Useful Expressions“ bei den <a href="#/vokabeln?tab=files">Vokabeln unter „Dateien“</a>' : ''}.`
    : ABOUT + ' Die Paket-Datei (.ntpaket) wird einmal pro Gerät eingelesen und bleibt dann in diesem Browser.'}</p>
      ${L.packOutdated(dir) ? '<p class="small" data-ex-old style="color:var(--shu)">Es gibt eine neuere Paket-Datei mit den Vokabelseiten und „Useful Expressions“ als PDF. Bitte die neue Datei über „Neu einlesen“ laden – deine Versuche bleiben erhalten.</p>' : ''}
      <div class="row"><button class="btn ${dir ? '' : 'btn-primary'}" data-ex-pick>${icon('upload')} ${dir ? 'Neu einlesen' : 'Paket-Datei wählen'}</button>
      ${dir ? `<button class="btn" data-ex-remove>${icon('trash')} Entfernen</button>` : ''}</div>
      <p class="small" role="alert" data-ex-err hidden style="color:var(--shu)"></p></div>`;
  };
  const pickPack = (card) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.onchange = async () => {
      const file = inp.files && inp.files[0];
      if (!file) return;
      const err = card.querySelector('[data-ex-err]');
      err.hidden = true;
      try {
        if (await App.paket.isSammel(file)) { const r = await App.paket.open(file); App.toast(r.text); App.render(true); return; }
        const n = await X.load(file);
        App.toast(`${TITLE}: ${n} Aufgaben${X.pages().length ? ` und ${X.pages().length} Buchseiten-PDFs` : ''} geladen`);
        App.render(true);
      } catch (e) {
        if (!e.code) console.error(e);
        err.textContent = e.code ? e.message : 'Die Datei konnte nicht eingelesen werden.';
        err.hidden = false;
      }
    };
    inp.click();
  };

  // ---------- Anzeige ----------
  const thumb = (ex) => `<a class="ex-thumb" href="#/aufgabe/${encodeURIComponent(ex.id)}"><span class="ex-img"><img data-ex-img="${esc(ex.id)}" alt="" loading="lazy"></span>
    <span class="ex-cap"><span>${esc(L.title(ex))}</span>${X.attempts(ex.id).length ? `<span class="muted" title="Schon Versuche vorhanden">${icon('edit')}</span>` : ''}</span></a>`;

  // Block im Abschnitt „Üben“ eines Grammatik-Eintrags
  X.grammarBlock = (it) => {
    if (!App.isGenkiSrc(it.source)) return '';
    if (!dir && enc()) return '<p class="small muted" style="margin-top:10px">Die Buchaufgaben zu diesem Punkt werden noch geladen – der Stand steht unter <a href="#/pakete">Pakete</a>.</p>';
    if (!dir) return '<p class="small muted" style="margin-top:10px">Buchaufgaben zu diesem Punkt gibt es im Paket „Genki – Buchaufgaben“ (<a href="#/pakete">Pakete</a>).</p>';
    const list = L.forGrammar(X.all(), it.id);
    const inLesson = L.forLesson(X.all(), it.lesson).length;
    if (!list.length && !inLesson) return '';
    return `<div class="ex-block"><div class="row between"><b>Buchaufgaben</b>${inLesson ? `<a class="small" href="${X.libHref(it.lesson)}">Alle Aufgaben der Lektion ${esc(it.lesson)}</a>` : ''}</div>
      ${list.length ? `<div class="ex-grid">${list.map(thumb).join('')}</div>` : ''}</div>`;
  };
  X.hydrate = (root) => root.querySelectorAll('img[data-ex-img]').forEach(async (im) => { const u = await X.url(im.dataset.exImg); if (u) im.src = u; });

  const when = (t) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  App.route('/aufgabe/:id', (view, p) => {
    const ex = X.get(p.id);
    const atts = X.attempts(p.id);
    if (!ex && !atts.length) { view.innerHTML = '<div class="empty-state"><h3>Aufgabe nicht gefunden</h3><p class="muted">Ist das Buchaufgaben-Paket geladen? <a href="#/pakete">Zu den Paketen</a></p></div>'; return; }
    const lesson = ex ? ex.lesson : atts[0].lesson;
    const gram = ex ? (ex.grammar || []).map((g) => App.item(g)).filter(Boolean) : [];
    const sol = ex && App.exSolutions && App.exSolutions.has(ex.id); // Lösung aus dem Lösungsheft vorhanden
    view.innerHTML = `<div class="sec-grammar"><div class="crumbs"><a href="#/bibliothek">Bibliothek</a> › <a href="${X.libHref()}">Buchaufgaben</a> › <a href="${X.libHref(lesson)}">${L.bookOf(lesson)} · Lektion ${esc(lesson)}</a></div>
      <div class="card pad-lg"><div class="row between" style="align-items:flex-start"><div><h1 style="font-size:24px">Buchaufgabe ${esc(ex ? L.title(ex) : '')}</h1>
        ${gram.length ? `<div class="row small" style="margin-top:6px">${gram.map((g) => `<a class="badge" style="text-decoration:none" href="${App.link(g)}">${esc(g.title)}</a>`).join('')}</div>` : ''}</div>
        ${ex ? `<div class="row" style="flex-wrap:wrap;justify-content:flex-end">${sol ? `<button class="btn" data-ex-sol aria-expanded="false" title="Lösung aus dem Lösungsheft unter der Aufgabe aufklappen">${icon('check')} Lösung</button>` : ''}<button class="btn" data-ex-new="${esc(ex.id)}" data-ex-typed-new title="Neuer Versuch mit der Tastatur: Antwort tippen statt mit dem Stift schreiben">⌨ Tippen</button><button class="btn btn-primary" data-ex-new="${esc(ex.id)}">${icon('plus')} Neuer Versuch</button></div>` : ''}</div>
        ${ex ? `<img class="ex-full" data-ex-img="${esc(ex.id)}" alt="Aufgabe aus dem Lehrbuch">${sol ? `<div class="ex-sol" data-ex-sol-box="${esc(ex.id)}" hidden><div class="small muted">Lösung aus dem Lösungsheft</div><img class="ex-full" alt="Lösung aus dem Lösungsheft"></div>` : ''}` : `<p class="muted">${dir ? 'Diese Aufgabe ist im geladenen Paket nicht enthalten.' : 'Das Buchaufgaben-Paket ist auf diesem Gerät nicht geladen (<a href="#/pakete">Pakete</a>).'} Deine Versuche bleiben erhalten.</p>`}</div>
      <div class="section-title">Deine Versuche</div>
      ${atts.length ? `<div class="ex-grid wide">${atts.map((f, i) => `<div class="card ex-attempt" data-ex-open="${esc(f.id)}"><div class="row between"><b>Versuch ${atts.length - i}</b><span class="row" style="gap:4px"><span class="small muted">${esc(when(f.created))}</span>
        <button class="icon-btn" data-ex-del="${esc(f.id)}" title="Versuch löschen">${icon('trash')}</button></span></div>${L.typedPreview(f.typed) ? `<div class="ex-typed-prev" lang="ja" data-ex-typed>${esc(L.typedPreview(f.typed))}</div>` : ''}<canvas data-ex-prev="${esc(f.id)}"></canvas><div class="small muted" data-ex-empty hidden>noch leer</div></div>`).join('')}</div>`
    : '<p class="muted">Noch kein Versuch. „Neuer Versuch“ öffnet ein Blatt mit der Aufgabe und einem Schreibblatt. Das Papier (liniert, kariert, Kanji-Raster …) stellst du im Blatt oben in der Leiste um; der nächste Versuch übernimmt es. Mit „Tippen“ beantwortest du die Aufgabe mit der Tastatur statt mit dem Stift; im Blatt wechselst du über „⋯“.</p>'}</div>`;
    X.hydrate(view);
    view.querySelectorAll('canvas[data-ex-prev]').forEach(async (cv) => {
      const id = cv.dataset.exPrev;
      // Geschrieben wird meist auf dem Schreibblatt (Seite 2); sonst die Notizen direkt an der Aufgabe zeigen
      if (await App.ink.preview(cv, id, { page: 1, maxH: 180 }) || await App.ink.preview(cv, id, { page: 0, maxH: 180 })) return;
      cv.hidden = true;
      if (!cv.parentElement.querySelector('[data-ex-typed]')) cv.parentElement.querySelector('[data-ex-empty]').hidden = false;
    });
  });

  // Kategorie „Buchaufgaben“ in der Bibliothek: alle Aufgaben nach Lektion (q.l = nur diese Lektion)
  X.libHref = (lesson) => '#/bibliothek?sec=exercise' + (lesson !== undefined && lesson !== '' ? '&l=' + encodeURIComponent(lesson) : '');
  X.inLibrary = () => !!dir || Array.from(App.store.files.values()).some((f) => f.exerciseId);
  X.libraryHtml = (q) => {
    if (!dir) return '<div class="empty-state"><div class="big">練</div><h3>Buchaufgaben-Paket nicht geladen</h3><p class="muted">Die Aufgaben kommen aus dem Paket „Genki – Buchaufgaben“. <a href="#/pakete">Zu den Paketen</a></p></div>';
    const all = X.all();
    const lessons = Array.from(new Set(all.map((e) => e.lesson))).sort((a, b) => a - b);
    const one = q.l !== undefined && q.l !== '';
    const shown = one ? lessons.filter((l) => String(l) === String(q.l)) : lessons;
    return `<div class="chips" style="margin-bottom:6px"><a class="chip ${one ? '' : 'on'}" href="${X.libHref()}">Alle Lektionen</a>${lessons.map((l) => `<a class="chip ${one && String(q.l) === String(l) ? 'on' : ''}" href="${X.libHref(l)}">Lektion ${esc(l)}</a>`).join('')}</div>
      ${shown.length ? shown.map((l) => { const list = L.forLesson(all, l); return `<div class="group-head"><h2>${L.bookOf(l)} · Lektion ${esc(l)}</h2><span class="badge">${list.length}</span><span class="line"></span></div><div class="ex-grid">${list.map(thumb).join('')}</div>`; }).join('')
    : '<p class="muted">Für diese Lektion sind noch keine Aufgaben im Paket.</p>'}`;
  };

  document.addEventListener('click', async (e) => {
    const pick = e.target.closest('[data-ex-pick]');
    if (pick) { pickPack(pick.closest('[data-ex-pack]')); return; }
    if (e.target.closest('[data-ex-remove]')) {
      if (await App.confirm('Buchaufgaben-Paket von diesem Gerät entfernen? Deine Versuche bleiben erhalten; die Aufgabenbilder kommen zurück, sobald du die Paket-Datei wieder einliest.', { ok: 'Entfernen' })) { await X.remove(); App.toast('Buchaufgaben-Paket entfernt'); App.render(true); }
      return;
    }
    const solBtn = e.target.closest('[data-ex-sol]');
    if (solBtn) {
      const box = document.querySelector('[data-ex-sol-box]');
      if (!box) return;
      const im = box.querySelector('img');
      if (!im.src) im.src = await App.exSolutions.url(box.dataset.exSolBox);
      box.hidden = !box.hidden; solBtn.setAttribute('aria-expanded', String(!box.hidden));
      solBtn.classList.toggle('on', !box.hidden);
      if (!box.hidden) box.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
      return;
    }
    const nw = e.target.closest('[data-ex-new]');
    if (nw) { const typed = nw.hasAttribute('data-ex-typed-new'); const f = await X.newAttempt(nw.dataset.exNew); if (f) { if (typed) App.saveSettings({ exTyped: true }); openAttempt(f.id, typed || undefined); } return; }
    const del = e.target.closest('[data-ex-del]');
    if (del) {
      if (await App.confirm('Diesen Versuch mit allem, was du darauf geschrieben hast, löschen?')) await App.deleteFile(del.dataset.exDel);
      return;
    }
    const open = e.target.closest('[data-ex-open]');
    if (open) openAttempt(open.dataset.exOpen);
  });
})(window.App);
