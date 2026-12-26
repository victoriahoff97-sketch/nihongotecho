/* Nihongo Techō – Grammatik-Karte in „Jetzt wiederholen“ (und „Lernschlange üben“)
   Ein fälliger Grammatikpunkt kommt als 1–2 Aufgaben in den Mix (js/grammar-mix-logic.js): Auswahl (ein Tipp, die App prüft),
   Umformen und Bilden (Antwortfeld wie bei den Übungen, „Lösung zeigen“ + selbst einstufen). Bewertet wird der Punkt
   in der Kartenrunde (js/practice.js), sobald alle seine Aufgaben beantwortet sind. */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const JP = App.jp;
  const S = App.store;
  const M = App.grammarMix;
  const GS = App.grammarSrs;
  const GT = App.grammarTask;
  const W = App.writeLogic;

  const tasks = () => App.grammarTasks || [];
  // JLPT-Punkt ohne eigene Aufgaben: die des passenden Genki-Punkts (matches), falls der selbst nicht da ist
  GT.matchesOf = (id) => { const it = S.items.get(id); return it && Array.isArray(it.matches) ? it.matches : []; };
  const get = (id) => S.srs.get(id);
  const lessonNum = (it) => (it.lesson === '' || it.lesson == null || isNaN(+it.lesson) ? 99 : +it.lesson);
  // Ohne Lektion (JLPT-Pakete) nach Niveau: N5 vor N4 vor N3
  const levelNum = (it) => { const i = (App.JLPT_LEVELS || []).indexOf(it.level); return i < 0 ? 9 : i; };
  // Grammatik mit Aufgaben (nur die vorhandene, also freigeschaltete), in Lektionsreihenfolge
  const points = () => App.itemsOf('grammar').filter((it) => M.hasTasks(tasks(), it.id)).sort((a, b) => lessonNum(a) - lessonNum(b) || levelNum(a) - levelNum(b) || App.ord(a) - App.ord(b));
  const noteChange = () => { if (App.backup && App.backup.noteChange) App.backup.noteChange(); };

  // Wartende Punkte freigeben (höchstens 2 neue pro Tag) und die geänderten Einträge speichern
  App.grammarRelease = () => {
    const ids = GS.release(points().map((it) => get(it.id)).filter(Boolean), Date.now());
    if (!ids.length) return ids;
    const changed = ids.map(get);
    changed.forEach((s) => S.srs.set(s.id, s));
    App.db.putMany('srs', changed).catch((e) => console.error(e));
    noteChange();
    return ids;
  };
  // Heute fällige Grammatikpunkte (vorher freigeben)
  App.grammarDue = () => { App.grammarRelease(); return M.due(points(), get, tasks(), W.dayEnd(Date.now())); };
  // „Lernschlange üben“: alles, was gerade gelernt wird (frei, ändert nichts)
  App.grammarLearning = () => M.learning(points(), get, tasks());
  App.grammarEntries = (items) => M.entries(items, get, tasks(), S.settings.gramTaskSeen);
  // Hat der Punkt schon Aufgaben? (ohne Aufgaben kann er nicht in die Lernschlange)
  App.grammarHasTasks = (id) => M.hasTasks(tasks(), id);
  App.grammarOff = (id) => { const s = get(id); return !!(s && s.off); };

  // Startseite: Chip neben „Jetzt wiederholen“ – heute fällige Grammatikpunkte, Tipp = Runde nur mit Grammatik; bei 0 nichts
  App.grammarChip = () => {
    const n = App.grammarDue().length;
    if (!n) return '';
    return `<a class="btn" href="#/ueben/heute?only=grammar&auto=1" title="Heute fällige Grammatikpunkte – eine Runde nur mit Grammatik"><span lang="ja">文</span> Grammatik <span class="badge">${n}</span></a>`;
  };

  // Lernstand speichern (Liste neuer Einträge) – wie die übrige Lernstand-Logik: S.srs + db + Sicherung
  const save = async (list) => {
    if (!list.length) return;
    list.forEach((s) => S.srs.set(s.id, s));
    await App.db.putMany('srs', list);
    noteChange();
  };
  // Lernstand-Knöpfe im Grammatikeintrag: Ungeprüft = Eintrag weg · Lernschlange = einreihen (höchstens 2 neue pro Tag werden fällig)
  // · Kann ich = von Hand gesetzt, erste Kontrolle in 120–180 Tagen. Was schon so steht, bleibt unverändert.
  App.setGrammarStatus = async (id, st) => {
    if (GS.status(get(id)) === st) return;
    if (st === 'unchecked') return App.setCheck(id, 'unchecked');
    const now = Date.now();
    await save([st === 'known' ? GS.markKnown(id, now) : GS.enqueue(id, now)]);
  };
  // Schalter „Nicht mehr abfragen“: steht fest auf „Kann ich“; ausgeschaltet bleibt „Kann ich“ mit neuer Kontrolle
  App.setGrammarOff = async (id, off) => {
    const now = Date.now();
    await save([GS.setOff(get(id) || GS.markKnown(id, now), off, now)]);
  };
  // „Ganze Lektion in Lernschlange“: nur ungeprüfte Punkte mit Aufgaben; gibt die eingereihten Ids zurück
  App.grammarLessonEnqueue = async (items) => {
    const list = GS.lessonEnqueue(S.srs, items.filter((it) => App.grammarHasTasks(it.id)).map((it) => it.id), Date.now());
    await save(list);
    return list.map((s) => s.id);
  };
  // Zeile unter dem Lernstand: Stufe und nächster Termin
  const STAGE = { new: 'Neu', keimt: 'Keimt', waechst: 'Wächst', blueht: 'Blüht' };
  App.grammarNote = (id) => {
    const s = get(id), st = GS.status(s);
    if (s && s.off) return 'Nicht mehr abfragen – steht fest auf „Kann ich“';
    if (st === 'known') return s && s.chance ? `zweite Chance am ${App.fmtDate(s.chance)}` : s && s.ctl ? `nächste Kontrolle am ${App.fmtDate(s.ctl)}` : 'Kann ich';
    if (st === 'learn') return `${STAGE[GS.stage(s)] || 'Neu'} · ${s.gnew ? 'wartet – höchstens 2 neue Punkte pro Tag' : 'nächste Wiederholung ' + App.fmtDate(s.due)}`;
    return App.grammarHasTasks(id) ? 'noch ungeprüft – „Lernschlange“ holt den Punkt in „Jetzt wiederholen“' : 'Noch keine Aufgaben';
  };
  // Ergebnis eines Punkts eintragen (alle Aufgaben beantwortet)
  App.gradeGrammar = async (id, results) => {
    const s = get(id);
    if (!s) return null;
    const n = GS.after(s, results, Date.now());
    S.srs.set(id, n);
    await App.db.put('srs', n);
    noteChange();
    return n;
  };

  const gapHtml = (s) => JP.ruby(s).replace('＿＿', '<span class="drill-gap">＿＿＿</span>');
  const HOW = { choice: 'Welche Form passt?', transform: 'Forme um', build: 'Sag es auf Japanisch' };

  // Eine Karte zeichnen. o.head = Kopfzeile der Runde, o.onDone(ok) = beantwortet und weiter.
  // ent.result hält die Antwort fest (true/false), damit sie nach „Eintrag öffnen“ (Runde geparkt) weiter gilt.
  // Rückgabe: key(e) → true, wenn die Taste verbraucht wurde · stop() beim Verlassen der Karte
  const render = (stage, ent, o) => {
    const t = ent.task, it = ent.it, sol = GT.solution(t);
    App.saveSettings({ gramTaskSeen: Object.assign({}, S.settings.gramTaskSeen, { [t.id]: Date.now() }) }, { silent: true });
    const p = GT.prompt(t);
    const opts = t.kind === 'choice' ? GT.choices(t) : null;
    const prompt = t.kind === 'choice'
      ? `<div class="ex-prompt jp" lang="ja">${gapHtml(p.text)}</div><div class="small muted" style="margin:-4px 0 10px">${esc(t.de || '')}</div>
        <div class="conj-mc" data-gmc>${opts.map((s, i) => `<button class="conj-opt" data-gopt="${i}" lang="ja"><kbd>${i + 1}</kbd>${JP.ruby(s)}</button>`).join('')}</div>`
      : t.kind === 'transform'
        ? `<div class="ex-prompt jp" lang="ja">${JP.ruby(p.text)}</div><div class="small muted" style="margin:-4px 0 8px">${esc(t.de || '')}</div>`
        : `<div class="ex-prompt">${esc(p.text)}</div>`;
    stage.innerHTML = `<div class="sec-grammar ${App.furiClass()}">${o.head}
      <div class="card pad-lg gram-card">
        <div class="small muted gram-head"><span lang="ja">文</span> <b lang="ja">${esc(M.shortTitle(it))}</b></div>
        <div class="small muted" style="margin-top:6px">${esc(HOW[t.kind] || '')}${t.kind === 'transform' && t.ask ? ` – <span lang="ja">${esc(t.ask)}</span>` : ''}</div>
        ${prompt}
        ${t.kind === 'choice' ? '' : `<div data-gfield></div>
        <div class="row" style="margin-top:14px" data-gbtns><button class="btn btn-primary" data-gcheck>${icon('check')} Prüfen</button><button class="btn btn-ghost" data-gshow title="Im Kopf gelöst? Lösung ansehen und selbst einstufen">Lösung zeigen</button></div>`}
        <div data-gsol></div></div></div>`;
    const box = stage.querySelector('[data-gsol]');
    let done = false, waiting = false, finished = false;
    const solHtml = (verdict, extra = '') => `<div class="solution">${verdict}
      <div class="small muted" style="margin-top:8px">Lösung</div><div class="sol-jp" lang="ja">${JP.ruby(sol)} ${App.speakBtn(sol)}</div>${extra}</div>`;
    const why = () => `<div class="small" style="margin-top:8px">${JP.ruby(t.why || '')}</div>`;
    const finish = (ok) => { if (finished) return; finished = true; o.onDone(ok); };
    // Ergebnis steht fest: richtig → „Weiter“; falsch → Erklärung + „Eintrag öffnen“ (parkt die Runde) + „Weiter“
    const result = (ok, verdict, again) => {
      done = true;
      ent.result = ok;
      if (ok && !again && t.kind !== 'choice' && App.compass) App.compass.made(it.id); // Kompass: selbst gebildet
      box.innerHTML = solHtml(verdict || (ok ? '<div class="verdict ok">✓ Richtig</div>' : '<div class="verdict no">✗ Nicht ganz</div>'),
        `${ok ? '' : why()}<div class="row" style="margin-top:14px">${ok ? '' : `<a class="btn btn-ghost" href="${App.link(it)}" data-park>${icon('info')} Eintrag öffnen</a>`}<button class="btn btn-primary" data-gnext>Weiter ${icon('next')}</button></div>`);
      const b = box.querySelector('[data-gnext]');
      b.onclick = () => finish(ok);
      b.focus({ preventScroll: true });
    };
    // Selbst einstufen (Lösung zeigen, oder die Prüfung passt nicht): erst die Wahl entscheidet
    const selfGrade = (verdict) => {
      done = true;
      box.innerHTML = solHtml(verdict || '', `<div class="row" style="margin-top:14px"><button class="btn" style="background:var(--shu-soft)" data-gres="0">✗ Hatte ich falsch</button><button class="btn" style="background:var(--matcha-soft)" data-gres="1">✓ Hatte ich richtig</button></div>`);
      box.querySelectorAll('[data-gres]').forEach((b) => { b.onclick = () => { if (b.dataset.gres === '1') { ent.result = true; if (App.compass) App.compass.made(it.id); finish(true); } else result(false, '<div class="verdict no">✗ Hatte ich falsch</div>'); }; });
    };

    if (t.kind === 'choice') {
      const btns = () => stage.querySelectorAll('[data-gopt]');
      const mark = (pickedI) => btns().forEach((b) => { b.disabled = true; const s = opts[+b.dataset.gopt]; if (s === p.gap) b.classList.add('ok'); else if (+b.dataset.gopt === pickedI) b.classList.add('no'); });
      const choose = (i) => {
        if (done) return;
        const r = GT.check(t, opts[i]);
        mark(i);
        result(!!(r && r.ok));
      };
      btns().forEach((b) => { b.onclick = () => choose(+b.dataset.gopt); });
      if (ent.result != null) { mark(-1); result(ent.result, null, true); }
      return {
        key: (e) => {
          if (!done && /^[1-4]$/.test(e.key) && +e.key <= opts.length) { choose(+e.key - 1); return true; }
          if (done && (e.key === 'Enter' || e.key === ' ')) { const b = box.querySelector('[data-gnext]'); if (b) { b.click(); return true; } }
          return false;
        },
        stop: () => {},
      };
    }

    // Umformen / Bilden: Antwortfeld wie bei den Übungen (Stift oder Tastatur)
    const field = App.answerField(stage.querySelector('[data-gfield]'), { onEnter: () => { if (!done) check(); else { const b = box.querySelector('[data-gnext]'); if (b) b.click(); } } });
    const hideBtns = () => { field.lock(); stage.querySelector('[data-gbtns]').hidden = true; };
    const check = async () => {
      if (done || waiting) return;
      waiting = true;
      const val = await field.value();
      const readingsOf = App.kanjiReadingsReady ? await App.kanjiReadingsReady() : App.kanjiReadings ? App.kanjiReadings() : null;
      // Stift: unverändert übernommen = auch die nächsten Vorschläge der Erkennung zählen
      const rs = field.cands().map((s) => GT.check(t, s, readingsOf));
      const r = rs.find((x) => x && x.ok) || rs[0];
      // Diktiert: Die Erkennung schreibt manchmal anderes, das gleich klingt (を → 大) – dann zählt die Aussprache
      const sound = !!r && !r.ok && field.said() && App.spokenReadings ? GT.checkSpoken(t, val, await App.spokenReadings([val]), readingsOf) : false;
      waiting = false;
      if (done) return;
      if (!val.trim()) { if (field.mode() === 'pen') field.hint('Nichts erkannt – schreib noch einmal oder tippe die Antwort.'); else field.inp().focus(); return; }
      if (!r) return;
      hideBtns();
      if (sound) return result(true, '<div class="verdict ok">✓ Richtig – gleich ausgesprochen</div>');
      if (r.ok) return result(true, `<div class="verdict ok">${r.exact && t.kind === 'build' ? 'Stimmt genau ✓' : '✓ Richtig'}</div>`);
      // Passt nicht: nie automatisch falsch – vergleichen und selbst einstufen (Bilden lässt viele richtige Sätze zu)
      selfGrade(t.kind === 'build' ? '<div class="verdict half">Vergleiche selbst</div>' : '<div class="verdict no">✗ Nicht ganz – vergleiche selbst</div>');
    };
    stage.querySelector('[data-gcheck]').onclick = check;
    stage.querySelector('[data-gshow]').onclick = () => { if (done) return; hideBtns(); selfGrade(''); };
    if (ent.result != null) { hideBtns(); result(ent.result, null, true); }
    return {
      key: (e) => {
        if (done && (e.key === 'Enter' || e.key === ' ')) { const b = box.querySelector('[data-gnext]'); if (b) { b.click(); return true; } }
        return false;
      },
      stop: () => { field.lock(); },
    };
  };

  // App.grammarCard ist schon die Kachel der Grammatik-Liste (js/ui.js) – die Abfrage-Karte hängt daran, statt sie zu überschreiben
  if (typeof App.grammarCard === 'function') App.grammarCard.render = render;
  else App.grammarCard = { render };
})(window.App);
