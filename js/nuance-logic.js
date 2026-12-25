/* Nihongo Techō – Der feine Unterschied (reine Logik, ohne DOM). Texte: js/nuance-data.js · Anzeige: js/nuances.js */
'use strict';
(function (App) {
  const JP = App.jp;
  const N = App.nuance = {};

  const strip = (s) => String(s ?? '').replace(/[\s　〜～~]/g, '');

  // Schlüssel „Schreibung|Lesung“ eines Eintrags (Vokabel oder Ausdruck). Bei Kanji zählt die Lesung mit (開く あく / ひらく).
  N.key = (it) => {
    if (!it) return '';
    const g = it.type === 'phrase' ? it.gen || {} : it;
    let kanji = strip(g.kanji), kana = strip(g.kana);
    if (it.type === 'phrase' && !kana) { kanji = strip(JP.plain(it.jp)); kana = strip(JP.kana(it.jp)); }
    return kana || kanji ? (kanji || kana) + '|' + kana : '';
  };
  const keys = (w) => w._k || (w._k = [w.jp].concat(w.alt || []).map((f) => JP.plain(f) + '|' + JP.kana(f)));
  const hasKey = (w, k) => !!k && keys(w).includes(k);
  N.matches = (w, it) => hasKey(w, N.key(it));

  // Alle Einträge nach Schlüssel; bei mehreren (Genki, JLPT, WaniKani) der mit dem höchsten rank.
  // Einmal bauen, dann schnell nachschlagen – mit allen Paketen sind es Tausende Wörter.
  N.index = (items, rank = () => 0) => {
    const map = new Map();
    for (const it of items) { const k = N.key(it); if (k && (!map.has(k) || rank(it) > rank(map.get(k)))) map.set(k, it); }
    return map;
  };
  N.itemOf = (w, map, rank = () => 0) => keys(w).map((k) => map.get(k)).filter(Boolean).sort((x, y) => rank(y) - rank(x))[0] || null;

  N.groupsOf = (it) => { const k = N.key(it); return App.NUANCES.filter((g) => g.w.some((w) => hasKey(w, k))); };

  // 2 = meist austauschbar · 1 = nur manchmal · 0 = nicht
  N.swap = (g, a, b) => (typeof g.s === 'number' ? g.s : g.s[Math.min(a, b) + '-' + Math.max(a, b)]);

  // Gruppen für den Reiter „Gleiche Bedeutung“, die er nicht selbst findet: Er sucht nur in Vokabeln, 隣 und そば
  // stehen aber unter Ausdrücke. Fehlt eine Erklärung dort ganz, kommt sie als eigene Gruppe dazu.
  N.extraGroups = (groups, items, rank = () => 0) => {
    const map = N.index(items, rank);
    const twoOf = (g, list) => g.w.filter((w) => list.some((it) => N.matches(w, it))).length > 1;
    return App.NUANCES.filter((g) => !groups.some((x) => twoOf(g, x.items)))
      .map((g) => ({ key: 'nu:' + g.id, labels: [g.t], items: [...new Set(g.w.map((w) => N.itemOf(w, map, rank)).filter(Boolean))] }))
      .filter((x) => x.items.length > 1);
  };

  // Zwei Einträge derselben Gruppe → { g, a, b, swap }, sonst null
  N.pairOf = (x, y) => {
    for (const g of N.groupsOf(x)) {
      const a = g.w.findIndex((w) => N.matches(w, x)), b = g.w.findIndex((w) => N.matches(w, y));
      if (b >= 0 && a !== b) return { g, a, b, swap: N.swap(g, a, b) };
    }
    return null;
  };

  const ask = (g, q, n) => { const [a, b] = q.i || [0, 1]; return { id: g.id + '#' + n, g, q, a, b }; };

  // Fragen, bei denen beide Wörter mindestens in der Lernschlange sind (oder schon gelernt).
  // Dasselbe Wort kann mehrere Einträge haben (Genki, JLPT, WaniKani): einer davon reicht.
  N.questions = (groups, items, statusOf) => {
    const mine = N.index(items.filter((it) => statusOf(it.id) !== 'unchecked'));
    return groups.flatMap((g) => {
      const have = g.w.map((w) => !!N.itemOf(w, mine));
      return g.q.map((q, n) => ask(g, q, n)).filter((x) => have[x.a] && have[x.b]);
    });
  };

  // Runde: gemischt, noch nie oder am längsten nicht Gesehenes zuerst (seen: id → Zeit)
  N.round = (list, n, seen, shuffle) => {
    const old = shuffle(list.slice()).sort((x, y) => (seen[x.id] || 0) - (seen[y.id] || 0)).slice(0, n);
    return shuffle(old);
  };

  // Form in der Lücke: k = 0 (Wort a) oder 1 (Wort b)
  N.form = (x, k) => (x.q.p ? x.q.p[k] : x.g.w[k ? x.b : x.a].jp);
  N.fill = (x, k = x.q.ok === 1 ? 1 : 0) => x.q.jp.replace('＿', N.form(x, k));

  // Zwei Beispielsätze für den Kasten: einer, in dem beides geht (wenn es ihn gibt), und einer, in dem nur eins passt
  N.examples = (g) => {
    const all = g.q.map((q, n) => ask(g, q, n));
    const both = all.find((x) => x.q.ok === 2), one = all.filter((x) => x.q.ok !== 2);
    return both ? [both, one[0]] : one.slice(0, 2);
  };
})(window.App);
