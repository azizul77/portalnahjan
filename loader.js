// Memuatkan halaman portal terus dari Apps Script, dan menghubungkan
// google.script.run kepada Apps Script melalui fetch (doPost).
(function () {
  var PAGE = window.PAGE || 'index';
  var api = String(window.API_URL || '').trim();
  var box = document.getElementById('ld');

  function fail(m) {
    box.innerHTML = '<div style="font-size:40px">😟</div><b>Portal gagal dimuatkan</b><br><small style="color:#7a6f80">' + m +
      '</small><br><button onclick="location.reload()" style="margin-top:14px;padding:10px 20px;border:0;border-radius:999px;background:#d62839;color:#fff;font-weight:700">🔄 Cuba Lagi</button>';
  }
  if (api.indexOf('script.google.com') < 0 || api.indexOf('/exec') < 0) { fail('URL Apps Script belum ditetapkan dalam fail config.js'); return; }

  function shim() {
    function mk() {
      var ok = null, ng = null;
      var px = new Proxy({}, {
        get: function (t, k) {
          if (k === 'withSuccessHandler') return function (h) { ok = h; return px; };
          if (k === 'withFailureHandler') return function (h) { ng = h; return px; };
          if (k === 'withUserObject') return function () { return px; };
          return function () {
            var args = Array.prototype.slice.call(arguments);
            var send = function (n) {
              fetch(window.API_URL, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify({ fn: k, args: args }) })
                .then(function (r) { return r.json(); })
                .then(function (j) { if (j.ok) { if (ok) ok(j.r); } else if (ng) ng(new Error(j.e)); })
                .catch(function (e) { if (n > 0) setTimeout(function () { send(n - 1); }, 1500); else if (ng) ng(new Error('Sambungan ke pelayan gagal. Semak internet anda dan cuba lagi.')); });
            };
            send(1);
          };
        }
      });
      return px;
    }
    window.google = { script: { get run() { return mk(); } } };
  }

  var inject = '<script>window.GH_MODE=true;window.API_URL=' + JSON.stringify(api) + ';(' + shim.toString() + ')();<\/script>';
  var tries = 0;
  (function load() {
    fetch(api + '?raw=' + PAGE, { redirect: 'follow' })
      .then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (html) {
        if (html.indexOf('<html') < 0) throw new Error('Respons tidak sah. Pastikan Web App di-deploy dengan akses "Anyone".');
        html = html.replace(/<head>/i, '<head>' + inject);
        var T = document.title;
        document.open(); document.write(html); document.close();
        if (!document.title) document.title = T;
      })
      .catch(function (e) { if (++tries < 3) setTimeout(load, 1500); else fail(e.message); });
  })();
})();
