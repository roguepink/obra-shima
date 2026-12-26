/* オブラ・エテルナ 花火の浜(2026-12-18 島の係)
   ノブさん「洞窟の到着口から会社までの浜に道を作って。道路ではなく砂浜のまま。会社の前の浜に花火大会の会場を。
            時間が来たら花火が上がる。クリスマスのイルミネーションはキラキラ。大きなツリーは作らない。なるべくかっこよく」
   ・設計と理由: docs/shima_hamabe_xmas/an.md   ・説明書: docs/hamabe.md   ・数字(形・色・時刻)は 設計図 sekkeizu/machi/hamabe.json
   ・この部品が作るもの(第1段階 = ①浜みち ②会場の形。③花火と時刻・⑤社員は 次の段階)
       ① 浜みち: 砂のままの道(歩ける幅6m)に 板・竹あかり・浮き玉の灯台・足あとの光・光の粒の流れ・星砂・波打ち際の光・ヤシ・到着の門
       ② 会場: ゲート・観覧デッキ(海の上)・屋台8軒・シート席・本部と掲示板・WC・たき火・ステージ・ロープ・台船・安全ブイ
   ・かっこよく: 竹あかりは本物の竹(斜めに切った口・節・穴から光がもれる)。浮き玉はガラスの色。道は砂のまま、光の粒の流れで道すじを見せる。
       きらめきは ゆっくり・ランダム・波のように(1つの点の群れ)。色は 金・白・海の青・ほんの少し ROGUE PINK。安い原色は使わない。
   ・重さ: 形は 材料ごとに1つにまとめる・影なし・ライト(PointLight)は足さない・光は全部「点」。
       見ている人から遠い(浜みち・会場 250m・細かい物 125m)と丸ごと描かない。スマホの軽い版(KARUI)は 竹あかり・星砂・光の流れを半分に。
   ・歩く: 観覧デッキは 海の上に床(walk/ground)。屋台・ベンチ・杭・たき火・ロープは通れない。砂がわは 広い段(buildDan)で どこからでも デッキへ 上がれる。落ちない(ふちの外は海のまま歩けない)。
   座標: データは x=東・y=北。three.js では (x, 高さ, -y)。古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。
   試し: ?hamabe=0 を付けると この部品は何も作らない(重さの比べ用)。 */
(function () {
  'use strict';
  var OFF = /[?&]hamabe=0/.test(location.search);
  var CFG = null, H = null, THREE = null, built = false, KARUI = false, READY = false;
  var S = { ok: false, tri: 0, bulbs: 0, ms: 0, parts: {}, blockers: 0 };
  var NIGHT = 0, TT = 0, U = null, LN = null, VIS = [], PTS = [], GLOWM = [], WARM = [], SIGNM = null, BOARD = null, WARMM = null, WARMO = null;
  var DECK_Z = 2.0;
  var TAU = Math.PI * 2, D2R = Math.PI / 180;

  if (!OFF && window.fetch) {
    fetch('hamabe.json').then(function (r) { if (!r.ok) throw new Error('hamabe.json'); return r.json(); })
      .then(function (j) { CFG = j; DECK_Z = j['会場']['デッキ']['高さ']; prep(); tryBuild(); })
      .catch(function (e) { console.error('花火の浜の設計図', e); });
  }
  function tryBuild() { if (H && CFG && !built) { try { buildAll(); } catch (e) { console.error('花火の浜', e); } } }

  // ================= 小さな道具 =================
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var R = mulberry(121818);
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function col(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }
  function mulc(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function mixc(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function jit(c, k) { var f = 1 + (R() - 0.5) * k; return [c[0] * f, c[1] * f, c[2] * f]; }
  function hT(x, y) { return H.hTerrain(x, y); }

  // ---------- 中心線(浜みち)。s = 橋のたもとからの長さ(m) ----------
  function prep() {
    if (LN || !CFG) return;
    var P = CFG['道']['線'], X = [], Y = [], L = [0];
    for (var i = 1; i < P.length; i++) {
      var a = P[i - 1], b = P[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
      for (var k = (i === 1 ? 0 : 1); k <= n; k++) {
        var s = k / n, p0 = P[Math.max(0, i - 2)], p3 = P[Math.min(P.length - 1, i + 1)], s2 = s * s, s3 = s2 * s;
        var fx = 0.5 * ((2 * a[0]) + (-p0[0] + b[0]) * s + (2 * p0[0] - 5 * a[0] + 4 * b[0] - p3[0]) * s2 + (-p0[0] + 3 * a[0] - 3 * b[0] + p3[0]) * s3);
        var fy = 0.5 * ((2 * a[1]) + (-p0[1] + b[1]) * s + (2 * p0[1] - 5 * a[1] + 4 * b[1] - p3[1]) * s2 + (-p0[1] + 3 * a[1] - 3 * b[1] + p3[1]) * s3);
        if (X.length) L.push(L[L.length - 1] + Math.hypot(fx - X[X.length - 1], fy - Y[Y.length - 1]));
        X.push(fx); Y.push(fy);
      }
    }
    LN = { X: X, Y: Y, L: L, len: L[L.length - 1] };
  }
  function at(s) {
    var L = LN.L, n = L.length, lo = 0, hi = n - 1;
    if (s <= 0) { lo = 0; hi = 1; } else if (s >= LN.len) { lo = n - 2; hi = n - 1; }
    else { while (hi - lo > 1) { var m = (lo + hi) >> 1; if (L[m] > s) hi = m; else lo = m; } }
    var dl = (L[hi] - L[lo]) || 1, f = clamp((s - L[lo]) / dl, 0, 1);
    var tx = (LN.X[hi] - LN.X[lo]) / dl, ty = (LN.Y[hi] - LN.Y[lo]) / dl, k = Math.hypot(tx, ty) || 1; tx /= k; ty /= k;
    return { x: LN.X[lo] + (LN.X[hi] - LN.X[lo]) * f, y: LN.Y[lo] + (LN.Y[hi] - LN.Y[lo]) * f, tx: tx, ty: ty, nx: -ty, ny: tx };   // n = 進む向きの左(北がわ)
  }
  function sAtX(x) {          // x から s を求める(中心線は x がふえる一方)
    var X = LN.X, lo = 0, hi = X.length - 1;
    if (x <= X[0]) return 0; if (x >= X[hi]) return LN.len;
    while (hi - lo > 1) { var m = (lo + hi) >> 1; if (X[m] > x) hi = m; else lo = m; }
    var f = (x - X[lo]) / ((X[hi] - X[lo]) || 1); return LN.L[lo] + (LN.L[hi] - LN.L[lo]) * f;
  }
  function pathY(x) { return at(sAtX(x)).y; }
  function wob(s) { return Math.sin(s / 9 + 1.3) * 0.7 + Math.sin(s / 3.7) * 0.3; }    // 飾りの うねり(-1〜1)
  function distToPath(x, y) {
    var best = 1e9, X = LN.X, Y = LN.Y;
    for (var i = 0; i < X.length; i += 2) { var d = (X[i] - x) * (X[i] - x) + (Y[i] - y) * (Y[i] - y); if (d < best) best = d; }
    return Math.sqrt(best);
  }

  // ================= 形をためる(材料ごとに 1つの形にまとめる) =================
  // 引数は すべて データ座標(x=東・y=北・z=上)。three.js へは (x, z, -y)。三角形の向きは 法線に合わせて 自動で直す。
  function Batch() { this.P = []; this.N = []; this.C = []; this.U = []; this.I = []; this.n = 0; }
  Batch.prototype.v = function (x, y, z, nx, ny, nz, c, u, v) {
    this.P.push(x, z, -y); this.N.push(nx, nz, -ny); this.C.push(c[0], c[1], c[2]); this.U.push(u || 0, v || 0); return this.n++;
  };
  Batch.prototype.t = function (a, b, c) {
    var P = this.P, N = this.N, a3 = a * 3, b3 = b * 3, c3 = c * 3;
    var ux = P[b3] - P[a3], uy = P[b3 + 1] - P[a3 + 1], uz = P[b3 + 2] - P[a3 + 2], vx = P[c3] - P[a3], vy = P[c3 + 1] - P[a3 + 1], vz = P[c3 + 2] - P[a3 + 2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    var d = nx * (N[a3] + N[b3] + N[c3]) + ny * (N[a3 + 1] + N[b3 + 1] + N[c3 + 1]) + nz * (N[a3 + 2] + N[b3 + 2] + N[c3 + 2]);
    if (d < 0) this.I.push(a, c, b); else this.I.push(a, b, c);
  };
  Batch.prototype.quad = function (p0, p1, p2, p3, c, uv, nrm) {
    var ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p3[0] - p0[0], vy = p3[1] - p0[1], vz = p3[2] - p0[2];
    var nx, ny, nz;
    if (nrm) { nx = nrm[0]; ny = nrm[1]; nz = nrm[2]; }
    else { nx = uy * vz - uz * vy; ny = uz * vx - ux * vz; nz = ux * vy - uy * vx; var k = Math.hypot(nx, ny, nz) || 1; nx /= k; ny /= k; nz /= k; }
    var a = this.v(p0[0], p0[1], p0[2], nx, ny, nz, c, uv ? uv[0] : 0, uv ? uv[1] : 0), b = this.v(p1[0], p1[1], p1[2], nx, ny, nz, c, uv ? uv[2] : 0, uv ? uv[1] : 0),
      cc = this.v(p2[0], p2[1], p2[2], nx, ny, nz, c, uv ? uv[2] : 0, uv ? uv[3] : 0), d = this.v(p3[0], p3[1], p3[2], nx, ny, nz, c, uv ? uv[0] : 0, uv ? uv[3] : 0);
    this.t(a, b, cc); this.t(a, cc, d);
  };
  Batch.prototype.quadC = function (p0, p1, p2, p3, c0, c1, c2, c3) {          // 上向きの 四すみ別の色(あかりの たまり用)
    var a = this.v(p0[0], p0[1], p0[2], 0, 0, 1, c0), b = this.v(p1[0], p1[1], p1[2], 0, 0, 1, c1), c = this.v(p2[0], p2[1], p2[2], 0, 0, 1, c2), d = this.v(p3[0], p3[1], p3[2], 0, 0, 1, c3);
    this.t(a, b, c); this.t(a, c, d);
  };
  Batch.prototype.tri3 = function (p0, p1, p2, c, nrm) {
    var ux = p1[0] - p0[0], uy = p1[1] - p0[1], uz = p1[2] - p0[2], vx = p2[0] - p0[0], vy = p2[1] - p0[1], vz = p2[2] - p0[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, k = Math.hypot(nx, ny, nz) || 1; nx /= k; ny /= k; nz /= k;
    if (nrm) { nx = nrm[0]; ny = nrm[1]; nz = nrm[2]; }
    this.t(this.v(p0[0], p0[1], p0[2], nx, ny, nz, c), this.v(p1[0], p1[1], p1[2], nx, ny, nz, c), this.v(p2[0], p2[1], p2[2], nx, ny, nz, c));
  };
  // 箱: 底の中心(cx,cy)・底の高さ z0・大きさ sx(ローカルx) sy(ローカルy) sz(高さ)・向き yaw(ラジアン)
  Batch.prototype.box = function (cx, cy, z0, sx, sy, sz, yaw, c, bottom) {
    var co = Math.cos(yaw), si = Math.sin(yaw), z1 = z0 + sz, hx = sx / 2, hy = sy / 2;
    function P(i, j, z) { return [cx + co * i * hx - si * j * hy, cy + si * i * hx + co * j * hy, z]; }
    this.quad(P(-1, -1, z1), P(1, -1, z1), P(1, 1, z1), P(-1, 1, z1), c);
    this.quad(P(-1, -1, z0), P(1, -1, z0), P(1, -1, z1), P(-1, -1, z1), c);
    this.quad(P(1, -1, z0), P(1, 1, z0), P(1, 1, z1), P(1, -1, z1), c);
    this.quad(P(1, 1, z0), P(-1, 1, z0), P(-1, 1, z1), P(1, 1, z1), c);
    this.quad(P(-1, 1, z0), P(-1, -1, z0), P(-1, -1, z1), P(-1, 1, z1), c);
    if (bottom) this.quad(P(-1, 1, z0), P(1, 1, z0), P(1, -1, z0), P(-1, -1, z0), c);
  };
  // 棒(丸い): p0 → p1・半径 r0 → r1・面の数 seg
  Batch.prototype.beam = function (p0, p1, r0, r1, seg, c, caps) {
    var ax = p1[0] - p0[0], ay = p1[1] - p0[1], az = p1[2] - p0[2], L = Math.hypot(ax, ay, az) || 1; ax /= L; ay /= L; az /= L;
    var ux, uy, uz; if (Math.abs(az) < 0.9) { ux = ay; uy = -ax; uz = 0; } else { ux = 0; uy = az; uz = -ay; }
    var k = Math.hypot(ux, uy, uz) || 1; ux /= k; uy /= k; uz /= k;
    var vx = ay * uz - az * uy, vy = az * ux - ax * uz, vz = ax * uy - ay * ux, i, th, dx, dy, dz, A = [], Bq = [];
    for (i = 0; i <= seg; i++) {
      th = i / seg * TAU; dx = ux * Math.cos(th) + vx * Math.sin(th); dy = uy * Math.cos(th) + vy * Math.sin(th); dz = uz * Math.cos(th) + vz * Math.sin(th);
      A.push(this.v(p0[0] + dx * r0, p0[1] + dy * r0, p0[2] + dz * r0, dx, dy, dz, c)); Bq.push(this.v(p1[0] + dx * r1, p1[1] + dy * r1, p1[2] + dz * r1, dx, dy, dz, c));
    }
    for (i = 0; i < seg; i++) { this.t(A[i], A[i + 1], Bq[i + 1]); this.t(A[i], Bq[i + 1], Bq[i]); }
    if (caps) {
      var c0 = this.v(p0[0], p0[1], p0[2], -ax, -ay, -az, c), c1 = this.v(p1[0], p1[1], p1[2], ax, ay, az, c);
      var rp = function (q, r, t) { return [q[0] + (ux * Math.cos(t) + vx * Math.sin(t)) * r, q[1] + (uy * Math.cos(t) + vy * Math.sin(t)) * r, q[2] + (uz * Math.cos(t) + vz * Math.sin(t)) * r]; };
      for (i = 0; i < seg; i++) {
        var th0 = i / seg * TAU, th1 = (i + 1) / seg * TAU;
        var a0 = rp(p0, r0, th0), a1 = rp(p0, r0, th1), b0 = rp(p1, r1, th0), b1 = rp(p1, r1, th1);
        if (caps === 2 || caps === true) { this.t(c0, this.v(a0[0], a0[1], a0[2], -ax, -ay, -az, c), this.v(a1[0], a1[1], a1[2], -ax, -ay, -az, c)); }
        this.t(c1, this.v(b0[0], b0[1], b0[2], ax, ay, az, c), this.v(b1[0], b1[1], b1[2], ax, ay, az, c));
      }
    }
  };
  Batch.prototype.sphere = function (cx, cy, cz, r, sw, sh, c) {
    var rows = [], i, j;
    for (j = 0; j <= sh; j++) {
      var ph = Math.PI * j / sh, row = [];
      for (i = 0; i <= sw; i++) { var th = TAU * i / sw, nx = Math.sin(ph) * Math.cos(th), ny = Math.sin(ph) * Math.sin(th), nz = Math.cos(ph); row.push(this.v(cx + nx * r, cy + ny * r, cz + nz * r, nx, ny, nz, c)); }
      rows.push(row);
    }
    for (j = 0; j < sh; j++) for (i = 0; i < sw; i++) { this.t(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1]); this.t(rows[j][i], rows[j + 1][i + 1], rows[j + 1][i]); }
  };
  Batch.prototype.disc = function (cx, cy, z, r, seg, c) {
    var c0 = this.v(cx, cy, z, 0, 0, 1, c), prev = -1, first = -1;
    for (var i = 0; i <= seg; i++) { var th = i / seg * TAU, id = this.v(cx + Math.cos(th) * r, cy + Math.sin(th) * r, z, 0, 0, 1, c); if (i === 0) first = id; if (prev >= 0) this.t(c0, prev, id); prev = id; }
  };
  Batch.prototype.mesh = function (mat, parent, name) {
    if (!this.I.length) return null;
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.P, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.N, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.C, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.U, 2));
    g.setIndex(this.I); g.computeBoundingSphere();
    var m = new THREE.Mesh(g, mat); m.name = name || ''; m.castShadow = false; m.receiveShadow = false; parent.add(m);
    S.tri += this.I.length / 3; this.P = []; this.N = []; this.C = []; this.U = []; this.I = []; return m; // 2026-12-21 組み立ての材料は もう使わないので捨てる(スマホの記憶のため)
  };

  // ================= 電球(点)をためる =================
  // 種類: 0 = ろうそくのゆらぎ / 1 = 線にそって光が走る / 2 = しずく / 3 = 星(ずっと明るい) / 4 = 息をする / 6 = 火 / 7 = 火の粉(のぼる) /
  //       8 = きらめき(ゆっくり・ランダム・波のように。ときどき十字に光る) / 9 = 波打ち際(海ほたる) / 10 = 光の流れ
  function Layer() { this.p = []; this.c = []; this.i = []; this.d = []; }
  var LY = {};
  function bulb(ly, x, y, z, c, sz, kind, s, d) {
    ly.p.push(x, z, -y); ly.c.push(c[0], c[1], c[2]); ly.i.push(sz, R(), kind || 0, s || 0);
    if (d) ly.d.push(d[0], d[1], d[2], d[3]); else ly.d.push(0, 0, 0, 0);
  }
  function strand(ly, pts, sp, cf, sz, kind, s0) {          // 線(点の列 [x,y,z])に sp m おきに
    var acc = 0, next = 0, n = 0;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], Ls = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      while (next <= acc + Ls) { var t = Ls > 0 ? (next - acc) / Ls : 0; bulb(ly, lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), cf(next, n), sz, kind, (s0 || 0) + next); next += sp; n++; }
      acc += Ls;
    }
  }
  function catenary(a, b, sag, n) {
    var out = []; for (var k = 0; k <= n; k++) { var t = k / n; out.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - sag * 4 * t * (1 - t)]); } return out;
  }
  var C0 = null;          // 色の箱(build で作る)
  function pal() { var u = R(); return u < 0.4 ? C0.gold : (u < 0.7 ? C0.white : (u < 0.92 ? C0.sea : C0.pink)); }
  function palWarm() { return R() < 0.62 ? C0.gold : C0.white; }

  function makeBulbMat() {
    U = { uTime: { value: 0 }, uScale: { value: 800 }, uOn: { value: 0 }, uMinPx: { value: 1.5 }, uMaxPx: { value: 60 }, uBright: { value: 1 },
      uFogC: { value: new THREE.Color(0x0c1530) }, uFogN: { value: 260 }, uFogF: { value: 2200 } };
    return new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uTime, uScale, uOn, uMinPx, uMaxPx, uFogN, uFogF, uBright;',
        'attribute vec3 aCol; attribute vec4 aInf; attribute vec4 aD;',
        'varying vec3 vCol; varying float vA; varying float vFog; varying float vK; varying float vTw;',
        'void main(){',
        '  vec3 p = position; float sz = aInf.x, ph = aInf.y, kd = aInf.z, s = aInf.w, b = 1.0, tw = 0.0;',
        '  if (kd > 9.5) { float f = fract(uTime * aD.w + ph); p += aD.xyz * f; p.y += 0.12 + 0.5 * f + 0.07 * sin(uTime * 1.3 + ph * 30.0); p.x += sin(uTime * 0.9 + ph * 20.0) * 0.12;',
        '    b = 0.95 * smoothstep(0.0, 0.18, f) * smoothstep(1.0, 0.8, f); }',
        '  else if (kd > 8.5) { b = 0.10 + 1.0 * pow(0.5 + 0.5 * sin(p.x * 0.12 - uTime * 0.7 + ph * 1.4), 5.0); b *= 0.75 + 0.25 * sin(uTime * 0.5 + ph * 20.0); }',
        '  else if (kd > 7.5) { float w = 0.5 + 0.5 * sin(dot(p.xz, vec2(0.083, 0.057)) - uTime * 0.30 + ph * 1.9); float fl = pow(max(0.0, sin(uTime * (0.16 + ph * 0.38) + ph * 83.0)), 28.0);',
        '    tw = max(pow(w, 9.0) * 0.85, fl); b = 0.10 + 1.55 * tw; }',
        '  else if (kd > 6.5) { float f = fract(uTime * (0.25 + ph * 0.3) + ph); p.y += f * s; p.x += sin(uTime * 2.0 + ph * 20.0) * 0.4 * f; p.z += cos(uTime * 1.7 + ph * 13.0) * 0.4 * f; b = 1.5 * (1.0 - f) * (1.0 - f); }',
        '  else if (kd > 5.5) b = 0.88 + 0.16 * sin(uTime * 8.0 + ph * 30.0) * sin(uTime * 5.3 + ph * 11.0);',
        '  else if (kd > 3.5) b = 0.6 + 0.4 * sin(uTime * 0.8 + ph * 6.283);',
        '  else if (kd > 2.5) b = 1.0 + 0.12 * sin(uTime * 1.7 + ph * 6.0);',
        '  else if (kd > 1.5) { float f = fract(uTime * 0.4 + ph); b = 0.25 + 1.4 * exp(-pow((s - f * 1.5 + 0.2) * 6.0, 2.0)); }',
        '  else if (kd > 0.5) b = 0.45 + 0.8 * pow(0.5 + 0.5 * sin(s * 0.9 - uTime * 2.2), 4.0);',
        '  else b = 0.74 + 0.2 * sin(uTime * (2.0 + ph * 2.6) + ph * 40.0) + 0.1 * sin(uTime * 7.1 + ph * 13.0);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = max(-mv.z, 0.1);',
        '  float px = sz * uScale / d;',
        '  vA = uOn * clamp(px / uMinPx, 0.35, 1.0) * mix(1.0, 0.55, smoothstep(120.0, 420.0, d));',
        '  float cap = (kd > 9.5 || (kd > 7.5 && kd < 8.5)) ? 0.34 : ((kd > 3.5 && kd < 4.5) ? 0.6 : 1.0);',
        '  gl_PointSize = clamp(px * 3.2 * (1.0 + tw * 1.8), uMinPx, uMaxPx * cap); vK = clamp((gl_PointSize - uMinPx) / (5.0 * uMinPx), 0.0, 1.0); vTw = tw;',
        '  vCol = aCol * b * uBright; vFog = smoothstep(uFogN, uFogF, d) * 0.55;',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogC; varying vec3 vCol; varying float vA; varying float vFog; varying float vK; varying float vTw;',
        'void main(){',
        '  vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;',
        '  float core = exp(-r2 * mix(1.2, 22.0, vK)), halo = exp(-r2 * mix(1.0, 4.5, vK)) * 0.32 * (1.0 - r2);',
        '  float cr = (exp(-abs(q.x) * 20.0) * exp(-abs(q.y) * 2.6) + exp(-abs(q.y) * 20.0) * exp(-abs(q.x) * 2.6)) * vTw * (1.0 - r2);',
        '  vec3 c = vCol * halo + mix(vCol, vec3(1.0), 0.25) * core * 0.95 + mix(vCol, vec3(1.0), 0.5) * cr * 0.85;',
        '  c = mix(c, uFogC * (core + halo + cr), vFog);',
        '  gl_FragColor = vec4(c * vA * 1.25, 1.0);',
        '}'].join('\n')
    });
  }
  var BMAT = null, ASOBI = null;
  function layerPoints(ly, parent, name, c, r, lim) {
    if (!ly.p.length) return null;
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ly.p, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(ly.c, 3));
    g.setAttribute('aInf', new THREE.Float32BufferAttribute(ly.i, 4));
    g.setAttribute('aD', new THREE.Float32BufferAttribute(ly.d, 4));
    g.computeBoundingSphere(); if (g.boundingSphere) g.boundingSphere.radius += 8;
    var pt = new THREE.Points(g, BMAT); pt.name = name; pt.visible = false; pt.renderOrder = 5; pt.frustumCulled = true; parent.add(pt);
    PTS.push(pt); VIS.push({ o: pt, c: c, r: r, lim: lim, pts: true }); S.bulbs += ly.p.length / 3; return pt;
  }

  // ================= ふだん使う色 =================
  function initColors() {
    var K = CFG['色'];
    C0 = { gold: col(K['金']), white: col(K['白']), sea: col(K['海']), seaD: col(K['深い海']), pink: col(K['ピンク']),
      bamboo: col(K['竹']), node: col(K['竹の節']), drift: col(K['流木']), oldw: col(K['古い木']), darkw: col(K['濃い木']) };
  }

  // ================= 竹あかり(切り口・節・穴から光がもれる) =================
  function bamboo(W, GD, x, y, z0, h, r, variant) {
    var seg = 8, slant = r * 1.5, th0 = R() * TAU, i, A = [], T = [], cb = mulc(jit(C0.bamboo, 0.16), 1.15), cd = mulc(cb, 0.8);
    for (i = 0; i <= seg; i++) {
      var th = i / seg * TAU, cx = Math.cos(th), cy = Math.sin(th), zt = z0 + h + slant * Math.cos(th - th0);       // 斜めに切った口
      A.push(W.v(x + cx * r, y + cy * r, z0, cx, cy, 0, cd)); T.push(W.v(x + cx * r, y + cy * r, zt, cx, cy, 0, cb));
    }
    for (i = 0; i < seg; i++) { W.t(A[i], A[i + 1], T[i + 1]); W.t(A[i], T[i + 1], T[i]); }
    var zn = z0 + h * (0.3 + R() * 0.12);                                                                         // 節(ふくらんだ輪)
    W.beam([x, y, zn - 0.025], [x, y, zn + 0.025], r * 1.14, r * 1.14, seg, C0.node);
    // 口: 中が見える(暗い内がわ + 底に あかり)
    var ztop = z0 + h + slant * 0.0, ri = r * 0.78;
    for (i = 0; i < seg; i++) {
      var a0 = i / seg * TAU, a1 = (i + 1) / seg * TAU, za = z0 + h + slant * Math.cos(a0 - th0), zb = z0 + h + slant * Math.cos(a1 - th0);
      W.tri3([x + Math.cos(a0) * ri, y + Math.sin(a0) * ri, za], [x + Math.cos(a1) * ri, y + Math.sin(a1) * ri, zb], [x, y, z0 + h - 0.1], C0.darkw, [0, 0, 1]);
    }
    GD.disc(x, y, z0 + h - 0.09, ri * 0.8, seg, [1.0, 0.7, 0.34]);                                                  // 中の あかり
    // 穴(模様): 表に ごく小さい 光る四角
    var holes = [], n, k;
    if (variant === 0) { for (k = 0; k < 3; k++) for (n = 0; n < 4; n++) holes.push([n / 4 * TAU + k * 0.5, z0 + h * (0.45 + k * 0.17), 0.034, 0.034]); }
    else if (variant === 1) { for (n = 0; n < 6; n++) holes.push([n / 6 * TAU + 0.2, z0 + h * 0.62, 0.022, 0.2 * Math.min(1, h / 1.1)]); }
    else { for (k = 0; k < 2; k++) for (n = 0; n < 5; n++) holes.push([n / 5 * TAU + k * 0.6, z0 + h * (0.5 + k * 0.2), 0.04, 0.04]); }
    for (k = 0; k < holes.length; k++) {
      var q = holes[k], ca = Math.cos(q[0]), sa = Math.sin(q[0]), rr = r + 0.004, tx = -sa, ty = ca, hw = q[2] / 2, hh = q[3] / 2, cz = q[1];
      var cc = [1.0, 0.74, 0.38];
      GD.quad([x + ca * rr - tx * hw, y + sa * rr - ty * hw, cz - hh], [x + ca * rr + tx * hw, y + sa * rr + ty * hw, cz - hh], [x + ca * rr + tx * hw, y + sa * rr + ty * hw, cz + hh], [x + ca * rr - tx * hw, y + sa * rr - ty * hw, cz + hh], cc, null, [ca, sa, 0]);
    }
    S.parts.bamboo = (S.parts.bamboo || 0) + 1;
  }

  // ---------- 流木の飛び石(8かどの丸い板。ふちは ひとまわり濃く) ----------
  function stone(Wb, x, y, z, rx, ry, yaw, c) {
    var n = 8, co = Math.cos(yaw), si = Math.sin(yaw), ring = [], i, top = z + 0.05, cE = mulc(c, 0.72), cC = mulc(c, 1.12);
    var cen = Wb.v(x, y, top, 0, 0, 1, cC);
    for (i = 0; i < n; i++) {
      var th = i / n * TAU + 0.2, k = 0.8 + R() * 0.28, u = Math.cos(th) * rx * k, w = Math.sin(th) * ry * k, px = x + co * u - si * w, py = y + si * u + co * w;
      ring.push([px, py, Wb.v(px, py, top, 0, 0, 1, cE), Wb.v(px, py, z - 0.02, Math.cos(th + yaw), Math.sin(th + yaw), 0, mulc(cE, 0.7))]);
    }
    for (i = 0; i < n; i++) {
      var q = ring[i], q2 = ring[(i + 1) % n];
      Wb.t(cen, q[2], q2[2]); Wb.t(q[2], q[3], q2[3]); Wb.t(q[2], q2[3], q2[2]);
    }
  }

  // ================= 浜みち =================
  function buildPath(G) {
    var C = CFG['道'], len = LN.len, side = C['飾りの横'], dodge = C['よける円'] || [], i, s;
    function dodged(x, y, m) { for (var k = 0; k < dodge.length; k++) if (Math.hypot(x - dodge[k][0], y - dodge[k][1]) < dodge[k][2] + (m || 0)) return true; return false; }
    // 1. 流木の飛び石(角を丸く・色にむら・砂の上に 置いただけ)
    var sp = C['板']['間かく'], nPl = C['板']['枚数'];
    for (s = 1.5; s < len - 1; s += sp) {
      var p = at(s);
      for (var k = 0; k < nPl; k++) {
        var o = (R() - 0.5) * 0.7, tt = (k - (nPl - 1) / 2) * 0.62 + (R() - 0.5) * 0.18, x = p.x + p.nx * o + p.tx * tt, y = p.y + p.ny * o + p.ty * tt;
        if (dodged(x, y, 0.5)) continue;
        var z = hT(x, y); if (z < 0.5) continue;
        stone(G.pb, x, y, z, 0.2 + R() * 0.12, 0.15 + R() * 0.08, Math.atan2(p.ny, p.nx) + (R() - 0.5) * 1.0, jit(mulc(mixc(C0.drift, C0.oldw, 0.05 + R() * 0.4), 0.9), 0.22));
      }
    }
    // 2. 竹あかり(両がわ・左右ずらし)
    var bs = C['竹あかり']['間かく'], bh = C['竹あかり']['高さ'], br = C['竹あかり']['太さ'], sd = 1, nb = 0;
    for (s = 2; s < len - 2; s += bs / 2) {          // 左右 ずらして 2m おき(片がわは 4m おき)
      sd = -sd; nb++;
      if (KARUI && (nb >> 1) % 2) continue;
      var q = at(s), inV = q.x > 12.5 && q.x < 68.5, off = sd * (side + wob(s) * C['うねり'] * (inV ? 0.4 : 1) + (inV ? 0.35 : 0)) + (R() - 0.5) * 0.25;
      var bx = q.x + q.nx * off, by = q.y + q.ny * off, bz = hT(bx, by), tries = 0;
      while (bz < 0.55 && tries++ < 3) { off *= 0.85; bx = q.x + q.nx * off; by = q.y + q.ny * off; bz = hT(bx, by); }
      if (bz < 0.55 || dodged(bx, by, 0.4) || Math.abs(off) < 2.9) continue;
      if (off < 0 && bx > 12.5 && bx < 72) continue;                       // 2026-12-26 デッキの前(砂がわの段の前)には 立てない: どこからでも 上がれるように
      var h = lerp(bh[0], bh[1], R()), v = nb % 3;
      bamboo(G.pb, G.pgd, bx, by, bz - 0.02, h, br, v); BAML.push([bx, by]);
      bulb(LY.path, bx, by, bz + h + 0.06, [1.0, 0.72, 0.36], 0.34, 0, 0);
      bulb(LY.path, bx, by, bz + h * 0.55, [1.0, 0.62, 0.28], 0.6, 0, 0);
      bulb(LY.detail, bx, by, bz + 0.1, mulc([1.0, 0.66, 0.3], 0.5), 1.5, 3, 0);              // 足もとに もれる光(砂のあかるみ)
      addBlock(bx, by, 0.4);                                              // 2026-12-18: 0.14→0.4(竹あかりに ぴったり よれると 目の前に 大きく 写りこむので、近づける 下限を 広げた)
    }
    // 3. 浮き玉の灯台(流木の柱に ガラスの浮き玉)
    var FP = C['灯台'], tops = [], gc = FP['玉の色'].map(col), gi = 0;
    FP['点'].forEach(function (pt, idx) {
      var ss = sAtX(pt[0]), q = at(ss), sg = idx % 2 ? 1 : -1, off = sg * FP['横'], px = q.x + q.nx * off, py = q.y + q.ny * off, pz = hT(px, py), tr = 0;
      while (pz < 0.6 && tr++ < 4) { off *= 0.8; px = q.x + q.nx * off; py = q.y + q.ny * off; pz = hT(px, py); }
      var hh = FP['高さ'], lean = 0.12 * sg;
      var top = [px + q.nx * lean * 3, py + q.ny * lean * 3, pz + hh];
      G.pb.beam([px, py, pz - 0.15], top, 0.11, 0.07, 6, jit(C0.drift, 0.2), true);
      G.pb.beam([top[0] - q.tx * 0.6, top[1] - q.ty * 0.6, top[2] - 0.05], [top[0] + q.tx * 0.6, top[1] + q.ty * 0.6, top[2] - 0.05], 0.035, 0.035, 5, C0.oldw);
      addBlock(px, py, 0.22);
      for (var b = 0; b < 4; b++) {
        var ang = (b * 1.7 + idx) % TAU, rr = 0.55, ah = pz + 3.5 - b * 0.5, bx = px + Math.cos(ang) * rr, by = py + Math.sin(ang) * rr, c = gc[(gi++) % gc.length], br0 = 0.19, bzz = ah - 0.36 - br0;
        G.pb.beam([px, py, ah], [bx, by, ah], 0.022, 0.018, 5, C0.oldw);                                           // 柱から のびる うで
        G.pb.beam([bx, by, ah - 0.01], [bx, by, bzz + br0 + 0.02], 0.012, 0.012, 4, [0.62, 0.5, 0.34]);               // ひもで ぶらさがる
        G.pb.beam([bx, by, bzz + br0 - 0.01], [bx, by, bzz + br0 + 0.09], 0.05, 0.036, 6, C0.oldw);                     // ふたの わっか
        floatBall(G, bx, by, bzz, br0, c);
        bulb(LY.path, bx, by, bzz, mulc(c, 0.8), 0.46, 4, 0);                                                    // 中から光る
        bulb(LY.path, bx - 0.07, by - 0.07, bzz + 0.09, [1, 1, 1], 0.1, 3, 0);                                   // ガラスの てり(白い点)
      }
      bulb(LY.path, top[0], top[1], top[2] + 0.12, C0.gold, 0.3, 8, 0);
      tops.push([top[0], top[1], top[2] - 0.1]);
    });
    for (i = 1; i < tops.length; i++) {         // 柱から柱へ 光のひも(道の上を またぐ)
      var pts = catenary(tops[i - 1], tops[i], 1.0, 14);
      strand(LY.path, pts, 0.5, function (d, n) { return n % 5 === 0 ? C0.white : (n % 7 === 0 ? C0.sea : C0.gold); }, 0.12, 1, 0);
    }
    // 4. ヤシ(幹と葉に電球。大きなツリーは作らない)
    C['ヤシ'].forEach(function (pt, idx) { palm(G, pt[0], pt[1], idx); });
    // 5. 足あとの光 + 光の粒の流れ + 星砂(細かい物)
    var fs = C['足あと']['間かく'], fp = 0;
    for (s = 3; s < len - 3; s += fs) {
      var f = at(s), fo = (fp++ % 2 ? 1 : -1) * 0.3, fx = f.x + f.nx * fo, fy = f.y + f.ny * fo;
      if (dodged(fx, fy, 0.5)) continue;
      var fz = hT(fx, fy); if (fz < 0.5) continue;
      bulb(LY.detail, fx, fy, fz + 0.05, R() < 0.2 ? C0.sea : C0.white, 0.07, 8, 0);
    }
    var fl = C['光の流れ'], ch = fl['長さ'], np = fl['ひとつの区間の粒'] * (KARUI ? 0.5 : 1);
    for (s = 0; s < len - ch; s += ch) {
      var A = at(s), Bq = at(s + ch);
      for (var m = 0; m < np; m++) {
        var lo = (R() * 2 - 1) * 1.35, ax = A.x + A.nx * lo, ay = A.y + A.ny * lo, bx2 = Bq.x + Bq.nx * lo, by2 = Bq.y + Bq.ny * lo, za = hT(ax, ay) + 0.08, zb = hT(bx2, by2) + 0.08;
        if (za < 0.5 || zb < 0.5) continue;
        var cc = R() < 0.62 ? C0.gold : (R() < 0.7 ? C0.white : (R() < 0.7 ? C0.sea : C0.pink));
        bulb(LY.detail, ax, ay, za, cc, 0.06 + R() * 0.06, 10, 0, [bx2 - ax, zb - za, -(by2 - ay), fl['速さ'] * (0.8 + R() * 0.5)]);
      }
    }
    var SS = C['星砂'], nS = SS['数'] * (KARUI ? 0.5 : 1), put = 0, tr2 = 0;
    while (put < nS && tr2++ < nS * 6) {
      var ss2 = R() * len, w = at(ss2), o2 = (R() + R() - 1) * (SS['はば'] + 3), sx = w.x + w.nx * o2, sy = w.y + w.ny * o2, sz2 = hT(sx, sy);
      if (sz2 < 0.5 || sz2 > 2.3 || inDeck(sx, sy) || inDan(sx, sy)) continue;
      var u = R(), cs = u < 0.5 ? C0.white : (u < 0.78 ? C0.gold : (u < 0.94 ? C0.sea : C0.pink));
      bulb(LY.detail, sx, sy, sz2 + 0.03 + R() * 0.06, cs, 0.035 + R() * 0.05, 8, 0); put++;
    }
    // 6. 波打ち際の光(海ほたる): 岸の線にそって
    var nSh = CFG['道']['波打ち際']['数'], x0 = -57, x1 = 77, stp = (x1 - x0) / (nSh / 2);
    for (var xx = x0; xx < x1; xx += stp) {
      var ysh = null;
      for (var yy = -520; yy > -600; yy -= 0.5) { if (hT(xx, yy) < 0.35) { ysh = yy; break; } }
      if (ysh === null) continue;
      bulb(LY.path, xx + (R() - 0.5) * stp, ysh + 0.2 + R() * 0.4, 0.13, R() < 0.8 ? C0.sea : [0.75, 0.93, 1.0], 0.11 + R() * 0.07, 9, 0);
      bulb(LY.path, xx + (R() - 0.5) * stp, ysh - 0.8 - R() * 1.6, 0.1, mixc(C0.sea, C0.seaD, 0.4), 0.1 + R() * 0.07, 9, 0);
    }
    S.parts.planks = Math.round(len / sp) * nPl;
  }

  // ---------- ガラスの浮き玉(色ガラス + ロープの網) ----------
  function floatBall(G, x, y, z, r, c) {
    var GB = G.pg, i, j, rows = [], sw = 10, sh = 7;
    for (j = 0; j <= sh; j++) {          // 上から下へ: 上は明るく 下はこい(中のあかりが たまる感じ)
      var ph = Math.PI * j / sh, row = [], k = 0.62 + 0.48 * (1 - j / sh) * (1 - j / sh) + 0.28 * Math.sin(ph) * 0.4;
      for (i = 0; i <= sw; i++) { var th = TAU * i / sw, nx = Math.sin(ph) * Math.cos(th), ny = Math.sin(ph) * Math.sin(th), nz = Math.cos(ph); row.push(GB.v(x + nx * r, y + ny * r, z + nz * r, nx, ny, nz, mulc(c, 0.62 * k * (0.85 + 0.2 * Math.max(0, nx * -0.5 + ny * -0.5))))); }
      rows.push(row);
    }
    for (j = 0; j < sh; j++) for (i = 0; i < sw; i++) { GB.t(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1]); GB.t(rows[j][i], rows[j + 1][i + 1], rows[j + 1][i]); }
    var rope = [0.66, 0.54, 0.36], rr2 = r * 1.04, m, a0, a1, P0, P1;          // 網: よこ2本の輪 + たて4本
    [0.32, -0.32].forEach(function (lat) {
      var zr = z + lat * r, rad = Math.sqrt(Math.max(0, rr2 * rr2 - (lat * r) * (lat * r)));
      for (m = 0; m < 8; m++) { a0 = m / 8 * TAU; a1 = (m + 1) / 8 * TAU; G.pb.beam([x + Math.cos(a0) * rad, y + Math.sin(a0) * rad, zr], [x + Math.cos(a1) * rad, y + Math.sin(a1) * rad, zr], 0.0065, 0.0065, 3, rope); }
    });
    for (m = 0; m < 4; m++) {
      a0 = m / 4 * TAU + 0.4;
      for (j = 0; j < 4; j++) {
        var t0 = -0.5 * Math.PI + j / 4 * Math.PI, t1 = -0.5 * Math.PI + (j + 1) / 4 * Math.PI;
        P0 = [x + Math.cos(a0) * Math.cos(t0) * rr2, y + Math.sin(a0) * Math.cos(t0) * rr2, z + Math.sin(t0) * rr2]; P1 = [x + Math.cos(a0) * Math.cos(t1) * rr2, y + Math.sin(a0) * Math.cos(t1) * rr2, z + Math.sin(t1) * rr2];
        G.pb.beam(P0, P1, 0.0065, 0.0065, 3, rope);
      }
    }
  }

  // ---------- ヤシ ----------
  function palm(G, x, y, idx) {
    var z0 = hT(x, y); if (z0 < 0.5) return;
    var h = 6.2 + R() * 1.2, lean = [(R() - 0.5) * 2.2, (R() - 0.5) * 2.2], pts = [], k, n = 6;
    for (k = 0; k <= n; k++) { var t = k / n; pts.push([x + lean[0] * t * t, y + lean[1] * t * t, z0 + h * t]); }
    var cb = jit(mixc(C0.drift, C0.oldw, 0.5), 0.15);
    for (k = 1; k <= n; k++) G.pw.beam(pts[k - 1], pts[k], lerp(0.3, 0.16, (k - 1) / n), lerp(0.3, 0.16, k / n), 6, jit(cb, 0.12));
    addBlock(x, y, 0.3);
    var top = pts[n], nf = 9, green = [mixc([0.06, 0.2, 0.12], [0.1, 0.28, 0.18], R()), mixc([0.08, 0.24, 0.16], [0.13, 0.32, 0.2], R())];
    for (var f = 0; f < nf; f++) {
      var a = f / nf * TAU + R() * 0.3, L = 3.1 + R() * 0.9, dx = Math.cos(a), dy = Math.sin(a), prev = null, spine = [];
      for (k = 0; k <= 5; k++) {
        var t2 = k / 5, px = top[0] + dx * L * t2, py = top[1] + dy * L * t2, pz = top[2] + 0.5 * Math.sin(Math.PI * t2 * 0.8) * L * 0.4 - L * 0.55 * t2 * t2, wd = 0.62 * Math.pow(Math.sin(Math.PI * (0.12 + 0.88 * t2)), 0.6) * (1 - t2 * 0.2);
        var cur = [[px - dy * wd, py + dx * wd, pz - 0.05], [px + dy * wd, py - dx * wd, pz - 0.05]]; spine.push([px, py, pz]);
        if (prev) G.pc.quad(prev[0], prev[1], cur[1], cur[0], jit(green[f % 2], 0.25));
        prev = cur;
      }
      for (k = 1; k <= 4; k++) bulb(LY.path, spine[k][0], spine[k][1], spine[k][2] + 0.04, palWarm(), 0.1, k === 4 ? 8 : 1, k * 0.6);
    }
    var sp2 = [], tt;
    for (k = 0; k <= 28; k++) { tt = k / 28; var ang2 = tt * 11; sp2.push([lerp(pts[0][0], top[0], tt * tt) + Math.cos(ang2) * 0.35, lerp(pts[0][1], top[1], tt * tt) + Math.sin(ang2) * 0.35, z0 + 0.5 + (h - 0.7) * tt]); }
    strand(LY.path, sp2, 0.4, function () { return R() < 0.7 ? C0.gold : C0.white; }, 0.1, 1, idx * 3);
    bulb(LY.path, top[0], top[1], top[2] + 0.45, C0.white, 0.3, 8, 0);
    S.parts.palms = (S.parts.palms || 0) + 1;
  }

  // ---------- 光の門(木の柱2本 + 光のアーチ + 看板) ----------
  function gate(G, gx, gy, ang, width, height, signKey, drip, signW, signH) {
    var nx = -Math.sin(ang), ny = Math.cos(ang), ax = Math.cos(ang), ay = Math.sin(ang), lp = [gx + nx * width / 2, gy + ny * width / 2], rp = [gx - nx * width / 2, gy - ny * width / 2];
    var zl = hT(lp[0], lp[1]), zr = hT(rp[0], rp[1]), zc = Math.max(zl, zr);
    [lp, rp].forEach(function (p, j) {
      var z0 = j ? zr : zl;
      G.pw.beam([p[0], p[1], Math.min(z0, zc) - 0.3], [p[0], p[1], zc + height], 0.2, 0.15, 7, jit(C0.drift, 0.15), true);
      G.pw.box(p[0], p[1], Math.min(z0, zc) - 0.3, 0.7, 0.7, 0.6, ang, C0.oldw);
      addBlock(p[0], p[1], 0.38);
      bulb(LY.venue, p[0], p[1], zc + height + 0.2, C0.gold, 0.4, 8, 0);
    });
    G.pw.beam([lp[0], lp[1], zc + height - 0.2], [rp[0], rp[1], zc + height - 0.2], 0.12, 0.12, 6, C0.oldw, true);
    var arcA = [], arcB = [], k;
    for (k = 0; k <= 40; k++) { var t = k / 40, u = Math.cos(Math.PI * t) * width / 2, hz = Math.sin(Math.PI * t); arcA.push([gx + nx * u, gy + ny * u, zc + height - 0.2 + hz * 0.95]); arcB.push([gx + nx * u * 0.98, gy + ny * u * 0.98, zc + height - 0.55 + hz * 0.7]); }
    strand(LY.venue, arcA, 0.3, function (d, n) { return n % 4 === 0 ? C0.white : C0.gold; }, 0.13, 1, 0);
    strand(LY.venue, arcB, 0.42, function (d, n) { return n % 3 === 0 ? C0.sea : C0.white; }, 0.1, 8, 0);
    if (drip) {                                  // 光のしずくが たれる
      for (k = 0; k <= 22; k++) {
        var tt = k / 22, uu = Math.cos(Math.PI * tt) * (width / 2 - 0.1), zt = zc + height - 0.2 + Math.sin(Math.PI * tt) * 0.95, ph = R(), nd = 4 + (k % 3);
        for (var d = 0; d < nd; d++) bulb(LY.venue, gx + nx * uu, gy + ny * uu, zt - 0.2 - d * 0.22, d === nd - 1 ? C0.white : C0.gold, 0.07, 2, d / (nd - 1));
      }
    }
    if (signKey) {                                // 看板(表と裏)
      var sw = signW || width * 0.8, sh = signH || 1.0, zs = zc + height - 0.55 - sh;
      [1, -1].forEach(function (sd) {          // sd=+1: 進む向きにむく面 / -1: こちらにむく面(見る人から 左=+n・右=-n)
        var cx = gx + ax * 0.09 * sd, cy = gy + ay * 0.09 * sd, hn = sw / 2 * (sd > 0 ? 1 : -1);
        addSign(signKey, [cx - nx * hn, cy - ny * hn, zs], [cx + nx * hn, cy + ny * hn, zs], sh, [ax * sd, ay * sd, 0]);
      });
      [[-1, 1], [1, 1]].forEach(function (q) { var px = gx + nx * q[0] * sw / 2, py = gy + ny * q[0] * sw / 2; G.pw.beam([px, py, zs + sh + 0.05], [px, py, zc + height - 0.2], 0.012, 0.012, 3, C0.oldw); });
    }
  }

  // ---------- 看板の絵(1まいの絵に まとめる) ----------
  var ATLAS = null, BENCHL = [], SHEETL = [], AUD = null;
  function makeAtlas(list) {
    var CW = 256, CH = 64, cols = 4, cv = document.createElement('canvas'); cv.width = 1024; cv.height = 768;
    var g = cv.getContext('2d'), x = 0, y = 0, uvs = {};
    g.fillStyle = '#1b2538'; g.fillRect(0, 0, 1024, 768);
    list.forEach(function (it) {
      var w = (it.w || 1) * CW; if (x + w > 1024) { x = 0; y += CH; }
      g.fillStyle = it.bg; g.fillRect(x + 2, y + 2, w - 4, CH - 4);
      g.strokeStyle = it.fg; g.globalAlpha = 0.55; g.lineWidth = 2; g.strokeRect(x + 5, y + 5, w - 10, CH - 10); g.globalAlpha = 1;
      var fs = 40, FF = it.serif ? 'Georgia,"Times New Roman","Hiragino Mincho ProN",serif' : '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif'; g.font = '700 ' + fs + 'px ' + FF; g.textAlign = 'center'; g.textBaseline = 'middle';
      while (g.measureText(it.t).width > w - 24 && fs > 14) { fs -= 2; g.font = '700 ' + fs + 'px ' + FF; }
      g.fillStyle = it.fg; g.fillText(it.t, x + w / 2, y + CH / 2 + 2);
      uvs[it.k] = [x / 1024, 1 - (y + CH) / 768, (x + w) / 1024, 1 - y / 768, w / CH];
      x += w;
    });
    var tex = new THREE.CanvasTexture(cv); tex.anisotropy = 4; if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace; tex.userData.moyou = false;      // 掲示板は 毎秒 描きかえる(模様係に あずけない)
    uvs['board'] = [0, 0, 0.5, 256 / 768, 2];                  // 掲示板は 下の 512x256(毎秒 書きかえる)
    ATLAS = { tex: tex, uv: uvs, g: g };
  }
  var SIGNB = null;
  function addSign(key, a, b, h, nrm) {       // a→b = 看板の下の辺(左から右・見る人から見て)。h = 高さ
    var u = ATLAS.uv[key]; if (!u) return;
    SIGNB.quad([a[0], a[1], a[2]], [b[0], b[1], b[2]], [b[0], b[1], b[2] + h], [a[0], a[1], a[2] + h], [1, 1, 1], [u[0], u[1], u[2], u[3]], nrm);
  }

  // ================= 通れない物 =================
  var BL = {}, BX0 = -70, BY0 = -600, CELL = 4;
  function bkey(i, j) { return i * 1000 + j; }
  function put(o, x0, y0, x1, y1) {
    var i0 = Math.floor((x0 - BX0) / CELL), i1 = Math.floor((x1 - BX0) / CELL), j0 = Math.floor((y0 - BY0) / CELL), j1 = Math.floor((y1 - BY0) / CELL);
    for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) { var k = bkey(i, j); (BL[k] = BL[k] || []).push(o); }
    S.blockers++;
  }
  function addBlock(x, y, r) { put({ t: 0, x: x, y: y, r: r }, x - r, y - r, x + r, y + r); }
  function addRect(cx, cy, hw, hd, yaw, m) {
    m = m || 0; var co = Math.cos(yaw), si = Math.sin(yaw), ex = Math.abs(co) * hw + Math.abs(si) * hd + m, ey = Math.abs(si) * hw + Math.abs(co) * hd + m;
    put({ t: 1, x: cx, y: cy, hw: hw + m, hd: hd + m, co: co, si: si }, cx - ex, cy - ey, cx + ex, cy + ey);
  }
  function addSeg(x0, y0, x1, y1, r) { put({ t: 2, x0: x0, y0: y0, x1: x1, y1: y1, r: r }, Math.min(x0, x1) - r, Math.min(y0, y1) - r, Math.max(x0, x1) + r, Math.max(y0, y1) + r); }
  var XBLOCK = null;          // あそび(hamabe_asobi.js)の 通れない所(特等席: スタンプが たまるまで 入れない)
  function blockedAt(x, y) {
    if (XBLOCK && XBLOCK(x, y)) return true;
    var L = BL[bkey(Math.floor((x - BX0) / CELL), Math.floor((y - BY0) / CELL))]; if (!L) return false;
    for (var i = 0; i < L.length; i++) {
      var o = L[i];
      if (o.t === 0) { if ((x - o.x) * (x - o.x) + (y - o.y) * (y - o.y) < o.r * o.r) return true; }
      else if (o.t === 1) { var dx = x - o.x, dy = y - o.y, lx = dx * o.co + dy * o.si, ly = -dx * o.si + dy * o.co; if (Math.abs(lx) < o.hw && Math.abs(ly) < o.hd) return true; }
      else { var vx = o.x1 - o.x0, vy = o.y1 - o.y0, t = clamp(((x - o.x0) * vx + (y - o.y0) * vy) / (vx * vx + vy * vy || 1), 0, 1), px = o.x0 + vx * t - x, py = o.y0 + vy * t - y; if (px * px + py * py < o.r * o.r) return true; }
    }
    return false;
  }
  var DECK = null, STAGE = null, DECKL = [], BAML = [], FLAMEP = [], FLM = null;
  function inPoly(P, x, y) {
    var c = false;
    for (var i = 0, j = P.length - 1; i < P.length; j = i++) { if (((P[i][1] > y) !== (P[j][1] > y)) && (x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0])) c = !c; }
    return c;
  }
  function inDeck(x, y) { return !!DECK && x > DECK.bb[0] && x < DECK.bb[2] && y > DECK.bb[1] && y < DECK.bb[3] && inPoly(DECK.P, x, y); }
  var DAN = null;              // 砂がわの 広い段 { P: 形, z: 高さ, bb }(2026-12-26 ノブさん「どこからでも登れるように 段を1つ」)
  function inDan(x, y) { return !!DAN && x > DAN.bb[0] && x < DAN.bb[2] && y > DAN.bb[1] && y < DAN.bb[3] && inPoly(DAN.P, x, y); }
  function walk(x, y) {
    if (!READY || x < -62 || x > 82 || y < -585 || y > -520) return null;
    if (blockedAt(x, y)) return false;
    if (inDeck(x, y) || inDan(x, y)) return true;
    return null;
  }
  function ground(x, y) {
    if (!READY || !DECK) return null;
    if (!inDeck(x, y)) return inDan(x, y) ? Math.max(DAN.z, hT(x, y) + 0.05) : null;
    if (STAGE && Math.hypot(x - STAGE.x, y - STAGE.y) < STAGE.r) return DECK_Z + STAGE.h;
    return Math.max(DECK_Z, hT(x, y) + 0.05);
  }
  function noTree(x, y) { return x > 8 && x < 72 && y > -575 && y < -523 || x > 6 && x < 74 && y >= -523 && y < -488 || x > -1 && x <= 8 && y > -562 && y < -549; }   // 2026-12-19: 願いの花火の台(5,-555)のまわりも   // 2026-12-18: 屋台の すぐ うしろに 大きな木(うす緑の円すい)が ぬっと出ていたので、屋台の北 35m まで 木を 置かない

  // ================= 会場 =================
  function polyXs(P, y) {
    var xs = [], n = P.length;
    for (var i = 0; i < n; i++) { var a = P[i], b = P[(i + 1) % n]; if ((a[1] <= y && b[1] > y) || (b[1] <= y && a[1] > y)) xs.push(a[0] + (y - a[1]) / (b[1] - a[1]) * (b[0] - a[0])); }
    xs.sort(function (p, q) { return p - q; }); return xs;
  }
  function buildDeck(G) {
    var D = CFG['会場']['デッキ'], P = D['点'], n = P.length, zt = DECK_Z, i, k;
    var bb = [1e9, 1e9, -1e9, -1e9]; P.forEach(function (p) { bb[0] = Math.min(bb[0], p[0]); bb[1] = Math.min(bb[1], p[1]); bb[2] = Math.max(bb[2], p[0]); bb[3] = Math.max(bb[3], p[1]); });
    DECK = { P: P, bb: bb };
    if (D['段']) {               // 砂がわの段の 形(絵は buildDan)。砂の灯りなどが 段の下に もぐらないよう 先に決める
      var dP = D['段']['外'].concat(D['段']['内'].slice().reverse()), db = [1e9, 1e9, -1e9, -1e9];
      dP.forEach(function (p) { db[0] = Math.min(db[0], p[0]); db[1] = Math.min(db[1], p[1]); db[2] = Math.max(db[2], p[0]); db[3] = Math.max(db[3], p[1]); });
      DAN = { P: dP, z: D['段']['高さ'], bb: db };
    }
    // 床板(東西にのびる板。目地=板のすきま・つぎ目・1枚ごとに色をかえる。したに 暗い下地)
    var y0 = bb[1], pc = 0, baseC = [0.07, 0.05, 0.04];
    for (var yy = y0; yy < bb[3] - 0.01; yy += 0.9) {
      var ya = yy + 0.001, yb = Math.min(bb[3], yy + 0.9) - 0.001, xa = polyXs(P, ya), xb = polyXs(P, yb), xm = polyXs(P, (ya + yb) / 2), pairs = [];
      if (xa.length === xb.length && xa.length >= 2) { for (k = 0; k + 1 < xa.length; k += 2) pairs.push([xa[k], xa[k + 1], xb[k], xb[k + 1]]); }
      else { for (k = 0; k + 1 < xm.length; k += 2) pairs.push([xm[k], xm[k + 1], xm[k], xm[k + 1]]); }
      pc++;
      pairs.forEach(function (q) {
        G.vw.quad([q[0], ya, zt - 0.045], [q[1], ya, zt - 0.045], [q[3], yb, zt - 0.045], [q[2], yb, zt - 0.045], baseC, null, [0, 0, 1]);
        var tx = 0, L0 = Math.max(q[1] - q[0], q[3] - q[2]);
        while (tx < L0 - 0.05) {                                       // 板のつぎ目: 2.2〜4.8m ごと(つぎ目ごとに すこし 色がかわる)
          var pl = Math.min(L0 - tx, 2.2 + R() * 2.6), f0 = tx / L0, f1 = (tx + pl) / L0, g0 = 0.012, ga = 0.03, gb = 0.03;
          var c = jit(mixc(C0.drift, C0.oldw, 0.25 + R() * 0.55), 0.2);
          var ya2 = ya + ga, yb2 = yb - gb, e0 = Math.min(0.999, f0 + g0 / L0), e1 = f1 - g0 / L0;
          G.vw.quad([lerp(q[0], q[1], e0), ya2, zt], [lerp(q[0], q[1], e1), ya2, zt], [lerp(q[2], q[3], e1), yb2, zt], [lerp(q[2], q[3], e0), yb2, zt], c, null, [0, 0, 1]);
          tx += pl;
        }
      });
    }
    // ふちの板(下がわ)と杭
    var perim = 0, inward = [];
    for (i = 0; i < n; i++) {
      var a = P[i], b = P[(i + 1) % n], L = Math.hypot(b[0] - a[0], b[1] - a[1]), ex = (b[0] - a[0]) / L, ey = (b[1] - a[1]) / L, nx = ey, ny = -ex;
      if (!inPoly(P, (a[0] + b[0]) / 2 + nx * 0.4, (a[1] + b[1]) / 2 + ny * 0.4)) { nx = -nx; ny = -ny; }        // 内向き
      inward.push([nx, ny]);
      G.vw.quad([a[0], a[1], zt - 0.75], [b[0], b[1], zt - 0.75], [b[0], b[1], zt], [a[0], a[1], zt], mulc(C0.oldw, 0.85), null, [-nx, -ny, 0]);
      G.vw.box((a[0] + b[0]) / 2 - nx * 0.04, (a[1] + b[1]) / 2 - ny * 0.04, zt - 0.02, L + 0.1, 0.3, 0.17, Math.atan2(ey, ex), mulc(C0.darkw, 1.15));        // ふちの 厚い板(ひさし)
      var np = Math.max(1, Math.round(L / D['杭の間かく']));
      for (k = 0; k < np; k++) {
        var t = k / np, px = a[0] + (b[0] - a[0]) * t, py = a[1] + (b[1] - a[1]) * t, pz = hT(px, py);
        if (pz > zt - 0.5) continue;
        G.vw.beam([px, py, pz - 0.5], [px, py, zt - 0.05], 0.17, 0.17, 6, jit(C0.darkw, 0.2));
      }
      perim += L;
    }
    // 手すり(海がわの辺だけ・内がわに少し)
    var rng = D['手すりの範囲'], railPts = [];
    for (i = rng[0]; i < rng[1]; i++) {
      var a2 = P[i], b2 = P[i + 1], L2 = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]), nr = inward[i], np2 = Math.max(1, Math.round(L2 / 2));
      for (k = 0; k <= np2; k++) { var t2 = k / np2; railPts.push([a2[0] + (b2[0] - a2[0]) * t2 + nr[0] * 0.2, a2[1] + (b2[1] - a2[1]) * t2 + nr[1] * 0.2]); }
    }
    for (i = 0; i < railPts.length; i++) {
      var rp = railPts[i], rz = zt;
      G.vw.box(rp[0], rp[1], rz, 0.09, 0.09, 1.0, 0, C0.oldw);
      G.vg.sphere(rp[0], rp[1], rz + 1.12, 0.1, 5, 3, [1.0, 0.86, 0.55]);
      bulb(LY.venue, rp[0], rp[1], rz + 1.14, i % 5 === 0 ? C0.pink : (i % 2 ? C0.gold : C0.white), 0.32, 4, 0);
      if (i) {
        var pp = railPts[i - 1]; G.vw.beam([pp[0], pp[1], rz + 1.0], [rp[0], rp[1], rz + 1.0], 0.025, 0.025, 4, C0.drift); G.vw.beam([pp[0], pp[1], rz + 0.55], [rp[0], rp[1], rz + 0.55], 0.02, 0.02, 4, C0.drift);
        strand(LY.venue, catenary([pp[0], pp[1], rz + 1.22], [rp[0], rp[1], rz + 1.22], 0.16, 6), 0.32, function (d, n) { return n % 4 === 0 ? C0.white : (n % 7 === 0 ? C0.sea : C0.gold); }, 0.1, 8, i * 2);      // 手すりの 光のひも(またたく)
      }
    }
    // ベンチ
    var by = D['ベンチのy'], bxr = D['ベンチのx'], blen = D['ベンチの長さ'], bgap = D['ベンチの間'];
    by.forEach(function (yb, r) {
      for (var xb = bxr[0]; xb + blen <= bxr[1] + 0.01; xb += blen + bgap) {
        var cx = xb + blen / 2;
        if (!inDeck(cx - blen / 2, yb - 0.3) || !inDeck(cx + blen / 2, yb - 0.3)) continue;
        // 板の目と 丸み: 座面は 細い板4枚(ほんの少し色ちがい)・背もたれは 3枚の横板・脚とひじかけは 丸い棒(角ばった箱をやめた 2026-12-18)
        for (var pl = 0; pl < 4; pl++) { var pc = jit(C0.drift, 0.16); G.vw.box(cx, yb - 0.215 + pl * 0.145, zt + 0.40, blen, 0.125, 0.05, 0, pc); }
        for (var sl = 0; sl < 3; sl++) G.vw.box(cx, yb + 0.3, zt + 0.55 + sl * 0.15, blen - 0.1, 0.04, 0.12, 0, jit(C0.drift, 0.14));
        [-1, 1].forEach(function (sd) {
          var lx = cx + sd * (blen / 2 - 0.22);
          G.vw.beam([lx, yb - 0.17, zt + 0.4], [lx + sd * 0.03, yb - 0.2, zt], 0.045, 0.04, 7, C0.darkw, true); G.vw.beam([lx, yb + 0.2, zt + 0.4], [lx + sd * 0.03, yb + 0.24, zt], 0.045, 0.04, 7, C0.darkw, true);
          G.vw.beam([lx, yb + 0.29, zt + 0.42], [lx, yb + 0.31, zt + 1.0], 0.04, 0.04, 7, C0.darkw, true);
          G.vw.beam([lx, yb - 0.24, zt + 0.66], [lx, yb + 0.3, zt + 0.7], 0.035, 0.035, 7, C0.oldw, true);                     // ひじかけ(丸い棒)
          G.vw.beam([lx, yb - 0.24, zt + 0.42], [lx, yb - 0.24, zt + 0.66], 0.03, 0.03, 6, C0.darkw, true);
        });
        G.vw.beam([cx - blen / 2 + 0.3, yb, zt + 0.12], [cx + blen / 2 - 0.3, yb, zt + 0.12], 0.025, 0.025, 6, C0.darkw, true);
        addRect(cx, yb, blen / 2, 0.3, 0, 0); BENCHL.push([cx, yb, blen]);
      }
    });
    // 小さなランタン(通路に ぽつぽつ。まわりの板が ほんのり あたたかくなる)
    DECKL = [];
    [[-558.8, [25, 33, 41, 49, 57]], [-562.8, [29, 37, 45, 53]], [-554.6, [30, 50]]].forEach(function (row) {
      row[1].forEach(function (lx) {
        if (!inDeck(lx - 0.4, row[0]) || !inDeck(lx + 0.4, row[0])) return;
        G.vg.beam([lx, row[0], zt + 0.02], [lx, row[0], zt + 0.34], 0.1, 0.1, 6, [1.0, 0.72, 0.38], true);
        G.vw.beam([lx, row[0], zt + 0.34], [lx, row[0], zt + 0.4], 0.12, 0.05, 6, C0.darkw, true); G.vw.box(lx, row[0], zt, 0.26, 0.26, 0.03, 0, C0.darkw);
        bulb(LY.venue, lx, row[0], zt + 0.22, [1.0, 0.7, 0.34], 0.55, 0, 0);
        addBlock(lx, row[0], 0.16); DECKL.push([lx, row[0], 1.0]);
      });
    });
    for (i = 0; i < railPts.length; i += 2) DECKL.push([railPts[i][0], railPts[i][1], 0.55]);
    S.parts.deckArea = Math.round((bb[2] - bb[0]) * (bb[3] - bb[1]));
  }

  function buildStage(G) {
    var T = CFG['会場']['ステージ'], x = T['位置'][0], y = T['位置'][1], r = T['半径'], h = T['高さ'], zt = DECK_Z;
    STAGE = { x: x, y: y, r: r, h: h };
    G.vw.beam([x, y, zt], [x, y, zt + h], r, r, 20, C0.drift, true);
    G.vw.beam([x, y, zt + h - 0.01], [x, y, zt + h], r + 0.12, r + 0.12, 20, C0.oldw, true);
    G.vw.beam([x, y, zt + h], [x, y, zt + h + 0.02], r - 0.2, r - 0.2, 20, jit(C0.oldw, 0.05), true);
    var k, zr = zt + h;
    for (k = 0; k < 4; k++) {
      var a = k * Math.PI / 2 + Math.PI / 4, px = x + Math.cos(a) * (r - 0.35), py = y + Math.sin(a) * (r - 0.35);
      G.vm.beam([px, py, zr], [px, py, zr + 3.6], 0.07, 0.06, 6, [0.55, 0.52, 0.5]);
      addBlock(px, py, 0.2);
    }
    // 屋根(金と白のくさび)
    var seg = 12, cp = [x, y, zr + 5.0];
    for (k = 0; k < seg; k++) {
      var a0 = k / seg * TAU, a1 = (k + 1) / seg * TAU, rr = r + 0.6;
      G.vc.tri3([x + Math.cos(a0) * rr, y + Math.sin(a0) * rr, zr + 3.6], [x + Math.cos(a1) * rr, y + Math.sin(a1) * rr, zr + 3.6], cp, k % 2 ? C0.white : mixc(C0.gold, [0.9, 0.7, 0.4], 0.3));
    }
    var ring = [];
    for (k = 0; k <= 36; k++) { var aa = k / 36 * TAU; ring.push([x + Math.cos(aa) * (r + 0.6), y + Math.sin(aa) * (r + 0.6), zr + 3.55]); }
    strand(LY.venue, ring, 0.3, function (d, n) { return n % 3 === 0 ? C0.white : C0.gold; }, 0.12, 8, 0);
    bulb(LY.venue, x, y, zr + 5.15, C0.white, 0.45, 8, 0);
    for (k = 0; k < seg; k++) {                                       // ひさしの ふちから たれる 電球のしずく
      var ad = k / seg * TAU, dxp = x + Math.cos(ad) * (r + 0.6), dyp = y + Math.sin(ad) * (r + 0.6);
      for (var dd = 0; dd < 3; dd++) bulb(LY.venue, dxp, dyp, zr + 3.45 - dd * 0.2, dd === 2 ? C0.white : C0.gold, 0.08, 2, dd / 2);
    }
    for (k = 0; k < 3; k++) { var ab = k * TAU / 3 + 0.4; G.vg.sphere(x + Math.cos(ab) * 1.2, y + Math.sin(ab) * 1.2, zr + 3.35, 0.16, 6, 4, [1, 0.85, 0.55]); bulb(LY.venue, x + Math.cos(ab) * 1.2, y + Math.sin(ab) * 1.2, zr + 3.35, C0.gold, 0.6, 0, 0); }
    S.parts.stage = 1;
  }

  // ================= ビーチサイドの 冬の屋台(今風の海の家: 焼杉+流木色の板・ゆるい片流れの屋根。店の床は 前の砂から 2段 上・お客さんは 砂浜に立って買う 2026-12-19) =================
  var STALLCREW = [], DAYM = null;
  // 屋根の模様(2026-12-18 第6ラウンド): 板金の たてぶきの 1枚ずつの色むら+つなぎめのすじ+あて板(さび・雨のあと)+ふちの木。のっぺりを やめる
  function roofDress(WV, rx0, rx1, yfr, yb2, zf, zb, t, sd) {
    var rr = mulberry(sd), n = Math.max(4, Math.round((rx1 - rx0) / 0.5)), i, W2 = (rx1 - rx0) / n;
    function zAt(y) { return zf + t + (y - yfr) / (yb2 - yfr) * (zb - zf); }
    function pn(xa, xb, ya, yb, col, off) { WV.quad([xa, ya, zAt(ya) + off], [xb, ya, zAt(ya) + off], [xb, yb, zAt(yb) + off], [xa, yb, zAt(yb) + off], col); }
    for (i = 0; i < n; i++) { var f = 1 + (rr() - 0.5) * 0.5, wm = rr() * 0.05; pn(rx0 + i * W2, rx0 + (i + 1) * W2, yfr, yb2, [0.22 * f + wm, 0.215 * f + wm * 0.5, 0.235 * f], 0); }
    for (i = 0; i <= n; i++) { var xr = rx0 + i * W2; pn(xr - 0.014, xr + 0.014, yfr, yb2, [0.36, 0.36, 0.39], 0.02); }
    for (i = 0; i < 9; i++) { var pw = 0.35 + rr() * 0.9, ph = 0.35 + rr() * 1.1, px = rx0 + 0.1 + rr() * (rx1 - rx0 - pw - 0.2), py = yfr + 0.1 + rr() * (yb2 - yfr - ph - 0.2), k2 = rr(); pn(px, px + pw, py, py + ph, k2 < 0.45 ? [0.245, 0.222, 0.217] : (k2 < 0.8 ? [0.2, 0.197, 0.217] : [0.25, 0.247, 0.272]), 0.012); }
    pn(rx0, rx0 + 0.1, yfr, yb2, [0.5, 0.36, 0.22], 0.03); pn(rx1 - 0.1, rx1, yfr, yb2, [0.5, 0.36, 0.22], 0.03); pn(rx0, rx1, yb2 - 0.16, yb2, [0.46, 0.33, 0.2], 0.03);
    for (i = 0; i < 4; i++) { var bx = rx0 + (i + 0.5) * (rx1 - rx0) / 4; pn(bx - 0.03, bx + 0.03, yfr + 0.05, yb2 - 0.2, [0.12, 0.11, 0.12], 0.016); }
  }
  function lin(c) { return [Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2)]; }          // 見た目の色(0〜1)→ 光の計算に使う色
  function linB(B) {                                   // 色を「見た目の色」で書けるようにした 包み(屋台用)
    return {
      quad: function (a, b, c, d, col, uv, n) { B.quad(a, b, c, d, lin(col), uv, n); }, tri3: function (a, b, c, col, n) { B.tri3(a, b, c, lin(col), n); },
      box: function (x, y, z, sx, sy, sz, yaw, col, bt) { B.box(x, y, z, sx, sy, sz, yaw, lin(col), bt); }, beam: function (a, b, r0, r1, seg, col, caps) { B.beam(a, b, r0, r1, seg, lin(col), caps); },
      sphere: function (x, y, z, r, sw, sh, col) { B.sphere(x, y, z, r, sw, sh, lin(col)); }, disc: function (x, y, z, r, seg, col) { B.disc(x, y, z, r, seg, lin(col)); }
    };
  }
  function buildStalls(G) {
    var Z = CFG['会場']['屋台'], shops = Z['店'], W = Z['幅'], dy = Z['y'], D = dy[1] - dy[0], yc = (dy[0] + dy[1]) / 2, plat = Z['台の高さ'];
    var r = mulberry(8821), WV = linB(G.vw), CV = linB(G.vc), GV = linB(G.vg), SV = linB(G.vs);                  // 屋台ごとのゆらぎは 専用の乱数(ほかの 光や木に 影響させない)
    var T = (window.OBRA_TABEMONO && G.fd) ? window.OBRA_TABEMONO(G.fd, lin, G.vs) : null;            // 2026-12-20 食べ物は tabemono.js(なければ 前の 簡単な形)
    var CH = [0.26, 0.22, 0.2], CH2 = [0.34, 0.29, 0.26], DW = [0.80, 0.74, 0.64], OAK = [0.68, 0.49, 0.31], STEEL = [0.55, 0.58, 0.62], COP = [0.72, 0.42, 0.25], ICE = [0.80, 0.92, 0.98], GLS = [0.8, 0.92, 0.97];
    var WOOL = [[0.66, 0.2, 0.17], [0.2, 0.36, 0.44], [0.84, 0.68, 0.42], [0.36, 0.42, 0.32], [0.9, 0.86, 0.78]];
    function tone(c, k) { var f = 1 + (r() - 0.5) * k; return [c[0] * f, c[1] * f, c[2] * f]; }
    function blanket(x, y, z, rr, c) {                                // スツールのひざかけ: 座面にかぶせて 前へ 布のように たれる(9枚の細い布を 弓なりに・長さと ふくらみを ばらして・すそに 白っぽい しま)
      var NS = 9, i, hemc = [0.93, 0.9, 0.82];
      CV.disc(x, y, z + 0.004, rr * 1.04, 12, mulc(c, 1.04)); CV.disc(x - rr * 0.2, y + rr * 0.1, z + 0.012, rr * 0.5, 8, mulc(c, 0.93));            // 座面(かぶせた布・ふくらみ)
      for (i = 0; i < NS; i++) {
        var a0 = (i / NS - 0.5) * 2.3 - 0.02, a1 = ((i + 1) / NS - 0.5) * 2.3 + 0.02, L = 0.27 + 0.13 * Math.sin(i * 2.1 + x) + (i === 4 ? 0.06 : 0), bu = 0.04 + 0.03 * Math.cos(i * 1.7), sh = i % 2 ? 0.86 : 1.0, cc = mulc(c, sh);
        function pt(a, rf, zz) { return [x + Math.sin(a) * rr * rf, y - Math.cos(a) * rr * rf, zz]; }
        var m0 = pt(a0, 1.0 + bu * 4, z - L * 0.45), m1 = pt(a1, 1.0 + bu * 4, z - L * 0.45), b0 = pt(a0, 1.0 + bu * 2.4 + (i % 3) * 0.03, z - L), b1 = pt(a1, 1.0 + bu * 2.4 + ((i + 1) % 3) * 0.03, z - L - 0.02 * (i % 2));
        CV.quad(pt(a0, 1.04, z), pt(a1, 1.04, z), m1, m0, cc); CV.quad(m0, m1, [b1[0], b1[1], b1[2] + 0.035], [b0[0], b0[1], b0[2] + 0.035], mulc(cc, 0.94)); CV.quad([b0[0], b0[1], b0[2] + 0.035], [b1[0], b1[1], b1[2] + 0.035], b1, b0, mixc(cc, [1, 0.97, 0.9], 0.45));
      }
    }
    function chalk(cx2, y, z0, w, h, lines) {          // 黒板(字は 読めない線)。見る人は 南から
      WV.quad([cx2 - w / 2 - 0.04, y, z0 - 0.04], [cx2 + w / 2 + 0.04, y, z0 - 0.04], [cx2 + w / 2 + 0.04, y, z0 + h + 0.04], [cx2 - w / 2 - 0.04, y, z0 + h + 0.04], OAK);
      WV.quad([cx2 - w / 2, y - 0.006, z0], [cx2 + w / 2, y - 0.006, z0], [cx2 + w / 2, y - 0.006, z0 + h], [cx2 - w / 2, y - 0.006, z0 + h], [0.07, 0.085, 0.08]);
      for (var i = 0; i < lines; i++) { var lw = w * (0.35 + r() * 0.5), zz = z0 + h * (0.86 - i * 0.78 / lines); WV.quad([cx2 - w / 2 + 0.1, y - 0.012, zz], [cx2 - w / 2 + 0.1 + lw, y - 0.012, zz], [cx2 - w / 2 + 0.1 + lw, y - 0.012, zz + 0.03], [cx2 - w / 2 + 0.1, y - 0.012, zz + 0.03], [0.86, 0.85, 0.78]); }
    }
    function fire(x, y, z, big) {                         // 火(あかるみ・ほのお・火の粉)
      var k; for (k = 0; k < 10; k++) { var f = r(); bulb(LY.venue, x + (r() - 0.5) * 0.5, y + (r() - 0.5) * 0.5, z + 0.12 + f * 0.5, f < 0.5 ? [1.0, 0.48, 0.14] : [1.0, 0.76, 0.3], 0.5 - f * 0.22, 6, 0); }
      for (k = 0; k < 6; k++) bulb(LY.venue, x + (r() - 0.5) * 0.4, y + (r() - 0.5) * 0.4, z + 0.5, [1.0, 0.7, 0.3], 0.06, 7, 2.5 + r() * 2.5);
      bulb(LY.venue, x, y, z + 0.05, [1.0, 0.45, 0.14], big ? 3.2 : 2.2, 3, 0);
    }
    function heater(x, y, z) {                           // 屋外ストーブ(キノコ形)
      WV.beam([x, y, z], [x, y, z + 0.04], 0.3, 0.3, 10, CH, true); WV.beam([x, y, z + 0.04], [x, y, z + 2.1], 0.035, 0.035, 6, STEEL, true);
      WV.beam([x, y, z + 2.06], [x, y, z + 2.3], 0.05, 0.5, 12, mulc(STEEL, 0.8), false); GV.sphere(x, y, z + 2.02, 0.09, 6, 4, [1, 0.55, 0.2]);
      bulb(LY.venue, x, y, z + 1.98, [1.0, 0.55, 0.2], 1.2, 0, 0); bulb(LY.venue, x, y, z + 0.5, [1.0, 0.5, 0.2], 1.4, 3, 0); addBlock(x, y, 0.32);
    }
    var CRUST = [0.78, 0.5, 0.24], GOLD = [0.88, 0.62, 0.27], CREAM = [0.96, 0.86, 0.66];
    function loaf(x, y, z, sz, yaw) { if (T) { T.boule(x, y, z, yaw || 0, sz * 0.95); return; }                        // まるいパン(丸パン): ドーム+ 上に 切れこみ(白っぽい筋)+ ふちの色むら
      var c = tone(CRUST, 0.3); GV.sphere(x, y, z + 0.05 * sz, 0.13 * sz, 8, 5, c);
      GV.box(x, y, z + 0.168 * sz, 0.17 * sz, 0.022 * sz, 0.012, yaw || 0, CREAM); GV.box(x, y, z + 0.17 * sz, 0.022 * sz, 0.15 * sz, 0.012, yaw || 0, CREAM);
    }
    function croissant(x, y, z, yaw, sz) { if (T) { T.croissant(x, y, z, yaw, sz * 0.95); return; }                    // 三日月のクロワッサン: 弓なりに 9つの ふくらみ(まん中が太く 両はしが細く・先は 内がわへ)・交互に 色を変えて 層のすじ
      var N = 9, R = 0.13 * sz, cs = Math.cos(yaw), sn = Math.sin(yaw), pts = [], rd = [], q2, a;
      for (q2 = 0; q2 <= N; q2++) { a = (q2 / N - 0.5) * 2.7; var u = R * Math.sin(a), v = R * (1 - Math.cos(a)); pts.push([x + cs * u - sn * v, y + sn * u + cs * v, z + (0.016 + 0.052 * Math.pow(Math.cos(a * 1.1), 0.7)) * sz]); rd.push((0.014 + 0.05 * Math.pow(Math.max(0, Math.cos(a * 1.12)), 0.8)) * sz); }
      for (q2 = 0; q2 < N; q2++) GV.beam(pts[q2], pts[q2 + 1], rd[q2], rd[q2 + 1], 7, mulc(tone(GOLD, 0.1), q2 % 2 ? 0.8 : 1.0), true);
      GV.beam([pts[4][0], pts[4][1], pts[4][2] + rd[4] * 0.9], [pts[5][0], pts[5][1], pts[5][2] + rd[5] * 0.9], rd[4] * 0.5, rd[5] * 0.5, 5, [0.97, 0.86, 0.58], true);
    }
    function baguette(a, b, rad) { if (T) { T.baguette(a, b, rad / 0.042); return; } var c = tone([0.84, 0.6, 0.3], 0.2); GV.beam(a, b, rad, rad, 7, c, true); for (var q3 = 1; q3 < 4; q3++) { var u = q3 / 4.5 + 0.08; GV.box(a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u, a[2] + (b[2] - a[2]) * u + rad * 0.85, rad * 0.5, rad * 1.5, 0.012, Math.atan2(b[1] - a[1], b[0] - a[0]) + 0.5, CREAM); } }
    function fish(x, y, z, yaw, len, col, back, belly) {      // 魚1ぴき(頭が 向きの先): 胴=ふくらんだ2本の棒・背の色・おなか・目・ひれ・尾びれ
      var cs = Math.cos(yaw), sn = Math.sin(yaw), L2 = len, hz = 0.085 * L2;
      function P(u, v, w) { return [x + cs * u - sn * v, y + sn * u + cs * v, z + hz + w]; }
      GV.beam(P(0, 0, 0), P(-0.36 * L2, 0, 0.012 * L2), 0.062 * L2, 0.088 * L2, 8, col, true); GV.beam(P(-0.36 * L2, 0, 0.012 * L2), P(-0.82 * L2, 0, 0), 0.088 * L2, 0.026 * L2, 8, col, true);
      GV.beam(P(-0.02 * L2, 0, 0.05 * L2), P(-0.78 * L2, 0, 0.04 * L2), 0.045 * L2, 0.02 * L2, 6, back, true);
      GV.beam(P(-0.05 * L2, 0, -0.03 * L2), P(-0.6 * L2, 0, -0.045 * L2), 0.045 * L2, 0.025 * L2, 6, belly, true);
      GV.sphere(P(-0.06 * L2, 0.05 * L2, 0.03 * L2)[0], P(-0.06 * L2, 0.05 * L2, 0.03 * L2)[1], z + hz + 0.03 * L2, 0.024 * L2, 5, 4, [0.96, 0.96, 0.96]); GV.sphere(P(-0.06 * L2, 0.062 * L2, 0.03 * L2)[0], P(-0.06 * L2, 0.062 * L2, 0.03 * L2)[1], z + hz + 0.03 * L2, 0.013 * L2, 4, 3, [0.05, 0.05, 0.06]);
      CV.tri3(P(-0.8 * L2, 0, 0), P(-1.02 * L2, 0, 0.13 * L2), P(-1.02 * L2, 0, -0.1 * L2), back);
      CV.tri3(P(-0.3 * L2, 0, 0.07 * L2), P(-0.5 * L2, 0, 0.07 * L2), P(-0.44 * L2, 0, 0.19 * L2), back);
    }
    function tray(x, y, z, w, d) { WV.box(x, y, z, w, d, 0.025, 0, mulc(OAK, 0.95)); WV.box(x, y - d / 2, z, w, 0.025, 0.07, 0, OAK); WV.box(x, y + d / 2, z, w, 0.025, 0.07, 0, OAK); WV.box(x - w / 2, y, z, 0.025, d, 0.07, 0, OAK); WV.box(x + w / 2, y, z, 0.025, d, 0.07, 0, OAK); }
    for (var k = 0; k < shops.length; k++) {
      var sh = shops[k], cx = Z['x'][0] + Z['間'] * k, yF = dy[0], yB = dy[1], zs = [hT(cx - 3, yF - 3), hT(cx + 3, yF - 3), hT(cx - 3, yB), hT(cx + 3, yB), hT(cx, yc)], zmax = Math.max.apply(null, zs), zmin = Math.min.apply(null, zs);
      // 2026-12-19 ノブさん「下から 店の人の顔が見えない・台に登ると近すぎて カウンターが透ける」→ 店の床は「前の砂」から 2段(台の高さ)上げ、カウンターは 店の人の こし(床+0.62・前の砂から 約1.1m=キッチンカーの 受けわたし台くらい)に。
      //   お客さんは 砂浜に立って買う(テラスは なくした)。前は 砂が 北へ のぼっているので、うしろの角(zmax)ではなく 前の砂(sF)を もとにする(前は うしろの角から 測って カウンターが 目より 高かった)
      var sF = Math.min(hT(cx - W / 2, yF), hT(cx, yF), hT(cx + W / 2, yF)), zs0 = Math.min(sF, hT(cx - W / 2, yF - 0.4), hT(cx + W / 2, yF - 0.4)) - 0.15;
      var zp = Math.max(sF + plat, zmax + 0.1), zc = zp + 0.62, zf = zp + 2.55, zb = zp + 3.12, yfr = yF - 0.78, kind = sh['種類'], x0 = cx - W / 2, x1 = cx + W / 2, hB = 3.1, ycc = yF + 0.04;
      // 土台と床
      G.vw.box(cx, yc, zmin - 0.4, W, D, zp - zmin + 0.4, 0, C0.oldw);
      // 店の人の出入り口(右の壁の うしろ寄り): 木の戸+ 2段の 踏み台(床が 2段 上がっているのが わかる)
      WV.quad([x1 + 0.006, yB - 1.25, zp], [x1 + 0.006, yB - 0.45, zp], [x1 + 0.006, yB - 0.45, zp + 1.95], [x1 + 0.006, yB - 1.25, zp + 1.95], mulc(CH2, 0.8), null, [1, 0, 0]);
      WV.box(x1 + 0.01, yB - 0.85, zp + 1.95, 0.03, 0.9, 0.06, 0, OAK); WV.box(x1 + 0.03, yB - 1.12, zp + 0.95, 0.04, 0.05, 0.05, 0, STEEL);
      var stA = hT(x1 + 0.5, yB - 0.85) - 0.1; WV.box(x1 + 0.42, yB - 0.85, stA, 0.84, 0.86, zp - plat / 2 - stA, 0, tone(OAK, 0.15)); WV.box(x1 + 0.2, yB - 0.85, stA, 0.4, 0.86, zp - 0.02 - stA, 0, tone(OAK, 0.15));
      addRect(x1 + 0.42, yB - 0.85, 0.42, 0.43, 0, 0.3);
      // うしろの壁(焼杉のたて板)・よこの壁(流木色の横板)
      WV.quad([x0, yB - 0.04, zp], [x1, yB - 0.04, zp], [x1, yB - 0.04, zp + hB], [x0, yB - 0.04, zp + hB], mulc(CH, 0.7));
      for (var j = 0, nb = Math.round(W / 0.42); j < nb; j++) { var xa = x0 + j * W / nb + 0.015, xb = x0 + (j + 1) * W / nb - 0.015; WV.quad([xa, yB - 0.055, zp], [xb, yB - 0.055, zp], [xb, yB - 0.055, zp + hB], [xa, yB - 0.055, zp + hB], tone(CH, 0.5)); }
      [[x0, -1], [x1, 1]].forEach(function (sd) {
        var X = sd[0], s = sd[1];
        for (var j2 = 0; j2 < 8; j2++) {
          var a = zp + j2 * 0.3, b = a + 0.275, c2 = tone(DW, 0.14);
          if (s > 0) WV.quad([X, yF, a], [X, yB, a], [X, yB, b], [X, yF, b], c2); else WV.quad([X, yB, a], [X, yF, a], [X, yF, b], [X, yB, b], c2);
        }
        var ta = zp + 2.4; if (s > 0) WV.quad([X, yF, ta], [X, yB, ta], [X, yB, zp + hB], [X, yF, zp + 2.55], mulc(DW, 0.8)); else WV.quad([X, yB, ta], [X, yF, ta], [X, yF, zp + 2.55], [X, yB, zp + hB], mulc(DW, 0.8));
        var Xi = X - s * 0.04;                                        // 中がわの面(屋台の中から見ても 板が見える)
        for (var j5 = 0; j5 < 8; j5++) { var a5 = zp + j5 * 0.3, b5 = a5 + 0.275, c5 = tone(DW, 0.14); if (s > 0) WV.quad([Xi, yB, a5], [Xi, yF, a5], [Xi, yF, b5], [Xi, yB, b5], c5); else WV.quad([Xi, yF, a5], [Xi, yB, a5], [Xi, yB, b5], [Xi, yF, b5], c5); }
        if (s > 0) WV.quad([Xi, yB, ta], [Xi, yF, ta], [Xi, yF, zp + 2.55], [Xi, yB, zp + hB], mulc(DW, 0.8)); else WV.quad([Xi, yF, ta], [Xi, yB, ta], [Xi, yB, zp + hB], [Xi, yF, zp + 2.55], mulc(DW, 0.8));
      });
      // 屋根(うしろが高いゆるい片流れ・前にせり出す)とひさしの板
      var rx0 = x0 - 0.3, rx1 = x1 + 0.3, yb2 = yB + 0.25, t = 0.13;
      roofDress(WV, rx0, rx1, yfr, yb2, zf, zb, t, 4100 + k);
      WV.quad([rx0, yb2, zb], [rx1, yb2, zb], [rx1, yfr, zf], [rx0, yfr, zf], [0.52, 0.4, 0.3]);
      WV.quad([rx0, yfr, zf - 0.4], [rx1, yfr, zf - 0.4], [rx1, yfr, zf + t], [rx0, yfr, zf + t], tone(CH2, 0.2));
      WV.quad([rx0, yb2, zb], [rx0, yfr, zf], [rx0, yfr, zf + t], [rx0, yb2, zb + t], CH2); WV.quad([rx1, yfr, zf], [rx1, yb2, zb], [rx1, yb2, zb + t], [rx1, yfr, zf + t], CH2);
      // 前の柱・カウンター(オークの天板+焼杉の腰板)
      [x0 + 0.1, x1 - 0.1].forEach(function (px) { WV.beam([px, yfr + 0.12, hT(px, yfr + 0.12) - 0.1], [px, yfr + 0.12, zf - 0.4], 0.06, 0.06, 6, CH, true); });      // 柱は 砂から(前は 床の高さから 浮いていた)
      // カウンター: 天板(前へ 少し はね出す)+ 下は 砂まで とじた 箱(よこや 斜めから見ても 透けない)+ 焼杉の腰板
      WV.box(cx, ycc, zc - 0.07, W - 0.5, 0.78, 0.07, 0, OAK);
      WV.box(cx, yF - 0.16, zs0, W - 0.62, 0.36, zc - 0.07 - zs0, 0, mulc(CH, 0.6));
      for (var j3 = 0, nc = Math.round((W - 0.62) / 0.3); j3 < nc; j3++) { var ca = x0 + 0.31 + j3 * (W - 0.62) / nc + 0.012, cb = x0 + 0.31 + (j3 + 1) * (W - 0.62) / nc - 0.012; WV.quad([ca, yF - 0.345, zs0], [cb, yF - 0.345, zs0], [cb, yF - 0.345, zc - 0.07], [ca, yF - 0.345, zc - 0.07], tone(CH2, 0.5)); }
      chalk(x1 - 0.95, yF - 0.36, sF + 0.12, 0.62, 0.42, 3);                                                          // 腰板に かけた おしながき(字は 読めない線)
      // 通れない: カウンターの前 0.6m まで(カメラが カウンターの中に 入って 透けないように)・店の中には 入れない
      addRect(cx, (yF - 1.0 + yB + 0.4) / 2, W / 2 + 0.35, (yB + 0.4 - (yF - 1.0)) / 2, 0, 0);
      // うしろの たな・あかり
      WV.box(cx, yB - 0.45, zp + 1.32, W - 0.7, 0.32, 0.05, 0, OAK); WV.box(cx, yB - 0.45, zp + 1.82, W - 0.7, 0.32, 0.05, 0, OAK);
      [-1.5, 1.5].forEach(function (o) { WV.beam([cx + o, yF + 0.5, zf - 0.4], [cx + o, yF + 0.5, zf - 0.52], 0.012, 0.012, 4, CH); GV.sphere(cx + o, yF + 0.5, zf - 0.62, 0.13, 8, 6, [1, 0.8, 0.5]); bulb(LY.venue, cx + o, yF + 0.5, zf - 0.62, [1, 0.72, 0.4], 0.8, 0, 0); });     // 店の人の 顔に かからない 高さ
      bulb(LY.venue, cx, yF + 1.4, zp + 1.5, [1, 0.72, 0.42], 1.6, 3, 0);
      // 看板(ひさしの板に)
      addSign('stall' + k, [cx - 1.0, yfr - 0.012, zf - 0.37], [cx + 1.0, yfr - 0.012, zf - 0.37], 0.46, [0, -1, 0]);
      // ストリングライト(ひさしの ふちに ゆるく)
      strand(LY.venue, catenary([rx0, yfr - 0.05, zf - 0.45], [rx1, yfr - 0.05, zf - 0.45], 0.2, 8), 0.34, function (d, n) { return n % 5 === 0 ? C0.white : C0.gold; }, 0.11, 1, k * 2);
      // 2026-12-19: 前の テラス(低い台)・風よけの ガラス・ハイスツールは なくした(ここで 食べる店ではない。お客さんは 砂浜に立って カウンターで買う。
      //   台に のぼると すぐ カウンターで 近すぎ・カメラが カウンターに めりこんで 透けていた)。たき火のテーブル・たるの台は 砂の上に そのまま
      var tY0 = yF - 2.65, tw = W + 1.1, tx0 = cx - tw / 2;
      // 店ごとの 商品・道具(食べ物は 台・たな・ケースの上だけ)
      var cy2 = ycc + 0.02, brd = [0.80, 0.55, 0.28], q;
      if (kind === 'pan') {
        SV.quad([cx - 2.2, cy2 - 0.34, zc], [cx - 0.6, cy2 - 0.34, zc], [cx - 0.6, cy2 - 0.34, zc + 0.62], [cx - 2.2, cy2 - 0.34, zc + 0.62], GLS);      // ガラスの ショーケース
        SV.quad([cx - 2.2, cy2 + 0.3, zc], [cx - 0.6, cy2 + 0.3, zc], [cx - 0.6, cy2 + 0.3, zc + 0.62], [cx - 2.2, cy2 + 0.3, zc + 0.62], GLS); SV.quad([cx - 2.2, cy2 - 0.34, zc + 0.62], [cx - 0.6, cy2 - 0.34, zc + 0.62], [cx - 0.6, cy2 + 0.3, zc + 0.62], [cx - 2.2, cy2 + 0.3, zc + 0.62], GLS);
        WV.box(cx - 1.4, cy2 - 0.02, zc + 0.3, 1.6, 0.6, 0.03, 0, mulc(OAK, 0.9));
        tray(cx - 1.4, cy2 - 0.02, zc, 1.5, 0.52);
        for (q = 0; q < 4; q++) loaf(cx - 2.02 + q * 0.37, cy2 + 0.12, zc + 0.025, 1.0, q * 0.4);                       // 下の段: 丸パン4つ+ クロワッサン4つ
        for (q = 0; q < 4; q++) croissant(cx - 2.0 + q * 0.38, cy2 - 0.1, zc + 0.025, 0.3 + q * 0.25, 1.25);
        tray(cx - 1.4, cy2 - 0.02, zc + 0.3, 1.5, 0.52);
        for (q = 0; q < 4; q++) loaf(cx - 1.95 + q * 0.37, cy2 + 0.12, zc + 0.325, 0.8, q * 0.7);                        // 上の段: 小さい丸パン4つ+ クロワッサン3つ
        for (q = 0; q < 3; q++) croissant(cx - 1.9 + q * 0.42, cy2 - 0.1, zc + 0.325, -0.3 + q * 0.4, 1.1);
        tray(cx + 0.35, cy2 + 0.02, zc, 0.95, 0.5);                                                                     // 台の上の トレー: ロールパン(2列)+ まるパン
        for (q = 0; q < 6; q++) { if (T) T.cinnamonRoll(cx + 0.08 + (q % 3) * 0.27, cy2 - 0.1 + Math.floor(q / 3) * 0.24, zc + 0.025, q, 1.05); else GV.sphere(cx + 0.08 + (q % 3) * 0.27, cy2 - 0.1 + Math.floor(q / 3) * 0.24, zc + 0.065, 0.095, 7, 5, tone(CRUST, 0.3)); }
        if (T) { T.paperBag(cx + 2.05, cy2 + 0.12, zc, 0.1, 0.2, 0.12, 0.3, [0.78, 0.62, 0.42]); T.paperBag(cx + 1.82, cy2 + 0.16, zc, -0.15, 0.18, 0.11, 0.26, [0.92, 0.88, 0.8]); T.baguette([cx + 2.02, cy2 + 0.1, zc + 0.15], [cx + 2.08, cy2 + 0.14, zc + 0.55], 0.9); }
        WV.beam([cx + 1.3, cy2, zc], [cx + 1.3, cy2, zc + 0.5], 0.3, 0.34, 12, [0.62, 0.45, 0.25], true);                    // かご(ひもの あみ目)
        for (q = 0; q < 4; q++) WV.beam([cx + 1.3, cy2, zc + 0.08 + q * 0.12], [cx + 1.3, cy2, zc + 0.1 + q * 0.12], 0.322 + q * 0.007, 0.322 + q * 0.007, 12, [0.42, 0.29, 0.15], false);
        for (q = 0; q < 7; q++) { var ba = q * 0.9; baguette([cx + 1.3 + Math.cos(ba) * 0.1, cy2 + Math.sin(ba) * 0.1, zc + 0.4], [cx + 1.3 + Math.cos(ba) * 0.2, cy2 + Math.sin(ba) * 0.2, zc + 1.15 + (q % 3) * 0.07], 0.05); }
        for (q = 0; q < 7; q++) loaf(cx - 1.55 + q * 0.5, yB - 0.43, zp + 1.375, 1.05, q);                                  // うしろの棚: 丸パン7つ
        for (q = 0; q < 3; q++) for (var q4 = 0; q4 < 3; q4++) baguette([cx - 1.45 + q * 0.95, yB - 0.54 + q4 * 0.1, zp + 1.92], [cx - 0.95 + q * 0.95, yB - 0.54 + q4 * 0.1, zp + 1.93], 0.043);
      } else if (kind === 'sakana') {
        // 2026-12-19 ノブさん「魚が並んでいるだけで 何のために置いてあるのか わからない。生の魚は置かなくていい。焼き魚・イカ焼きなど お祭りで食べられる 温かい物を」
        //   → 浜焼きの屋台: カウンターに 炭の焼き台(赤い炭+あみ)。あみの上で イカ焼き・焼き魚の串・焼きホタテが 焼けている。右に「できたて」の舟皿。湯気
        var YAKI = [0.62, 0.34, 0.15], YAKI2 = [0.45, 0.22, 0.09], KUSHI = [0.86, 0.74, 0.52], NET = [0.3, 0.3, 0.32];
        WV.box(cx - 0.75, cy2, zc, 2.9, 0.64, 0.16, 0, mulc(CH, 0.8));                                                         // 焼き台(箱)
        GV.quad([cx - 2.12, cy2 - 0.26, zc + 0.15], [cx + 0.62, cy2 - 0.26, zc + 0.15], [cx + 0.62, cy2 + 0.26, zc + 0.15], [cx - 2.12, cy2 + 0.26, zc + 0.15], [1.0, 0.34, 0.08], null, [0, 0, 1]);   // 赤い炭
        for (q = 0; q < 14; q++) GV.sphere(cx - 2.0 + q * 0.19 + (r() - 0.5) * 0.06, cy2 + (r() - 0.5) * 0.36, zc + 0.155, 0.045 + r() * 0.02, 5, 3, r() < 0.5 ? [1.0, 0.45, 0.12] : [0.28, 0.2, 0.18]);
        for (q = 0; q < 7; q++) WV.beam([cx - 2.14, cy2 - 0.27 + q * 0.09, zc + 0.2], [cx + 0.64, cy2 - 0.27 + q * 0.09, zc + 0.2], 0.006, 0.006, 3, NET);   // あみ
        for (q = 0; q < 10; q++) WV.beam([cx - 2.1 + q * 0.3, cy2 - 0.29, zc + 0.205], [cx - 2.1 + q * 0.3, cy2 + 0.29, zc + 0.205], 0.006, 0.006, 3, NET);
        function ika(x, y, z, yaw, sz) { if (T) { T.ikayaki(x, y, z, yaw, sz * 0.82); return; }                                                                     // イカ焼き(串に さした 丸ごとのイカ・たれの こげ色)
          var cs = Math.cos(yaw), sn = Math.sin(yaw); function P(u, v, w) { return [x + cs * u - sn * v, y + sn * u + cs * v, z + w]; }
          GV.beam(P(-0.05 * sz, 0, 0.05 * sz), P(0.22 * sz, 0, 0.045 * sz), 0.07 * sz, 0.035 * sz, 8, tone(YAKI, 0.15), true);            // 胴
          CV.tri3(P(0.16 * sz, 0, 0.05 * sz), P(0.27 * sz, -0.09 * sz, 0.05 * sz), P(0.27 * sz, 0.09 * sz, 0.05 * sz), YAKI2);             // えんぺら
          for (var a = 0; a < 6; a++) GV.beam(P(-0.06 * sz, (a - 2.5) * 0.022 * sz, 0.04 * sz), P(-0.2 * sz, (a - 2.5) * 0.04 * sz, 0.03 * sz), 0.014 * sz, 0.008 * sz, 4, YAKI2, true);   // あし
          GV.beam(P(0.15 * sz, -0.02 * sz, 0.08 * sz), P(-0.02 * sz, 0.02 * sz, 0.085 * sz), 0.01 * sz, 0.01 * sz, 4, [0.3, 0.14, 0.06], false);     // こげ目
          WV.beam(P(0.24 * sz, 0, 0.045 * sz), P(-0.36 * sz, 0, 0.04 * sz), 0.007, 0.007, 4, KUSHI);                                    // 串
        }
        function yakiZakana(x, y, z, yaw) { if (T) { T.yakizakana(x, y, z, yaw, 0.95); return; }                                                                                     // 焼き魚の串(塩焼き・こんがり)
          fish(x, y, z, yaw, 0.62, [0.74, 0.56, 0.36], [0.42, 0.28, 0.15], [0.9, 0.78, 0.6]);
          var cs = Math.cos(yaw), sn = Math.sin(yaw); WV.beam([x + cs * 0.1, y + sn * 0.1, z + 0.04], [x - cs * 0.66, y - sn * 0.66, z + 0.04], 0.007, 0.007, 4, KUSHI);
        }
        function hotate(x, y, z) { if (T) { T.hotate(x, y, z, r() * 6, 1.05); return; }                                                                                               // 焼きホタテ(殻ごと・バター しょうゆ)
          WV.beam([x, y, z], [x, y, z + 0.03], 0.15, 0.165, 12, [0.82, 0.58, 0.42], true);
          for (var a = 0; a < 6; a++) WV.box(x + Math.cos(a) * 0.08, y + Math.sin(a) * 0.08, z + 0.024, 0.09, 0.012, 0.006, a, [0.68, 0.44, 0.3]);
          GV.sphere(x, y, z + 0.05, 0.075, 7, 4, [0.96, 0.86, 0.66]); GV.sphere(x + 0.04, y - 0.03, z + 0.1, 0.025, 5, 3, [1.0, 0.94, 0.7]);
        }
        var zn = zc + 0.21;
        if (T) {          // 2026-12-20 炉端(ろばた)のように 串を 立てて 並べる(前から 見て ひと目で わかる): イカ焼き と 塩焼きの 魚を 交互に・炭の上へ 少し かたむけて。あみの 右には 焼きホタテ
          for (q = 0; q < 7; q++) { var kx = cx - 1.95 + q * 0.29, kt = 0.2 + (r() - 0.5) * 0.08, kf = -Math.PI / 2 + (r() - 0.5) * 0.25; if (q % 2) T.sakanaStand(kx, cy2 - 0.25, zc + 0.12, kf, kt, 1.45); else T.ikaStand(kx, cy2 - 0.25, zc + 0.12, kf, kt, 1.15); }
          for (q = 0; q < 4; q++) hotate(cx - 0.05 + (q % 2) * 0.33, cy2 - 0.13 + Math.floor(q / 2) * 0.28, zn);
        } else {
          for (q = 0; q < 3; q++) ika(cx - 1.9 + q * 0.42, cy2 + 0.06, zn + 0.02, Math.PI / 2 + (r() - 0.5) * 0.2, 1.3);
          for (q = 0; q < 2; q++) yakiZakana(cx - 0.6 + q * 0.4, cy2 - 0.2, zn - 0.01, Math.PI / 2 + (r() - 0.5) * 0.15);
          for (q = 0; q < 3; q++) hotate(cx + 0.05 + (q % 2) * 0.12, cy2 - 0.17 + q * 0.17, zn);
        }
        for (q = 0; q < 8; q++) bulb(LY.venue, cx - 2.0 + r() * 2.5, cy2 + (r() - 0.5) * 0.4, zc + 0.35, [0.9, 0.9, 0.95], 0.1, 7, 1.5 + r() * 2);    // 湯気
        if (T) {                                                                                                                  // できたての 舟皿(経木)に 1つずつ
          T.funazara(cx + 1.25, cy2 - 0.08, zc, 0.12, 0.95, 0.4);
          T.ikayaki(cx + 0.82, cy2 - 0.12, zc + 0.006, 0.12, 1.0); T.yakizakana(cx + 1.15, cy2 + 0.02, zc + 0.006, 0.12 + Math.PI, 1.0); T.hotate(cx + 1.55, cy2 - 0.12, zc + 0.006, 0.4, 1.1);
        } else {
          WV.box(cx + 1.25, cy2, zc, 1.05, 0.56, 0.03, 0, [0.88, 0.74, 0.55]);
          for (q = 0; q < 3; q++) { WV.box(cx + 0.9 + q * 0.33, cy2 - 0.02, zc + 0.03, 0.28, 0.44, 0.02, 0, [0.92, 0.84, 0.66]); }
          ika(cx + 0.92, cy2 + 0.02, zc + 0.05, Math.PI / 2, 0.9); yakiZakana(cx + 1.25, cy2 + 0.15, zc + 0.04, -Math.PI / 2); hotate(cx + 1.58, cy2 - 0.02, zc + 0.05);
        }
        WV.beam([cx + 1.9, cy2 + 0.15, zc], [cx + 1.9, cy2 + 0.15, zc + 0.2], 0.035, 0.03, 8, [0.18, 0.08, 0.05], true); WV.beam([cx + 1.9, cy2 + 0.15, zc + 0.2], [cx + 1.9, cy2 + 0.15, zc + 0.24], 0.015, 0.015, 6, [0.9, 0.2, 0.15], true);   // しょうゆ さし
        WV.beam([cx + 1.9, cy2 - 0.14, zc], [cx + 1.9, cy2 - 0.14, zc + 0.16], 0.05, 0.05, 8, [0.62, 0.72, 0.45], true); for (q = 0; q < 7; q++) WV.beam([cx + 1.88 + (q % 3) * 0.015, cy2 - 0.15 + Math.floor(q / 3) * 0.015, zc + 0.1], [cx + 1.86 + (q % 3) * 0.03, cy2 - 0.16 + Math.floor(q / 3) * 0.02, zc + 0.36], 0.004, 0.004, 3, KUSHI);   // 竹の串たて
        WV.box(cx + 1.65, yF + 0.9, zp, 0.95, 0.62, 0.88, 0, CH2);                                                              // 炭の焼き台
        GV.quad([cx + 1.2, yF + 0.62, zp + 0.89], [cx + 2.1, yF + 0.62, zp + 0.89], [cx + 2.1, yF + 1.18, zp + 0.89], [cx + 1.2, yF + 1.18, zp + 0.89], [1.0, 0.36, 0.1], null, [0, 0, 1]);
        for (q = 0; q < 3; q++) { WV.beam([cx + 1.22, yF + 0.72 + q * 0.18, zp + 0.97], [cx + 2.08, yF + 0.72 + q * 0.18, zp + 0.97], 0.012, 0.012, 4, STEEL); if (T) T.yakizakana(cx + 1.4 + q * 0.28, yF + 0.7, zp + 0.975, -Math.PI / 2 + (q - 1) * 0.08, 0.9); else WV.beam([cx + 1.4 + q * 0.28, yF + 0.64, zp + 0.99], [cx + 1.45 + q * 0.28, yF + 1.14, zp + 0.99], 0.04, 0.025, 6, [0.78, 0.8, 0.84], true); }
        fire(cx + 1.65, yF + 0.9, zp + 0.8, false);
        WV.beam([cx + 1.65, yF + 1.35, zp + 1.7], [cx + 1.65, yB - 0.1, zb + 0.3], 0.09, 0.09, 8, STEEL, true); WV.box(cx + 1.65, yF + 1.0, zp + 1.5, 1.1, 0.8, 0.07, 0, mulc(STEEL, 0.7));
        for (q = 0; q < 3; q++) { var bx = x1 + 0.0, by = yF + 0.4 + q * 0.9; GV.sphere(x1 + 0.12, by, zp + 1.7 + (q % 2) * 0.35, 0.13, 8, 6, q === 1 ? [0.95, 0.9, 0.85] : [0.92, 0.42, 0.2]); }
      } else if (kind === 'supu') {
        var potH = T ? 0.24 : 0.42; WV.beam([cx - 0.7, cy2, zc], [cx - 0.7, cy2, zc + potH], 0.3, 0.3, 16, mulc(STEEL, 0.75), true); WV.beam([cx - 0.7, cy2, zc + potH], [cx - 0.7, cy2, zc + potH + 0.05], 0.3, 0.29, 16, STEEL, !T);
        if (!T) WV.beam([cx - 0.35, cy2 - 0.05, zc + 0.5], [cx - 0.05, cy2 - 0.2, zc + 0.35], 0.012, 0.012, 4, STEEL);
        for (q = 0; q < 6; q++) bulb(LY.venue, cx - 0.7 + (r() - 0.5) * 0.2, cy2 + (r() - 0.5) * 0.2, zc + 0.5, [0.9, 0.9, 0.95], 0.1, 7, 1.5 + r() * 2);
        if (T) {          // 2026-12-20 なべの 中に 野菜スープ・よそった ポタージュ・重ねた うつわ・パンかご(切った バゲット)
          T.potSoup(cx - 0.7, cy2, zc + potH + 0.025, 0.28); [-1, 1].forEach(function (sd) { WV.beam([cx - 0.7 + sd * 0.3, cy2, zc + potH - 0.02], [cx - 0.7 + sd * 0.38, cy2, zc + potH], 0.02, 0.02, 5, STEEL); });
          T.potage(cx + 0.05, cy2 - 0.17, zc, 1.7); T.potage(cx + 0.42, cy2 - 0.2, zc, 1.7); WV.box(cx + 0.25, cy2 + 0.15, zc, 0.6, 0.3, 0.12, 0, tone(OAK, 0.1)); T.potage(cx + 0.1, cy2 + 0.15, zc + 0.12, 1.6); T.potage(cx + 0.4, cy2 + 0.15, zc + 0.12, 1.6);
          for (q = 0; q < 5; q++) T.bowl(cx + 0.86, cy2 + 0.05, zc + q * 0.03, 0.14, 0.1, [0.34, 0.47, 0.58], [0.94, 0.9, 0.82], [0.92, 0.88, 0.8]);
          WV.beam([cx + 1.45, cy2 - 0.02, zc], [cx + 1.45, cy2 - 0.02, zc + 0.1], 0.24, 0.27, 14, [0.62, 0.45, 0.25], true); WV.beam([cx + 1.45, cy2 - 0.02, zc + 0.1], [cx + 1.45, cy2 - 0.02, zc + 0.12], 0.275, 0.275, 14, [0.42, 0.29, 0.15], false);
          for (q = 0; q < 7; q++) T.breadSlice(cx + 1.28 + (q % 4) * 0.115, cy2 - 0.12 + Math.floor(q / 4) * 0.17, zc + 0.1 + (q % 2) * 0.015, 0.2 + q, 1.5);
          T.baguette([cx + 1.3, cy2 + 0.16, zc + 0.14], [cx + 1.68, cy2 + 0.04, zc + 0.16], 1);
          WV.beam([cx - 0.62, cy2 - 0.1, zc + 0.75], [cx - 0.78, cy2 + 0.04, zc + 0.36], 0.008, 0.008, 4, STEEL); WV.beam([cx - 0.79, cy2 + 0.05, zc + 0.38], [cx - 0.79, cy2 + 0.05, zc + 0.43], 0.05, 0.045, 8, STEEL, true);   // おたま
        } else {
          for (q = 0; q < 5; q++) WV.beam([cx + 0.6, cy2, zc + q * 0.035], [cx + 0.6, cy2, zc + q * 0.035 + 0.03], 0.11, 0.1, 8, q % 2 ? [0.9, 0.92, 0.9] : [0.35, 0.5, 0.62], true);
          for (q = 0; q < 3; q++) GV.sphere(cx + 1.3 + q * 0.28, cy2 - 0.05, zc + 0.1, 0.12, 6, 4, tone([0.74, 0.5, 0.26], 0.2));
        }
        for (q = 0; q < 6; q++) WV.beam([x0 + 0.5 + q * 0.5, yB - 0.4, zp + 1.35], [x0 + 0.5 + q * 0.5, yB - 0.4, zp + 1.62], 0.1, 0.1, 8, tone([0.7, 0.62, 0.5], 0.3), true);
      } else if (kind === 'wine') {
        if (T) {          // 2026-12-20 ふたを とった 銅なべに ホットワイン(オレンジ・八角・シナモン)・ガラスの マグ(赤ワイン/りんご/ぶどう)・くだものの かご
          WV.beam([cx - 1.2, cy2, zc], [cx - 1.2, cy2, zc + 0.26], 0.25, 0.28, 16, COP, true); WV.beam([cx - 1.2, cy2, zc + 0.26], [cx - 1.2, cy2, zc + 0.29], 0.295, 0.295, 16, tone(COP, 0.1), false);
          [-1, 1].forEach(function (sd) { WV.beam([cx - 1.2 + sd * 0.29, cy2, zc + 0.2], [cx - 1.2 + sd * 0.37, cy2, zc + 0.24], 0.018, 0.018, 5, COP); });
          T.wineSurface(cx - 1.2, cy2, zc + 0.25, 0.25);
          WV.beam([cx - 1.02, cy2 - 0.1, zc + 0.62], [cx - 1.14, cy2 - 0.02, zc + 0.2], 0.008, 0.008, 4, STEEL);
          for (q = 0; q < 6; q++) bulb(LY.venue, cx - 1.2 + (r() - 0.5) * 0.3, cy2 + (r() - 0.5) * 0.3, zc + 0.5, [0.9, 0.9, 0.95], 0.1, 7, 1.5 + r() * 2);     // 湯気
          var DRK = [[0.45, 0.05, 0.08], [0.86, 0.5, 0.14], [0.36, 0.06, 0.3]], GAR = ['orange', 'apple', ''];
          WV.box(cx + 0.02, cy2 + 0.14, zc, 0.95, 0.28, 0.12, 0, tone(OAK, 0.1));
          for (q = 0; q < 6; q++) T.glassMug(cx - 0.32 + (q % 3) * 0.34, cy2 - 0.17 + Math.floor(q / 3) * 0.31, zc + Math.floor(q / 3) * 0.12, -1.3 - q * 0.2, 1.75, DRK[q % 3], GAR[q % 3]);
          WV.beam([cx + 1.55, cy2, zc], [cx + 1.55, cy2, zc + 0.08], 0.2, 0.25, 14, [0.62, 0.45, 0.25], true);
          for (q = 0; q < 5; q++) { var fa = q * 1.25; if (q % 2) T.orange(cx + 1.55 + Math.cos(fa) * 0.12, cy2 + Math.sin(fa) * 0.12, zc + 0.06, 1.15); else T.apple(cx + 1.55 + Math.cos(fa) * 0.12, cy2 + Math.sin(fa) * 0.12, zc + 0.05, 1.15); }
          T.apple(cx + 1.55, cy2, zc + 0.12, 1.15); T.grapes(cx + 1.0, cy2 + 0.1, zc, 1.9);
          for (q = 0; q < 4; q++) T.orangeSlice(cx + 0.78 + q * 0.09, cy2 - 0.22, zc + 0.006 + q * 0.002, q, 0.06, 0);
        } else {
          WV.beam([cx - 1.2, cy2, zc], [cx - 1.2, cy2, zc + 0.5], 0.23, 0.2, 12, COP, true); GV.sphere(cx - 1.2, cy2, zc + 0.56, 0.2, 10, 6, COP); WV.beam([cx - 1.0, cy2, zc + 0.35], [cx - 0.78, cy2 - 0.1, zc + 0.4], 0.03, 0.02, 5, COP);
          for (q = 0; q < 6; q++) WV.beam([cx - 0.1 + (q % 3) * 0.22, cy2 - 0.08 + Math.floor(q / 3) * 0.2, zc], [cx - 0.1 + (q % 3) * 0.22, cy2 - 0.08 + Math.floor(q / 3) * 0.2, zc + 0.09], 0.05, 0.05, 8, q % 2 ? [0.92, 0.9, 0.85] : [0.74, 0.42, 0.3], true);
        }
        for (q = 0; q < 9; q++) WV.beam([cx - 1.6 + q * 0.4, yB - 0.4, zp + 1.37], [cx - 1.6 + q * 0.4, yB - 0.4, zp + 1.67], 0.04, 0.04, 6, q % 3 === 0 ? [0.28, 0.1, 0.1] : [0.12, 0.28, 0.16], true);
        chalk(cx, yB - 0.075, zp + 2.0, 1.5, 0.8, 5);
        strand(LY.venue, catenary([x0 + 0.2, yfr - 0.04, zf - 0.55], [x1 - 0.2, yfr - 0.04, zf - 0.55], 0.12, 6), 0.4, function () { return [1.0, 0.6, 0.18]; }, 0.1, 0, 2);
        var bx0 = tx0 + 0.65, by0 = tY0 + 0.8, zT = hT(bx0, by0) - 0.03; WV.beam([bx0, by0, zT - 0.08], [bx0, by0, zT + 1.0], 0.32, 0.32, 12, OAK, true); WV.beam([bx0, by0, zT + 0.3], [bx0, by0, zT + 0.33], 0.335, 0.335, 12, CH); WV.beam([bx0, by0, zT + 0.7], [bx0, by0, zT + 0.73], 0.335, 0.335, 12, CH);
        for (q = 0; q < 2; q++) { if (T) T.glassMug(bx0 - 0.1 + q * 0.2, by0, zT + 1.0, -1.4 + q, 1.25, q ? [0.86, 0.5, 0.14] : [0.45, 0.05, 0.08], q ? 'apple' : 'orange'); else WV.beam([bx0 - 0.1 + q * 0.2, by0, zT + 1.0], [bx0 - 0.1 + q * 0.2, by0, zT + 1.09], 0.05, 0.05, 8, q ? [0.92, 0.9, 0.85] : [0.74, 0.42, 0.3], true); }
        addBlock(bx0, by0, 0.36);
      } else if (kind === 'sumoa') {
        if (T) {          // 2026-12-20 マシュマロの びん・板チョコ・クラッカー・できあがりの スモア・ホットチョコ・クッキー
          T.lathe(cx - 1.75, cy2 + 0.05, zc, 6, 20, function (t) { return 0.13 * (t < 0.85 ? 1 : 0.75); }, function (t) { return 0.34 * t; }, function () { return [0.85, 0.92, 0.95]; }, { axisC: true, B: G.vs });
          for (q = 0; q < 26; q++) T.marshmallow(cx - 1.75 + Math.cos(q * 2.4) * 0.075 * ((q % 3) / 2 + 0.2), cy2 + 0.05 + Math.sin(q * 2.4) * 0.075 * ((q % 3) / 2 + 0.2), zc + 0.005 + Math.floor(q / 4) * 0.045, 1.25, 0);
          WV.beam([cx - 1.75, cy2 + 0.05, zc + 0.34], [cx - 1.75, cy2 + 0.05, zc + 0.37], 0.1, 0.1, 14, [0.7, 0.48, 0.28], true);
          for (q = 0; q < 4; q++) { WV.box(cx - 1.15 + (q % 2) * 0.03, cy2 - 0.02, zc + q * 0.022, 0.26, 0.13, 0.02, 0.1 * q, [0.86, 0.12, 0.16]); WV.box(cx - 1.15 + (q % 2) * 0.03, cy2 - 0.02, zc + q * 0.022 + 0.02, 0.23, 0.11, 0.003, 0.1 * q, [0.3, 0.15, 0.08]); }
          for (q = 0; q < 6; q++) T.graham(cx - 0.62, cy2 + 0.0, zc + q * 0.0125, 0.15 * q, 1.8);
          WV.beam([cx + 0.05, cy2 - 0.04, zc], [cx + 0.05, cy2 - 0.04, zc + 0.14], 0.04, 0.05, 8, [0.94, 0.92, 0.88], true); WV.beam([cx + 0.05, cy2 - 0.04, zc + 0.14], [cx + 0.05, cy2 - 0.04, zc + 0.16], 0.3, 0.3, 20, [0.95, 0.93, 0.9], true);     // 足つきの お皿
          for (q = 0; q < 4; q++) T.smore(cx - 0.08 + (q % 2) * 0.24, cy2 - 0.14 + Math.floor(q / 2) * 0.19, zc + 0.16, 0.3 * q - 0.2, 1.75);
          T.cocoa(cx + 0.58, cy2 - 0.15, zc, -0.9, 1.8); T.cocoa(cx + 0.78, cy2 + 0.12, zc, -1.4, 1.8, [0.18, 0.32, 0.45]);
          T.lathe(cx + 1.12, cy2 - 0.06, zc, 2, 22, function (t) { return 0.2 * t; }, function (t) { return 0.014 * t * t; }, function () { return [0.94, 0.92, 0.88]; });
          for (q = 0; q < 6; q++) T.cookie(cx + 1.04 + (q % 3) * 0.09 - 0.04, cy2 - 0.12 + (q % 2) * 0.1, zc + 0.01 + Math.floor(q / 3) * 0.022, q, 1.55);
        } else {
          for (q = 0; q < 3; q++) GV.sphere(cx - 1.7 + q * 0.3, cy2 - 0.05, zc + 0.14, 0.13, 8, 6, [0.96, 0.94, 0.88]);
          for (q = 0; q < 4; q++) WV.box(cx - 0.4 + (q % 2) * 0.05, cy2, zc + q * 0.05, 0.3, 0.2, 0.05, 0.1 * q, [0.28, 0.16, 0.1]);
          for (q = 0; q < 3; q++) WV.box(cx + 0.5 + q * 0.04, cy2 + 0.02, zc + q * 0.04, 0.32, 0.3, 0.04, 0.2 * q, [0.8, 0.6, 0.34]);
        }
        WV.box(cx + 1.7, cy2, zc, 0.5, 0.4, 0.34, 0, CH2); GV.quad([cx + 1.5, cy2 - 0.15, zc + 0.35], [cx + 1.9, cy2 - 0.15, zc + 0.35], [cx + 1.9, cy2 + 0.15, zc + 0.35], [cx + 1.5, cy2 + 0.15, zc + 0.35], [1.0, 0.4, 0.12], null, [0, 0, 1]);
        if (T) for (q = 0; q < 3; q++) { var mx = cx + 1.58 + q * 0.12; T.stick([mx, cy2 + 0.3, zc + 0.36], [mx - 0.01, cy2 - 0.05, zc + 0.45], 0.004, [0.62, 0.44, 0.24]); T.marshmallow(mx - 0.008, cy2 + 0.04, zc + 0.425, 1.2, 0.8); }
        var fx2 = tx0 + 0.75, fy2 = tY0 + 0.95, zT = hT(fx2, fy2) + 0.1;   // hamabe_asobi.js の マシュマロの火も 同じ 計算(2026-12-19 砂の上)                                                                                // 焚き火のテーブル(低い・まわりに 低い いす)
        WV.box(fx2, fy2, zT - 0.2, 0.95, 0.95, 0.62, 0, CH2); GV.quad([fx2 - 0.32, fy2 - 0.32, zT + 0.43], [fx2 + 0.32, fy2 - 0.32, zT + 0.43], [fx2 + 0.32, fy2 + 0.32, zT + 0.43], [fx2 - 0.32, fy2 + 0.32, zT + 0.43], [1.0, 0.4, 0.12], null, [0, 0, 1]); fire(fx2, fy2, zT + 0.4, false); addBlock(fx2, fy2, 0.6); FLAMEP.push({ x: fx2, y: fy2, z: zT + 0.44, s: 0.5, gr: 1.5, gz: zT + 0.015, ember: 0.27, seed: 7.7 });
        for (q = 0; q < 4; q++) { var sa = q * Math.PI / 2 + 0.78, sx2 = fx2 + Math.cos(sa) * 0.62, sy2 = fy2 + Math.sin(sa) * 0.62; WV.box(sx2, sy2, zT - 0.2, 0.36, 0.36, 0.46, sa, tone(OAK, 0.3)); WV.beam([fx2 + Math.cos(sa) * 0.3, fy2 + Math.sin(sa) * 0.3, zT + 0.46], [fx2 + Math.cos(sa) * 0.72, fy2 + Math.sin(sa) * 0.72, zT + 0.56], 0.008, 0.008, 3, STEEL); if (T) T.marshmallow(fx2 + Math.cos(sa) * 0.31, fy2 + Math.sin(sa) * 0.31, zT + 0.44, 1.3, 0.7); else GV.sphere(fx2 + Math.cos(sa) * 0.31, fy2 + Math.sin(sa) * 0.31, zT + 0.46, 0.04, 5, 3, [0.98, 0.95, 0.9]); blanket(sx2, sy2, zT + 0.27, 0.22, WOOL[(q + 1) % WOOL.length]); addBlock(sx2, sy2, 0.22); }
      } else if (kind === 'churros') {
        if (T) {          // 2026-12-20 紙コップの チュロス(粉砂糖/チョコがけ)・チョコの なべ・あげ油の中の うずまき・チョコの カップ
          T.churroCup(cx - 1.9, cy2 - 0.14, zc, 0, 1.6, false); T.churroCup(cx - 1.52, cy2 + 0.04, zc, 0.8, 1.6, true); T.churroCup(cx - 1.15, cy2 - 0.16, zc, 1.6, 1.6, false);
          WV.beam([cx - 0.55, cy2, zc], [cx - 0.55, cy2, zc + 0.16], 0.2, 0.21, 16, [0.74, 0.76, 0.8], true); WV.beam([cx - 0.55, cy2, zc + 0.16], [cx - 0.55, cy2, zc + 0.18], 0.215, 0.215, 16, STEEL, false);
          T.surface(cx - 0.55, cy2, zc + 0.165, 0.2, function (t, sa) { return Math.abs(Math.sin(sa * 6.28 + t * 5)) > 0.94 ? [0.42, 0.2, 0.09] : [0.27, 0.11, 0.05]; });
          WV.beam([cx - 0.45, cy2 + 0.08, zc + 0.5], [cx - 0.52, cy2 + 0.02, zc + 0.12], 0.008, 0.008, 4, STEEL);
          WV.box(cx + 0.55, cy2, zc, 0.86, 0.48, 0.2, 0, STEEL); WV.box(cx + 0.55, cy2, zc + 0.2, 0.9, 0.52, 0.02, 0, mulc(STEEL, 1.1));
          T.surface(cx + 0.55, cy2, zc + 0.205, 0.22, function () { return [0.86, 0.6, 0.18]; }, 4);
          GV.quad([cx + 0.15, cy2 - 0.22, zc + 0.207], [cx + 0.95, cy2 - 0.22, zc + 0.207], [cx + 0.95, cy2 + 0.22, zc + 0.207], [cx + 0.15, cy2 + 0.22, zc + 0.207], [0.62, 0.42, 0.12], null, [0, 0, 1]);
          T.rueda(cx + 0.42, cy2, zc + 0.22, 1.4);
          for (q = 0; q < 3; q++) T.churro(function (t) { return [cx + 0.68 + t * 0.22, cy2 - 0.12 + q * 0.12, zc + 0.225]; }, 1.2, null, false);
          for (q = 0; q < 6; q++) bulb(LY.venue, cx + 0.3 + r() * 0.5, cy2 + (r() - 0.5) * 0.3, zc + 0.35, [0.9, 0.9, 0.95], 0.08, 7, 1.5 + r() * 2);
          T.chocoCup(cx + 1.45, cy2 - 0.12, zc, -0.5, 1.9); T.chocoCup(cx + 1.85, cy2 + 0.1, zc, -1.1, 1.9);
          for (q = 0; q < 3; q++) WV.box(cx + 2.1, cy2 - 0.1 + q * 0.004, zc + q * 0.004, 0.16, 0.16, 0.004, q * 0.3, [0.98, 0.96, 0.92]);   // 紙ナプキン
        } else {
          for (q = 0; q < 3; q++) { var ax = cx - 1.7 + q * 0.38; WV.beam([ax, cy2, zc], [ax, cy2, zc + 0.3], 0.04, 0.12, 8, [0.96, 0.92, 0.82], false); for (var q2 = 0; q2 < 4; q2++) WV.beam([ax, cy2, zc + 0.28], [ax + (q2 - 1.5) * 0.05, cy2 + (q2 % 2 - 0.5) * 0.06, zc + 0.52 + (q2 % 2) * 0.03], 0.02, 0.02, 5, tone([0.88, 0.6, 0.24], 0.2), true); }
          WV.beam([cx - 0.3, cy2, zc], [cx - 0.3, cy2, zc + 0.14], 0.17, 0.15, 12, [0.3, 0.17, 0.1], true); bulb(LY.venue, cx - 0.3, cy2, zc + 0.1, [1.0, 0.6, 0.3], 0.4, 0, 0);
          WV.box(cx + 0.7, cy2, zc, 0.8, 0.44, 0.2, 0, STEEL); for (q = 0; q < 8; q++) WV.beam([cx + 0.4 + q * 0.085, cy2 - 0.1, zc + 0.24], [cx + 0.55 + q * 0.085, cy2 + 0.12, zc + 0.27], 0.02, 0.02, 5, tone([0.9, 0.62, 0.26], 0.2), true);
          WV.beam([cx + 1.7, cy2, zc], [cx + 1.7, cy2, zc + 0.16], 0.05, 0.05, 8, [0.96, 0.96, 0.96], true);
        }
        for (q = 0; q < 6; q++) WV.box(x0 + 0.5 + q * 0.62, yB - 0.4, zp + 1.35, 0.4, 0.2, 0.18, 0, tone([[0.95, 0.85, 0.7], [0.88, 0.6, 0.5], [0.6, 0.45, 0.35]][q % 3], 0.1));
      }
      (sh['店の人'] || []).forEach(function (m) {
        var fx3 = cx + (m['x'] || 0), fy3 = yF + (m['y'] || 1.3), fz3 = m['踏み台'] || 0;          // 踏み台: 背の ひくい子は 木の台に のる(お腹から上が 見えるように)
        if (fz3) WV.box(fx3, fy3, zp, 0.5, 0.42, fz3, 0, tone(OAK, 0.2));
        STALLCREW.push({ look: m['見た目'], x: fx3, y: fy3, z: zp + fz3, face: 0, size: m['大きさ'] || 1 });
      });
      if (k < shops.length - 1 && sh['ストーブ'] !== false) heater(cx + Z['間'] / 2, yF - 1.5, hT(cx + Z['間'] / 2, yF - 1.5) - 0.02);
      // ---- 昼だけの飾り(店の前): 木の黒板の看板(字は線・絵は 線)・植木(ひいらぎ・糸杉)・ブランケットのかご。1つの形(DD)に まとめて 夜は 消す
      (function () {
        var DV = linB(G.vd), dy0 = yF - 3.2, i2;
        function lineQ(xa, xb, y, z, th, col) { DV.quad([xa, y, z], [xb, y, z], [xb, y, z + th], [xa, y, z + th], col); }
        // 木のA型黒板: 2枚の板が 上でとじる・前の面に 白墨の線(題の線・品書きの線・店のしるしの絵)
        var sx0 = cx - 1.35, bw = 0.82, bh = 1.12, tilt = 0.3, zb0 = hT(cx, dy0) - 0.03, yb0 = dy0, ang = 0.05;     // 砂の上に(前は テラスの高さで 浮いていた)
        function Pb(u, v, off) { return [sx0 + u, yb0 - tilt * (1 - v / bh) - off, zb0 + v]; }
        DV.quad(Pb(-bw / 2 - 0.05, -0.0, 0), Pb(bw / 2 + 0.05, 0, 0), Pb(bw / 2 + 0.05, bh + 0.06, 0), Pb(-bw / 2 - 0.05, bh + 0.06, 0), tone(OAK, 0.1));
        DV.quad(Pb(-bw / 2, 0.06, 0.012), Pb(bw / 2, 0.06, 0.012), Pb(bw / 2, bh - 0.02, 0.012), Pb(-bw / 2, bh - 0.02, 0.012), [0.075, 0.09, 0.085]);
        DV.quad([sx0 - bw / 2 - 0.05, yb0 + tilt, zb0], [sx0 + bw / 2 + 0.05, yb0 + tilt, zb0], [sx0 + bw / 2 + 0.05, yb0, zb0 + bh + 0.06], [sx0 - bw / 2 - 0.05, yb0, zb0 + bh + 0.06], mulc(OAK, 0.8));
        DV.quad(Pb(-bw / 2 - 0.05, bh + 0.06, 0.02), Pb(bw / 2 + 0.05, bh + 0.06, 0.02), Pb(bw / 2 + 0.05, bh + 0.1, 0.02), Pb(-bw / 2 - 0.05, bh + 0.1, 0.02), mulc(OAK, 0.85));
        function ln(u0, u1, v, th) { DV.quad(Pb(u0, v, 0.022), Pb(u1, v, 0.022), Pb(u1, v + th, 0.022), Pb(u0, v + th, 0.022), [0.92, 0.92, 0.88]); }
        ln(-0.27, 0.27, bh - 0.17, 0.045); ln(-0.2, 0.2, bh - 0.26, 0.018);                                                      // 題(太い線+ 細い線のかざり)
        for (i2 = 0; i2 < 4; i2++) { var u0 = -0.3 + r() * 0.06; ln(u0, u0 + 0.28 + r() * 0.26, bh - 0.4 - i2 * 0.115, 0.025); DV.quad(Pb(0.3, bh - 0.4 - i2 * 0.115 + 0.012, 0.022), Pb(0.33, bh - 0.4 - i2 * 0.115 + 0.012, 0.022), Pb(0.33, bh - 0.4 - i2 * 0.115 + 0.02, 0.022), Pb(0.3, bh - 0.4 - i2 * 0.115 + 0.02, 0.022), [0.92, 0.92, 0.88]); }
        if (kind === 'sakana') { DV.tri3(Pb(-0.2, 0.1, 0.022), Pb(0.1, 0.1, 0.022), Pb(-0.05, 0.22, 0.022), [0.88, 0.88, 0.84]); DV.tri3(Pb(0.1, 0.16, 0.022), Pb(0.2, 0.22, 0.022), Pb(0.2, 0.1, 0.022), [0.88, 0.88, 0.84]); }        // 魚の絵(線)
        else if (kind === 'pan') { DV.quad(Pb(-0.22, 0.1, 0.022), Pb(0.18, 0.1, 0.022), Pb(0.1, 0.2, 0.022), Pb(-0.14, 0.2, 0.022), [0.88, 0.88, 0.84]); }
        else { DV.quad(Pb(-0.14, 0.1, 0.022), Pb(0.14, 0.1, 0.022), Pb(0.1, 0.22, 0.022), Pb(-0.1, 0.22, 0.022), [0.88, 0.88, 0.84]); }
        addBlock(sx0, yb0, 0.45);
        // 植木: 背の高い鉢(糸杉)と 低い鉢(ひいらぎ・赤い実)
        function pot(x, y, rr, hh, col) { DV.beam([x, y, zb0], [x, y, zb0 + hh], rr * 0.78, rr, 10, col, true); DV.beam([x, y, zb0 + hh - 0.03], [x, y, zb0 + hh], rr * 1.04, rr * 1.04, 10, mulc(col, 0.85), true); }
        var GRN = [0.16, 0.36, 0.2], GRN2 = [0.2, 0.44, 0.24];
        var tx2 = cx - 2.65, ty2 = dy0 + 0.1;
        pot(tx2, ty2, 0.3, 0.46, [0.28, 0.27, 0.3]); DV.beam([tx2, ty2, zb0 + 0.44], [tx2, ty2, zb0 + 0.6], 0.04, 0.04, 5, [0.3, 0.2, 0.12], true);
        for (i2 = 0; i2 < 4; i2++) DV.beam([tx2, ty2, zb0 + 0.5 + i2 * 0.34], [tx2, ty2, zb0 + 0.9 + i2 * 0.34], 0.3 - i2 * 0.065, 0.2 - i2 * 0.05, 8, tone(i2 % 2 ? GRN : GRN2, 0.2), true);
        addBlock(tx2, ty2, 0.32);
        var hx2 = cx + 2.55, hy2 = dy0 + 0.05;
        pot(hx2, hy2, 0.3, 0.4, [0.62, 0.36, 0.24]);
        for (i2 = 0; i2 < 4; i2++) { var ha = i2 * 1.6 + k; DV.sphere(hx2 + Math.cos(ha) * 0.16, hy2 + Math.sin(ha) * 0.16, zb0 + 0.55 + (i2 % 2) * 0.12, 0.2, 8, 6, tone(GRN2, 0.25)); }
        DV.sphere(hx2, hy2, zb0 + 0.78, 0.22, 8, 6, tone(GRN, 0.2));
        for (i2 = 0; i2 < 9; i2++) { var ba2 = i2 * 0.7 + k; DV.sphere(hx2 + Math.cos(ba2) * 0.27, hy2 + Math.sin(ba2) * 0.27, zb0 + 0.62 + (i2 % 3) * 0.1, 0.028, 4, 3, [0.78, 0.12, 0.1]); }
        addBlock(hx2, hy2, 0.32);
        // ブランケットのかご: あみ目の かごに 巻いた ひざかけ3本(色ちがい・しま)
        var bx3 = cx + 1.25, by3 = dy0 + 0.05;
        DV.beam([bx3, by3, zb0], [bx3, by3, zb0 + 0.5], 0.3, 0.34, 12, [0.66, 0.5, 0.3], true);
        for (i2 = 0; i2 < 4; i2++) DV.beam([bx3, by3, zb0 + 0.08 + i2 * 0.12], [bx3, by3, zb0 + 0.1 + i2 * 0.12], 0.335 + i2 * 0.006, 0.335 + i2 * 0.006, 12, [0.44, 0.31, 0.17], false);
        for (i2 = 0; i2 < 3; i2++) { var wc2 = WOOL[(k + i2 * 2) % WOOL.length], wa = i2 * 2.1 + 0.4, wx = bx3 + Math.cos(wa) * 0.12, wy = by3 + Math.sin(wa) * 0.12; DV.beam([wx, wy, zb0 + 0.38], [wx + Math.cos(wa) * 0.05, wy + Math.sin(wa) * 0.05, zb0 + 0.86 + i2 * 0.05], 0.1, 0.1, 9, wc2, true); DV.beam([wx, wy, zb0 + 0.72 + i2 * 0.04], [wx + Math.cos(wa) * 0.05, wy + Math.sin(wa) * 0.05, zb0 + 0.76 + i2 * 0.04], 0.103, 0.103, 9, mulc(wc2, 0.6), false); }
        addBlock(bx3, by3, 0.36);
      })();
    }
    S.parts.stalls = shops.length;
  }

  function giveCrowd() {            // 屋台の店の人は 「まとめて描く人」(hito.js)に あずける(1回の描画・撮影モードで 消える)
    if (!STALLCREW || !STALLCREW.length) return;
    if (window.OBRA_hito && window.OBRA_hito.addCrowd) { window.OBRA_hito.addCrowd('屋台の店の人', STALLCREW, { mise: true, lim: 150 }); STALLCREW = null; }
    else setTimeout(giveCrowd, 400);
  }
  function buildSheets(G) {
    var Q = CFG['会場']['シート'], cc = Q['色'].map(col), n = 0;
    function flat(xa, xb, ya, yb, z, c) { G.vc.quad([xa, ya, hT(xa, ya) + z], [xb, ya, hT(xb, ya) + z], [xb, yb, hT(xb, yb) + z], [xa, yb, hT(xa, yb) + z], c, null, [0, 0, 1]); }
    Q['ブロックのx'].forEach(function (br, bi) {
      var xm = (br[0] + br[1]) / 2, p = pathY(xm), rows = Q['段'][bi], sz = Q['大きさ'], d = Q['道からの距離'], per = Math.floor((br[1] - br[0] + 0.5) / (sz[0] + 0.25));
      for (var r = 0; r < rows; r++) for (var k = 0; k < per; k++) {
        var xa = br[0] + k * (sz[0] + 0.25), xb = xa + sz[0], ya = p + d[r * 2], yb = p + d[r * 2 + 1], pat = n % 3, c = mixc(cc[(n++) % cc.length], [1, 0.95, 0.86], 0.2), c2 = mulc(c, 0.7), cw = mixc(c, [1, 1, 1], 0.55), i;
        flat(xa, xb, ya, yb, 0.05, jit(c, 0.06)); SHEETL.push([(xa + xb) / 2, (ya + yb) / 2, xb - xa, yb - ya]);                                          // 地の色
        flat(xa + 0.1, xb - 0.1, ya + 0.1, yb - 0.1, 0.062, mulc(c, 0.9));                  // ふち取り(ひとまわり うちがわ)
        if (pat === 0) { for (i = 0; i < 8; i += 2) flat(xa + 0.1 + i * (sz[0] - 0.2) / 8, xa + 0.1 + (i + 1) * (sz[0] - 0.2) / 8, ya + 0.1, yb - 0.1, 0.075, cw); }                       // たてじま
        else if (pat === 1) { for (i = 0; i < 6; i += 2) flat(xa + 0.1, xb - 0.1, ya + 0.1 + i * (yb - ya - 0.2) / 6, ya + 0.1 + (i + 1) * (yb - ya - 0.2) / 6, 0.075, c2); }                // よこじま
        else {                                                                                                                                                                              // チェック
          for (i = 0; i < 8; i += 2) flat(xa + 0.1 + i * (sz[0] - 0.2) / 8, xa + 0.1 + (i + 1) * (sz[0] - 0.2) / 8, ya + 0.1, yb - 0.1, 0.075, cw);
          for (i = 0; i < 6; i += 2) flat(xa + 0.1, xb - 0.1, ya + 0.1 + i * (yb - ya - 0.2) / 6, ya + 0.1 + (i + 1) * (yb - ya - 0.2) / 6, 0.088, mulc(c, 0.78));
        }
      }
    });
    S.parts.sheets = n;
  }

  function buildTentWc(G) {
    var T = CFG['会場']['本部'], x = T['位置'][0], y = T['位置'][1], sx = T['大きさ'][0], sy = T['大きさ'][1], z0 = Math.max(hT(x - sx / 2, y - sy / 2), hT(x + sx / 2, y + sy / 2), hT(x, y)), k;
    // 本部: 今風の小さな海の家(焼杉の壁・ゆるい片流れの屋根・前はガラスの窓とカウンター)
    var GV = G.vg, SV = G.vs, WV = G.vw, CHc = lin([0.26, 0.22, 0.2]), x0 = x - sx / 2, x1 = x + sx / 2, yF = y - sy / 2, yB = y + sy / 2, zf = z0 + 2.5, zb = z0 + 3.0;
    WV.box(x, y, z0 - 0.3, sx, sy, 0.4, 0, C0.oldw);
    for (k = 0; k < Math.round(sx / 0.42); k++) { var wa = x0 + k * sx / Math.round(sx / 0.42) + 0.015, wb = x0 + (k + 1) * sx / Math.round(sx / 0.42) - 0.015, wf = 1 + (R() - 0.5) * 0.4; WV.quad([wa, yB - 0.04, z0 + 0.1], [wb, yB - 0.04, z0 + 0.1], [wb, yB - 0.04, z0 + 3.0], [wa, yB - 0.04, z0 + 3.0], [CHc[0] * wf, CHc[1] * wf, CHc[2] * wf]); }
    for (k = 0; k < 8; k++) { var za = z0 + 0.1 + k * 0.3, zb2 = za + 0.275; WV.quad([x1, yF, za], [x1, yB, za], [x1, yB, zb2], [x1, yF, zb2], jit(C0.drift, 0.14)); WV.quad([x0, yB, za], [x0, yF, za], [x0, yF, zb2], [x0, yB, zb2], jit(C0.drift, 0.14)); }
    WV.quad([x1, yF, z0 + 2.5], [x1, yB, z0 + 2.5], [x1, yB, zb], [x1, yF, zf], mulc(C0.drift, 0.8)); WV.quad([x0, yB, z0 + 2.5], [x0, yF, z0 + 2.5], [x0, yF, zf], [x0, yB, zb], mulc(C0.drift, 0.8));
    roofDress(linB(G.vw), x0 - 0.3, x1 + 0.3, yF - 0.6, yB + 0.2, zf, zb, 0.12, 4190);
    WV.quad([x0 - 0.3, yB + 0.2, zb], [x1 + 0.3, yB + 0.2, zb], [x1 + 0.3, yF - 0.6, zf], [x0 - 0.3, yF - 0.6, zf], lin([0.52, 0.4, 0.3]));
    WV.quad([x0 - 0.3, yF - 0.6, zf - 0.35], [x1 + 0.3, yF - 0.6, zf - 0.35], [x1 + 0.3, yF - 0.6, zf + 0.12], [x0 - 0.3, yF - 0.6, zf + 0.12], lin([0.34, 0.29, 0.26]));
    [x0 + 0.1, x1 - 0.1].forEach(function (px) { WV.beam([px, yF - 0.5, z0 + 0.1], [px, yF - 0.5, zf - 0.35], 0.055, 0.055, 6, CHc, true); });
    SV.quad([x0 + 0.5, yF - 0.02, z0 + 1.15], [x1 - 0.5, yF - 0.02, z0 + 1.15], [x1 - 0.5, yF - 0.02, zf - 0.35], [x0 + 0.5, yF - 0.02, zf - 0.35], lin([0.8, 0.92, 0.97]));
    WV.box(x, yF - 0.2, z0 + 1.05, sx - 0.4, 0.6, 0.07, 0, lin([0.7, 0.52, 0.36]));
    for (k = 0; k < 12; k++) { var qa = x0 + 0.2 + k * (sx - 0.4) / 12 + 0.012, qb = x0 + 0.2 + (k + 1) * (sx - 0.4) / 12 - 0.012; WV.quad([qa, yF - 0.5, z0 + 0.1], [qb, yF - 0.5, z0 + 0.1], [qb, yF - 0.5, z0 + 1.05], [qa, yF - 0.5, z0 + 1.05], lin([0.3 + R() * 0.04, 0.26, 0.24])); }
    [-1.2, 1.2].forEach(function (o) { WV.beam([x + o, yF + 0.2, zf - 0.35], [x + o, yF + 0.2, zf - 0.7], 0.012, 0.012, 4, CHc); GV.sphere(x + o, yF + 0.2, zf - 0.8, 0.12, 8, 6, [1, 0.8, 0.5]); bulb(LY.venue, x + o, yF + 0.2, zf - 0.8, [1, 0.72, 0.4], 0.8, 0, 0); });
    strand(LY.venue, catenary([x0 - 0.3, yF - 0.65, zf - 0.4], [x1 + 0.3, yF - 0.65, zf - 0.4], 0.18, 8), 0.34, function (d, n) { return n % 5 === 0 ? C0.white : C0.gold; }, 0.11, 1, 5);
    addSign('hq', [x - 0.8, yF - 0.62, zf - 0.33], [x + 0.8, yF - 0.62, zf - 0.33], 0.4, [0, -1, 0]);
    addRect(x, y, sx / 2, sy / 2, 0, 0.05);
    // 掲示板(次の花火 / あと何分)
    var Bd = T['掲示板'], bx = Bd['位置'][0], by = Bd['位置'][1], bw = Bd['大きさ'][0], bh = Bd['大きさ'][1], bz = hT(bx, by);
    G.vw.beam([bx - bw / 2 + 0.1, by, bz - 0.2], [bx - bw / 2 + 0.1, by, bz + 1.0 + bh + 0.1], 0.05, 0.05, 5, C0.darkw);
    G.vw.beam([bx + bw / 2 - 0.1, by, bz - 0.2], [bx + bw / 2 - 0.1, by, bz + 1.0 + bh + 0.1], 0.05, 0.05, 5, C0.darkw);
    G.vw.box(bx, by + 0.04, bz + 0.98, bw + 0.14, 0.05, bh + 0.14, 0, C0.darkw);
    addRect(bx, by, bw / 2, 0.12, 0, 0.05);
    BOARD = {}; drawBoard('じゅんび中', '花火の時刻は このあと 出ます');
    SIGNB.quad([bx - bw / 2, by, bz + 0.98 + 0.02], [bx + bw / 2, by, bz + 0.98 + 0.02], [bx + bw / 2, by, bz + 0.98 + bh + 0.02], [bx - bw / 2, by, bz + 0.98 + bh + 0.02], [1, 1, 1], ATLAS.uv['board'].slice(0, 4), [0, -1, 0]);
    // WC
    CFG['会場']['WC'].forEach(function (p, j) {          // 2026-12-18 第6: 灰色の箱をやめ、屋台と同じ 焼杉の小さな海の家に
      var wz = Math.max(hT(p[0] - 0.9, p[1] - 0.85), hT(p[0] + 0.9, p[1] + 0.85)), r = mulberry(5531 + j), WL = linB(G.vw), GL2 = linB(G.vg);
      var cx = p[0], cy = p[1], w = 1.9, d = 1.7, h = 2.45, x0 = cx - w / 2, x1 = cx + w / 2, yF = cy - d / 2, yB = cy + d / 2, CHW = [0.26, 0.22, 0.2], DWW = [0.80, 0.74, 0.64], n, i;
      function tn(c, k) { var f = 1 + (r() - 0.5) * k; return [c[0] * f, c[1] * f, c[2] * f]; }
      G.vw.box(cx, cy, wz - 0.3, w + 0.1, d + 0.1, 0.4, 0, C0.oldw);
      n = Math.round(w / 0.4); for (i = 0; i < n; i++) { var xa = x0 + i * w / n + 0.014, xb = x0 + (i + 1) * w / n - 0.014; WL.quad([xa, yB - 0.03, wz + 0.1], [xb, yB - 0.03, wz + 0.1], [xb, yB - 0.03, wz + h], [xa, yB - 0.03, wz + h], tn(CHW, 0.5)); WL.quad([xa, yF - 0.03, wz + 0.1], [xb, yF - 0.03, wz + 0.1], [xb, yF - 0.03, wz + h], [xa, yF - 0.03, wz + h], tn(CHW, 0.5)); }
      for (i = 0; i < 8; i++) { var za = wz + 0.1 + i * 0.3, zb2 = za + 0.275, c2 = tn(DWW, 0.14), c3 = tn(DWW, 0.14); WL.quad([x1, yF, za], [x1, yB, za], [x1, yB, zb2], [x1, yF, zb2], c2); WL.quad([x0, yB, za], [x0, yF, za], [x0, yF, zb2], [x0, yB, zb2], c3); }
      WL.quad([x1, yF, wz + 2.4], [x1, yB, wz + 2.4], [x1, yB, wz + h], [x1, yF, wz + h], mulc(DWW, 0.8)); WL.quad([x0, yB, wz + 2.4], [x0, yF, wz + 2.4], [x0, yF, wz + h], [x0, yB, wz + h], mulc(DWW, 0.8));
      WL.quad([cx - 0.34, yF - 0.05, wz + 0.1], [cx + 0.34, yF - 0.05, wz + 0.1], [cx + 0.34, yF - 0.05, wz + 1.95], [cx - 0.34, yF - 0.05, wz + 1.95], [0.62, 0.45, 0.28]);            // 戸(オーク)+ 板の すじ・取っ手
      for (i = 1; i < 4; i++) WL.quad([cx - 0.34 + i * 0.17 - 0.006, yF - 0.056, wz + 0.1], [cx - 0.34 + i * 0.17 + 0.006, yF - 0.056, wz + 0.1], [cx - 0.34 + i * 0.17 + 0.006, yF - 0.056, wz + 1.95], [cx - 0.34 + i * 0.17 - 0.006, yF - 0.056, wz + 1.95], [0.3, 0.2, 0.12]);
      WL.beam([cx + 0.24, yF - 0.07, wz + 0.85], [cx + 0.24, yF - 0.07, wz + 1.1], 0.016, 0.016, 5, [0.8, 0.8, 0.82], true);
      [cx - 0.38, cx + 0.38].forEach(function (px) { WL.beam([px, yF - 0.05, wz + 0.1], [px, yF - 0.05, wz + 1.98], 0.035, 0.035, 5, CHW, true); }); WL.box(cx, yF - 0.05, wz + 1.95, 0.8, 0.07, 0.05, 0, CHW);
      roofDress(WL, x0 - 0.25, x1 + 0.25, yF - 0.35, yB + 0.15, wz + h, wz + h + 0.4, 0.1, 4300 + j);
      WL.quad([x0 - 0.25, yB + 0.15, wz + h + 0.4], [x1 + 0.25, yB + 0.15, wz + h + 0.4], [x1 + 0.25, yF - 0.35, wz + h], [x0 - 0.25, yF - 0.35, wz + h], [0.52, 0.4, 0.3]);
      WL.quad([x0 - 0.25, yF - 0.35, wz + h - 0.12], [x1 + 0.25, yF - 0.35, wz + h - 0.12], [x1 + 0.25, yF - 0.35, wz + h + 0.1], [x0 - 0.25, yF - 0.35, wz + h + 0.1], tn([0.34, 0.29, 0.26], 0.2));
      addSign('wc', [cx - 0.6, yF - 0.07, wz + 2.04], [cx + 0.6, yF - 0.07, wz + 2.04], 0.3, [0, -1, 0]);
      GL2.sphere(cx + 0.78, yF - 0.18, wz + 2.0, 0.07, 6, 4, [1, 0.8, 0.5]); bulb(LY.venue, cx + 0.78, yF - 0.2, wz + 2.0, [1, 0.76, 0.46], 0.5, 0, 0);
      addRect(cx, cy, w / 2, d / 2, 0, 0.05);
    });
  }
  function drawBoard(l1, l2, l3) {          // 掲示板の絵(atlas の下の 512x256)を 書きかえる
    var g = ATLAS.g; g.save(); g.translate(0, 512); g.fillStyle = '#10213a'; g.fillRect(0, 0, 512, 256);
    g.strokeStyle = '#ffcf70'; g.lineWidth = 6; g.strokeRect(8, 8, 496, 240);
    g.fillStyle = '#ffcf70'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = '700 34px "Hiragino Sans","Noto Sans JP",sans-serif'; g.fillText('花火の浜', 256, 48);
    g.fillStyle = '#fff1da'; g.font = '800 70px "Hiragino Sans","Noto Sans JP",sans-serif'; g.fillText(l1, 256, 128);
    g.fillStyle = '#62c4ff'; g.font = '600 30px "Hiragino Sans","Noto Sans JP",sans-serif'; g.fillText(l2 || '', 256, 196);
    if (l3) { g.fillStyle = '#ff5aa5'; g.font = '600 24px "Hiragino Sans","Noto Sans JP",sans-serif'; g.fillText(l3, 256, 228); }
    g.restore(); ATLAS.tex.needsUpdate = true;
  }

  function buildFire(G) {
    CFG['会場']['たき火'].forEach(function (p, j) {
      var x = p[0], y = p[1], z = hT(x, y), k;
      for (k = 0; k < 6; k++) { var a = k / 6 * TAU + j, lx = Math.cos(a) * 0.5, ly = Math.sin(a) * 0.5; G.vw.beam([x + lx, y + ly, z + 0.08], [x - lx * 0.1, y - ly * 0.1, z + 0.75], 0.11, 0.08, 6, jit(C0.darkw, 0.4), true); }
      for (k = 0; k < 4; k++) { var b = k / 4 * TAU + 0.7 + j, sx = x + Math.cos(b) * 1.45, sy = y + Math.sin(b) * 1.45; G.vw.beam([sx - Math.sin(b) * 0.5, sy + Math.cos(b) * 0.5, hT(sx, sy) + 0.2], [sx + Math.sin(b) * 0.5, sy - Math.cos(b) * 0.5, hT(sx, sy) + 0.2], 0.2, 0.2, 7, jit(C0.drift, 0.2), true); addBlock(sx, sy, 0.45); }
      addBlock(x, y, 0.95);
      for (k = 0; k < 16; k++) { var f = R(); bulb(LY.venue, x + (R() - 0.5) * 0.7, y + (R() - 0.5) * 0.7, z + 0.3 + f * 0.7, f < 0.5 ? [1.0, 0.48, 0.14] : [1.0, 0.76, 0.3], 0.55 - f * 0.25, 6, 0); }
      for (k = 0; k < 14; k++) bulb(LY.venue, x + (R() - 0.5) * 0.6, y + (R() - 0.5) * 0.6, z + 0.7, [1.0, 0.7, 0.3], 0.07, 7, 2.5 + R() * 2.5);
      bulb(LY.venue, x, y, z + 0.1, [1.0, 0.45, 0.14], 3.0, 3, 0);                     // 地面を照らす あかるみ
      FLAMEP.push({ x: x, y: y, z: z + 0.1, s: 1, gr: 2.7, gz: null, ember: 0.42, seed: j * 3.1 });     // ゆらぐ炎(buildFlames)
    });
  }

  // 砂がわの 広い木の段(2026-12-26)。砂 → 段 → デッキ と 2歩で どこからでも 上がれる。前のふちの下に 足もとの灯り
  function buildDan(G) {
    var D = CFG['会場']['デッキ']['段']; if (!D) return;
    var A = D['内'], B = D['外'], n = A.length, z = D['高さ'], i, k, m;
    function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }
    for (i = 0; i + 1 < n; i++) {
      var a0 = A[i], a1 = A[i + 1], b0 = B[i], b1 = B[i + 1], wid = (Math.hypot(b0[0] - a0[0], b0[1] - a0[1]) + Math.hypot(b1[0] - a1[0], b1[1] - a1[1])) / 2, L = Math.hypot(b1[0] - b0[0], b1[1] - b0[1]);
      var rows = Math.max(3, Math.round(wid / 0.55)), cols = Math.max(2, Math.round(L / 3.4));
      G.vw.quad([a0[0], a0[1], z - 0.045], [a1[0], a1[1], z - 0.045], [b1[0], b1[1], z - 0.045], [b0[0], b0[1], z - 0.045], [0.07, 0.05, 0.04], null, [0, 0, 1]);
      for (k = 0; k < rows; k++) {
        var f0 = (k + 0.03) / rows, f1 = (k + 0.97) / rows, sh = (k % 2) * 0.5;            // 板は ふちに そって のびる(1列ごとに つぎ目を ずらす)
        for (m = -1; m < cols; m++) {
          var t0 = clamp((m + sh) / cols, 0, 1), t1 = clamp((m + 1 + sh) / cols, 0, 1); if (t1 - t0 < 0.01) continue;
          t0 += 0.004; t1 -= 0.004;
          var q = [mix(mix(a0, a1, t0), mix(b0, b1, t0), f0), mix(mix(a0, a1, t1), mix(b0, b1, t1), f0), mix(mix(a0, a1, t1), mix(b0, b1, t1), f1), mix(mix(a0, a1, t0), mix(b0, b1, t0), f1)];
          G.vw.quad([q[0][0], q[0][1], z], [q[1][0], q[1][1], z], [q[2][0], q[2][1], z], [q[3][0], q[3][1], z], jit(mixc(C0.drift, C0.oldw, 0.3 + R() * 0.4), 0.18), null, [0, 0, 1]);
        }
      }
    }
    // 前と 両わきの 板・ふちの あつい板・杭・足もとの灯り
    var E = [A[0]].concat(B, [A[n - 1]]);
    for (i = 0; i + 1 < E.length; i++) {
      var p = E[i], e = E[i + 1], l = Math.hypot(e[0] - p[0], e[1] - p[1]), dx = (e[0] - p[0]) / l, dy = (e[1] - p[1]) / l, nx = -dy, ny = dx;     // 外向き(北)
      G.vw.quad([p[0], p[1], z - 0.95], [e[0], e[1], z - 0.95], [e[0], e[1], z], [p[0], p[1], z], mulc(C0.oldw, 0.95), null, [nx, ny, 0]);
      G.vw.box((p[0] + e[0]) / 2 + nx * 0.03, (p[1] + e[1]) / 2 + ny * 0.03, z - 0.1, l + 0.08, 0.26, 0.12, Math.atan2(dy, dx), mulc(C0.drift, 1.04));
      var np = Math.max(1, Math.round(l / 2.2));
      for (k = 0; k < np; k++) {
        var t = (k + 0.5) / np, x = p[0] + (e[0] - p[0]) * t, y = p[1] + (e[1] - p[1]) * t, h = hT(x, y);
        if (h < z - 0.12) bulb(LY.venue, x + nx * 0.14, y + ny * 0.14, Math.max(h + 0.06, z - 0.2), C0.gold, 0.2, 8, 0);
        if (h < z - 0.9 && k % 2 === 0) G.vw.beam([x - nx * 0.2, y - ny * 0.2, h - 0.5], [x - nx * 0.2, y - ny * 0.2, z - 0.1], 0.13, 0.13, 6, jit(C0.darkw, 0.2));
      }
    }
  }

  function buildRopes(G) {
    var Rp = CFG['会場']['ロープ'], ropeC = [0.82, 0.72, 0.52];
    ['南がわ', '北がわ'].forEach(function (key) {
      var D = Rp[key]; if (!D) return;      // 2026-12-26 南がわは なくした
      var gaps = D['あき'], xs = [], x, k, i;
      for (x = D['x'][0]; x <= D['x'][1] + 0.01; x += 2.6) { var inG = false; for (k = 0; k < gaps.length; k++) if (x > gaps[k][0] - 0.01 && x < gaps[k][1] + 0.01) inG = true; if (!inG) xs.push(x); }
      for (k = 0; k < gaps.length; k++) { if (gaps[k][0] >= D['x'][0]) xs.push(gaps[k][0]); if (gaps[k][1] <= D['x'][1]) xs.push(gaps[k][1]); }
      xs.sort(function (a, b) { return a - b; });
      var prev = null, PH = 1.05;                                    // 杭は ぜんぶ 同じ高さ(地面から 1.05m)・同じ太さ
      for (i = 0; i < xs.length; i++) {
        var q = at(sAtX(xs[i])), px = q.x + q.nx * D['横'], py = q.y + q.ny * D['横'], pz = hT(px, py);
        if (pz < 0.5) { prev = null; continue; }
        G.vw.beam([px, py, pz - 0.15], [px, py, pz + PH], 0.075, 0.065, 6, mixc(C0.drift, C0.oldw, 0.45), true);
        G.vg.sphere(px, py, pz + PH + 0.08, 0.09, 6, 4, [1, 0.86, 0.55]);
        if (i % 2 === 0) bulb(LY.venue, px, py, pz + PH + 0.1, C0.gold, 0.2, 8, 0);
        addBlock(px, py, 0.1);
        if (prev) {
          var mid = [(prev[0] + px) / 2, (prev[1] + py) / 2], inGap = false;
          for (k = 0; k < gaps.length; k++) if (mid[0] > gaps[k][0] && mid[0] < gaps[k][1]) inGap = true;
          if (!inGap) {
            var pts = catenary([prev[0], prev[1], prev[2] + PH - 0.05], [px, py, pz + PH - 0.05], 0.22, 4);       // ゆるくたるむ ロープ(杭から杭へ つながる)
            for (k = 1; k < pts.length; k++) G.vw.beam(pts[k - 1], pts[k], 0.03, 0.03, 4, ropeC);
            addSeg(prev[0], prev[1], px, py, 0.07);
          }
        }
        prev = [px, py, pz];
      }
    });
  }

  function buildBargeBuoys(G) {
    // 2026-12-20 ノブさん「打ち上げの 下の 船を 豪華客船に。遠目だから 細かくなくていいけど、だからこそ ちゃんと描いて。
    //   大きめに。でも メインには しないで 控えめに」→ 長さ 50m の 白い客船(紺の 船底・金の線・4段の 客室・えんとつ・救命ボート・満艦飾)
    //   花火は 最上階(サンデッキ)から 打ち上げ、ナイアガラは 浜の側の 船べりに 張る
    var Bg = CFG['会場']['台船'], X = Bg['位置'][0], Y = Bg['位置'][1], LL = Bg['大きさ'][0], HW = Bg['大きさ'][1] / 2, xs = X - LL / 2, k, i, j, r = mulberry(7700221);
    var NAVY = [0.07, 0.1, 0.19], WH = [0.85, 0.85, 0.83], WH2 = [0.78, 0.78, 0.77], GOLDL = [0.72, 0.56, 0.3], ROOF = [0.6, 0.62, 0.64], GLS = [0.1, 0.14, 0.22], WB = G.vw, GB = G.vg;
    function hwAt(u) { if (u >= 1) return 0; if (u > 0.72) { var q = (u - 0.72) / 0.28; return HW * Math.sqrt(Math.max(0, 1 - q * q)); } if (u < 0.05) return HW * (0.88 + 0.12 * Math.sqrt(u / 0.05)); return HW; }
    function deckZ(u) { return 4.6 + 1.0 * Math.pow(u, 2.4); }          // 船首に むかって 少し 反りあがる
    function hp(u, sd, z, w) { return [xs + u * LL, Y + sd * w, z]; }
    function nrmOf(p0, p1, sd) { var dx = p1[0] - p0[0], dw = (p1[1] - p0[1]) * sd, l = Math.hypot(dx, dw) || 1; return [-dw / l, sd * dx / l, 0]; }
    // 船体(両側): 紺の 船底 → 白い 胴。金の 線を 2本
    var NS = 34;
    [1, -1].forEach(function (sd) {
      for (i = 0; i < NS; i++) {
        var u0 = i / NS, u1 = (i + 1) / NS, ub0 = Math.min(1, u0 * 1.1), ub1 = Math.min(1, u1 * 1.1);          // 船首は 下ほど 早く 細くなる(とがった 船首)
        var a0 = hp(u0, sd, -0.6, hwAt(ub0) * 0.93), a1 = hp(u1, sd, -0.6, hwAt(ub1) * 0.93), m0 = hp(u0, sd, 1.7, hwAt(Math.min(1, u0 * 1.05))), m1 = hp(u1, sd, 1.7, hwAt(Math.min(1, u1 * 1.05)));
        var t0 = hp(u0, sd, deckZ(u0), hwAt(u0)), t1 = hp(u1, sd, deckZ(u1), hwAt(u1)), n = nrmOf(t0, t1, sd);
        WB.quad(a0, a1, m1, m0, NAVY, null, n); WB.quad(m0, m1, t1, t0, WH, null, n);
        [[1.7, 1.86], [deckZ(u0) - 0.42, deckZ(u0) - 0.3]].forEach(function (zz, q) {
          var w0 = hwAt(u0) + 0.02, w1 = hwAt(u1) + 0.02, za = q ? deckZ(u0) - 0.42 : zz[0], zb = q ? deckZ(u1) - 0.42 : zz[0];
          WB.quad(hp(u0, sd, za, w0), hp(u1, sd, zb, w1), hp(u1, sd, zb + 0.14, w1), hp(u0, sd, za + 0.14, w0), GOLDL, null, n);
        });
        // 船の 甲板(上から 見える 所)
        if (sd > 0) WB.quad(hp(u0, -1, deckZ(u0), hwAt(u0)), hp(u1, -1, deckZ(u1), hwAt(u1)), hp(u1, 1, deckZ(u1), hwAt(u1)), hp(u0, 1, deckZ(u0), hwAt(u0)), [0.44, 0.34, 0.25], null, [0, 0, 1]);
      }
      // 丸窓(2列)
      for (var x = xs + 3.5; x < xs + LL * 0.86; x += 1.55) for (j = 0; j < 2; j++) if (r() < 0.62) { var u = (x - xs) / LL, w = hwAt(u) + 0.05, zc = 2.55 + j * 1.0; GB.quad([x - 0.22, Y + sd * w, zc - 0.22], [x + 0.22, Y + sd * w, zc - 0.22], [x + 0.22, Y + sd * w, zc + 0.22], [x - 0.22, Y + sd * w, zc + 0.22], r() < 0.3 ? [1.0, 0.9, 0.7] : [1.0, 0.74, 0.42], null, [0, sd, 0]); }
    });
    WB.quad([xs, Y - hwAt(0) * 0.93, -0.6], [xs, Y + hwAt(0) * 0.93, -0.6], [xs, Y + hwAt(0), deckZ(0)], [xs, Y - hwAt(0), deckZ(0)], WH2, null, [-1, 0, 0]);          // 船尾
    // 客室の 段(前が 丸い)
    function tier(xa, xb, hw, z0, z1, win) {
      var xf = xb - hw * 1.15, pts = [[xa, -hw]], q;
      for (q = 0; q <= 10; q++) { var an = -Math.PI / 2 + q / 10 * Math.PI; pts.push([xf + (xb - xf) * Math.cos(an), hw * Math.sin(an)]); }
      pts.push([xa, hw]);
      var cx0 = (xa + xb) / 2;
      for (q = 0; q < pts.length; q++) {
        var p0 = pts[q], p1 = pts[(q + 1) % pts.length], ex = p1[0] - p0[0], ey = p1[1] - p0[1], el = Math.hypot(ex, ey) || 1, nx = ey / el, ny = -ex / el;
        if (nx * ((p0[0] + p1[0]) / 2 - cx0) + ny * ((p0[1] + p1[1]) / 2) < 0) { nx = -nx; ny = -ny; }
        WB.quad([p0[0], Y + p0[1], z0], [p1[0], Y + p1[1], z0], [p1[0], Y + p1[1], z1], [p0[0], Y + p0[1], z1], WH, null, [nx, ny, 0]);
        if (q === pts.length - 1) continue;          // うしろの 壁は 窓なし
        var o1 = 0.03, wa = z0 + 0.85, wbz = z0 + 1.85;
        WB.quad([p0[0] + nx * o1, Y + p0[1] + ny * o1, wa], [p1[0] + nx * o1, Y + p1[1] + ny * o1, wa], [p1[0] + nx * o1, Y + p1[1] + ny * o1, wbz], [p0[0] + nx * o1, Y + p0[1] + ny * o1, wbz], GLS, null, [nx, ny, 0]);
        WB.quad([p0[0] + nx * 0.25, Y + p0[1] + ny * 0.25, z0 + 0.02], [p1[0] + nx * 0.25, Y + p1[1] + ny * 0.25, z0 + 0.02], [p1[0] + nx * 0.25, Y + p1[1] + ny * 0.25, z0 + 0.14], [p0[0] + nx * 0.25, Y + p0[1] + ny * 0.25, z0 + 0.14], WH2, null, [nx, ny, 0]);          // ベランダの へり
        var segL = el, nw = Math.max(1, Math.floor(segL / 1.7));
        for (var w2 = 0; w2 < nw; w2++) {
          if (r() > win) continue;
          var f0 = (w2 + 0.2) / nw, f1 = (w2 + 0.8) / nw, o2 = 0.06, wc = r() < 0.25 ? [1.0, 0.88, 0.66] : (r() < 0.5 ? [1.0, 0.72, 0.4] : [0.98, 0.78, 0.52]);
          GB.quad([p0[0] + ex * f0 + nx * o2, Y + p0[1] + ey * f0 + ny * o2, wa + 0.12], [p0[0] + ex * f1 + nx * o2, Y + p0[1] + ey * f1 + ny * o2, wa + 0.12], [p0[0] + ex * f1 + nx * o2, Y + p0[1] + ey * f1 + ny * o2, wbz - 0.12], [p0[0] + ex * f0 + nx * o2, Y + p0[1] + ey * f0 + ny * o2, wbz - 0.12], wc, null, [nx, ny, 0]);
        }
      }
      for (q = 1; q < pts.length - 1; q++) WB.tri3([pts[0][0], Y + pts[0][1], z1], [pts[q][0], Y + pts[q][1], z1], [pts[q + 1][0], Y + pts[q + 1][1], z1], ROOF, [0, 0, 1]);
      WB.tri3([pts[0][0], Y + pts[0][1], z1], [pts[pts.length - 1][0], Y + pts[pts.length - 1][1], z1], [pts[0][0], Y + pts[0][1] + 0.01, z1], ROOF, [0, 0, 1]);
    }
    tier(xs + 3, xs + LL * 0.86, HW - 0.25, 5.0, 7.4, 0.7);
    tier(xs + 5, xs + LL * 0.83, HW - 0.45, 7.4, 9.8, 0.66);
    tier(xs + 8, xs + LL * 0.78, HW - 0.75, 9.8, 12.2, 0.6);
    tier(xs + 14, xs + LL * 0.73, HW - 1.25, 12.2, 14.4, 0.5);
    // ブリッジの 窓(前)
    for (k = 0; k < 7; k++) { var ang = -0.55 + k * 0.183, bx = xs + LL * 0.73 - (HW - 1.25) * 1.15 + (HW - 1.25) * 1.15 * Math.cos(ang), by = (HW - 1.25) * Math.sin(ang); GB.quad([bx + 0.07, Y + by - 0.35, 13.1], [bx + 0.07, Y + by + 0.35, 13.1], [bx + 0.07, Y + by + 0.35, 13.9], [bx + 0.07, Y + by - 0.35, 13.9], [0.7, 0.85, 1.0], null, [Math.cos(ang), Math.sin(ang), 0]); }
    // えんとつ(白・金の帯・紺の ふち)
    var fx = xs + 17.5;
    WB.beam([fx, Y, 14.4], [fx - 1.4, Y, 19.4], 1.55, 1.3, 14, WH, false); WB.beam([fx - 1.12, Y, 18.4], [fx - 1.25, Y, 18.85], 1.37, 1.35, 14, GOLDL, false); WB.beam([fx - 1.4, Y, 19.4], [fx - 1.6, Y, 20.1], 1.3, 1.25, 14, NAVY, true);          // 船尾の 方へ 少し かたむける
    // マスト・レーダー
    var mx = xs + LL * 0.66;
    WB.beam([mx, Y, 14.4], [mx + 0.3, Y, 21.6], 0.13, 0.08, 6, [0.82, 0.82, 0.82]); WB.beam([mx + 0.2, Y - 1.4, 19.6], [mx + 0.2, Y + 1.4, 19.6], 0.06, 0.06, 4, [0.8, 0.8, 0.8]);
    WB.sphere(mx - 2.6, Y, 15.1, 0.62, 8, 5, [0.92, 0.92, 0.92]);
    // 救命ボート(だいだい)
    [1, -1].forEach(function (sd) { for (k = 0; k < 6; k++) { var lb = xs + 10 + k * 4.6; WB.beam([lb - 1.6, Y + sd * (HW + 0.15), 6.3], [lb + 1.6, Y + sd * (HW + 0.15), 6.3], 0.62, 0.62, 8, [0.88, 0.44, 0.12], true); WB.box(lb, Y + sd * (HW + 0.15), 6.62, 2.6, 0.9, 0.22, 0, [0.9, 0.88, 0.84]); } });
    // 打ち上げの 筒(サンデッキ)
    for (var rr = 0; rr < 4; rr++) { var rx = xs + 21 + rr * 4.6; WB.box(rx, Y, 14.4, 2.8, 1.1, 0.3, 0, [0.2, 0.2, 0.22]); for (k = 0; k < 4; k++) WB.beam([rx - 1.0 + k * 0.66, Y - 0.1, 14.6], [rx - 1.0 + k * 0.66, Y + 0.2, 15.6], 0.18, 0.18, 6, [0.26, 0.26, 0.28], true); }
    // ナイアガラの 線(浜の側の 船べり)
    var NGc = CFG['花火']['ナイアガラ'];
    if (NGc) {
      WB.beam([NGc['x'][0], NGc['y'], NGc['高さ']], [NGc['x'][1], NGc['y'], NGc['高さ']], 0.035, 0.035, 4, [0.18, 0.18, 0.2]);
      for (var nx2 = NGc['x'][0]; nx2 <= NGc['x'][1] + 0.01; nx2 += 6) WB.beam([nx2, NGc['y'], deckZ((nx2 - xs) / LL) - 0.05], [nx2, NGc['y'], NGc['高さ'] + 0.05], 0.04, 0.04, 4, [0.3, 0.3, 0.32]);
    }
    // 満艦飾(船首 → マスト → えんとつ → 船尾)の 小さな 電球。控えめな 暖かい色
    var bow = [xs + LL - 0.3, Y, deckZ(1) + 0.4], mt = [mx + 0.3, Y, 21.5], ft = [fx - 1.5, Y, 20.2], stn = [xs + 0.4, Y, deckZ(0) + 0.6];
    [[bow, mt, 2.2], [mt, ft, 1.2], [ft, stn, 2.4]].forEach(function (sg, q) {
      var a0 = sg[0], a1 = sg[1], len = Math.hypot(a1[0] - a0[0], a1[2] - a0[2]), nb = Math.round(len / 1.35);
      for (k = 0; k <= nb; k++) { var t = k / nb, z = a0[2] + (a1[2] - a0[2]) * t - sg[2] * 4 * t * (1 - t); bulb(LY.venue, a0[0] + (a1[0] - a0[0]) * t, Y, z, k % 3 === 0 ? [1.0, 0.78, 0.4] : [1.0, 0.9, 0.72], 0.11, 3, 0); }
    });
    // 甲板の へりの 小さな 灯り
    [1, -1].forEach(function (sd) { for (k = 0; k <= 20; k++) { var u2 = 0.04 + k * 0.042; bulb(LY.venue, xs + u2 * LL, Y + sd * (hwAt(u2) - 0.1), deckZ(u2) + 0.5, [1.0, 0.86, 0.62], 0.09, 3, 0); } });
    bulb(LY.venue, mx + 0.3, Y, 21.75, [1, 1, 0.95], 0.35, 3, 0);                                      // マストの 白
    bulb(LY.venue, xs + LL * 0.73 - 2, Y + HW - 1.0, 13.4, [1.0, 0.18, 0.15], 0.35, 4, 0);             // 左げん(浜の側)の 赤
    bulb(LY.venue, xs + LL * 0.73 - 2, Y - HW + 1.0, 13.4, [0.2, 1.0, 0.45], 0.35, 4, 0);              // 右げんの 緑
    bulb(LY.venue, xs + 0.3, Y, deckZ(0) + 1.2, [1, 1, 0.95], 0.3, 3, 0);                              // 船尾の 白
    // 安全ブイ(入れない線)
    var Bu = CFG['会場']['ブイ'], nb = 0;
    for (var bx = Bu['x'][0]; bx <= Bu['x'][1] + 0.01; bx += Bu['間かく']) {
      var red = nb++ % 2, c = red ? [0.86, 0.2, 0.22] : [0.92, 0.95, 0.98];
      G.vg.sphere(bx, Bu['y'], 0.15, 0.42, 7, 4, c);
      G.vw.beam([bx, Bu['y'], 0.5], [bx, Bu['y'], 1.1], 0.03, 0.03, 4, [0.5, 0.5, 0.5]);
      bulb(LY.venue, bx, Bu['y'], 1.2, red ? [1.0, 0.25, 0.25] : [1.0, 1.0, 1.0], 0.4, 4, 0);
    }
    S.parts.barge = 1; S.parts.buoys = nb;
  }

  // ================= 組み立て =================
  function buildAll() {
    if (built || !CFG || !H || !LN) return; built = true;
    var t0 = performance.now();
    KARUI = !!(window.__obra && __obra.karui && __obra.karui());
    initColors();
    BMAT = makeBulbMat();
    var root = new THREE.Group(); root.name = '花火の浜'; H.scene.add(root); S.root = root;
    var W = new Batch(), CL = new Batch(), GL = new Batch(), GS = new Batch(), DD = new Batch(), FD = new Batch();        // 材料ごとに 1つ(木・布・あかり・食べ物)。木の中に 金属も入れる
    var G = { pb: W, pw: W, vw: W, vm: W, pc: CL, vc: CL, pg: GL, pgd: GL, vg: GL, vs: GS, vd: DD, fd: FD };
    var ONE = new Layer(); LY.path = ONE; LY.venue = ONE; LY.detail = ONE;       // 光の点も 1つにまとめる
    SIGNB = new Batch();
    // 看板の絵
    var list = [], Z = CFG['会場']['屋台']['店'];
    Z.forEach(function (sh, k) { list.push({ k: 'stall' + k, t: sh['名'], w: 1, bg: sh['看板の地'], fg: sh['看板の字'], serif: 1 }); });
    list.push({ k: 'hanabi', t: 'HANABI NIGHT', w: 2, bg: '#10213a', fg: '#ffcf70', serif: 1 }); list.push({ k: 'hama', t: '花火の浜 →', w: 2, bg: '#10213a', fg: '#fff1da', serif: 1 });
    list.push({ k: 'hq', t: 'INFO', w: 1, bg: '#262220', fg: '#f3e3c3', serif: 1 }); list.push({ k: 'wc', t: 'WC', w: 1, bg: '#262220', fg: '#f3e3c3', serif: 1 });
    ASOBI = (!/[?&]asobi=0/.test(location.search) && window.OBRA_hamabeAsobi) || null;          // 2026-12-19 浜の あそび(願いの花火・マシュマロ・屋台めぐり)。?asobi=0 で 入らない
    if (ASOBI && ASOBI.signs) { try { ASOBI.signs(list); } catch (e) { console.error('浜の あそび 看板', e); ASOBI = null; } }
    makeAtlas(list);
    buildDeck(G);
    // 浜みち
    buildPath(G);
    var ar = CFG['道']['到着の門'], q0 = at(sAtX(ar['位置'][0])), aang = Math.atan2(q0.ty, q0.tx);
    gate(G, q0.x, q0.y, aang, ar['幅'], ar['高さ'], 'hama', true, 3.6, 0.7);
    // 会場
    var gt = CFG['会場']['ゲート'], q1 = at(sAtX(gt['位置'][0])), gang = Math.atan2(q1.ty, q1.tx);
    gate(G, q1.x, q1.y, gang, gt['幅'], gt['高さ'], 'hanabi', false, 5.6, 0.7);
    FLAMEP = []; buildStage(G); buildStalls(G); buildSheets(G);
    buildTentWc(G); buildFire(G); buildRopes(G); buildDan(G); buildBargeBuoys(G);
    try { buildFlames(root); } catch (e) { console.error('たき火の炎', e); FLM = null; }
    if (ASOBI) {          // あそびの 形は ここで 同じ材料の形に 入れる(描く回数を ふやさない)
      try {
        ASOBI.build({ THREE: THREE, H: H, CFG: CFG, G: G, C0: C0, root: root, KARUI: KARUI, LY: ONE, R: R, TAU: TAU, DECK_Z: DECK_Z,
          bulb: bulb, strand: strand, catenary: catenary, linB: linB, lin: lin, col: col, mulc: mulc, mixc: mixc, jit: jit, mulberry: mulberry, Batch: Batch,
          addBlock: addBlock, addRect: addRect, addSeg: addSeg, addSign: addSign, at: at, sAtX: sAtX, hT: hT, inDeck: inDeck, deck: function () { return DECK; },
          deckLight: function (x, y, k) { DECKL.push([x, y, k]); }, setBlock: function (fn) { XBLOCK = fn; },
          fwShared: function () { if (!FW.MAT) makeFwMats(); return fwShared(); }, fwMat: function (sh, mir) { return fwMatMake(sh, mir || 0); }, fwU: function () { return FW.U; },
          emitShell: emitShell,
          fw: { SOU: FW_SOU, root: function () { return FW.root; }, chunks: function () { return FW.loaded ? FW.loaded.chunks : null; }, time: fwTime, dur: function () { return FW.loaded ? FW.loaded.dur : 0; }, U: function () { return FW.U; }, live: function () { return showState(Date.now()).cur; }, start: fwStartPick, stop: fwStopMine, mine: function () { return !!(FW.test && FW.test.mine); }, sound: function () { return FW.sound; }, soundSet: fwSoundSet },
          warm: function (m, k) { WARM.push([m, k]); }, vis: function (o, c, r, lim) { VIS.push({ o: o, c: c, r: r, lim: lim }); }, fwColors: function () { return CFG['花火']['色']; }, night: function () { return NIGHT; } });
      } catch (e) { console.error('浜の あそび', e); ASOBI = null; XBLOCK = null; }
    }
    // 材料ごとに 1つの形にする(木・布・あかり・看板 = 描く回数 4)+ 光の点 1つ
    var matWood = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffa860, emissiveIntensity: 0 }); WARM.push([matWood, 0.10]); FW.wood = matWood;       // 夜は あかりの照り返しで ほんのり 暖かく
    var matCloth = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    var matGlow = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 });
    matGlow.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); };
    GLOWM.push(matGlow);
    W.mesh(matWood, root, '木(竹・板・柱・デッキ・屋台)'); CL.mesh(matCloth, root, '布・葉'); GL.mesh(matGlow, root, 'あかり(ガラス・穴・窓)');
    SIGNM = new THREE.MeshBasicMaterial({ map: ATLAS.tex, color: 0x9a9a9a }); SIGNB.mesh(SIGNM, root, '看板と掲示板');
    var matGlass = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.2, side: THREE.DoubleSide, depthWrite: false, emissive: 0x405060, emissiveIntensity: 0.25 });
    var gm = GS.mesh(matGlass, root, 'ガラス(風よけ・ケース)'); if (gm) gm.renderOrder = 2;
    // 2026-12-20 食べ物(tabemono.js の なめらかな形): 少し つやの ある 材料。夜は 屋台の あかりで ほんのり 色が 浮く(光る ほどではない)
    var matFood = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 30, specular: 0x262626, emissive: 0xffd2a0, emissiveIntensity: 0, side: THREE.DoubleSide });
    matFood.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); };
    WARM.push([matFood, 0.32]); var fm = FD.mesh(matFood, root, '屋台の食べ物'); S.foodTri = FD.I.length / 3;
    if (fm) { var fc = [42, -527]; VIS.push({ o: fm, c: fc, r: 24, lim: 70 }); }
    var matDay = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }); DAYM = DD.mesh(matDay, root, '昼だけの飾り(店の前の黒板・植木・ブランケットのかご)'); if (DAYM) DAYM.visible = NIGHT < 0.45;
    buildWarm(root); buildAudience(root);
    giveCrowd();
    var cV = [20, -600], rV = 112;
    layerPoints(ONE, root, '光の点', cV, rV, CFG['遠くを消す']['会場']);
    VIS.push({ o: root, c: cV, r: rV, lim: CFG['遠くを消す']['会場'] });
    S.groups = { root: root };
    READY = true; S.ok = true; S.ms = Math.round(performance.now() - t0);
    try { fwPanelBuild(); } catch (e) { console.error('花火の 画面', e); }
    night(NIGHT);
  }


  // ================= 観客(花火の時だけ出る。1つの形にまとめた 小さな人形 約20人。さわれない・歩きまわらない) =================
  var AUDC = {
    coat: ['#c9475e', '#2f6f8f', '#d9b13a', '#6b8f4a', '#8e6bb8', '#e0884a', '#3a4a6a', '#d98aa8', '#f2efe6', '#5a7a8a', '#b8372e', '#2a5a3a', '#e8c8a0', '#7a3a5a', '#1f2a44', '#c8d8e0'],
    pants: ['#2a2f40', '#3a3a3a', '#4a3a2a', '#35405a', '#6a5a3a', '#5a2a2a', '#8a8a92', '#2a4a4a'],
    skin: ['#f0c8a0', '#d9a074', '#a8704a', '#7a4a30', '#f4d6b8'],
    hat: ['#c9475e', '#f2efe6', '#2f6f8f', '#d9b13a', '#222222', '#6b8f4a'],
    hair: ['#1c1410', '#2a1c14', '#4a3020', '#6a4a2a', '#a8742e', '#d8b866', '#b8b8b8', '#e8e8e0', '#7a2a1c', '#3a2a3a']
  };
  function aPerson(B, x, y, z0, pose, yaw, r) {
    var fx = Math.sin(yaw), fy = -Math.cos(yaw), lx = -fy, ly = fx;        // 前(海の方)と 横
    function P(f, l, h) { return [x + fx * f + lx * l, y + fy * f + ly * l, z0 + h]; }
    function pick(L) { return col(L[Math.floor(r() * L.length)]); }
    var coat = pick(AUDC.coat), pants = pick(AUDC.pants), skin = pick(AUDC.skin), hat = r() < 0.3 ? pick(AUDC.hat) : null, hair = pick(AUDC.hair), sc = 0.9 + r() * 0.18;
    var sit = pose === 'sit', up = pose === 'point' ? 1 : (pose === 'cheer' ? 2 : 0), hip = (sit ? 0.08 : 0.82 * sc), tl = sit ? 0.14 + r() * 0.1 : (up ? -0.05 : 0.02 + r() * 0.05), sh = hip + 0.58 * sc;      // tl = 上半身の 前へのかたむき(すわる人は 背中を 丸める)
    var hf = tl + (sit ? 0.1 : (up ? -0.06 : -0.04)), hh = sh + (sit ? 0.15 : 0.2);             // 頭の位置(すわる人は 前に さがる・立つ人は 空を見上げる)
    var sw = r() < 0.5 ? 0.06 : -0.06;                                                         // 立つ人の 足の ずれ
    if (sit) { B.beam(P(0, -0.09, hip), P(0.42, -0.09, hip + 0.04), 0.075, 0.065, 6, pants, true); B.beam(P(0, 0.09, hip), P(0.42, 0.09, hip + 0.04), 0.075, 0.065, 6, pants, true); B.beam(P(0.42, -0.09, hip + 0.04), P(0.45, -0.09, hip - 0.4), 0.062, 0.055, 6, pants, true); B.beam(P(0.42, 0.09, hip + 0.04), P(0.45, 0.09, hip - 0.4), 0.062, 0.055, 6, pants, true); }
    else { B.beam(P(sw, -0.09, 0.02), P(0, -0.09, hip), 0.065, 0.075, 6, pants, true); B.beam(P(-sw, 0.09, 0.02), P(0, 0.09, hip), 0.065, 0.075, 6, pants, true); }
    B.beam(P(0, 0, hip - 0.04), P(tl, 0, sh), 0.17, 0.15, 8, coat, true);                  // からだ(かたむく)
    if (r() < 0.45) B.beam(P(tl * 0.9 + 0.02, -0.15, sh - 0.04), P(tl * 0.9 + 0.02, 0.15, sh - 0.04), 0.06, 0.06, 6, pick(AUDC.coat), true);        // えり巻き・かた掛け
    B.sphere(x + fx * hf, y + fy * hf, z0 + hh, 0.125, 8, 6, skin);                          // 頭
    B.sphere(x + fx * (hf - 0.03), y + fy * (hf - 0.03), z0 + hh + 0.03, 0.134, 8, 5, hat || hair);     // かみ・ぼうし(うしろ寄り)
    if (!hat && r() < 0.35) B.sphere(x + fx * (hf - 0.1), y + fy * (hf - 0.1), z0 + hh + 0.0, 0.09, 6, 4, hair);                              // うしろ髪(まとめ髪・もこもこ)
    var arm = mulc(coat, 0.92), sy = sh - 0.08, a0 = tl;
    if (up === 2) { B.beam(P(a0, -0.2, sy), P(a0 + 0.05, -0.3, sy + 0.5), 0.05, 0.045, 6, arm, true); B.beam(P(a0, 0.2, sy), P(a0 + 0.05, 0.3, sy + 0.5), 0.05, 0.045, 6, arm, true); }
    else if (up === 1) { B.beam(P(a0, 0.2, sy), P(a0 + 0.3, 0.32, sy + 0.5), 0.05, 0.045, 6, arm, true); B.beam(P(a0, -0.2, sy), P(a0 + 0.05, -0.24, sy - 0.5), 0.05, 0.045, 6, arm, true); }
    else if (sit) { B.beam(P(a0, -0.2, sy), P(0.3, -0.16, sy - 0.32), 0.05, 0.045, 6, arm, true); B.beam(P(a0, 0.2, sy), P(0.3, 0.16, sy - 0.32), 0.05, 0.045, 6, arm, true); }
    else { B.beam(P(a0, -0.2, sy), P(a0 + 0.02, -0.24, sy - 0.5), 0.05, 0.045, 6, arm, true); B.beam(P(a0, 0.2, sy), P(a0 + 0.02, 0.24, sy - 0.5), 0.05, 0.045, 6, arm, true); }
  }
  function buildAudience(root) {
    if (CFG['会場']['観客の数'] === 0) { S.parts.audience = 0; return; }       // 住民と社員と店の人がいるので、顔なしの観客は やめた(2026-12-18)
    var B = new Batch(), r = mulberry(20261224), zt = DECK_Z, n = 0, i;
    var poses = ['stand', 'sit', 'sit', 'point', 'sit', 'cheer', 'sit'];
    for (i = 0; i < BENCHL.length; i += 2) {                          // ベンチ: 1つおきに 1人(いない席も)
      var bn = BENCHL[i], cx = bn[0] + (r() - 0.5) * (bn[2] - 1.2), ps = r() < 0.85 ? 'sit' : 'point';
      aPerson(B, cx, bn[1] - 0.06, zt + 0.44, ps, (r() - 0.5) * 0.5, r); n++;
      if (n >= 11) break;
    }
    var rail = [29, 33.5, 39, 45, 51, 56].slice(0, 5), k;
    rail.forEach(function (rx, j) {                                    // 手すりぎわに 立つ(海を向いて)
      var ry = -566.6; while (ry < -548 && (!inDeck(rx, ry - 0.7) || inDeck(rx, ry - 1.6))) ry += 0.3;
      aPerson(B, rx + (r() - 0.5), ry, zt, poses[(j * 3 + 1) % poses.length] === 'sit' ? 'stand' : poses[(j * 3 + 1) % poses.length], (r() - 0.5) * 0.5, r); n++;
    });
    var order = [0, 3, 6, 9, 12, 15, 18]; for (k = 0; k < order.length && n < 21; k++) {       // シートに すわる 2人
      var sh = SHEETL[order[k] % Math.max(1, SHEETL.length)]; if (!sh) continue;
      for (var m = 0; m < 2; m++) { var px = sh[0] + (m ? 0.65 : -0.65), py = sh[1] + 0.1; aPerson(B, px, py, hT(px, py) + 0.1, r() < 0.8 ? 'sit' : 'cheer', (r() - 0.5) * 0.5, r); n++; if (n >= 21) break; }
    }
    var mat = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0.55 });
    mat.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); };      // 色そのままに 自分でも ほんのり 明るい
    AUD = B.mesh(mat, root, '観客'); if (AUD) { AUD.visible = false; AUD.userData.n = n; }
    S.parts.audience = n;
  }

  // ================= たき火の炎(2026-12-19): 板を 交差させた ゆらぐ炎・熱い芯・おき火・砂の 丸い照り。全部の火で 1つの形(描く回数 +1) =================
  //   色は シェーダーで 自分で 光る(昼も 夜も「火」と 分かる)。夜は 光が まわりに にじむ(半分 足し算)、昼は 炎の形が 見えるよう 色を 濃く。
  function buildFlames(root) {
    if (!FLAMEP.length) return;
    var P = [], F = [], Gd = [], I = [], n = 0, rr = mulberry(4471);
    function V(x, y, z, u, v, kind, seed, hgt) { P.push(x, z, -y); F.push(u, v, kind, seed); Gd.push(hgt, 0); return n++; }
    function tongue(cx, cy, z0, w, h, kind, seed, rot) {          // 3枚の 板を 60度ずつ 交差(上ほど ゆれる)
      var ROWS = 5, pl, r;
      for (pl = 0; pl < 3; pl++) {
        var a = rot + pl * Math.PI / 3, dx = Math.cos(a) * w, dy = Math.sin(a) * w, base = n;
        for (r = 0; r <= ROWS; r++) { var v = r / ROWS, zz = z0 + v * h; V(cx - dx, cy - dy, zz, -1, v, kind, seed, h); V(cx + dx, cy + dy, zz, 1, v, kind, seed, h); }
        for (r = 0; r < ROWS; r++) { var q = base + r * 2; I.push(q, q + 1, q + 3, q, q + 3, q + 2); }
      }
    }
    function flat(cx, cy, rad, zf, kind, seed, N) {                // 地面(砂・机)に 沿う 丸い 板
      var base = n, i, j;
      for (j = 0; j <= N; j++) for (i = 0; i <= N; i++) { var u = i / N * 2 - 1, v = j / N * 2 - 1, x = cx + u * rad, y = cy + v * rad; V(x, y, zf === null ? hT(x, y) + 0.05 : zf, u, v, kind, seed, 0); }
      for (j = 0; j < N; j++) for (i = 0; i < N; i++) { var q = base + j * (N + 1) + i; I.push(q, q + 1, q + N + 2, q, q + N + 2, q + N + 1); }
    }
    FLAMEP.forEach(function (f) {
      var s = f.s, k, nT = KARUI ? 4 : 6;
      flat(f.x, f.y, f.gr, f.gz, 1, f.seed, f.gz === null ? 6 : 2);                                      // 砂の 丸い照り
      flat(f.x, f.y, f.ember, f.gz === null ? null : f.z + 0.005, 3, f.seed + 1, 1);                      // おき火(赤く 光る 炭)
      for (k = 0; k < nT; k++) {                                                                          // まわりの 炎(オレンジ〜赤)
        var a = k / nT * TAU + rr() * 0.6, rd = (0.08 + rr() * 0.14) * s;
        tongue(f.x + Math.cos(a) * rd, f.y + Math.sin(a) * rd, f.z + 0.04 * s, (0.13 + rr() * 0.07) * s, (0.62 + rr() * 0.5) * s, 0, f.seed + k * 1.37, rr() * 3);
      }
      tongue(f.x, f.y, f.z + 0.02 * s, 0.2 * s, 1.18 * s, 0, f.seed + 9.1, 0.3);                          // まんなかの 大きい炎
      tongue(f.x + 0.03 * s, f.y - 0.02 * s, f.z + 0.03 * s, 0.11 * s, 0.62 * s, 2, f.seed + 4.4, 0.9);   // 熱い芯(白っぽい 黄色)
      if (!KARUI) tongue(f.x - 0.05 * s, f.y + 0.04 * s, f.z + 0.03 * s, 0.09 * s, 0.45 * s, 2, f.seed + 2.2, 0.1);
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aF', new THREE.Float32BufferAttribute(F, 4)); g.setAttribute('aG', new THREE.Float32BufferAttribute(Gd, 2));
    g.setIndex(I); g.computeBoundingSphere();
    FLM = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uNight: { value: NIGHT } },
      transparent: true, depthWrite: false, side: THREE.DoubleSide,
      blending: THREE.CustomBlending, blendEquation: THREE.AddEquation, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,      // 色は 足す・うしろは 不透明さの分だけ かくす
      vertexShader: [
        'attribute vec4 aF; attribute vec2 aG; uniform float uT; varying vec4 vF;',
        'void main(){',
        '  vec3 p = position; vF = aF;',
        '  if (aF.z == 0.0 || aF.z == 2.0) {',
        '    float v = aF.y, s = aF.w, h = aG.x, by = p.y - v * h;',
        '    float fl = 1.0 + 0.13 * sin(uT * 7.3 + s * 5.1) + 0.07 * sin(uT * 13.1 + s * 2.3);',
        '    p.y = by + (p.y - by) * fl;',
        '    float b = pow(v, 1.6) * h;',
        '    p.x += b * (0.16 * sin(uT * 2.3 + s) + 0.07 * sin(uT * 6.1 + s * 3.0));',
        '    p.z += b * (0.16 * cos(uT * 1.9 + s * 1.7) + 0.07 * sin(uT * 5.3 + s * 2.0));',
        '  }',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(p, 1.0);',
        '}'].join('\n'),
      fragmentShader: [
        'uniform float uT; uniform float uNight; varying vec4 vF;',
        'void main(){',
        '  float u = vF.x, v = vF.y, k = vF.z, s = vF.w;',
        '  if (k == 1.0) {',                                                   // 砂の 丸い照り(足し算だけ)
        '    float r = length(vec2(u, v)); if (r > 1.0) discard;',
        '    float a = pow(1.0 - r, 1.7) * mix(0.2, 0.85, uNight) * (0.86 + 0.1 * sin(uT * 8.7 + s) + 0.05 * sin(uT * 21.0));',
        '    gl_FragColor = vec4(vec3(1.0, 0.56, 0.2) * a, 0.0); return;',
        '  }',
        '  if (k == 3.0) {',                                                   // おき火
        '    float r = length(vec2(u, v)); if (r > 1.0) discard;',
        '    float e = 0.55 + 0.45 * sin(u * 9.0 + uT * 1.7 + s) * sin(v * 8.0 - uT * 1.3);',
        '    float a = smoothstep(1.0, 0.55, r);',
        '    vec3 c = mix(vec3(0.75, 0.12, 0.03), vec3(1.0, 0.72, 0.25), clamp(e * (1.1 - r), 0.0, 1.0));',
        '    gl_FragColor = vec4(c * a, a * 0.92); return;',
        '  }',
        '  float n = sin(v * 7.0 - uT * 9.0 + s * 6.0) * 0.5 + sin(v * 13.0 - uT * 14.0 + s * 3.0) * 0.25;',
        '  float uu = u + n * 0.3 * v;',
        '  float hw = v < 0.22 ? mix(0.5, 1.0, v / 0.22) : pow(max(0.0, (1.0 - v) / 0.78), 0.85);',
        '  hw *= 0.9 + 0.1 * sin(uT * 11.0 + s * 9.0);',
        '  float r = abs(uu) / max(hw, 0.001);',
        '  float a = smoothstep(1.0, 0.45, r) * smoothstep(0.0, 0.08, v) * smoothstep(1.0, 0.8 + 0.12 * sin(uT * 8.0 + s), v);',
        '  if (a < 0.01) discard;',
        '  float h = max(r * 0.85, v * 0.95) * (k == 2.0 ? 0.5 : 1.0);',
        '  vec3 c = mix(vec3(1.0, 0.97, 0.8), vec3(1.0, 0.68, 0.16), smoothstep(0.12, 0.55, h));',
        '  c = mix(c, mix(vec3(0.95, 0.3, 0.05), vec3(0.85, 0.2, 0.04), 1.0 - uNight), smoothstep(0.55, 1.0, h));',
        '  float occ = mix(0.92, 0.4, uNight);',                               // 昼は 形を はっきり・夜は 光が にじむ
        '  gl_FragColor = vec4(c * a, a * occ);',
        '}'].join('\n')
    });
    var m = new THREE.Mesh(g, FLM); m.name = 'たき火の炎'; m.renderOrder = 4; root.add(m);
  }

  // ================= 夜の 暖かい あかり(砂とデッキの上に ほんのり。ライトは使わない=足すだけの色) =================
  function buildWarm(root) {
    var B = new Batch(), x, y, cell = 2, k, warm = [1.0, 0.6, 0.27];
    function sandG(px, py) {
      var d = distToPath(px, py), g = 0.5 * Math.exp(-(d / 6) * (d / 6));
      for (var i = 0; i < BAML.length; i++) { var dx = BAML[i][0] - px, dy = BAML[i][1] - py; if (dx * dx + dy * dy < 12) g += 0.4 * Math.exp(-(dx * dx + dy * dy) / 2.4); }
      return Math.min(1.1, g);
    }
    for (x = -58; x < 78; x += cell) for (y = -582; y < -514; y += cell) {
      var cx = x + cell / 2, cy = y + cell / 2, inVen = cx > 8 && cx < 74 && cy > -576 && cy < -522;
      if (!inVen && distToPath(cx, cy) > 11) continue;
      var h0 = hT(x, y), h1 = hT(x + cell, y), h2 = hT(x + cell, y + cell), h3 = hT(x, y + cell);
      if (Math.min(h0, h1, h2, h3) < 0.42 || inDeck(cx, cy) || inDan(cx, cy)) continue;
      var f = 0.07;
      B.quadC([x, y, h0 + 0.035], [x + cell, y, h1 + 0.035], [x + cell, y + cell, h2 + 0.035], [x, y + cell, h3 + 0.035], mulc(warm, sandG(x, y) * f), mulc(warm, sandG(x + cell, y) * f), mulc(warm, sandG(x + cell, y + cell) * f), mulc(warm, sandG(x, y + cell) * f));
    }
    var zt = DECK_Z + 0.03, dc = 0.8;
    function deckG(px, py) { var g = 0.1; for (var i = 0; i < DECKL.length; i++) { var dx = DECKL[i][0] - px, dy = DECKL[i][1] - py, d2 = dx * dx + dy * dy; if (d2 < 16) g += DECKL[i][2] * Math.exp(-d2 / 2.8); } return Math.min(1.1, g); }
    for (x = DECK.bb[0]; x < DECK.bb[2]; x += dc) for (y = DECK.bb[1]; y < DECK.bb[3]; y += dc) {
      if (!inDeck(x + dc / 2, y + dc / 2) || !inDeck(x + 0.05, y + 0.05) || !inDeck(x + dc - 0.05, y + dc - 0.05)) continue;
      var e = 0.12;
      B.quadC([x, y, zt], [x + dc, y, zt], [x + dc, y + dc, zt], [x, y + dc, zt], mulc(warm, deckG(x, y) * e), mulc(warm, deckG(x + dc, y) * e), mulc(warm, deckG(x + dc, y + dc) * e), mulc(warm, deckG(x, y + dc) * e));
    }
    WARMM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    B.mesh(WARMM, root, '夜の暖かい あかり(砂・デッキ)');
    root.children[root.children.length - 1].renderOrder = 2; WARMO = root.children[root.children.length - 1];
  }

  // ================= 花火(GPU で動く光の点。時刻は日本時間の時計・形は 時刻から決まる) =================
  var FW = { loaded: null, T: -99, pin: null, sound: false, ctx: null, noise: null, panel: null, test: null, tAcc: 0, pAcc: 0, lastBoard: '', ptr: 0, nsl: null, nslT: 0, U: null, UM: null, MAT: null, MATM: null, root: null };
  function pad2(n) { return (n < 10 ? '0' : '') + n; }
  function jstParts(ms) { var d = new Date(ms + 9 * 3600e3); return { y: d.getUTCFullYear(), m: d.getUTCMonth() + 1, d: d.getUTCDate(), dow: d.getUTCDay() }; }
  function slotMs(y, m, d, hhmm) { var a = String(hhmm).split(':'); return Date.UTC(y, m - 1, d, (+a[0]) - 9, +a[1], 0); }          // 日本時間 → 世界時
  function fwByou(ms) { var dj = window.OBRA_DEJI; return dj && dj.toki(ms) ? dj.byou : CFG['花火']['毎晩']['秒']; }          // 毎晩の 花火の 長さ。年末年始は 10分(ぜんぶ スターマイン)
  function slotsAround(now) {
    var F = CFG['花火'], out = [], base = now - 86400e3, k;
    for (k = 0; k < 11; k++) {
      var P = jstParts(base + k * 86400e3), tag = pad2(P.m) + '-' + pad2(P.d), id = P.y + '-' + tag;
      out.push({ id: id + ' n', kind: 'nightly', start: slotMs(P.y, P.m, P.d, F['毎晩']['時']), dur: fwByou(slotMs(P.y, P.m, P.d, F['毎晩']['時'])), name: '夜の花火', hhmm: F['毎晩']['時'] });
      if (P.dow === 6) out.push({ id: id + ' s', kind: 'sat', start: slotMs(P.y, P.m, P.d, F['土曜']['時']), dur: F['土曜']['秒'], name: '土曜の長い花火', hhmm: F['土曜']['時'] });
      (F['特別の日'] || []).forEach(function (sp) { if (sp['月日'] === tag) out.push({ id: id + ' x' + sp['時'], kind: 'special', start: slotMs(P.y, P.m, P.d, sp['時']), dur: sp['秒'], name: sp['名前'], hhmm: sp['時'], xmas: tag.indexOf('12-') === 0 && tag <= '12-25' }); });
    }
    out.sort(function (a, b) { return a.start - b.start; }); return out;
  }
  function showState(now) {
    var sl = slotsAround(now), cur = null, nxt = null;
    for (var i = 0; i < sl.length; i++) { var s = sl[i]; if (now >= s.start && now < s.start + s.dur * 1000) cur = cur || s; else if (s.start > now && !nxt) nxt = s; }
    return { cur: cur, nxt: nxt };
  }
  function hashStr(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function pick(r, W) { var tot = 0, k; for (k in W) if (k !== 'メモ') tot += W[k]; var u = r() * tot; for (k in W) { if (k === 'メモ') continue; u -= W[k]; if (u <= 0) return k; } return 'ぼたん'; }
  // 1つの ショー = 玉の ならび(いつ・どこで・どんな形で・どんな色で)。同じ 種(seed)なら 同じ
  function hxCtx(ms) { var dj = window.OBRA_DEJI; return { toki: ms && dj ? dj.toki(ms) : '', nen: ms && dj ? dj.nen(ms) : 0, mulberry: mulberry, col: col, lerp: lerp, clamp: clamp, CFG: CFG }; }
  function genShow(seed, dur, kind, nTest, xmas, ms) {          // ms = 始まる時刻(年末年始の スターマインを 入れるか)
    // 2026-12-20 花火の 景(1分ごとの テーマ。hanabi_keshiki.js)。?keshiki=0 で 前の 花火
    if (dur >= 240 && kind !== 'finale' && !nTest && window.OBRA_HANABI && !/[?&]keshiki=0/.test(location.search)) { try { return window.OBRA_HANABI.gen(seed, dur, kind, xmas, hxCtx(ms)); } catch (e) { console.error('花火の景', e); } }
    var r = mulberry(seed), F = CFG['花火'], pl = F['打ち上げ場所'], shells = [], gap = F['玉の間(秒)'], W = kind === 'special' ? F['特別の日の形の割合'] : F['ふだんの形の割合'];
    var pals = xmas ? F['クリスマスの色'].concat(F['色']) : F['色'], sz = pl['大きさ'] || [0.45, 1], X0 = pl['ひらく場所のx'][0], X1 = pl['ひらく場所のx'][1];
    var WF = {}, kk; for (kk in W) if (kk !== 'しだれ') WF[kk] = W[kk];            // フィナーレは しだれ以外(さいごに しだれを 1つ)
    function shell(tb, kindT, o) {
      o = o || {}; var s0 = o.s !== undefined ? o.s : lerp(sz[0], sz[1], r()), sn = clamp((s0 - sz[0]) / Math.max(0.01, sz[1] - sz[0]), 0, 1);
      var cz = lerp(pl['ひらく高さ'][0], pl['ひらく高さ'][1], clamp(0.75 * sn + 0.25 * r(), 0, 1)), rise = 2.1 + cz / 100 * 1.1, pal = pals[Math.floor(r() * pals.length)], ty = kindT || pick(r, o.fin ? WF : W);
      var cx = o.x !== undefined ? o.x : lerp(X0, X1, r()), cy = lerp(pl['ひらく場所のy'][0], pl['ひらく場所のy'][1], r());
      shells.push({ tb: tb, rise: rise, lx: pl['台船'][0] + lerp(pl['はば'][0], pl['はば'][1], r()), ly: pl['台船'][1], lz: pl['高さ'], cx: cx, cy: cy, cz: cz, type: ty, sz: s0, c1: col(pal[0]), c2: col(pal[1]), seed: Math.floor(r() * 1e6) });
    }
    function xAt(u) { return lerp(X0 + 8, X1 - 8, 0.06 + 0.88 * clamp(u, 0, 1)); }
    // フィナーレ(スターマイン): 左右に ふりながら つぎつぎ・重ねて 空いっぱい
    function finale(f0, fl, N, last) {
      var i, u, dir = r() < 0.5 ? 1 : -1;
      for (i = 0; i < N; i++) {
        var tb = f0 + (i + r() * 0.5) * fl / N; u = i / Math.max(1, N - 1); u = dir > 0 ? u : 1 - u;
        shell(tb, null, { fin: 1, x: xAt(u + (r() - 0.5) * 0.18), s: lerp(0.6, 1, r()) });
        if (r() < 0.7) shell(tb + 0.12 + r() * 0.25, null, { fin: 1, x: xAt(1 - u + (r() - 0.5) * 0.25), s: lerp(0.5, 0.95, r()) });
        if (i > N * 0.55 && r() < 0.5) shell(tb + 0.3 + r() * 0.4, null, { fin: 1, x: xAt(0.5 + (r() - 0.5) * 0.5), s: lerp(0.6, 1, r()) });          // 終わりに向けて もう1つ重ねる
      }
      if (last) { shell(f0 + fl + 0.2, 'しだれ', { x: xAt(0.5), s: 1 }); shell(f0 + fl + 1.2, '二重', { x: xAt(0.5 + (r() - 0.5) * 0.3), s: 1 }); shell(f0 + fl + 1.3, 'きく', { x: xAt(0.2), s: 0.9 }); shell(f0 + fl + 1.4, 'きく', { x: xAt(0.8), s: 0.9 }); }
    }
    // 終わり: 主なフィナーレ → さいごの 6秒は 空いっぱいに 重ねる → しだれ・二重・左右のきく
    function crescendo(c0, len, M) {
      var ord = [], k, q, tmp; for (k = 0; k < M; k++) ord.push(k);
      for (k = M - 1; k > 0; k--) { q = Math.floor(r() * (k + 1)); tmp = ord[k]; ord[k] = ord[q]; ord[q] = tmp; }          // 左右に まんべんなく(順番は ばらばら)
      for (k = 0; k < M; k++) {
        var tb = c0 + (k + r() * 0.5) * len / M, u = (ord[k] + 0.5 + (r() - 0.5) * 0.5) / M;
        shell(tb, null, { fin: 1, x: xAt(u), s: lerp(0.65, 1, r()) });
        if (r() < 0.7) shell(tb + 0.1 + r() * 0.25, null, { fin: 1, x: xAt(1 - u + (r() - 0.5) * 0.2), s: lerp(0.55, 1, r()) });
      }
    }
    // 2026-12-19 長い花火大会(ノブさん「花火がメイン。ずっと見ていられるように、どんどん打ち上げて」)
    //   場面を くり返す: 一発ずつの大玉 → 左右の連発 → しだれ → 形もの(輪・ハート) → 小さなスターマイン → ひと休み。さいごは 大きなフィナーレ
    function genLong() {
      var fl = 16, fEnd = dur - 6.5, fS = fEnd - 6.5 - fl, t = 3.2, sc = 0, j;
      var SCN = ['ippatsu', 'renpatsu', 'shidare', 'katachi', 'renpatsu', 'mine'];
      while (t < fS - 3) {
        var nm = SCN[sc % SCN.length], len = { ippatsu: 34, renpatsu: 42, shidare: 30, katachi: 26, mine: 14 }[nm] * lerp(0.85, 1.15, r()), end = Math.min(t + len, fS - 1.5);
        if (nm === 'mine' && t + 11 > fS - 1) nm = 'renpatsu';                     // フィナーレの すぐ前は 小さなスターマインに しない(重なる)
        if (nm === 'ippatsu') { while (t < end) { shell(t, null, { s: lerp(0.8, 1, r()), x: xAt(0.2 + r() * 0.6) }); t += lerp(2.6, 4.0, r()); } }
        else if (nm === 'renpatsu') {
          while (t < end) {
            var g = r() < 0.5 ? 3 : 2;
            for (j = 0; j < g; j++) shell(t + j * (0.25 + r() * 0.5), null, { x: xAt((j + r() * 0.6) / g), s: lerp(0.55, 0.95, r()) });
            t += lerp(2.0, 3.2, r());
          }
        } else if (nm === 'shidare') {
          while (t < end) { shell(t, 'しだれ', { x: xAt(0.15 + r() * 0.7), s: lerp(0.75, 1, r()) }); if (r() < 0.5) shell(t + 0.6, 'ぱちぱち', { x: xAt(r()), s: lerp(0.5, 0.8, r()) }); t += lerp(2.4, 3.6, r()); }
        } else if (nm === 'katachi') {
          var KK = kind === 'special' || xmas ? ['ハート', '輪', 'ハート', '二重'] : ['輪', '二重', 'ハート', 'きく'];
          while (t < end) { shell(t, KK[Math.floor(r() * KK.length)], { x: xAt(0.2 + r() * 0.6), s: lerp(0.7, 1, r()) }); if (r() < 0.6) shell(t + 0.4 + r() * 0.5, null, { x: xAt(r()), s: lerp(0.5, 0.8, r()) }); t += lerp(2.4, 3.4, r()); }
        } else { finale(t, 9, 6, false); t += 11; }
        t += lerp(2.5, 4.5, r()); sc++;                              // ひと休み(つぎの場面へ)
      }
      ending(fS, fEnd, fl);
      return shells;
    }
    function ending(t0, fEnd, fl) {
      var N = Math.max(3, Math.round(4.2 * fl / 12.6));
      finale(t0, fl, N, false); crescendo(fEnd - 6, 6, 6);
      shell(fEnd - 1.0, 'しだれ', { x: xAt(0.5), s: 1 }); shell(fEnd, '二重', { x: xAt(0.5), s: 1 }); shell(fEnd + 0.1, 'きく', { x: xAt(0.15), s: 0.9 }); shell(fEnd + 0.1, 'きく', { x: xAt(0.85), s: 0.9 });
    }
    if (kind === 'finale') { var fe = dur - 6.5; ending(3, fe, Math.max(5, fe - 6.5 - 3)); return shells; }
    if (dur >= 240 && kind !== 'finale') return genLong();
    if (nTest) { var kt = ['きく', 'ぼたん', 'しだれ', '二重'][Math.floor(r() * 4)]; shell(3, kt, { s: 1, x: xAt(0.5 + (r() - 0.5) * 0.3) }); return shells; }
    var fl = clamp(dur * 0.14, 11, 17), fEnd = dur - 6.5, fS = fEnd - 6.5 - fl, open = Math.min(dur * 0.26, 60), t = 3.2, g, j, zs, tmp, q;
    while (t < Math.min(open, fS - 3.5)) {                                         // 始まり: 1発ずつ(ほぼ まんなか)
      shell(t, null, { s: lerp(0.55, 0.9, r()), x: xAt(0.3 + r() * 0.4) }); t += lerp(gap[0] * 0.9, gap[1] * 0.8, r());
    }
    while (t < fS - 1) {                                                           // 中盤: 2〜3発 重ねて 左右に ちらす
      g = r() < 0.4 ? 3 : 2; zs = g === 3 ? [0, 1, 2] : [0, 2];
      for (j = zs.length - 1; j > 0; j--) { q = Math.floor(r() * (j + 1)); tmp = zs[j]; zs[j] = zs[q]; zs[q] = tmp; }
      for (j = 0; j < g; j++) shell(t + j * (0.2 + r() * 0.8), null, { x: xAt(zs[j] / 2 + (r() - 0.5) * 0.2), s: j === 0 ? lerp(0.8, 1, r()) : lerp(0.5, 0.9, r()) });
      t += lerp(gap[0] * 0.9, gap[1] * 0.9, r()) * (dur < 120 ? 0.85 : 1);
    }
    ending(fS, fEnd, fl);
    return shells;
  }
  function fwSphere(i, n, phi) { var y = 1 - 2 * (i + 0.5) / n, rr = Math.sqrt(Math.max(0, 1 - y * y)), th = i * 2.399963 + phi; return [rr * Math.cos(th), y, rr * Math.sin(th)]; }
  // 1つの 玉から 光の粒を 出す(buf = 配列のたば)。three の座標: x, 上, -y
  function emitShell(B, sh, karui) {
    if (sh.x2 && window.OBRA_HANABI) { try { if (window.OBRA_HANABI.emit(B, sh, karui, hxCtx())) return; } catch (e) { console.error('花火の粒', e); } }
    var r = mulberry(sh.seed), kk = karui ? 0.6 : 1, SZ = 1.35 * (0.45 + 0.55 * (sh.sz || 0.7)), nm = 0.75 + 0.35 * (sh.sz || 0.7), px = sh.cx, py = sh.cz, pz = -sh.cy, lx = sh.lx, ly = sh.lz, lz = -sh.ly, tb = sh.tb, i, d, n;
    function add(kd, vx, vy, vz, life, c, size, lag) { B.pos.push(px, py, pz); B.v.push(vx, vy, vz); B.a.push(tb, life, kd, lag || 0); B.c.push(c[0], c[1], c[2], size); }
    function tails(kd, vx, vy, vz, life, c, size, nT, step) { for (var q = 0; q < nT; q++) add(kd, vx, vy, vz, life, c, size * (1 - 0.72 * q / nT), q * step); }          // 光の粒に 流れ星のような しっぽをつける
    // ロケット(のぼる玉)と しっぽ
    B.pos.push(px, py, pz); B.v.push(lx, ly, lz); B.a.push(tb, sh.rise, 0, 0); B.c.push(1, 0.85, 0.55, 0.9);
    for (i = 1; i <= (karui ? 4 : 7); i++) { B.pos.push(px, py, pz); B.v.push(lx, ly, lz); B.a.push(tb, sh.rise, 1, i * 0.07); B.c.push(1, 0.7, 0.35, 0.6); }
    var ty = sh.type, c1 = sh.c1, c2 = sh.c2, sp, ph = r() * 6.28, dir, cc;
    if (ty === 'ぼたん') { n = Math.round(150 * kk * nm); for (i = 0; i < n; i++) { dir = fwSphere(i, n, ph); sp = 62 * SZ * (0.92 + r() * 0.16); tails(2, dir[0] * sp, dir[1] * sp, dir[2] * sp, 2.7 + r() * 0.4, r() < 0.78 ? c1 : c2, 1.5 + r() * 0.4, 8, 0.05); } }
    else if (ty === 'きく') { n = Math.round(96 * kk * nm); for (i = 0; i < n; i++) { dir = fwSphere(i, n, ph); sp = 66 * SZ * (0.94 + r() * 0.1); cc = r() < 0.85 ? c1 : c2; tails(2, dir[0] * sp, dir[1] * sp, dir[2] * sp, 3.3, cc, 1.7, 12, 0.042); } }
    else if (ty === 'しだれ') { n = Math.round(140 * kk * nm); for (i = 0; i < n; i++) { dir = fwSphere(i, n, ph); sp = 35 * SZ * (0.85 + r() * 0.3); tails(3, dir[0] * sp, (dir[1] + 0.3) * sp, dir[2] * sp, 7.0 + r() * 0.8, r() < 0.85 ? [1.0, 0.42, 0.04] : [1.0, 0.62, 0.14], 1.0 + r() * 0.2, 22, 0.05); } }
    else if (ty === '輪') {
      n = Math.round(150 * kk); var ax = r() * 1.2 - 0.6, ay = r() * 6.28;
      for (i = 0; i < n; i++) { var th = i / n * 6.2832, ux = Math.cos(th), uy = Math.sin(th), vx = ux, vy = uy * Math.cos(ax), vz = uy * Math.sin(ax), cx2 = vx * Math.cos(ay) - vz * Math.sin(ay), cz2 = vx * Math.sin(ay) + vz * Math.cos(ay); sp = 56 * SZ; tails(6, cx2 * sp, vy * sp, cz2 * sp, 3.0, c1, 1.5, 5, 0.05); }
      n = Math.round(40 * kk); for (i = 0; i < n; i++) { dir = fwSphere(i, n, ph); sp = 22 * SZ; add(2, dir[0] * sp, dir[1] * sp, dir[2] * sp, 2.8, c2, 1.2); }
    }
    else if (ty === '二重') {
      n = Math.round(130 * kk); for (i = 0; i < n; i++) { dir = fwSphere(i, n, ph); sp = 68 * SZ; tails(2, dir[0] * sp, dir[1] * sp, dir[2] * sp, 3.1, c1, 1.6, 8, 0.05); }
      n = Math.round(80 * kk); for (i = 0; i < n; i++) { dir = fwSphere(i, n, ph + 1); sp = 34 * SZ; add(2, dir[0] * sp, dir[1] * sp, dir[2] * sp, 3.0, c2, 1.3); }
    }
    else if (ty === 'ハート') {
      n = Math.round(104 * kk); var yaw = (r() - 0.5) * 0.7, cy2 = Math.cos(yaw), sy2 = Math.sin(yaw);
      for (i = 0; i < n; i++) { var t2 = i / n * 6.2832, hx = 16 * Math.pow(Math.sin(t2), 3), hz = 13 * Math.cos(t2) - 5 * Math.cos(2 * t2) - 2 * Math.cos(3 * t2) - Math.cos(4 * t2); hz += 1.5; tails(6, hx * 3.3 * SZ * cy2, hz * 3.3 * SZ, hx * 3.3 * SZ * sy2, 3.8, [1.0, 0.3, 0.5], 2.0, 6, 0.045); }
      n = Math.round(30 * kk); for (i = 0; i < n; i++) { dir = fwSphere(i, n, ph); add(2, dir[0] * 16 * SZ, dir[1] * 16 * SZ, dir[2] * 16 * SZ, 2.6, c2, 1.1); }
    }
    else {          // ぱちぱち
      n = Math.round(80 * kk); for (i = 0; i < n; i++) { dir = fwSphere(i, n, ph); sp = 54 * SZ; add(2, dir[0] * sp, dir[1] * sp, dir[2] * sp, 3.0, c1, 1.3); }
      n = Math.round(150 * kk); for (i = 0; i < n; i++) { dir = fwSphere(i, n, ph + 2); sp = 26 * SZ * (0.5 + r()); add(5, dir[0] * sp, dir[1] * sp, dir[2] * sp, 4.2, [1.0, 0.95, 0.8], 1.1); }
    }
  }
  function fwShared() { return { uT: { value: 0 }, uScale: { value: 800 }, uMinPx: { value: 1.6 }, uMaxPx: { value: 14 }, uFogC: { value: new THREE.Color(0x0c1530) }, uFogN: { value: 260 }, uFogF: { value: 2200 }, uWater: { value: 0.05 }, uYose: { value: new THREE.Vector2(1, 1) } }; }          // uYose: 玉の 開く場所だけを 横に よせる・縦に のばす(花火の形は そのまま)。特等席の 縦の画面だけが 使う。ふだんは 1,1
  function makeFwMats() {
    var shared = fwShared();
    FW.U = shared;
    FW.MAT = fwMatMake(shared, 0); FW.MATM = fwMatMake(shared, 1); if (window.OBRA_DEJI) { FW.MATD = window.OBRA_DEJI.mat(THREE, shared, 0); FW.MATDM = window.OBRA_DEJI.mat(THREE, shared, 1); }
  }
  function fwMatMake(shared, mir) {          // 花火の粒の材料(shared = 時計・大きさの uniform。願いの花火は 自分の shared を持つ 2026-12-19)
      var u = { uMir: { value: mir } }; for (var k in shared) u[k] = shared[k];
      var mt = new THREE.ShaderMaterial({
        uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: [
          'uniform float uT, uScale, uMinPx, uMaxPx, uMir, uWater, uFogN, uFogF; uniform vec2 uYose;',
          'attribute vec3 aV; attribute vec4 aA; attribute vec4 aC; attribute vec4 aE;',
          'varying vec3 vCol; varying float vA; varying float vFog;',
          'void main(){',
          '  float kd = aA.z, tb = aA.x, life = aA.y, lag = aA.w, T = uT - lag, b = 0.0, gr = 1.0; vec3 ps = vec3(40.0 + (position.x - 40.0) * uYose.x, position.y * uYose.y, position.z), p = ps, col = aC.rgb;',
          '  float sd = fract(sin(dot(aV, vec3(12.9898, 78.233, 37.719))) * 43758.5453);',
          '  if (kd < 1.5) {',
          '    float u = (T - (tb - life)) / life;',
          '    if (u > 0.0 && u < 1.0) { float e = 1.0 - (1.0 - u) * (1.0 - u); p = mix(vec3(40.0 + (aV.x - 40.0) * uYose.x, aV.y, aV.z), ps, e); if (kd < 0.5) { b = 1.8; col = vec3(1.0, 0.85, 0.55); } else { p.x += sin(T * 37.0 + lag * 90.0) * 0.25; p.z += cos(T * 29.0 + lag * 70.0) * 0.25; b = 0.9 * exp(-lag * 4.0); col = vec3(1.0, 0.7, 0.35); } }',
          '  } else {',
          '    float a = T - tb;',
          '    if (a > 0.0 && a < life) {',
          '      float k = 2.0, g = 3.0;',
          '      if (kd > 12.5) { k = 2.2; g = 7.0; } else if (kd > 11.5) { k = 1.6; g = 1.2; } else if (kd > 10.5) { k = 1.0; g = 2.6; } else if (kd > 9.5) { k = 2.0; g = 2.6; } else if (kd > 8.5) { k = 1.2; g = 9.0; } else if (kd > 7.5) { k = 0.45; g = 8.0; }',
          '      else if (kd > 6.5) { k = 2.2; g = 0.2; } else if (kd > 5.5) { k = 1.8; g = 1.1; } else if (kd > 4.5) { k = 2.4; g = 2.0; } else if (kd > 2.5) { k = 1.1; g = 2.3; }',
          '      float d = (1.0 - exp(-k * a)) / k; p = ps + aV * d; p.y -= 0.5 * g * a * a;',
          '      if (kd > 11.5 && kd < 12.5) { p.x += sin(a * 9.0 + sd * 40.0) * a * 2.2; p.y += cos(a * 7.0 + sd * 33.0) * a * 1.6; p.z += sin(a * 8.0 + sd * 21.0) * a * 1.8; }',          // 蜂: くるくる
          '      float f = a / life; b = pow(1.0 - f, 2.0) * 1.3 + exp(-a * 8.0) * 1.5 * step(lag, 0.001);',
          '      vec3 cc = aC.rgb; if (aE.w > 0.0) { float ch = smoothstep(aE.w, aE.w + 0.12, a); cc = mix(aC.rgb, aE.rgb, ch); b += 0.6 * exp(-abs(a - aE.w) * 18.0) * step(lag, 0.001); }',          // 変化: 色が 変わる 瞬間に すこし 光る
          '      col = mix(vec3(1.0, 0.96, 0.88), cc, smoothstep(0.0, 0.35, a));',
          '      if (kd > 4.5 && kd < 5.5) b = (0.4 + 2.0 * step(0.55, fract(a * 13.0 + sd * 37.0))) * step(0.7, a) * (1.0 - f);',
          '      if (kd > 2.5 && kd < 3.5) b *= 0.8 + 0.15 * sin(a * 9.0 + sd * 40.0);',
          '      if (kd > 1.5 && kd < 2.5) b *= 0.88 + 0.12 * sin(a * 23.0 + sd * 60.0);',          // 星は すこし ゆらぐ(本物の 炎)
          '      if (kd > 7.5 && kd < 8.5) b = (1.25 * pow(1.0 - f, 0.6) + exp(-a * 6.0) * 0.6) * (0.85 + 0.15 * sin(a * 31.0 + sd * 50.0));',          // 地上からの 彗星
          '      if (kd > 8.5 && kd < 9.5) b = (0.45 + 1.1 * step(0.55, fract(a * 15.0 + sd * 31.0))) * (1.0 - f) * smoothstep(0.0, 0.08, a);',          // ナイアガラの 火の粉
          '      if (kd > 9.5 && kd < 10.5) b = 1.7 * step(0.6, fract(a * 6.5 + sd * 13.0)) * (1.0 - 0.6 * f) * smoothstep(0.25, 0.5, a) + exp(-a * 7.0) * 1.2;',          // 点滅
          '      if (kd > 10.5 && kd < 11.5) b *= lag < 0.001 ? 0.6 + 0.9 * step(0.62, fract(a * 11.0 + sd * 23.0)) : 0.8 + 0.25 * sin(a * 17.0 + lag * 90.0 + sd * 30.0);',          // 冠: 先は きらきら・尾は つながって 光る
          '      if (kd > 12.5) b *= 1.1;',
          '      b *= exp(-lag * ((kd > 2.5 && kd < 3.5) || (kd > 10.5 && kd < 11.5) ? 1.3 : (kd > 7.5 && kd < 8.5 ? 2.2 : 3.2)));',
          '      gr = (0.4 + 0.6 * smoothstep(0.0, 0.7, a)) * (1.0 - 0.5 * f); b *= (0.45 + 0.55 * smoothstep(0.0, 0.6, a)) * (1.0 - 0.45 * smoothstep(0.65, 1.0, f));',
          '      if (kd > 13.5) { p = ps + vec3(0.0, a * 0.7, 0.0); b = (0.13 * exp(-a * 3.2) + 0.035 * (1.0 - f) * (1.0 - f)) / aC.w; gr = 1.0; col = aC.rgb; }',          // 煙の明かり: 開いた玉の まわりの 煙が 光る
          '      if (kd > 6.5 && kd < 7.5) { b = 1.3 * (1.0 - smoothstep(0.6, 1.0, f)) * (0.78 + 0.22 * sin(a * 11.0 + sd * 50.0)) + exp(-a * 5.0) * 0.8; gr = 0.85; col = mix(vec3(1.0, 0.98, 0.92), aC.rgb, smoothstep(0.1, 0.8, a)); }',          // 文字の粒(願いの花火): ゆっくり 広がって 字の形で とまり、ちらちら光って 消える
          '    }',
          '  }',
          '  if (b <= 0.001) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; vCol = vec3(0.0); vFog = 0.0; return; }',
          '  if (uMir > 0.5) { p.y = uWater - (p.y - uWater) * 0.34; b *= 0.42; }',          // 水に うつる(たてに ちぢめて 海底の下に 入らないように)
          '  vec4 mv = modelViewMatrix * vec4(p, 1.0); float d2 = max(-mv.z, 0.1);',
          '  float px = aC.w * uScale / d2;',
          '  gl_PointSize = clamp(px * 2.6 * gr * (0.7 + 0.35 * b), uMinPx, kd > 13.5 ? uMaxPx * 24.0 : uMaxPx);',
          '  vCol = col * b * aC.w; vA = 1.0; vFog = smoothstep(uFogN, uFogF, d2) * 0.3;',
          '  gl_Position = projectionMatrix * mv;',
          '}'].join('\n'),
        fragmentShader: [
          'uniform vec3 uFogC; varying vec3 vCol; varying float vA; varying float vFog;',
          'void main(){',
          '  vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;',
          '  float core = exp(-r2 * 7.0), halo = exp(-r2 * 2.4) * 0.28 * (1.0 - r2);',
          '  float mx = max(vCol.r, max(vCol.g, vCol.b));',
          '  vec3 c = vCol * halo + (vCol * 0.72 + vec3(mx * 0.28)) * core * 0.9;',
          '  c = mix(c, uFogC * (core + halo), vFog);',
          '  gl_FragColor = vec4(c * vA, 1.0);',
          '}'].join('\n')
      }); mt.defaultAttributeValues.aE = [0, 0, 0, 0]; return mt;          // 色の変わる 情報が ない形(願いの花火)は 0
  }
  function fwGatherNow() { var now = Date.now(), sl = slotsAround(now); for (var i = 0; i < sl.length; i++) { var q = sl[i]; if (now >= q.start - 480e3 && now < q.start + q.dur * 1000 + 240e3) return q; } return null; }
  function fwClear() { if (!FW.loaded) return; FW.loaded.chunks.forEach(fwChunkDrop); FW.loaded = null; FW.ptr = 0; FW.lp = 0; FW.hp = 0; }
  function fwLoad(slot, shells) {
    fwClear(); if (!FW.MAT) makeFwMats(); if (!FW.root) { FW.root = new THREE.Group(); FW.root.name = '花火'; H.scene.add(FW.root); }
    if (!FW.fl) { try { makeFlash(); } catch (e) { console.error('花火の光', e); } }
    var buckets = {}, BW = shells.scenes && shells.scenes.some(function (q) { return q.star; }) ? 4 : 12;          // スターマインは 玉が 多いので 4秒ずつ 作る(1コマの 引っかかりを 小さく)
    shells.forEach(function (sh) { var k = Math.floor(sh.tb / BW); (buckets[k] = buckets[k] || []).push(sh); });
    var chunks = [];
    // 2026-12-19 光の粒は「少し先(20秒)まで」だけ作り、終わった分は すてる(20分の花火でも スマホの記憶を使いすぎない)
    Object.keys(buckets).forEach(function (k) {
      var t0 = 1e9, t1 = -1e9; buckets[k].forEach(function (sh) { t0 = Math.min(t0, sh.tb - sh.rise); t1 = Math.max(t1, sh.tb + 7.6 + (sh.span || 0)); });
      chunks.push({ sh: buckets[k], o: null, m: null, t0: t0, t1: t1, n: 0 });
    });
    chunks.sort(function (a, b) { return a.t0 - b.t0; });
    shells.sort(function (a, b) { return a.tb - b.tb; });
    // 2026-12-21 ノブさん「1本だけ 上がる時は ヒューという 上がる音を」→ 打ち上げの 順に ならべ、前後 1.6秒に ほかの玉が ない玉に しるし(1本だけ)
    var lau = shells.filter(function (sh) { return sh.snd !== 'taki' && sh.snd !== 'none'; }).sort(function (a, b) { return (a.tb - a.rise) - (b.tb - b.rise); });
    lau.forEach(function (sh, i) { var t = sh.tb - sh.rise, a = lau[i - 1], b = lau[i + 1]; sh.solo = (!a || t - (a.tb - a.rise) > 1.6) && (!b || (b.tb - b.rise) - t > 1.6); });
    FW.loaded = { slot: slot, shells: shells, chunks: chunks, start: slot.start, dur: slot.dur, lau: lau }; FW.ptr = 0; FW.lp = 0; FW.hp = 0;
  }
  // 2026-12-26 1つの玉の 光が 開く所から どれだけ ひろがるか(東西 dx・高さ dz)と 時間。特等席の「花火だけの画面」が、ぜんぶ おさまる 画角を 決めるのに使う。
  //   計算は 花火の粒の材料(fwMatMake)の 動きと 同じ式。暗くなって 見えない 終わりのほうは 数えない
  var FW_SOU = 9;
  function fwK(kd) { return kd > 12.5 ? [2.2, 7] : kd > 11.5 ? [1.6, 1.2] : kd > 10.5 ? [1, 2.6] : kd > 9.5 ? [2, 2.6] : kd > 8.5 ? [1.2, 9] : kd > 7.5 ? [0.45, 8] : kd > 6.5 ? [2.2, 0.2] : kd > 5.5 ? [1.8, 1.1] : kd > 4.5 ? [2.4, 2] : kd > 2.5 ? [1.1, 2.3] : [2, 3]; }
  function fwHirogari(B, sh, n0) {
    if (sh.hiro) return { t0: sh.tb - (sh.rise || 0), t1: sh.tb + sh.hiro.life - 0.9, cx: sh.cx, cz: sh.cz, lx: sh.lx, x0: sh.hiro.x0, x1: sh.hiro.x1, z0: sh.hiro.z0, z1: sh.hiro.z1, yo: sh.hiro.yo };          // 絵の玉
    var n = B.pos.length / 3, x0 = 0, x1 = 0, z0 = 0, z1 = 0, t1 = sh.tb, i, j, a, q, d, x, z;
    for (i = n0; i < n; i++) {
      var kd = B.a[i * 4 + 2], lf = B.a[i * 4 + 1], fm = kd > 7.5 && kd < 10.5 ? 0.85 : 0.62;
      if (kd < 1.5 || kd > 13.5 || B.a[i * 4 + 3] > 0.001) continue;
      q = fwK(kd); t1 = Math.max(t1, B.a[i * 4] + lf * fm);
      for (j = 1; j < 5; j++) { a = lf * fm * j / 4; d = (1 - Math.exp(-q[0] * a)) / q[0]; x = B.pos[i * 3] - sh.cx + B.v[i * 3] * d; z = B.pos[i * 3 + 1] - sh.cz + B.v[i * 3 + 1] * d - 0.5 * q[1] * a * a; if (x < x0) x0 = x; if (x > x1) x1 = x; if (z < z0) z0 = z; if (z > z1) z1 = z; }
    }
    return { t0: sh.tb - (sh.rise || 0), t1: t1, cx: sh.cx, cz: sh.cz, lx: sh.lx === undefined ? sh.cx : sh.lx, x0: x0, x1: x1, z0: z0, z1: z1 };
  }
  function fwChunkMake(ch) {
      var B = { pos: [], v: [], a: [], c: [], e: [] };
      ch.bx = [];
      ch.sh.forEach(function (sh) { var n0 = B.pos.length / 3; emitShell(B, sh, KARUI); ch.bx.push(fwHirogari(B, sh, n0)); var ne = B.pos.length / 3 * 4; while (B.e.length < ne) B.e.push(0, 0, 0, 0); });          // 色の変わらない粒は 0
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(B.v, 3));
      g.setAttribute('aA', new THREE.Float32BufferAttribute(B.a, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(B.c, 4)); g.setAttribute('aE', new THREE.Float32BufferAttribute(B.e, 4));
      g.boundingSphere = new THREE.Sphere(new THREE.Vector3(40, 60, 640), 600);
      var o = new THREE.Points(g, FW.MAT), m = new THREE.Points(g, FW.MATM); o.frustumCulled = false; m.frustumCulled = false; o.renderOrder = 6; m.renderOrder = 4; o.visible = false; m.visible = false; o.name = '花火'; m.name = '花火(水に うつる)';
      o.layers.enable(FW_SOU);                               // 特等席の「花火だけの画面」(hamabe_tokutou.js)の カメラにも 写る
      FW.root.add(o); FW.root.add(m); ch.o = o; ch.m = m; ch.n = B.pos.length / 3;
      if (B.dj && B.dj.o.length && FW.MATD) {          // 絵の玉(hanabi_dejitaru.js)。o・m の 子にして いっしょに 出す・消す
        var gd = window.OBRA_DEJI.geo(THREE, B.dj), od = new THREE.Points(gd, FW.MATD), md = new THREE.Points(gd, FW.MATDM);
        od.frustumCulled = md.frustumCulled = false; od.renderOrder = 6; md.renderOrder = 4; od.name = '花火の絵'; od.layers.enable(FW_SOU); o.add(od); m.add(md); ch.gd = gd; ch.n += B.dj.o.length / 3;
      }
  }
  function fwChunkDrop(ch) { if (!ch.o) return; FW.root.remove(ch.o); FW.root.remove(ch.m); ch.o.geometry.dispose(); if (ch.gd) { ch.gd.dispose(); ch.gd = null; } ch.o = ch.m = null; }
  function fwTime() { return FW.pin !== null ? FW.pin : (FW.loaded ? (Date.now() - FW.loaded.start) / 1000 : -99); }
  // ---- 音(「音をつける」を おしたあとだけ) ----
  function otoShare(on) { try { localStorage.setItem('obraOto', on ? '1' : '0'); } catch (e) {} try { window.dispatchEvent(new CustomEvent('obra-oto', { detail: { on: on } })); } catch (e) {} }   // 2026-12-19 島じゅうの「音あり/なし」(記念撮影の掛け声も これに したがう)
  function fwAudioOn() {
    if (!FW.ctx) { var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return false; FW.ctx = new AC(); var n = FW.ctx.sampleRate * 1.2, buf = FW.ctx.createBuffer(1, n, FW.ctx.sampleRate), d = buf.getChannelData(0); for (var i = 0; i < n; i++) d[i] = Math.random() * 2 - 1; FW.noise = buf; }
    try { FW.ctx.resume(); } catch (e) { }
    fwOtoLoad();
    return true;
  }
  // 2026-12-19 ノブさん「花火の音が全然よくない。パチパチの所も 変な機械音。イレブンラボで作って」
  //   → イレブンラボの効果音で作った 本物らしい音(sozai/hanabi_oto)。「音をつける」を押したときだけ 読みこむ。読めるまでは 前の音(パチパチなし)
  var OTO = { buf: {}, on: [], asked: false };
  function otoFetch(u) {          // 2026-12-20 音のファイルを 読む。置けない所(Claude の島のページ)では 文字に直した写し(<名前>.b64.txt)を 読む
    return fetch(u).then(function (r) { if (r.ok) return r.arrayBuffer(); throw new Error(u); }).catch(function () {
      return fetch(u + '.b64.txt').then(function (r) { if (!r.ok) throw new Error(u); return r.text(); }).then(function (t) { var s = atob(t.replace(/\s/g, '')), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; });
    });
  }
  function fwOtoLoad() {
    if (OTO.asked || !FW.ctx || !window.fetch) return; OTO.asked = true;
    ['don1', 'don2', 'don3', 'pachi', 'pachi2', 'hyuu1', 'hyuu2'].forEach(function (nm) {   // 2026-12-21 作り直し(ヒュー・強いドーン・小さいパチパチ。シャーンと聞こえた「とおく」は やめた)
      otoFetch('hanabi_oto/' + nm + '.mp3').then(function (ab) {
        var ok = function (b) { OTO.buf[nm] = b; }, ng = function (e) { console.warn('花火の音', nm, e); };
        try { var pr = FW.ctx.decodeAudioData(ab, ok, ng); if (pr && pr.then) pr.then(ok, ng); } catch (e) { ng(e); }   // 古い Safari は 返事が コールバックだけ
      }).catch(function (e) { console.warn('花火の音', e); });
    });
  }
  // 2026-12-25 ノブさん「ドーンを もう少し しっかりした音に。大きい花火は 必ず 音が(少し遅れて)鳴るように」
  //   しらべて分かった 鳴らなかった わけ: ① 大きい玉の音(don3)は 98% が 120Hz より低い音で、スマホの小さなスピーカーでは ほとんど 聞こえない
  //   ② 音が 10こ 重なると、大きい玉の音も いっしょに 捨てていた。
  //   → ① 低い音に「倍音」を 足して(ひずませて)小さなスピーカーでも 太く 聞こえるように + 胴鳴り(don1)を 重ねる  ② 大きい玉は 必ず 鳴らす(いっぱいなら 古い 小さい音を 止めて 席を ゆずる)
  //   さいごに まとめて 音の大きさを ととのえる(コンプレッサー)ので、フィナーレで 重なっても 割れない。
  function fwBus(c) {
    if (c._fwBus) return c._fwBus;
    var bus = c.createGain(), cp = c.createDynamicsCompressor(), out = c.createGain();
    cp.threshold.value = -14; cp.knee.value = 10; cp.ratio.value = 6; cp.attack.value = 0.004; cp.release.value = 0.28; out.gain.value = 0.86;
    bus.connect(cp); cp.connect(out); out.connect(c.destination);
    var n = 1025, cv = new Float32Array(n); for (var i = 0; i < n; i++) { var x = i / (n - 1) * 2 - 1; cv[i] = Math.tanh(3.2 * x + 0.35) - Math.tanh(0.35); }   // 少し かたよらせて 2倍・3倍の 高さの音も 作る
    c._fwCurve = cv; return (c._fwBus = bus);
  }
  function fwPlay(nm, vol, rate, cut, at, big, futo) {   // big: 必ず 鳴らす / futo: 倍音で 太くする
    var c = FW.ctx, b = OTO.buf[nm]; if (!c || !b) return false;
    var L = OTO.on || (OTO.on = []);
    if (L.length > 10) {                                  // 重なりすぎると スマホが ざらつく
      if (!big) return false;
      var o = null; for (var i = 0; i < L.length; i++) if (!L[i].big) { o = L[i]; break; }        // 小さい音から ゆずる
      if (!o && L.length > 17) o = L[0];
      if (o) { L.splice(L.indexOf(o), 1); try { o.g.gain.setTargetAtTime(0, c.currentTime, 0.03); o.s.stop(c.currentTime + 0.15); } catch (e) { } }
    }
    var src = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain(), t = c.currentTime + (at || 0), bus = fwBus(c);
    src.buffer = b; src.playbackRate.value = rate; lp.type = 'lowpass'; lp.frequency.value = cut; g.gain.value = vol;
    src.connect(lp);
    if (futo) { var ws = c.createWaveShaper(), hp = c.createBiquadFilter(), hg = c.createGain(), l2 = c.createBiquadFilter(); l2.type = 'lowpass'; l2.frequency.value = 900; ws.curve = c._fwCurve; hp.type = 'highpass'; hp.frequency.value = 110; hg.gain.value = futo; lp.connect(ws); ws.connect(hp); hp.connect(l2); l2.connect(hg); hg.connect(g); }
    lp.connect(g); g.connect(bus);
    var me = { s: src, g: g, big: !!big }; L.push(me); src.onended = function () { var k = L.indexOf(me); if (k >= 0) L.splice(k, 1); };
    src.start(t); return true;
  }
  function fwBoom(vol, big, ty, dist, solo) {
    var c = FW.ctx; if (!c || c.state === 'closed') return;
    if (OTO.buf.don1) {
      // 2026-12-21 ノブさん「花火の音が 安っぽい。ドーンを 強く。シャーンは 合わないので なくていい。最後に 小さく パチパチ」
      //   → ドーンは 低い音を 強めた 3種(遠いほど 高い音が 消える)。ぱちぱちの玉と「1本だけ」の玉の あとだけ 小さく パチパチ
      var far = clamp((dist - 150) / 600, 0, 1), cut = lerp(9000, 1800, far), rr = 0.9 + Math.random() * 0.14;
      if (big) {                       // ドーン = 地ひびき(低い音+倍音) と 胴鳴り。0.03秒 ずらして 厚みを 出す
        var bv = Math.max(vol, 0.09);   // 遠くても 大きい玉は かならず 聞こえる 大きさ
        fwPlay(OTO.buf.don3 && Math.random() < 0.6 ? 'don3' : 'don2', bv * 3.4, rr * 0.92, cut, 0, true, 0.75);
        fwPlay('don1', bv * 2.4, rr * 0.84, Math.max(2600, cut), 0.03, true, 0.35);
      } else fwPlay(Math.random() < 0.5 ? 'don1' : 'don2', vol * 2.6, rr, cut, 0, false, 0.3);
      var pk = ty === 'ぱちぱち' ? 0.75 : (solo ? 0.4 : 0);
      if (pk && OTO.buf.pachi) fwPlay(Math.random() < 0.5 || !OTO.buf.pachi2 ? 'pachi' : 'pachi2', vol * pk, 0.92 + Math.random() * 0.12, lerp(9000, 3500, far), 0.9 + Math.random() * 0.5);
      return;
    }
    var t = c.currentTime, src = c.createBufferSource(), lp = c.createBiquadFilter(), g = c.createGain();
    src.buffer = FW.noise; lp.type = 'lowpass'; lp.frequency.value = big ? 260 : 380; g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol), t + 0.025); g.gain.exponentialRampToValueAtTime(0.0001, t + (big ? 1.1 : 0.8));
    src.connect(lp); lp.connect(g); g.connect(c.destination); src.start(t); src.stop(t + 1.2);
    var o = c.createOscillator(), og = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(34, t + 0.5); og.gain.setValueAtTime(0.0001, t); og.gain.exponentialRampToValueAtTime(Math.max(0.0002, vol * 0.8), t + 0.03); og.gain.exponentialRampToValueAtTime(0.0001, t + 0.7);
    o.connect(og); og.connect(c.destination); o.start(t); o.stop(t + 0.8);
  }
  function fwBig(s) { return s.snd ? (s.snd === 'big' || s.snd === 'rai' || s.snd === 'sanjaku' || (s.snd === 'mid' && (s.sz || 0) >= 0.7)) || !!s.solo : (s.type === '二重' || s.type === 'きく' || (s.sz || 0) > 0.85) || !!s.solo; }   // 大きい玉か(必ず しっかり 鳴らす)
  function fwSoundTick(T) {
    if (FW.sound && FW.ctx && FW.ctx.state !== 'running' && FW.ctx.state !== 'closed' && Math.abs(T - (FW.ctxT == null ? -99 : FW.ctxT)) > 2) { FW.ctxT = T; try { FW.ctx.resume(); } catch (e) { } }   // 電話や 別のアプリで 止まった音を もどす
    if (!FW.loaded) return; var sh = FW.loaded.shells, cp = H.camera.position, vol = CFG['花火']['音']['大きさ'], sp = CFG['花火']['音']['音のとどく速さ(m/s)'];
    var la = FW.loaded.lau || [];          // ヒュー(1本だけ 上がる玉と 三尺玉)。打ち上げた ときに 鳴らす(遠いぶん おくれて とどく)
    while (FW.hp < la.length && la[FW.hp].tb - la[FW.hp].rise <= T) {
      var h = la[FW.hp++], ht = h.tb - h.rise; if (!FW.sound || !FW.ctx || T - ht > 0.6 || !(h.solo || h.snd === 'sanjaku') || !OTO.buf.hyuu1) continue;
      var hd = Math.hypot(cp.x - h.cx, cp.y - h.cz, cp.z + h.cy * 0.4), hv = vol * clamp(70 / Math.max(40, hd), 0.12, 0.7) * 0.55, hw = Math.max(0, hd / sp - (T - ht));
      fwPlay(Math.random() < 0.5 || !OTO.buf.hyuu2 ? 'hyuu1' : 'hyuu2', hv, (0.85 + Math.random() * 0.2) * Math.min(1.25, Math.max(0.8, 2.4 / Math.max(0.8, h.rise))), lerp(9000, 3000, clamp((hd - 150) / 600, 0, 1)), hw);
    }
    while (FW.ptr < sh.length && sh[FW.ptr].tb <= T) {
      var s = sh[FW.ptr++]; if (!FW.sound || !FW.ctx || T - s.tb > (fwBig(s) ? 2.5 : 1.2)) continue;
      if (s.snd === 'none') continue;
      var dist = Math.hypot(cp.x - s.cx, cp.y - s.cz, cp.z + s.cy), delay = dist / sp, v = vol * clamp(70 / Math.max(40, dist), 0.12, 0.7), wait = Math.max(0, delay * 1000 - (T - s.tb) * 1000);
      if (s.snd === 'taki') {          // ナイアガラ: ぱちぱちを 流れている間 くり返す
        for (var kq = 0; kq * 1.7 < (s.span || 20); kq++) (function (w) { setTimeout(function () { if (FW.sound && OTO.buf.pachi) fwPlay('pachi', v * 1.3, 0.78 + Math.random() * 0.2, 7000, Math.random() * 0.3); }, w); })(wait + kq * 1700);
        continue;
      }
      if (s.snd === 'small') v *= 0.45; else if (s.snd === 'rai') v *= 1.5; else if (s.snd === 'sanjaku') { v *= 2.2; (function (v3, ds) { setTimeout(function () { if (FW.sound) fwBoom(v3, true, 'しだれ', ds); }, wait + 140); })(v * 0.8, dist); }
      if (s.solo) v *= 1.25;               // 1本だけの玉は いちばん 大きく ドーン
      (function (v2, big, ty, ds, so) { setTimeout(function () { if (FW.sound) fwBoom(v2, big, ty, ds, so); }, wait); })(v, fwBig(s), s.sty || s.type, dist, !!s.solo);
    }
  }
  // ---- 時刻の 文字 ----
  function fmtLeft(ms) { var s = Math.max(0, Math.round(ms / 1000)), m = Math.floor(s / 60), h = Math.floor(m / 60); if (h >= 1) return h + '時間' + pad2(m % 60) + '分'; if (m >= 1) return m + '分' + pad2(s % 60) + '秒'; return s + '秒'; }
  function dayWord(slot, now) { var a = jstParts(slot.start), b = jstParts(now); if (a.d === b.d && a.m === b.m) return '今日'; var c = jstParts(now + 86400e3); if (a.d === c.d && a.m === c.m) return '明日'; return a.m + '/' + a.d; }
  // 2026-12-20 いま 何の景(テーマ)か
  function fwScene() { var L = FW.loaded, sc = L && L.shells && L.shells.scenes; if (!sc) return null; var T = fwTime(); for (var i = 0; i < sc.length; i++) if (T >= sc[i].t0 - 0.5 && T < sc[i].t1 - 0.5) return sc[i]; return null; }
  function fwText(now) {
    var F = CFG['花火'], sc = fwScene(), scT = sc ? (sc.label || '第' + sc.no + '景「' + sc.name + '」') : '';
    if (FW.test && now < FW.test.start + FW.test.dur * 1000) return FW.test.mine
      ? { l1: '自分だけの花火', l2: sc ? scT : 'のこり ' + fmtLeft(FW.test.start + FW.test.dur * 1000 - now) + '(あなたの画面だけ)', l3: sc ? 'のこり ' + fmtLeft(FW.test.start + FW.test.dur * 1000 - now) + '(あなたの画面だけ)' : 'みんなで見る花火は 毎晩 ' + F['毎晩']['時'] + 'から', short: '🎆 ' + (sc ? scT + ' ・ ' : (FW.test.name || '自分だけの花火大会') + ' ・ ') + 'のこり ' + fmtLeft(FW.test.start + FW.test.dur * 1000 - now) }
      : { l1: FW.test.name, l2: 'いま ' + FW.test.name + 'の 花火!', l3: '本番は 毎晩 ' + F['毎晩']['時'] + ' ・ 土曜は ' + F['土曜']['時'] + ' も', short: '🎆 ' + FW.test.name + '中…' };
    var st = showState(now);
    if (st.cur) return { l1: 'うちあげ中!', l2: sc ? scT : st.cur.name + ' ・ のこり ' + fmtLeft(st.cur.start + st.cur.dur * 1000 - now), l3: sc ? st.cur.name + ' ・ のこり ' + fmtLeft(st.cur.start + st.cur.dur * 1000 - now) : '夜にして ごらんください', short: '🎆 ' + (sc ? scT : '花火 うちあげ中!') + ' のこり ' + fmtLeft(st.cur.start + st.cur.dur * 1000 - now), live: true };
    var n = st.nxt; if (!n) return { l1: '—', l2: '', l3: '', short: '' };
    return { l1: n.hhmm, l2: dayWord(n, now) + ' ・ あと ' + fmtLeft(n.start - now), l3: '毎晩 ' + F['毎晩']['時'] + ' ・ 土曜は ' + F['土曜']['時'] + ' も ・ ' + n.name, short: '🎆 つぎの花火 ' + (dayWord(n, now) === '今日' ? '' : dayWord(n, now) + ' ') + n.hhmm + ' (あと ' + fmtLeft(n.start - now) + ')' };
  }
  function fwSoundSet(on) {
    if (on && !FW.sound) { if (fwAudioOn()) FW.sound = true; } else if (!on) FW.sound = false;
    var bs = document.getElementById('hfwSnd'); if (bs) bs.textContent = FW.sound ? '🔊 音を消す' : '🔇 音をつける';
    otoShare(FW.sound); return FW.sound;
  }
  function fwPanelBuild() {
    var el = document.createElement('div'); el.id = 'hamabeFW'; el.hidden = true; if (/[?&]satsuei=1/.test(location.search)) el.style.setProperty('display', 'none', 'important');
    el.setAttribute('style', 'position:fixed;left:12px;top:122px;z-index:30;max-width:min(300px,64vw);padding:7px 10px;border-radius:14px;background:rgba(14,20,40,.72);border:1px solid rgba(255,207,112,.45);color:#fff1da;font:600 12.5px/1.45 "Hiragino Sans","Noto Sans JP",sans-serif;backdrop-filter:blur(6px);-webkit-backdrop-filter:blur(6px);word-break:keep-all;overflow-wrap:anywhere');
    el.innerHTML = '<div id="hfwT"></div><div style="display:flex;gap:6px;margin-top:6px;flex-wrap:wrap"></div>';
    var row = el.lastChild;
    function mk(id, txt) { var b = document.createElement('button'); b.type = 'button'; b.id = id; b.textContent = txt; b.setAttribute('style', 'font:inherit;color:#fff1da;background:rgba(255,207,112,.18);border:1px solid rgba(255,207,112,.5);border-radius:10px;padding:4px 9px;min-height:30px;cursor:pointer'); row.appendChild(b); return b; }
    var bt = mk('hfwTest', '🎆 いま見る(自分だけ)'), bp = mk('hfwPick', '🎇 えらんで見る'), bs = mk('hfwSnd', '🔇 音をつける'), bn = mk('hfwNight', '🌙 夜にして見る');
    // えらぶ所(20の景・グランドフィナーレ・ためし打ち)。押すと すぐ 自分だけで 打ち上がる
    var pk = document.createElement('div'); pk.id = 'hfwPickBox'; pk.hidden = true;
    pk.setAttribute('style', 'margin-top:7px;max-height:min(46vh,330px);overflow-y:auto;display:grid;grid-template-columns:1fr 1fr;gap:5px;padding-top:6px;border-top:1px solid rgba(255,207,112,.3)');
    function pb(txt, w, full) { var b = document.createElement('button'); b.type = 'button'; b.textContent = txt; b.setAttribute('style', 'font:inherit;font-size:12px;text-align:left;color:#fff1da;background:rgba(255,255,255,.06);border:1px solid rgba(255,207,112,.35);border-radius:9px;padding:5px 7px;min-height:34px;cursor:pointer' + (full ? ';grid-column:1/-1;background:rgba(255,207,112,.2)' : '')); b.addEventListener('click', function () { fwStartPick(w); }); pk.appendChild(b); return b; }
    pb('✨ グランドフィナーレと三尺玉(約1分)', 'fin', true);
    pb('🎆 ためし打ち(大きい1発)', 'one', true);
    var LS = [], kLast = null; FW.pickList = function () {          // 景の 一覧。年末年始に 入る・終わると 作りなおす
      var SC = (window.OBRA_HANABI && OBRA_HANABI.scenes) || [], key = SC.map(function (q) { return q.name; }).join(); if (key === kLast) return; kLast = key; LS.forEach(function (b) { pk.removeChild(b); }); LS = [];
      SC.forEach(function (q, i) { LS.push(pb((i + 1) + ' ' + q.name, i + 1)); });
    }; FW.pickList();
    el.appendChild(pk); FW.pick = pk;
    bp.addEventListener('click', function () { FW.pickList(); pk.hidden = !pk.hidden; });
    bt.addEventListener('click', function () { if (FW.test && FW.test.mine && Date.now() < FW.test.start + FW.test.dur * 1000) fwStopMine(); else fwStartMine(); });
    bs.addEventListener('click', function () { fwSoundSet(!FW.sound); });
    bn.addEventListener('click', function () { if (window.__obra && __obra.setTime) __obra.setTime('night'); });
    document.body.appendChild(el); FW.panel = el;
  }
  // 2026-12-19 ノブさん「8時まで待てない人もいる。見ようと思えば いつでも見られるように。ただし みんなで一緒に見られるのは 8時から。
  //   それ以外は 自分の画面の中だけ(ほかの人と共有しない)」→「いま見る(自分だけ)」= 10分の花火大会。浜にいる間は 終わっても 次が続く
  function fwStartMine() { return fwStartPick('all'); }
  // 2026-12-20 ノブさん「試しの花火も グランドフィナーレも 全部 自分のタイミングで 打ち上げられるように。みんなで同じ時間に見られるのは 20時からだけ。音も ちゃんとしたものに」
  //   → 自分だけ(自分の画面の中だけ・ほかの人と共有しない)で えらべる: 'all' = 20の景+グランドフィナーレ+三尺玉(毎晩と同じ 長さ) / 1〜20 = その景だけ(約1分) / 'fin' = グランドフィナーレ+三尺玉 / 'one' = ためし打ち(1発)
  //   中身は 毎晩の花火と 同じ作り方(同じ 音)。景や フィナーレは 20分の花火を 作って その所だけを 切り出す
  function fwSlice(all, a, b, lead) {
    var out = [];
    all.forEach(function (q) { if (q.tb >= a && q.tb < b) { var c = {}, k; for (k in q) c[k] = q[k]; c.tb = q.tb - a + lead; out.push(c); } });
    return out;
  }
  function fwStartPick(which) {
    var now = Date.now(), st = showState(now); if (st.cur) return false;          // みんなの花火の間は えらべない(みんなで 見る)
    var jx = new Date(now + 9 * 3600e3), xmas = jx.getUTCMonth() === 11 && jx.getUTCDate() <= 25, id = 'mine' + now, full, shells, dur, name, lead = 3;
    if (which === 'one') {
      dur = CFG['花火']['ためし打ち']['秒']; name = 'ためし打ち'; shells = genShow(hashStr(id), dur, 'test', CFG['花火']['ためし打ち']['玉の数']);
    } else {
      var FD = fwByou(now);
      full = genShow(hashStr(id), FD, 'nightly', 0, xmas, now); var sc = full.scenes || [];
      if (which === 'all' || !sc.length) { shells = full; dur = FD; name = '自分だけの花火大会'; }
      else {
        var pick = which === 'fin' ? sc.filter(function (x) { return x.no >= 21 || x.fin; }) : sc.filter(function (x) { return x.no === which; });
        if (!pick.length) return false;
        var a = pick[0].t0 - 0.5, b = which === 'fin' ? FD : pick[pick.length - 1].t1 - 0.5;
        shells = fwSlice(full, a, b, lead);
        shells.scenes = pick.map(function (x) { var c = {}, k; for (k in x) c[k] = x[k]; c.t0 = x.t0 - a + lead; c.t1 = x.t1 - a + lead; return c; });
        dur = b - a + lead + (which === 'fin' ? 2 : 4); name = which === 'fin' ? 'グランドフィナーレと三尺玉' : pick[0].label || '第' + which + '景「' + pick[0].name + '」';
      }
    }
    var slot = { id: id, kind: 'test', mine: true, pick: which, start: now, dur: dur, name: name };
    FW.test = slot; FW.pin = null; FW.mineAuto = which === 'all'; fwLoad(slot, shells);
    if (window.__obra && __obra.state && __obra.state().time !== 'night' && __obra.setTime) __obra.setTime('night');
    if (FW.pick) FW.pick.hidden = true;
    return true;
  }
  function fwStopMine() { FW.mineAuto = false; if (FW.test && FW.test.mine) { FW.test = null; fwClear(); } }
  function fwStartTest(mode) {          // 1回目: ふつうの 大きい1発 / 2回目: フィナーレ(スターマイン)
    var now = Date.now(), st = showState(now); if (st.cur) return;
    var fin = mode === 'finale' || (mode !== 'one' && !!FW.nextFin), F = CFG['花火'][fin ? 'フィナーレを見る' : 'ためし打ち'];
    var slot = { id: (fin ? 'fin' : 'test') + now, kind: 'test', start: now, dur: F['秒'], name: fin ? 'フィナーレ' : 'ためし打ち' };
    FW.test = slot; FW.pin = null; fwLoad(slot, genShow(hashStr(slot.id), slot.dur, fin ? 'finale' : 'test', F['玉の数']));
    FW.nextFin = !fin; FW.nextT = now;
  }
  // ---- 花火の 光: 空を うすく(オーロラ)・海面と デッキを 開いた色に ほんのり(1つの まとめた光) ----
  function makeFlash() {
    var i, UF = { uL: { value: [] }, uC: { value: [] } };
    for (i = 0; i < 6; i++) { UF.uL.value.push(new THREE.Vector4(0, 0, 1, 0)); UF.uC.value.push(new THREE.Vector3()); }
    var m = new THREE.ShaderMaterial({ uniforms: UF, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false,
      vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xz; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform vec4 uL[6]; uniform vec3 uC[6]; varying vec2 vW; void main(){ vec3 c = vec3(0.0); for (int i = 0; i < 6; i++) { vec2 d = vW - uL[i].xy; float q = dot(d, d) / (uL[i].z * uL[i].z); c += uC[i] * uL[i].w * exp(-q * 1.5); } gl_FragColor = vec4(c, 1.0); }' });
    var g = new THREE.PlaneGeometry(260, 210); g.rotateX(-Math.PI / 2);
    var mesh = new THREE.Mesh(g, m); mesh.position.set(40, 0.11, 650); mesh.renderOrder = 3; mesh.frustumCulled = false; mesh.visible = false; mesh.name = '花火の光(海)';
    FW.root.add(mesh); FW.fl = { mesh: mesh, U: UF };
  }
  function fwLight(dt, T, now) {
    var L = FW.loaded, live = !!(L && NIGHT >= 0.25 && T > -1 && T < L.dur + 3), tk = live ? 0.3 : 1;
    if (FW.skyK === undefined) { FW.skyK = 1; FW.skyLast = 1; }
    if (FW.skySnap) { FW.skyK = tk; FW.skySnap = false; }
    FW.skyK += (tk - FW.skyK) * Math.min(1, dt * (tk < FW.skyK ? 1.0 : 0.12));
    window.OBRA_FWK = FW.skyK;                              // 花火の最中は 0.3 に 近づく(1=ふだん)。吹き出し・名前の札が これを見て 小さく・うすくなる(2026-12-18)
    if (Math.abs(FW.skyK - FW.skyLast) > 0.003 || (tk === 1 && FW.skyK > 0.997 && FW.skyLast !== 1)) { if (FW.skyK > 0.997) FW.skyK = 1; FW.skyLast = FW.skyK; if (window.OBRA_soraDim) window.OBRA_soraDim(FW.skyK); }
    // 開いた玉の 光
    var fa = 0, dm = 0, dc = null, n = 0, i, sh, k;
    if (L && live && FW.fl) {
      var U6 = FW.fl.U, act = [];
      while (FW.lp < L.shells.length && T - L.shells[FW.lp].tb > 3) FW.lp++;
      for (i = FW.lp || 0; i < L.shells.length; i++) { sh = L.shells[i]; if (sh.tb > T) break; k = T - sh.tb; if (k > 2.6) continue; act.push([Math.exp(-k / (sh.type === 'sanjaku' ? 1.6 : 0.75)) * (0.45 + 0.55 * (sh.sz || 0.7)) * Math.min(1, k * 14 + 0.25) * (sh.type === 'sanjaku' ? 3 : 1), sh]); }
      act.sort(function (a, b) { return b[0] - a[0]; });
      for (i = 0; i < 6; i++) {
        var a = act[i], Lv = U6.uL.value[i], Cv = U6.uC.value[i];
        if (a) { sh = a[1]; var SJ = sh.type === 'sanjaku'; Lv.set(sh.cx, -sh.cy, SJ ? 240 : 70 + 50 * (sh.sz || 0.7), (SJ ? 0.22 : 0.34) * a[0]); Cv.set(sh.c1[0] * 0.85 + 0.15, sh.c1[1] * 0.85 + 0.15, sh.c1[2] * 0.85 + 0.15); fa += a[0]; if (a[0] > dm) { dm = a[0]; dc = sh.c1; } n++; }
        else Lv.w = 0;
      }
    }
    var on = fa > 0.01; if (FW.fl) FW.fl.mesh.visible = on;
    // 2026-12-20 三尺玉: 画面ぜんたいが 金色に 明るくなる(ひらいた 瞬間が いちばん 明るく、ゆっくり もどる)
    var sjF = 0;
    if (L && live) { if (L.sj === undefined) { L.sj = null; for (i = L.shells.length - 1; i >= 0; i--) if (L.shells[i].type === 'sanjaku') { L.sj = L.shells[i]; break; } }
      if (L.sj) { k = T - L.sj.tb; if (k > 0 && k < 14) sjF = Math.min(1, k * 8) * (0.62 * Math.exp(-k / 0.9) + 0.22 * Math.exp(-k / 4.5)); } }
    if (sjF > 0.004 || FW.sjOn) {
      if (!FW.sjEl) { var fe = document.createElement('div'); fe.id = 'hamabeSanjaku'; fe.setAttribute('style', 'position:fixed;inset:0;pointer-events:none;z-index:2;opacity:0;mix-blend-mode:screen;background:radial-gradient(ellipse at 50% 22%,rgba(255,246,222,1) 0%,rgba(255,214,140,.85) 38%,rgba(255,170,80,.45) 80%,rgba(255,150,60,.3) 100%)'); document.body.appendChild(fe); FW.sjEl = fe; }
      FW.sjEl.style.opacity = sjF.toFixed(3); FW.sjOn = sjF > 0.004;
    }
    var wd = FW.wood; if (wd) {
      if (on) {
        var q = Math.min(1, fa) * 0.16, m = Math.max(dc[0], dc[1], dc[2]) || 1;            // いちばん 強い玉の 色を ほんのり(温かい木の色が 主。灰色に ならない)
        wd.emissive.setRGB(1.0 + (dc[0] / m - 1.0) * q, 0.66 + (dc[1] / m - 0.66) * q, 0.38 + (dc[2] / m - 0.38) * q);
        wd.emissiveIntensity = 0.10 * NIGHT + 0.012 * Math.min(1, fa); FW.wOn = true;
      } else if (FW.wOn) { FW.wOn = false; wd.emissive.setHex(0xffa860); wd.emissiveIntensity = 0.10 * NIGHT; }
    }
  }
  function fwTick(dt) {
    if (!FW.root) { if (!FW.panel) return; }
    FW.tAcc += dt; FW.pAcc += dt;
    var now = Date.now(), T = fwTime();
    if (FW.loaded) {
      var vis = NIGHT >= 0.25;
      if (U && FW.U) { FW.U.uT.value = T; }
      var made = 0;
      FW.loaded.chunks.forEach(function (c) {
        if (c.t1 < T - 1) { fwChunkDrop(c); return; }                                  // 終わった分は すてる
        if (!c.o && c.t0 < T + 20 && made < 1) { fwChunkMake(c); made++; }              // 少し先の分を 1コマに1つずつ 作る
        if (c.o) { var on = vis && T > c.t0 - 0.5 && T < c.t1; c.o.visible = on; c.m.visible = on; }
      });
      fwSoundTick(T);
      if (FW.pin === null && T > FW.loaded.dur + 7) { fwClear(); }
    }
    try { fwLight(dt, T, now); } catch (e) { }
    if (FW.tAcc > 0.5) {         // 0.5秒ごと: ショーの 切りかえ・ぱねる・掲示板
      FW.tAcc = 0;
      var st0 = showState(now), soon = st0.cur || (st0.nxt && st0.nxt.start - now < 14000);
      if (soon && FW.test && FW.test.mine) { FW.test = null; FW.mineAuto = false; fwClear(); }          // みんなの花火が 始まる → 自分だけの花火は おしまい
      if (FW.pin === null && FW.mineAuto && !soon && FW.loaded && FW.loaded.slot.mine && now > FW.loaded.start + FW.loaded.dur * 1000 + 3000) {
        var cpp = H.camera.position; if (Math.hypot(cpp.x - 40, -cpp.z + 560) < 400) fwStartMine(); else FW.mineAuto = false;   // 浜にいる間は つぎの花火大会へ
      }
      if (st0.cur && FW.autoNight !== st0.cur.id) {                                                    // みんなの花火の時間: 浜の近くの人は 夜にする(1回だけ)
        var cpn = H.camera.position; if (Math.hypot(cpn.x - 40, -cpn.z + 560) < 400) { FW.autoNight = st0.cur.id; if (window.__obra && __obra.state && __obra.state().time !== 'night' && __obra.setTime) { __obra.setTime('night'); if (H.hint) H.hint('🎆 みんなの花火が始まりました'); } }
      }
      if (FW.pin === null && !(FW.loaded && FW.loaded.slot.kind === 'test' && now < FW.loaded.start + FW.loaded.dur * 1000 + 7000)) {
        var st = st0, want = st.cur || (st.nxt && st.nxt.start - now < 14000 ? st.nxt : null);
        if (want && (!FW.loaded || FW.loaded.slot.id !== want.id)) fwLoad(want, genShow(hashStr(want.id), want.dur, want.kind, 0, want.xmas, want.start));
      }
      if (FW.U && U) { H.renderer.getDrawingBufferSize(tmpV || (tmpV = new THREE.Vector2())); FW.U.uScale.value = tmpV.y / (2 * Math.tan(H.camera.fov * Math.PI / 360)); var pr = H.renderer.getPixelRatio(); FW.U.uMinPx.value = 1.6 * pr; FW.U.uMaxPx.value = 14 * pr; var f = H.scene.fog; if (f && f.color) { FW.U.uFogC.value.copy(f.color); FW.U.uFogN.value = f.near; FW.U.uFogF.value = f.far; } }
      var cp = H.camera.position, dv = Math.hypot(cp.x - 40, -cp.z + 560), near = dv < 140, tx = fwText(now);
      var scn = FW.loaded && NIGHT >= 0.25 ? fwScene() : null;          // 景が かわったら 名前と ひとことを 少しだけ 出す
      if (scn && FW.lastSc !== FW.loaded.slot.id + scn.no) { FW.lastSc = FW.loaded.slot.id + scn.no; if (near && H.hint && !document.body.classList.contains('photo') && !/[?&]satsuei=1/.test(location.search)) H.hint('🎆 ' + (scn.label || '第' + scn.no + '景「' + scn.name + '」') + ' ── ' + scn.sub); }
      if (near) { var key = tx.l1 + '|' + tx.l2; if (key !== FW.lastBoard) { FW.lastBoard = key; FW.nb = (FW.nb || 0) + 1; drawBoard(tx.l1, tx.l2, tx.l3); } }
      if (FW.nextFin && now - FW.nextT > 120e3) FW.nextFin = false;
      if (AUD) { var gw = FW.gForce ? 1 : (FW.test && now < FW.test.start + FW.test.dur * 1000 + 4000 ? 1 : fwGatherNow()); AUD.visible = !!gw && NIGHT >= 0.25; }
      if (FW.panel) {
        var photo = document.body.classList.contains('photo'), intro = document.getElementById('intro'), show = near && !photo && !(intro && intro.offsetWidth > 0);
        FW.panel.hidden = !show;
        if (show) {
          document.getElementById('hfwT').textContent = tx.short;
          var testing = !!(FW.test && now < FW.test.start + FW.test.dur * 1000), live = !!tx.live;
          var mineOn = testing && FW.test.mine;
          document.getElementById('hfwTest').style.display = live ? 'none' : '';
          document.getElementById('hfwTest').textContent = mineOn ? '⏹ 自分だけの花火を やめる' : '🎆 いま見る(自分だけ)'; document.getElementById('hfwTest').disabled = testing && !mineOn; document.getElementById('hfwTest').style.opacity = testing && !mineOn ? 0.5 : 1;
          document.getElementById('hfwPick').style.display = live ? 'none' : ''; if (live && FW.pick) FW.pick.hidden = true;
          var isNight = window.__obra && __obra.state && __obra.state().time === 'night';
          document.getElementById('hfwNight').style.display = isNight ? 'none' : '';
        }
      }
    }
  }

  // ================= 毎コマ・夜 =================
  function night(n) {
    NIGHT = n;
    if (!U) return;
    U.uOn.value = n < 0.25 ? 0 : n;
    GLOWM.forEach(function (m) { m.emissiveIntensity = n; });
    WARM.forEach(function (w) { w[0].emissiveIntensity = w[1] * n; });
    if (WARMM) { WARMM.opacity = n; WARMO.visible = n >= 0.2; }
    if (DAYM) DAYM.visible = n < 0.45;                    // 昼だけの飾りは 夜は 消す(夜は 電球と ストーブの 世界)
    if (SIGNM) { var k = 0.55 + 0.45 * n; SIGNM.color.setRGB(k, k, k); }
    for (var i = 0; i < PTS.length; i++) PTS[i].visible = n >= 0.25 && PTS[i].userData.vis !== false;
    if (FLM) FLM.uniforms.uNight.value = n;
    if (ASOBI && ASOBI.night) ASOBI.night(n);
  }
  var visT = 0, tmpV = null;
  function tick(dt) {
    if (!READY) return;
    TT += dt; U.uTime.value = TT; visT += dt;
    fwTick(dt);
    if (FLM) FLM.uniforms.uT.value = TT;
    if (ASOBI) { try { ASOBI.tick(dt); } catch (e) { console.error('浜の あそび tick', e); ASOBI = null; } }
    if (visT > 0.3) {
      visT = 0; var cp = H.camera.position, cx = cp.x, cy = -cp.z;
      for (var i = 0; i < VIS.length; i++) {
        var v = VIS[i], on = Math.hypot(cx - v.c[0], cy - v.c[1]) - v.r < v.lim;
        if (v.pts) { v.o.userData.vis = on; v.o.visible = on && NIGHT >= 0.25; } else v.o.visible = on;
      }
    }
    if (U.uOn.value > 0) {
      if (!tmpV) tmpV = new THREE.Vector2();
      H.renderer.getDrawingBufferSize(tmpV); U.uScale.value = tmpV.y / (2 * Math.tan(H.camera.fov * Math.PI / 360));
      var pr = H.renderer.getPixelRatio(); U.uMinPx.value = 1.8 * pr; U.uMaxPx.value = 64 * pr;
      var f = H.scene.fog; if (f && f.color) { U.uFogC.value.copy(f.color); U.uFogN.value = f.near; U.uFogF.value = f.far; }
    }
  }

  // ================= 島に差しこむ =================
  var P = { name: '花火の浜' };
  P.build = function (h) { H = h; THREE = h.THREE; tryBuild(); };
  P.night = function (n) { try { night(n); } catch (e) { console.error('花火の浜 night', e); } };
  P.tick = function (dt) { try { tick(dt); } catch (e) { console.error('花火の浜 tick', e); READY = false; } };
  P.walk = function (x, y, g) { return READY ? walk(x, y, g) : null; };
  P.ground = function (x, y, g) { return READY ? ground(x, y, g) : null; };
  P.noTree = function (x, y) { return noTree(x, y); };
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  if (!OFF) window.OBRA_PLUGINS.push(P);
  window.OBRA_hamabe = function () {
    S.fw = { chunks: function () { return FW.loaded ? FW.loaded.chunks : null; }, make: function (c) { fwChunkMake(c); }, state: function () { return showState(Date.now()); }, text: function () { return fwText(Date.now()); }, test: fwStartTest, mine: fwStartMine, pick: fwStartPick, stopMine: fwStopMine, oto: function () { return Object.keys(OTO.buf); }, pin: function (t) { FW.pin = t; FW.skySnap = true; }, loaded: function () { return FW.loaded ? { id: FW.loaded.slot.id, n: FW.loaded.shells.length, shells: FW.loaded.shells.map(function (q) { return [q.tb, q.type, q.cx, q.cy, q.cz]; }), chunks: FW.loaded.chunks.map(function (c) { return [c.t0, c.t1, c.n, !!(c.o && c.o.visible)]; }) } : null; },
      force: function (id) { FW.gForce = id || null; },
      board: function () { return [FW.nb || 0, FW.lastBoard, FW.tAcc]; },
      gather: function () { if (!READY || !CFG) return null; if (FW.gForce) return { id: FW.gForce, start: Date.now(), dur: 90, kind: 'test' }; var now = Date.now(), sl = slotsAround(now); for (var i = 0; i < sl.length; i++) { var q = sl[i]; if (now >= q.start - 480e3 && now < q.start + q.dur * 1000 + 240e3) return { id: q.id, start: q.start, dur: q.dur, kind: q.kind }; } return null; },
      slots: function (t) { return slotsAround(t || Date.now()); }, load: function (id, start, dur, kind, nTest, xmas) { var sl = { id: id, kind: kind, start: start, dur: dur, name: id }; fwLoad(sl, genShow(hashStr(id), dur, kind, nTest || 0, xmas)); }, sound: function () { return FW.sound; } };
    S.walk = walk; S.ground = ground; S.blockedAt = blockedAt; S.inDeck = inDeck; S.pathLen = LN ? LN.len : 0; S.at = at; S.cfg = CFG; S.distToPath = distToPath; S.sAtX = sAtX;
    S.asobi = ASOBI;
    S.info = function () { return { ok: S.ok, tri: Math.round(S.tri), bulbs: S.bulbs, ms: S.ms, parts: S.parts, blockers: S.blockers, karui: KARUI }; };
    return S;
  };
})();
