/* ============================================================
   深渊协议 · 开放战场模式
   ============================================================ */
window.Battle = (function () {
  'use strict';

  var scene, group, active = false, over = false;
  var CELL = 3.2, W = 64, H = 64;
  var solidMap = null, colliders = [];
  var soldiers = [], bullets = [], points = [], tracers = [];
  var score = { ally: 0, enemy: 0 };
  var P = null, cam = null;
  var cb = {};
  var respawnT = 0, feed = [], skyMesh = null;
  var raycaster = new THREE.Raycaster();
  var SPAWN_ALLY = new THREE.Vector3(32.5 * CELL, 0, 57.5 * CELL);
  var SPAWN_ENEMY = new THREE.Vector3(32.5 * CELL, 0, 5.5 * CELL);
  var WIN_SCORE = 220;
  // 士兵枪械射速：与 MK4 突击步枪一致（620 发/分），按点射连发
  var SOLDIER_RPM = 620, SOLDIER_SHOT = 60 / SOLDIER_RPM;

  var ALLY = { uniform: 0x1b2836, vest: 0x101a24, helmet: 0x16212c, visor: 0x5ff0d8, gear: 'rifle' };
  var ALLY2 = { uniform: 0x1b2836, vest: 0x101a24, helmet: 0x16212c, visor: 0x5ff0d8, gear: 'heavy' };
  var ENEMY = { uniform: 0x2c1e18, vest: 0x1d1210, helmet: 0x231715, visor: 0xff5a2a, gear: 'rifle' };
  var ENEMY2 = { uniform: 0x2c1e18, vest: 0x1d1210, helmet: 0x231715, visor: 0xff5a2a, gear: 'heavy' };

  function idx(x, y) { return y * W + x; }
  function inMap(x, y) { return x >= 0 && y >= 0 && x < W && y < H; }

  /* ---------------- 主题 ---------------- */
  var THEMES = [
    { name: '荒漠', g1: '#8d7f66', g2: [150, 132, 102], g3: 'rgba(90,78,60,',
      rock: 0x6d6455, bld: 0x8a8a84, cover: 0x7d7360, roof: 0x555a5c,
      top: 0x2f4f7a, mid: 0x9db4c4, bot: 0xd8c39a, fog: 0xc2b394,
      sunC: 0xffd9a8, sunI: 1.9, hs: 0xa8c8e8, hg: 0x6b5a42 },
    { name: '雪原', g1: '#c8d2da', g2: [208, 220, 230], g3: 'rgba(110,125,140,',
      rock: 0x8d9aa8, bld: 0x9aa4ac, cover: 0xa8b2b8, roof: 0x7d888f,
      top: 0x24405e, mid: 0xa8c4d8, bot: 0xe6eef4, fog: 0xd2dee6,
      sunC: 0xfff2e0, sunI: 1.45, hs: 0xc8dcf0, hg: 0x8899aa },
    { name: '丛林', g1: '#5d6b4a', g2: [96, 112, 74], g3: 'rgba(40,52,32,',
      rock: 0x4a5442, bld: 0x6e6a55, cover: 0x5b6348, roof: 0x4a4f3c,
      top: 0x2a4a52, mid: 0x8fb0a8, bot: 0xc8cfb0, fog: 0x9fae94,
      sunC: 0xffe8b8, sunI: 1.55, hs: 0x9fc0a8, hg: 0x4a4a32 },
    { name: '焦土', g1: '#6a5a52', g2: [120, 96, 84], g3: 'rgba(60,42,36,',
      rock: 0x4f4640, bld: 0x726a62, cover: 0x5e544c, roof: 0x453e38,
      top: 0x3a2230, mid: 0xb08a86, bot: 0xe0a878, fog: 0xb08a78,
      sunC: 0xffb070, sunI: 2.1, hs: 0xd8a890, hg: 0x5a4038 }
  ];
  var theme = THEMES[0], worldSeed = 1, skyMesh = null;

  function rnd() { worldSeed = (worldSeed * 1664525 + 1013904223) & 0x7fffffff; return worldSeed / 0x7fffffff; }

  /* ---------------- 地面贴图 ---------------- */
  function groundTexture() {
    var c = document.createElement('canvas');
    c.width = c.height = 512;
    var g2 = c.getContext('2d');
    g2.fillStyle = theme.g1;
    g2.fillRect(0, 0, 512, 512);
    // 大尺度深浅色块
    for (var k = 0; k < 42; k++) {
      g2.fillStyle = theme.g3 + (0.04 + Math.random() * 0.08) + ')';
      g2.beginPath();
      g2.arc(Math.random() * 512, Math.random() * 512, 20 + Math.random() * 78, 0, 6.28);
      g2.fill();
    }
    // 中尺度斑块
    for (var k2 = 0; k2 < 96; k2++) {
      var v2 = 0.55 + Math.random() * 0.7;
      g2.fillStyle = 'rgba(' + Math.floor(theme.g2[0] * v2) + ',' + Math.floor(theme.g2[1] * v2) + ',' + Math.floor(theme.g2[2] * v2) + ',0.3)';
      g2.beginPath();
      g2.arc(Math.random() * 512, Math.random() * 512, 4 + Math.random() * 18, 0, 6.28);
      g2.fill();
    }
    // 颗粒
    for (var i = 0; i < 16000; i++) {
      var v = 0.6 + Math.random() * 0.55;
      g2.fillStyle = 'rgba(' + Math.floor(theme.g2[0] * v) + ',' + Math.floor(theme.g2[1] * v) + ',' + Math.floor(theme.g2[2] * v) + ',0.5)';
      var sz = 1 + Math.random() * 3;
      g2.fillRect(Math.random() * 512, Math.random() * 512, sz, sz);
    }
    // 铺装缝（混凝土板块感）
    g2.strokeStyle = theme.g3 + '0.3)';
    g2.lineWidth = 2;
    [128, 384].forEach(function (p) {
      g2.beginPath(); g2.moveTo(p, 0); g2.lineTo(p, 512); g2.stroke();
      g2.beginPath(); g2.moveTo(0, p); g2.lineTo(512, p); g2.stroke();
    });
    // 裂缝
    g2.strokeStyle = theme.g3 + '0.42)';
    g2.lineWidth = 1.2;
    for (var s = 0; s < 14; s++) {
      var px = Math.random() * 512, py = Math.random() * 512;
      g2.beginPath();
      g2.moveTo(px, py);
      for (var seg = 0; seg < 4; seg++) {
        px += (Math.random() - 0.5) * 66;
        py += (Math.random() - 0.5) * 66;
        g2.lineTo(px, py);
      }
      g2.stroke();
    }
    // 轮胎痕
    g2.strokeStyle = theme.g3 + '0.22)';
    g2.lineWidth = 3;
    for (var tr = 0; tr < 7; tr++) {
      var ax = Math.random() * 512, ay = Math.random() * 512, ang = Math.random() * 3.14;
      var len = 40 + Math.random() * 90;
      for (var off = -4; off <= 4; off += 8) {
        g2.beginPath();
        g2.moveTo(ax + Math.cos(ang + 1.57) * off, ay + Math.sin(ang + 1.57) * off);
        g2.lineTo(ax + Math.cos(ang) * len + Math.cos(ang + 1.57) * off, ay + Math.sin(ang) * len + Math.sin(ang + 1.57) * off);
        g2.stroke();
      }
    }
    var t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(12, 12);
    t.anisotropy = 4;
    return t;
  }

  function carveBuilding(x0, y0, x1, y1, door) {
    for (var y = y0; y <= y1; y++) {
      for (var x = x0; x <= x1; x++) {
        if (x === x0 || x === x1 || y === y0 || y === y1) solidMap[idx(x, y)] = 2;
      }
    }
    var mx = Math.floor((x0 + x1) / 2);
    var my = Math.floor((y0 + y1) / 2);
    if (door === 'n') for (var a = -1; a <= 1; a++) solidMap[idx(mx + a, y0)] = 0;
    if (door === 's') for (var b = -1; b <= 1; b++) solidMap[idx(mx + b, y1)] = 0;
    if (door === 'w') for (var c = -1; c <= 1; c++) solidMap[idx(x0, my + c)] = 0;
    if (door === 'e') for (var d = -1; d <= 1; d++) solidMap[idx(x1, my + d)] = 0;
  }

  function disposeGroup(g) {
    g.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) {
        if (o.material.map) o.material.map.dispose();
        o.material.dispose();
      }
    });
  }

  /* ---------------- 建图（随机） ---------------- */
  function build() {
    if (group) { scene.remove(group); disposeGroup(group); }
    group = new THREE.Group();
    scene.add(group);
    solidMap = new Uint8Array(W * H);
    points.length = 0;
    colliders = [];

    for (var y = 0; y < H; y++) {
      for (var x = 0; x < W; x++) {
        if (x < 2 || y < 2 || x > W - 3 || y > H - 3) solidMap[idx(x, y)] = 1;
      }
    }

    // 随机建筑
    var buildRects = [];
    for (var bi = 0; bi < 5; bi++) {
      var bw = 8 + Math.floor(rnd() * 6);
      var bh = 7 + Math.floor(rnd() * 6);
      var bx = 5 + Math.floor(rnd() * (W - 10 - bw));
      var by = 6 + Math.floor(rnd() * (H - 16 - bh));
      if (by > H - 16) by = H - 16 - bh;
      if (by < 12 && Math.abs(bx + bw / 2 - 32) < 12) by = 14;
      if (by + bh > 46 && Math.abs(bx + bw / 2 - 32) < 12) by = 40 - bh;
      carveBuilding(bx, by, bx + bw, by + bh, 'nsew'.charAt(Math.floor(rnd() * 4)));
      buildRects.push([bx, by, bx + bw, by + bh]);
    }

    // 随机掩体
    for (var i = 0; i < 50; i++) {
      var cx = 4 + Math.floor(rnd() * (W - 8));
      var cy = 4 + Math.floor(rnd() * (H - 8));
      if (solidMap[idx(cx, cy)]) continue;
      if (Math.hypot(cx - 32, cy - 57) < 7 || Math.hypot(cx - 32, cy - 5) < 7) continue;
      var len = 2 + Math.floor(rnd() * 3);
      var horiz = rnd() > 0.5;
      for (var k = 0; k < len; k++) {
        var px = horiz ? cx + k : cx;
        var py = horiz ? cy : cy + k;
        if (inMap(px, py) && !solidMap[idx(px, py)]) solidMap[idx(px, py)] = 3;
      }
    }

    // 地面
    var ground = new THREE.Mesh(
      new THREE.PlaneGeometry(W * CELL, H * CELL),
      new THREE.MeshStandardMaterial({ map: groundTexture(), roughness: 0.98, metalness: 0 })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(W * CELL / 2, 0, H * CELL / 2);
    ground.receiveShadow = true;
    group.add(ground);

    // 天空
    var sky = new THREE.Mesh(
      new THREE.SphereGeometry(360, 24, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide, depthWrite: false,
        uniforms: {
          top: { value: new THREE.Color(theme.top).convertSRGBToLinear() },
          mid: { value: new THREE.Color(theme.mid).convertSRGBToLinear() },
          bot: { value: new THREE.Color(theme.bot).convertSRGBToLinear() }
        },
        vertexShader: 'varying vec3 vP; void main(){ vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bot; varying vec3 vP; void main(){ float h = normalize(vP).y; vec3 c = h > 0.06 ? mix(mid, top, clamp((h-0.06)/0.7,0.0,1.0)) : mix(bot, mid, clamp((h+0.2)/0.26,0.0,1.0)); gl_FragColor = vec4(c,1.0); }'
      })
    );
    sky.scale.setScalar(0.38);
    skyMesh = sky;
    group.add(sky);

    // 光照
    group.add(new THREE.HemisphereLight(theme.hs, theme.hg, 0.72));
    var sun = new THREE.DirectionalLight(theme.sunC, theme.sunI);
    sun.position.set(70, 95, 40);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -80; sun.shadow.camera.right = 80;
    sun.shadow.camera.top = 80; sun.shadow.camera.bottom = -80;
    sun.shadow.camera.far = 260;
    sun.shadow.bias = -0.0012;
    group.add(sun);
    group.add(sun.target);
    sun.target.position.set(W * CELL / 2, 0, H * CELL / 2);

    // 实例化地形
    var wallCells = [], bldCells = [], coverCells = [];
    for (var yy = 0; yy < H; yy++) {
      for (var xx = 0; xx < W; xx++) {
        var v = solidMap[idx(xx, yy)];
        if (v === 1) wallCells.push([xx, yy]);
        else if (v === 2) bldCells.push([xx, yy]);
        else if (v === 3) coverCells.push([xx, yy]);
      }
    }
    function instanced(cells, h, color, rough) {
      var im = new THREE.InstancedMesh(
        new THREE.BoxGeometry(CELL, 1, CELL),
        new THREE.MeshStandardMaterial({ color: color, roughness: rough, metalness: 0.05, flatShading: true }),
        cells.length
      );
      im.castShadow = true; im.receiveShadow = true;
      var m4 = new THREE.Matrix4();
      cells.forEach(function (c, i) {
        m4.makeScale(1, h, 1);
        m4.setPosition((c[0] + 0.5) * CELL, h / 2, (c[1] + 0.5) * CELL);
        im.setMatrixAt(i, m4);
      });
      im.instanceMatrix.needsUpdate = true;
      group.add(im);
      return im;
    }
    colliders.push(instanced(wallCells, 7.5, theme.rock, 0.95));
    colliders.push(instanced(bldCells, 3.6, theme.bld, 0.9));
    colliders.push(instanced(coverCells, 1.25, theme.cover, 0.95));

    // 屋顶
    buildRects.forEach(function (b) {
      var w = (b[2] - b[0] + 1) * CELL, d = (b[3] - b[1] + 1) * CELL;
      var roof = new THREE.Mesh(
        new THREE.BoxGeometry(w, 0.3, d),
        new THREE.MeshStandardMaterial({ color: theme.roof, roughness: 0.92 })
      );
      roof.position.set((b[0] + (b[2] - b[0] + 1) / 2) * CELL, 3.75, (b[1] + (b[3] - b[1] + 1) / 2) * CELL);
      roof.castShadow = true; roof.receiveShadow = true;
      group.add(roof);
    });

    // 瞭望塔
    [[8 + Math.floor(rnd() * 10), 26 + Math.floor(rnd() * 12)], [44 + Math.floor(rnd() * 12), 26 + Math.floor(rnd() * 12)]].forEach(function (t) {
      var tw = new THREE.Group();
      tw.position.set((t[0] + 0.5) * CELL, 0, (t[1] + 0.5) * CELL);
      var legMat = new THREE.MeshStandardMaterial({ color: theme.roof, roughness: 0.9, flatShading: true });
      for (var lx = -1; lx <= 1; lx += 2) for (var lz = -1; lz <= 1; lz += 2) {
        var leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 6.2, 0.24), legMat);
        leg.position.set(lx * 1.1, 3.1, lz * 1.1);
        leg.castShadow = true;
        tw.add(leg);
      }
      var plat = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.25, 3.2), legMat);
      plat.position.y = 6.2; plat.castShadow = true; plat.receiveShadow = true;
      tw.add(plat);
      var rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.7, 0.12), legMat);
      rail.position.set(0, 6.7, -1.55); tw.add(rail);
      var roof2 = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.18, 3.6), legMat);
      roof2.position.y = 7.6; roof2.castShadow = true; tw.add(roof2);
      group.add(tw);
    });

    // 废弃载具
    [[20 + Math.floor(rnd() * 24), 18 + Math.floor(rnd() * 20)], [20 + Math.floor(rnd() * 24), 30 + Math.floor(rnd() * 16)]].forEach(function (v) {
      var veh = new THREE.Group();
      veh.position.set((v[0] + 0.5) * CELL, 0, (v[1] + 0.5) * CELL);
      veh.rotation.y = rnd() * 3.14;
      var hm = new THREE.MeshStandardMaterial({ color: theme.cover, roughness: 0.85, metalness: 0.35, flatShading: true });
      var body = new THREE.Mesh(new THREE.BoxGeometry(4.6, 1.2, 2.4), hm);
      body.position.y = 1.1; body.castShadow = true; body.receiveShadow = true;
      veh.add(body);
      var cab = new THREE.Mesh(new THREE.BoxGeometry(2.2, 1.0, 2.2), hm);
      cab.position.set(0.4, 2.0, 0); cab.castShadow = true; veh.add(cab);
      for (var wx = -1; wx <= 1; wx += 2) for (var wz = -1; wz <= 1; wz += 2) {
        var wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.4, 10), new THREE.MeshStandardMaterial({ color: 0x17181a, roughness: 0.95 }));
        wheel.rotation.z = Math.PI / 2;
        wheel.position.set(wx * 1.7, 0.55, wz * 1.2);
        veh.add(wheel);
      }
      group.add(veh);
    });

    // 占领点：从候选里随机取 3 个
    var cand = [[12, 30], [48, 30], [32, 46], [22, 20], [42, 40], [32, 22], [16, 44]];
    for (var ci = cand.length - 1; ci > 0; ci--) {
      var jj = Math.floor(rnd() * (ci + 1));
      var tmp = cand[ci]; cand[ci] = cand[jj]; cand[jj] = tmp;
    }
    cand.slice(0, 3).forEach(function (p, i) {
      var pos = new THREE.Vector3((p[0] + 0.5) * CELL, 0, (p[1] + 0.5) * CELL);
      var ring = new THREE.Mesh(
        new THREE.RingGeometry(4.6, 5.4, 32),
        new THREE.MeshBasicMaterial({ color: 0xdddddd, transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false })
      );
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(pos.x, 0.06, pos.z);
      group.add(ring);
      var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 4.2, 6), new THREE.MeshStandardMaterial({ color: 0x9aa0a4, roughness: 0.6, metalness: 0.6 }));
      pole.position.set(pos.x, 2.1, pos.z);
      pole.castShadow = true;
      group.add(pole);
      var flag = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.9), new THREE.MeshBasicMaterial({ color: 0xdddddd, side: THREE.DoubleSide }));
      flag.position.set(pos.x + 0.75, 3.6, pos.z);
      group.add(flag);
      points.push({ name: 'ABC'.charAt(i), x: pos.x, z: pos.z, r: 5.6, owner: null, allyP: 0, enemyP: 0, ring: ring, flag: flag });
    });

    // 地面陈设与屋顶设备
    dressProps(buildRects);

    group.visible = false;
  }

  /* ---------------- 地面陈设（纯装饰，不写入 solidMap / colliders） ---------------- */
  function dressProps(buildRects) {
    var M = {
      rust: new THREE.MeshStandardMaterial({ color: 0x5f4231, roughness: 0.92, metalness: 0.3, flatShading: true }),
      band: new THREE.MeshStandardMaterial({ color: theme.roof, roughness: 0.55, metalness: 0.55, flatShading: true }),
      steel: new THREE.MeshStandardMaterial({ color: 0x737a80, roughness: 0.48, metalness: 0.72, flatShading: true }),
      wood: new THREE.MeshStandardMaterial({ color: 0x5c4b34, roughness: 0.96, metalness: 0.04, flatShading: true }),
      rubber: new THREE.MeshStandardMaterial({ color: 0x14161a, roughness: 0.98, flatShading: true }),
      sand: new THREE.MeshStandardMaterial({ color: theme.cover, roughness: 0.95, flatShading: true }),
      dark: new THREE.MeshStandardMaterial({ color: theme.roof, roughness: 0.9, metalness: 0.2, flatShading: true }),
      flame: new THREE.MeshBasicMaterial({ color: 0xff8a3a, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false }),
      halo: new THREE.MeshBasicMaterial({ color: 0xffd9a8, transparent: true, opacity: 0.055, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }),
      stain: new THREE.MeshBasicMaterial({ color: 0x14130f, transparent: true, opacity: 0.3, depthWrite: false }),
      glow: new THREE.MeshBasicMaterial({ color: 0x5ff0d8, transparent: true, opacity: 0.7, depthWrite: false })
    };

    function put(w, h, d, mat, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = true; m.receiveShadow = true;
      (parent || group).add(m);
      return m;
    }
    function tube(rt, rb, h, seg, mat, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
      m.position.set(x, y, z);
      m.castShadow = true; m.receiveShadow = true;
      (parent || group).add(m);
      return m;
    }

    // 找一块四周留空的平地
    function freeSpot() {
      for (var t = 0; t < 40; t++) {
        var cx = 3 + Math.floor(rnd() * (W - 8));
        var cy = 3 + Math.floor(rnd() * (H - 8));
        if (Math.hypot(cx - 32, cy - 57) < 7 || Math.hypot(cx - 32, cy - 5) < 7) continue;
        var bad = false;
        for (var dy = -1; dy <= 1 && !bad; dy++) {
          for (var dx = -1; dx <= 1; dx++) {
            if (!inMap(cx + dx, cy + dy) || solidMap[idx(cx + dx, cy + dy)]) { bad = true; break; }
          }
        }
        if (!bad) return [(cx + 0.5) * CELL, (cy + 0.5) * CELL];
      }
      return null;
    }
    // 找贴墙的平地（沙袋、掩体堆放）
    function wallSpot() {
      for (var t = 0; t < 60; t++) {
        var cx = 2 + Math.floor(rnd() * (W - 4));
        var cy = 2 + Math.floor(rnd() * (H - 4));
        if (solidMap[idx(cx, cy)]) continue;
        if (solidMap[idx(cx + 1, cy)] || solidMap[idx(cx - 1, cy)] ||
            solidMap[idx(cx, cy + 1)] || solidMap[idx(cx, cy - 1)]) {
          return [(cx + 0.5) * CELL, (cy + 0.5) * CELL];
        }
      }
      return null;
    }

    // 油桶组
    function barrels(x, z) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rnd() * 6.28;
      var n = 2 + Math.floor(rnd() * 3);
      for (var i = 0; i < n; i++) {
        var a = i === 0 ? 0 : rnd() * 6.28;
        var r = i === 0 ? 0 : 0.78;
        var bx2 = Math.cos(a) * r, bz2 = Math.sin(a) * r;
        tube(0.33, 0.33, 0.92, 12, M.rust, bx2, 0.46, bz2, g);
        tube(0.345, 0.345, 0.07, 12, M.band, bx2, 0.62, bz2, g);
        tube(0.345, 0.345, 0.07, 12, M.band, bx2, 0.26, bz2, g);
        tube(0.3, 0.3, 0.05, 12, M.steel, bx2, 0.93, bz2, g);
      }
      group.add(g);
    }

    // 木托盘堆
    function pallets(x, z) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rnd() * 6.28;
      var layers = 2 + Math.floor(rnd() * 3);
      for (var i = 0; i < layers; i++) {
        var y = i * 0.17;
        put(1.34, 0.05, 1.02, M.wood, 0, y + 0.15, 0, g);
        for (var k = -1; k <= 1; k++) put(1.3, 0.07, 0.15, M.dark, 0, y + 0.07, k * 0.42, g);
      }
      group.add(g);
    }

    // 轮胎堆
    function tires(x, z) {
      var n = 2 + Math.floor(rnd() * 3);
      for (var i = 0; i < n; i++) {
        var t = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.19, 7, 14), M.rubber);
        t.rotation.x = Math.PI / 2;
        t.rotation.z = rnd() * 6.28;
        t.position.set(x + (rnd() - 0.5) * 0.18, 0.2 + i * 0.29, z + (rnd() - 0.5) * 0.18);
        t.castShadow = true; t.receiveShadow = true;
        group.add(t);
      }
    }

    // 电缆盘
    function cableReel(x, z) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rnd() * 6.28;
      for (var s = -1; s <= 1; s += 2) {
        var d = tube(0.92, 0.92, 0.12, 16, M.wood, s * 0.42, 0.92, 0, g);
        d.rotation.z = Math.PI / 2;
      }
      var core = tube(0.44, 0.44, 0.72, 12, M.dark, 0, 0.92, 0, g);
      core.rotation.z = Math.PI / 2;
      group.add(g);
    }

    // 沙袋掩体（贴墙摆放，视觉上充当掩体）
    function sandbags(x, z) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = Math.floor(rnd() * 2) * Math.PI / 2;
      var rows = 2 + Math.floor(rnd() * 2);
      for (var r0 = 0; r0 < rows; r0++) {
        var cols = 3 + Math.floor(rnd() * 3);
        for (var c0 = 0; c0 < cols; c0++) {
          var b = put(0.78, 0.27, 0.44, M.sand,
            (c0 - cols / 2 + 0.5) * 0.8 + (r0 % 2 ? 0.2 : 0), 0.135 + r0 * 0.27, 0, g);
          b.rotation.z = (rnd() - 0.5) * 0.09;
        }
      }
      group.add(g);
    }

    // 路灯（灯杆 + 灯头 + 光锥）
    function lampPost(x, z) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rnd() * 6.28;
      tube(0.09, 0.12, 5.4, 8, M.steel, 0, 2.7, 0, g);
      put(1.5, 0.1, 0.1, M.steel, 0.7, 5.28, 0, g);
      put(0.54, 0.18, 0.34, M.band, 1.4, 5.16, 0, g);
      var cone = new THREE.Mesh(new THREE.ConeGeometry(1.15, 4.8, 10, 1, true), M.halo);
      cone.position.set(1.4, 2.7, 0);
      g.add(cone);
      group.add(g);
    }

    // 燃烧桶
    function burnBarrel(x, z) {
      tube(0.35, 0.35, 0.96, 12, M.rust, x, 0.48, z);
      tube(0.365, 0.365, 0.08, 12, M.band, x, 0.68, z);
      var f1 = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.8, 8), M.flame);
      f1.position.set(x, 1.28, z);
      group.add(f1);
      var f2 = new THREE.Mesh(new THREE.ConeGeometry(0.18, 0.5, 7), M.flame);
      f2.position.set(x + 0.08, 1.55, z - 0.06);
      group.add(f2);
      var halo = new THREE.Mesh(new THREE.CircleGeometry(1.5, 14), M.halo);
      halo.rotation.x = -Math.PI / 2;
      halo.position.set(x, 0.03, z);
      group.add(halo);
    }

    // 零散杂物
    function clutter(x, z) {
      var n = 2 + Math.floor(rnd() * 4);
      for (var i = 0; i < n; i++) {
        var s = 0.16 + rnd() * 0.42;
        var m = put(s, s * 0.7, s, rnd() > 0.5 ? M.wood : M.dark,
          x + (rnd() - 0.5) * 2.4, s * 0.35, z + (rnd() - 0.5) * 2.4);
        m.rotation.y = rnd() * 6.28;
      }
    }

    // 管道堆
    function pipes(x, z) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = rnd() * 6.28;
      var n = 3 + Math.floor(rnd() * 2);
      for (var i = 0; i < n; i++) {
        var row = i < 3 ? 0 : 1;
        var idx2 = i < 3 ? i : i - 3;
        var p = tube(0.19, 0.19, 3.4 + rnd() * 1.6, 8, M.steel,
          (idx2 - 1) * 0.42, 0.2 + row * 0.34, (rnd() - 0.5) * 0.3, g);
        p.rotation.z = Math.PI / 2;
        p.rotation.x = (rnd() - 0.5) * 0.05;
      }
      group.add(g);
    }

    // 混凝土隔离墩（低矮，可跨）
    function barriers(x, z) {
      var g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = Math.floor(rnd() * 4) * Math.PI / 2;
      var n = 2 + Math.floor(rnd() * 3);
      for (var i = 0; i < n; i++) {
        var off = (i - (n - 1) / 2) * 2.5;
        put(2.4, 0.5, 0.52, M.sand, off, 0.25, 0, g);
        put(2.4, 0.3, 0.34, M.sand, off, 0.63, 0, g);
        put(0.5, 0.06, 0.36, M.band, off + (rnd() - 0.5), 0.82, 0, g);
      }
      group.add(g);
    }

    // 混凝土块堆
    function concreteBlocks(x, z) {
      var n = 2 + Math.floor(rnd() * 3);
      for (var i = 0; i < n; i++) {
        var sz = 1.1 + rnd() * 0.7;
        var b = put(sz, sz * 0.75, sz, M.sand,
          x + (rnd() - 0.5) * 2.0, sz * 0.38, z + (rnd() - 0.5) * 2.0);
        b.rotation.y = rnd() * 6.28;
      }
    }

    // 地面油渍 / 裂纹贴片
    function stain(x, z) {
      var m = new THREE.Mesh(new THREE.CircleGeometry(0.9 + rnd() * 1.7, 12), M.stain);
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = rnd() * 6.28;
      m.position.set(x, 0.02, z);
      group.add(m);
    }

    var i, s;
    // 出生区工事：两侧沙袋与混凝土块，让开局就有近景细节
    [[32.5, 55.5], [32.5, 7.5]].forEach(function (p) {
      [[-6.5, 0], [6.5, 0], [-3.5, -2], [3.5, -2], [-9, -1], [9, -1]].forEach(function (o) {
        var ccx = Math.floor(p[0] + o[0]), ccy = Math.floor(p[1] + o[1]);
        if (!inMap(ccx, ccy) || solidMap[idx(ccx, ccy)]) return;
        if (rnd() > 0.5) sandbags((ccx + 0.5) * CELL, (ccy + 0.5) * CELL);
        else concreteBlocks((ccx + 0.5) * CELL, (ccy + 0.5) * CELL);
      });
    });
    for (i = 0; i < 6; i++) if ((s = freeSpot())) barrels(s[0], s[1]);
    for (i = 0; i < 6; i++) if ((s = freeSpot())) pallets(s[0], s[1]);
    for (i = 0; i < 5; i++) if ((s = freeSpot())) tires(s[0], s[1]);
    for (i = 0; i < 3; i++) if ((s = freeSpot())) cableReel(s[0], s[1]);
    for (i = 0; i < 4; i++) if ((s = wallSpot())) sandbags(s[0], s[1]);
    for (i = 0; i < 3; i++) if ((s = freeSpot())) lampPost(s[0], s[1]);
    for (i = 0; i < 3; i++) if ((s = freeSpot())) pipes(s[0], s[1]);
    for (i = 0; i < 6; i++) if ((s = freeSpot())) barriers(s[0], s[1]);
    for (i = 0; i < 4; i++) if ((s = freeSpot())) concreteBlocks(s[0], s[1]);
    for (i = 0; i < 2; i++) if ((s = freeSpot())) burnBarrel(s[0], s[1]);
    for (i = 0; i < 18; i++) if ((s = freeSpot())) clutter(s[0], s[1]);
    for (i = 0; i < 30; i++) {
      var gx = 2 + Math.floor(rnd() * (W - 4));
      var gy = 2 + Math.floor(rnd() * (H - 4));
      if (!solidMap[idx(gx, gy)]) stain((gx + 0.5) * CELL, (gy + 0.5) * CELL);
    }

    // 建筑周边必然有陈设：玩家靠近建筑时总能见到细节
    buildRects.forEach(function (b) {
      for (var k = 0; k < 2; k++) {
        var side = Math.floor(rnd() * 4);
        var ex, ez;
        if (side === 0) { ex = b[0] + Math.floor(rnd() * (b[2] - b[0] + 1)); ez = b[1] - 2; }
        else if (side === 1) { ex = b[0] + Math.floor(rnd() * (b[2] - b[0] + 1)); ez = b[3] + 2; }
        else if (side === 2) { ex = b[0] - 2; ez = b[1] + Math.floor(rnd() * (b[3] - b[1] + 1)); }
        else { ex = b[2] + 2; ez = b[1] + Math.floor(rnd() * (b[3] - b[1] + 1)); }
        if (!inMap(ex, ez) || solidMap[idx(ex, ez)]) continue;
        var px2 = (ex + 0.5) * CELL, pz2 = (ez + 0.5) * CELL;
        var pick = Math.floor(rnd() * 4);
        if (pick === 0) barrels(px2, pz2);
        else if (pick === 1) pallets(px2, pz2);
        else if (pick === 2) tires(px2, pz2);
        else clutter(px2, pz2);
      }
    });

    // 屋顶设备：通风机 / 水箱 / 管道
    buildRects.forEach(function (b) {
      var wCells = b[2] - b[0] + 1, dCells = b[3] - b[1] + 1;
      var cx = (b[0] + wCells / 2) * CELL, cz = (b[1] + dCells / 2) * CELL;
      var n = 1 + Math.floor(rnd() * 2);
      for (var k = 0; k < n; k++) {
        var h = 0.4 + rnd() * 0.7;
        put(0.7 + rnd() * 1.0, h, 0.7 + rnd() * 1.0, M.dark,
          cx + (rnd() - 0.5) * wCells * CELL * 0.5, 3.9 + h / 2,
          cz + (rnd() - 0.5) * dCells * CELL * 0.5);
      }
      if (dCells > 8) {
        var pz3 = cz + dCells * CELL * 0.28;
        put(wCells * CELL * 0.5, 0.3, 0.3, M.steel, cx, 4.05, pz3);
        put(wCells * CELL * 0.5, 0.3, 0.3, M.steel, cx, 4.05, pz3 + 0.44);
      }
      // 外墙设备：空调外机 / 竖管道 / 标识灯条
      var midX = Math.floor((b[0] + b[2]) / 2), midZ = Math.floor((b[1] + b[3]) / 2);
      var faces = [[midX, b[1], 0, -1], [midX, b[3], 0, 1], [b[0], midZ, -1, 0], [b[2], midZ, 1, 0]];
      faces.forEach(function (f) {
        if (rnd() > 0.55) return;
        var wx = (f[0] + 0.5) * CELL + f[2] * (CELL / 2 + 0.16);
        var wz = (f[1] + 0.5) * CELL + f[3] * (CELL / 2 + 0.16);
        var fh = 0.5 + rnd() * 0.45;
        put(f[2] ? 0.3 : 1.1, fh, f[2] ? 1.1 : 0.3, M.steel, wx, 2.0 + rnd() * 0.5, wz);
        var pipe = tube(0.085, 0.085, 3.2, 6, M.dark,
          wx + f[3] * 0.62, 1.7, wz + f[2] * 0.62);
        pipe.castShadow = false;
        if (rnd() > 0.45) {
          var tag = put(f[2] ? 0.06 : 0.9, 0.16, f[2] ? 0.9 : 0.06, M.glow, wx, 2.86, wz);
          tag.castShadow = false;
        }
      });
    });
  }

  /* ---------------- 士兵 ---------------- */
  function spawnSoldier(team, pos, heavy) {
    var cfg = team === 'ally' ? (heavy ? ALLY2 : ALLY) : (heavy ? ENEMY2 : ENEMY);
    var built = Enemies.buildSoldier(cfg);
    var g = built.group;
    g.position.set(pos.x, 0, pos.z);
    g.rotation.y = team === 'ally' ? Math.PI : 0;
    g.traverse(function (o) { if (o.isMesh) o.castShadow = false; });
    group.add(g);

    var s = {
      team: team, cfg: cfg, group: g, parts: built.parts,
      hp: heavy ? 200 : 100, maxHp: heavy ? 200 : 100,
      dead: false, deadT: 0, respawn: 0, cd: 0.8 + Math.random() * 1.2, burst: 0,
      walkT: Math.random() * 6.28, target: null, retarget: 0,
      aimT: 0, hitFlash: 0, x: pos.x, z: pos.z, heavy: !!heavy,
      pathT: 0, next: null,
      hitboxes: []
    };
    [[0.62, 1.22, 0.48, 0.82, false], [0.32, 0.32, 0.34, 1.7, true]].forEach(function (b) {
      var m = new THREE.Mesh(
        new THREE.BoxGeometry(b[0], b[1], b[2]),
        new THREE.MeshBasicMaterial({ visible: false })
      );
      m.position.set(0, b[3], 0);
      m.userData.soldier = s;
      m.userData.enemy = s;
      m.userData.head = b[4];
      g.add(m);
      s.hitboxes.push(m);
    });
    soldiers.push(s);
    return s;
  }

  function bfsNext(sx, sz, tx, tz) {
    function free(cx, cy) {
      return cx >= 0 && cy >= 0 && cx < W && cy < H && solidMap[idx(cx, cy)] === 0;
    }
    var sc = Level.worldToCell(sx, sz), tc = Level.worldToCell(tx, tz);
    if (!free(sc.cx, sc.cy)) return null;
    if (!free(tc.cx, tc.cy)) {
      var ok = false;
      for (var r = 1; r <= 4 && !ok; r++) {
        for (var dy = -r; dy <= r && !ok; dy++) {
          for (var dx = -r; dx <= r && !ok; dx++) {
            if (free(tc.cx + dx, tc.cy + dy)) { tc = { cx: tc.cx + dx, cy: tc.cy + dy }; ok = true; }
          }
        }
      }
      if (!ok) return null;
    }
    var prev = new Int32Array(W * H).fill(-1);
    var start = idx(sc.cx, sc.cy), goal = idx(tc.cx, tc.cy);
    prev[start] = start;
    var q = [start], head = 0;
    var D = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (head < q.length) {
      var cur = q[head++];
      if (cur === goal) break;
      var cx2 = cur % W, cy2 = (cur / W) | 0;
      for (var i = 0; i < 4; i++) {
        var nx2 = cx2 + D[i][0], ny2 = cy2 + D[i][1];
        if (!free(nx2, ny2)) continue;
        var ni = idx(nx2, ny2);
        if (prev[ni] !== -1) continue;
        prev[ni] = cur;
        q.push(ni);
      }
    }
    if (prev[goal] === -1) return null;
    var node = goal, first = goal;
    var guard = 0;
    while (prev[node] !== node && guard++ < 5000) { first = node; node = prev[node]; }
    return { x: ((first % W) + 0.5) * CELL, z: (((first / W) | 0) + 0.5) * CELL };
  }

  function blockedAt(x, z) {
    var c = Level.worldToCell(x, z);
    var cx = Math.max(0, Math.min(W - 1, c.cx));
    var cy = Math.max(0, Math.min(H - 1, c.cy));
    return solidMap[idx(cx, cy)] !== 0;
  }

  function aliveTeam(team) {
    return soldiers.filter(function (s) { return s.team === team && !s.dead; });
  }

  function nearestEnemy(s, includePlayer) {
    var best = null, bd = 1e9;
    var enemies = soldiers.filter(function (o) { return o.team !== s.team && !o.dead; });
    enemies.forEach(function (o) {
      var d = Math.hypot(o.x - s.x, o.z - s.z);
      if (d < bd) { bd = d; best = o; }
    });
    if (includePlayer && P) {
      var dp = Math.hypot(P.pos.x - s.x, P.pos.z - s.z);
      if (dp < bd) { bd = dp; best = 'player'; }
    }
    return best;
  }

  function losClear(from, to) {
    if (!colliders.length) return true;
    var dir = new THREE.Vector3().subVectors(to, from);
    var dist = dir.length();
    dir.normalize();
    raycaster.set(from, dir);
    raycaster.far = dist - 0.5;
    return raycaster.intersectObjects(colliders, false).length === 0;
  }

  function tracer(a, b, color) {
    var geo = new THREE.BufferGeometry().setFromPoints([a, b]);
    var mat = new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: 0.9 });
    var line = new THREE.Line(geo, mat);
    group.add(line);
    tracers.push({ line: line, t: 0.09 });
    if (tracers.length > 24) {
      var old = tracers.shift();
      group.remove(old.line);
      old.line.geometry.dispose();
      old.line.material.dispose();
    }
  }

  function soldierFire(s, tgt) {
    var from = new THREE.Vector3(s.x, 1.42, s.z);
    var to;
    if (tgt === 'player') to = new THREE.Vector3(P.pos.x, 1.15, P.pos.z);
    else to = new THREE.Vector3(tgt.x, 1.15, tgt.z);
    var dist = from.distanceTo(to);
    // 散布
    var spread = 0.04 + dist * 0.012;
    to.x += (Math.random() - 0.5) * spread * 8;
    to.y += (Math.random() - 0.5) * spread * 5;
    to.z += (Math.random() - 0.5) * spread * 8;

    if (s.parts.flash) { s.parts.flash.material.opacity = 1; s.flashT = 0.06; }
    tracer(from, to, s.team === 'ally' ? 0x8ef0ff : 0xffb060);
    AbAudio.enemyShot();

    var hitChance = Math.max(0.15, 0.82 - dist * 0.022);
    if (Math.random() > hitChance) {
      if (Math.random() < 0.5) FX.sparks(to, 3, { color: 0xffc080, spread: 2, size: 3, life: 0.25 });
      return;
    }
    if (tgt === 'player') {
      if (cb.onPlayerHit) cb.onPlayerHit(4 + Math.random() * 4, from);
      FX.sparks(to, 4, { color: 0xff6a4a, spread: 2, size: 3, life: 0.3 });
    } else {
      damage(tgt, 11 + Math.random() * 7, null, false);
      FX.sparks(to, 4, { color: 0xff5a3a, spread: 2, size: 3, life: 0.3 });
    }
  }

  /* ---------------- 伤害 / 死亡 ---------------- */
  function damage(s, amount, point, head) {
    if (s.dead) return false;
    s.hp -= amount * (head ? 2.0 : 1);
    s.hitFlash = 0.12;
    if (s.hp <= 0) {
      s.dead = true; s.deadT = 0; s.respawn = 6 + Math.random() * 3;
      FX.sparks(new THREE.Vector3(s.x, 1.1, s.z), 12, { color: 0xff6a3a, spread: 5, size: 6, life: 0.6 });
      AbAudio.enemyDie();
      addFeed((s.team === 'ally' ? '友军' : '敌军') + ' 被击倒');
      if (s.hitboxes) s.hitboxes.forEach(function (m) { m.visible = false; });
      return true;
    }
    return false;
  }

  function sayMsg(text, sec) {
    var el = document.getElementById('subtitle');
    if (!el) return;
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(sayMsg._t);
    sayMsg._t = setTimeout(function () { el.classList.remove('on'); }, (sec || 3) * 1000);
  }

  function addFeed(text) {
    feed.push({ text: text, t: 4 });
    if (feed.length > 4) feed.shift();
    var el = document.getElementById('bh-feed');
    if (el) {
      el.innerHTML = feed.map(function (f) { return '<div>' + f.text + '</div>'; }).join('');
    }
  }

  /* ---------------- 进入 / 退出 ---------------- */
  function enter(solo, playerObj) {
    if (playerObj) P = playerObj;
    active = true;
    over = false;
    score.ally = 0; score.enemy = 0;
    feed = [];
    respawnT = 0;
    soldiers.forEach(function (s) { group.remove(s.group); });
    soldiers.length = 0;
    worldSeed = (Math.random() * 1e9) | 0;
    theme = THEMES[worldSeed % THEMES.length];
    build();
    group.visible = true;
    tracers.forEach(function (t) { group.remove(t.line); });
    tracers.length = 0;
    points.forEach(function (p) { p.owner = null; p.allyP = 0; p.enemyP = 0; p.ring.material.color.setHex(0xdddddd); p.flag.material.color.setHex(0xdddddd); });

    for (var i = 0; i < 5; i++) {
      var a = SPAWN_ALLY.clone();
      a.x += (Math.random() - 0.5) * 9;
      a.z += (Math.random() - 0.5) * 6;
      spawnSoldier('ally', a, i === 0);
      var e = SPAWN_ENEMY.clone();
      e.x += (Math.random() - 0.5) * 9;
      e.z += (Math.random() - 0.5) * 6;
      spawnSoldier('enemy', e, i === 0);
    }

    Level.setSolid(function (cx, cy) {
      if (cx < 0 || cy < 0 || cx >= W || cy >= H) return true;
      return solidMap[idx(cx, cy)] !== 0;
    });
    Level.setColliders(colliders);

    // 玩家落位
    P.pos.copy(SPAWN_ALLY);
    P.pos.y = 1.6;
    P.vel.set(0, 0, 0);
    P.yaw = 0;
    P.pitch = 0;
    P.hp = 100;
    P.invuln = 2;
    document.getElementById('battle-hud').classList.remove('hidden');
    document.getElementById('bh-respawn').classList.add('hidden');
    document.getElementById('bh-ally').textContent = '0';
    document.getElementById('bh-enemy').textContent = '0';
    scene.fog = new THREE.Fog(theme.fog, 55, 250);
    scene.background = null;

    sayMsg('部署完成 · ' + theme.name + '战区 · 占领 A / B / C 三个据点', 4);
    document.body.classList.add('battle-mode');
  }

  function exit() {
    active = false;
    group.visible = false;
    Level.setSolid(null);
    Level.setFloor(null);
    Level.setColliders([]);
    document.getElementById('battle-hud').classList.add('hidden');
    document.body.classList.remove('battle-mode');
    scene.fog = new THREE.Fog(0x05070a, 12, 46);
  }

  /* ---------------- 匹配 ---------------- */
  function beginMatchmaking(solo) {
    var mm = document.getElementById('mm');
    var slots = document.getElementById('mm-slots');
    var cnt = document.getElementById('mm-count');
    var tip = document.getElementById('mm-tip');
    mm.classList.remove('hidden');
    slots.innerHTML = '';
    var names = ['夜莺', '铁砧', '游隼', '灰狼', '长弓', '渡鸦', '磐石'];
    var n = 0;
    var total = solo ? 1 : 8;
    cnt.textContent = n + ' / ' + total;
    tip.textContent = solo ? '单人部署中…' : '正在搜索附近特遣队…';

    function addSlot(name, mine) {
      var d = document.createElement('div');
      d.className = 'mm-slot' + (mine ? ' me' : '');
      d.innerHTML = '<span class="mm-dot"></span><span>' + name + '</span>';
      slots.appendChild(d);
      n++;
      cnt.textContent = n + ' / ' + total;
    }

    var self = setTimeout(function () { addSlot('你 · OPERATOR', true); }, solo ? 200 : 500);
    var timers = [self];
    if (!solo) {
      for (var i = 0; i < 7; i++) {
        (function (i) {
          timers.push(setTimeout(function () {
            addSlot(names[i % names.length] + ' · BOT', false);
            if (i === 2) tip.textContent = '正在同步战场数据…';
            if (i === 5) tip.textContent = '战局已建立 · 准备部署';
          }, 800 + i * 380));
        })(i);
      }
    }
    timers.push(setTimeout(function () {
      mm.classList.add('hidden');
      if (cb.onDeploy) cb.onDeploy(solo);
    }, solo ? 900 : 4200));
  }

  /* ---------------- 每帧 ---------------- */
  function update(dt, p, camera) {
    if (!active) return;
    P = p; cam = camera;

    // 曳光
    for (var i = tracers.length - 1; i >= 0; i--) {
      var t = tracers[i];
      t.t -= dt;
      t.line.material.opacity = Math.max(0, t.t / 0.09) * 0.9;
      if (t.t <= 0) {
        group.remove(t.line); t.line.geometry.dispose(); t.line.material.dispose();
        tracers.splice(i, 1);
      }
    }

    // 士兵
    for (var si = 0; si < soldiers.length; si++) {
      var s = soldiers[si];
      if (s.dead) {
        s.deadT += dt;
        s.group.rotation.x = Math.max(-1.5, -s.deadT * 3.2);
        s.respawn -= dt;
        if (s.respawn <= 0) {
          var sp = s.team === 'ally' ? SPAWN_ALLY : SPAWN_ENEMY;
          s.x = sp.x + (Math.random() - 0.5) * 10;
          s.z = sp.z + (Math.random() - 0.5) * 6;
          s.group.position.set(s.x, 0, s.z);
          s.group.rotation.set(0, s.team === 'ally' ? Math.PI : 0, 0);
          s.hp = s.maxHp; s.dead = false; s.deadT = 0;
          s.hitboxes.forEach(function (m) { m.visible = true; });
        }
        continue;
      }

      s.retarget -= dt;
      if (s.retarget <= 0 || !s.target || (s.target !== 'player' && s.target.dead)) {
        s.target = nearestEnemy(s, s.team === 'enemy');
        s.retarget = 1.0 + Math.random() * 0.8;
      }

      var tgt = s.target;
      var tx = 0, tz = 0, hasTarget = false, dist = 1e9;
      if (tgt === 'player') {
        tx = P.pos.x; tz = P.pos.z;
        dist = Math.hypot(tx - s.x, tz - s.z);
        hasTarget = true;
      } else if (tgt) {
        tx = tgt.x; tz = tgt.z;
        dist = Math.hypot(tx - s.x, tz - s.z);
        hasTarget = true;
      }

      var moving = false;
      if (hasTarget) {
        var walk = s.heavy ? 2.1 : 3.1;
        var want = s.heavy ? 11 : 13;
        if (dist > want) {
          s.pathT -= dt;
          if (s.pathT <= 0 || !s.next) {
            s.next = bfsNext(s.x, s.z, tx, tz);
            s.pathT = 0.8 + Math.random() * 0.7;
          }
          var gx = tx, gz = tz;
          if (s.next) {
            if (Math.hypot(s.next.x - s.x, s.next.z - s.z) < 1.0) s.next = null;
            else { gx = s.next.x; gz = s.next.z; }
          }
          var ndx = gx - s.x, ndz = gz - s.z;
          var nl = Math.hypot(ndx, ndz) || 1;
          ndx /= nl; ndz /= nl;

          // 同伴分离
          for (var oi = 0; oi < soldiers.length; oi++) {
            var o = soldiers[oi];
            if (o === s || o.dead) continue;
            var ox = s.x - o.x, oz = s.z - o.z;
            var od = Math.hypot(ox, oz);
            if (od > 0.01 && od < 1.5) { ndx += (ox / od) * (1.5 - od) * 0.9; ndz += (oz / od) * (1.5 - od) * 0.9; }
          }
          // 前方探测：被挡则侧向绕行
          if (blockedAt(s.x + ndx * 1.0, s.z + ndz * 1.0)) {
            var bestA = null, bestScore = -2;
            for (var ai = 0; ai < 8; ai++) {
              var ang = (ai / 8) * Math.PI * 2;
              var ax = Math.cos(ang), az = Math.sin(ang);
              if (blockedAt(s.x + ax * 1.2, s.z + az * 1.2)) continue;
              var align = ax * ndx + az * ndz;
              if (align > bestScore) { bestScore = align; bestA = { x: ax, z: az }; }
            }
            if (bestA) { ndx = bestA.x; ndz = bestA.z; }
          }
          var nx = s.x + ndx * walk * dt, nz = s.z + ndz * walk * dt;
          if (!blockedAt(nx, s.z)) s.x = nx;
          if (!blockedAt(s.x, nz)) s.z = nz;
          s.x = Math.max(3, Math.min(W * CELL - 3, s.x));
          s.z = Math.max(3, Math.min(H * CELL - 3, s.z));
          moving = true;
        }
        s.group.rotation.y = Math.atan2(tx - s.x, tz - s.z) + Math.PI;

        var losFrom = new THREE.Vector3(s.x, 1.5, s.z);
        var losTo = tgt === 'player' ? new THREE.Vector3(P.pos.x, 1.2, P.pos.z) : new THREE.Vector3(tgt.x, 1.2, tgt.z);
        if (dist < 26 && losClear(losFrom, losTo)) {
          s.cd -= dt;
          if (s.cd <= 0) {
            soldierFire(s, tgt);
            s.burst++;
            // 点射：组内按枪械射速连发，打完后停顿再开始下一组
            if (s.burst >= (s.heavy ? 4 : 3)) {
              s.burst = 0;
              s.cd = (s.heavy ? 1.5 : 1.0) + Math.random() * 0.9;
            } else {
              s.cd = SOLDIER_SHOT;
            }
          }
        }
      }

      // 动画
      if (moving) s.walkT += dt * 7.2;
      var sw = moving ? Math.sin(s.walkT) * 0.6 : Math.sin(performance.now() * 0.0015 + s.walkT) * 0.04;
      var pt = s.parts;
      if (pt) {
        pt.legL.root.rotation.x = sw;
        pt.legR.root.rotation.x = -sw;
        pt.legL.shin.rotation.x = -Math.max(0, -sw) * 0.8;
        pt.legR.shin.rotation.x = -Math.max(0, sw) * 0.8;
        pt.torso.position.y = 1.1 + Math.abs(Math.sin(s.walkT)) * (moving ? 0.03 : 0.008);
        pt.armR.root.rotation.x = 0.16;
        pt.armR.fore.rotation.x = 1.24;
        pt.armL.root.rotation.x = 0.86;
        pt.armL.root.rotation.y = -0.5;
        pt.armL.fore.rotation.x = 0.9;
        if (s.flashT > 0) {
          s.flashT -= dt;
          pt.flash.material.opacity = Math.max(0, s.flashT * 16);
        } else if (pt.flash.material.opacity !== 0) pt.flash.material.opacity = 0;
      }
      s.group.position.set(s.x, 0, s.z);
    }

    // 占领点
    var dtScore = 0;
    points.forEach(function (pt) {
      var allyN = 0, enemyN = 0;
      soldiers.forEach(function (s) {
        if (s.dead) return;
        if (Math.hypot(s.x - pt.x, s.z - pt.z) < pt.r) {
          if (s.team === 'ally') allyN++; else enemyN++;
        }
      });
      if (Math.hypot(P.pos.x - pt.x, P.pos.z - pt.z) < pt.r) allyN++;

      if (allyN > enemyN) {
        pt.allyP = Math.min(1, pt.allyP + dt * 0.32);
        pt.enemyP = Math.max(0, pt.enemyP - dt * 0.22);
      } else if (enemyN > allyN) {
        pt.enemyP = Math.min(1, pt.enemyP + dt * 0.32);
        pt.allyP = Math.max(0, pt.allyP - dt * 0.22);
      }
      var own = pt.allyP >= 1 ? 'ally' : (pt.enemyP >= 1 ? 'enemy' : null);
      if (own !== pt.owner) {
        pt.owner = own;
        var col = own === 'ally' ? 0x5ff0d8 : (own === 'enemy' ? 0xff5a2a : 0xdddddd);
        pt.ring.material.color.setHex(col);
        pt.flag.material.color.setHex(col);
        pt.ring.material.opacity = own ? 0.55 : 0.3;
        if (own) addFeed('据点 ' + pt.name + ' 被' + (own === 'ally' ? '我方' : '敌方') + '占领');
      }
      if (pt.owner === 'ally') { score.ally += dt * 3.2; dtScore = 1; }
      else if (pt.owner === 'enemy') { score.enemy += dt * 3.2; dtScore = 1; }
    });

    if (skyMesh) skyMesh.position.set(P.pos.x, 0, P.pos.z);

    // 玩家阵亡复活
    if (respawnT > 0) {
      respawnT -= dt;
      document.getElementById('bh-rt').textContent = Math.ceil(respawnT);
      if (respawnT <= 0) {
        document.getElementById('bh-respawn').classList.add('hidden');
        P.pos.copy(SPAWN_ALLY);
        P.pos.x += (Math.random() - 0.5) * 8;
        P.pos.y = 1.6;
        P.vel.set(0, 0, 0);
        P.hp = 100;
        P.invuln = 2;
      }
    }

    // HUD
    var a = document.getElementById('bh-ally');
    var e = document.getElementById('bh-enemy');
    if (a) a.textContent = Math.floor(score.ally);
    if (e) e.textContent = Math.floor(score.enemy);
    ['A', 'B', 'C'].forEach(function (nm, i) {
      var el = document.getElementById('bh-p' + nm);
      if (!el) return;
      var pt = points[i];
      el.className = 'bh-point' + (pt.owner ? ' ' + pt.owner : '');
    });

    // 胜负
    if (!over && (score.ally >= WIN_SCORE || score.enemy >= WIN_SCORE)) {
      over = true;
      var win = score.ally >= WIN_SCORE;
      sayMsg(win ? '战局胜利 · 敌方防线崩溃' : '战局失利 · 我方被压制', 6);
      if (cb.onEnd) cb.onEnd(win);
    }
  }

  function init(sc) { scene = sc; }

  return {
    init: init, enter: enter, exit: exit, update: update,
    beginMatchmaking: beginMatchmaking,
    damage: damage, active: function () { return active; },
    soldiers: function () { return soldiers; },
    themeName: function () { return theme.name; },
    raycastList: function () {
      var out = [];
      soldiers.forEach(function (s) {
        if (s.dead || s.team === 'ally') return;
        s.hitboxes.forEach(function (m) { if (m.visible) out.push(m); });
      });
      return out;
    },
    on: function (k, fn) { cb[k] = fn; },
    onPlayerDeath: function () {
      if (!active) return;
      respawnT = 4.5;
      document.getElementById('bh-respawn').classList.remove('hidden');
      addFeed('你 被击倒');
    },
    playerDead: function () { return respawnT > 0; }
  };
})();
