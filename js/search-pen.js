/* Nihongo Techō – Stift und Mikrofon in allen Suchfeldern, rechts im Feld. Beides klappt darunter ein kleines Fenster auf:
   Stift – nach einer Schreibpause erkennt Google (App.hwPad); Mikrofon – hört gleich zu (App.dictate.listen), Deutsch oder Japanisch.
   Der beste Vorschlag steht sofort im Feld und die Suche läuft mit, die anderen zum Antippen.
   Neue Suchfelder bekommen beide Knöpfe von selbst (MutationObserver). */
'use strict';
(function (App) {
  const { icon, esc } = App;
  // Suchfelder: type="search", Listenfilter, oder per data-pen-search markiert. Nachschlagen und Vergleichen haben ihren eigenen Stift und bekommen nur das Mikrofon.
  const SEL = 'input[type="search"], input[data-filter], input[data-pen-search]';
  const SKIP = '[data-nopen]';
  const OWN_PEN = '.lookup-pop';
  // mode: 'pen' | 'mic' – was gerade offen ist; pad = Schreibfeld, rec = laufendes Zuhören
  let panel = null, target = null, mode = '', pad = null, rec = null;
  // Zwei Erkennungen zugleich vertragen Browser nicht: live = die alte läuft noch aus, next = startet danach
  let live = false, next = null;

  // Sprache fürs Mikrofon (die Erkennung muss sie vorher kennen), gemerkt pro Gerät
  const LANGS = [['de-DE', 'Deutsch'], ['ja-JP', '日本語']];
  const getLang = () => (App.lsGet('searchDictLang') === 'ja-JP' ? 'ja-JP' : 'de-DE');

  const isField = (el) => el && el.matches && el.matches(SEL) && !el.closest(SKIP);
  const btnsFor = (inp) => { const b = inp.nextElementSibling; return b && b.classList.contains('sp-btns') ? b : null; };
  const mark = (inp) => {
    const box = btnsFor(inp);
    if (box) box.querySelectorAll('.sp-btn').forEach((b) => b.classList.toggle('active', inp === target && b.dataset.sp === mode));
  };

  const btnHtml = (kind, ic, title) => `<button type="button" class="icon-btn sm sp-btn${kind === 'mic' ? ' mic' : ''}" data-sp="${kind}" title="${title}" aria-label="${title}">${icon(ic)}</button>`;
  const decorate = (inp) => {
    if (btnsFor(inp)) return;
    const html = (App.dictate.supported() ? btnHtml('mic', 'mic', 'Suchwort sprechen') : '')
      + (inp.closest(OWN_PEN) ? '' : btnHtml('pen', 'pen', 'Mit dem Stift schreiben'));
    if (!html) return;
    const box = document.createElement('span');
    box.className = 'sp-btns';
    box.innerHTML = html;
    const n = box.children.length;
    box.style.setProperty('--sp-n', n);
    inp.style.setProperty('--sp-n', n);
    inp.classList.add('sp-has');
    inp.after(box);
    mark(inp);
  };
  const scan = (root) => {
    if (!root || root.nodeType !== 1) return;
    if (isField(root)) decorate(root);
    root.querySelectorAll && root.querySelectorAll(SEL).forEach((el) => { if (isField(el)) decorate(el); });
  };

  // Text ins Feld setzen und die Suche des Felds anstoßen (alle Suchen hören auf „input“)
  const put = (v) => {
    if (!target || !target.isConnected) return;
    target.value = v;
    target.dispatchEvent(new Event('input', { bubbles: true }));
  };

  const place = () => {
    if (!panel || !target) return;
    if (!target.isConnected) { close(); return; }
    const r = target.getBoundingClientRect(), vw = window.innerWidth;
    const w = Math.min(Math.max(r.width, 300), vw - 16);
    panel.style.width = w + 'px';
    panel.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px';
    panel.style.top = (r.bottom + 6) + 'px';
    // Hauptsuche oben: die Trefferliste rutscht unter das Schreibfeld
    const wrap = target.id === 'global-search' && target.closest('.search-wrap');
    if (wrap) {
      wrap.classList.add('sp-open');
      wrap.style.setProperty('--sp-h', (panel.offsetHeight + 8) + 'px');
      wrap.style.setProperty('--sp-top', wrap.getBoundingClientRect().top + 'px'); // Liste endet am Bildschirmrand
    }
  };

  const stopRec = () => { const x = rec; rec = null; next = null; if (x) x.stop(true); };
  const close = () => {
    if (pad) pad.stop();
    stopRec();
    if (panel) panel.remove();
    const was = target;
    panel = target = pad = null;
    mode = '';
    if (was) {
      mark(was);
      const wrap = was.closest('.search-wrap'); if (wrap) wrap.classList.remove('sp-open');
    }
  };

  // Vorschläge zum Antippen; der erste steht schon im Feld
  const showCands = (cands, list) => {
    cands.innerHTML = list.map((t, i) => `<button type="button" class="chip${i ? '' : ' on'}" data-spcand="${esc(t)}">${esc(t)}</button>`).join('');
    cands.hidden = false;
    place();
  };
  const openPanel = (inp, m, html) => {
    close();
    target = inp;
    mode = m;
    mark(inp);
    panel = document.createElement('div');
    panel.className = 'sp-panel';
    panel.innerHTML = html + '<div class="ans-cands sp-cands" lang="ja" hidden></div>';
    document.body.appendChild(panel);
    const cands = panel.querySelector('.sp-cands');
    cands.addEventListener('click', (e) => {
      const c = e.target.closest('[data-spcand]'); if (!c) return;
      cands.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === c));
      put(c.dataset.spcand);
    });
    return cands;
  };

  const openMic = (inp) => {
    // iPad, App vom Home-Bildschirm: dort hört nur das Mikrofon der Tastatur
    if (App.dictate.viaKeyboard()) {
      close();
      inp.focus();
      App.toast('In der App vom Home-Bildschirm geht das Sprechen über das Mikrofon auf der Tastatur (für Japanisch die japanische Tastatur wählen).');
      return;
    }
    const cands = openPanel(inp, 'mic', `<div class="sp-mic"><button type="button" class="icon-btn mic" data-spmic title="Sprechen oder beenden" aria-label="Sprechen oder beenden">${icon('mic')}</button>
      <span class="sp-say muted small grow" role="status"></span>
      <div class="seg seg-sm" role="group" aria-label="Sprache">${LANGS.map(([l, t]) => `<button type="button" data-splang="${l}" lang="${l.slice(0, 2)}">${t}</button>`).join('')}</div></div>`);
    const btn = panel.querySelector('[data-spmic]'), say = panel.querySelector('.sp-say');
    const note = (t) => { status('', false); cands.innerHTML = `<span class="muted small">${esc(t)}</span>`; cands.hidden = false; place(); };
    const status = (t, on) => { say.textContent = t; btn.classList.toggle('active', on); place(); };
    const listen = () => {
      stopRec();
      const lang = getLang();
      panel.querySelectorAll('[data-splang]').forEach((b) => { const on = b.dataset.splang === lang; b.classList.toggle('on', on); b.setAttribute('aria-pressed', on); });
      cands.innerHTML = ''; cands.hidden = true;
      if (live) { next = start; status('Einen Moment …', true); } else start();
    };
    const start = () => {
      const lang = getLang();
      status('Ich höre zu …', true);
      let shown = '';
      const show = (t) => { if (t && t !== shown) { shown = t; put(t); } };
      live = true;
      const my = App.dictate.listen({
        lang,
        onEnd: () => { live = false; const n = next; next = null; if (n) n(); },
        onInterim: (t) => { if (rec === my) show(App.dictate.searchWords([t])[0]); },
        onDone: (alts) => {
          if (rec !== my) return;
          rec = null;
          const list = App.dictate.searchWords(alts);
          if (!list.length) { note('Nichts gehört – Mikrofon noch einmal antippen.'); return; }
          show(list[0]);
          if (list.length === 1) { close(); return; } // eindeutig: das Fenster macht den Treffern Platz
          status('Oder:', false);
          showCands(cands, list);
        },
        onFail: (msg) => { if (rec && rec !== my) return; rec = null; note(msg); },
      });
      rec = my;
      if (!my) live = false;
    };
    panel.addEventListener('click', (e) => {
      const l = e.target.closest('[data-splang]');
      if (l) { App.lsSet('searchDictLang', l.dataset.splang); listen(); return; }
      if (e.target.closest('[data-spmic]')) { if (rec) rec.stop(); else listen(); }
    });
    listen();
  };

  const openPen = (inp) => {
    const cands = openPanel(inp, 'pen', '<div data-sppad></div>');
    const msg = (t) => { cands.innerHTML = `<span class="muted small">${esc(t)}</span>`; cands.hidden = false; place(); };
    pad = App.hwPad(panel.querySelector('[data-sppad]'), {
      onMsg: msg,
      onClear: () => { cands.innerHTML = ''; cands.hidden = true; place(); put(''); },
      onResult: (ja) => {
        showCands(cands, ja);
        put(ja[0]);
      },
    });
    place();
  };

  document.addEventListener('click', (e) => {
    const b = e.target.closest('.sp-btn');
    if (!b) return;
    e.preventDefault(); e.stopPropagation();
    const inp = b.parentElement.previousElementSibling, kind = b.dataset.sp;
    if (!isField(inp)) return;
    if (target === inp && mode === kind) close(); else if (kind === 'mic') openMic(inp); else openPen(inp);
  }, true);
  // Trefferliste der Hauptsuche: hängt unter dem Schreibfeld und rutscht beim Schließen nach oben
  const inHits = (el) => { const pop = el.closest('.search-pop'); return !!pop && pop.closest('.search-wrap') === target.closest('.search-wrap'); };
  // Tippen daneben schließt; das Feld selbst, sein Stift, das Schreibfeld und die Trefferliste nicht –
  // sonst verrutscht die Liste unter dem Finger und der Tipp landet auf einem anderen Eintrag
  document.addEventListener('pointerdown', (e) => {
    if (!panel) return;
    if (panel.contains(e.target) || e.target === target || e.target.closest('.sp-btn') || inHits(e.target)) return;
    close();
  }, true);
  // Treffer gewählt: erst jetzt, nach dem fertigen Klick, schließen
  document.addEventListener('click', (e) => { if (panel && inHits(e.target) && e.target.closest('a, button')) close(); }, true);
  document.addEventListener('keydown', (e) => {
    if (panel && e.target === target && (e.key === 'Enter' || e.key === 'Escape')) close();
  }, true);
  // Wer während des Zuhörens selbst tippt, will nicht mehr sprechen
  document.addEventListener('input', (e) => { if (mode === 'mic' && e.isTrusted && e.target === target) close(); }, true);
  window.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  window.addEventListener('hashchange', close);

  new MutationObserver((muts) => {
    muts.forEach((m) => m.addedNodes.forEach(scan));
    if (target && !target.isConnected) close();
  }).observe(document.body, { childList: true, subtree: true });
  scan(document.body);
})(window.App);
