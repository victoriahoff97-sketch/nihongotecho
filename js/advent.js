/* Nihongo Techō – Adventskalender (1. Dezember bis 6. Januar)
   Einmal pro Saison und Gerät der große Auftritt: kurz warten, Schnee rieselt über die ganze App, dann öffnet sich
   der Kalender langsam als eigenes Fenster. Danach jederzeit über das Geschenk-Symbol oben in der Leiste.
   Inhalte + Logik: js/advent-logic.js · Bild: js/advent-art.js. Ein Fehler hier darf die App nie stören. */
'use strict';
(function (App) {
  if (typeof document === 'undefined') return;
  const L = App.adventLogic, { esc } = App;
  const KEY = 'advent'; // localStorage „nt-advent“
  const now = () => new Date();
  const state = () => L.parse(App.lsGet(KEY), now().getFullYear() - (now().getMonth() === 0 ? 1 : 0));
  const save = (st) => App.lsSet(KEY, JSON.stringify(st));
  const reduced = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  const safe = (fn) => (...a) => { try { return fn(...a); } catch (e) { console.error('Adventskalender:', e); } };

  // ---------- Schnee über der ganzen App ----------
  const snow = (() => {
    let cv = null, ctx = null, flakes = [], raf = 0, level = 0, target = 0, w = 0, h = 0, dpr = 1, last = 0;
    // fünf Flockengrößen einmal vorzeichnen; pro Bild nur noch drawImage (sehr billig)
    const SPR = [1, 1.6, 2.3, 3.1, 4.2].map((r) => {
      const R = Math.ceil(r * 2.6), c = document.createElement('canvas'); c.width = c.height = R * 2;
      const g = c.getContext('2d'), gr = g.createRadialGradient(R, R, 0, R, R, R);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(r / R, 'rgba(255,255,255,.95)'); gr.addColorStop(Math.min(1, r / R + 0.12), 'rgba(255,255,255,.28)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.fillRect(0, 0, R * 2, R * 2);
      return { c, R };
    });
    const size = () => { dpr = Math.min(1.5, window.devicePixelRatio || 1); w = innerWidth; h = innerHeight; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); };
    const make = (top) => { const z = Math.random(); const k = Math.min(4, Math.floor(z * z * 5)); return { x: Math.random() * w, y: top ? -10 - Math.random() * h * 0.3 : Math.random() * h, k, vy: 0.35 + z * 1.25, sway: 0.4 + Math.random() * 1.2, ph: Math.random() * 6.3, a: 0.5 + z * 0.5 }; };
    const frame = (t) => {
      // gleich schnell bei 60 und 120 Hz; nach einem Hänger nicht springen
      const dt = last ? Math.min(3, (t - last) / 16.7) : 1; last = t;
      level += (target - level) * 0.015 * dt;
      ctx.clearRect(0, 0, w, h);
      const n = Math.round(flakes.length * Math.min(1, level)), fade = Math.min(1, level * 1.4);
      for (let i = 0; i < flakes.length; i++) {
        const f = flakes[i];
        f.ph += 0.012 * dt; f.y += f.vy * dt; f.x += Math.sin(f.ph) * f.sway * 0.35 * dt;
        if (f.y > h + 10) { if (i < n) Object.assign(f, make(true)); else continue; }
        const sp = SPR[f.k];
        ctx.globalAlpha = f.a * fade;
        ctx.drawImage(sp.c, f.x - sp.R, f.y - sp.R);
      }
      if (target === 0 && level < 0.02) { cancelAnimationFrame(raf); raf = 0; last = 0; cv.remove(); cv = null; return; }
      raf = requestAnimationFrame(frame);
    };
    const onResize = () => cv && size();
    return {
      start: (amount = 1) => {
        if (reduced()) return;
        target = amount;
        if (!cv) {
          cv = document.createElement('canvas'); cv.className = 'adv-snow'; cv.setAttribute('aria-hidden', 'true');
          document.body.appendChild(cv); ctx = cv.getContext('2d'); size();
          const count = Math.round(Math.min(170, (w * h) / 8000));
          flakes = Array.from({ length: count }, () => make(true));
          removeEventListener('resize', onResize); addEventListener('resize', onResize);
        }
        if (!raf) raf = requestAnimationFrame(frame);
      },
      stop: () => { target = 0; },
    };
  })();

  // ---------- Girlande (Tannenzweige mit Lichtern, Schleifen, Kugeln) ----------
  const garland = () => {
    const W = 1000, swags = 4, sw = W / swags, o = [];
    let seed = 7; const r = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const pt = (k, t) => { const x0 = k * sw, x1 = x0 + sw, cx = x0 + sw / 2; return [(1 - t) * (1 - t) * x0 + 2 * t * (1 - t) * cx + t * t * x1, (1 - t) * (1 - t) * 6 + 2 * t * (1 - t) * 66 + t * t * 6]; };
    const COLS = ['#ff5a5a', '#ffd24a', '#5ad1ff', '#7dff8a', '#ff8ad8', '#ffb347'], lit = [[], [], []];
    for (let k = 0; k < swags; k++) {
      o.push(`<path d="M${k * sw} 6 Q${k * sw + sw / 2} 66 ${(k + 1) * sw} 6" stroke="#173d2c" stroke-width="18" fill="none" stroke-linecap="round"/>`);
      for (let i = 0; i < 70; i++) {
        const [x, y] = pt(k, r()), a = r() * 6.28, len = 6 + r() * 7;
        o.push(`<path d="M${(x - Math.cos(a) * len).toFixed(1)} ${(y - Math.sin(a) * len).toFixed(1)} L${(x + Math.cos(a) * len).toFixed(1)} ${(y + Math.sin(a) * len).toFixed(1)}" stroke="${r() < 0.5 ? '#2c6b4a' : '#1f5139'}" stroke-width="2.2" stroke-linecap="round"/>`);
      }
      for (let i = 0; i < 14; i++) if (r() < 0.25) { const [x, y] = pt(k, r()); o.push(`<circle cx="${x.toFixed(1)}" cy="${(y - 4).toFixed(1)}" r="2.4" fill="#f4f7ff" opacity=".9"/>`); }
      for (let i = 1; i < 8; i++) { const [x, y] = pt(k, i / 8), c = COLS[(i + k) % COLS.length]; o.push(`<circle cx="${x.toFixed(1)}" cy="${(y + 8).toFixed(1)}" r="7" fill="${c}" opacity=".3"/>`); lit[(i + k) % 3].push(`<circle cx="${x.toFixed(1)}" cy="${(y + 8).toFixed(1)}" r="3.4" fill="${c}"/>`); }
      const [bx, by] = pt(k, 0.5);
      const bc = ['#d42a3a', '#e8b23a', '#2f6fd6', '#b02ad4'][k % 4];
      o.push(`<path d="M${bx} ${by + 6} v12" stroke="#c9a253" stroke-width="1.2"/><circle cx="${bx}" cy="${by + 26}" r="9" fill="${bc}"/><circle cx="${bx - 3}" cy="${by + 23}" r="2.8" fill="#fff" opacity=".7"/><rect x="${bx - 3}" y="${by + 15}" width="6" height="3" fill="#c9a253"/>`);
    }
    // Schleifen an den Aufhängepunkten
    for (let k = 0; k <= swags; k++) {
      const x = Math.min(W - 18, Math.max(18, k * sw));
      o.push(`<g transform="translate(${x} 10)"><path d="M0 0 C-22 -16 -26 12 0 2 Z M0 0 C22 -16 26 12 0 2 Z" fill="#c8222f" stroke="#8e1420" stroke-width="1"/><path d="M-2 3 L-10 26 L-4 22 L-1 28Z M2 3 L10 26 L4 22 L1 28Z" fill="#b01d29"/><circle r="4.5" fill="#e0303c"/><path d="M-14 -5 q4 -4 8 -1" stroke="#ff8a8a" stroke-width="1.4" fill="none" opacity=".7"/></g>`);
    }
    return `<svg class="adv-garland" viewBox="0 0 ${W} 100" preserveAspectRatio="none" aria-hidden="true">${o.join('')}</svg><svg class="adv-garland" viewBox="0 0 ${W} 100" preserveAspectRatio="none" aria-hidden="true">${lit.map((g, i) => `<g class="adv-blink adv-b${i}">${g.join('')}</g>`).join('')}</svg>`;
  };

  // ---------- Kalender-Fenster ----------
  const doorHtml = (n, st, d) => {
    const [x, y] = L.SPOTS[n], D = L.DOORS[n - 1];
    const open = st.open.includes(n), can = L.canOpen(n, d);
    const glyph = D.glyph || (D.word.kanji || D.word.kana).replace(/^お(?=[一-龯])/, '').slice(0, 2);
    return `<button type="button" class="adv-door${n === 24 || n === 32 ? ' big' : ''}${n > L.ADVENT ? ' ny' : ''}${open ? ' open' : ''}${can && !open ? ' ready' : ''}" data-n="${n}" style="left:${(x / 16).toFixed(2)}%;top:${(y / 10).toFixed(2)}%"
      aria-label="Türchen ${n > L.ADVENT ? L.dateText(n) : n}${open ? ' (offen)' : can ? '' : ' (noch zu)'}"><span class="adv-in" lang="ja">${esc(glyph)}</span><span class="adv-flap"><b>${L.label(n)}</b></span></button>`;
  };

  const hasVocab = (w) => App.itemsOf('vocab').find((v) => (v.kana || '') === w.kana && (v.kanji || '') === (w.kanji || ''));
  const hasPhrase = (D) => App.itemsOf('phrase').find((p) => L.plain(p.jp || '') === L.plain(D.jp));

  const cardHtml = (n) => {
    const D = L.DOORS[n - 1], w = D.word, v = hasVocab(w), p = hasPhrase(D);
    const wordLabel = `${w.kanji ? `${esc(w.kanji)} (${esc(w.kana)})` : esc(w.kana)}`;
    return `<div class="adv-card" data-card="${n}">
      <div class="adv-card-top"><span class="adv-day">${L.dateText(n)}</span><span class="adv-kind">${D.proverb ? 'Sprichwort 諺' : n > L.ADVENT ? 'Rund um Neujahr 正月' : 'Satz zum Mitnehmen'}</span>
        <button type="button" class="icon-btn" data-speak="${esc(D.jp)}" title="Vorlesen" aria-label="Vorlesen">${App.icon('speak')}</button><button type="button" class="icon-btn" data-adv-x title="Zurück zum Bild" aria-label="Zurück zum Bild">${App.icon('close')}</button></div>
      <div class="adv-jp" lang="ja">${App.jp.ruby(D.jp)}</div>
      <div class="adv-de">${esc(D.de)}</div>
      <p class="adv-note">${esc(D.note)}</p>
      <div class="adv-word"><span class="adv-word-l">Wort des Türchens</span><span lang="ja" class="adv-word-jp">${w.kanji ? App.jp.ruby(App.jp.notate ? App.jp.notate(w.kanji, w.kana) : w.kanji) : esc(w.kana)}</span><span class="adv-word-de">${esc(w.de)}</span></div>
      <div class="adv-actions">
        ${v ? `<a class="btn btn-sm" href="${App.link(v)}" data-adv-go>${App.icon('check')} ${wordLabel} ist schon in deinen Vokabeln</a>` : `<button type="button" class="btn btn-sm btn-primary" data-adv-word="${n}">${App.icon('plus')} ${wordLabel} in meine Vokabeln</button>`}
        ${p ? `<a class="btn btn-sm" href="${App.link(p)}" data-adv-go>${App.icon('check')} Satz ist schon bei deinen Ausdrücken</a>` : `<button type="button" class="btn btn-sm" data-adv-phrase="${n}">${App.icon('plus')} ${D.proverb ? 'Sprichwort' : 'Satz'} als Ausdruck übernehmen</button>`}
      </div></div>`;
  };

  let md = null, artUrl = '';
  // Hintergrundbild vorab fertig rechnen (einmal pro Start, sobald der Kalender in der Saison ist)
  const prepare = () => App.adventArt.image().then((u) => { artUrl = u; return u; });
  const open = safe(({ intro = false, auto = false } = {}) => {
    if (md) return;
    const d = now();
    let st = state();
    st.seen = L.dayKey(d); save(st); // heute schon gezeigt → kein automatisches Öffnen mehr
    const today = L.today(d), lastTurn = today === L.DOORS.length;
    const body = document.createElement('div');
    body.className = 'adv-wrap';
    body.innerHTML = `${garland()}
      <div class="adv-frame"><div class="adv-scroll"><div class="adv-stage"><div class="adv-bg">${artUrl ? `<img class="adv-art" src="${artUrl}" alt="">` : ''}</div>${App.adventArt.lights()}
        <div class="adv-doors">${Array.from({ length: L.count(d) }, (_, i) => doorHtml(i + 1, st, d)).join('')}</div>
        ${intro ? '<div class="adv-curtain l"></div><div class="adv-curtain r"></div><div class="adv-bow"><svg viewBox="0 0 160 120" aria-hidden="true"><defs><linearGradient id="adv-bowg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff1b0"/><stop offset=".5" stop-color="#f0c24a"/><stop offset="1" stop-color="#b07a16"/></linearGradient></defs><path d="M80 58 C40 10 0 18 12 50 C20 74 56 70 80 58Z" fill="url(#adv-bowg)" stroke="#9a6a10" stroke-width="2"/><path d="M80 58 C120 10 160 18 148 50 C140 74 104 70 80 58Z" fill="url(#adv-bowg)" stroke="#9a6a10" stroke-width="2"/><path d="M74 62 L52 116 L64 108 L72 118 L82 66Z M86 62 L108 116 L96 108 L88 118 L78 66Z" fill="url(#adv-bowg)" stroke="#9a6a10" stroke-width="2"/><path d="M30 34 C44 30 60 40 70 52" stroke="#fff6cc" stroke-width="3" fill="none" opacity=".7"/><ellipse cx="80" cy="58" rx="14" ry="12" fill="url(#adv-bowg)" stroke="#9a6a10" stroke-width="2"/></svg></div>' : ''}
      </div></div><div class="adv-pop" hidden></div></div>
      <div class="adv-below"><p class="adv-hint">${today ? (st.open.includes(today) ? lastTurn ? 'Das war das letzte Türchen – auf ein gutes neues Jahr!' : 'Das heutige Türchen ist schon offen – morgen wartet das nächste.' : `Such im Bild das Türchen <b>${L.label(today)}</b> und tippe es an.`) : 'Alle Türchen sind offen – frohe Feiertage!'}${L.lastDays(d) ? ` <span>${lastTurn ? 'Heute ist der letzte Tag, morgen wird der Kalender abgebaut.' : 'Bis 6. Januar geht jeden Tag ein Neujahrs-Türchen auf, danach wird der Kalender abgebaut.'}</span>` : ''}</p></div>`;
    md = App.modal({
      title: '<span class="adv-title-jp" lang="ja">アドベントカレンダー</span> Adventskalender', body, foot: false, wide: true, cls: `advent-modal${intro ? ' adv-intro' : ''}`,
      onClose: () => { md = null; snow.stop(); refreshBtn(); if ((intro || auto) && App.news) setTimeout(() => App.news.boot(), 600); },
    });
    snow.start(intro ? 1 : 0.55);
    if (!artUrl) {
      const bg = body.querySelector('.adv-bg');
      prepare().then((u) => { bg.innerHTML = `<img class="adv-art" src="${u}" alt="">`; }).catch(() => { bg.innerHTML = App.adventArt.svg(); });
    }
    if (intro) setTimeout(() => snow.start(0.55), 9000);
    const below = body.querySelector('.adv-pop');
    const show = (n) => { below.hidden = false; below.innerHTML = cardHtml(n); App.hydrateIcons && App.hydrateIcons(below); below.querySelector('.adv-card').classList.add('in'); };
    const hide = () => { below.hidden = true; below.innerHTML = ''; body.querySelectorAll('.adv-door.sel').forEach((x) => x.classList.remove('sel')); };
    const stage = body.querySelector('.adv-stage');
    // auf schmalen Bildschirmen: Bild verschiebbar, beim Öffnen zum heutigen Türchen schieben
    const sc = body.querySelector('.adv-scroll');
    const focusDoor = (n) => { const el = stage.querySelector(`[data-n="${n}"]`); if (el && sc.scrollWidth > sc.clientWidth) sc.scrollLeft = el.offsetLeft - sc.clientWidth / 2; };
    if (today) requestAnimationFrame(() => focusDoor(today));
    stage.addEventListener('click', safe((e) => {
      const b = e.target.closest('.adv-door'); if (!b) return;
      const n = +b.dataset.n;
      if (!L.canOpen(n, now())) { b.classList.remove('shake'); void b.offsetWidth; b.classList.add('shake'); App.toast(L.waitText(n, now())); return; }
      if (!b.classList.contains('open')) { b.classList.add('open'); b.classList.remove('ready'); st = L.opened(state(), n); save(st); sparkle(b); refreshBtn(); }
      stage.querySelectorAll('.adv-door.sel').forEach((x) => x.classList.remove('sel')); b.classList.add('sel');
      setTimeout(() => show(n), b.classList.contains('open') ? 350 : 0);
    }));
    below.addEventListener('click', safe((e) => {
      const wb = e.target.closest('[data-adv-word]'), pb = e.target.closest('[data-adv-phrase]');
      if (e.target.closest('[data-adv-go]')) { md && md.close(); return; }
      if (e.target.closest('[data-adv-x]') || e.target === below) { hide(); return; }
      if (wb) {
        const n = +wb.dataset.advWord, D = L.DOORS[n - 1], w = D.word;
        App.editItem({ type: 'vocab', single: true, title: 'Aus dem Adventskalender', defaults: { kana: w.kana, kanji: w.kanji, de: w.de, pos: w.pos, source: 'Adventskalender', tags: ['adventskalender'], examples: [{ jp: D.jp, de: D.de }] }, onSaved: () => show(n) });
      }
      if (pb) {
        const n = +pb.dataset.advPhrase, D = L.DOORS[n - 1];
        App.editItem({ type: 'phrase', single: true, title: 'Aus dem Adventskalender', defaults: { jp: D.jp, de: D.de, note: D.note, group: D.proverb ? 'Sprichwörter' : 'Redewendungen', source: 'Adventskalender', tags: ['adventskalender'] }, onSaved: () => show(n) });
      }
    }));
    if (intro) {
      st.intro = true; save(st);
      setTimeout(() => body.classList.add('opening'), 900);
      setTimeout(() => { body.querySelectorAll('.adv-curtain,.adv-bow').forEach((x) => x.remove()); const t = today && stage.querySelector(`[data-n="${today}"]`); if (t) t.classList.add('glow'); }, 5200);
    } else if (today) { const t = stage.querySelector(`[data-n="${today}"]`); if (t && !t.classList.contains('open')) t.classList.add('glow'); }
  });

  // kleiner Sternenregen beim Öffnen eines Türchens
  const sparkle = (b) => {
    if (reduced()) return;
    for (let i = 0; i < 14; i++) {
      const s = document.createElement('i'); s.className = 'adv-spark';
      const a = (i / 14) * 6.283, dist = 30 + Math.random() * 26;
      s.style.setProperty('--dx', `${Math.cos(a) * dist}px`); s.style.setProperty('--dy', `${Math.sin(a) * dist}px`);
      s.style.background = ['#ffd24a', '#fff', '#ff8ad8', '#5ad1ff'][i % 4];
      b.appendChild(s); setTimeout(() => s.remove(), 900);
    }
  };

  // ---------- saisonaler Menüpunkt (unter Bibliothek, kursiv) ----------
  const GIFT = '<svg class="ico" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3.5" y="9" width="17" height="11.5" rx="1.5"/><path d="M2.5 9h19M12 9v11.5M12 9c-2-4.5-6.5-4.5-6-1.5.3 1.4 3.2 1.5 6 1.5zm0 0c2-4.5 6.5-4.5 6-1.5-.3 1.4-3.2 1.5-6 1.5z"/></svg>';
  const todayClosed = () => { const t = L.today(now()); return !!t && !state().open.includes(t); };
  const navHtml = () => {
    try {
      if (!L.inSeason(now())) return '';
      return `<a class="nav-link nav-season" role="button" tabindex="0" data-advent-open title="Adventskalender – jeden Tag ein Türchen"><span class="dot">${GIFT}</span><span class="lbl">Adventskalender</span><span class="jp-mini" lang="ja">冬</span>${todayClosed() ? '<span class="advent-dot" aria-label="Heutiges Türchen ist noch zu"></span>' : ''}</a>`;
    } catch (e) { return ''; }
  };
  const refreshBtn = safe(() => {
    const a = document.querySelector('.nav-season'); if (!a) return;
    const dot = a.querySelector('.advent-dot');
    if (dot && !todayClosed()) dot.remove();
  });
  document.addEventListener('click', (e) => { if (e.target.closest && e.target.closest('[data-advent-open]')) { document.body.classList.remove('sidebar-open'); open(); } });
  document.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target.closest && e.target.closest('[data-advent-open]')) { e.preventDefault(); open(); } });

  // ---------- Abschied: einmal pro Gerät sagen, bis wann der Kalender noch da ist ----------
  const showBye = () => {
    const st = state(); st.bye = true; save(st);
    const m = App.modal({
      title: '🎄 Der Adventskalender sagt bald tschüss', cls: 'news-modal advent-bye',
      body: `<p>Nur noch bis <b>${L.lastDay(now())}</b> könnt ihr in den Adventskalender schauen. Danach wird er abgebaut.</p>
        <p>Bis dahin geht noch jeden Tag ein Türchen rund um Jahresende und Neujahr auf. Wenn ihr noch reingucken oder euch Vokabeln und Sätze speichern wollt, macht das bitte bis dahin. Was ihr gespeichert habt, bleibt natürlich in euren Listen.</p>`,
      foot: '<button class="btn" data-later>Später</button><button class="btn btn-primary" data-go autofocus>Kalender öffnen</button>',
    });
    m.el.querySelector('[data-later]').onclick = m.close;
    m.el.querySelector('[data-go]').onclick = () => { m.close(); open(); };
  };
  // Wartet, bis wirklich nichts anderes dran ist (Fenster, Tour, Kartenrunde, „Was ist neu“, gerade am Tippen) –
  // zweimal hintereinander frei, damit es nicht in die Lücke zwischen zwei Fenstern springt
  const byeBusy = () => !!document.querySelector('.modal-back, .viewer, .mh-show, .flash-stage') || pending
    || !!(App.tour && App.tour.active()) || !!(App.news && App.news.pending()) || !!(App.manhole && App.manhole.held && App.manhole.held())
    || !!(document.activeElement && document.activeElement.matches('input, textarea, [contenteditable]'));
  const byeWait = (free) => setTimeout(safe(() => {
    if (!L.byeDue(state(), now())) return;
    if (byeBusy()) { byeWait(0); return; }
    if (free) showBye(); else byeWait(1);
  }), 1300);

  // ---------- Start ----------
  let pending = false;
  const boot = safe(() => {
    refreshBtn();
    const d = now();
    if (!L.inSeason(d)) return;
    setTimeout(() => prepare().catch(() => {}), 1200);
    const st = state();
    if (L.byeDue(st, d)) byeWait(0);
    // einmal pro Saison der große Auftritt; danach an jedem Dezembertag beim ersten Start von selbst (kürzer)
    const intro = !st.intro;
    if (!intro && !L.autoDue(st, d)) return;
    pending = true;
    const t0 = Date.now();
    const go = () => {
      // erst, wenn nichts anderes offen ist (Willkommensbrief, Tour, ein Fenster) – höchstens 3 Minuten warten
      if (document.querySelector('.modal-back') || (App.tour && App.tour.active())) { if (Date.now() - t0 < 180000) setTimeout(go, 1500); else pending = false; return; }
      // inzwischen von Hand geöffnet (z. B. über das Menü)? Dann nicht noch einmal
      if (!intro && !L.autoDue(state(), now())) { pending = false; return; }
      snow.start(intro ? 1 : 0.8);
      setTimeout(() => { pending = false; if (document.querySelector('.modal-back')) { snow.stop(); return; } open(intro ? { intro: true } : { auto: true }); }, intro ? 3800 : 1800);
    };
    setTimeout(go, intro ? 3000 : 1500);
  });

  App.advent = { open: (o) => open(o), boot, navHtml, introPending: () => pending, snow };
})(window.App);
