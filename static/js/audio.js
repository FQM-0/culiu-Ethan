/* ============================================================
   深渊协议 · ABYSS PROTOCOL  —  音频
   ============================================================ */
window.AbAudio = (function () {
  'use strict';
  var ctx = null, master = null, ambGain = null, ambFilter = null;

  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    var AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain();
    master.gain.value = 0.8;
    master.connect(ctx.destination);

    // 设施环境：低频嗡鸣 + 通风
    var o = ctx.createOscillator();
    o.type = 'sine'; o.frequency.value = 42;
    var og = ctx.createGain(); og.gain.value = 0.07;
    o.connect(og); og.connect(master); o.start();

    var o2 = ctx.createOscillator();
    o2.type = 'sawtooth'; o2.frequency.value = 87;
    ambFilter = ctx.createBiquadFilter();
    ambFilter.type = 'lowpass'; ambFilter.frequency.value = 240;
    ambGain = ctx.createGain(); ambGain.gain.value = 0.025;
    o2.connect(ambFilter); ambFilter.connect(ambGain); ambGain.connect(master); o2.start();

    // 通风噪声
    var len = ctx.sampleRate * 3;
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    var last = 0;
    for (var i = 0; i < len; i++) {
      var w = Math.random() * 2 - 1;
      last = last * 0.97 + w * 0.03;
      d[i] = last * 2.4;
    }
    var src = ctx.createBufferSource();
    src.buffer = buf; src.loop = true;
    var f = ctx.createBiquadFilter();
    f.type = 'bandpass'; f.frequency.value = 380; f.Q.value = 0.5;
    var g = ctx.createGain(); g.gain.value = 0.05;
    src.connect(f); f.connect(g); g.connect(master); src.start();
  }

  function noiseBurst(vol, dur, freq, q, delay, type) {
    if (!ctx) return;
    var t = ctx.currentTime + (delay || 0);
    var len = Math.floor(ctx.sampleRate * dur);
    var buf = ctx.createBuffer(1, len, ctx.sampleRate);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) {
      var k = i / len;
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - k, 2.4);
    }
    var s = ctx.createBufferSource(); s.buffer = buf;
    var f = ctx.createBiquadFilter();
    f.type = type || 'lowpass';
    f.frequency.value = freq || 1200;
    f.Q.value = q || 0.8;
    var g = ctx.createGain(); g.gain.value = vol || 0.4;
    s.connect(f); f.connect(g); g.connect(master);
    s.start(t);
  }

  function blip(freq, dur, type, vol, slideTo, delay) {
    if (!ctx) return;
    var t = ctx.currentTime + (delay || 0);
    var o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(Math.max(20, slideTo), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(vol || 0.18, t + 0.006);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g); g.connect(master);
    o.start(t); o.stop(t + dur + 0.05);
  }

  // 各枪械开火音；mul 为噪音系数（消音器 < 1）
  function shot(id, mul) {
    var m = (typeof mul === 'number' && mul > 0) ? mul : 1;
    if (id === 'shotgun') {
      noiseBurst(0.5 * m, 0.28, 1800, 0.6);
      noiseBurst(0.3 * m, 0.55, 300, 0.5, 0.01);
      blip(70, 0.3, 'sine', 0.24 * m, 32);
    } else if (id === 'sniper') {
      noiseBurst(0.55 * m, 0.2, 2200, 0.8);
      noiseBurst(0.34 * m, 0.55, 330, 0.6, 0.01);
      blip(92, 0.26, 'sine', 0.22 * m, 36);
    } else if (id === 'rail') {
      noiseBurst(0.42 * m, 0.3, 3200, 1.1);
      noiseBurst(0.22 * m, 0.5, 620, 0.7, 0.01);
      blip(126, 0.34, 'sawtooth', 0.14 * m, 40);
    } else if (id === 'vk7') {
      noiseBurst(0.26 * m, 0.09, 3200, 1.0);
      noiseBurst(0.14 * m, 0.2, 520, 0.7, 0.01);
      blip(150, 0.09, 'square', 0.07 * m, 62);
    } else if (id === 'dm40') {
      noiseBurst(0.36 * m, 0.16, 2400, 0.9);
      noiseBurst(0.24 * m, 0.34, 420, 0.7, 0.01);
      blip(112, 0.16, 'square', 0.1 * m, 46);
    } else if (id === 'pk3') {
      noiseBurst(0.4 * m, 0.14, 2200, 0.9);
      noiseBurst(0.26 * m, 0.3, 360, 0.7, 0.01);
      blip(96, 0.16, 'square', 0.1 * m, 40);
    } else if (id === 'sr9') {
      // 消音冲锋枪：气流声为主，机械声明显
      noiseBurst(0.14 * m, 0.07, 3400, 1.3);
      noiseBurst(0.08 * m, 0.16, 700, 0.9, 0.008);
      blip(240, 0.06, 'square', 0.05 * m, 120);
    } else if (id === 'm14') {
      // 战斗步枪：脆亮枪响 + 低频冲击
      noiseBurst(0.46 * m, 0.2, 2600, 0.85);
      noiseBurst(0.3 * m, 0.42, 380, 0.65, 0.01);
      blip(104, 0.2, 'square', 0.12 * m, 42);
    } else if (id === 'd50') {
      // 大口径手枪：低沉短促的重击
      noiseBurst(0.5 * m, 0.24, 1500, 0.7);
      noiseBurst(0.34 * m, 0.4, 260, 0.6, 0.01);
      blip(72, 0.24, 'sine', 0.2 * m, 34);
    } else if (id === 'ak74') {
      // 突击步枪：中频爆响 + 机件回声
      noiseBurst(0.4 * m, 0.16, 2300, 0.85);
      noiseBurst(0.26 * m, 0.34, 420, 0.7, 0.01);
      blip(132, 0.15, 'square', 0.12 * m, 56);
    } else if (id === 'ump45') {
      // .45 冲锋枪：低沉短促
      noiseBurst(0.3 * m, 0.14, 1400, 0.8);
      noiseBurst(0.2 * m, 0.26, 320, 0.7, 0.008);
      blip(104, 0.13, 'square', 0.1 * m, 48);
    } else if (id === 'ks7') {
      // 泵动霰弹：宽频轰鸣
      noiseBurst(0.52 * m, 0.26, 1800, 0.7);
      noiseBurst(0.34 * m, 0.46, 300, 0.6, 0.01);
      blip(84, 0.2, 'square', 0.14 * m, 40);
    } else if (id === 'qs9') {
      // 微声手枪：极轻的气流声
      noiseBurst(0.11 * m, 0.06, 3200, 1.2);
      noiseBurst(0.06 * m, 0.14, 640, 0.9, 0.006);
      blip(210, 0.05, 'square', 0.04 * m, 140);
    } else if (id === 'm416') {
      // 模块化步枪：干脆中频爆响
      noiseBurst(0.36 * m, 0.14, 2600, 0.9);
      noiseBurst(0.22 * m, 0.3, 480, 0.7, 0.01);
      blip(146, 0.13, 'square', 0.11 * m, 62);
    } else if (id === 'scar') {
      // 重弹战斗步枪：低沉有力
      noiseBurst(0.44 * m, 0.18, 2000, 0.82);
      noiseBurst(0.3 * m, 0.36, 320, 0.68, 0.01);
      blip(104, 0.16, 'square', 0.14 * m, 44);
    } else if (id === 'g36') {
      // 轻量突击步枪：清脆高频
      noiseBurst(0.33 * m, 0.12, 2900, 0.95);
      noiseBurst(0.2 * m, 0.26, 520, 0.72, 0.01);
      blip(158, 0.12, 'square', 0.1 * m, 66);
    } else if (id === 'ak47') {
      // 传奇 AK-47：厚重低频爆响 + 金属余震
      noiseBurst(0.5 * m, 0.18, 1900, 0.8);
      noiseBurst(0.34 * m, 0.4, 260, 0.62, 0.01);
      blip(86, 0.18, 'square', 0.16 * m, 36);
    } else if (id === 'ak12') {
      // 现代突击步枪：厚重中低频
      noiseBurst(0.38 * m, 0.15, 2300, 0.88);
      noiseBurst(0.25 * m, 0.32, 400, 0.72, 0.01);
      blip(122, 0.14, 'square', 0.12 * m, 52);
    } else if (id === 'bullpup') {
      // 无托步枪：紧实中频爆响
      noiseBurst(0.36 * m, 0.14, 2500, 0.9);
      noiseBurst(0.22 * m, 0.3, 460, 0.7, 0.01);
      blip(138, 0.13, 'square', 0.11 * m, 60);
    } else if (id === 'vector') {
      // 高速冲锋枪：短促高频连响
      noiseBurst(0.2 * m, 0.08, 3000, 1.0);
      noiseBurst(0.12 * m, 0.16, 600, 0.8, 0.008);
      blip(190, 0.08, 'square', 0.07 * m, 90);
    } else if (id === 'm249') {
      // 班用机枪：厚重连续轰鸣
      noiseBurst(0.42 * m, 0.16, 2000, 0.85);
      noiseBurst(0.28 * m, 0.34, 320, 0.7, 0.01);
      blip(92, 0.16, 'square', 0.12 * m, 38);
    } else if (id === 'aa12') {
      // 自动霰弹：低沉宽频爆响
      noiseBurst(0.46 * m, 0.2, 1500, 0.75);
      noiseBurst(0.3 * m, 0.38, 260, 0.65, 0.01);
      blip(78, 0.18, 'square', 0.14 * m, 36);
    } else if (id === 'r357') {
      // 左轮：脆亮重击 + 低频余震
      noiseBurst(0.48 * m, 0.2, 2200, 0.75);
      noiseBurst(0.34 * m, 0.42, 240, 0.6, 0.01);
      blip(80, 0.2, 'sine', 0.18 * m, 36);
    } else {
      noiseBurst(0.34 * m, 0.13, 2600, 0.9);
      noiseBurst(0.2 * m, 0.3, 420, 0.7, 0.01);
      blip(120, 0.14, 'square', 0.1 * m, 48);
    }
  }

  return {
    init: init,
    shot: shot,
    rifle: function () { shot('rifle', 1); },
    shotgun: function () { shot('shotgun', 1); },
    dry: function () { blip(1400, 0.05, 'square', 0.05, 900); },
    reload: function () {
      blip(700, 0.05, 'square', 0.05, 400);
      blip(420, 0.06, 'square', 0.05, 260, 0.22);
      blip(900, 0.05, 'square', 0.06, 600, 0.55);
      noiseBurst(0.08, 0.06, 2200, 1.2, 0.55);
    },
    step: function (run) {
      noiseBurst(run ? 0.075 : 0.05, 0.09, run ? 620 : 460, 0.9);
    },
    hit: function () { blip(1500, 0.04, 'square', 0.05, 1100); },
    headshot: function () {
      blip(2200, 0.07, 'square', 0.09, 900);
      blip(700, 0.12, 'sine', 0.07, 300, 0.02);
    },
    hurt: function () {
      noiseBurst(0.3, 0.25, 380, 0.7);
      blip(110, 0.35, 'sawtooth', 0.12, 55);
    },
    enemyShot: function () { noiseBurst(0.18, 0.12, 900, 1.2); blip(220, 0.1, 'square', 0.05, 120); },
    enemyDie: function () {
      noiseBurst(0.2, 0.32, 700, 0.9);
      blip(150, 0.3, 'sawtooth', 0.1, 44);
    },
    alert: function () { blip(320, 0.18, 'square', 0.07, 620); blip(640, 0.12, 'square', 0.05, 320, 0.16); },
    power: function () {
      blip(60, 1.2, 'sawtooth', 0.14, 180);
      noiseBurst(0.2, 0.8, 900, 0.6);
      [330, 440, 550].forEach(function (f, i) { blip(f, 0.4, 'sine', 0.06, null, 0.3 + i * 0.12); });
    },
    door: function () { noiseBurst(0.22, 0.6, 240, 0.6); blip(90, 0.5, 'sawtooth', 0.08, 60); },
    pickup: function () { blip(880, 0.07, 'sine', 0.08, 1320); blip(1320, 0.08, 'sine', 0.06, 1760, 0.06); },
    win: function () { [392, 523, 659, 784].forEach(function (f, i) { blip(f, 1.0, 'sine', 0.09, null, i * 0.16); }); },
    lose: function () {
      [262, 220, 174, 130].forEach(function (f, i) { blip(f, 1.1, 'triangle', 0.1, null, i * 0.2); });
      noiseBurst(0.3, 1.0, 300, 0.6);
    }
  };
})();
