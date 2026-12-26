/* Nihongo Techō – Material neben der Mitschrift: reine Logik (welche Dateien, was zuletzt offen war, sichtbare Seite). Anzeige: matview.js */
'use strict';
(function (App) {
  // Rollen der Dateien einer Stunde in der Reihenfolge der Auswahlliste
  const ROLES = [['material', 'Material'], ['notes', 'Mitschriften'], ['homework', 'Hausaufgaben']];
  // Arten, die die App selbst anzeigen kann (PowerPoint, Word, Video … nicht)
  const KINDS = ['pdf', 'image', 'notebook'];
  const roleOf = (f) => (ROLES.some(([r]) => r === f.role) ? f.role : 'material');

  // Dateien der Stunde nach Rolle, ohne das gerade offene Blatt (currentId) und ohne leere Gruppen
  const groups = (files, currentId) => ROLES
    .map(([role, label]) => ({ role, label, files: files.filter((f) => f.id !== currentId && roleOf(f) === role).sort((a, b) => (a.created || 0) - (b.created || 0)) }))
    .filter((g) => g.files.length);

  // Womit es losgeht: zuletzt gezeigte Datei, sonst die erste anzeigbare. Ist selbst eine Folie offen (currentRole), kommt das Material zuletzt.
  const pick = (grps, lastId, kindOf, currentRole) => {
    const order = currentRole === 'material' ? grps.filter((g) => g.role !== 'material').concat(grps.filter((g) => g.role === 'material')) : grps;
    const all = order.flatMap((g) => g.files);
    return all.find((f) => f.id === lastId) || all.find((f) => KINDS.includes(kindOf(f))) || all[0] || null;
  };

  // Merkzettel (localStorage, pro Gerät): { [Stunde]: { f: Datei, p: { [Datei]: Seite ab 0 }, t: Zeit } }, höchstens MAX Stunden
  const MAX = 60;
  const remember = (store, sessionId, fileId, page, now) => {
    const s = Object.assign({}, store), old = s[sessionId] || {};
    s[sessionId] = { f: fileId, p: Object.assign({}, old.p, { [fileId]: page }), t: now };
    Object.keys(s).sort((a, b) => (s[b].t || 0) - (s[a].t || 0)).slice(MAX).forEach((k) => { delete s[k]; });
    return s;
  };
  const recall = (store, sessionId) => { const e = (store || {})[sessionId] || {}; return { file: e.f || null, pages: e.p || {} }; };

  // Welche Seite zählt als „gerade zu sehen“: die oberste, die noch mindestens halb sichtbar ist, am Ende die letzte. pages: [{ top, h }]
  const pageAt = (pages, scrollTop, viewH) => {
    const last = pages.length - 1;
    if (last < 0) return 0;
    if (scrollTop > 0 && scrollTop + viewH >= pages[last].top + pages[last].h) return last;
    const i = pages.findIndex((p) => p.top + p.h / 2 >= scrollTop);
    return i < 0 ? last : i;
  };
  const pageLabel = (i, n, ratio) => `${ratio < 1 ? 'Folie' : 'Seite'} ${i + 1} von ${n}`;
  // Material neben dem Blatt (true) oder darunter: daneben nur im Querformat und ab 800 px (wie die Lösungsspalte, workbook-logic.js)
  const beside = (w, h) => w >= h && w >= 800;
  const clampZoom = (z) => Math.min(4, Math.max(1, z));

  App.matviewLogic = { ROLES, KINDS, groups, pick, MAX, remember, recall, pageAt, pageLabel, beside, clampZoom };
})(window.App);
