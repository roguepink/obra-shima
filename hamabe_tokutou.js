/* オブラ・エテルナ 花火の浜の 特等席(2026-12-26 ノブさん「すごく 豪華な 形に」「座ったら 花火が きれいに」「花火を見ますか? の画面」「余計なものは うつさず 花火だけを 全部 おさまる 画角で」)
   1. 形: 赤い ビロードの 天がい・真ちゅうの 柱と 門・大理石の 床・王さまの ソファ・シャンデリア。南(花火のほう)は あけてある。
      材料は 2つだけ(布と石 = 1・金 = 1)。描く回数は 2回 ふえるだけ。
   2. 案内: 特等席に 入ると「花火を 見ますか?」。あとで を押しても、中に いる間は ボタンで 出せる。
   3. 花火だけの画面: 島の かわりに 花火の 粒だけを 別のカメラ(層 SOU)で 描く(島・海・人・ボタンは 出ない)。
      画角は、これから 開く玉の ひろがり(hamabe.js の fwHirogari)から 決める = ぜんぶ おさまる。
   hamabe_asobi.js から 呼ばれる: build(A, VIP, 部品) → tick / open。古い iPhone のため ES5 だけ。 */
(function () {
  'use strict';
  var A = null, THREE = null, H = null, TAU = Math.PI * 2, K = null;
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mul(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }

  // ================= 形 =================
  var AKA = [0.56, 0.05, 0.11], AKA2 = [0.4, 0.03, 0.08], KIN = [0.93, 0.71, 0.3], KIN2 = [0.72, 0.5, 0.18], ISHI = [0.95, 0.92, 0.86], ISHI2 = [0.62, 0.55, 0.5], KINARI = [0.97, 0.93, 0.84], MIDORI = [0.16, 0.32, 0.16];
  // まわして 作る形(柱・つぼ・脚): prof = [[半径, 高さ], …]。wave = [山の数, 深さ](カーテンの ひだ)
  function lathe(B, x, y, z, prof, seg, c, wave) {
    var cl = A.lin(c), rows = [], i, j, n = prof.length;
    for (j = 0; j < n; j++) {
      var a = prof[Math.max(0, j - 1)], b = prof[Math.min(n - 1, j + 1)], dr = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dr, dz) || 1, nr = dz / L, nz = -dr / L, row = [];
      for (i = 0; i <= seg; i++) {
        var th = i / seg * TAU, w = wave ? Math.cos(th * wave[0]) : 0, r = prof[j][0] * (1 + (wave ? w * wave[1] : 0)), sh = wave ? 0.78 + 0.22 * w : 1;
        row.push(B.v(x + Math.cos(th) * r, y + Math.sin(th) * r, z + prof[j][1], Math.cos(th) * nr, Math.sin(th) * nr, nz, [cl[0] * sh, cl[1] * sh, cl[2] * sh]));
      }
      rows.push(row);
    }
    for (j = 0; j + 1 < n; j++) for (i = 0; i < seg; i++) { B.t(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1]); B.t(rows[j][i], rows[j + 1][i + 1], rows[j + 1][i]); }
  }
  function flat(B, x0, x1, y0, y1, z, c) { B.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, null, [0, 0, 1]); }
  function frame(B, x0, x1, y0, y1, z, w, c) { flat(B, x0, x1, y0, y0 + w, z, c); flat(B, x0, x1, y1 - w, y1, z, c); flat(B, x0, x0 + w, y0, y1, z, c); flat(B, x1 - w, x1, y0, y1, z, c); }
  function roses(B, x, y, z, r, n, sd) {          // 花の たば(赤と 白の バラ・葉)
    var R = A.mulberry(sd), i;
    for (i = 0; i < n; i++) { var a = i * 2.399, q = Math.sqrt((i + 0.5) / n), px = x + Math.cos(a) * r * q, py = y + Math.sin(a) * r * q, pz = z + r * 0.75 * (1 - q * q) + R() * 0.03; B.sphere(px, py, pz, 0.055 + R() * 0.02, 6, 4, i % 3 === 1 ? KINARI : (i % 5 === 0 ? [0.86, 0.36, 0.44] : [0.72, 0.06, 0.13])); }
    for (i = 0; i < 6; i++) { var b = i / 6 * TAU + 0.3; B.sphere(x + Math.cos(b) * r * 0.95, y + Math.sin(b) * r * 0.95, z - 0.02, 0.06, 5, 3, MIDORI); }
  }
  function build(api, VIP, parts) {
    A = api; THREE = api.THREE; H = api.H;
    var X = VIP.X, z = VIP.z, g0 = VIP.g0, g1 = VIP.g1, i, j, k;
    var NB = new A.Batch(), KB = new A.Batch(), N = A.linB(NB), G = A.linB(KB), W0 = [1.0, 0.86, 0.6];
    var cx = 16.5, x0 = 14.5, x1 = 18.5, yB = -553.45, yF = -557.3;
    // --- 床: 大理石の いちまつ・金の ふち
    var ts = 0.6, xs, ys;
    for (xs = 14.1, i = 0; xs < 18.88; xs += ts, i++) for (ys = -553.12, j = 0; ys > -563.7; ys -= ts, j++) {
      var xe = Math.min(18.9, xs + ts), ye = ys - ts;
      if (!A.inDeck(xs + 0.02, ye + 0.02) || !A.inDeck(xe, ye + 0.02) || !A.inDeck(xs + 0.02, ys) || !A.inDeck(xe, ys)) continue;
      flat(N, xs + 0.006, xe - 0.006, ye + 0.006, ys - 0.006, z + 0.036, (i + j) % 2 ? mul(ISHI2, 0.94 + ((i * 7 + j * 3) % 5) * 0.03) : mul(ISHI, 0.94 + ((i * 5 + j * 11) % 5) * 0.015));
    }
    frame(G, 14.12, 18.88, -558.0, -553.14, z + 0.039, 0.05, KIN);
    // --- じゅうたん: 門 → ソファの前 → ソファ
    flat(N, 14.95, 18.05, -557.75, -554.0, z + 0.044, AKA); frame(G, 15.05, 17.95, -557.65, -554.1, z + 0.048, 0.05, KIN); frame(G, 15.2, 17.8, -557.5, -554.25, z + 0.048, 0.018, KIN);
    flat(N, 15.75, X + 0.7, g0 + 0.12, g1 - 0.12, z + 0.041, AKA); frame(G, 15.8, X + 0.65, g0 + 0.17, g1 - 0.17, z + 0.045, 0.04, KIN);
    // --- 柱4本(大理石 + 金の かざり)
    [[x0, yB + 0.05], [x1, yB + 0.05], [x0, yF], [x1, yF]].forEach(function (p, q) {
      lathe(KB, p[0], p[1], z, [[0.24, 0], [0.24, 0.1], [0.2, 0.13], [0.2, 0.2], [0.15, 0.27]], 16, KIN);
      lathe(NB, p[0], p[1], z, [[0.135, 0.26], [0.14, 1.2], [0.115, 2.95]], 24, ISHI, [12, 0.05]);
      lathe(KB, p[0], p[1], z, [[0.12, 2.9], [0.15, 2.95], [0.13, 3.0], [0.17, 3.1], [0.25, 3.24], [0.25, 3.34], [0.1, 3.36]], 16, KIN);
      lathe(KB, p[0], p[1], z, [[0.1, 3.42], [0.05, 3.55], [0.11, 3.68], [0.1, 3.78], [0.03, 3.9], [0.0, 4.1]], 10, KIN);
      A.addBlock(p[0], p[1], 0.26); A.bulb(A.LY, p[0], p[1], z + 4.12, [1.0, 0.86, 0.55], 0.4, 8, q / 4); A.deckLight(p[0], p[1], 0.35);
    });
    // --- 天がい(まん中が 高い 布の屋根): 外まわりを 40に 分けて、赤・こい赤の しまと 金の すじ
    var ex0 = x0 - 0.3, ex1 = x1 + 0.3, ey0 = yF - 0.3, ey1 = yB + 0.3, wX = ex1 - ex0, wY = ey1 - ey0, per = [], nx = 11, ny = 9, zr = z + 3.36, cyR = (ey0 + ey1) / 2;
    for (i = 0; i < nx; i++) per.push([ex0 + wX * i / nx, ey0]); for (i = 0; i < ny; i++) per.push([ex1, ey0 + wY * i / ny]); for (i = 0; i < nx; i++) per.push([ex1 - wX * i / nx, ey1]); for (i = 0; i < ny; i++) per.push([ex0, ey1 - wY * i / ny]);
    var S = [1, 0.8, 0.6, 0.4, 0.2, 0.05], np = per.length;
    function rp(p, s) { return [cx + (p[0] - cx) * s, cyR + (p[1] - cyR) * s, zr + 1.5 * Math.pow(1 - s, 1.55)]; }
    for (i = 0; i < np; i++) {
      var a = per[i], b = per[(i + 1) % np], cc = i % 2 ? AKA : mul(AKA, 0.72);
      for (j = 0; j + 1 < S.length; j++) N.quad(rp(a, S[j]), rp(b, S[j]), rp(b, S[j + 1]), rp(a, S[j + 1]), cc);
      if (i % 2 === 0) for (j = 0; j + 1 < S.length; j++) { var u0 = rp(a, S[j]), u1 = rp(a, S[j + 1]); u0[2] += 0.02; u1[2] += 0.02; G.beam(u0, u1, 0.022, 0.018, 4, KIN); }
      // たれ(半円の 布)と 金の ふさ
      var ox = b[1] === a[1] ? 0 : 1, no = [ox ? (a[0] > cx ? 1 : -1) : 0, ox ? 0 : (a[1] > cyR ? 1 : -1), 0];
      for (k = 0; k < 5; k++) {
        var f0 = k / 5, f1 = (k + 1) / 5, d0 = 0.16 + 0.17 * Math.sin(f0 * Math.PI), d1 = 0.16 + 0.17 * Math.sin(f1 * Math.PI), pa = [a[0] + (b[0] - a[0]) * f0, a[1] + (b[1] - a[1]) * f0], pb = [a[0] + (b[0] - a[0]) * f1, a[1] + (b[1] - a[1]) * f1];
        N.quad([pa[0], pa[1], zr - d0], [pb[0], pb[1], zr - d1], [pb[0], pb[1], zr], [pa[0], pa[1], zr], cc, null, no);
        G.quad([pa[0], pa[1], zr - d0 - 0.07], [pb[0], pb[1], zr - d1 - 0.07], [pb[0], pb[1], zr - d1], [pa[0], pa[1], zr - d0], k % 2 ? KIN : KIN2, null, no);
      }
      G.beam([a[0], a[1], zr], [b[0], b[1], zr], 0.045, 0.045, 6, KIN);
      if (i % 2 === 0) A.bulb(A.LY, a[0], a[1], zr + 0.07, i % 4 ? [1.0, 0.78, 0.42] : [1.0, 0.95, 0.88], 0.22, 8, i / np);
    }
    // てっぺんの 王冠
    var pk = rp(per[0], 0.05)[2] - 0.05;
    lathe(KB, cx, cyR, pk, [[0.3, 0], [0.3, 0.08], [0.2, 0.12], [0.24, 0.2], [0.27, 0.36]], 16, KIN);
    for (k = 0; k < 8; k++) { var ka = k / 8 * TAU; G.beam([cx + Math.cos(ka) * 0.26, cyR + Math.sin(ka) * 0.26, pk + 0.33], [cx + Math.cos(ka) * 0.31, cyR + Math.sin(ka) * 0.31, pk + 0.6], 0.05, 0.012, 5, KIN); G.sphere(cx + Math.cos(ka) * 0.31, cyR + Math.sin(ka) * 0.31, pk + 0.62, 0.04, 6, 4, KIN); }
    N.sphere(cx, cyR, pk + 0.36, 0.23, 12, 8, AKA); lathe(KB, cx, cyR, pk + 0.55, [[0.07, 0], [0.1, 0.08], [0.05, 0.16], [0.0, 0.36]], 10, KIN); A.bulb(A.LY, cx, cyR, pk + 0.95, [1.0, 0.92, 0.7], 0.7, 8, 0.3);
    // --- うしろの カーテン(ひだ)・金の すそ・花火の もよう
    var cn = 72, cy0 = yB + 0.02;
    function cur(q) { var x = x0 + 0.12 + (x1 - x0 - 0.24) * q / cn; return [x, cy0 + 0.045 * Math.sin(q * 1.05), 0.72 + 0.28 * Math.sin(q * 1.05 + Math.PI)]; }
    for (k = 0; k < cn; k++) { var c0 = cur(k), c1 = cur(k + 1), cs = mul(AKA, (c0[2] + c1[2]) / 2); N.quad([c0[0], c0[1], z + 0.16], [c1[0], c1[1], z + 0.16], [c1[0], c1[1], z + 3.3], [c0[0], c0[1], z + 3.3], cs, null, [0, -1, 0]); G.quad([c0[0], c0[1], z + 0.03], [c1[0], c1[1], z + 0.03], [c1[0], c1[1], z + 0.16], [c0[0], c0[1], z + 0.16], KIN, null, [0, -1, 0]); }
    A.addSeg(x0, cy0, x1, cy0, 0.12);
    for (k = 0; k < 20; k++) { var ra = k / 20 * TAU, r1 = k % 2 ? 0.34 : 0.5; G.beam([cx + Math.cos(ra) * 0.12, cy0 - 0.08, z + 2.42 + Math.sin(ra) * 0.12], [cx + Math.cos(ra) * r1, cy0 - 0.08, z + 2.42 + Math.sin(ra) * r1], 0.008, 0.02, 5, KIN); G.sphere(cx + Math.cos(ra) * (r1 + 0.05), cy0 - 0.08, z + 2.42 + Math.sin(ra) * (r1 + 0.05), 0.025, 5, 4, KIN); }
    G.sphere(cx, cy0 - 0.08, z + 2.42, 0.07, 8, 6, KIN);
    // しぼった カーテン(前の柱 2つ・うしろの柱 2つ)
    [[x0 + 0.05, yF + 0.36], [x1 - 0.05, yF + 0.36], [x0 + 0.3, yB - 0.3], [x1 - 0.3, yB - 0.3]].forEach(function (p) {
      lathe(NB, p[0], p[1], z, [[0.2, 0.06], [0.17, 0.5], [0.1, 1.1], [0.075, 1.25], [0.1, 1.4], [0.18, 2.1], [0.24, 2.8], [0.27, 3.3]], 32, AKA, [8, 0.2]);
      lathe(KB, p[0], p[1], z, [[0.09, 1.17], [0.115, 1.25], [0.09, 1.33]], 12, KIN); lathe(KB, p[0], p[1] - 0.11, z, [[0.012, 1.24], [0.03, 1.12], [0.02, 1.08], [0.045, 0.86]], 8, KIN);
    });
    // --- 王さまの ソファ(3人がけ・背が 高い・金の ふち)
    var sy = -554.5, sw = 2.7, P = parts.pillow, PL = function (px, py, pz, a1, b1, c1, c, e, t) { P(NB, px, py, pz, a1, b1, c1, c, e, t); };
    G.box(cx, sy, z + 0.13, sw + 0.06, 0.98, 0.07, 0, KIN);
    [-1, 0, 1].forEach(function (q) { [-1, 1].forEach(function (s) { lathe(KB, cx + q * (sw / 2 - 0.12), sy + s * 0.4, z, [[0.03, 0], [0.055, 0.04], [0.03, 0.08], [0.06, 0.14]], 8, KIN); }); });
    PL(cx, sy, z + 0.18, sw, 0.96, 0.24, AKA2, 0.22);
    for (k = -1; k <= 1; k++) {
      PL(cx + k * 0.78, sy - 0.1, z + 0.36, 0.78, 0.74, 0.2, AKA, 0.4);
      PL(cx + k * 0.82, sy + 0.34, z + 0.42, 0.84, 0.26, k ? 0.88 : 1.08, AKA, 0.36, -0.1);
      for (i = 0; i < 3; i++) for (j = 0; j < 3; j++) G.sphere(cx + k * 0.82 + (i - 1) * 0.22 + (j % 2 ? 0.09 : 0), sy + 0.195 + j * 0.028, z + 0.72 + j * 0.2, 0.017, 5, 4, KIN);
    }
    var top = [], tn = 28; for (k = 0; k <= tn; k++) { var tq = k / tn * 2 - 1; top.push([cx + tq * (sw / 2 - 0.02), sy + 0.44, z + 1.24 + 0.36 * Math.pow(Math.cos(tq * Math.PI / 2), 2) + 0.05 * Math.cos(tq * Math.PI * 3)]); }
    for (k = 1; k <= tn; k++) G.beam(top[k - 1], top[k], 0.045, 0.045, 8, KIN);
    for (k = 0; k <= tn; k += 4) G.sphere(top[k][0], top[k][1], top[k][2] + 0.03, 0.06, 8, 6, KIN);
    lathe(KB, cx, sy + 0.44, z + 1.62, [[0.12, 0], [0.1, 0.05], [0.13, 0.14], [0.05, 0.16], [0.03, 0.22], [0, 0.3]], 12, KIN); N.sphere(cx, sy + 0.38, z + 1.68, 0.05, 8, 6, [0.1, 0.3, 0.62]);
    [-1, 1].forEach(function (s) {
      var ax = cx + s * (sw / 2 - 0.06);
      PL(ax, sy - 0.02, z + 0.24, 0.24, 0.92, 0.42, AKA, 0.3); N.beam([ax + s * 0.03, sy - 0.46, z + 0.66], [ax + s * 0.03, sy + 0.42, z + 0.7], 0.125, 0.125, 14, AKA);
      G.beam([ax + s * 0.03, sy - 0.5, z + 0.66], [ax + s * 0.03, sy - 0.45, z + 0.66], 0.135, 0.135, 14, KIN, true); G.sphere(ax + s * 0.03, sy - 0.5, z + 0.66, 0.05, 8, 6, KIN2);
      PL(cx + s * 0.86, sy + 0.06, z + 0.54, 0.42, 0.15, 0.38, KIN, 0.5, -0.35); PL(cx + s * 0.55, sy + 0.0, z + 0.54, 0.34, 0.13, 0.3, KINARI, 0.5, -0.4);
    });
// あったかい 毛布(左の ひじかけに かけて、両がわへ たれる・ふさは 金)
    var bx = cx - sw / 2 + 0.03, bp = [[0.2, 0.5], [0.175, 0.62], [0.13, 0.76], [0.05, 0.84], [-0.05, 0.84], [-0.14, 0.76], [-0.175, 0.62], [-0.185, 0.46], [-0.19, 0.3], [-0.2, 0.18]], bn = 14;
    function bq(h, q) { var y = sy - 0.4 + 0.56 * q / bn, w = 0.012 * Math.sin(q * 1.35 + h * 0.5); return [bx + bp[h][0] + (bp[h][0] > 0 ? w : -w), y, z + bp[h][1] + (h > 1 && h < 6 ? w * 0.5 : 0)]; }
    for (i = 0; i < bn; i++) { for (j = 0; j + 1 < bp.length; j++) N.quad(bq(j, i), bq(j, i + 1), bq(j + 1, i + 1), bq(j + 1, i), mul(j === 7 ? KIN : KINARI, 0.9 + 0.1 * Math.sin(i * 1.35))); var f = bq(9, i), g = bq(9, i + 1); G.quad([f[0], f[1] + 0.006, f[2] - 0.06], [g[0], g[1] - 0.006, g[2] - 0.06], g, f, KIN, null, [-1, 0, 0]); }
    A.addRect(cx, sy, sw / 2 + 0.08, 0.56, 0, 0.04);
    // --- 足のせ(丸い)2つ
    [[15.2, -556.35], [17.8, -556.35]].forEach(function (p) { lathe(KB, p[0], p[1], z, [[0.3, 0.02], [0.32, 0.08], [0.29, 0.12]], 18, KIN); lathe(NB, p[0], p[1], z, [[0.29, 0.1], [0.34, 0.2], [0.34, 0.32], [0.28, 0.4], [0.12, 0.43], [0, 0.43]], 24, AKA, [12, 0.025]); G.sphere(p[0], p[1], z + 0.435, 0.03, 6, 4, KIN); A.addBlock(p[0], p[1], 0.36); });
    // --- 大理石の 机: 泡の 飲み物・グラス・3段の お皿(食べ物は 机の上)
    var tx = cx, ty = -556.6;
    lathe(KB, tx, ty, z, [[0.3, 0], [0.3, 0.04], [0.1, 0.09], [0.06, 0.18], [0.1, 0.26], [0.05, 0.32], [0.2, 0.43]], 16, KIN);
    lathe(NB, tx, ty, z, [[0.5, 0.43], [0.52, 0.45], [0.5, 0.48], [0, 0.48]], 28, ISHI); lathe(KB, tx, ty, z, [[0.51, 0.425], [0.535, 0.45], [0.51, 0.47]], 28, KIN);
    lathe(KB, tx - 0.24, ty + 0.05, z + 0.48, [[0.07, 0], [0.09, 0.08], [0.115, 0.2], [0.125, 0.21], [0.1, 0.2]], 14, [0.86, 0.84, 0.8]);
    N.beam([tx - 0.24, ty + 0.05, z + 0.56], [tx - 0.2, ty + 0.05, z + 0.76], 0.042, 0.04, 10, [0.1, 0.24, 0.14], true); G.beam([tx - 0.2, ty + 0.05, z + 0.76], [tx - 0.175, ty + 0.05, z + 0.89], 0.03, 0.016, 8, KIN, true);
    [[0.0, 0.26], [0.12, 0.3]].forEach(function (q) { lathe(NB, tx + q[0], ty + q[1], z + 0.48, [[0.035, 0], [0.006, 0.012], [0.006, 0.09], [0.026, 0.13], [0.03, 0.22]], 10, [0.98, 0.86, 0.56]); });
    [[0.17, 0.02], [0.12, 0.15], [0.075, 0.27]].forEach(function (q, h) { lathe(KB, tx + 0.22, ty - 0.04, z + 0.48 + q[1], [[0.02, 0], [q[0], 0.012], [q[0] + 0.008, 0.024], [0, 0.014]], 16, KIN); var m = [9, 6, 3][h]; for (i = 0; i < m; i++) { var fa = i / m * TAU; N.sphere(tx + 0.22 + Math.cos(fa) * q[0] * 0.7, ty - 0.04 + Math.sin(fa) * q[0] * 0.7, z + 0.48 + q[1] + 0.045, 0.03, 6, 5, [[0.78, 0.08, 0.12], [0.96, 0.9, 0.78], [0.5, 0.2, 0.4]][(i + h) % 3]); } });
    G.beam([tx + 0.22, ty - 0.04, z + 0.48], [tx + 0.22, ty - 0.04, z + 0.86], 0.008, 0.008, 6, KIN);
    A.addBlock(tx, ty, 0.55); A.deckLight(tx, ty, 0.35);
    // --- シャンデリア
    var hy = -555.6, hz = z + 2.78; G.beam([cx, hy, hz + 0.1], [cx, hy, zr + 1.0], 0.014, 0.014, 6, KIN); lathe(KB, cx, hy, hz, [[0, -0.32], [0.05, -0.26], [0.03, -0.16], [0.1, -0.06], [0.04, 0.06], [0.07, 0.16], [0.02, 0.28]], 12, KIN);
    for (k = 0; k < 10; k++) {
      var h0 = k / 10 * TAU, h1 = (k + 1) / 10 * TAU, R1 = 0.58, px = cx + Math.cos(h0) * R1, py = hy + Math.sin(h0) * R1;
      G.beam([px, py, hz], [cx + Math.cos(h1) * R1, hy + Math.sin(h1) * R1, hz], 0.016, 0.016, 5, KIN); G.beam([cx + Math.cos(h0) * 0.06, hy + Math.sin(h0) * 0.06, hz - 0.06], [px, py, hz], 0.012, 0.012, 5, KIN);
      G.beam([px, py, hz], [px, py, hz + 0.05], 0.04, 0.045, 7, KIN, true); N.beam([px, py, hz + 0.05], [px, py, hz + 0.16], 0.016, 0.016, 6, KINARI); A.bulb(A.LY, px, py, hz + 0.2, [1.0, 0.8, 0.48], 0.3, 0, k / 10);
      N.beam([px, py, hz - 0.03], [px, py, hz - 0.15], 0.022, 0.003, 4, [0.92, 0.96, 1.0]); A.bulb(A.LY, px, py, hz - 0.1, [0.9, 0.95, 1.0], 0.1, 8, k / 10);
    }
    A.bulb(A.LY, cx, hy, hz + 0.05, [1.0, 0.78, 0.46], 1.0, 0, 0); A.deckLight(cx, hy, 0.4);
    // --- 仕切り(金の くいと 赤い 太い ロープ)
    var posts = [VIP.yN - 0.2, -555.3, g1 + 0.0, g0, (g0 + VIP.yS) / 2, VIP.yS + 0.2];
    posts.forEach(function (py, q) {
      if (q === 2 || q === 3) return;
      lathe(KB, X, py, z, [[0.17, 0], [0.17, 0.03], [0.05, 0.08], [0.028, 0.14], [0.026, 0.84], [0.055, 0.9], [0.03, 0.95], [0.065, 1.02], [0.04, 1.08], [0, 1.1]], 12, KIN); A.addBlock(X, py, 0.18);
    });
    for (k = 0; k + 1 < posts.length; k++) { if (k === 2) continue; var pts = A.catenary([X, posts[k], z + 0.9], [X, posts[k + 1], z + 0.9], 0.2, 10); for (i = 1; i < pts.length; i++) N.beam(pts[i - 1], pts[i], 0.036, 0.036, 7, AKA); A.addSeg(X, posts[k], X, posts[k + 1], 0.1); }
    // --- 門(金の アーチ・バラ・「特等席」)
    var gm = (g0 + g1) / 2, gr = (g1 - g0) / 2;
    [g0, g1].forEach(function (py, q) { lathe(KB, X, py, z, [[0.2, 0], [0.2, 0.08], [0.13, 0.13], [0.13, 0.2], [0.07, 0.28], [0.06, 1.2], [0.085, 1.24], [0.06, 1.28], [0.055, 2.1], [0.11, 2.2], [0.06, 2.26]], 14, KIN); A.addBlock(X, py, 0.2); A.deckLight(X, py, 0.4); roses(N, X, py + (q ? 0.0 : 0.0), z + 2.24, 0.16, 12, 70 + q); });
    var arc = []; for (k = 0; k <= 18; k++) { var aa = Math.PI * k / 18; arc.push([X, gm - Math.cos(aa) * gr, z + 2.24 + Math.sin(aa) * gr * 0.92]); }
    for (k = 1; k <= 18; k++) { G.beam(arc[k - 1], arc[k], 0.05, 0.05, 8, KIN); A.bulb(A.LY, X + 0.07, arc[k][1], arc[k][2] + 0.05, W0, 0.22, 8, k / 18); }
    [3, 6, 12, 15].forEach(function (q, h) { roses(N, X, arc[q][1], arc[q][2], 0.12, 8, 90 + h); });
    lathe(KB, X, gm, z + 2.24 + gr * 0.92 + 0.03, [[0.13, 0], [0.11, 0.06], [0.15, 0.18], [0.04, 0.2], [0.03, 0.27], [0, 0.38]], 12, KIN);
    G.box(X, gm, z + 2.13, 0.05, 1.42, 0.42, 0, KIN); A.addSign('vip', [X + 0.03, gm - 0.67, z + 2.16], [X + 0.03, gm + 0.67, z + 2.16], 0.34, [1, 0, 0]);
    // --- バラの つぼ(背の ひくい・花火の じゃまを しない)と、手すりの前の 金の あかり
    [[18.35, -560.35, 1], [18.35, -556.55, 2], [14.7, -558.8, 3]].forEach(function (p) {
      lathe(KB, p[0], p[1], z, [[0.17, 0], [0.17, 0.05], [0.06, 0.12], [0.06, 0.2], [0.17, 0.36], [0.22, 0.54], [0.2, 0.6], [0.25, 0.65]], 16, KIN); roses(N, p[0], p[1], z + 0.66, 0.27, 24, p[2]); A.addBlock(p[0], p[1], 0.28); A.bulb(A.LY, p[0], p[1], z + 0.95, [1.0, 0.8, 0.5], 0.4, 4, 0); A.deckLight(p[0], p[1], 0.4);
    });
    // 材料(夜は シャンデリアの あかりで 色が 浮く)
    function glowing(m) { m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); }; return m; }
    var mN = glowing(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 18, specular: 0x2a1c18, emissive: 0xffdcb4, emissiveIntensity: 0, side: THREE.DoubleSide }));
    var mG = glowing(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 70, specular: 0xffe2a0, emissive: 0xffd890, emissiveIntensity: 0, side: THREE.DoubleSide }));
    A.warm(mN, 0.42); A.warm(mG, 0.55);
    TRI = (NB.I.length + KB.I.length) / 3; NB.mesh(mN, A.root, '特等席(布・大理石)'); KB.mesh(mG, A.root, '特等席(金)');
    SEAT = { x: cx, y: -555.6, yaw: Math.PI, pitch: 0.3 };
    makeUI();
  }
  var TRI = 0, SEAT = null;

  // ================= 案内と 花火だけの 画面 =================
  var UI = null, ON = false, CAM = null, FRM = null, idleT = 0, waitT = 0, asked = false, errN = 0;
  function el(tag, id, html) { var e = document.createElement(tag); if (id) e.id = id; if (html) e.innerHTML = html; return e; }
  function makeUI() {
    if (/[?&]satsuei=1/.test(location.search)) return;
    var st = document.createElement('style');
    st.textContent = [
      '#hmtkQ{position:fixed;inset:0;z-index:60;display:grid;place-items:center;background:rgba(6,6,16,.5);font-family:"Hiragino Mincho ProN","Yu Mincho",serif;-webkit-user-select:none;user-select:none}#hmtkQ[hidden],#hmtkV[hidden]{display:none}',
      '#hmtkQ .b{box-sizing:border-box;width:min(340px,calc(100vw - 32px));max-height:calc(100vh - 24px);overflow:auto;padding:22px 20px 18px;border-radius:18px;text-align:center;color:#fff1da;background:linear-gradient(180deg,#4a0f1c,#22060f);border:2px solid #e2b558;box-shadow:0 0 0 4px rgba(34,6,15,.9),0 0 0 5px rgba(226,181,88,.6),0 16px 44px rgba(0,0,0,.6)}',
      '#hmtkQ .c{color:#e9c06a;font-size:12px;letter-spacing:.24em;margin-bottom:8px}#hmtkQ h2{margin:0 0 6px;font-size:24px;letter-spacing:.06em;color:#ffe6b0;font-weight:700}#hmtkQ p{margin:0 0 14px;font-size:13px;line-height:1.7;color:#f0dcc0}',
      '#hmtkQ button,#hmtkQ select{box-sizing:border-box;display:block;width:100%;margin-top:9px;min-height:46px;border-radius:999px;border:1px solid rgba(226,181,88,.75);font:700 16px "Hiragino Sans",sans-serif;background:rgba(255,255,255,.07);color:#fff1da;padding:0 16px;text-align:center;text-align-last:center}',
      '#hmtkQ select{-webkit-appearance:none;appearance:none;font-size:16px;font-weight:600}#hmtkQ option{color:#222;background:#fff}#hmtkQ button.go{background:linear-gradient(180deg,#ffe9b4,#e7b24c);color:#3a1408;border-color:#ffe6ad}#hmtkQ button.no{border-color:transparent;background:none;min-height:40px;font-weight:600;opacity:.85}',
      '#hmtkV{position:fixed;inset:0;z-index:50;touch-action:none;-webkit-user-select:none;user-select:none}#hmtkV button{position:absolute;top:max(12px,env(safe-area-inset-top));min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(255,255,255,.28);background:rgba(10,12,26,.55);color:#fff;font:700 14px "Hiragino Sans",sans-serif;transition:opacity .6s}',
      '#hmtkV .bk{left:max(12px,env(safe-area-inset-left))}#hmtkV .sn{right:max(12px,env(safe-area-inset-right))}#hmtkV .ms{position:absolute;left:50%;bottom:calc(max(16px,env(safe-area-inset-bottom)) + 8px);transform:translateX(-50%);width:max-content;max-width:88vw;text-align:center;color:rgba(255,255,255,.8);font:600 13px/1.6 "Hiragino Sans",sans-serif;transition:opacity .6s}',
      '#hmtkV.q button,#hmtkV.q .ms{opacity:0}#hmtkV.q button{pointer-events:none}',
      '#hmtkK{position:fixed;inset:0;z-index:70;background:#03040c;opacity:0;pointer-events:none;transition:opacity .45s}#hmtkK.on{opacity:1}',
      'body.hmtk>*:not(#app):not(#hmtkV):not(#hmtkQ):not(#hmtkK):not(script):not(style):not(link){display:none !important}',
      'body.photo #hmtkQ{display:none}'
    ].join('\n');
    document.head.appendChild(st);
    var Q = el('div', 'hmtkQ', '<div class="b" role="dialog" aria-label="花火を見ますか"><div class="c">♛ 特等席 ♛</div><h2>花火を 見ますか?</h2><p></p><select aria-label="見る花火を えらぶ"></select><button type="button" class="go s1">🔊 音つきで 見る</button><button type="button" class="s0">🔇 音なしで 見る</button><button type="button" class="no">あとで</button></div>');
    var V = el('div', 'hmtkV', '<button type="button" class="bk">‹ もどる</button><button type="button" class="sn"></button><div class="ms"></div>'), B = el('div', 'hmtkK');
    Q.hidden = true; V.hidden = true; document.body.appendChild(V); document.body.appendChild(Q); document.body.appendChild(B);
    UI = { q: Q, v: V, k: B, sel: Q.querySelector('select'), p: Q.querySelector('p'), no: Q.querySelector('.no'), sn: V.querySelector('.sn'), ms: V.querySelector('.ms') };
    Q.querySelector('.s1').addEventListener('click', function () { A.fw.soundSet(true); go(); });
    Q.querySelector('.s0').addEventListener('click', function () { A.fw.soundSet(false); go(); });
    UI.no.addEventListener('click', function () { Q.hidden = true; if (ON) close(); });
    V.querySelector('.bk').addEventListener('click', function (e) { e.stopPropagation(); close(); });
    UI.sn.addEventListener('click', function (e) { e.stopPropagation(); A.fw.soundSet(!A.fw.sound()); sndDraw(); wake(); });
    V.addEventListener('pointerdown', function () { wake(); });
    window.addEventListener('keydown', function (e) { if (!ON && Q.hidden) return; if (e.key === 'Escape') { if (!Q.hidden && !ON) Q.hidden = true; else if (ON) close(); } if (e.key !== 'Tab' && e.key !== 'Enter' && e.key !== ' ' && e.key.indexOf('Arrow') !== 0) e.stopPropagation(); else if (Q.hidden) e.stopPropagation(); wake(); }, true);
  }
  function sndDraw() { UI.sn.textContent = A.fw.sound() ? '🔊 音を消す' : '🔇 音をつける'; }
  function wake() { idleT = 0; if (UI) UI.v.classList.remove('q'); }
  function ask(again) {
    if (!UI) return;
    var live = A.fw.live(), s = UI.sel, i, SC = (window.OBRA_HANABI && OBRA_HANABI.scenes) || [];
    var key = SC.map(function (q) { return q.name; }).join();
    if (!s.options.length || UI.selKey !== key) {          // 年末年始に 入る・終わると 景の 一覧が 変わるので 作りなおす
      UI.selKey = key; while (s.firstChild) s.removeChild(s.firstChild);
      var add = function (v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; s.appendChild(o); };
      add('all', 'はじめから ぜんぶ(' + (SC.length > 10 ? 20 : 10) + '分)'); add('fin', 'グランドフィナーレと 三尺玉');
      for (i = 0; i < SC.length && i < 20; i++) add(String(i + 1), SC[i].label || '第' + (i + 1) + '景「' + (SC[i].name || SC[i][1] || '') + '」');
    }
    s.style.display = live ? 'none' : '';
    UI.p.textContent = live ? 'いま「みんなの花火」が 上がっています。花火だけを 画面いっぱいに 映します。' : (again ? 'つぎは どれを 見ますか?' : 'ふかふかの ソファに すわって、花火だけを 画面いっぱいに 映します。');
    UI.no.textContent = again ? '席に もどる' : 'あとで'; UI.q.hidden = false;
  }
  function go() {
    var v = UI.sel.value || 'all', live = A.fw.live();
    if (!live) { if (!A.fw.start(v === 'all' || v === 'fin' ? v : +v)) return; }
    else if (window.__obra && __obra.setTime && __obra.state().time !== 'night') __obra.setTime('night');
    UI.q.hidden = true;
    if (ON) { FRM = null; waitT = 0; wake(); return; }
    UI.k.classList.add('on');
    setTimeout(function () {
      if (H.teleport) H.teleport(SEAT.x, SEAT.y, SEAT.yaw, A.DECK_Z, SEAT.pitch);
      open(); setTimeout(function () { UI.k.classList.remove('on'); }, 120);
    }, 480);
  }
  function open() {
    if (ON) return; ON = true; FRM = null; waitT = 0; errN = 0;
    if (!CAM) { CAM = new THREE.PerspectiveCamera(34, 1, 5, 6000); CAM.layers.set(A.fw.SOU); }
    document.body.classList.add('hmtk'); UI.v.hidden = false; sndDraw(); wake();
    UI.ms.textContent = window.innerHeight > window.innerWidth ? '画面を さわると ボタンが 出ます(横向きでも 見られます)' : '画面を さわると ボタンが 出ます';
    window.OBRA_GAMEN = draw;
  }
  function close() {
    if (!ON) return; ON = false; window.OBRA_GAMEN = null;
    document.body.classList.remove('hmtk'); UI.v.hidden = true; UI.q.hidden = true; UI.k.classList.remove('on');
  }
  // 画角: いま 光っている玉と、これから 6秒の 玉の ひろがりを ぜんぶ 入れる。ひろげるのは 早め・せばめるのは ゆっくり
  //   縦の画面では、玉の 開く場所だけを 横に よせて 縦に のばす(花火の形は そのまま)= 画面いっぱいに 大きく
  var YO = [1, 1];
  function yose(asp) { var k = clamp((1.5 - asp) / 1.04, 0, 1); YO[0] = 1 - 0.62 * k; YO[1] = 1 + (window.OBRA_DEJI && OBRA_DEJI.toki(Date.now()) ? 1.3 : 0.75) * k; }          // 年末年始は 大玉なので もっと 縦に つむ
  function want(T) {
    var C = A.fw.chunks(), r = null, i, j; if (!C) return null;
    for (i = 0; i < C.length; i++) { var bx = C[i].bx; if (!bx) continue; for (j = 0; j < bx.length; j++) {
      var q = bx[j]; if (q.t1 < T || q.t0 > T + 6) continue;
      var X = 40 + (q.cx - 40) * YO[0], L = 40 + (q.lx - 40) * YO[0], Z = q.cz * YO[1], a = Math.min(X + q.x0, L), b = Math.max(X + q.x1, L), c = Math.min(Z + q.z0, 0), d = Z + q.z1 * (q.yo ? YO[1] : 1);
      if (!r) r = [a, b, c, d]; else { if (a < r[0]) r[0] = a; if (b > r[1]) r[1] = b; if (c < r[2]) r[2] = c; if (d > r[3]) r[3] = d; }
    } }
    return r;
  }
  function frameTick(dt) {
    var r = want(A.fw.time()), i;
    if (r) {
      if (!FRM) FRM = r.slice();
      else for (i = 0; i < 4; i++) { var out = i % 2 ? r[i] > FRM[i] : r[i] < FRM[i]; FRM[i] += (r[i] - FRM[i]) * (1 - Math.exp(-dt / (out ? 1.1 : 8))); }
    }
    return FRM;
  }
  var v2 = null, BG = null, oldC = null;
  function draw(R, scene, dt) {
    if (!ON) return false;
    var U = A.fw.U(), f = null, keep = null, ok = true;
    if (!v2) { v2 = new THREE.Vector2(); BG = new THREE.Color(0x02040b); oldC = new THREE.Color(); }
    R.getDrawingBufferSize(v2); R.getClearColor(oldC); var oa = R.getClearAlpha(), pr = R.getPixelRatio(), asp = v2.x / Math.max(1, v2.y); yose(asp);
    try {
      f = frameTick(dt); R.setClearColor(BG, 1);
      if (f && U) {
        var hw = Math.max(30, (f[1] - f[0]) / 2) * 1.05 + 2, hh = Math.max(30, (f[3] - f[2]) / 2) * 1.05 + 2, tn = Math.tan(CAM.fov * Math.PI / 360), D = Math.max(hh / tn, hw / (tn * asp)) + 45;
        CAM.aspect = asp; CAM.updateProjectionMatrix(); CAM.position.set((f[0] + f[1]) / 2, (f[2] + f[3]) / 2, 718 - D); CAM.lookAt(CAM.position.x, CAM.position.y, 718);
        keep = [U.uScale.value, U.uMinPx.value, U.uMaxPx.value, U.uFogN.value, U.uFogF.value, U.uYose.value.x, U.uYose.value.y];
        U.uScale.value = v2.y / (2 * tn) * 1.2; U.uMinPx.value = 2 * pr; U.uMaxPx.value = (window.OBRA_DEJI && OBRA_DEJI.toki(Date.now()) ? 20 : 14) * pr; U.uFogN.value = 1e5; U.uFogF.value = 2e5; U.uYose.value.set(YO[0], YO[1]);
        R.render(A.fw.root(), CAM);
      } else R.clear();
    } catch (e) { ok = false; console.error('花火だけの画面', e); }
    if (keep) { U.uScale.value = keep[0]; U.uMinPx.value = keep[1]; U.uMaxPx.value = keep[2]; U.uFogN.value = keep[3]; U.uFogF.value = keep[4]; U.uYose.value.set(keep[5], keep[6]); }
    R.setClearColor(oldC, oa);
    if (!ok && ++errN > 2) { close(); return false; }
    return true;
  }
  function tick(dt, inside, canAsk) {
    if (!UI) return;
    if (!inside && !ON) { asked = false; if (!UI.q.hidden) UI.q.hidden = true; }
    if (inside && canAsk && !asked && !ON) { asked = true; ask(false); }
    if (ON) {
      idleT += dt; if (idleT > 4 && UI.q.hidden) UI.v.classList.add('q');
      waitT = A.fw.chunks() ? 0 : waitT + dt;                      // 終わった → つぎを えらぶ
      if (waitT > 2.5 && UI.q.hidden) { wake(); ask(true); }
    }
  }
  window.OBRA_hamabeTokutou = { build: build, tick: tick, ask: function () { ask(false); }, busy: function () { return !!UI && (ON || !UI.q.hidden); },
    dbg: { state: function () { return { on: ON, frm: FRM && FRM.map(Math.round), tri: TRI, asked: asked, q: UI && !UI.q.hidden, cam: CAM && CAM.position.toArray().map(Math.round) }; }, go: function (v) { if (v) { ask(); UI.sel.value = String(v); } A.fw.soundSet(false); go(); }, open: open, close: close, cam: function () { return CAM; }, want: want, reset: function () { FRM = null; } } };
})();
