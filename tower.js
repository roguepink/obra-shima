/* オブラ・エテルナ 巨大な木のタワー(いびつ版 2026-11-27 ノブさん)
   「まっすぐ上に伸びるだけだと面白くない。今の形を保ちつつ、歪んだ形に。いくつか組み合わせた骨組みで支え合う、
    ものすごくいびつな形で。建築設計は無視していい。エレベーターは形に合わせて上がる、高速に走る箱。
    枝はもっと張り出して、1本ずつ形を変えて、がっちり。先には独特な雰囲気の広場や、かわいいお店の並び。
    遠目にはいびつなタワー、登っていくとすごく面白い。らせん階段も形に合わせてつなぐ。
    最終的に色々なものをくっつけたいので、太い枝をいくつも生やして。高さは今のまま」
   ・幹 = 枕木を 1.2m ずつ積んだ輪(中心の線が大きく曲がる・ふくらみとくびれ・断面もゆがむ)
   ・骨組み = 地面から立つ 4 本の足(ねじれながら上がる)を、太い梁で幹とつなぐ
   ・各階 = 幹をぐるっと回る回廊。らせん階段・エレベーター・枝がここでつながる
   ・枝 = 太く張り出す(反り上がり・垂れ・くの字・ねじれ)。先は広場やお店の横丁
   ・エレベーター = 幹の形に沿って曲がりながら走る箱
   数字と言葉は 設計図 sekkeizu/machi/tower.json。座標はデータの x=東・y=北。three.js では (x, 高さ, -y)。 */
(function () {
  'use strict';
  window.OBRA_tower = { build: function (host, K) {
    var THREE = host.THREE, scene = host.scene, hTerr = host.hTerrain, W = host.W, camera = host.camera, renderer = host.renderer;
    var TD = (window.OBRA_SEKKEI || {}).tower;
    if (!TD) throw new Error('タワーの設計図(tower.json)がありません');
    var TX = W.tower[0], TY = W.tower[1], Z0 = hTerr(TX, TY);
    var HTOP = TD['高さ'] || 634, HTIP = TD['とがり先'] || 700, P = 64, TH0 = -Math.PI / 2, TAU = Math.PI * 2, rr = K.rnd(700);
    var KAI = TD['回廊'] || {}, BIN = KAI['内'] || 6.3, BOUT = KAI['外'] || 13.3, EVT = TD['エレベーター'] || {}, EVD = EVT['はなれ'] || 15.3, EVSPD = EVT['速さ'] || 220, EVSLOW = EVT['景色を見る速さ'] || 24, EVG0 = EVT['地上の乗り場(階段の入口から何度 手前か)'];
    var SIN = 0.8;          // らせん階段の内がわ(幹の表面から)
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
    function mod(a, m) { return ((a % m) + m) % m; }
    function adiff(a, b) { return Math.abs(mod(a - b + Math.PI, TAU) - Math.PI); }
    function wrapPi(a) { return mod(a + Math.PI, TAU) - Math.PI; }
    // 点の表を なめらかにつなぐ([高さ, 値, 値, ...])
    function spline(pts) {
      var n = pts.length;
      return function (h) {
        if (h <= pts[0][0]) return pts[0].slice(1);
        if (h >= pts[n - 1][0]) return pts[n - 1].slice(1);
        var i = 0; while (i < n - 2 && h > pts[i + 1][0]) i++;
        var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(n - 1, i + 2)], t = (h - p1[0]) / (p2[0] - p1[0]), t2 = t * t, t3 = t2 * t, out = [];
        for (var k = 1; k < p1.length; k++) out.push(0.5 * (2 * p1[k] + (-p0[k] + p2[k]) * t + (2 * p0[k] - 5 * p1[k] + 4 * p2[k] - p3[k]) * t2 + (-p0[k] + 3 * p1[k] - 3 * p2[k] + p3[k]) * t3));
        return out;
      };
    }
    // ---- 幹の形(中心の線・太さ・ゆがみ)を 0.5m ごとの表にしておく ----
    var CEN = spline(TD['幹の曲がり']['点']), BUL = (TD['幹のふくらみ'] || {})['点'] || [];
    var TB0 = -10, TBN = Math.ceil((HTIP + 30) * 2), CXT = new Float32Array(TBN), CYT = new Float32Array(TBN), RBT = new Float32Array(TBN), ECT = new Float32Array(TBN), PHT = new Float32Array(TBN);
    for (var ti = 0; ti < TBN; ti++) {
      var th_ = TB0 + ti / 2, cv = CEN(th_), rb = 15.5 + 29 * Math.exp(-Math.max(th_, 0) / 26) + 7 * smooth(500, HTOP, th_);
      BUL.forEach(function (b) { var q = (th_ - b[0]) / b[2]; rb += b[1] * Math.exp(-q * q); });
      CXT[ti] = TX + cv[0]; CYT[ti] = TY + cv[1]; RBT[ti] = rb; ECT[ti] = 0.2 * smooth(20, 140, th_); PHT[ti] = 0.004 * th_ + 0.8 * Math.sin(th_ / 130);
    }
    function tb(arr, h) { var f = (clamp(h, TB0, TB0 + (TBN - 1) / 2) - TB0) * 2, i = Math.floor(f); if (i >= TBN - 1) return arr[TBN - 1]; var t = f - i; return arr[i] * (1 - t) + arr[i + 1] * t; }
    function C(h) { return [tb(CXT, h), tb(CYT, h)]; }
    function R(th, h) { return tb(RBT, h) * (1 + 0.15 * Math.cos(3 * (th - 0.0042 * h)) + 0.06 * Math.cos(5 * th + 0.011 * h + 1) + tb(ECT, h) * Math.cos(2 * (th - tb(PHT, h)))); }
    function XYh(th, r, h) { var c = C(h); return [c[0] + Math.cos(th) * r, c[1] + Math.sin(th) * r]; }
    function angAt(x, y, h) { var c = C(h); return Math.atan2(y - c[1], x - c[0]); }
    function yawTo(a) { return Math.atan2(-Math.cos(a), Math.sin(a)); }
    function VW(x, y, z) { return new THREE.Vector3(x, z, -y); }
    function wd(s) { return 4.4 + 0.9 * Math.sin(s * 1.3); }
    var SMAX = HTOP / P * TAU, UPN = new THREE.Vector3(0, 1, 0);
    // らせん階段がその向き(th)で z0〜z1(高さ)を通らないか
    // らせん階段の高さ: 各階(回廊)の所では平らな踊り場になり、その前後を少しだけ急にしてつなぐ(2026-11-27 ノブさん「階段と通路の接続部」)
    var ODO = 3.0, ODQ = 7, PLT = null;   // 踊り場の半分の長さ(m)・前後のつなぎの長さ(高さで)
    function STH(hl) {
      if (!PLT) { PLT = []; FLOORS.forEach(function (f) { if (f.i > 0 && !f.crown) PLT.push([f.h, ODO / (R(f.sa, f.h) + 3) / TAU * P]); }); }
      for (var i = 0; i < PLT.length; i++) {
        var x = hl - PLT[i][0], ax = Math.abs(x), p = PLT[i][1];
        if (ax >= p + ODQ) continue;
        if (ax < p) return PLT[i][0];
        var t = (ax - p) / ODQ, k = ODQ / (p + ODQ), g = (3 - k) * t * t + (k - 2) * t * t * t;
        return PLT[i][0] + (x < 0 ? -1 : 1) * (p + ODQ) * g;
      }
      return hl;
    }
    function stairClear(th, z0, z1) { var h0 = mod(th - TH0, TAU) / TAU * P; for (var hl = h0; hl <= HTOP + 0.01; hl += P) { var hs = STH(hl); if (hs > z0 - 2.6 && hs < z1 + 0.6) return false; } return true; }

    // ================= 形の道具 =================
    function G() { this.p = []; this.n = []; this.u = []; this.c = []; }
    G.prototype.vert = function (P, N, uv, c) { this.p.push(P.x, P.y, P.z); this.n.push(N.x, N.y, N.z); this.u.push(uv[0], uv[1]); this.c.push(c[0], c[1], c[2]); };
    G.prototype.tri = function (A, B, C, nA, nB, nC, ua, ub, uc, col) { this.vert(A, nA, ua, col); this.vert(B, nB, ub, col); this.vert(C, nC, uc, col); };
    G.prototype.quad = function (A, B, C, D, ua, ub, uc, ud, col, N) { var n = N || new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(D, A)).normalize(); this.tri(A, B, C, n, n, n, ua, ub, uc, col); this.tri(A, C, D, n, n, n, ua, uc, ud, col); };
    G.prototype.face = function (A, B, C, D, N, ua, ub, uc, ud, col) { var n = new THREE.Vector3().subVectors(B, A).cross(new THREE.Vector3().subVectors(D, A)); if (n.dot(N) < 0) this.quad(A, D, C, B, ua, ud, uc, ub, col, N); else this.quad(A, B, C, D, ua, ub, uc, ud, col, N); };
    G.prototype.size = function () { return this.p.length / 9 + (this._done || 0); };
    G.prototype.drop = function () { this._done = (this._done || 0) + this.p.length / 9; this.p = []; this.n = []; this.u = []; this.c = []; };   // 2026-12-01 組み立ての材料を捨てる(スマホの記憶のため)
    G.prototype.mesh = function (mat, shadow) {
      if (!this.p.length) return null;
      function one(P, Nn, U, C) {
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(Nn, 3));
        g.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
        g.computeBoundingSphere(); var m = new THREE.Mesh(g, mat); m.castShadow = shadow !== false; m.receiveShadow = true; return m;
      }
      // 2026-11-30 総点検(重さ): 高さのある大きな形(幹・足・枝)は 高さ 160m ごとに分ける(画面や影に入らない所は 描かない)
      var nt = this.p.length / 9, y0 = 1e9, y1 = -1e9;
      for (var t = 0; t < nt; t++) { var yc = (this.p[t * 9 + 1] + this.p[t * 9 + 4] + this.p[t * 9 + 7]) / 3; if (yc < y0) y0 = yc; if (yc > y1) y1 = yc; }
      var BAND = 160, nb = Math.ceil((y1 - y0 + 0.01) / BAND);
      if (nb <= 1 || nt < 3000) { var m1 = one(this.p, this.n, this.u, this.c); this.drop(); return m1; }
      // 三角形を 高さの段の順に並べかえて 1つの形にし、段ごとの形は その一部(drawRange)を使う(GPU の記憶は 1つ分だけ)
      var b, bandOf = new Int32Array(nt), cnt = new Int32Array(nb);
      for (t = 0; t < nt; t++) { var yy = (this.p[t * 9 + 1] + this.p[t * 9 + 4] + this.p[t * 9 + 7]) / 3, bq = Math.min(nb - 1, Math.floor((yy - y0) / BAND)); bandOf[t] = bq; cnt[bq]++; }
      var start = new Int32Array(nb), acc = 0; for (b = 0; b < nb; b++) { start[b] = acc; acc += cnt[b]; }
      var fill = new Int32Array(start), P = new Float32Array(nt * 9), Nn = new Float32Array(nt * 9), U = new Float32Array(nt * 6), Cc = new Float32Array(nt * 9);
      for (t = 0; t < nt; t++) { var d = fill[bandOf[t]]++; for (var k = 0; k < 9; k++) { P[d * 9 + k] = this.p[t * 9 + k]; Nn[d * 9 + k] = this.n[t * 9 + k]; Cc[d * 9 + k] = this.c[t * 9 + k]; } for (k = 0; k < 6; k++) U[d * 6 + k] = this.u[t * 6 + k]; }
      var aP = new THREE.BufferAttribute(P, 3), aN = new THREE.BufferAttribute(Nn, 3), aU = new THREE.BufferAttribute(U, 2), aC = new THREE.BufferAttribute(Cc, 3);
      function geo() { var g = new THREE.BufferGeometry(); g.setAttribute('position', aP); g.setAttribute('normal', aN); g.setAttribute('uv', aU); g.setAttribute('color', aC); return g; }
      function mk(g) { var m = new THREE.Mesh(g, mat); m.castShadow = shadow !== false; m.receiveShadow = true; return m; }
      var wholeG = geo(); wholeG.computeBoundingSphere();
      var grp = new THREE.Group(), box = new THREE.Box3(), v = new THREE.Vector3();
      for (b = 0; b < nb; b++) {
        if (!cnt[b]) continue;
        var g = geo(); g.setDrawRange(start[b] * 3, cnt[b] * 3);
        box.makeEmpty(); for (var q = start[b] * 3; q < (start[b] + cnt[b]) * 3; q++) box.expandByPoint(v.fromArray(P, q * 3));
        var sph = new THREE.Sphere(); box.getCenter(sph.center); var r2 = 0; for (q = start[b] * 3; q < (start[b] + cnt[b]) * 3; q++) r2 = Math.max(r2, sph.center.distanceToSquared(v.fromArray(P, q * 3))); sph.radius = Math.sqrt(r2);
        g.boundingSphere = sph; g.boundingBox = box.clone();
        grp.add(mk(g));
      }
      this.drop();
      return bandPair(grp, mk(wholeG));
    };
    // 高さで分けた形(近いとき)と、1つにまとめた形(遠いとき: タワーが まるごと画面に入るので 分けても得がなく、描く回数だけ増える)を 切りかえる
    var BANDS = [];
    function bandPair(near, whole) { var g = new THREE.Group(); g.add(near); g.add(whole); whole.visible = false; BANDS.push([near, whole]); return g; }
    var bandFar = null;
    function bandTick() {
      var cp = camera.position, far = Math.hypot(cp.x - TX, -cp.z - TY) > 650;
      if (far === bandFar) return; bandFar = far;
      for (var i = 0; i < BANDS.length; i++) { BANDS[i][0].visible = !far; BANDS[i][1].visible = far; }
    }
    var _q = new THREE.Quaternion(), _e = new THREE.Euler(0, 0, 0, 'YXZ'), _s = new THREE.Vector3(), _cc = new THREE.Color(), XA = new THREE.Vector3(1, 0, 0);
    function IC(geo, mat, shadow) { this.geo = geo; this.mat = mat; this.ms = []; this.cs = []; this.shadow = shadow !== false; }
    IC.prototype.addW = function (pos, rotY, su, sv, sz, col, tilt) { _e.set(tilt || 0, rotY, 0, 'YXZ'); _q.setFromEuler(_e); _s.set(su, sz, sv); var m = new THREE.Matrix4(); m.compose(pos, _q, _s); this.ms.push(m); this.cs.push(col || null); return this.ms.length - 1; };
    // 2点の間にわたす角材(長さ方向 = 2点の向き)
    IC.prototype.beam = function (A, B, w, h, col) { var d = new THREE.Vector3().subVectors(B, A), L = d.length(); if (L < 1e-3) return; d.divideScalar(L); _q.setFromUnitVectors(XA, d); _s.set(L, h, w); var m = new THREE.Matrix4(); m.compose(A.clone().add(B).multiplyScalar(0.5), _q, _s); this.ms.push(m); this.cs.push(col || null); };
    IC.prototype.mesh = function () {
      if (!this.ms.length) return null;
      // 2026-11-30 総点検(重さ): 前は いつも描いていた(画面の外や 影の外でも)。包む球で 画面・影の外は描かない。
      //   タワーは 高さ 700m あり、全部を1つの球で包むと いつも画面や影に入ってしまうので、高さ 160m ごとに分けて包む
      var self = this, ys = this.ms.map(function (m) { return m.elements[13]; }), y0 = 1e9, y1 = -1e9, BAND = 160;
      ys.forEach(function (y) { if (y < y0) y0 = y; if (y > y1) y1 = y; });
      var nb = Math.max(1, Math.ceil((y1 - y0 + 0.01) / BAND)), bands = [];
      for (var b = 0; b < nb; b++) bands.push([]);
      ys.forEach(function (y, i) { bands[Math.min(nb - 1, Math.floor((y - y0) / BAND))].push(i); });
      function one(list) {
        var im = new THREE.InstancedMesh(self.geo, self.mat, list.length);
        list.forEach(function (k, i) { im.setMatrixAt(i, self.ms[k]); var c = self.cs[k] || [1, 1, 1]; _cc.setRGB(c[0], c[1], c[2]); im.setColorAt(i, _cc); });
        im.instanceColor.needsUpdate = true; im.castShadow = self.shadow; im.receiveShadow = true;
        im.computeBoundingSphere(); im.frustumCulled = true;
        return im;
      }
      bands = bands.filter(function (l) { return l.length; });
      if (bands.length === 1) return one(bands[0]);
      var grp = new THREE.Group(); bands.forEach(function (l) { grp.add(one(l)); });
      return bandPair(grp, one(this.ms.map(function (m, i) { return i; })));
    };
    var GEO = { box: new THREE.BoxGeometry(1, 1, 1), cyl: new THREE.CylinderGeometry(0.5, 0.5, 1, 10), cyl6: new THREE.CylinderGeometry(0.5, 0.5, 1, 6), sph: new THREE.SphereGeometry(0.5, 12, 8), cone: new THREE.ConeGeometry(0.5, 1, 10), ico: new THREE.IcosahedronGeometry(0.5, 1), disc: new THREE.CylinderGeometry(0.5, 0.5, 1, 16) };
    function isShared(g) { for (var k in GEO) if (GEO[k] === g) return true; return false; }
    // 向きのある四角(お店用)。u = 正面の左右、v = 正面から奥へ、z = 床から上
    function Fr(cx, cy, w, d, rot, fl) { this.cx = cx; this.cy = cy; this.w = w; this.d = d; this.rot = rot; this.fl = fl; this.c = Math.cos(rot); this.s = Math.sin(rot); }
    Fr.prototype.xy = function (u, v) { var vv = v - this.d / 2; return [this.cx + u * this.c - vv * this.s, this.cy + u * this.s + vv * this.c]; };
    Fr.prototype.P = function (u, v, z) { var q = this.xy(u, v); return new THREE.Vector3(q[0], this.fl + z, -q[1]); };
    Fr.prototype.N = function (nu, nv, nz) { return new THREE.Vector3(nu * this.c - nv * this.s, nz, -(nu * this.s + nv * this.c)).normalize(); };
    Fr.prototype.rect = function (u0, u1, v0, v1) { var a = this; return [a.xy(u0, v0), a.xy(u1, v0), a.xy(u1, v1), a.xy(u0, v1)]; };
    function lbox(g, F, u0, u1, v0, v1, z0, z1, col, o) {
      o = o || {}; var us = o.us || 1, no = o.no || '';
      function P(u, v, z) { return F.P(u, v, z); }
      if (no.indexOf('t') < 0) g.face(P(u0, v0, z1), P(u1, v0, z1), P(u1, v1, z1), P(u0, v1, z1), F.N(0, 0, 1), [u0 / us, v0 / us], [u1 / us, v0 / us], [u1 / us, v1 / us], [u0 / us, v1 / us], col);
      if (no.indexOf('b') < 0 && o.bot) g.face(P(u0, v0, z0), P(u1, v0, z0), P(u1, v1, z0), P(u0, v1, z0), F.N(0, 0, -1), [0, 0], [1, 0], [1, 1], [0, 1], col);
      if (no.indexOf('f') < 0) g.face(P(u0, v0, z0), P(u1, v0, z0), P(u1, v0, z1), P(u0, v0, z1), F.N(0, -1, 0), [u0 / us, z0 / us], [u1 / us, z0 / us], [u1 / us, z1 / us], [u0 / us, z1 / us], col);
      if (no.indexOf('k') < 0) g.face(P(u0, v1, z0), P(u1, v1, z0), P(u1, v1, z1), P(u0, v1, z1), F.N(0, 1, 0), [u0 / us, z0 / us], [u1 / us, z0 / us], [u1 / us, z1 / us], [u0 / us, z1 / us], col);
      if (no.indexOf('L') < 0) g.face(P(u0, v0, z0), P(u0, v1, z0), P(u0, v1, z1), P(u0, v0, z1), F.N(-1, 0, 0), [v0 / us, z0 / us], [v1 / us, z0 / us], [v1 / us, z1 / us], [v0 / us, z1 / us], col);
      if (no.indexOf('R') < 0) g.face(P(u1, v0, z0), P(u1, v1, z0), P(u1, v1, z1), P(u1, v0, z1), F.N(1, 0, 0), [v0 / us, z0 / us], [v1 / us, z0 / us], [v1 / us, z1 / us], [v0 / us, z1 / us], col);
    }
    function wallV(g, F, u0, u1, v, z0, z1, nv, col, us) { us = us || 2; g.face(F.P(u0, v, z0), F.P(u1, v, z0), F.P(u1, v, z1), F.P(u0, v, z1), F.N(0, nv, 0), [u0 / us, z0 / us], [u1 / us, z0 / us], [u1 / us, z1 / us], [u0 / us, z1 / us], col); }
    function wallU(g, F, u, v0, v1, z0, z1, nu, col, us) { us = us || 2; g.face(F.P(u, v0, z0), F.P(u, v1, z0), F.P(u, v1, z1), F.P(u, v0, z1), F.N(nu, 0, 0), [v0 / us, z0 / us], [v1 / us, z0 / us], [v1 / us, z1 / us], [v0 / us, z1 / us], col); }
    function flat(g, F, u0, u1, v0, v1, z, up, col, us) { us = us || 1; g.face(F.P(u0, v0, z), F.P(u1, v0, z), F.P(u1, v1, z), F.P(u0, v1, z), F.N(0, 0, up ? 1 : -1), [u0 / us, v0 / us], [u1 / us, v0 / us], [u1 / us, v1 / us], [u0 / us, v1 / us], col); }
    function holesWall(g, F, axis, c, a0, a1, z0, z1, n, holes, col, us) {   // axis 'v' = v 一定の壁 / 'u' = u 一定の壁。holes = [[a0,a1,z0,z1]]
      var zs = [z0, z1]; holes.forEach(function (h) { zs.push(h[2], h[3]); }); zs = zs.filter(function (z) { return z >= z0 && z <= z1; }).sort(function (a, b) { return a - b; });
      function put(p0, p1, za, zb) { if (axis === 'v') wallV(g, F, p0, p1, c, za, zb, n, col, us); else wallU(g, F, c, p0, p1, za, zb, n, col, us); }
      for (var i = 1; i < zs.length; i++) {
        var za = zs[i - 1], zb = zs[i]; if (zb - za < 1e-4) continue;
        var zm = (za + zb) / 2, cuts = holes.filter(function (h) { return h[2] <= zm && h[3] >= zm; }).sort(function (x, y) { return x[0] - y[0]; }), cu = a0;
        cuts.forEach(function (h) { if (h[0] > cu) put(cu, h[0], za, zb); cu = Math.max(cu, h[1]); });
        if (a1 > cu) put(cu, a1, za, zb);
      }
    }
    function lin(hx, k) { var c = new THREE.Color(hx); c.convertSRGBToLinear(); k = k || 1; return [c.r * k, c.g * k, c.b * k]; }
    var WHITE = [1, 1, 1];

    // ================= 模様・材料 =================
    var maxA = renderer && renderer.capabilities ? Math.min(8, renderer.capabilities.getMaxAnisotropy()) : 4, loader = new THREE.TextureLoader();
    function img(name, isColor) { var t = loader.load(name); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxA; if (isColor) t.colorSpace = THREE.SRGBColorSpace; return t; }
    function cvs(w, h, draw, isColor) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = maxA; if (isColor !== false) t.colorSpace = THREE.SRGBColorSpace; return t; }
    var T = {
      mk: img('tower/makuragi.jpg', 1), mkN: img('tower/makuragi_n.jpg'), deck: img('tower/deck.jpg', 1), deckN: img('tower/deck_n.jpg'),
      brick: img('tower/brick.jpg', 1), brickN: img('tower/brick_n.jpg'), walnut: img('tower/walnut.jpg', 1), herring: img('tower/herring.jpg', 1), herringN: img('tower/herring_n.jpg'),
      terrazzo: img('tower/terrazzo.jpg', 1), paper: img('tower/paper.jpg', 1),
      plaster: img('kyoto/plaster.jpg', 1), tatami: img('kyoto/tatami.jpg', 1), hinoki: img('kyoto/hinoki.jpg', 1), moss: img('kyoto/moss.jpg', 1)
    };
    T.checker = cvs(256, 256, function (g, w, h) { for (var y = 0; y < 4; y++) for (var x = 0; x < 4; x++) { g.fillStyle = (x + y) % 2 ? '#1d1c1b' : '#ece6da'; g.fillRect(x * 64, y * 64, 64, 64); } g.fillStyle = 'rgba(0,0,0,0.12)'; for (var i = 0; i < 400; i++) g.fillRect(Math.random() * w, Math.random() * h, 2, 2); });
    T.paperLamp = cvs(64, 64, function (g, w, h) { g.fillStyle = '#fff'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(0,0,0,0.15)'; for (var y = 0; y < h; y += 6) g.fillRect(0, y, w, 1); });
    function std(map, nmap, o) {
      o = o || {};
      var m = new THREE.MeshStandardMaterial({ map: map || null, normalMap: nmap || null, vertexColors: o.vc !== false, roughness: o.r === undefined ? 0.85 : o.r, metalness: o.m || 0, side: o.side || THREE.FrontSide, color: o.color === undefined ? 0xffffff : o.color });
      if (nmap) m.normalScale.set(o.ns || 1, o.ns || 1);
      if (o.emis) { m.emissive = new THREE.Color(o.emis); m.emissiveIntensity = o.e0 || 0; if (o.night) K.NIGHT.push([m, o.night]); }
      return m;
    }
    var DS = THREE.DoubleSide;
    var M = {
      mk: std(T.mk, T.mkN, { ns: 1.4, side: DS, r: 0.92 }), deck: std(T.deck, T.deckN, { ns: 1.0, side: DS, r: 0.9 }), plain: std(null, null, { r: 0.7, side: DS }),
      iron: std(null, null, { r: 0.55, m: 0.4, color: 0x4a4038 }), roof: std(null, null, { r: 0.6, side: DS }),
      glass: new THREE.MeshStandardMaterial({ color: 0x9fb8c0, roughness: 0.05, metalness: 0.3, transparent: true, opacity: 0.28, side: DS, depthWrite: false }),
      brick: std(T.brick, T.brickN, { ns: 1.2, side: DS }), walnut: std(T.walnut, null, { r: 0.5, side: DS }), herring: std(T.herring, T.herringN, { r: 0.45, side: DS }),
      terrazzo: std(T.terrazzo, null, { r: 0.3, side: DS }), paper: std(T.paper, null, { r: 0.8, side: DS }), plaster: std(T.plaster, null, { r: 0.95, side: DS }),
      tatami: std(T.tatami, null, { r: 0.9, side: DS }), hinoki: std(T.hinoki, null, { r: 0.55, side: DS }), moss: std(T.moss, null, { r: 1, side: DS }), checker: std(T.checker, null, { r: 0.35, side: DS }),
      lamp: std(T.paperLamp, null, { emis: 0xffb860, e0: 0.55, night: 1.8, r: 0.9 }), sky: new THREE.MeshBasicMaterial({ color: 0xffffff, side: DS })
    };
    M.lamp.emissiveMap = T.paperLamp;
    var MI = {
      beam: std(T.mk, null, { vc: false, r: 0.92 }), plain: std(null, null, { vc: false, r: 0.6 }), iron: std(null, null, { vc: false, r: 0.5, m: 0.5, color: 0x6a5e52 }),
      glow: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffc070, emissiveIntensity: 0.9, roughness: 0.8 }),
      gloss: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.12, metalness: 0.1 }), cloth: new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1 })
    };
    var ROOF = lin('#1f4a36', 1.6), ROOF2 = lin('#22523d', 1.6), IRON = [0.32, 0.29, 0.27], OLD = [1, 1, 1], OLD2 = [0.82, 0.78, 0.74];
    var FI = new IC(GEO.box, MI.beam), LI = new IC(GEO.cyl6, M.lamp, false);

    IC.prototype.add = function (F, u, v, z, su, sv, sz, col, yaw, tilt) { _e.set(tilt || 0, F.rot + (yaw || 0), 0, 'YXZ'); _q.setFromEuler(_e); _s.set(su, sz, sv); var m = new THREE.Matrix4(); m.compose(F.P(u, v, z), _q, _s); this.ms.push(m); this.cs.push(col || null); return this.ms.length - 1; };
    function TH(n, t, fl, wa, wt, acc, lc, dim, aw) { return { n: n, t: t, fl: fl, wa: wa, wt: wt || WHITE, acc: lin(acc), lc: lc, dim: dim, aw: aw ? lin(aw) : null }; }
    var THM = {};
    TD['お店'].forEach(function (o) { THM[o['名前']] = TH(o['名前'], o['作り'], o['床'], o['内の壁'], o['壁の色'], o['差し色'], parseInt(o['明かりの色'].slice(1), 16), o['明るさ'], o['ひさし']); });

    // ================= 階(回廊)とエレベーターの通り道 =================
    var LVH = [0].concat(TD['お店のある階の高さ']).concat([HTOP]);
    var FLOORS = LVH.map(function (h, i) {
      var top = i === LVH.length - 1;
      return { h: h, z: Z0 + h, i: i, crown: top, shops: [], places: [], gaps: [], sa: TH0 + h / P * TAU,
        name: i === 0 ? '1階 入口(地上)' : (top ? 'てっぺん ' + HTOP + 'm 空の展望台' : (i + 1) + '階 ' + h + 'm') };
    });
    // エレベーターは、階段が着く所の反対がわに止まる
    FLOORS.forEach(function (f, i) { var a = f.sa + Math.PI; if (i === 0 && typeof EVG0 === 'number') a = TH0 - EVG0 * Math.PI / 180;   // 地上は 階段の入口のとなり(2026-11-30 ノブさん「どこから入れるのか分かるように」)
      f.ga = i ? FLOORS[i - 1].ga + wrapPi(a - FLOORS[i - 1].ga) : a; });
    function evAng(h) {
      if (h <= FLOORS[0].h) return FLOORS[0].ga;
      for (var i = 1; i < FLOORS.length; i++) if (h <= FLOORS[i].h) { var a = FLOORS[i - 1], b = FLOORS[i], t = (h - a.h) / (b.h - a.h); return lerp(a.ga, b.ga, t * t * (3 - 2 * t)); }
      return FLOORS[FLOORS.length - 1].ga;
    }
    function evPos(h) { var a = evAng(h); return XYh(a, R(a, h) + EVD, h); }
    (function () { var p = evPos(0); FLOORS[0].h = clamp(hTerr(p[0], p[1]) - Z0, -1.5, 1.5); FLOORS[0].z = Z0 + FLOORS[0].h; })();

    // ================= 幹: 枕木を積んだ輪(中心の線が曲がる) =================
    var BH = 1.2, NB = Math.ceil((HTOP - 0.05) / BH), NS = 36, THK = 0.34;
    var gT = new G(), gIronRing = new G(), BI = new IC(GEO.box, MI.beam), II = new IC(GEO.box, MI.iron);
    for (var b = 0; b < NB; b++) {
      var h0 = b * BH, h1 = Math.min(HTOP - 0.03, h0 + BH), hm = h0 + BH / 2, jr = 0.1 * Math.sin(b * 1.7) + 0.06 * Math.sin(b * 0.37) + (b % 4 === 0 ? 0.2 : 0), uoff = rr() * 2.6, tw = 0.004 * Math.sin(b * 0.9), c0 = C(hm);
      var ring = [], acc = 0;
      for (var i = 0; i <= NS; i++) { var a = i / NS * TAU + tw; ring.push([a, R(a, hm) + jr]); }
      var tone = 0.84 + 0.18 * rr(), col = [tone, tone * 0.98, tone * 0.95];
      for (i = 0; i < NS; i++) {
        var A0 = ring[i], A1 = ring[i + 1], am = (A0[0] + A1[0]) / 2;
        var p0 = [c0[0] + Math.cos(A0[0]) * A0[1], c0[1] + Math.sin(A0[0]) * A0[1]], p1 = [c0[0] + Math.cos(A1[0]) * A1[1], c0[1] + Math.sin(A1[0]) * A1[1]], arc = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]);
        if (h0 > 8 && b % 4 && rr() < 0.01) { acc += arc; continue; }       // ところどころ抜けた枕木
        var q0 = [c0[0] + Math.cos(A0[0]) * (A0[1] - THK), c0[1] + Math.sin(A0[0]) * (A0[1] - THK)], q1 = [c0[0] + Math.cos(A1[0]) * (A1[1] - THK), c0[1] + Math.sin(A1[0]) * (A1[1] - THK)];
        var u0 = acc / 2.6 + uoff, u1 = (acc + arc) / 2.6 + uoff, v0 = h0 / BH, v1 = h1 / BH;
        gT.face(VW(p0[0], p0[1], Z0 + h0), VW(p1[0], p1[1], Z0 + h0), VW(p1[0], p1[1], Z0 + h1), VW(p0[0], p0[1], Z0 + h1), new THREE.Vector3(Math.cos(am), 0, -Math.sin(am)), [u0, v0], [u1, v0], [u1, v1], [u0, v1], col);
        gT.face(VW(p0[0], p0[1], Z0 + h1), VW(p1[0], p1[1], Z0 + h1), VW(q1[0], q1[1], Z0 + h1), VW(q0[0], q0[1], Z0 + h1), UPN, [u0, 0], [u1, 0], [u1, 0.12], [u0, 0.12], [col[0] * 0.9, col[1] * 0.9, col[2] * 0.9]);
        if (b % 9 === 4) {      // 鉄の帯とボルト
          var e0 = [c0[0] + Math.cos(A0[0]) * (A0[1] + 0.04), c0[1] + Math.sin(A0[0]) * (A0[1] + 0.04)], e1 = [c0[0] + Math.cos(A1[0]) * (A1[1] + 0.04), c0[1] + Math.sin(A1[0]) * (A1[1] + 0.04)];
          gIronRing.face(VW(e0[0], e0[1], Z0 + hm - 0.09), VW(e1[0], e1[1], Z0 + hm - 0.09), VW(e1[0], e1[1], Z0 + hm + 0.09), VW(e0[0], e0[1], Z0 + hm + 0.09), new THREE.Vector3(Math.cos(am), 0, -Math.sin(am)), [0, 0], [1, 0], [1, 1], [0, 1], IRON);
          var bp = XYh(am, (A0[1] + A1[1]) / 2 + 0.08, hm); II.addW(VW(bp[0], bp[1], Z0 + hm), am, 0.1, 0.1, 0.1, [0.5, 0.42, 0.36]);
        }
        acc += arc;
      }
      // 井桁の角: 三つの山の先で、枕木の端が交互に飛び出す
      for (var k = 0; k < 3 && h0 < HTOP - 2.5; k++) {
        var ak = 0.0042 * hm + k * TAU / 3, pk = XYh(ak, R(ak, hm) + jr + 0.15, hm), tan = b % 2 ? ak : ak + Math.PI / 2;
        BI.addW(VW(pk[0], pk[1], Z0 + h0 + 0.3), tan, 3.2, 0.36, 0.28, col); BI.addW(VW(pk[0], pk[1], Z0 + h0 + 0.9), tan + 0.06, 3.0, 0.34, 0.26, col);
      }
    }
    scene.add(gT.mesh(M.mk)); scene.add(gIronRing.mesh(M.iron, false));

    // ================= 幹の外の筋交い(2方向にねじれて交差) =================
    var gB = new G(), NF = 14, NH = 240;
    [1, -1].forEach(function (dir, di) {
      for (var i = 0; i < NF; i++) {
        var prev = null, base = TAU * i / NF + di * Math.PI / NF;
        for (var hi = 0; hi <= NH; hi++) {
          var h = hi / NH * HTOP, a = base + dir * h * TAU / 430, r = R(a, h) + 0.05, half = 0.7 / r, th = 0.6, c = C(h);
          var cur = [[c[0] + Math.cos(a - half) * (r + th), c[1] + Math.sin(a - half) * (r + th)], [c[0] + Math.cos(a + half) * (r + th), c[1] + Math.sin(a + half) * (r + th)], [c[0] + Math.cos(a + half) * r, c[1] + Math.sin(a + half) * r], [c[0] + Math.cos(a - half) * r, c[1] + Math.sin(a - half) * r], h];
          if (prev) {
            var z0 = Z0 + prev[4], z1 = Z0 + h, v0 = prev[4] / 2.6, v1 = h / 2.6, cc = [0.92 - di * 0.08, 0.9 - di * 0.08, 0.88 - di * 0.08];
            [[0, 1, [0, 1]], [2, 3, [0, 1]], [1, 2, [0, 0.4]], [3, 0, [0, 0.4]]].forEach(function (e) {
              gB.quad(VW(prev[e[0]][0], prev[e[0]][1], z0), VW(prev[e[1]][0], prev[e[1]][1], z0), VW(cur[e[1]][0], cur[e[1]][1], z1), VW(cur[e[0]][0], cur[e[0]][1], z1), [v0, e[2][0]], [v0, e[2][1]], [v1, e[2][1]], [v1, e[2][0]], cc);
            });
            if (hi % 9 === 0) { var bq = XYh(a, r + th + 0.03, h); II.addW(VW(bq[0], bq[1], z1), a + Math.PI / 2, 1.6, 1.25, 0.16, IRON); }
          }
          prev = cur;
        }
      }
    });
    // 根: 地面をつかむ太い枕木の束
    for (var ri = 0; ri < 9; ri++) {
      var ra = ri / 9 * TAU + 0.2, r0 = R(ra, 0) - 2, L = 18 + rr() * 10;
      if (adiff(TH0, ra) < 0.45 || adiff(FLOORS[0].ga, ra) < 0.4) continue;
      var prevR = null;
      for (var k2 = 0; k2 <= 8; k2++) {
        var t = k2 / 8, rad = r0 + t * L, hh = 16 * Math.pow(1 - t, 1.6) + 0.3, w2 = 3.0 * (1 - t * 0.6), p0 = XYh(ra, rad, 0), nx = -Math.sin(ra) * w2 / 2, ny = Math.cos(ra) * w2 / 2, cur2 = [[p0[0] - nx, p0[1] - ny], [p0[0] + nx, p0[1] + ny], hh];
        if (prevR) {
          gB.quad(VW(prevR[0][0], prevR[0][1], Z0 + prevR[2]), VW(cur2[0][0], cur2[0][1], Z0 + cur2[2]), VW(cur2[1][0], cur2[1][1], Z0 + cur2[2]), VW(prevR[1][0], prevR[1][1], Z0 + prevR[2]), [0, 0], [1.5, 0], [1.5, 1], [0, 1], OLD);
          [0, 1].forEach(function (sd) { var A = prevR[sd], Bq = cur2[sd]; gB.quad(VW(A[0], A[1], Z0 - 0.5), VW(Bq[0], Bq[1], Z0 - 0.5), VW(Bq[0], Bq[1], Z0 + cur2[2]), VW(A[0], A[1], Z0 + prevR[2]), [0, 0], [1.5, 0], [1.5, prevR[2] / 1.2], [0, prevR[2] / 1.2], OLD2); });
          K.blockPoly([prevR[0], cur2[0], cur2[1], prevR[1]], Z0 - 5, Z0 + Math.max(prevR[2], cur2[2]));
        }
        prevR = cur2;
      }
    }

    // ================= 骨組み: 地面から立つ足(ねじれながら上がる) =================
    var SUBS = [], gS = new G();
    ((TD['骨組み'] || {})['足'] || []).forEach(function (sd, si) {
      var pts = sd['点'], SP = spline(pts), hA = pts[0][0], hB = pts[pts.length - 1][0];
      var S = { name: sd['名前'], h0: hA, h1: hB, tab: [] };
      for (var h = hA; h <= hB + 1; h += 1) { var v = SP(h); S.tab.push([TX + v[0], TY + v[1], v[2] * (h - hA < 10 ? 1 + 0.6 * Math.pow(1 - (h - hA) / 10, 2) : 1)]); }
      S.at = function (h) { var f = clamp(h, S.h0, S.h1) - S.h0, i = Math.min(S.tab.length - 2, Math.floor(f)), t = f - i, A = S.tab[i], B2 = S.tab[i + 1]; return [lerp(A[0], B2[0], t), lerp(A[1], B2[1], t), lerp(A[2], B2[2], t)]; };
      var NS2 = 14, sbh = 1.4, nb = Math.ceil((hB - hA) / sbh);
      for (var bb = 0; bb < nb; bb++) {
        var za = hA + bb * sbh, zb = Math.min(hB, za + sbh), c = S.at(za + sbh / 2), jr2 = 0.08 * Math.sin(bb * 2.1 + si), tone = 0.8 + 0.2 * rr(), cl = [tone, tone * 0.97, tone * 0.93], ac = 0, uo = rr() * 2;
        for (var j = 0; j < NS2; j++) {
          var a0 = j / NS2 * TAU, a1 = (j + 1) / NS2 * TAU, rA = c[2] * (1 + 0.12 * Math.cos(2 * a0 + bb * 0.05)) + jr2, rB = c[2] * (1 + 0.12 * Math.cos(2 * a1 + bb * 0.05)) + jr2;
          var P0 = [c[0] + Math.cos(a0) * rA, c[1] + Math.sin(a0) * rA], P1 = [c[0] + Math.cos(a1) * rB, c[1] + Math.sin(a1) * rB], ar = Math.hypot(P1[0] - P0[0], P1[1] - P0[1]), am = (a0 + a1) / 2;
          gS.face(VW(P0[0], P0[1], Z0 + za), VW(P1[0], P1[1], Z0 + za), VW(P1[0], P1[1], Z0 + zb), VW(P0[0], P0[1], Z0 + zb), new THREE.Vector3(Math.cos(am), 0, -Math.sin(am)), [ac / 2.6 + uo, za / 1.2], [(ac + ar) / 2.6 + uo, za / 1.2], [(ac + ar) / 2.6 + uo, zb / 1.2], [ac / 2.6 + uo, zb / 1.2], cl);
          gS.face(VW(P0[0], P0[1], Z0 + zb), VW(P1[0], P1[1], Z0 + zb), VW(c[0], c[1], Z0 + zb), VW(c[0], c[1], Z0 + zb), UPN, [0, 0], [1, 0], [0.5, 0.5], [0.5, 0.5], [cl[0] * 0.8, cl[1] * 0.8, cl[2] * 0.8]);
          ac += ar;
        }
        if (bb % 2 === 0) { var ka = bb * 0.37 + si; [0, Math.PI].forEach(function (o) { var pq = [c[0] + Math.cos(ka + o) * (c[2] + 0.1), c[1] + Math.sin(ka + o) * (c[2] + 0.1)]; BI.addW(VW(pq[0], pq[1], Z0 + za + 0.7), ka + o + Math.PI / 2 * (bb % 4 ? 1 : 0), 2.4, 0.34, 0.26, cl); }); }
        if (bb % 7 === 3) for (var j2 = 0; j2 < 8; j2++) { var aj = j2 / 8 * TAU, pj = [c[0] + Math.cos(aj) * (c[2] + 0.05), c[1] + Math.sin(aj) * (c[2] + 0.05)]; II.addW(VW(pj[0], pj[1], Z0 + za + 0.7), aj + Math.PI / 2, c[2] * 0.82, 0.06, 0.2, IRON); }
      }
      // 足の上: 枕木を交互に積んだ頭と、行灯
      var ct = S.at(hB);
      for (var kk = 0; kk < 6; kk++) BI.addW(VW(ct[0], ct[1], Z0 + hB + 0.2 + kk * 0.32), kk * 0.8 + si, ct[2] * 2.2 * (1 - kk * 0.1), 0.36, 0.3, OLD2);
      LI.addW(VW(ct[0], ct[1], Z0 + hB + 2.6), 0, 0.6, 0.6, 0.9, [1, 0.95, 0.85]);
      // 地面ではふさぐ
      var c0 = S.at(hA), cp = []; for (var q = 0; q < 12; q++) cp.push([c0[0] + Math.cos(q / 12 * TAU) * (c0[2] + 0.4), c0[1] + Math.sin(q / 12 * TAU) * (c0[2] + 0.4)]);
      K.blockPoly(cp, Z0 - 5, Z0 + 12);
      SUBS.push(S);
    });
    // 足と幹をつなぐ太い梁(枕木の束)。階の近く・階段・エレベーターはよける
    var TIES = [];
    function beamBundle(A, B2, w, col) {
      var d = new THREE.Vector3().subVectors(B2, A), L = d.length(); if (L < 1) return;
      var side = new THREE.Vector3(-d.z, 0, d.x).normalize(), up = new THREE.Vector3().crossVectors(side, d).normalize();
      [[-1, 0], [1, 0], [0, 1]].forEach(function (o) { var off = side.clone().multiplyScalar(o[0] * w * 0.55).add(up.clone().multiplyScalar(o[1] * w * 0.9)); BI.beam(A.clone().add(off), B2.clone().add(off), w, w, col); });
      for (var s = 3; s < L - 2; s += 6) { var p = A.clone().add(d.clone().multiplyScalar(s / L)); II.beam(p.clone().add(side.clone().multiplyScalar(-w * 1.2)), p.clone().add(side.clone().multiplyScalar(w * 1.2)), 0.18, 0.12, IRON); }
    }
    SUBS.forEach(function (S, si) {
      for (var li = 0; li < FLOORS.length - 1; li++) {
        var lo = FLOORS[li].h + 13, hi = FLOORS[li + 1].h - 9; if (lo > hi) continue;
        var zs = [lerp(lo, hi, (si * 0.29 + li * 0.17) % 1)]; [6, -6, 12, -12, 18, -18].forEach(function (o) { zs.push(zs[0] + o); });
        for (var zi = 0; zi < zs.length; zi++) {
          var zc = zs[zi]; if (zc < lo || zc > hi || zc < S.h0 + 6 || zc > S.h1 - 3) continue;
          var sc = S.at(zc), zt = zc - 6, a = angAt(sc[0], sc[1], zt), dist = Math.hypot(sc[0] - C(zt)[0], sc[1] - C(zt)[1]);
          if (!stairClear(a, zt - 2, zc + 1.5)) continue;
          if (adiff(a, evAng(zt)) * (R(a, zt) + EVD) < 9 || adiff(a, evAng(zc)) * (R(a, zc) + EVD) < 9) continue;
          var tp = XYh(a, R(a, zt) - 1.2, zt), toT = [tp[0] - sc[0], tp[1] - sc[1]], tl = Math.hypot(toT[0], toT[1]) || 1, sp = [sc[0] + toT[0] / tl * sc[2] * 0.6, sc[1] + toT[1] / tl * sc[2] * 0.6];
          beamBundle(VW(sp[0], sp[1], Z0 + zc), VW(tp[0], tp[1], Z0 + zt), 0.95, OLD2);
          TIES.push([S.name, Math.round(zc), Math.round(dist)]);
          break;
        }
      }
    });
    // 足どうしも、ななめの梁で支え合う(幹の近くを通るものは やめる)
    for (var sa = 0; sa < SUBS.length; sa++) {
      var SA = SUBS[sa], SB = SUBS[(sa + 1) % SUBS.length];
      [[30, 95], [150, 205]].forEach(function (zz) {
        if (zz[0] < SA.h0 + 4 || zz[1] > SB.h1 - 4 || zz[1] > SA.h1 || zz[0] > SB.h1) return;
        var A = SA.at(zz[0]), B2 = SB.at(zz[1]), ok = true;
        for (var t = 0; t <= 1; t += 0.1) { var x = lerp(A[0], B2[0], t), y = lerp(A[1], B2[1], t), z = lerp(zz[0], zz[1], t), c = C(z), a = Math.atan2(y - c[1], x - c[0]); if (Math.hypot(x - c[0], y - c[1]) < R(a, z) + EVD + 4) ok = false; FLOORS.forEach(function (f) { if (Math.abs(f.h - z) < 6) ok = false; }); }
        if (ok) beamBundle(VW(A[0], A[1], Z0 + zz[0]), VW(B2[0], B2[1], Z0 + zz[1]), 0.8, OLD);
      });
    }

    // ================= らせん階段(幹の曲がりに沿う・枕木の踏み板・支え・手すり・縄) =================
    var SI = new IC(GEO.box, MI.beam), RP = new IC(GEO.box, MI.plain), s = 0, n = 0, prevO = null, prevI = null, prevTop = null, SPTS = [], SHS = [];
    function stLink(thm, h) { for (var i = 1; i < FLOORS.length; i++) { var f = FLOORS[i]; if (!f.crown && Math.abs(h - f.h) < 2.2 && adiff(thm, f.sa) * (R(thm, h) + 3) < ODO) return true; } return false; }
    while (s < SMAX) {
      var th0 = TH0 + s, h0s = s / TAU * P, ds = 0.78 / (R(th0, h0s) + SIN + 2.5), s1 = Math.min(SMAX, s + ds), thm = TH0 + (s + s1) / 2, hmid = STH((s + s1) / 2 / TAU * P), hT = Z0 + STH(s1 / TAU * P);
      var ri0 = R(thm, hmid) + SIN, ro0 = ri0 + wd(s), rm = (ri0 + ro0) / 2, tone2 = 0.8 + rr() * 0.25, c2 = [tone2, tone2 * 0.97, tone2 * 0.93];
      [-1, 1].forEach(function (k3) { var q = XYh(thm + k3 * 0.2 / rm, rm, hmid); SI.addW(VW(q[0], q[1], hT - 0.11), thm + (rr() - 0.5) * 0.03, ro0 - ri0 + 0.25, 0.33, 0.22, c2); });
      var O = XYh(thm, ro0 - 0.15, hmid), I2 = XYh(thm, ri0 + 0.2, hmid), Ov = VW(O[0], O[1], hT - 0.4), Iv = VW(I2[0], I2[1], hT - 0.4);
      if (prevO) { SI.beam(prevO, Ov, 0.3, 0.38, OLD2); SI.beam(prevI, Iv, 0.3, 0.38, OLD2); }
      prevO = Ov; prevI = Iv;
      if (n % 2 === 0) { SPTS.push(XYh(thm, (ri0 + ro0) / 2, hmid)); SHS.push(Z0 + hmid / 1 * 1); }
      var link = stLink(thm, hmid);
      if (n % 3 === 0) {
        var pp = XYh(thm, ro0 + 0.05, hmid), top = VW(pp[0], pp[1], hT + 1.1);
        if (link) prevTop = null;
        else {
          SI.addW(VW(pp[0], pp[1], hT + 0.35), thm, 0.18, 0.18, 1.5, OLD2);
          if (prevTop) { SI.beam(prevTop, top, 0.14, 0.12, OLD); RP.beam(prevTop.clone().setY(prevTop.y - 0.45), top.clone().setY(top.y - 0.45), 0.05, 0.05, [0.55, 0.45, 0.3]); }
          prevTop = top;
        }
      }
      if (n % 10 === 5) {      // ななめの支え(幹から)と、上から吊る鉄の棒
        var wq = XYh(thm, ri0 - SIN - 0.1, hmid - 5.5), oq = XYh(thm, ro0 - 0.3, hmid);
        SI.beam(VW(wq[0], wq[1], hT - 5.5), VW(oq[0], oq[1], hT - 0.45), 0.3, 0.3, OLD2);
        var wu = XYh(thm, R(thm, hmid + 6) - 0.1, hmid + 6); RP.beam(VW(oq[0], oq[1], hT - 0.2), VW(wu[0], wu[1], hT + 6), 0.05, 0.05, IRON);
      }
      s = s1; n++;
    }
    // 歩ける面(階段)は 30 点ずつに分けて登録
    (function () { var last = Z0 + HTOP, e = XYh(TH0 + SMAX, R(TH0 + SMAX, HTOP) + SIN + 2.4, HTOP); SPTS.push(e); SHS.push(last); for (var i = 0; i < SPTS.length - 1; i += 29) K.surfPath(SPTS.slice(i, i + 31), 4.2, SHS.slice(i, i + 31)); })();

    // ================= 看板(お店の名前・階の案内)を1枚の画像に =================
    // ================= 看板(お店の名前・階の案内)を1枚の画像に =================
    var SIGNS = [];   // [文字, 色, 地の色] の順に並べ、番号でさす
    function signIdx(text, fg, bg, sub) { SIGNS.push([text, fg || '#f3e3b8', bg || '#2a1d14', sub || '']); return SIGNS.length - 1; }
    var signTex = null;
    function makeSignTex() {
      signTex = cvs(2048, 2048, function (g) {
        SIGNS.forEach(function (s, i) {
          var x = (i % 4) * 512, y = Math.floor(i / 4) * 128;
          var gr = g.createLinearGradient(x, y, x, y + 128); gr.addColorStop(0, s[2]); gr.addColorStop(1, '#120c08'); g.fillStyle = gr; g.fillRect(x, y, 512, 128);
          for (var k = 0; k < 50; k++) { g.fillStyle = 'rgba(0,0,0,0.2)'; g.fillRect(x, y + Math.random() * 128, 512, 1); }
          g.strokeStyle = s[1]; g.lineWidth = 5; g.strokeRect(x + 8, y + 8, 496, 112);
          g.fillStyle = s[1]; g.textAlign = 'center'; g.textBaseline = 'middle';
          var fs = s[3] ? 44 : 56; g.font = 'bold ' + fs + 'px "Hiragino Mincho ProN", "Yu Mincho", serif';
          while (g.measureText(s[0]).width > 470 && fs > 20) { fs -= 2; g.font = 'bold ' + fs + 'px "Hiragino Mincho ProN", "Yu Mincho", serif'; }
          g.fillText(s[0], x + 256, y + (s[3] ? 46 : 66));
          if (s[3]) { var f2 = 24; g.font = '600 ' + f2 + 'px "Hiragino Sans", sans-serif'; while (g.measureText(s[3]).width > 480 && f2 > 12) { f2--; g.font = '600 ' + f2 + 'px "Hiragino Sans", sans-serif'; } g.fillText(s[3], x + 256, y + 96); }
        });
      });
    }
    var gSign = new G();
    function signQuad(A, B, C, D, N, idx) {   // A=左下 B=右下 C=右上 D=左上(読む人から見て)
      var cx = idx % 4, cy = Math.floor(idx / 4), u0 = cx / 4, u1 = (cx + 1) / 4, v1 = 1 - cy / 16, v0 = 1 - (cy + 1) / 16;
      gSign.quad(A, B, C, D, [u0, v0], [u1, v0], [u1, v1], [u0, v1], WHITE, N);
    }

    // ================= お店の中(近いお店だけ作る) =================
    function newB() { return { g: { walnut: new G(), deck: new G(), plain: new G(), glass: new G(), lamp: new G() }, i: { box: new IC(GEO.box, MI.plain), cyl: new IC(GEO.cyl, MI.plain), sph: new IC(GEO.sph, MI.plain), cone: new IC(GEO.cone, MI.cloth), ico: new IC(GEO.ico, MI.plain), gloss: new IC(GEO.cyl, MI.gloss), glow: new IC(GEO.sph, MI.glow, false), glowC: new IC(GEO.cyl6, MI.glow, false), beam: new IC(GEO.box, MI.beam), iron: new IC(GEO.box, MI.iron), cloth: new IC(GEO.box, MI.cloth) } }; }
    var MB = { walnut: M.walnut, deck: M.deck, plain: M.plain, glass: M.glass, lamp: M.lamp };
    function finishB(B, grp, dimFn) {
      var tris = 0;
      Object.keys(B.g).forEach(function (k) { var g = B.g[k]; if (!g.p.length) return; if (dimFn && k !== 'lamp' && k !== 'glass') for (var i = 0; i < g.c.length; i += 3) { var kk = dimFn(g.p[i + 1]); g.c[i] *= kk; g.c[i + 1] *= kk; g.c[i + 2] *= kk; } var m = g.mesh(MB[k]); grp.add(m); tris += g.size(); });
      Object.keys(B.i).forEach(function (k) {
        var ic = B.i[k]; if (!ic.ms.length) return;
        if (dimFn && k !== 'glow' && k !== 'glowC') for (var i = 0; i < ic.ms.length; i++) { var y = ic.ms[i].elements[13], kk = dimFn(y), c = ic.cs[i] || [1, 1, 1]; ic.cs[i] = [c[0] * kk, c[1] * kk, c[2] * kk]; }
        var m = ic.mesh(); grp.add(m); tris += ic.ms.length * ((ic.geo.index ? ic.geo.index.count : ic.geo.attributes.position.count) / 3);
      });
      return tris;
    }
    function rc(pal, r) { return pal[Math.floor(r() * pal.length)]; }
    var BOTTLE = [[0.25, 0.45, 0.2], [0.55, 0.3, 0.1], [0.7, 0.55, 0.2], [0.15, 0.25, 0.35], [0.85, 0.85, 0.8], [0.5, 0.1, 0.12], [0.3, 0.2, 0.1]];
    var BOOK = [[0.55, 0.12, 0.1], [0.12, 0.22, 0.42], [0.15, 0.35, 0.2], [0.6, 0.45, 0.2], [0.3, 0.2, 0.15], [0.8, 0.75, 0.6], [0.4, 0.15, 0.35], [0.1, 0.1, 0.1]];
    var FLOWER = [[0.95, 0.35, 0.45], [0.98, 0.8, 0.3], [0.95, 0.95, 0.9], [0.6, 0.35, 0.8], [0.95, 0.5, 0.2], [0.9, 0.2, 0.25]];
    var PASTEL = [[0.95, 0.75, 0.8], [0.75, 0.9, 0.85], [0.98, 0.92, 0.7], [0.8, 0.85, 0.98], [0.95, 0.85, 0.7], [0.85, 0.95, 0.75]];
    function shopInterior(S) {
      var F = S.F, t = S.th, w = S.w, d = S.d, hg = S.hg, iw = w / 2 - 0.35, v0 = 0.35, v1 = d - 0.35, r = K.rnd(1000 + S.id * 17), B = newB(), I = B.i, g = B.g, A = t.acc;
      var blocks = [];
      function blk(u0, u1, a0, a1) { if (!S.blocked) blocks.push(F.rect(u0, u1, a0, a1)); }
      // ---- 部品 ----
      function counter(u0, u1, v, deep) { lbox(g.walnut, F, u0, u1, v - deep / 2, v + deep / 2, 0, 1.0, [0.9, 0.85, 0.8], { us: 1.2 }); lbox(g.walnut, F, u0 - 0.05, u1 + 0.05, v - deep / 2 - 0.08, v + deep / 2 + 0.05, 1.0, 1.08, [0.6, 0.45, 0.35], { us: 1.2 }); I.iron.add(F, (u0 + u1) / 2, v - deep / 2 - 0.25, 0.22, u1 - u0, 0.05, 0.05, [0.75, 0.6, 0.3]); blk(u0, u1, v - deep / 2, v + deep / 2); }
      function stool(u, v) { I.cyl.add(F, u, v, 0.75, 0.38, 0.38, 0.08, A); I.iron.add(F, u, v, 0.38, 0.05, 0.05, 0.72, [0.2, 0.18, 0.16]); I.cyl.add(F, u, v, 0.02, 0.36, 0.36, 0.03, [0.2, 0.18, 0.16]); }
      function chair(u, v, yaw, c) { I.box.add(F, u, v, 0.46, 0.44, 0.44, 0.06, c || [0.45, 0.32, 0.22], yaw); I.box.add(F, u + Math.sin(yaw || 0) * 0, v + 0.2 * Math.cos(yaw || 0), 0.75, 0.42, 0.05, 0.55, c || [0.45, 0.32, 0.22], yaw); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { I.box.add(F, u + q[0] * 0.18, v + q[1] * 0.18, 0.22, 0.04, 0.04, 0.44, [0.3, 0.22, 0.16]); }); }
      function table(u, v, round, sz, h, c) { if (round) I.cyl.add(F, u, v, h, sz, sz, 0.05, c || [0.55, 0.4, 0.28]); else I.box.add(F, u, v, h, sz, sz, 0.05, c || [0.55, 0.4, 0.28]); I.iron.add(F, u, v, h / 2, 0.08, 0.08, h, [0.2, 0.18, 0.16]); I.cyl.add(F, u, v, 0.02, 0.45, 0.45, 0.03, [0.2, 0.18, 0.16]); }
      function pendant(u, v, z, c) { I.iron.add(F, u, v, (hg - 0.3 + z) / 2, 0.015, 0.015, hg - 0.3 - z, [0.1, 0.1, 0.1]); I.cone.add(F, u, v, z + 0.12, 0.42, 0.42, 0.25, c || A); I.glow.add(F, u, v, z, 0.16, 0.16, 0.16, [1, 0.92, 0.75]); }
      function plant(u, v, s) { I.cyl.add(F, u, v, 0.18 * s, 0.34 * s, 0.34 * s, 0.36 * s, [0.55, 0.32, 0.2]); I.box.add(F, u, v, 0.5 * s, 0.03, 0.03, 0.6 * s, [0.3, 0.22, 0.12]); for (var k = 0; k < 16; k++) { var lz = (0.45 + r() * 0.75) * s; I.ico.add(F, u + (r() - 0.5) * 0.55 * s, v + (r() - 0.5) * 0.55 * s, lz, 0.17 * s, 0.07 * s, 0.13 * s, [0.1 + r() * 0.12, 0.32 + r() * 0.22, 0.08], r() * 6, r() - 0.5); } }
      function shelfAlong(side, a0, a1, levels, depth, kind) {     // 壁ぞいの棚。side: 'L' 'R' 'K'
        var top = levels[levels.length - 1] + 0.45;
        function P(a, off) { return side === 'K' ? [a, v1 - off] : [side === 'L' ? -iw + off : iw - off, a]; }
        var c0 = P(a0, depth / 2), c1 = P(a1, depth / 2), mid = P((a0 + a1) / 2, depth / 2), L = a1 - a0;
        if (side === 'K') { lbox(g.walnut, F, a0, a1, v1 - depth, v1, 0, 0.08, [0.6, 0.5, 0.4]); blk(a0, a1, v1 - depth, v1); } else { var ua = side === 'L' ? -iw : iw - depth; lbox(g.walnut, F, ua, ua + depth, a0, a1, 0, 0.08, [0.6, 0.5, 0.4]); blk(ua, ua + depth, a0, a1); }
        levels.forEach(function (z) { if (side === 'K') I.box.add(F, mid[0], mid[1], z, L, depth, 0.04, [0.5, 0.38, 0.28]); else I.box.add(F, mid[0], mid[1], z, depth, L, 0.04, [0.5, 0.38, 0.28]); });
        [a0, a1].forEach(function (a) { var p = P(a, depth / 2); I.box.add(F, p[0], p[1], top / 2, side === 'K' ? 0.05 : depth, side === 'K' ? depth : 0.05, top, [0.45, 0.33, 0.24]); });
        levels.forEach(function (z, li) {
          for (var a = a0 + 0.12; a < a1 - 0.1;) {
            var p = P(a, depth / 2), step = item(kind, p[0], p[1], z + 0.02, side, li); a += step;
          }
        });
        if (kind === 'bottle') levels.forEach(function (z) { var p = P((a0 + a1) / 2, 0.04); I.glowC.add(F, p[0], p[1], z + 0.06, side === 'K' ? L : 0.02, side === 'K' ? 0.02 : L, 0.02, t.lc === 0xb8c8ff ? [0.6, 0.7, 1] : [1, 0.75, 0.45]); });
      }
      function item(kind, u, v, z, side, li) {      // 棚の上の品物を1つ置いて、次までの幅を返す
        var c;
        switch (kind) {
          case 'bottle': c = rc(BOTTLE, r); var hb = 0.24 + r() * 0.12; I.gloss.add(F, u, v, z + hb / 2, 0.075, 0.075, hb, c); I.gloss.add(F, u, v, z + hb + 0.04, 0.03, 0.03, 0.08, c); return 0.1 + r() * 0.03;
          case 'book': c = rc(BOOK, r); var hk = 0.22 + r() * 0.1, wk = 0.03 + r() * 0.03; I.box.add(F, u, v, z + hk / 2, side === 'K' ? wk : 0.18, side === 'K' ? 0.18 : wk, hk, c); return wk + 0.005;
          case 'jar': c = rc([[0.85, 0.82, 0.76], [0.4, 0.5, 0.6], [0.6, 0.35, 0.2], [0.2, 0.3, 0.25], [0.9, 0.9, 0.88]], r); var hj = 0.12 + r() * 0.2; if (r() < 0.5) I.cyl.add(F, u, v, z + hj / 2, 0.16, 0.16, hj, c); else I.sph.add(F, u, v, z + 0.09, 0.2, 0.2, 0.18, c); return 0.24;
          case 'perfume': c = rc(PASTEL, r); I.gloss.add(F, u, v, z + 0.07, 0.07, 0.07, 0.14, c); I.box.add(F, u, v, z + 0.16, 0.03, 0.03, 0.04, [0.8, 0.65, 0.3]); return 0.13;
          case 'box': c = rc(t.t === 'choco' ? [[0.35, 0.18, 0.1], [0.8, 0.65, 0.4], [0.6, 0.15, 0.2], [0.95, 0.92, 0.85]] : PASTEL, r); I.box.add(F, u, v, z + 0.05, 0.16, 0.16, 0.1, c); return 0.2;
          case 'record': c = rc(BOOK.concat(PASTEL), r); I.box.add(F, u, v, z + 0.16, side === 'K' ? 0.012 : 0.31, side === 'K' ? 0.31 : 0.012, 0.31, c); return 0.016;
          case 'bread': I.ico.add(F, u, v, z + 0.06, 0.26, 0.16, 0.12, [0.75, 0.5, 0.25]); return 0.28;
          case 'hat': c = rc([[0.15, 0.12, 0.1], [0.55, 0.42, 0.28], [0.85, 0.8, 0.7], [0.3, 0.3, 0.35], [0.5, 0.15, 0.12]], r); I.cyl.add(F, u, v, z + 0.01, 0.34, 0.34, 0.02, c); I.cyl.add(F, u, v, z + 0.09, 0.18, 0.18, 0.15, c); return 0.38;
          case 'clock': I.cyl.add(F, u, v, z + 0.12, 0.22, 0.22, 0.05, [0.85, 0.75, 0.5], 0, Math.PI / 2); return 0.3;
          case 'candle': var hc = 0.1 + r() * 0.25; I.cyl.add(F, u, v, z + hc / 2, 0.07, 0.07, hc, [0.95, 0.92, 0.85]); if (r() < 0.6) I.glow.add(F, u, v, z + hc + 0.03, 0.03, 0.03, 0.05, [1, 0.8, 0.4]); return 0.11;
          case 'stationery': c = rc(BOOK.concat(PASTEL), r); I.box.add(F, u, v, z + 0.04, 0.12, 0.18, 0.08, c); return 0.15;
          default: c = rc(PASTEL, r); I.box.add(F, u, v, z + 0.08, 0.15, 0.15, 0.15, c); return 0.2;
        }
      }
      // ---- お店の種類ごとの作り ----
      var kindOf = { flower: 'jar', books: 'book', bakery: 'bread', records: 'record', perfume: 'perfume', clocks: 'clock', lamps: 'jar', hats: 'hat', pottery: 'jar', choco: 'box', music: 'box', stationery: 'stationery', maps: 'book', candles: 'candle', gelato: 'box' };
      var ty = t.t;
      if (ty === 'bar' || ty === 'wine' || ty === 'cocktail' || ty === 'sky' || ty === 'beer') {
        shelfAlong('K', -iw + 0.6, iw - 0.6, [0.95, 1.45, 1.95, 2.45], 0.32, ty === 'beer' ? 'jar' : 'bottle');
        counter(-iw + 1.0, iw - 1.6, v1 - 1.55, 0.6);
        for (var su = -iw + 1.3; su < iw - 1.7; su += 0.75) stool(su, v1 - 2.2);
        for (var pu = -iw + 1.6; pu < iw - 1.6; pu += 1.5) pendant(pu, v1 - 1.55, 2.3, A);
        if (ty === 'beer') { for (var bv = 1.4; bv < v1 - 3; bv += 1.9) { I.box.add(F, -0.2, bv, 0.75, iw * 1.4, 0.8, 0.07, [0.55, 0.4, 0.26]); [-0.8, 0.8].forEach(function (o) { I.box.add(F, -0.2, bv + o, 0.45, iw * 1.4, 0.32, 0.06, [0.5, 0.36, 0.24]); }); blk(-0.2 - iw * 0.7, -0.2 + iw * 0.7, bv - 0.4, bv + 0.4); }
          for (var bb = v0 + 0.6; bb < v1 - 2.5; bb += 0.9) { I.cyl.add(F, -iw + 0.45, bb, 0.42, 0.8, 0.8, 0.85, [0.5, 0.33, 0.2]); I.iron.add(F, -iw + 0.45, bb, 0.2, 0.82, 0.82, 0.04, [0.3, 0.3, 0.3]); } }
        else {
          [[-iw + 1.3, 1.6], [iw - 1.3, 1.6], [-iw + 1.3, 3.4], [iw - 1.3, 3.4]].forEach(function (q, k) { if (q[1] > v1 - 2.8) return; table(q[0], q[1], true, 0.75, 0.74, ty === 'cocktail' ? [0.85, 0.8, 0.7] : null); chair(q[0] - 0.6, q[1], Math.PI / 2, ty === 'cocktail' ? A : null); chair(q[0] + 0.6, q[1], -Math.PI / 2, ty === 'cocktail' ? A : null); });
          if (ty === 'wine') for (var wb = v0 + 0.5; wb < v1 - 2.6; wb += 0.9) { I.cyl.add(F, iw - 0.5, wb, 0.5, 0.85, 0.85, 1.0, [0.45, 0.28, 0.16]); I.iron.add(F, iw - 0.5, wb, 0.25, 0.87, 0.87, 0.05, [0.25, 0.25, 0.25]); I.iron.add(F, iw - 0.5, wb, 0.78, 0.87, 0.87, 0.05, [0.25, 0.25, 0.25]); }
          if (t.n.indexOf('ジャズ') >= 0) { I.box.add(F, -iw + 1.2, v0 + 0.9, 0.55, 1.5, 0.6, 1.1, [0.06, 0.06, 0.06]); I.box.add(F, -iw + 1.2, v0 + 1.35, 0.95, 1.5, 0.3, 0.05, [0.9, 0.9, 0.88]); blk(-iw + 0.4, -iw + 2.0, v0 + 0.5, v0 + 1.5); }
          if (ty === 'cocktail') { I.cyl.add(F, 0, v1 - 0.02, 2.4, 1.1, 1.1, 0.03, [0.85, 0.75, 0.45], 0, Math.PI / 2); I.box.add(F, -iw + 0.35, d / 2, 0.45, 0.6, d * 0.5, 0.5, A); }
          if (ty === 'sky') { I.cyl.add(F, iw - 1.0, v0 + 1.0, 1.0, 0.12, 0.12, 2.0, [0.6, 0.5, 0.3], 0, -0.6); }
        }
      } else if (ty === 'cafe' || ty === 'bakery' || ty === 'gelato') {
        lbox(g.walnut, F, -iw, -iw + 0.7, 1.6, v1 - 0.8, 0, 1.0, [0.9, 0.85, 0.8], { us: 1.2 }); lbox(g.walnut, F, -iw - 0.05, -iw + 0.78, 1.55, v1 - 0.75, 1.0, 1.06, [0.6, 0.45, 0.35]); blk(-iw, -iw + 0.7, 1.6, v1 - 0.8);
        lbox(g.glass, F, -iw + 0.05, -iw + 0.65, 1.8, 3.4, 1.06, 1.5, WHITE);
        for (var k = 0; k < 10; k++) I[ty === 'bakery' ? 'ico' : 'sph'].add(F, -iw + 0.2 + (k % 2) * 0.25, 1.95 + Math.floor(k / 2) * 0.3, 1.13, 0.16, 0.16, 0.1, ty === 'gelato' ? rc(PASTEL, r) : (ty === 'bakery' ? [0.78, 0.52, 0.25] : rc([[0.95, 0.9, 0.85], [0.5, 0.25, 0.15], [0.9, 0.5, 0.5]], r)));
        if (ty === 'cafe') { I.box.add(F, -iw + 0.35, v1 - 1.4, 1.25, 0.5, 0.45, 0.45, [0.75, 0.75, 0.76]); I.cyl.add(F, -iw + 0.35, v1 - 2.1, 1.25, 0.3, 0.3, 0.5, [0.6, 0.4, 0.2]); }
        shelfAlong('K', -iw + 1.0, iw - 0.4, [1.1, 1.6, 2.1], 0.3, ty === 'bakery' ? 'bread' : 'jar');
        for (var tu = -iw + 2.0; tu < iw - 0.8; tu += 1.7) for (var tv = 1.3; tv < v1 - 1.6; tv += 1.8) { table(tu, tv, (tu + tv) % 2 > 1, 0.7, 0.74); chair(tu - 0.55, tv, Math.PI / 2); chair(tu + 0.55, tv, -Math.PI / 2); }
        for (var pp2 = 1.4; pp2 < v1 - 0.6; pp2 += 1.6) pendant(0.6, pp2, 2.4, A);
        plant(iw - 0.5, v0 + 0.5, 1.4); plant(iw - 0.5, v1 - 0.6, 1.2);
      } else if (ty === 'tea') {
        for (var ta = -iw + 1.2; ta < iw - 0.8; ta += 2.0) for (var tb = 1.5; tb < v1 - 0.8; tb += 2.0) { I.box.add(F, ta, tb, 0.33, 0.9, 0.6, 0.05, [0.35, 0.15, 0.1]); [-0.6, 0.6].forEach(function (o) { I.cloth.add(F, ta, tb + o, 0.05, 0.5, 0.5, 0.08, [0.45, 0.15, 0.2]); }); I.sph.add(F, ta, tb, 0.42, 0.14, 0.14, 0.12, [0.2, 0.3, 0.22]); }
        for (var lk = 0; lk < 4; lk++) { I.glow.add(F, -iw + 1.2 + lk * (2 * iw - 2.4) / 3, d / 2, 2.4, 0.45, 0.45, 0.6, [1, 0.92, 0.8]); }
        shelfAlong('K', -iw + 0.6, iw - 0.6, [0.6, 1.2], 0.3, 'jar');
      } else if (ty === 'lounge') {
        for (var hk = 0; hk < 3; hk++) { var hu = -iw + 1.5 + hk * (2 * iw - 3) / 2; I.iron.add(F, hu, d / 2, 1.0, 0.04, 2.6, 0.04, [0.6, 0.5, 0.35]); I.cloth.add(F, hu, d / 2, 0.75, 0.9, 2.0, 0.12, rc([[0.85, 0.4, 0.3], [0.3, 0.55, 0.5], [0.9, 0.8, 0.6]], r)); [d / 2 - 1.3, d / 2 + 1.3].forEach(function (pv) { I.beam.add(F, hu, pv, 0.75, 0.16, 0.16, 1.5, OLD2); }); }
        I.cloth.add(F, 0, v1 - 1.0, 0.3, 2 * iw - 1.5, 0.9, 0.45, A); I.cloth.add(F, 0, v1 - 0.5, 0.65, 2 * iw - 1.5, 0.25, 0.7, A); blk(-iw + 0.75, iw - 0.75, v1 - 1.45, v1);
        I.cloth.add(F, 0, d / 2, 0.01, 2 * iw - 1, d - 2, 0.02, [0.7, 0.55, 0.4]);
        plant(-iw + 0.5, v0 + 0.5, 1.6); plant(iw - 0.5, v0 + 0.5, 1.6); for (var ll = 0; ll < 3; ll++) pendant(-iw + 1.5 + ll * (2 * iw - 3) / 2, d / 2, 2.4, [0.9, 0.8, 0.6]);
      } else if (ty === 'gallery') {
        ['L', 'R'].forEach(function (sd) { for (var ga2 = 1.2; ga2 < v1 - 0.8; ga2 += 1.9) { var cu = sd === 'L' ? -iw + 0.03 : iw - 0.03, c = rc([[0.85, 0.3, 0.2], [0.2, 0.35, 0.6], [0.95, 0.8, 0.3], [0.15, 0.15, 0.15], [0.6, 0.75, 0.6]], r); I.box.add(F, cu, ga2, 1.7, 0.05, 1.3, 1.0, [0.1, 0.1, 0.1]); I.box.add(F, cu + (sd === 'L' ? 0.02 : -0.02), ga2, 1.7, 0.03, 1.15, 0.85, c); I.glow.add(F, cu + (sd === 'L' ? 0.5 : -0.5), ga2, hg - 0.5, 0.12, 0.12, 0.12, [1, 1, 0.95]); } });
        for (var gb = -1; gb <= 1; gb += 2) { I.box.add(F, gb * 0.9, d / 2, 0.45, 0.45, 1.8, 0.08, [0.55, 0.42, 0.3]); }
        I.box.add(F, 0, v1 - 0.4, 1.7, 2.6, 0.05, 1.6, [0.1, 0.1, 0.1]); I.box.add(F, 0, v1 - 0.43, 1.7, 2.45, 0.03, 1.45, [0.85, 0.82, 0.75]);
        for (var ab = 0; ab < 9; ab++) I.box.add(F, -1.0 + (ab % 3) * 1.0, v1 - 0.45, 1.25 + Math.floor(ab / 3) * 0.45, 0.6 * r() + 0.2, 0.02, 0.3, rc(FLOWER, r));
      } else if (ty === 'green') {
        for (var gk = 0; gk < 18; gk++) plant(-iw + 0.5 + r() * (2 * iw - 1), v0 + 0.5 + r() * (v1 - v0 - 1), 0.8 + r() * 1.0);
        for (var hgp = 0; hgp < 8; hgp++) { var hx = -iw + 0.8 + r() * (2 * iw - 1.6), hv = 1 + r() * (v1 - 2); I.iron.add(F, hx, hv, hg - 0.7, 0.01, 0.01, 0.8, [0.2, 0.2, 0.2]); for (var hl = 0; hl < 14; hl++) I.ico.add(F, hx + (r() - 0.5) * 0.4, hv + (r() - 0.5) * 0.4, hg - 1.0 - r() * 0.9, 0.12, 0.06, 0.16, [0.15, 0.45, 0.15], r() * 6); }
        for (var gt = -1; gt <= 1; gt += 2) { table(gt * 1.3, d / 2, true, 0.75, 0.74, [0.9, 0.9, 0.88]); chair(gt * 1.3 - 0.55, d / 2, Math.PI / 2, [0.9, 0.9, 0.88]); chair(gt * 1.3 + 0.55, d / 2, -Math.PI / 2, [0.9, 0.9, 0.88]); }
      } else {        // 品物のお店
        var kd = kindOf[ty] || 'jar';
        shelfAlong('L', 1.0, v1 - 0.4, [0.35, 0.85, 1.35, 1.85, 2.35], 0.38, kd);
        shelfAlong('R', 1.0, v1 - 0.4, [0.35, 0.85, 1.35, 1.85, 2.35], 0.38, kd);
        shelfAlong('K', -iw + 0.8, iw - 0.8, [0.35, 0.85, 1.35, 1.85], 0.38, kd);
        // まん中の台
        lbox(g.walnut, F, -1.0, 1.0, d / 2 - 0.6, d / 2 + 0.6, 0, 0.85, [0.85, 0.8, 0.75], { us: 1.2 }); blk(-1.0, 1.0, d / 2 - 0.6, d / 2 + 0.6);
        for (var ci = 0; ci < 8; ci++) item(kd === 'record' ? 'box' : kd, -0.75 + (ci % 4) * 0.5, d / 2 - 0.3 + Math.floor(ci / 4) * 0.6, 0.86, 'K', 0);
        // 帳場
        lbox(g.walnut, F, iw - 1.8, iw - 0.5, 0.9, 1.5, 0, 1.0, [0.8, 0.72, 0.65], { us: 1.2 }); blk(iw - 1.8, iw - 0.5, 0.9, 1.5);
        I.box.add(F, iw - 1.15, 1.2, 1.12, 0.35, 0.25, 0.22, [0.7, 0.6, 0.35]);
        if (ty === 'flower') for (var fb = 0; fb < 12; fb++) { var fu = -iw + 0.9 + (fb % 6) * (2 * iw - 1.8) / 5, fv = 1.2 + Math.floor(fb / 6) * 0.9; I.cyl.add(F, fu, fv, 0.25, 0.35, 0.35, 0.5, [0.5, 0.52, 0.55]); for (var fl2 = 0; fl2 < 9; fl2++) I.sph.add(F, fu + (r() - 0.5) * 0.35, fv + (r() - 0.5) * 0.35, 0.6 + r() * 0.45, 0.14, 0.14, 0.14, rc(FLOWER, r)); }
        if (ty === 'lamps' || ty === 'candles') for (var lp = 0; lp < 22; lp++) { var lx = -iw + 0.7 + r() * (2 * iw - 1.4), lv = 0.9 + r() * (v1 - 1.5), lz = hg - 0.9 - r() * 1.0; I.iron.add(F, lx, lv, (lz + hg - 0.3) / 2, 0.01, 0.01, hg - 0.3 - lz, [0.1, 0.1, 0.1]); I.glow.add(F, lx, lv, lz, 0.22 + r() * 0.25, 0.22 + r() * 0.25, 0.26 + r() * 0.3, rc([[1, 0.85, 0.6], [1, 0.7, 0.5], [0.95, 0.95, 0.85], [1, 0.6, 0.4]], r)); }
        if (ty === 'clocks') for (var cw = 0; cw < 12; cw++) { var cu2 = -iw + 0.8 + (cw % 6) * (2 * iw - 1.6) / 5, cz = 2.6 + Math.floor(cw / 6) * 0.6; I.cyl.add(F, cu2, v1 - 0.03, cz, 0.42, 0.42, 0.04, [0.9, 0.85, 0.7], 0, Math.PI / 2); I.box.add(F, cu2, v1 - 0.06, cz + 0.08, 0.02, 0.01, 0.16, [0.1, 0.1, 0.1]); }
        if (ty === 'music') { [-iw + 0.04, iw - 0.04].forEach(function (cu3) { for (var gq = 0; gq < 4; gq++) { var gv = 1.4 + gq * (v1 - 2) / 3; I.cyl.add(F, cu3, gv, 2.7, 0.45, 0.06, 0.55, rc([[0.75, 0.4, 0.15], [0.15, 0.1, 0.08], [0.85, 0.75, 0.55]], r), Math.PI / 2, Math.PI / 2); I.box.add(F, cu3, gv, 3.35, 0.03, 0.06, 0.75, [0.3, 0.2, 0.12]); } }); I.box.add(F, 0, d / 2 + 1.5, 0.55, 1.4, 0.55, 1.1, [0.05, 0.05, 0.05]); blk(-0.7, 0.7, d / 2 + 1.2, d / 2 + 1.8); }
        if (ty === 'maps') { I.sph.add(F, 0, d / 2, 1.2, 0.5, 0.5, 0.5, [0.35, 0.5, 0.6]); I.iron.add(F, 0, d / 2, 1.0, 0.04, 0.04, 0.3, [0.6, 0.5, 0.3]); I.cyl.add(F, 1.6, d / 2 + 1.5, 1.3, 0.12, 0.12, 1.2, [0.7, 0.55, 0.3], 0, 0.9); }
        if (ty === 'hats') for (var hs = 0; hs < 5; hs++) { var hx2 = -1.6 + hs * 0.8; I.iron.add(F, hx2, d / 2 + 1.6, 0.75, 0.03, 0.03, 1.5, [0.2, 0.2, 0.2]); item('hat', hx2, d / 2 + 1.6, 1.5, 'K', 0); }
        if (ty === 'records') { for (var cr = 0; cr < 4; cr++) { var cu4 = -1.5 + cr * 1.0; I.box.add(F, cu4, d / 2 + 1.6, 0.4, 0.8, 0.45, 0.8, [0.5, 0.35, 0.22]); for (var rk = 0; rk < 14; rk++) I.box.add(F, cu4 - 0.32 + rk * 0.05, d / 2 + 1.6, 0.95, 0.012, 0.32, 0.32, rc(BOOK.concat(PASTEL), r)); } blk(-2, 2, d / 2 + 1.3, d / 2 + 1.9); }
        for (var pk2 = 0; pk2 < 3; pk2++) pendant(-iw + 1.5 + pk2 * (2 * iw - 3) / 2, d / 2, 2.5, A);
      }
      if (!S.blocked) { blocks.forEach(function (q) { K.blockPoly(q, F.fl - 0.5, F.fl + 2.4); }); S.blocked = true; }
      var grp = new THREE.Group(), z0 = F.fl;
      grp.userData.tris = finishB(B, grp, function (y) { return dimAt(t, y - z0) * 1.15; });
      return grp;
    }

    // ================= お店の外がわ(壁・窓・屋根・看板) =================
    function makeShop(f, pts, th, a, onDeck, size) {
      var z = f.z !== undefined ? f.z : Z0 + f.h, E = pts[pts.length - 1], Ep = pts[pts.length - 2], dx = E[0] - Ep[0], dy = E[1] - Ep[1], dl = Math.hypot(dx, dy); dx /= dl; dy /= dl;
      var w = size ? size.w : 9 + rr() * 3, d = size ? size.d : 8 + rr() * 2.5, hg = 4.5 + rr() * 0.8, phi = Math.atan2(-dy, -dx), rot = Math.atan2(Math.cos(phi), -Math.sin(phi));
      var F = new Fr(E[0] + dx * (1.6 + d / 2), E[1] + dy * (1.6 + d / 2), w, d, rot, z), hw = w / 2, t = th, wl = INNERG[th.wa], flG = INNERG[th.fl];
      var S = { F: F, th: th, f: f, w: w, d: d, hg: hg, inner: null, id: SH.length, pts: pts, a: a }; SH.push(S); f.shops.push(th.n);
      // 壁(外は枕木・内はお店ごとの壁)。正面の入口と大きな窓、横と奥にも窓
      var HF = [[-0.8, 0.8, 0.0, 2.7], [-hw + 0.8, -hw + 2.9, 0.75, 2.7], [hw - 2.9, hw - 0.8, 0.75, 2.7]];
      var HS = [[d * 0.3 - 0.8, d * 0.3 + 0.8, 1.0, 2.6], [d * 0.72 - 0.8, d * 0.72 + 0.8, 1.0, 2.6]];
      var HK = [[-1.3, 1.3, 1.0, 2.7]];
      holesWall(gOut, F, 'v', 0, -hw, hw, 0, hg, -1, HF, OLD, 2.6); holesWall(gOut, F, 'u', -hw, 0, d, 0, hg, -1, HS, OLD, 2.6); holesWall(gOut, F, 'u', hw, 0, d, 0, hg, 1, HS, OLD, 2.6); holesWall(gOut, F, 'v', d, -hw, hw, 0, hg, 1, HK, OLD, 2.6);
      var wc = [t.wt[0] * t.dim, t.wt[1] * t.dim, t.wt[2] * t.dim];
      holesWall(wl, F, 'v', 0.3, -hw + 0.3, hw - 0.3, 0, hg - 0.15, 1, HF, wc, 2); holesWall(wl, F, 'u', -hw + 0.3, 0.3, d - 0.3, 0, hg - 0.15, 1, HS, wc, 2);
      holesWall(wl, F, 'u', hw - 0.3, 0.3, d - 0.3, 0, hg - 0.15, -1, HS, wc, 2); holesWall(wl, F, 'v', d - 0.3, -hw + 0.3, hw - 0.3, 0, hg - 0.15, -1, HK, wc, 2);
      // 窓の厚み・ガラス・鉄の枠
      function frames(axis, c, n, list) {
        list.forEach(function (h) {
          var a0 = h[0], a1 = h[1], z0 = h[2], z1 = h[3], c2 = axis === 'v' ? (c < d / 2 ? c + 0.3 : c - 0.3) : (c < 0 ? c + 0.3 : c - 0.3), cc = (c + c2) / 2;
          if (axis === 'v') {
            wallU(gOut, F, a0, Math.min(c, c2), Math.max(c, c2), z0, z1, 1, OLD2, 2.6); wallU(gOut, F, a1, Math.min(c, c2), Math.max(c, c2), z0, z1, -1, OLD2, 2.6);
            flat(gOut, F, a0, a1, Math.min(c, c2), Math.max(c, c2), z1, false, OLD2, 2.6); if (z0 > 0.01) flat(gOut, F, a0, a1, Math.min(c, c2), Math.max(c, c2), z0, true, OLD2, 2.6);
            if (z0 > 0.01) { wallV(gGlass, F, a0, a1, cc, z0, z1, -1, WHITE); BRR.add(F, (a0 + a1) / 2, cc, (z0 + z1) / 2, 0.05, 0.06, z1 - z0, IRON); BRR.add(F, (a0 + a1) / 2, cc, (z0 + z1) / 2 + 0.25, a1 - a0, 0.06, 0.05, IRON); }
          } else {
            wallV(gOut, F, Math.min(c, c2), Math.max(c, c2), a0, z0, z1, 1, OLD2, 2.6); wallV(gOut, F, Math.min(c, c2), Math.max(c, c2), a1, z0, z1, -1, OLD2, 2.6);
            flat(gOut, F, Math.min(c, c2), Math.max(c, c2), a0, a1, z1, false, OLD2, 2.6); flat(gOut, F, Math.min(c, c2), Math.max(c, c2), a0, a1, z0, true, OLD2, 2.6);
            wallU(gGlass, F, cc, a0, a1, z0, z1, 1, WHITE); BRR.add(F, cc, (a0 + a1) / 2, (z0 + z1) / 2, 0.06, 0.05, z1 - z0, IRON); BRR.add(F, cc, (a0 + a1) / 2, (z0 + z1) / 2 + 0.25, 0.06, a1 - a0, 0.05, IRON);
          }
        });
      }
      frames('v', 0, -1, HF); frames('u', -hw, -1, HS); frames('u', hw, 1, HS); frames('v', d, 1, HK);
      // 床・天井・梁
      flat(flG, F, -hw + 0.3, hw - 0.3, 0.3, d - 0.3, 0.02, true, [t.dim * 1.05, t.dim * 1.05, t.dim * 1.05], t.fl === 'checker' ? 1.0 : 2.0);
      flat(flG, F, -0.8, 0.8, 0.0, 0.3, 0.02, true, [t.dim, t.dim, t.dim], 2.0);
      flat(INNERG.walnut, F, -hw + 0.3, hw - 0.3, 0.3, d - 0.3, hg - 0.15, false, [t.dim * 0.8, t.dim * 0.75, t.dim * 0.7], 2.4);
      for (var bu = -hw + 1.2; bu < hw - 0.5; bu += 1.6) BRI.add(F, bu, d / 2, hg - 0.3, 0.22, d - 0.6, 0.28, [t.dim * 0.9, t.dim * 0.85, t.dim * 0.8]);
      // 屋根(深い緑・正面が切妻)
      var rh = 2.0 + rr() * 0.8, ex = 0.55;
      [-1, 1].forEach(function (sd) {
        gRoof.face(F.P(sd * (hw + ex), -0.5, hg - 0.25), F.P(sd * (hw + ex), d + 0.5, hg - 0.25), F.P(0, d + 0.5, hg + rh), F.P(0, -0.5, hg + rh), F.N(sd * 0.7, 0, 1), [0, 0], [1, 0], [1, 1], [0, 1], sd > 0 ? ROOF : ROOF2);
        gRoof.face(F.P(sd * (hw + ex), d + 0.5, hg - 0.27), F.P(sd * (hw + ex), -0.5, hg - 0.27), F.P(0, -0.5, hg + rh - 0.02), F.P(0, d + 0.5, hg + rh - 0.02), F.N(-sd * 0.7, 0, -1), [0, 0], [1, 0], [1, 1], [0, 1], [0.25, 0.2, 0.16]);
        for (var rv = -0.4; rv < d + 0.5; rv += 0.55) BRI.beam(F.P(sd * (hw + ex), rv, hg - 0.3), F.P(0, rv, hg + rh - 0.05), 0.08, 0.1, OLD2);
      });
      [0, d].forEach(function (vv) { var nv = vv ? 1 : -1; gOut.tri(F.P(-hw, vv, hg), F.P(hw, vv, hg), F.P(0, vv, hg + rh - 0.1), F.N(0, nv, 0), F.N(0, nv, 0), F.N(0, nv, 0), [0, hg / 1.2], [w / 2.6, hg / 1.2], [w / 5.2, (hg + rh) / 1.2], OLD); });
      BRI.beam(F.P(0, -0.6, hg + rh + 0.05), F.P(0, d + 0.6, hg + rh + 0.05), 0.3, 0.22, OLD2);
      // ひさし布・看板・入口の行灯
      if (t.aw) { gAw.face(F.P(-hw + 0.4, 0, 3.05), F.P(hw - 0.4, 0, 3.05), F.P(hw - 0.4, -1.1, 2.6), F.P(-hw + 0.4, -1.1, 2.6), F.N(0, -0.4, 1), [0, 0], [1, 0], [1, 1], [0, 1], t.aw); gAw.face(F.P(-hw + 0.4, -1.1, 2.6), F.P(hw - 0.4, -1.1, 2.6), F.P(hw - 0.4, -1.1, 2.38), F.P(-hw + 0.4, -1.1, 2.38), F.N(0, -1, 0), [0, 0], [1, 0], [1, 1], [0, 1], [t.aw[0] * 0.8, t.aw[1] * 0.8, t.aw[2] * 0.8]); }
      S.sign = signIdx(t.n, '#f3e3b8', '#2a1d14');
      signQuad(F.P(-1.7, -0.06, 3.2), F.P(1.7, -0.06, 3.2), F.P(1.7, -0.06, 4.05), F.P(-1.7, -0.06, 4.05), F.N(0, -1, 0), S.sign);
      [-1.25, 1.25].forEach(function (u) { LI.add(F, u, -0.35, 2.3, 0.34, 0.34, 0.5, [1, 0.94, 0.82]); BRR.add(F, u, -0.2, 2.65, 0.03, 0.3, 0.03, IRON); });
      // 当たり判定: 壁(入口はあける)・床
      K.blockPoly(F.rect(-hw - 0.05, -0.85, -0.05, 0.35), z - 1, z + hg); K.blockPoly(F.rect(0.85, hw + 0.05, -0.05, 0.35), z - 1, z + hg);
      K.blockPoly(F.rect(-hw - 0.05, -hw + 0.32, 0, d), z - 1, z + hg); K.blockPoly(F.rect(hw - 0.32, hw + 0.05, 0, d), z - 1, z + hg); K.blockPoly(F.rect(-hw, hw, d - 0.32, d + 0.05), z - 1, z + hg);
      if (onDeck) K.surfPoly(F.rect(-hw + 0.1, hw - 0.1, -0.2, d - 0.1), z);
    }

    // ================= 回廊(各階で幹をぐるっと回る通路) =================
    var gF = new G(), gFas = new G();
    var SH = [], gDeck = new G(), gOut = new G(), gRoof = new G(), gGlass = new G(), gAw = new G(), INNERG = {}, BRI = new IC(GEO.box, MI.beam), BRR = new IC(GEO.box, MI.iron), gLimb = new G();
    ['brick', 'walnut', 'paper', 'plaster', 'mk', 'herring', 'deck', 'terrazzo', 'checker', 'tatami', 'hinoki'].forEach(function (k) { INNERG[k] = new G(); });
    function dimAt(t, z) { return t.dim * (0.72 + 0.28 * clamp(z / 3.2, 0, 1)); }
    var WATER = new THREE.MeshStandardMaterial({ color: 0x4f9cb8, roughness: 0.08, metalness: 0.25, emissive: 0x0a2a3a, emissiveIntensity: 0.4 });
    var DP = { box: new IC(GEO.box, MI.plain), cyl: new IC(GEO.cyl, MI.plain), sph: new IC(GEO.sph, MI.plain), ico: new IC(GEO.ico, MI.plain), cone: new IC(GEO.cone, MI.cloth), glow: new IC(GEO.sph, MI.glow, false), glowC: new IC(GEO.cyl6, MI.glow, false), cloth: new IC(GEO.box, MI.cloth), water: new IC(GEO.disc, WATER, false), iron: new IC(GEO.box, MI.iron) };
    function railRing(pts, z, closed, skip) {      // 折れ線ぞいの手すり(skip(i) が true の区間はあける)
      var prevT = null;
      for (var i = 0; i < pts.length + (closed ? 1 : 0); i++) {
        var p = pts[i % pts.length], top = VW(p[0], p[1], z + 1.1);
        if (skip && skip(i % pts.length)) { prevT = null; continue; }
        FI.addW(VW(p[0], p[1], z + 0.55), 0, 0.18, 0.18, 1.1, OLD2);
        if (prevT) { FI.beam(prevT, top, 0.15, 0.13, OLD); FI.beam(prevT.clone().setY(z + 0.55), top.clone().setY(z + 0.55), 0.09, 0.09, OLD2); }
        prevT = top;
      }
    }
    function crownHole(a) { var ds = mod(TH0 + SMAX - a, TAU); return ds > 0.01 && ds * P / TAU < 3.6; }   // てっぺんの床の、らせん階段の出口(床より 3.6m 下まで)
    function nearGap(f, a, r) { for (var i = 0; i < f.gaps.length; i++) if (adiff(a, f.gaps[i][0]) * r < f.gaps[i][1]) return true; return false; }
    // ---- 階段と回廊のつなぎ(踊り場): すき間の床・横の手すり・門・看板・明かり・下の支え ----
    function buildLanding(f) {
      var z = f.z, sF = f.h / P * TAU, rM = R(f.sa, f.h) + 3, hwA = ODO / rM, M = 16, prv = null;
      function edge(a) { var r = R(a, f.h); return [r + SIN + wd(sF + wrapPi(a - f.sa)), r + BIN + 0.08]; }
      for (var k = 0; k <= M; k++) {
        var a = f.sa - hwA + 2 * hwA * k / M, r = R(a, f.h), i0 = XYh(a, r + SIN + 1.2, f.h), o0 = XYh(a, r + BIN + 0.08, f.h), cur = [i0, o0];
        if (prv) {
          gF.face(VW(prv[0][0], prv[0][1], z - 0.02), VW(i0[0], i0[1], z - 0.02), VW(o0[0], o0[1], z - 0.02), VW(prv[1][0], prv[1][1], z - 0.02), UPN,
            [prv[0][0] / 2.4, prv[0][1] / 2.4], [i0[0] / 2.4, i0[1] / 2.4], [o0[0] / 2.4, o0[1] / 2.4], [prv[1][0] / 2.4, prv[1][1] / 2.4], WHITE);
        }
        if (k % 4 === 0) { var j0 = XYh(a, r + SIN + 0.6, f.h); FI.beam(VW(j0[0], j0[1], z - 0.55), VW(o0[0], o0[1], z - 0.55), 0.3, 0.42, OLD2); }   // 床の下の根太
        prv = cur;
      }
      // 両はしの横の手すり(階段の外がわ → 回廊の内がわの手すりまで)と、はしの化粧の梁
      [-1, 1].forEach(function (sd) {
        var a = f.sa + sd * hwA, e = edge(a), p0 = XYh(a, e[0] - 0.15, f.h), p1 = XYh(a, e[1] + 0.05, f.h), L = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), nP = Math.max(2, Math.ceil(L / 1.4)), pT = null;
        for (var j = 0; j <= nP; j++) {
          var t = j / nP, x = lerp(p0[0], p1[0], t), y = lerp(p0[1], p1[1], t), top = VW(x, y, z + 1.1);
          FI.addW(VW(x, y, z + 0.55), a, 0.18, 0.18, 1.1, OLD2);
          if (pT) { FI.beam(pT, top, 0.15, 0.13, OLD); FI.beam(pT.clone().setY(z + 0.55), top.clone().setY(z + 0.55), 0.09, 0.09, OLD2); }
          pT = top;
        }
        FI.beam(VW(p0[0], p0[1], z - 0.4), VW(p1[0], p1[1], z - 0.4), 0.28, 0.75, OLD2);
        // 幹から斜めに出て踊り場を下から支える太い腕(2本ずつ)
        [0.45, 0.85].forEach(function (tt) {
          var aa = f.sa + sd * hwA * tt, rr0 = R(aa, f.h - 6.5), w0 = XYh(aa, rr0 - 0.3, f.h - 6.5), w1 = XYh(aa, R(aa, f.h) + BIN - 0.3, f.h);
          BI.beam(VW(w0[0], w0[1], z - 6.5), VW(w1[0], w1[1], z - 0.6), 0.5, 0.5, OLD2);
        });
      });
      // 門: 回廊の内がわのふちに2本の柱と横の梁。行灯と、両面の看板「らせん階段」
      var rg = R(f.sa, f.h) + BIN + 0.3, da = (ODO + 0.25) / rg;
      [-1, 1].forEach(function (sd) {
        var q = XYh(f.sa + sd * da, rg, f.h); FI.addW(VW(q[0], q[1], z + 1.8), f.sa, 0.34, 0.34, 3.6, OLD2);
        var lq = XYh(f.sa + sd * (da + 0.32 / rg), rg + 0.2, f.h); LI.addW(VW(lq[0], lq[1], z + 2.3), 0, 0.32, 0.32, 0.5, [1, 0.92, 0.8]);
        var bq = XYh(f.sa + sd * (da - 0.9 / rg), rg, f.h); FI.beam(VW(q[0], q[1], z + 2.9), VW(bq[0], bq[1], z + 3.55), 0.16, 0.16, OLD2);   // 方杖
      });
      var g0 = XYh(f.sa - da - 0.35 / rg, rg, f.h), g1 = XYh(f.sa + da + 0.35 / rg, rg, f.h);
      FI.beam(VW(g0[0], g0[1], z + 3.65), VW(g1[0], g1[1], z + 3.65), 0.42, 0.46, OLD2);
      FI.beam(VW(g0[0], g0[1], z + 3.15), VW(g1[0], g1[1], z + 3.15), 0.2, 0.22, OLD);
      var up = null, dn = null; FLOORS.forEach(function (q) { if (q.i === f.i + 1) up = q; if (q.i === f.i - 1) dn = q; });
      var sub = (up ? '↑ ' + (up.crown ? 'てっぺん' : (up.i + 1) + '階') : '') + (dn ? '  ・  ↓ ' + (dn.i === 0 ? '地上' : (dn.i + 1) + '階') : '');
      var si = signIdx('らせん階段 ・ ' + (f.i + 1) + '階', '#f3e3b8', '#3a2414', sub);
      var sp = XYh(f.sa, rg, f.h), sx = -Math.sin(f.sa), sy = Math.cos(f.sa), ox = Math.cos(f.sa), oy = Math.sin(f.sa), w = 1.25;
      [1, -1].forEach(function (sg) {
        var cc = [sp[0] + ox * 0.06 * sg, sp[1] + oy * 0.06 * sg];
        signQuad(VW(cc[0] - sx * w * sg, cc[1] - sy * w * sg, z + 2.45), VW(cc[0] + sx * w * sg, cc[1] + sy * w * sg, z + 2.45), VW(cc[0] + sx * w * sg, cc[1] + sy * w * sg, z + 3.05), VW(cc[0] - sx * w * sg, cc[1] - sy * w * sg, z + 3.05), new THREE.Vector3(ox * sg, 0, -oy * sg), si);
      });
    }
    function buildBalcony(f) {
      var z = f.z, N = 120, IN = [], OUT = [];
      for (var i = 0; i < N; i++) { var a = i / N * TAU, r = R(a, f.h); IN.push([a, r]); OUT.push(XYh(a, r + BOUT, f.h)); }
      var c = C(f.h);
      for (i = 0; i < N; i++) {
        var A = IN[i], B2 = IN[(i + 1) % N], o0 = OUT[i], o1 = OUT[(i + 1) % N];
        var i0 = XYh(A[0], A[1] + BIN, f.h), i1 = XYh(B2[0], B2[1] + BIN, f.h);
        gF.face(VW(i0[0], i0[1], z), VW(i1[0], i1[1], z), VW(o1[0], o1[1], z), VW(o0[0], o0[1], z), UPN, [i0[0] / 2.4, i0[1] / 2.4], [i1[0] / 2.4, i1[1] / 2.4], [o1[0] / 2.4, o1[1] / 2.4], [o0[0] / 2.4, o0[1] / 2.4], WHITE);
        if (f.crown) {        // てっぺん: 幹の上はふさぎ、階段の通り道は出口の所だけあける
          var t0 = XYh(A[0], A[1] - 0.05, f.h), t1 = XYh(B2[0], B2[1] - 0.05, f.h);
          gF.tri(VW(c[0], c[1], z), VW(t0[0], t0[1], z), VW(t1[0], t1[1], z), UPN, UPN, UPN, [c[0] / 2.4, c[1] / 2.4], [t0[0] / 2.4, t0[1] / 2.4], [t1[0] / 2.4, t1[1] / 2.4], WHITE);
          if (!crownHole((A[0] + B2[0]) / 2)) gF.face(VW(t0[0], t0[1], z), VW(t1[0], t1[1], z), VW(i1[0], i1[1], z), VW(i0[0], i0[1], z), UPN, [t0[0] / 2.4, t0[1] / 2.4], [t1[0] / 2.4, t1[1] / 2.4], [i1[0] / 2.4, i1[1] / 2.4], [i0[0] / 2.4, i0[1] / 2.4], WHITE);
        }
        gFas.face(VW(o0[0], o0[1], z - 0.8), VW(o1[0], o1[1], z - 0.8), VW(o1[0], o1[1], z), VW(o0[0], o0[1], z), new THREE.Vector3(o0[0] - c[0], 0, -(o0[1] - c[1])).normalize(), [0, 0], [1.2, 0], [1.2, 0.35], [0, 0.35], OLD2);
        if (!f.crown || crownHole((A[0] + B2[0]) / 2)) gFas.face(VW(i0[0], i0[1], z - 0.8), VW(i1[0], i1[1], z - 0.8), VW(i1[0], i1[1], z), VW(i0[0], i0[1], z), new THREE.Vector3(c[0] - i0[0], 0, -(c[1] - i0[1])).normalize(), [0, 0], [1.2, 0], [1.2, 0.35], [0, 0.35], OLD2);
        if (i % 3 === 0) { var ji = f.crown ? XYh(A[0], A[1] * 0.4, f.h) : XYh(A[0], A[1] + BIN, f.h); FI.beam(VW(ji[0], ji[1], z - 0.9), VW(o0[0], o0[1], z - 0.9), 0.32, 0.5, OLD2); }
        if (i % 4 === 0 && stairClear(A[0], f.h - 8, f.h)) { var wq = XYh(A[0], A[1] - 0.3, f.h - 7), bo = XYh(A[0], A[1] + BOUT - 0.6, f.h); BI.beam(VW(wq[0], wq[1], z - 7), VW(bo[0], bo[1], z - 0.8), 0.45, 0.45, OLD2); }
        if (i % 6 === 2) { var lq = XYh(A[0], A[1] + BOUT - 0.35, f.h); if (!nearGap(f, A[0], A[1] + BOUT)) { LI.addW(VW(lq[0], lq[1], z + 1.45), 0, 0.36, 0.36, 0.55, [1, 0.94, 0.82]); } }
      }
      railRing(OUT, z, true, function (i) { return nearGap(f, IN[i][0], IN[i][1] + BOUT); });
      if (!f.crown) railRing(IN.map(function (q) { return XYh(q[0], q[1] + BIN + 0.1, f.h); }), z, true, function (i) { return adiff(IN[i][0], f.sa) * (IN[i][1] + BIN) < 3.0; });
      else railRing(IN.map(function (q) { return XYh(q[0], q[1] + BIN + 0.1, f.h); }), z, false, function (i) { return !crownHole(IN[i][0]) || adiff(IN[i][0], f.sa) * (IN[i][1] + BIN) < 3.0; });
      if (!f.crown) buildLanding(f);
      // 歩ける面
      var bb = [1e9, 1e9, -1e9, -1e9]; OUT.forEach(function (p) { bb[0] = Math.min(bb[0], p[0] - 4); bb[1] = Math.min(bb[1], p[1] - 4); bb[2] = Math.max(bb[2], p[0] + 4); bb[3] = Math.max(bb[3], p[1] + 4); });
      K.SURF.push({ bb: bb, h: function (x, y) {
        var c2 = C(f.h), dx = x - c2[0], dy = y - c2[1], d = Math.sqrt(dx * dx + dy * dy), th = Math.atan2(dy, dx), r = R(th, f.h);
        if (f.crown) { if (d <= r + BOUT + 0.1 && !(d > r + SIN - 0.1 && d < r + BIN - 0.2 && crownHole(th))) return z; if (d >= r + SIN - 0.1 && d < r + BIN && adiff(th, f.sa) * (r + 3) < 2.4) return z; }
        else {
          if (d >= r + BIN - 0.2 && d <= r + BOUT + 0.1) return z;
          if (d >= r + SIN - 0.1 && d < r + BIN + 0.1 && adiff(th, f.sa) * (r + 3) < ODO - 0.1) return z;       // らせん階段とのつなぎ(踊り場)
        }
        if (d > r + BOUT - 0.5 && d <= r + EVD - 1.0 && adiff(th, f.ga) * (r + EVD) < 1.5) return z;  // エレベーターの乗り場
        return null;
      } });
    }

    // ================= エレベーター: 幹の形に沿うレール =================
    var EV = new IC(GEO.box, MI.beam), EVR = new IC(GEO.box, MI.iron);
    (function () {
      var pL = null, pR = null, cnt = 0;
      for (var eh = FLOORS[0].h - 1; eh <= HTOP + 6; eh += 2.5, cnt++) {
        var a = evAng(eh), r = R(a, eh) + EVD, c = C(eh), ox = Math.cos(a), oy = Math.sin(a), tx = -oy, ty = ox, bx = c[0] + ox * r, by = c[1] + oy * r;
        var L2 = VW(bx + tx * 2.1, by + ty * 2.1, Z0 + eh), R2 = VW(bx - tx * 2.1, by - ty * 2.1, Z0 + eh);   // レールは かごの左右(外の景色をふさがない)
        if (pL) { EV.beam(pL, L2, 0.34, 0.34, OLD2); EV.beam(pR, R2, 0.34, 0.34, OLD2); EVR.beam(pL.clone().setY(pL.y + 0.01), L2, 0.4, 0.06, IRON); EVR.beam(pR.clone().setY(pR.y + 0.01), R2, 0.4, 0.06, IRON); }
        if (cnt % 6 === 3) {   // 幹へのななめの支え(階段と回廊はよける)
          var lowH = eh - 10, ok = stairClear(a, lowH - 1, eh + 0.5);
          FLOORS.forEach(function (f) { if (f.h > lowH - 1.5 && f.h < eh + 2) ok = false; });
          if (ok && lowH > 2) [[L2, 1], [R2, -1]].forEach(function (q) { var tp = XYh(a + q[1] * 2.7 / (R(a, lowH) + 1), R(a, lowH) - 0.4, lowH); EV.beam(q[0], VW(tp[0], tp[1], Z0 + lowH), 0.36, 0.36, OLD2); });
          var hiH = eh + 8, ok2 = stairClear(a, eh - 0.5, hiH + 0.5);
          FLOORS.forEach(function (f) { if (f.h > eh - 1.5 && f.h < hiH + 2) ok2 = false; });
          if (ok2) [[L2, 1], [R2, -1]].forEach(function (q) { var tu = XYh(a + q[1] * 2.7 / (R(a, hiH) + 1), R(a, hiH) - 0.3, hiH); EVR.beam(q[0], VW(tu[0], tu[1], Z0 + hiH), 0.07, 0.07, IRON); });
        }
        pL = L2; pR = R2;
      }
    })();
    // 各階の乗り場: 門・行灯・案内板
    FLOORS.forEach(function (f) {
      var z = f.z, a = f.ga, r = R(a, f.h), rg = r + EVD - 1.75, da = 1.75 / rg;
      [-1, 1].forEach(function (sd) { var q = XYh(a + sd * da, rg, f.h); FI.addW(VW(q[0], q[1], z + 1.7), a, 0.32, 0.32, 3.4, OLD2); var lq = XYh(a + sd * (da + 0.3 / rg), rg - 0.3, f.h); LI.addW(VW(lq[0], lq[1], z + 2.2), 0, 0.32, 0.32, 0.5, [1, 0.92, 0.8]); });
      var l0 = XYh(a - da - 0.1 / rg, rg, f.h), l1 = XYh(a + da + 0.1 / rg, rg, f.h); FI.beam(VW(l0[0], l0[1], z + 3.45), VW(l1[0], l1[1], z + 3.45), 0.38, 0.42, OLD2);
      f.gaps.push([a, 2.2]);
      var sub = f.crown ? '空の展望台 ・ 空のバー てっぺん' : (f.i === 0 ? '上の回廊へ ・ エレベーターか らせん階段で' : '');
      f.signI = signIdx(f.crown ? 'てっぺん ' + HTOP + 'm' : (f.i === 0 ? '1階 入口' : f.name), '#f3d38a', '#1d2a22', sub);
      var sa2 = a + 3.2 / rg, sp = XYh(sa2, rg - 1.6, f.h), sx = -Math.sin(sa2), sy = Math.cos(sa2), ox = Math.cos(sa2), oy = Math.sin(sa2);
      FI.addW(VW(sp[0], sp[1], z + 1.0), sa2, 0.14, 0.14, 2.0, OLD2);
      [1, -1].forEach(function (sg) {
        var cc = [sp[0] + ox * 0.08 * sg, sp[1] + oy * 0.08 * sg], w = 1.1;
        signQuad(VW(cc[0] - sx * w * sg, cc[1] - sy * w * sg, z + 1.9), VW(cc[0] + sx * w * sg, cc[1] + sy * w * sg, z + 1.9), VW(cc[0] + sx * w * sg, cc[1] + sy * w * sg, z + 2.45), VW(cc[0] - sx * w * sg, cc[1] - sy * w * sg, z + 2.45), new THREE.Vector3(ox * sg, 0, -oy * sg), f.signI);
      });
    });

    // ================= 太い枝の形(ロフト) =================
    // BP = [{x,y,z(上の面),hw(半分の幅),dp(厚み)}]。枕木の束を積んだ太い枝
    function limbLoft(BP, col, twist) {
      var acc = 0, NR = 10;
      // 断面: 上は平ら(通路の板の下)・横と下は丸い。角度 0 = 右、π/2 = 上
      function ring(Q, nx, ny) {
        var out = [];
        for (var k = 0; k <= NR; k++) {
          var a = -Math.PI / 2 + k / NR * TAU, ca = Math.cos(a), sa = Math.sin(a), bump = 1 + 0.06 * Math.sin(k * 2.3 + Q.z * 0.7);
          var zz = sa > 0.55 ? Q.z : Q.z - Q.dp / 2 + sa * Q.dp / 2 * bump, ww = ca * Q.hw * bump;
          out.push(VW(Q.x + nx * ww, Q.y + ny * ww, zz));
        }
        return out;
      }
      for (var i = 1; i < BP.length; i++) {
        var A = BP[i - 1], B2 = BP[i], dx = B2.x - A.x, dy = B2.y - A.y, L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
        var RA = ring(A, nx, ny), RB = ring(B2, nx, ny), u0 = acc / 2.6, u1 = (acc + L) / 2.6;
        for (var k = 0; k < NR; k++) {
          var sh = 0.7 + 0.3 * Math.max(0, Math.sin(-Math.PI / 2 + (k + 0.5) / NR * TAU)), cc = [col[0] * sh, col[1] * sh * 0.98, col[2] * sh * 0.96];
          gLimb.quad(RA[k], RB[k], RB[k + 1], RA[k + 1], [u0, k * 0.55], [u1, k * 0.55], [u1, (k + 1) * 0.55], [u0, (k + 1) * 0.55], cc);
        }
        // 枕木の端(横に飛び出す)と鉄の帯
        for (var q = acc % 1.25 ? 1.25 - acc % 1.25 : 0; q < L; q += 1.25) {
          var t = q / L, x = lerp(A.x, B2.x, t), y = lerp(A.y, B2.y, t), zt = lerp(A.z, B2.z, t), hw = lerp(A.hw, B2.hw, t), dp = lerp(A.dp, B2.dp, t), k = Math.round((acc + q) / 1.25);
          if (k % 2 === 0) BI.addW(VW(x, y, zt - 0.35 - (k % 4 ? dp * 0.45 : 0)), Math.atan2(ny, nx), hw * 2 + 0.9, 0.34, 0.28, [col[0] * 0.95, col[1] * 0.93, col[2] * 0.9]);
          if (k % 5 === 0) { II.addW(VW(x + nx * (hw + 0.05), y + ny * (hw + 0.05), zt - dp / 2), Math.atan2(dy, dx), 0.22, 0.06, dp * 0.95, IRON); II.addW(VW(x - nx * (hw + 0.05), y - ny * (hw + 0.05), zt - dp / 2), Math.atan2(dy, dx), 0.22, 0.06, dp * 0.95, IRON); }
          if (twist && k % 1 === 0) {      // ねじれ: 縄と鉄の帯がらせんに巻く
            var ph = (acc + q) * 0.55;
            [0, Math.PI].forEach(function (o) { var cph = Math.cos(ph + o), sph = Math.sin(ph + o); BRR.addW(VW(x + nx * hw * 1.02 * cph, y + ny * hw * 1.02 * cph, zt - dp / 2 + sph * dp * 0.52), Math.atan2(dy, dx), 0.5, 0.16, 0.16, [0.42, 0.32, 0.2]); });
          }
        }
        acc += L;
      }
    }

    // ================= 枝の先: 広場とお店の横丁 =================
    var BR = [], DIST = [], ROWK = { '横丁': 1, '酒場': 1, '灯り': 1, '市場': 1 };
    function polyOf(F, Wd, Ld) {      // 少しでこぼこの縁(入口の辺はまっすぐ)
      var hw = Wd / 2, pts = [], ch = 2.6;
      function edge(u0, v0, u1, v1, noisy) { var L = Math.hypot(u1 - u0, v1 - v0), n2 = Math.max(1, Math.round(L / 3)); for (var k = 0; k < n2; k++) { var t = k / n2, u = lerp(u0, u1, t), v = lerp(v0, v1, t), nz = noisy && k > 0 ? rr() * 1.4 : 0, nu = (v1 - v0) / L, nv = -(u1 - u0) / L; pts.push([u + nu * nz, v + nv * nz]); } }
      edge(-hw + ch, 0, hw - ch, 0, false); edge(hw - ch, 0, hw, ch, false); edge(hw, ch, hw, Ld - ch, true); edge(hw, Ld - ch, hw - ch, Ld, true);
      edge(hw - ch, Ld, -hw + ch, Ld, true); edge(-hw + ch, Ld, -hw, Ld - ch, true); edge(-hw, Ld - ch, -hw, ch, true); edge(-hw, ch, -hw + ch, 0, false);
      return pts.map(function (q) { return { u: q[0], v: q[1], p: F.xy(q[0], q[1]) }; });
    }
    function district(bd, f, E, head, z, limbCol) {
      var pl = bd['広場'] || {}, kind = pl['種類'] || '花', nm = pl['名前'] || kind, list = (bd['お店'] || []).map(function (n) { if (!THM[n]) console.warn('tower.json: お店が見つからない', n); return THM[n]; }).filter(Boolean);
      var row = !!ROWK[kind], nL = Math.ceil(list.length / 2), nR = Math.floor(list.length / 2), ms = Math.max(nL, nR), SW = 10.5, SD = 8.5;
      var lane = row ? 7.5 : 16, Wd = lane + 2 * (SD + 1.8), Ld = row ? Math.max(26, ms * (SW + 1) + 8) : Math.max(30, ms * (SW + 1) + 17);
      var F = new Fr(E[0] + Math.cos(head) * Ld / 2, E[1] + Math.sin(head) * Ld / 2, Wd, Ld, head - Math.PI / 2, z);
      var D = { F: F, kind: kind, name: nm, z: z, f: f, Wd: Wd, Ld: Ld, lane: lane, shops: [], row: row, ms: ms, SW: SW, doors: [] };
      var PO = polyOf(F, Wd, Ld), PP = PO.map(function (q) { return q.p; }); D.poly = PP;
      // 床・縁・下の面
      var cx = F.xy(0, Ld / 2);
      for (var i = 0; i < PP.length; i++) {
        var a = PP[i], b2 = PP[(i + 1) % PP.length];
        gDeck.tri(VW(cx[0], cx[1], z), VW(a[0], a[1], z), VW(b2[0], b2[1], z), UPN, UPN, UPN, [cx[0] / 2.4, cx[1] / 2.4], [a[0] / 2.4, a[1] / 2.4], [b2[0] / 2.4, b2[1] / 2.4], WHITE);
        gOut.face(VW(a[0], a[1], z - 1.0), VW(b2[0], b2[1], z - 1.0), VW(b2[0], b2[1], z), VW(a[0], a[1], z), new THREE.Vector3(a[0] - cx[0], 0, -(a[1] - cx[1])).normalize(), [0, 0], [1.2, 0], [1.2, 0.4], [0, 0.4], OLD2);
        gOut.tri(VW(cx[0], cx[1], z - 1.0), VW(b2[0], b2[1], z - 1.0), VW(a[0], a[1], z - 1.0), UPN.clone().negate(), UPN.clone().negate(), UPN.clone().negate(), [0, 0], [1, 0], [0, 1], [0.6, 0.55, 0.5]);
      }
      K.surfPoly(PP, z);
      railRing(PP, z, true, function (i) { var q = PO[i], q2 = PO[(i + 1) % PO.length]; return q.v < 0.5 && q2.v < 0.5 && Math.abs(q.u) < 3.4 && Math.abs(q2.u) < 3.4 || (q.v < 0.5 && Math.abs(q.u) < 2.6); });
      // 下の支え: 枝の先から扇のように
      var Q = F.P(0, Ld * 0.3, -1.0 - limbCol[3] * 0.9);
      PO.forEach(function (q, k) { if (k % 3) return; BRI.beam(Q, F.P(q.u * 0.92, Math.max(0.6, q.v * 0.96), -1.0), 0.5, 0.5, OLD2); });
      for (var cb = 0; cb < 7; cb++) BI.add(F, 0, Ld * 0.3, -1.4 - cb * 0.42, 6 - cb * 0.5, 0.36, 0.3, limbCol, cb % 2 ? Math.PI / 2 : 0);
      // お店(通りの両がわ・入口を通りに向ける)
      list.forEach(function (th, k) {
        var side = k % 2 ? -1 : 1, idx = Math.floor(k / 2), vc = row ? (6.5 + SW / 2 + idx * (SW + 1)) : (Ld - 3 - SW / 2 - idx * (SW + 1));
        var E1 = F.xy(side * (lane / 2 - 1.6), vc), E0 = F.xy(side * (lane / 2 - 2.6), vc); D.doors.push([side * lane / 2, vc]);
        makeShop({ h: z - Z0, z: z, name: nm, shops: D.shops }, [E0, E1], th, 0, true, { w: SW - rr() * 1.0, d: SD - rr() * 0.5 });
      });
      f.places.push(nm); D.shops.forEach(function (n) { f.shops.push(n); });
      // 入口のアーチと名前
      [-3.4, 3.4].forEach(function (u) { BI.add(F, u, 0.7, 2.25, 0.42, 0.42, 4.5, OLD2); LI.add(F, u, 0.25, 3.0, 0.38, 0.38, 0.55, [1, 0.94, 0.82]); });
      BI.add(F, 0, 0.7, 4.6, 7.6, 0.5, 0.5, OLD2); BI.add(F, 0, 0.7, 5.05, 8.2, 0.36, 0.3, OLD);
      D.sign = signIdx(nm, '#f6e2a6', '#24301f');
      signQuad(F.P(-2.6, 0.42, 3.55), F.P(2.6, 0.42, 3.55), F.P(2.6, 0.42, 4.35), F.P(-2.6, 0.42, 4.35), F.N(0, -1, 0), D.sign);
      signQuad(F.P(2.6, 0.98, 3.55), F.P(-2.6, 0.98, 3.55), F.P(-2.6, 0.98, 4.35), F.P(2.6, 0.98, 4.35), F.N(0, 1, 0), D.sign);
      decorate(D, K.rnd(4000 + DIST.length * 31));
      DIST.push(D); return D;
    }
    // 種類ごとの飾り(u = 通りの左右、v = 入口から奥へ)
    function decorate(D, r) {
      var F = D.F, Ld = D.Ld, lane = D.lane, kind = D.kind, z = D.z, hw = D.Wd / 2, I = DP;
      var free0 = D.row ? 2 : 2.5, free1 = D.row ? Ld - 1 : Ld - 3 - D.ms * (D.SW + 1), vc = D.row ? Ld / 2 : (free0 + Math.max(free0 + 8, free1)) / 2;
      if (!D.row && D.ms === 0) vc = Ld / 2;
      function free(u, v, m) { m = m || 0; if (v < 2.2 && Math.abs(u) < 3.2 + m) return false; for (var i = 0; i < D.doors.length; i++) { var q = D.doors[i]; if (Math.abs(v - q[1]) < 2.6 + m && Math.abs(u - q[0]) < 4.2 + m) return false; } return true; }   // お店の入口の前と、広場の入口はあけておく
      function blk(u0, u1, v0, v1) { K.blockPoly(F.rect(u0, u1, v0, v1), z - 0.5, z + 2.5); }
      function tree(u, v, s, leaf) { if (!free(u, v, 1.2 * s)) return; I.cyl.add(F, u, v, 1.6 * s, 0.34 * s, 0.34 * s, 3.2 * s, [0.36, 0.26, 0.18]); for (var k = 0; k < 9; k++) I.ico.add(F, u + (r() - 0.5) * 2.4 * s, v + (r() - 0.5) * 2.4 * s, (3.0 + r() * 1.8) * s, (1.3 + r() * 0.8) * s, (1.3 + r() * 0.8) * s, (1.1 + r() * 0.6) * s, leaf || [0.16 + r() * 0.1, 0.38 + r() * 0.18, 0.12], r() * 6); blk(u - 0.4 * s, u + 0.4 * s, v - 0.4 * s, v + 0.4 * s); }
      function bench(u, v, yaw, c) { I.box.add(F, u, v, 0.45, 1.8, 0.5, 0.08, c || [0.5, 0.36, 0.24], yaw); I.box.add(F, u, v, 0.22, 1.7, 0.4, 0.4, [0.3, 0.24, 0.18], yaw); }
      function lantern(u, v, c) { I.iron.add(F, u, v, 1.4, 0.08, 0.08, 2.8, [0.15, 0.13, 0.12]); I.glow.add(F, u, v, 2.9, 0.42, 0.42, 0.42, c || [1, 0.88, 0.62]); }
      function stringLights(v, c) { for (var k = 0; k <= 8; k++) { var t = k / 8, u = lerp(-lane / 2 + 0.6, lane / 2 - 0.6, t), sag = 0.8 * (1 - Math.pow(2 * t - 1, 2)); I.glow.add(F, u, v, 4.1 - sag, 0.16, 0.16, 0.2, c ? c(k) : [1, 0.86, 0.55]); } I.iron.add(F, 0, v, 4.0, lane - 1.2, 0.02, 0.02, [0.1, 0.1, 0.1]); }
      function flowers(u, v, w, d) { if (!free(u, v, w / 2)) return; I.box.add(F, u, v, 0.25, w, d, 0.5, [0.42, 0.3, 0.2]); for (var k = 0; k < w * d * 3; k++) I.sph.add(F, u + (r() - 0.5) * (w - 0.3), v + (r() - 0.5) * (d - 0.3), 0.55 + r() * 0.25, 0.2, 0.2, 0.2, rc(FLOWER, r)); }
      switch (kind) {
        case '花':
          I.cyl.add(F, 0, vc, 0.3, 6.4, 6.4, 0.6, [0.78, 0.74, 0.68]); I.water.add(F, 0, vc, 0.64, 5.8, 5.8, 0.04, null); I.cyl.add(F, 0, vc, 1.2, 0.7, 0.7, 2.2, [0.8, 0.76, 0.7]); I.cyl.add(F, 0, vc, 2.35, 2.4, 2.4, 0.25, [0.8, 0.76, 0.7]); I.water.add(F, 0, vc, 2.52, 2.1, 2.1, 0.04, null); I.sph.add(F, 0, vc, 2.9, 0.5, 0.5, 0.6, [0.85, 0.8, 0.7]);
          blk(-3.3, 3.3, vc - 3.3, vc + 3.3);
          for (var k = 0; k < 6; k++) { var a = k / 6 * TAU, u = Math.cos(a) * 6.2, v = vc + Math.sin(a) * 6.2; if (Math.abs(u) < 2.6 && v < vc) continue; flowers(u, v, 1.8, 1.2); }
          [[-5, -1], [5, 1]].forEach(function (q) { bench(q[0], vc + 4.6, 0); bench(q[0], vc - 4.6, 0); });
          for (var t2 = 0; t2 < 4; t2++) tree((t2 % 2 ? 1 : -1) * (lane / 2 + 3.5), 3 + Math.floor(t2 / 2) * 4.5, 0.9, [0.3, 0.5, 0.18]);
          [[-lane / 2 + 0.6, 2], [lane / 2 - 0.6, 2], [-lane / 2 + 0.6, vc + 7], [lane / 2 - 0.6, vc + 7]].forEach(function (q) { lantern(q[0], q[1]); });
          break;
        case '森':
          for (var k1 = 0; k1 < 11; k1++) { var u1 = (r() - 0.5) * (D.Wd - 4), v1 = 3 + r() * (Ld - 6); if (Math.abs(u1) < 2.2) u1 = u1 < 0 ? u1 - 2.4 : u1 + 2.4; tree(u1, v1, 1.1 + r() * 0.5); }
          for (var m = 0; m < 9; m++) I.cyl.add(F, (r() - 0.5) * (D.Wd - 3), 2 + r() * (Ld - 4), 0.03, 2 + r() * 3, 1.5 + r() * 2, 0.04, [0.22, 0.4, 0.16]);
          I.cloth.add(F, -4.5, vc, 1.0, 0.9, 3.4, 0.12, [0.85, 0.55, 0.3]); I.cloth.add(F, 4.5, vc + 4, 1.0, 0.9, 3.4, 0.12, [0.3, 0.55, 0.5]);
          [[-4.5, vc - 1.9], [-4.5, vc + 1.9], [4.5, vc + 2.1], [4.5, vc + 5.9]].forEach(function (q) { BI.add(F, q[0], q[1], 1.3, 0.3, 0.3, 2.6, OLD2); });
          bench(0, Ld - 4, 0, [0.42, 0.3, 0.2]); bench(-2, 4, Math.PI / 2, [0.42, 0.3, 0.2]);
          for (var l = 0; l < 6; l++) lantern((l % 2 ? 1 : -1) * 1.8, 4 + l * (Ld - 8) / 5, [0.8, 1, 0.7]);
          break;
        case '横丁': case '酒場': case '灯り': case '市場':
          var bar = kind === '酒場', akari = kind === '灯り';
          for (var sv = 4; sv < Ld - 2; sv += 3.2) stringLights(sv, bar ? function () { return [1, 0.35, 0.25]; } : (akari ? function (k) { return [1, 0.75 + 0.2 * (k % 2), 0.45]; } : function (k) { return rc([[1, 0.85, 0.5], [0.95, 0.6, 0.6], [0.6, 0.85, 1], [0.8, 1, 0.6]], r); }));
          for (var pv = 3; pv < Ld - 2; pv += 7) { [-1, 1].forEach(function (sd) { var u = sd * (lane / 2 - 0.5); if (!free(u, pv, 0.6)) return; I.box.add(F, u, pv, 0.35, 0.7, 1.1, 0.7, [0.55, 0.4, 0.28]); for (var k = 0; k < 6; k++) I.ico.add(F, u + (r() - 0.5) * 0.5, pv + (r() - 0.5) * 0.8, 0.85 + r() * 0.3, 0.3, 0.3, 0.3, [0.2, 0.45, 0.18], r() * 6); }); }
          if (bar) for (var bb2 = 5; bb2 < Ld - 3; bb2 += 6) { if (free(-lane / 2 + 1.2, bb2, 0.5)) I.cyl.add(F, -lane / 2 + 1.2, bb2, 0.5, 0.8, 0.8, 1.0, [0.45, 0.28, 0.16]); if (free(lane / 2 - 1.2, bb2 + 3, 0.5)) I.cyl.add(F, lane / 2 - 1.2, bb2 + 3, 0.5, 0.8, 0.8, 1.0, [0.45, 0.28, 0.16]); }
          if (akari) for (var al = 0; al < 26; al++) { var au = (r() - 0.5) * (lane - 1.5), av = 3 + r() * (Ld - 5), az = 3.2 + r() * 1.4; I.glowC.add(F, au, av, az, 0.3 + r() * 0.2, 0.3 + r() * 0.2, 0.45, rc([[1, 0.8, 0.5], [1, 0.6, 0.4], [1, 0.9, 0.7]], r)); }
          if (kind === '市場') for (var st = 0; st < 4; st++) { var su2 = (st % 2 ? 1 : -1) * 1.9, sv2 = 5 + st * (Ld - 10) / 3; if (!free(su2, sv2, 1.2)) continue; [[-0.9, -0.7], [0.9, -0.7], [-0.9, 0.7], [0.9, 0.7]].forEach(function (q) { I.iron.add(F, su2 + q[0], sv2 + q[1], 1.1, 0.06, 0.06, 2.2, [0.3, 0.25, 0.2]); }); I.cloth.add(F, su2, sv2, 2.25, 2.2, 1.8, 0.06, rc([[0.85, 0.3, 0.25], [0.95, 0.75, 0.3], [0.3, 0.55, 0.7], [0.4, 0.65, 0.35]], r)); I.box.add(F, su2, sv2, 0.8, 1.7, 1.1, 0.08, [0.6, 0.45, 0.3]); for (var fr = 0; fr < 12; fr++) I.sph.add(F, su2 + (r() - 0.5) * 1.4, sv2 + (r() - 0.5) * 0.8, 0.92, 0.18, 0.18, 0.18, rc([[0.9, 0.2, 0.15], [0.95, 0.6, 0.1], [0.95, 0.85, 0.2], [0.4, 0.7, 0.2]], r)); blk(su2 - 0.9, su2 + 0.9, sv2 - 0.6, sv2 + 0.6); }
          lantern(0, Ld - 1.5, bar ? [1, 0.4, 0.3] : null);
          break;
        case '水の庭':
          I.cyl.add(F, -2.5, vc, 0.12, 6.6, 5.0, 0.3, [0.55, 0.53, 0.5]); I.water.add(F, -2.5, vc, 0.33, 6.0, 4.4, 0.04, null); blk(-5.5, 0.5, vc - 2.4, vc + 2.4);
          I.cyl.add(F, 3.2, vc + 5, 0.12, 4.4, 3.6, 0.3, [0.55, 0.53, 0.5]); I.water.add(F, 3.2, vc + 5, 0.33, 3.9, 3.1, 0.04, null); blk(1.1, 5.3, vc + 3.3, vc + 6.7);
          for (var ss = 0; ss < 8; ss++) I.cyl.add(F, 1.6 + Math.sin(ss) * 0.6, 2 + ss * (Ld - 5) / 8, 0.06, 0.9, 0.8, 0.12, [0.62, 0.6, 0.56]);
          [[-6, 3], [6, 3], [-6, Ld - 4], [6.5, vc - 2]].forEach(function (q) { I.box.add(F, q[0], q[1], 0.4, 0.5, 0.5, 0.8, [0.6, 0.58, 0.54]); I.box.add(F, q[0], q[1], 1.05, 0.8, 0.8, 0.5, [0.62, 0.6, 0.56]); I.glowC.add(F, q[0], q[1], 1.05, 0.35, 0.35, 0.3, [1, 0.85, 0.6]); I.cone.add(F, q[0], q[1], 1.55, 1.1, 1.1, 0.5, [0.55, 0.53, 0.5]); });
          for (var pn = 0; pn < 3; pn++) { var pu = (pn % 2 ? 1 : -1) * (hw - 2.5), pv2 = 5 + pn * (Ld - 8) / 2; I.cyl.add(F, pu, pv2, 1.4, 0.3, 0.3, 2.8, [0.35, 0.25, 0.18]); for (var tr = 0; tr < 3; tr++) I.cone.add(F, pu, pv2, 2.6 + tr * 0.9, 2.6 - tr * 0.7, 2.6 - tr * 0.7, 1.0, [0.12, 0.3, 0.16]); blk(pu - 0.4, pu + 0.4, pv2 - 0.4, pv2 + 0.4); }
          for (var bm = -hw + 1; bm < hw - 1; bm += 0.35) { if (Math.abs(bm) < 3.6) continue; I.cyl.add(F, bm, 1.0, 0.7, 0.1, 0.1, 1.4, [0.55, 0.62, 0.3]); }
          break;
        case '舞台':
          var sv3 = Math.max(10, vc + 3);
          lbox(gOut, F, -6, 6, sv3, sv3 + 6, 0, 1.0, OLD2, { us: 2.6 }); K.surfPoly(F.rect(-6, 6, sv3, sv3 + 6), z + 1.0); blk(-6.1, -5.6, sv3, sv3 + 6); blk(5.6, 6.1, sv3, sv3 + 6);
          for (var stp = 0; stp < 3; stp++) BI.add(F, 0, sv3 - 0.35 - stp * 0.35, 0.17 + (2 - stp) * 0.33, 3.2, 0.35, 0.33, OLD);
          K.surfPoly(F.rect(-1.6, 1.6, sv3 - 1.2, sv3 + 0.1), function (x, y) { var q = F, dx = x - q.cx, dy = y - q.cy, v = -dx * q.s + dy * q.c + q.d / 2; return z + clamp((v - (sv3 - 1.2)) / 1.3, 0, 1) * 1.0; });
          [[-5.8, sv3 + 0.2], [5.8, sv3 + 0.2], [-5.8, sv3 + 5.8], [5.8, sv3 + 5.8]].forEach(function (q) { BI.add(F, q[0], q[1], 3.5, 0.36, 0.36, 5.0, OLD2); });
          gRoof.face(F.P(-6.6, sv3 - 0.4, 6.0), F.P(6.6, sv3 - 0.4, 6.0), F.P(6.6, sv3 + 6.4, 6.9), F.P(-6.6, sv3 + 6.4, 6.9), F.N(0, -0.3, 1), [0, 0], [1, 0], [1, 1], [0, 1], ROOF);
          I.cloth.add(F, 0, sv3 + 5.9, 3.5, 11, 0.1, 5.0, [0.55, 0.12, 0.14]);
          for (var row2 = 0; row2 < 4; row2++) for (var sc2 = -1; sc2 <= 1; sc2 += 2) bench(sc2 * 3.2, sv3 - 3.5 - row2 * 1.8, 0, [0.45, 0.32, 0.2]);
          for (var sp2 = 0; sp2 < 5; sp2++) I.glow.add(F, -4 + sp2 * 2, sv3 + 0.3, 5.6, 0.3, 0.3, 0.3, [1, 0.95, 0.8]);
          break;
        case 'ブランコ':
          for (var sw = 0; sw < 3; sw++) { var su3 = -5 + sw * 5, sv4 = vc - 2 + (sw % 2) * 3; [-1.3, 1.3].forEach(function (o) { BI.add(F, su3 + o, sv4 - 0.8, 1.7, 0.2, 0.2, 3.6, OLD2, 0, 0.22); BI.add(F, su3 + o, sv4 + 0.8, 1.7, 0.2, 0.2, 3.6, OLD2, 0, -0.22); }); BI.add(F, su3, sv4, 3.4, 3.0, 0.24, 0.24, OLD); [-0.35, 0.35].forEach(function (o) { I.iron.add(F, su3 + o, sv4, 2.15, 0.03, 0.03, 2.5, [0.3, 0.25, 0.2]); }); I.box.add(F, su3, sv4, 0.85, 0.9, 0.35, 0.06, rc(PASTEL, r)); blk(su3 - 1.5, su3 + 1.5, sv4 - 1, sv4 + 1); }
          tree(0, Ld - 5, 1.6, [0.35, 0.55, 0.2]); flowers(-hw + 2.5, 4, 2.4, 1.4); flowers(hw - 2.5, 4, 2.4, 1.4);
          for (var bl = 0; bl < 14; bl++) I.sph.add(F, (r() - 0.5) * lane, 3 + r() * (Ld - 6), 5 + r() * 2, 0.5, 0.5, 0.6, rc(PASTEL, r));
          break;
        case '画廊':
          for (var sc3 = 0; sc3 < 6; sc3++) { var cu = (sc3 % 2 ? 1 : -1) * 4.2, cvv = 4 + Math.floor(sc3 / 2) * (Ld - 14) / 2; I.box.add(F, cu, cvv, 0.5, 1.1, 1.1, 1.0, [0.92, 0.9, 0.86]); var sh = [I.ico, I.sph, I.cone][sc3 % 3]; sh.add(F, cu, cvv, 1.6, 0.9, 0.9, 1.2, rc([[0.85, 0.3, 0.2], [0.2, 0.35, 0.6], [0.95, 0.8, 0.3], [0.15, 0.15, 0.15]], r), r() * 3); blk(cu - 0.6, cu + 0.6, cvv - 0.6, cvv + 0.6); }
          [-1, 1].forEach(function (sd) { for (var hv = 2.5; hv < Ld - 2; hv += 2.2) I.box.add(F, sd * (lane / 2 - 0.5), hv, 0.5, 0.8, 1.9, 1.0, [0.2, 0.42, 0.18]); });
          bench(0, vc + 3, 0, [0.9, 0.9, 0.88]); bench(0, vc - 3, 0, [0.9, 0.9, 0.88]);
          break;
        case '隠れ家':
          for (var rk = 0; rk < 14; rk++) { var ru = (rk % 2 ? 1 : -1) * (lane / 2 - 0.5 + r() * 1.5), rv = 2 + r() * (Ld - 4), rs = 0.8 + r() * 1.4; if (!free(ru, rv, rs)) continue; I.ico.add(F, ru, rv, rs * 0.5, rs * 2, rs * 1.6, rs * 1.3, [0.38 + r() * 0.08, 0.36, 0.34], r() * 6); blk(ru - rs * 0.8, ru + rs * 0.8, rv - rs * 0.6, rv + rs * 0.6); }
          for (var dl = 0; dl < 10; dl++) { var du = (r() - 0.5) * 3, dv = 3 + dl * (Ld - 6) / 9; I.glow.add(F, du, dv, 0.25, 0.18, 0.18, 0.18, [0.6, 0.75, 1]); }
          for (var va = 0; va < 3; va++) { var vv = 6 + va * (Ld - 12) / 2; [-2.2, 2.2].forEach(function (o) { I.iron.add(F, o, vv, 1.6, 0.08, 0.08, 3.2, [0.2, 0.2, 0.18]); }); for (var lf = 0; lf < 16; lf++) I.ico.add(F, -2.2 + lf * 0.3, vv, 3.0 + Math.sin(lf / 15 * Math.PI) * 0.8 + (r() - 0.5) * 0.3, 0.35, 0.3, 0.3, [0.15, 0.35 + r() * 0.15, 0.15], r() * 6); }
          break;
        case '見晴らし':
          BI.add(F, 0, vc, 6, 0.6, 0.6, 12, OLD2); for (var bl2 = 0; bl2 < 4; bl2++) { var ba = bl2 / 4 * TAU + 0.3; BI.add(F, Math.cos(ba) * 2.6, vc - 0.5, 11 + Math.sin(ba) * 2.6, 5.2, 0.12, 0.9, [0.92, 0.88, 0.8], 0, 0); }
          blk(-0.5, 0.5, vc - 0.5, vc + 0.5);
          for (var fg = 0; fg < 6; fg++) { var fu = (fg % 2 ? 1 : -1) * (hw - 1.2), fv = 3 + Math.floor(fg / 2) * (Ld - 6) / 2; I.iron.add(F, fu, fv, 2.5, 0.06, 0.06, 5, [0.3, 0.3, 0.3]); I.cloth.add(F, fu + (fg % 2 ? -0.8 : 0.8), fv, 4.4, 1.6, 0.04, 1.0, rc([[0.85, 0.3, 0.25], [0.95, 0.8, 0.3], [0.25, 0.45, 0.75], [0.95, 0.95, 0.9]], r)); }
          for (var tl = 0; tl < 3; tl++) { var tu2 = -4 + tl * 4; I.iron.add(F, tu2, Ld - 2.5, 0.6, 0.12, 0.12, 1.2, [0.3, 0.3, 0.32]); I.cyl.add(F, tu2, Ld - 2.4, 1.35, 0.3, 0.3, 0.9, [0.55, 0.5, 0.35], 0, 1.2); }
          break;
        case '星見':
          for (var tc = 0; tc < 4; tc++) { var tu3 = -6 + tc * 4, tv = vc + (tc % 2 ? 3 : -2); [0, 2.1, 4.2].forEach(function (o) { I.iron.add(F, tu3 + Math.cos(o) * 0.35, tv + Math.sin(o) * 0.35, 0.7, 0.04, 0.04, 1.45, [0.2, 0.2, 0.22], 0, 0.25); }); I.cyl.add(F, tu3, tv, 1.6, 0.3, 0.3, 1.6, [0.85, 0.82, 0.75], 0, 1.0); blk(tu3 - 0.5, tu3 + 0.5, tv - 0.5, tv + 0.5); }
          I.sph.add(F, hw - 5, Ld - 6, 0.0, 6, 6, 6, [0.92, 0.92, 0.95]); blk(hw - 8, hw - 2, Ld - 9, Ld - 3);
          I.cyl.add(F, -3, Ld - 6, 0.03, 6, 6, 0.04, [0.08, 0.1, 0.2]); for (var sg = 0; sg < 30; sg++) { var sa3 = r() * TAU, srr = r() * 2.8; I.glow.add(F, -3 + Math.cos(sa3) * srr, Ld - 6 + Math.sin(sa3) * srr, 0.07, 0.08, 0.08, 0.04, [0.8, 0.85, 1]); }
          bench(-5, 4, 0, [0.3, 0.3, 0.38]); bench(5, 4, 0, [0.3, 0.3, 0.38]);
          break;
        case '雲':
          for (var cl = 0; cl < 22; cl++) { var ca = r() * TAU, cu2 = Math.cos(ca) * (hw - 1.5) * (0.6 + r() * 0.4), cv2 = Ld / 2 + Math.sin(ca) * (Ld / 2 - 1.5) * (0.6 + r() * 0.4); if (Math.abs(cu2) < 2.6 && cv2 < Ld / 2) continue; I.sph.add(F, cu2, cv2, 0.6 + r() * 0.5, 1.6 + r() * 1.6, 1.6 + r() * 1.6, 1.0 + r() * 0.8, [0.97, 0.97, 0.98]); }
          for (var ar = 0; ar < 4; ar++) { var av2 = 5 + ar * (Ld - 10) / 3; [-2.4, 2.4].forEach(function (o) { I.box.add(F, o, av2, 1.6, 0.25, 0.25, 3.2, [0.96, 0.96, 0.96]); }); I.box.add(F, 0, av2, 3.3, 5.2, 0.3, 0.25, [0.96, 0.96, 0.96]); }
          bench(-4, vc, Math.PI / 2, [0.95, 0.95, 0.95]); bench(4, vc, Math.PI / 2, [0.95, 0.95, 0.95]);
          for (var pf = 0; pf < 30; pf++) I.sph.add(F, (r() - 0.5) * (D.Wd - 3), 2 + r() * (Ld - 4), 0.15, 0.22, 0.22, 0.2, rc([[0.95, 0.85, 0.9], [0.85, 0.9, 1], [1, 1, 0.9]], r));
          break;
      }
    }

    // ================= 太い枝(枝の先に広場) =================
    (TD['枝'] || []).forEach(function (bd, bi) {
      var f = null; FLOORS.forEach(function (q) { if (q.h === bd['階'] && q.i > 0 && !q.crown) f = q; });
      if (!f) { console.warn('tower.json: 枝の階が見つからない', bd['階']); return; }
      var deg = bd['向き']; if (!((deg >= 15 && deg <= 162) || (deg >= 198 && deg <= 290))) console.warn('tower.json: 枝の向きは 20〜160 か 200〜285 度に', deg);
      var be = f.sa + deg * Math.PI / 180, L = bd['長さ'] || 40, bend = (bd['曲がり'] || 0) * Math.PI / 180, rise = bd['反り'] || 0, thk = bd['太さ'] || 8, kind = bd['形'] || 'まっすぐ';
      var r0 = R(be, f.h) + BOUT - 0.6, st0 = XYh(be, r0, f.h), N = Math.max(6, Math.ceil(L / 3)), pts = [st0], hs = [f.z], heads = [be], x = st0[0], y = st0[1];
      for (var k = 1; k <= N; k++) {
        var t = k / N, head = be + (kind === 'くの字' ? bend * smooth(0.38, 0.62, t) : bend * Math.pow(t, 1.3));
        x += Math.cos(head) * L / N; y += Math.sin(head) * L / N; pts.push([x, y]); heads.push(head);
        hs.push(f.z + (kind === '反り上がり' ? rise * t * t : (kind === '垂れ' ? rise * Math.pow(t, 1.5) : (kind === 'くの字' ? rise * smooth(0, 1, t) : rise * t))));
      }
      var tone = 0.82 + rr() * 0.16, col = [tone, tone * 0.97, tone * 0.92];
      col.push(thk); var D = district(bd, f, pts[N], heads[N], hs[N], col);
      var wp = pts.concat([D.F.xy(0, 0.9)]), wh = hs.concat([hs[N]]);
      K.surfPath(wp, 5.0, wh);
      // 通路の板と手すり
      var acc = 0;
      for (k = 1; k < wp.length; k++) {
        var p0 = wp[k - 1], p1 = wp[k], z0 = wh[k - 1], z1 = wh[k], dx = p1[0] - p0[0], dy = p1[1] - p0[1], Ls = Math.hypot(dx, dy) || 1, nx = -dy / Ls * 2.6, ny = dx / Ls * 2.6;
        gDeck.face(VW(p0[0] - nx, p0[1] - ny, z0), VW(p1[0] - nx, p1[1] - ny, z1), VW(p1[0] + nx, p1[1] + ny, z1), VW(p0[0] + nx, p0[1] + ny, z0), UPN, [0, acc / 2.4], [0, (acc + Ls) / 2.4], [2.1, (acc + Ls) / 2.4], [2.1, acc / 2.4], WHITE);
        if (k < wp.length - 1) [-1, 1].forEach(function (sd) {
          for (var q = 0; q < Ls; q += 1.6) { var tq = q / Ls; BRI.addW(VW(lerp(p0[0], p1[0], tq) + nx * sd * 0.94, lerp(p0[1], p1[1], tq) + ny * sd * 0.94, lerp(z0, z1, tq) + 0.55), Math.atan2(dy, dx), 0.16, 0.16, 1.1, OLD2); }
          var T0 = VW(p0[0] + nx * sd * 0.94, p0[1] + ny * sd * 0.94, z0 + 1.1), T1 = VW(p1[0] + nx * sd * 0.94, p1[1] + ny * sd * 0.94, z1 + 1.1);
          BRI.beam(T0, T1, 0.15, 0.13, OLD); BRR.beam(T0.clone().setY(z0 + 0.62), T1.clone().setY(z1 + 0.62), 0.05, 0.05, [0.55, 0.45, 0.3]);
          if (k % 4 === 2) LI.addW(VW(p0[0] + nx * sd * 0.94, p0[1] + ny * sd * 0.94, z0 + 1.45), 0, 0.3, 0.3, 0.45, [1, 0.94, 0.82]);
        });
        acc += Ls;
      }
      // 枝の体(幹の中から生えて、通路と広場を下から支える)
      var BP = [], rin = XYh(be, R(be, f.h) - 2, f.h), rmid = XYh(be, R(be, f.h) + BIN - 0.5, f.h);
      BP.push({ x: rin[0], y: rin[1], z: f.z - 1.0, hw: thk * 1.05, dp: thk * 1.9 });
      BP.push({ x: rmid[0], y: rmid[1], z: f.z - 0.95, hw: thk * 0.92, dp: thk * 1.55 });
      for (k = 1; k <= N; k++) { var tt = k / N; BP.push({ x: pts[k][0], y: pts[k][1], z: hs[k] - 0.4 + 0.25 * Math.sin(tt * 9 + bi), hw: lerp(thk * 0.85, thk * 0.55, tt) * (1 + 0.08 * Math.sin(tt * 13 + bi * 2)), dp: lerp(thk * 1.35, thk * 0.75, tt) }); }
      var ec = D.F.xy(0, D.Ld * 0.3), ec2 = D.F.xy(0, D.Ld * 0.55); BP.push({ x: ec[0], y: ec[1], z: hs[N] - 1.05, hw: thk * 0.75, dp: thk * 1.1 }); BP.push({ x: ec2[0], y: ec2[1], z: hs[N] - 1.05, hw: thk * 0.35, dp: thk * 0.5 });
      limbLoft(BP, col, kind === 'ねじれ');
      // 下からの太い支え(階段をよける)
      [0.3, 0.62].forEach(function (tq) {
        var kq = Math.max(1, Math.round(tq * N)), Bq = BP[kq + 1], hd = heads[kq];
        for (var dz = 28; dz >= 10; dz -= 6) {
          if (!stairClear(be, f.h - dz - 1.5, f.h - 2)) continue;
          var an = XYh(be, R(be, f.h - dz) - 0.5, f.h - dz);
          [-1, 1].forEach(function (sd) { BRI.beam(VW(an[0] + Math.cos(be + Math.PI / 2) * sd * 1.2, an[1] + Math.sin(be + Math.PI / 2) * sd * 1.2, Z0 + f.h - dz), VW(Bq.x - Math.sin(hd) * sd * Bq.hw * 0.5, Bq.y + Math.cos(hd) * sd * Bq.hw * 0.5, Bq.z - Bq.dp + 0.2), 0.62, 0.62, OLD2); });
          break;
        }
      });
      // 上からの鉄の吊り棒(階段をよける)
      if (stairClear(be, f.h + 1, f.h + 14)) { var up = XYh(be, R(be, f.h + 14) - 0.3, f.h + 14), km = Math.round(N * 0.5); [-1, 1].forEach(function (sd) { var pm = pts[km], hd2 = heads[km]; BRR.beam(VW(up[0], up[1], Z0 + f.h + 14), VW(pm[0] - Math.sin(hd2) * sd * 2.7, pm[1] + Math.cos(hd2) * sd * 2.7, hs[km] + 1.15), 0.08, 0.08, IRON); }); }
      f.gaps.push([be, 3.0]);
      BR.push({ f: f.h, deg: deg, be: be, end: pts[N], z: hs[N], name: D.name, D: D, pts: wp, hs: wh });
    });

    // ================= 飾りの枝(お店のない太い枝。あとで色々くっつける場所) =================
    var DECO = [];
    ((TD['飾りの枝'] || {})['枝'] || []).forEach(function (q, qi) {
      var h = q[0], g = q[1] * Math.PI / 180, L = q[2], curl = q[3], ok = false;
      for (var tries = 0; tries < 26; tries++) {
        ok = stairClear(g, h - 7, h + 2) && adiff(g, evAng(h)) * (R(g, h) + EVD) > 10;
        FLOORS.forEach(function (f) { if (Math.abs(f.h - h) < 14) ok = false; });
        if (ok) break; g += 0.25;
      }
      if (!ok) return;
      var BP = [], r0 = R(g, h), N = 10, tone = 0.8 + rr() * 0.18, col = [tone, tone * 0.96, tone * 0.9], thk = 7 + rr() * 2.5, sw = (rr() - 0.5) * 0.5;
      for (var k = -1; k <= N; k++) {
        var t = Math.max(0, k) / N, a = g + sw * t * t, rad = k < 0 ? r0 - 2.5 : r0 + t * L, p = XYh(a, rad, h);
        BP.push({ x: p[0], y: p[1], z: Z0 + h + curl * t * t + 1.5, hw: lerp(thk * 0.9, 2.2, t), dp: lerp(thk * 1.4, 2.4, t) });
      }
      limbLoft(BP, col, qi % 3 === 1);
      var e = BP[BP.length - 1];
      for (var c = 0; c < 5; c++) BI.addW(VW(e.x, e.y, e.z + 0.2 + c * 0.32), g + c * 0.9, 3.6 - c * 0.4, 0.36, 0.3, OLD2);
      LI.addW(VW(e.x, e.y, e.z + 2.3), 0, 0.5, 0.5, 0.8, [1, 0.95, 0.85]);
      if (stairClear(g, h - 18, h - 4)) { var an = XYh(g, R(g, h - 16) - 0.5, h - 16), mb = BP[5]; BI.beam(VW(an[0], an[1], Z0 + h - 16), VW(mb.x, mb.y, mb.z - mb.dp + 0.2), 0.6, 0.6, OLD2); }
      DECO.push([h, Math.round(g * 180 / Math.PI) % 360, L, [e.x, e.y, e.z]]);   // 4つ目 = 枝の先(クリスマスのツリーを立てる所)
    });

    // ================= 回廊を作る(枝の入口とエレベーターの乗り場は手すりをあける) =================
    FLOORS.forEach(function (f) { if (f.i > 0) buildBalcony(f); });
    // てっぺん: あずまや(深い緑の屋根)と、枕木をねじりながら積んだとがり先(幹の曲がりの続き)
    (function () {
      var f = FLOORS[FLOORS.length - 1], z = f.z, c = C(HTOP), gR = new G();
      for (var i = 0; i < 8; i++) { var a = i / 8 * TAU, q = [c[0] + Math.cos(a) * 7.6, c[1] + Math.sin(a) * 7.6]; FI.addW(VW(q[0], q[1], z + 2.3), a, 0.5, 0.5, 4.6, OLD2); }
      for (i = 0; i < 8; i++) {
        var a0 = i / 8 * TAU, a1 = (i + 1) / 8 * TAU, e0 = [c[0] + Math.cos(a0) * 10.2, c[1] + Math.sin(a0) * 10.2], e1 = [c[0] + Math.cos(a1) * 10.2, c[1] + Math.sin(a1) * 10.2], zt = z + 4.6;
        gR.face(VW(e0[0], e0[1], zt), VW(e1[0], e1[1], zt), VW(c[0], c[1], zt + 5.2), VW(c[0], c[1], zt + 5.2), UPN, [0, 0], [1, 0], [0.5, 1], [0.5, 1], ROOF);
        var f0 = [c[0] + Math.cos(a0) * 7.6, c[1] + Math.sin(a0) * 7.6], f1 = [c[0] + Math.cos(a1) * 7.6, c[1] + Math.sin(a1) * 7.6]; FI.beam(VW(f0[0], f0[1], z + 4.55), VW(f1[0], f1[1], z + 4.55), 0.4, 0.4, OLD2);
      }
      scene.add(gR.mesh(M.roof));
      var nT = 90;
      for (var k = 0; k < nT; k++) {
        var t = k / nT, hh = HTOP + 10 + t * (HTIP - HTOP - 10), cc = C(hh), w = 4.2 * (1 - t) + 0.4;
        FI.addW(VW(cc[0], cc[1], Z0 + hh), k * 0.45, w, 0.32, 0.6, OLD2);
        FI.addW(VW(cc[0], cc[1], Z0 + hh + 0.3), k * 0.45 + Math.PI / 2, w * 0.92, 0.3, 0.58, OLD);
      }
      // 空のバー(展望台の上・エレベーターと階段から 90 度はなれた所)
      var sky = THM[TD['てっぺんのお店']];
      if (sky) { var a2 = f.ga + Math.PI / 2, E1 = XYh(a2, 12.5, HTOP), E0 = XYh(a2, 11.5, HTOP); makeShop(f, [E0, E1], sky, a2, true, { w: 10.5, d: 8.5 }); f.places.push('空の展望台'); }
    })();
    var tipC = C(HTIP), tipM = new THREE.Mesh(new THREE.SphereGeometry(1.2, 14, 10), new THREE.MeshStandardMaterial({ color: 0xe0b450, emissive: 0x403010, roughness: 0.25, metalness: 0.7 })); tipM.position.set(tipC[0], Z0 + HTIP, -tipC[1]); scene.add(tipM);
    var beacon = new THREE.PointLight(0xffd08a, 0, 300, 2); beacon.position.set(tipC[0], Z0 + HTIP, -tipC[1]); scene.add(beacon);

    // ================= エレベーターのかご(速く走る木と鉄の箱・ガラス窓・たたむ格子の扉) =================
    var cab = new THREE.Group(), H2 = 1.6;
    (function () {
      var gC = new G(), F0 = new Fr(0, 0, 0, 0, 0, 0), CI = new IC(GEO.box, MI.beam), CR = new IC(GEO.box, MI.iron), gGl = new G();
      F0.P = function (u, v, z) { return new THREE.Vector3(u, z, -v); }; F0.N = function (a, b, c) { return new THREE.Vector3(a, c, -b).normalize(); };
      lbox(gC, F0, -H2, H2, -H2, H2, -0.3, 0.0, OLD, { us: 2.4, bot: true });
      lbox(gC, F0, -H2 - 0.08, H2 + 0.08, -H2 - 0.08, H2 + 0.08, 3.0, 3.35, OLD2, { us: 2.4, bot: true });
      lbox(gC, F0, -0.9, 0.9, -0.9, 0.9, 3.35, 3.8, OLD2, { us: 2.4 });
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { CI.addW(new THREE.Vector3(q[0] * (H2 - 0.1), 1.5, -q[1] * (H2 - 0.1)), 0, 0.26, 0.26, 3.0, OLD2); });
      // 3方: 腰板+ガラス+鉄の枠(正面 = +u がわが入口)
      [[0, -1], [0, 1], [-1, 0]].forEach(function (sd) {
        var x = sd[0] * (H2 - 0.05), y = sd[1] * (H2 - 0.05);
        if (sd[0]) { lbox(gC, F0, x - 0.05, x + 0.05, -H2, H2, 0, 0.22, OLD2, { us: 2.4 }); wallU(gGl, F0, x, -H2 + 0.15, H2 - 0.15, 0.22, 2.9, 1, WHITE); }   // 外がわ: 足もとから天井までガラス(景色を見る)
        else { lbox(gC, F0, -H2, H2, y - 0.05, y + 0.05, 0, 1.0, OLD2, { us: 2.4 }); wallV(gGl, F0, -H2 + 0.15, H2 - 0.15, y, 1.0, 2.9, 1, WHITE); }
        if (!sd[0]) for (var t = -H2 + 0.5; t < H2 - 0.3; t += 0.8) CR.addW(new THREE.Vector3(sd[0] ? x : t, 1.95, -(sd[1] ? y : t)), 0, 0.05, 0.05, 1.9, null);
        (sd[0] ? [2.9] : [1.0, 2.9]).forEach(function (zr) { CR.addW(new THREE.Vector3(x, zr, -y), 0, sd[0] ? 0.08 : 2 * H2, sd[0] ? 2 * H2 : 0.08, 0.08, null); });
      });
      cab.add(gC.mesh(M.mk)); cab.add(CI.mesh()); cab.add(CR.mesh()); cab.add(gGl.mesh(M.glass, false));
      var lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.45, 8), M.lamp); lamp.position.y = 2.6; cab.add(lamp);
      var head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), MI.glow); head.position.set(-H2 - 0.1, 3.5, 0); cab.add(head);
    })();
    var gate = new THREE.Group(); (function () { var GI = new IC(GEO.box, MI.iron); for (var t = -H2 + 0.15; t < H2; t += 0.22) { GI.addW(new THREE.Vector3(0, 1.4, -t), 0, 0.04, 0.04, 2.6, null); } GI.addW(new THREE.Vector3(0, 0.15, 0), 0, 0.05, 2 * H2, 0.06, null); GI.addW(new THREE.Vector3(0, 2.7, 0), 0, 0.05, 2 * H2, 0.06, null); gate.add(GI.mesh()); })();
    gate.position.x = H2 - 0.05; cab.add(gate); scene.add(cab);
    var cabH = FLOORS[0].h, cabFace = 0, cabXY = [0, 0], gateOpen = 1;
    function placeCab(h) { var a = evAng(h), p = XYh(a, R(a, h) + EVD, h); cabXY = p; cabFace = a + Math.PI; cab.position.set(p[0], Z0 + h, -p[1]); cab.rotation.y = cabFace; return p; }
    placeCab(cabH);
    function cabLocal(x, y) { var dx = x - cabXY[0], dy = y - cabXY[1], c = Math.cos(cabFace), s = Math.sin(cabFace); return [dx * c + dy * s, -dx * s + dy * c]; }
    function inCabXY(x, y, m) { var q = cabLocal(x, y); m = m || 0; return Math.abs(q[0]) < H2 + m && Math.abs(q[1]) < H2 + m; }

    // ================= まとめて置く =================
    makeSignTex();
    var MSIGN = new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.7, emissive: 0xffffff, emissiveMap: signTex, emissiveIntensity: 0.08, side: THREE.DoubleSide }); K.NIGHT.push([MSIGN, 0.5]);
    [[gDeck, M.deck], [gOut, M.mk], [gRoof, M.roof], [gGlass, M.glass, false], [gAw, M.plain], [gSign, MSIGN, false], [gF, M.deck], [gFas, M.mk], [gB, M.mk], [gS, M.mk], [gLimb, M.mk]].forEach(function (q) { var m = q[0].mesh(q[1], q[2]); if (m) scene.add(m); });
    Object.keys(INNERG).forEach(function (k) { var m = INNERG[k].mesh(M[k], false); if (m) scene.add(m); });
    [BI, II, FI, LI, BRI, BRR, SI, RP, EV, EVR].concat(Object.keys(DP).map(function (k) { return DP[k]; })).forEach(function (ic) { var m = ic.mesh(); if (m) scene.add(m); });

    // ================= エレベーターの画面と動き =================
    var css = document.createElement('style');
    css.textContent = '#evBtn{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom));z-index:30;border:0;border-radius:24px;padding:12px 20px;font-size:17px;font-weight:700;color:#2a1a10;background:linear-gradient(#f0d9a0,#c99a52);box-shadow:0 4px 16px rgba(0,0,0,.35)}' +
      '#evPanel{position:absolute;left:50%;transform:translateX(-50%);top:max(64px,env(safe-area-inset-top));width:min(92vw,420px);max-height:72vh;overflow:auto;z-index:31;background:rgba(32,22,14,.94);border:2px solid #c99a52;border-radius:16px;color:#f6ecd4;padding:10px 10px 12px;font-family:"Hiragino Sans",sans-serif}' +
      '#evPanel h3{margin:4px 6px 8px;font-size:16px;color:#f0d9a0;display:flex;justify-content:space-between;align-items:center}#evPanel .now{font-size:26px;font-weight:800;color:#fff}' +
      '#evPanel button.fl{display:block;width:100%;text-align:left;margin:5px 0;padding:9px 12px;border-radius:10px;border:1px solid #6a4a30;background:#3a2818;color:#f6ecd4;font-size:15px}' +
      '#evPanel button.fl b{color:#f0d9a0;font-size:16px}#evPanel button.fl small{display:block;color:#d8c4a8;font-size:12.5px;margin-top:2px}#evPanel button.fl small i{font-style:normal;color:#f6ecd4}#evPanel button.fl.here{border-color:#f0d9a0;background:#5a4026}' +
      '#evPanel .x{border:0;background:#c99a52;color:#2a1a10;border-radius:10px;padding:6px 12px;font-weight:700;font-size:14px}#evPanel.riding button.fl{opacity:.45;pointer-events:none}' +
      '#evHud{position:absolute;left:50%;transform:translateX(-50%);top:max(60px,calc(env(safe-area-inset-top) + 52px));z-index:31;display:flex;align-items:center;gap:10px;background:rgba(24,16,10,.62);border:1px solid rgba(240,217,160,.6);border-radius:999px;color:#f6ecd4;padding:6px 8px 6px 16px;font-family:"Hiragino Sans",sans-serif;white-space:nowrap;max-width:94vw}' +
      '#evHud b{font-size:24px;color:#fff;min-width:3.2em;text-align:right;display:inline-block}#evHud .w{font-size:12.5px;color:#f0d9a0;overflow:hidden;text-overflow:ellipsis;max-width:44vw}#evHud button{border:0;border-radius:999px;background:#c99a52;color:#2a1a10;font-weight:700;font-size:13px;padding:7px 12px}';
    document.head.appendChild(css);
    var btn = document.createElement('button'); btn.id = 'evBtn'; btn.textContent = '🛗 エレベーターに乗る'; btn.hidden = true; document.body.appendChild(btn);
    var panel = document.createElement('div'); panel.id = 'evPanel'; panel.hidden = true; document.body.appendChild(panel);
    var hud = document.createElement('div'); hud.id = 'evHud'; hud.hidden = true; hud.innerHTML = '<span><b>0</b> m</span><span class="w"></span><button type="button">⏩ はやく</button>'; document.body.appendChild(hud);
    var hudH = hud.querySelector('b'), hudW = hud.querySelector('.w'); hud.querySelector('button').onclick = function () { if (ride) ride.fast = true; };
    function floorAt(g) { var b = null; FLOORS.forEach(function (f) { if (Math.abs(f.z - g) < 1.3) b = f; }); return b; }
    function nearLanding(p, f, m) { var q = evPos(f.h); return Math.hypot(p.x - q[0], p.y - q[1]) < m && Math.abs(p.g - f.z) < 1.4; }
    function drawPanel(cur) {
      var h = '<h3><span>木組みのタワー<br><span class="now">' + Math.round(cur ? cur.h : 0) + ' m</span></span><button class="x" id="evClose">閉じる</button></h3>';
      FLOORS.slice().reverse().forEach(function (f) {
        var sub = (f.places.length ? '<i>' + f.places.join(' ・ ') + '</i>' : '') + (f.shops.length ? (f.places.length ? '<br>' : '') + f.shops.join(' ・ ') : '');
        h += '<button class="fl' + (cur === f ? ' here' : '') + '" data-i="' + f.i + '"><b>' + f.name + '</b>' + (cur === f ? ' ・ いまここ' : '') + '<small>' + (sub || '入口・らせん階段の上り口') + '</small></button>';
      });
      panel.innerHTML = h;
      panel.querySelector('#evClose').onclick = function () { panel.hidden = true; autoShown = true; };
      Array.prototype.forEach.call(panel.querySelectorAll('button.fl'), function (b) { b.onclick = function () { go(FLOORS[+b.getAttribute('data-i')]); }; });
    }
    var ride = null, autoShown = false;
    function inCab(p) { return inCabXY(p.x, p.y, 0.05) && Math.abs(p.g - (Z0 + cabH)) < 1.0; }
    function cabFloor() { var f = floorAt(Z0 + cabH); return f && Math.abs(Z0 + cabH - f.z) < 0.06 ? f : null; }
    btn.onclick = function () {
      var p = host.getPos(), f = floorAt(p.g); if (!f) return;
      cabH = f.h; placeCab(cabH);
      host.teleport(cabXY[0], cabXY[1], yawTo(cabFace + Math.PI), f.z, 0); drawPanel(f); panel.hidden = false; panel.classList.remove('riding'); autoShown = true;
    };
    function go(f, fast) {
      var p = host.getPos(), cur = cabFloor(); if (!cur || cur === f) { panel.hidden = true; return; }
      var lq = cabLocal(p.x, p.y);
      // 景色を見ながら ゆっくり上がる(2026-11-30 ノブさん「乗ったら景色を見られる形で、少しゆっくり。上がる途中を楽しめるように」)。「はやく」で 速く走る
      ride = { from: cur.h, to: f.h, h: cur.h, v: 0, fast: !!fast, t: 0, f: f, g: cur.z, lu: clamp(lq[0], -H2 + 0.4, H2 - 0.4), lv: clamp(lq[1], -H2 + 0.4, H2 - 0.4),
        turn: wrapPi(yawTo(cabFace + Math.PI) - p.yaw), pit: typeof p.pitch === 'number' ? (f.h > cur.h ? -0.1 : -0.22) - p.pitch : 0 };
      K.setRide(ride); panel.hidden = true; autoShown = true; btn.hidden = true;
      hudW.textContent = (f.h > cur.h ? '↑ ' : '↓ ') + f.name; hud.hidden = false;
    }
    function putPlayer(h) {
      var c = Math.cos(cabFace), s = Math.sin(cabFace), x = cabXY[0] + ride.lu * c - ride.lv * s, y = cabXY[1] + ride.lu * s + ride.lv * c;
      if (host.setPos) host.setPos(x, y, Z0 + h); else host.setG(Z0 + h);
    }
    function tickEv(dt) {
      var p = host.getPos();
      if (ride) {
        ride.t += dt;
        var rem = Math.abs(ride.to - ride.h), dir = ride.to > ride.h ? 1 : -1, vmax = ride.fast ? EVSPD : EVSLOW, acc = ride.fast ? 140 : 7;
        ride.v = Math.min(vmax, ride.v + acc * dt, Math.sqrt(2 * acc * rem) + 0.5);
        var st = Math.min(rem, ride.v * dt), h = ride.h + dir * st, oldFace = cabFace; ride.h = h;
        ride.g = Z0 + h; cabH = h; placeCab(h); putPlayer(h); gate.scale.z = 1; gateOpen = 0;
        // 向き: かごが幹のまわりを回るぶん いっしょに回す。乗ってすぐは 外の景色のほうへ ゆっくり向ける(そのあとは 自由に見まわせる)
        var k = ride.t < 1.6 ? Math.min(dt, 1.6 - (ride.t - dt)) / 1.6 : 0, pp = host.getPos();
        if (host.look) host.look(pp.yaw + wrapPi(cabFace - oldFace) + ride.turn * k, k && typeof pp.pitch === 'number' ? pp.pitch + ride.pit * k : undefined);
        tickEv.n = (tickEv.n || 0) + 1;
        if (tickEv.n % 3 === 0) {
          hudH.textContent = Math.round(h);
          var pass = null; FLOORS.forEach(function (q) { if (q !== ride.f && Math.abs(q.h - h) < 9 && q.i > 0) pass = q; });
          var txt = pass ? pass.name + (pass.places.length ? ' ・ ' + pass.places[0] : '') : (dir > 0 ? '↑ ' : '↓ ') + ride.f.name;
          if (hudW.textContent !== txt) hudW.textContent = txt;
        }
        if (rem - st < 0.01) {
          var f = ride.f; cabH = f.h; placeCab(cabH); putPlayer(cabH); ride = null; K.setRide(null); host.setG(f.z);
          panel.hidden = true; hud.hidden = true; autoShown = true;
          if (host.hint) host.hint(f.name + (f.places.length ? ' ・ ' + f.places.join('・') : '') + '(扉から回廊へ)');
        }
        return;
      }
      // かごを呼ぶ: 乗り場の近くに来たら、その階へ来る(幹に沿って走る)
      var f2 = null; FLOORS.forEach(function (f) { if (nearLanding(p, f, 9)) f2 = f; });
      if (f2 && Math.abs(cabH - f2.h) > 0.05 && !inCab(p)) { cabH += clamp(f2.h - cabH, -EVSPD * dt, EVSPD * dt); if (Math.abs(cabH - f2.h) < 0.06) cabH = f2.h; placeCab(cabH); gateOpen = 0; }
      var here = !!f2 && Math.abs(cabH - f2.h) < 0.06;
      gateOpen = clamp(gateOpen + (here || (inCab(p) && cabFloor()) ? dt * 1.5 : -dt * 2), 0, 1); gate.scale.z = 1 - 0.85 * gateOpen; gate.position.z = 0.85 * gateOpen * (H2 - 0.1) * 0.5;
      var show = p.view === 'walk' && !!f2 && nearLanding(p, f2, 5.5) && !inCab(p);
      if (btn.hidden === show) btn.hidden = !show;
      var cf = cabFloor();
      if (inCab(p) && cf) { if (!autoShown) { drawPanel(cf); panel.hidden = false; panel.classList.remove('riding'); autoShown = true; } }
      else { autoShown = false; if (!panel.hidden && !panel.classList.contains('riding')) panel.hidden = true; }
    }

    // ================= らせん階段を 自動で上り下り(2026-12-02 ノブさん「階段は操作がむずかしい。ボタン1つで上の階へ。
    //   とちゅうで ボタンで止まって 見回せる。もう一度押すと 上か下を選んで動く」) =================
    var css2 = document.createElement('style');
    css2.textContent = '#stTw{position:absolute;left:50%;transform:translateX(-50%);top:max(64px,calc(env(safe-area-inset-top) + 56px));width:min(92vw,330px);z-index:30;background:rgba(32,22,14,.9);border:2px solid #c99a52;border-radius:16px;padding:8px 10px 10px;color:#f6ecd4;text-align:center}' +
      '#stTw h4{margin:0;font-size:12.5px;color:#f0d9a0;letter-spacing:.05em}#stTw .nw{font-size:14px;margin:2px 0 7px}#stTw .r{display:flex;gap:6px}#stTw .r button{flex:1;border:1px solid #6a4a30;background:#3a2818;color:#f6ecd4;border-radius:12px;padding:10px 6px;font-size:14.5px;font-weight:700}' +
      '#stTw .mo{border:0;background:transparent;color:#d8c4a8;font-size:12px;text-decoration:underline;margin-top:6px}#stTw .ls{display:grid;grid-template-columns:1fr 1fr;gap:5px;max-height:34vh;overflow:auto;margin-top:6px}#stTw .ls button{border:1px solid #6a4a30;background:transparent;color:#f6ecd4;border-radius:10px;padding:7px 4px;font-size:12.5px}#stTw .ls button[disabled]{border-color:#f0d9a0;color:#f0d9a0}';
    document.head.appendChild(css2);
    var stBar = document.createElement('div'); stBar.id = 'stTw'; stBar.hidden = true;
    stBar.innerHTML = '<h4>らせん階段(自動で上り下り)</h4><div class="nw"></div><div class="r"><button type="button" class="dn">▼ 下の階へ</button><button type="button" class="ps" hidden>とまる</button><button type="button" class="up">▲ 上の階へ</button></div><button type="button" class="mo">階をえらぶ ▾</button><div class="ls" hidden></div>';
    document.body.appendChild(stBar);
    var stNw = stBar.querySelector('.nw'), stUp = stBar.querySelector('.up'), stDn = stBar.querySelector('.dn'), stPs = stBar.querySelector('.ps'), stMo = stBar.querySelector('.mo'), stLs = stBar.querySelector('.ls');
    var STOPS = FLOORS.map(function (f) { return { s: f.crown ? SMAX : Math.max(0, f.h) / P * TAU, f: f }; });
    function stPos(sv) { var th = TH0 + sv, h = STH(sv / TAU * P), ri = R(th, Math.max(h, 0)) + SIN, ro = ri + wd(sv), q = XYh(th, (ri + ro) / 2, h); return [q[0], q[1], Z0 + h, th]; }
    function stOn(p) {      // いま 階段の上(か 階の 階段の口)にいるなら その位置(s)
      var h = p.g - Z0; if (h < -3 || h > HTOP + 2) return null;
      var c = C(Math.max(h, 0)), d = Math.hypot(p.x - c[0], p.y - c[1]), th = Math.atan2(p.y - c[1], p.x - c[0]), sb = mod(th - TH0, TAU);
      var k = Math.round((h / P * TAU - sb) / TAU), sv = clamp(sb + k * TAU, 0, SMAX), hs = STH(sv / TAU * P);
      if (Math.abs(hs - h) > 1.7) return null;
      var ri = R(th, Math.max(h, 0)) + SIN, ro = ri + wd(sv), atFloor = STOPS.some(function (o) { return Math.abs(o.s - sv) < 0.35; });
      if (d < ri - 0.8 || d > ro + (atFloor ? 3.2 : 1.0)) return null;
      return sv;
    }
    var stR = null, stCur = null, stList = false, stKey = '';
    function stName(f) { return f.name.replace(/ 空の展望台$/, ''); }
    function stUI(sv) {
      var show = sv !== null && !(panel && !panel.hidden) && !ride;
      if (stBar.hidden === show) stBar.hidden = !show;
      if (!show) { stKey = ''; return; }
      var cs = stR ? stR.s : sv, up = null, dn = null, here = null;
      STOPS.forEach(function (o) { if (o.s > cs + 0.3 && !up) up = o; if (o.s < cs - 0.3) dn = o; if (Math.abs(o.s - cs) <= 0.3) here = o; });
      var hh = Math.round(STH(cs / TAU * P));
      stNw.textContent = stR ? ((stR.t > stR.s ? '▲ ' : '▼ ') + hh + 'm → ' + stName(stR.o.f)) : (here ? stName(here.f) : 'いま ' + hh + 'm');
      var key = (here ? here.f.i : -1) + '|' + (up ? up.f.i : -1) + '|' + (dn ? dn.f.i : -1) + '|' + !!stR + '|' + stList;
      if (key === stKey) return; stKey = key;
      stPs.hidden = !stR; stUp.hidden = !!stR || !up; stDn.hidden = !!stR || !dn; stMo.hidden = !!stR;
      if (up) { stUp.textContent = '▲ ' + (up.f.crown ? 'てっぺん' : stName(up.f).split(' ')[0]) + 'へ'; stUp.onclick = function () { stGo(up); }; }
      if (dn) { stDn.textContent = '▼ ' + stName(dn.f).split(' ')[0] + 'へ'; stDn.onclick = function () { stGo(dn); }; }
      stPs.onclick = function () { stStop(); };
      stMo.textContent = stList ? '階をえらぶ ▴' : '階をえらぶ ▾'; stMo.onclick = function () { stList = !stList; stKey = ''; stUI(stCur); };
      stLs.hidden = !!stR || !stList; stLs.innerHTML = '';
      if (!stLs.hidden) STOPS.slice().reverse().forEach(function (o) { var b = document.createElement('button'); b.type = 'button'; b.textContent = stName(o.f); if (here === o) b.disabled = true; b.onclick = function () { stGo(o); }; stLs.appendChild(b); });
    }
    function stGo(o) {
      var p = host.getPos(), sv = stOn(p); if (sv === null) return;
      stList = false;
      stR = { s: sv, t: o.s, o: o, g: p.g, off: 0, last: null, bl: 0, bx: p.x, by: p.y, bg: p.g };
      K.setRide(stR); stKey = '';
    }
    function stStop() {
      if (!stR) return; var q = stPos(stR.s); stR = null; K.setRide(null); host.setPos(q[0], q[1], q[2]); stKey = '';
      if (host.hint) host.hint('とまりました。見回したり、歩いたりできます');
    }
    function stTick(dt) {
      var p = host.getPos();
      if (stR) {
        var rem = stR.t - stR.s, sg = rem > 0 ? 1 : -1, vH = clamp(Math.abs(rem) / TAU * P * 0.6, 2.6, 10), st = Math.min(Math.abs(rem), vH * dt / P * TAU);
        stR.s += sg * st;
        var q = stPos(stR.s), x = q[0], y = q[1], g = q[2];
        if (stR.bl < 1) { stR.bl = Math.min(1, stR.bl + dt * 2.2); var e = stR.bl * stR.bl * (3 - 2 * stR.bl); x = stR.bx + (x - stR.bx) * e; y = stR.by + (y - stR.by) * e; g = stR.bg + (g - stR.bg) * e; }
        stR.g = g; host.setPos(x, y, g);
        var by = Math.atan2(-(-Math.sin(q[3]) * sg), Math.cos(q[3]) * sg);
        if (stR.last !== null) stR.off += wrapPi(p.yaw - stR.last);
        var yw = by + stR.off; if (host.look) host.look(yw); stR.last = yw;
        stTick.n = (stTick.n || 0) + 1; if (stTick.n % 4 === 0) stUI(stR.s);
        if (Math.abs(stR.t - stR.s) < 1e-4 && stR.bl >= 1) {
          var o = stR.o; stR = null; K.setRide(null); stKey = '';
          if (host.hint) host.hint(o.f.name + 'に着きました' + (o.f.i > 0 && !o.f.crown ? '(外がわが回廊)' : ''));
        }
        return;
      }
      stTick.n = (stTick.n || 0) + 1;
      if (stTick.n % 8 === 0) { stCur = p.view === 'walk' ? stOn(p) : null; stUI(stCur); }
    }

    // ================= お店の中: 近い店だけ作る / 広場に入ったら名前 =================
    var roomLight = new THREE.PointLight(0xffc890, 0, 12, 2); scene.add(roomLight);
    var INN = [], iAcc = 0, inShop = null, lastShop = null, lastDist = null;
    function shopIn(S, x, y, g) { var F = S.F, dx = x - F.cx, dy = y - F.cy, u = dx * F.c + dy * F.s, v = -dx * F.s + dy * F.c + F.d / 2; return Math.abs(u) < F.w / 2 && v > 0 && v < F.d && Math.abs(g - F.fl) < 3; }
    function tickShops(dt) {
      iAcc -= dt; var p = host.getPos();
      if (iAcc <= 0) {
        iAcc = 0.3;
        var cand = [];
        SH.forEach(function (S) { var dd = Math.hypot(S.F.cx - p.x, S.F.cy - p.y, (S.F.fl - p.g) * 1.5); if (dd < 40) cand.push([dd, S]); });
        cand.sort(function (a, b) { return a[0] - b[0]; });
        var keep = cand.slice(0, 3).map(function (c) { return c[1]; });
        INN = INN.filter(function (S) { if (keep.indexOf(S) < 0) { S.inner.traverse(function (o) { if (o.geometry && !isShared(o.geometry)) o.geometry.dispose(); }); scene.remove(S.inner); S.inner = null; return false; } return true; });
        var need = keep.filter(function (S) { return !S.inner; })[0];
        if (need) { try { need.inner = shopInterior(need); scene.add(need.inner); INN.push(need); } catch (e) { console.error('tower shop', e); } }
        inShop = null; SH.forEach(function (S) { if (shopIn(S, p.x, p.y, p.g)) inShop = S; });
        if (inShop && inShop !== lastShop && host.hint) host.hint(inShop.th.n + ' ・ ' + inShop.f.name);
        lastShop = inShop;
        var dn = null; DIST.forEach(function (D) { if (Math.abs(p.g - D.z) < 3 && K.inPoly(p.x, p.y, D.poly)) dn = D; });
        if (dn && dn !== lastDist && !inShop && host.hint) host.hint(dn.name + ' ・ ' + Math.round(dn.z - Z0) + 'm');
        lastDist = dn;
      }
      if (inShop) { roomLight.color.setHex(inShop.th.lc); roomLight.intensity = 0.9; roomLight.position.set(p.x, p.g + 2.4, -p.y); } else roomLight.intensity = 0;
    }

    // ================= 歩ける所・ふさぐ所 =================
    function cands(x, y, out) {
      if (ride) return;
      if (cabFloor() && inCabXY(x, y, 0.05)) out.push(Z0 + cabH);
    }
    function blocked(x, y, g) {
      var h = g - Z0; if (h < -3 || h > HTOP + 0.5) return false;
      if (h < HTOP - 0.6) { var c = C(h), dx = x - c[0], dy = y - c[1], d2 = dx * dx + dy * dy; if (d2 < 90 * 90 && Math.sqrt(d2) < R(Math.atan2(dy, dx), Math.max(h, 0)) + 0.05) return true; }
      for (var i = 0; i < SUBS.length; i++) { var S = SUBS[i]; if (h < S.h0 - 3 || h > S.h1 + 3) continue; var sc = S.at(h); if (Math.hypot(x - sc[0], y - sc[1]) < sc[2] + 0.2) return true; }
      if (!ride && gateOpen < 0.5 && inCabXY(x, y, 0.1) && Math.abs(g - (Z0 + cabH)) < 1.6) { var p = host.getPos(); if (!inCabXY(p.x, p.y, 0.1)) return true; }
      return false;
    }
    // ================= クリスマスのイルミネーション(xmas.js・夜だけ光る) =================
    // 2026-12-26 季節で 部品を かえる: クリスマス = xmas.js / 年末・お正月 = tower_nagare.js(下から上へ のぼる光)。島に居るまま 季節が変わったら その場で 入れかえる
    var XMAS = null, NNOW = 0;
    function lightUp() {
      if (XMAS && XMAS.dispose) XMAS.dispose(); XMAS = null;
      var n = window.OBRA_KOYOMI ? OBRA_KOYOMI.now() : 'xmas', NG = (TD['のぼる光'] || {})[n], cfg = n === 'xmas' ? TD['クリスマスのイルミネーション'] : NG, part = n === 'xmas' ? window.OBRA_xmas : window.OBRA_nagare;
      if (!cfg || !part) return;
      try { XMAS = part.build(host, { cfg: cfg, C: C, R: R, XYh: XYh, Z0: Z0, HTOP: HTOP, HTIP: HTIP, BOUT: BOUT, TX: TX, TY: TY, rnd: K.rnd, evAng: evAng, nearGap: nearGap, floors: FLOORS, branches: BR, districts: DIST, subs: SUBS, deco: DECO }); XMAS.night(NNOW); } catch (e) { console.error('タワーの灯り', e); }
    }
    lightUp();
    if (window.OBRA_KOYOMI && OBRA_KOYOMI.on) OBRA_KOYOMI.on(lightUp);
    if (!window.OBRA_KOYOMI || OBRA_KOYOMI.fuyu()) {
      // 夜は 幹と床の木が 電球の光で あたたかく照らされる
      [[M.mk, T.mk, 0.09], [M.deck, T.deck, 0.06]].forEach(function (q) { if (!q[0]) return; q[0].emissive = new THREE.Color(0xffa45a); q[0].emissiveMap = q[1] || null; q[0].emissiveIntensity = 0; q[0].needsUpdate = true; K.NIGHT.push([q[0], q[2]]); });
    }
    var lastIn = false;
    return {
      cands: cands, blocked: blocked,
      tick: function (dt) {
        tickEv(dt); stTick(dt); tickShops(dt); if (XMAS) XMAS.tick(dt); bandTick();
        var p = host.getPos(), c = C(Math.max(0, p.g - Z0)), inT = Math.hypot(p.x - c[0], p.y - c[1]) < 70 && p.g > Z0 + 20;
        if (inT && !lastIn && host.hint && !ride && !inShop) host.hint('木組みのタワー ・ ' + Math.round(p.g - Z0) + 'm');
        lastIn = inT;
      },
      night: function (n) { NNOW = n; beacon.intensity = 2.5 * n; if (XMAS) XMAS.night(n); },
      xmas: function () { return XMAS; },
      info: function () { return { floors: FLOORS.map(function (f) { return [f.h, f.places.length, f.shops.length]; }), Z0: Z0, ride: !!ride, shops: SH.length, inner: INN.length, branches: BR.length, deco: DECO.length, ties: TIES.length, subs: SUBS.length }; },
      floors: FLOORS, stairH: STH, Z0: Z0, R: R, C: C, XYh: XYh, evPos: evPos, evAng: evAng, branches: BR, districts: DIST, subs: SUBS, ties: TIES, deco: DECO, go: function (i, fast) { go(FLOORS[i], fast); }, stairGo: function (i) { stGo(STOPS[i]); }, stairState: function () { return stR ? { s: stR.s, t: stR.t } : null; }, stairOn: function () { return stOn(host.getPos()); }, stairStop: function () { stStop(); }, fast: function () { if (ride) ride.fast = true; }, riding: function () { return ride ? { h: ride.h, v: ride.v } : null; }, TX: TX, TY: TY,
      EVD: EVD, BIN: BIN, BOUT: BOUT, TH0: TH0, stairAt: function (sa) { var th = TH0 + sa, hl = sa / TAU * P, h = STH(hl), ri = R(th, h) + SIN; return { th: th, h: h, ri: ri, ro: ri + wd(sa) }; },
      shops: SH, cab: function () { return { y: Z0 + cabH, h: cabH, gate: gateOpen, x: cabXY[0], yy: cabXY[1] }; }, buildShop: function (i) { var S = SH[i]; if (!S.inner) { S.inner = shopInterior(S); scene.add(S.inner); INN.push(S); } return S; }
    };
  } };
})();
