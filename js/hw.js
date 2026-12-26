/* Nihongo Techō – Handschrift-Dienst: einmalige Zustimmung und Abruf der Vorschläge (Lasso „Erkennen“ und Schreibfeld im Nachschlagen-Fenster) */
'use strict';
(function (App) {
  const HW = App.hwLogic;
  const fetchLang = async (strokes, lang, max) => {
    const r = await fetch(HW.HW_URL(lang), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(HW.inkPayload(strokes, lang)), signal: AbortSignal.timeout(8000) });
    return HW.parseCandidates(await r.json(), max);
  };
  App.hw = {
    // fragt nur beim ersten Mal; false = abgelehnt
    consent: async (msg) => {
      if (App.store.settings.hwConsent) return true;
      if (!(await App.confirm(msg, { ok: 'Einverstanden', danger: false, title: 'Handschrift erkennen' }))) return false;
      await App.saveSettings({ hwConsent: true });
      return true;
    },
    // Striche: [{ pts: [[x, y], …] }]; beide Listen leer = Dienst nicht erreichbar
    // Lange Zeile (ganzer Satz): stückweise erkennen und zusammensetzen – Google lässt sonst ab ca. 8–10 Zeichen den Rest weg.
    // Das Ergebnis der ganzen Zeile kommt als zweiter Vorschlag dazu, falls einmal mitten in einem Zeichen geteilt wurde.
    // lang 'de-DE': deutsches Formularfeld – dann kommen auch bei langen Zeilen deutsche Vorschläge
    recognize: async (strokes, lang = '') => {
      const german = /^de/.test(lang);
      const parts = HW.splitLine(strokes);
      const jaOf = parts.length < 2 ? fetchLang(strokes, 'ja', 5) : Promise.all([Promise.all(parts.map((p) => fetchLang(p, 'ja', 3))), fetchLang(strokes, 'ja', 1).catch(() => [])])
        .then(([lists, whole]) => { const j = HW.joinCands(lists, 5); return j.slice(0, 1).concat(whole.filter((w) => !j.includes(w)), j.slice(1)).slice(0, 5); });
      const [ja, de] = (await Promise.allSettled([jaOf, parts.length < 2 || german ? fetchLang(strokes, 'de', german ? 5 : 3) : Promise.resolve([])])).map((r) => (r.status === 'fulfilled' ? r.value : []));
      return { ja, de };
    },
  };
})(window.App);
