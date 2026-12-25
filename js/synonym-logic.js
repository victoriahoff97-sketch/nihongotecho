/* Nihongo Techō – Gleiche Bedeutung (同義): Vokabeln mit derselben deutschen Bedeutung (reine Logik) */
'use strict';
(function (App) {
  const JP = App.jp;
  const S = App.synonyms = {};

  const strip = (s) => String(s ?? '').replace(/[\s　〜～~]/g, '');
  const word = (it) => strip(it.kanji) || strip(it.kana);

  // Stichwörter, die nichts verbinden: gleich geschriebene deutsche Wörter mit verschiedener Bedeutung
  // (der Morgen 朝 / morgen 明日) oder so allgemein, dass die Gruppe nichts zeigt. Kleingeschrieben.
  S.STOP = ['morgen', 'gleich', 'sie', 'er', 'es', 'ich', 'tag', 'seite', 'nun', 'so', 'also', 'noch', 'schon',
    'mal', 'sein', 'haben', 'werden', 'lassen', 'stück', 'teil', 'art', 'sache', 'ding', 'zeit', 'ganz', 'aber', 'oder',
    'und', 'wie', 'was', 'da', 'dort', 'hier', 'ja', 'nein', 'nicht', 'kein', 'etwas', 'viel', 'wenig',
    'laut', 'nach', 'recht', 'befinden', 'fest', 'sinn', 'vor', 'grad', 'treffen', 'ablegen', 'ausgehen'];

  // Von Hand: Wörter, die dasselbe meinen, aber im Deutschen verschieden heißen (Student / Schüler).
  // label: Überschrift der Gruppe · words: Schreibungen (mit Kanji, sonst Kana) wie in den Vokabeln
  S.EXTRA = [
    { label: 'Student · Schüler', words: ['学生', '生徒', '大学生', '留学生', '高校生', '中学生', '小学生'] },
    { label: 'Lehrer', words: ['先生', '教師', '教授'] },
    { label: 'anziehen · aufsetzen', words: ['着る', 'はく', '履く', 'かぶる', '被る', 'はめる', '締める'] },
    { label: 'ausziehen', words: ['脱ぐ', '外す'] },
    { label: 'froh · glücklich', words: ['嬉しい', '幸せ', '楽しい'] },
    { label: 'Familie', words: ['家族', '家庭', 'うち'] },
    { label: 'Haus · Wohnung', words: ['家', 'うち', 'お宅', 'アパート', 'マンション', '住まい'] },
    { label: 'Arbeit', words: ['仕事', '勤め', '働く', '勤める', 'バイト', 'アルバイト'] },
    { label: 'Essen · Mahlzeit', words: ['ご飯', '食事', '料理', '食べ物'] },
    { label: 'schön · hübsch', words: ['綺麗', 'きれい', '美しい', 'かわいい', '可愛い'] },
    { label: 'Freund', words: ['友達', '友人', '仲間', '彼氏'] },
  ];

  // Bedeutungstext in Stichwörter zerlegen: Trennung an ; und , außerhalb von Klammern,
  // Klammern, Artikel, „sich“ und Auslassungspunkte weg. „anziehen; tragen (Oberkörper, Kleid)“ → anziehen, tragen
  // Groß und klein bleiben verschieden: „das Leben“ (生活, 人生) und „leben“ (住む, 生きる) sind zwei Gruppen.
  // Ob groß oder klein, entscheidet die Wortart des japanischen Worts (pos), nicht die Schreibung im Text –
  // maschinell übersetztes Deutsch (WaniKani) schreibt 生きる auch mal „Leben“. Ohne Wortart: Artikel → groß, sonst wie geschrieben.
  const NOUNS = ['noun', 'counter'], AS_WRITTEN = ['', 'expression', 'prefix-suffix'];
  S.keys = (de, pos = '') => S.entries(de, pos).map((e) => e.k);
  // wie keys, dazu small: im Text klein und ohne Artikel geschrieben („alles“ bei 全て, obwohl 全て als Nomen zählt)
  S.entries = (de, pos = '') => {
    const parts = [];
    let depth = 0, cur = '';
    for (const c of String(de ?? '')) {
      if ('(（['.includes(c)) depth++;
      if (')）]'.includes(c)) depth = Math.max(0, depth - 1);
      if (!depth && (c === ';' || c === ',' || c === '；' || c === '、')) { parts.push(cur); cur = ''; } else cur += c;
    }
    parts.push(cur);
    const out = [];
    for (let p of parts) {
      p = p.replace(/\([^)]*\)|（[^）]*）|\[[^\]]*\]/g, '').replace(/[…~〜～.!?]/g, ' ').replace(/\s+/g, ' ').trim();
      // mit Artikel ist es ein Nomen: groß, auch wenn es klein eingetragen ist
      const noun = /^(der|die|das|ein|eine|einen)\s/i.test(p);
      p = p.replace(/^(der|die|das|ein|eine|einen|sich|zu|etw\.?|jdn\.?|jdm\.?)\s+/i, '').replace(/^(der|die|das|sich)\s+/i, '');
      const written = !noun && /^[a-zäöü]/.test(p);
      const big = NOUNS.includes(pos) || (AS_WRITTEN.includes(pos) && noun);
      const small = !NOUNS.includes(pos) && !AS_WRITTEN.includes(pos);
      if (big) p = p.charAt(0).toUpperCase() + p.slice(1);
      else if (small) p = p.charAt(0).toLowerCase() + p.slice(1);
      // lange Umschreibungen sind keine Stichwörter
      if (p.length < 3 || p.split(' ').length > 2 || S.STOP.includes(p.toLowerCase())) continue;
      if (!out.some((e) => e.k === p)) out.push({ k: p, small: written });
    }
    return out;
  };

  // Englische Stichwörter (für Wörter ohne Deutsch): „to live; to exist (formal)“ → live, exist
  S.enKeys = (en) => String(en ?? '').replace(/\([^)]*\)/g, '').split(/[;,]/)
    .map((p) => p.trim().toLowerCase().replace(/^(to|a|an|the)\s+/, ''))
    .filter((p, i, a) => p.length > 2 && p.split(' ').length <= 3 && !['be', 'do', 'have', 'thing', 'one'].includes(p) && a.indexOf(p) === i);

  // Alle Gruppen: mindestens zwei verschiedene Wörter mit demselben Stichwort, dazu die von Hand verbundenen.
  // Je Schreibung zählt ein Eintrag (Genki und JLPT): der mit dem höchsten rank. Gleiche Wortmengen werden eine Gruppe.
  S.groups = (vocab, rank = () => 0) => {
    const best = new Map();
    for (const it of vocab) {
      if (!it || it.type !== 'vocab' || !word(it)) continue;
      const w = word(it);
      if (!best.has(w) || rank(it) > rank(best.get(w))) best.set(w, it);
    }
    const map = new Map();
    const add = (key, label, it) => {
      if (!map.has(key)) map.set(key, { key, labels: [label], items: [] });
      const g = map.get(key);
      if (!g.items.includes(it)) g.items.push(it);
    };
    // von Hand zuerst: bei gleichen Wörtern gilt ihre Überschrift
    S.EXTRA.forEach((x) => x.words.forEach((w) => best.has(w) && add('＊' + x.label, x.label, best.get(w))));
    best.forEach((it) => S.keys(it.de, it.pos || '').forEach((k) => add(k, k, it)));
    // Nur Englisch (WaniKani, noch nicht übersetzt): über die englische Bedeutung zu Wörtern mit Deutsch finden und
    // deren häufigstes Stichwort übernehmen (gleiche Wortart). Ohne solchen Partner: Gruppe unter dem englischen Stichwort.
    const noun = (it) => NOUNS.includes(it.pos || '');
    const enIdx = new Map();
    best.forEach((it) => { if (String(it.de || '').trim()) S.enKeys(it.en).forEach((k) => enIdx.set(k, (enIdx.get(k) || []).concat(it))); });
    best.forEach((it) => {
      if (String(it.de || '').trim() || !it.en) return;
      const count = new Map();
      S.enKeys(it.en).forEach((e) => (enIdx.get(e) || []).filter((p) => noun(p) === noun(it))
        .forEach((p) => S.keys(p.de, p.pos || '').forEach((k) => count.set(k, (count.get(k) || 0) + 1))));
      const top = Math.max(0, ...count.values());
      if (top) count.forEach((n, k) => n === top && add(k, k, it));
      else S.enKeys(it.en).forEach((e) => add('en:' + e, e, it));
    });
    // Japanische Nomen, die auf Deutsch keine sind (全て „alles“, 一番 „am meisten“), zählen zum kleingeschriebenen Stichwort,
    // sobald dort ein Pronomen, Adverb o. Ä. steht (全部, みんな). Verben bleiben getrennt (生活 „leben“ / 住む).
    // WaniKani schreibt groß und klein beliebig: es zieht nur mit, wenn kein echtes Nomen in der Gruppe steht (足 „der Fuß“).
    const free = (it) => !noun(it) && it.pos && it.pos !== 'verb';
    const unsure = (it) => !!it._wk || !String(it.de || '').trim();
    const small = (it, k) => S.entries(it.de, it.pos || '').some((e) => e.k === k && e.small);
    Array.from(map.keys()).forEach((k) => {
      const low = k.charAt(0).toLowerCase() + k.slice(1);
      if (k.startsWith('＊') || low === k || !map.has(low) || !map.get(low).items.some(free)) return;
      const g = map.get(k);
      const real = g.items.some((it) => !unsure(it) && !small(it, k));
      const move = g.items.filter((it) => noun(it) && (unsure(it) ? !real : small(it, k)));
      move.forEach((it) => add(low, low, it));
      g.items = g.items.filter((it) => !move.includes(it));
      if (!g.items.length) map.delete(k);
    });
    // die Stichwörter der Überschrift gehören zur Gruppe von Hand: ein neues Wort mit „anziehen“ kommt dorthin
    S.EXTRA.forEach((x) => S.keys(x.label.replace(/ · /g, ';')).forEach((k) => {
      if (!map.has(k)) return;
      map.get(k).items.forEach((it) => add('＊' + x.label, x.label, it));
      map.delete(k);
    }));
    const out = [], bySet = new Map();
    map.forEach((g) => {
      if (g.items.length < 2) return;
      const id = g.items.map(word).sort().join('|');
      const same = bySet.get(id);
      // dieselben Wörter unter mehreren Stichwörtern (machen / tun): eine Gruppe, beide Überschriften
      if (same) { if (!same.key.startsWith('＊')) g.labels.forEach((l) => !same.labels.includes(l) && same.labels.push(l)); return; }
      bySet.set(id, g);
      out.push(g);
    });
    // Gruppen von Hand stecken die automatischen mit denselben (oder weniger) Wörtern ein
    const kept = out.filter((g) => g.key.startsWith('＊') || !out.some((h) => h !== g && h.key.startsWith('＊') && g.items.every((it) => h.items.includes(it))));
    // Gegenstück zu Nomen/Verb: gibt es „Essen“ als Gruppe, steht „essen“ auch da, selbst mit nur einem Wort (食べる)
    const heads = (g) => g.labels.flatMap((l) => S.keys(l.replace(/ · /g, ';')));
    const flip = (k) => (k[0] === k[0].toUpperCase() ? k[0].toLowerCase() : k[0].toUpperCase()) + k.slice(1);
    // Stichwort → erste Gruppe: mit allen JLPT-Paketen sind es Tausende Stichwörter, jedes Mal alle Gruppen zu durchsuchen dauerte Sekunden
    const byHead = new Map();
    const index = (g) => heads(g).forEach((k) => byHead.has(k) || byHead.set(k, g));
    kept.forEach(index);
    map.forEach((g) => {
      if (g.items.length !== 1 || g.key.startsWith('＊') || flip(g.key) === g.key) return;
      const other = byHead.get(flip(g.key));
      if (other && !other.items.includes(g.items[0])) { kept.push(Object.assign(g, { single: true })); index(g); }
    });
    return kept;
  };

  S.label = (g) => g.labels.join(' · ');

  // Sichtbar ist eine Gruppe, sobald eines ihrer Wörter gelernt wird – wie beim Gleichklang
  S.visible = (groups, statusOf) => groups.filter((g) => g.items.some((it) => statusOf(it.id) !== 'unchecked'));

  // Gruppen, in denen das Wort steht (für den Hinweis an der Vokabel)
  S.groupsOf = (it, groups) => groups.filter((g) => g.items.some((o) => o.id === it.id || word(o) === word(it)));

  // Synonyme eines Worts: je Gruppe die anderen Wörter, jedes nur einmal. Dasselbe Wort nur in Kana (すべて / 全て) zählt nicht mit.
  S.others = (it, groups) => {
    const same = (o) => word(o) === word(it) || (strip(o.kana) === strip(it.kana) && (!strip(o.kanji) || !strip(it.kanji)));
    const seen = new Set();
    return S.groupsOf(it, groups).map((g) => ({ group: g, items: g.items.filter((o) => !same(o) && !seen.has(word(o)) && seen.add(word(o))) }))
      .filter((x) => x.items.length);
  };

  // Suche: deutsches Stichwort, Lesung (Kana oder Romaji), Schreibung oder Bedeutung
  S.matches = (g, query) => {
    const q = String(query ?? '').trim().toLowerCase();
    if (!q) return true;
    if (S.label(g).toLowerCase().includes(q)) return true;
    const kana = JP.toHira(strip(JP.looksRomaji(q) ? JP.romaji(q) : q));
    return g.items.some((it) => (kana && JP.toHira(strip(it.kana)).includes(kana)) || String(it.kanji || '').includes(q) || String(it.de || '').toLowerCase().includes(q));
  };

  // Reihenfolge: neu Gelerntes zuerst (wie Gleichklang), sonst nach dem deutschen Stichwort
  S.sort = (groups, changedAt, now, fresh = 7 * 864e5) => groups.map((g) => {
    const last = Math.max(0, ...g.items.map((it) => changedAt(it) || 0));
    return Object.assign({}, g, { last, fresh: now - last < fresh });
  }).sort((a, b) => (b.fresh - a.fresh) || (a.fresh ? b.last - a.last : 0) || S.label(a).localeCompare(S.label(b), 'de'));
})(window.App);
