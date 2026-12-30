/* Nihongo Techō – Einfügen aus dem Netz: kopierter Text soll aussehen wie selbst getippt. Webseiten geben beim Kopieren
   ihre Schriftfarbe, ihren Hintergrund und ihre Schriftart mit – im Dunkelmodus stand der Text dann dunkel auf dunkel. */
'use strict';
(function (App) {
  const P = App.pasteLogic = {};
  // Was der Seite gehört, nicht dem Inhalt: Farben, Schriftart und -größe (Fett, Kursiv, Unterstrichen bleiben)
  const FOREIGN = /^(color|background(-.+)?|font|font-family|font-size|line-height|caret-color|-webkit-text-(fill-color|stroke.*)|text-shadow)$/i;
  // style-Text ohne fremdes Aussehen; '' = nichts übrig
  P.plainStyle = (style) => String(style || '').split(/;(?![^(]*\))/).map((x) => x.trim()).filter((x) => x && !FOREIGN.test(x.split(':')[0].trim())).join('; ');

  // Gespeicherte und eingefügte Inhalte: fremde Farben entfernen (heilt auch schon gespeicherte Einträge)
  P.strip = (root) => {
    root.querySelectorAll('[style], font, [bgcolor]').forEach((el) => {
      if (el.hasAttribute('style')) { const s = P.plainStyle(el.getAttribute('style')); if (s) el.setAttribute('style', s); else el.removeAttribute('style'); }
      ['color', 'face', 'size', 'bgcolor'].forEach((a) => { if (a !== 'size' || el.tagName === 'FONT') el.removeAttribute(a); });
    });
    return root;
  };

  const KEEP = new Set('P DIV BR B STRONG I EM U S SUB SUP MARK H1 H2 H3 H4 UL OL LI RUBY RT RP RB A BLOCKQUOTE TABLE THEAD TBODY TR TD TH IMG HR'.split(' '));
  const DROP = 'script, style, meta, link, title, iframe, object, embed, svg, button, input, select, textarea, noscript';
  const attrs = (el) => {
    if (el.tagName === 'A') return el.classList.contains('ref') && el.dataset.ref ? ['class', 'href', 'data-ref', 'contenteditable'] : ['href'];
    if (el.tagName === 'IMG') return ['src', 'alt'];
    if (el.tagName === 'TD' || el.tagName === 'TH') return ['colspan', 'rowspan'];
    return el.tagName === 'DIV' && el.className === 'box' ? ['class'] : []; // Merkkasten aus der App selbst
  };
  // Eingefügtes HTML auf den Inhalt eindampfen: Absätze, Fett, Listen, Furigana, Links und eigene Verweise bleiben
  P.tidy = (root) => {
    root.querySelectorAll(DROP).forEach((n) => n.remove());
    Array.from(root.querySelectorAll('*')).reverse().forEach((el) => {
      const fake = /^(B|STRONG)$/.test(el.tagName) && /font-weight:\s*(normal|[1-4]00)/i.test(el.getAttribute('style') || ''); // Google Docs packt alles in ein <b>
      const dead = el.tagName === 'A' && !/^(https?:|mailto:|#\/)/i.test(el.getAttribute('href') || '');
      if (!KEEP.has(el.tagName) || fake || dead) { el.replaceWith(...el.childNodes); return; }
      const ok = attrs(el);
      Array.from(el.attributes).forEach((a) => { if (!ok.includes(a.name)) el.removeAttribute(a.name); });
    });
    return root;
  };
})(window.App = window.App || {});
