/* ============================================================
   破晓 · DAWNBREAK  —  噪声与随机
   ============================================================ */
window.DawnNoise = (function () {
  'use strict';

  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // 平滑一维噪声，返回 [-1, 1]
  function noise1(x) {
    var i = Math.floor(x);
    var f = x - i;
    var u = f * f * (3 - 2 * f);
    return (hash(i) * (1 - u) + hash(i + 1) * u) * 2 - 1;
  }

  // 分形噪声
  function fbm(x, oct) {
    oct = oct || 4;
    var sum = 0, amp = 1, norm = 0, f = 1;
    for (var i = 0; i < oct; i++) {
      sum += noise1(x * f + i * 13.7) * amp;
      norm += amp;
      amp *= 0.5;
      f *= 2.03;
    }
    return sum / norm;
  }

  // 可复现随机数（mulberry32）
  function rng(seed) {
    var s = seed >>> 0;
    return function () {
      s = (s + 0x6D2B79F5) >>> 0;
      var t = s;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  return { hash: hash, noise1: noise1, fbm: fbm, rng: rng };
})();
