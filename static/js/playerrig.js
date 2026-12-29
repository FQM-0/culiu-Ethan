/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  Player 骨骼系统
   ------------------------------------------------------------
   职责：
   1. 创建命名骨骼层级（root → pelvis → spine → chest → neck/head、
      双臂双手、双腿双脚、背包与武器挂点）；
   2. 提供统一的复位、两骨 IK 与姿势计算接口；
   3. 承载第三人称 / 首页待机 / 撤离过场三套动作，替代原先各处
      散落且重复的关节旋转与 IK 代码。
   说明：骨骼枢轴与旧模型 Group 坐标完全一致，只影响外观与动作，
   不改动任何玩法数值。
   ============================================================ */
(function () {
  'use strict';

  // 骨骼静止姿势参数（与原 armory.js 中各关节坐标保持一致）
  var REST = {
    pelvisY: 1.02,          // 髋部高度（原 leg root 高度）
    chestY: 0.10,           // pelvis → chest 间距（世界高度 1.12，原 torso）
    neckY: 0.58,            // chest → neck 间距（原 headG 高度）
    shoulderY: 0.46,        // chest → 肩关节高度
    shoulderX: 0.30,        // 肩宽半距
    upperArmLen: 0.28,      // 肩 → 肘
    forearmLen: 0.28,       // 肘 → 腕
    hipX: 0.115,            // 髋宽半距
    thighLen: 0.44,         // 髋 → 膝
    shinLen: 0.44,          // 膝 → 踝
    backpack: [0, 0.26, 0.26],
    weapon: [0.15, 0.26, -0.3],
    weaponRotY: -0.05,
    weaponScale: 0.78
  };

  // 第三人称动作状态（走路相位、瞄准/换弹权重、后坐弹簧、转身踏步相位）
  var ANIM = { aim: 0, reload: 0, rc: 0, rv: 0, pivot: 0, walkT: 0, crouch: 0 };

  /* IK 复用的临时向量 / 四元数（避免每帧新建对象） */
  var IK_TARGET_R = new THREE.Vector3(), IK_TARGET_L = new THREE.Vector3();
  var IK_A = new THREE.Vector3(), IK_F = new THREE.Vector3();
  var IK_UP = new THREE.Vector3(0, -1, 0);
  var IK_Q = new THREE.Quaternion(), IK_Q2 = new THREE.Quaternion(), IK_Q3 = new THREE.Quaternion();

  function mkBone(name, x, y, z, parent) {
    var b = new THREE.Group();
    b.name = name;
    b.position.set(x, y, z);
    parent.add(b);
    return b;
  }

  /* ---------------- 创建命名骨架 ---------------- */
  function createSkeleton() {
    var root = new THREE.Group();
    root.name = 'player_rig';

    /* 中轴：骨盆 → 脊柱 → 胸腔 → 颈 → 头 */
    var pelvis = mkBone('pelvis', 0, REST.pelvisY, 0, root);
    var spine = mkBone('spine', 0, 0, 0, pelvis);
    var chest = mkBone('chest', 0, REST.chestY, 0, spine);
    var neck = mkBone('neck', 0, REST.neckY, 0, chest);
    var head = mkBone('head', 0, 0, 0, neck);

    /* 挂点：背包 / 武器 */
    var backpack = mkBone('backpack', REST.backpack[0], REST.backpack[1], REST.backpack[2], chest);
    var weaponSocket = mkBone('weaponSocket', REST.weapon[0], REST.weapon[1], REST.weapon[2], chest);
    weaponSocket.rotation.y = REST.weaponRotY;
    var weaponMount = mkBone('weaponMount', 0, 0, 0, weaponSocket);
    weaponMount.scale.setScalar(REST.weaponScale);

    /* 双臂：肩 → 上臂 → 前臂 → 手 */
    function arm(sd, tag) {
      var shoulder = mkBone('shoulder' + tag, 0, REST.shoulderY, 0, chest);
      var upper = mkBone('upperArm' + tag, sd * REST.shoulderX, 0, 0, shoulder);
      var fore = mkBone('forearm' + tag, 0, -REST.upperArmLen, 0, upper);
      var hand = mkBone('hand' + tag, 0, -REST.forearmLen, 0, fore);
      return { shoulder: shoulder, upper: upper, fore: fore, hand: hand };
    }
    var armL = arm(-1, 'L'), armR = arm(1, 'R');

    /* 双腿：髋 → 大腿 → 小腿 → 脚 */
    function leg(sd, tag) {
      var thigh = mkBone('thigh' + tag, sd * REST.hipX, 0, 0, pelvis);
      var shin = mkBone('shin' + tag, 0, -REST.thighLen, 0, thigh);
      var foot = mkBone('foot' + tag, 0, -REST.shinLen, 0, shin);
      return { thigh: thigh, shin: shin, foot: foot };
    }
    var legL = leg(-1, 'L'), legR = leg(1, 'R');

    var bones = {
      pelvis: pelvis, spine: spine, chest: chest, neck: neck, head: head,
      backpack: backpack, weaponSocket: weaponSocket, weaponMount: weaponMount,
      shoulderL: armL.shoulder, upperArmL: armL.upper, forearmL: armL.fore, handL: armL.hand,
      shoulderR: armR.shoulder, upperArmR: armR.upper, forearmR: armR.fore, handR: armR.hand,
      thighL: legL.thigh, shinL: legL.shin, footL: legL.foot,
      thighR: legR.thigh, shinR: legR.shin, footR: legR.foot
    };

    return { root: root, bones: bones, rest: REST };
  }

  /* ---------------- 复位到静止姿势 ---------------- */
  function resetPose(rig) {
    var b = rig && rig.bones;
    if (!b) return;
    for (var k in b) {
      if (!Object.prototype.hasOwnProperty.call(b, k)) continue;
      b[k].quaternion.set(0, 0, 0, 1);
      b[k].rotation.set(0, 0, 0);
    }
    b.pelvis.position.set(0, REST.pelvisY, 0);
    b.spine.position.set(0, 0, 0);
    b.chest.position.set(0, REST.chestY, 0);
    b.neck.position.set(0, REST.neckY, 0);
    b.head.position.set(0, 0, 0);
    b.backpack.position.set(REST.backpack[0], REST.backpack[1], REST.backpack[2]);
    b.weaponSocket.position.set(REST.weapon[0], REST.weapon[1], REST.weapon[2]);
    b.weaponSocket.rotation.y = REST.weaponRotY;
    b.weaponMount.position.set(0, 0, 0);
    b.shoulderL.position.set(0, REST.shoulderY, 0);
    b.shoulderR.position.set(0, REST.shoulderY, 0);
    b.upperArmL.position.set(-REST.shoulderX, 0, 0);
    b.upperArmR.position.set(REST.shoulderX, 0, 0);
    b.forearmL.position.set(0, -REST.upperArmLen, 0);
    b.forearmR.position.set(0, -REST.upperArmLen, 0);
    b.handL.position.set(0, -REST.forearmLen, 0);
    b.handR.position.set(0, -REST.forearmLen, 0);
    b.thighL.position.set(-REST.hipX, 0, 0);
    b.thighR.position.set(REST.hipX, 0, 0);
    b.shinL.position.set(0, -REST.thighLen, 0);
    b.shinR.position.set(0, -REST.thighLen, 0);
    b.footL.position.set(0, -REST.shinLen, 0);
    b.footR.position.set(0, -REST.shinLen, 0);
    ANIM.aim = ANIM.reload = ANIM.rc = ANIM.rv = ANIM.pivot = ANIM.walkT = ANIM.crouch = 0;
  }

  /* 两骨 IK：把「肩 → 肘 → 腕」链条的手腕送到 chest 局部坐标目标点
     sd：-1 左 / 1 右；tgt：手腕目标；px/py/pz：肘部朝向提示向量；slack：肩部可前伸的最大距离 */
  function solveArmIK(rig, sd, tgt, px, py, pz, slack) {
    var b = rig && rig.bones;
    if (!b) return;
    var upper = sd < 0 ? b.upperArmL : b.upperArmR;
    var fore = sd < 0 ? b.forearmL : b.forearmR;
    var L1 = REST.upperArmLen, L2 = REST.forearmLen;
    var maxR = L1 + L2 - 0.012;
    var ox = sd * REST.shoulderX, oy = REST.shoulderY, oz = 0;
    var vx = tgt.x - ox, vy = tgt.y - oy, vz = tgt.z - oz;
    var D = Math.sqrt(vx * vx + vy * vy + vz * vz);
    if (D < 1e-4) return;
    // 够不到时肩部随之前伸（肩胛前引），最多 slack 米，避免手臂僵直穿过枪身
    if (D > maxR && slack > 0) {
      var over = Math.min(D - maxR, slack);
      ox += vx / D * over; oy += vy / D * over; oz += vz / D * over;
      vx = tgt.x - ox; vy = tgt.y - oy; vz = tgt.z - oz;
      D = Math.sqrt(vx * vx + vy * vy + vz * vz);
      if (D < 1e-4) return;
    }
    // upperArm 位于 shoulder 骨下：换算为 shoulder 局部坐标
    upper.position.set(ox, oy - REST.shoulderY, oz);
    var ux = vx / D, uy = vy / D, uz = vz / D;
    var dEff = Math.min(D, maxR);
    // 极向量去掉「肩→目标」方向上的分量，得到肘部应偏向的平面
    var pdot = px * ux + py * uy + pz * uz;
    var nx = px - ux * pdot, ny = py - uy * pdot, nz = pz - uz * pdot;
    var nl = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (nl < 1e-5) { nx = 0; ny = -1; nz = 0; } else { nx /= nl; ny /= nl; nz /= nl; }
    // 余弦定理：上臂与「肩→目标」方向的夹角
    var cosA = (L1 * L1 + dEff * dEff - L2 * L2) / (2 * L1 * dEff);
    cosA = cosA > 1 ? 1 : (cosA < -1 ? -1 : cosA);
    var sinA = Math.sqrt(Math.max(0, 1 - cosA * cosA));
    var ax = ux * cosA + nx * sinA, ay = uy * cosA + ny * sinA, az = uz * cosA + nz * sinA;
    // 肘点与「肘→腕」方向；超出手臂长度时手腕落在最远可达点
    var ex = ox + ax * L1, ey = oy + ay * L1, ez = oz + az * L1;
    var fx = ox + ux * dEff - ex, fy = oy + uy * dEff - ey, fz = oz + uz * dEff - ez;
    var fl = Math.sqrt(fx * fx + fy * fy + fz * fz);
    if (fl < 1e-5) return;
    // 上臂骨：把朝下的 -Y 轴转到上臂方向；前臂骨：再叠加前臂方向的差值
    IK_A.set(ax, ay, az);
    IK_F.set(fx / fl, fy / fl, fz / fl);
    IK_Q.setFromUnitVectors(IK_UP, IK_A);
    IK_Q2.setFromUnitVectors(IK_UP, IK_F);
    upper.quaternion.copy(IK_Q);
    fore.quaternion.copy(IK_Q3.copy(IK_Q).invert().multiply(IK_Q2));
  }

  /* 开火后坐冲量 */
  function kickRecoil(base) {
    ANIM.rv = Math.min(8, ANIM.rv + base);
  }

  function clamp01(v) { return v < 0 ? 0 : (v > 1 ? 1 : v); }

  /* ---------------- 第三人称：行走 / 冲刺 / 瞄准 / 换弹 / 后坐 / 转身 ---------------- */
  // ctx：{ spd, pitch, aiming, reloading, reloadP, turning, rem }
  function applyLocomotion(rig, dt, ctx) {
    var b = rig && rig.bones;
    if (!b) return;
    var A = ANIM;

    // 头部跟随视角（取平滑前的当前权重，与原逻辑顺序一致）
    b.head.rotation.y = Math.max(-1.0, Math.min(1.0, ctx.rem)) * (1 - A.aim * 0.65);
    b.head.rotation.x = ctx.pitch * (0.5 + A.aim * 0.22) - A.rc * 0.4 + A.crouch * 0.16;

    var spd2 = ctx.spd;
    var aiming = !!ctx.aiming;
    var reloading = !!ctx.reloading;
    var rp = ctx.reloadP || 0;

    // 状态权重平滑，避免姿势瞬间跳变
    A.aim += ((aiming ? 1 : 0) - A.aim) * Math.min(1, dt * 9);
    A.reload += ((reloading ? 1 : 0) - A.reload) * Math.min(1, dt * 14);
    // 下蹲权重（0 站 → 1 深蹲）
    A.crouch += (clamp01(ctx.crouch || 0) - A.crouch) * Math.min(1, dt * 11);
    var crK = A.crouch;
    // 后坐：二阶弹簧回正（先猛地后仰再自然回位）
    A.rv += (-A.rc * 130 - A.rv * 18) * dt;
    A.rc += A.rv * dt;
    if (A.rc < 0) { A.rc = 0; if (A.rv < 0) A.rv = 0; }

    var walking = spd2 > 0.45;
    // 0 = 走路，1 = 全速冲刺
    var runK = clamp01((spd2 - 5.1) / 3.1);
    // 步频随速度提升；瞄准时步伐放慢
    if (walking) A.walkT += dt * (4.3 + spd2 * 0.72 + runK * 2.2) * (1 - A.aim * 0.22) * (1 - 0.25 * crK);
    else A.walkT += dt * 0.9;

    var walkT = A.walkT;
    var moveK = Math.min(1, spd2 / 4.2);
    var stride = (0.40 + runK * 0.50) * moveK;      // 大腿摆幅
    var kneeAmp = (0.62 + runK * 0.98) * moveK;     // 屈膝幅度
    var aimK = A.aim, rlk = A.reload;

    // 换弹节拍：下枪 → 左手取弹匣 → 推入（顿一下）→ 拉栓 → 回位
    var reach = rlk * Math.sin(clamp01((rp - 0.12) / 0.66) * Math.PI);
    var jerk = rlk * Math.sin(clamp01((rp - 0.52) / 0.14) * Math.PI);
    var rack = rlk * Math.sin(clamp01((rp - 0.72) / 0.16) * Math.PI);
    var dip = rlk * Math.sin(clamp01(rp / 0.7) * Math.PI);

    // 两段式腿：摆动相屈膝抬脚，支撑相接近伸直
    var swingL = Math.max(0, Math.cos(walkT - 0.28));
    var swingR = Math.max(0, Math.cos(walkT + Math.PI - 0.28));
    var stance = aimK * 0.09;        // 瞄准时双膝微屈、重心下沉
    var standThighL = stride * Math.sin(walkT) + stance * 0.6;
    var standThighR = -stride * Math.sin(walkT) - stance * 0.6;
    var standShinL = -(0.05 + kneeAmp * swingL * swingL) - stance;
    var standShinR = -(0.05 + kneeAmp * swingR * swingR) - stance * 0.8;
    // 真蹲姿：髋前屈 1.04 + 膝深屈 2.08（小腿后收，脚回落到髋正下方），行走时保持深蹲角度并小步交替抬腿
    var cSw = Math.sin(walkT) * moveK;
    var cAltL = Math.max(0, Math.sin(walkT + 0.9)) * moveK;
    var cAltR = Math.max(0, Math.sin(walkT + Math.PI + 0.9)) * moveK;
    var crouchThighL = 1.04 + 0.18 * cSw + 0.12 * cAltL;
    var crouchThighR = 1.04 - 0.18 * cSw + 0.12 * cAltR;
    var crouchShinL = -2.08 + 0.14 * cSw - 0.22 * cAltL;
    var crouchShinR = -2.08 - 0.14 * cSw - 0.22 * cAltR;
    b.thighL.rotation.x = standThighL * (1 - crK) + crouchThighL * crK;
    b.thighR.rotation.x = standThighR * (1 - crK) + crouchThighR * crK;
    b.shinL.rotation.x = standShinL * (1 - crK) + crouchShinL * crK;
    b.shinR.rotation.x = standShinR * (1 - crK) + crouchShinR * crK;
    // 脚踝反向补偿，脚掌保持贴地
    b.footL.rotation.x = crK * 1.04;
    b.footR.rotation.x = crK * 1.04;

    // 重心起伏：双脚交叉时最高，双支撑时最低；静止时用呼吸微动代替
    var bobY = walking ? (0.012 + runK * 0.028 * (1 - crK)) * Math.cos(2 * walkT) * (1 - 0.7 * crK) : 0;
    var breathe = Math.sin(performance.now() * 0.0019) * (walking ? 0.0015 : 0.005);
    b.chest.position.y = REST.chestY + bobY + breathe - aimK * 0.022;
    // 骨盆真正下沉（蹲下 0.44m），配合屈髋屈膝让脚仍踩在地面
    b.pelvis.position.y = REST.pelvisY - 0.44 * crK;
    // 躯干：跑步前倾、瞄准微前压、下蹲前倾，并随俯仰视角调整，射击时后仰
    b.chest.rotation.x = (-0.04 - runK * 0.14 - aimK * 0.05) + ctx.pitch * 0.16 + A.rc * 0.55 - crK * 0.20;
    // 肩部与髋部反向扭转，让走路不再是"整体一块"
    b.chest.rotation.y = -Math.sin(walkT) * (0.04 + runK * 0.08) * moveK * (1 - aimK * 0.7);
    b.chest.rotation.z = Math.sin(walkT) * 0.025 * moveK * (1 - aimK * 0.6);

    // 枪械：常态低姿持枪（枪口微下压），瞄准上肩贴腮，跑动压低，换弹下沉，射击后坐上跳
    var gun = b.weaponSocket;
    var gTx = 0.06 - aimK * 0.03;
    var gTy = 0.25 + aimK * 0.08 - runK * 0.03 - dip * 0.08 - crK * 0.015;
    var gTz = -0.24 + aimK * 0.06 + runK * 0.02;
    var gRx = ctx.pitch * (0.4 + aimK * 0.5)
      + (1 - aimK) * (0.10 + runK * 0.20)
      + dip * 0.55 + A.rc * 1.6;
    var gRy = -0.05 + aimK * 0.03 + runK * 0.05;
    var gRz = runK * 0.05 + dip * 0.55 - aimK * 0.03;
    var gk = Math.min(1, dt * 14);
    gun.position.x += (gTx - gun.position.x) * gk;
    gun.position.y += (gTy - gun.position.y) * gk;
    gun.position.z += (gTz - gun.position.z) * gk;
    gun.rotation.x += (gRx - gun.rotation.x) * gk;
    gun.rotation.y += (gRy - gun.rotation.y) * gk;
    gun.rotation.z += (gRz - gun.rotation.z) * gk;

    // 双手贴枪：两骨 IK，双手始终握在握把与弹匣井上
    gun.updateMatrix();
    IK_TARGET_R.set(0, -0.10, 0.06).applyMatrix4(gun.matrix);          // 右手：握把
    IK_TARGET_L.set(0, -0.005, -0.20).applyMatrix4(gun.matrix);        // 左手：护木后段
    if (rlk > 0.001) {
      // 换弹：左手脱离护木下探到弹匣，推入时顿挫，最后拉栓回位
      IK_TARGET_L.y += -0.26 * reach + 0.12 * rack + 0.03 * jerk;
      IK_TARGET_L.z += 0.12 * reach - 0.09 * rack;
      IK_TARGET_L.x += 0.04 * reach;
    }
    solveArmIK(rig, 1, IK_TARGET_R, 1, -0.35, 0.5, 0.03);
    solveArmIK(rig, -1, IK_TARGET_L, -0.8, -1, 0.1, 0.09);

    // 原地转身时交替抬脚，像真的在挪动重心
    if (!walking && ctx.turning) {
      A.pivot += dt * 9.5;
      var pv = Math.abs(Math.sin(A.pivot));
      var sgn = Math.sin(A.pivot) > 0 ? 1 : -1;
      b.thighL.rotation.x += pv * 0.22 * (sgn > 0 ? 1 : 0);
      b.thighR.rotation.x += pv * 0.22 * (sgn > 0 ? 0 : 1);
      b.shinL.rotation.x -= pv * 0.42 * (sgn > 0 ? 1 : 0);
      b.shinR.rotation.x -= pv * 0.42 * (sgn > 0 ? 0 : 1);
      b.chest.position.y += pv * 0.012;
    } else if (!walking) {
      A.pivot = 0;
    }
  }

  /* ---------------- 首页待机：低姿据枪 + 呼吸起伏 + 重心微移 ---------------- */
  function poseIdle(rig, t) {
    var b = rig && rig.bones;
    if (!b) return;
    var br = Math.sin(t * 1.55);           // 呼吸
    var sw = Math.sin(t * 0.62);           // 重心慢摆
    var sway = Math.sin(t * 0.47 + 1.1);   // 视线微动

    // 双脚前后微开、膝盖微屈，站姿不再像立正
    b.thighL.rotation.x = 0.06 - sw * 0.012;
    b.thighR.rotation.x = -0.05 + sw * 0.012;
    b.shinL.rotation.x = -0.09;
    b.shinR.rotation.x = -0.07;

    // 躯干：呼吸起伏 + 极轻微前倾与侧摆
    b.chest.position.y = REST.chestY + br * 0.005;
    b.chest.rotation.x = -0.035 + br * 0.008;
    b.chest.rotation.y = sw * 0.03;
    b.chest.rotation.z = sw * 0.014;
    // 头部：缓慢扫视
    b.head.rotation.y = sway * 0.16;
    b.head.rotation.x = 0.02 + br * 0.01;

    // 枪：与游戏内站立持枪同一套参数（低姿，枪口微下压），叠加呼吸浮动
    var gun = b.weaponSocket;
    gun.position.set(0.06, 0.25 + br * 0.004, -0.24);
    gun.rotation.set(0.10 + br * 0.012 + sw * 0.01, -0.05, sw * 0.012);
    gun.updateMatrix();

    // 右手握把、左手护木
    IK_TARGET_R.set(0, -0.10, 0.06).applyMatrix4(gun.matrix);
    IK_TARGET_L.set(0, -0.005, -0.20).applyMatrix4(gun.matrix);
    solveArmIK(rig, 1, IK_TARGET_R, 1, -0.35, 0.5, 0.03);
    solveArmIK(rig, -1, IK_TARGET_L, -0.8, -1, 0.1, 0.09);
  }

  /* ---------------- 撤离过场：被队友架着跑 ---------------- */
  function poseCarryRun(rig, swing) {
    var b = rig && rig.bones;
    if (!b) return;
    b.thighL.rotation.x = swing * 0.62;
    b.thighR.rotation.x = -swing * 0.62;
    b.upperArmL.rotation.set(-0.15, 0, -1.5);
    b.upperArmR.rotation.set(-0.2, 0, 0);
  }

  window.PlayerRig = {
    REST: REST,
    createSkeleton: createSkeleton,
    resetPose: resetPose,
    solveArmIK: solveArmIK,
    kickRecoil: kickRecoil,
    applyLocomotion: applyLocomotion,
    poseIdle: poseIdle,
    poseCarryRun: poseCarryRun
  };
})();
