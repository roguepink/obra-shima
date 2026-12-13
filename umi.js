/* オブラ・エテルナ 西のサーフィンの浜(2026-11-27 ノブさん)
   「イメージはサーフィンで有名なところ。建物は海の家を、外国風な感じのバーに。色合いは統一。
    西側だから、サンセットを美しく描けるような海岸の砂浜に。形を変えて整えて」
   ・浜 = 南の岬と北の曲がりのあいだの、西(夕日)を向いた弓なりの入り江(形は dougu/dodai_land.py が作る)
   ・海の家 = 白・流木・ターコイズ・夕日の灯りの4色でそろえたバー 7 軒(わら屋根・平屋根テラス・二階の見晴らし・サーフ小屋)
   ・浜の板の道・砂丘をこえる板の道・沖へのびる桟橋・見張り台・パラソルと寝いす・たき火・ヤシ・浜草
   ・波(沖から寄せる白い帯)・波に乗るサーファー・夕日(夜は月)が海に映る光の道
   数字と言葉は 設計図 sekkeizu/machi/umi.json。座標はデータの x=東・y=北。three.js では (x, 高さ, -y)。 */
(function () {
  'use strict';
  window.OBRA_umi = { build: function (host, K) {
    var THREE = host.THREE, scene = host.scene, hTerr = host.hTerrain, V = host.V, hex = host.hex, Geo = host.Geo;
    var U = (window.OBRA_SEKKEI || {}).umi;
    if (!U) throw new Error('浜の設計図(umi.json)がありません');
    var KS = U['海岸線'], TAU = Math.PI * 2, rr = K.rnd(2711);
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    // 波打ちぎわの x(dougu/dodai_land.py の coastF と同じ式)
    function coast(y) {
      var base = -1000 + 14 * Math.sin(y / 170) + 6 * Math.sin(y / 53);
      var t = clamp((y - KS['南']) / (KS['北'] - KS['南']), 0, 1), cres = KS['基準'] + KS['弓の深さ'] * Math.sin(Math.PI * t) + 5 * Math.sin(y / 53);
      var w = clamp((y + 130) / 90, 0, 1); w = w * w * (3 - 2 * w);
      return base * (1 - w) + cres * w + KS['北の曲がり'] * Math.pow(clamp((y - KS['北の曲がり始め']) / KS['北の曲がりの長さ'], 0, 1), 1.5);
    }
    // 浜の向き: y の所で、岸ぞい(t)と海の方(s)。d = 波打ちぎわから陸へのきょり
    function F(y, d) {
      var c = coast(y), cp = (coast(y + 1) - coast(y - 1)) / 2, n = Math.sqrt(1 + cp * cp);
      var tx = cp / n, ty = 1 / n, sx = -1 / n, sy = cp / n;
      return { x: c - sx * d, y: y - sy * d, tx: tx, ty: ty, sx: sx, sy: sy, rot: Math.atan2(ty, tx) };
    }
    function P(f, u, v) { return [f.x + f.tx * u + f.sx * v, f.y + f.ty * u + f.sy * v]; }   // u = 岸ぞい(北へ +)・v = 海の方へ +
    function hAt(x, y) { return hTerr(x, y); }

    // ---------- 色(設計図の4色でそろえる) ----------
    var CC = U['色'], C = {};
    Object.keys(CC).forEach(function (k) { if (k !== '説明') C[k] = hex(CC[k]); });
    function sh(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
    var BOARD = [C['白'], C['ターコイズ'], C['深い青'], C['流木'], hex('#e9a15a'), hex('#f3d9a4')];

    // ---------- 模様(キャンバスで描く絵) ----------
    function tex(w, h, draw) { return K.srgb(K.canvasTex(w, h, draw)); }
    var TX = {};
    TX.wood = tex(256, 256, function (g, w, h) {           // 流木色の板(色は頂点の色でつける・ここは明るい灰色)
      g.fillStyle = '#d8d2c8'; g.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 32) {
        var k = 200 + Math.floor(Math.random() * 40); g.fillStyle = 'rgb(' + k + ',' + (k - 6) + ',' + (k - 14) + ')'; g.fillRect(0, y + 1, w, 30);
        for (var i = 0; i < 40; i++) { g.fillStyle = 'rgba(90,70,50,' + (Math.random() * 0.12) + ')'; g.fillRect(Math.random() * w, y + 2 + Math.random() * 27, 20 + Math.random() * 90, 1); }
        g.fillStyle = 'rgba(60,45,30,0.55)'; g.fillRect(0, y, w, 2);
        var jx = Math.random() * w; g.fillRect(jx, y, 2, 32);
        g.fillStyle = 'rgba(40,30,20,0.5)'; g.fillRect(jx - 8, y + 8, 2, 2); g.fillRect(jx + 6, y + 22, 2, 2);
      }
    });
    TX.paint = tex(256, 256, function (g, w, h) {          // 白くぬった横板(潮で少しはげた)
      g.fillStyle = '#f4f1ea'; g.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 26) {
        g.fillStyle = 'rgba(120,110,95,0.35)'; g.fillRect(0, y, w, 2);
        g.fillStyle = 'rgba(255,255,255,0.6)'; g.fillRect(0, y + 2, w, 2);
        for (var i = 0; i < 18; i++) { g.fillStyle = 'rgba(150,130,105,' + (Math.random() * 0.18) + ')'; g.fillRect(Math.random() * w, y + 4 + Math.random() * 20, 6 + Math.random() * 40, 2 + Math.random() * 3); }
      }
    });
    TX.thatch = tex(256, 256, function (g, w, h) {         // わら(かやぶき)
      g.fillStyle = '#b89a62'; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 2600; i++) {
        var x = Math.random() * w, y = Math.random() * h, L = 18 + Math.random() * 40, k = Math.random();
        g.strokeStyle = k < 0.33 ? 'rgba(240,215,150,0.55)' : (k < 0.66 ? 'rgba(160,125,70,0.5)' : 'rgba(110,85,50,0.45)');
        g.lineWidth = 1 + Math.random() * 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 6, y + L); g.stroke();
      }
      for (var y = 0; y < h; y += 64) { g.fillStyle = 'rgba(70,50,30,0.35)'; g.fillRect(0, y, w, 3); }
    });
    TX.stripe = tex(256, 64, function (g, w, h) {          // パラソル・日よけの布(白とターコイズ)
      for (var i = 0; i < 8; i++) { g.fillStyle = i % 2 ? CC['ターコイズ'] : CC['布']; g.fillRect(i * w / 8, 0, w / 8 + 1, h); }
      for (var j = 0; j < 400; j++) { g.fillStyle = 'rgba(0,0,0,' + (Math.random() * 0.05) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 3, 3); }
    });
    TX.shelf = tex(512, 256, function (g, w, h) {          // バーの奥の棚(びんが並ぶ)
      g.fillStyle = '#3b2c20'; g.fillRect(0, 0, w, h);
      for (var r = 0; r < 3; r++) {
        var y0 = 30 + r * 75; g.fillStyle = '#6e5a46'; g.fillRect(0, y0 + 56, w, 8);
        for (var x = 8; x < w - 20; x += 14 + Math.random() * 8) {
          var bh = 30 + Math.random() * 22, cols = ['#2f6b4f', '#8a4a2a', '#d9c27a', '#3a9fa0', '#e8e2d0', '#a33a2a', '#6a8a3a'];
          g.fillStyle = cols[Math.floor(Math.random() * cols.length)]; g.fillRect(x, y0 + 56 - bh, 9, bh); g.fillRect(x + 3, y0 + 56 - bh - 9, 3, 9);
          g.fillStyle = 'rgba(255,255,255,0.35)'; g.fillRect(x + 1, y0 + 58 - bh, 2, bh - 8);
        }
      }
      g.fillStyle = 'rgba(255,190,110,0.18)'; g.fillRect(0, 0, w, h);
    });
    TX.menu = tex(256, 320, function (g, w, h) {           // 黒板のメニュー
      g.fillStyle = '#6e5a46'; g.fillRect(0, 0, w, h); g.fillStyle = '#25302c'; g.fillRect(12, 12, w - 24, h - 24);
      g.fillStyle = '#f2eee4'; g.textAlign = 'center';
      g.font = 'bold 34px "Marker Felt", "Chalkboard SE", sans-serif'; g.fillText('SUNSET MENU', w / 2, 58);
      g.font = '22px "Chalkboard SE", "Marker Felt", sans-serif';
      ['Mojito ......... 7', 'Pina Colada .... 8', 'Fish Tacos ..... 9', 'Mango Bowl ..... 6', 'Cold Beer ...... 5', 'Board Rental .. 15'].forEach(function (t, i) { g.fillText(t, w / 2, 104 + i * 34); });
      g.fillStyle = CC['ターコイズ']; g.fillRect(40, h - 46, w - 80, 4);
    });
    // 看板(海の家の名前): 1枚の絵に 8 段
    var BARS = U['海の家'];
    TX.sign = K.srgb(K.canvasTex(1024, 1024, function (g, w, h) {
      BARS.forEach(function (b, i) {
        var y = i * 128;
        g.fillStyle = CC['ターコイズ']; g.fillRect(0, y, w, 128);
        g.fillStyle = 'rgba(255,255,255,0.08)'; for (var k = 0; k < 6; k++) g.fillRect(0, y + k * 22, w, 2);
        g.strokeStyle = CC['白']; g.lineWidth = 6; g.strokeRect(10, y + 10, w - 20, 108);
        g.fillStyle = CC['白']; g.textAlign = 'center'; g.textBaseline = 'middle';
        var fs = 70; g.font = 'bold ' + fs + 'px "Avenir Next Condensed", "Futura", "Helvetica Neue", sans-serif';
        while (g.measureText(b['名前']).width > 900 && fs > 30) { fs -= 2; g.font = 'bold ' + fs + 'px "Avenir Next Condensed", "Futura", "Helvetica Neue", sans-serif'; }
        g.fillText(b['名前'], w / 2, y + 54);
        g.font = '600 22px "Hiragino Sans", sans-serif'; g.fillStyle = '#ffe2b0'; g.fillText(b['ふりがな'] + '  ・  BEACH BAR', w / 2, y + 100);
        // 夕日のマーク
        g.fillStyle = '#ffc27a'; g.beginPath(); g.arc(70, y + 64, 26, Math.PI, 0); g.fill(); g.fillRect(36, y + 66, 68, 4); g.fillRect(44, y + 76, 52, 3);
        g.beginPath(); g.arc(w - 70, y + 64, 26, Math.PI, 0); g.fill(); g.fillRect(w - 104, y + 66, 68, 4); g.fillRect(w - 96, y + 76, 52, 3);
      });
    }, false));

    // ---------- 入れ物(同じ材料はまとめて1つの形に) ----------
    var DS = THREE.DoubleSide;
    function mat(o) { o.side = DS; return K.lam(o); }
    var gW = new Geo(), gP = new Geo(), gT = new Geo(), gCl = new Geo(), gPl = new Geo(), gLeaf = new Geo(), gGl = new Geo(), gSg = new Geo(), gSh = new Geo(), gMn = new Geo();
    var MG = K.lam({ color: 0xffe2b0, emissive: 0xffb15a, emissiveIntensity: 0 }); K.NIGHT.push([MG, 2.2]);
    var MSG = mat({ map: TX.sign, emissive: 0xffffff, emissiveMap: TX.sign, emissiveIntensity: 0 }); K.NIGHT.push([MSG, 0.55]);
    var MSH = mat({ map: TX.shelf, emissive: 0xffffff, emissiveMap: TX.shelf, emissiveIntensity: 0 }); K.NIGHT.push([MSH, 0.6]);
    var gPool = new Geo(), POOLS = [];
    function pool(cx, cy, z, r) { POOLS.push([cx, cy, z, r]); gPool.quad(V(cx - r, cy - r, z), V(cx + r, cy - r, z), V(cx + r, cy + r, z), V(cx - r, cy + r, z), [0, 0], [1, 0], [1, 1], [0, 1], [1, 1, 1]); }
    var HALO = [];   // 夕方・夜に ぼんやり光る所(電球・灯り)

    // ---------- 形の道具 ----------
    function box(geo, cx, cy, z0, z1, w, d, rot, col, us) { K.bx(geo, cx, cy, z0, z1, w, d, rot, col, { us: us || 1.5, vs: us || 1.5, bottom: true }); }
    function beam(geo, a, b, za, zb, wd, col) {          // 2点をむすぶ角材
      var A = V(a[0], a[1], za), B = V(b[0], b[1], zb), L = A.distanceTo(B), d = new THREE.Vector3().subVectors(B, A).normalize();
      var up = Math.abs(d.y) > 0.95 ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 1, 0), s1 = new THREE.Vector3().crossVectors(d, up).normalize().multiplyScalar(wd / 2), s2 = new THREE.Vector3().crossVectors(d, s1).normalize().multiplyScalar(wd / 2);
      var c = [[1, 1], [-1, 1], [-1, -1], [1, -1]];
      for (var i = 0; i < 4; i++) {
        var p = c[i], q = c[(i + 1) % 4];
        var a0 = A.clone().addScaledVector(s1, p[0]).addScaledVector(s2, p[1]), a1 = A.clone().addScaledVector(s1, q[0]).addScaledVector(s2, q[1]);
        var b0 = B.clone().addScaledVector(s1, p[0]).addScaledVector(s2, p[1]), b1 = B.clone().addScaledVector(s1, q[0]).addScaledVector(s2, q[1]);
        geo.quad(a0, a1, b1, b0, [0, 0], [wd, 0], [wd, L / 1.5], [0, L / 1.5], col);
      }
    }
    function cone(geo, cx, cy, z, r, hgt, n, col, droop) {   // パラソル・わらの傘(下のふちが少し垂れる)
      var top = V(cx, cy, z + hgt);
      for (var i = 0; i < n; i++) {
        var a0 = i / n * TAU, a1 = (i + 1) / n * TAU, am = (a0 + a1) / 2;
        var p0 = V(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, z), p1 = V(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, z), pm = V(cx + Math.cos(am) * r * 0.97, cy + Math.sin(am) * r * 0.97, z + (droop || 0));
        var nn = new THREE.Vector3(Math.cos(am), 0.6, -Math.sin(am)).normalize();
        geo.tri(top, p0, pm, nn, [i, 1], [i, 0], [i + 0.5, 0], col);
        geo.tri(top, pm, p1, nn, [i + 0.5, 1], [i + 0.5, 0], [i + 1, 0], col);
      }
    }
    function festoon(a, b, za, zb, sag, n) {            // 電球のひも(ゆるく垂れる)
      var prev = null;
      for (var i = 0; i <= n; i++) {
        var t = i / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), z = lerp(za, zb, t) - sag * 4 * t * (1 - t);
        if (prev) beam(gPl, [prev[0], prev[1]], [x, y], prev[2], z, 0.03, sh(C['こげ茶'], 0.6));
        if (i > 0 && i < n) { box(gGl, x, y, z - 0.22, z - 0.06, 0.13, 0.13, 0, [1, 1, 1]); if (i % 2) HALO.push([x, y, z - 0.14, 1]); }
        prev = [x, y, z];
      }
    }
    function rect(f, u, v, w, d) { return [P(f, u - w / 2, v - d / 2), P(f, u + w / 2, v - d / 2), P(f, u + w / 2, v + d / 2), P(f, u - w / 2, v + d / 2)]; }
    function blockRect(f, u, v, w, d, z0, z1) { K.blockPoly(rect(f, u, v, w, d), z0, z1); }
    function quadSign(f, u, v, z, w, hh, row) {           // 看板(海の方を向く)
      var a = P(f, u - w / 2, v), b = P(f, u + w / 2, v), v0 = 1 - (row + 1) / 8, v1 = 1 - row / 8;
      // 海の方から見て左から右へ = u が大きい方から小さい方へ(海の方を向くと北が左)
      gSg.quad(V(b[0], b[1], z), V(a[0], a[1], z), V(a[0], a[1], z + hh), V(b[0], b[1], z + hh), [0, v0], [1, v0], [1, v1], [0, v1], [1, 1, 1]);
    }
    function panel(geo, f, u, v, z, w, hh) {             // 海の方を向いた1枚の絵(棚・メニュー)
      var a = P(f, u - w / 2, v), b = P(f, u + w / 2, v);
      geo.quad(V(b[0], b[1], z), V(a[0], a[1], z), V(a[0], a[1], z + hh), V(b[0], b[1], z + hh), [0, 0], [1, 0], [1, 1], [0, 1], [1, 1, 1]);
    }
    function railLine(pts, z0, col, h) {                  // 手すり(折れ線にそって柱と横木)
      h = h || 1.0;
      for (var i = 0; i < pts.length; i++) {
        var p = pts[i], zp = typeof z0 === 'number' ? z0 : z0[i];
        box(gW, p[0], p[1], zp, zp + h, 0.14, 0.14, 0, col);
        if (i) { var q = pts[i - 1], zq = typeof z0 === 'number' ? z0 : z0[i - 1]; beam(gW, q, p, zq + h, zp + h, 0.12, col); beam(gW, q, p, zq + h * 0.5, zp + h * 0.5, 0.07, col); }
      }
    }
    function stool(x, y, z) { box(gPl, x, y, z, z + 0.72, 0.09, 0.09, 0, sh(C['こげ茶'], 0.8)); box(gW, x, y, z + 0.72, z + 0.8, 0.42, 0.42, 0, C['流木']); }
    function table(x, y, z, r) { box(gPl, x, y, z, z + 0.72, 0.12, 0.12, 0, sh(C['こげ茶'], 0.8)); box(gW, x, y, z + 0.72, z + 0.78, r, r, rr() * 3, C['流木']); }

    // ---------- 浜の板の道(海の家の前を、岸にそって) ----------
    var BW_D = 102.5, bwPts = [], bwH = [];
    for (var by = -60; by <= 512; by += 5) { var fb = F(by, BW_D), hb = hAt(fb.x, fb.y) + 0.32; bwPts.push([fb.x, fb.y]); bwH.push(hb); }
    for (var i = 2; i < bwH.length - 2; i++) bwH[i] = (bwH[i - 2] + bwH[i - 1] + bwH[i] + bwH[i + 1] + bwH[i + 2]) / 5;   // なめらかに
    function bwHeight(y) { var k = clamp((y + 60) / 5, 0, bwH.length - 1.001), i0 = Math.floor(k); return lerp(bwH[i0], bwH[i0 + 1], k - i0); }
    K.surfPath(bwPts, 3.2, bwH);
    (function () {
      for (var i = 1; i < bwPts.length; i++) {
        var y0 = -60 + (i - 1) * 5, y1 = y0 + 5, f0 = F(y0, BW_D), f1 = F(y1, BW_D), z0 = bwH[i - 1], z1 = bwH[i];
        var a0 = P(f0, 0, 1.6), b0 = P(f0, 0, -1.6), a1 = P(f1, 0, 1.6), b1 = P(f1, 0, -1.6);
        gW.quad(V(a0[0], a0[1], z0), V(b0[0], b0[1], z0), V(b1[0], b1[1], z1), V(a1[0], a1[1], z1), [0, 0], [3.2 / 1.2, 0], [3.2 / 1.2, 5 / 1.2], [0, 5 / 1.2], C['流木']);
        beam(gW, a0, a1, z0 - 0.12, z1 - 0.12, 0.22, sh(C['流木'], 0.8)); beam(gW, b0, b1, z0 - 0.12, z1 - 0.12, 0.22, sh(C['流木'], 0.8));
        if (i % 2 === 0) [a0, b0].forEach(function (q) { var g0 = hAt(q[0], q[1]); box(gW, q[0], q[1], g0 - 0.4, z0 - 0.1, 0.2, 0.2, 0, sh(C['流木'], 0.7)); });
        if (i % 8 === 4) { var lp = P(f0, 0, -1.9), gz = z0; box(gW, lp[0], lp[1], gz - 0.2, gz + 2.6, 0.16, 0.16, f0.rot, C['こげ茶']); box(gGl, lp[0], lp[1], gz + 2.6, gz + 2.95, 0.3, 0.3, f0.rot, [1, 1, 1]); HALO.push([lp[0], lp[1], gz + 2.78, 2.4]); box(gW, lp[0], lp[1], gz + 2.95, gz + 3.05, 0.42, 0.42, f0.rot, C['こげ茶']); }
      }
    })();

    // ---------- 海の家 ----------
    BARS.forEach(function (b, bi) {
      var f = F(b['y'], 112), w = b['幅'], d = b['奥行き'], kind = b['形'];
      var zg = -99; [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2], [0, 0]].forEach(function (q) { var p = P(f, q[0], q[1]); zg = Math.max(zg, hAt(p[0], p[1])); });
      var zD = Math.max(zg + 0.5, bwHeight(b['y']) + 0.55), rot = f.rot;
      // 床(高床)と柱
      box(gW, f.x, f.y, zD - 0.3, zD, w, d, rot, C['流木'], 1.2);
      for (var u = -w / 2 + 0.3; u <= w / 2 - 0.29; u += (w - 0.6) / Math.round((w - 0.6) / 3)) [-d / 2 + 0.3, 0, d / 2 - 0.3].forEach(function (v) { var p = P(f, u, v); box(gW, p[0], p[1], hAt(p[0], p[1]) - 0.5, zD - 0.3, 0.26, 0.26, rot, sh(C['流木'], 0.75)); });
      K.surfPoly(rect(f, 0, 0, w, d), zD);
      // 海がわの階段(板の道へ下りる)
      var zF = bwHeight(b['y']), sd2 = Math.max(1.2, (zD - zF) / 0.2 * 0.3), st0 = P(f, 0, d / 2), st1 = P(f, 0, d / 2 + sd2);
      var nS = Math.max(2, Math.round((zD - zF) / 0.19));
      for (var k = 0; k < nS; k++) { var t0 = k / nS, q = P(f, 0, d / 2 + sd2 * (t0 + 0.5 / nS)); box(gW, q[0], q[1], zF - 0.1, lerp(zD, zF, t0 + 1 / nS) + 0.02, 3.2, sd2 / nS + 0.02, rot, C['流木']); }
      K.surfPath([P(f, 0, d / 2 - 0.3), P(f, 0, d / 2 + sd2 + 0.2)], 3.2, [zD, zF]);
      // 手すり(階段の口はあける)
      var rl = [P(f, -1.7, d / 2 - 0.1), P(f, -w / 2 + 0.1, d / 2 - 0.1), P(f, -w / 2 + 0.1, -d / 2 + 0.1)], rr2 = [P(f, 1.7, d / 2 - 0.1), P(f, w / 2 - 0.1, d / 2 - 0.1), P(f, w / 2 - 0.1, -d / 2 + 0.1)];
      railLine(rl, zD, C['白']); railLine(rr2, zD, C['白']);
      [-1, 1].forEach(function (sg) { K.blockPoly([P(f, sg * 1.75, d / 2 - 0.25), P(f, sg * w / 2, d / 2 - 0.25), P(f, sg * w / 2, d / 2 + 0.1), P(f, sg * 1.75, d / 2 + 0.1)], zD - 0.5, zD + 1.2); });
      [-1, 1].forEach(function (sg) { K.blockPoly([P(f, sg * w / 2 - 0.25 * sg, -d / 2), P(f, sg * w / 2 + 0.1 * sg, -d / 2), P(f, sg * w / 2 + 0.1 * sg, d / 2), P(f, sg * w / 2 - 0.25 * sg, d / 2)], zD - 0.5, zD + 1.2); });
      var row = bi; pool(f.x, f.y, zD + 0.04, Math.max(w, d) * 0.62); var fp0 = P(f, 0, d / 2 + 6); pool(fp0[0], fp0[1], hAt(fp0[0], fp0[1]) + 0.08, 9);
      if (kind === 'わら屋根') thatchBar(f, w, d, zD, row);
      else if (kind === '平屋根テラス') terraceBar(f, w, d, zD, row);
      else if (kind === '二階の見晴らし') loftBar(f, w, d, zD, row);
      else shack(f, w, d, zD, row);
      // まわり: ヤシ・パラソルと寝いす・立てかけたサーフボード
      palm(P(f, -w / 2 - 3.5, -d / 2 + 1), 7 + rr() * 4); palm(P(f, w / 2 + 3.2, -d / 2 + 2.5), 8 + rr() * 4); if (bi % 2) palm(P(f, w / 2 + 6.5, 1), 6 + rr() * 3);
      for (var pk = 0; pk < 3; pk++) { var pu = (pk - 1) * 6.5 + (rr() - 0.5) * 2, pv = d / 2 + 14 + rr() * 7; parasolSet(P(f, pu, pv), f.rot + (rr() - 0.5) * 0.4); }
      for (var sb = 0; sb < 3; sb++) { var sp2 = P(f, w / 2 + 1.0 + sb * 0.7, d / 2 + 1.4); var z3 = hAt(sp2[0], sp2[1]); surfboardUp(sp2[0], sp2[1], z3, rot + 0.2, BOARD[(bi + sb) % BOARD.length]); }
    });

    function backWall(f, w, d, zD, hh) {                 // 奥の壁(白い板)と、内がわのびんの棚
      var p = P(f, 0, -d / 2 + 0.2); box(gP, p[0], p[1], zD, zD + hh, w - 0.4, 0.3, f.rot, C['白']);
      panel(gSh, f, 0, -d / 2 + 0.37, zD + 1.2, Math.min(7, w - 3), 1.5);
      blockRect(f, 0, -d / 2 + 0.2, w, 0.6, zD - 0.5, zD + hh);
    }
    function counter(f, u, v, len, zD) {                 // バーカウンター(前は わら・上はこげ茶)と、いす
      var p = P(f, u, v); box(gT, p[0], p[1], zD, zD + 1.05, len, 0.9, f.rot, C['わら'], 1.0); box(gW, p[0], p[1], zD + 1.05, zD + 1.13, len + 0.3, 1.15, f.rot, C['こげ茶']);
      blockRect(f, u, v, len + 0.2, 1.1, zD - 0.5, zD + 1.2);
      for (var s2 = 0; s2 < Math.floor(len / 0.9); s2++) { var q = P(f, u - len / 2 + 0.45 + s2 * 0.9, v + 1.0); stool(q[0], q[1], zD); }
    }
    function thatchBar(f, w, d, zD, row) {
      var hh = 3.0;
      [[-w / 2 + 0.3, -d / 2 + 0.3], [w / 2 - 0.3, -d / 2 + 0.3], [w / 2 - 0.3, d / 2 - 0.3], [-w / 2 + 0.3, d / 2 - 0.3], [0, d / 2 - 0.3], [0, -d / 2 + 0.3]].forEach(function (q) { var p = P(f, q[0], q[1]); box(gW, p[0], p[1], zD, zD + hh, 0.32, 0.32, f.rot, C['流木']); });
      hipRoof(f, w + 1.6, d + 1.6, zD + hh, 2.6);
      backWall(f, w, d, zD, 2.4);
      counter(f, 0, -d / 2 + 2.3, w * 0.55, zD);
      for (var t = 0; t < 3; t++) { var q = P(f, (t - 1) * w * 0.3, d / 2 - 2.2); table(q[0], q[1], zD, 0.9); [[-0.8, 0], [0.8, 0]].forEach(function (o) { var qq = P(f, (t - 1) * w * 0.3 + o[0], d / 2 - 2.2); stool(qq[0], qq[1], zD); }); }
      // 電球のひも(軒の下を ぐるり)
      var E = [P(f, -w / 2 - 0.4, d / 2 + 0.4), P(f, w / 2 + 0.4, d / 2 + 0.4), P(f, w / 2 + 0.4, -d / 2 - 0.4), P(f, -w / 2 - 0.4, -d / 2 - 0.4)];
      festoon(E[0], P(f, 0, d / 2 + 0.4), zD + hh - 0.1, zD + hh - 0.1, 0.45, 9); festoon(P(f, 0, d / 2 + 0.4), E[1], zD + hh - 0.1, zD + hh - 0.1, 0.45, 9);
      festoon(E[1], E[2], zD + hh - 0.1, zD + hh - 0.1, 0.4, 8); festoon(E[3], E[0], zD + hh - 0.1, zD + hh - 0.1, 0.4, 8);
      quadSign(f, 0, d / 2 + 0.85, zD + hh + 0.05, 5.6, 0.7, row);
      menuBoard(f, w / 2 - 1.4, d / 2 + 2.0);
    }
    function hipRoof(f, w, d, z0, rh) {                  // わらの寄棟屋根と、ふちのわらの房
      K.hip(gT, f.x, f.y, z0, w, d, rh, f.rot, C['わら'], 0.2);
      var fr = [[-w / 2, d / 2], [w / 2, d / 2], [w / 2, -d / 2], [-w / 2, -d / 2]];
      for (var i = 0; i < 4; i++) {
        var a = P(f, fr[i][0] * 1.02, fr[i][1] * 1.02), b2 = P(f, fr[(i + 1) % 4][0] * 1.02, fr[(i + 1) % 4][1] * 1.02), L = Math.hypot(b2[0] - a[0], b2[1] - a[1]);
        gT.quad(V(a[0], a[1], z0 - 0.75), V(b2[0], b2[1], z0 - 0.75), V(b2[0], b2[1], z0 - 0.2), V(a[0], a[1], z0 - 0.2), [0, 0], [L / 1.5, 0], [L / 1.5, 0.4], [0, 0.4], sh(C['わら'], 0.92));
      }
    }
    function menuBoard(f, u, v) {
      var p = P(f, u, v), z = hAt(p[0], p[1]);
      [-0.45, 0.45].forEach(function (o) { var q = P(f, u + o, v); beam(gW, [q[0], q[1]], P(f, u + o, v - 0.25), z, z + 1.5, 0.07, C['こげ茶']); });
      panel(gMn, f, u, v - 0.12, z + 0.3, 0.95, 1.2);
    }
    function terraceBar(f, w, d, zD, row) {
      var kd = d * 0.42, kv = -d / 2 + kd / 2, hh = 3.1;
      var kp = P(f, 0, kv); box(gP, kp[0], kp[1], zD, zD + hh, w - 0.6, kd, f.rot, C['白']);
      blockRect(f, 0, kv, w - 0.4, kd + 0.2, zD - 0.5, zD + hh);
      var rp = P(f, 0, kv + 0.3); box(gW, rp[0], rp[1], zD + hh, zD + hh + 0.35, w + 0.4, kd + 1.2, f.rot, C['流木']);       // 平らな屋根(台所の上)
      var fp = P(f, 0, kv + kd / 2 + 0.95); box(gP, fp[0], fp[1], zD + hh - 0.05, zD + hh + 0.45, w + 0.4, 0.25, f.rot, C['ターコイズ']);
      beam(gW, P(f, -w / 2 + 0.3, d / 2 - 0.3), P(f, w / 2 - 0.3, d / 2 - 0.3), zD + hh, zD + hh, 0.3, C['流木']);           // 前の日よけの棚
      [-w / 2 + 0.3, w / 2 - 0.3].forEach(function (u) { beam(gW, P(f, u, kv + kd / 2), P(f, u, d / 2 - 0.3), zD + hh, zD + hh, 0.26, C['流木']); });
      for (var sl = 0; sl < 7; sl++) { var su3 = -w / 2 + 0.3 + sl * (w - 0.6) / 6; beam(gW, P(f, su3, kv + kd / 2), P(f, su3, d / 2 - 0.3), zD + hh + 0.2, zD + hh + 0.2, 0.12, sh(C['流木'], 0.9)); }
      // 前の窓口とカウンター・ターコイズのよろい戸
      var wv = kv + kd / 2 + 0.05; panel(gSh, f, 0, wv + 0.02, zD + 1.15, w * 0.5, 1.4);
      [-1, 1].forEach(function (sg) { var q = P(f, sg * (w * 0.25 + 0.55), wv + 0.08); box(gP, q[0], q[1], zD + 1.0, zD + 2.7, 1.0, 0.08, f.rot, C['ターコイズ']); });
      counter(f, 0, wv + 0.6, w * 0.5, zD);
      // 前の柱と、日よけの布(ゆるく波打つ)
      for (var u = -w / 2 + 0.3; u <= w / 2 - 0.29; u += (w - 0.6) / 3) { var q = P(f, u, d / 2 - 0.3); box(gW, q[0], q[1], zD, zD + hh, 0.28, 0.28, f.rot, C['流木']); }
      for (var s = 0; s < 5; s++) {
        var u0 = -w / 2 + 0.5 + s * (w - 1) / 5, u1 = u0 + (w - 1) / 5 - 0.25, va = wv + 0.3, vb = d / 2 - 0.3, nn = 6;
        for (var k = 0; k < nn; k++) {
          var ta = k / nn, tb2 = (k + 1) / nn, za = zD + hh - 0.15 - 0.35 * Math.sin(Math.PI * ta), zb = zD + hh - 0.15 - 0.35 * Math.sin(Math.PI * tb2);
          var a0 = P(f, u0, lerp(va, vb, ta)), a1 = P(f, u1, lerp(va, vb, ta)), b0 = P(f, u0, lerp(va, vb, tb2)), b1 = P(f, u1, lerp(va, vb, tb2));
          gCl.quad(V(a0[0], a0[1], za), V(a1[0], a1[1], za), V(b1[0], b1[1], zb), V(b0[0], b0[1], zb), [0, ta], [1, ta], [1, tb2], [0, tb2], C['布']);
        }
      }
      // ひくい席(クッションとテーブル)
      for (var t = 0; t < 4; t++) {
        var uu = (t - 1.5) * w * 0.22, vv = d / 2 - 1.6, q2 = P(f, uu, vv);
        box(gW, q2[0], q2[1], zD, zD + 0.42, 0.9, 0.9, f.rot, C['流木']);
        [-0.95, 0.95].forEach(function (o) { var qq = P(f, uu + o, vv); box(gPl, qq[0], qq[1], zD, zD + 0.38, 0.75, 0.75, f.rot + 0.3 * o, t % 2 ? C['ターコイズ'] : C['布']); });
      }
      festoon(P(f, -w / 2, d / 2 + 0.2), P(f, w / 2, d / 2 + 0.2), zD + hh - 0.2, zD + hh - 0.2, 0.5, 14);
      quadSign(f, 0, d / 2 + 0.32, zD + hh - 0.02, 6.4, 0.78, row);
      menuBoard(f, -w / 2 + 1.4, d / 2 + 2.0);
    }
    function loftBar(f, w, d, zD, row) {
      var gd = d * 0.62, gv = -d / 2 + gd / 2, h1 = 3.3, z2 = zD + h1 + 0.3;
      var gp = P(f, 0, gv); box(gP, gp[0], gp[1], zD, zD + h1, w - 0.6, gd, f.rot, C['白']);
      blockRect(f, 0, gv, w - 0.4, gd + 0.2, zD - 0.5, zD + h1);
      // 1階の窓口(海の方)
      var wv = gv + gd / 2 + 0.03; panel(gSh, f, 0, wv + 0.02, zD + 1.15, w * 0.45, 1.4);
      box(gP, P(f, 0, wv + 0.1)[0], P(f, 0, wv + 0.1)[1], zD + 2.75, zD + 2.95, w * 0.5, 0.25, f.rot, C['ターコイズ']);
      counter(f, 0, wv + 0.6, w * 0.45, zD);
      // 2階の見晴らし台(1階より前へ張り出す)
      box(gW, f.x, f.y, z2 - 0.3, z2, w, d, f.rot, C['流木'], 1.2);
      [[-w / 2 + 0.3, d / 2 - 0.3], [w / 2 - 0.3, d / 2 - 0.3], [0, d / 2 - 0.3]].forEach(function (q) { var p = P(f, q[0], q[1]); box(gW, p[0], p[1], zD, z2 - 0.3, 0.3, 0.3, f.rot, C['流木']); });
      K.surfPoly(rect(f, 0, 0, w, d), z2);
      railLine([P(f, -w / 2 + 0.1, -d / 2 + 2.5), P(f, -w / 2 + 0.1, d / 2 - 0.1), P(f, w / 2 - 0.1, d / 2 - 0.1), P(f, w / 2 - 0.1, -d / 2 + 0.1), P(f, -w / 2 + 0.1, -d / 2 + 0.1)], z2, C['白']);
      [[-w / 2, -d / 2 + 2.4, -w / 2 + 0.3, d / 2], [-w / 2, d / 2 - 0.3, w / 2, d / 2], [w / 2 - 0.3, -d / 2, w / 2, d / 2], [-w / 2, -d / 2, w / 2, -d / 2 + 0.3]].forEach(function (r) { K.blockPoly([P(f, r[0], r[1]), P(f, r[2], r[1]), P(f, r[2], r[3]), P(f, r[0], r[3])], z2 - 0.5, z2 + 1.2); });
      // 外の階段(南がわ: 浜の床から2階へ、奥へ向かって上がる)
      var su = -w / 2 - 1.0, sa = d / 2 + 1.5, sb2 = -d / 2 + 1.3, nS = 22, sq0 = P(f, su, sa), zs = hAt(sq0[0], sq0[1]);
      for (var k = 0; k < nS; k++) { var t = (k + 0.5) / nS, q = P(f, su, lerp(sa, sb2, t)), zt = lerp(zs, z2, (k + 1) / nS); box(gW, q[0], q[1], Math.max(zs - 0.2, zt - 0.6), zt, 1.8, (sa - sb2) / nS + 0.03, f.rot, C['流木']); }
      beam(gW, P(f, su - 0.95, sa), P(f, su - 0.95, sb2), zs + 1.0, z2 + 1.0, 0.1, C['白']);
      for (k = 0; k <= 3; k++) { var tq = k / 3, qq0 = P(f, su - 0.95, lerp(sa, sb2, tq)); box(gW, qq0[0], qq0[1], hAt(qq0[0], qq0[1]) - 0.3, lerp(zs, z2, tq) + 1.0, 0.12, 0.12, 0, C['白']); }
      K.surfPath([P(f, su, sa + 1.0), P(f, su, sa), P(f, su, sb2), P(f, su + 2.0, sb2)], 1.8, [zs, zs, z2, z2]);
      // 2階: わらの傘とテーブル、電球
      for (var t2 = 0; t2 < 2; t2++) { var q2 = P(f, (t2 - 0.5) * w * 0.48, d / 2 - 2.6); box(gW, q2[0], q2[1], z2, z2 + 2.5, 0.12, 0.12, 0, C['こげ茶']); cone(gT, q2[0], q2[1], z2 + 2.1, 2.1, 1.1, 10, C['わら'], -0.15); table(q2[0], q2[1], z2, 1.1); [[-0.95, 0], [0.95, 0], [0, 0.95]].forEach(function (o) { var qq = P(f, (t2 - 0.5) * w * 0.48 + o[0], d / 2 - 2.6 + o[1]); stool(qq[0], qq[1], z2); }); }
      festoon(P(f, -w / 2 + 0.1, d / 2 - 0.1), P(f, w / 2 - 0.1, d / 2 - 0.1), z2 + 1.9, z2 + 1.9, 0.0, 12);
      [[-w / 2 + 0.1, d / 2 - 0.1], [w / 2 - 0.1, d / 2 - 0.1]].forEach(function (q) { var p = P(f, q[0], q[1]); box(gW, p[0], p[1], z2 + 1.0, z2 + 2.0, 0.1, 0.1, 0, C['白']); });
      quadSign(f, 0, gv + gd / 2 + 0.05, zD + h1 - 0.85, 5.4, 0.68, row);
      menuBoard(f, w / 2 - 1.4, d / 2 + 2.0);
    }
    function shack(f, w, d, zD, row) {
      var hh = 2.8, kd = d - 1.6, kv = -0.8;
      var p = P(f, 0, kv); box(gP, p[0], p[1], zD, zD + hh, w - 0.6, kd, f.rot, C['白']);
      blockRect(f, 0, kv, w - 0.4, kd + 0.2, zD - 0.5, zD + hh);
      K.gable(gW, null, p[0], p[1], zD + hh, w - 0.6, kd, 1.5, f.rot, C['ターコイズ'], C['白'], 0.6);
      quadSign(f, 0, kv + kd / 2 + 0.05, zD + hh - 0.85, 5.2, 0.66, row);
      // 板を立てかけるたな(前)
      var rv = kv + kd / 2 + 0.6;
      [-w / 2 + 0.8, w / 2 - 0.8].forEach(function (u) { var q = P(f, u, rv); box(gW, q[0], q[1], zD, zD + 1.9, 0.14, 0.14, f.rot, C['こげ茶']); });
      beam(gW, P(f, -w / 2 + 0.8, rv), P(f, w / 2 - 0.8, rv), zD + 1.75, zD + 1.75, 0.12, C['こげ茶']);
      for (var k = 0; k < 10; k++) { var q2 = P(f, -w / 2 + 1.3 + k * (w - 2.6) / 9, rv - 0.25); surfboardUp(q2[0], q2[1], zD, f.rot + Math.PI / 2 + 0.25, BOARD[k % BOARD.length]); }
      festoon(P(f, -w / 2, rv + 0.2), P(f, w / 2, rv + 0.2), zD + 2.6, zD + 2.6, 0.35, 10);
    }
    function surfboardUp(x, y, z, rot, col) {            // 立てたサーフボード(先が丸い)
      var L = 2.2, Wd = 0.56, c = Math.cos(rot), s = Math.sin(rot), n = 8, pts = [];
      for (var i = 0; i <= n; i++) { var t = i / n, hw = Wd / 2 * Math.sin(Math.PI * clamp(t * 1.08, 0.08, 1)); pts.push([t * L, hw]); }
      for (i = 0; i < n; i++) {
        var a = pts[i], b = pts[i + 1];
        [[1, 0.035], [-1, -0.035]].forEach(function (sd) {
          var a0 = [x + c * a[1] * -1, y + s * a[1] * -1], a1 = [x + c * a[1], y + s * a[1]], b0 = [x + c * b[1] * -1, y + s * b[1] * -1], b1 = [x + c * b[1], y + s * b[1]], o = [-s * sd[1], c * sd[1]];
          gPl.quad(V(a0[0] + o[0], a0[1] + o[1], z + a[0]), V(a1[0] + o[0], a1[1] + o[1], z + a[0]), V(b1[0] + o[0], b1[1] + o[1], z + b[0]), V(b0[0] + o[0], b0[1] + o[1], z + b[0]), [0, 0], [1, 0], [1, 1], [0, 1], col);
        });
      }
      box(gPl, x, y, z + 0.2, z + L * 0.92, 0.04, 0.09, rot, sh(col, 0.75));     // まん中の線
    }
    function parasolSet(p, rot) {                        // パラソル1本と寝いす2つ
      var z = hAt(p[0], p[1]);
      box(gPl, p[0], p[1], z - 0.3, z + 2.35, 0.07, 0.07, 0, C['白']);
      cone(gCl, p[0], p[1], z + 2.1, 1.7, 0.55, 8, [1, 1, 1], -0.1);
      [-1, 1].forEach(function (sg) {
        var c = Math.cos(rot), s = Math.sin(rot), q = [p[0] + c * sg * 0.9 - s * 0.6, p[1] + s * sg * 0.9 + c * 0.6], zq = hAt(q[0], q[1]);
        box(gW, q[0], q[1], zq, zq + 0.32, 0.65, 1.9, rot, C['流木']);
        box(gPl, q[0], q[1], zq + 0.32, zq + 0.4, 0.6, 1.3, rot, sg > 0 ? C['ターコイズ'] : C['布']);
        var bk = [q[0] - s * -0.85, q[1] + c * -0.85]; beam(gPl, [q[0] - s * -0.35, q[1] + c * -0.35], bk, zq + 0.4, zq + 0.95, 0.55, sg > 0 ? C['ターコイズ'] : C['布']);
      });
      if (rr() < 0.5) { var tw = [p[0] + Math.cos(rot) * 0.2 + 0.9, p[1] + 0.3]; box(gPl, tw[0], tw[1], hAt(tw[0], tw[1]) + 0.01, hAt(tw[0], tw[1]) + 0.04, 0.9, 1.7, rot + 0.4, rr() < 0.5 ? hex('#e9a15a') : C['白']); }
    }

    // ---------- ヤシ(ゆるく曲がる幹と、垂れる葉) ----------
    function palm(p, hgt) {
      var x = p[0], y = p[1], z = hAt(x, y), a = rr() * TAU, lean = 0.12 + rr() * 0.22, N = 9, prev = null, pr = 0, trunkC = hex('#8a7660');
      var tip = null;
      for (var i = 0; i <= N; i++) {
        var t = i / N, off = hgt * lean * t * t * 1.6, cx = x + Math.cos(a) * off, cy = y + Math.sin(a) * off, cz = z + hgt * t, r = 0.24 * (1 - t * 0.35);
        if (prev) {
          for (var k = 0; k < 6; k++) {
            var a0 = k / 6 * TAU, a1 = (k + 1) / 6 * TAU;
            gW.quad(V(prev[0] + Math.cos(a0) * pr, prev[1] + Math.sin(a0) * pr, prev[2]), V(prev[0] + Math.cos(a1) * pr, prev[1] + Math.sin(a1) * pr, prev[2]), V(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, cz), V(cx + Math.cos(a0) * r, cy + Math.sin(a0) * r, cz), [k / 6, t * 4], [(k + 1) / 6, t * 4], [(k + 1) / 6, t * 4 + 0.4], [k / 6, t * 4 + 0.4], sh(trunkC, i % 2 ? 1 : 0.86));
          }
        }
        prev = [cx, cy, cz]; pr = r; tip = prev;
      }
      var NL = 9, LC = [hex('#4f8a3c'), hex('#3f7a3a'), hex('#6a9a3a')];
      for (var l = 0; l < NL; l++) {
        var az = l / NL * TAU + rr() * 0.4, len = 3.2 + rr() * 1.4, el0 = 0.5 + rr() * 0.3, col = LC[l % 3], pv = null;
        for (var s = 0; s <= 5; s++) {
          var u = s / 5, dd = len * u, el = el0 - u * u * 1.6, px = tip[0] + Math.cos(az) * Math.cos(el) * dd, py = tip[1] + Math.sin(az) * Math.cos(el) * dd, pz = tip[2] + Math.sin(el) * dd;
          var ww = 0.55 * Math.sin(Math.PI * Math.min(0.97, u * 0.92 + 0.06)), sx = -Math.sin(az) * ww, sy = Math.cos(az) * ww;
          var cur = [[px - sx, py - sy, pz - ww * 0.25], [px, py, pz + 0.05], [px + sx, py + sy, pz - ww * 0.25]];
          if (pv) for (var e = 0; e < 2; e++) gLeaf.quad(V(pv[e][0], pv[e][1], pv[e][2]), V(pv[e + 1][0], pv[e + 1][1], pv[e + 1][2]), V(cur[e + 1][0], cur[e + 1][1], cur[e + 1][2]), V(cur[e][0], cur[e][1], cur[e][2]), [0, 0], [1, 0], [1, 1], [0, 1], sh(col, e ? 0.9 : 1));
          pv = cur;
        }
      }
      for (var c2 = 0; c2 < 3; c2++) box(gPl, tip[0] + Math.cos(c2 * 2.1) * 0.25, tip[1] + Math.sin(c2 * 2.1) * 0.25, tip[2] - 0.45, tip[2] - 0.15, 0.25, 0.25, 0, hex('#6b5a2e'));
      K.BLOCK.push({ bb: [x - 0.6, y - 0.6, x + 0.6, y + 0.6], z0: z - 1, z1: z + 3, f: function (px, py) { return Math.hypot(px - x, py - y) < 0.45; } });
    }
    // 砂丘の上のヤシの並木(浜の奥)
    for (var py2 = -40; py2 <= 540; py2 += 13 + rr() * 10) { var fp2 = F(py2, 128 + rr() * 14); if (Math.abs(py2 - U['桟橋'].y) > 8 && U['砂丘の道'].every(function (cy) { return Math.abs(py2 - cy) > 4; })) palm([fp2.x, fp2.y], 8 + rr() * 6); }

    // ---------- 砂丘の浜草 ----------
    (function () {
      var GC = [hex('#a8a565'), hex('#8f9a55'), hex('#c2b77a')];
      for (var i = 0; i < 1100; i++) {
        var y = -80 + rr() * 640, d = 124 + rr() * 30, f = F(y, d), z = hAt(f.x, f.y), n = 5, col = GC[i % 3], s = 0.5 + rr() * 0.6;
        for (var k = 0; k < n; k++) {
          var a = rr() * TAU, lean = 0.3 + rr() * 0.5, bx_ = f.x + Math.cos(a) * 0.08, by_ = f.y + Math.sin(a) * 0.08;
          var tx = f.x + Math.cos(a) * lean * s, ty = f.y + Math.sin(a) * lean * s;
          gLeaf.tri(V(bx_ - Math.sin(a) * 0.05, by_ + Math.cos(a) * 0.05, z), V(bx_ + Math.sin(a) * 0.05, by_ - Math.cos(a) * 0.05, z), V(tx, ty, z + s * (0.8 + rr() * 0.6)), new THREE.Vector3(0, 1, 0), [0, 0], [1, 0], [0.5, 1], col);
        }
      }
    })();

    // ---------- 砂丘をこえる板の道(浜の板の道 → 土手の上の遊歩道) ----------
    U['砂丘の道'].forEach(function (yy) {
      var pts = [], hs = [];
      for (var d = BW_D - 1.2; d <= 175; d += 3) { var f = F(yy, d); pts.push([f.x, f.y]); hs.push(d < BW_D + 1.5 ? bwHeight(yy) : hAt(f.x, f.y) + 0.3); }
      var raw = hs.slice();
      for (var i = 1; i < hs.length - 1; i++) if (Math.abs(raw[i + 1] - raw[i - 1]) < 2.5) hs[i] = (raw[i - 1] + raw[i] + raw[i + 1]) / 3;   // 2026-11-30 総点検: 土手の急な所は ならさない(ならすと 板の道のはしが 地面より 1.5m 浮いて 段になっていた)
      K.surfPath(pts, 2.2, hs);
      for (i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy), nx = -dy / L * 1.1, ny = dx / L * 1.1;
        gW.quad(V(a[0] - nx, a[1] - ny, hs[i - 1]), V(a[0] + nx, a[1] + ny, hs[i - 1]), V(b[0] + nx, b[1] + ny, hs[i]), V(b[0] - nx, b[1] - ny, hs[i]), [0, 0], [2.2 / 1.2, 0], [2.2 / 1.2, L / 1.2], [0, L / 1.2], sh(C['流木'], 0.95));
        if (i % 2 === 0) [-1, 1].forEach(function (sg) { box(gW, b[0] + nx * sg * 1.05, b[1] + ny * sg * 1.05, hs[i] - 0.3, hs[i] + 0.75, 0.12, 0.12, 0, sh(C['流木'], 0.8)); });
        if (i % 2 === 0 && i > 1) [-1, 1].forEach(function (sg) { var q = pts[i - 2]; beam(gPl, [q[0] + nx * sg * 1.05, q[1] + ny * sg * 1.05], [b[0] + nx * sg * 1.05, b[1] + ny * sg * 1.05], hs[i - 2] + 0.62, hs[i] + 0.62, 0.04, hex('#c9b48a')); });
      }
    });

    // ---------- 桟橋(浜のまん中から沖へ。先で夕日を見る) ----------
    var PIER = (function () {
      var pc = U['桟橋'], y = pc.y, Lp = pc['長さ'], Wp = pc['幅'], f = F(y, 0), zTop = 3.6, pts = [], hs = [];
      var dStart = BW_D - 1.6, h0 = bwHeight(y);
      for (var d = dStart; d >= -Lp; d -= 3) { var q = [f.x - f.sx * d, f.y - f.sy * d]; pts.push(q); hs.push(d > 70 ? lerp(h0, zTop, (dStart - d) / (dStart - 70)) : zTop); }
      for (var i = 1; i < hs.length - 1; i++) hs[i] = Math.max(hs[i], (hs[i - 1] + hs[i + 1]) / 2);
      K.surfPath(pts, Wp, hs);
      var hw = Wp / 2;
      for (i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], nx = f.tx * hw, ny = f.ty * hw;
        gW.quad(V(a[0] - nx, a[1] - ny, hs[i - 1]), V(a[0] + nx, a[1] + ny, hs[i - 1]), V(b[0] + nx, b[1] + ny, hs[i]), V(b[0] - nx, b[1] - ny, hs[i]), [0, 0], [Wp / 1.2, 0], [Wp / 1.2, 3 / 1.2], [0, 3 / 1.2], C['流木']);
        [-1, 1].forEach(function (sg) { beam(gW, [a[0] + nx * sg, a[1] + ny * sg], [b[0] + nx * sg, b[1] + ny * sg], hs[i - 1] - 0.35, hs[i] - 0.35, 0.3, sh(C['流木'], 0.7)); });
        if (i % 2 === 0) {
          [-1, 1].forEach(function (sg) { var q = [b[0] + nx * sg * 0.92, b[1] + ny * sg * 0.92], gz = hAt(q[0], q[1]); box(gW, q[0], q[1], Math.min(gz, -0.5) - 1, hs[i] - 0.3, 0.42, 0.42, f.rot, sh(C['流木'], 0.62)); });
          if (hs[i] > 2) { var q1 = [b[0] - nx * 0.92, b[1] - ny * 0.92], q2 = [b[0] + nx * 0.92, b[1] + ny * 0.92]; beam(gW, q1, q2, hs[i] - 2.2, hs[i] - 0.6, 0.16, sh(C['流木'], 0.6)); }
        }
        if (i % 7 === 3) [-1, 1].forEach(function (sg) { var q = [b[0] + nx * sg * 1.08, b[1] + ny * sg * 1.08]; box(gW, q[0], q[1], hs[i], hs[i] + 3.2, 0.14, 0.14, 0, C['白']); box(gGl, q[0], q[1], hs[i] + 3.2, hs[i] + 3.55, 0.32, 0.32, 0, [1, 1, 1]); HALO.push([q[0], q[1], hs[i] + 3.38, 2.6]); box(gW, q[0], q[1], hs[i] + 3.55, hs[i] + 3.65, 0.46, 0.46, 0, C['ターコイズ']); });
      }
      [-1, 1].forEach(function (sg) { railLine(pts.filter(function (q, k) { return k % 2 === 0; }).map(function (q) { return [q[0] + f.tx * hw * sg * 1.0, q[1] + f.ty * hw * sg * 1.0]; }), hs.filter(function (q, k) { return k % 2 === 0; }), C['白'], 1.05); });
      // 先の広い所(16m 四方): ベンチ・灯り・望遠鏡
      var ec = [f.x - f.sx * (-Lp - 8), f.y - f.sy * (-Lp - 8)], fe = { x: ec[0], y: ec[1], tx: f.tx, ty: f.ty, sx: f.sx, sy: f.sy, rot: f.rot };
      box(gW, ec[0], ec[1], zTop - 0.3, zTop, 16, 16, f.rot, C['流木'], 1.2);
      K.surfPoly(rect(fe, 0, 0, 16, 16), zTop);
      for (var u = -7; u <= 7; u += 3.5) for (var v = -7; v <= 7; v += 3.5) { var q = P(fe, u, v); box(gW, q[0], q[1], -12, zTop - 0.3, 0.45, 0.45, f.rot, sh(C['流木'], 0.62)); }
      var ring = [P(fe, -hw, -8), P(fe, -8, -8), P(fe, -8, 8), P(fe, 8, 8), P(fe, 8, -8), P(fe, hw, -8)];
      railLine(ring, zTop, C['白'], 1.05);
      [[-8.3, -8.3, -hw, -7.75], [hw, -8.3, 8.3, -7.75], [-8.3, 7.75, 8.3, 8.3], [-8.3, -8.3, -7.75, 8.3], [7.75, -8.3, 8.3, 8.3]].forEach(function (r) { K.blockPoly([P(fe, r[0], r[1]), P(fe, r[2], r[1]), P(fe, r[2], r[3]), P(fe, r[0], r[3])], zTop - 0.5, zTop + 1.2); });
      [-4.5, 0, 4.5].forEach(function (u) { var q = P(fe, u, 5.6); box(gW, q[0], q[1], zTop, zTop + 0.45, 2.6, 0.5, f.rot, C['流木']); var qb = P(fe, u, 5.25); box(gW, qb[0], qb[1], zTop + 0.45, zTop + 0.95, 2.6, 0.12, f.rot, C['流木']); });
      [[-7.6, 7.6], [7.6, 7.6], [-7.6, -7.6], [7.6, -7.6]].forEach(function (o) { var q = P(fe, o[0], o[1]); box(gW, q[0], q[1], zTop, zTop + 3.4, 0.16, 0.16, 0, C['白']); box(gGl, q[0], q[1], zTop + 3.4, zTop + 3.8, 0.36, 0.36, 0, [1, 1, 1]); HALO.push([q[0], q[1], zTop + 3.6, 2.8]); });
      var tq = P(fe, 2.2, 6.0); box(gPl, tq[0], tq[1], zTop, zTop + 1.2, 0.12, 0.12, 0, C['深い青']); beam(gPl, P(fe, 2.2, 5.75), P(fe, 2.2, 6.45), zTop + 1.25, zTop + 1.45, 0.24, C['深い青']);
      return { end: ec, z: zTop, f: f };
    })();

    // ---------- 見張り台(ライフガード) ----------
    U['見張り台'].forEach(function (yy) {
      var f = F(yy, 58), z = hAt(f.x, f.y), z1 = z + 2.4;
      [[-1.1, -1.1], [1.1, -1.1], [1.1, 1.1], [-1.1, 1.1]].forEach(function (o) { var q = P(f, o[0], o[1]); beam(gW, q, P(f, o[0] * 0.85, o[1] * 0.85), z - 0.3, z1, 0.18, C['白']); });
      box(gW, f.x, f.y, z1, z1 + 0.18, 2.8, 2.8, f.rot, C['流木']);
      var hp = P(f, 0, -0.2); box(gP, hp[0], hp[1], z1 + 0.18, z1 + 1.2, 2.4, 2.0, f.rot, C['白']);
      [[-1.15, -1.15], [1.15, -1.15], [1.15, 0.95], [-1.15, 0.95]].forEach(function (o) { var q = P(f, o[0], o[1] - 0.2); box(gW, q[0], q[1], z1 + 1.2, z1 + 2.2, 0.1, 0.1, 0, C['白']); });
      K.hip(gPl, hp[0], hp[1], z1 + 2.2, 2.6, 2.4, 0.7, f.rot, C['ターコイズ'], 0.25);
      for (var k = 0; k < 6; k++) { var t = k / 6, q = P(f, 0, 1.5 + t * 2.6); box(gW, q[0], q[1], lerp(z1, z, t) - 0.05, lerp(z1, z, t) + 0.05, 1.0, 0.3, f.rot, C['流木']); }
      var fl = P(f, 1.2, -1.2); box(gPl, fl[0], fl[1], z1 + 2.2, z1 + 4.4, 0.05, 0.05, 0, C['白']); box(gPl, P(f, 1.6, -1.2)[0], P(f, 1.6, -1.2)[1], z1 + 3.8, z1 + 4.35, 0.8, 0.03, f.rot, hex('#e9a15a'));
      K.blockPoly(rect(f, 0, 0, 2.6, 2.6), z - 1, z + 2.2);
    });

    // ---------- たき火(石の輪・流木のベンチ・炎) ----------
    var FLAMES = [];
    var MF = new THREE.MeshBasicMaterial({ color: 0xffa040, transparent: true, opacity: 0.9, fog: true });
    var MF2 = new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0.85, fog: true });
    U['たき火'].forEach(function (yy) {
      var f = F(yy, 86), z = hAt(f.x, f.y);
      for (var k = 0; k < 10; k++) { var a = k / 10 * TAU; box(gPl, f.x + Math.cos(a) * 0.95, f.y + Math.sin(a) * 0.95, z - 0.1, z + 0.28, 0.42, 0.34, a, hex('#8c8478')); }
      for (k = 0; k < 4; k++) { var a2 = k / 4 * TAU + 0.4; beam(gW, [f.x + Math.cos(a2) * 0.55, f.y + Math.sin(a2) * 0.55], [f.x - Math.cos(a2) * 0.1, f.y - Math.sin(a2) * 0.1], z + 0.05, z + 0.45, 0.16, hex('#4a3a2a')); }
      [0.5, 2.6, 4.4].forEach(function (a) { var q = [f.x + Math.cos(a) * 3, f.y + Math.sin(a) * 3]; beam(gW, [q[0] - Math.sin(a) * 1.3, q[1] + Math.cos(a) * 1.3], [q[0] + Math.sin(a) * 1.3, q[1] - Math.cos(a) * 1.3], z + 0.25, z + 0.25, 0.5, sh(C['流木'], 0.85)); });
      var g1 = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.5, 7), MF), g2 = new THREE.Mesh(new THREE.ConeGeometry(0.3, 1.0, 6), MF2);
      g1.position.set(f.x, z + 0.95, -f.y); g2.position.set(f.x + 0.1, z + 0.75, -f.y); scene.add(g1); scene.add(g2);
      FLAMES.push([g1, g2, rr() * 10]);
      K.blockPoly(rect(f, 0, 0, 2.2, 2.2), z - 1, z + 1.5);
    });

    // ---------- 波打ちぎわに立てたサーフボード ----------
    for (var bb = 0; bb < 16; bb++) { var yb = -30 + rr() * 540, fbd = F(yb, 22 + rr() * 26); surfboardUp(fbd.x, fbd.y, hAt(fbd.x, fbd.y) - 0.35, rr() * TAU, BOARD[bb % BOARD.length]); }

    // ---------- まとめて置く ----------
    var MW = mat({ vertexColors: true, map: TX.wood }), MP = mat({ vertexColors: true, map: TX.paint }), MT = mat({ vertexColors: true, map: TX.thatch });
    var MC = mat({ vertexColors: true, map: TX.stripe }), MPL = mat({ vertexColors: true }), ML = mat({ vertexColors: true }), MMN = mat({ map: TX.menu });
    K.addMesh(gW, MW); K.addMesh(gP, MP); K.addMesh(gT, MT); K.addMesh(gCl, MC); K.addMesh(gPl, MPL); K.addMesh(gLeaf, ML); K.addMesh(gMn, MMN, false);
    K.addMesh(gGl, MG, false); K.addMesh(gSg, MSG, false); K.addMesh(gSh, MSH, false);

    (function () {
      var dot = K.canvasTex(64, 64, function (g, w, h) { var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,230,180,1)'); gr.addColorStop(0.25, 'rgba(255,200,120,0.55)'); gr.addColorStop(1, 'rgba(255,160,80,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); }, false);
      var pm2 = new THREE.MeshBasicMaterial({ map: dot, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffb870, fog: false, polygonOffset: true, polygonOffsetFactor: -2 });
      var pmesh = gPool.mesh(pm2); pmesh.castShadow = false; pmesh.receiveShadow = false; pmesh.renderOrder = 4; scene.add(pmesh);
      var hk2 = {}; Object.defineProperty(hk2, 'emissiveIntensity', { set: function (v) { pm2.opacity = Math.min(0.85, v * 0.75); pmesh.visible = v > 0.02; } }); K.NIGHT.push([hk2, 1.0]);
      [1, 2.4, 2.6, 2.8].forEach(function (sz) {
        var pp = []; HALO.forEach(function (q) { if (Math.abs(q[3] - sz) < 0.05) pp.push(q[0], q[2], -q[1]); });
        if (!pp.length) return;
        var g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3));
        var pm = new THREE.PointsMaterial({ map: dot, size: sz * 1.3, sizeAttenuation: true, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending, color: 0xffd7a0 });
        var pts = new THREE.Points(g2, pm); pts.renderOrder = 4; scene.add(pts);
        var hook = {}; Object.defineProperty(hook, 'emissiveIntensity', { set: function (v) { pm.opacity = Math.min(1, v); pts.visible = v > 0.02; } });
        K.NIGHT.push([hook, 1.0]);
      });
    })();

    // ---------- 波(沖から寄せる白い帯・波打ちぎわの泡) ----------
    var waveU = { t: { value: 0 }, tint: { value: new THREE.Color(1, 1, 1) }, k0: { value: KS['基準'] }, k1: { value: KS['弓の深さ'] }, k2: { value: KS['南'] }, k3: { value: KS['北'] }, k4: { value: KS['北の曲がり始め'] }, k5: { value: KS['北の曲がり'] }, k6: { value: KS['北の曲がりの長さ'] } };
    (function () {
      var x0 = -1420, x1 = -820, y0 = -160, y1 = 720, geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 1, 1); geo.rotateX(-Math.PI / 2);
      var m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: waveU, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xz; gl_Position = projectionMatrix*viewMatrix*w; }',
        fragmentShader: 'uniform float t; uniform vec3 tint; uniform float k0,k1,k2,k3,k4,k5,k6; varying vec2 vW;' +
          'float coast(float y){ float base = -1000.0 + 14.0*sin(y/170.0) + 6.0*sin(y/53.0); float tt = clamp((y-k2)/(k3-k2),0.0,1.0);' +
          ' float cres = k0 + k1*sin(3.14159265*tt) + 5.0*sin(y/53.0); float w = clamp((y+130.0)/90.0,0.0,1.0); w = w*w*(3.0-2.0*w);' +
          ' return base*(1.0-w) + cres*w + k5*pow(clamp((y-k4)/k6,0.0,1.0),1.5); }' +
          'float hsh(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }' +
          'void main(){ float y = -vW.y; float d = coast(y) - vW.x; if (d < -3.0) discard;' +
          ' float ph = d/30.0 + t*0.14 + 0.18*sin(y/95.0) + 0.06*sin(y/31.0+t*0.3); float f = fract(ph);' +
          ' float crest = smoothstep(0.0,0.035,f)*(1.0-smoothstep(0.035,0.30,f));' +
          ' float broken = 0.62 + 0.38*sin(y*0.37 + ph*9.0)*sin(y*0.11 - t*0.2);' +
          ' float fade = smoothstep(190.0, 70.0, d) * smoothstep(-3.0, 8.0, d);' +
          ' float wash = smoothstep(18.0, 0.0, d) * (0.5 + 0.5*sin(t*0.7 + y/38.0));' +
          ' float lace = smoothstep(0.55,1.0, 0.5+0.5*sin(y*0.9 + sin(d*0.7) + t)*sin(d*1.3 - t*0.8 + sin(y*0.4))) * smoothstep(40.0, 4.0, d) * 0.45;' +
          ' float a = max(max(crest*fade*broken*0.9, wash*0.65), lace) * (0.8 + 0.2*sin(y/23.0 + t));' +
          ' gl_FragColor = vec4(mix(vec3(0.97,0.99,1.0), tint, 0.35), a); }' }));
      m.position.set((x0 + x1) / 2, 0.2, -(y0 + y1) / 2); m.renderOrder = 3; m.userData.sea = true; scene.add(m);
    })();
    // 波が寄せるところ(沖からのきょり)を、サーファーの動きにも使う
    function crestD(y, t, k) { return 30 * (k + 0.035 - t * 0.14 - 0.18 * Math.sin(y / 95) - 0.06 * Math.sin(y / 31 + t * 0.3)); }

    // ---------- 海に映る光の道(夕日・月・お日さま) ----------
    var SUN = null; scene.children.forEach(function (o) { if (o.isDirectionalLight && (!SUN || o.intensity > SUN.intensity)) SUN = o; });
    var gU = { t: { value: 0 }, sunDir: { value: new THREE.Vector3(-1, 0.1, 0).normalize() }, sunCol: { value: new THREE.Color(1, 0.7, 0.4) }, str: { value: 1 } };
    (function () {
      var geo = new THREE.PlaneGeometry(9000, 8000, 1, 1); geo.rotateX(-Math.PI / 2);
      var m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ uniforms: gU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }',
        fragmentShader: 'uniform float t; uniform vec3 sunDir; uniform vec3 sunCol; uniform float str; varying vec3 vW;' +
          'float hsh(vec2 p){ return fract(sin(dot(p, vec2(12.9898,78.233)))*43758.5453); }' +
          'void main(){ vec3 Vd = normalize(vW - cameraPosition); vec2 p = vW.xz;' +
          ' float nx = sin(p.x*0.21 + t*1.3)*0.5 + sin(p.x*0.63 - p.y*0.4 + t*2.1)*0.3 + sin(p.y*1.7 + t*3.0)*0.2;' +
          ' float nz = sin(p.y*0.27 - t*1.1)*0.5 + sin(p.y*0.71 + p.x*0.35 + t*1.7)*0.3 + sin(p.x*1.9 - t*2.6)*0.2;' +
          ' vec3 N = normalize(vec3(nx*0.09, 1.0, nz*0.09)); vec3 R = reflect(Vd, N); float s = max(dot(R, sunDir), 0.0);' +
          ' float spark = pow(max(0.0, sin(p.x*2.3 + t*3.7 + sin(p.y*0.9)) * sin(p.y*2.9 - t*3.1 + sin(p.x*1.1))), 4.0) * 2.5;' +
          ' float c = pow(s, 1500.0)*5.0*(0.4+spark) + pow(s, 260.0)*1.2*(0.4+0.6*spark) + pow(s, 70.0)*0.35*(0.6+0.4*spark) + pow(s, 14.0)*0.08;' +
          ' float far = smoothstep(9.0, 60.0, length(vW - cameraPosition));' +
          ' gl_FragColor = vec4(sunCol * c * str * far, 1.0); }' }));
      m.position.set(-1040 - 4500, 0.14, -300); m.renderOrder = 2; m.userData.sea = true; scene.add(m);
    })();

    // ---------- サーファー(波に乗る人・沖で待つ人) ----------
    var SURFERS = [];
    function lbox(g, cx, cy, cz, sx, sy, sz, col) {      // 自分の向きの中での箱(x=前・y=上・z=横)
      var x0 = cx - sx / 2, x1 = cx + sx / 2, y0 = cy - sy / 2, y1 = cy + sy / 2, z0 = cz - sz / 2, z1 = cz + sz / 2, Vv = function (a, b, c) { return new THREE.Vector3(a, b, c); };
      g.quad(Vv(x0, y0, z1), Vv(x1, y0, z1), Vv(x1, y1, z1), Vv(x0, y1, z1), [0, 0], [1, 0], [1, 1], [0, 1], col);
      g.quad(Vv(x1, y0, z0), Vv(x0, y0, z0), Vv(x0, y1, z0), Vv(x1, y1, z0), [0, 0], [1, 0], [1, 1], [0, 1], col);
      g.quad(Vv(x1, y0, z1), Vv(x1, y0, z0), Vv(x1, y1, z0), Vv(x1, y1, z1), [0, 0], [1, 0], [1, 1], [0, 1], col);
      g.quad(Vv(x0, y0, z0), Vv(x0, y0, z1), Vv(x0, y1, z1), Vv(x0, y1, z0), [0, 0], [1, 0], [1, 1], [0, 1], col);
      g.quad(Vv(x0, y1, z1), Vv(x1, y1, z1), Vv(x1, y1, z0), Vv(x0, y1, z0), [0, 0], [1, 0], [1, 1], [0, 1], col);
      g.quad(Vv(x0, y0, z0), Vv(x1, y0, z0), Vv(x1, y0, z1), Vv(x0, y0, z1), [0, 0], [1, 0], [1, 1], [0, 1], col);
    }
    var SKIN = [hex('#e2b48c'), hex('#c68a5e'), hex('#8d5a3b'), hex('#f0c9a6')], SUIT = [hex('#1d2328'), hex('#24323a'), hex('#2a5d6e')];
    var MSF = K.lam({ vertexColors: true });
    for (var si = 0; si < U['サーファー']; si++) {
      var g = new Geo(), bc = BOARD[si % BOARD.length], sk = SKIN[si % 4], su2 = SUIT[si % 3], ride = si < Math.ceil(U['サーファー'] * 0.6);
      lbox(g, 0, 0.05, 0, 2.2, 0.08, 0.55, bc); lbox(g, 1.15, 0.07, 0, 0.3, 0.07, 0.32, bc); lbox(g, -1.13, 0.05, 0, 0.12, 0.07, 0.4, sh(bc, 0.8));
      if (ride) {        // 横向きに立って、腕を前後に広げる(手は2本)
        lbox(g, 0.32, 0.5, 0, 0.16, 0.85, 0.16, su2); lbox(g, -0.32, 0.5, 0, 0.16, 0.85, 0.16, su2);        // 足2本
        lbox(g, 0, 1.25, 0, 0.36, 0.7, 0.26, su2);                                                     // 胴
        lbox(g, 0, 1.78, 0, 0.24, 0.27, 0.24, sk); lbox(g, 0, 1.92, 0, 0.26, 0.08, 0.26, hex('#3a2a1a'));     // 頭・髪
        lbox(g, 0.5, 1.45, 0, 0.66, 0.11, 0.11, su2); lbox(g, -0.5, 1.45, 0, 0.66, 0.11, 0.11, su2);    // 腕2本
        lbox(g, 0.88, 1.45, 0, 0.1, 0.1, 0.1, sk); lbox(g, -0.88, 1.45, 0, 0.1, 0.1, 0.1, sk);          // 手
      } else {           // ボードにまたがって沖で波を待つ
        lbox(g, 0, 0.62, 0, 0.26, 0.62, 0.34, su2); lbox(g, 0, 1.08, 0, 0.24, 0.27, 0.24, sk); lbox(g, 0, 1.22, 0, 0.26, 0.08, 0.26, hex('#3a2a1a'));
        lbox(g, 0.05, 0.75, 0.24, 0.12, 0.42, 0.1, su2); lbox(g, 0.05, 0.75, -0.24, 0.12, 0.42, 0.1, su2);   // 腕2本(下へ)
        lbox(g, 0.12, 0.1, 0.24, 0.5, 0.14, 0.14, su2); lbox(g, 0.12, 0.1, -0.24, 0.5, 0.14, 0.14, su2);     // 足(水の中へ)
      }
      var mesh = g.mesh(MSF); mesh.castShadow = false; scene.add(mesh);
      SURFERS.push({ m: mesh, ride: ride, y: -40 + rr() * 520, k: 0, dir: rr() < 0.5 ? 1 : -1, sp: 3 + rr() * 3, ph: rr() * 10, d: 140 + rr() * 60 });
    }
    function placeSurfer(S, t, dt) {
      if (S.ride) {
        S.y += S.dir * S.sp * dt; if (S.y > 520) S.dir = -1; if (S.y < -50) S.dir = 1;
        var d = crestD(S.y, t, S.k) - 1.5;
        if (d < 28 || d > 175) { S.k = Math.ceil((60 + rr() * 100) / 30 + t * 0.14 + 0.2); d = crestD(S.y, t, S.k) - 1.5; }
        var x = coast(S.y) - d, a = Math.atan2(S.dir, 0) ;
        S.m.position.set(x, 0.32 + 0.1 * Math.sin(t * 2 + S.ph), -S.y);
        S.m.rotation.set(0, S.dir > 0 ? Math.PI / 2 : -Math.PI / 2, 0.12 * Math.sin(t * 1.3 + S.ph) * S.dir);
        S.m.rotation.y += -0.35 * S.dir;
        S.m.rotation.x = 0;
      } else {
        var x2 = coast(S.y) - S.d;
        S.m.position.set(x2, 0.1 + 0.18 * Math.sin(t * 1.1 + S.ph), -S.y);
        S.m.rotation.set(0.05 * Math.sin(t * 0.9 + S.ph), Math.PI + 0.4 * Math.sin(S.ph), 0.06 * Math.sin(t * 1.2 + S.ph));
      }
    }

    // ---------- 毎コマ ----------
    var tmpV = new THREE.Vector3();
    K.TICKS.push(function (dt, t) {
      waveU.t.value = t; gU.t.value = t;
      if (SUN) {
        tmpV.copy(SUN.position).sub(SUN.target.position).normalize(); gU.sunDir.value.copy(tmpV);
        gU.sunCol.value.copy(SUN.color); var low = 1 - clamp(tmpV.y, 0, 1);
        gU.str.value = SUN.intensity * (0.25 + 1.6 * low * low);
        waveU.tint.value.copy(SUN.color).lerp(new THREE.Color(1, 1, 1), 0.3 + 0.7 * clamp(tmpV.y * 2, 0, 1));
      }
      for (var i = 0; i < SURFERS.length; i++) placeSurfer(SURFERS[i], t, Math.min(dt, 0.1));
      for (i = 0; i < FLAMES.length; i++) { var fl = FLAMES[i], s = 1 + 0.18 * Math.sin(t * 9 + fl[2]) + 0.1 * Math.sin(t * 23 + fl[2] * 2); fl[0].scale.set(1, s, 1); fl[1].scale.set(1, 2 - s, 1); }
    });

    return { coast: coast, F: F, h: hAt, pier: PIER, bars: BARS, surfers: SURFERS };
  } };
})();
