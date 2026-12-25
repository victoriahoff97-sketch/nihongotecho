/* Nihongo Techō – Nachsprechen: Satz anhören (auch langsam), dreimal mitsprechen (Shadowing), laut vorlesen und prüfen lassen */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const JP = App.jp;
  const R = App.readAloudLogic;
  const SHADOW_N = 3;      // so oft hintereinander beim Mitsprechen
  const SHADOW_GAP = 1200; // Pause zwischen den Durchgängen (ms)

  // Nur Sätze mit echter VOICEVOX-Aufnahme (Genki): dort stimmt die Tonhöhe. Browser-Stimmen betonen oft falsch –
  // damit soll niemand die Aussprache einüben (Wunsch 2026-11-28).
  const voiced = (jp) => !!(jp && JP.sentenceAudio(jp));
  // Knopf neben einem Beispielsatz – nur bei vertonten Sätzen
  App.readAloudBtn = (jp, de) => (voiced(jp)
    ? `<button class="icon-btn sm" data-readaloud="${esc(jp)}" data-de="${esc(de || '')}" title="Nachsprechen: anhören, mitsprechen, vorlesen prüfen">${icon('mic')}</button>` : '');

  // Mitsprechen-Tempo (pro Gerät): steigernd = sehr langsam → langsam → normal
  const TEMPI = [['up', 'Steigernd', 'Erst sehr langsam, dann langsam, dann normal'], ['1', 'Normal', ''], ['0.8', 'Langsam', '80 %'], ['0.6', 'Sehr langsam', '60 %']];
  const getTempo = () => { try { const t = localStorage.getItem('nt-raTempo'); return TEMPI.some(([v]) => v === t) ? t : 'up'; } catch { return 'up'; } };
  const setTempo = (t) => { try { localStorage.setItem('nt-raTempo', t); } catch { /* egal */ } };
  const ratesOf = (t) => (t === 'up' ? [0.6, 0.8, 1] : Array(SHADOW_N).fill(+t));
  const rateName = (r) => (r >= 1 ? 'normal' : r >= 0.8 ? 'langsam' : 'sehr langsam');
  // Wo in einer Tondatei gesprochen wird (je Datei einmal gemessen); geht das nicht (file://, alter Browser): Erfahrungswert
  const spans = new Map();
  const spanOf = (url, done) => {
    if (spans.has(url)) return spans.get(url);
    spans.set(url, R.SPAN_DEFAULT);
    const Ctx = window.OfflineAudioContext || window.webkitOfflineAudioContext;
    if (Ctx && !/^file:/.test(url)) {
      fetch(url).then((r) => r.arrayBuffer())
        .then((buf) => new Promise((ok, no) => { const p = new Ctx(1, 1, 24000).decodeAudioData(buf, ok, no); if (p && p.catch) p.catch(no); }))
        .then((ab) => { const s = R.speechSpan(ab.getChannelData(0), ab.sampleRate); if (s) { spans.set(url, s); done(s); } })
        .catch(() => {});
    }
    return R.SPAN_DEFAULT;
  };
  const MS_MORA =190; // Browser-Stimme ohne Wortmarken: geschätzte Dauer je Silbe bei Tempo 1

  // Satz als Wörter (Karaoke); mit Prüf-Ergebnis farbig je Block
  const sentHtml = (jp, res) => {
    const k = R.karaoke(jp);
    const startOf = new Map(k.words.map((w, n) => [w.a, n])), endAt = new Set(k.words.map((w) => w.b - 1));
    return k.blocks.map((b, i) => {
      let h;
      if (b.p) h = esc(b.k);
      else {
        h = JP.hasKanji(b.k) && b.r && b.r !== b.k ? JP.rubyGroup(b.k, b.r) : esc(b.k);
        const st = res && res.blocks[i] && res.blocks[i].st;
        if (st) h = `<span class="ra-${st}">${h}</span>`;
      }
      if (startOf.has(i)) h = `<span class="ra-w" data-w="${startOf.get(i)}">` + h;
      if (endAt.has(i)) h += '</span>';
      return h;
    }).join('');
  };

  // list: [{ jp, de }] zum Weiterblättern, at: Start
  App.readAloud = (list, at = 0, title = 'Nachsprechen') => {
    list = (list || []).filter((s) => s && s.jp);
    if (!list.length) return;
    let i = Math.max(0, Math.min(at, list.length - 1)), rec = null, last = [], shadow = 0, hide = false, kara = null, tempo = getTempo();
    const md = App.modal({ title: `<span lang="ja">声</span> ${esc(title)}`, cls: 'ra-modal', body: '<div class="ra" data-ra></div>', foot: '<div class="row between" style="width:100%" data-ra-nav></div>', onClose: () => stopAll() });
    const box = md.el.querySelector('[data-ra]');
    const modalEl = box.closest('.modal');
    const nav = modalEl.querySelector('[data-ra-nav]');
    const stopAll = () => { shadow = 0; karaStop(); if (rec) { rec.stop(true); rec = null; } if (App.voiceAudio) App.voiceAudio.stop(); if (window.speechSynthesis) speechSynthesis.cancel(); };
    const canSay = App.dictate.supported();
    const render = (res) => {
      const s = list[i];
      JP.preloadSentence(s.jp);
      // Betonung: Linie nur bei geprüften Sätzen (js/sentence-pitch.js), sonst ein ehrlicher Hinweis
      const pitch = App.sentencePitchHtml ? App.sentencePitchHtml(s.jp) : '';
      box.innerHTML = `<div class="ra-stage"><div class="ra-sent${hide ? ' ra-hidden' : ''}" lang="ja" data-ra-sent title="${hide ? 'Antippen zum Zeigen' : ''}">${sentHtml(s.jp, res)}</div><span class="ra-ball" aria-hidden="true"><i></i></span></div>
        ${pitch ? `<div class="ra-pitch${hide ? ' ra-hidden' : ''}">${pitch}<span class="ra-pitch-ok" title="Jedes Wort gegen ein Betonungswörterbuch geprüft – so spricht auch die Aufnahme.">✓ Betonung geprüft</span></div>`
          : '<div class="ra-pitch-no muted small" title="Für diesen Satz gibt es noch keine geprüfte Betonung (z. B. wegen Namen oder Zahlen).">Betonung dieses Satzes noch nicht geprüft</div>'}
        ${s.de ? `<div class="ra-de muted">${esc(s.de)}</div>` : ''}
        <div class="ra-tools">
          ${JP.canSpeak() ? `<button class="btn" data-ra-play="1">${icon('speak')} Anhören</button>
          <button class="btn" data-ra-play="0.7" title="Langsamer abspielen, gleiche Tonhöhe">${icon('speak')} Langsam</button>
          <button class="btn" data-ra-shadow title="Spielt den Satz ${SHADOW_N}× hintereinander – sprich gleichzeitig laut mit">${icon('refresh')} Mitsprechen ${SHADOW_N}×</button>` : ''}
          <button class="btn btn-ghost btn-sm" data-ra-hide title="Text ausblenden – nur nach Gehör mitsprechen">${icon(hide ? 'eye' : 'eyeOff')} ${hide ? 'Text zeigen' : 'Text verbergen'}</button>
        </div>
        ${JP.canSpeak() ? `<div class="ra-tempo"><span class="muted small">Tempo beim Mitsprechen</span><div class="chips">${TEMPI.map(([v, l, t]) => `<button type="button" class="chip${tempo === v ? ' on' : ''}" data-ra-tempo="${v}"${t ? ` title="${t}"` : ''}>${l}</button>`).join('')}</div></div>` : ''}
        ${canSay ? `<div class="ra-say"><button class="btn btn-primary mic" data-ra-rec>${icon('mic')} <span class="mic-label">Vorlesen prüfen</span></button><span class="ra-heard muted" lang="ja"></span></div><div class="ra-verdict"></div>`
          : '<p class="muted small">Vorlesen prüfen geht in Chrome oder Edge (Spracherkennung mit Internet).</p>'}
        <p class="muted small ra-tip">Erst anhören, dann mitsprechen, dann selbst vorlesen. Die App prüft, ob man dich versteht – nicht die Betonung.${pitch ? ' Die Linie zeigt, wo die Stimme hoch und tief ist.' : ''}</p>`;
      nav.innerHTML = list.length > 1 ? `<button class="btn btn-sm" data-ra-go="-1"${i ? '' : ' disabled'}>‹ Vorheriger</button><span class="muted small">Satz ${i + 1} von ${list.length}</span><button class="btn btn-sm" data-ra-go="1"${i < list.length - 1 ? '' : ' disabled'}>Nächster ›</button>` : '';
      if (res) {
        const v = R.verdict(res);
        box.querySelector('.ra-heard').innerHTML = `<span lang="de">Gehört:</span> <b>${esc(res.heard)}</b>`;
        box.querySelector('.ra-verdict').innerHTML = `<div class="verdict ${v.cls}">${v.cls === 'ok' ? '✓' : v.cls === 'half' ? '◐' : '✗'} ${v.t} – ${res.got} von ${res.total} Silben</div>${res.score < 0.95 ? '<span class="muted small">Rot = nicht verstanden. Anhören und nochmal versuchen.</span>' : ''}${res.score < 1 ? `<button class="btn btn-sm" data-ra-more title="War die Aufnahme zu früh vorbei? Der Rest kommt hinter das schon Gehörte.">${icon('mic')} Weitersprechen</button>` : ''}`;
      }
      paint();
    };
    // ---------- Karaoke: aktuelles Wort markieren, Ball hüpft darüber ----------
    const paint = () => {
      const n = kara ? kara.idx : -1;
      const ws = box.querySelectorAll('[data-w]'), ball = box.querySelector('.ra-ball');
      ws.forEach((el, j) => { el.classList.toggle('on', j === n); el.classList.toggle('past', n >= 0 && j < n); });
      if (!ball) return;
      const el = ws[n];
      if (!el) { ball.classList.remove('show'); return; }
      const st = ball.parentElement.getBoundingClientRect(), r = el.getBoundingClientRect();
      let top = r.top;
      el.querySelectorAll('rt').forEach((rt) => { top = Math.min(top, rt.getBoundingClientRect().top); });
      ball.style.transform = `translate(${Math.round(r.left + r.width / 2 - st.left)}px, ${Math.round(top - st.top)}px)`;
      ball.classList.add('show');
      const dot = ball.firstElementChild;
      dot.classList.remove('hop'); void dot.offsetWidth; dot.classList.add('hop');
    };
    const karaStop = () => { if (kara) cancelAnimationFrame(kara.raf); kara = null; paint(); };
    // src: { kind: 'audio', el } (Tondatei, Zeit genau) oder { kind: 'tts', u, rate } (Browser-Stimme: Wortmarken wo vorhanden, sonst geschätzt)
    const karaStart = (src) => {
      if (kara) cancelAnimationFrame(kara.raf);
      const k = R.karaoke(list[i].jp);
      const me = kara = { k, src, idx: -1, t0: 0, est: k.total * MS_MORA / (src.rate || 1), raf: 0 };
      // Wortmarken der Stimme sofort zeigen (nicht erst im nächsten Bild – im Hintergrund kommen die selten)
      if (src.kind === 'tts') {
        src.u.addEventListener('start', () => { if (kara === me) { me.t0 = performance.now(); step(); } });
        src.u.addEventListener('boundary', (e) => {
          if (kara !== me || (e.name && e.name !== 'word')) return;
          me.mark = R.wordAtChar(k, e.charIndex); // ab der ersten Marke zählen nur noch die Marken – die Schätzung eilt sonst voraus
          step();
        });
      }
      const step = () => {
        let f = -1;
        if (src.kind === 'audio') {
          const a = src.el; // VOICEVOX-Datei: Stille vorn/hinten einmal ausmessen, bis dahin Erfahrungswert
          if (a.src && !me.span) me.span = spanOf(a.src, (s) => { if (kara === me) me.span = s; });
          if (a.currentTime > 0 && isFinite(a.duration) && a.duration > 0) f = R.audioFrac(a.currentTime, a.duration, me.span);
        } else if (me.t0) f = (performance.now() - me.t0) / me.est;
        const n = me.mark != null ? me.mark : f < 0 ? -1 : R.wordAt(k, Math.min(f, 0.999));
        if (n !== me.idx) { me.idx = n; paint(); }
      };
      const tick = () => {
        if (kara !== me) return;
        if (!box.isConnected) { kara = null; return; }
        step();
        me.raf = requestAnimationFrame(tick);
      };
      tick();
    };
    const play = (rate, onEnd) => {
      let mine = null;
      JP.speak(list[i].jp, {
        rate,
        onSource: (src) => { mine = src; karaStart(src); },
        onEnd: () => { if (kara && kara.src === mine) karaStop(); if (onEnd) onEnd(); },
      });
    };
    // Mitsprechen: mehrmals hintereinander mit kurzer Pause; ein neuer Klick bricht ab
    const shadowRun = () => {
      const run = ++shadow;
      const btn = box.querySelector('[data-ra-shadow]');
      const rates = ratesOf(tempo);
      let n = 0;
      const once = () => {
        if (shadow !== run || !box.isConnected) return;
        if (n >= SHADOW_N) { shadow = 0; if (btn) { btn.classList.remove('active'); btn.lastChild.textContent = ` Mitsprechen ${SHADOW_N}×`; } return; }
        const r = rates[n++];
        if (btn) { btn.classList.add('active'); btn.lastChild.textContent = ` ${n} von ${SHADOW_N} · ${rateName(r)}`; }
        play(r, () => setTimeout(once, SHADOW_GAP));
      };
      once();
    };
    // more: an das schon Gehörte anhängen (Aufnahme war zu früh vorbei)
    const listen = (more) => {
      if (rec) { rec.stop(); return; }
      const before = more ? last : [];
      stopAll();
      const btn = box.querySelector('[data-ra-rec]'), heard = box.querySelector('.ra-heard');
      const idle = () => { heard.classList.remove('say-hint'); btn.classList.remove('active'); btn.querySelector('.mic-label').textContent = 'Vorlesen prüfen'; };
      btn.classList.add('active'); btn.querySelector('.mic-label').textContent = 'Fertig';
      const kb = App.dictate.viaKeyboard();
      heard.textContent = kb ? App.dictate.KB_HINT : more ? before[0] + ' …' : 'Ich höre zu – lies den Satz laut vor …';
      heard.classList.toggle('say-hint', kb);
      const verdict = box.querySelector('.ra-verdict'), verdictWas = verdict.innerHTML;
      verdict.innerHTML = '';
      const at = i;
      rec = App.dictate.listen({
        before,
        host: heard,
        onInterim: (t) => { heard.textContent = t; },
        onFail: (msg) => { rec = null; idle(); heard.textContent = msg; if (more) verdict.innerHTML = verdictWas; },
        onDone: async (alts) => {
          rec = null;
          if (!box.isConnected || at !== i) return;
          idle();
          const rd = App.spokenReadings ? await App.spokenReadings(alts) : null;
          if (!box.isConnected || at !== i || rec) return;
          const res = R.compare(list[i].jp, alts, rd);
          last = alts;
          if (!res) { heard.textContent = 'Nichts gehört – tippe auf „Vorlesen prüfen“.'; return; }
          render(res);
        },
      });
      if (!rec) idle();
    };
    modalEl.addEventListener('click', (e) => {
      const p = e.target.closest('[data-ra-play]');
      if (p) { stopAll(); play(+p.dataset.raPlay); return; }
      if (e.target.closest('[data-ra-shadow]')) { if (shadow) { stopAll(); render(); } else { stopAll(); shadowRun(); } return; }
      const tp = e.target.closest('[data-ra-tempo]');
      if (tp) { tempo = tp.dataset.raTempo; setTempo(tempo); box.querySelectorAll('[data-ra-tempo]').forEach((c) => c.classList.toggle('on', c === tp)); return; }
      if (e.target.closest('[data-ra-hide]')) { hide = !hide; render(); return; }
      if (e.target.closest('[data-ra-sent]') && hide) { hide = false; render(); return; }
      if (e.target.closest('[data-ra-rec]')) { listen(); return; }
      if (e.target.closest('[data-ra-more]')) { listen(true); return; }
      const g = e.target.closest('[data-ra-go]');
      if (g && !g.disabled) { stopAll(); i += +g.dataset.raGo; render(); }
    });
    render();
  };

  // Knopf an einem Beispielsatz: alle Sätze mit Knopf auf dieser Seite zum Weiterblättern
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-readaloud]');
    if (!b || b.closest('.ra-modal')) return;
    e.preventDefault(); e.stopPropagation();
    const all = Array.from(document.querySelectorAll('[data-readaloud]'));
    App.readAloud(all.map((x) => ({ jp: x.dataset.readaloud, de: x.dataset.de })), all.indexOf(b));
  }, true);

  // Genki-Sätze einer Lektion (vertont): Vokabel-Beispielsätze in Reihenfolge der Sammlung
  App.genkiSentences = (lesson) => {
    const out = [], seen = new Set();
    App.itemsOf('vocab').forEach((it) => {
      if (!/^Genki/.test(it.source || '') || it.lesson !== lesson) return;
      (it.examples || []).forEach((ex) => { const k = JP.plain(ex.jp || ''); if (voiced(ex.jp) && !seen.has(k)) { seen.add(k); out.push({ jp: ex.jp, de: App.exMeaning ? App.exMeaning(ex) : ex.de }); } });
    });
    return out;
  };
  // In „Zum Hören“ je Genki-Lektion (Grammatik-Liste): alle Sätze der Lektion nachsprechen
  App.readAloudGenkiBtn = (lesson) => {
    const n = App.genkiSentences(lesson).length;
    return n ? `<button type="button" class="btn btn-sm ra-genki" data-ra-genki="${lesson}">${icon('mic')} Sätze nachsprechen <span class="muted">· ${n}</span></button>` : '';
  };
  document.addEventListener('click', (e) => {
    const b = e.target.closest('[data-ra-genki]');
    if (!b) return;
    e.preventDefault();
    const l = +b.dataset.raGenki;
    App.readAloud(App.genkiSentences(l), 0, `Genki Lektion ${l}`);
  });
})(window.App);
