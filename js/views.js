/* Nihongo Techō – Ansichten: Start, Vokabeln, Grammatik, Ausdrücke, Suche */
'use strict';
(function (App) {
  const { $, $$, esc, icon } = App;
  const JP = App.jp;
  const S = App.store;

  const srcOrder = (name) => { const i = App.sources().findIndex((s) => s.name === name); return i < 0 ? 99 : i; };
  const byLesson = (a, b) => srcOrder(a.source) - srcOrder(b.source) || (+a.lesson || 0) - (+b.lesson || 0) || App.ord(a) - App.ord(b);
  const groupBy = (items, keyFn) => { const m = new Map(); items.forEach((it) => { const k = keyFn(it); if (!m.has(k)) m.set(k, []); m.get(k).push(it); }); return m; };
  const lessonKey = (it) => (it.source && it.source !== 'Eigene' ? it.source : 'Eigene Einträge') + (it.lesson !== '' && it.lesson != null ? ' · Lektion ' + it.lesson : '');
  // Gruppen nach Quelle + Lektion; ein Eintrag mit weiteren Quellen (moreSources) steht zusätzlich in deren Gruppe.
  // Mit Quellen-Filter (src) nur die Gruppen der gewählten Quellen.
  const groupBySource = (items, src) => {
    const m = new Map();
    const on = App.qList(src);
    const put = (k, it) => { if (!m.has(k)) m.set(k, []); m.get(k).push(it); };
    items.forEach((it) => { if (!on.length || on.includes(it.source || 'Eigene')) put(lessonKey(it), it); });
    items.forEach((it) => App.moreSrcs(it).forEach((s) => { if (!on.length || on.includes(s)) put(s === 'Eigene' ? 'Eigene Einträge' : s, it); }));
    return m;
  };
  App.furiClass = () => (S.settings.furigana === 'hover' ? 'hide-furigana' : '');
  const pageHead = (sec, sub, actions = '') => `<div class="page-head"><div class="titles"><h1>${esc(sec.label)} <span class="jp-title">${sec.jp}</span></h1>${sub ? `<p>${sub}</p>` : ''}</div><div class="row">${actions}</div></div>`;
  App.pageHead = pageHead;
  // Seltenere Knöpfe einer Seite hinter „⋯“; schließt sich beim Klick daneben (Listener unten)
  const pageMore = (inner) => `<details class="apply-menu page-more"><summary class="btn" title="Mehr" aria-label="Mehr">⋯</summary><div class="apply-menu-pop card">${inner}</div></details>`;
  document.addEventListener('click', (e) => { document.querySelectorAll('details.page-more[open]').forEach((d) => { if (!d.contains(e.target) || e.target.closest('.apply-menu-pop .btn')) d.open = false; }); });
  const filterItems = (items, q) => {
    let out = items;
    if (q.src) out = out.filter((i) => App.srcMatch(i, q.src));
    if (q.l) out = out.filter((i) => String(i.lesson) === q.l);
    if (q.star) out = out.filter((i) => i.star);
    if (q.lvl) out = out.filter((i) => App.levelMatch(i, q.lvl));
    if (q.f) { const ids = new Set(App.search(q.f, { types: [out[0] ? out[0].type : 'vocab'], limit: 5000 }).map((x) => x.id)); out = out.filter((i) => ids.has(i.id)); }
    return out;
  };
  // Sortierung der Listen (js/sort-logic.js): aus der Adresse (?sort=) oder zuletzt gewählt auf diesem Gerät
  App.listSortOf = (type, q) => {
    let k = q.sort;
    if (k) App.lsSet('listSort-' + type, k); else k = App.lsGet('listSort-' + type);
    return App.listSort.sortKey(k);
  };
  // Nur ein Pfeil-Knopf wie der Stern (ein Auswahlfeld mit Text passte bei den Vokabeln nicht mehr in eine Zeile);
  // darüber liegt unsichtbar das echte <select>, damit Antippen die normale Auswahl öffnet. Hervorgehoben, sobald nicht nach Lektion.
  App.sortSelect = (active) => {
    const label = (k) => (k === 'lesson' ? 'Nach Lektion' : 'Niveau ' + App.listSort.KEYS[k]);
    return `<label class="chip chip-icon sort-pick ${active !== 'lesson' ? 'on' : ''}" title="Sortieren: ${esc(label(active))}">${icon('sort')}<select data-q-select="sort" aria-label="Sortieren">${Object.keys(App.listSort.KEYS).map((k) => `<option value="${k}" ${active === k ? 'selected' : ''}>${esc(label(k))}</option>`).join('')}</select></label>`;
  };
  // Gruppen-Überschriften nach Niveau: „JLPT N5“ … „Ohne Niveau“
  App.levelGroups = (items) => { const m = new Map(); App.listSort.groupByLevel(items).forEach((list, g) => m.set(g === App.listSort.NONE ? g : 'JLPT ' + g, list)); return m; };
  const filterInput = (q, ph) => `<div class="search-wrap" style="max-width:340px">${icon('search')}<input class="input" style="padding-left:44px;width:100%" data-filter placeholder="${esc(ph)}" value="${esc(q.f || '')}"></div>`;
  // „Gemerkt“-Filter als Stern ohne Text: spart Platz, damit Suche und Filter in eine Zeile passen
  const starChip = App.starChip = (q) => `<button class="chip chip-icon ${q.star ? 'on' : ''}" data-q-star="${q.star ? '' : '1'}" title="${q.star ? 'Wieder alle zeigen' : 'Nur gemerkte zeigen'}" aria-label="Nur gemerkte" aria-pressed="${q.star ? 'true' : 'false'}">${icon(q.star ? 'starFill' : 'star')}</button>`;
  const bindFilter = (view) => {
    const f = view.querySelector('[data-filter]');
    if (!f) return;
    App.bindLiveFilter(f, '[data-filter]');
  };
  const filesTab = (section, q) => {
    const files = App.filesFor({ section, source: q.src || undefined, lesson: q.l || undefined });
    return `<div class="row" style="margin-bottom:14px"><button class="btn btn-sec" data-upload="${section}">${icon('upload')} Dateien hinzufügen</button>
      <span class="muted small">Z. B. Fotos/PDFs der ${esc(App.SECTIONS[section].label)}-Seiten aus Genki, Marugoto & Co. – mit Quelle und Lektion markiert findest du sie immer wieder.</span></div>
      ${files.length ? `<div class="file-grid">${files.map(App.fileCard).join('')}</div>` : `<div class="empty-state"><div class="big">資</div><h3>Noch keine Dateien${q.src ? ' für ' + esc(App.qList(q.src).join(', ')) : ''}</h3><p>Lade z. B. die Vokabelseite aus deinem Buch als Bild oder PDF hoch.</p></div>`}`;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-upload]');
    if (!b) return;
    const q = App.parseHash().query;
    App.uploadDialog({ section: b.dataset.upload, source: App.oneSrc(q.src), lesson: q.l || '', folder: b.dataset.upload === 'library' ? q.folder : '' });
  });
  const tabsHtml = (q, entries, filesN, extra = '') => `<div class="tabs"><button class="tab ${q.tab !== 'files' ? 'on' : ''}" data-q-tab="">Einträge <span class="badge">${entries}</span></button><button class="tab ${q.tab === 'files' ? 'on' : ''}" data-q-tab="files">${icon('file')} Dateien <span class="badge">${filesN}</span></button>${extra}</div>`;
  // Gleichklang ist seit 2026-10-28 ein Reiter der Vokabeln (eigene Seite #/gleichklang, ohne Menüpunkt)
  App.GK_TAB = (on) => `<a class="tab ${on ? 'on' : ''}" href="#/gleichklang" style="text-decoration:none">同音 Gleichklang</a>`;
  App.GB_TAB = (on) => `<a class="tab ${on ? 'on' : ''}" href="#/bedeutung" style="text-decoration:none">同義 Gleiche Bedeutung</a>`;

  // ---------- Startseite: Leiste „Heute lesen“ (externe Seiten, brauchen Internet) ----------
  const NEWS_SVG = `<svg viewBox="0 0 92 84" aria-hidden="true"><g transform="rotate(-6 46 42)">
    <rect x="10" y="12" width="64" height="58" rx="6" fill="#fff" stroke="#854F0B" stroke-width="2"/>
    <path d="M74 26h8v36a6 6 0 01-6 6h-2" fill="#F1EFE8" stroke="#854F0B" stroke-width="2"/>
    <rect x="16" y="18" width="52" height="10" rx="3" fill="#E24B4A"/>
    <text x="42" y="26.5" text-anchor="middle" font-size="8" fill="#fff" font-weight="700" font-family="sans-serif">ニュース</text>
    <rect x="16" y="33" width="22" height="18" rx="3" fill="#B5D4F4"/><circle cx="23" cy="40" r="3" fill="#FAC775"/>
    <path d="M16 49l7-5 5 3 6-5 4 4v5H16z" fill="#639922"/>
    <path d="M43 35h24M43 40h24M43 45h18M16 57h52M16 62h40" stroke="#B4B2A9" stroke-width="2" stroke-linecap="round"/>
    <path d="M60 66s-5-3-5-6a2.5 2.5 0 015-1 2.5 2.5 0 015 1c0 3-5 6-5 6z" fill="#ED93B1"/></g>
    <circle cx="80" cy="12" r="3" fill="#ED93B1"/><circle cx="6" cy="70" r="2.5" fill="#FAC775"/></svg>`;
  const KANJI_SVG = `<svg viewBox="0 0 92 84" aria-hidden="true"><g transform="rotate(5 46 42)">
    <rect x="14" y="10" width="56" height="64" rx="10" fill="#D4537E" stroke="#72243E" stroke-width="2"/>
    <rect x="20" y="16" width="44" height="52" rx="7" fill="#fff"/>
    <text x="42" y="54" text-anchor="middle" font-size="34" fill="#72243E" style="font-family:var(--font-kanji)">漢</text></g>
    <path d="M70 60c4-6 12-6 16 0" fill="#9FE1CB" stroke="#085041" stroke-width="2"/>
    <circle cx="75" cy="55" r="2.5" fill="#fff" stroke="#085041" stroke-width="1.5"/><circle cx="82" cy="55" r="2.5" fill="#fff" stroke="#085041" stroke-width="1.5"/>
    <circle cx="75" cy="55" r="1" fill="#085041"/><circle cx="82" cy="55" r="1" fill="#085041"/>
    <path d="M77 63q1.5 1 3 0" fill="none" stroke="#085041" stroke-width="1.5" stroke-linecap="round"/>
    <circle cx="8" cy="16" r="3" fill="#85B7EB"/><circle cx="84" cy="14" r="2.5" fill="#FAC775"/></svg>`;
  const readTile = (cls, href, art, kicker, title, text, go) => `<a class="read-tile ${cls}" href="${href}" target="_blank" rel="noopener">
      <span class="art">${art}</span><span class="txt"><span class="kicker" lang="ja">${kicker}</span><b>${title}</b><span class="desc">${text}</span><span class="go">${go} →</span></span></a>`;
  App.readTile = readTile;
  // Welche Kacheln dastehen, wählt man unter „Startseite anpassen“ (✕ / ＋), gemerkt pro Gerät (localStorage „homeRead“).
  // Die Kacheln teilen sich die Zeile: zwei nehmen je die Hälfte, eine die ganze Breite.
  const READ = {
    news: ['NHK Easy', () => readTile('news', 'https://news.web.nhk/news/easy/', NEWS_SVG, '今日のニュース', 'NHK Easy lesen', 'Eine kurze Nachricht in einfachem Japanisch – mit Furigana.', 'Zur heutigen Nachricht')],
    wani: ['WaniKani', () => readTile('wani', 'https://www.wanikani.com/', KANJI_SVG, '今日の漢字', 'WaniKani', 'Deine Kanji- und Vokabel-Reviews von heute erledigen.', 'Zu den Reviews')],
    listen: ['Listening (Chienowa · Teppei)', () => App.listening.tile()],
    shun: ['Listening (Shun)', () => (App.shunTile ? App.shunTile() : '')],
    verb: ['Verbformen (Genki)', () => (App.externTile ? App.externTile.verb() : '')],
    gvocab: ['Genki-Vokabeln', () => (App.externTile ? App.externTile.vocab() : '')],
  };
  const READ_DEFAULT = ['news', 'wani', 'listen'];
  const readList = () => { const s = App.homeOrderLogic.parse(App.lsGet('homeRead')); return (s || READ_DEFAULT).filter((k) => READ[k]); };
  // Kachel-Reihen der Startseite brechen nicht um: alle Kacheln bleiben nebeneinander und werden auf schmalen Geräten kleiner.
  // Erst ab mehr als „max“ Kacheln gibt es eine zweite Reihe – dann gleichmäßig verteilt (6 → 3 + 3, 7 → 4 + 3), nie eine allein.
  // Nur auf dem Handy stehen sie untereinander (CSS .fit-row).
  const fitRow = (cls, items, max) => {
    const list = items.filter(Boolean), cols = Math.ceil(list.length / (Math.ceil(list.length / max) || 1)) || 1;
    return `<div class="${cls} fit-row" style="--cols:${cols}">${list.join('')}</div>`;
  };
  const readStrip = () => {
    const list = readList();
    if (!homeEdit) return list.length ? fitRow('read-strip', list.map((k) => READ[k][1]()), 4) : '';
    const rest = Object.keys(READ).filter((k) => !list.includes(k));
    return `<div class="home-live">${list.length ? fitRow('read-strip', list.map((k) => `<div class="read-pick">${READ[k][1]()}<button type="button" class="icon-btn read-off" data-read-off="${k}" title="Von der Startseite nehmen" aria-label="${READ[k][0]} entfernen">${icon('close')}</button></div>`), 4) : '<div class="read-strip"><p class="small muted">Keine Kachel gewählt – such dir unten welche aus.</p></div>'}
      ${rest.length ? `<div class="quick-more"><span class="small muted">Weitere Kacheln:</span>${rest.map((k) => `<button type="button" class="chip" data-read-on="${k}">${icon('plus')} ${READ[k][0]}</button>`).join('')}</div>` : ''}</div>`;
  };

  // ---------- Startseite: Lernstand-Karten einklappen ----------
  // Ein Klick auf die Überschrift klappt die Karte darunter ein; eingeklappt steht die Kurzfassung neben dem Titel.
  // Gemerkt in den Einstellungen (homeFolded: Liste der eingeklappten Karten).
  const isFolded = (key) => (S.settings.homeFolded || []).includes(key);
  const foldHead = (key, title, sum) => `<div class="section-title"><button type="button" class="fold-btn" data-fold="${key}" aria-expanded="${!isFolded(key)}" title="Ein- oder ausklappen"><span class="chev"></span>${title}<span class="fold-sum">· ${sum}</span></button></div>`;
  const foldCls = (key) => (isFolded(key) ? ' is-folded' : '');
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-fold]');
    if (!b) return;
    const key = b.dataset.fold, on = !isFolded(key);
    b.setAttribute('aria-expanded', String(!on));
    const card = b.parentElement.nextElementSibling;
    if (card) card.classList.toggle('is-folded', on);
    App.saveSettings({ homeFolded: (S.settings.homeFolded || []).filter((k) => k !== key).concat(on ? [key] : []) });
  });

  // ---------- Startseite: Lernstand-Karten ----------
  // Überall dieselben Farben: grün = kann ich · blau = in der Lernschlange (schon gewusst, kommt von selbst wieder) · leer = wartet noch.
  // Zahlen stehen nur bei den Vokabeln; JLPT und Genki zeigen, wie weit man ist – als Balken mit Prozent.
  // Vokabeln zählen erst als „kann ich“, wenn beide Richtungen sitzen (App.wordState); Kanji und Grammatik nach dem Lese-Stand.
  const TYPE_INFO = { vocab: ['Vokabeln', '#/vokabeln'], kanji: ['Kanji', '#/kanji'], grammar: ['Grammatik', '#/grammatik'] };
  const progOf = (sets) => {
    const types = Object.keys(sets).filter((t) => sets[t].length);
    const pc = {}; types.forEach((t) => { pc[t] = App.progressCounts(sets[t]); });
    const sum = (k) => types.reduce((n, t) => n + pc[t][k], 0);
    const tot = { known: sum('known'), queue: sum('queue'), open: sum('open'), total: sum('total') };
    return { types, pc, tot, pct: tot.total ? Math.floor((tot.known / tot.total) * 100) : 0 };
  };
  const progBar = (c, cls = '') => { const w = (n) => (c.total ? (n / c.total) * 100 : 0); return `<div class="progress prog-bar ${cls}"><i style="width:${w(c.known)}%;background:var(--matcha)"></i><i style="width:${w(c.queue)}%;background:var(--ai)"></i></div>`; };
  // schmale Balken je Bereich (Vokabeln · Kanji · Grammatik) – ohne Zahlen, die stehen im Tooltip
  const miniBars = (p, qs) => `<div class="mini-bars">${p.types.map((t) => { const c = p.pc[t]; return `<a href="${TYPE_INFO[t][1]}?${qs}" title="${c.known} von ${c.total} kann ich · ${c.queue} in der Lernschlange · ${c.open} ungeprüft">${TYPE_INFO[t][0]}</a>${progBar(c, 'thin')}`; }).join('')}</div>`;
  // Die zwei Knöpfe je Karte – alles, was nicht von selbst kommt:
  // „neue lernen“ holt Neues in die Lernschlange – Ungeprüftes, Lektion für Lektion (erst Lesen: Vokabeln, Kanji – dann Deutsch → Japanisch),
  // „einstufen“ geht durch, was noch nicht eingestuft ist (Vokabeln lesen, Kanji, Deutsch → Japanisch). Grammatik hat nur den Haken von Hand.
  const qsObj = (qs) => Object.fromEntries(new URLSearchParams(qs));
  const cardBtns = (sets, qs) => {
    const and = qs ? qs + '&' : '', batch = S.settings.checkBatch || 15, many = Object.keys(sets).length > 1;
    const deTip = 'Deutsch → Japanisch';
    const btn = (cls, href, label, title = '') => `<a class="btn ${cls}" href="${href}"${title ? ` title="${title}"` : ''}>${label}</a>`;
    // Neues lernen
    const fq = (type) => (sets[type] && (type !== 'kanji' || App.writeLogic.focus(S.settings) !== 'write') ? App.cardQueue(Object.assign({ type, dir: 'jp' }, qsObj(qs))).fresh.length : 0);
    // Der Knopf sagt, wie viele die Runde hat und wie viele insgesamt noch warten („5 von 19 neuen“)
    const newLeft = App.newLeft(), newN = (n) => `${icon('plus')} ${n > newLeft ? `${newLeft} von ${n} neuen` : `${n} neue`}`;
    const aFresh = sets.vocab ? App.activeQueue(qsObj(qs)).fresh.length : 0;
    const fresh = !newLeft ? '' : fq('vocab') ? btn('btn-sec', `#/ueben/karten?${and}round=new`, `${newN(fq('vocab'))}${many ? ' Vokabeln' : ''} lernen`)
      : fq('kanji') ? btn('btn-sec', `#/ueben/karten?type=kanji&dir=jp&${and}round=new`, `${newN(fq('kanji'))} Kanji lernen`)
      : aFresh ? btn('btn-sec', `#/ueben/karten?dir=de&${and}round=new`, `${newN(aFresh)} lernen`, deTip) : '';
    // Einstufen
    const cls = fresh ? '' : 'btn-sec';
    const next = (n) => `${icon('check')} Nächste ${Math.min(n, batch)}`;
    const unch = (t) => (sets[t] ? App.vocabCounts(sets[t]).unchecked : 0);
    const act = (sets.vocab || []).filter(App.activeOpen).length;
    const check = unch('vocab') ? btn(cls, `#/ueben/einstufen${qs ? '?' + qs : ''}`, `${icon('check')} ${unch('vocab')}${many ? ' Vokabeln' : ''} einstufen`)
      : unch('kanji') ? btn(cls, `#/ueben/einstufen?type=kanji&${and}auto=1`, `${next(unch('kanji'))} Kanji einstufen`)
      : act ? btn(cls, `#/ueben/einstufen?dir=de${qs ? '&' + qs : ''}`, `${icon('check')} ${act} einstufen`, deTip + ': Welche Wörter weißt du auch aus dem Deutschen heraus?') : '';
    return fresh + check;
  };
  const pctHead = (p, right, btn = '') => `<div class="row between"><span><b style="font-size:26px;color:var(--matcha)">${p.pct} %</b> <span class="muted">kann ich</span></span><span class="row"><span class="small muted">${right}</span>${btn}</span></div>`;

  // ---------- Startseite: JLPT-Lernstand ----------
  // Nur das aktuelle Niveau: das niedrigste freigeschaltete Level-Paket, das noch nicht komplett „kann ich“ ist.
  // Ist keins freigeschaltet, erscheint das erste verfügbare als „freischalten“.
  const jlptCard = () => {
    const levels = (window.PACKS || []).filter((p) => p.kind === 'level');
    const active = levels.filter((p) => ['installed', 'update'].includes(App.packs.status(p)));
    const countsFor = (lvl) => ({
      vocab: App.progressCounts(App.itemsOf('vocab').filter((v) => v.level === lvl)),
      kanji: App.progressCounts(App.itemsOf('kanji').filter((k) => k.level === lvl && k.char !== '々')),
      grammar: App.progressCounts(App.itemsOf('grammar').filter((g) => g.level === lvl)),
    });
    const done = (c) => Object.values(c).every((x) => x.known >= x.total);
    let cur = null, c = null;
    for (const p of active) { c = countsFor(p.level); cur = p; if (!done(c)) break; }
    if (!cur) {
      const p = levels.find((x) => App.packs.status(x) === 'locked');
      if (!p) return '';
      const already = App.itemsOf('vocab').filter((v) => v.level === p.level).length;
      return `${foldHead('jlpt', `JLPT ${p.level} – Lernstand`, 'noch nicht freigeschaltet')}
      <div class="card row between${foldCls('jlpt')}"><div><b>${esc(p.title)} ist noch nicht freigeschaltet.</b><div class="small muted">${already ? `${already} Wörter kennt die App schon aus anderen Quellen. ` : ''}Mit dem Paket kommen alle Vokabeln, Kanji und Grammatikpunkte des Niveaus dazu.</div></div>
        <a class="btn btn-primary" href="#/pakete">${icon('plus')} ${p.level} freischalten</a></div>`;
    }
    const lvl = cur.level;
    const next = levels[levels.indexOf(cur) + 1];
    const nextTxt = next ? `als Nächstes: ${next.level}${App.packs.status(next) === 'unavailable' ? ' (kommt später)' : ''}` : '';
    const sets = {
      vocab: App.itemsOf('vocab').filter((v) => v.level === lvl),
      kanji: App.itemsOf('kanji').filter((k) => k.level === lvl && k.char !== '々'),
      grammar: App.itemsOf('grammar').filter((g) => g.level === lvl),
    };
    const p = progOf(sets);
    return `${foldHead('jlpt', `JLPT ${lvl} – Lernstand`, `${p.pct} % kann ich`)}
      <div class="card${foldCls('jlpt')}">${pctHead(p, nextTxt, cardBtns(sets, `lvl=${lvl}`))}
        ${progBar(p.tot)}${miniBars(p, `lvl=${lvl}`)}${App.exam ? App.exam.cardLine([[lvl.toLowerCase(), `JLPT ${lvl}`]]) : ''}</div>`;
  };

  // ---------- Startseite: Genki-Lernstand ----------
  // Wie der JLPT-Lernstand, aber je Genki-Buch (Genki I, Genki II). Die Lektionsleiste darunter zählt genauso („kann ich“),
  // ihre Summe ergibt die Zahlen oben. Abgeschlossene Lektionen sind ganz grün. Ein Buch ohne Einträge fehlt.
  const genkiLevelCard = () => (App.examLogic ? App.examLogic.BOOKS : [{ key: 'genki1', src: 'Genki I', from: 1, to: 12 }]).map(genkiBookCard).join('');
  const genkiBookCard = (book) => {
    const GENKI = book.src;
    const fold = book.key === 'genki1' ? 'genki' : book.key;
    const p = App.genkiProgress(GENKI, book.from, book.to);
    if (!p.total) return '';
    const src = encodeURIComponent(GENKI);
    const set = (t) => App.itemsOf(t).filter((i) => i.source === GENKI && i.char !== '々' && +i.lesson >= book.from && +i.lesson <= book.to);
    const sets = { vocab: set('vocab'), kanji: set('kanji'), grammar: set('grammar') };
    const g = progOf(sets);
    const part = (x, label) => (x.total ? `${x.known}/${x.total} ${label}` : '');
    const tile = (x) => {
      const tip = x.total ? [part(x.vocab, 'Wörter'), part(x.kanji, 'Kanji'), part(x.grammar, 'Grammatik')].filter(Boolean).join(' · ') : 'Noch keine Einträge';
      return `<a href="#/vokabeln?src=${src}&l=${x.l}"${x.done ? ' class="done"' : ''} title="Lektion ${x.l}${x.done ? ' abgeschlossen' : ''} – kann ich: ${tip}">L${x.l}${x.done ? ` ${icon('check')}` : `<i style="width:${x.pct}%"></i>`}</a>`;
    };
    return `${foldHead(fold, `${GENKI} – Lernstand`, `${g.pct} % kann ich · ${p.doneLessons} von ${p.lessons.length} Lektionen`)}
      <div class="card${foldCls(fold)}">${pctHead(g, `${p.doneLessons} von ${p.lessons.length} Lektionen abgeschlossen`, cardBtns(sets, `src=${src}`))}
        ${progBar(g.tot)}
        <div class="lesson-strip" style="margin-top:14px">${p.lessons.map(tile).join('')}</div>
        ${App.exam ? App.exam.cardLineShort([[book.key, '∞', `${GENKI} gesamt`]].concat(p.lessons.map((x) => [`${book.key}-L${x.l}`, `L${x.l}`, `Lektion ${x.l}`]))) : ''}</div>`;
  };

  // ---------- Startseite: Leisten anordnen und Schnellaktionen wählen ----------
  // Gemerkt pro Gerät (localStorage), nicht in den Einstellungen: auf Surface und iPad darf es verschieden aussehen.
  // Nur im Bearbeiten-Modus („Startseite anpassen“ unten) gibt es Griffe; gezogen wird mit Maus, Stift oder Finger.
  const HO = App.homeOrderLogic;
  let homeEdit = false;
  window.addEventListener('hashchange', () => { homeEdit = false; });
  const BLOCK_LABEL = { hero: 'Begrüßung · Wiederholen · 今日',actions: 'Schnellaktionen', manhole: 'Gullideckel', read: 'Heute lesen und hören', sammlung: 'Deine Sammlung', waage: 'Wochen-Waage', vocab: 'Vokabel-Lernstand', jlpt: 'JLPT-Lernstand', genki: 'Genki-Lernstand', kanji: 'Kanji-Lernstand', bottom: 'Unterricht · Zuletzt gespeichert' };
  // Schnellaktionen: [Farbe, Attribute, Symbol, Titel, Untertitel] – die ersten drei stehen von Anfang an da
  const QUICK = {
    saetze: ['sec-vocab', 'href="#/saetze"', 'sparkle', 'Sätze zuordnen', 'Text einfügen, Vokabeln finden'],
    vokabel: ['sec-vocab', 'data-new-vocab', 'plus', 'Neue Vokabel', 'Ein Wort schnell speichern'],
    stunde: ['sec-session', 'data-action="new-session"', 'session', 'Neue Unterrichts­stunde', 'Mitschrift für heute anlegen'],
    kanji: ['sec-kanji', 'data-new="kanji"', 'plus', 'Neues Kanji', 'Ein Zeichen speichern'],
    grammatik: ['sec-grammar', 'data-new="grammar"', 'plus', 'Neue Grammatik', 'Eine Regel aus dem Unterricht'],
    ausdruck: ['sec-phrase', 'data-new="phrase"', 'plus', 'Neuer Ausdruck', 'Redewendung oder Baustein'],
    karten: ['sec-practice', 'href="#/ueben/karten"', 'cards', 'Karteikarten', 'Frei üben nach Kartentyp'],
    schlange: ['sec-practice', 'href="#/ueben/heute?lernen=1"', 'practice', 'Lernschlange üben', 'Alles, was du lernst – ohne Termin'],
    einstufen: ['sec-practice', 'href="#/ueben/einstufen"', 'check', 'Einstufen', 'Ungeprüftes durchgehen'],
    uebersetzen: ['sec-practice', 'href="#/ueben/grammatik"', 'edit', 'Grammatik üben', 'Aufgaben frei üben'], // Schlüssel noch von „Übersetzen“ – gemerkte Startseiten behalten die Kachel
    konjugieren: ['sec-practice', 'href="#/ueben/konjugieren"', 'shuffle', 'Konjugieren', 'Verbformen üben'],
    schreiben: ['sec-kanji', 'href="#/ueben/kanji"', 'pen', 'Kanji schreiben', 'Mit dem Stift üben'],
    kana: ['sec-kanji', 'href="#/ueben/kana"', 'pen', 'Kana schreiben', 'Hiragana und Katakana'],
    lernweg: ['sec-practice', 'href="#/lernweg"', 'list', 'Lernweg', 'Wie deine Wörter wandern'],
    eingang: ['sec-vocab', 'href="#/eingang"', 'download', 'Eingang', 'Aus dem Browser übernommen'],
    suche: ['sec-home', 'href="#/suche"', 'search', 'Suche', 'Alles in der App durchsuchen'],
  };
  const QUICK_DEFAULT = ['saetze', 'vokabel', 'stunde'];
  const quickList = () => { const s = HO.parse(App.lsGet('homeActions')); return (s || QUICK_DEFAULT).filter((k) => QUICK[k]); };
  const GRIP = '<svg viewBox="0 0 12 18" aria-hidden="true"><g fill="currentColor"><circle cx="3" cy="3" r="1.6"/><circle cx="9" cy="3" r="1.6"/><circle cx="3" cy="9" r="1.6"/><circle cx="9" cy="9" r="1.6"/><circle cx="3" cy="15" r="1.6"/><circle cx="9" cy="15" r="1.6"/></g></svg>';
  const grip = (label) => `<button type="button" class="home-grip" data-grip aria-label="${esc(label)} verschieben" title="Am Griff ziehen – oder mit den Pfeiltasten verschieben">${GRIP}</button>`;
  const quickAct = (k) => { const [cls, attrs, ico, title, sub] = QUICK[k]; const tag = attrs.startsWith('href') ? 'a' : 'button'; return `<${tag} class="home-act ${cls}" ${attrs}><span class="i">${icon(ico)}</span><span><b>${title}</b><small>${sub}</small></span></${tag}>`; };
  const quickHtml = () => {
    const list = quickList();
    if (!homeEdit) return list.length ? fitRow('home-actions', list.map(quickAct), 5) : '';
    const rest = Object.keys(QUICK).filter((k) => !list.includes(k));
    // Beim Anpassen tragen die Schnellaktionen zusätzlich Griff und ✕ – hier dürfen sie wie früher umbrechen
    return `<div class="home-live"><div class="home-actions" data-quick-list>${list.map((k) => { const [cls, , ico, title, sub] = QUICK[k]; return `<div class="home-act ${cls}" data-quick="${k}">${grip(title)}<span class="i">${icon(ico)}</span><span class="grow"><b>${title}</b><small>${sub}</small></span><button type="button" class="icon-btn" data-quick-off="${k}" title="Von der Startseite nehmen" aria-label="${title} entfernen">${icon('close')}</button></div>`; }).join('') || '<p class="small muted">Keine Schnellaktion gewählt – such dir unten welche aus.</p>'}</div>
      ${rest.length ? `<div class="quick-more"><span class="small muted">Weitere Schnellaktionen:</span>${rest.map((k) => `<button type="button" class="chip" data-quick-on="${k}">${icon('plus')} ${QUICK[k][3]}</button>`).join('')}</div>` : ''}</div>`;
  };
  // Ausgeblendete Bereiche (✕ beim Anpassen) – pro Gerät, „Zurücksetzen“ holt alle zurück
  const hiddenList = () => (HO.parse(App.lsGet('homeHidden')) || []).filter((k) => BLOCK_LABEL[k]);
  // Beim Anpassen trägt jeder Bereich oben eine Leiste: Griff, Name, ↑/↓ und ✕ zum Ausblenden
  const blockTools = (k) => `<div class="home-tools">${grip(BLOCK_LABEL[k])}<b class="home-tools-name">${BLOCK_LABEL[k]}</b>
    <span class="home-move"><button type="button" class="icon-btn sm" data-home-move="${k}:-1" title="Nach oben" aria-label="${esc(BLOCK_LABEL[k])} nach oben">↑</button><button type="button" class="icon-btn sm" data-home-move="${k}:1" title="Nach unten" aria-label="${esc(BLOCK_LABEL[k])} nach unten">↓</button></span>
    <button type="button" class="icon-btn sm" data-block-off="${k}" title="Bereich von der Startseite nehmen" aria-label="${esc(BLOCK_LABEL[k])} ausblenden">${icon('close')}</button></div>`;
  // Leisten in gemerkter Reihenfolge; im Bearbeiten-Modus auch leere (z. B. JLPT ohne Paket), damit sie sich platzieren lassen
  const homeBlocks = (blocks) => HO.shown(HO.order(Object.keys(blocks), HO.parse(App.lsGet('homeOrder'))), hiddenList()).map((k) => (blocks[k] || homeEdit
    ? `<section class="home-block" data-block="${k}">${homeEdit ? blockTools(k) : ''}${blocks[k] || `<div class="home-empty small muted">${BLOCK_LABEL[k]} – zurzeit nichts zu zeigen</div>`}</section>` : '')).join('');
  const hiddenBar = () => { const h = hiddenList(); return h.length ? `<div class="quick-more home-hidden"><span class="small muted">Ausgeblendet:</span>${h.map((k) => `<button type="button" class="chip" data-block-on="${k}">${icon('plus')} ${BLOCK_LABEL[k]}</button>`).join('')}</div>` : ''; };
  const saveList = (list) => {
    if (list.matches('[data-home-blocks]')) App.lsSet('homeOrder', JSON.stringify(Array.from(list.children).map((c) => c.dataset.block).filter(Boolean)));
    else if (list.matches('[data-quick-list]')) App.lsSet('homeActions', JSON.stringify(Array.from(list.children).map((c) => c.dataset.quick).filter(Boolean)));
  };

  // Ziehen am Griff: das Element schwebt mit, eine Lücke zeigt, wo es landet; am Bildschirmrand scrollt die Seite mit
  document.addEventListener('pointerdown', (e) => {
    const g = e.target.closest && e.target.closest('[data-grip]');
    if (!g || e.button > 0) return;
    const item = g.closest('[data-block], [data-quick]'), list = item.parentElement;
    const attr = item.hasAttribute('data-block') ? 'data-block' : 'data-quick';
    e.preventDefault();
    const r = item.getBoundingClientRect(), dx = e.clientX - r.left, dy = e.clientY - r.top;
    let x = e.clientX, y = e.clientY, raf = 0, moved = false;
    const ph = document.createElement('div');
    ph.className = 'drag-ph';
    ph.style.height = r.height + 'px';
    const lift = () => {
      list.insertBefore(ph, item);
      Object.assign(item.style, { position: 'fixed', left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', zIndex: 60 });
      item.classList.add('dragging');
      document.body.classList.add('is-dragging');
      raf = requestAnimationFrame(tick);
    };
    const place = () => {
      item.style.left = (x - dx) + 'px'; item.style.top = (y - dy) + 'px';
      const others = Array.from(list.children).filter((c) => c !== item && c.hasAttribute(attr));
      if (!others.length) return;
      let target = null, before = true;
      for (const c of others) {
        const b = c.getBoundingClientRect();
        if (y >= b.top && y <= b.bottom && x >= b.left && x <= b.right) { target = c; before = b.width > list.clientWidth * 0.75 ? y < b.top + b.height / 2 : x < b.left + b.width / 2; break; }
      }
      if (!target) {
        const f = others[0].getBoundingClientRect(), l = others[others.length - 1].getBoundingClientRect();
        if (y < f.top) target = others[0];
        else if (y > l.bottom) { target = others[others.length - 1]; before = false; }
      }
      if (target) list.insertBefore(ph, before ? target : target.nextSibling);
    };
    const tick = () => {
      const edge = 80, v = y < edge ? -(edge - y) / 3 : y > innerHeight - edge ? (y - innerHeight + edge) / 3 : 0;
      if (v) { window.scrollBy(0, v); place(); }
      raf = requestAnimationFrame(tick);
    };
    const move = (ev) => {
      x = ev.clientX; y = ev.clientY;
      if (!moved) { if (Math.abs(x - e.clientX) + Math.abs(y - e.clientY) < 4) return; moved = true; lift(); }
      place();
    };
    const end = () => {
      g.removeEventListener('pointermove', move); g.removeEventListener('pointerup', end); g.removeEventListener('pointercancel', end);
      if (!moved) return;
      cancelAnimationFrame(raf);
      list.insertBefore(item, ph); ph.remove();
      ['position', 'left', 'top', 'width', 'zIndex'].forEach((p) => { item.style[p] = ''; });
      item.classList.remove('dragging');
      document.body.classList.remove('is-dragging');
      saveList(list);
    };
    try { g.setPointerCapture(e.pointerId); } catch (err) { /* egal */ }
    g.addEventListener('pointermove', move); g.addEventListener('pointerup', end); g.addEventListener('pointercancel', end);
  });
  // Ohne Ziehen: Pfeiltasten am Griff verschieben um einen Platz
  document.addEventListener('keydown', (e) => {
    const g = e.target.closest && e.target.closest('[data-grip]');
    const dir = { ArrowUp: -1, ArrowLeft: -1, ArrowDown: 1, ArrowRight: 1 }[e.key];
    if (!g || !dir) return;
    e.preventDefault();
    const item = g.closest('[data-block], [data-quick]'), list = item.parentElement;
    const sib = dir < 0 ? item.previousElementSibling : item.nextElementSibling;
    if (!sib || !sib.querySelector('[data-grip]')) return;
    list.insertBefore(item, dir < 0 ? sib : sib.nextSibling);
    g.focus();
    saveList(list);
  });
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-forecast]')) App.forecastModal(); });
  // ↑/↓ beim Anpassen: tauscht mit dem nächsten sichtbaren Bereich (ausgeblendete werden übersprungen)
  const shownProg = () => Array.from(document.querySelectorAll('[data-home-blocks] > [data-block]')).map((s) => s.dataset.block);
  const markMoveEnds = () => {
    const shown = shownProg();
    document.querySelectorAll('[data-home-move]').forEach((b) => {
      const [k, d] = b.dataset.homeMove.split(':');
      b.disabled = shown.indexOf(k) === (+d < 0 ? 0 : shown.length - 1);
    });
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest && e.target.closest('[data-home-move]');
    if (!b) return;
    const [k, d] = b.dataset.homeMove.split(':');
    const full = HO.order(Object.keys(BLOCK_LABEL), HO.parse(App.lsGet('homeOrder')));
    App.lsSet('homeOrder', JSON.stringify(HO.swapIn(full, k, +d, shownProg())));
    App.render(true);
    requestAnimationFrame(() => { const nb = document.querySelector(`[data-home-move="${k}:${d}"]`); if (nb && !nb.disabled) nb.focus(); });
  });
  document.addEventListener('click', (e) => {
    const t = e.target.closest && e.target.closest('[data-home-edit], [data-home-done], [data-home-reset], [data-quick-on], [data-quick-off], [data-read-on], [data-read-off], [data-block-on], [data-block-off]');
    if (!t) return;
    if (t.matches('[data-home-edit]')) { homeEdit = true; App.render(); return; }
    if (t.matches('[data-home-done]')) { homeEdit = false; App.render(); return; }
    if (t.matches('[data-home-reset]')) { App.lsSet('homeOrder', ''); App.lsSet('homeActions', ''); App.lsSet('homeRead', ''); App.lsSet('homeHidden', ''); App.render(true); App.toast && App.toast('Startseite wie am Anfang'); return; }
    if (t.dataset.blockOn || t.dataset.blockOff) {
      const hl = hiddenList();
      App.lsSet('homeHidden', JSON.stringify(t.dataset.blockOff ? hl.concat(t.dataset.blockOff) : hl.filter((k) => k !== t.dataset.blockOn)));
      App.render(true);
      if (t.dataset.blockOff && App.toast) App.toast(`${BLOCK_LABEL[t.dataset.blockOff]} ausgeblendet – oben unter „Ausgeblendet“ zurückholen`);
      return;
    }
    if (t.dataset.readOn || t.dataset.readOff) {
      const rl = readList();
      App.lsSet('homeRead', JSON.stringify(t.dataset.readOn ? rl.concat(t.dataset.readOn) : rl.filter((k) => k !== t.dataset.readOff)));
      App.render(true);
      return;
    }
    const list = quickList();
    if (t.dataset.quickOn) App.lsSet('homeActions', JSON.stringify(list.concat(t.dataset.quickOn)));
    else App.lsSet('homeActions', JSON.stringify(list.filter((k) => k !== t.dataset.quickOff)));
    App.render(true);
  });

  // =========================================================
  // Start
  // =========================================================
  // ---------- Startseite in der Handy-Ansicht (js/view-mode.js) ----------
  // Schmaler Kasten mit Ring, ruhige Liste (Forum, Konjugieren, Lückensätze), drei Kacheln. Keine Sammlung, keine Lernstände.
  const ringSvg = (r) => {
    const C = 2 * Math.PI * 50, arc = Math.round(C * r.frac * 10) / 10;
    return `<svg class="hh-ring" viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="50" class="hh-track"/>
      ${arc ? `<circle cx="60" cy="60" r="50" class="hh-arc" stroke-dasharray="${arc} ${C}" transform="rotate(-90 60 60)"/>` : ''}
      <text x="60" y="${r.due ? 73 : 76}" text-anchor="middle" class="hh-num">${r.due || '✓'}</text></svg>`;
  };
  const homeHandy = ({ pst, pDone, due, next, vacation, genkiCard, kanaOn }) => {
    const done = App.viewModeLogic.doneToday(S.srs.values(), new Date().setHours(0, 0, 0, 0));
    const r = App.viewModeLogic.ring(done, due);
    // Heute fällige Grammatik (wie am Tablet neben „Jetzt wiederholen“): kleiner Knopf unter dem großen
    const gc = vacation ? '' : App.grammarChip();
    const gChip = gc ? `<span class="hh-go">${gc}</span>` : '';
    const side = vacation
      ? `<span class="hh-sub">${App.pause.heroText()}</span><span class="hh-go">${App.pause.heroButton()}</span>`
      : due
        ? `<span class="hh-sub">${pst ? `Heute noch ${r.due}` : `${r.due} fällig`} · ${r.done} geschafft</span><a class="hh-btn" href="#/ueben/heute?auto=1">Jetzt wiederholen</a>${gChip}`
        : pDone ? `<b class="hh-fin">Für heute geschafft</b><span class="hh-sub">${App.pensumLogic.restText(pst.rest)} · ${App.pensum.moreLink('weitermachen')}</span>`
        : `<span class="hh-sub">Alles geschafft${r.done ? ` · ${r.done} wiederholt` : ''}</span><a class="hh-btn" href="${next ? next.href : '#/ueben/karten'}">${next ? 'Neue Karten lernen' : 'Karteikarten'}</a>${gChip}`;
    const row = (ic, label, hint, attrs) => `<${attrs.href ? 'a' : 'button type="button"'} class="hh-row" ${attrs.href ? `href="${attrs.href}"` : attrs.extra}>${ic}<span class="hh-lbl">${label}</span>${hint}</${attrs.href ? 'a' : 'button'}>`;
    const tile = (cls, art, word, attrs) => `<${attrs.href ? 'a' : 'button type="button"'} class="read-tile hh-tile ${cls}" ${attrs.href ? `href="${attrs.href}" target="_blank" rel="noopener"` : attrs.extra}><span class="art">${art}</span><span lang="ja">${word}</span></${attrs.href ? 'a' : 'button'}>`;
    return `<div class="sec-home hh-home">
      ${App.welcome.card()}
      <div data-backup-home>${App.backup.homeCard({ noRestoreHint: !!App.welcome.card() })}</div>
      ${genkiCard}
      <section class="hh-hero" data-hh-hero>${App.seasonLogic.layer(new Date())}${ringSvg(r)}<div class="hh-side">${side}</div><button type="button" class="fc-btn hh-fc" data-forecast title="Prognose: die nächsten 7 Tage" aria-label="Prognose für die nächsten 7 Tage">${icon('chart')}</button></section>
      <section class="hh-week" data-hh-week>${App.dayCheck && App.dayCheck.reviewWeek ? App.dayCheck.reviewWeek() : ''}</section>
      <nav class="hh-list" data-hh-list aria-label="Schnell üben">
        ${row(`<span class="hh-ic">${icon('thought')}</span>`, 'Forum', '<span class="forum-dot hh-new" hidden>neu</span>', { extra: 'data-action="forum"' })}
        ${row('<span class="hh-k" lang="ja">活</span>', 'Konjugieren', '<span class="hh-hint" lang="ja">飲む → 飲んで ›</span>', { href: '#/ueben/konjugieren' })}
        ${row('<span class="hh-k" lang="ja">助</span>', 'Lückensätze', '<span class="hh-hint" lang="ja">は・が・を ›</span>', { href: '#/ueben/luecken' })}
        ${kanaOn ? row('<span class="hh-k" lang="ja">あ</span>', 'Kana üben', '<span class="hh-hint" lang="ja">あ・ア ›</span>', { href: '#/ueben/kana' }) : ''}
      </nav>
      <div class="hh-short" data-hh-short>
        <a class="hh-sc sec-practice" href="#/ueben"><span class="hh-bg" lang="ja">練</span>${icon('practice')}<b>Üben</b><span>Karten, Kanji, Grammatik</span></a>
        <a class="hh-sc sec-apply" href="#/anwenden"><span class="hh-bg" lang="ja">使</span>${icon('edit')}<b>Anwenden</b><span>Tagebuch, Smalltalk</span></a>
      </div>
      ${App.manhole && App.manhole.tileHandy ? App.manhole.tileHandy() : ''}
      <p class="hh-head">Heute lesen und hören</p>
      <div class="hh-tiles" data-hh-tiles>
        ${tile('news', NEWS_SVG, 'ニュース', { href: 'https://news.web.nhk/news/easy/' })}
        ${tile('wani', KANJI_SVG, '漢字', { href: 'https://www.wanikani.com/' })}
        ${tile('listen', App.listening.ART || '', 'リスニング', { extra: 'data-hh-listen' })}
      </div>
    </div>`;
  };
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-hh-listen]')) App.listening.open(); });

  App.route('/', (view) => {
    const name = S.settings.name;
    const h = new Date().getHours();
    const greet = h < 11 ? 'おはようございます' : h < 18 ? 'こんにちは' : 'こんばんは';
    const count = (t) => App.itemsOf(t).length;
    // Wiederholen: der Knopf startet direkt die Lernrunde des ersten Kartentyps mit fälligen (sonst neuen) Karten
    // Kanji-Schwerpunkt (Einstellungen): „Schreiben“ blendet die Lese-Karten der Kanji aus und stellt das Schreiben nach vorn, „Lesen“ umgekehrt
    const focus = App.writeLogic.focus(S.settings);
    const queues = [['vocab', 'Vokabeln', 'Vokabel'], ['kanji', 'Kanji', 'Kanji'], ['phrase', 'Ausdrücke', 'Ausdruck']].filter(([type]) => type !== 'kanji' || focus !== 'write').map(([type, label, one]) => {
      const { due, fresh } = App.cardQueue({ type, dir: 'jp' });
      return { label: due.length === 1 ? one : label, due: due.length, fresh: fresh.length, href: `#/ueben/karten?${type === 'vocab' ? '' : `type=${type}&`}${type === 'kanji' ? 'dir=jp&' : ''}auto=1` };
    });
    // Vokabeln aktiv (Deutsch → Japanisch): eigener Lernstand, direkt hinter den Vokabeln
    const aq = App.activeQueue();
    queues.splice(1, 0, { label: 'Vokabeln aktiv', due: aq.due.length, fresh: aq.fresh.length, href: '#/ueben/karten?dir=de&auto=1' });
    // Ausdrücke aktiv ebenso, direkt hinter den Ausdrücken (ganz am Ende)
    const pq = App.activeQueue({ type: 'phrase' });
    queues.push({ label: pq.due.length === 1 ? 'Ausdruck aktiv' : 'Ausdrücke aktiv', due: pq.due.length, fresh: pq.fresh.length, href: '#/ueben/karten?type=phrase&dir=de&auto=1' });
    const wq = App.writeQueue();
    if (focus !== 'read') queues.splice(focus === 'write' ? 0 : 3, 0, { label: 'Kanji schreiben', due: wq.due.length, fresh: wq.fresh.length, href: '#/ueben/kanji?auto=1' });
    // Fälliges läuft über einen Knopf: eine gemischte Runde quer durch alles (auch Kanji schreiben). Fällig gilt für den ganzen Tag.
    // Mit Tagespensum: nur dessen Auswahl; ist sie geschafft, steht der Rest klein darunter (js/pensum-logic.js)
    const PL = App.pensumLogic, pst = App.pensum.state(), pDone = App.pensum.finished(pst);
    // „25 Wörter · dazu 8 Zeichen schreiben · 文 4 Grammatik“
    const pLine = () => {
      const l = pst.left, w = l.word ? `<b>${l.word} ${l.word === 1 ? 'Wort' : 'Wörter'}</b>` : '';
      const more = [l.write ? `${l.write} Zeichen schreiben` : '', l.gram ? `<span lang="ja">文</span> ${pst.gramCards} Grammatik` : ''].filter(Boolean).join(' · ');
      return `Heute: ${w}${w && more ? ' · dazu ' : ''}${more}`;
    };
    const pDoneLine = () => { const w = PL.words(pst.done); return w.length ? `${PL.list(w)} wiederholt.` : 'Dein Tagespensum ist erledigt.'; };
    const dueQ = App.todayParts(null, false, pst), due = dueQ.reduce((n, x) => n + x.n, 0), tomorrow = App.dueTomorrow();
    // „Kana üben“ im Begrüßungsbereich: Einstellungen › Lernen (kanaHero), mit fälligen Kana als Zahl
    const kanaBtn = S.settings.kanaHero === 'on' ? (() => { const n = App.kanaQueue().due.length; return `<a class="btn" href="#/ueben/kana" data-kana-hero><span lang="ja" class="kana-ic">あ</span> Kana üben${n ? ` <span class="badge">${n}</span>` : ''}</a>`; })() : '';
    const vacation = App.pause.vacation(); // Urlaubsmodus: Startkasten zeigt nur einen Hinweis (js/pause.js)
    const next = queues.find((x) => x.fresh);
    // „Wiederholen“ startet nur Fälliges – ohne Fälliges ist der Knopf aus, Neues kommt nie von selbst dazu
    const repeatBtn = (ico, n, href) => (n ? `<a class="btn btn-sec" href="${href}">${icon(ico)} Wiederholen <span class="badge">${n}</span></a>` : `<button class="btn" disabled title="Gerade ist nichts fällig">${icon(ico)} Wiederholen</button>`);
    const vocab = App.itemsOf('vocab');
    const sessions = App.itemsOf('session').sort((a, b) => (b.date || '').localeCompare(a.date || ''));
    const recent = Array.from(S.items.values()).filter((i) => i.created && i.type !== 'session' && i.type !== 'notebook' && !App.APPLY_TYPES.includes(i.type)).sort((a, b) => b.created - a.created).slice(0, 8);
    // Hover-Fenster je Sammlungs-Kachel: wie viele in welcher Lernstufe (js/stufen-logic.js) – schwächste Stufe oben und im Balken links
    const SL = App.stufenLogic;
    const stagePop = (t) => {
      if (!['vocab', 'phrase', 'kanji', 'grammar'].includes(t)) return '';
      const items = App.itemsOf(t).filter((i) => i.char !== '々');
      if (!items.length) return '';
      const c = App.stageCounts(items);
      const info = (k) => SL.INFO[k];
      const keys = SL.ORDER;
      const bar = `<div class="sp-bar">${SL.segments(c).map((x) => `<i style="width:${x.pct}%;background:${SL.INFO[x.k].color}"></i>`).join('')}</div>`;
      const rows = keys.map((k) => `<div class="sp-row${c[k] ? '' : ' zero'}"><span class="sp-dot" style="background:${SL.INFO[k].color}"></span>${info(k).label}<small>${info(k).hint}</small><b>${c[k]}</b></div>`).join('');
      let extra = '';
      if (t === 'kanji' && focus !== 'read') { const w = App.writeLogic.counts(wq.items, S.srs, wq.unlocked); extra = `<div class="sp-extra">Schreiben: <b>${w.known}</b> kann ich · <b>${w.learn}</b> in der Lernschlange · <b>${w.new}</b> noch nie</div>`; }
      const note = App.writeLogic.direct(t) ? '<div class="sp-note">Es zählt die schwächere Richtung.</div>' : '';
      return `<div class="stat-pop" role="tooltip">${bar}${rows}${extra}${note}</div>`;
    };
    const stat = (t, n, sub) => { const s = App.SECTIONS[t]; const link = `<a class="stat ${s.cls}" href="${s.route}"><span class="bg">${s.jp}</span><span class="n">${n}</span><span class="l">${s.label}</span><span class="s">${sub}</span></a>`; const pop = stagePop(t); return pop ? `<div class="stat-wrap">${link}${pop}</div>` : link; };
    // Genki-Freischaltung: auf der Startseite nur, solange sie noch aussteht (nicht bei none/open)
    const genkiCard = App.genki && ['locked', 'stale'].includes(App.genki.state()) ? `<div style="margin-bottom:18px">${App.genki.card()}</div>` : '';
    if (document.body.classList.contains('view-handy')) { view.innerHTML = homeHandy({ pst, pDone, due, next, vacation, genkiCard, kanaOn: !!kanaBtn }); App.forum && App.forum.refreshDot && App.forum.refreshDot(); return; }
    // 今日-Leiste unten im Startkasten (js/daycheck.js) – früher eine eigene Karte unten rechts
    const dayStrip = App.dayCheck.strip();
    const blocks = {
      hero: `<div class="hero">${App.seasonLogic.layer(new Date())}
        ${pDone && !vacation ? '<h1>Für heute geschafft! <span lang="ja">お疲れ様！</span></h1>' : `<h1 lang="ja">${greet}${name ? '、' + esc(name) + 'さん' : ''}！</h1>`}
        ${vacation ? `<p>${App.pause.heroText()}</p>
        <div class="row">${App.pause.heroButton()}<a class="btn" href="#/ueben/karten">${icon('practice')} Karteikarten</a>${kanaBtn}</div>${dayStrip}</div>` : `<p>${pDone ? pDoneLine() : pst && due ? pLine() : due ? `Heute: <b>${due} ${due === 1 ? 'Karte' : 'Karten'}</b> – ${dueQ.map((x) => (x.kind === 'gram' ? `<span lang="ja">文</span> ${x.n}` : `${x.n} ${x.n === 1 ? x.one : x.label}`)).join(' · ')}` : `Für heute ist alles wiederholt${next ? ' – wenn du magst, ist Zeit für neue Karten.' : '.'}`}</p>
        <div class="row">${due ? `<a class="btn solid" href="#/ueben/heute?auto=1">${icon('shuffle')} Jetzt wiederholen <span class="badge">${due}</span></a>` : pDone ? `<a class="btn" href="#/ueben/karten">${icon('practice')} Karteikarten</a>` : `<a class="btn solid" href="${next ? next.href : '#/ueben/karten'}">${icon(next ? 'play' : 'practice')} ${next ? 'Neue Karten lernen' : 'Karteikarten'}</a>`}${kanaBtn}${App.refresh.button()}${App.grammarChip()}</div>
        <p class="small" style="margin-top:10px">${pDone ? `${PL.restText(pst.rest)} auf die nächsten Tage · ${App.pensum.moreLink()}` : due ? (pst && PL.sum(pst.rest) ? 'Dein Tagespensum: das Dringendste zuerst' : 'Alles gemischt in einer Runde') : ''}${due && tomorrow && !pst ? ' · ' : ''}${tomorrow && !pst ? `morgen ${tomorrow === 1 ? 'kommt 1 Karte' : `kommen ${tomorrow} Karten`} dazu` : ''}<button class="fc-btn" data-forecast title="Prognose: die nächsten 7 Tage" aria-label="Prognose für die nächsten 7 Tage">${icon('chart')}</button>${App.pause.button()}</p>${dayStrip}</div>`}${App.dayCheck.editCard()}`,
      actions: quickHtml(),
      manhole: App.manhole && App.manhole.tile ? App.manhole.tile() : '', // Gullideckel-Kachel (js/manhole.js)
      read: readStrip(),
      sammlung: `<div class="section-title">Deine Sammlung <span style="text-transform:none;letter-spacing:0;font-weight:600">· alles, was in der App steht</span></div>
      ${fitRow('stat-grid', [stat('grammar', count('grammar'), 'Grammatikpunkte'), stat('vocab', count('vocab'), 'Wörter'), stat('session', count('session'), count('session') === 1 ? 'Stunde mitgeschrieben' : 'Stunden mitgeschrieben'), stat('kanji', count('kanji'), 'Kanji'), stat('phrase', count('phrase'), 'Ausdrücke & Bausteine')], 5)}`,
      waage: App.skillTime ? App.skillTime.card() : '', // Lesen · Schreiben · Hören · Sprechen pro Woche (js/compass.js)
      vocab: (() => { // Jedes Wort zählt einmal: „kann ich“ erst, wenn Lesen und Deutsch → Japanisch sitzen – wie beim JLPT- und Genki-Lernstand
        const c = progOf({ vocab }).tot;
        const num = (n, color, label, st, title) => `<a href="#/vokabeln?st=${st}" style="text-decoration:none" title="${title}"><b style="font-size:26px;color:${color}">${n}</b> ${label}</a>`;
        return `${foldHead('vocab', 'Vokabel-Lernstand', `${c.known} / ${c.total} kann ich`)}
      <div class="card sec-vocab${foldCls('vocab')}"><div class="row between"><div class="row" style="gap:28px">
        ${num(c.known, 'var(--matcha)', 'kann ich', 'known', 'Lesen und Deutsch → Japanisch sitzen – wird nicht mehr abgefragt')}
        ${num(c.queue, 'var(--ai)', 'in der Lernschlange', 'queue', 'Schon gewusst oder beim Einstufen auf „Lernen“ gesetzt – kommt von selbst über „Jetzt wiederholen“, bis es sitzt')}
        ${num(c.open, 'var(--muted)', 'noch ungeprüft', 'open', 'Noch ungeprüft – beim Lesen oder bei Deutsch → Japanisch. Einstufen oder neue lernen holt sie in die Lernschlange')}</div>
        <span class="row">${cardBtns({ vocab }, '')}</span></div>
        ${progBar(c)}</div>`; })(),
      jlpt: jlptCard(),
      genki: genkiLevelCard(),
      kanji: (() => { const c = App.vocabCounts(App.itemsOf('kanji').filter((k) => k.char !== '々')); const pc = (n) => (c.total ? (n / c.total) * 100 : 0); const inClass = App.itemsOf('kanji').filter((k) => App.hasMark(k, App.MARK_CLASS)).length; return `${foldHead('kanji', 'Kanji-Lernstand', `${c.known} / ${c.total} kann ich`)}
      <div class="card sec-kanji${foldCls('kanji')}"><div class="row between"><div class="row" style="gap:22px">${focus === 'both' ? '<b>Lesen</b>' : ''}
        <a href="#/kanji?st=known" style="text-decoration:none"><b style="font-size:26px;color:var(--matcha)">${c.known}</b> kann ich</a>
        <a href="#/kanji?st=learn" style="text-decoration:none"><b style="font-size:26px;color:var(--ai)">${c.learn}</b> in der Lernschlange</a>
        <a href="#/kanji?mark=${encodeURIComponent(App.MARK_CLASS)}" style="text-decoration:none"><b style="font-size:26px;color:var(--shu)">${inClass}</b> im Unterricht</a>
        <a class="small muted" href="#/kanji?st=unchecked" style="text-decoration:none"><b style="font-size:16px">${c.unchecked}</b> ungeprüft</a></div>
        <div class="row">${focus === 'write' ? '' : repeatBtn('play', App.cardQueue({ type: 'kanji', dir: 'jp' }).due.length, '#/ueben/karten?type=kanji&dir=jp&round=due')}${c.unchecked ? `<a class="btn" href="#/ueben/einstufen?type=kanji&auto=1">${icon('check')} Nächste ${Math.min(c.unchecked, S.settings.checkBatch || 15)} einstufen</a>` : ''}</div></div>
        <div class="progress" style="display:flex;height:10px;margin-top:12px"><i style="width:${pc(c.known)}%;background:var(--matcha);border-radius:0"></i><i style="width:${pc(c.learn)}%;background:var(--ai);border-radius:0"></i></div>
        ${(() => { if (focus === 'read') return ''; const w = App.writeLogic.counts(wq.items, S.srs, wq.unlocked); const newN = Math.min(wq.fresh.length, App.newLeft('write')); return `<div class="row between" style="margin-top:14px;padding-top:12px;border-top:1px solid var(--line)"><div class="row" style="gap:22px"><b>Schreiben</b>
          <span><b style="font-size:20px;color:var(--matcha)">${w.known}</b> kann ich</span>
          <span><b style="font-size:20px;color:var(--ai)">${w.learn}</b> in der Lernschlange</span>
          <span><b style="font-size:20px;color:var(--muted)">${w.new}</b> noch nie geschrieben</span></div>
          <div class="row">${repeatBtn('pen', wq.due.length, '#/ueben/kanji?round=due')}${newN ? `<a class="btn ${wq.due.length ? '' : 'btn-sec'}" href="#/ueben/kanji?round=new">${icon('plus')} Neue schreiben <span class="badge">${newN}</span></a>` : ''}<a class="btn btn-ghost" href="#/ueben/kana" title="Hiragana und Katakana mit dem Stift"><span lang="ja">あ</span> Kana</a></div>${!newN && App.newHint(wq.fresh.length, 'write') ? `<div class="small muted" data-new-hint style="flex-basis:100%">Neue schreiben: ${App.newHint(wq.fresh.length, 'write')}</div>` : ''}</div>`; })()}</div>`; })(),
      bottom: fitRow('home-bottom', [`<div class="card sec-session"><div class="row between"><h3>授業 Letzte Unterrichtsstunden</h3><a class="btn btn-sm" href="#/unterricht">Alle</a></div>
          <div class="rel-list">${sessions.slice(0, 4).map(App.relItem).join('') || '<p class="muted">Noch keine Stunde angelegt.</p>'}</div></div>`,
        `<div class="card"><div class="row between"><h3>Zuletzt gespeichert</h3></div>
          <div class="rel-list">${recent.map(App.relItem).join('') || '<p class="muted">Hier erscheinen deine eigenen Einträge – z. B. neue Wörter aus NHK Easy. Tippe oben auf <b>Speichern</b>.</p>'}</div></div>`], 2),
    };
    view.innerHTML = `<div class="sec-home${homeEdit ? ' home-editing' : ''}">
      ${App.welcome.card()}
      <div data-backup-home>${App.backup.homeCard({ noRestoreHint: !!App.welcome.card() })}</div>
      ${genkiCard}
      ${homeEdit ? `<div class="home-editbar"><span><b>Startseite anpassen</b><span class="hint"> · Bereiche mit ↑/↓ oder am Griff verschieben, mit ✕ ausblenden. Gilt nur für dieses Gerät.</span></span><span class="row"><button class="btn btn-sm" data-home-reset>Zurücksetzen</button><button class="btn btn-sm btn-primary" data-home-done>${icon('check')} Fertig</button></span>${hiddenBar()}</div>` : ''}
      <div data-home-blocks>${homeBlocks(blocks)}</div>
      ${homeEdit ? '' : `<div class="home-edit-foot"><button class="btn btn-sm" data-home-edit>${icon('edit')} Startseite anpassen</button></div>`}
      </div>`;
    const nv = view.querySelector('[data-new-vocab]');
    if (nv) nv.onclick = () => App.editItem({ type: 'vocab' });
    markMoveEnds();
  });

  // =========================================================
  // Vokabeln
  // =========================================================
  const chunkH = {}; // gemessene Blockhöhe je Ansicht + Fensterbreite
  const chunks = (list, n) => { const out = []; for (let i = 0; i < list.length; i += n) out.push(list.slice(i, i + n)); return out; };
  App.route('/vokabeln', (view, p, q) => {
    const sec = App.SECTIONS.vocab;
    const all = App.itemsOf('vocab');
    let items = filterItems(all, q);
    // Wortart inkl. „Lautmalerei“ (steht mit in der Auswahl, die Filterzeile ist voll) – App.posMatch in js/ui.js
    if (q.pos) items = items.filter((i) => App.posMatch(i, q.pos));
    // Lernstand wie auf der Startseite (beide Richtungen); alte Links mit dem Lese-Stand (unchecked/learn) gehen weiter
    if (q.st) items = items.filter((i) => (App.WORD_STATE[q.st] ? App.wordState(i) : App.vocabStatus(i.id)) === q.st);
    const sortK = App.listSortOf('vocab', q);
    items = App.listSort.sort(items, sortK, byLesson);
    const mode = q.view || (App.lsGet('vocabView') || 'cards');
    const files = App.filesFor({ section: 'vocab', source: q.src || undefined, lesson: q.l || undefined });
    const cardsQs = new URLSearchParams(Object.fromEntries(Object.entries({ type: 'vocab', src: q.src, l: q.l, lvl: q.lvl, pos: q.pos }).filter(([, v]) => v))).toString();
    const vOpen = App.checkOpen(filterItems(all, { src: q.src, l: q.l, lvl: q.lvl }).filter((i) => App.posMatch(i, q.pos))), unchecked = vOpen.n;
    view.innerHTML = `<div class="${sec.cls} ${App.furiClass()}">${pageHead(sec, 'Alle Wörter mit Lesung, Kanji, Übersetzung und Beispielsätzen – nach Quelle und Lektion sortiert.',
      `<a class="btn" href="#/ueben/einstufen?${cardsQs.replace(/type=vocab&?/, '')}${vOpen.dir ? '&dir=de' : ''}">${icon('check')} Einstufen${unchecked ? ` <span class="badge">${unchecked}</span>` : ''}</a><a class="btn" href="#/ueben/karten?${cardsQs}">${icon('practice')} Karteikarten</a><button class="btn btn-sec" data-new="vocab">${icon('plus')} Vokabel</button>${pageMore(`<button class="btn" data-action="import-vocab">${icon('upload')} Wortliste importieren</button><a class="btn" href="#/saetze">${icon('sparkle')} Sätze zuordnen</a>`)}`)}
      ${tabsHtml(q, items.length, files.length, App.GK_TAB(false) + App.GB_TAB(false))}
      <div class="toolbar">${filterInput(q, 'In Vokabeln suchen …')}
        <div class="filter-row">${App.sourceSelect(all, q.src)}${App.lessonSelect(all.filter((i) => App.srcMatch(i, q.src)), q.l)}
        ${App.posSelect(q.pos)}
        ${App.levelSelect(q.lvl)}
        <select class="input" data-q-select="st"><option value="">Lernstand</option>${Object.entries(App.WORD_STATE).map(([k, x]) => `<option value="${k}" ${q.st === k ? 'selected' : ''}>${x.dot} ${x.label}</option>`).join('')}</select>
        ${starChip(q)}${App.sortSelect(sortK)}<div class="seg"><button class="${mode === 'cards' ? 'on' : ''}" data-mode="cards" title="Als Karten">${icon('cards')}</button><button class="${mode === 'list' ? 'on' : ''}" data-mode="list" title="Als Liste">${icon('list')}</button></div></div></div>
      <div data-body style="margin-top:14px"></div></div>`;
    const body = view.querySelector('[data-body]');
    if (q.tab === 'files') body.innerHTML = filesTab('vocab', q);
    else if (!items.length) body.innerHTML = `<div class="empty-state"><div class="big">単</div><h3>Keine Vokabeln gefunden</h3><p>Passe die Filter an oder lege ein neues Wort an.</p></div>`;
    else {
      const groups = App.listSort.isLevel(sortK) ? App.levelGroups(items) : groupBySource(items, q.src);
      // Bei tausenden Wörtern hing jeder Seitenwechsel von/zu Vokabeln fast eine Sekunde: Wörter kommen in Blöcken
      // zu 60. Die ersten zwei Blöcke stehen sofort da, der Rest wird gleich danach nachgefüllt (erst Platzhalter
      // mit der gemessenen Blockhöhe), und Blöcke außerhalb des Bildschirms ordnet der Browser nicht an (css .lazy-chunk).
      const rowHtml = (it) => `<a class="list-row" href="${App.link(it)}"><span class="k" lang="ja">${esc(it.kanji || it.kana)}</span><span class="r" lang="ja">${esc(it.kanji ? it.kana : '')}</span><span>${App.meaningHtml(it)}</span><span class="row" style="gap:4px">${App.levelBadge(it)}${App.statusBadge(it.id)}${it.star ? icon('starFill') : ''}<span class="badge">${esc(App.POS[it.pos] || '')}</span></span></a>`;
      const chunkCls = mode === 'list' ? 'list-chunk lazy-chunk' : 'grid cols-4 lazy-chunk';
      const inner = (c) => c.map(mode === 'list' ? rowHtml : App.vocabCard).join('');
      // Lektionen zuklappen wie Ordner (js/fold-logic.js); zugeklappte Wörter werden gar nicht erst gezeichnet
      const FL = App.foldLogic, keys = Array.from(groups.keys()), foldOn = FL.on(keys, q.f);
      let closed = foldOn ? FL.parse(App.lsGet('vocabClosed')) : new Set();
      const later = [];
      let n = 0;
      const groupHtml = (list) => {
        const cs = chunks(list, 60).map((c) => {
          if (n++ < 2) return `<div class="${chunkCls}">${inner(c)}</div>`;
          later.push(c);
          return `<div class="${chunkCls}" data-fill="${later.length - 1}" style="height:${c.length === 60 ? 'var(--chunk-h, 1400px)' : `calc(var(--chunk-h, 1400px) * ${(c.length / 60).toFixed(3)})`}"></div>`;
        }).join('');
        return mode === 'list' ? `<div class="list">${cs}</div>` : cs;
      };
      const headHtml = (key, i) => {
        const list = groups.get(key), badge = `<span class="badge">${list.length}</span>`;
        if (!foldOn) return `<div class="group-head"><h2>${esc(key)}</h2>${badge}<span class="line"></span></div>`;
        const open = !closed.has(key);
        return `<div class="group-head fold${open ? '' : ' closed'}" data-gi="${i}"><h2><button type="button" class="fold-btn" data-fold-group aria-expanded="${open}"><span class="chev" aria-hidden="true"></span>${esc(key)}</button></h2>${badge}<span class="line"></span>${i ? '' : '<button type="button" class="btn btn-sm btn-ghost" data-fold-all></button>'}</div>`;
      };
      body.innerHTML = keys.map((key, i) => `<section>${headHtml(key, i)}<div data-gbody>${closed.has(key) ? '' : groupHtml(groups.get(key))}</div></section>`).join('');
      const allBtn = body.querySelector('[data-fold-all]');
      const allLabel = () => { if (allBtn) allBtn.textContent = FL.allClosed(closed, keys) ? 'Alle aufklappen' : 'Alle zuklappen'; };
      allLabel();
      // Platzhalter-Höhe = echte Höhe eines vollen Blocks (einmal je Ansicht + Fensterbreite gemessen), damit die
      // Scrollposition beim Neuzeichnen stimmt
      const hKey = mode + ':' + window.innerWidth;
      const full = Array.from(body.querySelectorAll('.lazy-chunk:not([data-fill])')).find((c) => c.children.length === 60);
      if (full && !chunkH[hKey]) {
        full.style.contentVisibility = 'visible';
        chunkH[hKey] = Math.round(full.getBoundingClientRect().height);
        full.style.contentVisibility = '';
      }
      if (chunkH[hKey]) body.style.setProperty('--chunk-h', chunkH[hKey] + 'px');
      const fillLater = () => {
        if (!body.querySelector('[data-fill]')) return;
        let first = true;
        const fill = (el) => { el.innerHTML = inner(later[+el.dataset.fill]); el.removeAttribute('data-fill'); el.removeAttribute('style'); App.hydrateThumbs(el); };
        const step = () => {
          if (!body.isConnected) return; // Seite schon verlassen oder neu aufgebaut
          if (first) { // zuerst, was gerade auf dem Bildschirm ist (Neuzeichnen weiter unten in der Liste)
            first = false;
            body.querySelectorAll('[data-fill]').forEach((el) => { const r = el.getBoundingClientRect(); if (r.bottom > 0 && r.top < window.innerHeight) fill(el); });
          }
          const t0 = performance.now();
          let el;
          while ((el = body.querySelector('[data-fill]')) && performance.now() - t0 < 12) fill(el);
          if (el) setTimeout(step, 0);
        };
        setTimeout(step, 0);
      };
      fillLater();
      if (foldOn) body.addEventListener('click', (e) => {
        const one = e.target.closest('.group-head.fold'), all = e.target.closest('[data-fold-all]');
        if (!one) return;
        closed = all ? FL.toggleAll(closed, keys) : FL.toggle(closed, keys[+one.dataset.gi]);
        App.lsSet('vocabClosed', FL.text(closed));
        n = 0;
        body.querySelectorAll('.group-head.fold').forEach((h) => {
          const key = keys[+h.dataset.gi], open = !closed.has(key), gb = h.nextElementSibling;
          if (h.classList.contains('closed') !== open) return; // unverändert
          h.classList.toggle('closed', !open);
          h.querySelector('[data-fold-group]').setAttribute('aria-expanded', String(open));
          gb.innerHTML = open ? groupHtml(groups.get(key)) : '';
          if (open) App.hydrateThumbs(gb);
        });
        allLabel();
        fillLater();
      });
    }
    App.hydrateThumbs(body);
    bindFilter(view);
    view.querySelector('.seg').addEventListener('click', (e) => { const b = e.target.closest('[data-mode]'); if (b) { App.lsSet('vocabView', b.dataset.mode); App.setQuery({ view: b.dataset.mode }); } });
  });

  const conjTable = (it) => {
    if (it.pos === 'verb' && it.v && it.v.cls) {
      const forms = [['masu', 'höflich'], ['masen', 'höflich, verneint'], ['mashita', 'höflich, Vergangenheit'], ['masendeshita', 'höfl. Verg. verneint'], ['te', 'て-Form'], ['nai', 'Kurzform verneint'], ['ta', 'Kurzform Vergangenheit'], ['nakatta', 'Kurzform Verg. verneint'], ['tai', 'möchte …'], ['mashou', 'lass uns …'], ['potential', 'Potential (können)'], ['volitional', 'Volitional (lass uns …)']].filter(([f]) => f !== 'potential' || !JP.noPotential(it));
      const cls = { u: 'う-Verb (Godan)', ru: 'る-Verb (Ichidan)', irr: 'unregelmäßig' }[it.v.cls];
      return `<div class="section-title">Konjugation · ${cls}</div><div class="grid cols-3" style="gap:8px">${forms.map(([f, l]) => `<div class="card" style="padding:10px 14px"><div class="small muted">${l}</div><div lang="ja" style="font-size:19px">${JP.ruby(JP.conj(it, f))}</div></div>`).join('')}</div>`;
    }
    if ((it.pos === 'i-adj' || it.pos === 'na-adj') && it.kana) {
      const forms = [['desu', 'Gegenwart'], ['neg', 'verneint'], ['past', 'Vergangenheit'], ['pastneg', 'Verg. verneint'], ['attr', 'vor Nomen'], ['te', 'て-Form']];
      return `<div class="section-title">Formen · ${it.pos === 'i-adj' ? 'い-Adjektiv' : 'な-Adjektiv'}</div><div class="grid cols-3" style="gap:8px">${forms.map(([f, l]) => `<div class="card" style="padding:10px 14px"><div class="small muted">${l}</div><div lang="ja" style="font-size:19px">${JP.ruby(JP.adj(it, f))}</div></div>`).join('')}</div>`;
    }
    return '';
  };
  App.attachmentsHtml = (it) => {
    const fs = App.filesFor({ itemId: it.id });
    return `<div class="section-title">Anhänge</div><div class="row" style="margin-bottom:10px"><button class="btn btn-sm" data-attach="${it.id}">${icon('upload')} Datei anhängen</button><span class="small muted">z. B. Foto der Buchseite, Audio, Screenshot aus einem Anime</span></div>
      ${fs.length ? `<div class="file-grid">${fs.map(App.fileCard).join('')}</div>` : ''}`;
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-attach]');
    if (!b) return;
    const it = App.item(b.dataset.attach);
    App.uploadDialog({ itemId: it.id, source: it.source, lesson: it.lesson, section: it.type });
  });
  // „Verknüpfen“ erklärt sich beim Darüberfahren (Maus, schwebender Stift) – Aussehen wie das Fenster der Sammlung (.stat-pop)
  const LINK_WHAT = {
    vocab: ['dieses Wort', 'mit dem Gegenteil oder einer passenden Grammatik'],
    grammar: ['diese Grammatik', 'mit einer ähnlichen Grammatik oder typischen Vokabeln'],
    phrase: ['diesen Ausdruck', 'mit einem ähnlichen Ausdruck oder einer passenden Grammatik'],
  };
  const linkInfo = (it) => `<span class="stat-pop link-pop" role="tooltip" id="link-info"><b>Eigene Verbindung anlegen</b>
        <span>Verbinde ${LINK_WHAT[it.type][0]} mit anderen Einträgen, die für dich zusammengehören, zum Beispiel ${LINK_WHAT[it.type][1]}.</span>
        <span class="muted">Du findest sie dann im Kasten „Verknüpft“ auf dieser Seite und genauso beim anderen Eintrag.</span></span>`;
  const detailActions = (it) => `<button class="icon-btn ${it.star ? 'active' : ''}" data-star="${it.id}" title="Merken">${icon(it.star ? 'starFill' : 'star')}</button>
      <span class="link-wrap"><button class="btn btn-sm" data-link-item="${it.id}" aria-describedby="link-info">${icon('link')} Verknüpfen</button>${linkInfo(it)}</span>
      <button class="btn btn-sm" data-edit="${it.id}">${icon('edit')} Bearbeiten</button>`;
  document.addEventListener('click', async (e) => {
    const s = e.target.closest('[data-star]');
    if (s) { const it = App.item(s.dataset.star); it.star = !it.star; await App.saveItem(it); App.render(true); return; }
    const ed = e.target.closest('[data-edit]');
    if (ed) { const it = App.item(ed.dataset.edit); App.editItem({ item: it, onSaved: () => App.render(true) }); return; }
    const nw = e.target.closest('[data-new]');
    if (nw) { const q = App.parseHash().query; App.editItem({ type: nw.dataset.new, defaults: { source: App.oneSrc(q.src) || undefined, lesson: q.l || undefined, group: q.g || undefined } }); return; }
    const ln = e.target.closest('[data-link-item]');
    if (ln) {
      const it = App.item(ln.dataset.linkItem);
      const ids = await App.pickItems({ title: 'Mit anderen Einträgen verknüpfen', selected: it.links || [] });
      if (ids) { it.links = ids.filter((x) => x !== it.id); await App.saveItem(it); App.render(true); App.toast('Verknüpfungen gespeichert'); }
    }
  });
  const crumbs = (sec, it) => `<div class="crumbs"><a href="${sec.route}">${esc(sec.label)}</a>${it.source ? ` › <a href="${sec.route}?src=${encodeURIComponent(it.source)}">${esc(it.source)}</a>` : ''}${it.lesson !== '' && it.lesson != null && it.source ? ` › <a href="${sec.route}?src=${encodeURIComponent(it.source)}&l=${encodeURIComponent(it.lesson)}">Lektion ${esc(it.lesson)}</a>` : ''}</div>`;
  App.crumbs = crumbs;
  App.highlightWord = (text, it) => {
    const w = [it.kanji, it.kana].find((x) => x && text.includes(x));
    return w ? text.split(w).map(esc).join(`<mark>${esc(w)}</mark>`) : esc(text);
  };
  const refLink = (r) => /^https?:\/\//.test(r) ? `<a href="${esc(r)}" target="_blank" rel="noopener">${esc(r.replace(/^https?:\/\/(www\.)?/, '').slice(0, 60))}</a>` : esc(r);

  App.route('/vokabeln/:id', (view, p) => {
    const it = App.item(p.id);
    if (!it) { view.innerHTML = App.notFound('#/vokabeln', 'Zu den Vokabeln'); return; }
    const sec = App.SECTIONS.vocab;
    const srs = App.srsOf(it.id);
    const hopNav = App.detailHop(it, App.itemsOf('vocab').slice().sort(byLesson), lessonKey, (x) => `<span lang="ja">${esc(x.kanji || x.kana)}</span>`, 'Wort');
    view.innerHTML = `<div class="${sec.cls} ${App.furiClass()}"><div class="row between detail-nav">${crumbs(sec, it)}${hopNav}</div>
      <div class="split"><div>
        <div class="card pad-lg"><div class="row between" style="align-items:flex-start">
          <div class="detail-hero"><div class="big" lang="ja">${JP.wordRuby(it)}</div>${App.speakBtn(it.kana || it.kanji, '')}</div>
          <div class="row detail-acts">${detailActions(it)}</div></div>
          <div class="de-big" style="margin:4px 0 14px">${App.meaningHtml(it)}</div>
          <dl class="kv">${it.level ? `<dt>JLPT</dt><dd>${App.levelBadge(it)}</dd>` : ''}<dt>Lesung</dt><dd lang="ja" style="font-size:18px">${esc(it.kana)}</dd>${App.accentHtml(it) ? `<dt>Pitch Accent</dt><dd>${App.accentHtml(it)}</dd>` : ''}
          ${it.kanji ? `<dt>Kanji</dt><dd lang="ja" style="font-size:18px">${Array.from(it.kanji).map((c) => App.kanjiByChar(c) ? `<a href="#/kanji/${encodeURIComponent(c)}" style="text-decoration:none;border-bottom:2px solid var(--murasaki)">${esc(c)}</a>` : esc(c)).join('')}</dd>` : ''}
          ${it.pos ? `<dt>Wortart</dt><dd>${esc(App.POS[it.pos] || it.pos)} ${App.verbClsBadge(it)}</dd>` : ''}
          ${App.homophoneHint(it)}
          <dt>Quelle</dt><dd>${App.srcBadge(it) || '–'} ${it.sourceRef ? refLink(it.sourceRef) : ''}</dd>
          ${it.tags && it.tags.length ? `<dt>Schlagwörter</dt><dd>${App.tagsHtml(it.tags)}</dd>` : ''}
          <dt>Lesen <small class="muted" style="font-weight:400">Japanisch → Deutsch</small></dt><dd><div class="seg" data-vst>${App.statusChoices(it).map(([k, s]) => `<button class="${App.vocabStatus(it.id) === k ? 'on' : ''}" data-v="${k}" style="color:${s.color}">${s.dot} ${s.label}</button>`).join('')}</div>
            <div class="small muted" style="margin-top:4px">${App.writeLogic.inQueue(srs) ? App.srsNote(srs) : App.vocabStatus(it.id) === 'learn' ? 'kommt mit „neue lernen“ in die Lernschlange' : it._wk ? `bei WaniKani gelernt${(() => { const w = App.wk.vInfo(it); return w ? ` (Level ${w.level} · ${w.name})` : ''; })()} – wird hier nur Deutsch → Japanisch gefragt` : 'noch ungeprüft – einstufen oder „neue lernen“ holt es in die Lernschlange'}</div></dd>
          <dt>Aktiv <small class="muted" style="font-weight:400">Deutsch → Japanisch</small></dt><dd>${(() => { const ast = App.activeStatus(it); return `<div class="seg" data-ast>${App.statusChoices(it).map(([k, s]) => `<button class="${ast === k ? 'on' : ''}" data-v="${k}" style="color:${s.color}">${s.dot} ${s.label}</button>`).join('')}</div>
            <div class="small muted" style="margin-top:4px">${App.activeNote(it)}</div>`; })()}</dd></dl></div>
        ${(it.contexts || []).length ? `<div class="section-title">Kontext – wo du das Wort gefunden hast</div>${it.contexts.map((c) => { const s = c.sessionId && App.item(c.sessionId); const o = !s && c.itemId && App.item(c.itemId); const x = !s && !o && c.exerciseId; return `<div class="ctx"><div class="small"><b>${s ? `<a href="${App.link(s)}">授業 ${esc(s.number ? 'Stunde ' + s.number : s.title || 'Unterricht')}</a>` : o ? `<a href="${App.link(o)}">${esc(c.label || 'Anwenden')}</a>` : x ? `<a href="#/aufgabe/${encodeURIComponent(x)}">${esc(c.label || 'Buchaufgabe')}</a>` : esc(c.label || 'Notiz')}</b> · ${App.fmtDate(c.date)}</div>${c.text ? `<div class="jp-s" lang="ja">${App.highlightWord(c.text, it)}</div>` : ''}</div>`; }).join('')}` : ''}
        ${App.wordPics.box(it)}
        ${App.nuanceBox(it)}
        ${App.useHtml(it)}
        ${it.examples && it.examples.length ? `<div class="section-title">Beispielsätze</div><div data-exs>${it.examples.map((ex, i) => App.exampleHtml(ex, i, null, `<button class="btn btn-sm btn-ghost" data-ex-phrase="${i}" title="Diesen Satz unter Ausdrücke übernehmen – die Gruppe wählst du gleich">${icon('plus')} Ausdruck</button>`)).join('')}</div>` : ''}
        ${conjTable(it)}
        ${it.notes ? `<div class="section-title">Notizen</div><div class="card prose">${JP.md(it.notes)}</div>` : ''}
        ${App.attachmentsHtml(it)}
      </div>${App.sideAside(App.relatedHtml(it) || '<div class="card muted small">Noch keine verwandten Einträge. Mit „Verknüpfen“ kannst du selbst Verbindungen herstellen.</div>')}</div></div>`;
    App.hydrateThumbs(view);
    view.querySelector('[data-vst]').onclick = async (e) => { const b = e.target.closest('[data-v]'); if (b && !App.statusIs(it, b.dataset.v)) { const snap = App.srsSnap([it.id]); await App.setCheck(it.id, b.dataset.v); App.undoToast('Lernstand: ' + App.statusInfo(it, b.dataset.v).label, snap, () => App.render(true)); App.render(true); } };
    view.querySelector('[data-ast]').onclick = async (e) => { const b = e.target.closest('[data-v]'); if (b && !App.statusIs(it, b.dataset.v, true)) { const snap = App.srsSnap([App.writeLogic.id(it.id)]); await App.setCheck(App.writeLogic.id(it.id), b.dataset.v); App.undoToast('Aktiv-Lernstand: ' + App.statusInfo(it, b.dataset.v).label, snap, () => App.render(true)); App.render(true); } };
    const exs = view.querySelector('[data-exs]');
    if (exs) exs.onclick = (e) => { const b = e.target.closest('[data-ex-phrase]'); if (b) App.exampleToPhrase(it.examples[+b.dataset.exPhrase]); };
  });

  // =========================================================
  // Grammatik
  // =========================================================
  App.route('/grammatik', (view, p, q) => {
    const sec = App.SECTIONS.grammar;
    const all = App.itemsOf('grammar');
    let items = filterItems(all, q);
    if (q.st) items = items.filter((i) => App.vocabStatus(i.id) === q.st);
    const sortK = App.listSortOf('grammar', q);
    items = App.listSort.sort(items, sortK, byLesson);
    const files = App.filesFor({ section: 'grammar', source: q.src || undefined, lesson: q.l || undefined });
    const cardQs = new URLSearchParams(Object.fromEntries(Object.entries({ type: 'grammar', src: q.src, l: q.l, lvl: q.lvl }).filter(([, v]) => v)));
    view.innerHTML = `<div class="${sec.cls} ${App.furiClass()}">${pageHead(sec, 'Jeder Grammatikpunkt mit Aufbau, Erklärung, Beispielen – und wo du ihn gelernt hast.',
      `<a class="btn" href="#/kompass" title="Welche N5- und N4-Grammatik kannst du schon selbst bilden?"><span lang="ja">羅</span> Kompass</a><a class="btn" href="#/ueben/karten?${cardQs}">${icon('practice')} Karteikarten</a><button class="btn btn-sec" data-new="grammar">${icon('plus')} Grammatik</button>`)}
      ${tabsHtml(q, items.length, files.length)}
      <div class="toolbar">${filterInput(q, 'Grammatik suchen, z. B. て-Form, Vergleich …')}<div class="filter-row">${App.sourceSelect(all, q.src)}${App.lessonSelect(all.filter((i) => App.srcMatch(i, q.src)), q.l)}
      ${App.levelSelect(q.lvl)}<select class="input" data-q-select="st"><option value="">Lernstand</option>${App.statusChoices({ type: 'grammar' }).map(([k, s]) => `<option value="${k}" ${q.st === k ? 'selected' : ''}>${s.dot} ${s.label}</option>`).join('')}</select>
      ${starChip(q)}${App.sortSelect(sortK)}</div></div>
      <div data-body style="margin-top:14px"></div></div>`;
    const body = view.querySelector('[data-body]');
    if (q.tab === 'files') body.innerHTML = filesTab('grammar', q);
    else if (!items.length) body.innerHTML = '<div class="empty-state"><div class="big">文</div><h3>Keine Grammatik gefunden</h3></div>';
    else {
      let html = '';
      (App.listSort.isLevel(sortK) ? App.levelGroups(items) : groupBySource(items, q.src)).forEach((list, key) => {
        const isLesson = key === lessonKey(list[0]);
        // Genki-Lektion: passende Folgen von Japanese with Shun (js/shun.js) unter der Überschrift
        const shun = App.shunUi && isLesson ? App.shunUi.lessonBox(list[0].source, +list[0].lesson) : '';
        html += `<div class="group-head"><h2>${esc(key)}</h2><span class="badge">${list.length}</span><span class="line"></span></div>${shun}<div class="grid cols-3">${list.map(App.grammarCard).join('')}</div>`;
      });
      body.innerHTML = html;
    }
    App.hydrateThumbs(body);
    bindFilter(view);
  });
  // Formen-Tabelle(n) eines Grammatikpunkts (Feld table, eine oder eine Liste mit title): Zelle = „Japanisch|Deutsch“, leer = gibt es so nicht
  const grammarTable = (t) => (Array.isArray(t) ? t.map(grammarTable).join('') : t && (t.rows || []).length ? `<div class="section-title">${esc(t.title || 'Übersicht')}</div><div class="gtable-wrap"><table class="gtable${(t.cols || []).length <= 3 ? ' gtable-small' : ''}">
    <thead><tr>${(t.cols || []).map((c) => `<th>${esc(c)}</th>`).join('')}</tr></thead>
    <tbody>${t.rows.map(([head, ...cells]) => `<tr><th>${esc(head)}</th>${cells.map((c) => {
      const [jp, de] = String(c || '').split('|');
      return jp ? `<td><span class="jp" lang="ja">${JP.ruby(jp)}</span>${de ? `<span class="small muted">${esc(de)}</span>` : ''}</td>` : '<td class="muted">–</td>';
    }).join('')}</tr>`).join('')}</tbody></table></div>` : '');
  App.route('/grammatik/:id', (view, p) => {
    const it = App.item(p.id);
    if (!it) { view.innerHTML = App.notFound('#/grammatik', 'Zur Grammatik'); return; }
    const sec = App.SECTIONS.grammar;
    const srs = App.srsOf(it.id);
    // vor/zurück in der Reihenfolge der Grammatikliste (Quelle, Lektion, Buchreihenfolge)
    const hopNav = App.detailHop(it, App.itemsOf('grammar').slice().sort(byLesson), lessonKey, (x) => esc(x.title), 'Grammatikpunkt');
    // Lernstand: Ungeprüft · Lernschlange · Kann ich (ohne Aufgaben keine Lernschlange) + Schalter „Nicht mehr abfragen“
    const gst = App.vocabStatus(it.id), isOff = App.grammarOff(it.id), hasT = App.grammarHasTasks(it.id);
    const gramStatus = `<div class="row" style="margin-top:14px;align-items:center"><span class="small muted">Lernstand</span><div class="seg" data-gst>${App.statusChoices(it).filter(([k]) => k !== 'learn' || hasT || gst === 'learn').map(([k, s]) => `<button class="${gst === k ? 'on' : ''}" data-v="${k}" style="color:${s.color}" ${isOff && k !== 'known' ? 'disabled title="„Nicht mehr abfragen“ ist an"' : ''}>${s.dot} ${s.label}</button>`).join('')}</div>
      ${hasT || isOff ? `<label class="row small" style="gap:8px;cursor:pointer" title="Steht fest auf „Kann ich“ und kommt in keiner Wiederholung und Kontrolle mehr"><span class="tgl"><input type="checkbox" data-goff ${isOff ? 'checked' : ''} aria-label="Nicht mehr abfragen"><span></span></span>Nicht mehr abfragen</label>` : ''}</div>
      <div class="small muted" style="margin-top:6px">${esc(App.grammarNote(it.id))}${gst === 'known' ? ' · zählt für deinen Lernstand bei Genki und JLPT' : ''}</div>`;
    view.innerHTML = `<div class="${sec.cls} ${App.furiClass()}"><div class="row between detail-nav">${crumbs(sec, it)}${hopNav}</div>
      <div class="split"><div>
        <div class="card pad-lg"><div class="row between" style="align-items:flex-start"><div>
          <div lang="ja" style="font-size:30px;color:var(--sec);line-height:1.6">${JP.ruby(it.jp || '')}</div>
          <h1 style="font-size:26px;margin-top:4px">${esc(it.title)}</h1></div><div class="row detail-acts">${detailActions(it)}</div></div>
          <p style="font-size:17px;color:var(--ink-2);margin:10px 0 12px">${esc(it.summary || '')}</p>
          <div class="row">${App.levelBadge(it)}${App.srcBadge(it)} ${App.tagsHtml(it.tags)}</div>
          ${gramStatus}</div>
        ${it.structure && it.structure.length ? `<div class="section-title">Aufbau</div><div class="structure">${it.structure.map((s) => `<div>${JP.ruby(s)}</div>`).join('')}</div>` : ''}
        ${grammarTable(App.drillLogic.field(it, 'table'))}
        ${it.explanation ? `<div class="section-title">Erklärung</div><div class="card prose">${JP.md(it.explanation)}</div>` : ''}
        ${it.examples && it.examples.length ? `<div class="section-title">Beispiele</div>${it.examples.map(App.exampleHtml).join('')}` : ''}
        ${it.pitfalls && it.pitfalls.length ? `<div class="section-title">Stolperfallen</div>${it.pitfalls.map((x) => `<div class="pitfall">${JP.ruby(x)}</div>`).join('')}` : ''}
        ${it.notes ? `<div class="section-title">Notizen</div><div class="card prose">${JP.md(it.notes)}</div>` : ''}
        <div class="section-title">Üben</div>
        <div class="row"><a class="btn btn-sec" href="#/ueben/grammatik?g=${encodeURIComponent(it.id)}" title="Aufgaben zu diesem Punkt – ändert nichts am Lernstand">${icon('sparkle')} Üben</a>
        ${App.drillLogic.field(it, 'drill') ? `<a class="btn btn-sec" href="#/ueben/umformen?g=${encodeURIComponent(it.id)}">${icon('edit')} ${App.drillLogic.field(it, 'drill') === 'zeit' ? 'Welche Form? üben' : 'Umformen üben'}</a>` : ''}
        <span class="small muted">${App.grammarTask.forPoint(App.grammarTasks, it.id).length ? `${App.grammarTask.forPoint(App.grammarTasks, it.id).length} Aufgaben` : (it.patterns || []).length ? `${it.patterns.length} Satzmuster + Beispielsätze` : 'Nutzt die Beispielsätze dieses Punktes'}</span></div>
        ${App.exercises.grammarBlock(it)}
        ${App.attachmentsHtml(it)}
      </div>${App.sideAside(App.relatedHtml(it) || '<div class="card muted small">Noch keine verwandte Grammatik. Mit „Verknüpfen“ kannst du selbst Verbindungen herstellen.</div>')}</div></div>`;
    App.hydrateThumbs(view);
    App.exercises.hydrate(view);
    // Lernstand über die Grammatik-Lernschlange (js/grammar-card.js), immer mit Rückgängig
    view.querySelector('[data-gst]').onclick = async (e) => {
      const b = e.target.closest('[data-v]');
      if (!b || b.disabled || b.classList.contains('on')) return;
      const snap = App.srsSnap([it.id]);
      await App.setGrammarStatus(it.id, b.dataset.v);
      App.undoToast('Lernstand: ' + App.statusInfo(it, b.dataset.v).label, snap, () => App.render(true));
      App.render(true);
    };
    const off = view.querySelector('[data-goff]');
    if (off) off.onchange = async () => {
      const snap = App.srsSnap([it.id]);
      await App.setGrammarOff(it.id, off.checked);
      App.undoToast(off.checked ? 'Wird nicht mehr abgefragt – steht fest auf „Kann ich“' : 'Wird wieder abgefragt (Kontrolle in 4–6 Monaten)', snap, () => App.render(true));
      App.render(true);
    };
  });

  // =========================================================
  // Ausdrücke & Bausteine
  // =========================================================
  // Gruppen der Ausdrücke: aus Einträgen + selbst angelegte (auch leere) Gruppen
  App.phraseGroups = () => {
    const out = [];
    App.itemsOf('phrase').slice().sort((a, b) => (a._seed ? 0 : 1) - (b._seed ? 0 : 1) || App.ord(a) - App.ord(b)).forEach((x) => { if (x.group && !out.includes(x.group)) out.push(x.group); });
    (S.settings.phraseGroups || []).forEach((g) => { if (!out.includes(g)) out.push(g); });
    return out;
  };
  App.newPhraseGroup = async () => {
    const r = await App.ask('Neue Gruppe für Ausdrücke', [{ label: 'Name der Gruppe', placeholder: 'z. B. Im Restaurant, Anime-Sprüche, Einkaufen …' }]);
    const name = r && r[0] && r[0].trim();
    if (!name) return null;
    if (App.phraseGroups().includes(name)) { App.toast('Diese Gruppe gibt es schon'); return name; }
    await App.saveSettings({ phraseGroups: (S.settings.phraseGroups || []).concat(name) });
    App.toast(`Gruppe „${name}“ angelegt`);
    return name;
  };
  const editPhraseGroup = async (g) => {
    const items = App.itemsOf('phrase').filter((x) => x.group === g);
    const md = App.modal({
      title: `Gruppe „${esc(g)}“`, body: `<div class="field"><label>Name</label><input class="input" data-name value="${esc(g)}" autofocus></div><p class="small muted">${items.length} Einträge in dieser Gruppe.</p>`,
      foot: `<button class="btn btn-ghost btn-danger" data-del>${icon('trash')} Gruppe löschen</button><span class="grow"></span><button class="btn" data-no>Abbrechen</button><button class="btn btn-primary" data-ok>Umbenennen</button>`,
    });
    md.el.querySelector('[data-no]').onclick = md.close;
    md.el.querySelector('[data-ok]').onclick = async () => {
      const nn = md.el.querySelector('[data-name]').value.trim();
      if (!nn || nn === g) return md.close();
      for (const it of items) { it.group = nn; await App.saveItem(it, { silent: true }); }
      await App.saveSettings({ phraseGroups: (S.settings.phraseGroups || []).filter((x) => x !== g).concat(nn) });
      md.close(); App.toast('Gruppe umbenannt'); App.setQuery({ g: App.parseHash().query.g ? nn : '' });
    };
    md.el.querySelector('[data-del]').onclick = async () => {
      let delItems = false;
      if (items.length) {
        const ch = await new Promise((res) => {
          const m2 = App.modal({ title: 'Was passiert mit den Einträgen?', body: `<p>Die Gruppe enthält ${items.length} Einträge.</p>`, foot: '<button class="btn" data-mv>In „Sonstiges“ verschieben</button><button class="btn btn-primary" data-rm>Einträge mitlöschen</button>', onClose: () => res(null) });
          m2.el.querySelector('[data-mv]').onclick = () => { res('move'); m2.close(); };
          m2.el.querySelector('[data-rm]').onclick = () => { res('delete'); m2.close(); };
        });
        if (!ch) return;
        delItems = ch === 'delete';
      } else if (!(await App.confirm(`Gruppe „${g}“ löschen?`))) return;
      for (const it of items) { if (delItems) await App.deleteItem(it.id); else { it.group = 'Sonstiges'; await App.saveItem(it, { silent: true }); } }
      await App.saveSettings({ phraseGroups: (S.settings.phraseGroups || []).filter((x) => x !== g) });
      md.close(); App.toast('Gruppe gelöscht'); App.setQuery({ g: '' });
    };
  };
  App.route('/ausdruecke', (view, p, q) => {
    const sec = App.SECTIONS.phrase;
    const all = App.itemsOf('phrase');
    const groupsOrder = App.phraseGroups();
    const custom = S.settings.phraseGroups || [];
    // Reiter „Onomatopoesie“: keine eigene Ausdrucks-Gruppe, sondern die Vokabeln mit dem Schlagwort (js/ono.js) –
    // sie bleiben Vokabeln mit eigenem Lernstand und stehen hier nur gesammelt
    const ONO = App.ono.NAME;
    const onoG = q.g === ONO;
    const onoAll = App.itemsOf('vocab').filter(App.ono.has);
    const onoList = (!q.g || onoG) && !q.src && !q.l && !q.star && !q.st ? (q.f ? filterItems(onoAll, { f: q.f }) : onoAll) : [];
    // Reiter „Adventskalender“: Sätze + Wörter aller Türchen, die schon aufgehen durften (js/advent-list.js); erst beim Übernehmen
    // werden daraus eigene Einträge. In „Alle Gruppen“ tauchen sie nur bei einer Suche auf.
    const ADV = App.adventList.NAME, advG = q.g === ADV, advHas = App.adventList.count() > 0;
    const advCard = (advG || (!q.g && q.f)) && !q.src && !q.l && !q.star && !q.st ? App.adventList.card({ f: q.f, fresh: !advG }) : '';
    let items = filterItems(all, q);
    if (q.g) items = items.filter((i) => i.group === q.g);
    if (q.st) items = items.filter((i) => App.vocabStatus(i.id) === q.st);
    const pOpen = App.checkOpen(onoG ? onoAll : q.g ? all.filter((i) => i.group === q.g) : all);
    const files = App.filesFor({ section: 'phrase', source: q.src || undefined });
    // im Reiter Onomatopoesie gehen Einstufen/Karteikarten auf diese Vokabeln
    const roundQ = onoG ? 'type=vocab&pos=ono' : 'type=phrase' + (q.g ? '&g=' + encodeURIComponent(q.g) : '');
    const uncheckedN = pOpen.n;
    const noRound = advG && !items.length; // im Kalender-Reiter gibt es selbst nichts abzufragen
    view.innerHTML = `<div class="${sec.cls} ${App.furiClass()}">${pageHead(sec, 'Floskeln, Zeitangaben, Zahlen, Zähler & Satzbausteine – alles, was man einfach auswendig lernen muss.',
      `${noRound ? '' : `<a class="btn" href="#/ueben/einstufen?${roundQ}${pOpen.dir ? '&dir=de' : ''}">${icon('check')} Einstufen${uncheckedN ? ` <span class="badge">${uncheckedN}</span>` : ''}</a><a class="btn" href="#/ueben/karten?${roundQ}">${icon('practice')} Karteikarten</a>`}<button class="btn" data-new-group>${icon('plus')} Neue Gruppe</button><button class="btn btn-sec" data-new="phrase">${icon('plus')} Ausdruck</button>`)}
      ${tabsHtml(q, onoG ? onoList.length : noRound ? App.adventList.count() : items.length, files.length)}
      <div class="toolbar">${filterInput(q, 'Suchen, z. B. Montag, 3 Uhr, ひとつ …')}<select class="input" data-q-select="st"><option value="">Lernstand</option>${App.statusFilter(q.st, 'phrase')}</select></div>
      <div class="chips scroll" data-g-row style="margin-bottom:16px"><button class="chip ${!q.g ? 'on' : ''}" data-q-g="">Alle Gruppen</button>${groupsOrder.map((g) => `<button class="chip ${q.g === g ? 'on' : ''}" data-q-g="${esc(g)}">${esc(g)}</button>`).join('')}<button class="chip ${onoG ? 'on' : ''}" data-q-g="${esc(ONO)}" title="${esc(App.ono.LABEL)}: Lautwörter wie ドキドキ, わくわく – aus deinen Vokabeln">${esc(ONO)}</button>${advHas && !groupsOrder.includes(ADV) ? `<button class="chip ${advG ? 'on' : ''}" data-q-g="${esc(ADV)}" title="Alle Sätze und Wörter aus dem Adventskalender">${esc(ADV)}</button>` : ''}<button class="chip" data-new-group>${icon('plus')} Gruppe</button></div>
      <div data-body></div></div>`;
    const body = view.querySelector('[data-body]');
    if (q.tab === 'files') body.innerHTML = filesTab('phrase', q);
    else {
      const gm = groupBy(items, (i) => i.group);
      const showEmpty = !q.f && !q.src && !q.l && !q.star && !q.st;
      const gs = groupsOrder.filter((g) => gm.has(g) || (showEmpty && custom.includes(g) && (!q.g || q.g === g)));
      body.innerHTML = gs.map((g) => {
        const list = (gm.get(g) || []).sort((a, b) => (a.order || 0) - (b.order || 0));
        const rows = (l) => `<div class="list" style="box-shadow:none">${l.map((it) => `<a class="list-row" href="${App.link(it)}" style="grid-template-columns:minmax(160px,1.2fr) minmax(140px,1fr) minmax(120px,1.2fr) auto"><span class="k" lang="ja">${JP.ruby(it.jp)}</span><span><b>${esc(it.de)}</b></span><span class="small muted">${esc(JP.plain(it.note || ''))}</span><span class="row" style="gap:8px;flex-wrap:nowrap">${App.statusBadge(it.id)}${App.speakBtn(it.jp)}</span></a>`).join('')}</div>`;
        // Zähler: aufklappbare Tabellen je Zähler, die Lernkarten stecken im passenden Zähler (nicht bei einer Textsuche)
        const ctr = g === 'Zähler' && !q.f;
        return `<div class="card${ctr ? ' ctr-card' : ''}" style="margin-bottom:16px"><div class="row between" style="margin-bottom:8px"><h3 style="margin:0">${esc(g)} <span class="badge">${list.length}</span></h3>
          <div class="row">${ctr ? '<button class="btn btn-sm btn-ghost" data-ctr-all>Alle aufklappen</button>' : ''}${list.length ? `<a class="btn btn-sm" href="#/ueben/karten?type=phrase&g=${encodeURIComponent(g)}">${icon('practice')} Lernen</a>` : ''}<button class="btn btn-sm btn-ghost" data-group="${esc(g)}" title="Ausdruck hinzufügen">${icon('plus')}</button><button class="btn btn-sm btn-ghost" data-edit-group="${esc(g)}" title="Gruppe umbenennen oder löschen">${icon('edit')}</button></div></div>
          ${ctr ? App.counterBody(list, rows)
          : list.length ? rows(list)
          : `<div class="empty-state" style="padding:18px"><p style="margin:0 0 10px">Noch leer.</p><button class="btn btn-sec btn-sm" data-group="${esc(g)}">${icon('plus')} Ersten Ausdruck hinzufügen</button></div>`}</div>`;
      }).join('');
      const onoRows = onoList.slice().sort((a, b) => JP.toHira(a.kana || '').localeCompare(JP.toHira(b.kana || ''), 'ja'))
        .map((it) => `<a class="list-row" href="${App.link(it)}" style="grid-template-columns:minmax(160px,1.2fr) minmax(140px,1fr) minmax(120px,1.2fr) auto"><span class="k" lang="ja">${esc(it.kanji || it.kana)}</span><span><b>${esc(App.meaning(it).text)}</b></span><span class="small muted">${esc(JP.plain(it.note || ''))}</span><span class="row" style="gap:8px;flex-wrap:nowrap">${App.statusBadge(it.id)}${App.speakBtn(it.kana)}</span></a>`).join('');
      const onoCard = !onoList.length && !onoG ? '' : `<div class="card" style="margin-bottom:16px"><div class="row between" style="margin-bottom:4px"><h3 style="margin:0">${esc(App.ono.LABEL)} <span class="badge">${onoList.length}</span></h3>
          <div class="row">${onoList.length ? `<a class="btn btn-sm" href="#/ueben/karten?type=vocab&pos=ono">${icon('practice')} Lernen</a>` : ''}<a class="btn btn-sm btn-ghost" href="#/vokabeln?pos=ono" title="Vokabeln mit Filter Wortart „${esc(ONO)}“">Bei Vokabeln</a></div></div>
          <p class="small muted" style="margin:0 0 10px">Lautwörter für Geräusche, Gefühle und Zustände (ドキドキ = Herzklopfen). Sie sind Vokabeln und haben dort ihren Lernstand – hier stehen sie gesammelt.</p>
          ${onoRows ? `<div class="list" style="box-shadow:none">${onoRows}</div>` : '<div class="empty-state" style="padding:18px"><p style="margin:0">Noch keine Lautwörter bei deinen Vokabeln – das N5-Paket bringt zehn bekannte mit (ドキドキ, わくわく …).</p></div>'}</div>`;
      body.innerHTML = (onoG ? onoCard : body.innerHTML + onoCard + advCard) || '<div class="empty-state"><div class="big">表</div><h3>Nichts gefunden</h3></div>';
      App.counterBind(body);
      App.adventList.bind(body);
    }
    App.hydrateThumbs(body);
    bindFilter(view);
    // Gruppen-Leiste: eine Zeile zum Schieben, die gewählte Gruppe ist sichtbar
    const gOn = q.g && view.querySelector('[data-g-row] .chip.on');
    if (gOn) gOn.parentElement.scrollLeft = gOn.offsetLeft - gOn.parentElement.offsetLeft - 40;
    view.firstElementChild.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-group]');
      if (b) { e.stopPropagation(); App.editItem({ type: 'phrase', defaults: { group: b.dataset.group } }); return; }
      const eg = e.target.closest('[data-edit-group]');
      if (eg) { e.stopPropagation(); editPhraseGroup(eg.dataset.editGroup); return; }
      if (e.target.closest('[data-new-group]')) { e.stopPropagation(); const g = await App.newPhraseGroup(); if (g) App.setQuery({ g }); }
    }, true);
  });
  App.route('/ausdruecke/:id', (view, p) => {
    const it = App.item(p.id);
    if (!it) { view.innerHTML = App.notFound('#/ausdruecke', 'Zu den Ausdrücken'); return; }
    const sec = App.SECTIONS.phrase;
    const srs = S.srs.get(it.id);
    const gOrd = App.phraseGroups(), gIdx = (x) => { const i = gOrd.indexOf(x.group); return i < 0 ? 999 : i; };
    const hopNav = App.detailHop(it, App.itemsOf('phrase').slice().sort((a, b) => gIdx(a) - gIdx(b) || App.ord(a) - App.ord(b)), (x) => x.group || '', (x) => `<span lang="ja">${esc(JP.plain(x.jp || ''))}</span>`, 'Ausdruck');
    view.innerHTML = `<div class="${sec.cls}"><div class="row between detail-nav"><div class="crumbs"><a href="#/ausdruecke">Ausdrücke</a> › <a href="#/ausdruecke?g=${encodeURIComponent(it.group)}">${esc(it.group)}</a></div>${hopNav}</div>
      <div class="split"><div><div class="card pad-lg"><div class="row between" style="align-items:flex-start">
        <div class="detail-hero"><div class="big" lang="ja">${JP.ruby(it.jp)}</div>${App.speakBtn(it.jp, '')}</div><div class="row detail-acts">${detailActions(it)}</div></div>
        <div class="de-big" style="margin:4px 0 12px">${esc(it.de)}</div>
        ${it.note ? `<div class="pitfall" style="background:var(--yamabuki-soft);border-color:var(--yamabuki)">${JP.ruby(it.note)}</div>` : ''}
        <dl class="kv" style="margin-top:14px"><dt>Lesung</dt><dd lang="ja">${esc(JP.kana(it.jp))}</dd><dt>Gruppe</dt><dd>${esc(it.group)}</dd><dt>Quelle</dt><dd>${App.srcBadge(it) || '–'}</dd>
        ${it.tags && it.tags.length ? `<dt>Schlagwörter</dt><dd>${App.tagsHtml(it.tags)}</dd>` : ''}
          <dt>Lesen <small class="muted" style="font-weight:400">Japanisch → Deutsch</small></dt><dd><div class="seg" data-vst>${App.statusChoices(it).map(([k, s]) => `<button class="${App.vocabStatus(it.id) === k ? 'on' : ''}" data-v="${k}" style="color:${s.color}">${s.dot} ${s.label}</button>`).join('')}</div>
            <div class="small muted" style="margin-top:4px">${App.writeLogic.inQueue(srs) ? App.srsNote(srs) : App.vocabStatus(it.id) === 'learn' ? 'kommt mit „neue lernen“ in die Lernschlange' : 'noch ungeprüft – einstufen oder „neue lernen“ holt es in die Lernschlange'}</div></dd>
          <dt>Aktiv <small class="muted" style="font-weight:400">Deutsch → Japanisch</small></dt><dd>${(() => { const ast = App.activeStatus(it); return `<div class="seg" data-ast>${App.statusChoices(it).map(([k, s]) => `<button class="${ast === k ? 'on' : ''}" data-v="${k}" style="color:${s.color}">${s.dot} ${s.label}</button>`).join('')}</div>
            <div class="small muted" style="margin-top:4px">${App.activeNote(it)}</div>`; })()}</dd></dl></div>
        ${App.nuanceBox(it)}
        ${App.useHtml(it)}
        ${App.attachmentsHtml(it)}</div>${App.sideAside(App.relatedHtml(it))}</div></div>`;
    App.hydrateThumbs(view);
    view.querySelector('[data-vst]').onclick = async (e) => { const b = e.target.closest('[data-v]'); if (b && !App.statusIs(it, b.dataset.v)) { const snap = App.srsSnap([it.id]); await App.setCheck(it.id, b.dataset.v); App.undoToast('Lernstand: ' + App.statusInfo(it, b.dataset.v).label, snap, () => App.render(true)); App.render(true); } };
    view.querySelector('[data-ast]').onclick = async (e) => { const b = e.target.closest('[data-v]'); if (b && !App.statusIs(it, b.dataset.v, true)) { const snap = App.srsSnap([App.writeLogic.id(it.id)]); await App.setCheck(App.writeLogic.id(it.id), b.dataset.v); App.undoToast('Aktiv-Lernstand: ' + App.statusInfo(it, b.dataset.v).label, snap, () => App.render(true)); App.render(true); } };
  });

  // =========================================================
  // Suche
  // =========================================================
  // Treffer im PDF-Text: Kopf öffnet die erste Trefferseite, jede Zeile ihre Seite
  const pdfHitCard = (r) => `<div class="card pdf-hit">
      <button class="pdf-hit-head" data-open-file="${r.file.id}" data-open-page="${r.hits[0].page}">${icon('file')}<b>${esc(r.file.name)}</b>${App.srcBadge(r.file)}<span class="badge">${r.count} ${r.count === 1 ? 'Seite' : 'Seiten'}</span></button>
      ${r.hits.map((h) => `<button class="pdf-hit-row" data-open-file="${r.file.id}" data-open-page="${h.page}"><span class="pno">S. ${h.page}</span><span class="snip">${esc(h.before)}<mark>${esc(h.match)}</mark>${esc(h.after)}</span></button>`).join('')}
      ${r.count > r.hits.length ? `<div class="small muted">… und ${r.count - r.hits.length} weitere Seiten</div>` : ''}</div>`;
  App.route('/suche', (view, p, q) => {
    const gs = document.getElementById('global-search'); // Aufruf per Link: Suchbegriff auch oben ins Feld
    if (gs && document.activeElement !== gs && q.q && gs.value !== q.q) gs.value = q.q;
    const res = App.search(q.q || '', { limit: 300 });
    const groups = groupBy(res, (i) => i.type);
    // PDF-Inhalt (Textebene); diese Dateien erscheinen nur dort, nicht nochmal bei den Datei-Namen
    const textRes = q.q ? App.pdfText.search(Array.from(S.files.values()), q.q) : [];
    const inText = new Set(textRes.map((r) => r.file.id));
    const fileRes = q.q ? Array.from(S.files.values()).filter((f) => !inText.has(f.id) && !f.exerciseId && !f.wbId).filter((f) => (f.name + ' ' + (f.tags || []).join(' ') + ' ' + (f.note || '')).toLowerCase().includes(q.q.toLowerCase().replace(/^#/, ''))) : [];
    view.innerHTML = `<div class="page-head"><div class="titles"><h1>Suche <span class="jp-title">検索</span></h1><p>${res.length + fileRes.length + textRes.length} Treffer für „${esc(q.q || '')}“${JP.romajiKana(q.q) ? ` · auch als <span lang="ja">${esc(JP.romajiKana(q.q))}</span>` : ''}</p></div></div>
      ${['vocab', 'grammar', 'kanji', 'phrase', 'session', 'prompt', 'answer', 'journal', 'notebook'].filter((t) => groups.has(t)).map((t) => {
        const s = App.SECTIONS[t];
        const list = groups.get(t);
        const inner = t === 'kanji' ? `<div class="kanji-grid">${list.map(App.kanjiTile).join('')}</div>`
          : t === 'vocab' ? `<div class="grid cols-4">${list.map(App.vocabCard).join('')}</div>`
          : t === 'grammar' ? `<div class="grid cols-3">${list.map(App.grammarCard).join('')}</div>`
          : `<div class="card"><div class="rel-list">${list.map(App.relItem).join('')}</div></div>`;
        return `<div class="${s.cls}"><div class="group-head"><h2>${s.label}</h2><span class="badge">${list.length}</span><span class="line"></span></div>${inner}</div>`;
      }).join('')}
      ${fileRes.length ? `<div class="sec-library"><div class="group-head"><h2>Dateien</h2><span class="line"></span></div><div class="file-grid" data-fixed>${fileRes.map(App.fileCard).join('')}</div></div>` : ''}
      ${textRes.length ? `<div class="sec-library"><div class="group-head"><h2>In PDFs gefunden</h2><span class="badge">${textRes.length}</span><span class="line"></span></div><div class="stack">${textRes.map(pdfHitCard).join('')}</div></div>` : ''}
      ${q.q && App.pdfText.pending() ? '<p class="small muted">PDF-Texte werden gerade eingelesen – weitere Treffer erscheinen gleich.</p>' : ''}
      ${!res.length && !fileRes.length && !textRes.length ? `<div class="empty-state"><div class="big">探</div><h3>Nichts gefunden</h3><p>Tipp: Du kannst auf Deutsch, in Kana, Kanji oder Romaji suchen. Mit #schlagwort findest du alles zu einem Thema.</p>
        <button class="btn btn-primary" data-new="vocab">${icon('plus')} „${esc(q.q || '')}“ als Vokabel anlegen</button></div>` : ''}
      <div class="sec-vocab card" data-dict-box style="margin-top:16px" hidden></div>`;
    App.hydrateThumbs(view);
    const dbox = view.querySelector('[data-dict-box]');
    fillDictBox(dbox, q.q || '').then(() => { dbox.hidden = !dbox.innerHTML; });
  });

  // ---------- Suche im Wörterbuch (nur mit Kana/Kanji und installiertem Wörterbuch) ----------
  // Liefert höchstens limit Treffer {entry, surface, base}; Einträge, die es schon als Vokabel gibt, fehlen
  App.dictSearch = async (q, limit = 5) => {
    q = String(q || '').trim();
    if (!/[぀-ヿ㐀-鿿々]/.test(q) || !App.dict.installed()) return [];
    const forms = [q, ...App.deinflect(q).map((b) => b.base)];
    const map = await App.dict.lookup(forms);
    const have = new Set(App.itemsOf('vocab').map(App.vocabKey));
    const seen = new Set(), res = [];
    forms.forEach((f) => (map.get(f) || []).forEach((e) => {
      if (seen.has(e.id)) return;
      seen.add(e.id);
      if (App.dictEntryKeys(e).some((k) => have.has(k))) return;
      res.push({ entry: e, surface: q, base: f });
    }));
    res.sort((a, b) => (b.entry.c || 0) - (a.entry.c || 0)); // stabil: häufige Wörter zuerst
    return res.slice(0, limit);
  };
  // Füllt box mit dem Abschnitt „Aus dem Wörterbuch“ (leer, wenn es nichts gibt); isCurrent verhindert veraltete Antworten
  const fillDictBox = async (box, q, isCurrent = () => true, onAdopt) => {
    let hits = [];
    try { hits = await App.dictSearch(q); } catch (e) { console.error(e); }
    if (!isCurrent() || !box.isConnected) return;
    box.innerHTML = hits.length ? `<div class="small muted" style="margin:10px 0 2px"><b>Aus dem Wörterbuch</b></div>${hits.map((h, i) => App.dictHitHtml(h, i)).join('')}` : '';
    box.onclick = (e) => {
      const b = e.target.closest('[data-adopt]');
      if (!b) return;
      onAdopt && onAdopt();
      App.adoptDictEntry(hits[+b.dataset.adopt]);
    };
  };

  // Mini-Suche in der Kopfzeile
  App.initSearch = () => {
    const inp = $('#global-search'), pop = $('#search-pop');
    let gen = 0;
    const draw = () => {
      const q = inp.value.trim();
      const my = ++gen;
      if (!q) { pop.hidden = true; return; }
      const res = App.search(q, { limit: 12 });
      pop.innerHTML = (res.length ? `<div class="rel-list">${res.map(App.relItem).join('')}</div>` : '<div class="muted" style="padding:10px">Keine Treffer</div>') +
        '<div data-dict-box></div>' +
        `<a class="btn btn-sm btn-ghost" style="width:100%;margin-top:6px" href="#/suche?q=${encodeURIComponent(q)}">Alle Ergebnisse anzeigen ↵</a>`;
      pop.hidden = false;
      fillDictBox(pop.querySelector('[data-dict-box]'), q, () => my === gen, done);
    };
    // fertig mit der Suche (Treffer gewählt, daneben getippt, Esc, andere Seite): Feld leeren, damit es frei ist für die nächste
    const done = () => { gen++; pop.hidden = true; inp.value = ''; };
    inp.addEventListener('input', App.debounce(draw, 120));
    inp.addEventListener('focus', draw);
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter') { pop.hidden = true; App.go('#/suche?q=' + encodeURIComponent(inp.value.trim())); inp.blur(); } if (e.key === 'Escape') { inp.blur(); done(); } });
    document.addEventListener('pointerdown', (e) => { if (!pop.hidden && !e.target.closest('.search-wrap, .sp-panel')) done(); });
    pop.addEventListener('click', (e) => { if (e.target.closest('a')) done(); });
    // die Ergebnisseite zeigt den Suchbegriff oben im Feld; jede andere Seite startet mit leerem Feld
    window.addEventListener('hashchange', () => { if (!location.hash.startsWith('#/suche')) done(); });
  };

  App.lsGet = (k) => { try { return localStorage.getItem('nt-' + k); } catch (e) { return null; } };
  App.lsSet = (k, v) => { try { localStorage.setItem('nt-' + k, v); } catch (e) { /* egal */ } };
})(window.App);
