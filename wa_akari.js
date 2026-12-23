/* オブラ・エテルナ 京都の町並みの「和のイルミネーション」(2026-12-23 ノブさん)
   「和風な感じのイルミネーションを作って 全体的に飾り付けて。細かいところまで」「いつでも 取り外すことのできるような形で」
   ・町並み(kyoto.js)とは別の部品。設計図 sekkeizu/machi/kazari/wa_akari.json の「付ける」で 付け外し。?wa=0 で 外して開く。OBRA_wa.set(false) で その場で外れる。
   ・道ごとに主役がちがう: 表の坂=提灯の連なり / 西下の小道=桜と流し灯籠 / 東上=藤棚 / 西上=金魚提灯 / 東下=和傘と手まり / 塔の広場=折り鶴・満月・傘
   ・軽くするしくみ:
       同じ形は まとめて置く(インスタンス)。町を 64m ごとの ますに分け、遠いますは 形を描かず 灯りの点だけにする
       柄は 1枚の絵に全部入れる(材料は 1つ)。石だたみや壁の照り返しは「灯りの色の地図」1枚(kyoto_fuzei.js の FZ.WA)で染める = 本物のライトは 0
   座標: データは x=東・y=北。three.js では (x, 高さ, -y)。向き(ラジアン)は 北=0・東=+
   古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。 */
(function () {
  'use strict';
  var TAU = Math.PI * 2, WE = window.OBRA_waE, C = WE.CELL, IRO = WE.IRO, FZ = window.OBRA_kyotoFuzei;
  var CFG = null, H = null, THREE = null, K = null, D = null, built = false, KARUI = false, NIGHT = 0, ROOT = null, PXPY = null;
  var OBS = [], OBH = {}, U = null, MW = null, MP = null, MD = null, MK = null, MS = null, ML = null, CEL = {}, LIGHT = [], FLOCK = null, PLACE = [], TEX = [], GEO = {}, ST = {}, onT = 0;
  var rr = null, LAND = null;
  function q(o, k, d) { return o && o[k] !== undefined && o[k] !== null ? o[k] : d; }
  function use(n) { return q(CFG['飾り'], n, true) !== false; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function pick(a) { return a[Math.floor(rr() * a.length)]; }

  // ================= 付けるか 外すか =================
  function wanted() {
    var m = /[?&]wa=([01])/.exec(location.search); if (m) return m[1] === '1';
    var s = q(CFG, '付ける', 'いつも'); if (s === 'なし' || s === false) return false; if (s !== '期間') return true;
    var d = new Date(), n = (d.getMonth() + 1) * 100 + d.getDate(), p = q(CFG, '期間', {}), a = String(q(p, 'から', '12-01')).split('-'), b = String(q(p, 'まで', '02-28')).split('-'), f = +a[0] * 100 + +a[1], t = +b[0] * 100 + +b[1];
    return f <= t ? (n >= f && n <= t) : (n >= f || n <= t);
  }

  // ================= ます(64m)ごとに ためる =================
  var CS = 64;
  function cel(x, y) { var k = Math.floor(x / CS) + ',' + Math.floor(y / CS); return CEL[k] || (CEL[k] = { in: {}, b: { p: [], c: [], i: [] }, l: [], d: { p: [], u: [], c: [] }, k: { p: [], u: [], n: [] }, s: { p: [], n: [], c: [] } }); }
  var _q, _e, _m;
  // 置く: 形・柄・場所・大きさ・向き。o = {yaw, rx, rz, c:[色のかけ算], sw:ゆれ, g:光の強さ}
  function put(geo, uv, x, y, z, sx, sy, sz, o) {
    o = o || {}; _e.set(o.rx || 0, -(o.yaw || 0), o.rz || 0, 'YXZ'); _q.setFromEuler(_e);
    _m.compose(new THREE.Vector3(x, z, -y), _q, new THREE.Vector3(sx, sy, sz));
    var t = cel(x, y).in, a = t[geo] || (t[geo] = { m: [], u: [], c: [], s: [] }); for (var i = 0; i < 16; i++) a.m.push(_m.elements[i]);
    a.u.push(uv[0], uv[1], uv[2], uv[3]); var c = o.c || [1, 1, 1]; a.c.push(c[0], c[1], c[2]); a.s.push(o.sw || 0, rr(), o.g === undefined ? 1 : o.g); ST.n = (ST.n || 0) + 1;
  }
  // 灯りの点: 種類 0=またたく 1=走る 2=しずく 3=ずっと 4=息をする 6=ろうそく 7=散る花びら 8=ただよう光
  function bulb(x, y, z, c, sz, kind, s, ph) { var b = cel(x, y).b; b.p.push(x, z, -y); b.c.push(c[0], c[1], c[2]); b.i.push(sz, ph === undefined ? rr() : ph, kind || 0, s || 0); ST.b = (ST.b || 0) + 1; }
  function rope(a, b, sag, n) { var P = [], i, t; n = n || 8; for (i = 0; i <= n; i++) { t = i / n; P.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - sag * 4 * t * (1 - t)]); } return P; }
  function line(P) { var l = cel(P[0][0], P[0][1]).l; for (var i = 1; i < P.length; i++) l.push(P[i - 1][0], P[i - 1][2], -P[i - 1][1], P[i][0], P[i][2], -P[i][1]); }
  function strand(P, sp, c, sz, kind, s0) {       // 線にそって 点を並べる
    var acc = 0, next = 0, n = 0; if (KARUI) sp *= 1.45;
    for (var i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]); while (next <= acc + L) { var t = L > 0 ? (next - acc) / L : 0, cc = typeof c === 'function' ? c(n, next) : c; bulb(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), cc, sz, kind, (s0 || 0) + next); next += sp; n++; } acc += L; }
    return acc;
  }
  function drip(x, y, z, len, c, sz) { var n = Math.max(3, Math.round(len / (KARUI ? 0.3 : 0.2))), ph = rr(); for (var i = 0; i < n; i++) bulb(x, y, z - i / (n - 1) * len, typeof c === 'function' ? c(i / (n - 1)) : c, sz || 0.085, 2, i / (n - 1), ph); }
  function light(x, y, c, k, r) { LIGHT.push([x, y, c, k, r]); }
  function tri(s, a, b, c, col) { var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], n = [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; [a, b, c].forEach(function (p) { s.p.push(p[0], p[1], p[2]); s.n.push(n[0], n[1], n[2]); s.c.push(col[0], col[1], col[2]); }); }
  function tube(P, R, col, seg) {                 // 幹・枝・棒(P = [x,y,z] の列)
    seg = seg || 6; var s = cel(P[0][0], P[0][1]).s, rings = P.map(function (p, i) {
      var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], d = new THREE.Vector3(b[0] - a[0], b[2] - a[2], -(b[1] - a[1])).normalize(), h = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0), u = new THREE.Vector3().crossVectors(d, h).normalize(), v = new THREE.Vector3().crossVectors(d, u), o = [];
      for (var k = 0; k <= seg; k++) { var t = k / seg * TAU; o.push([p[0] + (u.x * Math.cos(t) + v.x * Math.sin(t)) * R[i], p[2] + (u.y * Math.cos(t) + v.y * Math.sin(t)) * R[i], -p[1] + (u.z * Math.cos(t) + v.z * Math.sin(t)) * R[i]]); } return o;
    });
    for (var i = 1; i < rings.length; i++) for (var k = 0; k < seg; k++) { tri(s, rings[i - 1][k], rings[i][k], rings[i][k + 1], col); tri(s, rings[i - 1][k], rings[i][k + 1], rings[i - 1][k + 1], col); }
  }
  function block(x, y, r, z) { var o = { x: x, y: y, r: r, z: z }; OBS.push(o); for (var gx = Math.floor((x - r) / 16); gx <= Math.floor((x + r) / 16); gx++) for (var gy = Math.floor((y - r) / 16); gy <= Math.floor((y + r) / 16); gy++) { var k = gx + ',' + gy; (OBH[k] = OBH[k] || []).push(o); } }
  function walk(x, y, gg) { if (!built) return null; var L = OBH[Math.floor(x / 16) + ',' + Math.floor(y / 16)]; if (!L) return null; for (var i = 0; i < L.length; i++) { var o = L[i]; if (gg !== undefined && (gg > o.z + 3 || gg < o.z - 4)) continue; if ((x - o.x) * (x - o.x) + (y - o.y) * (y - o.y) < o.r * o.r) return false; } return null; }

  // ================= 形 =================
  function G3() { this.p = []; this.n = []; this.u = []; this.i = []; }
  G3.prototype.v = function (x, y, z, nx, ny, nz, u, v) { this.p.push(x, y, z); this.n.push(nx, ny, nz); this.u.push(u, v); return this.p.length / 3 - 1; };
  G3.prototype.t = function (a, b, c, ua, ub, uc) { var X = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], Y = [c[0] - a[0], c[1] - a[1], c[2] - a[2]], n = [X[1] * Y[2] - X[2] * Y[1], X[2] * Y[0] - X[0] * Y[2], X[0] * Y[1] - X[1] * Y[0]], l = Math.hypot(n[0], n[1], n[2]) || 1, s = this; [[a, ua], [b, ub], [c, uc]].forEach(function (q) { s.i.push(s.v(q[0][0], q[0][1], q[0][2], n[0] / l, n[1] / l, n[2] / l, q[1][0], q[1][1])); }); };
  G3.prototype.lathe = function (prof, seg, uf) {     // prof = [[半径, 高さ, v], …]
    var s = this, base = [], j, k; prof.forEach(function (p, i) { var a = prof[Math.max(0, i - 1)], b = prof[Math.min(prof.length - 1, i + 1)], nr = -(b[1] - a[1]), ny = b[0] - a[0], l = Math.hypot(nr, ny) || 1, row = []; if (a[1] < b[1]) { nr = -nr; ny = -ny; } for (k = 0; k <= seg; k++) { var t = k / seg * TAU, c = Math.cos(t), d = Math.sin(t), uv = uf ? uf(c, d, p) : [k / seg, p[2]]; row.push(s.v(c * p[0], p[1], d * p[0], c * nr / l, ny / l, d * nr / l, uv[0], uv[1])); } base.push(row); });
    for (j = 1; j < base.length; j++) for (k = 0; k < seg; k++) s.i.push(base[j - 1][k], base[j][k], base[j][k + 1], base[j - 1][k], base[j][k + 1], base[j - 1][k + 1]);
  };
  G3.prototype.geo = function () { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); g.setIndex(this.i); return g; };
  function makeGeo() {
    var g, i, k, a;
    // 提灯: 上が原点(つり下げる)。高さ 1・はば 1
    g = new G3(); var pr = [[0.26, 0, 1], [0.3, -0.055, 0.935]]; for (i = 0; i <= 6; i++) { var t = i / 6; pr.push([0.3 + 0.2 * Math.pow(Math.sin(Math.PI * t), 0.62), -0.06 - 0.88 * t, 0.93 - 0.86 * t]); } pr.push([0.26, -1, 0]); g.lathe(pr, KARUI ? 9 : 12); GEO.chou = g.geo();
    // 和傘: てっぺんが原点・半径 1。すみの色見本を 柄と石づきに使う
    g = new G3(); var S = 0.485, ks = KARUI ? 16 : 24; g.lathe([[0.001, 0.0, 0], [0.34, -0.055, 0], [0.7, -0.17, 0], [1, -0.33, 0]], ks, function (c, d, p) { return [0.5 + c * p[0] * S, 0.5 + d * p[0] * S]; });
    g.lathe([[0.02, 0.05, 0], [0.02, -1.05, 0]], 5, function () { return [0.03, 0.03]; }); g.lathe([[0.001, 0.1, 0], [0.045, 0.03, 0], [0.05, -0.03, 0]], 7, function () { return [0.96, 0.96]; }); GEO.kasa = g.geo();
    // 竹: 下が原点・高さ 1・太さ 1。上は ななめに切る
    g = new G3(); g.lathe([[0.5, 0, 0], [0.5, 1, 1]], KARUI ? 8 : 10); for (i = 0; i < g.p.length; i += 3) if (g.p[i + 1] > 0.5) g.p[i + 1] = 1 - 0.11 + g.p[i] * 0.22; GEO.take = g.geo();
    g = new G3(); k = 10; for (i = 0; i < k; i++) { a = i / k * TAU; var b = (i + 1) / k * TAU; g.t([0, 0.89, 0], [Math.cos(b) * 0.43, 0.885 + Math.cos(b) * 0.43 * 0.22, Math.sin(b) * 0.43], [Math.cos(a) * 0.43, 0.885 + Math.cos(a) * 0.43 * 0.22, Math.sin(a) * 0.43], [0.5, 0.5], [0.6, 0.5], [0.5, 0.6]); } GEO.takeH = g.geo();     // 切り口(光る)
    // 玉(手まり・月): 直径 1
    function ball(n, m) { var o = new G3(), pf = []; for (var j = 0; j <= m; j++) { var h = j / m * Math.PI; pf.push([Math.sin(h) * 0.5 + 0.0005, Math.cos(h) * 0.5, 1 - j / m]); } o.lathe(pf, n); return o.geo(); }
    GEO.mari = ball(KARUI ? 10 : 14, KARUI ? 7 : 9); GEO.mariS = ball(8, 5); GEO.tsuki = ball(28, 18);
    // 棒・筒(色見本を使う)
    g = new G3(); g.lathe([[0.001, 1, 0], [0.5, 1, 0], [0.5, 0, 0]], 7, function () { return [0.5, 0.5]; }); GEO.bou = g.geo();
    g = new G3(); [[1, 0, 0], [-1, 0, 0], [0, 0, 1], [0, 0, -1], [0, 1, 0], [0, -1, 0]].forEach(function (n) { var u = n[1] ? [1, 0, 0] : [n[2], 0, -n[0]], w = n[1] ? [0, 0, -n[1]] : [0, 1, 0]; function P(s, t) { return [n[0] * 0.5 + u[0] * s + w[0] * t, 0.5 + n[1] * 0.5 + u[1] * s + w[1] * t, n[2] * 0.5 + u[2] * s + w[2] * t]; } g.t(P(-0.5, -0.5), P(0.5, -0.5), P(0.5, 0.5), [0, 0], [1, 0], [1, 1]); g.t(P(-0.5, -0.5), P(0.5, 0.5), P(-0.5, 0.5), [0, 0], [1, 1], [0, 1]); }); GEO.hako = g.geo();
    // 房(組みひもの飾り): 上が原点
    g = new G3(); g.lathe([[0.02, 0, 0], [0.34, -0.12, 0], [0.34, -0.26, 0], [0.14, -0.36, 0], [0.42, -0.5, 0], [0.5, -1, 0]], 6, function () { return [0.5, 0.5]; }); GEO.fusa = g.geo();
    // 藤の花房(上が原点)・桜のかたまり(まん中が原点): 絵の札を 十字に組む
    function fuda(y0, y1, n) { var o = new G3(); for (var j = 0; j < n; j++) { var c = Math.cos(j * Math.PI / n), d = Math.sin(j * Math.PI / n), A = [-0.5 * c, y0, -0.5 * d], B = [0.5 * c, y0, 0.5 * d], Cc = [0.5 * c, y1, 0.5 * d], E = [-0.5 * c, y1, -0.5 * d]; o.t(A, B, Cc, [0, 0], [1, 0], [1, 1]); o.t(A, Cc, E, [0, 0], [1, 1], [0, 1]); } for (j = 0; j < o.n.length; j += 3) { o.n[j] = 0; o.n[j + 1] = 1; o.n[j + 2] = 0; } return o.geo(); }
    GEO.fuji = fuda(-1, 0, 2); GEO.hana = fuda(-0.5, 0.5, 2);
    // 金魚提灯: 頭が +x・長さ およそ 1.5・まん中が原点
    g = new G3(); var pf = []; for (i = 0; i <= 8; i++) { a = i / 8; pf.push([0.001 + 0.34 * Math.pow(Math.sin(Math.PI * Math.pow(a, 0.8)), 0.7), a, 0]); } var g0 = new G3(); g0.lathe(pf, KARUI ? 8 : 10);
    for (i = 0; i < g0.p.length / 3; i++) { var x = g0.p[i * 3 + 1] * 1.05 - 0.45, yy = g0.p[i * 3], zz = g0.p[i * 3 + 2] * 0.86; g.v(x, yy, zz, g0.n[i * 3 + 1], g0.n[i * 3], g0.n[i * 3 + 2], 0.33 + (x + 0.45) / 1.05 * 0.66, clamp(0.5 + yy * 1.42, 0.01, 0.99)); } g.i = g0.i.slice();
    [[0.42, 0.10], [0.42, -0.10], [-0.36, 0.16], [-0.36, -0.16]].forEach(function (f) { g.t([-0.38, 0.05, 0], [-0.38, -0.05, 0], [-0.98, f[0], f[1]], [0.29, 0.55], [0.29, 0.45], [0.01, 0.5 + f[0]]); g.t([-0.38, 0, 0], [-0.98, f[0], f[1]], [-0.82, f[0] * 0.15, f[1] * 0.5], [0.29, 0.5], [0.01, 0.5 + f[0]], [0.05, 0.5]); });
    g.t([-0.15, 0.31, 0], [0.2, 0.32, 0], [-0.22, 0.52, 0], [0.2, 0.6], [0.28, 0.6], [0.05, 0.9]); [-1, 1].forEach(function (s) { g.t([0.1, -0.08, s * 0.27], [0.24, -0.1, s * 0.26], [0.0, -0.3, s * 0.46], [0.25, 0.4], [0.28, 0.45], [0.05, 0.2]); }); GEO.kingyo = g.geo();
    // 折り鶴: 頭が +x・つばさのはば 1.7
    g = new G3(); (function () { function uv(p) { return [0.5 + p[0] * 0.45, 0.5 + (p[2] + p[1] * 0.3) * 0.42]; } function T(a, b, c) { g.t(a, b, c, uv(a), uv(b), uv(c)); } [-1, 1].forEach(function (s) { var F = [0.32, 0, 0.03 * s], R = [-0.32, 0, 0.03 * s], P = [0, 0.16, 0], W = [-0.06, 0.40, 0.70 * s], B = [0, -0.2, 0], M = [0.13, 0.20, 0.34 * s]; T(F, P, M); T(P, W, M); T(F, M, W); T(P, R, W); T(F, B, R); T([0.18, 0.03, 0.035 * s], [0.16, -0.06, 0], [0.6, 0.36, 0]); T([0.6, 0.36, 0], [0.55, 0.3, 0.012 * s], [0.78, 0.22, 0]); T([-0.18, 0.03, 0.035 * s], [-0.16, -0.06, 0], [-0.66, 0.42, 0]); }); })(); GEO.tsuru = g.geo();
    // 蓮: 花びら 2重・下が原点・直径 1
    g = new G3(); [[8, 0.5, 0.16, 0], [6, 0.34, 0.3, 0.4]].forEach(function (w) { for (var j = 0; j < w[0]; j++) { var a0 = j / w[0] * TAU + w[3], dw = TAU / w[0] * 0.62, f = function (r, a, y) { return [Math.cos(a) * r, y, Math.sin(a) * r]; }; var O = f(0.06, a0, 0.02), Lq = f(w[1] * 0.62, a0 - dw / 1.2, w[2] * 0.42), Rq = f(w[1] * 0.62, a0 + dw / 1.2, w[2] * 0.42), Tt = f(w[1], a0, w[2]); g.t(O, Lq, Tt, [0.5, 0], [0.1, 0.5], [0.5, 1]); g.t(O, Tt, Rq, [0.5, 0], [0.5, 1], [0.9, 0.5]); } }); GEO.hasu = g.geo();
  }

  // ================= 材料 =================
  function tex(cv, srgb) { var t = new THREE.CanvasTexture(cv); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = KARUI ? 2 : 4; t.userData.moyou = false; TEX.push(t); return t; }
  function makeMat() {
    U = { uT: { value: 0 }, uScale: { value: 800 }, uOn: { value: 0 }, uMin: { value: 1.5 }, uMax: { value: 60 }, uFogC: { value: new THREE.Color(0x0c1530) }, uFogN: { value: 260 }, uFogF: { value: 2200 } };
    var a = WE.atlas(KARUI);
    MW = new THREE.MeshLambertMaterial({ map: tex(a[0], true), emissiveMap: tex(a[1], true), emissive: 0xffffff, emissiveIntensity: 0, alphaTest: 0.42, side: THREE.DoubleSide });
    MW.onBeforeCompile = function (s) {
      s.uniforms.uT = U.uT;
      s.vertexShader = 'attribute vec4 iUv; attribute vec3 iSw; uniform float uT; varying float vGl; varying float vUp;\n' + s.vertexShader
        .replace('#include <uv_vertex>', '#include <uv_vertex>\n vUp = step(0.999, normal.y); vMapUv = uv * iUv.zw + iUv.xy; vEmissiveMapUv = vMapUv; vGl = iSw.z * (0.94 + 0.06 * sin(uT * (2.0 + iSw.y * 3.0) + iSw.y * 60.0));')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\n { float sA = iSw.x * sin(uT * (0.7 + iSw.y * 0.5) + iSw.y * 40.0), sB = iSw.x * 0.6 * sin(uT * (0.53 + iSw.y * 0.4) + iSw.y * 71.0); transformed.x += transformed.y * sA; transformed.z += transformed.y * sB; }');
      s.fragmentShader = 'varying float vGl; varying float vUp;\n' + s.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n if (vUp > 0.5) normal = normalize((viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xyz);').replace('#include <color_fragment>', '#ifdef USE_COLOR\n diffuseColor.rgb *= min(vColor.rgb, vec3(1.25));\n #endif').replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance *= vGl;\n #ifdef USE_COLOR\n totalEmissiveRadiance *= vColor.rgb;\n #endif');
    };
    MW.customProgramCacheKey = function () { return 'waAkari'; };
    MP = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: ['uniform float uT, uScale, uOn, uMin, uMax, uFogN, uFogF; attribute vec3 aCol; attribute vec4 aInf; varying vec3 vC; varying float vA, vK, vF;',
        'void main(){ vec3 p = position; float sz = aInf.x, ph = aInf.y, kd = aInf.z, s = aInf.w, b = 1.0;',
        ' if (kd < 0.5) b = 0.74 + 0.26 * sin(uT * (0.8 + ph * 1.8) + ph * 40.0);',
        ' else if (kd < 1.5) b = 0.55 + 0.75 * pow(0.5 + 0.5 * sin(s * 0.5 - uT * 1.6), 4.0);',
        ' else if (kd < 2.5) { float f = fract(uT * 0.26 + ph); b = 0.42 + 1.25 * exp(-pow((s - f * 1.5 + 0.25) * 6.0, 2.0)); }',
        ' else if (kd < 3.5) b = 1.1;',
        ' else if (kd < 4.5) b = 0.8 + 0.3 * sin(uT * 0.8 + ph * 6.3);',
        ' else if (kd < 6.5) b = 0.88 + 0.14 * sin(uT * 7.0 + ph * 30.0) * sin(uT * 4.3 + ph * 11.0);',
        ' else if (kd < 7.5) { float f = fract(uT * (0.07 + ph * 0.05) + ph * 7.0); p.y -= f * s; p.x += sin(uT * 0.9 + ph * 40.0) * 0.6 * f + f * 1.2; p.z += cos(uT * 0.7 + ph * 23.0) * 0.6 * f; b = smoothstep(0.0, 0.08, f) * (1.0 - smoothstep(0.9, 1.0, f)); }',
        ' else { p.x += sin(uT * 0.31 + ph * 50.0) * s; p.z += cos(uT * 0.27 + ph * 33.0) * s; p.y += sin(uT * 0.45 + ph * 21.0) * s * 0.4; b = pow(0.5 + 0.5 * sin(uT * (0.6 + ph) + ph * 90.0), 3.0) * 1.4; }',
        ' vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = max(-mv.z, 0.1), px = sz * uScale / d;',
        ' vA = uOn * clamp(px / uMin, 0.12, 1.0); gl_PointSize = clamp(px * 3.2, uMin, uMax); vK = clamp((gl_PointSize - uMin) / (5.0 * uMin), 0.0, 1.0); vC = aCol * b; vF = smoothstep(uFogN, uFogF, d) * 0.55; gl_Position = projectionMatrix * mv; }'].join('\n'),
      fragmentShader: ['uniform vec3 uFogC; varying vec3 vC; varying float vA, vK, vF;',
        'void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r = dot(q, q); if (r > 1.0) discard; float core = exp(-r * mix(1.2, 20.0, vK)), halo = exp(-r * mix(1.0, 4.2, vK)) * 0.30 * (1.0 - r);',
        ' vec3 c = vC * halo + mix(vC, vec3(1.0), 0.22) * core * 0.95; c = mix(c, uFogC * (core + halo), vF); gl_FragColor = vec4(c * vA * 1.2, 1.0); }'].join('\n') });
    MD = new THREE.MeshBasicMaterial({ map: tex(WE.moyou(KARUI), true), vertexColors: true, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0, fog: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide });
    var nm = CFG['小道の名前'], kt = tex(WE.kanban([nm['入口'], nm['桜'], nm['藤'], nm['金魚'], nm['傘']], KARUI), true);
    MK = new THREE.MeshLambertMaterial({ map: kt, emissiveMap: kt, emissive: 0xffc27a, emissiveIntensity: 0, side: THREE.DoubleSide });
    MS = new THREE.MeshLambertMaterial({ vertexColors: true }); ML = new THREE.LineBasicMaterial({ color: 0x1c1511 });
  }

  // ================= 町の寸法を読む道具 =================
  var SEG = null, HS = null, DOOR = null;
  function laneS(L, s) { s = clamp(s, 0, L.len); var i = 1; while (i < L.pts.length - 1 && s > L.acc[i]) i++; var a = L.pts[i - 1], b = L.pts[i], l = L.acc[i] - L.acc[i - 1], t = (s - L.acc[i - 1]) / l, ux = (b[0] - a[0]) / l, uy = (b[1] - a[1]) / l; return { x: lerp(a[0], b[0], t), y: lerp(a[1], b[1], t), ux: ux, uy: uy, nx: -uy, ny: ux, i: i, s: s - L.acc[i - 1], yaw: Math.atan2(ux, uy) }; }
  function off(p, o, f) { return [p.x + p.nx * o + p.ux * (f || 0), p.y + p.ny * o + p.uy * (f || 0)]; }
  function groundZ(x, y) {           // 足もとの高さ(石段は 1段ずつの高さ)
    var L = D.LANES[0], P = L.pts, best = null, W2 = L.w / 2 + 0.72, i;
    for (i = 0; i < P.length; i++) if (Math.hypot(x - P[i][0], y - P[i][1]) < W2 + 0.44) return D.profAt(L, L.acc[i]) + 0.06;
    for (i = 1; i < P.length; i++) { var a = P[i - 1], l = L.acc[i] - L.acc[i - 1], ux = (P[i][0] - a[0]) / l, uy = (P[i][1] - a[1]) / l, s = (x - a[0]) * ux + (y - a[1]) * uy, t = -(x - a[0]) * uy + (y - a[1]) * ux; if (s < 0 || s > l || Math.abs(t) > W2) continue; (SEG[i] || []).forEach(function (r) { if (s >= r[1] && s < r[2]) best = r[3]; }); if (best !== null) return best; }
    var h = D.laneH(x, y, 0.8); if (h !== null) return h + 0.05;
    return H.hTerrain(x, y) + (Math.hypot(x - PXPY[0], y - PXPY[1]) < 21 ? 0.05 : 0);
  }
  function house(p, sd) {           // 道の点 p の sd がわ(左 +1・右 -1)に いちばん近い家
    var x = p.x, y = p.y, r = null; for (var i = 0; i < HS.length; i++) { var F = HS[i], dx = x - F.cx, dy = y - F.cy; if (Math.abs(dx) + Math.abs(dy) > 26) continue; if (((F.cx - x) * p.nx + (F.cy - y) * p.ny) * sd < 1) continue; var u = dx * F.c + dy * F.s, v = -dx * F.s + dy * F.c + F.d / 2; if (Math.abs(u) < F.w / 2 - 0.25 && v < 0 && v > -6) r = { F: F, u: u, v: v }; } return r;
  }
  function noki(h, f, dz) { var F = h.F.tei ? h.F.f2 : h.F, pl = D.wari(F), z = pl.zW - pl.pitch * pl.ovF - 0.16 + (dz || 0), e = F.xy(clamp(h.u + (f || 0), -F.w / 2 + 0.2, F.w / 2 - 0.2), -pl.ovF - 0.02); return [e[0], e[1], F.fl + z]; }      // 2階の軒先(ひもを結ぶ所)
  function nearDoor(x, y, r) { return DOOR.some(function (d) { return Math.hypot(d[0] - x, d[1] - y) < r; }); }
  function inHouse(x, y, m) { return HS.some(function (F) { var dx = x - F.cx, dy = y - F.cy; if (Math.abs(dx) + Math.abs(dy) > 40) return false; var u = dx * F.c + dy * F.s, v = -dx * F.s + dy * F.c + F.d / 2; return Math.abs(u) < F.w / 2 + m && v > -m && v < F.d + m; }); }
  function free(x, y, z, r) { if (inHouse(x, y, 0.05)) return false; for (var a = 0; a < 6; a++) if (OBRA_chikei.blockAt(x + Math.cos(a * TAU / 6) * r, y + Math.sin(a * TAU / 6) * r, z + 0.3).length) return false; return !OBRA_chikei.blockAt(x, y, z + 0.3).length; }

  // ================= 小さな部品 =================
  var ATA = [1.0, 0.62, 0.28], PINK = [1.0, 0.42, 0.58], FUJI = [0.66, 0.40, 1.0], KIN = [1.0, 0.72, 0.30], AI = [0.36, 0.66, 1.0], SHU = [1.0, 0.32, 0.16], WAKA = [0.66, 0.95, 0.42], YUKI = [0.92, 0.94, 1.0];
  var PINKS = [[1, 0.46, 0.62], [1, 0.66, 0.76], [1, 0.84, 0.88], [1, 0.36, 0.55]], KCOL = [SHU, FUJI, AI, PINK];
  var HSA = [1, 1.7, 1.35], HSI = [1, 4.2, 2.7], HMU = [0.42, 2.2, 4.0], HAO = [0.2, 4.4, 4.2], HKI = [1.0, 5.2, 0.9];      // 花の札の色ちがい(桃・しろ桃・藤・水色・金)
  function uvI(k) { return WE.uv(C.iro, IRO[k]); }
  function chou(x, y, z, s, cell, sw) { put('chou', WE.uv(cell), x, y, z, s * 0.86, s, s * 0.86, { yaw: rr() * TAU, sw: sw === undefined ? 0.05 : sw, g: 1.05 }); }
  function kasaOki(x, y, z, r, k, yaw, tint) {        // 地面に ころがした和傘(中から光る)。yaw = 絵の見える向き
    put('kasa', WE.uv(100 + k), x, y, z + 0.885 * r, r, r, r, { yaw: yaw, rx: -0.64, c: tint, g: 1.0 });
    var c = tint ? KCOL[k].map(function (v, i) { return v * 0.6 + tint[i] * 0.4; }) : KCOL[k]; light(x, y, c, 0.75, r * 1.9); bulb(x, y, z + 0.3 * r, c, 0.34 * r, 4);
  }
  function takeAkari(x, y, z, n, hs) {                 // 竹あかり: 竹を n 本 寄せて立て、縄で しばる
    var a0 = rr() * TAU; for (var i = 0; i < n; i++) { var a = a0 + i / n * TAU, d = n > 1 ? 0.098 : 0, h = hs * (1 - i * 0.22) * (0.94 + rr() * 0.12), t = 0.135 + rr() * 0.02, px = x + Math.cos(a) * d, py = y + Math.sin(a) * d, yw = rr() * TAU;
      put('take', WE.uv(i % 2 ? C.takeB : C.takeA), px, py, z - 0.03, t, h, t, { yaw: yw, g: 1.5 }); put('takeH', uvI('hiA'), px, py, z - 0.03, t, h, t, { yaw: yw, g: 0.8 }); }
    put('bou', uvI('wara'), x, y, z - 0.02, 0.37, 0.09, 0.37); put('bou', uvI('shu'), x, y, z + hs * 0.36, 0.325, 0.03, 0.325, { g: 0.6 });
    light(x, y, ATA, 0.62, 1.15); bulb(x, y, z + hs * 0.5, [1, 0.62, 0.24], 0.13, 6);
  }
  function mari(x, y, z, d) { put('mari', WE.uv(pick([C.temA, C.temB, C.temC])), x, y, z + d * 0.48, d, d, d, { yaw: rr() * TAU, rx: rr() * 1.2 - 0.6, rz: rr() - 0.5, g: 0.95 }); light(x, y, pick([ATA, PINK, FUJI]), 0.4, d * 1.8); }
  function fusa(x, y, z, s, k) { put('fusa', uvI(k), x, y, z, s * 0.3, s, s * 0.3, { sw: 0.08, g: 1.6 }); }

  // 光のしだれ桜: 幹・弓なりの枝・たれる光・小さな花の札・散る花びら。外の枝ほど低く出て 長くたれる(傘の形)
  function shidare(x, y, Ht, R, pal, cardC, lo) {
    var z = groundZ(x, y), bark = [0.10, 0.065, 0.05], a0 = rr() * TAU, tp = [x + Math.cos(a0) * 0.3, y + Math.sin(a0) * 0.3, z + Ht * 0.6], nB = KARUI ? 15 : 24;
    tube([[x, y, z - 0.4], [x + Math.cos(a0 + 2) * 0.22, y + Math.sin(a0 + 2) * 0.22, z + Ht * 0.3], tp], [Ht * 0.046, Ht * 0.034, Ht * 0.024], bark, 8);
    for (var i = 0; i < nB; i++) {
      var ly = i % 3, a = i * 2.39996 + rr() * 0.3, R1 = R * [1.0, 0.72, 0.42][ly] * (0.86 + rr() * 0.26), up = Ht * ([0.80, 0.94, 1.03][ly] + rr() * 0.05), end = up - Ht * [0.20, 0.13, 0.06][ly], P = [];
      for (var k = 0; k <= 8; k++) { var t = k / 8, u = Math.min(1, t / 0.55), h = t < 0.55 ? lerp(tp[2], z + up, 1 - (1 - u) * (1 - u)) : lerp(z + up, z + end, Math.pow((t - 0.55) / 0.45, 1.7)); P.push([tp[0] + Math.cos(a + t * 0.3) * R1 * Math.pow(t, 0.85), tp[1] + Math.sin(a + t * 0.3) * R1 * Math.pow(t, 0.85), h]); }
      tube(P, P.map(function (_, k) { return Ht * 0.010 * (1 - k / 9.5); }), bark, 4);
      strand(P, 0.26, function (n) { return pal[n % pal.length]; }, 0.07, 0);
      var nS = KARUI ? 3 : 5; for (k = 0; k < nS; k++) {
        var f = 0.4 + (k + rr() * 0.6) / nS * 0.6, j = Math.min(8, Math.round(f * 8)), e = P[j], ang = rr() * TAU, sx = e[0] + Math.cos(ang) * 0.32, sy = e[1] + Math.sin(ang) * 0.32, len = Math.max(0.7, (e[2] - z - lo) * (ly === 0 ? 0.7 + rr() * 0.3 : (ly === 1 ? 0.35 + rr() * 0.35 : 0.2 + rr() * 0.25)));
        line([[e[0], e[1], e[2]], [sx, sy, e[2] - 0.3], [sx, sy, e[2] - len]]); drip(sx, sy, e[2] - 0.15, len - 0.15, pick(pal), 0.08);
        for (h = 0.15 + rr() * 0.4; h < len; h += (KARUI ? 1.3 : 0.78) + rr() * 0.3) { var s = 0.34 - 0.14 * h / len + rr() * 0.06; put('hana', WE.uv(C.hana), sx, sy, e[2] - h, s, s, s, { yaw: rr() * 3, sw: 0.05, c: cardC, g: 0.42 + rr() * 0.2 }); }
      }
      for (k = 3; k <= 8; k += 2) { s = 0.42 + rr() * 0.2; put('hana', WE.uv(C.hana), P[k][0], P[k][1], P[k][2] + 0.04, s, s, s, { yaw: rr() * 3, c: cardC, g: 0.45 }); }
    }
    for (i = 0; i < (KARUI ? 18 : 40); i++) { a = rr() * TAU; var d = Math.sqrt(rr()) * R; bulb(x + Math.cos(a) * d, y + Math.sin(a) * d, z + Ht * 0.8, pick(pal), 0.06, 7, Ht * 0.8); }
    for (i = 0; i < 5; i++) light(x + Math.cos(i * TAU / 5) * R * 0.55, y + Math.sin(i * TAU / 5) * R * 0.55, pal[i % pal.length], 0.5, R * 0.6);
    light(x, y, pal[0], 0.8, R * 0.5); block(x, y, Ht * 0.045 + 0.32, z);
    for (i = 0; i < 4; i++) { a = a0 + i * TAU / 4 + 0.5; takeAkari(x + Math.cos(a) * 0.72, y + Math.sin(a) * 0.72, groundZ(x + Math.cos(a) * 0.72, y + Math.sin(a) * 0.72), 1, 0.5 + rr() * 0.25); }
  }
  // 雪吊り: 柱のてっぺんから 縄を円すいに張る
  function yukitsuri(x, y, zt, r, zb, n, c, sp) {
    for (var i = 0; i < n; i++) { var a = i / n * TAU, e = [x + Math.cos(a) * r, y + Math.sin(a) * r, zb], P = rope([x, y, zt], e, 0.02 * r, 5); line(P); strand(P, sp, c, r > 5 ? 0.1 : 0.06, r > 5 ? 1 : 0, i * 0.8); }
    var R = []; for (i = 0; i <= 28; i++) { a = i / 28 * TAU; R.push([x + Math.cos(a) * r, y + Math.sin(a) * r, zb]); } line(R); strand(R, sp * 1.2, c, r > 5 ? 0.1 : 0.06, 0); bulb(x, y, zt + 0.1, [1, 0.86, 0.5], r > 5 ? 0.7 : 0.22, 3);
  }
  // 石だたみに映す模様(石段の1段ずつに ぴったり重ねる)
  function dquad(A, B, Cc, E, ua, ub, uc, ue, c) { var d = cel(A[0], A[1]).d; [[A, ua], [B, ub], [Cc, uc], [A, ua], [Cc, uc], [E, ue]].forEach(function (p) { d.p.push(p[0][0], p[0][2], -p[0][1]); d.u.push(p[1][0], p[1][1]); d.c.push(Math.pow(c[0], 1.5), Math.pow(c[1], 1.5), Math.pow(c[2], 1.5)); }); }
  function moyouMichi(L, s, r, cell, c, o0) {
    var m = WE.moyouUv(WE.MOYOU[cell]), p = laneS(L, s), i = p.i, base = L.acc[i - 1], rows = [], s0 = p.s - r, s1 = p.s + r, seg = L.acc[i] - base, k; o0 = o0 || 0;
    if (L.main) (SEG[i] || []).forEach(function (t) { var a = Math.max(s0, t[1]), b = Math.min(s1, t[2]); if (b - a > 0.02) rows.push([a, b, t[3], t[3]]); });
    else { var n = Math.max(1, Math.ceil(seg / 1.2)); for (k = 0; k < n; k++) { var a = Math.max(s0, seg * k / n), b = Math.min(s1, seg * (k + 1) / n), z0 = D.profAt(L, base + seg * k / n) + 0.05, z1 = D.profAt(L, base + seg * (k + 1) / n) + 0.05; if (b - a > 0.01) rows.push([a, b, lerp(z0, z1, (a - seg * k / n) * n / seg), lerp(z0, z1, (b - seg * k / n) * n / seg)]); } }
    var P0 = L.pts[i - 1]; function at(q2, o, z) { return [P0[0] + p.ux * q2 + p.nx * o, P0[1] + p.uy * q2 + p.ny * o, z + 0.014]; }
    var w = Math.min(r, L.w / 2 + (L.main ? 0.5 : 0.02)); rows.forEach(function (R) { var v0 = m[1] + m[3] * (R[0] - s0) / (2 * r), v1 = m[1] + m[3] * (R[1] - s0) / (2 * r), ua = m[0] + m[2] * (0.5 - w / r / 2), ub = m[0] + m[2] * (0.5 + w / r / 2); dquad(at(R[0], o0 + w, R[2]), at(R[0], o0 - w, R[2]), at(R[1], o0 - w, R[3]), at(R[1], o0 + w, R[3]), [ua, v0], [ub, v0], [ub, v1], [ua, v1], c); });
  }
  function moyouMaru(x, y, r, cell, c, yaw) { var m = WE.moyouUv(WE.MOYOU[cell]), z = groundZ(x, y) + 0.02, ca = Math.cos(yaw || 0), sa = Math.sin(yaw || 0); function P(a, b) { return [x + (a * ca - b * sa) * r, y + (a * sa + b * ca) * r, z]; } dquad(P(-1, -1), P(1, -1), P(1, 1), P(-1, 1), [m[0], m[1]], [m[0] + m[2], m[1]], [m[0] + m[2], m[1] + m[3]], [m[0], m[1] + m[3]], c); }
  // 名前の行灯(四角い あんどん)
  function nameAndon(x, y, yaw, idx, h) {
    var z = groundZ(x, y), w = h * 0.25, u0 = idx / 5, u1 = (idx + 1) / 5, b = cel(x, y).k, z0 = z + h * 0.12, z1 = z + h * 0.94;
    for (var i = 0; i < 4; i++) { var a = yaw + i * TAU / 4, fx = Math.sin(a), fy = Math.cos(a), rx = -fy, ry = fx; var A = [x + fx * w / 2 - rx * w / 2, y + fy * w / 2 - ry * w / 2], B = [x + fx * w / 2 + rx * w / 2, y + fy * w / 2 + ry * w / 2];
      // 外から見て 左が A になる向き
      [[A, z0, u0, 0], [B, z0, u1, 0], [B, z1, u1, 1], [A, z0, u0, 0], [B, z1, u1, 1], [A, z1, u0, 1]].forEach(function (p) { b.p.push(p[0][0], p[1], -p[0][1]); b.u.push(p[2], p[3]); b.n.push(fx, 0, -fy); });
      var cx = x + (fx + rx) * w * 0.52, cy = y + (fy + ry) * w * 0.52; put('hako', uvI('kuro'), cx, cy, z, 0.05 * h, h, 0.05 * h, { yaw: yaw }); }
    put('hako', uvI('kuro'), x, y, z + h, w * 1.35, 0.05 * h, w * 1.35, { yaw: yaw }); put('hako', uvI('kuro'), x, y, z + h * 0.09, w * 1.12, 0.03 * h, w * 1.12, { yaw: yaw }); light(x, y, ATA, 0.9, 1.7); bulb(x, y, z + h * 0.55, ATA, 0.5 * w, 6); block(x, y, w * 0.72, z);
  }

  // ================= 飾りつけ =================
  // 1) 入口の竹の門: 切り竹を寄せた柱・提灯・大きな傘・名前の行灯
  function mon() {
    var L = D.LANES[0], p = laneS(L, 0), f = -2.4;
    [-1, 1].forEach(function (sd) {
      for (var i = 0; i < 9; i++) { var a = i * 2.4, d = 0.13 * Math.sqrt(i), e = off(p, sd * 4.7 + Math.cos(a) * d, f + Math.sin(a) * d), z = groundZ(e[0], e[1]), h = 4.5 - i * 0.36 + rr() * 0.2, yw = rr() * TAU; put('take', WE.uv(i % 2 ? C.takeA : C.takeB), e[0], e[1], z - 0.2, 0.21, h, 0.21, { yaw: yw, g: 1.5 }); put('takeH', uvI('hiA'), e[0], e[1], z - 0.2, 0.21, h, 0.21, { yaw: yw, g: 0.8 }); }
      var c = off(p, sd * 4.7, f), zc = groundZ(c[0], c[1]); [0.5, 1.15].forEach(function (h) { put('bou', uvI('wara'), c[0], c[1], zc + h, 0.98, 0.13, 0.98); put('bou', uvI('shu'), c[0], c[1], zc + h + 0.13, 0.96, 0.04, 0.96, { g: 0.8 }); });
      block(c[0], c[1], 0.62, zc); light(c[0], c[1], ATA, 1.2, 2.6);
      [[5.9, -2.7, 1.25, 0], [6.2, -4.5, 0.9, 3], [7.4, -3.4, 1.0, 1], [8.3, -4.5, 0.62, 2], [6.4, -1.5, 0.72, 2]].forEach(function (k) { var e = off(p, sd * k[0], k[1]); kasaOki(e[0], e[1], groundZ(e[0], e[1]), k[2], sd > 0 ? k[3] : (k[3] + 1) % 4, p.yaw + Math.PI + sd * 0.35); block(e[0], e[1], k[2] * 0.72, groundZ(e[0], e[1])); });
      var m = off(p, sd * 4.75, -4.6); mari(m[0], m[1], groundZ(m[0], m[1]), 0.42); m = off(p, sd * 5.0, -5.0); mari(m[0], m[1], groundZ(m[0], m[1]), 0.3);
    });
    var A = off(p, 4.7, f), B = off(p, -4.7, f), za = groundZ(A[0], A[1]), zb = groundZ(B[0], B[1]);
    [[4.25, 0.55, 9, 0.62], [3.75, 0.62, 0, 0]].forEach(function (k, j) { var P = rope([A[0], A[1], za + k[0]], [B[0], B[1], zb + k[0]], k[1], 24); line(P); strand(P, 0.2, KIN, 0.08, 1); for (var i = 1; i < k[2] + 1; i++) { var t = i / (k[2] + 1), e = P[Math.round(t * 24)]; chou(e[0], e[1], e[2] - 0.06, i === 5 ? 0.95 : k[3], i === 5 ? C.sakuraC : (i % 2 ? C.aka : C.sakuraC)); } if (j) for (i = 1; i < 12; i++) { e = P[i * 2]; fusa(e[0], e[1], e[2], 0.3, i % 2 ? 'shu' : 'kin'); } });
    var n = off(p, 3.75, f - 0.5); nameAndon(n[0], n[1], p.yaw + Math.PI, 0, 1.9); n = off(p, -3.75, f - 0.5); nameAndon(n[0], n[1], p.yaw + Math.PI, 0, 1.9);
    for (var j = 0; j < 7; j++) [-1, 1].forEach(function (sd) { var e = off(p, sd * (4.9 + j * 0.3), -6.4 - j * 2.7), z = groundZ(e[0], e[1]); if (!free(e[0], e[1], z, 0.3)) return; takeAkari(e[0], e[1], z, 3, 1.15 - j * 0.05); block(e[0], e[1], 0.24, z); });
    if (use('光のしだれ桜')) [-1, 1].forEach(function (sd) { var e = off(p, sd * 11.2, -8.5); for (var g = 0; g < 6 && !free(e[0], e[1], groundZ(e[0], e[1]), 0.6); g++) e = off(p, sd * (11.2 + g * 0.7), -8.5 - g * 0.9); shidare(e[0], e[1], 8.4, 5.2, sd > 0 ? PINKS : [[1, 0.72, 0.8], [1, 0.88, 0.9], [1, 0.95, 0.92], [1, 0.6, 0.7]], sd > 0 ? HSA : HSI, 1.6); });
    PLACE.push({ k: '入口', x: p.x, y: p.y, r: 9 });
  }
  // 2) 坂の提灯: 軒から軒へ 渡す
  function sakaChouchin() {
    var L = D.LANES[0], n = 0;
    for (var s = 5; s < L.len - 16; s += KARUI ? 6.6 : 5.0) {
      var p = laneS(L, s), a = house(p, 1), b = house(p, -1); if (!a || !b) continue;
      var A = noki(a), B = noki(b), P = rope(A, B, 0.45, 20), w = Math.hypot(A[0] - B[0], A[1] - B[1]), m = Math.max(4, Math.round(w / 1.35)); line(P); strand(P, 0.3, KIN, 0.062, 0);
      for (var i = 0; i < m; i++) { var t = (i + 0.5) / m, e = P[Math.round(t * 20)]; chou(e[0], e[1], e[2] - 0.05, i === (m >> 1) ? 0.62 : 0.5, (i + n) % 2 ? C.sakuraC : (n % 3 === 2 ? C.ai : C.aka)); }
      light(p.x, p.y, [1, 0.5, 0.24], 0.42, 2.6); n++;
    }
  }
  // 3) 足もとの竹あかり・手まり・小さな傘(花灯路の行灯の あいだ)
  function ashimoto() {
    D.LANES.forEach(function (L, li) {
      var sp = L.main ? 4.5 : 5.5, o = L.main ? 2.86 : 2.08, n = 0;
      for (var s = sp / 2; s < L.len - 1; s += sp) [-1, 1].forEach(function (sd) {
        n++; if (li === 1 && sd > 0) return; if (KARUI && !L.main && n % 3 === 0) return;
        // 戸口や 店先の台を よけて、少し前後に ずらしながら 空いている所をさがす
        var p, e, z, ok = false; [0, 0.7, -0.7, 1.3, -1.3].some(function (d) { [0, -0.22].some(function (d2) {
          if (s + d < 1 || s + d > L.len - 1) return false; p = laneS(L, s + d); e = off(p, sd * (o + d2)); if (L.pts.some(function (q2, i) { return i > 0 && i < L.pts.length - 1 && Math.hypot(q2[0] - e[0], q2[1] - e[1]) < 4.6; })) return false;
          z = groundZ(e[0], e[1]); ok = !nearDoor(e[0], e[1], 1.25) && free(e[0], e[1], z, 0.24) && !OBS.some(function (b) { return Math.hypot(b.x - e[0], b.y - e[1]) < b.r + 0.4; }); return ok; }); return ok; });
        if (!ok) { ST.ng = (ST.ng || 0) + 1; return; } ST.ashi = (ST.ashi || 0) + 1;
        var k = n % 8, yw = p.yaw + (sd > 0 ? Math.PI / 2 : -Math.PI / 2);
        if (L.main && k === 3) { kasaOki(e[0], e[1], z, 0.52, Math.floor(rr() * 4), yw + (rr() - 0.5)); block(e[0], e[1], 0.42, z); }
        else if (k === 6) { mari(e[0], e[1], z, 0.36); mari(e[0] + p.ux * 0.34, e[1] + p.uy * 0.34, groundZ(e[0] + p.ux * 0.34, e[1] + p.uy * 0.34), 0.25); block(e[0], e[1], 0.24, z); }
        else { takeAkari(e[0], e[1], z, 3, L.main ? 0.86 : 0.74); block(e[0], e[1], 0.2, z); }
      });
    });
    // 曲がり角の踊り場: 足もとの角に 傘と手まり
    var L0 = D.LANES[0]; [1, 2, 3, 4].forEach(function (i) {
      for (var k = 0; k < 24; k++) { var a = k / 24 * TAU, x = L0.pts[i][0] + Math.cos(a) * 3.75, y = L0.pts[i][1] + Math.sin(a) * 3.75; if (k % 2) continue; var onL = D.LANES.some(function (L, li) { return li && Math.hypot(L.pts[0][0] - L0.pts[i][0], L.pts[0][1] - L0.pts[i][1]) < 200 && distLane(L, x, y) < 2.9; }) || L0.pts.some(function (_, j) { return j > 0 && distSeg(x, y, L0.pts[j - 1], L0.pts[j]) < 2.6; }); if (onL || nearDoor(x, y, 1.8)) continue; var z = groundZ(x, y); if (!free(x, y, z, 0.45)) continue;
        if (k % 4) { takeAkari(x, y, z, 3, 1.0); block(x, y, 0.22, z); } else { kasaOki(x, y, z, 0.62, (k / 4 + i) % 4, Math.atan2(L0.pts[i][0] - x, L0.pts[i][1] - y)); block(x, y, 0.45, z); } }
    });
  }
  function distSeg(x, y, a, b) { var vx = b[0] - a[0], vy = b[1] - a[1], t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy), 0, 1); return Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t); }
  function distLane(L, x, y) { var m = 1e9; for (var i = 1; i < L.pts.length; i++) m = Math.min(m, distSeg(x, y, L.pts[i - 1], L.pts[i])); return m; }
  // その家が面している道(飾りの色を 道ごとに変える)
  var IROM = [{ a: [KIN, ATA], f: ['shu', 'kin'], m: [C.temA, C.temB, C.temC] }, { a: [[1, 0.62, 0.7], [1, 0.8, 0.8]], f: ['shiro', 'shu'], m: [C.temA] }, { a: [[0.72, 0.5, 1], [1, 0.78, 0.5]], f: ['murasaki', 'kin'], m: [C.temB] }, { a: [[1, 0.5, 0.3], [0.5, 0.8, 1]], f: ['shu', 'shiro'], m: [C.temC] }, { a: [KIN, [1, 0.5, 0.36]], f: ['kin', 'murasaki'], m: [C.temA, C.temB, C.temC] }];
  function laneOf(F) { var e = F.xy(0, -3), b = 0, bd = 1e9; D.LANES.forEach(function (L, i) { var d = distLane(L, e[0], e[1]); if (d < bd) { bd = d; b = i; } }); return b; }
  // 4) 軒の飾りひも: 1軒ずつ、ひさしの先に 光のひもを ゆるく渡し、結び目に 手まりと房。2階の軒先にも 細い灯り
  function nokiKazari() {
    HS.forEach(function (F, fi) {
      var t = IROM[laneOf(F)], hw = F.w / 2, n = 0, i;
      function W(u, v, z) { var e = F.xy(u, v); return [e[0], e[1], F.fl + z]; }
      function him(u0, u1, v, z, m, sag) {
        for (i = 0; i < m; i++) { var a = W(lerp(u0, u1, i / m), v, z), b = W(lerp(u0, u1, (i + 1) / m), v, z), P = rope(a, b, sag, 6); line(P); strand(P, 0.17, function (k) { return t.a[k % 2]; }, 0.052, 0); }
        for (i = 0; i <= m; i++) { var e = W(lerp(u0, u1, i / m), v, z); if ((i + fi) % 2) { var d = 0.15; put('mariS', WE.uv(t.m[(i + fi) % t.m.length]), e[0], e[1], e[2] - 0.13, d, d, d, { yaw: i, sw: 0, g: 1.1 }); fusa(e[0], e[1], e[2] - 0.2, 0.17, t.f[0]); } else fusa(e[0], e[1], e[2], 0.24, t.f[(i >> 1) % 2]); }
      }
      if (F.tei) { var gu = D.Z.teiGate(F); [[-hw + 0.1, gu - 1.3], [gu + 1.3, hw - 0.1]].forEach(function (s) { if (s[1] - s[0] > 0.9) him(s[0], s[1], -0.44, 1.9, Math.max(1, Math.round((s[1] - s[0]) / 1.5)), 0.17); }); var g0 = W(gu, -1.0, 2.36); chou(g0[0], g0[1], g0[2], 0.42, C.sakuraC); light(g0[0], g0[1], ATA, 0.5, 1.6); }
      else { var p = D.wari(F); him(-hw + 0.06, hw - 0.06, -1.13, p.zH - 0.43, p.nb, 0.17); }
      var G = F.tei ? F.f2 : F, g = D.wari(G), z = g.zW - g.pitch * g.ovF - 0.13, A = G.xy(-hw + 0.05, -g.ovF - 0.07), B = G.xy(hw - 0.05, -g.ovF - 0.07); strand([[A[0], A[1], G.fl + z], [B[0], B[1], G.fl + z]], 0.42, function (k) { return k % 3 ? ATA : t.a[0]; }, 0.055, 0);
      A = G.xy(-hw, g.vr); B = G.xy(hw, g.vr); if (fi % 2 === 0) strand([[A[0], A[1], G.fl + g.zR + 0.42], [B[0], B[1], G.fl + g.zR + 0.42]], 0.8, t.a[0], 0.07, 1);      // 棟(上から見たときの 町の形)
      var m0 = F.xy(0, -0.9); light(m0[0], m0[1], t.a[0], 0.14, F.w * 0.42);
    });
  }
  // 道の上の空を 渡すひもを くり返す(両がわに家がある所だけ)
  function watasu(L, s0, s1, sp, f) { for (var s = s0, n = 0; s < s1; s += sp) { var p = laneS(L, s), a = house(p, 1), b = house(p, -1); if (a && b) f(p, a, b, n++, s); } }
  // 5) 桜の小道: 花のつなぎ飾り・散る花びら・流れに浮かぶ灯籠と蓮・柳のしずく
  function sakuraMichi() {
    var L = D.LANES[1], Q = D.nagare, i;
    watasu(L, 4, L.len - 18, KARUI ? 6.4 : 4.6, function (p, a, b, n) {
      var P = rope(noki(a), noki(b), 0.5, 22); line(P); strand(P, 0.2, function (k) { return PINKS[k % 4]; }, 0.062, 0);
      for (i = 1; i < 22; i++) { var s = 0.36 + rr() * 0.22, e = P[i]; put('hana', WE.uv(C.hana), e[0], e[1], e[2] - 0.06, s, s, s, { yaw: rr() * 3, g: 0.6 }); if (i % 3 === n % 3) { var h = 0.5 + rr() * 0.7; line([e, [e[0], e[1], e[2] - h]]); drip(e[0], e[1], e[2] - 0.1, h, pick(PINKS), 0.07); put('hana', WE.uv(C.hana), e[0], e[1], e[2] - h, 0.26, 0.26, 0.26, { yaw: rr() * 3, sw: 0.1, g: 0.6 }); } }
      if (n % 2) { e = P[11]; chou(e[0], e[1], e[2] - 0.1, 0.6, C.sakuraC); }
      for (i = 0; i < (KARUI ? 3 : 7); i++) { e = off(p, (rr() - 0.5) * 4.4, (rr() - 0.5) * 4); bulb(e[0], e[1], groundZ(p.x, p.y) + 4.2, pick(PINKS), 0.05, 7, 4.1); }
      light(p.x, p.y, [1, 0.42, 0.56], 0.5, 2.6);
    });
    // 流れ: 戸口の石橋の あいだに 浮かべる
    var ds = DOOR.map(function (d) { var a = L.pts[0], p = laneS(L, 1); return [(d[0] - a[0]) * p.ux + (d[1] - a[1]) * p.uy, (d[0] - a[0]) * p.nx + (d[1] - a[1]) * p.ny, d[2]]; }).filter(function (d) { return d[1] > 1 && d[1] < 3.6; });
    for (var s = Q.s0 + 0.8, n = 0; s < L.len - Q.s1 - 0.5; s += (KARUI ? 1.7 : 1.05) + rr() * 0.5) {
      if (ds.some(function (d) { return Math.abs(d[0] - s) < d[2] / 2 + 0.62; })) continue;
      var p = laneS(L, s), o = (Q.o0 + Q.o1) / 2 + (rr() - 0.5) * 0.16, e = off(p, o), z = D.profAt(L, s) + 0.115, yw = rr() * TAU; n++;
      if (n % 3) { put('hasu', WE.uv(C.hasu), e[0], e[1], z, 0.36, 0.36, 0.36, { yaw: yw, sw: 0.12, c: n % 2 ? [1, 1, 1] : [0.9, 0.86, 1.15], g: 1.0 }); bulb(e[0], e[1], z + 0.08, [1, 0.7, 0.36], 0.11, 6); }
      else { put('hako', uvI('ki'), e[0], e[1], z - 0.01, 0.34, 0.035, 0.34, { yaw: yw, sw: 0.06 }); put('hako', WE.uv(C.tourou), e[0], e[1], z + 0.02, 0.23, 0.29, 0.23, { yaw: yw, sw: 0.06, g: 1.15 }); bulb(e[0], e[1], z + 0.17, ATA, 0.15, 6); }
      var m = WE.moyouUv(6), c = n % 3 ? [0.5, 0.17, 0.2] : [0.55, 0.28, 0.1], r = 0.33, zz = z - 0.012, A = off(p, Q.o0 + 0.17, -r * 1.5), B = off(p, Q.o1 - 0.15, -r * 1.5), Cc = off(p, Q.o1 - 0.15, r * 1.5), E = off(p, Q.o0 + 0.17, r * 1.5); dquad([A[0], A[1], zz], [B[0], B[1], zz], [Cc[0], Cc[1], zz], [E[0], E[1], zz], [m[0], m[1]], [m[0] + m[2], m[1]], [m[0] + m[2], m[1] + m[3]], [m[0], m[1] + m[3]], c);
      if (n % 2) light(e[0], e[1], [1, 0.5, 0.36], 0.35, 0.9);
    }
    (D.Z.yanagiP || []).forEach(function (P) { for (var k = 0; k < (KARUI ? 14 : 26); k++) { var a = k * 2.4, d = 0.35 + Math.sqrt(k / 26) * 1.15; drip(P[0] + Math.cos(a) * d, P[1] + Math.sin(a) * d, P[2] + 0.95 - d * 0.35, 1.5 + rr() * 1.2, k % 3 ? [0.72, 1, 0.6] : [1, 0.95, 0.7], 0.06); } light(P[0], P[1], WAKA, 0.45, 1.8); });
    owari(L, 0, PINKS, HSA, '桜', 1);
  }
  // 小道の おわりの しだれ桜と 名前の行灯
  function owari(L, end, pal, cc, key, idx) {
    var p = laneS(L, end ? L.len : 0), f = end ? 1 : -1, e = off(p, 0, f * 7.5); if (use('光のしだれ桜')) shidare(e[0], e[1], 7.4, 4.6, pal, cc, 1.5);
    var m = laneS(L, end ? 9 : L.len - 9), n = off(m, end ? -1.95 : 1.95); for (var k = 0; k < 14; k++) { n = off(m, end ? -1.95 : 1.95, k * 0.55 * f); if (!nearDoor(n[0], n[1], 1.7) && free(n[0], n[1], groundZ(n[0], n[1]), 0.4)) break; }
    nameAndon(n[0], n[1], m.yaw + (end ? Math.PI : 0), idx, 1.55); var g = laneS(L, end ? 6 : L.len - 6); PLACE.push({ k: key, x: g.x, y: g.y, r: 5 });
  }
  // 6) 藤の小道: 竹の棚から 藤の花房
  function fujiMichi() {
    var L = D.LANES[2], ho = null, Pv = null, A2 = [0.10, 0.075, 0.035];
    watasu(L, 13, L.len - 6, 1.15, function (p, a, b, n, s) {
      var A = off(p, 2.55), B = off(p, -2.55), z = groundZ(p.x, p.y) + 3.62, gap = Math.floor((s - 13) / 31) % 2 && false; if (gap) return;
      if (n % 2 === 0) { tube([[A[0], A[1], z], [B[0], B[1], z]], [0.035, 0.035], A2, 5); if (n % 6 === 0) { var a1 = noki(a), b1 = noki(b); line([[A[0], A[1], z], a1]); line([[B[0], B[1], z], b1]); } }
      if (Pv && Math.hypot(Pv.x - p.x, Pv.y - p.y) < 1.6) [-2.2, -0.75, 0.75, 2.2].forEach(function (o) { var u = off(Pv, o), v = off(p, o); line([[u[0], u[1], Pv.z + 0.05], [v[0], v[1], z + 0.05]]); }); Pv = { x: p.x, y: p.y, nx: p.nx, ny: p.ny, ux: p.ux, uy: p.uy, z: z };
      var m = KARUI ? 5 : 8; for (var i = 0; i < m; i++) { var o = lerp(-2.4, 2.4, (i + 0.5) / m) + (rr() - 0.5) * 0.4, e = off(p, o, (rr() - 0.5) * 1.0), edge = Math.abs(o) / 2.4, len = 0.55 + rr() * 0.45 + edge * 0.35, w = 0.34 + rr() * 0.1; put('fuji', WE.uv(C.fuji), e[0], e[1], z, w, len, w, { yaw: rr() * 3, sw: 0.07, c: rr() < 0.18 ? [1.25, 1.1, 1.15] : [0.95 + rr() * 0.15, 0.9, 1], g: 0.62 + rr() * 0.25 }); if (i % 2 === n % 2) drip(e[0] + 0.05, e[1], z, len * 1.12, rr() < 0.25 ? [1, 0.82, 0.96] : [0.62 + rr() * 0.2, 0.40, 1], 0.055); }
      if (n % 9 === 4) { chou(p.x, p.y, z - 0.02, 0.5, C.ai); }
      if (n % 2) light(p.x, p.y, [0.6, 0.32, 1.0], 0.5, 2.3);
    });
    owari(L, 1, [[0.66, 0.42, 1], [0.8, 0.62, 1], [1, 0.8, 1], [0.55, 0.32, 1]], HMU, '藤', 2);
  }
  // 7) 金魚の小道: 金魚提灯の むれ・水の玉・波の模様
  function kingyoMichi() {
    var L = D.LANES[3];
    watasu(L, 4, L.len - 18, KARUI ? 4.2 : 3.1, function (p, a, b, n) {
      var P = rope(noki(a), noki(b), 0.4, 20); line(P); strand(P, 0.34, function (k) { return k % 3 ? [0.4, 0.78, 1] : [0.85, 0.96, 1]; }, 0.055, 1);
      var m = 3 + n % 3; for (var i = 0; i < m; i++) { var e = P[Math.round((i + 0.6) / (m + 0.2) * 20)], h = 0.25 + ((i * 7 + n * 5) % 5) * 0.17, s = 0.52 + ((i * 3 + n) % 4) * 0.08, c = [[1, 1, 1], [1.05, 0.92, 0.7], [1, 1, 1], [0.95, 0.75, 0.8]][(i + n) % 4]; line([e, [e[0], e[1], e[2] - h]]); put('kingyo', WE.uv(C.kingyo), e[0], e[1], e[2] - h - 0.31 * s, s, s, s, { yaw: p.yaw + ((n % 2) ? Math.PI / 2 : -Math.PI / 2) + (rr() - 0.5) * 1.1, rz: (rr() - 0.5) * 0.35, sw: 0.09, c: c, g: 1.05 }); if (i % 2 === 0) fusa(e[0], e[1], e[2] - h - 0.6 * s, 0.22, 'shu'); }
      for (i = 0; i < (KARUI ? 3 : 7); i++) { e = off(p, (rr() - 0.5) * 5, (rr() - 0.5) * 3); bulb(e[0], e[1], groundZ(p.x, p.y) + 1.4 + rr() * 3.2, [0.45, 0.8, 1], 0.09 + rr() * 0.07, 8, 0.35); }
      light(p.x, p.y, n % 3 ? [0.26, 0.56, 1.0] : [1, 0.42, 0.26], 0.42, 2.4);
    });
    owari(L, 0, [[0.5, 0.8, 1], [0.85, 0.95, 1], [1, 1, 1], [0.4, 0.66, 1]], HAO, '金魚', 3);
  }
  // 8) 傘の小道: 頭の上に ひらいた和傘・手まりのつり飾り
  function kasaMichi() {
    var L = D.LANES[4], tints = [[1, 1, 1], [1, 1, 1], [1.05, 0.95, 0.55], [0.8, 1.05, 0.7], [1, 1, 1]];
    watasu(L, 5, L.len - 6, KARUI ? 3.4 : 2.5, function (p, a, b, n) {
      var P = rope(noki(a), noki(b), 0.3, 20); line(P); if (n % 2) strand(P, 0.3, KIN, 0.055, 0);
      (n % 2 ? [0.32, 0.68] : [0.18, 0.5, 0.82]).forEach(function (t, i) { var e = P[Math.round(t * 20)], k = (n * 2 + i * 3 + (n >> 2)) % 4, r = 0.68 + ((n + i) % 3) * 0.08; put('kasa', WE.uv(100 + k), e[0], e[1], e[2] - 0.05 - ((n + i) % 2) * 0.22, r, r, r, { yaw: rr() * TAU, rx: (rr() - 0.5) * 0.5, rz: (rr() - 0.5) * 0.5, sw: 0.03, c: tints[(n + i) % 5], g: 1.15 }); if (i === 0) light(e[0], e[1], KCOL[k], 0.5, 1.7); });
      if (n % 2) [0.12, 0.5, 0.88].forEach(function (t, i) { var e = P[Math.round(t * 20)], d = 0.24, z = e[2]; [0.42, 0.78, 1.14].forEach(function (h, j) { put('mariS', WE.uv([C.temA, C.temB, C.temC][(i + j + n) % 3]), e[0], e[1], z - h, d, d, d, { yaw: j, g: 1.1 }); }); line([e, [e[0], e[1], z - 1.3]]); fusa(e[0], e[1], z - 1.26, 0.28, i % 2 ? 'murasaki' : 'shu'); });
    });
    owari(L, 1, [[1, 0.74, 0.34], [1, 0.86, 0.6], [1, 0.5, 0.36], [1, 0.95, 0.8]], HKI, '傘', 4);
  }
  // 9) 五重塔: 屋根のふち・すみ棟・風鐸の提灯・相輪・舞う折り鶴。塔そのものは 照明で 浮かび上がる
  function tou() {
    var px = PXPY[0], py = PXPY[1], zb = K.stat.pagoda[2], zc = 1.1, S4 = [[0, -1, 1, 0], [1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1]];
    for (var t = 0; t < 5; t++) {
      var hw = 3.25 - t * 0.24, hb = t === 0 ? 3.6 : 3.1, z1 = zc + hb, E = hw + 2.55 - t * 0.12, zin = z1 + 1.7, zout = z1 + 0.95, last = t === 4, hi = last ? 0.55 : hw + 0.2, zr = last ? z1 + 3.1 : zin;
      S4.forEach(function (s, sd) {
        var P = []; for (var i = 0; i <= 24; i++) { var x = -1 + i / 12; P.push([px + s[0] * (E + 0.06) + s[2] * x * E, py + s[1] * (E + 0.06) + s[3] * x * E, zb + zout + 0.75 * Math.pow(Math.abs(x), 5) - 0.02]); } strand(P, 0.22, KIN, 0.13, 1, t * 7 + sd * 11);
        var cx = px + (s[0] + s[2]) * E, cy = py + (s[1] + s[3]) * E, zt = zb + zout + 0.75; strand([[px + (s[0] + s[2]) * hi, py + (s[1] + s[3]) * hi, zb + zr + 0.3], [cx, cy, zt + 0.34]], 0.28, [1, 0.86, 0.6], 0.12, 0);
        chou(cx - (s[0] + s[2]) * 0.1, cy - (s[1] + s[3]) * 0.1, zt - 0.8, 0.5, C.aka, 0.04); fusa(cx - (s[0] + s[2]) * 0.1, cy - (s[1] + s[3]) * 0.1, zt - 1.3, 0.3, 'kin');
        [-0.5, 0, 0.5].forEach(function (x) { chou(px + s[0] * (E - 0.75) + s[2] * x * E, py + s[1] * (E - 0.75) + s[3] * x * E, zb + zout - 0.42, 0.42, C.sakuraC, 0.03); });
      });
      zc = last ? zr : zin + 0.42;
    }
    var zs = zb + zc + 0.1, R = []; for (var k = 0; k <= 120; k++) { var a = k / 120 * TAU * 9; R.push([px + Math.cos(a) * 0.6, py + Math.sin(a) * 0.6, zs + 1.6 + k / 120 * 4.6]); } strand(R, 0.17, [1, 0.82, 0.42], 0.075, 1); bulb(px, py, zs + 8.1, [1, 0.9, 0.62], 0.9, 4);
    FZ.WA.tou.value.set(px, -py, 9.6, 1.15); FZ.WA.touC.value.set(1.0, 0.60, 0.32);
    // 折り鶴の舞(塔のまわりを ゆっくり回る)
    var n = KARUI ? 30 : 54, im = new THREE.InstancedMesh(GEO.tsuru.clone(), MW, n), uv = new Float32Array(n * 4), sw = new Float32Array(n * 3), cc = new THREE.Color(), u = WE.uv(C.tsuru), F = [];
    for (k = 0; k < n; k++) { uv.set(u, k * 4); sw.set([0, rr(), 0.8], k * 3); var c = [[1, 0.95, 0.9], [1, 0.22, 0.24], [1, 0.62, 0.16], [0.24, 0.5, 1.1], [0.62, 0.3, 1.1], [0.4, 0.95, 0.5]][k % 6]; im.setColorAt(k, cc.setRGB(c[0], c[1], c[2])); F.push([7.5 + rr() * 5.5, 5.5 + k / n * 22, rr() * TAU, 0.05 + rr() * 0.04, 1.05 + rr() * 0.6, rr() * 9]); }
    im.geometry.setAttribute('iUv', new THREE.InstancedBufferAttribute(uv, 4)); im.geometry.setAttribute('iSw', new THREE.InstancedBufferAttribute(sw, 3)); im.frustumCulled = false; ROOT.add(im); FLOCK = { im: im, F: F, z: zb };
    // 初重の軒から さげる 千羽鶴(色が 上から下へ うつる)
    var SEN = [[1, 0.25, 0.3], [1, 0.5, 0.2], [1, 0.8, 0.25], [0.45, 0.9, 0.4], [0.3, 0.6, 1], [0.6, 0.35, 1]], E0 = 5.8 - 0.75;
    S4.forEach(function (s) { [-0.75, -0.25, 0.25, 0.75].forEach(function (x) { var X = px + s[0] * E0 + s[2] * x * 5.8, Y = py + s[1] * E0 + s[3] * x * 5.8, z0 = zb + 1.1 + 3.6 + 0.95 - 0.3; line([[X, Y, z0], [X, Y, z0 - 1.55]]); for (var j = 0; j < 6; j++) put('tsuru', WE.uv(C.tsuru), X, Y, z0 - 0.2 - j * 0.24, 0.24, 0.24, 0.24, { yaw: Math.atan2(s[0], s[1]) + (j % 2) * 0.5, c: SEN[j], g: 0.85, sw: 0.02 }); fusa(X, Y, z0 - 1.5, 0.28, 'shu'); }); });
    PLACE.push({ k: '塔', x: px + 5, y: py - 15, r: 8 });
  }
  // 10) 傘の広場(塔のまわり)
  function hiroba() {
    var px = PXPY[0], py = PXPY[1], i, k; function open(a) { return Math.cos(a + Math.PI / 2 - 0.25) > 0.9; }      // 南の入口は あける
    for (i = 0; i < 34; i++) { var a = i / 34 * TAU, x = px + Math.cos(a) * 12.4, y = py + Math.sin(a) * 12.4, z = groundZ(x, y); if (open(a) || !free(x, y, z, 0.3)) continue; takeAkari(x, y, z, 3, 0.8 + 0.35 * Math.sin(i * 1.3)); block(x, y, 0.22, z); }
    for (i = 0; i < 9; i++) { a = i / 9 * TAU + 0.2; if (open(a)) continue; var cx = px + Math.cos(a) * 16.6, cy = py + Math.sin(a) * 16.6, face = Math.atan2(px - cx, py - cy);
      [[0, 0, 1.25], [1.7, 0.25, 0.92], [-1.65, 0.3, 0.98], [0.85, 1.35, 0.7], [-0.9, 1.4, 0.62], [2.75, -0.5, 0.66]].forEach(function (d, j) { var fx = Math.sin(face), fy = Math.cos(face), x = cx + fx * d[1] + fy * d[0], y = cy + fy * d[1] - fx * d[0], z = groundZ(x, y); if (!free(x, y, z, d[2] * 0.6)) return; kasaOki(x, y, z, d[2], (i + j * 3) % 4, face + (rr() - 0.5) * 0.5, j === 3 ? [1.05, 0.95, 0.6] : undefined); block(x, y, d[2] * 0.7, z); });
      for (k = 0; k < 4; k++) { x = cx + Math.sin(face) * (2.1 + rr() * 0.5) + (rr() - 0.5) * 3.4; y = cy + Math.cos(face) * (2.1 + rr() * 0.5) + (rr() - 0.5) * 3.4; z = groundZ(x, y); if (!free(x, y, z, 0.3) || OBS.some(function (o) { return Math.hypot(o.x - x, o.y - y) < o.r + 0.3; })) continue; var d0 = 0.28 + rr() * 0.26; mari(x, y, z, d0); block(x, y, d0 * 0.55, z); } }
    // 坂の上の 大もみじ: 根もとに 竹あかり
    for (i = 0; i < 22; i++) { a = i / 22 * TAU; x = -96 + Math.cos(a) * 11.1; y = 646 + Math.sin(a) * 11.1; z = groundZ(x, y); if (Math.hypot(x - px, y - py) < 13 || distLane(D.LANES[0], x, y) < 4.2) continue; takeAkari(x, y, z, 3, 0.95 + 0.4 * (i % 2)); block(x, y, 0.22, z); }
    for (i = 0; i < (KARUI ? 160 : 380); i++) { a = rr() * TAU; var r = 2 + Math.sqrt(rr()) * 7.2, h = 4 + rr() * 11 * (1 - r / 13); bulb(-96 + Math.cos(a) * r, 646 + Math.sin(a) * r, H.hTerrain(-96, 646) + 1.3 + h, pick([[1, 0.3, 0.14], [1, 0.5, 0.16], [1, 0.72, 0.26]]), 0.1, 0); }
  }
  // 11) しだれ桜(坂の角・塔への道・広場)
  function sakuraKi() {
    [[-143.6, 534.2, 7.6, 4.6, 0], [-129.6, 632.5, 8.2, 4.8, 0], [-110.6, 629.0, 7.8, 4.6, 1], [-141.5, 645.5, 8.0, 5.0, 1], [-126, 676, 8.4, 5.2, 0], [-106.5, 668.5, 7.8, 4.8, 0], [-94.2, 498.3, 6.4, 3.6, 1], [-97.0, 572.6, 6.2, 3.4, 0], [-140.5, 599.2, 6.4, 3.4, 1]].forEach(function (t) {
      var x = t[0], y = t[1], best = null;      // 家・道・ほかの物から はなれた いちばん近い所をさがす(無ければ 植えない)
      for (var r = 0; r < 9 && !best; r += 0.6) for (var a = 0; a < 16; a++) { var x2 = x + Math.cos(a * TAU / 16) * r, y2 = y + Math.sin(a * TAU / 16) * r; if (inHouse(x2, y2, t[3] * 0.42) || D.LANES.some(function (L) { return distLane(L, x2, y2) < L.w / 2 + 1.1; }) || nearDoor(x2, y2, 2.2) || !free(x2, y2, groundZ(x2, y2), 0.45)) continue; best = [x2, y2]; break; }
      ST.ki = (ST.ki || []).concat([best ? [+best[0].toFixed(1), +best[1].toFixed(1), +Math.hypot(best[0] - x, best[1] - y).toFixed(1)] : 0]); if (!best) return; x = best[0]; y = best[1];
      shidare(x, y, t[2], t[3], t[4] ? [[1, 0.72, 0.8], [1, 0.88, 0.9], [1, 0.95, 0.92], [1, 0.6, 0.7]] : PINKS, t[4] ? HSI : HSA, 1.9);
    });
  }
  // 12) 満月と 竹(かぐや姫)
  function tsuki() {
    var x = PXPY[0] - 15.2, y = PXPY[1] + 6.8, z = groundZ(x, y), d = 3.9, i; put('tsuki', WE.uv(C.tsuki), x, y, z + d * 0.5 + 0.12, d, d, d, { yaw: Math.atan2(PXPY[0] + 9 - x, PXPY[1] - 13 - y) + Math.PI, g: 1.2 }); block(x, y, d * 0.42, z);
    light(x, y, [1, 0.86, 0.5], 1.3, 4.2); bulb(x, y, z + d * 0.5, [1, 0.86, 0.55], 1.5, 4);
    for (i = 0; i < 26; i++) { var a = 1.2 + i / 26 * 4.4, r = 2.6 + rr() * 1.5, e = [x + Math.cos(a + 0.6) * r, y + Math.sin(a + 0.6) * r], zz = groundZ(e[0], e[1]); if (!free(e[0], e[1], zz, 0.2)) continue; var h = 1.0 + rr() * 2.2, yw = rr() * TAU; put('take', WE.uv(i % 2 ? C.takeA : C.takeB), e[0], e[1], zz - 0.1, 0.17, h, 0.17, { yaw: yw, g: 1.5 }); put('takeH', uvI('hiA'), e[0], e[1], zz - 0.1, 0.17, h, 0.17, { yaw: yw, g: 0.8 }); light(e[0], e[1], ATA, 0.3, 1.2); if (i % 2) block(e[0], e[1], 0.16, zz); }
    for (i = 0; i < 40; i++) bulb(x + (rr() - 0.5) * 9, y + (rr() - 0.5) * 9, z + 0.6 + rr() * 3.4, [0.85, 1, 0.45], 0.07, 8, 0.8);      // ほたるのような光
  }
  // 13) 雪吊り: 料亭の松と、坂の上の大もみじ
  function yuki() {
    HS.forEach(function (F, i) { if (!F.tei) return; var dk = (F.id * 7 + (F.seed >> 4)) % 5, far = F.ds ? -1 : 1; if (!(dk < 3 || F.w < 5)) return; var e = F.xy(far * (F.w / 2 - 1.15), 0.75); yukitsuri(e[0], e[1], F.fl + 5.7, 1.45, F.fl + 2.35, 12, [1, 0.80, 0.44], 0.24); light(e[0], e[1], KIN, 0.4, 1.7); });
    var z = H.hTerrain(-96, 646); yukitsuri(-96, 646, z + 19.2, 10.6, z + 2.0, KARUI ? 20 : 30, [1, 0.80, 0.46], 0.34); tube([[-96, 646, z + 14.5], [-96, 646, z + 19.3]], [0.13, 0.08], [0.09, 0.06, 0.04], 6);
  }
  // 14) 石だたみの模様と 角の家の壁の影絵
  function moyou() {
    var L0 = D.LANES[0], cs = [['sakura', [1, 0.42, 0.55]], ['momiji', [1, 0.42, 0.16]], ['asa', [1, 0.72, 0.34]], ['nami', [0.4, 0.66, 1]]], i, s;
    [1, 2, 3, 4].forEach(function (i) { var c = cs[(i - 1) % 4]; moyouMaru(L0.pts[i][0], L0.pts[i][1], 2.75, c[0], c[1].map(function (v) { return v * 0.72; }), 0.4 * i); });
    for (i = 1; i < L0.pts.length; i++) { var a = L0.acc[i - 1] + 8.5, b = L0.acc[i] - 6, n = 0; for (s = a; s < b; s += 8.4) { var c = cs[(n + i) % 4]; moyouMichi(L0, s, 1.75, c[0], c[1].map(function (v) { return v * 0.55; }), n % 2 ? 0.7 : -0.7); n++; } }
    [[1, 'sakura', [0.5, 0.17, 0.25], 9.2], [2, 'asa', [0.36, 0.2, 0.62], 9.2], [3, 'mizu', [0.2, 0.42, 0.62], 4.6], [4, 'momiji', [0.62, 0.3, 0.1], 9.2]].forEach(function (q2) { var L = D.LANES[q2[0]]; for (var s = 11; s < L.len - 9; s += q2[3]) moyouMichi(L, s, q2[1] === 'mizu' ? 2.3 : 1.85, q2[1], q2[2]); });
    HS.forEach(function (F, fi) { if (!F.ex || F.tei) return; [-1, 1].forEach(function (sd) { if (!F.ex[sd]) return; var p = D.wari(F), u = sd * (F.w / 2 + 0.1), z0 = 2.95, z1 = p.zW + 0.35, h = z1 - z0, v0 = p.dm * 0.5 - h * 0.62, v1 = v0 + h * 1.5; if (v0 < 0.1) { v0 = 0.1; v1 = Math.min(p.dm - 0.1, v0 + h * 1.4); } var m = WE.moyouUv(fi % 2 ? 4 : 5), A = F.xy(u, sd > 0 ? v0 : v1), B = F.xy(u, sd > 0 ? v1 : v0), c = fi % 2 ? [0.62, 0.28, 0.36] : [0.6, 0.42, 0.18]; dquad([A[0], A[1], F.fl + z0], [B[0], B[1], F.fl + z0], [B[0], B[1], F.fl + z1], [A[0], A[1], F.fl + z1], [m[0], m[1]], [m[0] + m[2], m[1]], [m[0] + m[2], m[1] + m[3]], [m[0], m[1] + m[3]], c); }); });
  }

  // ================= 灯りの色の地図 =================
  function hikariChizu() {
    var x0 = -318, x1 = 82, y0 = 440, y1 = 690, st = KARUI ? 0.75 : 0.5, w = Math.round((x1 - x0) / st), h = Math.round((y1 - y0) / st), a = new Float32Array(w * h * 3), px = new Uint8Array(w * h * 4), gz = {}, zmin = 1e9, zmax = -1e9, i, x, y;
    LIGHT.forEach(function (l) { var R = l[4] * 2.3, ax = Math.max(1, Math.floor((l[0] - R - x0) / st)), bx = Math.min(w - 2, Math.ceil((l[0] + R - x0) / st)), ay = Math.max(1, Math.floor((l[1] - R - y0) / st)), by = Math.min(h - 2, Math.ceil((l[1] + R - y0) / st)), q2 = 1 / (l[4] * l[4]); for (y = ay; y <= by; y++) for (x = ax; x <= bx; x++) { var dx = x0 + (x + 0.5) * st - l[0], dy = y0 + (y + 0.5) * st - l[1], v = l[3] * Math.exp(-(dx * dx + dy * dy) * q2 * 1.1); if (v < 0.004) continue; i = (y * w + x) * 3; a[i] += l[2][0] * v; a[i + 1] += l[2][1] * v; a[i + 2] += l[2][2] * v; } });
    function g(ix, iy) { var k = ix + ',' + iy; if (gz[k] === undefined) { var X = x0 + ix * 2, Y = y0 + iy * 2, e = D.laneH(X, Y, 1.2); gz[k] = e === null ? H.hTerrain(X, Y) : e; } return gz[k]; }
    var hs = new Float32Array(w * h); for (y = 0; y < h; y++) for (x = 0; x < w; x++) { i = y * w + x; if (a[i * 3] + a[i * 3 + 1] + a[i * 3 + 2] < 0.004) { hs[i] = NaN; continue; } var fx = (x + 0.5) * st / 2, fy = (y + 0.5) * st / 2, ix = Math.floor(fx), iy = Math.floor(fy), tx = fx - ix, ty = fy - iy, z = lerp(lerp(g(ix, iy), g(ix + 1, iy), tx), lerp(g(ix, iy + 1), g(ix + 1, iy + 1), tx), ty); hs[i] = z; zmin = Math.min(zmin, z); zmax = Math.max(zmax, z); }
    var zr = Math.max(1, zmax - zmin); for (i = 0; i < w * h; i++) { for (var c = 0; c < 3; c++) px[i * 4 + c] = Math.round(255 * Math.sqrt(Math.min(1, a[i * 3 + c] * 0.62))); px[i * 4 + 3] = isNaN(hs[i]) ? 0 : Math.round(255 * (hs[i] - zmin) / zr); }
    var t = new THREE.DataTexture(px, w, h, THREE.RGBAFormat); t.magFilter = t.minFilter = THREE.LinearFilter; t.needsUpdate = true; t.userData.moyou = false; TEX.push(t);
    // three.js の z = -y なので、北南を さかさに読む
    FZ.WA.map.value = t; FZ.WA.box.value.set(x0, -y0, 1 / (x1 - x0), -1 / (y1 - y0)); FZ.WA.z.value.set(zmin, zr);
  }

  // ================= まとめて 形にする =================
  function finish() {
    Object.keys(CEL).forEach(function (k) {
      var c = CEL[k], near = new THREE.Group(), tri0 = 0; near.name = 'wa-' + k;
      Object.keys(c.in).forEach(function (gn) {
        var a = c.in[gn], n = a.m.length / 16, gg = GEO[gn], g = new THREE.BufferGeometry(); g.setAttribute('position', gg.attributes.position); g.setAttribute('normal', gg.attributes.normal); g.setAttribute('uv', gg.attributes.uv); if (gg.index) g.setIndex(gg.index);
        g.setAttribute('iUv', new THREE.InstancedBufferAttribute(new Float32Array(a.u), 4)); g.setAttribute('iSw', new THREE.InstancedBufferAttribute(new Float32Array(a.s), 3));
        var im = new THREE.InstancedMesh(g, MW, n); im.instanceMatrix.array.set(a.m); im.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(a.c), 3); im.computeBoundingSphere(); im.name = gn; near.add(im); tri0 += n * (gg.index ? gg.index.count : gg.attributes.position.count) / 3;
      });
      function bg(p, o) { var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); Object.keys(o).forEach(function (q2) { g.setAttribute(q2, new THREE.Float32BufferAttribute(o[q2][0], o[q2][1])); }); g.computeBoundingSphere(); return g; }
      if (c.l.length) near.add(new THREE.LineSegments(bg(c.l, {}), ML));
      if (c.s.p.length) { var sg = bg(c.s.p, { normal: [c.s.n, 3], color: [c.s.c, 3] }); sg.normalizeNormals(); near.add(new THREE.Mesh(sg, MS)); tri0 += c.s.p.length / 9; }
      if (c.k.p.length) near.add(new THREE.Mesh(bg(c.k.p, { uv: [c.k.u, 2], normal: [c.k.n, 3] }), MK));
      if (c.d.p.length) { var dm = new THREE.Mesh(bg(c.d.p, { uv: [c.d.u, 2], color: [c.d.c, 3] }), MD); dm.renderOrder = 3; near.add(dm); c.dm = dm; }
      ROOT.add(near); c.near = near; c.tri = tri0; ST.tri = (ST.tri || 0) + tri0;
      if (c.b.p.length) { var pg = bg(c.b.p, { aCol: [c.b.c, 3], aInf: [c.b.i, 4] }); pg.boundingSphere.radius += 6; c.pt = new THREE.Points(pg, MP); c.pt.renderOrder = 5; ROOT.add(c.pt); }
      var q2 = k.split(','); c.cx = (+q2[0] + 0.5) * CS; c.cy = (+q2[1] + 0.5) * CS; c.in = c.b = c.l = c.d = c.k = c.s = null;      // 材料は もう使わない(記憶のため)
    });
  }

  function buildAll() {
    var t0 = performance.now(); K = OBRA_chikei.kyoto(); if (!K || !K.dougu) return false; D = K.dougu; HS = K.houses; PXPY = K.stat.pagoda;
    KARUI = !!(window.__obra && __obra.karui && __obra.karui()); rr = mulberry(20261223); _q = new THREE.Quaternion(); _e = new THREE.Euler(); _m = new THREE.Matrix4();
    CEL = {}; LIGHT = []; OBS = []; OBH = {}; PLACE = []; ST = {}; TEX = []; GEO = {}; FLOCK = null; FZ.WA.tou.value.w = 0;
    SEG = {}; D.treads.forEach(function (t) { (SEG[t[0]] = SEG[t[0]] || []).push(t); });
    DOOR = HS.map(function (F) { var p = D.wari(F), e = F.xy(F.tei ? D.Z.teiGate(F) : (p.dOpen[0] + p.dOpen[1]) / 2, -0.9); return [e[0], e[1], F.tei ? 1.9 : Math.max(1, p.dOpen[1] - p.dOpen[0])]; });
    ROOT = new THREE.Group(); ROOT.name = 'wa-akari'; H.scene.add(ROOT); makeGeo(); makeMat();
    [['入口の竹の門', mon], ['坂の提灯', sakaChouchin], ['軒の飾りひも', nokiKazari], ['桜と水の小道', sakuraMichi], ['藤の小道', fujiMichi], ['金魚の小道', kingyoMichi], ['傘の小道', kasaMichi], ['五重塔', tou], ['傘の広場', hiroba], ['光のしだれ桜', sakuraKi], ['満月', tsuki], ['雪吊り', yuki], ['足もとの竹あかり', ashimoto], ['石だたみの模様', moyou]].forEach(function (q2) { if (!use(q2[0])) return; try { q2[1](); } catch (e) { console.error('和のイルミネーション', q2[0], e); } });
    LAND = H.scene.getObjectByName('shima-jimen'); if (LAND) { var lm = LAND.material; LAND.userData.waMoto = [lm.onBeforeCompile, lm.customProgramCacheKey]; FZ.hika(lm, 0, 0, 0.3); lm.needsUpdate = true; }
    hikariChizu(); finish(); LIGHT = []; ST.ms = Math.round(performance.now() - t0); built = true; FZ.WA.on.value = 0; onT = 0; tickT = 9; night(NIGHT);
    console.log('和のイルミネーション', JSON.stringify({ 置いた物: ST.n, 灯り: ST.b, 三角形: Math.round(ST.tri), ます: Object.keys(CEL).length, ms: ST.ms })); return true;
  }
  function removeAll() {      // 取り外す: 形・絵・照り返し・通れない所を 全部もどす
    if (!built) return; built = false; H.scene.remove(ROOT); ROOT.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose(); }); Object.keys(GEO).forEach(function (k) { GEO[k].dispose(); }); TEX.forEach(function (t) { t.dispose(); }); [MW, MP, MD, MK, MS, ML].forEach(function (m) { m.dispose(); });
    if (LAND && LAND.userData.waMoto) { LAND.material.onBeforeCompile = LAND.userData.waMoto[0]; LAND.material.customProgramCacheKey = LAND.userData.waMoto[1]; LAND.material.needsUpdate = true; delete LAND.userData.waMoto; LAND = null; }
    FZ.WA.on.value = 0; FZ.WA.map.value = FZ.WA.kara; FZ.WA.tou.value.w = 0; ROOT = null; OBS = []; OBH = {}; CEL = {}; PLACE = []; FLOCK = null; TEX = []; GEO = {};
  }

  // ================= 夜・動き =================
  var tickT = 9, where = '', tmp = null, hintT = 0, _o = null;
  function night(n) { NIGHT = n; if (built) akari(); }
  function akari() { var k = (NIGHT < 0.3 ? 0 : NIGHT) * Math.min(1, onT / 2.2) * q(CFG, '明るさ', 1); U.uOn.value = k; MW.emissiveIntensity = k * 1.25; MD.opacity = k * 0.62; MK.emissiveIntensity = k * 0.8; FZ.WA.on.value = k; Object.keys(CEL).forEach(function (q2) { var c = CEL[q2]; if (c.pt) c.pt.visible = k > 0; if (c.dm) c.dm.visible = k > 0; }); }
  function tick(dt) {
    if (!built) return; dt = Math.min(0.1, dt || 0.016); U.uT.value = (U.uT.value + dt) % 3600;
    if (NIGHT >= 0.3) { if (onT < 2.2) { onT += dt; akari(); } } else onT = 0;      // 夜になると ふわっと ともる
    tickT += dt; if (tickT > 0.3) { tickT = 0; var p = H.camera.position, R = KARUI ? 105 : 165; Object.keys(CEL).forEach(function (k) { var c = CEL[k]; c.near.visible = Math.hypot(Math.max(0, Math.abs(c.cx - p.x) - CS / 2), Math.max(0, Math.abs(c.cy + p.z) - CS / 2)) < R && p.y < 230; }); if (FLOCK) FLOCK.im.visible = Math.hypot(PXPY[0] - p.x, PXPY[1] + p.z) < 260; }
    if (FLOCK && FLOCK.im.visible) { if (!_o) _o = new THREE.Object3D(); var t = U.uT.value; FLOCK.F.forEach(function (f, i) { var a = f[2] + t * f[3], z = FLOCK.z + f[1] + Math.sin(t * 0.5 + f[5]) * 0.7; _o.position.set(PXPY[0] + Math.cos(a) * f[0], z, -(PXPY[1] + Math.sin(a) * f[0])); _o.rotation.set(0.24 * Math.sin(t * 0.7 + f[5]), a + Math.PI / 2, 0.12 * Math.sin(t * 0.5 + f[5]), 'YXZ'); var s = f[4]; _o.scale.set(s, s * (1.1 + 0.3 * Math.sin(t * 1.7 + f[5])), s); _o.updateMatrix(); FLOCK.im.setMatrixAt(i, _o.matrix); }); FLOCK.im.instanceMatrix.needsUpdate = true; }
    if (U.uOn.value > 0) { if (!tmp) tmp = new THREE.Vector2(); H.renderer.getDrawingBufferSize(tmp); U.uScale.value = tmp.y / (2 * Math.tan(H.camera.fov * Math.PI / 360)); var pr = H.renderer.getPixelRatio(); U.uMin.value = 1.6 * pr; U.uMax.value = 64 * pr; var f = H.scene.fog; if (f && f.color) { U.uFogC.value.copy(f.color); U.uFogN.value = f.near; U.uFogF.value = f.far; } }
    hintT += dt; if (hintT > 0.6 && NIGHT >= 0.3) { hintT = 0; var g = H.getPos(), w = ''; if (g && g.view === 'walk') for (var i = 0; i < PLACE.length; i++) if (Math.hypot(g.x - PLACE[i].x, g.y - PLACE[i].y) < PLACE[i].r) w = PLACE[i].k; if (w && w !== where && q(CFG['案内'], w, '')) H.hint(CFG['案内'][w]); where = w; }
  }

  // ================= 島に差しこむ =================
  function start() { if (H && CFG && !built && wanted()) buildAll(); }
  if (window.fetch) fetch('kazari/wa_akari.json').then(function (r) { if (!r.ok) throw new Error('wa_akari.json'); return r.json(); }).then(function (j) { CFG = j; start(); }).catch(function (e) { console.error('和のイルミネーションの設計図', e); });
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({ name: '和のイルミネーション', build: function (h) { H = h; THREE = h.THREE; start(); }, night: night, tick: function (dt) { try { tick(dt); } catch (e) { console.error('和のイルミネーション', e); built = false; } }, walk: function (x, y, g) { return OBS.length ? walk(x, y, g) : null; } });
  window.OBRA_wa = {
    set: function (on) { if (on && !built) return buildAll(); if (!on) removeAll(); return built; },
    info: function () { return { on: built, 置いた物: ST.n, 灯り: ST.b, 三角形: Math.round(ST.tri || 0), ms: ST.ms, 足もと: [ST.ashi, ST.ng], しだれ桜: ST.ki }; }, obs: function () { return OBS; }
  };
})();
