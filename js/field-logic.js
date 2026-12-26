/* Nihongo Techō – Stift und Mikrofon in Formularfeldern: reine Logik (Bedienung: js/field-input.js) */
'use strict';
(function (App) {
  const JP = App.jp;
  App.fieldLogic = {
    // Vorschläge der Handschrift passend zum Feld. Deutsch: deutsche zuerst, dahinter zwei japanische (in Notizen steht auch Japanisch).
    // kana (Lesungsfeld): was ohne Kanji auskommt, steht vorn.
    cands: ({ ja, de }, lang, kana = false) => {
      const list = /^de/.test(lang) ? de.concat(ja.slice(0, 2)) : kana ? ja.filter((t) => !JP.hasKanji(t)).concat(ja.filter((t) => JP.hasKanji(t))) : ja;
      return list.filter((t, i) => t.trim() && list.indexOf(t) === i);
    },
    // Lesungsfeld: Die Spracherkennung schreibt Kanji (食べる) – daraus wird die Lesung. Ohne sichere Lesung bleibt das Gehörte.
    toKana: async (text) => {
      if (!JP.hasKanji(text)) return text;
      try { const r = await App.sentenceReading(text); return r.missing.length || !r.kana ? text : r.kana; } catch (e) { console.error(e); return text; }
    },
  };
})(window.App);
