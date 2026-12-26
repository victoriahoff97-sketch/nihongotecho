/* Nihongo Techō – Üben: einen Grammatikpunkt gezielt üben, automatisch geprüft.
   Umformen (〜んです: höflicher Satz → んです-Satz) und „Welche Form?“ (Zeitangaben mit Zahlen: nur die Zeitangabe schreiben) */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const JP = App.jp;
  const D = App.drillLogic;
  const N = 10;
  const wordOf = (it) => it.kanji || it.kana || '';
  // Lücke im japanischen Satz sichtbar machen
  const gap = (s) => JP.ruby(s).replace('＿＿', '<span class="drill-gap">＿＿＿</span>');

  // Je Übungsart: Titel, Hinweis, Aufgaben einer Runde, Anzeige einer Aufgabe, Prüfung, Zeile für „Zum Wiederholen“
  const KINDS = {
    ndesu: {
      title: 'Umformen üben', crumb: 'Umformen', how: 'Schreib den Satz mit 〜んです.',
      intro: 'Mal ein Verb, mal ein Adjektiv oder Nomen, mal als Frage',
      sub: 'Nur mit Wörtern, die du schon kannst. An deinem Lernstand ändert das nichts.',
      make: () => D.round({ words: App.itemsOf('vocab'), known: (it) => App.vocabStatus(it.id) === 'known', n: N }),
      prompt: (t) => `<div class="ex-prompt jp" lang="ja">${JP.ruby(t.prompt)} ${App.speakBtn(t.prompt)}</div>
        <div class="small muted" style="margin:-4px 0 8px"><span lang="ja">${esc(wordOf(t.word))}</span> = ${esc(t.word.de || '')}</div>`,
      check: (raw, t) => D.sameAnswer(raw, [t.solution], App.kanjiReadings()),
      checkSpoken: (raw, t, rd) => D.spokenAnswer(raw, [t.solution], rd, App.kanjiReadings()),
      missed: (t) => `${JP.ruby(t.prompt)} → ${JP.ruby(t.solution)}`,
    },
    zeit: {
      title: 'Welche Form?', crumb: 'Welche Form?', how: 'Schreib nur die Zeitangabe.',
      intro: 'Wie lange, der wievielte, nach, vor, wann, wie oft – Tage, Wochen, Monate, Jahre, Stunden, Nächte und Male gemischt',
      sub: 'Die App stellt die Aufgaben selbst zusammen. An deinem Lernstand ändert das nichts.',
      make: () => App.zeitLogic.round({ n: N }),
      prompt: (t) => `<div class="ex-prompt">${esc(t.de).replace(esc(t.deX), `<mark>${esc(t.deX)}</mark>`)}</div>
        <div class="jp-s" lang="ja" style="margin:-4px 0 10px">${gap(t.jp)}</div>`,
      check: (raw, t) => App.zeitLogic.check(raw, t, App.kanjiReadings()),
      checkSpoken: (raw, t, rd) => App.zeitLogic.checkSpoken(raw, t, rd, App.kanjiReadings()),
      after: (t) => `<div class="small muted" style="margin-top:6px">${JP.ruby(t.rule)}</div>`,
      missed: (t) => `${esc(t.deX)} → ${JP.ruby(t.solution)}`,
    },
  };

  App.route('/ueben/umformen', (view, p, q) => {
    const g = q.g ? App.item(q.g) : null;
    const kind = KINDS[g && D.field(g, 'drill')];
    const k = kind || KINDS.ndesu;
    const head = `<div class="crumbs">${App.backCrumb()} › ${esc(k.crumb)}</div>
      <div class="page-head"><div class="titles"><h1>${esc(k.title)} <span class="jp-title">練習</span></h1><p>${g ? `<a href="${App.link(g)}">${esc(g.title)}</a> · ` : ''}${esc(k.sub)}</p></div></div>`;
    const page = (body) => { view.innerHTML = `<div class="sec-grammar ${App.furiClass()}">${head}${body}</div>`; };
    if (!kind) return page(`<div class="card muted">${g ? 'Für diesen Grammatikpunkt gibt es noch keine Umform-Aufgaben.' : 'Kein Grammatikpunkt gewählt – öffne Umformen über „Üben“ bei einem Grammatikeintrag.'}</div><div class="row" style="margin-top:12px">${App.backBtn()}</div>`);

    if (!kind.make().length) return page(`<div class="card"><div class="stack"><div>Für diese Übung brauchst du Verben, Adjektive oder Nomen auf „kann ich“ – noch steht keines darauf.</div>
      <div class="small muted">Wörter kommen auf „kann ich“, wenn du sie einstufst oder in der Lernschlange sicher weißt.</div>
      <div class="row"><a class="btn" href="#/lernweg">So läuft das Lernen</a>${App.backBtn()}</div></div></div>`);

    page(`<div class="card" data-setup><div class="stack"><div>${esc(kind.how)} ${esc(kind.intro)} – ${N} Aufgaben, die App prüft selbst.</div>
      <div class="row"><button class="btn btn-primary" data-go>${icon('sparkle')} Runde starten</button></div></div></div><div data-stage></div>`);
    const stage = view.querySelector('[data-stage]');
    const start = () => { view.querySelector('[data-setup]').hidden = true; run(stage, kind.make(), kind, start); };
    view.querySelector('[data-go]').onclick = start;
  });

  // Eine Runde: falsch Beantwortetes kommt am Ende genau einmal wieder; gezählt wird nur der erste Versuch.
  // „Lösung zeigen“ heißt: im Kopf gelöst – dann stuft man sich selbst ein (richtig zählt, falsch kommt einmal wieder)
  function run(stage, tasks, kind, again) {
    const total = tasks.length;
    const list = tasks.map((t) => ({ t, retry: false }));
    const missed = [];
    let i = 0, right = 0;
    const show = () => {
      if (i >= list.length) {
        stage.innerHTML = `<div class="ex-card"><div class="card pad-lg" style="text-align:center"><div class="score-ring">${right} / ${total}</div>
          <h2>${right === total ? '完璧！ Perfekt!' : right > total / 2 ? 'よくできました！' : 'がんばって！ Dranbleiben!'}</h2>
          ${missed.length ? `<div class="section-title">Zum Wiederholen</div><div class="stack" style="text-align:left">${missed.map((t) => `<div class="example"><div class="grow"><div class="jp-s" lang="ja">${kind.missed(t)}</div></div></div>`).join('')}</div>` : ''}
          <div class="row" style="justify-content:center;margin-top:16px">${App.backBtn('Übersicht')}<button class="btn btn-primary" data-again>Neue Runde</button></div></div></div>`;
        stage.querySelector('[data-again]').onclick = again;
        return;
      }
      const { t, retry } = list[i];
      stage.innerHTML = `<div class="ex-card ${App.furiClass()}"><div class="row between small muted" style="margin-bottom:8px"><span>Aufgabe ${i + 1} / ${list.length}</span>${retry ? '<span>Noch einmal</span>' : ''}</div>
        <div class="progress" style="margin-bottom:14px"><i style="width:${(i / list.length) * 100}%"></i></div>
        <div class="card pad-lg">
          <div class="small muted">${esc(kind.how)}</div>
          ${kind.prompt(t)}
          <div data-ansfield></div>
          <div class="row" style="margin-top:14px"><button class="btn btn-primary" data-check>${icon('check')} Prüfen</button><button class="btn btn-ghost" data-skip title="Im Kopf gelöst? Lösung ansehen und selbst einstufen">Lösung zeigen</button></div>
          <div data-sol></div></div></div>`;
      let done = false, waiting = false;
      // Antwortfeld wie auf den Karteikarten (App.answerField): Stift mit Vorschlägen oder Tastatur
      const field = App.answerField(stage.querySelector('[data-ansfield]'), { onEnter: () => { if (!done) check(); else { const b = stage.querySelectorAll('[data-res]'); if (b.length === 1) b[0].click(); } } });
      // Werten: richtig zählt nur beim ersten Versuch, falsch kommt am Ende genau einmal wieder
      const grade = (ok) => {
        if (ok && !retry) { right++; if (g && App.compass) App.compass.made(g.id); } // Kompass: selbst gebildet
        if (!ok) { if (!missed.includes(t)) missed.push(t); if (!retry) list.push({ t, retry: true }); }
        i++; show();
      };
      // r = Ergebnis der Prüfung; ohne r („Lösung zeigen“, im Kopf gelöst) stuft man sich selbst ein
      const finish = (r) => {
        done = true;
        field.lock();
        const ok = !!(r && r.ok);
        stage.querySelector('[data-sol]').innerHTML = `<div class="solution">${r ? App.answerVerdictHtml(r) : ''}
          <div class="small muted" style="margin-top:8px">Lösung</div><div class="sol-jp" lang="ja">${JP.ruby(t.solution)} ${App.speakBtn(t.solution)}</div>
          ${kind.after ? kind.after(t) : ''}
          ${r && !ok && !retry ? '<div class="small muted">Kommt am Ende der Runde noch einmal.</div>' : ''}
          <div class="row" style="margin-top:14px">${r ? `<button class="btn btn-primary" data-res="${ok ? 1 : 0}">Weiter ${icon('next')}</button>`
            : `<button class="btn" style="background:var(--shu-soft)" data-res="0">✗ Hatte ich falsch</button><button class="btn" style="background:var(--matcha-soft)" data-res="1">✓ Hatte ich richtig</button>`}</div></div>`;
        stage.querySelector('[data-check]').hidden = true;
        stage.querySelector('[data-skip]').hidden = true;
        stage.querySelectorAll('[data-res]').forEach((b) => { b.onclick = () => grade(b.dataset.res === '1'); });
      };
      const check = async () => {
        if (done || waiting) return;
        waiting = true;
        const val = await field.value();
        // Stift: unverändert übernommen = auch die nächsten Vorschläge der Erkennung zählen
        const rs = field.cands().map((s) => kind.check(s, t));
        let r = rs.find((x) => x && x.ok) || rs[0];
        // Diktiert und geschrieben falsch: dann zählt die Aussprache (を → 大)
        if (r && !r.ok && field.said() && App.spokenReadings) r = kind.checkSpoken(val, t, await App.spokenReadings([val])) || r;
        waiting = false;
        if (done) return;
        if (!val.trim()) { if (field.mode() === 'pen') field.hint('Nichts erkannt – schreib noch einmal oder tippe die Antwort.'); else field.inp().focus(); return; }
        if (!r) return;
        if (r.ok) field.inp().value = r.answer;
        finish(r);
      };
      stage.querySelector('[data-check]').onclick = check;
      stage.querySelector('[data-skip]').onclick = () => { if (!done) finish(null); };
    };
    show();
  }
})(window.App);
