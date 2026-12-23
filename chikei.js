/* オブラ・エテルナ 地形の上の新しい場所(2026-11-26 ノブさん「まず形だけ」)
   京都の坂・地中海の坂の町・パリの大通り・巨大な木のタワー(らせん階段・枝のお店・エレベーター)・
   岬の崖の洞窟の迷路・くねくねの植物・大きな砂浜の波。
   three.js r128・ES5。座標はデータの x=東・y=北(m)。three.js では (x, 高さ, -y)。 */
(function () {
  'use strict';
  var W = null, H = null, THREE = null, scene = null, V = null, hex = null, Geo = null, hTerr = null;
  var SURF = [];          // 歩ける面 {bb:[x0,y0,x1,y1], h:function(x,y)->高さ or null}
  var BLOCK = [];         // ふさぐ所 {bb, z0, z1, f(x,y)->true}
  var TICKS = [];
  var NIGHT = [];

  function rnd(seed) { var a = seed | 0; return function () { a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smooth(a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function canvasTex(w, h, draw, rep) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); if (rep !== false) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = 4; return t;
  }
  function srgb(t) { t.colorSpace = THREE.SRGBColorSpace; return t; }
  function lam(o) { return new THREE.MeshLambertMaterial(o); }

  // ---------- 形の道具 ----------
  // 箱(壁4枚+上)。uv はメートル/ust・vst(模様の1枚の大きさ)
  function bx(geo, cx, cy, z0, z1, w, d, rot, col, o) {
    o = o || {};
    var c = Math.cos(rot), s = Math.sin(rot), us = o.us || 3, vs = o.vs || 3, vb = o.vb === undefined ? z0 : o.vb;
    var k = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(function (q) { return [cx + q[0] * c - q[1] * s, cy + q[0] * s + q[1] * c]; });
    var len = [w, d, w, d], v0 = (z0 - vb) / vs, v1 = (z1 - vb) / vs, u = 0;
    for (var i = 0; i < 4; i++) {
      var a = k[i], b = k[(i + 1) % 4], L = len[i] / us;
      if (!o.skip || o.skip.indexOf(i) < 0) geo.quad(V(a[0], a[1], z0), V(b[0], b[1], z0), V(b[0], b[1], z1), V(a[0], a[1], z1), [u, v0], [u + L, v0], [u + L, v1], [u, v1], (o.cols && o.cols[i]) || col);
      u += L;
    }
    if (o.top !== false) (o.topGeo || geo).quad(V(k[0][0], k[0][1], z1), V(k[1][0], k[1][1], z1), V(k[2][0], k[2][1], z1), V(k[3][0], k[3][1], z1), [0, 0], [w / us, 0], [w / us, d / us], [0, d / us], o.topCol || col);
    if (o.bottom) geo.quad(V(k[3][0], k[3][1], z0), V(k[2][0], k[2][1], z0), V(k[1][0], k[1][1], z0), V(k[0][0], k[0][1], z0), [0, 0], [1, 0], [1, 1], [0, 1], o.botCol || col);
  }
  // 切妻屋根(棟は w の向き)
  function gable(geo, ends, cx, cy, z0, w, d, rh, rot, col, endCol, eave) {
    var e = eave === undefined ? 0.7 : eave, c = Math.cos(rot), s = Math.sin(rot);
    function P(u, v) { return [cx + u * c - v * s, cy + u * s + v * c]; }
    var a = P(-w / 2 - e, -d / 2 - e), b = P(w / 2 + e, -d / 2 - e), cc = P(w / 2 + e, d / 2 + e), dd = P(-w / 2 - e, d / 2 + e);
    var r1 = P(-w / 2 - e, 0), r2 = P(w / 2 + e, 0), top = z0 + rh, sl = Math.sqrt((d / 2 + e) * (d / 2 + e) + rh * rh) / 1.5, L = (w + 2 * e) / 1.5;
    geo.quad(V(a[0], a[1], z0 - 0.25), V(b[0], b[1], z0 - 0.25), V(r2[0], r2[1], top), V(r1[0], r1[1], top), [0, 0], [L, 0], [L, sl], [0, sl], col);
    geo.quad(V(cc[0], cc[1], z0 - 0.25), V(dd[0], dd[1], z0 - 0.25), V(r1[0], r1[1], top), V(r2[0], r2[1], top), [0, 0], [L, 0], [L, sl], [0, sl], col);
    // 下から見た軒の裏
    geo.quad(V(b[0], b[1], z0 - 0.26), V(a[0], a[1], z0 - 0.26), V(r1[0], r1[1], top - 0.15), V(r2[0], r2[1], top - 0.15), [0, 0], [1, 0], [1, 1], [0, 1], [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6]);
    geo.quad(V(dd[0], dd[1], z0 - 0.26), V(cc[0], cc[1], z0 - 0.26), V(r2[0], r2[1], top - 0.15), V(r1[0], r1[1], top - 0.15), [0, 0], [1, 0], [1, 1], [0, 1], [col[0] * 0.6, col[1] * 0.6, col[2] * 0.6]);
    if (ends) {
      var k0 = P(-w / 2, -d / 2), k1 = P(w / 2, -d / 2), k2 = P(w / 2, d / 2), k3 = P(-w / 2, d / 2), m1 = P(-w / 2, 0), m2 = P(w / 2, 0);
      var n1 = new THREE.Vector3(-c, 0, s), n2 = new THREE.Vector3(c, 0, -s);
      ends.tri(V(k3[0], k3[1], z0), V(k0[0], k0[1], z0), V(m1[0], m1[1], top - 0.3), n1, [0, 0], [1, 0], [0.5, 1], endCol);
      ends.tri(V(k1[0], k1[1], z0), V(k2[0], k2[1], z0), V(m2[0], m2[1], top - 0.3), n2, [0, 0], [1, 0], [0.5, 1], endCol);
    }
  }
  // 寄棟(四方に流れる屋根)
  function hip(geo, cx, cy, z0, w, d, rh, rot, col, eave) {
    var e = eave === undefined ? 0.7 : eave, c = Math.cos(rot), s = Math.sin(rot);
    function P(u, v) { return [cx + u * c - v * s, cy + u * s + v * c]; }
    var r = Math.max(0, (w - d) / 2), top = z0 + rh;
    var A = P(-w / 2 - e, -d / 2 - e), B = P(w / 2 + e, -d / 2 - e), C = P(w / 2 + e, d / 2 + e), D = P(-w / 2 - e, d / 2 + e), R1 = P(-r, 0), R2 = P(r, 0);
    var z = z0 - 0.25, sh = [col[0] * 0.92, col[1] * 0.92, col[2] * 0.92];
    geo.quad(V(A[0], A[1], z), V(B[0], B[1], z), V(R2[0], R2[1], top), V(R1[0], R1[1], top), [0, 0], [w / 1.5, 0], [w / 1.5, 2], [0, 2], col);
    geo.quad(V(C[0], C[1], z), V(D[0], D[1], z), V(R1[0], R1[1], top), V(R2[0], R2[1], top), [0, 0], [w / 1.5, 0], [w / 1.5, 2], [0, 2], col);
    var up = new THREE.Vector3(0, 1, 0);
    geo.tri(V(B[0], B[1], z), V(C[0], C[1], z), V(R2[0], R2[1], top), new THREE.Vector3().subVectors(V(C[0], C[1], z), V(B[0], B[1], z)).cross(new THREE.Vector3().subVectors(V(R2[0], R2[1], top), V(B[0], B[1], z))).normalize(), [0, 0], [d / 1.5, 0], [d / 3, 2], sh);
    geo.tri(V(D[0], D[1], z), V(A[0], A[1], z), V(R1[0], R1[1], top), new THREE.Vector3().subVectors(V(A[0], A[1], z), V(D[0], D[1], z)).cross(new THREE.Vector3().subVectors(V(R1[0], R1[1], top), V(D[0], D[1], z))).normalize(), [0, 0], [d / 1.5, 0], [d / 3, 2], sh);
    geo.quad(V(B[0], B[1], z - 0.01), V(A[0], A[1], z - 0.01), V(D[0], D[1], z - 0.01), V(C[0], C[1], z - 0.01), [0, 0], [1, 0], [1, 1], [0, 1], [col[0] * 0.5, col[1] * 0.5, col[2] * 0.5]);
  }
  // 平らな板(多角形・上向き)
  function slab(geo, pts, z, col, thick, side) {
    var n = pts.length, cx = 0, cy = 0;
    pts.forEach(function (p) { cx += p[0] / n; cy += p[1] / n; });
    for (var i = 0; i < n; i++) {
      var a = pts[i], b = pts[(i + 1) % n];
      geo.tri(V(cx, cy, z), V(a[0], a[1], z), V(b[0], b[1], z), new THREE.Vector3(0, 1, 0), [cx / 3, cy / 3], [a[0] / 3, a[1] / 3], [b[0] / 3, b[1] / 3], col);
      if (thick) {
        geo.tri(V(cx, cy, z - thick), V(b[0], b[1], z - thick), V(a[0], a[1], z - thick), new THREE.Vector3(0, -1, 0), [0, 0], [1, 0], [0, 1], side || col);
        geo.quad(V(a[0], a[1], z - thick), V(b[0], b[1], z - thick), V(b[0], b[1], z), V(a[0], a[1], z), [0, 0], [1, 0], [1, 1], [0, 1], side || col);
      }
    }
  }
  function ptSeg(px, py, ax, ay, bx_, by) {
    var vx = bx_ - ax, vy = by - ay, L2 = vx * vx + vy * vy || 1e-9, t = clamp(((px - ax) * vx + (py - ay) * vy) / L2, 0, 1);
    return [Math.hypot(px - ax - t * vx, py - ay - t * vy), t];
  }
  function inPoly(x, y, P) {
    var c = false;
    for (var i = 0, j = P.length - 1; i < P.length; j = i++) {
      if (((P[i][1] > y) !== (P[j][1] > y)) && (x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0])) c = !c;
    }
    return c;
  }
  function bbOf(pts, m) { var b = [1e9, 1e9, -1e9, -1e9]; pts.forEach(function (p) { b[0] = Math.min(b[0], p[0] - m); b[1] = Math.min(b[1], p[1] - m); b[2] = Math.max(b[2], p[0] + m); b[3] = Math.max(b[3], p[1] + m); }); return b; }
  // 歩ける面: 道(折れ線・幅・高さは長さにそって h0→h1、または高さの配列)
  function surfPath(pts, w, hs) {
    var acc = [0];
    for (var i = 1; i < pts.length; i++) acc.push(acc[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
    var total = acc[acc.length - 1] || 1;
    var hAt = typeof hs === 'number' ? function () { return hs; } : (hs.length === 2 && pts.length !== 2 ? function (s) { return lerp(hs[0], hs[1], s / total); } :
      function (s) { for (var k = 1; k < acc.length; k++) if (s <= acc[k] + 1e-6) return lerp(hs[k - 1], hs[k], (s - acc[k - 1]) / ((acc[k] - acc[k - 1]) || 1)); return hs[hs.length - 1]; });
    var sf = { bb: bbOf(pts, w / 2 + 0.5), h: function (x, y) {      // 重なった道(らせんなど)もあるので、当てはまる高さを全部返す
      var out = null;
      for (var i = 1; i < pts.length; i++) {
        var r = ptSeg(x, y, pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]);
        if (r[0] <= w / 2) { var hh = hAt(acc[i - 1] + r[1] * (acc[i] - acc[i - 1])); if (!out) out = [hh]; else if (out.every(function (q) { return Math.abs(q - hh) > 0.6; })) out.push(hh); }
      }
      return out;
    }, pts: pts, w: w, hAt: hAt, acc: acc };
    SURF.push(sf); return sf;
  }
  function surfPoly(pts, z) { var sf = { bb: bbOf(pts, 0.3), h: function (x, y) { return inPoly(x, y, pts) ? (typeof z === 'function' ? z(x, y) : z) : null; } }; SURF.push(sf); return sf; }
  function blockPoly(pts, z0, z1) { BLOCK.push({ bb: bbOf(pts, 0.3), z0: z0, z1: z1, f: function (x, y) { return inPoly(x, y, pts); } }); }
  function rectPts(cx, cy, w, d, rot) { var c = Math.cos(rot), s = Math.sin(rot); return [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(function (q) { return [cx + q[0] * c - q[1] * s, cy + q[0] * s + q[1] * c]; }); }
  // 道の板(見た目): 折れ線にそったリボン。手すりつき
  function ribbon(geo, sf, col, thick, rail, railCol) {
    var P = sf.pts, w = sf.w, n = P.length;
    for (var i = 1; i < n; i++) {
      var a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L * w / 2, ny = dx / L * w / 2;
      var steps = Math.max(1, Math.ceil(L / 2));
      for (var k = 0; k < steps; k++) {
        var t0 = k / steps, t1 = (k + 1) / steps, s0 = sf.acc[i - 1] + L * t0, s1 = sf.acc[i - 1] + L * t1, z0 = sf.hAt(s0), z1 = sf.hAt(s1);
        var p0 = [a[0] + dx * t0, a[1] + dy * t0], p1 = [a[0] + dx * t1, a[1] + dy * t1];
        geo.quad(V(p0[0] - nx, p0[1] - ny, z0), V(p1[0] - nx, p1[1] - ny, z1), V(p1[0] + nx, p1[1] + ny, z1), V(p0[0] + nx, p0[1] + ny, z0), [s0 / 3, 0], [s1 / 3, 0], [s1 / 3, w / 3], [s0 / 3, w / 3], col);
        if (thick) {
          var dk = [col[0] * 0.75, col[1] * 0.75, col[2] * 0.75];
          geo.quad(V(p0[0] + nx, p0[1] + ny, z0 - thick), V(p1[0] + nx, p1[1] + ny, z1 - thick), V(p1[0] - nx, p1[1] - ny, z1 - thick), V(p0[0] - nx, p0[1] - ny, z0 - thick), [0, 0], [1, 0], [1, 1], [0, 1], dk);
          geo.quad(V(p0[0] - nx, p0[1] - ny, z0 - thick), V(p1[0] - nx, p1[1] - ny, z1 - thick), V(p1[0] - nx, p1[1] - ny, z1), V(p0[0] - nx, p0[1] - ny, z0), [0, 0], [1, 0], [1, 1], [0, 1], dk);
          geo.quad(V(p1[0] + nx, p1[1] + ny, z1 - thick), V(p0[0] + nx, p0[1] + ny, z0 - thick), V(p0[0] + nx, p0[1] + ny, z0), V(p1[0] + nx, p1[1] + ny, z1), [0, 0], [1, 0], [1, 1], [0, 1], dk);
        }
        if (rail) {
          [-1, 1].forEach(function (sd) {
            if (rail === 'L' && sd > 0) return; if (rail === 'R' && sd < 0) return;
            var ox = nx * sd * 0.97, oy = ny * sd * 0.97;
            geo.quad(V(p0[0] + ox, p0[1] + oy, z0), V(p1[0] + ox, p1[1] + oy, z1), V(p1[0] + ox, p1[1] + oy, z1 + 1.05), V(p0[0] + ox, p0[1] + oy, z0 + 1.05), [0, 0], [1, 0], [1, 1], [0, 1], railCol || col);
            geo.quad(V(p1[0] + ox, p1[1] + oy, z1), V(p0[0] + ox, p0[1] + oy, z0), V(p0[0] + ox, p0[1] + oy, z0 + 1.05), V(p1[0] + ox, p1[1] + oy, z1 + 1.05), [0, 0], [1, 0], [1, 1], [0, 1], railCol || col);
          });
        }
      }
    }
  }
  function addMesh(geo, mat, shadow) { var m = geo.mesh(mat); if (shadow === false) { m.castShadow = false; } scene.add(m); return m; }
  function cornersZ(cx, cy, w, d, rot) {
    var k = rectPts(cx, cy, w, d, rot), lo = 1e9, hi = -1e9;
    k.concat([[cx, cy]]).forEach(function (p) { var z = hTerr(p[0], p[1]); lo = Math.min(lo, z); hi = Math.max(hi, z); });
    return [lo, hi];
  }

  // ---------- 模様 ----------
  var T = {};
  function makeTex() {
    // 京都の町家: 1枚 = 横 6m × 縦 6.4m(2階分)。下は格子、上は白い壁と虫籠窓
    T.kyo = srgb(canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = '#efe8d8'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#4a3324'; g.fillRect(0, h * 0.5, w, h * 0.5);
      g.fillStyle = '#2e2018'; for (var x = 4; x < w; x += 9) g.fillRect(x, h * 0.53, 4, h * 0.47);
      g.fillStyle = '#5a3d2a'; g.fillRect(0, h * 0.46, w, h * 0.05);
      g.fillStyle = '#3a2a20'; g.fillRect(w * 0.22, h * 0.18, w * 0.56, h * 0.16);
      g.fillStyle = '#efe8d8'; for (x = w * 0.24; x < w * 0.76; x += 12) g.fillRect(x, h * 0.18, 5, h * 0.16);
      g.fillStyle = '#4a3324'; g.fillRect(0, 0, w, 6);
    }));
    T.kyoE = canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffb860';
      for (var x = 4; x < w; x += 9) g.fillRect(x + 4, h * 0.56, 5, h * 0.4);
      g.fillRect(w * 0.24, h * 0.2, w * 0.52, h * 0.12);
    });
    // 地中海: 白い壁・小さな窓と青い木戸(1枚 3m × 3m)
    T.med = srgb(canvasTex(128, 128, function (g, w, h) {
      g.fillStyle = '#f6f3ec'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 300; i++) { g.fillStyle = 'rgba(200,190,170,' + (Math.random() * 0.12) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
      g.fillStyle = '#4f7a52'; g.fillRect(w * 0.26, h * 0.3, w * 0.12, h * 0.42); g.fillRect(w * 0.62, h * 0.3, w * 0.12, h * 0.42);   // 2026-11-30 アマルフィ風: 緑のよろい戸
      g.fillStyle = '#1d2f4a'; g.beginPath(); g.moveTo(w * 0.4, h * 0.72); g.lineTo(w * 0.4, h * 0.42); g.arc(w * 0.5, h * 0.42, w * 0.1, Math.PI, 0); g.lineTo(w * 0.6, h * 0.72); g.fill();
      g.fillStyle = '#ddd5c4'; g.fillRect(w * 0.33, h * 0.72, w * 0.34, h * 0.05);
    }));
    T.medE = canvasTex(128, 128, function (g, w, h) {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffc070';
      g.beginPath(); g.moveTo(w * 0.4, h * 0.72); g.lineTo(w * 0.4, h * 0.42); g.arc(w * 0.5, h * 0.42, w * 0.1, Math.PI, 0); g.lineTo(w * 0.6, h * 0.72); g.fill();
    });
    // パリ: 石の壁・背の高い窓・鉄の手すり(1枚 3m × 3.2m)
    T.par = srgb(canvasTex(128, 128, function (g, w, h) {
      g.fillStyle = '#e8dcc2'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#d6c8aa'; for (var y = 0; y < h; y += 16) g.fillRect(0, y, w, 1);
      g.fillStyle = '#3b4552'; g.fillRect(w * 0.3, h * 0.14, w * 0.4, h * 0.66);
      g.fillStyle = '#cfc2a6'; g.fillRect(w * 0.27, h * 0.1, w * 0.46, h * 0.05);
      g.strokeStyle = '#1e2228'; g.lineWidth = 3; g.beginPath(); g.moveTo(w * 0.28, h * 0.62); g.lineTo(w * 0.72, h * 0.62); g.stroke();
      for (var x = w * 0.3; x < w * 0.72; x += 6) { g.beginPath(); g.moveTo(x, h * 0.62); g.lineTo(x, h * 0.8); g.stroke(); }
    }));
    T.parE = canvasTex(128, 128, function (g, w, h) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); if (Math.random() < 1) { g.fillStyle = '#ffcf88'; g.fillRect(w * 0.31, h * 0.15, w * 0.38, h * 0.46); } });
    T.parShop = srgb(canvasTex(128, 128, function (g, w, h) {
      g.fillStyle = '#d9cdb2'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#2b3138'; g.fillRect(w * 0.08, h * 0.2, w * 0.84, h * 0.8);
      g.fillStyle = '#6b7f8c'; g.fillRect(w * 0.12, h * 0.26, w * 0.76, h * 0.5);
    }));
    T.parShopE = canvasTex(128, 128, function (g, w, h) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd9a0'; g.fillRect(w * 0.12, h * 0.26, w * 0.76, h * 0.5); });
    T.zinc = srgb(canvasTex(64, 64, function (g, w, h) { g.fillStyle = '#6f7a86'; g.fillRect(0, 0, w, h); g.fillStyle = '#5d6772'; for (var x = 0; x < w; x += 8) g.fillRect(x, 0, 1, h); }));
    T.kawara = srgb(canvasTex(64, 64, function (g, w, h) { g.fillStyle = '#4b5059'; g.fillRect(0, 0, w, h); g.fillStyle = '#3a3e45'; for (var x = 0; x < w; x += 8) g.fillRect(x, 0, 3, h); g.fillStyle = '#2f3238'; for (var y = 0; y < h; y += 16) g.fillRect(0, y, w, 2); }));
    // 石だたみ(1枚 = 2m)
    T.cobble = srgb(canvasTex(512, 512, function (g, w, h) {
      var r = rnd(5);
      g.fillStyle = '#8a7d6c'; g.fillRect(0, 0, w, h);
      var rowH = 30;
      for (var y = -rowH; y < h + rowH; y += rowH) {
        var x = -r() * 20;
        while (x < w + 30) {
          var sw = 24 + r() * 14, sh = rowH - 4 - r() * 4, cx = x + sw / 2, cy = y + rowH / 2 + (r() - 0.5) * 3;
          var base = 150 + r() * 38, warm = r() * 14;
          var col = 'rgb(' + (base + warm | 0) + ',' + (base + warm * 0.4 - 4 | 0) + ',' + (base - 14 - warm * 0.3 | 0) + ')';
          [-w, 0, w].forEach(function (ox) {
            [-h, 0, h].forEach(function (oy) {
              g.fillStyle = col; g.beginPath();
              for (var k = 0; k < 7; k++) { var a = k / 7 * Math.PI * 2, rr = 0.82 + r() * 0.18; var px = cx + ox + Math.cos(a) * sw / 2 * rr, py = cy + oy + Math.sin(a) * sh / 2 * rr; if (k) g.lineTo(px, py); else g.moveTo(px, py); }
              g.closePath(); g.fill();
              g.fillStyle = 'rgba(255,250,235,0.10)'; g.beginPath(); g.ellipse(cx + ox - sw * 0.08, cy + oy - sh * 0.12, sw * 0.28, sh * 0.2, 0, 0, Math.PI * 2); g.fill();
            });
          });
          x += sw + 2 + r() * 2;
        }
      }
    }));
    // テラコッタの床(タワーの階段・通路)
    T.terra = srgb(canvasTex(128, 128, function (g, w, h) {
      g.fillStyle = '#d9a184'; g.fillRect(0, 0, w, h); var r = rnd(9);
      for (var y = 0; y < h; y += 32) for (var x = 0; x < w; x += 32) { var c = r() * 18; g.fillStyle = 'rgb(' + (222 - c | 0) + ',' + (166 - c | 0) + ',' + (136 - c | 0) + ')'; g.fillRect(x + 1, y + 1, 30, 30); }
    }));
  }

  // ---------- 京都の坂 ----------
  function buildKyoto() {
    // 2026-11-26 夜5: 細かい京都は kyoto.js(町家・家の中・石段・五重塔・軽くするしくみ)。ここは もみじと大もみじだけ
    if (window.OBRA_kyoto) {
      try { KYOTO = OBRA_kyoto.build(HOST, { SURF: SURF, BLOCK: BLOCK, NIGHT: NIGHT, TICKS: TICKS, T: T, rnd: rnd, surfPath: surfPath, surfPoly: surfPoly, blockPoly: blockPoly, rectPts: rectPts, inPoly: inPoly }); } catch (e) { console.error(e); }
    }
    buildMomiji();
    buildBonsai();
  }
  // 太さの変わる幹・枝(点の列と太さの列)
  function tube(geo, pts, rads, col, seg) {
    seg = seg || 7;
    var rings = [];
    for (var i = 0; i < pts.length; i++) {
      var p = pts[i], q = pts[Math.min(i + 1, pts.length - 1)], o = pts[Math.max(i - 1, 0)];
      var d = new THREE.Vector3(q[0] - o[0], q[2] - o[2], -(q[1] - o[1])).normalize();
      var a = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
      var u = new THREE.Vector3().crossVectors(d, a).normalize(), v = new THREE.Vector3().crossVectors(d, u).normalize(), ring = [];
      for (var k = 0; k <= seg; k++) {
        var th = k / seg * Math.PI * 2, r = rads[i] * (1 + 0.08 * Math.sin(th * 3 + i));
        ring.push(new THREE.Vector3(p[0], p[2], -p[1]).addScaledVector(u, Math.cos(th) * r).addScaledVector(v, Math.sin(th) * r));
      }
      rings.push(ring);
    }
    for (i = 0; i < rings.length - 1; i++) for (k = 0; k < seg; k++) {
      var c1 = [col[0] * (0.85 + 0.15 * (k % 2)), col[1] * (0.85 + 0.15 * (k % 2)), col[2] * (0.85 + 0.15 * (k % 2))];
      geo.quad(rings[i][k], rings[i][k + 1], rings[i + 1][k + 1], rings[i + 1][k], [k / seg, i], [(k + 1) / seg, i], [(k + 1) / seg, i + 1], [k / seg, i + 1], c1);
    }
  }
  var MOMI = ['#c8261b', '#e03a1e', '#e8611c', '#f08a1a', '#f2b51e', '#d9301f', '#b51f25', '#f6c93a'];
  function leafCloud(list, cx, cy, cz, r, n, rr, pal, flat) {     // 葉のかたまり(小さな玉をたくさん)
    for (var i = 0; i < n; i++) {
      var a = rr() * Math.PI * 2, b = rr(), d = Math.sqrt(rr()) * r;
      list.push([cx + Math.cos(a) * d, cy + Math.sin(a) * d, cz + (rr() - 0.35) * r * (flat || 0.55) * (1 - d / r * 0.5), 0.55 + rr() * 0.6 * r / 3, pal[Math.floor(rr() * pal.length)]]);
    }
  }
  function leafMesh(list, size) {
    var fz = window.OBRA_kyotoFuzei, g = fz ? fz.leafGeo(THREE, fz.CELL.momiS) : new THREE.IcosahedronGeometry(size || 1, 0), m = fz ? fz.leafMat(THREE, true) : lam({ color: 0xffffff }), hk = fz ? (size || 1) * 1.45 : 1, im = new THREE.InstancedMesh(g, m, list.length), mm = new THREE.Matrix4(), cc = new THREE.Color(), q = new THREE.Quaternion(), e = new THREE.Euler();
    list.forEach(function (L, n) { if (fz) e.set((n % 7 - 3) * 0.12, n * 2.4, (n % 5 - 2) * 0.12); else e.set(n * 1.3, n * 0.7, n * 2.1); q.setFromEuler(e); mm.compose(new THREE.Vector3(L[0], L[2], -L[1]), q, new THREE.Vector3(L[3] * hk, L[3] * 0.8 * hk, L[3] * hk)); im.setMatrixAt(n, mm); cc.set(L[4]); im.setColorAt(n, cc); });
    im.instanceColor.needsUpdate = true; im.castShadow = true; im.receiveShadow = true; scene.add(im); return im;
  }
  // もみじ(京都の町じゅうに散らす)
  function buildMomiji() {
    var rr = rnd(77), trunks = new Geo(), leaves = [], fallen = [], L = [W.kyLane].concat(W.kySide || []);
    var houses = W.kyoto.map(function (h) { return rectPts(h[0], h[1], h[2] + 1.2, h[3] + 1.2, h[4]); });
    function nearLane(x, y) { var m = 1e9; L.forEach(function (P) { for (var i = 1; i < P.length; i++) m = Math.min(m, ptSeg(x, y, P[i - 1][0], P[i - 1][1], P[i][0], P[i][1])[0]); }); return m; }
    var placed = [], tries = 0;
    while (placed.length < 140 && tries++ < 6000) {
      var x = -360 + rr() * 470, y = 462 + rr() * 200;
      var dl = nearLane(x, y); if (dl < 4.4 || dl > 34) continue;
      if (Math.hypot(x + 124, y - 657) < 24) continue;
      if (houses.some(function (P) { return inPoly(x, y, P); })) continue;
      if (placed.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < 5.5; })) continue;
      if (Math.hypot(x + 108, y - 648) < 32) continue;
      placed.push([x, y]);
    }
    placed.forEach(function (p, n) {
      var x = p[0], y = p[1], z = hTerr(x, y), hgt = 4.5 + rr() * 3.5, lean = rr() * Math.PI * 2;
      var pal = n % 5 === 0 ? ['#f2b51e', '#f6c93a', '#e8a51c', '#f08a1a'] : (n % 3 === 0 ? ['#e8611c', '#f08a1a', '#d9301f', '#f2b51e'] : ['#c8261b', '#e03a1e', '#d9301f', '#b51f25', '#e8611c']);
      var tx = x + Math.cos(lean) * 0.8, ty = y + Math.sin(lean) * 0.8;
      tube(trunks, [[x, y, z - 0.3], [lerp(x, tx, 0.5), lerp(y, ty, 0.5), z + hgt * 0.45], [tx, ty, z + hgt * 0.75]], [0.32, 0.22, 0.12], hex('#4a3428'), 6);
      leafCloud(leaves, tx, ty, z + hgt * 0.8, 2.4 + rr() * 1.4, 26, rr, pal, 0.6);
      for (var f = 0; f < 10; f++) { var a = rr() * 6.28, d = rr() * 4; fallen.push([x + Math.cos(a) * d, y + Math.sin(a) * d, pal[Math.floor(rr() * pal.length)]]); }
    });
    addMesh(trunks, lam({ vertexColors: true }));
    leafMesh(leaves, 0.62);
    fallenMesh(fallen);
    placed.forEach(function (p) { BLOCK.push({ bb: [p[0] - 0.6, p[1] - 0.6, p[0] + 0.6, p[1] + 0.6], z0: -99, z1: 999, f: function (x, y) { return Math.hypot(x - p[0], y - p[1]) < 0.5; } }); });
  }
  function fallenMesh(list) {        // 落ち葉(地面に平たく)
    var g = new THREE.CircleGeometry(0.22, 5); g.rotateX(-Math.PI / 2);
    var im = new THREE.InstancedMesh(g, lam({ color: 0xffffff, side: THREE.DoubleSide }), list.length), mm = new THREE.Matrix4(), cc = new THREE.Color();
    list.forEach(function (L, n) { mm.makeRotationY(n * 1.7); mm.setPosition(L[0], hTerr(L[0], L[1]) + 0.1, -L[1]); im.setMatrixAt(n, mm); cc.set(L[2]); im.setColorAt(n, cc); });
    im.instanceColor.needsUpdate = true; im.receiveShadow = true; scene.add(im);
  }
  // 坂の上の大もみじ(盆栽の形に整えた大きな1本)
  function buildBonsai() {
    var bx0 = -96, by0 = 646, z = hTerr(bx0, by0), rr = rnd(2026), g = new Geo(), bark = hex('#5a4234'), leaves = [];
    // 苔むした石の鉢(低い丸い石垣)と白い玉砂利
    var pot = new THREE.Mesh(new THREE.CylinderGeometry(9.5, 10.2, 1.4, 40), lam({ color: 0x8c877c })); pot.position.set(bx0, z + 0.5, -by0); pot.castShadow = pot.receiveShadow = true; scene.add(pot);
    var moss = new THREE.Mesh(new THREE.CylinderGeometry(9.0, 9.0, 0.2, 40), lam({ color: 0x5d7a3a })); moss.position.set(bx0, z + 1.25, -by0); moss.receiveShadow = true; scene.add(moss);
    var sand = new THREE.Mesh(new THREE.RingGeometry(10.2, 15, 48), lam({ color: 0xe8e2d4 })); sand.rotation.x = -Math.PI / 2; sand.position.set(bx0, z + 0.09, -by0); sand.receiveShadow = true; scene.add(sand);
    BLOCK.push({ bb: [bx0 - 10.4, by0 - 10.4, bx0 + 10.4, by0 + 10.4], z0: -99, z1: 999, f: function (x, y) { return Math.hypot(x - bx0, y - by0) < 10.4; } });
    var z1 = z + 1.3;
    // 幹: 根元は太く、S の字にくねって 左へ傾き、てっぺんで戻る(盆栽の「模様木」)
    var trunk = [[bx0, by0, z1 - 0.6], [bx0 + 0.6, by0 - 0.3, z1 + 1.2], [bx0 + 1.8, by0 - 0.6, z1 + 3.0], [bx0 + 1.4, by0 + 0.2, z1 + 5.0], [bx0 - 0.4, by0 + 0.8, z1 + 6.6], [bx0 - 1.6, by0 + 0.4, z1 + 8.4], [bx0 - 1.0, by0 - 0.4, z1 + 10.2], [bx0 + 0.3, by0 - 0.2, z1 + 11.8], [bx0 + 0.6, by0 + 0.3, z1 + 13.0]];
    tube(g, trunk, [1.55, 1.25, 1.05, 0.9, 0.78, 0.66, 0.52, 0.38, 0.22], bark, 10);
    // 根張り(地面をつかむ太い根)
    for (var k = 0; k < 7; k++) { var a = k / 7 * Math.PI * 2 + 0.3; tube(g, [[bx0 + Math.cos(a) * 0.6, by0 + Math.sin(a) * 0.6, z1 + 0.4], [bx0 + Math.cos(a) * 2.2, by0 + Math.sin(a) * 2.2, z1 - 0.1], [bx0 + Math.cos(a) * 3.6, by0 + Math.sin(a) * 3.6, z1 - 0.3]], [0.55, 0.32, 0.12], bark, 6); }
    // 枝: 段ごとに横へ大きく広がる(下の段ほど長い)。先に雲のような葉の皿
    var tiers = [
      { at: 2, ang: -0.4, len: 8.6, up: 0.6 }, { at: 3, ang: 2.5, len: 7.8, up: 0.9 }, { at: 4, ang: 0.9, len: 6.8, up: 0.7 },
      { at: 5, ang: -2.2, len: 6.2, up: 0.9 }, { at: 6, ang: 1.9, len: 5.0, up: 0.8 }, { at: 6, ang: -0.9, len: 4.6, up: 1.0 }, { at: 7, ang: 3.2, len: 3.6, up: 0.9 }];
    var PALS = [['#b51f25', '#c8261b', '#d9301f', '#e03a1e'], ['#d9301f', '#e8611c', '#e03a1e', '#f08a1a'], ['#e8611c', '#f08a1a', '#f2b51e', '#e03a1e'], ['#f2b51e', '#f6c93a', '#f08a1a', '#e8a51c']];
    tiers.forEach(function (t, i) {
      var b = trunk[t.at], ex = b[0] + Math.cos(t.ang) * t.len, ey = b[1] + Math.sin(t.ang) * t.len, ez = b[2] + t.up;
      var mx = lerp(b[0], ex, 0.5) + Math.cos(t.ang + 1.4) * 0.8, my = lerp(b[1], ey, 0.5) + Math.sin(t.ang + 1.4) * 0.8;
      tube(g, [[b[0], b[1], b[2]], [mx, my, b[2] + t.up * 0.2 - 0.3], [ex, ey, ez]], [0.5 - i * 0.04, 0.32 - i * 0.03, 0.12], bark, 7);
      // 小枝を2本(皿を広げる)
      [-0.7, 0.7].forEach(function (da) { tube(g, [[mx, my, b[2] + t.up * 0.2 - 0.3], [mx + Math.cos(t.ang + da) * t.len * 0.4, my + Math.sin(t.ang + da) * t.len * 0.4, ez - 0.2]], [0.16, 0.07], bark, 5); });
      // 葉の皿: 上は平らで ふっくら、下は少しすぼむ。下の段は赤、上へ行くほど橙と黄色
      var pal = PALS[Math.min(3, Math.floor(i / 2))], pr = 2.6 + t.len * 0.32;
      leafCloud(leaves, ex - Math.cos(t.ang) * t.len * 0.25, ey - Math.sin(t.ang) * t.len * 0.25, ez + 0.5, pr, 120, rr, pal, 0.32);
      leafCloud(leaves, ex, ey, ez + 0.3, pr * 0.8, 70, rr, pal, 0.3);
    });
    // てっぺんの冠(丸い頭)
    leafCloud(leaves, bx0 + 0.6, by0 + 0.3, z1 + 13.4, 3.2, 150, rr, ['#f6c93a', '#f2b51e', '#f08a1a', '#e8611c'], 0.5);
    addMesh(g, lam({ vertexColors: true }));
    leafMesh(leaves, 0.42);
    // 足もとに散る落ち葉と、灯籠2つ
    var fallen = [];
    for (var f = 0; f < 600; f++) { var a2 = rr() * 6.28, d = 10.4 + rr() * 9; fallen.push([bx0 + Math.cos(a2) * d, by0 + Math.sin(a2) * d, MOMI[Math.floor(rr() * MOMI.length)]]); }
    fallenMesh(fallen);
    var stone = lam({ color: 0x9a948a });
    [[bx0 + 13, by0 - 6], [bx0 - 12, by0 - 8]].forEach(function (q) {
      var zz = hTerr(q[0], q[1]);
      [[0.5, 1.4, 0.7], [1.3, 0.3, 1.55], [0.75, 0.9, 2.15], [1.5, 0.35, 2.75]].forEach(function (s, i) {
        var m = new THREE.Mesh(i === 3 ? new THREE.ConeGeometry(s[0], 0.9, 6) : new THREE.CylinderGeometry(s[0] * 0.8, s[0], s[1], 6), stone); m.position.set(q[0], zz + s[2], -q[1]); m.castShadow = true; scene.add(m);
      });
      var lt = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.6, 0.7), lam({ color: 0xffd28a, emissive: 0xffb050, emissiveIntensity: 0 })); lt.position.set(q[0], zz + 2.15, -q[1]); scene.add(lt); NIGHT.push([lt.material, 1.4]);
    });
  }
  // 地面にそった石だたみの帯
  function cobbleAlong(paths, w) {
    var g = new Geo(), col = [1, 1, 1];
    paths.forEach(function (P) {
      for (var i = 1; i < P.length; i++) {
        var a = P[i - 1], b = P[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * w / 2, ny = dx / L * w / 2, n = Math.ceil(L / 3), acc = 0;
        for (var k = 0; k < n; k++) {
          var t0 = k / n, t1 = (k + 1) / n, p0 = [a[0] + dx * t0, a[1] + dy * t0], p1 = [a[0] + dx * t1, a[1] + dy * t1];
          var q = [[p0[0] - nx, p0[1] - ny], [p1[0] - nx, p1[1] - ny], [p1[0] + nx, p1[1] + ny], [p0[0] + nx, p0[1] + ny]];
          g.quad(V(q[0][0], q[0][1], hTerr(q[0][0], q[0][1]) + 0.07), V(q[1][0], q[1][1], hTerr(q[1][0], q[1][1]) + 0.07), V(q[2][0], q[2][1], hTerr(q[2][0], q[2][1]) + 0.07), V(q[3][0], q[3][1], hTerr(q[3][0], q[3][1]) + 0.07),
            [q[0][0] / 3, q[0][1] / 3], [q[1][0] / 3, q[1][1] / 3], [q[2][0] / 3, q[2][1] / 3], [q[3][0] / 3, q[3][1] / 3], col);
        }
      }
    });
    var m = g.mesh(lam({ map: T.cobble, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2 })); m.castShadow = false; scene.add(m);
  }

  // ---------- 地中海の坂の町 ----------
  function buildMed() {
    // 2026-11-30 作り直し: 地中海の町は med.js(ポジターノのような 段々の家並み)。無いときだけ 下の古い形
    if (window.OBRA_med) { OBRA_med.build(HOST, { BLOCK: BLOCK, NIGHT: NIGHT, T: T, rnd: rnd, bx: bx, rectPts: rectPts, inPoly: inPoly, blockPoly: blockPoly, canvasTex: canvasTex, srgb: srgb, addMesh: addMesh }); return; }
    var C = W.medc;
    // 町じゅう石だたみ(地面にそった1枚の面)
    var g = new Geo(), col = [1, 1, 1], RX = 222, RY = 182, st = 3;
    function inside(x, y) { return Math.pow((x - C[0]) / RX, 2) + Math.pow((y - C[1]) / RY, 2) < 1 && hTerr(x, y) > 1.4; }
    for (var x = C[0] - RX; x < C[0] + RX; x += st) for (var y = C[1] - RY; y < C[1] + RY; y += st) {
      if (!inside(x + st / 2, y + st / 2)) continue;
      var z = [hTerr(x, y), hTerr(x + st, y), hTerr(x + st, y + st), hTerr(x, y + st)];
      g.quad(V(x, y, z[0] + 0.06), V(x + st, y, z[1] + 0.06), V(x + st, y + st, z[2] + 0.06), V(x, y + st, z[3] + 0.06), [x / 3, y / 3], [(x + st) / 3, y / 3], [(x + st) / 3, (y + st) / 3], [x / 3, (y + st) / 3], col);
    }
    var cm = g.mesh(lam({ map: T.cobble, vertexColors: true, color: 0xf2e8da, polygonOffset: true, polygonOffsetFactor: -2 })); cm.castShadow = false; scene.add(cm);
    var wallM = lam({ map: T.med, vertexColors: true, emissive: 0xffc070, emissiveMap: T.medE, emissiveIntensity: 0 }); NIGHT.push([wallM, 1.0]);
    var plainM = lam({ vertexColors: true }), walls = new Geo(), plain = new Geo();
    // 2026-11-30 ノブさん「色と鮮やかさとバランス」→ 白一色から アマルフィ海岸(ポジターノ)のような パステルの家並みに
    var TINT = [hex('#f2b98a'), hex('#f5d27a'), hex('#eb9f8a'), hex('#f6c6c0'), hex('#fbeedd'), hex('#e7a86e')];
    var domes = [];
    W.med.forEach(function (h) {
      var x = h[0], y = h[1], w = h[2], d = h[3], fl = h[4], rot = h[5], k = h[6];
      var zz = cornersZ(x, y, w, d, rot), z = zz[1], hh = 3 * fl, tint = TINT[k];
      bx(walls, x, y, zz[0] - 1.5, z, w, d, rot, [tint[0] * 0.94, tint[1] * 0.94, tint[2] * 0.92], { top: false, vs: 3, vb: z - 30 });     // 坂の下がわの白い土台
      bx(walls, x, y, z, z + hh, w, d, rot, tint, { vs: 3, vb: z, topCol: hex('#e9e2d4') });
      bx(plain, x, y, z + hh, z + hh + 0.6, w, d, rot, hex('#f4f0e8'), { top: false });                                             // 屋上の手すり壁
      if (k === 5 && fl >= 2) domes.push([x, y, z + hh, Math.min(w, d) * 0.36]);
      if (k === 2) {   // 屋上の小さな塔屋(階段室)
        bx(walls, x + w * 0.2, y, z + hh, z + hh + 2.6, 2.4, 2.4, rot, tint, { vs: 3, vb: z });
      }
    });
    addMesh(walls, wallM); addMesh(plain, plainM);
    var majo = srgb(canvasTex(256, 128, function (g, w, h) {      // マヨルカ焼きのタイルの丸屋根(黄・緑・青のジグザグ)
      var C = ['#e8b830', '#2f8a5a', '#2a62b8', '#e8b830', '#f2ecd8'];
      for (var y = 0; y < h; y += 16) for (var x = 0; x < w; x += 16) { g.fillStyle = C[((x / 16) + (y / 16) * 2) % 4]; g.beginPath(); g.moveTo(x, y + 16); g.lineTo(x + 8, y); g.lineTo(x + 16, y + 16); g.fill(); g.fillStyle = C[((x / 16) + (y / 16) * 2 + 1) % 4]; g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 16, y + 16); g.lineTo(x + 24, y); g.fill(); }
    }));
    majo.wrapS = majo.wrapT = THREE.RepeatWrapping; majo.repeat.set(3, 1);
    var blue = new THREE.MeshPhongMaterial({ map: majo, shininess: 60, specular: 0x554433 }), dg = new THREE.SphereGeometry(1, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2);
    var di = new THREE.InstancedMesh(dg, blue, domes.length + 1), mm = new THREE.Matrix4();
    domes.forEach(function (q, n) { mm.makeScale(q[3], q[3], q[3]); mm.setPosition(q[0], q[2], -q[1]); di.setMatrixAt(n, mm); });
    // てっぺんの白い教会と青い丸屋根
    var tz = hTerr(C[0], C[1]), white = lam({ color: 0xf7f4ee });
    var ch = new THREE.Mesh(new THREE.BoxGeometry(14, 9, 18), white); ch.position.set(C[0], tz + 4.5, -C[1] - 4); ch.castShadow = true; scene.add(ch);
    var drum = new THREE.Mesh(new THREE.CylinderGeometry(4.6, 4.6, 3, 24), white); drum.position.set(C[0], tz + 10.5, -C[1] - 4); scene.add(drum);
    mm.makeScale(5, 5.6, 5); mm.setPosition(C[0], tz + 12, -C[1] - 4); di.setMatrixAt(domes.length, mm); di.castShadow = true; scene.add(di);
    var bell = new THREE.Mesh(new THREE.BoxGeometry(4, 16, 4), white); bell.position.set(C[0] + 9, tz + 8, -C[1] + 4); bell.castShadow = true; scene.add(bell);
    var bc = new THREE.Mesh(new THREE.SphereGeometry(2.2, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), blue); bc.position.set(C[0] + 9, tz + 16, -C[1] + 4); scene.add(bc);
    blockPoly(rectPts(C[0], C[1] + 4, 15, 19, 0), -99, 999); blockPoly(rectPts(C[0] + 9, C[1] - 4, 4.6, 4.6, 0), -99, 999);
    // ブーゲンビリア(ピンクの花)を壁ぎわに少し
    var rr = rnd(21), fl = [], fm = lam({ color: 0xd8418c });
    W.med.forEach(function (h) { if (rr() < 0.3) fl.push([h[0] + (rr() - 0.5) * h[2], h[1] + (rr() - 0.5) * h[3], cornersZ(h[0], h[1], h[2], h[3], h[5])[1] + 3 * h[4] + 0.5]); });
    var fi = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1.3, 0), fm, fl.length);
    fl.forEach(function (q, n) { mm.makeScale(1.2, 0.8, 1.2); mm.setPosition(q[0], q[2], -q[1]); fi.setMatrixAt(n, mm); });
    scene.add(fi);
  }

  // ---------- パリの大通り ----------
  function buildParis() {
    var facM = lam({ map: T.par, vertexColors: true, emissive: 0xffcf88, emissiveMap: T.parE, emissiveIntensity: 0 }); NIGHT.push([facM, 0.9]);
    var shopM = lam({ map: T.parShop, vertexColors: true, emissive: 0xffd9a0, emissiveMap: T.parShopE, emissiveIntensity: 0 }); NIGHT.push([shopM, 1.0]);
    var zincM = lam({ map: T.zinc, vertexColors: true }), plainM = lam({ vertexColors: true });
    var fac = new Geo(), shop = new Geo(), zinc = new Geo(), plain = new Geo();
    var AW = [hex('#9c2a2a'), hex('#2c4a3a'), hex('#3b4a6b'), hex('#9c2a2a')];
    W.paris.forEach(function (p) {
      var x = p[0], y = p[1], w = p[2], d = p[3], side = p[4], fl = p[5], k = p[6];
      var zz = cornersZ(x, y, w, d, 0), z = zz[0] + 0.1, gh = 4.4, hh = gh + 3.2 * (fl - 1);
      bx(plain, x, y, zz[0] - 2, z, w, d, 0, hex('#cbbfa4'), { top: false });
      bx(shop, x, y, z, z + gh, w, d, 0, [1, 1, 1], { us: 4, vs: gh, vb: z, top: false });
      bx(fac, x, y, z + gh, z + hh, w, d, 0, [1, 1, 1], { us: 3, vs: 3.2, vb: z + gh, top: false });
      bx(plain, x, y, z + gh + 3.2 - 0.25, z + gh + 3.2 + 0.05, w + 0.6, d + 0.6, 0, hex('#2a2d33'), { top: true });       // 2階の長い手すり
      bx(plain, x, y, z + gh + 3.2 * 4 - 0.25, z + gh + 3.2 * 4 + 0.05, w + 0.6, d + 0.6, 0, hex('#2a2d33'), { top: true }); // 5階の長い手すり
      bx(plain, x, y, z + hh, z + hh + 0.5, w + 0.5, d + 0.5, 0, hex('#d9cdb2'), { top: false });                         // 軒の飾り
      // マンサード屋根(急な灰色の屋根)と屋根窓・煙突
      var mz = z + hh + 0.5, mh = 4.2, inset = 2.2, c = [1, 1, 1];
      var k0 = rectPts(x, y, w + 0.4, d + 0.4, 0), k1 = rectPts(x, y, w - 2 * inset, d - 2 * inset, 0);
      for (var i = 0; i < 4; i++) { var a = k0[i], b = k0[(i + 1) % 4], a1 = k1[i], b1 = k1[(i + 1) % 4]; zinc.quad(V(a[0], a[1], mz), V(b[0], b[1], mz), V(b1[0], b1[1], mz + mh), V(a1[0], a1[1], mz + mh), [0, 0], [3, 0], [3, 2], [0, 2], c); }
      slab(zinc, k1, mz + mh, hex('#8a939c'));
      var fy = y - side * (d / 2 - 0.4);
      for (var dx = -w / 2 + 2; dx < w / 2 - 1.5; dx += 3) bx(plain, x + dx, fy + side * 0.6, mz + 1, mz + 2.8, 1.2, 1.2, 0, hex('#e2d6bc'));
      for (var cx2 = -w / 2 + 3; cx2 < w / 2; cx2 += 7) bx(plain, x + cx2, y + side * 2, mz + mh, mz + mh + 2.4, 1.6, 0.8, 0, hex('#b9744f'));
      // 1階の日よけ(カフェ)
      if (k !== 3) bx(plain, x, y - side * (d / 2 + 1.2), z + 3.0, z + 3.25, w - 1, 2.4, 0, AW[k]);
      blockPoly(rectPts(x, y, w + 0.6, d + 0.6, 0), -99, 999);
    });
    addMesh(fac, facM); addMesh(shop, shopM); addMesh(zinc, zincM); addMesh(plain, plainM);
    // 大通りの石だたみと、東のはしの門(凱旋門のような門)
    cobbleAlong([[[-830, 420], [-560, 420]]], 30);
    var ax = -545, ay = 420, az = hTerr(ax, ay), arch = new Geo(), cream = hex('#e9dfc8');
    [-1, 1].forEach(function (sd) { bx(arch, ax, ay + sd * 8.5, az, az + 26, 12, 7, 0, cream); });
    bx(arch, ax, ay, az + 18, az + 32, 12, 24, 0, cream);
    addMesh(arch, plainM);
    blockPoly(rectPts(ax, ay + 8.5, 12.4, 7.4, 0), -99, 999); blockPoly(rectPts(ax, ay - 8.5, 12.4, 7.4, 0), -99, 999);
    // 黒い街灯
    var lm = lam({ color: 0x1d2024 }), lp = [];
    for (var lx = -795; lx < -570; lx += 18) { lp.push([lx, 404]); lp.push([lx + 9, 436]); }
    var li = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.12, 0.18, 4.6, 6), lm, lp.length), mm = new THREE.Matrix4();
    lp.forEach(function (q, n) { mm.makeTranslation(q[0], hTerr(q[0], q[1]) + 2.3, -q[1]); li.setMatrixAt(n, mm); });
    scene.add(li);
    var gm = lam({ color: 0xfff0c8, emissive: 0xffd080, emissiveIntensity: 0 }); NIGHT.push([gm, 1.6]);
    var gi = new THREE.InstancedMesh(new THREE.SphereGeometry(0.4, 8, 6), gm, lp.length);
    lp.forEach(function (q, n) { mm.makeTranslation(q[0], hTerr(q[0], q[1]) + 4.8, -q[1]); gi.setMatrixAt(n, mm); });
    scene.add(gi);
  }

  // ---------- プラサ・マヨールの2階(2026-11-26 ノブさん「2階に上がれる階段をいくつか。2階にも通路があって、お店にも入れる。上へは中の階段で」) ----------
  function buildMayor2F() {
    var M = W.mayor, cx = M.x, cy = M.y, z0 = hTerr(cx, cy), AH = 6.6, FZ = z0 + AH, CH = 3.6, wt = M.wall;
    var hi = [M.iw / 2, M.ih / 2], ha = [hi[0] + M.arc, hi[1] + M.arc], ho = [M.ow / 2, M.oh / 2];
    var SIDES = [{ k: 'N', n: [0, 1], L: M.iw, hi: hi[1], ha: ha[1], ho: ho[1] }, { k: 'S', n: [0, -1], L: M.iw, hi: hi[1], ha: ha[1], ho: ho[1] }, { k: 'E', n: [1, 0], L: M.ih, hi: hi[0], ha: ha[0], ho: ho[0] }];
    function pt(sd, d, u) { var t = [-sd.n[1], sd.n[0]]; return [cx + sd.n[0] * d + t[0] * u, cy + sd.n[1] * d + t[1] * u]; }
    function rectSU(sd, d0, d1, u0, u1) { return [pt(sd, d0, u0), pt(sd, d0, u1), pt(sd, d1, u1), pt(sd, d1, u0)]; }
    function wallSU(geo, sd, d, u0, u1, za, zb, col) { var a = pt(sd, d, u0), b = pt(sd, d, u1); geo.quad(V(a[0], a[1], za), V(b[0], b[1], za), V(b[0], b[1], zb), V(a[0], a[1], zb), [u0 / 3, za / 3], [u1 / 3, za / 3], [u1 / 3, zb / 3], [u0 / 3, zb / 3], col); }
    function wallDU(geo, sd, u, d0, d1, za, zb, col) { var a = pt(sd, d0, u), b = pt(sd, d1, u); geo.quad(V(a[0], a[1], za), V(b[0], b[1], za), V(b[0], b[1], zb), V(a[0], a[1], zb), [d0 / 3, za / 3], [d1 / 3, za / 3], [d1 / 3, zb / 3], [d0 / 3, zb / 3], col); }
    var inM = lam({ vertexColors: true, side: THREE.DoubleSide, emissive: 0x3a2c1c, emissiveIntensity: 1 });
    var g = new Geo(), fur = new Geo(), winG = new Geo(), plaster = hex('#f3ead8'), floorC = hex('#c98a62'), ceilC = hex('#f8f2e6'), wood = hex('#8a5e3c');
    var STAIRS = [{ s: 0, u: -21 }, { s: 0, u: 21 }, { s: 1, u: -21 }, { s: 1, u: 21 }, { s: 2, u: -18 }];
    var KINDS = ['カフェ', '本屋', '帽子屋', '花屋', 'パン屋', '雑貨', '画廊', '時計屋', 'タイルの店', '香水', '服の店', 'お茶', 'レコード', '文房具', '陶器', 'ワインの店'];
    var signs = [], kn = 0;
    SIDES.forEach(function (sd, si) {
      var U = sd.L / 2 + M.arc, d0 = sd.hi + wt + 0.1, d1 = sd.ha - 0.25;
      // 2階の廊下(アーチの通路の上・広場がわに窓)
      surfPoly(rectSU(sd, d0, d1, -U, U), FZ);
      slab(g, rectSU(sd, d0, d1, -U, U), FZ, floorC);
      var cr = rectSU(sd, d0 - 0.1, sd.ha, -U, U); slab(g, cr.slice().reverse(), FZ + CH, ceilC);
      for (var u = -U; u < U - 0.01; u += 3) {
        wallSU(g, sd, d0 - 0.1, u, u + 3, FZ, FZ + CH, plaster);
        if (Math.round((u + U) / 3) % 2 === 1) wallSU(winG, sd, d0 - 0.05, u + 0.6, u + 2.4, FZ + 0.9, FZ + 3.0, [1, 1, 1]);     // 広場を見下ろす窓
      }
      wallDU(g, sd, -U, d0, sd.ha, FZ, FZ + CH, plaster); wallDU(g, sd, U, d0, sd.ha, FZ, FZ + CH, plaster);
      // 奥のお店(6m ごと)と、階段の部屋
      for (var uc = -U + 3; uc < U - 2.9; uc += 6) {
        var stair = null; STAIRS.forEach(function (st) { if (st.s === si && Math.abs(st.u - uc) < 3.01) stair = st; });
        var r0 = sd.ha + 0.25, r1 = sd.ho - wt - 0.2, ua = uc - 2.75, ub = uc + 2.75;
        // 廊下と部屋のあいだの壁(入口 2m をあける)
        var dl = stair ? uc + 0.4 : uc - 1.0, dr = stair ? uc + 2.6 : uc + 1.0;
        wallSU(g, sd, sd.ha, uc - 3, dl, FZ, FZ + CH, plaster); wallSU(g, sd, sd.ha, dr, uc + 3, FZ, FZ + CH, plaster); wallSU(g, sd, sd.ha, dl, dr, FZ + 2.5, FZ + CH, plaster);
        surfPoly(rectSU(sd, sd.ha - 0.4, sd.ha + 0.4, dl + 0.15, dr - 0.15), FZ);
        wallDU(g, sd, uc - 3, sd.ha, r1 + 0.2, stair ? z0 : FZ, FZ + CH, plaster); wallDU(g, sd, uc + 3, sd.ha, r1 + 0.2, stair ? z0 : FZ, FZ + CH, plaster);
        wallSU(g, sd, r1 + 0.2, uc - 3, uc + 3, stair ? z0 : FZ, FZ + CH, plaster);
        wallSU(winG, sd, r1 + 0.15, uc - 1.2, uc + 1.2, FZ + 0.9, FZ + 3.0, [1, 1, 1]);
        slab(g, rectSU(sd, sd.ha, r1 + 0.2, uc - 3, uc + 3).reverse(), FZ + CH, ceilC);
        if (!stair) {
          // 入れるお店: 床・カウンター・奥の棚・小さなテーブル・入口の上の看板
          surfPoly(rectSU(sd, r0, r1, ua, ub), FZ); slab(g, rectSU(sd, r0, r1, ua, ub), FZ, kn % 2 ? hex('#b98a5e') : hex('#d8c4a4'));
          var cc = pt(sd, r1 - 3.2, uc), ang = Math.atan2(sd.n[1], sd.n[0]) + Math.PI / 2;
          bx(fur, cc[0], cc[1], FZ, FZ + 1.05, 3.6, 0.8, ang, wood, { topCol: hex('#e8dcc4') });
          var sh = pt(sd, r1 - 0.45, uc); bx(fur, sh[0], sh[1], FZ, FZ + 2.6, 4.6, 0.6, ang, hex('#6a4a32'));
          var tb = pt(sd, r0 + 3.2, uc + 1.2); bx(fur, tb[0], tb[1], FZ, FZ + 0.75, 1.1, 1.1, 0, hex('#efe6d6'));
          blockPoly(rectPts(cc[0], cc[1], 3.8, 1.0, ang), FZ - 0.5, FZ + 2);
          var sg = pt(sd, sd.ha - 0.06, uc); signs.push([sg[0], sg[1], FZ + 2.95, Math.atan2(-sd.n[1], -sd.n[0]), KINDS[kn % KINDS.length] + ' ' + ['ソル', 'ルナ', 'マル', 'アルバ', 'ノチェ', 'シエロ', 'ブリサ', 'ロサ'][kn % 8]]);
          kn++;
        } else {
          // 中の階段: 1階のアーチの通路 → 片がわを上る → 奥でおり返し → もう片がわの通路で 2階の廊下へ
          var su = uc - 1.5, wu = uc + 1.5, top = r1 - 2.6;
          var sf = surfPath([pt(sd, sd.ha - 1.2, su), pt(sd, top, su)], 2.6, [z0, FZ]);
          var nstep = 22;
          for (var k = 0; k < nstep; k++) { var t0 = k / nstep, dd = lerp(sd.ha - 0.2, top, t0), p0 = pt(sd, dd + (top - sd.ha) / nstep / 2, su); bx(g, p0[0], p0[1], z0, z0 + AH * (k + 1) / nstep, 2.6, (top - sd.ha) / nstep + 0.02, Math.atan2(sd.n[1], sd.n[0]) + Math.PI / 2, k % 2 ? hex('#d9b89a') : hex('#cfae90')); }
          surfPoly(rectSU(sd, top - 0.3, r1, uc - 2.8, uc + 2.8), FZ); slab(g, rectSU(sd, top - 0.3, r1, uc - 2.8, uc + 2.8), FZ, floorC, 0.3);
          surfPath([pt(sd, top, wu), pt(sd, sd.ha + 0.1, wu)], 2.6, FZ); slab(g, rectSU(sd, sd.ha, top, uc, uc + 2.8), FZ, floorC, 0.3);
          wallDU(fur, sd, uc - 0.05, sd.ha, top - 0.3, FZ, FZ + 1.05, hex('#e8dcc4'));    // 吹き抜けの手すり
          wallDU(g, sd, uc - 3, sd.ha, r1, z0, FZ, plaster);
          // 1階の入口(アーチの通路から)と看板
          var dp = pt(sd, sd.ha - 0.05, su); bx(fur, dp[0], dp[1], z0, z0 + 2.7, 2.4, 0.12, Math.atan2(sd.n[1], sd.n[0]) + Math.PI / 2, hex('#2e2018'));
          surfPoly(rectSU(sd, sd.ha - 2.0, sd.ha + 0.5, su - 1.2, su + 1.2), z0);
          var sp2 = pt(sd, sd.ha - 0.12, su); signs.push([sp2[0], sp2[1], z0 + 3.2, Math.atan2(-sd.n[1], -sd.n[0]), '↑ 2階へ(お店・廊下)']);
          slab(g, rectSU(sd, sd.ha, r1 + 0.2, uc - 3, uc + 3), z0 + 0.02, hex('#bfa888'));
        }
      }
    });
    var m1 = g.mesh(inM); m1.castShadow = false; scene.add(m1);
    var m2 = fur.mesh(lam({ vertexColors: true, emissive: 0x2a1e12, emissiveIntensity: 1 })); scene.add(m2);
    var wM = lam({ vertexColors: true, color: 0xcfe6f2, emissive: 0x9fc8e0, emissiveIntensity: 0.5 }); NIGHT.push([wM, 0.2]);
    var m3 = winG.mesh(wM); m3.castShadow = false; scene.add(m3);
    signs.forEach(function (sg) {
      var tex = srgb(canvasTex(256, 64, function (gg, w, h) {
        gg.fillStyle = '#2f5fa8'; gg.fillRect(0, 0, w, h); gg.strokeStyle = '#f4efe6'; gg.lineWidth = 4; gg.strokeRect(4, 4, w - 8, h - 8);
        gg.fillStyle = '#f4efe6'; gg.textAlign = 'center'; gg.textBaseline = 'middle'; gg.font = 'bold 24px "Hiragino Sans", sans-serif'; gg.fillText(sg[4], w / 2, h / 2 + 1);
      }, false));
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 0.6), new THREE.MeshBasicMaterial({ map: tex }));
      pl.position.set(sg[0], sg[2], -sg[1]); pl.lookAt(new THREE.Vector3(sg[0] + Math.cos(sg[3]) * 5, sg[2], -(sg[1] + Math.sin(sg[3]) * 5))); scene.add(pl);
    });
    return { STAIRS: STAIRS, SIDES: SIDES, pt: pt, FZ: FZ, z0: z0 };
  }

  // ---------- 歩く(島から呼ばれる) ----------
  function cands(x, y) {
    var out = [];
    for (var i = 0; i < SURF.length; i++) {
      var s = SURF[i], b = s.bb;
      if (x < b[0] || y < b[1] || x > b[2] || y > b[3]) continue;
      var h = s.h(x, y); if (h !== null) { if (typeof h === 'number') out.push(h); else for (var j = 0; j < h.length; j++) out.push(h[j]); }
    }
    if (TOWER) TOWER.cands(x, y, out);
    return out;
  }
  function blocked(x, y, g) {
    for (var i = 0; i < BLOCK.length; i++) {
      var b = BLOCK[i], bb = b.bb;
      if (x < bb[0] || y < bb[1] || x > bb[2] || y > bb[3]) continue;
      if (g >= b.z0 - 0.5 && g <= b.z1 && b.f(x, y)) return true;
    }
    return TOWER ? TOWER.blocked(x, y, g) : false;
  }
  function best(x, y, g) {
    var cs = cands(x, y), bh = null, bd = 1e9;
    for (var i = 0; i < cs.length; i++) { var d = Math.abs(cs[i] - g); if (d < bd) { bd = d; bh = cs[i]; } }
    return bh === null ? null : { h: bh, d: bd };
  }
  function walk(x, y, g) {
    if (g === undefined) return null;
    if (RIDE) return false;
    if (blocked(x, y, g)) return false;
    var b = best(x, y, g);
    if (b && (b.d <= 1.3)) return true;
    if (g > hTerr(x, y) + 1.6 && onNow()) return false;      // 新しい通路の上にいるときだけ: 高い所から落ちない(手すりのかわり)。島の橋はさわらない
    return null;
  }
  // 2026-11-30 総点検: 「いま 新しい通路の上にいるか」は 前は 最後に高さを聞いた所(ON)で決めていた。町の部品など ほかの部品が先に高さを答えると
  //   ON が古いまま残り、町の橋のはしや 運河ぞいの石だたみ(下が溝)で 急に通れなくなった。いまの立ち位置で 決めなおす
  var _onK = null, _onV = false;
  function onNow() {
    var p = HOST && HOST.getPos ? HOST.getPos() : null; if (!p) return ON;
    var k = p.x + ',' + p.y + ',' + p.g; if (k === _onK) return _onV;
    var b = best(p.x, p.y, p.g); _onK = k; _onV = !!(b && b.d <= 1.3); return _onV;
  }
  function ground(x, y, g) {
    if (g === undefined) return null;
    if (RIDE) return RIDE.g;
    var b = best(x, y, g);
    if (b && b.d <= 1.3) { ON = true; return b.h; }
    ON = false;
    return null;
  }

  var UMI = null, KYOTO = null, TOWER = null, RIDE = null, HOST = null, EIGA = null, MAYOR2 = null, ON = false;
  var api = {
    walk: walk, ground: ground,
    build: function (host) {
      HOST = host; THREE = host.THREE; scene = host.scene; V = host.V; hex = host.hex; Geo = host.Geo; hTerr = host.hTerrain; W = host.W;
      makeTex();
      [buildKyoto, buildMed, buildParis].forEach(function (f) { try { f(); } catch (e) { console.error(e); } });
      try { MAYOR2 = buildMayor2F(); } catch (e) { console.error(e); }
      if (window.OBRA_tower) { try { TOWER = OBRA_tower.build(host, { SURF: SURF, BLOCK: BLOCK, bx: bx, gable: gable, hip: hip, slab: slab, ribbon: ribbon, surfPath: surfPath, surfPoly: surfPoly, blockPoly: blockPoly, rectPts: rectPts, inPoly: inPoly, T: T, NIGHT: NIGHT, lam: lam, rnd: rnd, canvasTex: canvasTex, srgb: srgb, addMesh: addMesh, setRide: function (r) { RIDE = r; } }); } catch (e) { console.error(e); } }
      if (window.OBRA_eiga) { try { EIGA = OBRA_eiga.build(host, { SURF: SURF, BLOCK: BLOCK, bx: bx, slab: slab, surfPath: surfPath, surfPoly: surfPoly, blockPoly: blockPoly, rectPts: rectPts, T: T, NIGHT: NIGHT, lam: lam, rnd: rnd, canvasTex: canvasTex, srgb: srgb, addMesh: addMesh, TICKS: TICKS }); } catch (e) { console.error(e); } }
      if (window.OBRA_umi) { try { UMI = OBRA_umi.build(host, { SURF: SURF, BLOCK: BLOCK, bx: bx, gable: gable, hip: hip, slab: slab, surfPath: surfPath, surfPoly: surfPoly, blockPoly: blockPoly, rectPts: rectPts, inPoly: inPoly, T: T, NIGHT: NIGHT, lam: lam, rnd: rnd, canvasTex: canvasTex, srgb: srgb, addMesh: addMesh, TICKS: TICKS }); } catch (e) { console.error(e); } }
      if (window.OBRA_gake) { try { OBRA_gake.build(host, { SURF: SURF, BLOCK: BLOCK, bx: bx, gable: gable, slab: slab, ribbon: ribbon, surfPath: surfPath, surfPoly: surfPoly, blockPoly: blockPoly, rectPts: rectPts, inPoly: inPoly, T: T, NIGHT: NIGHT, lam: lam, rnd: rnd, canvasTex: canvasTex, srgb: srgb, addMesh: addMesh, TICKS: TICKS }); } catch (e) { console.error(e); } }
    },
    tick: function (dt, t) {
      if (TOWER && TOWER.tick) TOWER.tick(dt, t);
      for (var i = 0; i < TICKS.length; i++) TICKS[i](dt, t);
    },
    night: function (n) { NIGHT.forEach(function (q) { q[0].emissiveIntensity = q[1] * n; }); if (TOWER && TOWER.night) TOWER.night(n); },
    blockAt: function (x, y, g) { var o = []; for (var i = 0; i < BLOCK.length; i++) { var b = BLOCK[i], bb = b.bb; if (x < bb[0] || y < bb[1] || x > bb[2] || y > bb[3]) continue; if (g >= b.z0 - 0.5 && g <= b.z1 && b.f(x, y)) o.push([i, bb.map(function (v) { return +v.toFixed(1); }), +b.z0.toFixed(2), +b.z1.toFixed(2), b.tag || '']); } return o; },   // 確かめ用
    surf: function () { return SURF; }, kyoto: function () { return KYOTO; }, tower: function () { return TOWER; }, eiga: function () { return EIGA; }, umi: function () { return UMI; }, mayor2: function () { return MAYOR2; },
    info: function () { return { surf: SURF.length, block: BLOCK.length, tower: TOWER ? TOWER.info() : null, ride: !!RIDE }; }
  };
  window.OBRA_chikei = api;
})();
