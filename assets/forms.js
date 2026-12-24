/* Legacy Enterprises – odesílání formulářů (Web3Forms) a vícekrokový formulář.
   Bez JS formulář odešle klasický POST a Web3Forms přesměruje na podekovani.html.
   S JS odešle fetch, ukáže stav a po úspěchu přejde na poděkování.
   Pozn.: Web3Forms je externí služba – uvedeno v ochrana-osobnich-udaju.html. */
(function () {
  'use strict';
  var ENDPOINT = 'https://api.web3forms.com/submit';
  var FALLBACK = 'legacyenterprises.cz@gmail.com';
  document.documentElement.classList.add('js');
  var VI = document.documentElement.lang === 'vi';
  var T = VI ? { sending: 'Đang gửi…', ok: 'Cảm ơn anh chị, chúng tôi sẽ liên hệ lại trong hai ngày làm việc.', err: 'Không gửi được. Vui lòng viết trực tiếp cho chúng tôi:' }
             : { sending: 'Odesílám…', ok: 'Děkujeme, zpráva odešla. Ozveme se do dvou pracovních dnů.', err: 'Zprávu se nepodařilo odeslat. Napište nám prosím přímo na' };

  function initWizard(form) {
    var steps = form.querySelectorAll('[data-step]');
    if (!steps.length) return;
    var bar = form.querySelector('.wizard__bar span');
    var i = 0;
    function show(n) {
      i = Math.max(0, Math.min(steps.length - 1, n));
      steps.forEach(function (s, k) { s.classList.toggle('is-active', k === i); });
      if (bar) bar.style.setProperty('--p', ((i + 1) / steps.length * 100) + '%');
      var first = steps[i].querySelector('input, select, textarea');
      if (first && n !== 0) first.focus({ preventScroll: true });
    }
    form.addEventListener('click', function (e) {
      var t = e.target.closest('[data-next], [data-prev]');
      if (!t) return;
      e.preventDefault();
      if (t.hasAttribute('data-prev')) return show(i - 1);
      var fields = steps[i].querySelectorAll('input, select, textarea');
      for (var k = 0; k < fields.length; k++) {
        if (!fields[k].checkValidity()) { fields[k].reportValidity(); return; }
      }
      show(i + 1);
    });
    show(0);
  }

  function initSubmit(form) {
    var status = form.querySelector('.f-status');
    var btn = form.querySelector('button[type="submit"]');
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var hp = form.querySelector('[name="botcheck"]');
      if (hp && hp.checked) return;
      var data = new FormData(form);
      var redirect = data.get('redirect');
      data.delete('redirect');
      btn.disabled = true;
      status.className = 'f-status';
      status.textContent = T.sending;
      fetch(ENDPOINT, { method: 'POST', headers: { Accept: 'application/json' }, body: data })
        .then(function (r) { return r.json().then(function (j) { return { ok: r.ok && j.success, j: j }; }); })
        .then(function (res) {
          if (!res.ok) throw new Error(res.j && res.j.message);
          status.className = 'f-status is-ok';
          status.textContent = T.ok;
          form.reset();
          if (redirect) {
            var url = new URL(redirect, location.href);
            if (url.host !== location.host) url = new URL(url.pathname, location.href);
            location.assign(url.href);
          }
        })
        .catch(function () {
          status.className = 'f-status is-err';
          status.innerHTML = T.err + ' <a href="mailto:' + FALLBACK + '">' + FALLBACK + '</a>.';
        })
        .finally(function () { btn.disabled = false; });
    });
  }

  // zdroj kampaně z odkazu (např. QR kód: ?utm_source=akce&utm_campaign=prosinec) – bez cookies a bez ukládání,
  // jen se přidá do odeslané zprávy, aby majitel viděl, odkud zájemce přišel
  var q = new URLSearchParams(location.search), camp = [];
  ['utm_source', 'utm_medium', 'utm_campaign'].forEach(function (k) { var v = q.get(k); if (v) camp.push(k.slice(4) + '=' + v.slice(0, 60)); });
  camp = camp.join(', ');   // nic se neukládá – platí jen na stránce, kam odkaz vede

  document.querySelectorAll('[data-lead-form]').forEach(function (f) {
    if (camp) { var h = document.createElement('input'); h.type = 'hidden'; h.name = 'kampan'; h.value = camp; f.appendChild(h); }
    initWizard(f); initSubmit(f);
  });
})();
