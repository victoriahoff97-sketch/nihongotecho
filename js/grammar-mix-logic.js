/* Nihongo Techō – Grammatik im Mix „Jetzt wiederholen“: reine Logik (kein S, keine DB, kein DOM)
   Ein fälliger Grammatikpunkt wird zu 1 oder 2 Karten (App.grammarSrs.tasksNeeded); bewertet wird der Punkt erst,
   wenn alle seine Karten beantwortet sind. Wer die Runde vorher verlässt, ändert nichts – der Punkt bleibt fällig. */
'use strict';
(function (App) {
  const M = App.grammarMix = {};
  const G = () => App.grammarSrs;
  const T = () => App.grammarTask;

  // Hat der Punkt Aufgaben (eigene oder die des passenden Genki-Punkts)?
  M.hasTasks = (tasks, gid) => T().hasTasks(tasks, gid);

  // Heute fällig (now = Tagesende, wie überall „fällig gilt für den ganzen Tag“)
  M.due = (items, srsGet, tasks, now) => items.filter((it) => M.hasTasks(tasks, it.id) && G().isDue(srsGet(it.id), now));
  // „Lernschlange üben“: alles in der Lernschlange, was schon freigegeben ist
  M.learning = (items, srsGet, tasks) => items.filter((it) => { const s = srsGet(it.id); return M.hasTasks(tasks, it.id) && G().status(s) === 'learn'; });

  // Je Punkt tasksNeeded Einträge { it, kind: 'gram', task, part, of } – gibt es weniger Aufgaben, so viele, wie da sind
  M.entries = (items, srsGet, tasks, seen) => items.flatMap((it) => {
    const list = T().pick(tasks, it.id, G().tasksNeeded(srsGet(it.id)), seen || {});
    return list.map((task, part) => ({ it, kind: 'gram', task, part, of: list.length }));
  });

  // So viele Karten wird ein Punkt (s = sein Lernstand) – Zahlen in der App zählen Karten, also das, was in der Runde wirklich kommt
  M.cards = (s, tasks) => Math.min(G().tasksNeeded(s), T().forPoint(tasks, s.id).length);

  // Ergebnis-Sammler: add(ent, ok) → Ergebnisse des Punkts (alle Teile beantwortet) oder null.
  // dump()/collector(stand): Stand fürs Parken und fürs Rückgängig
  M.collector = (state) => {
    let open = state ? JSON.parse(JSON.stringify(state)) : {};
    return {
      add: (ent, ok) => {
        const id = ent.it.id, of = ent.of || 1;
        const rec = open[id] || (open[id] = { of, res: {} });
        rec.res[ent.part || 0] = !!ok;
        if (Object.keys(rec.res).length < rec.of) return null;
        delete open[id];
        return Array.from({ length: rec.of }, (_, i) => rec.res[i] === true);
      },
      dump: () => JSON.parse(JSON.stringify(open)),
      load: (st) => { open = st ? JSON.parse(JSON.stringify(st)) : {}; },
    };
  };
  // Antwort einer Grammatik-Karte eintragen; apply(id, ergebnisse) nur, wenn der Punkt damit fertig ist
  M.finish = (col, ent, ok, apply) => {
    const res = col.add(ent, ok);
    return res ? apply(ent.it.id, res) : null;
  };

  // Kopf der Karte: kurzer Titel (vor „ – “)
  M.shortTitle = (it) => String((it && it.title) || '').split(' – ')[0].trim();
})(window.App);
