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
    if (q.lvl) return { ids: ctx.grammar.filter((it) => it.source === 'JLPT ' + q.lvl).map((it) => it.id), from: 'lvl' };
    if (q.l) return { ids: ctx.grammar.filter((it) => (it.source === 'Genki I' || it.source === 'Genki II') && String(it.lesson) === String(q.l)).map((it) => it.id), from: 'l' };
    return null;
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
