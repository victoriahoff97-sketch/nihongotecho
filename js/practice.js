/* Nihongo Techō – Üben: Karteikarten (SRS), Kanji schreiben, Kanji-Quiz (Grammatik üben: js/grammar-practice.js) */
'use strict';
(function (App) {
  const { $, $$, esc, icon } = App;
  const JP = App.jp;
  const S = App.store;

  const W = App.writeLogic;
  const P = App.parkLogic;
  const RC = App.roundCount;
  const kanjiFocus = () => W.focus(S.settings);
  App.dueCount = () => W.dueCount(S.srs, S.items, kanjiFocus(), W.dayEnd(Date.now()));
  // Tagespensum (js/pensum-logic.js, Einstellungen › Lernen): „Jetzt wiederholen“ bringt nur die dringendsten N Wörter am Tag.
  // state(more): Auswahl für heute { size, keys, left, rest, done } – more = noch eine Portion, obwohl für heute alles geschafft ist
  const PL = App.pensumLogic;
  App.pensum = {
    size: () => PL.size(S.settings),
    state: (more) => {
      const size = App.pensum.size();
      if (!size) return null;
      const now = Date.now(), end = W.dayEnd(now), focus = kanjiFocus(), cands = [], recs = [], twin = App.twins().of;
      W.eachDue(S.srs, S.items, focus, end, (s, kind) => cands.push({ key: s.id, kind, s }));
      const day0 = W.dayStart(now);
      S.srs.forEach((s) => {
        if (!(s.last >= day0) || twin.has(W.isId(s.id) ? W.itemId(s.id) : s.id)) return;
        const id = W.isId(s.id) ? W.itemId(s.id) : s.id, it = S.items.get(id);
        if (!it && !id.startsWith('kana:')) return;
        recs.push({ s, kind: !W.isId(s.id) ? (it.type === 'grammar' ? 'gram' : 'read') : it && W.direct(it.type) ? 'active' : 'write' });
      });
      const done = PL.done(recs, now);
      const sel = PL.pick(cands, more ? { word: 0, write: 0, gram: 0 } : done, PL.limits(size), now);
      // Grenzen gelten je Grammatikpunkt; angezeigt werden die Karten, die daraus werden
      const gramCards = cands.reduce((n, c) => n + (c.kind === 'gram' && sel.keys.has(c.key) ? W.cardsOf(c.s, c.kind) : 0), 0);
      return Object.assign({ size, done, gramCards }, sel);
    },
    // Für heute geschafft, aber es wartet noch etwas (st = state())
    finished: (st) => !!st && !PL.sum(st.left) && !!PL.sum(st.rest),
    moreLink: (text = 'trotzdem weitermachen') => `<button type="button" class="pensum-more" data-pensum-more>${text}</button>`,
  };
  document.addEventListener('click', (e) => {
    if (!e.target.closest || !e.target.closest('[data-pensum-more]')) return;
    const h = '#/ueben/heute?auto=1&mehr=1';
    if (location.hash === h) App.render(); else location.hash = h;
  });
  // Was heute noch dran ist (Startseite, Menü): mit Tagespensum nur dessen Rest
  App.dueToday = () => { const st = App.pensum.state(); return st ? st.left.word + st.left.write + st.gramCards : App.dueCount(); };

  // Neues bremsen (write-logic.js): Tagesgrenze für alle neuen Karten zusammen + Stopp, wenn mehr Wiederholungen am Tag zusammenkämen als eingestellt
  const brakeAt = () => (S.settings.reviewBrake == null ? 80 : +S.settings.reviewBrake);
  // kind 'write' = Neue schreiben. Mit Tagespensum gilt dessen Größe statt der allgemeinen Höchstzahl, für Wörter und Zeichen getrennt.
  App.loadPerDay = () => W.load(S.srs, S.items, kanjiFocus());
  App.newBudget = (kind = 'word') => {
    const st = App.pensum.state(), now = Date.now(), per = S.settings.newPerDay;
    if (!st) { const max = brakeAt(); return W.newBudget(S.srs, now, per, App.dueCount(), max, max > 0 ? App.loadPerDay() : 0); }
    const max = PL.limits(st.size)[kind], today = st.done[kind] + st.left[kind] + st.rest[kind];
    const b = W.newBudget(S.srs, now, per, today, max, W.load(S.srs, S.items, kanjiFocus(), (k) => PL.group(k) === kind));
    return Object.assign(b, { pensum: max, left: Math.max(0, Math.min(b.left, max - today)) });
  };
  App.newLeft = (kind) => App.newBudget(kind).left;
  // Kurzer Hinweis, warum gerade nichts Neues kommt (leer, wenn Neues geht oder ohnehin nichts wartet)
  App.newHint = (waiting, kind) => {
    const b = App.newBudget(kind);
    if (!waiting || b.left) return '';
    if (b.pensum && b.used < b.perDay) return `🌱 Dein Tagespensum (${b.pensum} ${kind === 'write' ? 'Zeichen' : 'Wörter'}) ist mit Wiederholungen voll. Neues gibt es wieder, sobald darin Platz ist.`;
    if (b.braked === 'due') return `🌱 Erst aufholen: ${App.dueCount()} Wiederholungen sind offen. Neues gibt es wieder, sobald es weniger als ${brakeAt()} sind.`;
    if (b.braked) return `🌱 Du lernst gerade viel Frisches, das sind etwa ${Math.round(App.loadPerDay())} Wiederholungen am Tag. Neues gibt es wieder unter ${brakeAt()} (Einstellungen › Lernen).`;
    // Das Budget ist voll: sagen, womit – beim Einstufen Vorgemerktes war heute vielleicht noch gar nicht dran
    const now = Date.now(), n = W.newInfo(S.srs, now, b.perDay), from = W.dayName(n.next, now);
    const find = n.open ? ' Du findest sie in „Jetzt wiederholen“.' : '';
    if (n.check && n.check >= b.used) return `🌱 Heute ${n.check === 1 ? `${n.open ? 'kommt' : 'kam'} 1 neue Karte` : `${n.open ? 'kommen' : 'kamen'} ${n.check} neue Karten`} dran, die du beim Einstufen auf „Lernen“ gesetzt hast.${find} Platz für weitere neue ist ab ${from}.`;
    return `🌱 Heute sind schon ${b.used} neue Karten dabei${n.check ? `, ${n.check} davon hast du beim Einstufen auf „Lernen“ gesetzt` : ''}. Platz für weitere neue ist ab ${from}.`;
  };
  const lessonNum = (it) => (it.lesson === '' || it.lesson == null || isNaN(+it.lesson)) ? null : +it.lesson;

  // ---------- Übersicht: Leiste „Extern üben“ (externe Seiten, brauchen Internet) ----------
  const VERB_SVG = `<svg viewBox="0 0 92 84" aria-hidden="true"><g transform="rotate(-5 46 42)">
    <rect x="8" y="12" width="40" height="26" rx="8" fill="#fff" stroke="#993C1D" stroke-width="2"/>
    <text x="28" y="31" text-anchor="middle" font-size="15" fill="#993C1D" style="font-family:var(--font-kanji)">聞く</text>
    <path d="M40 44q8 2 10 10" fill="none" stroke="#993C1D" stroke-width="2" stroke-linecap="round"/><path d="M46 53l4 2 2-5" fill="none" stroke="#993C1D" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>
    <rect x="36" y="48" width="48" height="26" rx="8" fill="#F0997B" stroke="#993C1D" stroke-width="2"/>
    <text x="60" y="67" text-anchor="middle" font-size="15" fill="#fff" style="font-family:var(--font-kanji)">聞いて</text></g>
    <circle cx="78" cy="16" r="3" fill="#FAC775"/><circle cx="10" cy="68" r="2.5" fill="#85B7EB"/></svg>`;
  const VOCAB_SVG = `<svg viewBox="0 0 92 84" aria-hidden="true">
    <rect x="22" y="16" width="52" height="56" rx="9" fill="#CECBF6" stroke="#534AB7" stroke-width="2" transform="rotate(-10 48 44)"/>
    <rect x="22" y="16" width="52" height="56" rx="9" fill="#AFA9EC" stroke="#534AB7" stroke-width="2" transform="rotate(-2 48 44)"/>
    <g transform="rotate(6 48 44)"><rect x="22" y="16" width="52" height="56" rx="9" fill="#fff" stroke="#534AB7" stroke-width="2"/>
    <text x="48" y="48" text-anchor="middle" font-size="20" fill="#534AB7" style="font-family:var(--font-kanji)">単語</text>
    <path d="M34 58h28" stroke="#CECBF6" stroke-width="3" stroke-linecap="round"/></g>
    <circle cx="10" cy="18" r="3" fill="#ED93B1"/><circle cx="84" cy="70" r="2.5" fill="#FAC775"/></svg>`;
  // Die beiden Kacheln lassen sich auch auf die Startseite holen (Leiste „Heute lesen und hören“)
  App.externTile = {
    verb: () => App.readTile('verb', 'https://ocamejp.com/Web-App/Verbformen/GENKI_ALL/index.html', VERB_SVG, '動詞の活用', 'Verbformen (Genki)', 'Alle Genki-Verben nach Lektion: ない-, ます-, て-, た-Form und mehr zum Aufdecken. Auf Englisch.', 'Zum Verbformen-Trainer'),
    vocab: () => App.readTile('vocab', 'https://ocamejp.com/Web-App/genki-vokabeln/index.html', VOCAB_SVG, '単語', 'Genki-Vokabeln', 'Vokabeltrainer zu den Genki-Lektionen, Japanisch ⇔ Englisch.', 'Zum Vokabeltrainer'),
  };
  const externStrip = () => `<div class="section-title">Extern üben</div><div class="read-strip" style="margin-top:0">
      ${App.externTile.verb()}
      ${App.externTile.vocab()}</div>`;

  // =========================================================
  // Übersicht: oben die externen Trainer, dann die vier Hauptsachen, alles Weitere in aufklappbaren Zeilen
  // =========================================================
  // Welche Zeilen offen sind, merkt sich das Gerät (localStorage „pracOpen“)
  const openRows = () => (App.lsGet('pracOpen') || '').split(',').filter(Boolean);
  const countBadge = (n, txt) => (n ? `<span class="badge count">${n} ${txt}</span>` : '');
  const pracRow = (r, open) => !r.list.length ? '' : `<details class="prac-row ${r.cls}" data-prac="${r.key}" ${open.includes(r.key) ? 'open' : ''}>
      <summary><span class="k" lang="ja">${r.k}</span><b>${r.title}</b><span class="muted prac-names">${r.list.map((x) => App.esc(x.name)).join(' · ')}</span>${r.badge || ''}<span class="prac-chev">${icon('chevD')}</span></summary>
      <div class="prac-list">${r.list.map((x) => `<a class="prac-item ${x.cls}" href="${x.href}"><span class="k" lang="ja">${x.k}</span><span class="grow"><b>${App.esc(x.name)}</b><span class="muted">${x.d}</span></span>${x.badge || ''}</a>`).join('')}</div></details>`;
  App.route('/ueben', (view) => {
    const sec = App.SECTIONS.practice;
    const pst = App.pensum.state(), due = App.dueToday();
    const wDue = kanjiFocus() === 'read' ? 0 : App.writeQueue().due.length;
    const kanaDue = App.kanaQueue().due.length;
    const demons = App.kimon ? App.kimon.count() : 0;
    const exams = App.examLogic.STAGES.filter((s) => App.exam.status(s.key).state === 'open').length;
    const rows = [
      { key: 'kanji', cls: 'sec-kanji', k: '書', title: 'Kanji und Schreiben', badge: countBadge(wDue + kanaDue, 'zu schreiben'), list: [
        { name: 'Kanji schreiben', cls: 'sec-kanji', href: '#/ueben/kanji', k: '書', d: 'Bedeutung sehen, Kanji mit dem Stift schreiben. Hier holst du dir auch neue dazu.', badge: countBadge(wDue, 'zu schreiben') },
        { name: 'Kanji-Quiz', cls: 'sec-kanji', href: '#/ueben/quiz', k: '問', d: 'Bedeutung, Lesung oder das richtige Kanji antippen. Freies Üben, dein Lernstand bleibt.' },
        { name: 'Kanji-Sudoku', cls: 'sec-kanji', href: '#/ueben/sudoku', k: '数', d: 'Neun Kanji, die sich ähnlich sehen: erst lernen, dann damit ein Sudoku lösen.' },
        { name: 'Kana schreiben', cls: 'sec-kanji', href: '#/ueben/kana', k: 'あ', d: 'Hiragana und Katakana: Strichfolge ansehen, nachspuren, aus dem Kopf schreiben.', badge: countBadge(kanaDue, 'fällig') },
      ] },
      { key: 'books', cls: 'sec-grammar', k: '本', title: 'Workbooks', list: (App.workbooks || []).filter((w) => w.dir()).map((w) => (
        { name: w.B.name, cls: w.B.cls, href: '#' + w.B.route, k: w.B.jp, d: w.B.kanji ? 'Kanji Look and Learn: Seiten mit dem Stift bearbeiten, Lösungsheft bei Bedarf daneben.' : 'Arbeitsblätter mit dem Stift ausfüllen, Lösungsheft bei Bedarf daneben.' })) },
      { key: 'test', cls: 'sec-practice', k: '試', title: 'Testen', badge: countBadge(exams, 'bereit'), list: [
        { name: 'Prüfungen', cls: 'sec-practice', href: '#/pruefung', k: '試', d: 'Wie ein kleiner JLPT, je Lektion und Stufe – frei ab 85 % „kann ich“ (Grammatik zählt ab Lernschlange).', badge: countBadge(exams, 'bereit') },
        { name: 'Kimon 鬼門', cls: 'sec-practice kimon-card', href: '#/ueben/kimon', k: App.KIMON_ICON || '鬼', d: 'Das Dämonentor: deine hartnäckigsten Wörter ansehen und gezielt üben.', badge: countBadge(demons, demons === 1 ? 'Dämon' : 'Dämonen') },
      ] },
    ];
    const open = openRows();
    view.innerHTML = `<div class="${sec.cls}">${App.pageHead(sec, 'Wiederholen, Grammatik üben, schreiben – alles passend zu deinem Niveau und aus deinen eigenen Inhalten.', `<a class="btn" href="#/lernweg">${icon('map')} So läuft das Lernen</a>`)}
      ${externStrip()}<div class="section-title">In der App</div><div class="practice-home">
        <a class="mode-card sec-practice" href="#/ueben/heute${due ? '?auto=1' : ''}"><span class="k">復</span><h3>Jetzt wiederholen</h3><span class="muted">${pst ? `Dein Tagespensum: die ${pst.size} dringendsten Wörter, dazu Zeichen und Grammatik.` : 'Alles, was heute fällig ist, gemischt in einer Runde.'}</span>${due ? `<span class="badge count">${due} ${pst ? 'heute' : 'fällig'}</span>` : `<span class="badge">${App.pensum.finished(pst) ? 'für heute geschafft' : 'für heute alles wiederholt'}</span>`}</a>
        <a class="mode-card sec-practice" href="#/ueben/karten"><span class="k">札</span><h3>Karteikarten</h3><span class="muted">Nach Art, Lektion oder Quelle: wiederholen, Neues lernen oder frei üben.</span></a>
        <a class="mode-card sec-vocab" href="#/ueben/einstufen"><span class="k">確</span><h3>Einstufen</h3><span class="muted">Kenne ich das schon – oder kommt es in die Lernschlange?</span>${(() => { const n = App.vocabCounts().unchecked + App.vocabCounts(App.itemsOf('phrase')).unchecked + App.vocabCounts(App.itemsOf('kanji').filter((k) => k.char !== '々')).unchecked + W.activeCounts(App.itemsOf('vocab').concat(App.twinList(App.itemsOf('phrase'))), S.srs, App.needsCheck).unchecked; return n ? `<span class="badge">${n} ungeprüft</span>` : ''; })()}</a>
        <div class="mode-card sec-grammar"><span class="k">文</span><h3><a class="mode-main" href="#/ueben/grammatik">Grammatik üben</a></h3><span class="muted">Aufgaben zu deiner Grammatik: auswählen, umformen, selbst bilden.</span>
          <span class="mode-links"><a href="#/ueben/konjugieren">Konjugieren</a><a href="#/ueben/luecken">Lückensätze</a></span></div>
      </div>
      <div class="section-title">Weitere Übungen</div><div class="prac-rows">${rows.map((r) => pracRow(r, open)).join('')}</div></div>`;
    view.querySelectorAll('details[data-prac]').forEach((d) => d.addEventListener('toggle', () => {
      App.lsSet('pracOpen', openRows().filter((k) => k !== d.dataset.prac).concat(d.open ? d.dataset.prac : []).join(','));
    }));
  });

  // =========================================================
  // Karteikarten
  // =========================================================
  const cardFilter = (q) => {
    const type = q.type || 'vocab';
    let items = App.itemsOf(type);
    if (q.src) items = items.filter((i) => App.srcMatch(i, q.src));
    if (q.l) items = items.filter((i) => String(i.lesson) === q.l);
    if (q.g) items = items.filter((i) => i.group === q.g);
    if (q.star) items = items.filter((i) => i.star);
    if (q.mark) items = items.filter((i) => App.hasMark(i, q.mark));
    if (q.lvl) items = items.filter((i) => App.levelMatch(i, q.lvl));
    if (q.pos && type === 'vocab') items = items.filter((i) => App.posMatch(i, q.pos));
    if (type === 'kanji') items = items.filter((i) => i.char !== '々');
    return App.twinList(items); // Zwillings-Ausdruck: nur einmal lernen
  };
  // Lernrunde einer Auswahl: fällige Karten (älteste zuerst) oder neue Karten in Lernreihenfolge – nie beides in einer Runde. Auch für die Kacheln der Startseite.
  const newKind = (q) => (q.write ? 'write' : 'word');
  const newMax = (q) => Math.min(q.fresh.length, App.newLeft(newKind(q)));
  App.roundSize = (q) => W.round(q, App.newLeft(newKind(q))).length;
  // Neues kommt nur auf ausdrücklichen Klick: eigener Knopf vor der Runde und auf dem Abschlussbildschirm
  let nextRound = null;
  // Geparkte Kartenrunde (nur im Speicher): über „Eintrag öffnen“ verlassen, die Leiste oben führt zurück (main.js)
  let parked = null;
  App.parkedRound = () => parked;
  App.dropParked = () => { parked = null; };
  // Lernstand der Karte in ihrer Richtung; Konjugieren übt Formen und hängt nicht am „Kann ich“ des Worts
  const cardKnown = (e) => e.kind !== 'conj' && e.kind !== 'gram' && W.isKnown(S.srs.get(e.kind === 'read' ? e.it.id : W.id(e.it.id)));
  // Auf der Seite der geparkten Runde: Herkunft wiederherstellen und den Stand zum Fortsetzen liefern
  const unseen = (list) => list.filter((e) => !e.rep).length; // noch nicht dran gewesene Karten (für die Zählung beim Fortsetzen)
  const takeParked = () => {
    if (App.choosing || !P.same(parked, location.hash)) return null;
    const p = parked, r = P.revive(p, (id) => App.item(id) || App.kanaLogic.item(id), cardKnown); // Kana stehen nicht in der Sammlung
    parked = null;
    nextRound = null;
    App.setOrigin(p.origin);
    return r.entries.length ? Object.assign(r, { opts: p.opts, run: p.run || 0, gram: p.gram, cnt: p.cnt && RC.drop(p.cnt, unseen(p.entries) - unseen(r.entries)) }, r.open ? { suggest: p.suggest, picked: p.picked } : {}) : null;
  };
  const resumeCards = (view, r) => { view.querySelector('[data-setup]').hidden = true; runCards(view.querySelector('[data-stage]'), r.entries, r.opts, r); };
  // write = Kanji schreiben: dort heißt es überall „Neue schreiben“
  const roundStart = (q, dueLabel, write = false) => `<button class="btn ${q.due.length || !newMax(q) ? 'btn-primary' : ''}" data-round="due" ${q.due.length ? '' : 'disabled'}>${icon('play')} ${dueLabel} (${q.due.length} fällig)</button>
          <button class="btn ${q.due.length || !newMax(q) ? '' : 'btn-primary'}" data-round="new" ${newMax(q) ? '' : 'disabled'}>${icon('plus')} ${write ? 'Neue schreiben' : 'Neue lernen'} (${newMax(q)} neu)</button>${App.newHint(q.fresh.length, newKind(q)) ? `<div class="small muted" data-new-hint style="flex-basis:100%">${App.newHint(q.fresh.length, newKind(q))}</div>` : ''}`;
  // Startknöpfe in zwei beschrifteten Gruppen: was für den Lernstand zählt und was nur Üben ist
  const goGroups = (count, free) => `<div class="go-grps">${[['Zählt für deinen Lernstand', count], ['Nur üben, ändert nichts', free]].filter(([, h]) => h).map(([l, h]) => `<div class="go-grp" role="group" aria-label="${l}"><span class="go-lbl">${l}</span><div class="row">${h}</div></div>`).join('')}</div>`;
  const roundEnd = (q, write = false) => `${q.due.length ? `<button class="btn btn-primary" data-round="due">${icon('play')} Weiter wiederholen (${q.due.length})</button>` : ''}${newMax(q) ? `<button class="btn ${q.due.length ? '' : 'btn-primary'}" data-round="new">${icon('plus')} Jetzt ${newMax(q)} neue ${write ? 'schreiben' : 'lernen'}</button>` : App.newHint(q.fresh.length, newKind(q)) ? `<div class="small muted" data-new-hint>${App.newHint(q.fresh.length, newKind(q))}</div>` : ''}`;
  const bindRoundEnd = (stage) => stage.querySelectorAll('[data-round]').forEach((b) => (b.onclick = () => { nextRound = b.dataset.round; App.render(); }));
  // Knöpfe der Auswahl verdrahten; Direktstart (Startseite) oder Wunsch vom Abschlussbildschirm löst gleich aus
  // auto: 'due' | 'new' = genau diese Runde (ist dafür nichts da, startet nichts) · sonst wahr = Fälliges, ohne Fälliges Neues
  const bindRoundStart = (view, q, auto, run) => {
    const kind = nextRound || (['due', 'new'].includes(auto) ? auto : auto ? (q.due.length ? 'due' : 'new') : '');
    nextRound = null;
    view.querySelectorAll('[data-setup] [data-round]').forEach((b) => (b.onclick = () => run(W.round(q, App.newLeft(newKind(q)), b.dataset.round))));
    const b = kind && view.querySelector(`[data-setup] [data-round="${kind}"]`);
    if (b && !b.disabled) b.click();
  };
  // Kanji schreiben: so viele Kanji sind noch nicht frei – Knopf zum Einstufen (Lesen)
  const lockedHint = (n) => `<div class="row between karten-hint"><span>${n} Kanji ${n === 1 ? 'kommt' : 'kommen'} erst dran, wenn du ${n === 1 ? 'es' : 'sie'} lesen kannst: „Kann ich“ oder einmal auf der Karte gewusst.</span><a class="btn btn-sm" href="#/ueben/einstufen?type=kanji">${icon('check')} Lesen einstufen</a></div>`;
  const learnOrder = (a, b) => (lessonNum(a) ?? 99) - (lessonNum(b) ?? 99) || App.ord(a) - App.ord(b);
  // Kanji schreiben hat einen eigenen Lernstand: fällig nach dem Schreib-Plan, neu = freigeschaltet, geschrieben noch nie.
  // Reihenfolge der neuen: Genki → N5 → WaniKani → Rest (WK.compare).
  const WK = App.wkLogic;
  const wkCtx = () => ({ state: App.wk.state, wkLevels: S.settings.wkLevels || [], isN5: (it) => App.levelMatch(it, 'N5') });
  const readUnlocked = (it) => W.unlocked(S.srs, it.id);
  // Warum ein Kanji noch nicht zum Schreiben drankommt ('' = es kommt dran) – für die Kanji-Seite
  App.writeWhy = (it) => {
    const wi = App.wk.info(it.char);
    if (WK.unlocked(it, wkCtx(), readUnlocked)) return '';
    return 'kommt dran, sobald du es lesen kannst' + (wi && wi.on ? ` oder sobald es bei WaniKani Master ist (jetzt: ${wi.name})` : '');
  };
  App.writeQueue = (q = {}) => {
    const ctx = wkCtx();
    const items = cardFilter(Object.assign({}, q, { type: 'kanji' })).sort(WK.compare(ctx, learnOrder));
    const unlocked = (i) => WK.unlocked(i, ctx, readUnlocked);
    return Object.assign({ items, unlocked, write: true }, W.queue(items, S.srs, W.dayEnd(Date.now()), unlocked));
  };
  // Vokabeln und Ausdrücke aktiv (Deutsch → Japanisch) haben ebenfalls einen eigenen Lernstand: neu ist, was lesbar, aber noch nicht in der Aktiv-Lernschlange ist
  App.activeQueue = (q = {}) => {
    const items = cardFilter(Object.assign({}, q, { type: q.type === 'phrase' ? 'phrase' : 'vocab' })).sort(learnOrder);
    return Object.assign({ items }, W.activeQueue(items, S.srs, W.dayEnd(Date.now()), App.needsCheck));
  };
  App.activeStatus = (it) => W.activeStatus(S.srs, it, App.needsCheck);
  App.activeOpen = (it) => W.activeOpen(S.srs, it, App.needsCheck); // zum Einstufen Deutsch → Japanisch offen
  const cardDir = (q) => q.dir || 'jp';
  App.cardQueue = (q = {}) => {
    const type = q.type || 'vocab';
    if (type === 'kanji' && cardDir(q) === 'de') return App.writeQueue(q);
    if (W.direct(type) && cardDir(q) === 'de') return App.activeQueue(Object.assign({}, q, { type }));
    const items = cardFilter(q);
    // Grammatik hat eine eigene Lernschlange (App.grammarSrs): sie läuft über „Jetzt wiederholen“, nicht über Karteikarten-Runden – hier nur frei üben
    if (type === 'grammar') return { items, due: [], fresh: [] };
    const now = W.dayEnd(Date.now()); // fällig gilt für den ganzen Tag
    const due = W.readDue(items, S.srs, now);
    // Neu ist, was noch nicht in der Lernschlange ist – „neue lernen“ holt Ungeprüftes auch ohne Einstufen, Lektion für Lektion.
    const fresh = items.filter((i) => { const s = S.srs.get(i.id), st = App.vocabStatus(i.id); return !W.inQueue(s) && (st === 'learn' || st === 'unchecked'); })
      .sort(learnOrder);
    return { items, due, fresh };
  };
  // Karteikarten › „Alles“: Vokabeln, Kanji, Ausdrücke und Grammatik der Auswahl zusammen, in einer Richtung (jp = lesen · de = auf Japanisch antworten, Kanji mit dem Stift).
  // Der Kanji-Schwerpunkt aus den Einstellungen gilt wie bei „Jetzt wiederholen“. Wortart und Gruppe passen nur zu einer Art und zählen hier nicht.
  // Alle Listen enthalten Einträge { it, kind, dir | pad }; Grammatik steht mit ihren 1–2 Aufgaben je Punkt drin, damit die Zahlen stimmen; beim Start werden die Aufgaben frisch gewählt (allEntries).
  const ALL_TYPES = ['vocab', 'kanji', 'phrase', 'grammar'];
  const allQueue = (q) => {
    const de = cardDir(q) === 'de', focus = kanjiFocus();
    const parts = ALL_TYPES.filter((t) => t !== 'kanji' || focus !== (de ? 'read' : 'write')).map((type) => {
      const tq = Object.assign({}, q, { type, dir: de ? 'de' : 'jp', pos: '', g: '' });
      if (type === 'grammar') {
        const items = cardFilter(tq), ids = new Set(items.map((i) => i.id));
        const own = (list) => App.grammarEntries(list.filter((i) => ids.has(i.id)));
        return { type, items: items.map((it) => ({ it, kind: 'read', dir: tq.dir })), due: own(App.grammarDue()), fresh: [], learning: own(App.grammarLearning()) };
      }
      const kind = !de ? 'read' : type === 'kanji' ? 'write' : 'active';
      const wrap = (list) => list.map((it) => (kind === 'write' ? { it, kind, pad: true } : { it, kind, dir: tq.dir }));
      const cq = App.cardQueue(tq), items = cq.items;
      return { type, items: wrap(items), due: wrap(cq.due), fresh: wrap(cq.fresh), learning: wrap(W.learning(items, S.srs, kind)) };
    });
    const join = (k) => parts.flatMap((p) => p[k]);
    return { parts, items: join('items'), due: join('due'), learning: join('learning'), fresh: W.mixFresh(parts.map((p) => p.fresh), (it) => lessonNum(it) ?? 99) };
  };
  const allEntries = (list) => W.mixRound(list.filter((e) => e.kind !== 'gram').concat(App.grammarEntries(Array.from(new Set(list.filter((e) => e.kind === 'gram').map((e) => e.it))))), App.shuffle);
  // „Jetzt wiederholen“ (Startseite): alles, was heute fällig ist, in einer gemischten Runde – Lesen, Aktiv, Ausdrücke, Kanji schreiben und Grammatik (eigene Lernschlange).
  // Der Kanji-Schwerpunkt aus den Einstellungen blendet wie überall die jeweils andere Seite aus. Neues kommt hier nie dazu.
  // pick(queue, kind): welche Einträge einer Art in die Runde kommen
  const mixParts = (pick) => {
    const focus = kanjiFocus();
    // make(list): eigene Einträge (Grammatik: 1–2 Aufgaben je Punkt) – n zählt immer die Karten, die in der Runde kommen
    const part = (label, one, kind, q, extra, make) => { const list = pick(q, kind), entries = make ? make(list) : list.map((it) => Object.assign({ it, kind }, extra)); return { label, one, kind, n: entries.length, entries }; };
    return [
      part('Vokabeln', 'Vokabel', 'read', App.cardQueue({ dir: 'jp' }), { dir: 'jp' }),
      part('Vokabeln aktiv', 'Vokabel aktiv', 'active', App.activeQueue(), { dir: 'de' }),
      focus === 'write' ? null : part('Kanji', 'Kanji', 'read', App.cardQueue({ type: 'kanji', dir: 'jp' }), { dir: 'jp' }),
      focus === 'read' ? null : part('Kanji schreiben', 'Kanji schreiben', 'write', App.writeQueue(), { pad: true }),
      App.kanaQueue ? part('Kana schreiben', 'Kana schreiben', 'write', App.kanaQueue(), { pad: true }) : null, // js/kana.js
      part('Ausdrücke', 'Ausdruck', 'read', App.cardQueue({ type: 'phrase', dir: 'jp' }), { dir: 'jp' }),
      part('Ausdrücke aktiv', 'Ausdruck aktiv', 'active', App.activeQueue({ type: 'phrase' }), { dir: 'de' }),
      // Grammatik-Lernschlange (js/grammar-card.js): heute fällige Punkte · zum freien Üben alles in der Lernschlange
      App.grammarDue ? part('Grammatik', 'Grammatik', 'gram', { due: App.grammarDue(), items: App.grammarLearning() }, null, App.grammarEntries) : null,
    ].filter((x) => x && x.n);
  };
  // only = eine Art (z. B. 'gram': Chip „文 Grammatik N“ auf der Startseite → #/ueben/heute?only=grammar)
  // Mit Tagespensum nur dessen Auswahl; more = nächste Portion (App.pensum). App.dueParts = immer alles Fällige
  App.dueParts = () => mixParts((q) => q.due);
  App.todayParts = (only, more, st = App.pensum.state(more)) => mixParts((q, kind) => (st ? q.due.filter((it) => st.keys.has(kind === 'active' || kind === 'write' ? W.id(it.id) : it.id)) : q.due)).filter((x) => !only || x.kind === only);
  App.todayQueue = (only, more) => W.mixRound(App.todayParts(only, more).flatMap((x) => x.entries), App.shuffle);
  // „Meine Lernschlange üben“: alles, was im Wiederholungsplan steckt – dieselben Arten wie „Jetzt wiederholen“, nur ohne „heute fällig“.
  // Frei geübt: Lernstand und Termine bleiben, wie sie sind.
  App.learningParts = () => mixParts((q, kind) => kind === 'gram' ? q.items : W.learning(q.items, S.srs, kind));
  App.learningQueue = () => W.mixRound(App.learningParts().flatMap((x) => x.entries), App.shuffle);
  const learningSum = (parts) => parts.map((x) => `${x.n} ${x.n === 1 ? x.one : x.label}`).join(' · ');
  // In Häppchen: eine gemischte Reihenfolge, Runde für Runde, bis alles einmal dran war. Größe wählbar (0 = alles in einer Runde).
  const CHUNKS = [10, 20, 30, 50, 0];
  // Kleine Flaggen für die Kartenrichtung (als SVG – Flaggen-Emojis zeigt Windows nur als Buchstaben); auch fürs Einstufen
  const FLAG = App.FLAG = {
    jp: '<svg class="flag" viewBox="0 0 30 20" aria-hidden="true"><rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/></svg>',
    de: '<svg class="flag" viewBox="0 0 5 3" aria-hidden="true"><rect width="5" height="1" fill="#000"/><rect y="1" width="5" height="1" fill="#dd0000"/><rect y="2" width="5" height="1" fill="#ffce00"/></svg>',
  };
  const chunkSize = () => { const v = App.lsGet('learnChunk'); return v !== null && CHUNKS.includes(+v) ? +v : 20; };
  const chunkSelect = () => `<label class="small muted row" style="gap:6px">pro Runde <select class="input" data-chunk>${CHUNKS.map((n) => `<option value="${n}" ${n === chunkSize() ? 'selected' : ''}>${n || 'alle'}</option>`).join('')}</select></label>`;
  const bindChunk = (view) => { const sel = view.querySelector('[data-chunk]'); if (sel) sel.onchange = () => App.lsSet('learnChunk', sel.value); };
  const runLearning = (view, entries, opts) => {
    const stage = view.querySelector('[data-stage]');
    const go = () => {
      App.startRound(view);
      runCards(stage, entries.splice(0, chunkSize() || entries.length), Object.assign({}, opts, { cram: true, left: () => entries.length, nextChunk: go }));
    };
    go();
  };
  // Kartenrunde für andere Seiten (Konjugieren): opts.onGrade(ent, g) nach jeder Bewertung, opts.endHtml() im Abschlussbild
  App.cards = { run: (...a) => runCards(...a), takeParked: () => takeParked(), chunkSize, chunkSelect, bindChunk };
  const learningBtn = (n) => `<button class="btn" data-learning ${n ? '' : 'disabled'} title="Alles, was du gerade lernst – auch was heute nicht fällig ist. Dein Lernstand bleibt, wie er ist">${icon('practice')} Meine Lernschlange üben (${n})</button>`;
  // Was morgen dazukommt: fällig bis morgen Abend, abzüglich dessen, was heute schon dran ist
  App.dueTomorrow = () => { const end = W.dayEnd(Date.now()); return W.dueCount(S.srs, S.items, kanjiFocus(), end + 864e5) - W.dueCount(S.srs, S.items, kanjiFocus(), end); };
  // Prognose (Startseite): je Tag ein Balken mit dem, was neu fällig wird, rechts die Summe bis dahin – wie bei WaniKani
  App.forecastModal = () => {
    const days = W.forecast(S.srs, S.items, kanjiFocus(), Date.now()), max = Math.max(1, ...days);
    const wd = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'], today = new Date();
    let sum = App.dueCount();
    const rows = days.map((n, i) => {
      const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + i + 1);
      sum += n;
      return `<div class="fc-row"><span class="fc-day">${i ? `${wd[d.getDay()]} ${d.getDate()}.` : 'Morgen'}</span>
        <span class="fc-bar"><i style="width:${n ? Math.max(3, Math.round((n / max) * 100)) : 0}%"></i></span>
        <b class="fc-n">${n ? `+${n}` : '–'}</b><span class="fc-sum">${sum}</span></div>`;
    }).join('');
    App.modal({
      title: 'Die nächsten 7 Tage', foot: false, cls: 'forecast',
      body: `<div class="fc-row fc-head small muted"><span></span><span></span><span>neu</span><span>gesamt</span></div>${rows}
        <p class="small muted" style="margin-top:14px">„Gesamt“ = alles, was bis dahin fällig ist, wenn du nichts wiederholst. Was du wiederholst, wird neu eingeplant – die Zahlen ändern sich also mit.${App.pensum.size() ? ` Mit deinem Tagespensum kommen davon höchstens ${App.pensum.size()} Wörter am Tag dran, dazu Zeichen und Grammatik.` : ''}</p>`,
    });
  };
  App.route('/ueben/heute', (view, p, q) => {
    const sec = App.SECTIONS.practice;
    const resume = takeParked();
    const only = q.only === 'grammar' ? 'gram' : null; // nur Grammatik (Chip auf der Startseite)
    const more = !!q.mehr && !!App.pensum.size(), pst = App.pensum.state();
    const parts = App.todayParts(only, more), n = parts.reduce((a, x) => a + x.n, 0), tomorrow = only || pst ? 0 : App.dueTomorrow();
    const lParts = App.learningParts().filter((x) => !only || x.kind === only), ln = lParts.reduce((a, x) => a + x.n, 0);
    // Kopfzeile „Heute ist … dran“ – am Rundenende neu berechnet, sonst stünde dort noch der Stand von vorher
    const dueHead = (ps) => { const k = ps.reduce((a, x) => a + x.n, 0); return k ? `Heute ${k === 1 ? 'ist 1 Karte' : `sind ${k} Karten`} dran: ${ps.map((x) => `${x.n} ${x.n === 1 ? x.one : x.label}`).join(' · ')}` : App.pensum.finished(App.pensum.state()) ? 'Für heute geschafft!' : 'Für heute ist alles wiederholt.'; };
    const title = q.lernen && ln ? 'Meine Lernschlange üben' : only ? 'Grammatik wiederholen' : 'Jetzt wiederholen';
    view.innerHTML = `<div class="${sec.cls}"><div class="crumbs">${App.backCrumb()} › ${App.selfCrumb(title)}</div>
      <div class="page-head"><div class="titles"><h1>${title} <span class="jp-title">復習</span></h1><p data-head>${q.lernen && ln ? `Alles, was du gerade lernst, gemischt – ${learningSum(lParts)}. Ändert nichts an Lernstand und Terminen.` : dueHead(parts)}</p></div></div>
      <div class="card" data-setup><div class="row between"><div class="small muted">${n ? (pst && PL.sum(pst.rest) ? `Das Dringendste zuerst, gemischt in einer Runde. ${PL.restText(pst.rest)}.` : 'Alles gemischt in einer Runde.') : App.pensum.finished(pst) ? `お疲れ様！ ${PL.restText(pst.rest)} · ${App.pensum.moreLink()}` : 'お疲れ様！'}${tomorrow ? ` Morgen ${tomorrow === 1 ? 'kommt 1 Karte' : `kommen ${tomorrow} Karten`} dazu.` : ''}</div>
        <div class="row">${n ? `<button class="btn btn-primary" data-round="due">${icon('shuffle')} Jetzt wiederholen (${n})</button>` : `<a class="btn" href="#/">Zur Startseite</a><a class="btn" href="#/ueben/karten">${icon('practice')} Karteikarten</a>`}${learningBtn(ln)}${ln ? chunkSelect() : ''}</div></div>
        ${ln ? `<div class="small muted" style="margin-top:8px">Meine Lernschlange üben: alles, was du gerade lernst, gemischt – ${learningSum(lParts)}. Ändert nichts an Lernstand und Terminen.</div>` : ''}</div>
      <div data-stage></div></div>`;
    if (resume) return resumeCards(view, resume);
    const go = view.querySelector('[data-round]');
    const auto = nextRound || q.auto;
    nextRound = null;
    view.querySelector('[data-learning]').onclick = () => runLearning(view, only ? W.mixRound(lParts.flatMap((x) => x.entries), App.shuffle) : App.learningQueue(), {});
    bindChunk(view);
    // Schnellaktion „Lernschlange üben“ (Startseite): gleich alles gemischt starten
    if (q.lernen && ln) return view.querySelector('[data-learning]').click();
    if (!go) return;
    go.onclick = () => { App.startRound(view); runCards(view.querySelector('[data-stage]'), App.todayQueue(only, more), { more: () => ({ due: App.todayQueue(only), fresh: [] }), onEnd: () => { const h = view.querySelector('[data-head]'); if (h) h.textContent = dueHead(App.todayParts(only)); } }); };
    if (auto) go.click();
  });
  App.route('/ueben/karten', (view, p, q) => {
    // Kanji schreiben hat eine eigene Seite – alte Links und Lesezeichen führen dorthin, mit derselben Auswahl
    const writeHref = '#/ueben/kanji' + ((s) => (s ? '?' + s : ''))(new URLSearchParams(['src', 'l', 'lvl', 'mark', 'star', 'round', 'auto'].filter((k) => q[k]).map((k) => [k, q[k]])).toString());
    if (q.type === 'kanji' && q.dir === 'de') { history.replaceState(history.state, '', writeHref); return App.render(); }
    const sec = App.SECTIONS.practice;
    const resume = takeParked();
    const type = q.type || 'vocab';
    const isAll = type === 'all'; // alle Arten gemischt: items, due … sind hier Einträge { it, kind, … }
    const queueOf = () => (isAll ? allQueue(q) : App.cardQueue(q));
    const cq = queueOf(), { items, due, fresh } = cq;
    const dir = cardDir(q);
    const active = W.direct(type) && dir === 'de';
    const isG = type === 'grammar'; // Grammatik: nur frei üben
    const unchecked = isG || isAll ? 0 : active ? items.filter(App.activeOpen).length : items.filter((i) => i.char !== '々' && App.vocabStatus(i.id) === 'unchecked').length;
    const allOfType = isAll ? ALL_TYPES.flatMap(App.itemsOf) : App.itemsOf(type);
    const groups = type === 'phrase' ? Array.from(new Set(allOfType.map((x) => x.group))) : [];
    // Lernstand fürs freie Üben (q.st = 'unchecked|learn|known', leer = alle). Deutsch → Japanisch hat einen eigenen Lernstand.
    const stOf = (x) => {
      const i = isAll ? x.it : x, kind = isAll ? x.kind : active ? 'active' : 'read';
      const s = kind === 'write' ? W.status(S.srs, i.id) : kind === 'active' ? App.activeStatus(i) : App.vocabStatus(i.id);
      return s === 'new' || s === 'locked' ? 'unchecked' : s;
    };
    const stKeys = ['unchecked', 'learn', 'known'];
    const stOn = App.qList(q.st).filter((k) => stKeys.includes(k));
    const stN = {};
    items.forEach((i) => { const k = stOf(i); stN[k] = (stN[k] || 0) + 1; });
    const free = stOn.length ? items.filter((i) => stOn.includes(stOf(i))) : items;
    // Abkürzung „Lernschlange üben“: was du aus der Auswahl oben gerade lernst, auch wenn heute nichts fällig ist
    const learning = isAll ? cq.learning : isG ? [] : W.learning(items, S.srs, active ? 'active' : 'read');
    const learningBtn = `<button class="btn" data-learning ${learning.length ? '' : 'disabled'} title="Alles aus der Auswahl, was du gerade lernst – auch was heute nicht fällig ist. Dein Lernstand bleibt, wie er ist">${icon('practice')} Lernschlange üben (${learning.length})</button>`;
    const stLabel = (k) => App.statusInfo({ type }, k).label;
    const stChip = (k) => {
      const cur = stOn.length ? stOn : stKeys, on = cur.includes(k);
      const next = on ? cur.filter((x) => x !== k) : cur.concat(k);
      const val = !next.length ? cur.join('|') : next.length === stKeys.length ? '' : stKeys.filter((x) => next.includes(x)).join('|');
      return `<button class="chip ${on ? 'on' : ''}" data-q-st="${val}">${esc(stLabel(k))} <span class="small">${stN[k] || 0}</span></button>`;
    };
    // „Alles“: was heute fällig ist, nach Art · ungeprüft je Art mit eigenem Weg zum Einstufen (Grammatik wird nicht eingestuft)
    const NAMES = { vocab: ['Vokabel', 'Vokabeln'], kanji: ['Kanji', 'Kanji'], phrase: ['Ausdruck', 'Ausdrücke'], grammar: ['Grammatik', 'Grammatik'] };
    const dueLine = isAll && due.length ? `Fällig: ${cq.parts.filter((x) => x.due.length).map((x) => `${x.due.length} ${NAMES[x.type][x.due.length === 1 ? 0 : 1]}`).join(' · ')}. ` : '';
    const einLink = (t, act) => `#/ueben/einstufen?${new URLSearchParams(Object.fromEntries(Object.entries({ type: t === 'vocab' ? '' : t, dir: act ? 'de' : '', src: q.src, l: q.l, lvl: q.lvl, pos: type === 'vocab' ? q.pos : '', g: type === 'phrase' ? q.g : '' }).filter(([, v]) => v)))}`;
    const allOpen = isAll ? cq.parts.filter((x) => x.type !== 'grammar').map((x) => {
      const act = x.type !== 'kanji' && dir === 'de';
      return { type: x.type, act, n: x.items.filter(({ it }) => (act ? App.activeOpen(it) : App.vocabStatus(it.id) === 'unchecked')).length };
    }).filter((x) => x.n) : [];
    view.innerHTML = `<div class="${sec.cls}"><div class="crumbs">${App.backCrumb()} › ${App.selfCrumb('Karteikarten')}</div>
      <div class="page-head"><div class="titles"><h1>Karteikarten <span class="jp-title">札</span></h1><p>${isG ? 'Grammatik frei üben – abgefragt wird sie in „Jetzt wiederholen“.' : `${due.length} fällig · ${fresh.length} neu in dieser Auswahl`}</p></div></div>
      <div class="card" data-setup><div class="stack">
        <div class="row"><div class="seg">${[['all', 'Alles'], ['vocab', 'Vokabeln'], ['kanji', 'Kanji'], ['grammar', 'Grammatik'], ['phrase', 'Ausdrücke']].map(([k, l]) => `<button class="${type === k ? 'on' : ''}" ${k === 'kanji' && dir === 'de' ? 'data-to-kanji' : `data-q-type="${k === 'vocab' ? '' : k}"`}>${l}</button>`).join('')}</div>
          <div class="seg">${type === 'kanji' ? `<button class="on" title="Kanji → Bedeutung">Lesen</button><button data-to-write title="Bedeutung → Kanji: mit dem Stift auf der Seite „Kanji schreiben“">Schreiben ›</button>`
            : [['jp', `JP ${FLAG.jp} → DE ${FLAG.de}`, 'Japanisch → Deutsch'], ['de', `DE ${FLAG.de} → JP ${FLAG.jp}`, 'Deutsch → Japanisch']].map(([k, l, t]) => `<button class="${dir === k ? 'on' : ''}" data-q-dir="${k === 'jp' ? '' : k}" title="${t}">${l}</button>`).join('')}</div></div>
        <div class="row">${App.sourceSelect(allOfType, q.src)}${App.lessonSelect(allOfType.filter((i) => App.srcMatch(i, q.src)), q.l)}${App.levelSelect(q.lvl)}${type === 'vocab' ? App.posSelect(q.pos) : ''}
          ${groups.length ? `<select class="input" data-q-select="g"><option value="">Alle Gruppen</option>${groups.map((g) => `<option ${q.g === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}</div>
        <div class="row">${stKeys.map(stChip).join('')}<span class="karten-sep"></span>
          <button class="chip ${q.star ? 'on' : ''}" data-q-star="${q.star ? '' : '1'}">${icon('star')} Nur gemerkte</button></div>
        <div class="karten-go">${goGroups(isG ? '' : roundStart(cq, 'Wiederholen'), `${isG ? '' : learningBtn}
          <button class="btn ${isG ? 'btn-primary' : ''}" data-cram ${free.length ? '' : 'disabled'} title="Zählt nicht zur Lernschlange – dein Lernstand bleibt, wie er ist">${icon('shuffle')} Frei üben (${free.length})</button>${chunkSelect()}`)}</div>
        ${isG || dueLine ? `<div class="small muted">${isG ? 'In die Lernschlange kommt ein Grammatikpunkt auf seiner Seite: „Lernschlange“ antippen, dann ist er heute dran.' : dueLine}</div>` : ''}
        ${unchecked ? `<div class="row between karten-hint"><span>${unchecked} ${type === 'kanji' ? 'Kanji' : type === 'phrase' ? 'Ausdrücke' : 'Vokabeln'} sind ${active ? 'aktiv noch nicht eingestuft' : 'noch ungeprüft'}.</span>
          <a class="btn btn-sm" href="${einLink(type, active)}">${icon('check')} Einstufen</a></div>` : ''}
        ${allOpen.length ? `<div class="row between karten-hint"><span>${dir === 'de' ? 'Noch nicht eingestuft' : 'Noch ungeprüft'} – hier einstufen:</span>
          <div class="row">${allOpen.map((x) => `<a class="btn btn-sm" href="${einLink(x.type, x.act)}">${icon('check')} ${x.n} ${NAMES[x.type][x.n === 1 ? 0 : 1]}</a>`).join('')}</div></div>` : ''}</div></div>
      <div data-stage></div></div>`;
    if (resume) return resumeCards(view, resume);
    const stage = view.querySelector('[data-stage]');
    const start = (queue, cram) => { App.startRound(view); runCards(stage, queue, { type, dir, cram, active, more: queueOf }); };
    // Frei üben: die ganze Auswahl in Runden, so groß wie „pro Runde“, bis alles einmal dran war
    view.querySelector('[data-cram]').onclick = () => runLearning(view, isAll ? allEntries(free) : App.shuffle(free), { type, dir, active });
    const toWrite = view.querySelector('[data-to-write]'), toKanji = view.querySelector('[data-to-kanji]');
    if (toWrite) toWrite.onclick = () => App.go(writeHref);
    if (toKanji) toKanji.onclick = () => App.setQuery({ type: 'kanji', dir: '' }); // dort heißt die andere Richtung „Schreiben“ und hat ihre eigene Seite
    if (!isG) view.querySelector('[data-learning]').onclick = () => runLearning(view, isAll ? allEntries(learning) : App.shuffle(learning), { type, dir, active });
    bindChunk(view);
    bindRoundStart(view, cq, q.round || q.auto, (queue) => start(isAll && queue === cq.due ? allEntries(queue) : queue, false));
  });

  function cardFaces(it, dir) {
    if (it.type === 'grammar') {
      // Deutsche Seite: Teil des Titels nach „ – “ (z. B. „X ist Y“), sonst die Kurzbeschreibung
      const de = it.title.includes(' – ') ? it.title.split(' – ').slice(1).join(' – ') : (it.summary || it.title);
      const ex = it.examples && it.examples[0];
      const struct = (it.structure || []).length ? `<div class="structure" style="text-align:left;margin-top:10px">${it.structure.map((x) => `<div>${JP.ruby(x)}</div>`).join('')}</div>` : '';
      const exHtml = ex ? `<div style="margin-top:6px">${App.exampleHtml(ex)}</div>` : '';
      if (dir === 'de') return { front: `<div class="front de-front">${esc(de)}</div><div class="muted">Welche Grammatik ist das?</div>`, back: `<div class="ans jp" lang="ja">${JP.ruby(it.jp || '')}</div><div>${esc(it.title)}</div>${App.levelBadge(it)}${struct}${exHtml}`, speak: '' };
      return { front: `<div class="front" lang="ja">${JP.ruby(it.jp || '')}</div><div class="muted">Was bedeutet das, wie benutzt man es?</div>`, back: `<div class="ans">${esc(it.title)}</div><div class="muted">${esc(it.summary || '')}</div>${App.levelBadge(it)}${struct}${exHtml}`, speak: '' };
    }
    if (it.type === 'kanji') {
      if (dir === 'de') return { front: `<div class="front de-front">${App.meaningHtml(it, true)}</div><div class="muted">Wie schreibt man das Kanji?</div>`, back: `<div class="ans" style="font-family:var(--font-kanji);font-size:80px;font-weight:400">${esc(it.char)}</div><div lang="ja">${esc((it.on || []).join('、'))} · ${esc((it.kun || []).map(App.kanjiLogic.kunText).join('、'))}</div>`, speak: '' };
      return { front: `<div class="front kanji-front">${esc(it.char)}</div>`, back: `<div class="ans">${App.meaningHtml(it)}${App.levelBadge(it)}</div><div lang="ja" style="font-size:18px">On: ${esc((it.on || []).join('、') || '–')} · Kun: ${esc((it.kun || []).map(App.kanjiLogic.kunText).join('、') || '–')}</div>${(it.words || []).slice(0, 3).map((w) => `<div lang="ja">${JP.ruby(w.jp)} – ${App.meaningHtml(w)}</div>`).join('')}`, speak: '' };
    }
    if (dir === 'de' && it.pat) {
      const ex = it.examples && it.examples[0];
      return { front: `<div class="front de-front">${esc(it.pat.de)}</div><div class="muted">Mit Partikel antworten</div>`,
        back: `<div class="ans jp use-line" lang="ja">${JP.useRuby(it.pat.jp)}</div><div lang="ja">${JP.wordRuby(it)} – ${App.meaningHtml(it)}</div>${App.levelBadge(it)} ${App.verbClsBadge(it)}${ex ? `<div style="margin-top:6px">${App.exampleHtml(ex)}</div>` : ''}`,
        speak: it.pat.jp.split('|').join('') }; // mit Lesung, sonst rät die Stimme (物=ぶつ, 町中=まちなか)
    }
    if (dir === 'de' && it.slotLine) {
      return { front: `<div class="front de-front">${esc(it.de)}</div><div class="slot-line">${esc(it.slotLine)}</div>`,
        back: `<div class="ans jp" lang="ja">${JP.ruby(it.jp)}</div>${it.note ? `<div class="small muted">${esc(it.note)}</div>` : ''}`, speak: it.jp };
    }
    const jpHtml = it.type === 'vocab' ? JP.wordRuby(it) : JP.ruby(it.jp);
    const reading = it.type === 'vocab' ? it.kana : JP.kana(it.jp);
    const ex = it.examples && it.examples[0];
    const extra = (it.type === 'vocab' ? App.accentHtml(it) : '') + App.useHtml(it, true) + (ex ? `<div style="margin-top:6px">${App.exampleHtml(ex)}</div>` : '') + (it.note ? `<div class="small muted">${esc(it.note)}</div>` : '');
    const speakTxt = it.type === 'vocab' ? (it.kana || it.kanji) : it.jp;
    const badges = App.levelBadge(it) + (it.type === 'vocab' ? ' ' + App.verbClsBadge(it) : '');
    if (dir === 'de') return { front: `<div class="front de-front">${App.meaningHtml(it, true)}</div>`, back: `<div class="ans jp" lang="ja">${jpHtml}</div>${badges}${extra}`, speak: speakTxt };
    // Lesung auf der Rückseite nur, wenn sie vorne nicht schon vollständig steht (reine Kana oder Furigana über jedem Kanji)
    const askH = App.askHtml(it);
    const readShown = !/[㐀-鿿々]/.test(askH.replace(/<ruby>[\s\S]*?<\/ruby>/g, '').replace(/<[^>]+>/g, ''));
    return { front: `<div class="front" lang="ja">${askH}</div>`, back: `${readShown ? '' : `<div class="jp" lang="ja" style="font-size:20px;color:var(--muted)">${esc(reading)}</div>`}<div class="ans">${App.meaningHtml(it)}</div>${badges}${extra}`, speak: speakTxt };
  }
  // Deutsch → Japanisch: Ausdruck mit Platzhalter wechselt das Wort, Verben fragen (Einstellung) das Partikel-Muster ab
  const PC = App.patternCard;
  const cardShown = (it, ent) => {
    if (ent.dir !== 'de') return it;
    if (it.type === 'phrase') return PC.slotVariant(it);
    if (it.type === 'vocab' && S.settings.verbPattern) return PC.verbVariant(it);
    return it;
  };
  // Prüfen: beim Verb-Muster zählen das ganze Muster und das Muster ab der Partikel
  const shownForCheck = (it) => {
    if (!it.pat) return it;
    const [full, tail] = PC.patForms(it.pat);
    return { type: 'phrase', jp: '', also: [{ kanji: full[0], kana: full[1] }, { kanji: tail[0], kana: tail[1] }] };
  };
  const ivlLabel = (id, g, write) => {
    const s = S.srs.get(write ? W.id(id) : id) || { ivl: 0, ease: 2.5, reps: 0 };
    let d;
    if (g === 0) return '10 Min';
    if (s.reps === 0) d = g === 1 ? 0.5 : g === 2 ? 1 : 4;
    else if (s.reps === 1) d = g === 1 ? 2 : g === 2 ? 3 : 6;
    else d = s.ivl * (g === 1 ? 1.2 : g === 2 ? s.ease : s.ease * 1.3);
    if (d >= W.KNOWN_IVL) return KANN; // ab 2 Monaten gilt die Karte als „kann ich“ und kommt nicht mehr dran
    return d < 1 ? 'morgen' : d < 30 ? Math.round(d) + ' T' : Math.round(d / 30) + ' Mon';
  };
  const KANN = 'kann ich ✓';
  const againTxt = (id, g) => { const l = ivlLabel(id, g, true); return l === KANN ? l : 'wieder in ' + l; };
  // Freies Üben beim Schreiben: Falsches kommt in der Runde noch einmal, bei „Richtig“ steht der Termin, der ohnehin gilt
  const freeBtns = (id) => {
    const t = W.nextTxt(S.srs, id, Date.now());
    return `<button class="btn" style="background:var(--shu-soft)" data-r="0">✗ Falsch · kommt später noch einmal</button><button class="btn" style="background:var(--matcha-soft)" data-r="2"${t ? ' title="Freies Üben ändert diesen Termin nicht"' : ''}>✓ Richtig${t ? ' · ' + t : ''}</button>`;
  };
  // ---------- Antwort auf Japanisch (Deutsch → Japanisch): aus · mit dem Stift · getippt – pro Gerät gemerkt ----------
  const AL = App.answerLogic;
  // say = Antwort sprechen: die App hört zu und prüft, was die Spracherkennung verstanden hat (nur wo der Browser das kann)
  const AMODES = [['off', 'eyeOff', 'Nur umdrehen, nichts schreiben'], ['pen', 'pen', 'Antwort mit dem Stift schreiben'], ['key', 'keyboard', 'Antwort tippen'], ['say', 'mic', 'Antwort sprechen – die App hört zu']];
  const canSay = () => App.dictate.supported();
  const answerMode = () => { const m = App.lsGet('answerMode'); return AMODES.some(([k]) => k === m) && (m !== 'say' || canSay()) ? m : 'off'; };
  // Konjugieren mit „Schreiben“: immer ein Antwortfeld (Stift oder Tastatur, „aus“ gibt es dort nicht)
  const conjWrite = (ent) => ent.kind === 'conj' && ent.answer === 'write';
  const answerable = (ent) => !ent.pad && (conjWrite(ent) || (ent.kind !== 'conj' && ent.dir === 'de' && (ent.it.type === 'vocab' || ent.it.type === 'phrase')));
  const modeFor = (ent) => { const m = answerMode(); return conjWrite(ent) && m === 'off' ? 'pen' : m; };
  // Kanji schreiben: „Auflösen“ (danach Falsch/Richtig) in die Knopfspalte neben dem Schreibfeld – so bleibt alles ohne Scrollen erreichbar
  const padButtons = (stage) => {
    const col = stage.querySelector('[data-pad] .stack'), b = stage.querySelector('[data-btns]');
    if (!col || !b) return;
    b.className = 'stack pad-btns'; b.style.marginTop = '';
    col.insertBefore(b, col.querySelector('[data-p="tpl"]')); // vor „Vorlage“/„Vergleichen“, die erst nach dem Auflösen erscheinen
    // Aufgabe („Schreibe das Kanji: …“) links über das Lösungsfeld statt über die ganze Breite – spart auf Tablets die Höhe,
    // die sonst Auflösen/Bewerten unter den Bildschirmrand schiebt. Das Lösungsfeld selbst bleibt eigenes Element (animator ersetzt nur dessen Inhalt).
    const qs = stage.querySelector('.quiz-stage');
    if (qs && qs.firstElementChild && !qs.querySelector(':scope > .qs-side')) {
      const side = document.createElement('div');
      side.className = 'qs-side';
      let n;
      while ((n = qs.previousElementSibling)) side.prepend(n);
      side.append(qs.firstElementChild);
      qs.prepend(side);
      qs.style.marginTop = '0';
    }
  };
  App.writeKit = { padButtons, againTxt, freeBtns }; // auch für Kana schreiben (js/kana.js)
  // Lesungen der Kanji aus der Sammlung und dem Kanji-Index (wird beim ersten Antwortfeld geladen), um Mischungen wie 勉きょう zu erkennen
  let kIndex = null;
  let kLoad = null;
  const loadKanjiIndex = () => { if (!kIndex && !kLoad) kLoad = App.kanjiIndex().then((x) => { kIndex = x; kLoad = null; }, () => { kLoad = null; }); return kLoad || Promise.resolve(); };
  const kanjiReadings = () => {
    const m = new Map();
    S.items.forEach((i) => { if (i.type === 'kanji' && i.char) m.set(i.char, i); });
    return (c) => {
      const own = m.get(c), ix = kIndex && App.kanjiLogic.entry(kIndex, c);
      return own || ix ? { on: [].concat(own ? own.on || [] : [], ix ? ix.on : []), kun: [].concat(own ? own.kun || [] : [], ix ? ix.kun : []) } : null;
    };
  };
  // auch für Umformen (js/drill.js): Lesungen-Nachschlag und Urteil mit Unterschied
  App.kanjiReadings = () => { loadKanjiIndex(); return kanjiReadings(); };
  // wartet auf den Kanji-Index (Grammatik-Aufgaben: schon die erste Antwort 二時間 soll zu にじかん passen)
  App.kanjiReadingsReady = async () => { await loadKanjiIndex(); return kanjiReadings(); };
  // Lesungen dessen, was die Spracherkennung gehört hat (alle Wortstücke ab einem Kanji) – aus der eigenen Sammlung, dem
  // Wörterbuch und den Kanji-Lesungen: gleich ausgesprochen zählt (Antwort sprechen, Vorlesen prüfen)
  App.spokenReadings = async (list) => {
    const words = AL.spokenWords(list), want = new Set(words.concat(list.map(AL.clean)));
    const map = new Map();
    const add = (k, r) => { if (!k || !r) return; if (!map.has(k)) map.set(k, []); map.get(k).push(r); };
    ['vocab', 'phrase'].forEach((t) => App.itemsOf(t).forEach((it) => {
      const k = t === 'phrase' ? AL.clean(JP.plain(it.jp || '')) : AL.clean(it.kanji || '');
      if (want.has(k)) add(k, t === 'phrase' ? JP.kana(it.jp || '') : it.kana);
    }));
    if (App.dict && App.dict.installed()) {
      try { (await App.dict.lookup(Array.from(want))).forEach((ents, k) => ents.forEach((e) => (e.r || []).forEach((r) => add(k, r)))); } catch (e) { console.error(e); }
    }
    const single = await App.kanjiReadingsReady();
    words.filter((w) => Array.from(w).length === 1).forEach((c) => AL.kanjiKana(single(c)).forEach((r) => add(c, r)));
    return (w) => map.get(w) || [];
  };
  const diffHtml = (d) => d.map((x) => (x.t === 'same' ? esc(x.s) : x.t === 'del' ? `<del>${esc(x.s)}</del>` : `<ins>${esc(x.s)}</ins>`)).join('');
  const verdictHtml = (r) => (r.ok
    ? `<div class="verdict ok">✓ Richtig${r.sound ? ' – gleich ausgesprochen' : ''}${r.exact || !r.missing.length ? '' : ` – mit Kanji: <span lang="ja">${r.missing.map((c) => `<b>${esc(c)}</b>`).join(' ')}</span>`}</div>`
    : `<div class="verdict no">✗ Nicht ganz</div><div class="ans-diff" lang="ja">${diffHtml(r.diff)}</div>`);
  App.answerVerdictHtml = verdictHtml;

  // active: eigener Lernstand unter „w:<Id>“ (Deutsch → Japanisch)
  // cram = freies Üben: nichts wird bewertet, der Lernstand bleibt unberührt – nicht Gewusstes kommt nur in dieser Runde noch einmal
  // Gemischte Runde: Einträge { it, kind: 'read' | 'active' | 'write', dir, pad } bringen Richtung und Lernstand selbst mit; pad = Kanji mit dem Stift schreiben
  // resume = geparkte Runde (park-logic.js): Stand übernehmen, die offene Karte liegt wieder aufgedeckt da
  // Für andere Seiten (Auffrischen): label statt „freies Üben“ oben, onEnd() beim Abschlussbild, noAgain = ohne „Weitere Runde“
  function runCards(stage, queue, opts, resume) {
    const { dir, cram, active, more, left, nextChunk } = opts;
    const home = location.hash, from = App.origin();
    parked = null;
    queue = queue.map((x) => (x.it ? x : { it: x, kind: active ? 'active' : 'read', dir }));
    let total = resume ? resume.total : queue.length; // wächst, wenn nicht Gewusstes in derselben Runde noch einmal kommt
    // Angezeigt wird in Karten der Runde, nicht in Durchgängen: Nicht Gewusstes kommt als „Wiederholung“ zurück (js/round-count-logic.js)
    let cnt = resume && resume.cnt ? RC.copy(resume.cnt) : RC.start(queue.length);
    if (!resume) queue.forEach((e) => { delete e.rep; delete e.wait; delete e.result; }); // frische Runde: Wiederholungs- und Warte-Merker einer früheren Runde gelten nicht
    // Grammatik (kind 'gram'): Antworten je Punkt sammeln – bewertet wird erst, wenn alle Aufgaben des Punkts beantwortet sind
    const gcol = App.grammarMix.collector(resume && resume.gram);
    let gcard = null; // gezeichnete Grammatik-Karte (js/grammar-card.js)
    let earlyTold = false; // Hinweis „kommt früher als geplant“ nur einmal pro Runde
    let done = resume ? resume.done : 0, right = resume ? resume.right : 0, flipped = false, cur = null, ent = null;
    let shown = null; // Karte, wie sie gezeigt wird: Platzhalter getauscht oder Verb-Muster (sonst = cur)
    let wantPark = false; // nur noch Merker für „Eintrag öffnen“ – geparkt wird inzwischen bei jedem Verlassen
    let ans = null, suggest = null, readingsOf = null; // Antwortfeld der Karte · vorgeschlagene Bewertung nach dem Prüfen
    let picked = null; // Auswahl: angetippte Antwort – bleibt beim Parken erhalten, damit „Weiter“ danach richtig zählt
    let faces = null; // Kartenseiten der aktuellen Karte (bei Konjugieren mit Auswahl-Antworten und Lösung fürs Antwortfeld)
    let last = null; // zuletzt bewertete Karte – „Rückgängig“ holt sie mit ihrem alten Lernstand zurück
    let run = resume ? resume.run || 0 : 0; // Gullideckel: richtige Antworten am Stück (auch über das Parken hinweg)
    // Gullideckel: nach jeder Bewertung die Reihe fortschreiben; neue Deckel warten bis zum Ende der Runde
    const tally = (g) => { run = g === 0 ? 0 : run + 1; if (App.manhole) App.manhole.max('bestRun', run); };
    if (App.manhole) App.manhole.hold(true);
    // Vorlesen beim Aufdecken (wie bei WaniKani): Schalter „Auto“ neben dem Lautsprecher = dieselbe Einstellung wie unter Einstellungen › Persönlich
    const autoSay = () => S.settings.ttsAuto === 'on';
    const sayTitle = () => (autoSay() ? 'Wird beim Aufdecken vorgelesen – antippen zum Ausschalten' : 'Beim Aufdecken automatisch vorlesen');
    const sayBtns = (txt) => `<span class="seg say-seg"><button data-speak="${esc(txt)}" title="Vorlesen" aria-label="Vorlesen">${icon('speak')}</button><button data-autosay class="${autoSay() ? 'on' : ''}" aria-pressed="${autoSay()}" title="${sayTitle()}">Auto</button></span>`;
    const own = () => ent.kind !== 'read';
    const srsKey = () => (ent.kind === 'read' ? cur.id : W.id(cur.id));
    // „neue lernen“ bei Vokabeln und Ausdrücken: beim ersten Zeigen lässt sich Bekanntes gleich aussortieren – danach nicht mehr
    const canSkip = () => !cram && ent.kind !== 'write' && (W.direct(cur.type) || cur.type === 'kanji') && W.firstShow(S.srs.get(srsKey()));
    const undoBtn = () => (last ? ` <button class="btn btn-sm btn-ghost" data-undo-card title="Letzte Bewertung zurücknehmen (Strg+Z)">${icon('undo')} Rückgängig</button>` : '');
    const repBadge = () => {
      const k = RC.open(ent, queue);
      if (!k) return '';
      return ent.rep ? ` <span class="rep-badge" title="Diese Karte war vorhin daneben und kommt noch einmal">${icon('replay')} Wiederholung${k > 1 ? ` · noch ${k}` : ''}</span>`
        : ` <span class="rep-badge quiet" title="Nicht gewusste Karten kommen in dieser Runde noch einmal">${icon('replay')} ${k} zum Wiederholen</span>`;
    };
    const head = () => `<div class="row between small muted" style="margin-bottom:8px"><span>${RC.head(cnt, ent)}${opts.label ? ' · ' + esc(opts.label) : cram ? ' · freies Üben' : ''}${repBadge()}${undoBtn()}</span><span>${App.srcBadge(cur)}</span></div>
        <div class="progress" style="margin-bottom:10px"><i style="width:${RC.progress(cnt) * 100}%"></i></div>`;
    // Abschluss: Karten der Runde, davon auf Anhieb gewusst bzw. erst beim Wiederholen – die danebengegangenen stehen gleich dabei
    const missLabel = opts.missLabel || ((e) => (e.kind === 'gram' ? App.grammarMix.shortTitle(e.it) : '') || e.it.char || JP.plain(e.it.jp || '') || e.it.kana || '');
    const sumHtml = () => {
      const s = RC.summary(cnt);
      const miss = cnt.missed.map(missLabel).filter(Boolean);
      return `<h2>${s.words} ${s.words === 1 ? 'Karte' : 'Karten'} geübt</h2>
        <div class="round-sum"><div class="ok"><b>${s.first}</b>auf Anhieb</div>${s.later ? `<div class="later"><b>${s.later}</b>mit Wiederholung</div>` : ''}</div>
        ${miss.length ? `<p class="round-miss" lang="ja"><span class="muted" lang="de">Daneben:</span> ${miss.slice(0, 12).map(esc).join(' · ')}${miss.length > 12 ? ` <span class="muted" lang="de">und ${miss.length - 12} weitere</span>` : ''}</p>` : ''}`;
    };
    // Abschluss: mit Tagespensum ist nach der Portion Schluss – der Rest steht klein dabei
    const endLine = () => {
      const st = App.pensum.state(), n = st ? 0 : App.dueCount();
      if (!st) return n ? n + ' Karten sind insgesamt noch fällig.' : 'Für heute ist alles wiederholt.';
      if (PL.sum(st.left)) return `Heute noch dran: ${PL.list(PL.words(st.left))}.`;
      return PL.sum(st.rest) ? `<b>Für heute geschafft!</b><br><span class="small">${PL.restText(st.rest)} auf die nächsten Tage · ${App.pensum.moreLink()}</span>` : 'Für heute ist alles wiederholt.';
    };
    // Nicht Gewusstes wartet ~10 Min und ~10 Karten (App.roundCount.pick); sonst ist nichts mehr übrig, kommt es eben früher
    const next = () => {
      if (RC.pick(queue, 0, (e) => e.wait, Date.now()).early && !earlyTold) { earlyTold = true; App.toast('Kommt etwas früher als geplant – sonst wäre die Runde schon zu Ende'); }
      ent = queue.shift();
      cur = ent ? ent.it : null;
      flipped = false;
      wantPark = false;
      if (ans && ans.pad) ans.pad.stop();
      if (ans && ans.rec) ans.rec.stop(true);
      if (gcard) { gcard.stop(); gcard = null; }
      ans = null; suggest = null; faces = null; picked = null;
      if (!cur) {
        if (opts.onEnd) opts.onEnd();
        if (App.renderNav) App.renderNav(); // die Zahl im Menü stand sonst noch auf dem Stand mitten in der Runde
        if (App.manhole) App.manhole.hold(false);
        const rest = left ? left() : 0; // Lernschlange in Häppchen: so viel ist noch nicht dran gewesen
        stage.innerHTML = `<div class="flash-stage"><div class="flash" style="cursor:default"><div class="score-ring">お疲れ様！</div>${sumHtml()}<p class="muted">${cram ? `Frei geübt – an deinem Lernstand hat sich nichts geändert.${left && !rest ? ' Damit war alles einmal dran.' : ''}` : endLine()}</p>${opts.endHtml ? opts.endHtml() : ''}
          <div class="row" style="justify-content:center">${undoBtn()}${App.backBtn('Zur Übersicht')}${cram ? (rest ? `<button class="btn" data-again>Zur Auswahl</button><button class="btn btn-primary" data-next-chunk>${icon('play')} Nächste Runde (noch ${rest})</button>` : opts.noAgain ? '' : '<button class="btn btn-primary" data-again>Weitere Runde</button>') : roundEnd(more())}</div></div></div>`;
        const again = stage.querySelector('[data-again]');
        if (cram && again) again.onclick = () => App.toChoice(App.render);
        if (rest) stage.querySelector('[data-next-chunk]').onclick = () => nextChunk();
        bindRoundEnd(stage);
        App.backup.nudge();
        return;
      }
      if (ent.pad) return padCard();
      if (ent.kind === 'gram') { gcard = App.grammarCard.render(stage, ent, { head: head(), onDone: gradeGram }); return; }
      shown = ent.kind === 'conj' ? cur : cardShown(cur, ent);
      const f = faces = ent.kind === 'conj' ? App.conjFaces(cur, ent.form, ent) : cardFaces(shown, ent.dir); // Konjugieren (conj.js) bringt eigene Kartenseiten mit
      const mc = f.choices;
      stage.innerHTML = `<div class="flash-stage ${App.furiClass()}">${head()}
        <div class="flash" data-flip>${f.front}<div class="back" hidden>${f.back}</div><span class="tap-hint">${mc ? 'Wähle eine Antwort (Taste 1–4) – oder tippe hier zum Aufdecken' : 'Tippen oder Leertaste zum Umdrehen'}</span></div>
        ${mc ? `<div class="conj-mc" data-mc>${mc.list.map((s, i) => `<button class="conj-opt" data-mci="${i}" lang="ja"><kbd>${i + 1}</kbd>${JP.ruby(s)}</button>`).join('')}</div>` : ''}
        ${answerable(ent) ? '<div class="ans-box" data-answer></div>' : ''}
        <div class="grade-row"${cram ? ' style="grid-template-columns:repeat(2,1fr)"' : ''} hidden>${cram ? '<button class="g0" data-g="0">Nicht gewusst<small>kommt später noch einmal</small></button><button class="g2" data-g="2">Gewusst</button>' : [['g0', 'Nochmal', 0], ['g1', 'Schwer', 1], ['g2', 'Gut', 2], ['g3', 'Leicht', 3]].map(([c, l, g]) => `<button class="${c}" data-g="${g}">${l}<small>${ivlLabel(cur.id, g, own())}</small></button>`).join('')}</div>
        <div class="row" style="justify-content:center;margin-top:10px">${mc ? `<button class="btn btn-primary" data-g-mc hidden>Weiter ${icon('next')}</button>` : ''}${canSkip() ? `<button class="btn btn-sm check-known" data-known hidden title="Gilt als gelernt und wird in dieser Richtung nicht mehr abgefragt">${icon('check')} Kann ich schon</button>` : ''}<a class="btn btn-sm btn-ghost" href="${App.link(cur)}" data-park>${icon('info')} Eintrag öffnen</a>${f.speak && JP.canSpeak() ? sayBtns(f.speak) : ''}${answerable(ent) ? `<span class="seg ans-mode" title="Wie möchtest du antworten?">${AMODES.filter(([k]) => (!conjWrite(ent) || k !== 'off') && (k !== 'say' || canSay())).map(([k, ic, t]) => `<button data-amode="${k}" title="${t}" aria-label="${t}">${icon(ic)}</button>`).join('')}</span>` : ''}</div></div>`;
      if (answerable(ent)) answerBox();
    };
    // Antwortfeld unter der Karte: Stift (Schreibfeld + Vorschläge) oder Tastatur (Romaji wird zu かな); Prüfen deckt die Karte auf
    const answerBox = () => {
      const box = stage.querySelector('[data-answer]'), mode = modeFor(ent);
      if (ans && ans.pad) ans.pad.stop();
      if (ans && ans.rec) ans.rec.stop(true);
      if (ans) App.dictate.stopFor(ans.inp, { now: true });
      stage.querySelectorAll('[data-amode]').forEach((b) => b.classList.toggle('on', b.dataset.amode === mode));
      ans = null;
      box.hidden = mode === 'off';
      if (box.hidden) { box.innerHTML = ''; return; }
      loadKanjiIndex();
      if (mode === 'say') {
        // Erst überlegen, dann antippen: das Mikro startet nicht von selbst
        box.innerHTML = `<div class="say-line"><button class="btn mic say-btn" data-asay title="Antippen und auf Japanisch antworten" aria-label="Antippen und sprechen">${icon('mic')}<span class="mic-label">Antippen und sprechen</span></button><span class="say-heard muted" lang="ja"></span></div><div data-averdict></div>`;
        ans = { mode, tries: 0, checked: false, rec: null };
        return;
      }
      box.innerHTML = `${mode === 'pen' ? '<div data-hwpad></div>' : ''}
        <div class="ans-line"><input class="input ans-in" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${mode === 'pen' ? 'Erkannt wird hier eingetragen' : 'Auf Japanisch (Romaji wird zu かな)'}">${App.dictate.supported() ? `<button class="btn btn-ghost mic" data-amic title="Antwort auf Japanisch sprechen – sie erscheint im Feld" aria-label="Antwort diktieren">${icon('mic')}</button>` : ''}<button class="btn btn-primary" data-acheck>${icon('check')} Prüfen</button></div>
        ${mode === 'pen' ? '<div class="ans-cands" hidden></div>' : ''}<div data-averdict></div>`;
      const inp = box.querySelector('.ans-in'), cands = box.querySelector('.ans-cands');
      ans = { mode, inp, cands, list: [], checked: false };
      if (mode === 'key') { App.bindRomaji(inp); setTimeout(() => { if (!flipped) App.autoFocus(inp); }, 50); }
      else {
        const msg = (t) => { cands.innerHTML = `<span class="muted small">${esc(t)}</span>`; cands.hidden = false; };
        ans.pad = App.hwPad(box.querySelector('[data-hwpad]'), {
          onMsg: msg,
          onClear: () => { ans.list = []; ans.said = false; inp.value = ''; cands.innerHTML = ''; cands.hidden = true; },
          onResult: (ja) => {
            ans.list = ja; ans.said = false; inp.value = ja[0];
            cands.innerHTML = ja.map((t, i) => `<button class="chip${i ? '' : ' on'}" data-acand="${esc(t)}" lang="ja">${esc(t)}</button>`).join('');
            cands.hidden = false;
          },
        });
      }
      // said = mit dem Mikrofon diktiert; gilt, bis das Feld geleert oder mit dem Stift geschrieben wird
      const own = ans;
      inp.addEventListener('input', () => { if (!inp.value.trim() && !box.querySelector('[data-amic].active')) own.said = false; });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (!checkAnswer()) flip(); } });
    };
    // true = geprüft (die Karte ist damit aufgedeckt) oder Stift-Erkennung wird noch abgewartet; false = nichts geschrieben
    const checkAnswer = () => {
      if (!ans || ans.checked || flipped) return false;
      if (ans.mode === 'say') { if (ans.rec) ans.rec.stop(true); return false; } // ohne Antwort umgedreht
      App.dictate.stopFor(ans.inp, { now: true }); // Prüfen beendet ein laufendes Diktat, das bisher Erkannte steht schon im Feld
      // Stift: Schreibpause bzw. Erkennung noch nicht vorbei – erst abwarten, sonst wäre das Feld noch leer
      if (ans.waiting) return true;
      if (ans.pad && !ans.waited && ans.pad.pending()) {
        const a = ans;
        a.waiting = true;
        a.pad.flush().then(() => {
          a.waiting = false; a.waited = true; // nur einmal warten: klappt die Erkennung nicht, wird einfach aufgedeckt
          if (ans !== a || a.checked || flipped || checkAnswer()) return;
          flip();
          const box = stage.querySelector('[data-answer]');
          box.hidden = false; box.querySelectorAll('[data-hwpad], .ans-line, .ans-cands').forEach((x) => { x.hidden = true; });
          box.querySelector('[data-averdict]').innerHTML = '<div class="verdict no">Schrift nicht erkannt – vergleiche selbst</div>';
        });
        return true;
      }
      const val = ans.inp.value;
      if (!val.trim()) return false;
      if (!readingsOf) readingsOf = kanjiReadings();
      const forms = AL.forms(ent.kind === 'conj' ? faces.check : shownForCheck(shown || cur), readingsOf);
      // Stift: unverändert übernommen = auch die nächsten Vorschläge der Erkennung zählen
      let r = ans.mode === 'pen' && ans.list.length && val === ans.list[0] ? AL.checkAny(ans.list, forms) : AL.check(val, forms);
      if (!r) return false;
      // Diktiert und geschrieben falsch: dann zählt die Aussprache wie bei „Antwort sprechen“ (を → 大, 箸 → 橋) – erst die Lesungen nachschlagen
      if (!r.ok && ans.said) {
        const a = ans;
        if (!a.heard || a.heard.val !== val) {
          a.waiting = true;
          App.spokenReadings([val]).catch((e) => { console.error(e); return () => []; }).then((rd) => {
            a.waiting = false; a.heard = { val, rd };
            if (ans === a && !a.checked && !flipped) checkAnswer();
          });
          return true;
        }
        const s = AL.checkSpoken([val], forms, a.heard.rd);
        if (s && s.ok) r = { ok: true, exact: true, missing: [], answer: AL.clean(val), sound: !!s.sound };
      }
      // Verb-Muster: nur das Wort ohne Partikel = halb richtig
      const half = !r.ok && shown && shown.pat && (() => { const fs = AL.forms(cur, readingsOf), w = ans.said && ans.heard ? AL.checkSpoken([val], fs, ans.heard.rd) : AL.check(val, fs); return w && w.ok; })();
      ans.checked = true;
      if (r.ok && r.answer !== AL.clean(val)) ans.inp.value = r.answer;
      ans.inp.readOnly = true; ans.inp.blur();
      if (ans.pad) { ans.pad.stop(); stage.querySelector('[data-hwpad]').hidden = true; ans.cands.hidden = true; } // nach dem Prüfen zählt nur noch das Ergebnis
      stage.querySelector('[data-averdict]').innerHTML = half ? '<div class="verdict half">◐ Das Wort stimmt – die Partikel fehlt</div>' : verdictHtml(r);
      stage.querySelector('[data-acheck]').hidden = true;
      stage.querySelector('[data-answer]').classList.add('done');
      suggest = r.ok ? 2 : half ? 1 : 0;
      flip();
      const sb = stage.querySelector(`.grade-row [data-g="${suggest}"]`); if (sb) sb.classList.add('suggest');
      return true;
    };
    // ---------- Antwort sprechen ----------
    const sayUi = () => { const box = stage.querySelector('[data-answer]'); return { btn: box.querySelector('[data-asay]'), heard: box.querySelector('.say-heard'), verdict: box.querySelector('[data-averdict]') }; };
    const sayIdle = (u) => { if (!u.btn) return; u.heard.classList.remove('say-hint'); u.btn.classList.remove('active'); u.btn.querySelector('.mic-label').textContent = 'Antippen und sprechen'; };
    // Antippen startet das Zuhören, noch einmal antippen = fertig gesprochen
    // more: Weitersprechen – die Aufnahme war zu früh vorbei, das Neue kommt hinter das schon Gehörte (zählt nicht als neuer Versuch)
    const sayListen = (more) => {
      const a = ans;
      if (!a || a.mode !== 'say' || a.checked || flipped) return;
      if (a.rec) { a.rec.stop(); return; }
      const u = sayUi();
      const before = more ? a.last || [] : [], verdictWas = u.verdict.innerHTML;
      if (before.length) a.tries--;
      u.btn.classList.add('active'); u.btn.querySelector('.mic-label').textContent = 'Fertig gesprochen';
      const kb = App.dictate.viaKeyboard();
      u.heard.textContent = kb ? App.dictate.KB_HINT : before.length ? before[0] + ' …' : 'Ich höre zu …'; u.heard.classList.toggle('say-hint', kb); u.verdict.innerHTML = '';
      a.rec = App.dictate.listen({
        before,
        host: u.heard,
        onInterim: (t) => { if (ans === a) u.heard.textContent = t; },
        onFail: (msg) => { a.rec = null; if (ans !== a) return; sayIdle(u); u.heard.textContent = msg; if (before.length) { a.tries++; u.verdict.innerHTML = verdictWas; } },
        onDone: (list) => {
          a.rec = null;
          if (ans !== a || flipped) return;
          sayIdle(u);
          if (!list.length) { u.heard.textContent = 'Nichts gehört – tippe noch einmal aufs Mikro.'; return; }
          sayCheck(a, list.map(AL.clean).filter(Boolean), u);
        },
      });
      if (!a.rec) sayIdle(u);
    };
    const saySuggest = (g) => { if (g === 1 && !stage.querySelector('.grade-row [data-g="1"]')) g = 2; suggest = g; const sb = stage.querySelector(`.grade-row [data-g="${g}"]`); if (sb) sb.classList.add('suggest'); };
    const sayCheck = async (a, list, u) => {
      if (!readingsOf) readingsOf = kanjiReadings();
      const forms = AL.forms(ent.kind === 'conj' ? faces.check : shownForCheck(shown || cur), readingsOf);
      const r = AL.checkSpoken(list, forms, await App.spokenReadings(list));
      if (ans !== a || flipped || a.checked || a.rec || !r) return;
      a.last = list;
      const heardHtml = `<span class="small" lang="de">Gehört:</span> <b lang="ja">${esc(r.heard)}</b>`;
      u.heard.innerHTML = heardHtml;
      if (r.ok) {
        a.checked = true;
        u.verdict.innerHTML = `<div class="verdict ok">✓ Richtig${r.sound ? ' – gleich ausgesprochen' : ''}${a.tries ? ' (im zweiten Anlauf)' : ''}</div>`;
        stage.querySelector('[data-answer]').classList.add('done');
        u.btn.hidden = true;
        flip();
        saySuggest(a.tries ? 1 : 2);
        return;
      }
      // Passt nicht: Die Erkennung kann auch danebenliegen – noch einmal sprechen oder aufdecken
      a.tries++;
      u.verdict.innerHTML = `${r.begun ? '<div class="verdict half">◐ Bis hierhin richtig – sprich weiter</div>' : '<div class="verdict no">✗ Passt nicht</div>'}<div class="row" style="gap:8px;margin-top:6px"><button class="btn btn-sm${r.begun ? ' btn-primary' : ''}" data-asay-more title="War die Aufnahme zu früh vorbei? Der Rest kommt hinter das schon Gehörte.">${icon('mic')} Weitersprechen</button><button class="btn btn-sm" data-asay-again>${icon('mic')} Nochmal sprechen</button><button class="btn btn-sm btn-ghost" data-asay-show>${icon('eye')} Aufdecken</button></div>`;
    };
    const sayReveal = () => {
      const a = ans;
      if (!a || a.mode !== 'say' || flipped) return;
      if (a.rec) a.rec.stop(true);
      a.checked = true;
      const u = sayUi();
      u.btn.hidden = true;
      u.verdict.innerHTML = '';
      flip();
      saySuggest(0);
    };
    // Kanji schreiben in der gemischten Runde: mit dem Stift schreiben, auflösen, selbst bewerten – wie bei „Kanji schreiben“
    const padCard = () => {
      const kana = cur.type === 'kana'; // Kana schreiben (js/kana.js): Lesung statt Bedeutung, kein Eintrag zum Öffnen
      stage.innerHTML = `<div class="sec-kanji">${head()}<div class="card pad-lg"><div class="small muted">Schreibe ${kana ? 'das Kana' : 'das Kanji'}:${W.isFirst(S.srs, cur.id) ? ' <span class="badge">erster Versuch</span>' : ''}</div>${kana ? App.kanaPromptHtml(cur) : `<div class="ex-prompt">${App.meaningHtml(cur, true)}</div>
          <div class="muted" lang="ja">${esc((cur.kun || []).map(App.kanjiLogic.kunText).concat(cur.on || []).slice(0, 4).join('、'))}</div>`}
          <div class="kanji-stage quiz-stage" style="margin-top:14px"><div data-sol class="stroke-box" style="display:grid;place-items:center;min-height:240px;color:var(--muted)">?</div><div data-pad></div></div>
          <div class="row" style="margin-top:14px" data-btns><button class="btn btn-primary" data-show>${icon('eye')} Auflösen</button></div></div></div>`;
      const pad = App.stroke.pad(stage.querySelector('[data-pad]'), cur.char, { template: false, quiz: true });
      padButtons(stage);
      stage.querySelector('[data-show]').onclick = () => {
        flipped = true;
        pad.then((p) => p.reveal());
        App.stroke.animator(stage.querySelector('[data-sol]'), cur.char);
        stage.querySelector('[data-btns]').innerHTML = `${cram ? freeBtns(cur.id) : `<button class="btn" style="background:var(--shu-soft)" data-r="0">✗ Falsch · ${againTxt(cur.id, 0)}</button><button class="btn" style="background:var(--matcha-soft)" data-r="2">✓ Richtig · ${againTxt(cur.id, 2)}</button>`}${kana ? '' : `<a class="btn btn-ghost" href="${App.link(cur)}" data-park>Kanji öffnen</a>`}`;
      };
    };
    let busy = false;
    const gradePad = async (g) => {
      if (busy) return;
      busy = true;
      remember([W.id(cur.id)], g === 0);
      if (!cram) await App.gradeWrite(cur.id, g);
      busy = false;
      done++; if (g > 0) right++; RC.grade(cnt, ent, g > 0);
      tally(g);
      if (g === 0) { RC.later(queue, 0, ent); ent.wait = Date.now() + RC.WAIT; total++; }
      next();
    };
    // Niedrige Tablet-Fenster: passt die aufgedeckte Karte samt Bewerten nicht auf den Bildschirm, kommt die Rückseite in zwei Spalten
    // (Bedeutung links, Gebrauch/Beispielsatz rechts) – so muss man auf iPad, Surface und Android-Tablet nicht scrollen
    // Beispielsätze/Lesungen kommen teils erst nach dem Umdrehen dazu – darum beobachtet ein ResizeObserver die Karte weiter (nur hinzufügen)
    const fitFlash = (onlyAdd) => {
      const f = stage.querySelector('.flash');
      if (!f || !flipped || innerWidth < 700) return;
      if (onlyAdd !== true) f.classList.remove('flash-wide');
      if (!f.classList.contains('flash-wide') && stage.getBoundingClientRect().bottom > innerHeight) f.classList.add('flash-wide');
    };
    if (window.ResizeObserver) new ResizeObserver(() => fitFlash(true)).observe(stage);
    const flip = (quiet) => {
      if (!cur || flipped || ent.pad) return;
      if (ans && !ans.checked && checkAnswer()) return; // etwas geschrieben: Umdrehen prüft gleich mit
      flipped = true;
      if (quiet !== true && autoSay() && faces && faces.speak) JP.speak(faces.speak);
      stage.querySelector('.back').hidden = false;
      stage.querySelector('.tap-hint').hidden = true;
      // Auswahl: die richtige Antwort leuchtet grün, bewertet wird nach der Wahl – nur noch „Weiter“ (ohne Wahl aufgedeckt = nicht gewusst)
      if (faces && faces.choices) {
        if (suggest === null) suggest = 0;
        stage.querySelectorAll('[data-mci]').forEach((b) => { b.disabled = true; if (faces.choices.list[+b.dataset.mci] === faces.choices.answer) b.classList.add('ok'); });
        const go = stage.querySelector('[data-g-mc]');
        go.hidden = false; go.focus({ preventScroll: true });
        fitFlash();
        return;
      }
      stage.querySelector('.grade-row').hidden = false;
      const kb = stage.querySelector('[data-known]'); if (kb) kb.hidden = false;
      // ohne Antwort aufgedeckt: kein leeres Schreibfeld unter der Karte
      if (ans && !ans.checked) { stage.querySelector('[data-answer]').hidden = true; if (ans.pad) ans.pad.stop(); }
      fitFlash();
    };
    // Auswahl-Antwort angetippt: gewählte rot, wenn falsch; flip() färbt die richtige grün
    const choose = (i) => {
      if (flipped || !faces || !faces.choices) return;
      const ok = faces.choices.list[i] === faces.choices.answer;
      picked = faces.choices.list[i];
      suggest = ok ? 2 : 0;
      if (!ok) { const b = stage.querySelector(`[data-mci="${i}"]`); if (b) b.classList.add('no'); }
      flip();
    };
    // Eigene Zählung der Seite (onGrade, z. B. Konjugieren): onGrade gibt eine Funktion zurück, die sie wieder zurücknimmt
    const remember = (keys, again) => { last = { ent, snap: cram ? null : App.srsSnap(keys), done, right, total, run, again, cnt: RC.copy(cnt), rep: ent.rep, wait: ent.wait, gram: gcol.dump() }; };
    const undo = async () => {
      if (!last || busy) return;
      busy = true;
      const l = last;
      last = null;
      if (l.snap) await App.srsRestore(l.snap);
      if (l.revert) l.revert();
      if (l.again) { const i = queue.indexOf(l.ent); if (i >= 0) queue.splice(i, 1); }
      if (ent && ent !== l.ent) queue.unshift(ent);
      queue.unshift(l.ent);
      ({ done, right, total, run } = l); cnt = l.cnt; l.ent.rep = l.rep; l.ent.wait = l.wait;
      gcol.load(l.gram); delete l.ent.result; // Grammatik: Teil-Antworten wie vorher, die Aufgabe kommt frisch
      busy = false;
      if (App.manhole) App.manhole.hold(true); // Rückgängig auf dem Endbildschirm: die Runde läuft wieder
      next();
    };
    const markKnown = async () => {
      if (!flipped || busy) return;
      busy = true;
      remember([srsKey()], false);
      await App.setCheck(srsKey(), 'known');
      busy = false;
      done++; right++; RC.grade(cnt, ent, true);
      tally(1);
      next();
    };
    const grade = async (g) => {
      if (!flipped || busy) return; // Doppeltipp: nicht dieselbe Karte zweimal bewerten und die nächste überspringen
      busy = true;
      // Lesen: auch die Gegenrichtung merken – sie kann mit dieser Bewertung dazukommen (App.grade)
      remember(ent.kind === 'read' || ent.kind === 'conj' ? [cur.id, W.id(cur.id)] : [W.id(cur.id)], g === 0);
      if (!cram) await (ent.kind === 'write' ? App.gradeWrite(cur.id, g) : App.grade(ent.kind === 'active' ? W.id(cur.id) : cur.id, g));
      busy = false;
      done++; if (g > 0) right++; RC.grade(cnt, ent, g > 0);
      tally(g);
      if (opts.onGrade) { const r = opts.onGrade(ent, g); if (last) { if (typeof r === 'function') last.revert = r; else last = null; } }
      if (g === 0) { RC.later(queue, 0, ent); ent.wait = Date.now() + RC.WAIT; total++; }
      next();
    };
    // Grammatik-Karte beantwortet: Punkt erst bewerten, wenn alle seine Aufgaben dran waren (freies Üben: nie).
    // Nicht Gewusstes kommt wie jede Karte später in der Runde noch einmal – zählt dann aber nur noch zum Üben, nicht für den Punkt.
    const gradeGram = async (ok) => {
      if (busy || !ent || ent.kind !== 'gram') return;
      busy = true;
      const first = !ent.rep;
      remember([cur.id], !ok);
      const res = first ? gcol.add(ent, ok) : null;
      if (res && !cram) await App.gradeGrammar(cur.id, res);
      busy = false;
      done++; if (ok) right++; RC.grade(cnt, ent, ok);
      tally(ok ? 2 : 0);
      if (!ok) { delete ent.result; RC.later(queue, 0, ent); ent.wait = Date.now() + RC.WAIT; total++; }
      next();
    };
    stage.addEventListener('click', (e) => {
      if (e.target.closest('a[data-park]')) wantPark = true;
      if (e.target.closest('[data-speak]') || e.target.closest('a')) return;
      if (e.target.closest('[data-undo-card]')) return undo();
      if (ent && ent.kind === 'gram') return; // die Grammatik-Karte verdrahtet ihre Knöpfe selbst (js/grammar-card.js)
      const as = e.target.closest('[data-autosay]');
      if (as) {
        const on = !autoSay();
        App.saveSettings({ ttsAuto: on ? 'on' : '' }, { silent: true });
        as.classList.toggle('on', on); as.setAttribute('aria-pressed', on); as.title = sayTitle();
        App.toast(on ? 'Wird ab jetzt beim Aufdecken vorgelesen' : 'Automatisches Vorlesen aus');
        if (on && flipped && faces && faces.speak) JP.speak(faces.speak);
        return;
      }
      const face = e.target.closest('[data-flip]'), sel = face && getSelection();
      if (face && !(sel && !sel.isCollapsed && face.contains(sel.anchorNode))) flip(); // Text auf der Karte markiert (js/selcard.js): nicht umdrehen
      const am = e.target.closest('[data-amode]');
      if (am) { App.lsSet('answerMode', am.dataset.amode); if (!flipped) answerBox(); else stage.querySelectorAll('[data-amode]').forEach((b) => b.classList.toggle('on', b === am)); return; }
      if (e.target.closest('[data-acheck]')) { if (!checkAnswer()) flip(); return; }
      if (e.target.closest('[data-asay-more]')) { sayListen(true); return; }
      if (e.target.closest('[data-asay]') || e.target.closest('[data-asay-again]')) { sayListen(); return; }
      if (e.target.closest('[data-asay-show]')) { sayReveal(); return; }
      const mic = e.target.closest('[data-amic]');
      if (mic) { if (ans && !ans.checked && !flipped) { ans.said = true; App.dictate.toggle(ans.inp, mic, 'ja-JP'); } return; }
      const ac = e.target.closest('[data-acand]');
      if (ac && ans && !ans.checked) { ans.cands.querySelectorAll('.chip').forEach((c) => c.classList.toggle('on', c === ac)); ans.inp.value = ac.dataset.acand; return; }
      const mci = e.target.closest('[data-mci]');
      if (mci) return choose(+mci.dataset.mci);
      if (e.target.closest('[data-g-mc]')) return grade(suggest === null ? 0 : suggest);
      if (e.target.closest('[data-known]')) return markKnown();
      const r = e.target.closest('[data-r]'); if (r && ent && ent.pad) return gradePad(+r.dataset.r);
      const b = e.target.closest('[data-g]'); if (b) grade(+b.dataset.g);
    });
    const onKey = (e) => {
      if (e.target.matches('input, textarea')) return;
      if (document.querySelector('.modal-back, .viewer')) return; // Fenster über der Karte (z. B. Vokabel-Formular): Tasten gehören dem Fenster
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
      if (ent && ent.kind === 'gram') { if (gcard && gcard.key(e)) e.preventDefault(); return; }
      // Auswahl: 1–4 wählt eine Antwort, danach gehen Enter und Leertaste weiter
      if (faces && faces.choices && ent && !ent.pad) {
        if (!flipped && /^[1-9]$/.test(e.key) && +e.key <= faces.choices.list.length) { e.preventDefault(); choose(+e.key - 1); return; }
        if (flipped && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); grade(suggest === null ? 0 : suggest); return; }
        if (flipped) return;
      }
      // nach dem Prüfen: Enter nimmt die vorgeschlagene Bewertung
      if (e.key === 'Enter' && flipped && suggest !== null && ent && !ent.pad) { e.preventDefault(); grade(suggest); return; }
      if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); flip(); }
      if (['1', '2', '3', '4'].includes(e.key) && ent && !ent.pad) grade(+e.key - 1);
    };
    document.addEventListener('keydown', onKey);
    // Wochen-Waage: welche Fertigkeit die offene Karte übt
    if (App.skillTime) App.skillTime.setCardSource(() => { if (!cur || !ent) return null; if (ent.kind === 'gram') return 'l'; const m = answerable(ent) ? modeFor(ent) : 'off'; return App.compassLogic.cardSkill(ent.dir, m, ent.pad ? 'pad' : conjWrite(ent) ? 'write' : ent.kind === 'conj' ? 'conj' : ''); });
    App.screenItem = () => cur; // fürs Forum: „Diese Karte anhängen“
    App.screenOpen = () => !!(cur && (flipped || (ans && ans.checked))); // Vergleichen: aufgedeckte Karte nicht mehr zudecken
    App.parkHere = () => { wantPark = true; }; // „Eintrag öffnen“ außerhalb der Karte (Vergleichen-Fenster) parkt die Runde ebenso
    App.onLeave(() => {
      App.screenItem = null; App.screenOpen = null; App.parkHere = null;
      if (App.skillTime) App.skillTime.setCardSource(null);
      document.removeEventListener('keydown', onKey);
      if (ans && ans.pad) ans.pad.stop();
      if (ans && ans.rec) ans.rec.stop(true);
      if (gcard) gcard.stop();
      if (cur) parked = { // jede Art zu gehen parkt (Eintrag öffnen, Menü, Zurück-Taste) – zurück auf dieselbe Seite geht es an derselben Karte weiter
         hash: home, origin: from, opts, entries: [ent].concat(queue).map((e) => Object.assign({}, e, { known: cardKnown(e) })), done, right, total, run, cnt: RC.copy(cnt), gram: gcol.dump(), open: flipped, suggest: flipped ? suggest : null, picked };
      if (App.manhole) App.manhole.hold(false); // Runde verlassen (auch geparkt): Gesammeltes nicht länger zurückhalten
    });
    next();
    // Zurück aus „Eintrag öffnen“ mit schon aufgedeckter Karte: die eigene Antwort gilt weiter (sonst zählte „Weiter“ bei der Auswahl als nicht gewusst)
    if (resume && resume.open && cur) {
      if (ent.pad) stage.querySelector('[data-show]').click();
      else {
        if (resume.suggest != null) suggest = resume.suggest;
        if (resume.picked != null) picked = resume.picked;
        flip(true);
        if (faces && faces.choices && picked != null && picked !== faces.choices.answer) stage.querySelectorAll('[data-mci]').forEach((b) => { if (faces.choices.list[+b.dataset.mci] === picked) b.classList.add('no'); });
        const sb = suggest !== null && !(faces && faces.choices) && stage.querySelector(`.grade-row [data-g="${suggest}"]`); if (sb) sb.classList.add('suggest');
      }
    }
  }

  // =========================================================
  // Kanji schreiben (#/ueben/kanji: mit dem Stift, eigener Lernstand) und Kanji-Quiz (#/ueben/quiz: Bedeutung oder Lesung erkennen,
  // immer freies Üben) – zwei Seiten mit demselben Aufbau
  // =========================================================
  App.route('/ueben/kanji', (view, p, q) => {
    if (q.mode === 'read' || q.mode === 'reading') return App.go('#/ueben/quiz'); // alte Adresse des Quiz
    kanjiPage(view, q, 'write');
  });
  App.route('/ueben/quiz', (view, p, q) => kanjiPage(view, q, 'quiz'));
  // Die drei Quizarten als Karten mit einem Mini-Ausschnitt der Aufgabe (feste Beispiele, die richtige Antwort ist grün). Antippen startet die Runde.
  const QUIZ = [
    { k: 'read', name: 'Kanji → Bedeutung', d: 'Was heißt dieses Kanji?', ask: '<span class="kq-ask-k" lang="ja">休</span>', opts: ['Körper', 'ausruhen', 'Baum', 'Buch'], ok: 1 },
    { k: 'pick', name: 'Bedeutung → Kanji', d: 'Finde es unter ähnlichen.', ask: '<span class="kq-ask-de">kaufen</span>', opts: ['貝', '員', '買', '質'], ok: 2, cls: 'kanji', jp: true },
    { k: 'reading', name: 'Wort → Lesung', d: '', ask: '<span class="kq-ask-w" lang="ja">先生</span>', opts: ['せんせい', 'がくせい', 'せんしゅう', 'せんげつ'], ok: 0, jp: true },
  ];
  const quizCards = (can) => `<div class="kq-modes">${QUIZ.map((x) => `<button type="button" class="kq-mode" data-quiz="${x.k}" ${can(x.k) ? '' : 'disabled'}>
      <span class="kq-mini ${x.cls || ''}" aria-hidden="true">${x.ask}<span class="kq-mini-opts"${x.jp ? ' lang="ja"' : ''}>${x.opts.map((o, i) => `<span${i === x.ok ? ' class="ok"' : ''}>${o}</span>`).join('')}</span></span>
      <span class="kq-mode-t"><b>${icon('play')} ${x.name}</b><span class="small muted">${can(x.k) ? (x.k === 'reading' ? `${can.words} ${can.words === 1 ? 'Wort' : 'Wörter'}, die du lernst oder kannst.` : x.d) : x.k === 'reading' ? 'In dieser Auswahl kennst du noch zu wenige Wörter.' : 'Dafür sind zu wenige Kanji in der Auswahl.'}</span></span></button>`).join('')}</div>`;
  // „Wort → Lesung“: alle Wörter in der Lernschlange oder auf „Kann ich“, in denen ein Kanji der Auswahl steckt – jedes Mal frisch
  // gelesen, neu gelernte Wörter kommen also von selbst dazu (kanji-logic.js readingWords)
  const quizWords = () => {
    const learned = (type) => App.itemsOf(type).filter((v) => App.vocabStatus(v.id) !== 'unchecked');
    const vocab = learned('vocab'), phrases = learned('phrase');
    return (ks) => App.kanjiLogic.readingWords(ks, vocab, phrases, JP);
  };
  // Kanji-Quiz, solange man woanders nachschaut (nur im Speicher, wie die geparkte Kartenrunde): Leiste „Weiter im Quiz“ oder Zurück-Taste
  let keptQuiz = null;
  App.parkedQuiz = () => keptQuiz;
  App.dropParkedQuiz = () => { keptQuiz = null; };
  function kanjiPage(view, q, mode) {
    const sec = App.SECTIONS.kanji;
    // Aufbau wie bei den Karteikarten: Abfrageart + Quelle/Lektion/Niveau · Lernstand + Nur gemerkte · Startknöpfe mit „pro Runde“
    const pool = cardFilter(Object.assign({}, q, { type: 'kanji' }));
    const allOfType = App.itemsOf('kanji');
    const write = mode === 'write';
    const wq = App.writeQueue(q), locked = write ? W.counts(wq.items, S.srs, wq.unlocked).locked : 0;
    // Lernstand: beim Schreiben der eigene Schreib-Lernstand, sonst der Lese-Lernstand (q.st filtert nur „Frei üben“)
    const stOf = (k) => { const s = write ? W.status(S.srs, k.id) : App.vocabStatus(k.id); return s === 'new' ? 'unchecked' : s; };
    const stKeys = ['unchecked', 'learn', 'known'];
    const stOn = App.qList(q.st).filter((k) => stKeys.includes(k));
    const stN = {};
    pool.forEach((k) => { const s = stOf(k); stN[s] = (stN[s] || 0) + 1; });
    const free = stOn.length ? pool.filter((k) => stOn.includes(stOf(k))) : pool;
    const stLabel = (k) => (write && k === 'unchecked' ? W.STATUS.new : App.statusInfo({ type: 'kanji' }, k)).label;
    const stChip = (k) => {
      const cur = stOn.length ? stOn : stKeys, on = cur.includes(k);
      const next = on ? cur.filter((x) => x !== k) : cur.concat(k);
      const val = !next.length ? cur.join('|') : next.length === stKeys.length ? '' : stKeys.filter((x) => next.includes(x)).join('|');
      return `<button class="chip ${on ? 'on' : ''}" data-q-st="${val}">${esc(stLabel(k))} <span class="small">${stN[k] || 0}</span></button>`;
    };
    const learning = W.learning(pool, S.srs, write ? 'write' : 'read');
    const onlyQueue = !write && !!q.queue, list = onlyQueue ? learning : free; // Quiz: was drankommt (Haken „Frei üben“ oder „Lernschlange“)
    // Wort → Lesung fragt Beispielwörter ab: aus einer Kanji-Liste werden ihre Wörter
    const wordsOf = write ? null : quizWords();
    const asQs = (ks, kind) => (kind === 'reading' ? wordsOf(ks) : ks);
    const can = (kind) => asQs(pool, kind).length >= 4 && asQs(list, kind).length > 0; // vier Antworten zur Auswahl
    if (!write) can.words = asQs(list, 'reading').length;
    const what = (on, val, name, n, title) => `<button type="button" class="chip kq-what ${on ? 'on' : ''}" role="radio" aria-checked="${on}" data-q-queue="${val}" title="${title}"><span class="kq-tick" aria-hidden="true">${on ? icon('check') : ''}</span>${name} <span class="small">${n}</span></button>`;
    const learningBtn = `<button class="btn" data-learning ${learning.length ? '' : 'disabled'} title="Alles aus der Auswahl, was du gerade lernst – auch was heute nicht fällig ist. Dein Lernstand bleibt, wie er ist">${icon('practice')} Lernschlange üben (${learning.length})</button>`;
    const selects = App.sourceSelect(allOfType, q.src) + App.lessonSelect(allOfType.filter((i) => App.srcMatch(i, q.src)), q.l) + App.levelSelect(q.lvl);
    const freeBtn = `<button class="btn" data-go ${pool.length >= 4 && free.length ? '' : 'disabled'} title="Zählt nicht zur Lernschlange – dein Lernstand bleibt, wie er ist">${icon('shuffle')} Frei üben (${free.length})</button>`;
    view.innerHTML = `<div class="${sec.cls}"><div class="crumbs">${App.backCrumb()} › ${App.selfCrumb(write ? 'Kanji schreiben' : 'Kanji-Quiz')}</div>
      <div class="page-head"><div class="titles"><h1>${write ? 'Kanji schreiben <span class="jp-title">書</span>' : 'Kanji-Quiz <span class="jp-title">問</span>'}</h1><p>${write ? `${wq.due.length} fällig · ${wq.fresh.length} neu in dieser Auswahl` : `${list.length} Kanji in der Auswahl`}</p></div></div>
      <div data-setup><div class="card"><div class="stack">
        ${write ? `<div class="row">${selects}</div>
        <div class="row">${stKeys.map(stChip).join('')}<span class="karten-sep"></span>
          <button class="chip ${q.star ? 'on' : ''}" data-q-star="${q.star ? '' : '1'}">${icon('star')} Nur gemerkte</button></div>`
    : `<div class="row between kq-filter"><div class="row" role="radiogroup" aria-label="Was kommt dran">${what(!onlyQueue, '', 'Frei üben', free.length, 'Alles aus der Auswahl')}${what(onlyQueue, '1', 'Lernschlange', learning.length, 'Nur was du gerade lernst – auch was heute nicht fällig ist')}</div>${chunkSelect()}</div>
        <div class="row kq-filter"><div class="row">${selects}</div><div class="row">${onlyQueue ? '' : stKeys.map(stChip).join('')}${App.starChip(q)}</div></div>`}
        ${write ? `<div class="karten-go">${goGroups(roundStart(wq, 'Wiederholen', true), learningBtn + freeBtn + chunkSelect())}</div>` : ''}
        <div class="small muted">${write ? 'Beim ersten Schreiben stufst du ein: Falsch, Richtig oder Kann ich schon.' : `${onlyQueue && !learning.length ? 'In dieser Auswahl ist gerade kein Kanji in der Lernschlange.' : 'Tippe unten auf eine Quizart, dann geht es los.'} Nichts hier ändert deinen Lernstand. Mit dem Stift übst du unter <a href="#/ueben/kanji">Kanji schreiben</a>.`}</div>
        ${locked ? lockedHint(locked) : ''}</div></div>${write ? '' : quizCards(can)}</div>
      <div data-stage style="margin-top:16px"></div></div>`;
    // Feste Liste in Runden („pro Runde“), bis alles einmal dran war – wie „Frei üben“ bei den Karteikarten
    const chunks = (ks, kind = mode) => {
      const rest = App.shuffle(asQs(ks, kind));
      const go = () => { App.startRound(view); runKanjiQuiz(view.querySelector('[data-stage]'), pool, kind, null, null, rest.splice(0, chunkSize() || rest.length), rest.length ? go : null); };
      go();
    };
    const run = (queue) => { App.startRound(view); runKanjiQuiz(view.querySelector('[data-stage]'), pool, mode, queue, () => App.writeQueue(q)); };
    if (!write && !App.choosing && P.same(keptQuiz, location.hash)) {
      const k = keptQuiz;
      App.setOrigin(k.origin);
      view.querySelector('[data-setup]').hidden = true;
      runKanjiQuiz(view.querySelector('[data-stage]'), k.pool, k.mode, null, null, null, k.nextChunk, k);
    }
    if (write) {
      view.querySelector('[data-go]').onclick = () => chunks(free);
      view.querySelector('[data-learning]').onclick = () => chunks(learning);
    } else view.querySelectorAll('[data-quiz]').forEach((b) => (b.onclick = () => chunks(list, b.dataset.quiz)));
    bindChunk(view);
    if (write) bindRoundStart(view, wq, q.round || q.auto, run); else nextRound = null;
  }

  // queue (nur „schreiben“): Lernrunde nach Schreib-Plan – falsch Geschriebenes kommt in derselben Runde noch einmal
  // ohne queue = freie Zufallsrunde (alle drei Arten): nichts wird bewertet, der Lernstand bleibt unberührt – wie „Frei üben“ bei den Karteikarten
  // free (nur „schreiben“): feste Liste statt 10 zufälliger – „Lernschlange üben“; ebenfalls ohne Bewertung, Falsches kommt noch einmal
  // nextChunk: noch etwas übrig von „Frei üben“ / „Lernschlange üben“ – der Abschluss bietet die nächste Runde an
  // ähnlich aussehende Kanji fürs Quiz „Kanji → Bedeutung“ und „Bedeutung → Kanji“: erst bei Bedarf geladen, ohne Datei geht es zufällig weiter
  let lookalike = null, lookalikeLoading = null;
  const lookalikeLoad = () => (lookalike ? Promise.resolve(lookalike) : (lookalikeLoading = lookalikeLoading || App.loadScript('packs/lookalike-index.js').then(() => (lookalike = window.KANJI_LOOKALIKE || {})).catch(() => { lookalikeLoading = null; return null; })));
  // back: gemerkte Quizrunde – dieselben Fragen und Antworten, dieselbe Stelle
  function runKanjiQuiz(stage, pool, mode, queue, more, free, nextChunk, back) {
    const ownMeaning = new Map(); // Zeichen → Bedeutung aller eigenen Kanji (nicht nur der Auswahl)
    if (mode === 'read' || mode === 'pick') App.itemsOf('kanji').forEach((k) => { const t = App.meaning(k).text; if (k.char && t && !ownMeaning.has(k.char)) ownMeaning.set(k.char, t); });
    // für „Wort → Lesung“ die Beispielwörter sammeln
    const words = mode === 'reading' ? quizWords()(pool) : [];
    const qs = back ? back.qs : queue ? queue.slice() : free ? App.shuffle(free) : mode === 'reading' ? App.shuffle(words).slice(0, 10) : App.shuffle(pool).slice(0, 10);
    let i = back ? back.i : 0, score = 0;
    let pending = null; // Bewertungs-Klick des offenen Kanji
    let last = null; // { i, score, snap, order, waits } – „Rückgängig“ holt das zuletzt bewertete Kanji zurück
    const waits = new Map(); // falsch Geschriebenes: ab wann es wieder dran sein darf (App.roundCount.pick)
    let earlyTold = false;
    const undoBtn = () => (last ? `<button class="btn btn-sm btn-ghost" data-kundo title="Letzte Bewertung zurücknehmen">${icon('undo')} Rückgängig</button>` : '');
    const undo = async () => {
      const l = last;
      last = null;
      if (l.snap) await App.srsRestore(l.snap);
      qs.splice(0, qs.length, ...l.order); waits.clear(); l.waits.forEach((v, k) => waits.set(k, v));
      ({ i, score } = l);
      next();
    };
    stage.addEventListener('click', (e) => { if (e.target.closest('[data-kundo]') && last) undo(); });
    let open = false; // Kanji aufgelöst bzw. Antwort gewählt – Vergleichen zeigt es dann gleich offen
    App.screenItem = () => qs[i] || null; // fürs Forum: „Diese Karte anhängen“
    App.screenOpen = () => open;
    App.onLeave(() => { App.screenItem = null; App.screenOpen = null; });
    // Die drei Quizarten zum Antippen merken sich jede Antwort: „Vorige Frage“ zeigt sie aufgelöst, am Ende steht, was verwechselt wurde
    const KL = App.kanjiLogic, choice = mode !== 'write', log = back ? back.log : [];
    if (choice) {
      keptQuiz = null;
      const hash = location.hash, origin = App.origin(); // jetzt festhalten: beim Verlassen steht schon die neue Adresse
      // Mitten in der Runde bleibt die Stelle immer gemerkt, die Auswertung nur, wenn man von dort ein Kanji öffnet
      App.onLeave(() => { if (log.some((x) => x && x.pick != null) && (i < qs.length || location.hash.startsWith('#/kanji/'))) keptQuiz = { hash, origin, pool, mode, qs, log, i, nextChunk }; });
    }
    const prevBtn = () => (i > 0 ? `<button class="btn btn-sm btn-ghost" data-prev title="Die vorige Frage noch einmal ansehen">${icon('back')} Vorige Frage</button>` : '');
    const bindPrev = () => { const b = stage.querySelector('[data-prev]'); if (b) b.onclick = () => { i--; next(); }; };
    const quizHead = () => `<div class="kq-head small muted"><span>${prevBtn()}</span><span>${i + 1} / ${qs.length}</span></div>`;
    // Bedeutung eines Kanji: eigene Karte, sonst Kanji-Index (Deutsch, zur Not Englisch) – die falschen dürfen auch unbekannte Kanji sein
    const ix = (c) => KL.entry(window.KANJI_INDEX, c) || { de: '', en: '' };
    const ownText = (k, c) => (c === k.char ? App.meaning(k).text : ownMeaning.get(c) || '');
    const charMeaning = (k, c) => { const t = ownText(k, c) || ix(c).de; return t ? esc(t) : App.meaningHtml({ en: ix(c).en.split(';')[0] }); };
    const readings = (k) => `<div lang="ja">${esc((k.on || []).join('、'))} · ${esc((k.kun || []).map(KL.kunText).join('、'))}</div>`;
    // Gefragtes und angetipptes Kanji einer Frage; bei „Wort → Lesung“ das Wort zur angetippten Lesung und die Kanji beider Wörter
    const wordOf = (a) => words.find((y) => JP.kana(y.w.jp) === a.pick);
    const asked = (x) => (mode === 'reading' ? KL.kanjiChars(JP.plain(x.w.jp)) : [x.char]);
    const picked = (x, a) => {
      if (mode === 'pick') return [a.pick];
      if (mode === 'reading') { const o = wordOf(a); return o ? KL.kanjiChars(JP.plain(o.w.jp)) : []; }
      const c = KL.meaningChar(a.pick, (lookalike || {})[x.char] || '', (y) => ownMeaning.get(y), ownMeaning.keys());
      return c ? [c] : [];
    };
    const entryLink = (c, cls) => `<a class="${cls}" lang="ja" href="${App.link({ type: 'kanji', char: c })}" title="Eintrag öffnen" aria-label="Eintrag ${esc(c)} öffnen">${esc(c)}</a>`;
    const entryBtns = (x, a) => {
      const ok = asked(x), no = a.pick === a.right ? [] : picked(x, a).filter((c) => !ok.includes(c));
      return ok.length ? `<div class="row kq-open"><span class="small muted">Eintrag öffnen:</span>${ok.map((c) => entryLink(c, 'btn ok')).join('')}${no.map((c) => entryLink(c, 'btn no')).join('')}</div>` : '';
    };
    // a = Eintrag im log; solve() ergänzt die Karte und liefert die Zeile zur Auflösung
    const bindQuiz = (a, solve) => {
      const btns = Array.from(stage.querySelectorAll('[data-o]'));
      const show = () => {
        open = true;
        btns.forEach((x) => { x.disabled = true; if (x.dataset.o === a.right) x.style.background = 'var(--matcha-soft)'; else if (x.dataset.o === a.pick) x.style.background = 'var(--shu-soft)'; });
        stage.querySelector('[data-fb]').innerHTML = `${solve()}${entryBtns(qs[i], a)}<div class="row" style="justify-content:center;margin-top:10px">${a.pick === a.right ? '' : `<button class="btn btn-ghost" data-redo title="Verklickt? Antwort zurücknehmen und neu wählen">${icon('undo')} Rückgängig</button>`}<button class="btn btn-primary" data-n>Weiter ${icon('next')}</button></div>`;
        stage.querySelector('[data-n]').onclick = () => { i++; next(); };
        const redo = stage.querySelector('[data-redo]');
        if (redo) redo.onclick = () => { a.pick = null; next(); };
      };
      btns.forEach((b) => (b.onclick = () => { a.pick = b.dataset.o; show(); }));
      bindPrev();
      if (a.pick != null) show();
    };
    // Auswertung: links das gefragte Kanji (Wort), rechts das, womit es verwechselt wurde
    const mixHtml = () => {
      const bad = KL.quizWrong(log);
      if (!bad.length) return '<p class="muted" style="margin-top:18px">Nichts verwechselt.</p>';
      const side = (cls, big, text) => `<div class="kq-side ${cls}">${big}<span class="small">${text}</span></div>`;
      const word = (w) => `<span class="kq-mix-w" lang="ja">${JP.ruby(w.jp)}</span>`;
      const links = (list) => `<span class="kq-links">${list.map((c) => entryLink(c, 'btn btn-sm')).join('')}</span>`;
      const rows = bad.map((n) => {
        const x = qs[n], a = log[n];
        if (mode === 'reading') {
          const o = wordOf(a);
          return side('ok word', word(x.w), App.meaningHtml(x.w) + links(asked(x))) + (o ? side('no word', word(o.w), App.meaningHtml(o.w) + links(picked(x, a))) : side('no', `<span class="kq-mix-w" lang="ja">${esc(a.pick)}</span>`, ''));
        }
        const c = picked(x, a)[0];
        return side('ok', entryLink(x.char, 'kq-mix-k'), charMeaning(x, x.char)) + side('no', c ? entryLink(c, 'kq-mix-k') : '', mode === 'pick' ? charMeaning(x, c) : esc(a.pick));
      });
      return `<div class="kq-mix"><h3>Verwechselt (${bad.length})</h3><div class="small muted">Tippe auf ein Kanji, um seinen Eintrag zu öffnen.</div><div class="kq-mix-row small muted"><span>Gefragt war</span><span>Deine Antwort</span></div>${rows.map((r) => `<div class="kq-mix-row">${r}</div>`).join('')}</div>`;
    };
    const next = () => {
      if (i >= qs.length) {
        const pts = choice ? KL.quizScore(log) : score;
        stage.innerHTML = `<div class="card pad-lg" style="text-align:center;max-width:640px;margin:0 auto"><div class="score-ring">${pts} / ${qs.length}</div><h2>${pts >= qs.length * 0.8 ? 'すごい！' : 'がんばって！'}</h2>${mode === 'write' && (queue || free) ? `<p class="muted">${qs.length > (queue || free).length ? 'Falsch Geschriebenes kam in dieser Runde später noch einmal dran.' : 'Alles auf Anhieb richtig geschrieben.'}</p>` : ''}<div class="row" style="justify-content:center;margin-top:14px">${undoBtn()}${choice ? prevBtn() : ''}${App.backBtn('Zur Übersicht')}${queue ? roundEnd(more(), true) : nextChunk ? '<button class="btn" data-choice>Zur Auswahl</button><button class="btn btn-primary" data-again>Nächste Runde</button>' : '<button class="btn btn-primary" data-choice>Zur Auswahl</button>'}</div>${choice ? mixHtml() : ''}</div>`;
        bindPrev();
        if (!queue) stage.querySelector('[data-choice]').onclick = () => App.toChoice();
        if (!queue && nextChunk) stage.querySelector('[data-again]').onclick = () => nextChunk();
        bindRoundEnd(stage);
        return;
      }
      if (RC.pick(qs, i, (x) => waits.get(x), Date.now()).early && !earlyTold) { earlyTold = true; App.toast('Kommt etwas früher als geplant – sonst wäre die Runde schon zu Ende'); }
      const cur = qs[i];
      open = false;
      if (mode === 'write') {
        stage.innerHTML = `<div class="card pad-lg"><div class="row between"><div><div class="small muted">${undoBtn()} Kanji ${i + 1} / ${qs.length}${queue ? '' : ' · freies Üben'} – schreibe:${queue && W.isFirst(S.srs, cur.id) ?' <span class="badge">erster Versuch</span>' : ''}</div><div class="ex-prompt">${App.meaningHtml(cur, true)}</div>
          <div class="muted" lang="ja">${esc((cur.kun || []).map(App.kanjiLogic.kunText).concat(cur.on || []).slice(0, 4).join('、'))}</div></div></div>
          <div class="kanji-stage quiz-stage" style="margin-top:14px"><div data-sol class="stroke-box" style="display:grid;place-items:center;min-height:240px;color:var(--muted)">?</div><div data-pad></div></div>
          <div class="row" style="margin-top:14px" data-btns><button class="btn btn-primary" data-show>${icon('eye')} Auflösen</button></div></div>`;
        const pad = App.stroke.pad(stage.querySelector('[data-pad]'), cur.char, { template: false, quiz: true });
        padButtons(stage);
        stage.querySelector('[data-show]').onclick = () => {
          open = true;
          pad.then((p) => p.reveal());
          App.stroke.animator(stage.querySelector('[data-sol]'), cur.char);
          if (!queue) { stage.querySelector('[data-btns]').innerHTML = `${freeBtns(cur.id)}<a class="btn btn-ghost" href="${App.link(cur)}" target="_blank">Kanji öffnen</a>`; return; }
          stage.querySelector('[data-btns]').innerHTML = `<button class="btn" style="background:var(--shu-soft)" data-r="0">✗ Falsch · ${againTxt(cur.id, 0)}</button><button class="btn" style="background:var(--${W.isFirst(S.srs, cur.id) ? 'ai' : 'matcha'}-soft)" data-r="2">✓ Richtig${W.isMarkedKnown(S.srs, cur.id) ? '' : ` · ${againTxt(cur.id, 2)}`}</button>${W.isFirst(S.srs, cur.id) ? `<button class="btn" style="background:var(--matcha-soft)" data-r="known" title="Als gelernt einstufen – wird beim Schreiben nicht mehr abgefragt">${icon('check')} Kann ich schon</button>` : ''}<a class="btn btn-ghost" href="${App.link(cur)}" target="_blank">Kanji öffnen</a>`;
        };
      } else if (mode === 'pick') {
        const m = (c) => [ownText(cur, c), ix(c).de, ix(c).en].join(';'); // zum Vergleichen: deutsch und englisch, damit keine zweite Antwort stimmt
        const a = log[i] || (log[i] = { right: cur.char, pick: null, opts: App.shuffle([cur.char].concat(KL.lookalikeChars(cur.char, lookalike || {}, m, Array.from(ownMeaning.keys()), 3, App.shuffle))) });
        stage.innerHTML = `<div class="card pad-lg kq-pick">${quizHead()}
          <div class="ex-prompt">${App.meaningHtml(cur, true)}</div>
          <div class="kq-opts">${a.opts.map((o) => `<button class="btn" data-o="${esc(o)}"><span class="kq-char" lang="ja">${esc(o)}</span><span class="small kq-de" data-de></span></button>`).join('')}</div><div data-fb></div></div>`;
        // aufgelöst: unter jedem Kanji steht seine Bedeutung – so lernt man die Verwechsler gleich mit
        bindQuiz(a, () => { stage.querySelectorAll('[data-o]').forEach((x) => { x.querySelector('[data-de]').innerHTML = charMeaning(cur, x.dataset.o); }); return readings(cur); });
        return;
      } else {
        const correct = mode === 'reading' ? JP.kana(cur.w.jp) : App.meaning(cur).text;
        // Kanji → Bedeutung: falsche Antworten möglichst von Kanji, die ähnlich aussehen (packs/lookalike-index.js)
        const wrong = () => (mode === 'reading' ? Array.from(new Set(App.shuffle(words.filter((x) => JP.kana(x.w.jp) !== correct && !(cur.w.also || []).includes(JP.kana(x.w.jp))).map((x) => JP.kana(x.w.jp))))).slice(0, 3)
          : App.kanjiLogic.lookalikeWrong(correct, (lookalike || {})[cur.char] || '', (c) => ownMeaning.get(c) || '', pool.filter((x) => x !== cur).map((x) => App.meaning(x).text), 3, App.shuffle));
        const a = log[i] || (log[i] = { right: correct, pick: null, opts: App.shuffle([correct].concat(wrong())) });
        stage.innerHTML = `<div class="card pad-lg" style="max-width:720px;margin:0 auto;text-align:center">${quizHead()}
          <div style="font-family:${mode === 'reading' ? 'var(--font-jp)' : 'var(--font-kanji)'};font-size:${mode === 'reading' ? 54 : 110}px;line-height:1.3" lang="ja">${esc(mode === 'reading' ? JP.plain(cur.w.jp) : cur.char)}</div>
          <div class="kq-ans">${a.opts.map((o) => `<button class="btn" style="min-height:64px;font-size:18px" data-o="${esc(o)}" ${mode === 'reading' ? 'lang="ja"' : ''}>${esc(o)}</button>`).join('')}</div><div data-fb style="margin-top:12px"></div></div>`;
        bindQuiz(a, () => (mode === 'reading' ? `<div lang="ja" style="font-size:20px">${JP.ruby(cur.w.jp)} – ${App.meaningHtml(cur.w)}</div>` : readings(cur)));
        return;
      }
      if (pending) stage.removeEventListener('click', pending);
      stage.addEventListener('click', pending = async function h(e) {
        const b = e.target.closest('[data-r]'); if (!b) return;
        stage.removeEventListener('click', h);
        pending = null;
        const known = b.dataset.r === 'known'; // Einstufung beim ersten Versuch: gilt als gelernt
        const g = known ? 2 : +b.dataset.r;
        last = { i, score, snap: queue ? App.srsSnap([W.id(cur.id)]) : null, order: qs.slice(), waits: new Map(waits) };
        if (g) score++;
        if (queue) await (known ? App.markWriteKnown(cur.id) : App.gradeWrite(cur.id, g));
        if ((queue || free) && !g) { RC.later(qs, i + 1, cur); waits.set(cur, Date.now() + RC.WAIT); }
        i++; next();
      });
    };
    // schon geladen: sofort zeichnen (beim Fortsetzen über die Leiste muss die Runde gleich dastehen)
    if ((choice && mode !== 'reading' && !lookalike) || (mode === 'pick' && !window.KANJI_INDEX)) Promise.all([lookalikeLoad(), mode === 'pick' ? App.kanjiIndex() : null]).then(() => { if (stage.isConnected) next(); }); else next();
  }
})(window.App);
