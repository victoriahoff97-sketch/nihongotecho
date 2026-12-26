/* Nihongo Techō – Mikrofon und Stift in Formularfeldern (Vokabel, Ausdruck, Kanji, Grammatik, Smalltalk-Frage, Fazit).
   Anders als in Suchfeldern (js/search-pen.js) kommt Neues hinter das, was schon im Feld steht, und die Sprache gibt das Feld vor.
   Danach meldet sich das Feld wie nach dem Tippen (input, change, blur) – daran hängen Ausfüllen, Doppelt-Warnung und Lesung. */
'use strict';
(function (App) {
  const { icon, esc } = App;
  const EVENTS = ['input', 'change', 'blur'];
  const fire = (el, types) => types.forEach((t) => el.dispatchEvent(new Event(t, { bubbles: t !== 'blur' })));
  const isJa = (lang) => /^ja/.test(lang);

  // ---------- Knöpfe ----------
  // kana: Lesungsfeld (Kanji werden zur Lesung) · mic: false = nur der Stift
  App.fieldBtns = (lang, { kana = false, mic = true } = {}) => {
    const b = (kind, ic, title) => `<button type="button" class="icon-btn sm ff-btn${kind === 'mic' ? ' mic' : ''}" data-ff="${kind}" data-lang="${lang}"${kana ? ' data-reading' : ''} title="${title}" aria-label="${title}">${icon(ic)}</button>`;
    return (mic && App.dictate.supported() ? b('mic', 'mic', `Auf ${isJa(lang) ? 'Japanisch' : 'Deutsch'} sprechen`) : '') + b('pen', 'pen', 'Mit dem Stift schreiben');
  };
  // Eingabefeld (input oder textarea) mit beiden Knöpfen am rechten Rand
  App.fieldBox = (input, lang, opts) => `<div class="mic-field ff">${input}<span class="field-btns">${App.fieldBtns(lang, opts)}</span></div>`;
  const inputOf = (btn) => btn.closest('.mic-field').querySelector('input, textarea');

  // ---------- Mikrofon ----------
  let spoken = null; // Feld, in das zuletzt diktiert wurde
  const stopMic = () => { if (spoken) App.dictate.stopFor(spoken, { now: true }); spoken = null; };
  const speak = (inp, btn) => {
    close();
    spoken = inp;
    // mehrzeilige Felder: bleibt an, bis man wieder antippt (Zeit zum Überlegen); sonst endet es nach der Sprechpause
    App.dictate.switchTo(inp, btn, btn.dataset.lang, { long: inp.tagName === 'TEXTAREA', events: EVENTS, conv: 'reading' in btn.dataset ? App.fieldLogic.toKana : null });
  };

  // ---------- Stift ----------
  // base = Text vor dem gerade Geschriebenen, start = Text beim Öffnen; tried = Erkennen beim Schließen schon einmal versucht
  let st = null; // { inp, btn, panel, pad, base, start, tried }
  const put = (text) => {
    const { inp, btn, base } = st;
    if (!inp.isConnected) return;
    inp.value = text ? App.dictate.joined(base, text, btn.dataset.lang) : base;
    fire(inp, ['input']);
    inp.scrollLeft = inp.scrollWidth; inp.scrollTop = inp.scrollHeight; // das Neue steht hinten
  };
  const place = () => {
    if (!st) return;
    if (!st.inp.isConnected) { close(); return; }
    const { inp, panel } = st, r = inp.getBoundingClientRect(), vw = document.documentElement.clientWidth;
    const vv = window.visualViewport, vh = vv ? vv.offsetTop + vv.height : window.innerHeight; // ohne die Tastatur
    const w = Math.min(Math.max(r.width, 300), vw - 16);
    panel.style.width = w + 'px';
    panel.style.left = Math.max(8, Math.min(r.left, vw - w - 8)) + 'px';
    // unter dem Feld; reicht der Platz dort nicht, darüber
    const h = panel.offsetHeight, below = r.bottom + 6, above = r.top - h - 6;
    panel.style.top = (below + h <= vh - 8 ? below : above >= 8 ? above : Math.max(8, vh - h - 8)) + 'px';
  };
  const close = () => {
    if (!st) return;
    const { inp, btn, panel, pad, start } = st;
    st = null;
    pad.stop();
    panel.remove();
    btn.classList.remove('active');
    if (inp.isConnected && inp.value !== start) fire(inp, ['change', 'blur']);
  };
  const write = (inp, btn) => {
    close();
    stopMic();
    // offene Bildschirmtastatur wegräumen: sie nähme dem Schreibfeld den Platz
    const act = document.activeElement;
    if (act && /^(INPUT|TEXTAREA)$/.test(act.tagName)) act.blur();
    const panel = document.createElement('div');
    panel.className = 'sp-panel ff-panel';
    panel.innerHTML = `<div data-ffpad></div><div class="ans-cands sp-cands" lang="${btn.dataset.lang.slice(0, 2)}" hidden></div>
      <div class="ff-foot"><button type="button" class="btn btn-sm btn-ghost" data-ffempty>Feld leeren</button><span class="grow"></span><button type="button" class="btn btn-sm" data-ffnext hidden>Weiter schreiben</button></div>`;
    document.body.appendChild(panel);
    btn.classList.add('active');
    const cands = panel.querySelector('.sp-cands'), next = panel.querySelector('[data-ffnext]'), empty = panel.querySelector('[data-ffempty]');
    const foot = () => { empty.hidden = !inp.value; place(); };
    const say = (t) => { cands.innerHTML = `<span class="muted small">${esc(t)}</span>`; cands.hidden = false; next.hidden = true; foot(); };
    st = { inp, btn, panel, base: inp.value, start: inp.value, tried: false };
    st.pad = App.hwPad(panel.querySelector('[data-ffpad]'), {
      lang: btn.dataset.lang,
      pick: (res) => App.fieldLogic.cands(res, btn.dataset.lang, 'reading' in btn.dataset),
      onMsg: say,
      onClear: () => { if (!st) return; cands.innerHTML = ''; cands.hidden = true; next.hidden = true; st.tried = false; if (inp.value !== st.base) put(''); foot(); },
      onResult: (list) => {
        cands.innerHTML = list.map((t, i) => `<button type="button" class="chip${i ? '' : ' on'}" data-ffcand="${esc(t)}">${esc(t)}</button>`).join('');
        cands.hidden = false; next.hidden = false; st.tried = false;
        put(list[0]);
        foot();
      },
    });
    panel.addEventListener('click', (e) => {
      const c = e.target.closest('[data-ffcand]');
      if (c) { cands.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === c)); put(c.dataset.ffcand); return; }
      // Weiter schreiben: das Erkannte gilt, das Schreibfeld ist wieder frei
      if (e.target.closest('[data-ffnext]')) { st.base = inp.value; st.pad.clear(); }
      if (e.target.closest('[data-ffempty]')) { st.base = ''; st.pad.clear(); }
    });
    foot();
  };

  // ---------- Bedienung ----------
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ff]');
    if (!b) return;
    const inp = inputOf(b);
    if (b.dataset.ff === 'mic') speak(inp, b); else if (st && st.inp === inp) close(); else write(inp, b);
  });
  // Tippen daneben schließt. Ausgenommen: Feld, seine Knöpfe, das Schreibfeld selbst und ein Fenster darüber (Zustimmung zum Erkennen).
  const outside = (el) => {
    if (!st || st.panel.contains(el) || el === st.inp || st.btn.contains(el)) return false;
    const m = el.closest('.modal-back');
    return !m || m === st.inp.closest('.modal-back');
  };
  document.addEventListener('pointerdown', (e) => { if (outside(e.target) && (st.tried || !st.pad.pending())) close(); }, true);
  // Gleich nach dem Schreiben auf „Speichern“ getippt: erst zu Ende erkennen, dann gilt der Tipp
  document.addEventListener('click', async (e) => {
    if (!outside(e.target)) return;
    if (st.tried || !st.pad.pending()) { close(); return; }
    e.preventDefault(); e.stopPropagation();
    const my = st, hit = e.target.closest('button, a, label, summary') || e.target;
    my.tried = true; // klappt es nicht (kein Internet), schließt der nächste Tipp
    await my.pad.flush();
    if (st !== my || my.pad.pending()) return;
    close();
    if (hit.isConnected && hit.click) hit.click();
  }, true);
  document.addEventListener('keydown', (e) => {
    if (!st) return;
    if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close(); } // nur das Schreibfeld, nicht das Formular
    else if (e.key === 'Enter' && e.target === st.inp) close();
  }, true);
  // Von Hand weitergetippt: das gilt, das Geschriebene ist damit übernommen
  document.addEventListener('input', (e) => { if (st && e.isTrusted && e.target === st.inp) { st.base = st.inp.value; st.pad.clear(); } });
  window.addEventListener('resize', place);
  if (window.visualViewport) window.visualViewport.addEventListener('resize', place);
  window.addEventListener('scroll', place, true);
  window.addEventListener('hashchange', close);
  // Formular geschlossen oder Seite gewechselt: Schreibfeld weg, Mikrofon aus
  new MutationObserver(() => {
    if (st && !st.inp.isConnected) close();
    if (spoken && !spoken.isConnected) stopMic();
  }).observe(document.body, { childList: true, subtree: true });
})(window.App);
