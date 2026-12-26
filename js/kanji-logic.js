/* Nihongo Techō – Kanji automatisch ausfüllen: Kanji-Index lesen, Beispielwörter wählen. Browser: App.kanjiLogic, Node: module.exports */
'use strict';
(function (root) {
  const KANJI_RE = /[㐀-䶿一-鿿豈-﫿]/u;
  const LEVELS = ['N5', 'N4', 'N3', 'N2', 'N1'];
  const list = (s) => String(s || '').split(',').filter(Boolean);

  // Zeile aus packs/kanji-index.js ([On, Kun, Striche, Englisch, Deutsch?]) → Felder; unbekanntes Zeichen → null
  const entry = (index, ch) => {
    const r = index && ch && index[ch];
    return r ? { char: ch, on: list(r[0]), kun: list(r[1]), strokes: r[2], en: r[3] || '', de: r[4] || '' } : null;
  };

  // Kun-Lesung: Der Index trennt die angehängten Hiragana mit einem Punkt ab (ひさ.しい = 久しい).
  // Angezeigt wird die Lehrbuch-Schreibweise ひさ(しい); kunRaw macht aus der Eingabe wieder die Punkt-Form.
  const kunParts = (r) => { const s = String(r || ''), i = s.indexOf('.'); return i < 0 ? [s, ''] : [s.slice(0, i), s.slice(i + 1)]; };
  const kunText = (r) => { const [stem, oku] = kunParts(r); return oku ? stem + '(' + oku + ')' : stem; };
  const kunRaw = (s) => String(s || '').replace(/[)）]/g, '').replace(/[(（]/g, '.');

  const firstKanji = (s) => Array.from(String(s || '')).find((c) => KANJI_RE.test(c)) || '';

  // Wörter mit dem Zeichen aus dem JLPT-Index (v: „Schreibung|Lesung“ → Niveau): leichtes Niveau zuerst,
  // dann kurze Wörter; jede Schreibung nur einmal (一日 nicht als いちにち und ついたち)
  const exampleWords = (ch, v, max = 4) => {
    const seen = new Set(), out = [];
    Object.keys(v || {}).forEach((key, i) => {
      const [kanji, kana] = key.split('|');
      if (!kanji.includes(ch) || seen.has(kanji)) return;
      seen.add(kanji);
      out.push({ kanji, kana, level: v[key], i });
    });
    const lv = (w) => { const n = LEVELS.indexOf(w.level); return n < 0 ? LEVELS.length : n; };
    return out.sort((a, b) => lv(a) - lv(b) || Array.from(a.kanji).length - Array.from(b.kanji).length || a.i - b.i)
      .slice(0, max).map(({ kanji, kana, level }) => ({ kanji, kana, level }));
  };

  // Beispielwörter als Zeilen fürs Formular: 日本[にほん] = Japan
  const wordLines = (words) => (words || []).filter((w) => w.jp && (w.de || w.en)).map((w) => `${w.jp} = ${w.de || w.en}`).join('\n');

  // Kanji der Suche, die der Index kennt und die noch nicht in der Sammlung stehen (has(ch))
  // alle Kanji eines Textes, jedes einmal (Reihenfolge wie im Text)
  const kanjiChars = (s) => [...new Set(Array.from(String(s || '')).filter((c) => KANJI_RE.test(c)))];
  const newChars = (q, index, has) => kanjiChars(q).filter((c) => index && index[c] && !has(c));

  // Eigene Kanji mit falscher oder fehlender Strichzahl → [Eintrag, richtige Zahl] laut Index.
  // Fehlerquelle bis 2026-10: beim Tippen „aki“ stand kurz あ im Feld, das Formular übernahm dessen 3 Striche für 秋.
  const strokeFixes = (index, items) => {
    const out = [];
    for (const it of items || []) {
      if (it.type !== 'kanji' || it._seed || it._pack) continue;
      const e = entry(index, it.char);
      if (e && e.strokes && +it.strokes !== e.strokes) out.push([it, e.strokes]);
    }
    return out;
  };

  // Kanji-Quiz „Kanji → Bedeutung“: falsche Antworten zuerst von Kanji, die ähnlich AUSSEHEN (similar = Zeichen aus
  // packs/lookalike-index.js, ähnlichstes zuerst; meaningOf(c) = Bedeutung eines eigenen Kanji oder ''), aus den
  // ähnlichsten fünf zufällig gewählt, damit es nicht jedes Mal dieselben sind. Gibt es zu wenige, füllen zufällige
  // Bedeutungen (others) auf. Nie die richtige Bedeutung, nie zweimal dieselbe.
  const lookalikeWrong = (correct, similar, meaningOf, others, n, shuffle) => {
    const seen = new Set([String(correct).trim()]);
    const take = (t) => { t = String(t || '').trim(); if (!t || seen.has(t)) return false; seen.add(t); return true; };
    const near = [];
    for (const c of similar || []) { const t = meaningOf(c); if (take(t)) near.push(t); if (near.length >= 5) break; }
    const out = shuffle(near).slice(0, n);
    for (const t of shuffle((others || []).slice())) { if (out.length >= n) break; if (take(t)) out.push(String(t).trim()); }
    return out;
  };

  // Kanji-Quiz „Bedeutung → Kanji“: falsche Zeichen, die dem richtigen ähnlich sehen. index = packs/lookalike-index.js.
  // Aus den vier ähnlichsten zufällig (auch Kanji, die man noch nicht hat); reichen sie nicht, kommen Zeichen, die den ähnlichen ähneln, dann beliebige (others).
  // Nur Kanji mit bekannter Bedeutung und nie eines, das eine Bedeutung mit dem richtigen teilt – es wäre ja auch richtig.
  const senses = (t) => String(t || '').toLowerCase().replace(/\([^)]*\)/g, '').split(/[;,/、・]/).map((x) => x.trim()).filter(Boolean);
  const lookalikeChars = (char, index, meaningOf, others, n, shuffle) => {
    const own = new Set(senses(meaningOf(char))), seen = new Set([char]);
    const take = (c) => { if (seen.has(c)) return false; seen.add(c); const s = senses(meaningOf(c)); return !!s.length && !s.some((x) => own.has(x)); };
    const near = Array.from(index[char] || '');
    const out = shuffle(near.filter(take).slice(0, 4)).slice(0, n);
    const fill = (list) => { for (const c of list) { if (out.length >= n) return; if (take(c)) out.push(c); } };
    fill(near.flatMap((c) => Array.from(index[c] || '')));
    fill(shuffle((others || []).slice()));
    return out;
  };

  // Kanji-Quiz zum Antippen: log = je Frage { opts, right, pick } (pick null = offen) – für Punkte, „Vorige Frage“ und Auswertung
  const quizScore = (log) => log.filter((x) => x && x.pick != null && x.pick === x.right).length;
  const quizWrong = (log) => log.map((x, i) => (x && x.pick != null && x.pick !== x.right ? i : -1)).filter((i) => i >= 0);
  // Zu welchem Kanji gehört eine angetippte Bedeutung? Erst die ähnlich aussehenden (daher kommen die falschen Antworten), dann alle anderen.
  const meaningChar = (text, similar, meaningOf, others) => {
    const t = String(text || '').trim();
    if (!t) return '';
    for (const list of [similar || [], others || []]) for (const c of list) if (String(meaningOf(c) || '').trim() === t) return c;
    return '';
  };

  // Schreibungen, unter denen ein Wort als Vokabel stehen kann: 勉強 = 勉強する, 大切な = 大切, ohne ～ und Satzzeichen (ohne Furigana übergeben)
  const wordBase = (t) => (t.length > 2 && t.endsWith('する') ? t.slice(0, -2) : t.length > 1 && t.endsWith('な') ? t.slice(0, -1) : t);
  const wordForms = (text) => {
    const t = String(text || '').replace(/[～〜~…。、！？!?\s]/g, '');
    if (!t) return [];
    const base = wordBase(t);
    return Array.from(new Set([t, base, base + 'する', base + 'な']));
  };

  // Kanji-Quiz „Wort → Lesung“ → [{ k, w: { jp, de, en, also? } }], jede Schreibung einmal: gelernte Vokabeln mit einem Kanji aus ks,
  // dazu Beispielwörter dieser Kanji, die als Vokabel oder Ausdruck gelernt sind (お邪魔します). Reine Kana-Wörter kommen nie vor. Nicht gelernte Beispielwörter fehlen –
  // die App ergänzt sie bei eigenen Kanji von allein. Anhängsel und Zahlen (～日, ２０１１年) fehlen: ihre Lesung wechselt.
  // also = andere Lesungen derselben Schreibung (一日 いちにち/ついたち): wären ebenso richtig, dürfen also nicht als falsche Antwort dastehen.
  const WORD_RE = /^[\u3400-\u9fff\uf900-\ufaff々ぁ-ゖァ-ヺー]+$/;
  const readingWords = (ks, vocab, phrases, jp) => {
    const byChar = new Map(), out = new Map(), known = new Set();
    (ks || []).forEach((k) => { if (k.char && !byChar.has(k.char)) byChar.set(k.char, k); });
    for (const v of vocab || []) {
      const t = jp.plain(v.kanji || '');
      if (!t) continue;
      known.add(wordForms(t)[0]);
      const c = kanjiChars(t).find((x) => byChar.has(x));
      if (!c || !v.kana || !WORD_RE.test(t)) continue;
      const key = wordBase(t), had = out.get(key);
      if (!had) out.set(key, { k: byChar.get(c), w: { jp: jp.notate(t, v.kana), de: v.de, en: v.en } });
      else if (jp.plain(had.w.jp) === t && jp.kana(had.w.jp) !== v.kana) had.w.also = (had.w.also || []).concat(v.kana);
    }
    (phrases || []).forEach((p) => { const f = wordForms(jp.plain(p.jp || ''))[0]; if (f) known.add(f); });
    for (const k of ks || []) for (const w of k.words || []) {
      const forms = wordForms(jp.plain(w.jp)), key = wordBase(forms[0] || '');
      if (kanjiChars(key).length && !out.has(key) && forms.some((f) => known.has(f))) out.set(key, { k, w });
    }
    return Array.from(out.values());
  };

  const P = { entry, kunParts, kunText, kunRaw, firstKanji, kanjiChars, exampleWords, wordLines, newChars, strokeFixes, lookalikeWrong, lookalikeChars, quizScore, quizWrong, meaningChar, wordForms, readingWords };
  if (typeof module !== 'undefined' && module.exports) module.exports = P; else root.App.kanjiLogic = P;
})(typeof window !== 'undefined' ? window : globalThis);
