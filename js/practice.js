/* Nihongo Techō – Üben: Karteikarten (SRS), Übersetzungsübungen, Kanji-Quiz */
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
  // Neues bremsen (write-logic.js): Tagesgrenze für alle neuen Karten zusammen + Stopp ab vielen offenen Wiederholungen
  const brakeAt = () => (S.settings.reviewBrake == null ? 80 : +S.settings.reviewBrake);
  App.newBudget = () => W.newBudget(S.srs, Date.now(), S.settings.newPerDay, App.dueCount(), brakeAt());
  App.newLeft = () => App.newBudget().left;
  // Kurzer Hinweis, warum gerade nichts Neues kommt (leer, wenn Neues geht oder ohnehin nichts wartet)
  App.newHint = (waiting) => {
    const b = App.newBudget();
    if (!waiting || b.left) return '';
    return b.braked ? `🌱 Erst aufholen: ${App.dueCount()} Wiederholungen sind offen. Neues gibt es wieder, sobald es weniger als ${brakeAt()} sind.`
      : `🌱 Heute sind schon ${b.used} neue Karten dazugekommen – morgen geht es weiter.`;
  };
  const lessonNum = (it) => (it.lesson === '' || it.lesson == null || isNaN(+it.lesson)) ? null : +it.lesson;
  const maxLessonOptions = (cur) => Array.from({ length: 12 }, (_, i) => i + 1).map((l) => `<option value="${l}" ${+cur === l ? 'selected' : ''}>bis Lektion ${l}</option>`).join('');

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
  // Übersicht
  // =========================================================
  App.route('/ueben', (view) => {
    const sec = App.SECTIONS.practice;
    const due = App.dueCount();
    const wDue = kanjiFocus() === 'read' ? 0 : App.writeQueue().due.length;
    view.innerHTML = `<div class="${sec.cls}">${App.pageHead(sec, 'Wiederholen, übersetzen, schreiben – alles passend zu deinem Niveau und aus deinen eigenen Inhalten.', `<a class="btn" href="#/lernweg">${icon('map')} So läuft das Lernen</a>`)}
      ${externStrip()}<div class="section-title">In der App</div><div class="practice-home">
        <a class="mode-card sec-practice" href="#/ueben/heute${due ? '?auto=1' : ''}"><span class="k">復</span><h3>Jetzt wiederholen</h3><span class="muted">Alles, was heute fällig ist, gemischt in einer Runde – Vokabeln, Kanji & Ausdrücke.</span>${due ? `<span class="badge count">${due} fällig</span>` : '<span class="badge">für heute alles wiederholt</span>'}</a>
        <a class="mode-card sec-practice" href="#/ueben/karten"><span class="k">札</span><h3>Karteikarten</h3><span class="muted">Einzeln nach Art, Lektion oder Quelle: wiederholen, Neues lernen oder frei üben.</span></a>
        ${!App.checkOn() ? '' : `<a class="mode-card sec-vocab" href="#/ueben/einstufen"><span class="k">確</span><h3>Einstufen</h3><span class="muted">Vokabeln, Kanji &amp; Ausdrücke: Kenne ich das? In Runden prüfen, was du schon kannst und was in die Lernschlange kommt.</span>${(() => { const n = App.vocabCounts().unchecked + App.vocabCounts(App.itemsOf('phrase')).unchecked + App.vocabCounts(App.itemsOf('kanji').filter((k) => k.char !== '々')).unchecked + W.activeCounts(App.itemsOf('vocab').concat(App.itemsOf('phrase')), S.srs, App.needsCheck).unchecked; return n ? `<span class="badge">${n} ungeprüft</span>` : ''; })()}</a>`}
        <a class="mode-card sec-grammar" href="#/ueben/konjugieren"><span class="k">活</span><h3>Konjugieren</h3><span class="muted">Formen von Verben und Adjektiven selbst bilden – welche, wählst du aus.</span></a>
      </div>
      <div class="section-title">Weitere Übungen</div><div class="practice-home">
        <a class="mode-card sec-grammar" href="#/ueben/saetze"><span class="k">訳</span><h3>Übersetzen</h3><span class="muted">Sätze aus deinen Grammatik- und Vokabelbausteinen – nur mit dem, was du schon kennst.</span></a>
        <a class="mode-card sec-grammar" href="#/ueben/luecken"><span class="k">助</span><h3>Lückensätze</h3><span class="muted">Welche Partikel gehört in die Lücke? Mehrere Sätze auf einer Seite, Partikeln aus der Wortbank hineinziehen.</span></a>
        <a class="mode-card sec-kanji" href="#/ueben/kanji"><span class="k">書</span><h3>Kanji-Quiz</h3><span class="muted">Bedeutung sehen → mit dem Stift schreiben, oder Lesungen erkennen.</span>${wDue ? `<span class="badge count">${wDue} zu schreiben</span>` : ''}</a>
        <a class="mode-card sec-kanji" href="#/ueben/kana"><span class="k">あ</span><h3>Kana schreiben</h3><span class="muted">Hiragana und Katakana: Strichfolge ansehen, nachspuren, dann aus dem Kopf schreiben.</span>${(() => { const n = App.kanaQueue().due.length; return n ? `<span class="badge count">${n} fällig</span>` : ''; })()}</a>
        <a class="mode-card sec-practice kimon-card" href="#/ueben/kimon"><span class="k">${App.KIMON_ICON || '鬼'}</span><h3>Kimon 鬼門</h3><span class="muted">Das Dämonentor: deine hartnäckigsten Wörter – die du am häufigsten nicht gewusst hast. Ansehen und gezielt üben.</span>${(() => { const n = App.kimon ? App.kimon.count() : 0; return n ? `<span class="badge count">${n} ${n === 1 ? 'Dämon' : 'Dämonen'}</span>` : ''; })()}</a>
        <a class="mode-card sec-practice" href="#/pruefung"><span class="k">試</span><h3>Prüfungen</h3><span class="muted">Wie ein kleiner JLPT: Vokabeln, Grammatik, Hören und Kanji – je Lektion und Stufe, frei ab 85 % „kann ich“.</span>${(() => { const n = App.examLogic.STAGES.filter((s) => App.exam.status(s.key).state === 'open').length; return n ? `<span class="badge count">${n} bereit</span>` : ''; })()}</a>
      </div></div>`;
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
    return items;
  };
  // Lernrunde einer Auswahl: fällige Karten (älteste zuerst) oder neue Karten in Lernreihenfolge – nie beides in einer Runde. Auch für die Kacheln der Startseite.
  const newMax = (q) => Math.min(q.fresh.length, App.newLeft());
  App.roundSize = (q) => W.round(q, App.newLeft()).length;
  // Neues kommt nur auf ausdrücklichen Klick: eigener Knopf vor der Runde und auf dem Abschlussbildschirm
  let nextRound = null;
  // Geparkte Kartenrunde (nur im Speicher): über „Eintrag öffnen“ verlassen, die Leiste oben führt zurück (main.js)
  let parked = null;
  App.parkedRound = () => parked;
  App.dropParked = () => { parked = null; };
  // Lernstand der Karte in ihrer Richtung; Konjugieren übt Formen und hängt nicht am „Kann ich“ des Worts
  const cardKnown = (e) => e.kind !== 'conj' && W.isKnown(S.srs.get(e.kind === 'read' ? e.it.id : W.id(e.it.id)));
  // Auf der Seite der geparkten Runde: Herkunft wiederherstellen und den Stand zum Fortsetzen liefern
  const unseen = (list) => list.filter((e) => !e.rep).length; // noch nicht dran gewesene Karten (für die Zählung beim Fortsetzen)
  const takeParked = () => {
    if (!P.same(parked, location.hash)) return null;
    const p = parked, r = P.revive(p, (id) => App.item(id) || App.kanaLogic.item(id), cardKnown); // Kana stehen nicht in der Sammlung
    parked = null;
    nextRound = null;
    App.setOrigin(p.origin);
    return r.entries.length ? Object.assign(r, { opts: p.opts, run: p.run || 0, bonusDone: p.bonusDone || 0, cnt: p.cnt && RC.drop(p.cnt, unseen(p.entries) - unseen(r.entries)) }, r.open ? { suggest: p.suggest, picked: p.picked } : {}) : null;
  };
  const resumeCards = (view, r) => { view.querySelector('[data-setup]').hidden = true; runCards(view.querySelector('[data-stage]'), r.entries, r.opts, r); };
  // mid: weiterer Knopf zwischen „Wiederholen“ und „Neue lernen“ (Karteikarten: „Lernschlange üben“)
  const roundStart = (q, dueLabel, mid = '') => `<button class="btn ${q.due.length || !newMax(q) ? 'btn-primary' : ''}" data-round="due" ${q.due.length ? '' : 'disabled'}>${icon('play')} ${dueLabel} (${q.due.length} fällig)</button>${mid}
          <button class="btn ${q.due.length || !newMax(q) ? '' : 'btn-primary'}" data-round="new" ${newMax(q) ? '' : 'disabled'}>${icon('plus')} Neue lernen (${newMax(q)} neu)</button>${App.newHint(q.fresh.length) ? `<div class="small muted" data-new-hint style="flex-basis:100%">${App.newHint(q.fresh.length)}</div>` : ''}`;
  const roundEnd = (q) => `${q.due.length ? `<button class="btn btn-primary" data-round="due">${icon('play')} Weiter wiederholen (${q.due.length})</button>` : ''}${newMax(q) ? `<button class="btn ${q.due.length ? '' : 'btn-primary'}" data-round="new">${icon('plus')} Jetzt ${newMax(q)} neue lernen</button>` : App.newHint(q.fresh.length) ? `<div class="small muted" data-new-hint>${App.newHint(q.fresh.length)}</div>` : ''}`;
  const bindRoundEnd = (stage) => stage.querySelectorAll('[data-round]').forEach((b) => (b.onclick = () => { nextRound = b.dataset.round; App.render(); }));
  // Knöpfe der Auswahl verdrahten; Direktstart (Startseite) oder Wunsch vom Abschlussbildschirm löst gleich aus
  // auto: 'due' | 'new' = genau diese Runde (ist dafür nichts da, startet nichts) · sonst wahr = Fälliges, ohne Fälliges Neues
  const bindRoundStart = (view, q, auto, run) => {
    const kind = nextRound || (['due', 'new'].includes(auto) ? auto : auto ? (q.due.length ? 'due' : 'new') : '');
    nextRound = null;
    view.querySelectorAll('[data-setup] [data-round]').forEach((b) => (b.onclick = () => run(W.round(q, App.newLeft(), b.dataset.round))));
    const b = kind && view.querySelector(`[data-setup] [data-round="${kind}"]`);
    if (b && !b.disabled) b.click();
  };
  const learnOrder = (a, b) => (lessonNum(a) ?? 99) - (lessonNum(b) ?? 99) || App.ord(a) - App.ord(b);
  // Kanji schreiben hat einen eigenen Lernstand: fällig nach dem Schreib-Plan, neu = freigeschaltet, geschrieben noch nie.
  // Woher die neuen kommen, steht in den Einstellungen (Genki · JLPT N5 · WaniKani · alles zusammen); ein ausdrücklicher
  // Filter der Ansicht (Quelle, Lektion, Niveau …) geht vor. Gilt nur für einzelne Kanji – Vokabeln sind nie betroffen.
  const WK = App.wkLogic;
  const wkCtx = () => ({ state: App.wk.state, wkLevels: S.settings.wkLevels || [], isN5: (it) => App.levelMatch(it, 'N5') });
  const readUnlocked = (it) => W.unlocked(S.srs, it.id);
  App.writeSource = () => (WK.SOURCES.includes(S.settings.writeSource) ? S.settings.writeSource : 'all');
  App.writeUnlocked = (it, source = 'all') => WK.unlocked(source, it, wkCtx(), readUnlocked);
  // Warum ein Kanji noch nicht zum Schreiben drankommt ('' = es kommt dran) – für die Kanji-Seite
  App.writeWhy = (it) => {
    const src = App.writeSource(), ctx = wkCtx(), wi = App.wk.info(it.char);
    if (!WK.inSource(src, it, ctx)) return src === 'wk' ? 'gehört zu keinem freigeschalteten WaniKani-Level' : 'gehört nicht zur Quelle, die in den Einstellungen fürs Schreiben gewählt ist';
    if (WK.unlocked(src, it, ctx, readUnlocked)) return '';
    const master = wi && wi.on ? `sobald es bei WaniKani Master ist (jetzt: ${wi.name})` : '';
    return 'kommt dran, ' + (src === 'wk' ? master : master ? 'sobald du es lesen kannst oder ' + master : 'sobald du es lesen kannst');
  };
  App.writeQueue = (q = {}) => {
    const filtered = ['src', 'l', 'g', 'star', 'mark', 'lvl'].some((k) => q[k]);
    const source = filtered ? 'all' : App.writeSource();
    const ctx = wkCtx();
    const all = cardFilter(Object.assign({}, q, { type: 'kanji' }));
    const items = all.filter((i) => WK.inSource(source, i, ctx)).sort(WK.compare(source, ctx, learnOrder));
    const unlocked = (i) => WK.unlocked(source, i, ctx, readUnlocked);
    return Object.assign({ items, unlocked }, W.queue(items, S.srs, W.dayEnd(Date.now()), unlocked, all));
  };
  // Vokabeln und Ausdrücke aktiv (Deutsch → Japanisch) haben ebenfalls einen eigenen Lernstand: neu ist, was lesbar, aber noch nicht in der Aktiv-Lernschlange ist
  App.activeQueue = (q = {}) => {
    const items = cardFilter(Object.assign({}, q, { type: q.type === 'phrase' ? 'phrase' : 'vocab' })).sort(learnOrder);
    return Object.assign({ items }, W.activeQueue(items, S.srs, W.dayEnd(Date.now()), App.needsCheck));
  };
  App.activeStatus = (it) => W.activeStatus(S.srs, it, App.needsCheck);
  // Kartenrichtung: bei Kanji mit Schwerpunkt Schreiben ist „Bedeutung → schreiben“ der Standard
  const cardDir = (q) => q.dir || ((q.type === 'kanji' && kanjiFocus() === 'write') ? 'de' : 'jp');
  App.cardQueue = (q = {}) => {
    const type = q.type || 'vocab';
    if (type === 'kanji' && cardDir(q) === 'de') return App.writeQueue(q);
    if (W.direct(type) && cardDir(q) === 'de') return App.activeQueue(Object.assign({}, q, { type }));
    const items = cardFilter(q);
    // Grammatik wird nicht abgefragt (nur der Haken von Hand): keine Runden, Karteikarten nur frei
    if (type === 'grammar') return { items, due: [], fresh: [] };
    const now = W.dayEnd(Date.now()); // fällig gilt für den ganzen Tag
    const due = W.readDue(items, S.srs, now);
    // Neu ist, was noch nicht in der Lernschlange ist. Vokabeln/Ausdrücke: alles Ungeprüfte – „neue lernen“ holt es auch ohne Einstufen.
    // Kanji: nur die Lernschlange (ungeprüfte erst einstufen; eigene liegen dort ohne Einstufung).
    const fresh = items.filter((i) => { const s = S.srs.get(i.id), st = App.vocabStatus(i.id); return !W.inQueue(s) && (st === 'learn' || (st === 'unchecked' && W.direct(i.type))); })
      .sort(learnOrder);
    return { items, due, fresh };
  };
  // „Jetzt wiederholen“ (Startseite): alles, was heute fällig ist, in einer gemischten Runde – Lesen, Aktiv, Ausdrücke und Kanji schreiben (Grammatik wird nicht abgefragt).
  // Der Kanji-Schwerpunkt aus den Einstellungen blendet wie überall die jeweils andere Seite aus. Neues kommt hier nie dazu.
  // pick(queue, kind): welche Einträge einer Art in die Runde kommen
  const mixParts = (pick) => {
    const focus = kanjiFocus();
    const part = (label, one, kind, q, extra) => { const list = pick(q, kind); return { label, one, n: list.length, entries: list.map((it) => Object.assign({ it, kind }, extra)) }; };
    return [
      part('Vokabeln', 'Vokabel', 'read', App.cardQueue({ dir: 'jp' }), { dir: 'jp' }),
      part('Vokabeln aktiv', 'Vokabel aktiv', 'active', App.activeQueue(), { dir: 'de' }),
      focus === 'write' ? null : part('Kanji', 'Kanji', 'read', App.cardQueue({ type: 'kanji', dir: 'jp' }), { dir: 'jp' }),
      focus === 'read' ? null : part('Kanji schreiben', 'Kanji schreiben', 'write', App.writeQueue(), { pad: true }),
      App.kanaQueue ? part('Kana schreiben', 'Kana schreiben', 'write', App.kanaQueue(), { pad: true }) : null, // js/kana.js
      part('Ausdrücke', 'Ausdruck', 'read', App.cardQueue({ type: 'phrase', dir: 'jp' }), { dir: 'jp' }),
      part('Ausdrücke aktiv', 'Ausdruck aktiv', 'active', App.activeQueue({ type: 'phrase' }), { dir: 'de' }),
    ].filter((x) => x && x.n);
  };
  App.todayParts = () => mixParts((q) => q.due);
  App.todayQueue = () => W.mixRound(App.todayParts().flatMap((x) => x.entries), App.shuffle);
  // „Meine Lernschlange üben“: alles, was im Wiederholungsplan steckt – dieselben Arten wie „Jetzt wiederholen“, nur ohne „heute fällig“.
  // Frei geübt: Lernstand und Termine bleiben, wie sie sind. Kanji schreiben: die ganze Schreib-Lernschlange, unabhängig von der Quelle für Neues.
  App.learningParts = () => mixParts((q, kind) => W.learning(kind === 'write' && !q.kana ? cardFilter({ type: 'kanji' }) : q.items, S.srs, kind));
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
      view.querySelector('[data-setup]').hidden = true;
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
        <p class="small muted" style="margin-top:14px">„Gesamt“ = alles, was bis dahin fällig ist, wenn du nichts wiederholst. Was du wiederholst, wird neu eingeplant – die Zahlen ändern sich also mit.</p>`,
    });
  };
  App.route('/ueben/heute', (view, p, q) => {
    const sec = App.SECTIONS.practice;
    const resume = takeParked();
    const parts = App.todayParts(), n = parts.reduce((a, x) => a + x.n, 0), tomorrow = App.dueTomorrow();
    const lParts = App.learningParts(), ln = lParts.reduce((a, x) => a + x.n, 0);
    const title = q.lernen && ln ? 'Meine Lernschlange üben' : 'Jetzt wiederholen';
    view.innerHTML = `<div class="${sec.cls}"><div class="crumbs">${App.backCrumb()} › ${title}</div>
      <div class="page-head"><div class="titles"><h1>${title} <span class="jp-title">復習</span></h1><p>${q.lernen && ln ? `Alles, was du gerade lernst, gemischt – ${learningSum(lParts)}. Ändert nichts an Lernstand und Terminen.` : n ? `Heute ${n === 1 ? 'ist 1 Karte' : `sind ${n} Karten`} dran: ${parts.map((x) => `${x.n} ${x.n === 1 ? x.one : x.label}`).join(' · ')}` : 'Für heute ist alles wiederholt.'}</p></div></div>
      <div class="card" data-setup><div class="row between"><div class="small muted">${n ? 'Alles gemischt in einer Runde.' : 'お疲れ様！'}${tomorrow ? ` Morgen ${tomorrow === 1 ? 'kommt 1 Karte' : `kommen ${tomorrow} Karten`} dazu.` : ''}</div>
        <div class="row">${n ? `<button class="btn btn-primary" data-round="due">${icon('shuffle')} Jetzt wiederholen (${n})</button>` : `<a class="btn" href="#/">Zur Startseite</a><a class="btn" href="#/ueben/karten">${icon('practice')} Karteikarten</a>`}${learningBtn(ln)}${ln ? chunkSelect() : ''}</div></div>
        ${ln ? `<div class="small muted" style="margin-top:8px">Meine Lernschlange üben: alles, was du gerade lernst, gemischt – ${learningSum(lParts)}. Ändert nichts an Lernstand und Terminen.</div>` : ''}</div>
      <div data-stage></div></div>`;
    if (resume) return resumeCards(view, resume);
    const go = view.querySelector('[data-round]');
    const auto = nextRound || q.auto;
    nextRound = null;
    view.querySelector('[data-learning]').onclick = () => runLearning(view, App.learningQueue(), {});
    bindChunk(view);
    // Schnellaktion „Lernschlange üben“ (Startseite): gleich alles gemischt starten
    if (q.lernen && ln) return view.querySelector('[data-learning]').click();
    if (!go) return;
    go.onclick = () => { view.querySelector('[data-setup]').hidden = true; runCards(view.querySelector('[data-stage]'), App.todayQueue(), { more: () => ({ due: App.todayQueue(), fresh: [] }) }); };
    if (auto) go.click();
  });
  App.route('/ueben/karten', (view, p, q) => {
    const sec = App.SECTIONS.practice;
    const resume = takeParked();
    const type = q.type || 'vocab';
    const cq = App.cardQueue(q), { items, due, fresh } = cq;
    const dir = cardDir(q), defDir = cardDir(Object.assign({}, q, { dir: '' }));
    const write = type === 'kanji' && dir === 'de';
    const active = W.direct(type) && dir === 'de';
    const isG = type === 'grammar'; // Grammatik: nur frei üben
    const unchecked = isG ? 0 : active ? items.filter((i) => App.activeStatus(i) === 'unchecked').length : items.filter((i) => i.char !== '々' && App.vocabStatus(i.id) === 'unchecked').length;
    const allOfType = App.itemsOf(type);
    const groups = type === 'phrase' ? Array.from(new Set(allOfType.map((x) => x.group))) : [];
    // Lernstand fürs freie Üben (q.st = 'unchecked|learn|known', leer = alle). Schreiben und Deutsch → Japanisch haben einen eigenen Lernstand.
    const stOf = (i) => { const s = write ? W.status(S.srs, i.id) : active ? App.activeStatus(i) : App.vocabStatus(i.id); return s === 'new' || s === 'locked' ? 'unchecked' : s; };
    const stKeys = isG ? ['unchecked', 'known'] : ['unchecked', 'learn', 'known'];
    const stOn = App.qList(q.st).filter((k) => stKeys.includes(k));
    const stN = {};
    items.forEach((i) => { const k = stOf(i); stN[k] = (stN[k] || 0) + 1; });
    const free = stOn.length ? items.filter((i) => stOn.includes(stOf(i))) : items;
    // Abkürzung „Lernschlange üben“: was du aus der Auswahl oben gerade lernst, auch wenn heute nichts fällig ist (Kanji schreiben: die Schreib-Lernschlange)
    const learning = isG ? [] : W.learning(write ? cardFilter(Object.assign({}, q, { type: 'kanji' })) : items, S.srs, write ? 'write' : active ? 'active' : 'read');
    const learningBtn = `<button class="btn" data-learning ${learning.length ? '' : 'disabled'} title="Alles aus der Auswahl, was du gerade lernst – auch was heute nicht fällig ist. Dein Lernstand bleibt, wie er ist">${icon('practice')} Lernschlange üben (${learning.length})</button>`;
    const stLabel = (k) => App.statusInfo({ type }, k).label;
    const stChip = (k) => {
      const cur = stOn.length ? stOn : stKeys, on = cur.includes(k);
      const next = on ? cur.filter((x) => x !== k) : cur.concat(k);
      const val = !next.length ? cur.join('|') : next.length === stKeys.length ? '' : stKeys.filter((x) => next.includes(x)).join('|');
      return `<button class="chip ${on ? 'on' : ''}" data-q-st="${val}">${esc(stLabel(k))} <span class="small">${stN[k] || 0}</span></button>`;
    };
    view.innerHTML = `<div class="${sec.cls}"><div class="crumbs">${App.backCrumb()} › Karteikarten</div>
      <div class="page-head"><div class="titles"><h1>Karteikarten <span class="jp-title">札</span></h1><p>${isG ? 'Grammatik wird nicht abgefragt – hier kannst du sie frei üben.' : `${due.length} fällig · ${fresh.length} neu in dieser Auswahl`}</p></div></div>
      <div class="card" data-setup><div class="stack">
        <div class="row"><div class="seg">${[['vocab', 'Vokabeln'], ['kanji', 'Kanji'], ['grammar', 'Grammatik'], ['phrase', 'Ausdrücke']].map(([k, l]) => `<button class="${type === k ? 'on' : ''}" data-q-type="${k === 'vocab' ? '' : k}">${l}</button>`).join('')}</div>
          <div class="seg">${(type === 'kanji' ? [['jp', 'Lesen', 'Kanji → Bedeutung'], ['de', 'Schreiben', 'Bedeutung → Kanji']] : [['jp', `JP ${FLAG.jp} → DE ${FLAG.de}`, 'Japanisch → Deutsch'], ['de', `DE ${FLAG.de} → JP ${FLAG.jp}`, 'Deutsch → Japanisch']]).map(([k, l, t]) => `<button class="${dir === k ? 'on' : ''}" data-q-dir="${k === defDir ? '' : k}" title="${t}">${l}</button>`).join('')}</div>
          ${App.sourceSelect(allOfType, q.src)}${App.lessonSelect(allOfType.filter((i) => App.srcMatch(i, q.src)), q.l)}${App.levelSelect(q.lvl)}${type === 'vocab' ? App.posSelect(q.pos) : ''}
          ${groups.length ? `<select class="input" data-q-select="g"><option value="">Alle Gruppen</option>${groups.map((g) => `<option ${q.g === g ? 'selected' : ''}>${esc(g)}</option>`).join('')}</select>` : ''}</div>
        <div class="row">${stKeys.map(stChip).join('')}<span class="karten-sep"></span>
          <button class="chip ${q.star ? 'on' : ''}" data-q-star="${q.star ? '' : '1'}">${icon('star')} Nur gemerkte</button></div>
        <div class="row between karten-go"><div class="row">${isG ? '' : roundStart(cq, 'Wiederholen', learningBtn)}
          <button class="btn ${isG ? 'btn-primary' : ''}" data-cram ${free.length ? '' : 'disabled'} title="Zählt nicht zur Lernschlange – dein Lernstand bleibt, wie er ist">${icon('shuffle')} Frei üben (${free.length})</button></div>
          ${chunkSelect()}</div>
        <div class="small muted">${isG ? 'Grammatik übst du frei. Den Haken „Kann ich“ setzt du selbst auf der Seite des Grammatikpunkts.' : 'Wiederholen und Neue lernen zählen für deinen Lernstand, Frei üben nicht.'}${write ? ' Hier schreibst du auf Papier – <a href="#/ueben/kanji">mit dem Stift in der App schreiben</a>.' : ''}</div>
        ${unchecked ? `<div class="row between karten-hint"><span>${unchecked} ${type === 'kanji' ? 'Kanji' : type === 'phrase' ? 'Ausdrücke' : 'Vokabeln'} sind ${active ? 'aktiv noch nicht eingestuft' : 'noch ungeprüft'}.</span>
          ${!App.checkOn() ? '' : `<a class="btn btn-sm" href="#/ueben/einstufen?${new URLSearchParams(Object.fromEntries(Object.entries({ type: type === 'vocab' ? '' : type, dir: active ? 'de' : '', src: q.src, l: q.l, lvl: q.lvl, pos: type === 'vocab' ? q.pos : '', g: type === 'phrase' ? q.g : '' }).filter(([, v]) => v)))}">${icon('check')} Einstufen</a>`}</div>` : ''}</div></div>
      <div data-stage></div></div>`;
    if (resume) return resumeCards(view, resume);
    const stage = view.querySelector('[data-stage]');
    const start = (queue, cram) => { view.querySelector('[data-setup]').hidden = true; runCards(stage, queue, { type, dir, cram, write, active, more: () => App.cardQueue(q) }); };
    // Frei üben: die ganze Auswahl in Runden, so groß wie „pro Runde“, bis alles einmal dran war
    view.querySelector('[data-cram]').onclick = () => runLearning(view, App.shuffle(free), { type, dir, write, active });
    if (!isG) view.querySelector('[data-learning]').onclick = () => runLearning(view, App.shuffle(learning), { type, dir, write, active });
    bindChunk(view);
    bindRoundStart(view, cq, q.round || q.auto, (queue) => start(queue, false));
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
        speak: JP.plain(it.pat.jp.split('|').join('')) };
    }
    if (dir === 'de' && it.slotLine) {
      return { front: `<div class="front de-front">${esc(it.de)}</div><div class="slot-line">${esc(it.slotLine)}</div>`,
        back: `<div class="ans jp" lang="ja">${JP.ruby(it.jp)}</div>${it.note ? `<div class="small muted">${esc(it.note)}</div>` : ''}`, speak: JP.plain(it.jp) };
    }
    const jpHtml = it.type === 'vocab' ? JP.wordRuby(it) : JP.ruby(it.jp);
    const reading = it.type === 'vocab' ? it.kana : JP.kana(it.jp);
    const ex = it.examples && it.examples[0];
    const extra = (it.type === 'vocab' ? App.accentHtml(it) + App.useHtml(it, true) : '') + (ex ? `<div style="margin-top:6px">${App.exampleHtml(ex)}</div>` : '') + (it.note ? `<div class="small muted">${esc(it.note)}</div>` : '');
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
  // ---------- Antwort auf Japanisch (Deutsch → Japanisch): aus · mit dem Stift · getippt – pro Gerät gemerkt ----------
  const AL = App.answerLogic;
  // say = Antwort sprechen: die App hört zu und prüft, was die Spracherkennung verstanden hat (nur wo der Browser das kann)
  const AMODES = [['off', 'eyeOff', 'Nur umdrehen, nichts schreiben'], ['pen', 'pen', 'Antwort mit dem Stift schreiben'], ['key', 'keyboard', 'Antwort tippen'], ['say', 'mic', 'Antwort sprechen – die App hört zu']];
  const canSay = () => App.dictate.supported();
  const answerMode = () => { const m = App.lsGet('answerMode'); return AMODES.some(([k]) => k === m) && (m !== 'say' || canSay()) ? m : 'off'; };
  // Konjugieren mit „Schreiben“: immer ein Antwortfeld (Stift oder Tastatur, „aus“ gibt es dort nicht)
  const conjWrite = (ent) => ent.kind === 'conj' && ent.answer === 'write';
  const answerable = (ent) => !ent.pad && (ent.bonus ? ent.bonus === 'schreiben' : conjWrite(ent) || (ent.kind !== 'conj' && ent.dir === 'de' && (ent.it.type === 'vocab' || ent.it.type === 'phrase')));
  const modeFor = (ent) => { const m = answerMode(); return ent.bonus && (m === 'off' || m === 'say') ? 'pen' : conjWrite(ent) && m === 'off' ? 'pen' : m; };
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
  App.writeKit = { padButtons, againTxt }; // auch für Kana schreiben (js/kana.js)
  // Lesungen der Kanji aus der Sammlung und dem Kanji-Index (wird beim ersten Antwortfeld geladen), um Mischungen wie 勉きょう zu erkennen
  let kIndex = null;
  const loadKanjiIndex = () => { if (!kIndex) App.kanjiIndex().then((x) => { kIndex = x; }); };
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
  const diffHtml = (d) => d.map((x) => (x.t === 'same' ? esc(x.s) : x.t === 'del' ? `<del>${esc(x.s)}</del>` : `<ins>${esc(x.s)}</ins>`)).join('');
  const verdictHtml = (r) => (r.ok
    ? `<div class="verdict ok">✓ Richtig${r.exact || !r.missing.length ? '' : ` – mit Kanji: <span lang="ja">${r.missing.map((c) => `<b>${esc(c)}</b>`).join(' ')}</span>`}</div>`
    : `<div class="verdict no">✗ Nicht ganz</div><div class="ans-diff" lang="ja">${diffHtml(r.diff)}</div>`);
  App.answerVerdictHtml = verdictHtml;

  // ---------- Bonus-Karten: kleine Übung mit dem Wort statt der Karteikarte (js/bonus-logic.js) ----------
  const BL = App.bonusLogic;
  const bonusOn = () => S.settings.bonusCards !== 'off';
  const bonusFit = (e) => (e.kind === 'read' || e.kind === 'active') && !e.pad && e.it && e.it.type === 'vocab';
  const bonusTypes = (it) => BL.options(it, { speak: JP.canSpeak() });
  const bonusTag = (type) => `<span class="bonus-badge">${icon('sparkle')} Bonus · ${esc(BL.INFO[type].label)}</span>`;
  const wordLine = (it) => `<div class="bonus-word" lang="ja">${JP.wordRuby(it)} <span lang="de">– ${App.meaningHtml(it)}</span></div>`;
  // Kartenseiten einer Bonus-Karte; einmal gewürfelt bleibt die Aufgabe (ent.bf), auch nach „Eintrag öffnen“
  const bonusFaces = (it, ent) => {
    const type = ent.bonus;
    if (ent.bf && ent.bf.type === type) return ent.bf.faces;
    let f = null;
    if (type === 'partikel') {
      const tasks = BL.particleTasks(it), t = tasks[Math.floor(Math.random() * tasks.length)];
      if (t) f = { front: `<div class="bonus-q">Welche Partikel fehlt?</div><div class="front bonus-sent" lang="ja">${JP.ruby(t.before)}<span class="bonus-gap">？</span>${JP.ruby(t.after)}</div>${t.de ? `<div class="muted">${esc(t.de)}</div>` : ''}`,
        back: `<div class="ans jp bonus-sent" lang="ja">${JP.ruby(t.jp)}</div>${wordLine(it)}`, speak: JP.plain(t.jp), choices: BL.particleChoices(t) };
    } else if (type === 'konj') {
      const forms = BL.conjForms(it), id = forms[Math.floor(Math.random() * forms.length)];
      if (id && App.conjFaces) { f = App.conjFaces(it, id, { answer: 'mc' }); f.front = `<div class="bonus-q">Bilde die Form</div>${f.front}`; }
    } else if (type === 'sprechen' || type === 'satz') {
      const ex = BL.sentence(it, type);
      if (ex && type === 'sprechen') f = { front: `<div class="bonus-q">${icon('speak')} Anhören und laut nachsprechen</div><div class="front bonus-sent" lang="ja">${JP.ruby(ex.jp)}</div>${ex.de ? `<div class="muted">${esc(ex.de)}</div>` : ''}`,
        back: `<div class="muted">Wie gut ging das Nachsprechen? Bewerte dich selbst.</div>${wordLine(it)}`, speak: JP.plain(ex.jp), autoplay: true };
      if (ex && type === 'satz') f = { front: `<div class="bonus-q">Sag den Satz auf Japanisch – laut oder im Kopf</div><div class="front de-front">${esc(ex.de)}</div><div class="small muted">mit <span lang="ja">${JP.wordRuby(it)}</span></div>`,
        back: `<div class="ans jp bonus-sent" lang="ja">${JP.ruby(ex.jp)}</div>`, speak: JP.plain(ex.jp) };
    } else if (type === 'schreiben') {
      f = { front: `<div class="bonus-q">Schreib das Wort mit Kanji</div><div class="front de-front">${App.meaningHtml(it, true)}</div><div class="muted" lang="ja">${esc(it.kana)}</div>`,
        back: `<div class="ans jp" lang="ja">${JP.wordRuby(it)}</div>`, speak: it.kana || it.kanji };
    }
    if (f) ent.bf = { type, faces: f };
    return f;
  };
  App.bonusKit = { bonusFit, bonusTypes };

  // write/active: eigener Lernstand unter „w:<Id>“ (Kanji schreiben · Vokabeln Deutsch → Japanisch)
  // cram = freies Üben: nichts wird bewertet, der Lernstand bleibt unberührt – nicht Gewusstes kommt nur in dieser Runde noch einmal
  // Gemischte Runde: Einträge { it, kind: 'read' | 'active' | 'write', dir, pad } bringen Richtung und Lernstand selbst mit; pad = Kanji mit dem Stift schreiben
  // resume = geparkte Runde (park-logic.js): Stand übernehmen, die offene Karte liegt wieder aufgedeckt da
  // Für andere Seiten (Auffrischen): label statt „freies Üben“ oben, onEnd() beim Abschlussbild, noAgain = ohne „Weitere Runde“
  function runCards(stage, queue, opts, resume) {
    const { dir, cram, write, active, more, left, nextChunk } = opts;
    const home = location.hash, from = App.origin();
    parked = null;
    queue = queue.map((x) => (x.it ? x : { it: x, kind: write ? 'write' : active ? 'active' : 'read', dir }));
    let total = resume ? resume.total : queue.length; // wächst, wenn nicht Gewusstes in derselben Runde noch einmal kommt
    // Angezeigt wird in Karten der Runde, nicht in Durchgängen: Nicht Gewusstes kommt als „Wiederholung“ zurück (js/round-count-logic.js)
    let cnt = resume && resume.cnt ? RC.copy(resume.cnt) : RC.start(queue.length);
    if (!resume) queue.forEach((e) => { delete e.rep; delete e.wait; if (!opts.allBonus) delete e.bonus; delete e.bf; }); // frische Runde: Wiederholungs- und Warte-Merker einer früheren Runde gelten nicht
    // Bonus-Karten (js/bonus-logic.js): etwa jede 5. Vokabel wird zur kleinen Übung mit demselben Wort – nur Wörter, die schon keimen
    if (!resume && !opts.allBonus && bonusOn()) BL.plan(queue, (e) => (bonusFit(e) && !W.firstShow(S.srs.get(e.kind === 'read' ? e.it.id : W.id(e.it.id))) ? bonusTypes(e.it) : []));
    let bonusDone = resume ? resume.bonusDone || 0 : 0;
    let earlyTold = false; // Hinweis „kommt früher als geplant“ nur einmal pro Runde
    let done = resume ? resume.done : 0, right = resume ? resume.right : 0, flipped = false, cur = null, ent = null;
    let shown = null; // Karte, wie sie gezeigt wird: Platzhalter getauscht oder Verb-Muster (sonst = cur)
    let wantPark = false; // „Eintrag öffnen“ angetippt: beim Verlassen der Seite wird die Runde geparkt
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
    const canSkip = () => !cram && !ent.bonus && ent.kind !== 'write' && W.direct(cur.type) && W.firstShow(S.srs.get(srsKey()));
    const undoBtn = () => (last ? ` <button class="btn btn-sm btn-ghost" data-undo-card title="Letzte Bewertung zurücknehmen (Strg+Z)">${icon('undo')} Rückgängig</button>` : '');
    const repBadge = () => {
      const k = RC.open(ent, queue);
      if (!k) return '';
      return ent.rep ? ` <span class="rep-badge" title="Diese Karte war vorhin daneben und kommt noch einmal">${icon('replay')} Wiederholung${k > 1 ? ` · noch ${k}` : ''}</span>`
        : ` <span class="rep-badge quiet" title="Nicht gewusste Karten kommen in dieser Runde noch einmal">${icon('replay')} ${k} zum Wiederholen</span>`;
    };
    const head = () => `<div class="row between small muted" style="margin-bottom:8px"><span>${RC.head(cnt, ent)}${ent.bonus ? ' ' + bonusTag(ent.bonus) : ''}${opts.label ? ' · ' + esc(opts.label) : cram ? ' · freies Üben' : ''}${repBadge()}${undoBtn()}</span><span>${App.srcBadge(cur)}</span></div>
        <div class="progress" style="margin-bottom:10px"><i style="width:${RC.progress(cnt) * 100}%"></i></div>`;
    // Abschluss: Karten der Runde, davon auf Anhieb gewusst bzw. erst beim Wiederholen – die danebengegangenen stehen gleich dabei
    const missLabel = opts.missLabel || ((e) => e.it.char || JP.plain(e.it.jp || '') || e.it.kana || '');
    const sumHtml = () => {
      const s = RC.summary(cnt);
      const miss = cnt.missed.map(missLabel).filter(Boolean);
      return `<h2>${s.words} ${s.words === 1 ? 'Karte' : 'Karten'} geübt</h2>
        <div class="round-sum"><div class="ok"><b>${s.first}</b>auf Anhieb</div>${s.later ? `<div class="later"><b>${s.later}</b>mit Wiederholung</div>` : ''}</div>
        ${miss.length ? `<p class="round-miss" lang="ja"><span class="muted" lang="de">Daneben:</span> ${miss.slice(0, 12).map(esc).join(' · ')}${miss.length > 12 ? ` <span class="muted" lang="de">und ${miss.length - 12} weitere</span>` : ''}</p>` : ''}
        ${bonusDone ? `<p class="small bonus-sum">${icon('sparkle')} ${bonusDone} ${bonusDone === 1 ? 'Bonus-Übung' : 'Bonus-Übungen'} geschafft</p>` : ''}`;
    };
    // Wackelige Wörter (beim ersten Mal daneben): auf Wunsch gleich eine kurze Übung dazu – jede Karte eine Bonus-Übung, frei geübt
    const weakList = () => {
      if (opts.allBonus || !bonusOn()) return [];
      const seen = new Set();
      return cnt.missed.filter((e) => bonusFit(e) && !seen.has(e.it.id) && seen.add(e.it.id) && bonusTypes(e.it).length);
    };
    const weakRound = () => {
      const list = weakList().map((e) => ({ it: e.it, kind: e.kind, dir: e.dir, bonus: BL.choose(bonusTypes(e.it)) }));
      if (!list.length) return;
      // frische Bühne: Klicks und Tasten dieser (beendeten) Runde sollen die neue nicht mehr erreichen
      document.removeEventListener('keydown', onKey);
      const fresh = stage.cloneNode(false); stage.replaceWith(fresh);
      runCards(fresh, App.shuffle(list), { cram: true, allBonus: true, noAgain: true, label: 'Wackelige Wörter' });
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
      ans = null; suggest = null; faces = null; picked = null;
      if (!cur) {
        if (opts.onEnd) opts.onEnd();
        if (App.manhole) App.manhole.hold(false);
        const rest = left ? left() : 0; // Lernschlange in Häppchen: so viel ist noch nicht dran gewesen
        stage.innerHTML = `<div class="flash-stage"><div class="flash" style="cursor:default"><div class="score-ring">お疲れ様！</div>${sumHtml()}<p class="muted">${cram ? `Frei geübt – an deinem Lernstand hat sich nichts geändert.${left && !rest ? ' Damit war alles einmal dran.' : ''}` : App.dueCount() ? App.dueCount() + ' Karten sind insgesamt noch fällig.' : 'Für heute ist alles wiederholt.'}</p>${opts.endHtml ? opts.endHtml() : ''}${(() => { const w = weakList().length; return w ? `<div class="bonus-weak"><span class="small muted">${w === 1 ? '1 Wort war' : `${w} Wörter waren`} heute wackelig – kurz festigen?</span><button class="btn" data-weak>${icon('sparkle')} Kurze Übung dazu (${w})</button></div>` : ''; })()}
          <div class="row" style="justify-content:center">${undoBtn()}${App.backBtn('Zur Übersicht')}${cram ? (rest ? `<button class="btn" data-again>Zur Auswahl</button><button class="btn btn-primary" data-next-chunk>${icon('play')} Nächste Runde (noch ${rest})</button>` : opts.noAgain ? '' : '<button class="btn btn-primary" data-again>Weitere Runde</button>') : roundEnd(more())}</div></div></div>`;
        const again = stage.querySelector('[data-again]');
        if (cram && again) again.onclick = () => App.render();
        if (rest) stage.querySelector('[data-next-chunk]').onclick = () => nextChunk();
        bindRoundEnd(stage);
        App.backup.nudge();
        return;
      }
      if (ent.pad) return padCard();
      const bf = ent.bonus ? bonusFaces(cur, ent) : null;
      if (ent.bonus && !bf) delete ent.bonus; // Aufgabe lässt sich nicht bauen (z. B. Satz inzwischen gelöscht): normale Karte
      shown = ent.kind === 'conj' || bf ? cur : cardShown(cur, ent);
      const f = faces = bf || (ent.kind === 'conj' ? App.conjFaces(cur, ent.form, ent) : cardFaces(shown, ent.dir)); // Konjugieren (conj.js) bringt eigene Kartenseiten mit
      const swap = ent.bonus && bonusTypes(cur).length > 1 ? `<button class="btn btn-sm" data-bonus-swap title="Passt gerade nicht (z. B. in der Bahn)? Eine andere Übung mit demselben Wort">${icon('shuffle')} Andere Übung</button>` : '';
      const mc = f.choices;
      stage.innerHTML = `<div class="flash-stage ${App.furiClass()}">${head()}
        <div class="flash" data-flip>${f.front}<div class="back" hidden>${f.back}</div><span class="tap-hint">${mc ? 'Wähle eine Antwort (Taste 1–4) – oder tippe hier zum Aufdecken' : 'Tippen oder Leertaste zum Umdrehen'}</span></div>
        ${mc ? `<div class="conj-mc" data-mc>${mc.list.map((s, i) => `<button class="conj-opt" data-mci="${i}" lang="ja"><kbd>${i + 1}</kbd>${JP.ruby(s)}</button>`).join('')}</div>` : ''}
        ${answerable(ent) ? '<div class="ans-box" data-answer></div>' : ''}
        <div class="grade-row"${cram ? ' style="grid-template-columns:repeat(2,1fr)"' : ''} hidden>${cram ? '<button class="g0" data-g="0">Nicht gewusst<small>kommt später noch einmal</small></button><button class="g2" data-g="2">Gewusst</button>' : [['g0', 'Nochmal', 0], ['g1', 'Schwer', 1], ['g2', 'Gut', 2], ['g3', 'Leicht', 3]].map(([c, l, g]) => `<button class="${c}" data-g="${g}">${l}<small>${ivlLabel(cur.id, g, own())}</small></button>`).join('')}</div>
        <div class="row" style="justify-content:center;margin-top:10px">${mc ? `<button class="btn btn-primary" data-g-mc hidden>Weiter ${icon('next')}</button>` : ''}${swap}${canSkip() ? `<button class="btn btn-sm check-known" data-known hidden title="Gilt als gelernt und wird in dieser Richtung nicht mehr abgefragt">${icon('check')} Kann ich schon</button>` : ''}<a class="btn btn-sm btn-ghost" href="${App.link(cur)}" data-park>${icon('info')} Eintrag öffnen</a>${f.speak && JP.canSpeak() ? sayBtns(f.speak) : ''}${answerable(ent) ? `<span class="seg ans-mode" title="Wie möchtest du antworten?">${AMODES.filter(([k]) => (!(conjWrite(ent) || ent.bonus) || k !== 'off') && (k !== 'say' || (canSay() && !ent.bonus))).map(([k, ic, t]) => `<button data-amode="${k}" title="${t}" aria-label="${t}">${icon(ic)}</button>`).join('')}</span>` : ''}</div></div>`;
      if (answerable(ent)) answerBox();
      if (f.autoplay && JP.canSpeak()) JP.speak(f.speak); // Nachsprechen: der Satz kommt gleich einmal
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
          onClear: () => { ans.list = []; inp.value = ''; cands.innerHTML = ''; cands.hidden = true; },
          onResult: (ja) => {
            ans.list = ja; inp.value = ja[0];
            cands.innerHTML = ja.map((t, i) => `<button class="chip${i ? '' : ' on'}" data-acand="${esc(t)}" lang="ja">${esc(t)}</button>`).join('');
            cands.hidden = false;
          },
        });
      }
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
      const r = ans.mode === 'pen' && ans.list.length && val === ans.list[0] ? AL.checkAny(ans.list, forms) : AL.check(val, forms);
      if (!r) return false;
      // Verb-Muster: nur das Wort ohne Partikel = halb richtig
      const half = !r.ok && shown && shown.pat && (() => { const w = AL.check(val, AL.forms(cur, readingsOf)); return w && w.ok; })();
      // Bonus „Wort schreiben“: die Lesung steht schon auf der Karte – ohne Kanji ist es nur halb geschafft
      const kanaOnly = ent.bonus === 'schreiben' && r.ok && !r.exact && r.missing && r.missing.length;
      ans.checked = true;
      if (r.ok && r.answer !== AL.clean(val)) ans.inp.value = r.answer;
      ans.inp.readOnly = true; ans.inp.blur();
      if (ans.pad) { ans.pad.stop(); stage.querySelector('[data-hwpad]').hidden = true; ans.cands.hidden = true; } // nach dem Prüfen zählt nur noch das Ergebnis
      stage.querySelector('[data-averdict]').innerHTML = half ? '<div class="verdict half">◐ Das Wort stimmt – die Partikel fehlt</div>'
        : kanaOnly ? `<div class="verdict half">◐ Die Lesung stimmt – mit Kanji: <span lang="ja">${r.missing.map((c) => `<b>${esc(c)}</b>`).join(' ')}</span></div>` : verdictHtml(r);
      stage.querySelector('[data-acheck]').hidden = true;
      stage.querySelector('[data-answer]').classList.add('done');
      suggest = kanaOnly ? 1 : r.ok ? 2 : half ? 1 : 0;
      flip();
      const sb = stage.querySelector(`.grade-row [data-g="${suggest}"]`); if (sb) sb.classList.add('suggest');
      return true;
    };
    // ---------- Antwort sprechen ----------
    // Lesungen dessen, was die Erkennung gehört hat – aus der eigenen Sammlung und dem Wörterbuch (gleich ausgesprochen zählt)
    const spokenReadings = async (list) => {
      const map = new Map();
      const add = (k, r) => { if (!k || !r) return; if (!map.has(k)) map.set(k, []); map.get(k).push(r); };
      const want = new Set(list);
      ['vocab', 'phrase'].forEach((t) => App.itemsOf(t).forEach((it) => {
        const k = t === 'phrase' ? AL.clean(JP.plain(it.jp || '')) : AL.clean(it.kanji || '');
        if (want.has(k)) add(k, t === 'phrase' ? JP.kana(it.jp || '') : it.kana);
      }));
      if (App.dict && App.dict.installed()) {
        try { (await App.dict.lookup(list)).forEach((ents, k) => ents.forEach((e) => (e.r || []).forEach((r) => add(k, r)))); } catch (e) { console.error(e); }
      }
      return (c) => map.get(c) || [];
    };
    const sayUi = () => { const box = stage.querySelector('[data-answer]'); return { btn: box.querySelector('[data-asay]'), heard: box.querySelector('.say-heard'), verdict: box.querySelector('[data-averdict]') }; };
    const sayIdle = (u) => { if (!u.btn) return; u.btn.classList.remove('active'); u.btn.querySelector('.mic-label').textContent = 'Antippen und sprechen'; };
    // Antippen startet das Zuhören, noch einmal antippen = fertig gesprochen
    const sayListen = () => {
      const a = ans;
      if (!a || a.mode !== 'say' || a.checked || flipped) return;
      if (a.rec) { a.rec.stop(); return; }
      const u = sayUi();
      u.btn.classList.add('active'); u.btn.querySelector('.mic-label').textContent = 'Fertig gesprochen';
      u.heard.textContent = 'Ich höre zu …'; u.verdict.innerHTML = '';
      a.rec = App.dictate.listen({
        onInterim: (t) => { if (ans === a) u.heard.textContent = t; },
        onFail: (msg) => { a.rec = null; if (ans !== a) return; sayIdle(u); u.heard.textContent = msg; },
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
      const r = AL.checkSpoken(list, forms, await spokenReadings(list));
      if (ans !== a || flipped || a.checked || !r) return;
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
      u.verdict.innerHTML = `<div class="verdict no">✗ Passt nicht</div><div class="row" style="gap:8px;margin-top:6px"><button class="btn btn-sm" data-asay-again>${icon('mic')} Nochmal sprechen</button><button class="btn btn-sm btn-ghost" data-asay-show>${icon('eye')} Aufdecken</button></div>`;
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
    // Kanji schreiben in der gemischten Runde: mit dem Stift schreiben, auflösen, selbst bewerten – wie im Kanji-Quiz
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
        stage.querySelector('[data-btns]').innerHTML = `<button class="btn" style="background:var(--shu-soft)" data-r="0">✗ Falsch · ${cram ? 'kommt später noch einmal' : againTxt(cur.id, 0)}</button><button class="btn" style="background:var(--matcha-soft)" data-r="2">✓ Richtig${cram ? '' : ' · ' + againTxt(cur.id, 2)}</button>${kana ? '' : `<a class="btn btn-ghost" href="${App.link(cur)}" data-park>Kanji öffnen</a>`}`;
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
      const sw = stage.querySelector('[data-bonus-swap]'); if (sw) sw.hidden = true;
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
    const remember = (keys, again) => { last = { ent, snap: cram ? null : App.srsSnap(keys), done, right, total, run, again, cnt: RC.copy(cnt), rep: ent.rep, wait: ent.wait, bonus: ent.bonus, bf: ent.bf, bonusDone }; };
    // Bonus-Karte bewertet: geschafft zählt mit, daneben kommt das Wort später als normale Karte wieder
    const bonusGraded = (g) => { if (!ent.bonus) return; if (g > 0) bonusDone++; else { delete ent.bonus; delete ent.bf; } };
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
      ({ done, right, total, run, bonusDone } = l); cnt = l.cnt; l.ent.rep = l.rep; l.ent.wait = l.wait;
      if (l.bonus) { l.ent.bonus = l.bonus; l.ent.bf = l.bf; }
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
      remember([ent.kind === 'read' || ent.kind === 'conj' ? cur.id : W.id(cur.id)], g === 0);
      if (!cram) await (ent.kind === 'write' ? App.gradeWrite(cur.id, g) : App.grade(ent.kind === 'active' ? W.id(cur.id) : cur.id, g));
      busy = false;
      done++; if (g > 0) right++; RC.grade(cnt, ent, g > 0);
      tally(g);
      bonusGraded(g);
      if (opts.onGrade) { const r = opts.onGrade(ent, g); if (last) { if (typeof r === 'function') last.revert = r; else last = null; } }
      if (g === 0) { RC.later(queue, 0, ent); ent.wait = Date.now() + RC.WAIT; total++; }
      next();
    };
    stage.addEventListener('click', (e) => {
      if (e.target.closest('a[data-park]')) wantPark = true;
      if (e.target.closest('[data-speak]') || e.target.closest('a')) return;
      if (e.target.closest('[data-undo-card]')) return undo();
      const as = e.target.closest('[data-autosay]');
      if (as) {
        const on = !autoSay();
        App.saveSettings({ ttsAuto: on ? 'on' : '' }, { silent: true });
        as.classList.toggle('on', on); as.setAttribute('aria-pressed', on); as.title = sayTitle();
        App.toast(on ? 'Wird ab jetzt beim Aufdecken vorgelesen' : 'Automatisches Vorlesen aus');
        if (on && flipped && faces && faces.speak) JP.speak(faces.speak);
        return;
      }
      // Bonus: andere Übungsart mit demselben Wort (nur vor dem Aufdecken)
      if (e.target.closest('[data-bonus-swap]')) {
        if (flipped || !ent || !ent.bonus || busy) return;
        ent.bonus = BL.choose(bonusTypes(cur), ent.bonus); delete ent.bf;
        queue.unshift(ent); next();
        return;
      }
      const wk = e.target.closest('[data-weak]');
      if (wk) return weakRound();
      if (e.target.closest('[data-flip]')) flip();
      const am = e.target.closest('[data-amode]');
      if (am) { App.lsSet('answerMode', am.dataset.amode); if (!flipped) answerBox(); else stage.querySelectorAll('[data-amode]').forEach((b) => b.classList.toggle('on', b === am)); return; }
      if (e.target.closest('[data-acheck]')) { if (!checkAnswer()) flip(); return; }
      if (e.target.closest('[data-asay]') || e.target.closest('[data-asay-again]')) { sayListen(); return; }
      if (e.target.closest('[data-asay-show]')) { sayReveal(); return; }
      const mic = e.target.closest('[data-amic]');
      if (mic) { if (ans && !ans.checked && !flipped) App.dictate.toggle(ans.inp, mic, 'ja-JP'); return; }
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
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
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
    if (App.skillTime) App.skillTime.setCardSource(() => { if (!cur || !ent) return null; const m = answerable(ent) ? modeFor(ent) : 'off'; return App.compassLogic.cardSkill(ent.dir, m, ent.pad ? 'pad' : conjWrite(ent) ? 'write' : ent.kind === 'conj' ? 'conj' : ''); });
    App.screenItem = () => cur; // fürs Forum: „Diese Karte anhängen“
    App.parkHere = () => { wantPark = true; }; // „Eintrag öffnen“ außerhalb der Karte (Vergleichen-Fenster) parkt die Runde ebenso
    App.onLeave(() => {
      App.screenItem = null; App.parkHere = null;
      if (App.skillTime) App.skillTime.setCardSource(null);
      document.removeEventListener('keydown', onKey);
      if (ans && ans.pad) ans.pad.stop();
      if (ans && ans.rec) ans.rec.stop(true);
      if (wantPark && cur) parked = { hash: home, origin: from, opts, entries: [ent].concat(queue).map((e) => Object.assign({}, e, { known: cardKnown(e) })), done, right, total, run, bonusDone, cnt: RC.copy(cnt), open: flipped, suggest: flipped ? suggest : null, picked };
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
  // Übersetzungsübungen
  // =========================================================
  const T = App.translateLogic;
  // Wortvorrat des Satzgenerators: Vokabeln plus Ausdrücke. Zeitwörter und Farben stehen nur bei den Ausdrücken;
  // ihre Angaben für den Satzgenerator liegen in gen
  const genWords = () => App.itemsOf('vocab').concat(App.itemsOf('phrase').map((p) => (p.gen ? Object.assign({}, p, p.gen) : p)));
  // Füllwort neben der Lernschlange: was du schon lesen kannst
  const canRead = (it) => App.vocabStatus(it.id) === 'known';
  const BUILD = { fill: JP.fill, plain: JP.plain, pick: App.pick, shuffle: App.shuffle, meaning: App.exMeaning, situations: (g) => App.drillLogic.field(g, 'situations') || [] };
  // Für „Grammatik auffrischen“ (js/grammar-refresh.js): derselbe Wortvorrat, dieselben Bausteine, dieselbe Runde
  App.translateKit = { words: () => genWords(), canRead, BUILD, run: (...a) => runExercises(...a) };

  App.route('/ueben/saetze', (view, p, q) => {
    const sec = App.SECTIONS.grammar;
    const session = q.s ? App.item(q.s) : null;
    let maxL = +(q.max || (session && +session.bookLesson) || S.settings.level || 12);
    if (!maxL || isNaN(maxL)) maxL = 12;
    const byLesson = (a, b) => (lessonNum(a) || 0) - (lessonNum(b) || 0);
    const allG = App.itemsOf('grammar').sort(byLesson);
    // Aus dem Kompass (gs = Ids der gewählten Stufe, gsl = Name der Auswahl): genau diese Punkte
    const gsIds = q.gs ? String(q.gs).split(',').filter((id) => App.item(id)) : null;
    let preset = gsIds && gsIds.length ? gsIds : q.g ? [q.g] : session ? (session.grammarIds || []) : null;
    // Ohne Thema und ohne Stunde kommt die Übung aus der Lernschlange; „Niveau“ = alles bis zur gewählten Lektion
    const fixed = !!(q.g || session || (gsIds && gsIds.length));
    const byQueue = !fixed && q.src !== 'niveau';
    const words = genWords();
    const pot = byQueue ? T.queuePot(words, allG, App.wordState, canRead) : null;
    const listG = byQueue ? pot.grammar.concat(pot.grammarKnown).sort(byLesson)
      : gsIds && gsIds.length ? allG.filter((g) => gsIds.includes(g.id))
      : allG.filter((g) => g.source !== 'Genki I' || (lessonNum(g) || 0) <= maxL);
    const selected = new Set(byQueue ? (pot.grammar.length ? pot.grammar : pot.grammarKnown).map((g) => g.id) : preset && preset.length ? preset : listG.map((g) => g.id));
    const dir = q.dir || 'de';
    const srcSeg = fixed ? '' : `<div class="seg">${[['', 'Lernschlange'], ['niveau', 'Niveau']].map(([k, l]) => `<button class="${(byQueue ? '' : 'niveau') === k ? 'on' : ''}" data-q-src="${k}">${l}</button>`).join('')}</div>`;
    const head = `<div class="crumbs">${App.backCrumb()} › Übersetzen</div>
      <div class="page-head"><div class="titles"><h1>Übersetzen <span class="jp-title">翻訳</span></h1><p>${gsIds && gsIds.length ? `Aus dem Kompass: ${esc(q.gsl || 'Auswahl')} (${gsIds.length} ${gsIds.length === 1 ? 'Punkt' : 'Punkte'}) – ` : ''}${session ? `Zur Stunde „${esc(session.title || session.number)}“ – ` : ''}${byQueue ? 'Sätze aus dem, was gerade in deiner Lernschlange ist.' : 'Sätze nur aus Grammatik & Vokabeln bis zu deinem Niveau.'}</p></div></div>`;
    if (byQueue && !pot.queue.size) {
      view.innerHTML = `<div class="${sec.cls}">${head}
        <div class="card" data-setup><div class="stack"><div class="row">${srcSeg}</div>
          <p data-queue-empty>In deiner Lernschlange ist noch nichts. Dorthin kommt alles, was du beim Einstufen auf „Lernen“ setzt oder bei den Karteikarten schon einmal gewusst hast – es bleibt dort, bis es sitzt.</p>
          <div class="row"><a class="btn btn-primary" href="#/ueben/karten">${icon('practice')} Zu den Karteikarten</a><button class="btn" data-q-src="niveau">Nach Niveau üben</button></div></div></div></div>`;
      return;
    }
    const nQ = byQueue ? { g: pot.grammar.length, w: pot.queue.size - pot.grammar.length } : null;
    view.innerHTML = `<div class="${sec.cls}">${head}
      <div class="card" data-setup><div class="stack">
        <div class="row">${srcSeg}${byQueue ? '' : `<label class="small"><b>Niveau</b></label><select class="input" data-max>${maxLessonOptions(maxL)}</select>`}
          <div class="seg">${[['de', 'Deutsch → Japanisch'], ['jp', 'Japanisch → Deutsch'], ['mix', 'Gemischt']].map(([k, l]) => `<button class="${dir === k ? 'on' : ''}" data-q-dir="${k === 'de' ? '' : k}">${l}</button>`).join('')}</div>
          <select class="input" data-n>${[5, 10, 15, 20].map((n) => `<option ${n === 10 ? 'selected' : ''}>${n}</option>`).join('')}</select><span class="small muted">Sätze</span></div>
        ${byQueue ? `<div class="small muted" data-queue-info>In der Lernschlange: ${nQ.w} ${nQ.w === 1 ? 'Wort' : 'Wörter'} und ${nQ.g} ${nQ.g === 1 ? 'Grammatikpunkt' : 'Grammatikpunkte'}. Fehlt für einen Satz ein passendes Wort, füllt eines auf, das du schon kannst.</div>` : ''}
        <details class="adv" ${preset ? 'open' : ''}><summary>Grammatik auswählen (${selected.size} gewählt)</summary>
          <div class="row" style="margin-bottom:8px"><button class="btn btn-sm" data-all>${byQueue ? 'Alle' : `Alle bis Lektion ${maxL}`}</button><button class="btn btn-sm" data-none>Keine</button></div>
          <div class="grid cols-2" style="gap:4px">${listG.map((g) => `<label class="picker-row"><input type="checkbox" value="${g.id}" ${selected.has(g.id) ? 'checked' : ''}><span class="badge src" style="--c:${App.sourceColor(g.source)}">L${esc(g.lesson)}</span><span>${esc(g.title)}</span><span class="muted small">${(g.patterns || []).length ? '✦' : ''}${byQueue && !pot.queue.has(g.id) ? ' ● kann ich' : ''}</span></label>`).join('')}</div>
          <div class="small muted" style="margin-top:6px">✦ = mit Satzmustern (erzeugt immer neue Sätze). Ohne ✦ werden die Beispielsätze genutzt.${byQueue ? ' Zur Auswahl steht die Grammatik aus der Lernschlange und die, die du schon kannst.' : ''}</div></details>
        <div class="row"><button class="btn btn-primary" data-go>${icon('sparkle')} Übung starten</button></div></div></div>
      <div data-stage></div></div>`;
    const setup = view.querySelector('[data-setup]');
    if (!byQueue) setup.querySelector('[data-max]').onchange = (e) => App.setQuery({ max: e.target.value });
    setup.querySelector('[data-all]').onclick = () => $$('input[type=checkbox]', setup).forEach((c) => (c.checked = true));
    setup.querySelector('[data-none]').onclick = () => $$('input[type=checkbox]', setup).forEach((c) => (c.checked = false));
    const chosen = () => $$('details input[type=checkbox]:checked', setup).map((c) => c.value);
    setup.querySelector('[data-go]').onclick = () => {
      const gids = chosen();
      // Wörter der Lernschlange mit eigenem Satz ergeben auch ohne Grammatik eine Runde
      if (!gids.length && !(byQueue && pot.sentences.length)) return App.toast('Bitte mindestens einen Grammatikpunkt wählen');
      const n = +setup.querySelector('[data-n]').value;
      const grammar = gids.map(App.item).filter(Boolean);
      let exs;
      if (byQueue) exs = T.build({ grammar, pool: pot.pool, sentences: pot.sentences, queue: pot.queue, n }, BUILD);
      else {
        const pool = words.filter((v) => {
          if (!T.patternWord(v)) return false;
          if (session && (session.vocabIds || []).includes(v.id)) return true;
          const l = lessonNum(v);
          if (v.source === 'Genki I') return l !== null && l <= maxL;
          return true; // eigene Wörter (NHK, VHS …) sind immer erlaubt
        });
        exs = T.build({ grammar, pool, n }, BUILD);
      }
      if (!exs.length) return App.toast(byQueue ? 'Aus der Lernschlange ließen sich dazu keine Sätze bauen – wähle mehr Grammatik aus oder übe nach Niveau.' : 'Dazu konnten keine Sätze erzeugt werden – wähle mehr Grammatik aus.');
      setup.hidden = true;
      runExercises(view.querySelector('[data-stage]'), exs, dir);
    };
  });

  // Woher ein Satz kommt: ein Grammatikpunkt oder ein Wort der Lernschlange (dann mit dessen eigenem Beispielsatz).
  // Vor der Lösung verrät die Marke das Wort nicht; hinterher steht es bei der Lösung.
  // Diktieren ins Antwortfeld (js/dictate.js): Japanisch bei De → Jp, Deutsch bei Jp → De.
  // Wie im Tagebuch lang: bleibt an, bis man „Fertig“ tippt, prüft oder überspringt – Zeit zum Überlegen mitten im Satz
  const micBtn = (lang, title) => (App.dictate.supported() ? `<button class="btn btn-sm btn-ghost mic" data-mic="${lang}" title="${title}. Bleibt an, bis du auf „Fertig“ tippst.">${icon('mic')} <span class="mic-label">Diktieren</span></button>` : '');
  const wordOf = (it) => it.kanji || it.kana || JP.plain(it.jp || '');
  const exBadge = (it) => `<a class="badge sec ${App.SECTIONS[it.type].cls}" href="${App.link(it)}" target="_blank" style="text-decoration:none">${it.type === 'grammar' ? '文 ' + esc(it.title) : it.type === 'phrase' ? '表 Ausdruck aus der Lernschlange' : '単 Wort aus der Lernschlange'}</a>`;

  // o.onDone(wrong): einmal am Ende der Runde · o.endHtml(): Zeile unter der Wertung · o.endRow: eigene Knöpfe statt „Neue Runde“
  function runExercises(stage, exs, dirMode, o = {}) {
    let i = 0, score = 0, skipped = 0;
    const wrong = [];
    const show = () => {
      if (i >= exs.length) {
        if (o.onDone) o.onDone(wrong);
        if (App.manhole) { App.manhole.bump('translations', exs.length - skipped); App.manhole.check(); } // Gullideckel: fertige Übersetzungen
        stage.innerHTML = `<div class="ex-card"><div class="card pad-lg" style="text-align:center"><div class="score-ring">${score} / ${exs.length}</div><h2>${score === exs.length ? '完璧！ Perfekt!' : score > exs.length / 2 ? 'よくできました！' : 'がんばって！ Dranbleiben!'}</h2>
          ${wrong.length ? `<div class="section-title">Zum Wiederholen</div><div class="stack" style="text-align:left">${wrong.map((e) => `<div class="example"><div class="grow"><div class="jp-s" lang="ja">${JP.ruby(e.jp)}</div><div class="de-s">${esc(e.de)}</div><a class="small" href="${App.link(e.g)}">${esc(e.g.title || wordOf(e.g))}</a></div></div>`).join('')}</div>` : ''}
          ${o.endHtml ? o.endHtml() : ''}
          <div class="row" style="justify-content:center;margin-top:16px">${o.endRow || `${App.backBtn('Übersicht')}<button class="btn btn-primary" data-again>Neue Runde</button>`}</div></div></div>`;
        const again = stage.querySelector('[data-again]');
        if (again) again.onclick = () => App.render();
        return;
      }
      const e = exs[i];
      const dir = e.sit ? 'de' : dirMode === 'mix' ? (Math.random() < 0.5 ? 'de' : 'jp') : dirMode;
      const kanaSol = e.kana || JP.kana(e.jp);
      // Höflich oder schlicht? Sonst ist 置きました/置いた geraten
      const reg = dir === 'de' ? App.translateLogic.registerOf(e, JP.plain) : null;
      const regChip = reg ? ` <span class="badge" style="margin-left:6px;${reg === 'polite' ? 'background:var(--fuji-soft);color:var(--fuji)' : 'background:var(--matcha-soft);color:var(--matcha)'}" title="${reg === 'polite' ? 'Satzende mit です/ます (〜ます, 〜ました, 〜ません …)' : 'Satzende in der schlichten Form (Wörterbuchform, 〜た, 〜ない, だ …)'}">${reg === 'polite' ? 'höflich · です/ます' : 'schlicht · Wörterbuch-/た-Form'}</span>` : '';
      stage.innerHTML = `<div class="ex-card ${App.furiClass()}"><div class="row between small muted" style="margin-bottom:8px"><span>Satz ${i + 1} / ${exs.length}</span>${exBadge(e.g)}</div>
        <div class="progress" style="margin-bottom:14px"><i style="width:${(i / exs.length) * 100}%"></i></div>
        <div class="card pad-lg">
          ${e.sit ? `<div class="small muted">Antworte auf Japanisch:${regChip}</div>
          <div class="ex-prompt jp" lang="ja">${JP.ruby(e.q)} ${App.speakBtn(e.q)}</div><div class="muted" style="margin:-4px 0 8px">Hinweis: ${esc(e.de)}</div>`
          : `<div class="small muted">${dir === 'de' ? 'Übersetze ins Japanische:' : 'Übersetze ins Deutsche:'}${regChip}</div>
          <div class="ex-prompt ${dir === 'jp' ? 'jp' : ''}" ${dir === 'jp' ? 'lang="ja"' : ''}>${dir === 'de' ? esc(e.de) : JP.ruby(e.jp)} ${dir === 'jp' ? App.speakBtn(e.jp) : ''}</div>`}
          ${dir === 'de' ? '<div data-ansfield></div>'
          : `<textarea class="input" style="width:100%;font-size:19px" rows="2" placeholder="Deine Übersetzung …"></textarea>${App.dictate.supported() ? `<div class="row" style="margin-top:8px">${micBtn('de-DE', 'Auf Deutsch sprechen – der Text erscheint im Antwortfeld')}</div>` : ''}`}
          <div class="row" style="margin-top:14px"><button class="btn btn-primary" data-check>${icon('check')} ${dir === 'de' ? 'Prüfen' : 'Lösung zeigen'}</button><button class="btn btn-ghost" data-skip>Überspringen</button></div>
          <div data-sol></div></div></div>`;
      // Deutsch → Japanisch: Antwortfeld wie auf den Karteikarten (Stift oder Tastatur, App.answerField), Mikrofon daneben
      let checked = false, waiting = false;
      const enter = () => { if (!checked) check(); else { const b = stage.querySelector('[data-res="1"]'); if (b && stage.querySelector('.verdict.ok')) b.click(); } };
      const field = dir === 'de' ? App.answerField(stage.querySelector('[data-ansfield]'), { onEnter: enter, extra: micBtn('ja-JP', 'Auf Japanisch sprechen – der Text erscheint im Antwortfeld') }) : null;
      const ta = stage.querySelector('textarea');
      const inp = () => (field ? field.inp() : ta);
      const mic = stage.querySelector('[data-mic]');
      // Prüfen und Überspringen beenden ein laufendes Diktat: was im Feld steht, gilt
      const micStop = () => App.dictate.stopFor(inp(), { now: true });
      if (mic) mic.onclick = () => App.dictate.toggle(inp(), mic, mic.dataset.mic, { long: true });
      if (ta) setTimeout(() => App.autoFocus(ta), 50);
      const check = async () => {
        if (checked || waiting) return;
        micStop();
        waiting = true;
        const ans = (field ? await field.value() : ta.value).trim();
        waiting = false;
        if (checked) return;
        checked = true;
        if (field) field.lock();
        let auto = null;
        if (dir === 'de' && ans) {
          // Stift: unverändert übernommen = auch die nächsten Vorschläge der Erkennung zählen
          const rs = field.cands().map((s) => App.drillLogic.sameAnswer(s, App.drillLogic.solutionsOf(e), App.kanjiReadings()));
          const r = rs.find((x) => x && x.ok) || rs[0];
          auto = r ? r.ok : null;
        }
        const words = (e.words || []).filter(Boolean);
        stage.querySelector('[data-sol]').innerHTML = `<div class="solution">
          ${auto === true ? '<div class="verdict ok">✓ Richtig!</div>' : auto === false ? '<div class="verdict no">Nicht ganz – vergleiche:</div>' : ''}
          <div class="small muted" style="margin-top:8px">Lösung</div>
          ${dir === 'de' ? `<div class="sol-jp" lang="ja">${JP.ruby(e.jp)} ${App.speakBtn(e.jp)}</div><div class="small muted" lang="ja">${esc(kanaSol)}</div>${(e.alt || []).length ? `<div class="small muted" style="margin-top:6px">Auch richtig: <span lang="ja">${e.alt.map((a) => JP.ruby(a)).join(' · ')}</span></div>` : ''}` : `<div style="font-size:21px;font-weight:800">${esc(e.de)}</div><div class="small muted" lang="ja">${esc(kanaSol)}</div>`}
          ${words.length ? `<div class="row" style="margin-top:10px;gap:6px">${words.map((w) => `<a class="badge" style="background:var(--fuji-soft);color:var(--fuji);text-decoration:none" href="${App.link(w)}" target="_blank" lang="ja">${esc(wordOf(w))} = ${esc(w.de)}</a>`).join('')}</div>` : ''}
          <div class="row" style="margin-top:14px">${auto === true ? `<button class="btn btn-primary" data-res="1">Weiter ${icon('next')}</button>` : `<button class="btn" style="background:var(--shu-soft)" data-res="0">✗ Hatte ich falsch</button><button class="btn" style="background:var(--matcha-soft)" data-res="1">✓ Hatte ich richtig</button>`}</div></div>`;
        stage.querySelector('[data-check]').hidden = true;
      };
      stage.querySelector('[data-check]').onclick = check;
      stage.querySelector('[data-skip]').onclick = () => { micStop(); if (field) field.lock(); wrong.push(e); skipped++; i++; show(); };
      if (ta) ta.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && !ev.shiftKey && !ev.isComposing) { ev.preventDefault(); enter(); } });
      stage.querySelector('[data-sol]').addEventListener('click', (ev) => {
        const b = ev.target.closest('[data-res]'); if (!b) return;
        if (b.dataset.res === '1') { score++; if (dir === 'de' && e.g && e.g.type === 'grammar' && App.compass) App.compass.made(e.g.id); } else wrong.push(e); // Kompass: selbst gebildet
        i++; show();
      });
    };
    show();
  }

  // =========================================================
  // Kanji-Quiz
  // =========================================================
  App.route('/ueben/kanji', (view, p, q) => {
    const sec = App.SECTIONS.kanji;
    // Aufbau wie bei den Karteikarten: Abfrageart + Quelle/Lektion/Niveau · Lernstand + Nur gemerkte · Startknöpfe mit „pro Runde“
    const pool = cardFilter(Object.assign({}, q, { type: 'kanji' }));
    const allOfType = App.itemsOf('kanji');
    const defMode = kanjiFocus() === 'read' ? 'read' : 'write';
    const mode = q.mode || defMode, write = mode === 'write';
    const wq = App.writeQueue(q), locked = write ? W.counts(wq.items, S.srs, wq.unlocked).locked : 0;
    // Lernstand: beim Schreiben der eigene Schreib-Lernstand, sonst der Lese-Lernstand (q.st filtert nur „Frei üben“)
    const stOf = (k) => { const s = write ? W.status(S.srs, k.id) : App.vocabStatus(k.id); return s === 'new' ? 'unchecked' : s; };
    const stKeys = ['unchecked', 'learn', 'known'];
    const stOn = App.qList(q.st).filter((k) => stKeys.includes(k));
    const stN = {};
    pool.forEach((k) => { const s = stOf(k); stN[s] = (stN[s] || 0) + 1; });
    const free = stOn.length ? pool.filter((k) => stOn.includes(stOf(k))) : pool;
    const stLabel = (k) => App.statusInfo({ type: 'kanji' }, k).label;
    const stChip = (k) => {
      const cur = stOn.length ? stOn : stKeys, on = cur.includes(k);
      const next = on ? cur.filter((x) => x !== k) : cur.concat(k);
      const val = !next.length ? cur.join('|') : next.length === stKeys.length ? '' : stKeys.filter((x) => next.includes(x)).join('|');
      return `<button class="chip ${on ? 'on' : ''}" data-q-st="${val}">${esc(stLabel(k))} <span class="small">${stN[k] || 0}</span></button>`;
    };
    const learning = W.learning(pool, S.srs, write ? 'write' : 'read');
    // Wort → Lesung fragt Beispielwörter ab: aus einer Kanji-Liste werden ihre Wörter
    const asQs = (list) => (mode === 'reading' ? list.flatMap((k) => (k.words || []).map((w) => ({ k, w }))) : list);
    const learningBtn = `<button class="btn" data-learning ${asQs(learning).length ? '' : 'disabled'} title="Alles aus der Auswahl, was du gerade lernst – auch was heute nicht fällig ist. Dein Lernstand bleibt, wie er ist">${icon('practice')} Lernschlange üben (${learning.length})</button>`;
    const enough = mode === 'reading' ? asQs(pool).length >= 4 : pool.length >= 4; // vier Antworten zur Auswahl
    view.innerHTML = `<div class="${sec.cls}"><div class="crumbs">${App.backCrumb()} › Kanji-Quiz</div>
      <div class="page-head"><div class="titles"><h1>Kanji-Quiz <span class="jp-title">書</span></h1><p>${write ? `${wq.due.length} fällig · ${wq.fresh.length} neu in dieser Auswahl` : `${pool.length} Kanji in der Auswahl`}</p></div></div>
      <div class="card" data-setup><div class="stack">
        <div class="row"><div class="seg">${[['write', 'Bedeutung → Kanji', 'Bedeutung sehen, Kanji mit dem Stift schreiben'], ['read', 'Kanji → Bedeutung', 'Kanji sehen, Bedeutung wählen'], ['reading', 'Wort → Lesung', 'Wort sehen, Lesung wählen']].map(([k, l, t]) => `<button class="${mode === k ? 'on' : ''}" data-q-mode="${k === defMode ? '' : k}" title="${t}">${l}</button>`).join('')}</div>
          ${App.sourceSelect(allOfType, q.src)}${App.lessonSelect(allOfType.filter((i) => App.srcMatch(i, q.src)), q.l)}${App.levelSelect(q.lvl)}</div>
        <div class="row">${stKeys.map(stChip).join('')}<span class="karten-sep"></span>
          <button class="chip ${q.star ? 'on' : ''}" data-q-star="${q.star ? '' : '1'}">${icon('star')} Nur gemerkte</button></div>
        <div class="row between karten-go"><div class="row">${write ? roundStart(wq, 'Wiederholen', learningBtn) : learningBtn}
          <button class="btn ${write ? '' : 'btn-primary'}" data-go ${enough && asQs(free).length ? '' : 'disabled'} title="Zählt nicht zur Lernschlange – dein Lernstand bleibt, wie er ist">${icon('shuffle')} Frei üben (${free.length})</button></div>
          ${chunkSelect()}</div>
        <div class="small muted">${write ? 'Wiederholen und Neue lernen zählen für deinen Lernstand, Frei üben nicht. Beim ersten Schreiben stufst du ein: Falsch, Richtig oder Kann ich schon.' : 'Nichts hier ändert deinen Lernstand.'}</div>
        ${locked ? `<div class="row between karten-hint"><span>${locked} Kanji kommen erst dran, wenn du sie lesen kannst.</span>${App.checkOn() ? `<a class="btn btn-sm" href="#/ueben/einstufen?type=kanji">${icon('check')} Einstufen</a>` : ''}</div>` : ''}</div></div>
      <div data-stage style="margin-top:16px"></div></div>`;
    // Feste Liste in Runden („pro Runde“), bis alles einmal dran war – wie „Frei üben“ bei den Karteikarten
    const chunks = (list) => {
      const rest = App.shuffle(asQs(list));
      const go = () => { view.querySelector('[data-setup]').hidden = true; runKanjiQuiz(view.querySelector('[data-stage]'), pool, mode, null, null, rest.splice(0, chunkSize() || rest.length), rest.length ? go : null); };
      go();
    };
    const run = (queue) => { view.querySelector('[data-setup]').hidden = true; runKanjiQuiz(view.querySelector('[data-stage]'), pool, mode, queue, () => App.writeQueue(q)); };
    view.querySelector('[data-go]').onclick = () => chunks(free);
    view.querySelector('[data-learning]').onclick = () => chunks(learning);
    bindChunk(view);
    if (write) bindRoundStart(view, wq, q.round || q.auto, run); else nextRound = null;
  });

  // queue (nur „schreiben“): Lernrunde nach Schreib-Plan – falsch Geschriebenes kommt in derselben Runde noch einmal
  // ohne queue = freie Zufallsrunde (alle drei Arten): nichts wird bewertet, der Lernstand bleibt unberührt – wie „Frei üben“ bei den Karteikarten
  // free (nur „schreiben“): feste Liste statt 10 zufälliger – „Lernschlange üben“; ebenfalls ohne Bewertung, Falsches kommt noch einmal
  // nextChunk: noch etwas übrig von „Frei üben“ / „Lernschlange üben“ – der Abschluss bietet die nächste Runde an
  function runKanjiQuiz(stage, pool, mode, queue, more, free, nextChunk) {
    // für „Wort → Lesung“ die Beispielwörter sammeln
    const words = [];
    pool.forEach((k) => (k.words || []).forEach((w) => words.push({ k, w })));
    const qs = queue ? queue.slice() : free ? App.shuffle(free) : mode === 'reading' ? App.shuffle(words).slice(0, 10) : App.shuffle(pool).slice(0, 10);
    let i = 0, score = 0;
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
    App.screenItem = () => qs[i] || null; // fürs Forum: „Diese Karte anhängen“
    App.onLeave(() => { App.screenItem = null; });
    const next = () => {
      if (i >= qs.length) {
        stage.innerHTML = `<div class="card pad-lg" style="text-align:center;max-width:640px;margin:0 auto"><div class="score-ring">${score} / ${qs.length}</div><h2>${score >= qs.length * 0.8 ? 'すごい！' : 'がんばって！'}</h2>${queue || free ? `<p class="muted">${qs.length > (queue || free).length ? 'Falsch Geschriebenes kam in dieser Runde später noch einmal dran.' : 'Alles auf Anhieb richtig geschrieben.'}</p>` : ''}<div class="row" style="justify-content:center">${undoBtn()}${App.backBtn('Zur Übersicht')}${queue ? roundEnd(more()) : nextChunk ? '<button class="btn btn-primary" data-again>Nächste Runde</button>' : '<button class="btn btn-primary" data-again>Nochmal</button>'}</div></div>`;
        if (!queue) stage.querySelector('[data-again]').onclick = () => (nextChunk ? nextChunk() : App.render());
        bindRoundEnd(stage);
        return;
      }
      if (RC.pick(qs, i, (x) => waits.get(x), Date.now()).early && !earlyTold) { earlyTold = true; App.toast('Kommt etwas früher als geplant – sonst wäre die Runde schon zu Ende'); }
      const cur = qs[i];
      if (mode === 'write') {
        stage.innerHTML = `<div class="card pad-lg"><div class="row between"><div><div class="small muted">${undoBtn()} Kanji ${i + 1} / ${qs.length}${queue ? '' : ' · freies Üben'} – schreibe:${queue && W.isFirst(S.srs, cur.id) ?' <span class="badge">erster Versuch</span>' : ''}</div><div class="ex-prompt">${App.meaningHtml(cur, true)}</div>
          <div class="muted" lang="ja">${esc((cur.kun || []).map(App.kanjiLogic.kunText).concat(cur.on || []).slice(0, 4).join('、'))}</div></div></div>
          <div class="kanji-stage quiz-stage" style="margin-top:14px"><div data-sol class="stroke-box" style="display:grid;place-items:center;min-height:240px;color:var(--muted)">?</div><div data-pad></div></div>
          <div class="row" style="margin-top:14px" data-btns><button class="btn btn-primary" data-show>${icon('eye')} Auflösen</button></div></div>`;
        const pad = App.stroke.pad(stage.querySelector('[data-pad]'), cur.char, { template: false, quiz: true });
        padButtons(stage);
        stage.querySelector('[data-show]').onclick = () => {
          pad.then((p) => p.reveal());
          App.stroke.animator(stage.querySelector('[data-sol]'), cur.char);
          if (!queue) { stage.querySelector('[data-btns]').innerHTML = `<button class="btn" style="background:var(--shu-soft)" data-r="0">✗ Falsch</button><button class="btn" style="background:var(--matcha-soft)" data-r="2">✓ Richtig</button><a class="btn btn-ghost" href="${App.link(cur)}" target="_blank">Kanji öffnen</a>`; return; }
          stage.querySelector('[data-btns]').innerHTML = `<button class="btn" style="background:var(--shu-soft)" data-r="0">✗ Falsch · ${againTxt(cur.id, 0)}</button><button class="btn" style="background:var(--${W.isFirst(S.srs, cur.id) ? 'ai' : 'matcha'}-soft)" data-r="2">✓ Richtig${W.isMarkedKnown(S.srs, cur.id) ? '' : ` · ${againTxt(cur.id, 2)}`}</button>${W.isFirst(S.srs, cur.id) ? `<button class="btn" style="background:var(--matcha-soft)" data-r="known" title="Als gelernt einstufen – wird beim Schreiben nicht mehr abgefragt">${icon('check')} Kann ich schon</button>` : ''}<a class="btn btn-ghost" href="${App.link(cur)}" target="_blank">Kanji öffnen</a>`;
        };
      } else {
        const correct = mode === 'reading' ? JP.kana(cur.w.jp) : App.meaning(cur).text;
        const distract = App.shuffle(mode === 'reading' ? words.filter((x) => JP.kana(x.w.jp) !== correct).map((x) => JP.kana(x.w.jp)) : pool.filter((x) => x !== cur).map((x) => App.meaning(x).text).filter(Boolean));
        const opts = App.shuffle([correct].concat(Array.from(new Set(distract)).slice(0, 3)));
        stage.innerHTML = `<div class="card pad-lg" style="max-width:720px;margin:0 auto;text-align:center"><div class="small muted">${i + 1} / ${qs.length}</div>
          <div style="font-family:${mode === 'reading' ? 'var(--font-jp)' : 'var(--font-kanji)'};font-size:${mode === 'reading' ? 54 : 110}px;line-height:1.3" lang="ja">${esc(mode === 'reading' ? JP.plain(cur.w.jp) : cur.char)}</div>
          <div class="grid cols-2" style="margin-top:14px">${opts.map((o) => `<button class="btn" style="min-height:64px;font-size:18px" data-o="${esc(o)}" ${mode === 'reading' ? 'lang="ja"' : ''}>${esc(o)}</button>`).join('')}</div><div data-fb style="margin-top:12px"></div></div>`;
        stage.querySelectorAll('[data-o]').forEach((b) => (b.onclick = () => {
          const ok = b.dataset.o === correct;
          stage.querySelectorAll('[data-o]').forEach((x) => { x.disabled = true; if (x.dataset.o === correct) x.style.background = 'var(--matcha-soft)'; });
          if (!ok) b.style.background = 'var(--shu-soft)';
          if (ok) score++;
          stage.querySelector('[data-fb]').innerHTML = `${mode === 'reading' ? `<div lang="ja" style="font-size:20px">${JP.ruby(cur.w.jp)} – ${App.meaningHtml(cur.w)}</div>` : `<div lang="ja">${esc((cur.on || []).join('、'))} · ${esc((cur.kun || []).map(App.kanjiLogic.kunText).join('、'))}</div>`}<button class="btn btn-primary" style="margin-top:10px" data-n>Weiter ${icon('next')}</button>`;
          stage.querySelector('[data-n]').onclick = () => { i++; next(); };
        }));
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
    next();
  }
})(window.App);
