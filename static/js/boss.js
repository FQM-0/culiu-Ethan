/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  Boss：守望者
   ============================================================ */
window.Boss = (function () {
  'use strict';

  var scene, group, head, core, visor;
  var active = false, dead = false;
  var hp = 2400, hpMax = 2400;
  var mode = 'idle', t = 0, cd = 2, timer = 0;
  var bodyMats = [], headMat = null;
  var raycaster = new THREE.Raycaster();
  var bullets = [];
  var cb = { onPlayerHit: null, onDead: null };
  var chargeDir = new THREE.Vector3();
  var hitCd = 0;
  var hitFlash = 0;
  var spawnT = 0;

  function box(w, h, d, mat, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    return m;
  }

  function build(sc) {
    scene = sc;
    group = new THREE.Group();

    var armor = new THREE.MeshStandardMaterial({
      color: 0x141a20, roughness: 0.66, metalness: 0.3, flatShading: true
    });
    var dark = new THREE.MeshStandardMaterial({
      color: 0x080b0e, roughness: 0.75, metalness: 0.25, flatShading: true
    });
    var glowMat = new THREE.MeshBasicMaterial({ color: 0xff3a1a });
    bodyMats = [armor, dark];

    // 腿
    [-1, 1].forEach(function (s) {
      group.add(box(1.1, 2.2, 1.2, dark, s * 1.25, 1.1, 0));
      group.add(box(1.5, 1.0, 1.6, armor, s * 1.25, 0.4, 0.15));
      group.add(box(0.16, 1.6, 0.16, glowMat, s * 1.85, 1.2, 0.5));
    });

    // 髋 + 躯干
    group.add(box(2.6, 0.9, 1.5, armor, 0, 2.55, 0));
    group.add(box(3.0, 2.0, 1.8, armor, 0, 4.0, 0));
    group.add(box(2.2, 1.2, 0.4, dark, 0, 4.1, -0.95));
    group.add(box(1.3, 0.9, 0.3, glowMat, 0, 4.0, -1.12));

    // 肩 + 炮
    [-1, 1].forEach(function (s) {
      group.add(box(1.5, 1.3, 1.6, armor, s * 2.2, 4.7, 0));
      var barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 1.8, 10), dark);
      barrel.rotation.x = Math.PI / 2;
      barrel.position.set(s * 2.2, 4.9, -1.3);
      group.add(barrel);
      var tip = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.07, 6, 14), glowMat);
      tip.position.set(s * 2.2, 4.9, -2.15);
      group.add(tip);
      var arm = box(0.5, 1.9, 0.6, dark, s * 2.25, 3.4, 0.1);
      group.add(arm);
      var fist = box(0.7, 0.7, 0.8, armor, s * 2.25, 2.35, 0.1);
      group.add(fist);
    });

    // 头
    head = new THREE.Group();
    head.position.set(0, 5.6, 0);
    head.add(box(1.0, 0.8, 1.1, armor, 0, 0, 0));
    visor = box(0.85, 0.16, 0.1, glowMat, 0, 0.05, -0.58);
    head.add(visor);
    head.add(box(0.22, 0.9, 0.22, dark, 0, 0.75, 0.15));
    group.add(head);

    // 胸口核
    core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.55, 1),
      new THREE.MeshBasicMaterial({ color: 0xff5a2a })
    );
    core.position.set(0, 4.15, -1.2);
    group.add(core);

    var light = new THREE.PointLight(0xff5a2a, 3, 16, 2);
    light.position.set(0, 4.2, -1.4);
    group.add(light);

    group.visible = false;
    scene.add(group);

    group.traverse(function (o) {
      if (o.isMesh) {
        o.userData.boss = true;
        if (o === visor || o === head.children[0]) o.userData.head = true;
      }
    });
    head.children[0].userData.head = true;
    head.children[0].userData.boss = true;
  }

  function spawn(pos) {
    group.position.copy(pos);
    group.visible = true;
    active = true;
    dead = false;
    hp = hpMax;
    mode = 'idle';
    t = 0; timer = 0; cd = 2.2; spawnT = 0;
    AbAudio.boss ? AbAudio.boss() : null;
  }

  function isActive() { return active && !dead; }

  function damage(amount, isHead) {
    if (!isActive()) return false;
    hp -= amount * (isHead ? 1.8 : 1);
    hitFlash = 0.1;
    if (hp <= 0) {
      hp = 0;
      die();
      return true;
    }
    return false;
  }

  function die() {
    dead = true;
    active = false;
    FX.sparks(group.position.clone().setY(3), 70, { color: 0xff8a3a, spread: 12, size: 14, life: 1.4 });
    FX.sparks(group.position.clone().setY(2), 40, { color: 0xffd9a0, spread: 9, size: 10, life: 0.9 });
    group.visible = false;
    if (cb.onDead) cb.onDead();
  }

  function shoot(n, spread) {
    var from = group.position.clone().setY(4.9);
    from.x += 0;
    var to = playerRef.clone().setY(1.3);
    for (var i = 0; i < n; i++) {
      var b = null;
      for (var k = 0; k < bullets.length; k++) if (!bullets[k].alive) { b = bullets[k]; break; }
      if (!b) {
        var m = new THREE.Mesh(
          new THREE.SphereGeometry(0.18, 8, 6),
          new THREE.MeshBasicMaterial({ color: 0xff7a3a })
        );
        scene.add(m);
        b = { mesh: m, alive: false, v: new THREE.Vector3(), life: 0 };
        bullets.push(b);
      }
      b.mesh.position.copy(from);
      var dir = new THREE.Vector3().subVectors(to, from).normalize();
      var a = (i - (n - 1) / 2) * spread;
      var cos = Math.cos(a), sin = Math.sin(a);
      var vx = dir.x * cos - dir.z * sin;
      var vz = dir.x * sin + dir.z * cos;
      b.v.set(vx, dir.y, vz).normalize().multiplyScalar(24);
      b.life = 3;
      b.alive = true;
      b.mesh.visible = true;
    }
    AbAudio.enemyShot();
  }

  var playerRef = new THREE.Vector3();

  function updateBullets(dt) {
    for (var i = 0; i < bullets.length; i++) {
      var b = bullets[i];
      if (!b.alive) continue;
      b.life -= dt;
      b.mesh.position.addScaledVector(b.v, dt);
      var p = b.mesh.position;
      if (p.distanceTo(playerRef.clone().setY(1.2)) < 0.85) {
        b.alive = false; b.mesh.visible = false;
        if (cb.onPlayerHit) cb.onPlayerHit(13, p);
        FX.sparks(p, 8, { color: 0xff8a4a, spread: 3, size: 5, life: 0.3 });
        continue;
      }
      var c = Level.worldToCell(p.x, p.z);
      if (Level.isSolid(c.cx, c.cy) || b.life <= 0) {
        b.alive = false; b.mesh.visible = false;
        FX.sparks(p, 5, { color: 0xffb070, spread: 3, size: 4, life: 0.25 });
      }
    }
  }

  function pickAction() {
    var pool = ['slam', 'barrage', 'charge'];
    return pool[Math.floor(Math.random() * pool.length)];
  }

  function update(dt, player) {
    if (!active) {
      updateBullets(dt);
      return;
    }
    playerRef.copy(player);
    if (hitFlash > 0) {
      hitFlash -= dt;
      bodyMats.forEach(function (m) { m.emissive.setRGB(1, 0.4, 0.3); m.emissiveIntensity = 0.6; });
    } else {
      bodyMats.forEach(function (m) { m.emissive.setRGB(0, 0, 0); m.emissiveIntensity = 0; });
    }

    var dx = player.x - group.position.x;
    var dz = player.z - group.position.z;
    var dist = Math.hypot(dx, dz);
    var wantYaw = Math.atan2(dx, dz);
    var diff = ((wantYaw - group.rotation.y + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    group.rotation.y += diff * Math.min(1, dt * 2.2);

    core.rotation.y += dt * 1.4;
    visor.material.color.setRGB(1, mode === 'tele' ? 0.75 : 0.22, mode === 'tele' ? 0.5 : 0.1);

    t += dt;
    if (mode === 'idle') {
      // 缓慢逼近
      if (dist > 4.5) {
        var n = Level.flowNext(group.position.x, group.position.z);
        var tx = n ? n.x : player.x;
        var tz = n ? n.z : player.z;
        var ddx = tx - group.position.x, ddz = tz - group.position.z;
        var dl = Math.hypot(ddx, ddz) || 1;
        Level.move(group.position, ddx / dl * 2.3 * dt, ddz / dl * 2.3 * dt, 1.4);
      }
      if (t > cd) {
        action = pickAction();
        mode = 'tele';
        t = 0;
        timer = 0;
        AbAudio.alert();
      }
    } else if (mode === 'tele') {
      timer += dt;
      var tele = action === 'charge' ? 0.75 : action === 'slam' ? 0.95 : 0.6;
      group.position.y = Math.sin(timer * 22) * 0.04;
      if (timer >= tele) {
        mode = 'attack';
        t = 0;
        timer = 0;
        execute(action, dist, dx, dz);
      }
    } else if (mode === 'attack') {
      timer += dt;
      if (action === 'charge') {
        // 冲锋位移
        if (timer < 0.55) {
          Level.move(group.position, chargeDir.x * 22 * dt, chargeDir.z * 22 * dt, 1.3);
          if (Math.random() < 0.5) {
            FX.sparks(group.position.clone().setY(0.4), 3, { color: 0xffa060, spread: 2, size: 5, life: 0.3 });
          }
        }
        if (dist < 3.4 && hitCd <= 0) {
          hitCd = 1.2;
          if (cb.onPlayerHit) cb.onPlayerHit(32, group.position);
        }
        if (timer > 0.75) endAttack();
      } else if (action === 'slam') {
        if (timer > 0.18 && !slamDone) {
          slamDone = true;
          FX.ring(group.position.x, 0.2, group.position.z, 2, 16, 0.6, 0xff6a2a);
          FX.sparks(group.position.clone().setY(0.5), 40, { color: 0xffb070, spread: 10, size: 9, life: 0.8 });
          if (dist < 9) {
            if (cb.onPlayerHit) cb.onPlayerHit(28, group.position);
          }
          AbAudio.explode ? AbAudio.explode() : AbAudio.shotgun();
        }
        if (timer > 0.8) endAttack();
      } else {
        if (timer > 0.12) {
          shoot(5, 0.16);
          endAttack();
        }
      }
    } else if (mode === 'recover') {
      timer += dt;
      if (timer > 0.55) {
        mode = 'idle';
        t = 0;
        cd = hp / hpMax < 0.5 ? 1.5 + Math.random() * 0.7 : 2.4 + Math.random() * 0.9;
      }
    }

    if (hitCd > 0) hitCd -= dt;
    updateBullets(dt);
    spawnT += dt;
  }

  var action = 'slam';
  var slamDone = false;

  function execute(act, dist, dx, dz) {
    if (act === 'charge') {
      chargeDir.set(dx, 0, dz).normalize();
      slamDone = false;
    } else if (act === 'slam') {
      slamDone = false;
    } else {
      // barrage 立即在 attack 里处理
    }
  }

  function endAttack() {
    mode = 'recover';
    timer = 0;
    group.position.y = 0;
  }

  function reset() {
    active = false;
    dead = false;
    group.visible = false;
    hp = hpMax;
    mode = 'idle';
    bullets.forEach(function (b) { b.alive = false; b.mesh.visible = false; });
  }

  function raycastList() {
    var out = [];
    group.traverse(function (o) { if (o.isMesh) out.push(o); });
    return out;
  }

  return {
    build: build, spawn: spawn, update: update, reset: reset,
    damage: damage, isActive: isActive, isDead: function () { return dead; },
    hpRatio: function () { return hp / hpMax; },
    raycastList: raycastList,
    group: function () { return group; },
    on: function (k, fn) { cb[k] = fn; }
  };
})();
