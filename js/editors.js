/* Nihongo Techō – Formulare zum Anlegen/Bearbeiten und Mitschrift-Editor */
'use strict';
(function (App) {
  const { $, $$, esc, icon } = App;
  const JP = App.jp;

  const lastSrc = () => { try { return localStorage.getItem('nt-lastSource') || 'Genki I'; } catch (e) { return 'Genki I'; } };
  const setLastSrc = (s) => { try { localStorage.setItem('nt-lastSource', s); } catch (e) { /* egal */ } };
  // Vokabel-Formular: kurze oder ausführliche Fassung (je Gerät gemerkt); „full-only“-Felder fehlen in der kurzen
  const formShort = () => { try { return localStorage.getItem('nt-vocabForm') === 'kurz'; } catch (e) { return false; } };
  const setFormShort = (on) => { try { localStorage.setItem('nt-vocabForm', on ? 'kurz' : 'lang'); } catch (e) { /* egal */ } };

  const catChips = (list, sel, name) => `<div class="chips">${list.map(([v, l]) => `<label class="chip ${sel.includes(v) ? 'on' : ''}" style="cursor:pointer"><input type="checkbox" name="${name}" value="${v}" ${sel.includes(v) ? 'checked' : ''} hidden>${l}</label>`).join('')}</div>`;
  const val = (root, n) => { const el = root.querySelector(`[name="${n}"]`); return el ? el.value.trim() : ''; };
  const checked = (root, n) => $$(`[name="${n}"]:checked`, root).map((x) => x.value);
  const tagsOf = (s) => s.split(',').map((t) => t.trim().toLowerCase().replace(/^#/, '')).filter(Boolean);
  const autoNotate = (jp, reading) => {
    if (!jp || !reading || JP.hasNotation(jp) || !JP.hasKanji(jp)) return jp;
    const n = JP.notate(jp, reading);
    return n.startsWith('{') ? jp : n;
  };

  // Romaji → Kana live
  App.bindRomaji = (input, enabled = () => true) => {
    input.addEventListener('input', (e) => {
      if (!enabled() || e.isComposing) return;
      const pos = input.selectionStart;
      const before = input.value;
      const conv = JP.romaji(before, false);
      if (conv !== before) { input.value = conv; const d = before.length - conv.length; try { input.setSelectionRange(pos - d, pos - d); } catch (er) { /* egal */ } }
    });
    input.addEventListener('blur', () => { if (enabled()) input.value = JP.romaji(input.value, true); });
  };

  // ---------- Beispielsätze-Block ----------
  // data-en/data-had-de: englische Übersetzung (Paket) bleibt beim Speichern erhalten
  // data-furi: genaue Furigana-Notation (gespeichert, von Tatoeba oder automatisch gelesen) – gilt, solange Satz und Lesung dazu passen
  // Feld mit Knöpfen am rechten Rand: Mikrofon und Stift (js/field-input.js), dann „Zeile leeren“ (nur sichtbar, wenn etwas drinsteht)
  const exField = (input, btns = '') => `<div class="mic-field${btns ? ' ff' : ' one'}">${input}<span class="field-btns">${btns}<button type="button" class="icon-btn sm clr" data-clr title="Zeile leeren">${icon('eraser')}</button></span></div>`;
  const exRow = (ex = {}) => `<div class="ex-row" data-en="${esc(ex.en || '')}" data-had-de="${ex.de ? '1' : ''}" data-furi="${esc(ex.furi || (ex.jp && JP.hasNotation(ex.jp) ? ex.jp : ''))}"><span class="ex-side"><button type="button" class="icon-btn sm rm" data-rm-ex title="Entfernen">${icon('close')}</button><button type="button" class="icon-btn sm mv" data-mv-ex="-1" title="Nach oben">${icon('up')}</button><button type="button" class="icon-btn sm mv" data-mv-ex="1" title="Nach unten">${icon('down')}</button></span>
      ${exField(`<input class="input jp-in" data-ex="jp" placeholder="Japanisch, z. B. 毎日ご飯を食べます。" value="${esc(ex.jp && JP.hasNotation(ex.jp) ? JP.plain(ex.jp) : ex.jp || '')}">`, App.fieldBtns('ja-JP'))}
      ${exField(`<input class="input jp-in" data-ex="kana" placeholder="Lesung in Kana (füllt sich bei Kanji von selbst – ergibt Furigana)" value="${esc(ex.kana || (ex.jp && JP.hasNotation(ex.jp) ? JP.kana(ex.jp) : ''))}">`, App.fieldBtns('ja-JP', { kana: true, mic: false }))}
      ${exField(`<input class="input" data-ex="de" placeholder="Deutsche Übersetzung (füllt sich von selbst)" value="${esc(App.exMeaning(ex))}">`, App.fieldBtns('de-DE'))}
      ${exField(`<input class="input" data-ex="src" placeholder="Fundstelle (optional, z. B. NHK Easy 12.09.)" value="${esc(ex.src || '')}">`)}
      <div class="ex-note small muted" data-ex-note hidden></div></div>`;
  // Vorgeschlagener Satz (Automatisch ausfüllen, Satz vorschlagen): Lesung und Übersetzung gelten als automatisch –
  // schreibt man einen eigenen Satz hinein, kommen neue statt der alten zum vorgeschlagenen Satz stehenzubleiben
  const suggestedRow = (ex) => exRow(ex).replace('<div class="ex-row"', `<div class="ex-row" data-autokana="${esc(ex.kana || (ex.jp && JP.hasNotation(ex.jp) ? JP.kana(ex.jp) : ''))}" data-autode="${esc(App.exMeaning(ex))}"`);
  // suggest: Knopf „Satz vorschlagen“ (holt kurze Sätze zum Wort von Tatoeba, braucht Internet)
  const exBlock = (exs, suggest) => `<div class="field"><label>Beispielsätze <small class="ex-order-hint">der oberste wird beim Abfragen gezeigt</small></label><div class="stack" data-exs>${(exs && exs.length ? exs : [{}]).map(exRow).join('')}</div>
      <div class="row"><button type="button" class="btn btn-sm" data-add-ex>${icon('plus')} Beispielsatz</button>
        ${suggest ? `<button type="button" class="btn btn-sm" data-suggest-ex>${icon('sparkle')} Satz vorschlagen</button>` : ''}</div>
      ${suggest ? '<div class="sugg" data-sugg hidden></div>' : ''}</div>`;
  const bindEx = (root) => {
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-add-ex]')) { root.querySelector('[data-exs]').insertAdjacentHTML('beforeend', exRow()); App.hydrateIcons(root); }
      const rm = e.target.closest('[data-rm-ex]'); if (rm) rm.closest('.ex-row').remove();
      // Reihenfolge: der oberste Satz ist der, den Abfragen und Karteikarten zeigen
      const mv = e.target.closest('[data-mv-ex]');
      if (mv) {
        const row = mv.closest('.ex-row'), up = mv.dataset.mvEx === '-1';
        const other = up ? row.previousElementSibling : row.nextElementSibling;
        if (other) { if (up) other.before(row); else other.after(row); mv.focus(); }
      }
    });
    bindExFill(root);
    if (root.querySelector('[data-sugg]')) bindSuggest(root);
  };

  // ---------- Beispielsatz: Lesung und Übersetzung von selbst (nach dem Eintragen oder Diktieren des japanischen Satzes) ----------
  // Lesung: aus den eigenen Vokabeln und dem Offline-Wörterbuch. Übersetzung: Google Übersetzer (Internet, einmalige Zustimmung).
  const LV_BONUS = { N5: 6, N4: 5, N3: 4, N2: 3, N1: 2 };
  // Lesung eines Satzes aus eigenen Vokabeln + Offline-Wörterbuch → { furi, kana, missing } (auch für eigene Smalltalk-Fragen)
  App.sentenceReading = (jp) => {
    const LL = App.lookupLogic;
    const bonus = (e, base, r) => LV_BONUS[((window.JLPT_INDEX || {}).v || {})[App.vocabKey({ kanji: base, kana: r })]] || 0;
    return App.exfillLogic.reading(jp, { lookup: LL.combineLookups(LL.ownIndex(App.store.items.values()), App.dict.installed() ? App.dict.lookup : null), deinflect: App.deinflect, posMatches: App.posMatches, notate: JP.notate, bonus });
  };
  const bindExFill = (root, ROW = '.ex-row') => { // ROW: Zeile mit [data-ex=jp|kana|de] und [data-ex-note] (Ausdruck-Formular: .ph-fill)
    const X = App.exfillLogic;
    let declined = false; // „Nein“ zur Übersetzung gilt für dieses Formular
    const field = (row, k) => row.querySelector(`[data-ex="${k}"]`);
    const note = (row, html) => { const n = row.querySelector('[data-ex-note]'); n.hidden = !html; n.innerHTML = html || ''; };
    // frei = leer, oder es steht noch die automatische Fassung zu einem früheren Stand des Satzes drin
    const free = (row, k) => { const v = field(row, k).value.trim(); return !v || v === row.dataset['auto' + k]; };
    const setAuto = (row, k, v) => { field(row, k).value = v; row.dataset['auto' + k] = v; };
    const readKana = async (row, jp, stale) => {
      const hasDict = App.dict.installed();
      let res;
      try { res = await App.sentenceReading(jp); } catch (e) { console.error(e); return ''; }
      if (stale()) return '';
      if (res.missing.length) {
        setAuto(row, 'kana', '');
        return `Keine Lesung für <span lang="ja">${esc(res.missing.join(' '))}</span> gefunden${hasDict ? '' : ' – mit dem Offline-Wörterbuch (unter „Pakete“) klappt das meistens'}.`;
      }
      setAuto(row, 'kana', res.kana);
      row.dataset.furi = res.furi;
      return 'Lesung automatisch ausgefüllt – bitte kurz prüfen.';
    };
    const translate = async (row, jp, stale) => {
      if (navigator.onLine === false) return 'Keine Verbindung – die Übersetzung braucht Internet.';
      let de = '';
      try { de = await X.translate(jp, (u, o) => fetch(u, o)); }
      catch (e) { console.error(e); return 'Die Übersetzung ist gerade nicht erreichbar – später noch einmal oder von Hand eintragen.'; }
      if (stale() || !de || !free(row, 'de')) return '';
      setAuto(row, 'de', de);
      return 'Übersetzung von Google – bitte kurz prüfen.';
    };
    const ASK = `Soll die App die deutsche Übersetzung vorschlagen? Der Satz wird dafür an den Google Übersetzer geschickt.
      <span class="row"><button type="button" class="btn btn-sm btn-sec" data-tr-yes>Einverstanden</button><button type="button" class="btn btn-sm btn-ghost" data-tr-no>Nein</button></span>`;

    const fill = async (row, only) => {
      const jp = field(row, 'jp').value.trim();
      if (!jp || !App.lookupLogic.isJp(jp)) return;
      const my = (row._fill = (row._fill || 0) + 1);
      const stale = () => row._fill !== my || !row.isConnected || field(row, 'jp').value.trim() !== jp;
      // eigener Satz statt des vorgeschlagenen: dessen englische Übersetzung gehört nicht mehr dazu
      if (row.dataset.en && 'autode' in row.dataset && free(row, 'de')) { row.dataset.en = ''; row.dataset.hadDe = ''; }
      const msgs = [];
      if (only !== 'de' && JP.hasKanji(jp) && free(row, 'kana')) msgs.push(await readKana(row, jp, stale));
      else if (only !== 'de' && free(row, 'kana')) setAuto(row, 'kana', ''); // ohne Kanji keine Lesung nötig – alte automatische weg
      if (stale()) return;
      if (free(row, 'de') && !declined) {
        if (!App.store.settings.trConsent) return note(row, msgs.filter(Boolean).concat(ASK).join(' '));
        note(row, msgs.filter(Boolean).concat('Übersetzung wird geholt …').join(' '));
        msgs.push(await translate(row, jp, stale));
        if (stale()) return;
      }
      note(row, msgs.filter(Boolean).join(' '));
    };

    root.addEventListener('change', (e) => { if (e.target.matches(ROW + ' [data-ex="jp"]')) fill(e.target.closest(ROW)); });
    // „Zeile leeren“: mit dem japanischen Satz verschwinden auch Lesung und Übersetzung, soweit sie noch die automatischen sind
    const clear = (row, k) => {
      row._fill = (row._fill || 0) + 1; // laufendes Ausfüllen verwerfen
      if (k === 'jp') ['kana', 'de'].forEach((n) => { if (free(row, n)) field(row, n).value = ''; });
      field(row, k).value = '';
      note(row, '');
    };
    root.addEventListener('click', async (e) => {
      const clr = e.target.closest(ROW + ' [data-clr]');
      if (clr) return clear(clr.closest(ROW), clr.closest('.mic-field').querySelector('input').dataset.ex);
      const yes = e.target.closest('[data-tr-yes]'), no = e.target.closest('[data-tr-no]');
      if (!yes && !no) return;
      const row = e.target.closest(ROW);
      note(row, '');
      if (no) { declined = true; return; }
      await App.saveSettings({ trConsent: true });
      fill(row, 'de');
    });
  };

  // ---------- Satzvorschläge (Tatoeba) ----------
  const SUGG_N = 8;
  const bindSuggest = (root) => {
    const box = root.querySelector('[data-sugg]');
    let run = null; // laufende Suche: { search, shown: Map(id → Satz) }
    const row = (ex) => `<button type="button" class="sugg-row" data-take="${ex.id}"><span class="jp-s" lang="ja">${JP.ruby(ex.furi)}</span><span class="small muted">${esc(ex.de || ex.en)}</span></button>`;
    const foot = (html) => { box.querySelector('[data-sugg-foot]').innerHTML = html; };
    const load = async () => {
      const my = run;
      foot('<span class="small muted">Suche Sätze …</span>');
      let res;
      try { res = await my.search.more(SUGG_N); }
      catch (e) {
        if (my !== run) return;
        console.error(e);
        const offline = navigator.onLine === false || e instanceof TypeError;
        return foot(`<span class="small muted">${offline ? 'Keine Verbindung – Satzvorschläge brauchen Internet.' : 'Tatoeba ist gerade nicht erreichbar – später noch einmal versuchen.'}</span> <button type="button" class="btn btn-sm" data-sugg-more>Nochmal</button>`);
      }
      if (my !== run) return;
      res.list.forEach((ex) => my.shown.set(String(ex.id), ex));
      box.querySelector('[data-sugg-list]').insertAdjacentHTML('beforeend', res.list.map(row).join(''));
      if (!my.shown.size) return foot('<span class="small muted">Keine kurzen Sätze zu diesem Wort gefunden.</span>');
      foot(`${res.done ? '' : '<button type="button" class="btn btn-sm" data-sugg-more>Mehr laden</button>'}
        <span class="small muted">${res.lang === 'eng' ? 'Keine deutsche Übersetzung gefunden – englische Sätze. ' : ''}Antippen übernimmt den Satz · Quelle: <a href="https://tatoeba.org" target="_blank" rel="noopener">tatoeba.org</a> (CC BY 2.0 FR)</span>`);
    };
    root.addEventListener('click', (e) => {
      if (e.target.closest('[data-suggest-ex]')) {
        const word = val(root, 'kanji') || val(root, 'kana');
        if (!word) return App.toast('Erst das Wort eintragen (Kana oder Kanji)');
        run = { search: App.tatoeba.search(word, (u, o) => fetch(u, o)), shown: new Map() };
        box.hidden = false;
        box.innerHTML = `<div class="small"><b>Vorschläge für <span lang="ja">${esc(word)}</span></b></div><div class="sugg-list" data-sugg-list></div><div class="row" data-sugg-foot></div>`;
        load();
        return;
      }
      if (e.target.closest('[data-sugg-more]') && run) return load();
      const take = e.target.closest('[data-take]');
      if (take && run) {
        const ex = run.shown.get(take.dataset.take);
        if (!ex) return;
        const list = root.querySelector('[data-exs]');
        const empty = $$('.ex-row', list).find((r) => !r.querySelector('[data-ex="jp"]').value.trim());
        if (empty) empty.outerHTML = suggestedRow(ex); else list.insertAdjacentHTML('beforeend', suggestedRow(ex));
        App.hydrateIcons(list);
        take.remove();
      }
    });
  };
  const readEx = (root) => $$('.ex-row', root).map((r) => {
    const g = (k) => r.querySelector(`[data-ex="${k}"]`).value.trim();
    const jp = g('jp'), kana = g('kana');
    if (!jp) return null;
    const furi = r.dataset.furi || '';
    const n = furi && JP.plain(furi) === jp && JP.kana(furi) === kana ? furi : autoNotate(jp, kana);
    const t = g('de'), en = r.dataset.en || '';
    // unveränderte englische Vorbelegung nicht als Deutsch speichern
    const o = { jp: n, de: en && t === en && !r.dataset.hadDe ? '' : t };
    if (en) o.en = en;
    if (n === jp && kana) o.kana = kana;
    if (g('src')) o.src = g('src');
    return o;
  }).filter(Boolean);

  // Beispielsatz ins leere Satzfeld: der geprüfte aus dem Satz-Index der Pakete, sonst der kürzeste von Tatoeba
  // (braucht Internet; ohne bleibt das Feld leer). w = {kana, kanji, de}; status(html) zeigt die Suche an
  const autoExample = async (root, w, { status = () => {}, alive = () => root.isConnected } = {}) => {
    const noExample = () => !$$('.ex-row [data-ex="jp"]', root).some((i) => i.value.trim());
    if (!noExample() || !(w.kanji || w.kana)) return;
    let ex = await App.exampleFor({ type: 'vocab', kana: w.kana, kanji: w.kanji, de: w.de });
    if (!alive()) return;
    if (!ex && navigator.onLine !== false) {
      status('<span class="small muted">Suche einen Beispielsatz …</span>');
      try { ex = (await App.tatoeba.search(w.kanji || w.kana, (u, o) => fetch(u, o)).more(1)).list[0]; }
      catch (er) { console.error(er); }
      if (!alive()) return;
    }
    const empty = root.querySelector('[data-exs] .ex-row');
    if (ex && empty && noExample()) { empty.outerHTML = suggestedRow(ex); App.hydrateIcons(root.querySelector('[data-exs]')); }
  };

  // ---------- Automatisch ausfüllen (Vokabel-Formular, aus dem Offline-Wörterbuch) ----------
  // Wörter, die üblicherweise in Kana geschrieben werden (packs/uk-index.js, erst bei Bedarf geladen)
  let ukIds = null;
  const usuallyKana = async (id) => {
    if (!ukIds) {
      try { await App.loadScript('packs/uk-index.js'); ukIds = new Set(String(window.UK_INDEX || '').split(',')); }
      catch (e) { console.error(e); return false; }
    }
    return ukIds.has(String(id));
  };
  const AF_MAX = 8, AF_MAX_DE = 12, AF_DICT = 'dict-common', AF_FULL = 'dict-full';
  const bindAutofill = (root) => {
    const box = root.querySelector('[data-af]');
    const AL = App.autofillLogic;
    let hits = [], typed = {}, run = 0;
    // gängige Wörter zuerst: leichtes JLPT-Niveau, dann Einträge mit deutscher Bedeutung
    const LV = { N5: 6, N4: 5, N3: 4, N2: 3, N1: 2 };
    const bonus = (e) => (LV[App.jlptOf({ type: 'vocab', kanji: (e.k || [])[0] || '', kana: (e.r || [])[0] || '' })] || 0) + (e.de ? 1 : 0);
    const show = (html) => { box.hidden = false; box.innerHTML = html; App.hydrateIcons(box); };
    const hide = () => { box.hidden = true; box.innerHTML = ''; };
    const set = (name, v) => { const el = root.querySelector(`[name="${name}"]`); if (el) el.value = v; };
    // Weitere deutsche Bedeutungen unter dem Deutsch-Feld: alle außer der, die gerade drinsteht; Tippen tauscht
    let deAlts = [];
    const altBox = root.querySelector('[data-de-alts]');
    const showAlts = () => {
      if (!altBox) return;
      const now = val(root, 'de'), rest = deAlts.filter((g) => g !== now);
      altBox.hidden = !rest.length;
      altBox.innerHTML = rest.length ? `<span class="small muted">Oder:</span>${rest.map((g) => `<button type="button" class="chip" data-de-alt="${esc(g)}">${esc(g)}</button>`).join('')}` : '';
    };
    if (altBox) {
      altBox.addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-de-alt]');
        if (!b) return;
        const inp = root.querySelector('[name=de]');
        inp.value = b.dataset.deAlt;
        inp.dispatchEvent(new Event('input', { bubbles: true }));
        showAlts();
      });
      root.querySelector('[name=de]').addEventListener('input', showAlts);
    }

    const apply = async (e) => {
      const my = ++run;
      const w = AL.wordForms(e, typed, await usuallyKana(e.id));
      if (my !== run || !root.isConnected) return;
      const mp = App.mapPos(e.p || [], w.kanji || w.kana);
      const acc = App.accentOf({ type: 'vocab', kana: w.kana, kanji: w.kanji, pos: val(root, 'pos') || mp.pos });
      const cur = {};
      ['de', 'en', 'pos', 'vcls', 'accent'].forEach((n) => { cur[n] = val(root, n); });
      // Deutsch passend zur Wortart (Nomen → Übergang statt übergehen); die übrigen Bedeutungen zum Antippen
      const ger = AL.pickGerman(e.de, cur.pos || mp.pos);
      const found = AL.fill(cur, { de: ger.de, en: e.en || '', pos: mp.pos, vcls: mp.cls || '', accent: acc ? String(acc.main) : '' });
      set('kana', w.kana); set('kanji', w.kanji);
      Object.entries(found).forEach(([n, v]) => set(n, v));
      deAlts = [ger.de].concat(ger.alts).filter(Boolean);
      showAlts();
      root.querySelector('[name=pos]').dispatchEvent(new Event('change'));
      root.dispatchEvent(new Event('nt-autofilled')); // z. B. Kategorie neu raten
      const auto = root.querySelector('[name=jlpt] option[value=auto]');
      const lv = App.levelFor({ type: 'vocab', kana: w.kana, kanji: w.kanji });
      if (auto) auto.textContent = 'automatisch' + (lv ? ' (' + lv + ')' : '');
      App.toast(val(root, 'de') ? 'Aus dem Wörterbuch ausgefüllt' : 'Ausgefüllt – das Wörterbuch kennt hier nur die englische Bedeutung');
      hide();
      const alive = () => my === run && root.isConnected;
      await autoExample(root, { kana: w.kana, kanji: w.kanji, de: val(root, 'de') }, { status: show, alive });
      if (alive()) hide();
    };

    const hitRow = (e, i, uk) => {
      const w = AL.wordForms(e, typed, uk);
      return `<button type="button" class="sugg-row" data-af-pick="${i}"><span class="jp-s" lang="ja">${esc(w.kanji || w.kana)}${w.kanji ? ` <span class="small muted">${esc(w.kana)}</span>` : ''}</span><span class="small muted">${App.meaningHtml({ de: short(e.de), en: short(e.en) })}</span></button>`;
    };

    const choose = async (my, more = '') => {
      const uk = await Promise.all(hits.map((e) => usuallyKana(e.id)));
      if (my !== run || !root.isConnected) return;
      show(`<div class="small"><b>Welches Wort meinst du?</b></div><div class="sugg-list">${hits.map((e, i) => hitRow(e, i, uk[i])).join('')}</div>${more}`);
    };

    // nur das kleine Wörterbuch da: das große (alle JMdict-Wörter) gleich hier anbieten, danach weiter ausfüllen
    const fullMissing = () => {
      const full = App.packById(AF_FULL), meta = App.packMeta.cached()[AF_FULL];
      return !!full && full.available && !(meta && meta.complete);
    };
    const offerFull = (link) => {
      const full = App.packById(AF_FULL);
      return `<span class="small">Im kleinen Wörterbuch (häufige Wörter) steht das nicht. Das große Wörterbuch kennt ${Math.round(full.entries / 1000)}.000 Wörter – einmal laden, etwa ${Math.round(full.sizeKB / 1024)} MB, dann füllt die App aus.</span>
        <div class="row"><button type="button" class="btn btn-sm btn-sec" data-af-install="${AF_FULL}">${icon('download')} Großes Wörterbuch laden</button>${link}</div>`;
    };

    // Deutsch → Japanisch: ein genauer Treffer füllt gleich aus, sonst wählen; das eingetippte Deutsch bleibt stehen
    const startGerman = async (german, my) => {
      let found;
      try {
        found = AL.byGerman(await App.lookup.glossList(), german, bonus, AF_MAX_DE);
        // die Liste kennt keine Wortart – die ganzen Einträge holen
        hits = (await App.db.getMany('dict', found.list.map((e) => e.id))).filter(Boolean);
      } catch (e) { console.error(e); if (my === run) show(`<span class="small muted">Das Wörterbuch konnte nicht gelesen werden: ${esc(e.message || e)}</span>`); return; }
      if (my !== run || !root.isConnected) return;
      const wadoku = `<a class="btn btn-sm btn-ghost" href="https://www.wadoku.de/search/${encodeURIComponent(german)}" target="_blank" rel="noopener">Auf Wadoku suchen ↗</a>`;
      if (found.exact && hits.length === 1) return apply(hits[0]);
      const offer = !found.exact && fullMissing() ? offerFull(wadoku) : '';
      if (hits.length) return choose(my, offer);
      show(offer || `<span class="small muted">Kein japanisches Wort dazu im Wörterbuch gefunden – anderes deutsches Wort probieren oder von Hand ausfüllen.</span>
        <div class="row">${wadoku}</div>`);
    };

    const start = async () => {
      typed = { kana: val(root, 'kana'), kanji: val(root, 'kanji') };
      const forms = [typed.kanji, typed.kana].filter(Boolean);
      const german = forms.length ? '' : val(root, 'de'); // nur Deutsch eingetragen: das japanische Wort dazu suchen
      if (!forms.length && !german) return App.toast('Erst das Wort eintragen – auf Japanisch oder Deutsch');
      if (!App.dict.installed()) {
        const p = App.packById(AF_DICT);
        return show(`<span class="small">Zum Ausfüllen braucht die App das Offline-Wörterbuch${p && p.available ? ` (${Math.round(p.entries / 1000)}.000 häufige Wörter, etwa ${Math.round(p.sizeKB / 1024)} MB)` : ''}.</span>
          <div class="row">${p && p.available ? `<button type="button" class="btn btn-sm btn-sec" data-af-install>${icon('download')} Wörterbuch installieren</button>` : '<span class="small muted">Es lässt sich unter „Pakete“ installieren.</span>'}</div>`);
      }
      const my = ++run;
      show('<span class="small muted">Suche im Wörterbuch …</span>');
      if (german) return startGerman(german, my);
      const LL = App.lookupLogic;
      let direct = [], infl = [];
      try {
        for (const f of forms) {
          for (const list of (await App.dict.lookup(LL.dictForms(f))).values()) direct = direct.concat(list);
          // gebeugt getippt (たべます): über die Grundform suchen
          const cands = App.deinflect(f).filter((c) => c.type !== 'any');
          infl = infl.concat(LL.surfaceEntries(cands, await App.dict.lookup([...new Set(cands.map((c) => c.base))]), App.posMatches));
        }
      } catch (e) { console.error(e); if (my === run) show(`<span class="small muted">Das Wörterbuch konnte nicht gelesen werden: ${esc(e.message || e)}</span>`); return; }
      if (my !== run || !root.isConnected) return;
      hits = AL.rank(direct.length ? direct : infl, typed, bonus).slice(0, AF_MAX);
      const jisho = `<a class="btn btn-sm btn-ghost" href="${esc(App.jishoUrl(forms[0]))}" target="_blank" rel="noopener">Auf Jisho suchen ↗</a>`;
      if (!hits.length && fullMissing()) return show(offerFull(jisho));
      if (!hits.length) return show(`<span class="small muted">Nichts im Wörterbuch gefunden – Schreibweise prüfen oder von Hand ausfüllen.</span>
        <div class="row">${jisho}</div>`);
      const one = AL.sure(hits, typed);
      if (one) return apply(one);
      return choose(my);
    };

    root.addEventListener('click', async (e) => {
      if (e.target.closest('[data-autofill]')) return start();
      const pick = e.target.closest('[data-af-pick]');
      if (pick) return apply(hits[+pick.dataset.afPick]);
      const inst = e.target.closest('[data-af-install]');
      if (inst) {
        inst.disabled = true;
        try {
          await App.dict.install(inst.dataset.afInstall || AF_DICT, (frac, text) => { if (inst.isConnected) inst.textContent = `${Math.round(frac * 100)} % – ${text}`; });
          if (root.isConnected) start();
        } catch (er) {
          console.error(er);
          if (box.isConnected) show(`<span class="small muted">Wörterbuch konnte nicht installiert werden: ${esc(er.message || er)}</span>`);
        }
      }
    });
  };

  // ---------- Automatisch ausfüllen (Kanji-Formular, aus packs/kanji-index.js – erst bei Bedarf geladen) ----------
  const KAF_WORDS = 4;
  let kanjiIndex = null;
  App.kanjiIndex = async () => {
    if (!kanjiIndex) {
      try { await App.loadScript('packs/kanji-index.js'); kanjiIndex = window.KANJI_INDEX || null; }
      catch (e) { console.error(e); }
    }
    return kanjiIndex;
  };
  // Beispielwörter: zuerst eigene Vokabeln mit dem Zeichen, dann die leichtesten JLPT-Wörter
  // (Bedeutung aus dem Offline-Wörterbuch; ohne Wörterbuch bleiben nur die eigenen)
  const kanjiWords = async (ch) => {
    const KL = App.kanjiLogic, out = [], seen = new Set();
    const add = (kanji, kana, de, en) => {
      if (out.length >= KAF_WORDS || seen.has(kanji)) return;
      const jp = autoNotate(kanji, kana);
      if (!JP.hasNotation(jp) || !(de || en)) return;
      seen.add(kanji);
      const w = { jp, de: de || '' };
      if (en) w.en = en;
      out.push(w);
    };
    App.itemsOf('vocab').filter((v) => (v.kanji || '').includes(ch) && v.kana)
      .sort((a, b) => Array.from(a.kanji).length - Array.from(b.kanji).length)
      .forEach((v) => add(v.kanji, v.kana, App.firstGloss(v.de), v.en));
    if (out.length >= KAF_WORDS || !App.dict.installed()) return out;
    const cands = KL.exampleWords(ch, (window.JLPT_INDEX || {}).v, KAF_WORDS * 3).filter((w) => !seen.has(w.kanji));
    let hits = new Map();
    try { hits = await App.dict.lookup(cands.map((w) => w.kanji)); } catch (e) { console.error(e); }
    cands.forEach((w) => {
      const e = (hits.get(w.kanji) || []).find((x) => (x.r || []).some((r) => JP.toHira(r) === JP.toHira(w.kana)));
      if (e) add(w.kanji, w.kana, App.firstGloss(e.de), App.firstGloss(e.en));
    });
    return out;
  };
  // Alles, was die App über ein Zeichen weiß: { char, de, en, on, kun, strokes, words } – null, wenn der Index es nicht kennt
  App.kanjiAuto = async (ch) => {
    const e = App.kanjiLogic.entry(await App.kanjiIndex(), ch);
    return e ? Object.assign(e, { words: await kanjiWords(ch) }) : null;
  };
  // Legt ein Kanji fertig ausgefüllt in der Lernschlange an (Auswahl-Dialog „neu anlegen“); null, wenn der Index es nicht kennt
  App.createKanji = async (ch, defaults = {}) => {
    const have = App.kanjiByChar(ch);
    if (have) return have;
    const a = await App.kanjiAuto(ch);
    if (!a) return null;
    const it = Object.assign({ type: 'kanji', tags: [] }, defaults, { id: 'k-' + ch.codePointAt(0).toString(16), char: ch, de: a.de, on: a.on, kun: a.kun, strokes: a.strokes, words: a.words, mnemonic: '', marks: [] });
    if (a.en) it.en = a.en;
    const saved = await App.saveItem(it);
    await App.setCheck(saved.id, 'learn');
    // Strichfolge im Hintergrund holen (braucht Internet; ohne bleibt der Knopf auf der Kanji-Seite)
    if (navigator.onLine !== false) App.stroke.has(ch).then((ok) => ok || App.stroke.download(ch)).catch((e) => console.error(e));
    return saved;
  };
  // Einmalig je Gerät: falsche Strichzahlen eigener Kanji aus dem Index berichtigen (kanjiLogic.strokeFixes)
  App.kanjiStrokeRepair = async () => {
    if (await App.db.get('meta', 'kanjiStrokesFixed')) return 0;
    const idx = await App.kanjiIndex();
    if (!idx) return 0;
    const now = Date.now();
    const puts = App.kanjiLogic.strokeFixes(idx, Array.from(App.store.items.values())).map(([it, n]) => { it.strokes = n; it.updated = now; return it; });
    if (puts.length) { await App.db.putMany('items', puts); App.emit('items'); }
    await App.db.put('meta', { key: 'kanjiStrokesFixed', value: true });
    return puts.length;
  };
  // Formular: neues Kanji füllt sich aus, sobald das Zeichen dasteht; beim Bearbeiten nur über den Knopf.
  // Gefüllt werden leere Felder und solche, die noch den zuletzt automatisch eingetragenen Wert tragen.
  const bindKanjiAutofill = (root, isNew, onFilled) => {
    const box = root.querySelector('[data-kaf]');
    const ch = root.querySelector('[name=char]');
    const filled = {};
    let run = 0, last = '';
    const note = (html) => { box.hidden = !html; box.innerHTML = html || ''; };
    const start = async (manual) => {
      const c = App.kanjiLogic.firstKanji(ch.value);
      if (!manual && c === last) return;
      last = c;
      if (!c) { note(''); if (manual) App.toast('Erst das Kanji eintragen'); return; }
      const my = ++run;
      const a = await App.kanjiAuto(c);
      if (my !== run || !root.isConnected) return;
      if (!a) return note(`<span class="small muted">Zu <span lang="ja">${esc(c)}</span> hat die App keine Angaben – bitte von Hand ausfüllen.</span> <a class="btn btn-sm btn-ghost" href="${esc(App.jishoUrl(c))}" target="_blank" rel="noopener">Auf Jisho suchen ↗</a>`);
      const found = { de: a.de, en: a.en, on: a.on.join(', '), kun: a.kun.map(App.kanjiLogic.kunText).join(', '), strokes: String(a.strokes || ''), words: App.kanjiLogic.wordLines(a.words) };
      Object.entries(found).forEach(([n, v]) => {
        const el = root.querySelector(`[name="${n}"]`);
        const typed = el.value.trim();
        if (typed && typed !== filled[n] && typed !== el.dataset.auto && typed !== v.trim()) return; // selbst Eingetragenes bleibt (dataset.auto: Strichzahl aus der Strichfolge)
        if (v || typed) { el.value = v; filled[n] = v.trim(); }
      });
      root._autoWords = a.words; // read(): englische Bedeutung der vorgeschlagenen Wörter bleibt englisch
      const auto = root.querySelector('[name=jlpt] option[value=auto]');
      const lv = App.levelFor({ type: 'kanji', char: c });
      if (auto) auto.textContent = 'automatisch' + (lv ? ' (' + lv + ')' : '');
      note(val(root, 'de') ? '' : '<span class="small muted">Für dieses Kanji gibt es bisher nur die englische Bedeutung – Deutsch kannst du selbst eintragen.</span>');
      if (manual) App.toast('Aus dem Kanji-Index ausgefüllt');
      onFilled && onFilled(c);
    };
    root.addEventListener('click', (e) => { if (e.target.closest('[data-kanji-autofill]')) start(true); });
    if (isNew) { ch.addEventListener('input', App.debounce(() => start(false), 250)); start(false); }
  };

  // Englisch-Feld und JLPT-Niveau (auto = aus dem JLPT-Index, sonst manuell mit levelManual)
  const enLevelFields = (it) => {
    const cur = it.levelManual ? (it.level || 'ohne') : 'auto';
    const auto = App.levelFor(it);
    const opts = [['auto', 'automatisch' + (auto ? ' (' + auto + ')' : '')]].concat(App.JLPT_LEVELS.map((l) => [l, l]), [['ohne', 'ohne Niveau']]);
    return `<div class="two"><div class="field"><label>Englisch <small>z. B. aus einem JLPT-Paket</small></label><input class="input" name="en" value="${esc(it.en || '')}" placeholder="z. B. to eat"></div>
      <div class="field"><label>JLPT-Niveau</label><select class="input" name="jlpt">${opts.map(([k, l]) => `<option value="${k}" ${cur === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div></div>`;
  };
  const readEnLevel = (root, it) => {
    const en = val(root, 'en');
    if (en) it.en = en; else delete it.en;
    const lv = val(root, 'jlpt') || 'auto';
    if (lv === 'auto') { delete it.levelManual; it.level = App.levelFor(it); } // saveItem bestimmt das Niveau erneut
    else { it.level = lv === 'ohne' ? '' : lv; it.levelManual = true; }
  };
  const commonFields = (it) => `<div class="three">
      <div class="field"><label>Quelle</label><select class="input" name="source">${App.sourceOptions(it.source ?? (it.type === 'grammar' ? 'Eigene' : lastSrc()))}</select></div>
      <div class="field full-only"><label>Lektion / Kapitel</label><input class="input" name="lesson" value="${esc(it.lesson ?? '')}" placeholder="z. B. 3"></div>
      <div class="field full-only"><label>Fundstelle / Link</label><input class="input" name="sourceRef" value="${esc(it.sourceRef || '')}" placeholder="URL oder Seite"></div></div>
    <div class="field full-only"><label>Schlagwörter <small>mit Komma trennen</small></label><input class="input" name="tags" value="${esc((it.tags || []).join(', '))}" placeholder="z. B. essen, alltag"></div>`;
  const readCommon = (root, it) => {
    it.source = val(root, 'source');
    const l = val(root, 'lesson'); it.lesson = l === '' ? '' : (isNaN(+l) ? l : +l);
    it.sourceRef = val(root, 'sourceRef');
    it.tags = tagsOf(val(root, 'tags'));
    if (it.source) setLastSrc(it.source);
  };

  // ---------- Vokabel gibt es schon? (nur beim Neuanlegen) ----------
  const dupeRows = (list) => list.slice(0, 4).map(({ it }) => `<div class="dupe-row row between"><span><span lang="ja" class="jp-w">${JP.wordRuby(it)}</span> <b>${App.meaningHtml(it)}</b> ${App.srcBadge(it)}</span>
    <a class="btn btn-sm" href="${App.link(it)}" data-dupe-open>Öffnen</a></div>`).join('');
  const bindDupeWarn = (root, md) => {
    const box = root.querySelector('[data-dupe]');
    const refresh = () => {
      const list = App.autofillLogic.dupes(App.itemsOf('vocab'), { kana: val(root, 'kana'), kanji: val(root, 'kanji') });
      box.hidden = !list.length;
      if (!list.length) { box.innerHTML = ''; return; }
      const same = list.some((d) => d.kind === 'same');
      box.innerHTML = `<div class="small"><b>${same ? 'Dieses Wort gibt es schon' : 'Mit dieser Lesung gibt es schon'}</b> – du kannst es trotzdem neu anlegen.</div>${dupeRows(list)}`;
    };
    const later = App.debounce(refresh, 250);
    // capture: auch das „change“ vom automatischen Ausfüllen (bubbelt nicht) löst die Prüfung aus
    root.addEventListener('input', later); root.addEventListener('change', later, true);
    box.addEventListener('click', (e) => { if (!e.target.closest('[data-dupe-open]') || !md) return; if (App.parkHere) App.parkHere(); md.close(); }); // aus einer Kartenrunde: Runde parken
    refresh();
  };
  // beim Speichern mit den fertigen Feldern noch einmal fragen (true = speichern)
  const confirmDupe = async (it) => {
    const list = App.autofillLogic.dupes(App.itemsOf('vocab'), { kana: it.kana, kanji: it.kanji });
    if (!list.length) return true;
    const ex = list[0].it;
    const msg = list[0].kind === 'same'
      ? `„${it.kanji || it.kana}“ gibt es schon (${[App.meaning(ex).text, ex.source].filter(Boolean).join(' · ')}). Trotzdem eine zweite Karteikarte anlegen?`
      : `Mit der Lesung ${it.kana} gibt es schon: ${list.slice(0, 3).map((d) => App.itemPlain(d.it)).join(', ')}. Trotzdem neu anlegen?`;
    return App.confirm(msg, { ok: 'Trotzdem anlegen', title: 'Dieses Wort gibt es schon', danger: false });
  };

  // ---------- Formulare je Typ ----------
  const FORMS = {};
  // Partikel-Muster im Formular: als Klartext „人に会う = jemanden treffen“, eine Zeile je Muster
  const useLine = (u) => `${JP.plain(JP.useText(u.jp))}${u.de ? ' = ' + u.de : ''}`;
  const useLines = (it) => App.usesOf(it).map(useLine).join('\n');
  // Beschriftung des Felds: Verben „Mit Partikel“, alle anderen Wörter „So verwendet man es“
  const useLabel = (pos) => (pos === 'verb'
    ? { t: 'Mit Partikel', ex: '人に会う = jemanden treffen' }
    : { t: 'So verwendet man es', ex: '一面の雪 = alles voller Schnee' });
  // Lesung eines Nomens im Muster: aus den eigenen Vokabeln, sonst die üblichen Platzhalter
  const useLookup = (w) => { const hit = App.itemsOf('vocab').find((x) => x.kanji === w && x.kana); return hit ? hit.kana.replace(/[〜～]/g, '') : ({ 人: 'ひと', 物: 'もの', 所: 'ところ', 何: 'なに' })[w] || ''; };
  // Feld lesen: unveränderte Zeilen behalten ihre Notation, geänderte werden neu zerlegt. Geändert oder geleert = useHand,
  // dann füllt die App (verb-logic) nichts mehr nach.
  const readUse = (root, it) => {
    const ta = root.querySelector('[name=vuse]');
    if (!ta) return;
    const old = root._use || []; // Stand beim Öffnen, auch Muster aus der Tabelle (App.usage)
    const before = old.map(useLine).join('\n');
    const now = ta.value.split('\n').map((l) => l.trim()).filter(Boolean);
    if (now.join('\n') === before.split('\n').map((l) => l.trim()).filter(Boolean).join('\n')) return; // nichts geändert
    const verb = { kanji: it.kanji, kana: it.kana };
    it.use = now.map((l) => {
      const keep = old.find((u) => useLine(u).trim() === l);
      if (keep) { const k = { jp: keep.jp, de: keep.de || '' }; return k; }
      const i = l.search(/[=＝]/);
      const jp = (i < 0 ? l : l.slice(0, i)).trim(), de = i < 0 ? '' : l.slice(i + 1).trim();
      return { jp: it.pos === 'verb' ? JP.useParse(jp, verb, useLookup) : App.usage.parse(jp, verb, useLookup), de };
    }).filter((u) => u.jp);
    it.useHand = true;
  };
  FORMS.vocab = {
    html: (it) => {
      const short = formShort();
      return `<div class="form${short ? ' form-short' : ''}">
      <div class="row form-mode"><div class="seg" data-form-mode>${[['kurz', 'Kurz'], ['lang', 'Ausführlich']].map(([k, l]) => `<button type="button" class="${short === (k === 'kurz') ? 'on' : ''}" data-v="${k}">${l}</button>`).join('')}</div></div>
      ${(it.contexts || []).length && !it._existing ? `<div class="ctx"><div class="small"><b>Kontext aus ${esc(it.contexts[0].label || 'deiner Mitschrift')}</b> – wird mit dem Wort gespeichert</div><div class="jp-s" lang="ja">${esc(it.contexts[0].text || '')}</div></div>` : ''}
      <div class="two"><div class="field"><label>Lesung (Kana) * <small><label><input type="checkbox" data-romaji checked> Romaji → かな</label></small></label>
        ${App.fieldBox(`<input class="input jp-in" name="kana" value="${esc(it.kana || '')}" placeholder="z. B. taberu → たべる" autofocus>`, 'ja-JP', { kana: true })}</div>
      <div class="field"><label>Kanji-Schreibweise</label>${App.fieldBox(`<input class="input jp-in" name="kanji" value="${esc(it.kanji || '')}" placeholder="z. B. 食べる">`, 'ja-JP')}</div></div>
      <div class="row"><button type="button" class="btn btn-sm btn-sec" data-autofill>${icon('sparkle')} Automatisch ausfüllen</button>
        <span class="small muted">Wort auf Japanisch oder Deutsch eintippen – das Wörterbuch füllt die leeren Felder aus.</span></div>
      <div class="sugg" data-af hidden></div>
      ${!it._existing ? '<div class="dupe-warn" data-dupe hidden></div>' : ''}
      <div class="two"><div class="field"><label>Deutsch *</label>${App.fieldBox(`<input class="input" name="de" value="${esc(it.de || '')}" placeholder="z. B. essen / die Schule">`, 'de-DE')}<div class="de-alts" data-de-alts hidden></div></div>
      <div class="field full-only"><label>Wortart</label><div class="row" style="gap:10px;flex-wrap:nowrap"><select class="input" name="pos" style="flex:1;min-width:0"><option value="">–</option>${Object.entries(App.POS).map(([k, l]) => `<option value="${k}" ${it.pos === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
        <label class="row small" style="gap:6px;flex-wrap:nowrap;white-space:nowrap;cursor:pointer" title="Zusätzlich zur Wortart: Lautwort wie ドキドキ, わくわく (オノマトペ). Hakt sich beim Eintippen von selbst an."><input type="checkbox" name="kategorie" ${App.ono && (it._existing ? App.ono.has(it) : App.onoIs && App.onoIs(it)) ? 'checked' : ''}> ＋ Onomatopoesie</label></div></div></div>
      <div class="field full-only" data-vuse-field><label><span data-vuse-t>${useLabel(it.pos).t}</span> <small>eine Zeile je Muster: <span data-vuse-ex>${useLabel(it.pos).ex}</span> · Lesungen ergänzt die App</small></label>
        <textarea class="input jp-in" name="vuse" rows="2" placeholder="${useLabel(it.pos).ex}">${esc(useLines(it))}</textarea>
        ${(it.use || []).some((u) => u && u.src === 'satz') ? '<div class="small muted">Aus deinem Beispielsatz übernommen – du kannst es ändern.</div>' : ''}</div>
      <div class="full-only">${enLevelFields(it)}</div>
      <div class="field full-only"><label>Pitch Accent <small>0 = flach, 1 = Abfall nach der 1. More … · leer = automatisch</small></label><input class="input" name="accent" inputmode="numeric" style="max-width:120px" value="${esc(it.accent ?? '')}" placeholder="auto"></div>
      ${exBlock(it.examples, true)}
      ${commonFields(it)}
      <div class="field"><label>Eigene Notizen</label>${App.fieldBox(`<textarea class="input" name="notes" rows="2">${esc(it.notes || '')}</textarea>`, 'de-DE')}</div>
      ${!it._existing ? `<div class="field"><label>Lernstand</label><select class="input" name="check">${[['learn', '◐ In die Lernschlange (neues Wort)'], ['known', '● Kann ich schon']].map(([k, l]) => `<option value="${k}" ${(it._check || 'learn') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}
      <input type="hidden" name="vcls" value="${esc((it.v || {}).cls || '')}"></div>`;
    },
    bind: (root, it, md) => {
      bindEx(root);
      if (!it._existing) bindDupeWarn(root, md);
      // Stand vor dem Bearbeiten: daran erkennt read, ob die Satzbau-Angaben bleiben dürfen
      root._use = App.usesOf(it).map((u) => Object.assign({}, u));
      root._old = it._existing ? { pos: it.pos || '', de: it.de || '', cat: it.cat, n: it.n, v: it.v, a: it.a, t: it.t } : null;
      const form = root.querySelector('.form');
      root.querySelector('[data-form-mode]').onclick = (e) => {
        const b = e.target.closest('button'); if (!b) return;
        const on = b.dataset.v === 'kurz';
        setFormShort(on); form.classList.toggle('form-short', on);
        $$('[data-form-mode] button', root).forEach((x) => x.classList.toggle('on', x === b));
      };
      const kana = root.querySelector('[name=kana]');
      const rj = root.querySelector('[data-romaji]');
      App.bindRomaji(kana, () => rj.checked);
      const pos = root.querySelector('[name=pos]');
      bindAutofill(root);
      // neu und mit vorbelegtem Wort geöffnet (Wörterbuch, Eingang, Mitschrift): gleich einen Beispielsatz vorschlagen
      if (!it._existing) autoExample(root, it).catch((e) => console.error(e));
      // Wortart raten
      kana.addEventListener('blur', () => {
        if (pos.value) return;
        const de = val(root, 'de');
        if (/^(der|die|das) /i.test(de)) pos.value = 'noun';
        else if (/(る|う|く|ぐ|す|つ|ぬ|ぶ|む)$/.test(kana.value) && /^[a-zäöüß]+(en|n)$/.test(de)) pos.value = 'verb';
      });
      root.querySelector('[name=de]').addEventListener('blur', () => { if (!pos.value && /^(der|die|das) /i.test(val(root, 'de'))) pos.value = 'noun'; });
      // Muster-Feld: Beschriftung und Beispiel folgen der Wortart
      const vuse = root.querySelector('[data-vuse-field]');
      if (vuse) {
        const showUse = () => {
          const l = useLabel(pos.value);
          vuse.querySelector('[data-vuse-t]').textContent = l.t;
          vuse.querySelector('[data-vuse-ex]').textContent = l.ex;
          vuse.querySelector('[name=vuse]').placeholder = l.ex;
        };
        pos.addEventListener('change', showUse);
        kana.addEventListener('blur', showUse);
        root.addEventListener('nt-autofilled', showUse);
      }
      // Häkchen „＋ Onomatopoesie“ bei der Wortart: folgt dem eingetippten Wort, bis man es selbst umstellt
      const cat = root.querySelector('[name=kategorie]');
      if (cat && App.onoIs) {
        let own = false;
        cat.addEventListener('change', () => { own = true; });
        const guess = () => { if (!own) cat.checked = App.onoIs({ type: 'vocab', kana: val(root, 'kana'), kanji: val(root, 'kanji') }); };
        ['input', 'change'].forEach((ev) => { kana.addEventListener(ev, guess); root.querySelector('[name=kanji]').addEventListener(ev, guess); });
        root.addEventListener('nt-autofilled', guess);
      }
    },
    read: (root, it) => {
      it.kana = val(root, 'kana'); it.kanji = val(root, 'kanji'); it.de = val(root, 'de'); it.pos = val(root, 'pos');
      if (!it.kana && !it.kanji) throw new Error('Bitte die Lesung (Kana) oder Kanji eingeben.');
      if (!it.kana) it.kana = it.kanji;
      if (App.readAccent && root.querySelector('[name=accent]')) {
        const accent = App.readAccent(val(root, 'accent'), it.kana);
        if (accent === undefined) delete it.accent; else it.accent = accent;
      }
      readEnLevel(root, it);
      if (!it.de && !it.en) throw new Error('Bitte die deutsche (oder englische) Bedeutung eingeben.');
      it.examples = readEx(root);
      readUse(root, it);
      it.notes = val(root, 'notes');
      if (root.querySelector('[name=check]')) it._check = val(root, 'check');
      readCommon(root, it);
      // Häkchen Onomatopoesie entscheidet (gesetzt oder bewusst leer) – danach setzt der Start das Schlagwort nicht neu
      const cat = root.querySelector('[name=kategorie]');
      if (cat && App.ono) {
        const tags = (it.tags || []).filter((t) => t !== App.ono.TAG && t !== App.ono.OLD_TAG);
        it.tags = cat.checked ? tags.concat(App.ono.TAG) : tags;
        it.onoAuto = true;
      }
      // Satzbau-Angaben für die Übersetzungsübungen: automatisch (Verbklasse aus dem Wörterbuch, wenn ausgefüllt wurde)
      App.autofillLogic.sentenceData(it, root._old, { nounDe: JP.nounDe, cls: val(root, 'vcls') });
    },
  };
  FORMS.grammar = {
    html: (it) => `<div class="form">
      <div class="two"><div class="field"><label>Titel *</label>${App.fieldBox(`<input class="input" name="title" value="${esc(it.title || '')}" placeholder="z. B. Wunsch mit 〜たい" autofocus>`, 'de-DE')}</div>
      <div class="field"><label>Muster (Japanisch)</label>${App.fieldBox(`<input class="input jp-in" name="jp" value="${esc(it.jp || '')}" placeholder="〜たいです">`, 'ja-JP')}</div></div>
      <div class="field"><label>Kurz gesagt</label>${App.fieldBox(`<input class="input" name="summary" value="${esc(it.summary || '')}" placeholder="Ein Satz, wofür man es braucht">`, 'de-DE')}</div>
      <div class="field"><label>Aufbau <small>eine Zeile pro Regel</small></label><textarea class="input jp-in" name="structure" rows="2" placeholder="Verbstamm + たいです">${esc((it.structure || []).join('\n'))}</textarea></div>
      <div class="field"><label>Erklärung <small>**fett**, *kursiv*, Listen mit „- “, Furigana: 漢字[かんじ]</small></label>${App.fieldBox(`<textarea class="input" name="explanation" rows="7">${esc(it.explanation || '')}</textarea>`, 'de-DE')}</div>
      ${exBlock(it.examples)}
      <div class="field"><label>Stolperfallen <small>eine pro Zeile</small></label><textarea class="input" name="pitfalls" rows="2">${esc((it.pitfalls || []).join('\n'))}</textarea></div>
      ${commonFields(it)}
      <details class="adv"><summary>${icon('sparkle')}&nbsp; Übungsmuster (für Fortgeschrittene)</summary>
        <div class="hint" style="margin-bottom:8px">JSON-Liste. Beispiel: <code>[{"slots":{"A":{"pos":"noun","cat":["ort"]}},"jp":"{A}へ行[い]きます。","de":"Ich gehe {A:zu}."}]</code> – Details in DATA-SPEC.md.</div>
        <textarea class="input" name="patterns" rows="5" style="font-family:Consolas,monospace;font-size:13px">${esc(it.patterns && it.patterns.length ? JSON.stringify(it.patterns, null, 1) : '')}</textarea></details></div>`,
    bind: (root) => bindEx(root),
    read: (root, it) => {
      it.title = val(root, 'title');
      if (!it.title) throw new Error('Bitte einen Titel eingeben.');
      it.jp = val(root, 'jp'); it.summary = val(root, 'summary');
      it.structure = val(root, 'structure').split('\n').map((s) => s.trim()).filter(Boolean);
      it.explanation = root.querySelector('[name=explanation]').value;
      it.examples = readEx(root);
      it.pitfalls = val(root, 'pitfalls').split('\n').map((s) => s.trim()).filter(Boolean);
      readCommon(root, it);
      const p = val(root, 'patterns');
      if (p) { try { it.patterns = JSON.parse(p); } catch (e) { throw new Error('Übungsmuster: ungültiges JSON – ' + e.message); } } else it.patterns = [];
    },
  };
  FORMS.kanji = {
    html: (it) => `<div class="form">
      <div class="three"><div class="field"><label>Kanji *</label><input class="input" name="char" maxlength="2" value="${esc(it.char || '')}" style="font-family:var(--font-kanji);font-size:30px;height:60px;text-align:center" autofocus></div>
      <div class="field" style="grid-column:span 2"><label>Deutsch *</label>${App.fieldBox(`<input class="input" name="de" value="${esc(it.de || '')}" placeholder="z. B. Tag, Sonne">`, 'de-DE')}</div></div>
      <div class="row"><button type="button" class="btn btn-sm btn-sec" data-kanji-autofill>${icon('sparkle')} Automatisch ausfüllen</button>
        <span class="small muted">${it._existing ? 'Füllt die leeren Felder aus.' : 'Kanji eintragen – der Rest füllt sich von selbst aus.'}</span></div>
      <div class="sugg" data-kaf hidden></div>
      ${enLevelFields(it)}
      <div class="three"><div class="field"><label>On-Lesungen <small>Katakana, mit Komma</small></label><input class="input jp-in" name="on" value="${esc((it.on || []).join(', '))}" placeholder="ニチ, ジツ"></div>
      <div class="field"><label>Kun-Lesungen <small>Hiragana, Angehängtes in Klammern</small></label><input class="input jp-in" name="kun" value="${esc((it.kun || []).map(App.kanjiLogic.kunText).join(', '))}" placeholder="ひ, おお(きい)"></div>
      <div class="field"><label>Striche</label><input class="input" name="strokes" type="number" min="1" max="40" value="${esc(it.strokes || '')}"></div></div>
      <div class="field"><label>Beispielwörter <small>eine Zeile: 日本[にほん] = Japan</small></label><textarea class="input jp-in" name="words" rows="3">${esc((it.words || []).map((w) => `${w.jp} = ${App.meaning(w).text}`).join('\n'))}</textarea></div>
      <div class="field"><label>Eselsbrücke</label>${App.fieldBox(`<input class="input" name="mnemonic" value="${esc(it.mnemonic || '')}">`, 'de-DE')}</div>
      <div class="field"><label>Markierungen</label>${catChips(App.kanjiMarks().map((m) => [esc(m), esc(m)]), (it.marks || []).map(esc), 'kmark')}</div>
      ${!it._existing ? `<div class="field"><label>Lernstand</label><select class="input" name="check">${[['learn', '◐ In die Lernschlange'], ['known', '● Kann ich schon']].map(([k, l]) => `<option value="${k}">${l}</option>`).join('')}</select></div>` : ''}
      ${commonFields(it)}
      <div class="card row between" style="box-shadow:none;background:var(--murasaki-soft);border-color:transparent;padding:12px 16px">
        <div><b>Strichfolge</b> <span class="small muted">(Quelle: KanjiVG)</span><div class="small" data-kvg-msg>Kanji oben eingeben …</div></div>
        <button type="button" class="btn btn-sm btn-sec" data-kvg-dl hidden>${icon('download')} Strichfolge herunterladen</button></div>
      <div class="hint">Eigene GIFs/Videos zur Strichfolge kannst du zusätzlich auf der Kanji-Seite hinzufügen.</div></div>`,
    bind: (root, it) => {
      const ch = root.querySelector('[name=char]');
      const msg = root.querySelector('[data-kvg-msg]');
      const btn = root.querySelector('[data-kvg-dl]');
      const strokes = root.querySelector('[name=strokes]');
      const cur = () => App.kanjiLogic.firstKanji(ch.value); // nicht die Kana beim Tippen (あき → あ hätte 3 Striche eingetragen)
      const check = async () => {
        const c = cur();
        btn.hidden = true;
        if (!c) { msg.textContent = 'Kanji oben eingeben …'; return; }
        const p = await App.stroke.get(c);
        if (c !== cur()) return;
        if (p) { msg.innerHTML = `✓ vorhanden – ${p.length} Striche`; if (!strokes.value || strokes.value === strokes.dataset.auto) strokes.value = strokes.dataset.auto = String(p.length); }
        else { msg.textContent = 'Noch nicht gespeichert – zum Laden auf den Button tippen (Internet nötig).'; btn.hidden = false; }
      };
      ch.addEventListener('input', App.debounce(check, 250));
      btn.onclick = async () => { const c = cur(); const r = await App.stroke.downloadInto(btn, c, msg); if (r.ok) check(); };
      check();
      // nach dem Ausfüllen: fehlende Strichfolge gleich mitladen (je Zeichen ein Versuch, braucht Internet)
      const tried = new Set();
      bindKanjiAutofill(root, !it._existing, async (c) => {
        if (tried.has(c) || navigator.onLine === false || (await App.stroke.has(c))) return;
        tried.add(c);
        if (c !== cur() || !root.isConnected) return;
        btn.hidden = true; msg.textContent = 'Lade die Strichfolge …';
        const r = await App.stroke.download(c);
        if (!root.isConnected || c !== cur()) return;
        if (r.ok) check(); else { msg.textContent = r.error; btn.hidden = false; }
      });
    },
    read: (root, it) => {
      it.char = val(root, 'char').slice(0, 1);
      if (!it.char) throw new Error('Bitte ein Kanji eingeben.');
      it.de = val(root, 'de');
      readEnLevel(root, it);
      if (!it.de && !it.en) throw new Error('Bitte die deutsche (oder englische) Bedeutung eingeben.');
      it.id = it.id || 'k-' + it.char.codePointAt(0).toString(16);
      if (!it._existing && App.item(it.id)) throw new Error('Dieses Kanji gibt es schon – öffne es und bearbeite es dort.');
      it.on = val(root, 'on').split(/[,、\s]+/).filter(Boolean).map(JP.toKata);
      it.kun = val(root, 'kun').split(/[,、\s]+/).map(App.kanjiLogic.kunRaw).filter(Boolean);
      it.strokes = +val(root, 'strokes') || (window.KVG && window.KVG[it.char] ? window.KVG[it.char].length : '');
      // Eingabe landet in de; englische Bedeutung bleibt erhalten (unverändertes Englisch wird nicht zu Deutsch)
      const oldW = new Map((root._autoWords || []).concat(it.words || []).map((w) => [w.jp, w]));
      it.words = val(root, 'words').split('\n').map((l) => {
        const [a, ...b] = l.replace(/＝/g, '=').split('=');
        if (!a || !a.trim()) return null;
        const jp = a.trim(), t = b.join('=').replace(/^[\s=]+|[\s=]+$/g, ''), o = oldW.get(jp) || {};
        const w = { jp, de: o.en && !o.de && t === o.en ? '' : t };
        if (o.en) w.en = o.en;
        return w;
      }).filter(Boolean);
      it.mnemonic = val(root, 'mnemonic');
      it.marks = checked(root, 'kmark').map((m) => new DOMParser().parseFromString(m, 'text/html').documentElement.textContent);
      if (root.querySelector('[name=check]')) it._check = val(root, 'check');
      readCommon(root, it);
    },
  };
  // ---------- Ausdruck: ein Wort austauschbar (Karte Deutsch → Japanisch wechselt es jedes Mal, js/pattern-card-logic.js) ----------
  const slotFields = (it) => {
    const s = it.slot || {};
    return `<details class="adv" data-slot ${s.w ? 'open' : ''}><summary>Wort austauschbar machen <small class="muted">&nbsp;– die Karte fragt jedes Mal mit einem anderen Wort ab</small></summary><div class="form" style="margin-top:10px">
      <div class="two"><div class="field"><label>Austauschbares Wort <small>so wie es im Ausdruck steht</small></label><input class="input jp-in" name="slotw" value="${esc(s.w || '')}" placeholder="ペット"></div>
      <div class="field"><label>Auf Deutsch <small>so wie es im deutschen Satz steht</small></label><input class="input" name="slotde" value="${esc(s.de || '')}" placeholder="ein Haustier"></div></div>
      <div class="field"><label>Auch mit <small>ein Wort pro Zeile: 犬 = den Hund · ohne „=“ kommt das Deutsch aus deinen Vokabeln</small></label><textarea class="input jp-in" name="slotalts" rows="3" placeholder="犬 = den Hund&#10;子ども = die Kinder">${esc((s.alts || []).map((a) => `${JP.plain(a.jp)} = ${a.de || ''}`).join('\n'))}</textarea></div>
    </div></details>`;
  };
  // eigene Vokabel zu einer Schreibung (Kanji oder Kana)
  const ownWord = (w) => App.itemsOf('vocab').find((v) => v.kanji === w || (!v.kanji && v.kana === w)) || App.itemsOf('vocab').find((v) => v.kana === w);
  const bindSlot = (root) => {
    const alts = root.querySelector('[name=slotalts]'), sde = root.querySelector('[name=slotde]'), sw = root.querySelector('[name=slotw]');
    if (!alts) return;
    sw.addEventListener('change', () => { const v = ownWord(sw.value.trim()); if (v && !sde.value.trim()) sde.value = v.de || ''; });
    alts.addEventListener('change', () => {
      alts.value = alts.value.split('\n').map((l) => {
        if (!l.trim() || /[=＝]/.test(l)) return l;
        const v = ownWord(l.trim());
        return v && v.de ? `${l.trim()} = ${v.de}` : l;
      }).join('\n');
    });
  };
  const readSlot = (root, it) => {
    const w = val(root, 'slotw');
    if (!w) { delete it.slot; return; }
    if (!App.patternCard.locate(it.jp, w)) throw new Error(`Das austauschbare Wort „${w}“ steht so nicht im Ausdruck.`);
    const alts = val(root, 'slotalts').split('\n').map((l) => {
      const [a, ...b] = l.replace(/＝/g, '=').split('=');
      const jp = (a || '').trim();
      if (!jp) return null;
      const v = ownWord(jp);
      return { jp: v && v.kanji && v.kana && JP.hasKanji(jp) ? JP.notate(v.kanji, v.kana) : jp, de: b.join('=').trim() || (v && v.de) || '' };
    }).filter(Boolean);
    it.slot = { w, de: val(root, 'slotde'), alts };
  };
  FORMS.phrase = {
    html: (it) => {
      const groups = App.phraseGroups();
      if (it.group && !groups.includes(it.group)) groups.push(it.group);
      const cur = it.group || App.parseHash().query.g || groups[0] || '';
      return `<div class="form">
      <div class="field"><label>Gruppe *</label><select class="input" name="group">${groups.map((g) => `<option ${g === cur ? 'selected' : ''}>${esc(g)}</option>`).join('')}<option value="__new">＋ Neue Gruppe …</option></select></div>
      <div class="ph-fill"><div class="two"><div class="field"><label>Japanisch *</label>${App.fieldBox(`<input class="input jp-in" name="jp" data-ex="jp" value="${esc(it.jp ? JP.plain(it.jp) : '')}" placeholder="月曜日">`, 'ja-JP')}</div>
      <div class="field"><label>Lesung <small>ergibt Furigana</small></label>${App.fieldBox(`<input class="input jp-in" name="kana" data-ex="kana" value="${esc(it.jp && JP.hasNotation(it.jp) ? JP.kana(it.jp) : '')}" placeholder="げつようび">`, 'ja-JP', { kana: true })}</div></div>
      <div class="field"><label>Deutsch *</label>${App.fieldBox(`<input class="input" name="de" data-ex="de" value="${esc(it.de || '')}">`, 'de-DE')}</div>
      <div class="small muted ex-note" data-ex-note hidden></div></div>
      ${slotFields(it)}
      <div class="field"><label>Hinweis / Merkhilfe</label>${App.fieldBox(`<input class="input" name="note" value="${esc(it.note || '')}">`, 'de-DE')}</div>
      ${commonFields(it)}
      ${!it._existing ? `<div class="field"><label>Lernstand</label><select class="input" name="check">${[['learn', '◐ In die Lernschlange'], ['known', '● Kann ich schon']].map(([k, l]) => `<option value="${k}" ${(it._check || 'learn') === k ? 'selected' : ''}>${l}</option>`).join('')}</select></div>` : ''}</div>`;
    },
    bind: (root, it) => {
      bindExFill(root, '.ph-fill');
      bindSlot(root);
      // aus dem Tagebuch/Unterricht markiert: Lesung und Übersetzung gleich vorschlagen
      const jpIn = root.querySelector('[name=jp]');
      if (!it._existing && jpIn.value.trim() && !root.querySelector('[name=de]').value.trim()) setTimeout(() => jpIn.dispatchEvent(new Event('change', { bubbles: true })), 0);
      const sel = root.querySelector('[name=group]');
      let last = sel.value;
      sel.addEventListener('change', async () => {
        if (sel.value !== '__new') { last = sel.value; return; }
        const g = await App.newPhraseGroup();
        if (!g) { sel.value = last; return; }
        if (![...sel.options].some((o) => o.value === g)) sel.insertBefore(new Option(g, g), sel.lastElementChild);
        sel.value = last = g;
      });
    },
    read: (root, it) => {
      it.group = val(root, 'group');
      if (!it.group || it.group === '__new') it.group = 'Sonstiges';
      const jp = val(root, 'jp'); const kana = val(root, 'kana');
      if (!jp) throw new Error('Bitte den japanischen Ausdruck eingeben.');
      // unverändert: vorhandene Furigana behalten (z. B. aus einem übernommenen Beispielsatz – die sitzen genauer als neu ausgerichtete)
      const same = it.jp && JP.hasNotation(it.jp) && JP.plain(it.jp) === jp && JP.kana(it.jp) === kana;
      it.jp = same ? it.jp : autoNotate(jp, kana);
      it.de = val(root, 'de'); it.note = val(root, 'note');
      readSlot(root, it);
      if (root.querySelector('[name=check]')) it._check = val(root, 'check');
      if (!it.order) it.order = App.itemsOf('phrase').filter((p) => p.group === it.group).length + 1;
      readCommon(root, it);
    },
  };

  // ---------- Editor-Modal ----------
  // opts: {type, item, defaults, onSaved, title, single} – single: ohne „Speichern & weiter“ (z. B. Übernahme aus dem Wörterbuch)
  App.editItem = ({ type, item, defaults = {}, onSaved, title, single } = {}) => {
    const isNew = !item;
    const it = item ? JSON.parse(JSON.stringify(item)) : Object.assign({ type }, defaults);
    if (item) { it._existing = true; if (item._seed) { it._seed = true; } }
    type = it.type;
    const F = FORMS[type];
    const sec = App.SECTIONS[type];
    const body = document.createElement('div');
    body.className = sec.cls;
    body.innerHTML = F.html(it);
    const md = App.modal({
      title: title || (isNew ? `Neu: ${sec.one}` : `${sec.one} bearbeiten`), body, wide: type === 'grammar',
      foot: `${!isNew ? `<button class="btn btn-ghost btn-danger" data-del>${icon('trash')} Löschen</button>` : ''}<span class="grow"></span><button class="btn" data-no>Abbrechen</button>${isNew && !single ? '<button class="btn" data-ok-more>Speichern & weiter</button>' : ''}<button class="btn btn-primary" data-ok>${icon('check')} Speichern</button>`,
    });
    // schon bestätigt (Mitschrift: „Trotzdem neu anlegen“) → beim Speichern nicht noch einmal fragen
    const dupeOk = !!it._dupeOk; delete it._dupeOk;
    F.bind(body, it, md);
    const save = async (more) => {
      try {
        F.read(body, it);
        if (item && item._de && it.de !== item.de) delete it._de; // Deutsch von Hand geändert: gehört jetzt dem Nutzer, kein Abgleich überschreibt es
        if (type === 'vocab' && isNew && !dupeOk && !(await confirmDupe(it))) return;
        delete it._existing;
        const chk = it._check; delete it._check;
        if (type === 'kanji' && isNew) it.id = 'k-' + it.char.codePointAt(0).toString(16);
        const saved = await App.saveItem(it);
        if ((type === 'vocab' || type === 'kanji' || type === 'phrase') && isNew && chk && chk !== 'unchecked') await App.setCheck(saved.id, chk);
        // von Hand eingetippt, in keinem Paket: den Satz im Hintergrund von Tatoeba nachtragen
        if (type === 'vocab' && isNew && App.exampleLater) App.exampleLater(saved.id).catch((e) => console.error(e));
        App.toast(isNew ? `${sec.one} gespeichert` : 'Änderungen gespeichert');
        onSaved && onSaved(saved);
        md.close();
        if (more) App.editItem({ type, defaults: Object.assign({}, defaults, { source: saved.source, lesson: saved.lesson, sourceRef: saved.sourceRef, tags: saved.tags, group: saved.group, _dupeOk: undefined }), onSaved, title });
        else if (isNew && !onSaved) App.go(App.link(saved));
      } catch (e) { App.toast(e.message); }
    };
    md.el.querySelector('[data-ok]').onclick = () => save(false);
    const om = md.el.querySelector('[data-ok-more]'); if (om) om.onclick = () => save(true);
    md.el.querySelector('[data-no]').onclick = md.close;
    const del = md.el.querySelector('[data-del]');
    if (del) del.onclick = async () => {
      if (await App.confirm(`„${App.itemPlain(item)}“ wirklich löschen?`)) { await App.deleteItem(item.id); md.close(); App.toast('Gelöscht'); App.go(sec.route); }
    };
    return md;
  };

  // ---------- Wörterbuch-Treffer (Satzerkennung, Suche) ----------
  // h = {entry, surface?, base?, rules?}; rules = Beugung der Stelle (App.formNote). Der Eintrag selbst wird nie ein Lerneintrag – nur über „Als Vokabel übernehmen“ + Speichern
  const short = (s) => (s && s.length > 90 ? s.slice(0, 88).trim() + ' …' : s || '');
  App.dictHitHtml = (h, i) => {
    const e = h.entry;
    const d = App.dictVocabDefaults(e, [h.surface, h.base]);
    const w = d.kanji || d.kana;
    const inSent = h.surface && h.surface !== w && h.surface !== d.kana ? `<span class="small muted"> · im Text: <span lang="ja">${esc(h.surface)}</span>${App.formNote(h.rules) ? ' · ' + esc(App.formNote(h.rules)) : ''}</span>` : '';
    return `<div class="dict-hit row" style="gap:8px;flex-wrap:wrap;align-items:center;padding:6px 0;border-top:1px solid var(--line)">
      <span class="grow" style="min-width:180px"><b lang="ja" style="font-size:17px">${esc(w)}</b>${d.kanji ? ` <span lang="ja" class="small muted">${esc(d.kana)}</span>` : ''} ${App.levelBadge({ level: d.level })}${inSent}
        <div class="small" title="${esc(e.de || e.en || '')}">${App.meaningHtml({ de: short(e.de), en: short(e.en) })}</div></span>
      <button type="button" class="btn btn-sm btn-sec" data-adopt="${i}">${icon('plus')} Als Vokabel übernehmen</button>
      <a class="btn btn-sm btn-ghost" href="${esc(App.jishoUrl(h.base || h.surface || w))}" target="_blank" rel="noopener">Auf Jisho öffnen ↗</a></div>`;
  };
  // Öffnet den Vokabel-Editor vorbelegt mit dem Wörterbucheintrag; extra z. B. {examples, source}
  App.adoptDictEntry = (h, { extra, onSaved } = {}) => {
    const defaults = Object.assign(App.dictVocabDefaults(h.entry, [h.surface, h.base]), extra || {});
    return App.editItem({ type: 'vocab', defaults, onSaved, single: true, title: 'Vokabel aus dem Wörterbuch' });
  };

  // ---------- Schnell speichern (+) ----------
  App.quickAdd = (pre = {}) => {
    const { path } = App.parseHash();
    const guess = pre.type || (/grammatik/.test(path) ? 'grammar' : /kanji/.test(path) ? 'kanji' : /ausdruecke/.test(path) ? 'phrase' : /unterricht/.test(path) ? 'session' : /bibliothek/.test(path) ? 'file' : 'vocab');
    const types = [['vocab', '単', 'Vokabel', 'sec-vocab'], ['grammar', '文', 'Grammatik', 'sec-grammar'], ['kanji', '漢', 'Kanji', 'sec-kanji'], ['phrase', '表', 'Ausdruck', 'sec-phrase'], ['session', '授', 'Unterrichtsstunde', 'sec-session'], ['file', '資', 'Datei / Notizblatt', 'sec-library'], ['sentences', '例', 'Sätze aus Text', 'sec-vocab'], ['import', '入', 'Vokabel-Liste importieren', 'sec-vocab']];
    const body = `<div class="type-picker">${types.map(([k, j, l, c]) => `<button class="${c} ${k === guess ? 'on' : ''}" data-type="${k}"><span class="k">${j}</span>${l}</button>`).join('')}</div>
      <p class="muted small" style="margin:0">Tipp: Neues Wort bei NHK Easy gefunden? Mit der Browser-Erweiterung markieren und direkt übernehmen (Einrichtung: LIES-MICH). Ohne Erweiterung: „Vokabel“, Quelle „NHK Easy“ wählen und den Satz als Beispiel einfügen.</p>`;
    const md = App.modal({ title: 'Was möchtest du speichern?', body, foot: false });
    md.el.addEventListener('click', (e) => {
      const b = e.target.closest('[data-type]');
      if (!b) return;
      md.close();
      const t = b.dataset.type;
      if (t === 'file') {
        const m2 = App.modal({ title: 'Datei oder Notizblatt?', body: `<div class="grid cols-2"><button class="mode-card sec-library" data-f="up"><span class="k">資</span><h3>Datei hochladen</h3><span class="muted">PDF, Foto einer Buchseite, PowerPoint …</span></button>
          <button class="mode-card sec-library" data-f="nb"><span class="k">書</span><h3>Leeres Notizblatt</h3><span class="muted">Handschriftlich mit dem Stift – liniert, kariert oder Kanji-Raster</span></button></div>`, foot: false });
        m2.el.querySelector('[data-f=up]').onclick = () => { m2.close(); App.uploadDialog({ source: lastSrc() }); };
        m2.el.querySelector('[data-f=nb]').onclick = () => { m2.close(); App.newNotebook({ section: 'library' }); };
      } else if (t === 'session') App.editSession();
      else if (t === 'sentences') App.go('#/saetze');
      else if (t === 'import') App.importVocab();
      else App.editItem({ type: t, defaults: pre.defaults || {} });
    });
  };

  // Gespeichertes HTML (z. B. aus importierten Paketen) entschärfen: keine Skripte/Einbettungen, keine on*-Attribute,
  // keine javascript:-Links. Ruby, Markierungen, Verweis-Chips, Listen und Überschriften bleiben erhalten.
  const cleanHtml = (html) => {
    const t = document.createElement('template');
    t.innerHTML = html || '';
    t.content.querySelectorAll('script, style, iframe, object, embed').forEach((n) => n.remove());
    t.content.querySelectorAll('*').forEach((el) => Array.from(el.attributes).forEach((a) => {
      const n = a.name.toLowerCase();
      if (n.startsWith('on') || (/^(href|src|xlink:href|action|formaction|data)$/.test(n) && /^javascript:/i.test(a.value.replace(/[\s\u0000-\u001f]+/g, '')))) el.removeAttribute(a.name);
    }));
    App.pasteLogic.strip(t.content); // mitkopierte Farben fremder Seiten, auch in älteren Einträgen
    return t.innerHTML;
  };
  App.cleanHtml = cleanHtml;

  // ---------- Mitschrift-Editor (Rich Text) ----------
  // linkLabel (optional, z. B. 'mit dieser Antwort') ersetzt im Dialog „Wort gibt es schon“ die Stunden-Formulierung
  // onRefItem(it) (optional): nach dem Einfügen eines Verweis-Chips („Verlinken“) aufgerufen
  // newPhrase: zusätzlich „＋ Ausdruck“ (wo auch Ausdrücke verknüpft werden, z. B. Unterricht)
  // markTitle: Hinweis am Markieren-Knopf (im Unterricht: landet in der Zusammenfassung)
  // dictate: Sprache fürs Diktieren (z. B. 'ja-JP'; mehrere als Liste = je Sprache ein Knopf) – Knopf „Diktieren“, der Text landet an der Schreibmarke (js/dictate.js)
  // onLookupLink(r, ctx) (optional): „Erkennen“ in der Markier-Leiste – markierten Text nachschlagen (wie das Erkennen bei der
  //   Handschrift); ein angetippter Treffer wird über diese Funktion verknüpft (liefert den Eintrag) und ersetzt die Markierung als Verweis
  App.rte = (host, html, onSave, { placeholder = 'Hier mitschreiben …', onNewItem, onLinkItem, onRefItem, onLookupLink, contextInfo, linkLabel, newPhrase = false, markTitle = 'Markieren', dictate, onKanji, kanjiDefaults = {} } = {}) => {
    host.innerHTML = `<div class="editor-toolbar">
      <button class="icon-btn sm" data-cmd="h2" title="Überschrift">${icon('h')}</button>
      <button class="icon-btn sm" data-cmd="bold" title="Fett (Strg+B)">${icon('bold')}</button>
      <button class="icon-btn sm" data-cmd="italic" title="Kursiv">${icon('italic')}</button>
      <button class="icon-btn sm" data-cmd="underline" title="Unterstreichen">${icon('underline')}</button>
      <button class="icon-btn sm" data-cmd="mark" title="${esc(markTitle)}">${icon('highlight')}</button>
      <span class="sep"></span>
      <button class="icon-btn sm" data-cmd="ul" title="Liste">${icon('ul')}</button>
      <button class="icon-btn sm" data-cmd="ol" title="Nummerierte Liste">${icon('ol')}</button>
      <button class="icon-btn sm" data-cmd="box" title="Merkkasten">${icon('box')}</button>
      <span class="sep"></span>
      <button class="icon-btn sm" data-cmd="ruby" title="Furigana über markiertes Kanji">${icon('ruby')}</button>
      <button class="icon-btn sm" data-cmd="ref" title="Eintrag verlinken (Grammatik, Vokabel …)">${icon('link')}</button>
      ${onNewItem ? `<button class="btn btn-sm" data-cmd="newvocab" title="Markierten Text als neue Vokabel speichern">${icon('plus')} Vokabel</button><button class="btn btn-sm" data-cmd="newgrammar">${icon('plus')} Grammatik</button>${newPhrase ? `<button class="btn btn-sm" data-cmd="newphrase" title="Markierten Text als neuen Ausdruck speichern">${icon('plus')} Ausdruck</button>` : ''}` : ''}
      ${dictate && App.dictate.supported() ? `<span class="sep"></span>${[].concat(dictate).map((l, i, all) => `<button class="btn btn-sm mic" data-cmd="mic" data-lang="${l}" title="Auf ${l === 'de-DE' ? 'Deutsch' : 'Japanisch'} sprechen – der Text erscheint an der Schreibmarke. Bleibt an, bis du auf „Fertig“ tippst.">${icon('mic')} <span class="mic-label">${all.length < 2 ? 'Diktieren' : l === 'de-DE' ? 'Deutsch' : '日本語'}</span></button>`).join('')}` : ''}
      <span class="grow"></span><span class="small muted" data-status></span></div>
      <div class="rte" contenteditable="true" spellcheck="false" data-placeholder="${esc(placeholder)}"></div>`;
    const ed = host.querySelector('.rte');
    const status = host.querySelector('[data-status]');
    ed.innerHTML = cleanHtml(html);
    const doSave = App.debounce(() => { onSave(ed.innerHTML); status.textContent = 'Gespeichert ✓'; }, 700);
    ed.addEventListener('input', () => { status.textContent = '…'; doSave(); });
    let savedRange = null;
    const keepSel = () => { const s = getSelection(); if (s.rangeCount && ed.contains(s.anchorNode)) savedRange = s.getRangeAt(0).cloneRange(); };
    ed.addEventListener('keyup', keepSel); ed.addEventListener('mouseup', keepSel); ed.addEventListener('touchend', keepSel);
    document.addEventListener('selectionchange', keepSel);
    App.onLeave(() => { document.removeEventListener('selectionchange', keepSel); if (dictate) App.dictate.stopFor(ed); });
    const restore = () => { ed.focus(); if (savedRange) { const s = getSelection(); s.removeAllRanges(); s.addRange(savedRange); } };
    const insertHtml = (h) => { restore(); document.execCommand('insertHTML', false, h); doSave(); };
    // Kopiertes aus dem Netz ohne fremde Farben und Schriften einfügen (js/paste-logic.js); reinen Text und Bilder fügt der Browser selbst ein
    ed.addEventListener('paste', (e) => {
      const src = e.clipboardData && e.clipboardData.getData('text/html');
      if (!src) return;
      const t = document.createElement('template');
      t.innerHTML = src.replace(/<!--[\s\S]*?-->/g, '');
      const out = App.pasteLogic.tidy(t.content);
      if (!out.textContent.trim() && !out.querySelector('img')) return;
      e.preventDefault();
      document.execCommand('insertHTML', false, cleanHtml(t.innerHTML).trim());
      App.pasteLogic.strip(ed); // manche Browser hängen beim Einfügen selbst wieder Farben an
      keepSel(); doSave();
    });
    host.querySelector('.editor-toolbar').addEventListener('pointerdown', (e) => { if (e.target.closest('button')) e.preventDefault(); });
    host.querySelector('.editor-toolbar').addEventListener('click', async (e) => {
      const b = e.target.closest('[data-cmd]'); if (!b) return;
      const c = b.dataset.cmd;
      const selText = savedRange ? savedRange.toString() : '';
      restore();
      if (c === 'mic') return App.dictate.switchTo(ed, b, b.dataset.lang, { long: true });
      if (c === 'h2') document.execCommand('formatBlock', false, document.queryCommandValue('formatBlock') === 'h2' ? 'p' : 'h2');
      else if (c === 'bold' || c === 'italic' || c === 'underline') document.execCommand(c);
      else if (c === 'ul') document.execCommand('insertUnorderedList');
      else if (c === 'ol') document.execCommand('insertOrderedList');
      else if (c === 'mark') {
        const s = getSelection();
        const inMark = s.anchorNode && s.anchorNode.parentElement && s.anchorNode.parentElement.closest('mark');
        if (inMark) { inMark.replaceWith(...inMark.childNodes); } else if (selText) insertHtml(`<mark>${esc(selText)}</mark>`);
      } else if (c === 'box') insertHtml(`<div class="box">${esc(selText) || 'Merke: …'}</div><p><br></p>`);
      else if (c === 'ruby') {
        const base = selText || '';
        const r = await App.ask('Furigana einfügen', [{ label: 'Kanji', value: base, jp: true }, { label: 'Lesung (Romaji oder Kana)', jp: true }]);
        if (r && r[0] && r[1]) insertHtml(`<ruby>${esc(r[0])}<rt>${esc(JP.looksRomaji(r[1]) ? JP.romaji(r[1]) : r[1])}</rt></ruby>&nbsp;`);
      } else if (c === 'ref') {
        const ids = await App.pickItems({ title: 'Eintrag verlinken', single: true, types: ['grammar', 'vocab', 'kanji', 'phrase'], q: selText.trim().slice(0, 40), kanjiDefaults });
        if (ids && ids[0]) {
          const it = App.item(ids[0]);
          insertHtml(`<a class="ref" href="${App.link(it)}" data-ref="${it.id}" contenteditable="false">${esc(App.itemPlain(it))}</a>&nbsp;`);
          if (onRefItem) await onRefItem(it);
        }
      } else if (c === 'newvocab') newVocab();
      else if (c === 'newgrammar') {
        onNewItem('grammar', { title: selText.trim() }, (it) => {
          if (selText) insertHtml(`<a class="ref" href="${App.link(it)}" data-ref="${it.id}" contenteditable="false">${esc(App.itemPlain(it))}</a>&nbsp;`);
        });
      } else if (c === 'newphrase') {
        onNewItem('phrase', App.lookupLogic.newDefaults('phrase', selText), (it) => {
          if (selText) insertHtml(`<a class="ref" href="${App.link(it)}" data-ref="${it.id}" contenteditable="false">${esc(App.itemPlain(it))}</a>&nbsp;`);
        });
      }
      doSave();
    });

    // ---- Markiertes Wort → Vokabel (mit Kontext aus der Mitschrift) ----
    const refHtml = (it) => `<a class="ref" href="${App.link(it)}" data-ref="${it.id}" contenteditable="false">${esc(App.itemPlain(it))}</a>&nbsp;`;
    const contextOf = (range, word) => {
      let node = range.startContainer.nodeType === 1 ? range.startContainer : range.startContainer.parentElement;
      let block = node.closest('p, li, h2, h3, td, blockquote, .box, div');
      if (!block || !ed.contains(block)) block = ed;
      const pre = document.createRange();
      pre.selectNodeContents(block);
      pre.setEnd(range.startContainer, range.startOffset);
      const text = block.textContent;
      const off = pre.toString().length;
      let a = off; while (a > 0 && !/[。！？!?\n]/.test(text[a - 1])) a--;
      let b = off + word.length; while (b < text.length && !/[。！？!?\n]/.test(text[b])) b++;
      if (b < text.length && /[。！？!?]/.test(text[b])) b++;
      const line = text.slice(a, b).trim();
      const after = text.slice(off + word.length);
      const reading = (after.match(/^\s*[（(]\s*([぀-ヿー]+)\s*[）)]/) || [])[1] || '';
      const deM = after.match(/^[^=＝:：–—\-]{0,20}[=＝:：–—\-]\s*([A-Za-zÄÖÜäöüß][^。\n;()（）]{0,60})/);
      const de = deM ? deM[1].trim().replace(/[.,]$/, '') : '';
      // Satz als Beispiel nur, wenn er überwiegend Japanisch ist
      const exText = line.replace(/[（(][぀-ヿー\s]+[）)]/g, '').replace(/\s*[=＝:：–—]\s*[A-Za-zÄÖÜäöüß].*$/, '').trim();
      const jpChars = (exText.match(/[぀-ヿ㐀-鿿]/g) || []).length;
      const latin = (exText.match(/[A-Za-zÄÖÜäöüß]/g) || []).length;
      const isSentence = jpChars >= word.length + 3 && latin <= jpChars / 3;
      return { line, reading, de, example: isSentence ? exText : '', after: after.slice(0, 10) };
    };
    const findExisting = (w) => {
      const h = JP.toHira(w);
      return App.itemsOf('vocab').find((v) => v.kanji === w || v.kana === w || (!v.kanji && JP.toHira(v.kana) === h));
    };
    const newVocab = async () => {
      const range = savedRange ? savedRange.cloneRange() : null;
      const word = range ? range.toString().trim() : '';
      if (!word) return App.toast('Markiere zuerst das neue Wort in deiner Mitschrift');
      const cx = contextOf(range, range.toString());
      const base = contextInfo ? contextInfo() : {};
      const ctx = Object.assign({}, base, { text: cx.line, date: base.date || App.today() });
      const replaceSel = (it) => { savedRange = range; insertHtml(refHtml(it)); };
      const ex = findExisting(word);
      if (ex) {
        const md = App.modal({
          title: 'Dieses Wort gibt es schon', body: `<div class="card sec-vocab row between"><div><div lang="ja" style="font-size:28px">${JP.wordRuby(ex)}</div><b>${App.meaningHtml(ex)}</b></div>${App.srcBadge(ex)}</div>
            <p class="muted small">${linkLabel ? `Du kannst es ${esc(linkLabel)} verknüpfen – der Satz wird als Kontext gespeichert.` : 'Du kannst es mit dieser Stunde verknüpfen – der Satz aus deiner Mitschrift wird als Kontext gespeichert.'}</p>`,
          foot: `<button class="btn" data-rte-new>Trotzdem neu anlegen</button><span class="grow"></span><button class="btn btn-primary" data-link>${icon('link')} ${linkLabel ? esc(linkLabel[0].toUpperCase() + linkLabel.slice(1)) + ' verknüpfen' : 'Mit Stunde verknüpfen'}</button>`,
        });
        md.el.querySelector('[data-link]').onclick = async () => { md.close(); if (onLinkItem) await onLinkItem(ex, ctx); replaceSel(ex); App.toast('Verknüpft – Kontext gespeichert'); };
        md.el.querySelector('[data-rte-new]').onclick = () => { md.close(); create(); };
        return;
      }
      create();
      function create() {
        const d = JP.hasKanji(word) ? { kanji: word, kana: cx.reading } : { kana: word };
        if (cx.de) d.de = cx.de;
        d.contexts = [ctx];
        if (cx.example) d.examples = [{ jp: cx.example, de: '', src: ctx.label || '' }];
        if (ctx.label) d.sourceRef = ctx.label;
        d._check = 'learn';
        if (ex) d._dupeOk = true;
        onNewItem('vocab', d, (it) => replaceSel(it));
      }
    };

    // ---- Erkennen: markierten Text im Nachschlagen-Fenster suchen, Treffer mit der Stelle verknüpfen ----
    // Das Fenster liegt rechts über der Seite (eigene feste Ebene, die Klicks daneben durchlässt).
    let lkRoot = null;
    const lookupSel = () => {
      const range = savedRange ? savedRange.cloneRange() : null;
      const word = range ? range.toString().trim() : '';
      if (!word) return App.toast('Markiere zuerst ein Wort in deiner Mitschrift');
      const cx = contextOf(range, range.toString());
      const base = contextInfo ? contextInfo() : {};
      const ctx = Object.assign({}, base, { text: cx.line, date: base.date || App.today() });
      if (!lkRoot) { lkRoot = document.createElement('div'); lkRoot.className = 'lk-float'; document.body.appendChild(lkRoot); App.onLeave(() => lkRoot.remove()); }
      // Satz + Fundort: Grammatik-Chip mit „Satz als Beispiel merken“ (js/grammar-spot-logic.js)
      App.lookup.open(lkRoot, word, {
        context: { sentence: cx.example, src: ctx.label || '', after: cx.after },
        onLink: async (r) => {
          const it = await onLookupLink(r, ctx);
          if (!it) return;
          savedRange = range; insertHtml(refHtml(it));
          if (lkRoot._lookup) lkRoot._lookup.close();
          App.toast('Verknüpft: ' + App.itemPlain(it));
        },
      });
    };

    // ---- Schwebende Leiste über markiertem Text (gut für Stift/Touch) ----
    if (onNewItem) {
      const bar = document.createElement('div');
      bar.className = 'sel-bar';
      bar.hidden = true;
      // „＋ Kanji“ nur, wenn Kanji markiert sind: legt sie fertig ausgefüllt an und verknüpft sie (onKanji)
      bar.innerHTML = `${onLookupLink ? `<button data-b="lookup" title="Markierten Text nachschlagen: eigene Vokabeln, Grammatik und Wörterbuch – Treffer antippen und verknüpfen">${icon('search')} Erkennen</button>` : ''}<button data-b="vocab">${icon('plus')} Vokabel</button>${onKanji ? `<button data-b="kanji" title="Markierte Kanji anlegen und verknüpfen">${icon('plus')} Kanji</button>` : ''}<button data-b="mark">${icon('highlight')} Markieren</button><button data-b="ref">${icon('link')} Verlinken</button>`;
      document.body.appendChild(bar);
      App.onLeave(() => bar.remove());
      const kBtn = bar.querySelector('[data-b="kanji"]');
      bar.addEventListener('pointerdown', (e) => e.preventDefault());
      bar.addEventListener('click', (e) => {
        const b = e.target.closest('[data-b]'); if (!b) return;
        bar.hidden = true;
        if (b.dataset.b === 'vocab') newVocab();
        else if (b.dataset.b === 'lookup') lookupSel();
        else if (b.dataset.b === 'kanji') onKanji(savedRange ? savedRange.toString() : '');
        else host.querySelector(`.editor-toolbar [data-cmd="${b.dataset.b}"]`).click();
      });
      // Bei Stift/Touch zeigt das Tablet sein eigenes Menü über der Markierung –
      // dann kommt unsere Leiste darunter (mit Luft für die Auswahl-Griffe).
      let touchy = matchMedia('(pointer: coarse)').matches;
      const lastPointer = (e) => { touchy = e.pointerType !== 'mouse'; };
      document.addEventListener('pointerdown', lastPointer, true);
      const place = App.debounce(() => {
        const s = getSelection();
        if (!s.rangeCount || s.isCollapsed || !ed.contains(s.anchorNode) || !s.toString().trim() || s.toString().length > 40) { bar.hidden = true; return; }
        const r = s.getRangeAt(0).getBoundingClientRect();
        if (kBtn) kBtn.hidden = !JP.hasKanji(s.toString());
        bar.hidden = false;
        const half = Math.min(bar.offsetWidth / 2 + 8, window.innerWidth / 2);
        bar.style.left = App.clamp(r.left + r.width / 2, half, window.innerWidth - half) + 'px';
        const below = touchy && r.bottom + 34 + bar.offsetHeight <= window.innerHeight - 8;
        bar.classList.toggle('below', below);
        bar.style.top = (below ? r.bottom + 34 : Math.max(70, r.top - 8)) + 'px';
      }, 180);
      document.addEventListener('selectionchange', place);
      window.addEventListener('scroll', () => { bar.hidden = true; }, { passive: true });
      App.onLeave(() => { document.removeEventListener('selectionchange', place); document.removeEventListener('pointerdown', lastPointer, true); });
    }
    // Links im Editor per Klick öffnen
    ed.addEventListener('click', (e) => { const a = e.target.closest('a.ref'); if (a) { e.preventDefault(); App.go(a.getAttribute('href')); } });
    return ed;
  };
})(window.App);
