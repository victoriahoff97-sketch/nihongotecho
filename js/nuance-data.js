/* Nihongo Techō – Der feine Unterschied: Wörter, die auf Deutsch gleich heißen, aber nicht dasselbe sind.
   Von Hand geschrieben. Logik: js/nuance-logic.js · Anzeige und Übung „Was passt?“: js/nuances.js
   t: deutsches Stichwort · n: Zusatz (freiwillig)
   w: Wörter { jp: Schreibung[Lesung], alt: andere Schreibungen, d: Kernidee in einem Satz }
   s: austauschbar? 2 = meist · 1 = nur manchmal · 0 = nicht. Eine Zahl für alle Paare oder { '0-1': 1, … }
   q: Fragen { jp: Satz mit ＿, de, i: [Wort a, Wort b] (sonst 0 und 1), p: [Form a, Form b] (sonst die Grundform),
      ok: 0 = nur a · 1 = nur b · 2 = beides geht, why: Begründung }
   Nur eindeutige Sätze: Das falsche Wort muss wirklich ausscheiden, nicht bloß seltener sein. */
'use strict';
(function (App) {
  App.NUANCES = [
    { id: 'neben', t: 'neben', s: { '0-1': 1, '0-2': 1, '1-2': 1, '0-3': 0, '1-3': 0, '2-3': 0 },
      w: [
        { jp: '横[よこ]', alt: ['よこ'], d: 'seitlich davon, links oder rechts, egal was es ist; auch „quer, Breite“' },
        { jp: '隣[となり]', alt: ['となり'], d: 'direkt daneben und von gleicher Art: Haus und Haus, Person und Person' },
        { jp: 'そば', alt: ['側[そば]', '傍[そば]'], d: 'in der Nähe, die Richtung ist egal' },
        { jp: '側[がわ]', alt: ['がわ'], d: 'eine von mehreren Seiten: 右側[みぎがわ], 窓側[まどがわ]. Heißt nie „neben“' },
      ],
      q: [
        { jp: 'ドアの＿に傘[かさ]があります。', de: 'Neben der Tür steht ein Schirm.', ok: 0, why: 'Tür und Schirm sind nicht von gleicher Art. 隣[となり] klingt hier unnatürlich.' },
        { jp: '銀行[ぎんこう]の＿に本屋[ほんや]があります。', de: 'Neben der Bank ist eine Buchhandlung.', ok: 2, why: 'Zwei Gebäude nebeneinander sind von gleicher Art, deshalb passt auch 隣[となり].' },
        { jp: 'フランスはドイツの＿の国[くに]です。', de: 'Frankreich ist ein Nachbarland von Deutschland.', ok: 1, why: 'Nachbarland, Nachbarhaus, Nachbar: dafür nimmt man 隣[となり].' },
        { jp: 'この紙[かみ]は＿が二十[にじゅっ]センチです。', de: 'Dieses Blatt ist 20 Zentimeter breit.', ok: 0, why: 'Nur 横[よこ] heißt auch „Breite“.' },
        { jp: '窓[まど]＿の席[せき]に座[すわ]りたいです。', de: 'Ich möchte auf der Fensterseite sitzen.', i: [3, 1], ok: 0, why: '側[がわ] hängt an einem Wort und nennt eine Seite: Fensterseite, nicht Gangseite.' },
        { jp: '海[うみ]の＿に住[す]みたいです。', de: 'Ich möchte in der Nähe des Meeres wohnen.', i: [2, 1], ok: 0, why: 'Gemeint ist die Nähe. 隣[となり] bräuchte zwei Dinge von gleicher Art.' },
      ] },
    { id: 'wissen', t: 'wissen', s: 1,
      w: [
        { jp: '知[し]る', alt: ['しる'], d: 'eine Information haben, jemanden kennen (知[し]っています), mit を' },
        { jp: '分[わ]かる', alt: ['わかる'], d: 'verstehen, etwas herausbekommen, mit が' },
      ],
      q: [
        { jp: '先生[せんせい]の説明[せつめい]がよく＿。', de: 'Ich habe die Erklärung des Lehrers gut verstanden.', p: ['知[し]りました', '分[わ]かりました'], ok: 1, why: 'Verstehen ist 分[わ]かる. Auch die Partikel が passt nur dazu.' },
        { jp: '山田[やまだ]さんを＿か。', de: 'Kennst du Yamada-san?', p: ['知[し]っています', '分[わ]かります'], ok: 0, why: 'Jemanden kennen ist immer 知[し]っている.' },
        { jp: '山田[やまだ]さんが来[く]るかどうか、＿。', de: 'Ich weiß nicht, ob Yamada-san kommt.', p: ['知[し]りません', '分[わ]かりません'], ok: 2, why: 'Beides geht. 分[わ]かりません heißt „kann ich nicht sagen“, 知[し]りません klingt schnell nach „geht mich nichts an“.' },
        { jp: 'この言葉[ことば]の意味[いみ]が＿。', de: 'Ich verstehe die Bedeutung dieses Wortes.', p: ['知[し]っています', '分[わ]かります'], ok: 1, why: 'Mit が steht 分[わ]かる. Mit を ginge auch 意味[いみ]を知[し]っています.' },
      ] },
    { id: 'freude', t: 'froh · lustig', s: { '0-1': 0, '0-2': 1, '1-2': 0 },
      w: [
        { jp: '楽[たの]しい', alt: ['たのしい'], d: 'macht Spaß, während man es erlebt' },
        { jp: '嬉[うれ]しい', alt: ['うれしい'], d: 'Freude über etwas, das passiert ist' },
        { jp: '面白[おもしろ]い', alt: ['おもしろい'], d: 'interessant oder witzig: beschreibt die Sache selbst' },
      ],
      q: [
        { jp: 'プレゼントをもらって、とても＿です。', de: 'Ich habe ein Geschenk bekommen und freue mich sehr.', i: [1, 0], ok: 0, why: 'Ein Ereignis macht dich froh: 嬉[うれ]しい.' },
        { jp: 'このゲームは＿です。', de: 'Dieses Spiel ist toll.', i: [0, 2], ok: 2, why: '楽[たの]しい: es zu spielen macht Spaß. 面白[おもしろ]い: das Spiel selbst ist gut gemacht.' },
        { jp: '昨日[きのう]のパーティーは＿。', de: 'Die Party gestern hat Spaß gemacht.', p: ['楽[たの]しかったです', '嬉[うれ]しかったです'], ok: 0, why: 'Der Spaß während der Party ist 楽[たの]しい.' },
        { jp: '会[あ]えて＿です。', de: 'Ich freue mich, dich zu sehen.', i: [1, 2], ok: 0, why: '面白[おもしろ]い hieße „interessant“ oder „witzig“.' },
        { jp: 'この本[ほん]は＿です。', de: 'Dieses Buch ist interessant.', i: [2, 1], ok: 0, why: '嬉[うれ]しい ist dein Gefühl, keine Eigenschaft eines Buches.' },
      ] },
    { id: 'heiss', t: 'heiß', s: 0,
      w: [
        { jp: '暑[あつ]い', d: 'Wetter und Räume: mir ist heiß' },
        { jp: '熱[あつ]い', d: 'Dinge, die man anfassen kann: Tee, Badewasser' },
      ],
      q: [
        { jp: 'このお茶[ちゃ]は＿です。', de: 'Dieser Tee ist heiß.', ok: 1, why: 'Den Tee kann man anfassen und trinken: 熱[あつ]い.' },
        { jp: '日本[にほん]の夏[なつ]は＿です。', de: 'Der Sommer in Japan ist heiß.', ok: 0, why: 'Wetter und Jahreszeiten: 暑[あつ]い.' },
        { jp: 'お風呂[ふろ]のお湯[ゆ]が＿です。', de: 'Das Badewasser ist heiß.', ok: 1, why: 'Wasser kann man anfassen: 熱[あつ]い.' },
        { jp: 'この部屋[へや]は＿ですね。', de: 'In diesem Zimmer ist es heiß, oder?', ok: 0, why: 'Hier geht es um die Luft im Raum: 暑[あつ]い.' },
      ] },
    { id: 'kalt', t: 'kalt', s: 0,
      w: [
        { jp: '寒[さむ]い', alt: ['さむい'], d: 'Wetter und Räume: man friert' },
        { jp: '冷[つめ]たい', alt: ['つめたい'], d: 'was sich beim Berühren kalt anfühlt: Wasser, Hände, auch Wind' },
        { jp: '涼[すず]しい', alt: ['すずしい'], d: 'angenehm kühl' },
      ],
      q: [
        { jp: '＿水[みず]を飲[の]みました。', de: 'Ich habe kaltes Wasser getrunken.', ok: 1, why: 'Wasser kann man anfassen: 冷[つめ]たい.' },
        { jp: 'ドイツの冬[ふゆ]は＿です。', de: 'Der Winter in Deutschland ist kalt.', ok: 0, why: 'Wetter und Jahreszeiten: 寒[さむ]い.' },
        { jp: '夏[なつ]の朝[あさ]は＿、気持[きも]ちがいいです。', de: 'Sommermorgen sind kühl und angenehm.', i: [2, 0], p: ['涼[すず]しくて', '寒[さむ]くて'], ok: 0, why: 'Angenehm kühl ist 涼[すず]しい. Bei 寒[さむ]い friert man.' },
        { jp: '山田[やまだ]さんの手[て]は＿です。', de: 'Yamada-sans Hände sind kalt.', i: [1, 2], ok: 0, why: 'Hände fasst man an: 冷[つめ]たい.' },
      ] },
    { id: 'dick', t: 'dick', s: 0, n: 'Bei Menschen sagt man 太[ふと]っている.',
      w: [
        { jp: '厚[あつ]い', d: 'flache Dinge: Buch, Mantel, Wand' },
        { jp: '太[ふと]い', alt: ['ふとい'], d: 'lange, runde Dinge: Stift, Arm, Linie' },
      ],
      q: [
        { jp: '冬[ふゆ]は＿コートを着[き]ます。', de: 'Im Winter trage ich einen dicken Mantel.', ok: 0, why: 'Stoff ist flach: 厚[あつ]い.' },
        { jp: '＿ペンで書[か]いてください。', de: 'Bitte schreib mit einem dicken Stift.', ok: 1, why: 'Ein Stift ist lang und rund: 太[ふと]い.' },
        { jp: 'この家[いえ]の壁[かべ]は＿です。', de: 'Die Wände dieses Hauses sind dick.', ok: 0, why: 'Eine Wand ist eine Fläche: 厚[あつ]い.' },
        { jp: '父[ちち]は腕[うで]が＿です。', de: 'Mein Vater hat kräftige Arme.', ok: 1, why: 'Arme sind lang und rund: 太[ふと]い.' },
      ] },
    { id: 'duenn', t: 'dünn', s: 0,
      w: [
        { jp: '薄[うす]い', alt: ['うすい'], d: 'flache Dinge; auch blasse Farbe und schwacher Geschmack' },
        { jp: '細[ほそ]い', alt: ['ほそい'], d: 'lange, schmale Dinge: Finger, Faden, Weg' },
      ],
      q: [
        { jp: 'この紙[かみ]は＿です。', de: 'Dieses Papier ist dünn.', ok: 0, why: 'Papier ist flach: 薄[うす]い.' },
        { jp: '妹[いもうと]は指[ゆび]が＿です。', de: 'Meine kleine Schwester hat schlanke Finger.', ok: 1, why: 'Finger sind lang und schmal: 細[ほそ]い.' },
        { jp: 'このコーヒーは味[あじ]が＿です。', de: 'Dieser Kaffee schmeckt dünn.', ok: 0, why: 'Schwacher Geschmack ist 薄[うす]い.' },
        { jp: '＿道[みち]を歩[ある]きました。', de: 'Ich bin einen schmalen Weg entlanggegangen.', ok: 1, why: 'Ein Weg ist lang und schmal: 細[ほそ]い.' },
      ] },
    { id: 'leihen', t: 'leihen', s: 0,
      w: [
        { jp: '貸[か]す', alt: ['かす'], d: 'verleihen: Ich gebe es jemandem' },
        { jp: '借[か]りる', alt: ['かりる'], d: 'sich leihen: Ich bekomme es von jemandem' },
      ],
      q: [
        { jp: '図書館[としょかん]で本[ほん]を＿。', de: 'Ich habe mir in der Bibliothek ein Buch geliehen.', p: ['貸[か]しました', '借[か]りました'], ok: 1, why: 'Das Buch kommt zu dir: 借[か]りる.' },
        { jp: 'すみません、ペンを＿ください。', de: 'Entschuldigung, leih mir bitte einen Stift.', p: ['貸[か]して', '借[か]りて'], ok: 0, why: 'Der andere soll geben: 貸[か]してください.' },
        { jp: 'この傘[かさ]を＿もいいですか。', de: 'Darf ich mir diesen Schirm leihen?', p: ['貸[か]して', '借[か]りて'], ok: 1, why: 'Du willst ihn bekommen: 借[か]りてもいいですか.' },
        { jp: '妹[いもうと]にお金[かね]を＿あげました。', de: 'Ich habe meiner kleinen Schwester Geld geliehen.', p: ['貸[か]して', '借[か]りて'], ok: 0, why: 'Das Geld geht von dir weg: 貸[か]す.' },
      ] },
    { id: 'oeffnen', t: 'öffnen', s: 0, n: 'Genauso: 閉[し]まる / 閉[し]める und 止[と]まる / 止[と]める.',
      w: [
        { jp: '開[あ]く', alt: ['あく'], d: 'geht auf, mit が: Der Ausgangspunkt ist die Tür' },
        { jp: '開[あ]ける', alt: ['あける'], d: 'jemand macht etwas auf, mit を' },
      ],
      q: [
        { jp: 'ドアが＿。', de: 'Die Tür ist aufgegangen.', p: ['開[あ]きました', '開[あ]けました'], ok: 0, why: 'Mit が geht die Tür selbst auf: 開[あ]く.' },
        { jp: '窓[まど]を＿ください。', de: 'Mach bitte das Fenster auf.', p: ['あいて', 'あけて'], ok: 1, why: 'Jemand tut es, mit を: 開[あ]ける.' },
        { jp: 'このかぎでドアが＿。', de: 'Mit diesem Schlüssel geht die Tür auf.', p: ['開[あ]きます', '開[あ]けます'], ok: 0, why: 'ドアが verlangt 開[あ]く.' },
        { jp: '暑[あつ]いから、窓[まど]を＿ましょう。', de: 'Es ist heiß, machen wir das Fenster auf.', p: ['あき', 'あけ'], ok: 1, why: 'Wir tun es, mit を: 開[あ]ける.' },
      ] },
    { id: 'anfangen', t: 'anfangen', s: 0,
      w: [
        { jp: '始[はじ]まる', alt: ['はじまる'], d: 'etwas fängt an, mit が' },
        { jp: '始[はじ]める', alt: ['はじめる'], d: 'jemand fängt etwas an, mit を' },
      ],
      q: [
        { jp: 'もうすぐ映画[えいが]が＿。', de: 'Der Film fängt gleich an.', p: ['始[はじ]まります', '始[はじ]めます'], ok: 0, why: 'Der Film beginnt von selbst, mit が: 始[はじ]まる.' },
        { jp: '日本語[にほんご]の勉強[べんきょう]を＿。', de: 'Ich habe angefangen, Japanisch zu lernen.', p: ['始[はじ]まりました', '始[はじ]めました'], ok: 1, why: 'Du fängst etwas an, mit を: 始[はじ]める.' },
        { jp: '九時[くじ]に授業[じゅぎょう]が＿。', de: 'Um neun Uhr beginnt der Unterricht.', p: ['始[はじ]まります', '始[はじ]めます'], ok: 0, why: '授業[じゅぎょう]が verlangt 始[はじ]まる.' },
        { jp: 'では、会議[かいぎ]を＿ましょう。', de: 'Dann beginnen wir mit der Besprechung.', p: ['始[はじ]まり', '始[はじ]め'], ok: 1, why: 'Wir beginnen sie, mit を: 始[はじ]める.' },
      ] },
    { id: 'zurueck', t: 'zurückkehren', s: 1,
      w: [
        { jp: '帰[かえ]る', alt: ['かえる'], d: 'nach Hause oder dorthin, wo man hingehört' },
        { jp: '戻[もど]る', alt: ['もどる'], d: 'zurück an die Stelle, an der man vorher war' },
      ],
      q: [
        { jp: '忘[わす]れ物[もの]をしたので、教室[きょうしつ]に＿。', de: 'Ich hatte etwas vergessen und bin ins Klassenzimmer zurückgegangen.', p: ['帰[かえ]りました', '戻[もど]りました'], ok: 1, why: 'Das Klassenzimmer ist nicht dein Zuhause: 戻[もど]る.' },
        { jp: '夏休[なつやす]みに国[くに]に＿。', de: 'In den Sommerferien kehre ich in meine Heimat zurück.', p: ['帰[かえ]ります', '戻[もど]ります'], ok: 2, why: 'Heimat ist dort, wo du hingehörst, und du warst vorher dort. 帰[かえ]る klingt wärmer.' },
        { jp: '疲[つか]れたから、今日[きょう]は早[はや]く＿たいです。', de: 'Ich bin müde und möchte heute früh nach Hause.', p: ['帰[かえ]り', '戻[もど]り'], ok: 0, why: '帰[かえ]る heißt auch ohne Ortsangabe „nach Hause gehen“.' },
        { jp: '五分[ごふん]で席[せき]に＿。', de: 'In fünf Minuten bin ich zurück an meinem Platz.', p: ['帰[かえ]ります', '戻[もど]ります'], ok: 1, why: 'Zurück an die Stelle von eben: 戻[もど]る.' },
      ] },
    { id: 'lernen', t: 'lernen', s: 1,
      w: [
        { jp: '習[なら]う', alt: ['ならう'], d: 'bei jemandem lernen: Unterricht, Klavier, Schwimmen' },
        { jp: '勉強[べんきょう]する', alt: ['勉強[べんきょう]', 'べんきょうする'], d: 'lernen und üben, auch allein am Schreibtisch' },
      ],
      q: [
        { jp: '明日[あした]試験[しけん]があるから、うちで一人[ひとり]で＿。', de: 'Morgen ist Prüfung, deshalb lerne ich allein zu Hause.', p: ['習[なら]います', '勉強[べんきょう]します'], ok: 1, why: 'Zu 習[なら]う gehört jemand, der es dir beibringt.' },
        { jp: '母[はは]に料理[りょうり]を＿。', de: 'Ich habe von meiner Mutter kochen gelernt.', p: ['習[なら]いました', '勉強[べんきょう]しました'], ok: 0, why: '„Von jemandem lernen“ (に) geht nur mit 習[なら]う.' },
        { jp: '大学[だいがく]で日本語[にほんご]を＿います。', de: 'Ich lerne an der Uni Japanisch.', p: ['習[なら]って', '勉強[べんきょう]して'], ok: 2, why: 'An der Uni gibt es Unterricht, und man lernt selbst. Beides passt.' },
        { jp: '山田先生[やまだせんせい]にピアノを＿います。', de: 'Ich lerne bei Yamada-sensei Klavier.', p: ['習[なら]って', '勉強[べんきょう]して'], ok: 0, why: 'Unterricht bei einer Person mit に: 習[なら]う.' },
      ] },
    { id: 'leben', t: 'leben', s: 0,
      w: [
        { jp: '住[す]む', alt: ['すむ'], d: 'wohnen, mit に: 東京[とうきょう]に住[す]んでいます' },
        { jp: '生[い]きる', alt: ['いきる'], d: 'am Leben sein' },
      ],
      q: [
        { jp: '東京[とうきょう]に＿います。', de: 'Ich lebe in Tokio.', p: ['住[す]んで', '生[い]きて'], ok: 0, why: 'Hier heißt „leben“ wohnen: 住[す]む.' },
        { jp: 'この魚[さかな]はまだ＿います。', de: 'Dieser Fisch lebt noch.', p: ['住[す]んで', '生[い]きて'], ok: 1, why: 'Am Leben sein: 生[い]きる.' },
        { jp: '祖父[そふ]は九十歳[きゅうじゅっさい]まで＿。', de: 'Mein Großvater wurde neunzig Jahre alt.', p: ['住[す]みました', '生[い]きました'], ok: 1, why: 'Es geht um die Lebenszeit: 生[い]きる.' },
        { jp: '今[いま]、どこに＿いますか。', de: 'Wo wohnst du jetzt?', p: ['住[す]んで', '生[い]きて'], ok: 0, why: 'Frage nach dem Wohnort: 住[す]む.' },
      ] },
    { id: 'schlafen', t: 'schlafen', s: 1,
      w: [
        { jp: '寝[ね]る', alt: ['ねる'], d: 'ins Bett gehen, sich hinlegen; auch schlafen' },
        { jp: '眠[ねむ]る', alt: ['ねむる'], d: 'wirklich schlafen, das Bewusstsein ist weg' },
      ],
      q: [
        { jp: '毎晩[まいばん]十一時[じゅういちじ]に＿。', de: 'Ich gehe jeden Abend um elf ins Bett.', p: ['寝[ね]ます', '眠[ねむ]ります'], ok: 0, why: 'Ins Bett gehen ist 寝[ね]る.' },
        { jp: '赤[あか]ちゃんが＿います。', de: 'Das Baby schläft.', p: ['寝[ね]て', '眠[ねむ]って'], ok: 2, why: 'Beides geht. 寝[ね]ている ist alltäglicher.' },
        { jp: 'ソファーで＿ながらテレビを見[み]ます。', de: 'Ich liege auf dem Sofa und sehe dabei fern.', p: ['寝[ね]', '眠[ねむ]り'], ok: 0, why: 'Wer schläft, sieht nicht fern. „Liegen“ kann nur 寝[ね]る heißen.' },
        { jp: '昨日[きのう]は暑[あつ]くて、＿ませんでした。', de: 'Gestern war es so heiß, dass ich nicht schlafen konnte.', p: ['寝[ね]られ', '眠[ねむ]れ'], ok: 2, why: 'Beides geht: 寝[ね]られない und 眠[ねむ]れない.' },
      ] },
    { id: 'anziehen', t: 'anziehen', s: 0,
      w: [
        { jp: '着[き]る', alt: ['きる'], d: 'Oberkörper oder ganzer Körper: Hemd, Mantel, Kimono' },
        { jp: 'はく', alt: ['履[は]く', '穿[は]く'], d: 'ab der Hüfte abwärts: Hose, Rock, Schuhe, Socken' },
        { jp: 'かぶる', alt: ['被[かぶ]る'], d: 'auf den Kopf: Hut, Mütze, Helm' },
      ],
      q: [
        { jp: '靴[くつ]を＿。', de: 'Ich ziehe Schuhe an.', p: ['着[き]ます', 'はきます'], ok: 1, why: 'Schuhe kommen an die Füße: はく.' },
        { jp: 'シャツを＿。', de: 'Ich ziehe ein Hemd an.', p: ['着[き]ます', 'はきます'], ok: 0, why: 'Ein Hemd kommt an den Oberkörper: 着[き]る.' },
        { jp: '帽子[ぼうし]を＿。', de: 'Ich setze einen Hut auf.', i: [2, 0], p: ['かぶります', '着[き]ます'], ok: 0, why: 'Auf den Kopf: かぶる.' },
        { jp: '山田[やまだ]さんはジーンズを＿います。', de: 'Yamada-san trägt Jeans.', i: [1, 2], p: ['はいて', 'かぶって'], ok: 0, why: 'Hosen: はく.' },
      ] },
    { id: 'denken', t: 'denken', s: 1,
      w: [
        { jp: '思[おも]う', alt: ['おもう'], d: 'Meinung oder Gefühl: …と思[おも]う, „ich finde, dass“' },
        { jp: '考[かんが]える', alt: ['かんがえる'], d: 'nachdenken, überlegen: der Kopf arbeitet' },
      ],
      q: [
        { jp: 'もう一度[いちど]よく＿ください。', de: 'Denk bitte noch einmal gut nach.', p: ['思[おも]って', '考[かんが]えて'], ok: 1, why: 'Nachdenken ist 考[かんが]える.' },
        { jp: '来年[らいねん]日本[にほん]に留学[りゅうがく]しようと＿います。', de: 'Ich habe vor, nächstes Jahr in Japan zu studieren.', p: ['思[おも]って', '考[かんが]えて'], ok: 2, why: 'Beides geht. 考[かんが]えています klingt überlegter, 思[おも]っています ist alltäglicher.' },
        { jp: '今[いま]、答[こた]えを＿います。', de: 'Ich überlege gerade die Antwort.', p: ['思[おも]って', '考[かんが]えて'], ok: 1, why: 'Der Kopf arbeitet: 考[かんが]える.' },
        { jp: 'このケーキはおいしいと＿。', de: 'Ich finde diesen Kuchen lecker.', p: ['思[おも]います', '考[かんが]えます'], ok: 0, why: 'Ein Eindruck, kein Nachdenken: 思[おも]う.' },
      ] },
    { id: 'sagen', t: 'sagen · sprechen', s: 1,
      w: [
        { jp: '言[い]う', alt: ['いう'], d: 'bestimmte Worte sagen: …と言[い]う' },
        { jp: '話[はな]す', alt: ['はなす'], d: 'sprechen, sich unterhalten, erzählen' },
      ],
      q: [
        { jp: '「ありがとう」と＿。', de: 'Ich habe „Danke“ gesagt.', p: ['言[い]いました', '話[はな]しました'], ok: 0, why: 'Genaue Worte mit と: 言[い]う.' },
        { jp: '友達[ともだち]と電話[でんわ]で＿。', de: 'Ich habe mit einem Freund telefoniert.', p: ['言[い]いました', '話[はな]しました'], ok: 1, why: 'Ein Gespräch mit jemandem: 話[はな]す.' },
        { jp: '日本語[にほんご]を＿ことができます。', de: 'Ich kann Japanisch sprechen.', p: ['言[い]う', '話[はな]す'], ok: 1, why: 'Eine Sprache sprechen: 話[はな]す.' },
        { jp: 'お名前[なまえ]を＿ください。', de: 'Sagen Sie bitte Ihren Namen.', p: ['言[い]って', '話[はな]して'], ok: 0, why: 'Ein einzelnes Wort nennt man: 言[い]う.' },
      ] },
    { id: 'sehen', t: 'sehen', s: 0,
      w: [
        { jp: '見[み]る', alt: ['みる'], d: 'bewusst hinsehen, mit を' },
        { jp: '見[み]える', alt: ['みえる'], d: 'ist zu sehen, ohne dass man etwas tut, mit が' },
      ],
      q: [
        { jp: '窓[まど]から海[うみ]が＿。', de: 'Vom Fenster aus sieht man das Meer.', p: ['見[み]ます', '見[み]えます'], ok: 1, why: 'Das Meer ist einfach zu sehen, mit が: 見[み]える.' },
        { jp: '毎晩[まいばん]テレビを＿。', de: 'Ich sehe jeden Abend fern.', p: ['見[み]ます', '見[み]えます'], ok: 0, why: 'Bewusst, mit を: 見[み]る.' },
        { jp: '字[じ]が小[ちい]さくて、＿ません。', de: 'Die Schrift ist so klein, dass ich sie nicht erkenne.', p: ['見[み]', '見[み]え'], ok: 1, why: 'Du willst, aber es ist nicht zu erkennen: 見[み]えない.' },
        { jp: 'この写真[しゃしん]を＿ください。', de: 'Sieh dir bitte dieses Foto an.', p: ['見[み]て', '見[み]えて'], ok: 0, why: 'Eine Bitte, etwas zu tun: 見[み]る.' },
      ] },
    { id: 'hoeren', t: 'hören', s: 0,
      w: [
        { jp: '聞[き]く', alt: ['きく', '聴[き]く'], d: 'bewusst zuhören, mit を; auch „fragen“' },
        { jp: '聞[き]こえる', alt: ['きこえる'], d: 'ist zu hören, ohne dass man etwas tut, mit が' },
      ],
      q: [
        { jp: '外[そと]から鳥[とり]の声[こえ]が＿。', de: 'Von draußen hört man Vögel.', p: ['聞[き]きます', '聞[き]こえます'], ok: 1, why: 'Der Laut kommt von selbst, mit が: 聞[き]こえる.' },
        { jp: '電車[でんしゃ]で音楽[おんがく]を＿。', de: 'Ich höre im Zug Musik.', p: ['聞[き]きます', '聞[き]こえます'], ok: 0, why: 'Bewusst, mit を: 聞[き]く.' },
        { jp: '先生[せんせい]に＿ください。', de: 'Frag bitte den Lehrer.', p: ['聞[き]いて', '聞[き]こえて'], ok: 0, why: 'Nur 聞[き]く heißt auch „fragen“.' },
        { jp: 'すみません、声[こえ]がよく＿ません。', de: 'Entschuldigung, ich höre Sie nicht gut.', p: ['聞[き]き', '聞[き]こえ'], ok: 1, why: 'Die Stimme kommt nicht an, mit が: 聞[き]こえない.' },
      ] },
    { id: 'geben', t: 'geben · bekommen', s: 0,
      w: [
        { jp: 'あげる', alt: ['上[あ]げる'], d: 'geben, von mir weg' },
        { jp: 'くれる', d: 'jemand gibt mir oder meiner Familie' },
        { jp: 'もらう', d: 'bekommen: Der Empfänger steht mit は' },
      ],
      q: [
        { jp: '友達[ともだち]が私[わたし]に花[はな]を＿。', de: 'Ein Freund hat mir Blumen geschenkt.', p: ['あげました', 'くれました'], ok: 1, why: 'Es kommt zu mir: くれる.' },
        { jp: '私[わたし]は友達[ともだち]に花[はな]を＿。', de: 'Ich habe einem Freund Blumen geschenkt.', p: ['あげました', 'くれました'], ok: 0, why: 'Es geht von mir weg: あげる.' },
        { jp: '私[わたし]は父[ちち]に時計[とけい]を＿。', de: 'Ich habe von meinem Vater eine Uhr bekommen.', i: [2, 1], p: ['もらいました', 'くれました'], ok: 0, why: '私[わたし]は ist der Empfänger: もらう.' },
        { jp: '母[はは]が私[わたし]に本[ほん]を＿。', de: 'Meine Mutter hat mir ein Buch geschenkt.', i: [1, 2], p: ['くれました', 'もらいました'], ok: 0, why: '母[はは]が ist die Person, die gibt, und zwar mir: くれる.' },
      ] },
    { id: 'wichtig', t: 'wichtig', s: 2,
      w: [
        { jp: '大切[たいせつ]', alt: ['たいせつ', '大切[たいせつ]な'], d: 'wertvoll, liegt einem am Herzen' },
        { jp: '大事[だいじ]', alt: ['だいじ', '大事[だいじ]な'], d: 'fast dasselbe, oft „darauf kommt es an“' },
      ],
      q: [
        { jp: '家族[かぞく]は＿です。', de: 'Familie ist wichtig.', ok: 2, why: 'Hier ist beides gleich gut.' },
        { jp: 'お＿に。', de: 'Gute Besserung!', ok: 1, why: 'Das ist eine feste Wendung: お大事[だいじ]に.' },
        { jp: 'これは＿な写真[しゃしん]です。', de: 'Das ist ein wichtiges Foto.', ok: 2, why: 'Beides geht. 大切[たいせつ] klingt etwas mehr nach Zuneigung.' },
      ] },
    { id: 'einfach', t: 'einfach', s: 1, n: 'Nicht verwechseln: 優[やさ]しい klingt gleich, heißt aber „lieb“.',
      w: [
        { jp: '簡単[かんたん]', alt: ['かんたん', '簡単[かんたん]な'], d: 'unkompliziert, schnell gemacht' },
        { jp: '易[やさ]しい', d: 'leicht zu schaffen oder zu verstehen: Prüfung, Buch' },
      ],
      q: [
        { jp: 'この問題[もんだい]は＿です。', de: 'Diese Aufgabe ist leicht.', ok: 2, why: 'Bei Aufgaben und Prüfungen geht beides.' },
        { jp: '昼[ひる]は＿食事[しょくじ]でした。', de: 'Mittags gab es nur ein einfaches Essen.', p: ['簡単[かんたん]な', '易[やさ]しい'], ok: 0, why: 'Ohne viel Aufwand ist 簡単[かんたん]. 易[やさ]しい heißt „nicht schwierig“.' },
        { jp: '朝[あさ]ご飯[はん]は＿済[す]ませます。', de: 'Zum Frühstück esse ich nur schnell etwas.', p: ['簡単[かんたん]に', '易[やさ]しく'], ok: 0, why: 'Ohne Aufwand: 簡単[かんたん]に済[す]ませる.' },
      ] },
    { id: 'unbedingt', t: 'unbedingt · bestimmt', s: 1,
      w: [
        { jp: '必[かなら]ず', alt: ['かならず'], d: 'ohne Ausnahme: Regel, Pflicht, Versprechen' },
        { jp: 'きっと', d: 'bestimmt: Ich bin mir ziemlich sicher; seltener auch bei dringenden Bitten' },
        { jp: 'ぜひ', alt: ['是非[ぜひ]'], d: 'sehr gern, bitte unbedingt: bei Wunsch und Einladung' },
      ],
      q: [
        { jp: 'いつか＿日本[にほん]へ行[い]きたいです。', de: 'Ich möchte unbedingt irgendwann nach Japan reisen.', i: [2, 1], ok: 0, why: 'Der eigene Wunsch mit たい: ぜひ. きっと hieße, dass du über dich selbst nur vermutest.' },
        { jp: '山田[やまだ]さんは＿来[き]ます。', de: 'Yamada-san kommt bestimmt.', ok: 2, why: '必[かなら]ず: ohne Zweifel, きっと: Das vermute ich stark.' },
        { jp: '二[に]に三[さん]を足[た]すと、＿五[ご]になります。', de: 'Zwei plus drei ergibt immer fünf.', ok: 0, why: 'Etwas, das ausnahmslos gilt: 必[かなら]ず. きっと passt nicht zu festen Tatsachen.' },
        { jp: '明日[あした]は＿雨[あめ]でしょう。', de: 'Morgen regnet es bestimmt.', i: [1, 2], ok: 0, why: 'Eine Vermutung mit でしょう: きっと.' },
      ] },
    { id: 'haus', t: 'Haus · Zuhause', s: 1,
      w: [
        { jp: '家[いえ]', alt: ['いえ'], d: 'das Haus als Gebäude, egal wem es gehört' },
        { jp: 'うち', alt: ['家[うち]'], d: 'mein Zuhause; auch „wir, unsere Familie“; gesprochen auch das Haus selbst' },
      ],
      q: [
        { jp: 'もう＿に帰[かえ]ります。', de: 'Ich gehe jetzt nach Hause.', ok: 2, why: 'Das eigene Zuhause: beides geht.' },
        { jp: '＿の母[はは]は先生[せんせい]です。', de: 'Meine Mutter ist Lehrerin.', ok: 1, why: 'うちの heißt „mein, unser“. Das kann 家[いえ] nicht.' },
        { jp: 'あの山[やま]の上[うえ]に古[ふる]い＿があります。', de: 'Oben auf dem Berg dort steht ein altes Haus.', ok: 2, why: 'Für das Gebäude geht beides. 家[いえ] ist neutral, うち klingt gesprochen.' },
        { jp: '＿の犬[いぬ]は白[しろ]いです。', de: 'Unser Hund ist weiß.', ok: 1, why: 'うちの犬[いぬ] ist „unser Hund“.' },
      ] },
    { id: 'mutter', t: 'Mutter', s: 1, n: 'Genauso: 父[ちち] / お父[とう]さん, 姉[あね] / お姉[ねえ]さん, 兄[あに] / お兄[にい]さん.',
      w: [
        { jp: '母[はは]', alt: ['はは'], d: 'meine Mutter, wenn ich anderen von ihr erzähle' },
        { jp: 'お母[かあ]さん', alt: ['おかあさん'], d: 'die Mutter von jemand anderem, oder als Anrede' },
      ],
      q: [
        { jp: '山田[やまだ]さんの＿はお元気[げんき]ですか。', de: 'Wie geht es Ihrer Mutter, Yamada-san?', ok: 1, why: 'Eine fremde Mutter bekommt die höfliche Form.' },
        { jp: '＿、ご飯[はん]はまだ？', de: 'Mama, ist das Essen noch nicht fertig?', ok: 1, why: 'Als Anrede geht nur お母[かあ]さん.' },
        { jp: '（面接[めんせつ]で）私[わたし]の＿は医者[いしゃ]です。', de: '(Im Vorstellungsgespräch) Meine Mutter ist Ärztin.', ok: 0, why: 'Vor Fremden spricht man bescheiden von der eigenen Familie: 母[はは].' },
      ] },
    { id: 'schueler', t: 'Student · Schüler', s: 0,
      w: [
        { jp: '学生[がくせい]', alt: ['がくせい'], d: 'wer studiert, vor allem an der Uni' },
        { jp: '生徒[せいと]', alt: ['せいと'], d: 'Schüler der Mittel- und Oberschule oder von einem Lehrer' },
      ],
      q: [
        { jp: 'ピアノの先生[せんせい]には＿が十人[じゅうにん]います。', de: 'Die Klavierlehrerin hat zehn Schüler.', ok: 1, why: 'Schüler von einem Lehrer: 生徒[せいと].' },
        { jp: '姉[あね]は東京大学[とうきょうだいがく]の＿です。', de: 'Meine ältere Schwester studiert an der Universität Tokio.', ok: 0, why: 'An der Uni: 学生[がくせい].' },
        { jp: '中学校[ちゅうがっこう]の＿が歌[うた]っています。', de: 'Die Schüler der Mittelschule singen.', ok: 1, why: 'Mittel- und Oberschule: 生徒[せいと].' },
      ] },
    { id: 'arbeiten', t: 'arbeiten', s: 1,
      w: [
        { jp: '働[はたら]く', alt: ['はたらく'], d: 'arbeiten, die Tätigkeit; Ort mit で' },
        { jp: '勤[つと]める', alt: ['つとめる'], d: 'angestellt sein; Firma mit に' },
      ],
      q: [
        { jp: '父[ちち]は銀行[ぎんこう]に＿います。', de: 'Mein Vater ist bei einer Bank angestellt.', p: ['働[はたら]いて', '勤[つと]めて'], ok: 1, why: 'Die Firma steht mit に: 勤[つと]める.' },
        { jp: '毎日[まいにち]八時間[はちじかん]＿。', de: 'Ich arbeite jeden Tag acht Stunden.', p: ['働[はたら]きます', '勤[つと]めます'], ok: 0, why: 'Es geht um das Arbeiten selbst: 働[はたら]く.' },
        { jp: '姉[あね]はレストランで＿います。', de: 'Meine ältere Schwester arbeitet in einem Restaurant.', p: ['働[はたら]いて', '勤[つと]めて'], ok: 0, why: 'Der Ort steht mit で: 働[はたら]く.' },
      ] },
    { id: 'ecke', t: 'Ecke', s: 0,
      w: [
        { jp: '角[かど]', alt: ['かど'], d: 'von außen: Straßenecke, Tischecke' },
        { jp: '隅[すみ]', alt: ['すみ'], d: 'von innen: Zimmerecke, Rand' },
      ],
      q: [
        { jp: '次[つぎ]の＿を右[みぎ]に曲[ま]がってください。', de: 'Bieg an der nächsten Ecke rechts ab.', ok: 0, why: 'Um eine Straßenecke geht man außen herum: 角[かど].' },
        { jp: '部屋[へや]を隅[すみ]から＿まで掃除[そうじ]しました。', de: 'Ich habe das Zimmer bis in den letzten Winkel geputzt.', ok: 1, why: 'Feste Wendung: 隅[すみ]から隅[すみ]まで. Gemeint sind die Winkel innen im Raum.' },
        { jp: '机[つくえ]の＿に足[あし]をぶつけました。', de: 'Ich habe mir das Bein an der Tischecke gestoßen.', ok: 0, why: 'Die Ecke steht nach außen ab: 角[かど].' },
      ] },
    { id: 'hinten', t: 'hinten · Rückseite', s: 1,
      w: [
        { jp: '後[うし]ろ', alt: ['うしろ'], d: 'dahinter, im Rücken' },
        { jp: '裏[うら]', alt: ['うら'], d: 'die Rückseite, die man von vorn nicht sieht' },
      ],
      q: [
        { jp: '紙[かみ]の＿に名前[なまえ]を書[か]いてください。', de: 'Schreib deinen Namen bitte auf die Rückseite des Blattes.', ok: 1, why: 'Die andere Seite des Papiers: 裏[うら].' },
        { jp: '私[わたし]の＿に山田[やまだ]さんが座[すわ]っています。', de: 'Hinter mir sitzt Yamada-san.', ok: 0, why: 'Hinter einer Person: 後[うし]ろ.' },
        { jp: '家[いえ]の＿に庭[にわ]があります。', de: 'Hinter dem Haus ist ein Garten.', ok: 2, why: 'Bei Gebäuden geht beides. 裏[うら] betont, dass man es von der Straße nicht sieht.' },
      ] },
    { id: 'merken', t: 'sich erinnern · merken', s: 0,
      w: [
        { jp: '覚[おぼ]える', alt: ['おぼえる'], d: 'sich einprägen; 覚[おぼ]えている: im Kopf haben' },
        { jp: '思[おも]い出[だ]す', alt: ['おもいだす'], d: 'wieder einfallen, ins Gedächtnis zurückholen' },
      ],
      q: [
        { jp: '毎日[まいにち]漢字[かんじ]を五[いつ]つ＿。', de: 'Ich lerne jeden Tag fünf Kanji auswendig.', p: ['覚[おぼ]えます', '思[おも]い出[だ]します'], ok: 0, why: 'Etwas Neues einprägen: 覚[おぼ]える.' },
        { jp: 'この歌[うた]を聞[き]くと、子[こ]どものころを＿。', de: 'Wenn ich dieses Lied höre, erinnere ich mich an meine Kindheit.', p: ['覚[おぼ]えます', '思[おも]い出[だ]します'], ok: 1, why: 'Die Erinnerung kommt zurück: 思[おも]い出[だ]す.' },
        { jp: '私[わたし]の名前[なまえ]を＿いますか。', de: 'Weißt du noch, wie ich heiße?', p: ['覚[おぼ]えて', '思[おも]い出[だ]して'], ok: 0, why: 'Im Kopf behalten haben: 覚[おぼ]えている.' },
      ] },
    { id: 'kaputt', t: 'kaputtgehen', s: 0,
      w: [
        { jp: '壊[こわ]れる', alt: ['こわれる'], d: 'Geräte und Möbel: funktioniert nicht mehr' },
        { jp: '割[わ]れる', alt: ['われる'], d: 'Glas, Teller, Ei: zerspringt' },
        { jp: '折[お]れる', alt: ['おれる'], d: 'Langes bricht durch: Ast, Bleistift, Knochen' },
      ],
      q: [
        { jp: 'テレビが＿。', de: 'Der Fernseher ist kaputtgegangen.', p: ['壊[こわ]れました', '割[わ]れました'], ok: 0, why: 'Ein Gerät geht nicht mehr: 壊[こわ]れる.' },
        { jp: '木[き]の枝[えだ]が＿。', de: 'Der Ast ist abgebrochen.', i: [2, 1], p: ['折[お]れました', '割[わ]れました'], ok: 0, why: 'Etwas Langes bricht: 折[お]れる.' },
        { jp: 'お皿[さら]が＿。', de: 'Der Teller ist zerbrochen.', i: [1, 2], p: ['割[わ]れました', '折[お]れました'], ok: 0, why: 'Geschirr zerspringt: 割[わ]れる.' },
      ] },
    { id: 'sterben', t: 'sterben', s: 1,
      w: [
        { jp: '死[し]ぬ', alt: ['しぬ'], d: 'direkt und hart; für Tiere und in sachlichen Texten' },
        { jp: '亡[な]くなる', alt: ['なくなる'], d: 'rücksichtsvoll, nur für Menschen' },
      ],
      q: [
        { jp: '虫[むし]が＿。', de: 'Das Insekt ist gestorben.', p: ['死[し]にました', '亡[な]くなりました'], ok: 0, why: '亡[な]くなる sagt man eigentlich nur von Menschen, manche auch von ihrem Haustier.' },
        { jp: '先生[せんせい]のお父[とう]さんが＿そうです。', de: 'Ich habe gehört, dass der Vater des Lehrers verstorben ist.', p: ['死[し]んだ', '亡[な]くなった'], ok: 1, why: 'Über Angehörige anderer spricht man rücksichtsvoll. 死[し]んだ wäre verletzend.' },
        { jp: 'この作家[さっか]は百年前[ひゃくねんまえ]に＿。', de: 'Dieser Schriftsteller ist vor hundert Jahren gestorben.', p: ['死[し]にました', '亡[な]くなりました'], ok: 2, why: 'Bei historischen Personen geht beides. 亡[な]くなりました ist respektvoller.' },
      ] },
    { id: 'warum', t: 'warum', s: 2,
      w: [
        { jp: 'どうして', d: 'neutral, im Gespräch immer richtig' },
        { jp: 'なぜ', alt: ['何故[なぜ]'], d: 'sachlich, eher geschrieben' },
        { jp: 'なんで', alt: ['何[なん]で'], d: 'locker unter Freunden; auch „womit“' },
      ],
      q: [
        { jp: '＿日本語[にほんご]を勉強[べんきょう]しているんですか。', de: 'Warum lernst du Japanisch?', ok: 2, why: 'Beides geht. どうして klingt im Gespräch weicher.' },
        { jp: '東京[とうきょう]まで＿行[い]きますか。電車[でんしゃ]ですか。', de: 'Womit fährst du nach Tokio? Mit dem Zug?', i: [2, 1], ok: 0, why: 'Von diesen Wörtern heißt nur なんで (何[なん]で) auch „womit“. Eindeutiger ist なにで.' },
        { jp: '＿昨日[きのう]来[こ]なかったの？', de: 'Warum bist du gestern nicht gekommen?', i: [0, 2], ok: 2, why: 'Unter Freunden geht beides. なんで ist lockerer.' },
      ] },
    { id: 'aber', t: 'aber', s: { '0-1': 1, '0-2': 1, '1-2': 0 },
      w: [
        { jp: 'でも', d: 'am Satzanfang, im Gespräch' },
        { jp: 'しかし', d: 'am Satzanfang, in Texten und Reden' },
        { jp: 'けど', alt: ['けれど', 'けれども'], d: 'hängt meist am Ende des ersten Satzteils; im Gespräch auch am Satzanfang' },
      ],
      q: [
        { jp: '高[たか]いです＿、買[か]います。', de: 'Es ist teuer, aber ich kaufe es.', i: [2, 0], ok: 0, why: 'Mitten im Satz nach です: けど. でも beginnt einen neuen Satz.' },
        { jp: '日本語[にほんご]は難[むずか]しいです。＿、好[す]きです。', de: 'Japanisch ist schwer. Aber ich mag es.', ok: 2, why: 'Am Satzanfang geht beides. でも ist gesprochen, しかし klingt nach Text oder Rede.' },
        { jp: '雨[あめ]です＿、出[で]かけます。', de: 'Es regnet, aber ich gehe raus.', i: [2, 1], ok: 0, why: 'しかし steht am Satzanfang, nicht hinter です im selben Satz.' },
      ] },
    { id: 'suchen', t: 'suchen · nachschlagen', s: 0,
      w: [
        { jp: '探[さが]す', alt: ['さがす'], d: 'suchen, was man finden oder haben will' },
        { jp: '調[しら]べる', alt: ['しらべる'], d: 'nachschlagen, sich informieren, untersuchen' },
      ],
      q: [
        { jp: '辞書[じしょ]で意味[いみ]を＿。', de: 'Ich schlage die Bedeutung im Wörterbuch nach.', p: ['探[さが]します', '調[しら]べます'], ok: 1, why: 'Du willst etwas wissen: 調[しら]べる.' },
        { jp: '今[いま]、かぎを＿います。', de: 'Ich suche gerade meinen Schlüssel.', p: ['探[さが]して', '調[しら]べて'], ok: 0, why: 'Du willst etwas finden: 探[さが]す.' },
        { jp: '新[あたら]しい仕事[しごと]を＿います。', de: 'Ich suche eine neue Arbeit.', p: ['探[さが]して', '調[しら]べて'], ok: 0, why: 'Du willst sie haben: 探[さが]す. 調[しら]べる hieße, dich darüber zu informieren.' },
      ] },
    { id: 'antwort', t: 'Antwort', s: 0,
      w: [
        { jp: '答[こた]え', alt: ['こたえ'], d: 'die Lösung einer Frage oder Aufgabe' },
        { jp: '返事[へんじ]', alt: ['へんじ'], d: 'die Reaktion auf eine Nachricht, Einladung oder Ruf' },
      ],
      q: [
        { jp: 'メールの＿を書[か]きました。', de: 'Ich habe auf die Mail geantwortet.', ok: 1, why: 'Reaktion auf eine Nachricht: 返事[へんじ].' },
        { jp: 'この問題[もんだい]の＿は三[さん]です。', de: 'Die Lösung dieser Aufgabe ist drei.', ok: 0, why: 'Die Lösung: 答[こた]え.' },
        { jp: '名前[なまえ]を呼[よ]ばれたら、＿をしてください。', de: 'Antworte bitte, wenn dein Name aufgerufen wird.', ok: 1, why: 'Auf einen Ruf reagieren: 返事[へんじ]をする.' },
      ] },
    { id: 'klein', t: 'klein', s: 1,
      w: [
        { jp: '小[ちい]さい', alt: ['ちいさい'], d: 'die Größe eines Dings' },
        { jp: '狭[せま]い', alt: ['せまい'], d: 'wenig Platz: Zimmer, Straße; auch „eng“' },
      ],
      q: [
        { jp: 'この道[みち]は＿、車[くるま]が通[とお]れません。', de: 'Diese Straße ist so eng, dass kein Auto durchkommt.', p: ['小[ちい]さくて', '狭[せま]くて'], ok: 1, why: 'Es fehlt Platz: 狭[せま]い.' },
        { jp: '＿犬[いぬ]がいます。', de: 'Da ist ein kleiner Hund.', ok: 0, why: 'Die Körpergröße: 小[ちい]さい.' },
        { jp: '私[わたし]の部屋[へや]は＿です。', de: 'Mein Zimmer ist klein.', ok: 2, why: 'Beides geht. 狭[せま]い sagt, dass wenig Platz ist, und klingt öfter nach Klage.' },
      ] },
    { id: 'gehen', t: 'gehen', s: 1,
      w: [
        { jp: '行[い]く', alt: ['いく'], d: 'irgendwohin, egal womit: Das Ziel zählt' },
        { jp: '歩[ある]く', alt: ['あるく'], d: 'zu Fuß gehen: Die Bewegung zählt' },
      ],
      q: [
        { jp: '飛行機[ひこうき]で日本[にほん]へ＿。', de: 'Ich reise mit dem Flugzeug nach Japan.', p: ['行[い]きます', '歩[ある]きます'], ok: 0, why: 'Ein Ziel, egal womit: 行[い]く.' },
        { jp: '毎日[まいにち]一時間[いちじかん]＿。', de: 'Ich gehe jeden Tag eine Stunde zu Fuß.', p: ['行[い]きます', '歩[ある]きます'], ok: 1, why: 'Kein Ziel, nur die Bewegung: 歩[ある]く.' },
        { jp: '駅[えき]まで＿。', de: 'Ich gehe zum Bahnhof.', p: ['行[い]きます', '歩[ある]きます'], ok: 2, why: 'Beides geht. 歩[ある]きます sagt, dass du zu Fuß gehst. 行[い]きます lässt es offen.' },
      ] },
    { id: 'dasein', t: 'es gibt · da sein', s: 0,
      w: [
        { jp: 'ある', alt: ['有[あ]る', '在[あ]る'], d: 'Dinge, Pflanzen, Termine' },
        { jp: 'いる', alt: ['居[い]る'], d: 'Menschen und Tiere' },
      ],
      q: [
        { jp: '公園[こうえん]に犬[いぬ]が＿。', de: 'Im Park ist ein Hund.', p: ['あります', 'います'], ok: 1, why: 'Ein Tier: いる.' },
        { jp: '机[つくえ]の上[うえ]に本[ほん]が＿。', de: 'Auf dem Tisch liegt ein Buch.', p: ['あります', 'います'], ok: 0, why: 'Ein Ding: ある.' },
        { jp: '明日[あした]テストが＿。', de: 'Morgen ist ein Test.', p: ['あります', 'います'], ok: 0, why: 'Termine und Ereignisse: ある.' },
        { jp: '庭[にわ]に大[おお]きい木[き]が＿。', de: 'Im Garten steht ein großer Baum.', p: ['あります', 'います'], ok: 0, why: 'Pflanzen bewegen sich nicht von selbst: ある.' },
      ] },
    { id: 'spielen', t: 'spielen', s: 0,
      w: [
        { jp: '遊[あそ]ぶ', alt: ['あそぶ'], d: 'spielen, Zeit mit Freunden verbringen, ohne を' },
        { jp: 'する', d: 'Sport und Spiele: テニスをする' },
        { jp: '弾[ひ]く', alt: ['ひく'], d: 'Klavier, Gitarre, Geige' },
      ],
      q: [
        { jp: '週末[しゅうまつ]にテニスを＿。', de: 'Am Wochenende spiele ich Tennis.', p: ['遊[あそ]びます', 'します'], ok: 1, why: 'Sport mit を: する.' },
        { jp: '子[こ]どもが公園[こうえん]で＿います。', de: 'Die Kinder spielen im Park.', p: ['遊[あそ]んで', 'して'], ok: 0, why: 'Einfach spielen, ohne を: 遊[あそ]ぶ.' },
        { jp: '姉[あね]はピアノを＿。', de: 'Meine ältere Schwester spielt Klavier.', i: [2, 0], p: ['弾[ひ]きます', '遊[あそ]びます'], ok: 0, why: 'Tasten- und Saiteninstrumente: 弾[ひ]く.' },
      ] },
    { id: 'verlieren', t: 'verlieren', s: { '0-1': 1, '0-2': 0, '1-2': 0 },
      w: [
        { jp: 'なくす', alt: ['無[な]くす', '失[な]くす'], d: 'etwas ist weg, man findet es nicht' },
        { jp: '落[お]とす', alt: ['おとす'], d: 'fallen lassen; unterwegs verlieren' },
        { jp: '負[ま]ける', alt: ['まける'], d: 'im Spiel oder Wettkampf verlieren' },
      ],
      q: [
        { jp: '試合[しあい]に＿。', de: 'Wir haben das Spiel verloren.', i: [2, 0], p: ['負[ま]けました', 'なくしました'], ok: 0, why: 'Einen Wettkampf verlieren: 負[ま]ける.' },
        { jp: '駅[えき]で財布[さいふ]を＿。', de: 'Ich habe am Bahnhof mein Portemonnaie verloren.', p: ['なくしました', '落[お]としました'], ok: 2, why: 'Beides geht. 落[お]とす denkt daran, dass es dir unterwegs heruntergefallen ist.' },
        { jp: '卵[たまご]を床[ゆか]に＿。', de: 'Ich habe ein Ei auf den Boden fallen lassen.', p: ['なくしました', '落[お]としました'], ok: 1, why: 'Fallen lassen: 落[お]とす.' },
      ] },
    { id: 'schimpfen', t: 'schimpfen', s: 1,
      w: [
        { jp: '怒[おこ]る', alt: ['おこる'], d: 'wütend sein: das Gefühl; im Alltag auch „ausschimpfen“' },
        { jp: '叱[しか]る', alt: ['しかる'], d: 'jemanden zurechtweisen, damit er es besser macht' },
      ],
      q: [
        { jp: '父[ちち]は何[なに]も言[い]いませんが、＿います。', de: 'Mein Vater sagt nichts, aber er ist wütend.', p: ['怒[おこ]って', '叱[しか]って'], ok: 0, why: 'Nur das Gefühl, ohne Worte: 怒[おこ]る.' },
        { jp: '母[はは]は弟[おとうと]を＿。', de: 'Meine Mutter hat meinen kleinen Bruder ausgeschimpft.', p: ['怒[おこ]りました', '叱[しか]りました'], ok: 2, why: 'Im Alltag geht beides. 叱[しか]る heißt, dass sie ihn erziehen will.' },
        { jp: '電車[でんしゃ]が来[こ]なくて、みんな＿います。', de: 'Der Zug kommt nicht, und alle sind verärgert.', p: ['怒[おこ]って', '叱[しか]って'], ok: 0, why: 'Niemand wird zurechtgewiesen, alle sind nur wütend: 怒[おこ]る.' },
      ] },
    { id: 'freundlich', t: 'freundlich', s: 1,
      w: [
        { jp: '親切[しんせつ]', alt: ['しんせつ', '親切[しんせつ]な'], d: 'hilfsbereit: Jemand tut etwas für andere' },
        { jp: '優[やさ]しい', d: 'lieb und sanft: Charakter, Stimme, Blick' },
      ],
      q: [
        { jp: '母[はは]は＿声[こえ]で話[はな]します。', de: 'Meine Mutter spricht mit sanfter Stimme.', p: ['親切[しんせつ]な', '優[やさ]しい'], ok: 1, why: 'Eine Stimme ist sanft, nicht hilfsbereit: 優[やさ]しい.' },
        { jp: '山田[やまだ]さんはとても＿人[ひと]です。', de: 'Yamada-san ist ein sehr netter Mensch.', p: ['親切[しんせつ]な', '優[やさ]しい'], ok: 2, why: 'Beides geht. 親切[しんせつ] denkt an die Hilfe, 優[やさ]しい an den Charakter.' },
        { jp: 'これは体[からだ]に＿食[た]べ物[もの]です。', de: 'Das ist Essen, das dem Körper guttut.', p: ['親切[しんせつ]な', '優[やさ]しい'], ok: 1, why: 'Schonend für etwas ist immer …に優[やさ]しい.' },
      ] },
    { id: 'bisschen', t: 'ein bisschen', s: 2,
      w: [
        { jp: '少[すこ]し', alt: ['すこし'], d: 'neutral, auch in Texten' },
        { jp: 'ちょっと', d: 'locker; auch „Moment mal“ und höfliches Ablehnen' },
      ],
      q: [
        { jp: '＿待[ま]ってください。', de: 'Warte bitte einen Moment.', ok: 2, why: 'Beides geht. 少[すこ]し klingt förmlicher.' },
        { jp: '「明日[あした]、映画[えいが]を見[み]ませんか。」「すみません、明日[あした]は＿…。」', de: '„Sehen wir morgen einen Film?“ „Tut mir leid, morgen passt es nicht so …“', ok: 1, why: 'Das höfliche Ablehnen mit offenem Ende geht nur mit ちょっと.' },
        { jp: '日本語[にほんご]が＿分[わ]かります。', de: 'Ich verstehe ein bisschen Japanisch.', ok: 2, why: 'Eine kleine Menge: beides ist richtig.' },
      ] },
  ];
})(window.App);
