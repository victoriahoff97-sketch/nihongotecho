/* Nihongo Techō – Kanji-Sudoku 数独 (#/ueben/sudoku): neun ähnlich aussehende Kanji lernen, dann damit ein Sudoku lösen
   Übersicht · ?set=<Kennung> = Set lernen · ?set=…&spiel=1 = spielen. Sets: sudoku-data.js, Logik: sudoku-logic.js.
   Freies Üben: der Lernstand der Kanji bleibt, wie er ist. Spielstand im Speicherbereich meta, Schlüssel „sudoku“. */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const S = App.store;
  const K = App.sudokuLogic;
  const KEY = 'sudoku', BASE = '#/ueben/sudoku';
  // Bloßes Antippen eines fertigen Kanji gibt es mit Absicht nicht: Jedes Feld soll man schreiben oder zusammensetzen.
  const MODES = {
    stift: ['Schreiben', 'Du schreibst jedes fehlende Kanji mit Stift oder Finger, die App erkennt, welches der neun es ist'],
    teile: ['Zusammensetzen', 'Du baust jedes fehlende Kanji aus seinen Bausteinen (Radikalen) zusammen'],
  };
  const modeFor = (set, m) => (m === 'teile' && K.canBuild(set) ? 'teile' : 'stift');
  const svgOf = (paths, box = '0 0 109 109', w = 6) => `<svg viewBox="${box}" aria-hidden="true"><g fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${paths.map((d) => `<path d="${d}"/>`).join('')}</g></svg>`;
  // Baustein groß in die Kachel: Ausschnitt um seine Striche, aber kleine Teile nicht riesig aufblasen
  const tileSvg = (paths) => {
    const p = paths.flatMap(K.pathPoints), xs = p.map((q) => q[0]), ys = p.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys);
    const n = Math.max(x1 - x0, y1 - y0, 46) + 14;
    return svgOf(paths, `${((x0 + x1 - n) / 2).toFixed(1)} ${((y0 + y1 - n) / 2).toFixed(1)} ${n.toFixed(1)} ${n.toFixed(1)}`, n * 0.065);
  };
  // eigene Schrift als Pfade im Vorlagen-Maß: Größe und Mitte wie die Vorlage, damit man vergleichen kann
  const inkPaths = (drawn, tpl) => {
    const box = (pts) => { const xs = pts.map((q) => q[0]), ys = pts.map((q) => q[1]), x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys); return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, n: Math.max(x1 - x0, y1 - y0) || 1 }; };
    const mine = drawn.map((s) => s.map((q) => [q.x, q.y])), a = box(mine.flat()), b = box(tpl.flatMap(K.pathPoints)), f = b.n / a.n;
    return mine.map((s) => 'M' + s.map(([x, y]) => `${(b.x + (x - a.x) * f).toFixed(1)},${(b.y + (y - a.y) * f).toFixed(1)}`).join('L') + (s.length < 2 ? 'l.1,0' : ''));
  };
  const link = (id, play) => `${BASE}?set=${encodeURIComponent(id)}${play ? '&spiel=1' : ''}`;

  // ---------- Spielstand (jeder Zug wird gleich gespeichert, streng nacheinander) ----------
  let state = null, chain = Promise.resolve();
  // erst das noch laufende Speichern abwarten – sonst läse die nächste Seite den Stand vor dem letzten Zug
  const load = async () => { await chain; const m = await App.db.get('meta', KEY); return (state = Object.assign(K.empty(), m && m.value)); };
  const write = () => {
    const value = JSON.parse(JSON.stringify(state));
    chain = chain.then(() => App.db.put('meta', { key: KEY, value })).then(() => { if (App.backup && App.backup.noteChange) App.backup.noteChange(); })
      .catch((e) => { console.error('Sudoku speichern:', e); App.toast('Der Spielstand konnte nicht gespeichert werden'); });
    return chain;
  };
  const setRec = (id, rec) => { state.sets = Object.assign({}, state.sets, { [id]: rec }); return write(); };

  // ---------- Angaben zu einem Kanji: eigener Eintrag, sonst Kanji-Index ----------
  let index = null, etym = null;
  const itemMap = () => { const m = new Map(); App.itemsOf('kanji').forEach((k) => { if (!m.has(k.char)) m.set(k.char, k); }); return m; };
  const info = (c, items) => {
    const it = items.get(c), e = App.kanjiLogic.entry(index, c) || { on: [], kun: [], de: '', en: '' };
    return { char: c, it, de: (it && App.meaning(it).text) || App.SUDOKU_DE[c] || e.de || e.en, on: e.on.length ? e.on : (it && it.on) || [], kun: e.kun.length ? e.kun : (it && it.kun) || [], lesson: K.genkiLesson(it) };
  };
  const readText = (e) => e.kun.slice(0, 2).map(App.kanjiLogic.kunText).concat(e.on.slice(0, 2)).join('、');
  const partsHtml = (c) => { const p = ((etym || {})[c] || {}).p; return p && p.length > 1 ? p.map(([g, de]) => `<span lang="ja">${esc(g)}</span> ${esc(String(de).split(',')[0])}`).join(' + ') : ''; };
  const ready = async () => { const [st, ix, et] = await Promise.all([load(), App.kanjiIndex(), App.etymLoad ? App.etymLoad() : null]); index = ix || {}; etym = et || {}; return st; };

  // Strichdaten: mitgeliefert, schon gespeichert – oder aus den Paketdateien der App (auch ohne freigeschaltetes Paket, ohne Internet)
  const strokesFor = async (chars) => {
    const out = await Promise.all(chars.map((c) => App.stroke.get(c)));
    for (const file of ['n4/strokes.js', 'n3/strokes.js']) {
      if (out.every(Boolean)) break;
      const key = App.packDataKey(file), had = !!(window.PACK_DATA && window.PACK_DATA[key]);
      try {
        if (!had) { App.unloadScript('packs/' + file); await App.loadScript('packs/' + file); }
        const data = (window.PACK_DATA || {})[key] || {}, rows = [];
        chars.forEach((c, i) => { if (!out[i] && data[c]) { out[i] = data[c]; rows.push({ key: 'kvg:' + c, value: data[c] }); } });
        if (rows.length) await App.db.putMany('meta', rows);
        if (!had) { delete window.PACK_DATA[key]; App.unloadScript('packs/' + file); }
      } catch (e) { console.error('Strichdaten:', e); }
    }
    return out;
  };

  const DOT = { learn: 'learn', known: 'known' };
  const statusCls = (it) => (it ? DOT[App.vocabStatus(it.id)] || '' : '');

  App.route('/ueben/sudoku', (view, p, q) => {
    let gone = false;
    App.onLeave(() => { gone = true; });
    view.innerHTML = '<div class="muted">Lade …</div>';
    ready().then(() => {
      if (gone) return;
      const set = q.set && K.set(q.set);
      if (!set) return overview(view, q);
      if (q.spiel) return game(view, set);
      learn(view, set);
    }).catch((e) => { console.error(e); if (!gone) view.innerHTML = `<div class="card"><h3>Das Sudoku lässt sich gerade nicht öffnen</h3><p class="muted">${esc(e.message || e)}</p></div>`; });
  });

  // =========================================================
  // Übersicht: alle Sets, nach Stufe und Thema
  // =========================================================
  function overview(view, q) {
    const sec = App.SECTIONS.kanji, items = itemMap();
    const lessonOf = (c) => K.genkiLesson(items.get(c));
    const level = ['N5', 'N4', 'N3'].includes(q.lvl) ? q.lvl : q.lvl === 'alle' ? '' : state.level === undefined ? 'N5' : state.level;
    const lessons = [...new Set([...items.values()].map(K.genkiLesson).filter(Boolean))].sort((a, b) => a - b);
    const upto = lessons.includes(+q.bis) ? +q.bis : 0;
    const all = K.sets(), list = K.filter(all, { level, upto }, lessonOf);
    const open = all.filter((s) => K.validGame(K.of(state, s.id).game));
    const wins = all.filter((s) => K.of(state, s.id).wins).length;
    const card = (s) => {
      const r = K.of(state, s.id), g = K.genkiOf(s, lessonOf);
      const genki = [g.one ? `Genki I: ${g.one}` : '', g.two ? `Genki II: ${g.two}` : ''].filter(Boolean).join(' · ');
      return `<a class="sdk-card" href="${link(s.id)}"><span class="sdk-mini" lang="ja">${s.chars.map((c) => `<i class="${statusCls(items.get(c))}">${esc(c)}</i>`).join('')}</span>
        <span class="sdk-card-t"><b>${esc(s.title)}</b><span class="small muted" lang="ja">${esc(s.part)}</span>
        <span class="small muted">${genki || 'nicht in Genki'}${g.from ? ` <span title="Ab dieser Lektion kennst du alle neun">(alle ab L${g.from})</span>` : ''}</span>
        <span class="row sdk-tags">${level ? '' : `<span class="badge">${s.level}</span>`}${r.wins ? `<span class="badge sdk-won">✓ ${r.wins}× gelöst</span>` : ''}${K.validGame(r.game) ? '<span class="badge count">angefangen</span>' : ''}</span></span></a>`;
    };
    const themes = Object.entries(App.SUDOKU_THEMES).map(([k, l]) => [l, list.filter((s) => s.theme === k)]).filter(([, l]) => l.length);
    view.innerHTML = `<div class="${sec.cls}"><div class="crumbs">${App.backCrumb()} › Kanji-Sudoku</div>
      <div class="page-head"><div class="titles"><h1>Kanji-Sudoku <span class="jp-title" lang="ja">数独</span></h1><p>Neun Kanji, die sich ähnlich sehen: erst lernen, dann damit ein Sudoku lösen. ${wins} von ${all.length} Sets geschafft.</p></div></div>
      ${open.length ? `<div class="card sdk-open"><b>Angefangen</b> ${open.slice(0, 4).map((s) => { const n = K.missing(K.of(state, s.id).game).reduce((a, b) => a + b, 0); return `<a class="btn btn-sm" href="${link(s.id, 1)}">${icon('play')} ${esc(s.title)} <span class="small muted">noch ${n}</span></a>`; }).join('')}</div>` : ''}
      <div class="row sdk-filter"><div class="seg">${[['N5', 'N5'], ['N4', 'N4 + Genki'], ['N3', 'N3'], ['alle', 'Alle']].map(([k, l]) => `<button type="button" class="${(level || 'alle') === k ? 'on' : ''}" data-lvl="${k}">${l}</button>`).join('')}</div>
        ${lessons.length ? `<select class="input" data-bis aria-label="Genki-Lektion"><option value="">Genki: egal</option>${lessons.map((l) => `<option value="${l}" ${l === upto ? 'selected' : ''}>nur bis ${K.genkiLabel(l)}</option>`).join('')}</select>` : ''}
        <span class="kana-legend small muted"><span class="kana-cell known"></span> kann ich <span class="kana-cell learn"></span> Lernschlange</span></div>
      ${themes.map(([l, sets]) => `<div class="section-title">${esc(l)}</div><div class="sdk-list">${sets.map(card).join('')}</div>`).join('') || `<div class="card"><p>Bis zu dieser Lektion ist noch kein Set ganz dran gewesen.</p><button type="button" class="btn" data-all>Alle Sets dieser Stufe zeigen</button></div>`}</div>`;
    view.querySelectorAll('[data-lvl]').forEach((b) => (b.onclick = () => { state.level = b.dataset.lvl === 'alle' ? '' : b.dataset.lvl; write(); App.setQuery({ lvl: b.dataset.lvl }); }));
    const bis = view.querySelector('[data-bis]');
    if (bis) bis.onchange = () => App.setQuery({ bis: bis.value });
    const reset = view.querySelector('[data-all]');
    if (reset) reset.onclick = () => App.setQuery({ bis: '' });
  }

  // =========================================================
  // Set lernen: neun Karten, Merksatz, Schreiben Schritt für Schritt
  // =========================================================
  function learn(view, set) {
    const sec = App.SECTIONS.kanji, items = itemMap(), es = set.chars.map((c) => info(c, items)), rec = K.of(state, set.id);
    const running = K.validGame(rec.game) ? rec.game : null;
    let mode = modeFor(set, state.mode), size = K.SIZES[state.size] ? state.size : 'kurz';
    const tile = (e, i) => {
      const parts = partsHtml(e.char);
      return `<button type="button" class="sdk-k ${statusCls(e.it)}" data-k="${i}" title="Strichfolge ansehen und nachschreiben"><span class="c" lang="ja">${esc(e.char)}</span>
        <span class="t"><b>${esc(e.de)}</b><span class="small" lang="ja">${esc(readText(e))}</span>${parts ? `<span class="small muted">${parts}</span>` : ''}${e.lesson ? `<span class="small sdk-g">${K.genkiLabel(e.lesson)}</span>` : ''}</span></button>`;
    };
    view.innerHTML = `<div class="${sec.cls}"><div class="crumbs">${App.backCrumb()} › <a href="${BASE}">Kanji-Sudoku</a> › ${esc(set.title)}</div>
      <div data-setup><div class="page-head"><div class="titles"><h1>${esc(set.title)} <span class="jp-title" lang="ja">${esc(set.part)}</span></h1><p>${set.level} · ${esc(App.SUDOKU_THEMES[set.theme])}${rec.wins ? ` · ${rec.wins}× gelöst` : ''}</p></div></div>
        <div class="card sdk-tip"><b>So hältst du sie auseinander</b><p>${App.etymText(set.tip)}</p></div>
        <div class="sdk-nine">${es.map(tile).join('')}</div>
        <div class="card sdk-start"><div class="row"><button type="button" class="btn ${rec.wrote || running ? '' : 'btn-primary'}" data-write>${icon('edit')} ${rec.wrote ? 'Noch einmal schreiben' : 'Alle neun schreiben lernen'}</button>
            ${running ? `<a class="btn btn-primary" href="${link(set.id, 1)}">${icon('play')} Sudoku weiterspielen</a>` : ''}</div>
          <div class="row"><div class="seg" role="group" aria-label="Eingabe">${Object.entries(MODES).filter(([k]) => modeFor(set, k) === k).map(([k, [l, t]]) => `<button type="button" data-mode="${k}" title="${esc(t)}">${l}</button>`).join('')}</div>
            <div class="seg" role="group" aria-label="Länge">${Object.entries(K.SIZES).map(([k, s]) => `<button type="button" data-size="${k}">${s.label} · ${s.open}</button>`).join('')}</div>
            <button type="button" class="btn ${rec.wrote && !running ? 'btn-primary' : ''}" data-play>${icon('play')} ${running ? 'Neues Sudoku' : 'Sudoku starten'}</button></div>
          <div class="small muted" data-hint></div></div></div>
      <div data-stage></div></div>`;
    const paint = () => {
      view.querySelectorAll('[data-mode]').forEach((b) => b.classList.toggle('on', b.dataset.mode === mode));
      view.querySelectorAll('[data-size]').forEach((b) => b.classList.toggle('on', b.dataset.size === size));
      view.querySelector('[data-hint]').textContent = `${MODES[mode][1]}. ${K.SIZES[size].open} Felder füllst du selbst. Dein Lernstand bleibt, wie er ist.`;
    };
    paint();
    view.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { mode = state.mode = b.dataset.mode; write(); paint(); }));
    view.querySelectorAll('[data-size]').forEach((b) => (b.onclick = () => { size = state.size = b.dataset.size; write(); paint(); }));
    const start = async () => {
      if (running && !(await App.confirm(`Das angefangene Sudoku „${set.title}“ verwerfen und ein neues beginnen?`, { ok: 'Neu beginnen', title: 'Neues Sudoku' }))) return;
      await setRec(set.id, Object.assign({}, K.of(state, set.id), { game: K.newGame(mode, size) }));
      location.hash = link(set.id, 1);
    };
    view.querySelector('[data-play]').onclick = start;

    // Strichfolge links, Schreibfeld mit Vorlage rechts – all = der Reihe nach durch alle neun
    const stage = view.querySelector('[data-stage]');
    const step = async (i, all) => {
      const e = es[i];
      await strokesFor([e.char]);
      if (!stage.isConnected) return;
      view.querySelector('[data-setup]').hidden = true;
      const parts = partsHtml(e.char), last = i === 8;
      stage.innerHTML = `<div class="card pad-lg"><div class="small muted">${esc(set.title)} ${i + 1} / 9</div><div class="ex-prompt">${esc(e.de)}</div><div class="muted" lang="ja">${esc(readText(e))}</div>${parts ? `<div class="small muted">${parts}</div>` : ''}
        <div class="kanji-stage quiz-stage" style="margin-top:14px"><div data-anim></div><div data-pad></div></div>
        <div class="row" style="margin-top:14px" data-btns>${all ? `<button type="button" class="btn btn-primary" data-next>${icon('next')} ${last ? 'Fertig' : 'Nächstes Kanji'}</button>` : ''}<button type="button" class="btn" data-over>Zum Set</button></div></div>`;
      App.stroke.animator(stage.querySelector('[data-anim]'), e.char);
      App.stroke.pad(stage.querySelector('[data-pad]'), e.char, { template: true });
      App.writeKit.padButtons(stage);
      window.scrollTo(0, 0);
      stage.querySelector('[data-over]').onclick = () => App.render();
      const nx = stage.querySelector('[data-next]');
      if (nx) nx.onclick = async () => {
        if (!last) return step(i + 1, true);
        const r = K.of(state, set.id);
        await setRec(set.id, Object.assign({}, r, { wrote: (r.wrote || 0) + 1 }));
        App.toast('Alle neun geschrieben – jetzt ins Sudoku!');
        App.render();
      };
    };
    view.querySelector('[data-write]').onclick = () => step(0, true);
    view.querySelectorAll('[data-k]').forEach((b) => (b.onclick = () => step(+b.dataset.k, false)));
  }

  // =========================================================
  // Spielen
  // =========================================================
  function game(view, set) {
    const sec = App.SECTIONS.kanji, items = itemMap(), es = set.chars.map((c) => info(c, items));
    let g = K.of(state, set.id).game;
    if (!K.validGame(g)) { location.replace(link(set.id)); return; }
    const pen = modeFor(set, g.mode) === 'stift', puz = K.unpack(g.puz);
    let sel = K.unpack(g.cells).findIndex((v) => v < 0), since = Date.now(), before = null, templates = null, pad = null, kit = null, picked = [];
    if (sel < 0) sel = K.unpack(g.cells).findIndex((v, i) => v !== K.unpack(g.sol)[i]);

    // Zeit zählt nur, solange die Seite zu sehen ist
    const lap = () => { const now = Date.now(); if (!document.hidden) g = Object.assign({}, g, { ms: (g.ms || 0) + Math.min(now - since, 120000) }); since = now; };
    const save = () => { lap(); return setRec(set.id, Object.assign({}, K.of(state, set.id), { game: g })); };
    const onVis = () => { if (!document.hidden) since = Date.now(); };
    document.addEventListener('visibilitychange', onVis);

    view.innerHTML = `<div class="${sec.cls} sdk-play ${pen ? 'pen' : ''}"><div class="sdk-board" role="grid" aria-label="Sudoku">${puz.map((v, i) => `<button type="button" role="gridcell" data-i="${i}" lang="ja" class="${v >= 0 ? 'given' : ''}${i % 9 % 3 === 2 && i % 9 < 8 ? ' br' : ''}${Math.floor(i / 9) % 3 === 2 && i < 72 ? ' bb' : ''}"></button>`).join('')}</div>
      <div class="sdk-side"><div class="row between"><a class="btn btn-sm btn-ghost" href="${link(set.id)}">${icon('back')} ${esc(set.title)}</a><span class="small muted" data-left></span></div>
        <div class="sdk-msg" data-msg aria-live="polite">${pen ? 'Feld antippen, das fehlende Kanji schreiben und eintragen.' : 'Feld antippen, die Bausteine des fehlenden Kanji wählen und eintragen.'}</div>
        ${pen ? '<div class="sdk-pad" data-pad></div>' : `<div class="sdk-build"><div class="sdk-slots" data-slots aria-live="polite"></div><button type="button" class="btn btn-primary" data-enter>${icon('check')} Eintragen</button></div><div class="sdk-tiles" data-tiles></div>`}
        <div class="row sdk-tools"><button type="button" class="btn btn-sm" data-clear title="Feld leeren">${icon('trash')} Leeren</button><button type="button" class="btn btn-sm" data-solve title="Zeigt, welches Kanji in dieses Feld gehört">${icon('eye')} Lösung</button>
          <button type="button" class="btn btn-sm btn-ghost" data-tip>${icon('help')} Merksatz</button></div></div></div>`;
    const root = view.firstElementChild, board = view.querySelector('.sdk-board'), side = view.querySelector('.sdk-side'), msg = view.querySelector('[data-msg]');
    const cellEls = [...board.children];

    // Brett so groß wie möglich, ohne dass man scrollen muss: nebeneinander, hochkant untereinander
    const fit = () => {
      const w = root.clientWidth, top = root.getBoundingClientRect().top + window.scrollY, h = window.innerHeight - top - 14, stack = w < 620 || w < h * 0.95;
      root.classList.toggle('stack', stack);
      const wide = Math.floor(Math.min(h, w - 290));
      root.style.setProperty('--b', (stack ? 300 : wide) + 'px'); // erst messen, wie hoch die Seite neben bzw. unter dem Brett wird
      // viele Bausteine auf wenig Platz: kleinere Kacheln ohne Beschriftung (die steht noch im Titel)
      root.classList.remove('tight');
      if (!pen) root.classList.toggle('tight', stack ? h - side.offsetHeight - 12 < Math.min(w, 420) : side.offsetHeight > h);
      const need = pen ? (w < 600 ? 392 : 430) : side.offsetHeight + 12;
      const b = stack ? Math.min(w, Math.max(root.classList.contains('tight') ? 264 : 296, h - need)) : wide;
      root.style.setProperty('--b', Math.floor(b) + 'px');
      // Schreibfeld: was neben Meldung und Knöpfen übrig bleibt – es schrumpft, wenn die Meldung länger wird
      const pw = side.querySelector('.pad-wrap');
      if (pw) {
        const rest = stack ? h - b - 10 - (side.offsetHeight - side.querySelector('.sdk-pad').offsetHeight) : h - (side.offsetHeight - pw.offsetHeight);
        root.style.setProperty('--p', Math.floor(Math.max(140, Math.min(rest, stack ? w - 130 : side.clientWidth, 380))) + 'px');
      }
    };
    fit();
    const ro = new ResizeObserver(fit); ro.observe(view);
    window.addEventListener('resize', fit);

    const say = (html, cls = '') => { msg.className = 'sdk-msg ' + cls; msg.innerHTML = html; if (pen) fit(); };
    const k = (v) => `<b class="sdk-kj" lang="ja">${esc(es[v].char)}</b>`;
    const paint = () => {
      const cells = K.unpack(g.cells), sol = K.unpack(g.sol), miss = K.missing(g), peers = new Set(sel >= 0 ? K.peers(sel) : []), cur = sel >= 0 ? cells[sel] : -1;
      cellEls.forEach((b, i) => {
        const v = cells[i];
        b.textContent = v < 0 ? '' : es[v].char;
        b.classList.toggle('sel', i === sel); b.classList.toggle('peer', peers.has(i)); b.classList.toggle('same', v >= 0 && v === cur && i !== sel);
        b.classList.toggle('bad', v >= 0 && v !== sol[i]);
        b.setAttribute('aria-label', `Zeile ${Math.floor(i / 9) + 1}, Spalte ${(i % 9) + 1}: ${v < 0 ? 'leer' : es[v].char}`);
      });
      side.querySelector('[data-left]').textContent = `noch ${miss.reduce((a, b) => a + b, 0)} Felder${g.errors ? ` · ${g.errors} Fehler` : ''}`;
      const free = sel >= 0 && puz[sel] < 0;
      side.querySelector('[data-clear]').disabled = !free || cells[sel] < 0;
      side.querySelector('[data-solve]').disabled = !free || cells[sel] === sol[sel];
    };
    const WHERE = { row: 'steht in dieser Zeile schon', col: 'steht in dieser Spalte schon', box: 'steht in diesem Neunerfeld schon' };
    // Nach dem Schreiben: eigene Schrift neben der Vorlage, dazu die Strichzahl, wenn sie nicht stimmt
    const check = (v, drawn) => {
      const t = drawn && templates && templates[v]; if (!t) return '';
      const d = drawn.length - t.length;
      return `<div class="sdk-cmp"><figure>${svgOf(inkPaths(drawn, t))}<figcaption>Deins</figcaption></figure><figure>${svgOf(t)}<figcaption>Vorlage</figcaption></figure><span class="small">${d ? `${t.length} Striche – du hast ${drawn.length} gemacht.` : `${t.length} Striche ✓`}</span></div>`;
    };
    const put = async (v, { hint, byPen, drawn } = {}) => {
      if (sel < 0 || puz[sel] >= 0) { say(puz[sel] >= 0 ? 'Dieses Feld ist vorgegeben – tippe ein leeres an.' : 'Tippe erst ein leeres Feld an.'); return; }
      const cells = K.unpack(g.cells), r = K.place(g, sel, v, hint);
      if (!r.changed) return;
      before = { g, sel }; g = r.game;
      if (v < 0) say('Feld geleert.');
      else if (r.ok) say(`${hint ? '' : check(v, drawn)}${hint ? 'Hier gehört' : '✓'} ${k(v)} ${esc(es[v].de)} <span class="muted" lang="ja">${esc(readText(es[v]))}</span>`, 'ok');
      else { const c = K.clash(cells, sel, v); say(`✗ ${k(v)} ${esc(es[v].de)} – ${c ? WHERE[c] : 'gehört hier nicht hin'}.${byPen ? ' <button type="button" class="btn btn-sm" data-misread>Falsch erkannt?</button>' : ''}`, 'no'); }
      const at = sel;
      paint();
      cellEls[at].classList.remove('pop'); void cellEls[at].offsetWidth; if (v >= 0) cellEls[at].classList.add('pop');
      if (K.done(g)) return finish();
      await save();
    };
    const drop = () => { picked = []; if (pad) pad.clear(); slots(); };
    const slots = () => {
      const h = side.querySelector('[data-slots]'); if (!h || !kit) return;
      h.innerHTML = picked.length ? picked.map((i, k) => `<button type="button" data-out="${k}" title="Baustein wieder entfernen">${tileSvg(kit.tiles[i].paths)}</button>`).join('<span class="muted">+</span>') : '<span class="small muted">Bausteine antippen</span>';
    };
    const choose = (list, text) => say(`${text} ${list.map((v) => `<button type="button" class="btn sdk-opt" data-opt="${v}" lang="ja">${esc(es[v].char)}</button>`).join('')}`);
    let ink = null; // zuletzt Geschriebenes, falls die App nachfragt
    const enter = () => {
      if (!pad || !templates) return;
      if (sel < 0 || puz[sel] >= 0) { say('Tippe erst ein leeres Feld an.'); return; }
      const drawn = ink = pad.strokes();
      if (!drawn.length) { say('Schreibe das fehlende Kanji ins Feld.'); return; }
      const vd = K.verdict(K.match(drawn, templates));
      if (vd.kind === 'sure') { pad.clear(); put(vd.options[0], { byPen: true, drawn }); return; }
      choose(vd.options.length ? vd.options : es.map((_, v) => v), vd.kind === 'ask' ? 'Meintest du' : 'Nicht sicher erkannt. War es');
    };

    const enterParts = () => {
      if (!kit) return;
      if (sel < 0 || puz[sel] >= 0) { say('Tippe erst ein leeres Feld an.'); return; }
      if (!picked.length) { say('Wähle erst die Bausteine des Kanji.'); return; }
      const hit = K.build(picked, kit.recipe);
      if (hit.length === 1) { const v = hit[0]; drop(); put(v); return; }
      if (hit.length) { choose(hit, 'Aus diesen Teilen gibt es mehrere – welches meinst du?'); return; }
      say('Daraus entsteht keins der neun Kanji. Fehlt ein Teil, oder ist einer zu viel?');
    };
    const go = () => (pen ? enter() : enterParts());

    board.addEventListener('click', (e) => { const b = e.target.closest('[data-i]'); if (b) { sel = +b.dataset.i; paint(); } });
    side.addEventListener('click', (e) => {
      const b = e.target.closest('button'); if (!b) return;
      if (b.dataset.t !== undefined) { if (picked.length < 5) { picked.push(+b.dataset.t); slots(); } }
      else if (b.dataset.out !== undefined) { picked.splice(+b.dataset.out, 1); slots(); }
      else if (b.dataset.opt !== undefined) { const drawn = ink; ink = null; drop(); put(+b.dataset.opt, { drawn }); }
      else if ('misread' in b.dataset && before) { g = before.g; sel = before.sel; before = null; paint(); save(); choose(es.map((_, v) => v), 'Was hast du geschrieben?'); }
      else if ('clear' in b.dataset) put(-1);
      else if ('solve' in b.dataset) put(K.unpack(g.sol)[sel], { hint: true });
      else if ('tip' in b.dataset) say(App.etymText(set.tip));
      else if ('enter' in b.dataset) go();
    });
    const onKey = (e) => {
      if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test((e.target || {}).tagName || '') || document.querySelector('#overlay-root > *')) return;
      const move = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -9, ArrowDown: 9 }[e.key];
      if (move) { e.preventDefault(); const n = (sel < 0 ? 0 : sel) + move; if (n >= 0 && n < 81 && (Math.abs(move) === 9 || Math.floor(n / 9) === Math.floor(sel / 9))) { sel = n; paint(); } }
      else if (e.key === 'Backspace' || e.key === 'Delete') { e.preventDefault(); if (puz[sel] < 0) put(-1); }
      else if (e.key === 'Enter' && (e.target === document.body || board.contains(e.target))) { e.preventDefault(); go(); }
    };
    document.addEventListener('keydown', onKey);
    const stop = () => { ro.disconnect(); window.removeEventListener('resize', fit); document.removeEventListener('keydown', onKey); document.removeEventListener('visibilitychange', onVis); };
    let over = false;
    App.onLeave(() => { stop(); if (!over) save(); });

    if (pen) {
      const host = side.querySelector('[data-pad]');
      Promise.all([strokesFor(set.chars), App.stroke.pad(host, null, { quiz: true })]).then(([t, pd]) => {
        if (!host.isConnected) return;
        templates = t; pad = pd;
        host.querySelector('.stack').insertAdjacentHTML('afterbegin', `<button type="button" class="btn btn-primary" data-enter>${icon('check')} Eintragen</button>`);
        fit();
      });
    }
    else strokesFor(set.chars).then((t) => {
      if (!root.isConnected) return;
      if (!t.every(Boolean)) { say('Die Strichdaten für dieses Set fehlen. Beginne das Sudoku neu mit „Schreiben“.', 'no'); return; }
      templates = t; kit = K.kit(set.chars, t);
      side.querySelector('[data-tiles]').innerHTML = kit.tiles.map((x, i) => `<button type="button" data-t="${i}" title="${esc(x.de || 'Baustein')}">${tileSvg(x.paths)}<small>${esc(x.de)}</small></button>`).join('');
      slots(); fit();
    });
    paint();

    async function finish() {
      over = true; lap(); stop();
      const res = g;
      await setRec(set.id, K.finish(K.of(state, set.id), res, Date.now()));
      if (!root.isConnected) return;
      const min = Math.floor(res.ms / 60000), sek = Math.round((res.ms % 60000) / 1000), mix = K.mixups(res.mix);
      const all = K.sets(), same = all.filter((s) => s.level === set.level), next = same[(same.indexOf(set) + 1) % same.length];
      const who = (v) => `<div class="sdk-pair"><span class="c" lang="ja">${esc(es[v].char)}</span><b>${esc(es[v].de)}</b><span class="small muted">${partsHtml(es[v].char)}</span></div>`;
      view.innerHTML = `<div class="${sec.cls}"><div class="card pad-lg sdk-end"><div class="score-ring" lang="ja">完成</div><h2>${res.errors <= 2 && !res.hints ? 'すごい！' : 'よくできました！'}</h2>
        <p class="muted">${esc(set.title)} gelöst in ${min ? `${min} Min ` : ''}${sek} Sek · ${res.errors ? `${res.errors} Fehler` : 'ohne Fehler'}${res.hints ? ` · ${res.hints}× Lösung gezeigt` : ''}</p>
        ${mix.length ? `<div class="section-title">Das hast du verwechselt</div>${mix.map(([a, b]) => `<div class="sdk-mix">${who(a)}<span class="muted">↔</span>${who(b)}</div>`).join('')}<p class="sdk-endtip">${App.etymText(set.tip)}</p>` : ''}
        <div class="row" style="justify-content:center"><a class="btn" href="${BASE}">Alle Sets</a><a class="btn" href="${link(set.id)}">Noch einmal</a><a class="btn btn-primary" href="${link(next.id)}">${icon('next')} ${esc(next.title)}</a></div></div></div>`;
      window.scrollTo(0, 0);
      if (App.backup && App.backup.nudge) App.backup.nudge();
    }
  }
})(window.App);
