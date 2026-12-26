/* Nihongo Techō – gezeichnete Avatare fürs Gruppenforum (Auswahl in ⋯ › Mein Avatar, Speicherform „d:<Kennung>:<Farbe>“ in js/forum-logic.js).
   Zehn eigene Zeichnungen, sechs kommen aus den Stickern (js/ink-kawaii.js). Browser: App.forumAvatars, Node: module.exports */
'use strict';
(function (root) {
  const kawaii = typeof module !== 'undefined' && module.exports ? require('./ink-kawaii.js') : root.App.inkKawaii;
  const O = '#7A5548', DARK = '#5A4038';
  const ROSE = '#FF8FA3', PINK = '#FFC2D9', YEL = '#FFD76A', MINT = '#A8E6CF', LILA = '#B9B5F0', SKY = '#CFEBFF', CREAM = '#FFFDF8';
  const n1 = (v) => +v.toFixed(1);
  // Umriss etwas kräftiger als bei den Stickern: im Forum sind die Bilder nur 26 px groß
  const p = (d, fill, more = '') => `<path d="${d}" fill="${fill}" stroke="${O}" stroke-width="3.5" stroke-linejoin="round" stroke-linecap="round"${more ? ' ' + more : ''}/>`;
  const ln = (d, c = O, w = 3) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
  const dot = (x, y, r, fill) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"/>`;
  const circ = (cx, cy, r) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0Z`;
  const turn = (n, fn) => Array.from({ length: n }, (_, i) => fn(n1((i * 360) / n))).join('');
  const at = (cx, cy, r, deg) => `${n1(cx + r * Math.cos((deg * Math.PI) / 180))} ${n1(cy + r * Math.sin((deg * Math.PI) / 180))}`;

  // Fächer: Kreisausschnitt um den Griff, sechs Falten
  const FAN = [-160, -136, -112, -88, -64, -40, -20];
  const sector = (r1, r2) => `M${at(50, 74, r2, -162)}A${r2} ${r2} 0 0 1 ${at(50, 74, r2, -18)}L${at(50, 74, r1, -18)}A${r1} ${r1} 0 0 0 ${at(50, 74, r1, -162)}Z`;
  // Ahornblatt: Spitzen und Buchten um die Blattmitte, eine Hälfte gespiegelt
  const LEAF = [[50, 6], [58, 28], [76, 16], [72, 38], [94, 40], [77, 54], [84, 72], [62, 67], [50, 72]];
  const MAPLE = 'M' + LEAF.concat(LEAF.slice(1, -1).reverse().map(([x, y]) => [100 - x, y])).map((q) => q.join(' ')).join('L') + 'Z';

  const DRAWN = {
    suzu: ln('M42 28L30 44M58 28L70 44', ROSE, 6) + p(circ(50, 61, 30), YEL) + p('M20.5 56Q50 66 79.5 56L79.5 64Q50 75 20.5 64Z', '#FFE9A8')
      + ln('M50 80V90', O, 4) + dot(50, 79, 4.5, O) + ln('M31 46Q35 40 41 37', '#fff', 4.5)
      + p('M50 21C40 2 16 5 20 21C23 34 43 31 50 24C57 31 77 34 80 21C84 5 60 2 50 21Z', ROSE) + p(circ(50, 22, 6), PINK),
    omamori: ln('M50 26C34 14 40 5 50 5C60 5 66 14 50 26', '#fff', 7) + ln('M50 26C34 14 40 5 50 5C60 5 66 14 50 26', ROSE, 4)
      + p('M24 40L38 24H62L76 40V86Q76 92 70 92H30Q24 92 24 86Z', ROSE) + p('M37 48H63V82H37Z', CREAM)
      + turn(5, (a) => `<ellipse cx="50" cy="58.5" rx="4.4" ry="6" fill="${ROSE}" transform="rotate(${a} 50 65)"/>`) + dot(50, 65, 3, YEL)
      + ln('M50 33L39 39M50 33L61 39', '#fff', 5) + dot(50, 33, 5, '#fff'),
    temari: p(circ(50, 50, 40), LILA) + turn(6, (a) => `<path d="M50 50C38 38 40 20 50 12C60 20 62 38 50 50Z" fill="${PINK}" stroke="${O}" stroke-width="2.5" transform="rotate(${a} 50 50)"/>`)
      + turn(6, (a) => `<path d="M50 50V23" stroke="#fff" stroke-width="3.5" stroke-linecap="round" transform="rotate(${a} 50 50)"/>`) + p(circ(50, 50, 7), YEL),
    sensu: p(sector(14, 47), '#FFB3C7') + p(sector(14, 27), CREAM) + FAN.slice(1, -1).map((a) => ln(`M${at(50, 74, 5, a)}L${at(50, 74, 47, a)}`, O, 2)).join('')
      + ln(`M50 74L${at(50, 74, 16, -162)}M50 74L${at(50, 74, 16, -18)}`, O, 3.5) + dot(24, 48, 4, '#fff') + dot(50, 37, 4, '#fff') + dot(76, 48, 4, '#fff') + p(circ(50, 75, 5), YEL),
    teruteru: ln('M50 14V3', O, 3) + p('M40 48C36 66 26 80 14 86Q24 95 34 88Q42 96 50 88Q58 96 66 88Q76 95 86 86C74 80 64 66 60 48Z', '#fff') + p(circ(50, 34, 22), '#fff')
      + dot(42, 33, 3.6, DARK) + dot(58, 33, 3.6, DARK) + ln('M45 41Q50 46 55 41', DARK, 3) + dot(35, 40, 3.6, PINK) + dot(65, 40, 3.6, PINK)
      + ln('M37 55Q50 61 63 55', '#6BA9DD', 6) + ln('M55 59L60 72', '#6BA9DD', 5),
    kingyo: p('M30 14H70L67 22C84 30 92 44 92 57C92 78 74 91 50 91C26 91 8 78 8 57C8 44 16 30 33 22Z', '#F4FBFF')
      + `<path d="M13 44Q31 38 50 44T87 44C93 66 78 88 50 88C22 88 7 66 13 44Z" fill="#A9D8F5"/>`
      + p('M62 63C72 50 84 54 82 63C84 73 72 77 62 66Z', '#FF9A62') + p('M22 64C28 49 52 48 66 64C52 80 28 79 22 64Z', '#FF7A4D')
      + dot(34, 61, 3.8, DARK) + ln('M45 57Q49 64 45 71', '#FFD0B0', 3) + dot(24, 48, 2.8, '#fff') + dot(31, 39, 2.2, '#fff'),
    tsubaki: p('M36 66C18 60 5 72 4 92C22 96 40 90 44 74Z', '#8CCB8A') + p('M64 66C82 60 95 72 96 92C78 96 60 90 56 74Z', '#8CCB8A')
      + turn(5, (a) => p(circ(50, 26, 17), '#F2647C', `transform="rotate(${a} 50 45)"`)) + p(circ(50, 45, 12), YEL)
      + turn(6, (a) => `<circle cx="50" cy="38.5" r="2.2" fill="#fff" transform="rotate(${a} 50 45)"/>`),
    momiji: ln('M50 60C50 78 52 86 58 94', O, 5) + p(MAPLE, '#FF8A5C') + ln('M50 70V24M50 66L68 28M50 66L32 28M50 68L82 44M50 68L18 44', '#FFD0A8', 3),
    chou: p('M48 48C36 16 10 10 8 28C6 48 28 56 48 52Z', LILA) + p('M52 48C64 16 90 10 92 28C94 48 72 56 52 52Z', LILA)
      + p('M48 52C28 52 16 64 22 78C30 92 46 78 49 58Z', PINK) + p('M52 52C72 52 84 64 78 78C70 92 54 78 51 58Z', PINK)
      + dot(24, 31, 6, '#fff') + dot(76, 31, 6, '#fff') + dot(33, 71, 4.5, '#fff') + dot(67, 71, 4.5, '#fff')
      + ln('M49 34C46 22 42 18 36 16M51 34C54 22 58 18 64 16', O, 3) + ln('M50 38V74', O, 7),
    fukurou: p('M20 14C30 22 38 20 50 20C62 20 70 22 80 14C84 28 86 42 86 56C86 78 72 92 50 92C28 92 14 78 14 56C14 42 16 28 20 14Z', '#D9B48F')
      + p('M50 58C64 58 70 68 68 78C64 87 58 89 50 89C42 89 36 87 32 78C30 68 36 58 50 58Z', CREAM) + ln('M42 71L46 75L50 71L54 75L58 71M46 81L50 85L54 81', '#D9B48F', 3)
      + p(circ(34, 43, 15), CREAM) + p(circ(66, 43, 15), CREAM) + dot(36, 44, 7, DARK) + dot(64, 44, 7, DARK) + dot(38, 41, 2.4, '#fff') + dot(66, 41, 2.4, '#fff')
      + p('M44 50H56L50 60Z', '#FFB347'),
  };
  // Reihenfolge = Reihenfolge in der Auswahl; sticker = Kennung in js/ink-kawaii.js
  const LIST = [
    ['suzu', 'Glöckchen'], ['omamori', 'Glücksbringer'], ['temari', 'Temari-Ball'], ['sensu', 'Fächer'],
    ['kranich', 'Kranich', 1], ['neko', 'Glückskatze', 1], ['daruma', 'Daruma', 1], ['kokeshi', 'Kokeshi', 1],
    ['tsubaki', 'Kamelie'], ['momiji', 'Ahornblatt'], ['chou', 'Schmetterling'], ['kingyo', 'Goldfisch'],
    ['fukurou', 'Eule'], ['teruteru', 'Teru-teru-bōzu'], ['schirm', 'Schirm', 1], ['shiba', 'Shiba', 1],
  ].map(([id, label, sticker]) => ({ id, label, sticker: !!sticker }));
  const byId = new Map(LIST.map((x) => [x.id, x]));
  const svg = (id) => {
    const x = byId.get(id);
    if (!x) return '';
    return `<svg viewBox="0 0 100 100" aria-hidden="true">${x.sticker ? kawaii.motif(id) : DRAWN[id]}</svg>`;
  };
  const P = { LIST, svg };
  if (typeof module !== 'undefined' && module.exports) module.exports = P; else root.App.forumAvatars = P;
})(this);
