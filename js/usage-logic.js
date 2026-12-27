/* Nihongo Techō – „So verwendet man es“ (reine Logik, ohne DOM). Texte: js/usage-data.js · Anzeige: App.useHtml in js/ui.js
   Verben führen ihre Partikel-Muster selbst (Feld use). Alle anderen Wörter bekommen sie hier beim Anzeigen – in den
   Einträgen wird nichts gespeichert. Was im Formular von Hand eingetragen oder geleert wurde (useHand), geht vor. */
'use strict';
(function (App) {
  const JP = App.jp;
  const E = App.exampleLogic;
  const U = App.usage = {};
  const KANJI = /[㐀-鿿豈-﫿々]/;

  // Schlüssel wie im Beispielsatz-Index → { list: [{jp, de}], g: deutsche Stichwörter }
  let map = null;
  const table = () => {
    if (!map) {
      map = new Map();
      for (const [word, g, ...rest] of App.USAGE) {
        const [kanji, kana = kanji] = word.split('|');
        const list = [];
        for (let i = 0; i < rest.length; i += 2) list.push({ jp: rest[i], de: rest[i + 1] });
        map.set(E.key({ kanji, kana }), { list, g });
      }
    }
    return map;
  };
  // Lesung → Schlüssel, für Wörter, die nur in Kana eingetragen sind
  let byKana = null;
  const kanaKeys = (kana) => {
    if (!byKana) {
      byKana = new Map();
      for (const k of table().keys()) { const r = k.split('|')[1]; if (!byKana.has(r)) byKana.set(r, []); byKana.get(r).push(k); }
    }
    return byKana.get(kana) || [];
  };

  // Wort eines Eintrags: Vokabel oder Ausdruck (Positionen, Häufigkeitswörter … stehen nur bei den Ausdrücken)
  const wordOf = (it) => {
    if (it.type === 'vocab') return { kanji: it.kanji, kana: it.kana, de: it.de };
    if (it.type !== 'phrase' || !it.jp) return null;
    return { kanji: JP.plain(it.jp), kana: JP.kana(it.jp), de: it.de };
  };

  // auch Wörter ohne Wortart, die der Verb-Index als Verb erkannt hat (verb-logic.js trägt dann die Klasse ein)
  U.isVerb = (it) => !!it && it.type === 'vocab' && (it.pos === 'verb' || (!it.pos && !!(it.v && it.v.cls)));

  // Muster aus der Tabelle. Mit Kanji entscheiden Schreibung und Lesung; nur in Kana muss das Deutsch passen
  // (にくい = schwer zu … oder verhasst), sonst lieber gar nichts zeigen.
  U.find = (it) => {
    const w = it && wordOf(it);
    if (!w || !(w.kanji || w.kana)) return null;
    const key = E.key(w);
    const [writing, kana] = key.split('|');
    if (KANJI.test(writing)) {
      if (kana) {
        const hit = table().get(key) || null;
        // Ausdrücke strenger: 一杯 heißt dort „ein Glas“, 〜前 hängt an einer Zeitangabe
        if (hit && it.type === 'phrase' && (/[〜～]/.test(it.jp) || !E.shares(w.de, hit.g))) return null;
        return hit;
      }
      const c = [...table().keys()].filter((k) => k.split('|')[0] === writing);
      return c.length === 1 ? table().get(c[0]) : null;
    }
    const c = kanaKeys(JP.toHira(kana || writing)).filter((k) => E.shares(w.de, table().get(k).g));
    const best = c.includes(key) ? key : c.length === 1 ? c[0] : null;
    return best ? table().get(best) : null;
  };

  // Muster zum Anzeigen: eigenes Feld, sonst Tabelle. Verben nur aus dem eigenen Feld.
  U.of = (it) => {
    if (!it) return [];
    const own = (Array.isArray(it.use) ? it.use : []).filter((u) => u && u.jp);
    if (own.length || it.useHand || U.isVerb(it)) return own;
    const hit = U.find(it);
    return hit ? hit.list : [];
  };

  // Eingabe im Formular für Wörter, die keine Verben sind: 一面に広がる → 一[いち]面[めん]|に|広がる.
  // Hervorgehoben wird die Partikel direkt vor und direkt nach dem Wort und ein ない am Ende.
  // Wer |…| selbst setzt, bekommt seine Eingabe unverändert zurück.
  const AFTER = /^(として|とした|とは|とも|[のにでとがをは])(?=.)/;
  const BEFORE = /(.)(から|まで|より|[がにとでをの])$/;
  U.parse = (text, word, lookup) => {
    const s = String(text ?? '').replace(/\s+/g, '');
    if (!s || s.includes('|') || s.includes('[')) return s;
    const kanji = String((word || {}).kanji || '').replace(/[〜～~]/g, ''), kana = String((word || {}).kana || '').replace(/[〜～~]/g, '');
    const form = [kanji, kana].find((f) => f && s.includes(f));
    if (!form) return s;
    const i = s.indexOf(form);
    const furi = (part) => {
      if (!part || !KANJI.test(part)) return part;
      const r = lookup ? lookup(part) : '';
      return r ? JP.notate(part, r) : part;
    };
    let head = s.slice(0, i), tail = s.slice(i + form.length), pre = '', post = '', end = '';
    const b = head.match(BEFORE);
    if (b) { pre = b[2]; head = head.slice(0, -pre.length); }
    const a = tail.match(AFTER);
    if (a) { post = a[1]; tail = tail.slice(post.length); }
    if (/.ない$/.test(tail)) { end = 'ない'; tail = tail.slice(0, -2); }
    const w = form === kanji && kana ? JP.notate(kanji, kana) : form;
    return (pre ? `${furi(head)}|${pre}|` : furi(head)) + w + (post ? `|${post}|` : '') + furi(tail) + (end ? `|${end}|` : '');
  };
})(window.App);
