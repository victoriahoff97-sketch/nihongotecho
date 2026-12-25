/* Nihongo Techō – Adventskalender: Inhalte der 24 Türchen + reine Logik (welches Türchen darf auf, Saison, Merker).
   Oberfläche: js/advent.js, Bild: js/advent-art.js */
'use strict';
(function (App) {
  // Jedes Türchen: ein weihnachtlicher/winterlicher Satz, den man wirklich so sagt, dazu ein Wort zum Übernehmen.
  // glyph: Zeichen hinter dem geöffneten Türchen, wenn das Wort keine Kanji hat
  // jp mit Lesung in Klammern wie bei den Ausdrücken: 雪[ゆき]
  const DOORS = [
    { jp: '雪[ゆき]が降[ふ]ってきた！', de: 'Es fängt an zu schneien!', note: '〜てくる: etwas setzt gerade ein. Das ruft man, wenn die ersten Flocken fallen.', word: { kanji: '降る', kana: 'ふる', de: 'fallen (Regen, Schnee)', pos: 'verb' } },
    { jp: 'もうすぐクリスマスだね！', de: 'Bald ist Weihnachten!', note: 'もうすぐ = gleich, bald. Mit 〜だね freut man sich gemeinsam darauf.', glyph: '待', word: { kanji: '', kana: 'もうすぐ', de: 'bald, gleich', pos: 'adverb' } },
    { jp: 'クリスマスツリーを飾[かざ]ろう！', de: 'Lass uns den Weihnachtsbaum schmücken!', note: '〜よう / 〜ろう: „lass uns …“ in der lockeren Form (飾りましょう ist die höfliche).', word: { kanji: '飾る', kana: 'かざる', de: 'schmücken, dekorieren', pos: 'verb' } },
    { jp: '駅前[えきまえ]のイルミネーション、きれいだね。', de: 'Die Lichterdeko am Bahnhof ist schön, oder?', note: 'Im Dezember leuchten in Japan ganze Straßen – イルミネーション ist das Wort für alles, was blinkt und strahlt.', glyph: '光', word: { kanji: '', kana: 'イルミネーション', de: 'die Lichterdeko, Lichterketten', pos: 'noun' } },
    { jp: 'クッキーを焼[や]いたよ。一[ひと]つどうぞ！', de: 'Ich habe Plätzchen gebacken. Nimm dir eins!', note: 'Plätzchen heißen einfach クッキー. どうぞ = bitte schön, greif zu.', word: { kanji: '焼く', kana: 'やく', de: 'backen, braten', pos: 'verb' } },
    { jp: '靴下[くつした]にプレゼントが入[はい]ってた！', de: 'Im Strumpf war ein Geschenk!', note: 'Zum Nikolaus. 入ってた ist die Kurzform von 入っていた – so spricht man im Alltag.', word: { kanji: '靴下', kana: 'くつした', de: 'der Strumpf, die Socke', pos: 'noun' } },
    { jp: '寒[さむ]くなりましたね。', de: 'Es ist kalt geworden, nicht wahr?', note: 'Der Smalltalk-Klassiker im Dezember – passt bei Nachbarn, an der Kasse, im Büro.', word: { kanji: '寒い', kana: 'さむい', de: 'kalt (Wetter)', pos: 'i-adj' } },
    { jp: 'クリスマスマーケットでホットワインを飲[の]もう。', de: 'Lass uns auf dem Weihnachtsmarkt Glühwein trinken.', note: 'Auch in Tokio und Yokohama gibt es Weihnachtsmärkte nach deutschem Vorbild – mit ホットワイン (Glühwein).', glyph: '市', word: { kanji: '', kana: 'クリスマスマーケット', de: 'der Weihnachtsmarkt', pos: 'noun' } },
    { jp: '風邪[かぜ]をひかないでね。', de: 'Erkälte dich nicht!', note: 'Sagt man zum Abschied, wenn es kalt ist. 風邪をひく = sich erkälten.', word: { kanji: '風邪', kana: 'かぜ', de: 'die Erkältung', pos: 'noun' } },
    { jp: 'クリスマスプレゼント、何[なに]がほしい？', de: 'Was wünschst du dir zu Weihnachten?', note: 'ほしい = haben wollen. Höflich: 何がほしいですか。', glyph: '欲', word: { kanji: '', kana: 'ほしい', de: 'haben wollen, sich wünschen', pos: 'i-adj' } },
    { jp: 'ろうそくに火[ひ]をつけよう。', de: 'Lass uns die Kerze anzünden.', note: 'Am Adventskranz. 火をつける = anzünden, 火を消す = auspusten.', glyph: '灯', word: { kanji: '', kana: 'ろうそく', de: 'die Kerze', pos: 'noun' } },
    { jp: '手袋[てぶくろ]とマフラーを忘[わす]れないでね。', de: 'Vergiss Handschuhe und Schal nicht!', note: '〜ないでね = bitte nicht … – fürsorglich, unter Freunden und in der Familie.', word: { kanji: '手袋', kana: 'てぶくろ', de: 'die Handschuhe', pos: 'noun' } },
    { jp: 'プレゼントを包[つつ]むのを手伝[てつだ]って。', de: 'Hilf mir, die Geschenke einzupacken.', note: '〜のを手伝う = bei etwas helfen. In Japan wird im Laden oft wunderschön verpackt.', word: { kanji: '包む', kana: 'つつむ', de: 'einpacken, einwickeln', pos: 'verb' } },
    { jp: '雪[ゆき]だるまを作[つく]ろう！', de: 'Lass uns einen Schneemann bauen!', note: 'Ein japanischer Schneemann hat nur zwei Kugeln – だるま wie die runde Glücksfigur.', word: { kanji: '雪だるま', kana: 'ゆきだるま', de: 'der Schneemann', pos: 'noun' } },
    { jp: 'トナカイの鼻[はな]って、本当[ほんとう]に赤[あか]いの？', de: 'Ist die Nase vom Rentier wirklich rot?', note: 'Rudolph heißt in Japan 赤鼻のトナカイ – „das Rentier mit der roten Nase“. 〜って = Thema in Umgangssprache.', glyph: '鹿', word: { kanji: '', kana: 'トナカイ', de: 'das Rentier', pos: 'noun' } },
    { jp: '忘年会[ぼうねんかい]で飲[の]みすぎた…', de: 'Ich habe auf der Jahresabschlussfeier zu viel getrunken …', note: 'Im Dezember feiert jede Firma und jeder Verein ein 忘年会 – „Jahr-vergessen-Feier“. 〜すぎる = zu viel.', word: { kanji: '忘年会', kana: 'ぼうねんかい', de: 'die Jahresabschlussfeier', pos: 'noun' } },
    { jp: 'クリスマスケーキ、もう予約[よやく]した？', de: 'Hast du die Weihnachtstorte schon bestellt?', note: 'In Japan isst man an Weihnachten Erdbeer-Sahnetorte – und bestellt sie Wochen vorher.', word: { kanji: '予約', kana: 'よやく', de: 'die Reservierung, Vorbestellung', pos: 'noun' } },
    { jp: '今年[ことし]もお世話[せわ]になりました。', de: 'Danke für alles in diesem Jahr.', note: 'Der feste Gruß zum Jahresende – an Lehrer, Kollegen, Freunde.', word: { kanji: '世話', kana: 'せわ', de: 'die Fürsorge, Hilfe', pos: 'noun' } },
    { jp: 'こたつでみかんを食[た]べよう。', de: 'Lass uns unterm Kotatsu Mandarinen essen.', note: 'Das japanische Winterglück: beheizter Tisch mit Decke, dazu eine Schale みかん.', glyph: '暖', word: { kanji: '', kana: 'こたつ', de: 'der Kotatsu (beheizter Tisch)', pos: 'noun' } },
    { jp: '年賀状[ねんがじょう]を書[か]かなきゃ。', de: 'Ich muss noch die Neujahrskarten schreiben.', note: '〜なきゃ = 〜なければならない in Umgangssprache. Neujahrskarten kommen genau am 1. Januar an.', word: { kanji: '年賀状', kana: 'ねんがじょう', de: 'die Neujahrskarte', pos: 'noun' } },
    { jp: '今日[きょう]は冬至[とうじ]だから、ゆず湯[ゆ]に入[はい]ろう。', de: 'Heute ist Wintersonnenwende – lass uns ein Yuzu-Bad nehmen.', note: 'Zur Wintersonnenwende badet man mit Yuzu-Früchten – das soll vor Erkältungen schützen.', word: { kanji: '冬至', kana: 'とうじ', de: 'die Wintersonnenwende', pos: 'noun' } },
    { jp: 'サンタさん、来[く]るかな？', de: 'Ob der Weihnachtsmann wohl kommt?', note: '〜かな: „ob wohl …?“ – eine Frage an sich selbst. In Japan heißt er liebevoll サンタさん.', glyph: '贈', word: { kanji: '', kana: 'サンタクロース', de: 'der Weihnachtsmann', pos: 'noun' } },
    { jp: '明日[あした]はクリスマスイブだね。', de: 'Morgen ist Heiligabend!', note: 'In Japan ist Heiligabend eher ein Abend für Paare – mit Lichterdeko, Dinner und Torte.', glyph: '聖', word: { kanji: '', kana: 'クリスマスイブ', de: 'der Heiligabend', pos: 'noun' } },
    { jp: 'メリークリスマス！素敵[すてき]なクリスマスを。', de: 'Frohe Weihnachten! Hab ein wunderschönes Fest.', note: 'Kurz für 素敵なクリスマスを過ごしてね – „verbring ein wunderschönes Weihnachten“.', word: { kanji: '素敵', kana: 'すてき', de: 'wunderschön, toll', pos: 'na-adj' } },
  ];

  // Wo die Türchen im Bild sitzen (Mitte, im Bild-Maßstab 1600 × 1000) – bunt gemischt, die 24 groß auf dem Fuji
  const SPOTS = {
    1: [560, 120], 2: [1180, 610], 3: [70, 380], 4: [995, 520], 5: [420, 230], 6: [700, 800],
    7: [1500, 470], 8: [880, 110], 9: [250, 905], 10: [1440, 130], 11: [600, 530], 12: [1310, 795],
    13: [300, 420], 14: [470, 655], 15: [1010, 335], 16: [960, 965], 17: [160, 140], 18: [1540, 905],
    19: [800, 660], 20: [1230, 410], 21: [430, 800], 22: [700, 330], 23: [1300, 900], 24: [790, 432],
  };

  const L = {
    DOORS, SPOTS,
    // Saison: 1. Dezember bis 6. Januar (danach bleibt alles still)
    inSeason: (d) => (d.getMonth() === 11) || (d.getMonth() === 0 && d.getDate() <= 6),
    // Türchen n darf ab dem n. Dezember auf; im Januar alle
    canOpen: (n, d) => (d.getMonth() === 0 && d.getDate() <= 6) || (d.getMonth() === 11 && d.getDate() >= n),
    // heutiges Türchen (1–24) oder 0
    today: (d) => (d.getMonth() === 11 && d.getDate() <= 24 ? d.getDate() : 0),
    // Merker pro Gerät: { intro: Jahr der großen Eröffnung, open: [geöffnete Nummern], year }
    parse: (s, year) => {
      let o = null;
      try { o = JSON.parse(s || 'null'); } catch (e) { o = null; }
      if (!o || typeof o !== 'object') o = {};
      // neues Jahr: Türchen wieder zu, Eröffnung neu
      if (o.year !== year) return { year, intro: false, open: [], seen: '', bye: false };
      return { year, intro: !!o.intro, bye: !!o.bye, seen: typeof o.seen === 'string' ? o.seen : '', open: Array.isArray(o.open) ? o.open.filter((n) => Number.isInteger(n) && n >= 1 && n <= 24) : [] };
    },
    // Tag als Text (JJJJ-MM-TT, Ortszeit) – merkt sich, ob der Kalender heute schon offen war
    dayKey: (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`,
    // beim ersten Start des Tages von selbst öffnen: nach dem großen Auftritt, 1.–24. Dezember, heute noch nicht gezeigt
    autoDue: (st, d) => !!st.intro && L.today(d) > 0 && st.seen !== L.dayKey(d),
    // Abschied: vom 25. Dezember bis zum letzten Tag (6. Januar) einmal pro Gerät sagen, wann der Kalender verschwindet
    lastDays: (d) => (d.getMonth() === 11 && d.getDate() >= 25) || (d.getMonth() === 0 && d.getDate() <= 6),
    byeDue: (st, d) => !st.bye && L.lastDays(d),
    // letzter Tag mit Wochentag: „Mittwoch, 6. Januar“
    lastDay: (d) => {
      const x = new Date(d.getFullYear() + (d.getMonth() === 0 ? 0 : 1), 0, 6);
      return `${['Sonntag', 'Montag', 'Dienstag', 'Mittwoch', 'Donnerstag', 'Freitag', 'Samstag'][x.getDay()]}, 6. Januar`;
    },
    opened: (st, n) => (st.open.includes(n) ? st : { ...st, open: [...st.open, n].sort((a, b) => a - b) }),
    // „noch X Tage“-Text für ein verschlossenes Türchen
    waitText: (n, d) => {
      const left = n - d.getDate();
      return d.getMonth() === 11 && left > 0 ? (left === 1 ? `Türchen ${n} geht morgen auf.` : `Türchen ${n} geht in ${left} Tagen auf – am ${n}. Dezember.`) : `Türchen ${n} geht am ${n}. Dezember auf.`;
    },
    // Text ohne Lesungsklammern: 雪[ゆき]が → 雪が ; nur die Lesung: ゆきが
    plain: (jp) => jp.replace(/\[[^\]]*\]/g, ''),
  };
  App.adventLogic = L;
})(window.App = window.App || {});
