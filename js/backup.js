/* Nihongo Techō – Ordner-Sicherung: Browser-Seite (Ordner wählen, Erlaubnis, Zeitsteuerung, Anzeige).
   Die eigentliche Logik steht in backup-logic.js und arbeitet nur gegen das Ordner-Handle. */
'use strict';
(function (App) {
  const L = () => App.backupLogic;
  const K = App.backup = {};
  const WAIT = 5000;        // so lange nach der letzten Änderung wird geschrieben
  const START_WAIT = 3000;  // Abgleich nach dem Start

  let dir = null;       // Ordner-Handle der Sicherung
  let device = null;    // { id, name } dieses Geräts
  let state = null;     // Merkliste und letzter Stand (meta.backupState)
  let phase = 'off';    // off | ok | paused | error
  let detail = '';      // Klartext zum Fehler
  let ask = null;       // offene Rückfrage bei „pausiert“: permission | foreign | corrupt
  let askStand = null;  // der fremde Stand zur Rückfrage
  let progress = null;  // [fertig, gesamt] während eines großen Durchlaufs
  let timer = null;
  let running = null;   // laufender Durchlauf (Promise)
  let again = null;     // Auslöser während eines Durchlaufs: danach genau ein weiterer
  let restoring = false;
  K.restoring = () => restoring; // Backup wird eingespielt: bis zum Neuladen nichts Altes zurückschreiben (Gullideckel-Zähler)
  // Sicherung von Hand (kein Ordner verbunden): Merker liegen im localStorage, Logik in remind-logic.js
  let handSaving = false;  // Backup-Datei wird gerade gebaut
  let startDirty = false;  // beim Start der App war noch etwas ungesichert
  let handLater = false;   // „Später“ in der Startseiten-Zeile (bis zum nächsten Start)
  let lastNudge = 0;

  const emit = () => { if (App.emit) App.emit('backup'); };
  const metaGet = async (key) => { const m = await App.db.get('meta', key); return m ? m.value : undefined; };
  const metaPut = (key, value) => App.db.put('meta', { key, value });
  const saveState = async () => { if (dir && state) { try { await metaPut('backupState', state); } catch (e) { console.error('Sicherung: Merkliste nicht gespeichert', e); } } };
  const visible = () => document.visibilityState === 'visible';
  const p2 = (n) => String(n).padStart(2, '0');
  const hm = (ms) => { const d = new Date(ms); return `${p2(d.getHours())}:${p2(d.getMinutes())}`; };
  const when = (ms) => { const d = new Date(ms); return `${p2(d.getDate())}.${p2(d.getMonth() + 1)}.${d.getFullYear()} ${hm(ms)}`; };

  K.supported = () => 'showDirectoryPicker' in window;

  // ---------- Datenquelle und -senke für backup-logic ----------
  const mkSrc = () => {
    let rows = null; // Stiftnotizen je Durchlauf nur einmal lesen
    const ink = async () => rows || (rows = await App.db.all('ink'));
    return {
      snapshot: async () => Object.assign(await App.stateParts(), { items: Array.from(App.store.items.values()), files: Array.from(App.store.files.values()) }),
      inkIds: async () => Array.from(new Set((await ink()).map((r) => r.fileId))),
      inkOf: async (id) => (await ink()).filter((r) => r.fileId === id).sort((a, b) => a.page - b.page)
        .map((r) => { const c = Object.assign({}, r); delete c.key; delete c.fileId; return c; }),
      blobOf: async (id) => { const b = await App.db.get('blobs', id); return b ? b.blob : undefined; },
    };
  };
  // Ersetzt wird immer in EINER Datenbank-Transaktion (App.db.replace): schlägt etwas fehl, bleibt der lokale Stand unberührt.
  const dataOps = async (daten, files) => {
    // Level-Pakete kommen aus der Sicherung; der lokale Wörterbuch-Status bleibt
    const packs = {};
    Object.entries((await metaGet('packs')) || {}).forEach(([id, m]) => { if ((App.packById(id) || {}).kind !== 'level') packs[id] = m; });
    const meta = [
      { key: 'packs', value: Object.assign(packs, daten.packs || {}) },
      { key: 'deletedPackItems', value: daten.deletedPackItems || [] },
      { key: 'deletedSeeds', value: daten.deletedSeeds || [] },
    ];
    if (daten.settings) meta.push({ key: 'settings', value: daten.settings });
    // Prüfungen (Abzeichen, angefangene Durchgänge): ältere Sicherungen ohne sie lassen den Stand hier stehen
    if (daten.exams) meta.push({ key: 'exams', value: daten.exams });
    if (daten.sudoku) meta.push({ key: 'sudoku', value: daten.sudoku }); // Kanji-Sudoku: Spielstände, ebenso
    const ops = [{ store: 'items', clear: true, put: daten.items }, { store: 'srs', clear: true, put: daten.srs || [] }, { store: 'meta', put: meta }];
    if (files) ops.push({ store: 'files', clear: true, put: daten.files || [] });
    return ops;
  };
  const sink = {
    replaceData: async (daten, { files }) => App.db.replace(await dataOps(daten, files)),
    replaceAll: async (daten, entries, inks) => {
      const rows = [];
      inks.forEach((k) => k.pages.forEach((p) => rows.push(Object.assign({}, p, { key: k.fileId + ':' + p.page, fileId: k.fileId }))));
      await App.db.replace((await dataOps(daten, true)).concat([
        { store: 'blobs', clear: true, put: entries.filter((e) => e.blob).map((e) => ({ id: e.id, blob: e.blob })) },
        { store: 'ink', clear: true, put: rows },
        { store: 'thumbs', clear: true }, // Vorschaubilder gehören zu den alten Dateien – werden neu erzeugt
      ]));
    },
  };
  const localDaten = async () => (K.isEmptyLocal() ? undefined : L().buildDaten(await mkSrc().snapshot()));

  // Gibt es auf diesem Gerät noch nichts Eigenes? (nur unberührte Seed-/Paket-Einträge, kein Lernstand, keine Dateien)
  K.isEmptyLocal = () => {
    const S = App.store;
    if (S.srs.size || S.files.size) return false;
    for (const it of S.items.values()) if (!(it._seed || it._pack) || it._edited || it.star || it._kept || (App.hasWildExamples && App.hasWildExamples(it))) return false;
    return true;
  };

  // ---------- Erlaubnis ----------
  // Handles ohne Abfrage (privater Browser-Ordner) gelten als erlaubt
  const permission = async () => (dir && dir.queryPermission ? dir.queryPermission({ mode: 'readwrite' }) : 'granted');
  const request = async () => {
    if (!dir || !dir.requestPermission) return 'granted';
    try { return await dir.requestPermission({ mode: 'readwrite' }); } catch (e) { return 'denied'; }
  };

  // ---------- Zeitsteuerung ----------
  const stopTimer = () => { if (timer) { clearTimeout(timer); timer = null; } };
  const schedule = (ms, opts) => {
    stopTimer();
    timer = setTimeout(() => {
      timer = null;
      if (visible()) { K.flush(opts); return; }
      // verborgener Tab schreibt nicht; ein voller Abgleich bleibt für das Zurückkommen vorgemerkt
      if (opts && opts.full && state) state.dirty.full = true;
      emit();
    }, ms);
  };
  // Haken aus App.db: jeder Schreibzugriff auf die Datenbank
  const dbWritten = (store, keys) => {
    if (!dir || restoring) return;
    if (store === 'meta' && keys && keys.every((k) => String(k).startsWith('backup'))) return;
    const before = L().isDirty(state);
    if (L().touch(state, store, keys)) saveState();
    if (!L().isDirty(state)) return;
    schedule(WAIT);
    if (!before) emit();
  };

  const ERR = { gone: 'Der Sicherungsordner wurde nicht gefunden.', full: 'Der Datenträger ist voll.' };
  const SYNC_WAIT = 15000, SYNC_TRIES = 8;
  let syncTries = 0;
  // Neueren Stand eines anderen Geräts still übernehmen (hier war nichts ungesichert) → true: lädt neu | 'later': Ordner gleicht noch ab | false: doch fragen
  const autoTake = async (stand) => {
    restoring = true;
    try {
      await L().restore(dir, sink, state, { now: Date.now(), local: await localDaten() });
      await saveState();
      try { sessionStorage.setItem('nt-backup-took', (stand.device && stand.device.name) || 'einem anderen Gerät'); } catch (e) { /* egal */ }
      location.reload(); // restoring bleibt gesetzt: bis zum Neuladen wird nichts mehr geschrieben
      return true;
    } catch (e) {
      restoring = false;
      // halb angekommene daten.json ist erst unlesbar, dann passt sie nicht zur stand.json – beides: abwarten
      if (e && (e.code === 'BACKUP_SYNCING' || e.code === 'BACKUP_CORRUPT')) return 'later';
      console.error('Stand des anderen Geräts nicht übernommen', e);
      return false;
    }
  };
  const pass = async (o) => {
    stopTimer();
    if ((await permission()) !== 'granted') { phase = 'paused'; ask = 'permission'; emit(); return; }
    try {
      // check: nur nachsehen, ob ein anderes Gerät inzwischen geschrieben hat (beim Zurückkommen, hier unverändert)
      const r = o.check && !L().isDirty(state) ? await L().peek(dir, state, device.id) : await L().run(dir, mkSrc(), state, {
        device, now: Date.now(), full: !!o.full, force: !!o.force,
        onProgress: (done, total) => { progress = total > 1 ? [done, total] : null; if (progress) emit(); },
      });
      if (r.status === 'foreign' && L().autoTake(r.stand, state)) {
        const took = await autoTake(r.stand);
        if (took === true) return;
        if (took === 'later' && syncTries < SYNC_TRIES) {
          // Google Drive o. Ä. hat erst einen Teil geliefert: gleich noch einmal nachsehen statt zu fragen
          syncTries++; phase = 'ok'; ask = null; askStand = null;
          schedule(SYNC_WAIT, { check: true });
          return;
        }
      }
      syncTries = 0;
      if (r.status === 'foreign' || r.status === 'corrupt') { phase = 'paused'; ask = r.status; askStand = r.stand || null; }
      else if (r.failed) {
        phase = 'error'; ask = null; askStand = null;
        detail = (r.failed === 1 ? 'Eine Datei konnte' : r.failed + ' Dateien konnten') + ' nicht in den Ordner geschrieben werden. Einträge und Lernstand sind gesichert.';
      } else { phase = 'ok'; ask = null; askStand = null; detail = ''; }
    } catch (e) {
      const kind = L().errorKind(e);
      if (kind === 'permission') { phase = 'paused'; ask = 'permission'; }
      else { phase = 'error'; detail = ERR[kind] || String((e && e.message) || e); console.error('Sicherung fehlgeschlagen', e); }
    } finally {
      progress = null;
      await saveState();
    }
  };
  // Jetzt sichern. Es läuft nie mehr als ein Durchlauf; ein Auslöser währenddessen führt zu genau einem weiteren.
  K.flush = (o = {}) => {
    if (!dir || restoring) return Promise.resolve();
    if (running) { again = Object.assign(again || {}, o); return running; }
    running = (async () => {
      emit();
      try { await pass(o); } finally {
        running = null;
        const next = again; again = null;
        if (next && dir) K.flush(next); else emit();
      }
    })();
    return running;
  };
  // Warten, bis kein Durchlauf mehr läuft
  K.idle = async () => { while (running) await running; };

  // ---------- Zustand für die Anzeige ----------
  K.status = () => {
    if (!dir) return K.supported() ? { kind: 'off', text: '' } : { kind: 'unsupported', text: '' };
    const base = { folder: dir.name, device: device ? device.name : '', saved: state.saved || 0 };
    if (running || timer || (phase === 'ok' && L().isDirty(state))) {
      return Object.assign(base, { kind: 'busy', text: progress ? `Sichert … ${progress[0]} / ${progress[1]}` : 'Sichert …', progress: progress || undefined });
    }
    if (phase === 'paused') return Object.assign(base, { kind: 'paused', text: 'Sicherung pausiert – antippen', ask });
    if (phase === 'error') return Object.assign(base, { kind: 'error', text: 'Sicherung fehlgeschlagen', detail });
    return Object.assign(base, { kind: 'ok', text: state.saved ? `Gesichert · ${hm(state.saved)}` : 'Gesichert' });
  };

  // ---------- Rückfragen ----------
  K.ui = {
    // Dialog mit mehreren Knöpfen → Schlüssel des gewählten Knopfs oder null
    choose: (title, text, buttons) => new Promise((res) => {
      let done = false;
      const md = App.modal({
        title, body: `<p>${App.esc(text)}</p>`,
        foot: '<button class="btn btn-ghost" data-k="">Abbrechen</button>' + buttons.map((b) => `<button class="btn ${b.primary ? 'btn-primary' : ''} ${b.ghost ? 'btn-ghost' : ''}" data-k="${b.key}">${App.esc(b.label)}</button>`).join(''),
        onClose: () => { if (!done) res(null); },
      });
      md.el.querySelectorAll('[data-k]').forEach((b) => { b.onclick = () => { done = true; res(b.dataset.k || null); md.close(); }; });
    }),
    // Fenster „läuft gerade“ ohne Knöpfe (bis zum Neuladen bzw. bis close()); ohne Oberfläche (Tests) ein Nichts
    busy: (title, text) => {
      if (!App.modal) return { close() {} };
      const md = App.modal({ title, body: `<p>${App.esc(text)}</p>`, foot: false });
      const x = md.el.querySelector('[data-x]'); if (x) x.hidden = true;
      return md;
    },
    // Meldung, die stehen bleibt, bis man sie wegtippt (Fehler beim Übernehmen); ohne Fenster ein Hinweis unten
    tell: (title, text, more) => {
      if (!App.modal) { App.toast(text); return; }
      const md = App.modal({
        title, body: `<p>${App.esc(text)}</p>${more ? `<p class="muted small">${App.esc(more)}</p>` : ''}`,
        foot: '<button class="btn btn-primary" data-ok>OK</button>',
      });
      md.el.querySelector('[data-ok]').onclick = () => md.close();
    },
  };
  const CORRUPT_Q = 'Die Sicherung im Ordner ist beschädigt. Neu anlegen? Frühere Tagesstände bleiben erhalten.';
  const askCorrupt = () => App.confirm(CORRUPT_Q, { ok: 'Neu anlegen', title: 'Sicherung beschädigt' });
  const standText = (stand, word) => (stand ? `Im Ordner liegt ${word} von ${stand.device.name || 'einem anderen Gerät'}, ${when(stand.saved)}.` : `Im Ordner liegt schon ${word}.`);

  // ---------- Wiederherstellen ----------
  const FAIL_T = 'Hat nicht geklappt';
  const restoreError = (e) => {
    if (e && e.code === 'BACKUP_CORRUPT') K.ui.tell(FAIL_T, 'Die Sicherung im Ordner ist beschädigt – es wurde nichts geändert.');
    else if (e && e.code === 'BACKUP_NONE') K.ui.tell(FAIL_T, 'In diesem Ordner liegt keine Sicherung.');
    else {
      console.error('Wiederherstellen fehlgeschlagen', e);
      K.ui.tell(FAIL_T, 'Wiederherstellen fehlgeschlagen: ' + ((e && e.message) || e) + ' Es wurde nichts geändert.', 'Technisch: ' + ((e && (e.name || e.code)) || 'Fehler'));
    }
  };
  // daten.json passt nicht zur stand.json. Kurz nach dem Schreiben gleicht der Ordner meist noch ab (Google Drive o. Ä.);
  // bleibt es so (Heike: Stand neun Tage alt), half das bloße „gleich noch einmal“ nie → ausdrücklich trotzdem übernehmen lassen.
  const askLoose = (e) => {
    const from = e.stand ? `vom Stand von ${(e.stand.device && e.stand.device.name) || 'einem anderen Gerät'}, ${when(e.stand.saved)}` : 'von einem anderen Gerät';
    const datum = e.datenSaved ? ` (zuletzt geändert ${when(e.datenSaved)})` : '';
    return K.ui.choose('Ordner noch nicht vollständig',
      `Im Ordner liegt die Kennung ${from} – aber die Datei mit den Daten (daten.json${datum}) gehört nicht dazu. Meist gleicht Google Drive o. Ä. noch ab: dann in ein paar Minuten noch einmal versuchen. „Trotzdem übernehmen“ holt die Daten, die jetzt im Ordner liegen. Dein jetziger Stand wird vorher im Ordner abgelegt.`,
      [{ key: 'loose', label: 'Trotzdem übernehmen' }]);
  };
  // Ganzen Stand aus dem Ordner holen und neu laden → true bei Erfolg
  const doRestore = async (o = {}) => {
    const wait = K.ui.busy('Stand wird übernommen …', 'Einen Moment – die Daten aus dem Ordner werden eingelesen. Danach startet die App neu.');
    let err = null;
    try {
      await K.idle();
      stopTimer();
      restoring = true;
      const r = await L().restore(dir, sink, state, { now: Date.now(), local: await localDaten(), loose: !!o.loose });
      await saveState();
      try { if (r.missing) sessionStorage.setItem('nt-backup-missing', String(r.missing)); } catch (e) { /* egal */ }
      location.reload(); // restoring bleibt gesetzt: bis zum Neuladen wird nichts mehr geschrieben
      return true;
    } catch (e) { restoring = false; err = e; } finally { if (err) wait.close(); }
    if (err && err.code === 'BACKUP_SYNCING' && !o.loose) return (await askLoose(err)) === 'loose' ? doRestore({ loose: true }) : false;
    restoreError(err);
    return false;
  };
  K.restoreFromFolder = async () => {
    if (!dir) return K.pick({ mode: 'restore' });
    if ((await request()) !== 'granted') return undefined;
    if (!(await App.confirm('Alle Daten in dieser App werden durch den Stand aus dem Ordner ersetzt. Der jetzige Stand wird vorher im Ordner abgelegt.', { ok: 'Wiederherstellen', title: 'Aus Ordner wiederherstellen?' }))) return undefined;
    return doRestore();
  };
  K.versions = async () => (dir && (await permission()) === 'granted' ? L().listVersions(dir) : []);
  K.restoreVersion = async (name) => {
    if (!dir) return;
    await K.idle();
    stopTimer();
    restoring = true;
    try {
      await L().restoreVersion(dir, name, sink, state, { now: Date.now(), local: await localDaten() });
      await saveState();
      location.reload(); // restoring bleibt gesetzt: bis zum Neuladen wird nichts mehr geschrieben
    } catch (e) { restoring = false; restoreError(e); }
  };

  // ---------- Einrichten ----------
  const ensureDevice = async () => {
    if (device) return true;
    const a = await App.ask('Wie heißt dieses Gerät?', [{ label: 'Name in der Sicherung (z. B. PC oder Tablet)', value: 'PC' }]);
    if (!a) return false;
    device = { id: crypto.randomUUID(), name: a[0] || 'PC' };
    await metaPut('backupDevice', device);
    return true;
  };
  // Ordner verbinden. Nimmt jedes Ordner-Handle (auch den privaten Browser-Ordner in Tests).
  // mode: ask = bei vorhandener Sicherung fragen, restore = wiederherstellen, overwrite = überschreiben
  K.connect = async (handle, { mode = 'ask' } = {}) => {
    const r = await L().resolveDir(handle);
    let found = r.corrupt ? 'corrupt' : 'none', stand = r.stand;
    if (!r.corrupt) {
      try { stand = (await L().readBackup(r.dir)).stand; found = 'backup'; } catch (e) {
        if (e.code === 'BACKUP_CORRUPT') found = 'corrupt'; else if (e.code !== 'BACKUP_NONE') throw e;
      }
    }
    let what = 'overwrite';
    if (found === 'corrupt') { if (!(await askCorrupt())) return 'cancelled'; }
    else if (found === 'backup') {
      what = mode;
      if (mode === 'ask') {
        const empty = K.isEmptyLocal();
        what = await K.ui.choose('Sicherung gefunden', standText(stand, 'eine Sicherung'), [
          { key: 'restore', label: 'Wiederherstellen (ersetzt die Daten hier)', primary: empty },
          { key: 'overwrite', label: 'Überschreiben (ersetzt die Sicherung)', ghost: empty },
        ]);
        if (!what) return 'cancelled';
      }
    } else if (mode === 'restore') { App.toast('In diesem Ordner liegt keine Sicherung.'); return 'cancelled'; }
    if (!(await ensureDevice())) return 'cancelled';

    await K.idle();
    stopTimer();
    dir = r.dir; state = L().newState(); phase = 'ok'; ask = null; detail = '';
    await metaPut('backupDir', dir);
    await saveState();
    if (what === 'restore') {
      if (await doRestore()) return 'restored';
      await K.disconnect();
      return 'cancelled';
    }
    await K.flush({ full: true, force: true });
    return 'connected';
  };
  K.pick = async (opts) => {
    if (!K.supported()) return 'cancelled';
    let handle;
    try { handle = await window.showDirectoryPicker({ id: 'nihongo', mode: 'readwrite', startIn: 'documents' }); } catch (e) {
      if (e && e.name !== 'AbortError') { console.error(e); App.toast('Der Ordner konnte nicht geöffnet werden.'); }
      return 'cancelled';
    }
    try { return await K.connect(handle, opts); } catch (e) {
      console.error(e); App.toast('Der Ordner konnte nicht eingerichtet werden: ' + ((e && e.message) || e));
      return 'cancelled';
    }
  };
  // Nur im Arbeitsspeicher abhängen (vor „Alle Daten löschen“): ab jetzt wird nichts mehr in den Ordner geschrieben
  K.detach = async () => {
    await K.idle();
    stopTimer();
    dir = null; state = null; phase = 'off'; ask = null; detail = '';
  };
  K.disconnect = async () => {
    await K.idle();
    stopTimer();
    dir = null; state = null; phase = 'off'; ask = null; detail = '';
    await App.db.del('meta', 'backupDir');
    await App.db.del('meta', 'backupState');
    emit();
  };

  // Nach „pausiert“: Erlaubnis holen, offene Rückfrage stellen, nachholen
  K.resume = async () => {
    if (!dir) return;
    if ((await request()) !== 'granted') { phase = 'paused'; ask = 'permission'; emit(); return; }
    if (ask !== 'foreign' && ask !== 'corrupt') await K.flush({ full: true });
    if (ask === 'foreign') {
      const since = state.saved ? `Änderungen seit ${when(state.saved)} auf diesem Gerät gehen verloren` : 'die Daten auf diesem Gerät gehen verloren';
      const c = await K.ui.choose('Neuerer Stand im Ordner', `${standText(askStand, 'ein Stand')} „Übernehmen“ ersetzt alles hier – ${since}. „Meinen Stand behalten“ überschreibt den Stand im Ordner.`, [
        { key: 'take', label: 'Übernehmen' }, { key: 'keep', label: 'Meinen Stand behalten' },
      ]);
      if (c === 'take') await doRestore();
      else if (c === 'keep') await K.flush({ full: true, force: true });
    } else if (ask === 'corrupt') {
      if (await askCorrupt()) await K.flush({ full: true, force: true });
    }
  };

  // ---------- Oberfläche ----------
  const PAUSE_WHY = {
    permission: 'Der Browser braucht einmal deine Bestätigung für den Ordner.',
    foreign: 'Im Ordner liegt ein Stand von einem anderen Gerät.',
    corrupt: 'Die Sicherung im Ordner ist beschädigt.',
  };
  const HOME_WHY = {
    permission: 'der Browser braucht einmal deine Bestätigung.',
    foreign: 'im Ordner liegt ein Stand von einem anderen Gerät.',
    corrupt: 'die Sicherung im Ordner ist beschädigt.',
  };
  const btn = (bk, label, cls = '', ic = '') => `<button class="btn ${cls}" data-bk="${bk}">${ic ? App.icon(ic) + ' ' : ''}${label}</button>`;
  // Abschnitt „Automatische Sicherung“ in den Einstellungen (Inhalt von [data-backup-auto])
  K.card = () => {
    const st = K.status();
    const esc = App.esc;
    if (st.kind === 'unsupported') {
      const h = K.hand();
      const last = h.saved ? when(h.saved) : 'noch nie';
      return `<p class="muted small">Auf diesem Gerät sichert die App nicht von selbst. Tippe oben auf das Sichern-Symbol und lege die Datei in einen Ordner deiner Wahl (z. B. Google Drive oder iCloud Drive).</p>
        <p class="small"><b>Zuletzt gesichert:</b> ${last}${h.dirty ? ' · seitdem geändert' : ''}</p>
        <div class="row">${btn('hand-save', 'Jetzt sichern', 'btn-primary btn-sm', 'backup')}</div>`;
    }
    if (st.kind === 'off') {
      return `<p class="muted small">Die App legt alle Daten von selbst in einen Ordner deiner Wahl. Liegt er in Google Drive, hast du zugleich eine Sicherung außer Haus.</p>
        <div class="row">${btn('pick', 'Ordner wählen', 'btn-primary btn-sm', 'backup')}${btn('restore', 'Aus Ordner wiederherstellen', 'btn-ghost btn-sm')}</div>`;
    }
    const cls = st.kind === 'paused' ? 'warn' : st.kind === 'error' ? 'bad' : 'ok';
    const why = st.kind === 'paused' ? PAUSE_WHY[st.ask] || '' : st.kind === 'error' ? st.detail : '';
    return `<p class="small"><b>Ordner:</b> ${esc(st.folder)} · <b>Gerät:</b> ${esc(st.device)}</p>
      <p class="backup-state ${cls}">${App.icon(cls === 'ok' ? 'backup' : 'alert')} <span>${esc(st.text.replace(' – antippen', ''))}${why ? ' – ' + esc(why) : ''}</span></p>
      <div class="row">
        ${st.kind === 'paused' ? btn('resume', 'Sicherung fortsetzen', 'btn-primary btn-sm') : ''}
        ${st.kind === 'error' ? btn('retry', 'Erneut versuchen', 'btn-primary btn-sm') : ''}
        ${btn('flush', 'Jetzt sichern', 'btn-sm' + (st.kind === 'ok' || st.kind === 'busy' ? ' btn-primary' : ''), 'backup')}
      </div>
      <details class="set-more" data-bk-more><summary>Wiederherstellen und Ordner</summary><div class="row">
        ${btn('restore', 'Aus Ordner wiederherstellen', 'btn-sm')}
        ${btn('versions', 'Früheren Stand wiederherstellen', 'btn-sm')}
        ${btn('pick', 'Anderen Ordner wählen', 'btn-ghost btn-sm')}${btn('disconnect', 'Sicherung trennen', 'btn-ghost btn-sm')}
      </div></details>`;
  };
  // ---------- Sicherung von Hand ----------
  const R = () => App.remindLogic;
  const handOn = () => !dir && !!(R() && App.lsGet && App.lsSet);
  // Stand ohne Ordner: { dirty, saved } – solange es hier nichts Eigenes gibt, ist nichts ungesichert
  K.hand = () => {
    if (!handOn()) return { dirty: false, saved: 0 };
    const h = R().read(App.lsGet);
    return { dirty: !!h.dirty && !K.isEmptyLocal(), saved: h.saved };
  };
  // Öffentlich, damit auch das Üben (schreibt ohne emit) als Änderung zählt
  K.noteChange = () => { if (handOn() && R().touch(App.lsGet, App.lsSet, Date.now())) emit(); };
  // Zweiter Tipp, wenn das Gerät den Teilen-Dialog nicht mehr ohne Nutzergeste öffnet (großes Backup)
  const readyDialog = (blob, name) => new Promise((res) => {
    let out = 'cancelled';
    const md = App.modal({
      title: 'Sicherung ist bereit', body: '<p>Die Backup-Datei ist fertig. Lege sie jetzt in einen Ordner deiner Wahl.</p>',
      foot: '<button class="btn btn-ghost" data-no>Abbrechen</button><button class="btn btn-primary" data-ok>In Dateien sichern</button>',
      onClose: () => res(out),
    });
    md.el.querySelector('[data-no]').onclick = () => md.close();
    md.el.querySelector('[data-ok]').onclick = async () => { const r = await App.shareOrDownload(blob, name); out = r === 'blocked' ? 'cancelled' : r; md.close(); };
  });
  // Komplett-Backup bauen und abgeben: Teilen-Dialog (Geräte ohne Ordnerzugriff) oder Download → shared | downloaded | cancelled | failed
  K.saveByHand = async () => {
    if (handSaving) return 'cancelled';
    handSaving = true; emit();
    let r = 'failed';
    try {
      const { blob, name } = await App.buildExport({ withFiles: true });
      r = await App.shareOrDownload(blob, name, { share: !K.supported() });
      if (r === 'blocked') r = await readyDialog(blob, name);
      if (r === 'shared' || r === 'downloaded') {
        if (R() && App.lsSet) R().saved(App.lsSet, Date.now());
        App.toast(r === 'shared' ? 'Gesichert' : 'Backup gespeichert: ' + name);
      }
    } catch (e) {
      console.error('Sicherung von Hand fehlgeschlagen', e);
      App.toast('Sicherung fehlgeschlagen: ' + ((e && e.message) || e));
    } finally { handSaving = false; emit(); }
    return r;
  };
  // Hinweis an Endpunkten (Runde fertig, Schreibblatt verlassen): kurz, höchstens alle zehn Minuten
  K.nudge = () => {
    const now = Date.now();
    if (!K.hand().dirty || handSaving || !R().nudgeDue(lastNudge, now)) return;
    lastNudge = now;
    App.toast('Noch nicht gesichert', { label: 'Sichern', fn: () => K.saveByHand() });
  };
  // Hinweis auf der Startseite (Inhalt von [data-backup-home]); leer, wenn es nichts zu sagen gibt
  K.homeCard = (o) => {
    const st = K.status();
    if (st.kind === 'paused') {
      return `<div class="card backup-line"><span>${App.icon('alert')} Sicherung pausiert – ${HOME_WHY[st.ask] || HOME_WHY.permission}</span>${btn('resume', 'Sicherung fortsetzen', 'btn-primary btn-sm')}</div>`;
    }
    if (startDirty && !handLater && K.hand().dirty) {
      return `<div class="card backup-line"><span>Letztes Mal nicht gesichert</span>
        <span class="row">${btn('hand-save', 'Sichern', 'btn-primary btn-sm', 'backup')}${btn('hand-later', 'Später', 'btn-ghost btn-sm')}</span></div>`;
    }
    if (st.kind === 'off' && !(o && o.noRestoreHint) && K.isEmptyLocal() && App.lsGet('backup-hint') !== 'off') {
      return `<div class="card backup-line"><span><b>Sicherung einrichten</b><br><span class="muted small">Wähle einen Ordner – die App sichert dort von selbst. Liegt darin schon eine Sicherung, kannst du deine Daten zurückholen.</span></span>
        <span class="row">${btn('pick', 'Ordner wählen', 'btn-primary btn-sm', 'backup')}${btn('hide-hint', 'Ausblenden', 'btn-ghost btn-sm')}</span></div>`;
    }
    return '';
  };
  // Der Hinweis „mach regelmäßig ein Backup“ gilt nur, solange keine automatische Sicherung eingerichtet ist
  K.manualHint = () => !dir;
  // Status in der Seitenleiste
  K.renderStatus = () => {
    const el = document.getElementById && document.getElementById('backup-status');
    if (!el) return;
    let st = K.status();
    if (st.kind === 'off' || st.kind === 'unsupported') {
      // Von Hand: ungesichert → antippen sichert; sonst der letzte Stand; ohne beides keine Zeile
      const h = K.hand();
      const text = handSaving ? 'Sichert …' : h.dirty ? 'Nicht gesichert – antippen' : R() ? R().savedText(h.saved, Date.now()) : '';
      st = { kind: text ? (h.dirty && !handSaving ? 'paused' : 'ok') : 'off', text };
    }
    el.hidden = st.kind === 'off';
    if (el.hidden) return;
    el.className = 'nav-link backup-status ' + (st.kind === 'paused' ? 'warn' : st.kind === 'error' ? 'bad' : '');
    el.title = st.text;
    el.innerHTML = `<span class="dot">${App.icon(st.kind === 'paused' || st.kind === 'error' ? 'alert' : 'backup')}</span><span class="lbl">${App.esc(st.text)}</span>`;
  };
  // Sichern-Symbol in der oberen Leiste: Punkt = es gibt etwas zu tun, Pulsieren = es wird gerade gesichert
  K.renderTop = () => {
    const el = document.getElementById && document.getElementById('backup-top');
    if (!el) return;
    const st = K.status();
    let mark = '', title = 'Sichern';
    if (!dir) {
      const h = K.hand();
      if (handSaving) { mark = 'busy'; title = 'Sichert …'; }
      else if (h.dirty) { mark = 'warn'; title = 'Nicht gesichert – antippen'; }
      else if (h.saved && R()) title = R().savedText(h.saved, Date.now());
    } else {
      mark = st.kind === 'busy' ? 'busy' : st.kind === 'paused' ? 'warn' : st.kind === 'error' ? 'bad' : '';
      title = st.text;
    }
    el.className = 'icon-btn backup-top ' + mark;
    el.title = title;
    el.setAttribute('aria-label', title === 'Sichern' ? title : 'Sichern – ' + title);
  };
  // Alles, was den Zustand zeigt, an Ort und Stelle auffrischen (ohne die Ansicht neu zu zeichnen)
  const refresh = () => {
    K.renderStatus();
    K.renderTop();
    if (!document.querySelector) return;
    const a = document.querySelector('[data-backup-auto]');
    if (a) { const open = !!a.querySelector('[data-bk-more][open]'); a.innerHTML = K.card(); const d = open && a.querySelector('[data-bk-more]'); if (d) d.open = true; }
    // Willkommenskarte folgt dem Sicherungszustand (der Ordner wird beim Start erst nach dem ersten Zeichnen geladen); sie zeichnet die Startseiten-Zeile mit
    if (App.welcome && App.welcome.refresh) App.welcome.refresh();
    else { const h = document.querySelector('[data-backup-home]'); if (h) h.innerHTML = K.homeCard({ noRestoreHint: false }); }
    const m =document.querySelector('[data-backup-manual]'); if (m) m.hidden = !K.manualHint();
  };
  const versionsDialog = async () => {
    const list = await K.versions();
    const body = list.length
      ? `<p class="muted small">Zurückgeholt werden Einträge, Lernstand und Einstellungen. Anlagen und Stiftnotizen bleiben, wie sie jetzt sind. Der jetzige Stand wird vorher im Ordner abgelegt.</p>
        <div class="stack">${list.map((v) => `<button class="btn" data-ver="${App.esc(v.name)}">${App.esc(v.label)}</button>`).join('')}</div>`
      : '<p>Noch keine früheren Stände.</p>';
    const md = App.modal({ title: 'Früheren Stand wiederherstellen', body, foot: '<button class="btn" data-no>Schließen</button>' });
    md.el.querySelector('[data-no]').onclick = () => md.close();
    md.el.querySelectorAll('[data-ver]').forEach((b) => {
      b.onclick = async () => {
        md.close();
        if (await App.confirm(`Den Stand vom ${b.textContent} zurückholen?`, { ok: 'Zurückholen', title: 'Früheren Stand wiederherstellen' })) K.restoreVersion(b.dataset.ver);
      };
    });
  };
  const errorDialog = () => {
    const md = App.modal({ title: 'Sicherung fehlgeschlagen', body: `<p>${App.esc(K.status().detail || '')}</p><p class="muted small">Deine Daten in der App sind davon nicht betroffen. Die Änderungen werden nachgetragen, sobald das Schreiben wieder klappt.</p>`, foot: '<button class="btn" data-no>Schließen</button><button class="btn btn-primary" data-ok>Erneut versuchen</button>' });
    md.el.querySelector('[data-no]').onclick = () => md.close();
    md.el.querySelector('[data-ok]').onclick = () => { md.close(); K.flush({ full: true }); };
  };
  const ACT = {
    pick: () => K.pick(),
    restore: () => K.restoreFromFolder(),
    flush: () => K.flush({ full: true }),
    retry: () => K.flush({ full: true }),
    resume: () => K.resume(),
    versions: versionsDialog,
    disconnect: async () => { if (await App.confirm('Automatische Sicherung trennen? Die Dateien im Ordner bleiben liegen.', { ok: 'Trennen', title: 'Sicherung trennen' })) K.disconnect(); },
    'hand-save': () => K.saveByHand(),
    'hand-later': () => { handLater = true; refresh(); },
    'hide-hint': () => { App.lsSet('backup-hint', 'off'); refresh(); },
    status: () => {
      const k = K.status().kind;
      if (k === 'paused') K.resume(); else if (k === 'error') errorDialog();
      else if (K.hand().dirty) K.saveByHand();
      else location.hash = '#/einstellungen';
    },
    // Symbol oben: ohne Ordner von Hand sichern, mit Ordner sofort schreiben bzw. das Offene erledigen
    top: () => {
      if (!dir) return K.saveByHand();
      const k = K.status().kind;
      if (k === 'paused') return K.resume();
      if (k === 'error') return errorDialog();
      return k === 'busy' ? undefined : K.flush({ full: true });
    },
  };
  const onClick = (e) => {
    const b = e.target.closest && e.target.closest('[data-bk], #backup-status');
    if (!b) return;
    const act = ACT[b.dataset.bk || 'status'];
    if (act) Promise.resolve(act()).catch((er) => { console.error(er); App.toast('Sicherung: ' + ((er && er.message) || er)); });
  };

  // ---------- Start ----------
  K.init = async () => {
    App.dbWritten = dbWritten;
    document.addEventListener('click', onClick);
    if (App.onChange) App.onChange((w) => {
      if (w === 'backup') refresh();
      else if (w !== 'route') K.noteChange();
    });
    try {
      const n = +sessionStorage.getItem('nt-backup-missing');
      if (n) { sessionStorage.removeItem('nt-backup-missing'); App.toast(n === 1 ? '1 Datei fehlt im Ordner.' : `${n} Dateien fehlen im Ordner.`); }
      const took = sessionStorage.getItem('nt-backup-took');
      if (took) { sessionStorage.removeItem('nt-backup-took'); App.toast(`Neuester Stand von ${took} übernommen`); }
      // Backup von Hand eingespielt (views-more.js replaceFromBackup)
      if (sessionStorage.getItem('nt-import-done')) { sessionStorage.removeItem('nt-import-done'); App.toast('Backup eingespielt – Einträge und Lernstand sind jetzt genau wie im Backup.'); }
    } catch (e) { /* egal */ }
    startDirty = !!(R() && App.lsGet && R().read(App.lsGet).dirty);
    document.addEventListener('visibilitychange', () => {
      if (!dir || restoring) return;
      // Verbergen/Schließen: sofort sichern. Zurückkommen: Liegengebliebenes nachholen (auch Stand eines anderen Geräts prüfen).
      if (phase === 'paused') return;
      if (L().isDirty(state)) K.flush();
      else if (visible() && phase === 'ok') K.flush({ check: true }); // hat ein anderes Gerät inzwischen etwas Neueres abgelegt?
    });
    dir = (await metaGet('backupDir')) || null;
    device = (await metaGet('backupDevice')) || null;
    if (!dir) { emit(); return; }
    state = (await metaGet('backupState')) || L().newState();
    if (!device) { device = { id: crypto.randomUUID(), name: 'PC' }; await metaPut('backupDevice', device); }
    if ((await permission()) === 'granted') { phase = 'ok'; schedule(START_WAIT, { full: true }); }
    else { phase = 'paused'; ask = 'permission'; }
    emit();
  };
})(window.App);
