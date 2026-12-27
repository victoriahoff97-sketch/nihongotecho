/* Nihongo Techō – Tagespensum: „Jetzt wiederholen“ bringt nur die dringendsten N Wörter am Tag (reine Logik, ohne DOM)
   Aus = alles Fällige wie immer. Wörter = Vokabeln, Ausdrücke (beide Richtungen) und Kanji lesen.
   Zeichen schreiben (Kanji und Kana zusammen) und Grammatik kommen mit eigener kleiner Grenze dazu. */
'use strict';
(function (App) {
  const L = App.pensumLogic = {};
  const DAY = 864e5;
  L.DEF = 25; L.MIN = 5; L.MAX = 300;
  L.WRITE = 10; L.GRAM = 5;
  L.GROUPS = ['word', 'write', 'gram'];

  // Eingestelltes Pensum, 0 = aus (Schalter aus oder Zahl 0)
  L.size = (st) => {
    if (!st || st.pensum !== 'on') return 0;
    const n = st.pensumSize == null || st.pensumSize === '' ? L.DEF : Math.round(+st.pensumSize);
    return !Number.isFinite(n) ? L.DEF : n <= 0 ? 0 : Math.min(L.MAX, Math.max(L.MIN, n));
  };
  L.limits = (n) => ({ word: n, write: L.WRITE, gram: L.GRAM });
  L.group = (kind) => (kind === 'write' || kind === 'gram' ? kind : 'word');
  const zero = () => ({ word: 0, write: 0, gram: 0 });

  // Wirklich bewertet – Einstufen und „Kann ich“ von Hand setzen last = checked, Einreihen lässt reps und lapses auf 0
  const reviewed = (s) => s.last > 0 && (s.reps > 0 || s.lapses > 0) && s.last !== s.checked;

  // Dringlichkeit: Zeit seit dem letzten Mal, gemessen am eigenen Abstand. 1 = heute genau fällig, 4 = viermal so lange her.
  // Ein Wort mit 1 Tag Abstand, 3 Tage zu spät (4), kommt so vor einem mit 30 Tagen Abstand (1,1).
  L.urgency = (s, end) => {
    const ivl = Math.max(1, s.ivl || 0);
    return (end - (s.last || s.due - DAY)) / DAY / ivl;
  };

  // cands = alles heute Fällige: { key, kind, s } · done = heute schon gemacht je Gruppe · lim = Grenzen je Gruppe
  // Ergebnis: { keys: Set, left: je Gruppe heute noch dran, rest: je Gruppe wartet auf die nächsten Tage }
  // Reihenfolge der Wörter: erst Wiederholungen, damit Gelerntes nicht verloren geht. Selbst Eingetragenes, das noch nie dran war,
  // bekommt trotzdem gleich ein Fünftel der Plätze; Vorgemerktes aus dem Einstufen (nd) füllt nur auf.
  L.pick = (cands, done, lim, now) => {
    const day0 = new Date(now).setHours(0, 0, 0, 0), end = new Date(now).setHours(24, 0, 0, 0);
    const keys = new Set(), left = zero(), rest = zero();
    const by = { word: [], write: [], gram: [] };
    cands.forEach((c) => {
      const g = L.group(c.kind);
      // Heute nicht gewusst und noch einmal dran: gehört immer dazu und ist schon mitgezählt
      if (reviewed(c.s) && c.s.last >= day0) { keys.add(c.key); left[g]++; return; }
      by[g].push(c);
    });
    const byUrgency = (a, b) => L.urgency(b.s, end) - L.urgency(a.s, end) || a.s.due - b.s.due || (a.key < b.key ? -1 : 1);
    L.GROUPS.forEach((g) => {
      const slots = Math.max(0, lim[g] - (done[g] || 0));
      const seen = by[g].filter((c) => reviewed(c.s) || c.s.reps > 0).sort(byUrgency);
      const fresh = by[g].filter((c) => !seen.includes(c)).sort((a, b) => a.s.due - b.s.due);
      const own = fresh.filter((c) => !c.s.nd), booked = fresh.filter((c) => c.s.nd);
      const first = own.slice(0, Math.ceil(slots / 5));
      const take = first.concat(seen, own.slice(first.length), booked).slice(0, slots);
      take.forEach((c) => keys.add(c.key));
      left[g] += take.length;
      rest[g] = by[g].length - take.length;
    });
    return { keys, left, rest };
  };

  // Heute schon bewertete Karten je Gruppe. recs: { kind, s }
  L.done = (recs, now) => {
    const day0 = new Date(now).setHours(0, 0, 0, 0), n = zero();
    recs.forEach(({ kind, s }) => { if (reviewed(s) && s.last >= day0) n[L.group(kind)]++; });
    return n;
  };

  L.sum = (x) => x.word + x.write + x.gram;
  const one = (n, a, b) => `${n} ${n === 1 ? a : b}`;
  // „25 Wörter“ · „8 Zeichen“ · „4 Grammatikpunkte“ – nur, was es gibt
  L.words = (x) => [x.word ? one(x.word, 'Wort', 'Wörter') : '', x.write ? `${x.write} Zeichen` : '', x.gram ? one(x.gram, 'Grammatikpunkt', 'Grammatikpunkte') : ''].filter(Boolean);
  L.list = (a) => (a.length < 2 ? a.join('') : `${a.slice(0, -1).join(', ')} und ${a[a.length - 1]}`);
  L.restText = (rest) => { const w = L.words(rest); return w.length ? `${L.list(w)} ${L.sum(rest) === 1 ? 'wartet' : 'warten'} noch` : ''; };
})(window.App);
