/* Nihongo Techō – Workbooks (Kanji Look and Learn, Genki I + II): Paket, Abschnitte, Versuche. Nur Logik, kein DOM. */
'use strict';
(function (App) {
  // Die Bücher. off = PDF-Seite − Buchseite (Titelei); enc = Name des Hinweises, den build-web.mjs für die verschlüsselte Web-Fassung setzt.
  // Abschnitts-IDs tragen die Vorsilbe des Buchs (kll-…, gwb2-…), darum teilen sich alle Bücher die Blob-Schlüssel wb:/wbk:.
  const BOOKS = [
    { id: 'kll', pack: 'kll-workbook', title: 'Kanji Look and Learn – Workbook', name: 'Kanji-Workbook', dirKey: '__wbdir', off: 10, source: 'Kanji Look and Learn', route: '/ueben/workbook', enc: 'KLL_ENC', jp: '練', cls: 'sec-kanji', kanji: true },
    { id: 'gwb1', pack: 'genki1-workbook', title: 'Genki I – Workbook', name: 'Genki I Workbook', dirKey: '__wbdir:gwb1', off: 4, source: 'Genki I', route: '/ueben/genki1-workbook', enc: 'GWB1_ENC', jp: '帳', cls: 'sec-grammar', kanji: false },
    { id: 'gwb2', pack: 'genki2-workbook', title: 'Genki II – Workbook', name: 'Genki II Workbook', dirKey: '__wbdir:gwb2', off: 4, source: 'Genki II', route: '/ueben/genki-workbook', enc: 'GWB2_ENC', jp: '帳', cls: 'sec-grammar', kanji: false },
  ];
  const book = (id) => BOOKS.find((b) => b.id === id);
  const bookOfPack = (pack) => BOOKS.find((b) => b.pack === pack);
  const bookOfSec = (secId) => BOOKS.find((b) => String(secId).startsWith(b.id + '-'));
  const KLL = BOOKS[0];
  const PACK = KLL.pack, TITLE = KLL.title, DIR_KEY = KLL.dirKey, BOOK_OFF = KLL.off;
  // Im Store 'exblobs' liegen auch die Genki-Buchaufgaben: alles vom Workbook trägt diese Vorsilben
  const pdfKey = (id) => 'wb:' + id;
  const keyKey = (id) => 'wbk:' + id;
  // Lösungen zu den Genki-Buchaufgaben (Lehrbuch): je Aufgabe ein Bild aus dem Lösungsheft, Schlüssel gkl:<Aufgaben-Id>
  const SOL = { pack: 'genki-loesungen', title: 'Genki – Lösungen zu den Buchaufgaben', name: 'Genki-Lösungen', dirKey: '__gkldir', enc: 'GKL_ENC' };
  const solKey = (exId) => 'gkl:' + exId;
  const isOwnKey = (k) => BOOKS.some((b) => b.dirKey === k) || k === SOL.dirKey || /^(wbk?|gkl):/.test(String(k));
  const bookPages = (sec) => (sec.bookFrom === sec.bookTo ? 'S. ' + sec.bookFrom : `S. ${sec.bookFrom}–${sec.bookTo}`);

  // Ein Abschnitt (z. B. 第1課(1)) = seine Workbook-Seiten als PDF + der passende Block aus dem Lösungsheft als Bild.
  // Im Paket-Behälter (exercisesLogic.buildPack) sind exercises[i] das Lösungsbild und pages[i] die PDF zu sections[i].
  // Abschnitte ohne Lösung (Genki „Kanji Practice“) haben key: [] und tragen noKey; ihr Lösungsbild ist leer.
  const buildDir = (sections, stand, b = KLL) => ({
    pack: b.pack, title: b.title, stand,
    sections: sections.map((s) => Object.assign({ id: s.id, lesson: s.lesson, label: s.label, kanji: s.kanji || '', bookFrom: s.from - b.off, bookTo: s.to - b.off, pages: s.to - s.from + 1, keyW: s.keyW, keyH: s.keyH }, s.key && s.key.length ? {} : { noKey: true })),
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
  const checkList = (list, b = KLL) => {
    const errs = [];
    const seen = new Set();
    list.forEach((s, i) => {
      const who = s.id || 'Eintrag ' + (i + 1);
      if (!s.id) errs.push(`${who}: id fehlt`);
      else if (seen.has(s.id)) errs.push(`${who}: id doppelt`);
      seen.add(s.id);
      if (!(s.lesson >= 1) || !s.label) errs.push(`${who}: lesson oder label fehlt`);
      if (!String(s.id).startsWith(b.id + '-')) errs.push(`${who}: id gehört nicht zu ${b.id}`);
      if (!(s.from > b.off) || !(s.to >= s.from)) errs.push(`${who}: Seiten ungültig`);
      if (!Array.isArray(s.key) || (!s.key.length && !s.noKey)) errs.push(`${who}: Lösung fehlt`);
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
  // Kurzname im Lektionsbalken: „第1課(1)“ → „(1)“, „第1課 応用練習“ → „応用練習“
  const shortLabel = (sec) => (sec.label.startsWith(lessonTitle(sec.lesson)) && sec.label.length > lessonTitle(sec.lesson).length ? sec.label.slice(lessonTitle(sec.lesson).length).trim() : sec.label);
  // Alle Kanji einer Lektion, part = Nummer der Übung, aus der sie kommen (0 = erste)
  const lessonKanji = (secs) => secs.filter((s) => s.kanji).flatMap((s, part) => Array.from(s.kanji).map((k) => ({ k, part })));
  const forLesson = (sections, lesson) => sections.filter((s) => String(s.lesson) === String(lesson));
  const attemptName = (sec, n) => `${(bookOfSec(sec.id) || KLL).name} ${sec.label} · Versuch ${n}`;
  // Versuche eines Abschnitts, der neueste zuerst
  const attemptsOf = (files, secId) => files.filter((f) => f.wbId === secId).sort((a, b) => b.created - a.created);

  // Lösung neben dem Blatt: Breite der Lösungsspalte für die Fläche cw × ch; null = zu schmal, die Lösung liegt dann über dem Blatt
  const KEY = { MIN_W: 800, SHARE: 0.42, MAX: 620 };
  const keyWidth = (cw) => (cw >= KEY.MIN_W ? Math.min(Math.round(cw * KEY.SHARE), KEY.MAX) : null);

  App.workbookLogic = { SOL, solKey, BOOKS, book, bookOfPack, bookOfSec, PACK, TITLE, DIR_KEY, BOOK_OFF, pdfKey, keyKey, isOwnKey, bookPages, buildDir, unpack, checkList, lessons, EXTRA, lessonTitle, lessonChip, shortLabel, lessonKanji, forLesson, attemptName, attemptsOf, KEY, keyWidth };
})(window.App);
