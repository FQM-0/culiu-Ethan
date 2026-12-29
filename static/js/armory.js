/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  军械库 / 金币 / 首页展示
   ============================================================ */
window.Armory = (function () {
  'use strict';

  var COIN_KEY = 'abyss_coins_v1';
  var ARMORY_KEY = 'abyss_armory_v1';

  /* ================= 数据表 ================= */

  // 枪械元信息（数值取自 Weapons.DEFS 的基础值，此处只放价格/定位/说明）
  var WEAPON_META = [
    { id: 'rifle', role: '初始全能', price: 0, desc: '制式突击步枪，射速与精度均衡，适合中距离推进。' },
    { id: 'shotgun', role: '近距爆发', price: 900, desc: '泵动霰弹，九发弹丸覆盖扇面，贴脸一发定胜负。' },
    { id: 'sniper', role: '远程单发', price: 1600, desc: '反器材口径，开镜后几乎无散布，远距离一枪致命。' },
    { id: 'rail', role: '穿透射击', price: 2600, desc: '电磁加速弹芯，可贯穿四名目标，打出能量弹道。' },
    { id: 'vk7', role: '贴脸压制', price: 1200, desc: '900 发/分的高射速冲锋枪，腰射依旧可控。' },
    { id: 'dm40', role: '中距点射', price: 1900, desc: '半自动精确射手步枪，开镜精度接近狙击。' },
    { id: 'pk3', role: '火力压制', price: 2300, desc: '七十五发弹箱，持续压制走廊与通道。' },
    { id: 'sr9', role: '静音突入', price: 1500, desc: '一体式消音冲锋枪，枪声极低，适合在楼内逐个点名。' },
    { id: 'm14', role: '单发重击', price: 2100, desc: '木质枪托的战斗步枪，半自动单发伤害高，远距离依然稳定。' },
    { id: 'p9', role: '副武器', price: 0, secondary: true, desc: '制式半自动手枪，主武器空弹时的最后手段。' },
    { id: 'ak74', role: '制式突击步枪', price: 2400, desc: '木质护木的经典突击步枪，中距离伤害与射速都很均衡。' },
    { id: 'm416', role: '模块化步枪', price: 2300, desc: '四面导轨护木的模块化步枪，760 发/分射速，后坐稳定、泛用性最强。' },
    { id: 'scar', role: '重弹战斗', price: 2500, desc: '发射重型弹药的高大方盒战斗步枪，单发伤害 24，远距离衰减极小。' },
    { id: 'g36', role: '轻量突击', price: 2100, desc: '轻量聚合物机匣与骨架折叠托，700 发/分射速，操控灵活。' },
    { id: 'ak12', role: '现代突击', price: 2400, desc: '现代化黑色聚合物护木与导轨防尘盖，21 点单发伤害配大号制退器。' },
    { id: 'ak47', role: '传奇突击', price: 5000, desc: '红木护木与枪托的传奇 AK-47：38 点单发伤害、660 发/分射速、高衰减抗性，现役最强，随枪附赠 4 件专属配件与 3 款枪械涂装。' },
    { id: 'ump45', role: '.45 冲锋枪', price: 1300, desc: '大口径冲锋枪，射速不快但单发沉，后坐平顺。' },
    { id: 'ks7', role: '泵动霰弹', price: 1700, desc: '七发管式弹仓，每发十颗弹丸，近身一发定胜负。' },
    { id: 'bullpup', role: '无托突击', price: 2200, desc: '弹匣后置的无托步枪，机匣短、重心靠后，中距离点射与压制都很顺手。' },
    { id: 'vector', role: '高速冲锋', price: 1400, desc: '千发级射速的战术冲锋枪，前伸弹匣压低枪口上跳，贴脸压制极强。' },
    { id: 'm249', role: '弹袋压制', price: 2700, desc: '百发弹袋供弹的班用机枪，带提把与收拢两脚架，持续火力覆盖走廊。' },
    { id: 'aa12', role: '全自动霰弹', price: 2000, desc: '二十发弹鼓的全自动霰弹枪，每发八颗弹丸，近距倾泻弹幕。' },
    { id: 'qs9', role: '微声副武器', price: 900, secondary: true, desc: '带消音器的副武器，枪声极低，十五发弹匣够你脱身。' },
    { id: 'r357', role: '重型左轮', price: 800, secondary: true, desc: '六发 .357 左轮，单发威力极高，转轮与击锤清晰可见，换弹较慢。' }
  ];

  // 8 套人物皮肤（纯外观，不改任何数值）
  var SKINS = [
    {
      id: 'abyss', name: '深潜者', price: 0,
      desc: '深海作业装甲：三层复合胸甲，青绿呼吸灯，波纹密封袖口与腕载潜水电脑。',
      armor: 0x1b2733, armor2: 0x273441, fabric: 0x141c25, fabric2: 0x0d141b,
      dark: 0x070b10, steel: 0x2f3b46, strap: 0x1d2a33,
      camoA: 0x21313b, camoB: 0x16222b, camoC: 0x2b3e4c,
      glow: 0x5ff0d8, glowSoft: 0x2fb9a6, visor: 0x6ff5e0
    },
    {
      id: 'polar', name: '白障', price: 600,
      desc: '极地雪地伪装：白色陶瓷甲片配冰蓝导光条，双层毛领袖口与前臂保温钢管。',
      armor: 0xcfdbe0, armor2: 0xaebcc4, fabric: 0x9aa9b0, fabric2: 0x7d8c94,
      dark: 0x26303a, steel: 0x7d8c93, strap: 0x53626c,
      camoA: 0xe6eef1, camoB: 0x8fa0a8, camoC: 0xbac8d0,
      glow: 0x9ff4ff, glowSoft: 0x4ec4d8, visor: 0xb8f8ff, white: 0xf2f8fb
    },
    {
      id: 'dune', name: '沙岬', price: 900,
      desc: '荒漠作战缠布：沙色护甲绕着斜向缠布带，皮扣束腕与琥珀色目镜徽记。',
      armor: 0x9a8257, armor2: 0x7c6845, fabric: 0x6a5b3e, fabric2: 0x4f442d,
      dark: 0x241f17, steel: 0x776b56, strap: 0x4a3524,
      camoA: 0xb39a6c, camoB: 0x59492f, camoC: 0x8b7a58,
      glow: 0xffb066, glowSoft: 0xc98544, visor: 0xffc98f
    },
    {
      id: 'neon', name: '夜行', price: 1200,
      desc: '霓虹夜袭装甲：黑紫底甲满布紫红星轨导光条，腕部整圈光带与夜视小屏。',
      armor: 0x2a2144, armor2: 0x3a2d5e, fabric: 0x191329, fabric2: 0x110c1e,
      dark: 0x0a0712, steel: 0x413469, strap: 0x241c3a,
      camoA: 0x3a2c60, camoB: 0x1c1533, camoC: 0x53408a,
      glow: 0xd07bff, glowSoft: 0x7a4dc4, visor: 0xe6b4ff
    },
    {
      id: 'obsidian', name: '曜石', price: 1600,
      desc: '黑曜石陶瓷甲：三段叠压陶瓷背甲逐段描金，菱形金徽与金线勾边，队内最高规格。',
      armor: 0x15171c, armor2: 0x21242c, fabric: 0x0e1014, fabric2: 0x090b0e,
      dark: 0x050608, steel: 0x463e33, strap: 0x2a241c,
      camoA: 0x23262e, camoB: 0x101216, camoC: 0x4a3d28,
      glow: 0xe8c07a, glowSoft: 0xb08f52, visor: 0xffe2ae
    },
    {
      id: 'crimson', name: '赤线', price: 2000,
      desc: '赤红警戒涂装：手背三道警示带、前臂人字警戒纹与腕环，目镜线缆均转猩红。',
      armor: 0x3d1b1c, armor2: 0x532527, fabric: 0x281314, fabric2: 0x1a0c0d,
      dark: 0x0f0606, steel: 0x523430, strap: 0x2c1512,
      camoA: 0x4c2325, camoB: 0x1c0e10, camoC: 0x6b3030,
      glow: 0xff4a3a, glowSoft: 0xc02a24, visor: 0xff7a58
    },
    {
      id: 'ratnik', name: '重甲步兵', price: 2600,
      desc: '俄式重型防弹插板与全罩头盔：前臂三块叠压插板、指环节段重甲，红色识别带贯穿胸背与肩甲。',
      armor: 0x3a4830, armor2: 0x2c3826, fabric: 0x2b3523, fabric2: 0x1f2719,
      dark: 0x10140d, steel: 0x545442, strap: 0x3a3222,
      camoA: 0x4b5a3c, camoB: 0x2a3320, camoC: 0x5f6b45,
      glow: 0xff3a2a, glowSoft: 0xa8281c, visor: 0xffb03a, white: 0xd9d6c4
    },
    {
      id: 'jager', name: '联邦特勤', price: 2900,
      desc: '德式斑点迷彩与高切头盔：棕绿黑三色斑块覆盖前臂与手背，战术腕表透出夜视荧光绿。',
      armor: 0x4c4f35, armor2: 0x3a3d28, fabric: 0x333726, fabric2: 0x23261a,
      dark: 0x14170f, steel: 0x5c6154, strap: 0x2d3020,
      camoA: 0x6f4a2f, camoB: 0x1c2014, camoC: 0x8a8a5e,
      glow: 0x9dff5e, glowSoft: 0x4f9e2e, visor: 0xb6ff7a
    }
  ];

  var SLOTS = [
    { key: 'scope', name: '瞄准镜' },
    { key: 'aux', name: '辅助' },
    { key: 'muzzle', name: '枪口' }
  ];

  var MODS = {
    scope: [
      { id: 'reddot', name: '红点镜', price: 350, adsMul: 0.85, zoom: 7.3,
        desc: '开镜散布 ×0.85 · 镜内倍率 10×' },
      { id: 'holo', name: '全息瞄准镜', price: 550, adsMul: 0.78, zoom: 14.6, adsSpeed: 1.05,
        desc: '开镜散布 ×0.78 · 镜内倍率 20× · 开镜移速 +5%' },
      { id: 'x2', name: '2× 战术镜', price: 500, adsMul: 0.60, zoom: 2,
        desc: '开镜散布 ×0.60 · 开镜倍率 2×' },
      { id: 'x4', name: '4× 精确镜', price: 700, adsMul: 0.35, zoom: 4, adsSpeed: 0.9,
        desc: '开镜散布 ×0.35 · 开镜倍率 4× · 开镜移速 −10%' },
      { id: 'x6', name: '6× 高倍镜', price: 1000, adsMul: 0.26, zoom: 6, adsSpeed: 0.82,
        desc: '开镜散布 ×0.26 · 开镜倍率 6× · 开镜移速 −18%' },
      { id: 'pu4', name: 'PU 4× 狙击镜', price: 700, only: 'ak47', adsMul: 0.35, zoom: 4, adsSpeed: 0.9,
        desc: 'AK 专属 · 开镜散布 ×0.35 · 4× 分划 · 开镜移速 −10%' }
    ],
    aux: [
      { id: 'laser', name: '激光射线', price: 450, hipMul: 0.75, laser: true,
        desc: '无伤害 · 腰射散布 ×0.75 · 显示红色激光束与落点' },
      { id: 'grip', name: '垂直握把', price: 400, hipMul: 0.82, adsSpeed: 1.08,
        desc: '腰射散布 ×0.82 · 开镜移速 +8%' },
      { id: 'bipod', name: '两脚架', price: 650, hipMul: 0.72, adsMul: 0.80, adsSpeed: 0.88,
        desc: '腰射散布 ×0.72 · 开镜散布 ×0.80 · 开镜移速 −12%' },
      { id: 'gp25', name: 'GP-25 下挂榴弹筒', price: 650, only: 'ak47', hipMul: 0.85, adsSpeed: 0.9, recoilMul: 0.9,
        desc: 'AK 专属 · 腰射散布 ×0.85 · 后坐力 ×0.9 · 开镜移速 −10%' }
    ],
    muzzle: [
      { id: 'suppressor', name: '消音器', price: 600, dmgMul: 0.95, noise: 0.45, hear: 0.6,
        desc: '开火音量 ×0.45 · 敌人听觉半径 ×0.6 · 伤害 ×0.95' },
      { id: 'comp', name: '战术补偿器', price: 500, adsMul: 0.85, recoilMul: 0.74, noise: 1.1, hear: 1.1,
        desc: '开镜散布 ×0.85 · 后坐力 ×0.74 · 开火音量 ×1.1' },
      { id: 'brake', name: '重制退器', price: 650, adsMul: 0.92, recoilMul: 0.62, noise: 1.25, hear: 1.25,
        desc: '后坐力 ×0.62 · 开镜散布 ×0.92 · 开火音量 ×1.25' },
      { id: 'flashhider', name: '消焰器', price: 350, adsMul: 0.96, recoilMul: 0.92, noise: 0.85, hear: 0.9,
        desc: '开火音量 ×0.85 · 后坐力 ×0.92 · 开镜散布 ×0.96' },
      { id: 'ak_slant', name: 'AK 斜切制退器', price: 400, only: 'ak47', adsMul: 0.9, recoilMul: 0.85, noise: 1.15, hear: 1.15,
        desc: 'AK 专属 · 后坐力 ×0.85 · 开镜散布 ×0.9 · 音量 ×1.15' },
      { id: 'ak_pbs', name: 'PBS-1 消音器', price: 750, only: 'ak47', dmgMul: 0.96, noise: 0.42, hear: 0.55, recoilMul: 0.95,
        desc: 'AK 专属 · 音量 ×0.42 · 听觉 ×0.55 · 后坐力 ×0.95 · 伤害 ×0.96' }
    ]
  };

  // 枪械涂装（AK-47 专属三款皮肤；colors 为材质键 → 目标色，null 表示原厂红木配色）
  var GUN_SKINS = {
    ak47: [
      { id: 'classic', name: '经典红木', desc: '原厂红木护木与枪托 · 发蓝钢件 · 赤色指示灯', colors: null },
      { id: 'gold', name: '鎏金典藏', desc: '鎏金机匣与枪管 · 深色胡桃木 · 金色灯条',
        colors: { armor: 0x6a5426, steel: 0xd8b254, dark: 0x2a2214, camoA: 0x5a2e18, camoB: 0x3a1c0e, fabric: 0x3a2a16, glow: 0xffe08a, glowSoft: 0xffd166 } },
      { id: 'neon', name: '赛博霓虹', desc: '黯紫机匣 · 紫檀木纹 · 霓虹粉与青色灯条',
        colors: { armor: 0x231a33, steel: 0x4a3a6a, dark: 0x120e1c, camoA: 0x3d2054, camoB: 0x25123a, fabric: 0x1c1430, glow: 0xff3ad0, glowSoft: 0x5ff0ff } }
    ]
  };

  // 每章通关基础金币（第 1～18 章）与开放战场
  var BASE_COINS = [200, 240, 280, 320, 360, 420, 460, 500, 560, 600, 640, 700, 760, 820, 880, 940, 1000, 1060];
  var BATTLE_BASE = 200;
  // 每章目标用时（秒），低于目标额外 +30
  var TARGET_TIME = [600, 480, 540, 540, 540, 600, 660, 480, 480, 540, 540, 600, 600, 600, 600, 660, 600, 660];
  var BATTLE_TARGET = 300;

  /* ================= 存档 ================= */
  var state = null;
  var hooks = { onSkin: null, onWeapon: null };

  function defaults() {
    return {
      coins: 0,
      weapons: ['rifle', 'p9'],
      skins: ['abyss'],
      equip: { weapon: 'rifle', secondary: 'p9', skin: 'abyss' },
      mods: {},
      gunSkins: {}
    };
  }

  function findMeta(id) {
    for (var i = 0; i < WEAPON_META.length; i++) if (WEAPON_META[i].id === id) return WEAPON_META[i];
    return null;
  }
  function findSkin(id) {
    for (var i = 0; i < SKINS.length; i++) if (SKINS[i].id === id) return SKINS[i];
    return SKINS[0];
  }
  function findMod(slot, id) {
    var arr = MODS[slot] || [];
    for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i];
    return null;
  }
  function wName(id) {
    if (window.Weapons) {
      var all = Weapons.all();
      for (var i = 0; i < all.length; i++) if (all[i].id === id) return all[i].name;
    }
    var m = findMeta(id);
    return m ? m.id : id;
  }

  function load() {
    state = defaults();
    try {
      var c = parseInt(localStorage.getItem(COIN_KEY) || '0', 10);
      if (isFinite(c) && c > 0) state.coins = c;
    } catch (e) { /* 读取失败按 0 处理 */ }
    try {
      var raw = localStorage.getItem(ARMORY_KEY);
      if (raw) {
        var o = JSON.parse(raw);
        if (o && typeof o === 'object') {
          if (o.weapons && o.weapons.length) {
            for (var i = 0; i < o.weapons.length; i++) {
              if (findMeta(o.weapons[i]) && state.weapons.indexOf(o.weapons[i]) < 0) state.weapons.push(o.weapons[i]);
            }
          }
          if (o.skins && o.skins.length) {
            for (var j = 0; j < o.skins.length; j++) {
              if (findSkin(o.skins[j]) && state.skins.indexOf(o.skins[j]) < 0) state.skins.push(o.skins[j]);
            }
          }
          if (o.equip) {
            if (findMeta(o.equip.weapon)) state.equip.weapon = o.equip.weapon;
            if (findMeta(o.equip.secondary)) state.equip.secondary = o.equip.secondary;
            if (findSkin(o.equip.skin)) state.equip.skin = o.equip.skin;
          }
          if (o.mods && typeof o.mods === 'object') state.mods = o.mods;
          if (o.gunSkins && typeof o.gunSkins === 'object') state.gunSkins = o.gunSkins;
        }
      }
    } catch (e) { /* 损坏存档按初始处理 */ }

    if (state.weapons.indexOf('rifle') < 0) state.weapons.unshift('rifle');
    if (state.weapons.indexOf('p9') < 0) state.weapons.push('p9');
    if (state.skins.indexOf('abyss') < 0) state.skins.unshift('abyss');
    if (state.weapons.indexOf(state.equip.weapon) < 0) state.equip.weapon = 'rifle';
    if (state.weapons.indexOf(state.equip.secondary) < 0) state.equip.secondary = 'p9';
    if (state.skins.indexOf(state.equip.skin) < 0) state.equip.skin = 'abyss';
  }

  function save() {
    try { localStorage.setItem(COIN_KEY, String(state.coins)); } catch (e) {}
    try {
      localStorage.setItem(ARMORY_KEY, JSON.stringify({
        weapons: state.weapons, skins: state.skins,
        equip: state.equip, mods: state.mods, gunSkins: state.gunSkins
      }));
    } catch (e) {}
  }

  /* ================= 查询 ================= */
  function coins() { return state.coins; }
  function ownsWeapon(id) { return state.weapons.indexOf(id) >= 0; }
  function ownsSkin(id) { return state.skins.indexOf(id) >= 0; }
  // 枪械涂装：当前选用 / 目标配色映射
  function gunSkin(id) {
    var list = GUN_SKINS[id] || [];
    if (!list.length) return null;
    var cur = state.gunSkins && state.gunSkins[id];
    for (var i = 0; i < list.length; i++) if (list[i].id === cur) return cur;
    return list[0].id;
  }
  function gunSkinColors(id) {
    var list = GUN_SKINS[id] || [];
    var cur = gunSkin(id);
    for (var i = 0; i < list.length; i++) if (list[i].id === cur) return list[i].colors;
    return null;
  }
  function setGunSkin(id, sid) {
    var list = GUN_SKINS[id] || [];
    var ok = false;
    for (var i = 0; i < list.length; i++) if (list[i].id === sid) ok = true;
    if (!ok) return { ok: false, msg: '未知枪械涂装' };
    if (!state.gunSkins) state.gunSkins = {};
    state.gunSkins[id] = sid;
    notify();
    if (window.Weapons && Weapons.refreshModels) Weapons.refreshModels();
    renderMods();
    setCoins();
    return { ok: true, msg: '已换装涂装「' + sid + '」' };
  }
  function equippedWeapon() { return state.equip.weapon; }
  function equippedSecondary() { return state.equip.secondary; }
  function equippedSkin() { return state.equip.skin; }
  // 已持有的主武器列表（不含副武器）
  function ownedWeaponIds() {
    var out = [];
    for (var i = 0; i < state.weapons.length; i++) {
      var m = findMeta(state.weapons[i]);
      if (m && m.secondary) continue;
      out.push(state.weapons[i]);
    }
    return out;
  }
  function skinPalette(id) {
    var s = findSkin(id || state.equip.skin);
    return {
      armor: s.armor, armor2: s.armor2, fabric: s.fabric, fabric2: s.fabric2,
      dark: s.dark, steel: s.steel, strap: s.strap,
      camoA: s.camoA, camoB: s.camoB, camoC: s.camoC, white: s.white,
      glow: s.glow, glowSoft: s.glowSoft, visor: s.visor,
      name: s.name, id: s.id
    };
  }

  function modState(wid) {
    if (!state.mods[wid]) {
      state.mods[wid] = {
        equip: { scope: null, aux: null, muzzle: null },
        owned: { scope: [], aux: [], muzzle: [] }
      };
    }
    var m = state.mods[wid];
    if (!m.equip) m.equip = { scope: null, aux: null, muzzle: null };
    if (!m.owned) m.owned = { scope: [], aux: [], muzzle: [] };
    SLOTS.forEach(function (s) {
      if (!m.owned[s.key]) m.owned[s.key] = [];
      if (m.equip[s.key] === undefined) m.equip[s.key] = null;
    });
    return m;
  }

  function ownsMod(wid, slot, id) {
    var m = modState(wid);
    return m.owned[slot].indexOf(id) >= 0;
  }

  // 当前枪械改装后的数值系数
  function modEffects(wid) {
    var eff = {
      dmgMul: 1, hipMul: 1, adsMul: 1, zoom: 1, noise: 1, hear: 1, adsSpeed: 1, recoilMul: 1, laser: false,
      mods: { scope: null, aux: null, muzzle: null }
    };
    if (!state || !state.mods[wid]) return eff;
    var m = state.mods[wid];
    if (!m.equip) return eff;
    SLOTS.forEach(function (s) {
      var id = m.equip[s.key];
      if (!id) return;
      var d = findMod(s.key, id);
      if (!d) return;
      if (d.dmgMul) eff.dmgMul *= d.dmgMul;
      if (d.hipMul) eff.hipMul *= d.hipMul;
      if (d.adsMul) eff.adsMul *= d.adsMul;
      if (d.zoom) eff.zoom *= d.zoom;
      if (d.noise) eff.noise *= d.noise;
      if (d.hear) eff.hear *= d.hear;
      if (d.adsSpeed) eff.adsSpeed *= d.adsSpeed;
      if (d.recoilMul) eff.recoilMul *= d.recoilMul;
      if (d.laser) eff.laser = true;
      eff.mods[s.key] = id;
    });
    return eff;
  }

  function loadout() {
    var eff = modEffects(state.equip.weapon);
    var sec = modEffects(state.equip.secondary);
    return {
      weaponId: state.equip.weapon, mods: eff.mods,
      secondaryId: state.equip.secondary, secondaryMods: sec.mods
    };
  }

  /* ================= 购买 / 装备 ================= */
  function notify() {
    save();
    refreshAll();
    if (hooks.onSkin) hooks.onSkin(state.equip.skin);
    if (hooks.onWeapon) hooks.onWeapon(state.equip.weapon);
    if (window.Weapons) Weapons.applyAllMods();
  }

  function buyWeapon(id) {
    var meta = findMeta(id);
    if (!meta) return { ok: false, msg: '未知枪械' };
    if (ownsWeapon(id)) return { ok: false, msg: '已持有该枪械' };
    if (state.coins < meta.price) return { ok: false, msg: '金币不足 · 还差 ' + (meta.price - state.coins) + ' CR' };
    state.coins -= meta.price;
    state.weapons.push(id);
    // AK-47 随枪附赠 4 件专属配件（PU 4× 狙击镜 / GP-25 榴弹筒 / AK 斜切制退器 / PBS-1 消音器）
    if (id === 'ak47') {
      var akMods = modState(id);
      SLOTS.forEach(function (s) {
        (MODS[s.key] || []).forEach(function (m) {
          if (m.only === id && akMods.owned[s.key].indexOf(m.id) < 0) akMods.owned[s.key].push(m.id);
        });
      });
    }
    notify();
    return { ok: true, msg: '已购入 ' + wName(id) };
  }

  function equipWeapon(id) {
    if (!ownsWeapon(id)) return { ok: false, msg: '尚未持有该枪械' };
    var meta = findMeta(id);
    if (meta && meta.secondary) state.equip.secondary = id;
    else state.equip.weapon = id;
    notify();
    if (window.Weapons) Weapons.setLoadout(loadout());
    return { ok: true, msg: '已装备 ' + wName(id) };
  }

  function buySkin(id) {
    var s = findSkin(id);
    if (!s) return { ok: false, msg: '未知皮肤' };
    if (ownsSkin(id)) return { ok: false, msg: '已持有该皮肤' };
    if (state.coins < s.price) return { ok: false, msg: '金币不足 · 还差 ' + (s.price - state.coins) + ' CR' };
    state.coins -= s.price;
    state.skins.push(id);
    notify();
    return { ok: true, msg: '已解锁皮肤「' + s.name + '」' };
  }

  function equipSkin(id) {
    if (!ownsSkin(id)) return { ok: false, msg: '尚未解锁该皮肤' };
    state.equip.skin = id;
    notify();
    return { ok: true, msg: '已换装「' + findSkin(id).name + '」' };
  }

  function buyMod(wid, slot, id) {
    var d = findMod(slot, id);
    if (!d) return { ok: false, msg: '未知改装件' };
    if (!ownsWeapon(wid)) return { ok: false, msg: '请先购买该枪械' };
    var m = modState(wid);
    if (m.owned[slot].indexOf(id) >= 0) return { ok: false, msg: '已持有该改装件' };
    if (state.coins < d.price) return { ok: false, msg: '金币不足 · 还差 ' + (d.price - state.coins) + ' CR' };
    state.coins -= d.price;
    m.owned[slot].push(id);
    m.equip[slot] = id;
    notify();
    if (window.Weapons) Weapons.setLoadout(loadout());
    return { ok: true, msg: '已装配 ' + d.name };
  }

  function equipMod(wid, slot, id) {
    if (!ownsWeapon(wid)) return { ok: false, msg: '请先购买该枪械' };
    var m = modState(wid);
    if (id && m.owned[slot].indexOf(id) < 0) return { ok: false, msg: '尚未购买该改装件' };
    m.equip[slot] = id || null;
    notify();
    if (window.Weapons) Weapons.setLoadout(loadout());
    return { ok: true, msg: id ? '已装配 ' + findMod(slot, id).name : '已卸下改装件' };
  }

  /* ================= 结算 ================= */
  function fmtTime(sec) {
    var m = Math.floor(sec / 60), s = Math.floor(sec % 60);
    return m + ':' + (s < 10 ? '0' : '') + s;
  }

  function settle(p) {
    p = p || {};
    var lines = [], total = 0;
    if (p.win) {
      var base = p.mode === 'battle' ? BATTLE_BASE : (BASE_COINS[p.chapter] || 200);
      lines.push({ k: '通关奖励', v: base });
      total += base;
      if (p.kills > 0) { lines.push({ k: '击杀 ' + p.kills + ' × 6', v: p.kills * 6 }); total += p.kills * 6; }
      if (p.heads > 0) { lines.push({ k: '爆头 ' + p.heads + ' × 8', v: p.heads * 8 }); total += p.heads * 8; }
      var acc = p.shots > 0 ? p.hits / p.shots : 0;
      if (acc >= 0.8) { lines.push({ k: '命中率 ' + Math.round(acc * 100) + '% · 优异', v: 80 }); total += 80; }
      else if (acc >= 0.6) { lines.push({ k: '命中率 ' + Math.round(acc * 100) + '% · 达标', v: 40 }); total += 40; }
      var target = p.mode === 'battle' ? BATTLE_TARGET : (TARGET_TIME[p.chapter] || 480);
      if (p.time > 0 && p.time <= target) { lines.push({ k: '快速完成（目标 ' + fmtTime(target) + '）', v: 30 }); total += 30; }
      if (!p.deaths) { lines.push({ k: '零阵亡通关', v: 50 }); total += 50; }
    } else {
      lines.push({ k: '任务失败 · 无金币奖励', v: 0 });
    }
    state.coins += total;
    save();
    refreshAll();
    return { win: !!p.win, lines: lines, total: total, balance: state.coins };
  }

  /* ================= 人物模型（复用给第三人称与首页） ================= */
  function buildBodyModel(p) {
    // 骨骼系统：创建命名骨架，模型网格挂到对应骨骼上（枢轴与旧关节坐标一致）
    var rig = PlayerRig.createSkeleton();
    var g = rig.root;
    var bones = rig.bones;

    var armor = new THREE.MeshStandardMaterial({ color: p.armor, roughness: 0.58, metalness: 0.42, flatShading: true });
    var fabric = new THREE.MeshStandardMaterial({ color: p.fabric, roughness: 0.94, metalness: 0.05, flatShading: true });
    var dark = new THREE.MeshStandardMaterial({ color: p.dark, roughness: 0.78, metalness: 0.3, flatShading: true });
    var steel = new THREE.MeshStandardMaterial({ color: p.steel, roughness: 0.42, metalness: 0.78, flatShading: true });
    var glow = new THREE.MeshBasicMaterial({ color: p.glow });
    var glowSoft = new THREE.MeshBasicMaterial({ color: p.glowSoft });
    var visor = new THREE.MeshBasicMaterial({ color: p.visor });

    function B(w, h, d, mat, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      if (parent) parent.add(m);
      return m;
    }
    function C(rt, rb, h, mat, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, 8), mat);
      m.position.set(x, y, z);
      m.castShadow = true;
      if (parent) parent.add(m);
      return m;
    }
    // 骨盆挂点：几何仍按原世界坐标书写，换算到 pelvis 骨骼局部坐标
    function P(w, h, d, mat, x, y, z) {
      return B(w, h, d, mat, x, y - rig.rest.pelvisY, z, bones.pelvis);
    }

    /* 骨盆 / 腰带（pelvis 骨骼） */
    P(0.36, 0.16, 0.26, fabric, 0, 1.03, 0);
    P(0.38, 0.1, 0.28, dark, 0, 0.95, 0);
    [-0.14, -0.05, 0.05, 0.14].forEach(function (x) {
      P(0.07, 0.1, 0.08, dark, x, 0.94, -0.16);
    });
    P(0.12, 0.18, 0.14, dark, 0.19, 0.9, 0.02);

    /* 躯干（chest 骨骼，世界高度 1.12 与旧 torso 一致） */
    var torso = bones.chest;

    B(0.46, 0.5, 0.28, fabric, 0, 0.25, 0, torso);
    B(0.5, 0.4, 0.34, armor, 0, 0.26, 0, torso);
    B(0.2, 0.14, 0.06, steel, 0, 0.36, -0.19, torso);
    B(0.1, 0.03, 0.03, glow, 0, 0.4, -0.23, torso);

    [-0.12, 0, 0.12].forEach(function (x) {
      B(0.09, 0.13, 0.07, dark, x, 0.14, -0.19, torso);
      B(0.07, 0.02, 0.02, steel, x, 0.19, -0.225, torso);
    });
    [-1, 1].forEach(function (sd) {
      B(0.075, 0.22, 0.05, dark, sd * 0.16, 0.36, -0.16, torso);
      B(0.09, 0.06, 0.06, steel, sd * 0.16, 0.24, -0.17, torso);
      B(0.06, 0.3, 0.04, dark, sd * 0.22, 0.26, 0.14, torso);
    });
    C(0.105, 0.115, 0.09, armor, 0, 0.52, 0, torso);

    /* 背包 / 电源（chest 下的 backpack 骨骼） */
    var pack = bones.backpack;
    B(0.36, 0.44, 0.2, armor, 0, 0, 0, pack);
    B(0.3, 0.1, 0.04, dark, 0, 0.1, 0.11, pack);
    B(0.12, 0.14, 0.05, glowSoft, 0, -0.06, 0.11, pack);
    B(0.06, 0.2, 0.06, steel, -0.16, 0.02, 0.02, pack);
    B(0.06, 0.2, 0.06, steel, 0.16, 0.02, 0.02, pack);
    var ant = C(0.011, 0.011, 0.44, dark, 0.15, 0.34, 0.06, pack);
    ant.rotation.z = 0.14;

    /* 肩甲 */
    [-1, 1].forEach(function (sd) {
      var pad = B(0.18, 0.12, 0.2, armor, sd * 0.31, 0.44, 0, torso);
      pad.rotation.z = sd * 0.12;
      B(0.19, 0.03, 0.05, glow, sd * 0.31, 0.5, -0.05, torso);
    });

    /* 头部（chest → neck → head 骨骼，枢轴与旧 headG 一致） */
    var headG = bones.head;

    B(0.2, 0.22, 0.22, dark, 0, 0.06, 0, headG);
    B(0.2, 0.06, 0.05, visor, 0, 0.075, -0.115, headG);
    B(0.26, 0.15, 0.28, armor, 0, 0.19, 0.005, headG);
    B(0.27, 0.05, 0.14, armor, 0, 0.13, 0.1, headG);
    B(0.17, 0.05, 0.07, armor, 0, 0.12, -0.135, headG);
    B(0.03, 0.04, 0.22, steel, -0.135, 0.21, 0, headG);
    B(0.03, 0.04, 0.22, steel, 0.135, 0.21, 0, headG);
    B(0.06, 0.055, 0.09, dark, 0, 0.24, -0.09, headG);
    var nv1 = C(0.03, 0.03, 0.11, dark, -0.045, 0.235, -0.19, headG); nv1.rotation.x = Math.PI / 2;
    var nv2 = C(0.03, 0.03, 0.11, dark, 0.045, 0.235, -0.19, headG); nv2.rotation.x = Math.PI / 2;
    B(0.05, 0.09, 0.09, dark, -0.135, 0.08, 0.01, headG);
    B(0.05, 0.09, 0.09, dark, 0.135, 0.08, 0.01, headG);
    C(0.008, 0.008, 0.26, dark, -0.15, 0.2, 0.06, headG);

    /* 手臂 */
    function buildArm(sd) {
      var root = sd < 0 ? bones.upperArmL : bones.upperArmR;
      var fore = sd < 0 ? bones.forearmL : bones.forearmR;
      B(0.13, 0.28, 0.14, fabric, 0, -0.14, 0, root);
      B(0.15, 0.1, 0.16, armor, 0, -0.02, 0, root);
      B(0.115, 0.26, 0.12, fabric, 0, -0.13, 0, fore);
      B(0.13, 0.16, 0.13, armor, 0, -0.16, 0, fore);
      B(0.12, 0.1, 0.13, dark, 0, -0.28, 0, fore);
      return { root: root, fore: fore };
    }
    var armL = buildArm(-1);
    var armR = buildArm(1);

    /* 枪械挂点（weaponSocket → weaponMount，模型在 attachBodyGun 中挂入） */
    var gun = bones.weaponSocket;
    var gunMount = bones.weaponMount;

    /* 腿 */
    function buildLeg(sd) {
      var root = sd < 0 ? bones.thighL : bones.thighR;
      var shin = sd < 0 ? bones.shinL : bones.shinR;
      B(0.17, 0.38, 0.19, fabric, 0, -0.2, 0, root);
      B(0.16, 0.16, 0.1, armor, sd * 0.09, -0.24, -0.06, root);
      B(0.18, 0.09, 0.2, armor, 0, -0.39, -0.01, root);
      B(0.15, 0.34, 0.17, fabric, 0, -0.17, 0, shin);
      B(0.16, 0.12, 0.18, armor, 0, -0.2, -0.02, shin);
      B(0.17, 0.11, 0.3, dark, 0, -0.37, -0.05, shin);
      B(0.18, 0.03, 0.32, steel, 0, -0.43, -0.05, shin);
      return { root: root, shin: shin };
    }
    var legL = buildLeg(-1);
    var legR = buildLeg(1);

    /* ---------------- 细节层：挂件 / 护膝 / 臂章 / 线缆 ---------------- */
    // 腰带附件
    P(0.1, 0.1, 0.06, dark, 0.13, 0.9, -0.14);
    P(0.1, 0.1, 0.06, dark, -0.13, 0.9, -0.14);
    P(0.06, 0.028, 0.02, glow, 0, 0.945, -0.145);
    P(0.16, 0.12, 0.07, dark, 0, 0.9, 0.165);
    // 胸前束带与标识
    B(0.34, 0.022, 0.03, dark, 0, 0.2, -0.186, torso);
    B(0.03, 0.3, 0.026, dark, 0, 0.06, -0.19, torso);
    B(0.022, 0.022, 0.02, glow, 0, 0.06, -0.206, torso);
    B(0.05, 0.02, 0.02, glowSoft, 0.16, 0.45, -0.12, torso);
    B(0.05, 0.02, 0.02, glowSoft, -0.16, 0.45, -0.12, torso);
    [-1, 1].forEach(function (sd) {
      B(0.06, 0.1, 0.09, dark, sd * 0.2, 0.06, -0.1, torso);   // 侧腰弹匣袋
    });
    // 背包线缆
    var cb1 = B(0.022, 0.3, 0.022, dark, -0.14, -0.16, 0.1, pack); cb1.rotation.x = -0.34;
    var cb2 = B(0.022, 0.26, 0.022, dark, 0.14, -0.14, 0.1, pack); cb2.rotation.x = -0.3;
    B(0.045, 0.045, 0.03, glowSoft, -0.14, -0.3, 0.17, pack);
    // 头盔细节
    B(0.1, 0.026, 0.02, steel, 0, 0.28, -0.02, headG);
    B(0.026, 0.026, 0.02, glow, 0.1, 0.14, -0.12, headG);
    B(0.02, 0.02, 0.016, glowSoft, -0.1, 0.14, -0.12, headG);
    // 手臂：臂章 / 臂袋 / 护腕
    [armL, armR].forEach(function (a, i) {
      var sd = i === 0 ? -1 : 1;
      B(0.06, 0.018, 0.02, glow, 0, -0.1, -0.073, a.root);
      B(0.03, 0.1, 0.03, dark, sd * 0.07, -0.2, -0.05, a.root);
      B(0.12, 0.038, 0.02, steel, 0, -0.2, -0.07, a.fore);
      B(0.09, 0.06, 0.02, dark, 0, -0.3, -0.07, a.fore);
    });
    // 腿：腿袋 / 护膝
    [legL, legR].forEach(function (l, i) {
      var sd = i === 0 ? -1 : 1;
      B(0.1, 0.13, 0.08, fabric, sd * 0.09, -0.26, -0.1, l.root);
      B(0.024, 0.014, 0.016, glow, sd * 0.09, -0.24, -0.115, l.root);
      var kg = B(0.15, 0.1, 0.09, dark, 0, -0.43, -0.06, l.root);
      kg.rotation.x = 0.1;
      B(0.1, 0.014, 0.016, glow, 0, -0.4, -0.1, l.root);
    });

    // 胸前对讲机（盒体 + 短天线 + 信号灯）— 贴在胸甲前表面（z=-0.17）外侧
    B(0.055, 0.1, 0.032, dark, -0.215, 0.31, -0.188, torso);
    B(0.04, 0.016, 0.03, steel, -0.215, 0.362, -0.19, torso);
    var radAnt = C(0.006, 0.006, 0.1, steel, -0.235, 0.41, -0.192, torso);
    radAnt.rotation.z = 0.12;
    B(0.014, 0.014, 0.014, glow, -0.2, 0.332, -0.209, torso);
    B(0.03, 0.02, 0.008, glowSoft, -0.215, 0.282, -0.207, torso);
    // 束带金属扣
    B(0.05, 0.03, 0.018, steel, 0, 0.2, -0.2, torso);
    B(0.036, 0.022, 0.02, steel, -0.135, 0.2, -0.2, torso);
    B(0.036, 0.022, 0.02, steel, 0.135, 0.2, -0.2, torso);
    // 手套：指节护片 + 腕口束带
    [armL, armR].forEach(function (a) {
      [-0.038, 0, 0.038].forEach(function (kx) {
        B(0.028, 0.036, 0.018, steel, kx, -0.312, -0.066, a.fore);
      });
      B(0.125, 0.024, 0.02, steel, 0, -0.245, -0.062, a.fore);
    });
    // 靴面扣带
    [legL, legR].forEach(function (l, i) {
      var sd = i === 0 ? -1 : 1;
      B(0.175, 0.026, 0.02, dark, 0, -0.345, -0.205, l.shin);
      B(0.175, 0.026, 0.02, dark, 0, -0.385, -0.205, l.shin);
      B(0.036, 0.03, 0.024, steel, sd * 0.06, -0.345, -0.208, l.shin);
      B(0.036, 0.03, 0.024, steel, sd * 0.06, -0.385, -0.208, l.shin);
    });

    /* ---------------- 皮肤专属细节（纯外观，按皮肤分支） ---------------- */
    var sid = p.id || 'abyss';
    function ring(r, tube, mat, x, y, z, parent) {
      var m = new THREE.Mesh(new THREE.TorusGeometry(r, tube, 6, 14), mat);
      m.position.set(x, y, z);
      m.rotation.x = Math.PI / 2;
      if (parent) parent.add(m);
      return m;
    }

    /* ---------------- 第五轮通用挂件：头盔灯 / 肩环 / 名牌 / 背包 / 腿袋 ---------------- */
    // 头盔左侧战术灯（灯体 + 发光灯罩）+ 两侧下颌带
    B(0.05, 0.052, 0.062, dark, -0.13, 0.185, -0.085, headG);
    B(0.034, 0.036, 0.014, glowSoft, -0.13, 0.185, -0.122, headG);
    B(0.012, 0.13, 0.014, dark, -0.103, 0.0, -0.065, headG);
    B(0.012, 0.13, 0.014, dark, 0.103, 0.0, -0.065, headG);
    // 肩甲织带 + 金属挂环
    [-1, 1].forEach(function (sd) {
      B(0.11, 0.016, 0.015, dark, sd * 0.25, 0.505, -0.055, torso);
      var sr = ring(0.019, 0.0048, steel, sd * 0.27, 0.44, -0.108, torso);
      sr.rotation.set(0, 0, 0);   // 挂环立起，贴着肩甲前缘
    });
    // 胸前铭牌 + 血型标识条
    B(0.06, 0.026, 0.01, steel, -0.12, 0.155, -0.194, torso);
    B(0.018, 0.012, 0.01, glowSoft, 0.122, 0.155, -0.194, torso);
    B(0.008, 0.012, 0.01, glowSoft, 0.146, 0.155, -0.194, torso);
    // 背包顶部提手 + 左右侧挂小袋
    B(0.15, 0.022, 0.026, dark, 0, 0.235, 0.045, pack);
    B(0.022, 0.05, 0.028, dark, -0.062, 0.215, 0.045, pack);
    B(0.022, 0.05, 0.028, dark, 0.062, 0.215, 0.045, pack);
    B(0.032, 0.13, 0.13, dark, -0.195, -0.07, 0.01, pack);
    B(0.032, 0.13, 0.13, dark, 0.195, -0.07, 0.01, pack);
    B(0.02, 0.02, 0.02, steel, -0.195, -0.005, 0.01, pack);
    B(0.02, 0.02, 0.02, steel, 0.195, -0.005, 0.01, pack);
    // 右腿枪套/弹匣袋 + 大腿束带
    B(0.085, 0.15, 0.07, dark, 0.108, -0.27, -0.03, legR.root);
    B(0.04, 0.028, 0.075, steel, 0.108, -0.19, -0.03, legR.root);
    B(0.19, 0.018, 0.2, dark, 0, -0.16, 0, legR.root);
    B(0.19, 0.018, 0.2, dark, 0, -0.34, 0, legR.root);

    if (sid === 'polar') {
      // 白障：双层厚毛领 + 加大雪镜 + 兜帽 + 肩部积雪布
      ring(0.118, 0.036, fabric, 0, 0.5, 0, torso);
      ring(0.128, 0.026, fabric, 0, 0.452, 0, torso);
      B(0.235, 0.1, 0.05, dark, 0, 0.07, -0.118, headG);          // 雪镜框
      B(0.2, 0.062, 0.02, visor, 0, 0.07, -0.15, headG);          // 雪镜片
      B(0.245, 0.026, 0.022, dark, 0, 0.12, 0.112, headG);        // 镜带扣
      B(0.29, 0.075, 0.3, fabric, 0, 0.278, 0.015, headG);        // 兜帽顶
      [-1, 1].forEach(function (sd) {
        B(0.2, 0.022, 0.21, fabric, sd * 0.31, 0.505, 0, torso);  // 肩部积雪
        B(0.185, 0.055, 0.022, fabric, sd * 0.31, 0.462, -0.104, torso); // 肩前垂布
        B(0.05, 0.018, 0.026, dark, sd * 0.3, 0.43, -0.108, torso);
      });
      B(0.3, 0.03, 0.024, fabric, 0, 0.036, -0.176, torso);       // 胸前束布
      // 呼吸管：面罩下颚接口 → 两段软管 → 管接头（贴着胸甲前沿走线）
      B(0.026, 0.026, 0.045, steel, 0.11, -0.005, -0.12, headG);
      var tubeA = B(0.024, 0.2, 0.024, dark, 0.155, 0.5, -0.178, torso); tubeA.rotation.z = 0.12;
      var tubeB = B(0.024, 0.18, 0.024, dark, 0.176, 0.28, -0.18, torso); tubeB.rotation.z = -0.08;
      B(0.034, 0.03, 0.034, steel, 0.166, 0.36, -0.18, torso);
      // 毛领边缘冰霜碎块
      var ice = new THREE.MeshStandardMaterial({ color: 0xe4f2f8, roughness: 0.88, metalness: 0.06, flatShading: true });
      for (var ic = 0; ic < 5; ic++) {
        var ia = -0.55 + ic * 0.275;
        B(0.036, 0.022, 0.03, ice, Math.sin(ia) * 0.135, 0.497, Math.cos(ia) * 0.135, torso);
      }
      // 背包背面雪橇绑带
      B(0.44, 0.024, 0.016, dark, 0, 0.14, 0.104, pack);
      B(0.44, 0.024, 0.016, dark, 0, -0.1, 0.104, pack);
    } else if (sid === 'dune') {
      // 沙岬：头巾垂布 + 护颈方巾 + 束带 + 肩部缠布
      B(0.022, 0.22, 0.2, fabric, 0.128, 0.0, 0.005, headG);      // 右侧垂布
      B(0.022, 0.18, 0.18, fabric, -0.128, 0.012, 0.005, headG);  // 左侧垂布
      B(0.26, 0.2, 0.022, fabric, 0, 0.03, 0.132, headG);         // 脑后垂布
      B(0.245, 0.032, 0.024, dark, 0, 0.248, 0.006, headG);       // 头巾束带
      B(0.3, 0.11, 0.3, fabric, 0, 0.45, 0.01, torso);            // 护颈方巾
      B(0.14, 0.018, 0.02, glowSoft, 0, 0.442, -0.146, torso);    // 方巾别针
      [-1, 1].forEach(function (sd) {
        B(0.2, 0.022, 0.21, fabric, sd * 0.31, 0.505, 0, torso);  // 肩部缠布
        B(0.185, 0.05, 0.022, fabric, sd * 0.31, 0.464, -0.104, torso);
      });
      // 腰间水壶（壶体 + 壶盖 + 挂钩带 + 标识）
      P(0.075, 0.12, 0.08, fabric, 0.2, 0.86, 0.09);
      P(0.05, 0.03, 0.05, steel, 0.2, 0.935, 0.09);
      P(0.09, 0.022, 0.03, dark, 0.2, 0.949, 0.09);
      P(0.02, 0.03, 0.02, glowSoft, 0.2, 0.87, 0.132);
      // 前额金属徽章 + 面罩下方垂纱下摆
      B(0.052, 0.052, 0.018, steel, 0, 0.2, -0.145, headG);
      B(0.024, 0.024, 0.012, glowSoft, 0, 0.2, -0.158, headG);
      B(0.225, 0.095, 0.02, fabric, 0, -0.028, -0.116, headG);
    } else if (sid === 'neon') {
      // 夜行：胸甲霓虹描边 + 背包光条 + 头盔侧光 + 腿部光带
      B(0.44, 0.012, 0.012, glow, 0, 0.452, -0.173, torso);
      B(0.012, 0.3, 0.012, glow, 0.238, 0.26, -0.174, torso);
      B(0.012, 0.3, 0.012, glow, -0.238, 0.26, -0.174, torso);
      B(0.012, 0.24, 0.012, glowSoft, 0.15, 0.02, 0.108, pack);
      B(0.012, 0.24, 0.012, glowSoft, -0.15, 0.02, 0.108, pack);
      [-1, 1].forEach(function (sd) {
        B(0.02, 0.09, 0.016, glow, sd * 0.15, 0.2, -0.04, headG); // 头盔侧霓虹
        B(0.2, 0.014, 0.21, glow, sd * 0.31, 0.505, 0, torso);    // 肩线
      });
      [legL, legR].forEach(function (l, i) {
        var sd = i === 0 ? -1 : 1;
        B(0.014, 0.2, 0.016, glow, sd * 0.094, -0.2, 0.02, l.root);
        B(0.014, 0.16, 0.016, glowSoft, sd * 0.086, -0.17, 0.01, l.shin);
      });
      // 目镜发光缝
      B(0.19, 0.012, 0.012, glow, 0, 0.075, -0.142, headG);
      B(0.1, 0.008, 0.01, glowSoft, 0, 0.032, -0.115, headG);
      // 小腿外侧光带延伸 + 背包背面双光条
      [legL, legR].forEach(function (l, i) {
        var sd = i === 0 ? -1 : 1;
        B(0.012, 0.18, 0.014, glow, sd * 0.079, -0.3, 0.03, l.shin);
      });
      B(0.016, 0.22, 0.012, glowSoft, -0.13, 0.02, 0.106, pack);
      B(0.016, 0.22, 0.012, glowSoft, 0.13, 0.02, 0.106, pack);
    } else if (sid === 'obsidian') {
      // 曜石：描金边线 + 全覆面罩 + 肩部金饰
      B(0.5, 0.012, 0.012, glow, 0, 0.452, -0.173, torso);        // 胸甲上沿
      B(0.012, 0.38, 0.012, glow, 0.246, 0.26, -0.172, torso);
      B(0.012, 0.38, 0.012, glow, -0.246, 0.26, -0.172, torso);
      P(0.36, 0.014, 0.014, glow, 0, 0.99, -0.141);            // 腰带金线
      B(0.19, 0.13, 0.035, dark, 0, 0.055, -0.13, headG);         // 全覆面罩
      B(0.2, 0.012, 0.012, glow, 0, 0.118, -0.15, headG);         // 面罩金边
      B(0.15, 0.016, 0.012, visor, 0, 0.072, -0.15, headG);       // 目镜细缝
      [-1, 1].forEach(function (sd) {
        B(0.17, 0.014, 0.014, glow, sd * 0.31, 0.468, -0.104, torso); // 肩甲金边
        B(0.034, 0.034, 0.034, glowSoft, sd * 0.31, 0.53, 0.055, torso); // 肩饰
        B(0.014, 0.1, 0.014, glowSoft, sd * 0.2, 0.1, -0.176, torso);    // 胸口侧金线
        // 肩部电路线（顶面三道 + 外侧回折，随肩甲倾角贴合）
        var cl1 = B(0.016, 0.01, 0.13, glowSoft, sd * 0.31, 0.5, -0.03, torso); cl1.rotation.z = sd * 0.12;
        var cl2 = B(0.1, 0.01, 0.016, glowSoft, sd * 0.31, 0.5, 0.03, torso); cl2.rotation.z = sd * 0.12;
        var cl3 = B(0.016, 0.01, 0.06, glowSoft, sd * 0.245, 0.5, 0.03, torso); cl3.rotation.z = sd * 0.12;
      });
      // 头盔前顶金冠线 + 面罩两侧金线
      B(0.25, 0.011, 0.014, glow, 0, 0.268, -0.01, headG);
      B(0.012, 0.09, 0.012, glow, -0.1, 0.06, -0.14, headG);
      B(0.012, 0.09, 0.012, glow, 0.1, 0.06, -0.14, headG);
    } else if (sid === 'crimson') {
      // 赤线：警戒斜条 + 胸前弹链 + 肩甲包边
      for (var cs = 0; cs < 3; cs++) {
        var stripe = B(0.04, 0.2, 0.012, glow, -0.14 + cs * 0.14, 0.24, -0.177, torso);
        stripe.rotation.z = 0.5;
      }
      for (var ls = 0; ls < 9; ls++) {
        var t2 = ls / 8;
        var lx = -0.185 + t2 * 0.37;
        var ly = 0.44 - t2 * 0.3;
        B(0.034, 0.028, 0.022, steel, lx, ly, -0.182, torso);     // 链节
        B(0.014, 0.012, 0.024, glowSoft, lx, ly + 0.018, -0.184, torso); // 弹头
      }
      B(0.19, 0.014, 0.018, glow, 0, 0.452, -0.174, torso);       // 胸甲上沿
      [-1, 1].forEach(function (sd) {
        B(0.2, 0.022, 0.21, dark, sd * 0.31, 0.502, 0, torso);    // 肩甲包边
        B(0.014, 0.12, 0.016, glow, sd * 0.2, 0.3, -0.176, torso);
        P(0.09, 0.016, 0.016, glow, sd * 0.16, 0.9, -0.146);   // 腰带警示
      });
      [legL, legR].forEach(function (l, i) {
        var sd = i === 0 ? -1 : 1;
        B(0.014, 0.1, 0.014, glowSoft, sd * 0.092, -0.28, 0.05, l.root);
      });
      // 面罩呼吸阀（六角阀体 + 阀芯）
      B(0.062, 0.062, 0.03, steel, 0, 0.018, -0.132, headG);
      var valve2 = B(0.044, 0.044, 0.036, steel, 0, 0.018, -0.136, headG);
      valve2.rotation.z = Math.PI / 4;
      B(0.016, 0.016, 0.014, glowSoft, 0, 0.018, -0.152, headG);
      // 肩后警戒飘带 ×2 + 左腿外侧弹链
      [-1, 1].forEach(function (sd) {
        var rib = B(0.034, 0.19, 0.012, fabric, sd * 0.3, 0.33, 0.175, torso);
        rib.rotation.x = -0.28;
        B(0.012, 0.14, 0.014, glow, sd * 0.3, 0.29, 0.184, torso);
      });
      for (var ac = 0; ac < 4; ac++) {
        B(0.026, 0.024, 0.022, steel, -0.104, -0.18 - ac * 0.034, -0.03, legL.root);
        B(0.012, 0.012, 0.024, glowSoft, -0.104, -0.166 - ac * 0.034, -0.032, legL.root);
      }
    } else if (sid === 'ratnik') {
      // 重甲步兵：俄式重型防弹插板 + 全罩头盔 + 红色识别带
      // 前胸重甲插板（外凸厚板 + 上下加强筋 + 四角螺栓）
      B(0.5, 0.46, 0.1, armor, 0, 0.2, -0.2, torso);
      B(0.42, 0.055, 0.03, steel, 0, 0.35, -0.253, torso);
      B(0.42, 0.055, 0.03, steel, 0, 0.04, -0.253, torso);
      [-1, 1].forEach(function (sd) {
        B(0.034, 0.034, 0.026, steel, sd * 0.19, 0.32, -0.255, torso);
        B(0.034, 0.034, 0.026, steel, sd * 0.19, 0.07, -0.255, torso);
        B(0.012, 0.26, 0.016, glowSoft, sd * 0.235, 0.19, -0.246, torso);  // 侧棱红色细线
      });
      B(0.18, 0.05, 0.02, glow, 0, 0.37, -0.253, torso);             // 胸口红色识别条
      // 插板外挂织带：两条竖向束带压过加强筋 + 快拆扣
      [-1, 1].forEach(function (sd) {
        B(0.06, 0.4, 0.014, dark, sd * 0.13, 0.2, -0.272, torso);
        B(0.05, 0.05, 0.02, steel, sd * 0.13, 0.15, -0.28, torso);
      });
      // 腹部鳞甲片：两列三排
      for (var rr = 0; rr < 3; rr++) {
        [-1, 1].forEach(function (sd) {
          B(0.2, 0.085, 0.06, armor, sd * 0.11, -0.02 - rr * 0.1, -0.17, torso);
          B(0.16, 0.012, 0.016, steel, sd * 0.11, -0.05 - rr * 0.1, -0.203, torso);
        });
      }
      // 护颈重环 + 肩部大型双层护甲
      ring(0.132, 0.034, armor, 0, 0.5, 0, torso);
      [-1, 1].forEach(function (sd) {
        var rp1 = B(0.22, 0.15, 0.27, armor, sd * 0.32, 0.455, 0, torso);
        rp1.rotation.z = sd * 0.14;
        var rp2 = B(0.18, 0.11, 0.22, armor, sd * 0.345, 0.345, 0, torso);
        rp2.rotation.z = sd * 0.2;
        B(0.23, 0.028, 0.06, glow, sd * 0.32, 0.505, -0.075, torso);   // 肩甲红色识别带
        B(0.06, 0.06, 0.02, steel, sd * 0.41, 0.33, -0.09, torso);     // 肩甲铆钉座
      });
      // 全罩重型头盔：加厚盔体 + 前脸护板（盖住通用夜视支架）+ 观察缝 + 顶部加强筋
      B(0.3, 0.18, 0.31, armor, 0, 0.185, 0.005, headG);             // 盔体
      B(0.29, 0.175, 0.13, armor, 0, 0.19, -0.19, headG);            // 前脸护板
      B(0.24, 0.09, 0.07, armor, 0, 0.035, -0.16, headG);            // 下颚护板
      B(0.2, 0.03, 0.016, visor, 0, 0.212, -0.258, headG);           // 横向观察缝
      B(0.2, 0.04, 0.018, glow, 0, 0.152, -0.258, headG);            // 前额红色识别条
      B(0.14, 0.035, 0.34, steel, 0, 0.288, 0.005, headG);           // 顶部加强筋
      B(0.32, 0.024, 0.026, steel, 0, 0.272, -0.245, headG);         // 面罩上沿压边
      B(0.05, 0.05, 0.06, dark, 0.155, 0.2, -0.05, headG);           // 右侧灯座
      B(0.032, 0.032, 0.016, glowSoft, 0.155, 0.2, -0.088, headG);   // 侧灯罩
      B(0.03, 0.05, 0.05, steel, -0.158, 0.135, 0.01, headG);        // 左侧通讯盒
      // 两臂红色臂章 + 加厚护臂板
      [armL, armR].forEach(function (a) {
        B(0.07, 0.07, 0.02, glow, 0, -0.11, -0.075, a.root);
        B(0.14, 0.12, 0.05, armor, 0, -0.03, -0.09, a.root);
        B(0.12, 0.1, 0.04, armor, 0, -0.13, -0.085, a.fore);
      });
      // 护腿加厚板 + 大护膝 + 红色胫条
      [legL, legR].forEach(function (l) {
        B(0.2, 0.24, 0.06, armor, 0, -0.22, -0.1, l.root);
        B(0.17, 0.13, 0.055, armor, 0, -0.19, -0.1, l.shin);
        B(0.19, 0.028, 0.02, glow, 0, -0.31, -0.128, l.root);
        B(0.03, 0.09, 0.02, steel, 0, -0.22, -0.13, l.root);
      });
      // 前腰四联弹匣袋 + 腰带金属扣
      [-0.18, -0.06, 0.06, 0.18].forEach(function (mx) {
        P(0.09, 0.13, 0.06, dark, mx, 0.9, -0.185);
        P(0.06, 0.014, 0.016, steel, mx, 0.955, -0.203);
      });
      // 背部重型装甲：外框 + 内凹检修板 + 四角螺栓 + 竖识别条
      B(0.38, 0.46, 0.05, armor, 0, 0.02, 0.118, pack);
      B(0.3, 0.32, 0.022, dark, 0, 0.0, 0.146, pack);                // 内凹检修板
      B(0.28, 0.035, 0.014, glow, 0, 0.19, 0.16, pack);              // 背部红色横条
      [-1, 1].forEach(function (sd) {
        B(0.014, 0.22, 0.014, glowSoft, sd * 0.1, 0.02, 0.16, pack); // 竖向识别条
        B(0.03, 0.03, 0.022, steel, sd * 0.16, 0.2, 0.148, pack);    // 角螺栓
        B(0.03, 0.03, 0.022, steel, sd * 0.16, -0.18, 0.148, pack);
      });
      var rAnt = C(0.014, 0.014, 0.54, dark, 0.2, 0.38, 0.06, torso);
      rAnt.rotation.z = 0.16;
      B(0.03, 0.03, 0.03, steel, 0.2, 0.11, 0.06, torso);
      B(0.026, 0.16, 0.026, dark, -0.14, -0.24, 0.165, pack);        // 检修板下沿引出线缆
      B(0.06, 0.06, 0.045, dark, -0.14, -0.3, 0.165, pack);          // 线缆接口盒
    } else if (sid === 'jager') {
      // 联邦特勤：德式斑点迷彩 + 高切头盔 + 战术胸挂
      var camoBrown = new THREE.MeshStandardMaterial({ color: 0x4c3226, roughness: 0.92, metalness: 0.05, flatShading: true });
      // 躯干正面迷彩斑点（避开胸口灯带与胸挂范围）
      [[-0.19, 0.41, 0.07, 0.05, camoBrown], [-0.1, 0.435, 0.05, 0.03, dark],
       [0.1, 0.42, 0.06, 0.05, fabric], [0.19, 0.4, 0.055, 0.06, camoBrown],
       [-0.16, 0.35, 0.05, 0.04, dark], [0.16, 0.35, 0.045, 0.035, fabric]
      ].forEach(function (s) {
        B(s[2], s[3], 0.014, s[4], s[0], s[1], -0.176, torso);
      });
      // 躯干侧面 + 背包背面斑点
      [-1, 1].forEach(function (sd) {
        B(0.014, 0.07, 0.08, camoBrown, sd * 0.251, 0.3, 0.01, torso);
        B(0.014, 0.05, 0.06, dark, sd * 0.251, 0.16, -0.03, torso);
        B(0.05, 0.05, 0.014, fabric, sd * 0.12, 0.11, 0.107, pack);
      });
      [[-0.13, 0.06, 0.07, 0.06, camoBrown], [0.04, 0.12, 0.05, 0.04, dark],
       [0.12, -0.03, 0.06, 0.07, fabric], [-0.06, -0.13, 0.055, 0.05, dark],
       [0.02, 0.0, 0.04, 0.04, camoBrown]
      ].forEach(function (s) {
        B(s[2], s[3], 0.014, s[4], s[0], s[1], 0.107, pack);
      });
      // 战术胸挂：主体 + 两条竖向束带 + 三联弹匣袋（袋盖/扣具/弹匣底）
      B(0.42, 0.3, 0.055, fabric, 0, 0.19, -0.198, torso);
      [-1, 1].forEach(function (sd) {
        B(0.05, 0.28, 0.016, dark, sd * 0.155, 0.19, -0.228, torso);
        B(0.05, 0.05, 0.02, steel, sd * 0.155, 0.09, -0.232, torso);
      });
      [-0.12, 0, 0.12].forEach(function (mx) {
        B(0.1, 0.14, 0.07, dark, mx, 0.15, -0.262, torso);
        B(0.1, 0.05, 0.078, dark, mx, 0.21, -0.259, torso);          // 袋盖
        B(0.026, 0.026, 0.012, steel, mx, 0.185, -0.303, torso);     // 扣具
        B(0.075, 0.04, 0.072, steel, mx, 0.065, -0.263, torso);      // 弹匣底
      });
      // 左胸电台 + 鞭状天线 + 发光旋钮
      B(0.09, 0.13, 0.06, dark, -0.205, 0.28, -0.212, torso);
      var jAnt = C(0.006, 0.006, 0.34, steel, -0.222, 0.45, -0.202, torso);
      jAnt.rotation.z = 0.1;
      B(0.02, 0.02, 0.014, glow, -0.205, 0.325, -0.244, torso);
      B(0.05, 0.016, 0.012, steel, -0.205, 0.243, -0.244, torso);
      // 右胸医疗包 + 荧光绿十字
      B(0.085, 0.09, 0.055, fabric, 0.205, 0.275, -0.21, torso);
      B(0.034, 0.01, 0.012, glow, 0.205, 0.292, -0.24, torso);
      B(0.01, 0.034, 0.012, glow, 0.205, 0.292, -0.24, torso);
      // 左肩识别频闪灯 + 右肩织带扣
      B(0.05, 0.026, 0.03, glow, -0.3, 0.513, 0.055, torso);
      B(0.04, 0.02, 0.02, steel, 0.3, 0.508, 0.055, torso);
      // 高切头盔：浅盔体 + 侧导轨 + 前挂钩 + 后配重 + 耳机与麦克风
      B(0.28, 0.16, 0.3, armor, 0, 0.19, 0.005, headG);
      B(0.29, 0.05, 0.27, armor, 0, 0.125, 0.01, headG);             // 高切下沿
      B(0.1, 0.026, 0.29, steel, 0, 0.276, 0.0, headG);              // 顶部导轨
      B(0.12, 0.09, 0.045, dark, 0, 0.2, 0.178, headG);              // 后配重块
      [-1, 1].forEach(function (sd) {
        B(0.022, 0.04, 0.19, dark, sd * 0.147, 0.205, -0.015, headG); // 侧导轨
        var cup = C(0.05, 0.05, 0.035, dark, sd * 0.152, 0.05, 0.005, headG);
        cup.rotation.z = Math.PI / 2;                                 // 耳机罩
        B(0.012, 0.012, 0.012, glow, sd * 0.172, 0.072, -0.02, headG); // 耳机指示灯
        B(0.014, 0.05, 0.06, camoBrown, sd * 0.142, 0.2, 0.03, headG); // 盔侧斑点
      });
      B(0.19, 0.1, 0.03, dark, 0, 0.235, -0.164, headG);             // 夜视仪挂板
      B(0.2, 0.024, 0.032, dark, 0, 0.274, -0.185, headG);           // 挂板上沿压条
      [-1, 1].forEach(function (sd) {
        var obj = C(0.028, 0.028, 0.012, glowSoft, sd * 0.045, 0.235, -0.25, headG);
        obj.rotation.x = Math.PI / 2;                                 // 夜视物镜
        var band = C(0.033, 0.033, 0.014, steel, sd * 0.045, 0.235, -0.205, headG);
        band.rotation.x = Math.PI / 2;                                // 镜筒束环
      });
      B(0.26, 0.022, 0.026, dark, 0, 0.152, -0.158, headG);          // 盔沿前挡
      B(0.24, 0.095, 0.045, dark, 0, 0.085, -0.148, headG);          // 护目镜框
      B(0.17, 0.036, 0.016, visor, 0, 0.096, -0.174, headG);         // 夜视镜片
      B(0.014, 0.012, 0.05, dark, 0.12, -0.02, -0.09, headG);        // 麦克风臂
      B(0.032, 0.03, 0.026, dark, 0.105, -0.02, -0.14, headG);       // 麦克风头
      // 双臂迷彩斑 + 护臂板
      [armL, armR].forEach(function (a, i) {
        var sd = i === 0 ? -1 : 1;
        B(0.012, 0.08, 0.1, camoBrown, sd * 0.066, -0.16, 0, a.root);
        B(0.014, 0.06, 0.08, dark, sd * 0.066, -0.06, -0.02, a.root);
        B(0.115, 0.09, 0.04, armor, 0, -0.16, -0.075, a.fore);
      });
      // 双腿迷彩斑 + 大腿口袋 + 硬质护膝
      [legL, legR].forEach(function (l, i) {
        var sd = i === 0 ? -1 : 1;
        B(0.06, 0.05, 0.014, camoBrown, sd * 0.03, -0.14, -0.101, l.root);
        B(0.05, 0.07, 0.014, dark, -sd * 0.03, -0.28, -0.101, l.root);
        B(0.11, 0.16, 0.07, fabric, sd * 0.09, -0.24, -0.12, l.root);   // 大腿口袋
        B(0.11, 0.03, 0.075, dark, sd * 0.09, -0.17, -0.122, l.root);   // 袋盖
        B(0.028, 0.028, 0.014, steel, sd * 0.09, -0.19, -0.158, l.root);
        B(0.16, 0.12, 0.05, dark, 0, -0.42, -0.115, l.shin);            // 硬质护膝板
        B(0.06, 0.05, 0.014, camoBrown, 0, -0.24, -0.096, l.shin);
      });
    } else {
      // 深潜者（基础涂装）：背部双氧气瓶 + 呼吸面罩 + 面罩细缝
      [-1, 1].forEach(function (sd) {
        C(0.036, 0.036, 0.3, steel, sd * 0.1, -0.04, 0.135, pack);
        C(0.016, 0.016, 0.035, dark, sd * 0.1, 0.12, 0.135, pack);
        B(0.028, 0.02, 0.028, glowSoft, sd * 0.1, 0.145, 0.135, pack);
      });
      B(0.2, 0.026, 0.026, dark, 0, 0.03, 0.152, pack);           // 瓶体束带
      B(0.17, 0.075, 0.032, dark, 0, 0.005, -0.128, headG);       // 呼吸面罩
      B(0.1, 0.01, 0.01, glowSoft, 0, 0.03, -0.146, headG);       // 面罩细缝
      B(0.026, 0.04, 0.026, steel, 0, -0.02, -0.132, headG);      // 滤罐
      // 面罩两侧呼吸阀（阀体 + 发光阀芯）
      [-1, 1].forEach(function (sd) {
        var vv = C(0.017, 0.017, 0.022, steel, sd * 0.078, 0.0, -0.132, headG);
        vv.rotation.x = Math.PI / 2;
        B(0.014, 0.014, 0.008, glowSoft, sd * 0.078, 0.0, -0.146, headG);
      });
      // 胸前压力表（表体 + 发光表盘）
      var gauge = C(0.03, 0.03, 0.014, steel, -0.14, 0.3, -0.19, torso);
      gauge.rotation.x = Math.PI / 2;
      var gaugeFace = C(0.022, 0.022, 0.004, glowSoft, -0.14, 0.3, -0.199, torso);
      gaugeFace.rotation.x = Math.PI / 2;
    }

    g.traverse(function (o) { if (o.isMesh) o.castShadow = true; });
    g.userData = {
      rig: rig, bones: bones,
      head: headG, torso: torso, gun: gun, gunMount: gunMount, flash: null,
      armL: armL.root, armR: armR.root, foreL: armL.fore, foreR: armR.fore,
      legL: legL.root, legR: legR.root, shinL: legL.shin, shinR: legR.shin
    };
    return g;
  }

  function disposeTree(g) {
    g.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
  }

  function attachBodyGun(body, weaponId) {
    if (!body || !body.userData || !body.userData.gunMount) return;
    var mount = body.userData.gunMount;
    while (mount.children.length) {
      var c = mount.children[0];
      mount.remove(c);
      disposeTree(c);
    }
    if (!window.Weapons) return;
    var id = weaponId || state.equip.weapon;
    var m = Weapons.buildModelById(id, modEffects(id).mods);
    m.position.set(0, 0, 0);
    mount.add(m);
    body.userData.gunModel = m;
  }

  /* ================= 首页 3D / 改装 3D ================= */
  var home = { ready: false, canvas: null, renderer: null, scene: null, cam: null, pivot: null, ring: null, yaw: Math.PI - 0.5, spin: 0, drag: false, lastX: 0, sig: '', body: null, t: 0 };
  var modpv = { ready: false, canvas: null, renderer: null, scene: null, cam: null, model: null, yaw: 0.72, spin: 0, drag: false, lastX: 0 };

  function mkRenderer(cv) {
    var r = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' });
    r.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    r.outputEncoding = THREE.sRGBEncoding;
    r.toneMapping = THREE.ACESFilmicToneMapping;
    r.toneMappingExposure = 0.9;
    r.setClearColor(0x000000, 0);
    return r;
  }

  function lightRig(sc) {
    var key = new THREE.DirectionalLight(0xd8ecff, 1.15);
    key.position.set(2.4, 3.8, 3.2);
    sc.add(key);
    var rim = new THREE.DirectionalLight(0x5ff0d8, 1.0);
    rim.position.set(-3.0, 2.2, -2.6);
    sc.add(rim);
    var fill = new THREE.DirectionalLight(0x3a5a74, 0.55);
    fill.position.set(-1.6, 1.0, 3.0);
    sc.add(fill);
    sc.add(new THREE.AmbientLight(0x223038, 0.75));
  }

  /* ---------------- 接触阴影（展示台落地感） ---------------- */
  var shadowTex = null;
  function shadowTexture() {
    if (shadowTex) return shadowTex;
    var cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    var g2 = cv.getContext('2d');
    var grad = g2.createRadialGradient(64, 64, 2, 64, 64, 64);
    grad.addColorStop(0, 'rgba(0, 0, 0, 0.62)');
    grad.addColorStop(0.45, 'rgba(0, 0, 0, 0.32)');
    grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
    g2.fillStyle = grad;
    g2.fillRect(0, 0, 128, 128);
    shadowTex = new THREE.CanvasTexture(cv);
    return shadowTex;
  }
  function contactShadow(w, d, y) {
    var m = new THREE.Mesh(
      new THREE.PlaneGeometry(w, d),
      new THREE.MeshBasicMaterial({ map: shadowTexture(), transparent: true, depthWrite: false })
    );
    m.rotation.x = -Math.PI / 2;
    m.position.y = y;
    m.renderOrder = 2;
    return m;
  }

  function setupHome() {
    var cv = document.getElementById('home-canvas');
    if (!cv) return;
    home.canvas = cv;
    home.renderer = mkRenderer(cv);
    home.scene = new THREE.Scene();
    home.cam = new THREE.PerspectiveCamera(32, 1, 0.1, 40);
    home.cam.position.set(0, 1.02, 4.3);
    home.cam.lookAt(0, 0.94, 0);
    lightRig(home.scene);

    var disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.15, 44),
      new THREE.MeshBasicMaterial({ color: 0x1b3a44, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 0.002;
    home.scene.add(disc);

    home.ring = new THREE.Mesh(
      new THREE.RingGeometry(1.02, 1.14, 56),
      new THREE.MeshBasicMaterial({ color: 0x5ff0d8, transparent: true, opacity: 0.34, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    home.ring.rotation.x = -Math.PI / 2;
    home.ring.position.y = 0.004;
    home.scene.add(home.ring);

    // 脚下接触阴影，避免人物看起来浮空
    home.scene.add(contactShadow(0.94, 0.62, 0.006));

    // 首页转台刻度环（36 格，每 3 格加长）与外圈细环，与改装台统一
    var homeTickMat = new THREE.MeshBasicMaterial({ color: 0x3ad8c4, transparent: true, opacity: 0.4 });
    for (var htk = 0; htk < 36; htk++) {
      var hang = htk / 36 * Math.PI * 2;
      var hlong = htk % 3 === 0;
      var htick = new THREE.Mesh(new THREE.BoxGeometry(hlong ? 0.016 : 0.008, 0.0016, hlong ? 0.07 : 0.034), homeTickMat);
      htick.position.set(Math.sin(hang) * 1.3, 0.008, Math.cos(hang) * 1.3);
      htick.rotation.y = hang;
      home.scene.add(htick);
    }
    var homeRing2 = new THREE.Mesh(
      new THREE.RingGeometry(1.36, 1.375, 64),
      new THREE.MeshBasicMaterial({ color: 0x2fbfa8, transparent: true, opacity: 0.3, side: THREE.DoubleSide, depthWrite: false })
    );
    homeRing2.rotation.x = -Math.PI / 2;
    homeRing2.position.y = 0.006;
    home.scene.add(homeRing2);
    // 首页地面径向光斑（衬托人物轮廓，压在接触阴影之下）
    var homePoolCv = document.createElement('canvas');
    homePoolCv.width = homePoolCv.height = 256;
    var hpg = homePoolCv.getContext('2d');
    var hpgrad = hpg.createRadialGradient(128, 128, 8, 128, 128, 128);
    hpgrad.addColorStop(0, 'rgba(120, 255, 235, 0.22)');
    hpgrad.addColorStop(0.45, 'rgba(70, 210, 200, 0.09)');
    hpgrad.addColorStop(1, 'rgba(20, 80, 80, 0)');
    hpg.fillStyle = hpgrad;
    hpg.fillRect(0, 0, 256, 256);
    var homePool = new THREE.Mesh(
      new THREE.PlaneGeometry(3.0, 3.0),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(homePoolCv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    homePool.rotation.x = -Math.PI / 2;
    homePool.position.y = 0.003;
    home.scene.add(homePool);

    home.pivot = new THREE.Group();
    home.scene.add(home.pivot);
    mountHomeBody();
    bindDrag(cv, home);
    home.ready = true;
  }

  function mountHomeBody() {
    if (!home.pivot) return;
    while (home.pivot.children.length) {
      var c = home.pivot.children[0];
      home.pivot.remove(c);
      disposeTree(c);
    }
    var body = buildBodyModel(skinPalette());
    attachBodyGun(body, state.equip.weapon);
    home.pivot.add(body);
    home.body = body;
    home.t = 0;
    poseHomeBody(body, 0);
    home.sig = state.equip.skin + '|' + state.equip.weapon;
  }

  /* ---------------- 首页人物持枪姿势（委托给骨骼系统） ---------------- */
  // 首页待机持枪：低姿据枪 + 呼吸起伏 + 重心微移，双手始终贴合握把与护木
  function poseHomeBody(body, dt) {
    var U = body && body.userData;
    if (!U || !U.rig) return;
    home.t += dt || 0;
    PlayerRig.poseIdle(U.rig, home.t);
    body.position.y = -0.003;
  }

  function setupModPreview() {
    var cv = document.getElementById('mod-canvas');
    if (!cv || modpv.ready) return;
    modpv.canvas = cv;
    modpv.renderer = mkRenderer(cv);
    modpv.scene = new THREE.Scene();
    modpv.cam = new THREE.PerspectiveCamera(30, 1, 0.1, 40);
    modpv.cam.position.set(0, 0.14, 2.95);
    modpv.cam.lookAt(0, 0.02, 0);
    lightRig(modpv.scene);
    // 改装台压低环境光、抬主光，强化金属明暗对比
    modpv.scene.traverse(function (o) {
      if (o.isAmbientLight) o.intensity = 0.5;
      else if (o.isDirectionalLight) o.intensity *= 1.1;
    });
    // 轮廓光：冷色逆光勾边 + 暖色侧补
    var edge = new THREE.DirectionalLight(0x8ff6ff, 1.0);
    edge.position.set(-2.2, 1.6, -2.4);
    modpv.scene.add(edge);
    var warm = new THREE.DirectionalLight(0xffb066, 0.35);
    warm.position.set(2.4, 0.4, 1.2);
    modpv.scene.add(warm);
    // 面向相机的补光：模型转到任何角度都保持可读
    var face = new THREE.DirectionalLight(0xdff6ff, 0.95);
    face.position.set(0.6, 1.2, 3.0);
    modpv.scene.add(face);
    // 展示台网格
    var grid = new THREE.GridHelper(2.4, 10, 0x1f6b6b, 0x0d2629);
    grid.position.y = -0.36;
    grid.material.transparent = true;
    grid.material.opacity = 0.24;
    modpv.scene.add(grid);
    // 转台刻度环：36 格刻度（每 3 格加长）+ 外圈细环
    var tickMat = new THREE.MeshBasicMaterial({ color: 0x3ad8c4, transparent: true, opacity: 0.42 });
    for (var tk = 0; tk < 36; tk++) {
      var ang = tk / 36 * Math.PI * 2;
      var long = tk % 3 === 0;
      var tick = new THREE.Mesh(new THREE.BoxGeometry(long ? 0.014 : 0.007, 0.0016, long ? 0.062 : 0.03), tickMat);
      tick.position.set(Math.sin(ang) * 0.62, -0.358, Math.cos(ang) * 0.62);
      tick.rotation.y = ang;
      modpv.scene.add(tick);
    }
    var ring2 = new THREE.Mesh(
      new THREE.RingGeometry(0.655, 0.668, 64),
      new THREE.MeshBasicMaterial({ color: 0x2fbfa8, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false })
    );
    ring2.rotation.x = -Math.PI / 2;
    ring2.position.y = -0.357;
    modpv.scene.add(ring2);
    // 地面聚光斑（径向渐变贴片，突出枪身轮廓）
    var poolCv = document.createElement('canvas');
    poolCv.width = poolCv.height = 256;
    var pg = poolCv.getContext('2d');
    var pgrad = pg.createRadialGradient(128, 128, 8, 128, 128, 128);
    pgrad.addColorStop(0, 'rgba(120, 255, 235, 0.26)');
    pgrad.addColorStop(0.45, 'rgba(70, 210, 200, 0.10)');
    pgrad.addColorStop(1, 'rgba(20, 80, 80, 0)');
    pg.fillStyle = pgrad;
    pg.fillRect(0, 0, 256, 256);
    var pool = new THREE.Mesh(
      new THREE.PlaneGeometry(1.36, 1.36),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(poolCv), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })
    );
    pool.rotation.x = -Math.PI / 2;
    pool.position.y = -0.355;
    modpv.scene.add(pool);
    // 枪身下方接触阴影，压住模型与台面之间的空隙
    modpv.scene.add(contactShadow(0.98, 0.5, -0.352));
    modpv.idleT = 0;
    modpv.ready = true;
    bindDrag(cv, modpv);
  }

  function mountModWeapon(id) {
    if (!modpv.scene) return;
    if (modpv.model) {
      modpv.scene.remove(modpv.model);
      disposeTree(modpv.model);
      modpv.model = null;
    }
    if (!window.Weapons) return;
    var m = Weapons.buildModelById(id, modEffects(id).mods);
    // 以几何中心对齐原点，避免不同枪械长度差异导致偏移
    var box = new THREE.Box3().setFromObject(m);
    if (box.isEmpty() === false) {
      var c = box.getCenter(new THREE.Vector3());
      m.position.set(-c.x, -c.y - 0.02, -c.z);
      // 按枪身尺寸自适应相机距离：长枪（含枪口装置）也能整枪入镜
      var sz = box.getSize(new THREE.Vector3());
      var radiusXZ = 0.5 * Math.sqrt(sz.x * sz.x + sz.z * sz.z);
      var aspect = (modpv.canvas && modpv.canvas.clientHeight > 0)
        ? (modpv.canvas.clientWidth / modpv.canvas.clientHeight) : 1.16;
      if (!(aspect > 0.2)) aspect = 1.16;
      var tanV = Math.tan(modpv.cam.fov * Math.PI / 360);
      var need = Math.max(radiusXZ / (tanV * aspect), sz.y * 0.5 / tanV) / 0.86;
      modpv.cam.position.z = Math.max(2.95, need);
      modpv.cam.lookAt(0, 0.02, 0);
    }
    modpv.model = m;
    modpv.scene.add(m);
  }

  function bindDrag(cv, st) {
    cv.addEventListener('pointerdown', function (e) {
      st.drag = true;
      st.lastX = e.clientX;
      st.spin = 0;
      if (cv.setPointerCapture) { try { cv.setPointerCapture(e.pointerId); } catch (err) {} }
    });
    cv.addEventListener('pointermove', function (e) {
      if (!st.drag) return;
      var dx = e.clientX - st.lastX;
      st.lastX = e.clientX;
      st.yaw += dx * 0.012;
      st.spin = dx * 0.01;
    });
    window.addEventListener('pointerup', function () { st.drag = false; });
  }

  function canvasVisible(cv) {
    return !!cv && cv.offsetParent !== null && cv.clientWidth > 0 && cv.clientHeight > 0;
  }

  function fitCanvas(cv, r, cam) {
    var w = cv.clientWidth, h = cv.clientHeight;
    if (!w || !h) return;
    if (cv._w === w && cv._h === h) return;
    cv._w = w; cv._h = h;
    r.setSize(w, h, false);
    cam.aspect = w / h;
    cam.updateProjectionMatrix();
  }

  function frame(dt) {
    if (home.ready && canvasVisible(home.canvas)) {
      fitCanvas(home.canvas, home.renderer, home.cam);
      if (!home.drag) {
        home.spin *= 0.92;
        home.yaw += home.spin + dt * 0.3;
      }
      home.pivot.rotation.y = home.yaw;
      if (home.body) poseHomeBody(home.body, dt);
      home.ring.rotation.z += dt * 0.4;
      home.renderer.render(home.scene, home.cam);
    }
    if (modpv.ready && canvasVisible(modpv.canvas)) {
      fitCanvas(modpv.canvas, modpv.renderer, modpv.cam);
      if (!modpv.drag) {
        modpv.spin *= 0.9;
        if (Math.abs(modpv.spin) > 0.002) {
          modpv.yaw += modpv.spin;
        } else {
          // 松手后缓慢摆动，始终保持 3/4 展示角度
          modpv.idleT += dt;
          var swayTarget = 0.72 + Math.sin(modpv.idleT * 0.45) * 0.22;
          modpv.yaw += (swayTarget - modpv.yaw) * Math.min(1, dt * 2.0);
        }
      }
      if (modpv.model) {
        modpv.model.rotation.y = modpv.yaw;
        modpv.model.rotation.z = Math.sin(modpv.yaw * 0.6) * 0.05;
      }
      modpv.renderer.render(modpv.scene, modpv.cam);
    }
  }

  /* ================= 立绘（Canvas 2D） ================= */
  function hex(c) { return '#' + ('000000' + c.toString(16)).slice(-6); }
  function shade(c, f) {
    var r = Math.max(0, Math.min(255, Math.round(((c >> 16) & 255) * f)));
    var g = Math.max(0, Math.min(255, Math.round(((c >> 8) & 255) * f)));
    var b = Math.max(0, Math.min(255, Math.round((c & 255) * f)));
    return 'rgb(' + r + ',' + g + ',' + b + ')';
  }
  function poly(x, pts) {
    x.beginPath();
    x.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]);
    x.closePath();
  }

  function drawPortrait(cv, skinId) {
    if (!cv || !cv.getContext) return;
    var p = findSkin(skinId);
    var W = cv.width, H = cv.height;
    var x = cv.getContext('2d');
    var cx = W * 0.5;
    x.clearRect(0, 0, W, H);

    // 背景
    var bg = x.createRadialGradient(cx, H * 0.3, W * 0.04, cx, H * 0.5, H * 0.78);
    bg.addColorStop(0, 'rgba(26,58,64,0.92)');
    bg.addColorStop(0.52, 'rgba(8,18,22,0.82)');
    bg.addColorStop(1, 'rgba(2,5,7,0.1)');
    x.fillStyle = bg;
    x.fillRect(0, 0, W, H);

    // 网格
    x.strokeStyle = 'rgba(95,240,216,0.06)';
    x.lineWidth = 1;
    var step = W / 8;
    for (var gx = 0; gx <= W; gx += step) { x.beginPath(); x.moveTo(gx, 0); x.lineTo(gx, H); x.stroke(); }
    for (var gy = 0; gy <= H; gy += step) { x.beginPath(); x.moveTo(0, gy); x.lineTo(W, gy); x.stroke(); }

    var shY = H * 0.46;      // 肩线
    var headTop = H * 0.12;
    var headW = W * 0.2;

    // 肩 / 躯干
    x.fillStyle = shade(p.fabric, 0.85);
    poly(x, [
      [cx - W * 0.44, H], [cx - W * 0.33, shY + H * 0.07],
      [cx - W * 0.16, shY - H * 0.03], [cx + W * 0.16, shY - H * 0.03],
      [cx + W * 0.33, shY + H * 0.07], [cx + W * 0.44, H]
    ]);
    x.fill();

    // 防弹背心
    var vg = x.createLinearGradient(cx - W * 0.3, shY, cx + W * 0.3, H);
    vg.addColorStop(0, shade(p.armor, 1.22));
    vg.addColorStop(0.55, shade(p.armor, 0.96));
    vg.addColorStop(1, shade(p.armor, 0.55));
    x.fillStyle = vg;
    poly(x, [
      [cx - W * 0.26, shY + H * 0.03], [cx - W * 0.2, H * 0.98],
      [cx + W * 0.2, H * 0.98], [cx + W * 0.26, shY + H * 0.03],
      [cx + W * 0.13, shY - H * 0.02], [cx - W * 0.13, shY - H * 0.02]
    ]);
    x.fill();

    // 胸口插板
    x.fillStyle = shade(p.steel, 0.9);
    poly(x, [
      [cx - W * 0.11, shY + H * 0.06], [cx - W * 0.09, H * 0.72],
      [cx + W * 0.09, H * 0.72], [cx + W * 0.11, shY + H * 0.06]
    ]);
    x.fill();

    // 肩甲
    [-1, 1].forEach(function (sd) {
      x.fillStyle = shade(p.armor, sd < 0 ? 1.3 : 1.0);
      poly(x, [
        [cx + sd * W * 0.24, shY - H * 0.04],
        [cx + sd * W * 0.42, shY + H * 0.06],
        [cx + sd * W * 0.4, shY + H * 0.16],
        [cx + sd * W * 0.22, shY + H * 0.1]
      ]);
      x.fill();
      x.strokeStyle = shade(p.glow, 0.85);
      x.lineWidth = Math.max(1, W * 0.006);
      x.beginPath();
      x.moveTo(cx + sd * W * 0.25, shY + H * 0.01);
      x.lineTo(cx + sd * W * 0.39, shY + H * 0.09);
      x.stroke();
    });

    // 弹匣袋
    x.fillStyle = shade(p.dark, 1.35);
    [-0.11, 0, 0.11].forEach(function (k) {
      x.fillRect(cx + W * k - W * 0.035, shY + H * 0.14, W * 0.07, H * 0.07);
    });

    // 发光条
    x.fillStyle = hex(p.glow);
    x.shadowColor = hex(p.glow);
    x.shadowBlur = W * 0.06;
    x.fillRect(cx - W * 0.02, shY + H * 0.035, W * 0.04, H * 0.008);
    x.fillRect(cx - W * 0.13, H * 0.78, W * 0.26, H * 0.006);
    x.shadowBlur = 0;

    // 颈 / 头
    x.fillStyle = shade(p.dark, 1.2);
    x.fillRect(cx - W * 0.055, headTop + H * 0.16, W * 0.11, H * 0.09);

    // 面罩
    x.fillStyle = shade(p.dark, 1.05);
    poly(x, [
      [cx - headW * 0.78, headTop + H * 0.045],
      [cx + headW * 0.78, headTop + H * 0.045],
      [cx + headW * 0.66, headTop + H * 0.2],
      [cx - headW * 0.66, headTop + H * 0.2]
    ]);
    x.fill();

    // 目镜
    x.fillStyle = hex(p.visor);
    x.shadowColor = hex(p.visor);
    x.shadowBlur = W * 0.1;
    poly(x, [
      [cx - headW * 0.72, headTop + H * 0.085],
      [cx + headW * 0.72, headTop + H * 0.085],
      [cx + headW * 0.62, headTop + H * 0.122],
      [cx - headW * 0.62, headTop + H * 0.122]
    ]);
    x.fill();
    x.shadowBlur = 0;

    // 头盔
    var hg = x.createLinearGradient(0, headTop, 0, headTop + H * 0.1);
    hg.addColorStop(0, shade(p.armor, 1.45));
    hg.addColorStop(1, shade(p.armor, 0.9));
    x.fillStyle = hg;
    poly(x, [
      [cx - headW * 0.86, headTop + H * 0.085],
      [cx - headW * 0.8, headTop + H * 0.012],
      [cx - headW * 0.3, headTop - H * 0.018],
      [cx + headW * 0.3, headTop - H * 0.018],
      [cx + headW * 0.8, headTop + H * 0.012],
      [cx + headW * 0.86, headTop + H * 0.085]
    ]);
    x.fill();

    // 头盔侧导轨
    x.fillStyle = shade(p.steel, 0.95);
    x.fillRect(cx - headW * 0.98, headTop + H * 0.045, W * 0.028, H * 0.03);
    x.fillRect(cx + headW * 0.86, headTop + H * 0.045, W * 0.028, H * 0.03);

    // 天线
    x.strokeStyle = shade(p.steel, 0.8);
    x.lineWidth = Math.max(1, W * 0.008);
    x.beginPath();
    x.moveTo(cx - headW * 0.9, headTop + H * 0.05);
    x.lineTo(cx - headW * 1.35, headTop - H * 0.05);
    x.stroke();

    // 重甲步兵：胸前红色识别带 + 加宽肩甲压边 + 头盔加强筋
    if (p.id === 'ratnik') {
      x.fillStyle = hex(p.glow);
      x.fillRect(cx - W * 0.1, shY + H * 0.1, W * 0.2, H * 0.018);
      x.fillStyle = shade(p.armor, 1.45);
      x.fillRect(cx - W * 0.44, shY + H * 0.05, W * 0.1, H * 0.022);
      x.fillRect(cx + W * 0.34, shY + H * 0.05, W * 0.1, H * 0.022);
      x.fillStyle = shade(p.steel, 1.1);
      x.fillRect(cx - headW * 0.5, headTop - H * 0.024, headW, H * 0.014);
    }

    // 联邦特勤：双筒夜视仪 + 斑点迷彩 + 双侧耳机罩 + 盔沿识别条
    if (p.id === 'jager') {
      x.fillStyle = shade(p.dark, 1.55);
      x.fillRect(cx - headW * 0.46, headTop + H * 0.03, headW * 0.92, H * 0.052);
      x.fillStyle = hex(p.glowSoft);
      x.beginPath();
      x.arc(cx - headW * 0.2, headTop + H * 0.056, W * 0.019, 0, Math.PI * 2);
      x.arc(cx + headW * 0.2, headTop + H * 0.056, W * 0.019, 0, Math.PI * 2);
      x.fill();
      var camoA = '#4c3226', camoB = shade(p.dark, 1.55);
      [[-0.3, 0.042, 0.07, 0.022, camoA], [-0.16, 0.072, 0.05, 0.018, camoB],
       [0.2, 0.05, 0.08, 0.02, camoA], [0.1, 0.018, 0.05, 0.016, camoB],
       [-0.06, 0.235, 0.06, 0.02, camoA], [0.16, 0.252, 0.07, 0.018, camoB],
       [-0.34, 0.245, 0.05, 0.02, camoB]
      ].forEach(function (s) {
        x.fillStyle = s[4];
        x.fillRect(cx + W * s[0], shY + H * s[1], W * s[2], H * s[3]);
      });
      x.fillStyle = shade(p.dark, 1.25);
      x.fillRect(cx - headW * 1.1, headTop + H * 0.1, W * 0.05, H * 0.072);
      x.fillRect(cx + headW * 0.9, headTop + H * 0.1, W * 0.05, H * 0.072);
      x.fillStyle = hex(p.glow);
      x.fillRect(cx - headW * 1.06, headTop + H * 0.132, W * 0.016, H * 0.012);
      x.fillStyle = hex(p.glowSoft);
      x.fillRect(cx - headW * 0.28, headTop + H * 0.087, W * 0.06, H * 0.008);
    }

    // 底部渐隐
    var fade = x.createLinearGradient(0, H * 0.75, 0, H);
    fade.addColorStop(0, 'rgba(2,5,7,0)');
    fade.addColorStop(1, 'rgba(2,5,7,0.9)');
    x.fillStyle = fade;
    x.fillRect(0, H * 0.75, W, H * 0.25);

    // 扫描线
    x.fillStyle = 'rgba(255,255,255,0.03)';
    for (var sy = 0; sy < H; sy += 3) x.fillRect(0, sy, W, 1);
  }

  /* ================= UI ================= */
  var ui = { tab: 'weapon', modWeapon: 'rifle' };
  var el = {};

  function cacheEl() {
    ['home-skin-name', 'home-skin', 'home-weapon', 'home-coins', 'home-coins-top',
      'home-portrait', 'ar-grid', 'ar-coins', 'ar-tip', 'md-title', 'md-coins',
      'md-stats', 'md-skins', 'md-slots', 'mod-canvas', 'ec-total', 'ec-list', 'ec-bal'
    ].forEach(function (id) { el[id] = document.getElementById(id); });
  }

  function tip(msg) {
    if (el['ar-tip']) {
      el['ar-tip'].textContent = msg;
      el['ar-tip'].classList.remove('flash');
      void el['ar-tip'].offsetWidth;
      el['ar-tip'].classList.add('flash');
    }
    if (el['home-coins-top']) { /* 保持常驻显示 */ }
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }

  function barsFor(id) {
    var bs = window.Weapons ? Weapons.baseStats(id) : null;
    if (!bs) return [];
    var dmgTotal = bs.dmg * bs.pellets;
    return [
      ['伤害', clamp01(dmgTotal / 100)],
      ['射速', clamp01(bs.rpm / 950)],
      ['弹匣', clamp01(bs.magSize / 80)],
      ['精度', clamp01(1 - bs.spread / 0.05)],
      ['射程', clamp01(bs.falloff)]
    ];
  }

  function stateTag(id) {
    var meta = findMeta(id);
    if (meta && meta.secondary) return state.equip.secondary === id ? '副手使用中' : '副手';
    if (state.equip.weapon === id) return '使用中';
    if (ownsWeapon(id)) return '已持有';
    return '未解锁';
  }

  function weaponCard(meta) {
    var owned = ownsWeapon(meta.id);
    var eq = meta.secondary ? (state.equip.secondary === meta.id) : (state.equip.weapon === meta.id);
    var d = document.createElement('div');
    d.className = 'ar-card' + (eq ? ' on' : '') + (owned ? '' : ' locked');
    d.dataset.kind = 'weapon';
    d.dataset.id = meta.id;

    var bars = '';
    barsFor(meta.id).forEach(function (b) {
      bars += '<div class="arc-bar"><span>' + b[0] + '</span><i><b style="width:' +
        (b[1] * 100).toFixed(0) + '%"></b></i></div>';
    });

    var priceHtml = owned ? '' : ('<span class="arc-price"><i>CR</i> ' + meta.price + '</span>');
    var btnLabel = eq ? '使用中' : (owned ? '装备' : '购买');
    var btnCls = 'arc-btn' + (eq ? ' on' : '') + (owned || state.coins >= meta.price ? '' : ' poor');
    var wdef = window.Weapons ? Weapons.all().filter(function (x) { return x.id === meta.id; })[0] : null;
    var traitHtml = (wdef && wdef.trait) ? ('<div class="arc-trait"><b>特性 · ' + wdef.trait.n + '</b>' + wdef.trait.d + '</div>') : '';

    d.innerHTML =
      '<div class="arc-top"><div><div class="arc-name">' + wName(meta.id) + '</div>' +
      '<div class="arc-role">' + meta.role + '</div></div>' +
      '<div class="arc-top-r"><div class="arc-tag">' + stateTag(meta.id) + '</div>' +
      (WCINE[meta.id] ? '<button class="arc-cine-btn" type="button">▶ 登场</button>' : '') +
      '</div></div>' +
      '<div class="arc-bars">' + bars + '</div>' +
      '<div class="arc-desc">' + meta.desc + '</div>' + traitHtml +
      '<div class="arc-foot">' + priceHtml +
      '<button class="' + btnCls + '"' + (eq ? ' disabled' : '') + '>' + btnLabel + '</button></div>';
    return d;
  }

  function skinCard(s) {
    var owned = ownsSkin(s.id);
    var eq = state.equip.skin === s.id;
    var d = document.createElement('div');
    d.className = 'ar-card skin' + (eq ? ' on' : '') + (owned ? '' : ' locked');
    d.dataset.kind = 'skin';
    d.dataset.id = s.id;

    var priceHtml = owned ? '' : ('<span class="arc-price"><i>CR</i> ' + s.price + '</span>');
    var btnLabel = eq ? '使用中' : (owned ? '换装' : '购买');
    var btnCls = 'arc-btn' + (eq ? ' on' : '') + (owned || state.coins >= s.price ? '' : ' poor');

    d.innerHTML =
      '<div class="arc-thumb"><canvas width="200" height="240"></canvas>' +
      (CINE[s.id] ? '<div class="arc-cine">▶ 专属登场</div>' : '') + '</div>' +
      '<div class="arc-name sm">' + s.name + '</div>' +
      '<div class="arc-desc sm">' + s.desc + '</div>' +
      '<div class="arc-foot">' + priceHtml +
      '<button class="' + btnCls + '"' + (eq ? ' disabled' : '') + '>' + btnLabel + '</button></div>';

    var cv = d.querySelector('canvas');
    drawPortrait(cv, s.id);
    return d;
  }

  function buildCards() {
    if (!el['ar-grid']) return;
    el['ar-grid'].innerHTML = '';
    if (ui.tab === 'weapon') {
      WEAPON_META.forEach(function (m) { el['ar-grid'].appendChild(weaponCard(m)); });
    } else {
      SKINS.forEach(function (s) { el['ar-grid'].appendChild(skinCard(s)); });
    }
    var tabs = document.querySelectorAll('#screen-armory .ar-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].classList.toggle('on', tabs[i].dataset.tab === ui.tab);
    }
  }

  function setCoins() {
    var v = state.coins;
    if (el['home-coins']) el['home-coins'].innerHTML = v + ' <i>CR</i>';
    if (el['home-coins-top']) el['home-coins-top'].innerHTML = '<span>CR</span>' + v;
    if (el['ar-coins']) el['ar-coins'].textContent = v;
    if (el['md-coins']) el['md-coins'].textContent = v;
    if (el['ec-bal']) el['ec-bal'].textContent = v;
  }

  function refreshHome() {
    var s = findSkin(state.equip.skin);
    if (el['home-skin-name']) el['home-skin-name'].textContent = s.name;
    if (el['home-skin']) el['home-skin'].textContent = s.name;
    if (el['home-weapon']) el['home-weapon'].textContent = wName(state.equip.weapon);
    drawPortrait(el['home-portrait'], state.equip.skin);
    var sig = state.equip.skin + '|' + state.equip.weapon;
    if (home.ready && home.sig !== sig) mountHomeBody();
  }

  function refreshAll() {
    setCoins();
    refreshHome();
    if (document.getElementById('screen-armory').classList.contains('active')) buildCards();
    if (document.getElementById('screen-mod').classList.contains('active')) renderMods();
  }

  /* ---------------- 改装页 ---------------- */
  function openMods(id) {
    ui.modWeapon = id;
    document.getElementById('screen-armory').classList.remove('active');
    document.getElementById('screen-mod').classList.add('active');
    if (el['md-title']) el['md-title'].textContent = wName(id) + (ownsWeapon(id) ? '' : ' · 未持有');
    setupModPreview();
    mountModWeapon(id);
    modpv.yaw = 0.72;
    if (modpv.model) modpv.model.rotation.y = modpv.yaw;
    renderMods();
    setCoins();
  }

  function renderMods() {
    var id = ui.modWeapon;
    var bs = window.Weapons ? Weapons.baseStats(id) : null;
    if (!bs) return;
    var eff = modEffects(id);

    if (el['md-stats']) {
      var rows = [
        ['伤害', bs.dmg.toFixed(1), (bs.dmg * eff.dmgMul).toFixed(1)],
        ['射速', String(bs.rpm), String(bs.rpm)],
        ['弹匣', String(bs.magSize), String(bs.magSize)],
        ['腰射散布', bs.spread.toFixed(4), (bs.spread * eff.hipMul).toFixed(4)],
        ['开镜散布', bs.adsSpread.toFixed(4), (bs.adsSpread * eff.adsMul).toFixed(4)],
        ['开镜倍率', (bs.zoomBase).toFixed(2) + '×', (bs.zoomBase * eff.zoom).toFixed(2) + '×'],
        ['开镜移速', Math.round(bs.adsSpeed * 100) + '%', Math.round(bs.adsSpeed * eff.adsSpeed * 100) + '%'],
        ['后坐力', bs.recoil.toFixed(3), (bs.recoil * eff.recoilMul).toFixed(3)],
        ['开火音量', Math.round(bs.noise * 100) + '%', Math.round(bs.noise * eff.noise * 100) + '%'],
        ['听觉半径', Math.round(bs.hear * 100) + '%', Math.round(bs.hear * eff.hear * 100) + '%']
      ];
      var html = '<div class="mds-h">数值对比</div>';
      rows.forEach(function (r) {
        var changed = r[1] !== r[2];
        html += '<div class="mds-row' + (changed ? ' up' : '') + '"><span>' + r[0] +
          '</span><i>' + r[1] + '</i><b>' + r[2] + '</b></div>';
      });
      if (bs.trait) html += '<div class="mds-trait"><b>特性 · ' + bs.trait.n + '</b>' + bs.trait.d + '</div>';
      el['md-stats'].innerHTML = html;
    }

    if (el['md-slots']) {
      var owned = ownsWeapon(id);
      var ms = modState(id);
      var h = '';
      SLOTS.forEach(function (s) {
        var cur = ms.equip[s.key];
        var curName = cur ? findMod(s.key, cur).name : '未安装';
        h += '<div class="md-slot"><div class="md-slot-h"><span>' + s.name + '</span>' +
          '<b>已装：' + curName + '</b></div><div class="md-opts">';
        var arr = (MODS[s.key] || []).filter(function (m) { return !m.only || m.only === id; });
        arr.forEach(function (m) {
          var has = ownsMod(id, s.key, m.id);
          var on = cur === m.id;
          var cls = 'md-opt' + (on ? ' on' : '') + (has ? ' owned' : '') +
            ((!has && state.coins < m.price) ? ' poor' : '');
          h += '<button class="' + cls + '" data-slot="' + s.key + '" data-id="' + m.id + '" title="' + m.desc + '" data-desc="' + m.desc + '">' +
            '<span>' + m.name + '</span><i>' + (has ? (on ? '已装配' : '已拥有') : ('CR ' + m.price)) + '</i></button>';
        });
        h += '<button class="md-opt clear' + (cur ? '' : ' on') + '" data-slot="' + s.key + '" data-id="">' +
          '<span>卸下</span><i>' + (cur ? '免费' : '空槽') + '</i></button>';
        h += '</div><div class="md-desc">' + (arr.length ? arr[0].desc : '') + '</div></div>';
      });
      if (!owned) h += '<div class="md-lock">需先购买该枪械才能安装改装件</div>';
      el['md-slots'].innerHTML = h;
    }
    // 枪械涂装（AK-47 三款皮肤）
    if (el['md-skins']) {
      var sl = GUN_SKINS[id] || [];
      if (!sl.length) {
        el['md-skins'].innerHTML = '';
      } else {
        var curSk = gunSkin(id);
        var curObj = sl[0];
        var sh = '<div class="mds-h">枪械涂装</div><div class="mds-skins">';
        sl.forEach(function (s) {
          if (s.id === curSk) curObj = s;
          sh += '<button class="md-skin' + (s.id === curSk ? ' on' : '') + '" data-sid="' + s.id + '" title="' + s.desc + '"><span>' + s.name + '</span></button>';
        });
        sh += '</div><div class="md-skin-desc">' + curObj.desc + '</div>';
        el['md-skins'].innerHTML = sh;
      }
    }
    if (modpv.model) mountModWeapon(id);
  }

  /* ---------------- 皮肤专属登场动画 ---------------- */
  var CINE = {
    ratnik: {
      name: '重甲步兵', tag: 'RATNIK', kicker: 'SKIN INTRO · 重装登场', kind: 'heavy',
      sub: '俄式重型防弹插板 · 全罩头盔 · 红色识别带',
      accent: 0xff3a2a, accent2: 0x8a1c12, end: 5.6, hud: 2.9,
      cam: [
        [0.0, 0.0, 0.62, 3.95, 0, 1.02, 0],
        [1.5, 0.95, 1.02, 3.62, 0, 1.05, 0],
        [4.6, 1.72, 1.32, 3.02, 0, 1.02, 0]
      ]
    },
    jager: {
      name: '联邦特勤', tag: 'JÄGER', kicker: 'SKIN INTRO · 夜视点亮', kind: 'nv',
      sub: '德式斑点迷彩 · 战术胸挂 · 双筒夜视仪',
      accent: 0x9dff5e, accent2: 0x2f6a1c, end: 5.4, hud: 2.6,
      cam: [
        [0.0, 1.35, 1.68, 3.55, 0, 1.1, 0],
        [1.6, 0.62, 1.34, 3.4, 0, 1.06, 0],
        [4.4, -1.5, 1.28, 2.95, 0, 1.02, 0]
      ]
    }
  };

  /* 枪械专属登场动画配置：kind 决定节奏（heavy 重火力 / nv 静默出械） */
  var WCINE = {
    rifle: { tag: 'MK4', kind: 'nv', accent: 0x6ff0c8, end: 5.2, hud: 2.5,
      cam: [[0.0, 0.00, 0.62, 1.20, 0, 0.92, 0], [1.6, 0.52, 0.30, 1.08, 0, 0.92, 0], [4.4, -0.86, 0.22, 0.95, 0, 0.92, 0]] },
    shotgun: { tag: 'BR-12', kind: 'heavy', accent: 0xff8a3a, end: 5.4, hud: 2.7,
      cam: [[0.0, 0.00, 0.16, 1.28, 0, 0.92, 0], [1.5, 0.60, 0.50, 1.10, 0, 0.92, 0], [4.6, 1.02, 0.32, 0.92, 0, 0.92, 0]] },
    sniper: { tag: 'AX-9', kind: 'heavy', accent: 0x9a8cff, end: 5.6, hud: 2.9,
      cam: [[0.0, 0.00, 0.18, 1.34, 0, 0.92, 0], [1.5, 0.66, 0.44, 1.12, 0, 0.92, 0], [4.6, 1.10, 0.30, 0.90, 0, 0.92, 0]] },
    rail: { tag: 'RX-1', kind: 'heavy', accent: 0x8ec4ff, end: 5.6, hud: 2.9,
      cam: [[0.0, 0.00, 0.20, 1.32, 0, 0.92, 0], [1.5, 0.62, 0.48, 1.12, 0, 0.92, 0], [4.6, -1.04, 0.36, 0.92, 0, 0.92, 0]] },
    vk7: { tag: 'VK-7', kind: 'nv', accent: 0x64e8ff, end: 5.2, hud: 2.5,
      cam: [[0.0, 0.88, 0.58, 1.18, 0, 0.92, 0], [1.6, 0.40, 0.28, 1.06, 0, 0.92, 0], [4.4, -0.80, 0.24, 0.94, 0, 0.92, 0]] },
    dm40: { tag: 'DM-40', kind: 'nv', accent: 0xffd166, end: 5.3, hud: 2.6,
      cam: [[0.0, 0.90, 0.60, 1.20, 0, 0.92, 0], [1.6, 0.44, 0.30, 1.08, 0, 0.92, 0], [4.4, -0.88, 0.20, 0.94, 0, 0.92, 0]] },
    pk3: { tag: 'PK-3', kind: 'heavy', accent: 0xff5a4a, end: 5.6, hud: 2.9,
      cam: [[0.0, 0.00, 0.18, 1.30, 0, 0.92, 0], [1.5, 0.64, 0.52, 1.10, 0, 0.92, 0], [4.6, 1.06, 0.34, 0.90, 0, 0.92, 0]] },
    sr9: { tag: 'SR-9', kind: 'nv', accent: 0x5fe8a8, end: 5.2, hud: 2.5,
      cam: [[0.0, 0.86, 0.56, 1.18, 0, 0.92, 0], [1.6, 0.38, 0.26, 1.06, 0, 0.92, 0], [4.4, -0.78, 0.22, 0.94, 0, 0.92, 0]] },
    m14: { tag: 'M14', kind: 'heavy', accent: 0xffb066, end: 5.5, hud: 2.8,
      cam: [[0.0, 0.00, 0.16, 1.30, 0, 0.92, 0], [1.5, 0.62, 0.46, 1.10, 0, 0.92, 0], [4.6, 1.02, 0.30, 0.92, 0, 0.92, 0]] },
    ak74: { tag: 'AK-74N', kind: 'nv', accent: 0xffbf6a, end: 5.3, hud: 2.6,
      cam: [[0.0, 0.90, 0.62, 1.20, 0, 0.92, 0], [1.6, 0.46, 0.30, 1.08, 0, 0.92, 0], [4.4, -0.86, 0.24, 0.94, 0, 0.92, 0]] },
    ump45: { tag: 'UMP45', kind: 'nv', accent: 0x9fd0ff, end: 5.2, hud: 2.5,
      cam: [[0.0, 0.88, 0.58, 1.18, 0, 0.92, 0], [1.6, 0.42, 0.28, 1.06, 0, 0.92, 0], [4.4, -0.82, 0.22, 0.94, 0, 0.92, 0]] },
    ks7: { tag: 'KS-7', kind: 'heavy', accent: 0xff9a4a, end: 5.4, hud: 2.7,
      cam: [[0.0, 0.00, 0.16, 1.28, 0, 0.92, 0], [1.5, 0.58, 0.48, 1.10, 0, 0.92, 0], [4.6, 1.00, 0.32, 0.92, 0, 0.92, 0]] },
    m416: { tag: 'M416', kind: 'nv', accent: 0x6fe8d8, end: 5.2, hud: 2.5,
      cam: [[0.0, 0.00, 0.16, 1.20, 0, 0.92, 0], [1.6, 0.52, 0.34, 1.06, 0, 0.92, 0], [4.4, -0.92, 0.26, 0.94, 0, 0.92, 0]] },
    scar: { tag: 'SC-17', kind: 'nv', accent: 0xffb45a, end: 5.4, hud: 2.6,
      cam: [[0.0, 0.00, 0.16, 1.22, 0, 0.92, 0], [1.6, 0.56, 0.36, 1.08, 0, 0.92, 0], [4.5, -0.96, 0.26, 0.94, 0, 0.92, 0]] },
    g36: { tag: 'G36C', kind: 'nv', accent: 0x8ff0c0, end: 5.1, hud: 2.5,
      cam: [[0.0, 0.00, 0.16, 1.18, 0, 0.92, 0], [1.6, 0.50, 0.32, 1.04, 0, 0.92, 0], [4.3, -0.88, 0.24, 0.92, 0, 0.92, 0]] },
    ak47: { tag: 'AK-47', kind: 'heavy', accent: 0xff5a3a, end: 5.6, hud: 2.9,
      cam: [[0.0, 0.00, 0.18, 1.26, 0, 0.92, 0], [1.6, 0.60, 0.40, 1.10, 0, 0.92, 0], [4.6, -1.02, 0.28, 0.94, 0, 0.92, 0]] },
    ak12: { tag: 'AK-12', kind: 'nv', accent: 0xff8a6a, end: 5.3, hud: 2.6,
      cam: [[0.0, 0.00, 0.16, 1.22, 0, 0.92, 0], [1.6, 0.54, 0.36, 1.08, 0, 0.92, 0], [4.5, -0.94, 0.26, 0.94, 0, 0.92, 0]] },
    bullpup: { tag: 'TX-21', kind: 'nv', accent: 0x6ff0c8, end: 5.2, hud: 2.5,
      cam: [[0.0, 0.84, 0.60, 1.16, 0, 0.92, 0], [1.6, 0.40, 0.26, 1.04, 0, 0.92, 0], [4.4, -0.82, 0.24, 0.94, 0, 0.92, 0]] },
    vector: { tag: 'VL-9', kind: 'nv', accent: 0x64e8ff, end: 5.2, hud: 2.5,
      cam: [[0.0, 0.90, 0.56, 1.16, 0, 0.92, 0], [1.6, 0.38, 0.26, 1.04, 0, 0.92, 0], [4.4, -0.78, 0.22, 0.94, 0, 0.92, 0]] },
    m249: { tag: 'M249', kind: 'heavy', accent: 0xff5a4a, end: 5.6, hud: 2.9,
      cam: [[0.0, 0.00, 0.20, 1.32, 0, 0.92, 0], [1.5, 0.66, 0.50, 1.12, 0, 0.92, 0], [4.6, 1.06, 0.32, 0.92, 0, 0.92, 0]] },
    aa12: { tag: 'AA-12', kind: 'heavy', accent: 0xff8a3a, end: 5.4, hud: 2.7,
      cam: [[0.0, 0.00, 0.18, 1.30, 0, 0.92, 0], [1.5, 0.60, 0.50, 1.10, 0, 0.92, 0], [4.6, 1.02, 0.32, 0.92, 0, 0.92, 0]] },
    p9: { tag: 'P9', kind: 'nv', accent: 0xbfe0ff, end: 5.0, hud: 2.4,
      cam: [[0.0, 0.72, 0.52, 1.14, 0, 0.92, 0], [1.5, 0.34, 0.24, 1.02, 0, 0.92, 0], [4.2, -0.66, 0.20, 0.92, 0, 0.92, 0]] },
    qs9: { tag: 'QS-9', kind: 'nv', accent: 0x9ff4d8, end: 5.1, hud: 2.4,
      cam: [[0.0, 0.74, 0.54, 1.14, 0, 0.92, 0], [1.5, 0.36, 0.24, 1.02, 0, 0.92, 0], [4.2, -0.70, 0.20, 0.92, 0, 0.92, 0]] },
    r357: { tag: 'R-357', kind: 'nv', accent: 0xffd166, end: 5.0, hud: 2.4,
      cam: [[0.0, 0.70, 0.52, 1.10, 0, 0.92, 0], [1.5, 0.34, 0.24, 1.00, 0, 0.92, 0], [4.2, -0.64, 0.20, 0.90, 0, 0.92, 0]] }
  };

  var cine = {
    box: null, cv: null, rd: null, sc: null, cam: null, pivot: null,
    key: null, rim: null, fill: null, spot: null, amb: null,
    beam: null, shock: null, ring: null, hudEl: null, hud: {},
    model: null, id: null, raf: 0, playing: false
  };

  function cineSeg(t, a, b) { return clamp01((t - a) / (b - a)); }
  function cineLerp(a, b, k) { return a + (b - a) * k; }
  function cineOut(k) { return 1 - Math.pow(1 - k, 3); }
  function cineInOut(k) { return k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; }

  function cineBuild() {
    if (cine.box) return;
    var box = document.createElement('div');
    box.id = 'skin-cine';
    box.innerHTML =
      '<canvas id="cine-canvas"></canvas>' +
      '<div class="cine-bar top"></div><div class="cine-bar bot"></div>' +
      '<div class="cine-hud">' +
        '<div class="cine-kicker"></div>' +
        '<div class="cine-name"></div>' +
        '<div class="cine-tag"></div>' +
        '<div class="cine-sub"></div>' +
      '</div>' +
      '<div class="cine-hint">ESC 跳过</div>' +
      '<button class="cine-skip" type="button">跳过 ▸</button>';
    document.body.appendChild(box);
    cine.box = box;
    cine.cv = box.querySelector('#cine-canvas');
    cine.hudEl = box.querySelector('.cine-hud');
    cine.hud.kicker = box.querySelector('.cine-kicker');
    cine.hud.name = box.querySelector('.cine-name');
    cine.hud.tag = box.querySelector('.cine-tag');
    cine.hud.sub = box.querySelector('.cine-sub');
    movieBind(box.querySelector('.cine-skip'));
    box.addEventListener('click', function (e) {
      if (e.target === cine.cv) cineClose();
    });

    cine.rd = mkRenderer(cine.cv);
    cine.sc = new THREE.Scene();
    cine.cam = new THREE.PerspectiveCamera(38, 1, 0.05, 60);

    cine.key = new THREE.DirectionalLight(0xdff0ff, 0);
    cine.key.position.set(2.6, 3.6, 2.6);
    cine.sc.add(cine.key);
    cine.rim = new THREE.DirectionalLight(0xffffff, 0);
    cine.rim.position.set(-2.6, 2.1, -2.2);
    cine.sc.add(cine.rim);
    cine.fill = new THREE.DirectionalLight(0xffffff, 0);
    cine.fill.position.set(1.7, 0.9, -2.6);
    cine.sc.add(cine.fill);
    cine.amb = new THREE.AmbientLight(0x223038, 0.15);
    cine.sc.add(cine.amb);
    cine.spot = new THREE.SpotLight(0xffffff, 0, 9, 0.55, 0.7, 1.2);
    cine.spot.position.set(0, 5.2, 0.4);
    cine.spot.target.position.set(0, 0.9, 0);
    cine.sc.add(cine.spot);
    cine.sc.add(cine.spot.target);

    var disc = new THREE.Mesh(
      new THREE.CircleGeometry(1.5, 48),
      new THREE.MeshBasicMaterial({ color: 0x0a1418, transparent: true, opacity: 0.9 })
    );
    disc.rotation.x = -Math.PI / 2;
    cine.sc.add(disc);

    cine.ring = new THREE.Mesh(
      new THREE.RingGeometry(1.16, 1.3, 64),
      new THREE.MeshBasicMaterial({ color: 0x5ff0d8, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    cine.ring.rotation.x = -Math.PI / 2;
    cine.ring.position.y = 0.004;
    cine.sc.add(cine.ring);
    cine.sc.add(contactShadow(1.1, 0.72, 0.006));

    cine.shock = new THREE.Mesh(
      new THREE.RingGeometry(0.74, 0.94, 64),
      new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false })
    );
    cine.shock.rotation.x = -Math.PI / 2;
    cine.shock.position.y = 0.012;
    cine.sc.add(cine.shock);

    cine.beam = new THREE.Mesh(
      new THREE.PlaneGeometry(2.8, 0.05),
      new THREE.MeshBasicMaterial({ color: 0xff3a2a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide })
    );
    cine.beam.rotation.x = -Math.PI / 2;
    cine.beam.position.y = 0.02;
    cine.sc.add(cine.beam);

    cine.pivot = new THREE.Group();
    cine.sc.add(cine.pivot);
  }

  function movieBind(btn) {
    if (btn) btn.onclick = function (e) { e.stopPropagation(); cineClose(); };
  }

  function cineCamAt(keys, t) {
    var a = keys[0], b = keys[keys.length - 1];
    for (var i = 0; i < keys.length - 1; i++) {
      if (t <= keys[i + 1][0]) { a = keys[i]; b = keys[i + 1]; break; }
    }
    var k = cineInOut(clamp01((t - a[0]) / Math.max(0.001, b[0] - a[0])));
    cine.cam.position.set(
      cineLerp(a[1], b[1], k), cineLerp(a[2], b[2], k), cineLerp(a[3], b[3], k)
    );
    cine.cam.lookAt(cineLerp(a[4], b[4], k), cineLerp(a[5], b[5], k), cineLerp(a[6], b[6], k));
  }

  function playSkinIntro(id) {
    var cfg = CINE[id];
    if (!cfg) return false;
    cineBuild();
    if (cine.model) {
      cine.pivot.remove(cine.model);
      disposeTree(cine.model);
      cine.model = null;
    }
    var body = buildBodyModel(skinPalette(id));
    body.rotation.y = Math.PI;
    cine.model = body;
    cine.pivot.add(body);

    cine.rim.color.setHex(cfg.accent);
    cine.fill.color.setHex(cfg.accent2);
    cine.beam.material.color.setHex(cfg.accent);
    cine.shock.material.color.setHex(cfg.accent);
    cine.ring.material.color.setHex(cfg.accent);
    cine.beam.material.opacity = 0;
    cine.shock.material.opacity = 0;
    cine.shock.scale.setScalar(0.4);
    cine.beam.position.y = 0.02;

    cine.hud.kicker.textContent = cfg.kicker;
    cine.hud.name.textContent = cfg.name;
    cine.hud.tag.textContent = cfg.tag;
    cine.hud.sub.textContent = cfg.sub;
    cine.hud.tag.style.color = '#' + ('000000' + cfg.accent.toString(16)).slice(-6);
    cine.hudEl.classList.remove('show');

    var w = window.innerWidth, h = window.innerHeight;
    cine.rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    cine.rd.setSize(w, h, false);
    cine.cv.style.width = '100%';
    cine.cv.style.height = '100%';
    cine.cam.aspect = w / h;
    cine.cam.updateProjectionMatrix();

    cine.id = id;
    cine.playing = true;
    cine.box.classList.remove('closing');
    cine.box.classList.add('active');

    var start = performance.now();
    var hudShown = false;
    function frame(now) {
      if (!cine.playing) return;
      var t = (now - start) / 1000;
      cineUpdate(t, cfg);
      cine.rd.render(cine.sc, cine.cam);
      if (!hudShown && t >= cfg.hud) {
        hudShown = true;
        cine.hudEl.classList.add('show');
      }
      if (t > cfg.end + 0.9) { cineClose(); return; }
      cine.raf = requestAnimationFrame(frame);
    }
    cine.raf = requestAnimationFrame(frame);
    return true;
  }

  function cineUpdate(t, cfg) {
    var heavy = cfg.kind === 'heavy';
    // 镜头
    cineCamAt(cfg.cam, t);
    // 光照拉起
    if (heavy) {
      cine.key.intensity = cineLerp(0.12, 1.15, cineSeg(t, 0.1, 1.25));
      cine.rim.intensity = cineLerp(0, 2.0, cineSeg(t, 0.55, 1.5));
      cine.fill.intensity = cineLerp(0, 0.55, cineSeg(t, 0.5, 1.4));
      cine.spot.intensity = cineLerp(0, 2.8, cineSeg(t, 0.15, 1.0));
      cine.amb.intensity = cineLerp(0.12, 0.6, cineSeg(t, 0.15, 1.2));
    } else {
      cine.key.intensity = cineLerp(0.05, 1.6, cineSeg(t, 0.9, 2.6));
      cine.rim.intensity = cineLerp(0, 2.3, cineSeg(t, 0.5, 1.5));
      cine.fill.intensity = cineLerp(0, 0.7, cineSeg(t, 1.0, 2.2));
      cine.spot.intensity = cineLerp(0, 2.6, cineSeg(t, 1.1, 2.4)) + Math.sin(t * 7) * 0.12 * cineSeg(t, 1.1, 1.8);
      cine.amb.intensity = cineLerp(0.1, 0.86, cineSeg(t, 0.8, 2.3));
    }
    // 人物
    if (heavy) {
      var rise = cineOut(cineSeg(t, 0.3, 1.0));
      cine.model.position.y = cineLerp(-0.62, 0, rise);
      var sc = cineLerp(0.84, 1, rise);
      if (t > 0.94 && t < 1.4) sc *= 1 + Math.sin(cineSeg(t, 0.94, 1.4) * Math.PI) * 0.035;
      cine.model.scale.setScalar(sc);
      cine.model.rotation.y = Math.PI + cineLerp(-0.55, 0.42, cineInOut(cineSeg(t, 0.1, 5.4)));
      // 扫描线自下而上 + 落地冲击波 + 震屏
      var beamUp = cineSeg(t, 0.12, 1.05);
      cine.beam.position.y = cineLerp(0.02, 2.42, beamUp);
      cine.beam.material.opacity = 0.95 * (1 - cineSeg(t, 1.0, 1.45));
      var sh = cineSeg(t, 0.9, 1.75);
      cine.shock.scale.setScalar(cineLerp(0.5, 2.9, cineOut(sh)));
      cine.shock.material.opacity = t < 0.9 ? 0 : 0.85 * (1 - sh);
      if (t > 0.9 && t < 1.45) {
        var amp = (1 - cineSeg(t, 0.9, 1.45)) * 0.05;
        cine.cam.position.x += (Math.random() - 0.5) * amp;
        cine.cam.position.y += (Math.random() - 0.5) * amp;
      }
    } else {
      cine.model.position.y = cineLerp(0.06, 0, cineOut(cineSeg(t, 0.2, 1.2)));
      cine.model.scale.setScalar(cineLerp(0.97, 1, cineOut(cineSeg(t, 0.2, 1.4))));
      cine.model.rotation.y = Math.PI + cineLerp(0.95, -0.3, cineInOut(cineSeg(t, 0.15, 3.6)));
      // 绿色扫描自上而下
      cine.beam.position.y = cineLerp(2.42, 0.12, cineSeg(t, 1.1, 2.5));
      cine.beam.material.opacity = 0.8 * (1 - cineSeg(t, 2.3, 2.8));
      var sh2 = cineSeg(t, 1.1, 2.0);
      cine.shock.scale.setScalar(cineLerp(0.4, 1.9, cineOut(sh2)));
      cine.shock.material.opacity = t < 1.1 ? 0 : 0.7 * (1 - sh2);
    }
    cine.ring.material.opacity = 0.22 + Math.sin(t * 2.6) * 0.1;
  }

  /* ---------------- 枪械专属登场动画 ---------------- */
  // 相机关键帧：x / z 按枪身尺寸缩放，y 为「悬浮高度 + 偏移」
  function weaponCamKeys(cam, d, heavy) {
    var kx = heavy ? 0.8 : 0.55;
    var out = [];
    for (var i = 0; i < cam.length; i++) {
      var k = cam[i];
      out.push([k[0], k[1] * d * kx, k[5] + k[2], k[3] * d, 0, k[5], 0]);
    }
    return out;
  }

  function weaponIntroSub(id) {
    var meta = findMeta(id);
    var st = window.Weapons ? Weapons.baseStats(id) : null;
    var s = meta ? meta.role : '';
    if (st) s += ' · ' + st.rpm + ' 发/分 · ' + st.magSize + ' 发弹匣';
    return s;
  }

  function playWeaponIntro(id) {
    var cfg = WCINE[id];
    if (!cfg || !window.Weapons) return false;
    cineBuild();
    if (cine.model) {
      cine.pivot.remove(cine.model);
      disposeTree(cine.model);
      cine.model = null;
    }

    var m = Weapons.buildModelById(id, modEffects(id).mods);
    var sz = new THREE.Vector3(1.4, 0.34, 0.3);
    var box = new THREE.Box3().setFromObject(m);
    if (box.isEmpty() === false) {
      var c = box.getCenter(new THREE.Vector3());
      m.position.set(-c.x, -c.y, -c.z);
      box.getSize(sz);
    }
    var holder = new THREE.Group();
    holder.add(m);
    holder.position.y = 0.92;
    holder.rotation.y = 1.62;
    cine.model = holder;
    cine.pivot.add(holder);

    // 按枪身尺寸自适应机位距离，长短枪都能整枪入镜
    var planeR = 0.5 * Math.sqrt(sz.x * sz.x + sz.z * sz.z);
    var aspect = window.innerWidth / Math.max(1, window.innerHeight);
    var tanV = Math.tan(cine.cam.fov * Math.PI / 360);
    var dist = Math.max(
      planeR / (tanV * Math.max(0.9, aspect)),
      0.5 * sz.y / tanV,
      0.6
    ) * 1.18;

    var accent2 = ((Math.round(((cfg.accent >> 16) & 255) * 0.45) << 16) |
      (Math.round(((cfg.accent >> 8) & 255) * 0.45) << 8) |
      Math.round((cfg.accent & 255) * 0.45));

    cine.rim.color.setHex(cfg.accent);
    cine.fill.color.setHex(accent2);
    cine.beam.material.color.setHex(cfg.accent);
    cine.shock.material.color.setHex(cfg.accent);
    cine.ring.material.color.setHex(cfg.accent);
    cine.beam.material.opacity = 0;
    cine.shock.material.opacity = 0;
    cine.shock.scale.setScalar(0.4);
    cine.beam.position.y = 0.86;

    cine.hud.kicker.textContent = cfg.kind === 'heavy' ? 'WEAPON INTRO · 重火力出械' : 'WEAPON INTRO · 冷场出械';
    cine.hud.name.textContent = wName(id);
    cine.hud.tag.textContent = cfg.tag;
    cine.hud.sub.textContent = weaponIntroSub(id);
    cine.hud.tag.style.color = '#' + ('000000' + cfg.accent.toString(16)).slice(-6);
    cine.hudEl.classList.remove('show');

    var w = window.innerWidth, h = window.innerHeight;
    cine.rd.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    cine.rd.setSize(w, h, false);
    cine.cv.style.width = '100%';
    cine.cv.style.height = '100%';
    cine.cam.aspect = w / h;
    cine.cam.updateProjectionMatrix();

    var rt = { kind: cfg.kind, cam: weaponCamKeys(cfg.cam, dist, cfg.kind === 'heavy'), end: cfg.end, hud: cfg.hud };

    cine.id = 'w:' + id;
    cine.playing = true;
    cine.box.classList.remove('closing');
    cine.box.classList.add('active');

    var start = performance.now();
    var hudShown = false;
    function frame(now) {
      if (!cine.playing) return;
      var t = (now - start) / 1000;
      cineWeaponUpdate(t, rt);
      cine.rd.render(cine.sc, cine.cam);
      if (!hudShown && t >= rt.hud) {
        hudShown = true;
        cine.hudEl.classList.add('show');
      }
      if (t > rt.end + 0.9) { cineClose(); return; }
      cine.raf = requestAnimationFrame(frame);
    }
    cine.raf = requestAnimationFrame(frame);
    return true;
  }

  function cineWeaponUpdate(t, cfg) {
    var heavy = cfg.kind === 'heavy';
    var g = cine.model;
    cineCamAt(cfg.cam, t);
    if (heavy) {
      cine.key.intensity = cineLerp(0.12, 1.22, cineSeg(t, 0.1, 1.2));
      cine.rim.intensity = cineLerp(0, 1.95, cineSeg(t, 0.55, 1.5));
      cine.fill.intensity = cineLerp(0, 0.6, cineSeg(t, 0.5, 1.4));
      cine.spot.intensity = cineLerp(0, 2.7, cineSeg(t, 0.15, 1.0));
      cine.amb.intensity = cineLerp(0.12, 0.58, cineSeg(t, 0.15, 1.2));
    } else {
      cine.key.intensity = cineLerp(0.05, 1.7, cineSeg(t, 0.85, 2.4));
      cine.rim.intensity = cineLerp(0, 2.1, cineSeg(t, 0.5, 1.5));
      cine.fill.intensity = cineLerp(0, 0.75, cineSeg(t, 0.95, 2.1));
      cine.spot.intensity = cineLerp(0, 2.45, cineSeg(t, 1.05, 2.3)) + Math.sin(t * 7) * 0.11 * cineSeg(t, 1.05, 1.7);
      cine.amb.intensity = cineLerp(0.1, 0.82, cineSeg(t, 0.75, 2.2));
    }
    if (!g) return;

    if (heavy) {
      // 抬升 + 落地冲击 + 红色（按武器色）扫描自下而上
      var rise = cineOut(cineSeg(t, 0.3, 1.0));
      g.position.y = cineLerp(0.3, 0.92, rise);
      var sc = cineLerp(0.84, 1, rise);
      if (t > 0.94 && t < 1.4) sc *= 1 + Math.sin(cineSeg(t, 0.94, 1.4) * Math.PI) * 0.03;
      g.scale.setScalar(sc);
      g.rotation.y = 1.62 + cineLerp(-0.15, 0.32, cineInOut(cineSeg(t, 0.1, 5.4)));
      g.rotation.x = cineLerp(0.1, -0.04, cineSeg(t, 0.2, 4.8));

      cine.beam.position.y = cineLerp(0.3, 1.56, cineSeg(t, 0.12, 1.05));
      cine.beam.material.opacity = 0.95 * (1 - cineSeg(t, 1.0, 1.45));
      var sh = cineSeg(t, 0.9, 1.75);
      cine.shock.scale.setScalar(cineLerp(0.5, 2.9, cineOut(sh)));
      cine.shock.material.opacity = t < 0.9 ? 0 : 0.85 * (1 - sh);
      if (t > 0.9 && t < 1.45) {
        var amp = (1 - cineSeg(t, 0.9, 1.45)) * 0.045;
        cine.cam.position.x += (Math.random() - 0.5) * amp;
        cine.cam.position.y += (Math.random() - 0.5) * amp;
      }
    } else {
      // 暗场点亮 + 缓慢自转展示枪身 + 扫描自上而下
      g.position.y = cineLerp(0.99, 0.92, cineOut(cineSeg(t, 0.2, 1.2))) + Math.sin(t * 1.7) * 0.012;
      g.scale.setScalar(cineLerp(0.96, 1, cineOut(cineSeg(t, 0.2, 1.4))));
      g.rotation.y = 1.62 + cineLerp(-0.42, 0.34, cineInOut(cineSeg(t, 0.15, 4.0)));
      g.rotation.x = cineLerp(0.08, -0.03, cineSeg(t, 0.2, 4.2));

      cine.beam.position.y = cineLerp(1.56, 0.3, cineSeg(t, 1.05, 2.45));
      cine.beam.material.opacity = 0.8 * (1 - cineSeg(t, 2.25, 2.75));
      var sh2 = cineSeg(t, 1.05, 1.95);
      cine.shock.scale.setScalar(cineLerp(0.4, 1.9, cineOut(sh2)));
      cine.shock.material.opacity = t < 1.05 ? 0 : 0.7 * (1 - sh2);
    }
    cine.ring.material.opacity = 0.2 + Math.sin(t * 2.6) * 0.09;
  }

  function cineClose() {
    if (!cine.playing) return;
    cine.playing = false;
    if (cine.raf) cancelAnimationFrame(cine.raf);
    cine.raf = 0;
    cine.box.classList.add('closing');
    setTimeout(function () {
      if (!cine.playing && cine.box) cine.box.classList.remove('active', 'closing');
    }, 380);
  }

  document.addEventListener('keydown', function (e) {
    if (cine.playing && (e.key === 'Escape' || e.keyCode === 27)) cineClose();
  });

  /* ---------------- 事件 ---------------- */
  function bindUI() {
    var grid = el['ar-grid'];
    if (grid) {
      grid.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.arc-btn') : null;
        var cineBtn = e.target.closest ? e.target.closest('.arc-cine-btn') : null;
        var card = e.target.closest ? e.target.closest('.ar-card') : null;
        if (!card) return;
        var kind = card.dataset.kind, id = card.dataset.id;
        if (kind === 'weapon') {
          if (cineBtn) { playWeaponIntro(id); return; }
          if (btn) {
            var ownedW = ownsWeapon(id);
            var wr = ownedW ? equipWeapon(id) : buyWeapon(id);
            tip(wr.msg);
            buildCards();
            if (!ownedW && wr.ok && WCINE[id]) {
              setTimeout(function () { playWeaponIntro(id); }, 240);
            }
            return;
          }
          openMods(id);
          return;
        }
        // 皮肤：专属登场皮肤点击卡片观看动画，按钮仍负责购买 / 换装
        if (btn) {
          var ownedBefore = ownsSkin(id);
          var res = ownedBefore ? equipSkin(id) : buySkin(id);
          tip(res.msg);
          buildCards();
          if (!ownedBefore && res.ok && CINE[id]) {
            setTimeout(function () { playSkinIntro(id); }, 240);
          }
          return;
        }
        if (CINE[id]) { playSkinIntro(id); return; }
        if (!ownsSkin(id)) tip(buySkin(id).msg);
        else tip(equipSkin(id).msg);
        buildCards();
      });
    }

    var tabs = document.querySelectorAll('#screen-armory .ar-tab');
    for (var i = 0; i < tabs.length; i++) {
      tabs[i].addEventListener('click', function () {
        ui.tab = this.dataset.tab;
        buildCards();
      });
    }

    var btnArmory = document.getElementById('btn-armory');
    if (btnArmory) btnArmory.addEventListener('click', function () {
      AbAudio.init && AbAudio.init();
      document.getElementById('screen-title').classList.remove('active');
      document.getElementById('screen-armory').classList.add('active');
      ui.tab = 'weapon';
      buildCards();
      setCoins();
      tip('点击枪械卡片进入改装台');
    });

    var btnArBack = document.getElementById('btn-ar-back');
    if (btnArBack) btnArBack.addEventListener('click', function () {
      document.getElementById('screen-armory').classList.remove('active');
      document.getElementById('screen-title').classList.add('active');
      refreshHome();
    });

    var btnModBack = document.getElementById('btn-mod-back');
    if (btnModBack) btnModBack.addEventListener('click', function () {
      document.getElementById('screen-mod').classList.remove('active');
      document.getElementById('screen-armory').classList.add('active');
      buildCards();
      setCoins();
    });

    var skinsEl = el['md-skins'];
    if (skinsEl) {
      skinsEl.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.md-skin') : null;
        if (!btn) return;
        if (!ownsWeapon(ui.modWeapon)) { tip('请先购买该枪械'); return; }
        var res = setGunSkin(ui.modWeapon, btn.dataset.sid);
        tip(res.msg);
        mountModWeapon(ui.modWeapon);
        renderMods();
      });
    }
    var slots = el['md-slots'];
    if (slots) {
      // 悬停配件按钮时，下方说明切换为该配件的效果说明
      slots.addEventListener('mouseover', function (e) {
        var btn = e.target.closest ? e.target.closest('.md-opt') : null;
        if (!btn || !btn.dataset.desc) return;
        var box = btn.closest ? btn.closest('.md-slot') : null;
        var dd = box ? box.querySelector('.md-desc') : null;
        if (dd) dd.textContent = btn.dataset.desc;
      });
      slots.addEventListener('click', function (e) {
        var btn = e.target.closest ? e.target.closest('.md-opt') : null;
        if (!btn) return;
        var slot = btn.dataset.slot, id = btn.dataset.id;
        var wid = ui.modWeapon;
        if (!ownsWeapon(wid)) { tip('请先购买该枪械'); return; }
        if (!id) { tip(equipMod(wid, slot, null).msg); }
        else if (!ownsMod(wid, slot, id)) { tip(buyMod(wid, slot, id).msg); }
        else if (modState(wid).equip[slot] === id) { tip(equipMod(wid, slot, null).msg); }
        else { tip(equipMod(wid, slot, id).msg); }
        renderMods();
        setCoins();
      });
    }
  }

  /* ---------------- 结算面板 ---------------- */
  function renderSettle(res) {
    if (!res) return;
    if (el['ec-total']) el['ec-total'].textContent = (res.total > 0 ? '+' : '') + res.total + ' CR';
    if (el['ec-list']) {
      el['ec-list'].innerHTML = '';
      res.lines.forEach(function (l) {
        var li = document.createElement('li');
        li.className = 'ec-row' + (l.v ? '' : ' zero');
        li.innerHTML = '<span>' + l.k + '</span><b>' + (l.v ? '+' + l.v : '0') + '</b>';
        el['ec-list'].appendChild(li);
      });
    }
    if (el['ec-bal']) el['ec-bal'].textContent = res.balance;
  }

  /* ================= 对外接口 ================= */
  function init() {
    load();
    cacheEl();
    bindUI();
    setupHome();
    setupModPreview();
    setCoins();
    refreshHome();
  }

  return {
    init: init,
    frame: frame,
    coins: coins,
    settle: settle,
    renderSettle: renderSettle,
    ownsWeapon: ownsWeapon,
    ownsSkin: ownsSkin,
    ownsMod: ownsMod,
    equippedWeapon: equippedWeapon,
    equippedSecondary: equippedSecondary,
    equippedSkin: equippedSkin,
    ownedWeaponIds: ownedWeaponIds,
    loadout: loadout,
    modEffects: modEffects,
    skinPalette: skinPalette,
    gunSkin: gunSkin,
    gunSkinColors: gunSkinColors,
    gunSkins: function (id) { return GUN_SKINS[id] || []; },
    setGunSkin: setGunSkin,
    buildBodyModel: buildBodyModel,
    attachBodyGun: attachBodyGun,
    drawPortrait: drawPortrait,
    buyWeapon: buyWeapon,
    buySkin: buySkin,
    buyMod: buyMod,
    equipWeapon: equipWeapon,
    equipSkin: equipSkin,
    equipMod: equipMod,
    openMods: openMods,
    playSkinIntro: playSkinIntro,
    closeSkinIntro: cineClose,
    playWeaponIntro: playWeaponIntro,
    refresh: refreshAll,
    weaponMeta: function () { return WEAPON_META; },
    skins: function () { return SKINS; },
    mods: function () { return MODS; },
    on: function (k, fn) { hooks[k] = fn; }
  };
})();
