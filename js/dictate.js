/* Nihongo Techō – Diktieren: Spracherkennung des Browsers (Chrome, Edge, Safari) schreibt in ein Eingabefeld. Braucht Internet und das Mikrofon. */
'use strict';
(function (App) {
  const SR = () => window.SpeechRecognition || window.webkitSpeechRecognition;
  const MSG = {
    'not-allowed': 'Das Mikrofon ist für diese Seite nicht erlaubt – bitte in den Browser-Einstellungen freigeben.',
    'service-not-allowed': 'Die Spracherkennung ist auf diesem Gerät ausgeschaltet (iPhone, iPad, Mac: „Diktierfunktion“ in den Einstellungen einschalten).',
    'no-speech': 'Nichts gehört – noch einmal antippen und sprechen.',
    'audio-capture': 'Kein Mikrofon gefunden.',
    network: 'Diktieren braucht Internet.',
    'language-not-supported': 'Diese Sprache kann der Browser hier nicht erkennen.',
  };
  let active = null; // { input, stop }
  const NO_SPEECH = 8000; // so lange darf nach dem Antippen nichts kommen
  const PAUSE = 2500;     // Sprechpause, nach der das Diktat endet
  const END_WAIT = 1200;  // so lange aufs Ende warten, dann abbrechen
  const SILENCE = 60000;  // langes Diktat: so lange ganz still, dann aus (hält sonst das Mikrofon besetzt)

  // Erkannter Text hinter dem, was schon im Feld steht; Japanisch ohne Leerzeichen (Safari trennt die Wörter)
  const joined = (before, text, lang) => {
    const t = /^ja/.test(lang) ? String(text).replace(/\s+/g, '') : String(text).trim();
    if (!t) return before;
    return before + (before && !/^ja/.test(lang) && !/\s$/.test(before) ? ' ' : '') + t;
  };

  // navigator.standalone gibt es nur bei Apple: true = vom Home-Bildschirm gestartet
  const homeScreenIos = () => !!window.navigator && window.navigator.standalone === true;
  // Chrome auf Android wiederholt im Dauerbetrieb (continuous) schon Erkanntes – dort Satz für Satz neu starten
  const android = () => !!window.navigator && /Android/i.test(window.navigator.userAgent || '');

  // Ziel des Diktats. Eingabefeld: Text hinter das, was schon drinsteht; danach change (Lesung, Übersetzung hängen daran).
  // events: andere Meldungen als change (Formularfelder: wie beim Tippen) · conv: Gehörtes am Ende noch umwandeln (Lesungsfeld: Kanji → Kana).
  // Schreibfläche (contenteditable): Text an der Schreibmarke – sonst ans Ende, oder direkt hinter after –, danach input (dort wird gespeichert).
  // end() übernimmt den Text und gibt den neuen Textknoten zurück (dort geht ein langes Diktat weiter).
  const fieldTarget = (input, lang, { events = ['change'], conv } = {}) => {
    const before = input.value;
    return {
      put: (text) => { input.value = joined(before, text, lang); },
      end: () => {
        const now = input.value;
        if (now === before || !input.isConnected) return;
        const tell = () => events.forEach((t) => input.dispatchEvent(new Event(t, { bubbles: t !== 'blur' })));
        if (!conv) { tell(); return; }
        // inzwischen von Hand geändert: das gilt
        conv(now.slice(before.length)).then((t) => { if (input.value === now) input.value = joined(before, t, lang); }).then(tell);
      },
    };
  };
  const editTarget = (ed, lang, after) => {
    const sel = getSelection();
    let r = document.createRange();
    if (after && after.isConnected) { r.setStartAfter(after); r.collapse(true); } else if (sel.rangeCount && ed.contains(sel.anchorNode)) { r = sel.getRangeAt(0).cloneRange(); r.collapse(false); } else {
      const last = ed.lastElementChild && /^(P|DIV|H2|H3|LI)$/.test(ed.lastElementChild.tagName) ? ed.lastElementChild : ed;
      r.selectNodeContents(last); r.collapse(false);
    }
    // Zwischenstand sichtbar in einer eigenen Spanne; am Ende wird daraus normaler Text
    const span = document.createElement('span');
    span.className = 'dictating';
    r.insertNode(span);
    return {
      put: (text) => { span.textContent = joined('', text, lang); },
      end: () => {
        if (!span.isConnected) return null;
        if (!span.textContent) { span.remove(); return null; }
        const node = document.createTextNode(span.textContent);
        span.replaceWith(node);
        if (document.activeElement === ed) { const c = document.createRange(); c.setStartAfter(node); c.collapse(true); sel.removeAllRanges(); sel.addRange(c); }
        ed.dispatchEvent(new Event('input', { bubbles: true }));
        return node;
      },
    };
  };

  // iPad/iPhone, App vom Home-Bildschirm: Apple gibt der Spracherkennung dort keine Ergebnisse (WebKit-Fehler 225298),
  // das Mikrofon der Tastatur geht aber. Deshalb ein Feld hinter host öffnen (im Antippen, sonst kommt keine Tastatur);
  // nach einer Sprechpause, mit Enter oder stop() ist das Gesprochene fertig. Kein Zeitlimit davor: erst muss man das Mikrofon antippen.
  let kbField = null;
  const listenKeyboard = ({ lang, host, onDone }) => {
    const inp = document.createElement('input');
    inp.className = 'input say-kb';
    inp.lang = lang.slice(0, 2);
    inp.autocomplete = 'off';
    inp.spellcheck = false;
    inp.placeholder = 'Mikrofon auf der Tastatur antippen';
    let done = false, timer = 0;
    const finish = (cut) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (kbField === inp) kbField = null;
      const t = joined('', inp.value, lang);
      inp.remove();
      if (!cut && onDone) onDone(t ? [t] : []);
    };
    inp.addEventListener('input', (e) => {
      clearTimeout(timer);
      if (!e.isComposing && inp.value.trim()) timer = setTimeout(() => finish(!inp.isConnected), PAUSE);
    });
    inp.addEventListener('compositionend', () => { clearTimeout(timer); if (inp.value.trim()) timer = setTimeout(() => finish(!inp.isConnected), PAUSE); });
    inp.addEventListener('keydown', (e) => {
      e.stopPropagation(); // Leertaste und Ziffern gehören dem Feld, nicht der Karte
      if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finish(false); }
    });
    host.after(inp);
    inp.focus();
    kbField = inp;
    return { stop: (now) => finish(!!now) };
  };

  // Einmal zuhören, ohne Eingabefeld (Antwort sprechen auf den Karten): onInterim(Text) zeigt den Zwischenstand,
  // onDone(Vorschläge) bekommt alle Lesarten der Erkennung (beste zuerst; leer = nichts gehört), onFail(Text) bei Fehlern.
  // Rückgabe { stop(now) }: now = abbrechen, ohne dass onDone noch kommt; null, wenn es hier nicht geht.
  // host: Element, hinter dem auf dem iPad vom Home-Bildschirm das Feld für die Tastatur erscheint.
  // before: Weitersprechen – schon gehörte Lesarten; das Neue kommt dahinter, und kommt nichts mehr, bleiben sie.
  const listen = ({ before = [], ...o }) => {
    if (!before.length) return listenOnce(o);
    return listenOnce({
      ...o,
      onInterim: o.onInterim && ((t) => o.onInterim(joined(before[0], t, o.lang || 'ja-JP'))),
      onDone: o.onDone && ((l) => o.onDone(l.length ? before.slice(0, 5).flatMap((b) => l.map((t) => joined(b, t, o.lang || 'ja-JP'))) : before)),
    });
  };
  // onEnd: kommt immer, auch nach stop(true) – erst dann ist das Mikrofon frei für die nächste Runde
  const listenOnce = ({ lang = 'ja-JP', alts = 5, host, onInterim, onDone, onFail, onEnd }) => {
    if (homeScreenIos() && host) return listenKeyboard({ lang, host, onDone });
    if (!SR()) { if (onFail) onFail('Spracherkennung gibt es in diesem Browser nicht (Chrome oder Edge nehmen).'); return null; }
    const rec = new (SR())();
    let done = false, cut = false, timer = 0, best = [];
    const ja = /^ja/.test(lang);
    const words = (r) => joined('', r.transcript || '', lang); // Deutsch behält seine Leerzeichen
    const finish = () => {
      if (done) return;
      done = true;
      if (ja) jaListening--;
      clearTimeout(timer);
      if (!cut && onDone) onDone(best);
      if (onEnd) onEnd();
    };
    const stop = (now) => {
      if (done) return;
      if (now) cut = true;
      clearTimeout(timer);
      try { rec.stop(); } catch (e) { /* schon beendet */ }
      timer = setTimeout(() => { try { rec.abort(); } catch (e) { /* egal */ } finish(); }, END_WAIT);
    };
    rec.lang = lang;
    rec.interimResults = true;
    rec.continuous = false;
    rec.maxAlternatives = alts;
    rec.onresult = (e) => {
      if (done || cut) return;
      const last = e.results[e.results.length - 1];
      const list = [];
      for (let i = 0; i < last.length; i++) { const t = words(last[i]); if (t && !list.includes(t)) list.push(t); }
      // mehrere Stücke (Safari trennt): vorne zusammensetzen, die Lesarten gelten fürs letzte Stück
      let head = '';
      for (let i = 0; i < e.results.length - 1; i++) head = joined(head, words(e.results[i][0]), lang);
      best = list.map((t) => joined(head, t, lang));
      if (onInterim && best[0]) onInterim(best[0]);
      clearTimeout(timer);
      timer = setTimeout(stop, last.isFinal ? 300 : PAUSE); // Safari meldet das Ende nicht immer von selbst
    };
    rec.onerror = (e) => {
      if (done || e.error === 'aborted') return;
      if (e.error !== 'no-speech' && onFail) { cut = true; onFail(MSG[e.error] || 'Zuhören hat nicht geklappt (' + e.error + ').'); }
    };
    rec.onend = finish;
    try { rec.start(); } catch (err) { console.error(err); done = true; if (onFail) onFail('Das Mikrofon ließ sich nicht starten.'); return null; }
    if (ja) jaListening++;
    timer = setTimeout(stop, NO_SPEECH);
    return { stop };
  };

  let jaListening = 0; // laufende listen()-Runden auf Japanisch
  // Gehörtes als Suchwörter: ohne Satzzeichen am Ende, jede Lesart nur einmal
  const searchWords = (alts) => {
    const seen = new Set();
    return (alts || []).map((t) => String(t || '').replace(/[\s.,!?。、！？]+$/, '').trim())
      .filter((t) => { const k = t.toLowerCase(); return t && !seen.has(k) && seen.add(k); });
  };
  App.dictate = {
    joined,
    searchWords,
    listen,
    // Hört gerade ein Mikrofon auf Japanisch zu? (Wochen-Waage: nur das zählt als Sprechen, deutsches Diktieren nicht)
    japaneseOn: () => jaListening > 0 || !!(kbField && kbField.isConnected) || !!(active && /^ja/.test(active.lang || '')),
    supported: () => !!SR() || homeScreenIos(),
    // Läuft das Sprechen hier über das Mikrofon der Tastatur? Dann brauchen die Seiten einen anderen Hinweis
    viaKeyboard: homeScreenIos,
    KB_HINT: 'Tippe unten auf der japanischen Tastatur auf das Mikrofon und sprich. Kein Mikrofon da? iPad-Einstellungen › Allgemein › Tastatur: „Diktierfunktion“ einschalten und die Tastatur „Japanisch“ hinzufügen.',
    // Läuft gerade ein Diktat in dieses Feld, beenden (z. B. beim Verlassen der Seite).
    // now: was gerade im Feld steht, gilt – Nachzügler der Erkennung schreiben nicht mehr hinein (Prüfen, Absenden)
    stopFor: (input, { now = false } = {}) => { if (active && active.input === input) active.stop(now); },
    // Wie toggle, wenn es mehrere Mikrofon-Knöpfe gibt (andere Sprache, anderes Feld): läuft noch ein anderer, erst den beenden –
    // zwei Erkennungen zugleich vertragen Browser nicht
    switchTo: (input, btn, lang, opts) => {
      const go = (tries) => {
        if (!active) App.dictate.toggle(input, btn, lang, opts); else if (tries) setTimeout(() => go(tries - 1), 100);
      };
      if (!active || active.btn === btn) { App.dictate.toggle(input, btn, lang, opts); return; }
      active.stop(true);
      go(20);
    },
    // Startet das Diktat ins Feld (input oder contenteditable); ein zweiter Aufruf fürs selbe Feld beendet es. btn bekommt solange die Klasse „active“.
    // long: bleibt an, bis man wieder antippt (Tagebuch: Zeit zum Überlegen) – erst nach SILENCE ganz ohne Sprache geht es von selbst aus.
    // Ohne long endet es nach einem Satz (Sprechpause). Ein .mic-label im Knopf zeigt solange „Fertig“.
    toggle: (input, btn, lang, { long = false, events, conv } = {}) => {
      // iPad/iPhone, App vom Home-Bildschirm: die Spracherkennung startet dort, hört aber nichts und hält das Mikrofon besetzt –
      // stattdessen das Feld öffnen und aufs Mikrofon der Tastatur verweisen
      if (homeScreenIos()) {
        input.focus();
        return App.toast('In der App vom Home-Bildschirm diktiert das iPad nur über das Mikrofon auf der Tastatur' + (/^ja/.test(lang) ? ' (für Japanisch die japanische Tastatur wählen).' : '.'));
      }
      const was = active;
      if (was) { was.stop(); if (was.input === input) return; }
      const label = btn.querySelector && btn.querySelector('.mic-label');
      const labelText = label && label.textContent;
      let on = true, cut = false, tg = null, last = null, cur = null, idle = 0, fails = 0;
      // Bisher Erkanntes übernehmen; weiter geht es direkt dahinter
      const commit = () => { if (tg) { last = tg.end() || last; tg = null; } };
      const target = () => tg || (tg = input.isContentEditable ? editTarget(input, lang, last) : fieldTarget(input, lang, { events, conv }));
      const off = () => {
        on = false;
        clearTimeout(idle);
        btn.classList.remove('active');
        if (label) label.textContent = labelText;
        if (active && active.input === input) active = null;
      };
      const stopAll = (now) => { on = false; if (now) cut = true; if (cur) cur.stop(); };
      const stillness = () => { clearTimeout(idle); idle = setTimeout(() => { App.toast('Diktieren ist aus – eine Minute lang nichts gehört.'); stopAll(); }, SILENCE); };

      // Eine Runde der Spracherkennung; im langen Diktat startet nach ihrem Ende gleich die nächste
      const round = () => {
        const rec = new (SR())();
        let done = false, timer = 0, from = 0, heard = false;
        const t0 = Date.now();
        // Abschluss genau einmal – auch wenn der Browser das Ende nie meldet
        const finish = () => {
          if (done) return;
          done = true;
          clearTimeout(timer);
          commit();
          if (!on || !long || !input.isConnected) return off(); // Feld verschwunden (Ansicht gewechselt): nicht weiter zuhören
          // Endet jede Runde sofort ohne Ergebnis, stimmt etwas nicht – nicht endlos neu starten
          fails = heard || Date.now() - t0 > 1500 ? 0 : fails + 1;
          if (fails >= 3) { App.toast('Diktieren hat nicht geklappt.'); return off(); }
          round();
        };
        // Safari (iPad, iPhone) hört nach einer Sprechpause nicht von selbst auf und meldet das Ende oft gar nicht:
        // nach Stille selbst beenden, und bleibt die Meldung aus, abbrechen und aufräumen
        const stop = () => {
          if (done) return;
          clearTimeout(timer);
          try { rec.stop(); } catch (e) { /* schon beendet */ }
          if (done) return;
          timer = setTimeout(() => { try { rec.abort(); } catch (e) { /* egal */ } finish(); }, END_WAIT);
        };
        rec.lang = lang;
        rec.interimResults = true;
        rec.continuous = long && !android();
        rec.onresult = (e) => {
          if (done || cut) return;
          if (!input.isConnected) { stopAll(true); return; }
          // Fertige Sätze gleich als Text übernehmen (wird gespeichert), der Rest bleibt Zwischenstand
          let fin = '', rest = '';
          for (let i = from; i < e.results.length; i++) {
            const t = e.results[i][0].transcript;
            if (e.results[i].isFinal && !rest) { fin += t; from = i + 1; } else rest += t;
          }
          heard = true;
          if (fin) { target().put(fin); commit(); }
          if (rest || tg) target().put(rest);
          if (long) stillness();
          if (!rec.continuous) { clearTimeout(timer); timer = setTimeout(stop, PAUSE); }
        };
        rec.onerror = (e) => {
          if (done || e.error === 'aborted') return;
          if (long && e.error === 'no-speech') return; // langes Diktat: Stille ist erlaubt, die nächste Runde hört weiter zu
          App.toast(MSG[e.error] || 'Diktieren hat nicht geklappt (' + e.error + ').');
          if (long) { on = false; stop(); }
        };
        rec.onend = finish;
        try { rec.start(); } catch (e) { console.error(e); App.toast('Diktieren ließ sich nicht starten.'); return off(); }
        cur = { stop };
        if (!long) timer = setTimeout(() => { App.toast(MSG['no-speech']); stop(); }, NO_SPEECH);
      };

      active = { input, btn, stop: stopAll, lang };
      btn.classList.add('active');
      if (label) label.textContent = 'Fertig';
      round();
      if (long && on) stillness();
    },
  };
})(window.App);
