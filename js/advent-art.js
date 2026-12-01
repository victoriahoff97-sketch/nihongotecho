/* Nihongo Techō – Adventskalender: das Winterbild (Fuji bei Nacht, See, Dorf, Weihnachtsmann vor dem Mond).
   Wird als SVG-Text erzeugt – mit festem Zufall (seed), damit das Bild auf jedem Gerät gleich aussieht. */
'use strict';
(function (App) {
  const W = 1600, H = 1000;
  const rnd = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  const f = (n) => Math.round(n * 10) / 10;
  const pts = (a) => a.map(([x, y]) => `${f(x)},${f(y)}`).join(' ');

  // ---------- Fuji ----------
  const FX = 790, FTOP = 250, FH = 470;
  const fdx = (t) => 66 + 640 * Math.pow(t, 1.75); // hohl geschwungene Flanken: oben steil, unten flach
  const fpt = (u, t) => [FX + u * fdx(t), FTOP + FH * t];

  const fuji = (r) => {
    const out = [];
    const body = [];
    for (let i = 0; i <= 40; i++) body.push(fpt(-1, i / 40));
    for (let i = 40; i >= 0; i--) body.push(fpt(1, i / 40));
    out.push(`<polygon points="${pts(body)}" fill="url(#adv-fuji)"/>`);
    out.push(`<polygon points="${pts(body)}" fill="url(#adv-fujiV)"/>`);
    // Schneekappe mit Rinnen (Schnee reicht in den Furchen weiter hinunter)
    const N = 120, edge = [];
    for (let i = 0; i <= N; i++) {
      const u = -1 + (2 * i) / N;
      let t = 0.36 + 0.05 * Math.sin(u * 5.3) + 0.03 * Math.sin(u * 13 + 1);
      t += i % 2 ? 0.03 + r() * 0.1 : r() * 0.02;
      if (Math.abs(u) > 0.92) t -= 0.06 * (Math.abs(u) - 0.92) / 0.08;
      edge.push(fpt(u, Math.min(0.66, t)));
    }
    const top = [];
    for (let i = 0; i <= 12; i++) { const u = -1 + i / 6; top.push([FX + u * 66, FTOP + (i % 3 === 1 ? 3 : 0) + (i === 5 || i === 8 ? 5 : 0)]); }
    const leftSide = [], rightSide = [];
    for (let i = 0; i <= 10; i++) leftSide.push(fpt(-1, (edge[0][1] - FTOP) / FH * i / 10));
    for (let i = 10; i >= 0; i--) rightSide.push(fpt(1, (edge[N][1] - FTOP) / FH * i / 10));
    const snow = [...top, ...rightSide.reverse(), ...edge.slice().reverse(), ...leftSide.reverse()];
    out.push(`<clipPath id="adv-snowclip"><polygon points="${pts(snow)}"/></clipPath>`);
    out.push(`<polygon points="${pts(snow)}" fill="url(#adv-snow)"/>`);
    // Grate und Furchen: feine Linien vom Gipfel nach unten
    const ridges = [];
    for (let k = 0; k < 46; k++) {
      const u = -0.98 + r() * 1.96, t1 = 0.3 + r() * 0.22, seg = [];
      for (let s = 0; s <= 8; s++) { const t = 0.02 + (t1 - 0.02) * (s / 8); const [x, y] = fpt(u + (r() - 0.5) * 0.012, t); seg.push([x, y]); }
      const shade = u > 0 ? 'rgba(70,90,150,.45)' : 'rgba(120,140,195,.38)';
      ridges.push(`<polyline points="${pts(seg)}" fill="none" stroke="${shade}" stroke-width="${f(0.5 + r() * 1.1)}" opacity=".7"/>`);
    }
    out.push(`<g clip-path="url(#adv-snowclip)">${ridges.join('')}<polygon points="${pts(snow)}" fill="url(#adv-snowShade)"/></g>`);
    // dunkle Rillen unterhalb der Schneegrenze (Lava-Rinnen, Wald)
    const low = [];
    for (let k = 0; k < 90; k++) {
      const u = -0.97 + r() * 1.94, t0 = 0.45 + r() * 0.2, t1 = t0 + 0.08 + r() * 0.25, seg = [];
      for (let s = 0; s <= 5; s++) seg.push(fpt(u, t0 + (t1 - t0) * (s / 5)));
      low.push(`<polyline points="${pts(seg)}" fill="none" stroke="rgba(${u > 0 ? '12,18,40,.35' : '40,55,100,.3'})" stroke-width="${f(0.8 + r() * 2.2)}"/>`);
    }
    out.push(`<g>${low.join('')}</g>`);
    return out.join('');
  };

  // ---------- Bäume ----------
  // Tanne in Schichten, jede Schicht mit Schneelast; scale = Höhe in px
  const fir = (r, x, y, h, dark = '#10271f', mid = '#1b3f33', snowC = '#f2f6ff', shadeC = '#aebfe2') => {
    const tiers = Math.max(6, Math.round(h / 16)), w = h * 0.4, parts = [];
    parts.push('<rect x="' + f(x - h * 0.02) + '" y="' + f(y - h * 0.12) + '" width="' + f(h * 0.04) + '" height="' + f(h * 0.13) + '" fill="#24170f"/>');
    for (let i = 0; i < tiers; i++) {
      const tt = i / tiers, ty = y - h * 0.06 - h * 0.92 * tt, tw = w * Math.pow(1 - tt, 1.05) * (0.85 + r() * 0.3) + 4, th = h * 0.92 / tiers * 2.2;
      // Zweig-Schicht: von der Spitze schräg nach außen, unten hängende, unregelmäßige Zweigspitzen
      for (const side of [-1, 1]) {
        const tips = 3 + Math.round(r() * 2), pp = [[x, ty - th]];
        for (let j = 0; j <= tips; j++) {
          const k = 1 - j / tips, bx = x + side * tw * k, by = ty - th * 0.08 * k + (j % 2 ? -th * (0.12 + r() * 0.12) : th * (0.05 + r() * 0.12));
          pp.push([bx + side * (r() - 0.5) * 4, by]);
        }
        pp.push([x, ty - th * 0.2]);
        parts.push('<polygon points="' + pts(pp) + '" fill="' + (side > 0 ? dark : mid) + '"/>');
        // Schneepolster auf dem Zweig, nicht durchgehend
        const n = 1 + Math.round(r() * 2);
        for (let q = 0; q < n; q++) {
          const a = 0.15 + r() * 0.7, sx = x + side * tw * a, sy = ty - th * (1 - a) * 0.95 + th * 0.05, sw = tw * (0.18 + r() * 0.22), sh = th * (0.12 + r() * 0.1);
          parts.push('<ellipse cx="' + f(sx) + '" cy="' + f(sy) + '" rx="' + f(sw) + '" ry="' + f(sh) + '" transform="rotate(' + f(side * (20 + r() * 12)) + ' ' + f(sx) + ' ' + f(sy) + ')" fill="' + (side > 0 ? shadeC : snowC) + '"/>');
        }
      }
    }
    parts.push('<path d="M' + f(x) + ' ' + f(y - h * 1.02) + ' l' + f(-h * 0.03) + ' ' + f(h * 0.07) + ' l' + f(h * 0.06) + ' 0z" fill="' + snowC + '"/>');
    return parts.join('');
  };
  // ---------- Festschmuck ----------
  const BULBS = ['#ff5a5a', '#ffd24a', '#5ad1ff', '#7dff8a', '#ff8ad8', '#ffb347'];
  const BAUBLES = ['#d42a3a', '#e8b23a', '#2f6fd6', '#b02ad4', '#e85a2a', '#c9c9d6'];
  // Lichter-Ebene: die blinkenden Kerne der Lampen, in drei Gruppen (nur drei Animationen statt Hunderten)
  let LIT = [[], [], []];
  const lit = (x, y, c, s, d) => { LIT[Math.floor(d * 10) % 3].push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(s)}" fill="${c}"/>`); return ''; };
  const bulb = (x, y, c, s, d) => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 3.2)}" fill="${c}" opacity=".3"/><circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 0.7)}" fill="${c}" opacity=".55"/>` + lit(x, y, c, s, d);
  // hängende Lichterkette zwischen zwei Punkten
  const lights = (r, x1, y1, x2, y2, sag, n, s = 2.2) => {
    const o = [`<path d="M${f(x1)} ${f(y1)} Q${f((x1 + x2) / 2)} ${f((y1 + y2) / 2 + sag * 2)} ${f(x2)} ${f(y2)}" stroke="#1a1410" stroke-width=".8" fill="none" opacity=".7"/>`];
    for (let i = 1; i < n; i++) {
      const t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * t * (1 - t) * (x1 + x2) / 2 + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * ((y1 + y2) / 2 + sag * 2) + t * t * y2;
      o.push(bulb(x, y + 1.5, BULBS[i % BULBS.length], s, r() * 3));
    }
    return o.join('');
  };
  const star = (x, y, s) => {
    const p = [];
    for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? s * 0.42 : s; p.push([x + Math.cos(a) * rr, y + Math.sin(a) * rr]); }
    return `<circle cx="${f(x)}" cy="${f(y)}" r="${f(s * 2.4)}" fill="url(#adv-starGlow)"/><polygon points="${pts(p)}" fill="url(#adv-gold)" stroke="#fff3c0" stroke-width="${f(s * 0.06)}"/>`;
  };
  // Schmuck für eine Tanne aus fir(): Lichterketten in Bögen, Kugeln, Stern auf der Spitze
  const deck = (r, x, y, h) => {
    const w = h * 0.4, o = [];
    const half = (tt) => w * Math.pow(1 - tt, 1.05) * 0.82;
    const yAt = (tt) => y - h * 0.06 - h * 0.92 * tt;
    for (let g = 0; g < 5; g++) {
      const t1 = 0.1 + g * 0.17, t2 = t1 + 0.09;
      o.push(lights(r, x - half(t1), yAt(t1), x + half(t2), yAt(t2), h * 0.03, Math.max(5, Math.round(half(t1) / 7)), Math.max(2, h / 150)));
    }
    for (let i = 0; i < Math.round(h / 10); i++) {
      const tt = 0.06 + r() * 0.8, hw = half(tt) * 0.9, bx = x + (r() * 2 - 1) * hw, by = yAt(tt) + r() * 6, br = Math.max(3, h / 60) * (0.8 + r() * 0.5), c = BAUBLES[Math.floor(r() * BAUBLES.length)];
      o.push(`<circle cx="${f(bx)}" cy="${f(by)}" r="${f(br)}" fill="${c}"/><circle cx="${f(bx - br * 0.35)}" cy="${f(by - br * 0.35)}" r="${f(br * 0.32)}" fill="#fff" opacity=".7"/>`);
    }
    o.push(star(x, y - h * 1.03, Math.max(7, h / 22)));
    return `<g>${o.join('')}</g>`;
  };
  const gifts = (x, y, s) => [[0, 0, 22, 18, '#d42a3a', '#f2d16b'], [20, 4, 16, 14, '#2f6fd6', '#ffffff'], [-17, 6, 15, 12, '#2f9a5a', '#ff8ad8'], [8, -13, 13, 13, '#e8b23a', '#d42a3a']]
    .map(([dx, dy, w, hh, c, rb]) => { const bx = x + dx * s, by = y + dy * s - hh * s; return `<rect x="${f(bx)}" y="${f(by)}" width="${f(w * s)}" height="${f(hh * s)}" rx="${f(1.5 * s)}" fill="${c}"/><rect x="${f(bx + w * s / 2 - 1.5 * s)}" y="${f(by)}" width="${f(3 * s)}" height="${f(hh * s)}" fill="${rb}"/><rect x="${f(bx)}" y="${f(by + hh * s * 0.35)}" width="${f(w * s)}" height="${f(2.6 * s)}" fill="${rb}"/><path d="M${f(bx + w * s / 2)} ${f(by)} q${f(-6 * s)} ${f(-6 * s)} ${f(-7 * s)} 0z M${f(bx + w * s / 2)} ${f(by)} q${f(6 * s)} ${f(-6 * s)} ${f(7 * s)} 0z" fill="${rb}"/><path d="M${f(bx)} ${f(by)} h${f(w * s)}" stroke="#fff" stroke-width="${f(2 * s)}" opacity=".85"/>`; }).join('');
  // rote Papierlaternen (Chōchin) an einer Schnur
  const chochin = (r, x1, y1, x2, y2, n) => {
    const o = [`<path d="M${f(x1)} ${f(y1)} Q${f((x1 + x2) / 2)} ${f((y1 + y2) / 2 + 22)} ${f(x2)} ${f(y2)}" stroke="#2a1a14" stroke-width="1" fill="none"/>`];
    for (let i = 1; i < n; i++) {
      const t = i / n, x = (1 - t) * (1 - t) * x1 + 2 * t * (1 - t) * (x1 + x2) / 2 + t * t * x2, y = (1 - t) * (1 - t) * y1 + 2 * t * (1 - t) * ((y1 + y2) / 2 + 22) + t * t * y2;
      o.push(`<ellipse cx="${f(x)}" cy="${f(y + 12)}" rx="16" ry="18" fill="url(#adv-lampGlow)"/><rect x="${f(x - 4)}" y="${f(y + 1)}" width="8" height="3" fill="#1d1410"/><ellipse cx="${f(x)}" cy="${f(y + 11)}" rx="6.5" ry="8" fill="${i % 2 ? '#e2382f' : '#f2a93b'}"/><path d="M${f(x - 6)} ${f(y + 8)} h12 M${f(x - 6.5)} ${f(y + 11)} h13 M${f(x - 6)} ${f(y + 14)} h12" stroke="rgba(90,20,10,.45)" stroke-width=".8"/><rect x="${f(x - 3.5)}" y="${f(y + 18)}" width="7" height="2.5" fill="#1d1410"/>`);
    }
    return o.join('');
  };

  // kleine Tannen-Silhouette für ferne Wälder
  const tinyFir = (x, y, h, c, s) => `<path d="M${f(x)} ${f(y - h)} L${f(x + h * 0.32)} ${f(y)} L${f(x - h * 0.32)} ${f(y)}Z" fill="${c}"/><path d="M${f(x)} ${f(y - h)} L${f(x + h * 0.12)} ${f(y - h * 0.62)} L${f(x - h * 0.12)} ${f(y - h * 0.62)}Z" fill="${s}"/>`;

  // ---------- Häuser ----------
  const house = (r, x, y, w, h, wall = '#3a2a26') => {
    const roofH = h * 0.75, eave = w * 0.14, p = [];
    p.push(`<rect x="${f(x)}" y="${f(y - h)}" width="${f(w)}" height="${f(h)}" fill="${wall}"/>`);
    p.push(`<rect x="${f(x)}" y="${f(y - h)}" width="${f(w * 0.5)}" height="${f(h)}" fill="rgba(255,255,255,.05)"/>`);
    // Fenster mit Shoji-Gitter, warm erleuchtet
    const nw = Math.max(1, Math.round(w / 34));
    for (let i = 0; i < nw; i++) {
      if (r() < 0.2) continue;
      const ww = w / nw * 0.55, wx = x + (w / nw) * (i + 0.22), wy = y - h * 0.78, wh = h * 0.45;
      p.push(`<rect x="${f(wx - 4)}" y="${f(wy - 4)}" width="${f(ww + 8)}" height="${f(wh + 8)}" rx="4" fill="#ffc46a" opacity=".22"/><rect x="${f(wx)}" y="${f(wy)}" width="${f(ww)}" height="${f(wh)}" fill="url(#adv-window)"/>`);
      p.push(`<path d="M${f(wx + ww / 2)} ${f(wy)}v${f(wh)}M${f(wx)} ${f(wy + wh / 2)}h${f(ww)}" stroke="#7a4b2a" stroke-width="1" opacity=".7"/>`);
    }
    // Dach: dunkle Traufe, darauf dicker Schnee mit blauer Schattenseite
    p.push(`<path d="M${f(x - eave)} ${f(y - h + 2)} L${f(x + w / 2)} ${f(y - h - roofH)} L${f(x + w + eave)} ${f(y - h + 2)}Z" fill="#2a2120"/>`);
    p.push(`<path d="M${f(x - eave - 4)} ${f(y - h - 1)} Q${f(x + w * 0.2)} ${f(y - h - roofH * 0.55)} ${f(x + w / 2)} ${f(y - h - roofH - 9)} Q${f(x + w * 0.8)} ${f(y - h - roofH * 0.55)} ${f(x + w + eave + 4)} ${f(y - h - 1)} Q${f(x + w + eave)} ${f(y - h + 7)} ${f(x + w + eave - 8)} ${f(y - h + 4)} L${f(x - eave + 8)} ${f(y - h + 4)} Q${f(x - eave - 4)} ${f(y - h + 7)} ${f(x - eave - 4)} ${f(y - h - 1)}Z" fill="url(#adv-roofsnow)"/>`);
    // Eiszapfen
    for (let i = 0; i < w / 9; i++) if (r() < 0.45) { const ix = x - eave + 8 + r() * (w + eave * 2 - 16); p.push(`<path d="M${f(ix - 1.5)} ${f(y - h + 4)} L${f(ix)} ${f(y - h + 8 + r() * 9)} L${f(ix + 1.5)} ${f(y - h + 4)}Z" fill="#dfe9fb"/>`); }
    // Rauch aus manchen Häusern
    if (r() < 0.45) { const sx = x + w * (0.25 + r() * 0.5), sy = y - h - roofH * 0.6; p.push(`<path d="M${f(sx)} ${f(sy)} c-8 -20 14 -30 4 -52 c-8 -18 12 -26 6 -44" stroke="rgba(220,226,240,.16)" stroke-width="9" fill="none" stroke-linecap="round"/>`); }
    return p.join('');
  };

  // Pagode (fünfstöckig, wie die Chūreitō am Fuji)
  const pagoda = (x, y, s) => {
    const p = [`<rect x="${f(x - 3 * s)}" y="${f(y - 150 * s)}" width="${f(6 * s)}" height="${f(150 * s)}" fill="#3a1c19"/>`];
    for (let i = 0; i < 5; i++) {
      const by = y - i * 26 * s, bw = (34 - i * 4.2) * s, rw = bw + 15 * s;
      p.push(`<rect x="${f(x - bw / 2)}" y="${f(by - 20 * s)}" width="${f(bw)}" height="${f(20 * s)}" fill="#8e2e28"/>`);
      p.push(`<rect x="${f(x - bw / 2 + 3 * s)}" y="${f(by - 15 * s)}" width="${f(bw - 6 * s)}" height="${f(8 * s)}" fill="#ffc874" opacity=".75"/>`);
      p.push(`<path d="M${f(x - rw / 2)} ${f(by - 18 * s)} Q${f(x)} ${f(by - 30 * s)} ${f(x + rw / 2)} ${f(by - 18 * s)} L${f(x + rw / 2 + 4 * s)} ${f(by - 22 * s)} Q${f(x)} ${f(by - 38 * s)} ${f(x - rw / 2 - 4 * s)} ${f(by - 22 * s)}Z" fill="#2b1a19"/>`);
      p.push(`<path d="M${f(x - rw / 2 - 4 * s)} ${f(by - 22 * s)} Q${f(x)} ${f(by - 40 * s)} ${f(x + rw / 2 + 4 * s)} ${f(by - 22 * s)} Q${f(x)} ${f(by - 33 * s)} ${f(x - rw / 2 - 4 * s)} ${f(by - 22 * s)}Z" fill="#f2f6ff"/>`);
    }
    p.push(`<path d="M${f(x)} ${f(y - 150 * s)} v${f(-28 * s)}" stroke="#c9a253" stroke-width="${f(2 * s)}"/>`);
    for (let i = 0; i < 5; i++) p.push(`<circle cx="${f(x)}" cy="${f(y - 152 * s - i * 5 * s)}" r="${f(2.6 * s)}" fill="#c9a253"/>`);
    return p.join('');
  };

  const torii = (x, y, s, mirror) => {
    const c = '#c23a2e', d = '#8f2a22';
    return `<g${mirror ? ` transform="translate(0 ${f(2 * y)}) scale(1 -1)" opacity=".38"` : ''}>
      <rect x="${f(x - 30 * s)}" y="${f(y - 70 * s)}" width="${f(6 * s)}" height="${f(70 * s)}" fill="${c}"/><rect x="${f(x + 24 * s)}" y="${f(y - 70 * s)}" width="${f(6 * s)}" height="${f(70 * s)}" fill="${d}"/>
      <rect x="${f(x - 36 * s)}" y="${f(y - 58 * s)}" width="${f(72 * s)}" height="${f(5 * s)}" fill="${c}"/>
      <path d="M${f(x - 46 * s)} ${f(y - 70 * s)} Q${f(x)} ${f(y - 66 * s)} ${f(x + 46 * s)} ${f(y - 70 * s)} L${f(x + 48 * s)} ${f(y - 77 * s)} Q${f(x)} ${f(y - 72 * s)} ${f(x - 48 * s)} ${f(y - 77 * s)}Z" fill="${c}"/>
      ${mirror ? '' : `<path d="M${f(x - 49 * s)} ${f(y - 77 * s)} Q${f(x)} ${f(y - 72 * s)} ${f(x + 49 * s)} ${f(y - 77 * s)} Q${f(x)} ${f(y - 80 * s)} ${f(x - 49 * s)} ${f(y - 77 * s)}Z" fill="#f4f7ff"/>`}</g>`;
  };

  const lantern = (x, y, s) => `<g><ellipse cx="${f(x)}" cy="${f(y - 30 * s)}" rx="${f(26 * s)}" ry="${f(18 * s)}" fill="url(#adv-lampGlow)"/>
    <rect x="${f(x - 3 * s)}" y="${f(y - 18 * s)}" width="${f(6 * s)}" height="${f(18 * s)}" fill="#7d8192"/><rect x="${f(x - 9 * s)}" y="${f(y - 4 * s)}" width="${f(18 * s)}" height="${f(4 * s)}" fill="#6c7081"/>
    <rect x="${f(x - 7 * s)}" y="${f(y - 34 * s)}" width="${f(14 * s)}" height="${f(14 * s)}" fill="#8a8e9e"/><rect x="${f(x - 4 * s)}" y="${f(y - 31 * s)}" width="${f(8 * s)}" height="${f(8 * s)}" fill="#ffd27a"/>
    <path d="M${f(x - 14 * s)} ${f(y - 34 * s)} L${f(x)} ${f(y - 44 * s)} L${f(x + 14 * s)} ${f(y - 34 * s)}Z" fill="#767a8a"/><path d="M${f(x - 15 * s)} ${f(y - 34 * s)} Q${f(x)} ${f(y - 50 * s)} ${f(x + 15 * s)} ${f(y - 34 * s)} Q${f(x)} ${f(y - 40 * s)} ${f(x - 15 * s)} ${f(y - 34 * s)}Z" fill="#f3f6ff"/></g>`;

  // ---------- Weihnachtsmann: Rentiere + Schlitten als Gegenlicht vor dem Mond ----------
  const deer = (x, y, s, lead) => {
    const c = '#141a33';
    const leg = (d) => `<path d="${d}" stroke="${c}" stroke-width="${f(2.6 * s)}" fill="none" stroke-linecap="round"/>`;
    return `<g transform="translate(${f(x)} ${f(y)}) scale(${s})">
      ${leg('M10 4 q10 6 20 2')}${leg('M7 5 q6 10 14 12')}${leg('M-12 5 q-10 8 -22 4')}${leg('M-9 6 q-6 9 -15 13')}
      <ellipse cx="0" cy="0" rx="17" ry="8" fill="${c}"/><path d="M15 -3 l7 -5 l-1 6z" fill="${c}"/>
      <path d="M-13 -3 q-6 -10 -12 -14" stroke="${c}" stroke-width="7" stroke-linecap="round" fill="none"/>
      <ellipse cx="-27" cy="-18" rx="7" ry="4.5" transform="rotate(-18 -27 -18)" fill="${c}"/>
      <path d="M-24 -22 q2 -9 -3 -15 m2 6 l5 -4 m-4 -1 l-1 -5 M-28 -22 q-4 -8 -11 -11 m5 3 l-1 -6" stroke="${c}" stroke-width="1.5" fill="none" stroke-linecap="round"/>
      ${lead ? '<circle cx="-34" cy="-16" r="2.6" fill="#ff4b4b"/><circle cx="-34" cy="-16" r="7" fill="url(#adv-nose)"/>' : ''}
    </g>`;
  };
  const santa = () => {
    const c = '#141a33';
    const team = [[1010, 196, 0.95, true], [1062, 210, 0.95], [1048, 186, 0.9], [1100, 199, 0.9], [1150, 214, 1.0], [1138, 190, 0.95]];
    return `<g>
      <path d="M1335 262 C1420 300 1500 280 1600 330" stroke="url(#adv-trail)" stroke-width="3" fill="none" stroke-dasharray="1 7" stroke-linecap="round"/>
      <path d="M1335 262 C1430 290 1500 300 1600 360" stroke="url(#adv-trail)" stroke-width="1.6" fill="none" stroke-dasharray="1 10" stroke-linecap="round"/>
      ${[[1360, 270, 2.2], [1395, 279, 1.6], [1440, 288, 1.9], [1490, 294, 1.3], [1530, 306, 1.6], [1575, 318, 1.1]].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="#fff1b5"/>`).join('')}
      <path d="M1022 192 Q1130 196 1232 207 M1040 210 Q1140 214 1232 210" stroke="#c9a253" stroke-width=".9" opacity=".8"/>
      ${team.map(([x, y, s, l]) => deer(x, y, s, l)).join('')}
      <g transform="translate(1225 226) scale(.66)">
        <path d="M66 -8 Q58 -44 80 -56 Q104 -60 108 -30 Q110 -10 98 -6Z" fill="#6b4630"/><path d="M76 -54 q6 -8 12 -2" stroke="#3d2618" stroke-width="3" fill="none"/>
        <path d="M18 -6 Q14 -36 34 -42 Q56 -46 62 -26 L64 -6Z" fill="#b3262f"/>
        <path d="M30 -30 Q16 -30 4 -24" stroke="#b3262f" stroke-width="9" stroke-linecap="round" fill="none"/><circle cx="3" cy="-24" r="4.6" fill="#1d1d24"/>
        <circle cx="36" cy="-52" r="10" fill="#f1c9a8"/><circle cx="31" cy="-52" r="1.5" fill="#2a1a12"/><circle cx="32" cy="-47" r="2.6" fill="#ec9c8c"/>
        <path d="M26 -50 Q22 -30 36 -28 Q48 -30 46 -46 Q40 -42 36 -44 Q30 -42 26 -50Z" fill="#fbfbff"/>
        <path d="M25 -58 Q34 -76 54 -70 Q64 -66 66 -54 Q58 -62 48 -60Z" fill="#c22b34"/><circle cx="66" cy="-52" r="5" fill="#fbfbff"/>
        <rect x="23" y="-62" width="28" height="7" rx="3.5" fill="#fbfbff"/>
        <path d="M0 4 Q2 -12 16 -12 L80 -12 Q96 -10 98 6 L94 30 L14 30 Q0 26 0 4Z" fill="#8e1d27"/>
        <path d="M0 4 Q2 -12 16 -12 L80 -12 Q96 -10 98 6" stroke="#e1b25a" stroke-width="2.6" fill="none"/>
        <path d="M10 12 Q50 20 92 10" stroke="#e1b25a" stroke-width="1.6" fill="none" opacity=".8"/>
        <path d="M-16 42 Q-6 48 10 46 L98 46 Q112 45 112 32" stroke="#e1b25a" stroke-width="3.4" fill="none" stroke-linecap="round"/>
        <path d="M22 30 v16 M78 30 v16" stroke="#e1b25a" stroke-width="2.6"/>
      </g></g>`;
  };

  // ---------- Bild zusammensetzen ----------
  const build = () => {
    const r = rnd(20261201);
    LIT = [[], [], []];
    const o = [];
    o.push(`<svg class="adv-art" viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Verschneite Winterlandschaft: der Fuji bei Nacht über einem See, davor ein Dorf mit Pagode und Torii – vor dem Mond fliegt der Weihnachtsmann mit seinen Rentieren vorbei">
    <defs>
      <linearGradient id="adv-sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#070c24"/><stop offset=".35" stop-color="#142252"/><stop offset=".62" stop-color="#2f4683"/><stop offset=".76" stop-color="#6f7fb2"/><stop offset=".84" stop-color="#b8a9c4"/></linearGradient>
      <radialGradient id="adv-moonHalo"><stop offset="0" stop-color="#fff6dc" stop-opacity=".55"/><stop offset=".35" stop-color="#d9e2ff" stop-opacity=".18"/><stop offset="1" stop-color="#d9e2ff" stop-opacity="0"/></radialGradient>
      <radialGradient id="adv-moon" cx=".42" cy=".4"><stop offset="0" stop-color="#fffdf2"/><stop offset=".7" stop-color="#f6eccb"/><stop offset="1" stop-color="#e6d6aa"/></radialGradient>
      <linearGradient id="adv-fuji" x1="0" y1="0" x2="1" y2="0"><stop offset=".2" stop-color="#5a6ea8"/><stop offset=".5" stop-color="#40528c"/><stop offset=".75" stop-color="#28345f"/></linearGradient>
      <linearGradient id="adv-fujiV" x1="0" y1="0" x2="0" y2="1"><stop offset=".3" stop-color="#0b1230" stop-opacity="0"/><stop offset="1" stop-color="#0b1230" stop-opacity=".55"/></linearGradient>
      <linearGradient id="adv-snow" x1="0" y1="0" x2="1" y2="0"><stop offset=".3" stop-color="#ffffff"/><stop offset=".52" stop-color="#e9effc"/><stop offset=".68" stop-color="#a9b8de"/></linearGradient>
      <linearGradient id="adv-snowShade" x1="0" y1="0" x2="0" y2="1"><stop offset=".25" stop-color="#ffe9d6" stop-opacity=".18"/><stop offset=".6" stop-color="#7f90c8" stop-opacity="0"/><stop offset="1" stop-color="#5d6fa8" stop-opacity=".35"/></linearGradient>
      <linearGradient id="adv-lake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2b3c74"/><stop offset="1" stop-color="#121a3e"/></linearGradient>
      <linearGradient id="adv-ground" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#c3cfea"/><stop offset=".4" stop-color="#e4ebf9"/><stop offset="1" stop-color="#9fb0d6"/></linearGradient>
      <linearGradient id="adv-hill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26355f"/><stop offset="1" stop-color="#141d3c"/></linearGradient>
      <linearGradient id="adv-roofsnow" x1="0" y1="0" x2="1" y2="1"><stop offset=".3" stop-color="#ffffff"/><stop offset="1" stop-color="#b9c7e6"/></linearGradient>
      <linearGradient id="adv-window" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe3a3"/><stop offset="1" stop-color="#ffb35c"/></linearGradient>
      <linearGradient id="adv-trail" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff2b0"/><stop offset="1" stop-color="#fff2b0" stop-opacity="0"/></linearGradient>
      <radialGradient id="adv-lampGlow"><stop offset="0" stop-color="#ffcf7a" stop-opacity=".55"/><stop offset="1" stop-color="#ffcf7a" stop-opacity="0"/></radialGradient>
      <radialGradient id="adv-starGlow"><stop offset="0" stop-color="#fff0a8" stop-opacity=".7"/><stop offset="1" stop-color="#fff0a8" stop-opacity="0"/></radialGradient>
      <linearGradient id="adv-gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff4b8"/><stop offset=".5" stop-color="#f2c442"/><stop offset="1" stop-color="#c98a1c"/></linearGradient>
      <radialGradient id="adv-mist"><stop offset="0" stop-color="#dde3f6"/><stop offset=".55" stop-color="#cfd7f0" stop-opacity=".6"/><stop offset="1" stop-color="#cfd7f0" stop-opacity="0"/></radialGradient>
      <radialGradient id="adv-nose"><stop offset="0" stop-color="#ff6b6b" stop-opacity=".8"/><stop offset="1" stop-color="#ff6b6b" stop-opacity="0"/></radialGradient>
      <radialGradient id="adv-vignette" cx=".5" cy=".45" r=".75"><stop offset=".6" stop-color="#050818" stop-opacity="0"/><stop offset="1" stop-color="#050818" stop-opacity=".55"/></radialGradient>
      <radialGradient id="adv-village" cx=".5" cy=".5"><stop offset="0" stop-color="#ffb866" stop-opacity=".35"/><stop offset="1" stop-color="#ffb866" stop-opacity="0"/></radialGradient>
    </defs>
    <rect width="${W}" height="${H}" fill="url(#adv-sky)"/>`);

    // Milchstraße + Sterne
    o.push(`<g opacity=".5"><ellipse cx="420" cy="150" rx="420" ry="60" transform="rotate(-18 420 150)" fill="url(#adv-mist)" opacity=".35"/><ellipse cx="520" cy="120" rx="260" ry="30" transform="rotate(-18 520 120)" fill="url(#adv-mist)" opacity=".3"/></g>`);
    const stars = [];
    for (let i = 0; i < 340; i++) {
      const x = r() * W, y = Math.pow(r(), 1.5) * 560, rr = r() < 0.93 ? 0.4 + r() * 0.9 : 1.3 + r() * 1.1;
      stars.push(`<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="${r() < 0.15 ? '#ffe9c4' : '#ffffff'}" opacity="${f(0.35 + r() * 0.65)}"${rr > 1.4 ? (r(), '') : ''}/>`);
    }
    o.push(`<g>${stars.join('')}</g>`);
    // funkelnde Sterne mit Strahlen
    [[300, 90], [610, 70], [140, 300], [1450, 90], [930, 60]].forEach(([x, y], i) => o.push(`<g><path d="M${x} ${y - 9} L${x + 1.2} ${y - 1.2} L${x + 9} ${y} L${x + 1.2} ${y + 1.2} L${x} ${y + 9} L${x - 1.2} ${y + 1.2} L${x - 9} ${y} L${x - 1.2} ${y - 1.2}Z" fill="#fff8dc"/></g>`));

    // Mond mit Hof
    o.push(`<circle cx="1265" cy="215" r="260" fill="url(#adv-moonHalo)"/><circle cx="1265" cy="215" r="82" fill="url(#adv-moon)"/>
      <g fill="#d9caa0" opacity=".45"><circle cx="1238" cy="190" r="13"/><circle cx="1290" cy="238" r="9"/><circle cx="1280" cy="180" r="6"/><circle cx="1240" cy="245" r="7"/><circle cx="1302" cy="206" r="4"/></g>`);

    // Weihnachtsmann vor dem Mond
    o.push(santa());

    // ferne Bergketten links und rechts
    const range = (y0, amp, col, seedShift) => {
      const p = [[0, H]];
      for (let x = 0; x <= W; x += 20) p.push([x, y0 - amp * (0.5 + 0.5 * Math.sin(x / 140 + seedShift)) - amp * 0.4 * Math.sin(x / 47 + seedShift * 2) - r() * 6]);
      p.push([W, H]);
      return `<polygon points="${pts(p)}" fill="${col}"/>`;
    };
    o.push(range(620, 70, '#3d4f86', 1));
    o.push(`<g><ellipse cx="800" cy="610" rx="900" ry="40" fill="url(#adv-mist)" opacity=".35"/></g>`);

    // Fuji
    o.push(`<g id="adv-fuji-g">${fuji(r)}</g>`);
    // Wolkenband vor dem Fuß
    o.push(`<g opacity=".75"><ellipse cx="420" cy="560" rx="260" ry="22" fill="url(#adv-mist)" opacity=".55"/><ellipse cx="1120" cy="540" rx="300" ry="20" fill="url(#adv-mist)" opacity=".45"/><ellipse cx="790" cy="640" rx="620" ry="34" fill="url(#adv-mist)" opacity=".5"/></g>`);

    // bewaldete Hügel davor
    const hills = (y0, amp, freq, col, treeC, snowC, count, th) => {
      const ridge = [];
      for (let x = -20; x <= W + 20; x += 10) ridge.push([x, y0 - amp * Math.sin(x / freq) - amp * 0.5 * Math.sin(x / (freq * 0.37) + 1)]);
      const at = (x) => { const i = Math.max(0, Math.min(ridge.length - 1, Math.round((x + 20) / 10))); return ridge[i][1]; };
      const trees = [];
      for (let i = 0; i < count; i++) { const x = r() * W; trees.push(tinyFir(x, at(x) + 4 + r() * 10, th * (0.6 + r() * 0.7), treeC, snowC)); }
      return `<polygon points="${pts([[-20, H], ...ridge, [W + 20, H]])}" fill="${col}"/>${trees.join('')}`;
    };
    o.push(hills(690, 26, 160, '#2a3a68', '#1d2b50', '#c9d5f0', 260, 18));
    o.push(pagoda(290, 652, 0.85));
    o.push(hills(735, 16, 110, '#1b2648', '#121a36', '#b6c4e6', 200, 14));

    // See mit Spiegelung
    o.push(`<rect x="0" y="752" width="${W}" height="80" fill="url(#adv-lake)"/>`);
    o.push(`<clipPath id="adv-lakeclip"><rect x="0" y="752" width="${W}" height="80"/></clipPath>`);
    o.push(`<g clip-path="url(#adv-lakeclip)"><g opacity=".34"><use href="#adv-fuji-g" transform="translate(0 1475) scale(1 -1)"/><circle cx="1265" cy="1290" r="82" fill="#f6eccb" opacity=".7"/></g>
      ${Array.from({ length: 26 }, () => { const x = 1180 + r() * 170, y = 760 + r() * 66; return `<path d="M${f(x)} ${f(y)} h${f(10 + r() * 40)}" stroke="#fff3cc" stroke-width="1" opacity="${f(0.2 + r() * 0.4)}"/>`; }).join('')}
      ${Array.from({ length: 40 }, () => { const x = r() * W, y = 756 + r() * 72; return `<path d="M${f(x)} ${f(y)} h${f(20 + r() * 80)}" stroke="#9fb0de" stroke-width=".8" opacity="${f(0.15 + r() * 0.25)}"/>`; }).join('')}</g>`);
    o.push(torii(1080, 812, 0.9, true));
    o.push(torii(1080, 812, 0.9, false));

    // Ufer + Dorf
    o.push(`<ellipse cx="760" cy="842" rx="480" ry="70" fill="url(#adv-village)"/>`);
    const ground = [[0, H], [0, 826]];
    for (let x = 0; x <= W; x += 20) ground.push([x, 830 - 10 * Math.sin(x / 130) - 6 * Math.sin(x / 41)]);
    ground.push([W, H]);
    o.push(`<polygon points="${pts(ground)}" fill="url(#adv-ground)"/>`);
    // hintere Häuserreihe kleiner, vordere größer
    const back = [], front = [];
    for (let x = 230; x < 1320; x += 58 + r() * 40) back.push(house(r, x, 842 + r() * 6, 44 + r() * 22, 24 + r() * 8, '#33262a'));
    for (let x = 300; x < 1260; x += 120 + r() * 70) { if (x > 960 && x < 1120) continue; front.push(house(r, x, 888 + r() * 10, 70 + r() * 34, 36 + r() * 10)); }
    o.push(back.join(''));
    // bunte Lichterketten über der hinteren Reihe
    o.push(lights(r, 240, 818, 520, 812, 8, 18), lights(r, 520, 812, 800, 820, 9, 18), lights(r, 1130, 818, 1330, 814, 7, 13));
    o.push(front.join(''));
    // Dorfplatz: großer geschmückter Weihnachtsbaum mit Geschenken
    o.push(fir(r, 1040, 906, 170), deck(r, 1040, 906, 170), gifts(1010, 908, 1.1), gifts(1080, 910, 0.95));
    o.push(lights(r, 300, 858, 620, 852, 10, 20), lights(r, 640, 856, 960, 862, 10, 20));
    o.push(chochin(r, 430, 905, 760, 900, 8));
    o.push(lantern(560, 922, 1.1), lantern(870, 930, 1.15), lantern(1180, 918, 1.05));

    // Weg mit Fußspuren
    o.push(`<path d="M700 1000 C730 950 820 935 905 930 C1000 925 1060 915 1110 900" stroke="#f6f9ff" stroke-width="34" fill="none" opacity=".75" stroke-linecap="round"/>`);
    const prints = [];
    for (let i = 0; i < 18; i++) { const t = i / 18, x = 712 + t * 390 + (i % 2 ? 6 : -6), y = 990 - 90 * Math.pow(t, 0.6) + (i % 2 ? 3 : -3); prints.push(`<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(4.5 - t * 2)}" ry="${f(2.6 - t)}" fill="#9fb0d6" opacity=".6"/>`); }
    o.push(prints.join(''));

    // große Tannen links und rechts als Rahmen
    o.push(fir(r, 70, 1010, 520), fir(r, 190, 1020, 380, '#173a32', '#24524a'), deck(r, 190, 1020, 380), gifts(170, 1000, 1.6), fir(r, 1530, 1010, 540), fir(r, 1410, 1020, 360, '#173a32', '#24524a'), deck(r, 1410, 1020, 360), gifts(1395, 1000, 1.5), fir(r, 1300, 1010, 200, '#173a32', '#24524a'), fir(r, 330, 1005, 170, '#173a32', '#24524a'));
    // Schneeverwehungen ganz vorne
    o.push(`<path d="M0 960 Q200 930 420 965 T860 970 T1250 960 T1600 955 L1600 1000 L0 1000Z" fill="#eef3fd"/><path d="M0 980 Q260 960 520 985 T1100 985 T1600 978 L1600 1000 L0 1000Z" fill="#dbe4f6"/>`);

    // fallender Schnee (fest im Bild, in drei Tiefen)
    const flakes = [];
    for (let i = 0; i < 260; i++) { const rr = r() < 0.8 ? 0.8 + r() * 1.4 : 2.2 + r() * 2.2; flakes.push(`<circle cx="${f(r() * W)}" cy="${f(r() * H)}" r="${f(rr)}" fill="#fff" opacity="${f(rr > 2.2 ? 0.55 : 0.4 + r() * 0.5)}"/>`); }
    o.push(`<g>${flakes.join('')}</g>`);
    o.push(`<rect width="${W}" height="${H}" fill="url(#adv-vignette)"/>`);
    o.push('</svg>');
    return o.join('');
  };

  let cache = null, litSvg = '', img = null;
  const svg = () => { if (!cache) { cache = build(); litSvg = `<svg class="adv-lights" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">${LIT.map((g, i) => `<g class="adv-blink adv-b${i}">${g.join('')}</g>`).join('')}</svg>`; } return cache; };
  // Das Bild einmal in ein fertiges Foto (JPEG) umrechnen: danach muss der Browser beim Blinken und Schneien
  // nicht mehr die ganze Landschaft neu zeichnen. Fällt das aus, nimmt die Oberfläche das SVG direkt.
  const image = () => img || (img = new Promise((res, rej) => {
    try {
      const url = URL.createObjectURL(new Blob([svg()], { type: 'image/svg+xml' }));
      const im = new Image();
      im.onload = () => {
        try {
          const c = document.createElement('canvas'); c.width = 2000; c.height = 1250;
          c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
          URL.revokeObjectURL(url);
          c.toBlob((b) => (b ? res(URL.createObjectURL(b)) : rej(new Error('toBlob'))), 'image/jpeg', 0.9);
        } catch (e) { rej(e); }
      };
      im.onerror = () => rej(new Error('SVG lädt nicht'));
      im.src = url;
    } catch (e) { rej(e); }
  }).catch((e) => { img = null; throw e; }));
  App.adventArt = { W, H, svg, lights: () => (svg(), litSvg), image };
})(window.App = window.App || {});
