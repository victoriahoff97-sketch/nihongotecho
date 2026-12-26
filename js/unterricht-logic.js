/* Nihongo Techō – Unterricht: reine Logik (Titel, Kurse, Papier pro Seite). Läuft im Browser (App.uLogic) und in Node (Tests). */
'use strict';
(function (root) {
  const DEFAULT_COURSE = 'Japanisch VHS FFM A';
  const PAPERS = [['lines', 'Liniert'], ['grid', 'Kariert'], ['kanji', 'Kanji-Raster 原稿'], ['dots', 'Punkte'], ['blank', 'Blanko']];
  const NO_COURSE = 'Ohne Kurs';
  const trimC = (c) => String(c || '').trim();
  const byDateDesc = (a, b) => (b.date || '').localeCompare(a.date || '') || (+b.number || 0) - (+a.number || 0);

  // '2026-09-28' → '2026年9月28日' (per Split, keine Zeitzonen-Verschiebung)
  const jpDate = (iso) => {
    const m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(iso || '');
    return m ? `${m[1]}年${+m[2]}月${+m[3]}日` : '';
  };
  const isAutoTitle = (title, iso) => { const t = String(title || '').trim(); return t === '' || t === jpDate(iso); };

  // Werkseinstellung von „Dein Kurs“ (DEFAULT_SETTINGS.course in core.js) – gilt als „nicht selbst eingetragen“
  const SETTINGS_COURSE_DEFAULT = 'VHS Japanisch A1';
  // Vorschlag für eine neue Stunde: selbst eingetragener Kurs aus den Einstellungen, sonst der Kurs der letzten Stunde
  const suggestCourse = (sessions, settingsCourse) => {
    const own = trimC(settingsCourse);
    if (own && own !== SETTINGS_COURSE_DEFAULT) return own;
    const withCourse = sessions.filter((s) => trimC(s.course)).sort(byDateDesc);
    return withCourse.length ? trimC(withCourse[0].course) : DEFAULT_COURSE;
  };
  // Lehrbuch für eine neue Stunde: wie die letzte Stunde desselben Kurses, sonst leer (kein Lehrbuch)
  const suggestBook = (sessions, course) => {
    const c = trimC(course);
    const last = sessions.filter((s) => trimC(s.course) === c).sort(byDateDesc)[0];
    return last ? trimC(last.bookSource) : '';
  };
  const nextNumber = (sessions, course) => {
    const c = trimC(course);
    return sessions.filter((s) => trimC(s.course) === c).reduce((m, s) => Math.max(m, +s.number || 0), 0) + 1;
  };

  const groupByCourse = (sessions) => {
    const map = new Map();
    sessions.forEach((s) => {
      const c = trimC(s.course) || NO_COURSE;
      if (!map.has(c)) map.set(c, []);
      map.get(c).push(s);
    });
    const groups = Array.from(map, ([course, list]) => ({ course, sessions: list.sort(byDateDesc) }));
    return groups.sort((a, b) => (b.sessions[0].date || '').localeCompare(a.sessions[0].date || ''));
  };
  const courseNeighbors = (sessions, s) => {
    const c = trimC(s.course);
    const list = sessions.filter((x) => trimC(x.course) === c).sort(byDateDesc);
    const i = list.indexOf(s);
    return { prev: list[i + 1] || null, next: i > 0 ? list[i - 1] : null };
  };

  // Kurzfassung neben dem Kursnamen, wenn der Kurs eingeklappt ist (sessions: neueste zuerst, wie aus groupByCourse)
  const courseSummary = (sessions, fmtDate) => {
    const n = sessions.length, last = sessions[0] && sessions[0].date;
    return `${n} ${n === 1 ? 'Stunde' : 'Stunden'}${last ? ' · zuletzt ' + fmtDate(last) : ''}`;
  };
  const toggleFolded = (folded, course) => {
    const list = folded || [];
    return list.includes(course) ? list.filter((c) => c !== course) : list.concat(course);
  };

  // Liegt zu der Stunde Material bereit (Folien, Arbeitsblätter)? files: alle Dateien der Stunde
  const hasMaterial = (files) => files.some((f) => f.role === 'material');

  // Früher landete die laufende Nummer der Stunde im Feld „Lektion“ – bei Einträgen und Dateien aus dem Unterricht.
  // Leert das Feld (nur Quelle VHS-Kurs; Dateien nur, wenn sie an einer Stunde hängen) und gibt das Geänderte zurück.
  const CLASS_SOURCE = 'VHS-Kurs';
  const hasLesson = (x) => x.source === CLASS_SOURCE && x.lesson !== '' && x.lesson != null;
  const clearClassLessons = (items, files) => {
    const out = { items: items.filter((it) => it.type !== 'session' && hasLesson(it)), files: files.filter((f) => f.sessionId && hasLesson(f)) };
    out.items.concat(out.files).forEach((x) => { x.lesson = ''; });
    return out;
  };

  const pagePaper =(f, i) => (f.pagePapers && f.pagePapers[i]) || f.paper || 'lines';
  const extraPaper = (f, j) => (f.extraPapers && f.extraPapers[j]) || 'lines';
  const appendPaper = (f, paper, isNotebook) => {
    if (isNotebook) {
      const n = f.pages || 1;
      f.pagePapers = Array.from({ length: n }, (_, i) => pagePaper(f, i)).concat(paper);
      f.pages = n + 1;
    } else {
      const n = f.extraPages || 0;
      f.extraPapers = Array.from({ length: n }, (_, j) => extraPaper(f, j)).concat(paper);
      f.extraPages = n + 1;
    }
  };
  // Papier einer vorhandenen Seite wechseln (idx: Seite im Notizblatt bzw. Nummer der Zusatzseite) – das Geschriebene bleibt
  const setPaper = (f, idx, paper, isNotebook) => {
    if (isNotebook) f.pagePapers = Array.from({ length: f.pages || 1 }, (_, i) => (i === idx ? paper : pagePaper(f, i)));
    else f.extraPapers = Array.from({ length: f.extraPages || 0 }, (_, j) => (j === idx ? paper : extraPaper(f, j)));
  };
  // Format eines Notizblatts: Hochkant (Standard) oder Quer – gilt für alle Seiten der Datei (f.orient = 'land').
  // Seitenhöhe als Vielfaches der Breite; Striche und Bilder sind breitenrelativ gespeichert, ein Querblatt ist also nur kürzer.
  const ORIENT = { port: 842 / 595, land: 595 / 842 };
  const orientOf = (f) => (f && f.orient === 'land' ? 'land' : 'port');
  const sheetRatio = (f) => ORIENT[orientOf(f)];
  // Reicht Geschriebenes (Striche, Bilder) tiefer als eine Seite der Höhe ratio? rows: ink-Zeilen { strokes, images }
  const inkBelow = (rows, ratio) => (rows || []).some((r) => (r.strokes || []).some((s) => (s.pts || []).some((pt) => pt[1] > ratio))
    || (r.images || []).some((im) => im.y + im.h > ratio));
  const knownPaper = (p) => (PAPERS.some(([k]) => k === p) ? p : 'lines');

  // ---------- Knöpfe rechts in der Schreibleiste ----------
  // Jeder Bereich hat dieselben Plätze in derselben Reihenfolge: Buch · Aufgabe/Material · Lösung · Papier · Seite anhängen · „⋯“.
  // Was es für ein Blatt nicht gibt, bleibt leer (ink.js). f: Datei, kind: App.fileKind, solution: es gibt eine Lösungsspalte.
  // Workbook-Seiten und PDFs haben kein Buch: dort ist die gedruckte Seite selbst das Blatt.
  const sheetBar = (f, kind, solution) => ({
    book: kind === 'notebook' || !!f.exerciseId,
    side: f.exerciseId ? 'exercise' : f.sessionId && !solution ? 'material' : null,
    key: !!solution,
    readVocab: kind === 'pdf' && !f.wbId, // „Vokabeln auslesen“ im „⋯“-Menü
  });

  // ---------- Leere Seiten entfernen ----------
  // Leer = weder Striche noch Bilder/Sticker noch Wort-Markierungen. Nur Notizblätter; Buchaufgaben bleiben, wie sie sind.
  const pageHasContent = (r) => !!r && !!((r.strokes || []).length || (r.images || []).length || (r.links || []).length);
  const prunable = (f) => !!f && f.mime === 'application/x-notebook' && !f.exerciseId && !f.wbId && !f.packFile;
  // Ein ganz leeres Blatt darf weg, wenn es an einer Stunde oder einer Antwort/einem Tagebucheintrag hängt –
  // Heft-Kapitel und eigene Notizblätter in der Bibliothek behalten eine Seite, ebenso Hausaufgaben (sie zeigen „offen/erledigt“)
  // und Blätter mit Notiz oder Schlagwort.
  const sheetDroppable = (f) => !f.bookId && !!(f.sessionId || f.itemId) && f.role !== 'homework' && !f.done && !f.note && !(f.tags || []).length;
  // rows: ink-Zeilen dieser Datei. Liefert null (nichts zu tun), { drop: true, removed } oder { keep: [alte Seitennummern], removed }
  const emptyPagePlan = (f, rows) => {
    if (!prunable(f)) return null;
    const n = f.pages || 1;
    const byPage = new Map((rows || []).map((r) => [r.page, r]));
    // Inhalt jenseits der Seitenzahl (sollte es nicht geben): lieber nichts anfassen
    if ((rows || []).some((r) => r.page >= n && pageHasContent(r))) return null;
    let keep = [];
    for (let i = 0; i < n; i++) if (pageHasContent(byPage.get(i))) keep.push(i);
    if (!keep.length) {
      if (sheetDroppable(f)) return { drop: true, removed: n };
      keep = [0];
    }
    if (keep.length === n) return null;
    return { keep, removed: n - keep.length };
  };
  // Plan anwenden: neue Dateiangaben + ink-Zeilen unter den neuen Seitennummern; del = alle alten Schlüssel der Datei
  const applyPagePlan = (f, rows, plan) => {
    const byPage = new Map((rows || []).map((r) => [r.page, r]));
    const file = Object.assign({}, f, { pages: plan.keep.length, pagePapers: plan.keep.map((i) => pagePaper(f, i)) });
    const put = [];
    plan.keep.forEach((old, ni) => { const r = byPage.get(old); if (r) put.push(Object.assign({}, r, { key: f.id + ':' + ni, page: ni })); });
    return { file, put, del: (rows || []).map((r) => r.key) };
  };

  // Papier und Format, mit dem zuletzt im Unterricht geschrieben wurde: das neueste Blatt dieser Rolle, sonst die neueste Mitschrift
  const lastSheet = (files, role = 'notes') => {
    const sheets = files.filter((f) => f.sessionId && (f.pagePapers || f.mime === 'application/x-notebook'));
    const newest = (r) => sheets.filter((f) => f.role === r).reduce((a, f) => (!a || (f.created || 0) > (a.created || 0) ? f : a), null);
    const f = newest(role) || newest('notes');
    return f ? { paper: knownPaper(pagePaper(f, 0)), orient: orientOf(f) } : null;
  };

  const L = { DEFAULT_COURSE, lastSheet, PAPERS, NO_COURSE, jpDate, isAutoTitle, suggestCourse, suggestBook, nextNumber, groupByCourse, courseNeighbors, courseSummary, toggleFolded, hasMaterial, CLASS_SOURCE, clearClassLessons, pagePaper, extraPaper, appendPaper, setPaper, knownPaper, ORIENT, orientOf, sheetRatio, inkBelow, sheetBar, pageHasContent, prunable, sheetDroppable, emptyPagePlan, applyPagePlan };
  if (typeof module !== 'undefined' && module.exports) module.exports = L; else root.App.uLogic = L;
})(this);
