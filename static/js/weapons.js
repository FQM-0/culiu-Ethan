/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  武器
   ============================================================ */
window.Weapons = (function () {
  'use strict';

  function CUR() {
    if (window.Pvp && Pvp.active()) return Pvp;
    return (window.Battle && Battle.active()) ? Battle : Enemies;
  }
  function enemyTargets() {
    if (window.Pvp && Pvp.active()) return Pvp.raycastList();
    return (window.Battle && Battle.active()) ? Battle.raycastList() : Enemies.raycastList();
  }

  var camera, scene;
  var models = [], current = 0;
  var primaryIdx = 0, secondaryIdx = -1, usingSecondary = false;
  var recoil = 0, recoilTarget = 0, kick = 0;
  var reloadT = 0, reloadDur = 0;
  var bobT = 0;
  var aiming = false;
  var visibleOverride = true;
  var lastShot = 0;
  var raycaster = new THREE.Raycaster();
  var sigs = [];              // 每把枪当前的改装外观签名

  /* ---------------- 枪械基础数值 ---------------- */
  var DEFS = [
    {
      id: 'rifle', name: 'MK4 突击步枪', auto: true, rpm: 620, dmg: 17,
      mag: 30, magSize: 30, reserve: 210, maxReserve: 300, spread: 0.008, adsSpread: 0.0025,
      reload: 1.55, recoil: 0.012, pellets: 1, falloff: 0.55, muzzleZ: -0.72, railY: 0.085
    },
    {
      id: 'shotgun', name: 'BR-12 战术霰弹', auto: false, rpm: 78, dmg: 11,
      mag: 6, magSize: 6, reserve: 36, maxReserve: 60, spread: 0.045, adsSpread: 0.03,
      reload: 2.1, recoil: 0.045, pellets: 9, falloff: 0.25, muzzleZ: -0.66, railY: 0.075
    },
    {
      id: 'sniper', name: 'AX-9 反器材步枪', auto: false, rpm: 50, dmg: 96,
      mag: 5, magSize: 5, reserve: 25, maxReserve: 40, spread: 0.05, adsSpread: 0.0004,
      reload: 2.4, recoil: 0.075, pellets: 1, falloff: 0.9, scope: true, muzzleZ: -1.32, railY: 0.115
    },
    {
      id: 'rail', name: 'RX-1 电磁轨道枪', auto: false, rpm: 55, dmg: 62,
      mag: 4, magSize: 4, reserve: 16, maxReserve: 24, spread: 0.004, adsSpread: 0.001,
      reload: 2.6, recoil: 0.055, pellets: 1, falloff: 1.0, pierce: 4, rail: true, muzzleZ: -1.2, railY: 0.1
    },
    {
      id: 'vk7', name: 'VK-7 冲锋枪', auto: true, rpm: 900, dmg: 11,
      mag: 35, magSize: 35, reserve: 245, maxReserve: 350, spread: 0.02, adsSpread: 0.012,
      reload: 1.35, recoil: 0.009, pellets: 1, falloff: 0.35, muzzleZ: -0.5, railY: 0.072
    },
    {
      id: 'dm40', name: 'DM-40 精确射手步枪', auto: false, rpm: 240, dmg: 32,
      mag: 20, magSize: 20, reserve: 140, maxReserve: 200, spread: 0.012, adsSpread: 0.0009,
      reload: 1.8, recoil: 0.024, pellets: 1, falloff: 0.8, muzzleZ: -1.0, railY: 0.09
    },
    {
      id: 'pk3', name: 'PK-3 轻机枪', auto: true, rpm: 520, dmg: 15,
      mag: 75, magSize: 75, reserve: 300, maxReserve: 450, spread: 0.03, adsSpread: 0.014,
      reload: 3.1, recoil: 0.018, pellets: 1, falloff: 0.45, muzzleZ: -0.86, railY: 0.105
    },
    {
      id: 'sr9', name: 'SR-9 消音冲锋枪', auto: true, rpm: 720, dmg: 12,
      mag: 30, magSize: 30, reserve: 210, maxReserve: 300, spread: 0.019, adsSpread: 0.010,
      reload: 1.5, recoil: 0.008, pellets: 1, falloff: 0.4, muzzleZ: -0.8, railY: 0.082,
      baseNoise: 0.4
    },
    {
      id: 'm14', name: 'M14 战斗步枪', auto: false, rpm: 300, dmg: 40,
      mag: 20, magSize: 20, reserve: 120, maxReserve: 180, spread: 0.013, adsSpread: 0.0012,
      reload: 2.0, recoil: 0.032, pellets: 1, falloff: 0.85, muzzleZ: -1.0, railY: 0.075
    },
    {
      id: 'ak74', name: 'AK-74N 突击步枪', auto: true, rpm: 650, dmg: 22,
      mag: 30, magSize: 30, reserve: 180, maxReserve: 240, spread: 0.02, adsSpread: 0.008,
      reload: 1.9, recoil: 0.021, pellets: 1, falloff: 0.7, muzzleZ: -0.9, railY: 0.08
    },
    {
      id: 'ump45', name: 'UMP45 冲锋枪', auto: true, rpm: 600, dmg: 19,
      mag: 25, magSize: 25, reserve: 150, maxReserve: 200, spread: 0.024, adsSpread: 0.012,
      reload: 1.7, recoil: 0.014, pellets: 1, falloff: 0.35, muzzleZ: -0.58, railY: 0.078
    },
    {
      id: 'ks7', name: 'KS-7 泵动霰弹枪', auto: false, rpm: 75, dmg: 12,
      mag: 7, magSize: 7, reserve: 42, maxReserve: 56, spread: 0.055, adsSpread: 0.04,
      reload: 2.6, recoil: 0.05, pellets: 10, falloff: 0.45, muzzleZ: -0.72, railY: 0.07
    },
    {
      id: 'm416', name: 'M416 模块化步枪', auto: true, rpm: 760, dmg: 18,
      mag: 30, magSize: 30, reserve: 210, maxReserve: 300, spread: 0.010, adsSpread: 0.0026,
      reload: 1.8, recoil: 0.014, pellets: 1, falloff: 0.62, muzzleZ: -0.69, railY: 0.09
    },
    {
      id: 'scar', name: 'SC-17 战斗步枪', auto: true, rpm: 580, dmg: 24,
      mag: 30, magSize: 30, reserve: 180, maxReserve: 270, spread: 0.012, adsSpread: 0.003,
      reload: 2.0, recoil: 0.02, pellets: 1, falloff: 0.78, muzzleZ: -0.79, railY: 0.095
    },
    {
      id: 'g36', name: 'G36C 突击步枪', auto: true, rpm: 700, dmg: 17,
      mag: 30, magSize: 30, reserve: 210, maxReserve: 300, spread: 0.011, adsSpread: 0.003,
      reload: 1.75, recoil: 0.013, pellets: 1, falloff: 0.6, muzzleZ: -0.60, railY: 0.092
    },
    {
      id: 'ak12', name: 'AK-12 突击步枪', auto: true, rpm: 660, dmg: 21,
      mag: 30, magSize: 30, reserve: 180, maxReserve: 270, spread: 0.012, adsSpread: 0.0034,
      reload: 1.85, recoil: 0.017, pellets: 1, falloff: 0.68, muzzleZ: -0.86, railY: 0.088
    },
    {
      id: 'ak47', name: 'AK-47 突击步枪', auto: true, rpm: 660, dmg: 38,
      mag: 30, magSize: 30, reserve: 240, maxReserve: 360, spread: 0.0085, adsSpread: 0.0022,
      reload: 1.85, recoil: 0.018, pellets: 1, falloff: 0.86, muzzleZ: -0.75, railY: 0.09,
      ironEye: 0.30
    },
    {
      id: 'bullpup', name: 'TX-21 无托步枪', auto: true, rpm: 680, dmg: 20,
      mag: 30, magSize: 30, reserve: 210, maxReserve: 300, spread: 0.0105, adsSpread: 0.0028,
      reload: 1.9, recoil: 0.016, pellets: 1, falloff: 0.65, muzzleZ: -0.625, railY: 0.095
    },
    {
      id: 'vector', name: 'VL-9 战术冲锋枪', auto: true, rpm: 1100, dmg: 10,
      mag: 33, magSize: 33, reserve: 231, maxReserve: 330, spread: 0.021, adsSpread: 0.012,
      reload: 1.45, recoil: 0.0075, pellets: 1, falloff: 0.32, muzzleZ: -0.56, railY: 0.08
    },
    {
      id: 'm249', name: 'M249 班用机枪', auto: true, rpm: 680, dmg: 13,
      mag: 100, magSize: 100, reserve: 300, maxReserve: 400, spread: 0.032, adsSpread: 0.015,
      reload: 3.8, recoil: 0.015, pellets: 1, falloff: 0.5, muzzleZ: -0.88, railY: 0.105
    },
    {
      id: 'aa12', name: 'AA-12 自动霰弹枪', auto: true, rpm: 300, dmg: 9,
      mag: 20, magSize: 20, reserve: 60, maxReserve: 80, spread: 0.048, adsSpread: 0.034,
      reload: 2.9, recoil: 0.036, pellets: 8, falloff: 0.22, muzzleZ: -0.64, railY: 0.086
    },
    {
      id: 'p9', name: 'P9 制式手枪', auto: false, rpm: 420, dmg: 26,
      mag: 15, magSize: 15, reserve: 90, maxReserve: 120, spread: 0.021, adsSpread: 0.011,
      reload: 1.3, recoil: 0.018, pellets: 1, falloff: 0.5, muzzleZ: -0.3, railY: 0.042,
      secondary: true
    },
    {
      id: 'd50', name: 'D-50 大口径手枪', auto: false, rpm: 240, dmg: 54,
      mag: 7, magSize: 7, reserve: 42, maxReserve: 63, spread: 0.026, adsSpread: 0.013,
      reload: 1.7, recoil: 0.05, pellets: 1, falloff: 0.6, muzzleZ: -0.33, railY: 0.052,
      secondary: true
    },
    {
      id: 'qs9', name: 'QS-9 微声手枪', auto: false, rpm: 400, dmg: 24,
      mag: 15, magSize: 15, reserve: 90, maxReserve: 135, spread: 0.018, adsSpread: 0.009,
      reload: 1.4, recoil: 0.02, pellets: 1, falloff: 0.45, muzzleZ: -0.42, railY: 0.045,
      baseNoise: 0.45, secondary: true
    },
    {
      id: 'r357', name: 'R-357 左轮手枪', auto: false, rpm: 160, dmg: 72,
      mag: 6, magSize: 6, reserve: 30, maxReserve: 48, spread: 0.024, adsSpread: 0.011,
      reload: 2.3, recoil: 0.062, pellets: 1, falloff: 0.65, muzzleZ: -0.34, railY: 0.08,
      secondary: true
    }
  ];

  // 每把枪的专属特性：n 名称 / d 说明 + 实际生效的机制字段
  //   adsBase 开镜移速倍率 / moveMul 移动速度倍率 / headMul 爆头倍率
  //   closeBonus 近距（< closeDist 米）伤害倍率 / farBonus 远距（> farDist 米）伤害倍率
  //   baseHear 听觉半径倍率（配合 baseNoise 静音）
  var TRAITS = {
    rifle:    { n: '战术均衡', d: '后坐力低，开镜移速 +10%', adsBase: 1.10 },
    shotgun:  { n: '近距爆发', d: '10m 内每颗弹丸伤害 ×1.35', closeBonus: 1.35, closeDist: 10 },
    sniper:   { n: '致命狙杀', d: '爆头伤害 ×3.4', headMul: 3.4 },
    rail:     { n: '轨道贯穿', d: '弹芯贯穿 4 名目标，爆头伤害 ×2.2', headMul: 2.2 },
    vk7:      { n: '贴脸压制', d: '14m 内伤害 ×1.25，移动速度 +5%', closeBonus: 1.25, closeDist: 14, moveMul: 1.05 },
    dm40:     { n: '远距精准', d: '16m 外伤害 ×1.25，爆头伤害 ×2.9', farBonus: 1.25, farDist: 16, headMul: 2.9 },
    pk3:      { n: '沉重枪身', d: '75 发弹箱持续压制，移动速度 −10%', moveMul: 0.90 },
    sr9:      { n: '内置消音', d: '开火音量 ×0.4，敌人听觉半径 ×0.6', baseHear: 0.6 },
    m14:      { n: '战斗步枪', d: '16m 外伤害 ×1.15，爆头伤害 ×3.0', farBonus: 1.15, farDist: 16, headMul: 3.0 },
    ak74:     { n: '木托承重', d: '开镜移速 +12%，腰射更稳', adsBase: 1.12 },
    ump45:    { n: '重型弹头', d: '爆头伤害 ×2.9，移动速度 +5%', headMul: 2.9, moveMul: 1.05 },
    ks7:      { n: '泵动处决', d: '8m 内每颗弹丸伤害 ×1.5', closeBonus: 1.5, closeDist: 8 },
    bullpup:  { n: '无托紧凑', d: '开镜移速 +12%，14m 内伤害 ×1.1', adsBase: 1.12, closeBonus: 1.1, closeDist: 14 },
    vector:   { n: '千发弹幕', d: '12m 内伤害 ×1.2，移动速度 +6%', closeBonus: 1.2, closeDist: 12, moveMul: 1.06 },
    m249:     { n: '百发弹袋', d: '100 发持续火力，移动速度 −12%', moveMul: 0.88 },
    aa12:     { n: '弹鼓倾泻', d: '8m 内每颗弹丸伤害 ×1.25，移动速度 −8%', closeBonus: 1.25, closeDist: 8, moveMul: 0.92 },
    p9:       { n: '轻便制式', d: '移动速度 +8%，开镜移速 +10%', moveMul: 1.08, adsBase: 1.10 },
    d50:      { n: '大口径重击', d: '爆头伤害 ×3.4，移动速度 −4%', headMul: 3.4, moveMul: 0.96 },
    qs9:      { n: '微声副武器', d: '开火音量 ×0.45，敌人听觉半径 ×0.55', baseHear: 0.55 },
    r357:     { n: '六发重击', d: '爆头伤害 ×3.6，移动速度 +5%', headMul: 3.6, moveMul: 1.05 },
    m416:     { n: '快速据枪', d: '开镜移速 +15%，16m 外伤害 ×1.1', adsBase: 1.15, farBonus: 1.1, farDist: 16 },
    scar:     { n: '重弹远程', d: '16m 外伤害 ×1.2，爆头伤害 ×2.8', farBonus: 1.2, farDist: 16, headMul: 2.8 },
    g36:      { n: '轻量机匣', d: '移动速度 +6%，开镜移速 +8%', moveMul: 1.06, adsBase: 1.08 },
    ak12:     { n: '全距适应', d: '10m 内与 16m 外伤害 ×1.1', closeBonus: 1.1, closeDist: 10, farBonus: 1.1, farDist: 16 },
    ak47:     { n: '赤色传奇', d: '爆头伤害 ×3.2，16m 外伤害 ×1.15，移动速度 +5%，开镜移速 +10%', headMul: 3.2, farBonus: 1.15, farDist: 16, moveMul: 1.05, adsBase: 1.10 }
  };

  // 记录基础值，改装在基础值上叠加
  DEFS.forEach(function (d) {
    var t = TRAITS[d.id] || {};
    d.trait = { n: t.n || '标准', d: t.d || '' };
    d.adsBase = t.adsBase || 1;
    d.moveMul = t.moveMul || 1;
    d.headMul = t.headMul || 2.6;
    d.closeBonus = t.closeBonus || 0;
    d.closeDist = t.closeDist || 12;
    d.farBonus = t.farBonus || 0;
    d.farDist = t.farDist || 16;
    if (t.baseHear) d.baseHear = t.baseHear;
    d._base = {
      dmg: d.dmg, spread: d.spread, adsSpread: d.adsSpread, recoil: d.recoil,
      adsSpeed: d.adsBase, hear: d.baseHear || 1, noise: d.baseNoise || 1
    };
    d.zoomBase = d.scope ? 2.5 : (d.secondary ? 1.25 : 1.37);
    d.zoom = 1; d.noise = d.baseNoise || 1; d.hear = d.baseHear || 1; d.adsSpeed = d.adsBase; d.laser = false;
    d.mods = { scope: null, aux: null, muzzle: null };
  });

  /* ---------------- 当前皮肤（第一人称手模配色随皮肤变化；枪械固定原版配色） ---------------- */
  var currentSkin = 'abyss';
  function activeSkin() {
    if (window.Armory && Armory.equippedSkin) {
      var id = Armory.equippedSkin();
      if (id) return id;
    }
    return currentSkin;
  }
  function skinPalette() {
    if (window.Armory && Armory.skinPalette) return Armory.skinPalette(activeSkin());
    return null;
  }

  /* ---------------- 枪械模型（手模风格，委托给 GunModels） ---------------- */
  function buildModel(def, mods) {
    mods = mods || {};
    if (!window.GunModels) return new THREE.Group();
    return GunModels.build(def, mods, skinPalette(), activeSkin());
  }

  function findDef(id) {
    for (var i = 0; i < DEFS.length; i++) if (DEFS[i].id === id) return DEFS[i];
    return null;
  }

  function disposeModel(g) {
    g.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
  }

  function modSig(d) {
    var gsk = (window.Armory && Armory.gunSkin) ? (Armory.gunSkin(d.id) || '-') : '-';
    return activeSkin() + '|' + (d.mods.scope || '-') + '|' + (d.mods.aux || '-') + '|' + (d.mods.muzzle || '-') + '|' + gsk;
  }

  function makeView(i) {
    // 第一人称视图模型 = 枪械（手模风格）+ 双手手模（按当前皮肤与握持锚点）
    var gun = buildModel(DEFS[i], DEFS[i].mods);
    var m = new THREE.Group();
    m.add(gun);
    if (window.HandModels) {
      var hands = HandModels.buildHands(activeSkin(), skinPalette(), GunModels.anchors(DEFS[i].id));
      gun.add(hands);
      hands.traverse(function (o) {
        if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; o.frustumCulled = false; }
      });
    }
    m.userData.flash = gun.userData.flash;
    m.userData.muzzle = gun.userData.muzzle;
    m.userData.laser = gun.userData.laser;
    m.userData.gun = gun;
    // 第一人称手持：整体继续缩小，机位往玩家方向收回并下移，枪管上抬并向内收，指向屏幕准心
    m.position.set(0.21, -0.16, -0.37);
    m.rotation.y = VM_YAW;
    m.rotation.x = VM_PITCH;
    m.rotation.z = VM_ROLL;
    m.scale.setScalar(VM_SCALE);
    m.visible = visibleOverride && i === current;
    camera.add(m);
    sigs[i] = modSig(DEFS[i]);
    return m;
  }

  function init(cam, sc) {
    camera = cam;
    scene = sc;
    if (window.Armory && Armory.equippedSkin) currentSkin = Armory.equippedSkin();
    for (var i = 0; i < DEFS.length; i++) models.push(makeView(i));
    buildLaser();
  }

  // 换皮肤：枪械涂装与手模配色同步重建
  function setSkin(id) {
    var next = id || 'abyss';
    if (next === currentSkin) return;
    currentSkin = next;
    refreshViews();
  }

  /* ---------------- 激光（纯瞄准，无伤害） ---------------- */
  var laserBeam = null, laserDot = null;
  function buildLaser() {
    var geo = new THREE.CylinderGeometry(0.0045, 0.0045, 1, 5, 1, true);
    geo.rotateX(Math.PI / 2);
    geo.translate(0, 0, 0.5);
    laserBeam = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
      color: 0xff3a24, transparent: true, opacity: 0.6,
      blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
    }));
    laserBeam.renderOrder = 20;
    laserBeam.frustumCulled = false;
    laserBeam.visible = false;
    scene.add(laserBeam);

    laserDot = new THREE.Mesh(
      new THREE.CircleGeometry(0.055, 14),
      new THREE.MeshBasicMaterial({
        color: 0xff5a3a, transparent: true, opacity: 0.9,
        blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false
      })
    );
    laserDot.renderOrder = 21;
    laserDot.visible = false;
    scene.add(laserDot);
  }

  var lasV = new THREE.Vector3(), lasDir = new THREE.Vector3(), lasEnd = new THREE.Vector3();
  function updateLaser() {
    if (!laserBeam || !camera) return;
    var d = def();
    var on = !!(d.laser && visibleOverride && !aiming);
    if (!on) {
      if (laserBeam.visible) laserBeam.visible = false;
      if (laserDot.visible) laserDot.visible = false;
      return;
    }
    models[current].userData.laser.getWorldPosition(lasV);
    lasDir.set(0, 0, -1).applyQuaternion(camera.quaternion);
    raycaster.set(camera.position, lasDir);
    raycaster.far = 80;
    var best = 0;
    var wallHits = raycaster.intersectObjects(Level.colliders(), false);
    if (wallHits.length) best = wallHits[0].distance;
    var tg = enemyTargets();
    var eHits = raycaster.intersectObjects(tg, false);
    if (eHits.length && (!best || eHits[0].distance < best)) best = eHits[0].distance;
    lasEnd.copy(camera.position).addScaledVector(lasDir, best || 60);
    var len = lasV.distanceTo(lasEnd);
    laserBeam.visible = true;
    laserBeam.position.copy(lasV);
    laserBeam.lookAt(lasEnd);
    laserBeam.scale.set(1, 1, Math.max(0.05, len));
    laserDot.visible = true;
    laserDot.position.copy(lasEnd);
    laserDot.lookAt(camera.position);
    laserDot.scale.setScalar(Math.max(0.4, Math.min(2.2, len * 0.06)));
  }

  /* ---------------- 改装叠加 ---------------- */
  function applyAllMods() {
    DEFS.forEach(function (d) {
      var e = (window.Armory && Armory.modEffects) ? Armory.modEffects(d.id) : null;
      d.dmg = d._base.dmg * (e ? e.dmgMul : 1);
      d.spread = d._base.spread * (e ? e.hipMul : 1);
      d.adsSpread = d._base.adsSpread * (e ? e.adsMul : 1);
      d.recoil = d._base.recoil * (e ? e.recoilMul : 1);
      d.zoom = e ? e.zoom : 1;
      d.noise = (e ? e.noise : 1) * (d.baseNoise || 1);
      d.hear = (e ? e.hear : 1) * (d.baseHear || 1);
      d.adsSpeed = (d.adsBase || 1) * (e ? e.adsSpeed : 1);
      d.laser = !!(e && e.laser);
      d.mods = e ? { scope: e.mods.scope, aux: e.mods.aux, muzzle: e.mods.muzzle }
                 : { scope: null, aux: null, muzzle: null };
    });
  }

  function refreshViews() {
    for (var i = 0; i < DEFS.length; i++) {
      if (sigs[i] !== modSig(DEFS[i])) {
        var old = models[i];
        if (old && old.parent) old.parent.remove(old);
        if (old) disposeModel(old);
        models[i] = makeView(i);
      }
    }
  }

  function setLoadout(l) {
    applyAllMods();
    refreshViews();
    primaryIdx = 0; secondaryIdx = -1;
    if (l) {
      var i;
      if (l.weaponId) {
        for (i = 0; i < DEFS.length; i++) if (DEFS[i].id === l.weaponId) primaryIdx = i;
      }
      if (l.secondaryId) {
        for (i = 0; i < DEFS.length; i++) if (DEFS[i].id === l.secondaryId) secondaryIdx = i;
      }
    }
    usingSecondary = false;
    current = primaryIdx;
    models.forEach(function (m, i) { m.visible = visibleOverride && i === current; });
    reloadT = 0;
    lastShot = 0;
  }

  // Q 键：主武器 / 副武器（手枪）互换
  function swapSlot() {
    if (secondaryIdx < 0) return false;
    if (!usingSecondary) primaryIdx = current;
    usingSecondary = !usingSecondary;
    current = usingSecondary ? secondaryIdx : primaryIdx;
    models.forEach(function (m, i) { m.visible = visibleOverride && i === current; });
    reloadT = 0;
    if (laserBeam) { laserBeam.visible = false; laserDot.visible = false; }
    return true;
  }

  /* ---------------- 状态 ---------------- */
  function reset() {
    DEFS.forEach(function (d) { d.mag = d.magSize; d.reserve = d.maxReserve; });
    recoil = 0; recoilTarget = 0; kick = 0; reloadT = 0; lastShot = 0;
    aiming = false;
    if (window.Armory && Armory.loadout) {
      setLoadout(Armory.loadout());
    } else {
      applyAllMods();
      refreshViews();
      current = 0;
      models.forEach(function (m, i) { m.visible = visibleOverride && i === current; });
    }
  }

  function def() { return DEFS[current]; }

  function switchTo(i) {
    if (i === current || i < 0 || i >= DEFS.length) return false;
    if (reloadT > 0) return false;
    models[current].visible = false;
    current = i;
    if (i === secondaryIdx) {
      usingSecondary = true;
    } else {
      usingSecondary = false;
      primaryIdx = i;
    }
    models[current].visible = visibleOverride;
    kick = 0.12;
    return true;
  }

  function startReload() {
    var d = def();
    if (reloadT > 0 || d.mag >= d.magSize || d.reserve <= 0) return false;
    reloadT = d.reloadDur || d.reload;
    reloadDur = reloadT;
    return true;
  }

  function canFire() {
    return reloadT <= 0 && DEFS[current].mag > 0;
  }

  function setVisible(v) {
    visibleOverride = v;
    models.forEach(function (m, i) { m.visible = v && i === current; });
    if (!v && laserBeam) { laserBeam.visible = false; laserDot.visible = false; }
  }
  function isVisible() { return visibleOverride; }

  // 伤害倍率：爆头 + 近距 / 远距特性加成
  function dmgMulAt(d, dist, head) {
    var m = head ? d.headMul : 1;
    if (d.closeBonus && dist < d.closeDist) m *= d.closeBonus;
    if (d.farBonus && dist > d.farDist) m *= d.farBonus;
    return m;
  }

  function fire(now, spreadMult) {
    var d = def();
    if (reloadT > 0) return null;
    if (d.mag <= 0) return { empty: true };
    // now 为毫秒时钟（performance.now），射速间隔按 60000 / rpm 换算成毫秒
    if (now - lastShot < 60000 / d.rpm) return null;
    lastShot = now;
    d.mag--;

    var spread = (aiming ? d.adsSpread : d.spread) * (spreadMult || 1);
    var muzzlePos = new THREE.Vector3();
    models[current].userData.muzzle.getWorldPosition(muzzlePos);

    var results = [];

    // 穿透型（轨道枪）
    if (d.pierce) {
      var rdir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      var rright = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      var rup = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      rdir.addScaledVector(rright, (Math.random() - 0.5) * (aiming ? d.adsSpread : d.spread) * 2);
      rdir.addScaledVector(rup, (Math.random() - 0.5) * (aiming ? d.adsSpread : d.spread) * 2);
      rdir.normalize();
      raycaster.set(camera.position, rdir);
      raycaster.far = 90;
      var rtargets = enemyTargets();
      if (window.Boss && Boss.isActive()) rtargets = rtargets.concat(Boss.raycastList());
      var eHits = raycaster.intersectObjects(rtargets, false);
      var wHits = raycaster.intersectObjects(Level.colliders(), false);
      var wallDist = wHits.length ? wHits[0].distance : 999;
      var endPoint = wHits.length ? wHits[0].point.clone() : camera.position.clone().addScaledVector(rdir, 70);
      var hitEnemies = [], pen = 0;
      for (var ei = 0; ei < eHits.length; ei++) {
        if (eHits[ei].distance > wallDist) break;
        var en = eHits[ei].object.userData.enemy;
        if (!en && eHits[ei].object.userData.boss) {
          var hd2 = !!eHits[ei].object.userData.head;
          Boss.damage(d.dmg * dmgMulAt(d, eHits[ei].distance, hd2), hd2);
          results.push({ hit: true, head: hd2, boss: true, point: eHits[ei].point });
          endPoint = eHits[ei].point.clone();
          if (++pen >= d.pierce) break;
          continue;
        }
        if (!en || hitEnemies.indexOf(en) >= 0) continue;
        hitEnemies.push(en);
        var hd = !!eHits[ei].object.userData.head;
        var ddmg = d.dmg * dmgMulAt(d, eHits[ei].distance, hd);
        var kk = CUR().damage(en, ddmg, eHits[ei].point, hd);
        FX.oil(eHits[ei].point, null);
        results.push({ hit: true, head: hd, killed: kk, point: eHits[ei].point });
        endPoint = eHits[ei].point.clone();
        if (++pen >= d.pierce) break;
      }
      if (wHits.length && wHits[0].object.userData.storyTarget && window.Story) {
        Story.hitTarget(wHits[0].object.userData.storyTarget, d.dmg, wHits[0].point);
        results.push({ hit: true, head: false, point: wHits[0].point });
      }
      if (wHits.length && pen === 0 && !wHits[0].object.userData.storyTarget) {
        FX.impact(wHits[0].point, wHits[0].face ? wHits[0].face.normal.clone().transformDirection(wHits[0].object.matrixWorld) : rdir.clone().negate());
      }
      FX.tracer(muzzlePos, endPoint, 0x9ff6ff);
      FX.sparks(endPoint, 6, { color: 0x9ff6ff, spread: 3, size: 6, life: 0.3 });
      AbAudio.shot('rail', d.noise);
      recoilTarget = d.recoil;
      kick = 0.9;
      models[current].userData.flash.material.opacity = 1;
      flaskOpacityReset();
      FX.muzzle(muzzlePos);
      if (d.mag <= 0) startReload();
      return { fired: true, results: results, mag: d.mag };
    }

    for (var p = 0; p < d.pellets; p++) {
      var dir = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      var right = new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion);
      var up = new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion);
      dir.addScaledVector(right, (Math.random() - 0.5) * spread * 2);
      dir.addScaledVector(up, (Math.random() - 0.5) * spread * 2);
      dir.normalize();

      raycaster.set(camera.position, dir);
      raycaster.far = 90;

      var targets = enemyTargets();
      if (window.Boss && Boss.isActive()) targets = targets.concat(Boss.raycastList());
      var hits = raycaster.intersectObjects(targets, false);
      var wallHits2 = raycaster.intersectObjects(Level.colliders(), false);
      var hitPoint = null, enemyHit = null, head = false;

      var bestE = hits.length ? hits[0] : null;
      var bestW = wallHits2.length ? wallHits2[0] : null;

      if (bestE && (!bestW || bestE.distance < bestW.distance)) {
        hitPoint = bestE.point;
        enemyHit = bestE.object.userData.enemy;
        head = !!bestE.object.userData.head;
      } else if (bestW) {
        hitPoint = bestW.point;
        if (bestW.object.userData.core) {
          results.push({ core: true, point: bestW.point });
          FX.sparks(bestW.point, 6, { color: 0xffb060, spread: 4, size: 5, life: 0.3 });
        } else if (bestW.object.userData.storyTarget && window.Story) {
          var killed2 = Story.hitTarget(bestW.object.userData.storyTarget, d.dmg, bestW.point);
          results.push({ hit: true, head: false, killed: killed2, point: bestW.point });
        } else {
          FX.impact(bestW.point, bestW.face ? bestW.face.normal.clone().transformDirection(bestW.object.matrixWorld) : dir.clone().negate());
        }
      } else {
        hitPoint = camera.position.clone().addScaledVector(dir, 70);
      }

      if (enemyHit) {
        var dist = bestE.distance;
        var falloff = Math.max(d.falloff, 1 - dist / 55);
        var dmg = d.dmg * falloff * dmgMulAt(d, dist, head);
        var killed = CUR().damage(enemyHit, dmg, hitPoint, head);
        FX.oil(hitPoint, null);
        results.push({ hit: true, head: head, killed: killed, point: hitPoint });
      } else if (bestE && bestE.object.userData.boss) {
        var bdmg = d.dmg * Math.max(d.falloff, 1 - bestE.distance / 55) * dmgMulAt(d, bestE.distance, head);
        Boss.damage(bdmg, head);
        FX.oil(hitPoint, null);
        results.push({ hit: true, head: head, boss: true, point: hitPoint });
      }

      FX.tracer(muzzlePos, hitPoint, d.id === 'shotgun' ? 0xffc080 : 0xfff2c0);
    }

    recoilTarget = d.recoil * (aiming ? 0.55 : 1);
    kick = Math.min(1, kick + (d.id === 'shotgun' ? 0.9 : 0.32));

    AbAudio.shot(d.id, d.noise);

    var flash = models[current].userData.flash;
    flash.material.opacity = 1;
    flaskOpacityReset();
    FX.muzzle(muzzlePos);

    if (d.mag <= 0) startReload();
    return { fired: true, results: results, mag: d.mag };
  }

  var flashTimer = 0;
  function flaskOpacityReset() { flashTimer = 0.05; }

  // 第一人称视图模型基准姿态：枪管略上抬（指向屏幕准心）+ 轻微侧倾
  var VM_PITCH = 0.171, VM_ROLL = -0.04, VM_YAW = 0.22;
  var VM_SCALE = 0.58;

  // 无瞄具开镜：把「后照门 → 准星」视线对齐摄像机正前方并落在屏幕中心（枪自带机瞄准直）
  function ironAimPose(d) {
    var sp = (window.GunModels && GunModels.sights) ? GunModels.sights(d.id) : null;
    if (!sp) return { x: 0.09, y: -0.11, z: -0.33, pitch: VM_PITCH };
    var yr = sp.r[0] * VM_SCALE, zr = sp.r[1] * VM_SCALE;
    var yf = sp.f[0] * VM_SCALE, zf = sp.f[1] * VM_SCALE;
    var fwd = Math.max(0.02, zr - zf);
    var pitch = -Math.atan2(yf - yr, fwd);
    var cp = Math.cos(pitch), spi = Math.sin(pitch);
    var ry = yr * cp - zr * spi;
    var rz = yr * spi + zr * cp;
    var D = d.ironEye || (d.secondary ? 0.33 : 0.18);      // 眼睛到后照门的眼距（后照门靠前的枪型可单独指定）
    return { x: 0, y: -ry, z: -D - rz, pitch: pitch };
  }

  // 反射式瞄具（红点 / 全息）：把镜体瞄点摆到画面正中，机位正对枪身顶部，枪身水平
  function reflexAimPose(d) {
    var id = (d.mods && d.mods.scope) || '';
    var mt = (window.BlenderMods && BlenderMods.meta('mod_' + id)) || null;
    var sy = mt && mt.sight ? mt.sight[0] : 0.05;
    var sz = mt && mt.sight ? mt.sight[1] : 0.0;
    var ys = (d.railY + sy) * VM_SCALE;
    var zs = (-0.12 + sz) * VM_SCALE;
    var D = d.secondary ? 0.16 : 0.13;      // 眼睛到瞄具的眼距（贴近瞄具，使镜体与镜窗在画面中更大）
    return { x: 0, y: -ys, z: -D - zs, pitch: 0 };
  }

  // 反射式瞄具镜窗投影：按枪模当前真实姿态（瞄准时）或持枪姿态实时投影镜片四角到屏幕像素，
  // 使镜内画面窗口跟随枪模的摆动 / 后坐 / 抬枪动作移动、缩放与转动
  var _rvV = new THREE.Vector3();
  function reflexView(cam) {
    var d = def();
    var m = models[current];
    var id = (d.mods && d.mods.scope) || '';
    if (!m || (id !== 'reddot' && id !== 'holo')) return null;
    var mt = (window.BlenderMods && BlenderMods.meta('mod_' + id)) || null;
    var win = mt && mt.win ? mt.win : [0.034, 0.028];
    var sy = mt && mt.sight ? mt.sight[0] : 0.05;
    var sz = mt && mt.sight ? mt.sight[1] : 0.0;
    var yc = d.railY + sy, zc = -0.12 + sz;
    m.updateMatrix();
    function proj(lx, ly) {
      var v = _rvV.set(lx, ly, zc).applyMatrix4(m.matrix).applyMatrix4(cam.projectionMatrix);
      return { x: v.x, y: v.y };
    }
    var c = proj(0, yc);
    var l = proj(-win[0] / 2, yc);
    var r = proj(win[0] / 2, yc);
    var t = proj(0, yc + win[1] / 2);
    var b = proj(0, yc - win[1] / 2);
    var W = window.innerWidth, H = window.innerHeight;
    var angle = Math.atan2(r.y - l.y, r.x - l.x);
    return {
      id: id,
      cx: (c.x * 0.5 + 0.5) * W,
      cy: (0.5 - c.y * 0.5) * H,
      w: Math.max(6, Math.abs(r.x - l.x) * 0.5 * W),
      h: Math.max(6, Math.abs(t.y - b.y) * 0.5 * H),
      angle: angle
    };
  }

  function update(dt, state) {
    var m = models[current];
    var d = def();

    // 换弹
    if (reloadT > 0) {
      reloadT -= dt;
      var k = 1 - reloadT / reloadDur;
      var dip = Math.sin(Math.min(1, k) * Math.PI);
      m.rotation.x = dip * 0.85;
      m.position.y = -0.16 - dip * 0.06;
      m.rotation.z = dip * 0.25;
      if (reloadT <= 0) {
        var need = d.magSize - d.mag;
        var take = Math.min(need, d.reserve);
        d.mag += take;
        d.reserve -= take;
        m.rotation.x = VM_PITCH; m.rotation.z = VM_ROLL; m.position.y = -0.16;
      }
    }
    // 后坐
    recoil += (recoilTarget - recoil) * Math.min(1, dt * 18);
    recoilTarget *= Math.max(0, 1 - dt * 7);
    kick *= Math.max(0, 1 - dt * 9);

    // 呼吸 & 行走摆动
    bobT += dt * (state.moving ? (state.sprint ? 11 : 7.5) : 1.6);
    var bobX = Math.sin(bobT) * (state.moving ? 0.014 : 0.004);
    var bobY = Math.abs(Math.cos(bobT)) * (state.moving ? 0.012 : 0.003);

    // 开镜摆位：红点 / 全息正对枪身顶部、机瞄对直自带照门；倍镜隐藏枪模故沿用原偏移
    var sighted = sightMode() !== 'none';
    var reflex = aiming && sightMode() === 'reddot';
    var iron = aiming && !sighted;
    var ip = reflex ? reflexAimPose(d) : (iron ? ironAimPose(d) : null);
    var hipX = d.secondary ? 0.17 : 0.21;
    var hipY = d.secondary ? -0.155 : -0.16;
    var hipZ = d.secondary ? -0.30 : -0.37;
    var aimX = aiming ? (ip ? ip.x : (sighted ? 0.15 : hipX)) : hipX;
    var aimY = aiming ? (ip ? ip.y : (sighted ? -0.165 : hipY)) : hipY;
    var aimZ = aiming ? (ip ? ip.z : (sighted ? -0.35 : hipZ)) : hipZ;
    var baseRotX = ip ? ip.pitch : VM_PITCH;
    var baseRotY = ip ? 0 : VM_YAW;
    var baseRotZ = ip ? 0 : VM_ROLL;
    var bobMul = aiming ? 0.25 : 1;

    m.position.x += ((aimX + bobX * bobMul) - m.position.x) * Math.min(1, dt * 14);
    m.position.y += ((aimY - bobY * bobMul) - m.position.y) * Math.min(1, dt * 14);
    m.position.z += ((aimZ + recoil * 2.2 + kick * 0.06) - m.position.z) * Math.min(1, dt * 16);
    m.rotation.x += ((baseRotX + recoil * 3.2 + kick * 0.08) - m.rotation.x) * Math.min(1, dt * 16);
    m.rotation.y += (baseRotY - m.rotation.y) * Math.min(1, dt * 14);
    m.rotation.z += (baseRotZ - m.rotation.z) * Math.min(1, dt * 14);

    // 枪口焰
    if (flashTimer > 0) {
      flashTimer -= dt;
      if (flashTimer <= 0) m.userData.flash.material.opacity = 0;
    }

    updateLaser();

    return recoil;
  }

  function setAim(v) { aiming = v; }
  function isAiming() { return aiming; }
  // 倍镜遮挡式开镜（隐藏枪模 + 全屏分划）；反射式瞄具即使放大倍率 ≥2× 仍走镜内画中画，不算遮挡式
  function isScoped() { var d = def(); return aiming && (!!d.scope || (d.zoom >= 2 && sightMode() !== 'reddot')); }
  // 瞄具类型：none 无 / reddot 反射式（红点、全息，不遮挡视野） / scope 倍镜分划
  function sightMode() {
    var d = def();
    var s = (d.mods && d.mods.scope) || null;
    if (s === 'reddot' || s === 'holo') return 'reddot';
    if (s) return 'scope';
    return d.scope ? 'scope' : 'none';
  }
  function isReloading() { return reloadT > 0; }
  function reloadProgress() { return reloadT > 0 ? 1 - reloadT / reloadDur : 1; }

  // 开镜 FOV：按基础倍率 × 改装倍率换算，收在 1.5°~54°（支持反射式瞄具 20× 镜内倍率）
  function adsFov() {
    var d = def();
    var f = 74 / (d.zoomBase * (d.zoom || 1));
    return Math.max(1.5, Math.min(54, f));
  }
  function noiseMul() { return def().noise || 1; }
  function hearMul() { return def().hear || 1; }
  function moveMul() { return def().moveMul || 1; }
  function equippedId() { return def().id; }

  function addAmmo() {
    var added = false;
    DEFS.forEach(function (d) {
      if (d.reserve < d.maxReserve) {
        d.reserve = Math.min(d.maxReserve, d.reserve + Math.ceil(d.maxReserve * 0.35));
        added = true;
      }
    });
    return added;
  }

  return {
    init: init, update: update, fire: fire, reset: reset,
    switchTo: switchTo, startReload: startReload, canFire: canFire,
    setAim: setAim, isAiming: isAiming, isScoped: isScoped, sightMode: sightMode,
    isReloading: isReloading, reloadProgress: reloadProgress,
    def: def, all: function () { return DEFS; }, index: function () { return current; }, setVisible: setVisible, isVisible: isVisible,
    setSkin: setSkin,
    refreshModels: refreshViews,
    addAmmo: addAmmo,
    setLoadout: setLoadout, applyAllMods: applyAllMods, swapSlot: swapSlot,
    usingSecondary: function () { return usingSecondary; },
    secondaryId: function () { return secondaryIdx >= 0 ? DEFS[secondaryIdx].id : null; },
    adsFov: adsFov, reflexView: reflexView, noiseMul: noiseMul, hearMul: hearMul, moveMul: moveMul, equippedId: equippedId,
    buildModelById: function (id, mods) {
      var d = findDef(id);
      if (!d) return new THREE.Group();
      return buildModel(d, mods || d.mods || {});
    },
    baseStats: function (id) {
      var d = findDef(id);
      if (!d) return null;
      return {
        dmg: d._base.dmg, spread: d._base.spread, adsSpread: d._base.adsSpread, recoil: d._base.recoil,
        rpm: d.rpm, magSize: d.magSize, falloff: d.falloff,
        pellets: d.pellets, scope: !!d.scope, zoomBase: d.zoomBase,
        adsSpeed: d._base.adsSpeed, moveMul: d.moveMul, headMul: d.headMul,
        trait: d.trait, noise: d._base.noise, hear: d._base.hear
      };
    }
  };
})();
