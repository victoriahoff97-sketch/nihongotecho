/* Nihongo Techō – Kanji schreiben: eigener Lernstand je Kanji, getrennt vom Lesen */
'use strict';
(function (App) {
  // Der Schreib-Stand liegt im selben Speicher „srs“ wie der Lese-Stand, unter der Kennung „w:<Kanji-Id>“.
  // So bleiben Backup und Import unverändert, und Lesen und Schreiben verschieben sich nicht gegenseitig.
  const W = App.writeLogic = {};
  W.KNOWN_IVL = 60; // ab 2 Monaten Abstand gilt ein geübtes Kanji als „kann ich schreiben“
  W.id = (id) => 'w:' + id;
  W.isId = (id) => typeof id === 'string' && id.startsWith('w:');
  W.itemId = (wid) => wid.slice(2);

  // Schwerpunkt aus den Einstellungen: both = Lesen und Schreiben · read = nur Lesen · write = nur Schreiben
  W.focus = (settings) => (['read', 'write'].includes(settings && settings.kanjiFocus) ? settings.kanjiFocus : 'both');

  // Freigeschaltet fürs Schreiben ist, was man lesen kann: als „Kann ich“ eingestuft oder mit Karten schon gewusst
  W.unlocked = (srs, id) => { const s = srs.get(id); return !!s && s.check !== 'unchecked' && (s.check === 'known' || s.reps > 0); };

  // „Kann ich“ gilt für jeden Lernstand gleich (Lesen, Schreiben, Aktiv): so eingestuft oder mit Karten bis 2 Monate Abstand geübt.
  // Was „Kann ich“ ist, wird im Lernplan nicht mehr abgefragt – nur „Zufällig üben“ zieht weiter aus allem;
  // dort falsch Beantwortetes fällt zurück in die Lernschlange.
  W.isKnown = (s) => !!s && (s.check === 'known' || (s.reps > 0 && s.ivl >= W.KNOWN_IVL));

  // new = noch nie geschrieben · learn = übe ich · known = kann ich schreiben
  W.status = (srs, id) => {
    const s = srs.get(W.id(id));
    if (!s) return 'new';
    return W.isKnown(s) ? 'known' : 'learn';
  };
  W.STATUS = {
    locked: { label: 'Noch nicht freigeschaltet', color: 'var(--muted)', dot: '○' },
    new: { label: 'Noch nie geschrieben', color: 'var(--muted)', dot: '○' },
    learn: { label: 'Lernschlange', color: 'var(--ai)', dot: '◐' },
    known: { label: 'Kann ich', color: 'var(--matcha)', dot: '●' },
  };

  // Der erste Schreibversuch ist die Einstufung: nach dem Vergleichen „Falsch“, „Richtig“ (kommt in die Lernschlange)
  // oder „Kann ich schon“ = als gelernt eingestuft (check: 'known') und beim Schreiben nicht mehr abgefragt
  W.isFirst = (srs, id) => !srs.has(W.id(id));
  W.isMarkedKnown = (srs, id) => { const s = srs.get(W.id(id)); return !!s && s.check === 'known'; };
  // Freies Üben ändert keinen Termin – hinter „Richtig“ steht dann, wann das Zeichen laut Lernschlange ohnehin wieder dran ist.
  // Gezählt wird in Kalendertagen; leer, wenn es keinen Termin gibt (noch nie geschrieben oder „kann ich“)
  W.nextTxt = (srs, id, now) => {
    const s = srs.get(W.id(id));
    if (!s || W.isKnown(s) || !Number.isFinite(s.due)) return '';
    const day = (t) => new Date(t).setHours(0, 0, 0, 0);
    const d = Math.round((day(s.due) - day(now)) / 864e5);
    if (d <= 0) return 'heute noch fällig';
    return d === 1 ? 'wieder morgen' : 'wieder in ' + (d < 30 ? d + ' T' : Math.round(d / 30) + ' Mon');
  };
  W.markedKnown = (id, now) => ({ id: W.id(id), check: 'known', ivl: 0, ease: 2.5, reps: 0, lapses: 0, due: now, last: now, checked: now });

  // Schreib-Runde: fällige (älteste zuerst) + neue = freigeschaltet, aber noch nie geschrieben (Reihenfolge der Liste)
  // unlockedFn(item): eigene Freischalt-Regel (z. B. WaniKani ab Master); ohne sie gilt „kann ich lesen“.
  // dueItems: woraus die fälligen kommen, wenn die Liste der neuen enger ist (Kana: neue nur aus der gewählten Schrift, js/kana-logic.js)
  W.queue = (items, srs, now, unlockedFn, dueItems) => {
    const rec = (i) => srs.get(W.id(i.id));
    const ok = unlockedFn || ((i) => W.unlocked(srs, i.id));
    const due = (dueItems || items).filter((i) => { const s = rec(i); return s && !W.isKnown(s) && s.due <= now; }).sort((a, b) => rec(a).due - rec(b).due);
    const fresh = items.filter((i) => !rec(i) && ok(i));
    return { due, fresh };
  };
  // Eine Lernrunde ist entweder Wiederholen oder Neues – nie gemischt. kind: 'due' | 'new';
  // ohne Vorgabe (Direktstart) die fälligen, Neues nur, wenn nichts fällig ist
  W.round = (q, newMax, kind) => ((kind ? kind === 'new' : !q.due.length) ? q.fresh.slice(0, newMax) : q.due);
  W.counts = (items, srs, unlockedFn) => {
    const ok = unlockedFn || ((i) => W.unlocked(srs, i.id));
    const c = { locked: 0, new: 0, learn: 0, known: 0, total: items.length };
    items.forEach((i) => { const st = W.status(srs, i.id); c[st === 'new' && !ok(i) ? 'locked' : st]++; });
    return c;
  };

  // Nach dem Einstufen (Lesen): wie viele der eben mit „Kann ich“ eingestuften Kanji jetzt neu geschrieben werden können
  W.readyToWrite = (ids, fresh) => { const f = new Set(fresh.map((i) => i.id)); return ids.filter((id) => f.has(id)).length; };

  // Der gemeinsame Lernweg (ungeprüft → Lernschlange → kann ich) gilt für Vokabeln (beide Richtungen) und Ausdrücke:
  // alles, was dort „lernen“ sagt, setzt queued – Einstufen, eigene Einträge, jede Bewertung. Beim Kanji-Lesen gilt dasselbe (W.queueOnLearn).
  W.direct = (type) => type === 'vocab' || type === 'phrase';
  // Von Hand auf „Lernschlange“ gesetzt (Eintragsseite, Markierung in der Stunde, eigenes neues Kanji …): steckt gleich drin, heute fällig.
  // Auch jede Bewertung setzt es (App.grade): was einmal in der Lernschlange ist, bleibt drin, auch nach „Nochmal“.
  // Bei Kanji gilt das fürs Lesen; Schreiben kommt weiter erst, wenn das Kanji lesbar ist.
  W.queueOnLearn = (type, id) => W.direct(type) || (type === 'kanji' && !W.isId(id));
  // Einmalig: Kanji, die schon auf „Lernschlange“ standen, aber noch auf „neue lernen“ warteten, kommen hinein –
  // höchstens perDay pro Tag ab heute. WaniKani-Kanji nicht (Lesen lernt man dort).
  W.kanjiQueuePlan = (items, srs, now, perDay) => {
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    const per = Math.max(1, +perDay || 15);
    const out = [];
    items.forEach((it) => {
      if (it.type !== 'kanji' || it._wk) return;
      const s = srs.get(it.id);
      if (!s || s.check !== 'learn' || W.inQueue(s) || W.isKnown(s)) return;
      const n = out.length;
      out.push(Object.assign({}, s, { queued: 1, due: n < per ? now : start.getTime() + Math.floor(n / per) * 864e5 }));
    });
    return out;
  };
  // Lese-Runde (Japanisch → Deutsch): fällig ist, was in der Lernschlange steckt und noch nicht „Kann ich“ ist.
  // In der Lernschlange: schon einmal gewusst – oder auf „Lernen“ gesetzt (queued): gleich fällig, ohne „neue lernen“.
  // Lesbar (W.unlocked) wird es dadurch nicht – das bleibt an „schon gewusst“ gebunden.
  // Grammatik wird nie abgefragt: sie hat nur den Haken von Hand.
  W.inQueue = (s) => !!s && (s.reps > 0 || !!s.queued);
  W.readAsked = (it, s) => it.type !== 'grammar' && W.inQueue(s) && !W.isKnown(s);
  // Erstes Zeigen in „neue lernen“: die Karte war noch nie in der Lernschlange – nur dann gibt es „Kann ich schon“
  W.firstShow = (s) => !W.inQueue(s);
  W.readDue = (items, srs, now) => items.filter((i) => { const s = srs.get(i.id); return W.readAsked(i, s) && s.due <= now; }).sort((a, b) => srs.get(a.id).due - srs.get(b.id).due);

  // Fällig gilt für den ganzen Tag: Stichzeit ist das Ende des heutigen Tages, nicht die Minute.
  // So stimmt „heute“ schon morgens, und im Lauf des Tages kommt nichts Unerwartetes dazu.
  W.dayEnd = (now) => { const d = new Date(now); d.setHours(24, 0, 0, 0); return d.getTime() - 1; };

  // ---------- Neues bremsen: Tagesgrenze für neue Karten + Stopp bei vielen offenen Wiederholungen ----------
  // Zählt nur, was über „neue lernen“ oder Einstufen → „Lernen“ hereinkommt (Feld nd = Tagesbeginn, an dem die Karte dazukam).
  // Eigene Einträge und Importe tragen kein nd: sie kommen immer sofort in die Lernschlange und verbrauchen nichts.
  W.dayStart = (now) => { const d = new Date(now); d.setHours(0, 0, 0, 0); return d.getTime(); };
  W.newUsed = (srs, day) => { let n = 0; srs.forEach((s) => { if (s && s.nd === day) n++; }); return n; };
  // Wie viele neue heute noch gehen. brake = Höchstzahl Wiederholungen am Tag (0 = aus): Neues passt nur, solange weder der Rückstand
  // (dueNow = heute noch fällig) noch die erwartete Zahl pro Tag (load, W.load) sie erreicht. braked = 'due' | 'load' | ''
  W.newBudget = (srs, now, perDay, dueNow, brake, load = 0) => {
    const per = Math.max(1, +perDay || 15), used = W.newUsed(srs, W.dayStart(now)), max = +brake > 0 ? +brake : 0;
    const braked = !max ? '' : dueNow >= max ? 'due' : load >= max ? 'load' : '';
    return { perDay: per, used, braked, left: braked ? 0 : Math.max(0, Math.min(per - used, max ? Math.ceil(max - load) : Infinity)) };
  };
  // Platz für eine Karte aus Einstufen → „Lernen“: heute, solange das Budget reicht, sonst der erste Tag mit freiem Platz.
  // Liefert { nd, due } – heute gleich fällig (due = now), später ab Tagesbeginn.
  W.newSlot = (srs, now, perDay, leftToday) => {
    const per = Math.max(1, +perDay || 15), today = W.dayStart(now);
    if (leftToday > 0) return { nd: today, due: now };
    for (let d = 1; d < 3650; d++) {
      const day = W.dayStart(today + d * 864e5 + 3 * 36e5); // +3 h: Sommerzeit-Wechsel
      if (W.newUsed(srs, day) < per) return { nd: day, due: day };
    }
    return { nd: today, due: now };
  };

  // Womit das heutige Budget belegt ist: check = beim Einstufen auf „Lernen“ gesetzt (auch an früheren Tagen für heute vorgemerkt),
  // open = davon heute noch nicht dran gewesen · next = erster Tag, an dem wieder Platz für Neues ist
  W.newInfo = (srs, now, perDay) => {
    const today = W.dayStart(now), end = W.dayEnd(now);
    let check = 0, open = 0;
    srs.forEach((s) => { if (!s || s.nd !== today || !s.checked) return; check++; if (!s.last && s.due <= end) open++; });
    return { check, open, next: W.newSlot(srs, now, perDay, 0).nd };
  };
  // Tag für Hinweise: „morgen“ · „Donnerstag“ · „8. Januar“ (ab einer Woche)
  W.dayName = (t, now) => {
    const d = Math.round((W.dayStart(t) - W.dayStart(now)) / 864e5);
    return d <= 0 ? 'heute' : d === 1 ? 'morgen' : new Date(t).toLocaleDateString('de-DE', d < 7 ? { weekday: 'long' } : { day: 'numeric', month: 'long' });
  };
  // Ende einer Einstufen-Runde: wie sich die auf „Lernen“ gesetzten Karten (recs) verteilen; leer, wenn alle heute dran sind
  W.spreadText = (recs, now) => {
    const today = W.dayStart(now), later = recs.filter((s) => s && s.nd > today).map((s) => s.nd).sort((a, b) => a - b);
    if (!later.length) return '';
    const first = W.dayName(later[0], now), last = W.dayName(later[later.length - 1], now), n = recs.length - later.length;
    return n ? `: ${n} heute, der Rest ${first === last ? '' : 'bis '}${last}` : first === last ? `: dran ab ${first}` : `: verteilt von ${first} bis ${last}`;
  };

  // Gemischte Runde („Jetzt wiederholen“): alles Fällige durcheinander. entries: { it, kind: 'read' | 'active' | 'write' }.
  // Dasselbe Wort (lesen + aktiv, lesen + schreiben) kommt nie kurz hintereinander – die eine Karte verriete die andere.
  W.mixRound = (entries, shuffle, gap = 4) => {
    const out = shuffle(entries);
    for (let i = 0; i < out.length; i++) {
      const near = out.slice(Math.max(0, i - gap + 1), i).some((x) => x.it.id === out[i].it.id);
      if (!near) continue;
      const j = out.findIndex((x, k) => k > i && !out.slice(Math.max(0, i - gap + 1), i).some((y) => y.it.id === x.it.id));
      if (j < 0) { out.push(out.splice(i, 1)[0]); break; } // nichts anderes mehr da: ans Ende
      [out[i], out[j]] = [out[j], out[i]];
    }
    return out;
  };

  // „Neue lernen“ bei „Alles“ (Karteikarten): lists = je Art eine Liste von Einträgen in ihrer Lernreihenfolge.
  // Lektion für Lektion; innerhalb einer Lektion gleichmäßig verteilt, damit nicht erst alle Vokabeln und dann alle Kanji kommen.
  W.mixFresh = (lists, lessonOf) => {
    const out = [];
    lists.forEach((list, k) => {
      const by = new Map();
      list.forEach((e) => { const l = lessonOf(e.it); if (!by.has(l)) by.set(l, []); by.get(l).push(e); });
      by.forEach((es, l) => es.forEach((e, i) => out.push({ e, l, pos: (i + 0.5) / es.length, k })));
    });
    return out.sort((a, b) => a.l - b.l || a.pos - b.pos || a.k - b.k).map((x) => x.e);
  };

  W.gramDue = (s, now) => !!(App.grammarSrs && App.grammarMix && App.grammarMix.hasTasks(App.grammarTasks, s.id) && App.grammarSrs.isDue(s, now));
  // Fällige Karten insgesamt – der Schwerpunkt blendet bei Kanji die jeweils andere Seite aus
  // each(s, kind) bekommt jede davon: kind = 'read' | 'active' | 'write' | 'gram'
  W.eachDue = (srs, items, focus, now, each) => {
    const twin = (App.twins ? App.twins() : { of: new Map() }).of; // Zwillings-Ausdruck: zählt nur der Haupteintrag (W.twins)
    srs.forEach((s) => {
      if (twin.has(W.isId(s.id) ? W.itemId(s.id) : s.id)) return;
      if (W.isId(s.id)) {
        // Kana schreiben (js/kana-logic.js): feste Liste ohne Eintrag in der Sammlung, unabhängig vom Kanji-Schwerpunkt
        if (W.itemId(s.id).startsWith('kana:')) { if (s.due <= now && !W.isKnown(s)) each(s, 'write'); return; }
        const wi = items.get(W.itemId(s.id));
        // 々 ist kein eigenes Kanji: die Runden blenden es aus (practice.js cardFilter), also auch nicht als fällig zählen
        if (!wi || wi.char === '々' || s.due > now || W.isKnown(s)) return;
        // Vokabeln und Ausdrücke aktiv · Kanji schreiben – andere Einträge (Grammatik …) haben keinen zweiten Lernstand
        if (W.direct(wi.type)) { if (W.activeAsked(srs, wi)) each(s, 'active'); } else if (wi.type === 'kanji' && focus !== 'read') each(s, 'write');
        return;
      }
      const it = items.get(s.id);
      // Grammatik-Lernschlange (js/grammar-srs-logic.js): fällige Punkte mit Aufgaben – each kommt je Punkt einmal, dueCount zählt seine 1–2 Karten
      if (it && it.type === 'grammar') { if (W.gramDue(s, now)) each(s, 'gram'); return; }
      if (!it || it.char === '々' || !W.readAsked(it, s) || s.due > now) return;
      if (focus === 'write' && it.type === 'kanji') return;
      each(s, 'read');
    });
  };
  // Wie viele Karten der Runde das werden: ein Grammatikpunkt bringt zwei Aufgaben mit (js/grammar-mix-logic.js), alles andere eine
  W.cardsOf = (s, kind) => (kind === 'gram' ? App.grammarMix.cards(s, App.grammarTasks) : 1);
  W.dueCount = (srs, items, focus, now) => { let n = 0; W.eachDue(srs, items, focus, now, (s, kind) => { n += W.cardsOf(s, kind); }); return n; };

  // Was pro Tag auf einen zukommt: jede Karte in der Lernschlange zählt nach ihrem Abstand (1 Tag = voll, 10 Tage = ein Zehntel).
  // Anders als „gerade offen“ bleibt die Zahl hoch, wenn man viel Frisches lernt und heute schon alles wiederholt hat.
  // only(kind): nur bestimmte Arten (Tagespensum: Wörter und Zeichen getrennt)
  W.load = (srs, items, focus, only) => {
    let n = 0;
    W.eachDue(srs, items, focus, Infinity, (s, kind) => { if (!only || only(kind)) n += 1 / Math.max(1, s.ivl || 0); });
    return n;
  };

  // Prognose: wie viele Karten an den nächsten Tagen neu fällig werden (Tag 1 = morgen). Zählt nur, was schon geplant ist –
  // heute Fälliges und Karten, die nach einer Antwort neu eingeplant werden, stecken nicht drin.
  W.forecast = (srs, items, focus, now, days = 7) => {
    const end = W.dayEnd(now);
    const upto = (d) => W.dueCount(srs, items, focus, end + d * 864e5);
    const out = [];
    for (let d = 1, prev = upto(0); d <= days; d++) { const n = upto(d); out.push(n - prev); prev = n; }
    return out;
  };

  // ---------- Vokabeln und Ausdrücke aktiv (Deutsch → Japanisch) ----------
  // Zweiter Lernstand je Vokabel und je Ausdruck (gleiche Regeln), ebenfalls unter „w:<Id>“. Anders als beim Kanji-Schreiben läuft er wie der Lese-Stand:
  // einstufen („Kann ich“ wird nicht mehr abgefragt, „Lernen“ geht in die Lernschlange) oder mit „neue lernen“ holen.
  // locked = kann ich noch nicht lesen · unchecked = aktiv noch nicht eingestuft · learn = wird aktiv gelernt · known = kann ich aktiv
  // needsCheck(it): wird der Eintrag überhaupt eingestuft? Eigene Wörter gehen wie beim Lesen direkt in die Lernschlange.
  // Lesbar ist auch jede aus WaniKani angelegte Vokabel (_wk): sie kommt erst in die App, wenn sie dort ab Master sitzt
  W.readable = (srs, it) => (it.type === 'vocab' && !!it._wk) || W.unlocked(srs, it.id);
  // Von selbst kommt die Gegenrichtung erst, wenn das Lesen sitzt: Abstand ab einer Woche (Stufe „Wächst“) oder „Kann ich“
  W.ACTIVE_IVL = 7;
  W.activeReady = (srs, it) => {
    const s = srs.get(it.id);
    return (it.type === 'vocab' && !!it._wk) || W.isKnown(s) || (W.unlocked(srs, it.id) && s.ivl >= W.ACTIVE_IVL);
  };
  // Was in der Lernschlange ist, kommt in beide Richtungen: der Aktiv-Stand, der jetzt entstehen (oder aus dem Vormerken heraus) soll, sonst null.
  // Fällig ab morgen – heute hat man das Wort gerade gesehen. „Kann ich“ beim Einstufen bleibt außen vor: dort wird Deutsch → Japanisch eigens eingestuft.
  W.activeFollow = (it, srs, now) => {
    if (!it || !W.direct(it.type)) return null;
    const r = srs.get(it.id), w = srs.get(W.id(it.id));
    if (!W.inQueue(r) || W.isKnown(r) || !W.activeReady(srs, it)) return null;
    const due = W.dayEnd(now) + 1;
    if (!w) return { id: W.id(it.id), check: 'learn', ivl: 0, ease: 2.5, reps: 0, lapses: 0, due, last: 0, checked: now, queued: 1 };
    if (!w.pre || w.last) return null;
    const n = Object.assign({}, w, { queued: 1, due: Math.max(w.due || 0, due) });
    delete n.pre;
    return n;
  };
  // Einmaliger Umzug auf diese Regel (js/vocabcheck.js queueRulesMigrate): fehlende Gegenrichtungen, höchstens perDay pro Tag ab heute ·
  // Kanji, die über „Neue lernen“ kamen, bekommen den Vermerk „in der Lernschlange“ – ihre Termine bleiben
  W.queueRulesPlan = (items, srs, now, perDay) => {
    const today = W.dayStart(now), per = Math.max(1, +perDay || 15), out = [];
    let n = 0;
    items.forEach((it) => {
      if (it.type === 'kanji') {
        const s = srs.get(it.id);
        if (s && !it._wk && !s.queued && s.check !== 'unchecked' && !W.isKnown(s) && (s.reps > 0 || s.lapses > 0)) out.push(Object.assign({}, s, { queued: 1 }));
        return;
      }
      const w = srs.has(W.id(it.id)) ? null : W.activeFollow(it, srs, now);
      if (!w) return;
      const day = Math.floor(n++ / per);
      w.due = day ? W.dayStart(today + day * 864e5 + 3 * 36e5) : now; // +3 h: Sommerzeit-Wechsel
      out.push(w);
    });
    return out;
  };
  W.activeStatus = (srs, it, needsCheck) => {
    const s = srs.get(W.id(it.id));
    if (s) return W.isKnown(s) ? 'known' : 'learn';
    if (!W.readable(srs, it)) return 'locked';
    return needsCheck(it) ? 'unchecked' : 'learn';
  };
  // Zum aktiven Einstufen offen: noch nicht eingestuft und beim Lesen „Kann ich“. Was man auf Japanisch noch lernt, wird nicht
  // auch noch aus dem Deutschen gefragt – es kommt dran, sobald das Lesen sitzt. („neue lernen“ bleibt davon unberührt.)
  W.activeOpen = (srs, it, needsCheck) => W.activeStatus(srs, it, needsCheck) === 'unchecked'
    && ((it.type === 'vocab' && !!it._wk) || W.isKnown(srs.get(it.id)));
  // Aktiv-Runde: fällige (älteste zuerst) + neue = lesbar, aber noch nicht in der Aktiv-Lernschlange – ob eingestuft oder nicht (Reihenfolge der Liste)
  // Vorgemerkt (pre): schon fürs Lernen vorgesehen, bevor das Wort sitzt (Einstufen „Beide“, eigene Wörter) – die Karte kommt mit W.activeReady
  // In der Aktiv-Lernschlange: schon gewusst – oder auf „Lernen“ gesetzt (queued); Vorgemerktes erst ab W.activeReady. War die Karte schon dran (last), bleibt sie drin.
  W.activeAsked = (srs, it) => { const s = srs.get(W.id(it.id)); return !!s && (s.reps > 0 || (!!s.queued && !(s.pre && !s.last && !W.activeReady(srs, it)))); };
  W.activeQueue = (items, srs, now, needsCheck) => {
    const rec = (i) => srs.get(W.id(i.id));
    const due = items.filter((i) => { const s = rec(i); return W.activeAsked(srs, i) && !W.isKnown(s) && s.due <= now; }).sort((a, b) => rec(a).due - rec(b).due);
    const fresh = items.filter((i) => { const s = rec(i), st = W.activeStatus(srs, i, needsCheck); return !W.inQueue(s) && (st === 'learn' || st === 'unchecked') && !(s && s.pre && !W.readable(srs, i)); });
    return { due, fresh };
  };
  // „Meine Lernschlange üben“ (Karteikarten, frei): alles, was gerade gelernt wird – auch was heute nicht fällig ist.
  // kind: 'read' (Lesen) · 'active' (Deutsch → Japanisch) · 'write' (Kanji schreiben)
  // Gezählt wird nur, was noch nicht „Kann ich“ ist.
  W.learning = (items, srs, kind) => items.filter((i) => (kind === 'write' ? W.status(srs, i.id) === 'learn'
    : kind === 'active' ? W.activeAsked(srs, i) && !W.isKnown(srs.get(W.id(i.id)))
      : W.inQueue(srs.get(i.id)) && !W.isKnown(srs.get(i.id))));
  // Einstufen pro Lektion: eine Runde mischt beide Richtungen – lesen (Japanisch → Deutsch) für Ungeprüftes und
  // aktiv (de: Deutsch → Japanisch) für das, was beim Lesen „Kann ich“ ist (W.activeOpen). Dasselbe Wort steht nie zweimal in einer Runde:
  // die Gegenrichtung kommt frühestens in der nächsten. Solange beides offen ist, teilen sich die Richtungen die Runde.
  // skip(Schlüssel): Zeilen, die nicht noch einmal drankommen sollen („Nur aufräumen“: schon als „Noch offen“ durchgesehen)
  W.lessonRound = (items, srs, needsCheck, readOpen, n, shuffle, skip = () => false) => {
    const de = items.filter((i) => W.activeOpen(srs, i, needsCheck) && !skip(W.id(i.id)));
    const jp = items.filter((i) => readOpen(i) && !skip(i.id));
    const nDe = Math.min(de.length, jp.length ? Math.max(Math.ceil(n / 2), n - jp.length) : n);
    return shuffle(de.slice(0, nDe).map((item) => ({ item, de: true })).concat(jp.slice(0, n - nDe).map((item) => ({ item, de: false }))));
  };
  // Einmaliger Umzug auf den gemeinsamen Lernweg: was bei Vokabeln und Ausdrücken bisher im alten Lernstapel wartete, kommt in die Lernschlange.
  // Lesen: eingestuft/angelegt, aber nie gewusst · eigene Einträge ohne Lernstand. Aktiv (nur Vokabeln): dasselbe unter „w:<Id>“;
  // eigene Wörter ohne Aktiv-Stand werden vorgemerkt (pre) und kommen, sobald das Lesen sitzt (W.activeReady).
  // Gestaffelt, damit keine Riesenrunde entsteht: perDay Karten pro Tag – erst das Lesen, dann Deutsch → Japanisch, je in der Reihenfolge der Liste. Liefert die zu speichernden Einträge;
  // was schon passt, fehlt darin – ein zweiter Lauf ändert nichts.
  W.lernwegPlan = (items, srs, isOwn, now, perDay) => {
    const start = new Date(now); start.setHours(0, 0, 0, 0);
    const out = [];
    const due = () => start.getTime() + Math.floor(out.length / Math.max(1, perDay)) * 864e5;
    const fresh = (id, extra) => Object.assign({ id, check: 'learn', ivl: 0, ease: 2.5, reps: 0, lapses: 0, due: due(), last: 0, checked: now, queued: 1 }, extra);
    const waiting = (s) => !!s && s.check !== 'unchecked' && !W.inQueue(s) && !W.isKnown(s);
    const own = items.filter((it) => W.direct(it.type));
    // erst alles fürs Lesen (dort warten die Ausdrücke), dann Deutsch → Japanisch
    own.forEach((it) => {
      const s = srs.get(it.id);
      if (waiting(s)) out.push(Object.assign({}, s, { queued: 1, due: due() }));
      else if (!s && isOwn(it)) out.push(fresh(it.id));
    });
    own.filter((it) => it.type === 'vocab').forEach((it) => {
      const w = srs.get(W.id(it.id));
      if (waiting(w)) out.push(Object.assign({}, w, { queued: 1, due: due() }));
      else if (!w && isOwn(it)) out.push(fresh(W.id(it.id), { pre: 1 }));
    });
    return out;
  };
  // Einstufen › „Nur aufräumen“: „Noch offen“ lässt den Eintrag ungeprüft und merkt nur, dass er schon durchgesehen ist.
  // seen = { Schlüssel (Id oder „w:<Id>“): Zeitpunkt }; keys null = Merker löschen. Was inzwischen einen Lernstand hat, fällt heraus.
  W.tidySeen = (seen, srs, keys, now) => {
    const out = {};
    Object.entries(seen || {}).forEach(([k, t]) => { if (!srs.has(k)) out[k] = t; });
    keys.forEach((k) => { if (now) out[k] = now; else delete out[k]; });
    return out;
  };
  // Zahlen fürs Einstufen: unchecked = jetzt einzustufen · locked = kommt, sobald das Lesen sitzt
  W.activeCounts = (items, srs, needsCheck) => {
    const c = { locked: 0, unchecked: 0, learn: 0, known: 0, total: items.length };
    items.forEach((i) => { const st = W.activeStatus(srs, i, needsCheck); c[st === 'unchecked' && !W.activeOpen(srs, i, needsCheck) ? 'locked' : st]++; });
    return c;
  };

  // ---------- Zwillinge: derselbe Ausdruck in zwei Gruppen ----------
  // いつ steht unter „Fragewörter“ und „Zeitangaben“, 三十分[さんじゅっぷん] unter „Zeitdauer“ und „Minuten“. In den Tabellen
  // bleiben beide, gelernt wird das Wort aber nur einmal: der Lernstand ist gespiegelt (beide Einträge tragen denselben, je
  // Richtung) und beim Lernen und Zählen fällt der zweite weg, wenn der erste mit in der Liste steht.
  // Gleich heißt: gleiche Schreibung UND Lesung (gleiche jp-Notation bzw. gleiche also-Liste) – 一日[ついたち] ≠ 一日[いちにち].
  W.twinKey = (it) => {
    if (!it || it.type !== 'phrase') return '';
    if (Array.isArray(it.also) && it.also.length) return 'a:' + it.also.map((x) => (x.kanji || '') + '|' + (x.kana || '')).sort().join(',');
    const jp = String(it.jp || '').replace(/\s+/g, '');
    return jp ? 'j:' + jp : '';
  };
  // items: alle Ausdrücke · order(a, b): Lernreihenfolge – der erste ist der Hauptertrag. → { of: Id → Hauptertrag-Id (nur Zweite), groups: [[Haupt, Zweite …]] }
  W.twins = (items, order) => {
    const by = new Map();
    (items || []).forEach((it) => { const k = W.twinKey(it); if (!k) return; if (!by.has(k)) by.set(k, []); by.get(k).push(it); });
    const of = new Map(), groups = [];
    by.forEach((list) => {
      if (list.length < 2) return;
      const ids = list.slice().sort(order || (() => 0)).map((it) => it.id);
      ids.slice(1).forEach((id) => of.set(id, ids[0]));
      groups.push(ids);
    });
    return { of, groups };
  };
  // Liste zum Lernen/Zählen: ein Zweiter fällt weg, wenn sein Haupteintrag auch drinsteht (eine Gruppe allein behält beide)
  W.twinDedupe = (list, tw) => {
    if (!tw || !tw.of.size) return list;
    const ids = new Set(list.map((i) => i.id));
    return list.filter((i) => !(tw.of.has(i.id) && ids.has(tw.of.get(i.id))));
  };
  // Alle Ids derselben Gruppe (ohne id selbst) – für Lese- (id) und Aktiv-Stand (w:id)
  W.twinsOf = (tw, id) => {
    const base = W.isId(id) ? W.itemId(id) : id, pre = W.isId(id) ? 'w:' : '';
    const g = tw && tw.groups.find((x) => x.includes(base));
    return g ? g.filter((x) => x !== base).map((x) => pre + x) : [];
  };
  // Lernstände angleichen. initial: erstes Zusammenführen – der weiter fortgeschrittene gewinnt (wie bei planSeedCleanup);
  // danach der zuletzt geänderte (Spiegeln ist der Normalfall, das hier fängt nur Abweichungen auf, z. B. nach einem Import).
  // Nie wird gelöscht: fehlt einem der Stand, bekommt er den des anderen. → zu schreibende Lernstände
  W.twinSync = (srs, tw, initial) => {
    const puts = [];
    const ahead = (a, b) => (a.reps || 0) - (b.reps || 0) || (a.ivl || 0) - (b.ivl || 0);
    const when = (s) => Math.max(s.last || 0, s.checked || 0);
    const same = (a, b) => { const x = { ...a }, y = { ...b }; delete x.id; delete y.id; return JSON.stringify(x, Object.keys(x).sort()) === JSON.stringify(y, Object.keys(y).sort()); };
    (tw ? tw.groups : []).forEach((ids) => ['', 'w:'].forEach((pre) => {
      const recs = ids.map((id) => srs.get(pre + id)).filter(Boolean);
      if (!recs.length) return;
      const win = recs.reduce((a, b) => {
        const d = initial ? ahead(b, a) || when(b) - when(a) : when(b) - when(a) || ahead(b, a);
        return d > 0 ? b : a;
      });
      ids.forEach((id) => { const cur = srs.get(pre + id); if (!cur || !same(cur, win)) puts.push({ ...win, id: pre + id }); });
    }));
    return puts;
  };

  // Bewertung eines Schreibversuchs (g: 0 falsch … 3 leicht) – braucht den Speicher der App
  // Als gelernt Eingestuftes bleibt beim freien Üben gelernt – außer es war falsch: dann zurück in den Übungsstapel
  App.gradeWrite = async (id, g) => {
    if (App.dayCheck) App.dayCheck.mark('kanji'); // Tagesliste: „Kanji geschrieben“
    if (App.manhole) App.manhole.wrote(W.id(id)); // Gullideckel: Kanji geschrieben (ohne Kana)
    const s = App.store.srs.get(W.id(id));
    if (s && s.check === 'known') { if (g > 0) return s; delete s.check; }
    return App.grade(W.id(id), g);
  };
  // Schreib-Stand löschen: das Kanji gilt wieder als „noch nie geschrieben“ und kommt neu in die Schreib-Runde
  App.resetWrite = async (id) => {
    if (App.store.srs.delete(W.id(id))) await App.db.del('srs', W.id(id));
  };
  App.markWriteKnown = async (id) => {
    if (App.dayCheck) App.dayCheck.mark('kanji');
    const s = W.markedKnown(id, Date.now());
    App.store.srs.set(s.id, s);
    await App.db.put('srs', s);
    if (App.backup && App.backup.noteChange) App.backup.noteChange();
    return s;
  };
})(window.App);
