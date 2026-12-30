/* Nihongo Techō – gezeichnete Merkbilder zu einzelnen Wörtern (Wunsch von Heike): das Bild greift auf, was im Wort steckt.
   Neues Bild = ein Eintrag in PICS; zugeordnet wird über die Schreibung, egal aus welcher Quelle das Wort kommt. */
'use strict';
(function (App) {
  const O = '#7A5548', DARK = '#5A4038';
  const st = (w) => `stroke="${O}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"`;
  const p = (d, fill, w = 4) => `<path d="${d}" fill="${fill}" ${st(w)}/>`;
  const ln = (d, c = O, w = 4) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

  // Möhre, deren Wurzel sich unten in zwei Beine teilt – wie die beiden Striche von 人
  const ninjin = `<svg viewBox="0 0 220 270" role="img" aria-label="Gezeichnete Möhre mit Armen und zwei Beinen, die wie das Kanji 人 dasteht">
    <ellipse cx="110" cy="256" rx="74" ry="7" fill="${O}" opacity=".16"/>
    ${p('M106 74C82 70 62 52 58 28C80 28 100 44 108 70Z', '#8CCB8A')}${p('M114 74C138 70 158 52 162 28C140 28 120 44 112 70Z', '#8CCB8A')}${p('M110 76C94 56 94 26 110 8C126 26 126 56 110 76Z', '#A9DDA0')}
    ${ln('M110 64V26M96 60C88 54 78 46 72 40M124 60C132 54 142 46 148 40', '#5FA765', 3)}
    ${ln('M70 128C52 132 38 122 30 106M30 106L20 104M30 106L31 95', O, 13)}${ln('M150 128C168 132 182 122 190 106M190 106L200 104M190 106L189 95', O, 13)}
    ${ln('M70 128C52 132 38 122 30 106M30 106L20 104M30 106L31 95', '#FF9F57', 6)}${ln('M150 128C168 132 182 122 190 106M190 106L200 104M190 106L189 95', '#FF9F57', 6)}
    ${p('M110 72C142 66 160 84 157 112C154 140 146 160 150 184C153 206 164 226 174 242C178 250 170 256 162 252C138 240 120 214 110 188C100 214 82 240 58 252C50 256 42 250 46 242C56 226 67 206 70 184C74 160 66 140 63 112C60 84 78 66 110 72Z', '#FF9F57')}
    ${ln('M76 92C80 86 86 83 92 82', '#fff', 5)}
    ${ln('M66 146H82M154 152H140M70 172H80M151 178H138M74 208L84 214M146 214L137 220', '#E07F38', 3.5)}
    <ellipse cx="82" cy="124" rx="8" ry="5" fill="#FF8FB0" opacity=".85"/><ellipse cx="138" cy="124" rx="8" ry="5" fill="#FF8FB0" opacity=".85"/>
    <circle cx="95" cy="114" r="5.5" fill="${DARK}"/><circle cx="125" cy="114" r="5.5" fill="${DARK}"/><circle cx="97" cy="112" r="1.9" fill="#fff"/><circle cx="127" cy="112" r="1.9" fill="#fff"/>
    ${ln('M103 124Q110 132 117 124', DARK, 3.5)}</svg>`;

  const PICS = [
    {
      id: 'ninjin', kana: 'にんじん', kanji: ['', '人参'], svg: ninjin, big: '人', word: '人参[にんじん]', title: 'Die Möhre mit den zwei Beinen',
      text: 'In 人参 steckt 人, der Mensch. So hieß zuerst der Ginseng, weil seine gegabelte Wurzel wie ein kleiner Mensch aussieht. Die Möhre hat den Namen später übernommen.',
    },
  ];
  const find = (it) => PICS.find((x) => it && x.kana === it.kana && x.kanji.includes(it.kanji || ''));
  App.wordPics = {
    PICS, find,
    box: (it) => {
      const x = find(it);
      return x ? `<div class="section-title">Merkbild</div><div class="card word-pic"><div class="word-pic-art">${x.svg}</div><div class="word-pic-txt"><div class="word-pic-big" lang="ja" aria-hidden="true">${x.big}</div><b>${App.esc(x.title)}</b> <span lang="ja">${App.jp.ruby(x.word)}</span><p>${App.esc(x.text)}</p></div></div>` : '';
    },
  };
})(window.App = window.App || {});
