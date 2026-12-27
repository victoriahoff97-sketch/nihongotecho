/* Nihongo Techō – Beispielsätze von Tatoeba vorschlagen: Anfrage bauen, Antwort ins App-Format bringen. Browser: App.tatoeba, Node: module.exports */
'use strict';
(function (root) {
  const API = 'https://api.tatoeba.org/v1/sentences';
  const MAX_LEN = 30;   // wie im JLPT-Paket: nur kurze Sätze
  const PAGE = 30;
  const KANJI = '\\u3400-\\u9fff\\uf900-\\ufaff々〆ヵヶ';
  const reKanjiRun = new RegExp('^[' + KANJI + ']+$');
  const reHasKanji = new RegExp('[' + KANJI + ']');
  const toHira = (s) => String(s ?? '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));

  // Kürzeste Sätze zuerst, nur solche mit Übersetzung in der gewünschten Sprache (deu / eng)
  const searchUrl = (word, lang) => API + '?' + new URLSearchParams({
    lang: 'jpn', q: word, 'trans:lang': lang, showtrans: 'matching', sort: 'words', include: 'transcriptions', limit: String(PAGE),
  });

  // Tatoeba "[漢字|かん|じ]" → "漢字[かんじ]"; Basis mit Nicht-Kanji ("[100|ひゃく]") → "{100}[ひゃく]"; leere Lesung → nur die Basis
  const reTr = /\[([^\]|]+)\|([^\]]*)\]/g;
  const toNotation = (s) => String(s ?? '').replace(reTr, (m, base, reading) => {
    const r = reading.split('|').join('');
    if (!r) return base;
    return reKanjiRun.test(base) ? `${base}[${r}]` : `{${base}}[${r}]`;
  });
  const toKana = (s) => String(s ?? '').replace(reTr, (m, base, reading) => reading.split('|').join('') || base);

  // Steht das Wort wirklich im Satz? Die Suche liefert auch Ähnliches (高い → 最高, 高校生).
  // Wörter mit Okurigana (高い, 行く, 食べる) gelten auch gebeugt: Stamm + mögliche Endung (高かった, 行きます),
  // nicht Stamm + etwas anderes (食べ物, 最高だ).
  const ENDINGS = {
    い: 'いくかけさ', う: 'うわいえおっ', く: 'くかきけこいっ', ぐ: 'ぐがぎげごい', す: 'すさしせそ', つ: 'つたちてとっ',
    ぬ: 'ぬなにねのん', ぶ: 'ぶばびべぼん', む: 'むまみめもん', る: 'るらりれろっまてたなよずちせさ',
  };
  // Steckt die Fundstelle in einem längeren Wort (舞う in 見舞い, 振る舞う, 舞い上がる)? Dann hat der Satz mit dem Wort nichts zu tun.
  // 1. Lesungsgruppen: Tatoeba liest Zusammengesetztes am Stück (見舞[みま]い, 似合[にあ]う, 本当[ほんとう]) – die Grenze liegt mitten in der Gruppe
  const reGroup = new RegExp('\\{([^}]+)\\}\\[[^\\]]*\\]|([' + KANJI + ']+)\\[[^\\]]*\\]', 'g');
  const insideGroups = (furi, text) => {
    const inner = new Set(); // Stellen im Text, die mitten in einer Gruppe liegen
    let plain = '', last = 0;
    for (const m of String(furi ?? '').matchAll(reGroup)) {
      plain += furi.slice(last, m.index);
      const base = m[1] || m[2];
      for (let i = 1; i < base.length; i++) inner.add(plain.length + i);
      plain += base;
      last = m.index + m[0].length;
    }
    return plain + String(furi ?? '').slice(last) === text ? inner : new Set();
  };
  // 2. Verben hinter einem ます-Stamm (落ち込む, 浮かび上がる) oder hinter っ/ん (引っ越す, 踏ん張る)
  const EI = 'いきぎしじちびみりえけげせねべめれ';
  const reStemBefore = new RegExp('[' + KANJI + '](?:[まかがざつとなさわ]?[' + EI + ']|[っん])$');
  const reFreeBefore = /(?:少し|但し|若し|余り|独り|同じ)$/; // eigene Wörter, die nur so aussehen
  // 3. feste Verbindungen, die weder Gruppe noch Muster verrät
  const FIXED = ['振る舞', '揺さ振', '間に合', '気に入', '気が付', '手に入', '役に立', '身に付', '身に着', '上手く行'];
  // 4. ます-Stamm des Wortes, direkt gefolgt von einem Kanji (舞い上がる, 付き合う, 帰り道) – außer bei
  // 始める, 終わる, 続ける, 過ぎる und 方: da behält das Verb seine Bedeutung (食べ過ぎる, 読み方)
  const reStemEnd = /[いきぎしちびみり]/;
  const reNextWord = new RegExp('^(?![始終続過方])[' + KANJI + ']');
  const partOfLonger = (text, i, stem, verb, inner) => {
    const end = i + stem.length;
    if (inner.has(i) || inner.has(end)) return true;
    if (!verb) return false;
    const before = text.slice(0, i);
    if (FIXED.some((f) => f.length > stem.length && f.endsWith(stem) && (before + stem).endsWith(f))) return true;
    if (reStemBefore.test(before) && !reFreeBefore.test(before)) return true;
    return reStemEnd.test(text[end] || '') && reNextWord.test(text.slice(end + 1));
  };

  // furi: der Satz in App-Notation (漢字[かな]); ohne sie fehlt nur die Prüfung über die Lesungsgruppen
  const contains = (word, text, kana, furi) => {
    if (!word) return false;
    if (!reHasKanji.test(word)) return text.includes(word) || toHira(text).includes(toHira(word)) || (!!kana && toHira(kana).includes(toHira(word)));
    const inner = insideGroups(furi, text);
    const hit = (stem, verb, ok) => {
      for (let i = text.indexOf(stem); i >= 0; i = text.indexOf(stem, i + 1)) {
        if (ok(text[i + stem.length]) && !partOfLonger(text, i, stem, verb, inner)) return true;
      }
      return false;
    };
    if (/.する$/.test(word)) return hit(word.slice(0, -2), false, () => true); // 勉強する → 勉強します, 勉強を…
    const ends = ENDINGS[word.slice(-1)];
    if (!ends) return hit(word, false, () => true);
    // Wortende selbst zählt immer (auch 見舞い, das kein Adjektiv ist); い-Wörter dürfen hinter allem stehen (高い山)
    const last = word.slice(-1);
    return hit(word.slice(0, -1), last !== 'い', (nx) => !!nx && (nx === last || ends.includes(nx)));
  };

  // Satz der Schnittstelle → { id, jp, kana, furi, de | en, src }; null ohne Übersetzung in der Sprache.
  // Lesung: die geprüfte, sonst die ungeprüfte – Tatoeba hat 2026 fast alle Lesungen neu erzeugt und als ungeprüft markiert;
  // ohne sie kämen die Sätze ganz ohne Furigana in die App.
  const toExample = (s, lang) => {
    const tr = (s.translations || []).flat().find((t) => t && t.lang === lang && t.text);
    if (!tr) return null;
    const hr = (s.transcriptions || []).filter((t) => t.script === 'Hrkt' && t.text);
    const hrkt = hr.find((t) => !t.needsReview) || hr[0];
    const ex = { id: s.id, jp: s.text, kana: hrkt ? toKana(hrkt.text) : '', furi: hrkt ? toNotation(hrkt.text) : s.text };
    ex[lang === 'deu' ? 'de' : 'en'] = tr.text;
    ex.src = 'Tatoeba #' + s.id;
    return ex;
  };

  // Aus einer Antwortseite die brauchbaren Sätze; seen (IDs) wird fortgeschrieben
  const pick = (data, word, lang, seen) => {
    const out = [];
    for (const s of data || []) {
      if (!s || !s.text || seen.has(s.id) || s.text.length > MAX_LEN) continue;
      const ex = toExample(s, lang);
      if (!ex || !contains(word, s.text, ex.kana, ex.furi)) continue;
      seen.add(s.id);
      out.push(ex);
    }
    return out;
  };

  // Suche mit Nachladen: more(n) liefert die nächsten n Vorschläge (weniger, wenn es keine mehr gibt).
  // Deutsch zuerst; findet sich gar nichts, einmalig Englisch.
  const search = (word, fetchFn) => {
    const seen = new Set();
    let lang = 'deu', next = searchUrl(word, lang), pool = [], given = 0;
    const page = async () => {
      const r = await fetchFn(next, { signal: AbortSignal.timeout(15000) });
      if (!r.ok) throw new Error('Tatoeba antwortet nicht (' + r.status + ')');
      const j = await r.json();
      next = (j.paging && j.paging.next) || '';
      pool.push(...pick(j.data, word, lang, seen));
    };
    const more = async (n) => {
      // höchstens 4 Seiten je Sprache und Aufruf
      for (let tries = 0; pool.length < n;) {
        if (next) {
          if (tries++ >= 4) break;
          await page();
        } else if (lang === 'deu' && !given && !pool.length) { lang = 'eng'; next = searchUrl(word, lang); tries = 0; }
        else break;
      }
      const out = pool.splice(0, n);
      given += out.length;
      return { list: out, lang, done: !pool.length && !next };
    };
    return { more };
  };

  const api = { MAX_LEN, searchUrl, toNotation, toKana, contains, toExample, pick, search };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.App.tatoeba = api;
})(typeof window !== 'undefined' ? window : globalThis);
