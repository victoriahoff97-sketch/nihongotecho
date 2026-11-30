/* Nihongo Techō – Grammatik-Lernschlange: reine Plan-Logik (kein S, keine DB, kein DOM)
   Grammatikpunkte haben einen eigenen Lernstand: Ungeprüft → Lernschlange → Kann ich.
   Pro Punkt zählt ein Paar Aufgaben; „Kann ich“ wird in 4–6 Monaten kontrolliert (1 Aufgabe),
   bei einem Fehler gibt es nach 7 Tagen eine zweite Chance (2 Aufgaben).
   Eintrag: { id, check, ivl, ease, reps, lapses, due, last, queued?, gnew?, gnd?, ctl?, chance?, off? } */
'use strict';
(function (App) {
  const G = App.grammarSrs = {};
  const DAY = 864e5;

  G.KNOWN_IVL = 60; // ab 2 Monaten Abstand gilt ein Punkt als „kann ich“ (wie WriteLogic.KNOWN_IVL)
  G.CTL_MIN = 120; // Kontrolle eines gewussten Punktes frühestens nach 120 Tagen …
  G.CTL_MAX = 180; // … spätestens nach 180 Tagen
  G.CHANCE_DAYS = 7; // zweite Chance nach einem Fehler in der Kontrolle
  G.NEW_PER_DAY = 2; // neue Punkte, die pro Tag aus dem Wartestand freigegeben werden

  const dayStart = (t) => { const d = new Date(t); d.setHours(0, 0, 0, 0); return d.getTime(); };
  const tomorrow = (t) => { const d = new Date(t); d.setHours(24, 0, 0, 0); return d.getTime(); };
  const ctlAt = (now, rnd) => now + (G.CTL_MIN + (G.CTL_MAX - G.CTL_MIN) * (rnd ? rnd() : Math.random())) * DAY;

  G.status = (s) => {
    if (!s) return 'unchecked';
    if (s.off || s.check === 'known') return 'known';
    if (s.check === 'learn' || s.queued) return 'learn';
    if (s.reps > 0 && (+s.ivl || 0) >= G.KNOWN_IVL) return 'known';
    return 'unchecked';
  };

  // Stufen wie js/stufen-logic.js (queueStage: <7 Tage keimt, <21 wächst, sonst blüht); Fallback spiegelt das
  const queueStage = (s) => {
    if (App.stufenLogic) return App.stufenLogic.queueStage(s);
    if (!s || !(s.reps > 0)) return 'neu';
    const ivl = +s.ivl || 0;
    return ivl < 7 ? 'keimt' : ivl < 21 ? 'waechst' : 'blueht';
  };
  G.stage = (s) => {
    if (G.status(s) === 'known') return 'known';
    const q = queueStage(s);
    return q === 'neu' ? 'new' : q;
  };

  G.enqueue = (id, now) => ({ id, check: 'learn', queued: 1, ivl: 0, ease: 2.5, reps: 0, lapses: 0, due: now, gnew: 1, last: now });

  // „Ganze Lektion in Lernschlange“: nur Ungeprüfte einreihen (Lernschlange und Kann ich bleiben, wie sie sind).
  // srs = Map-artig (get(id)); gibt die neuen Einträge zurück (jede Id höchstens einmal)
  G.lessonEnqueue = (srs, ids, now) => {
    const seen = new Set(), out = [];
    for (const id of ids || []) {
      if (seen.has(id)) continue;
      seen.add(id);
      if (G.status(srs.get(id)) === 'unchecked') out.push(G.enqueue(id, now));
    }
    return out;
  };

  const toKnown = (s, now, rnd) => {
    const n = Object.assign({}, s, { check: 'known', ctl: ctlAt(now, rnd), last: now });
    delete n.chance; delete n.gnew;
    return n;
  };
  G.markKnown = (id, now, rnd) => toKnown({ id, ivl: 0, ease: 2.5, reps: 0, lapses: 0, due: now }, now, rnd);

  G.isDue = (s, now) => {
    if (!s || s.off) return false;
    if (G.status(s) === 'known') {
      if (s.chance != null) return s.chance <= now; // zweite Chance ersetzt die Kontrolle
      return s.ctl != null && s.ctl <= now;
    }
    if (G.status(s) !== 'learn' || s.gnew) return false;
    return s.due <= now;
  };

  // Gibt pro Tag höchstens NEW_PER_DAY wartende Punkte frei (Reihenfolge der Liste = Lektion/Seed).
  // Ändert die Einträge direkt: gnew weg, gnd = Tagesbeginn (Zähler), due = now. Gibt die ids zurück.
  G.release = (srsList, now) => {
    const day = dayStart(now);
    let free = G.NEW_PER_DAY - srsList.filter((s) => s && s.gnd === day).length;
    const ids = [];
    for (const s of srsList) {
      if (free <= 0) break;
      if (!s || !s.gnew) continue;
      delete s.gnew; s.gnd = day; s.due = now;
      ids.push(s.id); free--;
    }
    return ids;
  };

  G.tasksNeeded = (s) => (s && G.status(s) === 'known' && !s.chance && !s.off ? 1 : 2);

  G.after = (s, results, now, rnd) => {
    const ok = results.length > 0 && results.every((r) => r === true);
    const n = Object.assign({}, s, { last: now });
    if (G.status(s) === 'known') {
      if (s.chance != null) { // zweite Chance
        if (ok) { delete n.chance; n.ctl = ctlAt(now, rnd); return n; }
        delete n.chance; delete n.ctl; delete n.gnew;
        return Object.assign(n, { check: 'learn', queued: 1, ivl: 7, reps: 2, lapses: (s.lapses || 0) + 1, due: now + 7 * DAY }); // untere Grenze „Wächst“
      }
      if (ok) { n.ctl = ctlAt(now, rnd); return n; }
      n.chance = now + G.CHANCE_DAYS * DAY;
      return n;
    }
    delete n.gnew;
    n.check = 'learn'; n.queued = 1;
    if (!ok) {
      n.lapses = (s.lapses || 0) + 1; n.reps = 0; n.ivl = 0;
      n.ease = Math.max(1.3, (s.ease || 2.5) - 0.2);
      n.due = now + DAY;
      return n;
    }
    const ease = s.ease || 2.5, reps = s.reps || 0;
    n.ivl = reps === 0 ? 1 : reps === 1 ? 3 : (s.ivl || 0) * ease; // wie App.grade mit g = 2
    n.reps = reps + 1;
    n.due = Math.max(now + n.ivl * DAY, tomorrow(now));
    return n.ivl >= G.KNOWN_IVL ? toKnown(n, now, rnd) : n;
  };

  // ---- Einmalige Abfrage: was passiert mit Punkten, die schon „gelernt“ waren (vor der Grammatik-Lernschlange) ----
  G.MIGRATE_DAYS = 14; // „Alles in die Lernschlange“: über so viele Tage gestreut fällig
  // Ids aus gids, die jetzt „Kann ich“ sind (srs = Map-artig; „Nicht mehr abfragen“ zählt nicht mit)
  G.knownIds = (srs, gids) => {
    const seen = new Set(), out = [];
    for (const id of gids || []) {
      if (seen.has(id)) continue;
      seen.add(id);
      const s = srs.get(id);
      if (s && !s.off && G.status(s) === 'known') out.push(id);
    }
    return out;
  };
  // 'done' = Merker steht schon · 'wait' = noch keine Genki-Grammatik geladen (z. B. Web vor dem Freischalten) → später noch einmal prüfen,
  // Merker NICHT setzen · 'silent' = Genki-Grammatik da, nichts „Kann ich“ → Merker still setzen · 'ask' = fragen
  G.askState = (settings, srs, gids) => {
    if (settings && settings.grammarAsk) return 'done';
    if (!(gids || []).length) return 'wait';
    return G.knownIds(srs, gids).length ? 'ask' : 'silent';
  };
  G.shouldAsk = (settings, srs, gids) => G.askState(settings, srs, gids) === 'ask';
  // choice: 'queue' (Lernschlange, schon bekannt → ohne gnew, gleichmäßig über 14 Tage fällig) · 'keep' (Kann ich, Kontrolle in 4–6 Monaten)
  // · 'unchecked' (Einträge löschen – der Aufrufer löscht knownIds). Gibt die neu zu speichernden Einträge zurück.
  G.migratePlan = (srs, gids, choice, now, rnd) => {
    const ids = G.knownIds(srs, gids);
    if (choice === 'keep') return ids.map((id) => G.markKnown(id, now, rnd));
    if (choice !== 'queue') return [];
    return ids.map((id, i) => {
      const s = G.enqueue(id, now);
      delete s.gnew;
      s.due = now + Math.floor(i * G.MIGRATE_DAYS / ids.length) * DAY;
      return s;
    });
  };

  G.setOff = (s, off, now, rnd) => {
    const n = Object.assign({}, s);
    if (off) { n.off = 1; n.check = 'known'; delete n.chance; delete n.gnew; return n; }
    delete n.off; n.check = 'known'; n.ctl = ctlAt(now, rnd); delete n.chance;
    return n;
  };
})(window.App);
