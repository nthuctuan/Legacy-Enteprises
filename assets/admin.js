// Manažerská stránka /admin/: úprava ceníku (assets/data/cenik.json), plán, skutečnost, náklady a KPI.
// Vše se drží jen v localStorage tohoto prohlížeče. Na web jde pouze stažený cenik.json (bez plánu a skutečnosti).
(function () {
  var C = window.LECenik, KEY = 'le-admin';
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var TYPY = { pevna: 'pevná', od: 'od', rozpeti: 'rozpětí', procento: 'procento' };
  var PLAN = { 'rozjezd-konzultace': [24, 0], 'rozjezd-validace': [6, 5], 'rozjezd-plan': [4, 5], 'rozjezd-zalozeni': [6, 10], 'rozjezd-program': [18, 0], 'rozjezd-investor': [2, 0],
    'ai-konzultace': [24, 0], 'ai-audit': [6, 0], 'ai-pilot': [4, 15], 'ai-zavedeni': [1, 20], 'ai-skoleni': [6, 0], 'ai-sprava': [24, 25],
    'nast-rozhovor': [40, 0], 'diagnostika': [10, 5], 'oceneni': [4, 0], 'priprava': [24, 0], 'prodej': [1, 10], 'po-prevzeti': [2, 0] };
  var st;

  function defaults(cenik) {
    return { cenik: cenik, plan: {}, pilotVPlanu: false,
      naklady: [{ nazev: 'Účetnictví a daně', mesicne: 3000 }, { nazev: 'Software, web a nástroje', mesicne: 2000 }, { nazev: 'Telefon a internet', mesicne: 800 },
        { nazev: 'Pojištění odpovědnosti', mesicne: 1000 }, { nazev: 'Cestovné', mesicne: 2000 }, { nazev: 'Odměna jednatele', mesicne: 0 }],
      kpi: { konv1: 40, konv2: 29, akvizice: 60000, clvcac: 5, skLeady: 0, skKonz: 0, skSml: 0, skChurn: 0 } };
  }
  function ensurePlan() {
    st.cenik.kategorie.forEach(function (k) { k.sluzby.forEach(function (s) {
      if (!st.plan[s.id]) { var d = PLAN[s.id] || [0, 0]; st.plan[s.id] = { plan: d[0], skut: 0, naklady: d[1], hodnota: s.typ === 'procento' ? 5000000 : 0 }; }
    }); });
  }
  function save() { localStorage.setItem(KEY, JSON.stringify(st)); }
  function msg(t) { $('[data-msg]').textContent = t; }
  function num(v) { var n = parseFloat(String(v).replace(/\s/g, '').replace(',', '.')); return isFinite(n) ? n : 0; }
  function pct(v) { return isFinite(v) ? (Math.round(v * 1000) / 10).toLocaleString('cs-CZ') + ' %' : '–'; }
  function kc(v) { return isFinite(v) ? C.kc(v, st.cenik.mena) : '–'; }
  function get(path) { var o = path[0] === '_' ? st : st.cenik; return path.replace(/^_/, '').split('.').reduce(function (a, k) { return a == null ? a : a[k]; }, o); }
  function set(path, v) {
    var o = path[0] === '_' ? st : st.cenik, ks = path.replace(/^_/, '').split('.');
    ks.slice(0, -1).forEach(function (k) { o = o[k] = o[k] || {}; }); o[ks[ks.length - 1]] = v;
  }

  // ---------- tabulka služeb ----------
  function inp(attrs) {
    var e = document.createElement(attrs.tag || 'input');
    Object.keys(attrs).forEach(function (k) { if (k !== 'tag' && k !== 'value' && k !== 'checked') e.setAttribute(k, attrs[k]); });
    if (attrs.tag === 'select') Object.keys(TYPY).forEach(function (t) { var o = document.createElement('option'); o.value = t; o.textContent = TYPY[t]; e.appendChild(o); });
    if ('checked' in attrs) e.checked = attrs.checked; else if (attrs.value != null) e.value = attrs.value;
    return e;
  }
  function td(child, cls) { var c = document.createElement('td'); if (cls) c.className = cls; if (child != null) { if (typeof child === 'string') c.textContent = child; else c.appendChild(child); } return c; }
  function renderSluzby() {
    var t = $('[data-tbl="sluzby"]'); t.textContent = '';
    var head = ['Služba', 'Popis', 'Typ', 'Cena', 'Cena do / min.', 'Jednotka', 'Pilot', 'Hodnota obchodu', 'Plán (ks/rok)', 'Skutečnost', 'Náklady %', 'Tržba za ks', 'Plán tržeb', 'Skutečné tržby', ''];
    var thead = t.createTHead().insertRow();
    head.forEach(function (h, i) { var th = document.createElement('th'); th.textContent = h; if (i >= 3 && i !== 5 && i !== 6) th.className = 'num'; thead.appendChild(th); });
    var tb = t.createTBody();
    st.cenik.kategorie.forEach(function (k, ki) {
      var cr = tb.insertRow(); cr.className = 'cat'; var c = td(k.nazev); c.colSpan = head.length; cr.appendChild(c);
      k.sluzby.forEach(function (s, si) {
        var p = st.plan[s.id], r = tb.insertRow(), id = ki + '.' + si, n = s.nazev || 'nová služba';
        r.appendChild(td(inp({ 'data-s': id + '.nazev', value: s.nazev, class: 'w-name', 'aria-label': 'Název služby' })));
        r.appendChild(td(inp({ 'data-s': id + '.popis', value: s.popis || '', class: 'w-name', 'aria-label': 'Popis – ' + n })));
        r.appendChild(td(inp({ tag: 'select', 'data-s': id + '.typ', value: s.typ, 'aria-label': 'Typ ceny – ' + n })));
        r.appendChild(td(inp({ type: 'number', step: 100, 'data-s': id + '.cena', value: s.cena, class: 'w-num', 'aria-label': 'Cena – ' + n }), 'num'));
        var x2 = s.typ === 'procento' ? 'min' : 'cenaDo';
        r.appendChild(td(inp({ type: 'number', step: 100, 'data-s': id + '.' + x2, value: s[x2] || '', class: 'w-num', 'aria-label': (x2 === 'min' ? 'Minimum – ' : 'Cena do – ') + n }), 'num'));
        r.appendChild(td(inp({ 'data-s': id + '.jednotka', value: s.jednotka || '', 'aria-label': 'Jednotka – ' + n, placeholder: 'např. měsíc' })));
        r.appendChild(td(inp({ type: 'checkbox', 'data-s': id + '.pilot', checked: !!s.pilot, 'aria-label': 'Pilotní cena – ' + n })));
        r.appendChild(td(inp({ type: 'number', step: 100000, 'data-p': s.id + '.hodnota', value: p.hodnota || '', class: 'w-num', 'aria-label': 'Průměrná hodnota obchodu – ' + n }), 'num'));
        r.appendChild(td(inp({ type: 'number', step: 1, min: 0, 'data-p': s.id + '.plan', value: p.plan, class: 'w-num', 'aria-label': 'Plán kusů za rok – ' + n }), 'num'));
        r.appendChild(td(inp({ type: 'number', step: 1, min: 0, 'data-p': s.id + '.skut', value: p.skut, class: 'w-num', 'aria-label': 'Skutečnost kusů – ' + n }), 'num'));
        r.appendChild(td(inp({ type: 'number', step: 1, min: 0, max: 100, 'data-p': s.id + '.naklady', value: p.naklady, class: 'w-num', 'aria-label': 'Přímé náklady v procentech – ' + n }), 'num'));
        ['unit', 'rev', 'skrev'].forEach(function (f) { var c = td('', 'num'); c.setAttribute('data-calc', s.id + '.' + f); r.appendChild(c); });
        var del = document.createElement('button'); del.type = 'button'; del.className = 'link'; del.textContent = 'Odebrat'; del.setAttribute('data-del', id); del.setAttribute('aria-label', 'Odebrat službu ' + n);
        r.appendChild(td(del));
      });
      var ar = tb.insertRow(), add = document.createElement('button'); add.type = 'button'; add.className = 'link'; add.textContent = '+ přidat službu'; add.setAttribute('data-add', ki);
      var ac = td(add); ac.colSpan = head.length; ar.appendChild(ac);
    });
    var f = t.createTFoot().insertRow(); var l = td('Celkem'); l.colSpan = 12; f.appendChild(l);
    ['rev', 'skrev'].forEach(function (x) { var c = td('', 'num'); c.setAttribute('data-calc', 'tot.' + x); f.appendChild(c); }); f.appendChild(td(''));
  }
  function renderNaklady() {
    var t = $('[data-tbl="naklady"]'); t.textContent = '';
    var h = t.createTHead().insertRow(); ['Položka', 'Měsíčně', 'Ročně', ''].forEach(function (x, i) { var th = document.createElement('th'); th.textContent = x; if (i === 1 || i === 2) th.className = 'num'; h.appendChild(th); });
    var tb = t.createTBody();
    st.naklady.forEach(function (n, i) {
      var r = tb.insertRow();
      r.appendChild(td(inp({ 'data-n': i + '.nazev', value: n.nazev, class: 'w-name', 'aria-label': 'Název nákladu' })));
      r.appendChild(td(inp({ type: 'number', step: 100, 'data-n': i + '.mesicne', value: n.mesicne, class: 'w-num', 'aria-label': 'Měsíčně – ' + n.nazev }), 'num'));
      var c = td('', 'num'); c.setAttribute('data-calc', 'n.' + i); r.appendChild(c);
      var d = document.createElement('button'); d.type = 'button'; d.className = 'link'; d.textContent = 'Odebrat'; d.setAttribute('data-ndel', i); r.appendChild(td(d));
    });
    var ar = tb.insertRow(), add = document.createElement('button'); add.type = 'button'; add.className = 'link'; add.textContent = '+ přidat náklad'; add.setAttribute('data-nadd', '');
    var ac = td(add); ac.colSpan = 4; ar.appendChild(ac);
    var f = t.createTFoot().insertRow(); f.appendChild(td('Celkem'));
    ['nm', 'ny'].forEach(function (x) { var c = td('', 'num'); c.setAttribute('data-calc', 'tot.' + x); f.appendChild(c); }); f.appendChild(td(''));
  }

  // ---------- výpočty ----------
  function kpi(dl, items) {
    dl.textContent = '';
    items.forEach(function (it) {
      var d = document.createElement('div'), dt = document.createElement('dt'), dd = document.createElement('dd');
      dt.textContent = it[0]; dd.textContent = it[1]; if (it[3]) dd.className = it[3];
      if (it[2]) { var s = document.createElement('small'); s.textContent = it[2]; dd.appendChild(s); }
      d.appendChild(dt); d.appendChild(dd); dl.appendChild(d);
    });
  }
  function calc() {
    var setC = function (k, v) { var e = $('[data-calc="' + k + '"]'); if (e) e.textContent = v; };
    var rev = 0, sk = 0, direct = 0, zak = 0, cats = [];
    st.cenik.kategorie.forEach(function (k) {
      var cr = 0;
      k.sluzby.forEach(function (s) {
        var p = st.plan[s.id], u = C.trzba(Object.assign({}, s, { hodnotaTransakce: p.hodnota }), st.cenik, st.pilotVPlanu);
        var r = u * p.plan, rs = u * p.skut;
        rev += r; sk += rs; cr += r; direct += r * p.naklady / 100;
        if (s.cena > 0 && s.jednotka !== 'měsíc') zak += p.plan;
        setC(s.id + '.unit', kc(u)); setC(s.id + '.rev', kc(r)); setC(s.id + '.skrev', kc(rs));
      });
      cats.push([k.nazev, cr]);
    });
    var nm = st.naklady.reduce(function (a, n, i) { setC('n.' + i, kc(n.mesicne * 12)); return a + n.mesicne; }, 0);
    var fy = nm * 12, akv = st.kpi.akvizice, prisp = rev - direct, zisk = prisp - fy - akv;
    var bez = rev > 0 && prisp > 0 ? (fy + akv) / (prisp / rev) : NaN;
    setC('tot.rev', kc(rev)); setC('tot.skrev', kc(sk)); setC('tot.nm', kc(nm)); setC('tot.ny', kc(fy));
    kpi($('[data-out="kpis"]'), [
      ['Plán tržeb', kc(rev), 'měsíčně ' + kc(rev / 12)],
      ['Přímé náklady zakázek', kc(direct)],
      ['Příspěvek na úhradu', kc(prisp), rev ? pct(prisp / rev) + ' z tržeb' : ''],
      ['Fixní náklady', kc(fy), 'měsíčně ' + kc(nm)],
      ['Získání klientů', kc(akv)],
      ['Zisk před zdaněním', kc(zisk), rev ? 'marže ' + pct(zisk / rev) : '', zisk >= 0 ? 'ok' : 'bad'],
      ['Bod zvratu (tržby)', kc(bez), isFinite(bez) ? 'měsíčně ' + kc(bez / 12) : 'příspěvek nepokryje náklady'],
      ['Skutečné tržby', kc(sk), rev ? 'plnění plánu ' + pct(sk / rev) : '']
    ]);
    var max = Math.max.apply(null, cats.map(function (c) { return c[1]; }).concat([1])), bars = $('[data-out="bars"]'); bars.textContent = '';
    cats.forEach(function (c) {
      var d = document.createElement('div'), a = document.createElement('span'), b = document.createElement('i'), v = document.createElement('span');
      a.textContent = c[0]; b.style.width = (c[1] / max * 100) + '%'; v.textContent = kc(c[1]); v.className = 'num';
      d.appendChild(a); d.appendChild(b); d.appendChild(v); bars.appendChild(d);
    });
    var K = st.kpi, konz = zak / (K.konv2 / 100), leady = konz / (K.konv1 / 100), cac = zak ? akv / zak : NaN, clv = zak ? prisp / zak : NaN, ratio = clv / cac;
    var a1 = K.skLeady ? K.skKonz / K.skLeady : NaN, a2 = K.skKonz ? K.skSml / K.skKonz : NaN, ch = K.skSml ? K.skChurn / K.skSml : NaN;
    kpi($('[data-out="funnel"]'), [
      ['Placené zakázky v plánu', String(Math.round(zak)), 'bez měsíčních služeb'],
      ['Potřebné konzultace', String(Math.ceil(konz || 0)), 'měsíčně ' + Math.ceil((konz || 0) / 12)],
      ['Potřebné kontakty', String(Math.ceil(leady || 0)), 'měsíčně ' + Math.ceil((leady || 0) / 12)],
      ['CAC – získání zakázky', kc(cac)],
      ['Příspěvek na zakázku', kc(clv), 'zjednodušené CLV'],
      ['CLV : CAC', isFinite(ratio) ? ratio.toLocaleString('cs-CZ', { maximumFractionDigits: 1 }) + ' : 1' : '–', 'cíl ' + K.clvcac + ' : 1', ratio >= K.clvcac ? 'ok' : 'bad'],
      ['Skutečná konverze kontakt → konzultace', pct(a1), 'cíl ' + K.konv1 + ' %', isFinite(a1) ? (a1 * 100 >= K.konv1 ? 'ok' : 'bad') : ''],
      ['Skutečná konverze konzultace → smlouva', pct(a2), 'cíl ' + K.konv2 + ' %', isFinite(a2) ? (a2 * 100 >= K.konv2 ? 'ok' : 'bad') : ''],
      ['Odchod klientů (churn)', pct(ch), 'cíl pod 20 %', isFinite(ch) ? (ch < 0.2 ? 'ok' : 'bad') : '']
    ]);
  }

  function renderAll() {
    document.querySelectorAll('[data-k]').forEach(function (e) { var v = get(e.getAttribute('data-k')); if (e.type === 'checkbox') e.checked = !!v; else e.value = v == null ? '' : v; });
    renderSluzby(); renderNaklady(); calc();
  }

  // ---------- události ----------
  document.addEventListener('input', function (e) {
    var t = e.target, v = t.type === 'checkbox' ? t.checked : t.type === 'number' ? num(t.value) : t.value, a;
    if ((a = t.getAttribute('data-k'))) set(a, v);
    else if ((a = t.getAttribute('data-s'))) {
      var q = a.split('.'), s = st.cenik.kategorie[q[0]].sluzby[q[1]]; s[q[2]] = v;
      if (q[2] === 'typ') { save(); renderSluzby(); calc(); return; }
    } else if ((a = t.getAttribute('data-p'))) { var w = a.split('.'); st.plan[w[0]][w[1]] = v; }
    else if ((a = t.getAttribute('data-n'))) { var z = a.split('.'); st.naklady[z[0]][z[1]] = v; }
    else return;
    save(); calc();
  });
  document.addEventListener('click', function (e) {
    var t = e.target, a;
    if ((a = t.getAttribute('data-add')) != null) {
      var id = 'sluzba-' + Date.now().toString(36);
      st.cenik.kategorie[a].sluzby.push({ id: id, nazev: 'Nová služba', popis: '', cena: 0, jednotka: '', typ: 'pevna', pilot: false });
      ensurePlan(); save(); renderSluzby(); calc();
    } else if ((a = t.getAttribute('data-del'))) {
      var q = a.split('.'); if (!confirm('Odebrat službu „' + st.cenik.kategorie[q[0]].sluzby[q[1]].nazev + '“?')) return;
      st.cenik.kategorie[q[0]].sluzby.splice(q[1], 1); save(); renderSluzby(); calc();
    } else if (t.hasAttribute('data-nadd')) { st.naklady.push({ nazev: 'Nová položka', mesicne: 0 }); save(); renderNaklady(); calc(); }
    else if ((a = t.getAttribute('data-ndel'))) { st.naklady.splice(a, 1); save(); renderNaklady(); calc(); }
    else if ((a = t.getAttribute('data-act'))) act(a);
  });

  function cleanCenik() {
    var c = JSON.parse(JSON.stringify(st.cenik));
    c.verze = new Date().toISOString().slice(0, 10);
    c.kategorie.forEach(function (k) { k.sluzby.forEach(function (s) {
      if (s.typ !== 'rozpeti') delete s.cenaDo; if (s.typ !== 'procento') delete s.min;
      if (!s.jednotka) s.jednotka = ''; s.pilot = !!s.pilot;
    }); });
    return c;
  }
  function download(name, data) {
    var a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2) + '\n'], { type: 'application/json' }));
    a.download = name; document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }
  function act(a) {
    if (a === 'nahled') { localStorage.setItem(C.KEY, JSON.stringify(cleanCenik())); msg('Náhled zapnut. Otevírám stránku Nástupnictví – ceník najdete dole (vidíte ho jen vy).'); window.open('../nastupnictvi.html#cenik', '_blank'); }
    else if (a === 'nahled-off') { localStorage.removeItem(C.KEY); msg('Náhled vypnut.'); }
    else if (a === 'export-cenik') { download('cenik.json', cleanCenik()); msg('Staženo. Nahrajte cenik.json do repozitáře do složky assets/data/.'); }
    else if (a === 'export-all') { download('legacy-controlling-' + new Date().toISOString().slice(0, 10) + '.json', st); msg('Uloženo. Soubor patří na Google Drive, ne do repozitáře.'); }
    else if (a === 'import') $('#import').click();
    else if (a === 'reload') { if (!confirm('Načíst ceny z webu? Neuložené změny cen se přepíší (plán a náklady zůstanou).')) return; C.load().then(function (d) { st.cenik = d; ensurePlan(); save(); renderAll(); msg('Ceny načteny z webu (verze ' + d.verze + ').'); }); }
  }
  $('#import').addEventListener('change', function () {
    var f = this.files[0]; if (!f) return;
    f.text().then(function (t) {
      var d = JSON.parse(t);
      if (d.cenik && d.plan) st = d; else if (d.kategorie) st.cenik = d; else throw new Error('neznámý formát');
      ensurePlan(); save(); renderAll(); msg('Načteno ze souboru ' + f.name + '.');
    }).catch(function (e) { msg('Soubor se nepodařilo načíst: ' + e.message); });
    this.value = '';
  });

  // ---------- start ----------
  try { st = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { st = null; }
  if (st && st.cenik) { ensurePlan(); renderAll(); msg('Načteno z tohoto prohlížeče.'); }
  else C.load().then(function (d) { st = defaults(d); ensurePlan(); save(); renderAll(); msg('Načteno z webu (verze ' + d.verze + '). Výchozí plán a náklady jsou příklad – upravte je.'); })
    .catch(function () { msg('Ceník se nepodařilo načíst. Otevřete stránku přes web (ne ze souboru).'); });
})();
