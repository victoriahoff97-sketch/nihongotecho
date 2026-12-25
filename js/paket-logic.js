/* Nihongo Techō – Paket oder Backup öffnen: Art erkennen und ZIP-Verzeichnis lesen. Nur Logik, kein DOM. */
'use strict';
(function (App) {
  const fail = (code) => Object.assign(new Error(code), { code });

  // Sammeldatei: mehrere Paket-Dateien (.ntpaket) in einer, z. B. „Genki-Komplett“.
  // Kennung (5 Bytes) · Länge des Verzeichnisses (4 Bytes, Little Endian) · Verzeichnis { parts: [{ name, size }] } · Pakete hintereinander.
  // So lässt sich jedes Paket einzeln aus der Datei schneiden, ohne alles auf einmal in den Speicher zu holen.
  const SET_MAGIC = 'NTPKS';
  const SET_HEAD = SET_MAGIC.length + 4;
  const setHead = (parts) => {
    const dir = new TextEncoder().encode(JSON.stringify({ parts }));
    const out = new Uint8Array(SET_HEAD + dir.length);
    for (let i = 0; i < SET_MAGIC.length; i++) out[i] = SET_MAGIC.charCodeAt(i);
    new DataView(out.buffer).setUint32(SET_MAGIC.length, dir.length, true);
    out.set(dir, SET_HEAD);
    return out;
  };
  const setDirLen = (head) => new DataView(head.buffer, head.byteOffset, head.byteLength).getUint32(SET_MAGIC.length, true);
  // Verzeichnis prüfen: die Pakete müssen die Datei genau füllen (sonst ist sie abgeschnitten)
  const setParts = (dirBytes, fileSize) => {
    let dir;
    try { dir = JSON.parse(new TextDecoder().decode(dirBytes)); } catch (e) { throw fail('KAPUTT'); }
    if (!dir || !Array.isArray(dir.parts) || !dir.parts.length) throw fail('KAPUTT');
    let pos = SET_HEAD + dirBytes.length;
    const out = dir.parts.map((p) => {
      if (!p || typeof p.name !== 'string' || !(p.size > 0)) throw fail('KAPUTT');
      const start = pos;
      pos += p.size;
      return { name: p.name, start, end: pos };
    });
    if (pos !== fileSize) throw fail('UNVOLLSTAENDIG');
    return out;
  };

  // Art der Datei am Anfang erkennen (nicht an der Endung)
  const kind = (head) => {
    const b = head || new Uint8Array(0);
    const is = (s) => b.length >= s.length && Array.from(s).every((c, i) => b[i] === c.charCodeAt(0));
    if (is('NTPK1')) return 'ntpaket';
    if (is(SET_MAGIC)) return 'sammel';
    if (b.length >= 4 && b[0] === 0x50 && b[1] === 0x4b && b[2] === 3 && b[3] === 4) return 'zip';
    let i = b.length >= 3 && b[0] === 0xef && b[1] === 0xbb && b[2] === 0xbf ? 3 : 0;
    while (i < b.length && (b[i] === 0x20 || b[i] === 0x09 || b[i] === 0x0a || b[i] === 0x0d)) i++;
    return b[i] === 0x7b ? 'json' : 'unknown';
  };

  // Zentralverzeichnis lesen; dataStart kommt aus dem lokalen Header
  const zipEntries = (bytes) => {
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    const u16 = (p) => dv.getUint16(p, true), u32 = (p) => dv.getUint32(p, true);
    let eocd = -1;
    for (let p = bytes.length - 22; p >= Math.max(0, bytes.length - 22 - 65535); p--) {
      if (u32(p) === 0x06054b50) { eocd = p; break; }
    }
    if (eocd < 0) throw fail('PAKET_ZIP');
    const count = u16(eocd + 10), cdSize = u32(eocd + 12), cdOff = u32(eocd + 16);
    if (count === 0xffff || cdSize === 0xffffffff || cdOff === 0xffffffff) throw fail('PAKET_ZIP');
    if (cdOff + cdSize > eocd) throw fail('PAKET_ZIP');
    const out = [];
    let p = cdOff;
    for (let i = 0; i < count; i++) {
      if (p + 46 > bytes.length || u32(p) !== 0x02014b50) throw fail('PAKET_ZIP');
      const flags = u16(p + 8), method = u16(p + 10), compSize = u32(p + 20), size = u32(p + 24);
      const nl = u16(p + 28), el = u16(p + 30), cl = u16(p + 32), lho = u32(p + 42);
      if ((flags & 1) || compSize === 0xffffffff || size === 0xffffffff || lho === 0xffffffff) throw fail('PAKET_ZIP');
      if (p + 46 + nl > bytes.length) throw fail('PAKET_ZIP');
      const name = new TextDecoder().decode(bytes.subarray(p + 46, p + 46 + nl));
      if (lho + 30 > bytes.length || u32(lho) !== 0x04034b50) throw fail('PAKET_ZIP');
      const dataStart = lho + 30 + u16(lho + 26) + u16(lho + 28);
      if (dataStart + compSize > bytes.length) throw fail('PAKET_ZIP');
      out.push({ name, method, compSize, size, dataStart });
      p += 46 + nl + el + cl;
    }
    return out;
  };

  // Genau eine Datei .json oder .ntpaket muss übrig bleiben
  const pick = (entries) => {
    const hits = entries.filter((e) => {
      if (e.name.endsWith('/') || /^__MACOSX\//i.test(e.name)) return false;
      const base = e.name.split('/').pop();
      return !base.startsWith('.') && /\.(json|ntpaket)$/i.test(base);
    });
    if (hits.length !== 1) throw fail('PAKET_INHALT');
    if (hits[0].method !== 0 && hits[0].method !== 8) throw fail('PAKET_ZIP');
    return hits[0];
  };

  // Grobe Form einer Backup-/Paket-Datei (Export: items, optional files, settings.sources) – vor dem ersten Schreiben prüfen
  const isObj = (v) => v !== null && typeof v === 'object' && !Array.isArray(v);
  const backupShape = (data) => {
    if (!isObj(data)) return false;
    if (!Array.isArray(data.items) || !data.items.every((it) => isObj(it) && typeof it.id === 'string' && typeof it.type === 'string')) return false;
    if (data.files !== undefined && (!Array.isArray(data.files) || !data.files.every((f) => isObj(f) && isObj(f.meta) && f.meta.id !== undefined && f.meta.id !== null))) return false;
    if (data.settings !== undefined && data.settings !== null && isObj(data.settings) && data.settings.sources !== undefined && !Array.isArray(data.settings.sources)) return false;
    return true;
  };

  // Teilen-Paket: neue Vokabeln überspringen, die es schon gibt (gleiche Schreibung bzw. gleiche Kana ohne Kanji) –
  // auch innerhalb des Pakets. Einträge mit bekannter id werden wie bisher aktualisiert. dupes = App.autofillLogic.dupes
  const shareSkip = (existing, incoming, dupes) => {
    const have = new Map((existing || []).map((it) => [it.id, it]));
    const skip = new Set();
    for (const it of incoming || []) {
      if (have.has(it.id)) continue;
      if (it.type === 'vocab' && dupes(Array.from(have.values()), it).some((d) => d.kind === 'same')) { skip.add(it.id); continue; }
      have.set(it.id, it);
    }
    return skip;
  };

  // Backup einspielen = ersetzen (wie „Aus Ordner wiederherstellen“), nicht zusammenführen: sonst bleiben Karten, die auf dem
  // anderen Gerät nur verschoben (Pausieren/Urlaub ändert due, nicht last) oder aus der Lernschlange genommen wurden, hier alt.
  // Liefert die Schritte für App.db.replace (eine Transaktion). Unberührte Seed-Einträge fehlen im Backup – die legt der
  // Start danach wieder an. Buchseiten aus dem Buchaufgaben-Paket (packFile) verlassen die App nie und bleiben hier.
  // local = { packs, files, inkRows: [{ key, fileId }], blobIds, isLevel(id) } · blobs = [{ id, blob }] aus data.files
  const replaceOps = (data, local, blobs) => {
    const packs = {};
    Object.entries(local.packs || {}).forEach(([id, m]) => { if (!local.isLevel(id)) packs[id] = m; });
    const meta = [
      { key: 'packs', value: Object.assign(packs, data.packs || {}) },
      { key: 'deletedPackItems', value: Array.isArray(data.deletedPackItems) ? data.deletedPackItems : [] },
    ];
    // ältere Backups ohne deletedSeeds: die Liste hier bleibt
    if (Array.isArray(data.deletedSeeds)) meta.push({ key: 'deletedSeeds', value: data.deletedSeeds });
    if (isObj(data.settings)) meta.push({ key: 'settings', value: data.settings });
    if (data.exams) meta.push({ key: 'exams', value: data.exams });
    if (data.sudoku) meta.push({ key: 'sudoku', value: data.sudoku });
    const ops = [
      { store: 'items', clear: true, put: data.items },
      { store: 'srs', clear: true, put: Array.isArray(data.srs) ? data.srs : [] },
      { store: 'meta', put: meta },
    ];
    // Backup „Ohne Dateien“: Dateien und Stiftnotizen hier bleiben, wie sie sind
    if (Array.isArray(data.files)) {
      const keep = (local.files || []).filter((f) => f.packFile);
      const keepIds = new Set(keep.map((f) => f.id));
      const files = keep.concat(data.files.map((x) => x.meta).filter((m) => !keepIds.has(m.id)));
      ops.push({ store: 'files', clear: true, put: files });
      ops.push({ store: 'blobs', del: (local.blobIds || []).filter((id) => !keepIds.has(id)), put: (blobs || []).filter((b) => !keepIds.has(b.id)) });
      ops.push({ store: 'ink', del: (local.inkRows || []).filter((r) => !keepIds.has(r.fileId)).map((r) => r.key), put: (data.ink || []).filter((r) => r && r.key && !keepIds.has(r.fileId)) });
      ops.push({ store: 'thumbs', clear: true }); // Vorschaubilder gehören zu den alten Dateien – werden neu erzeugt
    }
    return ops;
  };

  App.paketLogic = { SET_HEAD, setHead, setDirLen, setParts, kind, zipEntries, pick, backupShape, shareSkip, replaceOps };
})(window.App);
