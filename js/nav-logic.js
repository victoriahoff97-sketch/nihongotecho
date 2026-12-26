/* Nihongo Techō – Zurück-Taste: Logik ohne DOM (wie viele Seiten liegen in diesem Tab hinter der jetzigen) */
'use strict';
(function (App) {
  const N = App.navLogic = {};
  // Schrittnummer aus dem Verlaufseintrag lesen; fehlt sie, ist der Eintrag neu
  N.read = (state) => (state && Number.isInteger(state.ntIdx) && state.ntIdx >= 0 ? state.ntIdx : null);
  // Start und Neuladen: gemerkte Nummer weiterführen, sonst ist dies die erste Seite
  N.boot = (state) => { const i = N.read(state); return i == null ? 0 : i; };
  // Seitenwechsel: Vor/Zurück im Verlauf bringt die Nummer mit, eine neue Seite liegt eins hinter der bisherigen
  N.step = (state, cur) => { const i = N.read(state); return i == null ? cur + 1 : i; };
  N.canBack = (idx) => idx > 0;
  // Nummer im Eintrag ablegen, ohne anderes darin zu verlieren
  N.stamp = (state, idx) => Object.assign({}, state && typeof state === 'object' ? state : null, { ntIdx: idx });
  // Eine Übungsrunde läuft auf derselben Adresse wie ihre Auswahl, liegt im Verlauf aber einen Schritt dahinter.
  // ntRound = Adresse der Auswahl, zu der der Schritt gehört
  N.roundState = (idx, hash) => ({ ntIdx: idx, ntRound: hash });
  N.isRound = (state) => !!(state && typeof state.ntRound === 'string');
  N.roundOf = (state, hash) => N.isRound(state) && state.ntRound === hash;
  // Schritt im Verlauf auf derselben Adresse. running = auf der Seite läuft gerade eine Runde (oder ihr Abschlussbild steht da)
  // '' = geht uns nichts an · 'choice' = Auswahl zeigen · 'skip' = die Auswahl steht schon da, also noch eins zurück
  N.samePage = ({ from, to, cur, running }) => {
    const idx = N.read(to);
    if (idx == null || !(N.isRound(from) || N.isRound(to))) return '';
    return idx < cur && !running ? 'skip' : 'choice';
  };
})(window.App);
