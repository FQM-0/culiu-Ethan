/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  特效
   ============================================================ */
window.FX = (function () {
  'use strict';

  var scene;
  var MAX = 700;
  var pos, col, aSize, aAlpha, vel, life, maxLife, pts, geo, head = 0;

  var tracers = [], tracerGeo, tracerIdx = 0;
  var rings = [], ringGeo, ringIdx = 0;
  var decals = [], decalGeo, decalTex, decalIdx = 0;
  var flashLight;

  function init(sc) {
    scene = sc;
    pos = new Float32Array(MAX * 3);
    col = new Float32Array(MAX * 3);
    aSize = new Float32Array(MAX);
    aAlpha = new Float32Array(MAX);
    vel = new Float32Array(MAX * 3);
    life = new Float32Array(MAX);
    maxLife = new Float32Array(MAX);
    for (var i = 0; i < MAX; i++) pos[i * 3 + 1] = -999;

    geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    geo.setAttribute('aColor', new THREE.BufferAttribute(col, 3));
    geo.setAttribute('aSize', new THREE.BufferAttribute(aSize, 1));
    geo.setAttribute('aAlpha', new THREE.BufferAttribute(aAlpha, 1));

    var mat = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'attribute vec3 aColor; attribute float aSize; attribute float aAlpha;',
        'varying vec3 vC; varying float vA;',
        'void main(){',
        '  vC = aColor; vA = aAlpha;',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0);',
        '  gl_PointSize = aSize * (220.0 / max(1.0, -mv.z));',
        '  gl_Position = projectionMatrix * mv;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'varying vec3 vC; varying float vA;',
        'void main(){',
        '  vec2 d = gl_PointCoord - 0.5;',
        '  float a = smoothstep(0.5, 0.05, length(d));',
        '  gl_FragColor = vec4(vC * a, a * vA);',
        '}'
      ].join('\n')
    });
    pts = new THREE.Points(geo, mat);
    pts.frustumCulled = false;
    scene.add(pts);

    // 曳光
    tracerGeo = new THREE.CylinderGeometry(0.5, 0.5, 1, 4, 1, true);
    for (var t = 0; t < 24; t++) {
      var m = new THREE.Mesh(tracerGeo, new THREE.MeshBasicMaterial({
        color: 0xfff0c0, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false
      }));
      m.visible = false; m.frustumCulled = false;
      scene.add(m);
      tracers.push({ mesh: m, t: 0, dur: 0.055 });
    }

    // 冲击波圆环
    ringGeo = new THREE.RingGeometry(0.88, 1, 48);
    for (var r = 0; r < 12; r++) {
      var rm = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({
        color: 0xff8a4a, transparent: true, opacity: 0,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      }));
      rm.rotation.x = -Math.PI / 2;
      rm.visible = false;
      scene.add(rm);
      rings.push({ mesh: rm, t: 0, dur: 0.6, r0: 1, r1: 8 });
    }

    // 弹孔
    var cv = document.createElement('canvas');
    cv.width = cv.height = 64;
    var c = cv.getContext('2d');
    var g = c.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(0,0,0,0.95)');
    g.addColorStop(0.35, 'rgba(10,8,6,0.7)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(0, 0, 64, 64);
    decalTex = new THREE.CanvasTexture(cv);
    decalGeo = new THREE.PlaneGeometry(0.26, 0.26);
    for (var d = 0; d < 40; d++) {
      var dm = new THREE.Mesh(decalGeo, new THREE.MeshBasicMaterial({
        map: decalTex, transparent: true, depthWrite: false, opacity: 0.9
      }));
      dm.visible = false;
      scene.add(dm);
      decals.push(dm);
    }

    flashLight = new THREE.PointLight(0xffbb66, 0, 12, 2);
    scene.add(flashLight);
  }

  function spawn(x, y, z, vx, vy, vz, r, g, b, size, lifeSec) {
    var i = head; head = (head + 1) % MAX;
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z;
    vel[i * 3] = vx; vel[i * 3 + 1] = vy; vel[i * 3 + 2] = vz;
    col[i * 3] = r; col[i * 3 + 1] = g; col[i * 3 + 2] = b;
    aSize[i] = size; aAlpha[i] = 1;
    life[i] = 0; maxLife[i] = lifeSec;
  }

  var tc = new THREE.Color();
  function sparks(p, n, opt) {
    opt = opt || {};
    tc.set(opt.color || 0xffc070);
    for (var i = 0; i < n; i++) {
      var a = Math.random() * Math.PI * 2;
      var e = Math.random() * 1.2 - 0.2;
      var s = (opt.spread || 5) * (0.3 + Math.random());
      spawn(p.x, p.y, p.z,
        Math.cos(a) * Math.cos(e) * s + (opt.nx || 0) * 3,
        Math.sin(e) * s + 1.5,
        Math.sin(a) * Math.cos(e) * s + (opt.nz || 0) * 3,
        tc.r, tc.g, tc.b, (opt.size || 5) * (0.6 + Math.random()), (opt.life || 0.4) * (0.6 + Math.random()));
    }
  }

  function tracer(from, to, color) {
    var tr = tracers[tracerIdx];
    tracerIdx = (tracerIdx + 1) % tracers.length;
    var d = new THREE.Vector3().subVectors(to, from);
    var len = d.length();
    if (len < 0.01) return;
    d.normalize();
    tr.mesh.position.copy(from).addScaledVector(d, len * 0.5);
    tr.mesh.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), d);
    tr.mesh.scale.set(0.05, len, 0.05);
    tr.mesh.material.color.setHex(color || 0xfff0c0);
    tr.mesh.material.opacity = 1;
    tr.mesh.visible = true;
    tr.t = 0;
  }

  function ring(x, y, z, r0, r1, dur, color) {
    var r = rings[ringIdx];
    ringIdx = (ringIdx + 1) % rings.length;
    r.t = 0;
    r.dur = dur || 0.6;
    r.r0 = r0 || 1;
    r.r1 = r1 || 8;
    r.mesh.position.set(x, y, z);
    r.mesh.scale.setScalar(r.r0);
    r.mesh.material.color.setHex(color || 0xff8a4a);
    r.mesh.material.opacity = 0.85;
    r.mesh.visible = true;
  }

  function impact(p, n) {
    sparks(p, 9, { color: 0xffc070, spread: 5, size: 4, life: 0.3, nx: n.x, nz: n.z });
    spawn(p.x, p.y, p.z, 0, 0, 0, 1, 0.9, 0.7, 26, 0.07);
    var dm = decals[decalIdx];
    decalIdx = (decalIdx + 1) % decals.length;
    dm.position.copy(p).addScaledVector(n, 0.012);
    dm.lookAt(p.clone().add(n));
    dm.visible = true;
    dm.material.opacity = 0.85;
  }

  function muzzle(p) {
    spawn(p.x, p.y, p.z, 0, 0, 0, 1, 0.82, 0.48, 16, 0.045);
    spawn(p.x, p.y, p.z, 0, 0, 0, 1, 0.95, 0.75, 7, 0.03);
    flashLight.position.copy(p);
    flashLight.intensity = 9;
  }

  function oil(p, n) {
    sparks(p, 10, { color: 0x8fd8ff, spread: 4, size: 4, life: 0.45, nx: n ? n.x : 0, nz: n ? n.z : 0 });
  }

  function update(dt) {
    for (var i = 0; i < MAX; i++) {
      if (maxLife[i] <= 0) continue;
      life[i] += dt;
      if (life[i] >= maxLife[i]) { aAlpha[i] = 0; pos[i * 3 + 1] = -999; maxLife[i] = 0; continue; }
      var k = 1 - life[i] / maxLife[i];
      pos[i * 3] += vel[i * 3] * dt;
      pos[i * 3 + 1] += vel[i * 3 + 1] * dt;
      pos[i * 3 + 2] += vel[i * 3 + 2] * dt;
      vel[i * 3] *= 0.94;
      vel[i * 3 + 1] = vel[i * 3 + 1] * 0.94 - 9 * dt;
      vel[i * 3 + 2] *= 0.94;
      aAlpha[i] = k * k;
    }
    geo.attributes.position.needsUpdate = true;
    geo.attributes.aColor.needsUpdate = true;
    geo.attributes.aSize.needsUpdate = true;
    geo.attributes.aAlpha.needsUpdate = true;

    for (var t = 0; t < tracers.length; t++) {
      var tr = tracers[t];
      if (!tr.mesh.visible) continue;
      tr.t += dt;
      var kk = 1 - tr.t / tr.dur;
      if (kk <= 0) { tr.mesh.visible = false; continue; }
      tr.mesh.material.opacity = kk;
    }

    for (var r = 0; r < rings.length; r++) {
      var rg = rings[r];
      if (!rg.mesh.visible) continue;
      rg.t += dt;
      var rk = Math.min(1, rg.t / rg.dur);
      if (rk >= 1) { rg.mesh.visible = false; continue; }
      var rr = rg.r0 + (rg.r1 - rg.r0) * rk;
      rg.mesh.scale.setScalar(rr);
      rg.mesh.material.opacity = (1 - rk) * 0.85;
    }

    for (var d = 0; d < decals.length; d++) {
      var dm = decals[d];
      if (!dm.visible) continue;
      dm.material.opacity -= dt * 0.12;
      if (dm.material.opacity <= 0) dm.visible = false;
    }

    if (flashLight.intensity > 0) {
      flashLight.intensity = Math.max(0, flashLight.intensity - dt * 120);
    }
  }

  return { init: init, spawn: spawn, sparks: sparks, tracer: tracer, ring: ring, impact: impact, muzzle: muzzle, oil: oil, update: update };
})();
