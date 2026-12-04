/* Nihongo Techō – Pitch Accent (Tonhöhenakzent): Moren, Hoch/Tief-Muster, Nachschlagen, Kurve */
'use strict';
(function (App) {
  const SMALL = 'ゃゅょぁぃぅぇぉゎャュョァィゥェォヮ';

  // Zerlegt eine Lesung in Moren: kleine Kana hängen an der vorherigen, っ ん ー zählen einzeln
  App.morae = (kana) => {
    const out = [];
    for (const c of String(kana ?? '').replace(/[\s〜～~・]/g, '')) {
      if (SMALL.includes(c) && out.length) out[out.length - 1] += c;
      else out.push(c);
    }
    return out;
  };

  // Hoch (true) / tief (false) je More, letzter Wert = angehängte Partikel.
  // accent: 0 = kein Abfall (heiban), n = Abfall nach der n-ten More
  App.pitchPattern = (count, accent) => {
    const out = [];
    for (let i = 0; i <= count; i++) out.push(accent === 0 ? i > 0 : accent === 1 ? i === 0 : i > 0 && i < accent);
    return out;
  };

  // Wortart der App -> Kürzel in den Akzentdaten
  const POS_TAG = { noun: '名', time: '名', adverb: '副', 'na-adj': '形動', pronoun: '代', question: '代' };

  // Liest einen Rohwert wie "0,2" oder "(副)0,(名)3,4" -> { main, alt } (null, wenn leer).
  // Gibt es Gruppen je Wortart, zählt die zur Wortart passende; sonst alle Werte der Reihe nach.
  App.parseAccent = (raw, pos) => {
    const groups = [];
    let cur = null;
    for (const tok of String(raw ?? '').split(',')) {
      const m = /^\s*(?:[(（]([^)）]*)[)）])?\s*(\d+)\s*$/.exec(tok);
      if (!m) continue;
      if (m[1] !== undefined || !cur) { cur = { tags: m[1] ? m[1].split(/[;；]/) : [], nums: [] }; groups.push(cur); }
      cur.nums.push(+m[2]);
    }
    if (!groups.length) return null;
    const tag = POS_TAG[pos];
    const hit = tag && groups.find((g) => g.tags.includes(tag));
    const nums = [...new Set(hit ? hit.nums : groups.flatMap((g) => g.nums))];
    return { main: nums[0], alt: nums.slice(1) };
  };

  // Akzent einer Vokabel: eigener Wert (it.accent) vor dem Index (window.ACCENT_INDEX); null = unbekannt
  App.accentOf = (it) => {
    if (!it || it.type !== 'vocab' || !it.kana) return null;
    const count = App.morae(it.kana).length;
    let a = null;
    if (it.accent !== undefined && it.accent !== null && it.accent !== '') a = App.parseAccent(it.accent);
    else {
      const v = (window.ACCENT_INDEX && window.ACCENT_INDEX.v) || {};
      let raw = v[App.vocabKey(it)];
      // 〜する-Verben stehen nicht in den Daten; sie behalten den Akzent des Nomens
      const w = it.kanji || it.kana;
      if (raw === undefined && w.length > 2 && w.endsWith('する') && it.kana.endsWith('する')) {
        raw = v[App.vocabKey({ kanji: it.kanji && it.kanji.slice(0, -2), kana: it.kana.slice(0, -2) })];
        if (raw !== undefined) a = App.parseAccent(raw, 'noun');
      } else a = App.parseAccent(raw, it.pos);
    }
    if (!a || a.main > count) return null;
    return { main: a.main, alt: a.alt.filter((n) => n <= count) };
  };

  // Eingabe aus dem Editor: leer = automatisch (undefined), sonst 0 … Morenzahl
  App.readAccent = (text, kana) => {
    const s = String(text ?? '').trim();
    if (!s) return undefined;
    const max = App.morae(kana).length;
    if (!/^\d+$/.test(s) || +s > max) throw new Error(`Pitch Accent: bitte eine Zahl von 0 bis ${max} eingeben (oder leer lassen).`);
    return +s;
  };

  // ---------- Geprüfte Betonung ganzer Sätze (VOICEVOX-Genki-Sätze, js/sentence-pitch.js) ----------
  // window.SENTENCE_PITCH: Datei-ID → "4.4 7.4" (je Phrase: Moren.More nach der die Stimme fällt; = Morenzahl: kein Abfall).
  // → [{ morae:[…], hi:[true/false …] }] oder null (nicht geprüft / passt nicht)
  App.sentencePitch = (jp) => {
    const L = App.sentenceAudioLogic, map = window.SENTENCE_PITCH;
    if (!L || !map || !window.SENTENCE_AUDIO) return null;
    const spec = map[L.lookup(window.SENTENCE_AUDIO, jp)];
    if (!spec) return null;
    const morae = App.morae(L.kana(jp).replace(/[^ぁ-ゖァ-ヺー]/g, ''));
    const out = [];
    let at = 0;
    for (const p of spec.split(' ')) {
      const [n, a] = p.split('.').map(Number);
      if (!(n > 0) || !(a >= 1 && a <= n)) return null;
      out.push({ morae: morae.slice(at, at + n), hi: App.pitchPattern(n, a).slice(0, n) });
      at += n;
    }
    return at === morae.length ? out : null;
  };
  // Eine Kurve je Phrase (umbricht zwischen Phrasen), dazu der Vermerk „geprüft“
  App.sentencePitchHtml = (jp) => {
    const ph = App.sentencePitch(jp);
    if (!ph) return '';
    const step = 24, x0 = 12, yH = 8, yL = 22;
    const svgs = ph.map((p) => {
      const pts = p.hi.map((h, i) => [x0 + i * step, h ? yH : yL]);
      return `<svg class="pitch-svg" width="${x0 * 2 + (pts.length - 1) * step}" height="44" aria-hidden="true">`
        + `<polyline points="${pts.map((q) => q.join(',')).join(' ')}"/>`
        + pts.map((q) => `<circle cx="${q[0]}" cy="${q[1]}" r="3.5"/>`).join('')
        + pts.map((q, i) => `<text x="${q[0]}" y="40">${App.esc(p.morae[i])}</text>`).join('')
        + '</svg>';
    }).join('');
    return `<div class="sent-pitch" lang="ja" role="img" aria-label="Betonung des Satzes (geprüft)">${svgs}</div>`;
  };

  // Kurve: ein Punkt je More, Linie dazwischen, hohler Punkt für die Partikel (が)
  App.accentHtml = (it) => {
    const a = App.accentOf(it);
    if (!a) return '';
    const morae = App.morae(it.kana);
    const pat = App.pitchPattern(morae.length, a.main);
    const step = 30, x0 = 16, yH = 8, yL = 24;
    const pts = pat.map((h, i) => [x0 + i * step, h ? yH : yL]);
    const last = pts.length - 1;
    const svg = `<svg class="pitch-svg" width="${x0 * 2 + last * step}" height="50" role="img" aria-label="Pitch Accent ${a.main}">`
      + `<polyline points="${pts.map((p) => p.join(',')).join(' ')}"/>`
      + pts.map((p, i) => `<circle cx="${p[0]}" cy="${p[1]}" r="4"${i === last ? ' class="part"' : ''}/>`).join('')
      + pts.map((p, i) => `<text x="${p[0]}" y="46"${i === last ? ' class="part"' : ''}>${i === last ? 'が' : App.esc(morae[i])}</text>`).join('')
      + '</svg>';
    // weitere übliche Betonungen: statt einer rätselhaften Zahl („auch: 2“) als kleine Kurve daneben
    const alts = a.alt.filter((n) => n !== a.main).map((n) => {
      const p = App.pitchPattern(morae.length, n), s = 14, x = 6, h = 4, l = 14;
      const q = p.map((hi, i) => [x + i * s, hi ? h : l]);
      return `<svg class="pitch-svg pitch-mini" width="${x * 2 + (q.length - 1) * s}" height="18" aria-hidden="true">`
        + `<polyline points="${q.map((v) => v.join(',')).join(' ')}"/>`
        + q.map((v, i) => `<circle cx="${v[0]}" cy="${v[1]}" r="2.5"${i === q.length - 1 ? ' class="part"' : ''}/>`).join('') + '</svg>';
    });
    const altHtml = alts.length
      ? `<span class="pitch-alt" lang="de" title="Diese Betonung hört man auch (Akzent ${a.alt.join(', ')})">auch so üblich: ${alts.join('')}</span>` : '';
    return `<span class="pitch" lang="ja">${svg}${altHtml}</span>`;
  };
})(window.App);
