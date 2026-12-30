/* Nihongo Techō – Lektionen in der Vokabelliste zuklappen wie Ordner: welche sind zu? (pro Gerät gemerkt, reine Logik) */
'use strict';
(function (App) {
  const F = App.foldLogic = {};
  F.parse = (s) => { try { const a = JSON.parse(s || '[]'); return new Set(Array.isArray(a) ? a.filter((x) => typeof x === 'string') : []); } catch (e) { return new Set(); } };
  F.text = (set) => JSON.stringify(Array.from(set));
  F.toggle = (set, key) => { const n = new Set(set); if (!n.delete(key)) n.add(key); return n; };
  // Alle zu → alle auf, sonst alle zu. Lektionen, die gerade weggefiltert sind, behalten ihren Stand.
  F.allClosed = (set, keys) => keys.length > 0 && keys.every((k) => set.has(k));
  F.toggleAll = (set, keys) => { const n = new Set(set), open = F.allClosed(set, keys); keys.forEach((k) => (open ? n.delete(k) : n.add(k))); return n; };
  // Klappen nur, wenn es etwas zu überblicken gibt – bei einer Suche oder einer einzelnen Lektion stehen die Wörter immer offen da
  F.on = (keys, search) => !search && keys.length > 1;
})(window.App = window.App || {});
