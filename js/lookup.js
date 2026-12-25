/* Nihongo Techō – Nachschlagen-Fenster auf Stift-Seiten: eigene Wörter, eigene Grammatik + Offline-Wörterbuch, groß mit Strichfolge.
   Das Suchwort lässt sich tippen oder mit dem Stift ins Schreibfeld schreiben (Handschrift-Dienst wie bei „Erkennen“).
   Übernimmt von sich aus nichts; nach „Erkennen“ kann die Schreibfläche einen Treffer mit der eingekreisten Stelle verknüpfen
   oder die Eingabe als neue Vokabel/Grammatik (ein einzelnes Kanji auch als Kanji) anlegen (onLink). */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const JP = App.jp;
  const LL = App.lookupLogic;
  const HW = App.hwLogic;
  const LK = App.lookup = {};
  const MAX = 8, MAX_CHARS = 6;
  // ein einzelnes Kanji, das noch nicht in der Sammlung ist → „als Kanji anlegen“ anbieten
  const newKanji = (q) => { const c = String(q || '').trim(); return Array.from(c).length === 1 && JP.hasKanji(c) && !App.kanjiByChar(c) ? c : ''; };
  const PAD_WAIT = 700; // ms Schreibpause, bis das Schreibfeld erkennt

  // Bedeutungen des Wörterbuchs einmal laden; neu, sobald sich die installierten Wörterbuch-Pakete ändern
  // (das Versprechen wird gemerkt, damit schnelles Tippen den Store nicht mehrfach lädt)
  let gloss = null, glossSig = '';
  const dictSig = () => JSON.stringify(Object.entries(App.packMeta.cached()).filter(([id, m]) => m && m.complete && (App.packById(id) || {}).kind === 'dict').map(([id, m]) => id + ':' + m.version).sort());
  const glossList = () => {
    const sig = dictSig();
    if (!gloss || sig !== glossSig) {
      glossSig = sig;
      gloss = App.db.all('dict').then((rows) => rows.map((v) => ({ id: v.id, k: v.k, r: v.r, de: v.de, en: v.en, c: v.c })));
      gloss.catch(() => { gloss = null; });
    }
    return gloss;
  };
  LK.glossList = glossList; // auch fürs Vokabel-Formular (Suche Deutsch → Japanisch)
  LK.glossLoaded = () => !!gloss && glossSig === dictSig();

  // id = eigener Eintrag (zum Verknüpfen); Wörterbuch-Treffer tragen stattdessen entry
  // form (optional) = { surface, note }: die gebeugte Form im Text und ihr Name (いけます · Potenzialform + ます-Form)
  const ownResult = (it) => {
    if (it.type === 'kanji') return { id: it.id, kind: 'kanji', jp: it.char, kana: App.kanjiLogic.kunText((it.kun || [])[0]) || (it.on || [])[0] || '', meaning: App.meaning(it).text };
    if (it.type === 'phrase') return { id: it.id, jp: JP.plain(it.jp), kana: JP.kana(it.jp), meaning: App.meaning(it).text };
    return { id: it.id, jp: it.kanji || it.kana || '', kana: it.kana || '', meaning: App.meaning(it).text };
  };
  const dictResult = (row) => Object.assign(LL.dictResult(row), { entry: row });
  const grammarResult = (it) => ({ id: it.id, grammar: true, jp: JP.plain(it.jp || '') || it.title || '', kana: '', title: it.title || '', meaning: it.summary || App.meaning(it).text });

  // ctx.after (optional) = Text direkt nach der Eingabe in ihrem Satz – für zusammengesetzte Grammatik (食べて + ください)
  LK.search = async (q, ctx = {}) => {
    q = (q || '').trim();
    const dictInstalled = App.dict.installed();
    if (!q) return { own: [], grammar: [], dict: [], dictInstalled };
    const kanaQ = !LL.isJp(q) && JP.looksRomaji(q) ? JP.romaji(q.toLowerCase()) : '';
    const own = LL.uniq(App.search(q, { types: ['vocab', 'kanji', 'phrase'], limit: 40 }).map(ownResult).filter((r) => r.jp && LL.ownMatch(r, q, kanaQ))).slice(0, MAX);
    let rows = [];
    if (dictInstalled) {
      const byForms = async (forms) => {
        const seen = new Set(), out = [];
        for (const list of (await App.dict.lookup(forms)).values()) for (const e of list) if (!seen.has(e.id)) { seen.add(e.id); out.push(e); }
        return out.sort((a, b) => (b.c || 0) - (a.c || 0));
      };
      if (LL.isJp(q)) rows = await byForms(LL.dictForms(q));
      else {
        const kana = kanaQ ? await byForms(LL.dictForms(kanaQ)) : [];
        rows = LL.mergeDict(kana, q.length < 2 ? [] : LL.rankDict(await glossList(), q, MAX), MAX);
      }
    }
    // Gebeugte Formen, Wort + Partikel, ganze Sätze: in Grundformen zerlegen (たべます → 食べる, 今日は → 今日)
    const scanQ = LL.isJp(q) ? q : kanaQ;
    let scanOwn = [], scanDict = [], bases = [];
    // Grammatik in der Fundstelle (js/grammar-spot-logic.js): Beugung der echten Treffer + Text danach
    const spots = [];
    const addSpots = (rules, after, pos) => App.grammarSpot.find(rules, after, { sugi: App.grammarSpot.sugiPos(pos) }).forEach((g) => { if (!spots.includes(g)) spots.push(g); });
    if (scanQ) {
      bases = App.deinflect(scanQ).map((c) => c.base);
      const lookup = LL.combineLookups(ownIx(), dictInstalled ? App.dict.lookup : null);
      // alle Grundformen, die zu einer Form passen (いきました = 行く oder 生きる), eigene zuerst
      const entriesFor = async (surface) => {
        const cands = App.deinflect(surface);
        return LL.surfaceEntries(cands, await lookup([...new Set(cands.map((c) => c.base))]), App.posMatches)
          .map((e) => { const note = App.formNote(e.via); return note ? Object.assign(e, { form: { surface, note } }) : e; });
      };
      let found = [];
      try {
        found = await entriesFor(scanQ); // die ganze Eingabe als ein Wort
        found.forEach((e) => addSpots(e.via, ctx.after, e.own ? e.own.pos : e.p));
        // Satz: einmal nur mit eigenen Wörtern zerlegen (今日は → 今日, auch wenn das Wörterbuch 今日は als Ganzes kennt), einmal mit allem
        const hits = (await App.scanUnknown(scanQ, [], LL.combineLookups(ownIx(), null))).concat(dictInstalled ? await App.scanUnknown(scanQ, [], lookup) : []);
        for (const h of hits) {
          addSpots(h.rules, (scanQ.slice(h.end) + (ctx.after || '')).slice(0, 10), h.entry && (h.entry.own ? h.entry.own.pos : h.entry.p));
          if (h.surface !== scanQ) found = found.concat((await entriesFor(h.surface)).slice(0, 3)); // je Stelle höchstens 3
        }
      } catch (e) { console.error(e); }
      const seen = new Set();
      found = found.filter((e) => !seen.has(e.id) && seen.add(e.id));
      const withForm = (r, e) => (e.form ? Object.assign(r, { form: e.form }) : r);
      scanOwn = found.filter((e) => e.own).map((e) => withForm(ownResult(e.own), e));
      scanDict = found.filter((e) => !e.own).map((e) => withForm(dictResult(e), e));
    }
    const allOwn = LL.uniq(scanOwn.concat(own)).slice(0, MAX);
    const grammar = LL.rankGrammar(App.itemsOf('grammar'), q, { kanaQ, forms: bases }).map(grammarResult);
    // genau eine Grammatik-Stelle eingekreist (てください, は): Grammatik vor den Wörtern zeigen
    const gq = JP.toHira(LL.isJp(q) ? q : kanaQ);
    const grammarFirst = !!grammar.length && !!gq && LL.grammarTerms(App.item(grammar[0].id)).includes(gq);
    return { own: allOwn, grammar, grammarFirst, spots, dict: LL.dedupe(allOwn, LL.uniq(scanDict.concat(rows.map(dictResult)))).slice(0, MAX), dictInstalled };
  };

  // Eigene Vokabeln als Scan-Index; neu, sobald sich Einträge ändern
  let ownMap = null;
  const ownIx = () => ownMap || (ownMap = LL.ownIndex(App.store.items.values()));
  App.onChange(() => { ownMap = null; });

  const formHtml = (r) => (r.form ? `<span class="lk-form">im Text: <span lang="ja">${esc(r.form.surface)}</span> · ${esc(r.form.note)}</span>` : '');
  const rowHtml = (r, i, grp) => r.grammar
    ? `<button class="lk-row lk-gram ${App.SECTIONS.grammar.cls}" data-lk="${grp}:${i}"><span class="lk-jp">${esc(r.jp)}</span><span class="lk-txt"><span class="lk-de">${esc(r.title)}</span></span></button>`
    : `<button class="lk-row" data-lk="${grp}:${i}"><span class="lk-jp">${esc(r.jp)}</span><span class="lk-txt"><span class="lk-kana">${r.kind === 'kanji' ? `<span class="badge sec ${App.SECTIONS.kanji.cls}">Kanji</span> ` : ''}${esc(r.kana !== r.jp ? r.kana : '')}</span><span class="lk-de">${r.lang === 'en' ? '<span class="badge">EN</span> ' : ''}${esc(r.meaning)}</span>${formHtml(r)}</span></button>`;
  LK.rowHtml = rowHtml;

  // ---------- Grammatik in der Fundstelle: Chip „文 〜ている · Genki L7 · Lernstand“ (Tipp öffnet den Eintrag) ----------
  // gids aus App.grammarSpot.find; nur Punkte in der Sammlung (Web ohne Genki-Code: keine), höchstens 2.
  // ctx = { sentence, src }: stammt der Fund aus einem Satz, kann er als Beispiel bei diesen Punkten gemerkt werden
  App.grammarSpotHtml = (gids, ctx) => {
    const items = (gids || []).map((g) => App.item(g)).filter((it) => it && it.type === 'grammar').slice(0, 2);
    if (!items.length) return '';
    const chips = items.map((it) => {
      const st = App.statusInfo(it, App.vocabStatus(it.id));
      const lesson = /genki/i.test(it.source || '') && it.lesson ? `Genki L${it.lesson}` : '';
      return `<a class="chip gspot" href="${esc(App.link(it))}" title="${esc(it.title || '')} – Eintrag öffnen"><span lang="ja">文 ${esc(App.grammarSpot.short(it))}</span>${lesson ? `<span class="gspot-sub">${lesson}</span>` : ''}<span class="gspot-sub" style="color:${st.color}">${st.dot} ${esc(st.label)}</span></a>`;
    }).join('');
    const sent = ctx && String(ctx.sentence || '').trim();
    const saved = sent && items.every((it) => App.grammarSpot.hasExample(it, sent));
    const save = saved ? `<button type="button" class="chip gspot-save" disabled>${icon('check')} Als Beispiel gemerkt</button>` : sent ? `<button type="button" class="chip gspot-save" data-gspot-save="${esc(items.map((it) => it.id).join(','))}" data-sent="${esc(sent)}" data-src="${esc((ctx && ctx.src) || '')}" title="${esc(sent)}">${icon('plus')} ${items.length > 1 ? 'Satz bei beiden merken' : 'Satz als Beispiel merken'}</button>` : '';
    return `<div class="gspot-row sec-grammar">${chips}${save}</div>`;
  };
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-gspot-save]');
    if (!b || b.disabled) return;
    b.disabled = true;
    try {
      const done = [];
      for (const g of b.dataset.gspotSave.split(',')) {
        const r = await App.grammarSpot.saveExample(g, b.dataset.sent, b.dataset.src);
        if (r) done.push({ it: App.item(g), r });
      }
      const titles = done.filter((d) => d.r === 'saved').map((d) => App.grammarSpot.short(d.it)).join(', ');
      if (titles) App.toast(`Als Beispiel bei ${titles} gemerkt`);
      else if (done.length) App.toast('Schon gemerkt');
      b.innerHTML = `${icon('check')} Gemerkt`;
    } catch (err) { console.error(err); App.toast('Satz ließ sich nicht merken'); b.disabled = false; }
  });

  // ---------- Schreibfeld im Fenster (auch vom Vergleichen-Fenster genutzt) ----------
  // scope enthält LK.padHtml(): Striche (Anteile der Feldbreite) bleiben nur hier; nach einer Schreibpause erkennen,
  // der beste Vorschlag (und jeder angetippte) geht an onText
  LK.padHtml = () => `<div class="lk-pad empty" hidden><canvas></canvas><span class="lk-pad-hint muted small">Hier mit dem Stift schreiben</span>
        <div class="lk-pad-tools"><button class="icon-btn sm" data-lkundo title="Letzten Strich zurücknehmen">${icon('undo')}</button><button class="icon-btn sm" data-lkclear title="Schreibfeld leeren">${icon('trash')}</button></div></div>
      <div class="lk-cands" hidden></div>`;
  LK.pad = (scope, onText) => {
    const pad = scope.querySelector('.lk-pad'), cv = pad.querySelector('canvas'), cands = scope.querySelector('.lk-cands');
    let strokes = [], cur = null, padTimer = 0, padRun = 0;
    const padDraw = () => {
      pad.classList.toggle('empty', !strokes.length && !cur);
      const W = pad.clientWidth, k = window.devicePixelRatio || 1;
      if (!W) return;
      if (cv.width !== Math.round(W * k)) { cv.width = Math.round(W * k); cv.height = Math.round(pad.clientHeight * k); }
      const c = cv.getContext('2d'), u = W * k;
      c.clearRect(0, 0, cv.width, cv.height);
      c.strokeStyle = getComputedStyle(scope).color; c.lineWidth = 3 * k; c.lineCap = c.lineJoin = 'round';
      strokes.concat(cur || []).forEach((s) => {
        c.beginPath();
        s.pts.forEach((q, i) => (i ? c.lineTo(q[0] * u, q[1] * u) : c.moveTo(q[0] * u, q[1] * u)));
        if (s.pts.length === 1) c.lineTo(s.pts[0][0] * u + 0.1, s.pts[0][1] * u); // Punkt
        c.stroke();
      });
    };
    // [x, y, Druck, Zeit in ms] – die Zeit hilft der Erkennung, Punkt und kurzen Strich zu unterscheiden
    const padPt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width, 0.5, e.timeStamp]; };
    const candMsg = (t) => { cands.innerHTML = `<span class="muted small">${esc(t)}</span>`; cands.hidden = false; };
    const padClear = () => { clearTimeout(padTimer); padRun++; strokes = []; cur = null; cands.innerHTML = ''; cands.hidden = true; padDraw(); };
    const padRecognize = async () => {
      const n = ++padRun;
      if (!strokes.length) { padClear(); return; }
      if (strokes.length > HW.MAX_STROKES) { candMsg('Zu viel geschrieben – bitte ein Wort'); return; }
      if (!(await App.hw.consent('Zum Erkennen werden die Striche aus dem Schreibfeld an Google gesendet (nur diese Linien, nicht die Seite). Einverstanden?'))) { if (n === padRun) padClear(); return; }
      if (n !== padRun) return;
      if (!cands.querySelector('.chip')) candMsg('…');
      const { ja, de } = await App.hw.recognize(strokes);
      if (n !== padRun || !scope.isConnected) return; // inzwischen weitergeschrieben, geleert oder geschlossen
      if (!ja.length && !de.length) { candMsg('Erkennung gerade nicht erreichbar'); return; }
      const best = HW.bestGuess(ja, de);
      const chips = (list, cls) => list.map((t) => `<button class="chip ${cls}${t === best ? ' on' : ''}" data-lkcand="${esc(t)}">${esc(t)}</button>`).join('');
      cands.innerHTML = chips(ja, 'lk-ja') + chips(de.filter((t) => !ja.includes(t)), '');
      cands.hidden = false;
      onText(best);
    };
    cv.addEventListener('pointerdown', (e) => {
      if (cur || (e.pointerType === 'mouse' && e.button > 0)) return;
      e.preventDefault();
      clearTimeout(padTimer); padRun++; // eine laufende Erkennung soll das Suchfeld nicht mitten im Schreiben ändern
      cv.setPointerCapture(e.pointerId);
      cur = { id: e.pointerId, pts: [padPt(e)] };
      padDraw();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!cur || e.pointerId !== cur.id) return;
      // alle Zwischenpunkte des Stifts – sonst bestehen kurze Strichlein nur aus 1–2 Punkten
      const ce = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (ce.length ? ce : [e]).forEach((ev) => cur.pts.push(padPt(ev)));
      padDraw();
    });
    const padEnd = (e) => {
      if (!cur || e.pointerId !== cur.id) return;
      // Abhebepunkt mitnehmen: bei schnellen kurzen Strichlein (Dakuten) fehlt sonst das Ende
      if (e.type === 'pointerup') { const q = padPt(e), l = cur.pts[cur.pts.length - 1]; if (q[0] !== l[0] || q[1] !== l[1]) cur.pts.push(q); }
      strokes.push({ pts: cur.pts }); cur = null;
      padDraw();
      padTimer = setTimeout(padRecognize, PAD_WAIT);
    };
    cv.addEventListener('pointerup', padEnd);
    cv.addEventListener('pointercancel', padEnd);
    pad.addEventListener('click', (e) => {
      if (e.target.closest('[data-lkundo]')) { if (strokes.length) { strokes.pop(); padDraw(); padRecognize(); } }
      if (e.target.closest('[data-lkclear]')) padClear();
    });
    cands.addEventListener('click', (e) => {
      const cand = e.target.closest('[data-lkcand]');
      if (cand) { cands.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === cand)); onText(cand.dataset.lkcand); }
    });
    return { clear: padClear };
  };

  // Ein Fenster pro Schreibfläche; erneutes Öffnen holt das vorhandene nach vorn
  // onLink(r) (optional): Treffer mit dem zuletzt eingekreisten Wort verknüpfen – zeigt in der Detailansicht „Verknüpfen“;
  // onLink({ create: 'vocab' | 'grammar' | 'phrase' | 'kanji', q }): die Eingabe als neuen Eintrag anlegen und verknüpfen
  // context (optional) = { sentence, src, after }: Satz und Fundort der eingekreisten/markierten Stelle (Grammatik-Chip, „Satz merken“)
  LK.open = (root, q = '', { onLink = null, context = null } = {}) => {
    // q leer = Knopf in der Leiste (Feld fokussieren, Eingabe behalten); q gesetzt = Vorschlag aus „Erkennen“ (keine Bildschirmtastatur)
    if (root._lookup) { root._lookup.setContext(context); root._lookup.setLink(onLink); if (q) root._lookup.setQuery(q); else root._lookup.focus(); return root._lookup; }
    const pop = document.createElement('div');
    pop.className = 'lookup-pop card';
    pop.innerHTML = `<div class="lk-head"><input class="input" type="search" autocomplete="off" placeholder="Deutsch, かな, 漢字 oder Romaji"><button class="icon-btn sm" data-lkpad title="Mit dem Stift schreiben">${icon('pen')}</button><button class="icon-btn sm" data-lkclose title="Schließen">${icon('close')}</button></div>
      ${LK.padHtml()}<div class="lk-body"></div>`;
    const bar = root.querySelector('.viewer-bar');
    const top = (bar ? bar.offsetHeight : 0) + 8;
    pop.style.top = top + 'px';
    pop.style.maxHeight = `calc(100% - ${top + 8}px)`; // bis zum unteren Rand der Schreibfläche, damit unter dem Schreibfeld Platz für Treffer bleibt
    root.appendChild(pop);
    const input = pop.querySelector('input'), body = pop.querySelector('.lk-body');
    let run = 0, last = { q: '', own: [], grammar: [], dict: [], spots: [] }, shown = null;
    const spotHtml = (spots) => App.grammarSpotHtml(spots, context);

    // Ohne Offline-Wörterbuch gibt es nur eigene Wörter: direkt hier installieren (kein Seitenwechsel, geht auch im Vollbild)
    const DICT_ID = 'dict-common';
    const installHint = () => {
      const p = App.packById(DICT_ID);
      if (!p || !p.available) return '';
      return `<div class="lk-install small muted">Mehr Treffer mit dem Offline-Wörterbuch (${Math.round(p.entries / 1000)}.000 häufige Wörter, etwa ${Math.round(p.sizeKB / 1024)} MB).
        <button class="btn btn-sm btn-sec" data-lkinstall>${icon('download')} Wörterbuch installieren</button></div>`;
    };
    const install = async (btn) => {
      const box = btn.closest('.lk-install');
      btn.disabled = true;
      try {
        await App.dict.install(DICT_ID, (frac, text) => { if (box.isConnected) btn.textContent = `${Math.round(frac * 100)} % – ${text}`; });
        search();
      } catch (e) {
        console.error(e);
        if (box.isConnected) box.innerHTML = `Wörterbuch konnte nicht installiert werden: ${esc(e.message || e)}`;
      }
    };
    const list = (res) => {
      last = res; shown = null;
      if (!res.q) { body.innerHTML = '<p class="muted small">Wort eingeben – Treffer antippen, um es groß mit Strichfolge zu sehen.</p>'; return; }
      const hint = res.dictInstalled ? '' : installHint();
      // Nach „Erkennen“: was es noch nicht gibt, direkt anlegen und mit der eingekreisten Stelle verknüpfen
      const create = onLink ? `<div class="lk-new"><div class="lk-sec">Nicht dabei?</div>
        <button class="btn btn-sm ${App.SECTIONS.vocab.cls}" data-lknew="vocab">${icon('plus')} „${esc(res.q)}“ als neue Vokabel</button>
        <button class="btn btn-sm ${App.SECTIONS.grammar.cls}" data-lknew="grammar">${icon('plus')} „${esc(res.q)}“ als neue Grammatik</button>
        <button class="btn btn-sm ${App.SECTIONS.phrase.cls}" data-lknew="phrase">${icon('plus')} „${esc(res.q)}“ als neuer Ausdruck</button>
        ${newKanji(res.q) ? `<button class="btn btn-sm ${App.SECTIONS.kanji.cls}" data-lknew="kanji">${icon('plus')} „${esc(res.q.trim())}“ als neues Kanji</button>` : ''}</div>` : '';
      const any = res.own.length || res.grammar.length || res.dict.length;
      const ownHtml = res.own.length ? `<div class="lk-sec">Deine Wörter</div>${res.own.map((r, i) => rowHtml(r, i, 'own')).join('')}` : '';
      const gramHtml = res.grammar.length ? `<div class="lk-sec">Grammatik</div>${res.grammar.map((r, i) => rowHtml(r, i, 'grammar')).join('')}` : '';
      body.innerHTML = spotHtml(res.spots) + (any || (res.spots || []).length ? '' : '<p class="muted">Nichts gefunden</p>') + (res.grammarFirst ? gramHtml + ownHtml : ownHtml + gramHtml)
        + (res.dict.length ? `<div class="lk-sec">Wörterbuch</div>${res.dict.map((r, i) => rowHtml(r, i, 'dict')).join('')}` : '') + create + hint;
    };
    const search = async () => {
      const n = ++run, q = input.value.trim();
      if (q.length > 1 && App.dict.installed() && !LK.glossLoaded()) body.innerHTML = '<p class="muted">Wörterbuch wird geladen …</p>';
      const res = await LK.search(q, { after: (context && context.after) || '' });
      if (n === run) list({ q, ...res }); // veraltete Antworten verwerfen
    };
    const detail = (r) => {
      run++; // eine noch laufende Suche soll die Detailansicht nicht überschreiben
      shown = r;
      if (r.grammar) {
        body.innerHTML = `<button class="btn btn-sm btn-ghost" data-lkback>${icon('back')} Treffer</button>
          <div class="lk-gram-detail ${App.SECTIONS.grammar.cls}"><div class="lk-gram-jp" lang="ja">${esc(r.jp)}</div><div class="lk-gram-title">${esc(r.title)}</div><div class="lk-de">${esc(r.meaning)}</div></div>
          ${onLink ? `<button class="btn btn-sm btn-primary lk-link" data-lklink>${icon('link')} Mit der Stelle verknüpfen</button>` : ''}`;
        body.scrollTop = 0;
        return;
      }
      const chars = Array.from(r.jp.replace(/\s/g, '')).slice(0, MAX_CHARS);
      body.innerHTML = `<button class="btn btn-sm btn-ghost" data-lkback>${icon('back')} Treffer</button>
        <div class="lk-big">${esc(r.jp)}</div><div class="lk-kana">${esc(r.kana !== r.jp ? r.kana : '')}</div><div class="lk-de">${esc(r.meaning)}</div>${formHtml(r)}${r.form ? spotHtml(last.spots) : ''}
        ${onLink ? `<button class="btn btn-sm btn-primary lk-link" data-lklink>${icon('link')} ${r.kind === 'kanji' ? 'Mit dem Kanji verknüpfen' : r.id ? 'Mit dem Wort verknüpfen' : 'Als Vokabel speichern & verknüpfen'}</button>` : ''}
        ${onLink && newKanji(r.jp) ? `<button class="btn btn-sm lk-link ${App.SECTIONS.kanji.cls}" data-lknew="kanji" data-q="${esc(newKanji(r.jp))}">${icon('plus')} Als Kanji anlegen & verknüpfen</button>` : ''}
        <div class="lk-strokes">${chars.map(() => '<div class="lk-stroke"></div>').join('')}</div>`;
      body.scrollTop = 0;
      body.querySelectorAll('.lk-stroke').forEach((host, i) => App.stroke.animator(host, chars[i], { compact: true, autoplay: i === 0 }));
    };

    // ---------- Schreibfeld (LK.pad): der erkannte Vorschlag wird gesucht ----------
    const padBtn = pop.querySelector('[data-lkpad]'), pad = pop.querySelector('.lk-pad');
    const padClear = LK.pad(pop, (t) => { input.value = t; search(); }).clear;
    const setPad = (on) => { pad.hidden = !on; padBtn.classList.toggle('active', on); padClear(); };

    const close = () => { run++; padClear(); pop.remove(); root._lookup = null; };
    // von außen (Vorschlag aus „Erkennen“): das Schreibfeld gehört zum vorigen Wort
    const setQuery = (v) => { padClear(); input.value = v; search(); };
    const setContext = (c) => { context = c; };
    // Ziel fürs Verknüpfen wechselt mit jedem eingekreisten Wort; ohne Ziel verschwindet der Knopf
    const setLink = (fn) => { if (fn === onLink) return; onLink = fn; if (shown) detail(shown); else list(last); };
    // mit offenem Schreibfeld wird geschrieben, nicht getippt: keine Bildschirmtastatur
    const focus = () => { if (pad.hidden) input.focus(); };
    const debounced = App.debounce(search, 200);
    input.addEventListener('input', debounced);
    input.addEventListener('keydown', (e) => { if (e.key === 'Escape') { e.stopPropagation(); close(); } });
    // Eingaben im Fenster gehören nicht der Schreibfläche
    pop.addEventListener('pointerdown', (e) => e.stopPropagation());
    pop.addEventListener('click', (e) => {
      if (e.target.closest('[data-lkclose]')) { close(); return; }
      if (e.target.closest('[data-lkback]')) { list(last); return; }
      if (e.target.closest('[data-lkpad]')) { setPad(pad.hidden); App.saveSettings({ lkPad: !pad.hidden }); return; }
      if (e.target.closest('[data-lklink]')) { if (onLink && shown) onLink(shown); return; }
      const nw = e.target.closest('[data-lknew]');
      if (nw) { const q = nw.dataset.q || last.q; if (onLink && q) onLink({ create: nw.dataset.lknew, q }); return; }
      const inst = e.target.closest('[data-lkinstall]');
      if (inst) { install(inst); return; }
      const row = e.target.closest('[data-lk]');
      if (row) { const [grp, i] = row.dataset.lk.split(':'); detail(last[grp][+i]); }
    });
    root._lookup = { close, setQuery, focus, setLink, setContext };
    setPad(App.store.settings.lkPad !== false);
    setQuery(q);
    if (!q) focus();
    return root._lookup;
  };
})(window.App);
