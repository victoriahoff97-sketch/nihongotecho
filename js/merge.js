/* Nihongo Techō – Merge-Logik fuer JLPT-Level-Pakete (Paket-Vokabeln/-Kanji/-Grammatik ohne Duplikate einspielen) */
'use strict';
(function (App) {
  // Wie in core.js: JSON.stringify + 31er-Rolling-Hash (dort nicht exportiert, daher hier kopiert)
  const hash = (o) => { const s = JSON.stringify(o); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return h; };
  App.hashObj = hash;

  // Leerzeichen, 〜/~ entfernen (wie App.vocabKey intern) - dort nicht exportiert
  const norm = (s) => String(s ?? '').replace(/[\s〜～~]/g, '');

  // Vokabel-Treffer in Prioritäts-Reihenfolge: (1) gleicher vocabKey, (2) gleiches Kanji (nur bei gleicher
  // Lesung oder wenn eine Seite keine Kana hat), (3) gleiche Lesung mit mind. einer Seite ohne Kanji - Regel 3
  // greift nur, wenn die Lesung innerhalb des Pakets eindeutig ist (sonst: ambiguousReading=true, kein Treffer)
  // und nichts auf zwei verschiedene Wörter hindeutet (sameWord): 鳴る ist nicht なる, ～やすい nicht 安い
  // Paket- und Genki-Wort, die gleich geschrieben werden, aber verschiedene Wörter sind: nie zusammenlegen.
  // Neue Paare meldet der Wächter in tests/content-merge.test.mjs
  const HOMONYMS = {
    'v-n5-396aa1a8': 'v-g15-soba', // そば: neben – Buchweizennudeln
    'v-n4-e6de4703': 'v-g20-tsuki', // ～月: … Monate (Dauer) – 月: der Mond
    'v-n3-8e64893f': 'p-uhr-1', // 一時: eine Zeit lang – 1 Uhr
  };
  App.homonyms = (a, b) => HOMONYMS[a.id] === b.id || HOMONYMS[b.id] === a.id;
  const hasTilde = (it) => /[〜～~]/.test(String(it.kana || '') + String(it.kanji || ''));
  const sameWord = (packItem, ex) => {
    if (hasTilde(packItem) !== hasTilde(ex)) return false; // Wortteil (～だす) gegen eigenständiges Wort (出す)
    const lvl = App.jlptOf ? App.jlptOf(ex) : '';
    return !lvl || !packItem.level || lvl === packItem.level; // steht der Eintrag auf einer anderen JLPT-Liste, ist es ein anderes Wort
  };
  const vocabMatches = (packItem, existingVocab, ambiguousReading) => {
    const pKanji = norm(packItem.kanji || '');
    const pKanaNorm = norm(packItem.kana || '');
    const pKanaHira = App.jp.toHira(pKanaNorm);
    const pKey = App.vocabKey(packItem);

    let m = existingVocab.filter((ex) => App.vocabKey(ex) === pKey);
    if (m.length) return m;

    if (pKanji) {
      m = existingVocab.filter((ex) => {
        if (norm(ex.kanji || '') !== pKanji) return false;
        const exKanaNorm = norm(ex.kana || '');
        const exKanaHira = App.jp.toHira(exKanaNorm);
        return exKanaHira === pKanaHira || !pKanaNorm || !exKanaNorm;
      });
      if (m.length) return m;
    }

    if (ambiguousReading) return [];

    m = existingVocab.filter((ex) => {
      if (App.jp.toHira(norm(ex.kana || '')) !== pKanaHira) return false;
      const exKanji = norm(ex.kanji || '');
      return (!pKanji || !exKanji) && sameWord(packItem, ex);
    });
    return m;
  };

  // Ausdrücke (type 'phrase'), die genau dieses Wort sind (gleiche Schreibung und Lesung): Zahlen, Wochentage,
  // Zeitwörter, Farben … stehen nur bei den Ausdrücken und sollen nicht noch einmal als Vokabel dazukommen
  const phraseKey = (it) => norm(App.jp.plain(it.jp || '')) + '|' + App.jp.toHira(norm(App.jp.kana(it.jp || '')));
  // gen trägt die Kanji-Schreibung, wo der Ausdruck selbst in Kana steht (だれ / 誰); also nennt Wörter, die der
  // Ausdruck mit abdeckt, ohne genau so geschrieben zu sein (七[なな]／七[しち] → 七 しち, 一万 → 万)
  const phraseKeys = (ex) => {
    const keys = [phraseKey(ex)];
    if (ex.gen && ex.gen.kana) keys.push(App.vocabKey(ex.gen));
    (Array.isArray(ex.also) ? ex.also : []).forEach((w) => keys.push(App.vocabKey(w)));
    return keys;
  };
  App.phraseKeys = phraseKeys; // auch für die WaniKani-Vokabeln (js/wanikani.js)
  const phraseMatches = (packItem, existingAll) => {
    const pKey = App.vocabKey(packItem);
    return existingAll.filter((ex) => ex.type === 'phrase' && phraseKeys(ex).includes(pKey));
  };

  const kanjiMatches = (packItem, existingKanji) => existingKanji.filter((ex) => ex.char === packItem.char);

  const grammarMatches = (packItem, existingAll) => {
    const ids = new Set(packItem.matches || []);
    return existingAll.filter((ex) => ex.type === 'grammar' && ids.has(ex.id));
  };

  // Alle Treffer fuer ein Paket-Element: eigene ID (gleicher Typ) plus typ-spezifische Regeln.
  // Ein anderer Eintrag DESSELBEN Pakets (_pack === packId, aber andere ID), der nur ueber Regel 2/3
  // gefunden wird, zaehlt NICHT als Treffer - sonst wuerde ein unabhaengiges Paket-Element faelschlich
  // ein anderes eigenes Paket-Element ueberschreiben (nur der exakte ID-Treffer darf als eigener Eintrag gelten).
  const findMatches = (packItem, existing, packId, ambiguousReading) => {
    const type = packItem.type;
    const sameType = existing.filter((ex) => ex.type === type);
    const idMatch = sameType.filter((ex) => ex.id === packItem.id);

    let ruleMatches = [];
    if (type === 'vocab') ruleMatches = vocabMatches(packItem, sameType, ambiguousReading).concat(phraseMatches(packItem, existing));
    else if (type === 'kanji') ruleMatches = kanjiMatches(packItem, sameType);
    else if (type === 'grammar') ruleMatches = grammarMatches(packItem, existing);

    ruleMatches = ruleMatches.filter((m) => !(m._pack === packId && m.id !== packItem.id) && !App.homonyms(packItem, m));

    const byId = new Map();
    for (const m of idMatch.concat(ruleMatches)) byId.set(m.id, m);
    return [...byId.values()];
  };
  App.findMatches = findMatches;

  // Niveau nur setzen, wenn der Eintrag noch keins hat oder das Paket leichter ist (N5 bleibt N5, auch wenn
  // ein N4-Paket denselben Eintrag führt)
  const easier = (level, cur) => {
    const L = App.JLPT_LEVELS || [];
    return !L.includes(cur) || (L.includes(level) && L.indexOf(level) < L.indexOf(cur));
  };

  // Bearbeiteter Paket-Eintrag ohne Deutsch: Ältere Paketfassungen hatten bei manchen Wörtern nur Englisch; wer den
  // Eintrag dann bearbeitet hat (Verbklasse, Kategorie, Lernstand …), bekam das spätere Deutsch des Pakets nie,
  // und das Formular speicherte das leere Feld. Leeres Deutsch wird deshalb immer gefüllt – vorhandenes nie überschrieben.
  const fillsDe = (match, packItem) => match.type === 'vocab' && !String(match.de || '').trim() && !!String(packItem.de || '').trim();
  // Einmalige Reparatur (js/packs.js): bearbeitete Einträge dieses Pakets mit leerem Deutsch → Kopien mit dem Deutsch des Pakets
  App.planEmptyDe = (packItems, existing, packId) => {
    const byId = new Map((packItems || []).map((p) => [p.id, p]));
    return (existing || []).filter((it) => it._pack === packId && it._edited && byId.has(it.id) && fillsDe(it, byId.get(it.id)))
      .map((it) => ({ ...it, de: byId.get(it.id).de }));
  };

  // Ermittelt adds/updates/removes fuer ein Level-Paket, ohne existing zu mutieren.
  // removes: eigene, unberührte Paket-Einträge (App.isRemovable, nur mit opts.ctx = { srs, sessionRefs }), deren
  // Wort inzwischen ein anderer Eintrag führt - etwa weil das Paket die Schreibung angeglichen hat (御飯 → ご飯)
  App.planMerge = (packItems, existing, opts) => {
    const { packId, level, deleted, ctx } = opts;
    const adds = [];
    const updates = [];
    const removes = [];
    const counts = { added: { vocab: 0, kanji: 0, grammar: 0 }, tagged: { vocab: 0, kanji: 0, grammar: 0 } };

    // Fuer Vokabel-Regel 3: Lesungen, die mehrfach im Paket vorkommen, sind mehrdeutig und
    // duerfen keinen Kana-only-Treffer ausloesen (sonst koennte ein falsches Paket-Element
    // einen bestehenden Eintrag - oder ein anderes eigenes Paket-Element - treffen)
    const readingCounts = new Map();
    packItems.forEach((pi) => {
      if (pi.type !== 'vocab') return;
      const r = App.jp.toHira(norm(pi.kana || ''));
      readingCounts.set(r, (readingCounts.get(r) || 0) + 1);
    });

    packItems.forEach((packItem) => {
      const type = packItem.type;
      const ambiguousReading = type === 'vocab' && readingCounts.get(App.jp.toHira(norm(packItem.kana || ''))) > 1;
      const matches = findMatches(packItem, existing, packId, ambiguousReading);

      if (matches.length === 0) {
        if (deleted && deleted.has(packItem.id)) return;
        adds.push({
          ...packItem,
          _pack: packId,
          _packHash: hash(packItem),
          _packTags: packItem.tags || [],
          packs: [packId],
          level,
          created: 0,
        });
        if (counts.added[type] !== undefined) counts.added[type]++;
        return;
      }

      const foreign = matches.some((m) => m._pack !== packId);
      matches.forEach((match) => {
        if (match._pack === packId) {
          // Eigener Paket-Eintrag (per findMatches garantiert: match.id === packItem.id)
          if (foreign && ctx && App.isRemovable(match, ctx)) { removes.push(match.id); return; }
          if (match._edited) { // vom Nutzer bearbeitet: nichts tun – außer ein leeres Deutsch aus dem Paket füllen
            if (fillsDe(match, packItem)) updates.push({ ...match, de: packItem.de });
            return;
          }
          const newHash = hash(packItem);
          if (match._packHash === newHash) return; // Paketinhalt unveraendert

          const merged = {
            ...match,
            ...packItem,
            id: match.id,
            created: match.created,
            _pack: packId,
            _packHash: newHash,
            packs: match.packs || [packId],
          };
          // Nutzereigene Felder ueberleben die Paket-Aktualisierung
          if (match.star !== undefined) merged.star = match.star;
          if (match.marks !== undefined) merged.marks = match.marks;
          if (match.levelManual !== undefined) merged.levelManual = match.levelManual;
          if (match.de !== undefined && packItem.de === undefined) merged.de = match.de; // liefert das Paket Deutsch, gilt dessen aktuelle Fassung
          // Beispielsätze: die des Pakets gelten (auch „keiner“, wenn der frühere Satz das Wort falsch zeigte).
          // Hat der Nutzer eigene ergänzt – mehr Sätze, als das Paket zuletzt lieferte (_packExN; ältere Einträge:
          // höchstens 1 je Vokabel, 2 je Grammatikpunkt) –, bleibt seine Liste.
          const packEx = Array.isArray(packItem.examples) ? packItem.examples.length : -1;
          const oldEx = match._packExN ?? (type === 'grammar' ? 2 : 1);
          // beim Nachschlagen gemerkte Sätze (wild) zählen nicht als eigene Liste – sie werden unten angehängt
          const ownEx = Array.isArray(match.examples) ? match.examples.filter((x) => !(x && x.wild)) : null;
          if (ownEx && (packEx < 0 || ownEx.length > Math.max(packEx, oldEx))) merged.examples = ownEx;
          if (App.keepWildExamples) { const ex = App.keepWildExamples(match.examples, merged.examples); if (ex) merged.examples = ex; }
          if (packEx >= 0) merged._packExN = packEx;
          if (match.tags || packItem.tags) {
            // eigene Tags des Nutzers bleiben, die des Pakets werden ersetzt (_packTags = Paket-Tags beim letzten
            // Schreiben). Ältere Einträge kennen _packTags noch nicht: bei Grammatik stammten alle Tags aus dem Paket
            // (früher englisch, jetzt deutsch), bei Vokabeln/Kanji hatte das Paket keine.
            const old = Array.isArray(match._packTags) ? match._packTags : (type === 'grammar' ? match.tags || [] : []);
            const own = (match.tags || []).filter((t) => !old.includes(t));
            merged.tags = [...new Set([...own, ...(packItem.tags || [])])];
          }
          merged._packTags = packItem.tags || [];
          merged.level = match.levelManual ? match.level : level;

          updates.push(merged);
          return;
        }

        // Fremder Eintrag (kein Paket-Eintrag dieses Pakets): nur level/packs ergaenzen, sonst unveraendert
        let changed = false;
        const copy = { ...match };
        if (!match.levelManual && match.level !== level && easier(level, match.level)) { copy.level = level; changed = true; }
        const packs = Array.isArray(match.packs) ? match.packs : [];
        if (!packs.includes(packId)) { copy.packs = [...packs, packId]; changed = true; }
        if (changed) {
          updates.push(copy);
          if (counts.tagged[type] !== undefined) counts.tagged[type]++;
        }
      });
    });

    return { adds, updates, removes, counts };
  };

  // Reste eines Pakets: eigene Einträge (_pack === packId), die die aktuelle Paketversion nicht mehr führt – etwa
  // weil ein Wort doppelt in der Quellliste stand (こくせき neben 国籍) und gestrichen wurde. planMerge sieht sie nie.
  //   map  – Rest-ID → Eintrag desselben Worts, in dem er aufgeht (Lernstand + Verweise: App.planSeedCleanup)
  //   del  – unberührte Reste ohne solchen Eintrag (App.isRemovable): einfach weg
  //   star – Ziel-IDs, die den Stern des Rests übernehmen
  // Bleiben stehen: bearbeitete oder markierte Reste, Reste, die noch ein anderes Paket führt (packs), berührte ohne
  // eindeutiges Ziel. Gleiche Treffer-Regeln wie beim Einspielen (vocabMatches); Paket-Einträge gehen vor.
  App.planPackOrphans = (packItems, existing, packId, ctx) => {
    const out = { map: {}, del: [], star: [] };
    const inPack = new Set(packItems.map((p) => p.id));
    const orphans = existing.filter((it) => it && it._pack === packId && !inPack.has(it.id));
    if (!orphans.length) return out;
    const orphanIds = new Set(orphans.map((o) => o.id));
    const rest = existing.filter((it) => it && !orphanIds.has(it.id));
    const readingCounts = new Map();
    packItems.forEach((pi) => {
      if (pi.type !== 'vocab') return;
      const r = App.jp.toHira(norm(pi.kana || ''));
      readingCounts.set(r, (readingCounts.get(r) || 0) + 1);
    });
    for (const o of orphans) {
      if (o._edited || (Array.isArray(o.marks) && o.marks.length)) continue;
      if ((Array.isArray(o.packs) ? o.packs : []).some((p) => p !== packId)) continue;
      let hits = [];
      if (o.type === 'vocab') {
        const amb = readingCounts.get(App.jp.toHira(norm(o.kana || ''))) > 1;
        // Wortteil (～時間) und eigenständiges Wort (時間) sind nie dasselbe – Regel 2 schaut darauf nicht
        hits = vocabMatches(o, rest.filter((ex) => ex.type === 'vocab'), amb).concat(phraseMatches(o, rest))
          .filter((h) => h.type !== 'vocab' || hasTilde(h) === hasTilde(o));
      } else if (o.type === 'kanji') hits = kanjiMatches(o, rest.filter((ex) => ex.type === 'kanji'));
      const ids = [...new Set(hits.map((h) => h.id))];
      const own = ids.filter((id) => inPack.has(id));
      const to = own.length === 1 ? own[0] : !own.length && ids.length === 1 ? ids[0] : null;
      if (to) {
        out.map[o.id] = to;
        if (o.star) out.star.push(to);
      } else if (App.isRemovable(o, ctx)) out.del.push(o.id);
    }
    return out;
  };

  // Doppelte: eigene Vokabeln des Pakets, deren Wort (gleiche Schreibung + Lesung) ein anderer Eintrag schon führt –
  // etwa ゆっくり neben Genki, weil das Paket früher „ゆっくりと“ hieß und erst später angeglichen wurde. planMerge
  // entfernt sie nur unberührt; mit Lernstand blieben sie doppelt stehen. Hier gehen sie in dem anderen Eintrag auf
  // (Lernstand + Verweise: App.planSeedCleanup, der weiter fortgeschrittene gewinnt).
  //   map  – Paket-ID → ID des anderen Eintrags;  star – Ziel-IDs, die den Stern übernehmen
  // Bleiben stehen: bearbeitete oder markierte, solche, die noch ein anderes Paket führt, und Wörter, die es mehr als
  // einmal anderswo gibt.
  // Ausnahme (force): Das Paket hat die Kennung inzwischen einem ANDEREN Wort gegeben (v-n5-ec7bcd6c: früher 暗い, jetzt
  // ～ぐらい). Dann kann planMerge den Eintrag nie mehr aktualisieren, und das neue Wort fehlt. So einer geht auch
  // bearbeitet oder markiert im anderen Eintrag auf (Inhalt wandert mit: App.planSeedCleanup mit force).
  App.planPackDupes = (packItems, existing, packId) => {
    const out = { map: {}, star: [], force: [] };
    const packById = new Map(packItems.filter((p) => p.type === 'vocab').map((p) => [p.id, p]));
    const inPack = new Set(packById.keys());
    const others = new Map();
    existing.forEach((it) => {
      if (!it || it.type !== 'vocab' || it._pack === packId) return;
      const k = App.vocabKey(it);
      if (!others.has(k)) others.set(k, []);
      others.get(k).push(it);
    });
    for (const o of existing) {
      if (!o || o.type !== 'vocab' || o._pack !== packId || !inPack.has(o.id)) continue;
      const moved = App.vocabKey(o) !== App.vocabKey(packById.get(o.id));
      if (!moved && (o._edited || (Array.isArray(o.marks) && o.marks.length))) continue;
      if ((Array.isArray(o.packs) ? o.packs : []).some((p) => p !== packId)) continue;
      const hits = (others.get(App.vocabKey(o)) || []).filter((h) => hasTilde(h) === hasTilde(o) && !App.homonyms(o, h));
      if (hits.length !== 1) continue;
      out.map[o.id] = hits[0].id;
      if (o.star) out.star.push(hits[0].id);
      if (moved) out.force.push(o.id);
    }
    return out;
  };

  // Ob ein Eintrag gefahrlos entfernt werden kann, wenn sein Paket deaktiviert wird
  App.isRemovable = (it, { srs, sessionRefs }) => {
    if (!it._pack) return false;
    if (it._edited) return false;
    if (it.star) return false;
    if (Array.isArray(it.marks) && it.marks.length) return false;
    if (srs && (srs.has(it.id) || srs.has('w:' + it.id))) return false; // Lese- oder Schreib-Stand
    if (sessionRefs && sessionRefs.has(it.id)) return false;
    return true;
  };

  // IDs aller Einträge, die in einer Unterrichtsstunde verwendet werden (für App.isRemovable)
  const SESSION_KEYS = ['grammarIds', 'vocabIds', 'kanjiIds', 'phraseIds'];
  App.sessionRefs = () => {
    const refs = new Set();
    App.itemsOf('session').forEach((s) => SESSION_KEYS.forEach((k) => (s[k] || []).forEach((x) => refs.add(x))));
    return refs;
  };

  // Umgekehrte Reihenfolge zu planMerge: neue Seed-Einträge (freshSeeds, noch nicht im Bestand) kommen dazu,
  // nachdem schon ein Level-Paket installiert wurde. Treffer nach denselben Regeln wie planMerge (findMatches,
  // vom Paket-Eintrag aus gesehen; eine Lesung ist mehrdeutig, wenn sie unter den Einträgen desselben Pakets
  // mehrfach vorkommt). Ergebnis, ohne die Eingaben zu verändern:
  //   del  – IDs unberührter Paket-Einträge (App.isRemovable), die dem Seed-Eintrag weichen
  //   tag  – Seed-ID → { packs, level }: was der Seed-Eintrag dafür übernimmt (als wäre er zuerst da gewesen)
  //   skip – Seed-IDs, die nicht angelegt werden, weil ein berührter Paket-Eintrag (Lernstand, bearbeitet,
  //          markiert, in einer Stunde verwendet) dasselbe Wort schon führt. Geht der Paket-Eintrag selbst gerade in einem
  //          anderen Genki-Eintrag auf (ctx.moving), zählt er nicht: 聞く „fragen“ fehlte sonst neben 聞く „hören“
  // Treffen mehrere Paket-Einträge denselben Seed-Eintrag, genügt ein berührter, damit er übersprungen wird.
  // Ausnahme Grammatik (type 'grammar'): nie skip. Ein berührter Paket-Eintrag bleibt, der Genki-Eintrag wird
  // trotzdem angelegt (ohne tag deswegen); unberührte Treffer werden wie sonst aufgenommen (del + tag).
  const ABSORB_TYPES = new Set(['vocab', 'kanji', 'grammar']);
  App.planSeedAbsorb = (freshSeeds, existing, ctx) => {
    const out = { del: [], skip: [], tag: new Map() };
    const packItems = existing.filter((it) => it && it._pack && ABSORB_TYPES.has(it.type));
    if (!packItems.length || !freshSeeds.length) return out;

    // Lesungen je Paket zählen – über alle Vokabeln, die zum Paket gehören: eigene Paket-Einträge (_pack) und
    // Einträge mit der Paket-Kennung in packs (z. B. ein Seed-Eintrag, in dem ein Paket-Eintrag schon aufgegangen
    // ist). Sonst würde eine im Paket mehrdeutige Lesung nach dem ersten Zusammenführen als eindeutig gelten.
    const readingKey = (packId, it) => packId + '|' + App.jp.toHira(norm(it.kana || ''));
    const reading = (it) => readingKey(it._pack, it);
    const readingCounts = new Map();
    existing.forEach((it) => {
      if (!it || it.type !== 'vocab') return;
      const ids = new Set(Array.isArray(it.packs) ? it.packs : []);
      if (it._pack) ids.add(it._pack);
      ids.forEach((packId) => { const k = readingKey(packId, it); readingCounts.set(k, (readingCounts.get(k) || 0) + 1); });
    });

    const hits = new Map(); // Seed-ID → treffende Paket-Einträge (in Bestands-Reihenfolge)
    packItems.forEach((p) => {
      if (ctx.moving && ctx.moving.has(p.id)) return;
      const ambiguousReading = p.type === 'vocab' && readingCounts.get(reading(p)) > 1;
      findMatches(p, freshSeeds, p._pack, ambiguousReading).forEach((s) => {
        if (!hits.has(s.id)) hits.set(s.id, []);
        hits.get(s.id).push(p);
      });
    });

    const del = new Set();
    const skip = new Set();
    freshSeeds.forEach((s) => {
      let ps = hits.get(s.id);
      if (!ps || out.tag.has(s.id) || skip.has(s.id)) return;
      if (s.type === 'grammar' || s.type === 'phrase') {
        // Ausnahme Grammatik: berührte Paket-Einträge bleiben stehen, unterdrücken den Genki-Eintrag aber nie
        // (er trägt die ausführliche deutsche Erklärung); nur unberührte werden aufgenommen.
        // Ebenso Ausdrücke: sonst fehlte in einer Gruppe (Wochentage …) ein Eintrag
        ps = ps.filter((p) => App.isRemovable(p, ctx));
        if (!ps.length) return;
      } else if (ps.some((p) => !App.isRemovable(p, ctx))) { skip.add(s.id); return; }
      const packs = [];
      ps.forEach((p) => (Array.isArray(p.packs) && p.packs.length ? p.packs : [p._pack]).forEach((x) => { if (!packs.includes(x)) packs.push(x); }));
      const t = { packs };
      if (ps[0].level !== undefined) t.level = ps[0].level;
      out.tag.set(s.id, t);
      ps.forEach((p) => del.add(p.id));
    });
    out.skip = [...skip];
    out.del = packItems.filter((p) => del.has(p.id)).map((p) => p.id);
    return out;
  };

  // Kanji haben überall dieselbe Kennung (k-<hex>). Stand das Zeichen schon aus WaniKani oder einem JLPT-Paket da, übernimmt
  // der Genki-Eintrag (Lehrbuch vor freien Inhalten) – auch wenn der alte als bearbeitet gilt: das setzten früher schon
  // Strichfolge, Stern und Verknüpfung.
  App.seedTakesKanji = (cur, raw) => !!cur && raw.type === 'kanji' && ((!!cur._wk && !cur._seed) || !!cur._pack);
  // it = alter Eintrag, schon mit den Genki-Daten überschrieben: Paket-Kennung lösen und zurückholen, was der Nutzer selbst
  // geschrieben hat – im Formular bearbeitet (daran zu erkennen, dass es das Feld Merkhilfe anlegt) oder eigene Bedeutung bei WaniKani
  App.keepOwnKanji = (it, cur) => {
    ['_pack', '_packHash', '_packTags', '_packExN', '_edited'].forEach((k) => delete it[k]);
    if (cur._de !== 'own') delete it._de; else if (cur.de) it.de = cur.de;
    if (!cur._edited || !('mnemonic' in cur)) return it;
    it._edited = true;
    ['de', 'on', 'kun', 'words', 'mnemonic', 'tags'].forEach((k) => { if (cur[k] && cur[k].length) it[k] = cur[k]; });
    return it;
  };

  // Genki geht vor (Vokabeln): Steht ein Genki-Wort schon als gelernter Paket-Eintrag oder als eigene Vokabel da, übernimmt
  // der Genki-Eintrag. Ergebnis, ohne die Eingaben zu verändern:
  //   map    – alte ID → Genki-ID (Lernstand + Verweise: App.planSeedCleanup)
  //   force  – alte IDs, die auch als eigene oder bearbeitete aufgehen
  //   patch  – Genki-ID → was der Eintrag vom Nutzer übernimmt (Sätze, Notiz, Fundorte, Stern, Quelle …)
  //   seeds  – Genki-IDs, die damit versorgt sind (App.planSeedAbsorb soll sie nicht mehr überspringen)
  //   revive – davon oder von HOMONYMS früher übersprungene (deleted), die wieder angelegt werden
  // Paket: nur Genki-Einträge, die noch fehlen, und nur berührte Paket-Einträge (unberührte: planSeedAbsorb).
  // Eigene Wörter: gleiche Schreibung und Lesung; mit once alle, sonst nur gegen neue Genki-Einträge – ein zweites Wort,
  // das der Nutzer trotz Warnung im Formular anlegt, bleibt. Von ihm gelöschte Genki-Wörter holt ein eigenes nicht zurück.
  const deWords = (t) => (String(t || '').toLowerCase().match(/[a-zäöüß]{3,}/g) || []).filter((w) => !/^(der|die|das|den|dem|ein|eine|einen|einer|sich|etwas|und|oder|mit|von|vor|für|auf|bei|zum|zur|nach)$/.test(w));
  const shareDe = (a, b) => { const B = new Set(deWords(b)); return deWords(a).some((w) => B.has(w)); };
  const hiraOnly = (it) => !it.kanji && /[ぁ-ゖ]/.test(it.kana || '');
  const uniq = (...lists) => [...new Set(lists.flatMap((l) => (Array.isArray(l) ? l : [])))];
  App.planGenkiFirst = (seeds, items, { deleted, ctx, once }) => {
    const out = { map: {}, force: new Set(), patch: new Map(), seeds: new Set(), revive: [] };
    const have = new Map(items.map((it) => [it.id, it]));
    const vocab = seeds.filter((s) => s && s.type === 'vocab');
    const seedById = new Map(vocab.map((s) => [s.id, s]));
    const sameKey = (a, b) => App.vocabKey(a) === App.vocabKey(b) && hasTilde(a) === hasTilde(b);

    // Paket-Einträge
    const missing = vocab.filter((s) => !have.has(s.id));
    const packs = items.filter((it) => it && it.type === 'vocab' && it._pack);
    if (missing.length && packs.length) {
      const key = (p) => p._pack + '|' + App.jp.toHira(norm(p.kana || ''));
      const count = new Map();
      packs.forEach((p) => count.set(key(p), (count.get(key(p)) || 0) + 1));
      const hits = new Map(); // Genki-ID → Paket-Einträge
      packs.forEach((p) => {
        const m = findMatches(p, missing, p._pack, count.get(key(p)) > 1).find((s) => sameKey(p, s) || (hasTilde(p) === hasTilde(s) && shareDe(p.de, s.de)));
        if (!m) return;
        if (!hits.has(m.id)) hits.set(m.id, []);
        hits.get(m.id).push(p);
      });
      hits.forEach((ps, id) => { if (ps.some((p) => !App.isRemovable(p, ctx))) ps.forEach((p) => { out.map[p.id] = id; if (p._edited) out.force.add(p.id); }); });
      if (once) Object.entries(HOMONYMS).forEach(([p, s]) => { if (have.has(p) && seedById.has(s) && deleted.has(s)) out.revive.push(s); });
    }

    // Eigene Wörter
    const byKey = new Map();
    vocab.forEach((s) => { if (!deleted.has(s.id) && (once || !have.has(s.id))) byKey.set(App.vocabKey(s), (byKey.get(App.vocabKey(s)) || []).concat(s)); });
    if (byKey.size) items.forEach((o) => {
      if (!o || o.type !== 'vocab' || o._seed || o._pack || o._wk || o.imported) return;
      const s = (byKey.get(App.vocabKey(o)) || []).filter((x) => sameKey(o, x) && (!hiraOnly(o) || shareDe(o.de, x.de)));
      if (s.length !== 1) return;
      out.map[o.id] = s[0].id;
      out.force.add(o.id);
    });

    Object.entries(out.map).forEach(([old, id]) => {
      if (!have.has(id) && deleted.has(id) && !out.seeds.has(id)) out.revive.push(id);
      out.seeds.add(id);
      const o = have.get(old), base = Object.assign({}, seedById.get(id), have.get(id), out.patch.get(id));
      out.patch.set(id, Object.assign(out.patch.get(id) || {}, takeOver(o, base, out.force.has(old))));
    });
    // Verknüpfungen auf Einträge, die gerade selbst aufgehen
    out.patch.forEach((p, id) => { if (p.links) p.links = [...new Set(p.links.map((x) => out.map[x] || x))].filter((x) => x !== id); });
    return out;
  };
  // Was der Genki-Eintrag (base) vom alten Eintrag o übernimmt; mine = eigener oder bearbeiteter Eintrag
  function takeOver(o, base, mine) {
    const p = {};
    const plainJp = (x) => String(x || '').replace(/\[[^\]]*\]/g, '').replace(/\s+/g, '');
    if (mine) { // was Genki gar nicht führt (Englisch, Fundort …) oder leer lässt
      Object.keys(o).forEach((k) => {
        const empty = base[k] === undefined || base[k] === null || base[k] === '' || (Array.isArray(base[k]) && !base[k].length);
        if (!k.startsWith('_') && empty && !['source', 'lesson', 'created', 'updated', 'imported'].includes(k) && o[k] !== undefined && o[k] !== '') p[k] = o[k];
      });
    }
    if (o.star) p.star = true;
    if (o.levelManual && !base.levelManual) { p.levelManual = o.levelManual; p.level = o.level; } else if (o._pack && !base.levelManual && o.level !== undefined) p.level = o.level;
    ['marks', 'links', 'contexts', 'packs'].forEach((k) => { if (Array.isArray(o[k]) && o[k].length) p[k] = uniq(base[k], o[k]); });
    // als „gemerkt“ (wild): so überleben die Sätze spätere Genki-Updates (App.keepWildExamples)
    const ex = Array.isArray(base.examples) ? base.examples : [];
    const more = (Array.isArray(o.examples) ? o.examples : []).filter((x) => x && x.jp && (mine || x.wild) && !ex.some((y) => y && plainJp(y.jp) === plainJp(x.jp)));
    if (more.length) p.examples = ex.concat(more.map((x) => ({ ...x, wild: x.wild || true })));
    if (!mine) return p;
    const de = String(o.de || '').trim();
    const known = new Set(deWords(base.de));
    const note = [String(base.notes || '').trim(), String(o.notes || '').trim(), de && deWords(de).some((w) => !known.has(w)) ? 'Bisherige Übersetzung: ' + de : ''];
    const notes = note.filter((x, i) => x && note.indexOf(x) === i).join('\n');
    if (notes) p.notes = notes;
    const tags = (Array.isArray(o.tags) ? o.tags : []).filter((t) => !(o._packTags || []).includes(t) && !(base.tags || []).includes(t));
    if (tags.length) { p._ownTags = uniq(base._ownTags, tags); p.tags = uniq(base.tags, tags); }
    if (!o._pack && (o.source || 'Eigene') !== base.source) p.moreSources = uniq(base.moreSources, o.moreSources, [o.source || 'Eigene']);
    p._kept = true; // trägt Eigenes: gehört auch ohne Lernstand ins Backup
    return p;
  }

  // Seed-Einträge kommen nach einem Teilen-Paket (Genki-Freischaltung nach Duolingo, Wortliste): dasselbe Wort soll
  // nicht doppelt stehen. Gleiche Regel wie beim Import (App.paketLogic.shareSkip: dupes-Treffer „same“). Ergebnis:
  //   map  – ID des importierten Worts → Seed-ID; es geht im Seed-Eintrag auf (Lernstand + Verweise: planSeedCleanup)
  //   tag  – Seed-ID → { packs }: Paket-Kennungen, die das importierte Wort schon trug
  //   skip – Seed-IDs, die nicht angelegt werden, weil der Nutzer das importierte Wort bearbeitet oder markiert hat
  // Eigene Wörter (ohne imported) bleiben unberührt – dort hat schon das Vokabel-Formular gewarnt.
  // Ältere Bearbeitungen kennen _edited noch nicht: dann steht updated deutlich nach imported
  const importTouched = (it) => !!it._edited || !!it.star || (Array.isArray(it.marks) && it.marks.length > 0)
    || (it.updated || 0) - (it.imported || 0) > 60000;
  App.planImportAbsorb = (freshSeeds, existing, dupes) => {
    const out = { map: {}, skip: [], tag: new Map() };
    const imported = existing.filter((it) => it && it.type === 'vocab' && it.imported && !it._seed && !it._pack && !it._wk);
    if (!imported.length) return out;
    const taken = new Set();
    for (const s of freshSeeds) {
      if (!s || s.type !== 'vocab') continue;
      // genau die Import-Regel, als wäre der Seed-Eintrag zuerst da gewesen: ein Wort nur in Kana geht nicht in einem
      // Kanji-Eintrag gleicher Lesung auf (かける / 掛ける)
      const hits = imported.filter((h) => !taken.has(h.id) && dupes([s], h).some((d) => d.kind === 'same'));
      if (!hits.length) continue;
      hits.forEach((h) => taken.add(h.id));
      if (hits.some(importTouched)) { out.skip.push(s.id); continue; }
      const packs = [];
      hits.forEach((h) => {
        out.map[h.id] = s.id;
        (Array.isArray(h.packs) ? h.packs : []).forEach((p) => { if (!packs.includes(p)) packs.push(p); });
      });
      if (packs.length) out.tag.set(s.id, { packs });
    }
    return out;
  };

  // Grammatik: Ein Paket-Punkt (matches), den es schon als Genki-Punkt gibt, geht darin auf – auch mit Lernstand, Stern
  // oder Stunde (Genki II kam dazu, nachdem 〜たら schon über das N4-Paket gelernt wurde). Lernstand und Verweise hängt
  // App.planSeedCleanup um. Ergebnis: map – Paket-ID → verbleibender Eintrag · patch – ID → was dieser übernimmt
  // (Paket-Kennung, leichteres Niveau, Stern, gemerkte Sätze). Vom Nutzer bearbeitete oder markierte bleiben stehen.
  App.planGrammarFold = (items) => {
    const out = { map: {}, patch: new Map() };
    const byId = new Map();
    items.forEach((it) => { if (it && it.type === 'grammar') byId.set(it.id, it); });
    const stays = (it) => it._edited || (Array.isArray(it.marks) && it.marks.length > 0);
    const direct = new Map();
    byId.forEach((it) => {
      if (!it._pack || stays(it) || !Array.isArray(it.matches)) return;
      const to = it.matches.find((id) => id !== it.id && byId.has(id) && byId.get(id)._pack !== it._pack);
      if (to) direct.set(it.id, to);
    });
    direct.forEach((first, id) => {
      let to = first;
      for (let i = 0; i < 5 && direct.has(to); i++) to = direct.get(to); // Kette: N3 → N4 → Genki
      if (to === id || direct.has(to)) return;
      out.map[id] = to;
      const it = byId.get(id), kept = byId.get(to);
      const p = out.patch.get(to) || {};
      const packs = p.packs || (Array.isArray(kept.packs) ? kept.packs : []);
      const more = (Array.isArray(it.packs) && it.packs.length ? it.packs : [it._pack]).filter((x) => !packs.includes(x));
      if (more.length) p.packs = [...packs, ...more];
      if (!kept.levelManual && it.level !== undefined && easier(it.level, p.level || kept.level)) p.level = it.level;
      if (it.star && !kept.star) p.star = true;
      if (App.keepWildExamples) { const ex = App.keepWildExamples(it.examples, p.examples || kept.examples || []); if (ex) p.examples = ex; }
      if (Object.keys(p).length) out.patch.set(to, p);
    });
    return out;
  };
  // Eintrag zu einer Grammatik-ID: sie selbst oder – der JLPT-Punkt ging im Genki-Punkt auf – der passende andere
  App.grammarHome = (id, has) => (has(id) ? id : ((window.GRAMMAR_ALIAS || {})[id] || []).find(has) || id);
  // patch aus planGrammarFold in die zu speichernden Einträge (putItems von planSeedCleanup) einarbeiten
  App.patchPuts = (putItems, patch, itemOf) => {
    const byId = new Map(putItems.map((it) => [it.id, it]));
    patch.forEach((p, id) => { const cur = byId.get(id) || itemOf(id); if (cur) byId.set(id, Object.assign({}, cur, p)); });
    return [...byId.values()];
  };

  // Bereinigung nach dem Zusammenlegen doppelter Seed-Einträge (map: alte ID → verbleibende ID, siehe SEED_MERGED).
  // Liefert, was zu löschen/speichern ist, ohne items oder srs zu verändern. Der Lernstand (Lesen und Schreiben)
  // geht auf den verbleibenden Eintrag über; haben beide einen, gewinnt der weiter fortgeschrittene.
  // Vom Nutzer bearbeitete Einträge bleiben stehen.
  const REF_KEYS = ['grammarIds', 'vocabIds', 'kanjiIds', 'phraseIds', 'newIds', 'links'];
  const TYPE_KEY = { vocab: 'vocabIds', grammar: 'grammarIds', kanji: 'kanjiIds', phrase: 'phraseIds' };
  const TYPED = new Set(Object.values(TYPE_KEY));

  // IDs aller Einträge, auf die irgendein Eintrag verweist (Stunden, Tagebuch, Antworten, Verknüpfungen) oder
  // an denen eine Datei hängt (itemId) – weiter gefasst als App.sessionRefs, für das Löschen ohne Zutun des Nutzers
  App.allRefs = (items, files) => {
    const refs = new Set();
    for (const it of items) for (const k of REF_KEYS) if (Array.isArray(it[k])) it[k].forEach((id) => refs.add(id));
    for (const f of files || []) if (f && f.itemId) refs.add(f.itemId);
    return refs;
  };
  // Paket-Vokabeln, die es im Bestand auch als Ausdruck gibt (Wochentage, Zeitwörter, Farben …): alte ID → ID des
  // Ausdrucks, für App.planSeedCleanup. Betrifft Pakete, die eingespielt wurden, bevor diese Wörter nur noch bei den
  // Ausdrücken standen – planMerge räumt sie erst beim Aktualisieren des Pakets weg, und nur ohne Lernstand.
  // Ein Ausdruck ohne „〜“ geht vor (前 „vorne“ vor 〜前 „vor 3 Uhr“); nur einer mit „〜“ zählt nicht, wenn eine Vokabel
  // von anderswo das Wort führt (目 „Auge“ ist nicht 〜目 „der wievielte“).
  App.packPhraseMap = (items) => {
    const phrases = new Map(); // Schlüssel → Ausdrücke in Bestands-Reihenfolge
    const vocab = new Set();
    const tilde = (it) => /[〜～~]/.test(it.type === 'phrase' ? String(it.jp || '') : String(it.kana || '') + String(it.kanji || ''));
    for (const ex of items) {
      if (!ex) continue;
      if (ex.type === 'vocab' && !ex._pack && !tilde(ex)) vocab.add(App.vocabKey(ex));
      if (ex.type === 'phrase') phraseKeys(ex).forEach((k) => { if (!phrases.has(k)) phrases.set(k, []); phrases.get(k).push(ex); });
    }
    const map = {};
    if (!phrases.size) return map;
    for (const it of items) {
      if (!it || it.type !== 'vocab' || !it._pack || it._edited) continue;
      const key = App.vocabKey(it);
      const hits = (phrases.get(key) || []).filter((ex) => !App.homonyms(it, ex));
      const same = hits.find((ex) => tilde(ex) === tilde(it));
      const to = same || (vocab.has(key) && !tilde(it) ? null : hits[0]);
      if (to) map[it.id] = to.id;
    }
    return map;
  };

  // force (Set alter IDs): geht auch bearbeitet auf – dann wandern Markierungen, eigene Beispielsätze und Notizen mit
  // (das Deutsch des Ziels bleibt; Stern über planPackDupes.star)
  // bare: die Inhalte übernimmt der Aufrufer selbst (App.planGenkiFirst.patch)
  App.planSeedCleanup = (map, items, srs, { force, bare } = {}) => {
    const out = { delItems: [], putItems: [], putSrs: [], delSrs: [] };
    const byId = new Map(items.map((it) => [it.id, it]));
    const gone = new Map();
    for (const [old, kept] of Object.entries(map || {})) {
      const o = byId.get(old);
      if (o && ((force && force.has(old)) || ((o._seed || o._pack || o._wk || o.imported) && !o._edited)) && byId.has(kept)) gone.set(old, kept);
    }
    // Den zweiten Lernstand („w:“) gibt es für Vokabeln und Ausdrücke (aktiv) und Kanji (schreiben).
    // Der eines bleibenden Eintrags wird nie gelöscht: map enthält SEED_MERGED und läuft bei jedem Start.
    const second = (id) => ['vocab', 'phrase', 'kanji'].includes((byId.get(id) || {}).type);
    if (!gone.size) return out;
    // „Kann ich“ geht vor Lernschlange (von Hand gesetzt hat es kaum Wiederholungen), sonst zählen die Wiederholungen
    const RANK = { known: 2, learn: 1, unchecked: 0 };
    const rank = (s) => (App.grammarSrs && (byId.get(s.id) || {}).type === 'grammar' ? RANK[App.grammarSrs.status(s)] : s.check === 'known' ? 1 : 0);
    const ahead = (a, b) => rank(a) - rank(b) || (a.reps || 0) - (b.reps || 0) || (a.ivl || 0) - (b.ivl || 0);
    const moved = new Map(); // Ziel-Schlüssel → schon umgehängter Stand (mehrere Einträge gehen im selben auf)
    for (const [old, kept] of gone) {
      out.delItems.push(old);
      for (const pre of ['', 'w:']) {
        const so = srs.get(pre + old);
        if (!so) continue;
        const sk = moved.get(pre + kept) || srs.get(pre + kept);
        if ((!pre || second(kept)) && (!sk || ahead(so, sk) > 0)) moved.set(pre + kept, { ...so, id: pre + kept });
        out.delSrs.push(pre + old);
      }
    }
    out.putSrs.push(...moved.values());
    for (const it of items) {
      if (gone.has(it.id)) continue;
      let copy = null;
      for (const k of REF_KEYS) {
        if (!Array.isArray(it[k]) || !it[k].some((id) => gone.has(id))) continue;
        copy = copy || { ...it };
        const stay = [];
        it[k].forEach((id) => {
          const to = gone.get(id) || id;
          if (to === it.id) return;
          // geht eine Vokabel in einem Ausdruck auf (Zeitwörter, Farben), wandert der Verweis nach phraseIds
          const home = gone.has(id) && TYPED.has(k) ? TYPE_KEY[(byId.get(to) || {}).type] || k : k;
          if (home === k) { if (!stay.includes(to)) stay.push(to); return; }
          if (!Array.isArray(copy[home]) || copy[home] === it[home]) copy[home] = [...(Array.isArray(it[home]) ? it[home] : [])];
          if (!copy[home].includes(to)) copy[home].push(to);
        });
        copy[k] = stay;
      }
      if (copy) out.putItems.push(copy);
    }
    if (force && !bare) {
      for (const [old, kept] of gone) {
        if (!force.has(old)) continue;
        const o = byId.get(old);
        let c = out.putItems.find((x) => x.id === kept);
        if (!c) { c = { ...byId.get(kept) }; out.putItems.push(c); }
        const marks = [...new Set([...(Array.isArray(c.marks) ? c.marks : []), ...(Array.isArray(o.marks) ? o.marks : [])])];
        if (marks.length) c.marks = marks;
        const ex = Array.isArray(c.examples) ? c.examples : [];
        // als „gemerkt“ (wild): so überleben sie spätere Seed- und Paket-Aktualisierungen des Ziels (App.keepWildExamples)
        const more = (Array.isArray(o.examples) ? o.examples : []).filter((x) => x && x.jp && !ex.some((y) => y && y.jp === x.jp)).map((x) => ({ ...x, wild: true }));
        if (more.length) c.examples = ex.concat(more);
        const note = String(o.notes || '').trim();
        if (note && !String(c.notes || '').includes(note)) c.notes = [String(c.notes || '').trim(), note].filter(Boolean).join('\n');
      }
    }
    return out;
  };
})(window.App);
