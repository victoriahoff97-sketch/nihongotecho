/* Nihongo Techō – Jahreszeiten-Bild im Startkasten: ein gemaltes Tal, jeden Monat anders (Bilder: tools/build/tal) */
'use strict';
(function (App) {
  const L = App.seasonLogic = {};
  L.picture = (date) => `img/tal/${String(date.getMonth() + 1).padStart(2, '0')}.webp`;
  // Bild-Ebene hinter dem Inhalt; fehlt die Datei, bleibt der Farbverlauf des Kastens stehen
  L.layer = (date) => `<div class="tal" aria-hidden="true" style="background-image:url(${L.picture(date)})"></div>`;
})(window.App = window.App || {});
