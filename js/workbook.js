/* Nihongo Techō – Workbooks (Kanji Look and Learn, Genki I + II): Paket einlesen, Abschnitte zeigen, Seiten mit dem Stift beschreiben, Lösung daneben.
   Je Buch (App.workbookLogic.BOOKS) eine eigene Instanz mit eigenem Verzeichnis, eigener Seite und eigener Paket-Karte;
   App.workbook fasst sie für den Rest der App zusammen (init, autoload, Blätter, Karten, Einlesen). */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const L = App.workbookLogic;
  const XL = App.exercisesLogic;
  const when = (t) => new Date(t).toLocaleString('de-DE', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });

  // Paket-Datei wählen und einlesen (Karte auf der Seite „Pakete“)
  const pickFor = (W) => (card) => {
    const inp = document.createElement('input');
    inp.type = 'file';
    inp.onchange = async () => {
      const file = inp.files && inp.files[0];
      if (!file) return;
      const err = card.querySelector('[data-wb-err]');
      err.hidden = true;
      try {
        if (await App.paket.isSammel(file)) { const r = await App.paket.open(file); App.toast(r.text); App.render(true); return; }
        const n = await W.load(file);
        App.toast(`${W.B.title}: ${n} geladen`);
        App.render(true);
      } catch (e) {
        if (!e.code) console.error(e);
        err.textContent = e.code ? e.message : 'Die Datei konnte nicht eingelesen werden.';
        err.hidden = false;
      }
    };
    inp.click();
  };

  // Web-Version: Ist die von Hand gewählte Datei dieselbe Fassung wie die beigelegte (v = Anfang der SHA-256, build-web.mjs),
  // gilt sie als geladen – sonst holte die App nach der Freischaltung alles noch einmal.
  const EP = App.encPack = {};
  EP.vOf = async (bytes, enc) => {
    if (!enc || !window.crypto || !crypto.subtle) return null;
    const h = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes));
    return Array.from(h, (b) => b.toString(16).padStart(2, '0')).join('').startsWith(enc.v) ? enc.v : null;
  };
  // Verschlüsselt beigelegtes Paket holen und mit dem Genki-Schlüssel öffnen; null, solange Genki gesperrt ist
  EP.fetch = async (enc) => {
    const key = App.genki && App.genki.key ? await App.genki.key() : null;
    if (!key) return null;
    const res = await fetch(enc.url);
    if (!res.ok) throw new Error('HTTP ' + res.status);
    const bytes = new Uint8Array(await res.arrayBuffer());
    return new Blob([await crypto.subtle.decrypt({ name: 'AES-GCM', iv: bytes.subarray(0, 12) }, key, bytes.subarray(12))]);
  };
  // Text auf den Karten, solange das Paket noch nicht da ist
  EP.status = (running, about) => (running ? 'Wird gerade geladen und entschlüsselt …'
    : App.genki && App.genki.state() === 'open' ? about + ' Genki ist freigeschaltet – das Paket wird im Hintergrund geladen, dafür braucht das Gerät einmal Internet.'
      : about + ' Kommt automatisch, sobald Genki mit deinem Code freigeschaltet ist.');

  const make = (B) => {
    const W = { B };
    let dir = null;
    const urls = new Map();
    const dropUrls = () => { urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear(); };
    const enc = () => window[B.enc];

    // ---------- Paket ----------
    W.init = async () => { const r = await App.db.get('exblobs', B.dirKey); dir = (r && r.dir) || null; };
    W.dir = () => dir;
    W.sections = () => (dir ? dir.sections : []);
    W.get = (id) => W.sections().find((s) => s.id === id);
    const ownKeys = () => W.sections().flatMap((s) => [L.pdfKey(s.id), L.keyKey(s.id)]).concat(B.dirKey);

    // Paket-Datei einlesen. Alles oder nichts; die Genki-Buchaufgaben und die anderen Bücher im selben Speicher bleiben unberührt.
    W.load = async (file, encV) => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const p = XL.parsePack(bytes, B.pack);
      const parts = L.unpack(p);
      const rows = parts.flatMap(({ sec, key, pdf }) => [
        { id: L.pdfKey(sec.id), blob: new Blob([pdf], { type: 'application/pdf' }) },
      ].concat(sec.noKey ? [] : [{ id: L.keyKey(sec.id), blob: new Blob([key], { type: 'image/webp' }) }]));
      const d = { pack: p.dir.pack, title: p.dir.title, stand: p.dir.stand, sections: p.dir.sections, encV: encV || await EP.vOf(bytes, enc()) };
      await App.db.replace([{ store: 'exblobs', del: ownKeys(), put: rows.concat({ id: B.dirKey, dir: d }) }]);
      dir = d;
      dropUrls();
      return d.sections.length;
    };
    // Web-Version: das Buch liegt verschlüsselt bei (build-web.mjs setzt window[B.enc] = { url, v }).
    // Ist Genki freigeschaltet, holt die App es einmal selbst, entschlüsselt es mit dem Genki-Schlüssel und legt es ab –
    // kein Einlesen einer Datei nötig. Kommt eine neue Fassung (anderes v), wird sie beim nächsten Start ersetzt.
    let autoRun = null;
    W.encPending = () => !!(enc() && !(dir && dir.encV === enc().v));
    W.loading = () => !!autoRun;
    W.autoload = () => {
      if (!W.encPending() || autoRun) return autoRun || Promise.resolve(false);
      autoRun = (async () => {
        const blob = await EP.fetch(enc());
        if (!blob) return false;
        await W.load(blob, enc().v);
        return true;
      })().catch((e) => { console.error(B.name + ': Laden fehlgeschlagen', e); return false; })
        .then((ok) => { autoRun = null; if (ok) { App.toast(`${B.name} ist da – unter Üben`); App.render(true); } return ok; });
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
        source: B.source, lesson: sec.lesson, section: 'exercise', tags: [], sessionId: '', itemId: '', role: 'exercise', note: '',
        created: Date.now(), pages: sec.pages, paper: '', wbId: secId,
      };
      await App.updateFile(f);
      return f;
    };
    W.open = (fileId) => App.ink.open(fileId, { afterClose: () => App.render(true) });
    // Lösung: erst auf Knopfdruck, daneben (Seite wie bei den Buchaufgaben: Einstellung exSide)
    W.solution = async (secId) => {
      const sec = W.get(secId);
      const url = sec && !sec.noKey ? await W.keyUrl(sec.id) : '';
      const missing = !sec ? `${B.name}: Paket nicht geladen` : sec.noKey ? 'Zu diesem Blatt gibt es keine Lösung – es ist zum Üben der Schrift.' : '';
      return { url, title: sec ? `${sec.label} · ${L.bookPages(sec)}` : '', missing };
    };
    // Neue Wörter vom Blatt merken sich das Workbook als Quelle
    W.linkDefaults = (secId) => { const sec = W.get(secId); return sec ? { source: B.source, sourceRef: `${B.name} · ${sec.label}` } : { source: B.source }; };

    // ---------- Paket-Karte (Seite „Pakete“) ----------
    const open = `<a class="btn" href="#${B.route}">${icon('edit')} Öffnen</a>`;
    const about = B.kanji ? 'Die Seiten des Kanji-Workbooks zum Beschreiben mit dem Stift, mit dem Lösungsheft zum Vergleichen.'
      : `Die Arbeitsblätter des Workbooks zu ${B.source} zum Ausfüllen mit dem Stift, mit dem Lösungsheft zum Vergleichen.`;
    // Web-Version: kommt mit der Genki-Freischaltung, keine Datei zum Einlesen
    const encCard = () => `<div class="card" data-wb-pack="${B.id}">
        <div class="row between"><h3>${esc(B.title)}</h3>${dir ? '<span class="pack-status ok">Geladen</span>' : ''}</div>
        <p class="small muted">${dir && !W.encPending()
    ? `${W.sections().length} Abschnitte aus ${L.lessons(W.sections()).length} Lektionen. Kommt mit der Genki-Freischaltung und bleibt auf dem Gerät. <a href="#${B.route}">Zum Workbook</a>`
    : EP.status(autoRun, about)}</p>
        ${dir ? `<div class="row">${open}</div>` : ''}</div>`;
    const fileCard = () => `<div class="card" data-wb-pack="${B.id}">
        <div class="row between"><h3>${esc(B.title)}</h3>${dir ? '<span class="pack-status ok">Geladen</span>' : ''}</div>
        <p class="small muted">${dir
    ? `${W.sections().length} Abschnitte aus ${L.lessons(W.sections()).length} Lektion(en) · Stand ${esc(App.fmtDate(dir.stand))}. <a href="#${B.route}">Zum Workbook</a>`
    : about + ' Die Paket-Datei (.ntpaket) wird einmal pro Gerät eingelesen.'}</p>
        <div class="row"><button class="btn ${dir ? '' : 'btn-primary'}" data-wb-pick>${icon('upload')} ${dir ? 'Neu einlesen' : 'Paket-Datei wählen'}</button>
        ${dir ? `${open}<button class="btn" data-wb-remove>${icon('trash')} Entfernen</button>` : ''}</div>
        <p class="small" role="alert" data-wb-err hidden style="color:var(--shu)"></p></div>`;
    W.card = () => (enc() ? encCard() : fileCard());
    W.pickPack = pickFor(W);

    // ---------- Übersicht ----------
    // Eine Übung als Zeile im Lektionsbalken: antippen = weiterschreiben (oder anfangen), ＋ = neuer Versuch, ⋯ = alle Versuche
    const exRow = (sec) => {
      const atts = W.attempts(sec.id);
      const name = `<span class="wb-ex-name" lang="ja">${esc(L.shortLabel(sec).replace(/^読み書き /, ''))}</span><span class="wb-ex-pg">${esc(L.bookPages(sec))}</span>`;
      if (!atts.length) return `<div class="wb-ex"><button type="button" class="wb-ex-main" data-wb-new="${esc(sec.id)}">${name}<span class="wb-ex-st">offen</span></button></div>`;
      return `<div class="wb-ex on"><button type="button" class="wb-ex-main" data-wb-open="${esc(atts[0].id)}" title="Weiterschreiben">${name}<span class="wb-ex-st">${atts.length === 1 ? '1 Versuch' : atts.length + ' Versuche'}</span></button>
        <button type="button" class="icon-btn wb-ex-btn" data-wb-new="${esc(sec.id)}" title="Neuer Versuch" aria-label="Neuer Versuch">${icon('plus')}</button>
        <button type="button" class="icon-btn wb-ex-btn" data-wb-more="${esc(sec.id)}" title="Alle Versuche" aria-label="Alle Versuche" aria-expanded="false">⋯</button></div>
        <div class="wb-atts" data-wb-atts="${esc(sec.id)}" hidden>${atts.map((f, i) => `<div class="wb-att" data-wb-open="${esc(f.id)}"><b>Versuch ${atts.length - i}</b><span class="small muted">${esc(when(f.created))}</span>
          <button class="icon-btn" data-wb-del="${esc(f.id)}" title="Versuch löschen">${icon('trash')}</button></div>`).join('')}</div>`;
    };
    // Ein Balken je Lektion. Kanji-Workbook: Nummer · Kanji der Lektion · Übungen; Genki: Nummer · Arbeitsblätter in zwei Spalten
    const lessonCard = (secs, l) => {
      const own = L.forLesson(secs, l);
      const done = own.some((s) => W.attempts(s.id).length);
      const num = `<div class="wb-num"><b lang="ja">${esc(L.lessonChip(l))}</b><span lang="ja">${esc(L.lessonTitle(l))}</span></div>`;
      if (!B.kanji) {
        // Genki: erst Gespräch und Grammatik, dann Lesen und Schreiben (読み書き) mit eigener Zwischenzeile
        const yk = own.filter((s) => / 読み書き /.test(s.label)), kw = own.filter((s) => !yk.includes(s));
        return `<section class="card wb-lesson wb-lesson-g${done ? ' wb-done' : ''}" data-wb-lesson="${l}">${num}<div class="wb-exs wb-exs-g">${kw.map(exRow).join('')}${yk.length ? `<div class="wb-sub" lang="ja">読み書き · ${yk.some((s) => /Kanji/.test(s.label)) ? 'Kanji' : 'Kana'}</div>${yk.map(exRow).join('')}` : ''}</div></section>`;
      }
      const kj = L.lessonKanji(own);
      const extra = +l === L.EXTRA;
      return `<section class="card wb-lesson${done ? ' wb-done' : ''}" data-wb-lesson="${l}">${num}
        <div class="wb-kanji">${kj.length ? `<div class="wb-kj" lang="ja">${kj.map((x) => `<i class="${x.part ? 'b' : ''}">${esc(x.k)}</i>`).join('')}</div><div class="wb-kc">${kj.length} Kanji${+l === L.lessons(secs)[0] ? ' · gefüllt = Übung (1), umrandet = Übung (2)' : ''}</div>`
    : `<div class="small muted">${extra ? 'Zusatzübungen zum Schluss, gemischt über alle Kanji' : ''}</div>`}</div>
        <div class="wb-exs">${own.map(exRow).join('')}</div></section>`;
    };
    // Wohin springen: ?l=… sonst das zuletzt bearbeitete Kapitel dieses Buchs
    const lastLesson = (secs) => {
      const f = Array.from(App.store.files.values()).filter((x) => x.wbId && secs.some((s) => s.id === x.wbId)).sort((a, b) => b.created - a.created)[0];
      const s = f && secs.find((x) => x.id === f.wbId);
      return s ? s.lesson : null;
    };
    const intro = B.kanji ? 'Kanji Look and Learn: Seiten mit dem Stift bearbeiten, dann im Blatt mit „Lösung“ das Lösungsheft daneben aufklappen.'
      : `${B.source}: Arbeitsblätter mit dem Stift ausfüllen, dann im Blatt mit „Lösung“ das Lösungsheft daneben aufklappen.`;
    App.route(B.route, (view, p, q) => {
      const secs = W.sections();
      const jump = q && q.l && L.lessons(secs).some((l) => String(l) === String(q.l)) ? +q.l : lastLesson(secs);
      const orphans = Array.from(App.store.files.values()).some((f) => f.wbId && (L.bookOfSec(f.wbId) || {}).id === B.id);
      view.innerHTML = `<div class="${B.cls}"><div class="crumbs"><a href="#/ueben">Üben</a> › ${esc(B.name)}</div><div class="page-head"><div class="titles"><h1>${esc(B.name)} <span class="jp-title">${B.jp}</span></h1>
        <p>${intro}</p></div></div>
        ${!dir ? `<div class="empty-state"><div class="big">${B.jp}</div><h3>${enc() ? (autoRun ? 'Workbook wird geladen …' : 'Kommt mit der Genki-Freischaltung') : 'Workbook-Paket nicht geladen'}</h3><p class="muted">${enc() ? 'Sobald Genki mit deinem Code freigeschaltet ist, lädt die App die Seiten einmal selbst.' : `Die Seiten kommen aus der Paket-Datei „${esc(B.name)}“.`} <a href="#/pakete">Zu den Paketen</a>${orphans ? ' – deine Versuche bleiben erhalten.' : ''}</p></div>`
    : `<div class="wb-lessons">${L.lessons(secs).map((l) => lessonCard(secs, l)).join('')}</div>`}</div>`;
      // Beim Öffnen zum zuletzt bearbeiteten Kapitel (nicht beim Zurückkommen mit gemerkter Scrollstelle)
      if (dir && jump && jump !== L.lessons(secs)[0] && !(window.scrollY > 0)) {
        const el = view.querySelector(`[data-wb-lesson="${jump}"]`);
        if (el) requestAnimationFrame(() => el.scrollIntoView({ block: 'start' }));
      }
    });
    return W;
  };

  const books = L.BOOKS.map(make);

  // ---------- Lösungen zu den Genki-Buchaufgaben ----------
  // Ein Paket mit je einem Bild pro Aufgabe; die Buchaufgaben (exercises.js) zeigen es im Blatt hinter „Lösung“.
  const S = L.SOL;
  const sol = (() => {
    const O = { B: S };
    let dir = null, autoRun = null;
    const urls = new Map();
    const enc = () => window[S.enc];
    const ownKeys = () => (dir ? dir.ids.map(L.solKey) : []).concat(S.dirKey);
    O.init = async () => { const r = await App.db.get('exblobs', S.dirKey); dir = (r && r.dir) || null; };
    O.dir = () => dir;
    O.has = (exId) => !!(dir && dir.ids.includes(exId));
    O.load = async (file, encV) => {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const p = XL.parsePack(bytes, S.pack);
      const rows = p.dir.exercises.map((e, i) => ({ id: L.solKey(e.id), blob: new Blob([p.image(i)], { type: 'image/webp' }) }));
      const d = { pack: p.dir.pack, title: p.dir.title, stand: p.dir.stand, ids: p.dir.exercises.map((e) => e.id), encV: encV || await EP.vOf(bytes, enc()) };
      await App.db.replace([{ store: 'exblobs', del: ownKeys(), put: rows.concat({ id: S.dirKey, dir: d }) }]);
      dir = d;
      urls.forEach((u) => URL.revokeObjectURL(u)); urls.clear();
      return d.ids.length;
    };
    O.url = async (exId) => {
      if (urls.has(exId)) return urls.get(exId);
      const b = ((await App.db.get('exblobs', L.solKey(exId))) || {}).blob;
      if (!b) return '';
      if (!urls.has(exId)) urls.set(exId, URL.createObjectURL(b));
      return urls.get(exId);
    };
    O.encPending = () => !!(enc() && !(dir && dir.encV === enc().v));
    O.autoload = () => {
      if (!O.encPending() || autoRun) return autoRun || Promise.resolve(false);
      autoRun = (async () => {
        const blob = await EP.fetch(enc());
        if (!blob) return false;
        await O.load(blob, enc().v);
        return true;
      })().catch((e) => { console.error(S.name + ': Laden fehlgeschlagen', e); return false; })
        .then((ok) => { autoRun = null; if (ok) App.render(true); return ok; });
      return autoRun;
    };
    O.remove = async () => { await App.db.delMany('exblobs', ownKeys()); dir = null; };
    const about = 'Die Lösungen aus dem Genki-Lösungsheft zu den Buchaufgaben: im Blatt einer Aufgabe auf „Lösung“ tippen.';
    O.card = () => (enc()
      ? `<div class="card" data-wb-pack="${S.pack}"><div class="row between"><h3>${esc(S.title)}</h3>${dir ? '<span class="pack-status ok">Geladen</span>' : ''}</div>
        <p class="small muted">${dir && !O.encPending() ? `Lösungen zu ${dir.ids.length} Aufgaben. Kommt mit der Genki-Freischaltung und bleibt auf dem Gerät.` : EP.status(autoRun, about)}</p></div>`
      : `<div class="card" data-wb-pack="${S.pack}"><div class="row between"><h3>${esc(S.title)}</h3>${dir ? '<span class="pack-status ok">Geladen</span>' : ''}</div>
        <p class="small muted">${dir ? `Lösungen zu ${dir.ids.length} Aufgaben · Stand ${esc(App.fmtDate(dir.stand))}.` : about + ' Die Paket-Datei (.ntpaket) wird einmal pro Gerät eingelesen.'}</p>
        <div class="row"><button class="btn ${dir ? '' : 'btn-primary'}" data-wb-pick>${icon('upload')} ${dir ? 'Neu einlesen' : 'Paket-Datei wählen'}</button>
        ${dir ? `<button class="btn" data-wb-remove>${icon('trash')} Entfernen</button>` : ''}</div>
        <p class="small" role="alert" data-wb-err hidden style="color:var(--shu)"></p></div>`);
    return O;
  })();
  App.exSolutions = sol;
  const packs = books.concat(sol); // alles, was eingelesen/entfernt werden kann
  const byId = (id) => books.find((w) => w.B.id === id);
  const byPack = (id) => packs.find((w) => (w.B.id || w.B.pack) === id);
  const ofSec = (secId) => byId((L.bookOfSec(secId) || {}).id);
  App.workbooks = books;
  App.sheetHome((f) => { const w = f.wbId && ofSec(f.wbId); return w ? { newDefaults: w.linkDefaults(f.wbId), newPhrase: true } : null; });
  App.sheetExtra(async (f) => { const w = f.wbId && ofSec(f.wbId); return w ? { solution: await w.solution(f.wbId) } : null; });
  // Für den Rest der App: alle Bücher zusammen
  App.workbook = {
    books,
    book: byId,
    init: async () => { for (const w of packs) { try { await w.init(); } catch (e) { console.error(w.B.name + ': Laden fehlgeschlagen', e); } } },
    // nacheinander, nicht zugleich: zusammen sind es über 130 MB, das wäre für Tablets im Speicher zu viel
    autoload: async () => { const out = []; for (const w of [App.exercises].concat(packs)) if (w && w.autoload) out.push(await w.autoload()); return out; },
    pdfBlob: (secId) => { const w = ofSec(secId); return w ? w.pdfBlob(secId) : undefined; },
    card: () => packs.map((w) => w.card()).join(''),
    // Eine Paket-Datei einlesen, egal von welchem Buch; { n, title } oder Fehler code 'pack', wenn es keins der Bücher ist
    load: async (file) => {
      for (const w of packs) {
        try { return { n: await w.load(file), title: w.B.title }; } catch (e) { if (!(e && e.code === 'pack')) throw e; }
      }
      throw Object.assign(new Error('Das ist keine Workbook-Datei.'), { code: 'pack' });
    },
    // Kanji-Workbook (ältere Aufrufe)
    dir: () => books[0].dir(),
  };

  App.route('/workbook', () => { location.replace('#/ueben/workbook'); }); // alte Adresse

  document.addEventListener('click', async (e) => {
    const pick = e.target.closest('[data-wb-pick]');
    if (pick) { const card = pick.closest('[data-wb-pack]'); const w = byPack(card.dataset.wbPack); if (w) pickFor(w)(card); return; }
    const rm = e.target.closest('[data-wb-remove]');
    if (rm) {
      const w = byPack(rm.closest('[data-wb-pack]').dataset.wbPack);
      if (w && await App.confirm('Paket von diesem Gerät entfernen? Was du geschrieben hast, bleibt; die Seiten kommen zurück, sobald du die Paket-Datei wieder einliest.', { ok: 'Entfernen' })) { await w.remove(); App.toast('Paket entfernt'); App.render(true); }
      return;
    }
    const del = e.target.closest('[data-wb-del]');
    if (del) {
      e.stopPropagation();
      if (await App.confirm('Diesen Versuch mit allem, was du darauf geschrieben hast, löschen?')) await App.deleteFile(del.dataset.wbDel);
      return;
    }
    const more = e.target.closest('[data-wb-more]');
    if (more) {
      const box = document.querySelector(`[data-wb-atts="${more.dataset.wbMore}"]`);
      if (box) { box.hidden = !box.hidden; more.setAttribute('aria-expanded', String(!box.hidden)); }
      return;
    }
    const nw = e.target.closest('[data-wb-new]');
    if (nw) { const w = ofSec(nw.dataset.wbNew); const f = w && await w.newAttempt(nw.dataset.wbNew); if (f) w.open(f.id); return; }
    const open = e.target.closest('[data-wb-open]');
    if (open) { const f = App.store.files.get(open.dataset.wbOpen); const w = f && ofSec(f.wbId); if (w) w.open(f.id); }
  });
})(window.App);
window.GKA_ENC = {"url":"packs/genki-aufgaben.bin?v=39ba86b90f4a","v":"39ba86b90f4a"}; // Web-Version: Genki-Buchaufgaben verschlüsselt (build-web.mjs)
window.KLL_ENC = {"url":"packs/kll-workbook.bin?v=483b173704c8","v":"483b173704c8"}; // Web-Version: Kanji-Workbook verschlüsselt (build-web.mjs)
window.GWB1_ENC = {"url":"packs/genki1-workbook.bin?v=bcb60c5b945d","v":"bcb60c5b945d"}; // Web-Version: Genki I Workbook verschlüsselt (build-web.mjs)
window.GWB2_ENC = {"url":"packs/genki2-workbook.bin?v=8d6c2a5754d6","v":"8d6c2a5754d6"}; // Web-Version: Genki II Workbook verschlüsselt (build-web.mjs)
window.GKL_ENC = {"url":"packs/genki-loesungen.bin?v=33f3f11cb1f4","v":"33f3f11cb1f4"}; // Web-Version: Genki-Lösungen verschlüsselt (build-web.mjs)
