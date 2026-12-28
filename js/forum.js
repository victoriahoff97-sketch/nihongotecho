/* Nihongo Techō – Gruppenforum: Gedankenwolke in der oberen Leiste und das Gruppenfenster dahinter */
'use strict';
(function (App) {
  // Der einzige Teil der App, der online geteilt wird (js/forum-db.js). Was nur dieses Gerät betrifft – Gruppencode,
  // Name, was schon gesehen wurde, angefangene Texte – liegt in localStorage, nicht im Backup.
  const { $, $$, esc, icon } = App;
  const F = App.forumLogic;
  const D = App.forumDb;
  const KEY = 'nt-forum';
  const KIND = { rede: '💬 Redebedarf', zeigen: '💡 Zum Zeigen' };
  const OFFLINE = 'Gerade offline – Beiträge kommen, sobald du wieder Internet hast.';
  const NO_GROUP = 'Diesen Gruppencode gibt es nicht. Prüf die Schreibweise.';
  // Beitreten braucht eine echte Antwort vom Server. Ohne Internet wartet Firebase sonst endlos (WLAN ohne Internet
  // meldet navigator.onLine trotzdem „online“) – darum nach ein paar Sekunden aufgeben und das klar sagen.
  const NO_NET = 'Keine Verbindung zum Internet. Prüf das WLAN (oder die mobilen Daten) und tipp dann noch einmal auf den Knopf.';
  const NET_WAIT = 15000;
  const inTime = (p) => Promise.race([p, new Promise((_, rej) => setTimeout(() => rej(Object.assign(new Error('timeout'), { code: 'timeout' })), NET_WAIT))]);
  const JPEG = 'data:image/jpeg;base64,';

  // ---------- Gerätezustand ----------
  const blank = () => ({ code: '', name: '', avatar: '', seen: {}, drafts: {}, fresh: false });
  let st = (() => {
    try { return Object.assign(blank(), JSON.parse(localStorage.getItem(KEY)) || {}); } catch (e) { return blank(); }
  })();
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(st)); } catch (e) { /* privates Fenster: dann eben nur bis zum Schließen */ } };
  const draft = (key) => st.drafts[key] || '';
  const saveDraft = (key, text) => { if (text) st.drafts[key] = text; else delete st.drafts[key]; save(); };

  // ---------- Verbindung ----------
  let posts = [];
  let status = 'idle'; // idle · loading · live · offline
  let unsub = null;
  let ui = null; // offenes Fenster: { md, root, view: 'join'|'list'|'post', id, ... }

  // gen zählt jede Verbindung: Antworten einer schon beendeten (stop während des Ladens) werden verworfen,
  // sonst hingen zwei Listener dran oder ein alter Fehler würfe eine gerade beigetretene Gruppe wieder raus
  let gen = 0;
  // members: je uid die ganze Person (alle Geräte zusammengelegt, F.mergeMembers); rawMembers: die Einträge selbst
  let members = {}; // uid → { name, avatar, streak, key, devices, own }
  let rawMembers = {};
  let unsubM = null;
  // alle Geräte der eigenen Person: eigene Beiträge gelten nicht als „neu“, man erwähnt sich nicht selbst …
  const mineIds = () => F.myUids(members, D.uid());
  let adminUid = null; // Admin (Gründer oder per Admin-Code) – darf wie der Autor „besprochen“ setzen; hier = eigene uid, wenn ich es bin
  const stop = () => { gen++; if (unsub) unsub(); if (unsubM) unsubM(); unsub = unsubM = null; posts = []; postsLive = false; members = {}; rawMembers = {}; adminUid = null; status = 'idle'; };
  // Gullideckel: einmal eigene Beiträge und Satz-des-Tages-Tage nachzählen – sobald Beiträge vom Server und der eigene Mitglied-Eintrag da sind
  let postsLive = false;
  const seedManhole = () => {
    if (!App.manhole || !postsLive || !rawMembers[D.uid()]) return;
    const days = ((rawMembers[D.uid()].streak || {}).days || []).length;
    const me = mineIds(); // alle Geräte der Person
    App.manhole.seedForum(posts.filter((p) => me.includes(p.uid)).length, days);
  };
  const start = () => {
    if (!D.configured() || !st.code || unsub || status === 'loading') return;
    status = 'loading';
    const g = gen;
    const mine = (fn) => (...a) => { if (g === gen) fn(...a); };
    D.load().then(mine(() => {
      unsub = D.watchPosts(st.code, mine(onPosts), mine(onError));
      if (!unsubM) unsubM = D.watchMembers(st.code, mine((m) => {
        rawMembers = m; members = F.mergeMembers(m, App.today()); keepAvatar(); refreshDot(); seedManhole();
        if (F.wroteOn(members[D.uid()], App.today())) App.forumDaily.wroteToday(); // auf einem anderen eigenen Gerät geschrieben
        if (ui && ui.onMembers) ui.onMembers();
        askSamePerson();
      }));
      checkAdmin(mine);
    })).catch(mine(onError));
  };
  // Admin: Gründer der Gruppe oder per Admin-Code eingetragen. Der Code liegt auf dem Gerät (st.adminKey) – nach einem
  // stillen Neu-Beitritt (neue uid) trägt sich das Gerät damit leise wieder ein.
  const checkAdmin = (mine) => {
    const done = mine((a) => { adminUid = a; if (ui && ui.onMembers) ui.onMembers(); });
    Promise.all([D.groupAdmin(st.code).catch(() => null), D.isAdmin(st.code)]).then(async ([founder, coded]) => {
      if (founder === D.uid() || coded) return done(D.uid());
      if (st.adminKey) { try { await D.claimAdmin(st.code, st.adminKey); return done(D.uid()); } catch (e) { /* Code passt nicht mehr */ } }
      done(founder);
    });
  };
  const isAdminHere = () => !!D.uid() && adminUid === D.uid();
  const enterAdmin = async () => {
    if (isAdminHere()) {
      App.toast('Du bist auf diesem Gerät Admin ✓ – du kannst alle Themen auf „besprochen“ setzen.');
      return;
    }
    const r = await App.ask('Admin-Code', [{ label: 'Admin-Code', value: '' }]);
    if (!r || !String(r[0]).trim()) return;
    const key = String(r[0]).trim();
    try {
      await D.claimAdmin(st.code, key);
      st.adminKey = key; save();
      adminUid = D.uid();
      if (ui && ui.onMembers) ui.onMembers();
      App.toast('Admin ✓ – du kannst jetzt alle Themen auf „besprochen“ setzen.');
    } catch (e) {
      App.toast(e && e.code === 'permission-denied' ? 'Der Code stimmt nicht.' : OFFLINE);
    }
  };
  // eigenen Avatar auch auf dem Gerät merken: geht die Anmeldung verloren, nimmt das Wiederbeitreten ihn mit
  // … und die Person (st.person): nach verlorener Anmeldung tritt das Gerät als dieselbe Person wieder bei
  const keepAvatar = () => {
    const me = members[D.uid()];
    if (!me) return;
    if (me.avatar && me.avatar !== st.avatar) { st.avatar = me.avatar; save(); }
    if (me.key && me.key !== st.person) { st.person = me.key; save(); }
  };
  // Firebase kann die anonyme Anmeldung vergessen (Browserdaten aufgeräumt …): mit neuer ID ist das Gerät dann kein
  // Mitglied mehr. Code und Name liegen noch hier – also einmal still wieder beitreten, statt die Gruppe zu vergessen.
  let rejoining = false;
  const rejoin = () => {
    rejoining = true;
    status = 'loading';
    const g = ++gen;
    // die alte uid (st.person) bleibt die Person – so gehen Flamme und Avatar nicht verloren
    D.load().then(() => D.joinGroup(st.code, st.name, st.avatar, st.person && st.person !== D.uid() ? st.person : null)).then(() => {
      if (g !== gen) return;
      stop();
      start();
    }).catch((e) => {
      if (g !== gen) return;
      if (e && e.code === 'no-group') return forget();
      rejoining = false;
      status = 'offline';
      refreshDot();
      if (ui) ui.onPosts();
    });
  };
  const forget = () => { rejoining = false; stop(); st = Object.assign(blank(), { name: st.name, drafts: st.drafts }); save(); refreshDot(); if (ui) showJoin(); };
  const onPosts = (list, meta = {}) => {
    posts = list;
    if (!meta.fromCache) { rejoining = false; postsLive = true; seedManhole(); }
    // offline gestartet: noch nie Antwort vom Server – nicht „Noch keine Gedanken“ zeigen
    status = meta.fromCache && !list.length ? 'offline' : 'live';
    // gerade beigetreten: was schon da war, gilt als gesehen
    if (st.fresh && status === 'live') { st.seen = Object.assign(Object.fromEntries(list.map((p) => [p.id, F.seenAt(p, Date.now())])), st.seen); st.fresh = false; save(); }
    refreshDot();
    if (ui) ui.onPosts();
  };
  const onError = (e) => {
    unsub = null;
    // kein Mitglied mehr: erst still wieder beitreten; klappt auch das nicht (Gruppe weg), zurück zum Beitreten
    if (e && e.code === 'permission-denied') { if (!rejoining && st.code && !F.checkName(st.name)) rejoin(); else forget(); return; }
    status = 'offline';
    refreshDot();
    if (ui) ui.onPosts();
  };

  const refreshDot = () => {
    // Punkt oben in der Kopfzeile und „neu“ auf der Handy-Startseite
    const on = status === 'live' && F.hasNew(posts, st.seen, mineIds());
    $$('.forum-dot').forEach((dot) => { dot.hidden = !on; });
  };
  const markSeen = (id) => { st.seen = F.markSeen(st.seen, id, F.seenAt(posts.find((p) => p.id === id), Date.now())); save(); refreshDot(); };

  // ---------- Bilder ----------
  // Längste Seite 1280 / 1024 / 800 px, JPEG-Qualität schrittweise runter, bis es in einen Beitrag passt
  const shrinkImage = async (file) => {
    const bmp = await createImageBitmap(file);
    const cv = document.createElement('canvas');
    for (const max of F.SIZES) {
      const { w, h } = F.fitSize(bmp.width, bmp.height, max);
      cv.width = w; cv.height = h;
      const cx = cv.getContext('2d');
      cx.fillStyle = '#fff'; cx.fillRect(0, 0, w, h); // durchsichtige PNGs nicht schwarz
      cx.drawImage(bmp, 0, 0, w, h);
      for (const q of F.QUALITIES) {
        const url = cv.toDataURL('image/jpeg', q);
        if (url.length <= F.MAX_IMAGE) return url;
      }
    }
    throw new Error('too-big');
  };
  const imgHtml = (src, cls) => (typeof src === 'string' && src.startsWith(JPEG) ? `<img class="${cls}" src="${esc(src)}" alt="Bild">` : '');
  const showBig = (src) => App.modal({ title: 'Bild', body: imgHtml(src, 'forum-big'), foot: false, wide: true, cls: 'forum-img-modal' });

  // ---------- Verknüpfte Einträge ----------
  const kanjiCopy = (it) => (it.type === 'kanji'
    ? { on: [].concat(it.on || []).join('、'), kun: [].concat(it.kun || []).map(App.kanjiLogic.kunText).join('、') } : undefined);
  const toRef = (it) => F.makeRef(it, { label: App.itemPlain(it), sub: App.itemSub(it), kanji: kanjiCopy(it) });
  // Eintrag, der gerade unter dem Fenster offen ist (z. B. #/grammatik/g-n5-wa) – für „Diesen Eintrag anhängen“
  // Lernrunden ohne eigene Adresse (Karteikarten, Kanji schreiben) melden ihre aktuelle Karte über App.screenItem
  const pageItem = () => { const it = App.pageItem(); return it && F.REF_TYPES.includes(it.type) ? it : null; };
  const byWord = (w) => { for (const it of App.store.items.values()) if (it.type === 'vocab' && (it.kanji === w || it.kana === w)) return it; return null; };
  // label ist auf 60 Zeichen gekürzt – lange Sätze nur am Anfang vergleichen
  const byPhrase = (s) => App.itemsOf('phrase').find((p) => App.jp.plain(p.jp || '').slice(0, 60) === s) || null;
  const resolve = (ref) => F.resolveRef(ref, { byId: App.item, byWord, byChar: App.kanjiByChar, byPhrase });
  // Kanji stehen rechts neben dem Text (withKanji), alles andere darunter; i bleibt der Platz in refs
  // mine: eigener Beitrag – dann lässt sich am Beispielsatz (Zahnrad) ein anderer eigener Satz wählen
  const otherExamples = (r) => { const it = r.type === 'vocab' && App.item(r.id); return it ? (it.examples || []).filter((x) => x && x.jp) : []; };
  // Satz aus „Sätze erkennen“: groß mit Furigana, darunter Deutsch und Quelle
  // Quelle des Satzes: mit Adresse ein Link zum Artikel (ohne Namen steht die Seite da, z. B. „nhk.or.jp“)
  const host = (url) => { try { return new URL(url).hostname.replace(/^www\d*\./, ''); } catch (e) { return ''; } };
  const srcHtml = (s) => {
    if (!s.url) return s.src ? `<span class="forum-satz-src">${esc(s.src)}</span>` : '';
    return `<span class="forum-satz-src"><a href="${esc(s.url)}" target="_blank" rel="noopener">${icon('link')} ${esc(s.src || host(s.url) || 'Artikel')} ↗</a></span>`;
  };
  const satzHtml = (r) => {
    const s = r.satz;
    return `<div class="forum-satz ${App.SECTIONS.vocab.cls}"><span lang="ja" class="forum-satz-jp">${App.jp.ruby(s.jp)}</span>${s.de ? `<span class="muted">${esc(s.de)}</span>` : ''}${srcHtml(s)}</div>`;
  };
  const refsHtml = (refs, owner, mine) => {
    const all = F.cleanRefs(refs);
    const satz = all.find((r) => r.type === 'satz');
    const list = all.map((r, i) => [r, i]).filter(([r]) => r.type !== 'kanji' && r.type !== 'satz');
    if (!list.length) return satz ? satzHtml(satz) : '';
    return `${satz ? satzHtml(satz) : ''}<div class="forum-refs">${list.map(([r, i]) => {
      const sec = App.SECTIONS[r.type];
      const take = resolve(r).kind === 'take';
      // Vokabeln bringen ihre Kopie mit (Wort, Lesung, Deutsch, oberster Beispielsatz) – so sehen alle sie, auch ohne Paket
      const v = r.vocab;
      const reading = v && v.kana && v.kana !== r.label ? `<span class="forum-ref-kana" lang="ja">${esc(v.kana)}</span>` : '';
      const ex = v && v.examples && v.examples[0] && v.examples[0].jp ? v.examples[0] : null;
      const exHtml = ex ? `<span class="forum-ref-ex"><span lang="ja">${App.jp.ruby(ex.jp)}</span>${ex.de ? `<span class="muted">${esc(ex.de)}</span>` : ''}</span>` : '';
      // Ausdrücke bringen ihren Satz mit Furigana mit
      const ph = r.phrase && r.phrase.jp ? r.phrase : null;
      const main = ph ? App.jp.ruby(ph.jp) : esc(r.label);
      const takeLbl = r.type === 'phrase' ? 'Als Ausdruck übernehmen' : 'Als Vokabel übernehmen';
      return `<span class="forum-ref ${sec.cls}"><button type="button" class="forum-ref-open ${exHtml ? 'has-ex' : ''}" data-ref="${esc(owner)}:${i}" title="${take ? 'Hast du noch nicht – danach suchen' : 'Öffnen'}">
          <span class="badge sec">${sec.label}</span><b lang="ja">${main}</b>${reading}${r.sub ? `<span class="muted">${esc(r.sub)}</span>` : ''}${exHtml}</button>
          ${mine && exHtml && otherExamples(r).length > 1 ? `<button type="button" class="icon-btn forum-exset" data-exset="${esc(owner)}:${i}" title="Anderen Beispielsatz wählen" aria-label="Anderen Beispielsatz wählen">${icon('settings')}</button>` : ''}
          ${take ? `<button type="button" class="btn btn-sm" data-take="${esc(owner)}:${i}">${icon('plus')} ${takeLbl}</button>` : ''}
          ${!take && !mine && F.sentenceForMine(r, satz, mineFor(r), App.jp.plain) ? `<button type="button" class="btn btn-sm" data-addex="${esc(owner)}:${i}" title="Den Satz als weiteren Beispielsatz bei deiner Vokabel speichern">${icon('plus')} Satz zu meiner Vokabel</button>` : ''}</span>`;
    }).join('')}</div>`;
  };
  // Zahnrad: einen der eigenen Beispielsätze wählen → Promise mit dem Satz (oder null)
  const pickExample = (r) => new Promise((done) => {
    const list = otherExamples(r);
    const curJp = r.vocab && r.vocab.examples && r.vocab.examples[0] ? r.vocab.examples[0].jp : '';
    let chosen = null;
    const md = App.modal({
      title: `Beispielsatz zu <span lang="ja">${esc(r.label)}</span>`, foot: false, cls: 'forum-modal',
      body: `<p class="muted small">Welcher deiner Sätze soll im Beitrag stehen?</p><div class="forum-exlist">${list.map((x, k) => `<button type="button" class="forum-expick ${x.jp === curJp ? 'on' : ''}" data-k="${k}"><span lang="ja">${App.jp.ruby(x.jp)}</span>${x.de ? `<span class="muted">${esc(x.de)}</span>` : ''}</button>`).join('')}</div>`,
      onClose: () => done(chosen),
    });
    md.body.onclick = (e) => { const b = e.target.closest('[data-k]'); if (b) { chosen = list[Number(b.dataset.k)]; md.close(); } };
  });
  // „Satz anhängen“: einen der erkannten Sätze wählen (bei nur einem schon gewählt) und die Vokabeln dazu antippen
  // room = wie viele Vokabeln noch neben den Satz passen → Promise mit { satz, vocab } (oder null)
  const pickSentence = (room) => new Promise((done) => {
    const list = App.sentencesOpen();
    let k = 0, picked = new Set(), result = null;
    const md = App.modal({ title: 'Satz anhängen', foot: false, cls: 'forum-modal', onClose: () => done(result) });
    const draw = () => {
      const s = list[k];
      md.body.innerHTML = `${list.length > 1 ? `<p class="muted small">Welcher Satz?</p><div class="forum-exlist">${list.map((x, i) => `<button type="button" class="forum-expick ${i === k ? 'on' : ''}" data-k="${i}"><span lang="ja">${App.jp.ruby(x.jp)}</span>${x.de ? `<span class="muted">${esc(x.de)}</span>` : ''}</button>`).join('')}</div>`
          : `<div class="forum-satz ${App.SECTIONS.vocab.cls}"><span lang="ja" class="forum-satz-jp">${App.jp.ruby(s.jp)}</span>${s.de ? `<span class="muted">${esc(s.de)}</span>` : ''}${srcHtml(s)}</div>`}
        <p class="muted small" style="margin-top:14px">${s.vocab.length ? `Welche Vokabeln sollen dazu? <span>(höchstens ${room})</span>` : 'In diesem Satz steckt keine deiner Vokabeln – der Satz kommt allein.'}</p>
        <div class="chips ${App.SECTIONS.vocab.cls}">${s.vocab.map((v) => `<button type="button" class="chip ${picked.has(v.id) ? 'on' : ''}" data-v="${esc(v.id)}"><span lang="ja">${esc(v.kanji || v.kana)}</span><span class="small" style="opacity:.8">${esc(App.meaning(v).text.slice(0, 30))}</span></button>`).join('')}</div>
        <div class="row" style="justify-content:flex-end;margin-top:14px"><button type="button" class="btn btn-primary" data-ok>Anhängen</button></div>`;
    };
    draw();
    md.body.onclick = (e) => {
      const b = e.target.closest('[data-k]');
      if (b) { k = Number(b.dataset.k); picked = new Set(); draw(); return; }
      const v = e.target.closest('[data-v]');
      if (v) {
        const id = v.dataset.v;
        if (picked.has(id)) picked.delete(id);
        else if (picked.size >= room) { App.toast(`Höchstens ${F.MAX_REFS} Verknüpfungen pro Beitrag – Satz und ${room} ${room === 1 ? 'Vokabel' : 'Vokabeln'}`); return; }
        else picked.add(id);
        draw(); return;
      }
      if (e.target.closest('[data-ok]')) {
        const s = list[k];
        // Vokabeln ohne eigenen Beispielsatz – der geteilte Satz ist das Beispiel
        const vocab = s.vocab.filter((x) => picked.has(x.id)).map((it) => { const r = toRef(it); if (r.vocab) r.vocab.examples = []; return r; });
        result = { satz: F.makeSentenceRef(s), vocab };
        md.close();
      }
    };
  });
  const kanjiHtml = (refs, owner) => {
    const list = F.cleanRefs(refs).map((r, i) => [r, i]).filter(([r]) => r.type === 'kanji');
    if (!list.length) return '';
    return `<aside class="forum-kanji">${list.map(([r, i]) => {
      const k = r.kanji || {};
      const take = resolve(r).kind === 'take';
      const read = [k.on, k.kun].filter(Boolean).join(' · ');
      return `<div class="forum-kj ${App.SECTIONS.kanji.cls}"><button type="button" class="forum-kj-open" data-ref="${esc(owner)}:${i}" title="${take ? 'Hast du noch nicht' : 'Öffnen'}">
          <b lang="ja">${esc(k.char || r.label)}</b><span>${esc(k.de || r.sub)}</span>${read ? `<span class="forum-kj-read" lang="ja">${esc(read)}</span>` : ''}</button>
          ${take ? `<button type="button" class="btn btn-sm" data-take="${esc(owner)}:${i}">${icon('plus')} Als Kanji übernehmen</button>` : ''}</div>`;
    }).join('')}</aside>`;
  };
  const withKanji = (main, refs, owner) => {
    const k = kanjiHtml(refs, owner);
    return k ? `<div class="forum-split"><div class="forum-split-main">${main}</div>${k}</div>` : main;
  };
  // Verweis antippen: öffnen (Fenster zu), eigene Vokabel öffnen oder danach suchen
  const openRef = (ref) => {
    const r = resolve(ref);
    const to = r.kind === 'open' ? App.link(App.item(r.id)) : '#/suche?' + new URLSearchParams({ q: ref.label });
    if (ui) ui.md.close();
    App.go(to);
  };
  // Wort hab ich schon, den Satz noch nicht: fremden Satz als weiteren Beispielsatz an die eigene Vokabel hängen
  const mineFor = (r) => { const x = resolve(r); return x.kind === 'open' ? App.item(x.id) : null; };
  const addExample = async (ref, satzRef, from) => {
    const mine = ref && mineFor(ref);
    const s = mine && F.sentenceForMine(ref, satzRef, mine, App.jp.plain);
    if (!s) return false;
    mine.examples = (mine.examples || []).concat([{ jp: s.jp, de: s.de, src: from ? `Forum · ${from}` : 'Forum' }]);
    await App.saveItem(mine, { silent: true });
    App.toast(`Satz bei „${App.itemPlain(mine)}“ gespeichert`);
    return true;
  };
  const takeRef = (ref, after) => {
    if (ref.type === 'kanji') {
      // Lesungen, Strichzahl und Wörter füllt das Kanji-Formular selbst aus dem Kanji-Index
      const k = ref.kanji || {};
      App.editItem({
        type: 'kanji', title: 'Kanji übernehmen', single: true,
        defaults: { char: k.char || ref.label, de: k.de || ref.sub, source: 'Eigene', tags: [] },
        onSaved: () => { App.toast(`„${k.char || ref.label}“ ist jetzt in deinen Kanji`); if (after) after(); },
      });
      return;
    }
    if (ref.type === 'phrase') {
      // alte Verweise ohne Kopie: Satz aus label, Deutsch aus sub; die Gruppe legt das Formular notfalls neu an
      const p = ref.phrase || {};
      App.editItem({
        type: 'phrase', title: 'Ausdruck übernehmen', single: true,
        defaults: { jp: p.jp || ref.label, de: p.de || ref.sub, note: p.note || '', group: p.group || '', source: 'Eigene', tags: [] },
        onSaved: () => { App.toast('Der Ausdruck ist jetzt in deinen Ausdrücken'); if (after) after(); },
      });
      return;
    }
    const v = ref.vocab || {};
    App.editItem({
      type: 'vocab', title: 'Vokabel übernehmen',
      defaults: { kana: v.kana, kanji: v.kanji, de: v.de, pos: v.pos, examples: v.examples || [], source: 'Eigene', tags: [] },
      onSaved: () => { App.toast(`„${ref.label}“ ist jetzt in deinen Vokabeln`); if (after) after(); },
    });
  };

  // Diktieren (js/dictate.js): ein Mikro-Knopf je Sprache – die Spracherkennung muss die Sprache vorher kennen
  const DLANGS = [['de-DE', 'Deutsch'], ['ja-JP', '日本語']];

  // ---------- Eingabefeld (neuer Gedanke, Antwort, Bearbeiten) ----------
  // key = Entwurf auf diesem Gerät ('new' bzw. 'r:<postId>'); beim Bearbeiten kein Entwurf
  // closed: erst nur eine Zeile, klappt beim Hineintippen auf (und nach dem Teilen wieder zu)
  // Textmarker: Farben, Vorschläge fürs Label, kleine Emoji-Auswahl
  const MARK_NAMES = { y: 'Gelb', p: 'Rosa', b: 'Blau', g: 'Grün' };
  const LABELS = ['Partikel', 'Verb', 'Nomen', 'Adjektiv', 'Zeit', 'Ort', 'Objekt', 'Subjekt'];
  const EMOJI = ['😊', '😂', '🥹', '😅', '🤔', '😮', '😭', '😍', '🥰', '😎', '🙈', '🙏', '👍', '👏', '💪', '🎉',
    '✨', '❤️', '💡', '❓', '❗', '🌸', '🍵', '🍙', '📚', '✏️', '🎌', '🗾'];
  const composer = ({ key, kinds, closed, label, placeholder, init = {}, onSubmit, onCancel }) => {
    const el = document.createElement('div');
    el.className = 'forum-compose';
    // oben die Werkzeuge (Art, Bild, Eintrag, @, Diktieren), dann der Text, unten nur Abbrechen/Teilen
    el.innerHTML = `<div class="forum-row forum-tools">
        ${kinds ? `<div class="forum-kinds">${Object.keys(KIND).map((k) => `<button type="button" class="chip" data-kind="${k}">${KIND[k]}</button>`).join('')}</div>` : ''}
        <label class="btn btn-sm forum-pick">${icon('imagePlus')}<span>Bild</span><input type="file" accept="image/*" multiple hidden></label>
        ${navigator.clipboard && navigator.clipboard.read ? `<button type="button" class="btn btn-sm" data-clip title="Screenshot oder Bild aus der Zwischenablage einfügen (am PC auch Strg+V)">${icon('copy')}<span>Einfügen</span></button>` : ''}
        <button type="button" class="btn btn-sm" data-link>${icon('link')}<span>Eintrag</span></button>
        <button type="button" class="btn btn-sm forum-atbtn" data-at title="Jemanden aus der Gruppe erwähnen">@</button>
        <button type="button" class="btn btn-sm forum-emobtn" data-emo title="Emoji einfügen" aria-label="Emoji einfügen">😊</button>
        ${App.dictate.supported() ? DLANGS.map(([l, t]) => `<button type="button" class="btn btn-sm mic" data-mic="${l}" title="Auf ${l === 'ja-JP' ? 'Japanisch' : 'Deutsch'} sprechen – der Text erscheint im Feld. Bleibt an, bis du auf „Fertig“ tippst.">${icon('mic')}<span class="mic-label" lang="${l.slice(0, 2)}">${t}</span></button>`).join('') : ''}
      </div>
      <div class="forum-ta-wrap">
        <div class="forum-mkbar" hidden>
          ${F.MARK_COLORS.map((c) => `<button type="button" class="forum-mkdot mk-${c}" data-mkc="${c}" title="${MARK_NAMES[c]} markieren" aria-label="${MARK_NAMES[c]} markieren"></button>`).join('')}
          <span class="forum-mksep"></span>
          <button type="button" class="btn btn-sm" data-mklab title="Kurzes Label dranhängen, z. B. „Partikel“">${icon('tag')}<span>Label</span></button>
          <button type="button" class="icon-btn" data-mkx title="Markierung entfernen" aria-label="Markierung entfernen">${icon('eraser')}</button>
          <div class="forum-mklab" hidden>
            <input class="input" maxlength="${F.MAX_LABEL}" placeholder="z. B. Partikel">
            <button type="button" class="btn btn-sm btn-primary" data-mkok>OK</button>
            <div class="chips">${LABELS.map((l) => `<button type="button" class="chip" data-mksug="${l}">${l}</button>`).join('')}</div>
          </div>
        </div>
        <textarea class="input" maxlength="${F.MAX_TEXT}" placeholder="${esc(placeholder)}"></textarea>
      </div>
      <div class="forum-mkprev" hidden></div>
      <div class="forum-at-pop" hidden></div>
      <div class="forum-emo-pop" hidden>${EMOJI.map((x) => `<button type="button" class="forum-emo" data-emoji="${x}">${x}</button>`).join('')}</div>
      <div class="forum-img-prev" hidden></div>
      <div class="forum-chosen"></div>
      <div class="forum-row forum-send-row">
        <span class="grow"></span>
        ${onCancel ? '<button type="button" class="btn btn-sm" data-cancel>Abbrechen</button>' : ''}
        <button type="button" class="btn btn-sm btn-primary" data-send>${esc(label)}</button>
      </div>
      <div class="forum-err" hidden></div>`;
    const ta = el.querySelector('textarea');
    const prev = el.querySelector('.forum-img-prev');
    const err = el.querySelector('.forum-err');
    let kind = init.kind || 'rede';
    let images = (init.images || []).slice(0, F.MAX_IMAGES);
    let busy = false;
    // init.text (z. B. aus „Im Forum teilen“) kommt unter einen schon vorhandenen Entwurf, damit der nicht verloren geht
    const old = key ? draft(key) : '';
    ta.value = init.text ? (old ? old + '\n\n' + init.text : init.text) : old;
    const setClosed = (on) => el.classList.toggle('is-closed', !!closed && on);
    setClosed(!ta.value);
    ['focus', 'pointerdown', 'input'].forEach((ev) => ta.addEventListener(ev, () => setClosed(false)));
    const setErr = (msg) => { err.textContent = msg; err.hidden = !msg; };
    const setKind = (k) => { kind = k; $$('[data-kind]', el).forEach((b) => b.classList.toggle('on', b.dataset.kind === k)); };
    // Vorschau: alle angehängten Bilder nebeneinander, jedes mit eigenem ✕
    const setImages = (list) => {
      images = list.slice(0, F.MAX_IMAGES);
      prev.hidden = !images.length;
      prev.innerHTML = images.map((src, i) => `<span class="forum-thumb-wrap">${imgHtml(src, 'forum-thumb')}<button type="button" class="icon-btn" data-noimg="${i}" title="Bild entfernen" aria-label="Bild entfernen">${icon('close')}</button></span>`).join('');
      el.classList.toggle('imgs-full', images.length >= F.MAX_IMAGES);
    };
    // Verknüpfte Einträge: gewählte als Kärtchen mit ✕, dazu der gerade offene Eintrag als Vorschlag
    let refs = F.cleanRefs(init.refs);
    const chosen = el.querySelector('.forum-chosen');
    const drawRefs = () => {
      const here = pageItem();
      const offer = here && !refs.some((r) => r.id === here.id) && refs.length < F.MAX_REFS ? here : null;
      const open = !refs.some((r) => r.type === 'satz') && refs.length < F.MAX_REFS ? App.sentencesOpen() : [];
      chosen.innerHTML = refs.map((r, i) => `<span class="chip on ${App.SECTIONS[r.type === 'satz' ? 'vocab' : r.type].cls}"><span lang="ja">${r.type === 'satz' ? '例文 ' : ''}${esc(r.label)}</span>
          <button type="button" class="forum-unref" data-unref="${i}" title="Verknüpfung entfernen" aria-label="Verknüpfung entfernen">✕</button></span>`).join('')
        + (offer ? `<button type="button" class="chip forum-offer" data-here>${icon('plus')} ${App.screenItem && App.screenItem() ? 'Diese Karte' : 'Diesen Eintrag'} anhängen: <b lang="ja">${esc(App.itemPlain(offer))}</b></button>` : '')
        + satzOffer(open);
      chosen.hidden = !chosen.innerHTML;
    };
    // aus „Sätze zuordnen“ geöffnet: der Satz steht gleich als Vorschlag da (bei mehreren: wie viele), mit Link zum Artikel
    const satzOffer = (open) => {
      if (!open.length) return '';
      const s = open[0];
      const head = open.length === 1 ? 'Diesen Satz anhängen' : `Einen der ${open.length} Sätze anhängen`;
      return `<button type="button" class="forum-satz forum-satz-offer ${App.SECTIONS.vocab.cls}" data-satz><span class="forum-satz-offer-head">${icon('plus')} ${head}</span>`
        + (open.length === 1 ? `<span lang="ja" class="forum-satz-jp">${App.jp.ruby(s.jp)}</span>${s.de ? `<span class="muted">${esc(s.de)}</span>` : ''}` : '')
        + (s.url ? `<span class="forum-satz-src">${icon('link')} ${esc(s.src || host(s.url))} – der Artikel wird verlinkt</span>` : s.src ? `<span class="forum-satz-src">${esc(s.src)}</span>` : '')
        + '</button>';
    };
    const pick = async () => {
      const ids = await App.pickItems({ title: 'Einträge verknüpfen', types: F.REF_TYPES, selected: refs.map((r) => r.id) });
      if (!ids) return;
      // Verweise auf Einträge, die es auf diesem Gerät nicht gibt (beim Bearbeiten), bleiben stehen
      const kept = refs.filter((r) => !App.item(r.id));
      const next = kept.concat(ids.map(App.item).filter(Boolean).map(toRef));
      if (next.length > F.MAX_REFS) App.toast(`Höchstens ${F.MAX_REFS} Einträge pro Beitrag`);
      refs = next.slice(0, F.MAX_REFS);
      drawRefs();
    };
    // @ getippt oder @-Knopf: die anderen Mitglieder zur Auswahl; gewählt wird „@Name “ an der Schreibstelle eingefügt
    const atPop = el.querySelector('.forum-at-pop');
    let atTyped = false;
    const showAt = (typed) => {
      atTyped = typed;
      const others = F.otherPeople(members, D.uid());
      atPop.innerHTML = others.length
        ? others.map((m) => `<button type="button" class="chip" data-atname="${esc(m.name)}">${avatarHtml(F.parseAvatar(m.avatar), m.name)}${esc(m.name)}</button>`).join('')
        : '<span class="muted small">Noch niemand sonst in der Gruppe.</span>';
      atPop.hidden = false;
    };
    const putAt = (name) => {
      const at = ta.selectionStart ?? ta.value.length;
      const add = (atTyped ? '' : '@') + name + ' ';
      ta.value = ta.value.slice(0, at) + add + ta.value.slice(ta.selectionEnd ?? at);
      atPop.hidden = true;
      ta.focus();
      ta.selectionStart = ta.selectionEnd = at + add.length;
      setErr('');
      keep();
    };
    if (kinds) setKind(kind);
    setImages(images);
    drawRefs();
    const keep = key ? App.debounce(() => saveDraft(key, ta.value), 400) : () => {};
    // gerade „@“ getippt (am Anfang oder nach Leerzeichen, nicht in einer Mail-Adresse) → Vorschläge; Leerzeichen schließt sie
    ta.addEventListener('input', () => {
      setErr(''); keep();
      const at = ta.selectionStart, before = ta.value.slice(Math.max(0, at - 2), at);
      if (/(^|\s)@$/.test(before)) showAt(true); else if (!atPop.hidden && /\s$/.test(before)) atPop.hidden = true;
    });
    ta.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !atPop.hidden) { e.stopPropagation(); atPop.hidden = true; } });
    ta.addEventListener('change', keep); // Diktiertes kommt als change

    // Textmarker: Text auswählen → Leiste über dem Feld (Farben, Label, Radierer); darunter die Vorschau
    const bar = el.querySelector('.forum-mkbar');
    const labBox = el.querySelector('.forum-mklab');
    const labIn = labBox.querySelector('input');
    const mkPrev = el.querySelector('.forum-mkprev');
    let sel = { s: 0, e: 0 };
    const drawPrev = () => {
      const on = F.parseMarks(ta.value).length > 0;
      mkPrev.hidden = !on;
      mkPrev.innerHTML = on ? `<span class="muted small">So sieht es aus:</span><div class="forum-text">${textHtml(ta.value)}</div>` : '';
    };
    const inMark = (s, e) => F.parseMarks(ta.value).find((m) => s >= m.i && e <= m.end && (s > m.i || e < m.end || s !== e));
    const showBar = () => {
      if (!el.isConnected && el.dataset.mkOn) { document.removeEventListener('selectionchange', showBar); return; }
      el.dataset.mkOn = '1';
      if (document.activeElement !== ta) return;
      sel = { s: ta.selectionStart, e: ta.selectionEnd };
      const on = sel.s !== sel.e || !!inMark(sel.s, sel.e);
      bar.hidden = !on;
      if (!on) labBox.hidden = true;
    };
    ['select', 'keyup', 'pointerup', 'input'].forEach((ev) => ta.addEventListener(ev, showBar));
    document.addEventListener('selectionchange', showBar);
    el.addEventListener('focusout', () => setTimeout(() => { if (!el.contains(document.activeElement)) { bar.hidden = true; labBox.hidden = true; } }, 0));
    // Knöpfe nehmen dem Feld den Fokus nicht weg – sonst wäre die Auswahl auf dem Tablet weg
    bar.addEventListener('pointerdown', (e) => { if (!e.target.closest('input')) e.preventDefault(); });
    const putMark = (r) => {
      if (!r) { App.toast('Markier ein Stück Text in einer Zeile (ohne [ ] |).'); return; }
      ta.value = r.text;
      ta.focus();
      ta.setSelectionRange(r.start, r.end);
      sel = { s: r.start, e: r.end };
      labBox.hidden = true;
      setErr(''); keep(); drawPrev(); showBar();
    };
    const openLabel = () => {
      const m = inMark(sel.s, sel.e);
      labIn.value = m ? m.label : '';
      labBox.hidden = false;
      labIn.focus();
    };
    const takeLabel = (v) => putMark(F.applyMark(ta.value, sel.s, sel.e, { label: v }));
    labIn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); takeLabel(labIn.value); }
      if (e.key === 'Escape') { e.stopPropagation(); labBox.hidden = true; ta.focus(); }
    });
    ta.addEventListener('input', drawPrev);
    drawPrev();
    // Emoji an der Schreibstelle einfügen
    const emoPop = el.querySelector('.forum-emo-pop');
    const putEmoji = (x) => {
      const at = ta.selectionStart ?? ta.value.length;
      ta.value = ta.value.slice(0, at) + x + ta.value.slice(ta.selectionEnd ?? at);
      ta.focus();
      ta.selectionStart = ta.selectionEnd = at + x.length;
      setErr(''); setClosed(false); keep();
    };

    el.addEventListener('click', (e) => {
      const k = e.target.closest('[data-kind]');
      if (k) setKind(k.dataset.kind);
      const noimg = e.target.closest('[data-noimg]');
      if (noimg) setImages(images.filter((_, i) => i !== Number(noimg.dataset.noimg)));
      if (e.target.closest('[data-cancel]')) { App.dictate.stopFor(ta, { now: true }); onCancel(); }
      if (e.target.closest('[data-link]')) pick();
      if (e.target.closest('[data-at]')) { if (atPop.hidden) showAt(false); else atPop.hidden = true; }
      const an = e.target.closest('[data-atname]');
      if (an) putAt(an.dataset.atname);
      if (e.target.closest('[data-emo]')) emoPop.hidden = !emoPop.hidden;
      const em = e.target.closest('[data-emoji]');
      if (em) putEmoji(em.dataset.emoji);
      const mc = e.target.closest('[data-mkc]');
      if (mc) putMark(F.applyMark(ta.value, sel.s, sel.e, { c: mc.dataset.mkc }));
      if (e.target.closest('[data-mklab]')) { if (labBox.hidden) openLabel(); else labBox.hidden = true; }
      const sug = e.target.closest('[data-mksug]');
      if (sug) takeLabel(sug.dataset.mksug);
      if (e.target.closest('[data-mkok]')) takeLabel(labIn.value);
      if (e.target.closest('[data-mkx]')) {
        const r = F.unmark(ta.value, sel.s, sel.e);
        if (r) putMark(r); else bar.hidden = true;
      }
      const mic = e.target.closest('[data-mic]');
      if (mic) {
        setErr('');
        // läuft gerade die andere Sprache: die beenden und, sobald sie aus ist, in dieser weiter
        const other = $$('[data-mic].active', el).find((b) => b !== mic);
        if (!other) App.dictate.toggle(ta, mic, mic.dataset.mic, { long: true });
        else {
          App.dictate.stopFor(ta, { now: true });
          let tries = 0;
          const go = () => { if (!other.classList.contains('active')) App.dictate.toggle(ta, mic, mic.dataset.mic, { long: true }); else if (++tries < 20) setTimeout(go, 100); };
          setTimeout(go, 100);
        }
      }
      const un = e.target.closest('[data-unref]');
      if (un) { refs.splice(Number(un.dataset.unref), 1); drawRefs(); }
      if (e.target.closest('[data-here]')) { const it = pageItem(); if (it) { refs.push(toRef(it)); setErr(''); drawRefs(); } }
      if (e.target.closest('[data-satz]')) pickSentence(F.MAX_REFS - refs.length - 1).then((add) => {
        if (!add) return;
        // der Satz vorne, Vokabeln dahinter; schon verknüpfte Wörter nicht doppelt
        const vocab = add.vocab.filter((r) => !refs.some((x) => x.id === r.id));
        refs = [add.satz].concat(refs, vocab).slice(0, F.MAX_REFS);
        setErr(''); setClosed(false); drawRefs();
      });
    });
    const FULL = `Höchstens ${F.MAX_IMAGES} Bilder – nimm erst eins raus.`;
    const takeImage = async (file) => {
      setErr('');
      setClosed(false);
      if (images.length >= F.MAX_IMAGES) { setErr(FULL); return; }
      try {
        const src = await shrinkImage(file);
        if (images.length >= F.MAX_IMAGES) { setErr(FULL); return; }
        setImages(images.concat(src));
      } catch (x) { setErr('Dieses Bild ist zu groß. Probier einen Ausschnitt.'); }
    };
    // mehrere auf einmal wählbar; was über 4 hinausgeht, bleibt weg
    el.querySelector('input[type=file]').addEventListener('change', async (e) => {
      const files = Array.from(e.target.files || []);
      e.target.value = '';
      const room = F.MAX_IMAGES - images.length;
      for (const f of files.slice(0, Math.max(0, room))) await takeImage(f);
      if (files.length > room) setErr(room > 0 ? `Nur die ersten ${room} genommen – höchstens ${F.MAX_IMAGES} Bilder.` : FULL);
    });
    // Screenshot aus der Zwischenablage: Strg+V im Textfeld oder der Knopf „Einfügen“ (fragt beim ersten Mal nach Erlaubnis)
    ta.addEventListener('paste', (e) => {
      const it = Array.from((e.clipboardData && e.clipboardData.items) || []).find((x) => x.type.startsWith('image/'));
      if (!it) return;
      e.preventDefault();
      takeImage(it.getAsFile());
    });
    const clip = el.querySelector('[data-clip]');
    if (clip) clip.addEventListener('click', async () => {
      try {
        for (const it of await navigator.clipboard.read()) {
          const t = it.types.find((x) => x.startsWith('image/'));
          if (t) { takeImage(await it.getType(t)); return; }
        }
        setErr('In der Zwischenablage ist gerade kein Bild.');
      } catch (x) { setErr('Die Zwischenablage ließ sich nicht lesen – erlaub den Zugriff oder nimm „Bild“.'); }
    });
    el.querySelector('[data-send]').addEventListener('click', async () => {
      if (busy) return;
      if (navigator.onLine === false) { setErr(OFFLINE); return; }
      App.dictate.stopFor(ta, { now: true });
      const text = ta.value.trim();
      const msg = F.checkPost({ text, images, refs });
      if (msg) { setErr(msg); return; }
      busy = true;
      try {
        await onSubmit({ kind, text, images, refs, mentions: F.findMentions(text, members, mineIds()) });
        if (key) { saveDraft(key, ''); ta.value = ''; drawPrev(); bar.hidden = true; emoPop.hidden = true; setImages([]); refs = []; drawRefs(); atPop.hidden = true; ta.blur(); setClosed(true); }
      } catch (x) {
        setErr(OFFLINE);
      } finally { busy = false; }
    });
    return el;
  };

  // ---------- Fenster ----------
  // Avatar aus dem Mitglied-Eintrag; ohne (oder ausgetreten): Anfangsbuchstabe im grauen Kreis
  const avatarHtml = (a, name, cls = '') => {
    if (a && a.t === 'e') return `<span class="forum-av av-${a.c} ${cls}" aria-hidden="true">${a.v}</span>`;
    if (a && a.t === 'd') return `<span class="forum-av av-drawn av-${a.c} ${cls}" aria-hidden="true">${App.forumAvatars.svg(a.v)}</span>`;
    if (a && a.t === 'k') return `<span class="forum-av av-hanko ${cls}" lang="ja" aria-hidden="true">${esc(a.v)}</span>`;
    return `<span class="forum-av ${cls}" aria-hidden="true">${esc(Array.from(String(name || '?').trim())[0] || '?')}</span>`;
  };
  const atNames = () => Object.values(members).map((m) => m.name);
  // Furigana in Beiträgen und Antworten wie beim Satz des Tages: Lesung aus eigenen Vokabeln + Offline-Wörterbuch
  // (App.sentenceReading), auf jedem Gerät selbst berechnet und gemerkt. Bis sie da ist, steht der Text ohne; dann ruft
  // sie redraw. Wörter ohne bekannte Lesung bleiben ohne Furigana.
  // Von Hand korrigiert (Feld furi am Beitrag/an der Antwort, Notation 食[た]べる zum Klartext): gilt für alle,
  // solange sie zum Text passt – nach dem Bearbeiten des Texts wieder automatisch.
  const furiNotes = new Map(); // Klartext → Notation · '' = nichts gefunden · null = wird berechnet
  const furiWait = new Map(); // Klartext → Set(redraw)
  const fixedFits = (fixed, text) => !!App.dailyLogic && App.dailyLogic.furiFits(fixed, F.plainText(text), F.MAX_FURI);
  const furiOf = (text, redraw) => {
    const plain = F.plainText(text);
    if (!App.jp.hasKanji(plain) || !App.sentenceReading || !App.dailyLogic) return null;
    const v = furiNotes.get(plain);
    if (v) return F.rubyMap(text, App.dailyLogic.furiSegments(v));
    if (redraw) { if (!furiWait.has(plain)) furiWait.set(plain, new Set()); furiWait.get(plain).add(redraw); }
    if (v === undefined) {
      furiNotes.set(plain, null);
      const Y = App.dailyLogic;
      Promise.resolve().then(() => App.sentenceReading(plain)).then((r) => {
        furiNotes.set(plain, r && Y.furiFits(r.furi, plain, F.MAX_FURI) && r.furi !== plain ? r.furi : '');
      }, (e) => { console.error(e); furiNotes.set(plain, ''); }).then(() => {
        const fns = furiWait.get(plain);
        furiWait.delete(plain);
        if (furiNotes.get(plain)) (fns || []).forEach((fn) => fn());
      });
    }
    return null;
  };
  const textHtml = (text, redraw, fixed) => F.linkify(text, atNames(),
    fixedFits(fixed, text) ? F.rubyMap(text, App.dailyLogic.furiSegments(fixed)) : redraw ? furiOf(text, redraw) : null);
  // Korrektur wie beim Satz des Tages: über jedem Kanji-Stück ein Feld mit der jetzigen Lesung, leer = ohne Furigana
  const furiEditorHtml = (x, key) => {
    const plain = F.plainText(x.text);
    const note = fixedFits(x.furi, x.text) ? x.furi : (furiNotes.get(plain) || plain);
    const txt = (t) => t.split('\n').map((p) => (p ? `<span class="fd-furied-txt">${esc(p)}</span>` : '')).join('<span class="fd-furied-br"></span>');
    return `<div class="fd-furied" data-ffuried="${esc(key)}"><div class="fd-furied-row" lang="ja">${App.dailyLogic.furiSegments(note).map((s, i) => (s.edit
      ? `<label class="fd-furied-seg"><input class="input" data-fseg="${i}" value="${esc(s.r)}" size="${Math.max(2, s.r.length + 1)}" lang="ja" autocomplete="off" aria-label="Lesung von ${esc(s.t)}"><span>${esc(s.t)}</span></label>`
      : txt(s.t))).join('')}</div>
      <p class="muted small">Lesung in Hiragana über das Kanji schreiben. Leer lassen = keine Furigana. Alle in der Gruppe sehen deine Korrektur.</p>
      <div class="fd-under"><span class="forum-err" hidden></span><span class="grow"></span>${fixedFits(x.furi, x.text) ? '<button type="button" class="btn btn-sm btn-ghost" data-ffuriauto>Wieder automatisch</button>' : ''}<button type="button" class="btn btn-sm" data-ffuricancel>Abbrechen</button><button type="button" class="btn btn-sm btn-primary" data-ffurisave>Speichern</button></div></div>`;
  };
  // Text eines Beitrags/einer Antwort samt leisem „Furigana korrigieren“ – oder das Korrekturfeld, wenn es offen ist
  const textBlock = (x, key, redraw, furiEd) => (furiEd === key ? furiEditorHtml(x, key)
    : `<div class="forum-text">${textHtml(x.text, redraw, x.furi)}</div>`
      + (App.dailyLogic && App.jp.hasKanji(F.plainText(x.text)) ? `<button type="button" class="fd-furilink is-quiet" data-ffuri="${esc(key)}">Furigana korrigieren</button>` : ''));
  const avatarOf = (x, ms = members) => avatarHtml(F.parseAvatar(ms[x.uid] && ms[x.uid].avatar), x.name);
  // Forum-Flamme (Satz des Tages) ab dem ersten Tag – leise, ohne Meldung, wenn sie ausgeht
  const flameOf = (uid, ms = members) => {
    const n = F.flameOf(ms[uid] && ms[uid].streak, App.today());
    return n ? `<span class="forum-flame" title="${n} Tage in Folge einen Satz des Tages">${App.streakLogic.MARK}${n}</span>` : '';
  };
  const meta = (p) => `${avatarOf(p)}<b>${esc(p.name)}</b>${flameOf(p.uid)} ·${p.createdAt ? esc(F.relTime(p.createdAt, Date.now())) : 'gerade eben'}${p.editedAt ? ' (bearbeitet)' : ''}`;
  const dayMonth = (ms) => { const d = new Date(ms); return `${d.getDate()}.${d.getMonth() + 1}.`; };
  const offlineNote = () => `<div class="forum-note">${esc(OFFLINE)}</div>`;

  // daily: aus der 今日-Karte – gleich zur Karte „Satz des Tages“
  // share: aus Anwenden „Im Forum teilen“ – { text, images, items, kind, onShared }: „Neues Thema“ ist gleich vorausgefüllt offen
  const open = ({ daily = false, share = null } = {}) => {
    if (ui) {
      // schon offen: in einem Beitrag (oder beim Beitreten) erst zurück zur Liste, dort hängt die Karte
      if (daily && st.code && ui.view !== 'list') { ui.wantDaily = true; showList(); } else if (daily) App.forumDaily.focus();
      return;
    }
    if (!D.configured()) {
      App.modal({ title: 'Gruppe', body: '<p>Die Gruppe ist auf diesem Gerät noch nicht eingerichtet. Sobald das Update mit eurer Gruppe da ist, geht es hier los.</p>', foot: false, cls: 'forum-modal' });
      return;
    }
    const md = App.modal({
      title: `${icon('thought')} Gruppe`, body: '<div class="forum"></div>', foot: false, cls: 'forum-modal',
      onClose: () => { $$('textarea', md.el).forEach((t) => App.dictate.stopFor(t, { now: true })); if (ui && ui.cleanup) ui.cleanup(); ui = null; App.forumDaily.flush(); },
    });
    const more = document.createElement('div');
    more.className = 'forum-more';
    more.innerHTML = `<button class="icon-btn" data-more title="Mehr" aria-label="Mehr">${icon('more')}</button>`;
    md.el.querySelector('.modal-head [data-x]').before(more);
    ui = { md, root: md.body.querySelector('.forum'), wantDaily: daily, share };
    more.querySelector('[data-more]').onclick = (e) => { e.stopPropagation(); toggleMenu(more); };
    if (!st.code) showJoin();
    else { if (status !== 'live' && !rejoining) { stop(); start(); } showList(); }
  };

  // ---------- ⋯-Menü ----------
  const toggleMenu = (host) => {
    const old = host.querySelector('.more-pop');
    if (old) { old.remove(); return; }
    const pop = document.createElement('div');
    pop.className = 'more-pop card';
    const item = (k, ic, label, cls = '') => `<button class="more-item ${cls}" data-m="${k}">${icon(ic)}<span>${label}</span></button>`;
    pop.innerHTML = st.code
      ? item('code', 'link', 'Gruppencode anzeigen') + item('name', 'edit', 'Meinen Namen ändern') + item('avatar', 'sparkle', 'Mein Avatar')
        + item('devices', 'link', 'Meine anderen Geräte') + item('help', 'help', 'Hilfe')
        + item('admin', 'check', isAdminHere() ? 'Admin ✓' : 'Admin-Code eingeben')
        + item('leave', 'close', 'Gruppe auf diesem Gerät verlassen', 'danger')
      : item('help', 'help', 'Hilfe');
    host.appendChild(pop);
    const close = (e) => { if (!pop.contains(e.target)) { pop.remove(); document.removeEventListener('click', close, true); } };
    setTimeout(() => document.addEventListener('click', close, true));
    pop.onclick = async (e) => {
      const b = e.target.closest('[data-m]');
      if (!b) return;
      pop.remove();
      document.removeEventListener('click', close, true);
      const m = b.dataset.m;
      if (m === 'code') showCode(st.code);
      if (m === 'help') App.tour.start('gruppe');
      if (m === 'name') rename();
      if (m === 'avatar') pickAvatar();
      if (m === 'devices') showDevices();
      if (m === 'admin') enterAdmin();
      if (m === 'leave') leave();
    };
  };
  const copy = (text) => navigator.clipboard.writeText(text).then(() => App.toast('Code kopiert'), () => App.toast('Kopieren ging nicht – bitte von Hand abschreiben.'));
  const showCode = (code) => {
    const md = App.modal({
      title: 'Gruppencode', foot: false, cls: 'forum-modal',
      body: `<p>Schick diesen Code an die anderen. Sie tippen auf die Wolke und geben ihn dort ein.</p>
        <div class="forum-code">${esc(code)}</div><div class="row"><button class="btn btn-primary" data-copy>${icon('copy')} Code kopieren</button></div>`,
    });
    md.el.querySelector('[data-copy]').onclick = () => copy(code);
  };
  const rename = async () => {
    const r = await App.ask('Meinen Namen ändern', [{ label: 'Dein Name', value: st.name }]);
    if (!r) return;
    const msg = F.checkName(r[0]);
    if (msg) { App.toast(msg); return; }
    try { await D.rename(st.code, r[0]); st.name = r[0]; save(); App.toast('Name geändert – gilt für neue Beiträge.'); } catch (e) { App.toast(OFFLINE); }
  };
  // ---------- Eine Person, mehrere Geräte ----------
  // Jedes Gerät hat in Firebase eine eigene, anonyme Kennung. Handy + Tablet werden erst durch „person“ eine Person:
  // dann gelten Flamme, Avatar und „@ dich“ für beide. Gleicher Name in der Gruppe → einmal nachfragen; sonst von Hand
  // unter ⋯ › Meine anderen Geräte.
  const RULES_OLD = 'Das geht erst nach dem nächsten Gruppen-Update (die Gruppe kennt das Verbinden noch nicht).';
  const linkTo = async (key) => {
    const target = members[key];
    if (!target || key === D.uid()) return false;
    try {
      await D.setPerson(st.code, key);
      // gleicher Name wie auf dem anderen Gerät, damit neue Beiträge und Sätze gleich aussehen
      if (target.name && target.name !== st.name && !F.checkName(target.name)) { await D.rename(st.code, target.name); st.name = target.name; }
      st.person = key; if (st.notMe) delete st.notMe[key]; save();
      App.toast(`Verbunden ✓ – du bist hier und auf dem anderen Gerät „${target.name}“. Flamme und Avatar gelten für beide.`);
      return true;
    } catch (e) {
      App.toast(e && e.code === 'permission-denied' ? RULES_OLD : OFFLINE);
      return false;
    }
  };
  const unlink = async () => {
    // getrennt = bewusst nicht dieselbe Person: nicht gleich wieder „Bist du das?“ fragen
    const was = rawMembers[D.uid()] && rawMembers[D.uid()].person;
    try { await D.setPerson(st.code, null); st.person = D.uid(); if (was) st.notMe = Object.assign({}, st.notMe, { [F.personKey(was, rawMembers)]: true }); save(); App.toast('Getrennt – dieses Gerät zählt jetzt wieder für sich.'); return true; }
    catch (e) { App.toast(e && e.code === 'permission-denied' ? RULES_OLD : OFFLINE); return false; }
  };
  // Gleicher Name schon in der Gruppe (anderes Gerät, verbunden noch nicht): einmal fragen, solange das Fenster offen ist.
  // „Nein“ merkt sich das Gerät (st.notMe), damit zwei Leute gleichen Namens nicht immer wieder gefragt werden.
  let asking = false;
  const askSamePerson = () => {
    if (!ui || asking || status !== 'live' || !rawMembers[D.uid()] || rawMembers[D.uid()].person) return;
    const notMe = st.notMe || {};
    const key = F.sameNamePeople(members, D.uid()).find((k) => !notMe[k]);
    if (!key) return;
    asking = true;
    const p = members[key];
    const md = App.modal({
      title: 'Bist du das?', cls: 'forum-av-modal',
      body: `<div class="forum-av-preview">${avatarHtml(F.parseAvatar(p.avatar), p.name, 'is-big')}<b>${esc(p.name)}</b>${flameOf(key)}</div>
        <p>In der Gruppe gibt es schon <b>${esc(p.name)}</b> – vermutlich du auf einem anderen Gerät (Handy, Tablet, PC).</p>
        <p class="muted small">Wenn du „Ja“ sagst, zählen beide Geräte als eine Person: deine Flamme läuft weiter, und du hast überall denselben Avatar.</p>`,
      foot: '<button class="btn" data-no>Nein, jemand anderes</button><button class="btn btn-primary" data-ok>Ja, das bin ich</button>',
      onClose: () => { asking = false; },
    });
    md.el.querySelector('[data-no]').onclick = () => { st.notMe = Object.assign({}, st.notMe, { [key]: true }); save(); md.close(); };
    md.el.querySelector('[data-ok]').onclick = async (e) => { e.target.disabled = true; if (await linkTo(key)) md.close(); else e.target.disabled = false; };
  };
  // ⋯ › Meine anderen Geräte: zeigt, ob dieses Gerät verbunden ist; sonst die Leute der Gruppe zum Antippen
  const showDevices = () => {
    const me = members[D.uid()];
    const linked = me && me.devices && me.devices.length > 1;
    const canUnlink = !!(rawMembers[D.uid()] && rawMembers[D.uid()].person);
    const others = F.otherPeople(members, D.uid());
    const md = App.modal({
      title: 'Meine anderen Geräte', foot: false, cls: 'forum-modal',
      body: linked
        ? `<p>Dieses Gerät ist verbunden ✓ – du bist hier „${esc(me.name)}“ mit ${me.devices.length} Geräten. Flamme und Avatar gelten für alle.</p>
          ${canUnlink ? '<div class="row"><button class="btn" data-unlink>Dieses Gerät trennen</button></div>' : '<p class="muted small">Trennen geht auf dem anderen Gerät.</p>'}`
        : `<p>Nutzt du das Forum auch auf dem Handy, Tablet oder PC? Tipp hier auf deinen Namen von dem anderen Gerät –
            dann zählen beide als eine Person (Flamme, Avatar, „@ dich“).</p>
          <div class="forum-at-pop forum-devices">${others.length ? others.map((m) => `<button type="button" class="chip" data-person="${esc(m.key)}">${avatarHtml(F.parseAvatar(m.avatar), m.name)}${esc(m.name)}</button>`).join('')
            : '<span class="muted small">Noch niemand sonst in der Gruppe.</span>'}</div>
          <p class="muted small">Nur dich selbst auswählen – nicht jemand anderen.</p>`,
    });
    md.body.onclick = async (e) => {
      const b = e.target.closest('[data-person]');
      if (b) { const p = members[b.dataset.person]; if (p && await App.confirm(`Bist du „${p.name}“ auf deinem anderen Gerät?`, { ok: 'Ja, das bin ich', danger: false, title: 'Geräte verbinden' }) && await linkTo(b.dataset.person)) md.close(); }
      if (e.target.closest('[data-unlink]') && await unlink()) md.close();
    };
  };

  // Kawaii-Motiv im Pastellkreis oder ein eigenes Kanji als Hanko-Stempel
  const COLOR_NAMES = { sakura: 'Kirschblüte', matcha: 'Matcha', sora: 'Himmel', yuzu: 'Yuzu', fuji: 'Glyzinie', kumo: 'Wolke' };
  const pickAvatar = () => {
    const cur = F.parseAvatar(members[D.uid()] && members[D.uid()].avatar);
    let a = cur || { t: 'e', v: F.AVATAR_MOTIFS[0], c: F.AVATAR_COLORS[0] };
    let lastColor = a.c || F.AVATAR_COLORS[0];
    const md = App.modal({
      title: 'Mein Avatar', cls: 'forum-av-modal',
      foot: '<button class="btn" data-no>Abbrechen</button><button class="btn btn-primary" data-ok>Speichern</button>',
      body: `<div class="forum-av-preview" data-prev></div>
        <h3 class="forum-h">Motiv</h3>
        <div class="forum-av-grid">${F.AVATAR_MOTIFS.map((m) => `<button type="button" class="forum-av-pick" data-motif="${m}" aria-label="Motiv ${m}">${m}</button>`).join('')}</div>
        <h3 class="forum-h">Gezeichnet</h3>
        <div class="forum-av-grid">${App.forumAvatars.LIST.map((m) => `<button type="button" class="forum-av-pick" data-drawn="${m.id}" title="${m.label}" aria-label="Motiv ${m.label}">${App.forumAvatars.svg(m.id)}</button>`).join('')}</div>
        <h3 class="forum-h">Farbe</h3>
        <div class="forum-av-colors">${F.AVATAR_COLORS.map((c) => `<button type="button" class="forum-av av-${c}" data-color="${c}" title="${COLOR_NAMES[c]}" aria-label="Farbe ${COLOR_NAMES[c]}"></button>`).join('')}</div>
        <h3 class="forum-h">Oder ein Kanji als Stempel</h3>
        <div class="forum-row"><input class="input forum-av-kanji" data-kanji maxlength="2" lang="ja" placeholder="桜" value="${a.t === 'k' ? esc(a.v) : ''}"><span class="muted small">ein Kanji, z. B. aus deinem Namen</span></div>`,
    });
    md.el.querySelector('[data-no]').onclick = () => md.close();
    md.el.querySelector('[data-ok]').onclick = async () => {
      try { await D.setAvatar(st.code, F.makeAvatar(a)); st.avatar = F.makeAvatar(a); save(); App.toast('Avatar gespeichert'); md.close(); }
      catch (e) { App.toast(e && e.code === 'permission-denied' ? 'Avatare gehen erst nach dem nächsten Gruppen-Update.' : OFFLINE); }
    };
    const root = md.body;
    const draw = () => {
      root.querySelector('[data-prev]').innerHTML = avatarHtml(a, st.name, 'is-big') + `<b>${esc(st.name)}</b>`;
      root.querySelectorAll('[data-motif]').forEach((b) => b.classList.toggle('on', a.t === 'e' && b.dataset.motif === a.v));
      root.querySelectorAll('[data-drawn]').forEach((b) => b.classList.toggle('on', a.t === 'd' && b.dataset.drawn === a.v));
      root.querySelectorAll('[data-color]').forEach((b) => b.classList.toggle('on', a.t !== 'k' && b.dataset.color === a.c));
    };
    root.onclick = (e) => {
      const m = e.target.closest('[data-motif]');
      const d = e.target.closest('[data-drawn]');
      const c = e.target.closest('[data-color]');
      if (d) a = { t: 'd', v: d.dataset.drawn, c: lastColor };
      else if (m) a = { t: 'e', v: m.dataset.motif, c: lastColor };
      else if (c) { lastColor = c.dataset.color; a = a.t === 'k' ? { t: 'e', v: F.AVATAR_MOTIFS[0], c: lastColor } : { t: a.t, v: a.v, c: lastColor }; }
      else return;
      root.querySelector('[data-kanji]').value = '';
      draw();
    };
    root.querySelector('[data-kanji]').oninput = (e) => {
      const k = F.parseAvatar('k:' + Array.from(e.target.value.trim()).pop());
      if (k) { a = k; draw(); }
    };
    draw();
  };
  const leave = async () => {
    if (!(await App.confirm('Dieses Gerät verlässt die Gruppe. Mit dem Code kannst du jederzeit wieder beitreten.', { ok: 'Verlassen' }))) return;
    const code = st.code;
    stop();
    // Karte „Satz des Tages“ sofort aushängen (Listener der alten Gruppe weg) – offline kehrt leaveGroup evtl. nie zurück
    if (ui && ui.cleanup) { ui.cleanup(); ui.cleanup = null; }
    st = Object.assign(blank(), { name: st.name });
    save();
    refreshDot();
    try { await D.leaveGroup(code); } catch (e) { /* offline: der Eintrag bleibt liegen, schadet nicht */ }
    if (ui) showJoin();
  };

  // ---------- Beitreten / Gründen ----------
  const showJoin = (mode = 'join') => {
    if (ui.cleanup) ui.cleanup();
    ui.view = 'join';
    ui.onPosts = () => {};
    ui.onMembers = null;
    ui.cleanup = null;
    const r = ui.root;
    r.innerHTML = mode === 'join'
      ? `<p>Hier teilt ihr Themen, über die ihr reden wollt, und Dinge, die ihr euch zeigen möchtet. Nur dieser Bereich wird mit eurer Gruppe geteilt – alles andere bleibt bei dir.</p>
        <div class="form">
          <div class="field"><label>Gruppencode</label><input class="input" data-code placeholder="z. B. sakura-7kq3-m9xd" autocomplete="off" autocapitalize="off" spellcheck="false" autofocus></div>
          <div class="field"><label>Dein Name</label><input class="input" data-name maxlength="${F.MAX_NAME}" value="${esc(st.name)}" placeholder="So sehen dich die anderen"></div>
          <div class="forum-err" hidden></div>
          <div class="row"><button class="btn btn-primary" data-go>Beitreten</button></div>
        </div>
        <p class="hint">Noch keine Gruppe? <a href="#" data-create>Neue Gruppe gründen</a></p>`
      : `<p>Du gründest eine neue Gruppe. Danach bekommst du einen Code, den du an die anderen schickst.</p>
        <div class="form">
          <div class="field"><label>Dein Name</label><input class="input" data-name maxlength="${F.MAX_NAME}" value="${esc(st.name)}" placeholder="So sehen dich die anderen" autofocus></div>
          <div class="forum-err" hidden></div>
          <div class="row"><button class="btn" data-back>Zurück</button><button class="btn btn-primary" data-go>Gründen</button></div>
        </div>`;
    App.hydrateIcons(r);
    const err = r.querySelector('.forum-err');
    const setErr = (m) => { err.textContent = m; err.hidden = !m; };
    let busy = false;
    const go = async () => {
      if (busy) return;
      const name = r.querySelector('[data-name]').value.trim();
      const codeIn = r.querySelector('[data-code]');
      const code = codeIn ? F.normCode(codeIn.value) : F.makeCode(() => crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32);
      const nameMsg = F.checkName(name);
      if (codeIn && !F.isCode(code)) return setErr(NO_GROUP);
      if (nameMsg) return setErr(nameMsg);
      if (navigator.onLine === false) return setErr(NO_NET + '\n\nTechnisch: Gerät meldet offline');
      setErr('');
      busy = true;
      const btn = r.querySelector('[data-go]');
      const label = btn.textContent;
      btn.disabled = true;
      btn.textContent = 'Verbinde …';
      try {
        await inTime((async () => {
          await D.load();
          if (codeIn) await D.joinGroup(code, name); else await D.createGroup(code, name);
        })());
        st = Object.assign(blank(), { code, name, fresh: true });
        save();
        stop();
        start();
        if (codeIn) showList(); else showCreated(code);
      } catch (e) {
        // Schritt + Fehlercode mit anzeigen: so kann man auf fremden Geräten per Foto sehen, was wirklich klemmt
        const why = e && e.code === 'timeout' ? 'keine Antwort nach ' + NET_WAIT / 1000 + ' s' : String((e && (e.code || e.message)) || e);
        setErr(e && e.code === 'no-group' ? NO_GROUP : NO_NET + '\n\nTechnisch: ' + (D.step || '?') + ' – ' + why);
      } finally { busy = false; btn.disabled = false; btn.textContent = label; }
    };
    r.querySelector('[data-go]').onclick = go;
    $$('input', r).forEach((x) => x.addEventListener('keydown', (e) => { if (e.key === 'Enter') go(); }));
    const c = r.querySelector('[data-create]');
    if (c) c.onclick = (e) => { e.preventDefault(); showJoin('create'); };
    const b = r.querySelector('[data-back]');
    if (b) b.onclick = () => showJoin('join');
    setTimeout(() => { const f = r.querySelector('[autofocus]'); if (f) f.focus(); }, 30);
  };
  const showCreated = (code) => {
    ui.root.innerHTML = `<p>Eure Gruppe ist da. Schick diesen Code an die anderen – sie tippen auf die Wolke und geben ihn ein.</p>
      <div class="forum-code">${esc(code)}</div>
      <div class="row"><button class="btn" data-copy>${icon('copy')} Code kopieren</button><button class="btn btn-primary" data-on>Weiter zur Gruppe</button></div>`;
    ui.root.querySelector('[data-copy]').onclick = () => copy(code);
    ui.root.querySelector('[data-on]').onclick = () => showList();
  };

  // ---------- Liste ----------
  // Kästchen wie im Tagebuch: links groß der Tag, rechts Kopf, bis zu drei Zeilen Text, unten Verknüpfungen und Antworten
  const WEEKDAY = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
  const dateCol = (ms) => { const d = new Date(ms || Date.now()); return `<span class="forum-date"><span class="forum-day">${d.getDate()}</span><span class="forum-wd">${WEEKDAY[d.getDay()]}</span></span>`; };
  const refChips = (refs) => F.cleanRefs(refs).map((r) => `<span class="badge sec ${App.SECTIONS[r.type === 'satz' ? 'vocab' : r.type].cls}" lang="ja">${r.type === 'satz' ? '例文 ' : ''}${esc(r.label)}</span>`).join('');
  const row = (p) => {
    const fresh = F.isNew(p, st.seen, mineIds());
    const replies = p.replyCount ? `<span class="badge">${icon('chat')} ${p.replyCount} ${p.replyCount === 1 ? 'Antwort' : 'Antworten'}</span>` : '';
    const likes = p.likes.length ? `<span class="badge forum-likes" title="${esc(F.likeNames(p.likes, members).join(', '))}">♥ ${p.likes.length}</span>` : '';
    const foot = refChips(p.refs) + replies + likes;
    const atMe = F.mentionsMe(p, st.seen, mineIds());
    return `<button class="forum-item ${fresh ? 'is-new' : ''}${p.done ? ' is-done' : ''}" data-open="${esc(p.id)}">${dateCol(p.createdAt)}
      <span class="forum-item-body">
        <span class="forum-item-head"><span class="forum-kind k-${esc(p.kind)}">${KIND[p.kind] || ''}</span> ${meta(p)}${p.hasImage ? ` ${icon('image')}` : ''}
          <span class="grow"></span>${atMe ? '<span class="badge forum-atme">@ dich</span>' : ''}${fresh ? '<span class="badge forum-new">neu</span>' : ''}${p.done ? '<span class="badge">besprochen</span>' : ''}</span>
        <span class="forum-item-text">${esc(F.plainText(p.text))}</span>
        ${foot ? `<span class="forum-item-foot">${foot}</span>` : ''}
      </span></button>`;
  };
  const showList = () => {
    if (ui.cleanup) ui.cleanup();
    ui.view = 'list';
    ui.cleanup = null;
    const r = ui.root;
    ui.q = ui.q || '';
    r.innerHTML = `<div data-daily></div><div class="forum-bar" data-tabs><b>Eure Themen</b><span class="grow"></span>
      <select class="input forum-sort" aria-label="Reihenfolge der Themen">
        <option value="neu">Neueste zuerst</option><option value="offen">Offene zuerst</option><option value="nur">Nur offene</option></select>
      <input class="input forum-search" type="search" placeholder="Suchen …" aria-label="Im Forum suchen" value="${esc(ui.q)}">
      <button type="button" class="btn btn-sm btn-primary" data-newtopic>${icon('plus')} Neues Thema</button></div>
      <div data-newpost class="forum-newpost"></div><div data-list class="forum-list"></div>`;
    const slot = r.querySelector('[data-newpost]');
    const newBtn = r.querySelector('[data-newtopic]');
    // von einem Eintrag oder aus „Sätze zuordnen“ geöffnet (oder Entwurf da): gleich offen, sonst erst nach „Neues Thema“
    const openNew = (on) => { slot.hidden = !on; newBtn.hidden = on; if (on) { const ta = slot.querySelector('textarea'); if (ta) setTimeout(() => ta.focus(), 30); } };
    // aus Anwenden „Im Forum teilen“: Text, Blatt-Bild und Wörter stehen schon drin (einmalig)
    const share = ui.share;
    ui.share = null;
    slot.appendChild(composer({
      key: 'new', kinds: true, closed: false, label: 'Teilen', placeholder: 'Neuer Gedanke … was ist dir aufgefallen?',
      init: share ? { kind: share.kind || 'zeigen', text: share.text, images: share.images || [], refs: (share.items || []).filter(Boolean).map(toRef) } : {},
      onSubmit: async (v) => {
        await D.addPost(st.code, Object.assign({ name: st.name }, v));
        setTimeout(() => openNew(false));
        if (share && share.onShared) { const cb = share.onShared; share.onShared = null; cb(); }
      },
      onCancel: () => openNew(false),
    }));
    slot.hidden = !(share || pageItem() || App.sentencesOpen().length || draft('new'));
    newBtn.hidden = !slot.hidden;
    newBtn.onclick = () => openNew(true);
    App.hydrateIcons(r);
    // Gruppen-Challenge über allem (js/forum-daily.js); Datumswechsel prüft die Karte beim Neuzeichnen und alle 60 s selbst
    const FD = App.forumDaily;
    FD.mount(r.querySelector('[data-daily]'), { code: st.code, uid: D.uid(), name: st.name, members, today: App.today() });
    ui.cleanup = () => FD.unmount();
    if (ui.wantDaily) { ui.wantDaily = false; FD.focus(); }
    askSamePerson();
    const tabs = r.querySelector('[data-tabs]');
    const list = r.querySelector('[data-list]');
    ui.onPosts = () => {
      if (status === 'offline') { list.innerHTML = offlineNote(); return; }
      if (status !== 'live') { list.innerHTML = '<p class="muted">Lade Beiträge …</p>'; return; }
      if (!posts.length) { list.innerHTML = '<p class="muted forum-empty">Noch keine Gedanken. Teil den ersten!</p>'; return; }
      // eine Liste, neueste Änderung oben (oder offene zuerst / nur offene); Suche über alle Beiträge
      const q = ui.q.trim();
      const all = F.ordered(posts, Date.now(), st.sort);
      const hit = q ? all.filter((p) => F.matchPost(p, q)) : all;
      const none = q ? `Nichts gefunden zu „${esc(q)}“.` : 'Alles besprochen – keine offenen Themen. 🎉';
      list.innerHTML = hit.length ? hit.map(row).join('') : `<p class="muted forum-empty">${none}</p>`;
      App.hydrateIcons(list);
      FD.check();
    };
    ui.onMembers = () => { FD.members(members); ui.onPosts(); };
    const search = tabs.querySelector('.forum-search');
    search.oninput = App.debounce(() => { ui.q = search.value; ui.onPosts(); }, 150);
    const sort = tabs.querySelector('.forum-sort');
    sort.value = F.SORTS.includes(st.sort) ? st.sort : 'neu';
    sort.onchange = () => { st.sort = sort.value; save(); ui.onPosts(); };
    list.onclick = (e) => {
      const b = e.target.closest('[data-open]'); if (b) showPost(b.dataset.open);
    };
    ui.onPosts();
  };

  // ---------- Ein Beitrag mit Antworten ----------
  const showPost = (id) => {
    if (ui.cleanup) ui.cleanup();
    ui.view = 'post';
    const r = ui.root;
    r.innerHTML = `<button class="btn btn-sm" data-back>${icon('back')} Zurück zur Liste</button>
      <div data-head class="forum-post"></div><div data-replies class="forum-replies"></div>
      <h3 class="forum-h">Deine Antwort</h3><div data-answer class="forum-answer"></div>`;
    r.querySelector('[data-back]').onclick = () => showList();
    const head = r.querySelector('[data-head]');
    const repEl = r.querySelector('[data-replies]');
    let editing = null; // null · 'post' · Antwort-id
    let replies = [];
    // Furigana fertig berechnet: neu zeichnen, solange der Beitrag offen ist und nichts bearbeitet wird
    let furiEd = null; // offenes Furigana-Korrekturfeld: 'post' oder Antwort-id
    const furiHead = () => { if (head.isConnected && !editing && furiEd !== 'post') { drawHead(); App.hydrateIcons(head); } };
    const furiReplies = () => { if (repEl.isConnected && !editing && (!furiEd || furiEd === 'post')) { drawReplies(); App.hydrateIcons(repEl); } };
    const me = () => D.uid();
    const own = (x) => x.uid === me();
    // Herz: Zahl daneben, Namen beim Darüberfahren
    const likeBtn = (x, what) => {
      const on = x.likes.includes(me());
      const n = x.likes.length;
      return `<button type="button" class="forum-like ${on ? 'on' : ''}" data-like="${what}" aria-pressed="${on}" title="${n ? esc(F.likeNames(x.likes, members).join(', ')) : 'Gefällt mir'}">${on ? '♥' : '♡'}${n ? `<span>${n}</span>` : ''}</button>`;
    };
    // Antworten, die seit dem letzten Öffnen dazukamen, bleiben hinterlegt, solange der Beitrag offen ist
    const seenBefore = st.seen[id] || 0;
    const isFreshReply = (x) => !own(x) && x.createdAt && x.createdAt > seenBefore;
    const tools = (x, what) => (own(x) ? `<span class="forum-tools"><button class="btn btn-sm" data-edit="${what}">${icon('edit')} Bearbeiten</button><button class="btn btn-sm" data-del="${what}">${icon('trash')} Löschen</button></span>` : '');

    // Bilder des Beitrags: eigene Dokumente, erst hier geladen (neu, wenn der Beitrag bearbeitet wurde)
    const pics = {};
    let picVersion;
    const loadPic = (p) => {
      if (!p.hasImage || picVersion === p.editedAt) return;
      picVersion = p.editedAt;
      D.getImages(st.code, id).then((list) => { pics[id] = list; drawHead(); }, () => {});
    };
    // weitere Bilder einer Antwort (2.–4.): ebenso erst beim Öffnen, neu nach dem Bearbeiten
    const more = {}; // rid → { v: editedAt, list }
    const loadMore = (x) => {
      if (!x.moreImages || (more[x.id] && more[x.id].v === x.editedAt)) return;
      more[x.id] = { v: x.editedAt, list: null };
      D.getReplyImages(st.code, id, x.id).then((list) => { if (more[x.id] && more[x.id].v === x.editedAt) { more[x.id].list = list; if (editing !== x.id) drawReplies(); } }, () => {});
    };
    const replyImages = (x) => [x.image].filter(Boolean).concat((x.moreImages && more[x.id] && more[x.id].list) || []);
    const replyLoading = (x) => x.moreImages > 0 && !(more[x.id] && more[x.id].list);
    // ein Bild groß, mehrere als Raster (antippen = groß)
    const imgsHtml = (list, loading) => (list.length ? `<div class="forum-imgs n-${Math.min(list.length + (loading ? 1 : 0), F.MAX_IMAGES)}">${list.map((s) => imgHtml(s, 'forum-img')).join('')}</div>` : '')
      + (loading ? `<p class="muted small">${list.length ? 'Weitere Bilder werden geladen …' : 'Bild wird geladen …'}</p>` : '');
    const drawHead = () => {
      if (editing === 'post') return;
      const p = posts.find((x) => x.id === id);
      if (!p) { if (status === 'live') showList(); return; }
      loadPic(p);
      // „besprochen“ setzen (💬 und 💡): wer den Beitrag geschrieben hat und Admins (Gründer oder per Admin-Code)
      const done = `${p.done ? `<span class="badge">Besprochen · von ${esc(p.doneBy)}${p.doneAt ? ', ' + dayMonth(p.doneAt) : ''}</span>` : ''}
            ${F.canSetDone(p, me(), adminUid) ? `<button class="btn btn-sm" data-done>${p.done ? 'Wieder öffnen' : `${icon('check')} Als besprochen markieren`}</button>` : ''}`;
      head.innerHTML = `<div class="forum-post-top">${dateCol(p.createdAt)}<div class="forum-item-head"><span class="forum-kind k-${esc(p.kind)}">${KIND[p.kind] || ''}</span> ${meta(p)}</div></div>
        ${withKanji(`${textBlock(p, 'post', furiHead, furiEd)}${p.hasImage ? imgsHtml(pics[id] || [], !(id in pics)) : ''}${refsHtml(p.refs, 'post', own(p))}
          <div class="forum-row forum-acts">${likeBtn(p, 'post')}${done}<span class="grow"></span>${tools(p, 'post')}</div>`, p.refs, 'post')}`;
    };
    const drawReplies = () => {
      replies.forEach(loadMore);
      repEl.innerHTML = replies.map((x) => (editing === x.id ? `<div class="forum-reply" data-rid="${esc(x.id)}" data-editing></div>`
        : `<div class="forum-reply ${isFreshReply(x) ? 'is-new' : ''}" data-rid="${esc(x.id)}"><div class="forum-item-head">${meta(x)}</div>
          ${withKanji(`${textBlock(x, x.id, furiReplies, furiEd)}${imgsHtml(replyImages(x), replyLoading(x))}${refsHtml(x.refs, x.id, own(x))}
          <div class="forum-row forum-acts">${likeBtn(x, x.id)}<span class="grow"></span>${tools(x, x.id)}</div>`, x.refs, x.id)}</div>`)).join('');
      const slot = repEl.querySelector('[data-editing]');
      if (slot) {
        const x = replies.find((y) => y.id === editing);
        slot.appendChild(composer({
          label: 'Speichern', placeholder: '', init: Object.assign({}, x, { images: replyImages(x) }),
          onSubmit: async (v) => { await D.editReply(st.code, id, x.id, v, x.moreImages); editing = null; drawReplies(); },
          onCancel: () => { editing = null; drawReplies(); },
        }));
      }
    };
    r.querySelector('[data-answer]').appendChild(composer({
      key: 'r:' + id, label: 'Antworten', placeholder: 'Deine Antwort …',
      onSubmit: (v) => D.addReply(st.code, id, { name: st.name, text: v.text, images: v.images, refs: v.refs, mentions: v.mentions }),
    }));
    App.hydrateIcons(r);

    r.onclick = async (e) => {
      // verknüpfter Eintrag: „post:2“ bzw. „<antwort-id>:0“
      const refAt = (v) => { const [o, i] = v.split(':'); const x = o === 'post' ? posts.find((y) => y.id === id) : replies.find((y) => y.id === o); return x ? F.cleanRefs(x.refs)[Number(i)] : null; };
      const ro = e.target.closest('[data-ref]');
      if (ro) { const ref = refAt(ro.dataset.ref); if (ref) openRef(ref); return; }
      const tk = e.target.closest('[data-take]');
      if (tk) { const ref = refAt(tk.dataset.take); if (ref) takeRef(ref, () => { drawHead(); drawReplies(); App.hydrateIcons(r); }); return; }
      const ax = e.target.closest('[data-addex]');
      if (ax) {
        const [o, i] = ax.dataset.addex.split(':');
        const x = o === 'post' ? posts.find((y) => y.id === id) : replies.find((y) => y.id === o);
        const refs = x ? F.cleanRefs(x.refs) : [];
        if (await addExample(refs[Number(i)], refs.find((y) => y.type === 'satz'), x && x.name)) { drawHead(); drawReplies(); App.hydrateIcons(r); }
        return;
      }
      const ex = e.target.closest('[data-exset]');
      if (ex) {
        const [o, i] = ex.dataset.exset.split(':');
        const x = o === 'post' ? posts.find((y) => y.id === id) : replies.find((y) => y.id === o);
        const ref = x && F.cleanRefs(x.refs)[Number(i)];
        const pickd = ref && await pickExample(ref);
        if (!pickd) return;
        const refs = F.cleanRefs(x.refs);
        refs[Number(i)].vocab.examples = [{ jp: pickd.jp, de: pickd.de || '' }];
        try { if (o === 'post') await D.setPostRefs(st.code, id, refs); else await D.setReplyRefs(st.code, id, o, refs); } catch (y) { App.toast(OFFLINE); }
        return;
      }
      // Furigana korrigieren: Feld auf/zu, speichern oder wieder automatisch – für alle in der Gruppe
      const redrawOf = (key) => { if (key === 'post') { drawHead(); App.hydrateIcons(head); } else { drawReplies(); App.hydrateIcons(repEl); } };
      const ff = e.target.closest('[data-ffuri]');
      if (ff) {
        const before = furiEd;
        furiEd = furiEd === ff.dataset.ffuri ? null : ff.dataset.ffuri;
        if (before && before !== furiEd) redrawOf(before);
        if (furiEd) redrawOf(furiEd);
        const inp = r.querySelector('[data-ffuried] input'); if (inp) inp.focus();
        return;
      }
      if (e.target.closest('[data-ffuricancel]')) { const key = furiEd; furiEd = null; if (key) redrawOf(key); return; }
      const fsave = e.target.closest('[data-ffurisave], [data-ffuriauto]');
      if (fsave) {
        const box = fsave.closest('[data-ffuried]');
        const key = box.dataset.ffuried;
        const x = key === 'post' ? posts.find((y) => y.id === id) : replies.find((y) => y.id === key);
        if (!x) return;
        const Y = App.dailyLogic;
        const plain = F.plainText(x.text);
        let note = null;
        if (fsave.matches('[data-ffurisave]')) {
          const segs = Y.furiSegments(fixedFits(x.furi, x.text) ? x.furi : (furiNotes.get(plain) || plain));
          box.querySelectorAll('[data-fseg]').forEach((inp) => { segs[Number(inp.dataset.fseg)].r = App.jp.toHira(inp.value.trim()); });
          note = Y.furiBuild(segs);
          // alles leer: als Korrektur „ohne Furigana“ merken (der Klartext selbst passt als Notation)
          if (!Y.furiFits(note, plain, F.MAX_FURI)) return;
        }
        fsave.disabled = true;
        try {
          if (key === 'post') await D.setPostFuri(st.code, id, note); else await D.setReplyFuri(st.code, id, key, note);
          x.furi = note; furiEd = null; redrawOf(key);
          App.toast(note ? 'Lesung gespeichert – alle sehen sie jetzt so.' : 'Lesung wieder automatisch.');
        } catch (y) {
          fsave.disabled = false;
          const err = box.querySelector('.forum-err');
          err.hidden = false;
          err.textContent = y && y.code === 'permission-denied' ? 'Das Korrigieren geht erst, wenn die Forum-Regeln aktualisiert sind.' : OFFLINE;
        }
        return;
      }
      const lk = e.target.closest('[data-like]');
      if (lk) {
        const w = lk.dataset.like;
        const x = w === 'post' ? posts.find((y) => y.id === id) : replies.find((y) => y.id === w);
        if (!x) return;
        const on = !x.likes.includes(me());
        try { if (w === 'post') await D.likePost(st.code, id, on); else await D.likeReply(st.code, id, w, on); }
        catch (y) { App.toast(y && y.code === 'permission-denied' ? 'Herzen gehen erst nach dem nächsten Gruppen-Update.' : OFFLINE); }
        return;
      }
      const img = e.target.closest('.forum-img');
      if (img) { showBig(img.getAttribute('src')); return; }
      const p = posts.find((x) => x.id === id);
      if (e.target.closest('[data-done]') && p) {
        try { await D.setDone(st.code, id, !p.done, st.name); } catch (x) { App.toast(x && x.code === 'permission-denied' ? 'Nur wer das Thema geschrieben hat oder Admin ist, kann es auf „besprochen“ setzen.' : OFFLINE); }
        return;
      }
      const ed = e.target.closest('[data-edit]');
      if (ed) {
        if (ed.dataset.edit === 'post') {
          // Bild noch nicht da: beim Speichern ginge es sonst verloren
          if (p && p.hasImage && !(id in pics)) { App.toast('Die Bilder laden noch – gleich nochmal versuchen'); return; }
          editing = 'post';
          head.innerHTML = '';
          head.appendChild(composer({
            kinds: true, label: 'Speichern', placeholder: '', init: Object.assign({}, p, { images: pics[id] || [] }),
            onSubmit: async (v) => { await D.editPost(st.code, id, v); pics[id] = v.images; editing = null; drawHead(); },
            onCancel: () => { editing = null; drawHead(); },
          }));
          App.hydrateIcons(head);
        } else {
          // weitere Bilder noch nicht da: beim Speichern gingen sie sonst verloren
          const x = replies.find((y) => y.id === ed.dataset.edit);
          if (x && replyLoading(x)) { App.toast('Die Bilder laden noch – gleich nochmal versuchen'); return; }
          editing = ed.dataset.edit; drawReplies(); App.hydrateIcons(repEl);
        }
        return;
      }
      const del = e.target.closest('[data-del]');
      if (del) {
        const isPost = del.dataset.del === 'post';
        if (!(await App.confirm(isPost ? 'Diesen Beitrag und alle Antworten löschen?' : 'Diese Antwort löschen?'))) return;
        try {
          if (isPost) { await D.deletePost(st.code, id); saveDraft('r:' + id, ''); showList(); } else { const x = replies.find((y) => y.id === del.dataset.del); await D.deleteReply(st.code, id, del.dataset.del, x ? x.moreImages : 0); }
        } catch (x) { App.toast(OFFLINE); }
      }
    };

    ui.onPosts = () => { drawHead(); markSeen(id); };
    ui.onMembers = () => { drawHead(); if (!editing || editing === 'post') drawReplies(); };
    let unsubR = null;
    if (status === 'live') {
      unsubR = D.watchReplies(st.code, id, (list) => { replies = list; if (!editing || editing === 'post') drawReplies(); markSeen(id); }, () => {});
    }
    ui.cleanup = () => { if (unsubR) unsubR(); r.onclick = null; };
    drawHead();
    markSeen(id);
  };

  App.forum = { open, shrinkImage, close: () => { if (ui) ui.md.close(); }, state: () => st, inGroup: () => !!st.code, avatar: avatarOf, flame: flameOf, refreshDot }; // refreshDot: auch das „neu“ auf der Handy-Startseite

  // Im Hintergrund verbinden, damit der rote Punkt auch ohne Öffnen erscheint – nie, wenn das Gerät in keiner Gruppe ist
  if (typeof document !== 'undefined') window.addEventListener('load', () => { if (st.code && D.configured()) setTimeout(start, 3000); });
})(window.App = window.App || {});
