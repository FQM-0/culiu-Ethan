/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  主控
   ============================================================ */
(function () {
  'use strict';

  var canvas, renderer, scene, camera, composer, bloomPass, filmPass;
  var flashLight, ambLight, objectiveBeacon, gunLight;
  var levelObjs = [];
  var storyIdx = 0;
  var clock = new THREE.Clock();

  var mode = 'campaign';
  var state = 'title';           // title | fight | pause | dead | win
  var P = {
    pos: new THREE.Vector3(),
    vel: new THREE.Vector3(),
    yaw: 0, pitch: 0,
    hp: 100, hpMax: 100,
    bobT: 0, invuln: 0, jumpV: 0, jumpQueued: false,
    crouch: false, crouchT: 0
  };
  var keys = {};
  var locked = false;
  var stats = { kills: 0, heads: 0, shots: 0, hits: 0, time: 0, deaths: 0 };
  var obj = 0;                    // 0 终端 1 核心 2 撤离 3 完成
  var coreHp = 700, coreMax = 700;
  var reactorWaveT = 0, reactorActive = false;
  var thirdPerson = false, bodyGroup = null;
  var bodyYaw = 0, camK = 1;
  var coreShielded = true, shieldMesh = null, bossSpawned = false;
  var spawnCooldown = 0;
  var dmgDirT = 0;
  var heliCine = null;            // 直升机撤离过场状态
  // 反射式瞄具画中画（红点镜 / 全息瞄准镜）
  var pipCam = null, pipActive = false, pipWasOn = false, pipFovCur = 74;
  var pipW = 60, pipH = 48, pipR = 8, pipId = '';
  var pipRT = null, pipScene = null, pipQuad = null, pipOrtho = null;

  // ---------------------------------------------------------
  function init() {
    canvas = document.getElementById('scene');
    var w = window.innerWidth, h = window.innerHeight;

    renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(w, h);
    renderer.outputEncoding = THREE.sRGBEncoding;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.86;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(74, w / h, 0.06, 220);
    // 画中画相机：不挂枪模 / 灯光，仅同步主相机位姿，以瞄具倍率渲染中央圆窗
    pipCam = new THREE.PerspectiveCamera(50, 1, 0.06, 220);
    // 画中画缓冲与叠加层：镜内画面先渲染到纹理，再按镜片窗口形状（圆角矩形，尺寸/圆角与瞄具镜框一致）叠回主画面
    pipRT = new THREE.WebGLRenderTarget(512, 512, {
      minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat, depthBuffer: true, stencilBuffer: false
    });
    pipScene = new THREE.Scene();
    pipOrtho = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    pipQuad = new THREE.Mesh(
      new THREE.PlaneGeometry(2, 2),
      new THREE.ShaderMaterial({
        uniforms: {
          tDiffuse: { value: pipRT.texture },
          uSize: { value: new THREE.Vector2(60, 48) },
          uCorner: { value: 8 }
        },
        vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: [
          'uniform sampler2D tDiffuse; uniform vec2 uSize; uniform float uCorner;',
          'varying vec2 vUv;',
          'void main(){',
          '  vec2 p = (vUv - 0.5) * uSize;',
          '  vec2 q = abs(p) - (uSize * 0.5 - vec2(uCorner));',
          '  float sd = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - uCorner;',
          '  if (sd > 0.0) discard;',
          '  float edge = smoothstep(-uCorner * 0.85, 0.0, sd);',
          '  vec2 dir = normalize(p + vec2(0.0001));',
          '  float ca = 0.003 * edge;',
          '  vec3 c;',
          '  c.r = texture2D(tDiffuse, vUv + dir * ca).r;',
          '  c.g = texture2D(tDiffuse, vUv).g;',
          '  c.b = texture2D(tDiffuse, vUv - dir * ca).b;',
          '  c = max(c, vec3(0.0));',
          '  vec3 lo = c * 12.92;',
          '  vec3 hi = 1.055 * pow(c, vec3(1.0 / 2.4)) - 0.055;',
          '  c = mix(lo, hi, step(vec3(0.0031308), c));',
          '  c *= 1.0 - edge * 0.4;',
          '  float a = 1.0 - smoothstep(-1.0, 0.0, sd);',
          '  gl_FragColor = vec4(c, a);',
          '}'
        ].join('\n'),
        transparent: true, depthTest: false, depthWrite: false
      })
    );
    pipScene.add(pipQuad);

    Level.init(scene);
    levelObjs = scene.children.slice();
    FX.init(scene);
    Enemies.init(scene);
    Enemies.on('onPlayerHit', function (dmg, pos) { takeDamage(dmg, pos); });
    Enemies.on('onKill', function (e, head) {
      stats.kills++;
      if (mode === 'story') Story.notifyKill();
    });
    Boss.build(scene);
    Battle.init(scene);
    Battle.on('onPlayerHit', function (dmg, pos) { takeDamage(dmg, pos); });
    Battle.on('onDeploy', function (solo) {
      Story.exit();
      document.getElementById('screen-story').classList.remove('active');
      document.getElementById('screen-title').classList.remove('active');
      document.getElementById('screen-end').classList.remove('active');
      document.getElementById('screen-pause').classList.remove('active');
      document.getElementById('hud').classList.add('live');
      Enemies.clear(); Boss.reset();
      levelObjs.forEach(function (o) { o.visible = false; });
      mode = 'battle';
      Battle.enter(solo, P);
      stats.kills = 0; stats.heads = 0; stats.shots = 0; stats.hits = 0; stats.time = 0; stats.deaths = 0;
      coinSettled = false;
      state = 'fight';
    });
    Battle.on('onEnd', function (win) {
      Battle.say(win ? '战局胜利' : '战局失利', 5);
      if (win) {
        var cr = settleCoins(true);
        say('战局结算 · 金币 +' + cr.total + ' CR', 5);
      }
    });
    document.getElementById('btn-battle').onclick = function () { Battle.beginMatchmaking(false); };
    document.getElementById('btn-mm-solo').onclick = function () { Battle.beginMatchmaking(true); };
    setTimeout(function () { document.getElementById('btn-battle').onclick = function () { Battle.beginMatchmaking(false); }; }, 0);

    // 房间对决（1 对 1 玩家对战）：大厅与对局同步交给 Pvp 模块
    Pvp.init(scene, camera, P, {
      onStart: function (session, snap) { startPvp(session, snap); },
      onEnd: function (snap) { pvpMatchEnd(snap); },
      onTitle: function () { returnToTitle(); },
      onSelfDamage: function (dmg, from) {
        P.invuln = 0;
        var fp = from ? new THREE.Vector3(from.x, 0, from.z) : P.pos.clone().add(new THREE.Vector3(0, 0, -3));
        takeDamage(dmg, fp);
      },
      onSelfDie: function () {
        P.hp = 0;
        AbAudio.hurt();
        say('你被击倒 · 3 秒后重生', 3);
        updateHUD(true);
      },
      onSelfRespawn: function () {
        P.hp = 100;
        P.invuln = 1.2;
        say('已重生 · 继续对决', 1.6);
        updateHUD(true);
      }
    });
    var btnPvp = document.getElementById('btn-pvp');
    if (btnPvp) btnPvp.onclick = function () { AbAudio.init(); Pvp.openLobby(); };
    Boss.on('onPlayerHit', function (dmg, pos) { takeDamage(dmg, pos); });
    Boss.on('onDead', function () {
      if (mode === 'story' && storyIdx > 0) {
        Story.notifyBossDead();
        return;
      }
      coreShielded = false;
      if (shieldMesh) shieldMesh.visible = false;
      say('守望者已倒下 · 核心护盾解除', 4);
      setObjective('摧毁核心', '射击反应堆核心');
      spawn('crawler', 34, 14);
      spawn('crawler', 37, 16);
    });

    Armory.init();
    Armory.on('onSkin', function () {
      // 枪械涂装与第一人称手模随皮肤刷新
      Weapons.setSkin(Armory.equippedSkin());
      if (state === 'title') rebuildBody();
    });
    Armory.on('onWeapon', function () {
      if (bodyGroup) Armory.attachBodyGun(bodyGroup, Armory.equippedWeapon());
    });

    bodyGroup = buildBody();
    bodyGroup.visible = false;
    scene.add(camera);
    Weapons.init(camera, scene);
    Weapons.applyAllMods();

    // 手电
    flashLight = new THREE.SpotLight(0xfff0dc, 2.5, 44, 0.58, 0.4, 1.5);
    flashLight.position.set(0.18, -0.08, 0.05);
    flashLight.castShadow = true;
    flashLight.shadow.mapSize.set(1024, 1024);
    flashLight.shadow.camera.near = 0.2;
    flashLight.shadow.camera.far = 45;
    flashLight.shadow.bias = -0.0016;
    camera.add(flashLight);
    var ft = new THREE.Object3D();
    ft.position.set(0, -0.02, -1);
    camera.add(ft);
    flashLight.target = ft;

    ambLight = new THREE.PointLight(0x6fd8ff, 0.5, 7, 2);
    camera.add(ambLight);

    // 视图模型补光（只照亮武器）
    gunLight = new THREE.PointLight(0xffe6cf, 1.3, 3.2, 2);
    gunLight.position.set(0.15, -0.02, -0.35);
    camera.add(gunLight);

    var ambient = new THREE.AmbientLight(0x1c2a34, 1.15);
    scene.add(ambient);

    objectiveBeacon = new THREE.Mesh(
      new THREE.CylinderGeometry(0.12, 0.42, 9, 8, 1, true),
      new THREE.MeshBasicMaterial({
        color: 0x5ff0d8, transparent: true, opacity: 0.22,
        blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false, side: THREE.DoubleSide
      })
    );
    objectiveBeacon.position.y = 4.5;
    objectiveBeacon.renderOrder = 900;
    scene.add(objectiveBeacon);

    // 后期
    composer = new THREE.EffectComposer(renderer);
    composer.addPass(new THREE.RenderPass(scene, camera));
    bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(w, h), 0.5, 0.55, 0.82);
    composer.addPass(bloomPass);

    var FilmShader = {
      uniforms: {
        tDiffuse: { value: null }, uTime: { value: 0 },
        uVignette: { value: 1.0 }, uAberration: { value: 0.0014 }, uGamma: { value: 1.0 }
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: [
        'uniform sampler2D tDiffuse; uniform float uTime; uniform float uVignette; uniform float uAberration; uniform float uGamma;',
        'varying vec2 vUv;',
        'void main(){',
        '  vec2 d = vUv - 0.5; float r2 = dot(d, d);',
        '  float ca = uAberration * (0.25 + r2 * 2.4);',
        '  vec3 col;',
        '  col.r = texture2D(tDiffuse, vUv + d * ca).r;',
        '  col.g = texture2D(tDiffuse, vUv).g;',
        '  col.b = texture2D(tDiffuse, vUv - d * ca).b;',
        '  col = pow(max(col, 0.0), vec3(1.0 / uGamma));',
        '  float vig = smoothstep(1.18, 0.30, length(d) * 1.6);',
        '  col *= mix(1.0, vig, 0.72 * uVignette);',
        '  float n = fract(sin(dot(vUv * vec2(1024.0, 768.0) + uTime, vec2(12.9898, 78.233))) * 43758.5453);',
        '  col += (n - 0.5) * 0.026;',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    };
    filmPass = new THREE.ShaderPass(FilmShader);
    filmPass.renderToScreen = true;
    composer.addPass(filmPass);

    bindEvents();
    Story.setup({
      scene: scene,
      say: say,
      setObjective: setObjective,
      waypoint: updateWaypoint,
      showPrompt: showPrompt,
      hidePrompt: hidePrompt,
      onFail: storyFail,
      hurt: function (n, from) { takeDamage(n, from); },
      extractHeli: extractHeli,
      playVictory: playStoryVictory,
      onExtract: function () {
        if (mode === 'story' && storyIdx === 0 && (state === 'fight' || state === 'pause')) win();
      }
    });
    Story.on('onBegin', startStory);
    Story.on('onComplete', storyComplete);
    Story.on('onMenu', returnToTitle);
    onResize();
    resetGame();
    window.__ABYSS = {
      scene: scene, camera: camera, P: P, state: function () { return state; },
      stats: stats, obj: function () { return obj; }, coreHp: function () { return coreHp; },
      Enemies: Enemies, Weapons: Weapons, Level: Level, Story: Story, Armory: Armory, Pvp: Pvp,
      armory: function () { return Armory; },
      settle: function (o) { return settleCoins(o); },
      mode: function () { return mode; },
      storyIdx: function () { return storyIdx; },
      startStory: startStory,
      warp: function (x, z) { P.pos.set(x, 0, z); },
      body: function () { return bodyGroup; },
      freeze: function (v) { state = v ? 'pause' : 'fight'; },
      heli: function () {
        return heliCine ? {
          t: heliCine.t,
          alt: heliCine.inst.group.position.y,
          x: heliCine.inst.group.position.x,
          z: heliCine.inst.group.position.z
        } : null;
      },
      third: function () { return thirdPerson; },
      hurt: function (n) { takeDamage(n, P.pos.clone().add(new THREE.Vector3(0, 0, -3))); }
    };
    animate();

    setTimeout(function () {
      var b = document.getElementById('boot');
      b.classList.add('hide');
      setTimeout(function () { b.style.display = 'none'; }, 700);
    }, 400);
  }

  function buildBody() {
    var g = Armory.buildBodyModel(Armory.skinPalette());
    Armory.attachBodyGun(g, Armory.equippedWeapon());
    scene.add(g);

    // 核心护盾
    shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.0, 20, 14),
      new THREE.MeshBasicMaterial({
        color: 0x66d8ff, transparent: true, opacity: 0.12,
        blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide
      })
    );
    var rp = Level.reactorPos();
    shieldMesh.position.set(rp.x, 2.0, rp.z);
    scene.add(shieldMesh);

    return g;
  }

  // 换皮肤后重建第三人称人物（保留可见性）
  function rebuildBody() {
    if (!bodyGroup) return;
    var vis = bodyGroup.visible;
    scene.remove(bodyGroup);
    bodyGroup.traverse(function (o) {
      if (o.geometry) o.geometry.dispose();
      if (o.material) o.material.dispose();
    });
    bodyGroup = Armory.buildBodyModel(Armory.skinPalette());
    Armory.attachBodyGun(bodyGroup, Armory.equippedWeapon());
    bodyGroup.visible = vis;
    scene.add(bodyGroup);
  }

  // ---------------------------------------------------------
  function bindEvents() {
    window.addEventListener('resize', onResize);

    canvas.addEventListener('click', function () {
      if (state === 'fight' || state === 'pause') {
        canvas.requestPointerLock && canvas.requestPointerLock();
        if (state === 'pause') {
          state = 'fight';
          document.getElementById('screen-pause').classList.remove('active');
        }
      }
    });

    document.addEventListener('pointerlockchange', function () {
      locked = document.pointerLockElement === canvas;
      document.body.classList.toggle('unlocked', !locked);
      if (!locked && state === 'fight') {
        state = 'pause';
        document.getElementById('screen-pause').classList.add('active');
      }
    });

    document.addEventListener('mousemove', function (e) {
      if (state !== 'fight') return;
      var mx = e.movementX || 0, my = e.movementY || 0;
      if (mx === 0 && my === 0 && !locked) return;
      var sens = 0.0022 * (Weapons.isAiming() ? 0.7 : 1);
      P.yaw -= mx * sens;
      P.pitch -= my * sens;
      P.pitch = Math.max(-1.45, Math.min(1.45, P.pitch));
    });

    window.addEventListener('mousedown', function (e) {
      if (state !== 'fight') return;
      if (e.button === 0) keys.fire = true;
      // 右键单击切换瞄准：第一次单击打开，再次单击关闭
      if (e.button === 2) Weapons.setAim(!Weapons.isAiming());
    });
    window.addEventListener('mouseup', function (e) {
      if (e.button === 0) keys.fire = false;
    });
    canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });

    window.addEventListener('keydown', function (e) {
      keys[e.code] = true;
      if (e.code === 'Space') e.preventDefault();
      if (state !== 'fight') {
        if (state === 'pause' && e.code === 'Escape') {
          canvas.requestPointerLock && canvas.requestPointerLock();
          state = 'fight';
          document.getElementById('screen-pause').classList.remove('active');
        }
        if (e.code === 'Enter' && (state === 'dead' || state === 'win')) retryCurrent();
        return;
      }
      if (e.code === 'Space') P.jumpQueued = true;
      if (e.code === 'KeyR') {
        if (window.Story && Story.turretReload && Story.turretReload()) {
          // 防空炮装填
        } else if (Weapons.startReload()) AbAudio.reload();
      }
      if (e.code === 'KeyQ') {
        if (Weapons.swapSlot()) {
          if (bodyGroup) Armory.attachBodyGun(bodyGroup, Weapons.equippedId());
          updateHUD(true);
        }
      }
      if (e.code === 'KeyV') toggleView();
      if (e.code === 'KeyC' && !(window.Story && Story.turretMounted && Story.turretMounted())) P.crouch = !P.crouch;
      if (e.code === 'KeyE') interact();
      if (e.code === 'Escape') {
        if (document.exitPointerLock) document.exitPointerLock();
      }
    });
    window.addEventListener('keyup', function (e) { keys[e.code] = false; });

    document.getElementById('btn-story').addEventListener('click', function () {
      AbAudio.init();
      document.getElementById('screen-title').classList.remove('active');
      Story.openBrief(0, 'brief');
    });
    document.getElementById('btn-start').addEventListener('click', function () {
      AbAudio.init();
      startGame();
      canvas.requestPointerLock && canvas.requestPointerLock();
    });
    document.getElementById('btn-retry').addEventListener('click', retryCurrent);
    document.getElementById('btn-menu').addEventListener('click', returnToTitle);
  }

  function onResize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }

  // ---------------------------------------------------------
  function resetGame() {
    Level.reset();
    P.pos.copy(Level.startPos());
    P.pos.y = 0;
    P.vel.set(0, 0, 0);
    P.jumpV = 0;
    P.jumpQueued = false;
    P.crouch = false;
    P.crouchT = 0;
    P.yaw = -Math.PI / 2;   // 面向 +X（朝中庭）
    P.pitch = 0;
    P.hp = P.hpMax;
    P.invuln = 0;
    obj = 0;
    coreHp = coreMax;
    coreShielded = true;
    bossSpawned = false;
    thirdPerson = false;
    bodyYaw = P.yaw;
    camK = 1;
    if (bodyGroup) bodyGroup.visible = false;
    if (shieldMesh) shieldMesh.visible = true;
    Boss.reset();
    var bossEl = document.getElementById('boss-hp');
    if (bossEl) bossEl.classList.remove('on');
    reactorActive = false;
    reactorWaveT = 0;
    stats.kills = 0; stats.heads = 0; stats.shots = 0; stats.hits = 0; stats.time = 0; stats.deaths = 0;
    coinSettled = false;
    Enemies.clear();
    Weapons.reset();
    if (bodyGroup) Armory.attachBodyGun(bodyGroup, Armory.equippedWeapon());
    updateHUD(true);
    setObjective('前往配电室', '找到终端并恢复供电');
    hidePrompt();
    document.getElementById('subtitle').classList.remove('on');
  }

  function playStoryIntro(idx) {
    state = 'cinematic';
    document.getElementById('hud').classList.remove('live');
    document.getElementById('subtitle').classList.remove('on');
    updateWaypoint(null, '');
    hidePrompt();
    Weapons.setVisible(false);
    Story.playIntro(idx, camera, function () {
      if (state !== 'cinematic') return;
      state = 'fight';
      document.getElementById('hud').classList.add('live');
      updateHUD(true);
    });
  }

  /* ---------------- 胜利过场（第二十五章 高地防线） ---------------- */
  function playStoryVictory(onDone) {
    if (state !== 'fight') { if (onDone) onDone(); return; }
    state = 'cinematic';
    document.getElementById('hud').classList.remove('live');
    document.getElementById('subtitle').classList.remove('on');
    updateWaypoint(null, '');
    hidePrompt();
    Weapons.setVisible(false);
    if (document.exitPointerLock) document.exitPointerLock();
    heliCine = null;
    Story.playOutro(camera, function () {
      if (state !== 'cinematic') return;
      state = 'fight';
      if (onDone) onDone();
    });
  }

  /* ---------------- 空地撤离：直升机降落 / 登机 / 起飞 ---------------- */
  function smooth(k) {
    k = Math.max(0, Math.min(1, k));
    return k * k * (3 - 2 * k);
  }

  function extractHeli(spot, done) {
    if (state !== 'fight' || typeof Heli === 'undefined') { done(); return; }
    state = 'cinematic';
    document.getElementById('hud').classList.remove('live');
    document.getElementById('subtitle').classList.remove('on');
    if (document.exitPointerLock) document.exitPointerLock();
    hidePrompt();
    updateWaypoint(null, '');
    Weapons.setVisible(false);
    if (bodyGroup) bodyGroup.visible = false;
    var dir = new THREE.Vector3();
    camera.getWorldDirection(dir);
    heliCine = {
      t: 0, done: done, spot: spot,
      inst: Heli.spawn(scene, spot.x, spot.z, spot.yaw),
      cam0: camera.position.clone(),
      look0: camera.position.clone().add(dir.multiplyScalar(26)),
      camPos: new THREE.Vector3(),
      lookAt: new THREE.Vector3(),
      doorPlayed: false
    };
    var fade = document.getElementById('cine-fade');
    if (fade) fade.style.opacity = '0';
  }

  function updateHeliCine(dt) {
    var hc = heliCine;
    hc.t += dt;
    var t = hc.t;
    var inst = hc.inst;
    var g = inst.group;

    // 高度曲线：30m 降落 -> 触地 -> 起飞爬升
    var alt;
    if (t < 4.6) {
      alt = 30 * Math.pow(1 - t / 4.6, 3);
    } else if (t < 9.8) {
      alt = 0;
    } else {
      var k2 = Math.min(1, (t - 9.8) / 3.6);
      alt = 30 * k2 * k2;
    }

    // 空中姿态：接近时轻微摆动，落地后归零
    var sway = alt / 30;
    if (t >= 4.6) sway *= 0.32;
    var px = hc.spot.x + Math.sin(t * 1.35) * 2.2 * sway;
    var pz = hc.spot.z + Math.cos(t * 1.15) * 1.6 * sway;
    var yaw = hc.spot.yaw + Math.sin(t * 0.95) * 0.16 * sway;
    var bank = Math.sin(t * 1.35) * 0.055 * sway;
    var pitch = -0.055 * Math.max(0, Math.min(1, (t - 9.8) / 2.2));
    g.position.set(px, alt, pz);
    g.rotation.set(pitch, yaw, bank);
    g.updateMatrixWorld(true);

    // 舱门开合
    var door = 0;
    if (t >= 4.9 && t < 10.4) door = Math.min(1, (t - 4.9) / 1.1);
    else if (t >= 10.4) door = Math.max(0, 1 - (t - 10.4) / 1.0);
    if (!hc.doorPlayed && t >= 4.9) {
      hc.doorPlayed = true;
      AbAudio.door();
    }
    inst.update(dt, { spin: 1, door: door, alt: alt, time: t });

    // ---- 机位关键帧 ----
    var stand = g.localToWorld(new THREE.Vector3(5.8, 2.15, 3.4));
    var doorOut = g.localToWorld(new THREE.Vector3(3.7, 1.7, 0.95));
    var inside = g.localToWorld(new THREE.Vector3(0.72, 1.7, 0.5));
    var heliMid = g.localToWorld(new THREE.Vector3(0, 1.7, 0));
    var lookDoor = g.localToWorld(new THREE.Vector3(1.15, 1.5, 0.55));
    var lookOut = g.localToWorld(new THREE.Vector3(5.0, 1.15, 0.2));
    var chase = g.localToWorld(new THREE.Vector3(6.2, 3.2, 2.6));

    var pos = hc.camPos, look = hc.lookAt;
    if (t < 3.4) {
      pos.copy(hc.cam0).lerp(stand, smooth(t / 3.4));
      look.copy(hc.look0).lerp(heliMid, smooth(t / 2.4));
    } else if (t < 5.2) {
      var kb = smooth((t - 3.4) / 1.8);
      pos.copy(stand).lerp(doorOut, kb);
      look.copy(heliMid).lerp(lookDoor, kb);
    } else if (t < 7.4) {
      var kc = smooth((t - 5.2) / 2.2);
      pos.copy(doorOut).lerp(inside, kc);
      look.copy(lookDoor).lerp(lookOut, smooth((t - 6.0) / 1.4));
    } else if (t < 9.2) {
      pos.copy(inside);
      look.copy(lookOut);
    } else {
      var ke = smooth(Math.min(1, (t - 9.2) / 1.5));
      pos.copy(inside).lerp(chase, ke);
      look.copy(lookOut).lerp(heliMid, ke);
    }
    camera.position.copy(pos);
    camera.lookAt(look);

    // 淡出并结束过场
    var fade = document.getElementById('cine-fade');
    if (fade && t >= 13.6) fade.style.opacity = String(Math.min(1, (t - 13.6) / 1.0));
    if (t >= 14.8) {
      inst.dispose();
      heliCine = null;
      if (fade) fade.style.opacity = '0';
      hc.done();
    }
  }

  function startGame(storyIndex) {
    var storyCampaign = typeof storyIndex === 'number';
    if (Battle.active()) Battle.exit();
    Story.exit();
    mode = storyCampaign ? 'story' : 'campaign';
    storyIdx = storyCampaign ? storyIndex : 0;
    levelObjs.forEach(function (o) { o.visible = true; });
    scene.fog = new THREE.FogExp2(0x04090b, 0.042);
    scene.background = null;
    document.getElementById('screen-story').classList.remove('active');
    document.getElementById('screen-title').classList.remove('active');
    document.getElementById('screen-end').classList.remove('active');
    document.getElementById('screen-pause').classList.remove('active');
    document.getElementById('hud').classList.add('live');
    resetGame();
    state = 'fight';

    // 初始敌人
    spawn('crawler', 20, 12);
    spawn('crawler', 24, 15);
    spawn('crawler', 22, 17);
    spawn('drone', 19, 10);
    spawn('crawler', 18, 27);
    spawn('crawler', 22, 28);

    setObjective('前往配电室', '找到终端并恢复供电');
    say('设施电力中断 · 生命维持系统离线', 4);
    setTimeout(function () {
      if (state === 'fight' && (mode === 'campaign' || (mode === 'story' && storyIdx === 0))) {
        say('检测到移动信号 · 保持警戒', 3.5);
      }
    }, 4200);
    if (storyCampaign) playStoryIntro(storyIndex);
  }

  // 房间对决：进入 1v1 竞技场
  function startPvp(session, snap) {
    if (Battle.active()) Battle.exit();
    Story.exit();
    mode = 'pvp';
    storyIdx = 0;
    document.getElementById('screen-story').classList.remove('active');
    document.getElementById('screen-title').classList.remove('active');
    document.getElementById('screen-pvp').classList.remove('active');
    document.getElementById('screen-end').classList.remove('active');
    document.getElementById('screen-pause').classList.remove('active');
    document.getElementById('hud').classList.add('live');
    resetGame();
    levelObjs.forEach(function (o) { o.visible = false; });
    scene.fog = new THREE.Fog(0x060c10, 26, 120);
    scene.background = null;
    Pvp.enter(session, snap);
    setObjective('房间对决 ' + session.roomId, '先取得 5 次击杀获胜');
    state = 'fight';
    updateHUD(true);
    say('对决开始 · 先取得 5 杀获胜', 3);
    canvas.requestPointerLock && canvas.requestPointerLock();
  }

  // 房间对决：对局结束回到大厅显示结果
  function pvpMatchEnd(snap) {
    Pvp.exit();
    mode = 'campaign';
    state = 'title';
    if (document.exitPointerLock) document.exitPointerLock();
    levelObjs.forEach(function (o) { o.visible = true; });
    scene.fog = new THREE.Fog(0x05070a, 12, 46);
    scene.background = null;
    document.getElementById('hud').classList.remove('live');
    document.getElementById('screen-pause').classList.remove('active');
    resetGame();
    Pvp.showResult(snap);
  }

  function startStory(idx) {
    if (idx === 0) {
      startGame(0);
    } else {
      if (Battle.active()) Battle.exit();
      Story.exit();
      mode = 'story';
      storyIdx = idx;
      document.getElementById('screen-story').classList.remove('active');
      document.getElementById('screen-title').classList.remove('active');
      document.getElementById('screen-end').classList.remove('active');
      document.getElementById('screen-pause').classList.remove('active');
      document.getElementById('hud').classList.add('live');
      resetGame();
      levelObjs.forEach(function (o) { o.visible = false; });
      Story.start(idx, P);
      bodyYaw = P.yaw;
      camK = 1;
      state = 'fight';
      updateHUD(true);
      playStoryIntro(idx);
    }
    canvas.requestPointerLock && canvas.requestPointerLock();
  }

  function retryCurrent() {
    document.getElementById('screen-end').classList.remove('active');
    if (mode === 'story') {
      startStory(storyIdx);
    } else {
      startGame();
      canvas.requestPointerLock && canvas.requestPointerLock();
    }
  }

  function returnToTitle() {
    if (document.exitPointerLock) document.exitPointerLock();
    if (Battle.active()) Battle.exit();
    if (window.Pvp && Pvp.active()) Pvp.exit();
    var spv = document.getElementById('screen-pvp');
    if (spv) spv.classList.remove('active');
    Story.exit();
    mode = 'campaign';
    levelObjs.forEach(function (o) { o.visible = true; });
    scene.fog = new THREE.FogExp2(0x04090b, 0.042);
    scene.background = null;
    document.getElementById('screen-story').classList.remove('active');
    document.getElementById('screen-end').classList.remove('active');
    document.getElementById('screen-pause').classList.remove('active');
    document.getElementById('screen-title').classList.add('active');
    document.getElementById('hud').classList.remove('live');
    state = 'title';
    resetGame();
    Armory.refresh();
  }

  function storyComplete(idx) {
    state = 'story';
    if (document.exitPointerLock) document.exitPointerLock();
    document.getElementById('screen-end').classList.remove('active');
    document.getElementById('hud').classList.remove('live');
    document.getElementById('subtitle').classList.remove('on');
    updateWaypoint(null, '');
    hidePrompt();
    settleCoins(true);
    Story.openBrief(idx, 'ending');
  }

  function spawn(type, cx, cy) {
    var p = Level.cellCenter(cx, cy);
    // 不要生成在玩家脸上
    if (p.distanceTo(P.pos) < 7) {
      p.x += (Math.random() - 0.5) * 6;
      p.z += (Math.random() - 0.5) * 6;
    }
    Enemies.spawn(type, new THREE.Vector3(p.x, 0, p.z));
  }

  var said = null;
  function say(text, dur) {
    var el = document.getElementById('subtitle');
    el.textContent = text;
    el.classList.add('on');
    clearTimeout(said);
    said = setTimeout(function () { el.classList.remove('on'); }, (dur || 3) * 1000);
  }

  function setObjective(t, sub) {
    document.getElementById('obj-text').textContent = t;
    document.getElementById('obj-sub').textContent = sub;
  }

  function interact() {
    if (mode === 'story' && (storyIdx > 0 || Story.campaignExtraActive())) {
      Story.interact(P);
      return;
    }
    if (obj === 0) {
      var d = P.pos.distanceTo(Level.terminalPos());
      if (d < 2.6) {
        obj = 1;
        AbAudio.power();
        Level.openDoor('reactor');
        setObjective('前往反应堆', '摧毁核心');
        say('供电恢复 · B 区隔离门已解锁', 4);
        P.hp = Math.min(P.hpMax, P.hp + 25);
        spawn('crawler', 18, 14);
        spawn('crawler', 24, 12);
        spawn('drone', 26, 16);
        setTimeout(function () { if (state === 'fight') AbAudio.door(); }, 700);
        hidePrompt();
      }
    } else if (obj === 2) {
      var de = P.pos.distanceTo(Level.exitPos());
      if (de < 3.0) win();
    }
  }

  function toggleView() {
    thirdPerson = !thirdPerson;
    if (bodyGroup) bodyGroup.visible = thirdPerson;
    say(thirdPerson ? '第三人称视角' : '第一人称视角', 1.1);
  }

  function showPrompt(text) {
    var el = document.getElementById('prompt');
    document.getElementById('prompt-text').textContent = text;
    el.classList.add('on');
  }
  function hidePrompt() {
    document.getElementById('prompt').classList.remove('on');
  }

  // ---------------------------------------------------------
  function takeDamage(n, from) {
    if (state !== 'fight' || P.invuln > 0) return;
    P.hp -= n;
      if (mode === 'battle' && P.hp <= 0) { P.hp = 0; stats.deaths = (stats.deaths || 0) + 1; Battle.onPlayerDeath(); return; }
    if (mode === 'pvp' && P.hp <= 0) { P.hp = 0; updateHUD(true); return; }   // 房间对决：倒地等待服务端重生
    P.invuln = 0.35;
    AbAudio.hurt();
    var fl = document.getElementById('flash');
    fl.style.transition = 'none';
    fl.style.opacity = '1';
    setTimeout(function () { fl.style.transition = 'opacity .45s'; fl.style.opacity = '0'; }, 50);

    // 受击方向
    if (from) {
      var ang = Math.atan2(from.x - P.pos.x, from.z - P.pos.z);
      var rel = ang - P.yaw;
      var deg = (rel * 180 / Math.PI + 180) % 360;
      var dd = document.getElementById('dmg-dir');
      dd.style.setProperty('--a', deg.toFixed(0) + 'deg');
      dd.classList.add('on');
      dmgDirT = 0.7;
    }

    if (P.hp <= 0) {
      P.hp = 0;
      die();
    }
    updateHUD(true);
  }

  function die() {
    state = 'dead';
    stats.deaths = (stats.deaths || 0) + 1;
    AbAudio.lose();
    if (document.exitPointerLock) document.exitPointerLock();
    document.getElementById('end-kick').textContent = 'VITALS FLATLINE';
    document.getElementById('end-title').textContent = '任务失败';
    fillEnd();
    settleCoins(false);
    document.getElementById('screen-end').classList.add('active');
    document.getElementById('hud').classList.remove('live');
  }

  function storyFail(reason) {
    state = 'dead';
    stats.deaths = (stats.deaths || 0) + 1;
    if (AbAudio.lose) AbAudio.lose();
    if (document.exitPointerLock) document.exitPointerLock();
    document.getElementById('end-kick').textContent = 'MISSION FAILED · ' + (reason || '任务目标失败');
    document.getElementById('end-title').textContent = '任务失败';
    document.getElementById('subtitle').classList.remove('on');
    updateWaypoint(null, '');
    hidePrompt();
    fillEnd();
    settleCoins(false);
    document.getElementById('screen-end').classList.add('active');
    document.getElementById('hud').classList.remove('live');
  }

  function win() {
    if (mode === 'story' && storyIdx === 0) {
      state = 'story';
      AbAudio.win();
      if (document.exitPointerLock) document.exitPointerLock();
      document.getElementById('hud').classList.remove('live');
      updateWaypoint(null, '');
      hidePrompt();
      settleCoins(true);
      Story.campaignComplete();
      return;
    }
    state = 'win';
    AbAudio.win();
    if (document.exitPointerLock) document.exitPointerLock();
    document.getElementById('end-kick').textContent = 'EXTRACTION COMPLETE';
    document.getElementById('end-title').textContent = '撤离成功';
    fillEnd();
    settleCoins(true);
    document.getElementById('screen-end').classList.add('active');
    document.getElementById('hud').classList.remove('live');
  }

  function fillEnd() {
    document.getElementById('end-kill').textContent = stats.kills;
    document.getElementById('end-head').textContent = stats.heads;
    var acc = stats.shots > 0 ? Math.round(stats.hits / stats.shots * 100) : 0;
    document.getElementById('end-acc').textContent = acc + '%';
    var m = Math.floor(stats.time / 60), s = Math.floor(stats.time % 60);
    document.getElementById('end-time').textContent = m + ':' + (s < 10 ? '0' : '') + s;
  }

  // 结算金币：通关奖励 + 战绩加成（同一局只结算一次）
  var coinSettled = false;
  function settleCoins(winFlag) {
    if (coinSettled) {
      return { win: winFlag, lines: [], total: 0, balance: Armory.coins() };
    }
    coinSettled = true;
    var res = Armory.settle({
      mode: mode,
      chapter: mode === 'story' ? storyIdx : 0,
      win: winFlag,
      kills: stats.kills,
      heads: stats.heads,
      shots: stats.shots,
      hits: stats.hits,
      time: stats.time,
      deaths: stats.deaths || 0
    });
    Armory.renderSettle(res);
    return res;
  }

  // ---------------------------------------------------------
  function updatePlayer(dt) {
    var sprint = !!(keys['ShiftLeft'] || keys['ShiftRight']);
    // C 键切换下蹲：接管炮位/机枪时自动起身
    if (window.Story && Story.turretMounted && Story.turretMounted()) P.crouch = false;
    P.crouchT += ((P.crouch ? 1 : 0) - P.crouchT) * Math.min(1, dt * 12);
    if (P.crouch) sprint = false;
    var fwd = new THREE.Vector3(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    var right = new THREE.Vector3(Math.cos(P.yaw), 0, -Math.sin(P.yaw));

    var wish = new THREE.Vector3();
    if (keys['KeyW'] || keys['ArrowUp']) wish.add(fwd);
    if (keys['KeyS'] || keys['ArrowDown']) wish.sub(fwd);
    if (keys['KeyD'] || keys['ArrowRight']) wish.add(right);
    if (keys['KeyA'] || keys['ArrowLeft']) wish.sub(right);
    // 上防空炮时锁定移动
    if (window.Story && Story.turretMounted && Story.turretMounted()) wish.set(0, 0, 0);
    if (mode === 'pvp' && window.Pvp && Pvp.selfDead()) wish.set(0, 0, 0);   // 房间对决：被击倒等待重生

    var moving = wish.lengthSq() > 0;
    if (moving) wish.normalize();

    var speed = sprint ? 8.2 : 5.1;
    speed *= (1 - 0.46 * P.crouchT);          // 下蹲减速
    if (Weapons.moveMul) speed *= Weapons.moveMul();   // 枪械特性：移动速度倍率（重枪减速 / 轻枪加速）
    if (Weapons.isAiming()) speed *= 0.58;
    if (moving) {
      P.vel.x += (wish.x * speed - P.vel.x) * Math.min(1, dt * 12);
      P.vel.z += (wish.z * speed - P.vel.z) * Math.min(1, dt * 12);
    } else {
      P.vel.multiplyScalar(Math.max(0, 1 - dt * 12));
    }

    Level.move(P.pos, P.vel.x * dt, P.vel.z * dt, 0.42);

    // 跳跃：空格起跳，仅改变离地高度，水平碰撞与掩体阻挡不受影响
    if ((P.jumpQueued || keys['Space']) && P.pos.y <= 0.0001 && P.jumpV <= 0 && P.crouchT < 0.5) {
      P.jumpQueued = false;
      P.jumpV = 4.6;
      AbAudio.step(true);
    }
    P.jumpQueued = false;
    if (P.pos.y > 0 || P.jumpV > 0) {
      P.jumpV -= 14 * dt;
      P.pos.y += P.jumpV * dt;
      if (P.pos.y <= 0) {
        P.pos.y = 0;
        P.jumpV = 0;
        AbAudio.step(false);
      }
    }

    // 头部摆动 + 脚步声
    var sp = Math.hypot(P.vel.x, P.vel.z);
    if (sp > 0.6) {
      var prev = P.bobT;
      P.bobT += dt * (sprint ? 11.5 : 7.6);
      if (Math.floor(prev / Math.PI) !== Math.floor(P.bobT / Math.PI)) AbAudio.step(sprint);
    } else {
      P.bobT += dt * 1.2;
    }

    var bobAmp = Math.min(1, sp / 5) * (sprint ? 0.055 : 0.032) * (1 - 0.45 * P.crouchT);
    var recoil = Weapons.update(dt, { moving: sp > 0.6, sprint: sprint });

    // 上防空炮时手电调暗，避免近距离炮身过曝
    var onTurret = window.Story && Story.turretMounted && Story.turretMounted();
    flashLight.intensity = onTurret ? 0.45 : ((typeof mode !== 'undefined' && mode === 'battle') ? 0 : (thirdPerson ? 2.1 : 2.5));
    if (gunLight) gunLight.intensity = onTurret ? 0.25 : 1.3;

    if (thirdPerson && bodyGroup) {
      // 身体带惯性跟随视角：转身速度放慢到肉眼可见（约 240°/s）
      var dYaw = ((P.yaw - bodyYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
      var maxTurn = dt * 4.2;
      var turning = Math.abs(dYaw) > 0.02;
      if (dYaw > maxTurn) dYaw = maxTurn;
      else if (dYaw < -maxTurn) dYaw = -maxTurn;
      bodyYaw += dYaw;

      var rem = ((P.yaw - bodyYaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;

      bodyGroup.position.set(P.pos.x, P.pos.y, P.pos.z);
      bodyGroup.rotation.y = bodyYaw;
      // 转身时向侧倾，增强"身体在转"的反馈
      var lean = Math.max(-0.22, Math.min(0.22, rem * 0.16));
      bodyGroup.rotation.z += (lean - bodyGroup.rotation.z) * Math.min(1, dt * 8);

      var U = bodyGroup.userData;
      // 人形动作（行走 / 跑步 / 瞄准 / 换弹 / 射击后坐 / 转身踏步）统一交给骨骼系统
      if (U.rig) {
        PlayerRig.applyLocomotion(U.rig, dt, {
          spd: sp,
          pitch: P.pitch,
          aiming: Weapons.isAiming(),
          reloading: Weapons.isReloading(),
          reloadP: Weapons.reloadProgress(),
          turning: turning,
          rem: rem,
          crouch: P.crouchT
        });
      }
      // 转身时脚步摩擦粒子
      if (turning && Math.random() < 0.25) {
        FX.sparks(new THREE.Vector3(P.pos.x, 0.12, P.pos.z), 1, { color: 0x8fb0b8, spread: 1.2, size: 4, life: 0.25 });
      }

      // 相机：距离平滑 + 墙体避让
      var freeK = 0.26;
      var probe = new THREE.Vector3();
      for (var kk = 1; kk >= 0.26; kk -= 0.1) {
        probe.set(
          P.pos.x + right.x * kk - fwd.x * 4.0 * kk,
          1.72 - 0.55 * P.crouchT + P.pos.y,
          P.pos.z + right.z * kk - fwd.z * 4.0 * kk
        );
        var cc = Level.worldToCell(probe.x, probe.z);
        if (!Level.isSolid(cc.cx, cc.cy)) { freeK = kk; break; }
      }
      camK += (freeK - camK) * Math.min(1, dt * 9);
      camK = Math.max(0.24, Math.min(1, camK));

      var camP = new THREE.Vector3(
        P.pos.x + right.x * camK - fwd.x * 4.0 * camK,
        1.72 - 0.55 * P.crouchT + P.pos.y,
        P.pos.z + right.z * camK - fwd.z * 4.0 * camK
      );
      camera.position.lerp(camP, Math.min(1, dt * 20));
      camera.rotation.set(P.pitch + recoil * 1.1, P.yaw, 0, 'YXZ');
      bodyGroup.visible = camK > 0.5;
    } else {
      var eye = 1.66 - 0.55 * P.crouchT + P.pos.y + Math.sin(P.bobT) * bobAmp;
      camera.position.set(P.pos.x, eye, P.pos.z);
      camera.rotation.set(P.pitch + recoil * 1.1, P.yaw, Math.sin(P.bobT * 0.5) * 0.004 * (sp > 0.6 ? 1 : 0), 'YXZ');
    }

    // 开镜 / 视角（装配倍镜显示分划；红点 / 全息保持无镜画面，由中央圆窗显示镜内画面）
    var scoped = Weapons.isScoped();
    var sight = Weapons.isAiming() ? Weapons.sightMode() : 'none';
    var pipOn = sight === 'reddot' && !thirdPerson && !Weapons.isReloading();
    var scopeEl = document.getElementById('scope');
    scopeEl.classList.toggle('on', scoped);
    scopeEl.classList.toggle('reddot', false);
    var pipEl = document.getElementById('pip');
    pipEl.classList.toggle('on', pipOn);
    pipActive = pipOn;
    // 开镜（含无瞄具的机瞄）时隐藏 HUD 准心，改由枪自带瞄准具作为准心
    document.getElementById('cross').style.opacity = (Weapons.isAiming() || scoped) ? '0' : '1';
    Weapons.setVisible(!thirdPerson && !scoped && !(window.Story && Story.turretMounted && Story.turretMounted()));

    // 瞄准 FOV：红点 / 全息主画面整体拉近 1.5×（49.3°），镜内高倍画面显示在瞄具镜窗内
    var adsFov = Weapons.adsFov();
    var targetFov = Weapons.isAiming() ? adsFov : 74;
    if (pipOn) targetFov = 74 / 1.5;
    if (thirdPerson) targetFov = Weapons.isAiming() ? Math.max(34, adsFov * 0.94) : 70;
    camera.fov += (targetFov - camera.fov) * Math.min(1, dt * 12);
    camera.updateProjectionMatrix();

    // 进入红点 / 全息时圆窗倍率从当前视角平滑过渡
    if (pipOn) {
      if (!pipWasOn) pipFovCur = camera.fov;
      pipFovCur += (adsFov - pipFovCur) * Math.min(1, dt * 12);
    }
    pipWasOn = pipOn;

    if (P.invuln > 0) P.invuln -= dt;

    // 开火（上防空炮时由故事模式的炮位逻辑接管，不开随身枪械）
    if (keys.fire && !(mode === 'pvp' && window.Pvp && Pvp.selfDead())) {
      var turretHandled = window.Story && Story.turretFire && Story.turretFire(performance.now());
      if (!turretHandled) {
        var now = performance.now();
        var r = Weapons.fire(now);
        if (r && r.fired) {
          // 身体后坐：按枪械后坐力给一次冲量，随后由弹簧自然回位
          PlayerRig.kickRecoil(1.7 + (Weapons.def().recoil || 0.02) * 28);
          stats.shots += Weapons.def().pellets;
          var hitCount = 0;
          (r.results || []).forEach(function (res) {
            if (res.hit) { hitCount++; if (res.head) { stats.heads++; showHit(true); } else showHit(false); }
            if (res.core) damageCore(Weapons.def().dmg);
          });
          stats.hits += hitCount;
          if (!hitCount) AbAudio.dry();
        } else if (r && r.empty) {
          AbAudio.dry();
        }
      }
    }
  }

  function showHit(head) {
    var el = document.getElementById(head ? 'headmark' : 'hitmark');
    el.classList.add('on');
    clearTimeout(el._t);
    el._t = setTimeout(function () { el.classList.remove('on'); }, 90);
    if (head) AbAudio.headshot(); else AbAudio.hit();
  }

  function damageCore(n) {
    if (coreHp <= 0) return;
    if (coreShielded) {
      if (Math.random() < 0.35) say('核心护盾生效 · 先击破守望者', 1.6);
      return;
    }
    coreHp -= n;
    if (coreHp <= 0) {
      coreHp = 0;
      destroyCore();
    }
  }

  function destroyCore() {
    obj = 2;
    var core = Level.coreMesh();
    if (core) core.visible = false;
    AbAudio.power();
    FX.sparks(Level.reactorPos(), 60, { color: 0xff8a3a, spread: 14, size: 12, life: 1.2 });
    say('核心已摧毁 · 立即从入口撤离', 5);
    setObjective('撤离', '返回入口，离开设施');
    spawn('crawler', 20, 12);
    spawn('crawler', 24, 15);
    spawn('drone', 22, 10);
    setTimeout(function () { if (state === 'fight') AbAudio.door(); }, 600);
    if (mode === 'story' && storyIdx === 0) Story.beginCampaignExtra(P);
  }

  // ---------------------------------------------------------
  function updateObjective(dt) {
    // 提示
    if (obj === 0) {
      if (P.pos.distanceTo(Level.terminalPos()) < 2.6) showPrompt('恢复供电');
      else hidePrompt();
    } else if (obj === 2) {
      if (P.pos.distanceTo(Level.exitPos()) < 3.0) showPrompt('撤离');
      else hidePrompt();
    } else {
      hidePrompt();
    }

    // 路径指示：电源 → 隔离门 → 守望者 / 核心 → 撤离
    var target = null, label = '';
    if (obj === 0) {
      target = Level.terminalPos(); label = '电源终端';
    } else if (obj === 1) {
      if (!Level.doorOpen('reactor') || P.pos.x < 99) {
        target = Level.doorPos(); label = '隔离区大门';
      } else if (Boss.isActive()) {
        target = Boss.group().position.clone().setY(2.6); label = '守望者';
      } else {
        target = Level.reactorPos(); label = '反应堆核心';
      }
    } else if (obj === 2) {
      target = Level.exitPos(); label = '撤离点';
    }
    updateWaypoint(target, label);

    // Boss 触发
    if (obj === 1 && !bossSpawned) {
      var dR = P.pos.distanceTo(Level.reactorPos());
      if (dR < 26) {
        bossSpawned = true;
        Boss.spawn(new THREE.Vector3(118.4, 0, 57.6));
        document.getElementById('boss-hp').classList.add('on');
        say('检测到守望者 · 击破它才能解除核心护盾', 5);
        setObjective('击破守望者', '核心处于护盾保护中');
        AbAudio.alert();
      }
    }

    // 反应堆防守波
    if (obj === 1 && coreHp > 0) {
      var inReactor = P.pos.distanceTo(Level.reactorPos()) < 22;
      if (inReactor && !Boss.isActive()) {
        if (!reactorActive) {
          reactorActive = true;
          say('核心暴露 · 摧毁它', 3);
        }
        reactorWaveT -= dt;
        if (reactorWaveT <= 0) {
          reactorWaveT = 7.5;
          if (Enemies.count() < 9) {
            var spots = [[33, 12], [38, 14], [35, 18], [31, 16]];
            var s = spots[Math.floor(Math.random() * spots.length)];
            spawn(Math.random() < 0.75 ? 'crawler' : 'drone', s[0], s[1]);
          }
        }
      }
    }
  }

  function updateWaypoint(target, label) {
    var el = document.getElementById('waypoint');
    if (!target) {
      el.classList.remove('on');
      objectiveBeacon.visible = false;
      return;
    }
    el.classList.add('on');
    document.getElementById('wp-label').textContent = label;

    objectiveBeacon.visible = true;
    objectiveBeacon.position.set(target.x, 4.6, target.z);
    objectiveBeacon.material.opacity = 0.15 + Math.sin(performance.now() * 0.003) * 0.06;

    var v = target.clone().project(camera);
    var dist = target.distanceTo(P.pos);
    document.getElementById('wp-dist').textContent = Math.round(dist) + 'm';

    var w = window.innerWidth, h = window.innerHeight;
    var sx = (v.x * 0.5 + 0.5) * w;
    var sy = (-v.y * 0.5 + 0.5) * h;
    var behind = v.z > 1;
    var margin = 78;
    var onScreen = !behind && sx > margin && sx < w - margin && sy > 90 && sy < h - 130;
    var arrow = document.getElementById('wp-arrow');

    if (onScreen) {
      el.classList.remove('edge');
      el.style.left = sx + 'px';
      el.style.top = sy + 'px';
    } else {
      el.classList.add('edge');
      var cx = w / 2, cy = h / 2;
      var dx = sx - cx, dy = sy - cy;
      if (behind) { dx = -dx; dy = -dy; }
      if (Math.abs(dx) < 0.001 && Math.abs(dy) < 0.001) dy = -1;
      var ang = Math.atan2(dy, dx);
      var rx = w / 2 - margin, ry = h / 2 - margin;
      var ca = Math.cos(ang), sa = Math.sin(ang);
      var scale = Math.min(
        Math.abs(ca) > 0.001 ? rx / Math.abs(ca) : 9999,
        Math.abs(sa) > 0.001 ? ry / Math.abs(sa) : 9999
      );
      el.style.left = (cx + ca * scale) + 'px';
      el.style.top = (cy + sa * scale) + 'px';
      arrow.style.transform = 'rotate(' + (ang * 180 / Math.PI) + 'deg)';
    }
  }

  // ---------------------------------------------------------
  var lastHud = 0;
  function updateHUD(force) {
    var now = performance.now();
    if (!force && now - lastHud < 55) return;
    lastHud = now;

    var hpEl = document.getElementById('hp-fill');
    hpEl.style.width = (P.hp / P.hpMax * 100).toFixed(1) + '%';
    hpEl.classList.toggle('low', P.hp < 35);
    document.getElementById('hp-num').textContent = Math.ceil(P.hp);

    var d = Weapons.def();
    document.getElementById('a-mag').textContent = d.mag;
    document.getElementById('a-res').textContent = d.reserve;
    document.getElementById('w-name').textContent = d.name;
    var modEl = document.getElementById('w-mods');
    if (modEl) {
      var MOD_TAG = {
        reddot: '红点', holo: '全息', x2: '2×镜', x4: '4×镜', x6: '6×镜',
        laser: '激光', grip: '握把', bipod: '脚架',
        suppressor: '消音', comp: '补偿器', brake: '制退器', flashhider: '消焰器',
        pu4: 'PU 4×镜', gp25: '榴弹筒', ak_slant: '斜切制退器', ak_pbs: 'PBS 消音'
      };
      var tags = [];
      if (d.mods) {
        ['scope', 'aux', 'muzzle'].forEach(function (s) {
          var id = d.mods[s];
          if (id) tags.push(MOD_TAG[id] || id);
        });
      }
      modEl.textContent = tags.length ? tags.join(' · ') : '';
    }

    var pips = document.getElementById('a-pips');
    if (pips.childElementCount !== Math.min(d.magSize, 30)) {
      pips.innerHTML = '';
      for (var i = 0; i < Math.min(d.magSize, 30); i++) pips.appendChild(document.createElement('i'));
    }
    for (var k = 0; k < pips.childElementCount; k++) {
      pips.children[k].classList.toggle('empty', k >= d.mag);
    }

    // Boss 血条
    var bh = document.getElementById('boss-hp');
    if (Boss.isActive()) {
      bh.classList.add('on');
      document.getElementById('bh-fill').style.width = (Boss.hpRatio() * 100).toFixed(1) + '%';
    } else if (!bossSpawned) {
      bh.classList.remove('on');
    }

    // 准星扩散
    var spread = Weapons.isAiming() ? 6 : 14;
    if (Math.hypot(P.vel.x, P.vel.z) > 1) spread += 4;
    document.getElementById('cross').style.setProperty('--spread', spread + 'px');
    var cross = document.getElementById('cross');
    cross.style.transform = 'scale(' + (spread / 10).toFixed(2) + ')';
  }

  // 反射式瞄具画中画：镜窗位置 / 尺寸 / 转角由枪模当前姿态实时投影得到，跟随枪模摆动与后坐
  function drawPip() {
    if (!pipActive || !pipCam || !pipRT) return;
    var w = window.innerWidth, h = window.innerHeight;
    var rv = Weapons.reflexView(camera);
    if (!rv) return;
    pipW = rv.w;
    pipH = rv.h;
    pipR = Math.min(pipW, pipH) * (rv.id === 'holo' ? 0.16 : 0.2);
    pipId = rv.id;
    var pipEl = document.getElementById('pip');
    pipEl.style.width = pipW.toFixed(1) + 'px';
    pipEl.style.height = pipH.toFixed(1) + 'px';
    pipEl.style.left = rv.cx.toFixed(1) + 'px';
    pipEl.style.top = rv.cy.toFixed(1) + 'px';
    pipEl.style.transform = 'translate(-50%, -50%) rotate(' + (-rv.angle).toFixed(4) + 'rad)';
    pipEl.style.setProperty('--pip-r', pipR.toFixed(1) + 'px');
    pipCam.fov = pipFovCur;
    pipCam.aspect = pipW / pipH;
    pipCam.near = camera.near;
    pipCam.far = camera.far;
    pipCam.position.copy(camera.position);
    pipCam.quaternion.copy(camera.quaternion);
    pipCam.updateProjectionMatrix();
    pipCam.updateMatrixWorld(true);
    var wasVis = Weapons.isVisible ? Weapons.isVisible() : false;
    if (wasVis) Weapons.setVisible(false);
    // 1) 镜内画面 → 纹理（宽高比与镜窗一致，内容与主画面同倍率无缝衔接）
    renderer.setRenderTarget(pipRT);
    renderer.setScissorTest(false);
    renderer.clear(true, true, true);
    renderer.render(scene, pipCam);
    renderer.setRenderTarget(null);
    if (wasVis) Weapons.setVisible(true);
    // 2) 圆角矩形镜窗叠回主画面（位置 / 转角同步瞄具，圆角外 discard）
    pipQuad.material.uniforms.uSize.value.set(pipW, pipH);
    pipQuad.material.uniforms.uCorner.value = pipR;
    pipQuad.position.set((rv.cx / w) * 2 - 1, 1 - (rv.cy / h) * 2, 0);
    pipQuad.rotation.z = rv.angle;
    pipQuad.scale.set(pipW / w, pipH / h, 1);
    var prevAuto = renderer.autoClear;
    renderer.autoClear = false;
    renderer.render(pipScene, pipOrtho);
    renderer.autoClear = prevAuto;
  }

  function hidePip() {
    pipActive = false;
    pipWasOn = false;
    var pe = document.getElementById('pip');
    if (pe) pe.classList.remove('on');
  }

  // ---------------------------------------------------------
  function animate() {
    requestAnimationFrame(animate);
    var dt = Math.min(0.05, clock.getDelta());
    if (state !== 'fight' && pipActive) hidePip();

    if (state === 'fight') {
      stats.time += dt;
      updatePlayer(dt);
      if (mode === 'battle') {
        Battle.update(dt, P, camera);
      } else if (mode === 'pvp') {
        Pvp.update(dt);
      } else if (mode === 'story' && (storyIdx > 0 || Story.campaignExtraActive())) {
        Story.update(dt, P, camera);
      } else {
        Enemies.update(dt, { pos: camera.position.clone().setY(1.2) }, camera);
        Boss.update(dt, new THREE.Vector3(P.pos.x, 0, P.pos.z));
        updateObjective(dt);
      }
      updateHUD(false);

      if (dmgDirT > 0) {
        dmgDirT -= dt;
        if (dmgDirT <= 0) document.getElementById('dmg-dir').classList.remove('on');
      }
    } else if (state === 'cinematic') {
      if (heliCine) updateHeliCine(dt);
      else Story.updateIntro(dt, camera);
    } else if (state === 'title') {
      // 标题：缓慢推进镜头
      var t = performance.now() * 0.00008;
      var sp2 = Level.startPos();
      camera.position.set(sp2.x + Math.sin(t * 3) * 1.2, 1.7, sp2.z + 3 + Math.cos(t * 2) * 1.5);
      camera.lookAt(sp2.x + 8, 1.6, sp2.z - 2);
      camera.fov = 74;
      camera.updateProjectionMatrix();
    }

    Level.update(dt, camera);
    FX.update(dt);
    Armory.frame(dt);

    if (filmPass) filmPass.uniforms.uTime.value = performance.now() * 0.001;
    var frozenScene = mode === 'story' && (storyIdx === 2 || (Story.themeKey && Story.themeKey() === 'frozen'));
    renderer.toneMappingExposure = frozenScene ? 0.64 : (state === 'cinematic' && storyIdx === 0 ? 1.12 : 0.86);
    flashLight.intensity = (state === 'cinematic' && heliCine) ? 0 : (frozenScene ? 1.35 : 2.5);
    ambLight.intensity = frozenScene ? 0.25 : 0.5;
    if (bloomPass) {
      bloomPass.strength = frozenScene ? 0.1 : (Weapons.def && Weapons.def().id === 'shotgun' ? 0.55 : 0.5);
      bloomPass.threshold = frozenScene ? 0.95 : 0.82;
    }

    composer.render();
    if (pipActive) drawPip();
  }

  window.addEventListener('load', function () {
    try { init(); } catch (e) {
      console.error(e);
      var b = document.getElementById('boot');
      if (b) b.textContent = '初始化失败：' + e.message;
    }
  });
})();
