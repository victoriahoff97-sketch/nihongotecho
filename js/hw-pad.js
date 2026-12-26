/* Nihongo Techō – kleines Schreibfeld mit Erkennung (Antwort auf Karteikarten): Striche bleiben im Feld, nach einer Schreibpause erkennt Google */
'use strict';
(function (App) {
  const { icon } = App;
  const HW = App.hwLogic;
  const WAIT = 700; // ms Schreibpause, wie im Nachschlagen-Fenster
  // lang/pick(ergebnis) (optional, Formularfelder): Sprache des Felds und Auswahl der Vorschläge – sonst die japanischen
  // onResult(ja) mit den japanischen Vorschlägen, bester zuerst; onMsg(Text) bei Hinweisen; onClear() nach dem Leeren
  App.hwPad = (host, { onResult, onMsg, onClear, lang, pick }) => {
    host.innerHTML = `<div class="hw-pad empty"><canvas></canvas><span class="hw-pad-hint muted small">Hier mit dem Stift schreiben</span>
      <div class="hw-pad-tools"><button class="icon-btn sm" data-hwundo title="Letzten Strich zurücknehmen">${icon('undo')}</button><button class="icon-btn sm" data-hwclear title="Schreibfeld leeren">${icon('trash')}</button></div></div>`;
    const pad = host.firstElementChild, cv = pad.querySelector('canvas');
    let strokes = [], cur = null, timer = 0, run = 0, fresh = false, job = null, jobRun = -1; // fresh = Vorschläge passen zu den Strichen im Feld
    const draw = () => {
      pad.classList.toggle('empty', !strokes.length && !cur);
      const W = pad.clientWidth, k = window.devicePixelRatio || 1;
      if (!W) return;
      if (cv.width !== Math.round(W * k)) { cv.width = Math.round(W * k); cv.height = Math.round(pad.clientHeight * k); }
      const c = cv.getContext('2d'), u = W * k, col = getComputedStyle(pad).color;
      c.clearRect(0, 0, cv.width, cv.height);
      // wie der Stift auf dem Schreibblatt: geglättet, Dicke nach Druck, rund 3 px
      strokes.concat(cur || []).forEach((s) => App.ink.drawStroke(c, { t: 'pen', w: 3 / W, c: col, o: 1, pts: s.pts }, u));
    };
    // [x, y, Druck, Zeit in ms] wie auf dem Schreibblatt (+ Zeit); die Erkennung nutzt x, y und Zeit
    const pt = (e) => { const r = cv.getBoundingClientRect(); return [(e.clientX - r.left) / r.width, (e.clientY - r.top) / r.width, e.pointerType === 'pen' ? (e.pressure || 0.5) : 0.5, e.timeStamp]; };
    const clear = () => { clearTimeout(timer); run++; strokes = []; cur = null; fresh = false; draw(); if (onClear) onClear(); };
    const recognize = () => { job = recognizeNow(); jobRun = run; return job; };
    const recognizeNow = async () => {
      const n = ++run;
      if (!strokes.length) { clear(); return; }
      if (strokes.length > HW.MAX_LINE_STROKES) { onMsg('Zu viel geschrieben – bitte kürzer'); return; }
      if (!(await App.hw.consent('Zum Erkennen werden die Striche aus dem Schreibfeld an Google gesendet (nur diese Linien). Einverstanden?'))) { if (n === run) clear(); return; }
      if (n !== run) return;
      onMsg('…');
      const res = await App.hw.recognize(strokes, lang);
      const ja = (pick ? pick(res) : res.ja).filter((t) => t.trim());
      if (n !== run || !pad.isConnected) return; // inzwischen weitergeschrieben, geleert oder weitergeblättert
      if (!ja.length) { onMsg('Erkennung gerade nicht erreichbar'); return; }
      fresh = true;
      onResult(ja);
    };
    cv.addEventListener('pointerdown', (e) => {
      if (cur || (e.pointerType === 'mouse' && e.button > 0)) return;
      e.preventDefault();
      clearTimeout(timer); run++; fresh = false; // eine laufende Erkennung soll nicht mitten im Schreiben dazwischenfunken
      cv.setPointerCapture(e.pointerId);
      cur = { id: e.pointerId, pts: [pt(e)] };
      draw();
    });
    cv.addEventListener('pointermove', (e) => {
      if (!cur || e.pointerId !== cur.id) return;
      // alle Zwischenpunkte des Stifts, nicht nur einen pro Bild – sonst werden schnelle Striche eckig
      const ce = e.getCoalescedEvents ? e.getCoalescedEvents() : [];
      (ce.length ? ce : [e]).forEach((ev) => cur.pts.push(pt(ev)));
      draw();
    });
    const end = (e) => {
      if (!cur || e.pointerId !== cur.id) return;
      // Abhebepunkt mitnehmen: bei schnellen kurzen Strichlein (Dakuten) fehlt sonst das Ende
      if (e.type === 'pointerup') { const q = pt(e), l = cur.pts[cur.pts.length - 1]; if (q[0] !== l[0] || q[1] !== l[1]) cur.pts.push([q[0], q[1], l[2], q[3]]); }
      strokes.push({ pts: cur.pts }); cur = null;
      draw();
      timer = setTimeout(recognize, WAIT);
    };
    cv.addEventListener('pointerup', end);
    cv.addEventListener('pointercancel', end);
    pad.addEventListener('click', (e) => {
      if (e.target.closest('[data-hwundo]')) { if (strokes.length) { strokes.pop(); fresh = false; draw(); recognize(); } return; }
      if (e.target.closest('[data-hwclear]')) clear();
    });
    requestAnimationFrame(draw);
    // pending: geschrieben, aber noch nicht (fertig) erkannt · flush: sofort erkennen bzw. die laufende Erkennung abwarten
    const pending = () => !!strokes.length && !fresh;
    const flush = async () => {
      if (!pending()) return;
      clearTimeout(timer);
      // run zählt bei jedem neuen Strich hoch: gleiche Nummer = die laufende Erkennung gilt schon für alle Striche im Feld
      await (jobRun === run ? job : recognize());
    };
    return { clear, pending, flush, stop: () => { clearTimeout(timer); run++; } };
  };

  // Antwortfeld der Übungen (Umformen, Welche Form?, Übersetzen) wie auf den Karteikarten: zwei kleine Symbole wählen
  // Stift (kleines Schreibfeld + Vorschläge) oder Tastatur (Romaji wird zu かな); gemerkt pro Gerät (answerMode, wie die Karten).
  // onEnter() bei Enter im Feld. Rückgabe: inp() = aktuelles Eingabefeld, value() = Antwort (Stift: wartet auf die Erkennung),
  // cands() = Vorschläge des Stifts, wenn das Feld noch den besten zeigt, lock() = nach dem Prüfen sperren,
  // said() = die Antwort wurde diktiert (gilt, bis das Feld geleert oder mit dem Stift geschrieben wird)
  const AMODES = [['pen', 'pen', 'Antwort mit dem Stift schreiben'], ['key', 'keyboard', 'Antwort tippen']];
  App.answerField = (host, { onEnter, extra = '' } = {}) => {
    const { esc } = App;
    host.innerHTML = `<div class="row between" style="margin-top:4px"><span class="row" style="gap:8px">${extra}</span><span class="seg ans-mode" title="Wie möchtest du antworten?">${AMODES.map(([k, ic, t]) => `<button type="button" data-amode="${k}" title="${t}" aria-label="${t}">${icon(ic)}</button>`).join('')}</span></div>
      <div class="ans-box" data-answer></div>`;
    const box = host.querySelector('[data-answer]');
    let st = null, locked = false;
    const mode = () => (App.lsGet('answerMode') === 'pen' ? 'pen' : 'key');
    // Diktat beenden: was im Feld steht, gilt (Prüfen, Moduswechsel, Sperren)
    const stopMic = () => { if (st && App.dictate) App.dictate.stopFor(st.inp, { now: true }); };
    const render = () => {
      stopMic();
      if (st && st.pad) st.pad.stop();
      const m = mode();
      host.querySelectorAll('[data-amode]').forEach((b) => b.classList.toggle('on', b.dataset.amode === m));
      box.innerHTML = `${m === 'pen' ? '<div data-hwpad></div>' : ''}
        <div class="ans-line"><input class="input ans-in" lang="ja" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="${m === 'pen' ? 'Erkannt wird hier eingetragen' : 'Auf Japanisch (Romaji wird zu かな)'}">${App.dictate && App.dictate.supported() ? `<button type="button" class="btn btn-ghost mic" data-amic title="Antwort auf Japanisch sprechen – sie erscheint im Feld. Bleibt an, bis du auf „Fertig“ tippst." aria-label="Antwort diktieren">${icon('mic')}<span class="mic-label">Diktieren</span></button>` : ''}</div>
        ${m === 'pen' ? '<div class="ans-cands" hidden></div>' : ''}`;
      const inp = box.querySelector('.ans-in'), cands = box.querySelector('.ans-cands');
      st = { mode: m, inp, cands, list: [] };
      if (m === 'key') { App.bindRomaji(inp); setTimeout(() => { if (!locked) App.autoFocus(inp); }, 50); }
      else {
        const s = st;
        s.pad = App.hwPad(box.querySelector('[data-hwpad]'), {
          onMsg: (t) => { cands.innerHTML = `<span class="muted small">${esc(t)}</span>`; cands.hidden = false; },
          onClear: () => { s.list = []; s.said = false; inp.value = ''; cands.innerHTML = ''; cands.hidden = true; },
          onResult: (ja) => {
            s.list = ja; s.said = false; inp.value = ja[0];
            cands.innerHTML = ja.map((t, i) => `<button type="button" class="chip${i ? '' : ' on'}" data-acand="${esc(t)}" lang="ja">${esc(t)}</button>`).join('');
            cands.hidden = false;
          },
        });
        cands.onclick = (e) => { const c = e.target.closest('[data-acand]'); if (!c) return; inp.value = c.dataset.acand; cands.querySelectorAll('.chip').forEach((x) => x.classList.toggle('on', x === c)); };
      }
      const mic = box.querySelector('[data-amic]');
      const cur = st;
      if (mic) mic.onclick = () => { if (!locked) { cur.said = true; App.dictate.toggle(inp, mic, 'ja-JP', { long: true }); } };
      inp.addEventListener('input', () => { if (!inp.value.trim() && !mic?.classList.contains('active')) cur.said = false; });
      inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); if (onEnter) onEnter(); } });
    };
    host.querySelector('.ans-mode').onclick = (e) => { const b = e.target.closest('[data-amode]'); if (b && !locked) { App.lsSet('answerMode', b.dataset.amode); render(); } };
    render();
    return {
      inp: () => st.inp,
      mode: () => st.mode,
      said: () => !!st.said,
      // Stift: Schreibpause bzw. Erkennung noch nicht vorbei – erst abwarten, sonst wäre das Feld noch leer
      value: async () => { stopMic(); if (st.pad && st.pad.pending()) await st.pad.flush(); return st.inp.value; },
      cands: () => (st.mode === 'pen' && st.list.length && st.inp.value === st.list[0] ? st.list.slice(0, 3) : [st.inp.value]),
      hint: (t) => { if (st.cands) { st.cands.innerHTML = `<span class="muted small">${esc(t)}</span>`; st.cands.hidden = false; } },
      lock: () => {
        locked = true;
        stopMic();
        const mic = box.querySelector('[data-amic]'); if (mic) mic.hidden = true;
        if (st.pad) { st.pad.stop(); box.querySelector('[data-hwpad]').hidden = true; }
        if (st.cands) st.cands.hidden = true;
        st.inp.readOnly = true;
      },
    };
  };
})(window.App);
