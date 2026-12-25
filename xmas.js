/* オブラ・エテルナ タワーのクリスマス・イルミネーション(2026-11-29 ノブさん)
   「タワー全体に すごくおしゃれなイルミネーション。クリスマスバージョン。ものすごい豪華に」
   「夜に光り出す 素晴らしい景色を作り出して」
   ・幹 = 金色の光の網(右回りと左回りが交差)+ 赤いリボン
   ・4本の足 = 銀色の光を巻く
   ・回廊 = 弧をえがいて たれ下がる光(赤と金)・手すりの光・つららライト(光のしずくが落ちる)
   ・枝の通路と広場 = 光の手すり・入口のアーチ・光のアーケード
   ・飾りの枝の先 = 光のクリスマスツリー
   ・とがり先 = 金の光を巻く / てっぺん = 大きな光る星(昼は金色)
   ・夜になると 下から上へ点灯。光の波・きらめき。タワーのまわりに雪
   電球は全部「点」で描く(数万個でも軽い)。数字と色は 設計図 sekkeizu/machi/tower.json の「クリスマスのイルミネーション」 */
(function () {
  'use strict';
  window.OBRA_xmas = { build: function (host, A) {
    var THREE = host.THREE, scene = host.scene, camera = host.camera, renderer = host.renderer, hTerr = host.hTerrain;
    var X = A.cfg || {}, C = A.C, R = A.R, XYh = A.XYh, Z0 = A.Z0, HTOP = A.HTOP, HTIP = A.HTIP, BOUT = A.BOUT, TAU = Math.PI * 2;
    var rr = A.rnd(2512);
    function g(o, k, d) { return o && o[k] !== undefined ? o[k] : d; }
    function col(s) { var c = new THREE.Color(s); return [c.r, c.g, c.b]; }
    function lerp(a, b, t) { return a + (b - a) * t; }
    function adiff(a, b) { var d = ((a - b) % TAU + TAU + Math.PI) % TAU - Math.PI; return Math.abs(d); }

    // ---------- 電球をためる ----------
    // 1個 = 位置(three.js の座標)・色・[大きさ m, ばらつき, 種類, 線の上の位置]
    // 種類: 0 = ゆらぐ / 1 = 線にそって光が走る / 2 = つらら(しずくが落ちる) / 3 = 星(ずっと明るい) / 4 = 飾り玉(ゆっくり息をする)
    var POS = [], COL = [], INF = [], SPC = [], curSp = 10;   // SPC = となりの電球までの間かく(遠くで重なるぶん 暗くして 色を残す)
    function bulb(x, y, z, c, sz, kind, s) { POS.push(x, z, -y); COL.push(c[0], c[1], c[2]); INF.push(sz, rr(), kind, s || 0); SPC.push(curSp); }
    // 線(点の列)に、だいたい sp m おきに電球を置く
    function strand(pts, sp, c, sz, kind, cfun) {
      var acc = 0, next = 0, sp0 = curSp; curSp = sp;
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
        while (next <= acc + L) { var t = L > 0 ? (next - acc) / L : 0, cc = cfun ? cfun(next) : c; bulb(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), cc, sz, kind, next); next += sp; }
        acc += L;
      }
      curSp = sp0;
    }

    // ================= 幹: 金の光の網 + 赤いリボン =================
    var NET = X['幹の光の網'] || {}, NN = g(NET, '本数', 5), NP = g(NET, 'ひと回りの高さ', 130), NSP = g(NET, '電球の間かく', 0.8), NC = col(g(NET, '色', '#ffcf7a')), JC = col(g(NET, '宝石の色', '#fff4d8'));
    var H0 = 3, H1 = HTOP - 1.5;
    function trunkPt(th, h, off) { var p = XYh(th, R(th, h) + (off || 0.35), h); return [p[0], p[1], Z0 + h]; }
    function helix(th0, dir, pitch, off, dh0) {
      var pts = [], h = H0 + (dh0 || 0);
      while (h <= H1) { var th = th0 + dir * TAU * (h - H0) / pitch, r = R(th, h); pts.push(trunkPt(th, h, off)); h += 0.7 / Math.sqrt(1 + Math.pow(r * TAU / pitch, 2)); }
      return pts;
    }
    // 幹の外の筋交い(右回り・左回りに 14本ずつ。tower.js と同じ形)の上に 電球をならべる → ひし形の光の網
    var BN = 14, BP = 430;
    function onBrace(th, h) { var r = R(th, h) + 0.05 + 0.72, p = XYh(th, r, h); return [p[0], p[1], Z0 + h]; }
    [1, -1].forEach(function (dir, di) {
      for (var i = 0; i < BN; i++) {
        var base = TAU * i / BN + di * Math.PI / BN, pl = [], h = H0;
        while (h <= H1) { var th = base + dir * h * TAU / BP; pl.push(onBrace(th, h)); h += 0.6 / Math.sqrt(1 + Math.pow(R(th, h) * TAU / BP, 2)); }
        strand(pl, NSP, NC, 0.42, 0);
      }
    });
    // 網が交わる所の 宝石の光
    for (var n = 0; ; n++) {
      var hj = BP / 2 * (2 * n + 1) / (2 * BN); if (hj > H1) break; if (hj < H0) continue;
      for (var j = 0; j < BN; j++) { var tj = TAU * j / BN + hj * TAU / BP, q = onBrace(tj, hj); bulb(q[0], q[1], q[2], JC, 1.1, 0); }
    }
    // 赤いリボン(3本の線・両ふちは金)
    var RB = X['赤いリボン'] || {}, RP = g(RB, 'ひと回りの高さ', 175), RW = g(RB, '幅', 2.0), RC = col(g(RB, '色', '#ff2238')), REC = col(g(RB, 'ふちの色', '#ffd27a'));
    [-4, -3, -2, -1, 0, 1, 2, 3, 4].forEach(function (k) { strand(helix(0.9, 1, RP, 0.85, (k / 8 + 0.5) * RW), 0.45, Math.abs(k) === 4 ? REC : RC, 0.5, 1); });

    // ================= 4本の足: 銀色の光を巻く =================
    var LG = X['足に巻く光'] || {}, LP = g(LG, 'ひと回りの高さ', 5.5), LSP = g(LG, '電球の間かく', 0.9), LC = col(g(LG, '色', '#d2e6ff'));
    (A.subs || []).forEach(function (S, si) {
      var pts = [], h = S.h0 + 0.8;
      while (h <= S.h1 - 0.3) { var c = S.at(h), a = si * 1.3 + TAU * (h - S.h0) / LP; var rl = c[2] * (1 + 0.12 * Math.cos(2 * a)) + 0.45; pts.push([c[0] + Math.cos(a) * rl, c[1] + Math.sin(a) * rl, Z0 + h]); h += 0.6 / Math.sqrt(1 + Math.pow(c[2] * TAU / LP, 2)); }
      strand(pts, LSP, LC, 0.34, 0);
      var ct = S.at(S.h1); bulb(ct[0], ct[1], Z0 + S.h1 + 3.6, JC, 1.4, 4);     // 足の頭に 大きな光の玉
    });

    // ================= 回廊: たれ下がる光・手すりの光・つららライト =================
    var KA = X['回廊の飾り'] || {}, SWL = g(KA, '弧の長さ', 6.0), SWD = g(KA, 'たれ下がり', 1.3), SWC = (g(KA, '弧の色', ['#ff3346', '#ffcf6a'])).map(col), RLC = col(g(KA, '手すりの色', '#fff0cf'));
    var ICS = g(KA, 'つららの間かく', 1.1), ICL = g(KA, 'つららの長さ', [1.2, 3.6]), ICC = col(g(KA, 'つららの色', '#dcefff'));
    (A.floors || []).forEach(function (f) {
      if (f.i === 0) return;
      var N = 240, ring = [], acc = [0], evA = A.evAng(f.h);
      for (var i = 0; i <= N; i++) { var a = i / N * TAU, r = R(a, f.h) + BOUT + 0.2, p = XYh(a, r, f.h); ring.push([p[0], p[1], a, r]); if (i) acc.push(acc[i - 1] + Math.hypot(p[0] - ring[i - 1][0], p[1] - ring[i - 1][1])); }
      var L = acc[N], nS = Math.max(8, Math.round(L / SWL));
      function at(s) { var i = 0; while (i < N - 1 && acc[i + 1] < s) i++; var t = (s - acc[i]) / (acc[i + 1] - acc[i] || 1), A0 = ring[i], B0 = ring[i + 1]; return [lerp(A0[0], B0[0], t), lerp(A0[1], B0[1], t), lerp(A0[2], B0[2], t), lerp(A0[3], B0[3], t)]; }
      function skip(q) { return A.nearGap(f, q[2], q[3]) || adiff(q[2], evA) * q[3] < 4.0; }
      for (var k = 0; k < nS; k++) {
        var s0 = k / nS * L, s1 = (k + 1) / nS * L, sw = [];
        for (var m = 0; m <= 12; m++) { var t = m / 12, q = at(lerp(s0, s1, t)); sw.push([q[0], q[1], f.z - 0.9 - SWD * 4 * t * (1 - t), q]); }
        var q0 = at(s0);
        if (!f.crown && skip(at((s0 + s1) / 2))) continue;
        strand(sw, 0.42, SWC[k % SWC.length], 0.4, 1);
        bulb(q0[0], q0[1], f.z - 0.85, JC, 0.7, 0);                    // 弧のつなぎ目の宝石
        // つらら(弧の下に ならべる)
        if (!f.crown) for (var u = s0 + ICS / 2; u < s1; u += ICS) {
          var qi = at(u), tt = (u - s0) / (s1 - s0), top = f.z - 0.95 - SWD * 4 * tt * (1 - tt) - 0.2, len = lerp(ICL[0], ICL[1], rr()), ph = rr();
          if (skip(qi)) continue;
          var nb = Math.max(4, Math.round(len / 0.28));
          for (var b = 0; b < nb; b++) { POS.push(qi[0], top - b / (nb - 1) * len, -qi[1]); COL.push(ICC[0], ICC[1], ICC[2]); INF.push(0.3, ph, 2, b / (nb - 1)); SPC.push(0.28); }
        }
      }
      // 手すりの上の光
      var rail = []; for (i = 0; i <= N; i++) { var qq = ring[i], pr = XYh(qq[2], qq[3] - 0.55, f.h); rail.push([pr[0], pr[1], f.z + 1.15, qq]); }
      var seg = [];
      rail.forEach(function (p) { if (A.nearGap(f, p[3][2], p[3][3])) { if (seg.length > 1) strand(seg, 0.6, RLC, 0.3, 0); seg = []; } else seg.push(p); });
      if (seg.length > 1) strand(seg, 0.6, RLC, 0.3, 0);
    });

    // ================= 枝の通路・広場 =================
    var ED = X['枝の光'] || {}, BRC = col(g(ED, '手すりの色', '#ffe2a0')), ARC = (g(ED, 'アーケードの色', ['#ff4050', '#ffd070', '#58ff8c', '#6fb0ff', '#fff2dc'])).map(col);
    (A.branches || []).forEach(function (B) {
      var wp = B.pts, wh = B.hs;
      [-1, 1].forEach(function (sd) {
        var pts = [];
        for (var k = 0; k < wp.length; k++) {
          var a = wp[Math.max(0, k - 1)], b = wp[Math.min(wp.length - 1, k + 1)], dx = b[0] - a[0], dy = b[1] - a[1], Ls = Math.hypot(dx, dy) || 1;
          pts.push([wp[k][0] - dy / Ls * 2.44 * sd, wp[k][1] + dx / Ls * 2.44 * sd, wh[k] + 1.18]);
        }
        strand(pts.slice(0, pts.length - 1), 0.55, BRC, 0.22, 1);
      });
    });
    (A.districts || []).forEach(function (D, di) {
      var F = D.F, z = D.z, hw = D.Wd / 2;
      // 広場のふち(入口の辺はあける)
      var per = D.poly.map(function (p) { return [p[0], p[1], z + 1.15]; }), sg = [];
      for (var i = 0; i <= per.length; i++) {
        var p = per[i % per.length], dx = p[0] - F.cx, dy = p[1] - F.cy, v = -dx * F.s + dy * F.c + F.d / 2;
        if (v < 0.8) { if (sg.length > 1) strand(sg, 0.55, BRC, 0.22, 0); sg = []; } else sg.push(p);
      }
      if (sg.length > 1) strand(sg, 0.55, BRC, 0.22, 0);
      // 入口のアーチ
      var arch = [F.P(-3.4, 0.25, 0.4), F.P(-3.4, 0.25, 4.7), F.P(0, 0.25, 5.4), F.P(3.4, 0.25, 4.7), F.P(3.4, 0.25, 0.4)].map(function (v3) { return [v3.x, -v3.z, v3.y]; });
      strand(arch, 0.32, NC, 0.26, 1);
      // 光のアーケード(通りの上を ジグザグに渡す)
      var hgt = D.row ? 5.2 : 6.6, half = D.lane / 2 - 0.6, kk = 0;
      for (var v = 3.2; v < D.Ld - 1.5; v += 3.4, kk++) {
        var sw = [];
        for (var m = 0; m <= 14; m++) { var t = m / 14, P3 = F.P(lerp(-half, half, t), v + (kk % 2 ? 1.2 : -1.2) * (t - 0.5), hgt - 0.8 * 4 * t * (1 - t)); sw.push([P3.x, -P3.z, P3.y]); }
        strand(sw, 0.5, null, 0.24, 0, function (s) { return ARC[(Math.round(s / 0.5) + kk + di) % ARC.length]; });
      }
    });

    // ================= 飾りの枝の先: 光のクリスマスツリー =================
    var TR = X['光のツリー'] || {}, TRH = g(TR, '高さ', 17), TRR = g(TR, '下の半径', 5.6), TRC = col(g(TR, '色', '#ffd98a')), ORN = (g(TR, '飾り玉の色', ['#ff2a40', '#ffd040', '#e8f0ff', '#3a8cff'])).map(col);
    function lightTree(x, y, z, H, Rb, sc) {
      var NS = 6, k, t, a;
      for (var s = 0; s < NS; s++) { var pts = []; for (t = 0; t <= 1.0001; t += 0.004) { a = s / NS * TAU + t * TAU * 3.6; var r = Rb * (1 - t) * (1 + 0.06 * Math.sin(t * 40)); pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z + t * H]); } strand(pts, 0.5 * sc, TRC, 0.2 * sc, 0); }
      for (k = 0; k < 46 * sc; k++) { t = Math.pow(rr(), 0.8) * 0.9; a = rr() * TAU; var r2 = Rb * (1 - t) + 0.25; bulb(x + Math.cos(a) * r2, y + Math.sin(a) * r2, z + t * H, ORN[k % ORN.length], 0.75 * sc, 4); }
      // 下のふちの輪 と 上の星
      var ring = []; for (k = 0; k <= 48; k++) { a = k / 48 * TAU; ring.push([x + Math.cos(a) * Rb, y + Math.sin(a) * Rb, z + 0.15]); } strand(ring, 0.5 * sc, JC, 0.22 * sc, 1);
      starBulbs(x, y, z + H + 1.1 * sc, 1.5 * sc, null);
    }
    (A.deco || []).forEach(function (q) { if (q[3]) lightTree(q[3][0], q[3][1], q[3][2] + 2.9, TRH, TRR, 1); });

    // ================= とがり先 と てっぺんのあずまや =================
    var TG = X['とがり先'] || {}, TGP = g(TG, 'ひと回りの高さ', 2.2), TGC = col(g(TG, '色', '#ffd47e'));
    (function () {
      var pts = [], h0 = HTOP + 10, h = h0;
      while (h < HTIP - 1) { var t = (h - h0) / (HTIP - h0), c = C(h), w = (4.2 * (1 - t) + 0.4) / 2 + 0.45, a = TAU * (h - h0) / TGP; pts.push([c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w, Z0 + h]); h += 0.5 / Math.sqrt(1 + Math.pow(w * TAU / TGP, 2)); }
      strand(pts, 0.5, TGC, 0.24, 1);
      // あずまやの屋根のふち と 棟
      var c = C(HTOP), zt = Z0 + HTOP + 4.6, eav = [];
      for (var i = 0; i <= 8; i++) { var a2 = i / 8 * TAU; eav.push([c[0] + Math.cos(a2) * 10.4, c[1] + Math.sin(a2) * 10.4, zt + 0.05]); }
      strand(eav, 0.45, TGC, 0.26, 1);
      for (i = 0; i < 8; i++) { var a3 = i / 8 * TAU; strand([[c[0] + Math.cos(a3) * 10.4, c[1] + Math.sin(a3) * 10.4, zt + 0.1], [c[0], c[1], zt + 5.3]], 0.45, JC, 0.24, 1); }
    })();

    // ================= てっぺんの星 =================
    var ST = X['星'] || {}, SR = g(ST, '半径', 9.5), tipC = C(HTIP), SZ = Z0 + HTIP + SR * 1.05 + 1.5;
    function starXY(k, ro, ri) { var a = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? ri : ro; return [Math.cos(a) * r, Math.sin(a) * r]; }
    function starBulbs(x, y, z, Rs, yaw) {       // 小さな星(電球の星)
      for (var k = 0; k < 10; k++) {
        var p0 = starXY(k, Rs, Rs * 0.42), p1 = starXY(k + 1, Rs, Rs * 0.42), cy2 = Math.cos(yaw || 0), sy2 = Math.sin(yaw || 0);
        strand([[x + p0[0] * cy2, y + p0[0] * sy2, z + p0[1]], [x + p1[0] * cy2, y + p1[0] * sy2, z + p1[1]]], Rs * 0.16, [1, 0.92, 0.6], 0.22 * Rs, 3);
      }
      bulb(x, y, z, [1, 0.95, 0.75], 0.9 * Rs, 3);
    }
    var starG = new THREE.Group(); starG.position.set(tipC[0], SZ, -tipC[1]); scene.add(starG); var starWP = starG.position.clone();
    var shp = new THREE.Shape(); for (var k2 = 0; k2 < 10; k2++) { var sp2 = starXY(k2, SR, SR * 0.42); if (k2) shp.lineTo(sp2[0], sp2[1]); else shp.moveTo(sp2[0], sp2[1]); } shp.closePath();
    var sGeo = new THREE.ExtrudeGeometry(shp, { depth: 1.4, bevelEnabled: true, bevelThickness: 0.9, bevelSize: 0.7, bevelSegments: 2 }); sGeo.translate(0, 0, -0.7);
    var starM = new THREE.MeshStandardMaterial({ color: 0xffc94a, metalness: 0.75, roughness: 0.28, emissive: 0xffa828, emissiveIntensity: 0.12 });
    [0, Math.PI / 2].forEach(function (ry) { var m = new THREE.Mesh(sGeo, starM); m.rotation.y = ry; starG.add(m); });
    var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.5, SZ - (Z0 + HTIP) + 0.5, 8), new THREE.MeshStandardMaterial({ color: 0xc8a050, metalness: 0.7, roughness: 0.35 })); pole.position.set(0, -(SZ - (Z0 + HTIP)) / 2, 0); starG.add(pole);
    // 星のふちの電球(交差した2枚の星)
    [0, Math.PI / 2].forEach(function (yaw) {
      for (var k = 0; k < 10; k++) {
        var p0 = starXY(k, SR + 0.9, (SR + 0.9) * 0.42), p1 = starXY(k + 1, SR + 0.9, (SR + 0.9) * 0.42), cy2 = Math.cos(yaw), sy2 = Math.sin(yaw);
        strand([[tipC[0] + p0[0] * cy2, tipC[1] + p0[0] * sy2, SZ + p0[1]], [tipC[0] + p1[0] * cy2, tipC[1] + p1[0] * sy2, SZ + p1[1]]], 0.6, [1, 0.93, 0.66], 0.42, 3);
      }
    });
    // 光のにじみ と 光の筋(遠くからでも見える)
    function radTex(fn) { var cv = document.createElement('canvas'); cv.width = cv.height = 256; var x2 = cv.getContext('2d'); fn(x2, 256); var t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
    var haloT = radTex(function (x2, s) { var gr = x2.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,240,200,1)'); gr.addColorStop(0.12, 'rgba(255,214,140,0.65)'); gr.addColorStop(0.4, 'rgba(255,170,80,0.16)'); gr.addColorStop(1, 'rgba(255,140,60,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, s, s); });
    var rayT = radTex(function (x2, s) {
      x2.translate(s / 2, s / 2);
      for (var k = 0; k < 12; k++) { x2.save(); x2.rotate(k / 12 * TAU); var L2 = k % 3 === 0 ? s / 2 : s * 0.3, gr = x2.createLinearGradient(0, 0, L2, 0); gr.addColorStop(0, 'rgba(255,245,215,0.95)'); gr.addColorStop(1, 'rgba(255,200,120,0)'); x2.fillStyle = gr; x2.beginPath(); x2.moveTo(0, -s * 0.012); x2.lineTo(L2, 0); x2.lineTo(0, s * 0.012); x2.fill(); x2.restore(); }
    });
    var HALO = g(ST, '光のにじみ', 110);
    var haloM = new THREE.SpriteMaterial({ map: haloT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }), halo = new THREE.Sprite(haloM); halo.scale.set(HALO, HALO, 1); starG.add(halo);
    // タワー全体を包む やわらかい光(遠くから見ると 光に包まれて見える)
    var GL = X['光のにじみ'] || {}, GLS = g(GL, '大きさ', 150), GLA = g(GL, '濃さ', 0.22), glowT = radTex(function (x2, s) { var gr = x2.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.35, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); x2.fillStyle = gr; x2.fillRect(0, 0, s, s); });
    var glowM = new THREE.SpriteMaterial({ map: glowT, color: new THREE.Color(g(GL, '色', '#ffb860')), blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true, transparent: true, opacity: 0, fog: true }), GLOWS = [];
    for (var gh = 40; gh <= HTOP + 40; gh += 55) { var gc = C(Math.min(gh, HTIP)), gs = new THREE.Sprite(glowM.clone()); gs.userData.h = gh; gs.position.set(gc[0], Z0 + gh, -gc[1]); gs.scale.set(GLS, GLS * 1.15, 1); gs.renderOrder = 4; scene.add(gs); GLOWS.push(gs); }
    var rayM = new THREE.SpriteMaterial({ map: rayT, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }), ray = new THREE.Sprite(rayM); ray.scale.set(HALO * 1.5, HALO * 1.5, 1); starG.add(ray);

    // ================= 電球をまとめて 1つの「点の群れ」にする =================
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(POS, 3));
    geo.setAttribute('aCol', new THREE.Float32BufferAttribute(COL, 3));
    geo.setAttribute('aInf', new THREE.Float32BufferAttribute(INF, 4));
    geo.setAttribute('aSp', new THREE.Float32BufferAttribute(SPC, 1));
    geo.computeBoundingSphere();
    var NBULB = POS.length / 3; POS = COL = INF = SPC = null; // 2026-12-21 組み立ての材料は もう使わないので捨てる(スマホの記憶のため)
    var U = { uTime: { value: 0 }, uScale: { value: 800 }, uOn: { value: 0 }, uOnH: { value: -50 }, uZ0: { value: Z0 }, uWaveH: { value: -1e4 }, uSpark: { value: 0 }, uMinPx: { value: 1.5 }, uMaxPx: { value: 80 },
      uFogC: { value: new THREE.Color(0x0c1530) }, uFogN: { value: 260 }, uFogF: { value: 2200 } };
    var mat = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uTime, uScale, uOn, uOnH, uZ0, uWaveH, uSpark, uMinPx, uMaxPx, uFogN, uFogF;',
        'attribute vec3 aCol; attribute vec4 aInf; attribute float aSp;',
        'varying vec3 vCol; varying float vA; varying float vFog; varying float vK;',
        'float hash(float n){ return fract(sin(n) * 43758.5453); }',
        'void main(){',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(-mv.z, 0.1);',
        '  float sz = aInf.x, ph = aInf.y, kd = aInf.z, s = aInf.w, h = position.y - uZ0;',
        '  float on = uOn * smoothstep(uOnH, uOnH - 30.0, h);',
        '  float b;',
        '  if (kd < 0.5) b = 0.72 + 0.28 * sin(uTime * (1.2 + ph * 2.6) + ph * 40.0) + step(0.93, ph) * 0.6 * pow(max(0.0, sin(uTime * 3.1 + ph * 90.0)), 12.0);',
        '  else if (kd < 1.5) b = 0.5 + 0.7 * pow(0.5 + 0.5 * sin(s * 0.5 - uTime * 2.2), 4.0);',
        '  else if (kd < 2.5) { float f = fract(uTime * 0.42 + ph); b = 0.22 + 1.5 * exp(-pow((s - f * 1.4 + 0.2) * 7.0, 2.0)); }',
        '  else if (kd < 3.5) b = 1.15 + 0.15 * sin(uTime * 2.0 + ph * 6.0);',
        '  else b = 0.75 + 0.35 * sin(uTime * 0.9 + ph * 6.3);',
        '  float wv = exp(-pow((h - uWaveH) / 34.0, 2.0));',
        '  float sp = uSpark * step(0.972, hash(floor(uTime * 14.0) + ph * 977.0));',
        '  vec3 c = aCol * b + vec3(1.0, 0.92, 0.78) * wv * 1.1;',
        '  c = mix(c, vec3(1.7, 1.7, 1.8), sp);',
        '  float px = sz * uScale / d;',
        '  vA = on * clamp(px / uMinPx, 0.55, 1.0) * clamp(aSp * uScale / d / uMinPx, 0.4, 1.0);',
        '  gl_PointSize = clamp(px * 3.2, uMinPx, uMaxPx); vK = clamp((gl_PointSize - uMinPx) / (10.0 * uMinPx / 2.0), 0.0, 1.0);',
        '  vCol = c; vFog = smoothstep(uFogN, uFogF, d) * 0.5;',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogC; varying vec3 vCol; varying float vA; varying float vFog; varying float vK;',
        'void main(){',
        '  vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;',
        '  float core = exp(-r2 * mix(1.2, 22.0, vK)), halo = exp(-r2 * mix(1.0, 4.5, vK)) * 0.32 * (1.0 - r2);   // 小さく見えるときは つぶ全体を光らせる',
        '  vec3 c = vCol * halo + mix(vCol, vec3(1.0), 0.2) * core * 0.95;',
        '  c = mix(c, uFogC * (core + halo), vFog);',
        '  gl_FragColor = vec4(c * vA * 1.3, 1.0);',
        '}'].join('\n')
    });
    var pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 5; scene.add(pts);

    // ================= 雪(タワーのまわりで、夜だけ) =================
    var SN = X['雪'] || {}, FURU = SN['降らす'] !== false, SNN = FURU ? g(SN, '数', 2600) : 1, SNR = g(SN, 'とどく所(m)', 900), BOX = 90, sp3 = [];
    for (var i3 = 0; i3 < SNN; i3++) sp3.push(rr() * BOX, rr() * BOX, rr() * BOX);
    var sgeo = new THREE.BufferGeometry(); sgeo.setAttribute('position', new THREE.Float32BufferAttribute(sp3, 3));
    var SU = { uTime: U.uTime, uCam: { value: new THREE.Vector3() }, uBox: { value: BOX }, uScale: U.uScale, uA: { value: 0 } };
    var smat = new THREE.ShaderMaterial({
      uniforms: SU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uTime, uBox, uScale; uniform vec3 uCam; varying float vA;',
        'void main(){',
        '  vec3 p = position; float ph = fract(p.x * 0.137 + p.z * 0.071);',
        '  p.y -= uTime * (1.1 + ph * 0.8); p.x += sin(uTime * 0.7 + ph * 30.0) * 1.2; p.z += cos(uTime * 0.5 + ph * 20.0) * 1.2;',
        '  p = mod(p - uCam + uBox * 0.5, uBox) + uCam - uBox * 0.5;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = max(-mv.z, 0.1);',
        '  gl_PointSize = clamp(0.11 * uScale / d, 1.0, 14.0); vA = smoothstep(uBox * 0.5, uBox * 0.3, d);',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: 'uniform float uA; varying float vA; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard; gl_FragColor = vec4(vec3(0.8, 0.85, 0.95) * (1.0 - r2) * vA * uA, 1.0); }'
    });
    var snow = new THREE.Points(sgeo, smat); snow.frustumCulled = false; snow.visible = false; snow.renderOrder = 6; scene.add(snow);

    // ================= 夜の明るさ・点灯式・演出 =================
    var EN = X['演出'] || {}, ONS = g(EN, '点灯の秒', 7), WVP = g(EN, '光の波の間かく(秒)', 22), SPP = g(EN, 'きらめきの間かく(秒)', 64), SPL = g(EN, 'きらめきの長さ(秒)', 9);
    var nightN = 0, onT = -1, t = 0, onTop = HTIP + 60, flash = 0, lastNow = 0;
    var tmpV = new THREE.Vector2(), manual = null;   // manual = 確かめ用(時間を手で進めて 動画を撮る)
    function night(nv) {
      var was = nightN; nightN = nv;
      var on = nv < 0.3 ? 0 : nv;
      U.uOn.value = on; pts.visible = on > 0;
      starM.emissiveIntensity = 0.12 + 1.15 * on; GLOWS.forEach(function (q) { q.visible = on > 0; });
      if (on > 0 && was < 0.3) {         // 点灯式: 下から上へ
        onT = 0; U.uOnH.value = -40;
        var p = host.getPos ? host.getPos() : null;
        if (p && host.hint && Math.hypot(p.x - A.TX, p.y - A.TY) < 1800) host.hint('🎄 タワーのクリスマス・イルミネーション 点灯');
      } else if (on === 0) { onT = -1; U.uOnH.value = -40; haloM.opacity = rayM.opacity = 0; GLOWS.forEach(function (q) { q.material.opacity = 0; }); snow.visible = false; }
    }
    function tick(dt) {
      if (U.uOn.value === 0) { snow.visible = false; lastNow = 0; return; }
      var now = performance.now() / 1000; dt = lastNow ? Math.min(2.0, Math.max(0, now - lastNow)) : dt; lastNow = now;   // 画面が重くても 時計どおりに進める
      if (manual) { dt = manual.t - t; t = manual.t; onT = manual.on; } else t += dt;
      U.uTime.value = t;
      renderer.getDrawingBufferSize(tmpV); U.uScale.value = tmpV.y / (2 * Math.tan(camera.fov * Math.PI / 360));
      var pr = renderer.getPixelRatio(); U.uMinPx.value = 2.0 * pr; U.uMaxPx.value = 72 * pr;
      if (scene.fog && scene.fog.color) { U.uFogC.value.copy(scene.fog.color); U.uFogN.value = scene.fog.near; U.uFogF.value = scene.fog.far; }
      // 点灯式
      var ceremony = onT >= 0 && onT < ONS + 2.5;
      if (onT >= 0) { if (!manual) onT += dt; U.uOnH.value = -40 + (onTop + 40) * Math.min(1, onT / ONS); if (onT > ONS && onT - dt <= ONS) flash = 1; }
      // 光の波(下から上へ)・きらめき
      var wp = t % WVP; U.uWaveH.value = (!ceremony && wp < 5.5) ? lerp(-60, HTIP + 60, wp / 5.5) : -1e4;
      var sp = t % SPP; U.uSpark.value = (!ceremony && sp > SPP - SPL) ? Math.min(1, (SPP - sp) / 1.0, (sp - (SPP - SPL)) / 1.0) : 0;
      // 星
      flash = Math.max(0, flash - dt * 0.6);
      var starOn = U.uOn.value * (onT < 0 ? 1 : Math.min(1, Math.max(0, (U.uOnH.value - HTIP + 10) / 30)));
      var dS = camera.position.distanceTo(starWP), nearK = Math.min(1, Math.max(0.08, (dS - 60) / 500));   // 近くでは まぶしすぎないように
      haloM.opacity = starOn * (0.75 + 0.1 * Math.sin(t * 1.7)) * (0.35 + 0.65 * nearK) + flash * 0.8; rayM.opacity = (starOn * 0.55 + flash) * nearK; rayM.rotation = t * 0.05;
      var cd = Math.hypot(camera.position.x - A.TX, -camera.position.z - A.TY); var gA = U.uOn.value * GLA * Math.min(1, Math.max(0, (cd - 120) / 400));   // 近くでは消す
      GLOWS.forEach(function (q) { q.material.opacity = gA * Math.min(1, Math.max(0, (U.uOnH.value - q.userData.h + 20) / 60)); });   // 点灯に合わせて 下から
      var hs = 1 + flash * 0.9; halo.scale.set(HALO * hs, HALO * hs, 1);
      // 雪: タワーの近くで、地面より上にいるとき
      var cp = camera.position, dT = Math.hypot(cp.x - A.TX, -cp.z - A.TY), above = cp.y > hTerr(cp.x, -cp.z) - 1.5;
      var sa = U.uOn.value > 0 && above ? Math.max(0, Math.min(1, (SNR - dT) / 150)) : 0;
      snow.visible = FURU && sa > 0; SU.uA.value = sa; SU.uCam.value.copy(cp);
    }
    return { night: night, tick: tick, count: NBULB, star: starG, points: pts, snow: snow, dbg: function (tt, ot) { manual = tt === null ? null : { t: tt, on: ot }; }, info: function () { return { bulbs: POS.length / 3, on: U.uOn.value, onH: U.uOnH.value, snow: snow.visible }; } };
  } };
})();
