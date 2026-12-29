/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  敌人：特战士兵
   ============================================================ */
window.Enemies = (function () {
  'use strict';

  var scene;
  var list = [];
  var escorts = [];
  var escNextArr = null, escFlowT = 0;
  var EW = 44, EH = 34;
  var bullets = [];
  var cb = { onPlayerHit: null, onKill: null, onAlert: null };
  var sneakOn = false, sneakHear = 7;   // 潜行步骤：敌人只对极近距离的动静有反应
  var raycaster = new THREE.Raycaster();
  var tmpV = new THREE.Vector3();
  var hitMat = null;
  // 士兵枪械射速：与 MK4 突击步枪一致（620 发/分），远程兵按三连发点射
  var SOLDIER_RPM = 620, SOLDIER_SHOT = 60 / SOLDIER_RPM, SOLDIER_BURST = 3;

  // 三种特战单位
  var TYPES = {
    // 冲锋兵：霰弹近战突进
    crawler: {
      hp: 78, speed: 3.4, dmg: 14, range: 2.2, cd: 1.2, score: 1, xp: 5,
      uniform: 0x1b201b, vest: 0x11171a, helmet: 0x161b1d, visor: 0xff7a2a,
      gear: 'assault'
    },
    // 突击兵：中距离三连发
    drone: {
      hp: 58, speed: 2.6, dmg: 8, range: 20, cd: 2.0, score: 1, xp: 7, ranged: true,
      uniform: 0x1d221c, vest: 0x121a1d, helmet: 0x181d20, visor: 0x5ff0d8,
      gear: 'rifle'
    },
    // 重装兵：重甲压制
    heavy: {
      hp: 300, speed: 1.9, dmg: 24, range: 2.9, cd: 1.4, score: 3, xp: 40, elite: true,
      uniform: 0x14181a, vest: 0x0c1013, helmet: 0x11151a, visor: 0xff3a1a,
      gear: 'heavy'
    },
    // 登陆突击兵（第二十五章）：远距离射击，子弹与玩家同为瞬时命中，射速同玩家 620 RPM 点射
    assault: {
      hp: 70, speed: 2.4, dmg: 4, range: 40, cd: 1.5, score: 2, xp: 12,
      ranged: true, hitscan: true, burstN: 2, shotT: 0.097, spread: 0.036,
      uniform: 0x2a2f26, vest: 0x1b211f, helmet: 0x222823, visor: 0xffd04a,
      gear: 'rifle'
    }
  };

  function init(sc) {
    scene = sc;
    hitMat = new THREE.MeshBasicMaterial({
      transparent: true, opacity: 0, depthWrite: false, colorWrite: false
    });
  }

  /* ---------------- 建模工具 ---------------- */
  function mkBox(w, h, d, mat, x, y, z, parent) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    if (parent) parent.add(m);
    return m;
  }

  function mkCyl(rt, rb, h, seg, mat, x, y, z, parent) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    if (parent) parent.add(m);
    return m;
  }

  /* ---------------- 特战士兵模型 ---------------- */
  function buildSoldier(cfg) {
    var uniform = new THREE.MeshStandardMaterial({
      color: cfg.uniform, roughness: 0.92, metalness: 0.06, flatShading: true
    });
    var vestMat = new THREE.MeshStandardMaterial({
      color: cfg.vest, roughness: 0.78, metalness: 0.18, flatShading: true
    });
    var helmetMat = new THREE.MeshStandardMaterial({
      color: cfg.helmet, roughness: 0.72, metalness: 0.18, flatShading: true
    });
    var darkMat = new THREE.MeshStandardMaterial({
      color: 0x0e1113, roughness: 0.85, metalness: 0.12, flatShading: true
    });
    var gunMat = new THREE.MeshStandardMaterial({
      color: 0x14181b, roughness: 0.55, metalness: 0.7, flatShading: true
    });
    var visorMat = new THREE.MeshBasicMaterial({ color: cfg.visor });

    var g = new THREE.Group();
    var parts = {};

    // ---- 骨盆 ----
    mkBox(0.34, 0.16, 0.24, uniform, 0, 1.02, 0, g);
    mkBox(0.36, 0.1, 0.26, vestMat, 0, 0.94, 0, g);

    // ---- 躯干 ----
    var torso = new THREE.Group();
    torso.position.set(0, 1.1, 0);
    g.add(torso);
    parts.torso = torso;

    var chest = mkBox(0.44, 0.5, 0.26, uniform, 0, 0.25, 0, torso);
    // 战术背心
    mkBox(0.46, 0.38, 0.3, vestMat, 0, 0.24, 0, torso);
    // 胸前弹匣袋
    [-0.11, 0, 0.11].forEach(function (x) {
      mkBox(0.09, 0.12, 0.06, darkMat, x, 0.16, -0.17, torso);
    });
    // 肩带
    [-1, 1].forEach(function (s) {
      mkBox(0.07, 0.2, 0.05, darkMat, s * 0.15, 0.36, -0.14, torso);
      mkBox(0.09, 0.06, 0.05, darkMat, s * 0.15, 0.24, -0.15, torso);
    });
    // 脖领
    mkCyl(0.1, 0.11, 0.08, 8, vestMat, 0, 0.51, 0, torso);

    // ---- 背包 ----
    mkBox(0.34, 0.4, 0.2, vestMat, 0, 0.26, 0.22, torso);
    mkBox(0.12, 0.16, 0.08, darkMat, 0.02, 0.34, 0.33, torso);
    var antenna = mkCyl(0.012, 0.012, 0.42, 4, darkMat, 0.14, 0.55, 0.28, torso);
    antenna.rotation.z = 0.16;

    // ---- 头部 ----
    var headG = new THREE.Group();
    headG.position.set(0, 0.56, 0);
    torso.add(headG);
    parts.head = headG;

    mkBox(0.2, 0.22, 0.22, darkMat, 0, 0.06, 0, headG);          // 头/面罩
    // 护目镜
    mkBox(0.2, 0.05, 0.04, visorMat, 0, 0.09, -0.12, headG);
    // 头盔
    mkBox(0.25, 0.13, 0.27, helmetMat, 0, 0.17, 0.005, headG);
    mkBox(0.26, 0.06, 0.13, helmetMat, 0, 0.12, 0.09, headG);      // 后颈护片
    mkBox(0.16, 0.05, 0.06, helmetMat, 0, 0.115, -0.13, headG);     // 前檐
    // 夜视仪支架
    mkBox(0.05, 0.05, 0.08, darkMat, 0, 0.2, -0.1, headG);
    mkCyl(0.028, 0.028, 0.1, 6, darkMat, 0.04, 0.2, -0.19, headG).rotation.x = Math.PI / 2;
    mkCyl(0.028, 0.028, 0.1, 6, darkMat, -0.04, 0.2, -0.19, headG).rotation.x = Math.PI / 2;
    // 耳机
    [-1, 1].forEach(function (s) {
      mkBox(0.05, 0.09, 0.09, darkMat, s * 0.13, 0.09, 0.01, headG);
    });

    // ---- 手臂（肩部枢轴，用于摆动）----
    function buildArm(side) {
      var arm = new THREE.Group();
      arm.position.set(side * 0.27, 0.44, 0);
      torso.add(arm);
      mkBox(0.12, 0.28, 0.13, uniform, 0, -0.14, 0, arm);           // 上臂
      mkBox(0.14, 0.09, 0.15, vestMat, 0, -0.02, 0, arm);           // 护肩
      var fore = new THREE.Group();
      fore.position.set(0, -0.28, 0);
      arm.add(fore);
      mkBox(0.1, 0.26, 0.11, uniform, 0, -0.13, 0, fore);           // 小臂
      mkBox(0.11, 0.1, 0.12, darkMat, 0, -0.27, 0, fore);           // 手套
      return { root: arm, fore: fore };
    }
    parts.armL = buildArm(-1);
    parts.armR = buildArm(1);

    // ---- 步枪（双手持握，指向正前方 -Z）----
    var gun = new THREE.Group();
    gun.position.set(0.16, 0.24, -0.28);
    gun.rotation.y = -0.06;
    torso.add(gun);
    parts.gun = gun;

    mkBox(0.07, 0.1, 0.4, gunMat, 0, 0, 0, gun);                    // 机匣
    mkCyl(0.018, 0.02, 0.42, 6, gunMat, 0, 0.01, -0.38, gun).rotation.x = Math.PI / 2;
    mkBox(0.045, 0.05, 0.16, gunMat, 0, -0.01, -0.5, gun);          // 护木
    mkBox(0.05, 0.16, 0.09, gunMat, 0, -0.13, -0.03, gun);          // 弹匣
    mkBox(0.05, 0.1, 0.06, darkMat, 0, -0.09, 0.1, gun);            // 握把
    mkBox(0.05, 0.08, 0.2, gunMat, 0, -0.01, 0.24, gun);            // 枪托
    mkBox(0.035, 0.035, 0.12, darkMat, 0, 0.08, -0.02, gun);        // 瞄具
    var muzzleFlash = new THREE.Mesh(
      new THREE.PlaneGeometry(0.14, 0.14),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    muzzleFlash.position.set(0, 0.01, -0.62);
    gun.add(muzzleFlash);
    parts.flash = muzzleFlash;

    // ---- 腿（髋部枢轴）----
    function buildLeg(side) {
      var leg = new THREE.Group();
      leg.position.set(side * 0.11, 1.0, 0);
      g.add(leg);
      mkBox(0.16, 0.36, 0.18, uniform, 0, -0.19, 0, leg);           // 大腿
      mkBox(0.17, 0.08, 0.19, vestMat, 0, -0.37, 0, leg);           // 护膝
      var shin = new THREE.Group();
      shin.position.set(0, -0.42, 0);
      leg.add(shin);
      mkBox(0.14, 0.34, 0.16, uniform, 0, -0.17, 0, shin);          // 小腿
      mkBox(0.16, 0.1, 0.28, darkMat, 0, -0.36, -0.05, shin);       // 战靴
      return { root: leg, shin: shin };
    }
    parts.legL = buildLeg(-1);
    parts.legR = buildLeg(1);

    // ---- 重装兵额外装甲 ----
    if (cfg.gear === 'heavy') {
      mkBox(0.52, 0.34, 0.14, vestMat, 0, 0.3, -0.22, torso);       // 胸甲
      mkBox(0.2, 0.16, 0.12, vestMat, -0.3, 0.42, 0, torso);        // 左肩甲
      mkBox(0.2, 0.16, 0.12, vestMat, 0.3, 0.42, 0, torso);
      mkBox(0.3, 0.22, 0.06, darkMat, 0, 0.34, 0.33, torso);        // 背板
      mkBox(0.34, 0.3, 0.1, vestMat, 0, -0.42, -0.12, parts.legL.root);
    }
    // ---- 冲锋兵：轻装 + 面罩 ----
    if (cfg.gear === 'assault') {
      mkBox(0.22, 0.1, 0.06, darkMat, 0, 0.2, 0.16, parts.head);    // 头巾
      mkBox(0.12, 0.14, 0.06, vestMat, 0.26, 0.28, 0, torso);       // 侧挂包
    }

    g.scale.setScalar(1.0);
    return { group: g, parts: parts };
  }

  /* ---------------- 生成 ---------------- */
  function addHitbox(group, w, h, d, y, z, isHead) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), hitMat);
    m.position.set(0, y, z || 0);
    m.userData.hitbox = true;
    if (isHead) m.userData.head = true;
    group.add(m);
    return m;
  }

  function spawn(type, pos) {
    var cfg = TYPES[type];
    var built = buildSoldier(cfg);
    var g = built.group;
    g.position.copy(pos);
    scene.add(g);

    addHitbox(g, 0.62, 1.22, 0.48, 0.82, 0);
    addHitbox(g, 0.32, 0.32, 0.34, 1.7, 0, true);

    var e = {
      type: type, cfg: cfg, group: g, parts: built.parts,
      hp: cfg.hp, maxHp: cfg.hp,
      dead: false, deadT: 0, cd: 0.6 + Math.random() * 0.9, burst: 0,
      alertT: 0, alerted: false, hitFlash: 0, spawnT: 0,
      phase: Math.random() * 6.28, attackT: 0, walkT: Math.random() * 6.28,
      flashT: 0, aiming: false, goal: null, path: null, pathI: 0,
      x: pos.x, z: pos.z, r: 0.5, mats: []
    };

    g.traverse(function (o) {
      if (!o.isMesh) return;
      o.userData.enemy = e;
      if (o.material && o.material.emissive) e.mats.push(o.material);
    });

    // 出场烟尘
    FX.sparks(new THREE.Vector3(pos.x, 1.0, pos.z), 8, { color: 0x8a7a6a, spread: 3, size: 5, life: 0.5 });
    list.push(e);
    return e;
  }

  /* ---------------- 剧情脚本 NPC（追击目标） ---------------- */
  function spawnScripted(cfg, pos) {
    var built = buildSoldier(cfg);
    var g = built.group;
    g.position.copy(pos);
    scene.add(g);

    addHitbox(g, 0.62, 1.22, 0.48, 0.82, 0);
    addHitbox(g, 0.32, 0.32, 0.34, 1.7, 0, true);

    var e = {
      type: 'scripted', scripted: true, cfg: cfg, group: g, parts: built.parts,
      hp: cfg.hp, maxHp: cfg.hp,
      dead: false, deadT: 0, cd: 9, alertT: 0, alerted: true, hitFlash: 0, spawnT: 0,
      phase: 0, attackT: 0, walkT: 0, flashT: 0, aiming: false, moving: false,
      x: pos.x, z: pos.z, r: 0.5, mats: []
    };

    g.traverse(function (o) {
      if (!o.isMesh) return;
      o.userData.enemy = e;
      if (o.material && o.material.emissive) e.mats.push(o.material);
    });

    list.push(e);
    return e;
  }

  function setSneak(v) {
    sneakOn = !!v;
  }

  /* ---------------- 伤害 ---------------- */
  function damage(e, amount, point, head) {
    if (e.dead) return false;
    e.hp -= amount;
    e.hitFlash = 0.1;
    e.alerted = true;
    if (e.hp <= 0) { kill(e, head); return true; }
    return false;
  }

  function kill(e, head) {
    e.dead = true;
    e.deadT = 0;
    FX.sparks(new THREE.Vector3(e.group.position.x, 1.1, e.group.position.z), 14, {
      color: 0xff6a3a, spread: 6, size: 7, life: 0.65
    });
    if (cb.onKill) cb.onKill(e, head);
    AbAudio.enemyDie();
  }

  /* ---------------- 射击 ---------------- */
  function losBlocked(from, to) {
    tmpV.subVectors(to, from);
    var dist = tmpV.length();
    tmpV.normalize();
    raycaster.set(from, tmpV);
    raycaster.far = dist - 0.4;
    return raycaster.intersectObjects(Level.colliders(), false).length > 0;
  }

  // 按格子步进判断掩体遮挡（含不可见掩体格 4/5，与玩家子弹判定一致）
  function lineBlockedCells(from, to) {
    var dx = to.x - from.x, dz = to.z - from.z;
    var dist = Math.hypot(dx, dz);
    if (dist < 0.6) return false;
    dx /= dist; dz /= dist;
    for (var d = 0.8; d < dist - 0.35; d += 0.5) {
      var c = Level.worldToCell(from.x + dx * d, from.z + dz * d);
      if (Level.isSolid(c.cx, c.cy)) return true;
    }
    return false;
  }

  // 瞬时命中射击（与玩家枪械同为 hitscan）：曳光 + 射线-目标球判定 + 掩体阻挡
  var hsDir = new THREE.Vector3(), hsRel = new THREE.Vector3(), hsEnd = new THREE.Vector3();
  function hitscanShot(muzzle, targetAim, cfg, player) {
    hsDir.subVectors(targetAim, muzzle);
    var full = hsDir.length() || 1;
    hsDir.multiplyScalar(1 / full);
    var sp = cfg.spread || 0.02;
    hsDir.x += (Math.random() - 0.5) * 2 * sp;
    hsDir.y += (Math.random() - 0.5) * 2 * sp;
    hsDir.z += (Math.random() - 0.5) * 2 * sp;
    hsDir.normalize();
    var maxD = (cfg.range || 40) + 10;
    var wallD = maxD;
    for (var d = 0.8; d < maxD; d += 0.45) {
      var c = Level.worldToCell(muzzle.x + hsDir.x * d, muzzle.z + hsDir.z * d);
      if (Level.isSolid(c.cx, c.cy)) { wallD = d; break; }
    }
    var endD = wallD;
    var hit = false;
    hsRel.set(player.pos.x - muzzle.x, 1.05 - muzzle.y, player.pos.z - muzzle.z);
    var t = hsRel.dot(hsDir);
    if (t > 0.6 && t < wallD) {
      var px = hsRel.x - hsDir.x * t, py = hsRel.y - hsDir.y * t, pz = hsRel.z - hsDir.z * t;
      if (Math.hypot(px, py, pz) < 0.62) { hit = true; endD = t; }
    }
    hsEnd.copy(muzzle).addScaledVector(hsDir, endD);
    FX.tracer(muzzle, hsEnd, 0xffc070);
    if (hit) {
      FX.sparks(hsEnd, 6, { color: 0xff8a4a, spread: 3, size: 4, life: 0.3 });
      if (cb.onPlayerHit) cb.onPlayerHit(cfg.dmg, muzzle);
    } else {
      FX.sparks(hsEnd, 3, { color: 0xffd0a0, spread: 2, size: 3, life: 0.2 });
    }
    AbAudio.enemyShot();
  }

  function fireBullet(from, to) {
    var b = null;
    for (var i = 0; i < bullets.length; i++) if (!bullets[i].alive) { b = bullets[i]; break; }
    if (!b) {
      var m = new THREE.Mesh(
        new THREE.SphereGeometry(0.1, 6, 5),
        new THREE.MeshBasicMaterial({ color: 0xffb060 })
      );
      scene.add(m);
      b = { mesh: m, alive: false, v: new THREE.Vector3(), life: 0 };
      bullets.push(b);
    }
    b.mesh.position.copy(from);
    b.v.subVectors(to, from).normalize().multiplyScalar(30);
    b.life = 3;
    b.alive = true;
    b.mesh.visible = true;
    AbAudio.enemyShot();
  }

  function updateBullets(dt, playerPos) {
    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      if (!b.alive) continue;
      b.life -= dt;
      b.mesh.position.addScaledVector(b.v, dt);
      var p = b.mesh.position;
      if (p.distanceTo(playerPos) < 0.75) {
        b.alive = false; b.mesh.visible = false;
        if (cb.onPlayerHit) cb.onPlayerHit(9, p);
        FX.sparks(p, 6, { color: 0xff9a4a, spread: 3, size: 4, life: 0.3 });
        continue;
      }
      var hitEsc = false;
      for (var ei = 0; ei < escorts.length; ei++) {
        var sv = escorts[ei];
        if (!sv || sv.dead || sv.safe || !sv.rescued) continue;
        if (Math.hypot(p.x - sv.pos.x, p.z - sv.pos.z) < 0.65) {
          b.alive = false; b.mesh.visible = false;
          if (sv.damage) sv.damage(8, p);
          hitEsc = true;
          break;
        }
      }
      if (hitEsc) continue;
      var c = Level.worldToCell(p.x, p.z);
      if (Level.isSolid(c.cx, c.cy) || b.life <= 0) {
        b.alive = false; b.mesh.visible = false;
        FX.sparks(p, 5, { color: 0xffb070, spread: 3, size: 4, life: 0.25 });
      }
    }
  }

  /* ---------------- 每帧 ---------------- */
  var stepT = 0;
  var hazards = [];

  function updateHazards(dt, player) {
    for (var i = hazards.length - 1; i >= 0; i--) {
      var h = hazards[i];
      h.t += dt;
      if (!h.hit && h.t > 0.26) {
        h.hit = true;
        if (Math.hypot(player.pos.x - h.x, player.pos.z - h.z) < 26) {
          if (cb.onPlayerHit) cb.onPlayerHit(h.dmg, h.x, h.z);
        }
      }
      if (h.t > 0.8) hazards.splice(i, 1);
    }
  }

  function animateSoldier(e, dt, moving, dist) {
    var p = e.parts;
    if (!p) return;

    // 行走摆腿
    if (moving) e.walkT += dt * (e.cfg.speed * 2.6);
    var swing = moving ? Math.sin(e.walkT) * 0.62 : Math.sin(performance.now() * 0.0016 + e.phase) * 0.05;

    p.legL.root.rotation.x = swing;
    p.legR.root.rotation.x = -swing;
    p.legL.shin.rotation.x = -Math.max(0, -swing) * 0.75;
    p.legR.shin.rotation.x = -Math.max(0, swing) * 0.75;

    // 躯干起伏
    p.torso.position.y = 1.1 + Math.abs(Math.sin(e.walkT)) * (moving ? 0.035 : 0.01) + Math.sin(performance.now() * 0.002 + e.phase) * 0.008;

    // 持枪姿态：面朝玩家时枪口自然指向
    var aimPitch = 0;
    if (e.alerted) {
      aimPitch = Math.max(-0.5, Math.min(0.4, -Math.atan2(1.15 - 1.45, dist)));
    }
    p.torso.rotation.x += ((e.alerted ? 0.06 : 0) - p.torso.rotation.x) * Math.min(1, dt * 6);
    p.gun.rotation.x += ((aimPitch) - p.gun.rotation.x) * Math.min(1, dt * 8);
    p.head.rotation.x += ((aimPitch * 0.6) - p.head.rotation.x) * Math.min(1, dt * 8);

    // 手臂：后坐时抬起
    var recoil = e.attackT > 0 ? e.attackT * 1.2 : 0;
    p.armR.root.rotation.x = 0.15 + recoil * 0.4 - (moving ? swing * 0.08 : 0);
    p.armR.fore.rotation.x = 1.25 - recoil * 0.3;
    p.armL.root.rotation.x = 0.85 + recoil * 0.3;
    p.armL.root.rotation.y = -0.5;
    p.armL.fore.rotation.x = 0.9;

    // 枪口焰
    if (e.flashT > 0) {
      e.flashT -= dt;
      p.flash.material.opacity = Math.max(0, e.flashT * 14);
      p.flash.rotation.z += dt * 20;
    } else if (p.flash.material.opacity !== 0) {
      p.flash.material.opacity = 0;
    }
  }

  function buildEscFlow() {
    escNextArr = new Int32Array(EW * EH).fill(-1);
    if (!escorts.length) return;
    var dist = new Int32Array(EW * EH).fill(-1);
    var p = escorts[0].pos;
    var c = Level.worldToCell(p.x, p.z);
    var start = -1;
    for (var r = 0; r <= 3 && start < 0; r++) {
      for (var ox = -r; ox <= r && start < 0; ox++) {
        for (var oy = -r; oy <= r && start < 0; oy++) {
          var cx = c.cx + ox, cy = c.cy + oy;
          if (Level.isFloor(cx, cy)) start = cy * EW + cx;
        }
      }
    }
    if (start < 0) return;
    var queue = [start];
    dist[start] = 0;
    var head = 0;
    var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    while (head < queue.length) {
      var cur = queue[head++];
      var cx2 = cur % EW, cy2 = Math.floor(cur / EW);
      for (var i = 0; i < 4; i++) {
        var nx = cx2 + nb[i][0], ny = cy2 + nb[i][1];
        if (nx < 0 || ny < 0 || nx >= EW || ny >= EH) continue;
        if (!Level.isFloor(nx, ny)) continue;
        var id = ny * EW + nx;
        if (dist[id] !== -1) continue;
        dist[id] = dist[cur] + 1;
        escNextArr[id] = cur;
        queue.push(id);
      }
    }
  }

  function escNext(x, z) {
    if (!escNextArr) return null;
    var c = Level.worldToCell(x, z);
    if (c.cx < 0 || c.cy < 0 || c.cx >= EW || c.cy >= EH) return null;
    var id = c.cy * EW + c.cx;
    var nId = escNextArr[id];
    if (nId < 0 || nId === id) return null;
    return Level.cellCenter(nId % EW, Math.floor(nId / EW));
  }

  function setEscorts(arr) {
    escorts = arr || [];
    if (!escorts.length) escNextArr = null;
  }

  function update(dt, player, camera) {
    updateBullets(dt, player.pos);
    updateHazards(dt, player);
    stepT += dt;
    if (stepT > 0.32) {
      stepT = 0;
      Level.buildFlow(player.pos.x, player.pos.z);
    }
    if (escorts.length) {
      escFlowT -= dt;
      if (escFlowT <= 0 || !escNextArr) { escFlowT = 0.45; buildEscFlow(); }
    }

    for (var i = list.length - 1; i >= 0; i--) {
      var e = list[i];
      var g = e.group;

      if (e.dead) {
        e.deadT += dt;
        // 后仰倒地
        g.rotation.x = Math.max(-1.5, -e.deadT * 3.6);
        g.position.y = 0;
        if (e.deadT > 2.6) {
          scene.remove(g);
          g.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); });
          list.splice(i, 1);
        }
        continue;
      }

      e.spawnT += dt;
      if (e.hitFlash > 0) {
        e.hitFlash -= dt;
        for (var mi = 0; mi < e.mats.length; mi++) e.mats[mi].emissive.setRGB(0.5, 0.16, 0.08);
      } else if (e.mats.length && e.mats[0].emissive.r !== 0) {
        for (var mj = 0; mj < e.mats.length; mj++) e.mats[mj].emissive.setRGB(0, 0, 0);
      }

      // 剧情脚本 NPC（追击目标等）：位置与朝向由 Story 驱动，这里只做动作表现
      if (e.scripted) {
        animateSoldier(e, dt, !!e.moving, 0);
        continue;
      }

      var dx = player.pos.x - g.position.x;
      var dz = player.pos.z - g.position.z;
      var distP = Math.hypot(dx, dz);
      var tSv = null, tSvDist = 1e9;
      for (var si = 0; si < escorts.length; si++) {
        var s = escorts[si];
        if (!s || s.dead || s.safe || !s.rescued) continue;
        var ds = Math.hypot(s.pos.x - g.position.x, s.pos.z - g.position.z);
        if (ds < tSvDist) { tSvDist = ds; tSv = s; }
      }
      if (tSv && !(tSvDist < 24 && (tSvDist < distP + 4 || tSvDist < 9))) tSv = null;
      var aimPos = tSv ? tSv.pos : player.pos;

      dx = aimPos.x - g.position.x;
      dz = aimPos.z - g.position.z;
      var dist = Math.hypot(dx, dz);

      var hearR = sneakOn ? sneakHear : 24 * ((window.Weapons && Weapons.hearMul) ? Weapons.hearMul() : 1);
      if (!e.alerted && (dist < hearR || tSv)) {
        e.alerted = true;
        if (cb.onAlert) cb.onAlert(e);
      }

      var moving = false;
      if (e.alerted) {
        var speed = e.cfg.speed;
        if (e.goal) {
          // 进攻目标模式：沿路点推进到目标点（碉堡前沿），到位后停下并射击
          var wp = e.goal;
          if (e.path && e.pathI < e.path.length) wp = e.path[e.pathI];
          var gdx = wp.x - g.position.x, gdz = wp.z - g.position.z;
          var gd = Math.hypot(gdx, gdz);
          if (e.path && e.pathI < e.path.length && gd < 1.4) {
            e.pathI++;
            wp = e.pathI < e.path.length ? e.path[e.pathI] : e.goal;
            gdx = wp.x - g.position.x; gdz = wp.z - g.position.z;
            gd = Math.hypot(gdx, gdz);
          }
          if (gd > 0.8) {
            Level.move(g.position, gdx / gd * speed * dt, gdz / gd * speed * dt, 0.42);
            g.rotation.y = Math.atan2(gdx, gdz) + Math.PI;
            moving = true;
          } else {
            g.rotation.y = Math.atan2(dx, dz) + Math.PI;
          }
        } else if (dist > e.cfg.range * 0.85) {
          var tx = null, tz = null;
          if (dist < 6 || (tSv && dist < 10)) { tx = aimPos.x; tz = aimPos.z; }
          else {
            var n = tSv ? escNext(g.position.x, g.position.z) : Level.flowNext(g.position.x, g.position.z);
            tx = n ? n.x : aimPos.x;
            tz = n ? n.z : aimPos.z;
          }
          var ddx = tx - g.position.x, ddz = tz - g.position.z;
          var dl = Math.hypot(ddx, ddz) || 1;
          Level.move(g.position, ddx / dl * speed * dt, ddz / dl * speed * dt, 0.42);
          g.rotation.y = Math.atan2(ddx, ddz) + Math.PI;
          moving = true;
        } else {
          g.rotation.y = Math.atan2(dx, dz) + Math.PI;
        }

        e.cd -= dt;
        if (e.cd <= 0) {
          if (e.cfg.ranged) {
            var targetAim = aimPos.clone().setY(1.2);
            // 瞬时命中敌兵：只按实体墙判能否开火，子弹命中再由 hitscanShot 的格子遮挡判定（碉堡外墙能挡弹）
            var blocked = losBlocked(g.position.clone().setY(1.4), targetAim);
            if (dist < e.cfg.range && !blocked) {
              e.attackT = 0.24;
              e.flashT = 0.07;
              var muzzle = new THREE.Vector3(0, 1.34, -0.6);
              muzzle.applyMatrix4(g.matrixWorld);
              if (e.cfg.hitscan) hitscanShot(muzzle, targetAim, e.cfg, player);
              else fireBullet(muzzle, targetAim);
              // 点射：组内按枪械射速连射，打完一组再进入整段冷却
              e.burst++;
              var bn = e.cfg.burstN || SOLDIER_BURST;
              if (e.burst >= bn) { e.burst = 0; e.cd = e.cfg.cd; }
              else e.cd = e.cfg.shotT || SOLDIER_SHOT;
            }
          } else if (dist < e.cfg.range) {
            e.cd = e.cfg.cd;
            e.attackT = 0.24;
            e.flashT = dist < 4 ? 0.07 : 0;
            if (tSv) {
              if (tSv.damage) tSv.damage(Math.round(e.cfg.dmg * 0.75), g.position);
              FX.sparks(new THREE.Vector3(tSv.pos.x, 1.2, tSv.pos.z), 5, { color: 0xff3a2a, spread: 3, size: 4, life: 0.3 });
            } else {
              if (cb.onPlayerHit) cb.onPlayerHit(e.cfg.dmg, g.position);
              FX.sparks(new THREE.Vector3(player.pos.x, 1.2, player.pos.z), 5, { color: 0xff3a2a, spread: 3, size: 4, life: 0.3 });
            }
          }
        }
      }

      if (e.attackT > 0) e.attackT -= dt;

      // 让模型在场上跟随（位置已由 Level.move 更新）
      g.position.y = 0;
      e.x = g.position.x;
      e.z = g.position.z;
      g.updateMatrixWorld();
      animateSoldier(e, dt, moving, dist);
    }
  }

  function raycastList() {
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var e = list[i];
      if (e.dead) continue;
      e.group.traverse(function (o) {
        if (o.isMesh && o.userData.enemy) out.push(o);
      });
    }
    return out;
  }

  function count() {
    var n = 0;
    for (var i = 0; i < list.length; i++) if (!list[i].dead) n++;
    return n;
  }

  function clear() {
    list.forEach(function (e) {
      scene.remove(e.group);
      e.group.traverse(function (o) { if (o.isMesh) o.geometry.dispose(); });
    });
    list.length = 0;
    setEscorts(null);
    sneakOn = false;
    bullets.forEach(function (b) { b.alive = false; b.mesh.visible = false; });
    hazards.length = 0;
  }

  return {
    init: init, spawn: spawn, update: update, damage: damage, buildSoldier: buildSoldier,
    raycastList: raycastList, count: count, clear: clear, setEscorts: setEscorts,
    spawnScripted: spawnScripted, setSneak: setSneak,
    list: function () { return list; },
    on: function (k, fn) { cb[k] = fn; }
  };
})();
