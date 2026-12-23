/* オブラ・エテルナ 京都の町並み(細かい版)
   2026-11-26 夜5 ノブさん「京都の町並みを、今できる限りの情報と技術力で細かく。家の中にも入れて、中も細部まで。測るのがメイン。
     重くなってもいいけど、軽くするしくみも入れて。石だたみなどは画像を使っていい」
   お手本: 産寧坂・二年坂(石段の坂・町家・八坂の塔)、祇園の花見小路(紅殻格子・犬矢来・すだれ)。
   ・町家: 千本格子(一本ずつの棒)・格子戸・犬矢来・駒寄せ・ばったり床几・のれん・看板・提灯・一文字瓦のひさし・
           厨子二階の虫籠窓・総二階の格子窓とすだれ・卯建・銅の雨どい・鍾馗さん・瓦を一枚ずつ盛り上げた大屋根と棟
   ・家の中: 通り庭(土間)・おくどさん・井戸・火袋(吹き抜け)と天窓の光・畳(京間)・ふすま・欄間・床の間(掛け軸・生け花)・
           違い棚・箱階段・2階・縁側・坪庭(灯籠・つくばい・もみじ)・お店の品物
   軽くするしくみ(測るため、画面の「計測」で数字が見える):
     ・区画(となりあう家 6 けん)ごとに「細かい形」と「あっさりの形」。近い区画だけ細かい形を作り、遠くなったら捨てる
     ・家の中は、いちばん近い家(6 けんまで)だけ作る。ほかの家の入口は暗い幕でふさぐ
     ・格子の棒・垂木・品物など同じ形は「1つの形を たくさん置く」(インスタンス)
     ・石・瓦・木・土壁の細かさは 写真の模様(Google Flow で作った)と、そこから作った でこぼこの画像で出す
   座標: データ x=東 y=北 → three.js (x, 高さ, -y)。家ごとの向き: u=道にそった向き、v=表から奥へ、z=床からの高さ */
(function () {
  'use strict';
  window.OBRA_kyoto = { build: function (host, K) {
    var THREE = host.THREE, scene = host.scene, hTerr = host.hTerrain, W = host.W, camera = host.camera, renderer = host.renderer;
    var SURF = K.SURF, BLOCK = K.BLOCK, NIGHT = K.NIGHT, FZ = window.OBRA_kyotoFuzei;
    var TAU = Math.PI * 2;
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    var HOUSES = (W.kyoto || []).map(function (h, i) { var F = new Fr(h); F.id = i; return F; });
    var KW = (window.OBRA_SEKKEI.kyoto || {})['道の幅'] || { '表通り': 6.0, '脇道': 4.6 };
    var LANES = [{ pts: W.kyLane, w: KW['表通り'], main: true }].concat((W.kySide || []).map(function (p) { return { pts: p, w: KW['脇道'], main: false }; }));
    var STAT = { near: 0, chunks: 0, inner: 0, tris: 0 };
    // ---- 道の高さ(2026-11-27 ノブさん「歩く道は平らに。坂は上り下りの向きだけ」) ----
    // 道の真ん中の高さを、道にそってなめらかにする。横の向きは まったく平ら
    function laneAt(L, sg) {
      for (var i = 1; i < L.pts.length; i++) if (sg <= L.acc[i] + 1e-6 || i === L.pts.length - 1) { var t = clamp((sg - L.acc[i - 1]) / ((L.acc[i] - L.acc[i - 1]) || 1), 0, 1), a = L.pts[i - 1], b = L.pts[i]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t)]; }
    }
    function profAt(L, sg) { var f = clamp(sg / L.len, 0, 1) * L.n, i = Math.floor(f), t = f - i; return i >= L.n ? L.prof[L.n] : lerp(L.prof[i], L.prof[i + 1], t); }
    LANES.forEach(function (L) {
      var P = L.pts, acc = [0];
      for (var i = 1; i < P.length; i++) acc.push(acc[i - 1] + Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]));
      L.acc = acc; L.len = acc[acc.length - 1]; L.n = Math.max(2, Math.ceil(L.len));
      var raw = [];
      var W2 = L.w / 2 + 0.75;
      for (var k = 0; k <= L.n; k++) {          // 道の横の いちばん高い所に合わせる(低いほうを持ち上げて平らに)
        var sg = k * L.len / L.n, q = laneAt(L, sg), q2 = laneAt(L, Math.min(L.len, sg + 0.5)), dx = q2[0] - q[0], dy = q2[1] - q[1], dl = Math.hypot(dx, dy) || 1, nx = -dy / dl, ny = dx / dl, m = -1e9;
        [-1, -0.5, 0, 0.5, 1].forEach(function (t) { m = Math.max(m, hTerr(q[0] + nx * W2 * t, q[1] + ny * W2 * t)); });
        raw.push(m + 0.02);
      }
      var mx = raw.map(function (_, k) { var r = -1e9; for (var j = -3; j <= 3; j++) r = Math.max(r, raw[clamp(k + j, 0, L.n)]); return r; });
      L.prof = mx.map(function (_, k) { var sm = 0, c = 0; for (var j = -4; j <= 4; j++) { sm += mx[clamp(k + j, 0, L.n)]; c++; } return sm / c; });
      var b4 = [1e9, 1e9, -1e9, -1e9]; P.forEach(function (q) { b4[0] = Math.min(b4[0], q[0]); b4[1] = Math.min(b4[1], q[1]); b4[2] = Math.max(b4[2], q[0]); b4[3] = Math.max(b4[3], q[1]); });
      var m = L.w / 2 + 1.2; L.bb = [b4[0] - m, b4[1] - m, b4[2] + m, b4[3] + m];
    });
    function laneHL(L, x, y, extra) {
      var best = null, bd = L.w / 2 + (extra === undefined ? 0.8 : extra);
      for (var i = 1; i < L.pts.length; i++) {
        var a = L.pts[i - 1], b = L.pts[i], vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy, t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / L2, 0, 1);
        var d = Math.hypot(x - a[0] - t * vx, y - a[1] - t * vy);
        if (d <= bd) { bd = d; best = profAt(L, L.acc[i - 1] + t * Math.sqrt(L2)); }
      }
      return best;
    }
    function laneH(x, y, extra) { var r = null; for (var i = 0; i < LANES.length; i++) { var L = LANES[i]; if (x < L.bb[0] || y < L.bb[1] || x > L.bb[2] || y > L.bb[3]) continue; var h = laneHL(L, x, y, extra); if (h !== null && (r === null || h > r)) r = h; } return r; }
    LANES.forEach(function (L) { SURF.push({ bb: L.bb, h: function (x, y) { return laneHL(L, x, y, 0.8); } }); });

    // ================= 形を作る道具 =================
    function G() { this.p = []; this.n = []; this.u = []; this.c = []; this.h = null; }
    G.prototype.vert = function (P, N, uv, c) { this.p.push(P.x, P.y, P.z); this.n.push(N.x, N.y, N.z); this.u.push(uv[0], uv[1]); this.c.push(c[0], c[1], c[2]); };
    G.prototype.tri = function (A, B, C, nA, nB, nC, ua, ub, uc, col) { this.vert(A, nA, ua, col); this.vert(B, nB, ub, col); this.vert(C, nC, uc, col); };
    G.prototype.quad = function (A, B, C, D, ua, ub, uc, ud, col, N) {
      var n = N || new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(D, A)).normalize();
      this.tri(A, B, C, n, n, n, ua, ub, uc, col); this.tri(A, C, D, n, n, n, ua, uc, ud, col);
    };
    // 外向き N に合わせて、表の向きを自動でそろえる
    G.prototype.face = function (A, B, C, D, N, ua, ub, uc, ud, col) {
      var n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(D, A));
      if (n.dot(N) < 0) this.quad(A, D, C, B, ua, ud, uc, ub, col, N); else this.quad(A, B, C, D, ua, ub, uc, ud, col, N);
    };
    G.prototype.quadS = function (A, B, C, D, nA, nB, nC, nD, ua, ub, uc, ud, col) { this.tri(A, B, C, nA, nB, nC, ua, ub, uc, col); this.tri(A, C, D, nA, nC, nD, ua, uc, ud, col); };
    G.prototype.size = function () { return this.p.length / 9; };
    G.prototype.mesh = function (mat, shadow) {
      if (!this.p.length) return null;
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
      g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
      var nv = this.p.length / 3; if (this.h) { while (this.h.length < nv) this.h.push(0); g.setAttribute('aHi', new THREE.Float32BufferAttribute(this.h, 1)); this.h = null; }     // 灯りの近さ(夜に ほんのり染まる)
      g.computeBoundingSphere();
      this.p = []; this.n = []; this.u = []; this.c = []; // 2026-12-21 組み立ての材料は もう使わないので捨てる(スマホの記憶のため)
      var m = new THREE.Mesh(g, mat); m.castShadow = shadow !== false; m.receiveShadow = true; return m;
    };
    // 家の向き(u=道にそって, v=表から奥へ, z=床から上)
    function Fr(h) {
      this.h = h; this.cx = h[0]; this.cy = h[1]; this.w = h[2]; this.d = h[3]; this.rot = h[4]; this.fl = h[5];
      this.typ = h[6]; this.sty = h[7]; this.seed = h[8]; this.kind = h[9]; this.ds = h[10];
      this.c = Math.cos(this.rot); this.s = Math.sin(this.rot);
    }
    Fr.prototype.xy = function (u, v) { var vv = v - this.d / 2; return [this.cx + u * this.c - vv * this.s, this.cy + u * this.s + vv * this.c]; };
    Fr.prototype.P = function (u, v, z) { var q = this.xy(u, v); return new THREE.Vector3(q[0], this.fl + z, -q[1]); };
    Fr.prototype.N = function (nu, nv, nz) { return new THREE.Vector3(nu * this.c - nv * this.s, nz, -(nu * this.s + nv * this.c)).normalize(); };
    Fr.prototype.rect = function (u0, u1, v0, v1) { var a = this; return [a.xy(u0, v0), a.xy(u1, v0), a.xy(u1, v1), a.xy(u0, v1)]; };
    // 2026-12-23 風情: 小道のところどころを 黒塀の料亭にする(塀・門・庭があって、奥に建物)。奥の建物 = F.f2。横が道に見えている角の家 = F.ex
    var TEI = 3.4;
    (function () {
      var last = -99, hr = HOUSES, jn = 0;
      hr.forEach(function (F, i) {
        F.ex = {}; [-1, 1].forEach(function (sd) { var q = F.xy(sd * (F.w / 2 + 0.5), F.d * 0.35), q2 = F.xy(sd * (F.w / 2 + 0.5), F.d * 0.12); F.ex[sd] = !hr.some(function (E) { if (E === F || Math.abs(E.cx - F.cx) + Math.abs(E.cy - F.cy) > 40) return false; return [q, q2].some(function (w) { var dx = w[0] - E.cx, dy = w[1] - E.cy, u = dx * E.c + dy * E.s, v = -dx * E.s + dy * E.c + E.d / 2; return Math.abs(u) < E.w / 2 && v > 0 && v < E.d; }); }); });
        if ((F.ex[1] || F.ex[-1]) && F.seed % 3 === 0 && F.d > 10 && jn++ % 4 === 1) F.jz = F.ex[1] ? 1 : -1;
        if (F.kind !== 1 || F.w < 5.2 || F.d < 11.5 || i - last < 6 || F.ex[-1] || F.ex[1]) return;
        last = i; F.tei = true; var c = F.xy(0, F.d / 2 + TEI / 2);
        F.f2 = new Fr([c[0], c[1], F.w, F.d - TEI, F.rot, F.fl, F.seed % 3 ? 0 : 3, F.seed % 4 ? 1 : 0, F.seed + 5, 1, F.ds]); F.f2.id = i; F.f2.oku = true; F.f2.ex = {};
      });
    })();
    // 箱。no の中の文字の面は作らない: t=上 b=下 f=表(v0) k=奥(v1) L=(u0) R=(u1)。us = 模様1枚の大きさ(m)
    function lbox(g, F, u0, u1, v0, v1, z0, z1, col, o) {
      o = o || {}; var us = o.us || 1, no = o.no || '', zb = o.zb || 0;
      function P(u, v, z) { return F.P(u, v, z); }
      if (no.indexOf('t') < 0) g.face(P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1), F.N(0, 0, 1), [u0 / us, v0 / us], [u1 / us, v0 / us], [u1 / us, v1 / us], [u0 / us, v1 / us], o.top || col);
      if (no.indexOf('b') < 0 && o.bot) g.face(P(u0, v0, z0), P(u1, v0, z0), P(u1, v1, z0), P(u0, v1, z0), F.N(0, 0, -1), [0, 0], [1, 0], [1, 1], [0, 1], col);
      if (no.indexOf('f') < 0) g.face(P(u0, v0, z0), P(u1, v0, z0), P(u1, v0, z1), P(u0, v0, z1), F.N(0, -1, 0), [u0 / us, (z0 - zb) / us], [u1 / us, (z0 - zb) / us], [u1 / us, (z1 - zb) / us], [u0 / us, (z1 - zb) / us], o.front || col);
      if (no.indexOf('k') < 0) g.face(P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1), F.N(0, 1, 0), [u0 / us, (z0 - zb) / us], [u1 / us, (z0 - zb) / us], [u1 / us, (z1 - zb) / us], [u0 / us, (z1 - zb) / us], col);
      if (no.indexOf('L') < 0) g.face(P(u0, v0, z0), P(u0, v1, z0), P(u0, v1, z1), P(u0, v0, z1), F.N(-1, 0, 0), [v0 / us, (z0 - zb) / us], [v1 / us, (z0 - zb) / us], [v1 / us, (z1 - zb) / us], [v0 / us, (z1 - zb) / us], col);
      if (no.indexOf('R') < 0) g.face(P(u1, v0, z0), P(u1, v1, z0), P(u1, v1, z1), P(u1, v0, z1), F.N(1, 0, 0), [v0 / us, (z0 - zb) / us], [v1 / us, (z0 - zb) / us], [v1 / us, (z1 - zb) / us], [v0 / us, (z1 - zb) / us], col);
    }
    // 壁の1枚(向き N の面)。v 一定の面(表・奥)
    function wallV(g, F, u0, u1, v, z0, z1, nv, col, us) {
      us = us || 2;
      g.face(F.P(u0, v, z0), F.P(u1, v, z0), F.P(u1, v, z1), F.P(u0, v, z1), F.N(0, nv, 0), [u0 / us, z0 / us], [u1 / us, z0 / us], [u1 / us, z1 / us], [u0 / us, z1 / us], col);
    }
    function wallU(g, F, u, v0, v1, z0, z1, nu, col, us) {
      us = us || 2;
      g.face(F.P(u, v0, z0), F.P(u, v1, z0), F.P(u, v1, z1), F.P(u, v0, z1), F.N(nu, 0, 0), [v0 / us, z0 / us], [v1 / us, z0 / us], [v1 / us, z1 / us], [v0 / us, z1 / us], col);
    }
    // 床・天井(z 一定)
    function flat(g, F, u0, u1, v0, v1, z, up, col, us, rotUV) {
      us = us || 1;
      var A = F.P(u0, v0, z), B = F.P(u1, v0, z), C = F.P(u1, v1, z), D = F.P(u0, v1, z);
      var ua = [u0 / us, v0 / us], ub = [u1 / us, v0 / us], uc = [u1 / us, v1 / us], ud = [u0 / us, v1 / us];
      if (rotUV === 'mat') { ua = [0, 0]; ub = [1, 0]; uc = [1, 1]; ud = [0, 1]; }
      if (rotUV === 'matR') { ua = [0, 0]; ub = [0, 1]; uc = [1, 1]; ud = [1, 0]; }
      g.face(A, B, C, D, F.N(0, 0, up ? 1 : -1), ua, ub, uc, ud, col);
    }
    // 穴のあいた壁(v 一定)。holes = [[u0,u1,z0,z1], …]
    function wallHoles(g, F, u0, u1, v, z0, z1, nv, holes, col, us) {
      var zs = [z0, z1]; holes.forEach(function (h) { zs.push(h[2], h[3]); });
      zs = zs.filter(function (z) { return z >= z0 && z <= z1; }).sort(function (a, b) { return a - b; });
      for (var i = 1; i < zs.length; i++) {
        var za = zs[i - 1], zb = zs[i]; if (zb - za < 1e-4) continue;
        var zm = (za + zb) / 2, cuts = holes.filter(function (h) { return h[2] <= zm && h[3] >= zm; }).sort(function (a, b) { return a[0] - b[0]; });
        var cu = u0;
        cuts.forEach(function (h) { if (h[0] > cu) wallV(g, F, cu, h[0], v, za, zb, nv, col, us); cu = Math.max(cu, h[1]); });
        if (u1 > cu) wallV(g, F, cu, u1, v, za, zb, nv, col, us);
      }
    }
    // 同じ形をたくさん置く(インスタンス)
    var _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(), _m = new THREE.Matrix4(), _cc = new THREE.Color();
    function IC(geo, mat, shadow) { this.geo = geo; this.mat = mat; this.ms = []; this.cs = []; this.shadow = shadow !== false; }
    // 家の向きで (u,v,z) を中心に、大きさ (su: 道にそって, sv: 奥へ, sz: 上へ)。yaw = 家の向きからのひねり、tilt = 前へのかたむき
    IC.prototype.add = function (F, u, v, z, su, sv, sz, col, yaw, tilt, roll) {
      _e.set(tilt || 0, F.rot + (yaw || 0), roll || 0, 'YXZ'); _q.setFromEuler(_e); _s.set(su, sz, sv);
      var m = new THREE.Matrix4(); m.compose(F.P(u, v, z), _q, _s); this.ms.push(m); this.cs.push(col || null); return this.ms.length - 1;
    };
    IC.prototype.addW = function (pos, rotY, su, sv, sz, col, tilt) {   // 世界の位置で
      _e.set(tilt || 0, rotY, 0, 'YXZ'); _q.setFromEuler(_e); _s.set(su, sz, sv);
      var m = new THREE.Matrix4(); m.compose(pos, _q, _s); this.ms.push(m); this.cs.push(col || null); return this.ms.length - 1;
    };
    IC.prototype.mesh = function () {
      if (!this.ms.length) return null;
      var im = new THREE.InstancedMesh(this.geo, this.mat, this.ms.length), any = false;
      for (var i = 0; i < this.ms.length; i++) { im.setMatrixAt(i, this.ms[i]); if (this.cs[i]) any = true; }
      for (i = 0; i < this.ms.length; i++) { var c = this.cs[i] || [1, 1, 1]; _cc.setRGB(c[0], c[1], c[2]); im.setColorAt(i, _cc); }      // r128: 同じ材料で色あり/なしが混ざるとこわれるので、いつも色をつける
      im.instanceColor.needsUpdate = true;
      im.castShadow = this.shadow; im.receiveShadow = true; im.computeBoundingSphere(); im.frustumCulled = true; this.im = im; return im;   // 2026-11-30 総点検: 画面・影の外は描かない(包む球は 作ったときの形で。あとで部品を隠しても 球は そのまま)
    };
    function unitBox() { var g = new THREE.BoxGeometry(1, 1, 1); return g; }
    function unitCyl(seg, top) { var g = new THREE.CylinderGeometry(top === undefined ? 0.5 : top, 0.5, 1, seg || 8); return g; }
    var GEO = { box: unitBox(), cyl6: unitCyl(6), cyl8: unitCyl(8), cyl12: unitCyl(12), cone8: new THREE.ConeGeometry(0.5, 1, 8), sph: new THREE.SphereGeometry(0.5, 10, 8), ico: new THREE.IcosahedronGeometry(0.5, 1) };
    GEO.bowl = new THREE.CylinderGeometry(0.5, 0.3, 1, 10, 1, false);
    GEO.kasa = (function () { var g = new THREE.LatheGeometry([new THREE.Vector2(0.5, -0.5), new THREE.Vector2(0.485, -0.46), new THREE.Vector2(0.36, -0.12), new THREE.Vector2(0.2, 0.2), new THREE.Vector2(0.02, 0.5)], 24); return g; })();      // 野点傘
    GEO.lantern = (function () { var g = new THREE.SphereGeometry(0.5, 12, 10); g.scale(1, 1.3, 1); return g; })();

    // 色(線形)。模様の上にかける色
    function C(r, g, b) { return [r, g, b]; }
    var WHITE = C(1, 1, 1), WOOD = C(1, 1, 1), WOODD = C(0.62, 0.6, 0.58), WOODL = C(1.25, 1.12, 1.0), WOODR = C(1.15, 0.6, 0.45);
    var SHIRO = C(0.97, 0.96, 0.93), JURAKU = C(0.92, 0.78, 0.6), BENGARA = C(0.62, 0.22, 0.14), NEZUMI = C(0.6, 0.58, 0.55), KURO = C(0.22, 0.21, 0.21), KITSUNE = C(0.85, 0.62, 0.38);
    var STONE = C(1, 1, 1), STONED = C(0.78, 0.77, 0.75);
    function lin(hx, k) { var c = new THREE.Color(hx); c.convertSRGBToLinear(); k = k || 1; return [c.r * k, c.g * k, c.b * k]; }

    // ================= 模様(画像) =================
    var maxA = renderer && renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4;
    var loader = new THREE.TextureLoader();
    function img(name, isColor) {
      var t = loader.load('kyoto/' + name); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxA; if (isColor) t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    function cvs(w, h, draw, rep, isColor) {
      var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
      var t = new THREE.CanvasTexture(c); if (rep !== false) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxA; if (isColor !== false) t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    var T = {
      stone: img('ishidatami.jpg', 1), stoneN: img('ishidatami_n.jpg'),
      tile: img('kawara.jpg', 1), tileN: img('kawara_n.jpg'),
      wood: img('wood.jpg', 1), woodN: img('wood_n.jpg'),
      plaster: img('plaster.jpg', 1), plasterN: img('plaster_n.jpg'),
      tatami: img('tatami.jpg', 1), tatamiN: img('tatami_n.jpg'),
      hinoki: img('hinoki.jpg', 1), hinokiN: img('hinoki_n.jpg'),
      tataki: img('tataki.jpg', 1), tatakiN: img('tataki_n.jpg'),
      ishigaki: img('ishigaki.jpg', 1), ishigakiN: img('ishigaki_n.jpg'),
      moss: img('moss.jpg', 1), mossN: img('moss_n.jpg'),
      fusuma: img('fusuma.jpg', 1), scroll: img('scroll.jpg', 1)
    };
    T.fusuma.wrapS = T.fusuma.wrapT = THREE.ClampToEdgeWrapping; T.scroll.wrapS = T.scroll.wrapT = THREE.ClampToEdgeWrapping;
    // 障子(組子): 1枚 = 横 0.5m × 縦 0.6m(2×2 マス)
    T.shoji = cvs(256, 256, function (g, w, h) {
      g.fillStyle = '#f4efe2'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 1400; i++) { g.fillStyle = 'rgba(160,140,110,' + (Math.random() * 0.06) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 1 + Math.random() * 6, 1); }
      g.fillStyle = '#7a5f45'; [0, w / 2].forEach(function (x) { g.fillRect(x, 0, 5, h); }); [0, h / 2].forEach(function (y) { g.fillRect(0, y, w, 5); });
      g.fillStyle = 'rgba(255,255,255,0.35)'; [0, w / 2].forEach(function (x) { g.fillRect(x + 1, 0, 1, h); });
    });
    // 犬矢来の竹(すき間は抜ける): 1枚 = 横 0.6m × 曲がりにそって 1.2m
    T.bamboo = cvs(256, 512, function (g, w, h) {
      g.clearRect(0, 0, w, h);
      var n = 16, sw = w / n;
      for (var i = 0; i < n; i++) {
        var x = i * sw, gr = g.createLinearGradient(x, 0, x + sw, 0), tone = 0.85 + Math.random() * 0.25;
        gr.addColorStop(0, 'rgb(' + (92 * tone | 0) + ',' + (66 * tone | 0) + ',' + (34 * tone | 0) + ')');
        gr.addColorStop(0.45, 'rgb(' + (170 * tone | 0) + ',' + (132 * tone | 0) + ',' + (78 * tone | 0) + ')');
        gr.addColorStop(1, 'rgb(' + (80 * tone | 0) + ',' + (58 * tone | 0) + ',' + (30 * tone | 0) + ')');
        g.fillStyle = gr; g.fillRect(x + 1.5, 0, sw - 3, h);
        g.fillStyle = 'rgba(40,26,12,0.55)'; for (var k = 0; k < 3; k++) g.fillRect(x + 1.5, (k * 0.31 + 0.12 + (i % 2) * 0.08) * h, sw - 3, 3);
      }
      g.fillStyle = '#1d140c'; [0.1, 0.5, 0.86].forEach(function (y) { g.fillRect(0, y * h, w, 7); g.fillStyle = '#3a2a1a'; g.fillRect(0, y * h + 2, w, 2); g.fillStyle = '#1d140c'; });
    });
    // すだれ: 1枚 = 1m × 1m(横の細い葦。少しすける)
    T.sudare = cvs(256, 256, function (g, w, h) {
      g.clearRect(0, 0, w, h);
      for (var y = 0; y < h; y += 3) { var t = 0.8 + Math.random() * 0.3; g.fillStyle = 'rgba(' + (178 * t | 0) + ',' + (142 * t | 0) + ',' + (88 * t | 0) + ',0.92)'; g.fillRect(0, y, w, 2); }
      g.fillStyle = '#4a2a18'; [0.16, 0.5, 0.84].forEach(function (x) { g.fillRect(x * w - 2, 0, 4, h); });
      g.fillStyle = '#3a2416'; g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6);
    });
    // 欄間(透かし彫り): 波と雲
    T.ranma = cvs(512, 128, function (g, w, h) {
      g.fillStyle = '#6a4a30'; g.fillRect(0, 0, w, h);
      g.globalCompositeOperation = 'destination-out';
      for (var i = 0; i < 9; i++) { var x = 30 + i * 56; g.beginPath(); g.arc(x, h * 0.62, 20, Math.PI, 0); g.arc(x + 14, h * 0.62, 6, 0, Math.PI, true); g.fill(); }
      for (i = 0; i < 6; i++) { g.beginPath(); g.ellipse(60 + i * 80, h * 0.26, 26, 9, 0, 0, TAU); g.fill(); }
      g.globalCompositeOperation = 'source-over'; g.strokeStyle = '#3e2a1a'; g.lineWidth = 8; g.strokeRect(0, 0, w, h);
    }, false);
    // のれん 8 種(1024×512 に 4×2)。字は たて書き
    var KD = (window.OBRA_SEKKEI || {}).kyoto;   // 設計図(sekkeizu/machi/kyoto.json)
    if (!KD) throw new Error('京都の設計図(kyoto.json)がありません');
    var NOREN = KD['のれん'].slice(0, 8).map(function (o) { return [o['地の色'], o['字の色'], o['字']]; });
    T.noren = cvs(1024, 512, function (g) {
      NOREN.forEach(function (n, i) {
        var x = (i % 4) * 256, y = Math.floor(i / 4) * 256;
        g.fillStyle = n[0]; g.fillRect(x, y, 256, 256);
        for (var k = 0; k < 900; k++) { g.fillStyle = 'rgba(255,255,255,' + Math.random() * 0.03 + ')'; g.fillRect(x + Math.random() * 256, y + Math.random() * 256, 1, 2 + Math.random() * 6); }
        g.strokeStyle = n[1]; g.lineWidth = 4; g.beginPath(); g.arc(x + 128, y + 30, 19, 0, TAU); g.stroke();
        g.fillStyle = n[1]; [[0, -7], [-7, 5], [7, 5]].forEach(function (q) { g.beginPath(); g.arc(x + 128 + q[0], y + 30 + q[1], 4.8, 0, TAU); g.fill(); });
        var ch = n[2].split(''), step = Math.min(72, 176 / ch.length);
        g.font = '600 ' + Math.round(step * 0.94) + 'px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        ch.forEach(function (c, k) { g.fillText(c, x + 128, y + 66 + (176 - step * ch.length) / 2 + step * k + step / 2); });
      });
    });
    var KANBAN = KD['看板'].slice(0, 8);
    T.kanban = cvs(1024, 512, function (g) {
      KANBAN.forEach(function (t, i) {
        var x = (i % 2) * 512, y = Math.floor(i / 2) * 128;
        var gr = g.createLinearGradient(x, y, x, y + 128); gr.addColorStop(0, '#3a2516'); gr.addColorStop(1, '#22150c'); g.fillStyle = gr; g.fillRect(x, y, 512, 128);
        for (var k = 0; k < 60; k++) { g.fillStyle = 'rgba(0,0,0,0.18)'; g.fillRect(x, y + Math.random() * 128, 512, 1); }
        g.strokeStyle = '#6b4a2a'; g.lineWidth = 8; g.strokeRect(x + 6, y + 6, 500, 116);
        g.fillStyle = '#d9b45a'; g.font = 'bold 72px "Hiragino Mincho ProN", "Yu Mincho", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, x + 256, y + 68);
      });
    });
    var MENU = KD['お品書き'].slice(0, 6);
    T.menu = cvs(512, 256, function (g, w, h) {
      g.fillStyle = '#efe6d0'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2a1a10'; g.font = 'bold 34px "Hiragino Mincho ProN", serif'; g.textAlign = 'center';
      MENU.forEach(function (m, i) { var x = w - 40 - i * 80; m.split('').forEach(function (c, k) { g.fillText(c, x, 44 + k * 38); }); });
      g.fillStyle = '#9a2a1a'; g.font = 'bold 22px serif'; g.fillText('お品書き', 64, 40);
    }, false);
    // 2026-12-23 風情: 袖看板(たて長 8 まい)・置き行灯(8 まい)・提灯(白 = 坂の名前、紅 = だんごの輪)・野点傘・店の奥の明かり
    function tategaki(g, t, cx, y0, y1, max) { var ch = t.replace(/\s/g, '').split(''), st = Math.min(max, (y1 - y0) / ch.length); g.font = '600 ' + Math.round(st * 0.92) + 'px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; ch.forEach(function (c, k) { g.fillText(c, cx, y0 + ((y1 - y0) - st * ch.length) / 2 + st * (k + 0.5)); }); }
    T.sode = cvs(1024, 360, function (g, w, h) {
      KANBAN.forEach(function (t, i) { var x = i * 128, dark = i % 3 !== 1; g.fillStyle = dark ? '#2a1a10' : '#b08a5a'; g.fillRect(x, 0, 128, h); for (var k = 0; k < 70; k++) { g.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.16 + ')'; g.fillRect(x + Math.random() * 128, 0, 1.5, h); } g.strokeStyle = dark ? '#7a5a34' : '#5a3a20'; g.lineWidth = 6; g.strokeRect(x + 6, 6, 116, h - 12); g.fillStyle = dark ? '#e2bf6a' : '#22140a'; tategaki(g, t, x + 64, 26, h - 26, 92); });
    }, false);
    T.andon = cvs(1024, 420, function (g, w, h) {
      KANBAN.forEach(function (t, i) { var x = i * 128, gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#f2dfb4'); gr.addColorStop(0.55, '#fff4d8'); gr.addColorStop(1, '#ecd2a0'); g.fillStyle = gr; g.fillRect(x, 0, 128, h); for (var k = 0; k < 160; k++) { g.fillStyle = 'rgba(150,110,60,' + Math.random() * 0.08 + ')'; g.fillRect(x + Math.random() * 128, Math.random() * h, 1 + Math.random() * 16, 1); } g.fillStyle = '#2a170c'; tategaki(g, t, x + 64, 50, h - 40, 88); g.fillStyle = '#a8241a'; g.fillRect(x + 90, h - 40, 20, 20); });
    }, false);
    function chouTex(red) { return cvs(512, 256, function (g, w, h) {
      g.fillStyle = red ? '#c8281c' : '#f6ecd6'; g.fillRect(0, 0, w, h);
      for (var s = 0; s < 2; s++) { var cx = 128 + s * 256; if (red) { g.fillStyle = '#fff2e2'; g.fillRect(0, h * 0.44, w, h * 0.035); g.fillRect(0, h * 0.525, w, h * 0.035); for (var k = 0; k < 6; k++) { g.beginPath(); g.arc(s * 256 + 21 + k * 42.7, h * 0.5, 15, 0, TAU); g.fill(); } } else { g.fillStyle = '#24140c'; tategaki(g, KD['道しるべの字'], cx, 44, h - 44, 56); } }
      for (var y = 0; y < h; y += 13) { g.fillStyle = 'rgba(60,20,0,0.28)'; g.fillRect(0, y, w, 2); g.fillStyle = 'rgba(255,255,255,0.10)'; g.fillRect(0, y + 5, w, 4); }
    }); }
    T.chou = chouTex(false); T.chouR = chouTex(true);
    T.kasa = cvs(512, 128, function (g, w, h) {
      g.fillStyle = '#a81a16'; g.fillRect(0, 0, w, h); g.fillStyle = '#f0e2cc'; g.fillRect(0, h * 0.70, w, h * 0.045); g.fillStyle = '#7e100e'; g.fillRect(0, h * 0.9, w, h * 0.1); g.fillStyle = '#5a0c0a'; g.fillRect(0, 0, w, h * 0.1);
      for (var i = 0; i < 36; i++) { var x = i * w / 36; g.fillStyle = 'rgba(40,8,4,0.55)'; g.fillRect(x, 0, 2, h); g.fillStyle = 'rgba(255,190,160,0.12)'; g.fillRect(x + 4, 0, 5, h); }
    });
    T.oku = cvs(512, 384, function (g, w, h) {                         // のれんの奥に見える 店の中(棚・障子・灯り)
      var gr = g.createRadialGradient(w * 0.5, h * 0.3, 10, w * 0.5, h * 0.4, w * 0.62); gr.addColorStop(0, '#f6cf8c'); gr.addColorStop(0.45, '#b87a3a'); gr.addColorStop(1, '#40220f'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(255,238,200,0.55)'; g.fillRect(w * 0.36, h * 0.2, w * 0.28, h * 0.5); g.strokeStyle = '#5a3418'; g.lineWidth = 4; for (var i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(w * (0.36 + i * 0.07), h * 0.2); g.lineTo(w * (0.36 + i * 0.07), h * 0.7); g.stroke(); } for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(w * 0.36, h * (0.2 + i * 0.125)); g.lineTo(w * 0.64, h * (0.2 + i * 0.125)); g.stroke(); }
      [[0.03, 0.3], [0.68, 0.97]].forEach(function (q) { for (var r = 0; r < 4; r++) { var y = h * (0.26 + r * 0.14); g.fillStyle = '#2a150a'; g.fillRect(w * q[0], y, w * (q[1] - q[0]), 6); for (var x = w * q[0] + 8; x < w * q[1] - 16; x += 20 + Math.random() * 10) { var hh = 12 + Math.random() * 20; g.fillStyle = ['#6a4426', '#d8c8a8', '#7a2a1a', '#3a4a5a', '#8a7a4a'][Math.floor(Math.random() * 5)]; g.fillRect(x, y - hh, 10 + Math.random() * 8, hh); } } });
      g.fillStyle = '#2a150a'; g.fillRect(0, h * 0.8, w, h * 0.2); g.fillStyle = '#4a2a14'; g.fillRect(0, h * 0.8, w, 8); g.fillRect(0, 0, w, h * 0.07);
    }, false);
    // 提灯の紙(縦の骨)
    T.paper = cvs(128, 128, function (g, w, h) {
      g.fillStyle = '#ffffff'; g.fillRect(0, 0, w, h);
      g.fillStyle = 'rgba(0,0,0,0.18)'; for (var y = 0; y < h; y += 8) g.fillRect(0, y, w, 2);
    });

    // ================= 材料 =================
    function std(map, nmap, o) {
      o = o || {};
      var m = new THREE.MeshStandardMaterial({ map: map || null, normalMap: nmap || null, vertexColors: o.vc !== false, roughness: o.r === undefined ? 0.88 : o.r, metalness: 0, side: o.side || THREE.FrontSide, color: o.color || 0xffffff });
      if (nmap) m.normalScale.set(o.ns || 1, o.ns || 1);
      if (o.alpha) { m.alphaTest = 0.45; }
      if (o.emis) { m.emissive = new THREE.Color(o.emis); m.emissiveIntensity = 0; NIGHT.push([m, o.ei || 0.8]); if (o.emap) m.emissiveMap = o.emap; }
      return m;
    }
    var M = {
      stone: std(T.stone, T.stoneN, { ns: 1.3, r: 0.92 }), rock: std(T.ishigaki, T.ishigakiN, { ns: 1.4, r: 0.95, side: THREE.DoubleSide }),
      tile: std(T.tile, T.tileN, { ns: 1.6, r: 0.55, side: THREE.DoubleSide }), wood: std(T.wood, T.woodN, { ns: 0.9, r: 0.8, side: THREE.DoubleSide }),
      plaster: std(T.plaster, T.plasterN, { ns: 0.7, r: 0.95, side: THREE.DoubleSide }), tatami: std(T.tatami, T.tatamiN, { ns: 0.8, r: 0.9 }),
      hinoki: std(T.hinoki, T.hinokiN, { ns: 0.6, r: 0.6 }), tataki: std(T.tataki, T.tatakiN, { ns: 1.0, r: 0.95 }),
      moss: std(T.moss, T.mossN, { ns: 1.2, r: 1 }),
      shoji: std(T.shoji, null, { side: THREE.DoubleSide, emis: 0xffc070, ei: 0.3, emap: T.shoji, r: 0.9 }),
      bamboo: std(T.bamboo, null, { side: THREE.DoubleSide, alpha: true, r: 0.7 }),
      sudare: std(T.sudare, null, { side: THREE.DoubleSide, alpha: true, r: 0.8 }),
      ranma: std(T.ranma, null, { side: THREE.DoubleSide, alpha: true, r: 0.7 }),
      noren: std(T.noren, null, { side: THREE.DoubleSide, r: 0.95 }), kanban: std(T.kanban, null, { r: 0.6 }), menu: std(T.menu, null, { r: 0.9, side: THREE.DoubleSide }),
      fusuma: std(T.fusuma, null, { r: 0.55 }), scroll: std(T.scroll, null, { r: 0.85 }),
      plain: std(null, null, { r: 0.75 }), lacq: std(null, null, { r: 0.28 }),
      glass: new THREE.MeshStandardMaterial({ color: 0x223038, roughness: 0.08, metalness: 0.6, transparent: true, opacity: 0.55 }),
      dark: new THREE.MeshStandardMaterial({ color: 0x140e0a, roughness: 1, emissive: 0xffa048, emissiveIntensity: 0 }), oku: new THREE.MeshStandardMaterial({ map: T.oku, color: 0x8a8078, roughness: 1, emissive: 0xffc890, emissiveMap: T.oku, emissiveIntensity: 0 }),
      sode: std(T.sode, null, { r: 0.65, emis: 0xff9a48, ei: 0.5, emap: T.sode }), andon: std(T.andon, null, { r: 0.9, emis: 0xff8a2c, ei: 0.5, emap: T.andon }), andonM: std(null, null, { r: 0.9, emis: 0xff8420, ei: 0.7, color: 0xe8cfa0 }), ha: FZ.leafMat(THREE), shopBack: new THREE.MeshBasicMaterial({ color: 0x3a2618 }),
      copper: new THREE.MeshStandardMaterial({ color: 0x59483a, roughness: 0.5, metalness: 0.3 }),
      bronze: new THREE.MeshStandardMaterial({ color: 0x6a5a3a, roughness: 0.4, metalness: 0.55 }),
      gold: new THREE.MeshStandardMaterial({ color: 0xc8a046, roughness: 0.35, metalness: 0.7 }),
      lamp: new THREE.MeshStandardMaterial({ map: T.paper, color: 0xffffff, emissive: 0xff8420, emissiveMap: T.paper, emissiveIntensity: 0.15, roughness: 0.9 }),
      sky: new THREE.MeshBasicMaterial({ color: 0xfff3d8 }),
      shaft: new THREE.MeshBasicMaterial({ color: 0xfff1cf, transparent: true, opacity: 0.09, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })
    };
    NIGHT.push([M.lamp, 0.55]); NIGHT.push([M.oku, 0.9]); NIGHT.push([M.dark, 0.32]);
    NIGHT.push([{ set emissiveIntensity(v) { FZ.YORU.value = v; } }, 1]);
    M.shoji.emissive.setHex(0xff8a2c);
    // 木の色: 模様の写真が とても暗いので 明るさを上げて、家ごとの色(houseExt の WOODT)で しずめる
    M.wood.color.setRGB(2.35, 2.16, 1.98);
    [[M.wood, 0.8], [M.plaster, 0.6], [M.rock, 0.8], [M.stone, 0.95], [M.tile, 0.6], [M.noren, 1.2], [M.kanban, 1.3], [M.plain, 0.8], [M.moss, 0.7], [M.bamboo, 1.3], [M.sudare, 0.8]].forEach(function (q) { FZ.hika(q[0], q[1], 0); });
    // インスタンス用(単色・模様)
    var MI = {
      bar: std(T.wood, null, { r: 0.8, vc: false }), barP: std(T.plaster, null, { r: 0.95, vc: false }), rafter: std(T.wood, null, { r: 0.85, vc: false }),
      plain: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.6 }), cloth: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.95 }),
      ceramic: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.25 }), leaf: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.8 }),
      stone: new THREE.MeshStandardMaterial({ color: 0xffffff, map: T.ishigaki, roughness: 0.95 }),
      chou: new THREE.MeshStandardMaterial({ map: T.chou, roughness: 0.85, emissive: 0xff8a2c, emissiveMap: T.chou, emissiveIntensity: 0 }), chouR: new THREE.MeshStandardMaterial({ map: T.chouR, roughness: 0.85, emissive: 0xffa050, emissiveMap: T.chouR, emissiveIntensity: 0 }),
      kasa: new THREE.MeshStandardMaterial({ map: T.kasa, roughness: 0.8, side: THREE.DoubleSide, emissive: 0xff7040, emissiveMap: T.kasa, emissiveIntensity: 0 })
    };
    NIGHT.push([MI.chou, 0.5]); NIGHT.push([MI.chouR, 1.5]); NIGHT.push([MI.kasa, 0.16]);
    MI.bar.color.setRGB(2.3, 2.0, 1.75); MI.rafter.color.setRGB(1.9, 1.7, 1.5);
    FZ.hika(MI.bar, 0.6, 0.12); FZ.hika(MI.rafter, 0.6, 0.12); FZ.hika(MI.ceramic, 1.0, 0.2); FZ.hika(MI.plain, 1.0, 0.1); FZ.hika(MI.cloth, 1.0, 0.25); FZ.hika(MI.stone, 1.0, 0.1);
    // 家の中用の写し: 夜は 部屋の灯りで あたたかく見える(形に焼いた 光と影は そのまま)
    var MN = {}, MIN = {};
    function utsusu(m, k, dim) { var c = m.clone(); if (dim) c.color.multiplyScalar(dim); return FZ.hika(c, k, 0.55); }
    ['wood', 'plaster', 'tatami', 'hinoki', 'tataki', 'moss', 'fusuma', 'scroll', 'plain', 'lacq', 'rock', 'stone', 'menu', 'noren'].forEach(function (k) { MN[k] = utsusu(M[k], 1.25, k === 'wood' ? 0.66 : 0); });
    ['bar', 'rafter', 'plain', 'cloth', 'ceramic', 'leaf', 'stone'].forEach(function (k) { MIN[k] = utsusu(MI[k], 1.1, k === 'bar' || k === 'rafter' ? 0.7 : 0); });
    var KAW = lin('#73777c'), KAWD = lin('#4b4e53'), DOZ = lin('#3a2a1e');

    // ================= 風情の道具(egakikata/kyoto_fuzei.js) =================
    var Z = FZ.setup({ THREE: THREE, K: K, KD: KD, G: G, Fr: Fr, hTerr: hTerr, profAt: profAt, lbox: lbox, wallV: wallV, wallU: wallU, flat: flat, lattice: lattice, leanRoof: leanRoof, inuyarai: inuyarai, tileSurf: tileSurf, ridge: ridge, aki: function (x, y) {      // 道でも家でもない 空き地か
        return LANES.every(function (L) { for (var i = 0; i < L.pts.length - 1; i++) { var a = L.pts[i], b = L.pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], t = clamp(((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy), 0, 1); if (Math.hypot(x - a[0] - dx * t, y - a[1] - dy * t) < L.w / 2 + 1.1) return false; } return true; }) && HOUSES.every(function (F) { var dx = x - F.cx, dy = y - F.cy; return Math.abs(dx * F.c + dy * F.s) > F.w / 2 + 0.35 || Math.abs(-dx * F.s + dy * F.c) > F.d / 2 + 0.35; });
      }, STONE: STONE, SHIRO: SHIRO, KAW: lin('#73777c'), KAWD: lin('#4b4e53'), TEI: TEI });
    // ================= 屋根 =================
    // 瓦の面: u0〜u1、軒 (vA,zA) → 棟 (vB,zB)。丸瓦の列(0.30m ごと)を形として盛り上げる(模様の列と合わせる)
    var TP = 0.30;
    function tileBump(x) {
      var d = Math.min(x, 1 - x);
      if (d < 0.17) return 0.062 * Math.sqrt(1 - (d / 0.17) * (d / 0.17));
      return -0.014 * Math.sin(Math.PI * (d - 0.17) / 0.66);
    }
    function tileSurf(g, F, u0, u1, vA, zA, vB, zB, col, per) {
      var dv = vB - vA, dz = zB - zA, Ls = Math.hypot(dv, dz), sg = dv >= 0 ? 1 : -1;
      var nv = sg * -dz / Ls, nz = sg * dv / Ls;
      per = per || 6;
      var nU = Math.max(2, Math.round((u1 - u0) / TP * per)), nS = Math.max(1, Math.ceil(Ls / 2.2));
      var rows = [];
      for (var j = 0; j <= nS; j++) {
        var row = [], s = j / nS;
        for (var i = 0; i <= nU; i++) {
          var u = lerp(u0, u1, i / nU), x = (((u + 50 * TP) / TP) % 1 + 1) % 1, b = tileBump(x);
          var db = (tileBump(x + 0.01) - tileBump(x - 0.01)) / (0.02 * TP);
          var P = F.P(u, vA + dv * s + nv * b, zA + dz * s + nz * b);
          var N = F.N(-db, nv, nz);
          row.push([P, N, [u / 3.0, s * Ls / 3.0]]);
        }
        rows.push(row);
      }
      for (j = 0; j < nS; j++) for (i = 0; i < nU; i++) {
        var a = rows[j][i], b2 = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i];
        // 外向きにそろえる
        var n0 = new THREE.Vector3().subVectors(b2[0], a[0]).cross(new THREE.Vector3().subVectors(d[0], a[0]));
        if (n0.dot(a[1]) < 0) g.quadS(a[0], d[0], c[0], b2[0], a[1], d[1], c[1], b2[1], a[2], d[2], c[2], b2[2], col);
        else g.quadS(a[0], b2[0], c[0], d[0], a[1], b2[1], c[1], d[1], a[2], b2[2], c[2], d[2], col);
      }
      // 軒先の瓦の口(丸い断面が見える)
      var lip = rows[0];
      for (i = 0; i < nU; i++) {
        var A = lip[i][0], B = lip[i + 1][0], A2 = A.clone(), B2 = B.clone(); A2.y -= 0.07; B2.y -= 0.07;
        g.face(A2, B2, B, A, F.N(0, -sg, 0), [0, 0], [0.1, 0], [0.1, 0.03], [0, 0.03], KAWD);
      }
      return { nv: nv, nz: nz };
    }
    // 棟(のし瓦の段 + 丸い冠瓦 + 両はしの鬼瓦)
    function ridge(B, F, u0, u1, v, z, layers) {
      var g = B.g.plain;
      for (var k = 0; k < layers; k++) {
        var hw = 0.2 - k * 0.025, z0 = z + k * 0.062, off = (k % 2 ? 0.012 : -0.012);
        lbox(g, F, u0, u1, v - hw + off, v + hw + off, z0, z0 + 0.06, k % 2 ? KAW : KAWD, { no: 'b' });
      }
      var zc = z + layers * 0.062, r = 0.12, seg = 8;
      for (var i = 0; i < seg; i++) {
        var a0 = Math.PI * i / seg, a1 = Math.PI * (i + 1) / seg;
        var p0 = [Math.cos(a0) * r, Math.sin(a0) * r], p1 = [Math.cos(a1) * r, Math.sin(a1) * r];
        var nm = F.N(0, Math.cos((a0 + a1) / 2), Math.sin((a0 + a1) / 2));
        g.face(F.P(u0, v + p0[0], zc + p0[1]), F.P(u1, v + p0[0], zc + p0[1]), F.P(u1, v + p1[0], zc + p1[1]), F.P(u0, v + p1[0], zc + p1[1]), nm, [0, 0], [1, 0], [1, 1], [0, 1], KAW);
      }
      [[u0, -1], [u1, 1]].forEach(function (q) {
        var uu = q[0], s = q[1];
        lbox(g, F, uu - (s > 0 ? 0.16 : 0.02), uu + (s > 0 ? 0.02 : 0.16), v - 0.22, v + 0.22, z, zc + 0.3, KAWD);
        lbox(g, F, uu - (s > 0 ? 0.2 : 0.0), uu + (s > 0 ? 0.0 : 0.2), v - 0.14, v + 0.14, zc + 0.3, zc + 0.42, KAW);
      });
    }
    // 斜めの細い棒(けらば瓦・破風など)
    function slopeBar(g, F, u0, u1, vA, zA, vB, zB, h, col) {
      g.face(F.P(u0, vA, zA + h), F.P(u1, vA, zA + h), F.P(u1, vB, zB + h), F.P(u0, vB, zB + h), F.N(0, 0, 1), [0, 0], [1, 0], [1, 1], [0, 1], col);
      g.face(F.P(u0, vA, zA), F.P(u0, vB, zB), F.P(u0, vB, zB + h), F.P(u0, vA, zA + h), F.N(-1, 0, 0), [0, 0], [1, 0], [1, 1], [0, 1], col);
      g.face(F.P(u1, vA, zA), F.P(u1, vB, zB), F.P(u1, vB, zB + h), F.P(u1, vA, zA + h), F.N(1, 0, 0), [0, 0], [1, 0], [1, 1], [0, 1], col);
    }
    // 片流れ(ひさし)。壁 (vIn,zIn) → 軒 (vOut,zOut)。垂木・腕木・鼻隠し・一文字瓦・銅の雨どい
    function leanRoof(B, F, u0, u1, vIn, zIn, vOut, zOut, o) {
      o = o || {};
      tileSurf(B.g.tile, F, u0, u1, vOut, zOut, vIn, zIn, WHITE);
      var sg = vOut < vIn ? -1 : 1, L = Math.abs(vIn - vOut), tilt = Math.atan2(zIn - zOut, L);
      lbox(B.g.plain, F, u0, u1, vOut + sg * 0.03 - 0.04, vOut + sg * 0.03 + 0.04, zOut - 0.1, zOut + 0.0, KAW);       // 一文字瓦
      lbox(B.g.copper, F, u0, u1, vIn - sg * 0.02 - 0.03, vIn - sg * 0.02 + 0.03, zIn - 0.02, zIn + 0.14, WHITE, { no: 'b' });   // 水切り
      lbox(B.g.wood, F, u0, u1, vOut - 0.03, vOut + 0.03, zOut - 0.22, zOut - 0.08, WOODD, { us: 1.2 });     // 鼻隠し
      var sa = F.P(u0, vIn, zIn - 0.13), sb = F.P(u1, vIn, zIn - 0.13), sc = F.P(u1, vOut, zOut - 0.11), sd = F.P(u0, vOut, zOut - 0.11);
      B.g.wood.face(sa, sb, sc, sd, F.N(0, 0, -1), [u0, 0], [u1, 0], [u1, L], [u0, L], WOODD);          // 軒裏の板
      for (var u = u0 + 0.18; u < u1 - 0.1; u += 0.36) B.i.rafter.add(F, u, (vIn + vOut) / 2, (zIn + zOut) / 2 - 0.17, 0.05, L, 0.07, null, 0, sg < 0 ? tilt : -tilt);
      (o.arms || []).forEach(function (u) { lbox(B.g.wood, F, u - 0.045, u + 0.045, Math.min(vIn, vOut + sg * 0.1), Math.max(vIn, vOut + sg * 0.1), zIn - 0.42, zIn - 0.28, WOOD, { us: 1.2 }); });
      if (o.gutter !== false) {
        lbox(B.g.copper, F, u0, u1, vOut + sg * 0.03, vOut + sg * 0.14, zOut - 0.24, zOut - 0.14, WHITE, { no: 't' });
        var du = o.downU === undefined ? u1 - 0.18 : o.downU;
        var vw = vIn + sg * 0.06, ze = zOut - 0.46;      // 2026-12-23 前は 道のまん中に まっすぐ立っていた
        lbox(B.g.copper, F, du - 0.035, du + 0.035, vOut + sg * 0.05, vOut + sg * 0.12, zOut - 0.3, zOut - 0.18, WHITE);
        slopeBar(B.g.copper, F, du - 0.028, du + 0.028, vOut + sg * 0.09, zOut - 0.32, vw, ze, 0.055, WHITE);
        lbox(B.g.copper, F, du - 0.028, du + 0.028, vw - 0.028, vw + 0.028, 0.02, ze + 0.05, WHITE);
        [0.7, 1.6].forEach(function (q) { lbox(B.g.copper, F, du - 0.04, du + 0.04, vw - 0.04, vw + 0.04, q, q + 0.04, WHITE); });
      }
    }

    // ================= 家の割り付け(外・中・当たり判定で同じものを使う) =================
    var SHOPNAME = function (F) { return F.seed % 8; };
    function plan(F) {
      if (F.pl) return F.pl;
      var rr = K.rnd(F.seed), w = F.w, hw = w / 2, d = F.d;
      var nb = Math.max(2, Math.round(w / 1.8)), bw = w / nb;
      var GD = d >= 11 ? 2.8 : 2.2, dm = d - GD, door = F.ds ? nb - 1 : 0, bays = [];
      for (var i = 0; i < nb; i++) {
        var k = 'lat';
        if (i === door) k = 'door';
        if ((F.typ === 1 || F.typ === 2) && (i === door || (Math.abs(i - door) === 1 && nb >= 3))) k = 'open';
        if (F.typ === 1 && k === 'lat' && rr() < 0.5) k = 'dego';
        bays.push({ u0: -hw + i * bw, u1: -hw + (i + 1) * bw, k: k });
      }
      var tu0 = F.ds ? hw - bw : -hw, tu1 = tu0 + bw, ru0 = F.ds ? -hw : -hw + bw, ru1 = ru0 + (w - bw);
      var db = bays[door], du = (db.u0 + db.u1) / 2, shop = F.typ === 1 || F.typ === 2;
      var opens = bays.filter(function (b) { return b.k === 'open'; });
      var pl = {
        rr: rr, nb: nb, bw: bw, bays: bays, door: door, dm: dm, GD: GD, tu0: tu0, tu1: tu1, ru0: ru0, ru1: ru1, du: du, shop: shop,
        dOpen: shop ? [Math.min.apply(null, opens.map(function (b) { return b.u0; })) + 0.08, Math.max.apply(null, opens.map(function (b) { return b.u1; })) - 0.08]
          : (F.ds ? [du, db.u1 - 0.08] : [db.u0 + 0.08, du]),
        zH: 2.95, zW: F.sty ? 5.85 : 4.6, pitch: 0.45, ovF: 0.95, ovB: 0.55, FZ: 0.42, Z2: 3.05,
        shopD: shop ? 3.4 : 0,
        inu: F.typ === 3 || (F.typ === 0 && rr() < 0.55), koma: F.typ === 0 && rr() < 0.3, pat: rr() < 0.5 ? 1 : 0,
        udL: !F.sty && rr() < 0.32, udR: !F.sty && rr() < 0.32, shoki: rr() < 0.2, rail: F.sty && (F.typ === 3 || rr() < 0.4),
        win: F.typ === 3 ? 1 : (rr() < 0.55 ? 0 : 1), name: F.seed % 8,
        wall2: F.typ === 3 ? BENGARA : (rr() < 0.62 ? SHIRO : (rr() < 0.5 ? JURAKU : NEZUMI)),
        wall1: F.typ === 3 ? BENGARA : SHIRO,
        stair: { u: F.ds ? hw - bw - 0.55 : -hw + bw + 0.55 }
      };
      pl.okiU = F.ds ? Math.max(-hw + 0.3, pl.dOpen[0] - 0.36) : Math.min(hw - 0.3, pl.dOpen[1] + 0.36);      // 置き行灯の場所(当たり判定と同じ)
      pl.vr = dm / 2; pl.zR = pl.zW + pl.pitch * pl.vr;
      pl.stair.v0 = Math.min(dm - 3.6, 3.7); pl.stair.v1 = pl.stair.v0 + 3.0;
      F.pl = pl; return pl;
    }
    function frontZ(F, u) { var q = F.xy(u, -1.3), h = laneH(q[0], q[1], 1.2); return h === null ? hTerr(q[0], q[1]) : h; }

    // ================= 家の外(細かい形) =================
    // 木の色(家ごと): こげ茶・古びた灰・明るい茶・黒・栗色。材料の明るさ(M.wood.color)に かける
    var WOODT = [[0.62, 0.56, 0.52], [0.8, 0.84, 0.88], [0.95, 0.82, 0.68], [0.34, 0.33, 0.34], [0.74, 0.6, 0.48], [0.62, 0.56, 0.52]];
    var HK = ['wood', 'plaster', 'rock', 'tile', 'noren', 'kanban', 'plain', 'moss', 'bamboo', 'sudare'];
    function hiFn(F) {      // 夜、灯りの近くほど明るい(戸口・店先・門の提灯。ひさしの下に たまる)
      var p = plan(F), a = p.dOpen[0], b = p.dOpen[1], gu = F.tei ? Z.teiGate(F) : 0, s = F.oku ? 0.45 : (p.shop ? 1 : (F.typ === 3 ? 0.85 : 0.5));
      return function (u, v, z) {
        if (v > (F.tei ? 0.3 : 0.6)) return z > 2.6 ? 0.02 : 0.08;
        var du = F.tei ? Math.max(0, Math.abs(u - gu) - 0.7) : Math.max(0, a - u, u - b), k = Math.exp(-du / 1.5), top = F.tei ? 2.5 : 3.0;
        return z < top ? (0.07 + s * k * 0.85) * (0.55 + 0.45 * clamp(z / 1.9, 0, 1)) : 0.05 + 0.10 * k * Math.exp(-(z - top) / 1.2);
      };
    }
    function houseExt(F, B) {
      if (F.tei) { houseExt(F.f2, B); }
      var st0 = {}, ib = B.i.bar.ms.length, ir = B.i.rafter.ms.length; HK.forEach(function (k) { st0[k] = B.g[k].p.length; });
      if (F.tei) { var zg = frontZ(F, Z.teiGate(F)); Z.tei(F, B, Math.max(0, F.fl - Math.min(zg, frontZ(F, -F.w / 2 + 0.4), frontZ(F, F.w / 2 - 0.4)))); } else houseExt0(F, B);
      var q = K.rnd(F.seed + 3), tone = 0.92 + q() * 0.12, wt = F.typ === 3 && !F.tei ? [0.72, 0.42, 0.34] : (F.tei ? [1, 1, 1] : WOODT[Math.floor(q() * WOODT.length)]);
      ['plaster', 'wood', 'rock'].forEach(function (k) { bakeRange(B.g[k], st0[k], F, function (u, v, z) { return tone * (0.74 + 0.26 * clamp((z + 0.2) / 1.9, 0, 1)) * (z > 2.6 && z < 3.2 ? 0.93 : 1); }); });
      var c = B.g.wood.c, i; for (i = st0.wood; i < c.length; i += 3) { c[i] *= wt[0]; c[i + 1] *= wt[1]; c[i + 2] *= wt[2]; }
      if (!(F.typ === 3) && !F.tei) { [[B.i.bar, ib], [B.i.rafter, ir]].forEach(function (r) { for (var k = r[1]; k < r[0].cs.length; k++) { var o = r[0].cs[k] || [1, 1, 1]; r[0].cs[k] = [o[0] * wt[0] * 1.15, o[1] * wt[1] * 1.15, o[2] * wt[2] * 1.15]; } }); }
      var fn = hiFn(F); HK.forEach(function (k) { hiRange(B.g[k], st0[k], F, fn); });
    }
    function hiRange(g, start, F, fn) {
      if (g.p.length <= start) return; if (!g.h) g.h = []; while (g.h.length < start / 3) g.h.push(0);
      for (var i = start; i < g.p.length; i += 3) { var dx = g.p[i] - F.cx, dy = -g.p[i + 2] - F.cy; g.h[i / 3] = fn(dx * F.c + dy * F.s, -dx * F.s + dy * F.c + F.d / 2, g.p[i + 1] - F.fl); }
    }
    function bakeRange(g, start, F, fn) {
      for (var i = start; i < g.p.length; i += 3) { var x = g.p[i], y = -g.p[i + 2], z = g.p[i + 1] - F.fl, dx = x - F.cx, dy = y - F.cy, k = fn(dx * F.c + dy * F.s, -dx * F.s + dy * F.c + F.d / 2, z); g.c[i] *= k; g.c[i + 1] *= k; g.c[i + 2] *= k; }
    }
    function houseExt0(F, B) {
      var p = plan(F), hw = F.w / 2, rr = K.rnd(F.seed + 7), g = B.g, I = B.i;
      var zH = p.zH, zW = p.zW, dm = p.dm;
      var latC = F.typ === 3 ? [1.25, 0.55, 0.42] : [0.95, 0.88, 0.82];
      // ---- 土台 ----
      lbox(g.rock, F, -hw, hw, -0.06, 0.24, -0.02, 0.17, STONE, { us: 1.2, no: 'b' });
      var zl = Math.min(frontZ(F, -hw + 0.4), frontZ(F, 0), frontZ(F, hw - 0.4)), drop = F.oku ? 0 : F.fl - zl;
      if (drop > 0.1) lbox(g.rock, F, -hw, hw, -0.34, -0.05, -drop - 0.3, -0.02, STONE, { us: 1.5, no: 'bk' });
      var zmin = 1e9;
      [[-hw, 0.5], [-hw, dm / 2], [-hw, F.d], [hw, 0.5], [hw, dm / 2], [hw, F.d], [0, F.d]].forEach(function (q) { var xy = F.xy(q[0], q[1]); zmin = Math.min(zmin, hTerr(xy[0], xy[1])); });
      var zs = zmin - F.fl - 0.3;
      if (zs < -0.15) {
        wallU(g.rock, F, -hw, 0, F.d, zs, 0.02, -1, STONED, 1.5); wallU(g.rock, F, hw, 0, F.d, zs, 0.02, 1, STONED, 1.5);
        wallV(g.rock, F, -hw, hw, F.d, zs, 0.02, 1, STONED, 1.5);
      }
      // 入口の石段
      var ents = p.shop ? [p.dOpen] : [p.dOpen];
      ents.forEach(function (e) {
        if (drop > 0.12) {
          var n = Math.ceil(drop / 0.17);
          for (var k = 0; k < n; k++) { var zt = -drop + (k + 1) * drop / n; lbox(g.rock, F, e[0] - 0.15, e[1] + 0.15, -0.34 - (n - k) * 0.3, -0.34 - (n - k - 1) * 0.3, -drop - 0.2, zt, STONE, { us: 1.2, no: 'b' }); }
        }
      });
      // ---- 1階: 柱・差鴨居・出桁・小壁 ----
      for (var i = 0; i <= p.nb; i++) { var u = clamp(-hw + i * p.bw, -hw + 0.07, hw - 0.07); lbox(g.wood, F, u - 0.07, u + 0.07, 0, 0.16, 0.17, zH, WOOD, { us: 1.2, no: 'b' }); }
      lbox(g.wood, F, -hw, hw, 0.0, 0.17, 2.22, 2.42, WOOD, { us: 1.2 });
      lbox(g.wood, F, -hw, hw, -0.12, 0.17, zH - 0.14, zH - 0.01, WOOD, { us: 1.2 });
      wallV(g.plaster, F, -hw, hw, 0.08, 2.42, zH - 0.14, -1, p.wall1, 2);
      // ---- 1階の柱の間 ----
      var openSpan = null;
      p.bays.forEach(function (b) {
        var u0 = b.u0 + 0.07, u1 = b.u1 - 0.07;
        if (b.k === 'lat') { lattice(F, B, u0, u1, 0.03, p, latC, true); if (p.inu) inuyarai(F, B, u0 - 0.04, u1 + 0.04); else if (p.koma) komayose(F, B, u0, u1); }
        else if (b.k === 'dego') degoshi(F, B, u0, u1, p, latC);
        else if (b.k === 'door') latticeDoor(F, B, b, p, latC);
        else if (b.k === 'open') openSpan = openSpan ? [Math.min(openSpan[0], u0), Math.max(openSpan[1], u1)] : [u0, u1];
      });
      if (openSpan) {
        noren(F, B, openSpan[0], openSpan[1], 2.2, 1.0, p.name);
        B.backs.push([F, I.back.add(F, (openSpan[0] + openSpan[1]) / 2, p.shopD + 0.3, 1.25, openSpan[1] - openSpan[0], 0.03, 2.3)]);
        lbox(g.wood, F, openSpan[0], openSpan[1], -0.02, 0.17, 0.0, 0.17, WOODD, { us: 1.2 });    // 敷居
      }
      // ---- ひさし(1階の屋根) ----
      var arms = []; for (i = 0; i <= p.nb; i++) arms.push(clamp(-hw + i * p.bw, -hw + 0.1, hw - 0.1));
      leanRoof(B, F, -hw, hw, 0.0, zH + 0.02, -1.05, zH - 0.36, { arms: arms, downU: F.ds ? -hw + 0.2 : hw - 0.2 });
      if (p.shoki) shoki(F, B, (rr() - 0.5) * F.w * 0.4, -0.5, zH - 0.17);
      // ---- 2階 ----
      if (!F.sty) zushi(F, B, p); else sou2(F, B, p, latC);
      // ---- 看板 ----
      if (p.shop || (F.typ === 0 && rr() < 0.15)) kanban(F, B, 0, F.sty ? zH + 0.32 : zH + 0.22, p.name);
      // ---- 大屋根 ----
      mainRoof(F, B, p);
      // ---- 横の壁・奥の壁・奥の庭の塀 ----
      [-1, 1].forEach(function (sd) {
        var uu = sd * hw;
        wallU(g.plaster, F, uu, 0, dm, 0.17, zW, sd, SHIRO, 2);
        g.plaster.tri(F.P(uu, 0, zW), F.P(uu, dm, zW), F.P(uu, p.vr, p.zR - 0.05), F.N(sd, 0, 0), F.N(sd, 0, 0), F.N(sd, 0, 0), [0, zW / 2], [dm / 2, zW / 2], [p.vr / 2, p.zR / 2], SHIRO);
        if (sd > 0) { var t = g.plaster.p.length; }
        wallU(g.wood, F, uu + sd * 0.02, 0.05, dm - 0.05, 0.17, 1.25, sd, [0.36, 0.31, 0.29], 1.2);                         // 焼杉の腰板
        for (var vb = 0.2; vb < dm - 0.1; vb += 0.3) I.bar.add(F, uu + sd * 0.035, vb, 0.71, 0.02, 0.035, 1.08, [0.3, 0.26, 0.24]);   // 押縁
        I.bar.add(F, uu + sd * 0.04, dm / 2, 1.28, 0.05, dm, 0.06, [0.52, 0.44, 0.38]);                                        // 見切り
        for (var vp = 0.08; vp < dm; vp += 1.82) I.bar.add(F, uu + sd * 0.022, Math.min(vp, dm - 0.08), (1.25 + zW) / 2, 0.035, 0.12, zW - 1.25, [0.72, 0.64, 0.56]);
        I.bar.add(F, uu + sd * 0.022, dm - 0.08, (1.25 + zW) / 2, 0.035, 0.12, zW - 1.25, [0.72, 0.64, 0.56]);
        [2.15, zW - 0.16].forEach(function (zb) { I.bar.add(F, uu + sd * 0.022, dm / 2, zb, 0.035, dm, 0.1, [0.66, 0.58, 0.5]); });
        I.bar.add(F, uu + sd * 0.022, dm / 2, zW + 0.08, 0.035, dm, 0.16, [0.6, 0.52, 0.45]);                                  // 妻の梁
        I.bar.add(F, uu + sd * 0.022, p.vr, (zW + p.zR) / 2 + 0.05, 0.035, 0.12, p.zR - zW - 0.25, [0.6, 0.52, 0.45]);          // 束
        [-1, 1].forEach(function (q) { var vq = p.vr + q * dm / 4, zt = p.zR - p.pitch * dm / 4; I.bar.add(F, uu + sd * 0.022, vq, (zW + zt) / 2 + 0.05, 0.035, 0.1, zt - zW - 0.2, [0.6, 0.52, 0.45]); });
        lbox(g.wood, F, uu - 0.03 + sd * 0.03, uu + 0.03 + sd * 0.03, 0, dm, zH - 0.1, zH + 0.04, WOOD, { us: 1.2, no: 'tb' });
        // 庭の塀
        wallU(g.plaster, F, uu, dm, F.d, 0.35, 2.05, sd, SHIRO, 2); wallU(g.rock, F, uu + sd * 0.01, dm, F.d, -0.3, 0.35, sd, STONE, 1.2);
        lbox(g.plain, F, uu - 0.16, uu + 0.16, dm, F.d, 2.05, 2.16, KAW);
      });
      wallV(g.plaster, F, -hw, hw, F.d, 0.35, 2.05, 1, SHIRO, 2); wallV(g.rock, F, -hw, hw, F.d + 0.01, -0.3, 0.35, 1, STONE, 1.2); lbox(g.plain, F, -hw, hw, F.d - 0.16, F.d + 0.16, 2.05, 2.16, KAW);
      wallHoles(g.plaster, F, -hw, hw, dm, 2.8, zW, 1, [[-0.5, 0.5, 3.6, 4.2]], SHIRO, 2);
      for (var up = -hw + 0.08; up < hw; up += 1.82) I.bar.add(F, up, dm + 0.022, (2.8 + zW) / 2, 0.12, 0.035, zW - 2.8, [0.72, 0.64, 0.56]);
      [2.85, zW - 0.16].forEach(function (zb) { I.bar.add(F, 0, dm + 0.022, zb, F.w, 0.035, 0.1, [0.66, 0.58, 0.5]); });
      lbox(g.wood, F, -0.56, 0.56, dm, dm + 0.06, 3.54, 3.6, WOOD); lbox(g.wood, F, -0.56, 0.56, dm, dm + 0.06, 4.2, 4.26, WOOD);
      for (var lu = -0.42; lu < 0.5; lu += 0.14) I.bar.add(F, lu, dm + 0.03, 3.9, 0.03, 0.03, 0.6, [0.55, 0.45, 0.38]);
      rooms(F); wallHoles(g.plaster, F, Math.min(p.tu0, p.tu1), Math.max(p.tu0, p.tu1), dm, 0.17, 2.8, 1, [[p.backDoor - 0.42, p.backDoor + 0.42, 0.17, 1.95]], SHIRO, 2);
      lbox(g.wood, F, p.backDoor - 0.42, p.backDoor + 0.02, dm + 0.02, dm + 0.06, 0.17, 1.95, WOODD, { us: 1.2 });
      leanRoof(B, F, p.ru0, p.ru1, dm, 2.85, dm + 1.0, 2.5, { gutter: false });
      [-1, 1].forEach(function (sd) { if (F.ex && F.ex[sd]) Z.yoko(F, B, sd, p); });
      // ---- 小物 ----
      if (!F.oku) props(F, B, p, rr);
    }
    // ---- 千本格子(一本ずつの棒)。うしろに障子 ----
    function lattice(F, B, u0, u1, v, p, latC, withShoji, z0, z1, noKoshi) {
      z0 = z0 || 0.47; z1 = z1 || 2.12;
      var g = B.g, I = B.i;
      if (!noKoshi) lbox(g.wood, F, u0, u1, v + 0.015, v + 0.06, 0.17, z0 - 0.07, WOODD, { us: 1.2 });
      lbox(g.wood, F, u0, u1, v, v + 0.07, z0 - 0.07, z0, WOOD, { us: 1.2 });
      lbox(g.wood, F, u0, u1, v, v + 0.07, z1, z1 + 0.1, WOOD, { us: 1.2 });
      var n = Math.max(3, Math.floor((u1 - u0) / 0.085)), st = (u1 - u0) / n, zk = z0 + (z1 - z0) * 0.74;
      if (p.pat) { lbox(g.wood, F, u0, u1, v + 0.01, v + 0.06, zk, zk + 0.05, WOOD); lbox(g.wood, F, u0, u1, v + 0.01, v + 0.06, zk + 0.16, zk + 0.21, WOOD); }
      for (var k = 0; k < n; k++) {
        var uc = u0 + (k + 0.5) * st;
        if (p.pat && k % 3) { I.bar.add(F, uc, v + 0.035, (z0 + zk) / 2, 0.03, 0.036, zk - z0, latC); I.bar.add(F, uc, v + 0.035, (zk + 0.21 + z1) / 2, 0.03, 0.036, z1 - zk - 0.21, latC); }
        else I.bar.add(F, uc, v + 0.035, (z0 + z1) / 2, 0.03, 0.036, z1 - z0, latC);
      }
      if (withShoji) g.shoji.face(F.P(u0, v + 0.1, z0), F.P(u1, v + 0.1, z0), F.P(u1, v + 0.1, z1), F.P(u0, v + 0.1, z1), F.N(0, -1, 0), [u0 / 0.5, z0 / 0.6], [u1 / 0.5, z0 / 0.6], [u1 / 0.5, z1 / 0.6], [u0 / 0.5, z1 / 0.6], WHITE);
    }
    // ---- 犬矢来(竹を曲げた囲い) ----
    function inuyarai(F, B, u0, u1) {
      var g = B.g.bamboo, n = 8, pts = [];
      for (var i = 0; i <= n; i++) {
        var t = i / n, a = [-0.02, 0.98], b = [-0.62, 0.86], c = [-0.64, 0.03];
        var v = (1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * b[0] + t * t * c[0], z = (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * b[1] + t * t * c[1];
        var tv = 2 * (1 - t) * (b[0] - a[0]) + 2 * t * (c[0] - b[0]), tz = 2 * (1 - t) * (b[1] - a[1]) + 2 * t * (c[1] - b[1]), L = Math.hypot(tv, tz);
        pts.push([v, z, tz / L, -tv / L]);
      }
      var acc = 0;
      for (i = 0; i < n; i++) {
        var A = pts[i], Bq = pts[i + 1], dl = Math.hypot(Bq[0] - A[0], Bq[1] - A[1]);
        var nA = F.N(0, -Math.abs(A[2]), Math.abs(A[3])), nB = F.N(0, -Math.abs(Bq[2]), Math.abs(Bq[3]));
        g.quadS(F.P(u0, A[0], A[1]), F.P(u1, A[0], A[1]), F.P(u1, Bq[0], Bq[1]), F.P(u0, Bq[0], Bq[1]), nA, nA, nB, nB, [u0 / 0.6, acc / 1.2], [u1 / 0.6, acc / 1.2], [u1 / 0.6, (acc + dl) / 1.2], [u0 / 0.6, (acc + dl) / 1.2], WHITE);
        acc += dl;
      }
      B.i.bar.add(F, (u0 + u1) / 2, -0.04, 0.99, u1 - u0, 0.04, 0.04, [0.5, 0.42, 0.32]);
    }
    function komayose(F, B, u0, u1) {
      for (var u = u0 + 0.06; u < u1; u += 0.13) B.i.bar.add(F, u, -0.42, 0.43, 0.035, 0.035, 0.86, [0.55, 0.5, 0.46]);
      B.i.bar.add(F, (u0 + u1) / 2, -0.42, 0.82, u1 - u0, 0.05, 0.05, [0.55, 0.5, 0.46]); B.i.bar.add(F, (u0 + u1) / 2, -0.42, 0.17, u1 - u0, 0.05, 0.04, [0.55, 0.5, 0.46]);
    }
    // ---- 出格子(前に出た格子) ----
    function degoshi(F, B, u0, u1, p, latC) {
      var g = B.g, vf = -0.45;
      lbox(g.wood, F, u0, u1, vf, 0.0, 0.17, 0.47, WOODD, { us: 1.2 });
      lbox(g.wood, F, u0 - 0.03, u1 + 0.03, vf - 0.06, 0.02, 2.12, 2.2, WOOD, { us: 1.2 });
      lbox(g.wood, F, u0, u0 + 0.06, vf, 0.0, 0.47, 2.12, WOOD); lbox(g.wood, F, u1 - 0.06, u1, vf, 0.0, 0.47, 2.12, WOOD);
      lattice(F, B, u0 + 0.06, u1 - 0.06, vf, p, latC, false, 0.47, 2.12, true);
      g.shoji.face(F.P(u0, 0.2, 0.47), F.P(u1, 0.2, 0.47), F.P(u1, 0.2, 2.12), F.P(u0, 0.2, 2.12), F.N(0, -1, 0), [0, 0.78], [(u1 - u0) / 0.5, 0.78], [(u1 - u0) / 0.5, 3.5], [0, 3.5], WHITE);
      [u0 + 0.03, u1 - 0.03].forEach(function (uu) { for (var v = vf + 0.08; v < -0.02; v += 0.09) B.i.bar.add(F, uu, v, 1.3, 0.04, 0.025, 1.65, latC); });
    }
    // ---- 格子戸(半分あいている) ----
    function latticeDoor(F, B, b, p, latC) {
      var g = B.g, u0 = b.u0 + 0.07, u1 = b.u1 - 0.07, o = p.dOpen;
      var ca = o[0] - u0 < 0.1 ? o[1] : u0, cb = o[0] - u0 < 0.1 ? u1 : o[0];
      lbox(g.wood, F, u0, u1, 0, 0.14, 2.12, 2.22, WOOD, { us: 1.2 });
      function leaf(a, c, v) {
        lbox(g.wood, F, a, a + 0.05, v, v + 0.045, 0.17, 2.12, WOOD); lbox(g.wood, F, c - 0.05, c, v, v + 0.045, 0.17, 2.12, WOOD);
        [[0.17, 0.24], [0.62, 0.67], [2.04, 2.12]].forEach(function (z) { lbox(g.wood, F, a + 0.05, c - 0.05, v, v + 0.045, z[0], z[1], WOOD); });
        lbox(g.wood, F, a + 0.05, c - 0.05, v + 0.015, v + 0.03, 0.24, 0.62, WOODD, { us: 1.2 });
        for (var u = a + 0.09; u < c - 0.06; u += 0.075) B.i.bar.add(F, u, v + 0.022, 1.355, 0.028, 0.035, 1.37, latC);
      }
      leaf(ca, cb, 0.03); leaf(ca + 0.04, cb + 0.04 > u1 ? u1 : cb + 0.04, 0.085);
      B.backs.push([F, B.i.back.add(F, (u0 + u1) / 2, 1.3, 1.1, u1 - u0, 0.03, 2.2)]);
      if (F.typ === 3 || (F.typ === 0 && p.rr() < 0.25)) noren(F, B, o[0], o[1], 2.1, 0.55, p.name, true);
      if (F.typ === 3 || (F.typ === 0 && p.rr() < 0.2)) {
        var lu = o[0] - u0 < 0.1 ? o[1] + 0.25 : o[0] - 0.25;
Z.chouchin(F, B, lu, -0.34, 1.98, 0.58, F.typ !== 3);
        B.i.bar.add(F, lu, -0.16, 2.3, 0.03, 0.34, 0.03, [0.3, 0.25, 0.2]);
      }
    }
    // ---- のれん(切れ目入り・字は画像) ----
    function noren(F, B, u0, u1, zTop, h, idx, crestOnly) {
      var g = B.g.noren, cx = idx % 4, cy = Math.floor(idx / 4), n = Math.max(2, Math.round((u1 - u0) / 0.42)), pw = (u1 - u0) / n, uc = (u0 + u1) / 2, hh = crestOnly ? h / 0.235 : h, ph = F.seed % 7;
      // 字は まん中の 正方形の中だけ(はしは 地の色)。布は たてのひだで ゆれる
      function UV(u, z) { return [(cx + clamp(0.5 + (u - uc) / hh, 0.03, 0.97)) / 4, 1 - (cy + clamp((zTop - z) / hh, 0.01, 0.985)) * 0.5]; }
      function vv(u, z) { var t = clamp((zTop - z) / h, 0, 1); return -0.06 + 0.022 * t * Math.sin(u * 15 + ph) + 0.012 * t * Math.sin(u * 7.3 + ph * 2) - 0.03 * t * t; }
      function sh(u) { return 0.88 + 0.12 * Math.cos(u * 15 + ph); }
      function patch(a, b, za, zb) { var m = Math.max(1, Math.round((b - a) / 0.1)); for (var k = 0; k < m; k++) { var p = a + (b - a) * k / m, q = a + (b - a) * (k + 1) / m, c = sh((p + q) / 2), e = 0.066 * Math.cos((p + q) / 2 * 15 + ph) * 5; g.face(F.P(p, vv(p, za), za), F.P(q, vv(q, za), za), F.P(q, vv(q, zb), zb), F.P(p, vv(p, zb), zb), F.N(e, -1, 0.1), UV(p, za), UV(q, za), UV(q, zb), UV(p, zb), [c, c, c]); } }
      var zj = zTop - h * 0.24; patch(u0, u1, zj, zTop);
      for (var k = 0; k < n; k++) { var a = u0 + k * pw + 0.01, b = u0 + (k + 1) * pw - 0.01, zm = zTop - h * 0.62; patch(a, b, zm, zj); patch(a, b, zTop - h, zm); }
      B.i.bar.add(F, uc, -0.07, zTop + 0.01, u1 - u0 + 0.16, 0.03, 0.03, [0.7, 0.6, 0.4]);
      for (k = 0; k <= n; k++) B.i.plain.add(F, u0 + k * pw, -0.07, zTop + 0.005, 0.03, 0.045, 0.05, [0.5, 0.48, 0.42]);
    }
    // ---- 鍾馗さん(ひさしの上の小さな像) ----
    function shoki(F, B, u, v, z) {
      var c = [0.32, 0.36, 0.34];
      B.i.plain.add(F, u, v, z + 0.04, 0.26, 0.22, 0.08, c);
      B.i.cyl.add(F, u, v, z + 0.22, 0.2, 0.18, 0.3, c);
      B.i.sph.add(F, u, v, z + 0.43, 0.13, 0.13, 0.13, c);
      B.i.plain.add(F, u + 0.08, v - 0.06, z + 0.36, 0.03, 0.03, 0.34, c, 0, 0, 0.5);
    }
    // ---- 厨子二階(低い2階・虫籠窓) ----
    function zushi(F, B, p) {
      var g = B.g, hw = F.w / 2, zc = (p.zH + 0.25 + p.zW) / 2, nm = F.w > 7.5 ? 3 : (F.w > 5.6 ? 2 : 1), ww = nm === 1 ? 1.25 : 1.0, hh = 0.5, holes = [];
      for (var k = 0; k < nm; k++) { var uc = -hw + F.w * (k + 0.5) / nm; holes.push([uc - ww / 2, uc + ww / 2, zc - hh / 2, zc + hh / 2]); }
      wallHoles(g.plaster, F, -hw, hw, 0.02, p.zH - 0.01, p.zW, -1, holes, p.wall2, 2);
      holes.forEach(function (h) {
        wallU(g.plaster, F, h[0], 0.02, 0.2, h[2], h[3], 1, p.wall2, 2); wallU(g.plaster, F, h[1], 0.02, 0.2, h[2], h[3], -1, p.wall2, 2);
        flat(g.plaster, F, h[0], h[1], 0.02, 0.2, h[2], true, p.wall2, 2); flat(g.plaster, F, h[0], h[1], 0.02, 0.2, h[3], false, p.wall2, 2);
        lbox(g.plaster, F, h[0] - 0.06, h[1] + 0.06, -0.02, 0.03, h[2] - 0.07, h[2], p.wall2, { us: 2 });
        var nbar = Math.round((h[1] - h[0]) / 0.11);
        for (var j = 0; j < nbar; j++) B.i.barP.add(F, h[0] + (j + 0.5) * (h[1] - h[0]) / nbar, 0.1, (h[2] + h[3]) / 2, 0.056, 0.056, h[3] - h[2], p.wall2);
        wallV(g.dark, F, h[0], h[1], 0.2, h[2], h[3], -1, WHITE);
      });
      lbox(g.wood, F, -hw, hw, -0.05, 0.12, p.zW - 0.18, p.zW, WOODD, { us: 1.2 });
      if (p.udL) udatsu(F, B, p, -1); if (p.udR) udatsu(F, B, p, 1);
    }
    function udatsu(F, B, p, sd) {
      var hw = F.w / 2, a = sd > 0 ? hw - 0.28 : -hw, b = a + 0.28;
      lbox(B.g.plaster, F, a, b, -0.35, 1.7, p.zH - 0.05, p.zW + 0.62, SHIRO, { us: 2, no: 'b' });
      lbox(B.g.plain, F, a - 0.07, b + 0.07, -0.45, 1.8, p.zW + 0.62, p.zW + 0.7, KAW);
      lbox(B.g.plain, F, a + 0.06, b - 0.06, -0.45, 1.8, p.zW + 0.7, p.zW + 0.8, KAWD);
    }
    // ---- 総二階(2階の格子窓・すだれ・手すり) ----
    function sou2(F, B, p, latC) {
      var g = B.g, I = B.i, hw = F.w / 2, w0 = 3.55, w1 = 5.2, zH = p.zH, zW = p.zW;
      for (var i = 0; i <= p.nb; i++) { var u = clamp(-hw + i * p.bw, -hw + 0.065, hw - 0.065); lbox(g.wood, F, u - 0.065, u + 0.065, 0, 0.15, zH, zW, WOOD, { us: 1.2, no: 'b' }); }
      lbox(g.wood, F, -hw, hw, -0.02, 0.17, zH, zH + 0.22, WOOD, { us: 1.2 });
      lbox(g.wood, F, -hw, hw, -0.01, 0.16, w0 - 0.1, w0, WOOD, { us: 1.2 });
      lbox(g.wood, F, -hw, hw, -0.01, 0.16, w1, w1 + 0.12, WOOD, { us: 1.2 });
      wallV(g.plaster, F, -hw, hw, 0.07, zH + 0.22, w0 - 0.1, -1, p.wall2, 2);
      wallV(g.plaster, F, -hw, hw, 0.07, w1 + 0.12, zW, -1, F.typ === 3 ? BENGARA : SHIRO, 2);
      p.bays.forEach(function (b, k) {
        var u0 = b.u0 + 0.065, u1 = b.u1 - 0.065;
        if (p.win === 0) lattice(F, B, u0, u1, 0.03, p, latC, true, w0, w1, true);
        else {
          wallV(g.glass, F, u0, u1, 0.12, w0, w1, -1, WHITE);
          g.shoji.face(F.P(u0, 0.2, w0), F.P(u1, 0.2, w0), F.P(u1, 0.2, w1), F.P(u0, 0.2, w1), F.N(0, -1, 0), [u0 / 0.5, 0], [u1 / 0.5, 0], [u1 / 0.5, 2.75], [u0 / 0.5, 2.75], WHITE);
          lbox(g.wood, F, (u0 + u1) / 2 - 0.025, (u0 + u1) / 2 + 0.025, 0.08, 0.14, w0, w1, WOOD);
          for (var z = w0 + 0.42; z < w1; z += 0.42) lbox(g.wood, F, u0, u1, 0.09, 0.13, z, z + 0.025, WOOD);
          var zb = w0 + 0.3 + p.rr() * 0.5;
          wallV(g.sudare, F, u0 - 0.03, u1 + 0.03, -0.07, zb, w1 + 0.06, -1, WHITE, 1);
          I.bar.add(F, (u0 + u1) / 2, -0.07, zb, u1 - u0 + 0.06, 0.03, 0.03, [0.45, 0.3, 0.2]);
        }
      });
      if (p.rail) {
        lbox(g.wood, F, -hw + 0.1, hw - 0.1, -0.46, 0.0, 3.28, 3.35, WOOD, { us: 1.2 });
        lbox(g.wood, F, -hw + 0.1, hw - 0.1, -0.44, -0.36, 3.98, 4.05, WOOD, { us: 1.2 });
        lbox(g.wood, F, -hw + 0.1, hw - 0.1, -0.43, -0.37, 3.36, 3.42, WOOD, { us: 1.2 });
        for (var u2 = -hw + 0.16; u2 < hw - 0.12; u2 += 0.11) I.bar.add(F, u2, -0.4, 3.7, 0.03, 0.03, 0.56, latC);
        [-hw + 0.13, hw - 0.13].forEach(function (uu) { lbox(g.wood, F, uu - 0.04, uu + 0.04, -0.45, -0.35, 3.28, 4.1, WOOD); });
      }
      lbox(g.wood, F, -hw, hw, -0.05, 0.12, zW - 0.18, zW, WOODD, { us: 1.2 });
    }
    // ---- 屋根の上の看板 ----
    function kanban(F, B, u, z, idx) {
      var col = idx % 2, row = Math.floor(idx / 2), a = u - 0.98, b = u + 0.98, v = -0.4;
      lbox(B.g.wood, F, a - 0.05, b + 0.05, v - 0.02, v + 0.06, z, z + 0.6, WOODD, { us: 1.2 });
      B.g.kanban.face(F.P(a, v - 0.021, z + 0.05), F.P(b, v - 0.021, z + 0.05), F.P(b, v - 0.021, z + 0.55), F.P(a, v - 0.021, z + 0.55), F.N(0, -1, 0),
        [col * 0.5, 1 - (row + 1) * 0.25], [col * 0.5 + 0.5, 1 - (row + 1) * 0.25], [col * 0.5 + 0.5, 1 - row * 0.25], [col * 0.5, 1 - row * 0.25], WHITE);
      lbox(B.g.plain, F, a - 0.12, b + 0.12, v - 0.1, v + 0.12, z + 0.6, z + 0.66, KAW);
      [a + 0.2, b - 0.2].forEach(function (uu) { B.i.bar.add(F, uu, v + 0.16, z + 0.2, 0.04, 0.3, 0.04, [0.4, 0.32, 0.25], 0, -0.6); });
    }
    // ---- 大屋根 ----
    function mainRoof(F, B, p) {
      var hw = F.w / 2, ex = 0.02, zEf = p.zW - p.pitch * p.ovF, zEb = p.zW - p.pitch * p.ovB, tilt = Math.atan(p.pitch);
      tileSurf(B.g.tile, F, -hw - ex, hw + ex, -p.ovF, zEf, p.vr, p.zR, WHITE);
      tileSurf(B.g.tile, F, -hw - ex, hw + ex, p.dm + p.ovB, zEb, p.vr, p.zR, WHITE);
      ridge(B, F, -hw - 0.05, hw + 0.05, p.vr, p.zR + 0.03, F.sty ? 5 : 4);
      lbox(B.g.plain, F, -hw, hw, -p.ovF - 0.05, -p.ovF + 0.03, zEf - 0.1, zEf, KAW);
      lbox(B.g.wood, F, -hw, hw, -p.ovF - 0.02, -p.ovF + 0.04, zEf - 0.27, zEf - 0.09, WOODD, { us: 1.2 });
      B.g.wood.face(F.P(-hw, 0, p.zW - 0.15), F.P(hw, 0, p.zW - 0.15), F.P(hw, -p.ovF, zEf - 0.12), F.P(-hw, -p.ovF, zEf - 0.12), F.N(0, 0, -1), [0, 0], [F.w, 0], [F.w, 1], [0, 1], WOODD);
      for (var u = -hw + 0.2; u < hw - 0.1; u += 0.4) B.i.rafter.add(F, u, -p.ovF / 2, (p.zW + zEf) / 2 - 0.22, 0.055, p.ovF, 0.075, null, 0, tilt);
      lbox(B.g.plain, F, -hw, hw, p.dm + p.ovB - 0.03, p.dm + p.ovB + 0.05, zEb - 0.1, zEb, KAW);
      lbox(B.g.wood, F, -hw, hw, p.dm + p.ovB - 0.04, p.dm + p.ovB + 0.02, zEb - 0.25, zEb - 0.09, WOODD, { us: 1.2 });
      B.g.wood.face(F.P(-hw, p.dm, p.zW - 0.15), F.P(hw, p.dm, p.zW - 0.15), F.P(hw, p.dm + p.ovB, zEb - 0.12), F.P(-hw, p.dm + p.ovB, zEb - 0.12), F.N(0, 0, -1), [0, 0], [F.w, 0], [F.w, 1], [0, 1], WOODD);
      [-1, 1].forEach(function (sd) {
        var uu = sd * (hw + ex);
        slopeBar(B.g.plain, F, uu - 0.07, uu + 0.07, -p.ovF, zEf + 0.03, p.vr, p.zR + 0.03, 0.09, KAW);
        slopeBar(B.g.plain, F, uu - 0.07, uu + 0.07, p.dm + p.ovB, zEb + 0.03, p.vr, p.zR + 0.03, 0.09, KAW);
      });
      // 天窓(火袋の上・奥の屋根)
      var sv0 = p.vr + 0.7, sv1 = p.vr + 1.7, a = p.tu0 + 0.3, b = p.tu1 - 0.3;
      if (b - a > 0.6 && sv1 < p.dm) {
        var z0 = p.zR - p.pitch * (sv0 - p.vr) + 0.1, z1 = p.zR - p.pitch * (sv1 - p.vr) + 0.1;
        lbox(B.g.copper, F, a - 0.06, b + 0.06, sv0 - 0.06, sv1 + 0.06, z1 - 0.05, z0 + 0.12, WHITE, { no: 'b' });
        B.g.glass.face(F.P(a, sv0, z0 + 0.13), F.P(b, sv0, z0 + 0.13), F.P(b, sv1, z1 + 0.13), F.P(a, sv1, z1 + 0.13), F.N(0, 0.4, 1), [0, 0], [1, 0], [1, 1], [0, 1], WHITE);
      }
    }
    // ---- 小物(鉢植え・提灯・床几と野点傘・ばったり床几と品物・防火バケツ・表札) ----
    function props(F, B, p, rr) {
      var I = B.i, g = B.g, hw = F.w / 2;
      // 2026-12-23 風情: 鉢植え(葉の札)・袖看板・置き行灯・提灯・ちまき・盛り塩・花入れ・草
      var q2 = K.rnd(F.seed + 77), zl0 = Math.min(frontZ(F, -hw + 0.4), frontZ(F, hw - 0.4)) - F.fl, sideU = F.ds ? -1 : 1;
      var potN = F.typ === 0 || F.typ === 3 ? 1 + Math.floor(rr() * 4) : 1 + Math.floor(rr() * 2);
      for (var k = 0; k < potN; k++) {
        var side = k % 2 ? 1 : -1, u = clamp((side > 0 ? p.dOpen[1] + 0.22 : p.dOpen[0] - 0.22) + side * Math.floor(k / 2) * 0.36, -hw + 0.2, hw - 0.2);
        if (p.inu && !(u > p.bays[p.door].u0 && u < p.bays[p.door].u1)) continue;
        Z.hachi(F, B, u, -0.3, zl0 < -0.12 ? 0.0 : 0.02, q2);
      }
      if (p.shop) { Z.sode(F, B, sideU * (hw - 0.35), 2.52, p.name); if (q2() < 0.75) Z.oki(F, B, p.okiU, -0.78, frontZ(F, p.okiU) - F.fl + 0.04, p.name); }
      if (F.typ === 3 || (F.typ === 2)) { for (var ku = -hw + 0.6; ku < hw - 0.3; ku += 1.75) if (Math.abs(ku - sideU * (hw - 0.35)) > 0.5) Z.chouchin(F, B, ku, -0.88, 2.2, 0.4, true); }
      if (F.typ !== 1 && q2() < 0.5) Z.chimaki(F, B, p.du, 2.3);
      if (F.typ === 3 || q2() < 0.18) { Z.morijio(F, B, p.dOpen[0] + 0.06, -0.12, 0.18); Z.morijio(F, B, p.dOpen[1] - 0.06, -0.12, 0.18); }
      if (!p.shop && q2() < 0.4) Z.hanaire(F, B, clamp(F.ds ? p.bays[p.door].u0 : p.bays[p.door].u1, -hw + 0.1, hw - 0.1), q2);
      for (k = 0; k < 4; k++) { var gu = -hw + 0.2 + q2() * (F.w - 0.4); if (gu > p.dOpen[0] - 0.4 && gu < p.dOpen[1] + 0.4) continue; Z.kusa(g.ha, F.P(gu, -0.5 - q2() * 0.18, frontZ(F, gu) - F.fl + 0.03), 0.26 + q2() * 0.16, 0.16 + q2() * 0.14, 3, q2() < 0.5 ? 9 : 8, q2); }
      if (F.typ === 0 && rr() < 0.3) Z.teoke(F, B, p.dOpen[F.ds ? 0 : 1] + (F.ds ? -0.36 : 0.36), -0.26, 0.17);
      if (F.typ === 0 || F.typ === 3) lbox(g.wood, F, p.dOpen[0] - 0.24, p.dOpen[0] - 0.1, -0.03, 0.0, 1.45, 1.82, WOODL, { us: 0.5 });
      var latB = p.bays.filter(function (b) { return b.k === 'lat'; });
      if (F.typ === 2 && latB.length) {     // 茶店: 緋毛氈の床几と野点傘・お品書き
        var b = latB[0], uc = (b.u0 + b.u1) / 2;
var zf = frontZ(F, uc) - F.fl + 0.03; Z.shougi(F, B, uc, -1.2, zf); Z.kasa(F, B, uc + 1.0, -1.95, zf);
        g.menu.face(F.P(uc - 1.2, -0.9, 0.1), F.P(uc - 0.7, -0.9, 0.1), F.P(uc - 0.7, -0.9, 1.0), F.P(uc - 1.2, -0.9, 1.0), F.N(0, -1, 0), [0, 0], [1, 0], [1, 1], [0, 1], WHITE);
        Z.chouchin(F, B, p.dOpen[0] - 0.2, -0.34, 1.95, 0.66, true);
      }
      if (F.typ === 1 && latB.length) {     // お店: ばったり床几に品物
        var b2 = latB[0], a = b2.u0 + 0.12, c = b2.u1 - 0.12;
        lbox(g.wood, F, a, c, -0.58, -0.04, 0.4, 0.46, WOOD, { us: 1.2 });
        [a + 0.05, c - 0.05].forEach(function (uu) { lbox(g.wood, F, uu - 0.03, uu + 0.03, -0.55, -0.49, 0.17, 0.4, WOODD); });
        for (var u2 = a + 0.12; u2 < c - 0.08; u2 += 0.2) for (var v2 = -0.48; v2 < -0.12; v2 += 0.18) {
          var cc = [[0.85, 0.82, 0.74], [0.25, 0.32, 0.5], [0.6, 0.3, 0.15], [0.3, 0.45, 0.35], [0.9, 0.9, 0.88]][Math.floor(rr() * 5)];
          if (rr() < 0.5) I.ceramic.add(F, u2, v2, 0.5, 0.15, 0.15, 0.07, cc); else I.jar.add(F, u2, v2, 0.53, 0.09, 0.09, 0.13, cc);
        }
      }
    }

    // ================= 間取り(部屋・台所・床の間・階段) =================
    function rooms(F) {
      var p = plan(F); if (p.rooms) return p;
      var hw = F.w / 2, dm = p.dm, vS = p.shopD || 0.25, vE = dm - 0.9, Lr = vE - vS, R = [];
      if (p.shopD) R = Lr > 6.4 ? [['mid', vS, vE - 3.8], ['oku', vE - 3.8, vE]] : [['oku', vS, vE]];
      else if (Lr > 8.6) R = [['front', vS, vS + 2.9], ['mid', vS + 2.9, vE - 3.82], ['oku', vE - 3.82, vE]];
      else if (Lr > 5.5) R = [['mid', vS, vE - 3.3], ['oku', vE - 3.3, vE]];
      else R = [['oku', vS, vE]];
      p.rooms = R.map(function (r) { return { k: r[0], v0: r[1], v1: r[2] }; });
      var mid = p.rooms.filter(function (r) { return r.k === 'mid'; })[0], oku = p.rooms[p.rooms.length - 1];
      p.bnd = F.ds ? p.tu0 : p.tu1;            // 部屋と通り庭のさかい
      p.dirR = F.ds ? -1 : 1;                  // さかいから部屋の方へ
      p.uo = F.ds ? hw : -hw;                  // 通り庭の外の壁
      p.ur = F.ds ? -hw : hw;                  // 部屋の外の壁
      var sv0 = Math.max(vS + 0.9, (mid ? mid.v0 : vS) + 0.15), sv1 = Math.min(sv0 + 2.9, dm - 1.05);
      if (sv1 - sv0 < 2.3) sv0 = Math.max(vS + 0.5, sv1 - 2.3);
      p.stair = { u: p.bnd + p.dirR * 0.47, v0: sv0, v1: sv1 };
      p.v2a = F.sty ? 0.3 : 1.45;
      var kv = Math.max(p.shopD + 0.6, 2.9);
      p.kit = { kam: [kv, kv + 1.5], sink: dm - kv > 5.2 ? [kv + 1.8, kv + 2.8] : null, well: dm - 0.75, jar: kv + 3.0 < dm - 1.6 ? kv + 3.1 : null };
      p.vSky = p.vr + 1.2;
      p.toko = { v0: oku.v0 + 0.05, v1: Math.min(oku.v0 + 1.95, oku.v1 - 0.6) };
      p.backDoor = p.bnd - p.dirR * 0.5;
      p.mid = mid; p.oku = oku;
      return p;
    }

    // ================= 家の中(近くの家だけ作る) =================
    // 光の焼きこみ: 表の格子・奥の庭・天窓から入る光で、色を明るく/暗く
    function lightFn(F, p) {
      var hw = F.w / 2;
      return function (u, v, z) {
        if (v > p.dm + 0.05) return 1.0;
        var L = 0.26, inT = (u - p.tu0) * (u - p.tu1) <= 0;
        if (z < p.Z2 - 0.05) {
          L += 0.55 * Math.exp(-Math.max(0, v - 0.3) / (p.shopD ? 3.0 : 2.0));
          L += 0.62 * Math.exp(-Math.max(0, p.dm - 0.9 - v) / 1.7);
          if (inT) L += 0.6 * Math.exp(-(v - p.vSky) * (v - p.vSky) / 4.5) * (0.45 + 0.55 * clamp(z / 4, 0, 1));
          L *= 0.8 + 0.2 * clamp(z / 2.4, 0, 1);
        } else {
          L += (F.sty ? 0.55 : 0.32) * Math.exp(-Math.max(0, v - 0.2) / 1.8) + 0.25 * Math.exp(-(p.dm - v) / 1.4);
          if (inT) L += 0.45 * Math.exp(-(v - p.vSky) * (v - p.vSky) / 4);
        }
        return clamp(L, 0.22, 1.05);
      };
    }
    function bakeG(g, F, fn) {
      for (var i = 0; i < g.p.length; i += 3) {
        var x = g.p[i], y = -g.p[i + 2], z = g.p[i + 1] - F.fl, dx = x - F.cx, dy = y - F.cy;
        var u = dx * F.c + dy * F.s, v = -dx * F.s + dy * F.c + F.d / 2, k = fn(u, v, z);
        g.c[i] *= k; g.c[i + 1] *= k; g.c[i + 2] *= k;
      }
    }
    var _v3 = new THREE.Vector3();
    function bakeIC(ic, F, fn) {
      for (var i = 0; i < ic.ms.length; i++) {
        _v3.setFromMatrixPosition(ic.ms[i]);
        var x = _v3.x, y = -_v3.z, z = _v3.y - F.fl, dx = x - F.cx, dy = y - F.cy;
        var k = fn(dx * F.c + dy * F.s, -dx * F.s + dy * F.c + F.d / 2, z), c = ic.cs[i] || [1, 1, 1];
        ic.cs[i] = [c[0] * k, c[1] * k, c[2] * k];
      }
    }
    // 穴のあいた床・天井(階段の穴)
    function flatHole(g, F, u0, u1, v0, v1, z, up, col, us, h) {
      if (!h || h[0] >= u1 || h[1] <= u0 || h[2] >= v1 || h[3] <= v0) { flat(g, F, u0, u1, v0, v1, z, up, col, us); return; }
      if (h[2] > v0) flat(g, F, u0, u1, v0, h[2], z, up, col, us);
      if (h[3] < v1) flat(g, F, u0, u1, h[3], v1, z, up, col, us);
      if (h[0] > u0) flat(g, F, u0, h[0], Math.max(v0, h[2]), Math.min(v1, h[3]), z, up, col, us);
      if (h[1] < u1) flat(g, F, h[1], u1, Math.max(v0, h[2]), Math.min(v1, h[3]), z, up, col, us);
    }
    // 畳(京間 0.955 × 1.91)。うしろに黒い下地 → すき間が線に見える
    function tatamiRoom(B, F, u0, u1, v0, v1, z, hole) {
      flatHole(B.g.plain, F, u0, u1, v0, v1, z - 0.004, true, lin('#2a2418'), 1, hole);
      var nc = Math.max(1, Math.round((u1 - u0) / 0.955)), mw = (u1 - u0) / nc, nr = Math.max(1, Math.round((v1 - v0) / 1.91)), ml = (v1 - v0) / nr;
      for (var i = 0; i < nc; i++) {
        var off = (i % 2) ? ml / 2 : 0, vv = v0, first = true;
        while (vv < v1 - 0.05) {
          var len = first && off ? off : ml, va = vv, vb = Math.min(v1, vv + len); first = false;
          var a = u0 + i * mw + 0.005, b = u0 + (i + 1) * mw - 0.005, c0 = va + 0.005, c1 = vb - 0.005;
          if (!(hole && a < hole[1] && b > hole[0] && c0 < hole[3] && c1 > hole[2])) {
            var fr = (c1 - c0) / 1.9, A = F.P(a, c0, z + 0.012), Bq = F.P(b, c0, z + 0.012), Cq = F.P(b, c1, z + 0.012), D = F.P(a, c1, z + 0.012);
            B.g.tatami.face(A, Bq, Cq, D, F.N(0, 0, 1), [0, 0], [1, 0], [1, Math.min(1, fr)], [0, Math.min(1, fr)], WHITE);
          }
          vv = vb;
        }
      }
    }
    function houseInt(F) {
      var p = rooms(F), hw = F.w / 2, rr = K.rnd(F.seed + 99), dm = p.dm, FZ = p.FZ, Z2 = p.Z2, ZC = FZ + 2.36;
      var B = newB(), g = B.g, I = B.i, tu0 = p.tu0, tu1 = p.tu1, ru0 = p.ru0, ru1 = p.ru1, bnd = p.bnd, dR = p.dirR, uo = p.uo, ur = p.ur;
      var st = p.stair, hole = [st.u - 0.45, st.u + 0.45, st.v0 - 0.1, st.v1 + 0.05];
      var WALLC = F.typ === 3 ? lin('#c9a58a') : JURAKU;
      // ---- 床 ----
      flat(g.tataki, F, tu0, tu1, -0.05, dm, 0.02, true, WHITE, 1.6);
      if (p.shopD) flat(g.tataki, F, ru0, ru1, -0.05, p.shopD, 0.02, true, WHITE, 1.6);
      p.rooms.forEach(function (r) {
        var tat = r.k !== 'mid' && !(F.typ === 2 && r.k === 'front');
        if (tat) tatamiRoom(B, F, ru0, ru1, r.v0, r.v1, FZ, hole); else flatHole(g.hinoki, F, ru0, ru1, r.v0, r.v1, FZ, true, WOODL, 1.2, hole);
      });
      flat(g.hinoki, F, ru0, ru1, dm - 0.9, dm, FZ, true, WOODL, 1.2);                               // 縁側
      for (var vv = dm - 0.9; vv < dm - 0.05; vv += 0.15) I.bar.add(F, (ru0 + ru1) / 2, vv, FZ + 0.002, ru1 - ru0, 0.006, 0.004, [0.5, 0.4, 0.3]);
      // 上がり框(通り庭との段)
      lbox(g.wood, F, bnd - (dR > 0 ? 0 : 0.12), bnd + (dR > 0 ? 0.12 : 0), Math.max(0.25, p.shopD), dm, 0.02, FZ, WOODL, { us: 1.2, no: 'b' });
      if (p.shopD) lbox(g.wood, F, ru0, ru1, p.shopD - 0.12, p.shopD, 0.02, FZ, WOODL, { us: 1.2, no: 'b' });
      // 沓脱石
      p.rooms.forEach(function (r) { lbox(g.rock, F, bnd - dR * 0.62, bnd - dR * 0.12, (r.v0 + r.v1) / 2 - 0.35, (r.v0 + r.v1) / 2 + 0.35, 0.0, 0.2, STONE, { us: 0.8 }); });
      // ---- 内がわの壁 ----
      wallU(g.plaster, F, ur - Math.sign(ur) * 0.03, 0.25, dm, FZ, ZC, -Math.sign(ur), WALLC, 2);                              // 部屋の外の壁
      wallU(g.plaster, F, uo - Math.sign(uo) * 0.03, 0.25, dm, 0.0, p.zW - 0.05, -Math.sign(uo), WALLC, 2);                     // 通り庭の外の壁(火袋まで高い)
      g.plaster.tri(F.P(uo - Math.sign(uo) * 0.03, 0.25, p.zW - 0.05), F.P(uo - Math.sign(uo) * 0.03, dm, p.zW - 0.05), F.P(uo - Math.sign(uo) * 0.03, p.vr, p.zR - 0.3), F.N(-Math.sign(uo), 0, 0), F.N(-Math.sign(uo), 0, 0), F.N(-Math.sign(uo), 0, 0), [0, 0], [1, 0], [0.5, 0.5], WALLC);
      wallV(g.plaster, F, -hw, hw, 0.24, 2.22, ZC, 1, WALLC, 2);                                         // 表の壁の内がわ(格子の上)
      wallV(g.wood, F, -hw, hw, 0.27, 0.17, 0.47, 1, WOODD, 1.2);
      wallHoles(g.plaster, F, Math.min(tu0, tu1), Math.max(tu0, tu1), dm - 0.01, 0.0, 2.8, -1, [[p.backDoor - 0.42, p.backDoor + 0.42, 0.0, 1.95]], WALLC, 2);
      // 柱(内)と長押
      for (var v = 0.25; v < dm; v += 1.91) { I.bar.add(F, ur - Math.sign(ur) * 0.06, v, (FZ + ZC) / 2, 0.12, 0.12, ZC - FZ, [0.9, 0.8, 0.7]); I.bar.add(F, uo - Math.sign(uo) * 0.06, v, p.zW / 2, 0.12, 0.12, p.zW, [0.7, 0.62, 0.55]); }
      p.rooms.forEach(function (r) { if (r.k !== 'mid') lbox(g.wood, F, ru0, ru1, r.v0, r.v0 + 0.02, FZ + 1.78, FZ + 1.86, WOOD); lbox(g.wood, F, ur - Math.sign(ur) * 0.03 - 0.015, ur - Math.sign(ur) * 0.03 + 0.015, r.v0, r.v1, FZ + 1.78, FZ + 1.86, WOOD); });
      // さかいの柱(通り庭と部屋)
      for (v = 0.25; v <= dm; v += 1.91) lbox(g.wood, F, bnd - 0.06, bnd + 0.06, v - 0.06, v + 0.06, 0.02, ZC, WOOD, { us: 1.2 });
      // ---- 天井 ----
      flatHole(g.hinoki, F, ru0, ru1, Math.max(0.25, 0), dm - 0.9, ZC, false, WOODL, 1.2, hole);
      flat(g.hinoki, F, ru0, ru1, dm - 0.9, dm, ZC - 0.25, false, WOOD, 1.2);
      for (var u = ru0 + 0.45; u < ru1 - 0.1; u += 0.45) {
        if (u > hole[0] - 0.05 && u < hole[1] + 0.05) { I.bar.add(F, u, (0.25 + hole[2]) / 2, ZC - 0.02, 0.035, hole[2] - 0.25, 0.04, [0.8, 0.7, 0.6]); I.bar.add(F, u, (hole[3] + dm - 0.9) / 2, ZC - 0.02, 0.035, dm - 0.9 - hole[3], 0.04, [0.8, 0.7, 0.6]); }
        else I.bar.add(F, u, (0.25 + dm - 0.9) / 2, ZC - 0.02, 0.035, dm - 1.15, 0.04, [0.8, 0.7, 0.6]);
      }
      flat(g.hinoki, F, tu0, tu1, 0.25, 2.6, ZC, false, WOOD, 1.2);                                      // 通り庭の表の天井
      // ---- 火袋(吹き抜け): 屋根裏の板・太い梁・天窓の光 ----
      var zEi = p.zW - 0.15;
      g.wood.face(F.P(tu0, 2.6, zEi + p.pitch * 2.6), F.P(tu1, 2.6, zEi + p.pitch * 2.6), F.P(tu1, p.vr, p.zR - 0.15), F.P(tu0, p.vr, p.zR - 0.15), F.N(0, 0.4, -1), [0, 0], [2, 0], [2, 2], [0, 2], [0.32, 0.27, 0.24]);
      g.wood.face(F.P(tu0, dm, zEi), F.P(tu1, dm, zEi), F.P(tu1, p.vr, p.zR - 0.15), F.P(tu0, p.vr, p.zR - 0.15), F.N(0, -0.4, -1), [0, 0], [2, 0], [2, 2], [0, 2], [0.32, 0.27, 0.24]);
      wallV(g.plaster, F, tu0, tu1, 2.6, ZC, zEi + p.pitch * 2.6, 1, WALLC, 2);
      for (v = 3.2; v < dm - 0.5; v += 1.75) { lbox(g.wood, F, tu0, tu1, v - 0.13, v + 0.13, p.zW - 0.55, p.zW - 0.2, WOODD, { us: 1.2 }); }
      lbox(g.wood, F, tu0, tu1, p.vr - 0.12, p.vr + 0.12, p.zR - 0.55, p.zR - 0.2, WOODD, { us: 1.2 });
      for (v = 3.2; v < dm - 0.5; v += 3.5) lbox(g.wood, F, (tu0 + tu1) / 2 - 0.08, (tu0 + tu1) / 2 + 0.08, v - 0.08, v + 0.08, p.zW - 0.2, p.zR - 0.2 - p.pitch * Math.abs(v - p.vr), WOODD);
      var sv0 = p.vr + 0.7, sv1 = p.vr + 1.7, sa = tu0 + 0.3, sb = tu1 - 0.3;
      if (sb - sa > 0.6 && sv1 < dm) {
        var z0 = p.zR - p.pitch * (sv0 - p.vr) - 0.14, z1 = p.zR - p.pitch * (sv1 - p.vr) - 0.14;
        g.sky.face(F.P(sa, sv0, z0), F.P(sb, sv0, z0), F.P(sb, sv1, z1), F.P(sa, sv1, z1), F.N(0, -0.4, -1), [0, 0], [1, 0], [1, 1], [0, 1], WHITE);
        var cu = (sa + sb) / 2, cv = (sv0 + sv1) / 2, zt = (z0 + z1) / 2;
        [[1, 0], [0, 1], [0.7, 0.7], [0.7, -0.7]].forEach(function (q) {
          var du = q[0] * 0.45, dv = q[1] * 0.45;
          g.shaft.face(F.P(cu - du, cv - dv, zt), F.P(cu + du, cv + dv, zt), F.P(cu + du + 0.25, cv + dv + 0.5, 0.05), F.P(cu - du + 0.25, cv - dv + 0.5, 0.05), F.N(-q[1], q[0], 0), [0, 0], [1, 0], [1, 1], [0, 1], WHITE);
        });
      }
      // ---- 台所(おくどさん・流し・水がめ・井戸・棚・神棚) ----
      var di = -Math.sign(uo), kit = p.kit, ki0 = uo + di * 0.02, ki1 = uo + di * 0.78;
      var ka = Math.min(ki0, ki1), kb = Math.max(ki0, ki1);
      lbox(g.plaster, F, ka, kb, kit.kam[0], kit.kam[1], 0.02, 0.72, lin('#e9e2d4'), { us: 1 });
      lbox(g.plain, F, ka - 0.02, kb + 0.02, kit.kam[0] - 0.02, kit.kam[1] + 0.02, 0.72, 0.78, lin('#1e1a18'));
      var nk = kit.kam[1] - kit.kam[0] > 1.3 ? 3 : 2;
      for (var k = 0; k < nk; k++) {
        var kv = kit.kam[0] + (k + 0.5) * (kit.kam[1] - kit.kam[0]) / nk, kuc = (ka + kb) / 2;
        I.cyl.add(F, kuc, kv, 0.86, 0.34, 0.34, 0.18, [0.08, 0.08, 0.08]);
        I.cyl.add(F, kuc, kv, 0.96, 0.37, 0.37, 0.03, [0.5, 0.38, 0.26]);
        I.cyl.add(F, kuc, kv, 0.99, 0.04, 0.04, 0.04, [0.3, 0.22, 0.15]);
        I.plain.add(F, kuc + di * 0.38, kv, 0.28, 0.02, 0.24, 0.2, [0.04, 0.03, 0.03]);
      }
      lbox(g.wood, F, ka, kb, kit.kam[0], kit.kam[1], 1.62, 1.66, WOOD);
      for (k = 0; k < 6; k++) I.ceramic.add(F, (ka + kb) / 2, kit.kam[0] + 0.15 + k * 0.24, 1.71, 0.18, 0.18, 0.08, [[0.85, 0.82, 0.76], [0.3, 0.38, 0.55], [0.55, 0.32, 0.18]][k % 3]);
      if (kit.sink) {
        lbox(g.rock, F, ka, kb, kit.sink[0], kit.sink[1], 0.02, 0.78, STONE, { us: 0.8 });
        I.cyl.add(F, (ka + kb) / 2, (kit.sink[0] + kit.sink[1]) / 2, 0.86, 0.34, 0.34, 0.16, [0.55, 0.42, 0.28]);
      }
      if (kit.jar) I.jar.add(F, (ka + kb) / 2, kit.jar, 0.38, 0.56, 0.56, 0.72, [0.33, 0.2, 0.12]);
      var wu = uo + di * 0.55;
      I.stone.add(F, wu, kit.well, 0.33, 0.86, 0.86, 0.64, [0.8, 0.8, 0.78]);
      I.cyl.add(F, wu, kit.well, 0.66, 0.7, 0.7, 0.03, [0.05, 0.06, 0.07]);
      lbox(g.wood, F, wu - 0.42, wu - 0.37, kit.well - 0.03, kit.well + 0.03, 0.6, 2.1, WOOD); lbox(g.wood, F, wu + 0.37, wu + 0.42, kit.well - 0.03, kit.well + 0.03, 0.6, 2.1, WOOD);
      lbox(g.wood, F, wu - 0.42, wu + 0.42, kit.well - 0.04, kit.well + 0.04, 2.05, 2.13, WOOD);
      I.cyl.add(F, wu, kit.well, 1.95, 0.14, 0.14, 0.14, [0.6, 0.5, 0.4], 0, Math.PI / 2);
      I.cyl.add(F, wu + 0.2, kit.well, 0.85, 0.24, 0.24, 0.24, [0.5, 0.38, 0.24]);
      lbox(g.wood, F, Math.min(uo + di * 0.02, uo + di * 0.5), Math.max(uo + di * 0.02, uo + di * 0.5), 0.6, 1.4, 2.35, 2.4, WOODL);
      I.plain.add(F, uo + di * 0.25, 1.0, 2.55, 0.34, 0.5, 0.3, [0.85, 0.75, 0.6]);
      I.plain.add(F, uo + di * 0.25, 1.0, 2.75, 0.4, 0.58, 0.06, [0.25, 0.25, 0.27]);
      I.plain.add(F, bnd - dR * 0.07, 0.9, 1.75, 0.005, 0.08, 0.22, [0.95, 0.94, 0.9]);      // 火の用心のお札
      // ---- 部屋ごとの家具 ----
      p.rooms.forEach(function (r, idx) {
        var rc = (ru0 + ru1) / 2, vc = (r.v0 + r.v1) / 2;
        if (idx > 0) {     // 部屋のさかい: ふすま(まん中2枚は開けて)と欄間
          var pw = (ru1 - ru0) / 4;
          for (var k2 = 0; k2 < 4; k2++) {
            if (k2 === 1 || k2 === 2) continue;
            var a = ru0 + k2 * pw, b = a + pw, fu0 = k2 / 4, fu1 = (k2 + 1) / 4;
            [-1, 1].forEach(function (s2) {
              g.fusuma.face(F.P(a, r.v0 + s2 * 0.02, FZ), F.P(b, r.v0 + s2 * 0.02, FZ), F.P(b, r.v0 + s2 * 0.02, FZ + 1.78), F.P(a, r.v0 + s2 * 0.02, FZ + 1.78), F.N(0, s2, 0), [fu0, 0.04], [fu1, 0.04], [fu1, 0.96], [fu0, 0.96], WHITE);
            });
            lbox(g.lacq, F, a, b, r.v0 - 0.022, r.v0 + 0.022, FZ + 1.74, FZ + 1.78, lin('#1a1210'));
            lbox(g.lacq, F, b - 0.012, b + 0.012, r.v0 - 0.022, r.v0 + 0.022, FZ, FZ + 1.78, lin('#1a1210'));
          }
          lbox(g.wood, F, ru0, ru1, r.v0 - 0.05, r.v0 + 0.05, FZ + 1.78, FZ + 1.86, WOOD);
          [-1, 1].forEach(function (s2) { g.ranma.face(F.P(ru0, r.v0 + s2 * 0.01, FZ + 1.86), F.P(ru1, r.v0 + s2 * 0.01, FZ + 1.86), F.P(ru1, r.v0 + s2 * 0.01, ZC - 0.02), F.P(ru0, r.v0 + s2 * 0.01, ZC - 0.02), F.N(0, s2, 0), [0, 0], [Math.max(1, Math.round((ru1 - ru0) / 2)), 0], [Math.max(1, Math.round((ru1 - ru0) / 2)), 1], [0, 1], WHITE); });
        }
        if (r.k === 'oku') roomOku(F, B, p, r, rr, FZ, ZC);
        else if (r.k === 'mid') roomMid(F, B, p, r, rr, FZ, ZC);
        else roomFront(F, B, p, r, rr, FZ, ZC);
      });
      if (p.shopD) shopFloor(F, B, p, rr);
      // 縁側の障子(半分あけて)とガラス戸
      var ow = (ru1 - ru0) / 4;
      for (k = 0; k < 4; k++) {
        if (k === 1) continue;
        var sa2 = ru0 + k * ow, sb2 = sa2 + ow, vs = dm - 0.9 + (k === 2 ? 0.05 : 0);
        g.shoji.face(F.P(sa2, vs, FZ), F.P(sb2, vs, FZ), F.P(sb2, vs, FZ + 1.78), F.P(sa2, vs, FZ + 1.78), F.N(0, 1, 0), [0, 0.7], [ow / 0.5, 0.7], [ow / 0.5, 3.67], [0, 3.67], WHITE);
        lbox(g.wood, F, sa2, sb2, vs - 0.02, vs + 0.02, FZ, FZ + 0.12, WOODD); lbox(g.wood, F, sb2 - 0.02, sb2 + 0.02, vs - 0.02, vs + 0.02, FZ, FZ + 1.78, WOODD);
      }
      lbox(g.wood, F, ru0, ru1, dm - 0.95, dm - 0.85, FZ + 1.78, FZ + 1.86, WOOD);
      for (k = 0; k < 4; k += 2) { var ga = ru0 + k * ow; wallV(g.glass, F, ga, ga + ow, dm - 0.03, FZ, FZ + 1.9, 1, WHITE); lbox(g.wood, F, ga, ga + 0.04, dm - 0.05, dm, FZ, FZ + 1.9, WOOD); }
      lbox(g.wood, F, ur - Math.sign(ur) * 0.1 - 0.06, ur - Math.sign(ur) * 0.1 + 0.06, dm - 0.06, dm + 0.06, FZ, 2.85, WOOD);
      // ---- 奥の庭(坪庭) ----
      garden(F, B, p, rr);
      // ---- 2階 ----
      upstairs(F, B, p, rr, hole);
      // ---- 箱階段 ----
      hakodan(F, B, p);
      var fn = lightFn(F, p);
      Object.keys(B.g).forEach(function (k3) { if (k3 !== 'sky' && k3 !== 'shaft' && k3 !== 'dark') bakeG(B.g[k3], F, fn); });
      Object.keys(B.i).forEach(function (k3) { if (k3 !== 'lamp') bakeIC(B.i[k3], F, fn); });
      var grp = new THREE.Group(); grp.userData.tris = finishB(B, grp, true); return grp;
    }
    var CUSH = [[0.42, 0.08, 0.12], [0.18, 0.12, 0.35], [0.12, 0.2, 0.4], [0.5, 0.3, 0.1], [0.3, 0.32, 0.12]];
    function zabuton(B, F, u, v, z, c) { B.i.cloth.add(F, u, v, z + 0.04, 0.56, 0.6, 0.08, c); }
    function andon(B, F, u, v, z) {
      lbox(B.g.lamp, F, u - 0.17, u + 0.17, v - 0.17, v + 0.17, z + 0.28, z + 0.85, WHITE, { us: 0.3 });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { B.i.bar.add(F, u + q[0] * 0.18, v + q[1] * 0.18, z + 0.45, 0.025, 0.025, 0.9, [0.3, 0.2, 0.14]); });
      B.i.plain.add(F, u, v, z + 0.02, 0.42, 0.42, 0.04, [0.25, 0.16, 0.1]);
    }
    function hibachi(B, F, u, v, z) {
      lbox(B.g.wood, F, u - 0.25, u + 0.25, v - 0.25, v + 0.25, z, z + 0.34, WOOD, { us: 0.6 });
      B.i.plain.add(F, u, v, z + 0.335, 0.4, 0.4, 0.01, [0.55, 0.53, 0.5]);
      B.i.sph.add(F, u, v, z + 0.44, 0.24, 0.24, 0.2, [0.07, 0.07, 0.07]);
      B.i.bar.add(F, u + 0.09, v, z + 0.56, 0.03, 0.03, 0.08, [0.07, 0.07, 0.07]);
    }
    function teaSet(B, F, u, v, z) {
      B.i.sph.add(F, u, v, z + 0.07, 0.13, 0.13, 0.12, [0.2, 0.26, 0.2]);
      [[0.18, 0.05], [-0.16, 0.1], [0.05, -0.16]].forEach(function (q) { B.i.ceramic.add(F, u + q[0], v + q[1], z + 0.035, 0.07, 0.07, 0.07, [0.9, 0.88, 0.8]); });
    }
    function roomOku(F, B, p, r, rr, FZ, ZC) {
      var g = B.g, I = B.i, ur = p.ur, s = Math.sign(ur), tin = ur - s * 0.8, ta = Math.min(ur, tin), tb = Math.max(ur, tin), t0 = p.toko.v0, t1 = p.toko.v1;
      // 床の間
      lbox(g.lacq, F, ta, tb, t0, t1, FZ, FZ + 0.13, lin('#151010'));
      flat(g.hinoki, F, ta, tb, t0, t1, FZ + 0.135, true, WOOD, 1.2);
      I.cyl.add(F, tin, t1, (FZ + ZC) / 2, 0.15, 0.15, ZC - FZ, [0.62, 0.5, 0.38]);
      lbox(g.wood, F, tin - 0.04, tin + 0.04, t0, t1, FZ + 1.92, FZ + 2.02, WOODD);
      wallV(g.plaster, F, ta, tb, t0 + 0.005, FZ, ZC, 1, lin('#d8c09c'), 2);
      var sc = (t0 + t1) / 2, wu = ur - s * 0.045;
      g.scroll.face(F.P(wu, sc - 0.3, FZ + 0.55), F.P(wu, sc + 0.3, FZ + 0.55), F.P(wu, sc + 0.3, FZ + 1.85), F.P(wu, sc - 0.3, FZ + 1.85), F.N(-s, 0, 0), [0, 0], [1, 0], [1, 1], [0, 1], WHITE);
      I.bar.add(F, wu - s * 0.01, sc, FZ + 0.54, 0.02, 0.7, 0.02, [0.15, 0.1, 0.08]); I.bar.add(F, wu - s * 0.01, sc, FZ + 1.86, 0.02, 0.66, 0.025, [0.5, 0.4, 0.3]);
      var iu = ur - s * 0.35;
      I.jar.add(F, iu, sc + 0.12, FZ + 0.29, 0.18, 0.18, 0.3, [0.22, 0.3, 0.42]);
      [[0.0, 0.0, 0.9], [0.18, 0.1, 0.65], [-0.2, -0.05, 0.75]].forEach(function (q, k) {
        I.bar.add(F, iu + q[0] * 0.5, sc + 0.12 + q[1] * 0.5, FZ + 0.44 + q[2] * 0.5, 0.012, 0.012, q[2], [0.3, 0.2, 0.15], 0, q[1] * 1.5, q[0] * 1.6);
        for (var j = 0; j < 9; j++) I.leaf.add(F, iu + q[0] + (rr() - 0.5) * 0.25, sc + 0.12 + q[1] + (rr() - 0.5) * 0.25, FZ + 0.44 + q[2] * 0.9 + (rr() - 0.5) * 0.2, 0.07, 0.07, 0.05, [[0.8, 0.12, 0.05], [0.9, 0.35, 0.05], [0.95, 0.6, 0.1]][j % 3]);
      });
      I.cyl.add(F, ur - s * 0.5, sc - 0.4, FZ + 0.18, 0.12, 0.12, 0.1, [0.6, 0.5, 0.3]);
      // 違い棚
      var c0 = t1 + 0.05, c1 = Math.min(t1 + 1.25, r.v1 - 0.25), dIn = ur - s * 0.45, da = Math.min(ur, dIn), db = Math.max(ur, dIn);
      if (c1 - c0 > 0.7) {
        var cm = (c0 + c1) / 2;
        lbox(g.wood, F, da, db, c0, c1, FZ, FZ + 0.42, WOOD, { us: 0.8 });
        lbox(g.lacq, F, da, db, c0, cm + 0.05, FZ + 0.95, FZ + 0.99, lin('#1a1210')); lbox(g.lacq, F, da, db, cm - 0.05, c1, FZ + 1.2, FZ + 1.24, lin('#1a1210'));
        lbox(g.wood, F, da, db, c0, c1, FZ + 1.65, FZ + 2.0, WOOD, { us: 0.8 });
        g.fusuma.face(F.P(dIn - s * 0.001, c0, FZ + 1.66), F.P(dIn - s * 0.001, c1, FZ + 1.66), F.P(dIn - s * 0.001, c1, FZ + 1.99), F.P(dIn - s * 0.001, c0, FZ + 1.99), F.N(-s, 0, 0), [0.1, 0.1], [0.5, 0.1], [0.5, 0.3], [0.1, 0.3], WHITE);
        I.ceramic.add(F, (da + db) / 2, c0 + 0.25, FZ + 1.04, 0.16, 0.16, 0.1, [0.75, 0.2, 0.12]);
        I.plain.add(F, (da + db) / 2, c1 - 0.25, FZ + 1.3, 0.2, 0.25, 0.12, [0.12, 0.1, 0.08]);
      }
      // 座卓・座布団・茶器・行灯・火鉢
      var rc = (p.ru0 + p.ru1) / 2 - s * 0.2, vc = (r.v0 + r.v1) / 2 + 0.2;
      lbox(g.lacq, F, rc - 0.75, rc + 0.75, vc - 0.45, vc + 0.45, FZ + 0.32, FZ + 0.36, lin('#2a1410'));
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { lbox(g.lacq, F, rc + q[0] * 0.66 - 0.04, rc + q[0] * 0.66 + 0.04, vc + q[1] * 0.36 - 0.04, vc + q[1] * 0.36 + 0.04, FZ, FZ + 0.32, lin('#2a1410')); });
      var cc = CUSH[F.seed % 5];
      zabuton(B, F, rc - 0.45, vc - 0.8, FZ, cc); zabuton(B, F, rc + 0.45, vc - 0.8, FZ, cc); zabuton(B, F, rc - 0.45, vc + 0.8, FZ, cc); zabuton(B, F, rc + 0.45, vc + 0.8, FZ, cc);
      teaSet(B, F, rc, vc, FZ + 0.36);
      andon(B, F, p.bnd + p.dirR * 0.35, r.v1 - 0.4, FZ);
      hibachi(B, F, rc + 1.1 * p.dirR * -1, vc - 0.6, FZ);
    }
    function roomMid(F, B, p, r, rr, FZ, ZC) {
      var g = B.g, I = B.i, ur = p.ur, s = Math.sign(ur), vin = ur - s * 0.45, a = Math.min(ur, vin), b = Math.max(ur, vin);
      var c0 = r.v0 + 0.3, c1 = Math.min(r.v0 + 1.8, r.v1 - 0.2);
      if (c1 - c0 > 0.8) {         // 水屋箪笥(ガラス戸の中に器)
        lbox(g.wood, F, a, b, c0, c1, FZ, FZ + 0.8, WOOD, { us: 0.8 });
        lbox(g.wood, F, a, b, c0, c1, FZ + 1.75, FZ + 1.82, WOOD, { us: 0.8 });
        lbox(g.wood, F, a, b, c0, c0 + 0.04, FZ + 0.8, FZ + 1.75, WOOD); lbox(g.wood, F, a, b, c1 - 0.04, c1, FZ + 0.8, FZ + 1.75, WOOD);
        wallU(g.wood, F, ur - s * 0.04, c0, c1, FZ + 0.8, FZ + 1.75, -s, WOODD, 0.8);
        lbox(g.wood, F, a, b, c0, c1, FZ + 1.26, FZ + 1.29, WOOD);
        wallU(g.glass, F, vin - s * 0.005, c0, c1, FZ + 0.82, FZ + 1.73, -s, WHITE);
        for (var v = c0 + 0.15; v < c1 - 0.1; v += 0.2) { I.ceramic.add(F, (a + b) / 2, v, FZ + 0.86, 0.15, 0.15, 0.08, [[0.9, 0.88, 0.8], [0.3, 0.38, 0.55], [0.6, 0.35, 0.2]][Math.floor(rr() * 3)]); I.jar.add(F, (a + b) / 2, v, FZ + 1.36, 0.08, 0.08, 0.12, [[0.85, 0.8, 0.7], [0.2, 0.3, 0.25]][Math.floor(rr() * 2)]); }
        for (var k = 0; k < 3; k++) I.plain.add(F, vin - s * 0.01, c0 + (k + 0.5) * (c1 - c0) / 3, FZ + 0.6, 0.02, 0.08, 0.02, [0.7, 0.55, 0.25]);
      }
      var rc = (p.ru0 + p.ru1) / 2 - s * 0.1, vc = Math.min(r.v1 - 0.9, c1 + 0.9);
      I.cyl.add(F, rc, vc, FZ + 0.3, 0.9, 0.9, 0.04, [0.62, 0.45, 0.3]);
      [[0.25, 0], [-0.25, 0], [0, 0.25], [0, -0.25]].forEach(function (q) { I.bar.add(F, rc + q[0], vc + q[1], FZ + 0.14, 0.04, 0.04, 0.28, [0.4, 0.28, 0.2]); });
      teaSet(B, F, rc, vc, FZ + 0.32);
      zabuton(B, F, rc - 0.7, vc, FZ, CUSH[(F.seed + 2) % 5]); zabuton(B, F, rc + 0.7, vc, FZ, CUSH[(F.seed + 2) % 5]);
      I.bar.add(F, rc, vc, ZC - 0.35, 0.01, 0.01, 0.7, [0.1, 0.1, 0.1]);
      I.cone.add(F, rc, vc, ZC - 0.75, 0.5, 0.5, 0.22, [0.92, 0.9, 0.85]);
      I.lamp.add(F, rc, vc, ZC - 0.86, 0.12, 0.12, 0.12, [1, 0.95, 0.85]);
    }
    function roomFront(F, B, p, r, rr, FZ, ZC) {
      var g = B.g, I = B.i, ur = p.ur, s = Math.sign(ur);
      var b0 = r.v0 + 0.3, b1 = r.v1 - 0.3, n = 6, pw = (b1 - b0) / n;          // 屏風(金のふすま絵)
      for (var k = 0; k < n; k++) {
        var va = b0 + k * pw, vb = va + pw, ua = ur - s * (0.18 + (k % 2) * 0.16), ub = ur - s * (0.18 + ((k + 1) % 2) * 0.16);
        [1, -1].forEach(function (sg) {
          var A = F.P(ua, va, FZ), Bq = F.P(ub, vb, FZ), Cq = F.P(ub, vb, FZ + 1.5), D = F.P(ua, va, FZ + 1.5);
          var nrm = new THREE.Vector3().subVectors(Bq, A).cross(new THREE.Vector3().subVectors(D, A)).normalize().multiplyScalar(sg);
          g.fusuma.face(A, Bq, Cq, D, nrm, [k / n, 0.05], [(k + 1) / n, 0.05], [(k + 1) / n, 0.8], [k / n, 0.8], WHITE);
        });
      }
      if (F.typ === 3) {           // お茶屋: 鏡台・三味線・赤い座布団
        var ku = (p.ru0 + p.ru1) / 2, kv = r.v1 - 0.45;
        lbox(g.lacq, F, ku - 0.3, ku + 0.3, kv - 0.2, kv + 0.2, FZ, FZ + 0.4, lin('#3a0c08'));
        lbox(g.lacq, F, ku - 0.22, ku + 0.22, kv + 0.1, kv + 0.16, FZ + 0.4, FZ + 1.05, lin('#3a0c08'));
        wallV(g.glass, F, ku - 0.18, ku + 0.18, kv + 0.09, FZ + 0.48, FZ + 0.98, -1, WHITE);
        I.plain.add(F, ku + 0.7, r.v0 + 0.6, FZ + 0.08, 0.22, 0.2, 0.06, [0.85, 0.82, 0.75], 0, 0.3);
        I.bar.add(F, ku + 0.7, r.v0 + 0.6, FZ + 0.55, 0.035, 0.03, 0.9, [0.15, 0.08, 0.05], 0, 0.3);
        zabuton(B, F, ku, (r.v0 + r.v1) / 2, FZ, [0.6, 0.06, 0.06]);
      } else {
        var tu = p.bnd + p.dirR * 0.5, tv = r.v1 - 0.35;        // 階段箪笥のかわりの小箪笥
        lbox(g.wood, F, Math.min(tu - 0.25, tu + 0.25), Math.max(tu - 0.25, tu + 0.25), tv - 0.2, tv + 0.2, FZ, FZ + 0.9, WOOD, { us: 0.6 });
        for (var j = 0; j < 3; j++) I.plain.add(F, tu, tv - 0.205, FZ + 0.2 + j * 0.28, 0.12, 0.01, 0.03, [0.7, 0.55, 0.25]);
        zabuton(B, F, (p.ru0 + p.ru1) / 2, (r.v0 + r.v1) / 2, FZ, CUSH[(F.seed + 1) % 5]);
        hibachi(B, F, (p.ru0 + p.ru1) / 2 + p.dirR * 0.6, (r.v0 + r.v1) / 2 + 0.6, FZ);
      }
    }
    function shopFloor(F, B, p, rr) {
      var g = B.g, I = B.i, ur = p.ur, s = Math.sign(ur), d0 = 0.5, d1 = p.shopD - 0.3, ru0 = p.ru0, ru1 = p.ru1;
      var GC = [[0.88, 0.85, 0.78], [0.22, 0.3, 0.5], [0.62, 0.32, 0.16], [0.3, 0.45, 0.35], [0.12, 0.12, 0.12], [0.75, 0.6, 0.3]];
      if (F.typ === 1) {
        for (var t = 0; t < 3; t++) {        // ひな壇
          var a = ur - s * (0.9 - t * 0.28), ua = Math.min(ur, a), ub = Math.max(ur, a);
          lbox(g.wood, F, ua, ub, d0, d1, 0.02, 0.32 + t * 0.3, WOOD, { us: 0.8, no: 'b' });
          var uc = ur - s * (0.9 - t * 0.28 - 0.14);
          for (var v = d0 + 0.14; v < d1 - 0.1; v += 0.22) { var c = GC[Math.floor(rr() * 6)]; if (rr() < 0.55) I.ceramic.add(F, uc, v, 0.38 + t * 0.3, 0.17, 0.17, 0.08, c); else I.jar.add(F, uc, v, 0.4 + t * 0.3, 0.1, 0.1, 0.16, c); }
        }
        var tc = (ru0 + ru1) / 2 + s * -0.2, tv = (d0 + d1) / 2;      // 平台
        lbox(g.wood, F, tc - 0.6, tc + 0.6, tv - 0.4, tv + 0.4, 0.62, 0.68, WOOD, { us: 0.8 });
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { lbox(g.wood, F, tc + q[0] * 0.55 - 0.03, tc + q[0] * 0.55 + 0.03, tv + q[1] * 0.35 - 0.03, tv + q[1] * 0.35 + 0.03, 0.02, 0.62, WOODD); });
        for (var k = 0; k < 10; k++) I.plain.add(F, tc - 0.45 + (k % 5) * 0.22, tv - 0.2 + Math.floor(k / 5) * 0.4, 0.72, 0.17, 0.2, 0.06, GC[(k * 7 + F.seed) % 6], (rr() - 0.5) * 0.4);
        for (k = 0; k < 5; k++) I.plain.add(F, tc - 0.4 + k * 0.2, tv + 0.05, 0.8, 0.24, 0.01, 0.13, [[0.85, 0.25, 0.2], [0.2, 0.3, 0.6], [0.9, 0.8, 0.5], [0.3, 0.5, 0.3], [0.6, 0.2, 0.5]][k], 0, -0.4);
        I.bar.add(F, (ru0 + ru1) / 2, 0.55, 1.95, ru1 - ru0 - 0.4, 0.03, 0.03, [0.4, 0.3, 0.2]);    // 手ぬぐい
        for (k = 0; k < Math.floor((ru1 - ru0 - 0.6) / 0.32); k++) I.cloth.add(F, ru0 + 0.4 + k * 0.32, 0.55, 1.55, 0.28, 0.01, 0.78, GC[(k + F.seed) % 6]);
        // 帳場(結界と机とそろばん)
        var cu = p.bnd + p.dirR * 0.6, cv = p.shopD + 0.5;
        lbox(g.wood, F, cu - 0.4, cu + 0.4, cv - 0.25, cv + 0.25, p.FZ, p.FZ + 0.32, WOOD, { us: 0.6 });
        for (var u2 = cu - 0.45; u2 <= cu + 0.46; u2 += 0.09) I.bar.add(F, u2, cv - 0.35, p.FZ + 0.27, 0.02, 0.02, 0.54, [0.4, 0.25, 0.15]);
        I.bar.add(F, cu, cv - 0.35, p.FZ + 0.55, 0.92, 0.03, 0.03, [0.4, 0.25, 0.15]);
        I.plain.add(F, cu, cv, p.FZ + 0.34, 0.36, 0.12, 0.03, [0.3, 0.18, 0.1]);
      } else {       // 茶店: 机と長椅子(緋毛氈)・お品書き・菓子の飾り棚
        var nt = Math.max(1, Math.floor((ru1 - ru0) / 1.8));
        for (var i = 0; i < nt; i++) {
          var tu = ru0 + (i + 0.5) * (ru1 - ru0) / nt, tvv = (d0 + d1) / 2;
          lbox(g.wood, F, tu - 0.4, tu + 0.4, tvv - 0.35, tvv + 0.35, 0.68, 0.72, WOOD, { us: 0.6 });
          lbox(g.wood, F, tu - 0.06, tu + 0.06, tvv - 0.06, tvv + 0.06, 0.02, 0.68, WOODD);
          [-0.75, 0.75].forEach(function (q) { I.plain.add(F, tu, tvv + q, 0.44, 0.9, 0.35, 0.06, [0.62, 0.05, 0.04]); I.bar.add(F, tu - 0.35, tvv + q, 0.2, 0.04, 0.3, 0.4, [0.4, 0.3, 0.2]); I.bar.add(F, tu + 0.35, tvv + q, 0.2, 0.04, 0.3, 0.4, [0.4, 0.3, 0.2]); });
          teaSet(B, F, tu, tvv, 0.72);
        }
        var mu = ur - s * 0.045;
        g.menu.face(F.P(mu, d0, 1.3), F.P(mu, d0 + 1.2, 1.3), F.P(mu, d0 + 1.2, 1.9), F.P(mu, d0, 1.9), F.N(-s, 0, 0), [1, 0], [0, 0], [0, 1], [1, 1], WHITE);
        var cu2 = p.bnd + p.dirR * 0.55, cv2 = p.shopD + 0.35;
        lbox(g.wood, F, cu2 - 0.45, cu2 + 0.45, cv2 - 0.22, cv2 + 0.22, p.FZ, p.FZ + 0.35, WOOD, { us: 0.6 });
        lbox(g.glass, F, cu2 - 0.42, cu2 + 0.42, cv2 - 0.2, cv2 + 0.2, p.FZ + 0.35, p.FZ + 0.7, WHITE, { us: 1 });
        for (k = 0; k < 8; k++) I.sph.add(F, cu2 - 0.3 + (k % 4) * 0.2, cv2 - 0.08 + Math.floor(k / 4) * 0.16, p.FZ + 0.4, 0.09, 0.09, 0.06, [[0.95, 0.9, 0.85], [0.6, 0.75, 0.4], [0.85, 0.5, 0.55], [0.4, 0.25, 0.18]][k % 4]);
      }
    }
    function garden(F, B, p, rr) {
      var g = B.g, I = B.i, hw = F.w / 2, dm = p.dm, d = F.d, gc = (dm + d) / 2;
      flat(g.moss, F, -hw, hw, dm, d, 0.03, true, WHITE, 2.0);
      flat(g.plain, F, p.ru0, p.ru1, dm, dm + 0.6, 0.04, true, lin('#d6d1c6'), 1);
      wallU(g.plaster, F, -hw + 0.03, dm, d, 0.0, 2.05, 1, SHIRO, 2); wallU(g.plaster, F, hw - 0.03, dm, d, 0.0, 2.05, -1, SHIRO, 2); wallV(g.plaster, F, -hw, hw, d - 0.03, 0.0, 2.05, -1, SHIRO, 2);
      for (var u = -hw + 0.04; u < hw; u += 0.055) I.bar.add(F, u, d - 0.07, 0.95, 0.045, 0.045, 1.9, [0.62 + rr() * 0.12, 0.52 + rr() * 0.1, 0.26]);
      [0.35, 1.05, 1.7].forEach(function (z) { I.bar.add(F, 0, d - 0.12, z, F.w, 0.03, 0.04, [0.08, 0.06, 0.05]); });
      lbox(g.rock, F, (p.ru0 + p.ru1) / 2 - 0.4, (p.ru0 + p.ru1) / 2 + 0.4, dm + 0.05, dm + 0.5, 0.0, p.FZ - 0.16, STONE, { us: 0.8 });
      var path = [[(p.ru0 + p.ru1) / 2, dm + 0.85], [(p.ru0 + p.ru1) / 2 + 0.35, dm + 1.35], [(p.ru0 + p.ru1) / 2 - 0.1, dm + 1.85]];
      path.forEach(function (q) { I.stone.add(F, q[0], q[1], 0.06, 0.45 + rr() * 0.12, 0.38 + rr() * 0.1, 0.1, [0.9, 0.9, 0.88], rr() * 3); });
      // 灯籠
      var lu = p.ur - Math.sign(p.ur) * 0.6, lv = d - 0.55;
      I.stone.add(F, lu, lv, 0.12, 0.42, 0.42, 0.22, [0.62, 0.62, 0.6]); I.stone.add(F, lu, lv, 0.6, 0.16, 0.16, 0.8, [0.62, 0.62, 0.6]);
      I.plain.add(F, lu, lv, 1.08, 0.36, 0.36, 0.16, [0.36, 0.36, 0.34]);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { I.plain.add(F, lu + q[0] * 0.12, lv + q[1] * 0.12, 1.3, 0.06, 0.06, 0.28, [0.36, 0.36, 0.34]); });
      lbox(g.lamp, F, lu - 0.09, lu + 0.09, lv - 0.09, lv + 0.09, 1.19, 1.4, lin('#8a7a60'), { us: 0.3 });
      I.cone.add(F, lu, lv, 1.58, 0.62, 0.62, 0.3, [0.3, 0.3, 0.29]); I.sph.add(F, lu, lv, 1.8, 0.12, 0.12, 0.14, [0.3, 0.3, 0.29]);
      // つくばい
      var tu = (p.ru0 + p.ru1) / 2 - 0.1 + (F.ds ? 0.6 : -0.6) * 0, tv = dm + 1.95;
      I.stone.add(F, tu, tv + 0.25, 0.2, 0.55, 0.55, 0.4, [0.8, 0.8, 0.78]); I.cyl.add(F, tu, tv + 0.25, 0.405, 0.4, 0.4, 0.01, [0.05, 0.1, 0.1]);
      I.bar.add(F, tu + 0.15, tv + 0.55, 0.62, 0.05, 0.5, 0.05, [0.4, 0.55, 0.25], 0, 0.15);
      I.bar.add(F, tu + 0.15, tv + 0.8, 0.35, 0.05, 0.05, 0.7, [0.4, 0.55, 0.25]);
      // もみじ(小さな木)
      var mu = p.ur - Math.sign(p.ur) * 1.2, mv = gc + 0.2, tilt = 0.25;
      I.cyl.add(F, mu, mv, 1.0, 0.1, 0.1, 2.0, [0.35, 0.26, 0.2], 0, tilt);
      for (var k = 0; k < 150; k++) {
        var a = rr() * TAU, rd = Math.sqrt(rr()) * 1.2;
        I.leaf.add(F, mu + Math.cos(a) * rd, mv + Math.sin(a) * rd * 0.7 + 0.3, 2.0 + (rr() - 0.3) * 0.75 * (1 - rd / 1.6), 0.15, 0.15, 0.1, [[0.85, 0.12, 0.05], [0.92, 0.32, 0.06], [0.95, 0.55, 0.08], [0.75, 0.08, 0.06]][k % 4]);
      }
      for (k = 0; k < 12; k++) I.leaf.add(F, -hw + 0.4 + rr() * (F.w - 0.8), dm + 0.8 + rr() * (d - dm - 1.2), 0.15 + rr() * 0.2, 0.28, 0.28, 0.25, [0.12 + rr() * 0.1, 0.3 + rr() * 0.15, 0.08]);
    }
    function hakodan(F, B, p) {
      var st = p.stair, n = 13, a = st.u - 0.42, b = st.u + 0.42, run = (st.v1 - st.v0) / n, rise = (p.Z2 - p.FZ) / n;
      for (var k = 0; k < n; k++) {
        var v0 = st.v0 + k * run, z1 = p.FZ + (k + 1) * rise;
        lbox(B.g.wood, B.F || F, a, b, v0, v0 + run + (k === n - 1 ? 0 : 0.002), p.FZ, z1, WOOD, { us: 0.8, no: 'b' });
        flat(B.g.hinoki, F, a, b, v0, v0 + run, z1 + 0.003, true, WOODL, 0.8);
        if (k % 3 === 1) [a - 0.002, b + 0.002].forEach(function (uu, j) { B.i.plain.add(F, uu, v0 + run / 2, p.FZ + (k + 0.5) * rise * 0.8, 0.01, 0.1, 0.03, [0.75, 0.6, 0.3]); });
      }
    }
    function upstairs(F, B, p, rr, hole) {
      var g = B.g, I = B.i, hw = F.w / 2, dm = p.dm, Z2 = p.Z2, ru0 = p.ru0, ru1 = p.ru1, ur = p.ur, s = Math.sign(ur), bnd = p.bnd, dR = p.dirR;
      var v2a = p.v2a, WALLC = JURAKU;
      if (F.sty) tatamiRoom(B, F, ru0, ru1, v2a, dm - 0.15, Z2, hole); else flatHole(g.hinoki, F, ru0, ru1, v2a, dm - 0.15, Z2, true, WOOD, 1.2, hole);
      if (!F.sty) flat(g.hinoki, F, ru0, ru1, 0.25, v2a, Z2, true, WOODD, 1.2);
      // 2階の床のふち(火袋がわ)と手すり
      lbox(g.wood, F, bnd - 0.08, bnd + 0.08, 0.25, dm, Z2 - 0.32, Z2 + 0.02, WOOD, { us: 1.2 });
      // さかいの壁(2階と火袋の間)。小窓から火袋を見下ろせる
      var wv0 = Math.max(0.4, p.vSky - 0.7), wv1 = Math.min(dm - 0.4, p.vSky + 0.7);
      [-1, 1].forEach(function (sg) {
        var uu = bnd + sg * dR * 0.08;
        g.plaster.face(F.P(uu, 0.25, Z2), F.P(uu, wv0, Z2), F.P(uu, wv0, p.zW), F.P(uu, 0.25, p.zW), F.N(sg * dR, 0, 0), [0, 0], [1, 0], [1, 1], [0, 1], WALLC);
        g.plaster.face(F.P(uu, wv1, Z2), F.P(uu, dm, Z2), F.P(uu, dm, p.zW), F.P(uu, wv1, p.zW), F.N(sg * dR, 0, 0), [0, 0], [1, 0], [1, 1], [0, 1], WALLC);
        g.plaster.face(F.P(uu, wv0, Z2), F.P(uu, wv1, Z2), F.P(uu, wv1, Z2 + 0.7), F.P(uu, wv0, Z2 + 0.7), F.N(sg * dR, 0, 0), [0, 0], [1, 0], [1, 1], [0, 1], WALLC);
        g.plaster.face(F.P(uu, wv0, Z2 + 1.55), F.P(uu, wv1, Z2 + 1.55), F.P(uu, wv1, p.zW), F.P(uu, wv0, p.zW), F.N(sg * dR, 0, 0), [0, 0], [1, 0], [1, 1], [0, 1], WALLC);
        g.plaster.tri(F.P(uu, 0.25, p.zW), F.P(uu, dm, p.zW), F.P(uu, p.vr, p.zR - 0.2), F.N(sg * dR, 0, 0), F.N(sg * dR, 0, 0), F.N(sg * dR, 0, 0), [0, 0], [1, 0], [0.5, 0.5], WALLC);
      });
      for (var v = wv0 + 0.06; v < wv1; v += 0.09) I.bar.add(F, bnd, v, Z2 + 1.12, 0.05, 0.025, 0.85, [0.45, 0.32, 0.22]);
      // 外の壁の内がわ・切妻
      wallU(g.plaster, F, ur - s * 0.03, 0.25, dm, Z2, p.zW, -s, WALLC, 2);
      g.plaster.tri(F.P(ur - s * 0.03, 0.25, p.zW), F.P(ur - s * 0.03, dm, p.zW), F.P(ur - s * 0.03, p.vr, p.zR - 0.2), F.N(-s, 0, 0), F.N(-s, 0, 0), F.N(-s, 0, 0), [0, 0], [1, 0], [0.5, 0.5], WALLC);
      wallHoles(g.plaster, F, ru0, ru1, dm - 0.02, Z2, p.zW, -1, [[-0.5, 0.5, 3.6, 4.2]], WALLC, 2);
      if (F.sty) {
        wallV(g.plaster, F, ru0, ru1, 0.1, Z2, 3.45, 1, WALLC, 2);
        wallV(g.plaster, F, ru0, ru1, 0.1, 5.32, Z2 + 2.3, 1, WALLC, 2);
        flat(g.hinoki, F, ru0, ru1, 0.1, dm, Z2 + 2.3, false, WOODL, 1.2);
        for (var u = ru0 + 0.45; u < ru1 - 0.1; u += 0.45) I.bar.add(F, u, dm / 2, Z2 + 2.28, 0.035, dm - 0.2, 0.04, [0.8, 0.7, 0.6]);
        // 衣桁に着物・文机・行灯・座布団
        var ku = (ru0 + ru1) / 2, kv = dm - 1.1;
        lbox(g.lacq, F, ku - 0.75, ku - 0.7, kv - 0.04, kv + 0.04, Z2, Z2 + 1.6, lin('#2a1410')); lbox(g.lacq, F, ku + 0.7, ku + 0.75, kv - 0.04, kv + 0.04, Z2, Z2 + 1.6, lin('#2a1410'));
        lbox(g.lacq, F, ku - 0.85, ku + 0.85, kv - 0.04, kv + 0.04, Z2 + 1.55, Z2 + 1.6, lin('#2a1410'));
        var kc = [[0.55, 0.1, 0.18], [0.12, 0.25, 0.45], [0.75, 0.55, 0.2]][F.seed % 3];
        I.cloth.add(F, ku, kv + 0.02, Z2 + 1.0, 1.5, 0.02, 1.1, kc);
        var du = ur - s * 0.6, dv = v2a + 1.0;
        lbox(g.lacq, F, du - 0.4, du + 0.4, dv - 0.22, dv + 0.22, Z2 + 0.3, Z2 + 0.34, lin('#3a2210'));
        I.plain.add(F, du - 0.1, dv, Z2 + 0.37, 0.22, 0.3, 0.04, [0.85, 0.8, 0.68]); I.plain.add(F, du + 0.2, dv, Z2 + 0.36, 0.1, 0.18, 0.03, [0.08, 0.08, 0.08]);
        zabuton(B, F, du, dv - 0.6, Z2, CUSH[(F.seed + 3) % 5]);
        andon(B, F, ur - s * 0.35, dm - 0.5, Z2);
      } else {
        var holes = [], nm = F.w > 7.5 ? 3 : (F.w > 5.6 ? 2 : 1), ww = nm === 1 ? 1.25 : 1.0, zc = (p.zH + 0.25 + p.zW) / 2;
        for (var k = 0; k < nm; k++) { var uc = -hw + F.w * (k + 0.5) / nm; holes.push([uc - ww / 2, uc + ww / 2, zc - 0.25, zc + 0.25]); }
        wallHoles(g.plaster, F, -hw, hw, 0.22, Z2, p.zW - 0.15, 1, holes, WALLC, 2);
        lbox(g.wood, F, ru0, ru1, v2a - 0.06, v2a, Z2, Z2 + 0.9, WOOD, { us: 1.2 });
        // 屋根裏(斜めの板)
        g.wood.face(F.P(ru0, 0.22, p.zW - 0.15), F.P(ru1, 0.22, p.zW - 0.15), F.P(ru1, p.vr, p.zR - 0.15), F.P(ru0, p.vr, p.zR - 0.15), F.N(0, 0.4, -1), [0, 0], [3, 0], [3, 2], [0, 2], [0.4, 0.33, 0.28]);
        g.wood.face(F.P(ru0, dm, p.zW - 0.15), F.P(ru1, dm, p.zW - 0.15), F.P(ru1, p.vr, p.zR - 0.15), F.P(ru0, p.vr, p.zR - 0.15), F.N(0, -0.4, -1), [0, 0], [3, 0], [3, 2], [0, 2], [0.4, 0.33, 0.28]);
        for (v = 1.6; v < dm - 0.3; v += 1.8) lbox(g.wood, F, ru0, ru1, v - 0.1, v + 0.1, p.zW - 0.4, p.zW - 0.15, WOODD, { us: 1.2 });
        // 箪笥・つづら・布団
        var tu = ur - s * 0.3;
        lbox(g.wood, F, Math.min(tu - 0.25, tu + 0.25), Math.max(tu - 0.25, tu + 0.25), v2a + 0.4, v2a + 1.5, Z2, Z2 + 1.05, WOOD, { us: 0.6 });
        for (var j = 0; j < 4; j++) { I.plain.add(F, tu - s * 0.255, v2a + 0.7, Z2 + 0.2 + j * 0.25, 0.01, 0.1, 0.03, [0.7, 0.55, 0.25]); I.plain.add(F, tu - s * 0.255, v2a + 1.2, Z2 + 0.2 + j * 0.25, 0.01, 0.1, 0.03, [0.7, 0.55, 0.25]); }
        for (j = 0; j < 4; j++) I.cloth.add(F, (ru0 + ru1) / 2, dm - 0.9, Z2 + 0.06 + j * 0.12, 1.0, 1.4, 0.11, [[0.85, 0.82, 0.75], [0.4, 0.15, 0.2], [0.2, 0.3, 0.45], [0.85, 0.75, 0.55]][j]);
        I.plain.add(F, (ru0 + ru1) / 2 + 0.9 * s, v2a + 2.6, Z2 + 0.2, 0.6, 0.4, 0.4, [0.55, 0.42, 0.25]);
        andon(B, F, p.bnd + dR * 0.4, v2a + 0.5, Z2);
      }
    }

    // ================= 当たり判定(全部の家・最初に作る。軽い) =================
    function bb4(P) { var b = [1e9, 1e9, -1e9, -1e9]; P.forEach(function (q) { b[0] = Math.min(b[0], q[0] - 0.3); b[1] = Math.min(b[1], q[1] - 0.3); b[2] = Math.max(b[2], q[0] + 0.3); b[3] = Math.max(b[3], q[1] + 0.3); }); return b; }
    function collide(F) {
      if (F.tei) { K.blockPoly(F.rect(-F.w / 2, F.w / 2, -0.1, F.d), F.fl - 3, F.fl + 12); return; }      // 料亭は 外から ながめる(門は しまっている)
      var p = rooms(F), hw = F.w / 2, dm = p.dm, d = F.d, fl = F.fl;
      if (F.jz) { var ja = F.jz * (hw + 0.2), jb = F.jz * (hw + 1.35); K.blockPoly(F.rect(Math.min(ja, jb), Math.max(ja, jb), 1.0, 2.4), fl - 4, fl + 3); }
      function blk(u0, u1, v0, v1, z0, z1) { K.blockPoly(F.rect(u0, u1, v0, v1), fl + (z0 === undefined ? -3 : z0), fl + (z1 === undefined ? 12 : z1)); }
      function srf(u0, u1, v0, v1, z) { K.surfPoly(F.rect(u0, u1, v0, v1), fl + z); }
      var oa = p.dOpen[0], ob = p.dOpen[1];
      if (oa > -hw + 0.01) blk(-hw, oa, -0.08, 0.32);
      if (ob < hw - 0.01) blk(ob, hw, -0.08, 0.32);
      p.bays.forEach(function (b) {
        if (b.k === 'dego') blk(b.u0, b.u1, -0.52, 0);
        if (b.k === 'lat' && p.inu) blk(b.u0, b.u1, -0.68, 0);
        if (b.k === 'lat' && p.koma) blk(b.u0, b.u1, -0.48, 0);
      });
      var latB = p.bays.filter(function (b) { return b.k === 'lat'; });
      if (F.typ === 1 && latB.length) blk(latB[0].u0, latB[0].u1, -0.62, 0);
      if (F.typ === 2 && latB.length) { var uc = (latB[0].u0 + latB[0].u1) / 2; blk(uc - 0.85, uc + 0.85, -1.5, -0.92, -3, 0.9); blk(uc + 0.93, uc + 1.07, -2.02, -1.88); }
      blk(-hw - 0.04, -hw + 0.2, 0, d); blk(hw - 0.2, hw + 0.04, 0, d); blk(-hw, hw, d - 0.22, d + 0.04);
      var bd = p.backDoor;
      blk(Math.min(p.tu0, p.tu1), bd - 0.42, dm - 0.12, dm + 0.08); blk(bd + 0.42, Math.max(p.tu0, p.tu1), dm - 0.12, dm + 0.08);
      // 床
      srf(p.tu0 - 0.04, p.tu1 + 0.04, -0.15, dm, 0.02);           // となりの床と少し重ねる(さかい目で落ちないように)
      if (p.shopD) srf(p.ru0 - 0.04, p.ru1 + 0.04, -0.15, p.shopD + 0.04, 0.02);
      var st = p.stair, hole = F.rect(st.u - 0.44, st.u + 0.44, st.v0 - 0.05, st.v1 - 0.02);
      function srfHole(u0, u1, v0, v1, z) {      // 階段の所はぬく(床が選ばれて階段を上がれなくなるので)
        var R4 = F.rect(u0, u1, v0, v1); SURF.push({ bb: bb4(R4), h: function (x, y) { return K.inPoly(x, y, R4) && !K.inPoly(x, y, hole) ? fl + z : null; } });
      }
      srfHole(p.ru0, p.ru1, Math.max(0.2, p.shopD), dm, p.FZ);
      srf(-hw, hw, dm - 0.04, d - 0.1, 0.04);
      // 道から入口へ(石段・坂)
      var zl = Math.min(frontZ(F, oa), frontZ(F, ob)), du = (oa + ob) / 2;
      K.surfPath([F.xy(du, -1.9), F.xy(du, -0.05)], Math.max(0.8, ob - oa), [zl + 0.02, fl + 0.02]);
      // 箱階段と2階
      K.surfPath([F.xy(st.u, st.v0 - 0.2), F.xy(st.u, st.v1)], 0.78, [fl + p.FZ, fl + p.Z2]);
      blk(st.u - 0.47, st.u - 0.4, st.v0 + 0.55, st.v1, p.FZ - 0.1, p.FZ + 0.9); blk(st.u + 0.4, st.u + 0.47, st.v0 + 0.55, st.v1, p.FZ - 0.1, p.FZ + 0.9);
      blk(st.u - 0.45, st.u + 0.45, st.v1 - 0.05, st.v1 + 0.08, p.FZ - 0.1, p.FZ + 2.2);
      srfHole(p.ru0, p.ru1, p.v2a, dm - 0.15, p.Z2);
      if (!F.sty) blk(p.ru0, p.ru1, 0.2, p.v2a - 0.04, p.Z2 - 0.4, p.Z2 + 3);
      blk(p.bnd - 0.1, p.bnd + 0.1, 0.25, dm, p.Z2 - 0.45, p.Z2 + 3);
      // 台所・井戸・床の間
      var kit = p.kit, di = -Math.sign(p.uo), ka = Math.min(p.uo, p.uo + di * 0.8), kb = Math.max(p.uo, p.uo + di * 0.8);
      blk(ka, kb, kit.kam[0], kit.kam[1], -1, 1.5);
      if (kit.sink) blk(ka, kb, kit.sink[0], kit.sink[1], -1, 1.5);
      if (kit.jar) blk(ka, kb, kit.jar - 0.3, kit.jar + 0.3, -1, 1.5);
      var wu = p.uo + di * 0.55; blk(wu - 0.45, wu + 0.45, kit.well - 0.45, kit.well + 0.45, -1, 2);
      var s = Math.sign(p.ur); blk(Math.min(p.ur, p.ur - s * 0.82), Math.max(p.ur, p.ur - s * 0.82), p.toko.v0, p.toko.v1, p.FZ - 0.3, p.FZ + 2);
      p.coll = true;
    }

    // ================= 遠くの家(あっさりの形) =================
    var MFAR = new THREE.MeshLambertMaterial({ map: K.T && K.T.kyo ? K.T.kyo : null, vertexColors: true, emissive: 0xffb060, emissiveIntensity: 0 });
    if (K.T && K.T.kyoE) MFAR.emissiveMap = K.T.kyoE; NIGHT.push([MFAR, 0.9]); FZ.hika(MFAR, 0);
    var MFARR = new THREE.MeshLambertMaterial({ map: T.tile, vertexColors: true }); FZ.hika(MFARR, 0);
    function houseFar(F, gw, gr) {
      if (F.tei) { houseFar(F.f2, gw, gr); var h2 = F.w / 2, bk = [0.12, 0.1, 0.1]; gw.face(F.P(-h2, 0, -0.6), F.P(h2, 0, -0.6), F.P(h2, 0, 1.95), F.P(-h2, 0, 1.95), F.N(0, -1, 0), [0.02, 0.02], [0.03, 0.02], [0.03, 0.03], [0.02, 0.03], bk); gr.face(F.P(-h2, -0.36, 1.95), F.P(h2, -0.36, 1.95), F.P(h2, 0.3, 2.25), F.P(-h2, 0.3, 2.25), F.N(0, -0.4, 1), [0, 0], [F.w / 3, 0], [F.w / 3, 0.2], [0, 0.2], WHITE); return; }
      var p = plan(F), hw = F.w / 2, zW = p.zW, dm = p.dm, zEf = zW - p.pitch * p.ovF, zEb = zW - p.pitch * p.ovB;
      var vb = F.sty ? 0 : -3.2 * 0.4;
      gw.face(F.P(-hw, 0, 0), F.P(hw, 0, 0), F.P(hw, 0, zW), F.P(-hw, 0, zW), F.N(0, -1, 0), [0, (0 - vb) / 6.4], [F.w / 6, (0 - vb) / 6.4], [F.w / 6, (zW - vb) / 6.4], [0, (zW - vb) / 6.4], WHITE);
      [-1, 1].forEach(function (sd) { gw.face(F.P(sd * hw, 0, 0), F.P(sd * hw, dm, 0), F.P(sd * hw, dm, zW), F.P(sd * hw, 0, zW), F.N(sd, 0, 0), [0.02, 0.02], [0.03, 0.02], [0.03, 0.03], [0.02, 0.03], [1.1, 1.08, 1.0]); });
      gw.face(F.P(-hw, dm, 0), F.P(hw, dm, 0), F.P(hw, dm, zW), F.P(-hw, dm, zW), F.N(0, 1, 0), [0.02, 0.02], [0.03, 0.02], [0.03, 0.03], [0.02, 0.03], [1.1, 1.08, 1.0]);
      gr.face(F.P(-hw, -p.ovF, zEf), F.P(hw, -p.ovF, zEf), F.P(hw, p.vr, p.zR), F.P(-hw, p.vr, p.zR), F.N(0, -0.4, 1), [0, 0], [F.w / 3, 0], [F.w / 3, 2], [0, 2], WHITE);
      gr.face(F.P(-hw, dm + p.ovB, zEb), F.P(hw, dm + p.ovB, zEb), F.P(hw, p.vr, p.zR), F.P(-hw, p.vr, p.zR), F.N(0, 0.4, 1), [0, 0], [F.w / 3, 0], [F.w / 3, 2], [0, 2], WHITE);
      gr.face(F.P(-hw, -1.05, p.zH - 0.36), F.P(hw, -1.05, p.zH - 0.36), F.P(hw, 0, p.zH), F.P(-hw, 0, p.zH), F.N(0, -0.4, 1), [0, 0], [F.w / 3, 0], [F.w / 3, 0.4], [0, 0.4], WHITE);
      [-1, 1].forEach(function (sd) { gw.tri(F.P(sd * hw, 0, zW), F.P(sd * hw, dm, zW), F.P(sd * hw, p.vr, p.zR), F.N(sd, 0, 0), F.N(sd, 0, 0), F.N(sd, 0, 0), [0.02, 0.02], [0.03, 0.02], [0.025, 0.03], [1.1, 1.08, 1.0]); });
    }

    // ================= 区画(となりの家 6 けん) =================
    var NOSH = { andon: 1, andonM: 1, oku: 1, sode: 1, shoji: 1, noren: 1, sudare: 1, bamboo: 1, glass: 1, dark: 1, sky: 1, shaft: 1, lamp: 1, menu: 1, ranma: 1 };
    function newB() {
      var g = {};
      ['wood', 'plaster', 'tile', 'rock', 'stone', 'plain', 'shoji', 'bamboo', 'sudare', 'noren', 'kanban', 'menu', 'glass', 'dark', 'copper', 'lamp', 'tatami', 'hinoki', 'tataki', 'moss', 'fusuma', 'scroll', 'ranma', 'lacq', 'sky', 'shaft', 'ha', 'sode', 'andon', 'andonM'].forEach(function (k) { g[k] = new G(); });
      var i = {
        bar: new IC(GEO.box, MI.bar), barP: new IC(GEO.box, MI.barP), rafter: new IC(GEO.box, MI.rafter, false), plain: new IC(GEO.box, MI.plain), cyl: new IC(GEO.cyl8, MI.plain),
        sph: new IC(GEO.sph, MI.plain), jar: new IC(GEO.cyl12, MI.ceramic), ceramic: new IC(GEO.bowl, MI.ceramic), leaf: new IC(GEO.ico, MI.leaf), lamp: new IC(GEO.lantern, M.lamp, false),
        chou: new IC(GEO.lantern, MI.chou, false), chouR: new IC(GEO.lantern, MI.chouR, false), kasa: new IC(GEO.kasa, MI.kasa),
        back: new IC(GEO.box, M.oku, false), cone: new IC(GEO.cone8, MI.cloth), stone: new IC(GEO.cyl8, MI.stone), cloth: new IC(GEO.box, MI.cloth)
      };
      return { g: g, i: i, backs: [] };
    }
    function finishB(B, grp, naka) {
      var tris = 0;
      Object.keys(B.g).forEach(function (k) { var gg = B.g[k]; if (!gg.p.length) return; tris += gg.size(); var m = gg.mesh((naka && MN[k]) || M[k], !NOSH[k]); grp.add(m); });
      Object.keys(B.i).forEach(function (k) {
        var ic = B.i[k]; if (naka && MIN[k]) ic.mat = MIN[k]; var m = ic.mesh(); if (!m) return; grp.add(m);
        var per = ic.geo.index ? ic.geo.index.count / 3 : ic.geo.attributes.position.count / 3; tris += per * ic.ms.length;
      });
      return tris;
    }
    function disposeGrp(grp) { if (!grp) return; grp.traverse(function (o) { if (o.geometry && o.geometry !== GEO.box && !isShared(o.geometry)) o.geometry.dispose(); if (o.isInstancedMesh) o.dispose && o.dispose(); }); if (grp.parent) grp.parent.remove(grp); }
    function isShared(geo) { for (var k in GEO) if (GEO[k] === geo) return true; return false; }
    var CH = [], ROOT = new THREE.Group(); scene.add(ROOT);
    (function () {
      var cur = null;
      HOUSES.forEach(function (F, i) {
        var prev = HOUSES[i - 1];
        if (!cur || cur.hs.length >= 6 || Math.hypot(F.cx - prev.cx, F.cy - prev.cy) > 11) { cur = { hs: [], id: CH.length, near: null }; CH.push(cur); }
        cur.hs.push(F); F.ch = cur;
      });
      CH.forEach(function (c) {
        var x = 0, y = 0, z = 0; c.hs.forEach(function (F) { x += F.cx; y += F.cy; z += F.fl; }); c.cx = x / c.hs.length; c.cy = y / c.hs.length; c.cz = z / c.hs.length;
        var gw = new G(), gr = new G(); c.hs.forEach(function (F) { houseFar(F, gw, gr); });
        c.far = new THREE.Group(); var m1 = gw.mesh(MFAR), m2 = gr.mesh(MFARR); c.far.add(m1); c.far.add(m2); ROOT.add(c.far);
        c.farTris = gw.size() + gr.size();
      });
    })();
    HOUSES.forEach(function (F) { try { collide(F); } catch (e) { console.error('kyoto collide', e); } });
    function buildNear(c) {
      var t0 = performance.now(), B = newB();
      c.hs.forEach(function (F) { try { houseExt(F, B); } catch (e) { console.error('kyoto ext', e); } });
      var grp = new THREE.Group(); c.tris = finishB(B, grp); ROOT.add(grp); c.near = grp;
      c.backIM = B.i.back.im; c.backs = B.backs;
      c.backs.forEach(function (q) { var F = q[0]; (F.backRefs = F.backRefs || []).push([c.backIM, q[1], B.i.back.ms[q[1]].clone()]); if (F.inner) setBack(F, false); });
      STAT.lastBuild = Math.round(performance.now() - t0);
    }
    var ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
    function setBack(F, vis) {
      (F.backRefs || []).forEach(function (r) { if (!r[0]) return; r[0].setMatrixAt(r[1], vis ? r[2] : ZERO); r[0].instanceMatrix.needsUpdate = true; });
    }
    function dropNear(c) {
      c.hs.forEach(function (F) { F.backRefs = []; });
      disposeGrp(c.near); c.near = null; c.backIM = null;
    }

    // ================= 道(石段の坂・石だたみの小道・側溝・街灯・道しるべ) =================
    function VW(x, y, z) { return new THREE.Vector3(x, z, -y); }
    var UPN = new THREE.Vector3(0, 1, 0);
    var TREADS = [];      // 坂の石段の1段ずつ [坂の何番目の区間, はじまり, おわり, 高さ](飾りが 段の上に ぴったり置くのに使う)
    function buildStreet() {
      var DOORS = HOUSES.map(function (F) { var p = plan(F); return F.xy(F.tei ? Z.teiGate(F) : (p.dOpen[0] + p.dOpen[1]) / 2, -0.6); });
      // 夜に 石だたみを照らす灯り: 店先・門・提灯・街灯 [x, y, 強さ, 広がり]
      var AKARI = []; HOUSES.forEach(function (F, i) { var p = plan(F), d = DOORS[i]; AKARI.push([d[0], d[1], F.tei ? 0.95 : (p.shop ? 0.95 : (F.typ === 3 ? 0.55 : 0.12)), p.shop ? 1.9 : 1.5]); });
      function hiAt(x, y) { var h = 0.02; for (var i = 0; i < AKARI.length; i++) { var a = AKARI[i], dx = x - a[0], dy = y - a[1]; if (dx > 8 || dx < -8 || dy > 8 || dy < -8) continue; h += a[2] * Math.exp(-(dx * dx + dy * dy) / (a[3] * a[3])); } return Math.min(1.5, h); }
      function hiG(g) { g.h = []; for (var i = 0; i < g.p.length; i += 3) g.h.push(hiAt(g.p[i], -g.p[i + 2])); }
      var NAG = 1, NS = 1, NO0 = 1.55, NO1 = 2.3;      // 石の縁の流れ: 花見小路の向こうの小道(kySide[0])の北がわ
      var geta = new G();
      var gs = new G(), gr = new G(), gp = new G(), post = new IC(GEO.box, MI.bar), lampI = new IC(GEO.box, M.lamp, false), capI = new IC(new THREE.ConeGeometry(0.5, 1, 4), MI.plain);
      function hz(x, y) { var h = laneH(x, y, 1.2); return (h === null ? hTerr(x, y) : h) + 0.05; }
      LANES.forEach(function (L) {
        var P = L.pts, W2 = L.w / 2 + 0.72;
        for (var i = 1; i < P.length; i++) {
          var a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len, nx = -uy, ny = ux;
          function pt(s, t) { return [a[0] + ux * s + nx * t, a[1] + uy * s + ny * t]; }
          var nag = LANES.indexOf(L) === NAG;
          if (L.main) {
            var R = W2 + 0.4, sA = Math.min(R * 0.85, len / 2 - 1), sB = len - sA, s00 = L.acc[i - 1], zA = profAt(L, s00) + 0.05, zB = profAt(L, s00 + len) + 0.05;
            var zAt = function (s) { return profAt(L, s00 + s) + 0.05; };
            var st = sA, zt = zA, r = 0.15;
            var tread = function (s0, s1, z) { TREADS.push([i, s0, s1, z]);
              var q0 = pt(s0, -W2), q1 = pt(s1, -W2), q2 = pt(s1, W2), q3 = pt(s0, W2);
              var kn = 0.3, cut = s1 - s0 > 0.55 ? s0 + kn : s0, ns = Math.max(1, Math.ceil((s1 - cut) / 1.1)), nt = 8, li = [];
              for (var y1 = 0; y1 < ns; y1++) for (var x1 = 0; x1 < nt; x1++) { var sa = cut + (s1 - cut) * y1 / ns, sb = cut + (s1 - cut) * (y1 + 1) / ns, ta = -W2 + 2 * W2 * x1 / nt, tb = -W2 + 2 * W2 * (x1 + 1) / nt; q0 = pt(sa, ta); q1 = pt(sb, ta); q2 = pt(sb, tb); q3 = pt(sa, tb); gs.face(VW(q0[0], q0[1], z), VW(q1[0], q1[1], z), VW(q2[0], q2[1], z), VW(q3[0], q3[1], z), UPN, [ta / 2.4, sa / 2.4], [ta / 2.4, sb / 2.4], [tb / 2.4, sb / 2.4], [tb / 2.4, sa / 2.4], WHITE); }
              if (cut > s0) for (var t0 = -W2, kk = 0; t0 < W2 - 0.05; kk++) { var t1 = Math.min(W2, t0 + 1.05 + ((kk * 7 + Math.floor(s0 * 3)) % 5) * 0.12), c1 = 0.9 + ((kk * 5 + Math.floor(s0 * 7)) % 4) * 0.06; if (W2 - t1 < 0.35) t1 = W2; var e0 = pt(s0, t0 + 0.008), e1 = pt(cut - 0.012, t0 + 0.008), e2 = pt(cut - 0.012, t1 - 0.008), e3 = pt(s0, t1 - 0.008); geta.face(VW(e0[0], e0[1], z + 0.006), VW(e1[0], e1[1], z + 0.006), VW(e2[0], e2[1], z + 0.006), VW(e3[0], e3[1], z + 0.006), UPN, [t0 * 0.42, 0.13], [t0 * 0.42, 0.2], [t1 * 0.42, 0.2], [t1 * 0.42, 0.13], [c1, c1, c1 * 0.98]); t0 = t1; }
              if (cut > s0) { q0 = pt(s0, -W2); q1 = pt(cut, -W2); q2 = pt(cut, W2); q3 = pt(s0, W2); geta.face(VW(q0[0], q0[1], z), VW(q1[0], q1[1], z), VW(q2[0], q2[1], z), VW(q3[0], q3[1], z), UPN, [0, 0.13], [0, 0.14], [0.01, 0.14], [0.01, 0.13], [0.22, 0.22, 0.2]); }
              [-1, 1].forEach(function (sd) {
                e0 = pt(s0, sd * W2); e1 = pt(s1, sd * W2); var zg = Math.min(hTerr(e0[0], e0[1]), hTerr(e1[0], e1[1])) - 0.3;
                if (z - zg > 0.1) gr.face(VW(e0[0], e0[1], zg), VW(e1[0], e1[1], zg), VW(e1[0], e1[1], z), VW(e0[0], e0[1], z), new THREE.Vector3(nx * sd, 0, -ny * sd), [s0 / 1.5, 0], [s1 / 1.5, 0], [s1 / 1.5, 0.3], [s0 / 1.5, 0.3], STONED);
              });
            };
            var riser = function (s, z0, z1) {
              var q0 = pt(s, -W2), q1 = pt(s, W2);
              q0 = pt(s + 0.012, -W2); q1 = pt(s + 0.012, W2); geta.face(VW(q0[0], q0[1], z0), VW(q1[0], q1[1], z0), VW(q1[0], q1[1], z1 - 0.004), VW(q0[0], q0[1], z1 - 0.004), new THREE.Vector3(-ux, 0, uy), [0, 0.45], [0.01, 0.45], [0.01, 0.46], [0, 0.46], [0.16, 0.16, 0.15]);
              for (var t0 = -W2, kk = 0; t0 < W2 - 0.05; kk++) { var t1 = Math.min(W2, t0 + 1.05 + ((kk * 7 + Math.floor(s * 3)) % 5) * 0.12), c1 = 0.62 + ((kk * 5 + Math.floor(s * 7)) % 4) * 0.05; if (W2 - t1 < 0.35) t1 = W2; q0 = pt(s, t0 + 0.006); q1 = pt(s, t1 - 0.006); geta.face(VW(q0[0], q0[1], z0), VW(q1[0], q1[1], z0), VW(q1[0], q1[1], z1), VW(q0[0], q0[1], z1), new THREE.Vector3(-ux, 0, uy), [t0 * 0.42, 0.45], [t1 * 0.42, 0.45], [t1 * 0.42, 0.45 + (z1 - z0) / 2.4], [t0 * 0.42, 0.45 + (z1 - z0) / 2.4], [c1, c1, c1 * 0.97]); t0 = t1; }
            };
            for (var s = sA + 0.2; s < sB; s += 0.2) {
              var need = zAt(s) - zt;
              if (need > 0.02) { tread(st, s, zt); var nz = zt + r * Math.ceil(need / r); riser(s, zt, nz); zt = nz; st = s; }
            }
            tread(st, sB, zt); if (zB - zt > 0.02) riser(sB, zt, zB);
          } else {
            var n = Math.max(1, Math.ceil(len / 1.2)), NT = [-W2, -W2 * 0.62, -W2 * 0.3, 0, W2 * 0.3, W2 * 0.62, W2];
            for (var k = 0; k < n; k++) {
              var s0 = len * k / n, s1 = len * (k + 1) / n;
              NT.slice(1).map(function (b1, m1) { return [NT[m1], b1]; }).forEach(function (tt) {
                var q0 = pt(s0, tt[0]), q1 = pt(s1, tt[0]), q2 = pt(s1, tt[1]), q3 = pt(s0, tt[1]);
                var za = profAt(L, L.acc[i - 1] + s0) + 0.05, zb2 = profAt(L, L.acc[i - 1] + s1) + 0.05;
                gs.face(VW(q0[0], q0[1], za), VW(q1[0], q1[1], zb2), VW(q2[0], q2[1], zb2), VW(q3[0], q3[1], za), UPN, [tt[0] / 2.4, s0 / 2.4], [tt[0] / 2.4, s1 / 2.4], [tt[1] / 2.4, s1 / 2.4], [tt[1] / 2.4, s0 / 2.4], WHITE);
              });
              [-1, 1].forEach(function (sd) {        // 道のはしが土より高い所は石垣でふさぐ
                var e0 = pt(s0, sd * W2), e1 = pt(s1, sd * W2), z0 = profAt(L, L.acc[i - 1] + s0) + 0.05, z1 = profAt(L, L.acc[i - 1] + s1) + 0.05, t0 = hTerr(e0[0], e0[1]), t1 = hTerr(e1[0], e1[1]);
                if (Math.max(z0 - t0, z1 - t1) > 0.06) gr.face(VW(e0[0], e0[1], Math.min(t0, z0) - 0.3), VW(e1[0], e1[1], Math.min(t1, z1) - 0.3), VW(e1[0], e1[1], z1), VW(e0[0], e0[1], z0), new THREE.Vector3(nx * sd, 0, -ny * sd), [s0 / 1.5, 0], [s1 / 1.5, 0], [s1 / 1.5, 0.4], [s0 / 1.5, 0.4], STONED);
              });
              [-1, 1].forEach(function (sd) {      // 側溝(石のふた)と縁石
                if (nag && sd === NS && s0 > 5 && s1 < len - 8) return;
                var c0 = L.w / 2 + 0.02, c1 = L.w / 2 + 0.3;
                var e = [pt(s0, sd * c0), pt(s1, sd * c0), pt(s1, sd * c1), pt(s0, sd * c1)];
                var ga = profAt(L, L.acc[i - 1] + s0) + 0.065, gb = profAt(L, L.acc[i - 1] + s1) + 0.065;
                gp.face(VW(e[0][0], e[0][1], ga), VW(e[1][0], e[1][1], gb), VW(e[2][0], e[2][1], gb), VW(e[3][0], e[3][1], ga), UPN, [0, 0], [1, 0], [1, 1], [0, 1], (k % 2) ? lin('#77736c') : lin('#6c6862'));
                var m0 = pt(s0, sd * (c0 + 0.13)), m1 = pt(s1, sd * (c0 + 0.13));
                gp.face(VW(m0[0], m0[1], ga + 0.002), VW(m1[0], m1[1], gb + 0.002), VW(m1[0] + nx * 0.02, m1[1] + ny * 0.02, gb + 0.002), VW(m0[0] + nx * 0.02, m0[1] + ny * 0.02, ga + 0.002), UPN, [0, 0], [1, 0], [1, 1], [0, 1], lin('#2a2826'));
              });
            }
          }
          // 街灯(木の柱に行灯)
          for (var sl = 6; sl < len - 4; sl += 17) {
            var sd2 = nag ? -NS : ((Math.floor(sl / 17) + i) % 2 ? 1 : -1), q = pt(sl, sd2 * (L.w / 2 - 0.3));
            for (var tries = 0; tries < 6 && DOORS.some(function (dp) { return Math.hypot(dp[0] - q[0], dp[1] - q[1]) < 2.2; }); tries++) q = pt(sl + (tries + 1) * 0.9, sd2 * (L.w / 2 - 0.3));      // 入口の前はさける
            if (DOORS.some(function (dp) { return Math.hypot(dp[0] - q[0], dp[1] - q[1]) < 2.2; })) continue;      // 2026-12-14 よけきれないときは 立てない(入口をふさいで 入れない家があった)
            var zq = laneH(q[0], q[1], 1.5); if (zq === null) zq = hTerr(q[0], q[1]);
            var ya = Math.atan2(uy, ux), wc2 = [0.34, 0.3, 0.27]; AKARI.push([q[0], q[1], 1.0, 2.1]);
            post.addW(VW(q[0], q[1], zq + 1.2), ya, 0.11, 0.11, 2.4, wc2); post.addW(VW(q[0], q[1], zq + 0.12), ya, 0.2, 0.2, 0.26, [0.5, 0.5, 0.5]); post.addW(VW(q[0], q[1], zq + 2.42), ya, 0.36, 0.36, 0.045, wc2);
            lampI.addW(VW(q[0], q[1], zq + 2.68), ya, 0.25, 0.25, 0.46, null);
            [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k3) { var ox = k3[0] * 0.14, oy = k3[1] * 0.14; post.addW(VW(q[0] + ux * ox + nx * oy, q[1] + uy * ox + ny * oy, zq + 2.68), ya, 0.03, 0.03, 0.5, wc2); });
            [2.56, 2.8].forEach(function (h3) { [-1, 1].forEach(function (k3) { post.addW(VW(q[0] + nx * 0.135 * k3, q[1] + ny * 0.135 * k3, zq + h3), ya, 0.28, 0.014, 0.018, wc2); post.addW(VW(q[0] + ux * 0.135 * k3, q[1] + uy * 0.135 * k3, zq + h3), ya, 0.014, 0.28, 0.018, wc2); }); });
            capI.addW(VW(q[0], q[1], zq + 3.04), ya + Math.PI / 4, 0.62, 0.62, 0.2, [0.12, 0.11, 0.11]);
            (function (qx, qy) { BLOCK.push({ bb: [qx - 0.3, qy - 0.3, qx + 0.3, qy + 0.3], z0: -99, z1: 999, f: function (x, y) { return Math.hypot(x - qx, y - qy) < 0.22; } }); })(q[0], q[1]);
          }
        }
        if (L.main) P.forEach(function (v) {        // 曲がり角の踊り場
          var zv = profAt(L, L.acc[P.indexOf(v)]) + 0.05, R2 = W2 + 0.45, n2 = 24;
          for (var j = 0; j < n2; j++) {
            var a0 = j / n2 * TAU, a1 = (j + 1) / n2 * TAU, p0 = [v[0] + Math.cos(a0) * R2, v[1] + Math.sin(a0) * R2], p1 = [v[0] + Math.cos(a1) * R2, v[1] + Math.sin(a1) * R2];
            gs.tri(VW(v[0], v[1], zv + 0.01), VW(p0[0], p0[1], zv + 0.01), VW(p1[0], p1[1], zv + 0.01), UPN, UPN, UPN, [v[0] / 2.4, v[1] / 2.4], [p0[0] / 2.4, p0[1] / 2.4], [p1[0] / 2.4, p1[1] / 2.4], WHITE);
            var zg = Math.min(hTerr(p0[0], p0[1]), hTerr(p1[0], p1[1])) - 0.3;
var um = R2 * a0 / 2.4, un = R2 * a1 / 2.4; geta.face(VW(p0[0], p0[1], zg), VW(p1[0], p1[1], zg), VW(p1[0], p1[1], zv + 0.01), VW(p0[0], p0[1], zv + 0.01), new THREE.Vector3(Math.cos((a0 + a1) / 2), 0, -Math.sin((a0 + a1) / 2)), [um, zg / 2.4], [un, zg / 2.4], [un, zv / 2.4], [um, zv / 2.4], [0.7, 0.7, 0.68]);
          }
        });
      });
      var grp = new THREE.Group();
      (function () {
        var L = LANES[NAG], a = L.pts[0], b = L.pts[1], len = L.acc[1], ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, doors = [];
        HOUSES.forEach(function (F, i) { var d = DOORS[i], s = (d[0] - a[0]) * ux + (d[1] - a[1]) * uy, o = ((d[0] - a[0]) * -uy + (d[1] - a[1]) * ux) * NS, p = plan(F); if (o > 1 && o < 3.6 && s > 3 && s < len - 5) doors.push({ s: s, w: F.tei ? 1.9 : Math.max(1.0, p.dOpen[1] - p.dOpen[0]) }); });
        var st2 = new IC(GEO.cyl8, MI.stone), R = Z.nagare(L, NS, NO0, NO1, 6, len - 9, doors, grp, { VW: VW, I: { stone: st2 } });
        hiG(R.ishi); hiG(R.mizu); [[R.ishi, M.stone], [R.ha, M.ha], [R.mizu, R.mizuM], [R.miki, M.wood], [R.yanagi, M.ha]].forEach(function (q) { STAT.streetTris += q[0].size(); var m = q[0].mesh(q[1]); if (m) { m.castShadow = q[1] === M.ha || q[1] === M.wood; grp.add(m); } }); grp.add(st2.mesh());
      })();
      hiG(gs); hiG(gr); hiG(geta); STAT.streetTris += gs.size() + gr.size() + gp.size() + geta.size();
      [geta.mesh(M.stone), gs.mesh(M.stone), gr.mesh(M.rock), gp.mesh(M.plain), post.mesh(), lampI.mesh(), capI.mesh()].forEach(function (m) { if (m) { m.castShadow = false; grp.add(m); } });
      ROOT.add(grp);
      // 道しるべ(坂の下)
      var L0 = W.kyLane[0], L1 = W.kyLane[1], ang = Math.atan2(L1[1] - L0[1], L1[0] - L0[0]), sx = L0[0] + Math.cos(ang + Math.PI / 2) * 4.2, sy = L0[1] + Math.sin(ang + Math.PI / 2) * 4.2;
      var tex = cvs(128, 512, function (g2, w, h) {
        g2.fillStyle = '#8d8a83'; g2.fillRect(0, 0, w, h); for (var k2 = 0; k2 < 900; k2++) { g2.fillStyle = 'rgba(0,0,0,' + Math.random() * 0.12 + ')'; g2.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        g2.fillStyle = '#2b2925'; g2.font = 'bold 84px "Hiragino Mincho ProN", serif'; g2.textAlign = 'center'; KD['道しるべの字'].split('').forEach(function (c, k2) { g2.fillText(c, w / 2, 120 + k2 * 120); });
      }, false);
      var stone = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.7, 0.42), [M.plain, M.plain, M.plain, M.plain, new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 }), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.95 })]);
      stone.position.copy(VW(sx, sy, hTerr(sx, sy) + 0.85)); stone.rotation.y = -ang + Math.PI / 2; stone.castShadow = true; ROOT.add(stone);
      BLOCK.push({ bb: [sx - 0.4, sy - 0.4, sx + 0.4, sy + 0.4], z0: -99, z1: 999, f: function (x, y) { return Math.hypot(x - sx, y - sy) < 0.32; } });
    }

    // ================= 五重塔(八坂の塔のような) =================
    function buildPagoda(px, py) {
      var zb = -1e9; [[-7, -7], [7, -7], [7, 7], [-7, 7], [0, 0]].forEach(function (q) { zb = Math.max(zb, hTerr(px + q[0], py + q[1])); }); zb += 0.1;
      var Fp = new Fr([px, py, 0, 0, 0, zb, 0, 0, 7, 0, 0]);
      var B = newB(), g = B.g, I = B.i;
      var bronzeC = new IC(GEO.cyl12, M.bronze), bronzeS = new IC(GEO.sph, M.bronze), goldS = new IC(GEO.sph, M.gold), bell = new IC(GEO.cyl8, M.bronze);
      var VERM = lin('#a1402a'), DARKW = lin('#2c1e16'), GREENW = lin('#3b6a4a'), OCH = lin('#d0a64e');
      // 基壇と石段
      lbox(g.rock, Fp, -7.2, 7.2, -7.2, 7.2, -2.5, 0.6, STONE, { us: 2 });
      lbox(g.stone, Fp, -6.1, 6.1, -6.1, 6.1, 0.6, 1.1, STONE, { us: 2.4 });
      for (var k = 0; k < 6; k++) lbox(g.rock, Fp, -1.6, 1.6, -7.2 - (6 - k) * 0.4, -7.2 - (5 - k) * 0.4 + (k === 5 ? 1.2 : 0), -2.0, 0.18 + k * 0.155, STONE, { us: 1.2 });
      var zc = 1.1, TAUQ = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
      function side(sd) { return [[0, -1, 1, 0], [1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1]][sd]; }     // 外向き (ou,ov) と 横向き (au,av)
      for (var t = 0; t < 5; t++) {
        var hw = 3.25 - t * 0.24, hb = t === 0 ? 3.6 : 3.1, z0 = zc, z1 = zc + hb, E = hw + 2.55 - t * 0.12;
        if (t > 0) {     // 縁(高欄)
          for (var sd = 0; sd < 4; sd++) {
            var S = side(sd), ex = hw + 0.75;
            var cu0 = S[0] * (hw + 0.1) - S[2] * ex, cu1 = S[0] * ex + S[2] * ex, cv0 = S[1] * (hw + 0.1) - S[3] * ex, cv1 = S[1] * ex + S[3] * ex;
            lbox(g.wood, Fp, Math.min(cu0, cu1), Math.max(cu0, cu1), Math.min(cv0, cv1), Math.max(cv0, cv1), z0 - 0.14, z0, DARKW, { us: 1 });
            for (var q = -1; q <= 1.001; q += 0.25) { var pu = S[0] * (ex - 0.05) + S[2] * q * (ex - 0.05), pv = S[1] * (ex - 0.05) + S[3] * q * (ex - 0.05); I.plain.add(Fp, pu, pv, z0 + 0.4, 0.09, 0.09, 0.8, VERM); }
            var ru = S[0] * (ex - 0.05), rv = S[1] * (ex - 0.05);
            [0.78, 0.42].forEach(function (zz) { I.plain.add(Fp, ru, rv, z0 + zz, S[2] ? 2 * ex : 0.07, S[3] ? 2 * ex : 0.07, 0.07, VERM); });
            goldS.add(Fp, S[0] * (ex - 0.05) + S[2] * (ex - 0.05), S[1] * (ex - 0.05) + S[3] * (ex - 0.05), z0 + 0.9, 0.13, 0.13, 0.16);
          }
        }
        // 身舎: 柱・白壁・扉・連子窓・貫
        var posts = [-hw, -hw / 3, hw / 3, hw];
        for (sd = 0; sd < 4; sd++) {
          var S2 = side(sd), wi = hw - 0.12;
          for (var b = 0; b < 3; b++) {
            var a0 = posts[b] + 0.16, a1 = posts[b + 1] - 0.16;
            var P0 = function (x, z) { return Fp.P(S2[0] * wi + S2[2] * x, S2[1] * wi + S2[3] * x, z); };
            var NN = Fp.N(S2[0], S2[1], 0);
            if (b === 1) {
              g.wood.face(P0(a0, z0 + 0.1), P0(a1, z0 + 0.1), P0(a1, z1 - 0.45), P0(a0, z1 - 0.45), NN, [0, 0], [1, 0], [1, 2], [0, 2], DARKW);
              for (var r1 = 0; r1 < 5; r1++) for (var c1 = 0; c1 < 4; c1++) I.plain.add(Fp, S2[0] * (wi + 0.02) + S2[2] * lerp(a0 + 0.15, a1 - 0.15, c1 / 3), S2[1] * (wi + 0.02) + S2[3] * lerp(a0 + 0.15, a1 - 0.15, c1 / 3), z0 + 0.5 + r1 * (hb - 1.2) / 4, 0.06, 0.06, 0.06, OCH);
            } else {
              g.plaster.face(P0(a0, z0 + 0.1), P0(a1, z0 + 0.1), P0(a1, z1 - 0.45), P0(a0, z1 - 0.45), NN, [0, 0], [1, 0], [1, 1.5], [0, 1.5], SHIRO);
              var wz0 = z0 + hb * 0.38, wz1 = z1 - 0.7;
              g.dark.face(Fp.P(S2[0] * (wi + 0.01) + S2[2] * (a0 + 0.12), S2[1] * (wi + 0.01) + S2[3] * (a0 + 0.12), wz0), Fp.P(S2[0] * (wi + 0.01) + S2[2] * (a1 - 0.12), S2[1] * (wi + 0.01) + S2[3] * (a1 - 0.12), wz0), Fp.P(S2[0] * (wi + 0.01) + S2[2] * (a1 - 0.12), S2[1] * (wi + 0.01) + S2[3] * (a1 - 0.12), wz1), Fp.P(S2[0] * (wi + 0.01) + S2[2] * (a0 + 0.12), S2[1] * (wi + 0.01) + S2[3] * (a0 + 0.12), wz1), NN, [0, 0], [1, 0], [1, 1], [0, 1], WHITE);
              for (var x = a0 + 0.2; x < a1 - 0.15; x += 0.12) I.plain.add(Fp, S2[0] * (wi + 0.05) + S2[2] * x, S2[1] * (wi + 0.05) + S2[3] * x, (wz0 + wz1) / 2, S2[2] ? 0.05 : 0.07, S2[3] ? 0.05 : 0.07, wz1 - wz0, GREENW);
            }
          }
          posts.forEach(function (pp) { I.plain.add(Fp, S2[0] * hw + S2[2] * pp, S2[1] * hw + S2[3] * pp, (z0 + z1) / 2, 0.3, 0.3, hb, VERM); });
          [[z0 + 0.55, 0.16], [z1 - 0.3, 0.3]].forEach(function (bm) { I.plain.add(Fp, S2[0] * (hw + 0.02), S2[1] * (hw + 0.02), bm[0], S2[2] ? 2 * hw + 0.3 : 0.24, S2[3] ? 2 * hw + 0.3 : 0.24, bm[1], VERM); });
          I.plain.add(Fp, S2[0] * (hw + 0.05), S2[1] * (hw + 0.05), z1 + 0.07, S2[2] ? 2 * hw + 0.6 : 0.42, S2[3] ? 2 * hw + 0.6 : 0.42, 0.15, VERM);
          // 組物(三手先)
          posts.forEach(function (pp) {
            for (var k2 = 0; k2 < 3; k2++) {
              var o = hw + 0.12 + k2 * 0.36, zz = z1 + 0.25 + k2 * 0.3, bu = S2[0] * o + S2[2] * pp, bv = S2[1] * o + S2[3] * pp;
              I.plain.add(Fp, bu, bv, zz, 0.28, 0.28, 0.2, DARKW);
              I.plain.add(Fp, bu, bv, zz + 0.16, S2[2] ? 0.9 + k2 * 0.12 : 0.14, S2[3] ? 0.9 + k2 * 0.12 : 0.14, 0.13, VERM);
              I.plain.add(Fp, S2[0] * (o - 0.18) + S2[2] * pp, S2[1] * (o - 0.18) + S2[3] * pp, zz + 0.16, S2[0] ? 0.5 : 0.14, S2[1] ? 0.5 : 0.14, 0.13, VERM);
            }
          });
        }
        // 屋根(四方の反った屋根・垂木・隅棟・鬼瓦・風鐸)
        var zin = z1 + 1.7, zout = z1 + 0.95, hin = hw + 0.2, last = t === 4;
        var hinR = last ? 0.55 : hin, zinR = last ? z1 + 3.1 : zin;
        ringRoof(B, Fp, hinR, zinR, E, zout, 0.75, last ? 0.35 : 0.22, hin);
        for (sd = 0; sd < 4; sd++) {
          var S3 = side(sd), yaw = TAUQ[sd], tilt = Math.atan2(zin - zout, E - hin);
          for (var al = -E + 0.25; al < E - 0.2; al += 0.3) {
            var rl = Math.abs(al) > hw + 0.3 ? E - Math.abs(al) * 0.92 : E - hin; if (rl < 0.6) continue;
            var mid = (Math.max(hin, Math.abs(al) * 0.92) + E) / 2;
            I.rafter.add(Fp, S3[0] * mid + S3[2] * al, S3[1] * mid + S3[3] * al, zout + (zin - zout) * (E - mid) / (E - hin) - 0.32, 0.09, rl, 0.11, null, yaw, tilt);
            I.plain.add(Fp, S3[0] * (E - 0.12) + S3[2] * al, S3[1] * (E - 0.12) + S3[3] * al, zout - 0.3 + 0.75 * Math.pow(Math.abs(al) / E, 5), 0.1, 0.1, 0.12, OCH, yaw);
          }
          var cu = S3[0] * E + S3[2] * E, cv = S3[1] * E + S3[3] * E, zt = zout + 0.75;
          hip(g.plain, Fp, S3[0] * hinR + S3[2] * hinR, S3[1] * hinR + S3[3] * hinR, zinR + 0.08, cu, cv, zt + 0.12, KAW);
          I.plain.add(Fp, cu * 1.0, cv * 1.0, zt + 0.3, 0.4, 0.4, 0.45, KAWD, yaw + Math.PI / 4);
          bell.add(Fp, cu * 0.985, cv * 0.985, zt - 0.55, 0.18, 0.18, 0.42, null);
          I.bar.add(Fp, cu * 0.985, cv * 0.985, zt - 0.2, 0.02, 0.02, 0.3, [0.3, 0.25, 0.2]);
        }
        zc = zin + 0.42;
        if (last) zc = zinR;
      }
      // 相輪
      var zs = zc + 0.1;
      lbox(g.plain, Fp, -0.75, 0.75, -0.75, 0.75, zs - 0.2, zs + 0.45, lin('#4a4438'));
      bronzeS.add(Fp, 0, 0, zs + 0.75, 1.0, 1.0, 0.7);
      bronzeC.add(Fp, 0, 0, zs + 1.25, 0.8, 0.8, 0.35);
      bronzeC.add(Fp, 0, 0, zs + 5.4, 0.22, 0.22, 8.5);
      for (k = 0; k < 9; k++) bronzeC.add(Fp, 0, 0, zs + 1.8 + k * 0.48, 1.05 - k * 0.04, 1.05 - k * 0.04, 0.09);
      for (k = 0; k < 4; k++) I.plain.add(Fp, 0, 0, zs + 6.7, 0.05, 1.15, 1.0, lin('#5b5032'), k * Math.PI / 4);
      bronzeS.add(Fp, 0, 0, zs + 7.55, 0.38, 0.38, 0.38);
      goldS.add(Fp, 0, 0, zs + 8.1, 0.48, 0.48, 0.6);
      var grp = new THREE.Group(); STAT.pagodaTris = finishB(B, grp);
      [bronzeC, bronzeS, goldS, bell].forEach(function (ic) { var m = ic.mesh(); if (m) grp.add(m); });
      ROOT.add(grp);
      // 当たり判定: 基壇の上は歩ける・塔の中はふさぐ・まわりの段(石段の所はあく)
      K.surfPoly(Fp.rect(-6.05, 6.05, -6.05, 6.05), zb + 1.1);
      K.blockPoly(Fp.rect(-3.6, 3.6, -3.6, 3.6), zb - 2, zb + 60);
      var zl = hTerr(px, py - 10);
      K.surfPath([Fp.xy(0, -10.0), Fp.xy(0, -6.0)], 3.0, [zl + 0.05, zb + 1.1]);
      K.blockPoly(Fp.rect(-7.3, -1.7, -7.4, -6.1), zb - 3, zb + 0.75); K.blockPoly(Fp.rect(1.7, 7.3, -7.4, -6.1), zb - 3, zb + 0.75);
      K.blockPoly(Fp.rect(-7.4, -6.1, -7.3, 7.3), zb - 3, zb + 0.75); K.blockPoly(Fp.rect(6.1, 7.4, -7.3, 7.3), zb - 3, zb + 0.75); K.blockPoly(Fp.rect(-7.3, 7.3, 6.1, 7.4), zb - 3, zb + 0.75);
      // 広場の石だたみ
      var gp2 = new G(), R = 21, st2 = 1.5;
      for (var xx = -R; xx < R; xx += st2) for (var yy = -R; yy < R; yy += st2) {
        if (Math.hypot(xx + st2 / 2, yy + st2 / 2) > R || (Math.abs(xx + st2 / 2) < 7.4 && Math.abs(yy + st2 / 2) < 7.4)) continue;
        var q = [[xx, yy], [xx + st2, yy], [xx + st2, yy + st2], [xx, yy + st2]].map(function (c) { var X = px + c[0], Y = py + c[1]; return VW(X, Y, hTerr(X, Y) + 0.05); });
        gp2.face(q[0], q[1], q[2], q[3], UPN, [xx / 2.4, yy / 2.4], [(xx + st2) / 2.4, yy / 2.4], [(xx + st2) / 2.4, (yy + st2) / 2.4], [xx / 2.4, (yy + st2) / 2.4], WHITE);
      }
      var pm = gp2.mesh(M.stone); pm.castShadow = false; ROOT.add(pm);
      STAT.pagoda = [px, py, zb];
    }
    // 四方の屋根(反り・丸瓦の列つき)
    function ringRoof(B, F, hin, zin, E, zout, up, sag, hinS) {
      var nX = 36, nS = 4, g = B.g.tile;
      for (var sd = 0; sd < 4; sd++) {
        var S = [[0, -1, 1, 0], [1, 0, 0, 1], [0, 1, -1, 0], [-1, 0, 0, -1]][sd], rows = [];
        for (var j = 0; j <= nS; j++) {
          var s = j / nS, row = [];
          for (var i = 0; i <= nX; i++) {
            var x = -1 + 2 * i / nX, ax = Math.abs(x);
            var along = lerp(x * hin, x * E, s), out = lerp(hin, E, s);
            var z = lerp(zin, zout + up * Math.pow(ax, 5), s) - sag * Math.sin(Math.PI * s) * (1 - Math.pow(ax, 4) * 0.6);
            var bmp = (s > 0.02 && ax < 0.97) ? tileBump((((along + 50 * TP) / TP) % 1 + 1) % 1) : 0;
            row.push([S[0] * out + S[2] * along, S[1] * out + S[3] * along, z + bmp, along, s * (E - hin)]);
          }
          rows.push(row);
        }
        for (j = 0; j < nS; j++) for (i = 0; i < nX; i++) {
          var a = rows[j][i], b = rows[j][i + 1], c = rows[j + 1][i + 1], d = rows[j + 1][i];
          var A = F.P(a[0], a[1], a[2]), Bq = F.P(b[0], b[1], b[2]), Cq = F.P(c[0], c[1], c[2]), D = F.P(d[0], d[1], d[2]);
          var n = new THREE.Vector3().subVectors(Bq, A).cross(new THREE.Vector3().subVectors(D, A)).normalize(); if (n.y < 0) n.negate();
          g.face(A, Bq, Cq, D, n, [a[3] / 3, a[4] / 3], [b[3] / 3, b[4] / 3], [c[3] / 3, c[4] / 3], [d[3] / 3, d[4] / 3], WHITE);
        }
        // 軒裏
        var i0 = rows[0], iN = rows[nS];
        for (i = 0; i < nX; i++) {
          var p0 = F.P(i0[i][0], i0[i][1], i0[i][2] - 0.45), p1 = F.P(i0[i + 1][0], i0[i + 1][1], i0[i + 1][2] - 0.45), p2 = F.P(iN[i + 1][0], iN[i + 1][1], iN[i + 1][2] - 0.2), p3 = F.P(iN[i][0], iN[i][1], iN[i][2] - 0.2);
          B.g.wood.face(p0, p1, p2, p3, new THREE.Vector3(0, -1, 0), [0, 0], [0.3, 0], [0.3, 1], [0, 1], lin('#3a2a20'));
          var e0 = F.P(iN[i][0], iN[i][1], iN[i][2] - 0.2), e1 = F.P(iN[i + 1][0], iN[i + 1][1], iN[i + 1][2] - 0.2), e2 = F.P(iN[i + 1][0], iN[i + 1][1], iN[i + 1][2] + 0.02), e3 = F.P(iN[i][0], iN[i][1], iN[i][2] + 0.02);
          B.g.plain.face(e0, e1, e2, e3, F.N(S[0], S[1], 0), [0, 0], [1, 0], [1, 1], [0, 1], KAWD);
        }
      }
    }
    function hip(g, F, u0, v0, z0, u1, v1, z1, col) {
      var A = F.P(u0, v0, z0), B2 = F.P(u1, v1, z1), d = new THREE.Vector3().subVectors(B2, A), sdv = new THREE.Vector3().crossVectors(d, UPN).normalize().multiplyScalar(0.14), up = new THREE.Vector3(0, 0.2, 0);
      var a1 = A.clone().add(sdv), a2 = A.clone().sub(sdv), b1 = B2.clone().add(sdv), b2 = B2.clone().sub(sdv);
      g.face(a1.clone().add(up), b1.clone().add(up), b2.clone().add(up), a2.clone().add(up), UPN, [0, 0], [1, 0], [1, 1], [0, 1], col);
      g.face(a1, b1, b1.clone().add(up), a1.clone().add(up), sdv.clone().normalize(), [0, 0], [1, 0], [1, 1], [0, 1], col);
      g.face(a2, b2, b2.clone().add(up), a2.clone().add(up), sdv.clone().normalize().negate(), [0, 0], [1, 0], [1, 1], [0, 1], col);
    }

    // ================= 作る順番・近い所だけ細かく(毎フレーム) =================
    var RN = 95, RK = 150, NINT = 6, QUAL = 1, NEAR_ON = true, QUEUE = [], IQ = [], INNER = [], acc = 0;
    var roomLight = new THREE.PointLight(0xffc890, 0, 9, 2); scene.add(roomLight);
    function inRect(F, x, y) { var dx = x - F.cx, dy = y - F.cy, u = dx * F.c + dy * F.s, v = -dx * F.s + dy * F.c + F.d / 2; return Math.abs(u) < F.w / 2 && v > -0.2 && v < F.d; }
    function decide() {
      var cx = camera.position.x, cy = -camera.position.z, cz = camera.position.y, need = [];
      CH.forEach(function (c) {
        c.dd = Math.hypot(c.cx - cx, c.cy - cy, (c.cz - cz) * 0.6);
        if (NEAR_ON && c.dd < RN * QUAL && !c.near) need.push(c);
        if (c.near && (c.dd > RK * QUAL || !NEAR_ON)) dropNear(c);
        var show = !!c.near && c.dd < (RN + 25) * QUAL;
        if (c.near) c.near.visible = show; c.far.visible = !show;
      });
      need.sort(function (a, b) { return a.dd - b.dd; }); QUEUE = need;
      var cand = [];
      HOUSES.forEach(function (F) {
        if (F.ch.dd > 70 || F.tei) return;
        var p = plan(F), q = F.xy((p.dOpen[0] + p.dOpen[1]) / 2, 0.6), dd = Math.hypot(q[0] - cx, q[1] - cy, (F.fl + 1.6 - cz) * 0.8);
        if (inRect(F, cx, cy) && Math.abs(cz - F.fl - 2) < 6) dd = 0;
        if (dd < 28) cand.push([dd, F]);
      });
      cand.sort(function (a, b) { return a[0] - b[0]; });
      var keep = NEAR_ON ? cand.slice(0, Math.max(1, Math.round(NINT * QUAL))).map(function (c) { return c[1]; }) : [];
      INNER = INNER.filter(function (F) { if (keep.indexOf(F) < 0) { disposeGrp(F.inner); F.inner = null; setBack(F, true); return false; } return true; });
      IQ = keep.filter(function (F) { return !F.inner; });
      STAT.inside = null; keep.forEach(function (F) { if (inRect(F, cx, cy) && Math.abs(cz - F.fl - 2) < 6) STAT.inside = F; });
    }
    function tick(dt) {
      perfFrame(dt); FZ.tick(dt);
      acc -= dt; if (acc <= 0) { acc = 0.25; decide(); }
      if (QUEUE.length) { var c = QUEUE.shift(); if (!c.near && c.dd < RK * QUAL) { buildNear(c); c.near.visible = true; c.far.visible = false; } }
      else if (IQ.length) {
        var F = IQ.shift();
        if (!F.inner) { var t0 = performance.now(); try { F.inner = houseInt(F); ROOT.add(F.inner); INNER.push(F); setBack(F, false); } catch (e) { console.error('kyoto int', e); } STAT.lastInner = Math.round(performance.now() - t0); }
      }
      if (STAT.inside) { roomLight.intensity = 0.6; roomLight.position.set(camera.position.x, camera.position.y + 0.5, camera.position.z); } else roomLight.intensity = 0;
    }

    // ================= 計測(画面の数字) =================
    var fr = 0, frT = 0, fps = 0, worst = 0, pane = null, txt = null, upT = 0, BTN = null;
    function perfFrame(dt) {
      fr++; frT += dt; worst = Math.max(worst, dt);
      if (frT >= 1) { fps = fr / frT; fr = 0; frT = 0; STAT.worst = Math.round(worst * 1000); worst = 0; }
      upT -= dt;
      if (upT <= 0) {
        upT = 0.5;
        var intro = document.getElementById('intro'), open = intro && !intro.hidden && intro.style.display !== 'none' && getComputedStyle(intro).display !== 'none';
        if (BTN) BTN.style.display = open ? 'none' : '';      // 最初の案内が出ている間は隠す
        if (pane && pane.style.display !== 'none') { if (open) pane.style.display = 'none'; else txt.textContent = report(); }
      }
    }
    function kyoTris() {
      var t = STAT.streetTris + STAT.pagodaTris, n = 0, fv = 0;
      CH.forEach(function (c) { if (c.near && c.near.visible) { t += c.tris; n++; } else { t += c.farTris; fv++; } });
      INNER.forEach(function (F) { t += F.inner.userData.tris || 0; });
      return { tris: t, near: n, far: fv };
    }
    function report() {
      var ri = renderer.info, k = kyoTris();
      return '1秒の絵の数(FPS) ' + fps.toFixed(0) + '  いちばん遅い1枚 ' + (STAT.worst || 0) + 'ミリ秒\n' +
        '描く回数 ' + ri.render.calls + '  三角形 ' + (ri.render.triangles / 1e6).toFixed(2) + '百万\n' +
        '形 ' + ri.memory.geometries + '  模様 ' + ri.memory.textures + '\n' +
        '京都: 細かい区画 ' + k.near + ' / ' + CH.length + '  家の中 ' + INNER.length + '\n' +
        '京都の三角形 およそ ' + (k.tris / 1e6).toFixed(2) + '百万\n' +
        '細かい区画を作る時間 ' + (STAT.lastBuild || 0) + 'ms  家の中 ' + (STAT.lastInner || 0) + 'ms\n' +
        '細かさ: ' + (NEAR_ON ? ['弱', '中', '強'][QUAL < 0.8 ? 0 : (QUAL < 1.3 ? 1 : 2)] : 'あっさりだけ');
    }
    (function () {
      var css = document.createElement('style');
      css.textContent = '#kyoBtn{position:absolute;left:max(12px,env(safe-area-inset-left));top:calc(max(10px,env(safe-area-inset-top)) + 64px);border-radius:999px;padding:7px 12px;font-size:13px;font-weight:700;z-index:3}' +
        '#kyoPane{position:absolute;left:max(12px,env(safe-area-inset-left));top:calc(max(10px,env(safe-area-inset-top)) + 104px);border-radius:12px;padding:10px 12px;z-index:3;max-width:calc(100vw - 24px);display:none}' +
        '#kyoPane pre{margin:0 0 8px;font:12px/1.5 "Hiragino Sans",system-ui,sans-serif;white-space:pre-wrap}#kyoPane button{margin:0 6px 4px 0;border-radius:999px;padding:6px 11px;font-size:13px;font-weight:700}';
      document.head.appendChild(css);
      var b = document.createElement('button'); BTN = b; b.style.display = 'none'; b.id = 'kyoBtn'; b.className = 'glass'; b.type = 'button'; b.textContent = '📊 計測';
      pane = document.createElement('div'); pane.id = 'kyoPane'; pane.className = 'glass';
      txt = document.createElement('pre'); pane.appendChild(txt);
      [['強', function () { NEAR_ON = true; QUAL = 1.6; }], ['中', function () { NEAR_ON = true; QUAL = 1; }], ['弱', function () { NEAR_ON = true; QUAL = 0.55; }], ['あっさりだけ', function () { NEAR_ON = false; }]].forEach(function (q) {
        var bb = document.createElement('button'); bb.type = 'button'; bb.className = 'glass'; bb.textContent = q[0]; bb.onclick = function (e) { e.stopPropagation(); q[1](); acc = 0; }; pane.appendChild(bb);
      });
      b.onclick = function (e) { e.stopPropagation(); pane.style.display = pane.style.display === 'block' ? 'none' : 'block'; upT = 0; };
      ['pointerdown', 'touchstart', 'mousedown'].forEach(function (ev) { b.addEventListener(ev, function (e) { e.stopPropagation(); }); pane.addEventListener(ev, function (e) { e.stopPropagation(); }); });
      document.body.appendChild(b); document.body.appendChild(pane);
      if (/[?&]hakaru/.test(location.search)) setTimeout(function () { pane.style.display = 'block'; }, 0);
    })();

    // ================= 作る =================
    STAT.streetTris = 0; STAT.pagodaTris = 0;
    try { buildStreet(); } catch (e) { console.error('kyoto street', e); }
    try { buildPagoda(-124, 657); } catch (e) { console.error('kyoto pagoda', e); }
    K.TICKS.push(tick);
    return {
      houses: HOUSES, chunks: CH, stat: STAT, report: report,
      setQuality: function (q, on) { QUAL = q; NEAR_ON = on !== false; acc = 0; },
      inner: function () { return INNER; },
      _dev: function () { return { r: renderer, s: scene, c: camera }; },      // 計測用
      plan: function (i) { return rooms(HOUSES[i]); },
      dougu: { Fr: Fr, wari: plan, LANES: LANES, laneAt: laneAt, profAt: profAt, laneH: laneH, laneHL: laneHL, frontZ: frontZ, treads: TREADS, Z: Z, nagare: { L: 1, side: 1, o0: 1.55, o1: 2.3, s0: 6, s1: 9 } },      // 町に飾りを付ける部品(wa_akari.js)が 寸法を合わせるための道具
      // 試し用: その場で近くを全部作る
      buildAround: function () { decide(); var n = 0; while (QUEUE.length && n < 80) { var c = QUEUE.shift(); if (!c.near) buildNear(c); n++; } while (IQ.length) { var F = IQ.shift(); if (!F.inner) { F.inner = houseInt(F); ROOT.add(F.inner); INNER.push(F); setBack(F, false); } } decide(); return n; }
    };
  } };
})();
