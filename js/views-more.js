/* Nihongo Techō – Ansichten: Kanji & Kana, Bibliothek, Einstellungen */
'use strict';
(function (App) {
  const { $, esc, icon } = App;
  const JP = App.jp;
  const S = App.store;

  // =========================================================
  // Kanji
  // =========================================================
  const KANA_ROWS = [
    ['あいうえお', 'a i u e o'], ['かきくけこ', 'ka ki ku ke ko'], ['さしすせそ', 'sa shi su se so'], ['たちつてと', 'ta chi tsu te to'],
    ['なにぬねの', 'na ni nu ne no'], ['はひふへほ', 'ha hi fu he ho'], ['まみむめも', 'ma mi mu me mo'], ['や・ゆ・よ', 'ya - yu - yo'],
    ['らりるれろ', 'ra ri ru re ro'], ['わ・・・を', 'wa - - - wo'], ['ん・・・・', 'n - - - -'],
    ['がぎぐげご', 'ga gi gu ge go'], ['ざじずぜぞ', 'za ji zu ze zo'], ['だぢづでど', 'da ji zu de do'], ['ばびぶべぼ', 'ba bi bu be bo'], ['ぱぴぷぺぽ', 'pa pi pu pe po'],
  ];
  const kanaChart = (kata) => {
    let html = '';
    KANA_ROWS.forEach(([row, rom], ri) => {
      const rs = rom.split(' ');
      if (ri === 11) html += '</div><div class="section-title">Mit Dakuten ゛ und Handakuten ゜</div><div class="kana-grid">';
      Array.from(row).forEach((c, i) => {
        if (c === '・') { html += '<span class="kanji-tile empty"></span>'; return; }
        const ch = kata ? JP.toKata(c) : c;
        html += `<button class="kanji-tile" data-kana="${ch}" data-rom="${rs[i]}"><span class="c">${ch}</span><span class="m">${rs[i]}</span></button>`;
      });
    });
    return `<div class="kana-grid">${html}</div>`;
  };
  const openKana = (ch, rom) => {
    const body = document.createElement('div');
    body.innerHTML = `<div class="kanji-stage"><div><div data-anim></div><div style="text-align:center;margin-top:8px"><b style="font-size:22px">${esc(rom)}</b> ${App.speakBtn(ch)}</div></div><div data-pad></div></div>`;
    App.modal({ title: `<span style="font-family:var(--font-kanji);font-size:26px">${esc(ch)}</span> schreiben üben`, body, wide: true, foot: false });
    App.stroke.animator(body.querySelector('[data-anim]'), ch);
    App.stroke.pad(body.querySelector('[data-pad]'), ch);
  };
  document.addEventListener('click', (e) => { const b = e.target.closest('.kanji-tile[data-kana]'); if (b) openKana(b.dataset.kana, b.dataset.rom); });

  App.route('/kanji', (view, p, q) => {
    const sec = App.SECTIONS.kanji;
    const all = App.itemsOf('kanji');
    let items = all;
    if (q.src) items = items.filter((i) => App.srcMatch(i, q.src));
    if (q.l) items = items.filter((i) => String(i.lesson) === q.l);
    if (q.f) { const ids = new Set(App.search(q.f, { types: ['kanji'], limit: 5000 }).map((x) => x.id)); items = items.filter((i) => ids.has(i.id)); }
    if (q.st) items = items.filter((i) => App.vocabStatus(i.id) === q.st);
    if (q.mark) items = items.filter((i) => App.hasMark(i, q.mark));
    if (q.lvl) items = items.filter((i) => App.levelMatch(i, q.lvl));
    const sortK = App.listSortOf('kanji', q);
    items = App.listSort.sort(items, sortK, (a, b) => (+a.lesson || 99) - (+b.lesson || 99) || App.ord(a) - App.ord(b));
    const tab = q.tab || 'kanji';
    const files = App.filesFor({ section: 'kanji', source: q.src || undefined });
    const kc = App.vocabCounts(all.filter((k) => k.char !== '々'));
    const einQs = new URLSearchParams(Object.fromEntries(Object.entries({ type: 'kanji', src: q.src, l: q.l, mark: q.mark, lvl: q.lvl }).filter(([, v]) => v))).toString();
    view.innerHTML = `<div class="${sec.cls}">${App.pageHead(sec, '',
      // Auge = Lesen, Stift = Schreiben (eigener Lernstand)
      `<a class="btn" href="#/ueben/einstufen?${einQs}" title="Welche Kanji kannst du schon lesen?">${icon('eye')} Einstufen${kc.unchecked ? ` <span class="badge">${kc.unchecked}</span>` : ''}</a><a class="btn" href="#/ueben/karten?type=kanji&dir=jp" title="Lesen lernen und wiederholen – zählt für den Lernstand">${icon('eye')} Karteikarten</a><a class="btn" href="#/ueben/quiz" title="Bedeutung, Lesung oder das richtige Kanji erkennen – freies Üben, dein Lernstand bleibt">${icon('eye')} Kanji-Quiz</a>${App.writeLogic.focus(S.settings) === 'read' ? '' : `<a class="btn" href="#/ueben/kanji" title="Mit dem Stift – frei ist, was du lesen kannst">${icon('pen')} Kanji schreiben</a>`}<button class="btn btn-sec" data-new="kanji">${icon('plus')} Kanji</button>`)}
      <div class="tabs">${[['kanji', `Kanji <span class="badge">${items.length}</span>`], ['hira', 'Hiragana'], ['kata', 'Katakana'], ['gleich', '<span class="tab-kanji">同音</span> Gleiche Lesung'], ['files', `${icon('file')} Dateien <span class="badge">${files.length}</span>`]].map(([k, l]) => `<button class="tab ${tab === k ? 'on' : ''}" data-q-tab="${k === 'kanji' ? '' : k}">${l}</button>`).join('')}</div>
      <div data-body></div></div>`;
    const body = view.querySelector('[data-body]');
    if (tab === 'hira' || tab === 'kata') body.innerHTML = `<p class="muted">Tippe auf ein Zeichen: Strichfolge ansehen und direkt nachschreiben.</p>${kanaChart(tab === 'kata')}`;
    else if (tab === 'gleich') App.kanjiHomophones(body, q);
    else if (tab === 'files') {
      body.innerHTML = `<div class="row" style="margin-bottom:14px"><button class="btn btn-sec" data-upload="kanji">${icon('upload')} Dateien hinzufügen</button><button class="btn" data-nb-kanji>${icon('notebook')} Kanji-Übungsblatt (Raster)</button></div>
        ${files.length ? `<div class="file-grid">${files.map(App.fileCard).join('')}</div>` : '<div class="empty-state"><div class="big">漢</div><h3>Noch keine Dateien</h3><p>Z. B. Kanji-Seiten aus Genki oder Übungsblätter. Mit „Kanji-Übungsblatt“ bekommst du ein leeres 原稿-Raster zum Schreiben.</p></div>'}`;
      body.querySelector('[data-nb-kanji]').onclick = () => App.newNotebook({ section: 'kanji', paper: 'kanji', name: 'Kanji-Übung ' + App.fmtDate(new Date()) });
      App.hydrateThumbs(body);
    } else {
      // Markierungen erst zeigen, wenn eine benutzt wird (oder gerade gefiltert ist) – sonst nur „＋ Markierung“
      const marks = App.kanjiMarks().map((m) => [m, all.filter((k) => App.hasMark(k, m)).length]);
      const markRow = q.mark || marks.some(([, n]) => n) ? marks.map(([m, n]) => `<button class="chip ${q.mark === m ? 'on' : ''}" data-q-mark="${esc(m)}">${esc(m)} <span class="small" style="opacity:.7">${n}</span></button>`).join('') : '';
      body.innerHTML = `<div class="toolbar"><div class="search-wrap" style="max-width:340px">${icon('search')}<input class="input" style="padding-left:44px;width:100%" data-kf data-pen-search placeholder="Kanji, Bedeutung oder Lesung …" value="${esc(q.f || '')}"></div>
        <div class="filter-row">${App.sourceSelect(all, q.src)}${App.lessonSelect(all, q.l)}${App.levelSelect(q.lvl)}
        <select class="input" data-q-select="st"><option value="">Lernstand</option>${App.statusFilter(q.st, 'kanji')}</select>${App.sortSelect(sortK)}</div></div>
        <div class="kanji-marks"><div class="chips scroll">${markRow ? `<button class="chip ${!q.mark ? 'on' : ''}" data-q-mark="">Alle Markierungen</button>${markRow}` : ''}<button class="chip" data-new-mark>${icon('plus')} Markierung</button></div><button class="btn btn-sm btn-sec" data-kvg-all hidden></button></div>
        <div data-grid style="margin-top:14px"></div>`;
      body.querySelector('[data-new-mark]').onclick = async () => { const m = await App.addKanjiMark(); if (m) App.setQuery({ mark: m }); };
      // Eigene Kanji ohne Strichfolge finden → Sammel-Download anbieten
      (async () => {
        const missing = [];
        for (const k of all) if (k.char && k.char !== '々' && !(await App.stroke.has(k.char))) missing.push(k.char);
        const b = $('#view [data-kvg-all]');
        if (!b || !missing.length) return;
        b.hidden = false;
        b.innerHTML = `${icon('download')} Strichfolge für ${missing.length} Kanji laden`;
        b.title = missing.join(' ');
        b.onclick = async () => {
          let ok = 0; const fail = [];
          for (const [i, c] of missing.entries()) {
            b.disabled = true; b.textContent = `Lade ${i + 1} / ${missing.length} …`;
            const r = await App.stroke.download(c);
            if (r.ok) ok++; else fail.push(c + ': ' + r.error);
            if (!r.ok && /Internet/.test(r.error)) break;
          }
          App.toast(`${ok} Strichfolgen geladen${fail.length ? ` · ${fail.length} fehlgeschlagen` : ''}`);
          if (fail.length) App.modal({ title: 'Nicht geladen', body: `<ul>${fail.map((f) => `<li>${esc(f)}</li>`).join('')}</ul>` });
          App.render(true);
        };
      })();
      const byL = App.listSort.isLevel(sortK) ? App.levelGroups(items) : new Map();
      if (!App.listSort.isLevel(sortK)) items.forEach((it) => { const k = (it.source || 'Eigene') + (it.lesson !== '' && it.lesson != null ? ' · Lektion ' + it.lesson : ''); if (!byL.has(k)) byL.set(k, []); byL.get(k).push(it); });
      // Legende rechts in der ersten Lektions-Überschrift – so nimmt sie den Markierungen keinen Platz weg
      const legend = `<span class="small muted kanji-legend">○ ungeprüft · <span style="color:var(--ai)">●</span> Lernschlange · <span style="color:var(--matcha)">●</span> kann ich · <span style="color:var(--shu)">授</span> im Unterricht</span>`;
      let html = '';
      byL.forEach((list, k) => { html += `<div class="group-head"><h2>${esc(k)}</h2><span class="badge">${list.length}</span><span class="line"></span>${html ? '' : legend}</div><div class="kanji-grid">${list.map(App.kanjiTile).join('')}</div>`; });
      body.querySelector('[data-grid]').innerHTML = html || '<div class="empty-state"><div class="big">漢</div><h3>Keine Kanji gefunden</h3></div>';
      const kf = body.querySelector('[data-kf]');
      App.bindLiveFilter(kf, '[data-kf]');
    }
  });

  // Lesung am Kanji: führt zu den gleich gelesenen Kanji, wenn es welche gibt
  const readingChip = (r, html) => { const href = App.kanjiReadingHref(r); return href ? `<a class="r" lang="ja" href="${href}" title="Gleich gelesene Kanji ansehen">${html}</a>` : `<span class="r" lang="ja">${html}</span>`; };
  App.route('/kanji/:char', (view, p) => {
    const ch = p.char;
    const it = App.kanjiByChar(ch) || App.item(ch);
    const sec = App.SECTIONS.kanji;
    if (!it) {
      view.innerHTML = `<div class="${sec.cls}"><div class="crumbs"><a href="#/kanji">Kanji</a></div><div class="card pad-lg"><div class="kanji-stage"><div data-anim></div><div><h2>${esc(ch)} ist noch nicht in deiner Sammlung</h2><p class="muted">Du kannst es trotzdem üben – oder als Eintrag speichern.</p><button class="btn btn-sec" data-add-k>${icon('plus')} Als Kanji speichern</button></div></div><div data-etym></div><div class="section-title">Schreiben üben</div><div data-pad></div></div></div>`;
      App.stroke.animator(view.querySelector('[data-anim]'), ch);
      App.stroke.pad(view.querySelector('[data-pad]'), ch);
      App.etymMount(view.querySelector('[data-etym]'), ch);
      view.querySelector('[data-add-k]').onclick = () => App.editItem({ type: 'kanji', defaults: { char: ch } });
      return;
    }
    const list = App.itemsOf('kanji').sort((a, b) => (+a.lesson || 99) - (+b.lesson || 99) || App.ord(a) - App.ord(b));
    const kDe = (x) => esc(String(x.de || '').split(/[,;]/)[0].trim());
    // Beispielwort → eigene Vokabel mit derselben Schreibung (bei mehreren: gleiche Lesung zuerst), sonst null
    const hira = (t) => String(t || '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
    const vocab = App.itemsOf('vocab');
    const wordEntry = (w) => {
      const sp = JP.plain(w.jp), rd = hira(JP.kana(w.jp));
      const hits = vocab.filter((x) => x.kanji === sp);
      return hits.find((x) => hira(x.kana) === rd) || hits[0] || null;
    };
    const hopNav = App.detailHop(it, list, (x) => (x.lesson ?? '') === '' ? 'ohne Lektion' : 'Lektion ' + x.lesson, (x) => `<span lang="ja">${esc(x.char)}</span>${x.de ? ' ' + kDe(x) : ''}`, 'Kanji');
    const media = App.filesFor({ itemId: it.id }).filter((f) => ['image', 'video'].includes(App.fileKind(f)));
    view.innerHTML = `<div class="${sec.cls}"><div class="row between detail-nav">${App.crumbs(sec, it)}${hopNav}</div>
      <div class="split"><div>
        <div class="card pad-lg"><div class="kanji-stage"><div data-anim></div>
          <div class="stack"><div class="row between" style="align-items:flex-start"><div><div class="de-big" style="font-size:26px">${App.meaningHtml(it)}</div>
            <div class="row" style="margin-top:6px">${App.levelBadge(it)}${App.srcBadge(it)}<span class="badge">${esc(it.strokes || '?')} Striche</span></div></div>
            <div class="row">${`<button class="icon-btn ${it.star ? 'active' : ''}" data-star="${it.id}">${icon(it.star ? 'starFill' : 'star')}</button><button class="btn btn-sm" data-edit="${it.id}">${icon('edit')} Bearbeiten</button>`}</div></div>
          <div class="stack" style="gap:8px">
            <div class="row" style="align-items:center"><span class="small muted" style="min-width:70px">Lesen</span><div class="seg" data-vst>${App.statusChoices(it).map(([k, s]) => `<button class="${App.vocabStatus(it.id) === k ? 'on' : ''}" data-v="${k}" style="color:${s.color}">${s.dot} ${s.label}</button>`).join('')}</div>${it._wk ? '<span class="small muted">lernst du bei WaniKani – hier nur Schreiben</span>' : '<span class="small muted" data-rnote></span>'}</div>
            <div class="row" style="align-items:center"><span class="small muted" style="min-width:70px">Schreiben</span><span data-wst></span></div>
            ${App.marksChips(it)}</div>
          <div class="readings">
            ${(it.on || []).length ? `<div class="r-line"><span class="lab">On</span>${it.on.map((r) => readingChip(r, esc(r))).join('')}</div>` : ''}
            ${(it.kun || []).length ? `<div class="r-line"><span class="lab">Kun</span>${it.kun.map((r) => { const [stem, oku] = App.kanjiLogic.kunParts(r); return readingChip(r, `${esc(stem)}${oku ? `<span class="oku">(${esc(oku)})</span>` : ''}`); }).join('')}</div>` : ''}
          </div>
          ${it.mnemonic ? `<div class="pitfall" style="background:var(--murasaki-soft);border-color:var(--murasaki)">💡 ${JP.ruby(it.mnemonic)}</div>` : ''}
          </div></div></div>
        <div data-etym></div>
        ${(it.words || []).length ? `<div class="section-title">Wörter</div><div class="grid cols-3">${it.words.map((w) => { const v = wordEntry(w), inner = `<div lang="ja" style="font-size:22px">${JP.ruby(w.jp)}</div><div class="muted">${App.meaningHtml(w)}</div>`; return `<div class="card row between kw-card${v ? ' kw-link' : ''}" style="padding:12px 16px">${v ? `<a class="kw-go" href="${App.link(v)}" title="Vokabel öffnen">${inner}</a>` : `<div>${inner}</div>`}${App.speakBtn(w.jp)}</div>`; }).join('')}</div>` : ''}
        <div class="section-title">Schreiben üben</div><div data-pad></div>
        <div class="section-title">Eigene Strichfolge-Videos & GIFs</div>
        <div class="row" style="margin-bottom:10px"><button class="btn btn-sm" data-add-media>${icon('upload')} GIF / Video hinzufügen</button><span class="small muted">z. B. aus WaniKani, Jisho oder selbst aufgenommen</span></div>
        <div class="grid cols-3" data-media></div>
        ${it.notes ? `<div class="section-title">Notizen</div><div class="card prose">${JP.md(it.notes)}</div>` : ''}
      </div>${App.sideAside(App.relatedHtml(it))}</div></div>`;
    App.stroke.animator(view.querySelector('[data-anim]'), it.char);
    App.stroke.pad(view.querySelector('[data-pad]'), it.char);
    App.etymMount(view.querySelector('[data-etym]'), it.char);
    // Schreib-Stand: eigener Lernstand, entsteht unter „Kanji schreiben“
    const wst = () => {
      const W = App.writeLogic, ws = App.srsOf(W.id(it.id));
      const why = ws ? '' : App.writeWhy(it), wi = App.wk.info(it.char);
      const st = W.STATUS[why ? 'locked' : W.status(S.srs, it.id)];
      view.querySelector('[data-wst]').innerHTML = `<span class="badge vst" style="color:${st.color}">${st.dot} ${st.label}</span> <span class="small muted">${W.isMarkedKnown(S.srs, it.id) ? 'als gelernt eingestuft – wird nicht mehr abgefragt' : W.isKnown(ws) ? 'gelernt – wird nicht mehr abgefragt' : ws ? `nächste Wiederholung ${App.fmtDate(ws.due)}` : why || 'kommt mit „Neue schreiben“ dran'}</span>${wi ? ` <span class="small muted">· WaniKani Level ${wi.level}, ${esc(wi.name)}</span>` : ''}${ws ? ' <button class="btn btn-sm btn-ghost" data-wreset title="Schreib-Stand löschen – das Kanji kommt wieder neu in die Schreib-Runde">zurücksetzen</button>' : ''}`;
      const rs = view.querySelector('[data-wreset]');
      if (rs) rs.onclick = async () => { const snap = App.srsSnap([App.writeLogic.id(it.id)]); await App.resetWrite(it.id); wst(); App.undoToast('Schreib-Stand zurückgesetzt', snap, () => App.render(true)); };
    };
    wst();
    // Lesen: wann das Kanji wieder drankommt (wie bei Vokabeln)
    const rnote = () => {
      const el = view.querySelector('[data-rnote]'); if (!el) return;
      const s = S.srs.get(it.id);
      el.textContent = App.writeLogic.inQueue(s) ? App.srsNote(s) : App.vocabStatus(it.id) === 'known' ? '' : 'einstufen oder „neue lernen“ holt es in die Lernschlange';
    };
    rnote();
    view.querySelector('[data-vst]').onclick = async (e) => {
      const b = e.target.closest('[data-v]'); if (!b || App.statusIs(it, b.dataset.v)) return;
      const snap = App.srsSnap([it.id]);
      await App.setCheck(it.id, b.dataset.v);
      wst(); rnote();
      view.querySelectorAll('[data-vst] [data-v]').forEach((x) => x.classList.toggle('on', x === b));
      App.undoToast('Lernstand: ' + App.STATUS[b.dataset.v].label, snap, () => App.render(true));
    };
    view.querySelector('[data-add-media]').onclick = () => App.uploadDialog({ itemId: it.id, section: 'kanji', source: it.source, lesson: it.lesson, accept: 'image/*,video/*', title: 'Strichfolge-GIF oder Video hinzufügen' });
    const mh = view.querySelector('[data-media]');
    (async () => {
      for (const f of media) {
        const u = URL.createObjectURL(await App.fileBlob(f.id));
        App.onLeave(() => URL.revokeObjectURL(u));
        const k = App.fileKind(f);
        mh.insertAdjacentHTML('beforeend', `<div class="card" style="padding:8px">${k === 'video' ? `<video src="${u}" controls loop muted playsinline style="width:100%;border-radius:10px"></video>` : `<img src="${u}" style="width:100%;border-radius:10px;background:#fff">`}
          <div class="row between small"><span class="muted">${esc(f.name)}</span><button class="icon-btn sm" data-open-file="${f.id}">${icon('edit')}</button></div></div>`);
      }
    })();
  });

  // =========================================================
  // Bibliothek
  // =========================================================
  const KIND_LABEL = { pdf: 'PDF', image: 'Bilder', slides: 'Präsentationen', notebook: 'Notizblätter', video: 'Videos', audio: 'Audio', doc: 'Dokumente', deck: 'Anki/Tabellen', other: 'Sonstige' };
  const SEC_LABEL = { library: 'Allgemein', grammar: 'Grammatik', vocab: 'Vokabeln', kanji: 'Kanji', phrase: 'Ausdrücke', session: 'Unterricht', apply: 'Anwenden', exercise: 'Buchaufgaben' };
  // Auswahl-Modus: mehrere Dateien markieren und zusammen löschen. null = aus, sonst die markierten Datei-IDs
  let pick = null;
  App.onChange((w) => { if (w === 'route' && pick && App.parseHash().path !== '/bibliothek') pick = null; });
  const pickCard = (f) => App.fileCard(f).replace(`class="file-card" data-open-file="${f.id}"`,
    `class="file-card${pick.has(f.id) ? ' picked' : ''}" data-pick="${f.id}" role="checkbox" aria-checked="${pick.has(f.id)}" tabindex="0"`)
    .replace('<div class="thumb">', `<div class="thumb"><span class="pick-box">${icon('check')}</span>`);
  // Sortierung (pro Gerät) und Ordner (settings.libFolders, Datei merkt sich f.folder) – Logik in js/library-logic.js
  const LL = App.libraryLogic;
  const libFolders = () => S.settings.libFolders || [];
  const SORT_KEY = 'nt-libSort';
  const libSort = () => { try { return LL.sortKey(localStorage.getItem(SORT_KEY)); } catch (e) { return 'own'; } };
  // Regal „Notizbücher | Ordner“ eingeklappt? Gemerkt pro Gerät
  const SHELF_KEY = 'libShelfClosed';
  const shelfClosed = () => App.lsGet(SHELF_KEY) === '1';
  App.moveToFolder = async (ids, folderId) => {
    const fs = ids.map((id) => S.files.get(id)).filter(Boolean);
    if (!fs.length) return;
    fs.forEach((f) => { if (folderId) f.folder = folderId; else delete f.folder; });
    await App.db.putMany('files', fs);
    const fo = libFolders().find((x) => x.id === folderId);
    App.toast((fs.length === 1 ? '1 Datei' : fs.length + ' Dateien') + (fo ? ` in „${fo.name}“ verschoben` : ' aus dem Ordner genommen'));
    App.emit('files');
  };
  const newFolder = async () => {
    const r = await App.ask('Neuer Ordner', [{ label: 'Name', placeholder: 'z. B. Hausaufgaben' }]);
    const id = App.uid('o');
    const next = r && LL.addFolder(libFolders(), r[0], id);
    if (!next) return null;
    await App.saveSettings({ libFolders: next }, { silent: true });
    return id;
  };
  // „In Ordner“ beim Auswählen: Ordner antippen, „Kein Ordner“ oder neuen Ordner anlegen → Ordner-ID ('' = keiner), undefined = abgebrochen
  const folderChooser = () => new Promise((res) => {
    const fl = LL.byFolderName(libFolders());
    let done = false;
    const md = App.modal({
      title: 'In welchen Ordner?',
      body: `<div class="folder-choose">${fl.map((x) => `<button class="btn" data-fo="${x.id}">${icon('folder')} ${esc(x.name)}</button>`).join('')}
        <button class="btn" data-fo="">Kein Ordner</button><button class="btn btn-sec" data-fo-new>${icon('plus')} Neuer Ordner</button></div>`,
      foot: '<button class="btn" data-no>Abbrechen</button>',
      onClose: () => { if (!done) res(undefined); },
    });
    const pickIt = (v) => { done = true; res(v); md.close(); };
    md.el.querySelectorAll('[data-fo]').forEach((b) => { b.onclick = () => pickIt(b.dataset.fo); });
    md.el.querySelector('[data-fo-new]').onclick = async () => { done = true; md.close(); res((await newFolder()) || undefined); };
    md.el.querySelector('[data-no]').onclick = () => md.close();
  });
  const folderRow = (all, fl) => {
    const n = LL.counts(all, fl);
    return `<h3 class="heft-head">Ordner</h3><div class="folder-row">${LL.byFolderName(fl).map((x) => `<a class="folder-card" href="#/bibliothek?folder=${x.id}" data-folder-drop="${x.id}">${icon('folder')}<span><b>${esc(x.name)}</b><small>${n[x.id] === 1 ? '1 Datei' : n[x.id] + ' Dateien'}</small></span></a>`).join('')}
      <button type="button" class="heft-card heft-new" data-folder-new title="Neuer Ordner">${icon('plus')} Neu</button></div>`;
  };
  // Karte mit Ordner-Abzeichen – nur bei Filtern, wo Dateien aus Ordnern mitten in der Liste stehen
  const withFolderBadge = (html, f, fl) => {
    const fo = fl.find((x) => x.id === LL.folderOf(f, fl));
    return fo ? html.replace('<div class="row" style="gap:4px">', `<div class="row" style="gap:4px"><span class="badge folder-badge" title="Ordner">${icon('folder')} ${esc(fo.name)}</span>`) : html;
  };
  App.route('/bibliothek', (view, p, q) => {
    const sec = App.SECTIONS.library;
    // Versuche zu Buchaufgaben stehen bei ihrer Aufgabe (Kategorie „Buchaufgaben“), nicht als einzelne Dateien in der Liste
    // Kapitel eigener Notizbücher stehen im Heft (heft.js), nicht als einzelne Dateien
    const all = Array.from(S.files.values()).filter((f) => !f.exerciseId && !f.wbId && !f.bookId);
    const exMode = q.sec === 'exercise';
    let files = all;
    if (q.src) files = files.filter((f) => App.srcMatch(f, q.src));
    if (q.sec) files = files.filter((f) => f.section === q.sec);
    if (q.kind) files = files.filter((f) => App.fileKind(f) === q.kind);
    if (q.l) files = files.filter((f) => String(f.lesson) === q.l);
    const fl = libFolders();
    const folder = exMode ? null : fl.find((x) => x.id === q.folder) || null;
    const filtered = !!(q.src || q.sec || q.kind || q.l);
    const sort = libSort();
    files = LL.sort(LL.visible(files, { folder: folder ? folder.id : '', filtered, folders: fl }), sort, { own: App.byFileOrder, sources: App.sources().map((s) => s.name) });
    const card = (f) => (filtered && !folder ? withFolderBadge(App.fileCard(f), f, fl) : App.fileCard(f));
    if (exMode || !files.length) pick = null;
    // nur Sichtbares bleibt markiert (Filter gewechselt, Datei inzwischen gelöscht)
    if (pick) pick = new Set(files.filter((f) => pick.has(f.id)).map((f) => f.id));
    const kinds = Array.from(new Set(all.map(App.fileKind)));
    const secs = Array.from(new Set(all.map((f) => f.section)));
    if (App.exercises.inLibrary()) secs.push('exercise');
    // Aufbau: Kopf (Neues hereinbringen) · Regal (Notizbücher | Ordner) bzw. Ordner-Kopf · Dateien (Filter, Sortieren, Auswählen) · Ablage-Zeile · Karten
    const shelf = !exMode && !filtered && !folder && !pick;
    view.innerHTML = `<div class="${sec.cls}">${App.pageHead(sec, 'Deine Materialien aus Kurs und Buch: Buchseiten, Folien, Hausaufgaben und Notizblätter.',
      `${App.exercises.inLibrary() ? `<a class="btn ${exMode ? 'btn-sec' : ''}" href="${exMode ? '#/bibliothek' : App.exercises.libHref()}">${icon('practice')} Buchaufgaben</a>` : ''}<button class="btn" data-nb>${icon('notebook')} Notizblatt</button><button class="btn btn-sec" data-upload="library">${icon('upload')} Hochladen</button>`)}
      ${!shelf ? '' : shelfClosed() ? `<div class="lib-shelf-closed"><button type="button" class="fold-btn" data-shelf-fold aria-expanded="false" title="Notizbücher und Ordner ausklappen"><span class="chev"></span><b>Notizbücher und Ordner</b><span class="fold-sum">· ${LL.shelfSummary(App.itemsOf('notebook').length, fl.length)}</span></button></div>`
    : `<div class="lib-shelf"><section>${App.heftRow()}</section><section>${folderRow(all, fl)}</section><button type="button" class="fold-btn shelf-fold" data-shelf-fold aria-expanded="true" title="Notizbücher und Ordner einklappen"><span class="chev"></span>Einklappen</button></div>`}
      ${folder ? `<div class="folder-crumb"><a class="btn btn-sm" href="#/bibliothek" data-folder-drop="">← Alle Dateien</a><h3>${icon('folder')} ${esc(folder.name)}</h3><span class="grow"></span><button class="btn btn-sm" data-folder-ren>${icon('edit')} Umbenennen</button><button class="btn btn-sm" data-folder-del>${icon('trash')} Ordner löschen</button></div>` : ''}
      <div class="lib-files-head"><h3>${exMode ? 'Buchaufgaben' : 'Dateien'}</h3><span class="grow"></span>${!exMode && files.length && !pick ? `<button class="btn btn-sm" data-pick-on>${icon('check')} Auswählen</button>` : ''}</div>
      <div class="toolbar lib-toolbar"><div class="filter-row">
        ${App.sourceSelect(all, q.src)}<select class="input" data-q-select="sec"><option value="">Alle Bereiche</option>${secs.map((s) => `<option value="${s}" ${q.sec === s ? 'selected' : ''}>${SEC_LABEL[s] || s}</option>`).join('')}</select>
        ${exMode ? '' : `<select class="input" data-q-select="kind"><option value="">Alle Dateitypen</option>${kinds.map((k) => `<option value="${k}" ${q.kind === k ? 'selected' : ''}>${KIND_LABEL[k]}</option>`).join('')}</select>
        ${App.lessonSelect(all, q.l)}
        <select class="input lib-sort" data-lib-sort title="Sortieren" aria-label="Sortieren">${LL.SORTS.map((o) => `<option value="${o.key}" ${sort === o.key ? 'selected' : ''}>${o.label}</option>`).join('')}</select>`}</div></div>
      ${pick ? `<div class="pick-bar"><b data-pick-count></b><button class="btn btn-sm" data-pick-all></button><span class="grow"></span><button class="btn btn-sm" data-pick-move>${icon('folder')} In Ordner</button><button class="btn btn-sm btn-danger" data-pick-del>${icon('trash')} Löschen</button><button class="btn btn-sm btn-sec" data-pick-off>Fertig</button></div>` : ''}
      <div class="dropzone dropzone-slim" data-drop${exMode || pick ? ' hidden' : ''}>${icon('upload')} <b>Dateien hierher ziehen</b> oder tippen – PDF, Fotos, PowerPoint, Videos …</div>
      <div>${exMode ? App.exercises.libraryHtml(q) : files.length ? (pick ? `<div class="file-grid picking" data-fixed>${files.map(pickCard).join('')}</div>` : `<div class="file-grid"${sort === 'own' ? '' : ' data-nosort'}>${files.map(card).join('')}</div>`) : folder ? `<div class="empty-state"><div class="big">${icon('folder')}</div><h3>Der Ordner ist leer</h3><p>Zieh Dateien auf den Ordner oder nimm „Auswählen“ → „In Ordner“.</p></div>` : `<div class="empty-state"><div class="big">資</div><h3>Noch keine Dateien</h3><p>Lade deine Genki-Seiten, Marugoto-PDFs, PowerPoints aus dem VHS-Kurs oder Hausaufgaben hoch.</p></div>`}</div></div>`;
    App.hydrateThumbs(view);
    App.exercises.hydrate(view);
    view.querySelector('[data-nb]').onclick = () => App.newNotebook(folder ? { section: 'library', folder: folder.id } : { section: 'library' });
    view.querySelectorAll('[data-heft-new]').forEach((b) => { b.onclick = () => App.newHeft(); });
    const sf = view.querySelector('[data-shelf-fold]');
    if (sf) sf.onclick = () => { App.lsSet(SHELF_KEY, shelfClosed() ? '0' : '1'); App.render(true); };
    const so = view.querySelector('[data-lib-sort]');
    if (so) so.onchange = () => { try { localStorage.setItem(SORT_KEY, so.value); } catch (e) { /* ohne Speicher gilt die Wahl nur bis zum Neuladen */ } App.render(true); };
    view.querySelectorAll('[data-folder-new]').forEach((b) => { b.onclick = async () => { if (await newFolder()) App.render(true); }; });
    if (folder) {
      view.querySelector('[data-folder-ren]').onclick = async () => {
        const r = await App.ask('Ordner umbenennen', [{ label: 'Name', value: folder.name }]);
        const next = r && LL.renameFolder(libFolders(), folder.id, r[0]);
        if (next) { await App.saveSettings({ libFolders: next }, { silent: true }); App.render(true); }
      };
      view.querySelector('[data-folder-del]').onclick = async () => {
        if (!(await App.confirm(`Ordner „${folder.name}“ löschen? Die Dateien darin bleiben in der Bibliothek.`, { ok: 'Ordner löschen' }))) return;
        const inside = Array.from(S.files.values()).filter((f) => f.folder === folder.id);
        inside.forEach((f) => { delete f.folder; });
        if (inside.length) await App.db.putMany('files', inside);
        await App.saveSettings({ libFolders: LL.removeFolder(libFolders(), folder.id) }, { silent: true });
        App.toast('Ordner gelöscht');
        App.go('#/bibliothek');
      };
    }
    const on = view.querySelector('[data-pick-on]');
    if (on) on.onclick = () => { pick = new Set(); App.render(true); };
    if (pick) {
      const bar = view.querySelector('.pick-bar'), grid = view.querySelector('.file-grid');
      const sync = () => {
        bar.querySelector('[data-pick-count]').textContent = pick.size + ' ausgewählt';
        bar.querySelector('[data-pick-all]').textContent = pick.size === files.length ? 'Keine auswählen' : 'Alle auswählen';
        bar.querySelector('[data-pick-del]').disabled = !pick.size;
        bar.querySelector('[data-pick-move]').disabled = !pick.size;
        grid.querySelectorAll('[data-pick]').forEach((c) => { const y = pick.has(c.dataset.pick); c.classList.toggle('picked', y); c.setAttribute('aria-checked', y); });
      };
      const toggle = (c) => { const id = c.dataset.pick; if (!pick.delete(id)) pick.add(id); sync(); };
      grid.onclick = (e) => { const c = e.target.closest('[data-pick]'); if (c) toggle(c); };
      grid.onkeydown = (e) => { const c = e.target.closest('[data-pick]'); if (c && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); toggle(c); } };
      bar.querySelector('[data-pick-all]').onclick = () => { pick = new Set(pick.size === files.length ? [] : files.map((f) => f.id)); sync(); };
      bar.querySelector('[data-pick-off]').onclick = () => { pick = null; App.render(true); };
      bar.querySelector('[data-pick-move]').onclick = async () => {
        const to = await folderChooser();
        if (to === undefined) return;
        const ids = Array.from(pick);
        pick = null;
        await App.moveToFolder(ids, to);
        App.render(true);
      };
      bar.querySelector('[data-pick-del]').onclick = async () => {
        const ids = Array.from(pick), n = ids.length;
        const one = n === 1 ? S.files.get(ids[0]) : null;
        if (!(await App.confirm(`${one ? `„${one.name}“` : n + ' Dateien'} endgültig löschen? Auch alles, was du darauf geschrieben hast.`))) return;
        pick = null;
        await App.deleteFiles(ids);
        App.toast(n === 1 ? 'Datei gelöscht' : n + ' Dateien gelöscht');
        App.render(true);
      };
      sync();
    }
    const dz = view.querySelector('[data-drop]');
    dz.onclick = () => App.uploadDialog({ source: App.oneSrc(q.src), section: q.sec || 'library', folder: folder ? folder.id : '' });
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('over'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('over'));
    dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('over'); App.uploadDialog({ files: Array.from(e.dataTransfer.files), source: App.oneSrc(q.src), section: q.sec || 'library', folder: folder ? folder.id : '' }); });
  });

  // =========================================================
  // Einstellungen, Export & Import
  // =========================================================
  const blobToB64 = (blob) => new Promise((res) => { const r = new FileReader(); r.onload = () => res(r.result); r.readAsDataURL(blob); });
  const b64ToBlob = async (d) => (await fetch(d)).blob();
  // Lernstand, Einstellungen, Paket-Status und Löschlisten – gemeinsam für das Backup von Hand und die Ordner-Sicherung
  App.stateParts = async () => {
    // Paket-Status gehört zu den mitgesicherten Paket-Einträgen (nur Level-Pakete; Wörterbuch liegt nicht im Backup)
    const packs = {};
    Object.entries(await App.packs.state()).forEach(([id, m]) => { if (m && (App.packById(id) || {}).kind === 'level') packs[id] = m; });
    const list = async (key) => ((await App.db.get('meta', key)) || {}).value || [];
    return { srs: Array.from(S.srs.values()), settings: S.settings, packs, deletedPackItems: await list('deletedPackItems'), deletedSeeds: await list('deletedSeeds'), exams: ((await App.db.get('meta', 'exams')) || {}).value || null, sudoku: ((await App.db.get('meta', 'sudoku')) || {}).value || null };
  };
  // Backup bzw. Teilen-Paket als Datei bauen → { blob, name }
  App.buildExport = async ({ withFiles = true, share = false, sections = null, sources = null } = {}) => {
    let items = Array.from(S.items.values()).filter((i) => !i._seed || i._edited || (!share && (S.srs.has(i.id) || S.srs.has('w:' + i.id) || i.star || i._kept || App.hasWildExamples(i))));
    if (share) {
      // unberührte Paket-Einträge nicht teilen – Freunde schalten das Paket selbst frei
      // ebenso unbearbeitete, aus WaniKani angelegte Kanji (Inhalte stammen von dort)
      items = Array.from(S.items.values()).filter((i) => (!i._seed || i._edited) && !(i._pack && !i._edited) && !(i._wk && !i._edited));
      if (sections) {
        // „Anwenden“ steht als ein Chip für die drei zugrunde liegenden Typen
        if (sections.includes('apply')) sections = sections.concat(App.APPLY_TYPES);
        items = items.filter((i) => sections.includes(i.type));
      }
      if (sources) items = items.filter((i) => !i.source || sources.includes(i.source));
    }
    const data = { app: 'nihongo-techo', version: 1, exported: new Date().toISOString(), share, items: items.map((i) => { const c = Object.assign({}, i); delete c._st; return c; }) };
    if (share) data.sources = S.settings.sources.filter((s) => items.some((i) => i.source === s.name));
    if (!share) {
      const p = await App.stateParts();
      data.srs = p.srs; data.settings = p.settings; data.ink = await App.db.all('ink');
      data.packs = p.packs;
      data.deletedPackItems = p.deletedPackItems; data.deletedSeeds = p.deletedSeeds;
      if (p.exams) data.exams = p.exams;
      if (p.sudoku) data.sudoku = p.sudoku;
    }
    if (withFiles) {
      data.files = [];
      // Buchseiten aus dem Buchaufgaben-Paket verlassen die App nie – auf dem Zielgerät legt das Paket sie selbst wieder an
      let fl = Array.from(S.files.values()).filter((f) => !f.packFile);
      // eigene Versuche zu Buchaufgaben (Handschrift) werden nicht geteilt – im Komplett-Backup bleiben sie
      if (share) fl = fl.filter((f) => !f.exerciseId && !f.wbId);
      if (share && sections) fl = fl.filter((f) => sections.includes(f.section === 'library' ? 'library' : f.section) || sections.includes('library'));
      if (share && sources) fl = fl.filter((f) => !f.source || sources.includes(f.source));
      for (const f of fl) { const b = await App.fileBlob(f.id); data.files.push({ meta: f, data: b ? await blobToB64(b) : null }); }
      if (share) data.ink = (await App.db.all('ink')).filter((k) => data.files.some((x) => x.meta.id === k.fileId));
    }
    const name = `nihongo-techo-${share ? 'paket' : 'backup'}-${App.today()}.json`;
    return { blob: new Blob([JSON.stringify(data)], { type: 'application/json' }), name };
  };
  App.exportData = async (opts) => {
    const { blob, name } = await App.buildExport(opts);
    App.downloadBlob(blob, name);
    App.toast('Export erstellt: ' + name);
  };
  App.importData = async (file) => {
    const data = JSON.parse(await file.text());
    if (!data || data.app !== 'nihongo-techo') throw new Error('Das ist keine Nihongo-Techō-Datei.');
    // Form prüfen, bevor etwas geschrieben wird (Vollbackup, Light-Backup und Teilen-Paket haben dieselbe Grundform)
    if (!App.paketLogic.backupShape(data)) throw Object.assign(new Error('Die Backup-Datei ist beschädigt.'), { code: 'IMPORT_FORM' });
    // Backup (kein Teilen-Paket): ersetzt alles auf diesem Gerät – vorher fragen, außer hier ist noch nichts Eigenes
    if (!data.share) return replaceFromBackup(data);
    let n = 0, nf = 0;
    // Teilen-Paket: Wörter, die es hier schon gibt, nicht doppelt anlegen
    const skip = data.share ? App.paketLogic.shareSkip(Array.from(S.items.values()), data.items, App.autofillLogic.dupes) : new Set();
    // Teilen-Paket: Verben bekommen Partikel-Muster und Verbklasse wie selbst angelegte (eine Sicherung bleibt, wie sie ist)
    if (data.share && App.verbFillMany) await App.verbFillMany((data.items || []).filter((it) => !skip.has(it.id)));
    for (const it of data.items || []) {
      if (skip.has(it.id)) continue;
      const cur = S.items.get(it.id);
      if (!cur || (it.updated || 0) >= (cur.updated || 0)) {
        // JLPT-Niveau wie beim Speichern bestimmen (Import schreibt direkt, ohne saveItem)
        if ((it.type === 'vocab' || it.type === 'kanji') && !it.levelManual) it.level = App.levelFor(it);
        S.items.set(it.id, it); await App.db.put('items', it); n++;
      }
    }
    for (const x of data.files || []) {
      // Versuche zu Buchaufgaben haben keinen eigenen Blob (das Bild kommt aus dem Buchaufgaben-Paket)
      if (S.files.has(x.meta.id) || (!x.data && !x.meta.exerciseId && !x.meta.wbId)) continue;
      if (x.data) await App.db.put('blobs', { id: x.meta.id, blob: await b64ToBlob(x.data) });
      await App.db.put('files', x.meta); S.files.set(x.meta.id, x.meta); nf++;
    }
    for (const k of data.ink || []) { await App.db.put('ink', k); if (App.inkImages.hasInk(k)) S.inkCount.set(k.fileId, (S.inkCount.get(k.fileId) || 0) + 1); }
    // Teilen-Paket bringt seine Quellen (Name + Farbe) mit; vorhandene bleiben unverändert
    if (Array.isArray(data.sources)) {
      const keep = S.settings.sources;
      const neu = data.sources.filter((s) => s && typeof s.name === 'string' && s.name && !keep.some((k) => k.name === s.name));
      if (neu.length) { neu.forEach((s) => keep.push({ name: s.name, color: /^#[0-9a-f]{6}$/i.test(s.color) ? s.color : '#7d7f89' })); await App.saveSettings({ sources: keep }); }
    }
    App.emit('items');
    return { n, nf, skipped: skip.size };
  };
  // Backup einspielen = ersetzen, genau wie „Aus Ordner wiederherstellen“ (Logik: App.paketLogic.replaceOps).
  // → { cancelled: true } oder { replaced: true, n, nf }; danach lädt die App neu.
  const replaceFromBackup = async (data) => {
    const nf = Array.isArray(data.files) ? data.files.length : 0;
    if (App.backup && App.backup.isEmptyLocal && !App.backup.isEmptyLocal()) {
      const d = data.exported ? new Date(data.exported) : null;
      const vom = d && !isNaN(d) ? `Das Backup vom ${d.toLocaleDateString('de-DE')}, ${d.toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' })} Uhr` : 'Das Backup';
      const what = Array.isArray(data.files)
        ? 'Einträge, Lernstand mit Lernschlange, Einstellungen, Dateien und Stiftnotizen.'
        : 'Einträge, Lernstand mit Lernschlange und Einstellungen. Dateien und Stiftnotizen hier bleiben, denn das Backup ist „Ohne Dateien“.';
      const ok = await App.confirm(`${vom} ersetzt alles auf diesem Gerät: ${what} Was du hier seitdem geändert hast, ist danach weg. Es wird nichts zusammengeführt.`,
        { ok: 'Ersetzen', title: 'Backup einspielen?' });
      if (!ok) return { cancelled: true };
    }
    const blobs = [];
    for (const x of data.files || []) if (x.data) blobs.push({ id: x.meta.id, blob: await b64ToBlob(x.data) });
    const local = {
      packs: ((await App.db.get('meta', 'packs')) || {}).value || {},
      files: Array.from(S.files.values()),
      inkRows: (await App.db.all('ink')).map((r) => ({ key: r.key, fileId: r.fileId })),
      blobIds: Array.from(S.files.keys()),
      isLevel: (id) => (App.packById(id) || {}).kind === 'level',
    };
    await App.db.replace(App.paketLogic.replaceOps(data, local, blobs));
    try { sessionStorage.setItem('nt-import-done', '1'); } catch (e) { /* egal */ }
    location.reload();
    return { replaced: true, n: data.items.length, nf };
  };

  // Seite „Pakete“, Abschnitt WaniKani: Verbindung und Kanji-Level einzeln freischalten.
  const wkCard = () => {
    const wk = App.wk, K = App.wkLogic, con = wk.connected(), on = wk.levels();
    const ids = new Map(App.itemsOf('kanji').map((k) => [k.char, k.id]));
    const rows = !con ? '' : Array.from({ length: (wk.state.user || {}).level || 0 }, (_, i) => i + 1).map((l) => {
      const c = K.levelStats(wk.state, l, (ch) => ids.has(ch), (ch) => S.srs.has('w:' + ids.get(ch)));
      const isOn = on.includes(l);
      return `<label class="row wk-level"><input type="checkbox" data-wk-level="${l}" ${isOn ? 'checked' : ''}><b>Level ${l}</b><span class="small muted grow">${c.total} Kanji · ${c.ready} ab Master</span><span class="small muted">${isOn ? c.written + ' geschrieben' : c.fresh ? c.fresh + ' neu in der App' : ''}</span></label>`;
    }).join('');
    return `<div class="card" data-wk-card><h3>WaniKani · Kanji schreiben ${con ? `<span class="badge" style="color:var(--matcha)">● Verbunden · Level ${wk.state.user.level}</span>` : ''}</h3>
      ${con ? `<p class="muted small" style="margin:0 0 8px">${esc(wk.state.user.username || '')} · zuletzt abgeglichen: ${new Date(wk.state.syncedAt).toLocaleString('de-DE', { dateStyle: 'medium', timeStyle: 'short' })}. Zum Schreiben kommen Kanji ab Stufe Master aus den Leveln, die du hier einschaltest.</p>
        <div class="row"><button class="btn btn-sm" data-wk-sync>Abgleichen</button><button class="btn btn-sm btn-ghost" data-wk-off>Verbindung trennen</button></div>
        <p class="small" data-wk-msg style="margin:6px 0 0;color:var(--shu)"></p>
        <div class="wk-levels">${rows}</div>`
    : `<p class="muted small" style="margin:0 0 8px">Lernst du Kanji bei WaniKani lesen? Dann kannst du sie hier Level für Level schreiben üben. Erstelle bei WaniKani unter <a href="https://www.wanikani.com/settings/personal_access_tokens" target="_blank" rel="noopener">Settings → API Tokens</a> einen Schlüssel (Lesezugriff genügt) und trage ihn hier ein. Er bleibt auf diesem Gerät und kommt in kein Backup.</p>
        <div class="row"><input class="input grow" type="password" autocomplete="off" placeholder="WaniKani-Schlüssel" data-wk-token><button class="btn btn-sm btn-primary" data-wk-connect>Verbinden</button></div>
        <p class="small" data-wk-msg style="margin:6px 0 0;color:var(--shu)"></p>`}</div>`;
  };

  // Seite „Pakete“, Abschnitt WaniKani: Vokabel-Level einzeln freischalten – abgefragt wird nur Deutsch → Japanisch, ab Master
  const wkVocabCard = () => {
    const wk = App.wk, con = wk.connected(), on = wk.vLevels(), stats = con ? wk.vStats() : null;
    const rows = !con ? '' : Array.from({ length: wk.state.user.level }, (_, i) => i + 1).map((l) => {
      const c = stats(l), isOn = on.includes(l);
      return `<label class="row wk-level"><input type="checkbox" data-wkv-level="${l}" ${isOn ? 'checked' : ''}><b>Level ${l}</b><span class="small muted grow">${c.total} Vokabeln · ${c.ready} ab Master</span><span class="small muted">${isOn ? c.known + ' kann ich aktiv' : c.fresh ? c.fresh + ' neu in der App' : ''}</span></label>`;
    }).join('');
    return `<div class="card" data-wkv-card><h3>WaniKani-Vokabeln <small class="muted" style="font-weight:400">Deutsch → Japanisch</small></h3>
      <p class="muted small" style="margin:0 0 8px">Vokabeln, die du bei WaniKani lesen gelernt hast, hier aus dem Deutschen heraus üben. Aus einem freigeschalteten Level kommt jedes Wort dazu, sobald es bei WaniKani Master ist, mit einem einfachen Beispielsatz – Japanisch → Deutsch wird dafür nie gefragt. Wörter, die es in der App schon gibt (Genki, JLPT, eigene), bleiben, wo sie sind.</p>
      ${con ? `<p class="small" data-wkv-msg style="margin:0;color:var(--shu)">${wk.state.vSubjectsAt ? '' : 'Tippe in der Karte „WaniKani · Kanji schreiben“ einmal auf „Abgleichen“, damit die Vokabeln geholt werden.'}</p><div class="wk-levels">${rows}</div>`
    : '<p class="small" style="margin:0;color:var(--shu)">Erst in der Karte „WaniKani · Kanji schreiben“ verbinden.</p>'}</div>`;
  };

  // WaniKani-Abschnitt der Seite „Pakete“ (packs.js): die beiden Karten und ihre Knöpfe
  App.wkPack = {
    html: () => wkCard() + wkVocabCard(),
    onChange: async (e, view) => {
      const lv = e.target.closest('[data-wk-level]');
      if (lv) { await App.wk.setLevel(+lv.dataset.wkLevel, lv.checked); App.toast(`WaniKani Level ${lv.dataset.wkLevel} ${lv.checked ? 'freigeschaltet' : 'ausgeschaltet'}`); App.render(true); }
      const lvv = e.target.closest('[data-wkv-level]');
      if (lvv) {
        const msg = view.querySelector('[data-wkv-msg]'), n = +lvv.dataset.wkvLevel;
        view.querySelectorAll('[data-wkv-level]').forEach((x) => (x.disabled = true));
        try {
          await App.wk.setVocabLevel(n, lvv.checked, (frac) => { if (msg.isConnected) msg.textContent = `Wörterbuch wird installiert … ${Math.round(frac * 100)} %`; });
          App.toast(`WaniKani-Vokabeln Level ${n} ${lvv.checked ? 'freigeschaltet' : 'ausgeschaltet'}`);
        } catch (er) { console.error(er); App.toast('Das hat nicht geklappt: ' + er.message); }
        App.render(true);
      }
    },
    onClick: async (e, view) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.matches('[data-wk-connect], [data-wk-sync]')) {
        const msg = view.querySelector('[data-wk-msg]'), inp = view.querySelector('[data-wk-token]');
        if (inp && !inp.value.trim()) { msg.textContent = 'Trag zuerst deinen Schlüssel ein.'; return; }
        b.disabled = true; msg.textContent = 'Abgleich läuft …';
        try { await (inp ? App.wk.connect(inp.value) : App.wk.sync()); App.toast('WaniKani abgeglichen'); App.render(true); }
        catch (er) { b.disabled = false; msg.textContent = er.code ? er.message : App.wk.MSG.other; if (!er.code) console.error(er); }
      }
      if (b.matches('[data-wk-off]') && await App.confirm('WaniKani-Verbindung trennen? Der Schlüssel und die abgerufenen Daten werden von diesem Gerät gelöscht. Kanji und Vokabeln, die du schon übst, bleiben erhalten.', { ok: 'Trennen', title: 'Verbindung trennen' })) { await App.wk.disconnect(); App.toast('WaniKani getrennt'); App.render(true); }
    },
  };

  // Einstellungen > Lernen: woher neue Kanji zum Schreiben kommen (die WaniKani-Level selbst stehen unter Pakete)
  // Sprechtempo als Wort, damit man sieht, wo „normal“ liegt (1,0 = normales Tempo).
  const rateText = (r) => {
    const v = Math.round((+r || 0.9) * 10) / 10;
    const w = v <= 0.6 ? 'langsam' : v < 1 ? 'etwas langsamer' : v === 1 ? 'normal' : v <= 1.1 ? 'etwas schneller' : 'schnell';
    return `${w} (${v.toFixed(1).replace('.', ',')})`;
  };
  // Bausteine der Einstellungen: eine Zeile je Einstellung – Name links, Schalter rechts
  const setRow = (label, ctrl, hint = '', attrs = '') => `<div class="set-row" ${attrs}><div class="set-l">${label}${hint ? `<small>${hint}</small>` : ''}</div><div class="set-c">${ctrl}</div></div>`;
  const setSeg = (key, cur, opts) => `<div class="seg seg-sm">${opts.map(([k, l]) => `<button type="button" class="${cur === k ? 'on' : ''}" data-sv="${key}" data-v="${k}">${l}</button>`).join('')}</div>`;
  const setTgl = (key, on, onV, offV, label) => `<label class="tgl" title="${esc(label)}"><input type="checkbox" data-st="${key}" data-on="${onV}" data-off="${offV}" aria-label="${esc(label)}" ${on ? 'checked' : ''}><span></span></label>`;

  // Vorlese-Stimme: Auswahl pro Gerät (localStorage), „Automatisch“ nimmt die natürlichste (voice-logic.js)
  const voiceField = () => {
    if (!JP.canSpeak()) return '';
    const vs = JP.voices(), saved = App.lsGet('ttsVoice') || '', cur = JP.voice();
    const savedOk = vs.some((v) => v.voiceURI === saved);
    const weak = !vs.length || App.voiceLogic.score(vs[0]) <= 10;
    const tip = !vs.length ? 'Auf diesem Gerät ist keine japanische Stimme installiert (Windows: Einstellungen › Zeit & Sprache › Sprache › Japanisch hinzufügen).'
      : weak ? 'Natürlicher klingt es in Edge (Nanami) oder Chrome („Google 日本語“). iPad: Einstellungen › Bedienungshilfen › Gesprochene Inhalte › Stimmen › Japanisch.' : '';
    return setRow('Stimme', `<select class="input" data-voice ${vs.length ? '' : 'disabled'}><option value="" ${savedOk ? '' : 'selected'}>Automatisch${!savedOk && cur ? ' – ' + esc(App.voiceLogic.label(cur)) : ''}</option>${vs.map((v) => `<option value="${esc(v.voiceURI)}" ${savedOk && v.voiceURI === saved ? 'selected' : ''}>${esc(App.voiceLogic.label(v))}</option>`).join('')}</select>`, 'nur für dieses Gerät')
      + (tip ? `<p class="muted small set-note">${tip}</p>` : '');
  };

  // =========================================================
  // So läuft das Lernen – das Schaubild zum Lernweg (Einstellungen, Üben)
  // =========================================================
  App.route('/lernweg', (view) => {
    const box = (cls, title, sub) => `<div class="lw-box ${cls}"><b>${title}</b><small>${sub}</small></div>`;
    const arrow = (label = '') => `<div class="lw-arrow"><span>↓</span>${label ? `<small>${label}</small>` : ''}</div>`;
    const row = (cls, name, text) => `<div class="lw-rule ${cls}"><b>${name}</b><span>${text}</span></div>`;
    view.innerHTML = `<div class="sec-practice"><div class="crumbs">${App.backCrumb()} › So läuft das Lernen</div>
      <div class="page-head"><div class="titles"><h1>So läuft das Lernen <span class="jp-title">道</span></h1><p><b>Was in der Lernschlange ist, kommt von selbst wieder, bis du es kannst.</b> Hinein kommt es nur, wenn du es willst: selbst angelegt oder importiert, beim Einstufen, mit „Neue lernen“ oder per Tipp auf „Lernschlange“.</p></div></div>
      <div class="card pad-lg"><div class="lw">
        <div class="lw-col">${box('lw-src', 'Selbst angelegt oder importiert', 'das willst du lernen')}${arrow('direkt, heute dran')}</div>
        <div class="lw-col">${box('lw-src', 'Aus einem Paket', 'Genki, JLPT')}${arrow()}
          ${box('lw-wait', 'Ungeprüft', 'liegt hier, so lange du willst')}${arrow()}
          <div class="lw-pair">${box('lw-step', 'Einstufen', '„Kann ich“ → fertig<br>„Lernen“ → Lernschlange')}<span class="lw-or">oder</span>${box('lw-step', 'Neue lernen', `bis zu ${+S.settings.newPerDay || 15} am Tag als Karten,<br>beim ersten Mal auch „Kann ich schon“`)}</div>${arrow()}</div>
        <div class="lw-wide">${box('lw-queue', 'Lernschlange', 'kommt von selbst in „Jetzt wiederholen“ – „Nochmal“ lässt es hier')}${arrow('ab 2 Monaten Abstand')}
          ${box('lw-known', 'Kann ich', 'wird nicht mehr abgefragt')}</div></div>
        <div class="lw-legend small muted"><span><i class="lw-wait"></i> wartet auf dich</span><span><i class="lw-queue"></i> läuft von selbst</span><span><i class="lw-known"></i> geschafft</span></div></div>
      <div class="card"><h3>Was für welchen Bereich gilt</h3><div class="lw-rules">
        ${row('sec-vocab', 'Vokabeln und Ausdrücke', 'Beide gehen den Weg oben, zuerst Japanisch → Deutsch. Hat das Lesen eine Woche Abstand, kommt Deutsch → Japanisch von selbst dazu. „Kann ich“ heißt es erst, wenn beide Richtungen sitzen.')}
        ${row('sec-vocab', 'Importierte Listen', 'Kommen normalerweise gleich in die Lernschlange. Beim Importieren kannst du stattdessen „erst zum Einstufen“ wählen, dann warten sie unter „Ungeprüft“.')}
        ${row('sec-vocab', 'Einstufen', 'Sagst du beim Lesen „Kann ich“, wird das Wort dort nicht mehr abgefragt. Deutsch → Japanisch stufst du dafür eigens ein. Mit „Nur aufräumen“ sortierst du nur aus, was du kannst; in die Lernschlange kommt dabei nichts.')}
        ${row('sec-kanji', 'Kanji lesen', 'Derselbe Weg: Ungeprüfte holst du mit Einstufen oder „Neue lernen“. Setzt du ein Kanji selbst auf „Lernschlange“, ist es heute dran.')}
        ${row('sec-kanji', 'Kanji schreiben', 'Hat einen eigenen Lernstand. Frei wird ein Kanji, sobald du es lesen kannst („Kann ich“ oder einmal auf der Karte gewusst). Unter „Kanji schreiben“ fängst du mit „Neue schreiben“ an, danach kommt es von selbst wieder.')}
        ${row('sec-grammar', 'Grammatik', 'Du legst einen Punkt auf seiner Seite selbst in die Lernschlange, dann ist er heute mit ein, zwei Aufgaben in „Jetzt wiederholen“ dran. Ab 2 Monaten Abstand heißt es „Kann ich“, danach gibt es alle paar Monate eine kurze Kontrolle – oder du wählst „Nicht mehr abfragen“.')}
        ${row('sec-practice', 'Neue pro Tag', `Bis zu ${+S.settings.newPerDay || 15} neue Karten am Tag aus Einstufen, „Neue lernen“ und „Neue schreiben“ zusammen. Setzt du beim Einstufen mehr auf „Lernen“, verteilen sie sich auf die nächsten Tage. Eigenes, Importiertes und Grammatik zählen nicht mit.`)}
        ${row('sec-practice', 'Höchstens … am Tag', 'Wer viel Neues auf einmal lernt, hat Wochen später sehr viele Wiederholungen am Tag. Deshalb gibt es nichts Neues mehr, sobald zu viel zusammenkäme. Die Grenze stellst du unter Einstellungen › Lernen ein, 0 schaltet sie ab.')}
        ${row('sec-practice', 'Tagespensum', 'Zum Einschalten unter Einstellungen › Lernen: „Jetzt wiederholen“ bringt dann nur die Wörter, die du am ehesten vergisst, dazu ein paar Zeichen und etwas Grammatik. Der Rest wartet auf die nächsten Tage.')}</div></div>
      <div class="card"><h3>Frei üben</h3><p class="small" style="margin:0">Geht jederzeit und ändert nichts an Lernstand und Terminen: „Meine Lernschlange üben“ nimmt alles, was du gerade lernst, auch wenn heute nichts fällig ist. „Frei üben“ bei den <a href="#/ueben/karten">Karteikarten</a> geht eine beliebige Auswahl durch – auch Grammatik.</p></div></div>`;
  });

  // Einstellungen: wie die App sich verhält. Alles, was Inhalte bringt oder weitergibt (JLPT, WaniKani, Teilen), steht unter Pakete.
  let srcEdit = -1; // welche Quelle gerade zum Bearbeiten offen ist
  App.route('/einstellungen', (view) => {
    const st = S.settings;
    if (srcEdit >= st.sources.length) srcEdit = -1;
    const vac = App.pause.vacation();
    const pens = App.pensum.size(); // Tagespensum, 0 = aus (js/pensum-logic.js)
    const es = st.sources[srcEdit];
    view.innerHTML = `<div class="sec-settings"><div class="page-head"><div class="titles"><h1>Einstellungen <span class="jp-title">設定</span></h1><p>Persönliches, wie du lernst, Sicherung und deine Geräte. Inhalte holst und teilst du unter <a href="#/pakete">Pakete</a>.</p></div></div>
      ${App.pwa.card() ? `<div class="card set-top"><div class="set-list">${App.pwa.card()}</div></div>` : ''}
      <div class="set-cols"><div class="set-col">
      <div class="card"><h3>Persönlich</h3><div class="set-list">
        ${setRow('Dein Name', `<input class="input" data-s="name" value="${esc(st.name)}">`, 'für die Begrüßung')}
        ${setRow('Dein Kurs', `<input class="input" data-s="course" value="${esc(st.course)}">`)}
        ${setRow('Design', setSeg('theme', st.theme || 'auto', [['auto', 'Automatisch'], ['light', 'Hell'], ['dark', 'Dunkel']]))}
        ${setRow('Furigana', setSeg('furigana', st.furigana === 'hover' ? 'hover' : 'on', [['on', 'Immer'], ['hover', 'Beim Antippen']]))}
        ${voiceField()}
        ${setRow(`Sprechtempo <b class="set-val">${rateText(st.ttsRate)}</b>`, `<input type="range" min="0.5" max="1.3" step="0.1" data-s="ttsRate" value="${st.ttsRate}" list="tts-rate-ticks"><datalist id="tts-rate-ticks"><option value="1"></option></datalist>${App.speakBtn('こんにちは、日本語を勉強しています。')}`, '1,0 = normales Tempo, darunter langsamer')}
        ${setRow('Beim Aufdecken vorlesen', setTgl('ttsAuto', st.ttsAuto === 'on', 'on', '', 'Beim Aufdecken vorlesen'), 'Karteikarten lesen das Wort beim Umdrehen einmal vor – wie bei WaniKani. Auch in der Runde mit „Auto“ umschaltbar')}
      </div></div>
      <div class="card"><h3 class="row between">Lernen <a class="btn btn-sm btn-ghost" href="#/lernweg" title="Wo neue Einträge landen und wann etwas als „kann ich“ gilt">${icon('map')} So läuft das Lernen</a></h3><div class="set-list">
        ${setRow('Tagespensum', setTgl('pensum', st.pensum === 'on', 'on', '', 'Tagespensum'), 'Für alle, denen sonst zu viel auf einmal fällig ist: „Jetzt wiederholen“ bringt nur die dringendsten Wörter, danach bist du für heute fertig. Aus = alles Fällige kommt dran')}
        ${pens ? setRow('Wörter pro Tag', `<input class="input" type="number" min="0" max="300" step="5" data-s="pensumSize" value="${pens}">`, `Vokabeln, Ausdrücke und Kanji lesen zusammen. Dazu kommen bis zu ${App.pensumLogic.WRITE} Zeichen zum Schreiben (Kanji und Kana) und ${App.pensumLogic.GRAM} Grammatikpunkte. 0 = aus`) : ''}
        ${setRow('Neue Karten pro Tag', `<input class="input" type="number" min="1" max="100" data-s="newPerDay" value="${st.newPerDay}">`, 'Gilt für „Neue lernen“, „Neue schreiben“ und Einstufen → „Lernen“ zusammen. Was du beim Einstufen darüber hinaus auf „Lernen“ setzt, kommt an den nächsten Tagen dran. Eigene Wörter, Importe und Grammatik kommen immer sofort dazu' + (pens ? '. Mit Tagespensum gibt es Neues nur, solange darin Platz ist: bei 25 Wörtern auf Dauer etwa 1 bis 2 am Tag' : ''))}
        ${pens ? '' : setRow('Höchstens … Wiederholungen pro Tag', `<input class="input" type="number" min="0" max="999" data-s="reviewBrake" value="${st.reviewBrake == null ? 80 : st.reviewBrake}">`, `Kämen mit dem, was du gerade lernst, mehr zusammen, gibt es erst einmal nichts Neues. Je frischer ein Wort, desto öfter kommt es. Bei dir sind es zurzeit etwa ${Math.round(App.loadPerDay())} am Tag. 0 = aus`)}
        ${setRow('Verben mit Partikel abfragen', setTgl('verbPattern', !!st.verbPattern, 'on', '', 'Verben mit Partikel abfragen'), 'Deutsch → Japanisch: „jemanden treffen → 人に会う“ statt „treffen → 会う“. Nur das Wort gilt dann als halb richtig')}
        ${setRow('„Kana üben“ auf der Startseite', setTgl('kanaHero', st.kanaHero === 'on', 'on', '', '„Kana üben“ auf der Startseite'), 'Knopf im Begrüßungsbereich: Hiragana und Katakana mit dem Stift schreiben')}
        <details class="set-more" data-kanji-adv><summary>Kanji: Lesen, Schreiben, Furigana</summary>
          ${setRow('Kanji-Schwerpunkt', `<select class="input" data-s="kanjiFocus">${[['both', 'Lesen und Schreiben'], ['write', 'Nur Schreiben'], ['read', 'Nur Lesen']].map(([k, l]) => `<option value="${k}" ${App.writeLogic.focus(st) === k ? 'selected' : ''}>${l}</option>`).join('')}</select>`, 'was Startseite und „fällig“ zeigen. Nur Schreiben: Lesen lernst du woanders (z. B. WaniKani)')}
          ${setRow('Furigana auch über bekannten Kanji', setTgl('furiKnown', st.furiKnown === 'show', 'show', 'hide', 'Furigana auch über bekannten Kanji'), 'beim Abfragen. Aus: nur über Kanji, die du noch lernst')}
        </details>
        <details class="set-more" ${vac ? 'open' : ''}><summary>${icon('vacation')} Urlaubsmodus${vac ? ' <span class="set-on">ist an</span>' : ''}</summary>${App.pause.settingsField()}</details>
      </div></div>
      </div><div class="set-col">
      <div class="card"><h3 class="row between">Sicherung <button class="icon-btn sm help-q" data-tour="sicherung" title="So richtest du die Sicherung ein" aria-label="So richtest du die Sicherung ein">${icon('help')}</button></h3>
        <h4 class="sub-h">Automatisch</h4><div data-backup-auto>${App.backup.card()}</div>
        <h4 class="sub-h">Von Hand</h4><p class="muted small" data-backup-manual ${App.backup.manualHint() ? '' : 'hidden'}>Alles wird lokal in diesem Browser gespeichert. Mach regelmäßig ein Backup – damit kannst du auch auf ein anderes Gerät umziehen.</p>
        <div class="row"><button class="btn btn-sm" data-exp title="Komplett-Backup mit Dateien und Stiftnotizen">${icon('download')} Komplett</button>
        <button class="btn btn-sm" data-exp-light title="Backup ohne Dateien (klein)">${icon('download')} Ohne Dateien</button>
        <label class="btn btn-sm" title="Backup-Datei einspielen – ersetzt alles auf diesem Gerät">${icon('upload')} Einspielen<input type="file" accept=".json,.zip,application/json,application/zip" hidden data-imp></label></div>
        <p class="muted small" style="margin:8px 0 0">„Einspielen“ ersetzt alles auf diesem Gerät durch das Backup – Einträge, Lernstand und Lernschlange. Es wird nichts zusammengeführt.</p></div>
      <div class="card"><h3>Quellen</h3><p class="muted small">Damit du deine Inhalte nach Buch, App oder Kurs filtern kannst. Antippen zum Ändern.</p>
        <div class="chips" data-srcs>${st.sources.map((s, i) => `<button type="button" class="chip ${i === srcEdit ? 'on' : ''}" data-sedit="${i}" style="--c:${esc(s.color)}"><span class="sw"></span>${esc(s.name)}</button>`).join('')}<button type="button" class="chip" data-sadd title="Quelle hinzufügen">${icon('plus')} Quelle</button></div>
        ${es ? `<div class="row src-edit"><input type="color" value="${esc(es.color)}" data-sc="${srcEdit}" aria-label="Farbe"><input class="input grow" value="${esc(es.name)}" data-sn="${srcEdit}" aria-label="Name der Quelle"><button class="icon-btn sm" data-sd="${srcEdit}" title="Quelle entfernen">${icon('trash')}</button><button class="btn btn-sm" data-sdone>Fertig</button></div>` : ''}</div>
      ${App.extensionCard()}
      <div class="card"><h3>Über</h3><p class="small">Nihongo Techō 日本語手帳 · läuft komplett offline in deinem Browser.<br>Strichfolge-Daten: <a href="https://kanjivg.tagaini.net" target="_blank" rel="noopener">KanjiVG</a> © Ulrich Apel, CC BY-SA 3.0. PDF-Anzeige: pdf.js (Mozilla).<br>Inhalte orientieren sich an Genki I und II (3. Aufl.) – bitte mit deinem Buch abgleichen.</p>
        <div class="row"><button class="btn btn-sm btn-ghost" data-hallo-open>Über diese App</button>
        <button class="btn btn-sm btn-ghost" data-news-open>Was ist neu?</button>
        <button class="btn btn-sm btn-ghost btn-danger" data-reset>${icon('trash')} Alle Daten löschen</button></div></div>
      </div></div></div>`;
    const root = view.firstElementChild;
    root.addEventListener('input', (e) => {
      const r = e.target.closest('[data-s="ttsRate"]');
      if (r) { const v = r.closest('.set-row').querySelector('.set-val'); if (v) v.textContent = rateText(r.value); }
    });
    root.addEventListener('change', async (e) => {
      const vo = e.target.closest('[data-voice]');
      if (vo) { JP.setVoice(vo.value); JP.speak('こんにちは、日本語を勉強しています。'); return; }
      const t = e.target.closest('[data-st]');
      if (t) { const k = t.dataset.st; const v = t.checked ? t.dataset.on : t.dataset.off; await App.saveSettings(Object.assign({ [k]: v }, k === 'pensum' && v && !(+S.settings.pensumSize > 0) ? { pensumSize: App.pensumLogic.DEF } : {})); if (k === 'pensum') App.render(true); return; }
      const s = e.target.closest('[data-s]');
      if (s) { let v = s.value; if (s.type === 'number' || s.type === 'range') v = +v; await App.saveSettings(Object.assign({ [s.dataset.s]: v }, s.dataset.s === 'pensumSize' && !(v > 0) ? { pensum: '' } : {})); if (s.dataset.s === 'pensumSize') App.render(true); }
      const sn = e.target.closest('[data-sn]');
      if (sn) { const i = +sn.dataset.sn; const old = st.sources[i].name; const nn = sn.value.trim(); if (nn && nn !== old) { st.sources[i].name = nn; for (const it of S.items.values()) { const more = (it.moreSources || []).includes(old); if (it.source !== old && !more) continue; if (it.source === old) it.source = nn; if (more) it.moreSources = it.moreSources.map((s) => (s === old ? nn : s)); await App.db.put('items', it); } for (const f of S.files.values()) if (f.source === old) { f.source = nn; await App.db.put('files', f); } await App.saveSettings({}); App.toast('Quelle umbenannt'); App.render(true); } }
      const sc = e.target.closest('[data-sc]');
      if (sc) { st.sources[+sc.dataset.sc].color = sc.value; await App.saveSettings({}); App.render(true); }
      const imp = e.target.closest('[data-imp]');
      if (imp && imp.files[0]) { const file = imp.files[0]; imp.value = ''; try { const r = await App.paket.open(file); App.toast(r.text); App.render(); } catch (er) { App.toast(er.message); } }
    });
    root.addEventListener('click', async (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.matches('[data-sv]')) { const k = b.dataset.sv; await App.saveSettings({ [k]: b.dataset.v }); if (k === 'theme') App.applyTheme(); App.render(true); }
      if (b.matches('[data-sedit]')) { const i = +b.dataset.sedit; srcEdit = srcEdit === i ? -1 : i; App.render(true); }
      if (b.matches('[data-sdone]')) { srcEdit = -1; App.render(true); }
      if (b.matches('[data-sadd]')) { st.sources.push({ name: 'Neue Quelle', color: '#' + Math.floor(Math.random() * 0xffffff).toString(16).padStart(6, '0') }); srcEdit = st.sources.length - 1; await App.saveSettings({}); App.render(true); const n = document.querySelector('[data-sn]'); if (n) { n.focus(); n.select(); } }
      if (b.matches('[data-sd]')) { const s = st.sources[+b.dataset.sd]; if (await App.confirm(`Quelle „${s.name}“ aus der Liste entfernen? Einträge behalten ihre Quelle.`, { ok: 'Entfernen' })) { st.sources.splice(+b.dataset.sd, 1); srcEdit = -1; await App.saveSettings({}); App.render(true); } }
      if (b.matches('[data-exp]')) App.backup.saveByHand();
      if (b.matches('[data-exp-light]')) App.exportData({ withFiles: false });
      if (b.matches('[data-reset]')) {
        if (await App.confirm('Wirklich ALLE Daten (Einträge, Dateien, Notizen, Lernstand) löschen? Das kann nicht rückgängig gemacht werden. Mach vorher ein Backup!', { ok: 'Alles löschen' })) {
          await App.backup.detach(); // die Sicherung im Ordner bleibt, wie sie ist
          for (const s of ['items', 'files', 'blobs', 'thumbs', 'exblobs', 'ink', 'srs', 'meta', 'dict']) await App.db.clear(s);
          location.reload();
        }
      }
    });
  });
})(window.App);
