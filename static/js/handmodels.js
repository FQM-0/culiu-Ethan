/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  第一人称持枪手模
   ------------------------------------------------------------
   由 hands 项目（第一人称手模陈列室）移植：
   低多边形程序化手部 / 五指多节 / 前臂袖筒 + 5 种皮肤细节风格；
   颜色取自深渊协议当前皮肤色卡（Armory.skinPalette）。
   仅用于第一人称视图模型，按枪械握持锚点摆放左右手。
   ============================================================ */
window.HandModels = (function () {
  'use strict';

  // 与 hands 陈列页放大后的比例保持一致（原 0.62 → 0.86）
  var ARM_SCALE = 0.86;

  // 8 套皮肤 → 8 种手模细节风格（一套皮肤一套独立造型）
  var STYLE = {
    abyss: 0, polar: 1, dune: 2, neon: 3,
    jager: 4, obsidian: 5, crimson: 6, ratnik: 7
  };

  var FALLBACK = {
    armor: 0x1b2733, armor2: 0x273441, fabric: 0x141c25, fabric2: 0x0d141b,
    dark: 0x070b10, steel: 0x2f3b46, strap: 0x1d2a33,
    camoA: 0x21313b, camoB: 0x16222b, camoC: 0x2b3e4c,
    glow: 0x5ff0d8, glowSoft: 0x2fb9a6, visor: 0x5ff0d8, white: 0xe4eef2
  };

  // 颜色按 sRGB 输入并转到线性空间，避免在 sRGB 输出下整体发灰发亮
  function lin(color) { return new THREE.Color(color).convertSRGBToLinear(); }
  function std(color, rough, metal) {
    return new THREE.MeshStandardMaterial({ color: lin(color), roughness: rough, metalness: metal, flatShading: true, side: THREE.DoubleSide });
  }
  function bas(color) {
    return new THREE.MeshBasicMaterial({ color: lin(color), side: THREE.DoubleSide });
  }
  function B(parent, w, h, d, mat, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  function C(parent, rt, rb, h, seg, mat, x, y, z) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 8), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }
  // 圆环（默认垂直于 Z 轴，适合套在腕部）
  function T(parent, r, tube, mat, x, y, z) {
    var m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 8, 18), mat);
    m.position.set(x, y, z);
    parent.add(m);
    return m;
  }

  /* ---------------- 手指 / 拇指 ---------------- */
  function buildFingers(g, M, k, grip) {
    // 持枪握姿：四指大幅屈曲成握拳状
    var defs = [
      { x: -0.108, w: 0.064, t: 0.060, len: [0.112, 0.084, 0.064], curl: [0.10, 0.24, 0.14], spread: -0.09 },
      { x: -0.036, w: 0.068, t: 0.062, len: [0.122, 0.092, 0.066], curl: [0.14, 0.30, 0.18], spread: -0.02 },
      { x: 0.036,  w: 0.062, t: 0.060, len: [0.112, 0.084, 0.062], curl: [0.22, 0.38, 0.22], spread: 0.07 },
      { x: 0.106,  w: 0.054, t: 0.056, len: [0.092, 0.068, 0.054], curl: [0.32, 0.46, 0.26], spread: 0.15 }
    ];
    if (grip) {
      var gc = [[0.95, 1.02, 0.46], [1.00, 1.06, 0.48], [1.02, 1.08, 0.48], [0.98, 1.04, 0.46]];
      var gs = [-0.03, -0.01, 0.02, 0.05];
      defs.forEach(function (d, i) { d.curl = gc[i]; d.spread = gs[i]; });
    }
    var out = [];
    defs.forEach(function (d) {
      var fg = new THREE.Group();
      fg.position.set(d.x, -0.004, -0.146);
      fg.rotation.y = d.spread;
      fg.rotation.x = -d.curl[0];
      g.add(fg);
      var parent = fg, segs = [], joints = [];
      for (var j = 0; j < 3; j++) {
        if (j > 0) {
          var jg = new THREE.Group();
          jg.position.set(0, 0, -d.len[j - 1]);
          jg.rotation.x = -d.curl[j];
          parent.add(jg);
          joints.push(jg);
          parent = jg;
        }
        var mat = j === 2 ? M.dark : M.fabric;
        var seg = B(parent, d.w * k, d.t * k, d.len[j], mat, 0, 0, -d.len[j] / 2);
        if (j === 0) B(parent, d.w * k * 1.08, d.t * k * 1.08, 0.04, M.dark, 0, 0, -0.012);
        else B(parent, d.w * k * 1.06, d.t * k * 1.06, 0.034, M.dark, 0, 0, 0.002);
        segs.push(seg);
      }
      out.push({ grp: fg, segs: segs, joints: joints, def: d, k: k });
    });
    return out;
  }

  function buildThumb(g, M, k, grip) {
    var tb = new THREE.Group();
    tb.position.set(-0.14, -0.012, 0.05);
    if (grip) tb.rotation.set(-0.62, 1.05, 0.14);
    else tb.rotation.set(-0.36, 0.96, 0.08);
    g.add(tb);
    var len = [0.115, 0.095], w = 0.08 * k, t = 0.064 * k;
    var segs = [], joints = [];
    var parent = tb;
    for (var j = 0; j < 2; j++) {
      if (j > 0) {
        var jg = new THREE.Group();
        jg.position.set(0, 0, -len[j - 1]);
        jg.rotation.x = -(grip ? 0.46 : 0.28);
        parent.add(jg);
        joints.push(jg);
        parent = jg;
      }
      var mat = j === 1 ? M.dark : M.fabric;
      var seg = B(parent, w * (j ? 0.88 : 1), t * (j ? 0.88 : 1), len[j], mat, 0, 0, -len[j] / 2);
      B(parent, w * 1.06, t * 1.06, 0.036, M.dark, 0, 0, 0.004);
      segs.push(seg);
    }
    // 大鱼际垫
    B(g, 0.095, 0.062, 0.135, M.fabric, -0.128, -0.014, 0.032);
    return { grp: tb, segs: segs, joints: joints, w: w, t: t };
  }

  /* ---------------- 基础手型 ---------------- */
  function buildBase(M, k, grip) {
    var g = new THREE.Group();
    // 掌心主体 + 掌垫
    B(g, 0.30, 0.082, 0.30, M.fabric, 0, 0, 0);
    B(g, 0.24, 0.022, 0.24, M.dark, 0, -0.052, 0);
    // 手掌侧缘装甲条
    B(g, 0.03, 0.05, 0.24, M.armor, 0.148, 0.004, -0.005);
    B(g, 0.03, 0.05, 0.20, M.armor, -0.148, 0.004, 0.0);
    // 手背基础护板
    B(g, 0.255, 0.028, 0.235, M.armor, 0, 0.054, -0.01);
    // 腕关节 + 袖口束带
    B(g, 0.225, 0.15, 0.10, M.dark, 0, -0.004, 0.195);
    B(g, 0.285, 0.20, 0.085, M.armor, 0, 0.006, 0.285);
    // 前臂袖筒（两段）+ 尾盖
    B(g, 0.27, 0.19, 0.24, M.fabric, 0, 0.005, 0.44);
    B(g, 0.30, 0.215, 0.22, M.fabric, 0, 0.01, 0.65);
    B(g, 0.30, 0.215, 0.03, M.dark, 0, 0.01, 0.77);
    // 前臂背甲
    B(g, 0.21, 0.03, 0.26, M.armor, 0, 0.118, 0.47);

    var fingers = buildFingers(g, M, k, grip);
    var thumb = buildThumb(g, M, k, grip);
    return { group: g, fingers: fingers, thumb: thumb };
  }

  /* ---------------- 每款专属细节（与 hands 项目一致） ---------------- */

  // 深潜作业手
  function detailDive(H, M, p, g) {
    B(g, 0.032, 0.014, 0.17, M.glow, 0, 0.074, -0.01);
    B(g, 0.05, 0.012, 0.018, M.glowSoft, -0.085, 0.073, -0.07);
    B(g, 0.05, 0.012, 0.018, M.glowSoft, 0.085, 0.073, -0.07);
    B(g, 0.02, 0.036, 0.20, M.steel, -0.118, 0.058, -0.01);
    B(g, 0.02, 0.036, 0.20, M.steel, 0.118, 0.058, -0.01);

    // 腕部压力表 + 潜水电脑
    C(g, 0.056, 0.056, 0.03, 12, M.steel, -0.05, 0.102, 0.235);
    C(g, 0.04, 0.04, 0.008, 12, M.glowSoft, -0.05, 0.122, 0.235);
    C(g, 0.02, 0.02, 0.024, 8, M.dark, -0.05, 0.102, 0.272);
    B(g, 0.098, 0.034, 0.088, M.dark, 0.08, 0.106, 0.235);
    B(g, 0.072, 0.012, 0.052, M.glow, 0.08, 0.126, 0.235);
    B(g, 0.024, 0.02, 0.024, M.steel, 0.08, 0.106, 0.292);

    // 波纹橡胶袖口：三段密封环
    T(g, 0.152, 0.026, M.dark, 0, 0.004, 0.33).scale.set(1, 0.70, 1);
    T(g, 0.16, 0.026, M.dark, 0, 0.005, 0.38).scale.set(1, 0.70, 1);
    T(g, 0.168, 0.026, M.dark, 0, 0.006, 0.43).scale.set(1, 0.70, 1);

    // 前臂灯带
    B(g, 0.024, 0.014, 0.24, M.glow, -0.065, 0.136, 0.50);
    B(g, 0.024, 0.014, 0.24, M.glowSoft, 0.065, 0.136, 0.50);

    // 外置供气软管（两段 + 钢接头）
    C(g, 0.016, 0.016, 0.17, 6, M.dark, 0.16, 0.035, 0.40).rotation.x = Math.PI / 2 - 0.18;
    C(g, 0.016, 0.016, 0.15, 6, M.dark, 0.16, 0.088, 0.58).rotation.x = Math.PI / 2 - 0.42;
    B(g, 0.05, 0.05, 0.04, M.steel, 0.152, 0.035, 0.285);

    // 指背：钢制护节 + 细线
    H.fingers.forEach(function (f) {
      var w = f.def.w * f.k, t = f.def.t * f.k, L = f.def.len;
      B(f.segs[0], w * 1.06, 0.024, L[0] * 0.66, M.steel, 0, t / 2 + 0.01, -L[0] * 0.08);
      B(f.segs[0], 0.016, 0.012, L[0] * 0.42, M.glow, 0, t / 2 + 0.03, -L[0] * 0.06);
      B(f.segs[1], 0.018, 0.01, L[1] * 0.4, M.glowSoft, 0, t / 2 + 0.006, 0);
    });
    B(H.thumb.segs[0], H.thumb.w * 1.05, 0.02, 0.06, M.steel, 0, H.thumb.t / 2 + 0.008, -0.02);
    B(H.thumb.segs[0], 0.016, 0.012, 0.06, M.glow, 0, H.thumb.t / 2 + 0.026, -0.02);
  }

  // 极地防寒手
  function detailPolar(H, M, p, g) {
    B(g, 0.32, 0.245, 0.16, M.white, 0, 0.012, 0.40);
    B(g, 0.335, 0.255, 0.16, M.white, 0, 0.014, 0.55);
    B(g, 0.35, 0.265, 0.16, M.white, 0, 0.016, 0.69);
    B(g, 0.325, 0.248, 0.022, M.dark, 0, 0.012, 0.475);
    B(g, 0.34, 0.258, 0.022, M.dark, 0, 0.014, 0.62);

    // 双层毛领袖口
    T(g, 0.17, 0.038, M.fabric, 0, 0.008, 0.27).scale.set(1, 0.72, 1);
    T(g, 0.18, 0.034, M.fabric, 0, 0.008, 0.325).scale.set(1, 0.72, 1);

    // 手背加厚白甲 + 灯条
    B(g, 0.265, 0.036, 0.24, M.white, 0, 0.068, -0.01);
    B(g, 0.032, 0.014, 0.18, M.glow, 0, 0.092, -0.01);
    B(g, 0.075, 0.03, 0.06, M.white, -0.085, 0.094, 0.06);
    B(g, 0.05, 0.024, 0.045, M.white, -0.075, 0.108, 0.055);
    B(g, 0.06, 0.022, 0.05, M.white, 0.09, 0.092, 0.075);

    // 腕部温度模块
    B(g, 0.105, 0.038, 0.08, M.dark, 0.075, 0.112, 0.24);
    B(g, 0.072, 0.014, 0.046, M.glow, 0.075, 0.134, 0.24);
    B(g, 0.016, 0.016, 0.016, M.glowSoft, 0.035, 0.114, 0.29);
    B(g, 0.016, 0.016, 0.016, M.steel, 0.115, 0.114, 0.29);

    // 前臂保温钢管
    C(g, 0.02, 0.02, 0.28, 8, M.steel, 0.178, 0.06, 0.56).rotation.x = Math.PI / 2 - 0.06;
    B(g, 0.05, 0.05, 0.035, M.dark, 0.178, 0.06, 0.40);

    // 白色护指盖 + 铆钉
    H.fingers.forEach(function (f) {
      var w = f.def.w * f.k, t = f.def.t * f.k, L = f.def.len;
      B(f.segs[0], w * 1.12, 0.026, L[0] * 0.7, M.white, 0, t / 2 + 0.012, -L[0] * 0.06);
      B(f.segs[0], 0.016, 0.016, 0.016, M.steel, 0, t / 2 + 0.03, 0.012);
      B(f.segs[1], w * 1.06, 0.02, L[1] * 0.6, M.white, 0, t / 2 + 0.008, 0);
      B(f.segs[2], 0.026, 0.02, L[2] * 0.5, M.dark, 0, t / 2 + 0.004, -0.004);
    });
    B(H.thumb.segs[0], H.thumb.w * 1.08, 0.024, 0.062, M.white, 0, H.thumb.t / 2 + 0.01, -0.02);
    B(H.thumb.segs[1], H.thumb.w * 0.92, 0.02, 0.05, M.white, 0, H.thumb.t / 2 + 0.008, -0.02);
  }

  // 荒漠缠布手
  function detailDune(H, M, p, g) {
    var bands = [
      { z: 0.075, ry: 0.52, w: 0.34, mat: M.armor },
      { z: 0.015, ry: -0.44, w: 0.335, mat: M.fabric },
      { z: -0.045, ry: 0.48, w: 0.33, mat: M.armor },
      { z: -0.10, ry: -0.40, w: 0.32, mat: M.fabric }
    ];
    bands.forEach(function (b) {
      B(g, b.w, 0.022, 0.064, b.mat, 0, 0.068, b.z).rotation.y = b.ry;
    });
    B(g, 0.305, 0.02, 0.07, M.armor, 0, -0.062, 0.02).rotation.y = 0.5;
    B(g, 0.30, 0.02, 0.07, M.fabric, 0, -0.062, -0.06).rotation.y = -0.45;

    // 钢框 + 发光徽记
    B(g, 0.072, 0.012, 0.066, M.steel, 0, 0.083, -0.066);
    B(g, 0.044, 0.014, 0.042, M.glow, 0, 0.089, -0.066);

    // 前臂布带 3 道
    [0.40, 0.53, 0.66].forEach(function (z, i) {
      B(g, 0.295, 0.205, 0.062, i % 2 ? M.armor : M.fabric, 0, 0.007, z);
      B(g, 0.305, 0.215, 0.018, M.dark, 0, 0.008, z + 0.038);
    });

    // 腕部皮扣
    B(g, 0.10, 0.03, 0.06, M.dark, 0.02, 0.108, 0.25);
    B(g, 0.036, 0.02, 0.042, M.steel, 0.02, 0.124, 0.25);
    B(g, 0.022, 0.016, 0.03, M.glow, 0.075, 0.108, 0.255);

    // 腕口垂布尾
    B(g, 0.085, 0.24, 0.03, M.fabric, -0.14, -0.175, 0.215).rotation.z = 0.16;
    B(g, 0.065, 0.19, 0.028, M.armor, -0.155, -0.16, 0.25).rotation.z = 0.2;
    B(g, 0.06, 0.15, 0.028, M.fabric, 0.145, -0.14, 0.22).rotation.z = -0.18;

    // 皮革护节 + 缠布细带
    H.fingers.forEach(function (f) {
      var w = f.def.w * f.k, t = f.def.t * f.k, L = f.def.len;
      B(f.segs[0], w * 1.08, 0.024, L[0] * 0.62, M.dark, 0, t / 2 + 0.01, -L[0] * 0.08);
      B(f.segs[0], w * 1.02, 0.014, L[0] * 0.22, M.armor, 0, t / 2 + 0.022, 0.004);
      B(f.segs[1], w * 1.0, 0.014, L[1] * 0.28, M.armor, 0, t / 2 + 0.008, 0.006);
    });
    B(H.thumb.segs[0], H.thumb.w, 0.016, 0.06, M.armor, 0, H.thumb.t / 2 + 0.01, -0.02);
  }

  // 霓虹夜行手
  function detailNeon(H, M, p, g) {
    B(g, 0.24, 0.012, 0.016, M.glow, 0, 0.073, -0.128);
    B(g, 0.24, 0.012, 0.016, M.glow, 0, 0.073, 0.112);
    B(g, 0.016, 0.012, 0.22, M.glow, -0.12, 0.073, -0.01);
    B(g, 0.016, 0.012, 0.22, M.glow, 0.12, 0.073, -0.01);
    B(g, 0.15, 0.014, 0.012, M.visor, 0, 0.076, -0.02);
    B(g, 0.03, 0.012, 0.018, M.glowSoft, -0.06, 0.074, 0.06);
    B(g, 0.03, 0.012, 0.018, M.glowSoft, 0.06, 0.074, 0.06);
    B(g, 0.014, 0.03, 0.19, M.glowSoft, 0.166, 0.004, 0);
    B(g, 0.014, 0.03, 0.19, M.glowSoft, -0.166, 0.004, 0);

    // 手腕整圈光带
    B(g, 0.29, 0.018, 0.032, M.glow, 0, 0.1, 0.27);
    B(g, 0.018, 0.15, 0.032, M.glow, 0.146, 0, 0.27);
    B(g, 0.018, 0.15, 0.032, M.glow, -0.146, 0, 0.27);

    // 前臂双纵线 + 侧边短线
    B(g, 0.018, 0.014, 0.27, M.glow, -0.068, 0.136, 0.48);
    B(g, 0.018, 0.014, 0.27, M.glow, 0.068, 0.136, 0.48);
    B(g, 0.02, 0.014, 0.12, M.glowSoft, 0.155, 0.01, 0.56);
    B(g, 0.02, 0.014, 0.12, M.glowSoft, -0.155, 0.01, 0.56);

    // 腕部小屏
    B(g, 0.085, 0.03, 0.06, M.dark, 0, 0.112, 0.335);
    B(g, 0.06, 0.012, 0.034, M.visor, 0, 0.13, 0.335);

    // 指背霓虹线
    H.fingers.forEach(function (f) {
      var t = f.def.t * f.k, L = f.def.len;
      B(f.segs[0], 0.014, 0.01, L[0] * 0.72, M.glow, 0, t / 2 + 0.006, 0);
      B(f.segs[1], 0.013, 0.01, L[1] * 0.66, M.glow, 0, t / 2 + 0.006, 0);
      B(f.segs[2], 0.012, 0.01, L[2] * 0.4, M.glowSoft, 0, t / 2 + 0.006, 0);
    });
    B(H.thumb.segs[0], 0.014, 0.01, 0.07, M.glow, 0, H.thumb.t / 2 + 0.006, -0.02);
    B(H.thumb.segs[1], 0.012, 0.01, 0.055, M.glowSoft, 0, H.thumb.t / 2 + 0.006, -0.01);
  }

  // 德式斑点迷彩手
  function detailJager(H, M, p, g) {
    // 识别带
    B(g, 0.26, 0.016, 0.042, M.glow, 0, 0.074, 0.064);
    B(g, 0.27, 0.016, 0.034, M.glow, 0, 0.112, 0.285);
    B(g, 0.3, 0.016, 0.04, M.glow, 0, 0.126, 0.71);

    // 战术腕表：表体 + 夜视屏 + 三键 + 短天线
    B(g, 0.115, 0.034, 0.09, M.dark, 0.055, 0.11, 0.235);
    B(g, 0.08, 0.012, 0.05, M.visor, 0.055, 0.13, 0.235);
    B(g, 0.016, 0.012, 0.016, M.glow, 0.02, 0.125, 0.285);
    B(g, 0.016, 0.012, 0.016, M.glowSoft, 0.055, 0.125, 0.285);
    B(g, 0.016, 0.012, 0.016, M.steel, 0.09, 0.125, 0.285);
    C(g, 0.007, 0.007, 0.11, 6, M.dark, 0.128, 0.165, 0.27).rotation.z = -0.16;

    // 前臂魔术贴束带 + 钢扣
    B(g, 0.285, 0.205, 0.05, M.dark, 0, 0.006, 0.40);
    B(g, 0.29, 0.21, 0.05, M.dark, 0, 0.008, 0.55);
    B(g, 0.06, 0.022, 0.04, M.steel, -0.05, 0.136, 0.40);
    B(g, 0.06, 0.022, 0.04, M.steel, 0.05, 0.136, 0.55);

    // 斑点迷彩
    function patch(w, d, mat, x, y, z, side) {
      if (side) B(g, 0.014, d * 1.4, w * 1.4, mat, x, y, z);
      else B(g, w * 1.45, 0.014, d * 1.4, mat, x, y + 0.002, z);
    }
    patch(0.085, 0.06, M.camoA, -0.085, 0.105, 0.66);
    patch(0.07, 0.05, M.camoB, 0.09, 0.105, 0.74);
    patch(0.06, 0.045, M.camoA, -0.06, 0.136, 0.60);
    patch(0.05, 0.04, M.camoB, 0.02, 0.136, 0.44);
    patch(0.06, 0.045, M.camoA, -0.09, 0.136, 0.38);
    patch(0.075, 0.06, M.camoA, 0.151, 0.02, 0.66, true);
    patch(0.06, 0.05, M.camoB, -0.151, 0.035, 0.72, true);
    patch(0.07, 0.05, M.camoB, 0.136, 0.01, 0.47, true);
    patch(0.06, 0.045, M.camoA, -0.136, 0.03, 0.40, true);
    patch(0.06, 0.04, M.camoA, -0.085, 0.072, -0.06);
    patch(0.05, 0.035, M.camoB, 0.088, 0.072, -0.075);
    patch(0.045, 0.035, M.camoA, 0.08, 0.072, 0.005);
    patch(0.04, 0.03, M.camoB, -0.075, 0.072, 0.015);
    patch(0.07, 0.05, M.camoC, 0.06, 0.106, 0.52);
    patch(0.06, 0.045, M.camoC, -0.07, 0.106, 0.7);
    patch(0.06, 0.05, M.camoC, 0.14, 0.02, 0.56, true);
    patch(0.055, 0.04, M.camoC, -0.14, 0.02, 0.52, true);
    patch(0.05, 0.04, M.camoC, 0.085, 0.072, 0.045);
    patch(0.045, 0.035, M.camoC, -0.08, 0.072, -0.03);

    // 硬质护指 + 指背垫 + 迷彩小斑
    H.fingers.forEach(function (f, i) {
      var w = f.def.w * f.k, t = f.def.t * f.k, L = f.def.len;
      B(f.segs[0], w * 1.1, 0.026, L[0] * 0.62, M.armor, 0, t / 2 + 0.012, -L[0] * 0.08);
      B(f.segs[0], 0.018, 0.016, 0.028, M.steel, 0, t / 2 + 0.03, -L[0] * 0.08);
      B(f.segs[0], w * 0.5, 0.012, L[0] * 0.2, i % 2 ? M.camoA : M.camoB, 0.01, t / 2 + 0.004, L[0] * 0.32);
      B(f.segs[1], w * 1.0, 0.018, L[1] * 0.56, M.dark, 0, t / 2 + 0.007, 0);
    });
    B(H.thumb.segs[0], H.thumb.w * 1.06, 0.022, 0.06, M.armor, 0, H.thumb.t / 2 + 0.01, -0.02);
    B(H.thumb.segs[0], 0.03, 0.012, 0.03, M.camoA, 0.012, H.thumb.t / 2 + 0.024, -0.035);
  }

  // 曜石战术手：黑曜石陶瓷甲 + 描金细节（三段叠压背甲 / 菱形金徽 / 金线勾边）
  function detailObsidian(H, M, p, g) {
    // 手背：陶瓷主甲 + 金线勾边 + 菱形金徽
    B(g, 0.268, 0.03, 0.246, M.armor, 0, 0.068, -0.004);
    B(g, 0.268, 0.012, 0.014, M.glow, 0, 0.072, -0.133);
    B(g, 0.268, 0.012, 0.014, M.glow, 0, 0.072, 0.125);
    B(g, 0.014, 0.012, 0.272, M.glow, -0.134, 0.072, -0.004);
    B(g, 0.014, 0.012, 0.272, M.glow, 0.134, 0.072, -0.004);
    B(g, 0.096, 0.016, 0.096, M.armor2, 0, 0.086, -0.02).rotation.y = 0.785;
    B(g, 0.056, 0.02, 0.056, M.glow, 0, 0.09, -0.02).rotation.y = 0.785;
    B(g, 0.024, 0.014, 0.024, M.dark, 0, 0.1, -0.02).rotation.y = 0.785;
    // 层叠陶瓷侧甲 + 金条
    B(g, 0.02, 0.056, 0.22, M.armor2, -0.152, 0.012, 0.0);
    B(g, 0.02, 0.056, 0.22, M.armor2, 0.152, 0.012, 0.0);
    B(g, 0.02, 0.014, 0.2, M.glow, -0.16, 0.03, 0.0);
    B(g, 0.02, 0.014, 0.2, M.glow, 0.16, 0.03, 0.0);
    // 腕部金环 + 铭牌
    T(g, 0.158, 0.026, M.dark, 0, 0.004, 0.3).scale.set(1, 0.7, 1);
    T(g, 0.162, 0.012, M.glow, 0, 0.004, 0.345).scale.set(1, 0.7, 1);
    B(g, 0.11, 0.03, 0.07, M.dark, 0, 0.112, 0.25);
    B(g, 0.08, 0.012, 0.042, M.glow, 0, 0.13, 0.25);
    B(g, 0.02, 0.012, 0.02, M.glowSoft, -0.036, 0.132, 0.292);
    B(g, 0.02, 0.012, 0.02, M.steel, 0.036, 0.132, 0.292);
    // 前臂：三段叠压陶瓷背甲（逐段描金）
    [[0.42, 0.3], [0.53, 0.29], [0.64, 0.3]].forEach(function (q) {
      B(g, 0.235, 0.03, q[1], M.armor, 0, 0.122, q[0]);
      B(g, 0.235, 0.012, 0.016, M.glow, 0, 0.14, q[0] - q[1] * 0.32);
      B(g, 0.235, 0.012, 0.016, M.glow, 0, 0.14, q[0] + q[1] * 0.32);
      B(g, 0.03, 0.016, 0.03, M.glowSoft, -0.1, 0.142, q[0]);
      B(g, 0.03, 0.016, 0.03, M.glowSoft, 0.1, 0.142, q[0]);
    });
    B(g, 0.014, 0.03, 0.16, M.glow, -0.152, 0.01, 0.52);
    B(g, 0.014, 0.03, 0.16, M.glow, 0.152, 0.01, 0.52);
    // 指背：陶瓷护节 + 金边
    H.fingers.forEach(function (f) {
      var w = f.def.w * f.k, t = f.def.t * f.k, L = f.def.len;
      B(f.segs[0], w * 1.08, 0.026, L[0] * 0.68, M.armor2, 0, t / 2 + 0.011, -L[0] * 0.06);
      B(f.segs[0], w * 0.5, 0.012, L[0] * 0.2, M.glow, 0, t / 2 + 0.028, -L[0] * 0.34);
      B(f.segs[1], w * 1.02, 0.02, L[1] * 0.58, M.armor2, 0, t / 2 + 0.008, 0);
      B(f.segs[1], 0.014, 0.01, L[1] * 0.3, M.glow, 0, t / 2 + 0.022, 0);
      B(f.segs[2], 0.02, 0.014, L[2] * 0.4, M.dark, 0, t / 2 + 0.004, -0.004);
    });
    B(H.thumb.segs[0], H.thumb.w * 1.06, 0.022, 0.062, M.armor2, 0, H.thumb.t / 2 + 0.01, -0.02);
    B(H.thumb.segs[0], 0.016, 0.01, 0.04, M.glow, 0, H.thumb.t / 2 + 0.026, -0.02);
  }

  // 赤线警戒手：猩红警示条纹 + 人字警戒纹 + 腕环 + 线缆
  function detailCrimson(H, M, p, g) {
    // 手背：主甲 + 三道警示带 + 中央警戒框
    B(g, 0.272, 0.026, 0.24, M.armor, 0, 0.07, -0.008);
    for (var i = 0; i < 3; i++) {
      B(g, 0.25, 0.014, 0.022, M.glow, 0, 0.084, 0.072 - i * 0.07);
    }
    B(g, 0.09, 0.018, 0.09, M.dark, 0, 0.088, -0.09);
    B(g, 0.06, 0.014, 0.06, M.glowSoft, 0, 0.098, -0.09);
    B(g, 0.02, 0.012, 0.02, M.visor, 0, 0.106, -0.09);
    // 两侧警戒条
    B(g, 0.02, 0.05, 0.2, M.armor2, -0.152, 0.012, 0.0);
    B(g, 0.02, 0.05, 0.2, M.armor2, 0.152, 0.012, 0.0);
    B(g, 0.022, 0.014, 0.17, M.glow, -0.158, 0.03, 0.0);
    B(g, 0.022, 0.014, 0.17, M.glow, 0.158, 0.03, 0.0);
    // 腕部警示环 + 搭扣
    T(g, 0.156, 0.026, M.dark, 0, 0.004, 0.3).scale.set(1, 0.7, 1);
    T(g, 0.158, 0.014, M.glow, 0, 0.004, 0.34).scale.set(1, 0.7, 1);
    B(g, 0.07, 0.03, 0.05, M.steel, 0.07, 0.112, 0.26);
    B(g, 0.04, 0.014, 0.03, M.glowSoft, 0.07, 0.13, 0.26);
    // 前臂：束带 + 人字警戒纹（四道斜条）+ 侧线
    B(g, 0.285, 0.205, 0.06, M.dark, 0, 0.008, 0.41);
    B(g, 0.29, 0.21, 0.06, M.dark, 0, 0.01, 0.6);
    for (var k = 0; k < 4; k++) {
      B(g, 0.16, 0.014, 0.026, M.glow, 0, 0.118, 0.44 + k * 0.062).rotation.y = 0.5;
      B(g, 0.1, 0.014, 0.022, M.glowSoft, -0.09, 0.118, 0.47 + k * 0.062).rotation.y = -0.5;
    }
    B(g, 0.016, 0.016, 0.26, M.glow, -0.145, 0.06, 0.53);
    B(g, 0.016, 0.016, 0.26, M.glow, 0.145, 0.06, 0.53);
    // 警示线缆（两段 + 接头）
    C(g, 0.014, 0.014, 0.2, 6, M.dark, -0.165, 0.03, 0.46).rotation.x = Math.PI / 2 - 0.2;
    C(g, 0.014, 0.014, 0.16, 6, M.glowSoft, -0.165, 0.08, 0.65).rotation.x = Math.PI / 2 - 0.45;
    B(g, 0.05, 0.05, 0.04, M.steel, -0.158, 0.03, 0.35);
    // 指背：赤红护节
    H.fingers.forEach(function (f) {
      var w = f.def.w * f.k, t = f.def.t * f.k, L = f.def.len;
      B(f.segs[0], w * 1.06, 0.024, L[0] * 0.64, M.armor2, 0, t / 2 + 0.01, -L[0] * 0.08);
      B(f.segs[0], 0.016, 0.012, L[0] * 0.34, M.glow, 0, t / 2 + 0.026, -L[0] * 0.08);
      B(f.segs[1], 0.016, 0.01, L[1] * 0.4, M.glowSoft, 0, t / 2 + 0.008, 0);
    });
    B(H.thumb.segs[0], H.thumb.w * 1.04, 0.022, 0.06, M.armor2, 0, H.thumb.t / 2 + 0.01, -0.02);
    B(H.thumb.segs[0], 0.016, 0.01, 0.05, M.glow, 0, H.thumb.t / 2 + 0.026, -0.02);
  }

  // 重甲步兵：厚重防弹插板 + 红色识别带贯穿手背 / 前臂
  function detailRatnik(H, M, p, g) {
    // 红色识别带（手背 / 前臂两道）
    B(g, 0.28, 0.014, 0.05, M.glow, 0, 0.086, 0.06);
    B(g, 0.3, 0.016, 0.06, M.glow, 0, 0.126, 0.36);
    B(g, 0.3, 0.016, 0.06, M.glow, 0, 0.126, 0.68);
    // 手背：大块防弹插板 + 螺栓 + 上层加强板
    B(g, 0.25, 0.04, 0.2, M.armor2, 0, 0.072, -0.02);
    B(g, 0.2, 0.014, 0.16, M.armor, 0, 0.094, -0.02);
    [[-0.1, -0.1], [0.1, -0.1], [-0.1, 0.06], [0.1, 0.06]].forEach(function (q) {
      C(g, 0.014, 0.014, 0.016, 8, M.steel, q[0], 0.102, q[1]);
    });
    // 侧护板
    B(g, 0.024, 0.07, 0.2, M.armor2, -0.152, 0.008, 0.0);
    B(g, 0.024, 0.07, 0.2, M.armor2, 0.152, 0.008, 0.0);
    // 重型袖口护环 + 搭扣
    T(g, 0.162, 0.03, M.armor2, 0, 0.005, 0.29).scale.set(1, 0.7, 1);
    T(g, 0.158, 0.022, M.dark, 0, 0.004, 0.33).scale.set(1, 0.7, 1);
    B(g, 0.09, 0.036, 0.06, M.steel, 0, 0.112, 0.25);
    B(g, 0.05, 0.016, 0.038, M.dark, 0, 0.132, 0.25);
    B(g, 0.024, 0.014, 0.03, M.glow, 0, 0.136, 0.292);
    // 前臂：三块叠压重型插板 + 侧装甲条 + 铆钉
    [[0.42, 0.24], [0.53, 0.23], [0.64, 0.22]].forEach(function (q) {
      B(g, 0.235, 0.036, q[1], M.armor2, 0, 0.12, q[0]);
      B(g, 0.2, 0.014, q[1] * 0.7, M.armor, 0, 0.144, q[0]);
      B(g, 0.03, 0.02, 0.03, M.steel, -0.09, 0.146, q[0]);
      B(g, 0.03, 0.02, 0.03, M.steel, 0.09, 0.146, q[0]);
    });
    B(g, 0.022, 0.06, 0.3, M.armor2, -0.152, 0.01, 0.53);
    B(g, 0.022, 0.06, 0.3, M.armor2, 0.152, 0.01, 0.53);
    // 手指：重护节（三段厚甲 + 铆钉）
    H.fingers.forEach(function (f) {
      var w = f.def.w * f.k, t = f.def.t * f.k, L = f.def.len;
      B(f.segs[0], w * 1.12, 0.03, L[0] * 0.72, M.armor2, 0, t / 2 + 0.012, -L[0] * 0.06);
      B(f.segs[1], w * 1.06, 0.022, L[1] * 0.6, M.armor2, 0, t / 2 + 0.008, 0);
      B(f.segs[2], 0.028, 0.02, L[2] * 0.5, M.dark, 0, t / 2 + 0.004, -0.004);
      B(f.segs[0], 0.016, 0.012, 0.016, M.steel, 0, t / 2 + 0.032, 0.01);
    });
    B(H.thumb.segs[0], H.thumb.w * 1.1, 0.026, 0.064, M.armor2, 0, H.thumb.t / 2 + 0.01, -0.02);
    B(H.thumb.segs[0], 0.018, 0.012, 0.018, M.steel, 0, H.thumb.t / 2 + 0.028, -0.02);
  }

  var DETAIL = [detailDive, detailPolar, detailDune, detailNeon, detailJager, detailObsidian, detailCrimson, detailRatnik];

  /* ---------------- 材质组 ---------------- */
  function mkMats(p) {
    function g(k) { return p[k] !== undefined ? p[k] : FALLBACK[k]; }
    return {
      armor: std(g('armor'), 0.56, 0.44),
      armor2: std(g('armor2'), 0.62, 0.52),
      fabric: std(g('fabric'), 0.94, 0.05),
      fabric2: std(g('fabric2'), 0.96, 0.04),
      dark: std(g('dark'), 0.78, 0.3),
      steel: std(g('steel'), 0.4, 0.8),
      strap: std(g('strap'), 0.88, 0.08),
      glow: bas(g('glow')),
      glowSoft: bas(g('glowSoft')),
      visor: bas(g('visor')),
      white: std(g('white'), 0.86, 0.06),
      camoA: std(g('camoA'), 0.9, 0.05),
      camoB: std(g('camoB'), 0.88, 0.08),
      camoC: std(g('camoC'), 0.9, 0.06)
    };
  }

  // 把手臂按给定朝向放置：本地 +Z = 前臂回缩方向，+Y = 手背法线
  function armQuat(zDir, yHint) {
    var z = zDir.clone().normalize();
    var y = yHint.clone().sub(z.clone().multiplyScalar(yHint.dot(z)));
    if (y.lengthSq() < 1e-6) y.set(0, 1, 0);
    y.normalize();
    var x = new THREE.Vector3().crossVectors(y, z);
    var m = new THREE.Matrix4().makeBasis(x, y, z);
    return new THREE.Quaternion().setFromRotationMatrix(m);
  }

  function buildArm(idx, p, grip) {
    var M = mkMats(p);
    var H = buildBase(M, 1, grip);
    DETAIL[idx](H, M, p, H.group);
    return H.group;
  }

  // 前臂向画面下方两角外扩，袖筒延伸出屏幕边缘（与 hands 陈列页一致）
  var DEF_Z = [0.62, -0.52, 0.59], DEF_ZY = [0.56, 0.74, 0.26];
  var DEF_LZ = [-0.62, -0.52, 0.58], DEF_LY = [-0.66, -0.34, 0.42];

  /* ---------------- 第一人称双手组装 ----------------
     anchors: { r: { pos:[x,y,z], z:[...], y:[...], scale }, l: { ... } }
     返回一个组：右手握把 + 左手托护木（左手镜像右手造型）。 */
  function buildHands(skinId, palette, anchors) {
    var idx = STYLE[skinId] || 0;
    var p = palette || FALLBACK;
    var g = new THREE.Group();
    if (!anchors || !anchors.r || !anchors.l) return g;

    var scR = anchors.r.scale || ARM_SCALE;
    var armR = buildArm(idx, p, true);
    armR.scale.setScalar(scR);
    armR.quaternion.copy(armQuat(
      new THREE.Vector3().fromArray(anchors.r.z || DEF_Z),
      new THREE.Vector3().fromArray(anchors.r.y || DEF_ZY)
    ));
    armR.position.fromArray(anchors.r.pos);
    g.add(armR);

    var scL = anchors.l.scale || ARM_SCALE;
    var armL = buildArm(idx, p, true);
    armL.scale.x = -1;
    var wrapL = new THREE.Group();
    wrapL.add(armL);
    wrapL.scale.setScalar(scL);
    wrapL.quaternion.copy(armQuat(
      new THREE.Vector3().fromArray(anchors.l.z || DEF_LZ),
      new THREE.Vector3().fromArray(anchors.l.y || DEF_LY)
    ));
    wrapL.position.fromArray(anchors.l.pos);
    g.add(wrapL);

    return g;
  }

  return {
    STYLE: STYLE,
    ARM_SCALE: ARM_SCALE,
    buildHands: buildHands,
    armQuat: armQuat
  };
})();
