/* Nihongo Techō – Japanisch-Werkzeuge: Furigana, Kana, Romaji, Konjugation, Satzgenerator, Sprachausgabe */
'use strict';
(function (App) {
  const { esc } = App;
  const JP = App.jp = {};
  const KANJI = '\\u3400-\\u9fff\\uf900-\\ufaff々〆ヵヶ';
  const reKanji = new RegExp('[' + KANJI + ']');
  const reFuri = new RegExp('\\{([^}]+)\\}\\[([^\\]]+)\\]|([' + KANJI + ']+)\\[([^\\]]+)\\]', 'g');
  JP.hasKanji = (s) => reKanji.test(s || '');

  // ---------- Furigana-Notation ----------
  // ---------- Furigana je Kanji (nur Anzeige) ----------
  // 会議 + かいぎ → [[会,かい],[議,ぎ]]: die Lesung bleibt Zeichen für Zeichen dieselbe, sie wird nur auf die Kanji
  // verteilt. Aufgeteilt wird nur, wenn GENAU EINE Verteilung zu den Lesungen aus packs/kanji-index.js passt
  // (On/Kun, mit Trübung か→が und Verdopplung がく→がっ); sonst (今日 きょう, unbekannte Zeichen) null = wie bisher.
  const DAK = { か: 'が', き: 'ぎ', く: 'ぐ', け: 'げ', こ: 'ご', さ: 'ざ', し: 'じ', す: 'ず', せ: 'ぜ', そ: 'ぞ', た: 'だ', ち: 'ぢ', つ: 'づ', て: 'で', と: 'ど', は: 'ば', ひ: 'び', ふ: 'ぶ', へ: 'べ', ほ: 'ぼ' };
  const HAN = { は: 'ぱ', ひ: 'ぴ', ふ: 'ぷ', へ: 'ぺ', ほ: 'ぽ' };
  // Sonderlesungen, die nur zufällig zu Einzel-Lesungen passen: Furigana bleibt über dem ganzen Wort
  const WHOLE = new Set(['一人', '二人', '上手', '下手', '一日', '二日', '大人', '今日', '明日', '昨日', '今朝', '今年', '日本']);
  // Übliche Aufteilung bei Wörtern, deren Lesung sich im Wort verkürzt (裸足 はだ|し: はだか → はだ, あし → し) –
  // passt nicht zu den Einzel-Lesungen, ist aber eindeutig. Nur die Position ändert sich, nie die Lesung.
  const FIXED = {
    '裸足|はだし': ['はだ', 'し'], '切手|きって': ['き', 'って'], '切符|きっぷ': ['きっ', 'ぷ'], '字引|じびき': ['じ', 'びき'],
    '醤油|しょうゆ': ['しょう', 'ゆ'], '石鹸|せっけん': ['せっ', 'けん'], '一日|いちにち': ['いち', 'にち'], '景色|けしき': ['け', 'しき'],
    '布団|ふとん': ['ふ', 'とん'], '息子|むすこ': ['むす', 'こ'], '胡椒|こしょう': ['こ', 'しょう'], '小包|こづつみ': ['こ', 'づつみ'],
    '今日|こんにち': ['こん', 'にち'], '芝生|しばふ': ['しば', 'ふ'], '贅沢|ぜいたく': ['ぜい', 'たく'], '本当|ほんと': ['ほん', 'と'],
    '迷子|まいご': ['まい', 'ご'], '真似|まね': ['ま', 'ね'], '文字|もじ': ['も', 'じ'], '物語|ものがたり': ['もの', 'がたり'],
  };
  const fixedSplit = (chars, rd, hira) => {
    const f = FIXED[chars.join('') + '|' + hira];
    if (!f || f.length !== chars.length || f.join('') !== hira) return null;
    let pos = 0;
    return chars.map((c, i) => { const r = rd.slice(pos, pos + f[i].length); pos += f[i].length; return [c, r]; });
  };
  const readsOf = (ch, idx) => {
    const e = idx && idx[ch];
    if (!e) return [];
    const out = new Set();
    for (const r of String(e[0] || '').split(',')) if (r) out.add(JP.toHira(r));
    // Kun: Stamm (か.く → か) und – für Zusammensetzungen ohne Okurigana wie 葉書 はがき – auch die ganze Lesung (が.き → がき)
    for (const r of String(e[1] || '').split(',')) {
      const k = r.replace(/-/g, '');
      const s = k.split('.')[0]; if (s) out.add(s);
      if (k.includes('.')) out.add(k.replace('.', ''));
    }
    return [...out];
  };
  const variants = (r, notFirst, notLast) => {
    const out = new Set([r]);
    if (notFirst) { if (DAK[r[0]]) out.add(DAK[r[0]] + r.slice(1)); if (HAN[r[0]]) out.add(HAN[r[0]] + r.slice(1)); }
    for (const v of [...out]) {
      if (notLast && v.length > 1 && 'つくちきふ'.includes(v[v.length - 1])) out.add(v.slice(0, -1) + 'っ');
      // ぢ/づ werden meist じ/ず geschrieben
      if (v.includes('ぢ') || v.includes('づ')) out.add(v.replace(/ぢ/g, 'じ').replace(/づ/g, 'ず'));
    }
    return [...out];
  };
  JP.splitReading = (base, reading, idx = (typeof window !== 'undefined' ? window.KANJI_INDEX : null)) => {
    const chars = [...String(base || '')], rd = String(reading || '');
    if (chars.length < 2 || !idx || !rd || !chars.every((c) => reKanji.test(c))) return null;
    const hira = JP.toHira(rd);
    if (hira.length !== rd.length) return null;
    const fixed = fixedSplit(chars, rd, hira);
    if (fixed) return fixed;
    if (WHOLE.has(base)) return null;
    const cands = chars.map((c, i) => {
      const src = c === '々' && i > 0 ? chars[i - 1] : c;
      const list = readsOf(src, idx).flatMap((r) => variants(r, i > 0 || c === '々', i < chars.length - 1));
      return [...new Set(list)];
    });
    if (cands.some((l) => !l.length)) return null;
    const found = [];
    const walk = (i, pos, acc) => {
      if (found.length > 1) return;
      if (i === chars.length) { if (pos === hira.length) found.push(acc); return; }
      for (const r of cands[i]) if (hira.startsWith(r, pos)) walk(i + 1, pos + r.length, [...acc, [chars[i], rd.slice(pos, pos + r.length)]]);
    };
    walk(0, 0, []);
    return found.length === 1 ? found[0] : null;
  };
  // Eine Furigana-Gruppe als HTML: je Kanji eigene Lesung, wenn eindeutig, sonst wie bisher über der ganzen Gruppe
  JP.rubyGroup = (base, reading) => {
    const parts = JP.splitReading(base, reading);
    return parts ? parts.map(([b, r]) => `<ruby>${esc(b)}<rt>${esc(r)}</rt></ruby>`).join('')
      : `<ruby>${esc(base)}<rt>${esc(reading)}</rt></ruby>`;
  };

  // 食[た]べる → <ruby>食<rt>た</rt></ruby>べる · skip(Basis) = true lässt die Lesung über dieser Gruppe weg
  JP.ruby = (s, skip) => {
    s = String(s ?? '');
    let out = '', last = 0;
    s.replace(reFuri, (m, g1, r1, k2, r2, idx) => {
      out += esc(s.slice(last, idx));
      out += skip && skip(g1 || k2) ? esc(g1 || k2) : JP.rubyGroup(g1 || k2, r1 || r2);
      last = idx + m.length;
      return m;
    });
    return out + esc(s.slice(last));
  };
  JP.plain = (s) => String(s ?? '').replace(reFuri, (m, g1, r1, k2) => g1 || k2);   // nur Kanji-Schreibung
  JP.kana = (s) => String(s ?? '').replace(reFuri, (m, g1, r1, k2, r2) => r1 || r2); // nur Lesung
  // Für die Vorlese-Stimme: wie JP.kana, aber so geschrieben, dass sie は/へ nicht falsch liest. In reinen Kana fehlen
  // die Wortgrenzen: 彼は (かれは) klang wie 枯れ葉 „kareha“, 母 (はは) wie „wawa“, 部屋に入る wie „heya ni wa iru“.
  // Darum: Partikel は → わ (nach einer Lesung, direkt vor einer Lesung, nach Katakana und さん/くん/ちゃん/さま),
  // und Lesungen mit は/へ → Katakana. Die Länge bleibt gleich (Karaoke).
  const NO_TOPIC = /^は(じめ|じま|たら|っきり|やく|やい|なす|なし|しる|しっ|しり|さみ|っぴ|る)/; // 今日[きょう]はじめて: gehört zum nächsten Wort
  const NAME_END = /([ァ-ヶー]|さん|くん|ちゃん|さま)$/;
  const sayKana = (t, before, next) => t.replace(/は/g, (c, i) => {
    const pre = (before + t.slice(0, i)).slice(-3), rest = t.slice(i);
    if (next && i === t.length - 1 && /[ぁ-んァ-ヶー]$/.test(pre) && !/は$/.test(pre)) return 'わ';
    return NAME_END.test(pre) && !NO_TOPIC.test(rest) ? 'わ' : c;
  });
  const sayRead = (r) => {
    if (r.includes('は')) return JP.toKata(r);
    return /^へ(や|た)/.test(r) ? JP.toKata(r) : r; // へい/へっ/へる bleiben: als ヘイ/ヘっ/ヘる liest sie die Stimme „ei/e“
  };
  JP.sayText = (s) => {
    s = String(s ?? '');
    if (!s.includes('[')) return /^[はへ][ぁ-ゖー]{0,4}$/.test(s) ? JP.toKata(s) : sayKana(s, '', false); // einzelnes Wort: はは, はだ
    let out = '', last = 0;
    s.replace(reFuri, (m, g1, r1, k2, r2, at) => {
      out += sayKana(s.slice(last, at), s.slice(0, last), true);
      out += sayRead(r1 || r2);
      last = at + m.length;
      if (s[last] === 'は' && !NO_TOPIC.test(s.slice(last))) { out += 'わ'; last++; }
      return m;
    });
    return out + sayKana(s.slice(last), s.slice(0, last), false);
  };
  JP.hasNotation = (s) => /\[[^\]]+\]/.test(s || '');

  // Kanji + Kana → Notation (食べる + たべる → 食[た]べる)
  JP.notate = (kanji, kana) => {
    if (!kanji || kanji === kana) return kana || kanji || '';
    if (!kana || !JP.hasKanji(kanji)) return kanji;
    const segs = kanji.match(new RegExp('[' + KANJI + ']+|[^' + KANJI + ']+', 'g'));
    const hk = JP.toHira(kana);
    const pattern = '^' + segs.map((sg) => reKanji.test(sg) ? '(.+?)' : '(' + JP.toHira(sg).replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')').join('') + '$';
    const m = hk.match(new RegExp(pattern));
    if (!m) return `{${kanji}}[${kana}]`;
    let pos = 0;
    return segs.map((sg, i) => {
      const part = kana.slice(pos, pos + m[i + 1].length);
      pos += m[i + 1].length;
      return reKanji.test(sg) ? `${sg}[${part}]` : sg;
    }).join('');
  };
  // な-Adjektive zeigen ihr な in Klammern (きれい(な), 元気(な)), damit man es mitlernt – nur in der Anzeige: gespeichert
  // bleibt die Grundform ohne な, so finden Wörterbuch, Niveau und Akzent das Wort weiter
  JP.naSuffix = (it) => (it && it.type === 'vocab' && it.pos === 'na-adj' && !/な[)）]?$/.test(it.kanji || it.kana || '') ? '<span class="na-suffix">(な)</span>' : '');
  // Anzeige eines Vokabel-Eintrags als Ruby
  JP.wordRuby = (it) => (it.kanji ? JP.ruby(JP.notate(it.kanji, it.kana)) : esc(it.kana || '')) + JP.naSuffix(it);

  // ---------- Kana ----------
  JP.toHira = (s) => String(s ?? '').replace(/[ァ-ヶ]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0x60));
  JP.toKata = (s) => String(s ?? '').replace(/[ぁ-ゖ]/g, (c) => String.fromCharCode(c.charCodeAt(0) + 0x60));
  JP.isKana = (s) => /^[぀-ヿー\s]+$/.test(s || '');

  // ---------- Romaji → Hiragana ----------
  const R = {
    a: 'あ', i: 'い', u: 'う', e: 'え', o: 'お',
    ka: 'か', ki: 'き', ku: 'く', ke: 'け', ko: 'こ', kya: 'きゃ', kyu: 'きゅ', kyo: 'きょ',
    ga: 'が', gi: 'ぎ', gu: 'ぐ', ge: 'げ', go: 'ご', gya: 'ぎゃ', gyu: 'ぎゅ', gyo: 'ぎょ',
    sa: 'さ', si: 'し', shi: 'し', su: 'す', se: 'せ', so: 'そ', sha: 'しゃ', shu: 'しゅ', sho: 'しょ', she: 'しぇ', sya: 'しゃ', syu: 'しゅ', syo: 'しょ',
    za: 'ざ', zi: 'じ', ji: 'じ', zu: 'ず', ze: 'ぜ', zo: 'ぞ', ja: 'じゃ', ju: 'じゅ', jo: 'じょ', je: 'じぇ', jya: 'じゃ', jyu: 'じゅ', jyo: 'じょ', zya: 'じゃ', zyu: 'じゅ', zyo: 'じょ',
    ta: 'た', ti: 'ち', chi: 'ち', tu: 'つ', tsu: 'つ', te: 'て', to: 'と', cha: 'ちゃ', chu: 'ちゅ', cho: 'ちょ', che: 'ちぇ', tya: 'ちゃ', tyu: 'ちゅ', tyo: 'ちょ',
    da: 'だ', di: 'ぢ', du: 'づ', de: 'で', do: 'ど', dya: 'ぢゃ', dyu: 'ぢゅ', dyo: 'ぢょ',
    na: 'な', ni: 'に', nu: 'ぬ', ne: 'ね', no: 'の', nya: 'にゃ', nyu: 'にゅ', nyo: 'にょ',
    ha: 'は', hi: 'ひ', hu: 'ふ', fu: 'ふ', he: 'へ', ho: 'ほ', hya: 'ひゃ', hyu: 'ひゅ', hyo: 'ひょ', fa: 'ふぁ', fi: 'ふぃ', fe: 'ふぇ', fo: 'ふぉ',
    ba: 'ば', bi: 'び', bu: 'ぶ', be: 'べ', bo: 'ぼ', bya: 'びゃ', byu: 'びゅ', byo: 'びょ',
    pa: 'ぱ', pi: 'ぴ', pu: 'ぷ', pe: 'ぺ', po: 'ぽ', pya: 'ぴゃ', pyu: 'ぴゅ', pyo: 'ぴょ',
    ma: 'ま', mi: 'み', mu: 'む', me: 'め', mo: 'も', mya: 'みゃ', myu: 'みゅ', myo: 'みょ',
    ya: 'や', yu: 'ゆ', yo: 'よ',
    ra: 'ら', ri: 'り', ru: 'る', re: 'れ', ro: 'ろ', rya: 'りゃ', ryu: 'りゅ', ryo: 'りょ',
    la: 'ら', li: 'り', lu: 'る', le: 'れ', lo: 'ろ',
    wa: 'わ', wi: 'うぃ', we: 'うぇ', wo: 'を', va: 'ゔぁ', vi: 'ゔぃ', vu: 'ゔ', ve: 'ゔぇ', vo: 'ゔぉ',
    xa: 'ぁ', xi: 'ぃ', xu: 'ぅ', xe: 'ぇ', xo: 'ぉ', xtu: 'っ', xtsu: 'っ', xya: 'ゃ', xyu: 'ゅ', xyo: 'ょ', ltu: 'っ',
    '-': 'ー', '.': '。', ',': '、', '?': '？', '!': '！',
  };
  // final=false: ein einzelnes „n“ am Ende bleibt stehen (man tippt evtl. noch „na“)
  JP.romaji = (input, final = true) => {
    let s = String(input), out = '', i = 0;
    while (i < s.length) {
      const c = s[i];
      const lc = c.toLowerCase();
      if (!/[a-z'\-.,?!]/i.test(c)) { out += c; i++; continue; }
      const upper = c !== lc;
      // Doppelkonsonant → っ
      if (i + 1 < s.length && lc === s[i + 1].toLowerCase() && /[bcdfghjkmpqrstvwxyz]/.test(lc)) { out += upper ? 'ッ' : 'っ'; i++; continue; }
      if (lc === 'n') {
        const nx = (s[i + 1] || '').toLowerCase();
        const N = upper ? 'ン' : 'ん';
        if (!nx) { out += final ? N : c; i++; continue; }
        if (nx === "'") { out += N; i += 2; continue; }
        if (nx === 'n') { out += N; i += /[aeiouy]/i.test(s[i + 2] || '') ? 1 : 2; continue; }
        if (!/[aeiouy]/.test(nx)) { out += N; i++; continue; }
      }
      let hit = null;
      for (let L = 4; L >= 1; L--) {
        const chunk = s.slice(i, i + L).toLowerCase();
        if (R[chunk]) { hit = [chunk, R[chunk]]; break; }
      }
      if (hit) { out += upper ? JP.toKata(hit[1]) : hit[1]; i += hit[0].length; continue; }
      out += c; i++;
    }
    return out;
  };
  JP.looksRomaji = (s) => /^[a-z' \-]+$/i.test(s || '') && /[aeiou]/i.test(s);
  // Romaji → Kana nur, wenn wirklich alles Kana wird (taberu → たべる); deutsche Wörter (Hund → ふんd) liefern ''
  JP.romajiKana = (s) => {
    if (!JP.looksRomaji(s)) return '';
    const k = JP.romaji(String(s).toLowerCase());
    return /^[ぁ-ゖァ-ヺー\s]+$/.test(k) ? k : '';
  };

  // ---------- Normalisierung für Suche / Antwortvergleich ----------
  JP.norm = (s) => JP.toHira(JP.kana(String(s || ''))).replace(/[\s　。、．，,.!！?？「」『』・〜～〰∼~]/g, '').toLowerCase();
  JP.lenient = (s) => JP.norm(s).replace(/は/g, 'わ').replace(/へ/g, 'え').replace(/を/g, 'お').replace(/ー/g, '');

  // ---------- Verbkonjugation ----------
  const U_I = { う: 'い', く: 'き', ぐ: 'ぎ', す: 'し', つ: 'ち', ぬ: 'に', ぶ: 'び', む: 'み', る: 'り' };
  const U_A = { う: 'わ', く: 'か', ぐ: 'が', す: 'さ', つ: 'た', ぬ: 'な', ぶ: 'ば', む: 'ま', る: 'ら' };
  const U_E = { う: 'え', く: 'け', ぐ: 'げ', す: 'せ', つ: 'て', ぬ: 'ね', ぶ: 'べ', む: 'め', る: 'れ' };
  const U_O = { う: 'お', く: 'こ', ぐ: 'ご', す: 'そ', つ: 'と', ぬ: 'の', ぶ: 'ぼ', む: 'も', る: 'ろ' };
  const U_TE = { う: 'って', つ: 'って', る: 'って', む: 'んで', ぶ: 'んで', ぬ: 'んで', く: 'いて', ぐ: 'いで', す: 'して' };
  // liefert {stem, te, nai, ta, pot, vol} für die Kana-Endung
  function base(dict, cls) {
    if (cls === 'irr') {
      if (dict.endsWith('する')) { const p = dict.slice(0, -2); return { stem: p + 'し', te: p + 'して', nai: p + 'しない', ta: p + 'した', pot: p + 'できる', vol: p + 'しよう' }; }
      if (dict.endsWith('くる')) { const p = dict.slice(0, -2); return { stem: p + 'き', te: p + 'きて', nai: p + 'こない', ta: p + 'きた', pot: p + 'こられる', vol: p + 'こよう' }; }
      if (dict.endsWith('来る')) { const p = dict.slice(0, -2); return { stem: p + '来', te: p + '来て', nai: p + '来ない', ta: p + '来た', pot: p + '来られる', vol: p + '来よう' }; }
    }
    if (cls === 'ru') { const p = dict.slice(0, -1); return { stem: p, te: p + 'て', nai: p + 'ない', ta: p + 'た', pot: p + 'られる', vol: p + 'よう' }; }
    const p = dict.slice(0, -1), e = dict.slice(-1);
    let te = p + (U_TE[e] || 'って');
    if (/(行く|いく)$/.test(dict)) te = p + 'って';
    const nai = (dict === 'ある' ? '' : p + (U_A[e] || 'ら')) + 'ない';
    return { stem: p + (U_I[e] || 'り'), te, nai, ta: te.replace(/て$/, 'た').replace(/で$/, 'だ'), pot: p + (U_E[e] || 'れ') + 'る', vol: p + (U_O[e] || 'ろ') + 'う' };
  }
  function verbForm(dict, cls, form) {
    const b = base(dict, cls);
    const naiStem = b.nai.slice(0, -1);
    switch (form) {
      case 'dict': return dict;
      case 'stem': return b.stem;
      case 'masu': return b.stem + 'ます';
      case 'masen': return b.stem + 'ません';
      case 'mashita': return b.stem + 'ました';
      case 'masendeshita': return b.stem + 'ませんでした';
      case 'mashou': return b.stem + 'ましょう';
      case 'masenka': return b.stem + 'ませんか';
      case 'te': return b.te;
      case 'teimasu': return b.te + 'います';
      case 'teimashita': return b.te + 'いました';
      case 'tai': return b.stem + 'たいです';
      case 'taiplain': return b.stem + 'たい';
      case 'nai': return b.nai;
      case 'ta': return b.ta;
      case 'tari': return b.ta + 'り';
      case 'nakatta': return naiStem + 'かった';
      case 'naide': return b.nai + 'で';
      case 'potential': return b.pot;
      case 'volitional': return b.vol;
      default: return dict;
    }
  }
  // Konjugiert Kana und Kanji getrennt und gibt Notation zurück
  JP.conj = (it, form) => {
    const cls = (it.v && it.v.cls) || 'ru';
    const kana = verbForm(it.kana, cls, form);
    if (!it.kanji) return kana;
    let kj;
    if (cls === 'irr' && /来る$/.test(it.kanji)) {
      const kb = verbForm(it.kanji, 'irr', form);
      kj = kb;
    } else kj = verbForm(it.kanji, cls, form);
    return JP.notate(kj, kana);
  };

  // Verben ohne Potentialform: ある, わかる, 要る (brauchen) und was schon „können“ heißt (できる, 〜できる, 見える, 聞こえる).
  // 要る und いる (sein) teilen die Kana – 要る erkennt man am Kanji oder an der u-Verb-Klasse (いる „sein“ ist ein る-Verb: いられる geht).
  const needIru = (it) => it.kana === 'いる' && (/要/.test(it.kanji || '') || (it.v && it.v.cls) === 'u');
  JP.noPotential = (it) => /^(ある|わかる|みえる|きこえる)$|できる$/.test((it && it.kana) || '') || (!!it && needIru(it));

  // ---------- Adjektive ----------
  JP.adj = (it, form) => {
    const isI = it.pos === 'i-adj';
    const conjStr = (s) => {
      if (!isI) {
        const b = s.replace(/な$/, '');
        return { attr: b + 'な', desu: b + 'です', neg: b + 'じゃないです', past: b + 'でした', pastneg: b + 'じゃなかったです', te: b + 'で', plain: b, negp: b + 'じゃない', pastp: b + 'だった', pastnegp: b + 'じゃなかった' }[form] ?? b;
      }
      let st = s.slice(0, -1);
      if (/いい$/.test(s)) st = s.slice(0, -2) + 'よ';
      if (/良い$/.test(s)) st = s.slice(0, -1);
      return { attr: s, desu: s + 'です', neg: st + 'くないです', past: st + 'かったです', pastneg: st + 'くなかったです', te: st + 'くて', plain: s, negp: st + 'くない', pastp: st + 'かった', pastnegp: st + 'くなかった' }[form] ?? s;
    };
    const kana = conjStr(it.kana);
    if (!it.kanji) return kana;
    return JP.notate(conjStr(it.kanji), kana);
  };

  // ---------- Partikel-Muster eines Verbs ----------
  // use: [{ jp:"人[ひと]|に|会[あ]う", de:"jemanden treffen" }] – die Partikeln stehen zwischen |…| und werden hervorgehoben
  JP.useRuby = (s) => String(s ?? '').split('|').map((p, i) => (i % 2 ? `<span class="prt">${App.esc(p)}</span>` : JP.ruby(p))).join('');
  JP.useText = (s) => String(s ?? '').replace(/\|/g, ''); // Notation ohne Markierung (für Sprachausgabe, Suche)

  // Einfache Eingabe im Editor: aus „人に会う“ wird „人[ひと]|に|会[あ]う“.
  // verb: der Vokabel-Eintrag ({ kanji, kana }); lookup(Wort) liefert die Lesung eines bekannten Wortes oder ''.
  // Wer schon |…| gesetzt hat, bekommt seine Eingabe unverändert zurück. Erkannt wird die Partikel direkt vor dem
  // Verb und davor jede, die auf ein Kanji, ein Katakana-Wort oder eine Lesung folgt („人に本を貸す“). Steht ein
  // Nomen in Hiragana vor einer weiteren Partikel, bleibt diese unmarkiert – dann hilft ein | von Hand.
  const USE_TAIL = /(から|まで|より|[をにがとへで])$/;
  const USE_INNER = new RegExp('([' + KANJI + '々ァ-ヶー\\]])([をにがとへで])(?=[^をにがとへで|])', 'g');
  JP.useParse = (text, verb, lookup) => {
    const s = String(text ?? '').replace(/\s+/g, '');
    if (!s || s.includes('|')) return s;
    const v = verb || {};
    const forms = [v.kanji && JP.notate(v.kanji, v.kana), v.kanji, v.kana].filter(Boolean);
    const end = forms.find((f) => s.endsWith(f));
    if (!end) return s; // endet nicht auf dem Verb in Wörterbuchform: so lassen
    let head = s.slice(0, s.length - end.length);
    const tail = head.match(USE_TAIL);
    if (!tail) return s;
    head = head.slice(0, head.length - tail[1].length).replace(USE_INNER, '$1|$2|');
    // Lesungen für Nomen ohne eigene Angabe
    const withFuri = head.split('|').map((part, i) => {
      if (i % 2 || !part || part.includes('[') || !JP.hasKanji(part)) return part;
      const kana = lookup ? lookup(part) : '';
      return kana ? JP.notate(part, kana) : part;
    }).join('|');
    return `${withFuri}|${tail[1]}|${v.kanji ? JP.notate(v.kanji, v.kana) : v.kana}`;
  };

  // ---------- Deutsch: Nomenformen ----------
  const ART = {
    def: { nom: { m: 'der', f: 'die', n: 'das', pl: 'die' }, akk: { m: 'den', f: 'die', n: 'das', pl: 'die' }, dat: { m: 'dem', f: 'der', n: 'dem', pl: 'den' } },
    indef: { nom: { m: 'ein', f: 'eine', n: 'ein', pl: '' }, akk: { m: 'einen', f: 'eine', n: 'ein', pl: '' } },
  };
  JP.nounDe = (it) => {
    if (it.n && it.n.w) return it.n;
    const m = String(it.de || '').split(/[,;(]/)[0].trim().match(/^(der|die|das)\s+(.+)$/i);
    if (m) return { w: m[2], g: { der: 'm', die: 'f', das: 'n' }[m[1].toLowerCase()] };
    return { w: String(it.de || '').split(/[,;(]/)[0].trim(), g: '0' };
  };
  JP.deNoun = (it, form) => {
    const n = JP.nounDe(it);
    const g = n.g || '0';
    // schwache Maskulina (n.weak: Student, Präsident …) enden außer im Nominativ auf -en: „den Studenten“
    const w = n.weak && g === 'm' && ['akk', 'akki', 'dat'].includes(form) ? n.w + 'en' : n.w;
    const home = (it.tags || []).includes('zuhause') || w === 'Hause';
    const land = (it.cat || []).includes('land');
    const bare = g === '0';
    switch (form) {
      case 'w': return w;
      case 'def': return bare ? w : `${ART.def.nom[g]} ${w}`;
      case 'indef': return bare || n.mass || g === 'pl' ? w : `${ART.indef.nom[g]} ${w}`;
      case 'akk': return bare || n.mass ? w : `${ART.def.akk[g]} ${w}`;
      case 'akki': return bare || n.mass || g === 'pl' ? w : `${ART.indef.akk[g]} ${w}`;
      case 'dat': return bare ? w : `${ART.def.dat[g]} ${w}`;
      case 'rel': return bare ? 'das' : ART.def.akk[g]; // Relativpronomen im Akkusativ: „der Tee, den ich …“
      case 'dies': return bare ? w : `${{ m: 'dieser', f: 'diese', n: 'dieses', pl: 'diese' }[g]} ${w}`; // この〜
      // Pronomen für の (= „einer/der …e“): „Gibt es auch einen, der billig ist?“
      case 'einen': return { m: 'einen', f: 'eine', n: 'eins' }[g] || 'eins';
      case 'der': return { m: 'der', f: 'die', n: 'das' }[g] || 'das'; // Relativpronomen im Nominativ
      case 'welch': return bare ? `welches ${w}` : `${{ m: 'welcher', f: 'welche', n: 'welches', pl: 'welche' }[g]} ${w}`;
      case 'zu':
        if (n.zu) return n.zu; // eigene Richtungsangabe: „in die Stadt“, „ans Meer“
        if (home) return 'nach Hause';
        if (land || bare) return `nach ${w}`;
        return g === 'f' ? `zur ${w}` : g === 'pl' ? `zu den ${w}` : `zum ${w}`;
      case 'in':
        if (n.in) return n.in; // eigene Ortsangabe: „an der Bushaltestelle“, „beim Friseur“
        if (home) return 'zu Hause';
        if (land || bare) return `in ${w}`;
        return g === 'f' ? `in der ${w}` : g === 'pl' ? `in den ${w}` : `im ${w}`;
      default: return w;
    }
  };

  // ---------- Satzgenerator ----------
  // pool: Vokabeln, die bis zum gewählten Niveau erlaubt sind
  const posOk = (it, pos) => pos === 'adj' ? (it.pos === 'i-adj' || it.pos === 'na-adj') : it.pos === pos;
  // Deutsch eines Adjektivs für „… ist {A}“: Nomen mit Artikel taugen nicht (ばか „der Dummkopf; dumm“ → „dumm“)
  const NOUNISH = /^(der|die|das|den|dem|ein|eine|einen)\s/i;
  JP.adjDe = (it) => {
    const a = it.a && String(it.a.de || '').trim();
    if (a && !NOUNISH.test(a)) return a;
    const alt = String(it.de || '').split(/[,;]/).map((s) => s.replace(/\(.*?\)/g, '').trim()).find((s) => s && !NOUNISH.test(s));
    return alt || '';
  };
  const usable = (it, pos) => {
    if (!it.kana) return false;
    if (pos === 'verb') return it.v && it.v.cls && it.v.inf;
    if (pos === 'adj' || pos === 'i-adj' || pos === 'na-adj') return !!(it.a && JP.adjDe(it));
    if (pos === 'time') return it.t && it.t.adv;
    if (pos === 'noun') return !!JP.nounDe(it).w;
    return true;
  };
  JP.candidates = (slot, chosen, pool) => {
    return pool.filter((it) => {
      if (!posOk(it, slot.pos) || !usable(it, slot.pos)) return false;
      if (Object.values(chosen).some((c) => c.id === it.id)) return false;
      if (slot.not && slot.not.includes(it.id)) return false;
      if (slot.ids && !slot.ids.includes(it.id)) return false;
      if (slot.pos === 'noun' && JP.nounDe(it).g === 'pl') return false; // Plural bricht „X ist …“-Muster
      if (slot.tag && !(it.tags || []).includes(slot.tag)) return false;
      const cats = it.cat || [];
      if (slot.cat && slot.cat.length && !slot.cat.some((c) => cats.includes(c))) return false;
      if (slot.objOf) { const v = chosen[slot.objOf]; if (!v || !v.v || !v.v.obj || !v.v.obj.some((c) => cats.includes(c))) return false; }
      if (slot.subjOf) { const a = chosen[slot.subjOf]; if (!a || !a.a || !a.a.subj || !a.a.subj.some((c) => cats.includes(c))) return false; }
      // opp: Gegenteil des Adjektivs in einer anderen Lücke (高い → 安い)
      if (slot.opp) { const a = chosen[slot.opp]; if (!a || !(JP.OPPOSITE[a.id] || []).includes(it.id)) return false; }
      // fits: das Adjektiv muss zum Nomen in einer anderen Lücke passen
      if (slot.fits) { const n = chosen[slot.fits]; if (!n || !it.a || !(it.a.subj || []).some((c) => (n.cat || []).includes(c))) return false; }
      return true;
    });
  };
  // Gegensatzpaare für Muster wie „Das ist teuer – gibt es auch ein billiges?“
  JP.OPPOSITE = {};
  [['v-g2-takai', 'v-g5-yasui'], ['v-g5-ookii', 'v-g5-chiisai'], ['v-g5-atarashii', 'v-g5-furui'], ['p-farbe-5', 'p-farbe-6'],
    ['v-g5-nigiyaka', 'v-g5-shizuka'], ['v-g5-muzukashii', 'v-g5-yasashii'], ['v-g5-omoshiroi', 'v-g5-tsumaranai'], ['v-g7-nagai', 'v-g7-mijikai']]
    .forEach(([a, b]) => { (JP.OPPOSITE[a] = JP.OPPOSITE[a] || []).push(b); (JP.OPPOSITE[b] = JP.OPPOSITE[b] || []).push(a); });
  const DEPENDS = (s) => (s.opp || s.fits ? 2 : 0) + (s.objOf || s.subjOf ? 1 : 0);
  // prefer(it): passt so ein Wort in eine Lücke, kommt nur eines davon hinein (Lernschlange vor Füllwörtern)
  JP.fill = (pattern, pool, prefer) => { for (let t = 0; t < 12; t++) { const r = fillOnce(pattern, pool, prefer); if (r) return r; } return null; };
  const fillOnce = (pattern, pool, prefer) => {
    const slots = pattern.slots || {};
    const names = Object.keys(slots).sort((a, b) => DEPENDS(slots[a]) - DEPENDS(slots[b]));
    const chosen = {};
    for (const n of names) {
      const slot = pattern.not ? Object.assign({}, slots[n], { not: (slots[n].not || []).concat(pattern.not) }) : slots[n];
      const c = JP.candidates(slot, chosen, pool);
      if (!c.length) return null;
      const first = prefer ? c.filter(prefer) : [];
      chosen[n] = App.pick(first.length ? first : c);
    }
    const jpForm = (name, form) => {
      const it = chosen[name];
      if (!it) return '';
      if (it.pos === 'verb') return JP.conj(it, form || 'dict');
      if (it.pos === 'i-adj' || it.pos === 'na-adj') return JP.adj(it, form || 'plain');
      return it.kanji ? JP.notate(it.kanji, it.kana) : it.kana;
    };
    let seps = [];
    const deForm = (name, form) => {
      const it = chosen[name];
      if (!it) return '';
      if (it.pos === 'verb') {
        const v = it.v;
        if (form === 'ich') { if (v.sep) seps.push(v.sep); return v.ich; }
        if (form === 'zu') { // zu-Infinitiv: „aufzustehen“, „spazieren zu gehen“, „da zu sein“
          const w = v.inf.split(' '); let last = w.pop();
          const sp = (v.sep || '').split(' ').pop(); // „eine Stelle an“ → „an“
          last = (sp && last.length > sp.length && last.startsWith(sp)) ? sp + 'zu' + last.slice(sp.length) : 'zu ' + last;
          return w.concat(last).join(' ').replace(/^sich /, 'mich '); // Sätze stehen in der ich-Form
        }
        return v[form] || v.inf;
      }
      if (it.pos === 'i-adj' || it.pos === 'na-adj') return JP.adjDe(it);
      if (it.pos === 'time') return form === 'w' ? JP.nounDe(it).w : it.t.adv;
      // großgeschriebene Form ({N:Einen}) = Satzanfang in Anführungszeichen
      if (form && /^[A-Z]/.test(form)) { const s = JP.deNoun(it, form.toLowerCase()); return s.charAt(0).toUpperCase() + s.slice(1); }
      return JP.deNoun(it, form || 'w');
    };
    const jp = pattern.jp.replace(/\{([A-Z])(?::(\w+))?\}/g, (m, n, f) => jpForm(n, f));
    let de = pattern.de.replace(/\{([A-Z])(?::(\w+))?\}/g, (m, n, f) => deForm(n, f));
    if (seps.length) de = de.replace(/([.?!])?\s*$/, (m, p) => ' ' + seps.join(' ') + (p || ''));
    de = de.replace(/\s+/g, ' ').replace(/\s([.,?!])/g, '$1').trim();
    de = de.charAt(0).toUpperCase() + de.slice(1);
    // auch ein zweiter Satz beginnt groß („… ist aus China. Die Kamera …“); „z. B.“ bleibt unberührt
    de = de.replace(/([a-zäöüß]{2,}[.!?] )([a-zäöü])/g, (m, a, b) => a + b.toUpperCase());
    return { jp, de, words: Object.values(chosen) };
  };

  // ---------- Sprachausgabe ----------
  // Welche Stimme: voice-logic.js (natürliche zuerst, z. B. Nanami in Edge, „Google 日本語“ in Chrome); eigene Wahl pro Gerät
  const allVoices = () => (window.speechSynthesis && speechSynthesis.getVoices()) || [];
  JP.voices = () => App.voiceLogic.rank(allVoices());
  JP.voice = () => App.voiceLogic.pick(allVoices(), App.lsGet && App.lsGet('ttsVoice'));
  JP.setVoice = (uri) => App.lsSet('ttsVoice', uri || '');
  // Chrome liefert die Stimmen erst nach dem Start: offene Einstellungen bekommen die Auswahl nachgereicht
  let voiceSig = '';
  const voicesChanged = () => {
    const sig = JP.voices().map((v) => v.voiceURI).join('|');
    if (sig === voiceSig) return;
    voiceSig = sig;
    if (document.querySelector('[data-voice]')) App.render(true);
  };
  if (window.speechSynthesis) { voiceSig = JP.voices().map((v) => v.voiceURI).join('|'); speechSynthesis.onvoiceschanged = voicesChanged; }
  JP.canSpeak = () => !!window.speechSynthesis;
  // Vertonte Beispielsätze (VOICEVOX, js/sentence-audio.js): { url, enc } oder null
  JP.sentenceAudio = (text) => {
    const L = App.sentenceAudioLogic;
    const id = L && window.SENTENCE_AUDIO && L.lookup(window.SENTENCE_AUDIO, text);
    return id ? { url: L.url(id), enc: !!window.SENTENCE_AUDIO_ENC } : null;
  };
  // schon laden, wenn der Satz erscheint – dann startet „Vorlesen“ ohne Wartezeit
  JP.preloadSentence = (text) => {
    const a = App.voiceAudio && JP.sentenceAudio(text);
    if (a) setTimeout(() => App.voiceAudio.preload(a.url, a.enc), 0);
  };
  // opts: { rate: Tempo-Faktor (0.7 = langsam), onEnd: wenn fertig gesprochen, onSource: was gerade spielt (Karaoke) }
  JP.speak = (text, opts = {}) => {
    const audio = App.voiceAudio && JP.sentenceAudio(text);
    if (audio) return App.voiceAudio.play(audio.url, { enc: audio.enc, rate: opts.rate || 1, onEnd: opts.onEnd, onSource: opts.onSource, onFail: () => speakTts(text, opts) });
    speakTts(text, opts);
  };
  const speakTts = (text, opts = {}) => {
    if (!window.speechSynthesis) return App.toast('Sprachausgabe wird von diesem Browser nicht unterstützt');
    if (App.voiceAudio) App.voiceAudio.stop();
    speechSynthesis.cancel();
    // Wo eine Lesung notiert ist, wird sie gesprochen – sonst rät die Stimme (開[あ]く würde „hiraku“)
    const u = new SpeechSynthesisUtterance(JP.sayText(text));
    u.lang = 'ja-JP';
    const voice = JP.voice();
    if (voice) u.voice = voice;
    u.rate = ((App.store.settings && App.store.settings.ttsRate) || 0.9) * (opts.rate || 1);
    if (opts.onEnd) u.onend = opts.onEnd;
    if (opts.onSource) opts.onSource({ kind: 'tts', u, rate: u.rate }); // fürs Karaoke: onstart/onboundary
    speechSynthesis.speak(u);
    if (!voice) setTimeout(() => { if (!JP.voice()) App.toast('Tipp: Installiere in Windows eine japanische Stimme (Einstellungen › Zeit & Sprache › Sprache).'); }, 400);
  };

  // ---------- Mini-Markdown für Erklärungen ----------
  JP.md = (src) => {
    const lines = String(src || '').split(/\n/);
    let html = '', list = null, para = [];
    const inline = (s) => JP.ruby(s)
      .replace(/\*\*(.+?)\*\*/g, '<b>$1</b>')
      .replace(/(^|[^*])\*(?!\s)(.+?)\*/g, '$1<i>$2</i>')
      .replace(/`(.+?)`/g, '<code>$1</code>');
    const flushP = () => { if (para.length) { html += `<p>${inline(para.join(' '))}</p>`; para = []; } };
    const flushL = () => { if (list) { html += `<${list.t}>${list.items.map((x) => `<li>${inline(x)}</li>`).join('')}</${list.t}>`; list = null; } };
    for (const raw of lines) {
      const l = raw.trim();
      if (!l) { flushP(); flushL(); continue; }
      let m;
      if ((m = l.match(/^#{1,4}\s+(.+)/))) { flushP(); flushL(); html += `<h3>${inline(m[1])}</h3>`; continue; }
      if ((m = l.match(/^[-•*]\s+(.+)/))) { flushP(); if (!list || list.t !== 'ul') { flushL(); list = { t: 'ul', items: [] }; } list.items.push(m[1]); continue; }
      if ((m = l.match(/^\d+[.)]\s+(.+)/))) { flushP(); if (!list || list.t !== 'ol') { flushL(); list = { t: 'ol', items: [] }; } list.items.push(m[1]); continue; }
      flushL(); para.push(l);
    }
    flushP(); flushL();
    return html;
  };
})(window.App);
