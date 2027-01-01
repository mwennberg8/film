/* avisvakt.js — håller aviseringarna vid liv. Laddas av våra andra appar på samma domän (Dashboard, Frågekampen,
 * Målarboken), inte av Film & Serier:  <script src="/film/avisvakt.js?app=Frågekampen" async></script>
 *
 * På Android har hela domänen en gemensam tillåtelse, och Chrome tar den från den installerade app som öppnades
 * senast. Öppnas en app som aldrig har fått frågan nollställs den, och då dör prenumerationen i Film & Serier utan
 * att någon sagt nej. Har telefonen aviseringarna på frågar den här filen därför också i den appen, och ser sedan
 * till att Film & Serier tecknar sig på nytt. Den gör ingenting för den som inte har slagit på dem. */
(function () {
  'use strict';
  var skript = document.currentScript, adr = new URL(skript.src), BAS = new URL('./', adr).href, APP = adr.searchParams.get('app') || document.title;
  var SPAR = 'film_avisvakt', DYGN = 864e5, oppen = false, lagar = false, tid = 0;
  /* v1.17.0: bara som installerad app. I en vanlig flik rörs tillåtelsen inte när sidan öppnas. */
  var installerad = function () { try { return ['standalone', 'fullscreen', 'minimal-ui'].some(function (m) { return matchMedia('(display-mode: ' + m + ')').matches; }); } catch (e) { return false; } };
  if (self !== top || !isSecureContext || !('serviceWorker' in navigator) || !('PushManager' in window) || typeof Notification === 'undefined' || !installerad()) return;
  var las = function (n) { try { return JSON.parse(localStorage.getItem(n)) || {}; } catch (e) { return {}; } };
  var minns = function (o) { try { localStorage.setItem(SPAR, JSON.stringify(Object.assign(las(SPAR), o))); } catch (e) {} };
  var film = function () { return las('film_avis').pa === 1; };
  /* Dashboards egna notiser (js/sidan.js) dör på samma sätt. */
  var egna = function () { try { return APP === 'Dashboard' && localStorage.getItem('push_pa_v1') === '1'; } catch (e) { return false; } };

  function kolla() {
    if (document.hidden || oppen || !(film() || egna())) return;
    if (Notification.permission === 'default') { if (Date.now() - (las(SPAR).nej || 0) > DYGN) fraga(); }
    else if (Notification.permission === 'granted') laga();
  }
  /* Tillåtelsen ändras en stund efter att appen har öppnats, så vänta in den. */
  function snart() { clearTimeout(tid); tid = setTimeout(kolla, 1500); }

  function fraga() {
    if (document.querySelector('dialog[open]')) { clearTimeout(tid); tid = setTimeout(kolla, 20000); return; }
    oppen = true;
    var vard = document.createElement('div'), rot = vard.attachShadow({ mode:'open' });
    rot.innerHTML = '<style>'
      + 'dialog{box-sizing:border-box;width:min(400px,calc(100vw - 32px));max-height:calc(100vh - 32px);overflow:auto;padding:22px;border:0;border-radius:24px;background:#fff;color:#1d1b1a;font:16px/1.45 system-ui,sans-serif;box-shadow:0 20px 60px rgba(0,0,0,.4)}'
      + 'dialog::backdrop{background:rgba(0,0,0,.55)}h2{margin:0 0 8px;font-size:21px;line-height:1.25;outline:0}p{margin:0 0 18px;color:#5c5653}'
      + 'button{display:block;width:100%;min-height:50px;border:0;border-radius:15px;font:600 16px system-ui,sans-serif;cursor:pointer;background:transparent;color:inherit}#ja{background:#a3262b;color:#fff;margin-bottom:6px}button:focus-visible{outline:3px solid #d9777a;outline-offset:2px}'
      + '@media (prefers-color-scheme:dark){dialog{background:#262120;color:#fbf1ef}p{color:#c9bdb9}}</style>'
      + '<dialog aria-labelledby="r"><h2 id="r" tabindex="-1">Fortsätt få aviseringar?</h2><p></p><button id="ja">Tillåt</button><button id="nej">Inte nu</button></dialog>';
    rot.querySelector('p').textContent = 'Telefonen har en gemensam tillåtelse för våra appar. Den behövs också i ' + APP + ', annars slutar aviseringarna att komma när du har öppnat den.';
    var d = rot.querySelector('dialog'), bort = function () { oppen = false; if (d.open) d.close(); vard.remove(); };
    var nej = function () { minns({ nej:Date.now() }); bort(); };
    d.addEventListener('cancel', function (e) { e.preventDefault(); nej(); });
    rot.getElementById('nej').onclick = nej;
    rot.getElementById('ja').onclick = function () {
      Notification.requestPermission().then(function (lov) { if (lov === 'granted') { bort(); laga(); } else nej(); }, nej);
    };
    document.body.append(vard); d.showModal(); rot.getElementById('r').focus({ preventScroll:true });
  }

  /* Tillåtet, men prenumerationen är borta: Film & Serier tecknar den på nytt i en osynlig ram (?avis=1 i film.js). */
  function laga() {
    if (egna()) window.dispatchEvent(new Event('avisvakt'));
    if (!film() || lagar || Date.now() - (las(SPAR).lagad || 0) < 6e5) return;
    lagar = true;
    navigator.serviceWorker.getRegistrations().then(function (l) {
      return Promise.all(l.filter(function (r) { return r.scope === BAS || /\/dashboard\/film\/avis\/$/.test(r.scope); }).map(function (r) { return r.pushManager.getSubscription(); }));
    }).then(function (p) {
      if (p.some(Boolean)) { lagar = false; return; }
      var ram = document.createElement('iframe'), slut = function () { clearTimeout(t); removeEventListener('message', hor); ram.remove(); lagar = false; };
      var hor = function (e) { if (e.source === ram.contentWindow && e.origin === location.origin && e.data && 'filmAvis' in e.data) { if (e.data.filmAvis) minns({ lagad:Date.now() }); slut(); } };
      var t = setTimeout(slut, 45000);
      addEventListener('message', hor); ram.hidden = true; ram.tabIndex = -1; ram.title = 'Aviseringar'; ram.src = BAS + 'index.html?avis=1'; document.body.append(ram);
    }).catch(function () { lagar = false; });
  }

  document.addEventListener('visibilitychange', snart);
  try { navigator.permissions.query({ name:'notifications' }).then(function (s) { s.onchange = snart; }, function () {}); } catch (e) {}
  snart();
})();
