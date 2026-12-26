/* Nihongo Techō – Grammatik-Aufgaben: Auswahl, Antwortprüfung, Anzeige (reine Logik)
 * Aufgabenformat: siehe js/grammar-task-data.js. Die Lücke/das Ziel steht in {…}; ein {…} direkt vor [ ist
 * dagegen Furigana ({複数}[ふくすう]) und keine Lücke. */
'use strict';
(function (App) {
  const G = App.grammarTask = {};

  const GAP = /\{([^}]*)\}(?!\[)/;
  const GAP_ALL = /\{([^}]*)\}(?!\[)/g;
  // Lösung ohne Lückenklammern (Furigana bleibt)
  G.solution = (t) => String(t.jp || '').replace(GAP_ALL, '$1');
  // Inhalt der Lücke (für choice die richtige Option), sonst null
  G.gapOf = (t) => { const m = GAP.exec(String(t.jp || '')); return m ? m[1] : null; };

  // Woher ein Punkt seine Aufgaben nimmt: eigene oder – JLPT-Punkt ohne Genki – die der Genki-Punkte, die dasselbe
  // behandeln (matches). Die App trägt hier den Eintrag-Zugriff ein (js/grammar-card.js); ohne Eintrag nur eigene.
  G.matchesOf = null; // (gid) → [ids] | undefined
  const index = new WeakMap(); // Aufgabenliste → { len, map: Punkt → Aufgaben }
  const byPoint = (tasks) => {
    let x = index.get(tasks);
    if (!x || x.len !== tasks.length) {
      x = { len: tasks.length, map: new Map() };
      tasks.forEach((t) => { if (!x.map.has(t.g)) x.map.set(t.g, []); x.map.get(t.g).push(t); });
      index.set(tasks, x);
    }
    return x.map;
  };
  G.forPoint = (tasks, gid) => {
    if (!tasks || !tasks.length) return [];
    const map = byPoint(tasks), own = map.get(gid);
    if (own) return own.slice();
    const more = (G.matchesOf && G.matchesOf(gid)) || [];
    // g = der JLPT-Punkt: Karte, Lernstand und „Eintrag öffnen“ gehören zu ihm
    return more.flatMap((id) => map.get(id) || []).map((t) => Object.assign({}, t, { g: gid }));
  };
  G.hasTasks = (tasks, gid) => {
    if (!tasks || !tasks.length) return false;
    const map = byPoint(tasks);
    return map.has(gid) || ((G.matchesOf && G.matchesOf(gid)) || []).some((id) => map.has(id));
  };

  // n Aufgaben eines Punkts: am längsten nicht gesehen zuerst (ungesehen = 0, dann in Listenreihenfolge);
  // bei n >= 2 ist die zweite möglichst von anderer Art als die erste
  G.pick = (tasks, gid, n, seen) => {
    const s = seen || {};
    const list = G.forPoint(tasks, gid)
      .map((t, i) => ({ t, i, at: s[t.id] || 0 }))
      .sort((a, b) => a.at - b.at || a.i - b.i)
      .map((x) => x.t);
    const out = [];
    while (out.length < n && list.length) {
      let idx = 0;
      if (out.length === 1) { const d = list.findIndex((t) => t.kind !== out[0].kind); if (d > 0) idx = d; }
      out.push(list.splice(idx, 1)[0]);
    }
    return out;
  };

  const rand = (a) => { const r = a.slice(); for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; };
  // 4 Optionen einer choice-Aufgabe: Lösung (aus {…}) + 3 falsche, durch shuffle gemischt
  G.choices = (t, shuffle) => (shuffle || rand)([G.gapOf(t)].concat(t.wrong || []));

  // → { ok, exact } | null (nichts eingegeben)
  G.check = (t, raw, readingsOf) => {
    if (t.kind === 'choice') {
      const a = String(raw ?? '').trim();
      if (!a) return null;
      return { ok: a === G.gapOf(t), exact: true };
    }
    const r = App.drillLogic.sameAnswer(raw, [G.solution(t)].concat(t.alt || []), readingsOf);
    return r ? { ok: !!r.ok, exact: !!r.exact } : null;
  };

  // Diktiert und geschrieben falsch: nach der Aussprache prüfen → true/false (Umformen, Bilden)
  G.checkSpoken = (t, raw, readings, readingsOf) => t.kind !== 'choice' && !!App.drillLogic.spokenAnswer(raw, [G.solution(t)].concat(t.alt || []), readings, readingsOf);

  // Anzeige: choice = Satz mit ＿＿ und die richtige Option in gap; transform = Ausgangssatz; build = Deutsch
  G.prompt = (t) => {
    if (t.kind === 'choice') return { text: String(t.jp).replace(GAP, '＿＿'), gap: G.gapOf(t) };
    return { text: t.kind === 'transform' ? t.from : t.de, gap: null };
  };
})(window.App = window.App || {});
