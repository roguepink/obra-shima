/* オブラ・エテルナ 花の街道(2026-12-06 ノブさん)
   「フラワー街道のような形で、お花屋さんの場所をどこかに作ってほしい。おすすめの場所を探して、そこにお花の町/お花の街道を作って、
    フラワーレターのお店を並べたい。各店は得意なものの見本が並んでいる形(クリスマス・誕生日・母の日 など細かく分担)。
    お店に入るとフラワーレターを頼めて、注文までできる仕組みに。ちりばめるのではなく、そこに行けばお花がある、という形。
    将来お金に関することを追加するかもしれないので、それも踏まえて」
   ・場所・お店・受付の設定は 設計図 sekkeizu/machi/hana_kaido.json。この部品は「描き方」と「お店の受付の画面」だけ。
   ・場所: バルセロナの斜めの大通りの東のはしと、地中海の坂の町の北のはしの間の高台(平ら・糸杉とオリーブの原っぱ)。
   ・北に「花の広場(花時計)」、まん中に花の街道(両がわに花屋 8軒・まん中に花壇と街灯とベンチ・花のアーチ3つ)、南に「南の花の庭(噴水)」。
     バルセロナからは「花の坂道」で上がってくる。
   ・お店に入ると 下に札が出る →「見本を見る・注文する」→ 見本をえらぶ → 内容を書く → 注文の文ができる → コピーして LINE で送る。
     ★ 名前やメッセージは URL に付けない・どこにも送らない(コピーして貼る形)。入力はページを閉じると消える(この端末のメモリの中だけ)。
     ★ 将来のお金: 注文のデータに 値段(price)・支払い(pay)の欄だけ作ってある(今は 0円・「いまは無料」)。
        お金を受け取る仕組み・ボタンは作らない。島のメダル・かけらとは まったく結びつけない(docs/medal_kimari.md)。
        支払いを足すときの場所は この下の「将来の支払い」と docs/hana_kaido.md。
   ・重さ: 形は 材料ごとに 1つにまとめる(描く回数 約10)。近くの細かい物(花・お店の中・見本の絵)は 260m より遠いと描かない。
     見本の絵は 近づいたときに はじめて読みこむ。スマホの軽い版(KARUI)は 花の数を へらす。
   座標: データは x=東・y=北。three.js では (x, 高さ, -y)。古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。
   2026-12-06 夜 総点検: 花時計を ななめに作り直し・石だたみ/花束/風船を細かく・花畑・夜の電球と地面の明かり・お店の中のあかり・花のライトアップ・
     舞う花びら・右下の小さい地図(mini)・お店の中は 通りの近くだけ描く・お店を移っても入力がのこる。くわしくは docs/hana_kaido.md「総点検」。
   試し: ?hana=0 を付けると この部品を作らない(重さの比べ用)。 */
(function () {
  'use strict';
  var OFF = /[?&]hana=0/.test(location.search);
  var CFG = null, H = null, THREE = null, built = false, KARUI = false;
  var S = { ok: false, tri: 0, shops: [], ms: 0 };
  var OBST = {}, TICKS = [], NIGHT = 0, BB = null;
  var LN = null;      // 中心線の表
  var HALF = 7.5, SW = 11, SD = 10, H1 = 4.75, H2 = 8.0;     // 通りの半分の幅・お店の間口・奥行き・1階の高さ・壁の高さ

  if (!OFF && window.fetch) {
    fetch('hana_kaido.json').then(function (r) { if (!r.ok) throw new Error('hana_kaido.json'); return r.json(); })
      .then(function (j) { CFG = kisetsu(j); prep(); if (H && !built) buildAll(); })
      .catch(function (e) { console.error('花の街道の設計図', e); });
  }

  // 季節の店・見本(2026-12-26): 「季節」が "xmas" の店は クリスマスの間だけ、"xmas以外" は それ以外の時
  function kisetsu(j) {
    var x = !window.OBRA_KOYOMI || OBRA_KOYOMI.is('xmas');
    j['お店'] = j['お店'].filter(function (s) { return !s['季節'] || (s['季節'] === 'xmas') === x; });
    if (!x) {
      Object.keys(j['見本']).forEach(function (k) { if (/xmas/.test(k)) delete j['見本'][k]; });
      var Q = j['注文で聞くこと'] || {}; if (Q['どんな時']) Q['どんな時'] = Q['どんな時'].filter(function (t) { return t !== 'クリスマス'; }); if (Q['飾り']) Q['飾り'] = Q['飾り'].map(function (t) { return t === '雪(クリスマス)' ? '雪' : t; });
    }
    return j;
  }

  // ================= 小さな道具 =================
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var R = mulberry(61206);
  function col(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }
  function mul(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function jit(c, k) { var f = 1 + (R() - 0.5) * k; return [c[0] * f, c[1] * f, c[2] * f]; }
  function hT(x, y) { return H.hTerrain(x, y); }
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }

  // ---------- 中心線(通り)。t = 北のはしからの長さ(m) ----------
  function prep() {
    if (LN || !CFG) return;
    var P = CFG['場所']['通りの中心線'], X = [], Y = [], L = [0];
    for (var i = 1; i < P.length; i++) {
      var a = P[i - 1], b = P[i], n = Math.ceil(Math.hypot(b[0] - a[0], b[1] - a[1]) / 0.5);
      for (var k = (i === 1 ? 0 : 1); k <= n; k++) {
        var s = k / n, p0 = P[Math.max(0, i - 2)], p3 = P[Math.min(P.length - 1, i + 1)];
        // なめらかな曲線(カトマル・ロム)
        var s2 = s * s, s3 = s2 * s;
        var fx = 0.5 * ((2 * a[0]) + (-p0[0] + b[0]) * s + (2 * p0[0] - 5 * a[0] + 4 * b[0] - p3[0]) * s2 + (-p0[0] + 3 * a[0] - 3 * b[0] + p3[0]) * s3);
        var fy = 0.5 * ((2 * a[1]) + (-p0[1] + b[1]) * s + (2 * p0[1] - 5 * a[1] + 4 * b[1] - p3[1]) * s2 + (-p0[1] + 3 * a[1] - 3 * b[1] + p3[1]) * s3);
        if (X.length) L.push(L[L.length - 1] + Math.hypot(fx - X[X.length - 1], fy - Y[Y.length - 1]));
        X.push(fx); Y.push(fy);
      }
    }
    LN = { X: X, Y: Y, L: L, len: L[L.length - 1] };
    var pl = CFG['場所']['北の広場'], so = CFG['場所']['南の庭'], pa = CFG['場所']['坂道']['点'];
    var xs = X.concat([pl.c[0] - pl.r, pl.c[0] + pl.r, so.c[0] - so.r, so.c[0] + so.r]).concat(pa.map(function (q) { return q[0]; }));
    var ys = Y.concat([pl.c[1] - pl.r, pl.c[1] + pl.r, so.c[1] - so.r, so.c[1] + so.r]).concat(pa.map(function (q) { return q[1]; }));
    BB = { x0: Math.min.apply(null, xs) - 30, x1: Math.max.apply(null, xs) + 30, y0: Math.min.apply(null, ys) - 30, y1: Math.max.apply(null, ys) + 30 };
  }
  function at(t) {
    var L = LN.L, n = L.length, lo = 0, hi = n - 1;
    if (t <= 0) { lo = 0; hi = 1; } else if (t >= LN.len) { lo = n - 2; hi = n - 1; }
    else { while (hi - lo > 1) { var m = (lo + hi) >> 1; if (L[m] > t) hi = m; else lo = m; } }
    var dl = (L[hi] - L[lo]) || 1, f = (t - L[lo]) / dl;
    var tx = (LN.X[hi] - LN.X[lo]) / dl, ty = (LN.Y[hi] - LN.Y[lo]) / dl, k = Math.hypot(tx, ty) || 1; tx /= k; ty /= k;
    return { x: LN.X[lo] + (LN.X[hi] - LN.X[lo]) * f, y: LN.Y[lo] + (LN.Y[hi] - LN.Y[lo]) * f, tx: tx, ty: ty, nx: -ty, ny: tx };   // n = 東がわ
  }
  function nearLine(x, y) {     // 中心線からの (t, s)。s は 東がわが +
    var best = 1e9, bi = 0, X = LN.X, Y = LN.Y;
    for (var i = 0; i < X.length; i += 2) { var d = (X[i] - x) * (X[i] - x) + (Y[i] - y) * (Y[i] - y); if (d < best) { best = d; bi = i; } }
    var p = at(LN.L[bi]), dx = x - p.x, dy = y - p.y;
    return { t: LN.L[bi] + dx * p.tx + dy * p.ty, s: dx * p.nx + dy * p.ny };
  }
  function segD(x, y, P) { var b = 1e9; for (var i = 1; i < P.length; i++) { var a = P[i - 1], c = P[i], dx = c[0] - a[0], dy = c[1] - a[1], L2 = dx * dx + dy * dy || 1, t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / L2)), ex = a[0] + dx * t - x, ey = a[1] + dy * t - y; b = Math.min(b, ex * ex + ey * ey); } return Math.sqrt(b); }

  // ---------- 形をまとめる(データの座標 x=東 y=北 z=高さ → three の (x, z, -y)) ----------
  var INSIDE = false;     // true の間に作った形は「お店の中」(頂点の色の4つ目 = 0)。夜に あたたかく光る(2026-12-06)
  function G(k4) { this.p = []; this.n = []; this.u = []; this.c = []; this.k4 = !!k4; }
  G.prototype.tri = function (a, b, c, ua, ub, uc, cl) {
    if (INSIDE && this.inner) return this.inner.tri(a, b, c, ua, ub, uc, cl);      // お店の中の物は 別の形へ(通りの近くに いるときだけ 描く)
    var ax = a[0], ay = a[2], az = -a[1], bx = b[0], by = b[2], bz = -b[1], cx = c[0], cy = c[2], cz = -c[1];
    var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= L; ny /= L; nz /= L;
    this.p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    for (var i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(cl[0], cl[1], cl[2]); if (this.k4) this.c.push(INSIDE ? 0 : 1); }
    this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };
  var Z2 = [0, 0], U00 = [0, 0], U10 = [1, 0], U11 = [1, 1], U01 = [0, 1];
  G.prototype.quad = function (a, b, c, d, ua, ub, uc, ud, cl) { this.tri(a, b, c, ua, ub, uc, cl); this.tri(a, c, d, ua, uc, ud, cl); };
  G.prototype.q = function (a, b, c, d, cl) { this.quad(a, b, c, d, Z2, Z2, Z2, Z2, cl); };
  G.prototype.q2 = function (a, b, c, d, cl) { this.q(a, b, c, d, cl); this.q(d, c, b, a, cl); };
  // 中心 ref から見て 外を向くように 向きを決める
  G.prototype.qo = function (a, b, c, d, ref, cl) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    var mx = (a[0] + c[0]) / 2 - ref[0], my = (a[1] + c[1]) / 2 - ref[1], mz = (a[2] + c[2]) / 2 - ref[2];
    if (nx * mx + ny * my + nz * mz >= 0) this.q(a, b, c, d, cl); else this.q(d, c, b, a, cl);
  };
  G.prototype.qin = function (a, b, c, d, ref, cl) {      // 中心 ref の方を向く(お店の中の壁紙)
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    var mx = (a[0] + c[0]) / 2 - ref[0], my = (a[1] + c[1]) / 2 - ref[1], mz = (a[2] + c[2]) / 2 - ref[2];
    if (nx * mx + ny * my + nz * mz <= 0) this.q(a, b, c, d, cl); else this.q(d, c, b, a, cl);
  };
  G.prototype.mesh = function (mat, cast, parent) {
    if (!this.p.length) return null;
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, this.k4 ? 4 : 3));
    g.computeBoundingSphere();
    var m = new THREE.Mesh(g, mat); m.castShadow = !!cast; m.receiveShadow = true; m.matrixAutoUpdate = false; m.updateMatrix();
    (parent || H.scene).add(m); S.tri += this.p.length / 9; this.p = []; this.n = []; this.u = []; this.c = []; return m; // 2026-12-21 組み立ての材料は もう使わないので捨てる(スマホの記憶のため)
  };
  // 向きのある箱(u = 横の向き)。上の面あり・下の面なし
  function boxU(g, cx, cy, z0, z1, w, d, ux, uy, cl, noTop) {
    var vx = -uy, vy = ux, hw = w / 2, hd = d / 2;
    var k = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd]].map(function (q) { return [cx + ux * q[0] + vx * q[1], cy + uy * q[0] + vy * q[1]]; });
    for (var i = 0; i < 4; i++) { var a = k[i], b = k[(i + 1) % 4]; g.q([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], cl); }
    if (!noTop) g.q([k[0][0], k[0][1], z1], [k[1][0], k[1][1], z1], [k[2][0], k[2][1], z1], [k[3][0], k[3][1], z1], mul(cl, 1.06));
  }
  function cyl(g, cx, cy, z0, z1, r0, r1, n, cl, cap) {
    for (var i = 0; i < n; i++) {
      var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      g.q([cx + c0 * r0, cy + s0 * r0, z0], [cx + c1 * r0, cy + s1 * r0, z0], [cx + c1 * r1, cy + s1 * r1, z1], [cx + c0 * r1, cy + s0 * r1, z1], cl);
      if (cap && r1 > 0.001) g.tri([cx, cy, z1], [cx + c0 * r1, cy + s0 * r1, z1], [cx + c1 * r1, cy + s1 * r1, z1], Z2, Z2, Z2, mul(cl, 1.08));
    }
  }
  // 2点の間の 細い角柱(鉄の棒・木の梁)
  function beam(g, p, q, r, cl) {
    var dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz) || 1; dx /= L; dy /= L; dz /= L;
    var ax = Math.abs(dz) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    var e1 = [dy * ax[2] - dz * ax[1], dz * ax[0] - dx * ax[2], dx * ax[1] - dy * ax[0]], l1 = Math.hypot(e1[0], e1[1], e1[2]); e1 = e1.map(function (v) { return v / l1 * r; });
    var e2 = [dy * e1[2] - dz * e1[1], dz * e1[0] - dx * e1[2], dx * e1[1] - dy * e1[0]];
    var C = [[1, 1], [-1, 1], [-1, -1], [1, -1]], mid = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, (p[2] + q[2]) / 2];
    for (var i = 0; i < 4; i++) {
      var A = C[i], B = C[(i + 1) % 4];
      var o1 = [e1[0] * A[0] + e2[0] * A[1], e1[1] * A[0] + e2[1] * A[1], e1[2] * A[0] + e2[2] * A[1]], o2 = [e1[0] * B[0] + e2[0] * B[1], e1[1] * B[0] + e2[1] * B[1], e1[2] * B[0] + e2[2] * B[1]];
      g.qo([p[0] + o1[0], p[1] + o1[1], p[2] + o1[2]], [p[0] + o2[0], p[1] + o2[1], p[2] + o2[2]], [q[0] + o2[0], q[1] + o2[1], q[2] + o2[2]], [q[0] + o1[0], q[1] + o1[1], q[2] + o1[2]], mid, cl);
    }
  }
  // 低い多面体の玉(木の葉・風船)
  var ICO = (function () {
    var t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(function (q) { var l = Math.hypot(q[0], q[1], q[2]); return [q[0] / l, q[2] / l, q[1] / l]; });
    var f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    return { v: v, f: f };
  })();
  var ICO2 = (function () {
    var v = ICO.v.slice(), f = [], mid = {};
    function m(a, b) { var k = a < b ? a + '_' + b : b + '_' + a; if (mid[k] !== undefined) return mid[k]; var p = [(v[a][0] + v[b][0]) / 2, (v[a][1] + v[b][1]) / 2, (v[a][2] + v[b][2]) / 2], l = Math.hypot(p[0], p[1], p[2]); v.push([p[0] / l, p[1] / l, p[2] / l]); return (mid[k] = v.length - 1); }
    ICO.f.forEach(function (t) { var a = m(t[0], t[1]), b = m(t[1], t[2]), c = m(t[2], t[0]); f.push([t[0], a, c], [t[1], b, a], [t[2], c, b], [a, b, c]); });
    return { v: v, f: f };
  })();
  function ball(g, x, y, z, rx, rz, cl, fine) {
    var M = fine ? ICO2 : ICO;
    var P = M.v.map(function (q) { return [x + q[0] * rx, y + q[1] * rx, z + q[2] * rz]; });
    M.f.forEach(function (f) {
      var a = P[f[0]], b = P[f[1]], c = P[f[2]];
      // 外を向くように
      var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, mx = (a[0] + b[0] + c[0]) / 3 - x, my = (a[1] + b[1] + c[1]) / 3 - y, mz = (a[2] + b[2] + c[2]) / 3 - z;
      var sh = 0.82 + 0.3 * ((a[2] + b[2] + c[2]) / 3 - z + rz) / (2 * rz);
      if (nx * mx + ny * my + nz * mz >= 0) g.tri(a, b, c, Z2, Z2, Z2, mul(cl, sh)); else g.tri(a, c, b, Z2, Z2, Z2, mul(cl, sh));
    });
  }
  // 花のしげみ(十字の板2まい + 上の板1まい。花の絵の 切りぬき)
  function bush(g, x, y, z, r, h, cl) {
    var a0 = R() * Math.PI, c = jit(cl, 0.18);
    for (var k = 0; k < 2; k++) {
      var a = a0 + k * Math.PI / 2, dx = Math.cos(a) * r, dy = Math.sin(a) * r, fl = R() < 0.5;
      g.quad([x - dx, y - dy, z], [x + dx, y + dy, z], [x + dx, y + dy, z + h], [x - dx, y - dy, z + h], fl ? U10 : U00, fl ? U00 : U10, fl ? U01 : U11, fl ? U11 : U01, c);
    }
    var zt = z + h * 0.72, rr = r * 1.05, ca = Math.cos(a0 + 0.4) * rr, sa = Math.sin(a0 + 0.4) * rr;
    g.quad([x - ca + sa, y - sa - ca, zt], [x + ca + sa, y + sa - ca, zt], [x + ca - sa, y + sa + ca, zt], [x - ca - sa, y - sa + ca, zt], U00, U10, U11, U01, mul(c, 1.05));
  }
  // 花束(包み紙の円すい + 花)
  var WRAPS = ['#f3e3cf', '#f7d6de', '#fbf7f0', '#e6ddf3', '#dcc39c', '#e3efe0'];
  function bouquet(gs, gf, x, y, z, s, wrap, cols, rib) {     // 2026-12-06 描き直し: 包み紙の口がひらく・リボン・紙の色いろ
    var w = wrap || col(WRAPS[Math.floor(R() * WRAPS.length)]);
    cyl(gs, x, y, z, z + 0.34 * s, 0.03 * s, 0.13 * s, 6, w, false);
    cyl(gs, x, y, z + 0.34 * s, z + 0.44 * s, 0.13 * s, 0.2 * s, 6, mul(w, 0.93), false);
    cyl(gs, x, y, z + 0.12 * s, z + 0.17 * s, 0.07 * s, 0.075 * s, 6, rib || col('#c4506b'), false);
    for (var i = 0; i < 3; i++) { var a = i * 2.1 + R(), rr = 0.06 * s; bush(gf, x + Math.cos(a) * rr, y + Math.sin(a) * rr, z + 0.32 * s, 0.15 * s, 0.3 * s, col(cols[(i + Math.floor(R() * 9)) % cols.length])); }
  }

  // ---------- 絵(キャンバス) ----------
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, rep) {
    var t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = Math.min(8, H.renderer.capabilities.getMaxAnisotropy()); return t;
  }
  function flowerTex() {            // r = 花の所(1)/葉(0)・g = 葉の明るさ・b = 花の明るさ・a = 切りぬき
    var c = canvas(128, 128), g = c.getContext('2d'), r = mulberry(77);
    for (var i = 0; i < 16; i++) { var x = 10 + r() * 108, y = 18 + r() * 104, a = r() * Math.PI; g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = 'rgb(0,' + (110 + Math.floor(r() * 145)) + ',0)'; g.beginPath(); g.ellipse(0, 0, 12 + r() * 8, 5 + r() * 3, 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    for (i = 0; i < 15; i++) {
      var fx = 12 + r() * 104, fy = 8 + r() * 92, fr = 5 + r() * 6, np = 5 + Math.floor(r() * 3);
      for (var p = 0; p < np; p++) { var pa = p / np * Math.PI * 2 + r(); g.fillStyle = 'rgb(255,255,' + (170 + Math.floor(r() * 85)) + ')'; g.beginPath(); g.arc(fx + Math.cos(pa) * fr * 0.62, fy + Math.sin(pa) * fr * 0.62, fr * 0.55, 0, Math.PI * 2); g.fill(); }
      g.fillStyle = 'rgb(205,200,90)'; g.beginPath(); g.arc(fx, fy, fr * 0.32, 0, Math.PI * 2); g.fill();
    }
    var t = tex(c, false, true); t.generateMipmaps = true; return t;      // くり返し(畑の花の列で使う)
  }
  function paveTex() {              // 石だたみ(2026-12-06 描き直し: 水玉に見えた → 小さめの不ぞろいな四角い石・細い目地・明るさの差は弱く。色は 頂点の色で つける)
    var N = 512, c = canvas(N, N), g = c.getContext('2d'), r = mulberry(5), rows = 16, rh = N / rows;
    g.fillStyle = '#b4ab9d'; g.fillRect(0, 0, N, N);
    function stone(x, y, w, h, v, tw) {
      var m = 1.1 + r() * 1.0, x0 = x + m, y0 = y + m, x1 = x + w - m, y1 = y + h - m, k = Math.min(w, h) * (0.1 + r() * 0.12);
      var j = function () { return (r() - 0.5) * 2.2; };
      var P = [[x0 + k, y0 + j()], [x1 - k, y0 + j()], [x1 + j(), y0 + k], [x1 + j(), y1 - k], [x1 - k, y1 + j()], [x0 + k, y1 + j()], [x0 + j(), y1 - k], [x0 + j(), y0 + k]];
      g.beginPath(); g.moveTo(P[0][0], P[0][1]);
      for (var i = 1; i < 8; i++) g.lineTo(P[i][0], P[i][1]);      // 角を落とした 八角の石
      g.closePath();
      g.fillStyle = 'rgb(' + (v + tw) + ',' + (v - 2) + ',' + (v - 10 - tw) + ')'; g.fill();
      var gr = g.createLinearGradient(x0, y0, x1, y1); gr.addColorStop(0, 'rgba(255,255,255,0.16)'); gr.addColorStop(0.55, 'rgba(255,255,255,0)'); gr.addColorStop(1, 'rgba(60,45,30,0.14)');
      g.fillStyle = gr; g.fill();
    }
    for (var row = 0; row < rows; row++) {
      var x = -r() * rh, y = row * rh;
      while (x < N) {
        var w = rh * (0.8 + r() * 0.9), v = 212 + Math.floor(r() * 24), tw = Math.floor((r() - 0.5) * 12);
        for (var o = -1; o <= 1; o++) stone(x + o * N, y, w, rh, v, tw);
        x += w;
      }
    }
    var t = tex(c, true, true); return t;
  }
  function signTex() {              // 看板の絵(1024 四方): お店の看板 8・つるし看板 8・アーチの看板・広場の案内板
    var c = canvas(1024, 1024), g = c.getContext('2d'), SH = CFG['お店'];
    var JP = '"Hiragino Mincho ProN","Yu Mincho","Noto Serif JP",serif', LAT = 'Didot,"Bodoni 72","Times New Roman",serif', EMO = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    g.textBaseline = 'middle';
    SH.forEach(function (sp, i) {
      var y = i * 104;
      g.fillStyle = sp['ふち']; g.fillRect(0, y, 768, 104);
      g.strokeStyle = '#e8cf8f'; g.lineWidth = 4; g.strokeRect(8, y + 8, 752, 88);
      g.font = '58px ' + EMO; g.textAlign = 'center'; g.fillText(sp['絵文字'], 64, y + 54);
      g.fillStyle = '#fff6e4'; g.textAlign = 'left'; g.font = 'bold 46px ' + JP; g.fillText(sp['名前'], 118, y + 44);
      g.font = '22px ' + LAT; g.fillStyle = '#f0d9a4'; g.fillText('FLOR · ' + sp['ラテン'] + ' · FLOWER LETTER', 120, y + 82);
      // つるし看板(丸)
      g.fillStyle = '#f7efe0'; g.beginPath(); g.arc(840, y + 52, 48, 0, Math.PI * 2); g.fill();
      g.strokeStyle = sp['ふち']; g.lineWidth = 7; g.stroke();
      g.font = '58px ' + EMO; g.textAlign = 'center'; g.fillStyle = '#000'; g.fillText(sp['絵文字'], 840, y + 56);
    });
    // 花時計の札(右の すき間 896〜1024)
    g.fillStyle = '#f7efe0'; g.fillRect(896, 0, 128, 96); g.strokeStyle = '#2f6b3a'; g.lineWidth = 4; g.strokeRect(900, 4, 120, 88);
    g.fillStyle = '#2f6b3a'; g.textAlign = 'center'; g.font = 'bold 34px ' + JP; g.fillText('花時計', 960, 42); g.font = '15px ' + LAT; g.fillStyle = '#c4506b'; g.fillText('RELOJ DE FLORES', 960, 74);
    // アーチの看板
    var ay = 832; var gr = g.createLinearGradient(0, ay, 0, ay + 96); gr.addColorStop(0, '#2c5a3c'); gr.addColorStop(1, '#1d3f2a');
    g.fillStyle = gr; g.fillRect(0, ay, 1024, 96); g.strokeStyle = '#e3c27a'; g.lineWidth = 4; g.strokeRect(6, ay + 6, 1012, 84);
    g.fillStyle = '#fbeed2'; g.textAlign = 'center'; g.font = 'bold 50px ' + JP; g.fillText('✿ 花の街道 ✿', 330, ay + 50);
    g.font = '30px ' + LAT; g.fillStyle = '#e3c27a'; g.fillText('CAMINO DE LAS FLORES', 770, ay + 50);
    // 広場の案内板
    var py = 928; g.fillStyle = '#f7efe0'; g.fillRect(0, py, 1024, 96); g.strokeStyle = '#c4506b'; g.lineWidth = 5; g.strokeRect(6, py + 6, 1012, 84);
    g.fillStyle = '#c4506b'; g.font = 'bold 40px ' + JP; g.fillText('フラワーレターのお店 8軒 ── お店に入ると たのめます', 512, py + 50);
    return tex(c, true);
  }
  function cellUV(x, y, w, h) { var u0 = x / 1024, u1 = (x + w) / 1024, v0 = 1 - (y + h) / 1024, v1 = 1 - y / 1024; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; }
  // 看板の板(R = 見ている人の右の向き。表は (R.y, -R.x) を向く)
  function plate(g, cx, cy, z0, w, h, Rx, Ry, uv, off) {
    var o = off || 0, fx = Ry * o, fy = -Rx * o, hw = w / 2;
    g.quad([cx - Rx * hw + fx, cy - Ry * hw + fy, z0], [cx + Rx * hw + fx, cy + Ry * hw + fy, z0], [cx + Rx * hw + fx, cy + Ry * hw + fy, z0 + h], [cx - Rx * hw + fx, cy - Ry * hw + fy, z0 + h], uv[0], uv[1], uv[2], uv[3], [1, 1, 1]);
  }

  // ================= 重なり(歩けない物) =================
  function addObst(o) { var x0 = Math.floor((o.x - (o.r || 4)) / 10), x1 = Math.floor((o.x + (o.r || 4)) / 10), y0 = Math.floor((o.y - (o.r || 4)) / 10), y1 = Math.floor((o.y + (o.r || 4)) / 10); for (var i = x0; i <= x1; i++) for (var j = y0; j <= y1; j++) { var k = i + ',' + j; (OBST[k] = OBST[k] || []).push(o); } }
  function obC(x, y, r) { addObst({ x: x, y: y, r: r, c: 1 }); }
  function obR(x, y, ux, uy, hw, hd) { addObst({ x: x, y: y, r: Math.hypot(hw, hd), ux: ux, uy: uy, hw: hw, hd: hd }); }
  function obstAt(x, y) {
    var L = OBST[Math.floor(x / 10) + ',' + Math.floor(y / 10)]; if (!L) return false;
    for (var i = 0; i < L.length; i++) {
      var o = L[i], dx = x - o.x, dy = y - o.y;
      if (o.c) { if (dx * dx + dy * dy < o.r * o.r) return true; }
      else { var a = dx * o.ux + dy * o.uy, b = -dx * o.uy + dy * o.ux; if (Math.abs(a) < o.hw && Math.abs(b) < o.hd) return true; }
    }
    return false;
  }

  // ================= 組み立て =================
  var GF, GN, GL, GG, GS, GP, GV, GI, GLI, inner = null, HALO = [], BULB = [], POOL = [], MAT = {}, near = null, far = null;
  var U = { inside: { value: 0.1 }, flower: { value: 0 }, time: { value: 0 } };
  function buildAll() {
    if (built || !CFG || !H) return; built = true;
    var t0 = performance.now();
    KARUI = !!(H.karui ? H.karui() : (window.__obra && __obra.karui && __obra.karui()));
    GF = new G(true); GN = new G(true); GL = new G(); GG = new G(); GS = new G(); GP = new G(); GV = new G(); GI = new G(true); GN.inner = GI; GLI = new G(); GL.inner = GLI;
    near = new THREE.Group(); near.name = '花の街道(近く)'; far = new THREE.Group(); far.name = '花の街道'; H.scene.add(far); H.scene.add(near); S.groups = [far, near];
    S.parts = {};
    function triAll() { return [GF, GN, GL, GG, GS, GP, GV, GI, GLI].reduce(function (n, g) { return n + g.p.length / 9; }, 0); }
    [buildPave, buildShops, buildStreet, buildArches, buildPlaza, buildSouth, buildPath, buildFields, buildFestoon].forEach(function (f) { var n0 = triAll(); try { f(); } catch (e) { console.error('花の街道', f.name, e); } S.parts[f.name] = triAll() - n0; });     // 部分ごとの三角形の数(重さの元を探す用)
    makeMats();
    GF.mesh(MAT.solid, true, far); GV.mesh(MAT.pave, false, far); GG.mesh(MAT.glass, false, far); GS.mesh(MAT.sign, false, far);
    inner = new THREE.Group(); inner.name = '花の街道(お店の中)'; near.add(inner); S.parts.inner = (GI.p.length + GLI.p.length) / 9;
    GI.mesh(MAT.solid, false, inner); GLI.mesh(MAT.flower, false, inner);
    GN.mesh(MAT.solid, false, near); GL.mesh(MAT.flower, false, near); S.posterMesh = GP.mesh(MAT.poster, false, near);
    buildHalos(); buildPools(); buildPetals(); buildClockHands();
    addPlace();
    ui();
    S.ok = true; S.ms = Math.round(performance.now() - t0);
  }
  function makeMats() {
    MAT.solid = new THREE.MeshLambertMaterial({ vertexColors: true });
    // お店の中(頂点の色の4つ目が 0)は、昼は少し明るく・夜は あかりが ともったように 光る(2026-12-06)
    MAT.solid.onBeforeCompile = function (sh) {
      sh.uniforms.uIn = U.inside;
      sh.fragmentShader = 'uniform float uIn;\n' + sh.fragmentShader.replace('#include <color_fragment>', '#ifdef USE_COLOR_ALPHA\n diffuseColor.rgb *= vColor.rgb;\n#else\n diffuseColor.rgb *= vColor;\n#endif')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n#ifdef USE_COLOR_ALPHA\n totalEmissiveRadiance += diffuseColor.rgb * uIn * ( 1.0 - vColor.a );\n#endif');
    };
    MAT.solid.customProgramCacheKey = function () { return 'hana_solid'; };
    MAT.pave = new THREE.MeshLambertMaterial({ map: paveTex(), vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    MAT.flower = new THREE.MeshLambertMaterial({ map: flowerTex(), vertexColors: true, side: THREE.DoubleSide });
    MAT.flower.onBeforeCompile = function (sh) {
      sh.uniforms.uFl = U.flower;
      sh.fragmentShader = 'uniform float uFl;\n' + sh.fragmentShader.replace('#include <color_fragment>', '')
        .replace('#include <map_fragment>', 'vec4 tf = texture2D( map, vMapUv ); if ( tf.a < 0.5 ) discard; vec3 lf = vec3( 0.075, 0.2, 0.06 ) * ( 0.55 + 0.7 * tf.g ); diffuseColor.rgb = mix( lf, vColor.rgb * ( 0.72 + 0.34 * tf.b ), tf.r );')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uFl * ( 0.25 + 0.75 * tf.r );');     // 夜は 花が ライトアップされたように うっすら光る
    };
    MAT.flower.customProgramCacheKey = function () { return 'hana_flower'; };
    MAT.glass = H.glow(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc27a, emissiveIntensity: 0 }), 0.95);
    var st = signTex();
    MAT.sign = H.glow(new THREE.MeshLambertMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0 }), 0.5);
    MAT.poster = H.glow(new THREE.MeshLambertMaterial({ color: 0xf3e6d6, emissive: 0x000000, emissiveIntensity: 0 }), 0.5);
  }

  // ---------- 見本の絵(近づいたときに 1まいの絵にまとめて読む) ----------
  var POSTER_KEYS = null;
  function posterIndex(key) { if (!POSTER_KEYS) POSTER_KEYS = Object.keys(CFG['見本']); var i = POSTER_KEYS.indexOf(key); return i < 0 ? 0 : i; }
  function posterUV(key) { var i = posterIndex(key), cx = i % 6, cy = Math.floor(i / 6); var u0 = cx / 6 + 0.002, u1 = (cx + 1) / 6 - 0.002, v1 = 1 - cy * 0.5 - 0.002, v0 = 1 - cy * 0.5 - 455 / 1024; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; }
  var posterLoading = false;
  function loadPosters() {
    if (posterLoading) return; posterLoading = true;
    var sc = KARUI ? 0.5 : 1, c = canvas(1536 * sc, 1024 * sc), g = c.getContext('2d'), keys = Object.keys(CFG['見本']), left = keys.length;
    g.fillStyle = '#f3e6d6'; g.fillRect(0, 0, c.width, c.height);
    keys.forEach(function (k, i) {
      var im = new Image();
      im.onload = function () { g.drawImage(im, (i % 6) * 256 * sc, Math.floor(i / 6) * 512 * sc, 256 * sc, 455 * sc); if (--left === 0) done(); };
      im.onerror = function () { if (--left === 0) done(); };
      im.src = 'hana/' + k + '.jpg';
    });
    function done() { var t = tex(c, true); MAT.poster.map = t; MAT.poster.emissiveMap = t; MAT.poster.color.set(0xffffff); MAT.poster.emissive.set(0xffffff); MAT.poster.needsUpdate = true; S.posters = true; }
  }

  // ---------- 石だたみ(通り・広場・坂道) ----------
  function buildPave() {
    var cS = col('#efe6d6'), cE = col('#d9cdb8');
    function UV(x, y) { return [x / 2.0, y / 2.0]; }
    var st = 2, Ls = LN.len, sl = [-8.6, -7.4, -4.5, -1.2, 1.2, 4.5, 7.4, 8.6];
    for (var t = -3; t < Ls + 3; t += st) {
      var A = at(t), B = at(Math.min(t + st, Ls + 3));
      for (var j = 0; j < sl.length - 1; j++) {
        var s0 = sl[j], s1 = sl[j + 1], cl = (j === 0 || j === sl.length - 2) ? cE : (j === 3 ? mix(cS, col('#e7d2b4'), 0.6) : cS);
        var p = [[A.x + A.nx * s0, A.y + A.ny * s0], [B.x + B.nx * s0, B.y + B.ny * s0], [B.x + B.nx * s1, B.y + B.ny * s1], [A.x + A.nx * s1, A.y + A.ny * s1]];
        var P = p.map(function (q) { return [q[0], q[1], hT(q[0], q[1]) + 0.1]; });
        GV.quad(P[0], P[1], P[2], P[3], UV(P[0][0], P[0][1]), UV(P[1][0], P[1][1]), UV(P[2][0], P[2][1]), UV(P[3][0], P[3][1]), cl);
      }
    }
  }
  function disk(cx, cy, r, ring, cols) {
    function UV(x, y) { return [x / 2.0, y / 2.0]; }
    var n = 36, rs = []; for (var q = 0; q <= Math.ceil(r / ring); q++) rs.push(Math.min(r, q * ring));
    for (var i = 1; i < rs.length; i++) for (var k = 0; k < n; k++) {
      var a0 = k / n * Math.PI * 2, a1 = (k + 1) / n * Math.PI * 2, r0 = rs[i - 1], r1 = rs[i];
      var P = [[cx + Math.cos(a0) * r0, cy + Math.sin(a0) * r0], [cx + Math.cos(a0) * r1, cy + Math.sin(a0) * r1], [cx + Math.cos(a1) * r1, cy + Math.sin(a1) * r1], [cx + Math.cos(a1) * r0, cy + Math.sin(a1) * r0]].map(function (p) { return [p[0], p[1], hT(p[0], p[1]) + 0.12]; });
      GV.quad(P[0], P[1], P[2], P[3], UV(P[0][0], P[0][1]), UV(P[1][0], P[1][1]), UV(P[2][0], P[2][1]), UV(P[3][0], P[3][1]), cols[i % cols.length]);
    }
  }

  // ---------- お店 ----------
  function buildShops() {
    var SH = CFG['お店'];
    SH.forEach(function (sp, i) { try { buildShop(sp, i); } catch (e) { console.error('花の街道 お店', sp['名前'], e); } });
  }
  function buildShop(sp, idx) {
    var t = sp['場所'][0], side = sp['場所'][1], C = at(t);
    var ux = side > 0 ? C.tx : -C.tx, uy = side > 0 ? C.ty : -C.ty, vx = -uy, vy = ux;
    var fx = C.x + C.nx * side * HALF, fy = C.y + C.ny * side * HALF;
    function P(a, b, z) { return [fx + ux * a + vx * b, fy + uy * a + vy * b, z]; }
    function bx(g, a, b, z0, z1, w, d, cl, noTop) { var p = P(a, b, 0); boxU(g, p[0], p[1], z0, z1, w, d, ux, uy, cl, noTop); }
    var zt = -1e9, zb = 1e9;
    for (var a = -SW / 2; a <= SW / 2; a += SW / 4) for (var b = -1.8; b <= SD; b += SD / 4) { var pp = P(a, b, 0), h = hT(pp[0], pp[1]); if (b >= 0) zt = Math.max(zt, h); zb = Math.min(zb, h); }
    var z0 = zt + 0.2, zf = hT(P(0, -0.6, 0)[0], P(0, -0.6, 0)[1]);
    var WALL = col(sp['壁']), TRIM = col(sp['ふち']), STONE = col('#cdbfa4'), WOOD = col('#7a5636'), IRON = col('#2b2a2e'), TILE = col('#c9805a'), GLASS = col('#41566b');
    var FL = sp['花'], AW = sp['日よけ'];
    var rec = { name: sp['名前'], id: sp.id, i: idx, x: fx, y: fy, ux: ux, uy: uy, vx: vx, vy: vy, z: z0, zf: zf, sp: sp };
    S.shops.push(rec);

    // 土台(上の面が お店の床)
    bx(GF, 0, SD / 2, zb - 0.6, z0, SW, SD, STONE, true);
    INSIDE = true;
    GF.q(P(-SW / 2, 0, z0), P(SW / 2, 0, z0), P(SW / 2, SD, z0), P(-SW / 2, SD, z0), TILE);
    // 床の模様(タイルの目)
    for (var k = -2; k <= 2; k++) GN.q(P(k * 2 - 0.02, 0.3, z0 + 0.012), P(k * 2 + 0.02, 0.3, z0 + 0.012), P(k * 2 + 0.02, SD - 0.3, z0 + 0.012), P(k * 2 - 0.02, SD - 0.3, z0 + 0.012), mul(TILE, 0.8));
    // 中の壁紙(夜に あかりで あたたかく光る。2026-12-06: 夜は お店の中が まっくらだった)
    var IN = mix(WALL, col('#fff4e2'), 0.35), ref = P(0, SD / 2, z0 + 2), zc = z0 + H1 - 0.12, wi = 0.3 + 0.012, aL = SW / 2 - wi;
    GN.qin(P(-aL, SD - wi, z0), P(aL, SD - wi, z0), P(aL, SD - wi, zc), P(-aL, SD - wi, zc), ref, IN);
    [-1, 1].forEach(function (sg) { GN.qin(P(sg * aL, wi, z0), P(sg * aL, SD - wi, z0), P(sg * aL, SD - wi, zc), P(sg * aL, wi, zc), ref, mul(IN, 0.96)); });
    var zw = z0 + 3.25;     // 正面の壁の内がわ(窓と戸口の穴をよけて)
    [[-aL, -4.7, z0, zw], [-1.9, -1.1, z0, zw], [1.1, 1.9, z0, zw], [4.7, aL, z0, zw], [-aL, aL, zw, zc], [-1.1, 1.1, z0 + 3.1, zw], [-4.7, -1.9, z0, z0 + 0.75], [1.9, 4.7, z0, z0 + 0.75]].forEach(function (q) {
      GN.qin(P(q[0], wi, q[2]), P(q[1], wi, q[2]), P(q[1], wi, q[3]), P(q[0], wi, q[3]), ref, IN);
    });
    // 壁の下の 木の はば木
    bx(GN, 0, SD - wi - 0.03, z0, z0 + 0.16, SW - 2 * wi, 0.06, mul(WOOD, 1.2));
    INSIDE = false;
    // 壁
    var Wt = 0.3;
    bx(GF, 0, SD - Wt / 2, z0, z0 + H2, SW, Wt, WALL);
    bx(GF, -SW / 2 + Wt / 2, SD / 2, z0, z0 + H2, Wt, SD, WALL);
    bx(GF, SW / 2 - Wt / 2, SD / 2, z0, z0 + H2, Wt, SD, WALL);
    // 正面の壁(戸口と ショーウインドウ 2つ)
    var DOOR = 1.1, WIN0 = 1.9, WIN1 = 4.7, WZ0 = 0.75, WZ1 = 3.25, DZ = 3.1;
    [[-SW / 2, -WIN1], [-WIN0, -DOOR], [DOOR, WIN0], [WIN1, SW / 2]].forEach(function (q) { bx(GF, (q[0] + q[1]) / 2, Wt / 2, z0, z0 + H1, q[1] - q[0], Wt, WALL); });
    [[-WIN1, -WIN0], [WIN0, WIN1]].forEach(function (q) { bx(GF, (q[0] + q[1]) / 2, Wt / 2, z0, z0 + WZ0, q[1] - q[0], Wt, mul(WALL, 0.95)); bx(GF, (q[0] + q[1]) / 2, Wt / 2, z0 + WZ1, z0 + H1, q[1] - q[0], Wt, WALL); });
    bx(GF, 0, Wt / 2, z0 + DZ, z0 + H1, DOOR * 2, Wt, WALL);
    bx(GF, 0, Wt / 2, z0 + H1, z0 + H2, SW, Wt, WALL);
    // ふち(帯・窓わく・戸わく・角の柱)
    bx(GF, 0, 0.05, z0 + H1 - 0.12, z0 + H1 + 0.14, SW + 0.3, 0.5, TRIM);
    bx(GF, 0, SD / 2, z0 + H2, z0 + H2 + 0.22, SW + 0.36, SD + 0.36, mul(TRIM, 1.0));
    [-SW / 2, SW / 2].forEach(function (a) { bx(GF, a, 0.1, z0, z0 + H1, 0.45, 0.45, mix(WALL, STONE, 0.5)); });
    [[-WIN1, -WIN0], [WIN0, WIN1]].forEach(function (q) {
      var c = (q[0] + q[1]) / 2, w = q[1] - q[0];
      bx(GN, c, -0.04, z0 + WZ0 - 0.1, z0 + WZ0 + 0.04, w + 0.3, 0.3, TRIM);                     // 窓台
      bx(GN, c, -0.02, z0 + WZ1, z0 + WZ1 + 0.14, w + 0.2, 0.12, TRIM);
      bx(GN, q[0] + 0.05, -0.02, z0 + WZ0, z0 + WZ1, 0.1, 0.12, TRIM); bx(GN, q[1] - 0.05, -0.02, z0 + WZ0, z0 + WZ1, 0.1, 0.12, TRIM);
      bx(GN, c, -0.02, z0 + WZ1 - 0.75, z0 + WZ1 - 0.68, w, 0.08, TRIM);                          // 上の桟
      // 窓の外の 花の箱
      bx(GN, c, -0.35, z0 + 0.35, z0 + 0.7, w - 0.1, 0.45, mul(TRIM, 0.9));
      for (var e = -w / 2 + 0.3; e < w / 2 - 0.1; e += 0.45) bush(GL, P(c + e, -0.36, 0)[0], P(c + e, -0.36, 0)[1], z0 + 0.62, 0.26, 0.42, col(FL[Math.floor(R() * FL.length)]));
    });
    bx(GN, -DOOR - 0.06, -0.02, z0, z0 + DZ + 0.12, 0.14, 0.14, TRIM); bx(GN, DOOR + 0.06, -0.02, z0, z0 + DZ + 0.12, 0.14, 0.14, TRIM); bx(GN, 0, -0.02, z0 + DZ, z0 + DZ + 0.16, DOOR * 2 + 0.3, 0.14, TRIM);
    // 戸口の前の段
    var dzf = z0 - zf;
    if (dzf > 0.25) {
      if (dzf > 0.75) { bx(GF, 0, -1.25, zf - 0.4, (z0 + zf) / 2, 2.8, 0.7, STONE); rec.step2 = (z0 + zf) / 2; }
      bx(GF, 0, -0.45, zf - 0.4, z0, 2.8, 0.9, STONE); rec.step = true;
    }
    // 2階: 窓・よろい戸・バルコニーと花
    [-2.8, 2.8].forEach(function (a) {
      var wz0 = z0 + H1 + 0.85, wz1 = wz0 + 1.85;
      GG.q(P(a - 0.6, -0.02, wz0), P(a + 0.6, -0.02, wz0), P(a + 0.6, -0.02, wz1), P(a - 0.6, -0.02, wz1), GLASS);
      bx(GN, a, -0.04, wz1, wz1 + 0.12, 1.5, 0.12, TRIM); bx(GN, a, -0.04, wz0 - 0.08, wz0, 1.5, 0.12, TRIM);
      bx(GN, a, -0.04, wz0, wz1, 0.06, 0.1, TRIM);
      [-1, 1].forEach(function (sg) { bx(GN, a + sg * 1.0, -0.06, wz0, wz1, 0.62, 0.06, mul(TRIM, 0.85)); });
      // バルコニー
      bx(GN, a, -0.38, wz0 - 0.18, wz0 - 0.04, 1.9, 0.76, IRON);
      beam(GN, P(a - 0.95, -0.74, wz0 + 0.86), P(a + 0.95, -0.74, wz0 + 0.86), 0.025, IRON);
      [-0.95, 0.95].forEach(function (e) { beam(GN, P(a + e, -0.74, wz0 + 0.86), P(a + e, -0.02, wz0 + 0.86), 0.025, IRON); });
      for (var e = -0.9; e <= 0.91; e += 0.3) beam(GN, P(a + e, -0.74, wz0 - 0.04), P(a + e, -0.74, wz0 + 0.86), 0.012, IRON);
      for (e = -0.75; e <= 0.76; e += 0.5) { cyl(GN, P(a + e, -0.55, 0)[0], P(a + e, -0.55, 0)[1], wz0 - 0.04, wz0 + 0.22, 0.12, 0.15, 5, col('#b5603a'), false); bush(GL, P(a + e, -0.55, 0)[0], P(a + e, -0.55, 0)[1], wz0 + 0.18, 0.24, 0.42, col(FL[Math.floor(R() * FL.length)])); }
      // 下に たれる花
      for (e = -0.8; e <= 0.81; e += 0.4) bush(GL, P(a + e, -0.8, 0)[0], P(a + e, -0.8, 0)[1], wz0 - 0.55, 0.2, 0.5, col(FL[0]));
    });
    // 裏と横の窓(よろい戸つき。裏から見ても 町の家に見えるように)
    function wallWin(a, b, Rx, Ry, wz0, wh, ww) {
      var p = P(a, b, 0), fx = Ry, fy = -Rx, hw = ww / 2;
      GG.q([p[0] - Rx * hw + fx * 0.02, p[1] - Ry * hw + fy * 0.02, wz0], [p[0] + Rx * hw + fx * 0.02, p[1] + Ry * hw + fy * 0.02, wz0], [p[0] + Rx * hw + fx * 0.02, p[1] + Ry * hw + fy * 0.02, wz0 + wh], [p[0] - Rx * hw + fx * 0.02, p[1] - Ry * hw + fy * 0.02, wz0 + wh], GLASS);
      var wux = Rx, wuy = Ry;
      boxU(GN, p[0] + fx * 0.05, p[1] + fy * 0.05, wz0 - 0.1, wz0, ww + 0.3, 0.14, wux, wuy, TRIM);
      boxU(GN, p[0] + fx * 0.05, p[1] + fy * 0.05, wz0 + wh, wz0 + wh + 0.1, ww + 0.3, 0.12, wux, wuy, TRIM);
      [-1, 1].forEach(function (sg) { var o = (hw + 0.3) * sg; boxU(GN, p[0] + Rx * o + fx * 0.05, p[1] + Ry * o + fy * 0.05, wz0, wz0 + wh, 0.55, 0.05, wux, wuy, mul(TRIM, 0.85)); });
    }
    [-3.3, 0, 3.3].forEach(function (a) { wallWin(a, SD, -ux, -uy, z0 + H1 + 0.85, 1.7, 1.1); if (a !== 0) wallWin(a, SD, -ux, -uy, z0 + 1.3, 1.6, 1.0); });
    [3, 7].forEach(function (b) { wallWin(-SW / 2, b, -vx, -vy, z0 + H1 + 0.85, 1.7, 1.1); wallWin(SW / 2, b, vx, vy, z0 + H1 + 0.85, 1.7, 1.1); });
    // 屋根
    if (sp['屋根'] === '瓦') {
      var ez = z0 + H2 + 0.2, rh = 2.1, ea = SW / 2 + 0.5, eb0 = -0.5, eb1 = SD + 0.5, rr = Math.min(SW, SD) / 2 + 0.5, mb = SD / 2;
      var A = P(-ea, eb0, ez), B = P(ea, eb0, ez), Cc = P(ea, eb1, ez), D = P(-ea, eb1, ez), R1 = P(-ea + rr, mb, ez + rh), R2 = P(ea - rr, mb, ez + rh), ref = P(0, mb, ez);
      var RO = col('#b8562f');
      function roofFace(a, b, c, d) {      // 瓦の段(すじ)
        var N = 6;
        for (var k = 0; k < N; k++) {
          var f0 = k / N, f1 = (k + 1) / N;
          var p0 = [a[0] + (d[0] - a[0]) * f0, a[1] + (d[1] - a[1]) * f0, a[2] + (d[2] - a[2]) * f0], p1 = [b[0] + (c[0] - b[0]) * f0, b[1] + (c[1] - b[1]) * f0, b[2] + (c[2] - b[2]) * f0];
          var p2 = [b[0] + (c[0] - b[0]) * f1, b[1] + (c[1] - b[1]) * f1, b[2] + (c[2] - b[2]) * f1], p3 = [a[0] + (d[0] - a[0]) * f1, a[1] + (d[1] - a[1]) * f1, a[2] + (d[2] - a[2]) * f1];
          GF.qo(p0, p1, p2, p3, ref, mul(RO, k % 2 ? 0.92 : 1.04));
        }
      }
      roofFace(A, B, R2, R1); roofFace(Cc, D, R1, R2);
      roofFace(B, Cc, R2, R2); roofFace(D, A, R1, R1);
      // 軒の裏
      GF.q(D, Cc, B, A, mul(WALL, 0.8));
    } else {
      // 平らな屋根: 手すり壁と 屋上の鉢植え・つる棚
      var zr = z0 + H2 + 0.22;
      bx(GF, 0, -0.08, zr, zr + 0.7, SW + 0.36, 0.2, WALL); bx(GF, 0, SD + 0.08, zr, zr + 0.7, SW + 0.36, 0.2, WALL);
      bx(GF, -SW / 2 - 0.08, SD / 2, zr, zr + 0.7, 0.2, SD + 0.36, WALL); bx(GF, SW / 2 + 0.08, SD / 2, zr, zr + 0.7, 0.2, SD + 0.36, WALL);
      bx(GN, 0, -0.08, zr + 0.7, zr + 0.82, SW + 0.5, 0.32, TRIM);
      for (var pa = -4; pa <= 4; pa += 2) { cyl(GN, P(pa, 0.6, 0)[0], P(pa, 0.6, 0)[1], zr, zr + 0.4, 0.22, 0.28, 5, col('#b5603a'), false); bush(GL, P(pa, 0.6, 0)[0], P(pa, 0.6, 0)[1], zr + 0.35, 0.4, 0.6, col(FL[Math.floor(R() * FL.length)])); }
      [[-3.5, 3], [3.5, 3], [-3.5, 7], [3.5, 7]].forEach(function (q) { var p = P(q[0], q[1], 0); cyl(GN, p[0], p[1], zr, zr + 2.3, 0.07, 0.07, 5, WOOD, false); });
      [3, 7].forEach(function (b) { beam(GN, P(-3.7, b, zr + 2.3), P(3.7, b, zr + 2.3), 0.07, WOOD); });
      for (var pb = 3; pb <= 7; pb += 0.8) beam(GN, P(-3.7, pb, zr + 2.38), P(3.7, pb, zr + 2.38), 0.04, WOOD);
      for (pb = 3; pb <= 7.01; pb += 0.6) for (var qa = -3.4; qa <= 3.4; qa += 0.85) bush(GL, P(qa, pb, 0)[0], P(qa, pb, 0)[1], zr + 2.15, 0.42, 0.42, col(R() < 0.6 ? '#c2185b' : '#e91e63'));
    }
    // 日よけ(しま)
    var Z1 = z0 + 3.55, Z2 = z0 + 2.85, NB = 12, aw0 = -SW / 2 + 0.25, aw1 = SW / 2 - 0.25, bo = -1.7;
    for (k = 0; k < NB; k++) {
      var a0 = aw0 + (aw1 - aw0) * k / NB, a1 = aw0 + (aw1 - aw0) * (k + 1) / NB, cl = col(AW[k % AW.length]);
      GF.q2(P(a0, 0, Z1), P(a1, 0, Z1), P(a1, bo, Z2), P(a0, bo, Z2), cl);
      GF.q2(P(a0, bo, Z2), P(a1, bo, Z2), P(a1, bo, Z2 - 0.3), P(a0, bo, Z2 - 0.3), mul(cl, 0.9));
    }
    // 看板
    var sg = cellUV(0, idx * 104, 768, 104);
    bx(GF, 0, -0.1, z0 + 3.62, z0 + 4.58, 5.5, 0.14, mul(TRIM, 0.8));
    var pc = P(0, -0.18, 0); plate(GS, pc[0], pc[1], z0 + 3.67, 5.3, 0.86, ux, uy, sg);
    // つるし看板(丸)
    var bz = z0 + H1 + 0.95, bl = P(SW / 2 - 0.55, -0.02, bz + 0.62), bk = P(SW / 2 - 0.55, -1.25, bz + 0.62);
    beam(GN, bl, bk, 0.035, IRON);
    var bc = P(SW / 2 - 0.55, -0.8, 0), bsg = cellUV(792, idx * 104 + 4, 96, 96);
    plate(GS, bc[0], bc[1], bz - 0.38, 0.86, 0.86, vx, vy, bsg, 0.015);
    plate(GS, bc[0], bc[1], bz - 0.38, 0.86, 0.86, -vx, -vy, [bsg[1], bsg[0], bsg[3], bsg[2]], 0.015);

    // ショーウインドウの中: 見本の絵 + 台 + 花束
    INSIDE = true;
    var smp = sp['見本'];
    [[-3.3, smp[0]], [3.3, smp[1 % smp.length]]].forEach(function (q, wi) {
      var a = q[0], pc2 = P(a, 0.62, 0);
      plate(GP, pc2[0], pc2[1], z0 + 0.82, 1.3, 2.31, ux, uy, posterUV(q[1]));
      bx(GN, a, 0.75, z0, z0 + 0.74, 2.7, 0.8, col('#f4efe6'));
      [-0.95, 0.95].forEach(function (e) { var p = P(a + e, 0.65, 0); bouquet(GN, GL, p[0], p[1], z0 + 0.74, 1.15, null, FL, TRIM); });
    });
    // お店の中: カウンター・まん中の台・左右の段の棚・奥の壁の見本・つり下げの明かり
    bx(GN, 0, SD - 2.2, z0, z0 + 1.0, 4.6, 0.8, WOOD); bx(GN, 0, SD - 2.2, z0 + 1.0, z0 + 1.08, 4.8, 0.95, mul(WOOD, 1.35));
    var cp = P(1.6, SD - 2.2, 0); bouquet(GN, GL, cp[0], cp[1], z0 + 1.08, 1.0, null, FL, TRIM);
    bx(GN, -1.4, SD - 2.15, z0 + 1.08, z0 + 1.3, 0.6, 0.35, col('#fbf6ee'));
    bx(GN, 0, SD - 0.65, z0, z0 + 0.9, 6.0, 0.6, mul(WOOD, 0.9));
    for (var e = -2.6; e <= 2.61; e += 0.65) { var p3 = P(e, SD - 0.65, 0); bouquet(GN, GL, p3[0], p3[1], z0 + 0.9, 1.0, null, FL, TRIM); }
    bx(GN, 0, 4.6, z0, z0 + 0.8, 2.2, 1.2, mul(WOOD, 1.15));
    [-0.65, 0, 0.65].forEach(function (e) { var p = P(e, 4.6, 0); bouquet(GN, GL, p[0], p[1], z0 + 0.8, 1.2, null, FL, TRIM); });
    [-1, 1].forEach(function (sg2) {
      var a = sg2 * (SW / 2 - 0.95);
      for (var st = 0; st < 3; st++) {
        var aa = a - sg2 * st * 0.3 + sg2 * 0.3;
        bx(GN, aa, (1.4 + SD - 3.0) / 2, z0, z0 + 0.35 * (st + 1), 0.45, SD - 4.4, mul(WOOD, 1.1 - st * 0.08));
        for (var bb = 1.8; bb < SD - 3.2; bb += 0.8) { var p = P(aa, bb, 0); cyl(GN, p[0], p[1], z0 + 0.35 * (st + 1), z0 + 0.35 * (st + 1) + 0.3, 0.14, 0.17, 5, col('#9aa3a8'), false); bush(GL, p[0], p[1], z0 + 0.35 * (st + 1) + 0.22, 0.24, 0.5, col(FL[Math.floor(R() * FL.length)])); }
      }
    });
    var n = smp.length;
    smp.forEach(function (key, si) { var a = (si - (n - 1) / 2) * 1.6, p = P(a, SD - Wt - 0.09, 0); bx(GN, a, SD - Wt - 0.02, z0 + 1.48, z0 + 1.48 + 2.15, 1.32, 0.04, col('#d8b46a')); plate(GP, p[0], p[1], z0 + 1.58, 1.1, 1.95, ux, uy, posterUV(key), 0.0); });
    GN.q(P(-SW / 2, 0.3, z0 + H1 - 0.12), P(-SW / 2, SD - 0.3, z0 + H1 - 0.12), P(SW / 2, SD - 0.3, z0 + H1 - 0.12), P(SW / 2, 0.3, z0 + H1 - 0.12), mul(WALL, 0.92));     // 天井
    [[-2, 3.2], [2, 3.2], [0, 6.2]].forEach(function (q) { var p = P(q[0], q[1], 0); beam(GN, [p[0], p[1], z0 + H1 - 0.12], [p[0], p[1], z0 + 3.5], 0.012, IRON); ball(GG, p[0], p[1], z0 + 3.35, 0.2, 0.2, col('#f7e2b5'), true); });
    INSIDE = false;
    S.lightIn = S.lightIn || []; S.lightIn.push(P(0, SD / 2, z0 + 2.2));

    // 外: 窓の前の 段の花台(バケツの花)
    [-3.3, 3.3].forEach(function (a) {
      for (var st = 0; st < 3; st++) {
        var b = -1.25 + st * 0.3; bx(GN, a, b, zf - 0.1, zf + 0.25 + st * 0.28, 2.5, 0.32, mul(WOOD, 1.2 - st * 0.07));
        for (var e = -1.0; e <= 1.01; e += 0.5) { var p = P(a + e, b, 0); cyl(GN, p[0], p[1], zf + 0.25 + st * 0.28, zf + 0.5 + st * 0.28, 0.12, 0.14, 5, col('#a4adb3'), false); bush(GL, p[0], p[1], zf + 0.45 + st * 0.28, 0.22, 0.48, col(FL[Math.floor(R() * FL.length)])); }
      }
      var pc3 = P(a, -0.95, 0); obR(pc3[0], pc3[1], ux, uy, 1.4, 0.65);
    });
    // 店ごとの 外の飾り(戸口の両わき・角)
    deco(sp, P, bx, z0, zf, FL, TRIM, WOOD, IRON, ux, uy);
  }

  function deco(sp, P, bx, z0, zf, FL, TRIM, WOOD, IRON, ux, uy) {
    var kind = sp['外の飾り'], c2 = [-5.15, 5.15];
    function at2(a, b) { var p = P(a, b, 0); return p; }
    if (kind === 'もみの木') {
      c2.forEach(function (a) { var p = at2(a, -0.85); cyl(GN, p[0], p[1], zf, zf + 0.5, 0.32, 0.38, 6, col('#7a3b22'), true); [[0.5, 0.75, 1.0], [1.2, 0.6, 0.9], [1.85, 0.42, 0.75]].forEach(function (q) { cyl(GN, p[0], p[1], zf + q[0], zf + q[0] + q[2], q[1], 0.03, 8, col('#1f5a3a'), false); }); for (var k = 0; k < 9; k++) { var aa = k * 2.4, h = 0.6 + (k % 4) * 0.42, rr = 0.6 - (h - 0.5) * 0.22; ball(GN, p[0] + Math.cos(aa) * rr, p[1] + Math.sin(aa) * rr, zf + h, 0.07, 0.07, col(k % 2 ? '#c8202c' : '#e0b040')); } cyl(GN, p[0], p[1], zf + 2.6, zf + 2.85, 0.12, 0.0, 5, col('#ffd84a'), false); obC(p[0], p[1], 0.75); });
      // 戸口の上のリース
      var w = at2(0, -0.14); for (var k = 0; k < 14; k++) { var aa = k / 14 * Math.PI * 2; bush(GL, w[0] + ux * Math.cos(aa) * 0.42, w[1] + uy * Math.cos(aa) * 0.42, z0 + 2.45 + Math.sin(aa) * 0.42, 0.16, 0.26, col(k % 4 === 0 ? '#c8202c' : '#2f6b3a')); }
    } else if (kind === '椿') {          // 冬: 戸口の両わきに 椿の鉢
      c2.forEach(function (a) { var p = at2(a, -0.85); cyl(GN, p[0], p[1], zf, zf + 0.5, 0.34, 0.4, 8, col('#e9e2d2'), true); bush(GL, p[0], p[1], zf + 0.45, 0.55, 1.15, col('#2f5f3c')); for (var k = 0; k < 9; k++) { var aa = k * 2.4; bush(GL, p[0] + Math.cos(aa) * 0.42, p[1] + Math.sin(aa) * 0.42, zf + 0.7 + (k % 4) * 0.22, 0.13, 0.2, col(k % 3 ? '#c8324a' : '#f4f1ea')); } obC(p[0], p[1], 0.5); });
    } else if (kind === '風船') {
      c2.forEach(function (a, ai) { var p = at2(a, -0.9); cyl(GN, p[0], p[1], zf, zf + 0.25, 0.25, 0.25, 6, col('#577590'), true); for (var k = 0; k < 5; k++) { var aa = k * 1.3 + ai, bxp = p[0] + Math.cos(aa) * 0.45, byp = p[1] + Math.sin(aa) * 0.45, bz = zf + 2.4 + (k % 3) * 0.35; beam(GN, [p[0], p[1], zf + 0.25], [bxp, byp, bz - 0.3], 0.008, col('#eeeeee')); ball(GN, bxp, byp, bz, 0.28, 0.34, col(FL[k % FL.length]), true); cyl(GN, bxp, byp, bz - 0.38, bz - 0.33, 0.03, 0.05, 5, mul(col(FL[k % FL.length]), 0.8), false); } obC(p[0], p[1], 0.5); });
    } else if (kind === 'ハート') {
      c2.forEach(function (a) { var p = at2(a, -0.75); bx(GN, a, -0.75, zf, zf + 0.3, 0.9, 0.5, col('#f4efe6')); for (var k = 0; k < 26; k++) { var th = k / 26 * Math.PI * 2, hx = 16 * Math.pow(Math.sin(th), 3) / 16 * 0.62, hz = (13 * Math.cos(th) - 5 * Math.cos(2 * th) - 2 * Math.cos(3 * th) - Math.cos(4 * th)) / 16 * 0.62; bush(GL, p[0] + ux * hx, p[1] + uy * hx, zf + 1.35 + hz - 0.1, 0.15, 0.24, col(k % 3 ? '#e75480' : '#ff9eb5')); } obC(p[0], p[1], 0.6); });
    } else if (kind === '白いアーチ') {
      var A0 = -1.45, A1 = 1.45;
      [A0, A1].forEach(function (a) { var p = at2(a, -0.5); cyl(GN, p[0], p[1], zf, z0 + 2.9, 0.08, 0.08, 6, col('#f8f6f0'), false); obC(p[0], p[1], 0.25); });
      for (var k = 0; k <= 18; k++) { var th = Math.PI * k / 18, a = Math.cos(th) * 1.45, z = z0 + 2.9 + Math.sin(th) * 0.9, p = at2(a, -0.5); bush(GL, p[0], p[1], z - 0.2, 0.22, 0.36, col(k % 3 ? '#ffffff' : '#cfe3c4')); }
      for (k = 0; k < 10; k++) { var p2 = at2(k < 5 ? A0 : A1, -0.5); bush(GL, p2[0], p2[1], zf + 0.3 + (k % 5) * 0.55, 0.2, 0.45, col(k % 2 ? '#ffffff' : '#e8dcc4')); }
      c2.forEach(function (a) { var p = at2(a, -0.8); cyl(GN, p[0], p[1], zf, zf + 0.7, 0.3, 0.36, 8, col('#f4f1ea'), true); bush(GL, p[0], p[1], zf + 0.65, 0.42, 0.6, col('#ffffff')); obC(p[0], p[1], 0.45); });
    } else if (kind === 'バラのつる') {
      [-5.15, -1.5, 1.5, 5.15].forEach(function (a) { for (var k = 0; k < 9; k++) { var p = at2(a, -0.32); bush(GL, p[0], p[1], zf + 0.2 + k * 0.42, 0.24, 0.45, col(k % 3 ? FL[k % FL.length] : '#2f6b3a')); } });
      for (var e = -5.2; e <= 5.2; e += 0.45) { var p = at2(e, -0.3); bush(GL, p[0], p[1], z0 + H1 - 0.15, 0.24, 0.4, col(FL[Math.floor(R() * FL.length)])); }
    } else if (kind === 'ひまわり') {
      c2.forEach(function (a) { bx(GN, a, -0.8, zf, zf + 0.45, 1.0, 0.7, mul(TRIM, 0.9)); for (var k = 0; k < 4; k++) { var p = at2(a + (k % 2 - 0.5) * 0.45, -0.8 + (k > 1 ? 0.18 : -0.18)), h = 1.5 + k * 0.22; cyl(GN, p[0], p[1], zf + 0.4, zf + h, 0.03, 0.025, 4, col('#4f7a2a'), false); var fz = zf + h; cyl(GN, p[0], p[1], fz, fz + 0.05, 0.32, 0.32, 10, col('#f9c80e'), true); cyl(GN, p[0], p[1], fz + 0.05, fz + 0.09, 0.13, 0.13, 8, col('#6b4423'), true); } var pc = at2(a, -0.8); obR(pc[0], pc[1], ux, uy, 0.6, 0.45); });
    } else if (kind === 'もみじ') {
      var p = at2(5.15, -0.9); cyl(GN, p[0], p[1], zf, zf + 1.6, 0.1, 0.07, 6, col('#5a3a28'), false);
      [[0, 0, 2.2, 0.9], [0.4, 0.2, 1.9, 0.6], [-0.35, -0.2, 2.0, 0.65]].forEach(function (q, qi) { ball(GN, p[0] + q[0], p[1] + q[1], zf + q[2], q[3], q[3] * 0.7, col(['#c4572a', '#d1495b', '#edae49'][qi])); });
      obC(p[0], p[1], 0.5);
      var pl = at2(-5.15, -0.85); bx(GN, -5.15, -0.85, zf, zf + 0.55, 0.8, 0.8, col('#3d3a36')); bush(GL, pl[0], pl[1], zf + 0.5, 0.4, 0.55, col('#edae49')); obC(pl[0], pl[1], 0.55);
      // のれん
      for (var k = 0; k < 3; k++) { var a0 = -1.0 + k * 0.68, a1 = a0 + 0.62; GN.q2(P(a0, -0.2, z0 + 3.05), P(a1, -0.2, z0 + 3.05), P(a1, -0.2, z0 + 2.15), P(a0, -0.2, z0 + 2.15), col('#2b3a5c')); }
      bx(GN, 0, -0.2, z0 + 3.05, z0 + 3.12, 2.2, 0.06, col('#5a3a28'));
    } else if (kind === 'ラベンダー') {
      for (var e = -5.2; e <= 5.21; e += 0.52) { if (Math.abs(e) < 1.4 || (Math.abs(e) > 1.9 && Math.abs(e) < 4.7)) continue; var p2 = at2(e, -0.6); cyl(GN, p2[0], p2[1], zf, zf + 0.35, 0.18, 0.22, 5, col('#b5603a'), false); bush(GL, p2[0], p2[1], zf + 0.3, 0.2, 0.62, col(FL[Math.floor(R() * FL.length)])); obC(p2[0], p2[1], 0.28); }
    }
  }

  // ---------- 通りのまん中(花壇・木・街灯・ベンチ)とお店の間の庭 ----------
  function lamp(x, y, z, ux, uy, two) {
    var IRON = col('#25262a');
    boxU(GF, x, y, z, z + 0.45, 0.42, 0.42, ux, uy, IRON);
    cyl(GF, x, y, z + 0.45, z + 3.6, 0.09, 0.06, 6, IRON, false);
    ball(GF, x, y, z + 3.62, 0.1, 0.1, IRON);
    var arms = two ? [-1, 1] : [1];
    arms.forEach(function (sg) {
      var lx = x + ux * 0.62 * sg, ly = y + uy * 0.62 * sg;
      beam(GF, [x, y, z + 3.35], [lx, ly, z + 3.45], 0.03, IRON);
      cyl(GG, lx, ly, z + 2.85, z + 3.32, 0.12, 0.2, 6, col('#f3e1b0'), false);
      cyl(GF, lx, ly, z + 3.32, z + 3.5, 0.24, 0.02, 6, IRON, false);
      HALO.push([lx, ly, z + 3.08]);
    });
    POOL.push([x, y, z]);
    obC(x, y, 0.35);
  }
  function bench(x, y, z, fx, fy) {      // f = 座った人が見る向き
    var ux = -fy, uy = fx, W = col('#8a5a35'), I = col('#2a2a2c');
    boxU(GN, x, y, z + 0.42, z + 0.48, 1.7, 0.46, ux, uy, W);
    var bxx = x - fx * 0.24, byy = y - fy * 0.24; boxU(GN, bxx, byy, z + 0.55, z + 0.95, 1.7, 0.06, ux, uy, W);
    [-0.75, 0.75].forEach(function (e) { boxU(GN, x + ux * e, y + uy * e, z, z + 0.45, 0.07, 0.46, ux, uy, I); beam(GN, [x + ux * e - fx * 0.24, y + uy * e - fy * 0.24, z + 0.45], [x + ux * e - fx * 0.26, y + uy * e - fy * 0.26, z + 0.96], 0.03, I); });
    obR(x, y, ux, uy, 0.95, 0.35);
  }
  function tree(kind, x, y, z, s) {
    s = s || 1;
    if (kind === 'olive') { cyl(GN, x, y, z, z + 1.5 * s, 0.16 * s, 0.1 * s, 5, col('#6f5d4a'), false); [[0, 0, 2.1, 0.8], [0.55, 0.3, 1.9, 0.6], [-0.5, -0.25, 1.95, 0.62], [0.2, -0.5, 2.2, 0.5], [-0.3, 0.45, 2.3, 0.5]].forEach(function (q) { ball(GF, x + q[0] * s, y + q[1] * s, z + q[2] * s, q[3] * s, q[3] * 0.62 * s, jit(col('#8fa07a'), 0.15)); }); }
    else if (kind === 'orange') { cyl(GN, x, y, z, z + 1.2 * s, 0.11 * s, 0.08 * s, 5, col('#5d4a3a'), false); [[0, 0, 1.95, 0.7], [0.45, 0.2, 1.75, 0.55], [-0.4, 0.25, 1.8, 0.55], [0.1, -0.45, 1.75, 0.55], [0, 0.1, 2.35, 0.45]].forEach(function (q) { ball(GF, x + q[0] * s, y + q[1] * s, z + q[2] * s, q[3] * s, q[3] * 0.85 * s, jit(col('#2f6b34'), 0.2)); }); for (var k = 0; k < 9; k++) { var a = k * 2.3, e = 0.3 + (k % 3) * 0.25; ball(GN, x + Math.cos(a) * 0.85 * s, y + Math.sin(a) * 0.85 * s, z + (1.45 + e) * s, 0.08 * s, 0.08 * s, col(k % 4 ? '#f28c28' : '#ffd23f')); } }
    else if (kind === 'cypress') { cyl(GN, x, y, z, z + 0.6, 0.12 * s, 0.1 * s, 5, col('#5a4a3a'), false); cyl(GF, x, y, z + 0.4, z + 7.5 * s, 0.85 * s, 0.05, 8, col('#2c4a34'), false); }
    obC(x, y, kind === 'cypress' ? 0.5 * s : 0.3 * s);
  }
  function buildStreet() {
    var Ls = LN.len, arches = CFG['場所']['アーチ'];
    var BED = [['#e75480', '#ff9eb5', '#ffffff'], ['#f9c80e', '#f86624', '#ffe066'], ['#9b7fd4', '#b8a1e8', '#ffffff'], ['#d62839', '#ffffff', '#ff6b6b'], ['#ff9eb5', '#9b7fd4', '#ffe066', '#ffffff']];
    var bedN = 0, ST = col('#d8cbb2'), SOIL = col('#5a4030');
    for (var t0 = 9; t0 < Ls - 10; t0 += 10) {
      var t1 = t0 + 7, mid = (t0 + t1) / 2;
      if (arches.some(function (a) { return Math.abs(a - mid) < 6; })) continue;
      var A = at(mid), zz = -1e9; for (var tt = t0; tt <= t1; tt += 1.75) { var q = at(tt); zz = Math.max(zz, hT(q.x, q.y)); }
      var zt = zz + 0.55;
      boxU(GF, A.x, A.y, hT(A.x, A.y) - 0.5, zt, 1.9, 7, A.nx, A.ny, ST, true);
      boxU(GF, A.x, A.y, zt, zt + 0.08, 2.05, 7.15, A.nx, A.ny, mul(ST, 1.08));
      boxU(GN, A.x, A.y, zt + 0.02, zt + 0.1, 1.6, 6.7, A.nx, A.ny, SOIL);
      obR(A.x, A.y, A.nx, A.ny, 1.15, 3.75);
      var cols = BED[bedN % BED.length], step = KARUI ? 0.75 : 0.52;
      var hasTree = bedN % 2 === 0;
      for (var tt2 = t0 + 0.35; tt2 < t1 - 0.2; tt2 += step) for (var s = -0.55; s <= 0.56; s += 0.55) {
        var q2 = at(tt2); if (hasTree && Math.abs(tt2 - mid) < 1.0 && Math.abs(s) < 0.3) continue;
        bush(GL, q2.x + q2.nx * s, q2.y + q2.ny * s, zt + 0.06, 0.34, 0.5, col(cols[Math.floor(((tt2 - t0) / step + (s + 1) * 2)) % cols.length]));
      }
      if (hasTree) tree(bedN % 4 === 0 ? 'olive' : 'orange', A.x, A.y, zt, 1.0);
      // ベンチ(花壇の両わき・お店の方を向く)
      if (bedN % 2 === 1) [-1, 1].forEach(function (sg) { var b = at(mid); bench(b.x + b.nx * sg * 1.55, b.y + b.ny * sg * 1.55, hT(b.x + b.nx * sg * 1.55, b.y + b.ny * sg * 1.55) + 0.1, b.nx * sg, b.ny * sg); });
      // 街灯(花壇と花壇の間)
      var L1 = at(t1 + 1.5); lamp(L1.x, L1.y, hT(L1.x, L1.y) + 0.1, L1.nx, L1.ny, true);
      bedN++;
    }
    // お店とお店の間の 小さな庭(つる棚とベンチ・鉢植え)
    var shopsT = CFG['お店'].map(function (sp) { return sp['場所'][0]; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).sort(function (a, b) { return a - b; });
    for (var i = 1; i < shopsT.length; i++) {
      var tm = (shopsT[i - 1] + shopsT[i]) / 2;
      [-1, 1].forEach(function (side) { garden(tm, side); });
    }
    // 両はしの 糸杉
    [[2, 9.5], [Ls - 2, 9.5], [12, 9.8], [Ls - 12, 9.8]].forEach(function (q) { [-1, 1].forEach(function (sg) { var A = at(q[0]), x = A.x + A.nx * sg * q[1], y = A.y + A.ny * sg * q[1]; tree('cypress', x, y, hT(x, y), 0.9); }); });
  }
  function garden(t, side) {
    var A = at(t), ux = A.tx, uy = A.ty, vx = A.nx * side, vy = A.ny * side;
    function P(a, b) { return [A.x + vx * (HALF + b) + ux * a, A.y + vy * (HALF + b) + uy * a]; }
    var W = col('#7a5636'), z = hT(P(0, 2.5)[0], P(0, 2.5)[1]);
    // 石の低い へり
    var e = P(0, 2.7); boxU(GF, e[0], e[1], z - 0.3, z + 0.12, 7, 6.2, ux, uy, col('#e9dfcc'));
    [[-1.7, 1.2], [1.7, 1.2], [-1.7, 4.2], [1.7, 4.2]].forEach(function (q) { var p = P(q[0], q[1]); cyl(GN, p[0], p[1], z, z + 2.6, 0.08, 0.08, 5, W, false); obC(p[0], p[1], 0.22); });
    [1.2, 4.2].forEach(function (b) { var p0 = P(-2.0, b), p1 = P(2.0, b); beam(GN, [p0[0], p0[1], z + 2.6], [p1[0], p1[1], z + 2.6], 0.07, W); });
    for (var a = -1.8; a <= 1.81; a += 0.6) { var p0 = P(a, 0.9), p1 = P(a, 4.5); beam(GN, [p0[0], p0[1], z + 2.68], [p1[0], p1[1], z + 2.68], 0.04, W); }
    var bg = ['#c2185b', '#e91e63', '#ad1457', '#ff4f9a'];
    for (var b = 1.0; b <= 4.41; b += 0.55) for (a = -1.8; a <= 1.81; a += 0.6) { var p = P(a + (R() - 0.5) * 0.2, b); bush(GL, p[0], p[1], z + 2.45, 0.42, 0.42, col(bg[Math.floor(R() * 4)])); }
    for (var k = 0; k < 6; k++) { var pp = P(k < 3 ? -1.7 : 1.7, k % 3 === 0 ? 1.2 : 4.2); bush(GL, pp[0] + (R() - 0.5) * 0.2, pp[1], z + 0.3 + (k % 3) * 0.75, 0.25, 0.7, col(bg[k % 4])); }
    var bc = P(0, 3.9); bench(bc[0], bc[1], z + 0.1, -vx, -vy);
    [[-2.9, 0.9], [2.9, 0.9], [-2.9, 4.6], [2.9, 4.6]].forEach(function (q, qi) { var p = P(q[0], q[1]); cyl(GN, p[0], p[1], z, z + 0.55, 0.28, 0.36, 7, col('#b8643a'), true); bush(GL, p[0], p[1], z + 0.5, 0.42, 0.65, col(['#d0413a', '#f9c80e', '#9b7fd4', '#ffffff'][qi])); obC(p[0], p[1], 0.42); });
    var tc = P(0, 5.6); tree('olive', tc[0], tc[1], hT(tc[0], tc[1]), 0.9);
  }

  // ---------- 花のアーチ(3つ。北と南は 看板つき) ----------
  function buildArches() {
    var arches = CFG['場所']['アーチ'], ST = col('#efe6d4'), IRON = col('#2b2a2e');
    arches.forEach(function (t, ai) {
      var A = at(t), hw = 7.3, zl = hT(A.x - A.nx * hw, A.y - A.ny * hw), zr = hT(A.x + A.nx * hw, A.y + A.ny * hw), zb = Math.max(zl, zr) + 4.7;
      [-1, 1].forEach(function (sg) {
        var x = A.x + A.nx * hw * sg, y = A.y + A.ny * hw * sg, z = hT(x, y);
        boxU(GF, x, y, z - 0.3, zb, 0.75, 0.75, A.nx, A.ny, ST); boxU(GF, x, y, zb, zb + 0.3, 1.0, 1.0, A.nx, A.ny, mul(ST, 0.95));
        boxU(GF, x, y, z - 0.3, z + 0.6, 1.0, 1.0, A.nx, A.ny, mul(ST, 0.9));
        obR(x, y, A.nx, A.ny, 0.6, 0.6);
        // 柱を のぼる花
        for (var k = 0; k < 10; k++) bush(GL, x + A.tx * 0.42 * (k % 2 ? 1 : -1), y + A.ty * 0.42 * (k % 2 ? 1 : -1), z + 0.5 + k * 0.42, 0.28, 0.45, col(k % 3 === 2 ? '#2f6b3a' : (ai === 1 ? '#ffffff' : '#ff6f9a')));
      });
      var N = 28, pts = [];
      for (var k = 0; k <= N; k++) { var s = -hw + 2 * hw * k / N, z = zb + 0.3 + 2.3 * Math.sqrt(Math.max(0, 1 - Math.pow(s / hw, 2))); pts.push([A.x + A.nx * s, A.y + A.ny * s, z]); }
      [-0.22, 0.22].forEach(function (o) { for (var k = 1; k < pts.length; k++) beam(GF, [pts[k - 1][0] + A.tx * o, pts[k - 1][1] + A.ty * o, pts[k - 1][2]], [pts[k][0] + A.tx * o, pts[k][1] + A.ty * o, pts[k][2]], 0.04, IRON); });
      var AC = [['#ff6f9a', '#ffffff', '#ffb3c7', '#d62839'], ['#ffffff', '#cfe3c4', '#f3efe2', '#ffe066'], ['#9b7fd4', '#ff6f9a', '#ffffff', '#f9c80e']][ai % 3];
      for (k = 0; k < pts.length; k++) for (var j = 0; j < 2; j++) bush(GL, pts[k][0] + A.tx * (j - 0.5) * 0.35, pts[k][1] + A.ty * (j - 0.5) * 0.35, pts[k][2] - 0.3, 0.34, 0.6, col(AC[(k + j * 2) % AC.length]));
      // つり下げの花かご
      [-4.2, 4.2].forEach(function (s) { var x = A.x + A.nx * s, y = A.y + A.ny * s, top = zb + 0.3 + 2.3 * Math.sqrt(1 - Math.pow(s / hw, 2)); beam(GN, [x, y, top], [x, y, top - 1.1], 0.01, IRON); cyl(GN, x, y, top - 1.45, top - 1.1, 0.12, 0.28, 7, col('#6a4a30'), true); bush(GL, x, y, top - 1.6, 0.36, 0.62, col(AC[0])); });
      // 看板(北は 北向き・南は 南向き)
      if (ai === 0 || ai === arches.length - 1) {
        var face = ai === 0 ? -1 : 1, Rx = A.nx * -face, Ry = A.ny * -face;     // 北向きなら 見る人の右は 西
        if (ai === 0) { Rx = -A.nx; Ry = -A.ny; } else { Rx = A.nx; Ry = A.ny; }
        var sz = zb + 0.5, ox = A.tx * (ai === 0 ? -0.06 : 0.06), oy = A.ty * (ai === 0 ? -0.06 : 0.06);
        boxU(GF, A.x, A.y, sz - 0.08, sz + 0.92, 6.3, 0.1, A.nx, A.ny, col('#1d3f2a'));
        plate(GS, A.x + ox, A.y + oy, sz - 0.02, 6.1, 0.82, Rx, Ry, cellUV(0, 832, 1024, 96));
        plate(GS, A.x - ox, A.y - oy, sz - 0.02, 6.1, 0.82, -Rx, -Ry, cellUV(0, 832, 1024, 96));
        [-2.6, 2.6].forEach(function (s) { var x = A.x + A.nx * s, y = A.y + A.ny * s, top = zb + 0.3 + 2.3 * Math.sqrt(1 - Math.pow(s / hw, 2)); beam(GN, [x, y, sz + 0.92], [x, y, top], 0.015, IRON); });
      }
    });
  }

  // ---------- 北の広場(花時計) ----------
  var CLOCK = null;
  function buildPlaza() {
    var PL = CFG['場所']['北の広場'], cx = PL.c[0], cy = PL.c[1], r = PL.r;
    disk(cx, cy, r + 0.8, 2.2, [col('#efe5d2'), col('#e3d3b8')]);
    // 花時計(2026-12-06 作り直し): 前は 平らな花壇を いちばん高い所に合わせたので、南がわの へりが 1.5m の壁になり 時計の面が見えなかった。
    //   → 地面の かたむきに合わせて ななめにし(北が少し高い・南の通りの方を向く)、へりは どこも ひざより低い高さ。12 の区切りを 花の色で。
    var R0 = 4.6, sx = 0, sy = 0, sxx = 0, syy = 0, sz = 0, szx = 0, szy = 0, nS = 0;
    var SMP = [];
    for (var a = 0; a < 6.28; a += 0.4) for (var rq = 2; rq <= R0 + 0.5; rq += 1.25) { var qx = Math.cos(a) * rq, qy = Math.sin(a) * rq, qz = hT(cx + qx, cy + qy); SMP.push([qx, qy, qz]); sz += qz; sx += qx; sy += qy; nS++; }
    sz /= nS; sx /= nS; sy /= nS;
    SMP.forEach(function (q) { var dx = q[0] - sx, dy = q[1] - sy, dz = q[2] - sz; sxx += dx * dx; syy += dy * dy; szx += dz * dx; szy += dz * dy; });      // 平均を引いてから(前は 引き忘れて 東に大きく かたむいた)
    var GX = szx / sxx, GY = szy / syy + 0.02, Z0 = sz - GX * sx - GY * sy;       // 地面のかたむきに合わせる(+ほんの少し 南の通りの方へ)
    var lift = -1e9; for (a = 0; a < 6.3; a += 0.2) { var ex = Math.cos(a) * (R0 + 0.45), ey = Math.sin(a) * (R0 + 0.45); lift = Math.max(lift, hT(cx + ex, cy + ey) + 0.32 - (Z0 + GX * ex + GY * ey)); }
    Z0 += lift;
    function zP(x, y) { return Z0 + GX * (x - cx) + GY * (y - cy); }
    var RIM = col('#e8dcc6'), RIMT = col('#f6efe2'), N2 = 40;
    for (var k = 0; k < N2; k++) {
      var a0 = k / N2 * Math.PI * 2, a1 = (k + 1) / N2 * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      var ro = R0 + 0.45, ri = R0 + 0.05;
      var o0 = [cx + c0 * ro, cy + s0 * ro], o1 = [cx + c1 * ro, cy + s1 * ro], i0p = [cx + c0 * ri, cy + s0 * ri], i1p = [cx + c1 * ri, cy + s1 * ri];
      var t0 = zP(o0[0], o0[1]) + 0.1, t1 = zP(o1[0], o1[1]) + 0.1;
      GF.qo([o0[0], o0[1], hT(o0[0], o0[1]) - 0.4], [o1[0], o1[1], hT(o1[0], o1[1]) - 0.4], [o1[0], o1[1], t1], [o0[0], o0[1], t0], [cx, cy, Z0], k % 2 ? RIM : mul(RIM, 0.97));      // へりの外がわ(石)
      GF.q([i0p[0], i0p[1], zP(i0p[0], i0p[1]) + 0.1], [o0[0], o0[1], t0], [o1[0], o1[1], t1], [i1p[0], i1p[1], zP(i1p[0], i1p[1]) + 0.1], RIMT);          // へりの上
      GN.q([cx, cy, zP(cx, cy) - 0.02], [i0p[0], i0p[1], zP(i0p[0], i0p[1]) - 0.02], [i1p[0], i1p[1], zP(i1p[0], i1p[1]) - 0.02], [cx, cy, zP(cx, cy) - 0.02], col('#4a3426'));   // 土
    }
    obC(cx, cy, R0 + 0.7);
    var SEC = ['#e75480', '#ffffff', '#f9c80e', '#ffffff', '#9b7fd4', '#ffffff', '#d62839', '#ffffff', '#ff9eb5', '#ffffff', '#f86624', '#ffffff'];
    var stp = KARUI ? 0.62 : 0.46;
    for (var rr = 0.95; rr < R0 - 0.15; rr += stp) {
      var n = Math.round(2 * Math.PI * rr / stp);
      for (k = 0; k < n; k++) {
        var th = (k + (rr * 7 % 1)) / n * Math.PI * 2, sec = Math.floor(((Math.PI / 2 - th) / (Math.PI * 2) * 12 + 12.5)) % 12, edge = rr > R0 - 0.85;
        var fx2 = cx + Math.cos(th) * rr, fy2 = cy + Math.sin(th) * rr;
        bush(GL, fx2, fy2, zP(fx2, fy2) - 0.02, edge ? 0.3 : 0.27, edge ? 0.3 : 0.2, col(edge ? '#2f6b3a' : SEC[sec]));
      }
    }
    // 12 の しるし(白い石。3・6・9・12 は 大きい)と まん中の金の台
    for (k = 0; k < 12; k++) { var t2 = Math.PI / 2 - k / 12 * Math.PI * 2, rx = cx + Math.cos(t2) * (R0 - 0.5), ry = cy + Math.sin(t2) * (R0 - 0.5), big = k % 3 === 0; boxU(GN, rx, ry, zP(rx, ry) - 0.05, zP(rx, ry) + (big ? 0.34 : 0.24), big ? 0.55 : 0.3, big ? 0.34 : 0.26, Math.cos(t2), Math.sin(t2), col('#fbf8f0')); }
    cyl(GN, cx, cy, zP(cx, cy) - 0.05, zP(cx, cy) + 0.38, 0.34, 0.24, 12, col('#c9a24a'), true);
    CLOCK = { x: cx, y: cy, z: zP(cx, cy) + 0.3, gx: GX, gy: GY, z0: Z0 }; S.clock = CLOCK;
    // 花時計の札(南がわ・通りから見える)
    var px0 = cx, py0 = cy - R0 - 0.9, pz0 = hT(px0, py0) + 0.1;
    boxU(GN, px0, py0, pz0 - 0.2, pz0 + 0.72, 1.0, 0.24, 1, 0, col('#efe6d4'));
    plate(GS, px0, py0 - 0.125, pz0 + 0.06, 0.84, 0.63, 1, 0, cellUV(896, 0, 128, 96), 0);
    obR(px0, py0, 1, 0, 0.6, 0.22);
    // ベンチ・街灯・糸杉・案内板・花の屋台
    [25, 60, 120, 155, -25, -55].forEach(function (d) { var a = d * Math.PI / 180, x = cx + Math.cos(a) * 8.6, y = cy + Math.sin(a) * 8.6; bench(x, y, hT(x, y) + 0.12, -Math.cos(a), -Math.sin(a)); });
    [45, 135, -45, -135].forEach(function (d) { var a = d * Math.PI / 180, x = cx + Math.cos(a) * 11.6, y = cy + Math.sin(a) * 11.6; lamp(x, y, hT(x, y) + 0.12, -Math.sin(a), Math.cos(a), true); });
    for (var d = 0; d < 360; d += 24) { if (Math.abs(((d - 180 + 540) % 360) - 180) < 20 || Math.abs(((d + 90 + 540) % 360) - 180) < 30) continue; var a2 = d * Math.PI / 180, x2 = cx + Math.cos(a2) * (r + 3), y2 = cy + Math.sin(a2) * (r + 3); tree('cypress', x2, y2, hT(x2, y2), 0.85); }
    // 案内板(西の入口=花の坂道の北がわ・坂道を上がってくる人の方を向く)
    var ba = 140 * Math.PI / 180, Fx = Math.cos(ba), Fy = Math.sin(ba), bRx = -Fy, bRy = Fx, bxp = cx + Fx * 12, byp = cy + Fy * 12, bz = hT(bxp, byp) + 0.12;
    [-2.7, 2.7].forEach(function (e) { cyl(GF, bxp + bRx * e, byp + bRy * e, bz, bz + 2.4, 0.08, 0.08, 6, col('#2b2a2e'), false); obC(bxp + bRx * e, byp + bRy * e, 0.2); });
    boxU(GF, bxp - Fx * 0.06, byp - Fy * 0.06, bz + 1.4, bz + 2.4, 5.8, 0.08, bRx, bRy, col('#c4506b'));
    plate(GS, bxp, byp, bz + 1.47, 5.6, 0.86, bRx, bRy, cellUV(0, 928, 1024, 96), 0.02);
    obR(bxp, byp, bRx, bRy, 2.9, 0.25);
    // 花の屋台(手押し車)
    var ca = 205 * Math.PI / 180, kx = cx + Math.cos(ca) * 9.5, ky = cy + Math.sin(ca) * 9.5, kz = hT(kx, ky) + 0.12, ux = Math.cos(ca + Math.PI / 2), uy = Math.sin(ca + Math.PI / 2);
    boxU(GN, kx, ky, kz + 0.55, kz + 1.0, 2.2, 1.1, ux, uy, col('#2f6b4f'));
    [-1, 1].forEach(function (sg) { cyl(GN, kx + ux * sg * 0.9 - uy * 0.62, ky + uy * sg * 0.9 + ux * 0.62, kz, kz + 0.06, 0.45, 0.45, 10, col('#5a3a28'), true); });
    for (var e = -0.8; e <= 0.81; e += 0.4) for (var f = -0.3; f <= 0.31; f += 0.6) { var px = kx + ux * e - uy * f, py = ky + uy * e + ux * f; cyl(GN, px, py, kz + 1.0, kz + 1.3, 0.13, 0.15, 5, col('#a4adb3'), false); bush(GL, px, py, kz + 1.22, 0.24, 0.55, col(['#e75480', '#f9c80e', '#ffffff', '#9b7fd4', '#d62839'][Math.floor(R() * 5)])); }
    [-1, 1].forEach(function (sg) { cyl(GN, kx + ux * sg * 1.0, ky + uy * sg * 1.0, kz + 1.0, kz + 2.3, 0.03, 0.03, 4, col('#2b2a2e'), false); });
    boxU(GN, kx, ky, kz + 2.3, kz + 2.36, 2.4, 1.3, ux, uy, col('#f6efe2'));
    obR(kx, ky, ux, uy, 1.3, 0.75);
  }
  function buildClockHands() {
    if (!CLOCK) return;
    var mat = new THREE.MeshLambertMaterial({ color: 0x23402c, emissive: 0x000000 });
    var grp = new THREE.Group(); grp.position.set(CLOCK.x, CLOCK.z, -CLOCK.y);
    var nrm = new THREE.Vector3(-CLOCK.gx, 1, CLOCK.gy).normalize(); grp.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), nrm);
    near.add(grp);
    function hand(len, w) {       // 細い棒 + 先の ひし形(1つの形)
      var a = new THREE.BoxGeometry(w * 0.45, 0.07, len * 0.82); a.translate(0, 0, -len * 0.41 + 0.2);
      var b = new THREE.OctahedronGeometry(1, 0); b.scale(w * 0.9, 0.05, len * 0.13); b.translate(0, 0, -len * 0.82 + 0.1);
      var c = new THREE.CylinderGeometry(w * 0.7, w * 0.7, 0.08, 10);
      var g = mergeG([a, b, c]); var m = new THREE.Mesh(g, mat); grp.add(m); S.tri += g.index ? g.index.count / 3 : g.attributes.position.count / 3; return m;
    }
    var hh = hand(2.5, 0.34), mm = hand(3.6, 0.24); mm.position.y = 0.07;
    var cnt = 0;
    TICKS.push(function () { if ((cnt++ & 31) !== 0) return; var d = new Date(), h = (d.getHours() % 12 + d.getMinutes() / 60) / 12, m = (d.getMinutes() + d.getSeconds() / 60) / 60; hh.rotation.y = -h * Math.PI * 2; mm.rotation.y = -m * Math.PI * 2; });
  }
  function mergeG(list) {          // 小さな形を1つに(位置と向きだけ)
    var pos = [], nor = [];
    list.forEach(function (g) { var q = g.index ? g.toNonIndexed() : g; pos.push.apply(pos, q.attributes.position.array); nor.push.apply(nor, q.attributes.normal.array); });
    var o = new THREE.BufferGeometry(); o.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); o.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); o.computeBoundingSphere(); return o;
  }

  // ---------- 南の花の庭(噴水) ----------
  function buildSouth() {
    var SO = CFG['場所']['南の庭'], cx = SO.c[0], cy = SO.c[1], r = SO.r;
    disk(cx, cy, r + 0.6, 1.8, [col('#efe5d2'), col('#e6d7bd')]);
    var z = hT(cx, cy), zt = -1e9; for (var a = 0; a < 6.3; a += 0.6) zt = Math.max(zt, hT(cx + Math.cos(a) * 2.6, cy + Math.sin(a) * 2.6));
    cyl(GF, cx, cy, z - 0.4, zt + 0.65, 2.6, 2.6, 8, col('#2f5fa8'), false);          // タイルの青
    cyl(GF, cx, cy, zt + 0.65, zt + 0.75, 2.75, 2.75, 8, col('#f3ebdc'), false);
    cyl(GN, cx, cy, zt + 0.45, zt + 0.5, 2.5, 2.5, 8, col('#7fc4d8'), true);          // 水
    cyl(GF, cx, cy, zt + 0.5, zt + 1.7, 0.28, 0.2, 8, col('#f3ebdc'), false);
    cyl(GF, cx, cy, zt + 1.7, zt + 1.95, 0.25, 1.0, 10, col('#f3ebdc'), false);
    cyl(GN, cx, cy, zt + 1.92, zt + 1.94, 0.95, 0.95, 10, col('#8fd0e0'), true);
    cyl(GF, cx, cy, zt + 1.95, zt + 2.6, 0.12, 0.05, 6, col('#f3ebdc'), true);
    obC(cx, cy, 2.95);
    [45, 135, -45, -135].forEach(function (d) { var a = d * Math.PI / 180, x = cx + Math.cos(a) * 5.0, y = cy + Math.sin(a) * 5.0, zz = hT(x, y) + 0.12; cyl(GN, x, y, zz, zz + 0.7, 0.42, 0.5, 8, col('#b8643a'), true); tree('orange', x, y, zz + 0.6, 0.75); obC(x, y, 0.6); });
    [0, 180].forEach(function (d) { var a = d * Math.PI / 180, x = cx + Math.cos(a) * 5.4, y = cy + Math.sin(a) * 5.4; bench(x, y, hT(x, y) + 0.12, -Math.cos(a), -Math.sin(a)); });
    // まわりの花だん(南がわの半円)
    for (var d2 = 200; d2 <= 340; d2 += 7) { var a2 = d2 * Math.PI / 180, x2 = cx + Math.cos(a2) * (r + 0.3), y2 = cy + Math.sin(a2) * (r + 0.3); bush(GL, x2, y2, hT(x2, y2) + 0.1, 0.4, 0.55, col(['#e75480', '#ffffff', '#f9c80e', '#9b7fd4'][Math.floor(d2 / 7) % 4])); }
  }

  // ---------- 花の坂道(バルセロナの斜めの大通りから) ----------
  function buildPath() {
    var PA = CFG['場所']['坂道'], pts = PA['点'], w = PA['幅'] / 2, cP = col('#e9dcc4'), cB = col('#cdbb98');
    function UV(x, y) { return [x / 2.0, y / 2.0]; }
    var D = [], tot = 0;
    for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.ceil(L / 2); for (var k = 0; k < n; k++) { var f = k / n; D.push([a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f, (b[0] - a[0]) / L, (b[1] - a[1]) / L, tot + L * f]); } tot += L; }
    var last = pts[pts.length - 1], pl = pts[pts.length - 2], LL = Math.hypot(last[0] - pl[0], last[1] - pl[1]); D.push([last[0], last[1], (last[0] - pl[0]) / LL, (last[1] - pl[1]) / LL, tot]);
    var sl = [-w - 0.5, -w, w, w + 0.5];
    for (i = 1; i < D.length; i++) {
      var A = D[i - 1], B = D[i];
      for (var j = 0; j < 3; j++) {
        var s0 = sl[j], s1 = sl[j + 1], cl = j === 1 ? cP : cB;
        var P = [[A[0] - A[3] * s0, A[1] + A[2] * s0], [B[0] - B[3] * s0, B[1] + B[2] * s0], [B[0] - B[3] * s1, B[1] + B[2] * s1], [A[0] - A[3] * s1, A[1] + A[2] * s1]].map(function (q) { return [q[0], q[1], hT(q[0], q[1]) + 0.1]; });
        GV.quad(P[0], P[1], P[2], P[3], UV(P[0][0], P[0][1]), UV(P[1][0], P[1][1]), UV(P[2][0], P[2][1]), UV(P[3][0], P[3][1]), cl);
      }
    }
    // へりの花・街灯・糸杉
    var BC = ['#ff9eb5', '#ffffff', '#f9c80e', '#9b7fd4', '#e75480'], step = KARUI ? 1.6 : 1.1, ci = 0;
    for (var t = 1; t < tot - 1; t += step) {
      var q = alongP(D, t);
      [-1, 1].forEach(function (sg) { [0.85, 1.5].forEach(function (o, oi) { var x = q[0] - q[3] * sg * (w + o) + q[2] * oi * step * 0.5, y = q[1] + q[2] * sg * (w + o) + q[3] * oi * step * 0.5; bush(GL, x, y, hT(x, y) + 0.05, oi ? 0.55 : 0.45, oi ? 0.75 : 0.55, col(BC[(ci++) % BC.length])); }); });
    }
    // 坂道の入口の 花の門(バルセロナから見える目じるし・看板つき)
    var g0 = alongP(D, 2.5), gx = g0[0], gy = g0[1], gnx = -g0[3], gny = g0[2], gw = w + 1.2, gzb = Math.max(hT(gx - gnx * gw, gy - gny * gw), hT(gx + gnx * gw, gy + gny * gw)) + 3.6;
    [-1, 1].forEach(function (sg) { var x = gx + gnx * gw * sg, y = gy + gny * gw * sg, z = hT(x, y); boxU(GF, x, y, z - 0.3, gzb, 0.6, 0.6, gnx, gny, col('#efe6d4')); boxU(GF, x, y, gzb, gzb + 0.25, 0.8, 0.8, gnx, gny, col('#e3d8c2')); obR(x, y, gnx, gny, 0.45, 0.45); for (var k = 0; k < 8; k++) bush(GL, x + g0[2] * 0.36 * (k % 2 ? 1 : -1), y + g0[3] * 0.36 * (k % 2 ? 1 : -1), z + 0.4 + k * 0.42, 0.26, 0.45, col(k % 3 === 2 ? '#2f6b3a' : '#ff6f9a')); });
    var gp = []; for (var k = 0; k <= 14; k++) { var ss = -gw + 2 * gw * k / 14; gp.push([gx + gnx * ss, gy + gny * ss, gzb + 0.25 + 1.3 * Math.sqrt(Math.max(0, 1 - Math.pow(ss / gw, 2)))]); }
    for (k = 1; k < gp.length; k++) beam(GF, gp[k - 1], gp[k], 0.04, col('#2b2a2e'));
    gp.forEach(function (q, qi) { bush(GL, q[0], q[1], q[2] - 0.28, 0.34, 0.58, col(['#ff6f9a', '#ffffff', '#f9c80e', '#9b7fd4'][qi % 4])); });
    // 看板(西=バルセロナの方を向く。見る人の右は 北がわ)
    var sR = [-gnx, -gny]; if (sR[1] < 0) sR = [gnx, gny];
    var faceW = [sR[1], -sR[0]]; if (faceW[0] > 0) sR = [-sR[0], -sR[1]];
    boxU(GF, gx, gy, gzb - 0.95, gzb - 0.15, 4.6, 0.08, gnx, gny, col('#1d3f2a'));
    plate(GS, gx, gy, gzb - 0.9, 4.4, 0.7, sR[0], sR[1], cellUV(0, 832, 1024, 96), 0.05);
    plate(GS, gx, gy, gzb - 0.9, 4.4, 0.7, -sR[0], -sR[1], cellUV(0, 832, 1024, 96), 0.05);
    for (t = 8; t < tot - 4; t += 18) { var q3 = alongP(D, t), lx = q3[0] - q3[3] * (w + 1.9), ly = q3[1] + q3[2] * (w + 1.9); lamp(lx, ly, hT(lx, ly), q3[2], q3[3], false); }
    for (t = 14; t < tot - 6; t += 22) [-1, 1].forEach(function (sg) { var q4 = alongP(D, t), x = q4[0] - q4[3] * sg * (w + 4), y = q4[1] + q4[2] * sg * (w + 4); tree('cypress', x, y, hT(x, y), 0.8); });
    S.pathLen = tot;
  }
  function alongP(D, t) { for (var i = 1; i < D.length; i++) if (D[i][4] >= t) { var A = D[i - 1], B = D[i], f = (t - A[4]) / ((B[4] - A[4]) || 1); return [A[0] + (B[0] - A[0]) * f, A[1] + (B[1] - A[1]) * f, A[2], A[3]]; } var Z = D[D.length - 1]; return [Z[0], Z[1], Z[2], Z[3]]; }

  // ---------- 花畑(2026-12-06): 通りの両がわの原っぱに 色の帯の花畑。空や 小さい地図からも「花の場所」と分かるように ----------
  //   花は 長い1本の帯(花の絵を くり返す)にして 軽くする。下に 同じ色の土の帯(遠くから色が見える)。
  var FIELD_COLS = ['#9b7fd4', '#e2412f', '#f9c80e', '#ff7aa8', '#ffffff', '#f8851e', '#7a5cc0', '#ff4f7a'];
  function fieldRows() {
    var F = CFG['場所']['花畑'] || { 'はじめ': 21, '列': 6, '間': 2.3, '範囲': [[2, 118], [2, 118]] }, out = [];
    [-1, 1].forEach(function (side, si) {
      var rg = F['範囲'][si];
      for (var k = 0; k < F['列']; k++) out.push({ s: side * (F['はじめ'] + k * F['間']), t0: rg[0], t1: rg[1] - k * 1.5, c: FIELD_COLS[(k * 3 + si * 2) % FIELD_COLS.length] });
    });
    return out;
  }
  function buildFields() {
    var rows = fieldRows(), st = 2.0;
    S.fields = rows;
    rows.forEach(function (rw) {
      var c = col(rw.c), soil = mix(mul(c, 0.92), col('#4f6b30'), 0.18), u = 0;
      for (var t = rw.t0; t < rw.t1 - 0.01; t += st) {
        var A = at(t), B = at(Math.min(t + st, rw.t1));
        var ax = A.x + A.nx * rw.s, ay = A.y + A.ny * rw.s, bx2 = B.x + B.nx * rw.s, by2 = B.y + B.ny * rw.s, za = hT(ax, ay), zb = hT(bx2, by2), L = Math.hypot(bx2 - ax, by2 - ay), u1 = u + L / 0.75;
        // 土の帯(色つき・遠くから見える)
        var w0 = 0.95, nx = A.nx, ny = A.ny;
        GF.q([ax - nx * w0, ay - ny * w0, za + 0.07], [bx2 - nx * w0, by2 - ny * w0, zb + 0.07], [bx2 + nx * w0, by2 + ny * w0, zb + 0.07], [ax + nx * w0, ay + ny * w0, za + 0.07], soil);
        // 花の帯(たて)と 上の花のじゅうたん
        GL.quad([ax, ay, za + 0.02], [bx2, by2, zb + 0.02], [bx2, by2, zb + 0.62], [ax, ay, za + 0.62], [u, 0], [u1, 0], [u1, 1], [u, 1], jit(c, 0.1));
        var w1 = 0.5;
        GL.quad([ax - nx * w1, ay - ny * w1, za + 0.4], [bx2 - nx * w1, by2 - ny * w1, zb + 0.4], [bx2 + nx * w1, by2 + ny * w1, zb + 0.4], [ax + nx * w1, ay + ny * w1, za + 0.4], [u, 0], [u1, 0], [u1, 1], [u, 1], mul(c, 1.04));
        u = u1;
      }
    });
  }

  // ---------- 夜の飾りの電球(お店の前で 通りを ジグザグにわたる・アーチと門にも) ----------
  function buildFestoon() {
    var SH = S.shops, WIRE = col('#3a3530');
    function sag(p, q, n, dip) { var o = []; for (var i = 0; i <= n; i++) { var f = i / n; o.push([p[0] + (q[0] - p[0]) * f, p[1] + (q[1] - p[1]) * f, p[2] + (q[2] - p[2]) * f - dip * 4 * f * (1 - f)]); } return o; }
    var byT = {}; SH.forEach(function (r) { var t = r.sp['場所'][0]; (byT[t] = byT[t] || {})[r.sp['場所'][1] > 0 ? 'e' : 'w'] = r; });
    Object.keys(byT).forEach(function (t) {
      var E = byT[t].e, W = byT[t].w; if (!E || !W) return;
      function front(r, a) { return [r.x + r.ux * a - r.vx * 0.12, r.y + r.uy * a - r.vy * 0.12, r.z + H1 + 0.42]; }
      // 東の店の a は 北→南が +、西の店は 逆(向きが反対)
      var pts = [front(E, -5.0), front(W, 2.5), front(E, 0), front(W, -2.5), front(E, 5.0)];
      for (var i = 1; i < pts.length; i++) {
        var line = sag(pts[i - 1], pts[i], 10, 0.55);
        for (var k = 1; k < line.length; k++) beam(GN, line[k - 1], line[k], 0.008, WIRE);
        line.forEach(function (q, qi) { if (qi > 0 || i === 1) BULB.push([q[0], q[1], q[2] - 0.08]); });
      }
    });
    S.bulbs = BULB.length;
  }
  // 街灯の光の玉 + 飾りの電球(1つの点の群れ。夜だけ)
  function buildHalos() {
    if (!HALO.length) return;
    var c = canvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,236,190,1)'); gr.addColorStop(0.25, 'rgba(255,205,130,0.55)'); gr.addColorStop(1, 'rgba(255,190,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var pos = [], sz = [], cl = [], BC = [[1, 0.85, 0.55], [1, 0.6, 0.75], [1, 0.95, 0.75], [0.75, 0.85, 1]];
    HALO.forEach(function (h) { pos.push(h[0], h[2], -h[1]); sz.push(1); cl.push(1, 1, 1); });
    BULB.forEach(function (h, i) { pos.push(h[0], h[2], -h[1]); sz.push(0.3); var b = BC[i % BC.length]; cl.push(b[0], b[1], b[2]); });
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('sz', new THREE.Float32BufferAttribute(sz, 1)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    var m = new THREE.PointsMaterial({ map: tex(c, true), size: 2.4, sizeAttenuation: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, vertexColors: true });
    m.onBeforeCompile = function (sh) { sh.vertexShader = 'attribute float sz;\n' + sh.vertexShader.replace('gl_PointSize = size;', 'gl_PointSize = size * sz;'); };
    m.customProgramCacheKey = function () { return 'hana_halo'; };
    S.halo = new THREE.Points(geo, m); S.halo.visible = false; far.add(S.halo);
  }
  // 街灯の下の 地面の明かり(夜だけ)
  function buildPools() {
    if (!POOL.length) return;
    var c = canvas(64, 64), g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, 'rgba(255,214,150,1)'); gr.addColorStop(0.4, 'rgba(255,190,120,0.5)'); gr.addColorStop(1, 'rgba(255,180,110,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    var P = [], UVs = [], R2 = 4.2, N = 3;
    POOL.forEach(function (q) {
      for (var i = 0; i < N; i++) for (var j = 0; j < N; j++) {
        var c4 = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(function (o) { var x = q[0] - R2 + 2 * R2 * o[0] / N, y = q[1] - R2 + 2 * R2 * o[1] / N; return [x, hT(x, y) + 0.16, -y, o[0] / N, o[1] / N]; });
        [[0, 1, 2], [0, 2, 3]].forEach(function (tr) { tr.forEach(function (k) { P.push(c4[k][0], c4[k][1], c4[k][2]); UVs.push(c4[k][3], c4[k][4]); }); });
      }
    });
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(UVs, 2)); geo.computeBoundingSphere();
    var m = new THREE.MeshBasicMaterial({ map: tex(c, true), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    S.pool = new THREE.Mesh(geo, m); S.pool.visible = false; S.pool.matrixAutoUpdate = false; S.pool.renderOrder = 2; near.add(S.pool); S.tri += P.length / 9;
  }
  // ---------- 舞う花びら(通りと広場。近くにいるときだけ。動きは 絵の部品の中で計算するので 毎コマの手間なし) ----------
  function buildPetals() {
    var n = KARUI ? 140 : 280, pos = [], cl = [], PC = [[1, 0.62, 0.74], [1, 0.85, 0.9], [1, 1, 1], [0.86, 0.72, 1], [1, 0.9, 0.5]], r = mulberry(9);
    for (var i = 0; i < n; i++) {
      var x, y;
      if (i % 5 === 0) { var a = r() * 6.28, rr = r() * 12, pl = CFG['場所']['北の広場'].c; x = pl[0] + Math.cos(a) * rr; y = pl[1] + Math.sin(a) * rr; }
      else { var A = at(r() * LN.len); var sv = (r() - 0.5) * 14; x = A.x + A.nx * sv; y = A.y + A.ny * sv; }
      pos.push(x, hT(x, y), -y); var c = PC[i % PC.length]; cl.push(c[0], c[1], c[2]);
    }
    var cv = canvas(32, 32), g = cv.getContext('2d'); g.fillStyle = '#fff'; g.beginPath(); g.ellipse(16, 16, 13, 7, 0.6, 0, Math.PI * 2); g.fill();
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(cl, 3));
    geo.boundingSphere = new THREE.Sphere(new THREE.Vector3(BB.x0 / 2 + BB.x1 / 2, 25, -(BB.y0 / 2 + BB.y1 / 2)), 200);
    var m = new THREE.PointsMaterial({ map: tex(cv, true), size: 0.16, sizeAttenuation: true, transparent: true, alphaTest: 0.4, vertexColors: true, depthWrite: false });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uT = U.time;
      sh.vertexShader = 'uniform float uT;\n' + sh.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        'float ph = fract( sin( dot( position.xz, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );',
        'float hh = 6.5; float fall = mod( uT * ( 0.35 + 0.35 * ph ) + ph * hh, hh );',
        'transformed.y = position.y + hh + 0.1 - fall;',
        'transformed.x += sin( uT * 0.8 + ph * 6.283 ) * 0.9 + fall * 0.25;',
        'transformed.z += cos( uT * 0.6 + ph * 9.0 ) * 0.7;'].join('\n'));
    };
    m.customProgramCacheKey = function () { return 'hana_petal'; };
    S.petals = new THREE.Points(geo, m); S.petals.frustumCulled = false; near.add(S.petals);
  }

  // ---------- 地名・行き先 ----------
  function addPlace() {
    var W = H.W, L = CFG['場所'], c = at(LN.len / 2);
    if (W.areas) {
      W.areas.push([L['名前'], c.x, c.y, LN.len / 2 + 14]);
      W.areas.push([L['北の広場']['名前'], L['北の広場'].c[0], L['北の広場'].c[1], L['北の広場'].r + 2]);
      W.areas.push([L['南の庭']['名前'], L['南の庭'].c[0], L['南の庭'].c[1], L['南の庭'].r + 2]);
      W.areas.push([L['坂道']['名前'], 523, 86, 50]);
    }
    var sp = L['行き先']; if (W.spots && !W.spots.some(function (s) { return s.key === sp.key; })) W.spots.push({ key: sp.key, name: sp.name, x: sp.x, y: sp.y, yaw: sp.yaw });
    var box = document.getElementById('spots');
    if (box && !box.querySelector('[data-spot="' + sp.key + '"]')) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.spot = sp.key; b.textContent = sp.name;
      var after = box.querySelector('[data-spot="med"]'); if (after && after.nextSibling) box.insertBefore(b, after.nextSibling); else box.appendChild(b);
    }
  }

  // ================= 歩く・床 =================
  function shopAt(x, y) {
    for (var i = 0; i < S.shops.length; i++) {
      var r = S.shops[i], dx = x - r.x, dy = y - r.y; if (dx * dx + dy * dy > 200) continue;
      var a = dx * r.ux + dy * r.uy, b = dx * r.vx + dy * r.vy;
      if (Math.abs(a) < SW / 2 + 0.3 && b > -2.0 && b < SD + 0.3) return { r: r, a: a, b: b };
    }
    return null;
  }
  function walk(x, y, g) {
    if (!S.ok || x < BB.x0 || y < BB.y0 || x > BB.x1 || y > BB.y1) return null;
    var s = shopAt(x, y);
    if (s) {
      var a = s.a, b = s.b, A = Math.abs(a);
      if (b > 0.35 && b < SD - 0.45 && A < SW / 2 - 0.45) {                          // お店の中
        if (A < 2.55 && b > SD - 2.75 && b < SD - 1.6) return false;                  // カウンター
        if (A < 3.25 && b > SD - 1.05) return false;                                  // 奥の棚
        if (A < 1.35 && b > 3.8 && b < 5.4) return false;                             // まん中の台
        if (A > SW / 2 - 1.75 && b > 1.2 && b < SD - 2.9) return false;               // 左右の段の棚
        if (b < 1.35 && A > 1.75) return false;                                       // ショーウインドウの台
        return true;
      }
      if (A < DOOR_W && b <= 0.6 && b > -2.0) return true;                            // 戸口と その前
      if (b > -0.3 && b < SD + 0.3 && A < SW / 2 + 0.3) return false;                 // 壁
    }
    if (obstAt(x, y)) return false;
    return null;
  }
  var DOOR_W = 1.0;
  function ground(x, y, g) {
    if (!S.ok || x < BB.x0 || y < BB.y0 || x > BB.x1 || y > BB.y1) return null;
    var s = shopAt(x, y); if (!s) return null;
    var r = s.r;
    if (Math.abs(s.a) < SW / 2 + 0.05 && s.b > 0 && s.b < SD) return r.z;
    if (r.step && Math.abs(s.a) < 1.4 && s.b <= 0 && s.b > -0.9) return r.z;
    if (r.step2 && Math.abs(s.a) < 1.4 && s.b <= -0.9 && s.b > -1.6) return r.step2;
    return null;
  }
  function noTree(x, y) {
    if (!CFG) return false;
    prep(); if (!LN || x < BB.x0 || y < BB.y0 || x > BB.x1 || y > BB.y1) return false;
    var L = CFG['場所'], pl = L['北の広場'], so = L['南の庭'];
    if (Math.hypot(x - pl.c[0], y - pl.c[1]) < pl.r + 5) return true;
    if (Math.hypot(x - so.c[0], y - so.c[1]) < so.r + 5) return true;
    if (segD(x, y, L['坂道']['点']) < 7) return true;
    var q = nearLine(x, y); if (q.t > -8 && q.t < LN.len + 8 && Math.abs(q.s) < HALF + SD + 4) return true;
    var F = L['花畑']; if (!F) return false;                      // 花畑の中にも 島の木を生やさない
    var rg = F['範囲'][q.s < 0 ? 0 : 1];
    return q.t > rg[0] - 2 && q.t < rg[1] + 2 && Math.abs(q.s) < F['はじめ'] + F['列'] * F['間'] + 1.5;
  }

  // ================= 右下の小さい地図(2026-12-06) =================
  //   地図の絵(mini.jpg)には 花の街道が入っていないので、上から 花畑の色の帯・通り・広場・花のしるし を描く。
  //   描いた絵は 1回だけ作って とっておく(毎回は 写すだけ)。
  var MINI = null;
  function drawMini(ctx, toPx, w) {
    if (!S.ok) return;
    var W = ctx.canvas.width, Hh = ctx.canvas.height;
    if (!MINI || MINI.w !== W || MINI.h !== Hh) {
      var c = canvas(W, Hh), g = c.getContext('2d'), p0 = toPx(0, 0), p1 = toPx(100, 0), k = (p1[0] - p0[0]) / 100;      // 1m あたりの点の数
      g.lineCap = 'round'; g.lineJoin = 'round';
      function line(pts, wd, st) { g.beginPath(); pts.forEach(function (q, i) { var p = toPx(q[0], q[1]); if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.lineWidth = Math.max(1, wd * k); g.strokeStyle = st; g.stroke(); }
      function along(sv, t0, t1) { var o = []; for (var t = t0; t <= t1 + 0.01; t += 6) { var A = at(Math.min(t, t1)); o.push([A.x + A.nx * sv, A.y + A.ny * sv]); } return o; }
      var ex = Math.max(1, 1.6 / (k * 2.3));          // 地図が小さいので 花畑の帯は 少し太く・外へ広げて描く
      (S.fields || []).forEach(function (rw) { line(along(rw.s * (rw.s > 0 ? 1 : 1) + (rw.s > 0 ? 1 : -1) * (Math.abs(rw.s) - 21) * (ex - 1), rw.t0, rw.t1), 2.3 * ex, rw.c); });
      var L = CFG['場所'];
      line(L['坂道']['点'], 6, '#f4ead8');
      line(along(0, 0, LN.len), 22, '#f6d9e2');                // お店の列(うすいピンク)
      line(along(0, 0, LN.len), 9, '#fff8ee');                 // 通り
      [[L['北の広場'].c, L['北の広場'].r], [L['南の庭'].c, L['南の庭'].r]].forEach(function (q) { var p = toPx(q[0][0], q[0][1]); g.beginPath(); g.arc(p[0], p[1], Math.max(2.5, q[1] * k), 0, Math.PI * 2); g.fillStyle = '#fff8ee'; g.fill(); });
      // 花のしるし(5まいの花びら)
      var fp = toPx(L['北の広場'].c[0], L['北の広場'].c[1]), fr = 7;
      g.fillStyle = '#ff5f9e'; g.strokeStyle = '#fff'; g.lineWidth = 1.5;
      for (var i = 0; i < 5; i++) { var a = i / 5 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.arc(fp[0] + Math.cos(a) * fr * 0.62, fp[1] + Math.sin(a) * fr * 0.62, fr * 0.55, 0, Math.PI * 2); g.fill(); g.stroke(); }
      for (i = 0; i < 5; i++) { a = i / 5 * Math.PI * 2 - Math.PI / 2; g.beginPath(); g.arc(fp[0] + Math.cos(a) * fr * 0.62, fp[1] + Math.sin(a) * fr * 0.62, fr * 0.5, 0, Math.PI * 2); g.fill(); }
      g.beginPath(); g.arc(fp[0], fp[1], fr * 0.36, 0, Math.PI * 2); g.fillStyle = '#ffd84a'; g.fill();
      MINI = { w: W, h: Hh, c: c };
    }
    ctx.drawImage(MINI.c, 0, 0);
  }

  // ================= 夜・毎コマ =================
  function applyNight(n) {
    NIGHT = n; if (S.halo) { S.halo.visible = n > 0.03; S.halo.material.opacity = Math.min(1, n * 1.1); }
    if (S.pool) { S.pool.visible = n > 0.03; S.pool.material.opacity = Math.min(1, n * 1.1); }
    U.inside.value = 0.1 + 0.3 * n;      // お店の中: 昼は少し明るく・夜は あかりが ともる
    U.flower.value = 0.32 * n;            // 花のライトアップ
  }
  var lodT = 0, inside = -1, nearDoor = -1;
  function tick(dt, tt) {
    if (!S.ok) return;
    TICKS.forEach(function (f) { f(dt, tt); });
    if (S.petals && S.petals.visible) U.time.value = (U.time.value + Math.min(dt || 0.016, 0.1)) % 10000;
    if ((++lodT % 8) !== 0) return;
    var cp = H.camera.position, cx = cp.x, cy = -cp.z, dx = Math.max(BB.x0 - cx, 0, cx - BB.x1), dy = Math.max(BB.y0 - cy, 0, cy - BB.y1), dd = Math.hypot(dx, dy);
    var vis = dd < 260 && cp.y < 330;
    near.visible = vis && !S.hide; far.visible = !S.hide;      // hide: 確かめ用(重さを 同じ場所で 出し入れして比べる)
    if (S.petals) S.petals.visible = dd < 45 && cp.y < 120;      // 花びらは 通りの近くだけ
    if (inner) { var nl = dd < 1 ? nearLine(cx, cy) : null; inner.visible = !!nl && nl.t > -6 && nl.t < LN.len + 8 && Math.abs(nl.s) < 40 && cp.y < hT(cx, cy) + 40; }     // お店の中は 通りの近くだけ(2026-12-06 重さ)
    if (dd < 330 && !posterLoading) loadPosters();
    var p = H.getPos ? H.getPos() : null, inS = -1, nd = -1;
    if (p && p.view === 'walk') {
      var s = shopAt(p.x, p.y);
      if (s && s.b > 0.5 && Math.abs(s.a) < SW / 2) inS = s.r.i;
      else if (s && s.b > -3 && s.b <= 0.5 && Math.abs(s.a) < 3) nd = s.r.i;
    }
    if (nd !== nearDoor) { nearDoor = nd; if (nd >= 0 && H.hint) H.hint(CFG['お店'][nd]['絵文字'] + ' ' + CFG['お店'][nd]['名前'] + ' ─ 中に入ると たのめます'); }
    if (inS !== inside) { inside = inS; showCard(inS); }
  }

  // ================= お店の受付(画面) =================
  // ★ 将来の支払い(今は作らない): 有料にするときは、ここに「支払いの画面へ進む」を足す。
  //    ・order.price(値段・円)と order.pay(支払いの状態)を見て、0円なら いまの流れのまま。
  //    ・支払いは かならず 正式な決済サービスの画面で(カードの番号を この島の中で入力させない)。
  //    ・島のメダル・かけらでは 払えないようにする(docs/medal_kimari.md)。くわしくは docs/hana_kaido.md。
  var PAY = { enabled: false };
  function payStep(order) { return order; }      // いまは何もしない(無料)

  var UI = null, ORDER = null, STEP = 1, CUR = -1, SEL = null;
  function ui() {
    if (UI) return;
    var css = [
      '#hanaCard{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(max(18px,env(safe-area-inset-bottom)) + 194px);width:min(92vw,400px);border-radius:16px;padding:12px 14px;z-index:6;display:flex;gap:12px;align-items:center;background:rgba(251,244,236,.95);border:1px solid rgba(196,80,107,.45);color:#3a2a26;box-shadow:0 6px 24px rgba(0,0,0,.35)}',
      '#hanaCard .em{font-size:34px;line-height:1}',
      '#hanaCard b{display:block;font-family:"Hiragino Mincho ProN","Yu Mincho",serif;font-size:16px;color:#8a3a4e}',
      '#hanaCard small{display:block;font-size:14px;color:#7a6660;margin-top:2px}',
      '#hanaCard button{margin-left:auto;flex:none;border:0;border-radius:999px;padding:11px 14px;font-weight:700;font-size:14px;background:#c4506b;color:#fff;min-height:44px}',
      '#hanaSheet{position:absolute;inset:0;z-index:30;display:grid;place-items:center;padding:max(10px,env(safe-area-inset-top)) 10px max(10px,env(safe-area-inset-bottom));background:rgba(20,10,14,.55)}',
      '#hanaSheet .hs{width:min(520px,100%);max-height:100%;overflow-y:auto;-webkit-overflow-scrolling:touch;border-radius:20px;background:#fbf4ec;color:#3a2a26;padding:16px 16px 18px;box-shadow:0 10px 40px rgba(0,0,0,.45);user-select:text;-webkit-user-select:text;touch-action:pan-y}',
      '#hanaSheet .hh{display:flex;align-items:center;gap:10px}',
      '#hanaSheet .hh .em{font-size:30px}',
      '#hanaSheet .hh h2{margin:0;font-family:"Hiragino Mincho ProN","Yu Mincho",serif;font-size:19px;color:#8a3a4e;line-height:1.3}',
      '#hanaSheet .hh small{display:block;font-family:Didot,"Times New Roman",serif;letter-spacing:.2em;font-size:12px;color:#c4506b}',
      '#hanaSheet .x{margin-left:auto;border:0;background:#efe0d6;color:#5a4640;border-radius:999px;width:40px;height:40px;font-size:18px;flex:none}',
      '#hanaSheet .steps{display:flex;gap:6px;margin:12px 0 10px}',
      '#hanaSheet .steps span{flex:1;text-align:center;font-size:14px;padding:6px 2px;border-radius:999px;background:#f1e4da;color:#8b7570}',
      '#hanaSheet .steps span.on{background:#c4506b;color:#fff;font-weight:700}',
      '#hanaSheet p{margin:6px 0;font-size:14px;line-height:1.7}',
      '#hanaSheet .free{background:#fff;border-radius:12px;padding:8px 12px;text-align:center;box-shadow:0 0 0 1px rgba(196,80,107,.3);font-size:14px;color:#c4506b;font-weight:700}',
      '#hanaSheet .grid{display:grid;grid-template-columns:repeat(2,1fr);gap:10px;margin-top:8px}',
      '#hanaSheet .grid.sm{grid-template-columns:repeat(3,1fr)}',
      '#hanaSheet .card{border:0;padding:0;background:#fff;border-radius:14px;overflow:hidden;text-align:left;box-shadow:0 0 0 1px rgba(196,80,107,.2);color:inherit}',
      '#hanaSheet .card.on{box-shadow:0 0 0 3px #c4506b}',
      '#hanaSheet .card img{display:block;width:100%;aspect-ratio:9/16;object-fit:cover;background:#efe3d6}',
      '#hanaSheet .card div{padding:6px 8px 8px;font-size:14px;line-height:1.4;color:#7a6660}',
      '#hanaSheet .card b{display:block;color:#c4506b;font-size:15px}',
      '#hanaSheet details{margin-top:12px}',
      '#hanaSheet summary{cursor:pointer;font-size:14px;color:#8a3a4e;font-weight:700;padding:6px 0}',
      '#hanaSheet label{display:block;margin-top:12px;font-size:15px;font-weight:700;color:#8a3a4e}',
      '#hanaSheet label small{font-weight:400;color:#8b7570;font-size:14px}',
      '#hanaSheet input[type=text],#hanaSheet select,#hanaSheet textarea{display:block;width:100%;margin-top:5px;border:1px solid #e0c9bf;border-radius:10px;padding:10px 11px;font:16px/1.5 "Hiragino Sans",sans-serif;background:#fff;color:#3a2a26}',
      '#hanaSheet textarea{min-height:92px;resize:vertical}',
      '#hanaSheet .opts{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}',
      '#hanaSheet .opts button{border:1px solid #e0c9bf;background:#fff;border-radius:999px;padding:8px 12px;font-size:14px;color:#5a4640;min-height:40px}',
      '#hanaSheet .opts button.on{background:#c4506b;border-color:#c4506b;color:#fff;font-weight:700}',
      '#hanaSheet .cnt{font-size:14px;color:#8b7570;text-align:right;margin-top:3px}',
      '#hanaSheet .err{color:#b3261e;font-size:14px;margin-top:8px;min-height:1em}',
      '#hanaSheet .row2{display:flex;gap:8px;margin-top:16px}',
      '#hanaSheet .row2 button,#hanaSheet .big{flex:1;border:0;border-radius:999px;padding:13px 14px;font-weight:700;font-size:15px;min-height:48px}',
      '#hanaSheet .pri{background:#c4506b;color:#fff}',
      '#hanaSheet .pri:disabled{opacity:.45}',
      '#hanaSheet .sec{background:#efe0d6;color:#5a4640}',
      '#hanaSheet .line{background:#06c755;color:#fff;display:block;width:100%;margin-top:10px}',
      '#hanaSheet .hp{background:#fff;color:#c4506b;box-shadow:0 0 0 1px rgba(196,80,107,.45);display:block;width:100%;margin-top:10px}',
      '#hanaSheet .sum{background:#fff;border-radius:14px;padding:10px 12px;box-shadow:0 0 0 1px rgba(196,80,107,.25);font-size:14px;line-height:1.75}',
      '#hanaSheet .sum dt{float:left;clear:left;width:6.2em;color:#8b7570}',
      '#hanaSheet .sum dd{margin:0 0 0 6.4em;word-break:break-all;white-space:pre-wrap}',
      '#hanaSheet .note{font-size:14px;color:#7a6660;line-height:1.7}',
      '#hanaSheet .ok{color:#2e7d32;font-weight:700;font-size:14px;text-align:center;margin-top:8px;min-height:1.2em}',
      '#hanaSheet .link{background:none;border:0;color:#c4506b;text-decoration:underline;font-size:14px;padding:6px 0}',
      '#hanaSheet textarea[readonly]{font-size:14px;min-height:180px;background:#fffaf5}',
      '#hanaSheet .pt{position:fixed;top:-40px;font-size:28px;pointer-events:none;z-index:31;animation:hanaFall 2.1s ease-in forwards}',
      '@keyframes hanaFall{0%{transform:translateY(0) rotate(0)}100%{transform:translateY(108vh) rotate(320deg);opacity:.15}}',
      '@media (prefers-reduced-motion: reduce){#hanaSheet .pt{display:none}}'
    ].join('\n');
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var card = document.createElement('div'); card.id = 'hanaCard'; card.hidden = true; document.body.appendChild(card);
    var sheet = document.createElement('div'); sheet.id = 'hanaSheet'; sheet.hidden = true; sheet.setAttribute('role', 'dialog'); sheet.setAttribute('aria-label', 'フラワーレターの注文'); document.body.appendChild(sheet);
    [card, sheet].forEach(function (el) {
      ['pointerdown', 'pointerup', 'pointermove', 'click', 'touchstart', 'touchmove', 'wheel'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
      ['keydown', 'keyup'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Escape' && el === sheet) closeSheet(); }); });
    });
    sheet.addEventListener('click', function (e) { if (e.target === sheet) closeSheet(); });
    UI = { card: card, sheet: sheet };
  }
  function showCard(i) {
    if (!UI) return;
    if (i < 0) { UI.card.hidden = true; return; }
    var sp = CFG['お店'][i];
    UI.card.innerHTML = '<span class="em" aria-hidden="true">' + esc(sp['絵文字']) + '</span><div><b>' + esc(sp['名前']) + '</b><small>得意: ' + esc(sp['得意']) + '</small></div><button type="button">見本を見る・<br>注文する</button>';
    UI.card.querySelector('button').onclick = function () { openSheet(i); };
    UI.card.hidden = false;
  }
  function newOrder(i, prev) {
    var sp = CFG['お店'][i], d = new Date(), pad = function (n) { return (n < 10 ? '0' : '') + n; };
    var id = 'HL-' + d.getFullYear() + pad(d.getMonth() + 1) + pad(d.getDate()) + '-' + Math.random().toString(36).slice(2, 6).toUpperCase();
    var FEE = CFG['受付']['料金'];
    var o = {
      id: id, shop: sp.id, shopName: sp['名前'], sample: sp['見本'][0], occasion: occasionOf(sp), to: '', from: '', message: '',
      mode: 'おまかせ', font: '', color: '', deco: '', photo: 'あり(LINE で送ります)', count: 1,
      price: FEE['値段'] || 0, currency: FEE['通貨'] || 'JPY',          // ★ 将来のお金の欄(いまは 0円)
      pay: { status: 'free', label: FEE['表示'] || 'いまは無料', method: null },   // ★ 支払いの状態(いまは「無料」だけ。お金は受け取らない)
      createdAt: d.toISOString(), from_place: 'オブラ・エテルナ 花の街道'
    };
    if (prev) {       // 2026-12-06: ほかのお店に入りなおしても 書いた名前・ひとことは 消さない(前は 全部消えていた)
      ['to', 'from', 'message', 'mode', 'font', 'color', 'deco', 'photo', 'count'].forEach(function (k) { o[k] = prev[k]; });
    }
    return o;
  }
  function occasionOfSample(key, sp) {     // 見本ごとの「どんな時」(設計図の 見本.どんな時)。なければ お店の得意から
    var s = CFG['見本'][key]; if (s && s['どんな時']) return s['どんな時'];
    var L = CFG['注文で聞くこと']['どんな時'], g = sp ? sp['得意'] : ''; for (var i = 0; i < L.length; i++) if (g.indexOf(L[i].replace(/・.*/, '')) >= 0) return L[i]; return L[L.length - 1];
  }
  function occasionOf(sp) { return occasionOfSample(sp['見本'][0], sp); }
  function openSheet(i) {
    if (!UI) return;
    if (!ORDER) { ORDER = newOrder(i); STEP = 1; } else if (CUR !== i) { ORDER = newOrder(i, ORDER); STEP = 1; }
    CUR = i; UI.sheet.hidden = false; render();
  }
  function closeSheet() { if (UI) { UI.sheet.hidden = true; UI.sheet.innerHTML = ''; } }
  function sampleCard(key, on, small) {
    var s = CFG['見本'][key] || { label: key, note: '' };
    return '<button type="button" class="card' + (on ? ' on' : '') + '" data-k="' + esc(key) + '" aria-pressed="' + (on ? 'true' : 'false') + '"><img src="hana/' + esc(key) + '.jpg" alt="' + esc(s.label) + 'の見本" loading="lazy"><div><b>' + esc(s.label) + '</b>' + (small ? '' : esc(s.note)) + '</div></button>';
  }
  function head(sp) {
    return '<div class="hh"><span class="em" aria-hidden="true">' + esc(sp['絵文字']) + '</span><div><small>FLOR · ' + esc(sp['ラテン']) + '</small><h2>' + esc(sp['名前']) + '</h2></div><button type="button" class="x" data-act="close" aria-label="とじる">✕</button></div>' +
      '<div class="steps"><span class="' + (STEP === 1 ? 'on' : '') + '">① 見本</span><span class="' + (STEP === 2 ? 'on' : '') + '">② 内容</span><span class="' + (STEP === 3 ? 'on' : '') + '">③ 確認・送る</span></div>';
  }
  function render() {
    var sp = CFG['お店'][CUR], O = ORDER, Q = CFG['注文で聞くこと'], RC = CFG['受付'], h = head(sp);
    if (STEP === 1) {
      h += '<p>' + esc(sp['ひとこと']) + '</p><div class="free">' + esc(RC['料金']['説明'].split('。')[0]) + '</div>';
      h += '<div class="grid">' + sp['見本'].map(function (k) { return sampleCard(k, O.sample === k); }).join('') + '</div>';
      var others = Object.keys(CFG['見本']).filter(function (k) { return sp['見本'].indexOf(k) < 0; });
      h += '<details' + (sp['見本'].indexOf(O.sample) < 0 ? ' open' : '') + '><summary>ほかのお店の見本からも えらべます(' + others.length + ')</summary><div class="grid sm">' + others.map(function (k) { return sampleCard(k, O.sample === k, true); }).join('') + '</div></details>';
      h += '<p class="note">見本の写真は AI で作った絵です(名前・写真は見本用)。動く花束の動画は、ホームページで見られます。</p><button type="button" class="link" data-act="hp">ホームページで動画を見る ↗</button>';
      h += '<div class="row2"><button type="button" class="pri" data-act="next">この見本でたのむ →</button></div>';
    } else if (STEP === 2) {
      var s = CFG['見本'][O.sample] || {};
      h += '<p>見本: <b>' + esc(s.label) + '</b> <small>(' + esc(s.note) + ')</small></p>';
      h += '<label>どんな時<select data-f="occasion">' + Q['どんな時'].map(function (v) { return '<option' + (v === O.occasion ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('') + '</select></label>';
      h += '<label>贈る相手のお名前<input type="text" data-f="to" maxlength="40" autocomplete="off" placeholder="例: おばあちゃん" value="' + esc(O.to) + '"></label>';
      h += '<label>送り主のお名前<input type="text" data-f="from" maxlength="40" autocomplete="off" placeholder="例: まご みんなより" value="' + esc(O.from) + '"></label>';
      h += '<label>ひとこと(手紙の言葉) <small>60字・4行くらいまでが いちばん読みやすい長さです</small><textarea data-f="message" maxlength="300">' + esc(O.message) + '</textarea></label><div class="cnt" id="hanaCnt"></div>';
      h += '<label>えらび方</label><div class="opts" data-o="mode">' + Q['えらび方'].map(function (v) { return '<button type="button" class="' + (O.mode === v[0] ? 'on' : '') + '" data-v="' + esc(v[0]) + '" title="' + esc(v[1]) + '">' + esc(v[0]) + '</button>'; }).join('') + '</div>';
      h += '<p class="note" id="hanaModeNote">' + esc((Q['えらび方'].filter(function (v) { return v[0] === O.mode; })[0] || [0, ''])[1]) + '</p>';
      if (O.mode === '自分でえらぶ') {
        [['font', '書体'], ['color', '色'], ['deco', '飾り']].forEach(function (f) { h += '<label>' + f[1] + '</label><div class="opts" data-o="' + f[0] + '">' + Q[f[1]].map(function (v) { return '<button type="button" class="' + (O[f[0]] === v ? 'on' : '') + '" data-v="' + esc(v) + '">' + esc(v) + '</button>'; }).join('') + '</div>'; });
      }
      h += '<label>写真 <small>ひとりぶんに1枚まで(10秒までの動画も可)・なくても大丈夫</small></label><div class="opts" data-o="photo">' + ['あり(LINE で送ります)', 'なし'].map(function (v) { return '<button type="button" class="' + (O.photo === v ? 'on' : '') + '" data-v="' + esc(v) + '">' + esc(v) + '</button>'; }).join('') + '</div>';
      h += '<label>何人ぶん <small>何人ぶんでも、ひとりずつの手紙になります(2人目からは LINE で)</small><select data-f="count">' + [1, 2, 3, 4, 5, 6, 8, 10].map(function (n) { return '<option value="' + n + '"' + (+O.count === n ? ' selected' : '') + '>' + n + '人ぶん</option>'; }).join('') + '</select></label>';
      h += '<p class="note">写真は この画面では えらびません。注文の文を LINE で送るときに、いっしょに送ってください。</p>';
      h += '<div class="err" id="hanaErr"></div><div class="row2"><button type="button" class="sec" data-act="back">← もどる</button><button type="button" class="pri" data-act="next">確認へ →</button></div>';
    } else {
      O = payStep(O);
      var sm = CFG['見本'][O.sample] || {}, line = RC['LINE'];
      h += '<div class="sum"><dl>' + [['注文番号', O.id], ['お店', sp['絵文字'] + ' ' + O.shopName], ['見本', sm.label + '(' + sm.note + ')'], ['どんな時', O.occasion], ['贈る相手', O.to], ['送り主', O.from], ['ひとこと', O.message], ['えらび方', styleText(O)], ['写真', O.photo], ['人数', O.count + '人ぶん'], ['料金', priceText(O)], ['お届け', RC['お届け']]].map(function (r) { return '<dt>' + esc(r[0]) + '</dt><dd>' + esc(r[1]) + '</dd>'; }).join('') + '</dl></div>';
      h += '<label>注文の文 <small>これを LINE に貼りつけて送ります</small><textarea readonly id="hanaText">' + esc(orderText(O)) + '</textarea></label>';
      h += '<button type="button" class="big pri" data-act="copy" style="display:block;width:100%;margin-top:10px">📋 注文の文をコピー</button><div class="ok" id="hanaOk" role="status"></div>';
      if (line) h += '<button type="button" class="big line" data-act="line">LINE をひらく(コピーしてから)</button><p class="note">LINE がひらいたら、トークに貼りつけて送ってください。写真も いっしょにどうぞ。</p>';
      else h += '<p class="free" style="margin-top:10px">LINE の受付は準備中です。ホームページで見本を見られます</p><button type="button" class="big hp" data-act="hp">ホームページのフラワーレターをひらく ↗</button>';
      h += '<p class="note">名前やメッセージは、この画面の中だけにあります(どこにも送っていません・ページを閉じると消えます)。送るのは あなたが LINE に貼ったときだけです。</p>';
      h += '<div class="row2"><button type="button" class="sec" data-act="back">← 直す</button><button type="button" class="sec" data-act="clear">入力を消す</button></div>';
    }
    UI.sheet.innerHTML = '<div class="hs">' + h + '</div>';
    bind();
  }
  function styleText(O) { return O.mode === '自分でえらぶ' ? '自分でえらぶ(書体: ' + (O.font || 'おまかせ') + '・色: ' + (O.color || 'おまかせ') + '・飾り: ' + (O.deco || 'おまかせ') + ')' : O.mode; }
  function priceText(O) { return (O.price ? O.price.toLocaleString() + '円' : '0円') + '(' + O.pay.label + ')'; }
  function orderText(O) {
    var sm = CFG['見本'][O.sample] || {}, sp = CFG['お店'][CUR];
    return ['【フラワーレターの注文】', '(オブラ・エテルナ 花の街道 ' + sp['名前'] + ' より)', '注文番号: ' + O.id, '見本: ' + sm.label + '(' + sm.note + ')', 'どんな時: ' + O.occasion, '贈る相手: ' + O.to, '送り主: ' + O.from, 'ひとこと:', O.message, 'えらび方: ' + styleText(O), '写真: ' + O.photo, '人数: ' + O.count + '人ぶん', '料金: ' + priceText(O), '', O.photo.indexOf('あり') === 0 ? '写真は このあと送ります。' : ''].join('\n').replace(/\n+$/, '');
  }
  function bind() {
    var el = UI.sheet, O = ORDER;
    el.querySelectorAll('[data-k]').forEach(function (b) { b.onclick = function () { O.sample = b.getAttribute('data-k'); if (!O.occTouched) O.occasion = occasionOfSample(O.sample, CFG['お店'][CUR]); render(); }; });
    el.querySelectorAll('[data-f]').forEach(function (inp) {
      var f = inp.getAttribute('data-f');
      var up = function () { O[f] = f === 'count' ? +inp.value : inp.value; if (f === 'message') cnt(); if (f === 'occasion') O.occTouched = true; };
      inp.addEventListener('input', up); inp.addEventListener('change', up);
    });
    function cnt() { var c = document.getElementById('hanaCnt'); if (!c) return; var n = Array.from ? Array.from(O.message).length : O.message.length, lim = CFG['注文で聞くこと']['言葉の目安']; c.textContent = n + ' 字' + (n > lim ? '(' + lim + '字を こえると 小さい字になります)' : ''); }
    cnt();
    el.querySelectorAll('[data-o]').forEach(function (g) { var f = g.getAttribute('data-o'); g.querySelectorAll('button').forEach(function (b) { b.onclick = function () { O[f] = b.getAttribute('data-v'); render(); }; }); });
    el.querySelectorAll('[data-act]').forEach(function (b) {
      b.onclick = function () {
        var a = b.getAttribute('data-act');
        if (a === 'close') closeSheet();
        else if (a === 'hp') window.open(CFG['受付']['ホームページ'], '_blank', 'noopener');
        else if (a === 'back') { STEP = Math.max(1, STEP - 1); render(); }
        else if (a === 'next') {
          if (STEP === 2) {
            var miss = []; if (!O.to.trim()) miss.push('贈る相手のお名前'); if (!O.from.trim()) miss.push('送り主のお名前'); if (!O.message.trim()) miss.push('ひとこと');
            if (miss.length) { document.getElementById('hanaErr').textContent = miss.join('・') + ' を書いてください'; return; }
          }
          STEP = Math.min(3, STEP + 1); render(); var hs = el.querySelector('.hs'); if (hs) hs.scrollTop = 0;
        }
        else if (a === 'copy' || a === 'line') {
          copyText(orderText(O), function (ok) {
            var m = document.getElementById('hanaOk'); if (m) m.textContent = ok ? 'コピーしました。LINE のトークに貼りつけてください' : 'コピーできませんでした。上の文を長押しして コピーしてください';
            if (ok) burst();
            if (a === 'line' && CFG['受付']['LINE']) window.open(CFG['受付']['LINE'], '_blank', 'noopener');      // ★ アドレスに 名前や言葉は 付けない
          });
        }
        else if (a === 'clear') { ORDER = newOrder(CUR); STEP = 1; render(); }
      };
    });
  }
  function burst() {          // コピーできたら 花が ふってくる(ちょっとした お祝い)
    var E = ['🌸', '🌷', '💐', '🌼', '💗', '🌹'];
    for (var i = 0; i < 18; i++) { var sp = document.createElement('span'); sp.className = 'pt'; sp.setAttribute('aria-hidden', 'true'); sp.textContent = E[i % E.length]; sp.style.left = (4 + Math.random() * 88) + 'vw'; sp.style.animationDelay = (Math.random() * 0.6).toFixed(2) + 's'; UI.sheet.appendChild(sp); }
    setTimeout(function () { UI.sheet.querySelectorAll('.pt').forEach(function (e) { e.remove(); }); }, 3000);
  }
  function copyText(t, cb) {
    function fallback() {
      try { var ta = document.getElementById('hanaText'); if (!ta) { cb(false); return; } ta.removeAttribute('readonly'); ta.select(); ta.setSelectionRange(0, 99999); var ok = document.execCommand('copy'); ta.setAttribute('readonly', ''); cb(!!ok); } catch (e) { cb(false); }
    }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { cb(true); }, fallback); return; } } catch (e) {}
    fallback();
  }

  // ================= 島に差しこむ =================
  if (OFF) return;
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: '花の街道',
    build: function (host) { H = host; THREE = host.THREE; if (CFG && !built) buildAll(); },
    night: function (n) { applyNight(n); },
    tick: tick,
    walk: walk, ground: ground,
    noTree: noTree,
    mini: drawMini,
    info: function () { return { ok: S.ok, tri: Math.round(S.tri), shops: S.shops.length, ms: S.ms, posters: !!S.posters, halos: HALO.length }; }
  });
  window.OBRA_hana = function () { return S; };      // 確かめ用
  S.U = U; S.miniDraw = function () { return !!MINI; };
  S.walk = walk; S.ground = ground; S.open = function (i) { openSheet(i); }; S.close = closeSheet; S.order = function () { return ORDER; }; S.text = function () { return ORDER ? orderText(ORDER) : ''; };
  S.at = function (t) { return at(t); }; S.len = function () { return LN ? LN.len : 0; }; S.cfg = function () { return CFG; }; S.obst = function (x, y) { return obstAt(x, y); };
  S.door = function (i) { var r = S.shops[i]; return { x: r.x - r.vx * 1.6, y: r.y - r.vy * 1.6, inX: r.x + r.vx * 3, inY: r.y + r.vy * 3, yaw: Math.atan2(-r.vx, r.vy), z: r.z }; };
})();
