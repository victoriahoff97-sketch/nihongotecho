/* Nihongo Techō – Grammatik üben (#/ueben/grammatik): reine Logik (kein S, keine DB, kein DOM)
   Freie Runde aus dem Aufgabenvorrat (js/grammar-task-data.js) – der Lernstand bleibt, wie er ist.
   Dazu die Umleitung der alten Übersetzen-Adresse #/ueben/saetze (Lesezeichen, alte Links). */
'use strict';
(function (App) {
  const P = App.grammarPractice = App.grammarPractice || {};
  P.N = 10; // Aufgaben pro Runde

  const qs = (o) => Object.keys(o).map((k) => `${encodeURIComponent(k)}=${encodeURIComponent(o[k])}`).join('&');

  // Alte Übersetzen-Adresse → neue Seite: g, s und gs (mit gsl, dem Namen der Kompass-Auswahl) gehen mit, alles andere
  // (Niveau, Richtung, Satzzahl) gibt es nicht mehr
  P.redirect = (q) => {
    const o = {};
    q = q || {};
    if (q.g) o.g = q.g;
    if (q.s) o.s = q.s;
    if (q.gs) { o.gs = q.gs; if (q.gsl) o.gsl = q.gsl; }
    const s = qs(o);
    return '#/ueben/grammatik' + (s ? '?' + s : '');
  };

  // Welche Grammatikpunkte die Adresse meint → { ids, from } oder null (keine Auswahl: Auswahlseite zeigen).
  // Vorrang: gs (Kompass) vor g (ein Punkt) vor s (Unterrichtsstunde) vor l (Genki-Lektion).
  // ctx: { item(id) → Eintrag | null, grammar: alle Grammatik-Einträge }
  P.points = (q, ctx) => {
    q = q || {};
    const isG = (id) => { const it = ctx.item(id); return !!(it && it.type === 'grammar'); };
    if (q.gs) return { ids: String(q.gs).split(',').filter(isG), from: 'gs' };
    if (q.g) return { ids: [q.g].filter(isG), from: 'g' };
    if (q.s) { const s = ctx.item(q.s); return { ids: ((s && s.grammarIds) || []).filter(isG), from: 's' }; }
    // JLPT-Niveau: Punkte aus den JLPT-Paketen (was es bei Genki gibt, steht dort bei der Lektion)
    // Lektionen und Niveaus lassen sich zusammen ankreuzen: l=2,10 · lvl=N5,N4 · beides zugleich (from 'mix')
    const ls = P.list(q.l), vs = P.list(q.lvl);
    if (!ls.length && !vs.length) return null;
    const ids = ctx.grammar.filter((it) => vs.some((v) => it.source === 'JLPT ' + v)
      || ((it.source === 'Genki I' || it.source === 'Genki II') && ls.includes(String(it.lesson)))).map((it) => it.id);
    return { ids, from: ls.length && vs.length ? 'mix' : ls.length ? 'l' : 'lvl' };
  };
  P.list = (v) => Array.from(new Set(String(v || '').split(',').map((x) => x.trim()).filter(Boolean)));

  // Angekreuzte Auswahl → Adresse (Lektionen aufsteigend, Niveaus N5 vor N4 vor N3)
  P.hash = (ls, vs) => {
    const o = {};
    const l = Array.from(new Set(ls || [])).map(String).sort((a, b) => a - b);
    const v = Array.from(new Set(vs || [])).map(String).sort().reverse();
    if (l.length) o.l = l.join(',');
    if (v.length) o.lvl = v.join(',');
    const s = Object.keys(o).map((k) => `${k}=${o[k]}`).join('&');
    return '#/ueben/grammatik' + (s ? '?' + s : '');
  };
  // Überschrift der Auswahl: „Genki I · Lektionen 2 + 10 · JLPT N5“; book(l) nennt das Buch zur Lektion
  P.label = (q, book) => {
    const ls = P.list(q && q.l).sort((a, b) => a - b), vs = P.list(q && q.lvl);
    const by = {};
    ls.forEach((l) => { const b = book(l); (by[b] = by[b] || []).push(l); });
    const parts = Object.keys(by).map((b) => `${b} · Lektion${by[b].length > 1 ? 'en' : ''} ${by[b].join(' + ')}`);
    if (vs.length) parts.push('JLPT ' + vs.join(' + '));
    return parts.join(' · ');
  };

  // Laufende Runde merken, wenn man die Seite verlässt (nachschauen, Menü, Zurück-Taste): Kommt man auf dieselbe
  // Adresse zurück, geht es bei derselben Aufgabe weiter. Fertige Runden merkt man nicht.
  // st: { hash, tasks, i, right, missed: [Aufgaben-ids] }
  P.keep = (st) => (st && st.tasks && st.i < st.tasks.length ? st : null);
  // Fortsetzen: Aufgaben, deren Punkt es nicht mehr gibt, fallen weg (die Nummer rückt entsprechend nach)
  P.resume = (kept, hash, has) => {
    if (!kept || kept.hash !== hash) return null;
    const before = kept.tasks.slice(0, kept.i).filter((t) => has(t.g)).length;
    const tasks = kept.tasks.filter((t) => has(t.g));
    if (before >= tasks.length) return null;
    return { tasks, i: before, right: Math.min(kept.right, before), missed: (kept.missed || []).filter((id) => tasks.some((t) => t.id === id)) };
  };

  // Eine Runde: reihum je Punkt die nächste Aufgabe (am längsten nicht gesehen zuerst, App.grammarTask.pick),
  // bis n erreicht oder alles verbraucht ist; Punkte ohne Aufgaben fallen weg. shuffle mischt am Ende.
  P.round = (gids, tasks, seen, n, shuffle) => {
    // Punkte, die am längsten nicht dran waren, zuerst – sonst kämen bei vielen Punkten (N3, Lernschlange) immer dieselben zehn
    const at = (l) => Math.max(...l.map((t) => (seen && seen[t.id]) || 0));
    const lists = (gids || []).map((g) => App.grammarTask.pick(tasks, g, Infinity, seen || {})).filter((l) => l.length)
      .map((l) => ({ l, at: at(l) })).sort((a, b) => a.at - b.at).map((x) => x.l);
    const out = [];
    for (let r = 0; out.length < n && lists.some((l) => l.length > r); r++) {
      for (const l of lists) { if (out.length >= n) break; if (l[r]) out.push(l[r]); }
    }
    return shuffle ? shuffle(out) : out;
  };
})(window.App);
