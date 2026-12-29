/* Nihongo Techō – Kanji-Sudoku (#/ueben/sudoku): reine Logik (kein DOM, keine DB)
   Sets lesen, Abgleich mit Genki, Rätsel mit genau einer Lösung, Beschriftungen, Stift-Erkennung unter neun Kanji. */
'use strict';
(function (App) {
  const K = App.sudokuLogic = {};
  const N = 81;

  // ---------- Sets ----------
  const toSet = ([id, level, theme, title, part, chars, tip]) => ({ id, level, theme, title, part, chars: Array.from(chars), tip });
  let cache = null;
  K.sets = () => (cache = cache || (App.SUDOKU_SETS || []).map(toSet));
  K.set = (id) => K.sets().find((s) => s.id === id) || null;

  // Genki-Lektion als eine Zahl (Genki II zählt ab 13 weiter); 0 = nicht aus Genki
  K.genkiLesson = (it) => (it && /^Genki I{1,2}$/.test(it.source || '') && +it.lesson > 0 ? +it.lesson : 0);
  K.genkiLabel = (l) => (l ? `Genki ${l > 12 ? 'II' : 'I'} · L${l}` : '');
  // Abgleich eines Sets: wie viele Kanji aus welchem Band, und ab welcher Lektion alle neun dran waren (0 = nie ganz)
  K.genkiOf = (set, lessonOf) => {
    const ls = set.chars.map(lessonOf);
    return { one: ls.filter((l) => l > 0 && l <= 12).length, two: ls.filter((l) => l > 12).length, from: ls.every(Boolean) ? Math.max(...ls) : 0 };
  };
  // Liste filtern: Stufe und „bis Genki-Lektion“ (nur Sets, deren neun Kanji bis dahin alle dran waren)
  K.filter = (sets, { level, upto } = {}, lessonOf) => sets.filter((s) => {
    if (level && s.level !== level) return false;
    if (!upto) return true;
    const g = K.genkiOf(s, lessonOf);
    return g.from > 0 && g.from <= upto;
  });

  // ---------- Eigene Sets: selbst ausgesucht oder gewürfelt ----------
  // Gespeichert in state.own als { id, title, chars: "neun Kanji", at }. Kennungen beginnen mit „eigen-“, damit sie nie einem fertigen Set gleichen.
  K.isKanji = (c) => typeof c === 'string' && Array.from(c).length === 1 && /[㐀-䶿一-鿿豈-﫿]/.test(c);
  const ownSet = (o) => {
    const chars = o && typeof o.chars === 'string' ? Array.from(o.chars) : [];
    return o && /^eigen-/.test(o.id || '') && chars.length === 9 && new Set(chars).size === 9 && chars.every(K.isKanji)
      ? { id: o.id, own: true, level: '', theme: '', title: o.title || K.ownTitle(chars), part: '', chars, tip: '' } : null;
  };
  K.ownTitle = (chars) => chars.slice(0, 3).join('・') + ' …';
  K.ownSets = (state) => ((state && state.own) || []).map(ownSet).filter(Boolean);
  K.find = (state, id) => K.set(id) || K.ownSets(state).find((s) => s.id === id) || null;
  // Speichern: dieselben neun Kanji (egal in welcher Reihenfolge) gibt es nur einmal → { state, id, fresh }
  K.addOwn = (state, chars, now) => {
    const key = (a) => Array.from(a).sort().join(''), list = (state.own || []), old = list.find((o) => ownSet(o) && key(o.chars) === key(chars));
    if (old) return { state, id: old.id, fresh: false };
    let id = 'eigen-' + now.toString(36);
    while (list.some((o) => o.id === id)) id += 'x';
    return { state: Object.assign({}, state, { own: [{ id, title: '', chars: chars.join(''), at: now }].concat(list) }), id, fresh: true };
  };
  K.renameOwn = (state, id, title) => Object.assign({}, state, { own: (state.own || []).map((o) => (o.id === id ? Object.assign({}, o, { title: String(title || '').trim().slice(0, 34) }) : o)) });
  K.removeOwn = (state, id) => {
    const sets = Object.assign({}, state.sets); delete sets[id];
    return Object.assign({}, state, { own: (state.own || []).filter((o) => o.id !== id), sets });
  };

  // Auf neun auffüllen: keep bleibt stehen, der Rest kommt aus pool (ohne Doppelte).
  // kind 'aehnlich': immer das Zeichen, das den schon gewählten am ähnlichsten sieht (look = packs/lookalike-index.js), unter den
  // besten drei gewürfelt; sonst rein zufällig. → { chars, loose } – loose = wie viele mangels Ähnlichkeit irgendwelche sind.
  K.fill = (keep, pool, kind, look = {}, rnd = Math.random) => {
    const out = [...new Set(keep)].slice(0, 9), free = new Set(pool.filter((c) => !out.includes(c)));
    const near = new Map(); let loose = 0;
    const rank = (a, b) => { const i = Array.from(look[a] || '').indexOf(b); return i < 0 ? 0 : 1 / (i + 2); };
    const learn = (c) => free.forEach((f) => { const s = rank(c, f) + rank(f, c); if (s) near.set(f, (near.get(f) || 0) + s); });
    const take = (c) => { out.push(c); free.delete(c); near.delete(c); if (kind === 'aehnlich') learn(c); };
    const any = () => { const a = [...free]; return a[Math.floor(rnd() * a.length)]; };
    if (kind === 'aehnlich') out.forEach(learn);
    while (out.length < 9 && free.size) {
      const best = [...near].sort((a, b) => b[1] - a[1]).slice(0, 3);
      if (kind === 'aehnlich' && best.length) take(best[Math.floor(rnd() * best.length)][0]);
      else { if (kind === 'aehnlich' && out.length) loose++; take(any()); }
    }
    return { chars: out, loose };
  };
  // Neun neue würfeln. Bei „ähnlich“ mehrere Anläufe mit verschiedenen Anfängen: der mit den wenigsten Lückenfüllern gewinnt.
  K.roll = (pool, kind, look, rnd = Math.random) => {
    let best = null;
    for (let i = 0; i < (kind === 'aehnlich' ? 12 : 1); i++) {
      const r = K.fill([], pool, kind, look, rnd);
      if (!best || r.loose < best.loose) best = r;
      if (!best.loose) break;
    }
    return best;
  };
  // Bausteine, die in mindestens zwei der neun stecken: [{ name, de, chars }], häufigste zuerst. partsOf(c) → [[Zeichen, Deutsch], …]
  K.shared = (chars, partsOf) => {
    const m = new Map();
    chars.forEach((c) => new Map(partsOf(c).concat([[c, '']])).forEach((de, g) => { const e = m.get(g) || { name: g, de: '', chars: [] }; e.de = e.de || de; e.chars.push(c); m.set(g, e); }));
    return [...m.values()].filter((e) => e.chars.length > 1).sort((a, b) => b.chars.length - a.chars.length);
  };

  // ---------- Rätsel ----------
  const rowOf = (i) => Math.floor(i / 9), colOf = (i) => i % 9, boxOf = (i) => Math.floor(rowOf(i) / 3) * 3 + Math.floor(colOf(i) / 3);
  const PEERS = Array.from({ length: N }, (_, i) => Array.from({ length: N }, (_x, j) => j).filter((j) => j !== i && (rowOf(i) === rowOf(j) || colOf(i) === colOf(j) || boxOf(i) === boxOf(j))));
  K.peers = (i) => PEERS[i];
  const shuffled = (a, rnd) => { const o = a.slice(); for (let i = o.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [o[i], o[j]] = [o[j], o[i]]; } return o; };
  const bits = (m) => { let n = 0; for (; m; m &= m - 1) n++; return n; };

  // Lösungen zählen (höchstens max); first = erste gefundene Lösung. rnd: Reihenfolge der Versuche würfeln
  const solve = (cells, max, rnd) => {
    const g = cells.slice(), R = Array(9).fill(0), C = Array(9).fill(0), B = Array(9).fill(0);
    for (let i = 0; i < N; i++) if (g[i] >= 0) {
      const b = 1 << g[i];
      if ((R[rowOf(i)] | C[colOf(i)] | B[boxOf(i)]) & b) return { count: 0, first: null };
      R[rowOf(i)] |= b; C[colOf(i)] |= b; B[boxOf(i)] |= b;
    }
    let count = 0, first = null;
    const step = () => {
      let at = -1, free = 0, least = 10;
      for (let i = 0; i < N; i++) if (g[i] < 0) {
        const f = 511 & ~(R[rowOf(i)] | C[colOf(i)] | B[boxOf(i)]), n = bits(f);
        if (n < least) { least = n; at = i; free = f; if (n < 2) break; }
      }
      if (at < 0) { count++; first = first || g.slice(); return; }
      let vals = [0, 1, 2, 3, 4, 5, 6, 7, 8].filter((v) => free & (1 << v));
      if (rnd) vals = shuffled(vals, rnd);
      for (const v of vals) {
        const b = 1 << v, r = rowOf(at), c = colOf(at), x = boxOf(at);
        g[at] = v; R[r] |= b; C[c] |= b; B[x] |= b;
        step();
        g[at] = -1; R[r] &= ~b; C[c] &= ~b; B[x] &= ~b;
        if (count >= max) return;
      }
    };
    step();
    return { count, first };
  };
  K.solutions = (cells, max = 2) => solve(cells, max).count;

  // Länge = wie viele Felder man selbst füllt (das Üben zählt, nicht das Knobeln)
  K.SIZES = { kurz: { label: 'Kurz', open: 27 }, mittel: { label: 'Mittel', open: 40 }, lang: { label: 'Lang', open: 51 } };
  // Neues Rätsel: { puzzle, solution } mit Feldern 0–8 (−1 = leer), immer genau eine Lösung.
  // Offene Felder verteilen sich gleichmäßig auf die neun Kanji, damit man jedes übt.
  K.generate = (open, rnd = Math.random) => {
    const solution = solve(Array(N).fill(-1), 1, rnd).first, puzzle = solution.slice(), out = Array(9).fill(0);
    let left = open;
    for (let cap = Math.ceil(open / 9); left > 0 && cap <= 9; cap++) {
      for (const i of shuffled(puzzle.map((_, k) => k), rnd)) {
        if (!left) break;
        const v = puzzle[i];
        if (v < 0 || out[v] >= cap) continue;
        puzzle[i] = -1;
        if (solve(puzzle, 2).count === 1) { out[v]++; left--; } else puzzle[i] = v;
      }
    }
    return { puzzle, solution };
  };

  // Speicherform: 81 Zeichen, Punkt = leer
  K.pack = (cells) => cells.map((v) => (v < 0 ? '.' : v)).join('');
  K.unpack = (s) => (typeof s === 'string' && /^[0-8.]{81}$/.test(s) ? Array.from(s, (c) => (c === '.' ? -1 : +c)) : null);

  K.newGame = (mode, size, rnd) => {
    const { puzzle, solution } = K.generate((K.SIZES[size] || K.SIZES.kurz).open, rnd);
    return { mode, size, puz: K.pack(puzzle), sol: K.pack(solution), cells: K.pack(puzzle), errors: 0, hints: 0, ms: 0, mix: {} };
  };
  // Gespeichertes Spiel prüfen: passt es nicht zusammen, gilt es als nicht vorhanden
  K.validGame = (g) => {
    const p = g && K.unpack(g.puz), s = g && K.unpack(g.sol), c = g && K.unpack(g.cells);
    return !!(p && s && c && !s.includes(-1) && p.every((v, i) => v < 0 || (v === s[i] && c[i] === v)));
  };
  // Kanji v in Feld i setzen (−1 = leeren). Vorgegebenes bleibt stehen. Verwechslungen: mix["soll>ist"] = Anzahl
  K.place = (game, i, v, hint) => {
    const puz = K.unpack(game.puz), sol = K.unpack(game.sol), cells = K.unpack(game.cells);
    if (puz[i] >= 0 || cells[i] === v) return { game, ok: cells[i] === sol[i], changed: false };
    cells[i] = v;
    const ok = v === sol[i], g = Object.assign({}, game, { cells: K.pack(cells), mix: Object.assign({}, game.mix) });
    if (hint) g.hints++;
    else if (v >= 0 && !ok) { const key = sol[i] + '>' + v; g.errors++; g.mix[key] = (g.mix[key] || 0) + 1; }
    return { game: g, ok, changed: true };
  };
  // Warum passt es nicht? 'row' | 'col' | 'box' | '' (steht dort noch nicht doppelt)
  K.clash = (cells, i, v) => {
    const j = PEERS[i].find((k) => cells[k] === v);
    if (j === undefined) return '';
    return rowOf(j) === rowOf(i) ? 'row' : colOf(j) === colOf(i) ? 'col' : 'box';
  };
  // noch fehlende Felder je Kanji (nur richtig Gesetztes zählt)
  K.missing = (game) => { const s = K.unpack(game.sol), c = K.unpack(game.cells), out = Array(9).fill(0); s.forEach((v, i) => { if (c[i] !== v) out[v]++; }); return out; };
  K.done = (game) => game.cells === game.sol;
  // häufigste Verwechslungen: beide Richtungen zusammen, [[a, b, Anzahl], …]
  K.mixups = (mix, max = 3) => {
    const m = new Map();
    Object.entries(mix || {}).forEach(([k, n]) => { const [a, b] = k.split('>').map(Number), key = Math.min(a, b) + '-' + Math.max(a, b); m.set(key, (m.get(key) || 0) + n); });
    return [...m].sort((x, y) => y[1] - x[1]).slice(0, max).map(([k, n]) => k.split('-').map(Number).concat(n));
  };

  // ---------- Zusammensetzen: Bausteine eines Sets ----------
  // „木0123 交456789“ → [{ name, s: Strichnummern }]
  K.partsOf = (c) => String((App.SUDOKU_PARTS || {})[c] || '').split(' ').filter(Boolean).map((p) => {
    const [, name, s] = /^([^0-9a-z]*)([0-9a-z]+)$/.exec(p); return { name, s: Array.from(s, (x) => parseInt(x, 36)) };
  });
  // templates: Striche je Kanji → { tiles: [{ name, de, paths }], recipe: je Kanji die Nummern seiner Bausteine }
  // Gleich heißt: gleicher Name – oder (Einzelstriche, namenlose Teile) gleiche Form. So gibt es jeden Baustein nur einmal.
  K.kit = (chars, templates) => {
    const tiles = [], shapes = [];
    const recipe = chars.map((c, v) => K.partsOf(c).map((p) => {
      const paths = p.s.map((n) => templates[v][n]), shape = normal(paths.map(K.pathPoints));
      let i = tiles.findIndex((t, k) => (t.name && t.name === p.name) || ((!t.name || !p.name || paths.length === 1) && t.paths.length === paths.length && distance(shape, shapes[k]) < 0.16));
      if (i < 0) { i = tiles.length; tiles.push({ name: p.name, de: (App.SUDOKU_PART_DE || {})[p.name] || '', paths }); shapes.push(shape); }
      return i;
    }).sort((a, b) => a - b));
    return { tiles, recipe };
  };
  // Welche Kanji des Sets bestehen genau aus diesen Bausteinen? (Reihenfolge egal; mehrere, wenn nur die Lage anders ist: 末 未)
  K.build = (picked, recipe) => { const k = picked.slice().sort((a, b) => a - b).join(); return recipe.map((r, v) => (r.join() === k ? v : -1)).filter((v) => v >= 0); };
  // Lohnt sich das Zusammensetzen? Nur wenn die meisten der neun wirklich aus Teilen bestehen (nicht bei 日 月 木 …)
  K.canBuild = (set) => set.chars.filter((c) => K.partsOf(c).length > 1).length >= 5;

  // ---------- Stift: welches der neun Kanji wurde geschrieben? ----------
  // SVG-Pfad (KanjiVG: M/C/S/L/H/V/Q/T, groß und klein) → Punktfolge
  K.pathPoints = (d) => {
    const toks = String(d).match(/[a-zA-Z]|-?\d*\.?\d+(?:e-?\d+)?/g) || [], NARG = { M: 2, L: 2, C: 6, S: 4, Q: 4, T: 2, H: 1, V: 1, Z: 0 };
    const out = []; let x = 0, y = 0, cx = 0, cy = 0, cmd = 'M', i = 0;
    while (i < toks.length) {
      if (/[a-zA-Z]/.test(toks[i])) cmd = toks[i++];
      const up = cmd.toUpperCase(), rel = cmd !== up, n = NARG[up];
      if (!n) { if (n === undefined) break; continue; }
      const a = toks.slice(i, i + n).map(Number);
      if (a.length < n || a.some(Number.isNaN)) break;
      i += n;
      if (up === 'H') { x = rel ? x + a[0] : a[0]; out.push([x, y]); cx = x; cy = y; continue; }
      if (up === 'V') { y = rel ? y + a[0] : a[0]; out.push([x, y]); cx = x; cy = y; continue; }
      const p = a.map((v, k) => (rel ? v + (k % 2 ? y : x) : v)), ex = p[n - 2], ey = p[n - 1];
      if (up === 'C' || up === 'S') {
        const [x1, y1, x2, y2] = up === 'C' ? p : [2 * x - cx, 2 * y - cy, p[0], p[1]];
        for (let t = 1; t <= 8; t++) { const u = t / 8, w = 1 - u; out.push([w * w * w * x + 3 * w * w * u * x1 + 3 * w * u * u * x2 + u * u * u * ex, w * w * w * y + 3 * w * w * u * y1 + 3 * w * u * u * y2 + u * u * u * ey]); }
        cx = x2; cy = y2;
      } else { out.push([ex, ey]); cx = ex; cy = ey; }
      x = ex; y = ey;
      if (up === 'M') cmd = rel ? 'l' : 'L';
    }
    return out;
  };
  const SAMPLES = 6, FINE = 13; // Punkte je Strich; FINE für zusammengezogene Striche
  const resample = (pts, SAMPLES = 6) => {
    const len = [0];
    for (let i = 1; i < pts.length; i++) len.push(len[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    const total = len[len.length - 1], out = [];
    for (let s = 0, i = 0; s < SAMPLES; s++) {
      const want = (total * s) / (SAMPLES - 1);
      while (i < pts.length - 2 && len[i + 1] < want) i++;
      const a = pts[i], b = pts[i + 1] || a, seg = (len[i + 1] || 0) - len[i], t = seg > 0 ? Math.min(1, (want - len[i]) / seg) : 0;
      out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
    return out;
  };
  // Größe und Lage angleichen: Seitenverhältnis bleibt, die längere Seite wird 1, Mitte auf 0
  const normal = (strokes) => {
    const all = strokes.flat(), xs = all.map((p) => p[0]), ys = all.map((p) => p[1]);
    const x0 = Math.min(...xs), x1 = Math.max(...xs), y0 = Math.min(...ys), y1 = Math.max(...ys), k = Math.max(x1 - x0, y1 - y0) || 1;
    const raw = strokes.map((s) => s.map((p) => [(p[0] - (x0 + x1) / 2) / k, (p[1] - (y0 + y1) / 2) / k]));
    return Object.assign(raw.map((s) => resample(s)), { raw });
  };
  const strokeCost = (a, b, order) => {
    let f = 0, r = 0;
    for (let i = 0; i < SAMPLES; i++) { f += Math.hypot(a[i][0] - b[i][0], a[i][1] - b[i][1]); const c = b[SAMPLES - 1 - i]; r += Math.hypot(a[i][0] - c[0], a[i][1] - c[1]); }
    return Math.min(1, (Math.min(f, r + 0.6) / SAMPLES) * 2.2 + order); // verkehrt herum gezogen: kleiner Aufschlag
  };
  // billigste Zuordnung Strich ↔ Strich (Ungarische Methode, quadratische Matrix)
  const assign = (cost) => {
    const n = cost.length, u = Array(n + 1).fill(0), v = Array(n + 1).fill(0), p = Array(n + 1).fill(0), way = Array(n + 1).fill(0);
    for (let i = 1; i <= n; i++) {
      p[0] = i; let j0 = 0;
      const minv = Array(n + 1).fill(Infinity), used = Array(n + 1).fill(false);
      do {
        used[j0] = true;
        const i0 = p[j0]; let delta = Infinity, j1 = 0;
        for (let j = 1; j <= n; j++) if (!used[j]) {
          const c = cost[i0 - 1][j - 1] - u[i0] - v[j];
          if (c < minv[j]) { minv[j] = c; way[j] = j0; }
          if (minv[j] < delta) { delta = minv[j]; j1 = j; }
        }
        for (let j = 0; j <= n; j++) if (used[j]) { u[p[j]] += delta; v[j] -= delta; } else minv[j] -= delta;
        j0 = j1;
      } while (p[j0]);
      do { const j1 = way[j0]; p[j0] = p[j1]; j0 = j1; } while (j0);
    }
    return -v[0];
  };
  const EXTRA = 0.6; // Strich zu viel oder zu wenig
  const distance = (A, B) => {
    const n = Math.max(A.length, B.length);
    const cost = Array.from({ length: n }, (_, i) => Array.from({ length: n }, (_x, j) => (i < A.length && j < B.length ? strokeCost(A[i], B[j], 0.12 * Math.abs(i / A.length - j / B.length)) : EXTRA)));
    const d = assign(cost) / n;
    return A.length < B.length ? Math.min(d, joined(A, B)) : d;
  };
  // Ohne abzusetzen geschrieben: ein gezogener Strich darf für 2–3 aufeinanderfolgende Striche der Vorlage stehen.
  // Billigster Weg der Reihe nach durch beide (nur sinnvoll, wenn weniger Striche da sind als in der Vorlage).
  const fine = new WeakMap();
  const fineOf = (T, i, n) => {
    if (!fine.has(T)) fine.set(T, new Map());
    const m = fine.get(T), key = i * 4 + n;
    if (!m.has(key)) m.set(key, resample([].concat(...T.raw.slice(i, i + n)), FINE));
    return m.get(key);
  };
  const LINK = 0.07; // Aufschlag je zusammengezogenem Strich
  const joined = (A, B) => {
    const a = A.length, b = B.length, D = Array.from({ length: a + 1 }, () => Array(b + 1).fill(Infinity));
    D[0][0] = 0;
    for (let i = 0; i <= a; i++) for (let j = 0; j <= b; j++) {
      const c = D[i][j]; if (c === Infinity) continue;
      if (i < a) D[i + 1][j] = Math.min(D[i + 1][j], c + EXTRA);
      if (j < b) D[i][j + 1] = Math.min(D[i][j + 1], c + EXTRA);
      if (i < a) for (let n = 1; n <= 3 && j + n <= b; n++) {
        const p = fineOf(A, i, 1), q = fineOf(B, j, n);
        let sum = 0; for (let k = 0; k < FINE; k++) sum += Math.hypot(p[k][0] - q[k][0], p[k][1] - q[k][1]);
        D[i + 1][j + n] = Math.min(D[i + 1][j + n], c + n * Math.min(1, (sum / FINE) * 2.2) + LINK * (n - 1));
      }
    }
    return D[a][b] / Math.max(a, b);
  };
  const ready = new WeakMap(); // Vorlagen nur einmal aufbereiten
  const template = (t) => { if (!ready.has(t)) ready.set(t, normal(t.map(K.pathPoints))); return ready.get(t); };
  // drawn: [[{x, y}, …], …] · templates: je Kanji die KanjiVG-Pfade (null = keine Daten)
  // → [{ v, d }] vom ähnlichsten zum unähnlichsten. Strichfolge zählt nur wenig: es geht darum, welches gemeint ist.
  K.match = (drawn, templates) => {
    const mine = (drawn || []).filter((s) => s && s.length).map((s) => s.map((p) => [p.x, p.y]));
    if (!mine.length) return [];
    const A = normal(mine);
    return templates.map((t, v) => ({ v, d: t && t.length ? distance(A, template(t)) : Infinity }))
      .filter((r) => r.d < Infinity).sort((a, b) => a.d - b.d);
  };
  // sicher genug, um es ohne Nachfrage einzutragen? Sonst fragt die Seite „Meintest du …?“
  K.verdict = (ranked) => {
    if (!ranked.length || ranked[0].d > 0.5) return { kind: 'none', options: ranked.slice(0, 3).map((r) => r.v) };
    if (ranked[1] && ranked[1].d - ranked[0].d < 0.035) return { kind: 'ask', options: ranked.filter((r) => r.d - ranked[0].d < 0.05).slice(0, 3).map((r) => r.v) };
    return { kind: 'sure', options: [ranked[0].v] };
  };

  // ---------- Spielstand ----------
  // { sets: { id: { wins, last, best: { „modus-länge“: ms }, wrote, game } } }
  K.empty = () => ({ sets: {} });
  K.of = (state, id) => (state && state.sets && state.sets[id]) || {};
  K.finish = (rec, game, now) => {
    const key = game.mode + '-' + game.size, best = Object.assign({}, rec.best), clean = !game.hints;
    if (clean && (!best[key] || game.ms < best[key])) best[key] = game.ms;
    const out = Object.assign({}, rec, { wins: (rec.wins || 0) + 1, last: now, best });
    delete out.game;
    return out;
  };
})(window.App);
