/* Nihongo Techō – Hör-Kette „今日のリスニング“: jedes Video und jede Teppei-Folge am Stück (reine Logik) */
'use strict';
(function (App) {
  const L = App.listening = App.listening || {};

  // Alle Stücke der Kette in Reihenfolge: erst die Videos, dann die Teppei-Folgen – jedes ganz (Wunsch 2026-12-26)
  L.build = (data) => {
    const out = [];
    for (const v of data.videos) out.push({ kind: 'video', id: v.id, title: v.t, s: v.s });
    for (const [n, t, a, s] of data.teppei) out.push({ kind: 'audio', n, title: `Teppei #${n}`, sub: t, url: data.audioBase + a, s });
    return out;
  };

  // Bis 2026-12-26 waren Videos über 7½ Minuten in Teile von etwa 5 Minuten zerlegt und settings.listenPos zählte diese Teile.
  // Nur noch zum Umrechnen alter Stände: Anfangssekunden der damaligen Teile eines Videos
  L.oldParts = (s) => {
    if (s <= 450) return [0];
    const n = Math.max(2, Math.round(s / 300));
    return Array.from({ length: n }, (_, i) => Math.round((s * i) / n));
  };
  // Alte Position (+ gemerkte Stelle) → { pos, at } in ganzen Videos; mitten in einem Video geht es ab dem damaligen Teil weiter
  L.fromParts = (data, oldPos, oldAt) => {
    const saved = oldAt && oldAt.pos === oldPos && oldAt.t > 0 ? oldAt.t : 0;
    let left = oldPos;
    for (let i = 0; i < data.videos.length; i++) {
      const starts = L.oldParts(data.videos[i].s);
      if (left < starts.length) {
        const t = saved || starts[left];
        return { pos: i, at: t ? { pos: i, t } : null };
      }
      left -= starts.length;
    }
    const pos = data.videos.length + left;
    return { pos, at: saved ? { pos, t: saved } : null };
  };
  // Aktueller Stand aus den Einstellungen: listenEp zählt ganze Stücke; fehlt es noch (alter Stand, altes Backup), aus listenPos umrechnen
  L.state = (settings, data = (typeof window !== 'undefined' && window.LISTENING_DATA) || null) => {
    if (settings.listenEp != null) return { pos: settings.listenEp, at: settings.listenAt || null };
    const old = settings.listenPos || 0;
    return data ? L.fromParts(data, old, settings.listenAt) : { pos: old, at: null };
  };

  let cache = null;
  L.all = () => cache || (cache = (typeof window !== 'undefined' && window.LISTENING_DATA) ? L.build(window.LISTENING_DATA) : []);
  L.at = (pos) => L.all()[pos] || null;
  L.total = () => L.all().length;

  const mmss = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  L.mmss = mmss;
  // Überschrift und Zusatzzeile für Kachel und Fenster
  L.head = (p) => p.title;
  L.source = (p) => (p.kind === 'video' ? 'Chienowa Japanese' : 'Nihongo con Teppei');
  // Teppei-Folgen ohne Längenangabe im Feed: ca. 4 Minuten
  L.minutes = (p) => (p.s ? Math.max(1, Math.round(p.s / 60)) : 4);
  L.detail = (p) => (p.kind === 'audio' ? p.sub : `ganzes Video, ${mmss(p.s)}`);
  // Gemerkte Stelle ({ pos, t }: Stück und Sekunde im Video bzw. in der Folge) – nur gültig für dasselbe Stück,
  // nicht ganz am Anfang und nicht kurz vor dem Ende (dann lieber von vorn bzw. fertig)
  L.resume = (p, pos, saved) => {
    if (!p || !saved || saved.pos !== pos || !(saved.t > 0)) return 0;
    const t = Math.floor(saved.t);
    return t > 5 && t < (p.s || Infinity) - 5 ? t : 0;
  };
  L.embedUrl = (p, at = 0) => `https://www.youtube-nocookie.com/embed/${p.id}?start=${at}&rel=0&playsinline=1&enablejsapi=1&cc_load_policy=0`;
  L.watchUrl = (p, at = 0) => `https://www.youtube.com/watch?v=${p.id}${at ? `&t=${at}s` : ''}`;
  // Seite „Hören“: Art eines Stücks (die Videos kommen vom Build schon in dieser Reihenfolge) und Gruppen der Kette
  L.groupOf = (p) => {
    if (p.kind === 'audio') return 'teppei';
    if (/^Start here/.test(p.title)) return 'intro';
    if (/^Basics \d/.test(p.title)) return 'basics';
    if (/^Slice of Life/.test(p.title)) return 'slice';
    if (/^Talking about a thing/.test(p.title)) return 'thing';
    return 'rest';
  };
  const GROUP_LABEL = { intro: 'Einführung', basics: 'Basics', slice: 'Slice of Life', thing: 'Talking about a thing', rest: 'Weitere Chienowa-Videos' };
  L.TEPPEI_BLOCK = 100;
  // [{ key, label, from, to }] – to exklusiv; aufeinanderfolgende Stücke derselben Art bilden eine Gruppe, Teppei in Blöcken zu 100
  L.groups = (all) => {
    const out = [];
    all.forEach((p, i) => {
      const key = L.groupOf(p);
      const last = out[out.length - 1];
      const full = key === 'teppei' && last && last.key === 'teppei' && last.to - last.from >= L.TEPPEI_BLOCK;
      if (last && last.key === key && !full) last.to = i + 1;
      else out.push({ key, label: GROUP_LABEL[key] || '', from: i, to: i + 1 });
    });
    for (const g of out) if (g.key === 'teppei') g.label = `Nihongo con Teppei #${all[g.from].n}–${all[g.to - 1].n}`;
    return out;
  };
  L.groupIndexOf = (groups, pos) => groups.findIndex((g) => pos >= g.from && pos < g.to);

  // Etappen-Leiste oben auf der Seite „Hören“: je Chienowa-Art eine Etappe, Teppei als eine einzige.
  // open = Gruppe, die ein Tipp auf die Etappe aufklappt (die mit der Position, sonst die erste)
  const STAGE_SHORT = { intro: 'Intro', basics: 'Basics', slice: 'Slice of Life', thing: 'Talking', rest: 'Weitere', teppei: 'Teppei' };
  L.stages = (groups, pos) => {
    const out = [];
    groups.forEach((g, gi) => {
      const last = out[out.length - 1];
      if (last && last.key === g.key) last.to = g.to;
      else out.push({ key: g.key, short: STAGE_SHORT[g.key] || g.label, label: g.key === 'teppei' ? 'Nihongo con Teppei' : g.label, from: g.from, to: g.to, open: gi });
      if (pos >= g.from && pos < g.to) out[out.length - 1].open = gi;
    });
    for (const s of out) {
      s.total = s.to - s.from;
      s.done = Math.min(s.total, Math.max(0, pos - s.from));
    }
    return out;
  };

  // Ringe auf der Seite „Hören“: gehörte Minuten (alles vor der Position, dazu das Gehörte bis zur
  // gemerkten Sekunde t im aktuellen Stück) und Gesamtminuten je Quelle
  L.progress = (all, pos, t = 0) => {
    const out = { chienowa: { done: 0, total: 0 }, teppei: { done: 0, total: 0 } };
    all.forEach((p, i) => {
      const o = out[p.kind === 'video' ? 'chienowa' : 'teppei'];
      const m = L.minutes(p);
      o.total += m;
      if (i < pos) o.done += m;
      else if (i === pos) o.done += Math.min(m, Math.floor(t / 60));
    });
    return out;
  };
  // Angefangen zeigt mindestens 1 %, 100 % erst, wenn wirklich alles gehört ist
  L.pct = (done, total) => (!total || !done ? 0 : done >= total ? 100 : Math.min(99, Math.max(1, Math.round((done / total) * 100))));
  L.dur = (min) => (min < 60 ? `${min} Min.` : `${Math.round(min / 60)} Std.`);
  // „3 von 17 Std.“, „40 Min. von 17 Std.“, „0 von 107 Std.“ – die Einheit nur einmal, wenn beide gleich sind
  L.durOf = (done, total) => {
    const a = L.dur(done), b = L.dur(total);
    return !done || a.split(' ')[1] === b.split(' ')[1] ? `${a.split(' ')[0]} von ${b}` : `${a} von ${b}`;
  };

  // Was danach kommt (kurz), z. B. für den Hinweis beim Wechsel zu Teppei
  L.nextHint = (pos) => {
    const p = L.at(pos), q = L.at(pos + 1);
    if (!p || !q) return '';
    return p.kind !== q.kind ? 'danach geht es mit Teppei weiter' : '';
  };
})(window.App);
