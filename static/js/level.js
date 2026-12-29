/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  设施关卡（第 1 章 / 普通战役）
   grid 编码：0 地板、1 墙、2 反应堆门、3 实体掩体（高约 1.7~2.2m）
   ============================================================ */
window.Level = (function () {
  'use strict';

  var CELL = 3.2, H = 4.4;
  var MAP_W = 44, MAP_H = 34;

  var grid = [];
  var scene;
  var doorMeshes = {};
  var lamps = [];
  var flickers = [];
  var fans = [];
  var reactorRings = [];
  var beaconMats = [];
  var ringMat = null;
  var terminalPos = new THREE.Vector3();
  var reactorPos = new THREE.Vector3();
  var exitPos = new THREE.Vector3();
  var startPos = new THREE.Vector3();
  var enemySpawns = [];
  var flow = null, flowTarget = null;
  var colliders = [];
  var time = 0;

  var ROOMS = [
    { id: 'entry', x: 3, y: 12, w: 8, h: 7 },
    { id: 'atrium', x: 16, y: 8, w: 12, h: 12 },
    { id: 'power', x: 16, y: 24, w: 9, h: 7 },
    { id: 'reactor', x: 32, y: 11, w: 9, h: 9 }
  ];

  var CORRIDORS = [
    { x: 11, y: 14, w: 5, h: 2 },     // entry -> atrium
    { x: 19, y: 20, w: 2, h: 4 },     // atrium -> power
    { x: 28, y: 14, w: 4, h: 2 }      // atrium -> reactor
  ];

  var DOORS = {
    reactor: { x: 30, y: 14, w: 1, h: 2, open: false }
  };

  // 精选实体掩体候选（固定顺序、确定性筛选，reset 后完全一致）
  var COVER_CANDIDATES = [
    // 入口舱四角设备堆（避开出生点 6,15 与出口 4,15）
    [4, 12, 'crate'], [9, 12, 'cabinet'], [4, 18, 'barrel'], [9, 18, 'crate'],
    [5, 13, 'coolant'], [9, 13, 'crate'], [3, 17, 'barrel'], [10, 12, 'cabinet'],
    // 中庭内岛式掩体（避开走廊口、刷怪点与任务点）
    [18, 11, 'crate'], [22, 12, 'cabinet'], [26, 12, 'coolant'], [17, 16, 'barrel'],
    [22, 16, 'crate'], [26, 18, 'cabinet'], [22, 9, 'coolant'], [27, 11, 'crate'],
    [17, 12, 'barrel'], [21, 14, 'crate'], [23, 15, 'cabinet'], [26, 17, 'crate'],
    // 配电室掩体（避开终端 21,28、数据核心 18,27、刷怪点 18,26 / 22,29）
    [17, 25, 'cabinet'], [24, 25, 'coolant'], [17, 30, 'crate'], [24, 30, 'barrel'],
    [20, 25, 'crate'], [23, 26, 'cabinet'], [16, 29, 'barrel'], [24, 29, 'crate'],
    // 反应堆室外围掩体（避开核心 36,15、门 30,14/15、刷怪点 33,13 / 38,16 / 34,18）
    [33, 12, 'crate'], [38, 12, 'cabinet'], [33, 19, 'barrel'], [39, 18, 'crate'],
    [40, 13, 'coolant'], [34, 11, 'cabinet'], [39, 11, 'crate'], [33, 18, 'crate']
  ];

  function cellIndex(x, y) { return y * MAP_W + x; }

  function fillRect(x, y, w, h, v) {
    for (var yy = y; yy < y + h; yy++) {
      for (var xx = x; xx < x + w; xx++) {
        if (xx < 0 || yy < 0 || xx >= MAP_W || yy >= MAP_H) continue;
        grid[cellIndex(xx, yy)] = v;
      }
    }
  }

  function crossMark(set, cx, cy, r) {
    for (var dx = -r; dx <= r; dx++) {
      for (var dy = -r; dy <= r; dy++) {
        if (Math.abs(dx) + Math.abs(dy) <= r) set[cellIndex(cx + dx, cy + dy)] = 1;
      }
    }
  }

  // 网格 BFS（doorOpen 决定反应堆门格是否可通行）
  function gridBFS(sx, sy, doorOpen) {
    var seen = new Uint8Array(MAP_W * MAP_H);
    function walkable(x, y) {
      if (x < 0 || y < 0 || x >= MAP_W || y >= MAP_H) return false;
      var v = grid[cellIndex(x, y)];
      return v === 0 || (doorOpen && v === 2);
    }
    if (!walkable(sx, sy)) return seen;
    var s = cellIndex(sx, sy);
    seen[s] = 1;
    var q = [s], h = 0;
    var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (h < q.length) {
      var c = q[h++], cx = c % MAP_W, cy = (c / MAP_W) | 0;
      for (var i = 0; i < 4; i++) {
        var nx = cx + nb[i][0], ny = cy + nb[i][1];
        if (!walkable(nx, ny)) continue;
        var ni = cellIndex(nx, ny);
        if (seen[ni]) continue;
        seen[ni] = 1;
        q.push(ni);
      }
    }
    return seen;
  }

  function coversConnected() {
    var full = gridBFS(6, 15, true);
    var closed = gridBFS(6, 15, false);
    // 门开时：终端、核心、所有刷怪点、扩展任务点均可达
    var mustFull = [[21, 28], [36, 15], [18, 27], [24, 10], [25, 17], [3, 15], [6, 15],
      [20, 10], [24, 16], [18, 17], [25, 9], [33, 13], [38, 16], [34, 18], [18, 26], [22, 29], [6, 14], [8, 17],
      [20, 12], [24, 15], [22, 17], [19, 10]];
    for (var i = 0; i < mustFull.length; i++) {
      if (!full[cellIndex(mustFull[i][0], mustFull[i][1])]) return false;
    }
    // 门关时：配电终端与入口仍可达
    return !!(closed[cellIndex(21, 28)] && closed[cellIndex(6, 15)]);
  }

  function placeFacilityCovers() {
    var prot = new Uint8Array(MAP_W * MAP_H);
    crossMark(prot, 6, 15, 2);   // startPos
    crossMark(prot, 4, 15, 1);   // exitPos
    crossMark(prot, 21, 28, 1);  // terminal
    crossMark(prot, 36, 15, 1);  // reactor core 周边留出环形站位
    crossMark(prot, 18, 27, 1);  // fcell1
    crossMark(prot, 24, 10, 1);  // fcell2
    crossMark(prot, 25, 17, 1);  // tech1
    [[20, 10], [24, 16], [18, 17], [25, 9], [33, 13], [38, 16], [34, 18], [18, 26], [22, 29], [6, 14], [8, 17],
     [20, 12], [24, 15], [22, 17], [19, 10]].forEach(function (s) { crossMark(prot, s[0], s[1], 1); });
    // 走廊格及一圈 dilation 保护（保证门口进出与转角顺畅）
    CORRIDORS.forEach(function (c) {
      for (var y = c.y - 1; y <= c.y + c.h; y++) {
        for (var x = c.x - 1; x <= c.x + c.w; x++) {
          if (x >= 0 && y >= 0 && x < MAP_W && y < MAP_H) prot[cellIndex(x, y)] = 1;
        }
      }
    });
    // 反应堆四根冷却竖管位置保护
    [[35, 14], [35, 16], [37, 14], [37, 16]].forEach(function (p) { prot[cellIndex(p[0], p[1])] = 1; });

    COVER_CANDIDATES.forEach(function (cand) {
      var cx = cand[0], cy = cand[1];
      if (cx < 1 || cy < 1 || cx >= MAP_W - 1 || cy >= MAP_H - 1) return;
      var id = cellIndex(cx, cy);
      if (grid[id] !== 0 || prot[id]) return;
      var openNb = 0;
      [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (d) {
        var nx = cx + d[0], ny = cy + d[1];
        if (nx >= 0 && ny >= 0 && nx < MAP_W && ny < MAP_H && grid[cellIndex(nx, ny)] === 0) openNb++;
      });
      if (openNb < 3) return;
      grid[id] = 3;
      if (!coversConnected()) grid[id] = 0;
    });
  }

  function buildGrid() {
    grid = new Array(MAP_W * MAP_H).fill(1);
    ROOMS.forEach(function (r) { fillRect(r.x, r.y, r.w, r.h, 0); });
    CORRIDORS.forEach(function (c) { fillRect(c.x, c.y, c.w, c.h, 0); });
    Object.keys(DOORS).forEach(function (k) {
      var d = DOORS[k];
      fillRect(d.x, d.y, d.w, d.h, 2);
    });
    placeFacilityCovers();
  }

  var extSolid = null, extColliders = [], extFloor = null;
  function isSolid(cx, cy) {
    if (extSolid) return extSolid(cx, cy);
    if (cx < 0 || cy < 0 || cx >= MAP_W || cy >= MAP_H) return true;
    return grid[cellIndex(cx, cy)] !== 0;
  }

  function isFloor(cx, cy) {
    if (extFloor) return extFloor(cx, cy);
    if (cx < 0 || cy < 0 || cx >= MAP_W || cy >= MAP_H) return false;
    return grid[cellIndex(cx, cy)] === 0;
  }

  // 整墙（1 墙 / 2 未开门）判定：掩体 3 不生成整墙立面，但邻墙需要画出贴掩体的墙面
  function isWallCell(cx, cy) {
    if (cx < 0 || cy < 0 || cx >= MAP_W || cy >= MAP_H) return true;
    var v = grid[cellIndex(cx, cy)];
    return v === 1 || v === 2;
  }

  function worldToCell(x, z) {
    return { cx: Math.floor(x / CELL), cy: Math.floor(z / CELL) };
  }

  function cellCenter(cx, cy) {
    return new THREE.Vector3((cx + 0.5) * CELL, 0, (cy + 0.5) * CELL);
  }

  function inRoom(r, cx, cy) {
    return cx >= r.x && cx < r.x + r.w && cy >= r.y && cy < r.y + r.h;
  }

  /* ---------------- 材质 ---------------- */
  function wallTexture() {
    var S = 512;
    var cv = document.createElement('canvas');
    cv.width = cv.height = S;
    var c = cv.getContext('2d');
    c.fillStyle = '#2b373d';
    c.fillRect(0, 0, S, S);
    // 面板压边与明暗
    for (var y = 0; y < 4; y++) {
      for (var x = 0; x < 4; x++) {
        var shade = 0.82 + Math.random() * 0.3;
        c.fillStyle = 'rgb(' + Math.floor(48 * shade) + ',' + Math.floor(58 * shade) + ',' + Math.floor(63 * shade) + ')';
        c.fillRect(x * 128 + 3, y * 128 + 3, 122, 122);
        // 压边内框线
        c.strokeStyle = 'rgba(16,24,28,0.45)';
        c.lineWidth = 2;
        c.strokeRect(x * 128 + 8, y * 128 + 8, 112, 112);
        // 铆钉
        c.fillStyle = 'rgba(130,165,175,0.3)';
        [[10, 10], [118, 10], [10, 118], [118, 118]].forEach(function (p) {
          c.beginPath(); c.arc(x * 128 + p[0], y * 128 + p[1], 2.4, 0, 6.3); c.fill();
        });
      }
    }
    // 横向线槽与百叶风口
    c.fillStyle = '#1a252b';
    c.fillRect(0, 250, S, 10);
    c.fillStyle = '#46585e';
    c.fillRect(0, 248, S, 2);
    for (var v = 0; v < 2; v++) {
      var vx = 26 + v * 256, vy = 46;
      c.fillStyle = '#182227';
      c.fillRect(vx, vy, 76, 52);
      c.fillStyle = '#3c5058';
      for (var s = 0; s < 8; s++) c.fillRect(vx + 4, vy + 4 + s * 6, 68, 2);
    }
    // 污渍
    for (var i = 0; i < 160; i++) {
      var px = Math.random() * S, py = Math.random() * S;
      var r = 6 + Math.random() * 40;
      var g = c.createRadialGradient(px, py, 0, px, py, r);
      g.addColorStop(0, 'rgba(6,10,10,' + (0.05 + Math.random() * 0.18) + ')');
      g.addColorStop(1, 'rgba(6,10,10,0)');
      c.fillStyle = g;
      c.beginPath(); c.arc(px, py, r, 0, 6.3); c.fill();
    }
    // 锈迹
    for (var k = 0; k < 24; k++) {
      c.fillStyle = 'rgba(90,50,24,' + (0.05 + Math.random() * 0.12) + ')';
      c.fillRect(Math.random() * S, Math.random() * S, 4 + Math.random() * 26, 2 + Math.random() * 8);
    }
    // 底部黄黑警示踢脚带
    c.fillStyle = '#a88428';
    c.fillRect(0, 486, S, 26);
    c.fillStyle = '#161c20';
    for (var h = 0; h < 16; h++) {
      c.beginPath();
      c.moveTo(h * 34, 486); c.lineTo(h * 34 + 17, 486);
      c.lineTo(h * 34 + 3, 512); c.lineTo(h * 34 - 14, 512);
      c.closePath(); c.fill();
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  function floorTexture() {
    var S = 512;
    var cv = document.createElement('canvas');
    cv.width = cv.height = S;
    var c = cv.getContext('2d');
    c.fillStyle = '#1b2428';
    c.fillRect(0, 0, S, S);
    for (var i = 0; i < 4; i++) {
      for (var j = 0; j < 4; j++) {
        var s = 0.85 + Math.random() * 0.35;
        c.fillStyle = 'rgb(' + Math.floor(32 * s) + ',' + Math.floor(40 * s) + ',' + Math.floor(44 * s) + ')';
        c.fillRect(i * 128 + 2, j * 128 + 2, 124, 124);
        // 板角螺栓
        c.fillStyle = 'rgba(120,150,155,0.22)';
        [[8, 8], [120, 8], [8, 120], [120, 120]].forEach(function (p) {
          c.fillRect(i * 128 + p[0] - 1, j * 128 + p[1] - 1, 3, 3);
        });
      }
    }
    // 菱形防滑纹（人字交错，频率压低避免远景观感摩尔纹）
    c.strokeStyle = 'rgba(150,180,180,0.06)';
    c.lineWidth = 2;
    for (var g2 = 0; g2 < 20; g2++) {
      var y2 = g2 * 26;
      c.beginPath(); c.moveTo(0, y2); c.lineTo(S, y2 + 8); c.stroke();
      c.beginPath(); c.moveTo(0, y2 + 6); c.lineTo(S, y2 - 2); c.stroke();
    }
    for (var k = 0; k < 220; k++) {
      var px = Math.random() * S, py = Math.random() * S;
      var r = 4 + Math.random() * 30;
      var rg = c.createRadialGradient(px, py, 0, px, py, r);
      rg.addColorStop(0, 'rgba(0,0,0,' + (0.08 + Math.random() * 0.2) + ')');
      rg.addColorStop(1, 'rgba(0,0,0,0)');
      c.fillStyle = rg;
      c.beginPath(); c.arc(px, py, r, 0, 6.3); c.fill();
    }
    var tex = new THREE.CanvasTexture(cv);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.anisotropy = 8;
    return tex;
  }

  /* ---------------- 几何 ---------------- */
  var posArr = [], normArr = [], uvArr = [], idxArr = [];

  function addQuad(a, b, c, d, n) {
    var base = posArr.length / 3;
    var pts = [a, b, c, d];
    for (var i = 0; i < 4; i++) {
      posArr.push(pts[i].x, pts[i].y, pts[i].z);
      normArr.push(n.x, n.y, n.z);
      uvArr.push(pts[i].u, pts[i].v);
    }
    idxArr.push(base, base + 1, base + 2, base, base + 2, base + 3);
  }

  function V(x, y, z, u, v) { return { x: x, y: y, z: z, u: u, v: v }; }

  function buildWallGeometry() {
    posArr = []; normArr = []; uvArr = []; idxArr = [];
    var U = 3.2;

    for (var cy = 0; cy < MAP_H; cy++) {
      for (var cx = 0; cx < MAP_W; cx++) {
        if (!isWallCell(cx, cy)) continue;
        var x0 = cx * CELL, x1 = x0 + CELL;
        var z0 = cy * CELL, z1 = z0 + CELL;

        if (!isWallCell(cx - 1, cy)) {
          addQuad(
            V(x0, 0, z0, z0 / U, 0), V(x0, 0, z1, z1 / U, 0),
            V(x0, H, z1, z1 / U, H / U), V(x0, H, z0, z0 / U, H / U),
            { x: -1, y: 0, z: 0 }
          );
        }
        if (!isWallCell(cx + 1, cy)) {
          addQuad(
            V(x1, 0, z1, z1 / U, 0), V(x1, 0, z0, z0 / U, 0),
            V(x1, H, z0, z0 / U, H / U), V(x1, H, z1, z1 / U, H / U),
            { x: 1, y: 0, z: 0 }
          );
        }
        if (!isWallCell(cx, cy - 1)) {
          addQuad(
            V(x1, 0, z0, x1 / U, 0), V(x0, 0, z0, x0 / U, 0),
            V(x0, H, z0, x0 / U, H / U), V(x1, H, z0, x1 / U, H / U),
            { x: 0, y: 0, z: -1 }
          );
        }
        if (!isWallCell(cx, cy + 1)) {
          addQuad(
            V(x0, 0, z1, x0 / U, 0), V(x1, 0, z1, x1 / U, 0),
            V(x1, H, z1, x1 / U, H / U), V(x0, H, z1, x0 / U, H / U),
            { x: 0, y: 0, z: 1 }
          );
        }
      }
    }

    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(posArr, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(normArr, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uvArr, 2));
    g.setIndex(idxArr);
    return g;
  }

  function buildFloor() {
    var geo = new THREE.PlaneGeometry(MAP_W * CELL, MAP_H * CELL, 1, 1);
    geo.rotateX(-Math.PI / 2);
    var uv = geo.attributes.uv;
    var p = geo.attributes.position;
    for (var i = 0; i < p.count; i++) {
      uv.setXY(i, (p.getX(i) + MAP_W * CELL / 2) / 9, (p.getZ(i) + MAP_H * CELL / 2) / 9);
    }
    geo.translate(MAP_W * CELL / 2, 0, MAP_H * CELL / 2);
    var mat = new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.92, metalness: 0.1, color: 0x94a2a2 });
    var m = new THREE.Mesh(geo, mat);
    m.receiveShadow = true;
    scene.add(m);
    colliders.push(m);

    var cgeo = new THREE.PlaneGeometry(MAP_W * CELL, MAP_H * CELL, 1, 1);
    cgeo.rotateX(Math.PI / 2);
    cgeo.translate(MAP_W * CELL / 2, H, MAP_H * CELL / 2);
    var cmat = new THREE.MeshStandardMaterial({ map: floorTexture(), roughness: 0.94, metalness: 0.05, color: 0x6b7a7a });
    var cm = new THREE.Mesh(cgeo, cmat);
    scene.add(cm);
  }

  /* ---------------- 小工具 ---------------- */
  function mkBox(parent, w, h, d, m, x, y, z, shadow) {
    var o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    o.position.set(x, y, z);
    o.castShadow = shadow !== false;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }

  function mkCyl(parent, rt, rb, h, m, x, y, z, seg) {
    var o = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 10), m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    parent.add(o);
    return o;
  }

  function pushCol(m) {
    colliders.push(m);
    return m;
  }

  function poolTexture() {
    var cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    var g = cv.getContext('2d');
    var rg = g.createRadialGradient(64, 64, 2, 64, 64, 64);
    rg.addColorStop(0, 'rgba(255,255,255,0.85)');
    rg.addColorStop(0.45, 'rgba(255,255,255,0.3)');
    rg.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = rg;
    g.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(cv);
  }

  function groundPool(x, z, color, size, opacity, tex) {
    var m = new THREE.Mesh(
      new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: tex, color: color, transparent: true, opacity: opacity, depthWrite: false, blending: THREE.AdditiveBlending })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.024, z);
    scene.add(m);
  }

  function signMesh(text, sub, w, h, fgCss) {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 128;
    var g = cv.getContext('2d');
    g.fillStyle = '#101c22'; g.fillRect(0, 0, 512, 128);
    g.strokeStyle = fgCss; g.lineWidth = 6; g.strokeRect(5, 5, 502, 118);
    g.fillStyle = fgCss;
    g.font = 'bold 48px "PingFang SC", "Microsoft YaHei", sans-serif';
    g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(text, 256, 50, 476);
    g.font = '22px monospace';
    g.fillText(sub, 256, 98, 476);
    var m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(cv) })
    );
    return m;
  }

  /* ---------------- 实体掩体模型（grid=3，一次性创建） ---------------- */
  function buildCoverMeshes() {
    var cabMat = new THREE.MeshStandardMaterial({ color: 0x26383e, roughness: 0.62, metalness: 0.45, flatShading: true });
    var cabDark = new THREE.MeshStandardMaterial({ color: 0x121d22, roughness: 0.72, metalness: 0.4 });
    var wood = new THREE.MeshStandardMaterial({ color: 0x3a4c42, roughness: 0.82, metalness: 0.22, flatShading: true });
    var woodTrim = new THREE.MeshStandardMaterial({ color: 0x26342d, roughness: 0.85 });
    var rust = new THREE.MeshStandardMaterial({ color: 0x5a3422, roughness: 0.76, metalness: 0.35, flatShading: true });
    var olive = new THREE.MeshStandardMaterial({ color: 0x3a4a3c, roughness: 0.8, metalness: 0.28, flatShading: true });
    var pipeM = new THREE.MeshStandardMaterial({ color: 0x4a5e64, roughness: 0.45, metalness: 0.65 });
    var ledG = new THREE.MeshBasicMaterial({ color: 0x5ff0d8 });
    var ledA = new THREE.MeshBasicMaterial({ color: 0xff9a3c });

    for (var cy = 0; cy < MAP_H; cy++) {
      for (var cx = 0; cx < MAP_W; cx++) {
        if (grid[cellIndex(cx, cy)] !== 3) continue;
        var p = cellCenter(cx, cy);
        var g = new THREE.Group();
        g.position.set(p.x, 0, p.z);
        scene.add(g);
        var style = 'crate';
        for (var i = 0; i < COVER_CANDIDATES.length; i++) {
          if (COVER_CANDIDATES[i][0] === cx && COVER_CANDIDATES[i][1] === cy) style = COVER_CANDIDATES[i][2];
        }

        if (style === 'cabinet') {
          pushCol(mkBox(g, 1.22, 2.15, 1.35, cabMat, -0.62, 1.075, 0));
          pushCol(mkBox(g, 1.22, 1.95, 1.35, cabMat, 0.62, 0.975, 0));
          mkBox(g, 2.56, 0.12, 1.48, cabDark, 0, 2.18, 0);
          for (var v = 0; v < 6; v++) {
            mkBox(g, 0.92, 0.05, 0.04, cabDark, -0.62, 0.55 + v * 0.17, 0.69, false);
            mkBox(g, 0.92, 0.05, 0.04, cabDark, 0.62, 0.55 + v * 0.17, 0.69, false);
          }
          mkBox(g, 0.42, 0.32, 0.04, ledG, -0.62, 1.72, 0.69, false);
          mkBox(g, 0.2, 0.1, 0.04, ledA, 0.62, 1.72, 0.69, false);
          mkCyl(g, 0.07, 0.07, 2.2, pipeM, -1.05, 3.25, -0.35, 8);
          // 顶部横梁连接至天花板
          mkBox(g, 2.2, 0.14, 0.2, cabDark, 0, 3.85, -0.35);
          // 背面百叶与四面立柱包边、侧板框线、底座
          for (var v2 = 0; v2 < 6; v2++) {
            mkBox(g, 0.92, 0.05, 0.04, cabDark, -0.62, 0.55 + v2 * 0.17, -0.69, false);
            mkBox(g, 0.92, 0.05, 0.04, cabDark, 0.62, 0.55 + v2 * 0.17, -0.69, false);
          }
          [-1.24, 0, 1.24].forEach(function (px) { mkBox(g, 0.07, 2.2, 1.4, cabDark, px, 1.1, 0); });
          [-1.25, 1.25].forEach(function (px) {
            mkBox(g, 0.04, 0.06, 1.0, cabDark, px, 0.45, 0, false);
            mkBox(g, 0.04, 0.06, 1.0, cabDark, px, 1.85, 0, false);
          });
          mkBox(g, 2.6, 0.14, 1.44, cabDark, 0, 0.07, 0);
        } else if (style === 'coolant') {
          pushCol(mkBox(g, 2.5, 0.24, 2.2, cabDark, 0, 0.12, 0));
          var tank = pushCol(mkCyl(g, 0.85, 0.85, 2.2, pipeM, 0, 1.25, 0, 14));
          tank.rotation.z = Math.PI / 2;
          mkCyl(g, 0.88, 0.88, 0.12, cabDark, -0.8, 1.25, 0, 14).rotation.z = Math.PI / 2;
          mkCyl(g, 0.88, 0.88, 0.12, cabDark, 0.8, 1.25, 0, 14).rotation.z = Math.PI / 2;
          pushCol(mkBox(g, 0.85, 1.3, 0.95, cabMat, 0.68, 0.9, 0.45));
          // 竖直接顶立管（位于格中心区域，在 3.2m 格内）
          mkCyl(g, 0.13, 0.13, 2.3, pipeM, -0.85, 3.25, -0.4, 8);
          mkBox(g, 0.6, 0.18, 0.06, ledG, 0.68, 1.25, 0.94, false);
          var valve = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.03, 6, 14), rust);
          valve.position.set(0, 2.22, 0.3);
          g.add(valve);
        } else if (style === 'barrel') {
          // 油桶簇 + 板条箱（主箱体与桶身入 colliders）
          var posB = [[-0.62, -0.55], [0.32, -0.68], [-0.5, 0.38]];
          posB.forEach(function (bp, k) {
            var b = pushCol(mkCyl(g, 0.44, 0.44, 1.28, k === 1 ? olive : rust, bp[0], 0.64, bp[1], 12));
            mkCyl(g, 0.45, 0.45, 0.06, cabDark, bp[0], 0.42, bp[1], 12);
            mkCyl(g, 0.45, 0.45, 0.06, cabDark, bp[0], 1.0, bp[1], 12);
          });
          pushCol(mkBox(g, 1.3, 1.55, 1.3, wood, 0.6, 0.775, 0.5));
          mkBox(g, 1.34, 0.1, 1.34, woodTrim, 0.6, 1.56, 0.5);
        } else {
          // 板条箱堆
          pushCol(mkBox(g, 1.5, 1.5, 1.5, wood, -0.45, 0.75, -0.35));
          pushCol(mkBox(g, 1.25, 1.15, 1.25, olive, 0.78, 0.575, 0.55));
          pushCol(mkBox(g, 1.05, 0.85, 1.05, wood, -0.4, 1.92, -0.3));
          mkBox(g, 1.56, 0.1, 1.56, woodTrim, -0.45, 1.52, -0.35);
          mkBox(g, 0.1, 1.5, 1.54, woodTrim, -0.45, 0.75, -0.35);
          // 木箱四面横档与箱框，消除光板侧面
          [-1.11, 0.41].forEach(function (zFace) {
            mkBox(g, 1.52, 0.09, 0.05, woodTrim, -0.45, 0.28, zFace);
            mkBox(g, 1.52, 0.09, 0.05, woodTrim, -0.45, 1.2, zFace);
            mkBox(g, 0.09, 1.5, 0.05, woodTrim, -1.16, 0.75, zFace);
            mkBox(g, 0.09, 1.5, 0.05, woodTrim, 0.26, 0.75, zFace);
          });
          mkBox(g, 0.05, 0.09, 1.52, woodTrim, -1.21, 0.3, -0.35);
          mkBox(g, 0.05, 0.09, 1.52, woodTrim, -1.21, 1.2, -0.35);
          mkBox(g, 0.05, 0.09, 1.52, woodTrim, 0.31, 0.3, -0.35);
          mkBox(g, 0.05, 0.09, 1.52, woodTrim, 0.31, 1.2, -0.35);
          mkBox(g, 1.1, 0.08, 1.1, woodTrim, -0.4, 2.36, -0.3);
          mkBox(g, 0.5, 0.25, 0.05, ledA, -0.45, 0.9, 0.42, false);
        }
      }
    }
  }

  /* ---------------- 天花钢梁与保温管道（高度 ≤4.2m，避开相机 4.6m） ---------------- */
  function buildCeilingDetail() {
    var beamM = new THREE.MeshStandardMaterial({ color: 0x1f2b31, roughness: 0.65, metalness: 0.6 });
    var pipeM = new THREE.MeshStandardMaterial({ color: 0x35525a, roughness: 0.5, metalness: 0.6 });
    var pipeM2 = new THREE.MeshStandardMaterial({ color: 0x544638, roughness: 0.55, metalness: 0.55 });
    var flangeM = new THREE.MeshStandardMaterial({ color: 0x1a262c, roughness: 0.6, metalness: 0.65 });
    var coveM = new THREE.MeshBasicMaterial({ color: 0x3fb8c4 });
    var warmCoveM = new THREE.MeshBasicMaterial({ color: 0xd88a4a });

    // 走廊天花：横梁 + 双管 + 吊杆
    CORRIDORS.forEach(function (c, ci) {
      var horiz = c.w > c.h;
      var x0 = c.x * CELL, z0 = c.y * CELL, len = (horiz ? c.w : c.h) * CELL, w = (horiz ? c.h : c.w) * CELL;
      // 横向钢梁每 1.5 格一根
      for (var t = 0.8; t < (horiz ? c.w : c.h); t += 1.5) {
        var bx = horiz ? x0 + t * CELL : x0 + w / 2;
        var bz = horiz ? z0 + w / 2 : z0 + t * CELL;
        mkBox(scene, horiz ? 0.24 : w - 0.2, 0.24, horiz ? w - 0.2 : 0.24, beamM, bx, 4.22, bz);
      }
      // 两条沿走廊的保温管道（y=3.92，半径 0.12 → 顶 4.04）
      [-w / 2 + 0.85, w / 2 - 0.85].forEach(function (off, pi) {
        var pm = (ci + pi) % 2 ? pipeM2 : pipeM;
        var px = horiz ? x0 + len / 2 : x0 + w / 2 + off;
        var pz = horiz ? z0 + w / 2 + off : z0 + len / 2;
        var p = mkCyl(scene, 0.12, 0.12, len, pm, px, 3.92, pz, 10);
        if (horiz) p.rotation.z = Math.PI / 2; else p.rotation.x = Math.PI / 2;
        for (var f = 1; f < (horiz ? c.w : c.h); f += 2) {
          var fx = horiz ? x0 + f * CELL : px;
          var fz = horiz ? pz : z0 + f * CELL;
          var ring = mkCyl(scene, 0.16, 0.16, 0.1, flangeM, fx, 3.92, fz, 10);
          if (horiz) ring.rotation.z = Math.PI / 2; else ring.rotation.x = Math.PI / 2;
          // 吊杆
          mkCyl(scene, 0.025, 0.025, 0.46, flangeM, fx, 4.17, fz, 6);
        }
      });
      // 走廊天花连续冷青灯带（贴走廊中央顶棚下方，勾出纵深与梁管轮廓）
      var strip = mkBox(scene, horiz ? len : 0.09, 0.05, horiz ? 0.09 : len, ci === 2 ? warmCoveM : coveM, x0 + (horiz ? len / 2 : w / 2), H - 0.12, z0 + (horiz ? w / 2 : len / 2), false);
      mkBox(scene, horiz ? len : 0.2, 0.08, horiz ? 0.2 : len, flangeM, strip.position.x, H - 0.06, strip.position.z, false);
    });

    // 房间周边沿墙顶管线（距墙内面 0.62m，沿房间边缘一圈，不横穿房间中心，保证俯瞰运镜通透）
    ROOMS.forEach(function (r) {
      var x0 = r.x * CELL + 0.62, x1 = (r.x + r.w) * CELL - 0.62;
      var z0 = r.y * CELL + 0.62, z1 = (r.y + r.h) * CELL - 0.62;
      var runs = [
        { x: (x0 + x1) / 2, z: z0, horiz: true, len: x1 - x0 },
        { x: (x0 + x1) / 2, z: z1, horiz: true, len: x1 - x0 },
        { x: x0, z: (z0 + z1) / 2, horiz: false, len: z1 - z0 },
        { x: x1, z: (z0 + z1) / 2, horiz: false, len: z1 - z0 }
      ];
      runs.forEach(function (rn, ri) {
        var p = mkCyl(scene, 0.11, 0.11, rn.len, ri % 2 ? pipeM2 : pipeM, rn.x, 3.96, rn.z, 8);
        if (rn.horiz) p.rotation.z = Math.PI / 2; else p.rotation.x = Math.PI / 2;
        // 沿墙顶灯槽（靠近墙根边缘，照亮空间轮廓且不冲淡中心阴影层次）
        mkBox(scene, rn.horiz ? rn.len - 1.2 : 0.07, 0.06, rn.horiz ? 0.07 : rn.len - 1.2, r.id === 'reactor' ? warmCoveM : coveM, rn.x, 3.72, rn.z, false);
      });
      // 房间四周角部纵向钢柱包边（在墙体内侧贴墙 0.22m，高度到顶）
      var cols = [[r.x * CELL + 0.22, r.y * CELL + 0.22], [(r.x + r.w) * CELL - 0.22, r.y * CELL + 0.22],
        [r.x * CELL + 0.22, (r.y + r.h) * CELL - 0.22], [(r.x + r.w) * CELL - 0.22, (r.y + r.h) * CELL - 0.22]];
      cols.forEach(function (cp) {
        mkBox(scene, 0.28, H, 0.28, beamM, cp[0], H / 2, cp[1], false);
      });
    });
  }

  /* ---------------- 门框、门楣与房间标牌 ---------------- */
  function buildDoorFramesAndSigns() {
    var frameM = new THREE.MeshStandardMaterial({ color: 0x283840, roughness: 0.6, metalness: 0.55 });
    var stripM = new THREE.MeshBasicMaterial({ color: 0x5ff0d8 });

    // 在走廊两端开口加门楣横梁（底 3.6m，顶 4.16m）与房间标牌
    var lintels = [
      { x: 11.5 * CELL, z: 15 * CELL, horizDoorZ: true, label: '入口舱', sub: 'ENTRY · 01', faceOffset: 0.38 },
      { x: 16.5 * CELL, z: 15 * CELL, horizDoorZ: true, label: '中庭', sub: 'ATRIUM · 02', faceOffset: 0.38 },
      { x: 20 * CELL, z: 20 * CELL, horizDoorZ: false, label: '配电通道', sub: 'POWER CORRIDOR', faceOffset: 0.38 },
      { x: 20 * CELL, z: 24 * CELL, horizDoorZ: false, label: '配电室', sub: 'POWER · 03', faceOffset: 0.38 },
      { x: 28.5 * CELL, z: 15 * CELL, horizDoorZ: true, label: '隔离区', sub: 'RESTRICTED', faceOffset: 0.38, red: true }
    ];
    lintels.forEach(function (L) {
      // 门楣横梁跨 2 格宽（6.4m）
      var bw = L.horizDoorZ ? 0.76 : 6.5;
      var bd = L.horizDoorZ ? 6.5 : 0.76;
      mkBox(scene, bw, 0.56, bd, frameM, L.x, 3.88, L.z);
      // 两侧立柱贴在走廊边墙内侧（0.18m 薄贴边）
      if (L.horizDoorZ) {
        mkBox(scene, 0.6, 3.62, 0.16, frameM, L.x, 1.81, 14 * CELL + 0.08);
        mkBox(scene, 0.6, 3.62, 0.16, frameM, L.x, 1.81, 16 * CELL - 0.08);
      } else {
        mkBox(scene, 0.16, 3.62, 0.6, frameM, 19 * CELL + 0.08, 1.81, L.z);
        mkBox(scene, 0.16, 3.62, 0.6, frameM, 21 * CELL - 0.08, 1.81, L.z);
      }
      var col = L.red ? '#ff7a5a' : '#7ef4e2';
      if (L.red) stripM = new THREE.MeshBasicMaterial({ color: 0xff5a3a });
      // 正反两面各挂一块标牌
      [-1, 1].forEach(function (s) {
        var sg = signMesh(L.label, L.sub, 2.3, 0.56, col);
        if (L.horizDoorZ) {
          sg.position.set(L.x + s * 0.39, 3.88, L.z);
          sg.rotation.y = s > 0 ? Math.PI / 2 : -Math.PI / 2;
        } else {
          sg.position.set(L.x, 3.88, L.z + s * 0.39);
          sg.rotation.y = s > 0 ? 0 : Math.PI;
        }
        scene.add(sg);
      });
      // 门楣导光条
      if (L.horizDoorZ) {
        mkBox(scene, 0.78, 0.05, 5.2, stripM, L.x, 3.58, L.z, false);
      } else {
        mkBox(scene, 5.2, 0.05, 0.78, stripM, L.x, 3.58, L.z, false);
      }
    });

    // 反应堆安全门上方标牌（在门体西面外侧，不遮挡门扇开闭显示）
    var d = DOORS.reactor;
    var doorCx = d.x * CELL + d.w * CELL / 2, doorCz = (d.y + d.h / 2) * CELL;
    mkBox(scene, 0.2, 0.72, 5.2, frameM, d.x * CELL - 0.08, 3.92, doorCz);
    var rs = signMesh('反应堆', 'REACTOR · 04', 2.4, 0.6, '#ff9a6a');
    rs.position.set(d.x * CELL - 0.19, 3.92, doorCz);
    rs.rotation.y = -Math.PI / 2;
    scene.add(rs);
    var rs2 = signMesh('反应堆', 'REACTOR · 04', 2.4, 0.6, '#ff9a6a');
    rs2.position.set(d.x * CELL + d.w * CELL + 0.19, 3.92, doorCz);
    rs2.rotation.y = Math.PI / 2;
    scene.add(rs2);
  }

  /* ---------------- 墙面配电柜、电缆桥架与排风扇 ---------------- */
  function buildWallEquipment() {
    var cabM = new THREE.MeshStandardMaterial({ color: 0x2c3e44, roughness: 0.62, metalness: 0.5 });
    var darkM = new THREE.MeshStandardMaterial({ color: 0x162228, roughness: 0.7, metalness: 0.4 });
    var fanRingM = new THREE.MeshStandardMaterial({ color: 0x202e34, roughness: 0.5, metalness: 0.7 });
    var bladeM = new THREE.MeshStandardMaterial({ color: 0x4a646c, roughness: 0.45, metalness: 0.7, side: THREE.DoubleSide });
    var ledG = new THREE.MeshBasicMaterial({ color: 0x5ff0d8 });
    var ledR = new THREE.MeshBasicMaterial({ color: 0xff5a3a });

    // 手工挑选的非门口墙面点：以格中心 + 法线贴到墙内面，厚度 ≤0.22m
    var mountWalls = [
      { cx: 5, cy: 11, nx: 0, nz: 1, kind: 'fan' },     // 入口北墙
      { cx: 8, cy: 19, nx: 0, nz: -1, kind: 'cab' },    // 入口南墙
      { cx: 4, cy: 11, nx: 0, nz: 1, kind: 'cab' },     // 入口北墙柜
      { cx: 18, cy: 7, nx: 0, nz: 1, kind: 'fan' },     // 中庭北墙排风扇 1
      { cx: 24, cy: 7, nx: 0, nz: 1, kind: 'fan' },     // 中庭北墙排风扇 2
      { cx: 15, cy: 10, nx: 1, nz: 0, kind: 'fan' },    // 中庭西墙排风扇
      { cx: 28, cy: 18, nx: -1, nz: 0, kind: 'cab' },   // 中庭东墙柜
      { cx: 22, cy: 7, nx: 0, nz: 1, kind: 'cab' },     // 中庭北墙配电箱组
      { cx: 17, cy: 31, nx: 0, nz: -1, kind: 'fan' },   // 配电室南墙排风扇
      { cx: 23, cy: 31, nx: 0, nz: -1, kind: 'cab' },   // 配电室南墙柜
      { cx: 15, cy: 27, nx: 1, nz: 0, kind: 'cab' },    // 配电室西墙柜
      { cx: 35, cy: 10, nx: 0, nz: 1, kind: 'fan' },    // 反应堆北墙排风扇
      { cx: 38, cy: 20, nx: 0, nz: -1, kind: 'fan' },   // 反应堆南墙排风扇
      { cx: 41, cy: 14, nx: -1, nz: 0, kind: 'cab' }    // 反应堆东墙柜
    ];

    mountWalls.forEach(function (w) {
      var cell = cellCenter(w.cx, w.cy);
      // 墙内面位置：格中心 + 法线 * (CELL/2)
      var wx = cell.x + w.nx * (CELL / 2), wz = cell.z + w.nz * (CELL / 2);
      var g = new THREE.Group();
      g.position.set(wx, 0, wz);
      g.rotation.y = Math.atan2(w.nx, w.nz); // 局部 +Z 指向房间内部
      scene.add(g);

      if (w.kind === 'fan') {
        // 排风扇外框与防护网（厚 0.2m）
        var ring = new THREE.Mesh(new THREE.TorusGeometry(0.82, 0.08, 8, 24), fanRingM);
        ring.position.set(0, 2.75, 0.1);
        g.add(ring);
        var back = mkCyl(g, 0.82, 0.82, 0.08, darkM, 0, 2.75, 0.04, 20);
        back.rotation.x = Math.PI / 2;
        var rotor = new THREE.Group();
        rotor.position.set(0, 2.75, 0.14);
        g.add(rotor);
        for (var b = 0; b < 4; b++) {
          var bl = mkBox(rotor, 0.24, 0.72, 0.03, bladeM, 0, 0.36, 0, false);
          var holder = new THREE.Group();
          holder.rotation.z = b * Math.PI / 2;
          rotor.add(holder);
          rotor.remove(bl);
          bl.position.set(0, 0.36, 0);
          holder.add(bl);
        }
        mkCyl(rotor, 0.16, 0.16, 0.14, fanRingM, 0, 0, 0.04, 10).rotation.x = Math.PI / 2;
        // 十字护网
        mkBox(g, 1.68, 0.03, 0.02, fanRingM, 0, 2.75, 0.24, false);
        mkBox(g, 0.03, 1.68, 0.02, fanRingM, 0, 2.75, 0.24, false);
        fans.push({ rotor: rotor, speed: 1.2 + (w.cx % 3) * 0.45 });
        // 下方电缆桥架托槽
        mkBox(g, 2.4, 0.12, 0.16, darkM, 0, 1.25, 0.08, false);
      } else {
        // 壁挂配电箱（0.22m 厚）+ 指示灯 + 上下线管
        mkBox(g, 1.15, 1.45, 0.2, cabM, 0, 1.75, 0.1);
        mkBox(g, 1.02, 1.32, 0.03, darkM, 0, 1.75, 0.21, false);
        mkBox(g, 0.42, 0.28, 0.03, ledG, -0.22, 2.1, 0.22, false);
        mkBox(g, 0.12, 0.08, 0.03, ledR, 0.3, 2.14, 0.22, false);
        mkBox(g, 0.1, 0.5, 0.05, cabM, 0.42, 1.7, 0.22);
        // 竖向线管（贴墙 0.06m）
        [-0.38, 0.38].forEach(function (ox) {
          mkCyl(g, 0.04, 0.04, 2.9, darkM, ox, 3.3, 0.05, 6);
          mkCyl(g, 0.04, 0.04, 1.05, darkM, ox, 0.52, 0.05, 6);
        });
      }
    });
  }

  /* ---------------- 地面导引线与警戒框贴花 ---------------- */
  function flatDecal(w, d, m, x, z, ry, y) {
    var o = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m);
    o.rotation.x = -Math.PI / 2;
    o.rotation.z = ry || 0;
    o.position.set(x, y === undefined ? 0.016 : y, z);
    scene.add(o);
    return o;
  }

  function hazardTex() {
    var cv = document.createElement('canvas');
    cv.width = 128; cv.height = 32;
    var g = cv.getContext('2d');
    g.fillStyle = '#b89028'; g.fillRect(0, 0, 128, 32);
    g.fillStyle = '#141a1e';
    for (var i = 0; i < 8; i++) {
      g.beginPath();
      g.moveTo(i * 16, 0); g.lineTo(i * 16 + 8, 0); g.lineTo(i * 16 - 4, 32); g.lineTo(i * 16 - 12, 32);
      g.closePath(); g.fill();
    }
    var t = new THREE.CanvasTexture(cv);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(5, 1);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.78, depthWrite: false });
  }

  /* 房间编号喷绘与走廊导向箭头贴花材质 */
  function stencilMat(num, label, colorCss) {
    var cv = document.createElement('canvas');
    cv.width = cv.height = 256;
    var g = cv.getContext('2d');
    g.strokeStyle = colorCss;
    g.lineWidth = 9;
    g.strokeRect(18, 18, 220, 220);
    g.fillStyle = colorCss;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.font = 'bold 118px "Helvetica Neue", Arial, sans-serif';
    g.fillText(num, 128, 106);
    g.font = 'bold 30px "Helvetica Neue", Arial, sans-serif';
    g.fillText(label, 128, 196);
    var t = new THREE.CanvasTexture(cv);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.4, depthWrite: false });
  }

  function arrowMat() {
    var cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    var g = cv.getContext('2d');
    g.strokeStyle = 'rgba(200,168,72,0.9)';
    g.lineWidth = 13;
    g.lineJoin = 'round';
    g.beginPath();
    g.moveTo(30, 30); g.lineTo(88, 64); g.lineTo(30, 98);
    g.stroke();
    var t = new THREE.CanvasTexture(cv);
    return new THREE.MeshBasicMaterial({ map: t, transparent: true, opacity: 0.42, depthWrite: false });
  }

  function buildFloorMarkings() {
    var yellowM = new THREE.MeshBasicMaterial({ color: 0xc8a848, transparent: true, opacity: 0.5, depthWrite: false });
    var hzM = hazardTex();

    // 入口 → 中庭 主通道导引线（沿走廊两侧贴地黄线）
    flatDecal(15 * CELL, 0.13, yellowM, 13.5 * CELL, 14.15 * CELL);
    flatDecal(15 * CELL, 0.13, yellowM, 13.5 * CELL, 15.85 * CELL);
    // 中庭南北导引线
    for (var z = 11; z < 24; z += 2) {
      flatDecal(0.13, 1.6, yellowM, 19.15 * CELL, (z + 0.5) * CELL);
      flatDecal(0.13, 1.6, yellowM, 20.85 * CELL, (z + 0.5) * CELL);
    }
    // 中庭 → 反应堆走廊导引线
    flatDecal(4.5 * CELL, 0.13, yellowM, 30.2 * CELL, 14.15 * CELL);
    flatDecal(4.5 * CELL, 0.13, yellowM, 30.2 * CELL, 15.85 * CELL);

    // 反应堆门前黄黑警戒框（走廊西段与室内段）
    flatDecal(0.45, 6.2, hzM, 29.3 * CELL, 15 * CELL);
    flatDecal(0.45, 6.2, hzM, 32.5 * CELL, 15 * CELL);
    // 配电终端周边警戒方框
    var tx = terminalPos.x, tz = terminalPos.z;
    flatDecal(3.6, 0.22, hzM, tx, tz - 1.8);
    flatDecal(3.6, 0.22, hzM, tx, tz + 1.8);
    var l = flatDecal(3.6, 0.22, hzM, tx - 1.8, tz); l.rotation.z = Math.PI / 2;
    var r = flatDecal(3.6, 0.22, hzM, tx + 1.8, tz); r.rotation.z = Math.PI / 2;

    // 房间地面功能色带（沿墙内圈一圈细色带，配合编号区分功能区）
    ROOMS.forEach(function (rm) {
      var bc = rm.id === 'reactor' ? 0xc4562a : (rm.id === 'power' ? 0xb08a2c : 0x2f8f9a);
      var bm = new THREE.MeshBasicMaterial({ color: bc, transparent: true, opacity: 0.34, depthWrite: false });
      var inset = 0.62, bw = 0.16;
      var x0 = rm.x * CELL + inset, x1 = (rm.x + rm.w) * CELL - inset;
      var z0 = rm.y * CELL + inset, z1 = (rm.y + rm.h) * CELL - inset;
      flatDecal(x1 - x0, bw, bm, (x0 + x1) / 2, z0, 0, 0.019);
      flatDecal(x1 - x0, bw, bm, (x0 + x1) / 2, z1, 0, 0.019);
      flatDecal(bw, z1 - z0, bm, x0, (z0 + z1) / 2, 0, 0.019);
      flatDecal(bw, z1 - z0, bm, x1, (z0 + z1) / 2, 0, 0.019);
    });

    // 房间编号喷绘（贴地，纯视觉）
    [
      { n: '01', t: 'ENTRY', c: '#4fd8e2', x: 22.4, z: 49.6 },
      { n: '02', t: 'ATRIUM', c: '#4fd8e2', x: 70.4, z: 44.8 },
      { n: '03', t: 'POWER', c: '#e0bc5a', x: 65.6, z: 88.0 },
      { n: '04', t: 'REACTOR', c: '#ff8a5a', x: 110.4, z: 49.6 }
    ].forEach(function (tg) {
      flatDecal(1.7, 1.7, stencilMat(tg.n, tg.t, tg.c), tg.x, tg.z, 0, 0.022);
    });

    // 走廊地面导向箭头（指向下一区域）
    var am = arrowMat();
    [
      { cx: 12, cy: 15, ry: 0 }, { cx: 14, cy: 15, ry: 0 },
      { cx: 29, cy: 15, ry: 0 }, { cx: 31, cy: 15, ry: 0 },
      { cx: 19, cy: 21, ry: -Math.PI / 2 }, { cx: 20, cy: 22, ry: -Math.PI / 2 }
    ].forEach(function (a) {
      var p = cellCenter(a.cx, a.cy);
      flatDecal(0.85, 0.85, am, p.x, p.z, a.ry, 0.02);
    });
  }

  /* ---------------- 反应堆约束环、冷却管与警示灯 ---------------- */
  function buildReactorDetail() {
    var rx = reactorPos.x, rz = reactorPos.z;
    // 地面警示环
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(3.6, 3.95, 48),
      new THREE.MeshBasicMaterial({ color: 0xff7a3c, transparent: true, opacity: 0.45, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.set(rx, 0.03, rz);
    scene.add(ring);
    groundPool(rx, rz, 0xff5a20, 13, 0.2, poolTexture());

    ringMat = new THREE.MeshStandardMaterial({ color: 0x5a7078, emissive: 0x2a7a88, emissiveIntensity: 0.6, roughness: 0.35, metalness: 0.8 });
    var r1 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.07, 8, 40), ringMat);
    r1.position.set(rx, 2.0, rz);
    r1.rotation.x = Math.PI / 2.4;
    scene.add(r1);
    var r2 = new THREE.Mesh(new THREE.TorusGeometry(2.7, 0.055, 8, 40), ringMat);
    r2.position.set(rx, 2.0, rz);
    r2.rotation.y = Math.PI / 2;
    scene.add(r2);
    reactorRings.push({ mesh: r1, vx: 0.5, vy: 0.9 }, { mesh: r2, vx: -0.7, vy: 0.45 });

    // 四根粗冷却竖管与地面基座法兰（位置在 buildGrid 中已保护）
    var colM = new THREE.MeshStandardMaterial({ color: 0x3c5862, roughness: 0.42, metalness: 0.65 });
    var flangeM = new THREE.MeshStandardMaterial({ color: 0x1d2a30, roughness: 0.6, metalness: 0.7 });
    [[-3.4, -3.4], [3.4, -3.4], [-3.4, 3.4], [3.4, 3.4]].forEach(function (o) {
      var x = rx + o[0], z = rz + o[1];
      mkCyl(scene, 0.42, 0.5, H, colM, x, H / 2, z, 12);
      mkCyl(scene, 0.62, 0.62, 0.24, flangeM, x, 0.12, z, 12);
      mkCyl(scene, 0.52, 0.52, 0.16, flangeM, x, 1.2, z, 12);
      mkCyl(scene, 0.52, 0.52, 0.16, flangeM, x, 3.3, z, 12);
      // 横向支管向核心上方汇流（y=3.75 高位，斜向核心外围上空）
      var dx = -o[0], dz = -o[1];
      var len = Math.sqrt(dx * dx + dz * dz) * 0.58;
      var pipe = mkCyl(scene, 0.15, 0.15, len, colM, x + dx * 0.29, 3.72, z + dz * 0.29, 8);
      pipe.rotation.order = 'YXZ';
      pipe.rotation.y = Math.atan2(dx, dz);
      pipe.rotation.x = Math.PI / 2;
    });

    // 应急红色旋转警示灯罩（自发光呼吸 + 光晕，不加 PointLight）
    var lampPos = [
      { x: DOORS.reactor.x * CELL - 0.15, y: 3.35, z: DOORS.reactor.y * CELL - 0.4 },
      { x: DOORS.reactor.x * CELL + DOORS.reactor.w * CELL + 0.15, y: 3.35, z: (DOORS.reactor.y + 2) * CELL + 0.4 },
      { x: rx - 4.5, y: 3.4, z: rz - 5.5 },
      { x: 20 * CELL, y: 3.35, z: 24.2 * CELL }
    ];
    lampPos.forEach(function (p, i) {
      var bm = new THREE.MeshBasicMaterial({ color: 0xff3a24 });
      beaconMats.push(bm);
      var base = mkCyl(scene, 0.16, 0.18, 0.1, new THREE.MeshStandardMaterial({ color: 0x222c30 }), p.x, p.y - 0.08, p.z, 8);
      var dome = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8, 0, Math.PI * 2, 0, Math.PI / 2), bm);
      dome.position.set(p.x, p.y, p.z);
      scene.add(dome);
      groundPool(p.x, p.z, 0xff3a20, 5.5, 0.14, poolTexture());
    });
  }

  /* ---------------- 房间主灯与墙脚导光条（保留原闪烁逻辑） ---------------- */
  function buildProps() {
    var poolTex = poolTexture();
    var housingM = new THREE.MeshStandardMaterial({ color: 0x2a363c, roughness: 0.55, metalness: 0.7 });
    var grilleM = new THREE.MeshStandardMaterial({ color: 0x1b2428, roughness: 0.5, metalness: 0.75 });
    ROOMS.forEach(function (r, idx) {
      // 大房间（中庭 12×12 格）按 2×2 布置灯箱，小房间单灯
      var nx = r.w >= 10 ? 2 : 1, nz = r.h >= 10 ? 2 : 1;
      var multi = nx * nz > 1;
      for (var li = 0; li < nx; li++) {
        for (var lj = 0; lj < nz; lj++) {
          var cx = (r.x + r.w * (li + 0.5) / nx) * CELL;
          var cy = (r.y + r.h * (lj + 0.5) / nz) * CELL;
          // 灯箱外壳（略大于扩散面，形成金属压边）
          var housing = new THREE.Mesh(new THREE.BoxGeometry(3.5, 0.16, 1.5), housingM);
          housing.position.set(cx, H - 0.1, cy);
          scene.add(housing);
          // 内嵌扩散面：低饱和冷青，避免俯瞰视角出现整片过曝白块
          var panel = new THREE.Mesh(
            new THREE.PlaneGeometry(3.0, 1.12),
            new THREE.MeshBasicMaterial({ color: idx === 3 ? 0x7ad8c0 : 0x6f9db0 })
          );
          panel.rotation.x = Math.PI / 2;
          panel.position.set(cx, H - 0.2, cy);
          scene.add(panel);
          // 纵向金属格栅条（遮住部分扩散面，形成明暗分隔）
          for (var gi = 0; gi < 7; gi++) {
            mkBox(scene, 0.07, 0.05, 1.32, grilleM, cx - 1.35 + gi * 0.45, H - 0.21, cy, false);
          }
          // 两侧吊杆
          mkCyl(scene, 0.03, 0.03, 0.1, grilleM, cx - 1.5, H - 0.05, cy - 0.6, 6);
          mkCyl(scene, 0.03, 0.03, 0.1, grilleM, cx + 1.5, H - 0.05, cy + 0.6, 6);

          var light = new THREE.PointLight(idx === 3 ? 0x4fffd0 : 0xa8d8ff, 1.5, 22, 2);
          light.position.set(cx, H - 0.5, cy);
          scene.add(light);
          lamps.push(light);

          flickers.push({ light: light, panel: panel, base: 1.5, baseColor: panel.material.color.clone(), t: Math.random() * 10, rate: 0.2 + Math.random() * 0.6 });
          // 地面主灯柔光池（纯视觉贴片；多灯房间缩小并降低叠加亮度）
          groundPool(cx, cy, idx === 3 ? 0x4fffd0 : 0x8ad8ff, multi ? 12 : 16, multi ? 0.09 : 0.12, poolTex);
        }
      }
    });

    var stripMat = new THREE.MeshBasicMaterial({ color: 0x3fe8d0 });
    ROOMS.forEach(function (r) {
      var x0 = r.x * CELL, z0 = r.y * CELL, x1 = (r.x + r.w) * CELL, z1 = (r.y + r.h) * CELL;
      var g1 = new THREE.Mesh(new THREE.BoxGeometry(x1 - x0, 0.05, 0.06), stripMat);
      g1.position.set((x0 + x1) / 2, 0.12, z0 + 0.05);
      scene.add(g1);
      var g2 = g1.clone();
      g2.position.z = z1 - 0.05;
      scene.add(g2);
    });
  }

  function buildDoors() {
    Object.keys(DOORS).forEach(function (k) {
      var d = DOORS[k];
      var w = d.w * CELL, h = d.h * CELL;
      var mat = new THREE.MeshStandardMaterial({
        color: 0x552222, emissive: 0xff3a2a, emissiveIntensity: 0.55, roughness: 0.6, metalness: 0.5
      });
      var m = new THREE.Mesh(new THREE.BoxGeometry(0.5, H, w), mat);
      m.position.set(d.x * CELL + CELL / 2, H / 2, d.y * CELL + h / 2);
      scene.add(m);
      doorMeshes[k] = m;

      var bars = new THREE.Mesh(
        new THREE.BoxGeometry(0.55, 0.1, w * 0.9),
        new THREE.MeshBasicMaterial({ color: 0xff5a3a })
      );
      bars.position.copy(m.position);
      bars.position.y = H * 0.55;
      scene.add(bars);
      doorMeshes[k + '_bars'] = bars;

      // 门体液压导轨细节（贴附门体，开门时随门一起隐藏）
      var rail = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.18, w), new THREE.MeshStandardMaterial({ color: 0x2a1a1a, metalness: 0.7 }));
      rail.position.copy(m.position);
      rail.position.y = H - 0.25;
      scene.add(rail);
      doorMeshes[k + '_rail'] = rail;
    });
  }

  function buildProps2() {
    // 终端
    var tb = new THREE.Mesh(
      new THREE.BoxGeometry(1.6, 1.2, 0.7),
      new THREE.MeshStandardMaterial({ color: 0x243030, roughness: 0.6, metalness: 0.6 })
    );
    terminalPos.copy(cellCenter(21, 28));
    tb.position.copy(terminalPos);
    tb.position.y = 0.6;
    scene.add(tb);
    var screen = new THREE.Mesh(
      new THREE.PlaneGeometry(1.2, 0.7),
      new THREE.MeshBasicMaterial({ color: 0x5ff0d8 })
    );
    screen.position.set(terminalPos.x, 0.85, terminalPos.z - 0.37);
    screen.rotation.y = Math.PI;
    scene.add(screen);
    // 终端侧面散热与键盘台
    mkBox(scene, 1.4, 0.06, 0.3, new THREE.MeshStandardMaterial({ color: 0x182428 }), terminalPos.x, 1.23, terminalPos.z - 0.22);
    terminalPos.y = 0.8;

    // 反应堆核心
    reactorPos.copy(cellCenter(36, 15));
    var base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.6, 2.0, 0.8, 7),
      new THREE.MeshStandardMaterial({ color: 0x2a2a2a, roughness: 0.7, metalness: 0.7, flatShading: true })
    );
    base.position.set(reactorPos.x, 0.4, reactorPos.z);
    scene.add(base);

    var core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.25, 1),
      new THREE.MeshBasicMaterial({ color: 0xff7a3c })
    );
    core.position.set(reactorPos.x, 2.0, reactorPos.z);
    core.userData.core = true;
    scene.add(core);
    colliders.push(core);
    reactorPos.y = 2.0;
    doorMeshes.reactorCore = core;

    var cl = new THREE.PointLight(0xff6a2a, 4, 26, 2);
    cl.position.set(reactorPos.x, 2.2, reactorPos.z);
    scene.add(cl);

    // 出口
    exitPos.copy(cellCenter(4, 15));
    var ex = new THREE.Mesh(
      new THREE.BoxGeometry(0.3, 2.6, 1.8),
      new THREE.MeshStandardMaterial({ color: 0x1a2a20, emissive: 0x3fff9a, emissiveIntensity: 0.35, roughness: 0.7 })
    );
    ex.position.set(3 * CELL + 0.2, 1.3, exitPos.z);
    scene.add(ex);
    exitPos.set(3 * CELL + 1.2, 0, exitPos.z);

    // 敌人出生点
    [[20, 10], [24, 16], [18, 17], [25, 9], [33, 13], [38, 16], [34, 18],
     [18, 26], [22, 29], [6, 14], [8, 17]].forEach(function (p) {
      enemySpawns.push(cellCenter(p[0], p[1]));
    });
  }

  /* ---------------- 初始化 ---------------- */
  function init(sc) {
    scene = sc;
    buildGrid();

    var wallMat = new THREE.MeshStandardMaterial({
      map: wallTexture(), roughness: 0.74, metalness: 0.42, color: 0x9fb0b0
    });
    var walls = new THREE.Mesh(buildWallGeometry(), wallMat);
    walls.receiveShadow = true;
    walls.castShadow = false;
    scene.add(walls);
    colliders.push(walls);

    buildFloor();
    buildProps();
    buildDoors();
    buildProps2();
    buildCoverMeshes();
    buildCeilingDetail();
    buildDoorFramesAndSigns();
    buildWallEquipment();
    buildFloorMarkings();
    buildReactorDetail();

    scene.fog = new THREE.FogExp2(0x04090b, 0.036);

    var hemi = new THREE.HemisphereLight(0x39545f, 0x0a1014, 0.9);
    scene.add(hemi);

    startPos.copy(cellCenter(6, 15));

    reactorPos.copy(cellCenter(36, 15));
  }

  function reset() {
    Object.keys(DOORS).forEach(function (k) {
      DOORS[k].open = false;
      if (doorMeshes[k]) doorMeshes[k].visible = true;
      if (doorMeshes[k + '_bars']) doorMeshes[k + '_bars'].visible = true;
      if (doorMeshes[k + '_rail']) doorMeshes[k + '_rail'].visible = true;
    });
    if (doorMeshes.reactorCore) doorMeshes.reactorCore.visible = true;
    buildGrid();
  }

  function openDoor(id) {
    if (!DOORS[id] || DOORS[id].open) return;
    DOORS[id].open = true;
    var d = DOORS[id];
    fillRect(d.x, d.y, d.w, d.h, 0);
    if (doorMeshes[id]) doorMeshes[id].visible = false;
    if (doorMeshes[id + '_bars']) doorMeshes[id + '_bars'].visible = false;
    if (doorMeshes[id + '_rail']) doorMeshes[id + '_rail'].visible = false;
  }

  /* ---------------- 碰撞 ---------------- */
  function circleHits(x, z, r) {
    var minCx = Math.floor((x - r) / CELL), maxCx = Math.floor((x + r) / CELL);
    var minCy = Math.floor((z - r) / CELL), maxCy = Math.floor((z + r) / CELL);
    for (var cy = minCy; cy <= maxCy; cy++) {
      for (var cx = minCx; cx <= maxCx; cx++) {
        if (!isSolid(cx, cy)) continue;
        var x0 = cx * CELL, x1 = x0 + CELL, z0 = cy * CELL, z1 = z0 + CELL;
        var nx = Math.max(x0, Math.min(x, x1));
        var nz = Math.max(z0, Math.min(z, z1));
        var dx = x - nx, dz = z - nz;
        if (dx * dx + dz * dz < r * r) return true;
      }
    }
    return false;
  }

  function move(pos, dx, dz, radius) {
    if (!circleHits(pos.x + dx, pos.z, radius)) pos.x += dx;
    if (!circleHits(pos.x, pos.z + dz, radius)) pos.z += dz;
  }

  /* ---------------- 寻路（流场） ---------------- */
  function buildFlow(px, pz) {
    var c = worldToCell(px, pz);
    flow = new Int16Array(MAP_W * MAP_H).fill(-1);
    var start = -1;
    // 优先玩家所在格作为流场起点；不在地板时按半径逐圈找最近可走格（避免起点偏移导致流场把敌人往回拉）
    if (isFloor(c.cx, c.cy)) start = cellIndex(c.cx, c.cy);
    for (var r = 1; r <= 3 && start < 0; r++) {
      for (var ry = -r; ry <= r && start < 0; ry++) {
        for (var rx = -r; rx <= r && start < 0; rx++) {
          if (Math.abs(rx) !== r && Math.abs(ry) !== r) continue;
          var cx = c.cx + rx, cy = c.cy + ry;
          if (isFloor(cx, cy)) start = cellIndex(cx, cy);
        }
      }
    }
    if (start < 0) return;
    var queue = [start];
    flow[start] = 0;
    var head = 0;
    while (head < queue.length) {
      var cur = queue[head++];
      var cx2 = cur % MAP_W, cy2 = Math.floor(cur / MAP_W);
      var dist = flow[cur];
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = cx2 + nb[i][0], ny = cy2 + nb[i][1];
        if (!isFloor(nx, ny)) continue;
        var id = cellIndex(nx, ny);
        if (flow[id] !== -1) continue;
        flow[id] = dist + 1;
        queue.push(id);
      }
    }
  }

  function flowNext(x, z) {
    if (!flow) return null;
    var c = worldToCell(x, z);
    var cur = flow[cellIndex(c.cx, c.cy)];
    if (cur === undefined || cur < 0) return null;
    var best = null, bestD = cur;
    var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (var i = 0; i < 4; i++) {
      var nx = c.cx + nb[i][0], ny = c.cy + nb[i][1];
      if (!isFloor(nx, ny)) continue;
      var d = flow[cellIndex(nx, ny)];
      if (d >= 0 && d < bestD) { bestD = d; best = cellCenter(nx, ny); }
    }
    return best;
  }

  function update(dt, camera) {
    time += dt;
    for (var i = 0; i < flickers.length; i++) {
      var f = flickers[i];
      f.t += dt * f.rate;
      var v = 1;
      var n = Math.sin(f.t * 7.3) * Math.sin(f.t * 2.1 + 1.7);
      if (n > 0.72) v = 0.15 + Math.random() * 0.4;
      f.light.intensity = f.base * v;
      if (f.panel.material) {
        var bc = f.baseColor || f.panel.material.color;
        f.panel.material.color.setRGB(bc.r * v, bc.g * v, bc.b * v);
      }
    }
    var coreAlive = !!(doorMeshes.reactorCore && doorMeshes.reactorCore.visible);
    if (doorMeshes.reactorCore) {
      doorMeshes.reactorCore.rotation.y += dt * 0.6;
      doorMeshes.reactorCore.rotation.x += dt * 0.3;
    }
    // 排风扇旋转
    for (var fi = 0; fi < fans.length; fi++) {
      fans[fi].rotor.rotation.z += dt * fans[fi].speed;
    }
    // 反应堆约束环：核心存在时旋转，摧毁后停转并熄光，reset 恢复
    for (var ri = 0; ri < reactorRings.length; ri++) {
      var r = reactorRings[ri];
      if (coreAlive) {
        r.mesh.rotation.x += dt * r.vx;
        r.mesh.rotation.y += dt * r.vy;
      }
    }
    if (ringMat) {
      if (coreAlive) {
        ringMat.emissive.setHex(0x2a7a88);
        ringMat.color.setHex(0x5a7078);
      } else {
        ringMat.emissive.setHex(0x000000);
        ringMat.color.setHex(0x2c363c);
      }
    }
    // 应急红灯呼吸
    var pulse = 0.55 + 0.45 * Math.sin(time * 3.4);
    for (var bi = 0; bi < beaconMats.length; bi++) {
      beaconMats[bi].color.setRGB(0.35 + 0.65 * pulse, 0.08 + 0.1 * pulse, 0.05);
    }
  }

  return {
    init: init, update: update, reset: reset, openDoor: openDoor,
    move: move, isSolid: isSolid, isFloor: isFloor,
    colliders: function () { return extColliders.length ? extColliders : colliders; },
    setSolid: function (fn) { extSolid = fn; },
    setFloor: function (fn) { extFloor = fn; },
    setColliders: function (arr) { extColliders = arr || []; },
    buildFlow: buildFlow, flowNext: flowNext,
    worldToCell: worldToCell, cellCenter: cellCenter,
    CELL: CELL, H: H,
    startPos: function () { return startPos; },
    terminalPos: function () { return terminalPos; },
    reactorPos: function () { return reactorPos; },
    exitPos: function () { return exitPos; },
    enemySpawns: function () { return enemySpawns; },
    rooms: function () { return ROOMS; },
    coreMesh: function () { return doorMeshes.reactorCore; },
    inRoom: inRoom,
    doorPos: function () {
      var d = DOORS.reactor;
      return new THREE.Vector3((d.x + d.w * 0.5) * CELL, 2.0, (d.y + d.h * 0.5) * CELL);
    },
    doorOpen: function (id) { return !!(DOORS[id] && DOORS[id].open); }
  };
})();
