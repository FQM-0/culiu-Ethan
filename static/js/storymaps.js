/* ============================================================
   深渊协议 · 故事模式 — 任务地图（第 2 ~ 18 章）
   网格与 Level 一致：44 x 34，CELL = 3.2
   场景细化：材质贴花 / 地标道具 / 灯光氛围 / 远景轮廓 / 少量实体掩体
   solid 编码：0 地板、1 高墙、2 矮掩体、3 高楼、4 中低掩体(1.4m)、5 设备掩体(2.2m)、6 集装箱高箱
   ============================================================ */
window.StoryMaps = (function () {
  'use strict';

  var CELL = 3.2, MW = 44, MH = 34;

  function cc(cx, cy) { return { x: (cx + 0.5) * CELL, z: (cy + 0.5) * CELL }; }
  function idx(x, y) { return y * MW + x; }
  function key(cx, cy) { return cx + ',' + cy; }

  function makeRng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  /* ---------------- 主题 ---------------- */
  var THEMES = {
    outpost: {   // 第 2 章 · 夜营
      floor: [46, 52, 54], wall: 0x4a565c, low: 0x3c464c, high: 0x39444c,
      top: 0x060a18, mid: 0x14243c, bot: 0x2c3a4a,
      fog: 0x0a1220, fogD: 0.016,
      sun: 0x9fbfff, sunI: 0.75, hs: 0x33507a, hg: 0x0c1016, hemiI: 0.5,
      strip: 0x5ff0d8, amb: 0x1a2636
    },
    frozen: {    // 第 3 章 · 冻土
      floor: [168, 186, 202], wall: 0x7d93a6, low: 0x72899b, high: 0x687f93,
      top: 0x1d2d40, mid: 0x6f8da6, bot: 0xb4c7d4,
      fog: 0x8fa8ba, fogD: 0.018,
      sun: 0xfff2e0, sunI: 0.95, hs: 0xc8dcf0, hg: 0x7e8ea0, hemiI: 0.58,
      strip: 0xffb060, amb: 0x27343e
    },
    quarry: {    // 第 4 章 · 荒漠
      floor: [132, 111, 82], wall: 0x796a54, low: 0x6b5d48, high: 0x605440,
      top: 0x33517c, mid: 0xac9d80, bot: 0xc9b08a,
      fog: 0xa89272, fogD: 0.017,
      sun: 0xffd29a, sunI: 1.28, hs: 0x9ab8d8, hg: 0x5c4c38, hemiI: 0.48,
      strip: 0xff7a3c, amb: 0x2e281e
    },
    hub: {       // 第 5 章 · 夜城
      floor: [40, 44, 52], wall: 0x3a4256, low: 0x323a4a, high: 0x2a3246,
      top: 0x080618, mid: 0x1c1436, bot: 0x3a2a4a,
      fog: 0x120e24, fogD: 0.018,
      sun: 0xb0a0ff, sunI: 0.6, hs: 0x4a3a7a, hg: 0x0c0a16, hemiI: 0.5,
      strip: 0x8a6cff, amb: 0x241c3a
    },
    throne: {    // 第 6 章 · 轨道平台
      floor: [52, 56, 64], wall: 0x3c424e, low: 0x323844, high: 0x2c323e,
      top: 0x000000, mid: 0x020208, bot: 0x0a0a16,
      fog: 0x05060c, fogD: 0.008,
      sun: 0xfff0e0, sunI: 1.4, hs: 0x3a4a6a, hg: 0x08080e, hemiI: 0.45,
      strip: 0xff4a3a, amb: 0x1c1420
    },
    foundry: {   // 第 7 章 · 地下熔炉能源厂
      floor: [42, 37, 33], wall: 0x4a3c34, low: 0x5a4438, high: 0x3a2e28,
      top: 0x0c0705, mid: 0x2a140c, bot: 0x5a2814,
      fog: 0x1a0e08, fogD: 0.015,
      sun: 0xffb070, sunI: 1.0, hs: 0xff9a60, hg: 0x1a0c06, hemiI: 0.55,
      strip: 0xff6a2a, amb: 0x2a1810
    },
    archive: {   // 第 8 章 · 浓雾港区档案库
      floor: [30, 40, 48], wall: 0x334854, low: 0x2c3e48, high: 0x243640,
      top: 0x061018, mid: 0x102634, bot: 0x1e3c48,
      fog: 0x0e1e28, fogD: 0.02,
      sun: 0x8ad8ff, sunI: 0.7, hs: 0x3a6a80, hg: 0x0a141c, hemiI: 0.55,
      strip: 0x4ad8ff, amb: 0x142430
    },
    rescue: {    // 第 9 章 · 黄昏撤离营地
      floor: [62, 55, 52], wall: 0x5e5452, low: 0x524846, high: 0x483e40,
      top: 0x161a2e, mid: 0x4c3a58, bot: 0xd08c6a,
      fog: 0x4a3c46, fogD: 0.013,
      sun: 0xffb890, sunI: 1.25, hs: 0xb090b0, hg: 0x2a2024, hemiI: 0.6,
      strip: 0xffb060, amb: 0x2a2228
    },
    relay: {     // 第 10 章 · 山谷暴雨中继车场
      floor: [30, 34, 36], wall: 0x39424a, low: 0x323b42, high: 0x2c343c,
      top: 0x04060c, mid: 0x101c28, bot: 0x1c2a34,
      fog: 0x0a1218, fogD: 0.022,
      sun: 0x8fb6d8, sunI: 0.55, hs: 0x2e4a66, hg: 0x080c12, hemiI: 0.46,
      strip: 0x4ae0c0, amb: 0x161f28
    },
    plant: {     // 第 11 章 · 清晨净水厂
      floor: [46, 52, 48], wall: 0x4a544f, low: 0x424b46, high: 0x3c4540,
      top: 0x22343e, mid: 0x6e8792, bot: 0xb0bcb6,
      fog: 0x869a98, fogD: 0.016,
      sun: 0xffe0b8, sunI: 0.9, hs: 0xa8c0c4, hg: 0x4e5854, hemiI: 0.5,
      strip: 0x4ad8a8, amb: 0x202824
    },
    cable: {     // 第 12 章 · 台风夜光缆登陆站
      floor: [26, 32, 38], wall: 0x2e3a44, low: 0x28323a, high: 0x222c34,
      top: 0x03060a, mid: 0x0c1620, bot: 0x16222c,
      fog: 0x0a141c, fogD: 0.024,
      sun: 0x9ac2e8, sunI: 0.5, hs: 0x28425c, hg: 0x060a10, hemiI: 0.45,
      strip: 0x4ac8ff, amb: 0x121a22
    },
    hermes: {    // 第 13 章 · 风暴眼地面主控站
      floor: [34, 33, 40], wall: 0x3a3848, low: 0x33313f, high: 0x2c2a38,
      top: 0x05040c, mid: 0x1a1630, bot: 0x2a2438,
      fog: 0x100c1c, fogD: 0.02,
      sun: 0xd8c8ff, sunI: 0.65, hs: 0x3e3a6a, hg: 0x08060e, hemiI: 0.5,
      strip: 0x9a6cff, amb: 0x1a1626
    },
    echo: {      // 第 14 章 · 冰原广播电台暴雪极夜
      floor: [40, 46, 56], wall: 0x46505e, low: 0x3e4855, high: 0x37414e,
      top: 0x050a14, mid: 0x1a2a44, bot: 0x2c3c56,
      fog: 0x0c1626, fogD: 0.022,
      sun: 0xb8d0ff, sunI: 0.5, hs: 0x3a5a88, hg: 0x080c16, hemiI: 0.44,
      strip: 0xff6a4a, amb: 0x141c2c
    },
    vault: {     // 第 15 章 · 地下声学实验室
      floor: [40, 44, 50], wall: 0x3a4048, low: 0x323840, high: 0x2c323a,
      top: 0x020406, mid: 0x081018, bot: 0x14202a,
      fog: 0x070c12, fogD: 0.018,
      sun: 0x8ab0ff, sunI: 0.58, hs: 0x2a4666, hg: 0x05080c, hemiI: 0.48,
      strip: 0x4a8cff, amb: 0x10161e
    },
    downlink: {  // 第 16 章 · 轨道下行接收站沙暴
      floor: [96, 80, 58], wall: 0x6b5c48, low: 0x5e5140, high: 0x544838,
      top: 0x3a4a66, mid: 0xa08a68, bot: 0xc2a680,
      fog: 0xa08a68, fogD: 0.026,
      sun: 0xffcf94, sunI: 1.05, hs: 0x8aa0c0, hg: 0x4e4230, hemiI: 0.5,
      strip: 0xff8a4a, amb: 0x2a2218
    },
    hearth: {    // 第 17 章 · 牧羊人旧宅雪夜
      floor: [76, 80, 88], wall: 0x565c66, low: 0x4e545e, high: 0x464c56,
      top: 0x0a0e18, mid: 0x28344a, bot: 0x9aa6b6,
      fog: 0x5a6474, fogD: 0.014,
      sun: 0xc8d8ff, sunI: 0.8, hs: 0xb8c8e0, hg: 0x505a68, hemiI: 0.55,
      strip: 0xffb060, amb: 0x22262e
    },
    covert: {    // 第 18 章 · 敌方综合大楼深夜突围
      floor: [38, 44, 48], wall: 0x465058, low: 0x38434a, high: 0x303a42,
      top: 0x03060c, mid: 0x101a28, bot: 0x26303c,
      fog: 0x081018, fogD: 0.014,
      sun: 0x9fc8e8, sunI: 0.62, hs: 0x385468, hg: 0x080c10, hemiI: 0.48,
      strip: 0x5ff0d8, amb: 0x18242c
    },
    silent: {    // 第 19 章 · 北岭监听站 深夜
      floor: [40, 46, 50], wall: 0x39464e, low: 0x323e46, high: 0x2c3840,
      top: 0x04070c, mid: 0x0c1822, bot: 0x162630,
      fog: 0x0e1a24, fogD: 0.013,
      sun: 0x8fb8d8, sunI: 0.8, hs: 0x2a4a60, hg: 0x0a1016, hemiI: 0.66,
      strip: 0x4ad8ff, amb: 0x141e26
    },
    grid: {      // 第 20 章 · 城郊电网调度中心 黄昏
      floor: [44, 46, 42], wall: 0x4a4a40, low: 0x42423a, high: 0x3a3a32,
      top: 0x0c0a06, mid: 0x241c0c, bot: 0x3a2a14,
      fog: 0x1a1408, fogD: 0.013,
      sun: 0xffc070, sunI: 1.15, hs: 0xffb060, hg: 0x1a1408, hemiI: 0.58,
      strip: 0xffb030, amb: 0x241c10
    },
    overwatch: { // 第 21 章 · 信号塔群 黎明
      floor: [58, 62, 66], wall: 0x5a646c, low: 0x525c64, high: 0x4a545c,
      top: 0x1c2a44, mid: 0x8a94aa, bot: 0xd8b090,
      fog: 0x8a8e9a, fogD: 0.015,
      sun: 0xffd8b0, sunI: 1.1, hs: 0xb8c8e0, hg: 0x4a5058, hemiI: 0.56,
      strip: 0xffa060, amb: 0x2a2e34
    },
    runway: {    // 第 22 章 · 货运跑道 暮色
      floor: [52, 50, 50], wall: 0x4a4c52, low: 0x42444a, high: 0x3a3c42,
      top: 0x140c1c, mid: 0x4a2c44, bot: 0xd08a5a,
      fog: 0x3a2c3a, fogD: 0.011,
      sun: 0xffb080, sunI: 1.3, hs: 0xc09aa8, hg: 0x2a2228, hemiI: 0.6,
      strip: 0xff5a6a, amb: 0x241e24
    },
    citadel: {   // 第 23 章 · 联合指挥堡 深夜
      floor: [44, 46, 52], wall: 0x464a58, low: 0x3e424e, high: 0x363a46,
      top: 0x03040a, mid: 0x101428, bot: 0x1e2234,
      fog: 0x0c1020, fogD: 0.011,
      sun: 0xa8c0e8, sunI: 0.9, hs: 0x3a4a70, hg: 0x0a0a12, hemiI: 0.64,
      strip: 0x6a8cff, amb: 0x161a24
    },
    flak: {      // 第 24 章 · 海岸防空阵地 黄昏空袭
      floor: [56, 58, 58], wall: 0x4c5054, low: 0x44484c, high: 0x3c4044,
      top: 0x101c2c, mid: 0x3a4a5e, bot: 0x9a7a5c,
      fog: 0x3a424c, fogD: 0.010,
      sun: 0xffb478, sunI: 0.9, hs: 0x6a7a90, hg: 0x22262a, hemiI: 0.72,
      strip: 0xffa040, amb: 0x22262c
    },
    beach: {     // 第 25 章 · 诺曼底悬崖高地 清晨
      floor: [162, 148, 120], wall: 0x8c8474, low: 0x80786a, high: 0x746c5e,
      top: 0x2a3644, mid: 0x8a95a0, bot: 0xc8c0b0,
      fog: 0xa8acb0, fogD: 0.009,
      sun: 0xffe8c8, sunI: 1.12, hs: 0xb8c4d2, hg: 0x5a5a52, hemiI: 0.74,
      strip: 0xffc060, amb: 0x2a2c28
    }
  };

  /* ---------------- 颜色与画布工具 ---------------- */
  function hexLinCss(hex, mul) {
    var c = new THREE.Color(hex);
    var k = mul === undefined ? 1 : mul;
    return 'rgb(' + Math.min(255, Math.round(c.r * 255 * k)) + ',' + Math.min(255, Math.round(c.g * 255 * k)) + ',' + Math.min(255, Math.round(c.b * 255 * k)) + ')';
  }

  function mixHex(h1, h2, t) {
    var a = (h1 >> 16) & 255, b = (h1 >> 8) & 255, c = h1 & 255;
    var d = (h2 >> 16) & 255, e = (h2 >> 8) & 255, f = h2 & 255;
    var r = Math.round(a + (d - a) * t), g = Math.round(b + (e - b) * t), bl = Math.round(c + (f - c) * t);
    return (r << 16) | (g << 8) | bl;
  }

  function ctex(b, k, w, h, draw, repeat) {
    if (b._tex[k]) return b._tex[k];
    var cv = document.createElement('canvas');
    cv.width = w; cv.height = h;
    draw(cv.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(cv);
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = 4;
    b._tex[k] = t;
    return t;
  }

  function smat(b, k, color, opt) {
    var mk = 's:' + k;
    if (!b._mat[mk]) {
      b._mat[mk] = new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.8, metalness: 0.25, flatShading: true }, opt || {}));
    }
    return b._mat[mk];
  }

  function bmat(b, k, color, opt) {
    var mk = 'b:' + k;
    if (!b._mat[mk]) b._mat[mk] = new THREE.MeshBasicMaterial(Object.assign({ color: color }, opt || {}));
    return b._mat[mk];
  }

  /* ---------------- 地面与墙面纹理 ---------------- */
  function floorTexture(b, theme, kind) {
    var key = 'floor_' + kind;
    if (b._tex[key]) return b._tex[key];
    return ctex(b, key, 256, 256, function (g, W, H) {
      var f = theme.floor;
      g.fillStyle = 'rgb(' + f[0] + ',' + f[1] + ',' + f[2] + ')';
      g.fillRect(0, 0, W, H);
      for (var i = 0; i < 4200; i++) {
        var v = 0.72 + b.rng() * 0.5;
        g.fillStyle = 'rgba(' + Math.floor(f[0] * v) + ',' + Math.floor(f[1] * v) + ',' + Math.floor(f[2] * v) + ',0.6)';
        var s = 1 + b.rng() * 4;
        g.fillRect(b.rng() * W, b.rng() * H, s, s);
      }
      // 板缝
      g.strokeStyle = 'rgba(0,0,0,0.18)';
      g.lineWidth = 1.5;
      for (var k = 0; k <= 4; k++) {
        g.beginPath(); g.moveTo(k * 64, 0); g.lineTo(k * 64, 256); g.stroke();
        g.beginPath(); g.moveTo(0, k * 64); g.lineTo(256, k * 64); g.stroke();
      }
      // 主题细节（全部压暗或细线，绝不提亮雪地）
      if (kind === 'frozen') {
        // 风吹雪棱与冰壳斑纹：蓝灰层次，绝不添加纯白高光
        for (var w0 = 0; w0 < 28; w0++) {
          var sx0 = b.rng() * 256, sy0 = b.rng() * 256, sw = 18 + b.rng() * 46, sh = 2 + b.rng() * 5;
          g.fillStyle = w0 % 2 ? 'rgba(118,144,168,0.26)' : 'rgba(134,158,182,0.2)';
          g.beginPath(); g.ellipse(sx0, sy0, sw * 0.5, sh, -0.25, 0, Math.PI * 2); g.fill();
        }
        g.strokeStyle = 'rgba(86,114,140,0.36)';
        g.lineWidth = 1.2;
        for (var c1 = 0; c1 < 34; c1++) {
          var x1 = b.rng() * 256, y1 = b.rng() * 256;
          g.beginPath(); g.moveTo(x1, y1);
          g.lineTo(x1 + (b.rng() - 0.5) * 46, y1 + (b.rng() - 0.5) * 46);
          g.lineTo(x1 + (b.rng() - 0.5) * 70, y1 + (b.rng() - 0.5) * 70);
          g.stroke();
        }
        for (var w1 = 0; w1 < 14; w1++) {
          g.strokeStyle = 'rgba(98,124,148,0.3)';
          g.lineWidth = 3.5;
          var wx = b.rng() * 256;
          g.beginPath(); g.moveTo(wx, 0); g.bezierCurveTo(wx + 18, 80, wx - 18, 170, wx + 8, 256); g.stroke();
        }
      } else if (kind === 'quarry') {
        // 风成沙纹斑块与较深车辙、砾石，增强近景颗粒感
        for (var d0 = 0; d0 < 18; d0++) {
          var dx0 = b.rng() * 256, dy0 = b.rng() * 256, dr = 14 + b.rng() * 30;
          var drg = g.createRadialGradient(dx0, dy0, 2, dx0, dy0, dr);
          drg.addColorStop(0, 'rgba(92,70,44,0.34)'); drg.addColorStop(1, 'rgba(92,70,44,0)');
          g.fillStyle = drg; g.beginPath(); g.arc(dx0, dy0, dr, 0, 6.3); g.fill();
        }
        g.strokeStyle = 'rgba(88,66,40,0.34)';
        g.lineWidth = 5;
        for (var s1 = 0; s1 < 10; s1++) {
          var sy = b.rng() * 256;
          g.beginPath(); g.moveTo(0, sy); g.bezierCurveTo(80, sy + 12, 170, sy - 12, 256, sy + 4); g.stroke();
        }
        g.strokeStyle = 'rgba(188,160,114,0.3)';
        g.lineWidth = 1.5;
        for (var r1 = 0; r1 < 30; r1++) {
          var ry0 = b.rng() * 256;
          g.beginPath(); g.moveTo(0, ry0); g.bezierCurveTo(90, ry0 + 10, 170, ry0 - 10, 256, ry0); g.stroke();
        }
        g.fillStyle = 'rgba(72,54,34,0.55)';
        for (var p1 = 0; p1 < 160; p1++) {
          g.beginPath(); g.arc(b.rng() * 256, b.rng() * 256, 1 + b.rng() * 2.6, 0, 6.3); g.fill();
        }
      } else if (kind === 'hub' || kind === 'archive') {
        // 积水暗斑与细排水缝
        for (var w2 = 0; w2 < 10; w2++) {
          var px = b.rng() * 256, py = b.rng() * 256, r = 12 + b.rng() * 28;
          var rg = g.createRadialGradient(px, py, 2, px, py, r);
          rg.addColorStop(0, 'rgba(4,8,14,0.42)');
          rg.addColorStop(1, 'rgba(4,8,14,0)');
          g.fillStyle = rg;
          g.beginPath(); g.arc(px, py, r, 0, 6.3); g.fill();
        }
        if (kind === 'archive') {
          g.strokeStyle = 'rgba(150,138,70,0.28)';
          g.lineWidth = 2;
          g.strokeRect(4, 4, 120, 120);
          g.strokeRect(132, 132, 120, 120);
        }
      } else if (kind === 'foundry') {
        g.fillStyle = 'rgba(10,6,4,0.4)';
        for (var a1 = 0; a1 < 30; a1++) {
          g.beginPath(); g.arc(b.rng() * 256, b.rng() * 256, 3 + b.rng() * 10, 0, 6.3); g.fill();
        }
        g.strokeStyle = 'rgba(180,64,20,0.22)';
        g.lineWidth = 1;
        for (var l1 = 0; l1 < 14; l1++) {
          var lx = b.rng() * 256, ly = b.rng() * 256;
          g.beginPath(); g.moveTo(lx, ly); g.lineTo(lx + (b.rng() - 0.5) * 30, ly + (b.rng() - 0.5) * 30); g.stroke();
        }
      } else if (kind === 'throne') {
        g.strokeStyle = 'rgba(150,170,200,0.13)';
        g.lineWidth = 1;
        g.strokeRect(8, 8, 112, 112); g.strokeRect(136, 8, 112, 112);
        g.strokeRect(8, 136, 112, 112); g.strokeRect(136, 136, 112, 112);
        g.fillStyle = 'rgba(190,200,220,0.2)';
        [[12, 12], [116, 12], [12, 116], [116, 116]].forEach(function (p) {
          g.fillRect(p[0] - 1, p[1] - 1, 3, 3);
        });
      } else if (kind === 'outpost') {
        // 轮胎印与油污
        g.strokeStyle = 'rgba(12,14,16,0.24)';
        g.lineWidth = 7;
        for (var t1 = 0; t1 < 4; t1++) {
          var tx = 40 + t1 * 56;
          g.beginPath(); g.moveTo(tx, 0); g.lineTo(tx + 20, 256); g.stroke();
        }
        for (var o1 = 0; o1 < 8; o1++) {
          var ox = b.rng() * 256, oy = b.rng() * 256, or2 = 8 + b.rng() * 18;
          var org = g.createRadialGradient(ox, oy, 1, ox, oy, or2);
          org.addColorStop(0, 'rgba(8,10,10,0.45)'); org.addColorStop(1, 'rgba(8,10,10,0)');
          g.fillStyle = org; g.beginPath(); g.arc(ox, oy, or2, 0, 6.3); g.fill();
        }
      } else if (kind === 'rescue') {
        g.strokeStyle = 'rgba(24,18,16,0.3)';
        for (var r1 = 0; r1 < 26; r1++) {
          var rx = b.rng() * 256, ry = b.rng() * 256;
          g.lineWidth = 1 + b.rng();
          g.beginPath(); g.moveTo(rx, ry); g.lineTo(rx + (b.rng() - 0.5) * 40, ry + (b.rng() - 0.5) * 40); g.stroke();
        }
      }
    }, true);
  }

  function wallTexture(b, kind, baseHex, style) {
    var k = 'wall_' + kind + '_' + style;
    var W = 256, H = style === 'low' ? 128 : 256;
    return ctex(b, k, W, H, function (g) {
      g.fillStyle = hexLinCss(baseHex, 1.0);
      g.fillRect(0, 0, W, H);
      // 轻微板面明暗差
      var cols = style === 'low' ? 4 : 4, rows = style === 'low' ? 1 : 3;
      var cw = W / cols, rh = H / rows;
      for (var y = 0; y < rows; y++) {
        for (var x = 0; x < cols; x++) {
          var v = 0.92 + b.rng() * 0.14;
          g.fillStyle = hexLinCss(baseHex, v);
          g.fillRect(x * cw + 2, y * rh + 2, cw - 4, rh - 4);
          // 压边高光细线
          g.fillStyle = hexLinCss(baseHex, 1.3);
          g.fillRect(x * cw + 2, y * rh + 2, cw - 4, 1);
          // 铆钉
          g.fillStyle = hexLinCss(baseHex, 1.45);
          [[7, 7], [cw - 7, 7], [7, rh - 7], [cw - 7, rh - 7]].forEach(function (p) {
            g.beginPath(); g.arc(x * cw + p[0], y * rh + p[1], 1.6, 0, 6.3); g.fill();
          });
        }
      }
      // 横向管线槽 / 腰线
      g.fillStyle = hexLinCss(baseHex, 0.62);
      g.fillRect(0, Math.floor(H * 0.72), W, 4);
      g.fillStyle = hexLinCss(baseHex, 1.25);
      g.fillRect(0, Math.floor(H * 0.72) - 2, W, 1);
      // 通风百叶小块
      if (style !== 'low') {
        for (var v2 = 0; v2 < 2; v2++) {
          var vx = 22 + v2 * 128, vy = 34;
          g.fillStyle = hexLinCss(baseHex, 0.5);
          g.fillRect(vx, vy, 30, 22);
          g.fillStyle = hexLinCss(baseHex, 0.95);
          for (var s = 0; s < 5; s++) g.fillRect(vx + 2, vy + 2 + s * 4, 26, 1);
        }
      }
      // 底部污渍与警示带
      for (var i = 0; i < 60; i++) {
        var px = b.rng() * W, py = b.rng() * H, r = 4 + b.rng() * 20;
        var rg = g.createRadialGradient(px, py, 0, px, py, r);
        rg.addColorStop(0, 'rgba(0,0,0,' + (0.05 + b.rng() * 0.14) + ')');
        rg.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = rg; g.beginPath(); g.arc(px, py, r, 0, 6.3); g.fill();
      }
      if (style === 'low') {
        // 矮掩体顶部警示斜纹
        for (var d = 0; d < 32; d++) {
          g.fillStyle = d % 2 === 0 ? 'rgba(180,140,40,0.5)' : 'rgba(20,20,20,0.5)';
          g.beginPath();
          g.moveTo(d * 8, 0); g.lineTo(d * 8 + 8, 0); g.lineTo(d * 8 - 4, 10); g.lineTo(d * 8 - 12, 10);
          g.closePath(); g.fill();
        }
      } else {
        // 底部踢脚暗带
        g.fillStyle = 'rgba(8,10,12,0.35)';
        g.fillRect(0, H - 16, W, 16);
        g.fillStyle = 'rgba(190,150,50,0.32)';
        g.fillRect(0, H - 18, W, 2);
      }
    }, true);
  }

  function highriseTexture(b) {
    return ctex(b, 'highrise_hub', 256, 512, function (g) {
      g.fillStyle = hexLinCss(0x2a3246, 1.0);
      g.fillRect(0, 0, 256, 512);
      // 楼层线
      for (var f = 0; f < 4; f++) {
        var y0 = f * 128;
        g.fillStyle = hexLinCss(0x1e2536, 1.0);
        g.fillRect(0, y0, 256, 8);
        // 每两层 3 列窗
        for (var c = 0; c < 3; c++) {
          var wx = 14 + c * 80, wy = y0 + 22;
          // 窗框
          g.fillStyle = hexLinCss(0x1b2230, 1.2);
          g.fillRect(wx - 3, wy - 3, 58, 86);
          var r = b.rng();
          if (r < 0.38) {
            var palette = ['#c83c9a', '#20c8f0', '#f0a43a', '#7a4af0'];
            var col = palette[Math.floor(b.rng() * palette.length)];
            g.fillStyle = col;
            g.globalAlpha = 0.85;
            g.fillRect(wx, wy, 52, 80);
            g.globalAlpha = 1;
            g.fillStyle = 'rgba(0,0,0,0.35)';
            g.fillRect(wx + 24, wy, 3, 80);
          } else {
            g.fillStyle = '#0b101c';
            g.fillRect(wx, wy, 52, 80);
            g.fillStyle = 'rgba(120,150,200,0.06)';
            g.fillRect(wx, wy, 52, 16);
          }
        }
      }
    }, true);
  }

  function containerTexture(b) {
    return ctex(b, 'container_gray', 256, 256, function (g) {
      // 高对比灰度波纹 + 上下边梁 + 角件，用 instanceColor 上漆（浓雾中也能看清波纹）
      g.fillStyle = '#dcdcdc';
      g.fillRect(0, 0, 256, 256);
      for (var x = 0; x < 256; x += 12) {
        g.fillStyle = '#6e6e6e';
        g.fillRect(x, 14, 5, 228);
        g.fillStyle = '#f4f4f4';
        g.fillRect(x + 5, 14, 4, 228);
      }
      // 上下横梁（深色厚梁）
      g.fillStyle = '#525252';
      g.fillRect(0, 0, 256, 15);
      g.fillRect(0, 241, 256, 15);
      g.fillStyle = '#f0f0f0';
      g.fillRect(0, 15, 256, 3);
      // 角件暗块
      g.fillStyle = '#5c5c5c';
      [[2, 2], [232, 2], [2, 234], [232, 234]].forEach(function (p) { g.fillRect(p[0], p[1], 22, 20); });
      // 喷绘编号与锈迹
      g.fillStyle = 'rgba(30,30,30,0.65)';
      g.font = 'bold 18px monospace';
      g.fillText('ABYSS-09', 18, 44);
      g.font = '12px monospace';
      g.fillText('MAX GROSS 30480', 18, 62);
      for (var i = 0; i < 26; i++) {
        g.fillStyle = 'rgba(50,35,25,' + (0.08 + b.rng() * 0.2) + ')';
        g.fillRect(b.rng() * 250, b.rng() * 230, 2 + b.rng() * 6, 8 + b.rng() * 40);
      }
    }, false);
  }

  /* ---------------- 基础构建 ---------------- */
  function makeSky(theme) {
    // 圆心放在地图中心 (70.4, 0, 54.4)，半径 130：相机（距中心 ≤85m）始终在球内，且球面距相机最远约 215m < camera.far(220)
    var sky = new THREE.Mesh(
      new THREE.SphereGeometry(130, 32, 20),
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
    sky.position.set(MW * CELL / 2, 0, MH * CELL / 2);
    return sky;
  }

  var SEEDS = {
    outpost: 201, frozen: 302, quarry: 403, hub: 504, throne: 605,
    foundry: 706, archive: 807, rescue: 908,
    relay: 1009, plant: 1110, cable: 1211, hermes: 1312,
    echo: 1413, vault: 1514, downlink: 1615, hearth: 1716,
    covert: 1817, silent: 1918, grid: 2019, overwatch: 2120, runway: 2221, citadel: 2322,
    flak: 2424, beach: 2525
  };

  function base(themeKey) {
    var theme = THEMES[themeKey];
    var group = new THREE.Group();
    var solid = new Uint8Array(MW * MH);
    var colliders = [];

    // 边界高墙
    for (var y = 0; y < MH; y++) {
      for (var x = 0; x < MW; x++) {
        if (x < 2 || y < 2 || x > MW - 3 || y > MH - 3) solid[idx(x, y)] = 1;
      }
    }

    var b = {
      theme: theme, themeKey: themeKey, group: group, solid: solid, colliders: colliders,
      sky: null, sun: null, time: 0, rng: makeRng(SEEDS[themeKey] || 777),
      _tex: {}, _mat: {}, _ticks: [], _doors: [], _crateDefs: [], _occupied: {}, _coverCells: []
    };
    b._boxGeo = new THREE.BoxGeometry(1, 1, 1);
    b.ambientTick = function (dt) {
      b.time += dt;
      for (var i = 0; i < b._ticks.length; i++) b._ticks[i](dt, b.time);
    };

    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(MW * CELL, MH * CELL),
      new THREE.MeshStandardMaterial({ map: floorTexture(b, theme, themeKey), roughness: 0.95, metalness: 0.05 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.set(MW * CELL / 2, 0, MH * CELL / 2);
    floor.receiveShadow = true;
    group.add(floor);
    colliders.push(floor);

    var sky = makeSky(theme);
    b.sky = sky;
    group.add(sky);

    group.add(new THREE.HemisphereLight(theme.hs, theme.hg, theme.hemiI));
    var sun = new THREE.DirectionalLight(theme.sun, theme.sunI);
    sun.position.set(60, 90, 30);
    sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    sun.shadow.camera.left = -90; sun.shadow.camera.right = 90;
    sun.shadow.camera.top = 90; sun.shadow.camera.bottom = -90;
    sun.shadow.camera.far = 300;
    sun.shadow.bias = -0.0012;
    sun.target.position.set(MW * CELL / 2, 0, MH * CELL / 2);
    group.add(sun); group.add(sun.target); b.sun = sun;
    group.add(new THREE.AmbientLight(theme.amb, 0.85));

    return b;
  }

  function rect(b, x, y, w, h, v) {
    for (var yy = y; yy < y + h; yy++) {
      for (var xx = x; xx < x + w; xx++) {
        if (xx < 0 || yy < 0 || xx >= MW || yy >= MH) continue;
        b.solid[idx(xx, yy)] = v;
      }
    }
  }

  // 空心房间（墙 1），门：n/s/w/e，可组合如 'nsew'、'se'；label 可选门楣标牌
  function room(b, x, y, w, h, door, label) {
    for (var yy = y; yy < y + h; yy++) {
      for (var xx = x; xx < x + w; xx++) {
        if (xx === x || xx === x + w - 1 || yy === y || yy === y + h - 1) b.solid[idx(xx, yy)] = 1;
      }
    }
    door = door || '';
    var mx = x + Math.floor(w / 2), my = y + Math.floor(h / 2);
    function addDoor(cells, nx, nz, tag) {
      cells.forEach(function (c) { b.solid[idx(c[0], c[1])] = 0; });
      b._doors.push({ cells: cells, nx: nx, nz: nz, label: tag ? label : null });
    }
    if (door.indexOf('n') >= 0) addDoor([[mx - 1, y], [mx, y]], 0, -1, true);
    if (door.indexOf('s') >= 0) addDoor([[mx, y + h - 1], [mx + 1, y + h - 1]], 0, 1, true);
    if (door.indexOf('w') >= 0) addDoor([[x, my - 1], [x, my]], -1, 0, false);
    if (door.indexOf('e') >= 0) addDoor([[x + w - 1, my - 1], [x + w - 1, my]], 1, 0, false);
    b._roomBox = b._roomBox || [];
    b._roomBox.push({ x: x, y: y, w: w, h: h, label: label });
  }

  function pt(cx, cy) { var p = cc(cx, cy); return { x: p.x, z: p.z }; }

  function buildWalls(b) {
    var buckets = { 1: [], 2: [], 3: [], 6: [] };
    for (var y = 0; y < MH; y++) {
      for (var x = 0; x < MW; x++) {
        var v = b.solid[idx(x, y)];
        if (buckets[v]) buckets[v].push([x, y]);
      }
    }
    var isFrozen = b.themeKey === 'frozen';
    var defs = [
      { v: 1, h: 4.4, material: new THREE.MeshStandardMaterial({ map: wallTexture(b, b.themeKey, b.theme.wall, 'high'), roughness: 0.85, metalness: 0.2 }) },
      { v: 2, h: 1.15, material: new THREE.MeshStandardMaterial({ map: wallTexture(b, b.themeKey, b.theme.low, 'low'), roughness: 0.88, metalness: 0.16 }) },
      { v: 3, h: 11, material: new THREE.MeshStandardMaterial({ map: b.themeKey === 'hub' ? highriseTexture(b) : wallTexture(b, b.themeKey, b.theme.high, 'high'), roughness: 0.8, metalness: 0.2, emissive: b.themeKey === 'hub' ? 0xffffff : 0x000000, emissiveMap: b.themeKey === 'hub' ? highriseTexture(b) : null, emissiveIntensity: b.themeKey === 'hub' ? 0.6 : 0 }) },
      { v: 6, h: 4.4, material: new THREE.MeshStandardMaterial({ map: containerTexture(b), roughness: 0.78, metalness: 0.32 }) }
    ];
    var CONT_COLORS = [0x7c3a30, 0x2c646c, 0x445c70, 0x526042, 0x8a6430];
    defs.forEach(function (d) {
      var cells = buckets[d.v];
      if (!cells.length) return;
      var geo = new THREE.BoxGeometry(CELL, d.h, CELL);
      geo.translate(0, d.h / 2, 0);
      var im = new THREE.InstancedMesh(geo, d.material, cells.length);
      im.castShadow = true; im.receiveShadow = true;
      var m4 = new THREE.Matrix4();
      cells.forEach(function (c, i) {
        m4.makeTranslation((c[0] + 0.5) * CELL, 0, (c[1] + 0.5) * CELL);
        im.setMatrixAt(i, m4);
        if (d.v === 6) {
          im.setColorAt(i, new THREE.Color(CONT_COLORS[(c[0] * 7 + c[1] * 3) % CONT_COLORS.length]));
        }
      });
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      b.group.add(im);
      b.colliders.push(im);
    });

    // 墙顶压顶（齐平侧包边，顶面不超过 4.4m 原墙顶，确保 4.6m 运镜机位安全；雪地用浅蓝灰非自发光材质）
    if (buckets[1].length || (isFrozen && buckets[2].length)) {
      var capH = isFrozen ? 0.22 : 0.2;
      var capList = [];
      buckets[1].forEach(function (c) { capList.push({ x: (c[0] + 0.5) * CELL, y: 4.4 - capH / 2, z: (c[1] + 0.5) * CELL, w: CELL + 0.08, h: capH, d: CELL + 0.08 }); });
      if (isFrozen) {
        buckets[2].forEach(function (c) { capList.push({ x: (c[0] + 0.5) * CELL, y: 1.15 - 0.07, z: (c[1] + 0.5) * CELL, w: CELL + 0.06, h: 0.14, d: CELL + 0.06 }); });
      }
      var capMat = isFrozen
        ? new THREE.MeshStandardMaterial({ color: 0x9cb4c8, roughness: 0.95, metalness: 0.02 })
        : new THREE.MeshStandardMaterial({ color: mixHex(b.theme.wall, 0x101418, 0.45), roughness: 0.7, metalness: 0.35 });
      instBoxes(b, capList, capMat, true);
    }
  }

  /* ---------------- 基础几何工具 ---------------- */
  function mat(color, opt) {
    return new THREE.MeshStandardMaterial(Object.assign({ color: color, roughness: 0.8, metalness: 0.3, flatShading: true }, opt || {}));
  }
  function glow(color) { return new THREE.MeshBasicMaterial({ color: color }); }
  function box(parent, w, h, d, material, x, y, z) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    m.castShadow = true; m.receiveShadow = true;
    parent.add(m);
    return m;
  }
  function cyl(parent, rt, rb, h, material, x, y, z, seg) {
    var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 8), material);
    m.position.set(x, y, z);
    m.castShadow = true;
    parent.add(m);
    return m;
  }

  // 批量小方盒 InstancedMesh（item: {x,y,z,w,h,d,ry,rx,rz}）
  function instBoxes(b, list, material, shadow, parent) {
    if (!list.length) return null;
    var im = new THREE.InstancedMesh(b._boxGeo, material, list.length);
    im.castShadow = !!shadow;
    im.receiveShadow = true;
    var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), s = new THREE.Vector3(), p = new THREE.Vector3();
    list.forEach(function (it, i) {
      e.set(it.rx || 0, it.ry || 0, it.rz || 0, 'YXZ');
      q.setFromEuler(e);
      p.set(it.x, it.y, it.z);
      s.set(it.w, it.h, it.d);
      m4.compose(p, q, s);
      im.setMatrixAt(i, m4);
    });
    im.instanceMatrix.needsUpdate = true;
    (parent || b.group).add(im);
    return im;
  }

  // 光池渐变纹理与光池贴片
  function poolTex(b) {
    return ctex(b, 'radial_pool', 128, 128, function (g) {
      var rg = g.createRadialGradient(64, 64, 2, 64, 64, 64);
      rg.addColorStop(0, 'rgba(255,255,255,0.55)');
      rg.addColorStop(0.28, 'rgba(255,255,255,0.30)');
      rg.addColorStop(0.62, 'rgba(255,255,255,0.10)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; g.fillRect(0, 0, 128, 128);
    }, false);
  }

  function lightPool(b, x, z, color, radius, opacity, additive, y) {
    var m = new THREE.Mesh(
      new THREE.PlaneGeometry(radius * 2, radius * 2),
      new THREE.MeshBasicMaterial({
        map: poolTex(b), color: color, transparent: true, opacity: opacity,
        depthWrite: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending
      })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y || 0.025, z);
    m.renderOrder = 2;
    b.group.add(m);
    return m;
  }

  function dotTex(b) {
    return ctex(b, 'soft_dot', 64, 64, function (g) {
      var rg = g.createRadialGradient(32, 32, 1, 32, 32, 32);
      rg.addColorStop(0, 'rgba(255,255,255,1)');
      rg.addColorStop(0.45, 'rgba(255,255,255,0.55)');
      rg.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    }, false);
  }

  function makeParticles(b, count, color, size, opacity, spawnFn, stepFn) {
    var pos = new Float32Array(count * 3);
    var data = [];
    for (var i = 0; i < count; i++) {
      var d = spawnFn(true);
      data.push(d);
      pos[i * 3] = d.x; pos[i * 3 + 1] = d.y; pos[i * 3 + 2] = d.z;
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var m = new THREE.Points(geo, new THREE.PointsMaterial({
      color: color, size: size, map: dotTex(b), transparent: true, opacity: opacity,
      depthWrite: false, sizeAttenuation: true
    }));
    m.frustumCulled = false;
    b.group.add(m);
    b._ticks.push(function (dt, t) {
      for (var i = 0; i < count; i++) {
        var d = data[i];
        stepFn(d, dt, t);
        if (d.y < -0.2 || d.y > 22 || d.dead) {
          var nd = spawnFn(false);
          data[i] = nd;
          pos[i * 3] = nd.x; pos[i * 3 + 1] = nd.y; pos[i * 3 + 2] = nd.z;
          continue;
        }
        pos[i * 3] = d.x; pos[i * 3 + 1] = d.y; pos[i * 3 + 2] = d.z;
      }
      geo.attributes.position.needsUpdate = true;
    });
    return m;
  }

  function makeRain(b, count, color, opacity) {
    var pos = new Float32Array(count * 6);
    var drops = [];
    for (var i = 0; i < count; i++) {
      drops.push({ x: 4 + b.rng() * (MW * CELL - 8), y: b.rng() * 18, z: 4 + b.rng() * (MH * CELL - 8), v: 15 + b.rng() * 7 });
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var lines = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false }));
    lines.frustumCulled = false;
    b.group.add(lines);
    b._ticks.push(function (dt) {
      for (var i = 0; i < count; i++) {
        var d = drops[i];
        d.y -= d.v * dt;
        d.x -= d.v * 0.14 * dt;
        if (d.y < 0.1) { d.y = 14 + b.rng() * 6; d.x = 4 + b.rng() * (MW * CELL - 8); d.z = 4 + b.rng() * (MH * CELL - 8); }
        var k = i * 6;
        pos[k] = d.x; pos[k + 1] = d.y; pos[k + 2] = d.z;
        pos[k + 3] = d.x + 0.1; pos[k + 4] = d.y + 0.85; pos[k + 5] = d.z;
      }
      geo.attributes.position.needsUpdate = true;
    });
  }

  // 标牌（支持中文 canvas 纹理）
  function makeSign(b, text, sub, x, y, z, ry, w, h, bgCss, fgCss) {
    var texKey = 'sign_' + text + '_' + (sub || '');
    var tex = ctex(b, texKey, 512, 128, function (g) {
      g.fillStyle = bgCss || '#16242c'; g.fillRect(0, 0, 512, 128);
      g.strokeStyle = fgCss || '#7ae8d8'; g.lineWidth = 6; g.strokeRect(5, 5, 502, 118);
      g.fillStyle = fgCss || '#7ae8d8';
      g.font = 'bold 48px "PingFang SC", "Microsoft YaHei", sans-serif';
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.fillText(text, 256, sub ? 50 : 64, 470);
      if (sub) {
        g.font = '22px monospace';
        g.fillText(sub, 256, 98, 470);
      }
    }, false);
    var m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, h),
      new THREE.MeshBasicMaterial({ map: tex })
    );
    m.position.set(x, y, z);
    m.rotation.y = ry;
    b.group.add(m);
    return m;
  }

  function crate(b, cx, cy, color) {
    b._crateDefs.push({ cx: cx, cy: cy, color: color || 0x3a4440 });
  }

  function lampPost(b, cx, cy, color) {
    var p = cc(cx, cy);
    cyl(b.group, 0.08, 0.1, 4.2, mat(0x2a3238), p.x, 2.1, p.z);
    box(b.group, 0.7, 0.14, 0.4, glow(color), p.x, 4.2, p.z);
    // 灯帽底座
    box(b.group, 0.24, 0.35, 0.24, mat(0x242c32), p.x, 0.17, p.z);
    // 地面光池与柔和光晕（不加 PointLight）
    var isFrozen = b.themeKey === 'frozen';
    lightPool(b, p.x, p.z, color, isFrozen ? 5.2 : 7.2, isFrozen ? 0.16 : 0.22, !isFrozen, 0.028);
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: poolTex(b), color: color, transparent: true, opacity: isFrozen ? 0.15 : 0.26, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(2.2, 2.2, 1);
    halo.position.set(p.x, 4.2, p.z);
    b.group.add(halo);
    var l = new THREE.PointLight(color, 1.4, 16, 2);
    l.position.set(p.x, 4.0, p.z);
    b.group.add(l);
  }

  /* ============================================================
     第三轮：地面陈设道具库（纯视觉：不写 solid、不推 colliders）
     ============================================================ */
  function propMat(b, k, color, opt) {
    return smat(b, 'prop_' + k, color, opt);
  }

  // 任务点安全距离锚点表（设备、收集点、幸存者、安全区、撤离点、出生点、刷怪点、波次点）
  function collectAnchors(ret) {
    var list = [];
    function push(x, z) {
      if (typeof x === 'number' && typeof z === 'number' && isFinite(x) && isFinite(z)) list.push([x, z]);
    }
    ['devices', 'targets', 'collectPoints', 'survivorPoints', 'safeZones'].forEach(function (k) {
      var o = ret[k];
      if (!o) return;
      for (var n in o) { if (o[n]) push(o[n].x, o[n].z); }
    });
    if (ret.extract) push(ret.extract.x, ret.extract.z);
    if (ret.start) push(ret.start.x, ret.start.z);
    (ret.spawns || []).forEach(function (s) { var q = cc(s[1], s[2]); push(q.x, q.z); });
    (ret.waveSpots || []).forEach(function (s) { var q = cc(s[0], s[1]); push(q.x, q.z); });
    (ret.paths || []).forEach(function (p) { push(p.x, p.z); });
    return list;
  }

  // 落位校验：所在格必须为地板、位于边界内侧、且与全部任务锚点保持安全距离
  function freeAt(b, x, z, padTask) {
    var c = cellOf(x, z);
    if (c[0] < 3 || c[1] < 3 || c[0] >= MW - 3 || c[1] >= MH - 3) return false;
    if (b.solid[idx(c[0], c[1])] !== 0) return false;
    var list = b._taskPts || [];
    var pd = padTask === undefined ? 3.4 : padTask;
    for (var i = 0; i < list.length; i++) {
      var dx = x - list[i][0], dz = z - list[i][1];
      if (dx * dx + dz * dz < pd * pd) return false;
    }
    return true;
  }

  function oilDrum(b, x, z, ry, color, fallen) {
    var dm = propMat(b, 'drum' + color.toString(16), color, { roughness: 0.72, metalness: 0.42 });
    var hoopM = propMat(b, 'drumHoop', 0x24282a, { roughness: 0.5, metalness: 0.7 });
    var g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    if (fallen) {
      var d = cyl(g, 0.29, 0.29, 0.86, dm, 0, 0.3, 0, 10);
      d.rotation.z = Math.PI / 2;
      [-0.22, 0.22].forEach(function (o) {
        var h = cyl(g, 0.3, 0.3, 0.06, hoopM, o, 0.3, 0, 10);
        h.rotation.z = Math.PI / 2;
      });
    } else {
      cyl(g, 0.29, 0.29, 0.86, dm, 0, 0.43, 0, 10);
      cyl(g, 0.3, 0.3, 0.06, hoopM, 0, 0.66, 0, 10);
      cyl(g, 0.3, 0.3, 0.06, hoopM, 0, 0.22, 0, 10);
      cyl(g, 0.25, 0.28, 0.05, hoopM, 0, 0.87, 0, 10);
    }
    return g;
  }

  var DRUM_LAYOUT = [[-0.5, -0.42, 0.2], [0.46, -0.5, 0.9], [-0.3, 0.5, 1.7], [0.6, 0.44, 0.4], [0.04, 0.02, 1.1]];
  function drumGroup(b, cx, cy, n, color, fallen) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    for (var i = 0; i < n && i < DRUM_LAYOUT.length; i++) {
      var l = DRUM_LAYOUT[i];
      oilDrum(b, p.x + l[0] * 0.8, p.z + l[1] * 0.8, l[2], color, fallen && i === n - 1);
    }
  }

  function crateStack(b, cx, cy, ry, color) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var c1 = color || 0x4e4436;
    var wm = propMat(b, 'crateA' + c1.toString(16), c1, { roughness: 0.92, metalness: 0.04 });
    var wm2 = propMat(b, 'crateB' + c1.toString(16), mixHex(c1, 0x000000, 0.2), { roughness: 0.94, metalness: 0.04 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    box(g, 1.0, 0.6, 0.9, wm, -0.26, 0.36, 0.06);
    box(g, 0.9, 0.54, 0.84, wm2, 0.46, 0.33, -0.12);
    box(g, 0.78, 0.48, 0.68, wm, -0.16, 0.9, 0.04);
    box(g, 1.16, 0.07, 1.0, propMat(b, 'palletWood2', 0x5a4a34, { roughness: 0.92 }), -0.26, 0.035, 0.06);
  }

  function palletPile(b, cx, cy, ry, layers) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var wm = propMat(b, 'palletWood2', 0x5a4a34, { roughness: 0.92, metalness: 0.03 });
    var list = [];
    for (var k = 0; k < (layers || 3); k++) {
      var y = 0.06 + k * 0.19;
      var rot = (k % 2) * 0.1;
      for (var s = 0; s < 5; s++) list.push({ x: (s - 2) * 0.23, y: y, z: 0, w: 0.2, h: 0.07, d: 1.0, ry: rot });
      list.push({ x: 0, y: y - 0.075, z: -0.42, w: 1.04, h: 0.09, d: 0.13, ry: rot });
      list.push({ x: 0, y: y - 0.075, z: 0.42, w: 1.04, h: 0.09, d: 0.13, ry: rot });
      list.push({ x: 0, y: y - 0.075, z: 0, w: 1.04, h: 0.09, d: 0.13, ry: rot });
    }
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    instBoxes(b, list, wm, false, g);
  }

  function sandbagRow(b, cx, cy, ry, n, tone) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var t = tone || 0x6e644a;
    var m1 = propMat(b, 'sandA' + t.toString(16), t, { roughness: 0.97, metalness: 0.02 });
    var m2 = propMat(b, 'sandB' + t.toString(16), mixHex(t, 0x000000, 0.2), { roughness: 0.97, metalness: 0.02 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    for (var i = 0; i < n; i++) {
      var bx = -((n - 1) * 0.5) * 0.56 + i * 0.56;
      box(g, 0.54, 0.26, 0.86, i % 2 ? m1 : m2, bx, 0.14, 0);
      box(g, 0.54, 0.26, 0.78, i % 2 ? m2 : m1, bx + 0.13, 0.4, 0.03);
    }
  }

  function coneRow(b, cx, cy, ry, n, gap) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var cm = propMat(b, 'coneBody', 0xd06a24, { roughness: 0.78, metalness: 0.1 });
    var bm = propMat(b, 'coneBand2', 0xb8c4cc, { roughness: 0.6 });
    var baseM = propMat(b, 'coneBase', 0x2e3438, { roughness: 0.8, metalness: 0.4 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    var gg = gap || 0.92;
    for (var i = 0; i < n; i++) {
      var ox = -((n - 1) * 0.5) * gg + i * gg;
      var c = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.56, 8), cm);
      c.position.set(ox, 0.29, 0);
      c.castShadow = true;
      g.add(c);
      cyl(g, 0.112, 0.134, 0.075, bm, ox, 0.33, 0, 8);
      box(g, 0.42, 0.035, 0.42, baseM, ox, 0.018, 0);
    }
  }

  function tirePile(b, cx, cy, ry, n) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var tm = propMat(b, 'tire', 0x2b2f31, { roughness: 0.92, metalness: 0.08 });
    var rimM = propMat(b, 'tireRim', 0x5e6468, { roughness: 0.5, metalness: 0.7 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    for (var i = 0; i < n; i++) {
      var t = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 6, 14), tm);
      t.rotation.x = Math.PI / 2;
      t.rotation.z = (b.rng() - 0.5) * 0.24;
      t.position.set((b.rng() - 0.5) * 0.16, 0.16 + i * 0.28, (b.rng() - 0.5) * 0.16);
      t.castShadow = true;
      g.add(t);
    }
    var side = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.14, 6, 14), tm);
    side.position.set(0.62, 0.44, 0.12);
    side.castShadow = true;
    g.add(side);
    var rim = cyl(g, 0.24, 0.24, 0.06, rimM, 0.62, 0.44, 0.12, 10);
    rim.rotation.x = Math.PI / 2;
  }

  function pipePile(b, cx, cy, ry, n, len) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var pm = propMat(b, 'steelPipe', 0x6a6c68, { roughness: 0.55, metalness: 0.72 });
    var slM = propMat(b, 'pipeSleeper', 0x4a3a28, { roughness: 0.95 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    var L = len || 1.9;
    for (var i = 0; i < n; i++) {
      var col = i % 3, row = Math.floor(i / 3);
      var pipe = cyl(g, 0.15, 0.15, L, pm, -0.33 + col * 0.33, 0.17 + row * 0.29, 0, 8);
      pipe.rotation.x = Math.PI / 2;
    }
    box(g, 1.1, 0.14, 0.16, slM, 0, 0.07, L / 2 - 0.24);
    box(g, 1.1, 0.14, 0.16, slM, 0, 0.07, -L / 2 + 0.24);
  }

  function cableSpool(b, cx, cy, ry) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var dm = propMat(b, 'spoolWood', 0x6b5638, { roughness: 0.92 });
    var cm = propMat(b, 'spoolCable', 0x141618, { roughness: 0.9 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    [-0.34, 0.34].forEach(function (oz) {
      var d = cyl(g, 0.62, 0.62, 0.1, dm, 0, 0.62, oz, 12);
      d.rotation.x = Math.PI / 2;
    });
    var core = cyl(g, 0.4, 0.4, 0.68, cm, 0, 0.62, 0, 12);
    core.rotation.x = Math.PI / 2;
    box(g, 0.16, 0.32, 0.16, cm, 0.26, 0.1, 0.2);
  }

  function utilityBox(b, cx, cy, ry, color) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var col = color || 0x46524e;
    var bm = propMat(b, 'util' + col.toString(16), col, { roughness: 0.62, metalness: 0.45 });
    var trimM = propMat(b, 'utilTrim', 0x1e2428, { roughness: 0.6, metalness: 0.5 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    box(g, 0.9, 1.28, 0.56, bm, 0, 0.64, 0);
    box(g, 0.96, 0.1, 0.62, trimM, 0, 1.31, 0);
    for (var i = 0; i < 5; i++) box(g, 0.64, 0.05, 0.03, trimM, 0, 0.94 + i * 0.07, 0.29);
    box(g, 0.1, 0.1, 0.04, glow(0x5fe0a0), 0.28, 1.14, 0.29);
    box(g, 0.86, 0.09, 0.5, trimM, 0, 0.05, 0);
  }

  function hydrant(b, cx, cy) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var hm = propMat(b, 'hydrant', 0x9a3a24, { roughness: 0.7, metalness: 0.3 });
    var capM = propMat(b, 'hydrantCap', 0x74281a, { roughness: 0.8 });
    cyl(b.group, 0.16, 0.2, 0.6, hm, p.x, 0.32, p.z, 8);
    cyl(b.group, 0.2, 0.16, 0.1, capM, p.x, 0.66, p.z, 8);
    box(b.group, 0.5, 0.13, 0.13, hm, p.x, 0.44, p.z);
    cyl(b.group, 0.24, 0.24, 0.06, capM, p.x, 0.04, p.z, 8);
  }

  function trashBin(b, cx, cy, ry, color) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var col = color || 0x2c3a36;
    var bm = propMat(b, 'bin' + col.toString(16), col, { roughness: 0.75, metalness: 0.35 });
    var lidM = propMat(b, 'binLid', 0x1a2222, { roughness: 0.7, metalness: 0.4 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    cyl(g, 0.3, 0.26, 0.86, bm, 0, 0.43, 0, 10);
    cyl(g, 0.32, 0.32, 0.07, lidM, 0, 0.89, 0, 10);
    box(g, 0.14, 0.06, 0.3, lidM, 0.28, 0.62, 0);
  }

  function bench(b, cx, cy, ry) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var wm = propMat(b, 'benchWood', 0x5c4a34, { roughness: 0.9 });
    var mM = propMat(b, 'benchMetal', 0x2a3034, { roughness: 0.6, metalness: 0.55 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    for (var i = 0; i < 3; i++) box(g, 1.8, 0.06, 0.14, wm, 0, 0.46, -0.16 + i * 0.17);
    for (var k = 0; k < 2; k++) box(g, 1.8, 0.14, 0.05, wm, 0, 0.74 + k * 0.16, 0.22);
    [-0.72, 0.72].forEach(function (ox) {
      box(g, 0.08, 0.44, 0.5, mM, ox, 0.22, 0);
      box(g, 0.08, 0.5, 0.07, mM, ox, 0.78, 0.22);
    });
  }

  function barricade(b, cx, cy, ry) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var mM = propMat(b, 'barMetal', 0x53595c, { roughness: 0.6, metalness: 0.6 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    box(g, 1.9, 0.26, 0.08, mM, 0, 0.92, 0);
    box(g, 1.9, 0.14, 0.08, mM, 0, 0.5, 0);
    [-0.82, 0.82].forEach(function (ox) {
      var legA = box(g, 0.07, 1.05, 0.07, mM, ox, 0.52, -0.16);
      legA.rotation.x = 0.24;
      var legB = box(g, 0.07, 1.05, 0.07, mM, ox, 0.52, 0.16);
      legB.rotation.x = -0.24;
    });
    hazardStrip(b, 1.8, p.x, p.z, true);
    var hs = b.group.children[b.group.children.length - 1];
    hs.rotation.x = 0;
    hs.rotation.z = 0;
    hs.rotation.y = ry || 0;
    hs.position.y = 0.94;
  }

  function burnBarrel(b, cx, cy) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var dm = propMat(b, 'drumBurn', 0x3a3230, { roughness: 0.82, metalness: 0.3 });
    var hoopM = propMat(b, 'drumHoop', 0x24282a, { roughness: 0.5, metalness: 0.7 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    b.group.add(g);
    cyl(g, 0.32, 0.3, 0.86, dm, 0, 0.43, 0, 10);
    cyl(g, 0.33, 0.33, 0.06, hoopM, 0, 0.64, 0, 10);
    var ftex = ctex(b, 'flame_generic', 64, 128, function (g2) {
      g2.clearRect(0, 0, 64, 128);
      var rg = g2.createRadialGradient(32, 92, 3, 32, 84, 58);
      rg.addColorStop(0, 'rgba(255,226,150,0.8)');
      rg.addColorStop(0.34, 'rgba(255,158,58,0.66)');
      rg.addColorStop(0.7, 'rgba(214,84,18,0.26)');
      rg.addColorStop(1, 'rgba(150,38,0,0)');
      g2.fillStyle = rg;
      g2.beginPath(); g2.ellipse(32, 90, 21, 36, 0, 0, 6.3); g2.fill();
    }, false);
    var fm1 = new THREE.SpriteMaterial({
      map: ftex, transparent: true, depthWrite: false,
      blending: THREE.AdditiveBlending, opacity: 0.9
    });
    var f1 = new THREE.Sprite(fm1);
    f1.position.set(0, 1.16, 0);
    f1.scale.set(0.82, 1.15, 1);
    g.add(f1);
    var fm2 = fm1.clone();
    fm2.opacity = 0.7;
    var f2 = new THREE.Sprite(fm2);
    f2.position.set(0.02, 1.02, 0.02);
    f2.scale.set(0.46, 0.6, 1);
    g.add(f2);
    lightPool(b, p.x, p.z, 0xff8a3a, 4.4, 0.3, true, 0.03);
    b._ticks.push(function (dt, t) {
      var k = 0.9 + Math.sin(t * 9.1) * 0.1 + Math.sin(t * 17.3) * 0.05;
      f1.scale.set(0.82 * (2 - k), 1.15 * k, 1);
      f2.scale.set(0.46 * k, 0.6 * (2 - k), 1);
      fm1.opacity = 0.74 + Math.sin(t * 11.4) * 0.12;
    });
    makeParticles(b, 24, 0xffa04a, 0.16, 0.72,
      function (init) {
        return {
          x: p.x + (b.rng() - 0.5) * 0.36, y: init ? 1.0 + b.rng() * 0.8 : 1.0,
          z: p.z + (b.rng() - 0.5) * 0.36, vy: 0.9 + b.rng() * 0.8, ph: b.rng() * 6
        };
      },
      function (d, dt, t) {
        d.y += d.vy * dt;
        d.x += Math.sin(t * 3 + d.ph) * dt * 0.3;
        if (d.y > 3.4) d.dead = true;
      });
  }

  function railLine(b, x0, z0, x1, z1) {
    var dx = x1 - x0, dz = z1 - z0, len = Math.sqrt(dx * dx + dz * dz);
    if (len < 1.2) return;
    // 全线 8 点抽样校验，任一格不是地板就整段放弃
    for (var s = 0; s <= 8; s++) {
      var k = s / 8;
      if (!freeAt(b, x0 + dx * k, z0 + dz * k, 1.6)) return;
    }
    var g = new THREE.Group();
    g.position.set((x0 + x1) / 2, 0, (z0 + z1) / 2);
    g.rotation.y = Math.atan2(dx, dz);
    b.group.add(g);
    var tieM = propMat(b, 'railTie', 0x3a2e22, { roughness: 0.98 });
    var railM = propMat(b, 'railSteel', 0x6e7276, { roughness: 0.5, metalness: 0.8 });
    var ties = [];
    for (var t = -len / 2 + 0.45; t <= len / 2 - 0.2; t += 0.74) {
      ties.push({ x: 0, y: 0.06, z: t, w: 1.9, h: 0.1, d: 0.24 });
    }
    instBoxes(b, ties, tieM, false, g);
    [-0.56, 0.56].forEach(function (ox) { box(g, 0.1, 0.1, len, railM, ox, 0.16, 0); });
  }

  function bollardPair(b, c1, c2) {
    var p = cc(c1[0], c1[1]), q = cc(c2[0], c2[1]);
    if (!freeAt(b, p.x, p.z) || !freeAt(b, q.x, q.z)) return;
    var mM = propMat(b, 'bollard', 0x2c3638, { roughness: 0.65, metalness: 0.5 });
    [p, q].forEach(function (s) {
      cyl(b.group, 0.16, 0.19, 0.72, mM, s.x, 0.36, s.z, 8);
      cyl(b.group, 0.21, 0.21, 0.09, mM, s.x, 0.74, s.z, 8);
    });
    var dx = q.x - p.x, dz = q.z - p.z, len = Math.sqrt(dx * dx + dz * dz);
    var rope = box(b.group, 0.07, 0.07, len, propMat(b, 'moorRope', 0x4a4236, { roughness: 0.98 }), (p.x + q.x) / 2, 0.6, (p.z + q.z) / 2);
    rope.rotation.y = Math.atan2(dx, dz);
  }

  function floodLight(b, cx, cy, ry, color) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var mM = propMat(b, 'floodMast', 0x333b3c, { roughness: 0.7, metalness: 0.5 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    cyl(g, 0.055, 0.07, 2.7, mM, 0, 1.35, 0, 6);
    [[-0.34, -0.2], [0.34, -0.2], [0, 0.38]].forEach(function (l) {
      var leg = cyl(g, 0.04, 0.045, 1.05, mM, l[0], 0.5, l[1] * 1.6, 6);
      leg.rotation.z = -l[0] * 0.62;
      leg.rotation.x = l[1] * 0.5;
    });
    box(g, 0.62, 0.42, 0.24, mM, 0, 2.82, 0.06);
    box(g, 0.52, 0.32, 0.04, glow(color || 0xfff0cc), 0, 2.82, 0.2);
    var halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: poolTex(b), color: color || 0xfff0cc, transparent: true, opacity: 0.34,
      depthWrite: false, blending: THREE.AdditiveBlending
    }));
    halo.scale.set(2.6, 2.6, 1);
    halo.position.set(p.x, 2.82, p.z + 0.2);
    b.group.add(halo);
    lightPool(b, p.x, p.z, color || 0xffe0b0, 5.6, 0.2, true, 0.028);
  }

  function campCot(b, cx, cy, ry) {
    var p = cc(cx, cy);
    if (!freeAt(b, p.x, p.z)) return;
    var mM = propMat(b, 'cotFrame', 0x39433f, { roughness: 0.65, metalness: 0.5 });
    var cM = propMat(b, 'cotCanvas', 0x8a7f68, { roughness: 0.96 });
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    g.rotation.y = ry || 0;
    b.group.add(g);
    box(g, 0.72, 0.05, 1.9, cM, 0, 0.44, 0);
    [[-0.34, -0.86], [0.34, -0.86], [-0.34, 0.86], [0.34, 0.86]].forEach(function (l) {
      cyl(g, 0.03, 0.03, 0.44, mM, l[0], 0.22, l[1], 6);
    });
    box(g, 0.66, 0.08, 0.3, propMat(b, 'cotPillow', 0x9a9282, { roughness: 0.95 }), 0, 0.5, -0.72);
  }

  // ---------------- 地面贴花 ----------------
  function oilPatch(b, x, z, size, ry) {
    var tex = ctex(b, 'oil_generic', 128, 128, function (g) {
      g.clearRect(0, 0, 128, 128);
      var rg = g.createRadialGradient(64, 64, 4, 64, 64, 60);
      rg.addColorStop(0, 'rgba(10,9,8,0.6)');
      rg.addColorStop(0.55, 'rgba(12,10,9,0.32)');
      rg.addColorStop(1, 'rgba(12,10,9,0)');
      g.fillStyle = rg;
      g.beginPath(); g.ellipse(64, 64, 58, 42, 0.5, 0, 6.3); g.fill();
      g.fillStyle = 'rgba(10,9,8,0.45)';
      for (var i = 0; i < 10; i++) {
        var a = b.rng() * Math.PI * 2, rr = 34 + b.rng() * 18;
        g.beginPath(); g.arc(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr * 0.7, 1 + b.rng() * 3, 0, 6.3); g.fill();
      }
    }, false);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.66, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ry || 0;
    m.position.set(x, 0.019, z);
    b.group.add(m);
  }

  function wetPatch(b, x, z, size, ry, color) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size * 0.76),
      new THREE.MeshBasicMaterial({ map: poolTex(b), color: color || 0x3a5a7a, transparent: true, opacity: 0.3, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ry || 0;
    m.position.set(x, 0.02, z);
    b.group.add(m);
  }

  function gravelPatch(b, x, z, size, ry, tint) {
    var t = tint || 0x9a8a72;
    var tex = ctex(b, 'gravel_generic_' + t.toString(16), 128, 128, function (g) {
      g.clearRect(0, 0, 128, 128);
      for (var i = 0; i < 160; i++) {
        var v = 0.62 + b.rng() * 0.8;
        var r = Math.min(255, Math.floor(((t >> 16) & 255) * v));
        var gg = Math.min(255, Math.floor(((t >> 8) & 255) * v));
        var bb = Math.min(255, Math.floor((t & 255) * v));
        g.fillStyle = 'rgba(' + r + ',' + gg + ',' + bb + ',' + (0.32 + b.rng() * 0.3).toFixed(3) + ')';
        g.beginPath(); g.arc(b.rng() * 128, b.rng() * 128, 1.4 + b.rng() * 4.2, 0, 6.3); g.fill();
      }
    }, false);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(size, size),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.6, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ry || 0;
    m.position.set(x, 0.017, z);
    b.group.add(m);
  }

  function gratePatch(b, x, z, w, d, ry) {
    var base = ctex(b, 'grate_generic', 64, 64, function (g) {
      g.clearRect(0, 0, 64, 64);
      g.fillStyle = 'rgba(20,24,26,0.5)'; g.fillRect(0, 0, 64, 64);
      g.fillStyle = 'rgba(96,104,108,0.38)';
      for (var i = 0; i < 7; i++) g.fillRect(4 + i * 9, 3, 4, 58);
    }, false);
    var tex = base.clone();
    tex.needsUpdate = true;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(Math.max(1, Math.round(w / 1.4)), Math.max(1, Math.round(d / 1.4)));
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.4, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ry || 0;
    m.position.set(x, 0.021, z);
    b.group.add(m);
  }

  function groundCable(b, x0, z0, x1, z1) {
    var dx = x1 - x0, dz = z1 - z0, len = Math.sqrt(dx * dx + dz * dz);
    if (len < 0.2) return;
    var m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.045, len),
      propMat(b, 'groundCable', 0x1a1d1e, { roughness: 0.9 }));
    m.position.set((x0 + x1) / 2, 0.03, (z0 + z1) / 2);
    m.rotation.y = Math.atan2(dx, dz);
    b.group.add(m);
  }

  /* ---------------- 各章道具布置 ---------------- */
  function dressProps(b, ret) {
    b._taskPts = collectAnchors(ret);
    var k = b.themeKey;
    if (k === 'outpost') propsOutpost(b);
    else if (k === 'frozen') propsFrozen(b);
    else if (k === 'quarry') propsQuarry(b);
    else if (k === 'hub') propsHub(b);
    else if (k === 'throne') propsThrone(b);
    else if (k === 'foundry') propsFoundry(b);
    else if (k === 'archive') propsArchive(b);
    else if (k === 'rescue') propsRescue(b);
  }

  function propsOutpost(b) {
    drumGroup(b, 16, 24, 4, 0x4a5248, false);
    drumGroup(b, 30, 28, 3, 0x5a4a38, true);
    burnBarrel(b, 18, 30);
    burnBarrel(b, 27, 30);
    crateStack(b, 15, 20, 0.3, 0x4e4436);
    crateStack(b, 25, 15, -0.4, 0x4a4038);
    crateStack(b, 12, 15, 0.7, 0x4a4038);
    drumGroup(b, 20, 12, 3, 0x4a5248, false);
    palletPile(b, 15, 27, 0.6, 3);
    pipePile(b, 31, 30, 0.2, 4, 1.7);
    palletPile(b, 19, 28, 0.1, 3);
    palletPile(b, 25, 28.6, -0.2, 2);
    tirePile(b, 29, 26.4, 0.4, 3);
    pipePile(b, 33, 29, 0.2, 5, 1.9);
    cableSpool(b, 14, 29, 0.5);
    utilityBox(b, 37, 25, 1.6, 0x46524e);
    utilityBox(b, 11, 20, -0.5, 0x40504c);
    coneRow(b, 20, 27.4, 0, 4, 1.0);
    sandbagRow(b, 19, 10, 0, 4, 0x6e644a);
    var pk = cc(21, 28.5); oilPatch(b, pk.x, pk.z, 5.2, 0.4);
    var pk2 = cc(24.4, 29.6); oilPatch(b, pk2.x, pk2.z, 3.6, 1.9);
    var gp = cc(34, 22); gravelPatch(b, gp.x, gp.z, 6.4, 0.6, 0x7a7666);
    var gp2 = cc(12, 17); gravelPatch(b, gp2.x, gp2.z, 5.6, 1.2, 0x746e5e);
    var c1 = cc(22, 31), c2 = cc(26, 30);
    groundCable(b, c1.x, c1.z, c2.x, c2.z);
  }

  function propsFrozen(b) {
    var snowCrate = 0x76828c;
    crateStack(b, 14, 16, 0.2, snowCrate);
    crateStack(b, 29, 17, -0.5, snowCrate);
    crateStack(b, 24, 22, 0.6, 0x6e7a84);
    drumGroup(b, 11, 10, 3, 0x6a747c, false);
    drumGroup(b, 33, 10, 2, 0x707a82, true);
    palletPile(b, 17, 22, 0.3, 2);
    palletPile(b, 27, 22.4, -0.3, 2);
    palletPile(b, 20, 24, 0.6, 3);
    crateStack(b, 11, 20, 0.4, snowCrate);
    drumGroup(b, 24, 9, 3, 0x6a747c, false);
    coneRow(b, 30, 24, 0.2, 3, 1.0);
    coneRow(b, 9, 24, 0, 3, 1.0);
    utilityBox(b, 28, 10, 1.4, 0x5c6a74);
    sandbagRow(b, 19, 18, 0, 3, 0x7a95a8);
    sandbagRow(b, 26, 18.4, 0, 3, 0x7a95a8);
    var g1 = cc(13, 18); gravelPatch(b, g1.x, g1.z, 6.2, 0.4, 0x8ea6ba);
    var g2 = cc(31, 21); gravelPatch(b, g2.x, g2.z, 5.4, 1.1, 0x88a0b4);
    var g3 = cc(21, 25); gravelPatch(b, g3.x, g3.z, 4.8, 0.7, 0x8ea6ba);
  }

  function propsQuarry(b) {
    pipePile(b, 11, 9, 0.1, 6, 2.1);
    pipePile(b, 34, 10, 1.4, 5, 1.9);
    tirePile(b, 14, 29, 0.3, 3);
    tirePile(b, 31, 29.4, -0.4, 2);
    palletPile(b, 12, 25, 0.2, 3);
    palletPile(b, 28, 25.4, -0.2, 2);
    cableSpool(b, 10, 20, 1.1);
    drumGroup(b, 30, 25, 3, 0x6a5a44, true);
    drumGroup(b, 37, 20, 3, 0x5e523e, false);
    crateStack(b, 12, 18, 0.4, 0x6a5a42);
    crateStack(b, 33, 15, -0.3, 0x6a5a42);
    coneRow(b, 16, 24.2, 0, 5, 1.1);
    var r1 = cc(12, 30), r2 = cc(18, 30);
    railLine(b, r1.x, r1.z, r2.x, r2.z);
    var r3 = cc(27, 30), r4 = cc(33, 30);
    railLine(b, r3.x, r3.z, r4.x, r4.z);
    var o1 = cc(10, 28); oilPatch(b, o1.x, o1.z, 5.0, 0.3);
    var o2 = cc(20, 28.6); oilPatch(b, o2.x, o2.z, 4.2, 1.4);
    var g1 = cc(15, 16); gravelPatch(b, g1.x, g1.z, 6.6, 0.5, 0x6d5c42);
    var g2 = cc(30, 20); gravelPatch(b, g2.x, g2.z, 5.8, 1.3, 0x69583e);
    var g3 = cc(8, 25); gravelPatch(b, g3.x, g3.z, 5.0, 0.9, 0x6d5c42);
  }

  function propsHub(b) {
    hydrant(b, 13, 18);
    hydrant(b, 31, 18);
    trashBin(b, 15, 21, 0.4, 0x2c3a36);
    trashBin(b, 29, 21.4, -0.6, 0x33322e);
    trashBin(b, 19, 29, 1.1, 0x2c3a36);
    bench(b, 20, 24, 0.05);
    bench(b, 26, 24.2, 3.19);
    barricade(b, 18, 26, 0.1);
    barricade(b, 27, 26.2, -0.15);
    utilityBox(b, 14, 26, 1.5, 0x3a4458);
    utilityBox(b, 34, 27, -0.4, 0x3a4458);
    coneRow(b, 19, 28, 0.1, 4, 1.0);
    hydrant(b, 18, 23);
    trashBin(b, 24, 22.4, 0.5, 0x2c3a36);
    barricade(b, 22, 30.2, 0.06);
    var p1 = cc(22, 22); gratePatch(b, p1.x, p1.z, 1.0, 3.0, 0);
    var w1 = cc(20, 17); wetPatch(b, w1.x, w1.z, 6.4, 0.4, 0x4a4268);
    var w2 = cc(25, 19); wetPatch(b, w2.x, w2.z, 5.2, 1.2, 0x3e4a72);
    var w3 = cc(22, 27); wetPatch(b, w3.x, w3.z, 4.6, 0.7, 0x4a4268);
    var w4 = cc(17, 12); wetPatch(b, w4.x, w4.z, 5.0, 1.6, 0x6a4270);
    var o1 = cc(24, 30.4); oilPatch(b, o1.x, o1.z, 4.0, 0.5);
    var gp = cc(12, 30); gravelPatch(b, gp.x, gp.z, 5.0, 0.8, 0x5a5e6a);
  }

  function propsThrone(b) {
    crateStack(b, 10, 28, 0.3, 0x3e4854);
    crateStack(b, 34, 28, -0.4, 0x3a444e);
    crateStack(b, 12, 22, 0.6, 0x3e4854);
    utilityBox(b, 8, 26, 1.5, 0x2e3844);
    utilityBox(b, 36, 26, -0.4, 0x2e3844);
    barricade(b, 18, 20.4, 0.08);
    barricade(b, 26, 20.4, -0.1);
    coneRow(b, 20, 29.2, 0, 4, 1.0);
    var r1 = cc(26, 30), r2 = cc(32, 30);
    railLine(b, r1.x, r1.z, r2.x, r2.z);
    var gr = cc(22, 24); gratePatch(b, gr.x, gr.z, 1.0, 3.2, 0);
    var d1 = cc(16, 12); wetPatch(b, d1.x, d1.z, 4.6, 0.6, 0x2a3c52);
    var o1 = cc(28, 16); oilPatch(b, o1.x, o1.z, 4.4, 0.9);
  }

  function propsFoundry(b) {
    // 矿渣堆（低矮碎石滩）
    var slagM = propMat(b, 'slag', 0x2e2620, { roughness: 1, flatShading: true });
    [[11, 21], [33, 21], [12, 18], [32, 18]].forEach(function (c) {
      var p = cc(c[0], c[1]);
      if (!freeAt(b, p.x, p.z)) return;
      for (var i = 0; i < 7; i++) {
        var rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.3 + b.rng() * 0.3, 0), slagM);
        rk.scale.y = 0.55;
        rk.position.set(p.x + (b.rng() - 0.5) * 1.5, 0.14, p.z + (b.rng() - 0.5) * 1.5);
        b.group.add(rk);
      }
    });
    drumGroup(b, 16, 25, 4, 0x4a3a30, false);
    drumGroup(b, 28, 25, 3, 0x443428, true);
    crateStack(b, 20, 12, 0.3, 0x40342c);
    crateStack(b, 24, 12, -0.4, 0x40342c);
    palletPile(b, 18, 14, 0.2, 2);
    palletPile(b, 26, 14, -0.2, 2);
    drumGroup(b, 20, 18, 3, 0x4a3a30, false);
    utilityBox(b, 18, 25, 1.5, 0x3e322a);
    utilityBox(b, 26, 25, -0.4, 0x3e322a);
    pipePile(b, 15, 9, 1.5, 5, 1.9);
    pipePile(b, 29, 9, 1.6, 5, 1.9);
    bench(b, 19, 20, 0);
    bench(b, 25, 20, 3.14);
    var r1 = cc(30, 28), r2 = cc(35, 28);
    railLine(b, r1.x, r1.z, r2.x, r2.z);
    var r3 = cc(9, 28), r4 = cc(14, 28);
    railLine(b, r3.x, r3.z, r4.x, r4.z);
    var gr = cc(22, 22); gratePatch(b, gr.x, gr.z, 1.0, 3.0, 0);
    var o1 = cc(11, 16); oilPatch(b, o1.x, o1.z, 4.6, 0.4);
    var o2 = cc(33, 16); oilPatch(b, o2.x, o2.z, 4.4, 1.5);
    var gp = cc(22, 27); gravelPatch(b, gp.x, gp.z, 5.4, 0.6, 0x6a4c34);
  }

  function propsArchive(b) {
    bollardPair(b, [18, 13], [26, 13]);
    bollardPair(b, [18, 20], [26, 20]);
    palletPile(b, 12, 29, 0.2, 3);
    palletPile(b, 32, 29.4, -0.2, 2);
    crateStack(b, 10, 26, 0.4, 0x2a424e);
    crateStack(b, 34, 26, -0.3, 0x2a424e);
    utilityBox(b, 16, 29, 1.4, 0x243640);
    utilityBox(b, 28, 29, -0.3, 0x243640);
    coneRow(b, 21, 19, 0, 4, 1.0);
    var w1 = cc(20, 17); wetPatch(b, w1.x, w1.z, 6.6, 0.5, 0x2e5a6c);
    var w2 = cc(25, 17); wetPatch(b, w2.x, w2.z, 5.4, 1.3, 0x2a5264);
    var w3 = cc(22, 28); wetPatch(b, w3.x, w3.z, 5.0, 0.8, 0x2e5a6c);
    var o1 = cc(24, 21.6); oilPatch(b, o1.x, o1.z, 4.2, 0.7);
    var gp = cc(14, 19); gravelPatch(b, gp.x, gp.z, 5.2, 0.9, 0x4a6470);
  }

  function propsRescue(b) {
    drumGroup(b, 15, 24, 4, 0x4a4636, false);
    drumGroup(b, 29, 24, 3, 0x4a4232, true);
    crateStack(b, 14, 26.6, 0.4, 0x5a4c44);
    crateStack(b, 30, 26.6, -0.3, 0x5a4c44);
    campCot(b, 19, 22, 0.05);
    campCot(b, 25, 22, 3.1);
    campCot(b, 17, 23.6, 1.57);
    floodLight(b, 17, 27.4, 0.2, 0xffe0b0);
    floodLight(b, 27, 27.6, -0.25, 0xffe0b0);
    utilityBox(b, 12, 24, 1.4, 0x3c4240);
    utilityBox(b, 32, 24, -0.3, 0x3c4240);
    coneRow(b, 20, 26.4, 0, 3, 1.0);
    var c1 = cc(14, 24), c2 = cc(17, 26.2);
    groundCable(b, c1.x, c1.z, c2.x, c2.z);
    var c3 = cc(30, 24), c4 = cc(27, 26.2);
    groundCable(b, c3.x, c3.z, c4.x, c4.z);
    var gr = cc(22, 26.8); gratePatch(b, gr.x, gr.z, 1.0, 3.0, 0);
    var w1 = cc(22, 24); wetPatch(b, w1.x, w1.z, 4.6, 0.6, 0x6a5a58);
    var gp = cc(14, 21); gravelPatch(b, gp.x, gp.z, 5.2, 0.8, 0x8a7460);
    var gp2 = cc(30, 21); gravelPatch(b, gp2.x, gp2.z, 5.0, 1.4, 0x8a7460);
  }

  /* ---------------- 既有任务设备模型（保持结构与坐标不变） ---------------- */
  function commArray(b, cx, cy) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    box(g, 1.6, 0.4, 1.6, mat(0x2c363c), 0, 0.2, 0);
    cyl(g, 0.12, 0.16, 5.2, mat(0x3c484e), 0, 2.9, 0);
    var gm = glow(0xff5a2a);
    box(g, 0.5, 0.5, 0.5, gm, 0, 5.6, 0);
    var dish = new THREE.Mesh(new THREE.SphereGeometry(1.0, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(0x8a969c, { side: THREE.DoubleSide }));
    dish.position.set(0.5, 4.2, 0);
    dish.rotation.z = -0.9;
    g.add(dish);
    box(g, 0.9, 0.7, 0.5, mat(0x222c32), 0, 1.0, 0.6);
    box(g, 0.7, 0.4, 0.04, gm, 0, 1.15, 0.88);
    // 细节：加强支杆、电缆盘、馈源杆
    cyl(g, 0.03, 0.03, 1.3, mat(0x6a787e), 0.95, 4.2, 0).rotation.z = 1.1;
    cyl(g, 0.34, 0.34, 0.42, mat(0x3a444a), -0.9, 0.21, 0.7, 10).rotation.z = Math.PI / 2;
    b.group.add(g);
    return { group: g, glowMat: gm, x: p.x, z: p.z };
  }

  function heatTower(b, cx, cy) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    cyl(g, 0.9, 1.2, 0.6, mat(0x4a545c), 0, 0.3, 0);
    cyl(g, 0.55, 0.7, 4.4, mat(0x5a666e), 0, 2.6, 0);
    var gm = glow(0x33424c);
    cyl(g, 0.58, 0.58, 0.5, gm, 0, 4.9, 0);
    for (var i = 0; i < 3; i++) {
      var a = i / 3 * Math.PI * 2;
      cyl(g, 0.08, 0.08, 3.6, mat(0x3c464e), Math.cos(a) * 0.95, 2.0, Math.sin(a) * 0.95);
    }
    box(g, 0.8, 0.6, 0.4, mat(0x2c363c), 0, 0.9, 1.0);
    box(g, 0.6, 0.35, 0.04, gm, 0, 1.0, 1.23);
    // 铆钉环箍与压力表、侧出保温短管
    cyl(g, 0.63, 0.63, 0.12, mat(0x39434a, { metalness: 0.6 }), 0, 1.7, 0, 12);
    cyl(g, 0.61, 0.61, 0.12, mat(0x39434a, { metalness: 0.6 }), 0, 3.4, 0, 12);
    box(g, 0.7, 0.7, 0.7, mat(0x46525a), 0, 0.35, -0.95);
    lightPool(b, p.x, p.z + 1.4, 0xffa858, 4.2, b.themeKey === 'frozen' ? 0.13 : 0.18, b.themeKey !== 'frozen', 0.03);
    b.group.add(g);
    return { group: g, glowMat: gm, x: p.x, z: p.z };
  }

  function terminal(b, cx, cy, color) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    box(g, 1.4, 1.1, 0.7, mat(0x222c34), 0, 0.55, 0);
    var gm = glow(color || 0xff5a2a);
    box(g, 1.1, 0.6, 0.05, gm, 0, 0.85, -0.38);
    box(g, 1.5, 0.08, 0.8, mat(0x3a444c), 0, 1.14, 0);
    // 键盘台与侧边散热片
    box(g, 1.1, 0.05, 0.24, mat(0x141c22), 0, 1.19, -0.26);
    box(g, 0.08, 0.8, 0.5, mat(0x2e3a42), 0.72, 0.55, 0);
    box(g, 0.08, 0.8, 0.5, mat(0x2e3a42), -0.72, 0.55, 0);
    b.group.add(g);
    return { group: g, glowMat: gm, x: p.x, z: p.z };
  }

  function drillRig(b, cx, cy) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    box(g, 3.4, 0.6, 3.4, mat(0x4a4034), 0, 0.3, 0);
    var frame = mat(0x6a5a42, { metalness: 0.55 });
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
      var leg = box(g, 0.18, 7.2, 0.18, frame, s[0] * 1.3, 3.9, s[1] * 1.3);
      leg.rotation.z = s[0] * -0.06;
    });
    box(g, 2.2, 0.3, 2.2, frame, 0, 7.3, 0);
    box(g, 1.4, 1.0, 1.4, mat(0x554a38), 0, 2.2, 0);
    var gm = glow(0xff7a3c);
    box(g, 1.0, 0.5, 1.0, gm, 0, 3.1, 0);
    cyl(g, 0.22, 0.22, 2.6, mat(0x3a342a), 0, 1.4, 0);
    // 井架横撑与斜拉杆、动力管线
    for (var k = 1; k <= 3; k++) {
      box(g, 2.5 - k * 0.2, 0.1, 0.1, frame, 0, k * 1.6 + 1.2, 1.2);
      box(g, 2.5 - k * 0.2, 0.1, 0.1, frame, 0, k * 1.6 + 1.2, -1.2);
    }
    cyl(g, 0.35, 0.35, 1.2, mat(0x7a2a20), 2.0, 0.6, 0.9);
    var light = new THREE.PointLight(0xff7a3c, 1.6, 14, 2);
    light.position.set(0, 3.4, 0);
    g.add(light);
    b.group.add(g);
    var hit = box(g, 3.2, 4.6, 3.2, new THREE.MeshBasicMaterial({ visible: false }), 0, 2.6, 0);
    b.colliders.push(hit);
    return { group: g, glowMat: gm, hitMesh: hit, x: p.x, z: p.z, light: light };
  }

  function generator(b, cx, cy) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    cyl(g, 1.1, 1.4, 0.5, mat(0x2c323c), 0, 0.25, 0);
    cyl(g, 0.5, 0.7, 2.4, mat(0x3a424e), 0, 1.6, 0);
    var gm = glow(0xff4a3a);
    var orb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.75, 1), gm);
    orb.position.set(0, 3.3, 0);
    g.add(orb);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.1, 0.06, 6, 24), mat(0x5a646e, { metalness: 0.7 }));
    ring.position.set(0, 3.3, 0);
    ring.rotation.x = Math.PI / 2;
    g.add(ring);
    var light = new THREE.PointLight(0xff4a3a, 1.8, 15, 2);
    light.position.set(0, 3.4, 0);
    g.add(light);
    b.group.add(g);
    var hit = box(g, 2.0, 4.0, 2.0, new THREE.MeshBasicMaterial({ visible: false }), 0, 2.0, 0);
    b.colliders.push(hit);
    return { group: g, glowMat: gm, hitMesh: hit, x: p.x, z: p.z, light: light, spin: orb };
  }

  function mainCore(b, cx, cy) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    cyl(g, 1.8, 2.4, 0.8, mat(0x2c323c), 0, 0.4, 0);
    var gm = glow(0xff6a2a);
    var core = new THREE.Mesh(new THREE.IcosahedronGeometry(1.5, 1), gm);
    core.position.set(0, 2.6, 0);
    g.add(core);
    var light = new THREE.PointLight(0xff6a2a, 3, 24, 2);
    light.position.set(0, 3, 0);
    g.add(light);
    b.group.add(g);
    b.colliders.push(core);
    return { group: g, glowMat: gm, hitMesh: core, x: p.x, z: p.z, light: light, spin: core };
  }

  // 撤离点信标（各章共用）：细灯柱 + 灯罩 + 低饱和绿光环，纯视觉、不占碰撞
  function extractPad(b, cx, cy, heli) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);

    // 外环（收窄半径、降低饱和度与不透明度）
    var ring = new THREE.Mesh(
      new THREE.RingGeometry(1.5, 1.86, 36),
      new THREE.MeshBasicMaterial({ color: 0x2fd48a, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    g.add(ring);

    // 内圈分段刻度（8 段细弧，强化「落点」语义）
    for (var si = 0; si < 8; si++) {
      var segArc = new THREE.Mesh(
        new THREE.RingGeometry(1.02, 1.26, 6, 1, (si / 8) * Math.PI * 2, 0.34),
        new THREE.MeshBasicMaterial({ color: 0x2fd48a, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false })
      );
      segArc.rotation.x = -Math.PI / 2;
      segArc.position.y = 0.055;
      g.add(segArc);
    }

    // 底座两层
    cyl(g, 0.5, 0.62, 0.12, mat(0x1c2622, { roughness: 0.75, metalness: 0.45 }), 0, 0.06, 0, 12);
    cyl(g, 0.36, 0.44, 0.16, mat(0x2a3630, { roughness: 0.7, metalness: 0.4 }), 0, 0.2, 0, 12);

    // 细灯柱 + 两道抱箍
    var mastM = mat(0x33413c, { roughness: 0.6, metalness: 0.55 });
    cyl(g, 0.075, 0.09, 2.1, mastM, 0, 1.3, 0, 10);
    var hoopM = mat(0x25302b, { roughness: 0.6, metalness: 0.5 });
    cyl(g, 0.11, 0.11, 0.06, hoopM, 0, 0.55, 0, 10);
    cyl(g, 0.11, 0.11, 0.06, hoopM, 0, 1.35, 0, 10);

    // 顶部灯罩 + 灯珠 + 遮雨帽
    cyl(g, 0.2, 0.26, 0.2, mat(0x22302a, { roughness: 0.5, metalness: 0.6 }), 0, 2.46, 0, 10);
    var lensMat = glow(0x63d6a4);
    var lens = new THREE.Mesh(new THREE.SphereGeometry(0.15, 10, 8), lensMat);
    lens.position.set(0, 2.62, 0);
    g.add(lens);
    cyl(g, 0.28, 0.28, 0.03, mat(0x1b2622, { roughness: 0.6, metalness: 0.5 }), 0, 2.74, 0, 10);

    // 地面柔光（低不透明度加色光池）
    lightPool(b, p.x, p.z, 0x2fd48a, 3.4, 0.16, true, 0.03);

    // 灯珠呼吸
    var baseLens = lensMat.color.clone();
    b._ticks.push(function (dt, t) {
      var k = 0.72 + Math.sin(t * 1.7) * 0.2;
      lensMat.color.setRGB(baseLens.r * k, baseLens.g * k, baseLens.b * k);
    });

    b.group.add(g);
    return { group: g, x: p.x, z: p.z, ring: ring, lens: lens, heli: heli !== false };
  }

  /* ================= 实体掩体（4：中低掩体；5：设备掩体） ================= */
  function pushBody(b, m) {
    m.castShadow = true; m.receiveShadow = true;
    b.colliders.push(m);
    return m;
  }

  // 在指定整格内构建掩体模型（中心 cx,cy，子模型均限制在格内 ±1.35m）
  function buildCover(b, cx, cy, code, kindHint) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    b.group.add(g);
    var sel = kindHint || '';
    if (code === 4) {
      var variant = sel || ['sandbag', 'crates', 'crates', 'sandbag'][(cx * 5 + cy * 3) % 4];
      if (variant === 'sandbag') {
        // 沙袋墙（3 层错缝沙袋，旋转随格号）
        var rot = ((cx + cy) % 2) * Math.PI * 0.5;
        g.rotation.y = rot;
        var sandA = mat(0x6e644a, { roughness: 0.96, metalness: 0.02 });
        var sandB = mat(0x5e563f, { roughness: 0.96, metalness: 0.02 });
        for (var row = 0; row < 4; row++) {
          var n = row === 3 ? 4 : 5;
          var bagW = 0.54, span = n * bagW;
          var rowG = new THREE.Group();
          rowG.position.y = 0.16 + row * 0.31;
          rowG.position.z = row === 3 ? 0.05 : 0;
          g.add(rowG);
          for (var i = 0; i < n; i++) {
            var bx = -span / 2 + bagW * (i + 0.5);
            var bm = box(rowG, bagW - 0.03, 0.3, 1.05 - row * 0.06, (i + row) % 2 ? sandA : sandB, bx, 0, 0);
            if (row === 0 || row === 2) pushBody(b, bm);
          }
        }
      } else {
        // 军备箱 + 油桶组合
        var wood = mat(0x5a4c36, { roughness: 0.88 });
        var olive = mat(0x3e4a3a, { roughness: 0.8, metalness: 0.25 });
        var rust = mat(0x5e3a26, { roughness: 0.78, metalness: 0.3 });
        pushBody(b, box(g, 1.45, 1.35, 1.45, olive, -0.55, 0.675, -0.3));
        pushBody(b, box(g, 1.15, 0.95, 1.15, wood, 0.75, 0.475, 0.45));
        box(g, 1.5, 0.07, 1.5, mat(0x2a3228), -0.55, 1.38, -0.3);
        box(g, 1.5, 0.09, 0.08, wood, -0.55, 1.1, 0.44);
        box(g, 1.5, 0.09, 0.08, wood, -0.55, 0.3, 0.44);
        box(g, 1.5, 0.09, 0.08, wood, -0.55, 1.1, -1.04);
        box(g, 1.5, 0.09, 0.08, wood, -0.55, 0.3, -1.04);
        box(g, 0.09, 1.1, 1.5, wood, -0.55, 0.65, -0.3);
        box(g, 1.48, 0.09, 0.09, mat(0x252e26), -0.55, 0.95, -0.3);
        box(g, 0.09, 1.4, 1.48, wood, 0.18, 0.7, -0.3);
        for (var k = 0; k < 2; k++) {
          var br = pushBody(b, cyl(g, 0.36, 0.36, 1.12, k ? rust : olive, 0.82 + k * 0.1, 0.56, -0.85 + k * 0.02, 10));
          br.position.z = -0.85 + (k === 0 ? 0.12 : -0.28);
          cyl(g, 0.37, 0.37, 0.05, mat(0x2a2420), br.position.x, 0.85, br.position.z, 10);
        }
      }
    } else {
      var v5 = sel || ['cabinet', 'machinery', 'cabinet'][(cx * 3 + cy * 7) % 3];
      if (v5 === 'cabinet') {
        // 双联配电/设备机柜（带散热百叶与状态灯）
        var cabMat = b.themeKey === 'hub' ? mat(0x1e2836, { metalness: 0.5, roughness: 0.5 })
          : b.themeKey === 'foundry' ? mat(0x4a382c, { metalness: 0.45, roughness: 0.6 })
          : mat(0x394850, { metalness: 0.5, roughness: 0.55 });
        var dark = mat(0x1a2228);
        pushBody(b, box(g, 1.2, 2.2, 1.3, cabMat, -0.62, 1.1, 0));
        pushBody(b, box(g, 1.2, 2.05, 1.3, cabMat, 0.62, 1.025, 0));
        box(g, 2.5, 0.1, 1.4, dark, 0, 2.22, 0);
        for (var l = 0; l < 5; l++) {
          box(g, 0.9, 0.05, 0.05, dark, -0.62, 0.6 + l * 0.18, 0.66);
          box(g, 0.9, 0.05, 0.05, dark, 0.62, 0.6 + l * 0.18, 0.66);
        }
        box(g, 0.35, 0.5, 0.04, bmat(b, 'ledCyan', b.theme.strip), -0.62, 1.75, 0.66);
        box(g, 0.18, 0.1, 0.04, bmat(b, 'ledAmb', 0xff9a3c), 0.62, 1.75, 0.66);
        cyl(g, 0.06, 0.06, 1.4, dark, -0.9, 2.9, -0.4, 6);
        // 背面与两侧细节（任意角度都有机械结构，不是光板）
        for (var l2 = 0; l2 < 5; l2++) {
          box(g, 0.9, 0.05, 0.04, dark, -0.62, 0.6 + l2 * 0.18, -0.66);
          box(g, 0.9, 0.05, 0.04, dark, 0.62, 0.6 + l2 * 0.18, -0.66);
        }
        [-1.23, -0.01, 1.23].forEach(function (cxp) {
          box(g, 0.07, 2.22, 1.36, dark, cxp, 1.1, 0);
        });
        box(g, 0.04, 1.4, 0.85, dark, -1.24, 1.1, 0);
        box(g, 0.04, 1.4, 0.85, dark, 1.24, 1.1, 0);
        box(g, 2.56, 0.14, 1.42, dark, 0, 0.07, 0);
      } else if (v5 === 'tent') {
        // 野战帐篷（斜顶帆布 + 支架 + 门帘）
        var canvasMat = mat(b.themeKey === 'rescue' ? 0xc8c0a8 : 0x4c5a3e, { roughness: 0.95, metalness: 0.02, side: THREE.DoubleSide });
        pushBody(b, box(g, 2.7, 1.45, 2.6, canvasMat, 0, 0.725, 0));
        var roofM = mat(b.themeKey === 'rescue' ? 0xb8ae96 : 0x445236, { roughness: 0.95, metalness: 0.02 });
        var r1 = pushBody(b, box(g, 1.72, 0.1, 2.72, roofM, -0.7, 1.92, 0));
        r1.rotation.z = 0.68;
        var r2 = pushBody(b, box(g, 1.72, 0.1, 2.72, roofM, 0.7, 1.92, 0));
        r2.rotation.z = -0.68;
        cyl(g, 0.03, 0.03, 2.35, mat(0x6a7074), -1.33, 1.17, 1.28, 6);
        cyl(g, 0.03, 0.03, 2.35, mat(0x6a7074), 1.33, 1.17, 1.28, 6);
        box(g, 0.9, 1.2, 0.04, mat(0x2c3428), 0, 0.6, 1.31);
        if (b.themeKey === 'rescue') {
          // 红十字/橙红十字医疗标识
          box(g, 0.72, 0.22, 0.05, bmat(b, 'redCross', 0xd84030), 0, 1.15, 1.32);
          box(g, 0.22, 0.72, 0.05, bmat(b, 'redCross2', 0xd84030), 0, 1.15, 1.32);
        }
      } else {
        // 工业机泵撬装组（卧式罐体 + 泵机 + 排气管）
        var tankM = mat(b.themeKey === 'frozen' ? 0x5a6a74 : 0x4a5a5e, { metalness: 0.55, roughness: 0.45 });
        pushBody(b, box(g, 2.6, 0.22, 2.2, mat(0x242c30), 0, 0.11, 0));
        var t = pushBody(b, cyl(g, 0.78, 0.78, 2.1, tankM, -0.2, 1.12, 0, 12));
        t.rotation.z = Math.PI / 2;
        t.position.y = 1.15;
        cyl(g, 0.8, 0.8, 0.1, mat(0x2a3438), -0.2, 1.15, 0, 12).rotation.z = Math.PI / 2;
        pushBody(b, box(g, 0.95, 1.1, 1.0, mat(0x3a464c), 0.72, 0.72, 0.45));
        cyl(g, 0.12, 0.12, 1.9, mat(0x303a40), -0.7, 2.2, -0.4, 8);
        var wheel = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 6, 14), mat(0xb8402a));
        wheel.position.set(0.72, 1.42, 0.98);
        g.add(wheel);
      }
    }
    b._coverCells.push([cx, cy]);
  }

  // 双格救援卡车实体掩体（横向或纵向）
  function buildTruck(b, c1, c2) {
    var p1 = cc(c1[0], c1[1]), p2 = cc(c2[0], c2[1]);
    var mx = (p1.x + p2.x) / 2, mz = (p1.z + p2.z) / 2;
    var horiz = c1[1] === c2[1];
    var g = new THREE.Group();
    g.position.set(mx, 0, mz);
    g.rotation.y = horiz ? 0 : Math.PI / 2;
    b.group.add(g);
    var cabM = mat(0x4a5a44, { roughness: 0.65, metalness: 0.3 });
    var bedM = mat(0x3a4638, { roughness: 0.8, metalness: 0.25 });
    var dark = mat(0x181c1e);
    // 卡车总长 5.8m 跨两格中心连线，宽 2.3m
    pushBody(b, box(g, 3.4, 1.55, 2.3, bedM, -1.1, 1.35, 0));
    pushBody(b, box(g, 1.7, 1.85, 2.2, cabM, 1.45, 1.35, 0));
    box(g, 5.6, 0.35, 2.0, dark, 0, 0.55, 0);
    box(g, 0.06, 0.6, 1.8, bmat(b, 'glassDark', 0x16242c), 2.31, 1.65, 0);
    box(g, 1.4, 0.16, 2.24, bmat(b, 'trkStripe', 0xd8a040), 1.45, 2.1, 0);
    // 车顶警示灯与货厢篷布顶
    box(g, 3.45, 0.5, 2.32, mat(0x5c6652), -1.1, 2.35, 0);
    var warnMat = new THREE.MeshBasicMaterial({ color: 0xff9a20 });
    box(g, 0.8, 0.14, 0.3, warnMat, 1.45, 2.34, 0);
    b._ticks.push(function (dt, t) {
      var on = Math.sin(t * 6) > 0;
      warnMat.color.setHex(on ? 0xffaa22 : 0x553300);
    });
    // 六个车轮（外径 0.9m，不推 colliders 以免底部缝隙影响射线高度一致性）
    [-2.0, -0.6, 1.65].forEach(function (wx) {
      [-1.12, 1.12].forEach(function (wz) {
        var w = cyl(g, 0.45, 0.45, 0.3, dark, wx, 0.45, wz, 12);
        w.rotation.x = Math.PI / 2;
      });
    });
    b.solid[idx(c1[0], c1[1])] = 5;
    b.solid[idx(c2[0], c2[1])] = 5;
    b._coverCells.push(c1, c2);
  }

  /* ================= 选址保护与连通性校验 ================= */
  function cellOf(x, z) { return [Math.floor(x / CELL), Math.floor(z / CELL)]; }

  function buildProtection(b, ret) {
    var prot = {};
    function mark(cx, cy) { prot[key(cx, cy)] = true; }
    function cross(cx, cy, r) {
      for (var dx = -r; dx <= r; dx++) {
        for (var dy = -r; dy <= r; dy++) {
          if (Math.abs(dx) + Math.abs(dy) <= r) mark(cx + dx, cy + dy);
        }
      }
    }
    function markPos(o, r) { if (!o || typeof o.x !== 'number') return; var c = cellOf(o.x, o.z); cross(c[0], c[1], r || 1); }

    if (ret.start) markPos(ret.start, 2);
    ['devices', 'collectPoints', 'survivorPoints'].forEach(function (fld) {
      var m = ret[fld] || {};
      Object.keys(m).forEach(function (k) { markPos(m[k], 1); });
    });
    markPos(ret.extract, 1);
    Object.keys(ret.safeZones || {}).forEach(function (k) { markPos(ret.safeZones[k], 2); });
    (ret.paths || []).forEach(function (p) { markPos(p, 1); });
    (ret.spawns || []).forEach(function (s) { cross(s[1], s[2], 1); });
    (ret.waveSpots || []).forEach(function (s) { cross(s[0], s[1], 1); });
    if (ret.bossPos) {
      var bc = cellOf(ret.bossPos.x, ret.bossPos.z);
      for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) mark(bc[0] + dx, bc[1] + dy);
    }
    (ret.introFocus || []).forEach(function (p) { markPos(p, 1); });

    // 门洞与内外通行通道保护（doorZone 额外用于避免墙面管线横穿门洞）
    var doorZone = {};
    b._doors.forEach(function (d) {
      d.cells.forEach(function (c) {
        for (var k = -3; k <= 3; k++) {
          mark(c[0] + d.nx * k, c[1] + d.nz * k);
        }
        // 沿墙方向左右各 1 格不在门洞内，但避免上方放门框冲突
        doorZone[key(c[0], c[1])] = true;
        for (var s = -2; s <= 2; s++) {
          var px = c[0] + (d.nz !== 0 ? s : 0), py = c[1] + (d.nx !== 0 ? s : 0);
          doorZone[key(px, py)] = true;
          for (var k2 = -1; k2 <= 1; k2++) {
            if (k2 !== 0) doorZone[key(px + d.nx * k2, py + d.nz * k2)] = true;
          }
        }
      });
    });
    return { prot: prot, doorZone: doorZone };
  }

  function bfsReachable(b, ret) {
    if (!ret.start) return true;
    var sc = cellOf(ret.start.x, ret.start.z);
    var startId = idx(sc[0], sc[1]);
    if (b.solid[startId] !== 0) return false;
    var seen = new Uint8Array(MW * MH);
    seen[startId] = 1;
    var q = [startId], head = 0;
    while (head < q.length) {
      var cur = q[head++];
      var cx = cur % MW, cy = (cur / MW) | 0;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = cx + nb[i][0], ny = cy + nb[i][1];
        if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        var ni = idx(nx, ny);
        if (seen[ni] || b.solid[ni] !== 0) continue;
        seen[ni] = 1;
        q.push(ni);
      }
    }
    function ok(o) {
      var c = cellOf(o.x, o.z);
      return !!seen[idx(c[0], c[1])];
    }
    if (!ok(ret.start)) return false;
    var groups = [ret.devices || {}, ret.collectPoints || {}, ret.survivorPoints || {}];
    for (var gi = 0; gi < groups.length; gi++) {
      var g = groups[gi];
      for (var k in g) { if (g.hasOwnProperty(k) && !ok(g[k])) return false; }
    }
    if (ret.extract && !ok(ret.extract)) return false;
    for (var sz in (ret.safeZones || {})) { if (ret.safeZones.hasOwnProperty(sz) && !ok(ret.safeZones[sz])) return false; }
    for (var si = 0; si < (ret.spawns || []).length; si++) {
      var s = ret.spawns[si];
      if (!seen[idx(s[1], s[2])]) return false;
    }
    for (var wi = 0; wi < (ret.waveSpots || []).length; wi++) {
      var w = ret.waveSpots[wi];
      if (!seen[idx(w[0], w[1])]) return false;
    }
    for (var pi = 0; pi < (ret.paths || []).length; pi++) {
      if (!ok(ret.paths[pi])) return false;
    }
    if (ret.bossPos) {
      var bc = cellOf(ret.bossPos.x, ret.bossPos.z);
      if (!seen[idx(bc[0], bc[1])] && !seen[idx(bc[0] + 1, bc[1])] && !seen[idx(bc[0] - 1, bc[1])]) return false;
    }
    return true;
  }

  // 掩体候选校验：非保护格、当前为地板、八邻格均为空地板（开阔孤岛，不与墙/矮掩体/其他掩体形成斜向夹缝口袋）、BFS 全关键点可达
  function tryPlaceCover(b, ret, prot, cx, cy, code, kindHint, skipBfs) {
    if (cx < 2 || cy < 2 || cx >= MW - 2 || cy >= MH - 2) return false;
    if (prot[key(cx, cy)]) return false;
    if (b.solid[idx(cx, cy)] !== 0) return false;
    for (var dx = -1; dx <= 1; dx++) {
      for (var dy = -1; dy <= 1; dy++) {
        if (b.solid[idx(cx + dx, cy + dy)] !== 0) return false;
      }
    }
    b.solid[idx(cx, cy)] = code;
    if (!skipBfs && !bfsReachable(b, ret)) {
      b.solid[idx(cx, cy)] = 0;
      return false;
    }
    buildCover(b, cx, cy, code, kindHint);
    return true;
  }

  /* ================= 门框、门楣与标牌 ================= */
  function buildDoorFrames(b) {
    var frameMat = mat(0x2a343c, { metalness: 0.5, roughness: 0.5 });
    var stripMat = bmat(b, 'lintelStrip', b.theme.strip);
    b._doors.forEach(function (d) {
      // 门中心（两格交界处）
      var c0 = cc(d.cells[0][0], d.cells[0][1]);
      var c1 = cc(d.cells[1][0], d.cells[1][1]);
      var cx = (c0.x + c1.x) / 2, cz = (c0.z + c1.z) / 2;
      var alongX = d.nz !== 0; // 门开在北/南墙，门宽沿 X
      var g = new THREE.Group();
      g.position.set(cx, 0, cz);
      g.rotation.y = alongX ? 0 : Math.PI / 2;
      b.group.add(g);
      // 立柱嵌在门洞两侧墙边（内净宽 5.6m），顶梁底 3.58m、顶 4.2m
      box(g, 0.34, 3.75, 0.72, frameMat, -3.02, 1.875, 0);
      box(g, 0.34, 3.75, 0.72, frameMat, 3.02, 1.875, 0);
      box(g, 6.5, 0.55, 0.76, frameMat, 0, 3.875, 0);
      box(g, 5.4, 0.06, 0.05, stripMat, 0, 3.62, 0.39);
      box(g, 5.4, 0.06, 0.05, stripMat, 0, 3.62, -0.39);

      if (d.label) {
        // 内外两侧各挂一块门楣标牌（置于 3.82m 高的门楣表面，不突出到通行高度）
        var sw = 2.7, sh = 0.66;
        var subMap = {
          outpost: 'SECTOR 07', frozen: 'RELAY-3', quarry: 'MINE-4', foundry: 'FOUNDRY-7',
          archive: 'PORT ARCHIVE', rescue: 'EVAC CAMP'
        };
        var sub = subMap[b.themeKey] || 'ABYSS-09';
        makeSign(b, d.label, sub, cx + d.nx * 0.39, 3.86, cz + d.nz * 0.39, Math.atan2(d.nx, d.nz), sw, sh, '#142028', b.themeKey === 'frozen' ? '#ffd090' : '#9ef2e4');
        makeSign(b, d.label, sub, cx - d.nx * 0.39, 3.86, cz - d.nz * 0.39, Math.atan2(-d.nx, -d.nz), sw, sh, '#142028', b.themeKey === 'frozen' ? '#ffd090' : '#9ef2e4');
      }
      // 雪地门楣挂冰锥（浅蓝灰非自发光）
      if (b.themeKey === 'frozen') {
        var iceM = smat(b, 'icicleHang', 0x9ec2dc, { roughness: 0.35, metalness: 0.05, transparent: true, opacity: 0.85 });
        for (var k = -2; k <= 2; k++) {
          if (k === 0) continue;
          var ic = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.45 + (k & 1) * 0.2, 5), iceM);
          ic.rotation.x = Math.PI;
          ic.position.set(k * 0.85, 3.34, 0.2);
          g.add(ic);
        }
      }
    });
  }

  /* ================= 沿墙管线、壁灯与配电盒 ================= */
  function buildWallDressing(b, doorZone) {
    var runsH = {}, runsV = {}; // 沿 X 的横墙面（墙面 z 固定）；沿 Z 的竖墙面（墙面 x 固定）
    for (var y = 0; y < MH; y++) {
      for (var x = 0; x < MW; x++) {
        if (b.solid[idx(x, y)] !== 1) continue;
        if (doorZone[key(x, y)]) continue;
        // 北邻为地板 → 墙面在 z = y*CELL，管道向 z 更小一侧突出
        if (y > 0 && b.solid[idx(x, y - 1)] === 0 && !doorZone[key(x, y - 1)]) runsH[y * CELL + ':n'] = (runsH[y * CELL + ':n'] || []).concat([x]);
        // 南邻为地板 → 墙面在 z = (y+1)*CELL，管道向 z 更大一侧突出
        if (y < MH - 1 && b.solid[idx(x, y + 1)] === 0 && !doorZone[key(x, y + 1)]) runsH[((y + 1) * CELL) + ':s'] = (runsH[((y + 1) * CELL) + ':s'] || []).concat([x]);
        // 西邻为地板 → 墙面在 x = x*CELL
        if (x > 0 && b.solid[idx(x - 1, y)] === 0 && !doorZone[key(x - 1, y)]) runsV[x * CELL + ':w'] = (runsV[x * CELL + ':w'] || []).concat([y]);
        // 东邻为地板 → 墙面在 x = (x+1)*CELL
        if (x < MW - 1 && b.solid[idx(x + 1, y)] === 0 && !doorZone[key(x + 1, y)]) runsV[((x + 1) * CELL) + ':e'] = (runsV[((x + 1) * CELL) + ':e'] || []).concat([y]);
      }
    }
    var pipeBoxes = [], sconceHousing = [], sconceGlow = [], boxList = [];
    var pipeMat = smat(b, 'wallPipe', mixHex(b.theme.wall, 0x202830, 0.45), { metalness: 0.5, roughness: 0.5 });

    function addRun(cells, fixedCoord, sideDir, horiz) {
      cells.sort(function (a, c) { return a - c; });
      var seg = [cells[0]];
      function flush(s) {
        if (s.length < 2) return;
        var a = s[0], last = s[s.length - 1];
        var len = (last - a + 1) * CELL - 0.3;
        var mid = (a + last + 1) / 2 * CELL;
        var face = fixedCoord + sideDir * 0.11;
        if (horiz) {
          pipeBoxes.push({ x: mid, y: 3.12, z: face, w: len, h: 0.14, d: 0.14 });
          for (var bx = a * CELL + 1; bx < (last + 1) * CELL; bx += 2.4) {
            boxList.push({ x: bx, y: 3.12, z: face, w: 0.08, h: 0.24, d: 0.22 });
          }
        } else {
          pipeBoxes.push({ x: face, y: 3.12, z: mid, w: 0.14, h: 0.14, d: len });
          for (var bz = a * CELL + 1; bz < (last + 1) * CELL; bz += 2.4) {
            boxList.push({ x: face, y: 3.12, z: bz, w: 0.22, h: 0.24, d: 0.08 });
          }
        }
      }
      for (var i = 1; i < cells.length; i++) {
        if (cells[i] === cells[i - 1] + 1) seg.push(cells[i]);
        else { flush(seg); seg = [cells[i]]; }
      }
      flush(seg);
    }

    Object.keys(runsH).forEach(function (k) {
      var parts = k.split(':');
      addRun(runsH[k], parseFloat(parts[0]), parts[1] === 'n' ? -1 : 1, true);
    });
    Object.keys(runsV).forEach(function (k) {
      var parts = k.split(':');
      addRun(runsV[k], parseFloat(parts[0]), parts[1] === 'w' ? -1 : 1, false);
    });

    // 壁灯与墙挂控制箱（贴墙 0.1m，绝不侵入玩家通道）
    for (var y2 = 3; y2 < MH - 3; y2 += 2) {
      for (var x2 = 3; x2 < MW - 3; x2 += 2) {
        if (b.solid[idx(x2, y2)] !== 1 || doorZone[key(x2, y2)]) continue;
        if (b.solid[idx(x2, y2 + 1)] === 0 && !doorZone[key(x2, y2 + 1)] && (x2 * 3 + y2) % 5 === 0) {
          var px = (x2 + 0.5) * CELL, pz = (y2 + 1) * CELL + 0.08;
          sconceHousing.push({ x: px, y: 3.55, z: pz, w: 0.56, h: 0.2, d: 0.14 });
          sconceGlow.push({ x: px, y: 3.5, z: pz + 0.06, w: 0.46, h: 0.07, d: 0.04 });
          if ((x2 + y2) % 3 === 0) boxList.push({ x: px + 1.1, y: 1.75, z: pz - 0.02, w: 0.55, h: 0.72, d: 0.12 });
        }
        if (b.solid[idx(x2 - 1, y2)] === 0 && !doorZone[key(x2 - 1, y2)] && (x2 * 5 + y2) % 7 === 0) {
          var wx = x2 * CELL - 0.08, wz = (y2 + 0.5) * CELL;
          sconceHousing.push({ x: wx, y: 3.55, z: wz, w: 0.14, h: 0.2, d: 0.56 });
          sconceGlow.push({ x: wx - 0.06, y: 3.5, z: wz, w: 0.04, h: 0.07, d: 0.46 });
        }
      }
    }
    instBoxes(b, pipeBoxes, pipeMat, false);
    instBoxes(b, boxList, mat(0x2a343a), false);
    instBoxes(b, sconceHousing, mat(0x1e262c), false);
    instBoxes(b, sconceGlow, bmat(b, 'sconceGlow', b.theme.strip), false);
  }

  /* ================= 地面贴花工具 ================= */
  function flatStrip(b, w, d, color, opacity, x, z, ry, y) {
    var m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ color: color, transparent: true, opacity: opacity, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.rotation.z = ry || 0;
    m.position.set(x, y || 0.018, z);
    m.renderOrder = 1;
    b.group.add(m);
    return m;
  }

  function hazardStrip(b, len, x, z, alongX) {
    var tex = ctex(b, 'hazard_stripe', 128, 32, function (g) {
      g.fillStyle = '#b89028'; g.fillRect(0, 0, 128, 32);
      g.fillStyle = '#181818';
      for (var i = 0; i < 8; i++) {
        g.beginPath();
        g.moveTo(i * 16, 0); g.lineTo(i * 16 + 8, 0); g.lineTo(i * 16 - 4, 32); g.lineTo(i * 16 - 12, 32);
        g.closePath(); g.fill();
      }
    }, true);
    tex.repeat.set(Math.max(1, len / 2.4), 1);
    var m = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.26), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.78, depthWrite: false }));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, 0.02, z);
    m.rotation.z = alongX ? 0 : Math.PI / 2;
    b.group.add(m);
    return m;
  }

  /* ================= 远景天际线工具 ================= */
  // 画面最终直接输出线性值（FilmPass 未做 sRGB 编码），此处用 Three r137 ACES 公式反解，
  // 让传入的 hex 直接代表期望的最终屏幕像素 RGB，保证天际线与天空色调精准匹配。
  function acesChannel(v, exposure) {
    var a = v * (exposure / 0.6);
    return (a * (a + 0.0245786) - 0.000090537) / (a * (0.983729 * a + 0.4329510) + 0.238081);
  }

  function screenByteToLin(byteVal, exposure) {
    var target = byteVal / 255;
    if (target <= 0.0005) return 0;
    var lo = 0, hi = 8;
    for (var i = 0; i < 16; i++) {
      var mid = (lo + hi) * 0.5;
      if (acesChannel(mid, exposure) < target) lo = mid; else hi = mid;
    }
    return (lo + hi) * 0.5;
  }

  function screenHexToLin(hex, exposure) {
    var r = (hex >> 16) & 255, g = (hex >> 8) & 255, bl = hex & 255;
    var c = new THREE.Color();
    c.setRGB(screenByteToLin(r, exposure), screenByteToLin(g, exposure), screenByteToLin(bl, exposure));
    return c;
  }

  function mapExposure(b) { return b.themeKey === 'frozen' ? 0.64 : 0.86; }

  // 预混雾色、不受 FogExp2 影响的远景材质（hex 表示期望屏幕色）
  function farMat(b, colorHex, fogMix) {
    var targetHex = mixHex(colorHex, b.theme.fog, fogMix === undefined ? 0.35 : fogMix);
    var c = screenHexToLin(targetHex, mapExposure(b));
    return new THREE.MeshBasicMaterial({ color: c, fog: false });
  }

  // 逐面烘焙明暗的顶点色材质（让远景山体/楼体/罐体呈现 3D 立体面差，且不受雾吞没）
  var _lightDir = null;
  function farLitMat(b, tex) {
    var k = 'farLit_' + (tex ? 'tex' : 'plain');
    if (!b._mat[k]) b._mat[k] = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, map: tex || null });
    return b._mat[k];
  }

  function tintGeo(geo, hexColor, shadeMin, b, jitter) {
    var g = geo.index ? geo.toNonIndexed() : geo.clone();
    if (!_lightDir) _lightDir = new THREE.Vector3(-0.45, 0.78, 0.42).normalize();
    var pos = g.attributes.position;
    var cols = new Float32Array(pos.count * 3);
    var base = screenHexToLin(hexColor, b ? mapExposure(b) : 0.86);
    var sm = shadeMin === undefined ? 0.52 : shadeMin;
    var a = new THREE.Vector3(), bb = new THREE.Vector3(), c = new THREE.Vector3(), ab = new THREE.Vector3(), ac = new THREE.Vector3(), n = new THREE.Vector3();
    var j = jitter || 0;
    for (var i = 0; i < pos.count; i += 3) {
      a.fromBufferAttribute(pos, i);
      bb.fromBufferAttribute(pos, i + 1);
      c.fromBufferAttribute(pos, i + 2);
      ab.subVectors(bb, a); ac.subVectors(c, a);
      n.crossVectors(ab, ac).normalize();
      var d = Math.max(0, n.dot(_lightDir));
      var f = sm + (1 - sm) * d;
      if (j && b) f *= (1 - j * 0.5) + b.rng() * j;
      for (var k = 0; k < 3; k++) {
        cols[(i + k) * 3] = base.r * f;
        cols[(i + k) * 3 + 1] = base.g * f;
        cols[(i + k) * 3 + 2] = base.b * f;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
    return g;
  }

  function farLitMesh(b, geo, colorHex, shadeMin, x, y, z, ry, jitter) {
    var g = tintGeo(geo, colorHex, shadeMin, b, jitter);
    var m = new THREE.Mesh(g, farLitMat(b, null));
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    b.group.add(m);
    return m;
  }

  // 不规则层叠远山（随机角距/高宽/前后错落，避免等距锯齿）
  function mountainRange(b, count, radius, baseH, varH, baseR, colorHex, shadeMin, mixFogT) {
    var col = typeof colorHex === 'number' ? colorHex : mixHex(colorHex[0], b.theme.fog, colorHex[1]);
    for (var i = 0; i < count; i++) {
      var ang = (i / count) * Math.PI * 2 + (b.rng() - 0.5) * (Math.PI * 2 / count) * 0.95;
      var r = radius + (b.rng() - 0.5) * 10;
      var h = baseH + b.rng() * varH;
      var w = baseR * (0.75 + b.rng() * 0.7);
      var geo = new THREE.ConeGeometry(w, h, 5 + Math.floor(b.rng() * 3), 1);
      geo.scale(1, 1, 0.65 + b.rng() * 0.5);
      geo.rotateZ((b.rng() - 0.5) * 0.14);
      var p = ringPos(r, ang, 0);
      farLitMesh(b, geo, col, shadeMin, p.x, h * 0.44, p.z, b.rng() * 6.28, 0.12);
    }
  }

  function farBox(b, material, w, h, d, x, y, z, ry) {
    var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    m.position.set(x, y, z);
    if (ry) m.rotation.y = ry;
    b.group.add(m);
    return m;
  }

  // 环形布置远景（围绕地图中心 MX, MZ）
  function ringPos(r, ang, y) {
    return { x: 70.4 + Math.cos(ang) * r, y: y || 0, z: 54.4 + Math.sin(ang) * r };
  }

  /* ================= 第 2 章 · 地表前哨（夜营） ================= */
  function buildOutpost() {
    var b = base('outpost');
    room(b, 6, 5, 8, 6, 's', '营房 A');      // 营房 A
    room(b, 29, 4, 9, 6, 'w', '营房 B');     // 营房 B
    room(b, 7, 22, 8, 7, 'e', '补给库');     // 营房 C
    room(b, 28, 21, 10, 8, 'n', '指挥所');   // 指挥所
    // 广场矮掩体
    rect(b, 18, 10, 3, 1, 2); rect(b, 22, 14, 1, 3, 2);
    rect(b, 15, 17, 3, 1, 2); rect(b, 25, 20, 3, 1, 2);
    rect(b, 19, 25, 1, 3, 2); rect(b, 33, 14, 3, 1, 2);
    rect(b, 10, 15, 1, 3, 2); rect(b, 36, 25, 1, 3, 2);
    [[17, 7], [24, 9], [21, 21], [26, 27], [12, 19], [38, 17]].forEach(function (p) { crate(b, p[0], p[1]); });
    [[20, 5], [20, 18], [16, 28], [36, 30], [40, 10]].forEach(function (p) { lampPost(b, p[0], p[1], 0xbfe8ff); });

    var a1 = commArray(b, 9, 7);      // 营房 A 内
    var a2 = commArray(b, 32, 24);    // 指挥所内
    var ex = extractPad(b, 40, 30);

    var relay = terminal(b, 20, 19, 0x5ff0d8);

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: { array1: a1, array2: a2, relay: relay },
      collectPoints: { intel1: pt(11, 8), intel2: pt(35, 7), intel3: pt(10, 25) },
      extract: ex,
      spawns: [
        ['crawler', 20, 8], ['crawler', 24, 12], ['drone', 18, 15], ['crawler', 26, 18],
        ['crawler', 12, 12], ['drone', 30, 16], ['crawler', 17, 24], ['heavy', 24, 24]
      ],
      waveSpots: [[20, 6], [36, 12], [12, 20], [24, 28], [30, 18]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [16, 13, 4, 'sandbag'], [26, 11, 4, 'sandbag'], [13, 27, 5, 'machinery'],
        [34, 19, 5, 'cabinet'], [29, 15, 4, 'crates'], [18, 28, 5, 'tent'],
        [24, 5, 5, 'tent'], [38, 21, 4, 'sandbag']
      ]
    });
    dressOutpost(b);
    return ret;
  }

  function dressOutpost(b) {
    // 地面停车/集结标线
    for (var i = 0; i < 5; i++) {
      flatStrip(b, 0.14, 4.6, 0xc8b060, 0.4, (17.5 + i * 2.2) * CELL, 27.5 * CELL, 0, 0.019);
    }
    flatStrip(b, 16, 0.16, 0xc8b060, 0.4, 22 * CELL, 25.1 * CELL, 0, 0.019);
    // 通信阵列与地面连接电缆（贴地细线）
    [[9, 7, 12, 9], [32, 24, 29, 22]].forEach(function (c) {
      var p = cc(c[0], c[1]), q = cc(c[2], c[3]);
      var dx = q.x - p.x, dz = q.z - p.z, len = Math.sqrt(dx * dx + dz * dz);
      var m = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.04, len), mat(0x161c20));
      m.position.set((p.x + q.x) / 2, 0.03, (p.z + q.z) / 2);
      m.rotation.y = Math.atan2(dx, dz);
      b.group.add(m);
    });
    // 围墙外岗楼与雷达塔（高于 4.4m 围墙可见，位于外墙外 ≥8m）
    var pineM = farMat(b, 0x142026, 0.28);
    buildOutpostTowers(b);
    // 枯松环（外围错落分布，深色剪影）
    for (var t = 0; t < 52; t++) {
      var a = (t / 52) * Math.PI * 2 + (b.rng() - 0.5) * 0.1;
      var r = 84 + b.rng() * 22;
      var pos = ringPos(r, a, 0);
      var distX = Math.abs(pos.x - 70.4) - 64, distZ = Math.abs(pos.z - 54.4) - 48;
      if (distX < 12 && distZ < 12) continue;
      var h = 11 + b.rng() * 9;
      farLitMesh(b, new THREE.ConeGeometry(2.2 + b.rng() * 1.4, h, 6), 0x0c1820, 0.6, pos.x, h / 2 + 1.5, pos.z, b.rng() * 3, 0.15);
    }
    // 外围夜山剪影（与深蓝夜色地平线匹配的低亮度山脊，远浅近深、层叠错落）
    mountainRange(b, 26, 114, 20, 22, 24, 0x102036, 0.62);
    mountainRange(b, 22, 101, 11, 14, 18, 0x0b1628, 0.58);
    // 夜间慢飘浮尘
    makeParticles(b, 220, 0x8fb8d8, 0.22, 0.3,
      function (init) {
        return { x: b.rng() * 140, y: init ? b.rng() * 9 + 0.5 : 0.5, z: b.rng() * 108, vy: 0.12 + b.rng() * 0.2, ph: b.rng() * 6 };
      },
      function (d, dt, t) { d.y += d.vy * dt; d.x += Math.sin(t * 0.5 + d.ph) * dt * 0.25; });
  }

  function buildOutpostTowers(b) {
    var towerM = farMat(b, 0x142030, 0), roofM = farMat(b, 0x101a28, 0);
    [[-12, 24], [148, 68], [56, -12], [22, 120]].forEach(function (p) {
      var g = new THREE.Group();
      g.position.set(p[0], 0, p[1]);
      b.group.add(g);
      [[-1.4, -1.4], [1.4, -1.4], [-1.4, 1.4], [1.4, 1.4]].forEach(function (s) {
        var leg = new THREE.Mesh(new THREE.BoxGeometry(0.32, 9.5, 0.32), towerM);
        leg.position.set(s[0], 4.75, s[1]); g.add(leg);
      });
      var cab = new THREE.Mesh(new THREE.BoxGeometry(3.8, 2.4, 3.8), towerM);
      cab.position.set(0, 10.4, 0); g.add(cab);
      var rf = new THREE.Mesh(new THREE.BoxGeometry(4.4, 0.5, 4.4), roofM);
      rf.position.set(0, 11.9, 0); g.add(rf);
    });
    // 外围雷达塔（格架塔 + 旋转雷达盘）
    var rg = new THREE.Group(); rg.position.set(148, 0, -10); b.group.add(rg);
    cyl(rg, 0.5, 1.4, 20, towerM, 0, 10, 0, 6);
    var radar = new THREE.Mesh(new THREE.BoxGeometry(7, 2.2, 0.4), roofM);
    radar.position.set(0, 20.6, 0); rg.add(radar);
    b._ticks.push(function (dt) { radar.rotation.y += dt * 0.45; });
  }

  /* ================= 第 3 章 · 冻土中继站（雪原） ================= */
  function buildFrozen() {
    var b = base('frozen');
    rect(b, 4, 12, 15, 2, 1);
    rect(b, 24, 12, 16, 2, 1);
    rect(b, 12, 20, 18, 2, 1);
    rect(b, 2, 20, 6, 2, 1);
    room(b, 30, 4, 9, 6, 's', '主机房');     // 主机房
    room(b, 5, 4, 7, 5, 'e', '半埋库房');    // 半掩埋库房
    rect(b, 20, 26, 2, 3, 2); rect(b, 33, 24, 3, 1, 2);
    rect(b, 8, 16, 3, 1, 2); rect(b, 26, 7, 1, 3, 2);
    // 冰锥（浅蓝灰半透明，避开任务目标点）
    var avoid = [[21, 16], [34, 17], [15, 6], [8, 26], [34, 6]];
    for (var i = 0; i < 18; i++) {
      var cx = 4 + Math.floor(b.rng() * 36), cy = 15 + Math.floor(b.rng() * 4);
      if (b.solid[idx(cx, cy)]) continue;
      var bad = avoid.some(function (a) { return Math.abs(a[0] - cx) + Math.abs(a[1] - cy) <= 2; });
      if (bad) continue;
      var p = cc(cx, cy);
      var ice = new THREE.Mesh(
        new THREE.ConeGeometry(0.42 + b.rng() * 0.35, 1.6 + b.rng() * 2, 6),
        new THREE.MeshStandardMaterial({ color: 0x8fb8d4, roughness: 0.3, metalness: 0.1, transparent: true, opacity: 0.78, flatShading: true })
      );
      ice.position.set(p.x + (b.rng() - 0.5), 0.9, p.z + (b.rng() - 0.5));
      b.group.add(ice);
    }
    [[21, 17], [36, 18], [10, 25]].forEach(function (p) { crate(b, p[0], p[1], 0x5a6a76); });
    [[22, 24], [36, 12], [8, 10]].forEach(function (p) { lampPost(b, p[0], p[1], 0xffc080); });

    var h1 = heatTower(b, 8, 26);
    var h2 = heatTower(b, 34, 17);
    var h3 = heatTower(b, 15, 6);
    var log = terminal(b, 34, 6, 0xff5a2a);
    var ex = extractPad(b, 5, 30);

    var ret = {
      b: b, start: { x: cc(22, 30).x, z: cc(22, 30).z, yaw: 0 },
      devices: { heat1: h1, heat2: h2, heat3: h3, log: log },
      collectPoints: { core1: pt(8, 6), core2: pt(21, 16), core3: pt(37, 26) },
      survivorPoints: { tech: { x: pt(10, 7).x, z: pt(10, 7).z, name: '中继站技师' } },
      extract: ex,
      spawns: [
        ['crawler', 20, 16], ['crawler', 26, 17], ['drone', 30, 24], ['crawler', 12, 24],
        ['crawler', 22, 8], ['drone', 26, 5], ['crawler', 36, 22], ['heavy', 24, 14]
      ],
      waveSpots: [[22, 16], [34, 22], [12, 18], [28, 8], [36, 28]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [18, 28, 4, 'crates'], [28, 29, 5, 'machinery'], [14, 17, 4, 'crates'],
        [24, 17, 5, 'machinery'], [38, 24, 4, 'crates'], [22, 8, 4, 'crates'],
        [16, 26, 4, 'crates'], [40, 18, 5, 'machinery']
      ]
    });
    dressFrozen(b);
    return ret;
  }

  function dressFrozen(b) {
    // 贴地柔和雪堆（低蓝灰扁半球，沿墙脚与非通道边，不增白）
    var snowM = smat(b, 'snowDrift', 0x9cb4c8, { roughness: 0.98, metalness: 0.0 });
    var driftList = [];
    for (var x = 3; x < MW - 3; x += 2) {
      for (var y = 3; y < MH - 3; y += 2) {
        if (b.solid[idx(x, y)] !== 0) continue;
        var nextWall = b.solid[idx(x + 1, y)] === 1 || b.solid[idx(x - 1, y)] === 1 || b.solid[idx(x, y + 1)] === 1 || b.solid[idx(x, y - 1)] === 1;
        if (!nextWall) continue;
        if (b.solid[idx(x + 1, y)] === 0 && b.solid[idx(x - 1, y)] === 0 && b.solid[idx(x, y + 1)] === 0 && b.solid[idx(x, y - 1)] === 0) continue;
        if ((x * 7 + y * 13) % 5 > 1) continue;
        var p = cc(x, y);
        var h = 0.32 + ((x + y) % 3) * 0.1;
        driftList.push({ x: p.x + (b.rng() - 0.5) * 0.6, y: -0.08, z: p.z + (b.rng() - 0.5) * 0.6, r: 1.1 + b.rng() * 0.6, h: h });
      }
    }
    driftList.forEach(function (d) {
      var m = new THREE.Mesh(new THREE.SphereGeometry(1, 10, 6, 0, Math.PI * 2, 0, Math.PI / 2), snowM);
      m.scale.set(d.r, d.h, d.r * 0.85);
      m.position.set(d.x, d.y, d.z);
      m.receiveShadow = true;
      b.group.add(m);
    });
    // 供热塔周围灰蓝融雪水渍贴片（压暗，绝不增亮）
    [[8, 26], [34, 17], [15, 6], [34, 6]].forEach(function (p) {
      var q = cc(p[0], p[1]);
      var m = new THREE.Mesh(new THREE.CircleGeometry(3.2, 20), new THREE.MeshBasicMaterial({ color: 0x6f8ea6, transparent: true, opacity: 0.28, depthWrite: false }));
      m.rotation.x = -Math.PI / 2;
      m.position.set(q.x, 0.016, q.z);
      b.group.add(m);
    });
    // 橙色警示锥与除雪杆点缀（贴墙边，0.5m 高小件，不占路中）
    var coneM = mat(0xd86a28, { roughness: 0.8 }), bandM = smat(b, 'coneBand', 0xa8c0d0);
    var spots = [[7, 14], [18, 14], [25, 14], [38, 14], [7, 22], [29, 22], [12, 23]];
    spots.forEach(function (s) {
      var q = cc(s[0], s[1]);
      var x = q.x + 1.05, z = q.z;
      var c = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.58, 8), coneM);
      c.position.set(x, 0.29, z); b.group.add(c);
      cyl(b.group, 0.12, 0.14, 0.08, bandM, x, 0.32, z, 8);
      box(b.group, 0.46, 0.04, 0.46, mat(0x3a444c), x, 0.02, z);
    });
    // 外围雪山群峰（蓝灰岩雪山体带立体明暗面，远层浅蓝灰、近层深蓝灰，均远低于白色阈值）与钻井井架剪影
    mountainRange(b, 22, 115, 28, 26, 26, 0x364a5e, 0.58);
    mountainRange(b, 18, 100, 16, 16, 20, 0x283c50, 0.56);
    var derrickM = farMat(b, 0x465c70, 0.32);
    [[-16, 50], [148, 28], [120, -14]].forEach(function (p) {
      var g = new THREE.Group(); g.position.set(p[0], 0, p[1]); b.group.add(g);
      [[-2.4, -2.4], [2.4, -2.4], [-2.4, 2.4], [2.4, 2.4]].forEach(function (s) {
        var leg = new THREE.Mesh(new THREE.BoxGeometry(0.4, 24, 0.4), derrickM);
        leg.position.set(s[0] * 0.7, 12, s[1] * 0.7);
        leg.rotation.z = -s[0] * 0.03; leg.rotation.x = s[1] * 0.03;
        g.add(leg);
      });
      for (var k = 1; k <= 5; k++) {
        var w = 4.8 - k * 0.55;
        var bar = new THREE.Mesh(new THREE.BoxGeometry(w, 0.25, w), derrickM);
        bar.position.set(0, k * 4, 0); g.add(bar);
      }
    });
    // 慢速斜飘雪粒子（低饱和蓝灰、小尺寸、低透明，绝不纯白）
    makeParticles(b, 820, 0xa4bed4, 0.24, 0.5,
      function () { return { x: -4 + b.rng() * (MW * CELL + 8), y: 0.5 + b.rng() * 16, z: -4 + b.rng() * (MH * CELL + 8), vx: -0.7 - b.rng() * 0.5, vy: -1.3 - b.rng() * 0.9 }; },
      function (d, dt) { d.x += d.vx * dt; d.y += d.vy * dt; if (d.x < -4) d.x += MW * CELL + 8; });
  }

  /* ================= 第 4 章 · 荒漠采掘场 ================= */
  function buildQuarry() {
    var b = base('quarry');
    rect(b, 16, 12, 12, 1, 2);
    rect(b, 16, 21, 12, 1, 2);
    rect(b, 16, 13, 1, 8, 2);
    rect(b, 27, 13, 1, 8, 2);
    rect(b, 21, 21, 2, 1, 0);
    // 集装箱群（编码 6：4.4m 波纹集装箱）
    rect(b, 5, 14, 3, 1, 6); rect(b, 5, 16, 3, 1, 6);
    rect(b, 34, 22, 4, 1, 6); rect(b, 34, 24, 4, 1, 6);
    rect(b, 30, 5, 1, 3, 6);
    // 输送带基底（编码 2，上面由 dressQuarry 加装滚筒与皮带细节）
    rect(b, 10, 26, 14, 1, 2);
    [[9, 20], [31, 16], [24, 28], [38, 12], [12, 7]].forEach(function (p) { crate(b, p[0], p[1], 0x6a5a42); });
    [[14, 24], [30, 28], [40, 18], [6, 6]].forEach(function (p) { lampPost(b, p[0], p[1], 0xffd9a0); });
    var pit = new THREE.Mesh(
      new THREE.PlaneGeometry(10 * CELL, 7 * CELL),
      new THREE.MeshStandardMaterial({ color: 0x241c12, roughness: 1 })
    );
    pit.rotation.x = -Math.PI / 2;
    pit.position.set(cc(17, 13).x + 4.5 * CELL, 0.03, cc(17, 13).z + 3 * CELL);
    b.group.add(pit);

    var d1 = drillRig(b, 8, 8);
    var d2 = drillRig(b, 22, 16);
    var d3 = drillRig(b, 36, 8);
    var ex = extractPad(b, 39, 29);
    var seal = terminal(b, 25, 24, 0xffb060);

    var ret = {
      b: b, start: { x: cc(6, 29).x, z: cc(6, 29).z, yaw: -Math.PI * 0.25 },
      targets: { drill1: d1, drill2: d2, drill3: d3 },
      devices: { seal: seal },
      collectPoints: { sample1: pt(10, 10), sample2: pt(22, 18), sample3: pt(38, 10) },
      extract: ex,
      spawns: [
        ['crawler', 14, 10], ['crawler', 26, 10], ['drone', 20, 24], ['crawler', 30, 20],
        ['crawler', 10, 22], ['drone', 34, 14], ['heavy', 22, 8], ['crawler', 38, 26]
      ],
      waveSpots: [[14, 6], [34, 18], [10, 24], [26, 24], [38, 10]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [13, 19, 4, 'crates'], [28, 9, 5, 'machinery'], [33, 11, 4, 'crates'],
        [18, 29, 5, 'machinery'], [26, 29, 4, 'crates'], [8, 24, 4, 'crates'],
        [40, 21, 5, 'machinery'], [14, 7, 4, 'crates']
      ]
    });
    dressQuarry(b);
    return ret;
  }

  function dressQuarry(b) {
    // 输送带升级：滚筒 + 皮带 + 支架（装在 v=2 顶面 y=1.15 上，皮带纹理缓慢滚动）
    var beltTex = ctex(b, 'conveyor_belt', 128, 128, function (g) {
      g.fillStyle = '#22201c'; g.fillRect(0, 0, 128, 128);
      g.fillStyle = '#3a342a';
      for (var i = 0; i < 8; i++) g.fillRect(0, i * 16, 128, 4);
    }, true);
    beltTex.repeat.set(1, 14);
    var beltMat = new THREE.MeshStandardMaterial({ map: beltTex, roughness: 0.9, metalness: 0.1 });
    var bx0 = 10 * CELL, bx1 = 24 * CELL, midX = (bx0 + bx1) / 2, bz = 26.5 * CELL;
    var belt = new THREE.Mesh(new THREE.BoxGeometry(14 * CELL - 0.4, 0.12, 2.3), beltMat);
    belt.position.set(midX, 1.28, bz);
    b.group.add(belt);
    var railM = mat(0x7a6038, { metalness: 0.5, roughness: 0.5 });
    // 侧梁放在 v=2 基座外沿（±1.66m），不被方块包住
    box(b.group, 14 * CELL, 0.24, 0.14, railM, midX, 1.24, bz - 1.66);
    box(b.group, 14 * CELL, 0.24, 0.14, railM, midX, 1.24, bz + 1.66);
    box(b.group, 14 * CELL, 0.12, 0.1, railM, midX, 0.52, bz - 1.62);
    box(b.group, 14 * CELL, 0.12, 0.1, railM, midX, 0.52, bz + 1.62);
    var rollers = [], legs = [];
    for (var rx = 10 * CELL + 0.8; rx < 24 * CELL; rx += 1.6) {
      rollers.push({ x: rx, y: 1.28, z: bz, w: 0.2, h: 0.1, d: 3.34 });
    }
    for (var lx = 10 * CELL + 1.2; lx < 24 * CELL; lx += 2.4) {
      legs.push({ x: lx, y: 0.58, z: bz - 1.64, w: 0.14, h: 1.16, d: 0.14 });
      legs.push({ x: lx, y: 0.58, z: bz + 1.64, w: 0.14, h: 1.16, d: 0.14 });
      legs.push({ x: lx, y: 0.55, z: bz, w: 0.1, h: 0.1, d: 3.28, rz: 0.55 });
    }
    instBoxes(b, rollers, mat(0x9a8258, { metalness: 0.65 }), false);
    instBoxes(b, legs, mat(0x4e402c, { metalness: 0.55 }), false);
    b._ticks.push(function (dt) { beltTex.offset.y -= dt * 0.35; });

    // 矿坑边沿黄黑警示线与护栏段（装在已有 v=2 矿沿上）
    for (var x = 16; x <= 27; x++) {
      if (b.solid[idx(x, 12)] === 2) hazardStrip(b, CELL, (x + 0.5) * CELL, 12.95 * CELL, true);
      if (b.solid[idx(x, 21)] === 2) hazardStrip(b, CELL, (x + 0.5) * CELL, 21.05 * CELL, true);
    }
    // 钻探机动力电缆（贴地粗黑管，从钻机连向输送带/终端方向）
    [[8, 8, 14, 25], [22, 16, 22, 25.4], [36, 8, 25, 25.5]].forEach(function (c) {
      var p = cc(c[0], c[1]), q = cc(c[2], c[3]);
      var segs = [[p.x, p.z, q.x, p.z], [q.x, p.z, q.x, q.z]];
      segs.forEach(function (s) {
        var dx = s[2] - s[0], dz = s[3] - s[1], len = Math.sqrt(dx * dx + dz * dz);
        if (len < 0.1) return;
        var m = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.05, len), mat(0x201c16));
        m.position.set((s[0] + s[2]) / 2, 0.03, (s[1] + s[3]) / 2);
        m.rotation.y = Math.atan2(dx, dz);
        b.group.add(m);
      });
    });
    // 矿坑内矿石堆（矿坑内部为可走入区域，矿石堆做成低矮 <0.45m 碎石滩贴边）
    var oreM = mat(0x3e3224, { roughness: 1 });
    for (var i = 0; i < 26; i++) {
      var ox = 17.5 * CELL + b.rng() * 9 * CELL, oz = 13.5 * CELL + b.rng() * 6 * CELL;
      if (Math.abs(ox - 22.5 * CELL) < 3 && Math.abs(oz - 16.5 * CELL) < 3) continue; // 避开 drill2
      var rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.35 + b.rng() * 0.35, 0), oreM);
      rock.scale.y = 0.55;
      rock.position.set(ox, 0.18, oz);
      b.group.add(rock);
    }
    // 外围荒漠平顶山（mesa，留天空间隔、多层台地与立体受光面）与抽油机井架群剪影
    var rigM = farMat(b, 0x6a5438, 0.25);
    for (var m = 0; m < 16; m++) {
      var ang = (m / 16) * Math.PI * 2 + (b.rng() - 0.5) * 0.16;
      var p1 = ringPos(114 + (b.rng() - 0.5) * 6, ang, 0);
      var h1 = 18 + b.rng() * 22, w1 = 22 + b.rng() * 14;
      var geoM = new THREE.CylinderGeometry(w1 * (0.38 + b.rng() * 0.12), w1 * 0.55, h1, 7);
      geoM.scale(1, 1, 0.65 + b.rng() * 0.5);
      farLitMesh(b, geoM, 0xa88c64, 0.52, p1.x, h1 / 2, p1.z, b.rng() * 3, 0.14);
      // 前方低矮台地（可选）
      if (b.rng() < 0.6) {
        var p2 = ringPos(99 + b.rng() * 5, ang + 0.08 + b.rng() * 0.06, 0);
        var h2 = 8 + b.rng() * 8, w2 = 16 + b.rng() * 10;
        var geoN = new THREE.CylinderGeometry(w2 * 0.42, w2 * 0.55, h2, 7);
        geoN.scale(1, 1, 0.7);
        farLitMesh(b, geoN, 0x8c6e48, 0.5, p2.x, h2 / 2, p2.z, b.rng() * 3, 0.12);
      }
    }
    // 远处抽油机与井架剪影（缓慢点头）
    [[-14, 36], [148, 48], [-14, 92], [148, 96]].forEach(function (p, idx2) {
      var g = new THREE.Group(); g.position.set(p[0], 0, p[1]); b.group.add(g);
      var baseM = new THREE.Mesh(new THREE.BoxGeometry(4, 1.2, 4), rigM); baseM.position.y = 0.6; g.add(baseM);
      var legA = new THREE.Mesh(new THREE.BoxGeometry(0.35, 13, 0.35), rigM); legA.position.set(-1.5, 6.5, 0); legA.rotation.z = 0.14; g.add(legA);
      var legB = legA.clone(); legB.position.x = 1.5; legB.rotation.z = -0.14; g.add(legB);
      var beam = new THREE.Mesh(new THREE.BoxGeometry(9, 0.55, 0.7), rigM); beam.position.set(1, 12.6, 0); g.add(beam);
      b._ticks.push(function (dt, t) { beam.rotation.z = Math.sin(t * 1.1 + idx2) * 0.16; });
    });
    // 热空气扬尘与钻机沙尘微粒
    makeParticles(b, 260, 0xb49668, 0.42, 0.26,
      function () { return { x: b.rng() * 140, y: 0.3 + b.rng() * 7, z: b.rng() * 108, vx: 0.6 + b.rng() * 0.7, vy: 0.08 + b.rng() * 0.15, ph: b.rng() * 6 }; },
      function (d, dt) { d.x += d.vx * dt; d.y += d.vy * dt; if (d.x > 142) d.x = 2; });
    [[8, 8], [22, 16], [36, 8]].forEach(function (p) {
      var q = cc(p[0], p[1]);
      lightPool(b, q.x, q.z, 0xff9a40, 7.5, 0.16, true, 0.03);
    });
  }

  /* ================= 第 5 章 · 数据枢纽（夜城） ================= */
  function buildHub() {
    var b = base('hub');
    rect(b, 5, 4, 7, 8, 3);
    rect(b, 16, 4, 6, 6, 3);
    rect(b, 27, 4, 8, 7, 3);
    rect(b, 16, 15, 6, 8, 3);
    rect(b, 5, 15, 6, 5, 3);
    rect(b, 36, 15, 5, 6, 3);
    room(b, 5, 24, 8, 6, 'n', '机房 A');     // 机房 A
    room(b, 29, 24, 10, 6, 'n', '机房 B');   // 机房 B
    rect(b, 24, 14, 2, 1, 2); rect(b, 24, 26, 2, 1, 2);
    rect(b, 13, 21, 1, 3, 2); rect(b, 33, 13, 3, 1, 2);
    // 服务器机柜（带网门面板细节，原位纯视觉）
    [[7, 26], [9, 26], [31, 26], [33, 26], [35, 26]].forEach(function (p) {
      var q = cc(p[0], p[1]);
      box(b.group, 0.86, 2.24, 0.86, mat(0x10161e), q.x, 1.12, q.z);
      box(b.group, 0.76, 2.1, 0.8, mat(0x1c2430), q.x, 1.1, q.z);
      box(b.group, 0.68, 1.8, 0.04, glow(0x2a5cb8), q.x, 1.15, q.z - 0.42);
      for (var s = 0; s < 6; s++) {
        box(b.group, 0.6, 0.08, 0.05, mat(0x0e141c), q.x, 0.45 + s * 0.28, q.z - 0.44);
        box(b.group, 0.06, 0.04, 0.06, bmat(b, 'srvLed' + (s % 2), s % 2 ? 0x50ffb0 : 0x58c8ff), q.x + 0.22, 0.45 + s * 0.28, q.z - 0.47);
      }
    });
    // 全息广告板（保留原位与点光，加支架与边框细节）
    [[14, 12, 0x8a6cff], [38, 12, 0x4a8cff], [24, 8, 0xff5a8a]].forEach(function (p) {
      var q = cc(p[0], p[1]);
      box(b.group, 3.4, 1.8, 0.1, glow(p[2]), q.x, 5.4, q.z);
      box(b.group, 3.7, 0.12, 0.18, mat(0x1c2030), q.x, 6.36, q.z);
      box(b.group, 3.7, 0.12, 0.18, mat(0x1c2030), q.x, 4.44, q.z);
      var l = new THREE.PointLight(p[2], 1.2, 14, 2);
      l.position.set(q.x, 4.6, q.z);
      b.group.add(l);
      lightPool(b, q.x, q.z + 2, p[2], 7.5, 0.2, true, 0.03);
    });
    [[22, 24], [14, 30], [38, 30], [24, 20]].forEach(function (p) { lampPost(b, p[0], p[1], 0xb0a0ff); });

    var tA = terminal(b, 8, 27, 0x4a8cff);
    var tB = terminal(b, 33, 28, 0x4a8cff);
    var ex = extractPad(b, 4, 13);

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: { termA: tA, termB: tB },
      survivorPoints: { informant: { x: pt(24, 18).x, z: pt(24, 18).z, name: '线人' } },
      extract: ex,
      spawns: [
        ['crawler', 14, 13], ['drone', 24, 12], ['crawler', 25, 24], ['crawler', 14, 24],
        ['drone', 34, 22], ['crawler', 38, 8], ['heavy', 24, 17], ['crawler', 36, 28]
      ],
      waveSpots: [[14, 12], [24, 22], [36, 22], [22, 28], [38, 12]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [25, 19, 4, 'crates'], [13, 25, 5, 'cabinet'], [29, 20, 5, 'cabinet'],
        [24, 30, 4, 'crates'], [39, 12, 5, 'machinery'], [14, 8, 4, 'crates'],
        [3, 22, 4, 'crates'], [26, 23, 5, 'cabinet'], [24, 21, 5, 'cabinet'],
        [38, 24, 5, 'machinery'], [12, 23, 4, 'crates'], [35, 22, 5, 'cabinet'],
        [22, 12, 4, 'crates'], [22, 25, 4, 'crates'], [12, 18, 4, 'crates']
      ]
    });
    dressHub(b);
    return ret;
  }

  function dressHub(b) {
    // 高楼屋顶设备（空调机组、水箱、天线，位于 y=11 屋顶）
    var v3Tops = [];
    for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) {
      if (b.solid[idx(x, y)] === 3) v3Tops.push([x, y]);
    }
    var acBoxes = [], tankList = [];
    v3Tops.forEach(function (c, i) {
      // 只在外沿或间隔位置放屋顶设备
      var edge = b.solid[idx(c[0] + 1, c[1])] !== 3 || b.solid[idx(c[0] - 1, c[1])] !== 3 || b.solid[idx(c[0], c[1] + 1)] !== 3 || b.solid[idx(c[0], c[1] - 1)] !== 3;
      if (!edge || i % 2) return;
      var p = cc(c[0], c[1]);
      acBoxes.push({ x: p.x - 0.5, y: 11.45, z: p.z, w: 1.3, h: 0.9, d: 1.1 });
      if (i % 4 === 0) tankList.push({ x: p.x + 0.6, y: 11.7, z: p.z + 0.5 });
    });
    instBoxes(b, acBoxes, mat(0x4a5464, { metalness: 0.5 }), true);
    tankList.forEach(function (t) { cyl(b.group, 0.75, 0.75, 1.4, mat(0x2e3848), t.x, t.y, t.z, 10); });

    // 女儿墙压顶（高楼周边一圈 0.5m 高女儿墙，放在 v=3 格边缘内缩 0.1m 处）
    var parapet = [];
    v3Tops.forEach(function (c) {
      var p = cc(c[0], c[1]);
      var wx = p.x, wz = p.z;
      if (c[1] === 0 || b.solid[idx(c[0], c[1] - 1)] !== 3) parapet.push({ x: wx, y: 11.25, z: wz - CELL / 2 + 0.12, w: CELL, h: 0.5, d: 0.2 });
      if (b.solid[idx(c[0], c[1] + 1)] !== 3) parapet.push({ x: wx, y: 11.25, z: wz + CELL / 2 - 0.12, w: CELL, h: 0.5, d: 0.2 });
      if (b.solid[idx(c[0] - 1, c[1])] !== 3) parapet.push({ x: wx - CELL / 2 + 0.12, y: 11.25, z: wz, w: 0.2, h: 0.5, d: CELL });
      if (b.solid[idx(c[0] + 1, c[1])] !== 3) parapet.push({ x: wx + CELL / 2 - 0.12, y: 11.25, z: wz, w: 0.2, h: 0.5, d: CELL });
    });
    instBoxes(b, parapet, mat(0x232b3c), false);

    // 霓虹竖招牌（贴 v=3 外立面，厚 0.14m 不侵入通道，底部高度 4.7m 以上避开地面视线/门洞）
    var neonColors = [0xff4ab8, 0x4ae8ff, 0x8a6cff, 0xffb84a];
    var neonMats = neonColors.map(function (c) { return new THREE.MeshBasicMaterial({ color: c }); });
    var texts = ['霓虹数据', '深渊网络', '新港枢纽', '赫尔墨斯'];
    var placedSigns = 0;
    for (var s2 = 0; s2 < v3Tops.length && placedSigns < 10; s2 += 5) {
      var c = v3Tops[s2];
      var dir = [[0, 1], [0, -1], [1, 0], [-1, 0]][placedSigns % 4];
      if (b.solid[idx(c[0] + dir[0], c[1] + dir[1])] !== 0) continue;
      var p = cc(c[0], c[1]);
      var sx = p.x + dir[0] * (CELL / 2 + 0.09), sz = p.z + dir[1] * (CELL / 2 + 0.09);
      var ry = Math.atan2(dir[0], dir[1]);
      makeSign(b, texts[placedSigns % texts.length], 'DATA-0' + (placedSigns + 1), sx, 7.6, sz, ry, 1.25, 4.2, '#141026', '#' + neonColors[placedSigns % 4].toString(16).slice(-6).padStart(6, '0'));
      placedSigns++;
    }
    b._ticks.push(function (dt, t) {
      var k = 0.82 + Math.sin(t * 2.4) * 0.18;
      neonMats.forEach(function (m, i) { m.color.setHex(neonColors[i]).multiplyScalar(k); });
    });

    // 街道斑马线与车道虚线贴花
    for (var zLine = 0; zLine < 8; zLine++) {
      flatStrip(b, 0.9, 2.6, 0x8a94a8, 0.35, 70.4 - 4.2, (14 + zLine * 2.4) * CELL, 0, 0.018);
    }
    for (var xLine = 0; xLine < 18; xLine++) {
      if (xLine % 2 === 0) flatStrip(b, 2.2, 0.18, 0x8a7ac8, 0.3, (13 + xLine) * CELL, 78.4, 0, 0.018);
    }

    // 护栏段放在矮掩体顶面（v=2 上方加装金属栏杆，增加街道隔离层次）
    var railPosts = [], railBars = [];
    for (var y = 0; y < MH; y++) for (var x = 0; x < MW; x++) {
      if (b.solid[idx(x, y)] !== 2) continue;
      if ((x + y) % 2 !== 0) continue;
      var q = cc(x, y);
      railBars.push({ x: q.x, y: 2.05, z: q.z - 1.2, w: CELL * 0.92, h: 0.08, d: 0.08 });
      railBars.push({ x: q.x, y: 1.65, z: q.z - 1.2, w: CELL * 0.92, h: 0.05, d: 0.05 });
      railPosts.push({ x: q.x - 1.3, y: 1.6, z: q.z - 1.2, w: 0.08, h: 0.9, d: 0.08 });
      railPosts.push({ x: q.x + 1.3, y: 1.6, z: q.z - 1.2, w: 0.08, h: 0.9, d: 0.08 });
    }
    instBoxes(b, railBars, mat(0x5a6680, { metalness: 0.7 }), false);
    instBoxes(b, railPosts, mat(0x4a5468, { metalness: 0.7 }), false);

    // 缓转全息环与悬浮菱形（围绕全息板下方/高处，高于 5.0m）
    [[14, 12], [38, 12], [24, 8]].forEach(function (p, i) {
      var q = cc(p[0], p[1]);
      var ring = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.05, 6, 36), new THREE.MeshBasicMaterial({ color: neonColors[i % 4], transparent: true, opacity: 0.7 }));
      ring.position.set(q.x, 7.6, q.z);
      ring.rotation.x = Math.PI / 2.3;
      b.group.add(ring);
      b._ticks.push(function (dt, t) { ring.rotation.z += dt * 0.8; ring.position.y = 7.6 + Math.sin(t * 1.6 + i) * 0.2; });
    });

    // 外围夜城高楼天际线（带亮窗纹理，不受雾吞没）
    var winTex = ctex(b, 'skyline_win', 128, 256, function (g) {
      g.fillStyle = '#17142a'; g.fillRect(0, 0, 128, 256);
      for (var y = 0; y < 32; y++) {
        for (var x = 0; x < 8; x++) {
          if (b.rng() < 0.24) {
            g.fillStyle = ['#6a5ab0', '#4a98b8', '#b08a56'][Math.floor(b.rng() * 3)];
            g.fillRect(x * 16 + 4, y * 8 + 2, 9, 4);
          }
        }
      }
    }, true);
    winTex.repeat.set(1, 2);
    var skyMat = new THREE.MeshBasicMaterial({ map: winTex, color: 0xa8a0d8, fog: false });
    for (var m = 0; m < 42; m++) {
      var ang = (m / 42) * Math.PI * 2;
      var p1 = ringPos(106 + (m % 3) * 6, ang, 0);
      var h = 28 + ((m * 31) % 38), w = 12 + (m % 3) * 4;
      farBox(b, skyMat, w, h, w, p1.x, h / 2, p1.z, ang);
    }

    // 夜城细雨与霓虹倒影光斑
    makeRain(b, 900, 0x8a9ad8, 0.3);
    makeParticles(b, 160, 0x9a8ae0, 0.2, 0.26,
      function () { return { x: b.rng() * 140, y: b.rng() * 8 + 0.2, z: b.rng() * 108, vy: -0.2, ph: b.rng() * 6 }; },
      function (d, dt, t) { d.y += Math.sin(t + d.ph) * 0.1 * dt; d.x += dt * 0.15; });
  }

  /* ================= 第 6 章 · 王座（轨道平台） ================= */
  function buildThrone() {
    var b = base('throne');
    room(b, 16, 4, 12, 9, 's', '核心主厅');
    rect(b, 6, 8, 1, 6, 1); rect(b, 12, 8, 1, 6, 1);
    rect(b, 31, 8, 1, 6, 1); rect(b, 37, 8, 1, 6, 1);
    rect(b, 18, 22, 8, 1, 2);
    rect(b, 10, 20, 1, 4, 2); rect(b, 33, 20, 1, 4, 2);
    for (var i = 0; i < 5; i++) {
      var q = cc(8 + i * 6, 17);
      box(b.group, 0.14, 0.04, 26 * CELL * 0.5, glow(0xff4a3a), q.x, 0.05, cc(0, 17).z);
    }
    // 星空
    var starGeo = new THREE.BufferGeometry();
    var sp = [];
    for (var s = 0; s < 900; s++) {
      var th = b.rng() * Math.PI * 2, ph = Math.acos(b.rng() * 2 - 1);
      var r = 108;
      sp.push(r * Math.sin(ph) * Math.cos(th), Math.abs(r * Math.cos(ph)) * 0.9 + 4, r * Math.sin(ph) * Math.sin(th));
    }
    starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
    var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xcdd8ff, size: 0.55, sizeAttenuation: true }));
    b.group.add(stars);
    // 远处的地球
    var earth = new THREE.Mesh(
      new THREE.SphereGeometry(26, 32, 24),
      new THREE.MeshStandardMaterial({ color: 0x2a6ac8, roughness: 0.7, metalness: 0.1, emissive: 0x0a2a5a, emissiveIntensity: 0.55 })
    );
    earth.position.set(-60, 26, -95);
    b.group.add(earth);
    var cloud = new THREE.Mesh(
      new THREE.SphereGeometry(26.4, 24, 18),
      new THREE.MeshBasicMaterial({ color: 0x9fc8ff, transparent: true, opacity: 0.16 })
    );
    cloud.position.copy(earth.position);
    b.group.add(cloud);
    [[16, 18], [28, 18], [22, 26]].forEach(function (p) { lampPost(b, p[0], p[1], 0xff8a6a); });

    var g1 = generator(b, 9, 10);
    var g2 = generator(b, 34, 10);
    var g3 = generator(b, 22, 26);
    var core = mainCore(b, 22, 7);
    var ex = extractPad(b, 22, 31, false);   // 王座：升降梯撤离，不用直升机

    var ret = {
      b: b, start: { x: cc(22, 30).x, z: cc(22, 30).z, yaw: 0 },
      targets: { gen1: g1, gen2: g2, gen3: g3, core: core },
      survivorPoints: {
        eng1: { x: pt(9, 15).x, z: pt(9, 15).z, name: '工程师甲' },
        eng2: { x: pt(35, 15).x, z: pt(35, 15).z, name: '工程师乙' }
      },
      extract: ex,
      spawns: [
        ['crawler', 16, 16], ['crawler', 28, 16], ['drone', 12, 22], ['drone', 32, 22],
        ['heavy', 22, 18], ['crawler', 9, 16], ['crawler', 34, 16]
      ],
      waveSpots: [[12, 14], [32, 14], [16, 24], [28, 24], [22, 20]],
      bossPos: { x: cc(22, 10).x, z: cc(22, 10).z }
    };

    finishMap(b, ret, {
      extra: [
        [14, 26, 4, 'crates'], [30, 26, 4, 'crates'], [13, 6, 5, 'cabinet'],
        [31, 6, 5, 'cabinet'], [26, 16, 4, 'crates'], [8, 27, 4, 'crates'],
        [36, 27, 4, 'crates'], [19, 27, 5, 'machinery']
      ]
    });
    dressThrone(b, core);
    return ret;
  }

  function dressThrone(b, core) {
    // 地面能量导管：沿 BFS 地板路径从主核心连接三台发生器（贴地发光细管，不穿墙）
    var targets = [[9, 10], [34, 10], [22, 26]];
    var conduitMat = bmat(b, 'energyPipe', 0x4ae8ff);
    targets.forEach(function (t) {
      var path = findGridPath(b, [22, 7], t);
      if (!path) return;
      for (var i = 0; i < path.length - 1; i++) {
        var a = cc(path[i][0], path[i][1]), c = cc(path[i + 1][0], path[i + 1][1]);
        var dx = c.x - a.x, dz = c.z - a.z, len = Math.sqrt(dx * dx + dz * dz);
        var m = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.04, len + 0.2), conduitMat);
        m.position.set((a.x + c.x) / 2, 0.045, (a.z + c.z) / 2);
        m.rotation.y = Math.atan2(dx, dz);
        b.group.add(m);
        // 导管两侧金属护条
        var r1 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.07, len + 0.2), mat(0x2a3442));
        r1.position.set(m.position.x, 0.045, m.position.z); r1.rotation.y = m.rotation.y;
        r1.translateX(0.16);
        b.group.add(r1);
      }
    });

    // 地面安全引导线（黄白低饱和）
    for (var y = 13; y <= 29; y += 2) {
      flatStrip(b, 0.16, 2.2, 0xd8b860, 0.45, 21.2 * CELL, (y + 0.5) * CELL, 0, 0.02);
      flatStrip(b, 0.16, 2.2, 0xd8b860, 0.45, 23.8 * CELL, (y + 0.5) * CELL, 0, 0.02);
    }

    // 主核心外围全息星图环（半径 3.2m，高度 4.1m，低于运镜相机）
    var ringG = new THREE.Group();
    ringG.position.set(core.x, 4.05, core.z);
    b.group.add(ringG);
    var r1 = new THREE.Mesh(new THREE.TorusGeometry(3.1, 0.04, 6, 48), bmat(b, 'holoRing1', 0x5af2ff));
    r1.rotation.x = Math.PI / 2; ringG.add(r1);
    var r2 = new THREE.Mesh(new THREE.TorusGeometry(2.4, 0.03, 6, 40), bmat(b, 'holoRing2', 0xff5a4a));
    r2.rotation.x = Math.PI / 2.2; r2.rotation.y = 0.4; ringG.add(r2);
    b._ticks.push(function (dt) { ringG.rotation.y += dt * 0.45; r2.rotation.z += dt * 0.6; });

    // 外围平台护栏（装在边界墙顶 y=4.4 上）
    var railM = mat(0x4a5464, { metalness: 0.6 });
    var posts = [], bars = [];
    for (var x = 2; x < MW - 2; x += 1) {
      if (x % 2 === 0) {
        posts.push({ x: (x + 0.5) * CELL, y: 4.95, z: 2 * CELL + 0.25, w: 0.1, h: 1.0, d: 0.1 });
        posts.push({ x: (x + 0.5) * CELL, y: 4.95, z: (MH - 2) * CELL - 0.25, w: 0.1, h: 1.0, d: 0.1 });
      }
    }
    bars.push({ x: 22 * CELL, y: 5.42, z: 2 * CELL + 0.25, w: 40 * CELL, h: 0.08, d: 0.08 });
    bars.push({ x: 22 * CELL, y: 5.42, z: (MH - 2) * CELL - 0.25, w: 40 * CELL, h: 0.08, d: 0.08 });
    instBoxes(b, posts, railM, false);
    instBoxes(b, bars, railM, false);

    // 平台外围空间站外环桁架、太阳能帆板阵列与对接舱段（fog:false）
    var trussM = farMat(b, 0x2c3648, 0.0), panelM = farMat(b, 0x1a2c5c, 0.0), hullM = farMat(b, 0x364154, 0.0);
    for (var s2 = 0; s2 < 28; s2++) {
      var ang = (s2 / 28) * Math.PI * 2;
      var p = ringPos(112, ang, 0);
      farBox(b, trussM, 24, 2.2, 2.2, p.x, 14 + Math.sin(ang * 3) * 3, p.z, -ang + Math.PI / 2);
      if (s2 % 2 === 0) {
        farBox(b, panelM, 10, 0.4, 22, p.x, 15.2, p.z, -ang);
      }
    }
    // 大型太阳能帆板翼（在西北/东北高处）
    [[-20, -20], [160, -16], [156, 118]].forEach(function (p) {
      farBox(b, hullM, 3, 3, 26, p[0], 18, p[1]);
      for (var k = -2; k <= 2; k++) {
        farBox(b, panelM, 14, 0.25, 4.4, p[0], 18, p[1] + k * 5);
      }
    });
    // 航行频闪灯珠（红/白交替）
    var beaconMatA = new THREE.MeshBasicMaterial({ color: 0xff3a2a, fog: false });
    var beaconMatB = new THREE.MeshBasicMaterial({ color: 0xffe8d0, fog: false });
    for (var bIdx = 0; bIdx < 12; bIdx++) {
      var ba = (bIdx / 12) * Math.PI * 2;
      var bp = ringPos(104, ba, 0);
      var bm = new THREE.Mesh(new THREE.SphereGeometry(0.55, 6, 5), bIdx % 2 ? beaconMatA : beaconMatB);
      bm.position.set(bp.x, 22, bp.z);
      b.group.add(bm);
    }
    b._ticks.push(function (dt, t) {
      var on = Math.sin(t * 3.2) > 0.2;
      beaconMatA.color.setHex(on ? 0xff3a2a : 0x401210);
      beaconMatB.color.setHex(!on ? 0xffe8d0 : 0x554840);
    });

    // 核心周围电弧微尘粒子
    makeParticles(b, 120, 0x6ae8ff, 0.2, 0.55,
      function () {
        var a = b.rng() * Math.PI * 2, r = 1.6 + b.rng() * 3.2;
        return { x: core.x + Math.cos(a) * r, y: 0.4 + b.rng() * 3.6, z: core.z + Math.sin(a) * r, a: a, r: r, vy: 0.4 + b.rng() * 0.5 };
      },
      function (d, dt) { d.a += dt * 0.8; d.y += d.vy * dt; if (d.y > 4.2) d.y = 0.4; d.x = core.x + Math.cos(d.a) * d.r; d.z = core.z + Math.sin(d.a) * d.r; });
  }

  // 简单 BFS 网格路径（用于贴地管线布线）
  function findGridPath(b, from, to) {
    var prev = new Int32Array(MW * MH).fill(-1);
    var s = idx(from[0], from[1]), t = idx(to[0], to[1]);
    if (b.solid[s] !== 0 || b.solid[t] !== 0) return null;
    prev[s] = s;
    var q = [s], h = 0;
    while (h < q.length) {
      var c = q[h++];
      if (c === t) break;
      var cx = c % MW, cy = (c / MW) | 0;
      var nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
      for (var i = 0; i < 4; i++) {
        var nx = cx + nb[i][0], ny = cy + nb[i][1];
        if (nx < 0 || ny < 0 || nx >= MW || ny >= MH) continue;
        var ni = idx(nx, ny);
        if (prev[ni] !== -1 || b.solid[ni] !== 0) continue;
        prev[ni] = c;
        q.push(ni);
      }
    }
    if (prev[t] === -1) return null;
    var out = [];
    var cur = t;
    while (cur !== s) { out.unshift([cur % MW, (cur / MW) | 0]); cur = prev[cur]; }
    out.unshift(from);
    // 压缩共线段
    var comp = [out[0]];
    for (var k = 1; k < out.length - 1; k++) {
      var p0 = comp[comp.length - 1], p1 = out[k], p2 = out[k + 1];
      if ((p0[0] === p1[0] && p1[0] === p2[0]) || (p0[1] === p1[1] && p1[1] === p2[1])) continue;
      comp.push(p1);
    }
    comp.push(out[out.length - 1]);
    return comp;
  }

  /* ================= 第 7 章 · 熔炉防线（地下熔炼能源厂） ================= */
  function furnaceTank(b, cx, cy) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    cyl(g, 1.7, 1.9, 0.6, mat(0x3a2e28), 0, 0.3, 0);
    cyl(g, 1.45, 1.45, 4.8, mat(0x4a3a30, { metalness: 0.55 }), 0, 2.9, 0, 12);
    cyl(g, 0.5, 1.45, 0.8, mat(0x5a4438), 0, 5.7, 0, 12);
    cyl(g, 1.5, 1.5, 0.32, glow(0xff5a1a), 0, 2.0, 0, 12);
    cyl(g, 1.5, 1.5, 0.32, glow(0xff5a1a), 0, 4.4, 0, 12);
    // 细节补装：铆钉箍、观察火口、排烟管架
    cyl(g, 1.52, 1.52, 0.16, mat(0x2e241e, { metalness: 0.65 }), 0, 3.2, 0, 12);
    cyl(g, 0.55, 0.55, 2.6, mat(0x2c2420, { metalness: 0.6 }), 0, 7.3, 0, 10);
    box(g, 0.7, 0.85, 0.3, mat(0x2a201a), 0, 3.2, 1.42);
    box(g, 0.48, 0.55, 0.06, glow(0xff8a2a), 0, 3.2, 1.6);
    // 排烟消烟小火花由 dressFoundry 统一加
    var l = new THREE.PointLight(0xff6a2a, 2.0, 20, 2);
    l.position.set(0, 3.2, 0);
    g.add(l);
    b.group.add(g);
  }

  function buildFoundry() {
    var b = base('foundry');
    room(b, 15, 11, 14, 11, 'nsew', '主控大厅');
    room(b, 4, 12, 7, 9, 'e', '西冷却泵');
    room(b, 33, 12, 7, 9, 'w', '东冷却泵');
    rect(b, 19, 7, 6, 1, 2);
    rect(b, 6, 24, 3, 1, 2); rect(b, 35, 24, 3, 1, 2);

    [[12, 6], [31, 6], [12, 26], [31, 26]].forEach(function (p) { furnaceTank(b, p[0], p[1]); });
    for (var i = 0; i < 3; i++) {
      var q = cc(20 + i * 2, 4);
      box(b.group, 0.22, 0.04, 4.5 * CELL, glow(0xff5a1a), q.x, 0.04, q.z);
      var q2 = cc(20 + i * 2, 23);
      box(b.group, 0.22, 0.04, 4.5 * CELL, glow(0xff5a1a), q2.x, 0.04, q2.z + 1.5 * CELL);
    }
    [[17, 16], [27, 16], [22, 13], [22, 19], [8, 22], [36, 22]].forEach(function (p) { lampPost(b, p[0], p[1], 0xff8a40); });
    [[16, 13], [26, 19], [11, 9], [32, 9]].forEach(function (p) { crate(b, p[0], p[1], 0x4a3830); });

    var pump1 = heatTower(b, 7, 16);
    var pump2 = heatTower(b, 36, 16);
    var coreTerm = terminal(b, 22, 16, 0xff7a30);
    var ex = extractPad(b, 22, 29, false);   // 熔炉防线：地下二层，不用直升机

    var ret = {
      b: b, start: { x: cc(22, 30).x, z: cc(22, 30).z, yaw: 0 },
      devices: { pump1: pump1, pump2: pump2, coreTerm: coreTerm },
      extract: ex,
      introFocus: [pt(22, 29), pt(7, 16), pt(22, 16)],
      spawns: [
        ['crawler', 13, 6], ['crawler', 31, 6], ['drone', 8, 23], ['drone', 35, 23],
        ['crawler', 22, 6], ['heavy', 14, 24], ['crawler', 30, 24]
      ],
      waveSpots: [[6, 6], [22, 5], [37, 6], [6, 27], [37, 27], [22, 26], [13, 15], [31, 15]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [13, 21, 4, 'ingot'], [31, 21, 4, 'ingot'], [18, 28, 5, 'machinery'],
        [26, 28, 5, 'machinery'], [17, 5, 4, 'crates'], [27, 5, 4, 'crates'],
        [10, 11, 5, 'machinery'], [34, 11, 5, 'machinery']
      ]
    });
    dressFoundry(b);
    return ret;
  }

  function dressFoundry(b) {
    // 熔岩槽两侧黄黑警示边线 + 地面橙光池
    for (var i = 0; i < 3; i++) {
      var cx = (20.5 + i * 2) * CELL;
      [-4, 1].forEach(function (seg) {
        var zc = cc(0, seg).z + (seg > 0 ? 1.5 * CELL : 0);
        var len = 4.5 * CELL;
        flatStrip(b, 0.18, len, 0xc89a30, 0.55, cx - 0.32, zc, 0, 0.02);
        flatStrip(b, 0.18, len, 0xc89a30, 0.55, cx + 0.32, zc, 0, 0.02);
      });
    }
    for (var lx = 20; lx <= 24; lx += 2) {
      lightPool(b, (lx + 0.5) * CELL, 4.5 * CELL, 0xff5a1a, 5.5, 0.2, true, 0.03);
      lightPool(b, (lx + 0.5) * CELL, 26.2 * CELL, 0xff5a1a, 5.5, 0.2, true, 0.03);
    }

    // 冷却泵车间与主控大厅沿墙保温输热管 + 法兰环 + 阀门手轮
    var pipeM = mat(0x5c4638, { metalness: 0.6, roughness: 0.4 });
    var flangeM = mat(0x302620, { metalness: 0.7 });
    var valveM = mat(0xc84a2a, { metalness: 0.4 });
    [[12 * CELL - 0.35, 12.4 * CELL, 19.6 * CELL], [32 * CELL + 0.35, 12.4 * CELL, 19.6 * CELL]].forEach(function (p) {
      var x = p[0], z0 = p[1], z1 = p[2], len = z1 - z0, zc = (z0 + z1) / 2;
      var pipe = cyl(b.group, 0.26, 0.26, len, pipeM, x, 2.75, zc, 10);
      pipe.rotation.x = Math.PI / 2;
      for (var z = z0 + 1.5; z < z1; z += 3.2) {
        var f = cyl(b.group, 0.33, 0.33, 0.16, flangeM, x, 2.75, z, 10);
        f.rotation.x = Math.PI / 2;
      }
      var wheel = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.035, 6, 16), valveM);
      wheel.position.set(x + (x < 70 ? 0.32 : -0.32), 2.3, zc);
      wheel.rotation.y = Math.PI / 2;
      b.group.add(wheel);
      box(b.group, 0.5, 0.7, 0.4, mat(0x3a3028), x, 1.6, zc);
    });
    // 沿外围墙顶架设高位输热总管（y=4.65，高于墙顶且在运镜半径之外区域）
    var header = cyl(b.group, 0.32, 0.32, 38 * CELL, pipeM, 22 * CELL, 4.75, 2 * CELL + 0.45, 10);
    header.rotation.z = Math.PI / 2;

    // 冷却泵间歇蒸汽烟团
    makeParticles(b, 90, 0x9a8c80, 1.6, 0.16,
      function (init) {
        var left = b.rng() < 0.5;
        return { x: left ? 7.5 * CELL + b.rng() * 2 : 35.5 * CELL + b.rng() * 2, y: init ? b.rng() * 5 : 2.4, z: 15 * CELL + b.rng() * 4 * CELL, vy: 1.2 + b.rng(), vx: (b.rng() - 0.5) * 0.5, life: b.rng() * 3 };
      },
      function (d, dt) { d.y += d.vy * dt; d.x += d.vx * dt; d.life += dt; if (d.life > 4.2) d.dead = true; });

    // 火星余烬上升粒子（橙红，非纯白）
    makeParticles(b, 280, 0xff7a2a, 0.22, 0.7,
      function (init) {
        var tank = [[12, 6], [31, 6], [12, 26], [31, 26]][Math.floor(b.rng() * 4)];
        var useLava = b.rng() < 0.5;
        var x = useLava ? (20.5 + Math.floor(b.rng() * 3) * 2) * CELL + (b.rng() - 0.5) : cc(tank[0], tank[1]).x + (b.rng() - 0.5) * 4;
        var z = useLava ? (b.rng() < 0.5 ? (2 + b.rng() * 5) * CELL : (23 + b.rng() * 6) * CELL) : cc(tank[0], tank[1]).z + (b.rng() - 0.5) * 4;
        return { x: x, y: init ? b.rng() * 9 : 0.2, z: z, vy: 1.2 + b.rng() * 1.8, ph: b.rng() * 6 };
      },
      function (d, dt, t) { d.y += d.vy * dt; d.x += Math.sin(t * 2 + d.ph) * dt * 0.4; });

    // 外围高炉、双曲冷却塔、烟囱群与储罐（成组错落布置，留出暗色夜空间隔，带立体明暗面）
    var bandMat = new THREE.MeshBasicMaterial({ color: 0xff5a1a, fog: false });
    var clusterAngles = [0.1, 0.72, 1.38, 2.2, 2.95, 3.7, 4.45, 5.4];
    var sCol = 0x3a2218, sCol2 = 0x4c2a1a;
    clusterAngles.forEach(function (baseAng, ci) {
      var ang = baseAng + (b.rng() - 0.5) * 0.15;
      // 冷却塔（Lathe 双曲轮廓）
      if (ci % 2 === 0) {
        var pts = [new THREE.Vector2(10.5, 0), new THREE.Vector2(8.2, 8), new THREE.Vector2(6.4, 16), new THREE.Vector2(6.8, 24), new THREE.Vector2(7.6, 30)];
        var ct = new THREE.LatheGeometry(pts, 14);
        var p = ringPos(112 + b.rng() * 5, ang, 0);
        farLitMesh(b, ct, sCol, 0.5, p.x, 0, p.z, 0, 0.06);
      }
      // 高炉与烟囱高低错落
      for (var k = 0; k < 3; k++) {
        var a2 = ang + (k - 1) * 0.13 + (b.rng() - 0.5) * 0.04;
        var p2 = ringPos(105 + k * 5 + b.rng() * 4, a2, 0);
        var h = 26 + b.rng() * 28, rTop = 1.6 + b.rng() * 1.6, rBot = 3.2 + b.rng() * 2.5;
        farLitMesh(b, new THREE.CylinderGeometry(rTop, rBot, h, 10), k === 1 ? sCol2 : sCol, 0.5, p2.x, h / 2, p2.z, b.rng(), 0.08);
        if (k !== 1) {
          var band = new THREE.Mesh(new THREE.CylinderGeometry(rTop * 1.03, rTop * 1.08, 1.1, 10), bandMat);
          band.position.set(p2.x, h * 0.74, p2.z);
          b.group.add(band);
        } else {
          // 高炉顶部炉盖
          farLitMesh(b, new THREE.CylinderGeometry(0.8, rTop * 1.3, 4, 10), sCol2, 0.5, p2.x, h + 2, p2.z, 0, 0);
        }
      }
      // 卧罐/球罐组
      var pt = ringPos(102, ang + 0.22, 0);
      farLitMesh(b, new THREE.CylinderGeometry(5.5, 5.5, 8.5, 12), sCol2, 0.52, pt.x, 4.25, pt.z, 0, 0.05);
    });
  }

  /* ================= 第 8 章 · 静默档案（浓雾港区仓储档案库） ================= */
  function buildArchive() {
    var b = base('archive');
    room(b, 4, 4, 11, 9, 'se', '档案库 A');   // 西北档案库
    room(b, 29, 4, 11, 9, 'sw', '冷藏库 B');  // 东北冷藏库
    room(b, 17, 21, 10, 8, 'nw', '保税库 C'); // 中南保税库
    // 集装箱高箱巷道（编码 6：多色波纹集装箱，位置与阻挡属性不变）
    rect(b, 18, 5, 2, 7, 6); rect(b, 25, 6, 2, 6, 6);
    rect(b, 6, 15, 6, 2, 6); rect(b, 6, 19, 6, 2, 6);
    rect(b, 32, 15, 6, 2, 6); rect(b, 32, 19, 6, 2, 6);
    rect(b, 15, 15, 2, 1, 2); rect(b, 28, 15, 2, 1, 2);
    rect(b, 15, 18, 2, 1, 2); rect(b, 28, 18, 2, 1, 2);
    [[16, 23], [28, 23], [3, 15], [40, 15], [22, 16]].forEach(function (p) { crate(b, p[0], p[1], 0x2a424e); });
    [[12, 13], [22, 13], [32, 13], [13, 22], [31, 22], [22, 30]].forEach(function (p) { lampPost(b, p[0], p[1], 0x6ae0ff); });

    var ex = extractPad(b, 38, 29);

    var ret = {
      b: b, start: { x: cc(6, 30).x, z: cc(6, 30).z, yaw: 0.35 },
      devices: {},
      collectPoints: { arc1: pt(7, 8), arc2: pt(36, 8), arc3: pt(22, 25), arc4: pt(8, 17) },
      extract: ex,
      introFocus: [pt(6, 30), pt(7, 8), pt(22, 25)],
      spawns: [
        ['crawler', 16, 9], ['drone', 28, 9], ['crawler', 12, 17], ['crawler', 34, 17],
        ['drone', 22, 17], ['heavy', 18, 29], ['crawler', 30, 29], ['drone', 7, 13]
      ],
      waveSpots: [[22, 14], [14, 13], [29, 13], [4, 24], [40, 24], [12, 30], [30, 30]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [14, 12, 5, 'forklift'], [30, 12, 4, 'tarp'], [22, 11, 4, 'tarp'],
        [13, 26, 4, 'crates'], [31, 27, 5, 'forklift'], [22, 31, 4, 'crates'],
        [14, 16, 5, 'cabinet'], [30, 17, 5, 'cabinet'], [24, 19, 5, 'machinery'],
        [16, 25, 4, 'tarp'], [9, 23, 5, 'cabinet'], [35, 23, 5, 'machinery']
      ]
    });
    // 库内额外堆高车/托盘掩体（位于集装箱巷道间空地，经保护与 BFS 过滤）
    dressArchive(b);
    return ret;
  }

  // 扩展 4 号掩体的防水布货堆与 5 号掩体的堆高车外观（通过覆盖 buildCover 的方式在收尾前处理）
  var _origBuildCover = buildCover;
  buildCover = function (b, cx, cy, code, kindHint) {
    if (code === 4 && kindHint === 'tarp') {
      var p = cc(cx, cy);
      var g = new THREE.Group(); g.position.set(p.x, 0, p.z); b.group.add(g);
      var tarpM = mat(0x2c4c58, { roughness: 0.92, metalness: 0.05 });
      pushBody(b, box(g, 2.4, 1.1, 2.0, tarpM, 0, 0.55, 0));
      var top = pushBody(b, box(g, 2.2, 0.35, 1.8, mat(0x345864, { roughness: 0.95 }), 0, 1.22, 0));
      top.rotation.z = 0.03;
      // 绑扎绳与木托盘底座
      box(g, 2.55, 0.12, 2.1, mat(0x4a3c28), 0, 0.06, 0);
      box(g, 0.08, 1.35, 2.04, mat(0x1a2428), -0.7, 0.66, 0);
      box(g, 0.08, 1.35, 2.04, mat(0x1a2428), 0.7, 0.66, 0);
      b._coverCells.push([cx, cy]);
      return;
    }
    if (code === 5 && kindHint === 'forklift') {
      var q = cc(cx, cy);
      var fg = new THREE.Group(); fg.position.set(q.x, 0, q.z); fg.rotation.y = (cx % 2 ? 0.6 : -1.2); b.group.add(fg);
      var bodyM = mat(0xc89628, { roughness: 0.65, metalness: 0.3 });
      var darkM = mat(0x1c2024);
      pushBody(b, box(fg, 1.3, 1.0, 2.2, bodyM, 0, 0.78, 0));
      pushBody(b, box(fg, 1.2, 0.45, 1.0, bodyM, 0, 1.42, -0.4));
      // 护顶架与门架、货叉
      [[-0.58, -0.85], [0.58, -0.85], [-0.58, 0.85], [0.58, 0.85]].forEach(function (s) {
        box(fg, 0.08, 1.3, 0.08, darkM, s[0], 1.9, s[1]);
      });
      box(fg, 1.3, 0.1, 1.9, darkM, 0, 2.55, 0);
      box(fg, 1.24, 2.3, 0.12, darkM, 0, 1.2, 1.18);
      box(fg, 0.14, 0.06, 1.1, mat(0x555e64), -0.38, 0.12, 1.8);
      box(fg, 0.14, 0.06, 1.1, mat(0x555e64), 0.38, 0.12, 1.8);
      [[-0.62, -0.7], [0.62, -0.7], [-0.62, 0.7], [0.62, 0.7]].forEach(function (s) {
        var w = cyl(fg, 0.3, 0.3, 0.22, darkM, s[0], 0.3, s[1], 10); w.rotation.z = Math.PI / 2;
      });
      b._coverCells.push([cx, cy]);
      return;
    }
    if (code === 4 && kindHint === 'ingot') {
      var ip = cc(cx, cy);
      var ig = new THREE.Group(); ig.position.set(ip.x, 0, ip.z); b.group.add(ig);
      var stM = mat(0x4e5358, { metalness: 0.75, roughness: 0.35 });
      box(ig, 2.6, 0.14, 2.0, mat(0x3a2c20), 0, 0.07, 0);
      for (var r = 0; r < 4; r++) {
        var rowM = pushBody(b, box(ig, 2.3 - r * 0.08, 0.3, 1.6 - r * 0.05, stM, 0, 0.3 + r * 0.31, 0));
        rowM.rotation.y = (r % 2) * 0.08;
      }
      b._coverCells.push([cx, cy]);
      return;
    }
    _origBuildCover(b, cx, cy, code, kindHint);
  };

  function dressArchive(b) {
    // 地面货位线与编号喷绘（A1/B2/C3 等，非发光）
    var bayTex = function (txt) {
      return ctex(b, 'bay_' + txt, 128, 128, function (g) {
        g.strokeStyle = 'rgba(180,160,70,0.7)'; g.lineWidth = 6;
        g.strokeRect(8, 8, 112, 112);
        g.fillStyle = 'rgba(190,180,130,0.72)';
        g.font = 'bold 52px monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(txt, 64, 68);
      }, false);
    };
    [['A1', 16, 9], ['A2', 22, 15], ['B1', 29, 16], ['C1', 14, 23], ['C2', 30, 24], ['D1', 38, 25]].forEach(function (it) {
      var p = cc(it[1], it[2]);
      var m = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), new THREE.MeshBasicMaterial({ map: bayTex(it[0]), transparent: true, opacity: 0.7, depthWrite: false }));
      m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.02, p.z);
      b.group.add(m);
    });
    // 木托盘堆（扁平贴地 <0.35m 视觉件，贴库房外墙边）
    var palletM = mat(0x5a4630, { roughness: 0.9 });
    [[3.4, 13.2], [40.5, 13.2], [16.4, 30.5], [27.5, 30.5]].forEach(function (s) {
      for (var k = 0; k < 3; k++) box(b.group, 1.2, 0.1, 1.2, palletM, s[0], 0.06 + k * 0.12, s[1]);
    });
    // 仓库外大型门式龙门吊地标（两台 A 字门架立于东侧外墙外 3.7m，主梁沿 Z 顺墙贯通 76m，从院内侧面完整看全双门架+长桥架；梁底 23m 高于运镜最高 14m）
    var craneCol = 0x3a8496, craneYellow = 0xd89a2e, cableCol = 0x1a2c34;
    var craneM = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false });
    function cranePart(w, h, d, x, y, z, col, rx, rz) {
      var geo = new THREE.BoxGeometry(w, h, d);
      var g = tintGeo(geo, col, 0.55, b, 0.04);
      var m = new THREE.Mesh(g, craneM);
      m.position.set(x, y, z);
      if (rx) m.rotation.x = rx;
      if (rz) m.rotation.z = rz;
      b.group.add(m);
      return m;
    }
    var cxLeg = 144.5; // 外墙外缘 x=140.8，门架紧贴外墙外侧
    var legZs = [20, 86];
    legZs.forEach(function (z) {
      // 门架四立柱（在 Z 向略微外撇形成宽门架）
      [-3.2, 3.2].forEach(function (ox) {
        cranePart(1.4, 24, 1.4, cxLeg + ox, 11.8, z - 2.4, craneCol, -0.04);
        cranePart(1.4, 24, 1.4, cxLeg + ox, 11.8, z + 2.4, craneCol, 0.04);
      });
      [6, 12, 17.5].forEach(function (yy) { cranePart(7.8, 0.7, 5.4 - yy * 0.08, cxLeg, yy, z, craneCol); });
      cranePart(9.5, 1.4, 7.5, cxLeg, 23.4, z, craneCol);
      // 大车行走台车（位于墙外不可达区）
      cranePart(10, 1.6, 8.5, cxLeg, 0.8, z, craneYellow);
    });
    // 沿 Z 贯通主桥架（双层上下弦杆 + 腹杆桁架，总高 4.6m）
    var gz0 = 18, gz1 = 88, gLen = gz1 - gz0, gzMid = (gz0 + gz1) / 2;
    [-2.6, 2.6].forEach(function (ox) {
      cranePart(1.1, 1.1, gLen, cxLeg + ox, 24.2, gzMid, craneCol);
      cranePart(1.1, 1.1, gLen, cxLeg + ox, 28.4, gzMid, craneCol);
      for (var bz = gz0 + 2; bz <= gz1 - 2; bz += 4.6) {
        cranePart(0.5, 4.2, 0.5, cxLeg + ox, 26.3, bz, craneCol);
        cranePart(0.45, 5.6, 0.45, cxLeg + ox, 26.3, bz + 2.2, craneCol, 0.72);
      }
    });
    // 上弦横向风撑
    for (var wz = gz0 + 2; wz <= gz1 - 2; wz += 6) {
      cranePart(5.6, 0.4, 0.5, cxLeg, 28.6, wz, craneYellow);
    }
    // 两台小车沿 Z 布置在不同位置（侧面错开可见），吊具底部 y=16.6 高于运镜 14m
    [40, 67].forEach(function (tz) {
      cranePart(5.8, 2.0, 4.5, cxLeg, 23.0, tz, craneYellow);
      [-1.5, 1.5].forEach(function (dz) {
        cranePart(0.09, 5.2, 0.09, cxLeg, 19.4, tz + dz, cableCol);
      });
      cranePart(3.2, 0.7, 5.4, cxLeg, 16.8, tz, craneYellow);
    });

    // 外围集装箱堆场剪影 + 远处货轮船体桅杆与港口吊机（fog:false 预混雾色）
    var contM = farMat(b, 0x244452, 0.25), contM2 = farMat(b, 0x3a3c48, 0.25);
    for (var i = 0; i < 30; i++) {
      var ang = (i / 30) * Math.PI * 2;
      var p = ringPos(102 + (i % 2) * 8, ang, 0);
      for (var lv = 0; lv < 2 + (i % 2); lv++) {
        farBox(b, (i + lv) % 2 ? contM : contM2, 12, 4.2, 5.2, p.x, 2.1 + lv * 4.25, p.z, ang);
      }
    }
    // 北侧远处货轮（船体 11m 高、舰桥 26m 高）与港口吊机群
    farBox(b, farMat(b, 0x1c3240, 0.2), 84, 11, 16, 52, 5.5, -22);
    farBox(b, farMat(b, 0x243e4c, 0.2), 14, 18, 13, 82, 20, -22);
    for (var c = 0; c < 4; c++) {
      var x = -16 + c * 52;
      var m = farMat(b, 0x1e3a48, 0.22);
      farBox(b, m, 2.5, 36, 2.5, x, 18, -34);
      farBox(b, m, 46, 2.2, 2.2, x + 14, 34, -34);
    }
    // 灯柱青蓝地面光池已在 lampPost 加，这里加贴地浓雾团缓漂与稀疏斜雨
    var fogTex = poolTex(b);
    var fogs = [];
    for (var f = 0; f < 8; f++) {
      var fm = new THREE.Mesh(
        new THREE.PlaneGeometry(34, 34),
        new THREE.MeshBasicMaterial({ map: fogTex, color: 0x4c7488, transparent: true, opacity: 0.1, depthWrite: false })
      );
      fm.rotation.x = -Math.PI / 2;
      fm.position.set(b.rng() * 140, 0.7 + (f % 3) * 0.6, b.rng() * 108);
      fm.renderOrder = 3;
      b.group.add(fm);
      fogs.push({ m: fm, vx: 0.6 + b.rng() * 0.5, ph: b.rng() * 6 });
    }
    b._ticks.push(function (dt, t) {
      fogs.forEach(function (f) {
        f.m.position.x += f.vx * dt;
        if (f.m.position.x > MW * CELL + 20) f.m.position.x = -20;
        f.m.material.opacity = 0.085 + Math.sin(t * 0.4 + f.ph) * 0.025;
      });
    });
    makeRain(b, 520, 0x6aa4bc, 0.22);
  }

  /* ================= 第 9 章 · 归途营救（黄昏废墟撤离营地） ================= */
  function buildRescue() {
    var b = base('rescue');
    room(b, 4, 4, 11, 9, 'se', '医疗站');     // 西北医疗站废墟
    room(b, 29, 4, 11, 9, 'sw', '宿舍楼');    // 东北宿舍楼废墟
    room(b, 18, 13, 8, 6, 'nw', '废墟指挥');  // 中央废墟建筑（分隔大道）
    rect(b, 7, 18, 3, 1, 2); rect(b, 34, 18, 3, 1, 2);
    rect(b, 20, 23, 1, 3, 2);
    rect(b, 5, 22, 4, 1, 2); rect(b, 35, 22, 4, 1, 2);
    [[15, 6], [28, 6], [16, 21], [28, 21], [12, 26], [32, 26]].forEach(function (p) { crate(b, p[0], p[1], 0x5a4c44); });
    [[16, 11], [28, 11], [15, 19], [29, 19], [18, 29], [26, 29]].forEach(function (p) { lampPost(b, p[0], p[1], 0xffc080); });

    var ex = extractPad(b, 22, 29);

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: {},
      survivorPoints: {
        sv1: { x: pt(7, 7).x, z: pt(7, 7).z, name: '伤员 A' },
        sv2: { x: pt(11, 9).x, z: pt(11, 9).z, name: '伤员 B' },
        sv3: { x: pt(32, 7).x, z: pt(32, 7).z, name: '居民 C' },
        sv4: { x: pt(36, 9).x, z: pt(36, 9).z, name: '居民 D' }
      },
      safeZones: { camp: { x: ex.x, z: ex.z } },
      extract: ex,
      introFocus: [pt(22, 29), pt(9, 8), pt(34, 8)],
      spawns: [
        ['crawler', 18, 9], ['crawler', 26, 9], ['drone', 12, 14], ['drone', 31, 14],
        ['crawler', 9, 20], ['crawler', 35, 20], ['heavy', 22, 20]
      ],
      waveSpots: [[22, 5], [4, 16], [39, 16], [8, 28], [36, 28], [16, 22], [28, 22]],
      bossPos: null
    };

    var prot = buildProtection(b, ret);
    // 救援卡车：双格实体掩体，放在营地东侧远端空地（先校验保护与连通性）
    (function () {
      var pairs = [[[39, 22], [39, 23]], [[40, 22], [40, 23]], [[12, 28], [13, 28]], [[38, 19], [39, 19]]];
      for (var i = 0; i < pairs.length; i++) {
        var c1 = pairs[i][0], c2 = pairs[i][1];
        if (prot.prot[key(c1[0], c1[1])] || prot.prot[key(c2[0], c2[1])]) continue;
        if (b.solid[idx(c1[0], c1[1])] !== 0 || b.solid[idx(c2[0], c2[1])] !== 0) continue;
        var ringOk = true;
        [c1, c2].forEach(function (cc2) {
          for (var dx = -1; dx <= 1; dx++) for (var dy = -1; dy <= 1; dy++) {
            var nx = cc2[0] + dx, ny = cc2[1] + dy;
            if ((nx === c1[0] && ny === c1[1]) || (nx === c2[0] && ny === c2[1])) continue;
            if (b.solid[idx(nx, ny)] !== 0) ringOk = false;
          }
        });
        if (!ringOk) continue;
        var o1 = b.solid[idx(c1[0], c1[1])], o2 = b.solid[idx(c2[0], c2[1])];
        b.solid[idx(c1[0], c1[1])] = 5; b.solid[idx(c2[0], c2[1])] = 5;
        if (bfsReachable(b, ret)) {
          buildTruck(b, c1, c2);
          break;
        }
        b.solid[idx(c1[0], c1[1])] = o1; b.solid[idx(c2[0], c2[1])] = o2;
      }
    })();

    finishMap(b, ret, {
      skipCratesFinish: false,
      extra: [
        [6, 13, 5, 'tent'], [14, 12, 5, 'tent'], [3, 24, 4, 'sandbag'],
        [41, 14, 5, 'tent'], [35, 12, 4, 'crates'], [16, 27, 4, 'sandbag'],
        [29, 28, 5, 'tent'], [27, 8, 4, 'crates'], [12, 18, 4, 'crates']
      ]
    });
    dressRescue(b);
    return ret;
  }

  /* ---------------- 第 9 章营地陈设（贴地痕迹 + 边角帐篷/物资/围栏，纯视觉不参与碰撞） ---------------- */
  function dressRescueCamp(b) {
    var cvsA = smat(b, 'campCanvasA', 0x7c7563, { roughness: 0.96, metalness: 0.02, side: THREE.DoubleSide });
    var cvsB = smat(b, 'campCanvasB', 0x6b6c5d, { roughness: 0.96, metalness: 0.02, side: THREE.DoubleSide });
    var poleM = smat(b, 'campPole', 0x3a3630, { roughness: 0.7, metalness: 0.4 });
    var woodM = smat(b, 'campWood', 0x584a38, { roughness: 0.9, metalness: 0.05 });
    var metalM = smat(b, 'campMetal', 0x39423e, { roughness: 0.6, metalness: 0.55 });
    var bagM = smat(b, 'campSandbagA', 0x6e644a, { roughness: 0.96, metalness: 0.02 });
    var bagM2 = smat(b, 'campSandbagB', 0x5e563f, { roughness: 0.96, metalness: 0.02 });
    var medM = smat(b, 'campMedRed', 0xa8462c, { roughness: 0.85 });

    function free(cx, cy) {
      if (cx < 3 || cy < 3 || cx >= MW - 3 || cy >= MH - 3) return false;
      return b.solid[idx(cx, cy)] === 0;
    }

    // 帐篷：两块斜篷顶 + 前后山墙 + 脊杆 + 角撑 + 地布
    function tent(cx, cy, ry, mt, medical) {
      if (!free(cx, cy)) return;
      var p = cc(cx, cy);
      var g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = ry;
      var W = 1.02, Hh = 1.46, L = 2.5;
      var ang = Math.atan2(Hh, W);
      var pl = Math.sqrt(W * W + Hh * Hh) + 0.08;
      var rl = box(g, pl, 0.06, L, mt, -W / 2, Hh / 2, 0);
      rl.rotation.z = ang;
      var rr = box(g, pl, 0.06, L, mt, W / 2, Hh / 2, 0);
      rr.rotation.z = -ang;
      var sh = new THREE.Shape();
      sh.moveTo(-W, 0); sh.lineTo(W, 0); sh.lineTo(0, Hh); sh.closePath();
      [-1, 1].forEach(function (s) {
        var gm = new THREE.Mesh(new THREE.ShapeGeometry(sh), mt);
        gm.position.set(0, 0, s * L / 2);
        if (s < 0) gm.rotation.y = Math.PI;
        gm.castShadow = true;
        g.add(gm);
      });
      var ridge = cyl(g, 0.035, 0.035, L + 0.3, poleM, 0, Hh + 0.02, 0, 6);
      ridge.rotation.x = Math.PI / 2;
      [[-W + 0.06, -L / 2 + 0.12], [W - 0.06, -L / 2 + 0.12], [-W + 0.06, L / 2 - 0.12], [W - 0.06, L / 2 - 0.12]].forEach(function (c2) {
        cyl(g, 0.03, 0.03, Hh * 0.55, poleM, c2[0], Hh * 0.27, c2[1], 6);
      });
      box(g, W * 2 + 0.1, 0.05, L + 0.1, smat(b, 'campFloorCloth', 0x4a453c, { roughness: 1 }), 0, 0.025, 0);
      if (medical) {
        box(g, 0.62, 0.16, 0.06, medM, 0, 0.98, -L / 2 - 0.02);
        box(g, 0.16, 0.62, 0.06, medM, 0, 0.98, -L / 2 - 0.02);
      }
      b.group.add(g);
    }

    // 物资箱堆（木箱 + 顶部器材箱 + 标识条）
    function supplyPile(cx, cy, ry) {
      if (!free(cx, cy)) return;
      var p = cc(cx, cy);
      var g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = ry;
      box(g, 0.9, 0.5, 0.62, woodM, -0.34, 0.25, 0.06);
      box(g, 0.74, 0.42, 0.56, woodM, 0.36, 0.21, -0.1);
      box(g, 0.6, 0.34, 0.5, woodM, 0.02, 0.17, 0.66);
      box(g, 0.7, 0.26, 0.46, metalM, -0.3, 0.63, 0.04);
      box(g, 0.72, 0.07, 0.63, medM, -0.3, 0.5, 0.06);
      b.group.add(g);
    }

    // 折叠桌 + 担架（医疗站外场）
    function fieldTable(cx, cy, ry) {
      if (!free(cx, cy)) return;
      var p = cc(cx, cy);
      var g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = ry;
      box(g, 1.1, 0.06, 0.7, woodM, 0, 0.72, 0);
      [[-0.48, -0.28], [0.48, -0.28], [-0.48, 0.28], [0.48, 0.28]].forEach(function (l) {
        cyl(g, 0.025, 0.025, 0.72, metalM, l[0], 0.36, l[1], 6);
      });
      var st = new THREE.Group();
      st.position.set(0.02, 0.42, 0.02);
      st.rotation.y = 0.5;
      box(st, 1.9, 0.05, 0.62, cvsB, 0, 0.06, 0);
      [-0.24, 0.24].forEach(function (zz) {
        var rail = cyl(st, 0.035, 0.035, 2.0, poleM, 0, 0.02, zz, 6);
        rail.rotation.z = Math.PI / 2;
      });
      g.add(st);
      b.group.add(g);
    }

    // 沙袋矮段（两层错缝，矮于掩体格）
    function sandbagRow(cx, cy, n, ry) {
      if (!free(cx, cy)) return;
      var p = cc(cx, cy);
      var g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = ry;
      for (var i = 0; i < n; i++) {
        var bx = -((n - 1) * 0.5) * 0.58 + i * 0.58;
        box(g, 0.55, 0.28, 0.9, i % 2 ? bagM : bagM2, bx, 0.15, 0);
        box(g, 0.55, 0.28, 0.82, i % 2 ? bagM2 : bagM, bx + 0.14, 0.43, 0.02);
      }
      b.group.add(g);
    }

    // 警戒围栏段（立柱 + 两道横杆）
    function fenceSeg(cx, cy, ry) {
      if (!free(cx, cy)) return;
      var p = cc(cx, cy);
      var g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      g.rotation.y = ry;
      [-1.05, 0, 1.05].forEach(function (x) { cyl(g, 0.045, 0.05, 1.15, metalM, x, 0.58, 0, 6); });
      [0.42, 0.92].forEach(function (y) { box(g, 2.3, 0.05, 0.05, metalM, 0, y, 0); });
      b.group.add(g);
    }

    // 营地院落（废墟指挥楼南侧空地）
    tent(17, 20, 0.16, cvsA, false);
    tent(25, 20, -0.2, cvsB, true);
    supplyPile(19, 19, 0.4);
    fieldTable(23, 19, 0.1);
    // 撤离通道两翼：沙袋段与围栏段
    sandbagRow(15, 26, 4, Math.PI / 2);
    sandbagRow(29, 26, 4, Math.PI / 2);
    sandbagRow(18, 27, 3, 0);
    sandbagRow(26, 27, 3, 0);
    fenceSeg(14, 29, Math.PI / 2);
    fenceSeg(30, 29, Math.PI / 2);

    // 车辙（双轮压痕，沿营地→停机坪方向）
    var treadTex = ctex(b, 'tire_tread', 64, 128, function (g) {
      g.clearRect(0, 0, 64, 128);
      g.fillStyle = 'rgba(16,11,9,0.72)';
      g.fillRect(4, 0, 22, 128);
      g.fillRect(38, 0, 22, 128);
      g.fillStyle = 'rgba(126,100,76,0.34)';
      for (var i = 0; i < 12; i++) {
        g.fillRect(4, i * 10 + 3, 22, 4);
        g.fillRect(38, i * 10 + 3, 22, 4);
      }
    }, true);
    treadTex.repeat.set(1, 14);
    [78.0, 80.2].forEach(function (tx) {
      var m = new THREE.Mesh(
        new THREE.PlaneGeometry(1.9, 40),
        new THREE.MeshBasicMaterial({ map: treadTex, transparent: true, opacity: 0.72, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.position.set(tx, 0.018, 80);
      m.renderOrder = 1;
      b.group.add(m);
    });

    // 油污暗斑
    var oilTex = ctex(b, 'oil_rescue', 128, 128, function (g) {
      g.clearRect(0, 0, 128, 128);
      var rg = g.createRadialGradient(64, 64, 4, 64, 64, 60);
      rg.addColorStop(0, 'rgba(10,8,7,0.62)');
      rg.addColorStop(0.55, 'rgba(14,11,9,0.34)');
      rg.addColorStop(1, 'rgba(14,11,9,0)');
      g.fillStyle = rg;
      g.beginPath(); g.ellipse(64, 64, 60, 44, 0.4, 0, Math.PI * 2); g.fill();
      g.fillStyle = 'rgba(12,9,8,0.5)';
      for (var i = 0; i < 14; i++) {
        var a = b.rng() * Math.PI * 2, rr = 40 + b.rng() * 18;
        g.beginPath(); g.arc(64 + Math.cos(a) * rr, 64 + Math.sin(a) * rr * 0.75, 1 + b.rng() * 3, 0, 6.3); g.fill();
      }
    }, false);
    [[76.5, 70.5, 4.2], [84.0, 79.0, 3.4], [66.0, 76.0, 3.0]].forEach(function (o, oi) {
      var m = new THREE.Mesh(
        new THREE.PlaneGeometry(o[2], o[2]),
        new THREE.MeshBasicMaterial({ map: oilTex, transparent: true, opacity: 0.7, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = 0.3 + oi * 0.7;
      m.position.set(o[0], 0.021, o[1]);
      b.group.add(m);
    });

    // 碎石/浮土散斑
    var gravelTex = ctex(b, 'gravel_rescue', 128, 128, function (g) {
      g.clearRect(0, 0, 128, 128);
      for (var i = 0; i < 150; i++) {
        var v = 0.7 + b.rng() * 0.75;
        g.fillStyle = 'rgba(' + Math.floor(150 * v) + ',' + Math.floor(136 * v) + ',' + Math.floor(118 * v) + ',' + (0.4 + b.rng() * 0.35).toFixed(3) + ')';
        g.beginPath(); g.arc(b.rng() * 128, b.rng() * 128, 1.4 + b.rng() * 4.2, 0, 6.3); g.fill();
      }
      for (var j = 0; j < 26; j++) {
        g.fillStyle = 'rgba(38,30,25,0.55)';
        g.beginPath(); g.arc(b.rng() * 128, b.rng() * 128, 1.4 + b.rng() * 2.6, 0, 6.3); g.fill();
      }
    }, false);
    [[70.4, 68.0, 6.0], [86.4, 72.0, 5.0], [60.8, 80.0, 5.5], [74.0, 84.0, 4.5], [52.0, 74.0, 4.0],
     [61.0, 88.0, 5.0], [84.0, 90.0, 4.6], [70.0, 99.0, 5.5], [92.0, 84.0, 4.2]].forEach(function (o, oi) {
      var m = new THREE.Mesh(
        new THREE.PlaneGeometry(o[2], o[2]),
        new THREE.MeshBasicMaterial({ map: gravelTex, transparent: true, opacity: 0.62, depthWrite: false })
      );
      m.rotation.x = -Math.PI / 2;
      m.rotation.z = oi * 1.1;
      m.position.set(o[0], 0.017, o[1]);
      b.group.add(m);
    });

    // 营地周边碎石块（贴地小石块，纯视觉）
    var rockM = smat(b, 'campRock', 0x584d45, { roughness: 1, metalness: 0.02, flatShading: true });
    [[63, 92], [66, 96.5], [78.5, 95.5], [83, 89.5], [76.5, 98.5], [60.5, 86.5],
     [87, 93.5], [69.5, 91.0], [74.5, 88.0], [58, 90], [90, 88], [85, 100]].forEach(function (rp, ri) {
      var rk = new THREE.Mesh(new THREE.DodecahedronGeometry(0.18 + (ri % 4) * 0.09, 0), rockM);
      rk.scale.y = 0.62;
      rk.position.set(rp[0], 0.11, rp[1]);
      rk.rotation.y = ri * 1.3;
      b.group.add(rk);
    });
  }

  function dressRescue(b) {
    // 撤离点停机坪圆环与 H 标识（贴地耐候黄漆喷绘，不使用纯白）
    var ex = cc(22, 29);
    var padTex = ctex(b, 'helipad_h', 256, 256, function (g) {
      g.clearRect(0, 0, 256, 256);
      g.strokeStyle = 'rgba(218,170,72,0.85)';
      g.lineWidth = 10;
      g.beginPath(); g.arc(128, 128, 112, 0, Math.PI * 2); g.stroke();
      g.lineWidth = 5;
      g.beginPath(); g.arc(128, 128, 92, 0, Math.PI * 2); g.stroke();
      g.fillStyle = 'rgba(222,176,80,0.88)';
      g.fillRect(82, 74, 18, 108);
      g.fillRect(156, 74, 18, 108);
      g.fillRect(82, 118, 92, 20);
    }, false);
    var pad = new THREE.Mesh(new THREE.PlaneGeometry(16, 16), new THREE.MeshBasicMaterial({ map: padTex, transparent: true, opacity: 0.78, depthWrite: false }));
    pad.rotation.x = -Math.PI / 2;
    pad.position.set(ex.x, 0.014, ex.z);
    b.group.add(pad);

    // 残墙断口裸露钢筋头（装在 v=2 矮掩体顶面与墙顶）
    var rebarM = mat(0x3a2a22, { metalness: 0.6 });
    var rebars = [];
    for (var y = 2; y < MH - 2; y++) for (var x = 2; x < MW - 2; x++) {
      if (b.solid[idx(x, y)] !== 2) continue;
      var p = cc(x, y);
      for (var k = -1; k <= 1; k++) {
        rebars.push({ x: p.x + k * 0.75, y: 1.55, z: p.z + ((k & 1) ? 0.3 : -0.2), w: 0.035, h: 0.85, d: 0.035, rz: k * 0.15 });
      }
    }
    instBoxes(b, rebars, rebarM, false);

    // 瓦砾碎石堆（低矮贴地 <0.4m 且靠近墙根/废墟角）
    var rubM = mat(0x5e524c, { roughness: 1 });
    for (var i = 0; i < 45; i++) {
      var rx = (3 + b.rng() * 38) * CELL, rz = (3 + b.rng() * 28) * CELL;
      // 避开幸存者点与安全区
      var nearKey = retSafe(b, rx, rz);
      if (nearKey) continue;
      var r = new THREE.Mesh(new THREE.DodecahedronGeometry(0.28 + b.rng() * 0.28, 0), rubM);
      r.scale.y = 0.6;
      r.position.set(rx, 0.14, rz);
      b.group.add(r);
    }

    // 外围破损城市楼体天际线（带暗窗洞的残破立面纹理 + 立体受光面，错落留出黄昏天空间隔）
    var ruinTex = ctex(b, 'ruin_facade', 128, 256, function (g) {
      g.fillStyle = '#ececec'; g.fillRect(0, 0, 128, 256);
      for (var wy = 8; wy < 248; wy += 20) {
        for (var wx = 8; wx < 120; wx += 20) {
          g.fillStyle = b.rng() < 0.7 ? '#3a3a3a' : '#707070';
          g.fillRect(wx, wy, 11, 13);
        }
      }
    }, true);
    var ruinMat = new THREE.MeshBasicMaterial({ map: ruinTex, vertexColors: true, fog: false });
    for (var m = 0; m < 22; m++) {
      var ang = (m / 22) * Math.PI * 2 + (b.rng() - 0.5) * 0.14;
      var p = ringPos(110 + (b.rng() - 0.5) * 10, ang, 0);
      var h = 16 + b.rng() * 28, w = 10 + b.rng() * 8;
      var col = m % 2 ? 0x3c3244 : 0x30283a;
      var geo = tintGeo(new THREE.BoxGeometry(w, h, w * 0.85), col, 0.56, b, 0.08);
      var bm = new THREE.Mesh(geo, ruinMat);
      bm.position.set(p.x, h / 2, p.z);
      bm.rotation.y = ang + 0.3;
      b.group.add(bm);
      // 顶部残缺断块
      var tw = w * (0.35 + b.rng() * 0.3), th = 4 + b.rng() * 6;
      var geo2 = tintGeo(new THREE.BoxGeometry(tw, th, w * 0.5), col, 0.56, b, 0.08);
      var tm = new THREE.Mesh(geo2, ruinMat);
      tm.position.set(p.x - 1.5, h + th / 2, p.z);
      tm.rotation.y = bm.rotation.y;
      b.group.add(tm);
    }
    // 通信塔（西北远处高处，红灯闪烁）
    var tg = new THREE.Group(); tg.position.set(-26, 0, -20); b.group.add(tg);
    var tM = farMat(b, 0x2e2630, 0.1);
    var mast = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 2.6, 42, 6), tM); mast.position.y = 21; tg.add(mast);
    for (var k2 = 1; k2 <= 6; k2++) {
      var br = new THREE.Mesh(new THREE.BoxGeometry(4.6 - k2 * 0.6, 0.3, 4.6 - k2 * 0.6), tM); br.position.y = k2 * 6; tg.add(br);
    }
    var beaconM = new THREE.MeshBasicMaterial({ color: 0xff3a2a, fog: false });
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(0.9, 8, 6), beaconM);
    beacon.position.set(-26, 42.6, -20); b.group.add(beacon);
    b._ticks.push(function (dt, t) { beaconM.color.setHex(Math.sin(t * 2.6) > 0 ? 0xff3a2a : 0x3a1410); });

    // 外围薄烟柱缓升 + 营地黄昏暖尘漂浮
    makeParticles(b, 110, 0x4a3c44, 6.5, 0.14,
      function (init) {
        var src = b.rng() < 0.5 ? { x: -8, z: 30 } : { x: 148, z: 40 };
        return { x: src.x + (b.rng() - 0.5) * 4, y: init ? b.rng() * 26 : 1, z: src.z + (b.rng() - 0.5) * 4, vy: 1.4 + b.rng(), ph: b.rng() * 6 };
      },
      function (d, dt, t) { d.y += d.vy * dt; d.x += Math.sin(t * 0.3 + d.ph) * dt * 0.6; });
    makeParticles(b, 240, 0xd8a878, 0.24, 0.32,
      function () { return { x: b.rng() * 140, y: 0.3 + b.rng() * 7, z: b.rng() * 108, vy: 0.12, ph: b.rng() * 6 }; },
      function (d, dt, t) { d.y += d.vy * dt * 0.3; d.x += Math.sin(t * 0.6 + d.ph) * dt * 0.35; });

    // 营地地面痕迹与边角陈设
    dressRescueCamp(b);
  }

  /* ================= 第 10~13 章共用：信号塔 / 加药泵 / 缓存机柜 ================= */
  // 桁架信号塔（广播架、上行塔、上行天线共用），可作为摧毁目标
  function signalMast(b, cx, cy, color, h, dishNum) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    h = h || 9.5;
    var steel = mat(0x4a525a, { metalness: 0.65, roughness: 0.42 });
    var dark = mat(0x2c3238, { metalness: 0.5, roughness: 0.5 });
    box(g, 2.3, 0.5, 2.3, dark, 0, 0.25, 0);
    box(g, 1.4, 0.35, 1.4, dark, 0, 0.6, 0);
    // 四根主弦杆
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (s) {
      var leg = cyl(g, 0.1, 0.17, h, steel, s[0] * 0.7, h / 2 + 0.5, s[1] * 0.7, 6);
      leg.rotation.z = s[0] * -0.028;
      leg.rotation.x = s[1] * 0.028;
    });
    // 水平撑 + 交叉斜撑
    for (var k = 1; k <= 4; k++) {
      var y = 0.5 + (h / 4.6) * k;
      var w = 0.7 - k * 0.045;
      box(g, w * 2, 0.07, 0.07, steel, 0, y, -w);
      box(g, w * 2, 0.07, 0.07, steel, 0, y, w);
      box(g, 0.07, 0.07, w * 2, steel, -w, y, 0);
      box(g, 0.07, 0.07, w * 2, steel, w, y, 0);
      [-1, 1].forEach(function (sz) {
        var br = box(g, w * 2.1, 0.055, 0.055, steel, 0, y - h / 9.5, sz * (w + 0.03));
        br.rotation.z = sz * 0.26;
      });
    }
    // 抛物面天线组
    var n = dishNum || 1;
    for (var d = 0; d < n; d++) {
      var dish = new THREE.Mesh(
        new THREE.SphereGeometry(1.25, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2),
        mat(0x8a949c, { side: THREE.DoubleSide, metalness: 0.35, roughness: 0.55 })
      );
      var dy = h * (0.6 + d * 0.2);
      dish.position.set(0.55, dy, 0);
      dish.rotation.z = -0.9;
      dish.rotation.y = d * 1.6;
      g.add(dish);
    }
    // 顶端天线杆与航标灯
    cyl(g, 0.06, 0.1, 2.8, steel, 0, h + 1.9, 0, 6);
    var gm = glow(color);
    var beacon = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6), gm);
    beacon.position.set(0, h + 3.35, 0);
    g.add(beacon);
    // 底部机柜与告警灯条
    box(g, 1.0, 1.0, 0.7, dark, -0.85, 0.5, 0.9);
    box(g, 0.72, 0.4, 0.05, gm, -0.85, 0.62, 1.27);
    var light = new THREE.PointLight(color, 1.5, 15, 2);
    light.position.set(0, h * 0.55, 0);
    g.add(light);
    lightPool(b, p.x, p.z, color, 3.6, 0.15, true, 0.03);
    b.group.add(g);
    var hit = box(g, 2.6, h * 0.9, 2.6, new THREE.MeshBasicMaterial({ visible: false }), 0, h * 0.45 + 0.4, 0);
    b.colliders.push(hit);
    var baseHex = color;
    b._ticks.push(function (dt, t) {
      gm.color.setHex(Math.sin(t * 2.2 + p.x * 0.1) > 0 ? baseHex : mixHex(baseHex, 0x0c1014, 0.78));
    });
    return { group: g, glowMat: gm, hitMesh: hit, x: p.x, z: p.z, light: light };
  }

  // 加药泵（净水厂交互设备）
  function pumpStation(b, cx, cy, color) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    var shell = mat(0x46524e, { metalness: 0.55, roughness: 0.5 });
    var dark = mat(0x28302e, { metalness: 0.4 });
    box(g, 2.0, 0.8, 1.7, dark, 0, 0.4, 0);
    // 泵筒、电机与联轴器护罩
    cyl(g, 0.5, 0.58, 1.9, shell, -0.45, 1.75, 0, 12);
    cyl(g, 0.34, 0.34, 1.5, mat(0x6b7a74, { metalness: 0.55 }), 0.5, 1.55, 0, 10);
    box(g, 0.3, 0.26, 0.3, dark, 0.02, 1.72, 0);
    // 进出水管、法兰与阀门手轮
    var pipeM = mat(0x5c6a64, { metalness: 0.6, roughness: 0.4 });
    [-0.62, 0.62].forEach(function (zz) {
      var pi = cyl(g, 0.18, 0.18, 1.9, pipeM, -0.45, 2.9, zz * 0.6, 8);
      pi.rotation.x = Math.PI / 2;
    });
    var up = cyl(g, 0.2, 0.2, 0.9, pipeM, -0.45, 3.0, 0, 8);
    up.rotation.x = 0;
    var wheel = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.035, 6, 14), mat(0xb85030, { metalness: 0.4 }));
    wheel.position.set(-1.05, 2.2, 0);
    wheel.rotation.y = Math.PI / 2;
    g.add(wheel);
    cyl(g, 0.1, 0.1, 0.9, mat(0x3a4442), -0.9, 2.2, 0, 6).rotation.z = Math.PI / 2;
    // 控制面板与运行指示灯
    var gm = glow(color);
    box(g, 1.0, 0.46, 0.06, gm, 0.1, 1.0, 0.87);
    box(g, 1.16, 0.6, 0.1, dark, 0.1, 1.0, 0.82);
    box(g, 0.08, 0.08, 0.06, glow(0xff5a3a), 0.5, 1.32, 0.88);
    lightPool(b, p.x, p.z, color, 3.0, 0.14, true, 0.03);
    b.group.add(g);
    return { group: g, glowMat: gm, x: p.x, z: p.z };
  }

  // 缓存机柜（光缆登陆站交互设备）
  function serverRack(b, cx, cy, color) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    var body = mat(0x2a3338, { metalness: 0.55, roughness: 0.45 });
    var slot = mat(0x141c20, { metalness: 0.3, roughness: 0.7 });
    box(g, 1.9, 2.5, 1.1, body, 0, 1.25, 0);
    box(g, 1.6, 0.18, 1.2, slot, 0, 2.58, 0);
    // 前面板卡槽 + 灯条
    var gm = glow(color);
    for (var i = 0; i < 5; i++) {
      box(g, 1.5, 0.3, 0.05, slot, 0, 0.45 + i * 0.42, 0.57);
      box(g, 1.24, 0.055, 0.04, gm, 0, 0.55 + i * 0.42, 0.6);
    }
    // 侧面走线与顶部散热格栅
    box(g, 0.08, 2.2, 0.9, slot, 0.98, 1.25, 0);
    box(g, 1.7, 0.06, 0.9, slot, 0, 2.66, 0);
    // 柜顶状态灯与两侧脚座
    box(g, 0.16, 0.16, 0.16, glow(0x5affa0), -0.6, 2.76, 0.3);
    box(g, 0.16, 0.16, 0.16, glow(0xff8a3a), 0.6, 2.76, 0.3);
    box(g, 2.0, 0.12, 1.2, slot, 0, 0.06, 0);
    lightPool(b, p.x, p.z, color, 2.8, 0.16, true, 0.03);
    b.group.add(g);
    return { group: g, glowMat: gm, x: p.x, z: p.z };
  }

  /* ================= 第 10 章 · 清算广播（边境山谷中继车场 · 深夜暴雨） ================= */
  function buildRelay() {
    var b = base('relay');
    // 山谷两侧岩壁，把场地收成东西向山谷通道
    rect(b, 2, 13, 2, 6, 1); rect(b, 40, 13, 2, 6, 1);
    rect(b, 2, 24, 2, 5, 1); rect(b, 40, 24, 2, 5, 1);
    room(b, 4, 6, 10, 8, 'se', '车库 A');
    room(b, 30, 6, 10, 8, 'sw', '车库 B');
    room(b, 16, 4, 12, 6, 's', '维修棚');
    // 路障与车场矮挡墙
    rect(b, 15, 15, 1, 3, 2); rect(b, 28, 15, 1, 3, 2);
    rect(b, 18, 24, 3, 1, 2); rect(b, 24, 24, 3, 1, 2);
    rect(b, 8, 22, 4, 1, 2); rect(b, 32, 22, 4, 1, 2);

    var m1 = signalMast(b, 9, 18, 0x4ae0c0, 9.5, 1);
    var m2 = signalMast(b, 35, 18, 0x4ae0c0, 9.5, 1);
    var relay = terminal(b, 22, 20, 0x4ae0c0);
    var ex = extractPad(b, 22, 29);

    [[14, 11], [30, 11], [11, 26], [33, 26], [22, 11]].forEach(function (p) { crate(b, p[0], p[1], 0x3a3a36); });
    [[12, 14], [32, 14], [16, 22], [28, 22], [22, 27]].forEach(function (p) { lampPost(b, p[0], p[1], 0x7ce0d0); });

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: { relay: relay },
      targets: { mast1: m1, mast2: m2 },
      extract: ex,
      introFocus: [pt(22, 31), pt(9, 18), pt(35, 18)],
      spawns: [
        ['crawler', 8, 12], ['crawler', 36, 12], ['drone', 22, 6],
        ['crawler', 14, 27], ['drone', 30, 27], ['heavy', 22, 14], ['crawler', 18, 28]
      ],
      waveSpots: [[4, 16], [22, 3], [39, 16], [6, 29], [38, 29], [22, 25], [13, 14], [31, 14]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [12, 16, 4, 'crates'], [32, 16, 4, 'crates'], [19, 12, 5, 'cabinet'],
        [25, 12, 5, 'cabinet'], [18, 27, 4, 'crates'], [26, 27, 4, 'crates'],
        [6, 20, 5, 'machinery'], [38, 20, 5, 'machinery']
      ]
    });
    dressRelay(b);
    return ret;
  }

  function dressRelay(b) {
    // 山谷地面积水与泥洼（贴地反光，雨夜低亮度）
    [[22, 12, 9, 3], [10, 24, 6, 4], [33, 25, 7, 4], [22, 26, 10, 3]].forEach(function (d, i) {
      var m = lightPool(b, d[0] * CELL, d[1] * CELL, 0x6a92a8, d[2], 0.09 + (i % 2) * 0.03, true, 0.028);
      m.scale.set(1, d[3] / d[2], 1);
    });
    var o1 = cc(17, 19); oilPatch(b, o1.x, o1.z, 5.2, 0.4);
    var o2 = cc(27, 23); oilPatch(b, o2.x, o2.z, 4.6, 1.3);
    var gp = cc(22, 28); gravelPatch(b, gp.x, gp.z, 6.2, 0.2, 0x5a6058);
    // 车场散落轮胎、油桶与防撞锥
    tirePile(b, 13, 8, 0.4, 3);
    tirePile(b, 31, 8, -0.3, 2);
    drumGroup(b, 20, 25, 3, 0x44504c, true);
    coneRow(b, 18, 17.4, 0, 4, 1.1);
    coneRow(b, 26, 17.4, 0, 4, 1.1);
    sandbagRow(b, 20, 21.6, 0, 4, 0x5c6054);
    cableSpool(b, 12, 12, 0.8);
    // 远处山谷剪影与车队车灯（边界外，不参与寻路）
    mountainRange(b, 20, 122, 24, 28, 30, [0x1a2228, 0.38], 0.5);
    mountainRange(b, 14, 158, 36, 30, 40, [0x141c22, 0.5], 0.55);
    var lampGlow = bmat(b, 'fleetLamp', 0xffd8a0);
    [[-18, 96], [-6, 100], [156, 92]].forEach(function (p) {
      var d = new THREE.Mesh(new THREE.SphereGeometry(0.7, 8, 6), lampGlow);
      d.position.set(p[0], 1.6, p[1]);
      b.group.add(d);
      lightPool(b, p[0], p[1], 0xffd8a0, 6.5, 0.14, true, 0.02);
    });
    // 暴雨与稀疏闪电（只抬高主光，不改雾色）
    makeRain(b, 640, 0x6a90a8, 0.24);
    var sunBase = b.theme.sunI;
    b._ticks.push(function (dt, t) {
      var fl = Math.max(0, Math.sin(t * 0.63) - 0.988) * 46;
      b.sun.intensity = sunBase + fl;
    });
  }

  /* ================= 第 11 章 · 净化中队（废弃净水厂 · 清晨） ================= */
  function buildPlant() {
    var b = base('plant');
    room(b, 5, 4, 10, 6, 's', '加药间 A');
    room(b, 18, 3, 8, 6, 's', '加药间 B');
    room(b, 29, 4, 10, 6, 's', '加药间 C');
    // 东西两座沉淀池池壁（矮墙围合，池内为浅水可通行）
    rect(b, 4, 14, 9, 1, 2); rect(b, 4, 21, 9, 1, 2);
    rect(b, 4, 14, 1, 8, 2); rect(b, 12, 14, 1, 8, 2);
    rect(b, 31, 14, 9, 1, 2); rect(b, 31, 21, 9, 1, 2);
    rect(b, 31, 14, 1, 8, 2); rect(b, 39, 14, 1, 8, 2);
    // 中央管廊护栏，留出 20~23 格通行口
    rect(b, 16, 13, 4, 1, 2); rect(b, 24, 13, 4, 1, 2);
    rect(b, 16, 22, 4, 1, 2); rect(b, 24, 22, 4, 1, 2);

    var pumpA = pumpStation(b, 9, 6, 0x4ad8a8);
    var pumpB = pumpStation(b, 21, 5, 0x4ad8a8);
    var pumpC = pumpStation(b, 33, 6, 0x4ad8a8);
    var ex = extractPad(b, 22, 29);

    [[15, 24], [29, 24], [18, 10], [26, 10]].forEach(function (p) { crate(b, p[0], p[1], 0x4a5450); });
    [[16, 12], [28, 12], [12, 26], [32, 26], [22, 24]].forEach(function (p) { lampPost(b, p[0], p[1], 0x8ce8d0); });

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: { pumpA: pumpA, pumpB: pumpB, pumpC: pumpC },
      collectPoints: { s1: pt(8, 25), s2: pt(35, 25) },
      extract: ex,
      introFocus: [pt(22, 31), pt(9, 6), pt(33, 6)],
      spawns: [
        ['crawler', 16, 16], ['crawler', 28, 16], ['drone', 22, 11],
        ['crawler', 8, 26], ['drone', 35, 26], ['heavy', 22, 19], ['crawler', 14, 19], ['drone', 30, 19]
      ],
      waveSpots: [[6, 11], [22, 11], [37, 11], [5, 27], [38, 27], [16, 17], [28, 17], [22, 27]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [16, 6, 5, 'machinery'], [27, 6, 5, 'machinery'], [14, 17, 4, 'crates'],
        [29, 17, 4, 'crates'], [18, 26, 4, 'crates'], [26, 26, 5, 'cabinet'],
        [22, 14, 4, 'sandbag'], [10, 12, 5, 'cabinet'], [34, 12, 5, 'cabinet']
      ]
    });
    dressPlant(b);
    return ret;
  }

  function dressPlant(b) {
    // 两座沉淀池水面（浅水可通行，低于池壁顶）
    var waterM = new THREE.MeshBasicMaterial({ color: 0x2a6a60, transparent: true, opacity: 0.55, depthWrite: false });
    var pools = [[8.5 * CELL, 18 * CELL, 7 * CELL, 6 * CELL], [35.5 * CELL, 18 * CELL, 7 * CELL, 6 * CELL]];
    var waters = [];
    pools.forEach(function (p) {
      var m = new THREE.Mesh(new THREE.PlaneGeometry(p[2], p[3]), waterM.clone());
      m.rotation.x = -Math.PI / 2;
      m.position.set(p[0], 0.14, p[1]);
      m.renderOrder = 1;
      b.group.add(m);
      waters.push(m);
      lightPool(b, p[0], p[1], 0x4ad8a8, 8.5, 0.12, true, 0.16);
    });
    b._ticks.push(function (dt, t) {
      for (var i = 0; i < waters.length; i++) {
        waters[i].material.opacity = 0.5 + Math.sin(t * 0.9 + i * 1.7) * 0.06;
      }
    });
    // 管廊输水管、法兰与阀门（沿中央通道两侧）
    var pipeM = mat(0x5c6a64, { metalness: 0.6, roughness: 0.4 });
    var flangeM = mat(0x303a36, { metalness: 0.65 });
    [[16 * CELL + 0.3, 13.5 * CELL, 21.5 * CELL], [28 * CELL - 0.3, 13.5 * CELL, 21.5 * CELL]].forEach(function (p) {
      var len = p[2] - p[1], zc = (p[1] + p[2]) / 2;
      var pipe = cyl(b.group, 0.22, 0.22, len, pipeM, p[0], 2.4, zc, 10);
      pipe.rotation.x = Math.PI / 2;
      for (var z = p[1] + 1.5; z < p[2]; z += 3.4) {
        var f = cyl(b.group, 0.29, 0.29, 0.14, flangeM, p[0], 2.4, z, 10);
        f.rotation.x = Math.PI / 2;
      }
    });
    // 池面缓升水汽
    makeParticles(b, 130, 0xbfd8d2, 1.5, 0.14,
      function (init) {
        var left = b.rng() < 0.5;
        return {
          x: (left ? 5 : 32) * CELL + b.rng() * 7 * CELL,
          y: init ? b.rng() * 3 : 0.4, z: 15 * CELL + b.rng() * 6 * CELL,
          vy: 0.6 + b.rng() * 0.6, vx: (b.rng() - 0.5) * 0.35, life: b.rng() * 2
        };
      },
      function (d, dt) { d.y += d.vy * dt; d.x += d.vx * dt; d.life += dt; if (d.life > 4.5) d.dead = true; });
    // 外围厂房与高处水塔剪影
    var shedM = farMat(b, 0x4a5550, 0.28);
    for (var i = 0; i < 14; i++) {
      var ang = (i / 14) * Math.PI * 2;
      var p = ringPos(104 + (i % 3) * 8, ang, 0);
      farBox(b, shedM, 22, 9 + (i % 3) * 5, 14, p.x, 4.5 + (i % 3) * 2.5, p.z, -ang);
    }
    [[-24, 20, 26], [164, 14, 22], [150, 132, 18]].forEach(function (t) {
      farLitMesh(b, new THREE.CylinderGeometry(2.4, 3.6, t[2], 10), 0x53605a, 0.55, t[0], t[2] / 2, t[1], 0, 0.05);
      farLitMesh(b, new THREE.CylinderGeometry(4.6, 4.6, 1.6, 10), 0x46524c, 0.55, t[0], t[2] - 2, t[1], 0, 0);
    });
    makeRain(b, 180, 0x9ab8b0, 0.1);
  }

  /* ================= 第 12 章 · 数据坟场（海底光缆登陆站 · 台风夜） ================= */
  function buildCable() {
    var b = base('cable');
    room(b, 4, 4, 12, 9, 'se', '缓存机房 A');
    room(b, 28, 4, 12, 9, 'sw', '缓存机房 B');
    // 站区挡墙与设备掩体
    rect(b, 18, 14, 1, 3, 2); rect(b, 25, 14, 1, 3, 2);
    rect(b, 14, 26, 4, 1, 2); rect(b, 26, 26, 4, 1, 2);
    rect(b, 36, 18, 3, 1, 2); rect(b, 5, 18, 3, 1, 2);

    var cab1 = serverRack(b, 9, 8, 0x4ac8ff);
    var cab2 = serverRack(b, 34, 8, 0x4ac8ff);
    var consoleDev = terminal(b, 22, 16, 0x4ac8ff);
    var t1 = signalMast(b, 10, 21, 0x4ac8ff, 11, 2);
    var t2 = signalMast(b, 34, 21, 0x4ac8ff, 11, 2);
    var ex = extractPad(b, 38, 29);

    [[16, 11], [27, 11], [12, 13], [32, 13], [20, 24], [25, 24]].forEach(function (p) { crate(b, p[0], p[1], 0x2c3a42); });
    [[17, 8], [26, 8], [16, 19], [28, 19], [22, 28]].forEach(function (p) { lampPost(b, p[0], p[1], 0x7ad8ff); });

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: { cab1: cab1, cab2: cab2, console: consoleDev },
      targets: { tower1: t1, tower2: t2 },
      extract: ex,
      introFocus: [pt(22, 31), pt(9, 8), pt(22, 16)],
      spawns: [
        ['crawler', 12, 16], ['crawler', 32, 16], ['drone', 22, 10],
        ['crawler', 8, 25], ['drone', 36, 25], ['heavy', 22, 22], ['crawler', 18, 28]
      ],
      waveSpots: [[6, 13], [22, 6], [38, 13], [6, 29], [38, 27], [22, 20], [14, 24], [30, 24]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [13, 20, 5, 'machinery'], [31, 20, 5, 'machinery'], [19, 11, 5, 'cabinet'],
        [25, 11, 5, 'cabinet'], [17, 27, 4, 'crates'], [27, 27, 5, 'cabinet'],
        [16, 23, 4, 'crates'], [28, 23, 4, 'crates']
      ]
    });
    dressCable(b);
    return ret;
  }

  function dressCable(b) {
    // 光缆盘阵列（码头盘缆区）
    cableSpool(b, 16, 15, 0.3);
    cableSpool(b, 28, 15, -0.6);
    cableSpool(b, 20, 19, 1.1);
    cableSpool(b, 25, 19, 0.2);
    // 机房外墙引出的光缆与地面走线
    var c1 = cc(16, 8), c2 = cc(22, 16);
    groundCable(b, c1.x, c1.z, c2.x, c2.z);
    var c3 = cc(28, 8), c4 = cc(22, 16);
    groundCable(b, c3.x, c3.z, c4.x, c4.z);
    // 应急灯红色光池与防撞锥
    [[12, 14], [32, 14], [22, 26]].forEach(function (p) {
      lightPool(b, (p[0] + 0.5) * CELL, (p[1] + 0.5) * CELL, 0xff4a3a, 4.0, 0.16, true, 0.03);
    });
    coneRow(b, 18, 22.4, 0, 5, 1.2);
    coneRow(b, 22, 24.6, 0, 5, 1.2);
    drumGroup(b, 13, 24, 3, 0x33424a, true);
    tirePile(b, 36, 24, 0.5, 2);
    // 海堤与远处台风巨浪、补给船剪影
    var seaM = farMat(b, 0x16222c, 0.25);
    farBox(b, seaM, 280, 3.6, 22, 70, 1.5, 150);
    mountainRange(b, 16, 134, 11, 13, 26, [0x1a2832, 0.4], 0.55);
    // 闪电与斜雨
    var sunBase = b.theme.sunI;
    b._ticks.push(function (dt, t) {
      var fl = Math.max(0, Math.sin(t * 0.51 + 1.2) - 0.983) * 52;
      b.sun.intensity = sunBase + fl;
    });
    makeRain(b, 760, 0x6aa0bc, 0.26);
    makeParticles(b, 120, 0x8ab8cc, 2.4, 0.16,
      function (init) {
        return { x: b.rng() * 140, y: init ? b.rng() * 8 : 0.6, z: 60 + b.rng() * 50, vx: 3 + b.rng() * 2, life: b.rng() * 3 };
      },
      function (d, dt) { d.x += d.vx * dt; d.life += dt; if (d.life > 5) d.dead = true; });
  }

  /* ================= 第 13 章 · 清算核心（赫尔墨斯地面主控 · 风暴眼） ================= */
  function buildHermes() {
    var b = base('hermes');
    room(b, 4, 16, 8, 8, 'e', '值班室');
    room(b, 32, 16, 8, 8, 'w', '配电间');
    // 中央核心台两侧矮护栏（南北向留出通行口）
    rect(b, 18, 20, 3, 1, 2); rect(b, 24, 20, 3, 1, 2);
    rect(b, 18, 25, 3, 1, 2); rect(b, 24, 25, 3, 1, 2);
    rect(b, 13, 13, 1, 4, 2); rect(b, 30, 13, 1, 4, 2);

    var a1 = signalMast(b, 9, 10, 0x9a6cff, 11, 2);
    var a2 = signalMast(b, 35, 10, 0x9a6cff, 11, 2);
    var a3 = signalMast(b, 22, 5, 0x9a6cff, 11, 2);
    var core = mainCore(b, 22, 20);
    var ex = extractPad(b, 22, 29);

    [[14, 18], [30, 18], [14, 24], [30, 24], [22, 12]].forEach(function (p) { crate(b, p[0], p[1], 0x35333f); });
    [[12, 6], [32, 6], [22, 24], [8, 28], [36, 28]].forEach(function (p) { lampPost(b, p[0], p[1], 0xb08cff); });

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: {},
      targets: { ant1: a1, ant2: a2, ant3: a3, hcore: core },
      extract: ex,
      introFocus: [pt(22, 31), pt(22, 5), pt(22, 20)],
      spawns: [
        ['crawler', 14, 12], ['crawler', 30, 12], ['drone', 22, 9],
        ['crawler', 8, 19], ['drone', 36, 19], ['heavy', 22, 15], ['crawler', 22, 27]
      ],
      waveSpots: [[5, 8], [22, 3], [39, 8], [5, 30], [39, 30], [22, 17], [14, 27], [30, 27]],
      bossPos: { x: cc(22, 15).x, z: cc(22, 15).z }
    };

    finishMap(b, ret, {
      extra: [
        [16, 8, 5, 'machinery'], [28, 8, 5, 'machinery'], [17, 22, 5, 'cabinet'],
        [27, 22, 5, 'cabinet'], [13, 28, 4, 'crates'], [31, 28, 4, 'crates'],
        [19, 27, 4, 'crates'], [25, 27, 4, 'crates']
      ]
    });
    dressHermes(b, core);
    return ret;
  }

  function dressHermes(b, core) {
    // 主控核心平台：三层圆台 + 贴地能量环（不阻挡通行）
    [[3.4, 0.16, 0.06], [2.7, 0.16, 0.22], [2.0, 0.16, 0.38]].forEach(function (d, i) {
      cyl(b.group, d[0], d[0] + 0.1, d[1], mat(0x2a2834, { metalness: 0.5, roughness: 0.6 }), core.x, d[2] + d[1] / 2, core.z, 22);
    });
    var ringM = bmat(b, 'hermesRing', 0x9a6cff);
    var r = new THREE.Mesh(new THREE.TorusGeometry(4.6, 0.06, 6, 48), ringM);
    r.position.set(core.x, 0.1, core.z);
    r.rotation.x = Math.PI / 2;
    b.group.add(r);
    b._ticks.push(function (dt) { r.rotation.z += dt * 0.3; });
    // 核心与三座天线之间的地面能量导管
    [[9, 10], [35, 10], [22, 5]].forEach(function (t) {
      var path = findGridPath(b, [22, 20], t);
      if (!path) return;
      var pipe = bmat(b, 'hermesPipe', 0x7a4ad8);
      for (var i = 0; i < path.length - 1; i++) {
        var a = cc(path[i][0], path[i][1]), c = cc(path[i + 1][0], path[i + 1][1]);
        var dx = c.x - a.x, dz = c.z - a.z, len = Math.sqrt(dx * dx + dz * dz);
        var m = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.04, len + 0.2), pipe);
        m.position.set((a.x + c.x) / 2, 0.05, (a.z + c.z) / 2);
        m.rotation.y = Math.atan2(dx, dz);
        b.group.add(m);
      }
    });
    // 环形天线阵基座与警示带
    [[9, 10], [35, 10], [22, 5]].forEach(function (t) {
      var p = cc(t[0], t[1]);
      lightPool(b, p.x, p.z, 0x9a6cff, 5.2, 0.2, true, 0.03);
      flatStrip(b, 2.6, 0.16, 0xd8c060, 0.42, p.x, p.z - 1.9, 0, 0.02);
      flatStrip(b, 2.6, 0.16, 0xd8c060, 0.42, p.x, p.z + 1.9, 0, 0.02);
    });
    // 风暴：风卷云团、斜雨与频繁闪电
    makeRain(b, 820, 0x8a9ac0, 0.24);
    makeParticles(b, 200, 0x6a5a90, 3.2, 0.18,
      function (init) {
        return { x: b.rng() * 140, y: init ? 6 + b.rng() * 12 : 12, z: b.rng() * 108, vx: 6 + b.rng() * 4, ph: b.rng() * 6 };
      },
      function (d, dt, t) { d.x += d.vx * dt; d.y += Math.sin(t * 0.7 + d.ph) * dt * 0.6; if (d.x > 152) d.dead = true; });
    var sunBase = b.theme.sunI;
    b._ticks.push(function (dt, t) {
      var fl = Math.max(0, Math.sin(t * 1.13) - 0.972) * 60;
      b.sun.intensity = sunBase + fl;
      ringM.color.setHex(Math.sin(t * 1.6) > 0.4 ? 0x9a6cff : 0x5a3aa0);
    });
    // 外围风暴云墙与残破塔架剪影
    mountainRange(b, 22, 118, 30, 26, 34, [0x1e1830, 0.34], 0.5);
    mountainRange(b, 16, 158, 46, 30, 44, [0x161226, 0.46], 0.55);
  }

  /* ================= 第 14~17 章共用：声学屏蔽环 / 下行接收机 ================= */
  // 立式声学屏蔽环（第 15 章摧毁目标）
  function shieldRing(b, cx, cy, color) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    var steel = mat(0x3a424c, { metalness: 0.6, roughness: 0.45 });
    var dark = mat(0x222932, { metalness: 0.45, roughness: 0.6 });
    box(g, 3.0, 0.4, 2.2, dark, 0, 0.2, 0);
    cyl(g, 0.34, 0.44, 2.2, steel, -1.05, 1.5, 0, 10);
    cyl(g, 0.34, 0.44, 2.2, steel, 1.05, 1.5, 0, 10);
    box(g, 2.7, 0.26, 0.5, steel, 0, 2.7, 0);
    var gm = glow(color);
    var ring = new THREE.Mesh(new THREE.TorusGeometry(1.55, 0.1, 8, 36), gm);
    ring.position.set(0, 2.05, 0);
    g.add(ring);
    var ring2 = new THREE.Mesh(new THREE.TorusGeometry(1.05, 0.05, 6, 32), gm);
    ring2.position.set(0, 2.05, 0);
    g.add(ring2);
    // 环内谐振节点（随外环缓慢旋转）
    for (var i = 0; i < 3; i++) {
      var a = i / 3 * Math.PI * 2;
      var node = new THREE.Mesh(new THREE.OctahedronGeometry(0.15), glow(0xbfe0ff));
      node.position.set(Math.cos(a) * 0.78, Math.sin(a) * 0.78, 0);
      ring.add(node);
    }
    var light = new THREE.PointLight(color, 1.8, 16, 2);
    light.position.set(0, 2.05, 0);
    g.add(light);
    lightPool(b, p.x, p.z, color, 4.6, 0.18, true, 0.03);
    b.group.add(g);
    var hit = box(g, 3.2, 4.6, 2.2, new THREE.MeshBasicMaterial({ visible: false }), 0, 2.3, 0);
    b.colliders.push(hit);
    b._ticks.push(function (dt, t) {
      ring.rotation.z += dt * 0.7;
      ring2.rotation.z -= dt * 1.1;
      gm.color.setHex(Math.sin(t * 3.1) > 0 ? color : mixHex(color, 0x0a1018, 0.62));
    });
    return { group: g, glowMat: gm, hitMesh: hit, x: p.x, z: p.z, light: light };
  }

  // 下行接收机（第 16 章交互设备）
  function dishStation(b, cx, cy, color) {
    var p = cc(cx, cy);
    var g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    var steel = mat(0x4e5760, { metalness: 0.6, roughness: 0.45 });
    var dark = mat(0x2b323a, { metalness: 0.45 });
    box(g, 1.8, 0.4, 1.8, dark, 0, 0.2, 0);
    cyl(g, 0.32, 0.42, 1.5, steel, 0, 1.15, 0, 10);
    box(g, 1.2, 0.3, 0.6, steel, 0, 1.9, 0);
    var dish = new THREE.Mesh(
      new THREE.SphereGeometry(1.25, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2.2),
      mat(0xa8b0b8, { side: THREE.DoubleSide, metalness: 0.4, roughness: 0.5 })
    );
    dish.position.set(0, 2.25, 0.1);
    dish.rotation.x = -2.25;
    g.add(dish);
    var feed = cyl(g, 0.05, 0.05, 0.95, steel, 0, 3.0, 0.62, 5);
    feed.rotation.x = 0.72;
    var gm = glow(color);
    box(g, 1.0, 0.5, 0.1, dark, 0, 1.02, 0.86);
    box(g, 0.88, 0.4, 0.06, gm, 0, 1.02, 0.93);
    var light = new THREE.PointLight(color, 1.2, 12, 2);
    light.position.set(0, 2.2, 0);
    g.add(light);
    lightPool(b, p.x, p.z, color, 3.4, 0.15, true, 0.03);
    b.group.add(g);
    return { group: g, glowMat: gm, x: p.x, z: p.z };
  }

  // 地面雪堆（低矮不规则雪丘，纯装饰，不阻挡移动）
  function snowPiles(b, cx, cy, n, size) {
    var m = mat(0xd2dce8, { roughness: 1, metalness: 0 });
    for (var i = 0; i < n; i++) {
      var p = cc(cx + (b.rng() - 0.5) * 3.2, cy + (b.rng() - 0.5) * 1.8);
      var s = (0.5 + b.rng() * 0.7) * (size || 1);
      var g = new THREE.Mesh(new THREE.SphereGeometry(s, 8, 5, 0, Math.PI * 2, 0, Math.PI / 2), m);
      g.position.set(p.x, 0, p.z);
      g.scale.set(1.5, 0.34, 1.1);
      b.group.add(g);
    }
  }

  /* ================= 第 14 章 · 残响（冰原广播电台 · 暴雪极夜） ================= */
  function buildEcho() {
    var b = base('echo');
    room(b, 4, 6, 10, 8, 'se', '车库 A');
    room(b, 30, 6, 10, 8, 'sw', '车库 B');
    rect(b, 16, 14, 1, 3, 2); rect(b, 27, 14, 1, 3, 2);
    rect(b, 12, 22, 3, 1, 2); rect(b, 29, 22, 3, 1, 2);

    var tx1 = signalMast(b, 12, 18, 0xff6a4a, 10, 1);
    var tx2 = signalMast(b, 31, 18, 0xff6a4a, 10, 1);
    var ex = extractPad(b, 22, 29);

    [[16, 10], [27, 10], [18, 26], [26, 26]].forEach(function (p) { crate(b, p[0], p[1], 0x404a56); });
    [[14, 16], [30, 16], [22, 24], [10, 28], [34, 28]].forEach(function (p) { lampPost(b, p[0], p[1], 0xff9a7a); });

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: { tx1: tx1, tx2: tx2 },
      collectPoints: { m1: pt(8, 25), m2: pt(22, 25), m3: pt(36, 25) },
      extract: ex,
      introFocus: [pt(22, 31), pt(12, 18), pt(31, 18)],
      spawns: [
        ['crawler', 6, 16], ['crawler', 38, 16], ['drone', 22, 8],
        ['crawler', 14, 28], ['crawler', 30, 28], ['heavy', 22, 20], ['crawler', 18, 29]
      ],
      waveSpots: [[4, 17], [22, 3], [39, 17], [6, 29], [38, 29], [22, 27], [13, 15], [31, 15]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [16, 12, 5, 'machinery'], [27, 12, 5, 'machinery'], [20, 21, 4, 'crates'],
        [24, 21, 4, 'crates'], [9, 20, 5, 'cabinet'], [35, 20, 5, 'cabinet']
      ]
    });
    dressEcho(b);
    return ret;
  }

  function dressEcho(b) {
    // 地面积雪反光与车辙
    [[22, 12, 10, 3], [10, 24, 6, 4], [34, 24, 6, 4]].forEach(function (d, i) {
      var m = lightPool(b, d[0] * CELL, d[1] * CELL, 0xb8c8dc, d[2], 0.06 + (i % 2) * 0.02, true, 0.028);
      m.scale.set(1, d[3] / d[2], 1);
    });
    var o = cc(22, 22); gravelPatch(b, o.x, o.z, 6.4, 0.3, 0x6a7484);
    // 电台围栏、天线拉索与雪堆
    [[6, 20], [37, 21], [19, 15]].forEach(function (p) {
      var q = cc(p[0], p[1]);
      var g = new THREE.Group(); g.position.set(q.x, 0, q.z);
      var steel = mat(0x49525e, { metalness: 0.6, roughness: 0.5 });
      box(g, 0.16, 2.0, 0.16, steel, -1.2, 1.0, 0);
      box(g, 0.16, 2.0, 0.16, steel, 1.2, 1.0, 0);
      box(g, 2.6, 0.1, 0.1, steel, 0, 1.7, 0);
      box(g, 2.6, 0.1, 0.1, steel, 0, 1.0, 0);
      var snow = box(g, 2.6, 0.18, 0.5, mat(0xc8d6e8, { roughness: 1 }), 0, 1.82, 0.1);
      snow.rotation.z = 0.03;
      b.group.add(g);
    });
    tirePile(b, 15, 8, 0.4, 2);
    coneRow(b, 18, 19.2, 0, 5, 1.2);
    snowPiles(b, 22, 26.6, 5, 0.9);
    // 远处冰原山脊与电台天线剪影
    mountainRange(b, 20, 120, 22, 26, 32, [0x3a4a64, 0.32], 0.62);
    mountainRange(b, 14, 156, 34, 28, 42, [0x2a3852, 0.5], 0.6);
    farLitMesh(b, new THREE.CylinderGeometry(0.5, 0.9, 26, 6), 0x4a5560, 0.55, 108, 13, -62, 0, 0.04);
    // 暴雪
    makeParticles(b, 760, 0xd6e4f4, 1.5, 0.3,
      function (init) {
        return {
          x: b.rng() * 140, y: init ? b.rng() * 16 : 14, z: b.rng() * 108,
          vx: 1.2 + b.rng() * 1.4, vy: -(1.4 + b.rng() * 1.1), life: b.rng() * 4
        };
      },
      function (d, dt, t) {
        d.x += (d.vx + Math.sin(t * 0.8 + d.life) * 0.5) * dt;
        d.y += d.vy * dt; d.life += dt;
        if (d.y < 0 || d.life > 9) d.dead = true;
      });
  }

  /* ================= 第 15 章 · 回声室（地下声学实验室 · 深夜） ================= */
  function buildVault() {
    var b = base('vault');
    room(b, 4, 4, 10, 7, 'se', '隔音腔 A');
    room(b, 30, 4, 10, 7, 'sw', '隔音腔 B');
    rect(b, 16, 15, 1, 3, 2); rect(b, 27, 15, 1, 3, 2);
    rect(b, 12, 23, 3, 1, 2); rect(b, 29, 23, 3, 1, 2);

    var sr1 = shieldRing(b, 9, 13, 0x4a8cff);
    var sr2 = shieldRing(b, 34, 13, 0x4a8cff);
    var consoleDev = terminal(b, 22, 17, 0x4a8cff);
    var ex = extractPad(b, 22, 29, false);   // 回声室：地下实验室，不用直升机

    [[18, 9], [26, 9], [16, 27], [28, 27]].forEach(function (p) { crate(b, p[0], p[1], 0x333a44); });
    [[14, 19], [30, 19], [22, 26]].forEach(function (p) { lampPost(b, p[0], p[1], 0x7ab0ff); });

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: { console: consoleDev },
      targets: { ring1: sr1, ring2: sr2 },
      collectPoints: { f1: pt(8, 25), f2: pt(35, 25) },
      extract: ex,
      introFocus: [pt(22, 31), pt(9, 13), pt(22, 17)],
      spawns: [
        ['crawler', 6, 16], ['crawler', 38, 16], ['drone', 22, 10],
        ['crawler', 10, 27], ['crawler', 34, 27], ['heavy', 22, 21], ['crawler', 26, 29]
      ],
      waveSpots: [[4, 18], [22, 3], [39, 18], [6, 29], [38, 29], [22, 25], [13, 17], [31, 17]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [16, 10, 5, 'machinery'], [27, 10, 5, 'machinery'], [19, 20, 5, 'cabinet'],
        [25, 20, 5, 'cabinet'], [18, 24, 4, 'crates'], [26, 24, 4, 'crates']
      ]
    });
    dressVault(b);
    return ret;
  }

  function dressVault(b) {
    // 地面低频脉冲环
    var ringM = bmat(b, 'vaultPulse', 0x4a8cff);
    var rings = [];
    for (var i = 0; i < 3; i++) {
      var m = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.05, 6, 40), ringM);
      m.position.set(cc(22, 18).x, 0.05, cc(22, 18).z);
      m.rotation.x = Math.PI / 2;
      m.scale.setScalar(0.4 + i * 0.5);
      b.group.add(m);
      rings.push({ mesh: m, ph: i / 3 });
    }
    b._ticks.push(function (dt, t) {
      for (var k = 0; k < rings.length; k++) {
        var r = rings[k];
        var s = ((t * 0.22 + r.ph) % 1);
        r.mesh.scale.setScalar(0.35 + s * 1.5);
        r.mesh.material.opacity = 1;
      }
    });
    // 地面薄水反射
    var wp = lightPool(b, cc(22, 18).x, cc(22, 18).z, 0x3a6a9a, 9.5, 0.1, true, 0.03);
    wp.scale.set(1.6, 1, 1);
    // 隔音墙板与桁架（贴边陈设）
    var panelM = mat(0x2a3038, { metalness: 0.3, roughness: 0.85 });
    [[2.4, 8], [2.4, 16], [2.4, 24], [137.6, 8], [137.6, 16], [137.6, 24]].forEach(function (p) {
      var g = new THREE.Group(); g.position.set(p[0], 0, p[1]);
      box(g, 0.4, 4.4, 6.4, panelM, 0, 2.2, 0);
      for (var k = 0; k < 5; k++) box(g, 0.06, 3.6, 0.16, mat(0x1c2228), -0.22, 2.2, -2.4 + k * 1.2);
      b.group.add(g);
    });
    // 顶部线缆与吊灯
    [[16, 12], [28, 12]].forEach(function (p) {
      var q = cc(p[0], p[1]);
      var cable = cyl(b.group, 0.05, 0.05, 18, mat(0x1a2026), q.x, 4.2, q.z, 6);
      cable.rotation.z = Math.PI / 2;
      var lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.34, 0.3, 10), glow(0x9ac8ff));
      lamp.position.set(q.x, 3.5, q.z);
      b.group.add(lamp);
      var lt = new THREE.PointLight(0x9ac8ff, 1.1, 16, 2);
      lt.position.set(q.x, 3.4, q.z);
      b.group.add(lt);
    });
    makeParticles(b, 90, 0x6a90c0, 1.6, 0.1,
      function (init) {
        return { x: b.rng() * 140, y: init ? b.rng() * 3 : 0.6, z: b.rng() * 108, vy: 0.25 + b.rng() * 0.3, life: b.rng() * 3 };
      },
      function (d, dt) { d.y += d.vy * dt; d.life += dt; if (d.life > 6) d.dead = true; });
  }

  /* ================= 第 16 章 · 下行（轨道下行接收站 · 沙暴） ================= */
  function buildDownlink() {
    var b = base('downlink');
    room(b, 4, 3, 8, 6, 's', '机修间');
    rect(b, 17, 14, 1, 4, 2); rect(b, 26, 14, 1, 4, 2);
    rect(b, 14, 24, 3, 1, 2); rect(b, 27, 24, 3, 1, 2);

    var d1 = dishStation(b, 10, 12, 0xff8a4a);
    var d2 = dishStation(b, 34, 12, 0xff8a4a);
    var consoleDev = terminal(b, 22, 16, 0xff8a4a);
    var st1 = signalMast(b, 12, 22, 0xff8a4a, 8, 1);
    var st2 = signalMast(b, 32, 22, 0xff8a4a, 8, 1);
    var ex = extractPad(b, 22, 29);

    [[8, 20], [36, 20], [18, 26], [26, 26]].forEach(function (p) { crate(b, p[0], p[1], 0x6a5c48); });
    [[14, 10], [30, 10], [22, 25], [6, 28], [38, 28]].forEach(function (p) { lampPost(b, p[0], p[1], 0xffb070); });

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: { d1: d1, d2: d2, console: consoleDev },
      targets: { st1: st1, st2: st2 },
      extract: ex,
      introFocus: [pt(22, 31), pt(10, 12), pt(22, 16)],
      spawns: [
        ['crawler', 6, 14], ['crawler', 38, 14], ['drone', 22, 6],
        ['crawler', 10, 26], ['crawler', 34, 26], ['heavy', 22, 20], ['crawler', 18, 29]
      ],
      waveSpots: [[4, 16], [22, 3], [39, 16], [6, 29], [38, 29], [22, 26], [13, 19], [31, 19]],
      bossPos: null
    };

    finishMap(b, ret, {
      extra: [
        [16, 8, 5, 'machinery'], [27, 8, 5, 'machinery'], [20, 18, 4, 'crates'],
        [24, 18, 4, 'crates'], [9, 17, 6, 'crates'], [35, 17, 6, 'crates']
      ]
    });
    dressDownlink(b);
    return ret;
  }

  function dressDownlink(b) {
    // 沙尘地面纹理与风蚀沟
    var s1 = cc(22, 20); gravelPatch(b, s1.x, s1.z, 9.4, 0.2, 0x8a7250);
    var s2 = cc(10, 22); gravelPatch(b, s2.x, s2.z, 5.6, 1.1, 0x7d684a);
    var s3 = cc(34, 22); gravelPatch(b, s3.x, s3.z, 5.6, -0.7, 0x7d684a);
    // 沙袋工事与油桶
    sandbagRow(b, 18, 20.4, 0, 5, 0x8a7a5c);
    sandbagRow(b, 26, 20.4, 0, 5, 0x8a7a5c);
    drumGroup(b, 20, 24, 3, 0x6a5a44, false);
    coneRow(b, 22, 27.4, 0, 5, 1.2);
    tirePile(b, 16, 17, 0.4, 2);
    // 远处沙丘与站区剪影
    mountainRange(b, 18, 122, 12, 16, 34, [0xa89070, 0.28], 0.62);
    mountainRange(b, 12, 158, 22, 18, 44, [0x8a7458, 0.45], 0.6);
    var shedM = farMat(b, 0x6a5c48, 0.3);
    [[-26, 60, 30, 14], [160, 52, 26, 11], [150, 140, 34, 16]].forEach(function (p) {
      farBox(b, shedM, p[2], p[3], 20, p[0], p[3] / 2, p[1], 0.2);
      farBox(b, shedM, p[2] * 0.5, p[3] * 0.5, 16, p[0] + 4, p[3] * 0.75, p[1] + 8, 0.2);
    });
    // 横向沙尘流
    makeParticles(b, 460, 0xd8bc90, 1.8, 0.16,
      function (init) {
        return {
          x: init ? b.rng() * 150 : -6, y: 0.4 + b.rng() * 6, z: b.rng() * 112,
          vx: 9 + b.rng() * 7, life: b.rng() * 2
        };
      },
      function (d, dt) { d.x += d.vx * dt; d.life += dt; if (d.x > 152 || d.life > 20) d.dead = true; });
  }

  /* ================= 第 17 章 · 余烬（牧羊人旧宅 · 雪夜） ================= */
  function buildHearth() {
    var b = base('hearth');
    room(b, 17, 6, 10, 8, 's', '旧宅');
    rect(b, 14, 20, 1, 5, 2); rect(b, 31, 20, 1, 5, 2);

    var r1 = signalMast(b, 12, 16, 0xffb060, 7, 1);
    var r2 = signalMast(b, 32, 16, 0xffb060, 7, 1);
    var core = mainCore(b, 22, 21);
    var ex = extractPad(b, 22, 29);

    [[8, 20], [36, 20], [16, 26], [28, 26]].forEach(function (p) { crate(b, p[0], p[1], 0x4c5058); });
    [[14, 14], [30, 14], [22, 26], [8, 28], [36, 28]].forEach(function (p) { lampPost(b, p[0], p[1], 0xffc890); });

    var ret = {
      b: b, start: { x: cc(22, 31).x, z: cc(22, 31).z, yaw: 0 },
      devices: {},
      targets: { relay1: r1, relay2: r2, hmind: core },
      extract: ex,
      introFocus: [pt(22, 31), pt(22, 10), pt(22, 21)],
      spawns: [
        ['crawler', 8, 14], ['crawler', 36, 14], ['drone', 22, 9],
        ['crawler', 14, 27], ['crawler', 30, 27], ['heavy', 18, 20], ['crawler', 26, 29]
      ],
      waveSpots: [[4, 16], [22, 3], [39, 16], [6, 29], [38, 29], [22, 24], [13, 18], [31, 18]],
      bossPos: { x: cc(22, 17).x, z: cc(22, 17).z }
    };

    finishMap(b, ret, {
      extra: [
        [19, 10, 4, 'crates'], [24, 10, 5, 'cabinet'], [16, 24, 4, 'crates'],
        [28, 24, 5, 'cabinet'], [9, 14, 5, 'machinery'], [35, 14, 5, 'machinery']
      ]
    });
    dressHearth(b);
    return ret;
  }

  function dressHearth(b) {
    snowPiles(b, 22, 27.6, 6, 1.0);
    snowPiles(b, 10, 22.4, 3, 0.8);
    snowPiles(b, 34, 22.4, 3, 0.8);
    // 旧宅院内暖光（窗口与门廊）
    var winLight = new THREE.PointLight(0xffb060, 2.2, 22, 2);
    winLight.position.set(cc(22, 10).x, 2.6, cc(22, 10).z);
    b.group.add(winLight);
    lightPool(b, cc(22, 13).x, cc(22, 14).z, 0xffb060, 7.5, 0.2, true, 0.03);
    [[19, 12], [25, 12]].forEach(function (p) {
      var q = cc(p[0], p[1]);
      box(b.group, 1.4, 1.1, 0.08, glow(0xffc070), q.x, 2.4, 14 * CELL + 0.06);
    });
    // 院墙、柴堆与门灯
    tirePile(b, 16, 8, 0.2, 2);
    drumGroup(b, 20, 24, 2, 0x4c4038, false);
    coneRow(b, 22, 25.6, 0, 4, 1.2);
    // 远处林线与雪坡剪影
    mountainRange(b, 22, 118, 20, 18, 30, [0x46506a, 0.3], 0.62);
    mountainRange(b, 14, 154, 32, 20, 40, [0x36405a, 0.46], 0.6);
    // 落雪
    makeParticles(b, 640, 0xe4ecf8, 1.4, 0.28,
      function (init) {
        return {
          x: b.rng() * 140, y: init ? b.rng() * 14 : 13, z: b.rng() * 108,
          vx: 0.5 + b.rng() * 0.9, vy: -(1.1 + b.rng() * 0.9), life: b.rng() * 4
        };
      },
      function (d, dt, t) {
        d.x += (d.vx + Math.sin(t * 0.6 + d.life) * 0.4) * dt;
        d.y += d.vy * dt; d.life += dt;
        if (d.y < 0 || d.life > 9) d.dead = true;
      });
  }

  /* ================= 第 18 章 · 突围（敌方综合大楼） ================= */
  // 机库固定翼飞机：机身、座舱、主翼、尾翼、双发动机与起落架
  function covertAircraft(b, cx, cy) {
    var p = cc(cx, cy), g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    var skin = mat(0x65747a, { metalness: 0.55, roughness: 0.42 });
    var dark = mat(0x20282c, { metalness: 0.35, roughness: 0.65 });
    var trim = mat(0xc79a42, { metalness: 0.3, roughness: 0.5 });
    var body = cyl(g, 0.58, 0.78, 7.6, skin, 0, 1.65, 0.3, 16);
    body.rotation.x = Math.PI / 2;
    var nose = cyl(g, 0.05, 0.59, 2.5, skin, 0, 1.65, -4.7, 16);
    nose.rotation.x = Math.PI / 2;
    var tail = cyl(g, 0.26, 0.58, 3.4, skin, 0, 1.68, 5.6, 14);
    tail.rotation.x = Math.PI / 2;
    // 座舱与风挡框
    var canopy = new THREE.Mesh(new THREE.SphereGeometry(0.72, 14, 8), mat(0x18303a, { metalness: 0.25, roughness: 0.2 }));
    canopy.scale.set(0.82, 0.62, 1.65); canopy.position.set(0, 2.18, -2.25); g.add(canopy);
    box(g, 0.05, 0.68, 2.1, dark, 0, 2.25, -2.25);
    // 后掠主翼与翼尖警示条
    [-1, 1].forEach(function (sd) {
      var wing = box(g, 5.6, 0.16, 2.35, skin, sd * 3.0, 1.55, 0.65);
      wing.rotation.y = sd * -0.22;
      box(g, 0.34, 0.18, 2.0, trim, sd * 5.65, 1.57, 1.28).rotation.y = sd * -0.22;
      // 发动机短舱、进气口和尾焰口
      var eng = cyl(g, 0.42, 0.48, 3.25, dark, sd * 2.35, 1.12, 0.65, 12);
      eng.rotation.x = Math.PI / 2;
      cyl(g, 0.34, 0.34, 0.05, bmat(b, 'jetIntake', 0x090d10), sd * 2.35, 1.12, -1.0, 12).rotation.x = Math.PI / 2;
      cyl(g, 0.26, 0.32, 0.12, bmat(b, 'jetExhaust', 0x5b301c), sd * 2.35, 1.12, 2.3, 12).rotation.x = Math.PI / 2;
      // 平尾与航行灯
      box(g, 2.4, 0.12, 1.15, skin, sd * 1.35, 1.75, 5.75).rotation.y = sd * -0.18;
      var nav = new THREE.Mesh(new THREE.SphereGeometry(0.09, 7, 5), glow(sd < 0 ? 0xff4038 : 0x48ff98));
      nav.position.set(sd * 5.82, 1.65, 1.35); g.add(nav);
    });
    // 垂尾、机背天线与机身编号色带
    var fin = box(g, 0.16, 2.15, 2.2, skin, 0, 2.65, 5.45);
    fin.rotation.x = -0.28;
    box(g, 0.18, 0.3, 1.6, trim, 0, 3.35, 5.72).rotation.x = -0.28;
    box(g, 0.06, 0.55, 0.06, dark, 0, 2.55, 2.2);
    box(g, 1.25, 0.12, 0.18, trim, 0, 1.65, -3.45);
    // 三点起落架、机轮与地面轮挡
    [[0, -3.25], [-1.55, 1.2], [1.55, 1.2]].forEach(function (w) {
      cyl(g, 0.055, 0.07, 1.05, dark, w[0], 0.78, w[1], 8);
      var wheel = cyl(g, 0.29, 0.29, 0.18, dark, w[0], 0.3, w[1], 12);
      wheel.rotation.z = Math.PI / 2;
      box(g, 0.5, 0.18, 0.24, trim, w[0], 0.1, w[1] - 0.38);
    });
    b.group.add(g);
    lightPool(b, p.x, p.z, 0x80b8c8, 8.0, 0.1, true, 0.025);
    return g;
  }

  // 维修间：举升机上的待修卡车、打开的引擎盖、工具车与挂板工具
  function covertMaintenance(b, cx, cy) {
    var p = cc(cx, cy), g = new THREE.Group();
    g.position.set(p.x, 0, p.z);
    var olive = mat(0x52604a, { metalness: 0.28, roughness: 0.68 });
    var steel = mat(0x78878a, { metalness: 0.7, roughness: 0.35 });
    var dark = mat(0x171d20, { roughness: 0.8 });
    var yellow = mat(0xd4a13c, { roughness: 0.55 });
    // 四柱举升机与托臂
    [-2.0, 2.0].forEach(function (x) {
      [-1.75, 1.75].forEach(function (z) {
        box(g, 0.28, 2.35, 0.3, yellow, x, 1.18, z);
        box(g, 0.34, 0.18, 1.3, steel, x, 0.78, z * 0.55);
      });
    });
    // 卡车底盘、货厢、驾驶室和露出的发动机
    box(g, 5.5, 0.32, 2.05, dark, 0, 0.92, 0);
    box(g, 3.2, 1.45, 2.15, olive, -1.05, 1.75, 0);
    box(g, 1.45, 1.75, 2.05, olive, 1.45, 1.82, 0);
    box(g, 0.06, 0.65, 1.72, bmat(b, 'repairGlass', 0x152830), 2.19, 2.12, 0);
    box(g, 1.15, 0.52, 1.65, dark, 2.25, 1.38, 0);
    for (var ei = 0; ei < 4; ei++) box(g, 0.18, 0.38, 1.3, steel, 1.9 + ei * 0.22, 1.55, 0);
    var hood = box(g, 1.35, 0.12, 2.05, olive, 2.42, 2.05, 0);
    hood.rotation.z = 0.78;
    [-2.0, -0.55, 1.55].forEach(function (x) {
      [-1.12, 1.12].forEach(function (z) {
        var wheel = cyl(g, 0.44, 0.44, 0.28, dark, x, 0.98, z, 12);
        wheel.rotation.x = Math.PI / 2;
        cyl(g, 0.18, 0.18, 0.3, steel, x, 0.98, z, 10).rotation.x = Math.PI / 2;
      });
    });
    // 工具车：抽屉、脚轮、扳手与锤头
    box(g, 1.45, 1.05, 0.72, mat(0x8a3b2f), -3.7, 0.72, -2.3);
    for (var di = 0; di < 3; di++) box(g, 1.25, 0.06, 0.04, steel, -3.7, 0.48 + di * 0.27, -2.68);
    [-4.2, -3.2].forEach(function (x) {
      [-2.55, -2.05].forEach(function (z) { cyl(g, 0.11, 0.11, 0.1, dark, x, 0.13, z, 8).rotation.x = Math.PI / 2; });
    });
    for (var ti = 0; ti < 4; ti++) {
      var tool = box(g, 0.07, 0.04, 0.62, steel, -4.15 + ti * 0.3, 1.3, -2.3);
      tool.rotation.y = -0.35 + ti * 0.22;
      cyl(g, 0.11, 0.11, 0.04, steel, -4.15 + ti * 0.3, 1.33, -2.57, 8);
    }
    // 工作台与墙上挂板，挂板上的工具并非贴图
    box(g, 3.2, 0.16, 1.05, steel, 3.6, 1.0, -3.1);
    [-1.35, 1.35].forEach(function (x) { box(g, 0.12, 1.0, 0.8, dark, 3.6 + x, 0.5, -3.1); });
    box(g, 3.3, 1.45, 0.12, dark, 3.6, 2.0, -3.58);
    for (var wi = 0; wi < 6; wi++) {
      box(g, 0.07, 0.58 - (wi % 2) * 0.12, 0.06, steel, 2.4 + wi * 0.48, 2.05, -3.48);
      cyl(g, 0.12, 0.12, 0.05, steel, 2.4 + wi * 0.48, 2.39 - (wi % 2) * 0.12, -3.46, 8).rotation.x = Math.PI / 2;
    }
    b.group.add(g);
    b.solid[idx(cx, cy)] = 5;
    b.solid[idx(cx + 1, cy)] = 5;
    b._coverCells.push([cx, cy], [cx + 1, cy]);
    oilPatch(b, p.x + 1.2, p.z + 1.0, 2.4, 0.4);
  }

  function covertRoomLight(b, cx, cy, color) {
    var p = cc(cx, cy);
    box(b.group, 2.8, 0.1, 0.42, glow(color), p.x, 4.05, p.z);
    box(b.group, 0.06, 0.35, 0.06, mat(0x222a30), p.x, 4.27, p.z);
    var l = new THREE.PointLight(color, 1.05, 20, 2);
    l.position.set(p.x, 3.8, p.z); b.group.add(l);
    lightPool(b, p.x, p.z, color, 7.2, 0.13, true, 0.026);
  }

  function buildCovert() {
    var b = base('covert');
    // 大楼外墙与南门；全部主要目标都在围墙内部
    room(b, 2, 2, 40, 26, 's', '敌方大楼');
    room(b, 4, 4, 12, 8, 's', '机房 A');
    room(b, 28, 4, 12, 8, 's', '机房 B');
    room(b, 4, 14, 14, 11, 'se', '机库');
    room(b, 27, 14, 13, 11, 'sw', '维修间');

    // 机房内真实服务器阵列与主控终端
    [[6, 6], [6, 9], [12, 6], [12, 9], [30, 6], [30, 9], [37, 6], [37, 9]].forEach(function (r, i) {
      serverRack(b, r[0], r[1], i < 4 ? 0x5ff0d8 : 0xff8a4a);
    });
    var termA = terminal(b, 9, 7, 0x5ff0d8);
    var termB = terminal(b, 34, 7, 0xff8a4a);
    covertAircraft(b, 10, 19);
    covertMaintenance(b, 33, 19);

    var ex = extractPad(b, 22, 30, false);   // 楼外边界内徒步撤离，不用直升机
    var ret = {
      b: b, start: { x: cc(22, 25).x, z: cc(22, 25).z, yaw: 0 },
      devices: { termA: termA, termB: termB },
      targets: {}, extract: ex,
      coverTeam: [pt(20, 25), pt(24, 25)],
      introFocus: [pt(22, 25), pt(9, 7), pt(10, 19)],
      spawns: [
        ['crawler', 9, 13], ['crawler', 35, 13], ['drone', 22, 8],
        ['heavy', 22, 19], ['crawler', 7, 22], ['crawler', 36, 22]
      ],
      waveSpots: [[22, 6], [22, 15], [9, 13], [35, 13], [22, 23]],
      bossPos: null
    };
    finishMap(b, ret, { extra: [] });
    // 各功能区独立照明；机库和维修间增加地面标线
    [[9, 8, 0x7ad8e8], [34, 8, 0xffb070], [10, 18, 0x9ac8d8], [33, 18, 0xffc080], [22, 19, 0x7ad8c8]].forEach(function (l) {
      covertRoomLight(b, l[0], l[1], l[2]);
    });
    [[7, 16], [7, 22], [13, 16], [13, 22]].forEach(function (p) {
      var q = cc(p[0], p[1]);
      box(b.group, 0.12, 0.025, 4.8, glow(0xc79a42), q.x, 0.03, q.z);
    });
    makeSign(b, '南侧安全点', 'COVERED EXIT', cc(22, 29).x, 2.5, cc(22, 29).z, Math.PI, 3.8, 0.8, '#142820', '#8fffd0');
    return ret;
  }

  function retSafe(b, x, z) {
    // 贴墙或离大道中心不远，且不在安全区和门口正中
    if (Math.hypot(x - 22.5 * CELL, z - 29.5 * CELL) < 10) return true;
    if (Math.abs(x - 22.5 * CELL) < 4 && z > 20 * CELL) return true;
    return false;
  }

  /* ================= 第 19 章 · 无声进入（北岭监听站 · 深夜细雨） ================= */
  function buildSilent() {
    var b = base('silent');

    // 北侧监听楼：三间机房，门洞开在南墙
    room(b, 4, 3, 13, 10, 's', '监听机房 A');
    room(b, 17, 3, 11, 8, 's', '监听机房 B');
    room(b, 28, 3, 13, 10, 's', '监听机房 C');

    // 走廊折线矮墙：把中段切成几段视线，便于贴着掩体移动
    rect(b, 5, 14, 7, 1, 2);
    rect(b, 18, 14, 8, 1, 2);
    rect(b, 32, 14, 7, 1, 2);
    rect(b, 10, 17, 6, 1, 2);
    rect(b, 28, 18, 6, 1, 2);

    // 南院装卸区
    rect(b, 4, 21, 1, 6, 2);
    rect(b, 39, 21, 1, 6, 2);
    rect(b, 15, 23, 14, 1, 2);
    rect(b, 8, 27, 5, 1, 2);
    rect(b, 31, 27, 5, 1, 2);

    // 三处转发器安装位（终端的青色屏与守卫的扫描灯同色，方便在暗处辨认）
    var tapA = terminal(b, 8, 8, 0x4ad8ff);
    var tapB = terminal(b, 22, 6, 0x4ad8ff);
    var tapC = terminal(b, 36, 8, 0x4ad8ff);

    // 机房陈设：机柜与走线槽
    serverRack(b, 6, 10, 0x2a6a80);
    serverRack(b, 14, 10, 0x2a6a80);
    serverRack(b, 18, 8, 0x2a6a80);
    serverRack(b, 26, 8, 0x2a6a80);
    serverRack(b, 30, 10, 0x2a6a80);
    serverRack(b, 38, 10, 0x2a6a80);

    // 装卸区：箱堆、油桶与灯柱
    crate(b, 9, 20); crate(b, 12, 20); crate(b, 34, 20); crate(b, 37, 20);
    crate(b, 12, 29); crate(b, 31, 29); crate(b, 21, 27);
    drumGroup(b, 6, 25, 3, 0x3a4a52, false);
    drumGroup(b, 37, 25, 3, 0x3a4a52, true);
    lampPost(b, 12, 16, 0x4ad8ff);
    lampPost(b, 32, 16, 0x4ad8ff);
    lampPost(b, 22, 21, 0x4ad8ff);
    lampPost(b, 8, 25, 0x4ad8ff);
    lampPost(b, 36, 25, 0x4ad8ff);
    sandbagRow(b, 17, 24, 0, 3);
    sandbagRow(b, 27, 24, 0, 3);
    coneRow(b, 14, 28, 0, 4);
    coneRow(b, 30, 28, 0, 4);
    tirePile(b, 5, 23, 0.3, 4);
    cableSpool(b, 38, 22, 0.6);
    utilityBox(b, 4, 28, 0, 0x3a4a52);
    barricade(b, 22, 22, 0);
    floodLight(b, 16, 22, 0, 0x9fc8e8);
    makeSign(b, '监听机房 A', 'SILENT ARRAY', cc(10, 12).x, 2.75, cc(10, 12).z + 1.62, 0, 4.2, 0.9, '#0b1a20', '#7ae8ff');
    makeSign(b, '监听机房 C', 'SIGNAL VAULT', cc(34, 12).x, 2.75, cc(34, 12).z + 1.62, 0, 4.2, 0.9, '#0b1a20', '#7ae8ff');
    makeRain(b, 240, 0x9fc8e8, 0.2);

    var ex = extractPad(b, 37, 30);

    var ret = {
      b: b, mapKey: 'silent',
      start: { x: cc(22, 26).x, z: cc(22, 26).z, yaw: 0 },
      devices: { tapA: tapA, tapB: tapB, tapC: tapC },
      collectPoints: { tape1: pt(7, 27), tape2: pt(36, 27) },
      extract: ex,
      spawns: [],
      waveSpots: [[20, 19], [10, 25], [34, 25], [22, 15]],
      introFocus: [pt(22, 26), pt(8, 8), pt(36, 8)]
    };
    finishMap(b, ret, { extra: [] });
    return ret;
  }

  /* ================= 第 20 章 · 熔断窗口（城郊电网调度中心 · 黄昏） ================= */
  function buildGrid() {
    var b = base('grid');

    // 北侧三间调度区
    room(b, 3, 3, 12, 9, 's', '调度一区');
    room(b, 16, 3, 12, 8, 's', '调度二区');
    room(b, 29, 3, 12, 9, 's', '调度三区');

    // 中央母线与配电间隔
    rect(b, 3, 13, 1, 6, 2);
    rect(b, 40, 13, 1, 6, 2);
    rect(b, 8, 16, 8, 1, 2);
    rect(b, 28, 16, 8, 1, 2);
    rect(b, 18, 20, 8, 1, 2);
    rect(b, 6, 24, 6, 1, 2);
    rect(b, 32, 24, 6, 1, 2);

    var t1 = terminal(b, 8, 8, 0xffb030);
    var t2 = terminal(b, 22, 7, 0xffb030);
    var t3 = terminal(b, 35, 8, 0xffb030);

    // 两台主变压器：可摧毁目标
    var tr1 = generator(b, 14, 22);
    var tr2 = generator(b, 29, 22);

    // 母线管廊与配电柜
    crate(b, 10, 13); crate(b, 33, 13); crate(b, 21, 17); crate(b, 22, 17);
    crate(b, 9, 27); crate(b, 34, 27); crate(b, 12, 24); crate(b, 31, 24);
    drumGroup(b, 6, 19, 3, 0x4a3a22, false);
    drumGroup(b, 37, 19, 3, 0x4a3a22, true);
    lampPost(b, 6, 14, 0xffb030);
    lampPost(b, 38, 14, 0xffb030);
    lampPost(b, 18, 23, 0xffb030);
    lampPost(b, 12, 20, 0xffb030);
    lampPost(b, 32, 20, 0xffb030);
    pipePile(b, 18, 26, 0, 4, 5);
    pipePile(b, 26, 26, 0, 4, 5);
    tirePile(b, 5, 26, 0, 4);
    coneRow(b, 18, 28, 0, 4);
    coneRow(b, 27, 28, 0, 4);
    barricade(b, 14, 24, 0);
    floodLight(b, 20, 23, 0, 0xffb030);
    utilityBox(b, 4, 22, 0, 0x4a4436);
    sandbagRow(b, 14, 27, 0, 3);
    sandbagRow(b, 30, 27, 0, 3);
    serverRack(b, 4, 10, 0xff8020);
    serverRack(b, 13, 10, 0xff8020);
    serverRack(b, 30, 10, 0xff8020);
    serverRack(b, 39, 10, 0xff8020);
    makeSign(b, '调度一区', 'BUS A · 90S', cc(9, 11).x, 2.75, cc(9, 11).z + 1.62, 0, 4.2, 0.9, '#20180a', '#ffc070');
    makeSign(b, '调度三区', 'BUS C · 90S', cc(35, 11).x, 2.75, cc(35, 11).z + 1.62, 0, 4.2, 0.9, '#20180a', '#ffc070');

    var ex = extractPad(b, 38, 30);

    var ret = {
      b: b, mapKey: 'grid',
      start: { x: cc(22, 26).x, z: cc(22, 26).z, yaw: 0 },
      devices: { termA: t1, termB: t2, termC: t3 },
      targets: { tr1: tr1, tr2: tr2 },
      extract: ex,
      spawns: [['crawler', 22, 18], ['drone', 12, 18], ['crawler', 34, 18]],
      waveSpots: [[22, 17], [9, 20], [35, 20], [22, 27]],
      introFocus: [pt(22, 26), pt(8, 8), pt(35, 8)]
    };
    finishMap(b, ret, { extra: [] });
    return ret;
  }

  /* ================= 第 21 章 · 高塔守望（信号塔群 · 黎明） ================= */
  function buildOverwatch() {
    var b = base('overwatch');

    // 塔区遮挡：低矮护栏与设备基座
    rect(b, 6, 9, 4, 1, 2);
    rect(b, 26, 8, 5, 1, 2);
    rect(b, 33, 14, 4, 1, 2);
    rect(b, 8, 15, 4, 1, 2);
    rect(b, 25, 18, 6, 1, 2);
    rect(b, 5, 22, 4, 1, 2);
    rect(b, 30, 24, 6, 1, 2);
    rect(b, 14, 28, 6, 1, 2);

    // 三座信号塔与地面设备
    signalMast(b, 14, 10, 11.5, 0xffa060, 2);
    signalMast(b, 30, 10, 9.5, 0xffa060, 1);
    signalMast(b, 35, 20, 8, 0xffc080, 1);

    // 承包商与工装堆场
    crate(b, 18, 20); crate(b, 19, 20); crate(b, 27, 26); crate(b, 7, 19);
    drumGroup(b, 21, 22, 4, 0x5a4c3a, false);
    drumGroup(b, 11, 26, 3, 0x5a4c3a, true);
    lampPost(b, 20, 12, 0xffa060);
    lampPost(b, 34, 26, 0xffa060);
    lampPost(b, 14, 22, 0xffa060);
    lampPost(b, 26, 16, 0xffa060);
    // 南侧观察位：沙袋、护栏与探照灯，玩家在这里架枪
    sandbagRow(b, 31, 22, 0, 4);
    sandbagRow(b, 35, 23, 0, 3);
    sandbagRow(b, 19, 27, 0, 4);
    barricade(b, 33, 20, 0.35);
    coneRow(b, 28, 25, 0, 4);
    coneRow(b, 38, 19, 0, 3);
    tirePile(b, 24, 28, 0.2, 4);
    cableSpool(b, 30, 28, 0.8);
    floodLight(b, 32, 25, 0, 0xffa060);
    floodLight(b, 12, 18, 0, 0xffc080);
    utilityBox(b, 37, 27, 0, 0x4a4a40);
    makeSign(b, '三号塔', 'TOWER 03', cc(22, 12).x, 2.9, cc(22, 12).z, 0, 4.4, 0.95, '#221a12', '#ffc890');
    mountainRange(b, 18, 120, 12, 16, 34, [0xa89070, 0.28], 0.62);
    mountainRange(b, 12, 158, 24, 20, 44, [0x8a7458, 0.45], 0.6);

    var ex = extractPad(b, 38, 29);

    // 工程师推进路线（世界坐标，同时用于任务点保护与连通性校验）
    var allyCells = [[22, 6], [22, 12], [16, 16], [11, 21], [16, 25], [22, 26]];
    var allyPath = allyCells.map(function (c) { return pt(c[0], c[1]); });

    var ret = {
      b: b, mapKey: 'overwatch',
      start: { x: cc(33, 23).x, z: cc(33, 23).z, yaw: 0.55 },
      survivorPoints: { eng: { x: allyPath[0].x, z: allyPath[0].z, name: '工程师' } },
      extract: ex,
      paths: allyPath,
      spawns: [['crawler', 20, 20], ['crawler', 26, 22]],
      waveSpots: [[20, 8], [26, 12], [10, 18], [24, 22], [14, 24]],
      introFocus: [pt(33, 23), pt(22, 6), pt(22, 26)]
    };
    finishMap(b, ret, { extra: [] });
    return ret;
  }

  /* ================= 第 22 章 · 末路狂奔（货运跑道 · 暮色） ================= */
  function buildRunway() {
    var b = base('runway');

    // 中央集装箱方阵：把场地夹成一圈环形赛道
    rect(b, 13, 8, 1, 16, 6);
    rect(b, 30, 8, 1, 16, 6);
    rect(b, 13, 8, 18, 1, 6);
    rect(b, 13, 23, 18, 1, 6);

    // 外圈通道的散落掩体与货堆
    rect(b, 4, 12, 1, 8, 2);
    rect(b, 39, 12, 1, 8, 2);
    rect(b, 16, 26, 6, 1, 2);
    rect(b, 16, 5, 4, 1, 2);
    rect(b, 4, 27, 1, 3, 6);
    rect(b, 9, 27, 1, 3, 6);
    rect(b, 34, 27, 1, 3, 6);
    buildTruck(b, [25, 4], [26, 4]);

    crate(b, 8, 6); crate(b, 36, 6); crate(b, 8, 26); crate(b, 36, 26);
    crate(b, 20, 3); crate(b, 22, 30);
    crate(b, 7, 27); crate(b, 11, 27); crate(b, 9, 24);
    drumGroup(b, 6, 18, 3, 0x4a4048, false);
    drumGroup(b, 37, 18, 3, 0x4a4048, true);
    lampPost(b, 8, 14, 0xff5a6a);
    lampPost(b, 35, 14, 0xff5a6a);
    lampPost(b, 22, 24, 0xff5a6a);
    makeSign(b, '跑道 · 03', 'CARGO RUNWAY', cc(22, 29).x, 3.0, cc(22, 29).z + 1.7, Math.PI, 5.2, 1.05, '#241820', '#ff8a9a');
    sandbagRow(b, 11, 29, 0, 4);
    sandbagRow(b, 30, 29, 0, 4);
    sandbagRow(b, 7, 30, 0, 3);
    sandbagRow(b, 15, 28, 0, 3);
    barricade(b, 15, 4, 0); barricade(b, 31, 27, Math.PI * 0.5);
    coneRow(b, 7, 21, 0, 4); coneRow(b, 36, 21, 0, 4);
    tirePile(b, 18, 28); tirePile(b, 27, 3);
    floodLight(b, 4, 20, 0, 0xffb066); floodLight(b, 39, 20, Math.PI, 0xffb066);
    utilityBox(b, 12, 26); utilityBox(b, 32, 6);
    mountainRange(b, 18, 122, 10, 14, 34, [0x6a5a66, 0.3], 0.62);
    mountainRange(b, 12, 158, 20, 18, 44, [0x5a4a56, 0.45], 0.6);

    var ex = extractPad(b, 38, 30);

    // 执行者的逃逸路线：绕集装箱一圈后冲向西北侧停机位
    var chaseCells = [[22, 5], [34, 7], [37, 15], [34, 25], [22, 27], [10, 25], [6, 15], [6, 7], [10, 3]];
    var chasePath = chaseCells.map(function (c) { return pt(c[0], c[1]); });

    var ret = {
      b: b, mapKey: 'runway',
      start: { x: cc(5, 30).x, z: cc(5, 30).z, yaw: -0.85 },
      extract: ex,
      paths: chasePath,
      spawns: [['crawler', 20, 26], ['drone', 26, 6]],
      waveSpots: [[8, 16], [35, 16], [22, 6], [22, 26]],
      introFocus: [pt(5, 30), pt(22, 5), pt(10, 3)]
    };
    finishMap(b, ret, { extra: [] });
    return ret;
  }

  /* ================= 第 23 章 · 黑匣终局（联合指挥堡 · 深夜） ================= */
  function buildCitadel() {
    var b = base('citadel');

    // 内堡：主控台与守卫都在里面，南门与西门各一处门洞
    room(b, 12, 6, 20, 16, 'sw', '主控堡');
    // 四角瞭望塔：给堡体一个远处可辨识的垂直轮廓
    rect(b, 12, 6, 1, 1, 3); rect(b, 31, 6, 1, 1, 3);
    rect(b, 12, 21, 1, 1, 3); rect(b, 31, 21, 1, 1, 3);
    rect(b, 17, 12, 4, 1, 2);
    rect(b, 25, 12, 4, 1, 2);
    rect(b, 15, 17, 4, 1, 2);
    rect(b, 27, 17, 4, 1, 2);

    var core1 = terminal(b, 16, 8, 0x6a8cff);
    var core2 = terminal(b, 27, 8, 0x6a8cff);
    serverRack(b, 21, 8, 0x3a5a80);
    serverRack(b, 23, 8, 0x3a5a80);

    // 南院封锁带
    rect(b, 5, 25, 7, 1, 2);
    rect(b, 32, 25, 7, 1, 2);
    rect(b, 15, 28, 4, 1, 2);
    rect(b, 26, 28, 4, 1, 2);
    rect(b, 5, 17, 1, 6, 2);
    rect(b, 38, 17, 1, 6, 2);
    rect(b, 14, 26, 2, 1, 5);
    rect(b, 28, 26, 2, 1, 5);
    rect(b, 9, 27, 1, 3, 6);

    crate(b, 8, 24); crate(b, 35, 24); crate(b, 22, 24); crate(b, 10, 29); crate(b, 33, 29);
    crate(b, 19, 27); crate(b, 25, 27); crate(b, 17, 29); crate(b, 27, 29);
    drumGroup(b, 6, 29, 3, 0x3a3e4c, false);
    drumGroup(b, 37, 29, 3, 0x3a3e4c, true);
    lampPost(b, 10, 22, 0x6a8cff);
    lampPost(b, 33, 22, 0x6a8cff);
    lampPost(b, 15, 28, 0x6a8cff);
    lampPost(b, 29, 28, 0x6a8cff);
    makeSign(b, '主控堡', 'BLACK BOX CORE', cc(22, 21).x, 3.1, cc(22, 21).z + 1.7, 0, 5.6, 1.1, '#101423', '#8fa8ff');
    sandbagRow(b, 8, 27, 0, 4);
    sandbagRow(b, 30, 27, 0, 4);
    barricade(b, 4, 21, Math.PI * 0.5); barricade(b, 39, 21, Math.PI * 0.5);
    coneRow(b, 17, 29, 0, 5); coneRow(b, 22, 25, 0, 3);
    tirePile(b, 6, 26); tirePile(b, 37, 26);
    floodLight(b, 12, 29, 0, 0x9fb6ff); floodLight(b, 32, 29, Math.PI, 0x9fb6ff);
    floodLight(b, 22, 5, Math.PI * 0.5, 0x9fb6ff);
    utilityBox(b, 22, 27); utilityBox(b, 9, 20, 0, 0x2a3350);

    var ex = extractPad(b, 38, 30);

    var ret = {
      b: b, mapKey: 'citadel',
      start: { x: cc(22, 30).x, z: cc(22, 30).z, yaw: 0 },
      devices: { core1: core1, core2: core2 },
      collectPoints: { chip1: pt(17, 19), chip2: pt(27, 19) },
      bossPos: pt(22, 14),
      extract: ex,
      spawns: [['crawler', 22, 24], ['crawler', 16, 22], ['drone', 28, 22]],
      waveSpots: [[8, 25], [36, 25], [22, 25], [22, 3]],
      introFocus: [pt(22, 30), pt(22, 21), pt(22, 14)]
    };
    finishMap(b, ret, { extra: [] });
    return ret;
  }

  /* ================= 统一收尾：保护、掩体、墙体与细节 ================= */
  var EXTRA_FILTERS = {
    crates: true, sandbag: true, cabinet: true, machinery: true, tent: true,
    tarp: true, forklift: true, ingot: true
  };

  function finishMap(b, ret, opt) {
    opt = opt || {};
    var prot = buildProtection(b, ret);
    var skipBfs;

    // 1. 既有 crate 位置：安全则升级为实体箱桶掩体（4），否则放扁平木托盘（0.15m，无穿透困惑）
    var palletM = smat(b, 'palletWood', 0x4a3c2c, { roughness: 0.92 });
    (b._crateDefs || []).forEach(function (c) {
      if (tryPlaceCover(b, ret, prot.prot, c.cx, c.cy, 4, 'crates', false)) return;
      if (b.solid[idx(c.cx, c.cy)] === 0 && !prot.prot[key(c.cx, c.cy)]) {
        var p = cc(c.cx, c.cy);
        box(b.group, 1.3, 0.1, 1.3, palletM, p.x, 0.05, p.z);
        box(b.group, 1.24, 0.05, 1.24, palletM, p.x, 0.13, p.z);
      }
    });

    // 2. 新增主题实体掩体（逐个保护与连通性过滤）
    (opt.extra || []).forEach(function (e) {
      var cx = e[0], cy = e[1], code = e[2], kind = e[3];
      if (kind && !EXTRA_FILTERS[kind]) return;
      tryPlaceCover(b, ret, prot.prot, cx, cy, code, kind, false);
    });

    // 3. 墙体（1/2/3/6）与压顶
    buildWalls(b);

    // 4. 门框门楣标牌、沿墙管线灯带与配电盒
    buildDoorFrames(b);
    buildWallDressing(b, prot.doorZone);
  }

  /* ================= Blender 模型放置（js/blendermodels.js） ================= */
  function bmodel(b, name, x, y, z, ry, s) {
    if (!window.BlenderModels) return null;
    var m = BlenderModels.create(name);
    if (!m) return null;
    m.position.set(x, y || 0, z);
    if (ry) m.rotation.y = ry;
    if (s && s !== 1) m.scale.setScalar(s);
    b.group.add(m);
    return m;
  }

  /* ================= 第 24 章 · 铁幕防空（海岸防空阵地 · 黄昏空袭） ================= */
  function buildFlak() {
    var b = base('flak');

    // 炮位：中央防空炮占位（模型由 Story 用 Blender 部件组装并驱动旋转）
    var gunC = cc(22, 19);
    rect(b, 22, 19, 1, 1, 5);

    // 掩体环（Blender 模型 + 实体掩体格）
    function cover(name, cx, cy, code, ry) {
      rect(b, cx, cy, 1, 1, code);
      var p = cc(cx, cy);
      return bmodel(b, name, p.x, 0, p.z, ry || 0, 1);
    }
    // 北侧沙袋垛（横向，中间留出中央射界）
    cover('sandbag_wall', 18, 15, 4, 0); cover('sandbag_wall', 19, 15, 4, 0);
    cover('sandbag_wall', 25, 15, 4, 0); cover('sandbag_wall', 26, 15, 4, 0);
    // 东西两翼沙袋垛（纵向）
    cover('sandbag_wall', 16, 18, 4, Math.PI / 2); cover('sandbag_wall', 16, 19, 4, Math.PI / 2);
    cover('sandbag_wall', 28, 18, 4, Math.PI / 2); cover('sandbag_wall', 28, 19, 4, Math.PI / 2);
    // 南侧防爆墙（炮手背后）
    cover('blast_wall', 19, 23, 4, 0); cover('blast_wall', 20, 23, 4, 0);
    cover('blast_wall', 24, 23, 4, 0); cover('blast_wall', 25, 23, 4, 0);
    // 侧翼钢板掩体 / 弹药箱 / 外围防爆墙 / 拒马
    cover('steel_shield', 17, 21, 4, Math.PI / 2); cover('steel_shield', 27, 21, 4, Math.PI / 2);
    cover('ammo_crate', 24, 20, 4, 0.3); cover('ammo_crate', 20, 21, 4, -0.2);
    cover('blast_wall', 14, 20, 4, 0); cover('blast_wall', 30, 20, 4, 0);
    cover('hedgehog', 13, 16, 2, 0.4); cover('hedgehog', 31, 16, 2, 1.1);
    cover('hedgehog', 13, 24, 2, 2.0); cover('hedgehog', 31, 24, 2, 2.6);

    // 阵地杂物与照明
    crate(b, 10, 17, 0x4a4438); crate(b, 35, 14, 0x4a4438);
    crateStack(b, 34, 22, 0.3, 0x4c4436);
    drumGroup(b, 12, 21, 3, 0x4a4034, false);
    drumGroup(b, 33, 26, 3, 0x4a4034, true);
    tirePile(b, 9, 23, 0.4, 3);
    coneRow(b, 18, 27, 0, 4); coneRow(b, 27, 27, 0, 4);
    floodLight(b, 15, 22, 0, 0xffa040); floodLight(b, 29, 22, Math.PI, 0xffa040);
    lampPost(b, 12, 26, 0xffa040); lampPost(b, 32, 26, 0xffa040);
    utilityBox(b, 25, 27, 0.2, 0x4a4a40);
    makeSign(b, 'AA-4 防空阵地', 'FLAK BATTERY', cc(11, 19).x, 2.6, cc(11, 19).z, 0.3, 4.6, 0.9, '#1a1c1e', '#ffb050');
    mountainRange(b, 16, 124, 12, 16, 34, [0x5c6268, 0.3], 0.62);
    mountainRange(b, 10, 162, 22, 20, 44, [0x4c545c, 0.48], 0.6);

    // 撤离点（东南角空地，清空空域后运输直升机进场）
    var ex = extractPad(b, 38, 28);

    var ret = {
      b: b, mapKey: 'flak',
      start: { x: cc(22, 26).x, z: cc(22, 26).z, yaw: 0 },
      gun: { x: gunC.x, z: gunC.z },
      extract: ex,
      spawns: [['crawler', 10, 25], ['crawler', 35, 25]],
      waveSpots: [[22, 27], [30, 27], [14, 27]],
      introFocus: [pt(22, 26), pt(22, 19), pt(22, 10)]
    };
    finishMap(b, ret, { extra: [] });
    return ret;
  }

  /* ================= 第 25 章 · 诺曼底登陆（悬崖高地碉堡防御 · 清晨） ================= */
  function buildBeach() {
    var b = base('beach');

    // 海水（y 24.5 ~ 32.5）
    var water = new THREE.Mesh(
      new THREE.PlaneGeometry(MW * CELL, 8 * CELL),
      new THREE.MeshStandardMaterial({ color: 0x2f5568, transparent: true, opacity: 0.78, roughness: 0.22, metalness: 0.3 })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(MW * CELL / 2, 0.06, 28.5 * CELL);
    b.group.add(water);

    // 登陆艇 3 艘（两艘舱门已放下）
    [[11, 28.0, 1], [21, 27.6, 1], [32, 28.0, 0]].forEach(function (c) {
      var p = cc(c[0], c[1]);
      bmodel(b, 'landing_craft', p.x, 0, p.z, 0, 1);
      if (c[2]) {
        var ramp = window.BlenderModels ? BlenderModels.create('landing_craft_ramp') : null;
        if (ramp) {
          var rg = new THREE.Group();
          rg.position.set(p.x, 0.5, p.z - 3.46);
          rg.rotation.x = -1.32;
          rg.add(ramp);
          b.group.add(rg);
        }
      }
    });

    // 两条登岸通道：x≈11..15 与 x≈28..32（障碍物一律避开）
    function freeLane(cx) {
      return Math.abs(cx - 13) > 2.4 && Math.abs(cx - 30) > 2.4;
    }
    function solidModel(name, cx, cy, code, ry) {
      rect(b, cx, cy, 1, 1, code);
      var p = cc(cx, cy);
      return bmodel(b, name, p.x, 0, p.z, ry || 0, 1);
    }

    // 滩头反坦克拒马（三排，避开通道）
    [[4, 24], [8, 24], [17, 24], [21, 24], [25, 24], [34, 24], [38, 24],
     [5, 21], [9, 21], [18, 21], [24, 21], [34, 21], [38, 21],
     [4, 18], [8, 18], [17, 18], [22, 18], [26, 18], [35, 18], [39, 18]].forEach(function (h, i) {
      if (!freeLane(h[0])) return;
      solidModel('hedgehog', h[0], h[1], 4, (i * 0.7) % 2.6 + 0.2);
    });
    // 木桩雷（纯视觉）
    [[6, 22, 0.2], [11, 22, 0.8], [16, 22, 1.3], [21, 22, 2.0], [26, 22, 0.9], [31, 22, 1.7], [37, 22, 2.4]].forEach(function (m) {
      var p = cc(m[0], m[1]);
      bmodel(b, 'mine_stake', p.x, 0, p.z, m[2], 1);
    });
    // 铁丝网三段（实体中低掩体，避开通道）
    for (var wx = 3; wx <= 40; wx++) {
      if (!freeLane(wx)) continue;
      if ((wx >= 3 && wx <= 9) || (wx >= 17 && wx <= 26) || (wx >= 34 && wx <= 40)) {
        solidModel('wire_fence', wx, 15, 4, 0);
      }
    }

    // 高地：4 座大型坡地碉堡坐在比平地高的土坡高台上，中央是能走进、能从射击孔向外开火的廊道
    [[8, 9], [17, 9], [27, 9], [36, 9]].forEach(function (bk) {
      var p = cc(bk[0], bk[1]);
      bmodel(b, 'bunker_hill', p.x, 0, p.z, Math.PI, 1);
      rect(b, bk[0] - 2, 8, 5, 3, 5);     // 土坡 + 厚墙 + 正面胸墙（不可见掩体格，可挡子弹）
      rect(b, bk[0], 8, 1, 2, 0);         // 中央射击廊道（后门 + 室内）：可进入，正面胸墙挡弹
    });
    // 高地掩体与杂物
    [[4, 10], [40, 10], [20, 6], [24, 6]].forEach(function (s3) {
      solidModel('sandbag_wall', s3[0], s3[1], 4, 0);
    });
    [[12, 10], [32, 10]].forEach(function (mg) {
      var p = cc(mg[0], mg[1]);
      bmodel(b, 'ammo_crate', p.x, 0, p.z, 0.3, 1);
      rect(b, mg[0], mg[1], 1, 1, 4);
    });
    crate(b, 21, 7, 0x5a5646); crate(b, 23, 7, 0x5a5646);
    makeSign(b, '悬崖高地 · OMAHA', 'CLIFF BATTERY · 06:40', cc(22, 13.5).x, 2.8, cc(22, 13.5).z, 0, 4.8, 0.9, '#2a2a24', '#e8d8a8');
    mountainRange(b, 14, 132, 12, 16, 36, [0x8a8a84, 0.3], 0.62);

    var ret = {
      b: b, mapKey: 'beach',
      start: { x: cc(27, 9).x, z: cc(27, 9).z, yaw: Math.PI },
      extract: { x: cc(22, 4).x, z: cc(22, 4).z, heli: false },
      spawns: [],
      waveSpots: [[13, 11], [30, 11]],
      introFocus: [pt(27, 9), pt(22, 18), pt(22, 28)]
    };
    finishMap(b, ret, { extra: [] });
    return ret;
  }

  var BUILDERS = [null, buildOutpost, buildFrozen, buildQuarry, buildHub, buildThrone];
  var BY_KEY = {
    outpost: buildOutpost, frozen: buildFrozen, quarry: buildQuarry, hub: buildHub, throne: buildThrone,
    foundry: buildFoundry, archive: buildArchive, rescue: buildRescue,
    relay: buildRelay, plant: buildPlant, cable: buildCable, hermes: buildHermes,
    echo: buildEcho, vault: buildVault, downlink: buildDownlink, hearth: buildHearth, covert: buildCovert,
    silent: buildSilent, grid: buildGrid, overwatch: buildOverwatch, runway: buildRunway, citadel: buildCitadel,
    flak: buildFlak, beach: buildBeach
  };
  var NUM_KEYS = [null, 'outpost', 'frozen', 'quarry', 'hub', 'throne'];

  function build(keyName) {
    var k = keyName;
    if (typeof k === 'number') k = NUM_KEYS[k];
    if (!BY_KEY[k]) throw new Error('未知故事地图: ' + k);
    var ret = BY_KEY[k]();
    dressProps(ret.b, ret);
    return ret;
  }

  return { build: build, CELL: CELL, MW: MW, MH: MH, THEMES: THEMES };
})();
