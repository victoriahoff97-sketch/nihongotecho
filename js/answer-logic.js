/* Nihongo Techō – Antwort auf Japanisch prüfen (Karten Deutsch → Japanisch): Kanji, Kana und jede Mischung daraus */
'use strict';
(function (App) {
  const JP = App.jp;
  const A = App.answerLogic = {};
  const KANJI = '\\u3400-\\u9fff\\uf900-\\ufaff々〆ヵヶ';
  const reKanji = new RegExp('[' + KANJI + ']');
  const reSegs = new RegExp('[' + KANJI + ']+|[^' + KANJI + ']+', 'g');
  const reEsc = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

  // Deutsche Seite einer Karte: das gesuchte Wort durch 〜 ersetzen, damit Hinweise wie „nein danke (結構です)“ die Lösung
  // nicht verraten. Bei Okurigana zählt auch der Kanji-Teil (対する: „(〜に対して)“ → „(〜に〜して)“); Kana erst ab 2 Zeichen.
  A.hideAnswer = (text, it) => {
    let s = String(text ?? '');
    if (!it) return s;
    const word = String(it.kanji || it.char || '').replace(/^[〜～]+|[〜～]+$/g, '');
    const stem = (word.match(new RegExp('^[' + KANJI + ']+')) || [''])[0];
    const kana = String(it.kana || '').replace(/^[〜～]+|[〜～]+$/g, '');
    const parts = [word, stem, kana.length >= 2 ? kana : ''].filter(Boolean).sort((a, b) => b.length - a.length);
    for (const p of parts) s = s.split(p).join('〜');
    return s.replace(/[〜～]{2,}/g, '〜');
  };

  // Leerzeichen und Satzzeichen zählen nicht; Romaji wird zu Kana
  A.clean = (s) => JP.romaji(String(s || '').trim()).replace(/[\s　。、．，,.!！?？「」『』・〜～〰∼~]/g, '');
  const hira = (s) => JP.toHira(s);

  // ---------- Lesungen eines Kanji-Blocks auf die einzelnen Zeichen verteilen ----------
  const VOICE = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
  const HALF = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
  // alle Lesungen eines Zeichens, auch mit Rendaku (ほん → ぼん) und kleinem っ (がく → がっ)
  const variants = (k) => {
    const out = new Set();
    (k.on || []).concat(k.kun || []).forEach((r) => {
      const b = hira(String(r).split('.')[0].replace(/-/g, ''));
      if (!b) return;
      const firsts = [b, VOICE[b[0]] && VOICE[b[0]] + b.slice(1), HALF[b[0]] && HALF[b[0]] + b.slice(1)].filter(Boolean);
      firsts.forEach((v) => { out.add(v); if (/[つくちき]$/.test(v) && v.length > 1) out.add(v.slice(0, -1) + 'っ'); });
    });
    return Array.from(out);
  };
  // 勉強 + べんきょう → ['べん', 'きょう']; null, wenn sich die Lesung nicht aufteilen lässt (z. B. 一人 = ひとり)
  const splitRun = (run, reading, readingsOf) => {
    const chars = Array.from(run);
    const opts = chars.map((c) => { const k = readingsOf && readingsOf(c); return k ? variants(k) : null; });
    if (opts.some((o) => !o || !o.length)) return null;
    const go = (i, rest) => {
      if (i === chars.length) return rest ? null : [];
      for (const v of opts[i]) {
        if (!rest.startsWith(v)) continue;
        const tail = go(i + 1, rest.slice(v.length));
        if (tail) return [v].concat(tail);
      }
      return null;
    };
    return go(0, reading);
  };

  // ---------- Schreibweisen eines Eintrags ----------
  // Ergebnis je Schreibweise: { kanji, kana, segs: [{ k, r }] } – Kana-Stücke ohne r, Kanji (einzeln oder als Block) mit Lesung
  const form = (kanji, kana, readingsOf) => {
    kanji = A.clean(kanji); kana = A.clean(kana);
    if (!kanji) kanji = kana;
    if (!kana) kana = kanji;
    if (!reKanji.test(kanji)) return { kanji, kana, segs: [{ k: kanji }] };
    const parts = kanji.match(reSegs);
    const m = hira(kana).match(new RegExp('^' + parts.map((p) => (reKanji.test(p) ? '(.+?)' : '(' + reEsc(hira(p)) + ')')).join('') + '$'));
    if (!m) return { kanji, kana, segs: [{ k: kanji, r: hira(kana) }] };
    const segs = [];
    parts.forEach((p, i) => {
      if (!reKanji.test(p)) { segs.push({ k: p }); return; }
      const split = Array.from(p).length > 1 && splitRun(p, m[i + 1], readingsOf);
      if (split) Array.from(p).forEach((c, j) => segs.push({ k: c, r: split[j] }));
      else segs.push({ k: p, r: m[i + 1] });
    });
    return { kanji, kana, segs };
  };
  // Schreibweise direkt aus der Furigana-Notation: jede Gruppe (毎日[まいにち], 学校[がっこう]) bleibt ein eigenes Stück –
  // sicherer als Kanji + Kana nachträglich aufzuteilen (毎日七時に… würde sonst bei まい|に|ち getrennt)
  const reFuri = new RegExp('\\{([^}]+)\\}\\[([^\\]]+)\\]|([' + KANJI + ']+)\\[([^\\]]+)\\]', 'g');
  const formNotation = (jp, readingsOf) => {
    const segs = [];
    const kanaSeg = (t) => { t = A.clean(t); if (!t) return; const last = segs[segs.length - 1]; if (last && !last.r) last.k += t; else segs.push({ k: t }); };
    let at = 0;
    String(jp).replace(reFuri, (m, g1, r1, k2, r2, idx) => {
      kanaSeg(jp.slice(at, idx));
      at = idx + m.length;
      const base = A.clean(g1 || k2), r = hira(A.clean(r1 || r2));
      if (!base) return m;
      const split = !g1 && Array.from(base).length > 1 && splitRun(base, r, readingsOf);
      if (split) Array.from(base).forEach((c, j) => segs.push({ k: c, r: split[j] }));
      else segs.push({ k: base, r });
      return m;
    });
    kanaSeg(jp.slice(at));
    return { kanji: segs.map((s) => s.k).join(''), kana: segs.map((s) => s.r || s.k).join(''), segs };
  };
  // readingsOf(Zeichen) → { on, kun } oder null (Kanji ohne Eintrag: nur ganz als Kanji oder ganz als Lesung)
  // phrase: also-Einträge mit jp (Furigana-Notation) werden nach ihren Gruppen zerlegt
  A.forms = (it, readingsOf) => {
    const na = it.type === 'vocab' && it.pos === 'na-adj';
    if (it.type === 'phrase') {
      const out = [];
      if (it.jp) out.push(form(JP.plain(it.jp), JP.kana(it.jp), readingsOf));
      (it.also || []).forEach((x) => {
        if (x.jp != null) { const f = formNotation(x.jp, readingsOf); if (f.segs.length) out.push(f); }
        else if (x.kanji || x.kana) out.push(form(x.kanji, x.kana, readingsOf));
      });
      return out.map((f) => Object.assign(f, { na }));
    }
    return it.kanji || it.kana ? [Object.assign(form(it.kanji, it.kana, readingsOf), { na })] : [];
  };

  // ---------- Vergleich ----------
  const matchForm = (ans, f) => {
    const re = new RegExp('^' + f.segs.map((s) => (s.r ? `(?:(${reEsc(s.k)})|(${reEsc(s.r)}))` : `(?:${reEsc(hira(s.k))})`)).join('') + (f.na ? '(?:な)?' : '') + '$');
    const m = hira(ans).match(re);
    if (!m) return null;
    const missing = [];
    let g = 1;
    f.segs.forEach((s) => { if (!s.r) return; if (m[g + 1] !== undefined && m[g] === undefined) missing.push(...Array.from(s.k)); g += 2; });
    return missing;
  };
  // Unterschied Zeichen für Zeichen (Katakana = Hiragana): same · del (zu viel / falsch) · add (fehlt)
  A.diff = (a, b) => {
    a = Array.from(a); b = Array.from(b);
    const eq = (x, y) => hira(x) === hira(y);
    const L = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1).fill(0));
    for (let i = a.length - 1; i >= 0; i--) for (let j = b.length - 1; j >= 0; j--) L[i][j] = eq(a[i], b[j]) ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    const out = [];
    const push = (t, s) => { const last = out[out.length - 1]; if (last && last.t === t) last.s += s; else out.push({ t, s }); };
    let i = 0, j = 0;
    while (i < a.length || j < b.length) {
      if (i < a.length && j < b.length && eq(a[i], b[j])) { push('same', b[j]); i++; j++; }
      else if (i < a.length && (j >= b.length || L[i + 1][j] >= L[i][j + 1])) push('del', a[i++]);
      else push('add', b[j++]);
    }
    return out;
  };
  // null = nichts eingegeben · { ok, exact, missing: [Kanji, die als Kana geschrieben sind], answer } · falsch zusätzlich { target, diff }
  A.check = (raw, forms) => {
    const ans = A.clean(raw);
    if (!ans || !forms.length) return null;
    for (const f of forms) {
      const missing = matchForm(ans, f);
      if (missing) return { ok: true, exact: !missing.length, missing, answer: ans };
    }
    const f = forms[0];
    const target = reKanji.test(ans) ? f.kanji : f.kana;
    return { ok: false, exact: false, missing: [], answer: ans, target, diff: A.diff(ans, target) };
  };
  // Gesprochen: Die Spracherkennung schreibt, was sie für am wahrscheinlichsten hält – oft andere Kanji für dieselbe Aussprache
  // (箸 → 橋) oder Kana statt Kanji. Darum zählt jede ihrer Lesarten, und passt keine, die Aussprache:
  // readings(Lesart) → Kana-Lesungen aus Wörterbuch und eigener Sammlung. Richtig = { ok, exact, missing: [], answer, heard, sound }
  A.checkSpoken = (alts, forms, readings) => {
    const list = (alts || []).map(A.clean).filter(Boolean);
    if (!list.length || !forms.length) return null;
    for (const c of list) { const r = A.check(c, forms); if (r && r.ok) return Object.assign(r, { exact: true, missing: [], heard: c }); }
    const kanaOf = (f) => hira(f.kana) + '';
    for (const c of list) {
      const rs = [hira(c)].concat((readings ? readings(c) || [] : []).map((x) => hira(A.clean(x))));
      for (const f of forms) {
        const k = kanaOf(f);
        if (rs.some((x) => x === k || (f.na && x === k + 'な'))) return { ok: true, exact: true, missing: [], answer: f.kanji, heard: c, sound: true };
      }
    }
    const r = A.check(list[0], forms);
    return Object.assign(r, { heard: list[0] });
  };
  // ---------- Kanji in der Antwort, wo die Lösung Kana hat (IME: にじかん → 二時間, きのう → 昨日) ----------
  // Wörter, deren Lesung sich nicht auf die einzelnen Kanji verteilen lässt (gelten auch ohne Kanji-Lesungen)
  const JUKU = { 昨日: ['きのう'], 今日: ['きょう'], 明日: ['あした', 'あす'], 今朝: ['けさ'], 今年: ['ことし'], 一人: ['ひとり'], 二人: ['ふたり'],
    二十歳: ['はたち'], 一日: ['ついたち'], 二十日: ['はつか'], 大人: ['おとな'], 時計: ['とけい'], 上手: ['じょうず'], 下手: ['へた'], 部屋: ['へや'],
    眼鏡: ['めがね'], 土産: ['みやげ'], 果物: ['くだもの'], 一昨日: ['おととい'], 一昨年: ['おととし'], 毎朝: ['まいあさ'], 今晩: ['こんばん'] };
  const JUKU_KEYS = Object.keys(JUKU).sort((a, b) => b.length - a.length);
  // Wie A.check für eine Schreibweise, aber jedes Kanji der Antwort darf Kana der Lösung ersetzen, wenn eine seiner
  // Lesungen (readingsOf) oder ein Wort aus JUKU genau diese Kana ergibt. Kanji der Lösung bleiben streng (橋 ≠ 箸).
  // → { ok: true, exact, missing, answer } oder null
  A.checkKanjiForKana = (raw, f, readingsOf) => {
    const ans = A.clean(raw);
    if (!ans || !f || !reKanji.test(ans)) return null;
    const a = Array.from(ans);
    const toks = [];
    f.segs.forEach((s) => { if (s.r) toks.push({ k: s.k, r: hira(s.r) }); else Array.from(hira(s.k)).forEach((c) => toks.push({ c })); });
    const spells = (j, v) => { const cs = Array.from(v); return cs.every((c, n) => toks[j + n] && toks[j + n].c === c) ? cs.length : 0; };
    const readOf = (i) => { const c = a[i] === '々' && i ? a[i - 1] : a[i]; const k = readingsOf && readingsOf(c); return k ? variants(k) : []; };
    const memo = new Map();
    // Ergebnis: Liste der Kanji der Lösung, die als Kana geschrieben sind, oder null
    const go = (i, j) => {
      if (i === a.length) return j === toks.length ? [] : null;
      const key = i + ',' + j;
      if (memo.has(key)) return memo.get(key);
      memo.set(key, null);
      let out = null;
      const t = toks[j];
      const rest = a.slice(i).join('');
      if (t && t.k) {
        if (rest.startsWith(t.k)) out = go(i + Array.from(t.k).length, j + 1);
        if (!out && hira(rest).startsWith(t.r)) { const m = go(i + Array.from(t.r).length, j + 1); if (m) out = Array.from(t.k).concat(m); }
      } else if (!reKanji.test(a[i])) {
        if (t && t.c === hira(a[i])) out = go(i + 1, j + 1);
      } else {
        for (const w of JUKU_KEYS) {
          if (out || !rest.startsWith(w)) continue;
          for (const r of JUKU[w]) { const n = spells(j, r); if (n && (out = go(i + Array.from(w).length, j + n))) break; }
        }
        for (const v of out ? [] : readOf(i)) { const n = spells(j, v); if (n && (out = go(i + 1, j + n))) break; }
      }
      memo.set(key, out);
      return out;
    };
    const missing = go(0, 0);
    return missing ? { ok: true, exact: !missing.length, missing, answer: ans } : null;
  };
  // Stift: Vorschläge der Erkennung, bester zuerst. Passt einer der ersten drei, gilt er – sonst zählt der beste
  A.CANDS = 3;
  A.checkAny = (cands, forms) => {
    const list = (cands || []).filter(Boolean);
    for (const c of list.slice(0, A.CANDS)) { const r = A.check(c, forms); if (r && r.ok) return r; }
    return list.length ? A.check(list[0], forms) : null;
  };
})(window.App);
