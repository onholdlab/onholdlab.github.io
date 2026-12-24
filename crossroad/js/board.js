/* 十字路口共用排行榜:成績存在 onholdlab 的 Cloudflare Worker「ohl-api」+ D1(程式在 onholdlab/ohl-api)。
   每台裝置一個隨機 id,排行榜每台裝置只取最好的一筆;同一台裝置 5 秒內只能送一筆。 */
(function () {
  'use strict';
  var CR = window.CR;
  /* 只要填這一行:ohl-api 部署後的網址,例如 https://ohl-api.xxxx.workers.dev */
  var CFG = { api: 'https://ohl-api.onholdlab.workers.dev' };
  /* 2026-11-16～12-23 官網還在寫舊的 Supabase，那段時間的成績留在那裡。只讀不寫，跟 D1 合在一起排。
     key 是 publishable 公開金鑰，放在網頁裡沒有問題。 */
  var OLD = { url: 'https://zfghylavaxulytlbbxqi.supabase.co', key: 'sb_publishable_13fkPXai231g3G0JU4mWhA_G_hctIxL' };
  var SPOTS = 11;

  function base() { return CFG.api.replace(/\/+$/, ''); }
  function timeout(ms) {
    var ctl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    var t = setTimeout(function () { if (ctl) ctl.abort(); }, ms);
    return { signal: ctl ? ctl.signal : undefined, done: function () { clearTimeout(t); } };
  }

  var device = null;
  function deviceId() {
    if (device) return device;
    /* 這組代碼是送分時證明「我是本人」用的,不能給別人看到;排行榜只公開由它算出來的 publicCode()。
       2026-12-25 以前它會跟著成績公開,所以仍然只給排行榜用(cr-device),不跟 8 棒接力共用。
       以前上過榜的人沿用舊的 ohl-device,舊成績才認得出是自己。 */
    try {
      device = localStorage.getItem('cr-device');
      if (!device && (localStorage.getItem('scramble-best') || localStorage.getItem('bump-best')) &&
          localStorage.getItem('ohl-device') !== localStorage.getItem('relay-device')) device = localStorage.getItem('ohl-device');
    } catch (e) {}
    if (!device || device.length < 8) {
      device = (window.crypto && crypto.randomUUID) ? crypto.randomUUID()
        : 'd' + Date.now().toString(36) + Math.random().toString(36).slice(2, 12);
    }
    try { localStorage.setItem('cr-device', device); } catch (e) {}
    return device;
  }
  deviceId(); /* 開頁就定下來:等玩完才定,會把這一局的紀錄誤認成「以前上過榜」 */

  /* 暱稱:求生與撞人賽共用 */
  function getNick() {
    var n = '';
    try { n = localStorage.getItem('cr-nick') || localStorage.getItem('bump-nick') || ''; } catch (e) {}
    return n || tr('玩家', 'Player') + (100 + ((Math.random() * 900) | 0));
  }
  function setNick(n) { try { localStorage.setItem('cr-nick', String(n).trim()); } catch (e) {} }
  function cleanNick(n) { return (String(n || '').trim() || tr('玩家', 'Player')).slice(0, 12); }

  function get(url, headers) {
    var to = timeout(8000);
    return fetch(url, { signal: to.signal, headers: headers || {} }).then(function (r) {
      to.done();
      if (!r.ok) throw new Error('http_' + r.status);
      return r.json();
    }).then(function (rows) { return Array.isArray(rows) ? rows : null; }, function () { to.done(); return null; });
  }

  /* 排行榜上認人用的公開代碼：由裝置代碼單向算出來，跟 ohl-api 的 publicCode() 是同一條算式。
     裝置代碼只有自己和資料庫知道；看得到公開代碼的人推不回去，也不能拿來冒名送分。
     舊 Supabase 還會回原本的裝置代碼，這裡先換成公開代碼再合併；瀏覽器不能算的時候照原樣比。 */
  var isCode = /^p_[0-9a-f]{24}$/;
  function publicCode(id) {
    id = String(id);
    if (isCode.test(id) || !(window.crypto && crypto.subtle && window.TextEncoder)) return Promise.resolve(id);
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode('ohl-board:' + id)).then(function (h) {
      return 'p_' + Array.prototype.map.call(new Uint8Array(h).slice(0, 12), function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
    }, function () { return id; });
  }
  function coded(rows) {
    return rows && Promise.all(rows.map(function (x) {
      return publicCode(x.device).then(function (c) { return { name: x.name, score: x.score, created_at: x.created_at, device: c }; });
    }));
  }

  /* 兩邊合併：每台裝置只留最好的一筆，同分先到先排。一邊連不上就用另一邊，兩邊都連不上才算連不上 */
  function merge(a, b) {
    var best = Object.create(null);
    (a || []).concat(b || []).forEach(function (x) {
      var score = Number(x.score) || 0, had = best[x.device];
      var at = Date.parse(x.created_at) || Infinity; /* 新資料庫沒回時間:照它原本的順序 */
      if (!had || score > had.score || (score === had.score && at < had.at)) best[x.device] = { name: x.name, score: score, device: x.device, at: at };
    });
    return Object.keys(best).map(function (k) { return best[k]; })
      .sort(function (x, y) { return y.score - x.score || (x.at < y.at ? -1 : x.at > y.at ? 1 : 0); }).slice(0, SPOTS);
  }

  function load(game) {
    var g = encodeURIComponent(game);
    return Promise.all([
      get(base() + '/leaderboard?game=' + g + '&limit=' + SPOTS),
      get(OLD.url + '/rest/v1/leaderboard?select=name,score,device,created_at&game=eq.' + g + '&order=score.desc,created_at.asc&limit=' + SPOTS, { apikey: OLD.key })
    ]).then(function (res) {
      return Promise.all([coded(res[0]), coded(res[1]), publicCode(deviceId())]);
    }).then(function (res) {
      if (!res[0] && !res[1]) return { ok: false, rows: [] };
      var out = { ok: true, rows: merge(res[0], res[1]).map(function (x) { return { name: x.name, score: x.score, me: x.device === res[2] }; }) };
      if (!res[0] || !res[1]) out.partial = true; /* 有一邊沒讀到:照樣顯示,但要說 */
      return out;
    });
  }

  function submit(game, name, score) {
    if (!CFG.api) return Promise.resolve({ ok: false });
    var to = timeout(8000);
    return fetch(base() + '/scores', {
      method: 'POST', signal: to.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ game: game, name: cleanNick(name), score: score, device: deviceId() })
    }).then(function (r) { to.done(); return { ok: r.status === 201 || r.status === 200 }; },
      function () { to.done(); return { ok: false }; });
  }

  function PARTIAL() { return tr('有一部分成績暫時讀不到。', 'Some scores can\'t be loaded right now.'); }

  /* 把排行榜畫進 <ol>;fmt 把分數轉成要顯示的文字 */
  function render(ol, res, fmt) {
    ol.textContent = '';
    var msg = null;
    if (!res) msg = tr('讀取中…', 'Loading…');
    else if (!res.ok) msg = tr('目前連不上排行榜。', 'Can\'t reach the leaderboard right now.');
    else if (!res.rows.length && res.partial) msg = PARTIAL(); /* 有一邊沒讀到,不能說沒人上榜 */
    else if (!res.rows.length) msg = tr('還沒有人上榜,成為第一個!', 'No one on the board yet. Be the first!');
    if (msg) {
      var m = document.createElement('li'); m.className = 'msg'; m.textContent = msg; ol.appendChild(m);
      return;
    }
    res.rows.forEach(function (r, i) {
      var li = document.createElement('li');
      if (r.me) li.className = 'me';
      var a = document.createElement('span'); a.textContent = String(i + 1);
      var b = document.createElement('span'); b.textContent = cleanNick(r.name) + (r.me ? tr('(你)', ' (you)') : '');
      var c = document.createElement('b'); c.textContent = fmt(r.score);
      li.appendChild(a); li.appendChild(b); li.appendChild(c);
      ol.appendChild(li);
    });
    if (res.partial) {
      var p = document.createElement('li'); p.className = 'msg'; p.textContent = PARTIAL(); ol.appendChild(p);
    }
  }

  /* 沒在玩的時候(選單、結算畫面)每 20 秒重抓一次排行榜;切回分頁時也馬上重抓。
     mode 是 CR.modes 裡的模式物件,只在它是目前模式時才抓 */
  function autoRefresh(mode, fn) {
    function idle() { return CR.mode === mode && CR.state !== 'play' && CR.state !== 'countdown' && !document.hidden; }
    setInterval(function () { if (idle()) fn(); }, 20000);
    document.addEventListener('visibilitychange', function () { if (idle()) fn(); });
  }

  CR.board = { autoRefresh: autoRefresh, load: load, submit: submit, render: render, getNick: getNick, setNick: setNick, cleanNick: cleanNick, SPOTS: SPOTS };
})();
