/* オブラ・エテルナ 島の会社 ROUGEX TREE(ルージェックス ツリー)(2026-12-06 会社係)
   ノブさん「島の中に小さな会社を。親会社は ROGUE PINK。バーチャルの会社で、お金は一切動かさない。社長は俺(似せなくていい)。
    社員が外から『何やってるのかな』と見える形に。服は自由、ただしロゴを必ずどこかに」
   2026-12-06 夜 ノブさんの注文で作り直し:「島の入口(洞窟の到着口)から浜へ出た瞬間に見える所。会社から海がよく見える。
    3階建てくらいの おしゃれで いびつな形の木の建物。中は分かりやすく(窓・階段・踊り場・手すり)。1階=受付と 期間限定のロゴの服のお店、
    入口の前に大きな木のテラス(真四角にしない・パーゴラ・南国の植物・テーブル)。2階=大きなテラス。3階=アトリエ風の休む所。
    屋上=色のタイルとフェンス(島の見どころが見える)。看板。誰でも書ける伝言板(島には ノブさんが OK した伝言だけ)」
   ・設計図: kaisha.json(会社・建物の場所・社員の見た目)/ いまの様子: kaisha_ima.json / 飾り: kaisha_kazari.json(デザイン係が変える)
     ページを開いたときと 5分ごとに ima と kazari を読み直す(なくても・こわれていても 島は動く)。書き方は docs/kaisha.md。
   ・建物: 階段の塔(まん中の芯)のまわりに、2階・3階を 少しずつ回して重ねた形。階段は 折り返し(とちゅうに平らな踊り場・手すり)。
   ・人: 社長+社員 8人。1人を1つの形にまとめ、腕・足・持ち物は 描く側(シェーダー)で動かす(描く回数は 1人1回)。
     状態: 席=机でパソコン / 会議=会議の机 / 飾りつけ=歩き回って飾る / 休憩=3階でくつろぐ / 受付=1階の受付 / 帰宅=いない。
     状態の時刻が 30時間より古いときは 休憩 にする(席だけは 古くても 席で作業を続ける ── まとめ役 2026-12-06)。
   ・重さ: 形は材料ごとに まとめる。中の家具・人・掲示板は 近く(120m)だけ描く。影なし。
   座標: データは x=東・y=北。three.js では (x, 高さ, -y)。古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。
   試し: ?kaisha=0 を付けると この部品を作らない(重さの比べ用)。 */
(function () {
  'use strict';
  var OFF = /[?&]kaisha=0/.test(location.search);
  var CFG = null, IMA = null, KAZ = null, H = null, THREE = null, built = false;
  var S = { ok: false, tri: 0, ms: 0, calls: 0 };
  var HOUR = 3600 * 1000, OLD = 30 * HOUR;          // 30時間より古い状態は 休憩(席は べつ)
  var SATSUEI = /[?&]satsuei=1/.test(location.search);       // 撮影モード(?satsuei=1): 社員も 吹き出しも 消す
  var STATES = { '席': 1, '会議': 1, '飾りつけ': 1, '休憩': 1, '受付': 1, '帰宅': 1, '花火': 1 };

  function getJSON(name, bust) {
    return fetch(name + (bust ? '?t=' + Date.now() : '')).then(function (r) { if (!r.ok) throw new Error(name); return r.json(); });
  }
  if (!OFF && window.fetch) {
    getJSON('kaisha.json', true).then(function (j) { CFG = j; if (H && !built) buildAll(); }).catch(function (e) { console.error('会社の設計図', e); });
    getJSON('kaisha_ima.json', true).then(function (j) { if (S.manual) return; IMA = j; if (built) { applyIma(); drawScore(); } }).catch(function () { IMA = null; });
    getJSON('kaisha_kazari.json', true).then(function (j) { KAZ = j; if (built) buildDecor(); }).catch(function () { KAZ = null; });
  }

  // ================= 小さな道具 =================
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var R = mulberry(71206);
  function col(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }
  function mul(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function jit(c, k) { var f = 1 + (R() - 0.5) * k; return [c[0] * f, c[1] * f, c[2] * f]; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function wrapA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  function hT(x, y) { return H.hTerrain(x, y); }
  function esc(s) { return String(s === undefined || s === null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function okHex(v, d) { return (typeof v === 'string' && /^#[0-9a-fA-F]{6}$/.test(v)) ? v : d; }
  function okText(v, n) { if (v === undefined || v === null) return ''; return String(v).replace(/[\u0000-\u001f\u007f<>]/g, '').trim().slice(0, n); }
  function toMs(s) { if (typeof s === 'number') return s; var t = Date.parse(s); return isNaN(t) ? 0 : t; }
  function agoText(ms) {
    if (!ms) return ''; var d = (Date.now() - ms) / 60000;
    if (d < 1) return 'いま'; if (d < 60) return Math.floor(d) + '分前'; if (d < 60 * 24) return Math.floor(d / 60) + '時間前'; return Math.floor(d / 1440) + '日前';
  }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, rep) {
    var t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = 4; t.userData.moyou = false; return t;      // あとで描きかえる絵なので 模様係(moyou.js)に あずけない
  }
  var FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic",system-ui,sans-serif';
  var FONTL = '"Avenir Next","Futura","Helvetica Neue",Arial,sans-serif';
  function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
  function fitText(g, t, maxW) { if (g.measureText(t).width <= maxW) return t; var s = t; while (s.length > 1 && g.measureText(s + '…').width > maxW) s = s.slice(0, -1); return s + '…'; }

  // ================= 場所の決まり(枠) =================
  //   K = 階段の塔のまん中。どの階も「K を原点に、a = 入口から見て右・b = 奥」の向き。2階・3階は K のまわりに 回してある。
  var FR = [], K = null, Z = [], FH = 3.6, ZLOW = 0;
  function frame(rotDeg) {
    var th = (CFG['建物']['正面の向き'] || 225) * Math.PI / 180, Fx = Math.sin(th), Fy = Math.cos(th);       // 正面(外へ)
    var bx = -Fx, by = -Fy, ux = by, uy = -bx;                                                            // b = 奥・a = 右
    var r = (rotDeg || 0) * Math.PI / 180, c = Math.cos(r), s = Math.sin(r);
    return { ux: ux * c + bx * s, uy: uy * c + by * s, bx: -ux * s + bx * c, by: -uy * s + by * c };
  }
  function P(f, a, b, z) { return [K.x + f.ux * a + f.bx * b, K.y + f.uy * a + f.by * b, z]; }
  function inv(f, x, y) { var dx = x - K.x, dy = y - K.y; return { a: dx * f.ux + dy * f.uy, b: dx * f.bx + dy * f.by }; }
  function dirYaw(f, da, db) { var x = f.ux * da + f.bx * db, y = f.uy * da + f.by * db; return Math.atan2(x, -y); }    // three.js の回し方(+z が前の形を その向きへ)

  // ================= 部屋の並び(LAYOUT) =================
  //   すべて K の枠(塔の中心が 0,0)。1F は回さない、2F・3F は それぞれの回しの枠。単位 m。
  var CORE = { a0: -1.5, a1: 1.5, b0: -2.35, b1: 2.35, run: 2.7, fa: [0.1, 1.35], fb: [-1.35, -0.1], land: 0.35 };   // 折り返し階段: 右の段(上り前半)→ 奥の踊り場 → 左の段(上り後半)
  var FL = [
    { name: '1階', a0: -1.5, a1: 13.5, b0: -7.8, b1: 2.35 },
    { name: '2階', a0: -1.5, a1: 9.5, b0: -6.4, b1: 2.35 },
    { name: '3階', a0: -1.5, a1: 8.5, b0: -7.4, b1: 2.35, lean: 0.75 },
    { name: '屋上', a0: -1.5, a1: 8.5, b0: -7.4, b1: 2.35 }
  ];
  var WT = 0.2;   // 壁の厚み
  // 戸口(歩いて通れる所): 階・壁(f=前 b0 / r=右 a1 / l=左 a0 / k=奥 b1)・はば
  var DOORS = [
    { fl: 0, w: 'f', s0: 3.2, s1: 5.4 },            // 1階の入口
    { fl: 1, w: 'r', s0: -4.2, s1: -1.2 },          // 2階 → 右のテラス
    { fl: 1, w: 'f', s0: 5.6, s1: 7.2 },            // 2階 → 前のテラス
    { fl: 3, w: 'hut', s0: -1.35, s1: -0.1 }        // 屋上の 階段小屋の戸
  ];
  // 窓(大きさを ばらばらに): 階・壁・はば・高さ(床から)
  var WINS = [
    { fl: 0, w: 'f', s0: 6.2, s1: 12.9, z0: 0.35, z1: 2.95 },  { fl: 0, w: 'f', s0: -0.9, s1: 2.4, z0: 1.0, z1: 2.7 },
    { fl: 0, w: 'r', s0: -6.6, s1: -3.0, z0: 0.9, z1: 2.7 },    { fl: 0, w: 'r', s0: -1.6, s1: 1.4, z0: 1.6, z1: 2.5 },
    { fl: 0, w: 'k', s0: 4.2, s1: 5.4, z0: 1.4, z1: 2.8 },      { fl: 0, w: 'l', s0: -7.0, s1: -5.6, z0: 1.7, z1: 2.6 },
    { fl: 1, w: 'f', s0: -0.6, s1: 4.6, z0: 0.9, z1: 2.6 },     { fl: 1, w: 'f', s0: 7.8, s1: 8.8, z0: 1.7, z1: 2.7 },
    { fl: 1, w: 'r', s0: 0.2, s1: 1.5, z0: 0.6, z1: 3.0 },      { fl: 1, w: 'k', s0: 2.4, s1: 4.2, z0: 1.5, z1: 2.4 }, { fl: 1, w: 'k', s0: 6.0, s1: 8.6, z0: 0.9, z1: 2.9 },
    { fl: 1, w: 'l', s0: -5.0, s1: -4.0, z0: 1.6, z1: 2.6 },
    { fl: 2, w: 'f', s0: -0.8, s1: 8.0, z0: 0.08, z1: 3.3, big: 1 },
    { fl: 2, w: 'r', s0: -6.2, s1: -1.6, z0: 0.7, z1: 2.9 },    { fl: 2, w: 'k', s0: 2.6, s1: 3.6, z0: 1.2, z1: 2.9 }, { fl: 2, w: 'k', s0: 5.4, s1: 7.6, z0: 1.9, z1: 2.8 },
    { fl: 2, w: 'l', s0: -6.4, s1: -3.4, z0: 1.0, z1: 2.4 }
  ];

  // ================= 形をまとめる =================
  //   データの座標 [x, y(北), z(高さ)] → three の (x, z, -y)
  function G(name) { this.p = []; this.n = []; this.u = []; this.c = []; this.name = name; }
  var Z2 = [0, 0];
  G.prototype.tri = function (a, b, c, cl, ua, ub, uc) {
    var ax = a[0], ay = a[2], az = -a[1], bx = b[0], by = b[2], bz = -b[1], cx = c[0], cy = c[2], cz = -c[1];
    var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= L; ny /= L; nz /= L;
    if (ax !== ax || ay !== ay || az !== az || bx !== bx || by !== by || cx !== cx || cy !== cy || bz !== bz || cz !== cz) { if (!S.nanStack) S.nanStack = (new Error()).stack; return; }
    this.p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    for (var i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(cl[0], cl[1], cl[2]); }
    ua = ua || Z2; ub = ub || Z2; uc = uc || Z2;
    this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };
  // なめらかな面用: 頂点ごとの向き(n)と色
  G.prototype.triN = function (a, b, c, na, nb, nc, ca, cb, cc) {
    var V = [a, b, c], N = [na, nb, nc], C = [ca, cb || ca, cc || ca];
    for (var i = 0; i < 3; i++) { var v = V[i], n = N[i]; if (v[0] !== v[0] || v[1] !== v[1] || v[2] !== v[2]) return; }
    for (i = 0; i < 3; i++) { this.p.push(V[i][0], V[i][2], -V[i][1]); this.n.push(N[i][0], N[i][2], -N[i][1]); this.c.push(C[i][0], C[i][1], C[i][2]); this.u.push(0, 0); }
  };
  G.prototype.quad = function (a, b, c, d, cl, uv) { if (uv) { this.tri(a, b, c, cl, uv[0], uv[1], uv[2]); this.tri(a, c, d, cl, uv[0], uv[2], uv[3]); } else { this.tri(a, b, c, cl); this.tri(a, c, d, cl); } };
  G.prototype.mesh = function (mat, parent, name) {
    if (!this.p.length) return null;
    for (var i = 0; i < this.p.length; i++) if (this.p[i] !== this.p[i]) { S.nan = (S.nan || []); S.nan.push(this.name + '@' + i); this.p[i] = 0; }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    var m = new THREE.Mesh(g, mat); m.matrixAutoUpdate = false; m.updateMatrix(); m.name = name || this.name || '';
    (parent || H.scene).add(m); S.tri += this.p.length / 9; this.p = []; this.n = []; this.u = []; this.c = []; return m; // 2026-12-21 組み立ての材料は もう使わないので捨てる(スマホの記憶のため)
  };
  // 板(木目の UV: 横 = 長さ(m)・縦 = 高さ(m))
  function wuv(L0, L1, z0, z1, k) { k = k || 0.5; return [[L0 * k, z0 * k], [L1 * k, z0 * k], [L1 * k, z1 * k], [L0 * k, z1 * k]]; }
  // 枠 f の中の 向きのそろった箱
  function box(g, f, a0, a1, b0, b1, z0, z1, cl, o) {
    o = o || {};
    var A = P(f, a0, b0, 0), B = P(f, a1, b0, 0), C = P(f, a1, b1, 0), D = P(f, a0, b1, 0), q = [A, B, C, D], L = [a1 - a0, b1 - b0];
    for (var i = 0; i < 4; i++) {
      var p = q[i], n = q[(i + 1) % 4], ln = L[i % 2], sh = i % 2 ? 0.9 : 0.97;
      if (o.skip && o.skip[i]) continue;
      g.quad([p[0], p[1], z0], [n[0], n[1], z0], [n[0], n[1], z1], [p[0], p[1], z1], mul(cl, sh), o.wood ? wuv(0, ln, z0, z1, o.wood) : null);
    }
    if (!o.noTop) g.quad([A[0], A[1], z1], [B[0], B[1], z1], [C[0], C[1], z1], [D[0], D[1], z1], mul(cl, 1.04), o.wood ? [[a0 * o.wood, b0 * o.wood], [a1 * o.wood, b0 * o.wood], [a1 * o.wood, b1 * o.wood], [a0 * o.wood, b1 * o.wood]] : null);
    if (o.bottom) g.quad([A[0], A[1], z0], [D[0], D[1], z0], [C[0], C[1], z0], [B[0], B[1], z0], mul(cl, 0.8));
  }
  // 円柱(a,b の まわり)
  function cyl(g, f, a, b, z0, z1, r0, r1, n, cl, cap) {
    var c = P(f, a, b, 0);
    for (var i = 0; i < n; i++) {
      var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2, c0 = Math.cos(a0), s0 = Math.sin(a0), c1 = Math.cos(a1), s1 = Math.sin(a1);
      g.quad([c[0] + c0 * r0, c[1] + s0 * r0, z0], [c[0] + c1 * r0, c[1] + s1 * r0, z0], [c[0] + c1 * r1, c[1] + s1 * r1, z1], [c[0] + c0 * r1, c[1] + s0 * r1, z1], mul(cl, 0.86 + 0.14 * Math.abs(c0 + c1) / 2));
      if (cap && r1 > 0.001) g.tri([c[0], c[1], z1], [c[0] + c0 * r1, c[1] + s0 * r1, z1], [c[0] + c1 * r1, c[1] + s1 * r1, z1], mul(cl, 1.05));
    }
  }
  // 2点の間の 細い角柱
  function beam(g, p, q, r, cl) {
    var dx = q[0] - p[0], dy = q[1] - p[1], dz = q[2] - p[2], L = Math.sqrt(dx * dx + dy * dy + dz * dz); if (!(L > 1e-5)) return; dx /= L; dy /= L; dz /= L;
    var ax = Math.abs(dz) > 0.9 ? [1, 0, 0] : [0, 0, 1];
    var e1 = [dy * ax[2] - dz * ax[1], dz * ax[0] - dx * ax[2], dx * ax[1] - dy * ax[0]], l1 = Math.hypot(e1[0], e1[1], e1[2]) || 1; e1 = [e1[0] / l1 * r, e1[1] / l1 * r, e1[2] / l1 * r];
    var e2 = [dy * e1[2] - dz * e1[1], dz * e1[0] - dx * e1[2], dx * e1[1] - dy * e1[0]];
    var C = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
    for (var i = 0; i < 4; i++) {
      var A = C[i], B = C[(i + 1) % 4];
      var o1 = [e1[0] * A[0] + e2[0] * A[1], e1[1] * A[0] + e2[1] * A[1], e1[2] * A[0] + e2[2] * A[1]], o2 = [e1[0] * B[0] + e2[0] * B[1], e1[1] * B[0] + e2[1] * B[1], e1[2] * B[0] + e2[2] * B[1]];
      g.quad([p[0] + o1[0], p[1] + o1[1], p[2] + o1[2]], [p[0] + o2[0], p[1] + o2[1], p[2] + o2[2]], [q[0] + o2[0], q[1] + o2[1], q[2] + o2[2]], [q[0] + o1[0], q[1] + o1[1], q[2] + o1[2]], mul(cl, i % 2 ? 0.88 : 1));
    }
  }
  var ICO = (function () {
    var t = (1 + Math.sqrt(5)) / 2, v = [[-1, t, 0], [1, t, 0], [-1, -t, 0], [1, -t, 0], [0, -1, t], [0, 1, t], [0, -1, -t], [0, 1, -t], [t, 0, -1], [t, 0, 1], [-t, 0, -1], [-t, 0, 1]].map(function (q) { var l = Math.hypot(q[0], q[1], q[2]); return [q[0] / l, q[2] / l, q[1] / l]; });
    var f = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    return { v: v, f: f };
  })();
  function ball(g, x, y, z, rx, rz, cl) {
    ICO.f.forEach(function (f) {
      var a = ICO.v[f[0]], b = ICO.v[f[1]], c = ICO.v[f[2]], sh = 0.8 + 0.3 * ((a[2] + b[2] + c[2]) / 3 + 1) / 2;
      g.tri([x + a[0] * rx, y + a[1] * rx, z + a[2] * rz], [x + b[0] * rx, y + b[1] * rx, z + b[2] * rz], [x + c[0] * rx, y + c[1] * rx, z + c[2] * rz], mul(cl, sh));
    });
  }
  function ballF(g, f, a, b, z, rx, rz, cl) { var p = P(f, a, b, 0); ball(g, p[0], p[1], z, rx, rz, cl); }
  // 縦の板(壁に貼る絵・看板)。(a0,b0)→(a1,b1) の線の上、z0〜z1。uv = [u0,v0,u1,v1]
  function panel(g, f, a0, b0, a1, b1, z0, z1, uv, cl) {
    var A = P(f, a0, b0, 0), B = P(f, a1, b1, 0);
    g.quad([A[0], A[1], z0], [B[0], B[1], z0], [B[0], B[1], z1], [A[0], A[1], z1], cl || [1, 1, 1], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]);
  }
  // 平らな面(枠 f の 4点)
  function flat(g, f, pts, z, cl, uvk) {
    var Q = pts.map(function (q) { return P(f, q[0], q[1], typeof z === 'function' ? z(q[0], q[1]) : z); });
    var U = uvk ? pts.map(function (q) { return [q[0] * uvk, q[1] * uvk]; }) : null;
    for (var i = 1; i < Q.length - 1; i++) g.tri(Q[0], Q[i], Q[i + 1], cl, U ? U[0] : null, U ? U[i] : null, U ? U[i + 1] : null);
  }

  // ================= 絵 =================
  // 木の板(白黒。頂点の色で 色をつける)
  function plankTex() {
    var c = canvas(256, 256), g = c.getContext('2d'), r = mulberry(5);
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 8; i++) {
      var x = i * 32, v = 200 + Math.floor(r() * 50);
      g.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; g.fillRect(x, 0, 32, 256);
      for (var k = 0; k < 22; k++) { var yy = r() * 256, w = 1 + r() * 2; g.fillStyle = 'rgba(80,80,80,' + (0.05 + r() * 0.08) + ')'; g.fillRect(x + 3 + r() * 26, yy, w, 18 + r() * 60); }
      g.fillStyle = 'rgba(40,40,40,0.55)'; g.fillRect(x, 0, 1.5, 256);
      var cut = r() * 256; g.fillRect(x, cut, 32, 1.2);
    }
    return tex(c, true, true);
  }
  // ロゴの色ちがい(R のマーク 13色・ROGUE PINK の字 13色)を 1まいの絵に。左上の白い所は ふつうの面が使う
  var LOGO = { img: null, word: null, ready: false, names: [], tex: null, cv: null };
  var LOGO_DEF = { 'ピンク': ['#ff2e88'], '白': ['#ffffff'], '黒': ['#17171c'], '金': ['#f8e39a', '#b8862b'], '銀': ['#f4f6f8', '#8e96a3'], 'ネオン': ['#3dffa2'], 'ネオンピンク': ['#ff4fd8'], 'ミント': ['#7ff0d0'], 'ホロ': ['#ff7ad9', '#6ff7ff'], '赤': ['#e63946'], '紺': ['#1d2a5c'], 'オレンジ': ['#ff8a1f'], 'ラベンダー': ['#b79cff'] };
  function logoColors() {
    var d = {}, src = (CFG && CFG['ロゴの色ちがい']) || {};
    Object.keys(LOGO_DEF).forEach(function (k) { d[k] = LOGO_DEF[k]; });
    Object.keys(src).forEach(function (k) { var v = src[k]; if (v && typeof v === 'object' && okHex(v['色'])) d[k] = v['色2'] && okHex(v['色2']) ? [v['色'], v['色2']] : [v['色']]; });
    return d;
  }
  function fillLogo(g, x, y, w, h, cols) {
    if (cols.length > 1) { var gr = g.createLinearGradient(x, y, x + w * 0.4, y + h); gr.addColorStop(0, cols[0]); gr.addColorStop(0.55, cols[1]); gr.addColorStop(1, cols[0]); g.fillStyle = gr; }
    else g.fillStyle = cols[0];
    g.fillRect(x, y, w, h);
  }
  function drawMark(g, x, y, s, cols) {         // R のマークを 色で(絵が まだのときは 字の R)
    var t = canvas(Math.ceil(s), Math.ceil(s)), tg = t.getContext('2d');
    if (LOGO.img) { var iw = LOGO.img.width, ih = LOGO.img.height, k = Math.min(s / iw, s / ih); tg.drawImage(LOGO.img, (s - iw * k) / 2, (s - ih * k) / 2, iw * k, ih * k); }
    else { tg.fillStyle = '#fff'; tg.font = '900 ' + Math.round(s * 0.92) + 'px ' + FONTL; tg.textAlign = 'center'; tg.textBaseline = 'middle'; tg.fillText('R', s / 2, s * 0.54); }
    tg.globalCompositeOperation = 'source-in'; fillLogo(tg, 0, 0, s, s, cols);
    g.drawImage(t, x, y);
  }
  function drawWord(g, x, y, w, h, cols, text) {     // ROGUE PINK の字(text があれば その字)
    var t = canvas(Math.ceil(w), Math.ceil(h)), tg = t.getContext('2d');
    if (LOGO.word && !text) { var iw = LOGO.word.width, ih = LOGO.word.height, k = Math.min(w / iw, h / ih); tg.drawImage(LOGO.word, (w - iw * k) / 2, (h - ih * k) / 2, iw * k, ih * k); }
    else { tg.fillStyle = '#fff'; tg.font = '800 ' + Math.round(h * 0.78) + 'px ' + FONTL; tg.textAlign = 'center'; tg.textBaseline = 'middle'; try { tg.letterSpacing = Math.round(h * 0.08) + 'px'; } catch (e) {} tg.fillText(text || 'ROGUE PINK', w / 2, h * 0.54); }
    tg.globalCompositeOperation = 'source-in'; fillLogo(tg, 0, 0, w, h, cols);
    g.drawImage(t, x, y);
  }
  function logoAtlas() {
    if (!LOGO.cv) { LOGO.cv = canvas(1024, 1024); LOGO.tex = tex(LOGO.cv, true); LOGO.tex.anisotropy = 4; }
    var g = LOGO.cv.getContext('2d'), C = logoColors(); LOGO.names = Object.keys(C).slice(0, 16);
    g.clearRect(0, 0, 1024, 1024);
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 24, 24);
    LOGO.names.forEach(function (nm, i) {
      drawMark(g, (i % 8) * 128 + 10, 32 + Math.floor(i / 8) * 128 + 10, 108, C[nm]);
      drawWord(g, (i % 2) * 512 + 8, 300 + Math.floor(i / 2) * 64 + 6, 496, 52, C[nm]);
    });
    LOGO.tex.needsUpdate = true;
  }
  var UVW = [12 / 1024, 1 - 12 / 1024];        // 白い所
  function markUV(nm) { var i = Math.max(0, LOGO.names.indexOf(nm)); var x = (i % 8) * 128, y = 32 + Math.floor(i / 8) * 128; return [(x + 6) / 1024, 1 - (y + 122) / 1024, (x + 122) / 1024, 1 - (y + 6) / 1024]; }
  function wordUV(nm) { var i = Math.max(0, LOGO.names.indexOf(nm)); var x = (i % 2) * 512, y = 300 + Math.floor(i / 2) * 64; return [(x + 4) / 1024, 1 - (y + 62) / 1024, (x + 508) / 1024, 1 - (y + 2) / 1024]; }
  function loadLogos(done) {
    var left = 2;
    function one() { if (--left === 0) { LOGO.ready = true; done(); } }
    var a = new Image(); a.onload = function () { LOGO.img = a; one(); }; a.onerror = one; a.src = 'kaisha/logo-mark.png';
    var b = new Image(); b.onload = function () { LOGO.word = b; one(); }; b.onerror = one; b.src = 'kaisha/logo-wordmark.png';
  }

  // 看板の絵(1024 四方): 屋上の看板・入口の札・掲示板の見出し・お店の札・壁の大きな R・見どころの矢印 など
  var SIGN = { cv: null, tex: null };
  var SG = {      // [x, y, w, h]
    roof: [0, 0, 1024, 168], plaque: [0, 168, 512, 128], shop: [512, 168, 512, 128], junbi: [0, 296, 256, 128], wallR: [256, 296, 256, 256],
    recR: [512, 296, 256, 256], wb: [768, 296, 256, 192], msgHead: [0, 424, 256, 128], arrowT: [0, 552, 512, 80], arrowX: [512, 552, 512, 80],
    arrowW: [0, 632, 512, 80], game: [512, 632, 256, 256], tag: [768, 632, 256, 128], tee: [768, 760, 256, 128]
  };
  function sgUV(k) { var r = SG[k]; return [r[0] / 1024, 1 - (r[1] + r[3]) / 1024, (r[0] + r[2]) / 1024, 1 - r[1] / 1024]; }
  function sgUVflip(k) { var u = sgUV(k); return [u[2], u[1], u[0], u[3]]; }
  function drawSigns() {
    if (!SIGN.cv) { SIGN.cv = canvas(1024, 1024); SIGN.tex = tex(SIGN.cv, true); }
    var g = SIGN.cv.getContext('2d'), r;
    g.clearRect(0, 0, 1024, 1024);
    // 屋上の看板: うすい木の板の上に 字(夜は 字だけ 光る → 光る絵は SIGN と同じ)
    r = SG.roof; g.fillStyle = '#1b1d24'; g.fillRect(r[0], r[1], r[2], r[3]);
    drawMark(g, r[0] + 26, r[1] + 22, 124, ['#ff2e88']);
    g.fillStyle = '#ffffff'; g.font = '700 98px ' + FONTL; g.textAlign = 'left'; g.textBaseline = 'middle'; try { g.letterSpacing = '14px'; } catch (e) {}
    g.fillText('ROUGEX TREE', r[0] + 176, r[1] + r[3] / 2 + 4); try { g.letterSpacing = '0px'; } catch (e) {}
    // 入口の札
    r = SG.plaque; g.fillStyle = '#c9a46a'; g.fillRect(r[0], r[1], r[2], r[3]); g.fillStyle = '#2a2016'; g.fillRect(r[0] + 6, r[1] + 6, r[2] - 12, r[3] - 12);
    drawMark(g, r[0] + 20, r[1] + 18, 92, ['#f8e39a', '#b8862b']);
    g.fillStyle = '#f3e3c0'; g.font = '700 46px ' + FONTL; g.textAlign = 'left'; g.fillText('ROUGEX TREE', r[0] + 128, r[1] + 52);
    g.fillStyle = '#e9b8cc'; g.font = '600 26px ' + FONTL; g.fillText('by ROGUE PINK', r[0] + 130, r[1] + 96);
    // 期間限定のお店の札
    r = SG.shop; g.fillStyle = '#ff2e88'; g.fillRect(r[0], r[1], r[2], r[3]);
    g.fillStyle = '#fff'; g.font = '800 50px ' + FONTL; g.textAlign = 'center'; g.fillText('POP-UP STORE', r[0] + r[2] / 2, r[1] + 48);
    g.font = '700 32px ' + FONT; g.fillText('期間限定 ロゴの服', r[0] + r[2] / 2, r[1] + 98);
    // 準備中
    r = SG.junbi; g.fillStyle = '#fffaf0'; g.fillRect(r[0], r[1], r[2], r[3]); g.strokeStyle = '#ff2e88'; g.lineWidth = 6; g.strokeRect(r[0] + 6, r[1] + 6, r[2] - 12, r[3] - 12);
    g.fillStyle = '#2b2116'; g.font = '800 46px ' + FONT; g.fillText('準備中', r[0] + r[2] / 2, r[1] + 58); g.font = '600 20px ' + FONT; g.fillStyle = '#7a6660'; g.fillText('いまは 見るだけです', r[0] + r[2] / 2, r[1] + 100);
    // 壁の大きな R(金)・受付の R(ピンク)
    r = SG.wallR; drawMark(g, r[0] + 18, r[1] + 18, 220, ['#f8e39a', '#b8862b']);
    r = SG.recR; g.fillStyle = '#f6f1e8'; g.fillRect(r[0], r[1], r[2], r[3]); drawMark(g, r[0] + 48, r[1] + 28, 160, ['#ff2e88']);
    g.fillStyle = '#1b1d24'; g.font = '700 26px ' + FONTL; g.fillText('ROUGEX TREE', r[0] + 128, r[1] + 226);
    // ホワイトボード(会議の らくがき)
    r = SG.wb; g.fillStyle = '#fbfbf8'; g.fillRect(r[0], r[1], r[2], r[3]);
    g.strokeStyle = '#2f5fa8'; g.lineWidth = 4; g.beginPath(); g.arc(r[0] + 60, r[1] + 60, 30, 0, 6.3); g.stroke();
    g.strokeStyle = '#ff2e88'; g.beginPath(); g.moveTo(r[0] + 100, r[1] + 60); g.lineTo(r[0] + 160, r[1] + 40); g.lineTo(r[0] + 200, r[1] + 90); g.stroke();
    g.fillStyle = '#2b2a2e'; g.font = '700 22px ' + FONT; g.textAlign = 'left'; g.fillText('あたらしい あそび?', r[0] + 20, r[1] + 130); g.fillStyle = '#d0413a'; g.fillText('★ わらえる', r[0] + 20, r[1] + 164);
    for (var i = 0; i < 4; i++) { g.fillStyle = ['#ffd84a', '#7ff0d0', '#ffb3d1', '#b79cff'][i]; g.fillRect(r[0] + 150 + (i % 2) * 48, r[1] + 110 + Math.floor(i / 2) * 40, 40, 34); }
    // 伝言板の見出し
    r = SG.msgHead; g.fillStyle = '#2d4a3e'; g.fillRect(r[0], r[1], r[2], r[3]); g.fillStyle = '#f6efe0'; g.textAlign = 'center'; g.font = '800 34px ' + FONT; g.fillText('みんなの伝言板', r[0] + 128, r[1] + 52); g.font = '600 20px ' + FONTL; g.fillStyle = '#ffb3d1'; g.fillText('MESSAGE BOARD', r[0] + 128, r[1] + 94);
    // 見どころの矢印
    [['arrowT', '木のタワー'], ['arrowX', '大きな木'], ['arrowW', 'あそびの島']].forEach(function (q) {
      r = SG[q[0]]; g.fillStyle = '#f3e3c0'; g.beginPath(); g.moveTo(r[0] + 4, r[1] + 6); g.lineTo(r[0] + r[2] - 60, r[1] + 6); g.lineTo(r[0] + r[2] - 4, r[1] + r[3] / 2); g.lineTo(r[0] + r[2] - 60, r[1] + r[3] - 6); g.lineTo(r[0] + 4, r[1] + r[3] - 6); g.closePath(); g.fill();
      g.fillStyle = '#3a2a1a'; g.font = '800 40px ' + FONT; g.textAlign = 'left'; g.fillText(q[1], r[0] + 24, r[1] + r[3] / 2 + 2);
    });
    // ボードゲームの盤
    r = SG.game; g.fillStyle = '#f4ead2'; g.fillRect(r[0], r[1], r[2], r[3]);
    var cc = ['#ff2e88', '#2f5fa8', '#f9c80e', '#3fae6a'];
    for (i = 0; i < 28; i++) { var t = i / 28 * Math.PI * 2; g.fillStyle = cc[i % 4]; g.beginPath(); g.arc(r[0] + 128 + Math.cos(t) * 96, r[1] + 128 + Math.sin(t) * 96, 12, 0, 6.3); g.fill(); }
    drawMark(g, r[0] + 78, r[1] + 78, 100, ['#1b1d24']);
    // 値札・Tシャツの柄
    r = SG.tag; g.fillStyle = '#fff'; g.fillRect(r[0], r[1], r[2], r[3]); g.fillStyle = '#ff2e88'; g.fillRect(r[0], r[1], 18, r[3]); g.fillStyle = '#1b1d24'; g.font = '800 34px ' + FONTL; g.textAlign = 'center'; g.fillText('NEW', r[0] + 138, r[1] + 52); g.font = '700 24px ' + FONT; g.fillText('もうすぐ', r[0] + 138, r[1] + 96);
    r = SG.tee; g.fillStyle = '#111'; g.fillRect(r[0], r[1], r[2], r[3]); drawWord(g, r[0] + 8, r[1] + 40, 240, 48, ['#ff2e88']);
    SIGN.tex.needsUpdate = true;
  }

  // パソコンの画面(縦に流れる 9本: 人ごとに ちがう中身)
  var SCR = { cv: null, tex: null };
  function drawScreens() {
    var c = canvas(1152, 512), g = c.getContext('2d'), r = mulberry(17);
    var kinds = ['dash', 'bug', 'shield', 'game', 'trend', 'idea', 'doc', 'paint', 'shop'];
    kinds.forEach(function (k, i) {
      var x0 = i * 128;
      g.fillStyle = { dash: '#14182a', bug: '#101418', shield: '#04140c', game: '#1a1240', trend: '#fbfaf6', idea: '#fff8e6', doc: '#ffffff', paint: '#26222e', shop: '#fff4f9' }[k]; g.fillRect(x0, 0, 128, 512);
      for (var y = 6; y < 506; y += 14) {
        var w = 20 + r() * 90;
        if (k === 'bug') { g.fillStyle = r() < 0.2 ? '#ff5a6a' : (r() < 0.5 ? '#7fd6ff' : '#9aa3b5'); g.fillRect(x0 + 8 + (r() < 0.4 ? 10 : 0), y, w * 0.8, 6); }
        else if (k === 'shield') { g.fillStyle = r() < 0.15 ? '#ffd84a' : '#3dffa2'; g.fillRect(x0 + 8, y, w * 0.7, 5); }
        else if (k === 'dash') { if (y % 70 < 14) { g.fillStyle = ['#ff2e88', '#7ff0d0', '#ffd84a'][Math.floor(r() * 3)]; g.fillRect(x0 + 10, y, 30 + r() * 80, 26); } else { g.fillStyle = '#5a6380'; g.fillRect(x0 + 10, y, w * 0.6, 4); } }
        else if (k === 'game') { g.fillStyle = ['#ff2e88', '#ffd84a', '#3dffa2', '#6ff7ff'][Math.floor(r() * 4)]; g.fillRect(x0 + 8 + Math.floor(r() * 7) * 16, y, 14, 12); }
        else if (k === 'trend') { g.strokeStyle = '#ff2e88'; g.lineWidth = 3; if (y % 98 < 14) { g.beginPath(); g.moveTo(x0 + 8, y + 40); for (var q = 0; q < 6; q++) g.lineTo(x0 + 8 + q * 22, y + 40 - r() * 36); g.stroke(); } g.fillStyle = '#c8c0b0'; g.fillRect(x0 + 8, y, w * 0.5, 3); }
        else if (k === 'idea') { if (r() < 0.25) { g.fillStyle = ['#ffd84a', '#ffb3d1', '#b8f0d8'][Math.floor(r() * 3)]; g.fillRect(x0 + 10 + r() * 60, y, 44, 36); } }
        else if (k === 'doc') { g.fillStyle = '#9aa0aa'; g.fillRect(x0 + 10, y, w * 0.9, 4); if (r() < 0.12) { g.strokeStyle = '#e63946'; g.lineWidth = 2; g.strokeRect(x0 + 8, y - 3, w * 0.6, 10); } }
        else if (k === 'paint') { if (y % 56 < 14) { for (var q2 = 0; q2 < 5; q2++) { g.fillStyle = 'hsl(' + Math.floor(r() * 360) + ',80%,65%)'; g.fillRect(x0 + 8 + q2 * 23, y, 20, 20); } } }
        else if (k === 'shop') { if (y % 84 < 14) { g.fillStyle = ['#ff2e88', '#1b1d24', '#ffffff', '#f8e39a'][Math.floor(r() * 4)]; g.fillRect(x0 + 14, y, 46, 54); g.fillRect(x0 + 68, y, 46, 54); g.strokeStyle = '#ddd'; g.strokeRect(x0 + 14, y, 46, 54); g.strokeRect(x0 + 68, y, 46, 54); } }
      }
    });
    SCR.cv = c; SCR.tex = tex(c, true, true); SCR.kinds = kinds;
  }

  // ================= 組み立て(建物) =================
  var MAT = {}, U = { night: { value: 0 }, inside: { value: 0.3 } }, far = null, near = null;
  var GX, GXS, GG, GSG, GLF, GI, GIS, GSN, GLN, GCE;     // 外の木・外の物・ガラス・看板・外の光 / 中の木・中の物・看板(中)・中の光
  var SCREENS = [];                                   // 画面: { id, i0, i1, kind }
  function makeMats() {
    var pt = plankTex();
    function nightIn(m, key) {
      m.onBeforeCompile = function (sh) {
        sh.uniforms.uIn = U.inside;
        sh.fragmentShader = 'uniform float uIn;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * uIn;');
      };
      m.customProgramCacheKey = function () { return key; };
      return m;
    }
    MAT.wood = new THREE.MeshLambertMaterial({ map: pt, vertexColors: true, side: THREE.DoubleSide });
    MAT.solid = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    MAT.woodIn = nightIn(new THREE.MeshLambertMaterial({ map: pt, vertexColors: true, side: THREE.DoubleSide }), 'kaisha_woodin');
    MAT.solidIn = nightIn(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), 'kaisha_solidin');
    MAT.glass = new THREE.MeshLambertMaterial({ color: 0xbfe3ee, emissive: 0xffc98a, emissiveIntensity: 0, transparent: true, opacity: 0.28, depthWrite: false, side: THREE.DoubleSide });
    MAT.sign = new THREE.MeshLambertMaterial({ map: SIGN.tex, emissive: 0xffffff, emissiveMap: SIGN.tex, emissiveIntensity: 0.18, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide });
    MAT.glow = new THREE.MeshBasicMaterial({ vertexColors: true });
    MAT.ceil = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });     // 天井(下向きの面は 島の光では暗くなるので、あかりに照らされた色で)
    MAT.screen = new THREE.MeshBasicMaterial({ map: SCR.tex, vertexColors: true });
  }
  function sideLine(f, F, side, z) {      // 壁の線: s の値 → (a,b)
    if (side === 'f') return { s0: F.a0, s1: F.a1, at: function (s) { return [s, F.b0]; }, n: [0, -1] };
    if (side === 'k') return { s0: F.a0, s1: F.a1, at: function (s) { return [s, F.b1]; }, n: [0, 1] };
    if (side === 'l') return { s0: F.b0, s1: F.b1, at: function (s) { return [F.a0, s]; }, n: [-1, 0] };
    return { s0: F.b0, s1: F.b1, at: function (s) { return [F.a1, s]; }, n: [1, 0] };
  }
  // 壁 1面(窓・戸口の穴をあける)。外の面 = gOut、中の面 = gIn
  function wall(fi, side, outCol, inCol) {
    var F = FL[fi], f = FR[fi], z0 = Z[fi], h = FH - 0.3, L = sideLine(f, F, side), nIn = [-L.n[0] * WT, -L.n[1] * WT];
    var lean = (side === 'f' && F.lean) ? F.lean : 0;
    var skip = [];
    if (side === 'l') skip.push([CORE.b0 - 0.05, CORE.b1 + 0.05]);
    if (side === 'k') skip.push([CORE.a0 - 0.05, CORE.a1 + 0.05]);
    var ops = [];
    WINS.forEach(function (w) { if (w.fl === fi && w.w === side) ops.push({ s0: w.s0, s1: w.s1, z0: w.z0, z1: Math.min(w.z1, h - 0.05), win: 1, big: w.big }); });
    DOORS.forEach(function (d) { if (d.fl === fi && d.w === side) ops.push({ s0: d.s0, s1: d.s1, z0: 0, z1: 2.55, door: 1 }); });
    ops.sort(function (a, b) { return a.s0 - b.s0; });
    function pt(s, z, inner) { var q = L.at(s), lb = lean * (z / h); return P(f, q[0] + (inner ? nIn[0] : 0) + L.n[0] * lb, q[1] + (inner ? nIn[1] : 0) + L.n[1] * lb, z0 + z); }
    function piece(s0, s1, za, zb) {
      if (s1 - s0 < 0.01 || zb - za < 0.01) return;
      for (var i = 0; i < skip.length; i++) { var k = skip[i]; if (s0 >= k[0] - 0.01 && s1 <= k[1] + 0.01) return; if (s0 < k[1] && s1 > k[0]) { piece(s0, Math.max(s0, k[0]), za, zb); piece(Math.min(s1, k[1]), s1, za, zb); return; } }
      GX.quad(pt(s0, za), pt(s1, za), pt(s1, zb), pt(s0, zb), outCol, wuv(s0, s1, za, zb, 0.55));
      GI.quad(pt(s0, za, 1), pt(s1, za, 1), pt(s1, zb, 1), pt(s0, zb, 1), inCol, wuv(s0, s1, za, zb, 0.3));
    }
    var s = L.s0;
    ops.forEach(function (o) {
      piece(s, o.s0, 0, h);
      piece(o.s0, o.s1, o.z1, h);
      if (o.z0 > 0) piece(o.s0, o.s1, 0, o.z0);
      // 穴のふち(厚み)と 枠
      [[o.s0, o.z0, o.s0, o.z1], [o.s1, o.z0, o.s1, o.z1], [o.s0, o.z1, o.s1, o.z1]].concat(o.z0 > 0 ? [[o.s0, o.z0, o.s1, o.z0]] : []).forEach(function (e) {
        GX.quad(pt(e[0], e[1]), pt(e[2], e[3]), pt(e[2], e[3], 1), pt(e[0], e[1], 1), mul(outCol, 0.8));
      });
      var fc = o.door ? col('#ff2e88') : (o.big ? col('#1d2026') : col(fi === 2 ? '#ff2e88' : '#22252c'));
      var fr = o.big ? 0.05 : 0.045;
      [[o.s0, o.z0, o.s0, o.z1], [o.s1, o.z0, o.s1, o.z1], [o.s0, o.z1, o.s1, o.z1], [o.s0, o.z0, o.s1, o.z0]].forEach(function (e, ei) {
        if (o.door && ei === 3) return;
        beam(GXS, pt(e[0], e[1]), pt(e[2], e[3]), fr, fc);
      });
      if (o.win) {
        var gz0 = o.z0, gz1 = o.z1;
        GG.quad(pt(o.s0, gz0, 0.5), pt(o.s1, gz0, 0.5), pt(o.s1, gz1, 0.5), pt(o.s0, gz1, 0.5), [1, 1, 1]);
        // 大きな窓は たての桟
        var n = Math.max(1, Math.round((o.s1 - o.s0) / (o.big ? 1.6 : 1.4)));
        for (var k = 1; k < n; k++) { var sk = o.s0 + (o.s1 - o.s0) * k / n; beam(GXS, pt(sk, gz0), pt(sk, gz1), 0.03, fc); }
        if (!o.big && gz1 - gz0 > 1.2) beam(GXS, pt(o.s0, gz0 + (gz1 - gz0) * 0.62), pt(o.s1, gz0 + (gz1 - gz0) * 0.62), 0.025, fc);
      }
      s = o.s1;
    });
    piece(s, L.s1, 0, h);
    // 外の 水切り(床の高さの 細い帯)
    if (fi > 0) GXS.quad(pt(L.s0, -0.02), pt(L.s1, -0.02), pt(L.s1, 0.12), pt(L.s0, 0.12), col('#2a2622'));
  }
  // 床の板(穴 = 階段の塔をぬく)
  function slabRects(F) { return [[CORE.a1, F.a1, F.b0, F.b1], [F.a0, CORE.a1, F.b0, CORE.b0]]; }
  function slab(fi, zTop, th, topG, topCol, botG, botCol, edgeCol, extendFront) {
    var F = FL[fi], f = FR[fi];
    slabRects(F).forEach(function (r) {
      var b0 = r[2] - (extendFront && r[2] === F.b0 ? extendFront : 0);
      if (topG) flat(topG, f, [[r[0], b0], [r[1], b0], [r[1], r[3]], [r[0], r[3]]], zTop, topCol, 0.5);
      if (botG) flat(botG, f, [[r[0], b0], [r[0], r[3]], [r[1], r[3]], [r[1], b0]], zTop - th, botCol);
    });
    // まわりの ふち(外)
    var ef = extendFront || 0;
    var E = [[F.a0, F.b0 - ef, F.a1, F.b0 - ef], [F.a1, F.b0 - ef, F.a1, F.b1], [F.a1, F.b1, F.a0, F.b1], [F.a0, F.b1, F.a0, F.b0 - ef]];
    E.forEach(function (e) { var A = P(f, e[0], e[1], 0), B = P(f, e[2], e[3], 0); GX.quad([A[0], A[1], zTop - th], [B[0], B[1], zTop - th], [B[0], B[1], zTop + 0.02], [A[0], A[1], zTop + 0.02], edgeCol, wuv(0, Math.hypot(B[0] - A[0], B[1] - A[1]), 0, th, 0.5)); });
  }
  function inRect(F, a, b, m) { m = m || 0; return a > F.a0 + m && a < F.a1 - m && b > F.b0 + m && b < F.b1 - m; }
  // 手すり(柱 + 2本の横木 + 上の笠木)。p,q = データの点(高さ z)
  function rail(g, p, q, z, h, cl, capCl) {
    var L = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(L / 1.4));
    for (var i = 0; i <= n; i++) { var t = i / n, x = p[0] + (q[0] - p[0]) * t, y = p[1] + (q[1] - p[1]) * t; beam(g, [x, y, z], [x, y, z + h], 0.045, cl); }
    beam(g, [p[0], p[1], z + h], [q[0], q[1], z + h], 0.06, capCl || cl);
    beam(g, [p[0], p[1], z + h * 0.55], [q[0], q[1], z + h * 0.55], 0.022, cl);
    beam(g, [p[0], p[1], z + h * 0.18], [q[0], q[1], z + h * 0.18], 0.022, cl);
  }

  // ---------- 階段の塔(芯) ----------
  function buildCore() {
    var f = FR[0], C = CORE, top = Z[3] + 2.8, tw = col('#4a3428'), inC = col('#efe4d2'), stepC = col('#c49a6c'), railC = col('#2b2a2e');
    // 塔の壁(外: 濃い木・中: 白)。前の面は 各階の入口をあける
    var faces = [['l', C.a0, C.b0, C.a0, C.b1], ['k', C.a0, C.b1, C.a1, C.b1], ['r', C.a1, C.b1, C.a1, C.b0]];
    faces.forEach(function (fc) {
      var A = P(f, fc[1], fc[2], 0), B = P(f, fc[3], fc[4], 0), len = Math.hypot(B[0] - A[0], B[1] - A[1]);
      // 細長い窓(踊り場の高さ)を 左と奥の面に
      var slits = [];
      if (fc[0] !== 'r') for (var k = 0; k < 3; k++) { var zl = Z[k] + 1.8; slits.push([zl + 0.5, zl + 2.3]); }
      var s0 = fc[0] === 'l' ? 2.9 : 1.2, s1 = s0 + 0.55, zz = Z[0];
      var segs = [[0, s0], [s1, len]];
      segs.forEach(function (sg) { quadW(A, B, len, sg[0], sg[1], zz, top, tw); });
      // 窓の列: 穴の上下
      var prev = zz;
      slits.forEach(function (sl) { quadW(A, B, len, s0, s1, prev, sl[0], tw); prev = sl[1]; GG.quad(lerp(A, B, (s0) / len, sl[0]), lerp(A, B, s1 / len, sl[0]), lerp(A, B, s1 / len, sl[1]), lerp(A, B, s0 / len, sl[1]), [1, 1, 1]); beam(GXS, lerp(A, B, s0 / len, sl[0]), lerp(A, B, s0 / len, sl[1]), 0.04, col('#ff2e88')); beam(GXS, lerp(A, B, s1 / len, sl[0]), lerp(A, B, s1 / len, sl[1]), 0.04, col('#ff2e88')); });
      quadW(A, B, len, s0, s1, prev, top, tw);
      // 中の面
      var Ai = P(f, fc[1] + (fc[0] === 'l' ? WT : (fc[0] === 'r' ? -WT : 0)) * (fc[0] === 'k' ? 0 : 1), fc[2] + (fc[0] === 'k' ? -WT : 0), 0);
      var Bi = P(f, fc[3] + (fc[0] === 'l' ? WT : (fc[0] === 'r' ? -WT : 0)) * (fc[0] === 'k' ? 0 : 1), fc[4] + (fc[0] === 'k' ? -WT : 0), 0);
      GI.quad([Ai[0], Ai[1], zz], [Bi[0], Bi[1], zz], [Bi[0], Bi[1], top - 0.2], [Ai[0], Ai[1], top - 0.2], inC, wuv(0, len, zz, top, 0.3));
    });
    function lerp(A, B, t, z) { return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, z]; }
    function quadW(A, B, len, s0, s1, za, zb, cl) { if (s1 - s0 < 0.01 || zb - za < 0.01) return; GX.quad(lerp(A, B, s0 / len, za), lerp(A, B, s1 / len, za), lerp(A, B, s1 / len, zb), lerp(A, B, s0 / len, zb), cl, wuv(s0, s1, za, zb, 0.55)); }
    // 前の面: 各階の入口(はば 2.7)の上だけ 壁。屋上は 小屋の戸
    for (var k = 0; k <= 3; k++) {
      var zb = Z[k], zt = k < 3 ? Z[k] + FH : top;
      var A = P(f, C.a0, C.b0, 0), B = P(f, C.a1, C.b0, 0);
      if (k < 3) { GX.quad([A[0], A[1], zb + 2.55], [B[0], B[1], zb + 2.55], [B[0], B[1], zt - 0.3], [A[0], A[1], zt - 0.3], tw, wuv(0, 3, 2.55, 3.3, 0.55)); }
      else {
        var D0 = P(f, C.fb[0], C.b0, 0), D1 = P(f, C.fb[1], C.b0, 0);
        GX.quad([D1[0], D1[1], zb], [B[0], B[1], zb], [B[0], B[1], zt], [D1[0], D1[1], zt], tw, wuv(0, 1.6, 0, 2.8, 0.55));
        GX.quad([A[0], A[1], zb], [D0[0], D0[1], zb], [D0[0], D0[1], zt], [A[0], A[1], zt], tw);
        GX.quad([D0[0], D0[1], zb + 2.3], [D1[0], D1[1], zb + 2.3], [D1[0], D1[1], zt], [D0[0], D0[1], zt], tw);
        beam(GXS, [D0[0], D0[1], zb], [D0[0], D0[1], zb + 2.3], 0.06, col('#ff2e88')); beam(GXS, [D1[0], D1[1], zb], [D1[0], D1[1], zb + 2.3], 0.06, col('#ff2e88')); beam(GXS, [D0[0], D0[1], zb + 2.3], [D1[0], D1[1], zb + 2.3], 0.06, col('#ff2e88'));
      }
    }
    // 小屋の屋根(かたむいた 片流れ・ピンクのふち)
    var r0 = -0.35, q = [[C.a0 + r0, C.b0 + r0, top - 0.35], [C.a1 - r0, C.b0 + r0, top - 0.35], [C.a1 - r0, C.b1 - r0, top + 0.75], [C.a0 + r0, C.b1 - r0, top + 0.75]].map(function (p) { return P(f, p[0], p[1], p[2]); });
    GXS.quad(q[0], q[1], q[2], q[3], col('#33363d'));
    GXS.quad([q[0][0], q[0][1], q[0][2] - 0.12], [q[1][0], q[1][1], q[1][2] - 0.12], q[1], q[0], col('#ff2e88'));
    [[0, 3], [1, 2], [3, 2]].forEach(function (e) { var a = q[e[0]], b = q[e[1]]; GXS.quad([a[0], a[1], a[2] - 0.12], [b[0], b[1], b[2] - 0.12], b, a, col('#2a2c31')); });
    // 屋上の小屋の上の 小さな R
    var rr = P(f, C.a0 - 0.02, 0, 0);
    // 階段(各階)
    for (k = 0; k < 3; k++) {
      var z = Z[k], n = 9, run = C.run, rise = FH / 2;
      for (var i = 0; i < n; i++) {
        var bA0 = C.b0 + 0.15 + i * run / n, bA1 = bA0 + run / n + 0.02, zt1 = z + rise * (i + 1) / n;
        box(GI, f, C.fa[0], C.fa[1], bA0, bA1, zt1 - 0.16, zt1, stepC, { wood: 0.5, bottom: true });
        var bB1 = C.b0 + 0.15 + run - i * run / n, bB0 = bB1 - run / n - 0.02, zt2 = z + rise + rise * (i + 1) / n;
        box(GI, f, C.fb[0], C.fb[1], bB0, bB1, zt2 - 0.16, zt2, stepC, { wood: 0.5, bottom: true });
      }
      // 段の下の 斜めの板(けた)
      [[C.fa, z, z + rise, 1], [C.fb, z + rise, z + FH, -1]].forEach(function (q) {
        var a0 = q[0][0], a1 = q[0][1], bS = C.b0 + 0.15, bE = C.b0 + 0.15 + run, zS = q[1] - 0.18, zE = q[2] - 0.18;
        if (q[3] < 0) { var t = bS; bS = bE; bE = t; }
        flat(GIS, f, [[a0, bS], [a1, bS], [a1, bE], [a0, bE]], function (a, b) { return zS + (zE - zS) * (b - bS) / (bE - bS); }, col('#9a7b58'));
      });
      // 踊り場(平ら)
      var bl0 = C.b0 + 0.15 + run;
      box(GI, f, C.a0 + WT, C.a1 - WT, bl0, C.b1 - WT, z + rise - 0.2, z + rise, mul(stepC, 0.95), { wood: 0.5, bottom: true });
      // まん中の仕切り壁(手すりつき)
      box(GIS, f, -0.1, 0.1, C.b0 + 0.15, bl0, z - 0.2, z + FH - 0.3, col('#e9dfcf'));
      // 手すり(外の壁ぞい・仕切りの両がわ・踊り場)
      [[C.fa[1] - 0.05, z, z + rise], [0.15, z, z + rise]].forEach(function (q) { beam(GIS, P(f, q[0], C.b0 + 0.15, q[1] + 0.9), P(f, q[0], bl0, q[2] + 0.9), 0.03, railC); });
      [[C.fb[0] + 0.05, z + FH, z + rise], [-0.15, z + FH, z + rise]].forEach(function (q) { beam(GIS, P(f, q[0], C.b0 + 0.15, q[1] + 0.9), P(f, q[0], bl0, q[2] + 0.9), 0.03, railC); });
      beam(GIS, P(f, C.a0 + 0.3, C.b1 - 0.28, z + rise + 0.9), P(f, C.a1 - 0.3, C.b1 - 0.28, z + rise + 0.9), 0.03, railC);
      // 踊り場の あかり
      ballF(GLN, f, 0, C.b1 - 0.5, z + rise + 2.3, 0.14, 0.14, col('#ffe2b0'));
    }
    // 屋上の階: 下りの段の まわりの手すり(小屋の中)
    beam(GIS, P(f, 0.15, C.b0 + 0.15, Z[3] + 0.95), P(f, 0.15, C.b0 + 0.15 + C.run, Z[3] + 0.95), 0.03, railC);
  }

  // ---------- 各階の壁・床 ----------
  function buildFloors() {
    var ext = [col('#3b3532'), col('#b58052'), col('#ece0cb')], inC = [col('#f3ede3'), col('#f4efe6'), col('#f6f0e6')];
    // 1階の床(土台の石 + 木の床)
    slab(0, Z[0], 0.6, GI, col('#c9a37a'), null, null, col('#6e6a64'));
    for (var fi = 0; fi < 3; fi++) {
      ['f', 'r', 'k', 'l'].forEach(function (sd) { wall(fi, sd, ext[fi], inC[fi]); });
    }
    // 1階の天井 = 2階の床(テラスの床は外の木)
    slab(0, Z[1], 0.35, GX, col('#b8946a'), GCE, col('#e8e1d6'), col('#2e2a27'));
    slab(1, Z[1] + 0.012, 0.01, GI, col('#c79f73'), null, null, col('#2e2a27'));
    // 2階の天井 = 3階の床
    slab(1, Z[2] - 0.02, 0.36, GXS, col('#8b8f96'), GCE, col('#e8e1d6'), col('#3d3a36'));
    slab(2, Z[2], 0.32, GI, col('#d2b38c'), GX, col('#b9a07e'), col('#ff2e88'));
    // 屋上(3階の天井)
    slab(2, Z[3], 0.4, GXS, col('#cfc8bc'), GCE, col('#efe6dc'), col('#2e2a27'), FL[2].lean + 0.15);
    // 土台(1階の床から 地面まで)
    var F = FL[0], f = FR[0];
    [[F.a0, F.b0, F.a1, F.b0], [F.a1, F.b0, F.a1, F.b1], [F.a1, F.b1, F.a0, F.b1], [F.a0, F.b1, F.a0, F.b0]].forEach(function (e) { skirt(GX, f, e, Z[0] - 0.02, col('#4b4642')); });
    // 2階のテラスの手すり(1階の屋根のふち。2階の部屋に重なる所は のぞく)
    terraceRail();
    // 屋上のフェンス
    var F3 = FL[3], f3 = FR[3], zr = Z[3], fc = col('#f4f1ea'), cap = col('#ff2e88');
    [[F3.a0, F3.b0 - 0.1, F3.a1, F3.b0 - 0.1], [F3.a1, F3.b0 - 0.1, F3.a1, F3.b1], [F3.a1, F3.b1, CORE.a1, F3.b1], [F3.a0, CORE.b0, F3.a0, F3.b0 - 0.1]].forEach(function (e) {
      var A = P(f3, e[0], e[1], 0), B = P(f3, e[2], e[3], 0);
      fence(GXS, A, B, zr, 1.15, fc, cap);
    });
  }
  function fence(g, A, B, z, h, cl, cap) {       // 屋上のフェンス(たての細い格子)
    var L = Math.hypot(B[0] - A[0], B[1] - A[1]), n = Math.max(2, Math.round(L / 0.16));
    for (var i = 0; i <= n; i++) { var t = i / n, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t; beam(g, [x, y, z], [x, y, z + h], i % 8 === 0 ? 0.04 : 0.016, cl); }
    beam(g, [A[0], A[1], z + h], [B[0], B[1], z + h], 0.05, cap);
    beam(g, [A[0], A[1], z + 0.08], [B[0], B[1], z + 0.08], 0.03, cl);
  }
  function skirt(g, f, e, ztop, cl) {        // 床のふちから 地面まで(下は 地面の下 0.4m)
    var L = Math.hypot(e[2] - e[0], e[3] - e[1]), n = Math.max(1, Math.ceil(L / 1.5));
    for (var i = 0; i < n; i++) {
      var t0 = i / n, t1 = (i + 1) / n, A = P(f, e[0] + (e[2] - e[0]) * t0, e[1] + (e[3] - e[1]) * t0, 0), B = P(f, e[0] + (e[2] - e[0]) * t1, e[1] + (e[3] - e[1]) * t1, 0);
      g.quad([A[0], A[1], hT(A[0], A[1]) - 0.4], [B[0], B[1], hT(B[0], B[1]) - 0.4], [B[0], B[1], ztop], [A[0], A[1], ztop], cl, wuv(t0 * L, t1 * L, 0, 1, 0.55));
    }
  }
  function terraceRail() {
    var F = FL[0], f = FR[0], z = Z[1], E = [[F.a0, F.b0, F.a1, F.b0], [F.a1, F.b0, F.a1, F.b1], [F.a1, F.b1, CORE.a1, F.b1]];
    E.forEach(function (e) {
      var L = Math.hypot(e[2] - e[0], e[3] - e[1]), n = Math.ceil(L / 0.5), run = null;
      for (var i = 0; i <= n; i++) {
        var t = i / n, a = e[0] + (e[2] - e[0]) * t, b = e[1] + (e[3] - e[1]) * t, p = P(f, a, b, 0), q = inv(FR[1], p[0], p[1]), inside = inRect(FL[1], q.a, q.b, -0.3);
        if (!inside && run === null) run = t;
        if ((inside || i === n) && run !== null) { var t1 = inside ? (i - 1) / n : t; if (t1 - run > 0.02) rail(GXS, P(f, e[0] + (e[2] - e[0]) * run, e[1] + (e[3] - e[1]) * run, 0), P(f, e[0] + (e[2] - e[0]) * t1, e[1] + (e[3] - e[1]) * t1, 0), z, 1.05, col('#2b2a2e'), col('#a87b52')); run = null; }
      }
    });
  }

  // ---------- 木のテラス(デッキ)・パーゴラ ----------
  var DECK = null;
  function deckShape() {
    var f = FR[0], up = [[-2.5, -11.8], [13.5, -11.8], [13.5, -7.8], [-2.5, -7.8]];
    var pro = [[13.5, -11.8], [18.5, -11.8], [18.5, -3.6]];
    for (var i = 1; i <= 6; i++) { var t = i / 6 * Math.PI / 2; pro.push([16.0 + 2.5 * Math.cos(t), -3.6 + 2.5 * Math.sin(t) - 0.0]); }
    pro.push([13.5, -1.1]);
    var lo = [[-4.5, -11.8]]; for (i = 0; i <= 24; i++) { var a = -4.5 + 21 * i / 24, u = (a - 6) / 10.5; lo.push([a, -11.8 - 5.2 * Math.pow(Math.max(0, 1 - u * u), 0.7)]); } lo.push([16.5, -11.8]);
    return { up: up, pro: pro, lo: lo, s1: [4.3, 7.7], s2: [-11.2, -8.4], f: f };
  }
  function curveB(a) { var u = (a - 6) / 10.5; return -11.8 - 5.2 * Math.pow(Math.max(0, 1 - u * u), 0.7); }
  function inPoly(pts, a, b) { var c = false; for (var i = 0, j = pts.length - 1; i < pts.length; j = i++) { var A = pts[i], B = pts[j]; if (((A[1] > b) !== (B[1] > b)) && (a < (B[0] - A[0]) * (b - A[1]) / (B[1] - A[1] + 1e-9) + A[0])) c = !c; } return c; }
  function buildDeck() {
    DECK = deckShape(); var f = DECK.f, W = col('#b98b5e'), Wl = col('#c59a6c'), sk = col('#5a4130');
    // 板(上の段・張り出し・下の段)
    function planks(pts, z, cl) {
      var cx = 0, cy = 0; pts.forEach(function (q) { cx += q[0]; cy += q[1]; }); cx /= pts.length; cy /= pts.length;
      for (var i = 0; i < pts.length; i++) { var A = pts[i], B = pts[(i + 1) % pts.length]; flat(GX, f, [[cx, cy], A, B], z, cl, 0.55); }
    }
    planks(DECK.up, Z[0], W); planks(DECK.pro, Z[0], W); planks(DECK.lo, ZLOW, Wl);
    // 上と下の間の 段(2段)
    var mid = (Z[0] + ZLOW) / 2;
    box(GX, f, -2.5, 16.5, -12.4, -11.8, ZLOW, mid, mul(W, 0.95), { wood: 0.55 });
    // 下の段の まわり(地面まで)と 上の段の左・張り出しの外
    for (var i = 1; i < DECK.lo.length - 1; i++) skirt(GX, f, [DECK.lo[i][0], DECK.lo[i][1], DECK.lo[i + 1][0], DECK.lo[i + 1][1]], ZLOW, sk);
    skirt(GX, f, [-4.5, -11.8, -2.5, -11.8], ZLOW, sk);
    skirt(GX, f, [-2.5, -11.8, -2.5, -7.8], Z[0], sk);
    for (i = 1; i < DECK.pro.length; i++) skirt(GX, f, [DECK.pro[i - 1][0], DECK.pro[i - 1][1], DECK.pro[i][0], DECK.pro[i][1]], Z[0], sk);
    skirt(GX, f, [16.5, -11.8, 18.5, -11.8], Z[0], sk);
    // 手すり: 下の段のふち(前の階段のところは あける)
    var rc = col('#3a2c22'), cap = col('#d9b07a');
    for (i = 0; i < DECK.lo.length - 1; i++) {
      var A = DECK.lo[i], B = DECK.lo[i + 1];
      if (A[0] >= DECK.s1[0] - 0.01 && B[0] <= DECK.s1[1] + 0.01) continue;
      if (A[0] < DECK.s1[0] && B[0] > DECK.s1[0]) { var bm = curveB(DECK.s1[0]); rail(GXS, P(f, A[0], A[1], 0), P(f, DECK.s1[0], bm, 0), ZLOW, 0.95, rc, cap); continue; }
      if (A[0] < DECK.s1[1] && B[0] > DECK.s1[1]) { var bm2 = curveB(DECK.s1[1]); rail(GXS, P(f, DECK.s1[1], bm2, 0), P(f, B[0], B[1], 0), ZLOW, 0.95, rc, cap); continue; }
      rail(GXS, P(f, A[0], A[1], 0), P(f, B[0], B[1], 0), ZLOW, 0.95, rc, cap);
    }
    rail(GXS, P(f, -2.5, -7.8, 0), P(f, -2.5, DECK.s2[1], 0), Z[0], 1.0, rc, cap);
    rail(GXS, P(f, -2.5, DECK.s2[0], 0), P(f, -2.5, -11.8, 0), Z[0], 1.0, rc, cap);
    for (i = 1; i < DECK.pro.length; i++) rail(GXS, P(f, DECK.pro[i - 1][0], DECK.pro[i - 1][1], 0), P(f, DECK.pro[i][0], DECK.pro[i][1], 0), Z[0], 1.0, rc, cap);
    rail(GXS, P(f, 16.5, -11.8, 0), P(f, 18.5, -11.8, 0), Z[0], 1.0, rc, cap);
    // 階段(前 = 浜へ・左 = 洞窟の橋の方へ)
    stairsOut(f, DECK.s1[0], DECK.s1[1], -17.0, -19.8, ZLOW, 'b');
    stairsOut(f, DECK.s2[0], DECK.s2[1], -2.5, -5.3, Z[0], 'a');
    // パーゴラ(張り出しの上)
    var pc = col('#8a6544'), zt = Z[0] + 2.95;
    [[14.0, -11.3], [18.0, -11.3], [18.0, -6.4], [14.0, -6.4], [18.0, -3.0]].forEach(function (q) { cyl(GX, f, q[0], q[1], Z[0], zt, 0.12, 0.12, 6, pc, false); });
    [14.0, 18.0].forEach(function (a) { box(GX, f, a - 0.1, a + 0.1, -11.6, -1.8, zt, zt + 0.28, pc, { wood: 0.5, bottom: true }); });
    for (var s = -11.4; s <= -2.0; s += 0.42) box(GX, f, 13.6, 18.4, s - 0.035, s + 0.035, zt + 0.28, zt + 0.42, mul(pc, 1.1), { bottom: true });
    // つる(パーゴラの上の 緑)
    var r = mulberry(33);
    for (i = 0; i < 26; i++) { var a = 13.8 + r() * 4.4, b = -11.2 + r() * 9; ballF(GXS, f, a, b, zt + 0.48 + r() * 0.12, 0.3 + r() * 0.35, 0.12, jit(col('#3f7a3a'), 0.3)); }
    for (i = 0; i < 6; i++) { var q = [[14.0, -11.3], [18.0, -11.3], [18.0, -6.4], [14.0, -6.4]][i % 4]; for (var k = 0; k < 5; k++) ballF(GXS, f, q[0] + (r() - 0.5) * 0.3, q[1] + (r() - 0.5) * 0.3, Z[0] + 0.6 + k * 0.5, 0.18, 0.22, jit(col('#4a8a3e'), 0.3)); }
    // 入口のひさし・札
    box(GXS, f, 2.6, 6.0, -9.0, -7.8, Z[0] + 3.2, Z[0] + 3.32, col('#2b2a2e'), { bottom: true });
    box(GXS, f, 2.6, 6.0, -9.06, -9.0, Z[0] + 3.14, Z[0] + 3.34, col('#ff2e88'));
    panel(GSG, f, 3.2, -7.83, 5.4, -7.83, Z[0] + 2.62, Z[0] + 3.13, sgUV('plaque'));
    // 1階 前の 小さな明かり(ひさしの下)
    ballF(GLF, f, 4.3, -8.6, Z[0] + 3.08, 0.12, 0.06, col('#ffe7c2'));
  }
  // 外の階段: 枠 f。側 'b' = 前へ(a0..a1 のはば、bTop → bEnd)、'a' = 左へ(b0..b1 のはば、aTop → aEnd)
  var OUTST = [];
  function stairsOut(f, s0, s1, top, end, ztop, ax) {
    var mid = ax === 'b' ? P(f, (s0 + s1) / 2, end, 0) : P(f, end, (s0 + s1) / 2, 0), zb = hT(mid[0], mid[1]), n = Math.max(2, Math.ceil((ztop - zb) / 0.3)), st = col('#b08257');
    OUTST.push({ ax: ax, s0: s0, s1: s1, top: top, end: end, z: ztop, zb: zb });
    for (var i = 0; i < n; i++) {
      var t0 = i / n, t1 = (i + 1) / n, zt = ztop - (ztop - zb) * (i + 1) / n + (ztop - zb) / n;
      if (ax === 'b') box(GX, f, s0, s1, top + (end - top) * t1, top + (end - top) * t0, zb - 0.3, zt, mul(st, 1 - i * 0.03), { wood: 0.55 });
      else box(GX, f, top + (end - top) * t1, top + (end - top) * t0, s0, s1, zb - 0.3, zt, mul(st, 1 - i * 0.03), { wood: 0.55 });
    }
    // 両がわの手すり
    [s0, s1].forEach(function (s) {
      var A = ax === 'b' ? P(f, s, top, ztop + 0.95) : P(f, top, s, ztop + 0.95), B = ax === 'b' ? P(f, s, end, zb + 0.95) : P(f, end, s, zb + 0.95);
      beam(GXS, A, B, 0.05, col('#d9b07a')); beam(GXS, [A[0], A[1], ztop], A, 0.04, col('#3a2c22')); beam(GXS, [B[0], B[1], zb], B, 0.04, col('#3a2c22'));
    });
  }
  function stairZ(st, a, b) {     // 外の階段の高さ(段)
    var t = st.ax === 'b' ? (b - st.top) / (st.end - st.top) : (a - st.top) / (st.end - st.top); t = clamp(t, 0, 1);
    var n = Math.max(2, Math.ceil((st.z - st.zb) / 0.3)), k = Math.min(n - 1, Math.floor(t * n));
    return st.z - (st.z - st.zb) * k / n;
  }

  // ---------- 植物(南国) ----------
  function leaf(g, base, dir, len, wid, droop, cl) {      // 細長い葉(バナナ・ヤシ)。dir = [dx,dy](水平の向き)
    var n = 4, pts = [];
    for (var i = 0; i <= n; i++) { var t = i / n, x = base[0] + dir[0] * len * t, y = base[1] + dir[1] * len * t, z = base[2] + len * 0.35 * t - droop * t * t; pts.push([x, y, z]); }
    var sx = -dir[1], sy = dir[0];
    for (i = 0; i < n; i++) {
      var w0 = wid * Math.sin(Math.PI * Math.max(0.15, i / n)), w1 = wid * Math.sin(Math.PI * Math.min(0.92, (i + 1) / n)), A = pts[i], B = pts[i + 1];
      var c2 = mul(cl, 0.9 + 0.12 * (i % 2));
      g.quad([A[0] - sx * w0, A[1] - sy * w0, A[2] - 0.03], [B[0] - sx * w1, B[1] - sy * w1, B[2] - 0.03], B, A, c2);
      g.quad(A, B, [B[0] + sx * w1, B[1] + sy * w1, B[2] - 0.03], [A[0] + sx * w0, A[1] + sy * w0, A[2] - 0.03], mul(c2, 0.86));
    }
  }
  function palm(g, x, y, z, h, cl) {
    var r = mulberry(Math.floor(x * 13 + y * 7)), lean = [(r() - 0.5) * 0.6, (r() - 0.5) * 0.6], prev = [x, y, z], seg = 6;
    for (var i = 1; i <= seg; i++) { var t = i / seg, p = [x + lean[0] * h * t * t, y + lean[1] * h * t * t, z + h * t]; beam(g, prev, p, 0.16 - 0.06 * t, mul(col('#8a6a4a'), i % 2 ? 1 : 0.85)); prev = p; }
    for (i = 0; i < 9; i++) { var a = i / 9 * Math.PI * 2 + r() * 0.3; leaf(g, prev, [Math.cos(a), Math.sin(a)], 2.2 + r() * 0.6, 0.32, 1.3, jit(cl || col('#3e8a3c'), 0.25)); }
    ball(g, prev[0], prev[1], prev[2] - 0.1, 0.22, 0.2, col('#6a4a2a'));
  }
  function banana(g, x, y, z, h) {
    var r = mulberry(Math.floor(x * 31 + y * 3));
    beam(g, [x, y, z], [x, y, z + h * 0.6], 0.09, col('#5f7a3a'));
    for (var i = 0; i < 6; i++) { var a = i / 6 * Math.PI * 2 + r(); leaf(g, [x, y, z + h * 0.55 + r() * 0.3], [Math.cos(a), Math.sin(a)], 1.3 + r() * 0.4, 0.34, 0.5, jit(col('#58a043'), 0.2)); }
  }
  function monstera(g, x, y, z, s) {      // 大きなハートの葉(切れこみ)
    var r = mulberry(Math.floor(x * 7 + y * 17));
    for (var i = 0; i < 8; i++) {
      var a = i / 8 * Math.PI * 2 + r() * 0.5, L = (0.45 + r() * 0.35) * s, up = (0.55 + r() * 0.6) * s, tip = [x + Math.cos(a) * L, y + Math.sin(a) * L, z + up];
      beam(g, [x, y, z], tip, 0.012 * s, col('#3f6b2e'));
      var w = (0.24 + r() * 0.08) * s, ln = w * 1.5, cx = Math.cos(a), sy = Math.sin(a), sx = -sy, cy2 = cx, c = jit(col('#2f7a3a'), 0.18), droop = 0.18 * s;
      // 葉: 根元 → 先へ 3つの帯(左右に 切れこみ)
      var prev = null;
      for (var k = 0; k <= 4; k++) {
        var t = k / 4, ww = w * Math.sin(Math.PI * (0.18 + t * 0.78)) * (k % 2 ? 0.78 : 1), px = tip[0] + cx * ln * t, py = tip[1] + sy * ln * t, pz = tip[2] - droop * t * t;
        var cur = [[px - sx * ww, py - cy2 * ww, pz - 0.02], [px, py, pz + 0.02], [px + sx * ww, py + cy2 * ww, pz - 0.02]];
        if (prev) { g.quad(prev[0], cur[0], cur[1], prev[1], c); g.quad(prev[1], cur[1], cur[2], prev[2], mul(c, 0.88)); }
        prev = cur;
      }
    }
  }
  function pot(g, f, a, b, z, r, h, cl) { cyl(g, f, a, b, z, z + h, r * 0.82, r, 10, cl, true); cyl(g, f, a, b, z + h - 0.02, z + h, r, r - 0.03, 10, mul(col('#3a2a1e'), 1), true); }
  function plantAt(g, f, kind, a, b, z, s) {
    var p = P(f, a, b, 0), pc = { palm: col('#e9e2d6'), banana: col('#c8643c'), monstera: col('#2b2a2e'), small: col('#f2ede4') }[kind] || col('#e9e2d6');
    if (kind === 'palm') { pot(g, f, a, b, z, 0.5 * s, 0.6 * s, pc); palm(g, p[0], p[1], z + 0.55 * s, 3.2 * s); }
    else if (kind === 'banana') { pot(g, f, a, b, z, 0.42 * s, 0.55 * s, pc); banana(g, p[0], p[1], z + 0.5 * s, 2.2 * s); }
    else if (kind === 'monstera') { pot(g, f, a, b, z, 0.34 * s, 0.45 * s, pc); monstera(g, p[0], p[1], z + 0.42 * s, 1.0 * s); }
    else { pot(g, f, a, b, z, 0.2 * s, 0.26 * s, pc); for (var i = 0; i < 5; i++) ball(g, p[0] + Math.cos(i * 1.3) * 0.1 * s, p[1] + Math.sin(i * 1.3) * 0.1 * s, z + (0.38 + (i % 3) * 0.1) * s, 0.13 * s, 0.11 * s, jit(col('#4c8f45'), 0.25)); }
  }
  // テーブルとイス
  function table(g, f, a, b, z, r, h, top, leg) { cyl(g, f, a, b, z + h - 0.05, z + h, r, r, 14, top, true); cyl(g, f, a, b, z, z + h - 0.05, 0.05, 0.05, 6, leg, false); cyl(g, f, a, b, z, z + 0.03, 0.28, 0.28, 10, leg, true); }
  function chair(g, f, a, b, z, faceA, faceB, cl, seatH) {
    var sh = seatH || 0.45, L = Math.hypot(faceA, faceB) || 1, ua = faceA / L, ub = faceB / L, va = -ub, vb = ua;
    function Q(x, y) { return [a + ua * y + va * x, b + ub * y + vb * x]; }
    var c4 = [Q(-0.22, -0.22), Q(0.22, -0.22), Q(0.22, 0.22), Q(-0.22, 0.22)];
    flat(g, f, c4, z + sh, cl); flat(g, f, c4, z + sh - 0.05, mul(cl, 0.7));
    c4.forEach(function (q) { var p = P(f, q[0], q[1], 0); beam(g, [p[0], p[1], z], [p[0], p[1], z + sh], 0.02, col('#2b2a2e')); });
    var b0 = Q(-0.22, -0.24), b1 = Q(0.22, -0.24), p0 = P(f, b0[0], b0[1], 0), p1 = P(f, b1[0], b1[1], 0);
    g.quad([p0[0], p0[1], z + sh], [p1[0], p1[1], z + sh], [p1[0], p1[1], z + sh + 0.42], [p0[0], p0[1], z + sh + 0.42], mul(cl, 0.92));
  }
  function decks() {   // デッキの家具と植物
    var f = FR[0], z = Z[0], zl = ZLOW;
    var tc = col('#e9dcc6'), lg = col('#2b2a2e'), cc = [col('#ff2e88'), col('#2f9e9a'), col('#f2c14e'), col('#f4efe6')];
    // パーゴラの下の 接客テーブル
    [[15.2, -9.6], [16.8, -6.8], [15.4, -4.2]].forEach(function (q, i) { table(GX, f, q[0], q[1], z, 0.5, 0.74, tc, lg); obst(0, f, q[0], q[1], 0.55);
      [[0.9, 0], [-0.9, 0]].forEach(function (o, j) { chair(GX, f, q[0] + o[0], q[1] + o[1], z, -o[0], -o[1], cc[(i + j) % 4]); obst(0, f, q[0] + o[0], q[1] + o[1], 0.3); }); });
    // 上の段: テーブル2つ
    [[8.6, -10.2], [11.2, -9.4]].forEach(function (q, i) { table(GX, f, q[0], q[1], z, 0.45, 0.74, tc, lg); obst(0, f, q[0], q[1], 0.5);
      [[0, 0.85], [0.8, -0.3], [-0.8, -0.3]].forEach(function (o, j) { chair(GX, f, q[0] + o[0], q[1] + o[1], z, -o[0], -o[1], cc[(i * 2 + j) % 4]); obst(0, f, q[0] + o[0], q[1] + o[1], 0.3); }); });
    // 下の段: 海を見る ベンチ(長いす)・低いテーブル
    [[0.4, -13.6, 0.5], [10.8, -14.6, -0.4]].forEach(function (q, i) {
      var ang = q[2], ua = Math.cos(ang), ub = Math.sin(ang);
      for (var k = -1; k <= 1; k++) { var a = q[0] + ua * k * 0.7, b = q[1] + ub * k * 0.7; box(GX, f, a - 0.36, a + 0.36, b - 0.3, b + 0.3, zl, zl + 0.42, col('#efe6d6')); box(GX, f, a - 0.36, a + 0.36, b + 0.22, b + 0.32, zl + 0.42, zl + 0.85, col(['#2f9e9a', '#ff2e88'][i])); }
      obst(0, f, q[0], q[1], 1.1, ZLOW);
    });
    table(GX, f, 5.8, -14.2, zl, 0.5, 0.42, tc, lg); obst(0, f, 5.8, -14.2, 0.55, ZLOW);
    // パラソル(下の段)
    var pa = P(f, 13.4, -13.2, 0); beam(GX, [pa[0], pa[1], zl], [pa[0], pa[1], zl + 2.5], 0.04, col('#f4f1ea'));
    for (var i = 0; i < 8; i++) { var t0 = i / 8 * Math.PI * 2, t1 = (i + 1) / 8 * Math.PI * 2; GX.tri([pa[0], pa[1], zl + 2.75], [pa[0] + Math.cos(t0) * 1.6, pa[1] + Math.sin(t0) * 1.6, zl + 2.2], [pa[0] + Math.cos(t1) * 1.6, pa[1] + Math.sin(t1) * 1.6, zl + 2.2], col(i % 2 ? '#ff2e88' : '#fbf7f0')); }
    obst(0, f, 13.4, -13.2, 0.15, ZLOW);
    // 南国の植物(多め)。入口のすぐ外の2つ(バナナ・モンステラ)は 12-13 から飾りの仕組みへ(場所「入口の外の左/右」。お正月は門松のために どける)
    [['palm', -1.6, -11.0, z, 1.15], ['palm', 18.0, -1.6, z, 1.3], ['palm', -3.6, -12.9, zl, 1.25], ['palm', 16.2, -12.6, zl, 1.1], ['banana', 12.8, -8.4, z, 1.0],
      ['monstera', 13.9, -11.3, z, 1.0], ['monstera', 2.6, -15.9, zl, 1.0], ['monstera', 9.6, -16.2, zl, 1.0], ['banana', 17.6, -11.0, z, 0.9], ['small', -0.6, -8.3, z, 1.4]].forEach(function (q) {
      plantAt(GX, f, q[0], q[1], q[2], q[3], q[4]); obst(0, f, q[1], q[2], q[0] === 'palm' ? 0.6 : 0.5, q[3]);
    });
    // デッキの あかり(低い柱)
    [[-2.3, -11.6], [16.3, -11.6], [1.6, -16.0], [10.4, -16.2]].forEach(function (q) { var zz = q[1] < -12 ? zl : z, p = P(f, q[0], q[1], 0); beam(GXS, [p[0], p[1], zz], [p[0], p[1], zz + 0.9], 0.06, col('#2b2a2e')); ball(GLF, p[0], p[1], zz + 1.0, 0.12, 0.12, col('#ffe2b0')); });
  }

  // ---------- ぶつかる物(階ごと) ----------
  var OB = [[], [], [], []];
  function obst(lv, f, a, b, r) { var p = P(f, a, b, 0); OB[lv].push({ x: p[0], y: p[1], r: r }); }
  function obstR(lv, f, a0, a1, b0, b1) { OB[lv].push({ f: f, a0: a0, a1: a1, b0: b0, b1: b1 }); }
  function hitOB(lv, x, y) {
    var L = OB[lv]; for (var i = 0; i < L.length; i++) {
      var o = L[i];
      if (o.f) { var q = inv(o.f, x, y); if (q.a > o.a0 && q.a < o.a1 && q.b > o.b0 && q.b < o.b1) return true; }
      else { var dx = x - o.x, dy = y - o.y; if (dx * dx + dy * dy < o.r * o.r) return true; }
    }
    return false;
  }

  // ---------- 1階: 受付・いまの様子の掲示板・期間限定のお店 ----------
  var GLG = null;     // ロゴの絵を貼る形(服・マネキン)
  function decal(g, p, ux, uy, uz, vx, vy, vz, w, h, uv) {     // p = 中心(データ)、u = 横・v = 上
    var hw = w / 2, hh = h / 2;
    var A = [p[0] - ux * hw - vx * hh, p[1] - uy * hw - vy * hh, p[2] - uz * hw - vz * hh], B = [p[0] + ux * hw - vx * hh, p[1] + uy * hw - vy * hh, p[2] + uz * hw - vz * hh];
    var C = [p[0] + ux * hw + vx * hh, p[1] + uy * hw + vy * hh, p[2] + uz * hw + vz * hh], D = [p[0] - ux * hw + vx * hh, p[1] - uy * hw + vy * hh, p[2] - uz * hw + vz * hh];
    g.quad(A, B, C, D, [1, 1, 1], [[uv[0], uv[1]], [uv[2], uv[1]], [uv[2], uv[3]], [uv[0], uv[3]]]);
  }
  function garment(f, a, b, z, faceB, kind, cl, logo, logoCol) {   // 服(Tシャツ・パーカー)を 正面向きに つるす。faceB = 見る人の側(-1 = -b)
    var fx = f.bx * faceB, fy = f.by * faceB, ux = f.ux * -faceB, uy = f.uy * -faceB, c = col(cl), o = P(f, a, b, 0);
    function Q(x, zz, d) { return [o[0] + ux * x + fx * (d || 0), o[1] + uy * x + fy * (d || 0), z + zz]; }
    var w = 0.24, top = -0.04, bot = -0.66;
    GIS.quad(Q(-w, bot), Q(w, bot), Q(w, top), Q(-w, top), c);
    var sl = kind === 'パーカー' ? 0.5 : 0.2;
    GIS.quad(Q(-w, top - 0.02), Q(-w - sl * 0.5, top - 0.06 - sl * 0.15), Q(-w - sl * 0.52, top - 0.22 - sl * 0.6), Q(-w, top - 0.2), mul(c, 0.92));
    GIS.quad(Q(w, top - 0.2), Q(w + sl * 0.52, top - 0.22 - sl * 0.6), Q(w + sl * 0.5, top - 0.06 - sl * 0.15), Q(w, top - 0.02), mul(c, 0.92));
    if (kind === 'パーカー') { GIS.quad(Q(-0.1, top - 0.02, -0.03), Q(0.1, top - 0.02, -0.03), Q(0.08, top + 0.1, -0.06), Q(-0.08, top + 0.1, -0.06), mul(c, 0.8)); GIS.quad(Q(-0.12, bot + 0.1, 0.012), Q(0.12, bot + 0.1, 0.012), Q(0.1, bot + 0.22, 0.012), Q(-0.1, bot + 0.22, 0.012), mul(c, 0.85)); }
    beam(GIS, Q(0, top + 0.12, -0.02), Q(0, top, -0.02), 0.006, col('#c0c4cc'));
    var lp = Q(logo === 'まんなか' ? 0 : 0.1, logo === 'まんなか' ? -0.3 : -0.2, 0.014), s = logo === 'まんなか' ? 0.22 : 0.08;
    decal(GLG, lp, ux, uy, 0, 0, 0, 1, s, s, markUV(logoCol));
  }
  function buildF1() {
    var f = FR[0], z = Z[0], wh = col('#f6f1e8'), wd = col('#a87b52'), pk = col('#ff2e88');
    // 受付
    box(GIS, f, 2.8, 5.8, -3.9, -3.3, z, z + 1.0, wh); box(GI, f, 2.75, 5.85, -3.95, -3.25, z + 1.0, z + 1.07, wd, { wood: 0.5, bottom: true });
    box(GIS, f, 2.8, 5.8, -3.93, -3.9, z + 0.12, z + 0.18, pk);
    panel(GSN, f, 3.88, -3.94, 4.72, -3.94, z + 0.2, z + 0.98, sgUV('recR'));
    obstR(0, f, 2.75, 5.85, -3.95, -3.25);
    cyl(GIS, f, 5.3, -3.6, z + 1.07, z + 1.2, 0.07, 0.05, 8, col('#ffffff'), true); ballF(GIS, f, 5.3, -3.6, z + 1.32, 0.12, 0.1, col('#ff7eb9'));     // 花
    box(GIS, f, 3.4, 3.75, -3.7, -3.5, z + 1.07, z + 1.09, col('#1b1d24'));      // タブレット
    // 受付のうしろの ロゴの壁(金の R)
    box(GI, f, 3.0, 5.6, -1.92, -1.76, z, z + 2.8, col('#4a3428'), { wood: 0.5 });
    panel(GSN, f, 3.75, -1.94, 4.85, -1.94, z + 1.05, z + 2.15, sgUV('wallR'));
    obstR(0, f, 2.95, 5.65, -1.98, -1.7);
    // いまの様子の掲示板(左の壁)
    box(GIS, f, -1.31, -1.22, -7.32, -3.28, z + 0.78, z + 3.02, col('#1b1d24'));
    BOARD.mesh = (function () { var g = new G('掲示板'); panel(g, f, -1.2, -7.2, -1.2, -3.4, z + 0.9, z + 2.9, [0, 0, 1, 1]); return g.mesh(MAT.board, near); })();
    box(GIS, f, -1.3, -0.95, -7.3, -3.3, z + 0.72, z + 0.78, col('#a87b52'));
    // お店: 服のラック 2本
    var TE = [['Tシャツ', '#17171c', 'まんなか', 'ピンク'], ['パーカー', '#ff2e88', 'むね', '白'], ['Tシャツ', '#ffffff', 'まんなか', '黒'], ['パーカー', '#2a2f3b', 'まんなか', '金'],
      ['Tシャツ', '#7ff0d0', 'むね', '紺'], ['パーカー', '#f4ead2', 'まんなか', 'ピンク'], ['Tシャツ', '#1d2a5c', 'まんなか', 'ネオン'], ['Tシャツ', '#ffd23f', 'むね', '黒']];
    [-4.6, -1.6].forEach(function (b, ri) {
      [7.2, 10.4].forEach(function (a) { var p = P(f, a, b, 0); beam(GIS, [p[0], p[1], z], [p[0], p[1], z + 1.62], 0.025, col('#c0c4cc')); cyl(GIS, f, a, b, z, z + 0.03, 0.22, 0.22, 8, col('#2b2a2e'), true); });
      beam(GIS, P(f, 7.2, b, z + 1.62), P(f, 10.4, b, z + 1.62), 0.02, col('#c0c4cc'));
      for (var i = 0; i < 4; i++) { var t = TE[ri * 4 + i]; garment(f, 7.6 + i * 0.8, b, z + 1.6, -1, t[0], t[1], t[2], t[3]); }
      obstR(0, f, 7.0, 10.6, b - 0.3, b + 0.3);
    });
    // たたんだTシャツの台(窓ぎわ)
    box(GI, f, 8.2, 11.0, -6.9, -6.1, z, z + 0.72, col('#d8c3a2'), { wood: 0.5 }); obstR(0, f, 8.1, 11.1, -7.0, -6.0);
    var stk = ['#17171c', '#ff2e88', '#ffffff', '#7ff0d0', '#ffd23f', '#2a2f3b'];
    for (var i = 0; i < 6; i++) { var a = 8.55 + (i % 3) * 0.95, b = -6.7 + Math.floor(i / 3) * 0.4; for (var k = 0; k < 4; k++) box(GIS, f, a - 0.18, a + 0.18, b - 0.14, b + 0.14, z + 0.72 + k * 0.05, z + 0.765 + k * 0.05, mul(col(stk[(i + k) % 6]), 1 - k * 0.02)); var pp = P(f, a, b, z + 0.94); decal(GLG, [pp[0], pp[1], pp[2] + 0.002], f.ux, f.uy, 0, f.bx, f.by, 0, 0.16, 0.16, markUV(['白', '黒', 'ピンク', '紺', '金', 'ピンク'][i])); }
    panel(GSN, f, 9.3, -6.92, 9.9, -6.92, z + 0.4, z + 0.7, sgUV('tag'));
    // 棚(右の壁): ます目に たたんだ服
    box(GI, f, 12.8, 13.3, -5.2, 1.6, z, z + 2.2, col('#efe6d6'), { wood: 0.5 }); obstR(0, f, 12.7, 13.4, -5.3, 1.7);
    for (var r = 0; r < 4; r++) for (var c2 = 0; c2 < 5; c2++) { var b2 = -4.85 + c2 * 1.3, z2 = z + 0.25 + r * 0.5; box(GIS, f, 12.6, 12.82, b2 - 0.3, b2 + 0.3, z2, z2 + 0.16 + (r + c2) % 3 * 0.04, col(stk[(r * 5 + c2) % 6])); }
    // 鏡・レジ台(準備中)
    box(GIS, f, 11.35, 12.45, 2.05, 2.15, z + 0.15, z + 2.15, col('#2b2a2e')); box(GLN, f, 11.42, 12.38, 2.03, 2.05, z + 0.22, z + 2.08, col('#c9d8e2'));
    box(GI, f, 7.0, 9.2, 0.7, 1.4, z, z + 1.0, col('#c49a6c'), { wood: 0.5 }); obstR(0, f, 6.9, 9.3, 0.6, 1.5);
    panel(GSN, f, 7.6, 0.68, 8.6, 0.68, z + 0.35, z + 0.85, sgUV('junbi'));
    box(GIS, f, 8.3, 8.75, 1.0, 1.2, z + 1.0, z + 1.25, col('#1b1d24'));
    // マネキン 2体(ロゴの服)
    [[12.2, -6.7, '#17171c', 'ピンク'], [7.2, -6.85, '#ff2e88', '白']].forEach(function (m) {
      var p = P(f, m[0], m[1], 0); cyl(GIS, f, m[0], m[1], z, z + 0.03, 0.22, 0.22, 8, col('#2b2a2e'), true); beam(GIS, [p[0], p[1], z], [p[0], p[1], z + 0.9], 0.02, col('#c0c4cc'));
      cyl(GIS, f, m[0], m[1], z + 0.9, z + 1.5, 0.17, 0.2, 10, col(m[2]), true); ballF(GIS, f, m[0], m[1], z + 1.62, 0.1, 0.12, col('#f4efe6'));
      var lp = P(f, m[0], m[1] - 0.205, z + 1.24); decal(GLG, lp, f.ux, f.uy, 0, 0, 0, 1, 0.2, 0.2, markUV(m[3])); obst(0, f, m[0], m[1], 0.32);
    });
    // お店の札(窓の中から外へ)
    panel(GSN, f, 8.3, -7.45, 10.7, -7.45, z + 2.25, z + 2.85, sgUV('shop')); panel(GSN, f, 8.3, -7.43, 10.7, -7.43, z + 2.25, z + 2.85, sgUVflip('shop'));
    [8.4, 10.6].forEach(function (a) { beam(GIS, P(f, a, -7.44, z + 2.85), P(f, a, -7.44, z + 3.25), 0.006, col('#2b2a2e')); });
    // うしろの コーヒーの台・ベンチ
    box(GI, f, 2.0, 4.4, 1.55, 2.15, z, z + 0.92, col('#c49a6c'), { wood: 0.5 }); box(GIS, f, 2.3, 2.8, 1.7, 2.1, z + 0.92, z + 1.35, col('#d0413a')); obstR(0, f, 1.9, 4.5, 1.45, 2.2);
    box(GI, f, 5.0, 6.6, 1.65, 2.1, z, z + 0.44, col('#8a6544'), { wood: 0.5 }); obstR(0, f, 4.9, 6.7, 1.55, 2.2);
    // 植物
    [['monstera', 2.3, -6.9, 1.0], ['monstera', 6.6, 1.5, 0.9], ['palm', 11.6, -0.4, 0.75], ['small', 0.2, 1.7, 1.2]].forEach(function (q) { plantAt(GI, f, q[0], q[1], q[2], z, q[3]); obst(0, f, q[1], q[2], 0.45); });
    // 天井の あかり
    [[4.3, -5.5], [9.0, -3.0], [9.0, 0.2], [4.3, -0.4], [0.6, -5.4]].forEach(function (q) { var p = P(f, q[0], q[1], 0); beam(GIS, [p[0], p[1], z + FH - 0.32], [p[0], p[1], z + 2.75], 0.006, col('#2b2a2e')); cyl(GIS, f, q[0], q[1], z + 2.62, z + 2.78, 0.2, 0.06, 8, col('#2b2a2e'), false); ballF(GLN, f, q[0], q[1], z + 2.6, 0.09, 0.07, col('#ffe7c2')); });
  }
  // ---------- 2階: 机・社長の席・会議の机 ----------
  var DESK2 = { r1: -1.3, r2: 1.1, a: [3.9, 5.7, 7.5] };
  function screen(f, a, b, z, faceB, id, kind, big) {     // 机の上の画面(人ごとの中身)
    var w = big ? 0.42 : 0.31, h = big ? 0.26 : 0.2, p = P(f, a, b, 0), ki = SCR.kinds.indexOf(kind); if (ki < 0) ki = 0;
    var ux = f.ux * -faceB, uy = f.uy * -faceB;
    beam(GIS, [p[0], p[1], z], [p[0], p[1], z + 0.18], 0.02, col('#2b2a2e'));
    box(GIS, f, a - w - 0.02, a + w + 0.02, b - 0.03, b + 0.03, z + 0.14, z + 0.18 + h * 2 + 0.04, col('#1b1d24'));
    var i0 = GSN_S.p.length / 3, u0 = ki * 128 / 1152 + 0.004, u1 = (ki + 1) * 128 / 1152 - 0.004;
    var fx = f.bx * faceB * 0.035, fy = f.by * faceB * 0.035;
    GSN_S.quad([p[0] - ux * w + fx, p[1] - uy * w + fy, z + 0.16], [p[0] + ux * w + fx, p[1] + uy * w + fy, z + 0.16], [p[0] + ux * w + fx, p[1] + uy * w + fy, z + 0.16 + h * 2], [p[0] - ux * w + fx, p[1] - uy * w + fy, z + 0.16 + h * 2], [0.08, 0.08, 0.1], [[u0, 0], [u1, 0], [u1, 0.26], [u0, 0.26]]);
    SCREENS.push({ id: id, i0: i0, i1: GSN_S.p.length / 3 });
  }
  var GSN_S = null;
  function buildF2() {
    var f = FR[1], z = Z[1], dk = col('#e9dfcf'), lg = col('#2b2a2e'), cc = ['#ff2e88', '#2f9e9a', '#f2c14e', '#6d5bd0', '#ef6f3c', '#3a86ff'];
    // 机 6つ(2列)
    var ids1 = ['arjun', 'freya', 'lucas'], ids2 = ['amara', 'mateo', 'chloe'], K1 = ['bug', 'shield', 'game'], K2 = ['trend', 'idea', 'doc'];
    DESK2.a.forEach(function (a, i) {
      box(GI, f, a - 0.88, a + 0.88, -0.9, 0.7, z + 0.55, z + 0.6, dk, { wood: 0.5, bottom: true });
      [[-0.82, -0.85], [0.82, -0.85], [-0.82, 0.65], [0.82, 0.65]].forEach(function (q) { var p = P(f, a + q[0], q[1], 0); beam(GIS, [p[0], p[1], z], [p[0], p[1], z + 0.55], 0.025, lg); });
      screen(f, a, -0.35, z + 0.6, -1, ids1[i], K1[i]); screen(f, a, 0.15, z + 0.6, 1, ids2[i], K2[i]);
      box(GIS, f, a - 0.22, a + 0.22, -0.75, -0.62, z + 0.6, z + 0.62, col('#3a3d44')); box(GIS, f, a - 0.22, a + 0.22, 0.42, 0.55, z + 0.6, z + 0.62, col('#3a3d44'));
      chair(GIS, f, a, DESK2.r1, z, 0, 1, col(cc[i]), 0.27); chair(GIS, f, a, DESK2.r2, z, 0, -1, col(cc[i + 3]), 0.27);
      cyl(GIS, f, a + 0.6, -0.6, z + 0.6, z + 0.7, 0.04, 0.04, 8, col(cc[(i + 2) % 6]), true);    // マグカップ
    });
    box(GIS, f, 3.0, 8.4, -0.12, -0.08, z + 0.6, z + 0.95, col('#ff6fae'));      // 仕切り
    obstR(1, f, 2.98, 8.42, -0.92, 0.72);
    // 社長の席
    box(GI, f, 6.6, 8.8, -5.0, -4.25, z + 0.6, z + 0.67, col('#5a3a26'), { wood: 0.5, bottom: true }); box(GI, f, 6.65, 6.85, -4.95, -4.3, z, z + 0.6, col('#4a3020')); box(GI, f, 8.55, 8.75, -4.95, -4.3, z, z + 0.6, col('#4a3020'));
    screen(f, 7.7, -4.5, z + 0.67, -1, 'nobu', 'dash', true);
    chair(GIS, f, 7.7, -5.55, z, 0, 1, col('#2b2a2e'), 0.29);
    box(GIS, f, 6.9, 7.3, -4.4, -4.3, z + 0.67, z + 0.74, col('#e3c27a'));
    obstR(1, f, 6.55, 8.85, -5.05, -4.2);
    // 会議の机とホワイトボード
    table(GIS, f, 3.2, -4.3, z, 0.85, 0.55, col('#fbfaf6'), lg); obst(1, f, 3.2, -4.3, 0.9);
    chair(GIS, f, 2.0, -4.3, z, 1, 0, col('#f2c14e'), 0.27); chair(GIS, f, 3.85, -5.35, z, -0.5, 1, col('#2f9e9a'), 0.27); chair(GIS, f, 3.85, -3.25, z, -0.5, -1, col('#ff2e88'), 0.27);
    box(GIS, f, -1.3, -1.24, -6.1, -3.7, z + 0.82, z + 2.38, col('#c0c4cc')); panel(GSN, f, -1.23, -6.0, -1.23, -3.8, z + 0.9, z + 2.3, sgUV('wb'));
    // 植物・あかり
    [['monstera', 9.0, 1.7, 0.9], ['small', -0.9, -6.0, 1.1], ['banana', 9.0, -5.9, 0.75]].forEach(function (q) { plantAt(GI, f, q[0], q[1], q[2], z, q[3]); obst(1, f, q[1], q[2], 0.45); });
    [[5.7, -0.1], [3.2, -4.3], [7.7, -4.6]].forEach(function (q) { var p = P(f, q[0], q[1], 0); beam(GIS, [p[0], p[1], z + FH - 0.32], [p[0], p[1], z + 2.5], 0.006, col('#2b2a2e')); ballF(GLN, f, q[0], q[1], z + 2.42, 0.16, 0.12, col('#ffe7c2')); });
    // 2階のテラス(1階の屋根の上)
    var f0 = FR[0];
    table(GX, f0, 11.6, -5.0, z, 0.45, 0.74, col('#f4efe6'), lg); obst(1, f0, 11.6, -5.0, 0.5);
    chair(GX, f0, 10.8, -5.0, z, 1, 0, col('#ff2e88')); chair(GX, f0, 12.4, -5.0, z, -1, 0, col('#2f9e9a')); obst(1, f0, 10.8, -5.0, 0.3); obst(1, f0, 12.4, -5.0, 0.3);
    [[12.6, -1.4], [12.6, 0.6]].forEach(function (q, i) { lounger(GX, f0, q[0], q[1], z, 0.7, -0.7, col(i ? '#f2c14e' : '#7ff0d0')); obst(1, f0, q[0], q[1], 0.7); });
    [['palm', 12.9, -7.2, 0.9], ['banana', 10.3, 1.7, 0.8], ['monstera', 13.0, -3.0, 0.8]].forEach(function (q) { plantAt(GX, f0, q[0], q[1], q[2], z, q[3]); obst(1, f0, q[1], q[2], 0.5); });
  }
  function lounger(g, f, a, b, z, fa, fb, cl) {      // 寝いす(fa,fb = 足の向き)
    var L = Math.hypot(fa, fb), ua = fa / L, ub = fb / L, va = -ub, vb = ua;
    function Q(x, y) { return [a + ua * y + va * x, b + ub * y + vb * x]; }
    flat(g, f, [Q(-0.3, -0.4), Q(0.3, -0.4), Q(0.3, 0.8), Q(-0.3, 0.8)], z + 0.32, cl);
    var p0 = Q(-0.3, -0.4), p1 = Q(0.3, -0.4), p2 = Q(0.3, -1.0), p3 = Q(-0.3, -1.0);
    var A = P(f, p0[0], p0[1], z + 0.32), B = P(f, p1[0], p1[1], z + 0.32), C = P(f, p2[0], p2[1], z + 0.92), D = P(f, p3[0], p3[1], z + 0.92);
    g.quad(A, B, C, D, mul(cl, 0.9));
    [Q(-0.28, 0.75), Q(0.28, 0.75), Q(-0.28, -0.9), Q(0.28, -0.9)].forEach(function (q) { var p = P(f, q[0], q[1], 0); beam(g, [p[0], p[1], z], [p[0], p[1], z + 0.32], 0.02, col('#8a6544')); });
  }
  // ---------- 3階: アトリエ(休む所)・ピンボール ----------
  var PIN = { a: 2.375, b: -0.25, ok: false };
  function buildF3() {
    var f = FR[2], z = Z[2], lg = col('#2b2a2e');
    // リクライニングチェア 3つ(海の方を向く)
    [[1.6, -5.9, '#e0a63a'], [3.6, -6.1, '#2f9e9a'], [5.6, -5.9, '#ff6fae']].forEach(function (q) {
      var c = col(q[2]);
      box(GIS, f, q[0] - 0.36, q[0] + 0.36, q[1] - 0.3, q[1] + 0.45, z + 0.08, z + 0.34, c);
      var A = P(f, q[0] - 0.36, q[1] + 0.42, z + 0.34), B = P(f, q[0] + 0.36, q[1] + 0.42, z + 0.34), C = P(f, q[0] + 0.36, q[1] + 1.0, z + 1.02), D = P(f, q[0] - 0.36, q[1] + 1.0, z + 1.02);
      GIS.quad(A, B, C, D, mul(c, 0.9)); GIS.quad([A[0], A[1], A[2] - 0.12], [B[0], B[1], B[2] - 0.12], [C[0], C[1], C[2] - 0.12], [D[0], D[1], D[2] - 0.12], mul(c, 0.7));
      var E = P(f, q[0] - 0.33, q[1] - 0.3, z + 0.3), F2 = P(f, q[0] + 0.33, q[1] - 0.3, z + 0.3), G2 = P(f, q[0] + 0.33, q[1] - 0.85, z + 0.2), H2 = P(f, q[0] - 0.33, q[1] - 0.85, z + 0.2);
      GIS.quad(E, F2, G2, H2, mul(c, 0.95));
      box(GIS, f, q[0] - 0.42, q[0] - 0.36, q[1] - 0.25, q[1] + 0.55, z + 0.1, z + 0.55, col('#6e4a30')); box(GIS, f, q[0] + 0.36, q[0] + 0.42, q[1] - 0.25, q[1] + 0.55, z + 0.1, z + 0.55, col('#6e4a30'));
      obst(2, f, q[0], q[1] + 0.2, 0.55);
    });
    [[2.6, -5.6], [4.6, -5.6]].forEach(function (q) { table(GIS, f, q[0], q[1], z, 0.22, 0.5, col('#f4efe6'), lg); cyl(GIS, f, q[0], q[1], z + 0.5, z + 0.58, 0.04, 0.035, 8, col('#ffffff'), true); });
    // ボードゲームの低い机・ざぶとん
    box(GI, f, 2.9, 3.9, -2.95, -2.25, z, z + 0.3, col('#a87b52'), { wood: 0.5 }); obstR(2, f, 2.85, 3.95, -3.0, -2.2);
    var gp = P(f, 3.4, -2.6, 0); (function () { var A = P(f, 3.05, -2.85, z + 0.305), B = P(f, 3.75, -2.85, z + 0.305), C = P(f, 3.75, -2.35, z + 0.305), D = P(f, 3.05, -2.35, z + 0.305); var u = sgUV('game'); GSN.quad(A, B, C, D, [1, 1, 1], [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]); })();
    [[-0.15, -0.1, '#ff2e88'], [0.2, 0.05, '#2f5fa8'], [0.05, 0.15, '#f9c80e']].forEach(function (q) { var p = P(f, 3.4 + q[0], -2.6 + q[1], 0); cyl(GIS, f, 3.4 + q[0], -2.6 + q[1], z + 0.31, z + 0.38, 0.03, 0.015, 6, col(q[2]), true); });
    [[3.4, -3.45], [3.4, -1.75]].forEach(function (q, i) { box(GIS, f, q[0] - 0.3, q[0] + 0.3, q[1] - 0.3, q[1] + 0.3, z, z + 0.18, col(i ? '#6d5bd0' : '#ef6f3c')); });
    // お茶の机
    table(GIS, f, 6.8, -2.4, z, 0.55, 0.7, col('#f4efe6'), lg); obst(2, f, 6.8, -2.4, 0.6);
    chair(GIS, f, 6.0, -2.4, z, 1, 0, col('#2f9e9a'), 0.27); chair(GIS, f, 7.6, -2.4, z, -1, 0, col('#f2c14e'), 0.27);
    cyl(GIS, f, 6.8, -2.4, z + 0.7, z + 0.86, 0.1, 0.08, 10, col('#ffffff'), true); cyl(GIS, f, 6.8, -2.4, z + 0.86, z + 0.9, 0.04, 0.02, 6, col('#ffffff'), true);
    // 楽器: 電子ピアノ・ギター
    box(GIS, f, -1.25, -0.75, -6.6, -5.2, z + 0.62, z + 0.75, col('#1b1d24')); box(GIS, f, -0.82, -0.74, -6.55, -5.25, z + 0.72, z + 0.76, col('#fbfbf8'));
    [[-6.5], [-5.3]].forEach(function (q) { var p = P(f, -1.0, q[0], 0); beam(GIS, [p[0], p[1], z], [p[0], p[1], z + 0.62], 0.025, lg); });
    obstR(2, f, -1.3, -0.7, -6.65, -5.15); cyl(GIS, f, -0.2, -5.9, z, z + 0.28, 0.18, 0.18, 8, col('#2b2a2e'), true);
    var gq = P(f, -0.95, -4.3, 0); beam(GIS, [gq[0], gq[1], z], [gq[0], gq[1], z + 0.5], 0.02, lg); ball(GIS, gq[0], gq[1], z + 0.55, 0.2, 0.26, col('#c46a2e')); beam(GIS, [gq[0], gq[1], z + 0.7], [gq[0], gq[1], z + 1.25], 0.03, col('#3a2a1e')); obst(2, f, -0.95, -4.3, 0.3);
    // デザイン係の作業台・イーゼル
    box(GI, f, 5.0, 8.0, 1.2, 2.0, z + 0.82, z + 0.88, col('#d8c3a2'), { wood: 0.5, bottom: true }); [[5.05, 1.25], [7.95, 1.25], [5.05, 1.95], [7.95, 1.95]].forEach(function (q) { var p = P(f, q[0], q[1], 0); beam(GIS, [p[0], p[1], z], [p[0], p[1], z + 0.82], 0.03, lg); });
    obstR(2, f, 4.95, 8.05, 1.15, 2.05);
    ['#ff2e88', '#7ff0d0', '#ffd23f', '#6d5bd0', '#3a86ff'].forEach(function (c, i) { cyl(GIS, f, 5.3 + i * 0.3, 1.5, z + 0.88, z + 1.02, 0.07, 0.07, 8, col(c), true); });
    box(GIS, f, 6.9, 7.8, 1.3, 1.9, z + 0.88, z + 0.9, col('#ffffff')); box(GIS, f, 7.0, 7.3, 1.4, 1.7, z + 0.9, z + 0.905, col('#ff7eb9'));
    var ez = P(f, 4.3, 1.5, 0); beam(GIS, [ez[0], ez[1], z], [ez[0], ez[1], z + 1.7], 0.025, col('#8a6544')); box(GIS, f, 3.85, 4.75, 1.42, 1.48, z + 0.85, z + 1.55, col('#fbfaf6')); box(GIS, f, 4.0, 4.6, 1.4, 1.42, z + 0.95, z + 1.45, col('#7ff0d0')); obst(2, f, 4.3, 1.5, 0.35);
    // ピンボールの台(木とピンクの光・うしろの電光の箱)
    var pa = PIN.a, w = 0.38, pb0 = 0.3, pb1 = 1.75, wd = col('#3a2416');
    box(GI, f, pa - w, pa + w, pb0, pb1, z + 0.7, z + 0.86, wd, { wood: 0.6, bottom: true });
    var A = P(f, pa - w, pb0, z + 0.9), B = P(f, pa + w, pb0, z + 0.9), C = P(f, pa + w, pb1, z + 1.08), D = P(f, pa - w, pb1, z + 1.08);
    GI.quad([A[0], A[1], z + 0.86], [B[0], B[1], z + 0.86], B, A, wd); [[A, D], [B, C]].forEach(function (e) { GI.quad([e[0][0], e[0][1], z + 0.86], [e[1][0], e[1][1], z + 0.86], e[1], e[0], wd); });
    PIN.top = (function () { var g = new G('ピンボールの盤'); g.quad(A, B, C, D, [1, 1, 1], [[0, 0], [1, 0], [1, 1], [0, 1]]); return g; })();
    [[pa - w, pb0 + 0.05], [pa + w, pb0 + 0.05], [pa - w, pb1 - 0.05], [pa + w, pb1 - 0.05]].forEach(function (q) { var p = P(f, q[0], q[1], 0); beam(GIS, [p[0], p[1], z], [p[0], p[1], z + 0.72], 0.035, col('#c0c4cc')); });
    beam(GLN, P(f, pa - w - 0.01, pb0, z + 0.9), P(f, pa - w - 0.01, pb1, z + 1.08), 0.018, col('#ff4fd8')); beam(GLN, P(f, pa + w + 0.01, pb0, z + 0.9), P(f, pa + w + 0.01, pb1, z + 1.08), 0.018, col('#ff4fd8'));
    box(GI, f, pa - w, pa + w, pb1 - 0.2, pb1, z + 1.08, z + 1.9, wd, { wood: 0.6 });
    PIN.back = (function () { var g = new G('ピンボールの箱'); panel(g, f, pa - w + 0.04, pb1 - 0.205, pa + w - 0.04, pb1 - 0.205, z + 1.2, z + 1.84, [0, 0, 1, 1]); return g; })();
    box(GIS, f, pa - 0.06, pa + 0.06, pb0 - 0.04, pb0, z + 0.78, z + 0.82, col('#ff2e88'));
    obstR(2, f, pa - w - 0.05, pa + w + 0.05, pb0 - 0.05, pb1 + 0.05);
    // ラグ・植物・あかり
    flat(GIS, f, [[0.8, -4.2], [5.9, -4.2], [5.9, -1.2], [0.8, -1.2]], z + 0.012, col('#e9d8c4'));
    [['monstera', 7.9, -6.7, 1.0], ['palm', 8.0, -0.6, 0.7], ['small', 0.2, -6.9, 1.2]].forEach(function (q) { plantAt(GI, f, q[0], q[1], q[2], z, q[3]); obst(2, f, q[1], q[2], 0.45); });
    [[3.6, -4.8], [6.8, -2.4], [3.4, -2.6], [6.5, 1.0]].forEach(function (q) { var p = P(f, q[0], q[1], 0); beam(GIS, [p[0], p[1], z + FH - 0.42], [p[0], p[1], z + 2.6], 0.006, col('#2b2a2e')); ballF(GLN, f, q[0], q[1], z + 2.5, 0.14, 0.14, col(['#ffe7c2', '#ffd0e6', '#d6fff0', '#ffe7c2'][q[0] > 6 ? 1 : 0])); });
  }
  // ---------- 屋上: 看板・見どころの矢印・いす ----------
  function buildRoof() {
    var f = FR[3], F = FL[3], z = Z[3], bS = F.b0 - FL[2].lean - 0.12;
    // 看板(シンプルに ROUGEX TREE)
    [1.0, 7.5].forEach(function (a) { var p = P(f, a, bS + 0.12, 0); beam(GXS, [p[0], p[1], z], [p[0], p[1], z + 1.62], 0.05, col('#2b2a2e')); });
    box(GXS, f, 0.55, 7.95, bS + 0.02, bS + 0.12, z + 0.28, z + 1.58, col('#1b1d24'));
    panel(GSG, f, 0.6, bS, 7.9, bS, z + 0.32, z + 1.54, sgUV('roof'));
    SIGNPOS = { f: f, a0: 0.6, a1: 7.9, b: bS, z0: z + 0.3, z1: z + 1.56 };
    // いす・パラソル・植物
    [[5.4, -5.6], [6.9, -5.6]].forEach(function (q, i) { lounger(GXS, f, q[0], q[1], z, 0, -1, col(i ? '#ff6fae' : '#7ff0d0')); obst(3, f, q[0], q[1], 0.7); });
    var pp = P(f, 6.15, -4.4, 0); beam(GXS, [pp[0], pp[1], z], [pp[0], pp[1], z + 2.4], 0.04, col('#f4f1ea')); obst(3, f, 6.15, -4.4, 0.12);
    for (var i = 0; i < 8; i++) { var t0 = i / 8 * Math.PI * 2, t1 = (i + 1) / 8 * Math.PI * 2; GXS.tri([pp[0], pp[1], z + 2.6], [pp[0] + Math.cos(t0) * 1.5, pp[1] + Math.sin(t0) * 1.5, z + 2.1], [pp[0] + Math.cos(t1) * 1.5, pp[1] + Math.sin(t1) * 1.5, z + 2.1], col(i % 2 ? '#2f9e9a' : '#fbf7f0')); }
    [['palm', 7.8, 1.6, 0.7], ['small', 2.2, 1.7, 1.3], ['banana', -0.8, -6.7, 0.7]].forEach(function (q) { plantAt(GXS, f, q[0], q[1], q[2], z, q[3]); obst(3, f, q[1], q[2], 0.5); });
    // 見どころの矢印(本当の方角を向く)と 望遠鏡
    var post = P(f, 3.6, 1.4, 0); beam(GXS, [post[0], post[1], z], [post[0], post[1], z + 2.2], 0.05, col('#6e4a30')); obst(3, f, 3.6, 1.4, 0.2);
    [['arrowT', 40, -78, 1.95], ['arrowX', 679.5, 385.5, 1.6], ['arrowW', 581, -649, 1.25]].forEach(function (q) {
      var dx = q[1] - post[0], dy = q[2] - post[1], L = Math.hypot(dx, dy); dx /= L; dy /= L;
      var A = [post[0] + dx * 0.05, post[1] + dy * 0.05], B = [post[0] + dx * 1.25, post[1] + dy * 1.25], u = sgUV(q[0]), uf = sgUVflip(q[0]);
      GSG.quad([A[0], A[1], z + q[3] - 0.1], [B[0], B[1], z + q[3] - 0.1], [B[0], B[1], z + q[3] + 0.1], [A[0], A[1], z + q[3] + 0.1], [1, 1, 1], [[u[0], u[1]], [u[2], u[1]], [u[2], u[3]], [u[0], u[3]]]);
      GSG.quad([B[0] - dy * 0.004, B[1] + dx * 0.004, z + q[3] - 0.1], [A[0] - dy * 0.004, A[1] + dx * 0.004, z + q[3] - 0.1], [A[0] - dy * 0.004, A[1] + dx * 0.004, z + q[3] + 0.1], [B[0] - dy * 0.004, B[1] + dx * 0.004, z + q[3] + 0.1], [1, 1, 1], [[uf[2], uf[1]], [uf[0], uf[1]], [uf[0], uf[3]], [uf[2], uf[3]]]);
    });
    var tp = P(f, 7.7, -6.6, 0), tw = [40 - tp[0], -78 - tp[1]], tl = Math.hypot(tw[0], tw[1]);
    [0, 2.1, 4.2].forEach(function (a) { beam(GXS, [tp[0] + Math.cos(a) * 0.25, tp[1] + Math.sin(a) * 0.25, z], [tp[0], tp[1], z + 1.1], 0.015, col('#2b2a2e')); });
    beam(GXS, [tp[0] - tw[0] / tl * 0.35, tp[1] - tw[1] / tl * 0.35, z + 1.05], [tp[0] + tw[0] / tl * 0.45, tp[1] + tw[1] / tl * 0.45, z + 1.35], 0.06, col('#e3c27a')); obst(3, f, 7.7, -6.6, 0.3);
  }
  var SIGNPOS = null;

  // ---------- 伝言板(外・デッキの左) ----------
  var MSG = { a: 0.4, b: -10.6, ang: -2.36 };
  function buildMsgBoard() {
    var f = FR[0], z = Z[0], fa = Math.cos(MSG.ang), fb = Math.sin(MSG.ang), ua = -fb, ub = fa;     // f = 見る人の方・u = 板の横
    function Q(x, y) { return [MSG.a + ua * x + fa * y, MSG.b + ub * x + fb * y]; }
    var wd = col('#6e4a30'), rf = col('#2d4a3e');
    [-1.15, 1.15].forEach(function (x) { var q = Q(x, 0), p = P(f, q[0], q[1], 0); beam(GX, [p[0], p[1], z], [p[0], p[1], z + 2.55], 0.07, wd); });
    var c0 = Q(-1.2, 0.02), c1 = Q(1.2, 0.02);
    box2(GX, f, Q(-1.1, -0.04), Q(1.1, -0.04), Q(1.1, 0.04), Q(-1.1, 0.04), z + 0.72, z + 2.22, col('#3a2a1e'));
    MSG.mesh = (function () { var g = new G('伝言板'); var A = Q(-1.02, 0.05), B = Q(1.02, 0.05); panel(g, f, A[0], A[1], B[0], B[1], z + 0.8, z + 2.14, [0, 0, 1, 1]); return g.mesh(MAT.msg, far); })();
    // 小さな屋根
    var r0 = Q(-1.35, -0.35), r1 = Q(1.35, -0.35), r2 = Q(1.35, 0.42), r3 = Q(-1.35, 0.42), rm0 = Q(-1.35, 0.03), rm1 = Q(1.35, 0.03);
    GXS.quad(P(f, r0[0], r0[1], z + 2.42), P(f, r1[0], r1[1], z + 2.42), P(f, rm1[0], rm1[1], z + 2.72), P(f, rm0[0], rm0[1], z + 2.72), rf);
    GXS.quad(P(f, rm0[0], rm0[1], z + 2.72), P(f, rm1[0], rm1[1], z + 2.72), P(f, r2[0], r2[1], z + 2.42), P(f, r3[0], r3[1], z + 2.42), mul(rf, 0.85));
    var h0 = Q(-0.6, 0.06), h1 = Q(0.6, 0.06); panel(GSG, f, h0[0], h0[1], h1[0], h1[1], z + 2.2, z + 2.48, sgUV('msgHead'));
    var q = Q(0, 0); obst(0, f, q[0], q[1], 0.0); obstR(0, { ux: f.ux * ua + f.bx * ub, uy: f.uy * ua + f.by * ub, bx: f.ux * fa + f.bx * fb, by: f.uy * fa + f.by * fb }, -1.25, 1.25, -0.15, 0.15);
    // 島の座標(人が前に立つ所)
    var st = Q(0, 1.3); MSG.front = P(f, st[0], st[1], z);
    ['banana', 'small'].forEach(function (k, i) { var p = Q(i ? 1.6 : -1.7, -0.2); plantAt(GX, f, k, p[0], p[1], z, i ? 1.1 : 0.85); obst(0, f, p[0], p[1], 0.45); });
  }
  function box2(g, f, A, B, C, D, z0, z1, cl) {     // 4つ角の箱
    var q = [A, B, C, D].map(function (p) { return P(f, p[0], p[1], 0); });
    for (var i = 0; i < 4; i++) { var a = q[i], b = q[(i + 1) % 4]; g.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], mul(cl, i % 2 ? 0.88 : 1)); }
    g.quad([q[0][0], q[0][1], z1], [q[1][0], q[1][1], z1], [q[2][0], q[2][1], z1], [q[3][0], q[3][1], z1], cl);
  }
  // 掲示板・伝言板・ピンボールの箱の 絵(あとで描く)
  var BOARD = { cv: null, tex: null, mesh: null }, MSGB = { cv: null, tex: null };

  // ================= 人(社長と社員) =================
  //   1人を1つの形に。頂点に「部分(part)」の番号: 0=体と頭 1=左腕 2=右腕 3=もも 4=すね(くつ) 5=カップ 6=道具(ローラー)
  //   腕・足・持ち物は 描く側で回す(uArm・uLeg・uTool)。1人 = 描く回数 1。
  function PB(T) { this.T = T; this.p = []; this.n = []; this.u = []; this.c = []; this.k = []; }
  PB.prototype.add = function (geo, color, pos, rot, scl, part, uv, raw) {
    var T = this.T, g = geo.index ? geo.toNonIndexed() : geo;
    var q = rot && rot.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0));
    var s = scl === undefined || scl === null ? [1, 1, 1] : (typeof scl === 'number' ? [scl, scl, scl] : scl);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(pos[0], pos[1], pos[2]), q, new T.Vector3(s[0], s[1], s[2])));
    var Pp = g.attributes.position.array, N = g.attributes.normal.array, UV = g.attributes.uv ? g.attributes.uv.array : null, c = new T.Color(color);
    if (!raw) { c.r = Math.pow(c.r, 1.25) * 0.86; c.g = Math.pow(c.g, 1.25) * 0.86; c.b = Math.pow(c.b, 1.25) * 0.86; }
    var nv = Pp.length / 3;
    for (var i = 0; i < Pp.length; i++) { this.p.push(Pp[i]); this.n.push(N[i]); }
    for (i = 0; i < nv; i++) {
      this.c.push(c.r, c.g, c.b); this.k.push(part || 0);
      if (uv && UV) this.u.push(uv[0] + (uv[2] - uv[0]) * UV[i * 2], uv[1] + (uv[3] - uv[1]) * UV[i * 2 + 1]); else this.u.push(UVW[0], UVW[1]);
    }
    if (g !== geo) g.dispose(); geo.dispose();
  };
  PB.prototype.geo = function () {
    for (var i = 0; i < this.p.length; i++) if (this.p[i] !== this.p[i]) { S.nan = (S.nan || []); S.nan.push('人@' + i); this.p[i] = 0; }
    var T = this.T, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('part', new T.Float32BufferAttribute(this.k, 1));
    g.computeBoundingSphere(); return g;
  };
  var VS_HEAD = 'attribute float part;\nuniform vec4 uArm; uniform vec4 uLeg; uniform vec4 uTool; uniform vec3 uHand;\n' +
    'mat3 kRX(float a){float c=cos(a),s=sin(a);return mat3(1.0,0.0,0.0, 0.0,c,s, 0.0,-s,c);}\n' +
    'mat3 kRZ(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.0, -s,c,0.0, 0.0,0.0,1.0);}\n';
  var VS_BODY = 'vec3 objectNormal = vec3( normal );\n vec3 kP = position; float kSit = uLeg.x;\n' +
    ' if (part > 0.5 && part < 2.5) { float sd = part < 1.5 ? 1.0 : -1.0; vec3 pv = vec3(sd * uLeg.z, 0.87, 0.0); mat3 R = kRZ(sd * (part < 1.5 ? uArm.y : uArm.w)) * kRX(-(part < 1.5 ? uArm.x : uArm.z)); kP = pv + R * (kP - pv); objectNormal = R * objectNormal; }\n' +
    ' else if (part > 2.5 && part < 4.5) { float sg = kP.x > 0.0 ? 1.0 : -1.0; float th = kSit * 1.5708 + uLeg.y * sg; mat3 R = kRX(-th); vec3 hip = vec3(kP.x, 0.46, 0.0);\n' +
    '   if (part < 3.5) { kP = hip + R * (kP - hip); objectNormal = R * objectNormal; } else { vec3 kn = vec3(kP.x, 0.24, 0.0); mat3 Rs = kRX(-uLeg.y * sg * (1.0 - kSit)); kP = hip + R * (kn - hip) + Rs * (kP - kn); objectNormal = Rs * objectNormal; } }\n' +
    ' else if (part > 4.5) { vec3 pv = vec3(-uLeg.z, 0.87, 0.0); mat3 R = kRZ(-uArm.w) * kRX(-uArm.z); vec3 hd = pv + R * (uHand - pv); float vis = part < 5.5 ? uTool.x : uTool.y; kP = hd + (kP - uHand) * vis; }\n' +
    ' kP.y -= 0.2 * kSit;\n';
  function personMat(U2) {
    var m = new THREE.MeshLambertMaterial({ vertexColors: true, map: LOGO.tex, alphaTest: 0.5, side: THREE.DoubleSide, emissive: 0x1a1612, emissiveIntensity: 0 });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uArm = U2.arm; sh.uniforms.uLeg = U2.leg; sh.uniforms.uTool = U2.tool; sh.uniforms.uHand = U2.hand;
      sh.vertexShader = VS_HEAD + sh.vertexShader.replace('#include <beginnormal_vertex>', VS_BODY).replace('#include <begin_vertex>', 'vec3 transformed = kP;');
    };
    m.customProgramCacheKey = function () { return 'kaisha_hito'; };
    return m;
  }
  // 体の太さ(高さ y の所の 胴の半径)
  function torsoR(type, y) {
    var P0 = type === 'ふとめ' ? [[0.26, 0.6], [0.275, 0.72], [0.235, 0.86], [0.14, 0.96], [0.001, 1.0]] : [[0.19, 0.6], [0.198, 0.74], [0.18, 0.86], [0.12, 0.95], [0.001, 0.99]];
    var k = type === 'ほそめ' ? 0.92 : 1;
    for (var i = 1; i < P0.length; i++) if (y <= P0[i][1]) { var t = (y - P0[i - 1][1]) / (P0[i][1] - P0[i - 1][1]); return (P0[i - 1][0] + (P0[i][0] - P0[i - 1][0]) * t) * k; }
    return 0;
  }
  function buildPerson(T, d) {
    var L = d['見た目'] || {}, B = new PB(T), type = L['体'] || 'ふつう', fat = type === 'ふとめ', slim = type === 'ほそめ', k = slim ? 0.92 : 1;
    var skin = okHex(L['肌'], '#f1c9a5'), hair = okHex(L['髪'], '#3a2a1a'), top = okHex(L['服の色'], '#2f5fa8'), bot = okHex(L['下'], '#3a3f4c'), shoe = okHex(L['くつ'], '#2b2a2e');
    var cloth = L['服'] || 'Tシャツ', inner = okHex(L['中の色'], '#ffffff'), style = L['髪型'] || 'みじかい', hat = L['帽子'] || 'なし', hatC = okHex(L['帽子の色'], '#2b2a2e');
    var HY = 1.22, HR = 0.25, SH = fat ? 0.234 : (slim ? 0.168 : 0.18);
    function V(x, y, z) { return new T.Vector3(x, y, z); }
    function lathe(pts, c, part, ph0, phL, seg) { B.add(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), seg || 12, ph0 || 0, phL || Math.PI * 2), c, [0, 0, 0], null, null, part || 0); }
    function ball(r, c, pos, scl, w, h, part) { B.add(new T.SphereGeometry(r, w || 7, h || 5), c, pos, null, scl, part || 0); }
    function cyl(rt, rb, h, c, pos, rot, seg, part) { B.add(new T.CylinderGeometry(rt, rb, h, seg || 8), c, pos, rot, null, part || 0); }
    function boxg(w, h, dd, c, pos, rot, part) { B.add(new T.BoxGeometry(w, h, dd), c, pos, rot, null, part || 0); }
    function stick(a, b, r, c, part) { var dir = new T.Vector3().subVectors(b, a), len = dir.length(); dir.normalize(); B.add(new T.CylinderGeometry(r, r, len, 5), c, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), null, part || 0); }
    function logo(uv, pos, rotY, w, h, part) { B.add(new T.PlaneGeometry(w, h || w), '#ffffff', pos, [0, rotY || 0, 0], null, part || 0, uv, true); }
    // 足(もも = 3・すね = 4)
    [1, -1].forEach(function (sd) {
      cyl(0.066 * k, 0.064 * k, 0.24, bot, [sd * 0.085, 0.35, 0], null, 7, 3);
      cyl(0.062 * k, 0.06 * k, 0.22, bot, [sd * 0.085, 0.14, 0], null, 7, 4);
      ball(0.08, shoe, [sd * 0.085, 0.045, 0.03], [0.9, 0.55, 1.35], 7, 5, 4);
    });
    // こし
    if (fat) lathe([[0.001, 0.4], [0.2, 0.41], [0.25, 0.5], [0.26, 0.66]], bot); else lathe([[0.001, 0.4], [0.15 * k, 0.402], [0.185 * k, 0.45], [0.19 * k, 0.66]], bot);
    // 胴(服の種類)
    var prof = [0.6, 0.74, 0.86, 0.95, 0.99].map(function (y) { return [torsoR(type, y) || 0.001, y]; }); if (fat) prof[4][1] = 1.0;
    var frontAdd = 0;
    if (cloth === 'ニット' && L['しま']) {
      for (var i = 0; i < 7; i++) { var y0 = 0.6 + i * 0.05, y1 = y0 + 0.05; lathe([[torsoR(type, y0) + 0.004, y0], [torsoR(type, Math.min(y1, 0.95)) + 0.004, Math.min(y1, 0.95)]], i % 2 ? okHex(L['しま'], '#1d2a5c') : top); }
      lathe([[torsoR(type, 0.95) + 0.004, 0.95], [0.001, prof[4][1]]], top);
    } else lathe(prof.map(function (q) { return [q[0] + 0.004, q[1]]; }), cloth === 'ジャケット' ? inner : top);
    if (cloth === 'ジャケット') {     // 前のあいた上着(中の シャツが見える)
      lathe([[torsoR(type, 0.52) + 0.03, 0.52]].concat(prof.slice(0, 4).map(function (q) { return [q[0] + 0.024, q[1]]; })).concat([[0.11, 0.985]]), top, 0, 0.42, Math.PI * 2 - 0.84);
      [1, -1].forEach(function (sd) { boxg(0.06, 0.22, 0.02, top, [sd * 0.075, 0.86, torsoR(type, 0.86) + 0.012], [0.12, sd * -0.35, sd * -0.32]); });
      frontAdd = 0.0;
    }
    if (cloth === 'パーカー') {
      B.add(new T.SphereGeometry(0.16, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.6), top, [0, 0.95, -0.13 * k], [-0.9, 0, 0], [1.15, 0.8, 0.9]);
      boxg(0.26 * k, 0.11, 0.03, top, [0, 0.68, torsoR(type, 0.68) + 0.008]);
      [1, -1].forEach(function (sd) { stick(V(sd * 0.05, 0.95, torsoR(type, 0.92) + 0.01), V(sd * 0.055, 0.8, torsoR(type, 0.8) + 0.012), 0.006, '#f4f4f4'); });
    }
    if (cloth === 'シャツ') {
      [1, -1].forEach(function (sd) { boxg(0.08, 0.05, 0.018, '#ffffff' === top ? '#f0f0f0' : top, [sd * 0.05, 0.97, torsoR(type, 0.95) + 0.03], [0.5, sd * -0.5, sd * -0.6]); });
      [0.68, 0.76, 0.84].forEach(function (y) { ball(0.009, '#e8e2d6', [0, y, torsoR(type, y) + 0.004], null, 4, 3); });
    }
    if (cloth === 'Tシャツ' || cloth === 'エプロン') B.add(new T.TorusGeometry(0.1 * k, 0.016, 4, 12), cloth === 'エプロン' ? top : top, [0, 0.975, 0.0], [Math.PI / 2, 0, 0]);
    if (cloth === 'エプロン') {
      var ac = okHex(L['エプロンの色'], '#3d5a8a');
      lathe([[0.215 * k, 0.3], [0.212 * k, 0.6], [torsoR(type, 0.74) + 0.03, 0.74], [torsoR(type, 0.86) + 0.026, 0.86], [0.15 * k, 0.93]], ac, 0, -0.85, 1.7, 8);
      B.add(new T.TorusGeometry(0.11, 0.012, 3, 10, Math.PI), ac, [0, 0.98, 0.05], [0, 0, 0]);
      [['#ff2e88', 0.05, 0.5], ['#ffd23f', -0.08, 0.42], ['#7ff0d0', 0.1, 0.36]].forEach(function (q) { ball(0.016, q[0], [q[1], q[2], 0.218 * k], [1, 1, 0.4], 5, 3); });
      boxg(0.14, 0.09, 0.015, ac, [0.04, 0.5, 0.222 * k]);
      frontAdd = 0.03;
    }
    if (L['スカーフ']) { B.add(new T.TorusGeometry(0.1, 0.03, 4, 10), okHex(L['スカーフ'], '#ff2e88'), [0, 0.96, 0], [Math.PI / 2, 0, 0]); boxg(0.05, 0.12, 0.02, okHex(L['スカーフ'], '#ff2e88'), [0.04, 0.88, torsoR(type, 0.88) + 0.03], [0.2, 0, 0.3]); }
    // 腕(左 = 1・右 = 2)。ふだんは だらりと下げた形で作り、描く側で 肩を中心に回す
    var short = cloth === 'Tシャツ' || cloth === 'エプロン', sleeveC = (cloth === 'ジャケット' || cloth === 'パーカー' || cloth === 'シャツ' || cloth === 'ニット') ? top : top, hands = {};
    [1, -1].forEach(function (sd) {
      var part = sd > 0 ? 1 : 2, S = V(sd * SH, 0.87, 0), dir = V(sd * 0.3, -1, 0.06).normalize(), rot = new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir);
      if (short) { B.add(new T.CylinderGeometry(0.068, 0.064, 0.12, 8), top, [S.x + dir.x * 0.06, S.y + dir.y * 0.06, S.z + dir.z * 0.06], rot, null, part); B.add(new T.CapsuleGeometry(0.05, 0.2, 1, 6), skin, [S.x + dir.x * 0.18, S.y + dir.y * 0.18, S.z + dir.z * 0.18], rot, null, part); }
      else { B.add(new T.CapsuleGeometry(0.058, 0.22, 1, 6), sleeveC, [S.x + dir.x * 0.16, S.y + dir.y * 0.16, S.z + dir.z * 0.16], rot, null, part); if (cloth === 'ニット' && L['しま']) B.add(new T.TorusGeometry(0.059, 0.012, 3, 8), okHex(L['しま'], '#1d2a5c'), [S.x + dir.x * 0.2, S.y + dir.y * 0.2, S.z + dir.z * 0.2], new T.Quaternion().setFromUnitVectors(V(0, 0, 1), dir), null, part); }
      var h = V(S.x + dir.x * 0.33, S.y + dir.y * 0.33, S.z + dir.z * 0.33);
      ball(0.06, skin, [h.x, h.y, h.z], null, 6, 4, part);
      hands[sd > 0 ? 'l' : 'r'] = h;
    });
    // 頭と顔
    ball(HR, skin, [0, HY, 0], [1, 0.95, 0.96], 12, 9);
    [1, -1].forEach(function (sd) { ball(0.045, skin, [sd * HR * 0.97, HY - 0.02, -0.01], [0.6, 1, 1], 5, 3); });
    function fz(x, dy) { return 0.96 * Math.sqrt(Math.max(0, HR * HR - x * x - (dy / 0.95) * (dy / 0.95))); }
    [1, -1].forEach(function (sd) {
      var ex = sd * 0.085, ey = -0.02;
      ball(0.033, '#2b2116', [ex, HY + ey, fz(ex, ey) - 0.004], [1, 1.35, 0.55], 5, 4);
      ball(0.011, '#ffffff', [ex + 0.01, HY + ey + 0.016, fz(ex, ey) + 0.012], null, 3, 2);
      ball(0.04, '#ff9c9c', [sd * 0.15, HY - 0.09, fz(sd * 0.15, -0.09) - 0.002], [1, 0.65, 0.45], 5, 3);
      ball(0.02, hair, [ex, HY + 0.07, fz(ex, 0.07) + 0.004], [1.6, 0.45, 0.5], 5, 3);     // まゆ
    });
    if (L['ひげ'] && L['ひげの形'] !== 'くちひげ') { ball(0.19, okHex(L['ひげ'], '#222'), [0, HY - 0.2, 0.11], [1.05, 0.85, 0.72], 8, 5); }
    else ball(0.024, '#9c4038', [0, HY - 0.105, fz(0, -0.105) - 0.004], [1.5, 0.7, 0.5], 5, 3);
    if (L['ひげ'] && L['ひげの形'] === 'くちひげ') [1, -1].forEach(function (sd) { ball(0.05, okHex(L['ひげ'], '#222'), [sd * 0.045, HY - 0.075, fz(0.045, -0.075) + 0.004], [1.3, 0.55, 0.6], 5, 3); });
    if (L['めがね']) { var gc = okHex(L['めがね'], '#1c1c22'); [1, -1].forEach(function (sd) { B.add(new T.TorusGeometry(0.048, 0.008, 4, 12), gc, [sd * 0.085, HY - 0.02, fz(0.085, -0.02) + 0.02]); }); boxg(0.05, 0.01, 0.01, gc, [0, HY - 0.01, fz(0, -0.01) + 0.02]); }
    if (L['イヤリング']) [1, -1].forEach(function (sd) { B.add(new T.TorusGeometry(0.025, 0.006, 3, 8), okHex(L['イヤリング'], '#f3c94a'), [sd * HR * 1.0, HY - 0.08, 0], [0, Math.PI / 2, 0]); });
    // 髪
    var HRh = HR + 0.014, hatOn = hat !== 'なし' && hat !== 'バンダナ';
    if (style !== 'なし') {
      if (style === 'アフロ') { ball(0.36, hair, [0, HY + 0.1, -0.05], [1, 0.92, 0.95], 10, 7); }
      else {
        if (!hatOn) B.add(new T.SphereGeometry(HRh, 12, 5, 0, Math.PI * 2, 0, 1.15), hair, [0, HY + 0.03, -0.02]);
        else B.add(new T.SphereGeometry(HRh, 7, 2, 0, Math.PI, 0.5, 0.65), hair, [0, HY + 0.03, -0.02]);
        var back = style === 'ながい' ? 1.6 : (style === 'ボブ' ? 1.5 : 1.15);
        B.add(new T.SphereGeometry(HRh - 0.004, 8, 5, Math.PI, Math.PI, hatOn ? 0.4 : 0.9, back), hair, [0, HY - 0.005, -0.02]);
        if (style === 'ボブ') [1, -1].forEach(function (sd) { ball(1, hair, [sd * 0.2, HY - 0.08, 0.02], [0.08, 0.17, 0.16], 6, 4); });
        if (style === 'ながい') ball(1, hair, [0, HY - 0.32, -0.13], [0.24, 0.32, 0.09], 7, 4);
        if (style === 'おだんご') ball(0.11, hair, [0, HY + 0.22, -0.12], null, 7, 5);
        if (style === 'ポニー') { B.add(new T.CapsuleGeometry(0.06, 0.3, 2, 6), hair, [0, HY - 0.08, -0.29], [-0.35, 0, 0]); ball(0.04, '#ff2e88', [0, HY + 0.08, -0.25], null, 5, 3); }
        if (style === 'くるくる') for (var q = 0; q < 12; q++) { var aa = q / 12 * Math.PI * 2; ball(0.07, hair, [Math.cos(aa) * 0.2, HY + 0.12 + (q % 3) * 0.03, Math.sin(aa) * 0.2 - 0.03], null, 5, 4); }
        if (style === 'ツンツン') for (q = 0; q < 9; q++) { var a2 = q / 9 * Math.PI * 2; B.add(new T.ConeGeometry(0.05, 0.13, 5), hair, [Math.cos(a2) * 0.14, HY + 0.24, Math.sin(a2) * 0.14 - 0.02], [Math.sin(a2) * 0.5, 0, -Math.cos(a2) * 0.5]); }
      }
    }
    // 帽子・ヘッドホン
    var HB = HY + HR * 0.55, logoHat = null;
    if (hat === 'キャップ' || hat === 'うしろキャップ') {
      var bk = hat === 'うしろキャップ' ? Math.PI : 0;
      B.add(new T.SphereGeometry(HR + 0.022, 12, 4, 0, Math.PI * 2, 0, Math.PI / 2), hatC, [0, HY + 0.05, 0]);
      cyl(0.17, 0.17, 0.02, hatC, [Math.sin(bk) * 0.2, HY + 0.06, Math.cos(bk) * 0.2], [0.12 * Math.cos(bk), 0, 0], 10);
      logoHat = { pos: [0, HY + 0.17, (HR + 0.0) * (bk ? -1 : 1) * 0.9], rot: bk ? Math.PI : 0, rx: -0.5, s: 0.1 };
    } else if (hat === 'ニット帽') {
      B.add(new T.SphereGeometry(HR + 0.026, 12, 5, 0, Math.PI * 2, 0, 1.45), hatC, [0, HY + 0.05, 0]); B.add(new T.TorusGeometry(HR + 0.012, 0.04, 4, 12), hatC, [0, HY + 0.085, 0], [Math.PI / 2, 0, 0]);
      logoHat = { pos: [0, HY + 0.09, HR + 0.05], rot: 0, rx: 0, s: 0.08 };
    } else if (hat === 'バケットハット') {
      cyl(0.215, 0.235, 0.17, hatC, [0, HB + 0.07, 0], null, 12); B.add(new T.CylinderGeometry(0.235, 0.36, 0.08, 14, 1, true), hatC, [0, HB - 0.01, 0]);
      logoHat = { pos: [0, HB + 0.07, 0.236], rot: 0, rx: 0.06, s: 0.1 };
    } else if (hat === 'ベレー') {
      ball(1, hatC, [0.03, HB + 0.07, -0.01], [0.29, 0.085, 0.29], 12, 5); cyl(0.012, 0.016, 0.05, hatC, [0.03, HB + 0.16, -0.01]);
      logoHat = { pos: [0.24, HB + 0.07, 0.1], rot: 1.2, rx: 0, s: 0.07 };
    } else if (hat === 'バンダナ') {
      B.add(new T.TorusGeometry(HR + 0.004, 0.035, 4, 14), hatC, [0, HY + 0.1, 0], [Math.PI / 2 - 0.2, 0, 0]); ball(0.05, hatC, [0, HY + 0.13, -HR - 0.02], [1.4, 0.7, 0.7], 5, 3);
      logoHat = { pos: [0, HY + 0.12, HR + 0.03], rot: 0, rx: -0.2, s: 0.06 };
    }
    if (L['ヘッドホン']) { var hc = okHex(L['ヘッドホン'], '#f4f4f4'); B.add(new T.TorusGeometry(HR + 0.03, 0.018, 4, 12, Math.PI), hc, [0, HY + 0.02, 0], [0, Math.PI / 2, 0]); [1, -1].forEach(function (sd) { cyl(0.07, 0.07, 0.05, hc, [sd * (HR + 0.02), HY - 0.02, 0], [0, 0, Math.PI / 2], 10); }); }
    // かばん
    var bag = L['バッグ'] || 'なし', bagC = okHex(L['バッグの色'], '#efe6d2'), logoBag = null;
    if (bag === 'トート') { var bx0 = SH + 0.075; boxg(0.05, 0.3, 0.27, bagC, [bx0, 0.6, 0.02]); stick(V(bx0, 0.75, 0.1), V(SH - 0.02, 0.92, 0.05), 0.01, bagC); stick(V(bx0, 0.75, -0.06), V(SH - 0.02, 0.92, -0.05), 0.01, bagC); logoBag = { pos: [bx0 + 0.027, 0.6, 0.02], rot: Math.PI / 2, s: 0.16 }; }
    if (bag === 'リュック') { var rz = -(torsoR(type, 0.78) + 0.07); boxg(0.3, 0.36, 0.14, bagC, [0, 0.78, rz]); [1, -1].forEach(function (sd) { stick(V(sd * 0.1, 0.96, -0.12), V(sd * 0.11, 0.62, -0.15), 0.014, bagC); }); logoBag = { pos: [0, 0.78, rz - 0.072], rot: Math.PI, s: 0.14 }; }
    // ロゴ(全員どこかに)
    (d['ロゴ'] || []).slice(0, 6).forEach(function (lg) {
      var nm = lg['色'] || 'ピンク', pl = lg['場所'];
      if (pl === '胸') { var y = 0.86, x = 0.075, r = torsoR(type, y) + 0.008 + (cloth === 'ジャケット' ? 0.026 : frontAdd); logo(markUV(nm), [x, y, Math.sqrt(Math.max(0, r * r - x * x)) + 0.004], Math.asin(x / r) * 0.8, 0.07); }
      else if (pl === '胸まんなか') { logo(markUV(nm), [0, 0.79, torsoR(type, 0.79) + 0.01 + frontAdd], 0, 0.15); }
      else if (pl === 'エプロン') { logo(markUV(nm), [0, 0.8, torsoR(type, 0.8) + 0.036], 0, 0.15); }
      else if (pl === '背中') { var r2 = torsoR(type, 0.78) + (cloth === 'ジャケット' ? 0.032 : 0.01); logo(markUV(nm), [0, 0.78, -r2 - (bag === 'リュック' ? 0 : 0)], Math.PI, 0.25); }
      else if (pl === '背中の字') { var r3 = torsoR(type, 0.88) + (cloth === 'ジャケット' ? 0.03 : 0.012); logo(wordUV(nm), [0, 0.9, -r3], Math.PI, 0.28, 0.034); }
      else if (pl === 'そで') { var S2 = V(SH, 0.87, 0), dir = V(0.3, -1, 0.06).normalize(), pp = [S2.x + dir.x * 0.1 + 0.062, S2.y + dir.y * 0.1, S2.z]; logo(markUV(nm), pp, Math.PI / 2, 0.06, 0.06, 1); }
      else if (pl === '帽子' && logoHat) { B.add(new T.PlaneGeometry(logoHat.s, logoHat.s), '#ffffff', logoHat.pos, [logoHat.rx || 0, logoHat.rot, 0], null, 0, markUV(nm), true); }
      else if (pl === 'バッグ' && logoBag) { logo(markUV(nm), logoBag.pos, logoBag.rot, logoBag.s); }
    });
    // カップ(5)・ローラー(6)は 右手
    var hr = hands.r;
    cyl(0.042, 0.036, 0.09, '#ffffff', [hr.x, hr.y + 0.03, hr.z + 0.06], null, 8, 5); cyl(0.04, 0.04, 0.012, '#6b3a1e', [hr.x, hr.y + 0.072, hr.z + 0.06], null, 8, 5);
    if (d.id === 'yui') { B.add(new T.CylinderGeometry(0.011, 0.011, 0.95, 5), '#c0c4cc', [hr.x, hr.y + 0.47, hr.z + 0.04], null, null, 6); B.add(new T.CylinderGeometry(0.045, 0.045, 0.24, 10), '#ff7eb9', [hr.x, hr.y + 0.95, hr.z + 0.04], [0, 0, Math.PI / 2], null, 6); }
    return { geo: B.geo(), hand: hr, SH: SH, top: HY + HR + (hat === 'なし' ? 0.05 : 0.18) + (style === 'アフロ' ? 0.12 : 0), tris: B.p.length / 9 };
  }

  // ---------- いる所(spot)と 歩く道(node) ----------
  //   [枠の番号, 階, a, b, 向き(da,db), しぐさ, 高さのずらし, うしろに倒す]
  var SP = {
    'D_nobu': [1, 1, 7.7, -5.55, 0, 1, 'type'], 'D_arjun': [1, 1, 3.9, -1.3, 0, 1, 'type'], 'D_freya': [1, 1, 5.7, -1.3, 0, 1, 'type'], 'D_lucas': [1, 1, 7.5, -1.3, 0, 1, 'type'],
    'D_amara': [1, 1, 3.9, 1.1, 0, -1, 'type'], 'D_mateo': [1, 1, 5.7, 1.1, 0, -1, 'type'], 'D_chloe': [1, 1, 7.5, 1.1, 0, -1, 'type'],
    'M1': [1, 1, 2.0, -4.3, 1, 0, 'meet'], 'M2': [1, 1, 3.85, -5.35, -0.5, 1, 'meet'], 'M3': [1, 1, 3.85, -3.25, -0.5, -1, 'meet'],
    'W1': [1, 1, -0.5, -5.4, 1, 0, 'stand_meet'], 'W2': [1, 1, -0.5, -4.1, 1, 0, 'stand_meet'], 'W3': [1, 1, 4.6, -4.3, -1, 0, 'stand_meet'], 'W4': [1, 1, 2.6, -5.6, 0.3, 1, 'stand_meet'],
    'R1': [2, 2, 1.6, -5.75, 0, -1, 'recline', 0.08, -0.5], 'R2': [2, 2, 3.6, -5.95, 0, -1, 'recline', 0.08, -0.5], 'R3': [2, 2, 5.6, -5.75, 0, -1, 'recline', 0.08, -0.5],
    'Tc1': [2, 2, 6.0, -2.4, 1, 0, 'tea'], 'Tc2': [2, 2, 7.6, -2.4, -1, 0, 'tea'], 'G1': [2, 2, 3.4, -3.45, 0, 1, 'game', -0.09], 'G2': [2, 2, 3.4, -1.75, 0, -1, 'game', -0.09],
    'P1': [2, 2, -0.2, -5.9, -1, 0, 'piano', 0.01], 'PB': [2, 2, PIN.a, PIN.b, 0, 1, 'pinball'], 'Y': [2, 2, 6.5, 0.6, 0, 1, 'work'],
    'TT1': [0, 1, 11.0, -2.8, 0.7, -0.7, 'stand_cup'], 'TT2': [0, 1, 11.4, -6.7, 0.2, -1, 'stand_cup'], 'L1': [0, 1, 12.6, -1.4, 0.7, -0.7, 'lounge', 0.06, -0.85], 'L2': [0, 1, 12.6, 0.6, 0.7, -0.7, 'lounge', 0.06, -0.85],
    'BQ1': [0, 0, 22.45, -13.2, 0, 1, 'work'], 'BQ2': [0, 0, 20.2, -13.75, 0, -1, 'tea', 0.08], 'BQ3': [0, 0, 22.4, -16.25, 0, 1, 'tea', 0.08], 'BQ4': [0, 0, 26.5, -15.3, -0.6, -0.5, 'game', -0.04],
    'REC': [0, 0, 4.3, -2.7, 0, -1, 'recep'], 'REC2': [0, 0, 5.3, -2.75, 0, -1, 'recep'], 'SHOP': [0, 0, 9.0, -3.1, 0, -1, 'stand_cup'],
    'HN1': [0, 0, 31, -554.2, 0, -1, 'stand_cup', 2.0], 'HN2': [0, 0, 37, -554.3, 0, -1, 'stand_cup', 2.0], 'HN3': [0, 0, 44, -553.6, 0, -1, 'stand_cup', 2.0], 'HN4': [0, 0, 50, -553.2, 0, -1, 'stand_cup', 2.0], 'HN5': [0, 0, 56, -552.6, 0, -1, 'stand_cup', 2.0], 'HN6': [0, 0, 41, -554.4, 0, -1, 'stand_cup', 2.0], 'HN7': [0, 0, 34.5, -552.4, 0, -1, 'stand_cup', 2.0], 'HN8': [0, 0, 47, -552.3, 0, -1, 'stand_cup', 2.0], 'HN9': [0, 0, 59, -551.8, 0, -1, 'stand_cup', 2.0],      // 花火の浜(世界の x, y。最後の数は 高さの予備)
    'X1': [0, 0, 6.0, -9.0, 0, 1, 'deco'], 'X2': [0, 0, 16.0, -8.2, 1, 0, 'deco'], 'X3': [0, 0, 11.6, -2.8, 1, 0, 'deco'], 'X4': [0, 1, 12.4, -3.8, 1, 0, 'deco'], 'X5': [2, 2, 7.7, -4.8, 1, 0, 'deco']
  };
  var VIA = { D_nobu: 'f2f', D_arjun: 'f2c', D_freya: 'f2c', D_lucas: 'f2c', D_amara: 'f2b', D_mateo: 'f2b', D_chloe: 'f2b', M1: 'f2c', M2: 'f2c', M3: 'f2c', W1: 'f2c', W2: 'f2c', W3: 'f2c', W4: 'f2c',
    R1: 'f3c', R2: 'f3c', R3: 'f3e', Tc1: 'f3e', Tc2: 'f3e', G1: 'f3c', G2: 'f3w', P1: 'f3c', PB: 'f3w', Y: 'f3b', TT1: 'ter', TT2: 'ter', L1: 'ter', L2: 'ter', REC: 'f1r', REC2: 'f1r', SHOP: 'shop', BQ1: 'bbq', BQ2: 'bbq', BQ3: 'bbq2', BQ4: 'bbq2',
    HN1: 'hmD', HN2: 'hmD', HN3: 'hmD', HN4: 'hmD', HN5: 'hmD', HN6: 'hmD', HN7: 'hmD', HN8: 'hmD', HN9: 'hmD',
    X1: 'deckU', X2: 'deckP', X3: 'shop', X4: 'ter', X5: 'f3e' };
  function hamabeZ(x, y, d) { var h = window.OBRA_hamabe ? window.OBRA_hamabe() : null, g = h && h.ground ? h.ground(x, y) : null; return g !== null && g !== undefined ? g : d; }
  var NODES = null, EDGES = null;
  function nodesBuild() {
    // [枠, 階, a, b, 高さ(なければ 階の床)]
    var N = {
      deckL: [0, 0, 6.0, -14.0, ZLOW], deckU: [0, 0, 6.0, -10.2], deckP: [0, 0, 15.2, -7.2], msg: [0, 0, 1.6, -9.4], door: [0, 0, 4.3, -8.3], in1: [0, 0, 4.3, -6.4], f1c: [0, 0, 2.0, -5.0],
      f1s: [0, 0, 0.72, -3.1], f1rw: [0, 0, 2.3, -2.6], f1r: [0, 0, 4.3, -2.65], shopF: [0, 0, 6.4, -5.4], shopM: [0, 0, 6.6, -3.1], shop: [0, 0, 9.0, -3.1],
      f2c: [1, 1, 2.4, -3.2], f2w: [1, 1, 2.25, -0.2], f2b: [1, 1, 2.3, 1.4], f2f: [1, 1, 6.0, -3.4], f2t: [1, 1, 9.0, -2.7], ter: [1, 1, 10.4, -2.7],
      f3c: [2, 2, 1.6, -3.7], f3w: [2, 2, 1.85, -0.9], f3b: [2, 2, 4.6, -0.4], f3e: [2, 2, 5.0, -4.2], rf: [3, 3, 3.0, -4.0], bbq: [0, 0, 18.0, -13.6, ZLOW], bbq2: [0, 0, 18.0, -17.0, ZLOW], bbqe: [0, 0, 14.0, -13.0, ZLOW]
    };
    var E = [['deckL', 'deckU'], ['deckU', 'door'], ['deckU', 'deckP'], ['deckU', 'msg'], ['door', 'in1'], ['in1', 'f1c'], ['f1c', 'f1s'], ['f1c', 'f1rw'], ['f1rw', 'f1r'], ['in1', 'shopF'], ['shopF', 'shopM'], ['shopM', 'shop'], ['deckL', 'bbqe'], ['bbqe', 'bbq'], ['bbq', 'bbq2'],
      ['f2c', 'f2w'], ['f2w', 'f2b'], ['f2c', 'f2f'], ['f2c', 'f2t'], ['f2t', 'ter'], ['f3c', 'f3w'], ['f3w', 'f3b'], ['f3c', 'f3e'], ['f3e', 'f3b']];
    for (var k = 0; k < 3; k++) {
      N['sA0' + k] = [0, k, 0.72, -2.7]; N['sA1' + k] = [0, k, 0.72, 0.55, Z[k] + FH / 2]; N['sL' + k] = [0, k, 0, 1.3, Z[k] + FH / 2]; N['sB1' + k] = [0, k, -0.72, 0.55, Z[k] + FH / 2]; N['sB0' + k] = [0, k + 1, -0.72, -2.7];
      E.push(['sA0' + k, 'sA1' + k], ['sA1' + k, 'sL' + k], ['sL' + k, 'sB1' + k], ['sB1' + k, 'sB0' + k]);
      if (k < 2) E.push(['sB0' + k, 'sA0' + (k + 1)]);
    }
    E.push(['f1s', 'sA00'], ['sB00', 'f2c'], ['sA01', 'f2c'], ['sB01', 'f3c'], ['sA02', 'f3c'], ['sB02', 'rf']);
    NODES = {}; Object.keys(N).forEach(function (key) { var q = N[key], p = P(FR[q[0]], q[2], q[3], 0); NODES[key] = { x: p[0], y: p[1], z: q[4] !== undefined ? q[4] : Z[q[1]], lv: q[1], key: key }; });
    // 花火の浜へ ゆく道(会社のデッキ → 浜みちの東のはし → 会場の階段 → デッキ)。世界の座標の点(高さは 地面)
    var hm = window.OBRA_hamabe ? window.OBRA_hamabe() : null; if (hm && !(hm.info && hm.info().ok)) hm = null;      // 花火の浜の部品が なければ 道も 作らない
    var e0 = null, e1 = null; try { e0 = hm && hm.at ? hm.at(140) : null; e1 = hm && hm.at ? hm.at(126) : null; } catch (er) { e0 = e1 = null; }
    [['hmE', e0 ? e0.x : 71, e0 ? e0.y : -534.7], ['hm1', e1 ? e1.x : 61, e1 ? e1.y : -539], ['hmS', 62, -545.2]].forEach(function (q) { NODES[q[0]] = { x: q[1], y: q[2], z: hT(q[1], q[2]) + 0.02, lv: 0, key: q[0] }; });
    NODES.hmD = { x: 60.5, y: -549.6, z: hamabeZ(60.5, -549.6, 2.0), lv: 0, key: 'hmD' };
    E.push(['deckL', 'hmE'], ['hmE', 'hm1'], ['hm1', 'hmS'], ['hmS', 'hmD']);
    EDGES = {}; E.forEach(function (e) { (EDGES[e[0]] = EDGES[e[0]] || []).push(e[1]); (EDGES[e[1]] = EDGES[e[1]] || []).push(e[0]); });
  }
  // バーベキュー(BQ)は 低いデッキ(ZLOW)の上に置く(12-13 ノブさん「休憩の人が椅子の上に浮いている」を直した)
  function spotPos(id) { var s = SP[id]; if (/^HN/.test(id)) return { x: s[2], y: s[3], z: hamabeZ(s[2], s[3], s[7]), lv: 0, yaw: dirYaw({ ux: 1, uy: 0, bx: 0, by: 1 }, s[4], s[5]), pose: s[6], tilt: 0, id: id };       // 花火の浜の デッキ(世界の座標)
    s = SP[id]; var p = P(FR[s[0]], s[2], s[3], 0), base = /^BQ/.test(id) ? ZLOW : Z[s[1]]; return { x: p[0], y: p[1], z: base + (s[7] || 0), lv: s[1], yaw: dirYaw(FR[s[0]], s[4], s[5]), pose: s[6], tilt: s[8] || 0, id: id }; }
  function nearestNode(x, y, lv) { var best = null, bd = 1e9; Object.keys(NODES).forEach(function (k) { var n = NODES[k]; if (n.lv !== lv) return; var d = Math.hypot(n.x - x, n.y - y); if (d < bd) { bd = d; best = k; } }); return best; }
  function route(a, b) {        // ノードからノードへ(いちばん短い 段数)
    if (a === b) return [a]; var prev = {}, q = [a]; prev[a] = a;
    while (q.length) { var c = q.shift(); if (c === b) break; (EDGES[c] || []).forEach(function (n) { if (prev[n] === undefined) { prev[n] = c; q.push(n); } }); }
    if (prev[b] === undefined) return [a, b]; var out = [b]; while (out[0] !== a) out.unshift(prev[out[0]]); return out;
  }

  // ---------- 状態 → いる所 ----------
  var SEKI = { nobu: 'D_nobu', arjun: 'D_arjun', freya: 'D_freya', lucas: 'D_lucas', amara: 'D_amara', mateo: 'D_mateo', chloe: 'D_chloe', yui: 'Y', sofia: 'REC' };
  var KYUKEI_ = 0, KYUKEI = { nobu: 'R2', arjun: 'PB', freya: 'Tc2', lucas: 'G1', amara: 'R1', mateo: 'P1', chloe: 'R3', yui: 'G2', sofia: 'Tc1' };
  var KAIGI = { amara: 'M1', mateo: 'M2', chloe: 'M3' };
  var BREAKS = ['R1', 'R2', 'R3', 'Tc1', 'Tc2', 'G1', 'G2', 'P1', 'PB', 'BQ1', 'BQ2', 'BQ3', 'BQ4', 'L1', 'L2', 'TT1', 'TT2'], MEETS = ['M1', 'M2', 'M3', 'W1', 'W2', 'W3', 'W4'], DECOS = ['X1', 'X2', 'X3', 'X4', 'X5'], HANA = ['HN1', 'HN2', 'HN3', 'HN4', 'HN5', 'HN6', 'HN7', 'HN8', 'HN9'];
  var STAFF = [];
  function effState(rec) {
    if (!rec || !STATES[rec['状態']]) return '休憩';
    var s = rec['状態'], age = Date.now() - toMs(rec['時刻']);
    if (s === '席') return '席';                       // 席は 古くても 席(パソコンで作業を続ける)
    if (!toMs(rec['時刻']) || age > OLD) return '休憩';
    return s;
  }
  function assign() {      // 状態から いる所を決める(同じ所に 2人 入らないように)
    var used = {}, out = {};
    function take(list, pref) { if (pref && !used[pref]) { used[pref] = 1; return pref; } for (var i = 0; i < list.length; i++) if (!used[list[i]]) { used[list[i]] = 1; return list[i]; } return null; }
    // 決まった席を先に
    STAFF.forEach(function (p) { if (p.state === '席') out[p.id] = take([], SEKI[p.id] || null) || take(BREAKS); });
    STAFF.forEach(function (p) { if (p.state === '受付') out[p.id] = take(['REC', 'REC2', 'SHOP'], p.id === 'sofia' ? 'REC' : null); });
    STAFF.forEach(function (p) { if (p.state === '会議') out[p.id] = take(MEETS, KAIGI[p.id]); });
    var hr = Math.floor(Date.now() / 3600000) % 3, BQ = [{ lucas: 'BQ1', mateo: 'BQ2', sofia: 'BQ3', arjun: 'BQ4' }, { nobu: 'BQ1', freya: 'BQ2', amara: 'BQ3' }, { yui: 'BQ1', chloe: 'BQ3', lucas: 'TT1' }][hr];     // 休憩の人は 時間によって バーベキューにも
    var q15 = Math.floor(Date.now() / 900000);
    STAFF.forEach(function (p) { if (p.state === '休憩') out[p.id] = take(BREAKS, sched() ? BREAKS[(p.idx * 5 + q15 * 3 + (p.idx % 3) * q15) % BREAKS.length] : (BQ[p.id] || KYUKEI[p.id])); });
    STAFF.forEach(function (p) { if (p.state === '花火') out[p.id] = take(HANA, null) || take(BREAKS); });
    STAFF.forEach(function (p, i) { if (p.state === '飾りつけ') out[p.id] = 'DECO'; });
    return out;
  }
  function buildStaff() {
    var T = THREE;
    (CFG['社員'] || []).slice(0, 12).forEach(function (d, i) {
      if (!d || !d.id) return;
      var md = buildPerson(T, d), U2 = { arm: { value: new T.Vector4(0, 0, 0, 0) }, leg: { value: new T.Vector4(0, 0, md.SH, 0) }, tool: { value: new T.Vector4(0, 0, 0, 0) }, hand: { value: new T.Vector3(md.hand.x, md.hand.y, md.hand.z) } };
      var mat = personMat(U2), mesh = new T.Mesh(md.geo, mat); mesh.frustumCulled = false; mesh.name = '社員 ' + d.id;
      var root = new T.Group(), body = new T.Group(); body.add(mesh); root.add(body); near.add(root); root.visible = false;
      var bub = bubble(); bub.position.set(0, md.top + 0.52, 0); root.add(bub);
      S.tri += md.tris;
      STAFF.push({ id: d.id, d: d, root: root, body: body, mesh: mesh, mat: mat, U: U2, top: md.top, bub: bub, ph: i * 1.7 + 0.3, state: '休憩', say: '', spot: null, at: null, path: null, x: 0, y: 0, z: 0, lv: 0, yaw: 0, sit: 0, bow: 0, bowed: false, deco: i, decoT: 0, idx: i });
    });
  }
  // 頭の上の 小さな吹き出し(ひとこと)
  function bubble() {
    var c = canvas(384, 150), t = tex(c, true);
    var sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, opacity: 0 }));
    sp.scale.set(1.25, 1.25 * 150 / 384, 1); sp.renderOrder = 6; sp.visible = false; sp.userData = { c: c, t: t, text: null };
    return sp;
  }
  // 名前の字の色(ノブさん 2026-12-06「名前だと男女が分からないので、字の色で分けて」): 男性=青・女性=ピンク。暗い所は明るめ
  function isMan(d) { return d && (d['性別'] === '男'); }
  function gcol(d, dark) { return isMan(d) ? (dark ? '#6fb0ff' : '#1d6fc4') : (dark ? '#ff6fae' : '#d02f7c'); }
  function staffByName(nm) { for (var i = 0; i < STAFF.length; i++) { var d = STAFF[i].d; if (d['名前'] === nm || d['呼び名'] === nm) return d; } return null; }
  var EMO = { '席': '💻', '会議': '🗣', '飾りつけ': '🎨', '休憩': '☕', '受付': '🛎', '帰宅': '🏠', '花火': '🎆' };
  var DEF_SAY = { '席': '作業中', '会議': '会議中', '飾りつけ': '飾りつけ中', '休憩': '休憩中', '受付': 'いらっしゃいませ', '帰宅': '', '花火': '花火を 見に来ました' };
  function setBubble(p) {
    var text = EMO[p.state] + ' ' + (p.say || DEF_SAY[p.state]);
    if (p.bub.userData.text === text) return; p.bub.userData.text = text;
    var c = p.bub.userData.c, g = c.getContext('2d'); g.clearRect(0, 0, c.width, c.height);
    var nm = p.d['名前'], gc = gcol(p.d, false);
    g.font = '700 28px ' + FONT; var t = fitText(g, text, 340), w0 = g.measureText(t).width; g.font = '800 26px ' + FONT; var w = Math.min(372, Math.max(w0, g.measureText(nm).width) + 34), x = (384 - w) / 2;
    rrect(g, x, 4, w, 110, 22); g.fillStyle = 'rgba(255,250,240,0.96)'; g.fill(); g.lineWidth = 4; g.strokeStyle = gc; g.stroke();
    g.beginPath(); g.moveTo(192 - 12, 112); g.lineTo(192, 140); g.lineTo(192 + 12, 112); g.closePath(); g.fillStyle = 'rgba(255,250,240,0.96)'; g.fill();
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = gc; g.font = '800 26px ' + FONT; g.fillText(fitText(g, nm, 340), 192, 33);
    g.fillStyle = '#2b2116'; g.font = '700 28px ' + FONT; g.fillText(t, 192, 78);
    p.bub.userData.t.needsUpdate = true;
  }
  function placeAt(p, s) { p.x = s.x; p.y = s.y; p.z = s.z; p.lv = s.lv; p.yaw = s.yaw; p.at = s; p.path = null; p.sit = isSit(s.pose) ? 1 : 0; }
  function isSit(pose) { return pose === 'type' || pose === 'meet' || pose === 'recline' || pose === 'tea' || pose === 'game' || pose === 'piano' || pose === 'lounge'; }
  function goTo(p, s) {        // 歩いて行く(階段も)
    var a = nearestNode(p.x, p.y, p.lv), b = VIA[s.id] || nearestNode(s.x, s.y, s.lv), r = route(a, b), pts = [];
    r.forEach(function (k) { var n = NODES[k]; pts.push([n.x, n.y, n.z, n.lv]); });
    pts.push([s.x, s.y, s.z, s.lv]);
    p.path = pts; p.pi = 0; p.at = s; p.walkT = 0;
  }
  function applyIma() {
    var rec = (IMA && IMA['社員']) || {};
    if (sched()) schedStates();
    else STAFF.forEach(function (p) { var r = rec[p.id]; p.state = effState(r); p.say = r ? okText(r['ひとこと'], 40) : ''; p.time = r ? toMs(r['時刻']) : 0; });
    var A = assign(), first = !S.placed;
    if (sched()) STAFF.forEach(function (p) { if (p.state === '休憩' && !p.say && A[p.id] && SP[A[p.id]]) p.say = POSE_SAY[SP[A[p.id]][6]] || ''; });
    SCH.sig = schedSig();
    STAFF.forEach(function (p) {
      var sid = A[p.id], home = p.state === '帰宅';
      p.home = home; p.root.visible = !home && !!sid;
      if (home) p.home0 = true;          // 帰宅していた人が もどるときは 歩いてくるのでなく その場に あらわれる(原点から歩き出さない)
      if (!sid) return;
      if (sid === 'DECO') { var s0 = spotPos(DECOS[p.deco % DECOS.length]); if (first || p.spot !== 'DECO') { if (first) placeAt(p, s0); else goTo(p, s0); } p.spot = 'DECO'; p.decoT = 4 + p.idx; return; }
      var s = spotPos(sid);
      if (/^HN/.test(sid) && p.home0 && !first && NODES.hmE) { var e = NODES.hmE; placeAt(p, { x: e.x, y: e.y, z: e.z, lv: 0, yaw: 0, pose: 'stand', id: 'hmE' }); goTo(p, s); }     // 花火に 来る人は 浜みちの入口から 歩いてくる
      else if (first || p.home0) placeAt(p, s); else if (p.spot !== sid) goTo(p, s);
      p.spot = sid; p.home0 = home;
      setBubble(p);
    });
    STAFF.forEach(function (p) { setBubble(p); });
    S.placed = true; drawBoard(); drawMsgBoard();
  }

  // ---------- 時間割(2026-12-13 ノブさん「会社は 自動で動いているように見えれば いい」) ----------
  //   kaisha_ima.json の "時間割": true のとき(または ima が 読めないとき)、社員の状態は ページの中で 日本の時刻から決める。
  //   だれも ファイルを書きかえなくてよい(予定タスク・許可・使用量 ゼロ)。30分ごとに 働く/休む が入れかわり、休憩の人は 15分ごとに 場所を変える。
  //   ユイは kaisha_kazari.json の「日ごとの飾り」の日に、その日の飾りつけをする(飾りは その日の 10時から出る)。
  var SCH = { sig: '', t: 0, plan: -1 };
  var ROLE_SAY = {
    nobu: ['ようこそ ROUGEX TREE へ', '島の工事を 見ています', 'つぎの楽しいことを 考え中'],
    arjun: ['アプリの見回り中', 'スマホで開けるか 確かめ中', '見回りの記録を まとめ中'],
    freya: ['守りの見回り中', '鍵の置き忘れがないか 見ています', '安全のチェック中'],
    lucas: ['アプリを遊んで 点検中', 'ゲームの手ざわりを 確かめ中', '遊んだ感想を 書いています'],
    amara: ['世界の流行を 調べています', '面白いニュースを 集め中'],
    mateo: ['面白い案を 考え中', 'ワクワクする仕掛けを 考え中'],
    chloe: ['案を きびしく見直し中', '手間と重さを 計算中'],
    yui: ['飾りのデザインを 考え中', '色の組み合わせを 試しています'],
    sofia: ['ようこそ! 受付のソフィアです', 'いらっしゃいませ', 'お店の準備をしています']
  };
  var NIGHT_SAY = ['夜の見回り中', '静かな夜に 作業中'];
  var POSE_SAY = { pinball: 'ピンボールで 勝負中', piano: 'ピアノで ひと休み', game: 'ゲームで 勝負中', recline: 'ゆったり 休憩中', lounge: 'ひなたぼっこ中', tea: 'お茶で ひと休み', work: 'バーベキューを 焼いています', stand_cup: 'コーヒーを 片手に' };
  var ROLE_NISSHI = { arjun: [9.6, 'アプリの見回りを しました。きょうも ○ です'], freya: [13.4, '守りの見回りを しました。問題 なし'], lucas: [17.2, 'アプリを遊んで 点検しました'], nobu: [10.5, '島の工事の様子を 見て回りました'] };
  var KAIGI_NISSHI = [15.6, 'amara', '企画会議で 案を3つ 出しました'];
  function sched() { return !IMA || IMA['時間割'] === true; }
  function jt(ms) { return (ms === undefined ? Date.now() : ms) + 9 * HOUR; }           // 日本時間(UTC の値として 読む)
  function jday(t) { var d = new Date(t); return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  function jnum(t) { return Math.floor(t / (24 * HOUR)); }
  function rnd(n) { return mulberry(n * 7919 + 104729)(); }
  function nightCrew(dn) {             // その日の 夜番 2人(社長・受付は 入らない)
    var W = ['arjun', 'freya', 'lucas', 'amara', 'mateo', 'chloe', 'yui'], a = Math.floor(rnd(dn * 3) * W.length), b = (a + 1 + Math.floor(rnd(dn * 3 + 1) * (W.length - 1))) % W.length;
    return [W[a], W[b]];
  }
  function todayStep(t) { var dk = jday(t), L = planSteps(KAZ); for (var i = 0; i < L.length; i++) if (L[i]['日'] === dk && L[i]['飾りつけ'] !== false) return L[i]; return null; }   // "飾りつけ": false の日は ユイは飾らない(ポスターを替えるだけ)
  function oyasumi(t) {               // お休みの日(kaisha_kazari.json の "お休み")なら その決まりを返す。t は 日本時間の値
    var O = KAZ && KAZ['お休み'] && Array.isArray(KAZ['お休み']['日']) ? KAZ['お休み']['日'] : [], dk = jday(t);
    for (var i = 0; i < O.length; i++) { var o = O[i]; if (o && typeof o === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String(o['から'])) && /^\d{4}-\d{2}-\d{2}$/.test(String(o['まで'])) && dk >= o['から'] && dk <= o['まで']) return o; }
    return null;
  }
  function oyasumiOne(p, t, o) {      // お祭りモード: 10時〜22時は 会社に集まって お祝い。ソフィアは 11〜16時だけ 受付であいさつ
    var d = new Date(t), h = d.getUTCHours() + d.getUTCMinutes() / 60, slot = Math.floor(t / (30 * 60000)), r = rnd(slot * 37 + p.idx * 613), rd = rnd(jnum(t) * 29 + p.idx * 11);
    var L = Array.isArray(o['ひとこと']) && o['ひとこと'].length ? o['ひとこと'] : ['お祝い中'];
    if (p.id === 'sofia' && h >= 11 && h < 16) return ['受付', okText(o['受付'], 40) || 'いらっしゃいませ'];
    if (h < 10 + rd * 1.5 || h >= 21 + rd) return ['帰宅', ''];
    return ['休憩', r < 0.55 ? okText(L[Math.floor(rnd(slot * 13 + p.idx * 7) * L.length)], 40) : ''];
  }
  var HANA_SAY = ['ドーン! きれい', 'たまやー!', '今の 大きかった', 'いい席が とれました', '音が おなかに ひびく', '水にも うつってる'];
  function hanabiGather() { var h = window.OBRA_hamabe ? window.OBRA_hamabe() : null; try { return h && h.fw && h.fw.gather ? h.fw.gather() : null; } catch (e) { return null; } }     // 花火の 8分前〜おわって 4分後の ショー(なければ null)
  function hashS(t) { var h = 7; for (var i = 0; i < t.length; i++) h = (h * 31 + t.charCodeAt(i)) % 100003; return h; }
  function hanabiOne(p) {               // 花火の時間は 夜番の2人と 受付ソフィアのほか 6人まで 浜に集まる(同じショーなら 同じ顔ぶれ)
    var g = hanabiGather(); if (!g) return null;        // 2026-12-18 ノブさん「会社のメンバーはみんな参加」: 夜番・受付も 全員(9人)で 浜へ
    var seed = hashS(g.id);
    return ['花火', HANA_SAY[Math.floor(rnd(seed + p.idx * 5 + Math.floor(Date.now() / 600000)) * HANA_SAY.length)]];
  }
  function schedOne(p, t) {           // → [状態, ひとこと]
    var hn = hanabiOne(p); if (hn) return hn;
    var oy = oyasumi(t); if (oy) return oyasumiOne(p, t, oy);
    var id = p.id, d = new Date(t), h = d.getUTCHours() + d.getUTCMinutes() / 60, wd = d.getUTCDay(), dn = jnum(t), wdn = jnum(t - 7 * HOUR);
    var slot = Math.floor(t / (30 * 60000)), r = rnd(slot * 31 + p.idx * 977), rd = rnd(dn * 131 + p.idx * 17), say = ROLE_SAY[id] || ['作業中'];
    var pick = say[Math.floor(rnd(slot * 7 + p.idx) * say.length)];
    if (id === 'sofia') { if ((h >= 9 && h < 12) || (h >= 13 && h < 19)) return ['受付', pick]; if ((h >= 12 && h < 13) || (h >= 19 && h < 22)) return ['休憩', '']; return ['帰宅', '']; }
    if (id === 'yui') { var st = todayStep(t); if (st && ((h >= 10 && h < 12) || (h >= 14.5 && h < 16.5) || (h >= 19.5 && h < 20.5))) return ['飾りつけ', okText(st['する'], 40) || '飾りつけ中']; if (st && h >= 12 && h < 22) { if (r < 0.75) return ['席', okText(st['した'], 40) || pick]; return ['休憩', '']; } }
    var night = nightCrew(wdn).indexOf(id) >= 0;
    if (h < 7) return night ? (r < 0.75 ? ['席', NIGHT_SAY[slot % 2]] : ['休憩', '']) : ['帰宅', ''];
    if (h < 9) { if (h < 7 + rd * 2 && !night) return ['帰宅', '']; return r < 0.55 ? ['席', pick] : ['休憩', '']; }
    if (h < 12) return r < 0.82 ? ['席', pick] : ['休憩', ''];
    if (h < 13) return r < 0.2 ? ['席', pick] : ['休憩', ''];
    if (h < 18) { if (KAIGI[id] && (wd === 1 || wd === 3 || wd === 5) && h >= 14 && h < 15.5) return ['会議', '企画会議中']; return r < 0.8 ? ['席', pick] : ['休憩', '']; }
    if (!night && h >= 18 + rd * 5) return ['帰宅', ''];
    if (night && h >= 21) return r < 0.7 ? ['席', NIGHT_SAY[slot % 2]] : ['休憩', ''];
    return r < 0.55 ? ['席', pick] : ['休憩', ''];
  }
  function schedStates() {
    var t = jt(), t0 = Math.floor(Date.now() / 1800000) * 1800000;
    STAFF.forEach(function (p) { var o = schedOne(p, t); p.state = STATES[o[0]] ? o[0] : '休憩'; p.say = o[1] || ''; p.time = t0; });
  }
  function schedSig() { return Math.floor(Date.now() / 900000) + '|' + STAFF.map(function (p) { return p.state + p.say; }).join('|'); }
  function schedNisshi() {           // 時間割のときの 日誌(ユイの飾り・係の仕事。いまより前の分だけ)
    var now = Date.now(), out = [], tj = jt(), dn = jnum(tj);
    planSteps(KAZ).forEach(function (st) { var ms = stepStart(st) + 1.5 * HOUR; if (ms <= now && st['日誌']) out.push({ '時刻': ms, 'だれ': 'yui', '内容': st['日誌'] }); });
    for (var k = 0; k < 2; k++) {
      var day0 = (dn - k) * 24 * HOUR - 9 * HOUR, wd = new Date((dn - k) * 24 * HOUR).getUTCDay();
      if (oyasumi((dn - k) * 24 * HOUR)) continue;     // お休みの日は 仕事の日誌を書かない
      Object.keys(ROLE_NISSHI).forEach(function (id) { var q = ROLE_NISSHI[id], ms = day0 + q[0] * HOUR; if (ms <= now) out.push({ '時刻': ms, 'だれ': id, '内容': q[1] }); });
      if (wd === 1 || wd === 3 || wd === 5) { var mk = day0 + KAIGI_NISSHI[0] * HOUR; if (mk <= now) out.push({ '時刻': mk, 'だれ': KAIGI_NISSHI[1], '内容': KAIGI_NISSHI[2] }); }
    }
    return out;
  }
  // 日ごとの飾り(kaisha_kazari.json): {"日": "2026-12-14", "テーマ", "色", "飾り": [...], "する", "した", "日誌"}。その日の 10時(日本)から 足していく。
  function planSteps(j) { var L = j && Array.isArray(j['日ごとの飾り']) ? j['日ごとの飾り'] : []; return L.filter(function (x) { return x && typeof x === 'object' && /^\d{4}-\d{2}-\d{2}$/.test(String(x['日'])); }).sort(function (a, b) { return stepStart(a) - stepStart(b); }); }
  function stepStart(x) { var tm = /^\d{2}:\d{2}$/.test(String(x['時'])) ? x['時'] : '10:00'; return Date.parse(x['日'] + 'T' + tm + ':00+09:00'); }   // "時": "05:00" で 出る時刻を変えられる(なければ 10時)
  function planCount() { var now = Date.now(); return planSteps(KAZ).filter(function (x) { return stepStart(x) <= now; }).length; }
  function kazariNow(j) {
    if (!j || typeof j !== 'object') return j;
    var now = Date.now(), steps = planSteps(j).filter(function (x) { return stepStart(x) <= now; });
    if (!steps.length) return j;
    var out = { 'テーマ': j['テーマ'], '色': {}, '飾り': [] }, c = j['色'] || {}, k, bySl = {}, order = [];
    for (k in c) out['色'][k] = c[k];
    (Array.isArray(j['飾り']) ? j['飾り'] : []).forEach(function (it) { if (it && typeof it === 'object' && it['場所'] && !bySl[it['場所']]) { bySl[it['場所']] = it; order.push(it['場所']); } });
    steps.forEach(function (x) {
      if (x['外す'] === '全部') {      // "外す": "全部" = 季節の飾りを 全部外して「ふだんの飾り」に戻す(12-13 ノブさん「26日の0時に クリスマスを全部外して お正月へ」)
        var F = j['ふだんの飾り'] && typeof j['ふだんの飾り'] === 'object' ? j['ふだんの飾り'] : {}, fc = F['色'] || {};
        out['色'] = {}; for (k in fc) out['色'][k] = fc[k]; bySl = {}; order = [];
        (Array.isArray(F['飾り']) ? F['飾り'] : []).forEach(function (it) { if (it && typeof it === 'object' && it['場所'] && !bySl[it['場所']]) { bySl[it['場所']] = it; order.push(it['場所']); } });
      }
      if (x['テーマ']) out['テーマ'] = x['テーマ'];
      var sc = x['色'] || {}; for (k in sc) out['色'][k] = sc[k];
      (Array.isArray(x['飾り']) ? x['飾り'] : []).forEach(function (it) { if (!it || typeof it !== 'object' || !it['場所']) return; var sl = it['場所']; if (!(sl in bySl)) order.push(sl); bySl[sl] = it['種類'] === 'なし' ? null : it; });
    });
    out['飾り'] = order.map(function (sl) { return bySl[sl]; }).filter(Boolean);
    return out;
  }
  function schedTick(dt) {           // 20秒ごとに 時間割を見直す(変わった人だけ 歩いて行く)
    SCH.t += dt; if (SCH.t < 20) return; SCH.t = 0;
    var n = planCount(); if (n !== SCH.plan) { SCH.plan = n; buildDecor(); if (sched()) { drawBoard(); } }
    if (!sched()) return;
    schedStates(); if (schedSig() !== SCH.sig) applyIma();
  }

  // 網の上の食べ物(焼き目のお肉・ソーセージ・串焼き・とうもろこし)と トング・お皿
  function bbqFood(g, f, a0, z) {
    var meat = col('#4e1c0c'), mk = col('#1a0904');
    var UP = [0, 0, 1];
    [[0.62, -12.42, 0.25, 1.0], [1.02, -12.2, -0.2, 0.9], [1.42, -12.44, 0.6, 1.08]].forEach(function (q) {     // お肉(厚みのあるステーキ・ふちは焼き色・脂身・格子の焼き目)
      var a = a0 + q[0], b = q[1], w = 0.16 * q[3], d = 0.105 * q[3], ca = Math.cos(q[2]), sa = Math.sin(q[2]), n = 14;
      function M(x, y, zz) { return P(f, a + x * ca - y * sa, b + x * sa + y * ca, zz); }
      var top = [], mid = [], bot = [], ins = [];
      for (var i = 0; i < n; i++) { var t = i / n * Math.PI * 2, rr = 1 + 0.1 * Math.sin(t * 2 + q[0] * 7) + 0.06 * Math.sin(t * 5 + q[0] * 3), x = Math.cos(t) * w * rr * (t > 2.4 && t < 3.6 ? 0.92 : 1), y = Math.sin(t) * d * rr;
        ins.push(M(x * 0.55, y * 0.55, z + 0.05)); top.push(M(x * 0.9, y * 0.9, z + 0.047)); mid.push(M(x, y, z + 0.03)); bot.push(M(x * 1.02, y * 1.02, z + 0.004)); }
      var ctr = M(0, 0, z + 0.051), cC = col('#7a3018'), cE = col('#4c1a0a'), cS = col('#3a1206'), fat = col('#d6ae80');
      for (i = 0; i < n; i++) {
        var j = (i + 1) % n, isFat = i >= 4 && i <= 6, ce = isFat ? fat : cE;
        g.triN(ctr, ins[i], ins[j], UP, UP, UP, cC, jit(cC, 0.1), jit(cC, 0.1));
        g.triN(ins[i], top[i], top[j], UP, UP, UP, jit(cC, 0.1), ce, ce); g.triN(ins[i], top[j], ins[j], UP, UP, UP, jit(cC, 0.1), ce, jit(cC, 0.1));
        var o1 = nrm([mid[i][0] - ctr[0], mid[i][1] - ctr[1], 0.6]), o2 = nrm([mid[j][0] - ctr[0], mid[j][1] - ctr[1], 0.6]), s1 = nrm([o1[0], o1[1], 0]), s2 = nrm([o2[0], o2[1], 0]);
        g.triN(top[i], mid[i], mid[j], o1, s1, s2, ce, isFat ? mul(fat, 0.9) : cS, isFat ? mul(fat, 0.9) : cS); g.triN(top[i], mid[j], top[j], o1, s2, o2, ce, isFat ? mul(fat, 0.9) : cS, ce);
        g.triN(mid[i], bot[i], bot[j], s1, s1, s2, cS, mul(cS, 0.8), mul(cS, 0.8)); g.triN(mid[i], bot[j], mid[j], s1, s2, s2, cS, mul(cS, 0.8), cS);
      }
      for (var k = -1; k <= 1; k++) { beam(g, M(k * 0.055 - 0.05, -d * 0.7, z + 0.053), M(k * 0.055 + 0.05, d * 0.7, z + 0.053), 0.005, mk); beam(g, M(-w * 0.6, k * 0.035 - 0.02, z + 0.053), M(w * 0.6, k * 0.035 + 0.02, z + 0.053), 0.004, mul(mk, 1.4)); }
    });
    function tube(p0, p1, r, cTop, cBot) {     // なめらかな ソーセージ(両はしは丸く)
      var dx = p1[0] - p0[0], dy = p1[1] - p0[1], L = Math.hypot(dx, dy), ex = [dx / L, dy / L, 0], ey = [-dy / L, dx / L, 0], ez = [0, 0, 1], m = 8, seg = 8, R2 = [];
      for (var i = 0; i <= seg; i++) { var t = i / seg, e = Math.min(1, Math.min(t, 1 - t) * 6); R2.push(r * Math.sqrt(Math.max(0.05, e * (2 - e)))); }
      for (i = 0; i < seg; i++) for (var j = 0; j < m; j++) {
        var t0 = i / seg, t1 = (i + 1) / seg, a0 = j / m * Math.PI * 2, a1 = (j + 1) / m * Math.PI * 2, bend = function (t) { return Math.sin(t * Math.PI) * 0.012; };
        function V(t, aa, rr) { var cy = Math.cos(aa), cz = Math.sin(aa), b2 = bend(t); return [p0[0] + dx * t + ey[0] * (cy * rr + b2), p0[1] + dy * t + ey[1] * (cy * rr + b2), p0[2] + cz * rr]; }
        function N(aa) { return nrm([ey[0] * Math.cos(aa), ey[1] * Math.cos(aa), Math.sin(aa)]); }
        function C(aa) { return mix(cBot, cTop, (Math.sin(aa) + 1) / 2); }
        g.triN(V(t0, a0, R2[i]), V(t0, a1, R2[i]), V(t1, a1, R2[i + 1]), N(a0), N(a1), N(a1), C(a0), C(a1), C(a1));
        g.triN(V(t0, a0, R2[i]), V(t1, a1, R2[i + 1]), V(t1, a0, R2[i + 1]), N(a0), N(a1), N(a0), C(a0), C(a1), C(a0));
      }
    }
    for (var s2 = 0; s2 < 3; s2++) {     // ソーセージ(つやのある焼き色・切りこみ)
      var sa2 = a0 + 1.85 + s2 * 0.11;
      tube(P(f, sa2, -12.53, z + 0.03), P(f, sa2 + 0.025, -12.18, z + 0.03), 0.027, col('#6e2c10'), col('#2e0e04'));
      [-12.44, -12.36, -12.28].forEach(function (bb) { beam(g, P(f, sa2 - 0.012, bb - 0.018, z + 0.056), P(f, sa2 + 0.014, bb + 0.018, z + 0.056), 0.004, mk); });
    }
    for (var kb = 0; kb < 3; kb++) {     // 串焼き(お肉・玉ねぎ・ピーマン)
      var kbA = a0 + 2.3 + kb * 0.13; beam(g, P(f, kbA, -12.62, z + 0.035), P(f, kbA, -12.0, z + 0.035), 0.004, col('#d8c08e'));
      for (var c2 = 0; c2 < 5; c2++) { var bb = -12.5 + c2 * 0.09, cc = ['#4e1c0c', '#d9c79a', '#1f5a14', '#4e1c0c', '#a01e10'][c2]; if (c2 === 0 || c2 === 3) sball(g, P(f, kbA, bb, 0)[0], P(f, kbA, bb, 0)[1], z + 0.035, 0.036, 0.03, 8, function (jj, ii) { return mul(col('#6a2812'), 0.7 + ii * 0.07); }); else box(g, f, kbA - 0.03, kbA + 0.03, bb - 0.028, bb + 0.028, z + 0.01, z + 0.06, jit(col(cc), 0.1)); }
    }
    for (var cn = 0; cn < 2; cn++) {     // とうもろこし
      var ca2 = a0 + 2.82 + cn * 0.14, q0 = P(f, ca2, -12.5, z + 0.045), q1 = P(f, ca2, -12.18, z + 0.045);
      for (var sg = 0; sg < 6; sg++) { var t0 = sg / 6, t1 = (sg + 1) / 6; beam(g, [q0[0] + (q1[0] - q0[0]) * t0, q0[1] + (q1[1] - q0[1]) * t0, q0[2]], [q0[0] + (q1[0] - q0[0]) * t1, q0[1] + (q1[1] - q0[1]) * t1, q0[2]], 0.04 - Math.abs(t0 - 0.42) * 0.025, mul(col('#d99a14'), sg % 2 ? 0.8 : 1.0)); }
      leaf(g, q1, nrm([q1[0] - q0[0], q1[1] - q0[1], 0.15]), [0.03, 0.03, 0], 0.12, 0.03, col('#9ab95a'), 0.03);
    }
    // トング(台の右はし)と お皿
    var tg = P(f, a0 + 3.38, -12.55, z - 0.055); beam(g, tg, P(f, a0 + 3.3, -12.15, z - 0.05), 0.008, col('#c0c4cc')); beam(g, P(f, a0 + 3.42, -12.55, z - 0.055), P(f, a0 + 3.36, -12.15, z - 0.05), 0.008, col('#c0c4cc'));
    cyl(g, f, a0 - 0.0 + 0.12, -12.3, z - 0.06, z - 0.045, 0.13, 0.15, 12, col('#fbfaf6'), true);
    box(g, f, a0 + 0.05, a0 + 0.2, -12.36, -12.26, z - 0.045, z - 0.02, meat);
  }
  // ---------- バーベキューの場所(下のデッキの右・海の方) ----------
  var BBQ = { poly: [[15.2, -11.9], [24.6, -11.9], [27.6, -13.6], [27.6, -16.2], [25.2, -18.0], [18.0, -18.0], [15.0, -16.6]], st: [21.0, 23.5], fire: null, smoke: null, coal: null };
  function buildBBQ() {
    var f = FR[0], z = ZLOW, P2 = BBQ.poly, W = col('#c9a073');
    var cx = 0, cy = 0; P2.forEach(function (q) { cx += q[0]; cy += q[1]; }); cx /= P2.length; cy /= P2.length;
    for (var i = 0; i < P2.length; i++) flat(GX, f, [[cx, cy], P2[i], P2[(i + 1) % P2.length]], z + 0.004, W, 0.55);
    for (i = 1; i < P2.length; i++) skirt(GX, f, [P2[i - 1][0], P2[i - 1][1], P2[i][0], P2[i][1]], z, col('#5a4130'));
    // 手すり(浜への階段の所は あける)
    var rc = col('#3a2c22'), cap = col('#d9b07a');
    for (i = 1; i < P2.length; i++) {
      var A = P2[i], B = P2[i - 1];
      if (i === 5) { rail(GXS, P(f, A[0], A[1], 0), P(f, BBQ.st[0], -18.0, 0), z, 0.95, rc, cap); rail(GXS, P(f, BBQ.st[1], -18.0, 0), P(f, B[0], B[1], 0), z, 0.95, rc, cap); continue; }
      if (i === 1) continue;
      rail(GXS, P(f, A[0], A[1], 0), P(f, B[0], B[1], 0), z, 0.95, rc, cap);
    }
    stairsOut(f, BBQ.st[0], BBQ.st[1], -18.0, -20.6, z, 'b');
    // かまど型の グリル(石の台・炭・網・食べ物)。12-13 ななめの手すりに かからない長さに短くした
    var st = col('#b9a58a'), dk = col('#2b2a2e'), GA = 20.7, GB = 24.2, GM = (GA + GB) / 2;
    box(GXS, f, GA, GB, -12.75, -11.9, z, z + 0.86, st); box(GXS, f, GA - 0.1, GB + 0.1, -12.8, -11.85, z + 0.86, z + 0.94, col('#8f7f68'));
    box(GXS, f, GA + 0.25, GB - 0.25, -12.65, -12, z + 0.94, z + 0.98, col('#141416'));
    BBQ.coalG = new G('炭'); box(BBQ.coalG, f, GA + 0.3, GB - 0.3, -12.6, -12.05, z + 0.95, z + 0.965, col('#ff6a1a'));
    for (var k = 0; k <= 11; k++) beam(GXS, P(f, GA + 0.3 + k * (GB - GA - 0.6) / 11, -12.62, z + 0.99), P(f, GA + 0.3 + k * (GB - GA - 0.6) / 11, -12.03, z + 0.99), 0.008, col('#2e3034'));
    beam(GXS, P(f, GA + 0.3, -12.62, z + 0.99), P(f, GB - 0.3, -12.62, z + 0.99), 0.012, col('#5d6066')); beam(GXS, P(f, GA + 0.3, -12.03, z + 0.99), P(f, GB - 0.3, -12.03, z + 0.99), 0.012, col('#5d6066'));
    bbqFood(GXS, f, GA, z + 1.0);
    // 煙突のフード(銅色)と まっすぐな支え2本
    var hp = P(f, GM, -12.35, 0); cyl(GXS, f, GM, -12.35, z + 1.9, z + 2.25, 0.75, 0.2, 8, col('#b87333'), false); cyl(GXS, f, GM, -12.35, z + 2.25, z + 3.4, 0.14, 0.14, 8, col('#8a5a2b'), false);
    [GM - 0.62, GM + 0.62].forEach(function (a) { beam(GXS, P(f, a, -11.97, z + 0.94), P(f, a, -11.97, z + 1.93), 0.022, col('#2b2a2e')); });
    BBQ.hood = [GM, -12.35];
    obstR(0, f, GA - 0.2, GB + 0.2, -12.85, -11.8);
    // 大きなテーブル・ベンチ・クッション
    box(GX, f, 18.4, 24.2, -15.65, -14.35, z + 0.7, z + 0.8, col('#8a6544'), { wood: 0.5, bottom: true });
    [[18.7, -15.4], [23.9, -15.4], [18.7, -14.6], [23.9, -14.6]].forEach(function (q) { box(GX, f, q[0] - 0.08, q[0] + 0.08, q[1] - 0.08, q[1] + 0.08, z, z + 0.7, col('#6e4a30')); });
    obstR(0, f, 18.3, 24.3, -15.7, -14.3);
    [-16.25, -13.75].forEach(function (b, bi) { box(GX, f, 18.6, 24.0, b - 0.22, b + 0.22, z + 0.36, z + 0.44, col('#a87b52'), { wood: 0.5, bottom: true }); [18.8, 21.3, 23.8].forEach(function (a) { box(GX, f, a - 0.06, a + 0.06, b - 0.18, b + 0.18, z, z + 0.36, col('#6e4a30')); });
      ['#ff2e88', '#2f9e9a', '#f2c14e', '#ff8a1f', '#6d5bd0'].forEach(function (c, ci) { var a = 19.2 + ci * 1.1; box(GXS, f, a - 0.32, a + 0.32, b - 0.2, b + 0.2, z + 0.44, z + 0.54, col(c)); }); obstR(0, f, 18.5, 24.1, b - 0.25, b + 0.25); });
    // テーブルの上(お皿・ジュースのびん・サラダ)
    for (k = 0; k < 6; k++) { var a2 = 18.9 + k * 0.95; cyl(GXS, f, a2, -15.0 + (k % 2) * 0.25, z + 0.8, z + 0.82, 0.14, 0.14, 10, col('#fbfaf6'), true); cyl(GXS, f, a2 + 0.3, -14.75, z + 0.8, z + 0.98, 0.035, 0.03, 6, col(['#ffb84d', '#ff6f9a', '#7fe08a'][k % 3]), true); }
    cyl(GXS, f, 21.3, -15.0, z + 0.8, z + 0.92, 0.22, 0.16, 10, col('#e9e2d6'), true); for (k = 0; k < 6; k++) ballF(GXS, f, 21.3 + Math.cos(k) * 0.1, -15.0 + Math.sin(k) * 0.1, z + 0.94, 0.07, 0.05, col(k % 2 ? '#4caf50' : '#e53935'));
    // 飲み物: クーラーボックス・ジュースのカウンター
    box(GXS, f, 16.0, 16.9, -16.9, -16.3, z, z + 0.5, col('#2fb6b0')); box(GXS, f, 15.95, 16.95, -16.95, -16.25, z + 0.5, z + 0.58, col('#f4f1ea')); obstR(0, f, 15.9, 17.0, -17.0, -16.2);
    box(GX, f, 16.4, 17.4, -13.4, -12.3, z, z + 0.95, col('#c49a6c'), { wood: 0.5 }); obstR(0, f, 16.3, 17.5, -13.5, -12.2);
    [['#ffd23f', 16.65], ['#ff6f9a', 16.9], ['#7fe08a', 17.15]].forEach(function (q) { cyl(GLF, f, q[1], -12.85, z + 0.95, z + 1.3, 0.1, 0.1, 10, col(q[0]), true); });
    // つり下げの電球(4本の柱のあいだ)
    var posts = [[15.6, -12.3], [27.2, -13.6], [26.4, -17.6], [16.2, -17.6]], pz = z + 3.0;
    posts.forEach(function (q) { var p = P(f, q[0], q[1], 0); beam(GX, [p[0], p[1], z], [p[0], p[1], pz + 0.15], 0.06, col('#4a3428')); obst(0, f, q[0], q[1], 0.12); });
    [[0, 2], [1, 3], [0, 1], [2, 3], [3, 0]].forEach(function (e) {
      var A = P(f, posts[e[0]][0], posts[e[0]][1], pz), B = P(f, posts[e[1]][0], posts[e[1]][1], pz), n = 11;
      for (var i2 = 0; i2 <= n; i2++) { var t = i2 / n, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t, zz = pz - 0.7 * 4 * t * (1 - t); if (i2) { var t0 = (i2 - 1) / n; beam(GXS, [A[0] + (B[0] - A[0]) * t0, A[1] + (B[1] - A[1]) * t0, pz - 0.7 * 4 * t0 * (1 - t0)], [x, y, zz], 0.006, col('#2b2a2e')); } if (i2 > 0 && i2 < n) ball(GLF, x, y, zz - 0.1, 0.07, 0.09, col(['#ffe7c2', '#ffd27a', '#ffc4dc'][i2 % 3])); }
    });
    // たき火(石の輪)と 座るクッション・低いテーブル
    var fp = [25.4, -16.2]; cyl(GXS, f, fp[0], fp[1], z, z + 0.3, 0.62, 0.58, 12, col('#8f8476'), true); cyl(GXS, f, fp[0], fp[1], z + 0.3, z + 0.31, 0.44, 0.44, 12, col('#2b2622'), true); obst(0, f, fp[0], fp[1], 0.65);
    for (k = 0; k < 4; k++) { var a3 = k / 4 * Math.PI * 2; beam(GXS, P(f, fp[0] + Math.cos(a3) * 0.3, fp[1] + Math.sin(a3) * 0.3, z + 0.32), P(f, fp[0] - Math.cos(a3) * 0.1, fp[1] - Math.sin(a3) * 0.1, z + 0.55), 0.04, col('#6b4a2e')); }
    BBQ.fireG = new G('火'); var fc = P(f, fp[0], fp[1], 0);
    [[0, 0, 0.5, 0.2, '#ffb02e'], [0.1, 0.05, 0.36, 0.13, '#ff6a1a'], [-0.1, -0.04, 0.38, 0.12, '#ffd36a']].forEach(function (q) { cyl(BBQ.fireG, f, fp[0] + q[0], fp[1] + q[1], z + 0.3, z + 0.3 + q[2], q[3], 0.0, 7, col(q[4]), false); });
    [[24.2, -16.9, '#2f9e9a'], [26.5, -15.3, '#ff2e88'], [26.0, -17.3, '#f2c14e']].forEach(function (q) { ballF(GXS, f, q[0], q[1], z + 0.2, 0.42, 0.22, col(q[2])); obst(0, f, q[0], q[1], 0.42); });
    // 植物
    [['palm', 27.0, -12.6, 1.1], ['banana', 15.8, -17.8, 0.85], ['palm', 18.2, -17.6, 0.9], ['monstera', 27.2, -16.8, 0.9]].forEach(function (q) { plantAt(GX, f, q[0], q[1], q[2], z, q[3]); obst(0, f, q[1], q[2], 0.5); });
  }

  // ================= 飾り(kaisha_kazari.json) =================
  //   デザイン係(自動で動くユイ)が このファイルだけを書きかえる。知らない種類・おかしな値・多すぎる数は 無視する(こわれない)。
  var DSLOT = {
    // 壁(ポスター・ネオン・リース): [枠, 階, a, b, 床からの高さ, 外向き(da,db)]
    '入口の横': ['wall', 0, 0, 6.0, -7.84, 1.65, 0, -1], '1階の壁': ['wall', 0, 0, 3.2, 2.12, 1.9, 0, -1], '2階の壁1': ['wall', 1, 1, 5.1, 2.12, 2.05, 0, -1], '2階の壁2': ['wall', 1, 1, 9.28, -5.4, 1.8, -1, 0],
    '3階の壁1': ['wall', 2, 2, 4.6, 2.12, 2.3, 0, -1], '3階の壁2': ['wall', 2, 2, -1.28, -2.9, 1.8, 1, 0],
    // 床・台の上(植物・置き物・ツリー・花)
    'デッキの左': ['floor', 0, 0, 0.0, -11.2], 'デッキの右': ['floor', 0, 0, 12.8, -11.3], 'デッキの前': ['floor', 0, 0, 3.2, -15.9, 'low'], 'パーゴラの下': ['floor', 0, 0, 16.2, -2.2],
    '入口の左': ['floor', 0, 0, 2.6, -8.45], '入口の右': ['floor', 0, 0, 6.0, -8.45], '門松の左': ['floor', 0, 0, 2.95, -8.55], '門松の右': ['floor', 0, 0, 5.65, -8.55], '入口の外の左': ['floor', 0, 0, 2.0, -8.5], '入口の外の右': ['floor', 0, 0, 6.6, -8.3], '3階の飾り台': ['floor', 2, 2, 5.6, -6.75, 'back'], 'バーベキュー': ['floor', 0, 0, 27.0, -14.6, 'low'], '受付の上': ['floor', 0, 0, 3.15, -3.6, 'desk', 1.07],
    '2階のテラス1': ['floor', 0, 1, 10.4, -7.25], '2階のテラス2': ['floor', 0, 1, 13.0, 1.7], '3階のすみ': ['floor', 2, 2, -0.95, -6.95], '屋上1': ['floor', 3, 3, 0.4, -6.8], '屋上2': ['floor', 3, 3, 7.8, -1.6],
    // 2026-12-13 ノブさん「お正月の飾りは いろんな所に 散りばめて」で足した場所
    'デッキのまん中': ['floor', 0, 0, 9.8, -11.3], '2階のテラス3': ['floor', 0, 1, 12.9, -6.9], '3階の窓ぎわ': ['floor', 2, 2, 7.9, -6.3], '屋上3': ['floor', 3, 3, 7.8, -6.8],
    // 線(旗・照明・風船): [枠, 階, a0, b0, a1, b1, 高さ]
    'パーゴラ': ['line', 0, 0, 14.0, -11.2, 18.0, -2.2, 3.35], 'デッキの上': ['line', 0, 0, 7.4, -11.5, 13.0, -11.5, 2.7],   // 2026-12-06 ノブさん「入口の看板が見えづらい。そこには飾りを置かないで」→ 入口の前を通らない右側だけ。「入口の上」の場所はなくした
    '2階のテラスの上': ['line', 0, 1, 13.45, -7.7, 13.45, 2.2, 1.15], '1階の天井': ['line', 0, 0, 6.6, -6.8, 12.6, 0.8, 3.0], '3階の天井': ['line', 2, 2, 0.6, -6.6, 7.8, 0.8, 3.0],
    'バーベキューの上': ['line', 0, 0, 16.0, -15.0, 26.8, -15.0, 2.75, 'low'], '看板': ['sign']
  };
  var DTYPES = { 'ポスター': 'wall', 'ネオン': 'wall', 'リース': 'wall', 'しめ飾り': 'wall', '植物': 'floor', '置き物': 'floor', 'ツリー': 'floor', '花': 'floor', '旗': 'line', '照明': 'line', '風船': 'line', '幕': 'line', '凧': 'line' };
  var DECOR = { group: null, atlas: null, ok: 0, skip: 0, theme: '', list: [] };
  var DOB = [[], [], [], []];      // 飾りの ぶつかる所(植物・ツリーなど)
  function colList(v, d) { var o = []; (Array.isArray(v) ? v : []).slice(0, 6).forEach(function (c) { if (okHex(c)) o.push(c); }); return o.length ? o : d; }
  function kazariClean(j) {        // 読んだ飾りを 安全な形に(知らない物は すてる)
    var out = { theme: '', tiles: ['#7fd6e0', '#f4efe6', '#ff9ec7'], wall3: '#f6efe6', rug: '#e9d8c4', items: [] }, used = {};
    if (!j || typeof j !== 'object') return out;
    out.theme = okText(j['テーマ'], 20);
    var c = j['色'] || {};
    out.tiles = colList(c['屋上のタイル'], out.tiles).slice(0, 4); out.wall3 = okHex(c['3階の壁'], out.wall3); out.rug = okHex(c['ラグ'], out.rug);
    (Array.isArray(j['飾り']) ? j['飾り'] : []).slice(0, 60).forEach(function (it) {
      if (!it || typeof it !== 'object' || out.items.length >= 40) { DECOR.skip++; return; }
      var ty = it['種類'], sl = it['場所'], S0 = DSLOT[sl];
      if (!DTYPES[ty] || !S0 || used[sl]) { DECOR.skip++; return; }
      var cat = S0[0] === 'sign' ? (ty === '旗' || ty === '照明' || ty === 'リース' || ty === '花' || ty === 'しめ飾り' ? 'sign' : null) : (DTYPES[ty] === S0[0] ? S0[0] : null);
      if (!cat) { DECOR.skip++; return; }
      used[sl] = 1;
      out.items.push({ ty: ty, sl: sl, c: okHex(it['色'], '#ff2e88'), c2: okHex(it['色2'], '#1b1d24'), cs: colList(it['色'], ['#ff2e88', '#ffffff', '#f8e39a', '#7ff0d0']),
        e: okText(it['絵'], 8), t: okText(it['字'], 12), k: okText(it['形'], 8), s: okText(it['大きさ'], 2) });
    });
    return out;
  }
  function buildDecor() {
    if (!built) return;
    if (DECOR.group) { DECOR.group.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); H.scene.remove(DECOR.group); }
    DOB = [[], [], [], []]; DECOR.skip = 0;
    SCH.plan = planCount(); var K2 = kazariClean(kazariNow(KAZ)); DECOR.theme = K2.theme; DECOR.list = K2.items.map(function (i) { return i.ty + '@' + i.sl; });
    var grp = new THREE.Group(); grp.name = '会社の飾り'; DECOR.group = grp; H.scene.add(grp);
    var gS = new G('飾り'), gL = new G('飾りの光'), gA = new G('飾りの絵'), gN = new G('飾りのネオン');
    // 絵(ポスター 8・ネオン 4)
    var cv = canvas(1024, 1024), g = cv.getContext('2d'), pi = 0, ni = 0;
    // 屋上のタイル・3階の壁・ラグ
    tiles(gS, K2.tiles);
    box(gS, FR[2], 3.75, 5.45, 2.1, 2.13, Z[2] + 0.05, Z[2] + FH - 0.35, col(K2.wall3));
    flat(gS, FR[2], [[0.9, -4.1], [5.8, -4.1], [5.8, -1.3], [0.9, -1.3]], Z[2] + 0.016, col(K2.rug));
    K2.items.forEach(function (it) {
      try {
        var S0 = DSLOT[it.sl];
        if (S0[0] === 'sign') return decoSign(gS, gL, it);
        var f = FR[S0[1]], lv = S0[2], z = Z[lv] + (S0[5] === 'low' && S0[0] !== 'line' ? ZLOW - Z[0] : 0);
        if (S0[0] === 'wall') {
          var a = S0[3], b = S0[4], zz = Z[lv] + S0[5], na = S0[6], nb = S0[7], ta = -nb, tb = na;     // t = 横
          if (it.ty === 'ポスター' && pi < 8) { var cell = [(pi % 4) * 256, Math.floor(pi / 4) * 384, 256, 384]; drawPoster(g, cell, it); var w = 0.42, h = 0.6, uv = [cell[0] / 1024, 1 - (cell[1] + cell[3]) / 1024, (cell[0] + cell[2]) / 1024, 1 - cell[1] / 1024];
            var fa0 = a - ta * (w + 0.05) + na * 0.02, fb0 = b - tb * (w + 0.05) + nb * 0.02, fa1 = a + ta * (w + 0.05) + na * 0.02, fb1 = b + tb * (w + 0.05) + nb * 0.02;
            panel(gS, f, fa0, fb0, fa1, fb1, zz - h - 0.05, zz + h + 0.05, [0, 0, 0, 0], col(it.c2));
            var A = [a - ta * w + na * 0.045, b - tb * w + nb * 0.045], B = [a + ta * w + na * 0.045, b + tb * w + nb * 0.045];
            panel(gA, f, A[0], A[1], B[0], B[1], zz - h, zz + h, uv); pi++; }
          else if (it.ty === 'ネオン' && ni < 4) { var c2 = [(ni % 2) * 512, 768 + Math.floor(ni / 2) * 128, 512, 128]; drawNeon(g, c2, it); var w2 = 0.75, h2 = 0.19, uv2 = [c2[0] / 1024, 1 - (c2[1] + c2[3]) / 1024, (c2[0] + c2[2]) / 1024, 1 - c2[1] / 1024];
            var A2 = [a - ta * w2 + na * 0.05, b - tb * w2 + nb * 0.05], B2 = [a + ta * w2 + na * 0.05, b + tb * w2 + nb * 0.05];
            panel(gN, f, A2[0], A2[1], B2[0], B2[1], zz - h2, zz + h2, uv2); ni++; }
          else if (it.ty === 'リース') { var cp = P(f, a + na * 0.08, b + nb * 0.08, 0); wreath(gS, gL, cp, zz, ta, tb, f, it); }
          else if (it.ty === 'しめ飾り') { var cq = P(f, a + na * 0.08, b + nb * 0.08, 0); shime(gS, gL, cq, zz, ta, tb, f, it, 1); }
        } else if (S0[0] === 'floor') {
          var zf = S0[5] === 'desk' ? Z[lv] + S0[6] : z, small = S0[5] === 'desk';
          floorItem(gS, gL, f, S0[3], S0[4], zf, it, small ? 0.45 : 1, S0[5] === 'back');
          if (!small) DOB[lv].push({ x: P(f, S0[3], S0[4], 0)[0], y: P(f, S0[3], S0[4], 0)[1], r: 0.5 });
        } else if (S0[0] === 'line') {
          var zl = Z[lv] + S0[7] + (S0[8] === 'low' ? ZLOW - Z[0] : 0), A3 = P(f, S0[3], S0[4], zl), B3 = P(f, S0[5], S0[6], zl);
          lineItem(gS, gL, A3, B3, it);
        }
      } catch (e) { console.error('飾り', it.sl, e); }
    });
    var at = tex(cv, true); DECOR.atlas = at;
    gS.mesh(MAT.solidIn, grp); gL.mesh(MAT.glow, grp);
    if (gA.p.length) gA.mesh(new THREE.MeshLambertMaterial({ map: at, emissive: 0xffffff, emissiveMap: at, emissiveIntensity: 0.12 + 0.3 * U.night.value, side: THREE.DoubleSide }), grp);
    if (gN.p.length) gN.mesh(new THREE.MeshBasicMaterial({ map: at, transparent: true, alphaTest: 0.05, side: THREE.DoubleSide }), grp);
    DECOR.ok = K2.items.length;
  }
  function tiles(g, cs) {     // 屋上のタイル(海辺の色)
    var f = FR[3], F = FL[3], z = Z[3] + 0.02, s = 0.6, i = 0;
    for (var a = F.a0; a < F.a1 - 0.01; a += s) for (var b = F.b0 - 0.1; b < F.b1 - 0.01; b += s) {
      var a1 = Math.min(F.a1, a + s), b1 = Math.min(F.b1, b + s);
      if (a1 > CORE.a0 && a < CORE.a1 + 0.05 && b1 > CORE.b0 - 0.05 && b < CORE.b1) continue;
      var k = (Math.floor((a - F.a0) / s) + Math.floor((b - F.b0) / s)) % cs.length, c = jit(col(cs[(k + cs.length) % cs.length]), 0.06);
      flat(g, f, [[a + 0.02, b + 0.02], [a1 - 0.02, b + 0.02], [a1 - 0.02, b1 - 0.02], [a + 0.02, b1 - 0.02]], z, c); i++;
    }
  }
  function drawPoster(g, r, it) {
    var x = r[0], y = r[1], w = r[2], h = r[3], c = it.c, c2 = it.c2;
    g.fillStyle = c2; g.fillRect(x, y, w, h);
    var e = it.e || 'ロゴ';
    if (e === 'ロゴ') drawMark(g, x + 38, y + 50, 180, [c]);
    else if (e === '星') { g.fillStyle = c; for (var i = 0; i < 9; i++) star(g, x + 30 + (i * 73) % 200, y + 30 + (i * 97) % 240, 10 + (i % 3) * 10); }
    else if (e === 'しま') { g.fillStyle = c; for (var k = 0; k < 8; k++) g.fillRect(x, y + k * 40, w, 18); }
    else if (e === 'まる') { ['#ff2e88', '#ffd23f', '#2f9e9a'].forEach(function (cc, q) { g.fillStyle = q === 0 ? c : cc; g.beginPath(); g.arc(x + 70 + q * 60, y + 110 + q * 50, 60 - q * 12, 0, 6.3); g.fill(); }); }
    else if (e === '波') { g.strokeStyle = c; g.lineWidth = 10; for (var k2 = 0; k2 < 5; k2++) { g.beginPath(); for (var t = 0; t <= w; t += 8) g.lineTo(x + t, y + 60 + k2 * 50 + Math.sin(t / 30 + k2) * 14); g.stroke(); } }
    else if (e === '山') { g.fillStyle = c; g.beginPath(); g.moveTo(x, y + 280); g.lineTo(x + 90, y + 120); g.lineTo(x + 150, y + 200); g.lineTo(x + 200, y + 140); g.lineTo(x + w, y + 280); g.closePath(); g.fill(); g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x + 190, y + 70, 30, 0, 6.3); g.fill(); }
    else if (e === '木') { g.fillStyle = c; g.beginPath(); g.arc(x + 128, y + 130, 80, 0, 6.3); g.fill(); g.fillRect(x + 118, y + 190, 20, 90); }
    else if (e === 'ヤシ') { g.strokeStyle = c; g.lineWidth = 12; g.beginPath(); g.moveTo(x + 120, y + 290); g.quadraticCurveTo(x + 150, y + 180, x + 130, y + 100); g.stroke(); g.lineWidth = 8; for (var k3 = 0; k3 < 6; k3++) { var a = k3 / 6 * Math.PI * 2; g.beginPath(); g.moveTo(x + 130, y + 100); g.quadraticCurveTo(x + 130 + Math.cos(a) * 60, y + 90 + Math.sin(a) * 20 - 30, x + 130 + Math.cos(a) * 95, y + 100 + 30); g.stroke(); } }
    else if (e === '日の出') { g.fillStyle = c; g.beginPath(); g.arc(x + w / 2, y + 200, 70, Math.PI, 0); g.fill(); g.strokeStyle = c; g.lineWidth = 8; for (var k4 = 0; k4 < 9; k4++) { var a4 = Math.PI + k4 / 8 * Math.PI; g.beginPath(); g.moveTo(x + w / 2 + Math.cos(a4) * 85, y + 200 + Math.sin(a4) * 85); g.lineTo(x + w / 2 + Math.cos(a4) * 120, y + 200 + Math.sin(a4) * 120); g.stroke(); } g.fillStyle = '#2f6fa8'; g.fillRect(x, y + 200, w, 70); g.fillStyle = '#ffffff'; for (var k5 = 0; k5 < 4; k5++) g.fillRect(x + 20 + k5 * 60, y + 225 + (k5 % 2) * 15, 34, 5); }
    else if (e === '梅') { g.strokeStyle = '#5a3a22'; g.lineWidth = 9; g.beginPath(); g.moveTo(x + 20, y + 280); g.quadraticCurveTo(x + 110, y + 190, x + 150, y + 60); g.stroke(); g.lineWidth = 6; g.beginPath(); g.moveTo(x + 105, y + 190); g.quadraticCurveTo(x + 170, y + 170, x + 220, y + 120); g.stroke(); [[150, 60], [130, 120], [190, 140], [220, 115], [80, 220], [118, 165], [60, 250]].forEach(function (q) { g.fillStyle = c; for (var k6 = 0; k6 < 5; k6++) { var a6 = k6 / 5 * Math.PI * 2; g.beginPath(); g.arc(x + q[0] + Math.cos(a6) * 11, y + q[1] + Math.sin(a6) * 11, 9, 0, 6.3); g.fill(); } g.fillStyle = '#ffd23f'; g.beginPath(); g.arc(x + q[0], y + q[1], 5, 0, 6.3); g.fill(); }); }
    if (it.t) { g.fillStyle = e === 'しま' ? c2 : c; g.font = '800 34px ' + FONT; g.textAlign = 'center'; g.textBaseline = 'middle'; if (e === 'しま') { g.fillStyle = 'rgba(0,0,0,0.0)'; } g.fillStyle = c; g.fillRect(x + 14, y + h - 74, w - 28, 56); g.fillStyle = c2; g.fillText(fitText(g, it.t, w - 40), x + w / 2, y + h - 45); }
  }
  function star(g, x, y, r) { g.beginPath(); for (var i = 0; i < 10; i++) { var a = i / 10 * Math.PI * 2 - Math.PI / 2, rr = i % 2 ? r * 0.45 : r; g.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); } g.closePath(); g.fill(); }
  function drawNeon(g, r, it) {
    g.clearRect(r[0], r[1], r[2], r[3]);
    g.font = '700 70px ' + FONTL; g.textAlign = 'center'; g.textBaseline = 'middle';
    var t = fitText(g, it.t || 'HELLO', r[2] - 30);
    g.shadowColor = it.c; g.shadowBlur = 22; g.fillStyle = it.c; g.fillText(t, r[0] + r[2] / 2, r[1] + r[3] / 2 + 4);
    g.shadowBlur = 6; g.fillStyle = '#ffffff'; g.globalAlpha = 0.85; g.fillText(t, r[0] + r[2] / 2, r[1] + r[3] / 2 + 4); g.globalAlpha = 1; g.shadowBlur = 0;
  }
  function wreath(gS, gL, c, z, ta, tb, f, it) {
    var ux = f.ux * ta + f.bx * tb, uy = f.uy * ta + f.by * tb;
    for (var i = 0; i < 16; i++) { var a = i / 16 * Math.PI * 2, x = c[0] + ux * Math.cos(a) * 0.32, y = c[1] + uy * Math.cos(a) * 0.32, zz = z + Math.sin(a) * 0.32; ball(gS, x, y, zz, 0.1, 0.1, jit(col('#2f6b3a'), 0.25)); if (i % 3 === 0) ball(gL, x, y, zz, 0.035, 0.035, col(it.c)); }
    ball(gS, c[0], c[1], z - 0.3, 0.09, 0.07, col(it.c)); ball(gS, c[0] + ux * 0.1, c[1] + uy * 0.1, z - 0.36, 0.06, 0.09, col(it.c)); ball(gS, c[0] - ux * 0.1, c[1] - uy * 0.1, z - 0.36, 0.06, 0.09, col(it.c));
  }
  function shime(gS, gL, c, z, ta, tb, f, it, sc) {     // しめ飾り(わらの縄・白い紙垂・まん中に だいだい)
    var ux = (f.ux * ta + f.bx * tb) * sc, uy = (f.uy * ta + f.by * tb) * sc, straw = col('#d9b25e'), wh = col('#ffffff');
    function q(t, dz) { return [c[0] + ux * t, c[1] + uy * t, z + dz * sc]; }
    for (var i = 0; i < 8; i++) { var t0 = -0.42 + i * 0.105, t1 = t0 + 0.105; beam(gS, q(t0, 0.02 * Math.sin(i * 1.7)), q(t1, 0.02 * Math.sin(i * 1.7 + 1.7)), 0.045 * sc, jit(straw, 0.12)); }
    [-0.26, 0.26].forEach(function (t) { var dz = 0; for (var k = 0; k < 4; k++) { var x0 = k % 2 ? 0.05 : -0.05, x1 = -x0; gS.tri(q(t + x0, dz - 0.03), q(t + x1, dz - 0.03), q(t + x0, dz - 0.14), wh); gS.tri(q(t + x1, dz - 0.03), q(t + x1, dz - 0.14), q(t + x0, dz - 0.14), wh); dz -= 0.11; } });
    for (var j = -3; j <= 3; j++) beam(gS, q(j * 0.05, -0.03), q(j * 0.06, -0.32 - Math.abs(j) * 0.02), 0.012 * sc, jit(straw, 0.1));
    ball(gS, c[0], c[1], z + 0.09 * sc, 0.085 * sc, 0.08 * sc, col(it.c === '#ff2e88' ? '#f08a24' : it.c)); ball(gS, c[0] + ux * 0.06, c[1] + uy * 0.06, z + 0.17 * sc, 0.05 * sc, 0.025 * sc, col('#3f8a3a'));
  }
  // ---- お正月の主役(門松・鏡餅)用の なめらかな形 ----
  //   面の数は少しだけ(門松1つ 約1500・鏡餅1つ 約800 の三角)。ほかの飾りと同じ1つの形にまとめるので、描く回数は増えない
  var RN = mulberry(20270101);
  function nrm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  // 回転体: prof = [[半径, 高さ], …](下から上へ)。cf(j, i) で色を変えられる
  function lathe(g, cx, cy, z0, prof, n, cf, sx) {
    sx = sx || 1; var m = prof.length, NR = [];
    for (var i = 0; i < m; i++) { var A = prof[Math.max(0, i - 1)], B = prof[Math.min(m - 1, i + 1)], dr = B[0] - A[0], dz = B[1] - A[1], L = Math.hypot(dr, dz) || 1; NR.push([dz / L, -dr / L]); }
    for (var j = 0; j < n; j++) {
      var t0 = j / n * Math.PI * 2, t1 = (j + 1) / n * Math.PI * 2, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      for (i = 0; i < m - 1; i++) {
        var p0 = prof[i], p1 = prof[i + 1], n0 = NR[i], n1 = NR[i + 1];
        var a = [cx + c0 * p0[0] * sx, cy + s0 * p0[0] * sx, z0 + p0[1]], b = [cx + c1 * p0[0] * sx, cy + s1 * p0[0] * sx, z0 + p0[1]], c = [cx + c1 * p1[0] * sx, cy + s1 * p1[0] * sx, z0 + p1[1]], d = [cx + c0 * p1[0] * sx, cy + s0 * p1[0] * sx, z0 + p1[1]];
        var na = nrm([c0 * n0[0], s0 * n0[0], n0[1]]), nb = nrm([c1 * n0[0], s1 * n0[0], n0[1]]), nc = nrm([c1 * n1[0], s1 * n1[0], n1[1]]), nd = nrm([c0 * n1[0], s0 * n1[0], n1[1]]);
        var ka = typeof cf === 'function' ? cf(j, i) : cf, kd = typeof cf === 'function' ? cf(j, i + 1) : cf;
        if (p0[0] > 1e-4) g.triN(a, b, c, na, nb, nc, ka, ka, kd);
        if (p1[0] > 1e-4) g.triN(a, c, d, na, nc, nd, ka, kd, kd);
      }
    }
  }
  function sball(g, x, y, z, rx, rz, n, cf) { var pr = []; for (var i = 0; i <= 6; i++) { var t = -Math.PI / 2 + i / 6 * Math.PI; pr.push([Math.cos(t) * rx, Math.sin(t) * rz]); } lathe(g, x, y, z, pr, n, cf); }
  // 竹(ななめに切った口が前 = -b を向く)
  function bamboo(g, f, a, b, z0, z1, r, cut, gc) {
    var c = P(f, a, b, 0), n = 10, k = cut / (2 * r), dark = mul(gc, 0.72), wall = col('#d8cd96'), hole = col('#3e3420');
    function topZ(x, y) { return z1 + k * (x * f.bx + y * f.by); }
    var pn = nrm([-k * f.bx, -k * f.by, 1]);
    for (var j = 0; j < n; j++) {
      var t0 = j / n * Math.PI * 2, t1 = (j + 1) / n * Math.PI * 2, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1);
      var A = [c[0] + c0 * r, c[1] + s0 * r, z0], B = [c[0] + c1 * r, c[1] + s1 * r, z0], Cc = [B[0], B[1], topZ(c1 * r, s1 * r)], D = [A[0], A[1], topZ(c0 * r, s0 * r)];
      var hl = 0.9 + 0.12 * Math.max(0, c0 * 0.6 + s0 * 0.4);
      g.triN(A, B, Cc, [c0, s0, 0], [c1, s1, 0], [c1, s1, 0], dark, dark, mul(gc, hl)); g.triN(A, Cc, D, [c0, s0, 0], [c1, s1, 0], [c0, s0, 0], dark, mul(gc, hl), mul(gc, hl));
      // 切り口: ふち(白っぽい竹の肉)と まん中の暗い穴
      var ri = r * 0.74, O1 = [c[0] + c0 * ri, c[1] + s0 * ri], O2 = [c[0] + c1 * ri, c[1] + s1 * ri];
      var i1 = [O1[0], O1[1], topZ(c0 * ri, s0 * ri) - 0.002], i2 = [O2[0], O2[1], topZ(c1 * ri, s1 * ri) - 0.002];
      g.triN(D, Cc, i2, pn, pn, pn, wall); g.triN(D, i2, i1, pn, pn, pn, wall);
      g.triN([c[0], c[1], z1 - 0.004], i1, i2, pn, pn, pn, hole);
    }
    for (var zn = z0 + 0.22; zn < z1 - 0.12; zn += 0.27) cyl(g, f, a, b, zn, zn + 0.018, r + 0.006, r + 0.006, n, mul(gc, 0.82), false);   // 節
  }
  function ropeRing(g, cx, cy, z, r, n, cl) {
    for (var i = 0; i < n; i++) { var t0 = i / n * Math.PI * 2, t1 = (i + 1) / n * Math.PI * 2; beam(g, [cx + Math.cos(t0) * r, cy + Math.sin(t0) * r, z + (i % 2 ? 0.006 : -0.006)], [cx + Math.cos(t1) * r, cy + Math.sin(t1) * r, z + (i % 2 ? -0.006 : 0.006)], 0.016, mul(cl, i % 2 ? 0.8 : 1.05)); }
  }
  // 松の葉の ふさ(細い三角を放射状に)
  function needles(g, base, dir, cnt, len, cl) {
    for (var i = 0; i < cnt; i++) {
      var d = nrm([dir[0] + (RN() - 0.5) * 1.1, dir[1] + (RN() - 0.5) * 1.1, dir[2] + (RN() - 0.5) * 0.9]), sd = nrm([-d[1], d[0], 0.3]), w = 0.007, L = len * (0.7 + RN() * 0.5);
      g.tri([base[0] + sd[0] * w, base[1] + sd[1] * w, base[2] + sd[2] * w], [base[0] - sd[0] * w, base[1] - sd[1] * w, base[2] - sd[2] * w], [base[0] + d[0] * L, base[1] + d[1] * L, base[2] + d[2] * L], jit(cl, 0.3));
    }
  }
  function leaf(g, base, dir, sd, len, wid, cl, droop) {
    droop = droop || 0; var m = [base[0] + dir[0] * len * 0.45 + sd[0] * wid, base[1] + dir[1] * len * 0.45 + sd[1] * wid, base[2] + dir[2] * len * 0.45 + sd[2] * wid + droop * 0.3],
      m2 = [base[0] + dir[0] * len * 0.45 - sd[0] * wid, base[1] + dir[1] * len * 0.45 - sd[1] * wid, base[2] + dir[2] * len * 0.45 - sd[2] * wid + droop * 0.3], tp = [base[0] + dir[0] * len, base[1] + dir[1] * len, base[2] + dir[2] * len - droop];
    g.tri(base, m, tp, cl); g.tri(base, tp, m2, mul(cl, 0.85));
  }
  function blossom(g, x, y, z, r, cl) {
    for (var i = 0; i < 5; i++) { var t0 = i / 5 * Math.PI * 2, t1 = t0 + 0.9; g.tri([x, y, z], [x + Math.cos(t0) * r, y + Math.sin(t0) * r, z + 0.006], [x + Math.cos(t1) * r, y + Math.sin(t1) * r, z + 0.006], mul(cl, i % 2 ? 0.92 : 1.04)); }
    ball(g, x, y, z + 0.006, r * 0.22, r * 0.18, col('#f2c83a'));
  }
  function kadomatsu(gS, f, a, b, z, s) {
    var c = P(f, a, b, 0), U = [f.ux, f.uy], Bv = [f.bx, f.by], straw = col('#a37a36'), rope = col('#4a2f14');
    function W(da, db, dz) { return [c[0] + U[0] * da * s + Bv[0] * db * s, c[1] + U[1] * da * s + Bv[1] * db * s, z + dz * s]; }
    // わらを巻いた台(少しふくらんだ たる)
    var H0 = 0.56;
    lathe(gS, c[0], c[1], z, [[0, 0], [0.29 * s, 0], [0.32 * s, 0.1 * s], [0.335 * s, 0.28 * s], [0.325 * s, 0.46 * s], [0.31 * s, H0 * s], [0.27 * s, H0 * s], [0, (H0 - 0.04) * s]], 28, function (j, i) { return mul(straw, (j % 2 ? 0.86 : 1.0) * (0.92 + ((j * 7) % 5) * 0.03) * (i >= 6 ? 0.7 : 1)); });
    [0.1, 0.28, 0.46].forEach(function (hh) { ropeRing(gS, c[0], c[1], z + hh * s, 0.34 * s, 18, rope); });
    // 前の結び目と 垂れた縄
    var kn = W(0, -0.345, 0.28); ball(gS, kn[0], kn[1], kn[2], 0.035 * s, 0.03 * s, rope);
    [-0.03, 0.03].forEach(function (dd) { beam(gS, kn, W(dd, -0.355, 0.12), 0.01 * s, mul(rope, 0.9)); });
    // 竹3本(高・中・低)
    var gc = col('#174a0c');
    [[0, 0.06, 1.78, 0.078], [-0.11, -0.06, 1.46, 0.072], [0.11, -0.06, 1.2, 0.072]].forEach(function (q) { bamboo(gS, f, a + q[0] * s, b + q[1] * s, z + 0.3 * s, z + q[2] * s, q[3] * s, 0.2 * s, jit(gc, 0.06)); });
    // 松(竹のまわりに葉のふさ)
    var pine = col('#0e3009');
    for (var i = 0; i < 22; i++) {     // 下の段は外へ垂れ、上の段は上へ
      var up = i >= 12, ang = (up ? (i - 12) / 10 : i / 12) * Math.PI * 2 + (up ? 0.6 : 0.2), rr = up ? 0.16 + (i % 2) * 0.05 : 0.28 + (i % 3) * 0.03, zz = up ? 0.78 + ((i * 3) % 4) * 0.08 : 0.58 + (i % 2) * 0.05, cx2 = Math.cos(ang), sy2 = Math.sin(ang);
      var base = [c[0] + cx2 * rr * s, c[1] + sy2 * rr * s, z + zz * s];
      beam(gS, [c[0] + cx2 * 0.08 * s, c[1] + sy2 * 0.08 * s, z + (H0 - 0.02) * s], base, 0.013 * s, col('#4a2f1c'));
      needles(gS, base, up ? [cx2 * 0.6, sy2 * 0.6, 0.8] : [cx2, sy2, 0.05], 26, 0.15 * s, pine);
    }
    // 梅の枝(左前)と 南天の赤い実(右前)
    var u0 = W(-0.16, -0.18, 0.62), u1 = W(-0.26, -0.24, 1.0), u2 = W(-0.2, -0.26, 1.18);
    beam(gS, u0, u1, 0.01 * s, col('#4a2f1e')); beam(gS, u1, u2, 0.008 * s, col('#4a2f1e'));
    [[u1, 0], [u2, 0], [W(-0.23, -0.25, 0.86), 1], [W(-0.25, -0.22, 1.08), 0], [W(-0.18, -0.27, 1.12), 1]].forEach(function (q) { blossom(gS, q[0][0], q[0][1], q[0][2], 0.032 * s, col(q[1] ? '#ffffff' : '#c0103f')); });
    var nb = W(0.17, -0.22, 0.66);
    for (var k2 = 0; k2 < 9; k2++) { var bp = W(0.17 + (k2 % 3 - 1) * 0.03, -0.24 - (k2 % 2) * 0.02, 0.7 + Math.floor(k2 / 3) * 0.035); ball(gS, bp[0], bp[1], bp[2], 0.02 * s, 0.02 * s, col('#80000e')); }
    for (var k3 = 0; k3 < 5; k3++) { var ad = k3 / 5 * Math.PI * 2; leaf(gS, nb, nrm([Math.cos(ad), Math.sin(ad), 0.4]), [-Math.sin(ad) * 0.3, Math.cos(ad) * 0.3, 0], 0.12 * s, 0.025 * s, col('#2f6a26'), 0.02 * s); }
  }
  function kazaridai(gS, f, a, b, z) {     // 鏡餅をのせる 飾り台(木の台に 赤い毛氈)
    var wd = col('#6b4428'), fel = col('#b3121f');
    [[-0.24, -0.19], [0.24, -0.19], [-0.24, 0.19], [0.24, 0.19]].forEach(function (q) { box(gS, f, a + q[0] - 0.025, a + q[0] + 0.025, b + q[1] - 0.025, b + q[1] + 0.025, z, z + 0.7, wd); });
    box(gS, f, a - 0.22, a + 0.22, b - 0.17, b + 0.17, z + 0.18, z + 0.2, mul(wd, 0.9));
    box(gS, f, a - 0.28, a + 0.28, b - 0.23, b + 0.23, z + 0.7, z + 0.73, wd);
    box(gS, f, a - 0.3, a + 0.3, b - 0.25, b + 0.25, z + 0.73, z + 0.74, fel);
    [[-1, 0], [1, 0], [0, -1], [0, 1]].forEach(function (d) { var hw = d[0] ? 0.005 : 0.3, hd = d[1] ? 0.005 : 0.25; box(gS, f, a + d[0] * 0.3 - hw, a + d[0] * 0.3 + hw, b + d[1] * 0.25 - hd, b + d[1] * 0.25 + hd, z + 0.6, z + 0.74, mul(fel, 0.85)); });
  }
  function kagamimochi(gS, f, a, b, z, s, back) {
    var sg0 = back ? -1 : 1, c = P(f, a, b, 0), U = [f.ux * sg0, f.uy * sg0], Bv = [f.bx * sg0, f.by * sg0], wood = col('#dcb97c'), woodD = col('#c09a5c');
    function W(da, db, dz) { return [c[0] + U[0] * da * s + Bv[0] * db * s, c[1] + U[1] * da * s + Bv[1] * db * s, z + dz * s]; }
    // 三方: 下の台(前に くり抜きの穴)・上のお盆(角を落とした ふち)
    box(gS, f, a - 0.17 * s, a + 0.17 * s, b - 0.17 * s, b + 0.17 * s, z, z + 0.015 * s, woodD);
    box(gS, f, a - 0.15 * s, a + 0.15 * s, b - 0.15 * s, b + 0.15 * s, z + 0.015 * s, z + 0.17 * s, wood);
    [[0, -1], [1, 0], [-1, 0]].forEach(function (d) {     // くり抜き(前と左右)
      var cxh = c[0] + (U[0] * d[0] + Bv[0] * d[1]) * 0.152 * s, cyh = c[1] + (U[1] * d[0] + Bv[1] * d[1]) * 0.152 * s, tu = [U[0] * d[1] - Bv[0] * d[0], U[1] * d[1] - Bv[1] * d[0]];
      var ctr = [cxh, cyh, z + 0.085 * s];
      for (var i = 0; i < 10; i++) { var t0 = i / 10 * Math.PI * 2, t1 = (i + 1) / 10 * Math.PI * 2; gS.tri(ctr, [cxh + tu[0] * Math.cos(t0) * 0.07 * s, cyh + tu[1] * Math.cos(t0) * 0.07 * s, z + (0.085 + Math.sin(t0) * 0.05) * s], [cxh + tu[0] * Math.cos(t1) * 0.07 * s, cyh + tu[1] * Math.cos(t1) * 0.07 * s, z + (0.085 + Math.sin(t1) * 0.05) * s], col('#5a4128')); }
    });
    var T0 = z + 0.17 * s, oct = [];
    for (var o = 0; o < 8; o++) { var cc = [[0.23, 0.17], [0.17, 0.23], [-0.17, 0.23], [-0.23, 0.17], [-0.23, -0.17], [-0.17, -0.23], [0.17, -0.23], [0.23, -0.17]][o]; oct.push(cc); }
    function OP(q, zz) { return [c[0] + U[0] * q[0] * s + Bv[0] * q[1] * s, c[1] + U[1] * q[0] * s + Bv[1] * q[1] * s, zz]; }
    for (o = 0; o < 8; o++) {
      var q0 = oct[o], q1 = oct[(o + 1) % 8];
      gS.tri(OP([0, 0], T0 + 0.015 * s), OP(q0, T0 + 0.015 * s), OP(q1, T0 + 0.015 * s), mul(wood, 1.04));     // お盆の底
      gS.quad(OP(q0, T0), OP(q1, T0), OP(q1, T0 + 0.055 * s), OP(q0, T0 + 0.055 * s), mul(wood, o % 2 ? 0.9 : 1));   // ふち
      gS.quad(OP(q0, T0 + 0.055 * s), OP(q1, T0 + 0.055 * s), OP([q1[0] * 0.93, q1[1] * 0.93], T0 + 0.055 * s), OP([q0[0] * 0.93, q0[1] * 0.93], T0 + 0.055 * s), mul(wood, 1.08));
    }
    // 四方紅(赤いふちの紙を ひし形に)
    var Pz = T0 + 0.02 * s, sq = [[0.155, 0.155], [-0.155, 0.155], [-0.155, -0.155], [0.155, -0.155]], sq2 = [[0.13, 0.13], [-0.13, 0.13], [-0.13, -0.13], [0.13, -0.13]];
    gS.quad(OP(sq2[0], Pz + 0.002), OP(sq2[1], Pz + 0.002), OP(sq2[2], Pz + 0.002), OP(sq2[3], Pz + 0.002), col('#f6f2e6'));
    for (var e = 0; e < 4; e++) gS.quad(OP(sq[e], Pz), OP(sq[(e + 1) % 4], Pz), OP(sq2[(e + 1) % 4], Pz), OP(sq2[e], Pz), col('#c8102e'));
    // 裏白(しだの葉を 左右に)
    [[1, 0.35], [-1, -0.35]].forEach(function (q) {
      var st = W(0, 0, 0.215), dir = nrm([U[0] * q[0] + Bv[0] * q[1], U[1] * q[0] + Bv[1] * q[1], 0.12]), sd = [-dir[1], dir[0], 0];
      for (var i = 1; i <= 7; i++) { var t = i / 8, bp = [st[0] + dir[0] * 0.3 * s * t, st[1] + dir[1] * 0.3 * s * t, st[2] + dir[2] * 0.3 * s * t - 0.02 * s * t * t], ln = (1 - t * 0.8) * 0.07 * s;
        [1, -1].forEach(function (sg) { leaf(gS, bp, nrm([sd[0] * sg + dir[0] * 0.5, sd[1] * sg + dir[1] * 0.5, 0.05]), [dir[0] * 0.4, dir[1] * 0.4, 0], ln, 0.012 * s, col(i % 2 ? '#1f5418' : '#1a4a14'), 0.008 * s); }); }
      beam(gS, st, [st[0] + dir[0] * 0.3 * s, st[1] + dir[1] * 0.3 * s, st[2] + dir[2] * 0.3 * s - 0.02 * s], 0.005 * s, col('#4f6b2a'));
    });
    // お餅2段(なめらか・下がふくらんだ形)
    var mo = col('#f1ebdb'), M0 = T0 + 0.022 * s;
    function mochiProf(R0, H) { return [[0, 0], [R0 * 0.82, 0], [R0 * 0.97, H * 0.12], [R0, H * 0.38], [R0 * 0.9, H * 0.7], [R0 * 0.62, H * 0.93], [R0 * 0.3, H], [0, H * 1.01]]; }
    lathe(gS, c[0], c[1], M0, mochiProf(0.185 * s, 0.12 * s), 18, function (j, i) { return mul(mo, i < 2 ? 0.86 : 1); });
    lathe(gS, c[0], c[1], M0 + 0.105 * s, mochiProf(0.15 * s, 0.1 * s), 16, function (j, i) { return mul(mo, i < 2 ? 0.88 : 1.02); });
    // 紙垂(前に垂らす白い紙)
    var g0 = W(0, -0.13, 0.2); for (var k = 0; k < 3; k++) { var zt = g0[2] - k * 0.035 * s, x0 = k % 2 ? 0.025 : -0.025; gS.quad(W(x0, -0.24 - k * 0.004, 0.21 - k * 0.035), W(x0 + 0.05, -0.24 - k * 0.004, 0.21 - k * 0.035), W(x0 + 0.05, -0.245 - k * 0.004, 0.18 - k * 0.035), W(x0, -0.245 - k * 0.004, 0.18 - k * 0.035), col('#fbf8f0')); }
    // だいだい(葉つき)
    var dz = M0 + 0.2 * s + 0.055 * s;
    sball(gS, c[0], c[1], dz, 0.07 * s, 0.062 * s, 14, function (j, i) { return mul(col('#e8761c'), 0.9 + 0.12 * (i / 6)); });
    ball(gS, c[0], c[1], dz + 0.062 * s, 0.018 * s, 0.008 * s, col('#4a5a22'));
    [[1, 0.3], [-0.6, 0.8]].forEach(function (q) { var dir = nrm([U[0] * q[0] + Bv[0] * q[1], U[1] * q[0] + Bv[1] * q[1], 0.35]); leaf(gS, [c[0], c[1], dz + 0.06 * s], dir, [-dir[1] * 0.5, dir[0] * 0.5, 0], 0.1 * s, 0.028 * s, col('#1d5418'), 0.02 * s); });
  }
  function floorItem(gS, gL, f, a, b, z, it, s, back) {
    var k = it.k, p = P(f, a, b, 0);
    if (it.ty === '植物') { var kind = { 'ヤシ': 'palm', 'バナナ': 'banana', 'モンステラ': 'monstera', 'サボテン': 'cactus' }[k] || 'small'; if (k === '松') { pot(gS, f, a, b, z, 0.24 * s, 0.24 * s, col(it.c)); var tp = P(f, a, b, 0); beam(gS, [tp[0], tp[1], z + 0.2 * s], [tp[0] + f.ux * 0.12 * s, tp[1] + f.uy * 0.12 * s, z + 0.75 * s], 0.06 * s, col('#6b4a2e')); [[0, 0.62, 0.32], [0.16, 0.82, 0.24], [-0.1, 0.95, 0.2]].forEach(function (q) { ballF(gS, f, a + q[0] * s, b, z + q[1] * s, q[2] * s, 0.09 * s, jit(col('#2f6b3a'), 0.1)); }); }
      else if (kind === 'cactus') { pot(gS, f, a, b, z, 0.24 * s, 0.3 * s, col(it.c)); cyl(gS, f, a, b, z + 0.3 * s, z + 1.1 * s, 0.11 * s, 0.09 * s, 8, col('#4f8a3a'), true); ballF(gS, f, a, b, z + 1.1 * s, 0.09 * s, 0.07 * s, col('#4f8a3a')); beam(gS, P(f, a, b, z + 0.65 * s), P(f, a + 0.22 * s, b, z + 0.8 * s), 0.05 * s, col('#4f8a3a')); }
      else { plantAt(gS, f, kind, a, b, z, s); if (kind === 'small') pot(gS, f, a, b, z, 0.2 * s, 0.26 * s, col(it.c)); } }
    else if (it.ty === 'ツリー') {
      var big = it.s === '大' ? 1.5 : (it.s === '小' ? 0.8 : 1.1), h = 1.8 * s * big;
      cyl(gS, f, a, b, z, z + 0.25 * s, 0.22 * s, 0.25 * s, 8, col('#a33a2c'), true);
      [[0.25, 0.75, 0.75], [0.6, 0.58, 0.55], [0.95, 0.42, 0.4]].forEach(function (q) { cyl(gS, f, a, b, z + q[0] * h, z + (q[0] + 0.45) * h, q[1] * h * 0.75, 0.02, 9, jit(col('#2f6b3a'), 0.1), true); });
      for (var i = 0; i < 14; i++) { var t = i / 14, ang = i * 2.4, rr = (0.55 - t * 0.4) * h * 0.7, zz = z + (0.3 + t * 0.95) * h; ball(gL, p[0] + Math.cos(ang) * rr, p[1] + Math.sin(ang) * rr, zz, 0.045 * h, 0.045 * h, col(it.cs[i % it.cs.length])); }
      ball(gL, p[0], p[1], z + 1.45 * h, 0.09 * h, 0.09 * h, col('#ffe27a'));
    } else if (it.ty === '花') { pot(gS, f, a, b, z, 0.26 * s, 0.3 * s, col('#f4efe6')); for (var j = 0; j < 9; j++) ball(gS, p[0] + Math.cos(j * 2.1) * 0.14 * s, p[1] + Math.sin(j * 2.1) * 0.14 * s, z + (0.38 + (j % 3) * 0.06) * s, 0.08 * s, 0.07 * s, col(j % 3 ? it.cs[j % it.cs.length] : '#4c8f45')); }
    else if (it.ty === '置き物') {
      if (k === 'トロフィー') { cyl(gS, f, a, b, z, z + 0.1 * s, 0.14 * s, 0.14 * s, 8, col('#2b2a2e'), true); cyl(gS, f, a, b, z + 0.1 * s, z + 0.3 * s, 0.03 * s, 0.03 * s, 6, col('#e3c27a'), false); cyl(gS, f, a, b, z + 0.3 * s, z + 0.55 * s, 0.06 * s, 0.17 * s, 10, col('#e3c27a'), true); }
      else if (k === 'ぬいぐるみ') { ball(gS, p[0], p[1], z + 0.25 * s, 0.22 * s, 0.24 * s, col(it.c)); ball(gS, p[0], p[1], z + 0.6 * s, 0.17 * s, 0.16 * s, col(it.c)); [1, -1].forEach(function (sd) { ball(gS, p[0] + f.ux * sd * 0.13 * s, p[1] + f.uy * sd * 0.13 * s, z + 0.75 * s, 0.06 * s, 0.06 * s, col(it.c)); }); }
      else if (k === '積み木') { for (var q2 = 0; q2 < 4; q2++) box(gS, f, a - 0.15 * s, a + 0.15 * s, b - 0.15 * s, b + 0.15 * s, z + q2 * 0.2 * s, z + (q2 + 1) * 0.2 * s, col(it.cs[q2 % it.cs.length])); }
      else if (k === 'ランタン') { cyl(gL, f, a, b, z + 0.05 * s, z + 0.4 * s, 0.13 * s, 0.13 * s, 8, col(it.c), true); cyl(gS, f, a, b, z + 0.4 * s, z + 0.48 * s, 0.15 * s, 0.03 * s, 8, col('#2b2a2e'), true); }
      else if (k === '門松') kadomatsu(gS, f, a, b, z, s);     // 竹3本(ななめの切り口)・わらの台・松・梅・南天
      else if (k === '鏡餅') {   // 三方・四方紅・裏白・お餅2段・だいだい。食べ物は床に置かない: 床の場所なら 赤い毛氈の飾り台の上に(12-13 ノブさん)
        if (s >= 0.99) { kazaridai(gS, f, a, b, z); kagamimochi(gS, f, a, b, z + 0.74, 0.72, back); } else kagamimochi(gS, f, a, b, z, s, back);
      }
      else if (k === '羽子板') {   // 台に立てた羽子板と 羽根
        box(gS, f, a - 0.18 * s, a + 0.18 * s, b - 0.1 * s, b + 0.1 * s, z, z + 0.06 * s, col('#2b2a2e'));
        box(gS, f, a - 0.16 * s, a + 0.16 * s, b - 0.025 * s, b + 0.025 * s, z + 0.32 * s, z + 1.0 * s, col(it.c)); box(gS, f, a - 0.04 * s, a + 0.04 * s, b - 0.02 * s, b + 0.02 * s, z + 0.06 * s, z + 0.32 * s, col('#e7c88e'));
        box(gS, f, a - 0.12 * s, a + 0.12 * s, b - 0.03 * s, b + 0.03 * s, z + 0.55 * s, z + 0.85 * s, col('#ffe9c7'));
        ball(gS, p[0] + f.ux * 0.26 * s, p[1] + f.uy * 0.26 * s, z + 0.1 * s, 0.04 * s, 0.04 * s, col('#17171c')); [[-0.04, '#e8283c'], [0, '#ffd23f'], [0.04, '#2fae5a']].forEach(function (q) { beam(gS, [p[0] + f.ux * 0.26 * s, p[1] + f.uy * 0.26 * s, z + 0.12 * s], [p[0] + f.ux * (0.26 + q[0]) * s, p[1] + f.uy * (0.26 + q[0]) * s, z + 0.26 * s], 0.025 * s, col(q[1])); });
      }
      else if (k === 'だるま') {
        ball(gS, p[0], p[1], z + 0.32 * s, 0.3 * s, 0.32 * s, col(it.c === '#ff2e88' ? '#d8232f' : it.c));
        var fx = p[0] - f.bx * 0.2 * s, fy = p[1] - f.by * 0.2 * s; ball(gS, fx, fy, z + 0.4 * s, 0.16 * s, 0.14 * s, col('#fbf3e4'));
        [1, -1].forEach(function (sd) { ball(gS, fx - f.bx * 0.1 * s + f.ux * sd * 0.06 * s, fy - f.by * 0.1 * s + f.uy * sd * 0.06 * s, z + 0.44 * s, 0.03 * s, 0.03 * s, col('#17171c')); });
        ball(gS, p[0] - f.bx * 0.27 * s, p[1] - f.by * 0.27 * s, z + 0.18 * s, 0.1 * s, 0.06 * s, col('#e3b34a'));
      }
      else if (k === '招き猫') {
        ball(gS, p[0], p[1], z + 0.22 * s, 0.2 * s, 0.22 * s, col('#fbf8ee')); ball(gS, p[0], p[1], z + 0.56 * s, 0.17 * s, 0.15 * s, col('#fbf8ee'));
        [1, -1].forEach(function (sd) { var ex = p[0] + f.ux * sd * 0.1 * s, ey = p[1] + f.uy * sd * 0.1 * s; gS.tri([ex - f.ux * 0.05 * s, ey - f.uy * 0.05 * s, z + 0.66 * s], [ex + f.ux * 0.05 * s, ey + f.uy * 0.05 * s, z + 0.66 * s], [ex, ey, z + 0.8 * s], col('#fbf8ee')); });
        cyl(gS, f, a, b, z + 0.4 * s, z + 0.44 * s, 0.15 * s, 0.15 * s, 10, col('#e8283c'), false); ball(gS, p[0] - f.bx * 0.15 * s, p[1] - f.by * 0.15 * s, z + 0.38 * s, 0.04 * s, 0.04 * s, col('#e3b34a'));
        ball(gS, p[0] + f.ux * 0.2 * s - f.bx * 0.05 * s, p[1] + f.uy * 0.2 * s - f.by * 0.05 * s, z + 0.66 * s, 0.06 * s, 0.07 * s, col('#fbf8ee')); ball(gS, p[0] - f.ux * 0.16 * s + f.bx * 0.08 * s, p[1] - f.uy * 0.16 * s + f.by * 0.08 * s, z + 0.3 * s, 0.07 * s, 0.07 * s, col('#2b2a2e'));
      }
      else if (k === 'ひつじ') {   // 2027年の えと(ひつじ)
        for (var w2 = 0; w2 < 7; w2++) { var aw = w2 * 0.9; ball(gS, p[0] + f.ux * Math.cos(aw) * 0.18 * s + f.bx * Math.sin(aw) * 0.1 * s, p[1] + f.uy * Math.cos(aw) * 0.18 * s + f.by * Math.sin(aw) * 0.1 * s, z + (0.42 + (w2 % 3) * 0.05) * s, 0.16 * s, 0.13 * s, jit(col('#f6f1e4'), 0.05)); }
        [[0.14, 0.07], [0.14, -0.07], [-0.14, 0.07], [-0.14, -0.07]].forEach(function (q) { cyl(gS, f, a + q[0] * s, b + q[1] * s, z, z + 0.3 * s, 0.03 * s, 0.03 * s, 6, col('#3a3030'), true); });
        var hx = p[0] + f.ux * 0.32 * s, hy = p[1] + f.uy * 0.32 * s; ball(gS, hx, hy, z + 0.55 * s, 0.09 * s, 0.11 * s, col('#3a3030')); [1, -1].forEach(function (sd) { ball(gS, hx + f.bx * sd * 0.09 * s, hy + f.by * sd * 0.09 * s, z + 0.6 * s, 0.05 * s, 0.05 * s, col('#cbb48a')); });
      }
      else if (k === 'サーフボード') { var bp = P(f, a, b, 0); ball(gS, bp[0], bp[1], z + 0.9 * s, 0.25 * s, 0.9 * s, col(it.c)); }
      else { cyl(gS, f, a, b, z, z + 0.08 * s, 0.12 * s, 0.12 * s, 8, col('#2b2a2e'), true); ballF(gS, f, a, b, z + 0.35 * s, 0.24 * s, 0.24 * s, col('#2f7fd0')); ballF(gS, f, a + 0.05 * s, b, z + 0.42 * s, 0.14 * s, 0.1 * s, col('#4caf50')); }    // 地球儀
    }
  }
  function lineItem(gS, gL, A, B, it) {
    var n = Math.max(6, Math.round(Math.hypot(B[0] - A[0], B[1] - A[1]) / 0.45)), dip = 0.35;
    function at(t) { return [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t - dip * 4 * t * (1 - t)]; }
    for (var i = 1; i <= n; i++) beam(gS, at((i - 1) / n), at(i / n), 0.006, col('#3a3a3a'));
    var dx = B[0] - A[0], dy = B[1] - A[1], L = Math.hypot(dx, dy) || 1;
    for (i = 1; i < n; i++) {
      var p = at(i / n), c = col(it.cs[i % it.cs.length]);
      if (it.ty === '幕') { var q1 = at((i + 1) / n), dz1 = 0.55, cc = col(it.cs[i % 2 ? 0 : Math.min(1, it.cs.length - 1)]); gS.tri(p, q1, [q1[0], q1[1], q1[2] - dz1], cc); gS.tri(p, [q1[0], q1[1], q1[2] - dz1], [p[0], p[1], p[2] - dz1], cc); continue; }
      if (it.ty === '凧') { if (i % 3) continue; var ux2 = dx / L * 0.17, uy2 = dy / L * 0.17, top = [p[0], p[1], p[2] - 0.12], lf = [p[0] - ux2, p[1] - uy2, p[2] - 0.38], rt = [p[0] + ux2, p[1] + uy2, p[2] - 0.38], bt = [p[0], p[1], p[2] - 0.7];
        gS.tri(top, lf, rt, c); gS.tri(lf, bt, rt, col(it.cs[(i + 1) % it.cs.length])); beam(gS, p, top, 0.004, col('#eeeeee')); for (var tt = 0; tt < 3; tt++) { var tz = bt[2] - tt * 0.12; beam(gS, [bt[0], bt[1], tz], [bt[0] + ux2 * 0.3, bt[1] + uy2 * 0.3, tz - 0.12], 0.03, col(it.cs[tt % it.cs.length])); } continue; }
      if (it.ty === '旗') { var q = at((i + 0.8) / n); gS.tri(p, q, [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2, p[2] - 0.28], c); }
      else if (it.ty === '照明') { if (it.k === 'ちょうちん') { var pp = [p[0], p[1], p[2] - 0.18]; ball(gL, pp[0], pp[1], pp[2], 0.13, 0.17, c); } else ball(gL, p[0], p[1], p[2] - 0.08, 0.06, 0.08, i % 2 ? col(it.c) : col('#ffe7c2')); }
      else if (it.ty === '風船' && i % 2 === 0) { var bz = p[2] - 0.5; beam(gS, p, [p[0], p[1], bz + 0.2], 0.004, col('#eeeeee')); ball(gS, p[0], p[1], bz, 0.17, 0.21, c); }
    }
  }
  function decoSign(gS, gL, it) {      // 屋上の看板の 上と下のふち
    if (!SIGNPOS) return; var s = SIGNPOS, f = s.f, A = P(f, s.a0, s.b - 0.02, s.z1 + 0.08), B = P(f, s.a1, s.b - 0.02, s.z1 + 0.08);
    if (it.ty === '花') { for (var i = 0; i <= 22; i++) { var t = i / 22; ball(gS, A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, s.z0 - 0.02, 0.11, 0.08, col(i % 3 ? it.cs[i % it.cs.length] : '#3f7a3a')); } return; }
    if (it.ty === 'リース') { var m = P(f, s.a0 - 0.45, s.b - 0.03, 0); wreath(gS, gL, m, (s.z0 + s.z1) / 2, 1, 0, f, it); return; }
    if (it.ty === 'しめ飾り') { var m2 = P(f, (s.a0 + s.a1) / 2, s.b - 0.06, 0); shime(gS, gL, m2, s.z1 + 0.25, 1, 0, f, it, 1.6); return; }
    lineItem(gS, gL, A, B, it);
  }

  // ================= 掲示板(いまの様子)・伝言板・ピンボールの絵 =================
  var STC = { '席': '#3a86ff', '会議': '#f2a03d', '飾りつけ': '#ff4fa0', '休憩': '#2fb67a', '受付': '#b07cff', '帰宅': '#7a7f8c', '花火': '#ff8a3d' };
  function staffList() { return STAFF.map(function (p) { return { d: p.d, id: p.id, name: p.d['名前'], flag: p.d['旗'] || '', role: p.d['役'] || '', state: p.state, say: p.say || '', time: p.time || 0, color: okHex((p.d['見た目'] || {})['服の色'], '#888') }; }); }
  function kojiList() {
    var L = (IMA && Array.isArray(IMA['工事'])) ? IMA['工事'] : [], out = [];
    L.slice(0, 5).forEach(function (e) {
      if (!e || typeof e !== 'object') return; var st = e['状態'] === '完了' ? '完了' : '工事中', t0 = toMs(e['始め']), m = Number(e['予定分']) || 0, left = t0 && m ? Math.round((t0 + m * 60000 - Date.now()) / 60000) : null;
      out.push({ place: okText(e['場所'], 14), what: okText(e['内容'], 26), st: st, left: left });
    });
    return out;
  }
  function nisshi() { var L = ((IMA && Array.isArray(IMA['日誌'])) ? IMA['日誌'] : []).slice(); if (sched()) { L = L.concat(schedNisshi()).sort(function (a, b) { return toMs(b['時刻']) - toMs(a['時刻']); }); } var nm = {}; STAFF.forEach(function (p) { nm[p.id] = p.d['名前']; }); return L.slice(0, 30).map(function (e) { return e && typeof e === 'object' ? { t: toMs(e['時刻']), who: nm[e['だれ']] || okText(e['だれ'], 12), what: okText(e['内容'], 60) } : null; }).filter(Boolean); }
  function drawBoard() {
    if (!BOARD.cv) return;
    var c = BOARD.cv, g = c.getContext('2d'), W = c.width, Hh = c.height;
    var gr = g.createLinearGradient(0, 0, W, Hh); gr.addColorStop(0, '#101830'); gr.addColorStop(1, '#22122e'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    g.fillStyle = '#ff2e88'; g.fillRect(0, 0, W, 6);
    drawMark(g, 22, 16, 50, ['#ff2e88']);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.fillStyle = '#ffffff'; g.font = '800 34px ' + FONTL; g.fillText('ROUGEX TREE', 84, 42);
    g.fillStyle = '#ffb3d1'; g.font = '700 26px ' + FONT; g.fillText('いまの様子', 340, 43);
    g.font = '600 17px ' + FONT; g.textAlign = 'right'; g.fillStyle = '#ff6fae'; g.fillText('ピンク=女性', W - 200, 42); g.fillStyle = '#6fb0ff'; g.fillText('名前の色: 青=男性・', W - 302, 42);
    g.fillStyle = '#c8c0d8'; g.font = '500 18px ' + FONT; g.textAlign = 'right'; g.fillText('更新 ' + (sched() ? 'いま' : (IMA && IMA['更新'] ? agoText(toMs(IMA['更新'])) : '—')), W - 22, 42);
    var L = staffList(), y0 = 88, rh = Math.min(44, (Hh - y0 - 10) / Math.max(1, L.length));
    L.forEach(function (p, i) {
      var y = y0 + i * rh;
      if (i % 2 === 0) { g.fillStyle = 'rgba(255,255,255,0.04)'; g.fillRect(14, y - 2, 610, rh - 2); }
      g.fillStyle = p.color; g.beginPath(); g.arc(34, y + rh / 2 - 1, 11, 0, 6.3); g.fill();
      g.textAlign = 'left'; g.fillStyle = gcol(p.d, true); g.font = '700 23px ' + FONT; g.fillText(fitText(g, p.name, 150), 54, y + rh / 2);
      var sc = STC[p.state] || '#888'; rrect(g, 214, y + 7, 96, rh - 16, 12); g.fillStyle = sc; g.fill();
      g.fillStyle = '#fff'; g.font = '700 19px ' + FONT; g.textAlign = 'center'; g.fillText(p.state, 262, y + rh / 2);
      g.textAlign = 'left'; g.fillStyle = '#e8e2f2'; g.font = '500 20px ' + FONT; g.fillText(fitText(g, p.say || '—', 300), 322, y + rh / 2);
    });
    // 右: 工事中の場所・日誌
    var x0 = 648; g.fillStyle = 'rgba(255,255,255,0.06)'; g.fillRect(x0, 80, W - x0 - 14, Hh - 92);
    g.fillStyle = '#ffd27a'; g.font = '800 22px ' + FONT; g.textAlign = 'left'; g.fillText('🚧 工事中の場所', x0 + 14, 104);
    var K2 = kojiList(), yy = 136;
    if (!K2.length) { g.fillStyle = '#9aa0b8'; g.font = '500 19px ' + FONT; g.fillText('いまは ありません', x0 + 18, yy); yy += 30; }
    K2.slice(0, 3).forEach(function (k) { g.fillStyle = '#ffffff'; g.font = '700 19px ' + FONT; g.fillText(fitText(g, k.place + ' ・ ' + k.what, W - x0 - 40), x0 + 18, yy); g.fillStyle = k.st === '完了' ? '#7fe08a' : '#ffd27a'; g.font = '500 17px ' + FONT; g.fillText(k.st === '完了' ? '完成しました!' : (k.left === null ? '工事中' : (k.left > 0 ? 'あと約' + k.left + '分' : 'もうすぐ完成')), x0 + 18, yy + 24); yy += 56; });
    g.fillStyle = '#ffb3d1'; g.font = '800 22px ' + FONT; g.fillText('📓 日誌', x0 + 14, yy + 12); yy += 42;
    var N = nisshi();
    if (!N.length) { g.fillStyle = '#9aa0b8'; g.font = '500 19px ' + FONT; g.fillText('まだ ありません', x0 + 18, yy); }
    N.slice(0, Math.max(1, Math.floor((Hh - yy - 10) / 46))).forEach(function (e) { g.fillStyle = '#c8c0d8'; g.font = '500 16px ' + FONT; var at0 = agoText(e.t) + ' '; g.fillText(at0, x0 + 18, yy); var wd = staffByName(e.who); g.fillStyle = wd ? gcol(wd, true) : '#c8c0d8'; g.fillText(e.who, x0 + 18 + g.measureText(at0).width, yy); g.fillStyle = '#ffffff'; g.font = '500 18px ' + FONT; g.fillText(fitText(g, e.what, W - x0 - 40), x0 + 18, yy + 22); yy += 48; });
    BOARD.tex.needsUpdate = true;
  }
  function msgs() { var L = (IMA && Array.isArray(IMA['伝言'])) ? IMA['伝言'] : []; return L.slice(0, 20).map(function (e) { return e && typeof e === 'object' ? { t: toMs(e['時刻']), name: okText(e['名前'], 16) || 'ななしさん', text: okText(e['文'], 80) } : null; }).filter(function (e) { return e && e.text; }); }
  function drawMsgBoard() {
    if (!MSGB.cv) return;
    var c = MSGB.cv, g = c.getContext('2d'), W = c.width, Hh = c.height;
    g.fillStyle = '#f4ead6'; g.fillRect(0, 0, W, Hh);
    for (var i = 0; i < 40; i++) { g.fillStyle = 'rgba(160,120,70,' + (0.03 + (i % 3) * 0.02) + ')'; g.fillRect((i * 97) % W, (i * 53) % Hh, 60, 3); }
    var L = msgs(), cols = ['#ffe17a', '#ffc2dc', '#c7f0dd', '#cfe3ff', '#ffd9b3'];
    if (!L.length) {
      g.fillStyle = '#5a4430'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 34px ' + FONT; g.fillText('伝言を まっています', W / 2, Hh / 2 - 34);
      g.font = '500 24px ' + FONT; g.fillText('この前で ✏️「伝言を書く」をどうぞ', W / 2, Hh / 2 + 20);
      drawMark(g, W / 2 - 30, Hh / 2 + 60, 60, ['#ff2e88']);
    }
    L.slice(0, 6).forEach(function (m, i) {
      var x = 22 + (i % 3) * 248, y = 22 + Math.floor(i / 3) * 236, w = 230, h = 216, rot = ((i * 37) % 7 - 3) * 0.012;
      g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(rot); g.translate(-w / 2, -h / 2);
      g.fillStyle = 'rgba(0,0,0,0.12)'; g.fillRect(4, 6, w, h); g.fillStyle = cols[i % cols.length]; g.fillRect(0, 0, w, h);
      g.fillStyle = '#ff2e88'; g.beginPath(); g.arc(w / 2, 12, 8, 0, 6.3); g.fill();
      g.fillStyle = '#3a2a1e'; g.textAlign = 'left'; g.textBaseline = 'top'; g.font = '500 21px ' + FONT;
      var chars = m.text.split(''), line = '', ly = 30;
      for (var k = 0; k < chars.length && ly < h - 60; k++) { var t = line + chars[k]; if (g.measureText(t).width > w - 24) { g.fillText(line, 12, ly); line = chars[k]; ly += 28; } else line = t; }
      if (ly < h - 60) g.fillText(line, 12, ly);
      g.font = '700 19px ' + FONT; g.textAlign = 'right'; g.fillText('— ' + fitText(g, m.name, w - 30), w - 12, h - 34);
      g.restore();
    });
    MSGB.tex.needsUpdate = true;
  }
  // ピンボール: 点数(社員の点 + この端末のいちばん)を 1つにまとめる(あとで ログインした人の点も ここで足す)
  var PINKEY = 'obra_kaisha_pinball_v1';
  function lsGet(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function lsSet(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  function scoreTop(n) {
    var all = [];
    ((IMA && Array.isArray(IMA['ピンボール'])) ? IMA['ピンボール'] : []).slice(0, 10).forEach(function (e) { if (e && typeof e === 'object') { var p = Math.floor(Number(e['点'])); if (p > 0 && p < 1e10) all.push({ name: okText(e['名前'], 12) || '?', pt: p }); } });
    var me = lsGet(PINKEY); if (me && me.best > 0) all.push({ name: 'あなた', pt: Math.floor(me.best), me: true });
    all.sort(function (a, b) { return b.pt - a.pt; });
    return all.slice(0, n || 3);
  }
  var PINS = { cv: null, tex: null, top: null, topTex: null, back: null, backTex: null, glow: 0 };
  function drawScore() {
    if (!PINS.cv) return; var c = PINS.cv, g = c.getContext('2d'), W = c.width, Hh = c.height;
    g.fillStyle = '#07040f'; g.fillRect(0, 0, W, Hh);
    for (var y = 0; y < Hh; y += 6) for (var x = 0; x < W; x += 6) { g.fillStyle = 'rgba(255,79,216,0.05)'; g.fillRect(x, y, 3, 3); }
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '800 40px ' + FONTL; g.shadowColor = '#ff4fd8'; g.shadowBlur = 18; g.fillStyle = '#ff7ae3'; g.fillText('HIGH SCORE', W / 2, 38); g.shadowBlur = 0;
    var T3 = scoreTop(3), medal = ['#ffd84a', '#d9dde5', '#e8a86a'];
    for (var i = 0; i < 3; i++) {
      var e = T3[i], yy = 96 + i * 52; g.textAlign = 'left'; g.font = '800 34px ' + FONTL; g.shadowColor = medal[i]; g.shadowBlur = 10; g.fillStyle = medal[i]; g.fillText((i + 1) + '', 26, yy); g.shadowBlur = 0;
      g.font = '700 28px ' + FONT; var sd = e && !e.me ? staffByName(e.name) : null; g.fillStyle = e && e.me ? '#7dfcff' : (sd ? gcol(sd, true) : '#f6f0ff'); g.fillText(e ? fitText(g, e.name, 190) : '---', 70, yy);
      g.textAlign = 'right'; g.font = '700 32px "Menlo","Courier New",monospace'; g.shadowColor = '#3dffa2'; g.shadowBlur = 12; g.fillStyle = '#5dffb0'; g.fillText(e ? String(e.pt).replace(/\B(?=(\d{3})+(?!\d))/g, ',') : '0', W - 22, yy); g.shadowBlur = 0;
    }
    PINS.tex.needsUpdate = true;
  }
  function drawPinTop(t) {        // 台の盤(近いと 光が流れる デモ)
    var c = PINS.top, g = c.getContext('2d'), W = c.width, Hh = c.height, on = PINS.glow;
    g.fillStyle = '#140a2a'; g.fillRect(0, 0, W, Hh);
    var gr = g.createLinearGradient(0, 0, 0, Hh); gr.addColorStop(0, 'rgba(255,46,136,0.25)'); gr.addColorStop(1, 'rgba(60,20,120,0.2)'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    g.strokeStyle = '#ff9be0'; g.lineWidth = 6; g.beginPath(); g.moveTo(20, Hh - 20); g.lineTo(20, 60); g.quadraticCurveTo(W / 2, -30, W - 20, 60); g.lineTo(W - 20, Hh - 20); g.stroke();
    [[W * 0.3, Hh * 0.32], [W * 0.7, Hh * 0.32], [W * 0.5, Hh * 0.46]].forEach(function (q, i) { var lit = on > 0.3 && Math.floor(t * 4 + i) % 3 === 0; g.fillStyle = lit ? '#fff2a8' : '#ff2e88'; g.beginPath(); g.arc(q[0], q[1], 26, 0, 6.3); g.fill(); g.strokeStyle = '#ffffff'; g.lineWidth = 3; g.stroke(); });
    for (var i = 0; i < 9; i++) { var k = (Math.floor(t * 8) + i) % 9, lit = on > 0.3 ? (k < 3) : (i % 3 === 0); g.fillStyle = lit ? ['#7dfcff', '#ffd84a', '#ff7ae3'][i % 3] : 'rgba(255,255,255,0.18)'; g.beginPath(); g.arc(40 + i * (W - 80) / 8, Hh * 0.62, 9, 0, 6.3); g.fill(); }
    g.fillStyle = '#ffd84a'; [[W * 0.32, Hh - 70, 0.5], [W * 0.68, Hh - 70, -0.5]].forEach(function (q) { g.save(); g.translate(q[0], q[1]); g.rotate(q[2] + (on > 0.3 ? Math.sin(t * 6) * 0.3 : 0)); g.fillRect(-40, -8, 80, 16); g.restore(); });
    var bx = W / 2 + Math.sin(t * 2.1) * W * 0.32, by = Hh * 0.5 + Math.cos(t * 1.7) * Hh * 0.3; g.fillStyle = '#ffffff'; g.beginPath(); g.arc(bx, by, 10, 0, 6.3); g.fill();
    drawMark(g, W / 2 - 40, Hh * 0.72, 80, ['#ff2e88']);
    PINS.topTex.needsUpdate = true;
  }
  function drawPinBack() {
    var c = PINS.back, g = c.getContext('2d'), W = c.width, Hh = c.height;
    var gr = g.createLinearGradient(0, 0, W, Hh); gr.addColorStop(0, '#2a0f3a'); gr.addColorStop(1, '#0f1a3a'); g.fillStyle = gr; g.fillRect(0, 0, W, Hh);
    drawMark(g, 20, 20, 120, ['#ff4fd8', '#7dfcff']);
    g.textAlign = 'left'; g.textBaseline = 'middle'; g.font = '800 58px ' + FONTL; g.shadowColor = '#ff4fd8'; g.shadowBlur = 20; g.fillStyle = '#ffffff'; g.fillText('ROUGEX', 160, 62); g.fillStyle = '#7dfcff'; g.shadowColor = '#7dfcff'; g.fillText('PINBALL', 160, 126); g.shadowBlur = 0;
    rrect(g, 30, 172, W - 60, 56, 28); g.fillStyle = '#ff2e88'; g.fill(); g.fillStyle = '#fff'; g.font = '800 30px ' + FONTL; g.textAlign = 'center'; g.fillText('FREE PLAY  ∞', W / 2, 201);
    PINS.backTex.needsUpdate = true;
  }

  // ================= 画面の部品(ボタン・話す・掲示板・伝言・ピンボール) =================
  var UI = null, TALK = null, ACT = null;
  function el(tag, id, cls, text) { var e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function buildUI() {
    var css = [
      '#ksBtn{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(max(18px,env(safe-area-inset-bottom)) + 168px);z-index:5;border-radius:999px;padding:12px 20px;min-height:48px;font-size:15px;font-weight:700;color:var(--gold);border-color:var(--gold);max-width:calc(100vw - 32px);white-space:nowrap;overflow:hidden;text-overflow:ellipsis;box-shadow:0 4px 18px rgba(0,0,0,.35)}',
      '#ksBtn.play{background:linear-gradient(90deg,#ff2e88,#b14fff);color:#fff;border:0;font-size:20px;padding:14px 30px;animation:ksPulse 1.4s ease-in-out infinite}',
      '@keyframes ksPulse{0%,100%{box-shadow:0 4px 18px rgba(0,0,0,.35),0 0 0 0 rgba(255,46,136,.6)}50%{box-shadow:0 4px 18px rgba(0,0,0,.35),0 0 0 12px rgba(255,46,136,0)}}',
      '#ksBox{position:absolute;left:max(12px,env(safe-area-inset-left));right:max(12px,env(safe-area-inset-right));bottom:max(14px,env(safe-area-inset-bottom));max-width:560px;margin:0 auto;border-radius:18px;padding:20px 16px 12px;z-index:6;background:rgba(11,16,36,.9)}',
      '#ksBox .hn{position:absolute;top:-15px;left:16px;background:#fffaf0;color:#d02f7c;border:2px solid #d02f7c;border-radius:999px;padding:3px 14px;font-size:15px;font-weight:800}',
      '#ksBox .ht{font-size:16px;line-height:1.8;white-space:pre-line;color:var(--fg)}#ksBox .hs{font-size:14px;color:var(--soft);margin-bottom:6px}',
      '#ksBox .hf{display:flex;justify-content:flex-end;margin-top:8px}#ksBox .hf button{border:0;border-radius:999px;padding:9px 18px;min-height:42px;font-size:14px;font-weight:700;background:var(--gold);color:#1a1408}',
      'body.ks-talk #pad,body.ks-talk #mini,body.ks-talk #ksBtn,body.ks-talk #hint,body.ks-talk #hitoBtn,body.ks-talk #kojiBtn{display:none!important}',
      'body.photo #ksBtn,body.photo #ksBox{display:none!important}',
      '#ksSheet{position:absolute;inset:0;z-index:30;display:grid;place-items:center;padding:max(10px,env(safe-area-inset-top)) 10px max(10px,env(safe-area-inset-bottom));background:rgba(8,6,20,.6)}',
      '#ksSheet .card{width:min(94vw,460px);max-height:100%;overflow-y:auto;border-radius:18px;background:#fbf6ee;color:#2b2116;padding:16px 16px 18px;box-shadow:0 10px 40px rgba(0,0,0,.4)}',
      '#ksSheet h2{margin:0 0 4px;font-size:20px;color:#c4195f}#ksSheet h3{margin:14px 0 6px;font-size:15px;color:#5a4430}#ksSheet p,#ksSheet li{font-size:14px;line-height:1.75;color:#4a3a2e;margin:4px 0}',
      '#ksSheet .row{display:flex;gap:8px;align-items:center;padding:7px 0;border-bottom:1px solid rgba(90,68,48,.12);font-size:14px}#ksSheet .chip{flex:none;color:#fff;border-radius:999px;padding:2px 10px;font-size:13px;font-weight:700}',
      '#ksSheet input,#ksSheet textarea{width:100%;box-sizing:border-box;font-size:16px;padding:10px 12px;border-radius:12px;border:1px solid #d9c8b4;background:#fff;color:#2b2116;font-family:inherit}',
      '#ksSheet textarea{min-height:84px;resize:vertical}#ksSheet label{display:block;font-size:14px;margin:10px 0 4px;color:#5a4430;font-weight:700}',
      '#ksSheet .btns{display:flex;flex-wrap:wrap;gap:8px;margin-top:12px}#ksSheet .btns button{flex:1 1 auto;border:0;border-radius:999px;padding:11px 14px;min-height:44px;font-size:15px;font-weight:700;background:#c4195f;color:#fff}',
      '#ksSheet .btns button.sub{background:#efe4d4;color:#5a4430}#ksSheet .note{font-size:13px;color:#7a6660}#ksSheet .ok{font-size:14px;color:#1f7a4a;min-height:1.4em;font-weight:700}',
      '#ksSheet .msg{background:#fff7d6;border-radius:12px;padding:10px 12px;margin:6px 0;font-size:14px;line-height:1.7}#ksSheet .msg b{display:block;font-size:13px;color:#8a5a3a}',
      '#ksSheet .addr{display:flex;gap:8px;align-items:center;margin:6px 0}#ksSheet .addr code{flex:1;font-size:14px;background:#fff;border-radius:10px;padding:8px 10px;border:1px solid #e6d7c4;word-break:break-all}#ksSheet .addr button{border:0;border-radius:999px;padding:8px 12px;font-size:14px;font-weight:700;background:#5a4430;color:#fff;min-height:40px}',
      '#ksOv{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;background:#090614;color:#f3ecda;font-family:"Hiragino Sans",system-ui,sans-serif}',
      '#ksHd{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) 8px max(10px,env(safe-area-inset-left));background:linear-gradient(90deg,#3a0f3a,#0f1a3a);border-bottom:1px solid rgba(255,79,216,.5)}',
      '#ksHd b{flex:1;color:#ff9be0;font-size:15px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ksHd span{font-size:13px;color:#ffd27a}#ksHd button{border:1px solid rgba(255,155,224,.7);background:transparent;color:#ff9be0;border-radius:999px;padding:6px 12px;font-size:14px}',
      '#ksRoot{flex:1 1 auto;position:relative;overflow:hidden}#ksLoad{position:absolute;inset:0;display:grid;place-items:center;text-align:center;padding:20px;color:#c8c0d8;font-size:15px;line-height:1.8}'
    ].join('\n');
    var st = el('style'); st.textContent = css; document.head.appendChild(st);
    var btn = el('button', 'ksBtn', 'glass'); btn.type = 'button'; btn.hidden = true; btn.addEventListener('click', function () { if (ACT) ACT.go(); });
    var box = el('div', 'ksBox', 'glass'); box.hidden = true; box.setAttribute('role', 'dialog');
    var hn = el('div', null, 'hn'), hs = el('div', null, 'hs'), ht = el('div', null, 'ht'), hf = el('div', null, 'hf'), hx = el('button', null, null, 'おわる ▶'); hx.type = 'button';
    hf.appendChild(hx); box.appendChild(hn); box.appendChild(hs); box.appendChild(ht); box.appendChild(hf);
    hx.addEventListener('click', function (e) { e.stopPropagation(); endTalk(); });
    document.body.appendChild(btn); document.body.appendChild(box);
    var mb = document.getElementById('menuBtn'); if (mb) mb.addEventListener('click', function () { endTalk(); });
    UI = { btn: btn, box: box, hn: hn, hs: hs, ht: ht };
  }
  function startTalk(p) {
    TALK = p; p.bow = 1; p.waveT = 2.2;
    var d = p.d, stt = p.state + (p.say ? ' ─ ' + p.say : '');
    UI.hn.textContent = (d['旗'] || '') + ' ' + d['名前']; UI.hn.style.color = gcol(d, false); UI.hn.style.borderColor = gcol(d, false);
    UI.hs.textContent = (d['国'] || '') + ' ・ ' + (d['役'] || '') + ' ・ ROUGEX TREE';
    UI.ht.textContent = (d['あいさつ'] || 'こんにちは。') + '\nいま: ' + EMO[p.state] + ' ' + stt;
    UI.box.hidden = false; document.body.classList.add('ks-talk');
  }
  function endTalk() { if (!UI) return; TALK = null; UI.box.hidden = true; document.body.classList.remove('ks-talk'); }
  function sheet(html, bind) {
    closeSheet(); var s = el('div', 'ksSheet'); s.innerHTML = '<div class="card" role="dialog">' + html + '</div>'; document.body.appendChild(s);
    s.addEventListener('click', function (e) { if (e.target === s) closeSheet(); });
    if (bind) bind(s); endTalk();
  }
  function closeSheet() { var s = document.getElementById('ksSheet'); if (s) s.parentNode.removeChild(s); }
  function boardSheet() {
    var h = '<h2>🏢 ROUGEX TREE ─ いまの様子</h2><p class="note">' + esc((CFG['会社'] || {})['ひとこと'] || '') + '</p><h3>社員</h3>';
    h = h.replace('<h3>社員</h3>', '<h3>社員 <small style="font-weight:500;font-size:12px">名前の色: <b style="color:#1d6fc4">青=男性</b>・<b style="color:#d02f7c">ピンク=女性</b></small></h3>');
    staffList().forEach(function (p) { h += '<div class="row"><span class="chip" style="background:' + (STC[p.state] || '#888') + '">' + esc(p.state) + '</span><span><b style="color:' + gcol(p.d, false) + '">' + esc(p.flag + ' ' + p.name) + '</b> <small style="color:#8a7a6a">' + esc(p.role) + '</small><br>' + esc(p.say || '') + '</span></div>'; });
    var K2 = kojiList(); h += '<h3>🚧 工事中の場所</h3>' + (K2.length ? K2.map(function (k) { return '<p>' + esc(k.place + ' ・ ' + k.what) + ' ─ ' + (k.st === '完了' ? '完成しました!' : (k.left === null ? '工事中' : (k.left > 0 ? 'あと約' + k.left + '分' : 'もうすぐ完成'))) + '</p>'; }).join('') : '<p class="note">いまは ありません</p>');
    var N = nisshi(); h += '<h3>📓 日誌</h3>' + (N.length ? N.slice(0, 12).map(function (e) { return '<p><small style="color:#8a7a6a">' + esc(agoText(e.t) + ' ' + e.who) + '</small><br>' + esc(e.what) + '</p>'; }).join('') : '<p class="note">まだ ありません</p>');
    if (DECOR.theme) h += '<p class="note">いまの飾りのテーマ: ' + esc(DECOR.theme) + '</p>';
    h += '<div class="btns"><button type="button" data-x>とじる</button></div>';
    sheet(h, function (s) { s.querySelector('[data-x]').onclick = closeSheet; });
  }
  // 伝言板: 名前とひとことを書く → 文を作る → コピーして メール/LINE で送ってもらう(島には ノブさんが OK した伝言だけ出る)
  var DRAFT = { name: '', text: '' };
  function msgSheet() {
    var L = msgs(), Rc = CFG['伝言の受付'] || {}, mail = okText(Rc['メール'], 80), line = okText(Rc['LINE'], 80);
    var h = '<h2>📝 みんなの伝言板</h2><p>だれでも 伝言を書けます。島の伝言板には、ROUGEX TREE が 読んで OK した伝言だけを のせます。</p>';
    h += '<h3>のっている伝言(' + L.length + ')</h3>' + (L.length ? L.map(function (m) { return '<div class="msg"><b>' + esc(m.name) + (m.t ? ' ・ ' + esc(agoText(m.t)) : '') + '</b>' + esc(m.text) + '</div>'; }).join('') : '<p class="note">まだ ありません。さいしょの伝言を まっています。</p>');
    h += '<h3>✏️ 伝言を書く</h3><label for="ksN">お名前(ニックネームでOK)</label><input id="ksN" maxlength="16" autocomplete="off" value="' + esc(DRAFT.name) + '">' +
      '<label for="ksT">ひとこと(80字まで)</label><textarea id="ksT" maxlength="80">' + esc(DRAFT.text) + '</textarea>' +
      '<p class="note">書いた内容は この画面の中だけで、どこにも送られません。下の「文をコピー」で写して、送り先へ 送ってください。</p>' +
      '<div class="btns"><button type="button" id="ksCp">文をコピー</button></div><p class="ok" id="ksOk"></p><h3>送り先</h3>';
    if (!mail && !line) h += '<p><b>準備中です。</b>いま 伝言の受付の じゅんびを しています。もう少し お待ちください。</p>';
    if (mail) h += '<p>メールで送る</p><div class="addr"><code>' + esc(mail) + '</code><button type="button" data-c="' + esc(mail) + '">コピー</button></div>';
    if (line) h += '<p>LINE で送る</p><div class="addr"><code>' + esc(line) + '</code><button type="button" data-c="' + esc(line) + '">コピー</button></div>';
    h += '<div class="btns"><button type="button" class="sub" data-x>とじる</button></div>';
    sheet(h, function (s) {
      var n = s.querySelector('#ksN'), t = s.querySelector('#ksT'), ok = s.querySelector('#ksOk');
      n.oninput = function () { DRAFT.name = n.value.slice(0, 16); }; t.oninput = function () { DRAFT.text = t.value.slice(0, 80); };
      s.querySelector('#ksCp').onclick = function () {
        if (!t.value.trim()) { ok.style.color = '#c4195f'; ok.textContent = 'ひとことを 書いてください'; return; }
        var txt = '【ROUGEX TREE 伝言板】\nお名前: ' + (n.value.trim() || 'ななしさん') + '\n伝言: ' + t.value.trim();
        copyText(txt, function (y) { ok.style.color = y ? '#1f7a4a' : '#c4195f'; ok.textContent = y ? 'コピーしました。送り先に はりつけて 送ってください' : 'コピーできませんでした。文を長押しして コピーしてください'; });
      };
      Array.prototype.forEach.call(s.querySelectorAll('[data-c]'), function (b) { b.onclick = function () { copyText(b.getAttribute('data-c'), function (y) { ok.style.color = y ? '#1f7a4a' : '#c4195f'; ok.textContent = y ? 'コピーしました' : 'コピーできませんでした'; }); }; });
      s.querySelector('[data-x]').onclick = closeSheet;
    });
  }
  function copyText(t, cb) {
    function fb() { try { var ta = document.createElement('textarea'); ta.value = t; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0'; document.body.appendChild(ta); ta.select(); ta.setSelectionRange(0, 99999); var y = document.execCommand('copy'); document.body.removeChild(ta); cb(!!y); } catch (e) { cb(false); } }
    try { if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(t).then(function () { cb(true); }, fb); return; } } catch (e) {}
    fb();
  }
  // ピンボールを開く(画面いっぱい)。台は egakikata/kaisha_pinball.js(ピンボール係)。メダルは使わない 遊び放題
  var OV = null, GM = null, RAF = 0, AC = null;
  function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') { try { AC.resume(); } catch (e) {} } return AC; }
  function tone(f, len, vol, type) { var c = AC; if (!c) return; try { var t0 = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol || 0.06, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t0 + len); o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + len + 0.05); } catch (e) {} }
  function sfx(name) { if (name === 'click') tone(880, 0.06, 0.05, 'triangle'); else if (name === 'win') [784, 988, 1175].forEach(function (f, i) { setTimeout(function () { tone(f, 0.22, 0.06, 'triangle'); }, i * 90); }); else if (name === 'lose') tone(220, 0.3, 0.04); }
  function openPinball() {
    if (OV) return; endTalk(); closeSheet();
    OV = el('div', 'ksOv'); OV.innerHTML = '<div id="ksHd"><b>🎮 ROUGEX PINBALL(遊び放題)</b><span id="ksT"></span><button type="button" id="ksX">✕ とじる</button></div><div id="ksRoot"><div id="ksLoad">台を じゅんびしています…</div></div>';
    document.body.appendChild(OV); document.getElementById('ksX').onclick = closePinball; window.OBRA_HOLD = true;
    var start = function () {
      if (!OV) return; var F = window.OBRA_casino_games && OBRA_casino_games.pinball, root = document.getElementById('ksRoot');
      if (!F) { root.innerHTML = '<div id="ksLoad">ピンボールは 準備中です。<br>もうすぐ 遊べるようになります。</div>'; return; }
      root.innerHTML = '';
      var ctx = { THREE: THREE, root: root, kind: 'pinball',
        save: function (k, o) { lsSet(PINKEY + '_' + k, o); }, load: function (k) { return lsGet(PINKEY + '_' + k); },
        ac: function () { return ac(); }, sfx: function (n) { ac(); sfx(n); }, vibrate: function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} },
        toast: function (t) { var s = document.getElementById('ksT'); if (s) { s.textContent = t; setTimeout(function () { if (s.textContent === t) s.textContent = ''; }, 2500); } },
        record: function (pt) { recordScore(pt); }, close: function () { closePinball(); } };
      try { GM = F(ctx); } catch (e) { console.error('ピンボール', e); root.innerHTML = '<div id="ksLoad">台の じゅんびで まちがいが ありました。</div>'; return; }
      var last = performance.now();
      (function loop(t) { if (!OV) return; RAF = requestAnimationFrame(loop); var dt = Math.min(0.05, (t - last) / 1000); last = t; try { if (GM && GM.tick) GM.tick(dt, t / 1000); } catch (e) { console.error(e); } })(last);
      window.addEventListener('resize', onRes);
    };
    if (window.OBRA_casino_games && OBRA_casino_games.pinball) start();
    else { var s = document.createElement('script'); s.src = 'kaisha_pinball.js'; s.onload = start; s.onerror = start; document.body.appendChild(s); }
  }
  function onRes() { try { if (GM && GM.resize) GM.resize(); } catch (e) {} }
  function closePinball() {
    window.removeEventListener('resize', onRes); if (RAF) cancelAnimationFrame(RAF); RAF = 0;
    try { if (GM && GM.destroy) GM.destroy(); } catch (e) { console.error(e); }
    GM = null; if (OV && OV.parentNode) OV.parentNode.removeChild(OV); OV = null; window.OBRA_HOLD = false;
  }
  function recordScore(pt) {
    pt = Math.floor(Number(pt)); if (!(pt > 0) || pt > 1e10) return;
    var me = lsGet(PINKEY) || { best: 0 }; if (pt > (me.best || 0)) { me.best = pt; me.t = Date.now(); lsSet(PINKEY, me); }
    drawScore();
  }

  // ================= 組み立て(ぜんぶ) =================
  var LADDER = null, RING = null, SMOKE = null, FIRE = null, COAL = null, PINTOP = null;
  function buildAll() {
    if (built || !CFG || !H) return; built = true;
    var t0 = performance.now();
    try {
      var B0 = CFG['建物'] || {}, C = B0['中心'] || [88, -517];
      var f0 = frame(0); K = { x: C[0] - f0.ux * 6 + f0.bx * 2.725, y: C[1] - f0.uy * 6 + f0.by * 2.725 };
      FR = [f0, frame(B0['2階の回し'] === undefined ? 7 : clamp(Number(B0['2階の回し']) || 0, -12, 12)), frame(B0['3階の回し'] === undefined ? -6 : clamp(Number(B0['3階の回し']) || 0, -12, 12))]; FR[3] = FR[2];
      // 床の高さ: 1階とデッキの下の 地面より上に
      var mx = -1e9, ml = -1e9, a, b;
      for (a = -2.5; a <= 18.5; a += 1) for (b = -11.8; b <= 2.35; b += 1) { var p = P(f0, a, b, 0); mx = Math.max(mx, hT(p[0], p[1])); }
      for (a = -4.5; a <= 27.5; a += 1) for (b = -18; b <= -11.8; b += 1) { if (!inPoly(deckShape().lo, a, b) && !inPoly(BBQ.poly, a, b)) continue; var q = P(f0, a, b, 0); ml = Math.max(ml, hT(q[0], q[1])); }
      var Z1 = Math.max(mx + 0.35, 0.6); ZLOW = Math.max(Z1 - 0.9, ml + 0.15); if (ZLOW > Z1 - 0.3) ZLOW = Z1 - 0.3;
      Z = [Z1, Z1 + FH, Z1 + FH * 2, Z1 + FH * 3];
      logoAtlas(); drawSigns(); drawScreens();
      BOARD.cv = canvas(1024, 512); BOARD.tex = tex(BOARD.cv, true); MSGB.cv = canvas(768, 512); MSGB.tex = tex(MSGB.cv, true);
      PINS.cv = canvas(512, 256); PINS.tex = tex(PINS.cv, true); PINS.top = canvas(256, 512); PINS.topTex = tex(PINS.top, true); PINS.back = canvas(512, 256); PINS.backTex = tex(PINS.back, true);
      makeMats();
      MAT.board = new THREE.MeshBasicMaterial({ map: BOARD.tex, side: THREE.DoubleSide });
      MAT.msg = new THREE.MeshLambertMaterial({ map: MSGB.tex, emissive: 0xffffff, emissiveMap: MSGB.tex, emissiveIntensity: 0.25, side: THREE.DoubleSide });
      MAT.logo = new THREE.MeshLambertMaterial({ map: LOGO.tex, alphaTest: 0.5, side: THREE.DoubleSide });
      far = new THREE.Group(); far.name = '会社 ROUGEX TREE'; near = new THREE.Group(); near.name = '会社(中)'; H.scene.add(far); H.scene.add(near);
      GX = new G('外の木'); GXS = new G('外の物'); GG = new G('ガラス'); GSG = new G('看板'); GLF = new G('外の光');
      GI = new G('中の木'); GIS = new G('中の物'); GCE = new G('天井'); GSN = new G('中の看板'); GLN = new G('中の光'); GSN_S = new G('画面'); GLG = new G('服のロゴ');
      var parts = [buildCore, buildFloors, buildDeck, decks, buildBBQ, buildF1, buildF2, buildF3, buildRoof, buildMsgBoard];
      S.parts = {};
      parts.forEach(function (fn) { var n0 = [GX, GXS, GG, GSG, GLF, GI, GIS, GSN, GLN, GSN_S, GLG, GCE].reduce(function (s, g) { return s + g.p.length / 9; }, 0); try { fn(); } catch (e) { console.error('会社', fn.name, e); } S.parts[fn.name] = [GX, GXS, GG, GSG, GLF, GI, GIS, GSN, GLN, GSN_S, GLG, GCE].reduce(function (s, g) { return s + g.p.length / 9; }, 0) - n0; });
      GX.mesh(MAT.wood, far); GXS.mesh(MAT.solid, far); GSG.mesh(MAT.sign, far); GLF.mesh(MAT.glow, far);
      var gm = GG.mesh(MAT.glass, far); if (gm) gm.renderOrder = 2;
      GI.mesh(MAT.woodIn, near); GCE.mesh(MAT.ceil, near); GIS.mesh(MAT.solidIn, near); GSN.mesh(MAT.sign, near); GLN.mesh(MAT.glow, near); GLG.mesh(MAT.logo, near);
      S.screenMesh = GSN_S.mesh(MAT.screen, near);
      // ピンボール(盤・箱・点数板・床の光の輪)
      PINTOP = PIN.top.mesh(new THREE.MeshBasicMaterial({ map: PINS.topTex }), near); PIN.back.mesh(new THREE.MeshBasicMaterial({ map: PINS.backTex }), near);
      var sg = new G('点数板'), f2 = FR[2]; box(sg, f2, 1.62, 3.38, 2.08, 2.13, Z[2] + 1.95, Z[2] + 2.85, [0.05, 0.03, 0.08]); sg.mesh(MAT.solidIn, near);
      var sp = new G('点数'); panel(sp, f2, 1.7, 2.07, 3.3, 2.07, Z[2] + 2.0, Z[2] + 2.8, [0, 0, 1, 1]); sp.mesh(new THREE.MeshBasicMaterial({ map: PINS.tex }), near);
      var rp = P(f2, PIN.a, PIN.b - 0.15, Z[2] + 0.02); RING = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 32), new THREE.MeshBasicMaterial({ color: 0xff4fd8, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide }));
      RING.rotation.x = -Math.PI / 2; RING.position.set(rp[0], rp[2], -rp[1]); near.add(RING);
      // バーベキュー: 火・炭・けむり
      FIRE = BBQ.fireG.mesh(new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.92 }), near);
      COAL = BBQ.coalG.mesh(new THREE.MeshBasicMaterial({ vertexColors: true }), near);
      if (FIRE) { var fp = P(FR[0], 25.4, -16.2, ZLOW + 0.3); FIRE.geometry.translate(-fp[0], -fp[2], fp[1]); FIRE.position.set(fp[0], fp[2], -fp[1]); FIRE.matrixAutoUpdate = true; }
      SMOKE = smoke(); near.add(SMOKE);
      // 脚立(飾りつけの係が乗る)
      var lg = new G('脚立'); var lf = { ux: 1, uy: 0, bx: 0, by: 1 }, K0 = K; K = { x: 0, y: 0 };
      [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.25], [0.22, 0.25]].forEach(function (q) { beam(lg, [q[0], q[1], 0], [q[0] * 0.8, q[1] * 0.4, 0.55], 0.02, col('#c0c4cc')); });
      box(lg, lf, -0.24, 0.24, -0.16, 0.16, 0.52, 0.56, col('#ff7eb9')); box(lg, lf, -0.2, 0.2, -0.12, -0.06, 0.26, 0.29, col('#c0c4cc')); K = K0;
      LADDER = lg.mesh(MAT.solidIn, near); if (LADDER) { LADDER.matrixAutoUpdate = true; LADDER.visible = false; }
      nodesBuild(); buildStaff(); buildDecor();
      drawPinBack(); drawPinTop(0); drawScore();
      loadLogos(function () { logoAtlas(); drawSigns(); drawBoard(); drawMsgBoard(); drawPinBack(); drawScore(); drawPinTop(0); });
      addPlace(); buildUI();
      S.ok = true; S.ms = Math.round(performance.now() - t0); S.Z = Z; S.ZLOW = ZLOW; S.K = K;
      applyIma();
    } catch (e) { console.error('会社 ROUGEX TREE', e); }
  }
  function smoke() {
    var n = 16, g = new THREE.BufferGeometry(), pos = new Float32Array(n * 3);
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    var t = H.canvasTex(64, 64, function (c, w, h) { var gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,255,255,0.7)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, w, h); });
    var m = new THREE.Points(g, new THREE.PointsMaterial({ map: t, size: 0.9, transparent: true, opacity: 0.38, depthWrite: false, color: 0xdedad2 }));
    m.frustumCulled = false; m.userData.age = []; for (var i = 0; i < n; i++) m.userData.age.push(i / n * 4);
    return m;
  }
  function addPlace() {
    var W = H.W, B0 = CFG['建物'] || {}, sp = B0['行き先'] || { key: 'kaisha', name: '🏢 ROUGEX TREE' }, f0 = FR[0];
    var c = P(f0, 8, -6, 0), s = P(f0, 6.0, -34.0, 0);
    if (W.areas) { W.areas.push(['ROUGEX TREE(島の会社)', c[0], c[1], 36]); W.areas.push(['ROUGEX TREE の バーベキュー', P(f0, 21.5, -15, 0)[0], P(f0, 21.5, -15, 0)[1], 7]); }
    var yaw = Math.atan2(f0.bx, f0.by);
    if (W.spots && !W.spots.some(function (t) { return t.key === 'kaisha'; })) W.spots.push({ key: 'kaisha', name: okText(sp.name, 40) || '🏢 ROUGEX TREE', x: s[0], y: s[1], yaw: yaw });
    var box0 = document.getElementById('spots');
    if (box0 && !box0.querySelector('[data-spot="kaisha"]')) {
      var b = document.createElement('button'); b.type = 'button'; b.dataset.spot = 'kaisha'; b.textContent = okText(sp.name, 40) || '🏢 ROUGEX TREE';
      var after = box0.querySelector('[data-spot="cave"]'); if (after && after.nextSibling) box0.insertBefore(b, after.nextSibling); else box0.appendChild(b);
    }
  }

  // ================= 歩く・床(階ごと) =================
  function segDist(x, y, A, B) { var dx = B[0] - A[0], dy = B[1] - A[1], L2 = dx * dx + dy * dy || 1, t = clamp(((x - A[0]) * dx + (y - A[1]) * dy) / L2, 0, 1); return Math.hypot(A[0] + dx * t - x, A[1] + dy * t - y); }
  function roomCheck(fi, a, b, lv, x, y) {        // 部屋の中・壁・戸口
    var F = FL[fi], m = WT + 0.12;
    if (a > F.a0 + m && a < F.a1 - m && b > F.b0 + m && b < F.b1 - m) return !(hitOB(lv, x, y) || hitDOB(lv, x, y));
    for (var i = 0; i < DOORS.length; i++) { var d = DOORS[i]; if (d.fl !== fi) continue; if (d.w === 'f' && b < F.b0 + m && a > d.s0 + 0.15 && a < d.s1 - 0.15) return true; if (d.w === 'r' && a > F.a1 - m && b > d.s0 + 0.15 && b < d.s1 - 0.15) return true; }
    return false;
  }
  function hitDOB(lv, x, y) { var L = DOB[lv]; for (var i = 0; i < L.length; i++) { var o = L[i], dx = x - o.x, dy = y - o.y; if (dx * dx + dy * dy < o.r * o.r) return true; } return false; }
  function deckCheck(a, b, x, y) {      // デッキ・バーベキュー・外の階段 → {z, ok} か null
    var i, st;
    for (i = 0; i < OUTST.length; i++) { st = OUTST[i]; var lo = Math.min(st.top, st.end), hi = Math.max(st.top, st.end), s = st.ax === 'b' ? a : b, t = st.ax === 'b' ? b : a; if (s > st.s0 && s < st.s1 && t >= lo && t <= hi) return { z: stairZ(st, a, b), ok: s > st.s0 + 0.12 && s < st.s1 - 0.12 }; }
    var D = DECK;
    if (a >= -2.5 && a <= 13.5 && b >= -11.8 && b <= -7.8) {
      if (b > FL[0].b0 - 0.05 && !(a > 3.35 && a < 5.25)) return { z: Z[0], ok: false };
      if (a < -2.2 && !(b > D.s2[0] + 0.12 && b < D.s2[1] - 0.12)) return { z: Z[0], ok: false };
      return { z: Z[0], ok: !hitOB(0, x, y) && !hitDOB(0, x, y) };
    }
    if (inPoly(D.pro, a, b)) {
      var ok = a < 18.2 && !(b > -1.4 && a < 16.0) && !(a > 16.0 && b > -3.6 && Math.hypot(a - 16.0, b + 3.6) > 2.2) && !(b < -11.5 && a > 16.5) && !(a < FL[0].a1 + 0.25 && b > -11.8);
      return { z: Z[0], ok: ok && !hitOB(0, x, y) && !hitDOB(0, x, y) };
    }
    if (a >= -2.5 && a <= 16.5 && b >= -12.4 && b < -11.8) return { z: (Z[0] + ZLOW) / 2, ok: !hitOB(0, x, y) };
    if (inPoly(BBQ.poly, a, b)) {
      var P2 = BBQ.poly, bad = false;
      for (i = 1; i < P2.length; i++) { if (i === 6) continue; if (segDist(a, b, P2[i - 1], P2[i]) < 0.28) { if (i === 5 && a > BBQ.st[0] + 0.1 && a < BBQ.st[1] - 0.1) continue; if (i === 1 && a < 18.6) continue; bad = true; } }
      return { z: ZLOW, ok: !bad && !hitOB(0, x, y) && !hitDOB(0, x, y) };
    }
    if (inPoly(D.lo, a, b)) {
      var edge = b < curveB(a) + 0.28 && !(a > D.s1[0] + 0.12 && a < D.s1[1] - 0.12) && a < 15.0;
      return { z: ZLOW, ok: !edge && a > -4.25 && !hitOB(0, x, y) && !hitDOB(0, x, y) };
    }
    return null;
  }
  function coreCands(a, b, out) {
    var C = CORE, b1 = C.b0 + 0.15, bl = b1 + C.run, i;
    if (a < C.a0 + WT || a > C.a1 - WT || b > C.b1 - WT) { for (i = 0; i < 4; i++) out.push({ z: Z[i], ok: false }); return; }
    if (b < b1) { for (i = 0; i < 4; i++) out.push({ z: Z[i], ok: i < 3 || (a > C.fb[0] + 0.1 && a < C.fb[1] - 0.05) }); return; }
    if (b >= bl) { for (i = 0; i < 3; i++) out.push({ z: Z[i] + FH / 2, ok: true }); return; }
    if (a > -0.12 && a < 0.12) { for (i = 0; i < 4; i++) out.push({ z: Z[i], ok: false }); return; }
    var t = clamp((b - b1) / C.run, 0, 1);
    for (i = 0; i < 3; i++) out.push(a > 0 ? { z: Z[i] + t * FH / 2, ok: a < C.fa[1] - 0.05 } : { z: Z[i] + FH / 2 + (1 - t) * FH / 2, ok: a > C.fb[0] + 0.05 });
  }
  function where(x, y, g) {
    if (!S.ok) return null;
    var dx = x - K.x, dy = y - K.y; if (dx * dx + dy * dy > 45 * 45) return null;
    if (g !== undefined && g !== null && g < Z[0] - 8) return null;
    var c = [], q0 = inv(FR[0], x, y), inFoot = false;
    if (q0.a > CORE.a0 && q0.a < CORE.a1 && q0.b > CORE.b0 && q0.b < CORE.b1) { coreCands(q0.a, q0.b, c); inFoot = true; }
    else {
      if (inRect(FL[0], q0.a, q0.b)) { inFoot = true; c.push({ z: Z[0], ok: roomCheck(0, q0.a, q0.b, 0, x, y) }); }
      else { var dk = deckCheck(q0.a, q0.b, x, y); if (dk) { c.push(dk); inFoot = true; } }
      var q1 = inv(FR[1], x, y);
      if (inRect(FL[1], q1.a, q1.b)) c.push({ z: Z[1], ok: roomCheck(1, q1.a, q1.b, 1, x, y) });
      else if (inRect(FL[0], q0.a, q0.b)) { var F0 = FL[0], edge = q0.a < F0.a0 + 0.32 || q0.a > F0.a1 - 0.32 || q0.b < F0.b0 + 0.32 || q0.b > F0.b1 - 0.32; c.push({ z: Z[1], ok: !edge && !hitOB(1, x, y) && !hitDOB(1, x, y) }); }
      var q2 = inv(FR[2], x, y);
      if (inRect(FL[2], q2.a, q2.b)) { c.push({ z: Z[2], ok: roomCheck(2, q2.a, q2.b, 2, x, y) }); var F3 = FL[3], e3 = q2.a < F3.a0 + 0.3 || q2.a > F3.a1 - 0.3 || q2.b < F3.b0 + 0.2 || q2.b > F3.b1 - 0.3; c.push({ z: Z[3], ok: !e3 && !hitOB(3, x, y) && !hitDOB(3, x, y) }); }
    }
    if (!c.length) return null;
    var best = null, bd = 1e9;
    if (g === undefined || g === null) { c.forEach(function (o) { if (o.z < bd) { bd = o.z; best = o; } }); return best; }
    c.forEach(function (o) { var d = Math.abs(o.z - g); if (d <= 1.45 && d < bd) { bd = d; best = o; } });
    if (best) return best;
    return inFoot ? { z: null, ok: false, foot: true } : null;
  }
  // ================= 階段の 行き先えらび(2026-12-26 ノブさん「階段を登ろうとした時に 2階・3階・屋上という いつものを出して、そこまで自動で」) =================
  //   階段の口に 入ると 画面が出る(出た口で とじたら、いちど はなれるまで 出ない)。えらぶと 折り返し階段を 自動で 上り下りする。
  //   歩いて上がりたい人は「じぶんで歩く」。とちゅうで「とまる」も できる。
  var KD = { ui: null, ride: null, shown: false, zone: false, auto: false };
  var KD_T = ['受付・ホワイトボード・デッキへ', '社員の机・会議・テラス', '休憩の部屋・ピンボール', '島を見わたす・伝言板'];
  function kdFloor(pos) {               // 階段の口(階段の前と 上がりぶち)に いれば 階の番号
    var q = inv(FR[0], pos.x, pos.y), C = CORE; if (q.a < C.a0 - 0.2 || q.a > C.a1 + 0.2 || q.b < C.b0 - 1.5 || q.b > C.b0 + 0.75) return null;
    for (var i = 0; i < 4; i++) if (Math.abs(pos.g - Z[i]) < 0.6) return { i: i, on: q.b > C.b0 - 0.45 };
    return null;
  }
  function kdUI() {
    if (KD.ui) return KD.ui;
    var st = el('style'); st.textContent = '#kdPanel{position:absolute;left:50%;transform:translateX(-50%);top:max(112px,calc(env(safe-area-inset-top) + 104px));width:min(92vw,340px);max-height:calc(100% - 130px);overflow:auto;z-index:31;background:rgba(32,22,14,.94);border:2px solid #c99a52;border-radius:16px;color:#f6ecd4;padding:10px 10px 12px;box-sizing:border-box}' +
      '#kdPanel h3{margin:2px 6px 8px;font-size:16px;color:#f0d9a0}#kdPanel button{font-family:inherit}#kdPanel .fl{display:block;width:100%;text-align:left;margin:6px 0;padding:11px 14px;min-height:52px;border-radius:12px;border:1px solid #6a4a30;background:#3a2818;color:#f6ecd4;font-size:14px;box-sizing:border-box}' +
      '#kdPanel .fl b{color:#f0d9a0;font-size:18px;margin-right:8px}#kdPanel .fl small{display:block;color:#d8c4a8;font-size:12.5px;margin-top:2px}#kdPanel .fl[disabled]{border-color:#f0d9a0;background:#5a4026;opacity:1}' +
      '#kdPanel .x{display:block;width:100%;border:0;background:transparent;color:#d8c4a8;font-size:13.5px;text-decoration:underline;padding:10px 0 4px}' +
      '#kdHud{position:absolute;left:50%;transform:translateX(-50%);top:max(64px,calc(env(safe-area-inset-top) + 56px));z-index:31;display:flex;align-items:center;gap:12px;background:rgba(32,22,14,.86);border:1px solid #c99a52;border-radius:999px;color:#f6ecd4;padding:6px 8px 6px 18px;font-size:15px;font-weight:700;white-space:nowrap}' +
      '#kdHud button{border:0;border-radius:999px;background:#c99a52;color:#2a1a10;font-weight:700;font-size:14px;min-height:40px;padding:0 16px;font-family:inherit}#kdPanel[hidden],#kdHud[hidden]{display:none}body.photo #kdPanel{display:none}';
    document.head.appendChild(st);
    var p = el('div', 'kdPanel'), h = el('div', 'kdHud'), t = el('span'), b = el('button'); p.hidden = true; h.hidden = true; b.type = 'button'; b.textContent = 'とまる'; b.onclick = function () { kdStop(false); };
    h.appendChild(t); h.appendChild(b); document.body.appendChild(p); document.body.appendChild(h);
    KD.ui = { p: p, h: h, t: t }; return KD.ui;
  }
  function kdOpen(i) {
    var u = kdUI(), k, h = '<h3>🪜 階段 ─ どこへ行きますか?</h3>';
    for (k = 3; k >= 0; k--) h += '<button type="button" class="fl" data-i="' + k + '"' + (k === i ? ' disabled' : '') + '><b>' + (k === i ? '' : (k > i ? '▲ ' : '▼ ')) + FL[k].name + '</b>' + (k === i ? 'いまここ' : '') + '<small>' + KD_T[k] + '</small></button>';
    u.p.innerHTML = h + '<button type="button" class="x">じぶんで歩く(とじる)</button>'; u.p.hidden = false; KD.shown = true; KD.at = i;
    u.p.querySelector('.x').onclick = function () { u.p.hidden = true; };
    Array.prototype.forEach.call(u.p.querySelectorAll('.fl'), function (b) { b.onclick = function () { kdGo(+b.getAttribute('data-i')); }; });
  }
  function kdGo(to) {
    var pos = H.getPos(), z = kdFloor(pos); if (!z || KD.ride || z.i === to) return;
    var C = CORE, b1 = C.b0 + 0.15, bl = b1 + C.run, ar = 0.72, al = -0.72, i = z.i, up = to > i, L = [], q = inv(FR[0], pos.x, pos.y);
    function pt(a, b, zz) { L.push([a, b, zz]); }
    pt(q.a, q.b, Z[i]);
    while (i !== to) {                  // 上り: 右の段 → 奥の踊り場 → 左の段。下りは その逆
      var A = up ? ar : al, B = up ? al : ar, zm = up ? Z[i] + FH / 2 : Z[i] - FH / 2, ze = up ? Z[i] + FH : Z[i] - FH;
      pt(A, b1 - 0.1, Z[i]); pt(A, b1, Z[i]); pt(A, bl, zm); pt(A, bl + 0.75, zm); pt(B, bl + 0.75, zm); pt(B, bl, zm); pt(B, b1, ze); pt(B, b1 - 0.1, ze);
      i += up ? 1 : -1;
    }
    pt(al, C.b0 - 0.7, Z[to]);          // 階段の口から 1歩 出た所まで(屋上は 小屋の戸の外)
    var S2 = [0], k; for (k = 1; k < L.length; k++) S2.push(S2[k - 1] + Math.hypot(L[k][0] - L[k - 1][0], L[k][1] - L[k - 1][1]));
    KD.ride = { L: L, S: S2, s: 0, v: 0, end: S2[S2.length - 1], to: to, g: pos.g };
    var u = kdUI(); u.p.hidden = true; u.t.textContent = (up ? '▲ ' : '▼ ') + FL[to].name + 'へ'; u.h.hidden = false; closeSheet(); endTalk();
  }
  function kdAt(r, s) {
    var S2 = r.S, k = 1; s = clamp(s, 0, r.end); while (k < S2.length - 1 && S2[k] < s) k++;
    var d = S2[k] - S2[k - 1], t = d > 1e-6 ? (s - S2[k - 1]) / d : 1, a = r.L[k - 1], b = r.L[k];
    return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function kdStop(done) {
    var r = KD.ride; if (!r) return; KD.ride = null; KD.shown = true; kdUI().h.hidden = true;
    if (H.hint) H.hint(done ? FL[r.to].name + ' ・ ' + KD_T[r.to] : 'とまりました。じぶんで 歩けます');
  }
  function kdTick(dt, pos, walkV) {
    var r = KD.ride;
    if (r) {
      if (!walkV) { KD.ride = null; kdUI().h.hidden = true; return; }
      r.v = Math.min(3.4, r.v + dt * 5, Math.sqrt(2 * 4 * (r.end - r.s)) + 0.4); r.s = Math.min(r.end, r.s + r.v * dt);
      var q = kdAt(r, r.s), n = kdAt(r, r.s + 0.75), p = P(FR[0], q[0], q[1], 0), m = P(FR[0], n[0], n[1], 0), dx = m[0] - p[0], dy = m[1] - p[1];
      if (r.to < 3 && r.end - r.s < 0.9) { m = P(FR[0], q[0] + 1, q[1] - 0.75, 0); dx = m[0] - p[0]; dy = m[1] - p[1]; }      // 着く前に 部屋の中のほうを向く(壁の前で 止まらない)
      r.g = q[2]; H.setPos(p[0], p[1], q[2]);
      if (H.look && Math.hypot(dx, dy) > 0.12) H.look(pos.yaw + wrapA(Math.atan2(-dx, dy) - pos.yaw) * Math.min(1, dt * 6), 0);
      if (r.s >= r.end - 1e-3) kdStop(true);
      return;
    }
    var z = walkV ? kdFloor(pos) : null, u = KD.ui, busy = TALK || OV || document.getElementById('ksSheet') || document.body.classList.contains('photo') || document.body.classList.contains('hito-talk');
    if (!z) { KD.shown = false; if (u && !u.p.hidden) u.p.hidden = true; return; }      // はなれた → とじる・つぎは また出す
    if (u && !u.p.hidden && KD.at !== z.i) { u.p.hidden = true; }
    if (z.on && !KD.shown && !busy) kdOpen(z.i);
  }

  function walk(x, y, g) { if (KD.ride) return false; var w = where(x, y, g); if (!w) return null; if (w.ok && blockStaff(x, y, w.z)) return false; return w.ok; }
  function ground(x, y, g) { if (KD.ride) return KD.ride.g; var w = where(x, y, g); if (!w || w.z === null) return null; return w.z; }
  function blockStaff(x, y, z) {
    var cur = H.getPos ? H.getPos() : null;
    for (var i = 0; i < STAFF.length; i++) { var p = STAFF[i]; if (!p.root.visible || p.path || Math.abs(p.z - z) > 1.2) continue; var d = Math.hypot(x - p.x, y - p.y); if (d < 0.36 && (!cur || d < Math.hypot(cur.x - p.x, cur.y - p.y) - 0.001)) return true; }
    return false;
  }
  function noTree(x, y) {
    if (!CFG || !CFG['建物']) return false;
    if (!K) { var B0 = CFG['建物'], C = B0['中心'] || [88, -517]; if (Math.hypot(x - C[0], y - C[1]) > 40) return false; return Math.hypot(x - C[0], y - C[1]) < 30; }
    var q = inv(FR[0], x, y); return q.a > -8 && q.a < 31 && q.b > -24 && q.b < 6;
  }

  // ================= 右下の小さい地図 =================
  var MINI = null;
  function drawMini(ctx, toPx, w) {
    if (!S.ok) return;
    var W = ctx.canvas.width, Hh = ctx.canvas.height;
    if (!MINI || MINI.w !== W || MINI.h !== Hh) {
      var c = canvas(W, Hh), g = c.getContext('2d'), f0 = FR[0];
      function poly(pts, fi, fill) { g.beginPath(); pts.forEach(function (q, i) { var p = P(FR[fi], q[0], q[1], 0), s = toPx(p[0], p[1]); if (i) g.lineTo(s[0], s[1]); else g.moveTo(s[0], s[1]); }); g.closePath(); g.fillStyle = fill; g.fill(); }
      poly(DECK.lo, 0, '#d9b07a'); poly(DECK.up, 0, '#d9b07a'); poly(DECK.pro, 0, '#d9b07a'); poly(BBQ.poly, 0, '#d9b07a');
      var F = FL[0]; poly([[F.a0, F.b0], [F.a1, F.b0], [F.a1, F.b1], [F.a0, F.b1]], 0, '#5b3a29');
      var cp = toPx(P(f0, 6, -3, 0)[0], P(f0, 6, -3, 0)[1]);
      g.beginPath(); g.arc(cp[0], cp[1], 7, 0, Math.PI * 2); g.fillStyle = '#ff2e88'; g.fill(); g.lineWidth = 1.5; g.strokeStyle = '#fff'; g.stroke();
      g.fillStyle = '#fff'; g.font = '900 9px ' + FONTL; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('R', cp[0], cp[1] + 0.5);
      MINI = { w: W, h: Hh, c: c };
    }
    ctx.drawImage(MINI.c, 0, 0);
  }

  // ================= 夜・毎コマ =================
  var NIGHT = 0;
  function applyNight(n) {
    NIGHT = n; U.night.value = n; U.inside.value = 0.3 + 0.3 * n;
    if (MAT.glass) MAT.glass.emissiveIntensity = 0.5 * n;
    if (MAT.sign) MAT.sign.emissiveIntensity = 0.18 + 1.1 * n;
    if (MAT.msg) MAT.msg.emissiveIntensity = 0.25 + 0.5 * n;
    STAFF.forEach(function (p) { p.mat.emissiveIntensity = 0.9 * n; });
    if (DECOR.group) DECOR.group.traverse(function (o) { if (o.material && o.material.emissiveMap) o.material.emissiveIntensity = 0.12 + 0.5 * n; });
  }
  var lodT = 0, boardT = 0, pinT = 0, dataT = 0, lastIma = '', lastKaz = '';
  function tick(dt, tt) {
    if (!S.ok) return;
    dt = Math.min(dt || 0.016, 0.1);
    var cp = H.camera.position, cx = cp.x, cy = -cp.z, dd = Math.hypot(cx - K.x, cy - K.y);
    if ((++lodT % 6) === 0) { near.visible = dd < 140 && cp.y < Z[0] + 160 && !S.hide; far.visible = !S.hide; if (DECOR.group) DECOR.group.visible = dd < 170 && !S.hide; }
    dataT += dt; if (dataT > 300) { dataT = 0; refresh(); }
    schedTick(dt);
    if (!near.visible) { hideBtn(); return; }
    if (SCR.tex) SCR.tex.offset.y = (SCR.tex.offset.y + dt * 0.035) % 1;
    // 火・炭・けむり
    var fl = 1 + 0.18 * Math.sin(tt * 11.3) + 0.12 * Math.sin(tt * 23.1 + 1.3);
    if (FIRE) { FIRE.scale.set(1, fl, 1); FIRE.material.opacity = 0.75 + 0.2 * Math.sin(tt * 17); }
    if (COAL) { var k = 0.75 + 0.25 * Math.sin(tt * 3.1) * Math.sin(tt * 1.7); COAL.material.color.setRGB(k + 0.25 * NIGHT, k * 0.8 + 0.15 * NIGHT, k * 0.7); }
    if (SMOKE && dd < 70) { var ps = SMOKE.geometry.attributes.position.array, gp = P(FR[0], 22.45, -12.35, 0), ag = SMOKE.userData.age; for (var i = 0; i < ag.length; i++) { ag[i] += dt; if (ag[i] > 4) ag[i] -= 4; var a = ag[i]; ps[i * 3] = gp[0] + Math.sin(i * 2.3 + a) * 0.2 * a; ps[i * 3 + 1] = ZLOW + 3.4 + a * 0.8; ps[i * 3 + 2] = -(gp[1] + Math.cos(i * 1.7) * 0.15 * a + a * 0.25); } SMOKE.geometry.attributes.position.needsUpdate = true; SMOKE.visible = true; } else if (SMOKE) SMOKE.visible = false;
    // 人
    var pos = H.getPos ? H.getPos() : { x: cx, y: cy, g: cp.y - 1.6, view: 'sky' }, walkV = pos.view === 'walk';
    var ladderOn = false;
    STAFF.forEach(function (p) {
      if (!p.root.visible) return;
      var far2 = Math.hypot(cx - p.x, cy - p.y) > 55; p.body.visible = !far2 && !SATSUEI;      // 遠い人は描かない(歩く計算だけ続ける)
      if (far2 || SATSUEI) p.bub.visible = false;
      updStaff(p, dt, tt, pos, far2); if (p.onLadder && !far2) { ladderOn = true; LADDER.position.set(p.x, p.z, -p.y); LADDER.rotation.y = p.yaw; }
    });
    if (LADDER) LADDER.visible = ladderOn;
    // ピンボール: 近づくと 台が明るく光って デモが動く
    var fp = P(FR[2], PIN.a, PIN.b - 0.15, 0), dp = Math.hypot(pos.x - fp[0], pos.y - fp[1]), onF3 = Math.abs(pos.g - Z[2]) < 1.2, nearPin = walkV && onF3 && dp < 2.1;
    PINS.glow += ((nearPin ? 1 : 0.25) - PINS.glow) * Math.min(1, dt * 4);
    if (RING) { RING.material.opacity = 0.25 + 0.35 * PINS.glow + 0.15 * Math.sin(tt * 4); var rs = 1 + 0.08 * Math.sin(tt * 4); RING.scale.set(rs, rs, rs); }
    if (PINTOP) PINTOP.material.color.setScalar(0.55 + 0.45 * PINS.glow);
    pinT += dt; if (onF3 && dp < 14 && pinT > (nearPin ? 0.1 : 0.4)) { pinT = 0; drawPinTop(tt); }
    boardT += dt; if (boardT > 60) { boardT = 0; drawBoard(); }
    // 話す・ボタン
    if (TALK && (!walkV || Math.hypot(pos.x - TALK.x, pos.y - TALK.y) > 5)) endTalk();
    kdTick(dt, pos, walkV);
    chooseAct(pos, walkV, nearPin, dp);
  }
  function updStaff(p, dt, tt, pos, farAway) {
    var U2 = p.U, pose = 'stand', s = p.at;
    p.onLadder = false;
    if (p.path) {
      var tg = p.path[p.pi], dx = tg[0] - p.x, dy = tg[1] - p.y, dist = Math.hypot(dx, dy), step = 1.3 * dt;
      if (p.sit > 0.05) { p.sit = Math.max(0, p.sit - dt * 3); }
      else if (dist <= step) { p.x = tg[0]; p.y = tg[1]; p.z = tg[2]; p.lv = tg[3]; p.pi++; if (p.pi >= p.path.length) { p.path = null; if (s) { p.x = s.x; p.y = s.y; p.z = s.z; p.lv = s.lv; } } }
      else { var k = step / dist; p.x += dx * k; p.y += dy * k; p.z += (tg[2] - p.z) * k; var want = Math.atan2(dx, -dy); p.yaw += wrapA(want - p.yaw) * Math.min(1, dt * 8); }
      pose = p.path ? 'walk' : (s ? s.pose : 'stand');
    } else if (s) {
      pose = s.pose; p.yaw += wrapA(s.yaw - p.yaw) * Math.min(1, dt * 5);
      if (p.spot === 'DECO') { p.decoT -= dt; if (p.decoT < 0) { p.deco++; var ns = spotPos(DECOS[p.deco % DECOS.length]); goTo(p, ns); p.decoT = 9 + (p.idx % 4) * 2; } }
    }
    var sitT = (!p.path && s && isSit(pose)) ? 1 : 0; if (!p.path) p.sit += (sitT - p.sit) * Math.min(1, dt * 4);
    if (farAway) { p.root.position.set(p.x, p.z, -p.y); return; }
    // こちらを見る・会釈
    var dxp = pos.x - p.x, dyp = pos.y - p.y, dpl = Math.hypot(dxp, dyp), same = Math.abs(pos.g - p.z) < 2.2, close = pos.view === 'walk' && same && dpl < 3.4;
    if (close && !p.bowed) { p.bow = 1; p.bowed = true; } if (dpl > 6) p.bowed = false;
    if (p.bow > 0) p.bow = Math.max(0, p.bow - dt * 1.4);
    var yaw = p.yaw;
    if ((close || TALK === p) && p.sit < 0.3 && !p.path) { var face = Math.atan2(dxp, -dyp); p.look = (p.look || 0) + (wrapA(face - p.yaw) - (p.look || 0)) * Math.min(1, dt * 5); } else p.look = (p.look || 0) * Math.max(0, 1 - dt * 3);
    yaw += p.look || 0;
    // 腕・足の動き
    var aL = 0.05, oL = 0.06, aR = 0.05, oR = 0.06, sw = 0, cup = 0, tool = 0, ph = p.ph, lift = 0, tilt = 0;
    if (pose === 'walk') { sw = Math.sin(tt * 8 + ph) * 0.45; aL = -sw * 0.8; aR = sw * 0.8; }
    else if (pose === 'type' || pose === 'piano') { var sp = pose === 'piano' ? 18 : 13; aL = 1.2 + 0.06 * Math.sin(tt * sp + ph); aR = 1.2 + 0.06 * Math.sin(tt * sp + ph + 2); oL = oR = 0.12; }
    else if (pose === 'meet') { aL = 0.5 + 0.3 * Math.sin(tt * 1.3 + ph); aR = 0.6 + 0.9 * Math.max(0, Math.sin(tt * 0.7 + ph * 2)); oR = 0.15 + 0.2 * Math.max(0, Math.sin(tt * 0.7 + ph * 2)); }
    else if (pose === 'stand_meet') { aR = 1.5 + 0.15 * Math.sin(tt * 2 + ph); oR = 0.45; aL = 0.2; }
    else if (pose === 'recline') { aL = aR = 0.35; oL = oR = 0.3; tilt = s.tilt; }
    else if (pose === 'lounge') { aL = aR = 2.7; oL = oR = 0.7; tilt = s.tilt; }
    else if (pose === 'tea' || pose === 'stand_cup') { cup = 1; var sip = Math.max(0, Math.sin(tt * 0.6 + ph)); aR = 0.9 + 0.75 * Math.pow(sip, 4); aL = pose === 'tea' ? 0.7 : 0.1; oR = 0.15; }
    else if (pose === 'game') { aL = aR = 0.95 + 0.08 * Math.sin(tt * 3 + ph); var win = Math.sin(tt * 0.35 + ph) > 0.93; if (win) { aL = aR = 2.9; oL = oR = 0.5; } }
    else if (pose === 'work') { aL = 0.9 + 0.15 * Math.sin(tt * 2.3 + ph); aR = 0.9 + 0.2 * Math.sin(tt * 3.1 + ph + 1); oL = oR = 0.15; }
    else if (pose === 'pinball') { aL = 1.0 + (Math.sin(tt * 9 + ph) > 0.7 ? 0.12 : 0); aR = 1.0 + (Math.sin(tt * 7.3 + ph + 1) > 0.7 ? 0.12 : 0); oL = oR = 0.28; }
    else if (pose === 'recep') { aL = aR = 0.45; oL = oR = -0.12; if (dpl < 7 && same && Math.sin(tt * 0.8 + ph) > 0.4) { aR = 2.6; oR = 0.35 + 0.15 * Math.sin(tt * 10); } }
    else if (pose === 'deco') { tool = 1; lift = 0.55; p.onLadder = true; aR = 2.2 + 0.45 * Math.sin(tt * 2.6 + ph); oR = 0.12; aL = 0.5; }
    if (p.path && p.spot === 'DECO') tool = 1;
    if (p.waveT > 0) { p.waveT -= dt; aR = 2.7; oR = 0.4 + 0.2 * Math.sin(tt * 12); }
    U2.arm.value.set(aL, oL, aR, oR); U2.leg.value.x = p.sit; U2.leg.value.y = sw; U2.tool.value.set(cup, tool, 0, 0);
    var br = Math.sin(tt * 2.1 + ph);
    p.body.scale.set(1 - 0.006 * br, 1 + 0.016 * br, 1 - 0.006 * br);
    p.body.rotation.x = tilt * p.sit + (p.sit > 0.5 ? 0.1 : 0.32) * Math.sin(p.bow * Math.PI);
    p.root.position.set(p.x, p.z + lift + (p.path ? Math.abs(Math.sin(tt * 8 + ph)) * 0.03 : 0), -p.y); p.root.rotation.y = yaw;
    // 吹き出し
    var bo = (pos.view === 'walk' || dpl < 30) && same && dpl < 14 && TALK !== p ? Math.min(1, (14 - dpl) / 4, Math.max(0, (dpl - 2.6) / 1.4)) : 0;
    var fwk = Math.max(0, Math.min(1, ((window.OBRA_FWK === undefined ? 1 : window.OBRA_FWK) - 0.3) / 0.7));           // 花火の最中は 小さく・うすく(花火の手前で重ならない)
    p.bub.scale.set(1.25 * (0.55 + 0.45 * fwk), 1.25 * 150 / 384 * (0.55 + 0.45 * fwk), 1);
    p.bub.visible = bo > 0.02 && !SATSUEI; p.bub.material.opacity = bo * (0.5 + 0.5 * fwk); p.bub.position.y = p.top + 0.52 - 0.2 * p.sit + lift * 0 + 0.04 * Math.sin(tt * 2 + ph);
  }
  function hideBtn() { if (UI && !UI.btn.hidden) { UI.btn.hidden = true; } ACT = null; }
  function chooseAct(pos, walkV, nearPin, dp) {
    if (!UI) return;
    var mn = document.getElementById('menu'), it = document.getElementById('intro'), kb = document.getElementById('kojiBtn'), hb = document.getElementById('hitoBtn');
    var blocked = !walkV || TALK || OV || KD.ride || (KD.ui && !KD.ui.p.hidden) || document.getElementById('ksSheet') || document.body.classList.contains('photo') || document.body.classList.contains('hito-talk') || document.body.classList.contains('koji-talk') || (mn && !mn.hidden) || (it && !it.hidden);
    var best = null;
    function cand(d, label, go, cls) { if (!best || d < best.d) best = { d: d, label: label, go: go, cls: cls || '' }; }
    if (!blocked) {
      var kz = kdFloor(pos); if (kz) cand(0.6, '🪜 階段で ほかの階へ', function () { kdOpen(kz.i); });
      if (nearPin) cand(dp - 1.5, '▶ 遊ぶ', openPinball, 'play');
      if (Math.abs(pos.g - Z[0]) < 1.2) {
        var m = MSG.front ? Math.hypot(pos.x - MSG.front[0], pos.y - MSG.front[1]) : 99; if (m < 3.2) cand(m, '✏️ 伝言板を見る・書く', msgSheet);
        var bp = P(FR[0], -0.4, -5.3, 0), db = Math.hypot(pos.x - bp[0], pos.y - bp[1]); if (db < 3.6) cand(db + 0.3, '📋 いまの様子を見る', boardSheet);
      }
      STAFF.forEach(function (p) { if (!p.root.visible) return; var d = Math.hypot(pos.x - p.x, pos.y - p.y); if (d < 3.0 && Math.abs(pos.g - p.z) < 1.6) cand(d, '💬 ' + (p.d['呼び名'] || p.d['名前'] + 'さん') + 'に話しかける', function () { startTalk(p); }); });
    }
    if (best && ((kb && !kb.hidden) || (hb && !hb.hidden)) && best.d > 2.0) best = null;     // 工事・島の人のボタンが出ているときは 近い時だけ
    ACT = best;
    var show = !!best;
    if (show) { if (UI.btn.textContent !== best.label) UI.btn.textContent = best.label; UI.btn.className = 'glass' + (best.cls ? ' ' + best.cls : ''); }
    if (UI.btn.hidden === show) UI.btn.hidden = !show;
  }
  function refresh() {
    getJSON('kaisha_ima.json', true).then(function (j) { var s = JSON.stringify(j); if (s !== lastIma) { lastIma = s; IMA = j; applyIma(); drawScore(); } }).catch(function () {});
    getJSON('kaisha_kazari.json', true).then(function (j) { var s = JSON.stringify(j); if (s !== lastKaz) { lastKaz = s; KAZ = j; buildDecor(); } }).catch(function () {});
  }

  // ================= 島に差しこむ =================
  if (OFF) return;
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: '会社 ROUGEX TREE',
    build: function (host) { H = host; THREE = host.THREE; if (CFG && !built) buildAll(); },
    night: function (n) { applyNight(n); },
    tick: tick, walk: walk, ground: ground, noTree: noTree, mini: drawMini,
    info: function () { return { ok: S.ok, tri: Math.round(S.tri), ms: S.ms, staff: STAFF.length, decor: DECOR.ok }; }
  });
  // 確かめ用(自動チェック・写真の係が使う)
  window.OBRA_kaisha = {
    S: S, info: function () { return { ok: S.ok, tri: Math.round(S.tri), ms: S.ms, Z: Z, ZLOW: ZLOW, K: K, parts: S.parts, decor: DECOR.ok, skip: DECOR.skip, theme: DECOR.theme, staff: STAFF.length }; },
    staff: function () { return STAFF.map(function (p) { return { id: p.id, state: p.state, spot: p.spot, x: Math.round(p.x * 100) / 100, y: Math.round(p.y * 100) / 100, z: Math.round(p.z * 100) / 100, lv: p.lv, walking: !!p.path, visible: p.root.visible, sit: Math.round(p.sit * 100) / 100, say: p.say }; }); },
    setIma: function (j, instant) { S.manual = true; IMA = j; lastIma = JSON.stringify(j); if (instant) S.placed = false; applyIma(); drawScore(); },
    lookAt: function (fi, a, b, lv, fi2, a2, b2, pitch, dz) { var p = P(FR[fi], a, b, 0), q = P(FR[fi2], a2, b2, 0); __obra.at(p[0], p[1], Math.atan2(-(q[0] - p[0]), q[1] - p[1]), pitch || 0, Z[lv] + (dz || 0)); return null; },
    lookXY: function (fi, a, b, lv, x, y, pitch) { var p = P(FR[fi], a, b, 0); __obra.at(p[0], p[1], Math.atan2(-(x - p[0]), y - p[1]), pitch || 0, Z[lv]); return null; }, setKazari: function (j) { KAZ = j; lastKaz = JSON.stringify(j); buildDecor(); },
    where: function (x, y, g) { return where(x, y, g); }, P: function (fi, a, b) { return P(FR[fi], a, b, 0); }, Z: function () { return Z; }, spot: function (id) { return SP[id] ? spotPos(id) : null; },
    goto: function (fi, a, b, lv, yawDeg, pitch) { var p = P(FR[fi], a, b, 0); __obra.at(p[0], p[1], (yawDeg || 0) * Math.PI / 180, pitch || 0, Z[lv]); return p; },
    face: function (fi, da, db) { return -dirYaw(FR[fi], da, db) + Math.PI; },
    pinball: openPinball, closePinball: closePinball, record: recordScore, scores: function () { return scoreTop(3); }, act: function () { return ACT ? ACT.label : null; },
    kaidan: function () { return { open: !!(KD.ui && !KD.ui.p.hidden), ride: KD.ride ? KD.ride.to : null }; }, kaidanGo: kdGo,
    boardSheet: boardSheet, msgSheet: msgSheet, closeSheet: closeSheet, talk: function (id) { STAFF.forEach(function (p) { if (p.id === id) startTalk(p); }); }, talking: function () { return TALK ? TALK.id : null; },
    noTree: noTree, decor: function () { return DECOR.list; }, frames: function () { return FR; },
    putAt: function (id, sid) { if (!SP[sid]) return false; STAFF.forEach(function (p) { if (p.id === id) { p.root.visible = true; placeAt(p, spotPos(sid)); p.spot = sid; } }); return true; }
  };
})();
