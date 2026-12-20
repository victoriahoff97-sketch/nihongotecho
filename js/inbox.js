/* Nihongo Techō – Eingang: #/eingang nimmt von außen übergebenen Text an (z. B. aus der Browser-Erweiterung für NHK Easy)
   und reicht ihn an „Sätze zuordnen“ oder das Vokabel-Formular weiter. Belegt nur vor, speichert nie. */
'use strict';
(function (App) {
  const JP = App.jp;
  const L = App.inboxLogic;
  const { icon } = App;

  // Karte in den Einstellungen: Browser-Erweiterung holen und einrichten
  // Karte „Geräte“ in den Einstellungen: Browser-Erweiterung, Android-Zusatz-App und Web-App – Anleitungen zum Aufklappen
  App.extensionCard = () => {
    const web = L.extSource(location.protocol) === 'download';
    const row = (label, hint, ctrl, attrs = '') => `<div class="set-row" ${attrs}><div class="set-l">${label}<small>${hint}</small></div><div class="set-c">${ctrl}</div></div>`;
    const get = web
      ? `<a class="btn btn-sm btn-sec" href="extension.zip" download="NihongoTecho-Erweiterung.zip">${icon('download')} Herunterladen</a>`
      : '';
    return `<div class="card sec-vocab" data-ext-card><h3>Geräte</h3><div class="set-list">
      ${row('Browser-Erweiterung', `Japanischen Text auf einer beliebigen Webseite (z. B. NHK Easy oder WaniKani) markieren und mit einem Klick bei „Sätze zuordnen“ oder im Vokabel-Formular landen – mit Lesung, Beispielsatz und Fundstelle. Chrome oder Edge am PC.${web ? '' : ' Der Ordner <b>extension</b> liegt im App-Ordner (nach der Installation: <b>Dokumente\\NihongoTecho\\extension</b>).'}`,
        `${get}<button class="btn btn-ghost btn-sm" data-tour="erweiterung">So geht's</button>`, 'data-ext-get')}
      <details class="set-more" data-tour-open><summary>Erweiterung einrichten</summary>
      <ol class="small" style="margin:0;padding-left:20px">
        ${web ? '<li>Die heruntergeladene ZIP-Datei entpacken – an einen Ort, an dem der Ordner bleiben kann (z. B. Dokumente).</li>' : ''}
        <li>Im Browser <b>chrome://extensions</b> (Edge: <b>edge://extensions</b>) öffnen und den <b>Entwicklermodus</b> einschalten.</li>
        <li><b>Entpackte Erweiterung laden</b> antippen und den Ordner <b>extension</b> wählen.</li>
        <li>Diese App geöffnet lassen, die Webseite neu laden und japanischen Text markieren – an der Markierung erscheinen zwei Knöpfe.</li>
      </ol></details>${web ? `
      ${row('Android-Tablet', 'Chrome auf Android kann keine Erweiterungen. Die kleine Zusatz-App bringt „Nihongo Techō“ in das Menü, das beim Markieren von Text erscheint (manchmal unter „⋮“) – in Chrome und anderen Apps.',
        `<a class="btn btn-sm btn-sec" href="nihongotecho-markieren.apk" download="NihongoTecho-Markieren.apk">${icon('download')} Android-App</a><a class="btn btn-ghost btn-sm" href="extension-firefox.zip" download="NihongoTecho-Erweiterung-Firefox.zip">Für Firefox</a>`)}
      <details class="set-more"><summary>Android-App einrichten</summary>
      <ol class="small" style="margin:0;padding-left:20px">
        <li>Diese App zuerst installieren („Als App installieren“), damit der Text später in ihr landet.</li>
        <li>Die heruntergeladene Datei antippen. Android fragt einmal, ob Chrome Apps installieren darf – erlauben, dann „Installieren“.</li>
        <li>Auf einer Webseite japanischen Text markieren und im Menü <b>Nihongo Techō</b> antippen.</li>
      </ol></details>` : ''}
      </div></div>`;
  };

  // Adresse ersetzen (Neuladen/„Zurück“ holt nichts ein zweites Mal herein) und die Zielseite zeichnen
  const land = (hash, then) => {
    history.replaceState(history.state, '', hash);
    queueMicrotask(() => { App.render(); then && then(); });
  };

  const toSentences = async (p, notated) => {
    // #/saetze zeigt die laufende Zuordnung; ersetzt wird sie nur nach Rückfrage
    history.replaceState(history.state, '', '#/saetze');
    if (App.sentencesBusy() && !(await App.confirm('In „Sätze zuordnen“ liegen noch erkannte Sätze. Durch den neuen Text ersetzen?', { ok: 'Ersetzen', title: 'Neuer Text übergeben' }))) return land('#/saetze');
    const readings = new Map(L.sentences(notated).filter((s) => s.kana).map((s) => [s.jp, s.kana]));
    App.sentencesPreset({ text: JP.plain(notated), src: p.quelle, ref: p.ref, readings });
    land('#/saetze');
  };

  // Grundformen des markierten Wortes (食べました → 食べる), das Wort selbst zuerst
  const baseForms = (word) => [...new Set([word, ...App.deinflect(word).map((c) => c.base)])];

  // Bester Wörterbuch-Treffer: häufige Wörter und Treffer in der Kanji-Schreibung zuerst
  const dictHit = async (word) => {
    if (!App.dict.installed()) return null;
    const cands = [{ base: word, type: null }, ...App.deinflect(word)];
    const map = await App.dict.lookup(cands.map((c) => c.base));
    let best = null;
    for (const c of cands) {
      for (const entry of map.get(c.base) || []) {
        if (c.type && !App.posMatches(entry.p || [], c.type)) continue;
        const rank = (c.base === word ? 4 : 0) + (entry.c === 1 ? 2 : 0) + ((entry.k || []).includes(c.base) ? 1 : 0);
        if (!best || rank > best.rank) best = { entry, base: c.base, rank };
      }
    }
    return best;
  };

  // Seite vor der Übergabe – die Erweiterung ändert nur die Adresse, hashchange kennt die alte (läuft vor dem Zeichnen in main.js)
  let before = '';
  window.addEventListener('hashchange', (ev) => { before = ev.oldURL && ev.oldURL.includes('#') ? ev.oldURL.slice(ev.oldURL.indexOf('#')) : ''; });
  // Kam die Übergabe aus einem Tagebucheintrag / einer Smalltalk-Antwort (js/apply.js), bleibt man dort
  const writeHome = (hash) => {
    const h = App.inboxHome;
    return h && h.hash === hash && h.alive() ? h : null;
  };

  const toVocab = async (p, stay) => {
    const back = stay || '#/vokabeln';
    history.replaceState(history.state, '', back);   // sofort: ein Neuzeichnen während des Nachschlagens darf nichts doppelt öffnen
    const word = JP.plain(p.text).replace(/\s+/g, '');
    const forms = baseForms(word);
    const items = [...App.store.items.values()];
    const own = forms.map((f) => L.findExisting(items, f)).find(Boolean);
    if (own && stay) {
      // schon vorhanden: nur mit dem Eintrag verknüpfen (wie „Vorhandenes verknüpfen“), Fundort und Lernschlange wie beim Erkennen
      return land(back, async () => {
        const h = writeHome(back);
        if (!h) return;
        await App.wordLinker(h.defaultsFor, h.onLinked)({ id: own.id });
        App.toast(`„${App.itemPlain(own)}“ ist schon in deinen Vokabeln – mit dem Eintrag verknüpft`);
      });
    }
    if (own) {
      App.toast('Schon in deinen Vokabeln – Satz als Beispiel zuordnen');
      return toSentences(p, p.satz || p.text);
    }
    const d = L.vocabDefaults(Object.assign({}, p, { text: p.text.replace(/\s+/g, '') }));
    const hit = await dictHit(word).catch(() => null);
    land(back, () => {
      // aus dem Schreibbereich: Vorgaben des Eintrags (Fundort, Quelle Tagebuch/Smalltalk), nach dem Speichern verknüpft
      const h = stay && writeHome(back);
      const home = h ? h.defaultsFor('vocab') : {};
      const extra = Object.assign({}, home, { examples: d.examples, source: d.source || home.source || '', sourceRef: d.sourceRef });
      const onSaved = h ? (it) => h.onLinked(it, true) : undefined;
      if (hit) {
        const sameWord = hit.base === word;
        App.adoptDictEntry({ entry: hit.entry, surface: hit.base, base: sameWord ? d.kana : '' }, { extra, onSaved });
      } else App.editItem({ type: 'vocab', defaults: Object.assign({}, d, extra), onSaved, single: !!h });
    });
  };

  // Auswahlseite „Text übernehmen“: Vorschau, „Sätze erkennen“ / „Vokabel speichern“, Einfügen aus der Zwischenablage
  const choose = (view, query) => {
    const p = L.parseOpen(query);
    const given = !!(String(query.text || '').trim() || String(query.ref || '').trim());
    const open = (ziel) => App.go('#/eingang?' + new URLSearchParams({ ziel, text: p.text, ref: p.ref, quelle: p.quelle, zurueck: String(query.zurueck || '') }));
    const shown = p.text.length > 300 ? p.text.slice(0, 300) + '…' : p.text;
    const sec = App.SECTIONS.vocab;
    const take = p.ok ? `<div class="card"><h3>Text übernehmen</h3>
        <p class="jp-in" style="white-space:pre-wrap;margin:6px 0">${App.esc(shown)}</p>
        ${p.ref ? `<p class="small muted">Fundstelle: ${App.esc(p.ref)}${p.quelle ? ' · ' + App.esc(p.quelle) : ''}</p>` : ''}
        <div class="row"><button class="btn btn-primary" data-sent>${icon('sparkle')} Sätze erkennen</button>
          ${L.wordLike(p.text) ? '<button class="btn btn-sec" data-word>Vokabel speichern</button>' : ''}</div></div>` : '';
    view.innerHTML = `<div class="${sec.cls}"><div class="crumbs"><a href="#/vokabeln">Vokabeln</a> › Text übernehmen</div>
      <div class="page-head"><div class="titles"><h1>Text übernehmen <span class="jp-title">取込</span></h1>
        <p>Japanischen Text aus einer anderen App oder von einer Webseite hierher holen – über das Teilen-Menü oder die Zwischenablage.</p></div></div>
      ${take}
      <div class="card"><div class="form">
        <p class="small" data-hint>${!p.ok && given ? 'Kein japanischer Text gefunden.' : ''}</p>
        <div class="row"><button class="btn btn-sec" data-clip>Aus Zwischenablage einfügen</button></div>
        <div class="field"><label>… oder hier einfügen</label><textarea class="input jp-in" rows="5" data-paste></textarea></div>
        <div class="row"><button class="btn" data-take>Übernehmen</button></div></div></div></div>`;
    const hint = view.querySelector('[data-hint]'), area = view.querySelector('[data-paste]');
    // Erst prüfen, dann übergeben: leerer oder nicht japanischer Text kommt nie in die Adresse (Verlauf); kein neuer Verlaufseintrag
    const give = (text, emptyMsg) => {
      const c = L.checkPaste(text);
      if (c !== 'ok') { hint.textContent = c === 'leer' ? emptyMsg : 'Kein japanischer Text gefunden.'; area.focus(); return; }
      history.replaceState(history.state, '', location.pathname + location.search + '#/eingang?' + new URLSearchParams({ text: String(text).trim().slice(0, L.LIMIT + 1) }));
      App.render();
    };
    if (p.gekuerzt) App.toast('Text war zu lang und wurde gekürzt');
    const sent = view.querySelector('[data-sent]'), word = view.querySelector('[data-word]');
    if (sent) sent.onclick = () => open('saetze');
    if (word) word.onclick = () => open('vokabel');
    view.querySelector('[data-take]').onclick = () => give(area.value, 'Bitte erst Text einfügen.');
    view.querySelector('[data-clip]').onclick = async () => {
      let text;
      try {
        if (!(navigator.clipboard && navigator.clipboard.readText)) throw new Error('keine Zwischenablage');
        text = await navigator.clipboard.readText();
      } catch (e) {
        hint.textContent = 'Zugriff auf die Zwischenablage nicht möglich – bitte unten einfügen.';
        area.focus();
        return;
      }
      give(text, 'Zwischenablage ist leer.');
    };
  };

  // Teilen-Menü: ?titel=&text=&url= (Web Share Target) vor dem ersten Zeichnen in die Eingangs-Adresse umsetzen.
  // Synchron, wirft nie; andere Suchparameter (z. B. ?sw=1) bleiben unberührt, wenn nichts geteilt wurde.
  App.inbox = {
    // Markieren in der App (js/selcard.js): Vokabel-Formular auf der aktuellen Seite öffnen, der Satz wird Beispielsatz.
    // Schon vorhanden → Hinweis mit „Öffnen“ statt eines zweiten Eintrags.
    async vocabHere({ text, satz, leave }) {
      try {
        const word = JP.plain(text).replace(/\s+/g, '');
        const items = [...App.store.items.values()];
        const own = baseForms(word).map((f) => L.findExisting(items, f)).find(Boolean);
        if (own) return App.toast(`„${App.itemPlain(own)}“ ist schon in deinen Vokabeln`, { label: 'Öffnen', fn: () => { if (leave) leave(); App.go(App.link(own)); } });
        const d = L.vocabDefaults({ text: text.replace(/\s+/g, ''), satz: satz && JP.plain(satz) !== word ? satz : '', quelle: '', ref: '' });
        // Während einer Kartenrunde (App.parkHere): nach dem Speichern auf der Karte bleiben statt zur neuen Vokabel zu springen
        const onSaved = App.parkHere ? () => {} : undefined;
        const hit = await dictHit(word).catch(() => null);
        if (hit) App.adoptDictEntry({ entry: hit.entry, surface: hit.base, base: hit.base === word ? d.kana : '' }, { extra: { examples: d.examples }, onSaved });
        else {
          // nicht gefunden: gleich „Automatisch ausfüllen“ anstoßen – zeigt, warum, und bietet das große Wörterbuch an
          const md = App.editItem({ type: 'vocab', defaults: d, single: true, onSaved });
          const af = md && md.el && md.el.querySelector('[data-autofill]');
          if (af && App.dict.installed()) af.click();
        }
      } catch (e) { console.error(e); App.toast('Vokabel-Formular ließ sich nicht öffnen'); }
    },
    bootShare() {
      try {
        const s = L.fromShare(location.search);
        if (!s) return;
        const hash = s.text || s.ref ? '#/eingang?' + new URLSearchParams(Object.assign({ text: s.text, ref: s.ref }, s.zurueck ? { zurueck: s.zurueck } : {})) : '#/';
        history.replaceState(history.state, '', location.pathname + hash);
      } catch (e) { console.error('Teilen: Übernahme fehlgeschlagen', e); }
    },
  };

  App.route('/eingang', (view, params, query) => {
    // Offenes Formular nicht überfahren: zurück zur vorigen Ansicht, Übergabe verfällt
    if (document.querySelector('.modal-back, .viewer')) {
      App.toast('Erst das offene Fenster schließen, dann nochmal übergeben');
      history.back();
      return;
    }
    // Woher kam der Text? Für die Leiste „↩ Zum Artikel“ (js/article-back.js) merken, bevor die Adresse ersetzt wird
    App.articleBack.take(query);
    // ohne Ziel (Teilen-Menü, Zwischenablage): erst fragen, was mit dem Text geschehen soll
    if (!query.ziel) return choose(view, query);
    const p = L.parse(query);
    if (!p.ok) { App.toast('Kein japanischer Text übergeben'); return land('#/'); }
    // nur Quellen, die es in den Einstellungen gibt – keine frei erfundenen Namen aus der Adresse
    if (!App.sources().some((s) => s.name === p.quelle)) p.quelle = '';
    if (p.gekuerzt) App.toast('Text war zu lang und wurde gekürzt');
    const stay = writeHome(before) ? before : '';
    (p.ziel === 'vokabel' ? toVocab(p, stay) : toSentences(p, p.text)).catch((e) => { console.error(e); App.toast('Übergabe hat nicht geklappt'); land('#/'); });
  });
})(window.App);
