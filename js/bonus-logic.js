/* Nihongo Techō – Bonus-Karten in der Lernschlange (Logik ohne DOM)
   Etwa jede 5. Vokabel-Karte einer Runde wird zur kleinen Übung mit demselben Wort: Partikel-Lücke, Konjugieren,
   Nachsprechen, Wort schreiben oder Mini-Übersetzen. Richtig gelöst zählt sie als Wiederholung des Worts.
   Braucht App.gapLogic (Partikeln im Satz) und App.conjLogic/App.formMap (Formen) – fehlen sie, fällt die Übungsart weg. */
'use strict';
(function (App) {
  const B = App.bonusLogic = {};
  B.EVERY = 5;
  B.TYPES = ['partikel', 'konj', 'sprechen', 'schreiben', 'satz'];
  B.INFO = {
    partikel: { label: 'Partikel', icon: 'link' },
    konj: { label: 'Konjugieren', icon: 'shuffle' },
    sprechen: { label: 'Nachsprechen', icon: 'mic' },
    schreiben: { label: 'Wort schreiben', icon: 'pen' },
    satz: { label: 'Mini-Übersetzen', icon: 'chat' },
  };
  const SHORT = 24; // Zeichen ohne Lesung – längere Sätze sind für eine einzelne Karte zu lang
  const KANJI = /[㐀-鿿々]/;
  const plain = (s) => String(s ?? '').replace(/\{([^}]+)\}\[[^\]]+\]/g, '$1').replace(/\[[^\]]+\]/g, '');
  const short = (jp, n = SHORT) => { const p = plain(jp); return p.length > 0 && p.length <= n; };
  const sentences = (it, n) => (Array.isArray(it.examples) ? it.examples : []).filter((x) => x && x.jp && short(x.jp, n));

  // Formen fürs Konjugieren: die geläufigsten je Wortart
  B.CONJ = { verb: ['v-te', 'v-nai', 'v-ta', 'v-masu'], 'i-adj': ['a-i-neg', 'a-i-past'], 'na-adj': ['a-na-neg', 'a-na-past'] };
  B.conjForms = (it) => {
    const C = App.conjLogic, F = App.formMap;
    if (!C || !F || !B.CONJ[it.pos]) return [];
    return B.CONJ[it.pos].filter((id) => { const f = F.form(id); try { return f && C.applies(f, it); } catch (e) { return false; } });
  };

  // Partikel-Lücke: ein kurzer Beispielsatz mit einer Partikel, die sich sicher abfragen lässt
  B.particleTasks = (it) => {
    const G = App.gapLogic;
    if (!G) return [];
    const out = [];
    sentences(it).forEach((ex) => {
      const segs = G.pick(G.fromSentence(ex.jp));
      segs.forEach((s, i) => {
        if (!s.g) return;
        const before = segs.slice(0, i).map((x) => x.t ?? x.g).join(''), after = segs.slice(i + 1).map((x) => x.t ?? x.g).join('');
        out.push({ before, after, de: ex.de || '', jp: ex.jp, answer: s.g, ok: s.ok, soft: s.soft || [] });
      });
    });
    return out;
  };
  // Vier Partikeln zum Antippen: die richtige und drei, die hier sicher falsch sind. Nie als Ablenker: は und も
  // (本は読みます, 本も読みます gehen fast immer auch), へ ⇔ に und は ⇔ が, wenn beide passen. Zuerst die häufigen.
  const CORE = ['を', 'に', 'で', 'が'], MORE = ['へ', 'と', 'から', 'まで'];
  const mix = (a, rnd) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  B.particleChoices = (task, rnd = Math.random) => {
    const bad = new Set([].concat(task.ok, task.soft, 'は', 'も'));
    const pool = mix(CORE.filter((p) => !bad.has(p)), rnd).concat(mix(MORE.filter((p) => !bad.has(p)), rnd));
    const list = pool.slice(0, 3).concat(task.answer);
    for (let i = list.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; }
    return { list, answer: task.answer };
  };

  // Welche Übungsarten zu einem Wort passen. ctx.speak = Vorlesen geht auf diesem Gerät
  B.options = (it, ctx = {}) => {
    if (!it || it.type !== 'vocab') return [];
    const out = [];
    if (B.particleTasks(it).length) out.push('partikel');
    if (B.conjForms(it).length) out.push('konj');
    if (ctx.speak && sentences(it).length) out.push('sprechen');
    if (KANJI.test(it.kanji || '') && it.kana) out.push('schreiben');
    if (sentences(it, 30).some((x) => x.de)) out.push('satz');
    return out;
  };
  // Eine Übungsart auswählen – nicht dieselbe wie zuletzt (avoid), sonst zufällig
  B.choose = (types, avoid, rnd = Math.random) => {
    const pool = types.filter((t) => t !== avoid);
    const from = pool.length ? pool : types;
    return from.length ? from[Math.floor(rnd() * from.length)] : null;
  };
  // Die passenden Sätze für eine Übungsart (Nachsprechen, Mini-Übersetzen)
  B.sentence = (it, type, rnd = Math.random) => {
    const list = type === 'satz' ? sentences(it, 30).filter((x) => x.de) : sentences(it);
    return list.length ? list[Math.floor(rnd() * list.length)] : null;
  };

  // Runde planen: jede EVERY. Karte wird Bonus – ist sie dafür nicht geeignet, die nächste geeignete dahinter.
  // eligible(ent) → Liste der Übungsarten ([] = nicht geeignet). Gibt die Anzahl der Bonus-Karten zurück.
  B.plan = (queue, eligible, rnd = Math.random, every = B.EVERY) => {
    // Raster bleibt (5., 10., 15. …), damit eine übersprungene Karte nicht alle weiteren nach hinten schiebt
    let n = 0, last = null, prev = -2;
    for (let at = every - 1; at < queue.length; at += every) {
      let j = Math.max(at, prev + 2), types = [];
      while (j < queue.length && j < at + every && !(types = eligible(queue[j])).length) j++;
      if (j < queue.length && j < at + every && types.length) {
        last = queue[j].bonus = B.choose(types, last, rnd);
        n++;
        prev = j;
      }
    }
    return n;
  };
})(window.App);
