/* Nihongo Techō – Prüfungen Genki II (Lektionen 13–23): handgeschriebene Grammatik- und Hörfragen
 * Selbst verfasst für Nihongo Techō, CC-BY-SA 4.0. Keine Aufgaben aus Lehrbüchern übernommen.
 * Gleiche Regeln und Helfer wie js/exam-data.js (Genki I): richtige Antwort vorn, jedes Kanji mit Lesung,
 * bei Lückensätzen darf nur EINE Antwort passen. Geprüft von tools/check-exam-data.mjs.
 */
window.EXAM_BANK = window.EXAM_BANK || [];
(function (B) {
  const ref = (l, r) => (!r ? undefined : r.startsWith('g-') || r.startsWith('v-') ? r : `g-g${l}-${r}`);
  // Grammatik: Lückensatz（　）oder Satzbau ★; de = deutscher Hinweis, wo sonst mehrere Antworten passen würden
  const G = (l, n, r, prompt, opts, de, note) => {
    B.push({ id: `genki2-L${l}-g${n}`, part: 'grammar', stage: 'genki2', lesson: l, kind: prompt.includes('★') ? 'order' : 'gfill', prompt, opts, a: 0, ref: ref(l, r), de, note });
  };
  // Hören: Gespräch (Zeilen „A:…“ / „B:…“), Frage auf Deutsch; ohne B-Zeile antwortet man selbst als B
  const H = (l, n, r, lines, prompt, opts, note) => {
    B.push({ id: `genki2-L${l}-h${n}`, part: 'listening', stage: 'genki2', lesson: l, kind: 'dialog', dialog: lines.map((x) => [x[0], x.slice(2)]), prompt, opts, a: 0, ref: ref(l, r), note });
  };
  const ANSWER = 'Was antwortet B?';

  // ======================= Lektion 13 =======================
  G(13, 1, 'potential', '私[わたし]は お酒[さけ]が（　）。', ['飲[の]めません', '飲[の]みられません', '飲[の]まめません', '飲[の]むません'], 'Ich kann keinen Alkohol trinken.', 'う-Verb: 飲む → 飲める → 飲めません.');
  G(13, 2, 'shi', 'この アパートは（　）、駅[えき]から 遠[とお]いし、住[す]みたくないです。', ['狭[せま]いし', '狭[せま]いだし', '狭[せま]し', '狭[せま]くし'], null, 'い-Adjektiv + し – ohne だ.');
  G(13, 3, 'shi', '「どうして その 歌手[かしゅ]が 好[す]きなんですか。」「歌[うた]が 上手[じょうず]（　）、かわいいし。」', ['だし', 'し', 'なし', 'いし'], null, 'な-Adjektiv + だし.');
  G(13, 4, 'sou', 'あの 子供[こども]は おもちゃを もらって、（　）です。', ['うれしそう', 'うれしくそう', 'うれしいだそう', 'うれしさそう'], 'Das Kind dort hat Spielzeug bekommen und sieht froh aus.');
  G(13, 5, 'sou', '（　）本[ほん]ですね。読[よ]みたいです。', ['おもしろそうな', 'おもしろそうの', 'おもしろそうだ', 'おもしろそうに'], null, 'Vor einem Nomen: 〜そうな.');
  G(13, 6, 'temiru', '新[あたら]しい カメラを（　）。とても よかったです。', ['使[つか]ってみました', '使[つか]いてみました', '使[つか]うみました', '使[つか]ってみりました'], 'Ich habe die neue Kamera mal ausprobiert. Sie war sehr gut.');
  G(13, 7, 'nara', '「よく 運動[うんどう]を しますか。」「ゴルフは しませんが、空手[からて]（　）します。」', ['なら', 'に', 'で', 'へ']);
  G(13, 8, 'shuukan-ni-kai', '父[ちち]は 一年[いちねん]（　）三回[さんかい] 東京[とうきょう]に 行[い]きます。', ['に', 'を', 'が', 'へ']);
  G(13, 9, 'temiru', '＿＿ ＿＿ ★ ＿＿ です。', ['乗[の]って', '一度[いちど]', 'この 船[ふね]に', 'みたい'], 'Mit diesem Schiff möchte ich einmal fahren.');
  H(13, 1, 'nara', ['A:いっしょに コンサートに 行[い]きませんか。土曜日[どようび]は どうですか。', 'B:土曜日[どようび]は アルバイトが あるんです。日曜日[にちようび]なら 行[い]けます。'], 'Wann kann B ins Konzert gehen?', ['am Sonntag', 'am Samstag', 'am Samstag und am Sonntag', 'gar nicht']);
  H(13, 2, 'shi', ['A:新[あたら]しい 仕事[しごと]は どうですか。', 'B:会社[かいしゃ]は うちから 近[ちか]いし、みんな 親切[しんせつ]だし、とても いいですよ。'], 'Warum gefällt B die neue Arbeit?', ['Die Firma ist nah und alle sind nett.', 'Die Arbeit ist einfach und gut bezahlt.', 'Die Firma ist groß und bekannt.', 'B kann spät anfangen und früh gehen.']);
  H(13, 3, 'shuukan-ni-kai', ['A:スポーツを しますか。', 'B:ええ、一週間[いっしゅうかん]に 四回[よんかい] 公園[こうえん]を 走[はし]ります。'], 'Wie oft läuft B im Park?', ['viermal pro Woche', 'viermal am Tag', 'viermal im Monat', 'einmal pro Woche']);
  H(13, 4, 'sou', ['A:眠[ねむ]そうですね。'], ANSWER, ['ええ、昨日[きのう] あまり 寝[ね]られなかったんです。', 'はい、十時[じゅうじ]に 起[お]きてください。', 'ええ、一週間[いっしゅうかん]に 二回[にかい]です。', 'いいえ、いっしょに 寝[ね]ませんか。']);
  H(13, 5, 'temiru', ['A:すみません、この 帽子[ぼうし]を かぶってみても いいですか。'], ANSWER, ['はい、どうぞ。', 'ええ、かぶった ことが あります。', 'いいえ、帽子[ぼうし]です。', 'はい、かぶってみました。']);
  H(13, 6, 'potential', ['A:メアリーさんは 何語[なにご]が 話[はな]せますか。', 'B:英語[えいご]と 日本語[にほんご]が 話[はな]せます。韓国語[かんこくご]も 勉強[べんきょう]していますが、まだ 話[はな]せません。'], 'Welche Sprache kann Mary noch nicht sprechen?', ['Koreanisch', 'Englisch', 'Japanisch', 'Englisch und Japanisch']);

  // ======================= Lektion 14 =======================
  G(14, 1, 'hoshii', '「誕生日[たんじょうび]に 何[なに]（　）ほしいですか。」「時計[とけい]です。」', ['が', 'に', 'で', 'へ']);
  G(14, 2, 'hoshii', '妹[いもうと]は 新[あたら]しい 服[ふく]を（　）。', ['ほしがっています', 'ほしいです', 'ほしくています', 'ほしかったです'], 'Meine jüngere Schwester möchte gern neue Kleidung.', 'Über andere: Ding + を + ほしがっています.');
  G(14, 3, 'kamoshirenai', '「先生[せんせい]は どこですか。」「さあ。図書館[としょかん]（　）。」', ['かもしれません', 'だかもしれません', 'なかもしれません', 'かもしりません'], null, 'Nach Nomen fällt だ weg.');
  G(14, 4, 'ageru-kureru-morau', '友達[ともだち]が 私[わたし]に チケットを（　）。', ['くれました', 'あげました', 'もらいました', 'ありました'], 'Ein Freund hat mir ein Ticket geschenkt.', 'Zu mir hin: くれる.');
  G(14, 5, 'ageru-kureru-morau', '私[わたし]は 祖母[そぼ]（　）帽子[ぼうし]を もらいました。', ['から', 'を', 'で', 'へ'], null, 'Bei もらう steht der Geber mit に oder から – hier steht nur から zur Wahl.');
  G(14, 6, 'taradou', '「歯[は]が 痛[いた]いんです。」「今日[きょう]は 早[はや]く（　）どうですか。」', ['帰[かえ]ったら', '帰[かえ]りたら', '帰[かえ]るたら', '帰[かえ]んだら']);
  G(14, 7, 'mo-shika', '忙[いそが]しくて、三時間[さんじかん]（　）寝[ね]ませんでした。', ['しか', 'が', 'に', 'へ'], 'Ich hatte so viel zu tun, dass ich nur drei Stunden geschlafen habe.', '„Nur“: Zahl + しか + Verneinung.');
  G(14, 8, 'mo-shika', '「夏休[なつやす]みに 本[ほん]を 二十冊[にじゅっさつ]（　）読[よ]みました。」「すごいですね。」', ['も', 'しか', 'に', 'が']);
  G(14, 9, 'kamoshirenai', '＿＿ ＿＿ ★ ＿＿ かもしれません。', ['仕事[しごと]は', '父[ちち]の', '新[あたら]しい', '大変[たいへん]'], 'Die neue Arbeit meines Vaters ist vielleicht anstrengend.');
  H(14, 1, 'hoshii', ['A:クリスマスに 何[なに]が ほしい？', 'B:カメラが ほしい。去年[きょねん] マフラーを もらったから、マフラーは ほしくない。'], 'Was wünscht sich B?', ['eine Kamera', 'einen Schal', 'eine Kamera und einen Schal', 'nichts']);
  H(14, 2, 'kamoshirenai', ['A:明日[あした]の バーベキューに 来[き]ますか。', 'B:まだ わかりません。仕事[しごと]が あるから、行[い]けないかもしれません。'], 'Was stimmt?', ['B kann vielleicht nicht kommen.', 'B kommt ganz sicher.', 'B hat morgen frei.', 'B mag keine Grillpartys.']);
  H(14, 3, 'ageru-kureru-morau', ['A:いい ネクタイですね。', 'B:ありがとうございます。誕生日[たんじょうび]に 妻[つま]が くれたんです。'], 'Woher hat B die Krawatte?', ['von seiner Frau', 'von seiner Mutter', 'B hat sie selbst gekauft.', 'von A']);
  H(14, 4, 'taradou', ['A:日本[にほん]の 歌[うた]を 覚[おぼ]えたいんです。'], ANSWER, ['みんなで カラオケに 行[い]ったら どうですか。', 'いいえ、歌[うた]じゃないです。', 'ええ、歌[うた]を くれました。', 'はい、一[ひと]つしか ありません。']);
  H(14, 5, 'mo-shika', ['A:ケーキ、もう 全部[ぜんぶ] 食[た]べたんですか。', 'B:いいえ、まだ 一[ひと]つしか 食[た]べていませんよ。'], 'Wie viele Stücke Kuchen hat B gegessen?', ['nur eins', 'alle', 'zwei', 'gar keins']);
  H(14, 6, 'mo-shika', ['A:昨日[きのう]の カラオケは どうでしたか。', 'B:楽[たの]しかったです。五時間[ごじかん]も 歌[うた]いましたから、今日[きょう]は のどが 痛[いた]いです。'], 'Was stimmt?', ['B hat ganze fünf Stunden gesungen.', 'B hat nur kurz gesungen.', 'B konnte wegen Halsschmerzen nicht singen.', 'B hat bis fünf Uhr geschlafen.']);

  // ======================= Lektion 15 =======================
  G(15, 1, 'volitional', '「疲[つか]れたね。」「うん、ちょっと（　）。」', ['休[やす]もう', '休[やす]むう', '休[やす]みよう', '休[やす]まよう'], null, 'う-Verb: letzte Silbe in die o-Reihe + う.');
  G(15, 2, 'volitional-to-omou', '来年[らいねん]から 一人[ひとり]で（　）と 思[おも]って います。', ['住[す]もう', '住[す]むよう', '住[す]みよう', '住[す]んで'], 'Ich habe vor, ab nächstem Jahr allein zu wohnen.');
  G(15, 3, 'volitional-to-omou', '「夏休[なつやす]みに 何[なに]を しますか。」「船[ふね]で 旅行[りょこう]しよう（　）。」', ['と 思[おも]って います', 'を 思[おも]って います', 'に 思[おも]って います', 'と 思[おも]いましょう']);
  G(15, 4, 'teoku', '明日[あした]は 店[みせ]が 休[やす]みだから、今日[きょう] 野菜[やさい]を（　）おきます。', ['買[か]って', '買[か]った', '買[か]い', '買[か]う'], null, 'て-Form + おく: im Voraus tun.');
  G(15, 5, 'teoku', '明日[あした]の 授業[じゅぎょう]の 前[まえ]に、この 言葉[ことば]を 調[しら]べて（　）ください。', ['おいて', 'おきて', 'おいた', 'おく'], null, 'おく ist ein う-Verb: おいて.');
  G(15, 6, 'relative', 'これは 去年[きょねん] カナダで（　）かばんです。', ['買[か]った', '買[か]いました', '買[か]って', '買[か]ったの'], null, 'Vor dem Nomen steht die Kurzform.');
  G(15, 7, 'relative', 'これは 弟[おとうと]（　）作[つく]った いすです。', ['が', 'は', 'を', 'で'], 'Das ist ein Stuhl, den mein kleiner Bruder gemacht hat.', 'Das Subjekt im Relativsatz bekommt が.');
  G(15, 8, 'volitional-to-omou', '来年[らいねん] ＿＿ ＿＿ ★ ＿＿ と 思[おも]って います。', ['で', '外国[がいこく]の', '会社[かいしゃ]', '働[はたら]こう'], 'Ich habe vor, nächstes Jahr in einer ausländischen Firma zu arbeiten.');
  G(15, 9, 'relative', '＿＿ ＿＿ ★ ＿＿ 暖[あたた]かいです。', ['セーターは', '母[はは]が', 'くれた', 'とても'], 'Der Pullover, den mir meine Mutter geschenkt hat, ist sehr warm.');
  H(15, 1, 'volitional', ['A:週末[しゅうまつ]、どこかに 行[い]こうか。', 'B:いいね。海[うみ]は まだ 寒[さむ]いから、温泉[おんせん]に 行[い]こう。'], 'Wohin möchte B?', ['in ein Onsen', 'ans Meer', 'auf einen Berg', 'nirgendwohin']);
  H(15, 2, 'volitional-to-omou', ['A:来年[らいねん]、何[なに]を しようと 思[おも]って いますか。', 'B:カナダに 留学[りゅうがく]しようと 思[おも]って います。今[いま]、英語[えいご]を 練習[れんしゅう]して います。'], 'Was hat B nächstes Jahr vor?', ['in Kanada studieren', 'in Kanada arbeiten', 'Englisch unterrichten', 'eine Reise durch Japan machen']);
  H(15, 3, 'teoku', ['A:明日[あした]の パーティー、大丈夫[だいじょうぶ]？', 'B:うん。飲[の]み物[もの]は もう 買[か]って おいたよ。部屋[へや]は まだ 掃除[そうじ]して いないけど。'], 'Was hat B schon erledigt?', ['Getränke gekauft', 'das Zimmer geputzt', 'Essen gekocht', 'Freunde eingeladen']);
  H(15, 4, 'relative', ['A:その カメラ、いいですね。', 'B:ありがとうございます。祖父[そふ]が 使[つか]って いた カメラなんです。'], 'Was sagt B über die Kamera?', ['Der Großvater hat sie früher benutzt.', 'B hat sie gestern gekauft.', 'Sie gehört einem Freund.', 'Sie war sehr teuer.']);
  H(15, 5, 'volitional', ['A:荷物[にもつ]が 多[おお]いね。一[ひと]つ 持[も]とうか。'], ANSWER, ['うん、ありがとう。', 'うん、多[おお]かったよ。', 'ううん、持[も]って いないよ。', 'うん、一[ひと]つ 買[か]おう。']);
  H(15, 6, 'teoku', ['A:旅行[りょこう]の 前[まえ]に、何[なに]を して おきますか。'], ANSWER, ['ホテルを 予約[よやく]して おきます。', '旅行[りょこう]は 楽[たの]しかったです。', 'ホテルに 泊[と]まりました。', '昨日[きのう] 帰[かえ]りました。']);

  // ======================= Lektion 16 =======================
  G(16, 1, 'te-ageru-kureru-morau', '雨[あめ]の 日[ひ]に、隣[となり]の 人[ひと]が 傘[かさ]を 貸[か]して（　）。', ['くれました', 'あげました', 'もらいました', 'なりました'], 'An einem Regentag hat mir mein Nachbar einen Schirm geliehen.');
  G(16, 2, 'te-ageru-kureru-morau', '私[わたし]は 友達[ともだち]（　）パソコンを 直[なお]して もらいました。', ['に', 'が', 'を', 'は'], null, '〜てもらう: Wer hilft, steht mit に.');
  G(16, 3, 'te-itadakemasenka', '「先生[せんせい]、私[わたし]の 発表[はっぴょう]を（　）いただけませんか。」「ええ、いいですよ。」', ['聞[き]いて', '聞[き]きて', '聞[き]く', '聞[き]いた']);
  G(16, 4, 'te-itadakemasenka', '「ねえ、辞書[じしょ]を 貸[か]して（　）？」「うん、いいよ。」', ['くれない', 'あげない', 'いただかない', 'ほしくない'], 'Leihst du mir mal dein Wörterbuch? (zu einer Freundin)');
  G(16, 5, 'to-ii', '今度[こんど]の 休[やす]みに 国[くに]に（　）といいんですが。', ['帰[かえ]れる', '帰[かえ]れて', '帰[かえ]った', '帰[かえ]ろう'], 'Ich hoffe, ich kann in den nächsten Ferien nach Hause fahren.');
  G(16, 6, 'to-ii', '「来週[らいしゅう]から 新[あたら]しい 仕事[しごと]を 始[はじ]めるんです。」「そうですか。会社[かいしゃ]の 人[ひと]が 親切[しんせつ]（　）いいですね。」', ['だと', 'と', 'なと', 'でと'], null, 'な-Adjektiv + だ + といい.');
  G(16, 7, 'toki', '町[まち]が にぎやか（　）時[とき]、うちで ゆっくり 休[やす]みます。', ['な', 'の', 'だ', 'で'], null, 'な-Adjektiv + な + 時.');
  G(16, 8, 'toki', 'うちに（　）時[とき]、だれも いませんでした。', ['帰[かえ]った', '帰[かえ]る', '帰[かえ]って', '帰[かえ]り'], 'Als ich nach Hause gekommen war, war niemand da.', 'Schon passiert → Vergangenheit vor 時.');
  G(16, 9, 'te-sumimasen', '「メールを（　）ごめん。」「ううん、大丈夫[だいじょうぶ]。」', ['書[か]かなくて', '書[か]かないくて', '書[か]きなくて', '書[か]かなて'], null, 'Nicht getan: ない → なくて.');
  G(16, 10, 'toki', '＿＿ ＿＿ ★ ＿＿ 電話[でんわ]が ありました。', ['入[はい]って いる', 'に', 'お風呂[ふろ]', '時[とき]'], 'Als ich gerade in der Badewanne war, kam ein Anruf.');
  H(16, 1, 'te-ageru-kureru-morau', ['A:いい 写真[しゃしん]ですね。だれが 撮[と]ったんですか。', 'B:隣[となり]の 人[ひと]に 撮[と]って もらいました。'], 'Wer hat das Foto gemacht?', ['die Person neben B', 'B selbst', 'A', 'Bs Schwester']);
  H(16, 2, 'te-itadakemasenka', ['A:すみません、漢字[かんじ]が 読[よ]めないので、ひらがなで 書[か]いて いただけませんか。', 'B:ええ、いいですよ。'], 'Worum bittet A?', ['es in Hiragana zu schreiben', 'die Kanji vorzulesen', 'langsamer zu sprechen', 'einen Stift zu leihen']);
  H(16, 3, 'to-ii', ['A:明日[あした]から 北海道[ほっかいどう]に 行[い]くんです。'], ANSWER, ['そうですか。おいしい 魚[さかな]が 食[た]べられると いいですね。', 'そうですか。楽[たの]しかったですね。', 'いいえ、北海道[ほっかいどう]じゃないです。', '北海道[ほっかいどう]に 行[い]って すみませんでした。']);
  H(16, 4, 'toki', ['A:言葉[ことば]が 分[わ]からない 時[とき]、どう しますか。', 'B:自分[じぶん]で 調[しら]べます。それから、先生[せんせい]に 聞[き]きます。'], 'Was macht B zuerst?', ['selbst nachschlagen', 'die Lehrerin fragen', 'Freunde anrufen', 'das Wort aufschreiben']);
  H(16, 5, 'te-sumimasen', ['A:昨日[きのう]、映画[えいが]に 一緒[いっしょ]に 行[い]けなくて ごめん。', 'B:ううん、大丈夫[だいじょうぶ]。どうしたの？', 'A:妹[いもうと]が 病気[びょうき]で、病院[びょういん]に 連[つ]れて いったんだ。'], 'Warum konnte A gestern nicht kommen?', ['A hat die Schwester ins Krankenhaus gebracht.', 'A war selbst krank.', 'A hat verschlafen.', 'A musste arbeiten.']);
  H(16, 6, 'te-ageru-kureru-morau', ['A:うれしそうですね。どう したんですか。', 'B:ルームメイトが 晩[ばん]ご飯[はん]を おごって くれたんです。'], 'Warum freut sich B?', ['Der Mitbewohner hat B das Abendessen spendiert.', 'B hat für den Mitbewohner gekocht.', 'B hat eine neue Wohnung gefunden.', 'Der Mitbewohner hat das Zimmer geputzt.']);

  // ======================= Lektion 17 =======================
  G(17, 1, 'soudesu-hearsay', 'ニュースに よると、昨日[きのう] 大[おお]きい 火事[かじ]が（　）。', ['あったそうです', 'ありそうです', 'あってそうです', 'ありましたそうです'], 'Laut den Nachrichten gab es gestern einen großen Brand.');
  G(17, 2, 'soudesu-hearsay', 'メアリーさんの 新[あたら]しい 家[いえ]は とても（　）そうです。', ['きれいだ', 'きれい', 'きれいな', 'きれいで'], 'Ich habe gehört, dass Marys neues Haus sehr schön ist.', 'Hörensagen: な-Adjektiv + だそうです.');
  G(17, 3, 'tte', '「けんさん、来[く]る？」「ううん、今日[きょう]は アルバイトが（　）。」', ['あるんだって', 'あるだって', 'ありって', 'あってって'], 'Er sagt, er hat heute Nebenjob.');
  G(17, 4, 'tara', '日曜日[にちようび]に 天気[てんき]が（　）、バーベキューを しませんか。', ['よかったら', 'いいだったら', 'よくたら', 'いいたら']);
  G(17, 5, 'tara', '「お金持[かねも]ち（　）、何[なに]を 買[か]いたいですか。」「大[おお]きい 家[いえ]を 買[か]いたいです。」', ['だったら', 'かったら', 'なたら', 'のたら'], null, 'Nomen + だったら.');
  G(17, 6, 'nakutemoii', '「この 本[ほん]は 今日[きょう] 返[かえ]さなければ いけませんか。」「いいえ、（　）。来週[らいしゅう]でも いいですよ。」', ['返[かえ]さなくても いいです', '返[かえ]しては いけません', '返[かえ]さなければ いけません', '返[かえ]した ほうが いいです']);
  G(17, 7, 'mitai', 'けんさんの 車[くるま]が ありませんね。もう（　）みたいです。', ['帰[かえ]った', '帰[かえ]って', '帰[かえ]り', '帰[かえ]りました'], 'Er ist anscheinend schon nach Hause gefahren.');
  G(17, 8, 'maeni', '友[とも]だちの 家[いえ]に（　）前[まえ]に、ケーキを 買[か]いました。', ['行[い]く', '行[い]った', '行[い]って', '行[い]き'], null, 'Vor 前に steht immer die Wörterbuchform.');
  G(17, 9, 'tekara', '＿＿ ＿＿ ★ ＿＿ 食[た]べましょう。', ['帰[かえ]って', 'お父[とう]さん', 'が', 'から'], 'Essen wir, nachdem Papa nach Hause gekommen ist.');
  G(17, 10, 'nakutemoii', '＿＿ ＿＿ ★ ＿＿ いいです。', ['起[お]きなくて', '明日[あした]は', '早[はや]く', 'も'], 'Morgen muss ich nicht früh aufstehen.');
  H(17, 1, 'soudesu-hearsay', ['A:天気予報[てんきよほう]を 見[み]ましたか。', 'B:ええ。週末[しゅうまつ]は 雨[あめ]だそうです。', 'A:じゃあ、キャンプは やめましょう。'], 'Warum fällt das Camping aus?', ['Es soll regnen.', 'Es soll schneien.', 'B muss arbeiten.', 'A ist krank.']);
  H(17, 2, 'tara', ['A:週末[しゅうまつ] 暇[ひま]だったら、いっしょに 映画[えいが]を 見[み]ませんか。'], ANSWER, ['いいですね。見[み]たいです。', 'ええ、暇[ひま]でした。', 'はい、昨日[きのう] 見[み]ました。', 'いいえ、映画[えいが]じゃないです。']);
  H(17, 3, 'nakutemoii', ['A:明日[あした]の パーティーに 何[なに]か 持[も]って いかなければ いけませんか。', 'B:いいえ、何[なに]も 持[も]って こなくても いいですよ。'], 'Was stimmt?', ['A muss nichts mitbringen.', 'A soll Getränke mitbringen.', 'A darf nicht kommen.', 'Die Party fällt aus.']);
  H(17, 4, 'mitai', ['A:けんさん、元気[げんき]が ないですね。', 'B:ええ。彼女[かのじょ]と 別[わか]れたみたいです。'], 'Was vermutet B?', ['Ken hat sich von seiner Freundin getrennt.', 'Ken ist erkältet.', 'Ken hat seine Arbeit verloren.', 'Ken hat schlechte Noten.']);
  H(17, 5, 'tekara', ['A:毎朝[まいあさ] 何[なに]を しますか。', 'B:犬[いぬ]と 散歩[さんぽ]してから、シャワーを 浴[あ]びます。それから 朝[あさ]ご飯[はん]を 食[た]べます。'], 'Was macht B zuerst?', ['mit dem Hund spazieren gehen', 'duschen', 'frühstücken', 'zur Arbeit gehen']);
  H(17, 6, 'tte', ['A:ゆいさん、今日[きょう] 来[く]る？', 'B:ううん。頭[あたま]が 痛[いた]いから、家[いえ]で 寝[ね]てるって。'], 'Warum kommt Yui nicht?', ['Sie hat Kopfschmerzen.', 'Sie hat Bauchschmerzen.', 'Sie muss arbeiten.', 'Sie hat es vergessen.']);

  // ======================= Lektion 18 =======================
  G(18, 1, 'transitivity', 'あ、財布[さいふ]が（　）よ。', ['落[お]ちました', '落[お]としました', '落[お]とします', '落[お]としています'], 'Oh, das Portemonnaie ist heruntergefallen!');
  G(18, 2, 'transitivity', '寒[さむ]いから、ヒーター（　）つけて ください。', ['を', 'が', 'に', 'で'], null, 'つける ist transitiv: 〜をつける.');
  G(18, 3, 'jidoushi-teiru', '「この パソコンを 使[つか]っても いいですか。」「すみません、それは（　）。」', ['壊[こわ]れています', '壊[こわ]しています', '壊[こわ]します', '壊[こわ]れましょう'], 'Der ist kaputt.');
  G(18, 4, 'teshimau', '急[いそ]いで いたので、バスに 帽子[ぼうし]を（　）。', ['忘[わす]れてしまいました', '忘[わす]れたしまいました', '忘[わす]れるしまいました', '忘[わす]れしまいました'], 'Weil ich es eilig hatte, habe ich leider meinen Hut im Bus vergessen.');
  G(18, 5, 'teshimau', 'あ、スカートを（　）。どうしよう。', ['汚[よご]しちゃった', '汚[よご]れちゃった', '汚[よご]しじゃった', '汚[よご]すちゃった'], null, 'Mit を steht das transitive Verb: 汚す → 汚しちゃった.');
  G(18, 6, 'to', 'この 薬[くすり]を（　）と、眠[ねむ]く なります。', ['飲[の]む', '飲[の]んだ', '飲[の]んで', '飲[の]み'], null, 'Vor と steht immer das Präsens.');
  G(18, 7, 'to', 'アルバイトが（　）、電話[でんわ]して ください。', ['終[お]わったら', '終[お]わると', '終[お]わりながら', '終[お]わりたら'], 'Ruf mich bitte an, wenn der Nebenjob zu Ende ist.', 'Nach と steht keine Bitte – dafür nimmt man たら.');
  G(18, 8, 'nagara', '母[はは]は いつも 歌[うた]を（　）ながら、料理[りょうり]します。', ['歌[うた]い', '歌[うた]う', '歌[うた]って', '歌[うた]った']);
  G(18, 9, 'ba-yokatta', 'お腹[なか]が 痛[いた]いです。アイスクリームを 三[みっ]つも（　）よかったです。', ['食[た]べなければ', '食[た]べれば', '食[た]べないば', '食[た]べないと'], 'Hätte ich bloß nicht drei Eis gegessen.');
  G(18, 10, 'ba-yokatta', '＿＿ ＿＿ ★ ＿＿ よかったです。', ['相談[そうだん]', '友[とも]だち', 'に', 'すれば'], 'Ich hätte einen Freund um Rat fragen sollen.');
  H(18, 1, 'jidoushi-teiru', ['A:あの 店[みせ]は もう 開[あ]いて いますか。', 'B:いいえ、まだ 閉[し]まって います。十時[じゅうじ]に 開[あ]きますよ。'], 'Was stimmt?', ['Das Geschäft öffnet um zehn.', 'Das Geschäft ist schon offen.', 'Das Geschäft schließt um zehn.', 'Das Geschäft öffnet heute nicht.']);
  H(18, 2, 'teshimau', ['A:元気[げんき]が ないね。どうしたの？', 'B:彼女[かのじょ]に もらった 時計[とけい]を なくしちゃったんだ。'], 'Was ist passiert?', ['B hat die Uhr von seiner Freundin verloren.', 'B hat sich mit seiner Freundin gestritten.', 'B hat die Verabredung vergessen.', 'B hat eine Uhr kaputt gemacht.']);
  H(18, 3, 'to', ['A:すみません、トイレは どこですか。', 'B:ここを まっすぐ 行[い]くと、右[みぎ]に ありますよ。'], 'Wo ist die Toilette?', ['geradeaus und dann rechts', 'geradeaus und dann links', 'gleich hier links', 'im Gebäude nebenan']);
  H(18, 4, 'nagara', ['A:いつ 漢字[かんじ]を 勉強[べんきょう]しますか。', 'B:毎朝[まいあさ]、朝[あさ]ご飯[はん]を 食[た]べながら 覚[おぼ]えます。'], 'Wann lernt B Kanji?', ['beim Frühstück', 'im Zug', 'vor dem Schlafengehen', 'in der Mittagspause']);
  H(18, 5, 'ba-yokatta', ['A:昨日[きのう]の パーティーは とても 楽[たの]しかったですよ。', 'B:そうですか。私[わたし]も 行[い]けば よかったです。'], 'Was meint B?', ['B bereut, nicht hingegangen zu sein.', 'B war auch auf der Party.', 'B fand die Party langweilig.', 'B geht morgen hin.']);
  H(18, 6, 'transitivity', ['A:この 部屋[へや]は ちょっと 暗[くら]いですね。'], ANSWER, ['じゃあ、電気[でんき]を つけましょう。', 'じゃあ、電気[でんき]が つけましょう。', 'じゃあ、電気[でんき]を 消[け]しましょう。', 'じゃあ、電気[でんき]が 消[き]えましょう。']);

  // ======================= Lektion 19 =======================
  G(19, 1, 'sonkeigo', '「社長[しゃちょう]は 昨日[きのう] 何[なに]を（　）か。」「天[てん]ぷらです。」', ['召[め]し上[あ]がりました', '召[め]し上[あ]がいました', 'お食[た]べました', 'ご覧[らん]になりました'], 'Was hat der Firmenchef gestern gegessen? (ehrerbietig)');
  G(19, 2, 'sonkeigo', '部長[ぶちょう]は 明日[あした] アメリカに（　）。', ['いらっしゃいます', 'いらっしゃります', 'おっしゃいます', '召[め]し上[あ]がります'], null, 'いらっしゃる hat die ます-Form いらっしゃいます.');
  G(19, 3, 'o-ni-naru', '社長[しゃちょう]は 駅[えき]まで お歩[ある]き（　）。', ['になりました', 'になさいました', 'をしました', 'がなりました'], 'Der Firmenchef ist zu Fuß zum Bahnhof gegangen. (ehrerbietig)', 'お + Verbstamm + になる.');
  G(19, 4, 'o-kudasai', 'この 紙[かみ]に 電話[でんわ]番号[ばんごう]を（　）ください。', ['お書[か]き', 'お書[か]く', 'お書[か]いて', 'ご書[か]き'], null, 'お + Verbstamm + ください.');
  G(19, 5, 'tekurete-arigatou', '＿＿ ＿＿ ★ ＿＿ ありがとう。', ['見[み]せて', '旅行[りょこう]の', '写真[しゃしん]を', 'くれて'], 'Danke, dass du mir die Reisefotos gezeigt hast.');
  G(19, 6, 'te-yokatta', '財布[さいふ]が（　）よかったですね。', ['見[み]つかって', '見[み]つかった', '見[み]つかり', '見[み]つかるて']);
  G(19, 7, 'hazu', '弟[おとうと]は 高校生[こうこうせい]だから、明日[あした]も 学校[がっこう]に 行[い]く（　）。', ['はずです', 'のはずです', 'なはずです', 'だはずです'], null, 'Verb in der Kurzform + はずです, ohne の oder な.');
  G(19, 8, 'o-go', '「（　）も お仕事[しごと]を していらっしゃいますか。」「いいえ、妻[つま]は 大学院生[だいがくいんせい]です。」', ['奥様[おくさま]', '妻[つま]', 'お妻[つま]', 'ご主人[しゅじん]'], null, 'Die Frau des anderen heißt höflich 奥様, die eigene 妻.');
  G(19, 9, 'hazu', '彼[かれ]は ＿＿ ＿＿ ★ ＿＿ です。', ['卒業[そつぎょう]する', '来年[らいねん]', '大学[だいがく]を', 'はず'], 'Er müsste nächstes Jahr die Uni abschließen.');
  H(19, 1, 'sonkeigo', ['A:すみません、社長[しゃちょう]は いらっしゃいますか。', 'B:いいえ。部長[ぶちょう]と 銀行[ぎんこう]に いらっしゃいました。'], 'Wo ist der Firmenchef?', ['Er ist mit dem Abteilungsleiter zur Bank gegangen.', 'Er ist allein zur Bank gegangen.', 'Er ist mit dem Abteilungsleiter im Restaurant.', 'Er ist in seinem Büro.']);
  H(19, 2, 'o-kudasai', ['A:皆[みな]さん、この 電車[でんしゃ]は 次[つぎ]の 駅[えき]までです。次[つぎ]の 駅[えき]で お降[お]りください。'], 'Was sollen die Fahrgäste tun?', ['an der nächsten Station aussteigen', 'im Zug sitzen bleiben', 'eine Fahrkarte kaufen', 'an dieser Station einsteigen']);
  H(19, 3, 'tekurete-arigatou', ['A:昨日[きのう]は 駅[えき]で 一時間[いちじかん]も 待[ま]ってくれて ありがとう。', 'B:大丈夫[だいじょうぶ]。本[ほん]を 読[よ]んでいたから。'], 'Wofür bedankt sich A?', ['B hat eine Stunde am Bahnhof gewartet.', 'B hat A zum Bahnhof gebracht.', 'B hat A ein Buch geliehen.', 'B hat eine Stunde lang mit A gelernt.']);
  H(19, 4, 'te-yokatta', ['A:旅行[りょこう]は どうでしたか。', 'B:天気[てんき]が よくて よかったです。でも、ホテルは ちょっと 高[たか]かったです。'], 'Worüber ist B froh?', ['über das gute Wetter', 'über das günstige Hotel', 'über das gute Essen', 'über die kurze Reise']);
  H(19, 5, 'hazu', ['A:メアリーさん、遅[おそ]いですね。', 'B:ええ。六時[ろくじ]に 来[く]る はずでしたが、まだ アルバイトが 終[お]わらないんです。'], 'Was stimmt?', ['Mary sollte um sechs kommen, arbeitet aber noch.', 'Mary ist um sechs gekommen.', 'Mary kommt nicht, weil sie krank ist.', 'Marys Nebenjob fängt um sechs an.']);
  H(19, 6, 'o-go', ['A:お子[こ]さんは おいくつですか。'], ANSWER, ['六歳[ろくさい]です。', 'はい、お子[こ]さんです。', 'お六歳[ろくさい]です。', 'いいえ、元気[げんき]です。'], 'Über das eigene Kind spricht man ohne お.');

  // ======================= Lektion 20 =======================
  G(20, 1, 'kenjougo', '初[はじ]めまして。グエンと（　）。どうぞ よろしく お願[ねが]いします。', ['申[もう]します', 'おっしゃいます', '参[まい]ります', 'いただきます'], null, 'Den eigenen Namen nennt man bescheiden mit 申します.');
  G(20, 2, 'kenjougo', '「お兄[にい]さんは いらっしゃいますか。」「すみません、兄[あに]は 今[いま]（　）。」', ['おりません', 'いらっしゃいません', 'なさいません', '申[もう]しません'], null, 'Über die eigene Familie spricht man bescheiden: いる → おる.');
  G(20, 3, 'o-suru', '「冷[つめ]たい お茶[ちゃ]を（　）。」「ありがとうございます。」', ['お持[も]ちします', 'お持[も]ちになります', 'お持[も]つします', 'お持[も]ってします'], 'Ich bringe Ihnen kalten Tee. (bescheiden)', 'お + Verbstamm + する für das eigene Tun.');
  G(20, 4, 'naide', '昨日[きのう]は シャワーを（　）寝[ね]てしまいました。', ['浴[あ]びないで', '浴[あ]びなかったで', '浴[あ]びるないで', '浴[あ]びらないで'], 'Gestern bin ich eingeschlafen, ohne zu duschen.');
  G(20, 5, 'kadouka', '＿＿ ＿＿ ★ ＿＿ わかりません。', ['来[く]る', 'パーティーに', 'だれが', 'か'], 'Ich weiß nicht, wer zur Party kommt.');
  G(20, 6, 'kadouka', 'この 店[みせ]で 返品[へんぴん]できる（　）聞[き]いてみましょう。', ['かどうか', 'どうか', 'かどう', 'だかどうか'], 'Fragen wir mal, ob man in diesem Laden etwas zurückgeben kann.');
  G(20, 7, 'toiu', '「ゆめ」（　）アニメを 見[み]たことが ありますか。', ['という', 'といって', 'というの', 'をいう']);
  G(20, 8, 'yasui-nikui', 'この 字[じ]は 小[ちい]さすぎて、（　）です。', ['読[よ]みにくい', '読[よ]みやすい', '読[よ]むにくい', '読[よ]んでにくい'], null, 'Verbstamm + にくい.');
  G(20, 9, 'toiu', '昨日[きのう] ＿＿ ＿＿ ★ ＿＿ 来[き]ました。', ['人[ひと]', '「ケン」', 'という', 'が'], 'Gestern ist jemand namens „Ken“ gekommen.');
  H(20, 1, 'kenjougo', ['A:すみません、チョコレートは ありますか。', 'B:申[もう]し訳[わけ]ありません。今日[きょう]は もう ございません。明日[あした]の 朝[あさ]は ございます。'], 'Was sagt B?', ['Heute gibt es keine Schokolade mehr, aber morgen früh.', 'Schokolade gibt es nur heute.', 'Der Laden verkauft keine Schokolade.', 'Die Schokolade ist dort drüben.']);
  H(20, 2, 'o-suru', ['A:すみません、日本語[にほんご]の 教室[きょうしつ]は どこですか。', 'B:三階[さんがい]でございます。ご案内[あんない]しましょうか。', 'A:はい、お願[ねが]いします。'], 'Was bietet B an?', ['A zum Klassenzimmer zu führen', 'A Japanisch beizubringen', 'A eine Karte zu zeichnen', 'den Lehrer zu rufen']);
  H(20, 3, 'naide', ['A:どうして 遅[おく]れたんですか。', 'B:電車[でんしゃ]の 時間[じかん]を 調[しら]べないで 来[き]てしまったんです。すみません。'], 'Warum kam B zu spät?', ['B hat die Zugzeiten nicht nachgesehen.', 'Der Zug ist nicht gekommen.', 'B hat verschlafen.', 'B hat die Fahrkarte vergessen.']);
  H(20, 4, 'kadouka', ['A:この バスが 空港[くうこう]に 行[い]くかどうか わかりますか。'], ANSWER, ['ええ、行[い]きますよ。', 'いいえ、バスです。', 'はい、空港[くうこう]かどうかです。', 'ええ、飛行機[ひこうき]で 来[き]ました。']);
  H(20, 5, 'toiu', ['A:昨日[きのう]、「みずうみ」という 映画[えいが]を 見[み]ました。', 'B:へえ、どんな 映画[えいが]ですか。', 'A:カナダに 住[す]んでいる 家族[かぞく]の 話[はなし]です。'], 'Worum geht es in dem Film?', ['um eine Familie, die in Kanada lebt', 'um einen See in Japan', 'um eine Reise nach Kanada', 'um zwei Freunde aus Kanada']);
  H(20, 6, 'yasui-nikui', ['A:新[あたら]しい 携帯[けいたい]は どうですか。', 'B:軽[かる]いですけど、大[おお]きくて ちょっと 使[つか]いにくいんです。'], 'Was sagt B über das neue Handy?', ['Es ist leicht, aber unpraktisch zu bedienen.', 'Es ist schwer, aber gut zu bedienen.', 'Es ist klein und praktisch.', 'Es ist leicht und gut zu bedienen.']);

  // ======================= Lektion 21 =======================
  G(21, 1, 'passive', '私[わたし]は 弟[おとうと]に カメラを（　）。', ['壊[こわ]されました', '壊[こわ]しました', '壊[こわ]れました', '壊[こわ]して います'], 'Mein kleiner Bruder hat mir die Kamera kaputt gemacht.');
  G(21, 2, 'passive', '知[し]らない 人[ひと]（　）ノートを 取[と]られました。', ['に', 'を', 'へ', 'で'], null, 'Wer es tut, steht beim Passiv mit に.');
  G(21, 3, 'tearu', '教室[きょうしつ]に 写真[しゃしん]が 貼[は]って（　）。', ['あります', 'います', 'おきます', 'ください'], null, 'Transitives Verb + てある: Jemand hat es so gemacht.');
  G(21, 4, 'tearu', '「晩[ばん]ご飯[はん]は どう しますか。」「もう（　）ありますよ。」', ['作[つく]って', '作[つく]った', '作[つく]り', '作[つく]る']);
  G(21, 5, 'aidani', '母[はは]が 料理[りょうり]を して いる（　）、宿題[しゅくだい]を しました。', ['間[あいだ]に', '前[まえ]に', '後[あと]で', 'までに']);
  G(21, 6, 'adj-suru', '今[いま]、電話[でんわ]を して います。テレビの 音[おと]を（　）して ください。', ['小[ちい]さく', '小[ちい]さい', '小[ちい]さいに', '小[ちい]さくに'], null, 'い-Adjektiv: い wird zu く vor する.');
  G(21, 7, 'tehoshii', 'ルームメイト（　）電気[でんき]を 消[け]して ほしいです。', ['に', 'を', 'へ', 'で'], 'Ich möchte, dass mein Mitbewohner das Licht ausmacht.');
  G(21, 8, 'tehoshii', '私[わたし]は 子供[こども]に 優[やさ]しい 人[ひと]に（　）です。', ['なって ほしい', 'なり ほしい', 'なる ほしい', 'なって たい'], 'Ich möchte, dass mein Kind ein netter Mensch wird.');
  G(21, 9, 'passive', '母[はは]に ＿＿ ＿＿ ★ ＿＿。', ['を', '大切[たいせつ]な', '漫画[まんが]', '捨[す]てられました'], 'Meine Mutter hat meine wichtigen Mangas weggeworfen.');
  G(21, 10, 'aidani', '父[ちち]が ＿＿ ＿＿ ★ ＿＿、ゲームを しました。', ['間[あいだ]', '寝[ね]て', 'いる', 'に'], 'Während mein Vater schlief, habe ich ein Spiel gespielt.');
  H(21, 1, 'passive', ['A:元気[げんき]が ないですね。どうしたんですか。', 'B:昨日[きのう]、電車[でんしゃ]で 携帯[けいたい]を 盗[ぬす]まれたんです。'], 'Was ist B passiert?', ['Im Zug wurde B das Handy gestohlen.', 'B hat das Handy im Zug vergessen.', 'B ist im Zug eingeschlafen.', 'B hat den Zug verpasst.']);
  H(21, 2, 'tearu', ['A:旅行[りょこう]の 準備[じゅんび]は どうですか。', 'B:切符[きっぷ]は もう 買[か]って あります。でも、ホテルは まだ 予約[よやく]して ありません。'], 'Was ist noch nicht erledigt?', ['das Hotel reservieren', 'die Fahrkarten kaufen', 'den Koffer packen', 'Geld abheben']);
  H(21, 3, 'aidani', ['A:私[わたし]が 出[で]かけて いる 間[あいだ]に、だれか 来[き]ましたか。', 'B:ええ、たけしさんが 来[き]ましたよ。明日[あした] また 来[く]るそうです。'], 'Was stimmt?', ['Takeshi war da und kommt morgen wieder.', 'Takeshi hat angerufen.', 'Niemand war da.', 'Takeshi wartet noch.']);
  H(21, 4, 'adj-suru', ['A:この 部屋[へや]、ちょっと 寒[さむ]いですね。', 'B:そうですね。ヒーターを つけて、暖[あたた]かく しましょう。'], 'Was schlägt B vor?', ['das Zimmer zu heizen', 'das Fenster zu öffnen', 'in ein anderes Zimmer zu gehen', 'etwas Warmes zu trinken']);
  H(21, 5, 'tehoshii', ['A:日曜日[にちようび]に 引[ひ]っ越[こ]すんです。手伝[てつだ]って ほしいんですが。'], ANSWER, ['いいですよ。何時[なんじ]に 行[い]きましょうか。', 'いいえ、手伝[てつだ]って くれませんでした。', 'はい、引[ひ]っ越[こ]したいです。', 'ええ、日曜日[にちようび]でした。']);
  H(21, 6, 'passive', ['A:どうして 怒[おこ]って いるんですか。', 'B:姉[あね]に 私[わたし]の ケーキを 全部[ぜんぶ] 食[た]べられたんです。'], 'Warum ist B sauer?', ['Die Schwester hat Bs Kuchen aufgegessen.', 'B darf keinen Kuchen essen.', 'Der Kuchen hat nicht geschmeckt.', 'Die Schwester hat keinen Kuchen gekauft.']);

  // ======================= Lektion 22 =======================
  G(22, 1, 'causative', '母[はは]は 弟[おとうと]に 部屋[へや]を（　）。', ['片付[かたづ]けさせました', '片付[かたづ]けらせました', '片付[かたづ]けせました', '片付[かたづ]けされました'], 'Meine Mutter ließ meinen kleinen Bruder das Zimmer aufräumen.');
  G(22, 2, 'causative', '部長[ぶちょう]は 部下[ぶか]（　）書類[しょるい]を 運[はこ]ばせました。', ['に', 'を', 'が', 'で'], null, 'Wer die Handlung ausführt, steht mit に.');
  G(22, 3, 'causative-teageru', '「この かばん、重[おも]いですね。」「私[わたし]に（　）ください。」', ['持[も]たせて', '持[も]って', '持[も]たれて', '持[も]ちさせて'], 'Lassen Sie mich sie bitte tragen.');
  G(22, 4, 'causative-teageru', '両親[りょうしん]は 私[わたし]に 好[す]きな 仕事[しごと]を させて（　）。', ['くれました', 'あげました', 'もらいました', 'ください'], 'Meine Eltern haben mich eine Arbeit machen lassen, die ich mag.');
  G(22, 5, 'nasai', 'もう 八時[はちじ]ですよ。早[はや]く 学校[がっこう]に（　）なさい。', ['行[い]き', '行[い]く', '行[い]って', '行[い]け'], null, 'ます-Stamm + なさい.');
  G(22, 6, 'ba', 'うちを 早[はや]く（　）、間[ま]に 合[あ]いますよ。', ['出[で]れば', '出[で]るば', '出[で]ば', '出[で]らば'], null, 'る-Verben: る wird zu れば.');
  G(22, 7, 'noni', '朝[あさ] 早[はや]く 起[お]きた（　）、電車[でんしゃ]に 乗[の]り遅[おく]れました。', ['のに', 'なのに', 'ので', 'から'], 'Obwohl ich früh aufgestanden bin, habe ich den Zug verpasst.');
  G(22, 8, 'noyouni', '妹[いもうと]は 赤[あか]ちゃんの（　）よく 寝[ね]ます。', ['ように', 'ような', 'ようだ', 'ようの'], null, 'Vor Verb oder Adjektiv steht のように.');
  G(22, 9, 'causative', '先生[せんせい]は 学生[がくせい]に ＿＿ ＿＿ ★ ＿＿。', ['を', '難[むずか]しい', '本[ほん]', '読[よ]ませました'], 'Der Lehrer ließ die Studenten ein schweres Buch lesen.');
  G(22, 10, 'noni', '一時間前[いちじかんまえ]に ＿＿ ＿＿ ★ ＿＿、まだ 寒[さむ]いです。', ['つけた', 'ヒーター', 'を', 'のに'], 'Obwohl ich die Heizung vor einer Stunde angemacht habe, ist es noch kalt.');
  H(22, 1, 'causative', ['A:子供[こども]の ころ、お母[かあ]さんは 厳[きび]しかったですか。', 'B:ええ。毎日[まいにち] 二時間[にじかん] ピアノを 練習[れんしゅう]させました。'], 'Was stimmt?', ['Bs Mutter ließ B jeden Tag Klavier üben.', 'Bs Mutter übte jeden Tag Klavier.', 'Bs Mutter war nicht streng.', 'B durfte nicht Klavier spielen.']);
  H(22, 2, 'causative-teageru', ['A:この 仕事[しごと]は ちょっと 大変[たいへん]ですよ。だれが しますか。'], ANSWER, ['私[わたし]に させて ください。', 'はい、大変[たいへん]に します。', 'いいえ、だれも しますか。', '私[わたし]は させて くれました。']);
  H(22, 3, 'nasai', ['A:たけし、もう 十時[じゅうじ]ですよ。早[はや]く 寝[ね]なさい。', 'B:でも、まだ 宿題[しゅくだい]が 終[お]わって いないよ。'], 'Warum schläft B noch nicht?', ['Die Hausaufgaben sind noch nicht fertig.', 'B ist nicht müde.', 'B sieht fern.', 'Es ist erst acht Uhr.']);
  H(22, 4, 'ba', ['A:駅[えき]まで どうやって 行[い]けば いいですか。', 'B:あの バスに 乗[の]れば、五分[ごふん]で 着[つ]きますよ。'], 'Was rät B?', ['den Bus zu nehmen', 'zu Fuß zu gehen', 'ein Taxi zu nehmen', 'fünf Minuten zu warten']);
  H(22, 5, 'noni', ['A:昨日[きのう]の レストランは どうでしたか。', 'B:有名[ゆうめい]なのに、お客[きゃく]さんが 少[すく]なかったです。'], 'Was hat B gewundert?', ['Das Lokal ist berühmt, hatte aber wenige Gäste.', 'Das Lokal war teuer und voll.', 'Das Lokal ist nicht bekannt, aber voll.', 'Das Essen war zu scharf.']);
  H(22, 6, 'noyouni', ['A:どんな 人[ひと]に なりたいですか。', 'B:祖母[そぼ]のような 優[やさ]しい 人[ひと]に なりたいです。'], 'Was möchte B?', ['so nett werden wie die Großmutter', 'die Großmutter besuchen', 'bei der Großmutter wohnen', 'einen netten Menschen heiraten']);

  // ======================= Lektion 23 =======================
  G(23, 1, 'causative-passive', '私[わたし]は 兄[あに]に ごみを（　）。', ['捨[す]てさせられました', '捨[す]てました', '捨[す]てらされました', '捨[す]てされました'], 'Mein älterer Bruder hat mich gezwungen, den Müll wegzuwerfen.');
  G(23, 2, 'causative-passive', 'お酒[さけ]を たくさん（　）、気分[きぶん]が 悪[わる]く なりました。', ['飲[の]まされて', '飲[の]めされて', '飲[の]みされて', '飲[の]むされて'], 'Man hat mich gezwungen, viel zu trinken, und mir wurde schlecht.');
  G(23, 3, 'temo', '（　）、毎日[まいにち] 走[はし]ります。', ['疲[つか]れて いても', '疲[つか]れて いたら', '疲[つか]れて いるので', '疲[つか]れて いると'], 'Auch wenn ich müde bin, laufe ich jeden Tag.');
  G(23, 4, 'temo', 'この 映画[えいが]は 子供[こども]（　）わかります。', ['でも', 'ても', 'くても', 'だっても'], 'Diesen Film verstehen auch Kinder.', 'Nomen + でも.');
  G(23, 5, 'koto-ni-suru', '来年[らいねん]、会社[かいしゃ]を やめる（　）しました。', ['ことに', 'ことが', 'ことで', 'のに'], 'Ich habe beschlossen, nächstes Jahr in der Firma aufzuhören.');
  G(23, 6, 'koto-ni-shiteiru', '「毎朝[まいあさ] 早[はや]いですね。」「ええ、六時[ろくじ]に 起[お]きる ことに（　）。」', ['して います', 'あります', 'います', 'きます'], null, 'Feste Regel: ことにしています.');
  G(23, 7, 'made', '会議[かいぎ]が（　）まで、コーヒーを 飲[の]んで いました。', ['始[はじ]まる', '始[はじ]まった', '始[はじ]まって', '始[はじ]まります'], null, 'Vor まで steht die Wörterbuchform, auch bei Vergangenheit.');
  G(23, 8, 'kata', 'この 楽器[がっき]の（　）方[かた]を 教[おし]えて ください。', ['弾[ひ]き', '弾[ひ]く', '弾[ひ]いて', '弾[ひ]いた'], null, 'Vor 方 steht der ます-Stamm.');
  G(23, 9, 'causative-passive', '父[ちち]に ＿＿ ＿＿ ★ ＿＿。', ['を', '古[ふる]い', '車[くるま]', '洗[あら]わされました'], 'Mein Vater hat mich gezwungen, das alte Auto zu waschen.');
  G(23, 10, 'kata', '＿＿ ＿＿ ★ ＿＿ わかりません。', ['読[よ]み方[かた]', '漢字[かんじ]', 'の', 'が'], 'Ich weiß nicht, wie man das Kanji liest.');
  H(23, 1, 'causative-passive', ['A:昨日[きのう]は 遅[おそ]かったですね。', 'B:ええ、部長[ぶちょう]に 十時[じゅうじ]まで 残業[ざんぎょう]させられたんです。'], 'Warum war B gestern so spät?', ['B musste bis zehn Überstunden machen.', 'B hat den Zug verpasst.', 'B war mit Freunden essen.', 'B hat verschlafen.']);
  H(23, 2, 'temo', ['A:明日[あした] 雨[あめ]が 降[ふ]ったら、試合[しあい]は ありませんか。', 'B:いいえ、雨[あめ]が 降[ふ]っても ありますよ。'], 'Was stimmt?', ['Das Spiel findet auch bei Regen statt.', 'Bei Regen fällt das Spiel aus.', 'Morgen regnet es bestimmt nicht.', 'Das Spiel war schon gestern.']);
  H(23, 3, 'koto-ni-suru', ['A:夏休[なつやす]みは 何[なに]を しますか。', 'B:国[くに]に 帰[かえ]りたかったんですが、飛行機[ひこうき]が 高[たか]いので、日本[にほん]に いる ことに しました。'], 'Was hat B entschieden?', ['in Japan zu bleiben', 'nach Hause zu fliegen', 'mit dem Schiff zu fahren', 'in den Ferien zu arbeiten']);
  H(23, 4, 'koto-ni-shiteiru', ['A:いつも 歩[ある]いて 来[き]ますね。', 'B:ええ。近[ちか]いから、バスに 乗[の]らない ことに して いるんです。'], 'Was macht B grundsätzlich?', ['zu Fuß kommen statt mit dem Bus', 'mit dem Bus kommen', 'mit dem Fahrrad kommen', 'sich abholen lassen']);
  H(23, 5, 'made', ['A:何時[なんじ]まで ここに いますか。', 'B:母[はは]が 迎[むか]えに 来[く]るまで います。'], 'Wie lange bleibt B?', ['bis die Mutter B abholt', 'bis B die Mutter anruft', 'bis zehn Uhr', 'bis der Bus kommt']);
  H(23, 6, 'kata', ['A:すみません、切符[きっぷ]の 買[か]い方[かた]が わからないんですが。'], ANSWER, ['じゃあ、教[おし]えましょう。', 'はい、切符[きっぷ]を 買[か]いました。', 'いいえ、買[か]わないで ください。', 'ええ、切符[きっぷ]じゃ ないです。']);

  // Genki II gesamt: nimmt alle Fragen der Lektionen 13–23 (siehe exam-logic.js bankFor)
})(window.EXAM_BANK);
