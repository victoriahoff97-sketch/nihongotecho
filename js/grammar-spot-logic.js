/* Nihongo Techō – Grammatik beim Nachschlagen erkennen: aus der Beugung einer Fundstelle (Regelkette von App.deinflect)
   und dem Text direkt danach die passenden Grammatikpunkte bestimmen (食べています → 〜ている, 食べて＋ください → 〜てください).
   Partikeln werden nicht erkannt. „Satz als Beispiel merken“ hängt den Satz an die Beispiele des Punktes (nie an die Aufgaben). */
'use strict';
(function (App) {
  const GS = App.grammarSpot = {};

  // Regelname aus App.deinflect → Grammatik-Id
  GS.RULES = {
    teiru: 'g-g7-teiru-progress', teimasu: 'g-g7-teiru-progress', teita: 'g-g7-teiru-progress', teru: 'g-g7-teiru-progress',
    tai: 'g-g11-tai', takatta: 'g-g11-tai', takunai: 'g-g11-tai', takunakatta: 'g-g11-tai',
    mashou: 'g-g5-mashou',
  };
  // Zusammengesetzte Muster: vorne angeschlossen an die äußerste Endung der Fundstelle (て, た, ない …) oder direkt danach
  const SUGI = 'g-g12-sugiru';
  GS.PATTERNS = [
    [/^てもいい/, 'g-g6-temoii'],
    [/^てはいけ/, 'g-g6-tewaikenai'],
    [/^てください/, 'g-g6-tekudasai'],
    [/^ないでください/, 'g-g8-naidekudasai'],
    [/^たことが(あ|な)/, 'g-g11-koto-ga-aru'],
    [/^たり/, 'g-g11-tari'],
    [/^すぎ/, 'g-g12-sugiru'],
    [/^ほうがいい/, 'g-g12-hou-ga-ii'],
    [/^(なければ|なきゃ)/, 'g-g12-nakereba'],
    [/^と思/, 'g-g8-to-omoimasu'],
    [/^つもり/, 'g-g10-tsumori'],
    [/^ので/, 'g-g12-node'],
    [/^んです/, 'g-g12-ndesu'],
    [/^でしょう/, 'g-g12-deshou'],
    [/^ませんか/, 'g-g3-masenka'],
    [/^ましょうか/, 'g-g6-mashouka'],
  ];
  // äußerste Endung der Fundstelle als Text (飲んで zählt wie て, 飲んだ wie た)
  const TAIL = {
    te: 'て', 'iku-te': 'て', 'adj-kute': 'て', ta: 'た', 'iku-ta': 'た',
    nai: 'ない', masu: 'ます', masen: 'ません', mashou: 'ましょう', tai: 'たい',
  };
  const tailOf = (rules) => {
    if (rules[0] === 'adj-kereba' && rules[1] === 'nai') return 'なければ'; // 食べなければ = ない + ければ
    return TAIL[rules[0]] || '';
  };

  // rules = Regelkette (äußerste Endung zuerst), after = Text direkt nach der Fundstelle → Grammatik-Ids ohne Duplikate,
  // zusammengesetzte Muster zuerst (ましょうか vor ましょう).
  // opts.sugi: die Fundstelle ist ein Verb oder Adjektiv (GS.sugiPos) – nur dann gilt すぎ danach als 〜すぎる
  // (nicht nach Nomen/Zeitangaben: 午後3時すぎに)
  GS.find = (rules, after, opts = {}) => {
    rules = Array.isArray(rules) ? rules : [];
    after = String(after || '').slice(0, 10);
    const out = [];
    const add = (id) => { if (id && !out.includes(id)) out.push(id); };
    const texts = [tailOf(rules) + after, after].filter(Boolean);
    for (const [re, id] of GS.PATTERNS) if ((id !== SUGI || opts.sugi) && texts.some((t) => re.test(t))) add(id);
    rules.forEach((r) => add(GS.RULES[r]));
    return out;
  };

  // Wortart(en) eines Treffers (eigene Vokabel: pos; Wörterbuch: p-Liste) → Verb oder Adjektiv?
  GS.sugiPos = (pos) => [].concat(pos || []).some((p) => /^(verb|i-adj|na-adj|v1|v5|vk|adj-i|adj-na)/.test(String(p)));

  // Ganzer Satz (Sätze erkennen): Grammatik an allen Fundstellen. spans = eigene Wörter { start, end, bases } (Beugung wird hier
  // aus dem Satz bestimmt: längste Stelle ab start, die sich auf eine der Grundformen zurückführen lässt) oder Wörterbuch-Treffer
  // { start, end, rules, entry }; pos (eigene) bzw. entry.p (Wörterbuch) entscheiden über すぎ. deinflect = App.deinflect. → Grammatik-Ids ohne Duplikate, in Satzreihenfolge
  GS.scan = (sentence, spans, deinflect) => {
    const s = String(sentence || ''), out = [];
    const add = (rules, from, m) => GS.find(rules, s.slice(from, from + 10), { sugi: GS.sugiPos(m.pos || (m.entry && m.entry.p)) }).forEach((g) => { if (!out.includes(g)) out.push(g); });
    for (const m of (spans || []).slice().sort((a, b) => a.start - b.start)) {
      if (Array.isArray(m.rules)) { add(m.rules, m.end, m); continue; }
      let hit = null;
      for (let len = Math.min(12, s.length - m.start); len > 0 && !hit; len--) {
        const c = deinflect(s.slice(m.start, m.start + len)).find((x) => x.rules.length && (m.bases || []).includes(x.base));
        if (c) hit = { rules: c.rules, end: m.start + len };
      }
      if (hit) add(hit.rules, hit.end, m); else add([], m.end, m);
    }
    return out;
  };

  // Text direkt nach dem ersten Vorkommen von word im Satz (höchstens 10 Zeichen)
  GS.afterIn = (sentence, word) => {
    const s = String(sentence || ''), w = String(word || '');
    const i = w ? s.indexOf(w) : -1;
    return i < 0 ? '' : s.slice(i + w.length, i + w.length + 10);
  };

  // Kurzform des Titels: „〜ている – laufende Handlung“ → „〜ている“
  GS.short = (it) => String((it && it.title) || '').split(' – ')[0].trim();

  // Vergleichsform eines Satzes: ohne Furigana-Notation 読[よ]む und Leerzeichen
  const plain = (s) => String(s || '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, '');

  // Steht der Satz schon bei den Beispielen des Eintrags?
  GS.hasExample = (it, jp) => !!it && Array.isArray(it.examples) && it.examples.some((ex) => ex && plain(ex.jp) === plain(jp));

  // Satz als Beispiel beim Grammatikpunkt merken → 'saved' | 'dupe' | null (kein Grammatikpunkt / kein Satz)
  GS.saveExample = async (gid, sentenceJp, source) => {
    const it = App.item(gid), jp = String(sentenceJp || '').trim();
    if (!it || it.type !== 'grammar' || !jp) return null;
    const list = Array.isArray(it.examples) ? it.examples : [];
    if (GS.hasExample(it, jp)) return 'dupe';
    it.examples = list.concat({ jp, de: '', src: String(source || ''), wild: 1 });
    await App.saveItem(it, { keepSeed: true }); // Seed-/Paket-Updates laufen weiter (App.keepWildExamples)
    return 'saved';
  };
})(window.App);
