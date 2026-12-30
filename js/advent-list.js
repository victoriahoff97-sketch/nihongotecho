/* Nihongo Techō – Adventskalender zum Nachlesen: Reiter „Adventskalender“ unter Ausdrücke mit den Sätzen und Wörtern der Türchen.
   Auch das Übernehmen in Vokabeln/Ausdrücke liegt hier, der Kalender selbst (js/advent.js) nutzt dieselben Funktionen. */
'use strict';
(function (App) {
  const L = App.adventLogic, A = App.adventList = { NAME: 'Adventskalender' };
  A.count = (d = new Date()) => L.listed(d);
  A.hasVocab = (w) => App.itemsOf('vocab').find((v) => (v.kana || '') === w.kana && (v.kanji || '') === (w.kanji || ''));
  A.hasPhrase = (D) => App.itemsOf('phrase').find((p) => L.plain(p.jp || '') === L.plain(D.jp));
  A.takeWord = (n, onSaved) => {
    const D = L.DOORS[n - 1], w = D.word;
    App.editItem({ type: 'vocab', single: true, title: 'Aus dem Adventskalender', defaults: { kana: w.kana, kanji: w.kanji, de: w.de, pos: w.pos, source: 'Adventskalender', tags: ['adventskalender'], examples: [{ jp: D.jp, de: D.de }] }, onSaved });
  };
  A.takePhrase = (n, onSaved) => {
    const D = L.DOORS[n - 1];
    App.editItem({ type: 'phrase', single: true, title: 'Aus dem Adventskalender', defaults: { jp: D.jp, de: D.de, note: D.note, group: D.proverb ? 'Sprichwörter' : 'Redewendungen', source: 'Adventskalender', tags: ['adventskalender'] }, onSaved });
  };

  // Türchen passend zur Suche: Schreibung, Lesung oder Deutsch (Satz und Wort)
  A.match = (n, f) => {
    const s = App.jp.toHira(String(f || '')).toLowerCase().trim();
    if (!s) return true;
    const D = L.DOORS[n - 1], w = D.word;
    return [L.plain(D.jp), App.jp.kana(D.jp), D.de, w.kanji, w.kana, w.de].some((x) => App.jp.toHira(String(x || '')).toLowerCase().includes(s));
  };
  // f = Suchtext; fresh = nur Türchen, deren Satz noch nicht übernommen ist (in „Alle Gruppen“, sonst stünde er doppelt da)
  A.pick = ({ f = '', fresh = false, d } = {}) => Array.from({ length: A.count(d) }, (_, i) => i + 1).filter((n) => A.match(n, f) && !(fresh && A.hasPhrase(L.DOORS[n - 1])));

  const row = (n) => {
    const { esc, icon, jp: JP } = App, D = L.DOORS[n - 1], w = D.word, v = A.hasVocab(w), p = A.hasPhrase(D);
    return `<div class="adv-li"><span class="adv-li-n" title="${esc(L.dateText(n))}">${esc(L.label(n))}</span>
      <div class="adv-li-main"><div class="adv-li-jp" lang="ja">${JP.ruby(D.jp)}${App.speakBtn(D.jp)}</div><b>${esc(D.de)}</b><div class="small muted">${esc(D.note)}</div></div>
      <div class="adv-li-word"><span lang="ja">${w.kanji ? JP.wordRuby(w) : esc(w.kana)}</span><span class="small">${esc(w.de)}</span></div>
      <div class="adv-li-acts">${v ? `<a class="btn btn-sm btn-ghost" href="${App.link(v)}">${icon('check')} In Vokabeln</a>` : `<button type="button" class="btn btn-sm" data-advl-word="${n}" title="Wort in deine Vokabeln übernehmen">${icon('plus')} Vokabel</button>`}
        ${p ? `<a class="btn btn-sm btn-ghost" href="${App.link(p)}">${icon('check')} In Ausdrücken</a>` : `<button type="button" class="btn btn-sm" data-advl-phrase="${n}" title="Satz in deine Ausdrücke übernehmen">${icon('plus')} Ausdruck</button>`}</div></div>`;
  };
  A.card = (o = {}) => {
    const ns = A.pick(o), left = L.DOORS.length - A.count();
    if (!ns.length) return '';
    return `<div class="card" style="margin-bottom:16px"><h3 style="margin:0 0 4px">${A.NAME} <span class="badge">${ns.length}</span></h3>
      <p class="small muted" style="margin:0 0 6px">Sätze und Wörter aus den Türchen. Was du behalten willst, übernimmst du in deine Vokabeln oder Ausdrücke, dann wird es auch abgefragt.${left && !o.f ? ' Bis 6. Januar kommt jeden Tag eins dazu.' : ''}</p>
      ${ns.map(row).join('')}</div>`;
  };
  A.bind = (root) => root.querySelectorAll('[data-advl-word], [data-advl-phrase]').forEach((b) => {
    const again = () => App.render(true);
    b.onclick = () => (b.dataset.advlWord ? A.takeWord(+b.dataset.advlWord, again) : A.takePhrase(+b.dataset.advlPhrase, again));
  });
})(window.App = window.App || {});
