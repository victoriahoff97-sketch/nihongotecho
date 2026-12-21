/* Nihongo Techō – Grammatik üben (#/ueben/grammatik): freie Runde aus dem Aufgabenvorrat, ersetzt „Übersetzen“.
   Parameter: g = ein Punkt · l = Genki-Lektion · gs = Liste (aus dem Kompass, gsl = Name der Auswahl) · lvl = JLPT-Niveau · s = Unterrichtsstunde
   · lernschlange=1 = alles, was gerade gelernt wird. Ohne Parameter: kleine Auswahl.
   Ändert nie den Lernstand – nur „zuletzt gesehen“ (gramTaskSeen, schreibt die Karte selbst) und der Kompass zählen mit. */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const S = App.store;
  const P = App.grammarPractice;
  const M = App.grammarMix;
  const GS = App.grammarSrs;

  const tasks = () => App.grammarTasks || [];
  const has = (id) => M.hasTasks(tasks(), id);
  const genki = (l) => App.itemsOf('grammar').filter((it) => App.isGenkiSrc(it.source) && String(it.lesson) === String(l));
  const learning = () => App.itemsOf('grammar').filter((it) => has(it.id) && GS.status(S.srs.get(it.id)) === 'learn').map((it) => it.id);

  // Alte Adresse (Übersetzen) leitet um – auch für Lesezeichen
  App.route('/ueben/saetze', (view, p, q) => { location.replace(P.redirect(q)); });

  App.route('/ueben/grammatik', (view, p, q) => {
    const sec = App.SECTIONS.grammar;
    const sel = q.lernschlange ? { ids: learning(), from: 'lernschlange' } : P.points(q, { item: App.item, grammar: App.itemsOf('grammar') });
    const session = sel && sel.from === 's' ? App.item(q.s) : null;
    const one = sel && sel.from === 'g' ? App.item(q.g) : null;
    const what = !sel ? '' : sel.from === 'gs' ? `Aus dem Kompass: ${esc(q.gsl || 'Auswahl')}`
      : sel.from === 'g' ? (one ? `<a href="${App.link(one)}">${esc(M.shortTitle(one))}</a>` : 'Grammatikpunkt')
      : sel.from === 's' ? `Zur Stunde „${esc((session && (session.title || session.number)) || '')}“`
      : sel.from === 'lvl' ? `JLPT ${esc(q.lvl)}`
      : sel.from === 'l' ? `${App.genkiBook(q.l)} · Lektion ${esc(q.l)}` : 'Alles aus der Lernschlange';
    const head = `<div class="crumbs">${App.backCrumb()} › Grammatik üben</div>
      <div class="page-head"><div class="titles"><h1>Grammatik üben <span class="jp-title">文法練習</span></h1>
        <p>${what ? what + ' · ' : ''}Auswählen, umformen, selbst bilden – frei geübt, an deinem Lernstand ändert sich nichts.</p></div>
        ${sel ? `<a class="btn btn-sm" href="#/ueben/grammatik">${icon('list')} Andere Auswahl</a>` : ''}</div>`;
    const page = (body) => { view.innerHTML = `<div class="${sec.cls}">${head}${body}</div>`; };

    // Ohne Auswahl: die Lernschlange, dann die Lektionen L1–L12 (Genki I) und L13–L23 (Genki II)
    if (!sel) {
      const nL = (l) => genki(l).filter((it) => has(it.id)).length;
      const nV = (v) => App.itemsOf('grammar').filter((it) => it.source === 'JLPT ' + v && has(it.id)).length;
      const levels = ['N5', 'N4', 'N3'].filter(nV);
      const nQ = learning().length;
      const chip = (href, label, n, title) => `<a class="chip${n ? ' on' : ''}" href="${href}" title="${esc(title)}" ${n ? '' : 'style="opacity:.55"'}>${label}${n ? ` <span class="badge">${n}</span>` : ''}</a>`;
      return page(`<div class="card"><div class="small muted" style="margin-bottom:8px">Was möchtest du üben?</div>
        <div class="row" style="gap:6px;flex-wrap:wrap">${chip('#/ueben/grammatik?lernschlange=1', '<span lang="ja">文</span> Alles aus der Lernschlange', nQ, `${nQ} Grammatikpunkte mit Aufgaben in der Lernschlange`)}
          </div>${[['Genki I', 1, 12], ['Genki II', 13, 23]].map(([b, a, z]) => `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><span class="small muted" style="min-width:60px">${b}</span>${Array.from({ length: z - a + 1 }, (_, i) => a + i).map((l) => chip(`#/ueben/grammatik?l=${l}`, 'L' + l, nL(l), `${b} Lektion ${l}: ${nL(l)} Punkte mit Aufgaben`)).join('')}</div>`).join('')}${levels.length ? `<div class="row" style="gap:6px;flex-wrap:wrap;margin-top:8px"><span class="small muted" style="min-width:60px">JLPT</span>${levels.map((v) => chip(`#/ueben/grammatik?lvl=${v}`, v, nV(v), `JLPT ${v}: ${nV(v)} weitere Punkte mit Aufgaben, die es bei Genki nicht gibt`)).join('')}</div>` : ''}
        <p class="small muted" style="margin:10px 0 0">Einen einzelnen Punkt übst du über „Üben“ beim Grammatikeintrag.</p></div>`);
    }

    const first = P.round(sel.ids, tasks(), S.settings.gramTaskSeen, P.N, App.shuffle);
    if (!first.length) return page(`<div class="card"><p style="margin-top:0">Für diese Auswahl gibt es noch keine Aufgaben.</p>
      <div class="row">${App.backBtn()}<a class="btn" href="#/ueben/grammatik">Andere Auswahl</a></div></div>`);
    page('<div data-stage></div>');
    run(view.querySelector('[data-stage]'), first);
  });

  // Eine Runde: jede Aufgabe einmal (die Karte zeigt bei falsch Erklärung und „Eintrag öffnen“), am Ende „Zum Wiederholen“
  function run(stage, list) {
    const byId = (id) => App.item(id);
    const ents = list.map((task) => ({ it: byId(task.g), kind: 'gram', task, part: 0, of: 1 })).filter((e) => e.it);
    const missed = [];
    let i = 0, right = 0, card = null, counted = false;
    // „Rückgängig“ wie in den Kartenrunden: holt die zuletzt beantwortete Aufgabe frisch zurück (ein Schritt).
    // Der Lernstand ändert sich hier ohnehin nicht – zurück gehen Zählung, „Zum Wiederholen“ und der Kompass-Zähler.
    let last = null, made = null;
    const undoBtn = () => (last ? ` <button class="btn btn-sm btn-ghost" data-gundo title="Letzte Antwort zurücknehmen (Strg+Z)">${icon('undo')} Rückgängig</button>` : '');
    const undo = () => {
      if (!last) return;
      const l = last;
      last = null;
      ({ i, right } = l);
      missed.length = l.missed;
      delete ents[i].result; // die Aufgabe kommt frisch
      App.saveSettings({ gramMade: l.made }, { silent: true });
      show();
    };
    stage.addEventListener('click', (e) => { if (e.target.closest('[data-gundo]')) undo(); });
    const onKey = (e) => {
      if (e.target.matches && e.target.matches('input, textarea')) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') { e.preventDefault(); undo(); return; }
      if (card && card.key(e)) e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    App.onLeave(() => { document.removeEventListener('keydown', onKey); if (card) card.stop(); });
    const show = () => {
      if (card) { card.stop(); card = null; }
      if (i >= ents.length) {
        const n = ents.length;
        if (App.manhole && !counted) { counted = true; App.manhole.bump('translations', n); App.manhole.check(); } // Gullideckel „Übersetzen“: fertige Aufgaben
        const pts = Array.from(new Set(missed.map((e) => e.it))); // je Punkt einmal verlinken
        stage.innerHTML = `<div class="ex-card"><div class="card pad-lg" style="text-align:center"><div class="score-ring">${right} / ${n}</div>
          <h2>${right === n ? '完璧！ Perfekt!' : right > n / 2 ? 'よくできました！' : 'がんばって！ Dranbleiben!'}</h2>
          <p class="muted">Frei geübt – an deinem Lernstand hat sich nichts geändert.</p>
          ${missed.length ? `<div class="section-title">Zum Wiederholen</div><div class="stack" style="text-align:left">${missed.map((e) => `<div class="example"><div class="grow"><div class="jp-s" lang="ja">${App.jp.ruby(App.grammarTask.solution(e.task))}</div><div class="de-s">${esc(e.task.de || '')}</div></div></div>`).join('')}</div>
          <div class="row" style="justify-content:center;gap:6px;margin-top:10px">${pts.map((it) => `<a class="badge" href="${App.link(it)}" lang="ja">${esc(M.shortTitle(it))}</a>`).join('')}</div>` : ''}
          <div class="row" style="justify-content:center;margin-top:16px">${undoBtn()}${App.backBtn('Übersicht')}<button class="btn btn-primary" data-again>Neue Runde</button></div></div></div>`;
        stage.querySelector('[data-again]').onclick = () => App.render(); // neu gezogen: zuletzt Gesehenes kommt nach hinten
        return;
      }
      const ent = ents[i];
      const head = `<div class="row between small muted" style="margin-bottom:8px"><span>Aufgabe ${i + 1} / ${ents.length} · freies Üben${undoBtn()}</span></div>
        <div class="progress" style="margin-bottom:10px"><i style="width:${(i / ents.length) * 100}%"></i></div>`;
      made = S.settings.gramMade; // Kompass-Zähler vor dieser Aufgabe (die Karte zählt beim Beantworten hoch)
      card = App.grammarCard.render(stage, ent, {
        head,
        onDone: (ok) => { last = { i, right, missed: missed.length, made }; if (ok) right++; else missed.push(ent); i++; show(); },
      });
    };
    show();
  }
})(window.App);
