/* Nihongo Techō – Grammatik im Mix „Jetzt wiederholen“: reine Logik (kein S, keine DB, kein DOM)
   Ein fälliger Grammatikpunkt wird zu 1 oder 2 Karten (App.grammarSrs.tasksNeeded); bewertet wird der Punkt erst,
   wenn alle seine Karten beantwortet sind. Wer die Runde vorher verlässt, ändert nichts – der Punkt bleibt fällig. */
'use strict';
(function (App) {
  const M = App.grammarMix = {};
  const G = () => App.grammarSrs;
  const T = () => App.grammarTask;

  // Punkte mit mindestens einer Aufgabe (Menge je Aufgabenliste zwischengespeichert)
  let cache = null, cacheOf = null, cacheLen = -1;
  const withTasks = (tasks) => {
    if (cacheOf !== tasks || cacheLen !== (tasks || []).length) { cacheOf = tasks; cacheLen = (tasks || []).length; cache = new Set((tasks || []).map((t) => t.g)); }
    return cache;
  };
  M.hasTasks = (tasks, gid) => withTasks(tasks).has(gid);

  // Heute fällig (now = Tagesende, wie überall „fällig gilt für den ganzen Tag“)
  M.due = (items, srsGet, tasks, now) => items.filter((it) => M.hasTasks(tasks, it.id) && G().isDue(srsGet(it.id), now));
  // „Lernschlange üben“: alles in der Lernschlange, was schon freigegeben ist
  M.learning = (items, srsGet, tasks) => items.filter((it) => { const s = srsGet(it.id); return M.hasTasks(tasks, it.id) && G().status(s) === 'learn' && !s.gnew; });

  // Je Punkt tasksNeeded Einträge { it, kind: 'gram', task, part, of } – gibt es weniger Aufgaben, so viele, wie da sind
  M.entries = (items, srsGet, tasks, seen) => items.flatMap((it) => {
    const list = T().pick(tasks, it.id, G().tasksNeeded(srsGet(it.id)), seen || {});
    return list.map((task, part) => ({ it, kind: 'gram', task, part, of: list.length }));
  });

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
