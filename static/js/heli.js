/* ============================================================
   深渊协议 · 撤离直升机
   细致化模型：机身 / 座舱玻璃 / 滑动舱门 / 起落橇 / 主旋翼 / 尾桨
   机腹搜索灯、航行灯与防撞灯、机身救援涂装与编号、机舱内部座椅与仪表
   ============================================================ */
window.Heli = (function () {
  'use strict';

  function SM(hex, rough, metal) {
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: rough == null ? 0.6 : rough,
      metalness: metal == null ? 0.35 : metal,
      flatShading: true
    });
  }
  function basic(hex, opacity) {
    return new THREE.MeshBasicMaterial({ color: hex, transparent: opacity != null, opacity: opacity == null ? 1 : opacity });
  }
  function bx(p, w, h, d, m, x, y, z) {
    var e = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    e.position.set(x, y, z);
    p.add(e);
    return e;
  }
  function cy(p, rt, rb, h, m, x, y, z, rx, rz, seg) {
    var e = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg || 12), m);
    e.position.set(x, y, z);
    if (rx) e.rotation.x = rx;
    if (rz) e.rotation.z = rz;
    p.add(e);
    return e;
  }
  function sp(p, r, m, x, y, z, seg) {
    var e = new THREE.Mesh(new THREE.SphereGeometry(r, seg || 8, seg ? seg - 2 : 6), m);
    e.position.set(x, y, z);
    p.add(e);
    return e;
  }

  // 机身侧面的救援编号贴图（黄底黑字）
  function makeRegTexture() {
    var cv = document.createElement('canvas');
    cv.width = 512; cv.height = 96;
    var c = cv.getContext('2d');
    c.fillStyle = '#d8a94a';
    c.fillRect(0, 0, 512, 96);
    c.fillStyle = '#1a1d1c';
    c.font = 'bold 64px "Helvetica Neue", Arial, sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText('RESCUE 07', 256, 52);
    return new THREE.CanvasTexture(cv);
  }

  function build() {
    var g = new THREE.Group();

    var bodyM = SM(0x3c4a44, 0.62, 0.42);
    var bodyDarkM = SM(0x2b3532, 0.6, 0.45);
    var bellyM = SM(0x222a28, 0.68, 0.4);
    var darkM = SM(0x151a19, 0.72, 0.35);
    var steelM = SM(0x8d9a96, 0.38, 0.72);
    var accentM = SM(0xd8a94a, 0.5, 0.4);
    var innerM = SM(0x1c2221, 0.78, 0.2);
    var glassM = new THREE.MeshStandardMaterial({
      color: 0x0e1c20, roughness: 0.62, metalness: 0.05,
      transparent: true, opacity: 0.6, flatShading: true
    });
    var screenM = basic(0x5fe8cf);
    var redM = basic(0xff3a2a);
    var greenM = basic(0x3aff8a);
    var whiteM = basic(0xfff3d0);

    /* ---------- 起落橇 ---------- */
    [-1, 1].forEach(function (sd) {
      cy(g, 0.075, 0.075, 3.5, steelM, sd * 1.0, 0.16, 0.35, Math.PI / 2, 0, 10);
      // 橇头 / 橇尾上翘
      cy(g, 0.07, 0.075, 0.5, steelM, sd * 1.0, 0.24, -1.55, Math.PI / 2 + 0.32, 0, 10);
      cy(g, 0.07, 0.075, 0.42, steelM, sd * 1.0, 0.23, 2.2, Math.PI / 2 - 0.3, 0, 10);
      // 前后横管
      cy(g, 0.06, 0.06, 2.0, steelM, 0, 0.16, -1.02, 0, Math.PI / 2, 10);
      cy(g, 0.06, 0.06, 2.0, steelM, 0, 0.16, 1.66, 0, Math.PI / 2, 10);
      // 支柱
      bx(g, 0.085, 0.72, 0.085, bodyDarkM, sd * 0.66, 0.5, -0.86).rotation.z = sd * 0.34;
      bx(g, 0.085, 0.72, 0.085, bodyDarkM, sd * 0.66, 0.5, 1.42).rotation.z = sd * 0.34;
      // 橇上防滑踏板
      bx(g, 0.16, 0.03, 0.7, darkM, sd * 1.0, 0.23, 0.1);
    });

    /* ---------- 机身主体 ---------- */
    bx(g, 2.0, 0.6, 3.2, bellyM, 0, 0.82, 0.25);            // 机腹
    // 客舱：分块搭建，左右各留一个滑动舱门开口（门洞 z -0.18 ~ 1.3）
    bx(g, 2.28, 0.34, 3.3, bodyM, 0, 2.08, 0.3);             // 舱顶
    bx(g, 2.28, 0.2, 3.3, bodyM, 0, 0.82, 0.3);              // 舱底
    bx(g, 2.28, 1.5, 0.3, bodyM, 0, 1.5, -1.4);              // 前隔舱
    bx(g, 2.28, 1.5, 0.3, bodyM, 0, 1.5, 1.8);               // 后隔舱
    [-1, 1].forEach(function (sd) {
      // 门洞前段 / 后段 / 上沿 / 下沿
      bx(g, 0.15, 1.44, 1.46, bodyM, sd * 1.065, 1.5, -0.92);
      bx(g, 0.15, 1.44, 0.66, bodyM, sd * 1.065, 1.5, 1.63);
      bx(g, 0.15, 0.32, 1.5, bodyM, sd * 1.065, 2.0, 0.56);
      bx(g, 0.15, 0.2, 1.5, bodyM, sd * 1.065, 0.82, 0.56);
      // 门框饰条
      bx(g, 0.17, 0.05, 0.06, bodyDarkM, sd * 1.065, 1.94, -0.18);
      bx(g, 0.17, 0.05, 0.06, bodyDarkM, sd * 1.065, 1.94, 1.3);
      bx(g, 0.17, 0.05, 1.54, bodyDarkM, sd * 1.065, 0.88, 0.56);
    });
    bx(g, 1.92, 0.38, 2.9, bodyM, 0, 2.34, 0.35);           // 舱顶过渡
    bx(g, 1.9, 0.86, 0.85, bodyM, 0, 1.16, -1.82);          // 机头下段
    bx(g, 1.2, 0.42, 0.7, bellyM, 0, 0.88, -2.16);          // 下颌
    // 机身腰线涂装
    bx(g, 2.31, 0.1, 3.32, accentM, 0, 1.02, 0.3);
    bx(g, 2.31, 0.04, 3.32, darkM, 0, 1.12, 0.3);

    /* ---------- 座舱玻璃 ---------- */
    var wsl = bx(g, 0.86, 0.86, 0.05, glassM, -0.47, 1.72, -1.6);
    wsl.rotation.set(-0.52, 0.2, 0);
    var wsr = bx(g, 0.86, 0.86, 0.05, glassM, 0.47, 1.72, -1.6);
    wsr.rotation.set(-0.52, -0.2, 0);
    var chin = bx(g, 0.94, 0.5, 0.05, glassM, 0, 1.16, -2.26);
    chin.rotation.x = -0.2;
    // 风挡立柱
    bx(g, 0.09, 0.92, 0.09, bodyDarkM, 0, 1.74, -1.62).rotation.x = -0.5;
    bx(g, 0.06, 0.9, 0.06, bodyDarkM, -0.86, 1.73, -1.58).rotation.set(-0.5, 0.2, 0);
    bx(g, 0.06, 0.9, 0.06, bodyDarkM, 0.86, 1.73, -1.58).rotation.set(-0.5, -0.2, 0);
    // 侧窗
    [-1, 1].forEach(function (sd) {
      bx(g, 0.05, 0.56, 1.0, glassM, sd * 1.16, 1.76, -0.72);
      bx(g, 0.05, 0.05, 1.04, bodyDarkM, sd * 1.16, 2.04, -0.72);
      bx(g, 0.05, 0.05, 1.04, bodyDarkM, sd * 1.16, 1.48, -0.72);
    });

    /* ---------- 滑动舱门（右侧开向撤离点） ---------- */
    function makeDoor(sd) {
      var dg = new THREE.Group();
      dg.position.set(sd * 1.17, 0, 0.58);
      bx(dg, 0.07, 1.18, 1.4, bodyM, 0, 1.36, 0);
      bx(dg, 0.03, 0.44, 0.72, glassM, sd * 0.02, 1.68, -0.12);
      bx(dg, 0.075, 0.1, 1.4, accentM, 0, 0.85, 0);
      bx(dg, 0.075, 0.05, 1.4, darkM, 0, 1.0, 0);
      bx(dg, 0.05, 0.06, 0.2, steelM, sd * 0.05, 1.28, -0.56);
      bx(dg, 0.05, 0.3, 0.06, steelM, sd * 0.05, 1.14, 0.6);
      g.add(dg);
      return dg;
    }
    var doorR = makeDoor(1);
    var doorL = makeDoor(-1);
    // 门轨
    [-1, 1].forEach(function (sd) {
      bx(g, 0.05, 0.05, 1.9, steelM, sd * 1.19, 1.98, 0.62);
      bx(g, 0.05, 0.05, 1.9, steelM, sd * 1.19, 0.78, 0.62);
    });

    /* ---------- 机舱内部 ---------- */
    bx(g, 2.0, 0.08, 3.0, innerM, 0, 0.9, 0.3);             // 舱内地板
    bx(g, 1.8, 0.42, 0.42, darkM, 0, 1.28, -1.42);          // 仪表台
    bx(g, 0.5, 0.26, 0.03, screenM, -0.5, 1.36, -1.2);      // 左屏
    bx(g, 0.5, 0.26, 0.03, screenM, 0.5, 1.36, -1.2);       // 右屏
    bx(g, 0.34, 0.18, 0.03, screenM, 0, 1.24, -1.18);       // 中屏
    [-1, 1].forEach(function (sd) {
      // 座椅（坐垫 + 靠背 + 头枕）
      bx(g, 0.52, 0.12, 0.5, darkM, sd * 0.55, 1.06, -0.72);
      bx(g, 0.52, 0.56, 0.12, darkM, sd * 0.55, 1.34, -0.45);
      bx(g, 0.3, 0.18, 0.1, bodyDarkM, sd * 0.55, 1.68, -0.44);
      // 后排座椅
      bx(g, 0.52, 0.12, 0.5, darkM, sd * 0.55, 1.06, 0.5);
      bx(g, 0.52, 0.56, 0.12, darkM, sd * 0.55, 1.34, 0.77);
      // 操纵杆
      cy(g, 0.02, 0.02, 0.34, steelM, sd * 0.5, 1.5, -1.05, 0.16, 0, 6);
      // 舱内安全带
      bx(g, 0.05, 0.5, 0.04, accentM, sd * 0.55, 1.3, -0.6).rotation.x = 0.15;
    });
    // 舱顶灯与内饰灯
    bx(g, 1.3, 0.04, 0.16, basic(0x2f8f80), 0, 2.25, 0.15);
    var cabinLight = new THREE.PointLight(0xffd9a0, 0.18, 3.6, 2);
    cabinLight.position.set(0, 2.02, 0.55);
    g.add(cabinLight);

    /* ---------- 发动机舱 / 排气 / 旋翼轴 ---------- */
    bx(g, 1.62, 0.56, 2.1, bodyDarkM, 0, 2.7, 0.45);
    bx(g, 0.86, 0.26, 0.1, darkM, 0, 2.72, -0.62);          // 进气格栅
    [-1, 1].forEach(function (sd) {
      cy(g, 0.14, 0.15, 0.5, steelM, sd * 0.46, 2.46, 1.5, -1.25, 0, 10);
      bx(g, 0.16, 0.06, 0.2, darkM, sd * 0.46, 2.52, 1.68);
    });
    cy(g, 0.11, 0.13, 0.52, steelM, 0, 3.0, 0.35, 0, 0, 10); // 旋翼轴
    cy(g, 0.34, 0.36, 0.06, bodyDarkM, 0, 2.98, 0.35, 0, 0, 14);

    /* ---------- 主旋翼 ---------- */
    var rotor = new THREE.Group();
    rotor.position.set(0, 3.24, 0.35);
    cy(rotor, 0.26, 0.3, 0.15, steelM, 0, 0, 0, 0, 0, 14);
    cy(rotor, 0.1, 0.1, 0.1, darkM, 0, 0.11, 0, 0, 0, 8);
    for (var bi = 0; bi < 5; bi++) {
      var bg = new THREE.Group();
      bg.rotation.y = bi / 5 * Math.PI * 2;
      bx(bg, 0.26, 0.055, 0.5, steelM, 0, 0, -0.24);       // 桨根
      bx(bg, 0.23, 0.045, 3.6, darkM, 0, 0, -2.3);         // 桨叶
      bx(bg, 0.24, 0.05, 0.3, accentM, 0, 0, -4.06);       // 桨尖警示
      bx(bg, 0.02, 0.06, 3.6, steelM, 0.12, 0.01, -2.3);   // 前缘包条
      bg.rotation.x = -0.02;                               // 静止下垂
      rotor.add(bg);
    }
    // 旋翼旋转虚影
    var disc = new THREE.Mesh(
      new THREE.RingGeometry(0.55, 4.2, 48),
      new THREE.MeshBasicMaterial({ color: 0x9fb4ae, transparent: true, opacity: 0.06, side: THREE.DoubleSide, depthWrite: false })
    );
    disc.rotation.x = -Math.PI / 2;
    disc.position.y = 3.26;
    disc.position.z = 0.35;
    g.add(disc);
    g.add(rotor);

    /* ---------- 尾梁 / 尾翼 / 尾桨 ---------- */
    cy(g, 0.14, 0.34, 3.4, bodyM, 0, 1.78, 3.5, Math.PI / 2, 0, 12);
    bx(g, 0.3, 0.16, 0.5, bodyDarkM, 0, 1.86, 1.95);        // 尾梁根部整流
    // 平尾 + 端板
    bx(g, 1.9, 0.08, 0.44, bodyM, 0, 1.86, 4.46);
    bx(g, 0.06, 0.3, 0.44, bodyDarkM, -0.95, 1.94, 4.46);
    bx(g, 0.06, 0.3, 0.44, bodyDarkM, 0.95, 1.94, 4.46);
    // 垂尾
    bx(g, 0.1, 1.0, 0.62, bodyM, 0, 2.3, 5.16).rotation.x = 0.22;
    bx(g, 0.11, 0.42, 0.55, accentM, 0, 2.86, 5.06).rotation.x = 0.34;
    // 尾桨
    var tailRotor = new THREE.Group();
    tailRotor.position.set(-0.16, 2.42, 5.18);
    cy(tailRotor, 0.09, 0.1, 0.1, steelM, 0, 0, 0, 0, Math.PI / 2, 10);
    for (var ti = 0; ti < 4; ti++) {
      var tg = new THREE.Group();
      tg.rotation.x = ti / 4 * Math.PI * 2;
      bx(tg, 0.05, 0.82, 0.15, darkM, 0, 0.44, 0);
      bx(tg, 0.055, 0.12, 0.16, accentM, 0, 0.84, 0);
      tailRotor.add(tg);
    }
    var guard = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.026, 5, 18), steelM);
    guard.rotation.y = Math.PI / 2;
    guard.position.set(-0.16, 2.42, 5.18);
    g.add(guard);
    g.add(tailRotor);
    // 尾撑
    bx(g, 0.07, 0.34, 0.34, steelM, 0, 1.24, 4.72).rotation.x = 0.3;

    /* ---------- 天线 / 空速管 / 绞车 ---------- */
    bx(g, 0.035, 0.28, 0.035, darkM, 0, 1.28, 2.9);
    bx(g, 0.03, 0.2, 0.03, darkM, 0.16, 1.32, 3.6);
    cy(g, 0.025, 0.025, 0.6, steelM, 0, 1.06, -2.32, Math.PI / 2, 0, 6);
    // 救援绞车（右门后上方）
    bx(g, 0.12, 0.1, 0.9, steelM, 1.36, 2.24, 1.25);
    cy(g, 0.11, 0.11, 0.16, darkM, 1.36, 2.24, 1.72, Math.PI / 2, 0, 10);
    bx(g, 0.02, 0.8, 0.02, darkM, 1.36, 1.84, 1.72);
    var hook = new THREE.Mesh(new THREE.TorusGeometry(0.075, 0.02, 5, 10), steelM);
    hook.position.set(1.36, 1.42, 1.72);
    g.add(hook);

    /* ---------- 航行灯 / 防撞灯 / 搜索灯 ---------- */
    sp(g, 0.07, redM, -1.2, 1.92, -0.15);        // 左红
    sp(g, 0.07, greenM, 1.2, 1.92, -0.15);       // 右绿
    sp(g, 0.06, whiteM, 0, 2.52, 5.48);          // 尾白
    var beacon = sp(g, 0.07, redM.clone(), 0, 2.92, 1.06);      // 顶部防撞
    var strobe = sp(g, 0.055, redM.clone(), 0, 0.62, 0.3);      // 机腹频闪
    beacon.material.transparent = true;
    strobe.material.transparent = true;

    // 机腹搜索灯
    cy(g, 0.16, 0.13, 0.2, bodyDarkM, 0, 0.96, -2.06, 0.45, 0, 12);
    var lens = sp(g, 0.105, basic(0xfff2d0), 0, 0.86, -2.15, 10);
    var spot = new THREE.SpotLight(0xfff2d0, 0, 30, 0.5, 0.45, 1.2);
    spot.position.set(0, 0.9, -2.1);
    spot.target.position.set(0, -4, -0.6);
    g.add(spot);
    g.add(spot.target);

    /* ---------- 过场补光（近距离柔和侧光，只见于撤离过场） ---------- */
    var fill = new THREE.PointLight(0xa9c8dc, 4.2, 26, 2);
    fill.position.set(7.5, 7.0, 1.2);
    g.add(fill);

    /* ---------- 救援编号贴图 ---------- */
    var regTex = makeRegTexture();
    var regMat = new THREE.MeshBasicMaterial({ map: regTex, transparent: true });
    [-1, 1].forEach(function (sd) {
      var rp = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.15), regMat);
      rp.position.set(sd * 0.31, 1.98, 3.55);
      rp.rotation.y = sd * Math.PI / 2;
      g.add(rp);
    });

    return {
      group: g, rotor: rotor, tailRotor: tailRotor, disc: disc,
      doorR: doorR, doorL: doorL, spot: spot, lens: lens,
      beacon: beacon, strobe: strobe, cabinLight: cabinLight,
      doorBaseZ: 0.58
    };
  }

  function spawn(scene, x, z, yaw) {
    var p = build();
    p.group.position.set(x, 0, z);
    p.group.rotation.y = yaw;
    scene.add(p.group);

    var inst = {
      group: p.group,
      parts: p,
      update: function (dt, st) {
        var spin = st.spin == null ? 1 : st.spin;
        var door = st.door == null ? 0 : st.door;
        var t = st.time || 0;
        // 主旋翼 / 尾桨
        p.rotor.rotation.y -= dt * (4 + 26 * spin);
        p.tailRotor.rotation.x -= dt * (12 + 54 * spin);
        p.disc.material.opacity = 0.03 + spin * 0.16;
        // 滑动舱门（右门向机尾滑开，左门对称）
        p.doorR.position.z = p.doorBaseZ + door * 1.16;
        p.doorL.position.z = p.doorBaseZ + door * 1.16;
        // 防撞灯与频闪
        var blink = Math.sin(t * 6.2) > 0.2 ? 1 : 0.12;
        p.beacon.material.opacity = blink;
        p.strobe.material.opacity = (Math.sin(t * 9.4) > 0.72) ? 1 : 0;
        // 搜索灯随高度增强
        var alt = st.alt == null ? 0 : st.alt;
        p.spot.intensity = 0.25 + Math.min(1, alt / 14) * 1.1;
        p.lens.material.color.setHex(0xfff2d0);
      },
      dispose: function () {
        scene.remove(p.group);
        p.group.traverse(function (o) {
          if (o.geometry) o.geometry.dispose();
          if (o.material) {
            if (o.material.map) o.material.map.dispose();
            o.material.dispose();
          }
        });
      }
    };
    return inst;
  }

  return { spawn: spawn };
})();
