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
  A.kanjiKana = (k) => (k ? variants(k) : []);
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
  // Dazu schreibt sie Zahlen meist als Ziffern (一つ → 1つ) und mitten im Satz andere Kanji (鼻って → 花って): beides ist richtig gesprochen.
  // begun = bis hierhin richtig, der Rest fehlt noch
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
    const numForms = forms.map((f) => Object.assign({}, f, { kanji: A.numKanji(f.kanji), kana: A.numKanji(f.kana), segs: f.segs.map((s) => Object.assign({}, s, { k: A.numKanji(s.k) })) }));
    for (const c of list) { const r = A.check(A.numKanji(c), numForms); if (r && r.ok) return { ok: true, exact: true, missing: [], answer: forms[0].kanji, heard: c }; }
    let begun = false;
    for (const c of list) {
      for (const f of numForms) {
        const own = new Map(f.segs.filter((s) => s.r).map((s) => [s.k, hira(s.r)]));
        const rd = (w) => [own.get(w)].concat(readings ? readings(w) || [] : []).filter(Boolean);
        const kana = kanaOf(f);
        for (const k of f.na ? [kana, kana + 'な'] : [kana]) {
          const { hit, extra } = A.align(A.numKanji(c), k, rd);
          if (extra) continue;
          if (hit.every(Boolean)) return { ok: true, exact: true, missing: [], answer: f.kanji, heard: c, sound: true };
          const n = hit.indexOf(false);
          if (n >= 2 && !hit.slice(n).some(Boolean)) begun = true;
        }
      }
    }
    const r = A.check(list[0], forms);
    return Object.assign(r, { heard: list[0] }, begun ? { begun } : {});
  };
  // Ziffern → Kanji-Zahl: 1つ → 一つ, 25人 → 二十五人, 7:30 → 七時三十分 (führende Null, z. B. Telefonnummer: Ziffer für Ziffer)
  const DIG = '〇一二三四五六七八九';
  const four = (n) => ['千', '百', '十', ''].map((u, i) => { const d = Math.floor(n / 10 ** (3 - i)) % 10; return !d ? '' : (d === 1 && u ? '' : DIG[d]) + u; }).join('');
  const numOf = (s) => {
    if (s.length > 12 || (s.length > 1 && s[0] === '0')) return Array.from(s).map((d) => DIG[+d]).join('');
    const n = +s;
    if (!n) return DIG[0];
    return [[1e8, '億'], [1e4, '万'], [1, '']].map(([b, u]) => { const p = Math.floor(n / b) % 1e4; return p ? four(p) + u : ''; }).join('');
  };
  A.numKanji = (s) => String(s || '').replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/(\d{1,2})[:：](\d{2})(?!\d)/g, (m, h, min) => h + '時' + (+min ? +min + '分' : ''))
    .replace(/\d+/g, numOf);
  // Wortstücke des Gehörten ab jedem Kanji (höchstens 6 Zeichen) – deren Lesungen schlägt die Seite im Wörterbuch nach
  A.spokenWords = (list) => {
    const out = new Set();
    (list || []).forEach((t) => {
      const cs = Array.from(A.numKanji(A.clean(t)));
      cs.forEach((c, i) => { if (reKanji.test(c)) for (let n = 1; n <= 6 && i + n <= cs.length; n++) out.add(cs.slice(i, i + n).join('')); });
    });
    return Array.from(out);
  };
  // Gehörtes an die Lesung des Satzes legen: gleiche Zeichen zählen, Kanji-Wörter auch, wenn eine ihrer Lesungen (rd) an der Stelle passt.
  // を klingt wie „o“: Wo der Satz を hat, zählt auch gehörtes お oder おお (部屋を掃除 → 部屋大掃除) – nur dort, ein fehlendes を bleibt falsch
  // → { hit: je Zeichen der Lesung gehört?, extra: Zeichen, die nicht in den Satz gehören }; möglichst viele Treffer, dann wenig Überzähliges
  // so viele Zeichen von b ab j deckt die Lesung r ab (mehrere Längen möglich, wenn を im Spiel ist)
  const covers = (r, k, b, j) => {
    if (k === r.length) return [0];
    const out = new Set();
    if (b[j] === r[k]) covers(r, k + 1, b, j + 1).forEach((n) => out.add(n + 1));
    if (b[j] === 'を' && r[k] === 'お') {
      covers(r, k + 1, b, j + 1).forEach((n) => out.add(n + 1));
      if (r[k + 1] === 'お') covers(r, k + 2, b, j + 1).forEach((n) => out.add(n + 1));
    }
    return Array.from(out);
  };
  A.align = (heard, target, rd) => {
    const a = Array.from(hira(heard)), b = Array.from(hira(target));
    const words = a.map((c, i) => {
      const w = [];
      if (rd && reKanji.test(c)) for (let n = 1; n <= 6 && i + n <= a.length; n++) new Set(rd(a.slice(i, i + n).join('')).map((x) => hira(A.clean(x)))).forEach((r) => { if (r) w.push([n, Array.from(r)]); });
      return w;
    });
    // best[i][j]: bester Rest ab a[i], b[j] als [Punkte, Schritt in a, Schritt in b, Treffer]
    const best = Array.from({ length: a.length + 1 }, () => new Array(b.length + 1));
    for (let i = a.length; i >= 0; i--) {
      for (let j = b.length; j >= 0; j--) {
        let x = [0, 0, 0, false];
        const take = (p, di, dj, ok) => { if ((!x[1] && !x[2]) || p > x[0]) x = [p, di, dj, ok]; };
        if (i < a.length && j < b.length && a[i] === b[j]) take(best[i + 1][j + 1][0] + 1000, 1, 1, true);
        if (b[j] === 'を' && a[i] === 'お') {
          take(best[i + 1][j + 1][0] + 1000, 1, 1, true);
          if (a[i + 1] === 'お') take(best[i + 2][j + 1][0] + 1000, 2, 1, true);
        }
        if (i < a.length) words[i].forEach(([n, r]) => covers(r, 0, b, j).forEach((len) => take(best[i + n][j + len][0] + 1000 * len, n, len, true)));
        if (i < a.length) take(best[i + 1][j][0] - 1, 1, 0, false);
        if (j < b.length) take(best[i][j + 1][0], 0, 1, false);
        best[i][j] = x;
      }
    }
    const hit = new Array(b.length).fill(false);
    let i = 0, j = 0, extra = 0;
    while (i < a.length || j < b.length) {
      const [, di, dj, ok] = best[i][j];
      if (ok) for (let k = 0; k < dj; k++) hit[j + k] = true; else extra += di;
      i += di; j += dj;
    }
    return { hit, extra };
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
