/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  房间对决（1 对 1 玩家对战）
   创建房间 → 4 位房号 → 对手输入房号加入 → 房主开始对决
   服务端：/api/pvp/*（Node.js 内存房间），客户端 120ms 轮询同步
   ============================================================ */
window.Pvp = (function () {
  'use strict';

  var hooks = {};
  var scene = null, camera = null, P = null;

  var session = null;       // { roomId, playerId, token, name }
  var room = null;          // 最近一次房间快照
  var inMatch = false;      // 是否处于对局中（arena 已建立）
  var lobbyTimer = null, lobbyBusy = false;
  var syncAcc = 0, syncBusy = false, finished = false;
  var pendingHits = [];
  var selfDead = false, deadUntil = 0, lastSelfHp = 100;

  var arena = null, lights = [];
  var avatar = null, hitboxes = [], remoteRef = null, remoteCur = new THREE.Vector3(), remoteTgt = new THREE.Vector3();
  var remoteYawCur = 0, remoteYawTgt = 0, hasRemote = false;

  var CELL = 3.2, GN = 12;
  var KILL_TARGET = 5;

  // 竞技场布局：0 空 1 边墙 2 中央掩体 3 矮掩体 4 立柱
  var LAYOUT = (function () {
    var g = [];
    for (var z = 0; z < GN; z++) { g.push([]); for (var x = 0; x < GN; x++) g[z].push(0); }
    for (var i = 0; i < GN; i++) { g[0][i] = 1; g[GN - 1][i] = 1; g[i][0] = 1; g[i][GN - 1] = 1; }
    function st(x, z, v) { g[z][x] = v; }
    st(5, 5, 2); st(6, 5, 2); st(5, 6, 2); st(6, 6, 2);       // 中央掩体
    st(2, 4, 3); st(3, 4, 3); st(8, 7, 3); st(9, 7, 3);       // 矮掩体（对角对称）
    st(8, 4, 3); st(9, 4, 3); st(2, 7, 3); st(3, 7, 3);
    st(1, 2, 4); st(10, 9, 4); st(10, 2, 4); st(1, 9, 4);     // 四角立柱
    st(4, 9, 3); st(7, 9, 3); st(4, 2, 3); st(7, 2, 3);       // 出生点前掩体
    return g;
  })();

  function $(id) { return document.getElementById(id); }
  function msg(el, text, ok) {
    if (!el) return;
    el.textContent = text || '';
    el.className = 'pv-msg' + (ok ? ' ok' : (text ? ' err' : ''));
  }

  /* ---------------- 网络 ---------------- */
  function api(action, body) {
    return fetch('/api/pvp/' + action, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body || {})
    }).then(function (r) { return r.json(); }).then(function (j) {
      if (!j || !j.ok) throw new Error((j && j.error) || '服务器无响应');
      return j.data;
    });
  }

  function online() {
    return location.protocol === 'http:' || location.protocol === 'https:';
  }

  /* ---------------- 大厅 UI ---------------- */
  function showScreen() {
    var st = $('screen-title'); if (st) st.classList.remove('active');
    var sp = $('screen-pvp'); if (sp) sp.classList.add('active');
    var se = $('screen-end'); if (se) se.classList.remove('active');
  }

  function renderEntry(text, ok) {
    if ($('pvp-entry')) $('pvp-entry').classList.remove('hidden');
    if ($('pvp-room')) $('pvp-room').classList.add('hidden');
    if (text !== undefined) msg($('pvp-entry-msg'), text, ok);
  }

  function renderRoom() {
    if (!room || !session) { renderEntry(); return; }
    if ($('pvp-entry')) $('pvp-entry').classList.add('hidden');
    if ($('pvp-room')) $('pvp-room').classList.remove('hidden');
    if ($('pvp-room-code')) $('pvp-room-code').textContent = room.roomId;
    var host = room.hostId === session.playerId;
    var playersBox = $('pvp-players');
    if (playersBox) {
      var html = '';
      for (var i = 0; i < 2; i++) {
        var pl = null;
        for (var k = 0; k < room.players.length; k++) if (room.players[k].slot === i) pl = room.players[k];
        if (pl) {
          html += '<div class="pv-player' + (pl.id === session.playerId ? ' me' : '') + '">' +
            '<span class="pv-pdot"></span><b>' + escapeHtml(pl.name) + '</b>' +
            '<span class="pv-ptag">' + (pl.host ? '房主' : '挑战者') + (pl.id === session.playerId ? ' · 你' : '') + '</span>' +
            (room.state === 'ended' ? '<span class="pv-pk">击杀 ' + pl.kills + '</span>' : '') +
            '</div>';
        } else {
          html += '<div class="pv-player empty"><span class="pv-pdot"></span><span>等待对手加入…</span></div>';
        }
      }
      playersBox.innerHTML = html;
    }
    var resEl = $('pvp-result');
    if (resEl) {
      if (room.state === 'ended') {
        var win = room.winnerId === session.playerId;
        var me = getPlayer(session.playerId), opp = getOther(session.playerId);
        resEl.className = 'pv-result on ' + (win ? 'win' : 'lose');
        resEl.innerHTML = '<b>' + (win ? '胜利' : '惜败') + '</b><span>' +
          (me ? me.kills : 0) + ' : ' + (opp ? opp.kills : 0) + '</span>';
      } else {
        resEl.className = 'pv-result';
        resEl.innerHTML = '';
      }
    }
    var btnStart = $('btn-pvp-start');
    if (btnStart) {
      btnStart.style.display = host ? '' : 'none';
      btnStart.disabled = room.players.length < 2 || room.state === 'playing';
      btnStart.textContent = room.state === 'ended' ? '再来一局' : '开始对决';
    }
    var rm = $('pvp-room-msg');
    if (rm) {
      if (host && room.players.length < 2) msg(rm, '等待对手输入房号加入…', false);
      else if (!host && room.state !== 'ended') msg(rm, '已就位 · 等待房主开始对决', true);
      else msg(rm, '', false);
    }
  }

  function escapeHtml(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  function getPlayer(id) {
    if (!room) return null;
    for (var i = 0; i < room.players.length; i++) if (room.players[i].id === id) return room.players[i];
    return null;
  }
  function getOther(id) {
    if (!room) return null;
    for (var i = 0; i < room.players.length; i++) if (room.players[i].id !== id) return room.players[i];
    return null;
  }

  function startLobbyTimer() {
    stopLobbyTimer();
    lobbyTimer = setInterval(lobbyTick, 650);
  }
  function stopLobbyTimer() {
    if (lobbyTimer) { clearInterval(lobbyTimer); lobbyTimer = null; }
  }
  function lobbyTick() {
    if (lobbyBusy || !session || inMatch) return;
    lobbyBusy = true;
    api('sync', { roomId: session.roomId, playerId: session.playerId, token: session.token }).then(function (d) {
      lobbyBusy = false;
      onSnapshot(d.room);
      if (d.room.state === 'playing' && !inMatch && hooks.onStart) {
        stopLobbyTimer();
        hooks.onStart(session, d.room);
        return;
      }
      renderRoom();
    }, function (e) {
      lobbyBusy = false;
      // 房间已关闭 / 失效 → 回到入口
      session = null; room = null;
      stopLobbyTimer();
      renderEntry(e.message || '房间已失效', false);
    });
  }

  /* ---------------- 大厅操作 ---------------- */
  function openLobby() {
    if (!window.Login || !Login.current()) return;
    showScreen();
    if (!online()) {
      renderEntry('房间对决需要联网版本：请通过上线后的网址访问本游戏', false);
      return;
    }
    if (session && room) {
      renderRoom();
      startLobbyTimer();
    } else {
      renderEntry('', false);
    }
  }

  function createRoom() {
    if (!online()) { renderEntry('房间对决需要联网版本：请通过上线后的网址访问本游戏', false); return; }
    var cur = window.Login && Login.current();
    var name = (cur && cur.name) || '玩家';
    msg($('pvp-entry-msg'), '正在创建房间…', true);
    api('create', { name: name }).then(function (d) {
      session = { roomId: d.roomId, playerId: d.playerId, token: d.token, name: name };
      room = d.room;
      finished = false;
      renderRoom();
      startLobbyTimer();
    }, function (e) { msg($('pvp-entry-msg'), e.message || '创建失败', false); });
  }

  function joinRoom() {
    if (!online()) { renderEntry('房间对决需要联网版本：请通过上线后的网址访问本游戏', false); return; }
    var inp = $('pvp-code-input');
    var code = inp ? String(inp.value || '').replace(/\D/g, '') : '';
    if (!/^\d{4}$/.test(code)) { msg($('pvp-entry-msg'), '请输入 4 位数字房号', false); return; }
    if (session) { msg($('pvp-entry-msg'), '你已在房间中，请先离开当前房间', false); return; }
    var cur = window.Login && Login.current();
    var name = (cur && cur.name) || '玩家';
    msg($('pvp-entry-msg'), '正在加入房间…', true);
    api('join', { roomId: code, name: name }).then(function (d) {
      session = { roomId: d.roomId, playerId: d.playerId, token: d.token, name: name };
      room = d.room;
      finished = false;
      if (inp) inp.value = '';
      msg($('pvp-entry-msg'), '', false);
      renderRoom();
      startLobbyTimer();
    }, function (e) { msg($('pvp-entry-msg'), e.message || '加入失败', false); });
  }

  function startMatch() {
    if (!session) return;
    msg($('pvp-room-msg'), '正在开始对决…', true);
    api('start', { roomId: session.roomId, playerId: session.playerId, token: session.token }).then(function (d) {
      onSnapshot(d.room);
      renderRoom();
      if (hooks.onStart) hooks.onStart(session, d.room);
    }, function (e) { msg($('pvp-room-msg'), e.message || '无法开始', false); });
  }

  function leaveRoom(silent) {
    var s = session;
    stopLobbyTimer();
    if (s && online() && !silent) {
      try {
        api('leave', { roomId: s.roomId, playerId: s.playerId, token: s.token }).catch(function () {});
      } catch (e) {}
    }
    session = null; room = null; pendingHits = [];
  }

  function leaveToTitle() {
    leaveRoom(false);
    if (inMatch) exit();
    var sp = $('screen-pvp'); if (sp) sp.classList.remove('active');
    if (hooks.onTitle) hooks.onTitle();
  }

  function backToEntry() {
    leaveRoom(false);
    renderEntry('', false);
  }

  /* ---------------- 竞技场 ---------------- */
  function floorTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 512;
    var g = c.getContext('2d');
    g.fillStyle = '#0b1216'; g.fillRect(0, 0, 512, 512);
    g.strokeStyle = 'rgba(95,240,216,0.16)'; g.lineWidth = 1;
    var step = 512 / GN;
    for (var i = 0; i <= GN; i++) {
      g.beginPath(); g.moveTo(i * step, 0); g.lineTo(i * step, 512); g.stroke();
      g.beginPath(); g.moveTo(0, i * step); g.lineTo(512, i * step); g.stroke();
    }
    g.strokeStyle = 'rgba(95,240,216,0.3)'; g.lineWidth = 3;
    g.strokeRect(6, 6, 500, 500);
    var t = new THREE.CanvasTexture(c);
    return t;
  }

  function buildArena() {
    var group = new THREE.Group();
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(GN * CELL, GN * CELL),
      new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.92, metalness: 0.08 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(GN * CELL / 2, 0, GN * CELL / 2);
    group.add(floor);

    var mats = {
      1: new THREE.MeshStandardMaterial({ color: 0x2c3840, roughness: 0.78, metalness: 0.32 }),
      2: new THREE.MeshStandardMaterial({ color: 0x3d4a52, roughness: 0.72, metalness: 0.36 }),
      3: new THREE.MeshStandardMaterial({ color: 0x6b5a3c, roughness: 0.82, metalness: 0.18 }),
      4: new THREE.MeshStandardMaterial({ color: 0x34444c, roughness: 0.7, metalness: 0.4 })
    };
    var heights = { 1: 3.4, 2: 2.4, 3: 1.15, 4: 2.9 };
    var trimMat = new THREE.MeshBasicMaterial({ color: 0x5ff0d8 });
    var warnMat = new THREE.MeshBasicMaterial({ color: 0xffb060 });
    var colliders = [];

    for (var z = 0; z < GN; z++) {
      for (var x = 0; x < GN; x++) {
        var v = LAYOUT[z][x];
        if (!v) continue;
        var h = heights[v];
        var m = new THREE.Mesh(new THREE.BoxGeometry(CELL, h, CELL), mats[v]);
        m.position.set((x + 0.5) * CELL, h / 2, (z + 0.5) * CELL);
        group.add(m);
        if (v !== 1) {
          // 掩体顶部发光警示条（矮掩体橙色，其余青色）
          var strip = new THREE.Mesh(
            new THREE.BoxGeometry(CELL * (v === 2 ? 0.86 : 0.7), 0.05, 0.08),
            v === 3 ? warnMat : trimMat
          );
          strip.position.set((x + 0.5) * CELL, h + 0.02, (z + 0.5) * CELL + CELL / 2 - 0.12);
          group.add(strip);
          colliders.push(m);
        } else {
          m.userData.wall = true;
          colliders.push(m);
        }
      }
    }

    var hemi = new THREE.HemisphereLight(0xbfe8ff, 0x1a2428, 0.95);
    var dir = new THREE.DirectionalLight(0xffe6c8, 1.35);
    dir.position.set(24, 34, 12);
    group.add(hemi);
    group.add(dir);
    lights = [hemi, dir];

    scene.add(group);
    arena = group;

    Level.setSolid(function (cx, cy) {
      if (cx < 0 || cy < 0 || cx >= GN || cy >= GN) return true;
      return LAYOUT[cy][cx] !== 0;
    });
    Level.setFloor(null);
    Level.setColliders(colliders);
  }

  function disposeGroup(g) {
    if (!g) return;
    if (g.parent) g.parent.remove(g);
    g.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (Array.isArray(o.material)) o.material.forEach(function (m) { m.dispose(); });
        else o.material.dispose();
      }
    });
  }

  function buildAvatar(remote) {
    if (avatar) { disposeGroup(avatar); avatar = null; hitboxes = []; }
    remoteRef = { id: remote.id, name: remote.name };
    var g = null;
    if (window.Armory && Armory.buildBodyModel) {
      g = Armory.buildBodyModel(Armory.skinPalette());
      try { if (Armory.attachBodyGun) Armory.attachBodyGun(g, 'rifle'); } catch (e) {}
    } else {
      g = new THREE.Group();
    }
    // 命中盒（不可见，用于本地射线命中判定）
    var hm = new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false });
    var bodyBox = new THREE.Mesh(new THREE.BoxGeometry(0.66, 1.2, 0.44), hm);
    bodyBox.position.y = 0.98;
    bodyBox.userData.enemy = remoteRef;
    bodyBox.userData.head = false;
    g.add(bodyBox);
    var headBox = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.36, 0.36), hm);
    headBox.position.y = 1.66;
    headBox.userData.enemy = remoteRef;
    headBox.userData.head = true;
    g.add(headBox);
    hitboxes = [bodyBox, headBox];
    g.position.set(remote.x, remote.y || 0, remote.z);
    g.rotation.y = remote.yaw || 0;
    g.visible = !remote.dead;
    remoteCur.set(remote.x, remote.y || 0, remote.z);
    remoteTgt.copy(remoteCur);
    remoteYawCur = remoteYawTgt = remote.yaw || 0;
    hasRemote = true;
    scene.add(g);
    avatar = g;
  }

  /* ---------------- 快照处理 ---------------- */
  function onSnapshot(snap) {
    room = snap;
    if (!inMatch) return;
    var self = getPlayer(session.playerId);
    var other = getOther(session.playerId);
    if (other) {
      if (!remoteRef || remoteRef.id !== other.id) buildAvatar(other);
      else if (avatar) {
        remoteTgt.set(other.x, other.y || 0, other.z);
        remoteYawTgt = other.yaw || 0;
        avatar.visible = !other.dead && snap.state === 'playing';
      }
    }
    if (!self) return;
    if (snap.state === 'playing') {
      if (self.dead) {
        if (!selfDead) {
          selfDead = true;
          deadUntil = self.respawnAt || (snap.now + 3000);
          P.hp = 0;
          if (hooks.onSelfDie) hooks.onSelfDie(self);
        }
      } else if (selfDead) {
        selfDead = false;
        P.hp = 100;
        lastSelfHp = 100;
        P.pos.set(self.x, 0, self.z);
        P.vel.set(0, 0, 0);
        P.yaw = self.yaw;
        P.pitch = 0;
        pendingHits = [];
        if (hooks.onSelfRespawn) hooks.onSelfRespawn(self);
      } else if (self.hp < lastSelfHp) {
        var delta = lastSelfHp - self.hp;
        lastSelfHp = self.hp;
        if (hooks.onSelfDamage) hooks.onSelfDamage(delta, other, self);
      } else {
        lastSelfHp = self.hp;
      }
    }
    if (snap.state === 'ended' && !finished) {
      finished = true;
      syncBusy = false;
      selfDead = false;
      if (hooks.onEnd) hooks.onEnd(snap);
    }
  }

  /* ---------------- 对局内接口 ---------------- */
  function enter(sessionArg, snapshot) {
    session = sessionArg;
    room = snapshot;
    inMatch = true;
    finished = false;
    selfDead = false;
    pendingHits = [];
    syncAcc = 0; syncBusy = false;
    lastSelfHp = 100;
    hasRemote = false; remoteRef = null;
    buildArena();
    var self = getPlayer(session.playerId);
    if (self) {
      P.pos.set(self.x, 0, self.z);
      P.vel.set(0, 0, 0);
      P.yaw = self.yaw || 0;
      P.pitch = 0;
      P.hp = 100;
      P.invuln = 1.2;
    }
    var other = getOther(session.playerId);
    if (other) buildAvatar(other);
    document.body.classList.add('pvp-active');
    var hud = $('pvp-hud'); if (hud) hud.classList.add('on');
    updateHud();
  }

  function exit() {
    if (avatar) { disposeGroup(avatar); avatar = null; }
    hitboxes = []; remoteRef = null; hasRemote = false;
    if (arena) { disposeGroup(arena); arena = null; }
    lights = [];
    Level.setSolid(null);
    Level.setFloor(null);
    Level.setColliders([]);
    inMatch = false;
    syncBusy = false;
    pendingHits = [];
    document.body.classList.remove('pvp-active');
    var hud = $('pvp-hud'); if (hud) hud.classList.remove('on');
  }

  function update(dt) {
    if (!inMatch) return;
    syncAcc += dt;
    if (syncAcc >= 0.12) {
      syncAcc = 0;
      doSync();
    }
    // 远程玩家插值
    if (avatar && hasRemote) {
      var k = Math.min(1, dt * 14);
      remoteCur.lerp(remoteTgt, k);
      avatar.position.copy(remoteCur);
      var dy = ((remoteYawTgt - remoteYawCur + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      remoteYawCur += dy * k;
      avatar.rotation.y = remoteYawCur;
    }
    updateHud();
  }

  function doSync() {
    if (syncBusy || !session || finished) return;
    syncBusy = true;
    var hits = pendingHits;
    pendingHits = [];
    api('sync', {
      roomId: session.roomId, playerId: session.playerId, token: session.token,
      self: { x: +P.pos.x.toFixed(2), y: +P.pos.y.toFixed(2), z: +P.pos.z.toFixed(2), yaw: +P.yaw.toFixed(3), hp: selfDead ? 0 : Math.max(1, Math.round(P.hp)) },
      hits: hits
    }).then(function (d) {
      syncBusy = false;
      if (!inMatch) return;
      onSnapshot(d.room);
    }, function () {
      syncBusy = false;
    });
  }

  function updateHud() {
    if (!session || !room) return;
    var self = getPlayer(session.playerId), other = getOther(session.playerId);
    var c = $('ph-code'); if (c) c.textContent = session.roomId;
    var me = $('ph-me'); if (me) me.textContent = self ? self.kills : 0;
    var op = $('ph-opp'); if (op) op.textContent = other ? other.kills : 0;
    var on = $('ph-opp-name'); if (on) on.textContent = other ? other.name : '等待对手';
    var hp = $('ph-opp-hp');
    if (hp) {
      var pct = other ? Math.max(0, Math.min(100, other.hp)) : 0;
      hp.style.width = pct + '%';
      hp.style.background = pct > 50 ? '#5ff0d8' : (pct > 25 ? '#ffb060' : '#ff5a4a');
    }
    var rs = $('ph-respawn');
    if (rs) {
      if (selfDead) {
        var left = Math.max(0, (deadUntil - Date.now()) / 1000);
        rs.textContent = '你被击倒 · ' + left.toFixed(1) + ' 秒后重生';
        rs.classList.add('on');
      } else {
        rs.classList.remove('on');
      }
    }
  }

  /* ---------------- 供 Weapons 调用 ---------------- */
  function damage(enemy, dmg, point, head) {
    if (!inMatch || !enemy || !enemy.id || !session) return false;
    if (!remoteRef || enemy.id !== remoteRef.id) return false;
    if (pendingHits.length < 24) pendingHits.push({ target: enemy.id, dmg: Math.round(dmg * 10) / 10, head: !!head });
    var o = getOther(session.playerId);
    return !!(o && o.hp - dmg <= 0);
  }

  function raycastList() {
    if (!inMatch || !avatar || !avatar.visible || !hasRemote) return [];
    var o = getOther(session.playerId);
    if (o && o.dead) return [];
    return hitboxes;
  }

  /* ---------------- 初始化 / 事件绑定 ---------------- */
  function init(sc, cam, playerObj, hk) {
    scene = sc; camera = cam; P = playerObj; hooks = hk || {};
    var bc = $('btn-pvp-create'); if (bc) bc.onclick = function () { if (!session) createRoom(); };
    var bj = $('btn-pvp-join'); if (bj) bj.onclick = function () { if (!session) joinRoom(); };
    var inp = $('pvp-code-input');
    if (inp) inp.addEventListener('keydown', function (e) { if (e.key === 'Enter') joinRoom(); });
    var bs = $('btn-pvp-start'); if (bs) bs.onclick = startMatch;
    var bl = $('btn-pvp-leave'); if (bl) bl.onclick = backToEntry;
    var bb = $('btn-pvp-back'); if (bb) bb.onclick = leaveToTitle;
  }

  return {
    init: init,
    openLobby: openLobby,
    enter: enter,
    exit: exit,
    update: update,
    damage: damage,
    raycastList: raycastList,
    active: function () { return inMatch; },
    selfDead: function () { return selfDead; },
    session: function () { return session; },
    room: function () { return room; },
    showResult: function (snap) {
      room = snap;
      showScreen();
      renderRoom();
      startLobbyTimer();
    },
    leaveToTitle: leaveToTitle
  };
})();
