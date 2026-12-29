/* Nihongo Techō – Paket oder Backup öffnen: eine Eingabe für Backup (.json), Paket (.ntpaket, auch als Sammeldatei) und ZIP mit genau einer davon.
   Erst erkennen, dann importieren – bei jeder Unklarheit wird nichts importiert. */
'use strict';
(function (App) {
  const L = App.paketLogic;
  const MSG = {
    PAKET_INHALT: 'In der ZIP-Datei wurde kein Paket und kein Backup gefunden. Erwartet wird genau eine Datei mit der Endung .json oder .ntpaket.',
    PAKET_ZIP: 'Diese ZIP-Datei kann die App nicht lesen. Bitte entpacke sie und wähle die Datei darin.',
    FREMD: 'Das ist keine Nihongo-Techō-Datei.',
    BACKUP: 'Import fehlgeschlagen – die Backup-Datei ist beschädigt.',
    VOLL: 'Der Speicher dieses Geräts ist voll. Es ist nichts verloren gegangen – schaffe Platz und öffne die Datei noch einmal.',
    KAPUTT: 'Diese Paket-Datei ist beschädigt oder zu alt.',
    UNVOLLSTAENDIG: 'Die Datei ist unvollständig – bitte noch einmal herunterladen.',
  };
  const fail = (code) => Object.assign(new Error(MSG[code] || MSG.FREMD), { code });

  const inflate = async (bytes, entry) => {
    const raw = bytes.subarray(entry.dataStart, entry.dataStart + entry.compSize);
    let out;
    if (entry.method === 0) out = raw;
    else {
      if (typeof DecompressionStream !== 'function') throw fail('PAKET_ZIP');
      try { out = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer()); } catch (e) { throw fail('PAKET_ZIP'); }
    }
    if (out.length !== entry.size) throw fail('PAKET_ZIP');
    return out;
  };

  const stripExt = (n) => String(n || '').replace(/\.[^.]*$/, '');

  // Speicher voll: Browser-Fehler oder die Meldung aus App.storageError (dict.js)
  const isQuota = (e) => !!e && (e.name === 'QuotaExceededError' || /^Speicher voll/.test(e.message || ''));
  // Größtes ZIP-Mitglied, das noch im Speicher entpackt wird
  const MAX_ZIP_ENTRY = 2 ** 30;

  const importBackup = async (file) => {
    let r;
    try { r = await App.importData(file); } catch (e) {
      if (e && e.message === MSG.FREMD) throw fail('FREMD');
      if (isQuota(e)) throw fail('VOLL');
      console.error(e);
      throw fail('BACKUP');
    }
    if (r && r.cancelled) return { art: 'backup', text: 'Nichts eingespielt – dein Stand hier bleibt.' };
    if (r && r.replaced) return { art: 'backup', text: 'Backup eingespielt – die App lädt neu …' };
    return { art: 'backup', text: `Importiert: ${r.n} Einträge, ${r.nf} Dateien${r.skipped ? ` · ${r.skipped} Wörter hattest du schon` : ''}` };
  };

  const importAufgaben = async (file) => {
    const name = file.name || '';
    let n;
    try {
      if (!App.exercises || typeof App.exercises.load !== 'function') throw fail('KAPUTT');
      n = await App.exercises.load(file);
    } catch (e) {
      if (isQuota(e)) throw fail('VOLL');
      // anderes Paket im selben Behälter: eins der Workbooks (Kanji Look and Learn, Genki I + II)
      if (e && e.code === 'pack' && App.workbook) {
        let k;
        try { k = await App.workbook.load(file); } catch (e2) { if (isQuota(e2)) throw fail('VOLL'); if (e2 && e2.code && e2.message) throw e2; throw fail('KAPUTT'); }
        return { art: 'aufgaben', text: `Paket ‚${k.title}‘ eingelesen – ${k.n} Abschnitte` };
      }
      if (e && e.code && e.message) throw e;
      throw fail('KAPUTT');
    }
    const d = App.exercises.dir && App.exercises.dir();
    const titel = d && d.pack === 'genki1-aufgaben' ? 'Genki Aufgaben' : stripExt(name);
    const pdfs = d && d.pages ? d.pages.length : 0;
    return { art: 'aufgaben', text: `Paket ‚${titel}‘ eingelesen – ${n} Aufgaben${pdfs ? `, ${pdfs} Buchseiten-PDFs` : ''}` };
  };

  // Sammeldatei: erst alles prüfen, dann ein Paket nach dem anderen einlesen (nur das jeweilige liegt im Speicher)
  const importSammel = async (file) => {
    const bytes = async (a, b) => new Uint8Array(await file.slice(a, b).arrayBuffer());
    const head = await bytes(0, L.SET_HEAD);
    if (head.length < L.SET_HEAD) throw fail('UNVOLLSTAENDIG');
    const dirEnd = L.SET_HEAD + L.setDirLen(head);
    if (dirEnd > file.size) throw fail('UNVOLLSTAENDIG');
    let parts;
    try { parts = L.setParts(await bytes(L.SET_HEAD, dirEnd), file.size); } catch (e) { throw fail(e.code); }
    for (const p of parts) if (L.kind(await bytes(p.start, p.start + 64)) !== 'ntpaket') throw fail('KAPUTT');
    const done = [];
    for (const p of parts) {
      if (App.toast) App.toast(`${p.name} wird eingelesen (${done.length + 1} von ${parts.length}) …`);
      try { await importAufgaben(new File([file.slice(p.start, p.end)], p.name + '.ntpaket')); } catch (e) {
        throw Object.assign(new Error(`${p.name}: ${e.message}${done.length ? ` Schon eingelesen: ${done.join(', ')}.` : ''}`), { code: e.code });
      }
      done.push(p.name);
    }
    return { art: 'aufgaben', text: `Alles eingelesen: ${done.join(', ')}` };
  };
  // Für die Karten der einzelnen Pakete: dort darf auch die Sammeldatei gewählt werden
  const isSammel = async (file) => L.kind(new Uint8Array(await file.slice(0, 64).arrayBuffer())) === 'sammel';

  const open = async (file) => {
    // Nur den Anfang lesen; große Backups werden nicht vorab kopiert (nur ZIP muss ganz in den Speicher)
    let k = L.kind(new Uint8Array(await file.slice(0, 64).arrayBuffer()));
    let target = file;
    if (k === 'zip') {
      const bytes = new Uint8Array(await file.arrayBuffer());
      let e;
      try { e = L.pick(L.zipEntries(bytes)); } catch (er) { throw fail(er.code); }
      if (e.size > MAX_ZIP_ENTRY) throw fail('PAKET_ZIP');
      const inner = await inflate(bytes, e);
      k = L.kind(inner.subarray(0, 64));
      if (k !== 'json' && k !== 'ntpaket' && k !== 'sammel') throw fail('PAKET_INHALT');
      target = new File([inner], e.name.split('/').pop(), k === 'json' ? { type: 'application/json' } : {});
    }
    if (k === 'json') return importBackup(target);
    if (k === 'ntpaket') return importAufgaben(target);
    if (k === 'sammel') return importSammel(target);
    throw fail('FREMD');
  };

  App.paket = { open, isSammel };
})(window.App);
