/* オブラ・エテルナ 岬の崖の「洞窟の迷路」(2026-11-26 ノブさん・まず形だけ)
   「断崖絶壁に、地形を生かした洞窟のような迷路の建物。めちゃめちゃおしゃれ。風が通って光も入る。
    地下にも上にも階があって、外へ出た所にテラスがいくつも。すごく いびつな くねくねの大きな観葉植物」
   岬の北の崖に切れこむ谷(dodai_land.py の GORGE)の両がわの壁に、
   通路(5段)・坂・橋・まるい小部屋・張り出したテラス・らせんの塔(谷の底〜崖の上より高い所)を重ねる。 */
(function () {
  'use strict';
  window.OBRA_gake = { build: function (host, K) {
    var THREE = host.THREE, scene = host.scene, V = host.V, hex = host.hex, Geo = host.Geo, hTerr = host.hTerrain, W = host.W, rr = K.rnd(4242);
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function lerp(a, b, t) { return a + (b - a) * t; }
    var TAU = Math.PI * 2, PL = { g: null, leaves: [] }, B0 = K.BLOCK.length, S0 = K.SURF.length;
    // 谷のまん中の線を 3m ごとに
    var G = W.gorge, C = [];
    for (var i = 1; i < G.length; i++) {
      var a = G[i - 1], b = G[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 3));
      for (var k = 0; k < n; k++) C.push([lerp(a[0], b[0], k / n), lerp(a[1], b[1], k / n)]);
    }
    C.push(G[G.length - 1]);
    C = C.map(function (p, j) {
      var q = C[Math.min(j + 2, C.length - 1)], o = C[Math.max(j - 2, 0)], tx = q[0] - o[0], ty = q[1] - o[1], l = Math.hypot(tx, ty) || 1;
      return { x: p[0], y: p[1], tx: tx / l, ty: ty / l, nx: -ty / l, ny: tx / l };
    });
    function wallD(c, side, z) { for (var d = 2; d < 44; d += 0.5) { if (hTerr(c.x + c.nx * side * d, c.y + c.ny * side * d) > z + 0.6) return d; } return null; }
    function at(c, side, d) { return [c.x + c.nx * side * d, c.y + c.ny * side * d]; }

    var plaster = hex('#efe4d2'), sand = hex('#e2d2b4'), rail = hex('#f6f0e6'), warm = hex('#d9b48e');
    var deck = new Geo(), walls = new Geo(), plain = new Geo(), lampG = [];
    var LEVELS = [15, 27, 39, 51, 62], GAL = {};

    // ---------- 通路(各段・両がわ) ----------
    LEVELS.forEach(function (z, li) {
      [-1, 1].forEach(function (side) {
        var run = [], best = [];
        C.forEach(function (c, j) {
          if (j > C.length - 9) { if (run.length > best.length) best = run; run = []; return; }   // 谷のいちばん奥は、らせんの塔の場所
          var wd = wallD(c, side, z);
          if (wd !== null && wd < 40) run.push({ j: j, wd: wd, D: Math.max(2.4, wd - 8.5) }); else { if (run.length > best.length) best = run; run = []; }
        });
        if (run.length > best.length) best = run;
        if (best.length < 4) return;
        for (var s = 0; s < 2; s++) best.forEach(function (q, m) { var p = best[Math.max(0, m - 1)], nn = best[Math.min(best.length - 1, m + 1)]; q.D2 = (p.D + q.D * 2 + nn.D) / 4; q.wd2 = (p.wd + q.wd * 2 + nn.wd) / 4; });
        best.forEach(function (q) { q.D = q.D2; q.wd = q.wd2; q.p = at(C[q.j], side, q.D); });
        var pts = best.map(function (q) { return q.p; });
        var sf = K.surfPath(pts, 3.6, z);
        GAL[li + ':' + side] = best;
        K.ribbon(deck, sf, sand, 0.9, side > 0 ? 'R' : 'L', rail);
        best.forEach(function (q, m) { if (m % 4 === 2) lampG.push([q.p[0], q.p[1], z + 2.6]); });
      });
    });
    function galEnds(li, side) { var g = GAL[li + ':' + side]; return g ? [g[0], g[g.length - 1]] : null; }

    // ---------- まるい小部屋(壁と通路のあいだ・入口は通路側・天井に丸い光の穴) ----------
    var podN = 0;
    Object.keys(GAL).forEach(function (key) {
      var li = +key.split(':')[0], side = +key.split(':')[1], z = LEVELS[li], g = GAL[key];
      for (var m = 2; m < g.length - 2; m += 5) {
        var q = g[m], c = C[q.j], depth = q.wd + 1.2 - (q.D + 1.8);
        if (depth < 5.5) continue;
        var dc = q.D + 1.8 + depth / 2, ctr = at(c, side, dc), w = 9, hgt = 4.4;
        var ang = Math.atan2(c.ty, c.tx), ca = Math.cos(ang), sa = Math.sin(ang), outer = [], inner = [];
        for (var t = 0; t < 20; t++) {
          var th = t / 20 * TAU, ex = Math.cos(th), ey = Math.sin(th), pw = 2 / 3.2;
          var u = Math.sign(ex) * Math.pow(Math.abs(ex), pw) * w / 2, v = Math.sign(ey) * Math.pow(Math.abs(ey), pw) * depth / 2;
          outer.push([ctr[0] + u * ca - v * sa * side, ctr[1] + u * sa + v * ca * side, v]);
        }
        var poly = outer.map(function (p) { return [p[0], p[1]]; });
        K.surfPoly(poly, z);
        K.slab(plain, poly, z + 0.02, warm, 0);
        // 壁(通路がわは大きく開ける)・屋根は輪(まん中に光の穴)
        var col = [plaster[0] * (0.96 + rr() * 0.04), plaster[1] * (0.95 + rr() * 0.04), plaster[2] * (0.93 + rr() * 0.05)];
        for (t = 0; t < 20; t++) {
          var A = outer[t], B = outer[(t + 1) % 20];
          if (A[2] < -depth * 0.18 && B[2] < -depth * 0.18) continue;       // 入口
          walls.quad(V(A[0], A[1], z), V(B[0], B[1], z), V(B[0], B[1], z + hgt), V(A[0], A[1], z + hgt), [0, 0], [1, 0], [1, 1], [0, 1], col);
          walls.quad(V(B[0], B[1], z), V(A[0], A[1], z), V(A[0], A[1], z + hgt), V(B[0], B[1], z + hgt), [0, 0], [1, 0], [1, 1], [0, 1], [col[0] * 0.92, col[1] * 0.9, col[2] * 0.86]);
          K.blockPoly([[A[0], A[1]], [B[0], B[1]], [lerp(B[0], ctr[0], 0.06), lerp(B[1], ctr[1], 0.06)], [lerp(A[0], ctr[0], 0.06), lerp(A[1], ctr[1], 0.06)]], z - 0.5, z + hgt);
        }
        var rh = 1.7;
        for (t = 0; t < 20; t++) {
          var A2 = outer[t], B2 = outer[(t + 1) % 20], ia = t / 20 * TAU, ib = (t + 1) / 20 * TAU;
          var I1 = [ctr[0] + Math.cos(ia) * rh, ctr[1] + Math.sin(ia) * rh], I2 = [ctr[0] + Math.cos(ib) * rh, ctr[1] + Math.sin(ib) * rh];
          walls.quad(V(A2[0], A2[1], z + hgt), V(B2[0], B2[1], z + hgt), V(I2[0], I2[1], z + hgt + 0.9), V(I1[0], I1[1], z + hgt + 0.9), [0, 0], [1, 0], [1, 1], [0, 1], col);
          walls.quad(V(B2[0], B2[1], z + hgt - 0.3), V(A2[0], A2[1], z + hgt - 0.3), V(I1[0], I1[1], z + hgt + 0.6), V(I2[0], I2[1], z + hgt + 0.6), [0, 0], [1, 0], [1, 1], [0, 1], [col[0] * 0.85, col[1] * 0.82, col[2] * 0.78]);
        }
        lampG.push([ctr[0], ctr[1], z + 3.4]);
        if (podN++ % 2 === 0) plant(ctr[0] + ca * 2.2, ctr[1] + sa * 2.2, z, 2.2 + rr() * 1.2);
      }
    });

    // ---------- 張り出したテラス(谷のほうへ・半円) ----------
    Object.keys(GAL).forEach(function (key) {
      var li = +key.split(':')[0], side = +key.split(':')[1], z = LEVELS[li], g = GAL[key];
      for (var m = 4; m < g.length - 1; m += 7) {
        var q = g[m], c = C[q.j]; if (q.D < 5.5) continue;
        var ctr = at(c, side, q.D - 2.4), poly = [];
        for (var t = 0; t <= 14; t++) { var th = Math.PI * t / 14, u = Math.cos(th) * 4.2, v = -Math.sin(th) * 3.4; poly.push([ctr[0] + c.tx * u + c.nx * side * v, ctr[1] + c.ty * u + c.ny * side * v]); }
        K.surfPoly(poly, z); K.slab(deck, poly, z, sand, 0.8);
        for (t = 0; t < 14; t++) { var A = poly[t], B = poly[t + 1]; plain.quad(V(A[0], A[1], z), V(B[0], B[1], z), V(B[0], B[1], z + 1.0), V(A[0], A[1], z + 1.0), [0, 0], [1, 0], [1, 1], [0, 1], rail); plain.quad(V(B[0], B[1], z), V(A[0], A[1], z), V(A[0], A[1], z + 1.0), V(B[0], B[1], z + 1.0), [0, 0], [1, 0], [1, 1], [0, 1], rail); }
        plant(ctr[0] - c.nx * side * 1.5, ctr[1] - c.ny * side * 1.5, z, 2.6 + rr() * 2);
      }
    });

    // ---------- 浜がわ(崖の外)へ大きく張り出すテラス ----------
    Object.keys(GAL).forEach(function (key) {
      var li = +key.split(':')[0], side = +key.split(':')[1], z = LEVELS[li]; if (li > 2) return;
      var q = GAL[key][0], c = C[q.j], ctr = [q.p[0] - c.tx * 6 + c.nx * side * 3, q.p[1] - c.ty * 6 + c.ny * side * 3], poly = [];
      for (var t = 0; t < 22; t++) { var th = t / 22 * TAU, r = 1 + 0.12 * Math.sin(th * 3 + li); poly.push([ctr[0] + Math.cos(th) * 7.5 * r, ctr[1] + Math.sin(th) * 6 * r]); }
      K.surfPoly(poly, z); K.slab(deck, poly, z, sand, 1.1);
      for (t = 0; t < 22; t++) { var A = poly[t], B = poly[(t + 1) % 22]; var dd = Math.hypot((A[0] + B[0]) / 2 - q.p[0], (A[1] + B[1]) / 2 - q.p[1]); if (dd < 4) continue; plain.quad(V(A[0], A[1], z), V(B[0], B[1], z), V(B[0], B[1], z + 1.0), V(A[0], A[1], z + 1.0), [0, 0], [1, 0], [1, 1], [0, 1], rail); plain.quad(V(B[0], B[1], z), V(A[0], A[1], z), V(A[0], A[1], z + 1.0), V(B[0], B[1], z + 1.0), [0, 0], [1, 0], [1, 1], [0, 1], rail); }
      var con = K.surfPath([q.p, ctr], 3.6, z); K.ribbon(deck, con, sand, 0.9, false);
      plant(ctr[0] + 2, ctr[1] - 1, z, 4 + rr() * 2.5); plant(ctr[0] - 3, ctr[1] + 1.5, z, 3 + rr() * 2);
    });

    // ---------- 坂(段と段をつなぐ・ジグザグ) ----------
    for (var li = 0; li < LEVELS.length - 1; li++) {
      var side = li % 2 ? -1 : 1, g0 = GAL[li + ':' + side], g1 = GAL[(li + 1) + ':' + side];
      if (!g0 || !g1) { side = -side; g0 = GAL[li + ':' + side]; g1 = GAL[(li + 1) + ':' + side]; }
      if (!g0 || !g1) continue;
      var j0 = Math.max(g0[0].j, g1[0].j), j1 = Math.min(g0[g0.length - 1].j, g1[g1.length - 1].j);
      var south = li % 2 === 0, n = 12, js = south ? [j1 - n, j1] : [j0 + n, j0];
      if (js[0] < 0 || js[0] >= C.length || Math.abs(js[1] - js[0]) < 6) continue;
      var pts = [], hs = [];
      for (var k = 0; k <= n; k++) {
        var j = Math.round(lerp(js[0], js[1], k / n)), t = k / n, z = lerp(LEVELS[li], LEVELS[li + 1], t), c = C[j];
        var wd = wallD(c, side, z) || 20, D = Math.max(2.4, wd - 8.5) - 3.9;
        pts.push(at(c, side, D)); hs.push(z);
      }
      var sf = K.surfPath(pts, 3.6, hs);
      var dirSign = south ? 1 : -1, rs = (side * dirSign) > 0 ? 'L' : 'R';
      K.ribbon(deck, sf, warm, 0.7, rs, rail);
    }
    // ---------- 橋(谷をわたる) ----------
    LEVELS.forEach(function (z, li) {
      var a = GAL[li + ':-1'], b = GAL[li + ':1']; if (!a || !b) return;
      var jm = Math.round((Math.max(a[0].j, b[0].j) + Math.min(a[a.length - 1].j, b[b.length - 1].j)) / 2) + (li % 2 ? 4 : -4);
      var qa = a.filter(function (q) { return q.j === jm; })[0], qb = b.filter(function (q) { return q.j === jm; })[0]; if (!qa || !qb) return;
      var sf = K.surfPath([qa.p, qb.p], 3.0, z); K.ribbon(deck, sf, plaster, 0.6, true, rail);
    });

    // ---------- らせんの塔(谷の底 → 各段 → 崖の上より 12m 高い屋上) ----------
    var cE = C[C.length - 3], TXc = cE.x - cE.tx * 4, TYc = cE.y - cE.ty * 4, zb = hTerr(TXc, TYc), ztop = 86, pitch = 12, r0 = 3.6, r1 = 7.4;
    var turns = (ztop - zb) / pitch, hp = [], hh = [];
    for (var s2 = 0; s2 <= turns * 48; s2++) { var th = s2 / 48 * TAU, zz = zb + s2 / 48 * pitch; hp.push([TXc + Math.cos(th) * (r0 + r1) / 2, TYc + Math.sin(th) * (r0 + r1) / 2]); hh.push(zz); }
    var helix = K.surfPath(hp, r1 - r0, hh); K.ribbon(deck, helix, plaster, 0.6, 'R', rail);
    var core = new THREE.Mesh(new THREE.CylinderGeometry(r0 - 0.2, r0, ztop - zb + 4, 24), K.lam({ color: 0xf2ebe0 })); core.position.set(TXc, (ztop + zb) / 2 + 2, -TYc); core.castShadow = core.receiveShadow = true; scene.add(core);
    K.blockPoly((function () { var p = []; for (var t = 0; t < 16; t++) p.push([TXc + Math.cos(t / 16 * TAU) * (r0 - 0.2), TYc + Math.sin(t / 16 * TAU) * (r0 - 0.2)]); return p; })(), -99, 999);
    // 屋上(上の階)と、崖の上(平ら)へおりる道
    var roof = []; for (var t = 0; t < 24; t++) roof.push([TXc + Math.cos(t / 24 * TAU) * 9.5, TYc + Math.sin(t / 24 * TAU) * 9.5]);
    var endA = turns * TAU, ex = TXc + Math.cos(endA) * 5.5, ey = TYc + Math.sin(endA) * 5.5;
    K.surfPoly(roof, ztop + 4); K.slab(deck, roof, ztop + 4, sand, 1.0);
    var h0u = hh[hh.length - 1], upP = [], upH = []; for (var ua = 0; ua <= 25; ua++) { var aa = endA + ua * 0.1; upP.push([TXc + Math.cos(aa) * 5.5, TYc + Math.sin(aa) * 5.5]); upH.push(lerp(h0u, ztop + 4, ua / 25)); } var up = K.surfPath(upP, 3.2, upH);   // 2026-11-30 総点検(つなぎ目): らせんの続きの坂で 屋上へ(前は 短いまっすぐの坂が らせんと重なって 1.5m の段になり 屋上へ上がれなかった) K.ribbon(deck, up, warm, 0.5, true, rail);
    for (t = 0; t < 24; t++) { var A = roof[t], B = roof[(t + 1) % 24]; plain.quad(V(A[0], A[1], ztop + 4), V(B[0], B[1], ztop + 4), V(B[0], B[1], ztop + 5.1), V(A[0], A[1], ztop + 5.1), [0, 0], [1, 0], [1, 1], [0, 1], rail); plain.quad(V(B[0], B[1], ztop + 4), V(A[0], A[1], ztop + 4), V(A[0], A[1], ztop + 5.1), V(B[0], B[1], ztop + 5.1), [0, 0], [1, 0], [1, 1], [0, 1], rail); }
    var canopy = new THREE.Mesh(new THREE.SphereGeometry(6.5, 24, 10, 0, TAU, 0, Math.PI / 2), K.lam({ color: 0xf6f0e6, side: THREE.DoubleSide })); canopy.scale.y = 0.45; canopy.position.set(TXc, ztop + 8.5, -TYc); canopy.castShadow = true; scene.add(canopy);
    for (t = 0; t < 5; t++) { var pa = t / 5 * TAU, col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.3, 4.5, 8), K.lam({ color: 0xe9dcc6 })); col2.position.set(TXc + Math.cos(pa) * 6, ztop + 6.25, -(TYc + Math.sin(pa) * 6)); scene.add(col2); }
    // 崖の上の平らな所へ: 屋上からのびる橋(下りの坂)
    var dir = Math.atan2(-cE.ty, -cE.tx) + Math.PI, bx2 = TXc + Math.cos(dir) * 9.5, by2 = TYc + Math.sin(dir) * 9.5, gx = TXc + Math.cos(dir) * 40, gy = TYc + Math.sin(dir) * 40;
    var br = K.surfPath([[bx2, by2], [gx, gy]], 3.4, [ztop + 4, hTerr(gx, gy) + 0.1]); K.ribbon(deck, br, plaster, 0.8, true, rail);
    // 塔のらせんと各段の通路をつなぐ短い橋
    LEVELS.forEach(function (z, li2) {
      var s3 = (z - zb) / pitch * TAU, hx = TXc + Math.cos(s3) * r1, hy = TYc + Math.sin(s3) * r1, bestQ = null, bd = 1e9;
      [-1, 1].forEach(function (sd) { (GAL[li2 + ':' + sd] || []).forEach(function (q) { var d = Math.hypot(q.p[0] - hx, q.p[1] - hy); if (d < bd) { bd = d; bestQ = q; } }); });
      if (bestQ && bd < 40) { var sf = K.surfPath([[TXc + Math.cos(s3) * (r1 - 1), TYc + Math.sin(s3) * (r1 - 1)], bestQ.p], 3.0, z); K.ribbon(deck, sf, plaster, 0.6, true, rail); }
    });
    // 谷の底: 浅い水の池と、飛び石
    var pool = new THREE.Mesh(new THREE.CircleGeometry(1, 28), new THREE.MeshPhongMaterial({ color: 0x3fc1c0, transparent: true, opacity: 0.8, shininess: 90 }));
    var pc = C[Math.round(C.length * 0.45)]; pool.rotation.x = -Math.PI / 2; pool.scale.set(7, 4.5, 1); pool.position.set(pc.x, hTerr(pc.x, pc.y) + 0.12, -pc.y); scene.add(pool);
    [0.25, 0.6, 0.8].forEach(function (f) { var cc = C[Math.round(C.length * f)]; plant(cc.x + cc.nx * 4, cc.y + cc.ny * 4, hTerr(cc.x + cc.nx * 4, cc.y + cc.ny * 4), 6 + rr() * 3); });

    K.addMesh(deck, K.lam({ vertexColors: true }));
    K.addMesh(walls, K.lam({ vertexColors: true }));
    K.addMesh(plain, K.lam({ vertexColors: true, side: THREE.DoubleSide }));
    // あかり(夜にともる)
    var lm = K.lam({ color: 0xfff0d0, emissive: 0xffc070, emissiveIntensity: 0 }); K.NIGHT.push([lm, 1.6]);
    var li3 = new THREE.InstancedMesh(new THREE.SphereGeometry(0.28, 8, 6), lm, lampG.length), mm = new THREE.Matrix4();
    lampG.forEach(function (q, n2) { mm.makeTranslation(q[0], q[2], -q[1]); li3.setMatrixAt(n2, mm); }); scene.add(li3);
    finishPlants();
    // 道にかかる当たり判定は外す(どの通路・坂・橋も、端から端まで歩けるように)
    (function () {
      var paths = K.SURF.slice(S0).filter(function (sf) { return sf.pts && sf.pts.length > 1; });
      for (var bi = K.BLOCK.length - 1; bi >= B0; bi--) {
        var bl = K.BLOCK[bi], hit = false;
        for (var pi = 0; pi < paths.length && !hit; pi++) {
          var sf = paths[pi], P = sf.pts, bb = bl.bb, pb = sf.bb;
          if (bb[2] < pb[0] || bb[0] > pb[2] || bb[3] < pb[1] || bb[1] > pb[3]) continue;
          for (var k = 1; k < P.length && !hit; k++) {
            var A = P[k - 1], B = P[k], L = Math.hypot(B[0] - A[0], B[1] - A[1]) || 1, nx = -(B[1] - A[1]) / L, ny = (B[0] - A[0]) / L;
            for (var t = 0; t <= L && !hit; t += 0.5) {
              var cx = A[0] + (B[0] - A[0]) * t / L, cy = A[1] + (B[1] - A[1]) * t / L, h = sf.hAt(sf.acc[k - 1] + t);
              if (h < bl.z0 - 0.6 || h > bl.z1) continue;
              for (var o = -0.4; o <= 0.41; o += 0.4) { if (bl.f(cx + nx * sf.w * o, cy + ny * sf.w * o)) { hit = true; break; } }
            }
          }
        }
        if (hit) K.BLOCK.splice(bi, 1);
      }
    })();

    // ---------- 岬の先: 古い砦と赤い灯台(サーフィンの浜を見守る) ----------
    var hx0 = W.head[0] - 150, hy0 = W.head[1] + 5, hz0 = hTerr(hx0, hy0), fort = new Geo(), stone = hex('#c9bca0');
    [[0, 15, 30, 3], [0, -15, 30, 3], [15, 0, 3, 30], [-15, 0, 3, 30]].forEach(function (q) { K.bx(fort, hx0 + q[0], hy0 + q[1], hz0 - 2, hz0 + 6, q[2], q[3], 0, stone); K.blockPoly(K.rectPts(hx0 + q[0], hy0 + q[1], q[2] + 0.5, q[3] + 0.5, 0), -99, 999); });
    K.bx(fort, hx0, hy0, hz0 - 1, hz0 + 14, 4.4, 4.4, 0, hex('#c2412f')); K.bx(fort, hx0, hy0, hz0 + 14, hz0 + 16.5, 3.2, 3.2, 0, hex('#f2efe6'));
    K.blockPoly(K.rectPts(hx0, hy0, 5, 5, 0), -99, 999);
    K.addMesh(fort, K.lam({ vertexColors: true }));
    var lighthouse = new THREE.PointLight(0xffe0a0, 0, 260, 2); lighthouse.position.set(hx0, hz0 + 15.5, -hy0); scene.add(lighthouse);
    var lhM = K.lam({ color: 0xfff2c8, emissive: 0xffd080, emissiveIntensity: 0 }); K.NIGHT.push([lhM, 2]);
    var lhB = new THREE.Mesh(new THREE.SphereGeometry(1.0, 10, 8), lhM); lhB.position.set(hx0, hz0 + 15.4, -hy0); scene.add(lhB);

    // ---------- 大きな砂浜の波(沖から白い波が寄せてくる) ----------
    // 波は umi.js に引っ越し(2026-11-27 浜の形を変えたため)

    // ===== くねくねの大きな観葉植物 =====
    function plant(x, y, z, s) {
      if (!PL.g) PL.g = new Geo();
      var nT = 2 + Math.floor(rr() * 3), bark = hex('#7a6a58');
      for (var t2 = 0; t2 < nT; t2++) {
        var pts2 = [], rads = [], a0 = rr() * TAU, lean = 0.35 + rr() * 0.6, wob = 1.5 + rr() * 2.5, ph = rr() * TAU, hgt = s * (0.8 + rr() * 0.6);
        for (var k2 = 0; k2 <= 9; k2++) {
          var u = k2 / 9, r = s * lean * u + Math.sin(u * wob * Math.PI + ph) * s * 0.18;
          pts2.push([x + Math.cos(a0 + u * 1.2) * r, y + Math.sin(a0 + u * 1.2) * r, z + hgt * (u + 0.25 * Math.sin(u * 3 + ph) * u)]);
          rads.push(s * 0.07 * (1 - u * 0.75));
        }
        tubeP(PL.g, pts2, rads, bark);
        var tip = pts2[pts2.length - 1];
        for (var l = 0; l < 14; l++) PL.leaves.push([tip[0], tip[1], tip[2], rr() * TAU, -0.2 + rr() * 1.4, s * (0.35 + rr() * 0.35)]);
        var mid = pts2[5];
        for (l = 0; l < 6; l++) PL.leaves.push([mid[0], mid[1], mid[2], rr() * TAU, rr() * 0.9, s * (0.25 + rr() * 0.2)]);
      }
      K.BLOCK.push({ bb: [x - 0.8, y - 0.8, x + 0.8, y + 0.8], z0: z - 1, z1: z + 3, f: function (px, py) { return Math.hypot(px - x, py - y) < 0.7; } });
    }
    function tubeP(geo, pts, rads, col) {
      var seg = 6, rings = [];
      for (var i2 = 0; i2 < pts.length; i2++) {
        var p = pts[i2], q = pts[Math.min(i2 + 1, pts.length - 1)], o = pts[Math.max(i2 - 1, 0)];
        var d = new THREE.Vector3(q[0] - o[0], q[2] - o[2], -(q[1] - o[1])).normalize(), ax = Math.abs(d.y) < 0.9 ? new THREE.Vector3(0, 1, 0) : new THREE.Vector3(1, 0, 0);
        var uu = new THREE.Vector3().crossVectors(d, ax).normalize(), vv = new THREE.Vector3().crossVectors(d, uu).normalize(), ring = [];
        for (var k3 = 0; k3 <= seg; k3++) { var t3 = k3 / seg * TAU; ring.push(new THREE.Vector3(p[0], p[2], -p[1]).addScaledVector(uu, Math.cos(t3) * rads[i2]).addScaledVector(vv, Math.sin(t3) * rads[i2])); }
        rings.push(ring);
      }
      for (i2 = 0; i2 < rings.length - 1; i2++) for (k3 = 0; k3 < seg; k3++) geo.quad(rings[i2][k3], rings[i2][k3 + 1], rings[i2 + 1][k3 + 1], rings[i2 + 1][k3], [0, 0], [1, 0], [1, 1], [0, 1], col);
    }
    function finishPlants() {
      if (!PL.g) return;
      K.addMesh(PL.g, K.lam({ vertexColors: true }));
      // 細長い葉(リボンのような葉が、先から四方へ弓なりに)
      var lg = new THREE.BufferGeometry(), lp = [], ln = [], lc = [];
      var GR = [hex('#2f6b3a'), hex('#3d7d40'), hex('#4f8a3c'), hex('#2a5e45'), hex('#6a9a3a')];
      PL.leaves.forEach(function (L2, n3) {
        var x = L2[0], y = L2[1], z = L2[2], az = L2[3], el = L2[4], len = L2[5], col = GR[n3 % GR.length], w2 = len * 0.12;
        var prev = null;
        for (var k4 = 0; k4 <= 4; k4++) {
          var u = k4 / 4, dd = len * u, droop = el - u * u * 1.1, px = x + Math.cos(az) * Math.cos(droop) * dd, py = y + Math.sin(az) * Math.cos(droop) * dd, pz = z + Math.sin(droop) * dd * 0.9 + (k4 ? 0 : 0);
          var ww = w2 * Math.sin(Math.PI * Math.min(0.95, u * 0.9 + 0.08)), sx = -Math.sin(az) * ww, sy = Math.cos(az) * ww;
          var cur = [[px - sx, py - sy, pz], [px + sx, py + sy, pz]];
          if (prev) {
            [prev[0], prev[1], cur[1], prev[0], cur[1], cur[0]].forEach(function (q) { lp.push(q[0], q[2], -q[1]); ln.push(0, 1, 0); lc.push(col[0], col[1], col[2]); });
          }
          prev = cur;
        }
      });
      lg.setAttribute('position', new THREE.Float32BufferAttribute(lp, 3)); lg.setAttribute('normal', new THREE.Float32BufferAttribute(ln, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(lc, 3));
      lg.computeVertexNormals();
      var lm2 = new THREE.Mesh(lg, K.lam({ vertexColors: true, side: THREE.DoubleSide })); lm2.castShadow = true; scene.add(lm2);
    }
    // ===== 波: 西の大きな砂浜の前に、寄せては消える白い波の帯 =====
    function surfWaves() {
      var x0 = -1180, x1 = -990, y0 = -140, y1 = 600;
      var geo = new THREE.PlaneGeometry(x1 - x0, y1 - y0, 1, 1); geo.rotateX(-Math.PI / 2);
      var u = { t: { value: 0 } };
      var mat = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false,
        vertexShader: 'varying vec2 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xz; gl_Position = projectionMatrix*viewMatrix*w; }',
        fragmentShader: 'uniform float t; varying vec2 vW;' +
          'float coast(float y){ return -1000.0 + 14.0*sin(y/170.0) + 6.0*sin(y/53.0); }' +
          'void main(){ float y = -vW.y; float d = coast(y) - vW.x; if (d < -2.0) discard;' +
          ' float ph = d/26.0 + t*0.16 + 0.15*sin(y/90.0); float f = fract(ph); float band = smoothstep(0.0,0.05,f)*(1.0-smoothstep(0.05,0.32,f));' +
          ' float fade = smoothstep(150.0, 60.0, d) * smoothstep(-2.0, 6.0, d);' +
          ' float shore = smoothstep(14.0, 0.0, d) * (0.55 + 0.45*sin(t*0.8 + y/40.0));' +
          ' float a = max(band*fade*0.85, shore*0.7) * (0.75 + 0.25*sin(y/23.0 + t));' +
          ' gl_FragColor = vec4(vec3(0.97,0.99,1.0), a); }' });
      var m = new THREE.Mesh(geo, mat); m.position.set((x0 + x1) / 2, 0.18, -(y0 + y1) / 2); m.renderOrder = 3; scene.add(m);
      K.TICKS.push(function (dt, t) { u.t.value = t; });
    }
  } };
})();
