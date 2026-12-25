// Ceník z jednoho zdroje: assets/data/cenik.json.
// Sekce <section data-cenik="rozjezd|rozvoj|nastupnictvi" hidden> se ukážou, jen když je v JSON "zverejnit": true,
// nebo když majitel v administraci (/admin/) zapne náhled. Náhled je uložen jen v jeho prohlížeči (localStorage).
(function () {
  var KEY = 'le-cenik-nahled';
  var nf = new Intl.NumberFormat('cs-CZ');
  function kc(n, mena) { return nf.format(Math.round(n)) + '\u00a0' + (mena || 'Kč'); }
  function pilotCena(c, d) { return Math.round(c * (1 - (d.pilot.sleva || 0) / 100) / 100) * 100; }
  function cenaText(s, d) {
    var m = d.mena;
    if (!s.cena) return 'zdarma';
    var t;
    if (s.typ === 'procento') t = nf.format(s.cena) + '\u00a0% z ceny' + (s.min ? ', min. ' + kc(s.min, m) : '');
    else if (s.typ === 'rozpeti' && s.cenaDo) t = nf.format(s.cena) + '–' + kc(s.cenaDo, m);
    else t = (s.typ === 'od' ? 'od ' : '') + kc(s.cena, m);
    if (s.jednotka) t += ' / ' + s.jednotka;
    return t;
  }
  // průměrná tržba za jednu jednotku plánu (pro controlling)
  function trzba(s, d, sPilotem) {
    var c = s.typ === 'procento' ? Math.max((s.cena / 100) * (s.hodnotaTransakce || 0), s.min || 0)
      : s.typ === 'rozpeti' && s.cenaDo ? (s.cena + s.cenaDo) / 2 : s.cena;
    if (sPilotem && d.pilot && d.pilot.aktivni && s.pilot && s.typ !== 'procento') c = pilotCena(c, d);
    return c || 0;
  }
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; }

  function render(d, nahled) {
    document.querySelectorAll('[data-cenik]').forEach(function (sec) {
      var kat = (d.kategorie || []).filter(function (k) { return k.id === sec.getAttribute('data-cenik'); })[0];
      var list = sec.querySelector('[data-cenik-list]');
      if (!kat || !list) return;
      list.textContent = '';
      kat.sluzby.forEach(function (s) {
        var row = el('div', 'cenik__row');
        var dt = el('dt'); dt.appendChild(el('b', null, s.nazev)); if (s.popis) dt.appendChild(el('span', null, s.popis));
        var dd = el('dd', null, cenaText(s, d));
        if (d.pilot && d.pilot.aktivni && s.pilot && s.cena && s.typ !== 'procento') {
          var p = s.typ === 'rozpeti' && s.cenaDo ? nf.format(pilotCena(s.cena, d)) + '–' + kc(pilotCena(s.cenaDo, d), d.mena) : (s.typ === 'od' ? 'od ' : '') + kc(pilotCena(s.cena, d), d.mena);
          dd.appendChild(el('small', null, 'pilotně ' + p + (s.jednotka ? ' / ' + s.jednotka : '')));
        }
        row.appendChild(dt); row.appendChild(dd); list.appendChild(row);
      });
      var note = sec.querySelector('[data-cenik-note]');
      if (note) note.textContent = [d.poznamka, d.dph, d.pilot && d.pilot.aktivni ? d.pilot.text : ''].filter(Boolean).join(' ');
      sec.hidden = false;
    });
    if (nahled && !document.querySelector('.cenik-nahled')) {
      var b = el('div', 'cenik-nahled');
      b.appendChild(el('span', null, 'Náhled ceníku – vidíte ho jen vy v tomto prohlížeči.'));
      var x = el('button', 'link', 'Ukončit náhled'); x.type = 'button';
      x.addEventListener('click', function () { localStorage.removeItem(KEY); location.reload(); });
      b.appendChild(x); document.body.appendChild(b);
    }
  }

  function nahled() { try { var s = localStorage.getItem(KEY); return s ? JSON.parse(s) : null; } catch (e) { return null; } }
  function load() {
    var src = document.querySelector('script[src*="cenik.js"]');
    var url = src ? src.src.replace(/cenik\.js.*$/, 'data/cenik.json') : '/assets/data/cenik.json';
    return fetch(url, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); });
  }

  window.LECenik = { KEY: KEY, kc: kc, cenaText: cenaText, pilotCena: pilotCena, trzba: trzba, load: load, render: render };

  if (document.querySelector('[data-cenik]')) {
    var n = nahled();
    if (n) render(n, true);
    else load().then(function (d) { if (d.zverejnit) render(d, false); }).catch(function () {});
  }
})();
