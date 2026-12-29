/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  枪械模型
   ------------------------------------------------------------
   15 把武器全部改为 Blender 建模（abyss/blender/build_guns.py）：
   枪身由 js/blenderguns.js 提供（BlenderGuns.create），
   12 种改装件（瞄具 5 / 辅助 3 / 枪口 4）由 js/blendermods.js 提供
   （abyss/blender/build_mods.py 建模，BlenderMods.create 挂载），
   本文件负责挂载改装件与枪口 / 枪口焰 / 激光节点，
   并导出第一人称左右手握持锚点供 HandModels 组装双手。
   ============================================================ */
window.GunModels = (function () {
  'use strict';

  // 枪械固定配色：恢复原版深渊协议枪械配色（不随皮肤变化）
  // 0x2b343b 机身 / 0x1c2429 暗部 / 0x121a1f 聚合物 / 0x3b474f 钢件 / 0x5ff0d8 青绿发光 / 0xff9a5a 暖橙指示
  var GUN_PALETTE = {
    armor: 0x2b343b, fabric: 0x121a1f, dark: 0x1c2429, steel: 0x3b474f,
    glow: 0x5ff0d8, glowSoft: 0xff9a5a, visor: 0x6cf0ff,
    white: 0xe4eef2, camoA: 0x4c3226, camoB: 0x14170f
  };

  /* ---------------- 第一人称握持锚点（枪械局部坐标） ---------------- */
  var ANCHORS = {
    rifle:   { r: { pos: [0.04, -0.13, 0.132] },  l: { pos: [-0.006, -0.066, -0.315] } },
    shotgun: { r: { pos: [0.04, -0.13, 0.12] },   l: { pos: [-0.006, -0.07, -0.40] } },
    sniper:  { r: { pos: [0.04, -0.13, 0.132] },  l: { pos: [-0.006, -0.07, -0.44] } },
    rail:    { r: { pos: [0.04, -0.135, 0.13] },  l: { pos: [-0.006, -0.075, -0.36] } },
    vk7:     { r: { pos: [0.04, -0.13, 0.10] },   l: { pos: [-0.006, -0.075, -0.25] } },
    dm40:    { r: { pos: [0.04, -0.13, 0.13] },   l: { pos: [-0.006, -0.07, -0.42] } },
    pk3:     { r: { pos: [0.04, -0.13, 0.115] },  l: { pos: [-0.006, -0.075, -0.36] } },
    sr9:     { r: { pos: [0.04, -0.13, 0.11] },   l: { pos: [-0.006, -0.07, -0.36] } },
    m14:     { r: { pos: [0.04, -0.13, 0.13] },   l: { pos: [-0.006, -0.07, -0.42] } },
    ak74:    { r: { pos: [0.04, -0.13, 0.115] },  l: { pos: [-0.006, -0.07, -0.40] } },
    ump45:   { r: { pos: [0.04, -0.13, 0.11] },   l: { pos: [-0.006, -0.075, -0.24] } },
    ks7:     { r: { pos: [0.04, -0.13, 0.115] },  l: { pos: [-0.006, -0.07, -0.48] } },
    m416:    { r: { pos: [0.04, -0.13, 0.135] },  l: { pos: [-0.006, -0.068, -0.34] } },
    scar:    { r: { pos: [0.04, -0.13, 0.14] },   l: { pos: [-0.006, -0.07, -0.35] } },
    g36:     { r: { pos: [0.04, -0.13, 0.12] },   l: { pos: [-0.006, -0.068, -0.31] } },
    ak12:    { r: { pos: [0.04, -0.13, 0.13] },   l: { pos: [-0.006, -0.068, -0.33] } },
    ak47:    { r: { pos: [0.04, -0.13, 0.128] },  l: { pos: [-0.006, -0.064, -0.26] } },
    bullpup: { r: { pos: [0.04, -0.13, 0.042] },  l: { pos: [-0.006, -0.068, -0.315] } },
    vector:  { r: { pos: [0.04, -0.13, 0.105] },  l: { pos: [-0.006, -0.07, -0.26] } },
    m249:    { r: { pos: [0.04, -0.13, 0.12] },   l: { pos: [-0.006, -0.075, -0.36] } },
    aa12:    { r: { pos: [0.04, -0.13, 0.11] },   l: { pos: [-0.006, -0.07, -0.33] } },
    p9:      { r: { pos: [0.04, -0.12, 0.06], scale: 0.7 },  l: { pos: [-0.02, -0.13, 0.02], scale: 0.7 } },
    d50:     { r: { pos: [0.04, -0.125, 0.06], scale: 0.7 }, l: { pos: [-0.02, -0.135, 0.02], scale: 0.7 } },
    qs9:     { r: { pos: [0.04, -0.12, 0.055], scale: 0.7 }, l: { pos: [-0.02, -0.13, 0.015], scale: 0.7 } },
    r357:    { r: { pos: [0.04, -0.12, 0.065], scale: 0.7 }, l: { pos: [-0.02, -0.13, 0.02], scale: 0.7 } }
  };

  /* ---------------- 材质 / 几何工具（改装件用） ---------------- */
  // 枪械材质沿用原版直接给色的做法（不做 sRGB→线性转换），保持原版枪械观感
  function std(color, rough, metal) {
    return new THREE.MeshStandardMaterial({ color: color, roughness: rough, metalness: metal, flatShading: true });
  }
  function bas(color) { return new THREE.MeshBasicMaterial({ color: color }); }

  function mkMats() {
    var p = GUN_PALETTE;
    return {
      armor: std(p.armor, 0.52, 0.7),
      fabric: std(p.fabric, 0.86, 0.2),
      dark: std(p.dark, 0.62, 0.6),
      steel: std(p.steel, 0.34, 0.88),
      glow: bas(p.glow),
      glowSoft: bas(p.glowSoft),
      visor: bas(p.visor),
      white: std(p.white, 0.86, 0.06),
      camoA: std(p.camoA, 0.9, 0.05),
      camoB: std(p.camoB, 0.88, 0.08),
      hole: std(0x0a1013, 0.92, 0.08)
    };
  }

  /* ---------------- 改装件 + 枪口节点 ---------------- */
  // 配件模型来自 Blender（js/blendermods.js），按槽位约定挂载：
  //   瞄具：导轨上表面 (0, railY, -0.12)；辅助：从下向上探测枪身底面贴合（z = muzzleZ+0.17）；
  //   枪口：枪口轴线 (0, 0.03, muzzleZ)，模型向前延伸 len。
  var auxRay = new THREE.Raycaster();
  var auxUp = new THREE.Vector3(0, 1, 0);
  var auxOrigin = new THREE.Vector3();
  function underY(g, def) {
    var z = def.muzzleZ + 0.17;
    auxOrigin.set(0.001, -2, z);
    auxRay.set(auxOrigin, auxUp);
    auxRay.far = 4;
    var hits = auxRay.intersectObjects(g.children, true);
    return hits.length ? hits[0].point.y : null;
  }

  function attachMods(g, M, def, mods) {
    var BM = window.BlenderMods;
    var mz = def.muzzleZ;

    function mount(name, x, y, z) {
      if (!BM || !BM.has(name)) return null;
      var o = BM.create(name);
      o.position.set(x, y, z);
      g.add(o);
      return o;
    }

    if (mods.scope && !def.scope) {
      mount('mod_' + mods.scope, 0, def.railY, -0.12);
    }

    var laserObj = null;
    if (mods.aux) {
      var bottom = underY(g, def);
      var auxY = bottom === null ? -0.02 : bottom - 0.010;
      mount('mod_' + mods.aux, 0, auxY, mz + 0.17);
      if (mods.aux === 'laser') {
        var lm = (BM && BM.meta('mod_laser')) || {};
        var lo = lm.laser || [0, 0, -0.07];
        laserObj = new THREE.Object3D();
        laserObj.position.set(lo[0], auxY + lo[1], mz + 0.17 + lo[2]);
        g.add(laserObj);
      }
    }

    var muzzleZ = mz;
    if (mods.muzzle) {
      mount('mod_' + mods.muzzle, 0, 0.03, mz);
      var mm = BM && BM.meta('mod_' + mods.muzzle);
      if (mm && mm.len) muzzleZ = mz - mm.len;
    }

    var flash = new THREE.Mesh(
      new THREE.PlaneGeometry(0.17, 0.17),
      new THREE.MeshBasicMaterial({ color: 0xffd9a0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    flash.position.set(0, 0.03, muzzleZ + 0.02);
    g.add(flash);
    g.userData.flash = flash;

    var muzzle = new THREE.Object3D();
    muzzle.position.set(0, 0.03, muzzleZ);
    g.add(muzzle);
    g.userData.muzzle = muzzle;
    g.userData.laser = laserObj || muzzle;
  }

  /* ---------------- 枪械涂装（AK-47 三款专属皮肤） ---------------- */
  // 原始顶点色（与 build_guns.py PAL_OVR['gun_ak47'] 一致）→ 按材质键映射到皮肤目标色
  var GUN_SKIN_SRC = {
    armor: 0x2c2824, steel: 0x40464c, dark: 0x1a1a1c,
    camoA: 0x8b5a2b, camoB: 0x5e3518, fabric: 0x2a2018,
    glow: 0xff5a4a, glowSoft: 0xffb060
  };
  function hex3(h) {
    return [
      +((h >> 16 & 255) / 255).toFixed(3),
      +((h >> 8 & 255) / 255).toFixed(3),
      +((h & 255) / 255).toFixed(3)
    ];
  }
  function applyGunSkin(body, id) {
    if (!window.Armory || !Armory.gunSkinColors) return;
    var target = Armory.gunSkinColors(id);
    if (!target) return;
    var map = {};
    Object.keys(GUN_SKIN_SRC).forEach(function (k) {
      if (target[k] === undefined) return;
      map[hex3(GUN_SKIN_SRC[k]).join(',')] = hex3(target[k]);
    });
    body.traverse(function (o) {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes || !o.geometry.attributes.color) return;
      var geo = o.geometry.clone();
      var col = geo.attributes.color;
      for (var i = 0; i < col.count; i++) {
        var key = col.getX(i).toFixed(3) + ',' + col.getY(i).toFixed(3) + ',' + col.getZ(i).toFixed(3);
        var to = map[key];
        if (to) col.setXYZ(i, to[0], to[1], to[2]);
      }
      col.needsUpdate = true;
      o.geometry = geo;
    });
  }

  /* ---------------- 组装 ---------------- */
  // 枪身来自 Blender 模型（js/blenderguns.js），本函数负责挂载改装件与枪口节点
  function build(def, mods, palette, skinId) {
    mods = mods || {};
    var M = mkMats();
    var g = new THREE.Group();
    if (window.BlenderGuns && BlenderGuns.has('gun_' + def.id)) {
      var body = BlenderGuns.create('gun_' + def.id);
      applyGunSkin(body, def.id);
      g.add(body);
    }
    attachMods(g, M, def, mods);
    g.traverse(function (o) {
      if (o.isMesh) { o.castShadow = false; o.renderOrder = 10; o.frustumCulled = false; }
    });
    return g;
  }

  function anchors(id) { return ANCHORS[id] || ANCHORS.rifle; }
  // 自带机瞄坐标（后照门中心 / 准星顶端，模型局部 [y, z]），供无瞄具开镜时准直
  function sights(id) {
    if (window.BlenderGuns && BlenderGuns.sights) return BlenderGuns.sights('gun_' + id);
    return null;
  }

  return {
    PALETTE: GUN_PALETTE,
    ANCHORS: ANCHORS,
    anchors: anchors,
    sights: sights,
    build: build
  };
})();
