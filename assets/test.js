/* Test připravenosti – výpočet probíhá jen v prohlížeči, nic se neodesílá,
   dokud uživatel sám neodešle formulář s výsledkem. */
(function () {
  'use strict';
  var form = document.getElementById('quiz');
  var out = document.getElementById('vysledek');
  if (!form || !out) return;

  var BANDS = [
    { max: 40, title: 'Firma zatím stojí hlavně na vás.',
      text: 'To je u menších firem běžné – a dá se to změnit. Bez přípravy by ale předání nebo prodej byl těžký a cena nižší. Začněte tím, co předání brzdí nejvíc.' },
    { max: 70, title: 'Základ máte, mezery zbývají.',
      text: 'Část firmy už funguje i bez vás. Zbývající mezery jsou přesně to, na co se nástupce nebo kupec bude ptát – vyplatí se je zavřít dřív, než začnete jednat.' },
    { max: 100, title: 'Firma je na předání dobře připravená.',
      text: 'Máte náskok před většinou majitelů. Dalším krokem je ověřit detaily zvenku a připravit samotné předání nebo hledání kupce.' }
  ];

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var areas = {}, total = 0, max = 0;
    form.querySelectorAll('fieldset[data-area]').forEach(function (fs) {
      var a = fs.getAttribute('data-area');
      var v = fs.querySelector('input:checked');
      areas[a] = areas[a] || { s: 0, m: 0 };
      areas[a].s += v ? +v.value : 0; areas[a].m += 2;
      total += v ? +v.value : 0; max += 2;
    });
    var pct = Math.round(total / max * 100);
    var band = BANDS.filter(function (b) { return pct <= b.max; })[0];

    out.querySelector('[data-score]').textContent = pct;
    out.querySelector('[data-meter]').style.setProperty('--p', pct + '%');
    out.querySelector('[data-title]').textContent = band.title;
    out.querySelector('[data-text]').textContent = band.text;

    var list = out.querySelector('[data-areas]');
    list.textContent = '';
    var parts = [];
    Object.keys(areas).forEach(function (a) {
      var p = Math.round(areas[a].s / areas[a].m * 100);
      parts.push(a + ' ' + p + ' %');
      var li = document.createElement('li');
      var name = document.createElement('span'); name.textContent = a;
      var m = document.createElement('div'); m.className = 'meter';
      var bar = document.createElement('span'); bar.style.setProperty('--p', p + '%'); m.appendChild(bar);
      var num = document.createElement('b'); num.textContent = p + ' %';
      li.append(name, m, num);
      list.appendChild(li);
    });
    out.querySelector('[data-summary]').value = 'Celkem ' + pct + ' % (' + parts.join(', ') + ')';
    out.hidden = false;
    out.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
  });
})();
