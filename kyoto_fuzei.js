/* 京都の町並み「風情」の部品(2026-12-23 ノブさん「細かい部分まで作り込んで、かっこよく風情のある街並みに」)
   kyoto.js が町家の形を作るときに、ここの道具を使う。
   ・葉は「葉の絵の札」(1枚の絵に 16 種類)を重ねて作る: 松・もみじ・竹・南天・椿・柳・草・梅
   ・黒塀の料亭(数寄屋門・見越しの松・庭)、石の縁の流れと柳、袖看板、置き行灯、提灯、野点傘、ちまき、盛り塩、花入れ、竹垣、お地蔵さん
   ・夜: 灯りの近さ(aHi)を形の点ごとに持たせて、石だたみや柱が 灯りの色に ほんのり染まる(本物のライトを増やさないので軽い) */
(function () {
  'use strict';
  var FZ = window.OBRA_kyotoFuzei = {};
  var TAU = Math.PI * 2, YORU = { value: 0 }, TIME = { value: 0 };
  FZ.YORU = YORU;

  // ---------- 夜の灯りに染まる材料 ----------
  // k = 灯りの強さ、base = どの点にも足す明るさ(家の中用)
  // 2026-12-23 イルミネーションの照り返し(wa_akari.js が使う): 上から見た「灯りの色の地図」を1枚持ち、石だたみ・壁・木が その色に ほんのり染まる。
  //   uWaOn = 0 なら 何も足さない(飾りを外したとき・昼)。地図の透明度 = 地面の高さ
  var WA = FZ.WA = { on: { value: 0 }, map: { value: null }, box: { value: null }, z: { value: null }, tou: { value: null }, touC: { value: null } };
  function waInit() {
    if (WA.map.value) return; var T = window.THREE, t = new T.DataTexture(new Uint8Array(4), 1, 1); t.needsUpdate = true; t.userData.moyou = false; WA.kara = t;
    WA.map.value = t; WA.box.value = new T.Vector4(0, 0, 1, 1); WA.z.value = new T.Vector2(0, 1); WA.tou.value = new T.Vector4(0, 0, 1, 0); WA.touC.value = new T.Vector3(0, 0, 0);
  }
  FZ.hika = function (m, k, base, waK) {      // waK = 照り返しの受けやすさ(芝生は ひかえめ)
    var before = m.onBeforeCompile; waInit();
    m.onBeforeCompile = function (s, r) {
      if (before) before(s, r);
      s.uniforms.uYoru = YORU; s.uniforms.uHk = { value: k }; s.uniforms.uHb = { value: base || 0 };
      s.uniforms.uWaOn = WA.on; s.uniforms.uWaK = { value: waK === undefined ? 1 : waK }; s.uniforms.uWaMap = WA.map; s.uniforms.uWaBox = WA.box; s.uniforms.uWaZ = WA.z; s.uniforms.uWaTou = WA.tou; s.uniforms.uWaTouC = WA.touC;
      s.vertexShader = 'attribute float aHi; varying float vHi; varying vec3 vWaP;\n' + s.vertexShader.replace('#include <begin_vertex>', ['#include <begin_vertex>', ' vHi = aHi; vec4 waP = vec4(transformed, 1.0);', '#ifdef USE_INSTANCING', ' waP = instanceMatrix * waP;', '#endif', ' vWaP = (modelMatrix * waP).xyz;'].join('\n'));
      s.fragmentShader = ['varying float vHi; varying vec3 vWaP; uniform float uYoru; uniform float uHk; uniform float uHb;',
        'uniform float uWaOn; uniform float uWaK; uniform sampler2D uWaMap; uniform vec4 uWaBox; uniform vec2 uWaZ; uniform vec4 uWaTou; uniform vec3 uWaTouC;', ''].join('\n') +
        s.fragmentShader.replace('#include <emissivemap_fragment>', ['#include <emissivemap_fragment>',
          ' totalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.55, 0.24) * ((vHi + uHb) * uHk * uYoru);',
          ' if (uWaOn > 0.001) {',
          '  vec4 waL = textureLod(uWaMap, (vWaP.xz - uWaBox.xy) * uWaBox.zw, 0.0);',
          '  float waH = max(vWaP.y - uWaZ.x - waL.a * uWaZ.y - 0.3, 0.0);',
          '  totalEmissiveRadiance += diffuseColor.rgb * waL.rgb * waL.rgb * (2.6 * uWaK * uWaOn * exp(-waH * 0.42));',
          '  float waD = distance(vWaP.xz, uWaTou.xy); if (waD < uWaTou.z) { vec3 waN = normalize(cross(dFdx(vWaP), dFdy(vWaP))); totalEmissiveRadiance += diffuseColor.rgb * uWaTouC * (uWaOn * uWaTou.w * (0.42 + 0.58 * max(0.0, -waN.y)) * (1.0 - smoothstep(uWaTou.z * 0.8, uWaTou.z, waD))); }',
          ' }'].join('\n'));
    };
    var bk = before ? before.toString() : ''; m.customProgramCacheKey = function () { return 'kyoHi2' + bk; };
    return m;
  };

  // ---------- 葉の絵(4×4) ----------
  var CELL = { matsu: 0, momi: 1, momiK: 2, momiA: 3, take: 4, nanten: 5, tsubaki: 6, yanagi: 7, kusa: 8, koke: 9, matsuUe: 10, ume: 11, shida: 12, momiS: 13, tsutsuji: 14, hana: 15 };
  FZ.CELL = CELL;
  function leafArt(g, W) {
    var S = W / 4, sd = 7; function r() { sd = (sd * 16807) % 2147483647; return sd / 2147483647; }
    function cell(i, f) { g.save(); g.translate((i % 4) * S, Math.floor(i / 4) * S); g.beginPath(); g.rect(2, 2, S - 4, S - 4); g.clip(); f(S); g.restore(); }
    function rgb(a, k) { return 'rgb(' + Math.min(255, a[0] * k | 0) + ',' + Math.min(255, a[1] * k | 0) + ',' + Math.min(255, a[2] * k | 0) + ')'; }
    function momiji(x, y, z, a, c) {                                  // もみじの葉(7つに分かれた手)
      g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath();
      for (var i = 0; i < 7; i++) { var t = -Math.PI / 2 + (i - 3) * 0.62, L = z * [0.45, 0.72, 0.92, 1, 0.92, 0.72, 0.45][i]; if (!i) g.moveTo(Math.cos(t - 0.3) * z * 0.22, Math.sin(t - 0.3) * z * 0.22); g.lineTo(Math.cos(t - 0.13) * L * 0.55, Math.sin(t - 0.13) * L * 0.55); g.lineTo(Math.cos(t) * L, Math.sin(t) * L); g.lineTo(Math.cos(t + 0.13) * L * 0.55, Math.sin(t + 0.13) * L * 0.55); g.lineTo(Math.cos(t + 0.31) * z * 0.25, Math.sin(t + 0.31) * z * 0.25); }
      g.closePath(); g.fill(); g.strokeStyle = 'rgba(0,0,0,0.18)'; g.lineWidth = 1; g.beginPath(); g.moveTo(0, z * 0.35); g.lineTo(0, -z * 0.8); g.stroke(); g.restore();
    }
    function oval(x, y, L, w, a, c, hi) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = c; g.beginPath(); g.moveTo(-L, 0); g.quadraticCurveTo(0, -w * 1.6, L, 0); g.quadraticCurveTo(0, w * 1.6, -L, 0); g.fill(); if (hi) { g.strokeStyle = hi; g.lineWidth = 1.4; g.beginPath(); g.moveTo(-L * 0.8, 0); g.lineTo(L * 0.85, 0); g.stroke(); } g.restore(); }
    function blob(S2, k) { var a = r() * TAU, d = Math.sqrt(r()) * S2 * k; return [S2 / 2 + Math.cos(a) * d, S2 / 2 + Math.sin(a) * d]; }
    function pine(S2, n, up) {
      for (var i = 0; i < n; i++) {
        var q = blob(S2, 0.36), kk = 0.55 + r() * 0.75;
        for (var j = 0; j < 26; j++) { var a = up ? -Math.PI / 2 + (r() - 0.5) * 2.7 : r() * TAU, L = S2 * (0.09 + r() * 0.07); g.strokeStyle = rgb([62, 82, 50], kk * (0.72 + r() * 0.45)); g.lineWidth = 1.7; g.beginPath(); g.moveTo(q[0], q[1]); g.lineTo(q[0] + Math.cos(a) * L, q[1] + Math.sin(a) * L); g.stroke(); }
        g.fillStyle = 'rgba(120,84,50,0.9)'; g.fillRect(q[0] - 1.5, q[1] - 1, 3, 5);
      }
    }
    function maples(pal, n) { return function (S2) { for (var i = 0; i < n; i++) { var q = blob(S2, 0.4); momiji(q[0], q[1], S2 * (0.075 + r() * 0.045), r() * TAU, rgb(pal[Math.floor(r() * pal.length)], 0.62 + (i / n) * 0.5)); } }; }
    cell(CELL.matsu, function (S2) { pine(S2, 30, true); });
    cell(CELL.matsuUe, function (S2) { pine(S2, 44, false); });
    cell(CELL.momi, maples([[206, 40, 26], [226, 62, 30], [184, 30, 30], [236, 96, 34]], 54));
    cell(CELL.momiK, maples([[242, 176, 40], [236, 138, 34], [246, 200, 66], [226, 104, 34]], 54));
    cell(CELL.momiA, maples([[88, 140, 56], [110, 156, 62], [70, 120, 52]], 54));
    cell(CELL.take, function (S2) {
      for (var i = 0; i < 26; i++) { var q = blob(S2, 0.36), a0 = Math.PI / 2 + (r() - 0.5) * 1.4, kk = 0.65 + i / 26 * 0.5; for (var j = -1; j <= 2; j++) { var a = a0 + j * 0.42, L = S2 * (0.07 + r() * 0.05); oval(q[0] + Math.cos(a) * L, q[1] + Math.sin(a) * L, L, L * 0.13, a, rgb([98, 122, 56], kk * (0.8 + r() * 0.3)), 'rgba(220,235,160,0.25)'); } }
    });
    cell(CELL.nanten, function (S2) {
      for (var i = 0; i < 46; i++) { var q = blob(S2, 0.38), a = r() * TAU, kk = 0.6 + i / 46 * 0.55; for (var j = 0; j < 5; j++) oval(q[0] + Math.cos(a) * j * 6 + Math.cos(a + 1.5) * (j % 2 ? 6 : -6), q[1] + Math.sin(a) * j * 6 + Math.sin(a + 1.5) * (j % 2 ? 6 : -6), 9, 3.4, a + (j % 2 ? 0.7 : -0.7), rgb(r() < 0.18 ? [170, 60, 40] : [70, 98, 50], kk)); }
      for (i = 0; i < 6; i++) { q = [S2 * (0.22 + r() * 0.56), S2 * (0.2 + r() * 0.4)]; for (j = 0; j < 18; j++) { g.fillStyle = rgb([214, 34, 24], 0.75 + r() * 0.5); g.beginPath(); g.arc(q[0] + (r() - 0.5) * 22, q[1] + r() * 38, 3.6, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,220,200,0.7)'; g.fillRect(q[0], q[1], 1, 1); } }
    });
    cell(CELL.tsubaki, function (S2) {
      for (var i = 0; i < 90; i++) { var q = blob(S2, 0.4); oval(q[0], q[1], S2 * 0.055, S2 * 0.024, r() * TAU, rgb([38, 84, 40], 0.55 + i / 90 * 0.75), 'rgba(170,205,150,0.35)'); }
      for (i = 0; i < 7; i++) { q = blob(S2, 0.32); g.fillStyle = '#8e1420'; g.beginPath(); g.arc(q[0], q[1], 13, 0, TAU); g.fill(); for (var j = 0; j < 5; j++) { g.fillStyle = j % 2 ? '#c8202c' : '#d83440'; g.beginPath(); g.arc(q[0] + Math.cos(j * 1.257) * 7, q[1] + Math.sin(j * 1.257) * 7, 7.5, 0, TAU); g.fill(); } g.fillStyle = '#f2cc50'; g.beginPath(); g.arc(q[0], q[1], 4.6, 0, TAU); g.fill(); }
    });
    cell(CELL.yanagi, function (S2) {
      for (var i = 0; i < 13; i++) { var x0 = S2 * (0.08 + i / 13 * 0.86), ph = r() * 6, end = S2 * (0.7 + r() * 0.3); g.strokeStyle = '#6a7a3a'; g.lineWidth = 1.2; g.beginPath(); for (var y = 0; y < end; y += 6) g.lineTo(x0 + Math.sin(y * 0.02 + ph) * 5, y); g.stroke(); for (y = 4; y < end; y += 6) { var s = (y / 6 | 0) % 2 ? 1 : -1; oval(x0 + Math.sin(y * 0.02 + ph) * 5 + s * 3.4, y + 4, 6.5, 1.5, Math.PI / 2 - s * 0.45, rgb([136, 164, 74], 0.65 + r() * 0.5)); } }
    });
    function grass(c, h0, n) { return function (S2) { for (var i = 0; i < n; i++) { var x = S2 * (0.2 + r() * 0.6), L = S2 * h0 * (0.5 + r() * 0.5), b = (x / S2 - 0.5) * 1.5 + (r() - 0.5) * 0.5; g.strokeStyle = rgb(c, 0.55 + r() * 0.7); g.lineWidth = 2 + r() * 1.6; g.beginPath(); g.moveTo(x, S2 - 3); g.quadraticCurveTo(x + b * L * 0.2, S2 - L * 0.7, x + b * L * 0.8, S2 - L); g.stroke(); } }; }
    cell(CELL.kusa, grass([92, 108, 54], 0.85, 60)); cell(CELL.koke, grass([82, 98, 46], 0.4, 130));
    cell(CELL.ume, function (S2) {
      g.strokeStyle = '#4a342a'; for (var i = 0; i < 9; i++) { g.lineWidth = 3; g.beginPath(); g.moveTo(S2 / 2 + (i - 4) * 5, S2); g.quadraticCurveTo(S2 / 2 + (i - 4) * 14, S2 * 0.5, S2 * (0.06 + i * 0.11), S2 * (0.06 + r() * 0.2)); g.stroke(); }
      for (i = 0; i < 80; i++) { var q = blob(S2, 0.44); if (q[1] > S2 * 0.8) continue; for (var j = 0; j < 5; j++) { g.fillStyle = j % 2 ? '#ecc4cc' : '#f6e2e4'; g.beginPath(); g.arc(q[0] + Math.cos(j * 1.257) * 4.4, q[1] + Math.sin(j * 1.257) * 4.4, 4, 0, TAU); g.fill(); } g.fillStyle = '#b8344e'; g.fillRect(q[0] - 1.5, q[1] - 1.5, 3, 3); }
    });
    cell(CELL.shida, function (S2) { for (var i = 0; i < 11; i++) { var a = -Math.PI / 2 + (i - 5) * 0.27, L = S2 * (0.5 + r() * 0.36), kk = 0.6 + r() * 0.5; for (var t = 0.08; t < 1; t += 0.05) { var x = S2 / 2 + Math.cos(a) * L * t, y = S2 - 4 + Math.sin(a) * L * t + t * t * S2 * 0.12; [-1, 1].forEach(function (s) { oval(x + Math.cos(a + s * 1.2) * 13 * (1 - t), y + Math.sin(a + s * 1.2) * 13 * (1 - t), 13 * (1 - t) + 2, 3, a + s * 1.2, rgb([72, 98, 50], kk)); }); } } });
cell(CELL.momiS, maples([[255, 250, 244], [240, 232, 224], [225, 215, 205]], 60));      // 色をあとから かける用の 白いもみじ
    cell(CELL.tsutsuji, function (S2) { for (var i = 0; i < 300; i++) { var q = blob(S2, 0.42); oval(q[0], q[1], S2 * 0.022, S2 * 0.012, r() * TAU, rgb([58, 96, 40], 0.5 + i / 300 * 0.85)); } });
    cell(CELL.hana, function (S2) { for (var i = 0; i < 130; i++) { var q = blob(S2, 0.4); oval(q[0], q[1], S2 * 0.03, S2 * 0.016, r() * TAU, rgb([66, 110, 50], 0.6 + i / 130 * 0.6)); } for (i = 0; i < 26; i++) { q = blob(S2, 0.36); g.fillStyle = ['#ffffff', '#f3c3d0', '#d85a78'][i % 3]; for (var j = 0; j < 6; j++) { g.beginPath(); g.arc(q[0] + Math.cos(j) * 5, q[1] + Math.sin(j) * 5, 3.6, 0, TAU); g.fill(); } g.fillStyle = '#f2c84a'; g.fillRect(q[0] - 2, q[1] - 2, 4, 4); } });
  }
  var leafT = null, leafM = null, leafMI = null;
  function leafTex(THREE, aniso) {
    if (leafT) return leafT;
    var c = document.createElement('canvas'); c.width = c.height = 1024; leafArt(c.getContext('2d'), 1024);
    // 葉のふちが 黒くにじまないように、すき間の色を まわりの葉の色で うめておく(すける度合いは そのまま)
    var x = c.getContext('2d'), d = x.getImageData(0, 0, 1024, 1024), p = d.data, i;
    for (i = 0; i < p.length; i += 4) if (p[i + 3] < 8) { var cel = (Math.floor((i / 4 % 1024) / 256) + Math.floor(Math.floor(i / 4 / 1024) / 256) * 4), q = [[56, 74, 46], [190, 48, 30], [226, 144, 40], [88, 136, 56], [104, 136, 56], [70, 104, 46], [36, 76, 38], [122, 148, 68], [84, 112, 48], [76, 104, 42], [56, 74, 46], [240, 190, 200], [68, 106, 46], [200, 190, 180], [52, 86, 38], [80, 110, 60]][cel]; p[i] = q[0]; p[i + 1] = q[1]; p[i + 2] = q[2]; p[i + 3] = 2; }
    x.putImageData(d, 0, 0);
    leafT = new THREE.CanvasTexture(c); leafT.colorSpace = THREE.SRGBColorSpace; leafT.anisotropy = aniso || 4; return leafT;
  }
  // 葉を 裏からの光でも 明るく見せる(紙のように すける)
  function sukeru(m) {
    m.onBeforeCompile = function (s) {
      s.uniforms.uYoru = YORU;
      s.fragmentShader = 'uniform float uYoru;\n' + s.fragmentShader.replace('#include <map_fragment>', '#include <map_fragment>\n { vec2 tx = vMapUv * 1024.0, ax = dFdx(tx), ay = dFdy(tx); diffuseColor.a *= 1.0 + min(max(0.0, 0.5 * log2(max(dot(ax, ax), dot(ay, ay)))), 3.2) * 0.2; }').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * mix(0.16, 0.035, uYoru);');
    };
    m.customProgramCacheKey = function () { return 'kyoHa'; };
    return m;
  }
  FZ.leafMat = function (THREE, inst) {
    if (inst) { if (!leafMI) leafMI = sukeru(new THREE.MeshLambertMaterial({ map: leafTex(THREE), alphaTest: 0.42, side: THREE.DoubleSide })); return leafMI; }
    if (!leafM) leafM = sukeru(new THREE.MeshLambertMaterial({ map: leafTex(THREE), alphaTest: 0.42, side: THREE.DoubleSide, vertexColors: true })); return leafM;
  };
  function uvOf(c) { var x = c % 4, y = Math.floor(c / 4), e = 0.004; return [x / 4 + e, 1 - (y + 1) / 4 + e, (x + 1) / 4 - e, 1 - y / 4 - e]; }
  // たくさん置く用: 3枚を組み合わせた 葉のかたまり(向きは 外と上へ)
  FZ.leafGeo = function (THREE, c) {
    var g = new THREE.BufferGeometry(), p = [], n = [], u = [], q = uvOf(c), S = [[0, 0.25, 0], [1.05, -0.35, 0], [2.1, 0.3, 0], [0.5, 1.35, 1]];
    S.forEach(function (s) {
      var cy = Math.cos(s[0]), sy = Math.sin(s[0]), ct = Math.cos(s[1]), st = Math.sin(s[1]);
      function P(a, b) { return [a * cy + b * st * sy, b * ct, -a * sy + b * st * cy]; }
      var A = P(-1, -1), B = P(1, -1), C = P(1, 1), D = P(-1, 1), U = [[q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]]];
      [[A, 0], [B, 1], [C, 2], [A, 0], [C, 2], [D, 3]].forEach(function (k) { var v = k[0], l = Math.hypot(v[0], v[1] + 1.1, v[2]); p.push(v[0], v[1], v[2]); n.push(v[0] / l, (v[1] + 1.1) / l, v[2] / l); u.push(U[k[1]][0], U[k[1]][1]); });
    });
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); return g;
  };

  // ================= 京都の町の中で使う道具(X = kyoto.js の道具箱) =================
  FZ.setup = function (X) {
    var THREE = X.THREE, V3 = THREE.Vector3, WHITE = [1, 1, 1], Z = {}, KD = X.KD;
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    // ---------- 葉の札を1枚 ----------
    function card(g, P, w, h, yaw, tilt, cell, N, col) {
      var q = uvOf(cell), cy = Math.cos(yaw), sy = Math.sin(yaw), ct = Math.cos(tilt), st = Math.sin(tilt);
      var R = new V3(cy * w / 2, 0, -sy * w / 2), U = new V3(st * sy * h / 2, ct * h / 2, st * cy * h / 2);
      var A = P.clone().sub(R).sub(U), B = P.clone().add(R).sub(U), C = P.clone().add(R).add(U), D = P.clone().sub(R).add(U);
      g.quadS(A, B, C, D, N, N, N, N, [q[0], q[1]], [q[2], q[1]], [q[2], q[3]], [q[0], q[3]], col || WHITE);
    }
    // 葉のかたまり: 中心・横の半径・縦の半径・枚数・1枚の大きさ
    function cluster(g, C, rx, ry, n, size, cell, rr, flat, col) {
      for (var i = 0; i < n; i++) {
        var a = rr() * TAU, b = Math.sqrt(rr()), y = (rr() * 2 - 1) * Math.sqrt(1 - b * b * 0.8), d = new V3(Math.cos(a) * b, y, Math.sin(a) * b), t = 0.72 + 0.28 * (y * 0.5 + 0.5) + (rr() - 0.5) * 0.12, s = size * (0.8 + rr() * 0.4);
        var N = new V3(d.x * 0.7, 0.75 + d.y * 0.4, d.z * 0.7).normalize(), c = col || WHITE;
        card(g, new V3(C.x + d.x * rx, C.y + d.y * ry, C.z + d.z * rx), s, s, rr() * TAU, (rr() - 0.5) * (flat ? 1.2 : 1.6), cell, N, [c[0] * t, c[1] * t, c[2] * t]);
      }
      if (flat) for (i = 0; i < Math.ceil(n / 3); i++) { a = rr() * TAU; b = Math.sqrt(rr()) * 0.7; card(g, new V3(C.x + Math.cos(a) * b * rx, C.y + ry * 0.25, C.z + Math.sin(a) * b * rx), size * 1.25, size * 1.25, rr() * TAU, 1.35 + rr() * 0.3, flat, new V3(0, 1, 0), col || WHITE); }
    }
    // 根もとに生える草(絵の下が地面)
    function kusa(g, P, w, h, n, cell, rr) { for (var i = 0; i < n; i++) card(g, new V3(P.x + (rr() - 0.5) * w * 0.4, P.y + h / 2 - 0.02, P.z + (rr() - 0.5) * w * 0.4), w, h, rr() * TAU, (rr() - 0.5) * 0.3, cell, new V3(0, 1, 0), [0.85 + rr() * 0.15, 0.85 + rr() * 0.15, 0.85]); }
    // 太さの変わる幹
    function miki(g, pts, rads, col, seg) {
      seg = seg || 6; var rings = [];
      pts.forEach(function (p, i) {
        var d = new V3().subVectors(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]).normalize(), a = Math.abs(d.y) < 0.9 ? new V3(0, 1, 0) : new V3(1, 0, 0), u = new V3().crossVectors(d, a).normalize(), v = new V3().crossVectors(d, u).normalize(), ring = [];
        for (var k = 0; k <= seg; k++) { var th = k / seg * TAU, N = u.clone().multiplyScalar(Math.cos(th)).addScaledVector(v, Math.sin(th)); ring.push([p.clone().addScaledVector(N, rads[i]), N]); }
        rings.push(ring);
      });
      for (var i = 0; i < rings.length - 1; i++) for (var k = 0; k < seg; k++) { var A = rings[i][k], B = rings[i][k + 1], C = rings[i + 1][k + 1], D = rings[i + 1][k]; g.quadS(B[0], A[0], D[0], C[0], B[1], A[1], D[1], C[1], [(k + 1) / seg, i * 0.6], [k / seg, i * 0.6], [k / seg, i * 0.6 + 0.6], [(k + 1) / seg, i * 0.6 + 0.6], col); }
    }
    function bend(P, dx, dy, dz) { return new V3(P.x + dx, P.y + dy, P.z + dz); }
    // 松(見越しの松): 根もと P、高さ h、のびる向き (dx,dz)
    function matsu(B, P, h, dx, dz, rr) {
      var S = 0.55, p1 = bend(P, dx * S * 0.5 - dz * 0.25, h * 0.3, dz * S * 0.5 + dx * 0.25), p2 = bend(P, dx * S * 0.6 + dz * 0.3, h * 0.58, dz * S * 0.6 - dx * 0.3), p3 = bend(P, dx * S * 1.7, h * 0.82, dz * S * 1.7), p4 = bend(P, dx * S * 1.9, h, dz * S * 1.9), bark = [0.5, 0.4, 0.34];
      miki(B.g.wood, [bend(P, 0, -0.3, 0), p1, p2, p3, p4], [0.17, 0.14, 0.11, 0.08, 0.05], bark, 7);
      var arms = [[p2, 1.15, -0.6], [p2, 1.0, 1.9], [p3, 1.1, 0.4], [p3, 0.95, 2.9], [p4, 0.35, 0]], a0 = Math.atan2(dz, dx);
      arms.forEach(function (q, i) {
        var a = a0 + q[2] + (rr() - 0.5) * 0.5, L = q[1] * (0.85 + rr() * 0.3), e = bend(q[0], Math.cos(a) * L, 0.12 + rr() * 0.14, Math.sin(a) * L);
        if (i < 4) miki(B.g.wood, [q[0], bend(q[0], Math.cos(a) * L * 0.5, -0.04, Math.sin(a) * L * 0.5), e], [0.06, 0.045, 0.03], bark, 5);
        cluster(B.g.ha, bend(e, 0, 0.14, 0), 0.62 + rr() * 0.2, 0.16, 13, 0.62, CELL.matsu, rr, CELL.matsuUe);
      });
    }
    function take(B, P, h, n, rr) {
      for (var i = 0; i < n; i++) {
        var a = rr() * TAU, d = 0.12 + rr() * 0.32, x = Math.cos(a) * d, z = Math.sin(a) * d, H = h * (0.75 + rr() * 0.3), c = [[0.17, 0.24, 0.09], [0.25, 0.28, 0.12], [0.13, 0.2, 0.09]][i % 3];
        miki(B.g.plain, [bend(P, x, -0.1, z), bend(P, x * 1.3, H * 0.55, z * 1.3), bend(P, x * 2.6, H, z * 2.6)], [0.034, 0.03, 0.014], c, 5);
        for (var k = 0; k < 4; k++) cluster(B.g.ha, bend(P, x * (1.4 + k * 0.35), H * (0.52 + k * 0.15), z * (1.4 + k * 0.35)), 0.34, 0.24, 4, 0.6, CELL.take, rr);
      }
    }
    function momiji(B, P, h, rr, cell) {
      var a = rr() * TAU, t = bend(P, Math.cos(a) * 0.3, h * 0.5, Math.sin(a) * 0.3), e = bend(P, Math.cos(a) * 0.15, h * 0.85, Math.sin(a) * 0.15), bark = [0.42, 0.36, 0.32];
      miki(B.g.wood, [bend(P, 0, -0.2, 0), t, e], [0.09, 0.065, 0.03], bark, 6);
      for (var k = 0; k < 5; k++) { var b = a + k * 1.9, L = 0.5 + rr() * 0.5, q = bend(t, Math.cos(b) * L, h * (0.12 + k * 0.09), Math.sin(b) * L); miki(B.g.wood, [t, q], [0.045, 0.015], bark, 4); cluster(B.g.ha, q, 0.55, 0.2, 9, 0.62, cell === undefined ? CELL.momi : cell, rr); }
    }
    Z.matsu = matsu; Z.take = take; Z.momiji = momiji; Z.cluster = cluster; Z.kusa = kusa;

    // ---------- 鉢植え ----------
    var HACHI = [[0.3, 0.17, 0.1], [0.12, 0.17, 0.3], [0.34, 0.32, 0.29], [0.2, 0.12, 0.08], [0.1, 0.16, 0.13]];
    Z.hachi = function (F, B, u, v, z, rr) {
      var kind = Math.floor(rr() * 7); if (kind === 1 && rr() < 0.55) kind = 0; var big = kind < 2, w = big ? 0.34 : 0.27, ph = big ? 0.34 : 0.22 + rr() * 0.08, c = HACHI[Math.floor(rr() * 5)], P = F.P(u, v, z + ph);
      B.i.jar.add(F, u, v, z + ph / 2, w, w, ph, c); B.i.cyl.add(F, u, v, z + ph - 0.015, w * 1.12, w * 1.12, 0.04, c); B.i.cyl.add(F, u, v, z + ph - 0.004, w * 0.92, w * 0.92, 0.03, [0.09, 0.07, 0.04]);
      if (kind === 0) { miki(B.g.wood, [P.clone(), bend(P, 0.06, 0.25, 0.03), bend(P, -0.02, 0.45, -0.03)], [0.035, 0.03, 0.02], [0.5, 0.4, 0.34], 5); [[0.14, 0.32], [-0.13, 0.44], [0.03, 0.6]].forEach(function (q) { cluster(B.g.ha, bend(P, q[0], q[1], q[0] * 0.5), 0.15, 0.05, 5, 0.24, CELL.matsu, rr, CELL.matsuUe); }); }
      else if (kind === 1) { for (var k = 0; k < 3; k++) card(B.g.ha, bend(P, 0, 0.36, 0), 0.8, 0.8, k * 1.05 + rr(), 0, CELL.ume, new V3(0, 1, 0)); }
      else if (kind === 2) cluster(B.g.ha, bend(P, 0, 0.27, 0), 0.13, 0.18, 7, 0.36, CELL.nanten, rr);
      else if (kind === 3) cluster(B.g.ha, bend(P, 0, 0.22, 0), 0.13, 0.14, 7, 0.34, CELL.tsubaki, rr);
      else if (kind === 4) kusa(B.g.ha, bend(P, 0, 0, 0), 0.46, 0.4, 4, CELL.shida, rr);
      else if (kind === 5) cluster(B.g.ha, bend(P, 0, 0.17, 0), 0.13, 0.1, 6, 0.3, CELL.hana, rr);
      else cluster(B.g.ha, bend(P, 0, 0.26, 0), 0.12, 0.16, 6, 0.34, CELL.momi, rr);
    };

    // ---------- 提灯(白 = 坂の名前・紅 = だんごの輪) ----------
    Z.chouchin = function (F, B, u, v, z, s, red) {
      (red ? B.i.chouR : B.i.chou).add(F, u, v, z, 0.62 * s, 0.62 * s, 0.62 * s, null);
      B.i.cyl.add(F, u, v, z + 0.4 * s, 0.34 * s, 0.34 * s, 0.05 * s, [0.03, 0.025, 0.02]); B.i.cyl.add(F, u, v, z - 0.4 * s, 0.32 * s, 0.32 * s, 0.05 * s, [0.03, 0.025, 0.02]);
      B.i.plain.add(F, u, v, z + 0.5 * s, 0.012, 0.012, 0.2 * s, [0.05, 0.04, 0.03]);
    };
    // ---------- 袖看板(ひさしから下がる、道に向かって横向きの板) ----------
    function atlasV(g, F, u, v0, v1, z0, z1, idx, nu, cols) {
      var a = (idx % cols) / cols, b = a + 1 / cols; if (nu < 0) { var t = v0; v0 = v1; v1 = t; }
      g.face(F.P(u, v1, z0), F.P(u, v0, z0), F.P(u, v0, z1), F.P(u, v1, z1), F.N(nu, 0, 0), [b, 0], [a, 0], [a, 1], [b, 1], WHITE);
    }
    Z.sode = function (F, B, u, zTop, idx) {
      var v0 = -0.86, v1 = -0.52, z1 = zTop - 0.1, z0 = z1 - 0.98;
      X.lbox(B.g.wood, F, u - 0.03, u + 0.03, v0 - 0.03, v1 + 0.03, z0 - 0.03, z1 + 0.03, [0.5, 0.45, 0.42], { us: 1.2, bot: true });
      atlasV(B.g.sode, F, u - 0.032, v0, v1, z0, z1, idx, -1, 8); atlasV(B.g.sode, F, u + 0.032, v0, v1, z0, z1, idx, 1, 8);
      X.lbox(B.g.copper, F, u - 0.06, u + 0.06, v0 - 0.07, v1 + 0.07, z1 + 0.03, z1 + 0.06, WHITE);
      [v0 + 0.05, v1 - 0.05].forEach(function (v) { B.i.plain.add(F, u, v, z1 + 0.12, 0.015, 0.015, 0.16, [0.04, 0.035, 0.03]); });
    };
    // ---------- 置き行灯(店の前の、字の入った灯り) ----------
    Z.oki = function (F, B, u, v, z, idx) {
      var h = 0.82, r = 0.15, wc = [0.3, 0.24, 0.2], a = (idx % 8) / 8, b = a + 1 / 8, z0 = z + 0.14, z1 = z + h, I = B.i, g = B.g.andon;
      g.face(F.P(u - r, v - r, z0), F.P(u + r, v - r, z0), F.P(u + r, v - r, z1), F.P(u - r, v - r, z1), F.N(0, -1, 0), [a, 0], [b, 0], [b, 1], [a, 1], WHITE);
      g.face(F.P(u - r, v + r, z0), F.P(u - r, v - r, z0), F.P(u - r, v - r, z1), F.P(u - r, v + r, z1), F.N(-1, 0, 0), [a, 0], [b, 0], [b, 1], [a, 1], WHITE);
      g.face(F.P(u + r, v - r, z0), F.P(u + r, v + r, z0), F.P(u + r, v + r, z1), F.P(u + r, v - r, z1), F.N(1, 0, 0), [a, 0], [b, 0], [b, 1], [a, 1], WHITE);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { I.bar.add(F, u + q[0] * (r + 0.008), v + q[1] * (r + 0.008), z + h / 2 + 0.02, 0.035, 0.035, h + 0.04, wc); });
      [z + 0.12, z + h].forEach(function (q) { I.bar.add(F, u, v, q, r * 2 + 0.09, r * 2 + 0.09, 0.035, wc); }); I.bar.add(F, u, v, z + h + 0.05, r * 2 + 0.16, r * 2 + 0.16, 0.03, [0.2, 0.16, 0.14]);
    };
    // ---------- 野点傘と 緋毛氈の床几 ----------
    Z.kasa = function (F, B, u, v, z) {
      B.i.kasa.add(F, u, v, z + 2.28, 2.35, 2.35, 0.5, null, 0, 0.06); B.i.cyl.add(F, u, v, z + 1.25, 0.05, 0.05, 2.5, [0.34, 0.24, 0.12]); B.i.sph.add(F, u, v, z + 2.6, 0.09, 0.09, 0.14, [0.04, 0.03, 0.03]);
      B.i.stone.add(F, u, v, z + 0.06, 0.42, 0.42, 0.14, [0.7, 0.7, 0.68]);
    };
    Z.shougi = function (F, B, u, v, z) {
      var R = [0.5, 0.025, 0.02]; B.i.cloth.add(F, u, v, z + 0.435, 1.66, 0.6, 0.05, R); B.i.cloth.add(F, u, v - 0.305, z + 0.33, 1.66, 0.012, 0.24, [0.42, 0.02, 0.018]); [-0.835, 0.835].forEach(function (q) { B.i.cloth.add(F, u + q, v, z + 0.33, 0.012, 0.6, 0.24, [0.42, 0.02, 0.018]); });
      [[-0.7, -0.22], [0.7, -0.22], [-0.7, 0.22], [0.7, 0.22]].forEach(function (q) { B.i.bar.add(F, u + q[0], v + q[1], z + 0.2, 0.05, 0.05, 0.4, [0.45, 0.35, 0.25]); });
      B.i.cloth.add(F, u + 0.42, v, z + 0.49, 0.34, 0.34, 0.07, [0.12, 0.05, 0.16]);                                                       // 座ぶとん
      B.i.plain.add(F, u - 0.35, v, z + 0.47, 0.36, 0.26, 0.02, [0.05, 0.02, 0.02]); B.i.ceramic.add(F, u - 0.43, v, z + 0.515, 0.1, 0.1, 0.07, [0.12, 0.2, 0.12]); B.i.ceramic.add(F, u - 0.26, v, z + 0.49, 0.12, 0.12, 0.025, [0.7, 0.68, 0.62]);   // お盆・お茶・お菓子
      [[-0.29, 0.02], [-0.23, 0.02], [-0.26, -0.03]].forEach(function (q, i) { B.i.sph.add(F, u + q[0], v + q[1], z + 0.53, 0.05, 0.05, 0.05, [[0.8, 0.35, 0.4], [0.85, 0.82, 0.75], [0.3, 0.42, 0.16]][i]); });
    };
    // ---------- 戸口の小さな物: ちまき・盛り塩・柱の花入れ・手桶 ----------
    Z.chimaki = function (F, B, u, z) {
      for (var i = 0; i < 5; i++) B.i.cyl.add(F, u + (i - 2) * 0.035, -0.05, z, 0.035, 0.035, 0.34, [0.46, 0.44, 0.2], 0, 0, (i - 2) * 0.16);
      B.i.plain.add(F, u, -0.075, z + 0.02, 0.17, 0.02, 0.06, [0.62, 0.05, 0.04]); B.i.plain.add(F, u, -0.08, z - 0.09, 0.075, 0.012, 0.17, [0.85, 0.84, 0.78]);
    };
    Z.morijio = function (F, B, u, v, z) { B.i.ceramic.add(F, u, v, z + 0.015, 0.13, 0.13, 0.03, [0.75, 0.74, 0.7]); B.i.cone.add(F, u, v, z + 0.075, 0.09, 0.09, 0.1, [0.95, 0.95, 0.95]); };
    Z.hanaire = function (F, B, u, rr) { B.i.cyl.add(F, u, -0.07, 1.42, 0.07, 0.07, 0.3, [0.34, 0.3, 0.12]); card(B.g.ha, F.P(u, -0.12, 1.68), 0.34, 0.34, F.rot, 0.15, rr() < 0.5 ? CELL.tsubaki : CELL.nanten, F.N(0, -1, 0.3)); };
    Z.teoke = function (F, B, u, v, z) { B.i.jar.add(F, u, v, z + 0.13, 0.26, 0.26, 0.26, [0.5, 0.36, 0.2]); [0.06, 0.2].forEach(function (q) { B.i.cyl.add(F, u, v, z + q, 0.268, 0.268, 0.018, [0.2, 0.12, 0.05]); }); B.i.bar.add(F, u, v, z + 0.44, 0.24, 0.03, 0.03, [0.7, 0.55, 0.4]); [-0.115, 0.115].forEach(function (q) { B.i.bar.add(F, u + q, v, z + 0.33, 0.02, 0.03, 0.24, [0.7, 0.55, 0.4]); }); B.i.bar.add(F, u + 0.05, v, z + 0.36, 0.02, 0.02, 0.5, [0.75, 0.6, 0.42], 0, 0.3, 0.3); };
    // 石灯籠(庭用・高さ 1.35m)
    Z.tourou = function (F, B, u, v, z) {
      var S = [0.56, 0.56, 0.53], D = [0.4, 0.41, 0.38], I = B.i;
      I.stone.add(F, u, v, z + 0.08, 0.5, 0.5, 0.18, S); I.stone.add(F, u, v, z + 0.46, 0.19, 0.19, 0.62, S); I.stone.add(F, u, v, z + 0.8, 0.44, 0.44, 0.12, S);
      B.g.lamp && X.lbox(B.g.andonM, F, u - 0.1, u + 0.1, v - 0.1, v + 0.1, z + 0.87, z + 1.08, WHITE);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { I.plain.add(F, u + q[0] * 0.12, v + q[1] * 0.12, z + 0.97, 0.07, 0.07, 0.24, D); });
      I.cone.add(F, u, v, z + 1.2, 0.68, 0.68, 0.26, D); I.sph.add(F, u, v, z + 1.36, 0.13, 0.13, 0.16, D);
    };
    // 竹垣(建仁寺垣): u0〜u1、面は v
    Z.takegaki = function (F, B, u0, u1, v, z, h) {
      for (var u = u0 + 0.03; u < u1; u += 0.062) B.i.plain.add(F, u, v, z + h / 2, 0.056, 0.03, h, [0.42 + ((u * 97) % 1) * 0.1, 0.35, 0.16]);
      [0.14, 0.5, 0.86].forEach(function (k) { B.i.plain.add(F, (u0 + u1) / 2, v - 0.03, z + h * k, u1 - u0, 0.035, 0.05, [0.32, 0.25, 0.1]); });
      B.i.cyl.add(F, (u0 + u1) / 2, v, z + h + 0.02, 0.09, 0.09, 0.01, [0.3, 0.24, 0.1]); [u0, u1].forEach(function (q) { B.i.bar.add(F, q, v, z + h / 2 + 0.05, 0.1, 0.1, h + 0.1, [0.4, 0.33, 0.28]); });
    };

    // ---------- 道に見えている 横の壁(角の家)に 窓・小さなひさし・植えこみ・竹垣 ----------
    Z.yoko = function (F, B, sd, p) {
      var dm = p.dm, q = F.xy(sd * F.w / 2, dm / 2), rot = F.rot + sd * Math.PI / 2, FS = new X.Fr([0, 0, dm, 4, rot, F.fl, 0, 0, F.seed + sd, 0, 0]);
      FS.cx = q[0] - Math.sin(rot) * 2; FS.cy = q[1] + Math.cos(rot) * 2;                          // 表の面(v=0)が 横の壁に重なるように
      var rr = X.K.rnd(F.seed * 3 + sd), g = B.g, latC = [0.62, 0.55, 0.5], hw = dm / 2, a = -hw + 0.8, w = Math.min(2.5, dm * 0.4);
      function gz(u, v) { var e = FS.xy(u, v); return X.hTerr(e[0], e[1]) - F.fl; }
      [[a, a + w], [hw - 0.9 - w * 0.7, hw - 0.9]].forEach(function (s, i) {                        // 1階の格子窓
        if (i && dm < 7.5) return;
        X.lbox(g.wood, FS, s[0] - 0.08, s[1] + 0.08, -0.12, 0.0, 0.92, 1.0, WHITE, { us: 1.2, bot: true }); X.lbox(g.wood, FS, s[0] - 0.08, s[1] + 0.08, -0.12, 0.0, 2.08, 2.16, WHITE, { us: 1.2 });
        [s[0] - 0.05, s[1] + 0.05].forEach(function (u) { X.lbox(g.wood, FS, u - 0.04, u + 0.04, -0.12, 0, 0.95, 2.1, WHITE, { us: 1.2 }); });
        g.shoji.face(FS.P(s[0], -0.03, 1), FS.P(s[1], -0.03, 1), FS.P(s[1], -0.03, 2.08), FS.P(s[0], -0.03, 2.08), FS.N(0, -1, 0), [0, 0], [(s[1] - s[0]) / 0.5, 0], [(s[1] - s[0]) / 0.5, 1.8], [0, 1.8], WHITE);
        for (var u = s[0] + 0.05; u < s[1]; u += 0.085) B.i.bar.add(FS, u, -0.09, 1.54, 0.03, 0.035, 1.1, latC);
        X.leanRoof(B, FS, s[0] - 0.3, s[1] + 0.3, 0, 2.62, -0.62, 2.36, { gutter: false, arms: [s[0], s[1]] });
      });
      if (F.sty) {                                                                                   // 2階の窓とすだれ
        var c = a + w / 2; X.lbox(g.wood, FS, c - 0.75, c + 0.75, -0.06, 0, 3.62, 3.7, WHITE); X.lbox(g.wood, FS, c - 0.75, c + 0.75, -0.06, 0, 4.86, 4.94, WHITE);
        g.shoji.face(FS.P(c - 0.7, -0.02, 3.7), FS.P(c + 0.7, -0.02, 3.7), FS.P(c + 0.7, -0.02, 4.86), FS.P(c - 0.7, -0.02, 4.86), FS.N(0, -1, 0), [0, 0], [2.8, 0], [2.8, 1.93], [0, 1.93], WHITE);
        [c - 0.72, c, c + 0.72].forEach(function (u) { X.lbox(g.wood, FS, u - 0.03, u + 0.03, -0.06, 0, 3.7, 4.86, WHITE); }); X.wallV(g.sudare, FS, c - 0.78, c + 0.78, -0.1, 4.1, 4.92, -1, WHITE, 1);
      }
      // 足もと: 苔と石、植えこみ、奥のほうに 竹垣
      for (var k = 0; k < 9; k++) { var u2 = -hw + 0.5 + rr() * (dm - 1), v2 = -0.35 - rr() * 0.25, z2 = gz(u2, v2), P = FS.P(u2, v2, z2), kd = rr(); if (kd < 0.22) X.Z.cluster(g.ha, bend(P, 0, 0.55, 0), 0.2, 0.4, 9, 0.5, CELL.nanten, rr); else if (kd < 0.45) cluster(g.ha, bend(P, 0, 0.26, 0), 0.34, 0.2, 9, 0.46, CELL.tsutsuji, rr); else if (kd < 0.6) kusa(g.ha, P, 0.7, 0.55, 4, CELL.shida, rr); else if (kd < 0.75) cluster(g.ha, bend(P, 0, 0.5, 0), 0.26, 0.34, 9, 0.5, CELL.tsubaki, rr); else { kusa(g.ha, P, 0.5, 0.35, 3, CELL.kusa, rr); B.i.stone.add(FS, u2 + 0.2, v2, z2 + 0.08, 0.34, 0.26, 0.26, [0.6, 0.6, 0.56], rr() * 3); } }
      Z.takegaki(FS, B, hw - 0.7 - Math.min(2.2, dm * 0.3), hw - 0.7, -0.75, Math.max(gz(hw - 1.5, -0.75), -0.5), 1.25);
      for (k = 0; k < 46; k++) {
        var bu = -hw * 1.1 + rr() * dm * 1.2, bv = -1.1 - rr() * 5.4, bx = FS.xy(bu, bv); if (F.jz === sd && Math.abs(bu - (sd > 0 ? -hw + 1.7 : hw - 1.7)) < 1.3 && bv > -3.4) continue; if (!X.aki(bx[0], bx[1])) continue;
        var bz = gz(bu, bv), bp = FS.P(bu, bv, bz); if (Math.abs(bz) > 5) continue;
        if (k % 4 === 0) { take(B, bp, 5.2 + rr() * 2.2, 3, rr); }
        else if (k % 4 === 1) kusa(g.ha, bp, 0.9, 0.6, 4, CELL.shida, rr); else if (k % 4 === 2) cluster(g.ha, bend(bp, 0, 0.22, 0), 0.42, 0.2, 8, 0.5, CELL.tsutsuji, rr); else kusa(g.ha, bp, 0.8, 0.45, 4, CELL.kusa, rr);
      }
      if (F.jz === sd) { var ju = sd > 0 ? -hw + 1.7 : hw - 1.7; Z.jizou(FS, B, ju, -0.75, Math.max(gz(ju, -0.75), gz(ju, -0.4))); }
      if (rr() < 0.6) take(B, FS.P(hw - 1.2, -0.42, gz(hw - 1.2, -0.42)), 3.4, 5, rr);
    };

    // ---------- 黒塀の料亭: 塀と門・庭。奥の建物は kyoto.js が F.f2 で作る ----------
    Z.teiGate = function (F) { return F.ds ? F.w / 2 - 1.25 : -F.w / 2 + 1.25; };
    Z.tei = function (F, B, drop) {
      var g = B.g, I = B.i, hw = F.w / 2, gu = Z.teiGate(F), rr = X.K.rnd(F.seed + 51), W = [0.3, 0.29, 0.29], KAW = X.KAW, KAWD = X.KAWD, latC = [0.8, 0.7, 0.6], H = 1.95;
      function hei(a, b) {
        X.lbox(g.rock, F, a, b, -0.1, 0.2, -drop - 0.3, 0.28, X.STONE, { us: 1.3, no: 'b' });
        X.lbox(g.wood, F, a, b, 0.0, 0.12, 0.28, 1.62, W, { us: 1.2, no: 'tb' });
        for (var u = a + 0.12; u < b; u += 0.31) I.bar.add(F, u, -0.012, 0.95, 0.035, 0.025, 1.34, [0.26, 0.25, 0.25]);
        X.lbox(g.wood, F, a, b, -0.03, 0.15, 1.6, 1.68, [0.42, 0.38, 0.36], { us: 1.2 });
        X.wallV(g.plaster, F, a, b, 0.0, 1.68, H, -1, X.SHIRO, 2); X.wallV(g.plaster, F, a, b, 0.12, 1.68, H, 1, X.SHIRO, 2);
        X.tileSurf(g.tile, F, a, b, -0.36, H + 0.0, 0.06, H + 0.2, WHITE); X.tileSurf(g.tile, F, a, b, 0.48, H + 0.0, 0.06, H + 0.2, WHITE);
        X.lbox(g.plain, F, a, b, -0.4, -0.33, H - 0.07, H + 0.01, KAW); X.lbox(g.wood, F, a, b, -0.34, 0.46, H - 0.1, H - 0.03, [0.4, 0.36, 0.34], { us: 1.2, bot: true });
        X.lbox(g.plain, F, a, b, -0.05, 0.17, H + 0.18, H + 0.27, KAWD); X.lbox(g.plain, F, a, b, 0.0, 0.12, H + 0.27, H + 0.34, KAW);
        if (b - a > 1.4) X.inuyarai(F, B, a + 0.05, b - 0.05);
      }
      if (gu - 0.85 > -hw + 0.05) hei(-hw, gu - 0.85); if (gu + 0.85 < hw - 0.05) hei(gu + 0.85, hw);
      // 数寄屋門
      [-0.8, 0.8].forEach(function (q) { X.lbox(g.wood, F, gu + q - 0.08, gu + q + 0.08, -0.04, 0.16, -0.05, 2.42, [0.75, 0.68, 0.6], { us: 1.2 }); X.lbox(g.wood, F, gu + q - 0.05, gu + q + 0.05, -0.8, 0.9, 2.4, 2.5, [0.6, 0.54, 0.48], { us: 1.2, bot: true }); });
      X.lbox(g.wood, F, gu - 1.05, gu + 1.05, -0.02, 0.14, 2.28, 2.42, [0.75, 0.68, 0.6], { us: 1.2, bot: true });
      X.tileSurf(g.tile, F, gu - 1.25, gu + 1.25, -0.95, 2.46, 0.06, 2.9, WHITE); X.tileSurf(g.tile, F, gu - 1.25, gu + 1.25, 1.07, 2.46, 0.06, 2.9, WHITE); X.ridge(B, F, gu - 1.28, gu + 1.28, 0.06, 2.9, 2);
      g.wood.face(F.P(gu - 1.22, 0.06, 2.8), F.P(gu + 1.22, 0.06, 2.8), F.P(gu + 1.22, -0.92, 2.38), F.P(gu - 1.22, -0.92, 2.38), F.N(0, 0, -1), [0, 0], [2, 0], [2, 1], [0, 1], [0.7, 0.62, 0.54]);
      X.lbox(g.plain, F, gu - 1.25, gu + 1.25, -0.99, -0.92, 2.38, 2.46, KAW); for (var u = gu - 1.1; u < gu + 1.15; u += 0.275) I.rafter.add(F, u, -0.42, 2.53, 0.05, 1.05, 0.05, null, 0, Math.atan(0.43));
      X.lattice(F, B, gu - 0.72, gu + 0.72, 0.03, { pat: 0 }, latC, true, 0.5, 2.18); X.lbox(g.wood, F, gu - 0.02, gu + 0.02, 0.0, 0.1, 0.05, 2.2, [0.8, 0.7, 0.6]);
      X.lbox(g.rock, F, gu - 0.95, gu + 0.95, -0.55, 0.22, -drop - 0.3, 0.05, X.STONE, { us: 1.1, no: 'b' });
      if (drop > 0.12) { var n = Math.ceil((drop + 0.05) / 0.17); for (var k = 0; k < n; k++) X.lbox(g.rock, F, gu - 0.95, gu + 0.95, -0.55 - (n - k) * 0.3, -0.55 - (n - k - 1) * 0.3, -drop - 0.2, -drop + (k + 1) * (drop + 0.05) / (n + 1), X.STONE, { us: 1.1, no: 'b' }); }
      Z.chouchin(F, B, gu + (F.ds ? -1.12 : 1.12), -0.42, 1.98, 0.62, false); Z.morijio(F, B, gu - 0.66, -0.3, 0.05); Z.morijio(F, B, gu + 0.66, -0.3, 0.05);
      X.lbox(g.wood, F, gu - 0.98, gu - 0.86, -0.075, -0.05, 1.42, 1.78, [1, 0.86, 0.66], { us: 0.5 });
      // 庭
      var v9 = X.TEI + 0.2; X.flat(g.moss, F, -hw + 0.02, hw - 0.02, 0.14, v9, 0.04, true, WHITE, 2);
      for (k = 0; k < 6; k++) I.stone.add(F, gu + Math.sin(k * 1.7) * 0.13, 0.6 + k * 0.5, 0.06, 0.5, 0.42, 0.1, [0.72, 0.72, 0.68], k);
      var far = F.ds ? -1 : 1, x = far * (hw - 1.15), dv = F.N(0, -1, 0), dk = (F.id * 7 + (F.seed >> 4)) % 5;
      if (dk < 3 || F.w < 5) matsu(B, F.P(x, 1.05, 0), 3.7 + rr() * 0.8, dv.x, dv.z, rr); else if (dk === 3) momiji(B, F.P(x, 1.0, 0), 3.9, rr, CELL.momi); else take(B, F.P(x, 0.9, 0), 4.8, 9, rr);
      if (F.w > 6) { var x2 = far * (hw - 2.9); if (dk === 0) momiji(B, F.P(x2, 1.4, 0), 3.5, rr, CELL.momiK); else take(B, F.P(x2, 0.7, 0), 4.2, 6, rr); }
      Z.tourou(F, B, x - far * 1.0, 2.1, 0.02);
      for (k = 0; k < 7; k++) { var a = far * (hw - 0.4 - rr() * (F.w - 2.6)), b = 0.5 + rr() * 2.4; cluster(g.ha, F.P(a, b, 0.24), 0.3, 0.18, 7, 0.42, k % 3 ? CELL.tsutsuji : CELL.tsubaki, rr); }
      cluster(g.ha, F.P(gu + far * 1.05, 0.7, 0.6), 0.2, 0.4, 9, 0.5, CELL.nanten, rr);
      [-1, 1].forEach(function (sd) { X.wallU(g.plaster, F, sd * (hw - 0.03), 0.1, v9 + 1, 0, 2.05, -sd, X.SHIRO, 2); });
    };

    // ---------- 流れ(石の縁・水)・柳・石の橋 ----------
    var waterM = null;
    Z.nagare = function (L, side, o0, o1, sA, sB, doors, grp, tools) {
      var a = L.pts[0], b = L.pts[1], len = L.acc[1], ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = -uy * side, ny = ux * side, V = tools.VW, gR = new X.G(), gH = new X.G(), I = tools.I;
      function pt(s, o) { return [a[0] + ux * s + nx * o, a[1] + uy * s + ny * o]; } function zl(s) { return X.profAt(L, s) + 0.05; }
      function box(g, s0, s1, p0, p1, h0, h1, col, us) {           // 道にそった 石の箱(高さは 道から)
        var c = [pt(s0, p0), pt(s1, p0), pt(s1, p1), pt(s0, p1)], z0 = zl(s0), z1 = zl(s1), T = [V(c[0][0], c[0][1], z0 + h1), V(c[1][0], c[1][1], z1 + h1), V(c[2][0], c[2][1], z1 + h1), V(c[3][0], c[3][1], z0 + h1)], D = [V(c[0][0], c[0][1], z0 + h0), V(c[1][0], c[1][1], z1 + h0), V(c[2][0], c[2][1], z1 + h0), V(c[3][0], c[3][1], z0 + h0)];
        var k = s0 / us, m = s1 / us, w = (p1 - p0) / us, hh = (h1 - h0) / us, off = (s0 * 0.37) % 1;
        g.face(T[0], T[1], T[2], T[3], new V3(0, 1, 0), [k, off], [m, off], [m, off + w], [k, off + w], col);
        g.face(D[0], D[1], T[1], T[0], new V3(-nx, 0, ny), [k, off], [m, off], [m, off + hh], [k, off + hh], col); g.face(D[3], D[2], T[2], T[3], new V3(nx, 0, -ny), [k, off], [m, off], [m, off + hh], [k, off + hh], col);
        g.face(D[0], D[3], T[3], T[0], new V3(-ux, 0, uy), [k, 0], [k + w, 0], [k + w, hh], [k, hh], col); g.face(D[1], D[2], T[2], T[1], new V3(ux, 0, -uy), [k, 0], [k + w, 0], [k + w, hh], [k, hh], col);
      }
      var s, rr = X.K.rnd(4711), c;
      for (s = sA; s < sB - 0.01;) {                                   // 縁石(1本ずつ 長さも色も少しちがう)
        var e = Math.min(sB, s + 0.8 + rr() * 0.7), t1 = 0.74 + rr() * 0.26, t2 = 0.74 + rr() * 0.26;
        box(gR, s + 0.008, e - 0.008, o0, o0 + 0.17, -0.1, 0.17 + rr() * 0.02, [t1, t1, t1 * 0.97], 1.7); box(gR, s + 0.008, e - 0.008, o1 - 0.15, o1, -0.1, 0.2 + rr() * 0.02, [t2, t2, t2 * 0.97], 1.7);
        if (rr() < 0.55) { var q = pt(s + rr(), o1 + 0.06); kusa(gH, V(q[0], q[1], zl(s) + 0.1), 0.34, 0.26 + rr() * 0.12, 3, rr() < 0.5 ? CELL.kusa : CELL.koke, rr); }
        if (rr() < 0.3) { q = pt(s + rr(), o0 + 0.2); kusa(gH, V(q[0], q[1], zl(s) + 0.05), 0.3, 0.2, 2, CELL.koke, rr); }
        if (rr() < 0.4) { q = pt(s + rr(), (o0 + o1) / 2 + (rr() - 0.5) * 0.25); I.stone.addW(V(q[0], q[1], zl(s) + 0.05), rr() * 3, 0.16 + rr() * 0.16, 0.14 + rr() * 0.12, 0.12, [0.42, 0.43, 0.4]); }
        s = e;
      }
      var gW = new X.G(); gW.h = [];
      for (s = sA; s < sB; s += 0.8) { var s2 = Math.min(sB, s + 0.8); c = [pt(s, o0 + 0.15), pt(s2, o0 + 0.15), pt(s2, o1 - 0.13), pt(s, o1 - 0.13)]; var za = zl(s) + 0.062, zb = zl(s2) + 0.062; gW.face(V(c[0][0], c[0][1], za), V(c[1][0], c[1][1], zb), V(c[2][0], c[2][1], zb), V(c[3][0], c[3][1], za), new V3(0, 1, 0), [s, 0], [s2, 0], [s2, 1], [s, 1], WHITE); }
      waterM = waterM || new THREE.ShaderMaterial({
        fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {}]),
        vertexShader: 'attribute float aHi; varying vec2 vU; varying float vHi; varying vec3 vW;\n#include <fog_pars_vertex>\nvoid main(){ vU = uv; vHi = aHi; vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vec4 mvPosition = viewMatrix * w; gl_Position = projectionMatrix * mvPosition;\n#include <fog_vertex>\n}',
        fragmentShader: ['uniform float uT; uniform float uYoru; varying vec2 vU; varying float vHi; varying vec3 vW;', '#include <common>', '#include <fog_pars_fragment>',
          'float h2(vec2 p){ return fract(sin(dot(p, vec2(41.3, 289.1))) * 43758.5); }',
          'float ns(vec2 p){ vec2 i = floor(p), f = fract(p); f = f*f*(3.0-2.0*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x), mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x), f.y); }',
          'void main(){',
          ' vec2 p = vec2(vU.x * 1.3 - uT * 0.55, vU.y * 2.4); float n = ns(p * vec2(1.4, 3.0)) * 0.6 + ns(p * vec2(3.4, 6.0) + 7.0 - uT * 0.3) * 0.4;',
          ' float bot = ns(vec2(vU.x * 7.0, vU.y * 6.0) + n * 0.6);',                                    // 底の小石
          ' vec3 d = normalize(cameraPosition - vW); float fr = 0.06 + 0.94 * pow(1.0 - clamp(d.y, 0.0, 1.0), 3.5);',
          ' vec3 deep = mix(vec3(0.030, 0.046, 0.036), vec3(0.115, 0.120, 0.085), bot * 0.75);',
          ' vec3 sky = mix(vec3(0.42, 0.55, 0.68), vec3(0.030, 0.042, 0.085), uYoru);',
          ' vec3 c = mix(deep * mix(1.0, 0.18, uYoru), sky, clamp(fr * (0.55 + 0.6 * n), 0.0, 1.0));',
          ' float gl = smoothstep(0.66, 0.86, n); c += mix(vec3(0.30, 0.34, 0.36), vec3(0.05, 0.06, 0.09), uYoru) * gl;',
          ' c += vec3(1.0, 0.50, 0.17) * vHi * uYoru * (0.05 + 0.75 * smoothstep(0.52, 0.8, n));',          // 灯りの映りこみ
          ' float edge = smoothstep(0.0, 0.09, vU.y) * smoothstep(0.0, 0.09, 1.0 - vU.y); c *= 0.35 + 0.65 * edge;',
          ' gl_FragColor = vec4(c, 1.0);', '#include <tonemapping_fragment>', '#include <colorspace_fragment>', '#include <fog_fragment>', '}'].join('\n')
      });
      waterM.uniforms.uT = TIME; waterM.uniforms.uYoru = YORU;
      // 石の橋(戸口ごと)。橋と橋の間は 水に入れないようにふさぐ
      var last = sA; doors.sort(function (p, q) { return p.s - q.s; }).forEach(function (d) {
        var h = d.w / 2 + 0.2; for (var j = 0; j < 3; j++) box(gR, d.s - h + j * h * 2 / 3 + 0.01, d.s - h + (j + 1) * h * 2 / 3 - 0.01, o0 - 0.06, o1 + 0.08, 0.16, 0.25, [0.95, 0.95, 0.92], 1.9);
        if (d.s - h - last > 0.3) fusagu(last, d.s - h); last = d.s + h;
      }); if (sB - last > 0.3) fusagu(last, sB);
      function fusagu(p, q) { X.K.blockPoly([pt(p, o0), pt(q, o0), pt(q, o1), pt(p, o1)], Math.min(zl(p), zl(q)) - 2, Math.max(zl(p), zl(q)) + 1.2); }
      // 柳
      var bark = [0.5, 0.45, 0.38], gB = new X.G(), gY = new X.G();
      for (s = sA + 9; s < sB - 6; s += 27) {
        var ok = null; [0, 1.5, -1.5, 3, -3, 4.5, -4.5, 6].some(function (k) { if (doors.every(function (d) { return Math.abs(d.s - s - k) > 1.7; })) { ok = s + k; return true; } return false; }); if (ok === null) continue;
        q = pt(ok, o0 - 0.16); var P = V(q[0], q[1], zl(ok)), H = 4.6 + rr() * 0.6, top = bend(P, -nx * 0.35, H * 0.72, ny * 0.35); (Z.yanagiP = Z.yanagiP || []).push([top.x, -top.z, top.y]);      // 柳の頭(飾りが使う)
        miki(gB, [bend(P, 0, -0.2, 0), bend(P, nx * 0.12, H * 0.35, -ny * 0.12), top], [0.17, 0.13, 0.09], bark, 8);
        for (var k = 0; k < 9; k++) { var th = k / 9 * TAU + rr() * 0.4, R = 0.75 + rr() * 0.75, m = bend(top, Math.cos(th) * R * 0.55, 0.7 + rr() * 0.4, Math.sin(th) * R * 0.55), en = bend(top, Math.cos(th) * R, 0.35 + rr() * 0.3, Math.sin(th) * R); miki(gB, [top, m, en], [0.05, 0.03, 0.012], bark, 4);
          for (var j = 0; j < 5; j++) { var f = 0.35 + j * 0.16, LL = 1.3 + rr() * 1.15, C = new V3(top.x + (en.x - top.x) * f * 1.05 + (rr() - 0.5) * 0.4, m.y + 0.05 - f * 0.3 - LL / 2, top.z + (en.z - top.z) * f * 1.05 + (rr() - 0.5) * 0.4); card(gY, C, 0.55, LL, rr() * TAU, (rr() - 0.5) * 0.12, CELL.yanagi, new V3(Math.cos(th) * 0.6, 0.8, Math.sin(th) * 0.6).normalize(), [0.75 + rr() * 0.25, 0.75 + rr() * 0.25, 0.7]); } }
        (function (x, y) { X.K.BLOCK.push({ bb: [x - 0.35, y - 0.35, x + 0.35, y + 0.35], z0: -99, z1: 999, f: function (X2, Y2) { return Math.hypot(X2 - x, Y2 - y) < 0.24; } }); })(q[0], q[1]);
      }
      return { ishi: gR, ha: gH, mizu: gW, mizuM: waterM, miki: gB, yanagi: gY };
    };
    // お地蔵さんの ほこら(道の角)
    Z.jizou = function (F, B, u, v, z) {
      var g = B.g, W = [0.72, 0.62, 0.52], I = B.i;
      X.lbox(g.rock, F, u - 0.6, u + 0.6, v - 0.45, v + 0.45, z - 0.4, z + 0.34, X.STONE, { us: 1.0, no: 'b' });
      [-0.44, 0.44].forEach(function (q) { X.lbox(g.wood, F, u + q - 0.04, u + q + 0.04, v - 0.36, v - 0.28, z + 0.34, z + 1.3, W); X.wallU(g.wood, F, u + q, v - 0.3, v + 0.34, z + 0.34, z + 1.3, q > 0 ? 1 : -1, W, 1.2); X.wallU(g.wood, F, u + q * 0.95, v - 0.3, v + 0.34, z + 0.34, z + 1.3, q > 0 ? -1 : 1, W, 1.2); });
      X.wallV(g.wood, F, u - 0.44, u + 0.44, v + 0.34, z + 0.34, z + 1.3, -1, W, 1.2);
      X.tileSurf(g.tile, F, u - 0.72, u + 0.72, v - 0.62, z + 1.28, v, z + 1.62, WHITE); X.tileSurf(g.tile, F, u - 0.72, u + 0.72, v + 0.62, z + 1.28, v, z + 1.62, WHITE); X.ridge(B, F, u - 0.74, u + 0.74, v, z + 1.62, 1);
      X.lbox(g.wood, F, u - 0.7, u + 0.7, v - 0.6, v + 0.6, z + 1.2, z + 1.28, W, { bot: true });
      I.stone.add(F, u, v + 0.05, z + 0.4, 0.34, 0.3, 0.12, [0.6, 0.6, 0.57]); I.stone.add(F, u, v + 0.05, z + 0.62, 0.24, 0.2, 0.34, [0.62, 0.62, 0.59]); I.sph.add(F, u, v + 0.05, z + 0.88, 0.19, 0.19, 0.21, [0.5, 0.5, 0.47]); I.cloth.add(F, u, v - 0.055, z + 0.7, 0.2, 0.02, 0.15, [0.62, 0.04, 0.04], 0, 0.1);
      [-0.3, 0.3].forEach(function (q) { I.jar.add(F, u + q, v - 0.18, z + 0.42, 0.07, 0.07, 0.16, [0.7, 0.7, 0.68]); card(g.ha, F.P(u + q, v - 0.18, z + 0.64), 0.3, 0.32, F.rot, 0, CELL.hana, F.N(0, -1, 0.5)); });
      Z.chouchin(F, B, u, v - 0.5, z + 1.05, 0.3, true);
    };
    X.Z = Z; return Z;
  };
  FZ.tick = function (dt) { TIME.value = (TIME.value + dt) % 1000; };
})();
