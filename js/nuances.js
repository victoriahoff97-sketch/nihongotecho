/* Nihongo Techō – Der feine Unterschied: Kasten an Vokabel, Ausdruck und Gruppe, Zeile im ⇄-Fenster
   und die Übung „Was passt?“ (#/ueben/unterschied). Ändert nie den Lernstand.
   Texte: js/nuance-data.js · Logik: js/nuance-logic.js */
'use strict';
(function (App) {
  const { esc, icon } = App;
  const JP = App.jp;
  const S = App.store;
  const N = App.nuance;
  const ROUND = 8;
  const SWAP = [['no', 'nicht austauschbar'], ['mid', 'nur manchmal austauschbar'], ['ok', 'meist austauschbar']];
  const swapBadge = (n) => `<span class="nu-swap ${SWAP[n][0]}">${SWAP[n][1]}</span>`;

  const status = (id) => App.vocabStatus(id);
  const learned = (it) => !!it && status(it.id) !== 'unchecked';
  const rank = (it) => ({ known: 2, learn: 1 }[status(it.id)] || 0);
  const pool = () => App.itemsOf('vocab').concat(App.itemsOf('phrase'));
  const questions = (groups) => N.questions(groups, pool(), status);

  // Lücke gefüllt: „beides geht“ zeigt beide Wörter
  const filled = (x) => {
    const [pre, post] = x.q.jp.split('＿');
    const mid = x.q.ok === 2 ? `${JP.ruby(N.form(x, 0))} / ${JP.ruby(N.form(x, 1))}` : JP.ruby(N.form(x, x.q.ok));
    return `${JP.ruby(pre)}<mark class="nu-fill">${mid}</mark>${JP.ruby(post)}`;
  };

  // Kasten zu einer Gruppe. it = das Wort, auf dessen Seite man gerade ist (ohne: im Reiter „Gleiche Bedeutung“)
  const boxHtml = (g, it) => {
    const cur = it ? g.w.findIndex((w) => N.matches(w, it)) : -1;
    const map = N.index(pool(), rank);
    const rows = g.w.map((w, k) => ({ w, k })).sort((a, b) => (b.k === cur) - (a.k === cur) || a.k - b.k).map(({ w, k }) => {
      const own = N.itemOf(w, map, rank);
      const name = `<span lang="ja">${JP.ruby(w.jp)}</span>`;
      return `<div class="nu-row${k === cur ? ' cur' : ''}"><div class="nu-word">${own && k !== cur ? `<a href="${App.link(own)}" title="Eintrag öffnen">${name}</a>` : name}</div>
        <div><div>${JP.ruby(w.d)}</div>${k === cur ? '<span class="small muted">Du bist hier</span>' : cur >= 0 ? swapBadge(N.swap(g, cur, k)) : ''}</div></div>`;
    }).join('');
    // Ohne aktuelles Wort: austauschbar je Paar
    const pairs = [];
    if (cur < 0) for (let a = 0; a < g.w.length; a++) for (let b = a + 1; b < g.w.length; b++) pairs.push(`<span class="nu-pair"><b lang="ja">${esc(JP.plain(g.w[a].jp))} ⇄ ${esc(JP.plain(g.w[b].jp))}</b> ${swapBadge(N.swap(g, a, b))}</span>`);
    const n = questions([g]).length;
    return `<div class="card nu-box sec-vocab"><div class="nu-head">Der feine Unterschied: ${esc(g.t)}</div>
      ${rows}${pairs.length ? `<div class="nu-pairs">${pairs.join('')}</div>` : ''}
      <div class="nu-exs">${N.examples(g).map((x) => `<div><div class="jp-s" lang="ja">${filled(x)}</div><div class="small muted">${esc(x.q.de)} ${x.q.ok === 2 ? 'Beides geht.' : `Nur ${esc(JP.plain(N.form(x, x.q.ok)))}.`}</div></div>`).join('')}</div>
      ${g.n ? `<div class="small">${JP.ruby(g.n)}</div>` : ''}
      <div class="row nu-foot">${n ? `<a class="btn btn-sm btn-sec" href="#/ueben/unterschied?g=${esc(g.id)}">${icon('practice')} Unterschied üben</a>` : '<span class="small muted">Üben kannst du das, sobald zwei dieser Wörter in deiner Lernschlange sind.</span>'}</div></div>`;
  };

  // Detailseite von Vokabel und Ausdruck
  App.nuanceBox = (it) => N.groupsOf(it).map((g) => boxHtml(g, it)).join('');
  // Reiter „Gleiche Bedeutung“: Erklärungen, zu denen mindestens zwei Wörter der Gruppe gehören
  App.nuanceForItems = (items) => App.NUANCES.filter((g) => g.w.filter((w) => items.some((it) => N.matches(w, it))).length > 1).map((g) => boxHtml(g, null)).join('');
  // ⇄-Fenster: nur, wenn beide Wörter in einer Gruppe stehen
  App.nuancePairHtml = (x, y) => {
    const p = N.pairOf(x, y);
    if (!p) return '';
    const line = (w) => `<div><b lang="ja">${esc(JP.plain(w.jp))}</b> ${JP.ruby(w.d)}</div>`;
    return `<div class="nu-cmp">${swapBadge(p.swap)}${line(p.g.w[p.a])}${line(p.g.w[p.b])}</div>`;
  };
  App.nuanceCount = () => questions(App.NUANCES).length;

  // =========================================================
  // Übung „Was passt?“: nur a · nur b · beides geht
  // =========================================================
  let kept = null; // angefangene Runde, solange man woanders nachschaut (nur im Speicher)

  App.route('/ueben/unterschied', (view, p, query) => {
    const one = App.NUANCES.find((g) => g.id === query.g);
    const all = questions(one ? [one] : App.NUANCES);
    const hash = location.hash;
    view.innerHTML = `<div class="sec-vocab ${App.furiClass()}"><div class="crumbs">${App.backCrumb()} › Was passt?</div>
      <div class="page-head"><div class="titles"><h1>Was passt? <span class="jp-title">使い分け</span></h1>
        <p>${one ? `Der feine Unterschied: ${esc(one.t)}.` : 'Ähnliche Wörter auseinanderhalten.'} Gefragt werden nur Wörter, die in deiner Lernschlange sind oder die du schon kannst. An deinem Lernstand ändert das nichts.</p></div></div>
      <div data-stage></div></div>`;
    const stage = view.querySelector('[data-stage]');
    if (!all.length) {
      kept = null;
      stage.innerHTML = `<div class="card"><p style="margin-top:0">${one ? 'Dafür müssen mindestens zwei dieser Wörter in deiner Lernschlange sein.' : 'Noch keine Fragen: Dafür müssen zwei ähnliche Wörter in deiner Lernschlange sein, zum Beispiel <span lang="ja">横</span> und <span lang="ja">隣</span>.'}</p>
        <div class="row">${App.backBtn()}<a class="btn" href="#/bedeutung">Gleiche Bedeutung ansehen</a></div></div>`;
      return;
    }
    // Zurück auf die angefangene Runde – außer ein Wort ist inzwischen nicht mehr in der Lernschlange
    const back = kept && kept.hash === hash && kept.list.every((x) => all.some((y) => y.id === x.id)) ? kept : null;
    kept = null;
    run(stage, back ? back.list : N.round(all, ROUND, S.settings.nuanceSeen || {}, App.shuffle), back, hash);
  });

  function run(stage, list, back, hash) {
    let i = back ? back.i : 0, right = back ? back.right : 0, key = null;
    const missed = back ? back.missed : [];
    App.onLeave(() => { kept = i > 0 && i < list.length ? { hash, list, i, right, missed } : null; });
    const onKey = (e) => {
      if ((e.target.matches && e.target.matches('input, textarea')) || e.ctrlKey || e.metaKey || e.altKey) return;
      if (key && key(e)) e.preventDefault();
    };
    document.addEventListener('keydown', onKey);
    App.onLeave(() => document.removeEventListener('keydown', onKey));

    const end = () => {
      key = null;
      const n = list.length;
      stage.innerHTML = `<div class="ex-card"><div class="card pad-lg" style="text-align:center"><div class="score-ring">${right} / ${n}</div>
        <h2>${right === n ? '完璧！ Perfekt!' : right > n / 2 ? 'よくできました！' : 'がんばって！ Dranbleiben!'}</h2>
        ${missed.length ? `<div class="section-title">Zum Wiederholen</div><div class="stack" style="text-align:left">${missed.map((x) => `<div class="example"><div class="grow"><div class="jp-s" lang="ja">${filled(x)}</div><div class="de-s">${JP.ruby(x.q.why)}</div></div></div>`).join('')}</div>` : ''}
        <div class="row" style="justify-content:center;margin-top:16px">${App.backBtn('Fertig')}<button class="btn btn-primary" data-again>Neue Runde</button></div></div></div>`;
      stage.querySelector('[data-again]').onclick = () => App.render();
    };

    const show = () => {
      if (i >= list.length) return end();
      const x = list[i];
      const word = (k) => `nur <span lang="ja">${JP.ruby(N.form(x, k))}</span>`;
      const [pre, post] = x.q.jp.split('＿');
      stage.innerHTML = `<div class="ex-card"><div class="row between small muted" style="margin-bottom:8px"><span>Frage ${i + 1} / ${list.length}</span></div>
        <div class="progress" style="margin-bottom:10px"><i style="width:${(i / list.length) * 100}%"></i></div>
        <div class="card pad-lg nu-card">
          <div class="ex-prompt jp" lang="ja" data-jp>${JP.ruby(pre)}<span class="drill-gap">＿＿＿</span>${JP.ruby(post)}</div>
          <div class="muted" style="margin:-6px 0 14px">${esc(x.q.de)}</div>
          <div class="nu-opts">${[word(0), word(1), 'beides geht'].map((h, k) => `<button class="conj-opt" data-k="${k}"><kbd>${k + 1}</kbd>${h}</button>`).join('')}</div>
          <div class="row" data-showrow style="margin-top:12px"><button class="btn btn-ghost" data-show title="Im Kopf gelöst? Lösung ansehen und selbst einstufen">Lösung zeigen</button></div>
          <div data-sol aria-live="polite"></div></div></div>`;
      const opts = [...stage.querySelectorAll('[data-k]')], sol = stage.querySelector('[data-sol]');
      let open = false, done = false;
      const next = (ok) => { if (done) return; done = true; if (ok) right++; else missed.push(x); i++; show(); };
      const reveal = (pick) => {
        open = true;
        App.saveSettings({ nuanceSeen: Object.assign({}, S.settings.nuanceSeen, { [x.id]: Date.now() }) }, { silent: true });
        opts.forEach((b, k) => { b.disabled = true; b.classList.toggle('ok', k === x.q.ok); b.classList.toggle('no', k === pick && k !== x.q.ok); });
        stage.querySelector('[data-showrow]').hidden = true;
        stage.querySelector('[data-jp]').innerHTML = filled(x);
        const ok = pick === x.q.ok;
        const say = N.fill(x);
        sol.innerHTML = `<div class="solution">${pick == null ? '' : `<div class="verdict ${ok ? 'ok">✓ Richtig' : 'no">✗ Nicht ganz'}</div>`}
          <div style="margin-top:6px">${JP.ruby(x.q.why)} ${App.speakBtn(say)}</div>
          <div class="row" style="margin-top:14px">${pick == null
            ? '<button class="btn" style="background:var(--shu-soft)" data-res="0">✗ Hatte ich falsch</button><button class="btn" style="background:var(--matcha-soft)" data-res="1">✓ Hatte ich richtig</button>'
            : `<button class="btn btn-primary" data-res="${ok ? 1 : 0}">Weiter ${icon('next')}</button>`}</div></div>`;
        sol.querySelectorAll('[data-res]').forEach((b) => { b.onclick = () => next(b.dataset.res === '1'); });
        if (pick != null) sol.querySelector('[data-res]').focus({ preventScroll: true });
      };
      opts.forEach((b, k) => { b.onclick = () => { if (!open) reveal(k); }; });
      stage.querySelector('[data-show]').onclick = () => { if (!open) reveal(null); };
      key = (e) => {
        if (!open && /^[1-3]$/.test(e.key)) { reveal(+e.key - 1); return true; }
        const b = open && sol.querySelectorAll('[data-res]');
        if (b && b.length === 1 && (e.key === 'Enter' || e.key === ' ')) { b[0].click(); return true; }
        return false;
      };
    };
    show();
  }
})(window.App);
