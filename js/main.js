/* Nihongo Techō – Start, Navigation, Design, Tastenkürzel */
'use strict';
(function (App) {
  const { $, $$, esc, icon } = App;

  const NAV = [
    ['home', 'Start', '#/', 'sec-home', '家'],
    null,
    ['grammar', 'Grammatik', '#/grammatik', 'sec-grammar', '文法'],
    ['vocab', 'Vokabeln', '#/vokabeln', 'sec-vocab', '単語'],
    ['kanji', 'Kanji', '#/kanji', 'sec-kanji', '漢字'],
    ['phrase', 'Ausdrücke', '#/ausdruecke', 'sec-phrase', '表現'],
    null,
    ['practice', 'Üben', '#/ueben', 'sec-practice', '練習'],
    ['edit', 'Anwenden', '#/anwenden', 'sec-apply', '使'],
    ['listen', 'Hören', '#/hoeren', 'sec-listen', '聞'],
    null,
    ['session', 'Unterricht', '#/unterricht', 'sec-session', '授業'],
    ['library', 'Bibliothek', '#/bibliothek', 'sec-library', '資料'],
  ];
  App.NAV = NAV; // auch für die Leiste unten in der Handy-Ansicht (js/view-mode.js)
  // Pakete und Einstellungen stehen als Symbole in der Fußzeile
  let navHtml = '';
  const renderNav = () => {
    const path = App.parseHash().path;
    const due = App.dueToday();
    const html = NAV.map((n) => {
      if (!n) return '<div class="nav-sep"></div>';
      const [ic, label, href, cls, jp] = n;
      const base = href.slice(1);
      const active = base === '/' ? path === '/' : path === base || path.startsWith(base + '/') || (base === '/vokabeln' && (path === '/gleichklang' || path === '/bedeutung'));
      const extra = ic === 'practice' && due ? `<span class="badge count">${due}</span>` : `<span class="jp-mini">${jp}</span>`;
      return `<a class="nav-link ${cls} ${active ? 'active' : ''}" href="${href}" title="${label}"><span class="dot">${icon(ic)}</span><span class="lbl">${label}</span>${extra}</a>`;
    }).join('') + (App.advent ? App.advent.navHtml() : ''); // Adventskalender: nur 1. Dezember bis 6. Januar
    // Nur neu aufbauen, wenn sich etwas geändert hat: Beim Schreiben mit dem Stift in einer Runde
    // kommen laufend Datenänderungen – jedes Neuaufbauen ließ den Menüpunkt unter dem Stift flackern.
    const nav = $('#nav');
    if (!nav.firstChild || navHtml !== html) { nav.innerHTML = html; navHtml = html; }
    $$('.foot-btn[href]').forEach((a) => a.classList.toggle('active', path === a.getAttribute('href').slice(1)));
  };
  // Geparkte Kartenrunde (practice.js): Leiste unter der Kopfzeile führt von jeder anderen Seite zurück zur offenen Karte
  // Ebenso eine angefangene Runde „Grammatik üben“ (grammar-practice.js): „Weiter üben · Aufgabe 8 / 10“
  const renderPark = () => {
    const c = App.parkedRound(), g = App.parkedGram && App.parkedGram(), z = App.parkedQuiz && App.parkedQuiz(), bar = $('#park-bar');
    // Kanji-Quiz zuerst: es ist nur gemerkt, wenn man es gerade eben verlassen hat
    const p = z && (App.choosing || !App.parkLogic.same(z, location.hash)) ? z : c && (App.choosing || !App.parkLogic.same(c, location.hash)) ? c : g && !App.parkLogic.same(g, location.hash) ? g : null;
    const show = !!p;
    bar.hidden = !show;
    const label = !p ? '' : p === z ? (z.i < z.qs.length ? `Weiter im Quiz · Frage ${z.i + 1} / ${z.qs.length}` : 'Zur Auswertung') : p === c ? `Weiter wiederholen · ${App.parkLogic.label(p)}` : `Weiter üben · Aufgabe ${p.i + 1} / ${p.tasks.length}`;
    bar.innerHTML = show ? `<a class="btn btn-sm btn-primary" href="${esc(p.hash)}">${icon('back')} ${label}</a><button class="icon-btn" data-park-drop="${p === z ? 'quiz' : p === c ? 'card' : 'gram'}" title="Runde nicht fortsetzen" aria-label="Runde nicht fortsetzen">×</button>` : '';
  };
  App.renderNav = renderNav;
  App.afterRender = () => { drawn = location.hash; renderNav(); renderPark(); App.articleBack.render(); document.body.classList.remove('sidebar-open'); App.emit('route'); };

  App.applyTheme = () => {
    const t = App.store.settings.theme;
    const dark = t === 'dark' || (t === 'auto' && window.matchMedia('(prefers-color-scheme: dark)').matches);
    document.documentElement.dataset.theme = dark ? 'dark' : 'light';
    // zwei Knöpfe: obere Leiste (Tablet/PC) und Seitenmenü (Handy)
    $$('[data-action="toggle-theme"]').forEach((b) => { b.innerHTML = icon(dark ? 'sun' : 'moon'); });
  };

  document.addEventListener('click', (e) => {
    { const d = e.target.closest('[data-park-drop]'); if (d) { if (d.dataset.parkDrop === 'quiz') App.dropParkedQuiz(); else if (d.dataset.parkDrop === 'gram') App.dropParkedGram(); else App.dropParked(); renderPark(); return; } }
    // Leiste „Weiter wiederholen“ auf der Auswahl derselben Seite: die Adresse ändert sich nicht, also hier fortsetzen
    { const g = e.target.closest('#park-bar a'); if (g && g.getAttribute('href') === location.hash) { e.preventDefault(); App.choosing = false; App.render(); if (running()) App.roundStep(); return; } }
    if (e.target.closest('[data-to-choice]')) { e.preventDefault(); if (running()) App.toChoice(); return; }
    const a = e.target.closest('[data-action]');
    if (!a) return;
    const act = a.dataset.action;
    if (act === 'quick-add') App.quickAdd();
    if (act === 'toggle-theme') { const dark = document.documentElement.dataset.theme === 'dark'; App.saveSettings({ theme: dark ? 'light' : 'dark' }).then(App.applyTheme); }
    if (act === 'toggle-sidebar') { document.body.classList.toggle('sidebar-collapsed'); App.saveSettings({ sidebarCollapsed: document.body.classList.contains('sidebar-collapsed') }); }
    if (act === 'open-sidebar') document.body.classList.toggle('sidebar-open');
    if (act === 'help') App.tour.startForPage();
    if (act === 'forum') App.forum.open();
    if (act === 'compare') App.compare.toggle();
    if (act === 'back') history.back();
  });
  document.addEventListener('keydown', (e) => {
    const typing = e.target.matches('input, textarea, select, [contenteditable="true"]');
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); $('#global-search').focus(); $('#global-search').select(); }
    if (!typing && !e.ctrlKey && !e.metaKey && !e.altKey && !$('.modal-back') && !$('.viewer') && !$('.ink-embed')) {
      if (e.key === '/') { e.preventDefault(); $('#global-search').focus(); }
      if (e.key === 'n') { e.preventDefault(); App.quickAdd(); }
      if (e.key === 'v') { e.preventDefault(); App.compare.toggle(); }
    }
  });
  document.addEventListener('click', (e) => { if (document.body.classList.contains('sidebar-open') && !App.tour.active() && !e.target.closest('#sidebar') && !e.target.closest('[data-action="open-sidebar"]')) document.body.classList.remove('sidebar-open'); });

  // Bei Datenänderungen die aktuelle Ansicht neu zeichnen (außer während man tippt)
  let pending = false;
  App.onChange((w) => {
    if (w === 'route' || w === 'backup') return; // Sicherungs-Status frischt sich selbst auf (backup.js)
    if (pending) return;
    pending = true;
    setTimeout(() => {
      pending = false;
      if ($('.modal-back') || $('.viewer') || $('.ink-embed')) { renderNav(); return; }
      const ae = document.activeElement;
      if (ae && ae.closest && ae.closest('.rte, [data-setup], .ex-card, .flash-stage')) { renderNav(); return; }
      // laufende Übungs- oder Einstufungsrunde nicht von vorn beginnen (z. B. WaniKani-Abgleich im Hintergrund)
      if ($('#view [data-stage]:not(:empty)')) { renderNav(); return; }
      App.render(true);
    }, 60);
  });
  // Zurück-Taste oben: jede Seite trägt ihre Schrittnummer im Verlaufseintrag, auf der ersten Seite ist der Knopf grau
  let navIdx = App.navLogic.boot(history.state);
  const markNav = () => {
    try { if (App.navLogic.read(history.state) !== navIdx) history.replaceState(App.navLogic.stamp(history.state, navIdx), ''); } catch (e) { /* egal */ }
    const b = $('[data-action="back"]');
    if (b) b.disabled = !App.navLogic.canBack(navIdx);
  };
  markNav();
  // Runde aus einer Auswahl gestartet (Kanji-Quiz, Karteikarten …): eigener Schritt im Verlauf, damit „Zurück“ zuerst zur
  // Auswahl führt und nicht gleich aus der Übung hinaus. Startet die Runde beim Zeichnen von selbst, gab es keine Auswahl.
  const running = () => !!$('#view [data-stage]:not(:empty)');
  let entry = history.state, drawn = location.hash;
  App.roundStep = () => {
    if (App.drawing) return;
    App.choosing = false;
    drawn = location.hash;
    if (App.navLogic.roundOf(history.state, location.hash)) return; // nächste Runde aus derselben Auswahl
    navIdx++;
    history.pushState(App.navLogic.roundState(navIdx, location.hash), '');
    entry = history.state;
    markNav();
  };
  // Auswahl einer Übungsseite ausblenden, die Runde beginnt
  App.startRound = (view) => { view.querySelector('[data-setup]').hidden = true; App.roundStep(); Promise.resolve().then(renderPark); }; // Leiste danach neu: eine frische Runde ersetzt die geparkte
  const showChoice = () => { App.choosing = true; App.render(); };
  // Knöpfe „Zur Auswahl“: wie die Zurück-Taste, damit im Verlauf nichts doppelt liegt.
  // other: was sonst passiert, wenn die Runde ohne Auswahl gestartet ist (Direktstart von der Startseite)
  App.toChoice = (other = showChoice) => { if (App.navLogic.roundOf(history.state, location.hash)) history.back(); else other(); };
  window.addEventListener('popstate', () => {
    const from = entry;
    entry = history.state;
    if (location.hash !== drawn) return; // andere Seite: das macht hashchange
    const what = App.navLogic.samePage({ from, to: entry, cur: navIdx, running: running() });
    if (!what) return;
    navIdx = App.navLogic.read(entry);
    markNav();
    if (what === 'skip') history.back(); else showChoice();
  });
  window.addEventListener('hashchange', () => { App.choosing = false; navIdx = App.navLogic.step(history.state, navIdx); markNav(); entry = history.state; });
  // Einladungslink in eine schon offene Seite eingefügt: erst verarbeiten (Code aus der Adresse nehmen), dann zeichnen
  window.addEventListener('hashchange', async (ev) => {
    // Herkunft einer Lernrunde merken (vor dem Zeichnen: die Scroll-Position der alten Seite steht noch)
    const old = ev.oldURL && ev.oldURL.includes('#') ? ev.oldURL.slice(ev.oldURL.indexOf('#')) : '';
    const { origin, restore } = App.originLogic.step(App.origin(), old, location.hash, window.scrollY);
    App.setOrigin(origin);
    try { if (App.invite && App.inviteLogic && App.inviteLogic.read(location.hash)) await App.invite.boot(); } catch (e) { /* boot wirft nie */ }
    App.render();
    // zurück von der Lernrunde: wieder an dieselbe Stelle der Seite
    if (restore != null) { window.scrollTo(0, restore); requestAnimationFrame(() => window.scrollTo(0, restore)); }
  });
  window.matchMedia('(prefers-color-scheme: dark)').addEventListener('change', () => App.applyTheme());

  (async () => {
    App.hydrateIcons();
    try {
      await App.load();
    } catch (e) {
      console.error(e);
      if (App.invite) App.invite.clean(); // den Code auch hier nicht in der Adresse stehen lassen
      $('#view').innerHTML = `<div class="card"><h3>Speicher nicht verfügbar</h3><p>Dein Browser erlaubt keinen lokalen Speicher (IndexedDB). Bitte öffne die App in Microsoft Edge oder Chrome und nicht im privaten Modus.</p><pre class="small">${esc(e.message || e)}</pre></div>`;
      return;
    }
    // 今日-Flammen: den letzten Tag aus dem alten dayLog in dayHistory übernehmen, bevor etwas das Log für heute neu anlegt
    try { if (App.dayCheck) await App.dayCheck.closeDay(); } catch (e) { console.error(e); }
    try { await App.lernwegMigrate(); } catch (e) { console.error(e); } // einmaliger Umzug auf den gemeinsamen Lernweg (js/vocabcheck.js)
    try { await App.wkKanjiMigrate(); } catch (e) { console.error(e); } // einmalig: WaniKani-Kanji nicht mehr zum Lesen (js/vocabcheck.js)
    try { await App.kanjiQueueMigrate(); } catch (e) { console.error(e); } // einmalig: wartende Lernschlange-Kanji wirklich hinein (js/vocabcheck.js)
    try { await App.knownIvlMigrate(); } catch (e) { console.error(e); } // einmalig: schon gelernte Karten bleiben „Kann ich“, als die Grenze auf 2 Monate stieg (js/vocabcheck.js)
    try { await App.queueRulesMigrate(); } catch (e) { console.error(e); } // einmalig: Gegenrichtungen, Kanji-Vermerk, wartende Grammatik (js/vocabcheck.js)
    try { await App.ink.pruneMigrate(); } catch (e) { console.error(e); } // einmalig: leere Seiten/Blätter aufräumen (js/ink.js)
    try { await App.pause.tick({ quiet: true }); } catch (e) { console.error(e); } // Urlaubsmodus: verstrichene Urlaubstage nachholen (js/pause.js)
    try { await App.exams.load(); } catch (e) { console.error(e); } // Prüfungen: Stand für die Lernstand-Karten (js/exam-store.js)
    // Gullideckel: Startwerte, Öffnungstag, Comeback, schon Verdientes freischalten (nicht abgewartet, wirft nie – js/manhole.js)
    if (App.manhole) App.manhole.boot();
    if (App.store.settings.sidebarCollapsed) document.body.classList.add('sidebar-collapsed');
    App.applyTheme();
    App.initSearch();
    // Einladungslink (#freischalten=…) verarbeiten und Adresse bereinigen – vor dem ersten Zeichnen, wirft nie
    if (App.invite) await App.invite.boot();
    // Teilen-Menü (?text=…&url=…) in die Eingangs-Adresse umsetzen – synchron, wirft nie
    if (App.inbox) App.inbox.bootShare();
    // Kanji-Index vor dem ersten Zeichnen: damit stehen Furigana je Kanji (会議 → かい | ぎ, JP.splitReading) –
    // höchstens kurz warten, sonst erst ab dem nächsten Zeichnen
    if (App.kanjiIndex) await Promise.race([App.kanjiIndex(), new Promise((r) => setTimeout(r, 800))]);
    App.render();
    // allererstes Öffnen auf diesem Gerät: Willkommensbrief, danach das Tutorial (js/hallo.js)
    if (App.hallo) App.hallo.boot();
    // Adventskalender: Geschenk-Knopf + einmal pro Saison Schnee und großer Auftritt (vor „Was ist neu“, js/advent.js)
    if (App.advent) App.advent.boot();
    // nach einem Update kurz zeigen, was neu ist (js/news.js)
    if (App.news) App.news.boot();
    // ein paar Tage nicht wiederholt: gleich anbieten, die verpassten Tage zu überspringen (js/pause.js)
    if (App.pause) App.pause.boot();
    // Grammatik-Lernschlange: einmal fragen, was mit dem schon gelernten Genki-I-Grammatik-Stand passiert (js/vocabcheck.js)
    if (App.grammarMigrateBoot) App.grammarMigrateBoot();
    // angefangene Wortliste (Vokabeln importieren) noch im Zwischenspeicher: Hinweis zum Weitermachen (js/vocabcheck.js)
    if (App.importDraftBoot) setTimeout(App.importDraftBoot, 1500);
    // eigene Vokabeln ohne Beispielsatz aus dem Satz-Index der Pakete auffüllen (einmal je Index-Version)
    if (App.exampleBackfill) App.exampleBackfill().catch((e) => console.error(e));
    // Beispielsätze von Tatoeba/WaniKani ohne Lesung: Furigana nachtragen (js/examples.js)
    if (App.exampleFuriRepair) App.exampleFuriRepair().catch((e) => console.error(e));
    // eigene Verben: Partikel-Muster und Verbklasse ergänzen, falsch geratene Klassen berichtigen (bei jedem Start, js/verbs.js)
    if (App.verbBackfill) App.verbBackfill().catch((e) => console.error(e));
    // Lautwörter (ごろごろ, わくわく …) im Bestand: Schlagwort „onomatopoesie“ (js/ono.js)
    if (App.onoBackfill) App.onoBackfill().catch((e) => console.error(e));
    // eigene Kanji: falsche Strichzahl aus dem Kanji-Index berichtigen (einmal je Gerät, js/editors.js)
    if (App.kanjiStrokeRepair) App.kanjiStrokeRepair().catch((e) => console.error(e));
    // Kleines Wörterbuch beim ersten Web-Start von selbst laden (nicht abgewartet)
    if (App.welcome) App.welcome.autoDict();
    // Ordner-Sicherung anschließen – ein Fehler hier darf den Start nie verhindern
    App.backup.init().catch((e) => console.error('Sicherung: Start fehlgeschlagen', e));
    // PDF-Texte für die Suche im Hintergrund einlesen (nach dem ersten Anzeigen)
    setTimeout(() => App.pdfText.backfill(), 1500);
    setTimeout(() => App.wk.autoSync(), 2500);
    // installierte JLPT-Pakete auf die neue Version bringen (Lernstand bleibt)
    setTimeout(() => App.packs.autoUpdate().catch((e) => console.error(e)), 3000);
  })();
})(window.App);
