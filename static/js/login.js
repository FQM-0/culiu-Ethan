/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  本地账号系统 / 登录页
   账号名唯一（忽略大小写），密码加盐迭代 SHA-256 存储，
   仅持有正确密码者可登录；每个账号拥有独立的游戏存档。
   ============================================================ */
window.Login = (function () {
  'use strict';

  var ACC_KEY = 'abyss_accounts_v1';
  var SES_KEY = 'abyss_session_v1';
  var DATA_KEYS = ['abyss_coins_v1', 'abyss_armory_v1', 'abyss_story_v1'];
  var HASH_ITERS = 2000;

  /* ---------------- SHA-256（纯 JS，file:// 下也可用） ---------------- */
  var K = [
    0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5,
    0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174,
    0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da,
    0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967,
    0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85,
    0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070,
    0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3,
    0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2
  ];

  function utf8Bytes(str) {
    var out = [];
    for (var i = 0; i < str.length; i++) {
      var c = str.charCodeAt(i);
      if (c < 0x80) out.push(c);
      else if (c < 0x800) { out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); }
      else if (c >= 0xd800 && c <= 0xdbff && i + 1 < str.length) {
        var c2 = str.charCodeAt(++i);
        var cp = 0x10000 + ((c - 0xd800) << 10) + (c2 - 0xdc00);
        out.push(0xf0 | (cp >> 18), 0x80 | ((cp >> 12) & 63), 0x80 | ((cp >> 6) & 63), 0x80 | (cp & 63));
      } else { out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); }
    }
    return out;
  }

  function sha256Hex(bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19];
    var bitLen = bytes.length * 8;
    var m = bytes.slice();
    m.push(0x80);
    while (m.length % 64 !== 56) m.push(0);
    var hi = Math.floor(bitLen / 4294967296), lo = bitLen >>> 0;
    m.push((hi >>> 24) & 255, (hi >>> 16) & 255, (hi >>> 8) & 255, hi & 255);
    m.push((lo >>> 24) & 255, (lo >>> 16) & 255, (lo >>> 8) & 255, lo & 255);
    var w = new Array(64);
    function rotr(x, n) { return (x >>> n) | (x << (32 - n)); }
    for (var i = 0; i < m.length; i += 64) {
      for (var t = 0; t < 16; t++) {
        w[t] = ((m[i + t * 4] << 24) | (m[i + t * 4 + 1] << 16) | (m[i + t * 4 + 2] << 8) | m[i + t * 4 + 3]) | 0;
      }
      for (t = 16; t < 64; t++) {
        var s0 = rotr(w[t - 15], 7) ^ rotr(w[t - 15], 18) ^ (w[t - 15] >>> 3);
        var s1 = rotr(w[t - 2], 17) ^ rotr(w[t - 2], 19) ^ (w[t - 2] >>> 10);
        w[t] = (w[t - 16] + s0 + w[t - 7] + s1) | 0;
      }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = rotr(e, 6) ^ rotr(e, 11) ^ rotr(e, 25);
        var ch = (e & f) ^ (~e & g);
        var t1 = (h + S1 + ch + K[t] + w[t]) | 0;
        var S0 = rotr(a, 2) ^ rotr(a, 13) ^ rotr(a, 22);
        var maj = (a & b) ^ (a & c) ^ (b & c);
        var t2 = (S0 + maj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H[0] = (H[0] + a) | 0; H[1] = (H[1] + b) | 0; H[2] = (H[2] + c) | 0; H[3] = (H[3] + d) | 0;
      H[4] = (H[4] + e) | 0; H[5] = (H[5] + f) | 0; H[6] = (H[6] + g) | 0; H[7] = (H[7] + h) | 0;
    }
    var out = '';
    for (var k = 0; k < 8; k++) out += ('00000000' + (H[k] >>> 0).toString(16)).slice(-8);
    return out;
  }

  function deriveHash(pwd, salt, iters) {
    var h = sha256Hex(utf8Bytes(salt + ':' + pwd));
    for (var i = 1; i < iters; i++) h = sha256Hex(utf8Bytes(h + ':' + salt));
    return h;
  }

  function randomHex(bytes) {
    var arr = [];
    if (window.crypto && crypto.getRandomValues) {
      var buf = new Uint8Array(bytes);
      crypto.getRandomValues(buf);
      for (var i = 0; i < bytes; i++) arr.push(buf[i]);
    } else {
      for (var j = 0; j < bytes; j++) arr.push(Math.floor(Math.random() * 256));
    }
    return arr.map(function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }

  function makeUid(accs) {
    var uid;
    do {
      uid = 'AB-' + Date.now().toString(36).toUpperCase() + '-' + randomHex(3).toUpperCase();
    } while (accs[uid]);
    return uid;
  }

  /* ---------------- 账号存储 ---------------- */
  function loadStore() {
    try {
      var raw = localStorage.getItem(ACC_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && o.accounts && typeof o.accounts === 'object') return o;
      }
    } catch (e) {}
    return { accounts: {} };
  }

  function saveStore(store) {
    try { localStorage.setItem(ACC_KEY, JSON.stringify(store)); } catch (e) {}
  }

  function currentUid() {
    try { return localStorage.getItem(SES_KEY) || ''; } catch (e) { return ''; }
  }

  function getAccount(uid) {
    var store = loadStore();
    return (uid && store.accounts[uid]) ? store.accounts[uid] : null;
  }

  function findAllByNameKey(store, nameKey) {
    var out = [];
    Object.keys(store.accounts).forEach(function (uid) {
      if (store.accounts[uid].nameKey === nameKey) out.push(store.accounts[uid]);
    });
    return out;
  }

  // 把本地存档键读入账号记录
  function captureToAccount(store, acc) {
    if (!acc) return;
    if (!acc.data) acc.data = {};
    DATA_KEYS.forEach(function (k) {
      try {
        var v = localStorage.getItem(k);
        if (v === null) delete acc.data[k];
        else acc.data[k] = v;
      } catch (e) {}
    });
  }

  // 把账号记录写回本地存档键（没有则清除）
  function applyFromAccount(acc) {
    DATA_KEYS.forEach(function (k) {
      try {
        if (acc && acc.data && typeof acc.data[k] === 'string') localStorage.setItem(k, acc.data[k]);
        else localStorage.removeItem(k);
      } catch (e) {}
    });
  }

  function clearGameKeys() {
    DATA_KEYS.forEach(function (k) {
      try { localStorage.removeItem(k); } catch (e) {}
    });
  }

  var activeUid = '';
  var saveTimer = null;

  function persistCurrent() {
    if (!activeUid) return;
    var store = loadStore();
    var acc = store.accounts[activeUid];
    if (!acc) return;
    captureToAccount(store, acc);
    saveStore(store);
  }

  /* ---------------- 对外接口 ---------------- */
  function register(name, pwd, pwd2) {
    name = (name || '').trim();
    if (!/^[\w\u4e00-\u9fa5]{2,16}$/.test(name)) return { ok: false, msg: '账号需为 2–16 位字母、数字、下划线或中文' };
    if (!pwd || pwd.length < 6) return { ok: false, msg: '密码至少需要 6 位' };
    if (pwd.length > 64) return { ok: false, msg: '密码不能超过 64 位' };
    if (pwd !== pwd2) return { ok: false, msg: '两次输入的密码不一致' };
    var store = loadStore();
    var nameKey = name.toLowerCase();
    if (findAllByNameKey(store, nameKey).length) return { ok: false, msg: '该账号已被注册，请换一个' };
    var firstAccount = Object.keys(store.accounts).length === 0;
    var uid = makeUid(store.accounts);
    var salt = randomHex(16);
    var acc = {
      uid: uid, name: name, nameKey: nameKey,
      salt: salt, iters: HASH_ITERS, hash: deriveHash(pwd, salt, HASH_ITERS),
      createdAt: Date.now(), lastLogin: Date.now(), data: {}
    };
    // 首次创建账号时继承当前未登录的本地存档
    if (firstAccount) captureToAccount(store, acc);
    store.accounts[uid] = acc;
    saveStore(store);
    try { localStorage.setItem(SES_KEY, uid); } catch (e) {}
    applyFromAccount(acc);
    return { ok: true, msg: '账号创建成功', uid: uid, name: name };
  }

  function login(name, pwd) {
    name = (name || '').trim();
    if (!name || !pwd) return { ok: false, msg: '请输入账号与密码' };
    var store = loadStore();
    var list = findAllByNameKey(store, name.toLowerCase());
    if (!list.length) return { ok: false, msg: '账号或密码错误' };
    var acc = list[0];
    var iters = acc.iters || HASH_ITERS;
    var calc = deriveHash(pwd, acc.salt, iters);
    if (calc !== acc.hash) return { ok: false, msg: '账号或密码错误' };
    acc.lastLogin = Date.now();
    saveStore(store);
    try { localStorage.setItem(SES_KEY, acc.uid); } catch (e) {}
    applyFromAccount(acc);
    return { ok: true, msg: '欢迎回来，' + acc.name, uid: acc.uid, name: acc.name };
  }

  function logout() {
    persistCurrent();
    activeUid = '';
    try { localStorage.removeItem(SES_KEY); } catch (e) {}
    clearGameKeys();
  }

  function current() {
    if (!activeUid) return null;
    var acc = getAccount(activeUid);
    if (!acc) return null;
    return { uid: acc.uid, name: acc.name, createdAt: acc.createdAt };
  }

  /* ---------------- 启动：会话恢复 / 登录页 ---------------- */
  function initUi() {
    var overlay = document.getElementById('login-screen');
    var chipName = document.getElementById('acct-name');
    var chipUid = document.getElementById('acct-uid');
    var chip = document.getElementById('acct-chip');
    var btnLogout = document.getElementById('btn-logout');
    var tabLogin = document.getElementById('lg-tab-login');
    var tabReg = document.getElementById('lg-tab-reg');
    var form = document.getElementById('lg-form');
    var inpName = document.getElementById('lg-name');
    var inpPass = document.getElementById('lg-pass');
    var inpPass2 = document.getElementById('lg-pass2');
    var pass2Row = document.getElementById('lg-pass2-row');
    var btnSubmit = document.getElementById('lg-submit');
    var msgEl = document.getElementById('lg-msg');
    var mode = 'login';

    function setMsg(text, ok) {
      if (!msgEl) return;
      msgEl.textContent = text || '';
      msgEl.className = 'lg-msg' + (ok ? ' ok' : (text ? ' err' : ''));
    }

    function setMode(m) {
      mode = m;
      if (tabLogin) tabLogin.classList.toggle('on', m === 'login');
      if (tabReg) tabReg.classList.toggle('on', m === 'register');
      if (pass2Row) pass2Row.style.display = (m === 'register') ? '' : 'none';
      if (btnSubmit) btnSubmit.textContent = (m === 'register') ? '创建账号并登录' : '登录';
      setMsg('', false);
    }

    if (overlay) {
      if (tabLogin) tabLogin.addEventListener('click', function () { setMode('login'); });
      if (tabReg) tabReg.addEventListener('click', function () { setMode('register'); });
      if (form) {
        form.addEventListener('submit', function (e) {
          e.preventDefault();
          var name = inpName ? inpName.value : '';
          var pwd = inpPass ? inpPass.value : '';
          var pwd2 = inpPass2 ? inpPass2.value : '';
          var res = (mode === 'register') ? register(name, pwd, pwd2) : login(name, pwd);
          if (!res.ok) { setMsg(res.msg, false); return; }
          setMsg(res.msg + '（UID ' + res.uid + '）正在进入…', true);
          setTimeout(function () { location.reload(); }, 350);
        });
      }
      setMode('login');
    }

    if (btnLogout) {
      btnLogout.addEventListener('click', function () {
        logout();
        location.reload();
      });
    }

    if (activeUid) {
      var acc = getAccount(activeUid);
      if (overlay) overlay.classList.add('hidden');
      if (chip && acc) {
        chip.style.display = '';
        if (chipName) chipName.textContent = acc.name;
        if (chipUid) chipUid.textContent = acc.uid;
      }
      if (saveTimer) clearInterval(saveTimer);
      saveTimer = setInterval(persistCurrent, 1500);
      window.addEventListener('beforeunload', persistCurrent);
      window.addEventListener('pagehide', persistCurrent);
    } else if (overlay) {
      overlay.classList.remove('hidden');
      if (chip) chip.style.display = 'none';
    }
  }

  // 会话恢复（必须在其它游戏脚本读取 localStorage 之前执行）
  (function boot() {
    var uid = currentUid();
    var store = loadStore();
    if (uid && store.accounts[uid]) {
      activeUid = uid;
      applyFromAccount(store.accounts[uid]);
    } else {
      activeUid = '';
      // 已有账号但未登录：清掉本地残留存档；首次使用（无账号）保留旧存档供首账号继承
      if (Object.keys(store.accounts).length > 0) clearGameKeys();
    }
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', initUi);
    else initUi();
  })();

  return {
    register: register,
    login: login,
    logout: logout,
    current: current,
    accounts: function () { return Object.keys(loadStore().accounts).length; }
  };
})();
