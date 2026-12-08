/* Nihongo Techō – Handschrift erkennen: Lasso-Auswahl, Anfrage an den Google-Handschrift-Dienst, Antwort lesen. Browser: App.hwLogic, Node: module.exports */
'use strict';
(function (root) {
  const MAX_STROKES = 150;
  const MAX_LINE_STROKES = 400; // Antwortfelder: ganze Sätze (werden für die Erkennung in Stücke geteilt)
  const HW_URL = (lang) => `https://inputtools.google.com/request?itc=${lang}-t-i0-handwrit&app=translate`;

  // Strahl-Test
  const pointInPoly = (pt, poly) => {
    let inside = false;
    for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      const [xi, yi] = poly[i], [xj, yj] = poly[j];
      if ((yi > pt[1]) !== (yj > pt[1]) && pt[0] < ((xj - xi) * (pt[1] - yi)) / (yj - yi) + xi) inside = !inside;
    }
    return inside;
  };

  // Striche, deren Punkte mehrheitlich im Lasso liegen (Marker zählt nicht als Schrift)
  const strokesInLasso = (strokes, poly) => {
    if (!poly || poly.length < 3) return [];
    return strokes.filter((s) => {
      if (s.t === 'marker' || !s.pts || !s.pts.length) return false;
      let n = 0;
      s.pts.forEach((q) => { if (pointInPoly(q, poly)) n++; });
      return n * 2 > s.pts.length;
    });
  };

  // Punkte (Anteil der Seitenbreite) → ganze Zahlen relativ zum Rahmen der Auswahl.
  // Der Rahmen wird auf INK_SIZE gestreckt: auf dem Blatt ist ein Wort nur wenige Hundertstel der Seite breit –
  // ×1000 gerundet blieben von einem Dakuten-Strichlein 2–3 Rasterpunkte, Google las dann einen Punkt.
  // Zeit (q[3], ms) geht mit, wenn alle Punkte sie haben (Schreibfelder) – hilft beim Unterscheiden von Punkt und Strich.
  const INK_SIZE = 1000;
  const inkPayload = (strokes, lang) => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    strokes.forEach((s) => s.pts.forEach((q) => { minX = Math.min(minX, q[0]); minY = Math.min(minY, q[1]); maxX = Math.max(maxX, q[0]); maxY = Math.max(maxY, q[1]); }));
    const side = Math.max(maxX - minX, maxY - minY), k = side > 0 ? INK_SIZE / side : 1;
    const X = (v) => Math.round((v - minX) * k), Y = (v) => Math.round((v - minY) * k);
    // Zeit nur, wenn sie stimmig ist: fortlaufend und unter 2 Minuten (Safari liefert bei Zwischenpunkten teils andere Zeitbasen)
    let timed = strokes.length > 0 && strokes.every((s) => s.pts.every((q) => typeof q[3] === 'number' && isFinite(q[3])));
    if (timed) {
      const ts = strokes.flatMap((s) => s.pts.map((q) => q[3]));
      timed = ts.every((t, i) => !i || t >= ts[i - 1]) && ts[ts.length - 1] - ts[0] < 120000;
    }
    const t0 = timed ? strokes[0].pts[0][3] : 0;
    const one = (s) => {
      // gleiche Rasterpunkte direkt hintereinander nur einmal
      const xs = [], ys = [], ts = [];
      s.pts.forEach((q) => {
        const x = X(q[0]), y = Y(q[1]);
        if (xs.length && xs[xs.length - 1] === x && ys[ys.length - 1] === y) return;
        xs.push(x); ys.push(y); if (timed) ts.push(Math.max(0, Math.round(q[3] - t0)));
      });
      return timed ? [xs, ys, ts] : [xs, ys];
    };
    return {
      options: 'enable_pre_space',
      requests: [{
        writing_guide: { writing_area_width: Math.max(1, X(maxX)), writing_area_height: Math.max(1, Y(maxY)) },
        ink: strokes.map(one),
        language: lang,
        max_num_results: 10,
      }],
    };
  };

  // Lange Zeile in Stücke teilen: Google erkennt pro Anfrage nur rund 8–10 Zeichen, der Rest eines langen Satzes
  // fiel einfach weg. Geteilt wird nur, wo ein Strich rechts von allem bisher Geschriebenen beginnt (Lücke in der
  // Schreibreihenfolge = meist eine Zeichengrenze), und zwar an der größten Lücke, sodass ein Stück höchstens
  // maxChars Zeichenhöhen breit ist. Mehrzeiliges oder Kurzes bleibt ein Stück.
  const LINE_CHARS = 6;
  const splitLine = (strokes, maxChars = LINE_CHARS) => {
    const bx = strokes.map((s) => { let a = Infinity, b = -Infinity; s.pts.forEach((q) => { a = Math.min(a, q[0]); b = Math.max(b, q[0]); }); return [a, b]; });
    let minY = Infinity, maxY = -Infinity;
    strokes.forEach((s) => s.pts.forEach((q) => { minY = Math.min(minY, q[1]); maxY = Math.max(maxY, q[1]); }));
    const lim = maxChars * (maxY - minY);
    if (!(lim > 0) || !strokes.length) return [strokes];
    const cand = [];
    let right = -Infinity;
    bx.forEach(([a, b], j) => { if (j && a > right) cand.push({ j, gap: a - right, x: a }); right = Math.max(right, b); });
    const end = Math.max(...bx.map((b) => b[1]));
    const out = [];
    let start = 0, x0 = bx[0][0];
    while (end - x0 > lim) {
      const win = cand.filter((c) => c.j > start && c.x - x0 > lim * 0.5 && c.x - x0 <= lim);
      if (!win.length) break;
      const best = win.reduce((a, c) => (c.gap > a.gap ? c : a));
      out.push(strokes.slice(start, best.j));
      start = best.j; x0 = best.x;
    }
    out.push(strokes.slice(start));
    return out;
  };
  // Vorschläge der Stücke zusammensetzen: erst alle besten, dann je ein Stück mit seinem nächsten Vorschlag
  const joinCands = (lists, max) => {
    const best = lists.map((l) => l[0] || '');
    const out = [best.join('')];
    lists.forEach((l, i) => l.slice(1).forEach((alt) => { const v = best.slice(); v[i] = alt; out.push(v.join('')); }));
    return out.filter((s, i) => s && out.indexOf(s) === i).slice(0, max);
  };

  // Antwort: ["SUCCESS", [[id, [Vorschläge …], …]]]
  const parseCandidates = (json, max) => {
    if (!Array.isArray(json) || json[0] !== 'SUCCESS' || !Array.isArray(json[1]) || !Array.isArray(json[1][0]) || !Array.isArray(json[1][0][1])) return [];
    const out = [];
    for (const c of json[1][0][1]) { if (typeof c === 'string' && c && !out.includes(c)) out.push(c); if (out.length >= max) break; }
    return out;
  };

  // Vorschlag, der ohne Antippen gesucht wird: Japanisch vor Deutsch
  const bestGuess = (ja, de) => (ja && ja[0]) || (de && de[0]) || '';

  // ---------- Wort-Verknüpfungen auf dem Blatt: { id, itemId, x, y, w, h } (Anteile der Seitenbreite, wie die Striche) ----------
  const r4 = (v) => +v.toFixed(4);
  // Rahmen um die Striche eines Wortes, mit etwas Rand; null ohne Punkte.
  // Mindestgröße, damit auch ein flaches 一 mit dem Stift zu treffen ist
  const MIN_BOX = 0.02;
  const wordBox = (strokes, pad = 0.004) => {
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    strokes.forEach((s) => (s.pts || []).forEach((q) => { minX = Math.min(minX, q[0]); minY = Math.min(minY, q[1]); maxX = Math.max(maxX, q[0]); maxY = Math.max(maxY, q[1]); }));
    if (minX === Infinity) return null;
    const span = (a, b) => { a -= pad; b += pad; if (b - a < MIN_BOX) { const c = (a + b) / 2; a = c - MIN_BOX / 2; b = c + MIN_BOX / 2; } a = Math.max(0, a); return [a, b - a]; };
    const [x, w] = span(minX, maxX), [y, h] = span(minY, maxY);
    return { x: r4(x), y: r4(y), w: r4(w), h: r4(h) };
  };
  // Verknüpfung unter dem Punkt; bei Überlappung die kleinste (das genauer eingekreiste Wort)
  const linkAt = (links, pt, pad = 0) => {
    let best = null;
    (links || []).forEach((l) => {
      if (pt[0] < l.x - pad || pt[0] > l.x + l.w + pad || pt[1] < l.y - pad || pt[1] > l.y + l.h + pad) return;
      if (!best || l.w * l.h < best.w * best.h) best = l;
    });
    return best;
  };
  // Neue Verknüpfung; eine vorhandene an (fast) derselben Stelle wird ersetzt (Wort neu erkannt/korrigiert)
  const addLink = (links, link) => {
    const same = (l) => Math.abs(l.x - link.x) < 0.01 && Math.abs(l.y - link.y) < 0.01 && Math.abs(l.w - link.w) < 0.02 && Math.abs(l.h - link.h) < 0.02;
    return (links || []).filter((l) => !same(l)).concat(link);
  };

  const P = { MAX_STROKES, MAX_LINE_STROKES, INK_SIZE, HW_URL, pointInPoly, strokesInLasso, inkPayload, LINE_CHARS, splitLine, joinCands, parseCandidates, bestGuess, wordBox, linkAt, addLink };
  if (typeof module !== 'undefined' && module.exports) module.exports = P; else root.App.hwLogic = P;
})(this);
