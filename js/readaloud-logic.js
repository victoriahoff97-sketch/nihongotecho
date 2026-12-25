/* Nihongo Techō – Vorlesen prüfen: Was die Spracherkennung gehört hat, Silbe für Silbe mit dem Satz vergleichen */
'use strict';
(function (App) {
  const JP = App.jp;
  const AL = App.answerLogic; // Ziffern und gleich ausgesprochene Kanji wie beim Antwort-Sprechen
  const R = App.readAloudLogic = {};
  const KANJI = '\\u3400-\\u9fff\\uf900-\\ufaff々〆ヵヶ';
  const reKanji = new RegExp('[' + KANJI + ']');
  const reFuri = new RegExp('\\{([^}]+)\\}\\[([^\\]]+)\\]|([' + KANJI + ']+)\\[([^\\]]+)\\]', 'g');
  const PUNCT = /[\s　。、．，,.!！?？「」『』・〜～…ー―\-（）()]/;
  const hira = (s) => JP.toHira(String(s || ''));
  // Romaji/ASCII-Ziffern lassen wir stehen; Satzzeichen und Leerzeichen zählen nicht
  const clean = (s) => hira(String(s || '').replace(/[\s　。、．，,.!！?？「」『』・〜～…（）()]/g, ''));

  // Satz mit Furigana-Notation → Blöcke { k: Schreibung, r: Lesung (Hiragana), p: Satzzeichen }
  // Kanji ohne Lesung bleiben ein Block mit r = k (werden dann nur als genau diese Kanji erkannt)
  R.blocks = (s) => {
    s = String(s ?? '');
    const out = [];
    const plain = (t) => { for (const c of t) out.push(PUNCT.test(c) && c !== 'ー' ? { k: c, r: '', p: true } : { k: c, r: hira(c) }); };
    let last = 0;
    s.replace(reFuri, (m, g1, r1, k2, r2, idx) => {
      plain(s.slice(last, idx));
      out.push({ k: g1 || k2, r: hira(r1 || r2) });
      last = idx + m.length;
      return m;
    });
    plain(s.slice(last));
    // „ー“ hängt am Vorgänger (コーヒー), zählt aber als eigene Silbe
    return out;
  };

  // Gehörtes in Lesung umschreiben: Kanji-Wörter des Satzes durch ihre Lesung ersetzen (längste zuerst)
  R.toReading = (heard, blocks) => {
    let h = AL.numKanji(clean(heard));
    const words = blocks.filter((b) => !b.p && b.k !== b.r && reKanji.test(b.k)).sort((a, b) => b.k.length - a.k.length);
    for (const b of words) h = h.split(b.k).join(b.r);
    return h;
  };

  // Ein gehörter Text gegen den Satz: Blöcke mit st = ok | part | miss (Satzzeichen: p), Anteil verstandener Silben
  // readings(Wort) → Lesungen (optional): anderes Kanji mit gleicher Aussprache zählt auch
  R.compareOne = (target, heard, readings) => {
    const blocks = R.blocks(target);
    const T = [], owner = [];
    blocks.forEach((b, i) => {
      if (b.p) return;
      // Ziffern des Satzes als Kanji-Zahl vergleichen (10 → 十): die ganze Zahl gehört dann zur ersten Ziffer
      const digit = /[0-9０-９]/;
      if (digit.test(b.k)) {
        if (i && digit.test(blocks[i - 1].k)) return;
        let n = '';
        for (let j = i; j < blocks.length && digit.test(blocks[j].k); j++) n += blocks[j].k;
        Array.from(AL.numKanji(n)).forEach((c) => { T.push(c); owner.push(i); });
        return;
      }
      Array.from(b.r).forEach((c) => { T.push(c); owner.push(i); });
    });
    const hit = AL.align(R.toReading(heard, blocks), T.join(''), readings).hit;
    const per = blocks.map(() => [0, 0]);
    T.forEach((c, n) => { per[owner[n]][1]++; if (hit[n]) per[owner[n]][0]++; });
    const out = blocks.map((b, i) => {
      if (b.p) return { k: b.k, r: b.r, st: 'p' };
      const [h, all] = per[i];
      return { k: b.k, r: b.r, st: h === all ? 'ok' : h * 2 >= all ? 'part' : 'miss' };
    });
    const got = hit.filter(Boolean).length;
    return { blocks: out, got, total: T.length, score: T.length ? got / T.length : 0, heard: String(heard || '') };
  };

  // Alle Lesarten der Erkennung: die beste zählt. null = nichts gehört
  R.compare = (target, alts, readings) => {
    const list = (alts || []).filter((a) => clean(a));
    if (!list.length) return null;
    return list.map((a) => R.compareOne(target, a, readings)).reduce((best, r) => (r.score > best.score ? r : best));
  };

  // ---------- Karaoke: Satz in Wörter, jedes Wort mit Silbenzahl → Zeitplan ----------
  const SMALL = /[ゃゅょぁぃぅぇぉゎ]/g;
  const PAUSE = { '、': 1.5, '，': 1.5, ',': 1.5, '。': 1, '．': 1, '！': 1, '!': 1, '？': 1, '?': 1, '…': 1.5 };
  const KEEP = new Set(['は', 'が', 'を', 'に', 'へ', 'で', 'と', 'も', 'の', 'か', 'ね', 'よ', 'や', 'から', 'まで', 'より', 'です', 'でした', 'でしょう', 'だ', 'では', 'には', 'とは', 'でも']);
  const scriptOf =(c) => (reKanji.test(c) ? 'k' : /[぀-ゟ]/.test(c) ? 'h' : /[゠-ヿー]/.test(c) ? 't' : 'o');
  // Wortgrenzen (Zeichen-Positionen im Klartext): Intl.Segmenter, sonst nach Schriftwechsel (Kanji + Okurigana bleiben zusammen)
  R.wordCuts = (plain, seg) => {
    const cuts = new Set();
    if (seg === undefined && typeof Intl !== 'undefined' && Intl.Segmenter) { try { seg = new Intl.Segmenter('ja', { granularity: 'word' }); } catch { seg = null; } }
    if (seg) {
      // Segmenter trennt Okurigana ab (飲|み|ます) – nach Kanji nur vor Partikeln/です trennen
      for (const s of seg.segment(plain)) {
        const before = plain[s.index - 1] || '';
        if (s.index && reKanji.test(before) && scriptOf(s.segment[0]) === 'h' && !KEEP.has(s.segment)) continue;
        cuts.add(s.index);
      }
      return cuts;
    }
    let prev = '';
    Array.from(plain).reduce((pos, c) => {
      const sc = scriptOf(c);
      if (prev && sc !== prev && !(prev === 'k' && sc === 'h')) cuts.add(pos);
      prev = sc;
      return pos + c.length;
    }, 0);
    return cuts;
  };
  // s: Satz mit Furigana → { blocks, words: [{ a, b (Block-Bereich, b exklusiv), mora, sp (Position im gesprochenen Kana-Text) }], starts (Anteile 0..1), total }
  // Satzzeichen gehören zu keinem Wort, verlängern aber die Pause davor
  R.karaoke = (s, seg) => {
    const blocks = R.blocks(s);
    const plain = blocks.map((b) => b.k).join('');
    const cuts = R.wordCuts(plain, seg);
    const words = [];
    let pos = 0, sp = 0, cur = null;
    blocks.forEach((b, i) => {
      if (b.p) {
        cur = null;
        if (words.length) words[words.length - 1].pause += PAUSE[b.k] || 0;
      } else {
        if (!cur || cuts.has(pos)) { cur = { a: i, b: i, mora: 0, pause: 0, sp }; words.push(cur); }
        cur.b = i + 1;
        cur.mora += b.r.replace(SMALL, '').length || 1;
      }
      pos += b.k.length;
      sp += b.p ? b.k.length : b.r.length; // gesprochen wird JP.kana(s): Lesung statt Kanji
    });
    const last = words[words.length - 1];
    if (last) last.pause = 0; // nach dem letzten Wort zählt keine Pause mehr
    const total = words.reduce((n, w) => n + w.mora + w.pause, 0) || 1;
    let acc = 0;
    const starts = words.map((w) => { const f = acc / total; acc += w.mora + w.pause; return f; });
    return { blocks, words, starts, total };
  };
  // Wo in einer Tondatei gesprochen wird: Stille vorn/hinten in Sekunden (VOICEVOX-MP3s: je ~0,3 s)
  // samples: Float32Array (Mono), sr: Abtastrate; leise = unter thr (Effektivwert je 10 ms)
  R.SPAN_DEFAULT = { lead: 0.28, tail: 0.27 };
  R.speechSpan = (samples, sr, thr = 0.01) => {
    const win = Math.max(1, Math.round(sr * 0.01)), n = Math.ceil(samples.length / win);
    let first = -1, last = -1;
    for (let f = 0; f < n; f++) {
      let s = 0;
      const a = f * win, b = Math.min(a + win, samples.length);
      for (let j = a; j < b; j++) s += samples[j] * samples[j];
      if (Math.sqrt(s / (b - a)) > thr) { if (first < 0) first = f; last = f; }
    }
    if (first < 0) return null;
    return { lead: first * win / sr, tail: Math.max(0, samples.length - (last + 1) * win) / sr };
  };
  // Anteil der Sprechzeit bei Abspielzeit t (Sekunden) einer Datei der Länge dur mit Stille span
  R.audioFrac = (t, dur, span) => {
    const sp = span || R.SPAN_DEFAULT;
    const len = dur - sp.lead - sp.tail;
    return len > 0.1 ? Math.max(0, (t - sp.lead) / len) : t / dur;
  };
  // Welches Wort bei Anteil f (0..1) der Sprechzeit
  R.wordAt = (k, f) => {
    let i = 0;
    while (i + 1 < k.starts.length && k.starts[i + 1] <= f) i++;
    return i;
  };
  // Welches Wort an Zeichen-Position ch des gesprochenen Textes (onboundary der Browser-Stimme)
  R.wordAtChar = (k, ch) => {
    let i = 0;
    while (i + 1 < k.words.length && k.words[i + 1].sp <= ch) i++;
    return i;
  };

  // Urteil in Worten
  R.verdict = (r) => (r.score >= 0.95 ? { cls: 'ok', t: 'Sehr gut verstanden' } : r.score >= 0.75 ? { cls: 'half', t: 'Fast alles verstanden' } : { cls: 'no', t: 'Noch schwer zu verstehen' });
})(window.App);
