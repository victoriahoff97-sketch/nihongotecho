/* Nihongo Techō – Kanji-Workbook (Kanji Look and Learn): Paket, Abschnitte, Versuche. Nur Logik, kein DOM. */
'use strict';
(function (App) {
  const PACK = 'kll-workbook';
  const TITLE = 'Kanji Look and Learn – Workbook';
  // Im Store 'exblobs' liegen auch die Genki-Buchaufgaben: alles vom Workbook trägt diese Vorsilben
  const DIR_KEY = '__wbdir';
  const pdfKey = (id) => 'wb:' + id;
  const keyKey = (id) => 'wbk:' + id;
  const isOwnKey = (k) => k === DIR_KEY || /^wbk?:/.test(String(k));
  // Buchseite = PDF-Seite − 10 (Titelei)
  const BOOK_OFF = 10;
  const bookPages = (sec) => (sec.bookFrom === sec.bookTo ? 'S. ' + sec.bookFrom : `S. ${sec.bookFrom}–${sec.bookTo}`);

  // Ein Abschnitt (z. B. 第1課(1)) = seine Workbook-Seiten als PDF + der passende Block aus dem Lösungsheft als Bild.
  // Im Paket-Behälter (exercisesLogic.buildPack) sind exercises[i] das Lösungsbild und pages[i] die PDF zu sections[i].
  const buildDir = (sections, stand) => ({
    pack: PACK, title: TITLE, stand,
    sections: sections.map((s) => ({ id: s.id, lesson: s.lesson, label: s.label, kanji: s.kanji || '', bookFrom: s.from - BOOK_OFF, bookTo: s.to - BOOK_OFF, pages: s.to - s.from + 1, keyW: s.keyW, keyH: s.keyH })),
    exercises: sections.map((s) => ({ id: s.id })),
    pages: sections.map((s) => ({ id: s.id })),
  });
  // Nach parsePack: die Abschnitte samt ihren Inhalten; fehlt eins, ist die Datei kaputt
  const unpack = (p) => {
    const secs = p.dir.sections;
    if (!Array.isArray(secs) || secs.length !== p.dir.exercises.length || secs.length !== (p.dir.pages || []).length) throw Object.assign(new Error('Die Datei ist unvollständig.'), { code: 'short' });
    return secs.map((s, i) => ({ sec: s, key: p.image(i), pdf: p.file(i) }));
  };

  // Schnittliste des Bau-Werkzeugs (tools/build/aufgaben/kll-workbook.json)
  const checkList = (list) => {
    const errs = [];
    const seen = new Set();
    list.forEach((s, i) => {
      const who = s.id || 'Eintrag ' + (i + 1);
      if (!s.id) errs.push(`${who}: id fehlt`);
      else if (seen.has(s.id)) errs.push(`${who}: id doppelt`);
      seen.add(s.id);
      if (!(s.lesson >= 1) || !s.label) errs.push(`${who}: lesson oder label fehlt`);
      if (!(s.from > BOOK_OFF) || !(s.to >= s.from)) errs.push(`${who}: Seiten ungültig`);
      if (!Array.isArray(s.key) || !s.key.length) errs.push(`${who}: Lösung fehlt`);
      (s.key || []).forEach((p) => {
        const b = p.box;
        if (!(p.page >= 1)) errs.push(`${who}: Lösungsseite fehlt`);
        if (!Array.isArray(b) || b.length !== 4 || b.some((v) => !(v >= 0 && v <= 1)) || b[0] >= b[2] || b[1] >= b[3]) errs.push(`${who}: Kasten ungültig`);
      });
    });
    return errs;
  };

  const lessons = (sections) => Array.from(new Set(sections.map((s) => s.lesson))).sort((a, b) => a - b);
  // Die Zusatzübungen am Buchende (追加練習) laufen als Lektion 33
  const EXTRA = 33;
  const lessonTitle = (l) => (+l === EXTRA ? '追加練習' : `第${l}課`);
  const lessonChip = (l) => (+l === EXTRA ? '追加' : String(l));
  const forLesson = (sections, lesson) => sections.filter((s) => String(s.lesson) === String(lesson));
  const attemptName = (sec, n) => `Kanji-Workbook ${sec.label} · Versuch ${n}`;
  // Versuche eines Abschnitts, der neueste zuerst
  const attemptsOf = (files, secId) => files.filter((f) => f.wbId === secId).sort((a, b) => b.created - a.created);

  // Lösung neben dem Blatt: Breite der Lösungsspalte für die Fläche cw × ch; null = zu schmal, die Lösung liegt dann über dem Blatt
  const KEY = { MIN_W: 800, SHARE: 0.42, MAX: 620 };
  const keyWidth = (cw) => (cw >= KEY.MIN_W ? Math.min(Math.round(cw * KEY.SHARE), KEY.MAX) : null);

  App.workbookLogic = { PACK, TITLE, DIR_KEY, BOOK_OFF, pdfKey, keyKey, isOwnKey, bookPages, buildDir, unpack, checkList, lessons, EXTRA, lessonTitle, lessonChip, forLesson, attemptName, attemptsOf, KEY, keyWidth };
})(window.App);
