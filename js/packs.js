/* Nihongo Techō – Paket-Verwaltung (JLPT-Level, Wörterbuch) und Seiten „Pakete“ (inkl. WaniKani und Teilen) und „Lizenzen“ */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const S = App.store;

  // Level-Paketdateien laden (bereits geladene Daten werden wiederverwendet)
  async function loadLevelItems(pack) {
    const out = [];
    for (const file of pack.files) {
      const key = App.packDataKey(file);
      const src = 'packs/' + file;
      if (!(window.PACK_DATA && Array.isArray(window.PACK_DATA[key]))) {
        App.unloadScript(src); // falls das Skript-Element noch da ist, die Daten aber schon freigegeben wurden
        await App.loadScript(src);
      }
      const rows = (window.PACK_DATA || {})[key];
      if (!Array.isArray(rows)) throw new Error('Paketdatei ohne Inhalt: ' + file);
      out.push(...rows);
    }
    return out;
  }
  function freeLevel(pack) {
    pack.files.forEach((file) => {
      if (window.PACK_DATA) delete window.PACK_DATA[App.packDataKey(file)];
      App.unloadScript('packs/' + file);
    });
  }
  // Strichfolge der Paket-Kanji (packs/<id>/strokes.js): kommt erst mit dem Freischalten des Pakets und liegt dann
  // wie eine einzeln heruntergeladene Strichfolge im Speicher (meta "kvg:<Zeichen>", siehe js/stroke.js)
  async function installStrokes(pack) {
    if (!pack.strokes) return;
    const key = App.packDataKey(pack.strokes);
    const src = 'packs/' + pack.strokes;
    if (!(window.PACK_DATA && window.PACK_DATA[key])) {
      App.unloadScript(src);
      await App.loadScript(src);
    }
    const data = (window.PACK_DATA || {})[key];
    if (!data) throw new Error('Paketdatei ohne Inhalt: ' + pack.strokes);
    const rows = Object.entries(data).filter(([ch]) => !(window.KVG && window.KVG[ch]))
      .map(([ch, paths]) => ({ key: 'kvg:' + ch, value: paths, pack: pack.id }));
    if (rows.length) {
      try { await App.db.putMany('meta', rows); } catch (e) { throw App.storageError(e); }
    }
    delete window.PACK_DATA[key];
    App.unloadScript(src);
  }
  // beim Entfernen des Pakets: Strichfolgen wieder löschen, außer das Kanji ist geblieben (gelernt, markiert …)
  async function removeStrokes(id) {
    const chars = new Set(App.itemsOf('kanji').map((k) => k.char));
    const del = (await App.db.all('meta')).filter((m) => m.pack === id && String(m.key).startsWith('kvg:') && !chars.has(String(m.key).slice(4)))
      .map((m) => m.key);
    if (del.length) await App.db.delMany('meta', del);
  }
  const deletedSet = async () => new Set(((await App.db.get('meta', 'deletedPackItems')) || {}).value || []);
  const plan = async (pack) => {
    const all = Array.from(S.items.values());
    const items = await loadLevelItems(pack);
    const res = App.planMerge(items, all, {
      packId: pack.id, level: pack.level, deleted: await deletedSet(),
      ctx: { srs: S.srs, sessionRefs: App.allRefs(all, S.files.values()) },
    });
    res.items = items;
    return res;
  };
  // Reste aufräumen, die die aktuelle Paketversion nicht mehr führt (App.planPackOrphans): unberührte fliegen raus,
  // sonst geht der Rest im Eintrag desselben Worts auf (Lernstand: der weiter fortgeschrittene gewinnt).
  // Ebenso Paket-Vokabeln, die es genauso schon als anderen Eintrag gibt (App.planPackDupes, ゆっくり neben Genki).
  // V2: läuft auf jedem Gerät noch einmal, damit die schon vorhandenen Doppelten verschwinden.
  // V3: dazu Einträge, deren Kennung das Paket einem anderen Wort gegeben hat (planPackDupes.force, 暗い → ～ぐらい)
  const ORPHANS_DONE = 'packOrphansV3';
  const EMPTY_DE_DONE = 'packEmptyDeV1'; // einmalige Reparatur: leeres Deutsch bearbeiteter Paket-Einträge
  async function tidyOrphans(pack, items) {
    if (!App.planPackOrphans || !App.planSeedCleanup) return 0;
    const all = Array.from(S.items.values());
    const o = App.planPackOrphans(items, all, pack.id, { srs: S.srs, sessionRefs: App.allRefs(all, S.files.values()) });
    const d = App.planPackDupes ? App.planPackDupes(items, all.filter((it) => !(it.id in o.map) && !o.del.includes(it.id)), pack.id) : { map: {}, star: [], force: [] };
    const g = App.planGrammarFold(all); // Grammatik, die es schon als Genki-Punkt gibt (auch mit Lernstand)
    const force = new Set(d.force || []);
    const r = App.planSeedCleanup({ ...o.map, ...d.map, ...g.map }, all, S.srs, { force });
    // der verbleibende Eintrag gehört jetzt auch zum Paket (Stern übernommen, Paket-Kennung in packs)
    const byId = new Map(App.patchPuts(r.putItems, g.patch, (id) => S.items.get(id)).map((it) => [it.id, it]));
    const touch = (id, fn) => { const cur = byId.get(id) || S.items.get(id); if (cur) byId.set(id, fn(Object.assign({}, cur))); };
    o.star.concat(d.star).forEach((id) => touch(id, (it) => Object.assign(it, { star: true })));
    Object.values(d.map).forEach((id) => touch(id, (it) => Object.assign(it, { packs: [...new Set([...(Array.isArray(it.packs) ? it.packs : []), pack.id])] })));
    const putItems = [...byId.values()];
    const delItems = r.delItems.concat(o.del);
    if (!delItems.length && !r.delSrs.length) return 0;
    r.putSrs.forEach((x) => S.srs.set(x.id, x));
    r.delSrs.forEach((id) => S.srs.delete(id));
    putItems.forEach((it) => S.items.set(it.id, it));
    delItems.forEach((id) => S.items.delete(id));
    if (r.putSrs.length) await App.db.putMany('srs', r.putSrs);
    if (putItems.length) await App.db.putMany('items', putItems);
    if (r.delSrs.length) await App.db.delMany('srs', r.delSrs);
    if (delItems.length) await App.db.delMany('items', delItems);
    // frei gewordene Kennungen: das Wort, das das Paket jetzt darunter führt, wie beim Freischalten anlegen
    const freed = new Set(r.delItems.filter((id) => force.has(id)));
    if (freed.size) {
      const now = Array.from(S.items.values());
      const adds = App.planMerge(items, now, { packId: pack.id, level: pack.level, deleted: await deletedSet(), ctx: { srs: S.srs, sessionRefs: App.allRefs(now, S.files.values()) } })
        .adds.filter((it) => freed.has(it.id));
      adds.forEach((it) => S.items.set(it.id, it));
      if (adds.length) await App.db.putMany('items', adds);
    }
    return delItems.length;
  }
  const orphansDone = async () => ((await App.db.get('meta', ORPHANS_DONE)) || {}).value || [];
  const markOrphansDone = async (id) => {
    const done = await orphansDone();
    if (!done.includes(id)) await App.db.put('meta', { key: ORPHANS_DONE, value: done.concat(id) });
  };

  App.packs = {
    state: () => App.packMeta.read(),

    status: (pack) => {
      if (!pack || !pack.available) return 'unavailable';
      const m = App.packMeta.cached()[pack.id];
      if (!m) return 'locked';
      if (pack.kind === 'dict' && !m.complete) return 'partial';
      if ((pack.version || 0) > (m.version || 0)) return 'update';
      return 'installed';
    },

    // Zahlen für die Bestätigung, ohne etwas zu schreiben
    preview: async (id) => {
      const pack = App.packById(id);
      if (!pack || pack.kind !== 'level') throw new Error('Unbekanntes Level-Paket: ' + id);
      return (await plan(pack)).counts;
    },

    install: async (id, onProgress = () => {}) => {
      const pack = App.packById(id);
      if (!pack) throw new Error('Unbekanntes Paket: ' + id);
      if (pack.kind === 'dict') return App.dict.install(id, onProgress);
      onProgress(0.1, 'Paketdateien werden geladen …');
      const res = await plan(pack); // scheitert das Laden, wird nichts geschrieben
      onProgress(0.5, 'Einträge werden gespeichert …');
      const puts = res.adds.concat(res.updates);
      // eigene Einträge, die planMerge überspringt (Inhalt unverändert/bearbeitet), aber ohne dieses Paket in packs
      // (z. B. beim Entfernen behalten und jetzt wieder freigeschaltet): Paket-Kennung wieder eintragen
      const done = new Set(puts.map((it) => it.id));
      S.items.forEach((it) => {
        if (it._pack === id && !done.has(it.id) && !(Array.isArray(it.packs) && it.packs.includes(id))) {
          puts.push(Object.assign({}, it, { packs: [...(Array.isArray(it.packs) ? it.packs : []), id] }));
        }
      });
      if (puts.length) {
        try { await App.db.putMany('items', puts); } catch (e) { throw App.storageError(e); }
      }
      puts.forEach((it) => S.items.set(it.id, it));
      // eigene, unberührte Einträge, deren Wort jetzt ein anderer Eintrag führt (kein Eintrag in meta.deletedPackItems)
      if (res.removes.length) {
        await App.db.delMany('items', res.removes);
        res.removes.forEach((x) => S.items.delete(x));
      }
      await tidyOrphans(pack, res.items);
      await markOrphansDone(id);
      onProgress(0.8, 'Strichfolgen werden gespeichert …');
      await installStrokes(pack);
      await App.packMeta.set(id, { version: pack.version, installed: Date.now() });
      freeLevel(pack);
      onProgress(1, 'Fertig');
      App.emit('items');
      return res.counts;
    },

    // Entfernt unberührte Paket-Einträge; eingestufte, markierte, bearbeitete oder verknüpfte bleiben
    remove: async (id) => {
      const pack = App.packById(id);
      if (pack && pack.kind === 'dict') { await App.dict.remove(id); return { removed: 0, kept: 0 }; }
      const sessionRefs = App.sessionRefs();
      const del = [];
      const upd = [];
      let kept = 0;
      const installed = App.packMeta.cached();
      for (const it of S.items.values()) {
        const packs = Array.isArray(it.packs) ? it.packs : [];
        const rest = packs.filter((x) => x !== id);
        // eigener Eintrag oder verwaister Eintrag eines nicht (mehr) installierten Pakets, das zuletzt über dieses Paket hing
        const own = it._pack === id || (it._pack && packs.includes(id) && !installed[it._pack]);
        if (own && !rest.length && App.isRemovable(it, { srs: S.srs, sessionRefs })) { del.push(it.id); continue; }
        if (it._pack === id) kept++;
        if (rest.length !== packs.length) upd.push(Object.assign({}, it, { packs: rest }));
      }
      if (del.length) await App.db.delMany('items', del);
      if (upd.length) await App.db.putMany('items', upd);
      del.forEach((x) => S.items.delete(x));
      upd.forEach((it) => S.items.set(it.id, it));
      await removeStrokes(id);
      await App.packMeta.set(id, null);
      App.emit('items');
      return { removed: del.length, kept };
    },

    // Installierte JLPT-Pakete beim Start von selbst auf die neue Version bringen – wie der Knopf „Aktualisieren“:
    // Lernstand und eigene Änderungen bleiben. Scheitert ein Paket (z. B. offline), versucht es der nächste Start wieder.
    autoUpdate: async () => {
      const due = (window.PACKS || []).filter((p) => p.kind === 'level' && App.packs.status(p) === 'update');
      const done = [];
      for (const p of due) {
        if (busy) break; // auf der Seite „Pakete“ läuft gerade etwas
        busy = { id: p.id, pct: 0, text: 'Wird aktualisiert …' };
        rerender();
        try { await App.packs.install(p.id, setProgress); done.push(p); } catch (e) { console.error(e); } finally { busy = null; rerender(); }
      }
      if (done.length) App.toast(`JLPT-Pakete aktualisiert: ${done.map((p) => p.level).join(', ')} – dein Lernstand bleibt`);
      // einmal je Paket: Reste aus früheren Paketversionen aufräumen (vor dieser Regel blieben sie stehen)
      const seen = await orphansDone();
      let tidied = 0;
      for (const p of (window.PACKS || []).filter((x) => x.kind === 'level' && App.packs.status(x) === 'installed' && !seen.includes(x.id))) {
        if (busy) break;
        try { tidied += await tidyOrphans(p, await loadLevelItems(p)); await markOrphansDone(p.id); } catch (e) { console.error(e); } finally { freeLevel(p); }
      }
      // einmal je Paket: bearbeitete Einträge mit leerem Deutsch bekommen das Deutsch des Pakets (App.planEmptyDe)
      const deSeen = ((await App.db.get('meta', EMPTY_DE_DONE)) || {}).value || [];
      for (const p of (window.PACKS || []).filter((x) => x.kind === 'level' && App.packs.status(x) === 'installed' && !deSeen.includes(x.id))) {
        if (busy) break;
        try {
          const fix = App.planEmptyDe(await loadLevelItems(p), Array.from(S.items.values()), p.id);
          const now = Date.now();
          fix.forEach((it) => { it.updated = now; S.items.set(it.id, it); });
          if (fix.length) await App.db.putMany('items', fix);
          tidied += fix.length;
          deSeen.push(p.id);
          await App.db.put('meta', { key: EMPTY_DE_DONE, value: deSeen });
        } catch (e) { console.error(e); } finally { freeLevel(p); }
      }
      if (tidied) App.emit('items');
      return done.map((p) => p.id);
    },
  };

  // ---------- Seite „Pakete“ ----------
  const STATUS = {
    locked: ['Nicht freigeschaltet', ''],
    installed: ['Installiert', 'ok'],
    update: ['Aktualisierung verfügbar', 'warn'],
    unavailable: ['Noch nicht verfügbar', 'off'],
    partial: ['Import unvollständig', 'warn'],
  };
  const num = (n) => Number(n || 0).toLocaleString('de-DE');
  const mb = (bytes) => (bytes / 1e6).toLocaleString('de-DE', { maximumFractionDigits: bytes < 1e8 ? 1 : 0 }) + ' MB';
  const kbSize = (kb) => (kb ? mb(kb * 1000) : '');
  let busy = null; // {id, pct, text} während einer Installation

  function packCard(p) {
    const st = App.packs.status(p);
    const m = App.packMeta.cached()[p.id];
    const [label, cls] = STATUS[st];
    const isLevel = p.kind === 'level';
    const nums = isLevel
      ? `${num(p.counts.vocab)} Wörter · ${num(p.counts.kanji)} Kanji · ${num(p.counts.grammar)} Grammatikpunkte`
      : `${num(p.entries)} Einträge · ${p.files.length} Teile`;
    const dis = busy ? 'disabled' : '';
    let btns = '';
    if (st === 'unavailable') btns = '<button class="btn btn-sm" disabled>Noch nicht verfügbar</button>';
    else if (isLevel) {
      if (st === 'locked') btns = `<button class="btn btn-sm btn-primary" data-act="unlock" data-id="${p.id}" ${dis}>${icon('plus')} Freischalten</button>`;
      else btns = `<button class="btn btn-sm ${st === 'update' ? 'btn-primary' : ''}" data-act="update" data-id="${p.id}" ${dis}>${icon('replay')} Aktualisieren</button>
        <button class="btn btn-sm btn-ghost btn-danger" data-act="remove" data-id="${p.id}" ${dis}>${icon('trash')} Entfernen</button>`;
    } else {
      if (st === 'locked') btns = `<button class="btn btn-sm btn-primary" data-act="dict" data-id="${p.id}" ${dis}>${icon('download')} Installieren</button>`;
      else if (st === 'partial') btns = `<button class="btn btn-sm btn-primary" data-act="resume" data-id="${p.id}" ${dis}>${icon('play')} Import fortsetzen</button>`;
      else if (st === 'update') btns = `<button class="btn btn-sm btn-primary" data-act="dict" data-id="${p.id}" ${dis}>${icon('replay')} Aktualisieren</button>`;
      if (st !== 'locked') btns += `<button class="btn btn-sm btn-ghost btn-danger" data-act="remove" data-id="${p.id}" ${dis}>${icon('trash')} Entfernen</button>`;
    }
    const partial = st === 'partial' && m ? `<p class="small muted">${(m.chunksDone || []).length} von ${p.files.length} Teilen importiert</p>` : '';
    const prog = busy && busy.id === p.id
      ? `<div class="pack-prog" data-prog><div class="progress"><i style="width:${Math.round(busy.pct * 100)}%"></i></div><p class="small muted" data-prog-text>${esc(busy.text || '')}</p></div>` : '';
    return `<div class="card pack-card ${st === 'unavailable' ? 'is-off' : ''}">
      <div class="row between"><h3>${isLevel ? `<span class="badge lvl lvl-${p.id}">${esc(p.level)}</span> ` : ''}${esc(p.title)}</h3><span class="pack-status ${cls}">${label}</span></div>
      <p class="small">${nums}</p>
      <p class="small muted">${p.sizeKB ? 'Größe: ' + kbSize(p.sizeKB) + ' · ' : ''}Version ${p.version}${m && m.version && m.version !== p.version ? ` (installiert: ${m.version})` : ''}</p>
      ${partial}${prog}
      <div class="row pack-btns">${btns}</div></div>`;
  }

  async function fillStorage(el) {
    let line = 'Die Speicheranzeige wird von diesem Browser nicht unterstützt.';
    let pct = null;
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const e = await navigator.storage.estimate();
        line = `Belegt: ${mb(e.usage || 0)} von ${mb(e.quota || 0)}`;
        if (e.quota) pct = Math.min(1, (e.usage || 0) / e.quota);
      }
    } catch (err) { /* Anzeige bleibt beim Hinweis */ }
    const rows = (window.PACKS || []).filter((p) => App.packMeta.cached()[p.id])
      .map((p) => `<li>${esc(p.title)}: ${kbSize(p.sizeKB) || '–'}${App.packs.status(p) === 'partial' ? ' (teilweise)' : ''}</li>`);
    let files = 0;
    S.files.forEach((f) => { files += f.size || 0; });
    rows.push(`<li>Eigene Dateien: ${mb(files)}</li>`);
    if (!el.isConnected) return;
    el.innerHTML = `<p>${esc(line)}</p>${pct != null ? `<div class="progress"><i style="width:${Math.max(1, Math.round(pct * 100))}%"></i></div>` : ''}
      <ul class="small pack-sizes">${rows.join('')}</ul>`;
  }

  function setProgress(pct, text) {
    if (!busy) return;
    busy.pct = pct;
    if (text) busy.text = text;
    const box = document.querySelector('[data-prog]');
    if (box) {
      box.querySelector('.progress > i').style.width = Math.round(pct * 100) + '%';
      box.querySelector('[data-prog-text]').textContent = busy.text;
    }
  }
  const rerender = () => { if (App.parseHash().path === '/pakete') App.render(true); };

  async function run(id, text, fn) {
    busy = { id, pct: 0, text };
    rerender();
    const t0 = Date.now();
    try {
      const r = await fn(setProgress);
      return { ok: true, r, ms: Date.now() - t0 };
    } catch (e) {
      console.error(e);
      App.toast(e.message || String(e));
      return { ok: false };
    } finally {
      busy = null;
      rerender();
    }
  }

  async function onAction(act, id) {
    const p = App.packById(id);
    if (!p) return;
    if (act === 'unlock' || act === 'update') {
      busy = { id, pct: 0.05, text: 'Vorschau wird berechnet …' };
      rerender();
      let c;
      try { c = await App.packs.preview(id); } catch (e) { App.toast('Paket konnte nicht geladen werden: ' + e.message); return; } finally { busy = null; rerender(); }
      const tagged = c.tagged.vocab + c.tagged.kanji + c.tagged.grammar;
      const verb = act === 'unlock' ? 'freischalten' : 'aktualisieren';
      const msg = `${p.level} ${verb}: ${num(c.added.vocab)} neue Wörter, ${num(c.added.kanji)} Kanji, ${num(c.added.grammar)} Grammatikpunkte werden hinzugefügt, ${num(tagged)} vorhandene Einträge bekommen das Niveau ${p.level}`;
      if (!(await App.confirm(msg, { ok: act === 'unlock' ? 'Freischalten' : 'Aktualisieren', danger: false }))) return;
      const res = await run(id, 'Wird installiert …', (prog) => App.packs.install(id, prog));
      if (res.ok) App.toast(`${p.title}: ${num(res.r.added.vocab + res.r.added.kanji + res.r.added.grammar)} Einträge hinzugefügt`);
    }
    if (act === 'dict' || act === 'resume') {
      if (act === 'dict' && !(await App.confirm(`${p.title} installieren? ${num(p.entries)} Einträge, etwa ${kbSize(p.sizeKB)}. Der Import kann einige Minuten dauern; wird er unterbrochen, kannst du ihn später fortsetzen.`, { ok: 'Installieren', danger: false }))) return;
      const res = await run(id, 'Import startet …', (prog) => App.dict.install(id, prog));
      if (res.ok) App.toast(`${p.title} installiert (${Math.round(res.ms / 1000)} s)`);
    }
    if (act === 'remove') {
      const msg = p.kind === 'level'
        ? `${p.title} entfernen? Einträge, die du eingestuft, markiert, bearbeitet oder in Unterrichtsstunden verwendet hast, bleiben erhalten.`
        : `${p.title} entfernen? Die Wörterbuch-Einträge dieses Pakets werden gelöscht.`;
      if (!(await App.confirm(msg, { ok: 'Entfernen' }))) return;
      const res = await run(id, 'Wird entfernt …', () => App.packs.remove(id));
      if (res.ok) App.toast(p.kind === 'level' ? `${num(res.r.removed)} Einträge entfernt, ${num(res.r.kept)} behalten` : `${p.title} entfernt`);
    }
  }

  // Teilen-Paket: eigene Einträge für Freunde (Gegenstück zu „Paket hochladen“)
  const shareCard = () => `<div class="card" data-share-card><h3>Teilen-Paket erstellen</h3><p class="muted small">Ein Paket mit deinen eigenen Einträgen (z. B. alle Vokabeln aus NHK Easy oder deine Unterrichtsnotizen). Deine Freunde öffnen es oben unter „Paket hochladen“ – ihr Lernstand bleibt getrennt. Unveränderte Einträge aus JLPT, Genki und WaniKani gehen nicht mit, die schalten deine Freunde selbst frei.</p>
    <div class="field"><label>Bereiche</label><div class="chips" data-share-sec>${[['vocab', 'Vokabeln'], ['grammar', 'Grammatik'], ['kanji', 'Kanji'], ['phrase', 'Ausdrücke'], ['session', 'Unterricht'], ['apply', 'Anwenden']].map(([k, l]) => `<label class="chip ${k === 'apply' ? '' : 'on'}"><input type="checkbox" value="${k}" ${k === 'apply' ? '' : 'checked'} hidden>${l}</label>`).join('')}</div></div>
    <div class="field" style="margin-top:10px"><label>Quellen</label><div class="chips" data-share-src>${S.settings.sources.map((s) => `<label class="chip on"><input type="checkbox" value="${esc(s.name)}" checked hidden><span class="sw" style="--c:${s.color}"></span>${esc(s.name)}</label>`).join('')}</div></div>
    <label class="row small" style="margin:10px 0"><input type="checkbox" data-share-files checked> Zugehörige Dateien mitschicken</label>
    <button class="btn btn-sec" style="--sec:var(--sakura)" data-share>${icon('download')} Teilen-Paket erstellen</button></div>`;

  App.route('/pakete', (view) => {
    const packs = window.PACKS || [];
    view.innerHTML = `<div class="sec-settings"><div class="page-head"><div class="titles"><h1>Pakete <span class="jp-title">包</span></h1>
      <p>Alle Inhalte an einem Ort: Lehrbuch, JLPT-Niveaus, WaniKani und Wörterbuch freischalten – und Pakete von Freunden öffnen oder selbst eins erstellen.</p></div>
      <a class="btn btn-sm" href="#/lizenzen">${icon('info')} Lizenzen</a></div>
      <div class="section-title">Paket hochladen</div>
      <div class="card" data-pack-upload><h3>Paket-Datei öffnen</h3>
        <p class="small muted">Für Pakete, die du als Datei bekommst: die Unterrichtsfolien (Grammatik-Übersichten)${window.GKA_ENC ? ' und Pakete von Freunden' : ', Pakete von Freunden und die Genki-Dateien (.ntpaket) – „Genki-Komplett“ bringt Buchaufgaben, Lösungen und beide Workbooks auf einmal mit'}. Eine ZIP-Datei mit genau einem Paket darin geht auch. Was schon da ist, kommt nicht doppelt dazu.</p>
        <label class="btn btn-primary">${icon('upload')} Paket-Datei wählen<input type="file" accept=".json,.ntpaket,.zip,application/json,application/zip" hidden data-pack-imp></label></div>
      <div class="section-title">Lehrbuch</div>
      <div class="stack">${App.genki && App.genki.present() ? App.genki.card() : ''}${App.exercises.card()}${App.workbook ? App.workbook.card() : ''}</div>
      <div class="section-title">JLPT-Niveaus</div>
      <p class="small muted">Neue Versionen freigeschalteter Pakete kommen beim Start von selbst – dein Lernstand und deine Änderungen bleiben.</p>
      <div class="grid cols-3">${packs.filter((p) => p.kind === 'level').map(packCard).join('')}</div>
      <div class="section-title">WaniKani</div>
      <div class="grid cols-2">${App.wkPack.html()}</div>
      <div class="section-title">Wörterbuch</div>
      <div class="grid cols-2">${packs.filter((p) => p.kind === 'dict').map(packCard).join('')}</div>
      <div class="section-title">Mit Freunden teilen</div>
      <div class="grid cols-2">${shareCard()}</div>
      <div class="section-title">Speicher</div>
      <div class="card" data-storage><p class="muted small">Wird berechnet …</p></div></div>`;
    const root = view.firstElementChild;
    fillStorage(root.querySelector('[data-storage]'));
    root.addEventListener('click', (e) => {
      App.wkPack.onClick(e, view);
      if (e.target.closest('[data-share]')) {
        const picked = (sel) => Array.from(root.querySelectorAll(sel + ' input:checked')).map((x) => x.value);
        App.exportData({ share: true, sections: picked('[data-share-sec]'), sources: picked('[data-share-src]'), withFiles: root.querySelector('[data-share-files]').checked });
      }
      const b = e.target.closest('[data-act]');
      if (!b || busy) return;
      onAction(b.dataset.act, b.dataset.id);
    });
    root.addEventListener('change', async (e) => {
      App.wkPack.onChange(e, view);
      const ch = e.target.closest('.chip input'); if (ch) ch.parentElement.classList.toggle('on', ch.checked);
      const imp = e.target.closest('[data-pack-imp]');
      if (!imp || !imp.files[0]) return;
      const file = imp.files[0]; imp.value = '';
      try { const r = await App.paket.open(file); App.toast(r.text); App.render(true); } catch (er) { App.toast(er.message); }
    });
  });

  // ---------- Seite „Lizenzen“ ----------
  App.route('/lizenzen', (view) => {
    const list = [];
    const seen = new Set();
    const add = (c) => { if (c && c.name && !seen.has(c.name)) { seen.add(c.name); list.push(c); } };
    (window.PACK_CREDITS || []).forEach(add);
    (window.PACKS || []).forEach((p) => (p.credits || []).forEach(add));
    if (!list.some((c) => /kanjivg/i.test(c.name))) add({ name: 'KanjiVG', license: 'CC-BY-SA 3.0', url: 'https://kanjivg.tagaini.net' });
    // Stimmen der Hördialoge in den Prüfungen (Pflichtangabe laut VOICEVOX- und Sprecher-Nutzungsbedingungen)
    if (window.EXAM_AUDIO_CREDIT) add({ name: 'Stimmen (Prüfungen und Genki-Beispielsätze): ' + window.EXAM_AUDIO_CREDIT, license: 'VOICEVOX-Nutzungsbedingungen', url: 'https://voicevox.hiroshiba.jp' });
    view.innerHTML = `<div class="sec-settings"><div class="crumbs"><a href="#/pakete">Pakete</a> › Lizenzen</div><div class="page-head"><div class="titles"><h1>Lizenzen <span class="jp-title">権利</span></h1>
      <p>Die Paket-Inhalte stammen aus freien Quellen. Die Paketdateien stehen unter CC-BY-SA 4.0 (Einzelheiten in packs/LIZENZEN.txt).</p></div></div>
      <div class="stack">${list.map((c) => `<div class="card"><div class="row between"><h3>${esc(c.name)}</h3><span class="badge">${esc(c.license || '')}</span></div>
        ${c.url ? `<p class="small"><a href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.url)}</a></p>` : ''}</div>`).join('')}</div></div>`;
  });
})(window.App);
