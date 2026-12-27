/* Nihongo Techō – UI-Bausteine */
'use strict';
(function (App) {
  const { $, $$, esc, icon } = App;
  const JP = App.jp;

  // ---------- Sektionen ----------
  App.SECTIONS = {
    grammar: { one: 'Grammatikpunkt', label: 'Grammatik', jp: '文法', icon: 'grammar', cls: 'sec-grammar', route: '#/grammatik' },
    vocab: { one: 'Vokabel', label: 'Vokabeln', jp: '単語', icon: 'vocab', cls: 'sec-vocab', route: '#/vokabeln' },
    session: { one: 'Stunde', label: 'Unterricht', jp: '授業', icon: 'session', cls: 'sec-session', route: '#/unterricht' },
    kanji: { one: 'Kanji', label: 'Kanji', jp: '漢字', icon: 'kanji', cls: 'sec-kanji', route: '#/kanji' },
    phrase: { one: 'Ausdruck', label: 'Ausdrücke', jp: '表現', icon: 'phrase', cls: 'sec-phrase', route: '#/ausdruecke' },
    library: { label: 'Bibliothek', jp: '資料', icon: 'library', cls: 'sec-library', route: '#/bibliothek' },
    practice: { label: 'Üben', jp: '練習', icon: 'practice', cls: 'sec-practice', route: '#/ueben' },
    apply: { label: 'Anwenden', jp: '使う', icon: 'edit', cls: 'sec-apply', route: '#/anwenden' },
    prompt: { one: 'Frage', label: 'Smalltalk', jp: '会話', icon: 'edit', cls: 'sec-apply', route: '#/anwenden/frage' },
    answer: { one: 'Antwort', label: 'Antworten', jp: '答', icon: 'edit', cls: 'sec-apply', route: '#/anwenden/antwort' },
    journal: { one: 'Tagebucheintrag', label: 'Tagebuch', jp: '日記', icon: 'edit', cls: 'sec-apply', route: '#/anwenden/eintrag' },
    notebook: { one: 'Notizbuch', label: 'Notizbücher', jp: '帳', icon: 'notebook', cls: 'sec-library', route: '#/bibliothek/heft' },
  };
  // Anwenden-Typen: für Startseite/Suche/Teilen/Löschen gemeinsam behandelt
  App.APPLY_TYPES = ['prompt', 'answer', 'journal'];
  App.POS = {
    noun: 'Nomen', verb: 'Verb', 'i-adj': 'い-Adjektiv', 'na-adj': 'な-Adjektiv', adverb: 'Adverb', time: 'Zeitwort',
    expression: 'Ausdruck', question: 'Fragewort', pronoun: 'Pronomen', particle: 'Partikel', counter: 'Zähler',
    'prefix-suffix': 'Prä-/Suffix', conjunction: 'Konjunktion',
  };
  // Wortart-Filter (?pos=) für Vokabeln, Karteikarten und Einstufen. „ono“ = Onomatopoesie: Schlagwort statt Wortart,
  // denn Lautwörter sind mal Adverb, mal Verb (わくわくする) – js/ono.js
  App.posMatch = (it, pos) => (!pos ? true : pos === 'ono' ? App.ono.has(it) : pos === 'verb-ohne' ? App.verbLogic.missing(it) : it.pos === pos);
  App.posSelect = (active) => `<select class="input" data-q-select="pos"><option value="">Wortart</option>${Object.entries(App.POS).map(([k, l]) => `<option value="${k}" ${active === k ? 'selected' : ''}>${l}</option>`).join('')}<option disabled>──────</option><option value="ono" title="${App.esc(App.ono.LABEL)}: ごろごろ, わくわく, ドキドキ …" ${active === 'ono' ? 'selected' : ''}>${App.ono.NAME}</option><option value="verb-ohne" title="Verben, bei denen noch kein Partikel-Muster (人に会う) eingetragen ist" ${active === 'verb-ohne' ? 'selected' : ''}>Verben ohne Partikel</option></select>`;
  App.link = (it) => {
    if (!it) return '#/';
    if (it.type === 'kanji') return '#/kanji/' + encodeURIComponent(it.char || it.id);
    if (it.type === 'kana') return '#/ueben/kana' + (it.script === 'k' ? '?s=k' : ''); // Kana schreiben: feste Liste, keine Detailseite
    if (it.type === 'notebook') return App.heftLink(it.id);
    if (it._ctr) return '#/ausdruecke?g=' + encodeURIComponent('Zähler'); // Zelle einer Zähler-Tabelle, kein eigener Eintrag
    return App.SECTIONS[it.type].route + '/' + encodeURIComponent(it.id);
  };
  App.kanjiByChar = (c) => { for (const it of App.store.items.values()) if (it.type === 'kanji' && it.char === c) return it; return null; };
  // Eintrag, der gerade zu sehen ist: Lernrunden ohne eigene Adresse (Karteikarten, Kanji schreiben) melden ihre Karte
  // über App.screenItem, sonst die Detailseite aus der Adresse (#/grammatik/g-n5-wa, #/kanji/待)
  App.pageItem = () => {
    const card = App.screenItem && App.screenItem();
    if (card) return card;
    const parts = App.parseHash().path.split('/').filter(Boolean);
    if (parts.length !== 2) return null;
    const key = decodeURIComponent(parts[1]);
    if (parts[0] === 'kanji') return App.kanjiByChar(key) || App.item(key);
    const it = App.item(key);
    return it && App.SECTIONS[it.type] && App.link(it) === '#/' + parts.join('/') ? it : null;
  };

  // ---------- Toast / Modal ----------
  App.toast = (msg, action) => {
    const t = document.createElement('div');
    t.className = 'toast';
    t.innerHTML = `<span>${esc(msg)}</span>` + (action ? `<button>${esc(action.label)}</button>` : '');
    if (action) t.querySelector('button').onclick = () => { action.fn(); t.remove(); };
    // action.id: ein neuer Hinweis gleicher Art ersetzt den alten (z. B. nur das letzte „Rückgängig“ gilt)
    if (action && action.id) { $$(`#toasts [data-tid="${action.id}"]`).forEach((x) => x.remove()); t.dataset.tid = action.id; }
    $('#toasts').appendChild(t);
    setTimeout(() => t.remove(), action ? action.ms || 6000 : 3200);
  };
  // mini: Knopf „Verkleinern“ – das Fenster wird zu einem kleinen, verschiebbaren Player (Hören), der weiterläuft,
  // während man den Rest der App bedient. Verkleinert heißt der Hintergrund „mini-back“ statt „modal-back“,
  // damit Tastenkürzel, Neuzeichnen und Tour die App nicht für „Fenster offen“ halten.
  App.modal = ({ title, body, foot, wide, cls = '', onClose, mini }) => {
    const back = document.createElement('div');
    back.className = 'modal-back';
    const miniBtns = mini ? `<button class="icon-btn" data-mini title="Verkleinern – läuft weiter, du kannst die App bedienen" aria-label="Verkleinern">${icon('mini')}</button>
      <button class="icon-btn" data-maxi title="Wieder groß" aria-label="Wieder groß">${icon('expand')}</button>` : '';
    back.innerHTML = `<div class="modal ${wide ? 'wide' : ''} ${cls}" role="dialog" aria-modal="true">
      <div class="modal-head"><h2>${title}</h2>${miniBtns}<button class="icon-btn" data-x>${icon('close')}</button></div>
      <div class="modal-body"></div>${foot !== false ? '<div class="modal-foot"></div>' : ''}</div>`;
    const m = back.querySelector('.modal');
    const bodyEl = m.querySelector('.modal-body');
    if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.appendChild(body);
    if (foot) m.querySelector('.modal-foot').innerHTML = foot;
    const isMini = () => back.classList.contains('mini-back');
    let unmini = null;
    const close = () => { if (unmini) unmini(); back.remove(); document.removeEventListener('keydown', onKey); onClose && onClose(); };
    const onKey = (e) => { if (e.key === 'Escape' && !isMini()) close(); }; // verkleinert: Esc gehört dem Fenster darüber
    document.addEventListener('keydown', onKey);
    back.addEventListener('pointerdown', (e) => { if (e.target === back) back._downOnBack = true; });
    back.addEventListener('click', (e) => { if (e.target === back && back._downOnBack) close(); back._downOnBack = false; });
    m.querySelector('[data-x]').onclick = close;
    if (mini) {
      // Gleiches Element bleibt im DOM (nur Klassen + Position ändern sich), damit Video/Audio nicht neu lädt
      const L = App.miniLogic;
      const KEY = 'nt-miniPos';
      const head = m.querySelector('.modal-head');
      const vp = () => ({ vw: document.documentElement.clientWidth, vh: window.innerHeight });
      const place = (p) => { m.style.left = `${p.x}px`; m.style.top = `${p.y}px`; };
      const fit = () => { const { vw, vh } = vp(); place(L.clamp({ x: m.offsetLeft, y: m.offsetTop }, m.offsetWidth, m.offsetHeight, vw, vh)); };
      const shrink = () => {
        if (isMini()) return;
        back.classList.replace('modal-back', 'mini-back');
        m.removeAttribute('aria-modal');
        const { vw, vh } = vp();
        m.style.width = `${L.width(vw)}px`;
        let saved = null;
        try { saved = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { /* egal */ }
        place(L.start(saved, m.offsetWidth, m.offsetHeight, vw, vh));
        window.addEventListener('resize', fit);
        unmini = () => { window.removeEventListener('resize', fit); unmini = null; };
      };
      const grow = () => {
        if (!isMini()) return;
        if (unmini) unmini();
        back.classList.replace('mini-back', 'modal-back');
        m.setAttribute('aria-modal', 'true');
        m.style.left = m.style.top = m.style.width = '';
      };
      m.querySelector('[data-mini]').onclick = shrink;
      m.querySelector('[data-maxi]').onclick = grow;
      // Ziehen an der Kopfleiste (Maus, Stift, Finger); ein Tippen ohne Bewegung lässt die Knöpfe arbeiten
      head.addEventListener('pointerdown', (e) => {
        if (!isMini() || e.button > 0 || e.target.closest('button')) return;
        e.preventDefault();
        const sx = e.clientX, sy = e.clientY, ox = m.offsetLeft, oy = m.offsetTop;
        head.setPointerCapture(e.pointerId);
        m.classList.add('dragging');
        const move = (ev) => {
          const { vw, vh } = vp();
          place(L.clamp({ x: ox + ev.clientX - sx, y: oy + ev.clientY - sy }, m.offsetWidth, m.offsetHeight, vw, vh));
        };
        const up = () => {
          head.removeEventListener('pointermove', move);
          head.removeEventListener('pointerup', up);
          head.removeEventListener('pointercancel', up);
          m.classList.remove('dragging');
          try { localStorage.setItem(KEY, JSON.stringify({ x: m.offsetLeft, y: m.offsetTop })); } catch (err) { /* egal */ }
        };
        head.addEventListener('pointermove', move);
        head.addEventListener('pointerup', up);
        head.addEventListener('pointercancel', up);
      });
      // Doppelklick auf die Kopfleiste: wieder groß
      head.addEventListener('dblclick', (e) => { if (isMini() && !e.target.closest('button')) grow(); });
    }
    $('#overlay-root').appendChild(back);
    App.hydrateIcons(m);
    setTimeout(() => { const f = m.querySelector('[autofocus]'); if (f) f.focus(); }, 30);
    return { el: m, body: bodyEl, close };
  };
  // Ein laufender Mini-Player (oder offenes Hör-Fenster) schließen, bevor ein anderes Stück startet
  App.closePlayers = () => document.querySelectorAll('#overlay-root .listen-modal [data-x]').forEach((x) => x.click());
  App.confirm = (msg, { ok = 'Löschen', danger = true, title = 'Bist du sicher?' } = {}) => new Promise((res) => {
    const md = App.modal({
      title, body: `<p>${esc(msg)}</p>`,
      foot: `<button class="btn" data-no>Abbrechen</button><button class="btn ${danger ? 'btn-primary' : 'btn-primary'}" data-ok>${esc(ok)}</button>`,
      onClose: () => res(false),
    });
    md.el.querySelector('[data-no]').onclick = () => { md.close(); };
    md.el.querySelector('[data-ok]').onclick = () => { res(true); md.close(); };
  });
  App.ask = (title, fields) => new Promise((res) => {
    const body = `<div class="form">${fields.map((f, i) => `<div class="field"><label>${esc(f.label)}</label>
      <input class="input ${f.jp ? 'jp-in' : ''}" data-i="${i}" value="${esc(f.value || '')}" placeholder="${esc(f.placeholder || '')}" ${i === 0 ? 'autofocus' : ''}></div>`).join('')}</div>`;
    let done = false;
    const md = App.modal({ title, body, foot: '<button class="btn" data-no>Abbrechen</button><button class="btn btn-primary" data-ok>OK</button>', onClose: () => { if (!done) res(null); } });
    const ok = () => { done = true; res($$('[data-i]', md.el).map((x) => x.value.trim())); md.close(); };
    md.el.querySelector('[data-ok]').onclick = ok;
    md.el.querySelector('[data-no]').onclick = () => md.close();
    $$('input', md.el).forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === 'Enter') ok(); }));
  });

  // ---------- Kleine Renderer ----------
  // Bedeutung als HTML: deutsch bevorzugt, englische Bedeutung mit „EN“-Marke
  // hide: deutsche Seite als Frage – das gesuchte Wort selbst wird zu 〜 (siehe answerLogic.hideAnswer)
  App.meaningHtml = (it, hide) => {
    const m = App.meaning(it);
    return esc(hide && App.answerLogic ? App.answerLogic.hideAnswer(m.text, it) : m.text) + (m.lang === 'en' ? ' <span class="en-tag" title="Englische Bedeutung – noch keine deutsche Übersetzung">EN</span>' : '');
  };
  // JLPT-Niveau als Badge (leer, wenn kein Niveau)
  App.levelBadge = (it) => {
    const l = it && it.level;
    if (!l || !/^N[1-5]$/.test(l)) return '';
    return `<span class="badge lvl lvl-${l.toLowerCase()}" title="JLPT-Niveau ${l}">${l}</span>`;
  };
  // Verbklasse (it.v.cls) als Plakette: う-Verb / る-Verb / unregelmäßig
  App.VERB_CLS = { u: 'う-Verb', ru: 'る-Verb', irr: 'unregelmäßig' };
  App.verbClsBadge = (it) => {
    const c = it && it.type === 'vocab' && it.v && App.VERB_CLS[it.v.cls];
    return c ? `<span class="badge" title="Verbgruppe">${c}</span>` : '';
  };
  App.srcBadge = (it) => {
    // weitere Quellen (moreSources, z. B. „Eigene“) als eigene Abzeichen ohne Lektion
    const more = App.moreSrcs(it).map((s) => `<span class="badge src" style="--c:${App.sourceColor(s)}">${esc(s)}</span>`).join(' ');
    if (!it.source) return more;
    const l = it.lesson !== '' && it.lesson != null ? ` · L${esc(it.lesson)}` : '';
    return `<span class="badge src" style="--c:${App.sourceColor(it.source)}">${esc(it.source)}${l}</span>${more ? ' ' + more : ''}`;
  };
  App.tagsHtml = (tags) => (tags || []).map((t) => `<a class="tag" href="#/suche?q=%23${encodeURIComponent(t)}">${esc(t)}</a>`).join(' ');
  // Schutz bei altem index.html (ohne js/accent.js): keine Kurve statt Absturz
  App.accentHtml = App.accentHtml || (() => '');
  App.speakBtn = (text, cls = 'sm') => JP.canSpeak() ? `<button class="icon-btn ${cls}" data-speak="${esc(text)}" title="Vorlesen">${icon('speak')}</button>` : '';
  // Mit welchen Partikeln ein Verb steht (it.use, siehe JP.useRuby) bzw. wie man ein anderes Wort verwendet (App.usage);
  // compact = ohne Überschrift, für die Karteikarte
  App.usesOf = (it) => (App.usage ? App.usage.of(it) : (Array.isArray(it.use) ? it.use : []).filter((u) => u && u.jp));
  App.useHtml = (it, compact) => {
    const list = App.usesOf(it);
    if (!list.length) return '';
    const rows = list.map((u) => `<div class="use-row"><span class="use-jp" lang="ja">${JP.useRuby(u.jp)}</span><span class="use-de">${u.de || u.en ? esc(u.de || u.en) : u.src === 'satz' ? '<span class="muted">aus deinem Beispielsatz</span>' : ''}</span></div>`).join('');
    return `${compact ? '' : `<div class="section-title">${!App.usage || App.usage.isVerb(it) ? 'Partikeln' : 'So verwendet man es'}</div>`}<div class="use-list${compact ? ' compact' : ''}">${rows}</div>`;
  };
  // tools: weitere Knöpfe neben dem Vorlesen (nur Text – als map-Rückruf kommen hier Index und Liste an)
  App.exampleHtml = (ex, _i, _all, tools) => {
    const hasN = JP.hasNotation(ex.jp);
    const kana = ex.kana || (hasN ? JP.kana(ex.jp) : '');
    JP.preloadSentence(ex.jp);
    return `<div class="example"><div class="grow"><div class="jp-s" lang="ja">${JP.ruby(ex.jp)}</div>
      ${kana && kana !== ex.jp && !hasN ? `<div class="kana-s">${esc(kana)}</div>` : ''}
      ${App.exMeaning(ex) ? `<div class="de-s">${esc(App.exMeaning(ex))}</div>` : ''}${ex.src ? `<div class="small muted">${ex.wild ? 'Gefunden in' : 'Quelle'}: ${esc(ex.src)}</div>` : ''}</div>${typeof tools === 'string' ? tools : ''}${App.readAloudBtn ? App.readAloudBtn(ex.jp, App.exMeaning(ex)) : ''}${App.speakBtn(ex.jp)}</div>`;
  };
  // Beispielsatz einer Vokabel als Ausdruck übernehmen: Formular schon ausgefüllt, die Gruppe wählt man dort.
  // Gibt es den Satz schon als Ausdruck, öffnet sich der vorhandene.
  App.exampleToPhrase = (ex) => {
    const plain = JP.plain(ex.jp);
    const have = App.itemsOf('phrase').find((p) => JP.plain(p.jp || '') === plain);
    if (have) { App.toast('Diesen Satz gibt es schon unter Ausdrücke'); App.go(App.link(have)); return; }
    // Furigana-Notation im Satz ergibt im Formular die Lesung
    App.editItem({ type: 'phrase', defaults: { jp: ex.jp, de: App.exMeaning(ex) }, title: 'Beispielsatz als Ausdruck übernehmen', single: true });
  };
  App.itemMain = (it) => {
    switch (it.type) {
      case 'vocab': return JP.wordRuby(it);
      case 'kanji': return esc(it.char);
      case 'phrase': return JP.ruby(it.jp);
      case 'grammar': return JP.ruby(it.jp || it.title);
      case 'session': return esc((it.number ? 'Stunde ' + it.number + ': ' : '') + (it.title || 'Unterricht') + (it.topic ? ' · ' + it.topic : ''));
      case 'prompt': return JP.ruby(it.jp || '');
      case 'answer': { const q = typeof App.item === 'function' && App.item(it.promptId); return q ? JP.ruby(q.jp || '') : esc('Antwort'); }
      case 'journal': return esc(it.title || (App.uLogic ? App.uLogic.jpDate(it.date) : it.date) || '');
      default: return esc(it.title || it.id);
    }
  };
  App.itemPlain = (it) => {
    switch (it.type) {
      case 'vocab': return it.kanji || it.kana;
      case 'kanji': return it.char;
      case 'phrase': return JP.plain(it.jp);
      case 'grammar': return it.title;
      case 'session': return (it.number ? 'Stunde ' + it.number + ': ' : '') + (it.title || '') + (it.topic ? ' · ' + it.topic : '');
      case 'notebook': return it.title;
      default: return it.id;
    }
  };
  App.itemSub = (it) => {
    switch (it.type) {
      case 'vocab': return App.meaning(it).text;
      case 'kanji': return App.meaning(it).text;
      case 'phrase': return it.de;
      case 'grammar': return it.jp ? JP.plain(it.jp) + ' · ' + (it.summary || '') : it.summary;
      case 'session': return App.fmtDate(it.date) + (it.textbook ? ' · ' + it.textbook : '');
      case 'prompt': return it.de;
      case 'answer': case 'journal': return App.fmtDate ? App.fmtDate(it.date) : it.date;
      default: return '';
    }
  };
  // Inhalt des kleinen Schildchens zu einem Eintrag: Wort, Lesung, Bedeutung (verknüpfte Wörter auf der Stiftfläche, Verweise im Text)
  App.wordTipHtml = (it) => {
    const kana = it.type === 'vocab' && it.kanji ? it.kana || '' : '';
    const sub = it.type === 'vocab' || it.type === 'kanji' ? App.meaningHtml(it) : esc(App.itemSub(it) || '');
    return `<span class="tip-w" lang="ja">${esc(App.itemPlain(it) || '')}</span>${kana ? `<span class="tip-k" lang="ja">${esc(kana)}</span>` : ''}<span class="tip-m">${sub}</span>`;
  };
  // Verweise im Text (a.ref): beim Darüberfahren Lesung und Bedeutung zeigen
  let refTip = null;
  const hideRefTip = () => { if (refTip) { refTip.remove(); refTip = null; } };
  const refOf = (e) => e.target.closest && e.target.closest('a.ref[data-ref]');
  document.addEventListener('pointerover', (e) => {
    const a = refOf(e), it = a && App.item(a.dataset.ref);
    if (!it) return;
    hideRefTip();
    refTip = document.createElement('div');
    refTip.className = 'ref-tip card ' + App.SECTIONS[it.type].cls;
    refTip.innerHTML = App.wordTipHtml(it);
    document.body.appendChild(refTip);
    const r = a.getBoundingClientRect(), w = refTip.offsetWidth, h = refTip.offsetHeight;
    refTip.style.left = App.clamp(r.left, 8, Math.max(8, window.innerWidth - w - 8)) + 'px';
    refTip.style.top = (r.bottom + 6 + h > window.innerHeight ? r.top - h - 6 : r.bottom + 6) + 'px';
  });
  document.addEventListener('pointerout', (e) => { if (refOf(e)) hideRefTip(); });
  document.addEventListener('pointerdown', hideRefTip);
  document.addEventListener('scroll', hideRefTip, true);
  App.onChange((w) => { if (w === 'route') hideRefTip(); });

  App.relItem = (it) => {
    const sec = App.SECTIONS[it.type];
    const t = it.type === 'kanji' ? it.char : sec.jp[0];
    const main = it.type === 'grammar' ? esc(it.title) : App.itemMain(it);
    return `<a class="rel-item ${sec.cls}" href="${App.link(it)}"><span class="t">${esc(t)}</span><span class="x"><b>${main}${App.levelBadge(it)}</b><small>${esc(it.type === 'grammar' ? JP.plain(it.jp || '') : App.itemSub(it) || '')}</small></span></a>`;
  };

  App.vocabCard = (it) => `<a class="item-card sec-vocab" href="${App.link(it)}">
      ${it.star ? `<span class="star">${icon('starFill')}</span>` : ''}
      <div class="jp-big" lang="ja">${JP.wordRuby(it)}</div>
      ${it.kanji ? '' : ''}
      <div class="de">${App.meaningHtml(it)}</div>
      <div class="meta">${App.levelBadge(it)}${App.srcBadge(it)}${it.pos ? `<span class="badge">${esc(App.POS[it.pos] || it.pos)}</span>` : ''}<span class="grow"></span>${App.statusBadge ? App.statusBadge(it.id) : ''}</div>
    </a>`;
  App.grammarCard = (it) => `<a class="item-card g-card sec-grammar" href="${App.link(it)}">
      ${it.star ? `<span class="star">${icon('starFill')}</span>` : ''}
      <div class="gjp" lang="ja">${JP.ruby(it.jp || '')}</div>
      <div class="gtitle">${esc(it.title)}</div>
      <div class="muted small">${esc(it.summary || '')}</div>
      <div class="meta">${App.levelBadge(it)}${App.srcBadge(it)}<span class="grow"></span>${App.grammarOff && App.grammarOff(it.id) ? `<span class="badge g-off" title="Nicht mehr abfragen – steht fest auf „Kann ich“">${icon('pause')}</span>` : ''}${App.statusBadge ? App.statusBadge(it.id) : ''}</div>
    </a>`;
  App.kanjiTile = (it) => {
    const st = App.vocabStatus ? App.vocabStatus(it.id) : 'unchecked';
    const cls = App.hasMark && App.hasMark(it, App.MARK_CLASS);
    const marks = App.marksOf ? App.marksOf(it) : [];
    return `<a class="kanji-tile st-${st}" href="${App.link(it)}" title="${esc(App.meaning(it).text)}${marks.length ? ' · ' + esc(marks.join(', ')) : ''}"><span class="lvl"></span>${cls ? '<span class="kmark">授</span>' : ''}<span class="c">${esc(it.char)}</span><span class="m">${esc(App.meaning(it).text.split(',')[0])}</span></a>`;
  };

  // ---------- Suche ----------
  // „Te-Form“, „te form“ und „て-Form“ sollen dasselbe finden: Trenner werden zu einem Leerzeichen
  // (zwischen Kana/Kanji ganz weg), Romaji-Wörter dürfen auch als Kana gemeint sein
  const SEP = /[\s\-–—_〜～~・／/\u0001]+/g;
  const JA_GAP = /(?<=[ぁ-ゖー々一-龯]) (?=[ぁ-ゖー々一-龯])/g;
  const LAT = /[a-z0-9äöüß]/;
  const flat = (s) => JP.toHira(String(s).toLowerCase()).replace(SEP, ' ').replace(JA_GAP, '').trim();
  // Treffer nur am Wortanfang, damit „te form“ nicht in „verneinte Form“ hängen bleibt
  const has = (t, v) => { for (let i = t.indexOf(v); i >= 0; i = t.indexOf(v, i + 1)) if (!i || !LAT.test(v[0]) || !LAT.test(t[i - 1])) return true; return false; };
  const kanaWord = (w) => { if (!JP.looksRomaji(w)) return null; const k = JP.romaji(w); return /^[ぁ-ゖー]+$/.test(k) ? k : null; };
  const queryVariants = (words) => {
    if (words.length > 6) return [words.join(' ')];
    return words.reduce((acc, w) => {
      const opts = [w, kanaWord(w)].filter(Boolean);
      return acc.flatMap((a) => opts.map((o) => (a ? a + ' ' : '') + o));
    }, ['']).map(flat);
  };
  App.searchText = (it) => {
    if (it._st) return it._st;
    const parts = [];
    const push = (x) => { if (x) parts.push(String(x)); };
    push(it.de); push(it.en); push(it.title); push(it.summary); push(it.kana); push(it.kanji); push(it.char); push(it.group);
    push(it.jp && JP.plain(it.jp)); push(it.jp && JP.kana(it.jp)); push(it.notes); push(it.mnemonic);
    (it.on || []).forEach(push); (it.kun || []).forEach((r) => { push(r); if (r.includes('.')) push(r.replace('.', '')); }); (it.tags || []).forEach((t) => push('#' + t));
    (it.examples || []).forEach((e) => { push(JP.plain(e.jp)); push(e.de); push(e.en); });
    (it.words || []).forEach((w) => { push(JP.plain(w.jp)); push(JP.kana(w.jp)); push(w.de); push(w.en); });
    (it.use || []).forEach((u) => { push(JP.plain(JP.useText(u.jp))); push(u.de); });
    if (it.type === 'session') { push(it.number && 'stunde ' + it.number); push(it.textbook); push(it.topic); push(it.course); push((it.notesHtml || '').replace(/<[^>]+>/g, ' ')); }
    if (it.type === 'answer' || it.type === 'journal') push((it.html || '').replace(/<[^>]+>/g, ' '));
    const s = parts.join(' \u0001 ');
    const st = { lc: s.toLowerCase(), hira: JP.toHira(s) };
    st.flat = flat(s);
    Object.defineProperty(it, '_st', { value: st, enumerable: false, configurable: true, writable: true });
    return st;
  };
  App.onChange(() => App.store.items.forEach((it) => { if (it._st) delete it._st; }));
  App.search = (q, { types, limit = 60 } = {}) => {
    q = (q || '').trim();
    if (!q) return [];
    const res = [];
    const tag = q.startsWith('#') ? q.slice(1).toLowerCase() : null;
    const lc = q.toLowerCase();
    const kanaQ = JP.looksRomaji(q) ? JP.romajiKana(q) : JP.toHira(q); // „Hund“ sucht nicht nach ふんd
    const words = flat(lc).split(' ').filter(Boolean);
    const variants = queryVariants(words);
    // Mehrere Wörter dürfen auch auseinanderstehen; kurze Romaji wie „te“ zählen nur als Kana (sonst trifft jedes deutsche „te“)
    const wordHit = (st, w) => {
      const k = kanaWord(w);
      if (k && w.length <= 2) return st.flat.includes(k);
      return st.flat.includes(w) || (!!k && k.length > 1 && st.flat.includes(k));
    };
    for (const it of App.store.items.values()) {
      if (types && !types.includes(it.type)) continue;
      let score = 0;
      if (tag) { if ((it.tags || []).some((t) => t.toLowerCase() === tag)) score = 10; }
      else {
        const st = App.searchText(it);
        const mean = [it.de, it.en].filter(Boolean).map((x) => String(x).toLowerCase()); // deutsche und englische Bedeutung
        const exact = [it.kana, it.kanji, it.char, it.jp && JP.plain(it.jp), ...mean, (it.title || '').toLowerCase()].filter(Boolean);
        if (exact.includes(q) || exact.includes(lc) || exact.map(JP.toHira).includes(kanaQ)) score = 100;
        else if (mean.some((m) => m.split(/[,;]\s*/).some((d) => d === lc || d.replace(/^(der|die|das|sich|to) /, '') === lc))) score = 80;
        else if (it.title && variants.includes(flat(it.title.split(/\s[–—-]\s/)[0]))) score = 75; // „て-Form – und dann“
        else if (st.lc.includes(lc) && (words.length < 2 || has(st.flat, flat(lc)))) score = 30 + ((mean.length ? mean : [(it.title || '').toLowerCase()]).some((m) => m.startsWith(lc)) ? 20 : 0);
        else if (kanaQ && st.hira.includes(kanaQ)) score = 25;
        else if (variants.some((v) => has(st.flat, v))) score = 28 + ([...mean, (it.title || '').toLowerCase()].some((m) => variants.some((v) => flat(m).startsWith(v))) ? 20 : 0);
        else if (words.length > 1 && words.every((w) => wordHit(st, w))) score = 15;
        // Treffer im Titel vor Treffern in Beispielen/Notizen
        if (score && score < 75 && it.title) {
          const tf = { flat: flat(it.title) };
          if (variants.some((v) => has(tf.flat, v)) || (kanaQ && tf.flat.includes(flat(kanaQ))) || (words.length > 1 && words.every((w) => wordHit(tf, w)))) score += 15;
        }
      }
      if (score) res.push({ it, score });
    }
    const order = { vocab: 0, grammar: 1, kanji: 2, phrase: 3, session: 4, prompt: 5, answer: 6, journal: 7, notebook: 8 };
    res.sort((a, b) => b.score - a.score || order[a.it.type] - order[b.it.type]);
    return res.slice(0, limit).map((r) => r.it);
  };

  // ---------- Verwandtes ----------
  App.sessionsFor = (id) => App.itemsOf('session').filter((s) => ['grammarIds', 'vocabIds', 'kanjiIds', 'phraseIds'].some((k) => (s[k] || []).includes(id)));
  App.filesFor = ({ section, source, lesson, itemId, sessionId }) => {
    const out = [];
    App.store.files.forEach((f) => {
      if (itemId) { if (f.itemId === itemId) out.push(f); return; }
      if (sessionId) { if (f.sessionId === sessionId) out.push(f); return; }
      if (section && f.section !== section) return;
      if (!App.srcMatch(f, source)) return;
      if (lesson !== undefined && lesson !== '' && String(f.lesson) !== String(lesson)) return;
      out.push(f);
    });
    return out.sort(App.byFileOrder);
  };
  const kanjiChars = (s) => Array.from(String(s || '')).filter((c) => JP.hasKanji(c) && c !== '々');
  // Grammatik: eigene Sätze aus Tagebuch + Smalltalk (js/grammar-uses-logic.js), Erkennungswort markiert; ohne Treffer nur ein kurzer Hinweis
  const usesHtml = (it, all) => {
    const docs = all.filter((x) => x.type === 'journal' || x.type === 'answer').map((x) => ({ item: x, text: App.aLogic.plainText(x.html) }));
    const r = App.grammarUsesLogic.uses(it, docs);
    if (!r.items.length) return `<p class="small muted" style="margin:0">Noch kein eigener Satz damit.</p>`;
    const mark = (u) => (u.hit ? esc(u.sentence.slice(0, u.hit.start)) + `<mark>${esc(u.sentence.slice(u.hit.start, u.hit.end))}</mark>` + esc(u.sentence.slice(u.hit.end)) : esc(u.sentence));
    return `<div class="rel-list">${r.items.map((u) => `<a class="rel-use" href="${App.link(u.item)}"><span lang="ja">${mark(u)}</span><small>${u.item.type === 'answer' ? 'Smalltalk' : 'Tagebuch'} · ${esc(App.fmtDate(u.item.date))}</small></a>`).join('')}</div>`
      + (r.more > 0 ? `<div class="small muted" style="margin-top:6px">… und ${r.more} weitere</div>` : '');
  };
  // Kanji eines Wortes: eigene Kanji-Einträge wie bisher; Zeichen ohne Eintrag kommen aus dem Kanji-Index
  // (Bedeutung + Lesungen) mit „＋ Aufnehmen“. Der Index lädt erst bei Bedarf – bis dahin steht „…“ da, dann füllt sich die Zeile.
  let kIx = null, kIxLoading = false;
  const ixRow = (c) => {
    const e = kIx && App.kanjiLogic.entry(kIx, c);
    if (kIx && !e) return '';
    const rd = e ? e.kun.map(App.kanjiLogic.kunText).concat(e.on).slice(0, 4).join('、') : '';
    const lv = App.jlptOf ? App.jlptOf({ type: 'kanji', char: c }) : '';
    const mean = e ? esc(e.de || e.en) + (e.de ? '' : ' <span class="en-tag" title="Englische Bedeutung – noch keine deutsche Übersetzung">EN</span>') : '…';
    return `<div class="rel-item sec-kanji rel-ix" data-kanji-ix="${esc(c)}"><span class="t">${esc(c)}</span><span class="x"><b>${mean}${App.levelBadge({ level: lv })}</b><small lang="ja">${esc(rd)}</small></span>`
      + (e ? `<button type="button" class="btn btn-sm btn-ghost" data-kanji-take="${esc(c)}" title="Kanji in deine Sammlung aufnehmen – es kommt in die Lernschlange">＋ Aufnehmen</button>` : '') + '</div>';
  };
  // eigenes Kanji in derselben Form: Bedeutung fett, Lesungen darunter – Tipp öffnet die Kanji-Seite
  const ownRow = (k) => {
    const rd = (k.kun || []).map(App.kanjiLogic.kunText).concat(k.on || []).slice(0, 4).join('、');
    return `<a class="rel-item sec-kanji rel-ix" href="${App.link(k)}"><span class="t">${esc(k.char)}</span><span class="x"><b>${App.meaningHtml(k)}${App.levelBadge(k)}</b><small lang="ja">${esc(rd)}</small></span></a>`;
  };
  const fillIx = () => {
    if (kIx || kIxLoading || !App.kanjiIndex) return;
    kIxLoading = true;
    App.kanjiIndex().then((ix) => {
      kIx = ix || {};
      document.querySelectorAll('[data-kanji-ix]').forEach((el) => { el.outerHTML = ixRow(el.dataset.kanjiIx); });
    }).catch((e) => console.error(e)).finally(() => { kIxLoading = false; });
  };
  const kanjiOfHtml = (chars) => {
    const uniq = [...new Set(chars)];
    const rows = uniq.map((c) => { const own = App.kanjiByChar(c); return own ? ownRow(own) : ixRow(c); });
    if (!kIx && uniq.some((c) => !App.kanjiByChar(c))) setTimeout(fillIx, 0);
    return `<div class="rel-list">${rows.join('')}</div>`;
  };
  document.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-kanji-take]');
    if (!b || !App.createKanji) return;
    b.disabled = true;
    const c = b.dataset.kanjiTake;
    try {
      const it = await App.createKanji(c);
      if (!it) { b.disabled = false; App.toast('Zu diesem Kanji hat die App keine Angaben'); return; }
      const row = b.closest('[data-kanji-ix]');
      if (row && row.isConnected) row.outerHTML = ownRow(it);
      App.toast(`${c} aufgenommen – steht jetzt in der Lernschlange`);
    } catch (err) { console.error(err); b.disabled = false; App.toast('Aufnehmen hat nicht geklappt'); }
  });
  // Wörter mit gleichem Kanji: gezeigt werden nur wenige, deshalb zuerst die, die man leicht verwechselt –
  // derselbe Stamm mit anderer Endung (下がる / 下げる, 通る / 通う), dann mehr gemeinsame Kanji, dann Gelerntes
  App.sameKanji = (it, all, learned = () => false) => {
    const chars = [...new Set(kanjiChars(it.kanji))];
    const stem = (x) => { const m = /^([^぀-ヿ]+)[぀-ゟ]+$/.exec(x.kanji || ''); return m ? m[1] : ''; };
    const own = stem(it);
    const score = (x) => (own && stem(x) === own ? 100 : 0) + chars.filter((c) => x.kanji.includes(c)).length * 10
      + (x.kanji[0] === it.kanji[0] ? 2 : 0) + (learned(x) ? 1 : 0);
    return all.filter((x) => x.type === 'vocab' && x.id !== it.id && chars.some((c) => (x.kanji || '').includes(c)))
      .map((x) => [score(x), x]).sort((a, b) => b[0] - a[0]).map(([, x]) => x);
  };
  // Vokabeln, die in einem Ausdruck stecken (auch konjugiert). Unsicheres fällt weg: gleich geschriebene Wörter mit
  // anderer Lesung (本 in 一本[いっぽん]) und reine Kana-Treffer, die mehrere Wörter sein können (あった: 会う, ある …).
  App.phraseWords = (it) => {
    if (!App.matchVocab || !it.jp) return [];
    const kana = JP.toHira(JP.kana(it.jp)), spans = new Map();
    const plain = JP.plain(it.jp);
    App.matchVocab(plain).filter((m) => !m.nested).forEach((m) => {
      if (m.form === '何で' && /^[すし]/.test(plain.slice(m.end))) return; // 何ですか ist „was“, nicht „warum“
      const read = JP.toHira(m.v.kana || ''), stem = ['verb', 'i-adj'].includes(m.v.pos) ? read.slice(0, -1) : read;
      if (JP.hasKanji(m.form) && read && !kana.includes(stem)) return;
      const key = m.start + '-' + m.end;
      if (!spans.has(key)) spans.set(key, []);
      const list = spans.get(key), w = (x) => (x.kanji || x.kana) + '|' + x.kana;
      if (!list.some((o) => w(o.v) === w(m.v))) list.push(m);
    });
    const out = [];
    spans.forEach((list) => {
      if (list.length > 1 && !JP.hasKanji(list[0].form)) list = list.filter((m) => !m.v.kanji);
      if (list.length === 1 || (list.length && JP.hasKanji(list[0].form))) out.push(...list.map((m) => m.v));
    });
    return out;
  };
  let phraseIdx = null;
  if (App.onChange) App.onChange((w) => { if (w === 'items') phraseIdx = null; });
  // Umgekehrt: Ausdrücke, in denen die Vokabel vorkommt (gleiche Schreibung zählt mit: Genki- und JLPT-Eintrag)
  App.phrasesWith = (it, all) => {
    if (!phraseIdx) {
      phraseIdx = new Map();
      all.filter((x) => x.type === 'phrase').forEach((p) => App.phraseWords(p).forEach((v) => {
        const k = (v.kanji || '') + '|' + v.kana;
        if (!phraseIdx.has(k)) phraseIdx.set(k, []);
        phraseIdx.get(k).push(p);
      }));
    }
    return phraseIdx.get((it.kanji || '') + '|' + it.kana) || [];
  };
  // Eintrag gelöscht oder alter Link: nicht in der Sackgasse stehen lassen
  App.notFound = (href, label) => `<div class="empty-state"><h3>Nicht gefunden</h3><p class="muted">Vielleicht wurde der Eintrag gelöscht oder sein Paket ist auf diesem Gerät nicht installiert.</p><a class="btn" href="${href}">${icon('back')} ${esc(label)}</a></div>`;
  App.related = (it) => {
    const groups = [];
    const all = Array.from(App.store.items.values());
    const add = (title, list, max = 8) => { const l = list.filter((x) => x && x.id !== it.id); if (l.length) groups.push({ title, items: l.slice(0, max), more: l.length - max }); };
    const manual = (it.links || []).map(App.item).filter(Boolean).concat(all.filter((x) => (x.links || []).includes(it.id)));
    add('Verknüpft', manual, 20);
    const sameLesson = (x) => it.source && x.source === it.source && String(x.lesson) === String(it.lesson);
    if (it.type === 'vocab') {
      const chars = kanjiChars(it.kanji);
      if (chars.length) groups.push({ title: 'Kanji in diesem Wort', html: kanjiOfHtml(chars) });
      const syn = App.synonymBox ? App.synonymBox(it) : '';
      if (syn) groups.push({ title: 'Synonyme', html: syn });
      add('Wörter mit gleichem Kanji', App.sameKanji(it, all, (x) => App.vocabStatus(x.id) !== 'unchecked'));
      add('Ausdrücke mit diesem Wort', App.phrasesWith(it, all), 5);
    }
    if (it.type === 'grammar') {
      add('Verwandte Grammatik', (it.related || []).map(App.item).concat(all.filter((x) => x.type === 'grammar' && (x.related || []).includes(it.id))).filter((x, i, a) => x && a.indexOf(x) === i));
      if (App.grammarUsesLogic && App.aLogic) groups.push({ title: 'Schon selbst benutzt', html: usesHtml(it, all) });
    }
    if (it.type === 'kanji') {
      add('Vokabeln mit diesem Kanji', all.filter((x) => x.type === 'vocab' && (x.kanji || '').includes(it.char)), 16);
      add('Ausdrücke mit diesem Kanji', all.filter((x) => x.type === 'phrase' && JP.plain(x.jp).includes(it.char)), 10);
      add('Kanji derselben Lektion', all.filter((x) => x.type === 'kanji' && sameLesson(x)), 16);
    }
    if (it.type === 'phrase') {
      add('Wörter darin', App.phraseWords(it), 12);
      add('Gleiche Gruppe', all.filter((x) => x.type === 'phrase' && x.group === it.group).sort((a, b) => (a.order || 0) - (b.order || 0)), 12);
      const pc = kanjiChars(JP.plain(it.jp));
      if (pc.length) groups.push({ title: 'Kanji darin', html: kanjiOfHtml(pc) });
    }
    if (it.type !== 'session') add('Im Unterricht behandelt', App.sessionsFor(it.id));
    return groups;
  };
  App.relatedHtml = (it) => {
    const gs = App.related(it);
    if (!gs.length) return '';
    return gs.map((g) => `<div class="card rel-box"><h4>${esc(g.title)}</h4>${g.html || `<div class="rel-list">${g.items.map(App.relItem).join('')}</div>${g.more > 0 ? `<div class="small muted" style="margin-top:6px">… und ${g.more} weitere</div>` : ''}`}</div>`).join('');
  };
  // Rechte Spalte der Detailseiten (Verwandtes) lässt sich einklappen – gemerkt pro Gerät (localStorage „nt-sideClosed“),
  // gilt für Grammatik, Vokabeln und Ausdrücke gleich. Zu = schmaler Streifen am rechten Rand, die Seite wird breiter.
  App.sideAside = (inner) => `<aside class="side-fold"><button type="button" class="side-toggle" data-side-toggle title="Rechte Spalte ein- oder ausklappen">${icon('next')}<span class="side-lbl-open">Einklappen</span><span class="side-lbl-closed">Verwandtes</span></button>${inner}</aside>`;
  const sideClosed = () => { try { return localStorage.getItem('nt-sideClosed') === '1'; } catch (e) { return false; } };
  if (document.documentElement) document.documentElement.classList.toggle('side-closed', sideClosed());
  document.addEventListener('click', (e) => {
    if (!e.target.closest('[data-side-toggle]')) return;
    const on = !document.documentElement.classList.contains('side-closed');
    document.documentElement.classList.toggle('side-closed', on);
    try { localStorage.setItem('nt-sideClosed', on ? '1' : '0'); } catch (err) { /* egal */ }
  });

  // Blättern auf Detailseiten (Vokabeln, Kanji, Grammatik, Ausdrücke) – überall gleich:
  // ‹ vorheriger Eintrag · Position in der Lektion/Gruppe · nächster Eintrag ›
  // list: alle Einträge in Listenreihenfolge · groupOf(it): Lektion bzw. Gruppe · label(it): kurzer Name als HTML
  App.detailHop = (it, list, groupOf, label, noun = 'Eintrag') => {
    const at = list.findIndex((x) => x.id === it.id);
    if (at < 0) return '';
    const prev = list[at - 1], next = list[at + 1];
    const g = groupOf(it), same = list.filter((x) => groupOf(x) === g), pos = same.findIndex((x) => x.id === it.id);
    const hop = (x, fwd) => `<a class="btn btn-sm hop-btn" href="${App.link(x)}" title="${fwd ? 'Nächster' : 'Vorheriger'} ${noun}">${fwd ? '' : icon('back')}<span class="hop-lbl">${label(x)}</span>${fwd ? icon('next') : ''}</a>`;
    if (!prev && !next) return '';
    return `<div class="detail-hop">${prev ? hop(prev, false) : ''}${same.length > 1 ? `<span class="hop-pos" title="Position in ${esc(g)}">${pos + 1} / ${same.length}</span>` : ''}${next ? hop(next, true) : ''}</div>`;
  };

  // ---------- Filter-Leiste (Quelle / Lektion) ----------
  // Auswahlfeld mit Häkchen (Mehrfachauswahl). Ohne Häkchen = kein Filter; die Auswahl steht mit | getrennt im Query-Parameter.
  // opts: [{ value, html, short }] – html ist die Zeile in der Liste, short der Text im zugeklappten Feld.
  let mselOpen = '';
  const multiSelect = (param, allLabel, manyLabel, opts, active) => {
    const on = App.qList(active).filter((v) => opts.some((o) => o.value === v));
    const label = !on.length ? allLabel : on.length === 1 ? opts.find((o) => o.value === on[0]).short : `${manyLabel}: ${on.length}`;
    return `<details class="msel ${on.length ? 'on' : ''}" data-msel="${param}" ${mselOpen === param ? 'open' : ''}><summary class="input"><span class="msel-label">${esc(label)}</span></summary>
      <div class="msel-pop card">${opts.map((o) => `<label><input type="checkbox" value="${esc(o.value)}" ${on.includes(o.value) ? 'checked' : ''}>${o.html}</label>`).join('')}
      ${on.length ? `<button type="button" class="msel-clear" data-msel-clear>Auswahl aufheben</button>` : ''}</div></details>`;
  };
  // Am Handy ragt die Liste rechter Felder über den Rand: so weit nach links rücken, dass sie ganz zu sehen ist
  document.addEventListener('toggle', (e) => {
    const d = e.target;
    if (!d.matches || !d.matches('details.msel') || !d.open) return;
    const pop = d.querySelector('.msel-pop');
    pop.style.left = '';
    const over = pop.getBoundingClientRect().right - (document.documentElement.clientWidth - 8);
    if (over > 0) pop.style.left = -Math.min(over, Math.max(0, d.getBoundingClientRect().left - 8)) + 'px';
  }, true);
  App.sourceSelect = (items, active, param = 'src') => {
    const counts = {};
    items.forEach((it) => App.srcsOf(it).forEach((s) => { counts[s] = (counts[s] || 0) + 1; }));
    const names = App.sources().map((s) => s.name).filter((n) => counts[n]);
    Object.keys(counts).forEach((n) => { if (!names.includes(n)) names.push(n); });
    if (names.length < 1) return '';
    return multiSelect(param, 'Quelle', 'Quellen', names.map((n) => ({ value: n, short: n, html: `<span class="sw" style="--c:${App.sourceColor(n)}"></span><span class="grow">${esc(n)}</span><span class="muted small">${counts[n]}</span>` })), active);
  };
  // JLPT-Niveau: N5…N1 + „ohne Niveau“ (Einträge ohne Niveau). Setzt q.lvl ('N5'…'N1', 'none' oder mehrere davon).
  App.levelSelect = (active, param = 'lvl') => multiSelect(param, 'Niveau', 'Niveaus',
    App.JLPT_LEVELS.map((l) => ({ value: l, short: l, html: `<span class="badge lvl lvl-${l.toLowerCase()}">${l}</span>` })).concat([{ value: 'none', short: 'ohne Niveau', html: 'ohne Niveau' }]), active);
  document.addEventListener('change', (e) => {
    const d = e.target.closest && e.target.closest('[data-msel]');
    if (!d) return;
    mselOpen = d.dataset.msel; // bleibt nach dem Neuzeichnen offen, damit man mehrere Häkchen setzen kann
    const patch = { [d.dataset.msel]: Array.from(d.querySelectorAll('input:checked')).map((c) => c.value).join('|') };
    // Andere Quelle gewählt: die Lektion gehört zur alten Auswahl. Bliebe sie stehen, filterte sie unsichtbar weiter,
    // sobald die neue Quelle keine Lektionen hat (z. B. JLPT) – das Lektionsfeld ist dann gar nicht mehr da.
    if (d.dataset.msel === 'src') patch.l = '';
    App.setQuery(patch);
  });
  document.addEventListener('click', (e) => {
    const d = e.target.closest && e.target.closest('[data-msel]');
    if (d && e.target.closest('[data-msel-clear]')) { mselOpen = ''; App.setQuery({ [d.dataset.msel]: '' }); return; }
    mselOpen = '';
    document.querySelectorAll('details.msel[open]').forEach((x) => { if (x !== d) x.open = false; });
  });
  document.addEventListener('keydown', (e) => {
    if (e.key !== 'Escape') return;
    mselOpen = '';
    document.querySelectorAll('details.msel[open]').forEach((x) => { x.open = false; });
  });
  App.lessonSelect = (items, active, param = 'l') => {
    const ls = Array.from(new Set(items.map((i) => i.lesson).filter((l) => l !== '' && l != null))).sort((a, b) => (+a) - (+b) || String(a).localeCompare(String(b)));
    if (!ls.length) return '';
    return `<select class="input" data-q-select="${param}"><option value="">Lektion</option>${ls.map((l) => `<option value="${esc(l)}" ${String(active) === String(l) ? 'selected' : ''}>Lektion ${esc(l)}</option>`).join('')}</select>`;
  };
  // Filter-Buttons (data-q-xxx) setzen Query-Parameter
  document.addEventListener('click', (e) => {
    const b = e.target.closest('button, a');
    if (!b) return;
    for (const a of b.attributes) {
      if (a.name.startsWith('data-q-') && a.name !== 'data-q-select') { e.preventDefault(); App.setQuery({ [a.name.slice(7)]: a.value }); return; }
    }
  });
  document.addEventListener('change', (e) => {
    const s = e.target.closest('[data-q-select]');
    if (s) App.setQuery({ [s.dataset.qSelect]: s.value });
  });

  // ---------- Dateien ----------
  const EXT_COLOR = { pdf: '#c8402a', image: '#2b8a8f', slides: '#d9730d', notebook: '#7a4b93', video: '#3f7fbf', audio: '#3f7fbf', doc: '#2f4f86', deck: '#4c6ef5', other: '#7d7f89' };
  const EXT_LABEL = { pdf: 'PDF', image: 'Bild', slides: 'Folien', notebook: 'Notiz', video: 'Video', audio: 'Audio', doc: 'Text', deck: 'Deck', other: 'Datei' };
  App.fileCard = (f) => {
    const k = App.fileKind(f);
    const ink = App.store.inkCount.get(f.id);
    const ext = (f.name.split('.').pop() || '').toUpperCase().slice(0, 5);
    return `<div class="file-card" data-open-file="${f.id}">
      <div class="thumb">${k === 'image' ? `<img data-thumb="${f.id}" alt="">` : `<span class="ext" style="--c:${EXT_COLOR[k]}">${esc(k === 'notebook' ? '✎' : ext || EXT_LABEL[k])}</span>`}${PTH.KINDS.includes(k) ? `<img class="pdf-thumb" data-pdf-thumb="${f.id}" alt="" hidden>` : ''}${k === 'notebook' ? `<canvas data-nb-thumb="${f.id}"></canvas>` : ''}
      ${ink ? `<span class="ink-dot">✎ ${ink}</span>` : ''}</div>
      <div class="info"><b title="${esc(f.name)}">${esc(f.name)}</b>
      <div class="row" style="gap:4px">${App.srcBadge(f)}<span class="badge">${EXT_LABEL[k]}</span></div></div></div>`;
  };
  // ---------- Reihenfolge der Dateikarten ----------
  // Platz einer Datei: selbst gesetzt (f.order) oder – solange nie verschoben – neueste zuerst
  App.fileOrder = (f) => (typeof f.order === 'number' ? f.order : -(f.created || 0));
  App.byFileOrder = (a, b) => App.fileOrder(a) - App.fileOrder(b);
  // files = die sichtbaren Dateien in der neuen Reihenfolge. Sie tauschen nur ihre bisherigen Plätze untereinander,
  // gerade nicht sichtbare (gefilterte) Dateien bleiben, wo sie sind. Ergebnis: [[datei, neuerPlatz], …] nur für Geändertes
  App.reorderKeys = (files) => {
    const keys = files.map(App.fileOrder).sort((a, b) => a - b);
    for (let i = 1; i < keys.length; i++) if (keys[i] <= keys[i - 1]) keys[i] = keys[i - 1] + 1;
    return files.map((f, i) => [f, keys[i]]).filter(([f, k]) => App.fileOrder(f) !== k);
  };
  App.reorderFiles = async (ids) => {
    const ch = App.reorderKeys(ids.map((id) => App.store.files.get(id)).filter(Boolean));
    if (!ch.length) return;
    ch.forEach(([f, k]) => { f.order = k; });
    await App.db.putMany('files', ch.map(([f]) => f));
    App.emit('files');
  };
  // Karten ziehen: Maus sofort, Finger/Stift nach kurzem Gedrückthalten (sonst wäre Scrollen nicht mehr möglich)
  let drag = null;
  const HOLD_MS = 350, SLOP = 8;
  const endDrag = (save) => {
    const d = drag;
    if (!d) return;
    drag = null;
    clearTimeout(d.timer);
    d.card.classList.remove('dragging');
    d.grid.classList.remove('sorting');
    if (!d.active) return;
    // der Klick nach dem Loslassen soll die Datei nicht öffnen
    const stop = (e) => { e.stopPropagation(); e.preventDefault(); };
    document.addEventListener('click', stop, { capture: true, once: true });
    setTimeout(() => document.removeEventListener('click', stop, { capture: true }), 50);
    if (d.target) d.target.classList.remove('drop-over');
    // auf einen Ordner der Bibliothek fallen gelassen = hineinlegen (data-folder-drop="" = aus dem Ordner nehmen)
    if (save && d.target) App.moveToFolder([d.card.dataset.openFile], d.target.dataset.folderDrop).then(() => App.render(true));
    else if (save && !d.grid.hasAttribute('data-nosort')) App.reorderFiles($$('.file-card[data-open-file]', d.grid).map((c) => c.dataset.openFile));
    else App.render(true);
  };
  const startDrag = () => { drag.active = true; drag.card.classList.add('dragging'); drag.grid.classList.add('sorting'); };
  document.addEventListener('pointerdown', (e) => {
    if (drag || e.button > 0 || !e.target.closest) return;
    const card = e.target.closest('.file-card[data-open-file]');
    const grid = card && card.closest('.file-grid:not([data-fixed])');
    // data-nosort (Bibliothek sortiert nach Datum, Name …): kein Umsortieren, aber Ziehen auf einen Ordner geht
    if (!grid || (grid.children.length < 2 && !document.querySelector('[data-folder-drop]'))) return;
    drag = { card, grid, id: e.pointerId, x: e.clientX, y: e.clientY, active: false, mouse: e.pointerType === 'mouse' };
    if (!drag.mouse) drag.timer = setTimeout(() => { if (drag && !drag.active) startDrag(); }, HOLD_MS);
  });
  document.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    if (!drag.active) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < SLOP) return;
      if (!drag.mouse) { endDrag(false); return; } // vor Ablauf der Haltezeit bewegt = Scrollen
      startDrag();
    }
    const el = document.elementFromPoint(e.clientX, e.clientY);
    const target = (el && el.closest && el.closest('[data-folder-drop]')) || null;
    if (target !== drag.target) {
      if (drag.target) drag.target.classList.remove('drop-over');
      if (target) target.classList.add('drop-over');
      drag.target = target;
    }
    if (target || drag.grid.hasAttribute('data-nosort')) return;
    const over = el && el.closest && el.closest('.file-card');
    if (!over || over === drag.card || over.parentNode !== drag.grid) return;
    const after = drag.card.compareDocumentPosition(over) & Node.DOCUMENT_POSITION_FOLLOWING;
    drag.grid.insertBefore(drag.card, after ? over.nextSibling : over);
  });
  document.addEventListener('pointerup', (e) => { if (drag && e.pointerId === drag.id) endDrag(true); });
  document.addEventListener('pointercancel', (e) => { if (drag && e.pointerId === drag.id) endDrag(false); });
  // während des Ziehens mit dem Finger nicht scrollen; kein Kontextmenü durch das Gedrückthalten; Bilder nicht „herausziehen“
  document.addEventListener('touchmove', (e) => { if (drag && drag.active && e.cancelable) e.preventDefault(); }, { passive: false });
  document.addEventListener('contextmenu', (e) => { if (drag && !drag.mouse) e.preventDefault(); });
  document.addEventListener('dragstart', (e) => { if (e.target.closest && e.target.closest('.file-grid:not([data-fixed]) .file-card')) e.preventDefault(); });

  const urls = [];
  // Notizblätter: erste Seite (Papier + Handschrift) direkt in die Karte zeichnen – immer der aktuelle Stand
  const hydrateNotebookThumbs = (root) => {
    if (!App.ink || !App.ink.preview) return;
    for (const cv of $$('canvas[data-nb-thumb]', root)) {
      const box = cv.parentNode;
      App.ink.preview(cv, cv.dataset.nbThumb, { page: 0, crop: false, always: true, maxH: box.clientHeight || 160 })
        .then((ok) => { if (ok) box.classList.add('has-prev'); }).catch((e) => console.warn('Notizblatt-Vorschau:', e));
    }
  };
  App.hydrateThumbs = async (root) => {
    hydratePdfThumbs(root);
    hydrateNotebookThumbs(root);
    for (const img of $$('img[data-thumb]', root)) {
      const b = await App.fileBlob(img.dataset.thumb);
      if (b) { const u = URL.createObjectURL(b); urls.push(u); img.src = u; }
    }
  };

  // ---------- Vorschaubilder (erste Seite, klein gerendert und im Store 'thumbs' aufbewahrt) ----------
  // PDF: erste Seite · Video: erstes Bild · Office-Dateien: das in der Datei mitgespeicherte Vorschaubild · Text: der Anfang.
  // Bilder zeigen sich selbst, Notizblätter werden live gezeichnet (hydrateNotebookThumbs), Ton hat keine erste Seite.
  const PTH = App.pdfThumb = {};
  PTH.WIDTH = 400;
  PTH.KINDS = ['pdf', 'video', 'slides', 'doc', 'deck', 'other'];
  // Office-Formate sind ZIP-Archive und bringen oft ein fertiges Vorschaubild mit (PowerPoint/Word, LibreOffice, Keynote/Pages)
  const ZIP_THUMBS = ['docProps/thumbnail.jpeg', 'docProps/thumbnail.jpg', 'docProps/thumbnail.png', 'Thumbnails/thumbnail.png', 'QuickLook/Thumbnail.jpg', 'QuickLook/Thumbnail.png', 'preview.jpg'];
  PTH.zipThumb = (entries) => ZIP_THUMBS.map((n) => entries.find((e) => e.name === n)).find(Boolean) || null;
  // Textanfang in Zeilen der Breite cols, höchstens rows Zeilen
  PTH.textLines = (text, cols, rows) => {
    const out = [];
    for (const line of String(text).split(/\r?\n/)) {
      if (!line) out.push('');
      for (let i = 0; i < line.length && out.length < rows; i += cols) out.push(line.slice(i, i + cols));
      if (out.length >= rows) break;
    }
    return out.slice(0, rows);
  };
  const canvasJpeg = (cv) => new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.82));
  const zipThumbOf = async (blob) => {
    const bytes = new Uint8Array(await blob.arrayBuffer());
    if (bytes.length < 4 || bytes[0] !== 0x50 || bytes[1] !== 0x4b) return null; // kein ZIP
    const e = PTH.zipThumb(App.paketLogic.zipEntries(bytes));
    if (!e) return null;
    const raw = bytes.subarray(e.dataStart, e.dataStart + e.compSize);
    const data = e.method === 0 ? raw : new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());
    return new Blob([data], { type: e.name.endsWith('.png') ? 'image/png' : 'image/jpeg' });
  };
  const videoFrame = (blob) => new Promise((res, rej) => {
    const v = document.createElement('video');
    const u = URL.createObjectURL(blob);
    const done = (fn, x) => { clearTimeout(timer); URL.revokeObjectURL(u); v.removeAttribute('src'); fn(x); };
    const timer = setTimeout(() => done(rej, new Error('Video-Vorschau: Zeit abgelaufen')), 15000);
    v.muted = true; v.playsInline = true; v.preload = 'auto';
    v.onloadeddata = () => { v.currentTime = Math.min(0.1, (v.duration || 1) / 2); };
    v.onseeked = () => {
      const sz = PTH.size(v.videoWidth, v.videoHeight);
      const cv = document.createElement('canvas');
      cv.width = sz.w; cv.height = sz.h;
      cv.getContext('2d').drawImage(v, 0, 0, sz.w, Math.round(v.videoHeight * sz.scale));
      canvasJpeg(cv).then((b) => done(res, b));
    };
    v.onerror = () => done(rej, new Error('Video-Vorschau: nicht lesbar'));
    v.src = u;
  });
  const textThumb = async (blob) => {
    const lines = PTH.textLines(await blob.slice(0, 4000).text(), 46, 17);
    if (!lines.some((l) => l.trim())) return null;
    const cv = document.createElement('canvas');
    cv.width = PTH.WIDTH; cv.height = 300;
    const ctx = cv.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cv.width, cv.height);
    ctx.fillStyle = '#2a2a33'; ctx.font = '14px system-ui, "Noto Sans JP", sans-serif'; ctx.textBaseline = 'top';
    lines.forEach((l, i) => ctx.fillText(l, 14, 12 + i * 17));
    return canvasJpeg(cv);
  };
  // Vorschaubild für eine beliebige Datei; null = dieses Format hat keins
  PTH.renderAny = async (blob, f) => {
    const k = App.fileKind(f);
    if (k === 'pdf') return PTH.render(blob);
    if (k === 'video') return videoFrame(blob);
    if (/\.(txt|md|csv|tsv)$/i.test(f.name || '')) return textThumb(blob);
    return zipThumbOf(blob);
  };
  // Die Karte zeigt nur den Seitenanfang (4:3) – mehr als ein Quadrat wird nie gebraucht
  PTH.size = (w, h, target = PTH.WIDTH) => {
    const scale = target / w;
    return { scale, w: target, h: Math.min(Math.round(h * scale), target) };
  };
  PTH.render = async (blob) => {
    const lib = await App.ink.pdfjs();
    const pdf = await lib.getDocument({
      data: await blob.arrayBuffer(),
      cMapUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/cmaps/', cMapPacked: true,
      standardFontDataUrl: 'https://cdn.jsdelivr.net/npm/pdfjs-dist@3.11.174/standard_fonts/',
    }).promise;
    try {
      const page = await pdf.getPage(1);
      const vp1 = page.getViewport({ scale: 1 });
      const sz = PTH.size(vp1.width, vp1.height);
      const cv = document.createElement('canvas');
      cv.width = sz.w; cv.height = sz.h;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, sz.w, sz.h);
      // intent 'print': rendert ohne requestAnimationFrame – läuft so auch weiter, wenn das Fenster gerade im Hintergrund ist
      await page.render({ canvasContext: ctx, viewport: page.getViewport({ scale: sz.scale }), intent: 'print' }).promise;
      return await new Promise((res) => cv.toBlob(res, 'image/jpeg', 0.82));
    } finally { pdf.destroy(); }
  };
  const thumbUrls = new Map(); // Datei-ID -> Objekt-URL (bleibt für die Sitzung, damit Karten beim Neuzeichnen nicht flackern)
  const thumbFailed = new Set(); // defekte PDFs in dieser Sitzung nicht nochmal versuchen
  const thumbQueue = [];
  let thumbRunning = false;
  const showThumb = (img, url) => {
    img.onload = () => { img.classList.toggle('wide', img.naturalHeight / img.naturalWidth < 0.75); img.hidden = false; img.parentNode.classList.add('has-prev'); };
    img.src = url;
  };
  PTH.url = async (id) => {
    if (thumbUrls.has(id)) return thumbUrls.get(id);
    let blob = (await App.db.get('thumbs', id))?.blob;
    if (!blob) {
      const f = App.store.files.get(id);
      const src = f && await App.fileBlob(id);
      if (!src) return null;
      blob = await PTH.renderAny(src, f);
      if (!blob) { thumbFailed.add(id); return null; } // kein Vorschaubild in dieser Datei: in dieser Sitzung nicht nochmal einlesen
      if (App.store.files.has(id)) await App.db.put('thumbs', { id, blob }); // inzwischen gelöscht? dann nicht aufbewahren
    }
    const u = URL.createObjectURL(blob);
    thumbUrls.set(id, u);
    return u;
  };
  PTH.forget = (id) => { const u = thumbUrls.get(id); if (u) URL.revokeObjectURL(u); thumbUrls.delete(id); thumbFailed.delete(id); };
  async function runThumbs() {
    if (thumbRunning) return;
    thumbRunning = true;
    while (thumbQueue.length) {
      const img = thumbQueue.shift();
      const id = img.dataset.pdfThumb;
      if (!img.isConnected || thumbFailed.has(id)) continue;
      try {
        const u = await PTH.url(id);
        if (u) showThumb(img, u);
      } catch (e) {
        console.warn('Vorschau konnte nicht erzeugt werden:', id, e);
        thumbFailed.add(id);
      }
    }
    thumbRunning = false;
  }
  // Schon bekannte Vorschauen sofort zeigen, die übrigen erst, wenn die Karte ins Bild kommt – eine nach der anderen
  const hydratePdfThumbs = (root) => {
    const todo = [];
    for (const img of $$('img[data-pdf-thumb]', root)) {
      const u = thumbUrls.get(img.dataset.pdfThumb);
      if (u) showThumb(img, u); else if (!thumbFailed.has(img.dataset.pdfThumb)) todo.push(img);
    }
    if (!todo.length) return;
    // beobachtet wird der Rahmen – das Bild selbst ist bis zum Laden versteckt und käme nie „ins Bild“
    const io = new IntersectionObserver((es) => {
      es.forEach((e) => { if (e.isIntersecting) { io.unobserve(e.target); thumbQueue.push(e.target.querySelector('img[data-pdf-thumb]')); } });
      runThumbs();
    }, { rootMargin: '200px' });
    todo.forEach((img) => io.observe(img.parentNode));
  };
  App.onChange((w) => { if (w === 'route') { urls.splice(0).forEach((u) => URL.revokeObjectURL(u)); } });
  document.addEventListener('click', (e) => {
    const c = e.target.closest('[data-open-file]');
    if (c) App.openFile(c.dataset.openFile, { page: +c.dataset.openPage || 0 });
  });

  App.downloadBlob = (blob, name) => {
    const u = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(u), 4000);
  };
  // Datei abgeben: Teilen-Dialog des Geräts (iPad: „In Dateien sichern“), sonst Download → shared | downloaded | cancelled | blocked
  App.shareOrDownload = async (blob, name, { share = true } = {}) => {
    const nav = typeof navigator === 'undefined' ? null : navigator;
    if (share && nav && nav.canShare && nav.share && typeof File !== 'undefined') {
      const file = new File([blob], name, { type: blob.type });
      if (nav.canShare({ files: [file] })) {
        try { await nav.share({ files: [file] }); return 'shared'; } catch (e) {
          if (e && e.name === 'AbortError') return 'cancelled';
          if (e && e.name === 'NotAllowedError') return 'blocked'; // keine Nutzergeste mehr (Bauen hat zu lange gedauert)
          console.error('Teilen fehlgeschlagen', e);
        }
      }
    }
    App.downloadBlob(blob, name);
    return 'downloaded';
  };
  // opts.page: PDF auf dieser Seite öffnen
  App.openFile = async (id, opts = {}) => {
    const f = App.store.files.get(id);
    if (!f) return;
    const k = App.fileKind(f);
    if (k === 'pdf' || k === 'image' || k === 'notebook') return App.ink.open(id, k === 'pdf' && opts.page ? { page: opts.page } : {});
    const blob = await App.fileBlob(id);
    const url = URL.createObjectURL(blob);
    let body = '';
    if (k === 'video') body = `<video src="${url}" controls style="width:100%;border-radius:12px"></video>`;
    else if (k === 'audio') body = `<audio src="${url}" controls style="width:100%"></audio>`;
    else if (k === 'slides') body = `<p><b>PowerPoint-Präsentation</b> (${App.fmtSize(f.size)}). Browser können PowerPoint-Dateien nicht direkt anzeigen – mit „Öffnen“ startet PowerPoint.</p>
      <div class="card" style="background:var(--budo-soft);border-color:transparent"><b>Tipp zum Mitschreiben:</b> In PowerPoint <i>Datei › Speichern unter › PDF</i> wählen und das PDF hier hochladen. Dann kannst du direkt mit dem Stift auf die Folien schreiben.
      <div style="margin-top:10px"><button class="btn btn-sm" data-add-pdf>${icon('upload')} PDF-Version hinzufügen</button></div></div>`;
    else body = `<p>${esc(f.name)} (${App.fmtSize(f.size)})</p><p class="muted">Diese Datei wird mit dem passenden Programm geöffnet.</p>`;
    body += `<div class="small muted" style="margin-top:12px">${f.note ? esc(f.note) : ''}</div>`;
    const md = App.modal({
      title: esc(f.name), body, wide: k === 'video',
      foot: `<button class="btn btn-danger btn-ghost" data-del>${icon('trash')} Löschen</button><span class="grow"></span><button class="btn" data-edit>${icon('edit')} Details</button><button class="btn btn-primary" data-dl>${icon('download')} Öffnen / Herunterladen</button>`,
      onClose: () => URL.revokeObjectURL(url),
    });
    md.el.querySelector('[data-dl]').onclick = () => App.downloadBlob(blob, f.name);
    md.el.querySelector('[data-edit]').onclick = () => { md.close(); App.editFileMeta(f); };
    md.el.querySelector('[data-del]').onclick = async () => { if (await App.confirm(`„${f.name}“ endgültig löschen?`)) { await App.deleteFile(f.id); md.close(); App.toast('Datei gelöscht'); } };
    const ap = md.el.querySelector('[data-add-pdf]');
    if (ap) ap.onclick = () => { md.close(); App.uploadDialog({ source: f.source, lesson: f.lesson, section: f.section, sessionId: f.sessionId, role: f.role, accept: 'application/pdf' }); };
  };

  // Blätter aus Anwenden und Buchaufgaben behalten ihren Bereich (er wird nur für sie selbst angeboten)
  const OWN_SECTIONS = { apply: 'Anwenden', exercise: 'Buchaufgaben' };
  const sectionOptions = (cur) => [['library', 'Allgemein / Bibliothek'], ['grammar', 'Grammatik'], ['vocab', 'Vokabeln'], ['kanji', 'Kanji'], ['phrase', 'Ausdrücke'], ['session', 'Unterricht']]
    .concat(OWN_SECTIONS[cur] ? [[cur, OWN_SECTIONS[cur]]] : [])
    .map(([v, l]) => `<option value="${v}" ${cur === v ? 'selected' : ''}>${l}</option>`).join('');
  // Eine aktuelle Quelle, die nicht in den Einstellungen steht (z. B. „JLPT N5“ aus einem Paket), bleibt als gewählte Option erhalten
  App.sourceOptions = (cur, empty = true) => {
    const list = App.sources();
    const extra = cur && !list.some((s) => s.name === cur) ? `<option selected>${esc(cur)}</option>` : '';
    return (empty ? '<option value="">– keine –</option>' : '') + list.map((s) => `<option ${cur === s.name ? 'selected' : ''}>${esc(s.name)}</option>`).join('') + extra;
  };
  App.fileMetaForm = (f) => `<div class="form">
      <div class="two"><div class="field"><label>Quelle</label><select class="input" name="source">${App.sourceOptions(f.source)}</select></div>
      <div class="field"><label>Lektion / Kapitel</label><input class="input" name="lesson" value="${esc(f.lesson ?? '')}" placeholder="z. B. 3"></div></div>
      <div class="two"><div class="field"><label>Bereich</label><select class="input" name="section">${sectionOptions(f.section)}</select></div>
      <div class="field"><label>Schlagwörter <small>mit Komma trennen</small></label><input class="input" name="tags" value="${esc((f.tags || []).join(', '))}"></div></div>
      <div class="field"><label>Notiz</label><input class="input" name="note" value="${esc(f.note || '')}"></div></div>`;
  const readMeta = (root) => {
    const g = (n) => root.querySelector(`[name="${n}"]`);
    return { source: g('source').value, lesson: g('lesson').value.trim(), section: g('section').value, tags: g('tags').value.split(',').map((t) => t.trim().toLowerCase()).filter(Boolean), note: g('note').value.trim() };
  };
  App.editFileMeta = (f, opts = {}) => {
    const md = App.modal({
      title: 'Datei-Details', body: `<div class="field" style="margin-bottom:14px"><label>Name</label><input class="input" name="fname" value="${esc(f.name)}"></div>` + App.fileMetaForm(f),
      foot: '<button class="btn" data-no>Abbrechen</button><button class="btn btn-primary" data-ok>Speichern</button>',
    });
    md.el.querySelector('[data-no]').onclick = md.close;
    md.el.querySelector('[data-ok]').onclick = async () => {
      Object.assign(f, readMeta(md.el), { name: md.el.querySelector('[name=fname]').value.trim() || f.name });
      await App.updateFile(f); md.close(); App.toast('Gespeichert');
      if (opts.onSave) opts.onSave(f);
    };
  };
  // Upload-Dialog. defaults: {source, lesson, section, sessionId, itemId, role, accept}
  App.uploadDialog = (d = {}) => new Promise((resolve) => {
    let picked = [];
    const body = `<div class="dropzone" data-drop>${icon('upload')}<div style="margin-top:6px"><b>Dateien hier ablegen</b> oder tippen zum Auswählen</div>
        <div class="small">PDF, Bilder (Fotos von Buchseiten), PowerPoint, Videos, Anki-Decks …</div>
        <input type="file" multiple hidden ${d.accept ? `accept="${d.accept}"` : ''}></div>
      <div data-list class="small" style="margin:10px 0"></div>` + App.fileMetaForm({ source: d.source || '', lesson: d.lesson ?? '', section: d.section || 'library', tags: d.tags || [] });
    let done = false;
    const md = App.modal({ title: d.title || 'Dateien hinzufügen', body, foot: '<button class="btn" data-no>Abbrechen</button><button class="btn btn-primary" data-ok disabled>Hochladen</button>', onClose: () => { if (!done) resolve([]); } });
    const inp = md.el.querySelector('input[type=file]');
    const dz = md.el.querySelector('[data-drop]');
    const okB = md.el.querySelector('[data-ok]');
    const show = () => { md.el.querySelector('[data-list]').innerHTML = picked.map((f) => `• ${esc(f.name)} <span class="muted">(${App.fmtSize(f.size)})</span>`).join('<br>'); okB.disabled = !picked.length; };
    dz.onclick = () => inp.click();
    inp.onchange = () => { picked = picked.concat(Array.from(inp.files)); show(); };
    dz.addEventListener('dragover', (e) => { e.preventDefault(); dz.classList.add('over'); });
    dz.addEventListener('dragleave', () => dz.classList.remove('over'));
    dz.addEventListener('drop', (e) => { e.preventDefault(); dz.classList.remove('over'); picked = picked.concat(Array.from(e.dataTransfer.files)); show(); });
    if (d.files) { picked = d.files; setTimeout(show); }
    md.el.querySelector('[data-no]').onclick = md.close;
    okB.onclick = async () => {
      const meta = readMeta(md.el);
      okB.disabled = true; okB.textContent = 'Speichere …';
      const out = [];
      for (const file of picked) out.push(await App.addFile(file, Object.assign({}, meta, { sessionId: d.sessionId, itemId: d.itemId, role: d.role, folder: d.folder })));
      done = true; md.close();
      App.toast(out.length === 1 ? 'Datei gespeichert' : `${out.length} Dateien gespeichert`);
      resolve(out);
    };
  });
  // Neues handschriftliches Notizbuch
  // d.askName === false → ohne Titel-Abfrage (d.name); { open: false } → Viewer nicht öffnen
  App.newNotebook = async (d = {}, { open = true } = {}) => {
    const pick = await App.ink.pickSheet({ title: 'Neues Notizblatt', current: d.paper, orient: d.orient === 'land' ? 'land' : 'port' });
    if (!pick) return null;
    const { paper } = pick;
    let name = d.name;
    if (d.askName !== false) {
      const r = await App.ask('Neues Notizblatt', [{ label: 'Titel', value: d.name || 'Notizen ' + App.fmtDate(new Date()) }]);
      if (!r) return null;
      name = r[0];
    }
    const blob = new Blob(['{}'], { type: 'application/x-notebook' });
    const meta = Object.assign({}, d, { name: name || 'Notizen', mime: 'application/x-notebook', pages: 1, paper });
    delete meta.askName; delete meta.orient;
    if (pick.orient === 'land') meta.orient = 'land';
    const f = await App.addFile(blob, meta);
    f.mime = 'application/x-notebook'; f.pagePapers = [paper]; await App.updateFile(f);
    if (open) App.ink.open(f.id);
    return f;
  };

  // ---------- Eintrags-Auswahl (für Verknüpfungen) ----------
  // Gesuchte Kanji, die noch nicht in der Sammlung stehen, lassen sich „neu anlegen“ (Wert „new:駅“): sie werden
  // beim Übernehmen fertig ausgefüllt gespeichert (App.createKanji, kanjiDefaults = Quelle/Lektion/Schlagwörter)
  const NEW = 'new:';
  // q: Startsuche (z. B. der markierte Text) · selected darf App.pickNew(c) enthalten = Kanji c ist zum Anlegen vorgewählt
  App.pickNew = (c) => NEW + c;
  App.pickItems = ({ title = 'Einträge auswählen', types = ['vocab', 'grammar', 'kanji', 'phrase'], selected = [], single = false, kanjiDefaults = {}, q: q0 = '' } = {}) => new Promise((resolve) => {
    const sel = new Set(selected);
    let kIndex = null;
    const body = document.createElement('div');
    body.innerHTML = `<div class="row"><input class="input grow" data-pen-search placeholder="Suchen (Deutsch, かな, 漢字, Romaji) …" autofocus>
      <select class="input" data-t><option value="">Alle Bereiche</option>${types.map((t) => `<option value="${t}">${App.SECTIONS[t].label}</option>`).join('')}</select></div>
      <div class="picker-list"></div>`;
    const inp = body.querySelector('input'), list = body.querySelector('.picker-list'), tsel = body.querySelector('[data-t]');
    inp.value = q0;
    const draw = () => {
      const q = inp.value.trim();
      const ts = tsel.value ? [tsel.value] : types;
      let res = q ? App.search(q, { types: ts, limit: 80 }) : Array.from(App.store.items.values()).filter((x) => ts.includes(x.type)).sort((a, b) => (b.updated || 0) - (a.updated || 0)).slice(0, 40);
      const selectedItems = Array.from(sel).map(App.item).filter(Boolean).filter((x) => !res.includes(x));
      if (!q) res = selectedItems.concat(res);
      const KL = App.kanjiLogic;
      // mehrere Kanji auf einmal gesucht (駅働): die vorhandenen einzeln zeigen
      if (ts.includes('kanji')) res = Array.from(new Set(Array.from(q).map(App.kanjiByChar).filter(Boolean).concat(res)));
      const fresh = ts.includes('kanji') && kIndex ? [...new Set(Array.from(sel).filter((v) => v.startsWith(NEW)).map((v) => v.slice(NEW.length)).concat(KL.newChars(q, kIndex, App.kanjiByChar)))] : [];
      const sk = App.SECTIONS.kanji;
      list.innerHTML = fresh.map((c) => { const e = KL.entry(kIndex, c); return `<label class="picker-row ${sk.cls}"><input type="${single ? 'radio' : 'checkbox'}" name="pk" value="${NEW}${esc(c)}" ${sel.has(NEW + c) ? 'checked' : ''}>
        <span class="badge sec ${sk.cls}">${sk.label}</span><span class="jp" lang="ja">${esc(c)}</span><span class="muted small grow">${App.meaningHtml(e)}</span><span class="badge">＋ neu anlegen</span></label>`; }).join('') + res.map((it) => `<label class="picker-row ${App.SECTIONS[it.type].cls}"><input type="${single ? 'radio' : 'checkbox'}" name="pk" value="${it.id}" ${sel.has(it.id) ? 'checked' : ''}>
        <span class="badge sec ${App.SECTIONS[it.type].cls}">${App.SECTIONS[it.type].label}</span><span class="jp">${it.type === 'grammar' ? esc(it.title) : App.itemMain(it)}</span><span class="muted small grow">${esc(App.itemSub(it) || '')}</span>${App.srcBadge(it)}</label>`).join('') || '<div class="muted" style="padding:14px">Nichts gefunden.</div>';
    };
    list.addEventListener('change', (e) => { const c = e.target; if (single) { sel.clear(); } if (c.checked) sel.add(c.value); else sel.delete(c.value); });
    inp.addEventListener('input', App.debounce(draw, 150));
    tsel.onchange = draw;
    draw();
    if (types.includes('kanji')) App.kanjiIndex().then((ix) => { kIndex = ix; if (list.isConnected && inp.value.trim()) draw(); });
    let done = false;
    const md = App.modal({ title, body, wide: true, foot: '<button class="btn" data-no>Abbrechen</button><button class="btn btn-primary" data-ok>Übernehmen</button>', onClose: () => { if (!done) resolve(null); } });
    md.el.querySelector('[data-no]').onclick = md.close;
    md.el.querySelector('[data-ok]').onclick = async (e) => {
      if (done) return;
      done = true; e.currentTarget.disabled = true;
      const ids = [];
      for (const v of sel) {
        if (!v.startsWith(NEW)) { ids.push(v); continue; }
        const it = await App.createKanji(v.slice(NEW.length), kanjiDefaults);
        if (it) ids.push(it.id);
      }
      resolve(ids); md.close();
    };
  });

  // ---------- globale Klick-Aktionen ----------
  document.addEventListener('click', (e) => {
    const sp = e.target.closest('[data-speak]');
    if (sp) { e.preventDefault(); e.stopPropagation(); JP.speak(sp.dataset.speak); }
  }, true);
})(window.App);
