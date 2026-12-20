/* オブラ・エテルナ 屋台の食べ物(2026-12-20 島の係)
   ノブさん「もう少し 食べ物に対して 作り込んでください。ちょっと 安っぽすぎる」
   → 玉と棒の 組み合わせを やめ、食べ物ごとに なめらかな形(回した形・曲がった筒・ふくらんだ玉)と 焼き色・こげ目・つや を 1点ずつ つける。
   ・形は hamabe.js の「形をためる箱(Batch)」に そのまま 書きこむ(描く回数は ふやさない。食べ物は 食べ物の箱 1つ)。
   ・色は 頂点ごと(焼き色の むら・こげ目・塩・粉砂糖)。つやは 材料(hamabe.js の 食べ物の材料)で。
   ・座標は hamabe.js と同じ データ座標(x=東・y=北・z=上)。yaw は 北から… ではなく x 軸から 反時計まわり(ラジアン)。
   ・古い iPhone でも動くよう、新しい書き方(=> や let)は 使わない。
   使い方: var T = OBRA_TABEMONO(B, lin, Bglass);  T.ikayaki(x, y, z, yaw, 大きさ); … (一覧は いちばん下) */
(function () {
  'use strict';
  var TAU = Math.PI * 2, PI = Math.PI;
  function fr(x) { return x - Math.floor(x); }
  function hash(x, y, z) { return fr(Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453); }
  function vn(x, y, z) {                       // なめらかな むら(0〜1)
    var xi = Math.floor(x), yi = Math.floor(y), zi = Math.floor(z), xf = x - xi, yf = y - yi, zf = z - zi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf), w = zf * zf * (3 - 2 * zf);
    function H(a, b, c) { return hash(xi + a, yi + b, zi + c); }
    var a0 = H(0, 0, 0) + (H(1, 0, 0) - H(0, 0, 0)) * u, a1 = H(0, 1, 0) + (H(1, 1, 0) - H(0, 1, 0)) * u, a2 = H(0, 0, 1) + (H(1, 0, 1) - H(0, 0, 1)) * u, a3 = H(0, 1, 1) + (H(1, 1, 1) - H(0, 1, 1)) * u;
    var b0 = a0 + (a1 - a0) * v, b1 = a2 + (a3 - a2) * v; return b0 + (b1 - b0) * w;
  }
  function cl(t) { return t < 0 ? 0 : (t > 1 ? 1 : t); }
  function mix(a, b, t) { t = cl(t); return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function mul(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function sm(a, b, x) { var t = cl((x - a) / (b - a)); return t * t * (3 - 2 * t); }

  window.OBRA_TABEMONO = function (B, lin, BG) {
    BG = BG || B;
    var TRI0 = B.I.length;
    // ---------- なめらかな面(格子)。pos(i,j)=[x,y,z]・ctr(i,j)=中の点(外向きを決める)・col(t,s,p,n)=見た目の色 ----------
    function surf(Bq, nr, nc, closed, pos, ctr, colf, flip) {
      var P = [], i, j, ids = [];
      for (i = 0; i <= nr; i++) { var row = []; for (j = 0; j <= nc; j++) row.push(pos(i, closed && j === nc ? 0 : j)); P.push(row); }
      for (i = 0; i <= nr; i++) {
        var idr = [];
        for (j = 0; j <= nc; j++) {
          var p = P[i][j], jm = j > 0 ? j - 1 : (closed ? nc - 1 : 0), jp = j < nc ? j + 1 : (closed ? 1 : nc), im = i > 0 ? i - 1 : 0, ip = i < nr ? i + 1 : nr;
          var a = P[i][jp], b = P[i][jm], c = P[ip][j], d = P[im][j];
          var ux = a[0] - b[0], uy = a[1] - b[1], uz = a[2] - b[2], vx = c[0] - d[0], vy = c[1] - d[1], vz = c[2] - d[2];
          var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.hypot(nx, ny, nz);
          var cc = ctr(i, j), ox = p[0] - cc[0], oy = p[1] - cc[1], oz = p[2] - cc[2];
          if (L < 1e-10) {                       // とがった先(輪が 1点に つぶれた所): となりの輪の まん中から 外へ
            var k = i === 0 ? 1 : (i === nr ? nr - 1 : i), mx = 0, my = 0, mz = 0;
            for (var q = 0; q < nc; q++) { mx += P[k][q][0]; my += P[k][q][1]; mz += P[k][q][2]; }
            nx = p[0] - mx / nc; ny = p[1] - my / nc; nz = p[2] - mz / nc; L = Math.hypot(nx, ny, nz) || 1;
            if (L < 1e-9) { nx = ox; ny = oy; nz = oz; L = Math.hypot(nx, ny, nz); }
            if (L < 1e-9) { nx = 0; ny = 0; nz = 1; L = 1; }
            nx /= L; ny /= L; nz /= L;
          } else {
            nx /= L; ny /= L; nz /= L;
            if (nx * ox + ny * oy + nz * oz < 0) { nx = -nx; ny = -ny; nz = -nz; }
          }
          if (flip) { nx = -nx; ny = -ny; nz = -nz; }
          idr.push(Bq.v(p[0], p[1], p[2], nx, ny, nz, lin(colf(i / nr, j / nc, p, [nx, ny, nz]))));
        }
        ids.push(idr);
      }
      for (i = 0; i < nr; i++) for (j = 0; j < nc; j++) { Bq.t(ids[i][j], ids[i][j + 1], ids[i + 1][j + 1]); Bq.t(ids[i][j], ids[i + 1][j + 1], ids[i + 1][j]); }
    }
    // 回した形: rf(t,a)=半径・hf(t)=高さ(t は 0→1 で 断面を なぞる)。o.sx o.sy = 横のつぶれ・o.flip = 内がわの面(うつわの中)
    function lathe(x, y, z, n, seg, rf, hf, colf, o) {
      o = o || {}; var yaw = o.yaw || 0, sx = o.sx || 1, sy = o.sy || 1, hm = (hf(0) + hf(1)) / 2 + (o.hc || 0), cy = Math.cos(yaw), sn = Math.sin(yaw);
      surf(o.B || B, n, seg, true, function (i, j) {
        var t = i / n, a = j / seg * TAU, r = rf(t, a), lx = Math.cos(a) * r * sx, ly = Math.sin(a) * r * sy;
        return [x + cy * lx - sn * ly, y + sn * lx + cy * ly, z + hf(t, a)];
      }, function (i) { return o.axisC ? [x, y, z + hf(i / n)] : [x, y, z + hm]; }, colf, o.flip);
    }
    // 曲がった筒: cf(t)=中心の線・rf(t,a)=半径・o.kx o.ky = 断面の 横・たて の 比(たて = o.up の向き)
    function tube(cf, n, seg, rf, colf, o) {
      o = o || {}; var up = o.up || [0, 0, 1], kx = o.kx || 1, ky = o.ky || 1, fr0 = [];
      for (var i = 0; i <= n; i++) {
        var t = i / n, p = cf(t), pa = cf(Math.max(0, t - 0.01)), pb = cf(Math.min(1, t + 0.01));
        var T = [pb[0] - pa[0], pb[1] - pa[1], pb[2] - pa[2]], L = Math.hypot(T[0], T[1], T[2]) || 1; T = [T[0] / L, T[1] / L, T[2] / L];
        var d = up[0] * T[0] + up[1] * T[1] + up[2] * T[2], N = [up[0] - d * T[0], up[1] - d * T[1], up[2] - d * T[2]], L2 = Math.hypot(N[0], N[1], N[2]);
        if (L2 < 1e-6) { N = Math.abs(T[0]) < 0.9 ? [1, 0, 0] : [0, 1, 0]; d = N[0] * T[0] + N[1] * T[1] + N[2] * T[2]; N = [N[0] - d * T[0], N[1] - d * T[1], N[2] - d * T[2]]; L2 = Math.hypot(N[0], N[1], N[2]); }
        N = [N[0] / L2, N[1] / L2, N[2] / L2];
        var S = [T[1] * N[2] - T[2] * N[1], T[2] * N[0] - T[0] * N[2], T[0] * N[1] - T[1] * N[0]];
        fr0.push([p, N, S]);
      }
      surf(o.B || B, n, seg, true, function (i, j) {
        var f = fr0[i], a = j / seg * TAU, r = rf(i / n, a), cs = Math.cos(a) * r * kx, sn = Math.sin(a) * r * ky;
        return [f[0][0] + f[2][0] * cs + f[1][0] * sn, f[0][1] + f[2][1] * cs + f[1][1] * sn, f[0][2] + f[2][2] * cs + f[1][2] * sn];
      }, function (i) { return fr0[i][0]; }, colf, o.flip);
      return fr0;
    }
    // ふくらんだ玉: 半径 rx ry rz・dsp(nx,ny,nz)=ふくらみの倍率・o.bot = 下の つぶれ(0〜1)
    function blob(x, y, z, rx, ry, rz, yaw, sw, sh, dsp, colf, o) {
      o = o || {}; var cy = Math.cos(yaw || 0), sn = Math.sin(yaw || 0), bot = o.bot === undefined ? 1 : o.bot;
      surf(o.B || B, sh, sw, true, function (i, j) {
        var ph = PI * i / sh, th = TAU * j / sw, nx = Math.sin(ph) * Math.cos(th), ny = Math.sin(ph) * Math.sin(th), nz = Math.cos(ph), k = dsp ? dsp(nx, ny, nz) : 1;
        var lx = nx * rx * k, ly = ny * ry * k, lz = nz * rz * k * (nz < 0 ? bot : 1);
        return [x + cy * lx - sn * ly, y + sn * lx + cy * ly, z + lz];
      }, function () { return [x, y, z]; }, colf);
    }
    function flat(c) { return function () { return c; }; }
    function frame(x, y, z, yaw) { var c = Math.cos(yaw || 0), s = Math.sin(yaw || 0); return function (u, v, w) { return [x + c * u - s * v, y + s * u + c * v, z + (w || 0)]; }; }
    function stick(a, b, r, col) { tube(function (t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }, 1, 6, function () { return r; }, flat(col)); }
    var KUSHI = [0.86, 0.75, 0.55];
    // 向きを 変えて 作る: fn の中で 作った形を、o を 原点に ax ay az(ローカルの x y z が どこへ 向くか)で 置きなおす
    function xform(o, ax, ay, az, fn) {
      var R0 = B, Q = Object.create(Object.getPrototypeOf(R0)); Q.P = R0.P; Q.N = R0.N; Q.C = R0.C; Q.U = R0.U; Q.I = R0.I;
      Q.v = function (x, y, z, nx, ny, nz, c, u, v) {
        return R0.v(o[0] + ax[0] * x + ay[0] * y + az[0] * z, o[1] + ax[1] * x + ay[1] * y + az[1] * z, o[2] + ax[2] * x + ay[2] * y + az[2] * z,
          ax[0] * nx + ay[0] * ny + az[0] * nz, ax[1] * nx + ay[1] * ny + az[1] * nz, ax[2] * nx + ay[2] * ny + az[2] * nz, c, u, v);
      };
      B = Q; try { fn(); } finally { B = R0; }
    }
    // 立てた 串の 向き: face = 見る人の 方へ(ラジアン)・tilt = うしろへの かたむき
    function standAxes(face, tilt) {
      var f = [Math.cos(face), Math.sin(face), 0], up = [-f[0] * Math.sin(tilt), -f[1] * Math.sin(tilt), Math.cos(tilt)], fw = [f[0] * Math.cos(tilt), f[1] * Math.cos(tilt), Math.sin(tilt)], rt = [f[1], -f[0], 0];
      return { up: up, fw: fw, rt: rt };
    }
    function grain(p, k) { return vn(p[0] * k, p[1] * k, p[2] * k); }

    // =================== パン(PAIN) ===================
    function croissant(x, y, z, yaw, s) {           // クロワッサン: 三日月の筒に 7つの 層の ふくらみ・上は こんがり・層の すきまは 白っぽい
      s = s || 1; var F = frame(x, y, z, yaw), R = 0.105 * s, NL = 7;
      function rad(t) { return 0.056 * s * Math.pow(Math.sin(PI * (0.03 + 0.94 * t)), 0.9) * (0.86 + 0.2 * Math.pow(Math.abs(Math.sin(t * PI * NL)), 0.6)); }
      tube(function (t) { var a = (t - 0.5) * 2.75; return F(R * Math.sin(a) * 1.25, R * (1 - Math.cos(a)) - R * 0.45, rad(t) * 0.74); }, 34, 12, function (t) { return rad(t); },
        function (t, sa, p, n) {
          var cr = 1 - Math.pow(Math.abs(Math.sin(t * PI * NL)), 0.5), top = cl(n[2]);
          var c = mix([0.86, 0.6, 0.27], [0.6, 0.31, 0.09], top * 0.95 * (0.75 + 0.5 * grain(p, 40)));
          c = mix(c, [0.97, 0.83, 0.55], cr * cr * 0.85 * (0.3 + top));
          if (n[2] < -0.2) c = mix(c, [0.88, 0.66, 0.36], 0.6);
          return c;
        }, { ky: 0.74 });
    }
    function boule(x, y, z, yaw, s) {               // 丸パン: ふっくら・十字の 切れ目(中の 白い生地が もり上がる)・粉
      s = s || 1; var cy = Math.cos(yaw || 0), sn = Math.sin(yaw || 0);
      function cut(nx, ny, nz) { var u = cy * nx + sn * ny, v = -sn * nx + cy * ny; return nz > 0.45 ? Math.max(1 - Math.abs(u - v) / 0.1, 1 - Math.abs(u + v) / 0.1, 0) * sm(0.45, 0.65, nz) : 0; }
      blob(x, y, z + 0.0, 0.13 * s, 0.13 * s, 0.1 * s, yaw, 22, 12, function (nx, ny, nz) { return 1 + 0.045 * cut(nx, ny, nz); },
        function (t, sa, p, n) {
          var c = mix([0.84, 0.56, 0.26], [0.6, 0.32, 0.1], cl(n[2]) * (0.7 + 0.4 * grain(p, 30)));
          var lp = [(p[0] - x) / (0.13 * s), (p[1] - y) / (0.13 * s)], k = cut(lp[0], lp[1], n[2]);
          c = mix(c, [0.95, 0.86, 0.66], k * 1.3);
          if (hash(Math.round(p[0] * 300), Math.round(p[1] * 300), 3) > 0.8 && n[2] > 0.3) c = mix(c, [0.96, 0.94, 0.9], 0.55);
          return c;
        }, { bot: 0.25 });
    }
    function cinnamonRoll(x, y, z, yaw, s) {          // くるくるパン: うずまきの 生地・すきまに シナモン・上に 白い アイシング
      s = s || 1; var F = frame(x, y, z, yaw), TURN = 2.6, rr = 0.024 * s;
      tube(function (t) { var th = t * TURN * TAU, rho = 0.014 * s + 0.05 * s * t; return F(Math.cos(th) * rho, Math.sin(th) * rho, rr * 1.15); }, 70, 8,
        function (t) { return rr * Math.min(1, Math.pow(Math.min(t, 1 - t) / 0.04, 0.5)); },
        function (t, sa, p, n) { var top = cl(n[2]), c = mix([0.62, 0.32, 0.12], [0.86, 0.58, 0.28], top); return mix(c, [0.55, 0.27, 0.1], (1 - top) * 0.5 * grain(p, 50)); }, { ky: 1.25 });
      tube(function (t) { var u = (t - 0.5) * 0.13 * s, v = Math.sin(t * 7 * TAU) * 0.032 * s; return F(v, u, rr * 2.4 + 0.004 * s * Math.cos(u * 30)); }, 70, 5,
        function (t) { return 0.0035 * s * Math.min(1, 8 * Math.min(t, 1 - t) + 0.3); }, flat([0.98, 0.96, 0.9]), { ky: 0.6 });
    }
    function baguette(a, b, s) {                     // バゲット: 細長い・ななめの 切れ目(クープ)が 白っぽく ひらく・こんがり
      s = s || 1; var L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      function rad(t) { return 0.042 * s * Math.pow(Math.sin(PI * (0.02 + 0.96 * t)), 0.35); }
      function coupe(t, sa) { var q = fr(t * L / (0.12 * s) + Math.cos(sa * TAU) * 0.5); return Math.sin(sa * TAU) > 0.3 && t > 0.08 && t < 0.92 ? sm(0.0, 0.08, q) * (1 - sm(0.18, 0.26, q)) : 0; }
      tube(function (t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }, 36, 10, function (t, aa) { return rad(t) * (1 + 0.07 * coupe(t, aa / TAU)); },
        function (t, sa, p, n) {
          var c = mix([0.86, 0.6, 0.3], [0.64, 0.36, 0.13], cl(n[2] + 0.2) * (0.7 + 0.5 * grain(p, 26)));
          c = mix(c, [0.95, 0.83, 0.58], coupe(t, sa) * 1.2);
          return c;
        }, { ky: 0.82 });
    }
    function paperBag(x, y, z, yaw, w, d, h, col) {    // 紙ぶくろ(上を 折り返し)
      var F = frame(x, y, z, yaw);
      B.quad(F(-w / 2, -d / 2, 0), F(w / 2, -d / 2, 0), F(w / 2, -d / 2, h), F(-w / 2, -d / 2, h), lin(col), null, null);
      B.quad(F(w / 2, -d / 2, 0), F(w / 2, d / 2, 0), F(w / 2, d / 2, h), F(w / 2, -d / 2, h), lin(mul(col, 0.88)));
      B.quad(F(w / 2, d / 2, 0), F(-w / 2, d / 2, 0), F(-w / 2, d / 2, h), F(w / 2, d / 2, h), lin(col));
      B.quad(F(-w / 2, d / 2, 0), F(-w / 2, -d / 2, 0), F(-w / 2, -d / 2, h), F(-w / 2, d / 2, h), lin(mul(col, 0.88)));
      B.quad(F(-w / 2 - 0.003, -d / 2 - 0.003, h - 0.04), F(w / 2 + 0.003, -d / 2 - 0.003, h - 0.04), F(w / 2 + 0.003, -d / 2 - 0.003, h), F(-w / 2 - 0.003, -d / 2 - 0.003, h), lin(mul(col, 0.8)));
    }

    // =================== 浜焼き(UMI) ===================
    function ikayaki(x, y, z, yaw, s) {             // イカ焼き: 平たい胴に たれの つや・格子の こげ目・ひし形の えんぺら・まがった 10本の足・串
      s = s || 1; var F = frame(x, y, z, yaw), Lb = 0.3 * s, W0 = 0.062 * s;
      function rb(t) { var r = t < 0.16 ? Math.pow(Math.sin(t / 0.16 * PI / 2), 0.8) : 1 - 0.28 * (t - 0.16); return W0 * r * Math.min(1, Math.pow((1 - t) / 0.05, 0.5)); }
      function glaze(t, sa, p, n) {
        var top = cl(n[2]), u = fr(t * 8 + sa * 2.2), v = fr(t * 8 - sa * 2.2), sc = (u < 0.1 || v < 0.1) ? 1 : 0;
        var c = mix([0.86, 0.52, 0.24], [0.66, 0.3, 0.07], top * (0.6 + 0.6 * grain(p, 35)));
        c = mix(c, [0.32, 0.12, 0.03], sc * top * 0.85);
        if (grain(p, 90) > 0.72 && top > 0.4) c = mix(c, [0.25, 0.09, 0.02], 0.6);
        return c;
      }
      tube(function (t) { return F(t * Lb, 0, 0.022 * s + 0.004 * Math.sin(t * PI)); }, 30, 14, function (t) { return rb(t); }, glaze, { ky: 0.42 });
      blob(F(0.035 * s, 0, 0.024 * s)[0], F(0.035 * s, 0, 0.024 * s)[1], z + 0.024 * s, 0.06 * s, 0.115 * s, 0.009 * s, yaw, 16, 6,
        function (nx, ny) { var a = Math.abs(nx), b = Math.abs(ny); return 1 - 0.32 * Math.pow(Math.min(a, b) * 1.4, 1.2); }, function (t, sa, p, n) { return glaze(0.05, sa, p, n); });
      for (var k = 0; k < 10; k++) {                // 足: 8本は 短く まがる・2本は 長い(先が ふくらむ)
        (function (k) {
          var lg = k >= 8, side = (k % 2 ? 1 : -1), sp = ((k >> 1) % 4 + 0.5) / 4, ln = (lg ? 0.15 : 0.075 + 0.02 * (k % 3)) * s, curl = (0.9 + 0.9 * hash(k, 2, 7)) * side;
          tube(function (t) {
            var ang = side * sp * 0.35 + curl * t * t * 1.6, d = t * ln;
            return F(Lb * 0.97 + Math.cos(ang) * d, side * sp * 0.05 * s + Math.sin(ang) * d, 0.02 * s + 0.01 * s * Math.sin(t * PI) - 0.008 * s * t);
          }, 10, 5, function (t) { return (lg ? 0.009 : 0.011) * s * (1 - 0.75 * t) * (lg && t > 0.75 ? 1.6 : 1); },
            function (t, sa, p, n) { var c = mix([0.78, 0.4, 0.18], [0.5, 0.2, 0.07], cl(n[2]) * 0.9); return (n[2] < 0 && hash(Math.round(t * 30), k, 1) > 0.5) ? mix(c, [0.95, 0.78, 0.6], 0.6) : c; });
        })(k);
      }
      stick(F(0.03 * s, 0, 0.022 * s), F(Lb + 0.3 * s, 0, 0.018 * s), 0.0045 * s, KUSHI);
    }
    function sakanaKushi(P0, dir, up, L, salt) {     // 塩焼きの 魚(串): 背は こげた 灰色・腹は こんがり・ひれと 尾に 化粧塩・白い目・えら・S字に おどる
      var side = [dir[1] * up[2] - dir[2] * up[1], dir[2] * up[0] - dir[0] * up[2], dir[0] * up[1] - dir[1] * up[0]];
      function at(t, a, b, c) { return [P0[0] + dir[0] * a + up[0] * b + side[0] * c, P0[1] + dir[1] * a + up[1] * b + side[1] * c, P0[2] + dir[2] * a + up[2] * b + side[2] * c]; }
      function sway(t) { return 0.07 * L * Math.sin(t * PI * 1.5 - 0.3); }
      function hgt(t) { return L * 0.12 * (t < 0.13 ? Math.pow(t / 0.13, 0.55) : (t < 0.38 ? 1 : 1 - 0.82 * sm(0.38, 0.9, t))); }
      function wid(t) { return L * 0.055 * (t < 0.1 ? Math.pow(t / 0.1, 0.6) : 1 - 0.75 * sm(0.3, 0.92, t)); }
      var n = 30, seg = 12;
      surf(B, n, seg, true, function (i, j) {
        var t = i / n * 0.92, a = j / seg * TAU, h = hgt(t), w = wid(t), sv = Math.sin(a);
        return at(t, -t * L, sv * h * (sv > 0 ? 1 : 0.82), Math.cos(a) * w + sway(t));
      }, function (i) { var t = i / n * 0.92; return at(t, -t * L, 0, sway(t)); }, function (t0, sa, p, nn) {
        var t = t0 * 0.92, sv = Math.sin(sa * TAU), g = grain(p, 45);
        var c = sv > 0.4 ? mix([0.62, 0.44, 0.24], [0.3, 0.24, 0.17], (sv - 0.4) * 1.7 * (0.6 + 0.6 * g)) : mix([0.9, 0.74, 0.48], [0.74, 0.46, 0.2], (sv + 1) * 0.8 * (0.6 + 0.6 * g));
        if (g > 0.7) c = mix(c, [0.24, 0.15, 0.08], (g - 0.7) * 2.6);
        if (Math.abs(t - 0.155) < 0.012) c = mix(c, [0.4, 0.22, 0.12], 0.7);                                    // えら
        if (salt && hash(Math.round(p[0] * 400), Math.round(p[1] * 400), Math.round(p[2] * 400)) > (t > 0.78 ? 0.5 : 0.9)) c = mix(c, [0.97, 0.97, 0.95], 0.65);
        return c;
      });
      // 目(両がわ): 白く にごった 目+ 黒い ひとみ
      [-1, 1].forEach(function (sd) {
        var t = 0.065, e = at(t, -t * L, hgt(t) * 0.25, sd * wid(t) * 0.9 + sway(t));
        blob(e[0], e[1], e[2], 0.017 * L, 0.017 * L, 0.017 * L, 0, 8, 5, null, flat([0.95, 0.94, 0.9]));
        var e2 = at(t, -t * L, hgt(t) * 0.25, sd * (wid(t) * 0.9 + 0.012 * L) + sway(t));
        blob(e2[0], e2[1], e2[2], 0.008 * L, 0.008 * L, 0.008 * L, 0, 6, 4, null, flat([0.06, 0.05, 0.05]));
      });
      // 尾びれ・背びれ・胸びれ(化粧塩で 白い)
      var tt = 0.92, tb = at(tt, -tt * L, 0, sway(tt)), SALT = lin([0.95, 0.94, 0.9]), SALT2 = lin([0.86, 0.8, 0.7]);
      function fin(pts, c) { for (var i = 1; i < pts.length - 1; i++) { B.tri3(pts[0], pts[i], pts[i + 1], c); B.tri3(pts[0], pts[i + 1], pts[i], c); } }
      fin([tb, at(1, -1.08 * L, 0.13 * L, sway(1)), at(1, -1.03 * L, 0.03 * L, sway(1)), at(1, -1.05 * L, -0.02 * L, sway(1)), at(1, -1.08 * L, -0.12 * L, sway(1))], SALT);
      fin([at(0.36, -0.36 * L, hgt(0.36) * 0.95, sway(0.36)), at(0.42, -0.4 * L, hgt(0.4) + 0.06 * L, sway(0.42)), at(0.55, -0.55 * L, hgt(0.55) + 0.04 * L, sway(0.55)), at(0.6, -0.6 * L, hgt(0.6) * 0.9, sway(0.6))], SALT);
      fin([at(0.62, -0.62 * L, -hgt(0.62) * 0.8, sway(0.62)), at(0.7, -0.7 * L, -hgt(0.62) - 0.03 * L, sway(0.7)), at(0.76, -0.76 * L, -hgt(0.76) * 0.8, sway(0.76))], SALT2);
      [-1, 1].forEach(function (sd) { fin([at(0.18, -0.18 * L, -hgt(0.18) * 0.3, sd * wid(0.18) + sway(0.18)), at(0.3, -0.3 * L, -hgt(0.2) * 0.6, sd * (wid(0.18) + 0.05 * L) + sway(0.3)), at(0.28, -0.28 * L, 0, sd * (wid(0.18) + 0.03 * L) + sway(0.28))], SALT2); });
      // 串: 口から入り 尾の先へ ぬける(持つ所は 尾の向こう)
      stick(at(0, 0.03 * L, 0, sway(0)), at(1, -1.55 * L, 0, sway(1)), 0.0042, KUSHI);
    }
    function ikaStand(x, y, z, face, tilt, s) {        // 立てた イカ焼き(x,y,z = 串の 下の はし。たれの 面が 見る人の 方)
      s = s || 1; var A = standAxes(face, tilt), Ltot = 0.6 * s;
      var o = [x + A.up[0] * Ltot, y + A.up[1] * Ltot, z + A.up[2] * Ltot];
      xform(o, [-A.up[0], -A.up[1], -A.up[2]], A.rt, A.fw, function () { ikayaki(0, 0, -0.022 * s, 0, s); });
    }
    function sakanaStand(x, y, z, face, tilt, s) {     // 立てた 魚の 串(頭が 上・横を 見る人に 向ける)
      s = s || 1; var A = standAxes(face, tilt), L = 0.36 * s, H = 1.5 * L;
      sakanaKushi([x + A.up[0] * H, y + A.up[1] * H, z + A.up[2] * H], A.up, A.rt, L, true);
    }
    function yakizakana(x, y, z, yaw, s, salt) {     // 台の上に ねかせた 焼き魚(横向き・背が 奥)
      s = s || 1; var c = Math.cos(yaw), sn = Math.sin(yaw), L = 0.36 * s;
      sakanaKushi([x, y, z + 0.035 * s], [c, sn, 0], [-sn, c, 0.0], L, salt !== false);
    }
    function hotate(x, y, z, yaw, s) {               // 焼きホタテ: すじの ある 殻(ふちは 波)・ぷっくり 貝柱(上は こんがり)・ひも・オレンジの わた・とける バター・ぐつぐつ しょうゆ・ねぎ
      s = s || 1; var R = 0.13 * s, F = frame(x, y, z, yaw);
      function rim(a) { return R * (1 + 0.035 * Math.abs(Math.sin(a * 9))) * (Math.abs(Math.sin(a * 0.5)) > 0.985 ? 0.8 : 1); }
      lathe(x, y, z, 6, 36, function (t, a) { return rim(a) * t; }, function (t) { return 0.008 * s + 0.032 * s * t * t; },
        function (t, sa, p, n) { var rib = Math.pow(Math.abs(Math.sin(sa * TAU * 9)), 3); return mix(mix([0.93, 0.83, 0.72], [0.8, 0.6, 0.48], rib * t), [0.78, 0.42, 0.3], sm(0.85, 1, t)); }, { yaw: yaw, flip: false, hc: 0.08 });
      lathe(x, y, z - 0.003 * s, 6, 36, function (t, a) { return rim(a) * t; }, function (t) { return 0.004 * s + 0.032 * s * t * t; },
        function (t, sa) { var rib = Math.pow(Math.abs(Math.sin(sa * TAU * 9)), 2); return mix([0.82, 0.55, 0.42], [0.6, 0.34, 0.26], rib); }, { yaw: yaw, flip: true, hc: 0.08 });
      var mz = z + 0.012 * s;
      lathe(x, y, mz, 5, 18, function (t) { return 0.062 * s * (t < 0.8 ? 1 : Math.cos((t - 0.8) / 0.2 * PI / 2)); }, function (t) { return 0.016 * s * (t < 0.8 ? t / 0.8 : 1 + 0.25 * Math.sin((t - 0.8) / 0.2 * PI / 2)); },
        function (t, sa, p, n) { return mix([0.92, 0.82, 0.64], [0.74, 0.46, 0.18], sm(0.6, 1, t) * (0.6 + 0.6 * grain(p, 60))); });     // ひも(まわりの ふち)
      lathe(x + 0.005 * s, y, mz + 0.012 * s, 8, 20, function (t) { return 0.042 * s * (t < 0.75 ? 1 : Math.cos((t - 0.75) / 0.25 * PI / 2)) + 0.0001; }, function (t) { return 0.042 * s * (t < 0.75 ? t / 0.75 : 1 + 0.12 * Math.sin((t - 0.75) / 0.25 * PI / 2)); },
        function (t, sa, p, n) { return mix([0.97, 0.92, 0.8], [0.76, 0.46, 0.16], sm(0.4, 0.95, n[2]) * (0.7 + 0.5 * grain(p, 70))); }, { hc: -0.02 });      // 貝柱
      blob(F(-0.055 * s, 0.03 * s)[0], F(-0.055 * s, 0.03 * s)[1], mz + 0.016 * s, 0.035 * s, 0.018 * s, 0.014 * s, (yaw || 0) + 0.7, 10, 5, null, function (t, sa, p, n) { return mix([0.98, 0.56, 0.22], [0.86, 0.38, 0.12], cl(n[2])); });    // わた
      blob(F(0.006 * s, -0.004 * s)[0], F(0.006 * s, -0.004 * s)[1], mz + 0.062 * s, 0.02 * s, 0.018 * s, 0.006 * s, yaw, 8, 4, function (nx, ny) { return 1 + 0.15 * Math.sin(nx * 7 + ny * 5); }, flat([1.0, 0.92, 0.58]));   // バター
      lathe(x, y, mz + 0.018 * s, 1, 24, function (t, a) { return (0.078 + 0.035 * t) * s * (1 + 0.06 * Math.sin(a * 5)); }, function () { return 0; }, function (t, sa, p) { return mix([0.36, 0.17, 0.06], [0.55, 0.3, 0.1], grain(p, 80)); });  // しょうゆ
      for (var k = 0; k < 7; k++) { var a = k * 2.1 + 0.3, rr = (0.04 + 0.03 * hash(k, 5, 1)) * s, q = F(Math.cos(a) * rr, Math.sin(a) * rr, 0); B.box(q[0], q[1], mz + 0.018 * s + (rr < 0.045 * s ? 0.04 * s : 0), 0.012 * s, 0.012 * s, 0.005 * s, a, lin(k % 2 ? [0.36, 0.62, 0.2] : [0.6, 0.78, 0.36])); }
    }
    function funazara(x, y, z, yaw, w, d) {           // 経木の 舟皿
      var F = frame(x, y, z, yaw), c = lin([0.9, 0.78, 0.58]), c2 = lin([0.8, 0.66, 0.46]);
      B.quad(F(-w / 2, -d / 2, 0.004), F(w / 2, -d / 2, 0.004), F(w / 2, d / 2, 0.004), F(-w / 2, d / 2, 0.004), c, null, [0, 0, 1]);
      B.quad(F(-w / 2, -d / 2, 0.004), F(w / 2, -d / 2, 0.004), F(w / 2 + 0.03, -d / 2 - 0.04, 0.045), F(-w / 2 - 0.03, -d / 2 - 0.04, 0.045), c2);
      B.quad(F(w / 2, d / 2, 0.004), F(-w / 2, d / 2, 0.004), F(-w / 2 - 0.03, d / 2 + 0.04, 0.045), F(w / 2 + 0.03, d / 2 + 0.04, 0.045), c2);
      B.quad(F(-w / 2, d / 2, 0.004), F(-w / 2, -d / 2, 0.004), F(-w / 2 - 0.05, -d / 2 - 0.02, 0.04), F(-w / 2 - 0.05, d / 2 + 0.02, 0.04), c2);
      B.quad(F(w / 2, -d / 2, 0.004), F(w / 2, d / 2, 0.004), F(w / 2 + 0.05, d / 2 + 0.02, 0.04), F(w / 2 + 0.05, -d / 2 - 0.02, 0.04), c2);
    }

    // =================== うつわ(共通) ===================
    function bowl(x, y, z, R, H, outC, inC, rimC) {   // 土の ボウル(外・ふち・中)
      lathe(x, y, z, 7, 26, function (t) { return R * (0.55 + 0.45 * Math.sin(t * PI / 2)); }, function (t) { return H * t; }, function (t) { return t > 0.92 ? rimC : outC; }, { axisC: true });
      lathe(x, y, z + 0.006, 6, 26, function (t) { return (R - 0.008) * (0.5 + 0.5 * Math.sin(t * PI / 2)); }, function (t) { return 0.006 + (H - 0.006) * t; }, flat(inC), { flip: true, axisC: true });
    }
    function mug(x, y, z, R, H, yaw, outC, inC, Bq) {  // 取っ手の ついた マグ
      Bq = Bq || B; var F = frame(x, y, z, yaw);
      lathe(x, y, z, 4, 22, function (t) { return R * (0.92 + 0.08 * t); }, function (t) { return H * t; }, flat(outC), { axisC: true, B: Bq });
      lathe(x, y, z + 0.008, 3, 22, function (t) { return R * (0.92 + 0.08 * t) - 0.007; }, function (t) { return 0.008 + (H - 0.008) * t; }, flat(inC || outC), { flip: true, axisC: true, B: Bq });
      tube(function (t) { var a = -PI / 2 + t * PI; return F(R + 0.03 * Math.cos(a) * 1.0 + 0.004, 0, H * 0.5 + Math.sin(a) * H * 0.3); }, 10, 6, function () { return 0.009; }, flat(outC), { B: Bq, up: [0, 1, 0] });
    }
    function surface(x, y, z, R, colf, seg) {        // 飲み物・スープの 面(つや)
      lathe(x, y, z, 2, seg || 22, function (t) { return R * t; }, function () { return 0; }, colf, { hc: -1 });
    }

    // =================== スープ(SOUPE) ===================
    function potSoup(x, y, z, R) {                     // 大なべの 野菜スープ: トマト色の スープに にんじん・じゃがいも・ねぎ・ハーブ
      surface(x, y, z, R, function (t, sa, p) { return mix([0.86, 0.36, 0.14], [0.72, 0.24, 0.08], grain(p, 18)); }, 30);
      for (var k = 0; k < 16; k++) {
        var a = k * 2.399, rr = R * 0.85 * Math.sqrt((k + 0.5) / 16), px = x + Math.cos(a) * rr, py = y + Math.sin(a) * rr, kind = k % 4;
        if (kind === 0) { lathe(px, py, z - 0.004, 1, 12, function (t) { return 0.021 * t + 0.001; }, function () { return 0.006; }, function (t) { return t < 0.45 ? [1.0, 0.68, 0.28] : [0.98, 0.5, 0.12]; }); }       // にんじん(輪切り)
        else if (kind === 1) blob(px, py, z + 0.004, 0.018, 0.017, 0.012, a, 8, 5, function (nx, ny, nz) { return 1 + 0.12 * Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz)); }, flat([0.96, 0.88, 0.62]));      // じゃがいも
        else if (kind === 2) { lathe(px, py, z, 1, 12, function (t) { return 0.015 * (0.4 + 0.6 * t); }, function () { return 0.006; }, function (t) { return t < 0.5 ? [0.94, 0.96, 0.84] : [0.5, 0.72, 0.36]; }); }        // ねぎの 輪
        else B.box(px, py, z, 0.014, 0.008, 0.004, a, lin([0.22, 0.48, 0.16]));                                                                // ハーブ
      }
    }
    function potage(x, y, z, s) {                     // ポタージュの ボウル: なめらかな かぼちゃ色・生クリームの うず・パセリ・クルトン
      s = s || 1; var R = 0.085 * s, H = 0.06 * s;
      bowl(x, y, z, R, H, [0.34, 0.47, 0.58], [0.94, 0.9, 0.82], [0.92, 0.88, 0.8]);
      surface(x, y, z + H * 0.82, R * 0.9, function (t, sa, p) { var sw = Math.abs(Math.sin(sa * TAU + t * 9)); return mix([0.97, 0.76, 0.36], [0.99, 0.97, 0.9], (sw > 0.93 && t > 0.15 && t < 0.75) ? 0.9 : 0); });
      for (var k = 0; k < 4; k++) B.box(x + Math.cos(k * 1.7) * R * 0.45, y + Math.sin(k * 1.7) * R * 0.45, z + H * 0.82, 0.018 * s, 0.018 * s, 0.014 * s, k, lin([0.9, 0.66, 0.3]));
      for (k = 0; k < 6; k++) B.box(x + Math.cos(k * 2.3 + 1) * R * 0.3, y + Math.sin(k * 2.3 + 1) * R * 0.3, z + H * 0.83, 0.006 * s, 0.004 * s, 0.002, k, lin([0.2, 0.5, 0.16]));
    }
    function breadSlice(x, y, z, yaw, s) {            // 切った バゲット(切り口の 白い 気泡の 生地+ こんがりの 皮)
      s = s || 1; var F = frame(x, y, z, yaw);
      lathe(x, y, z, 2, 16, function (t) { return 0.04 * s * t; }, function () { return 0.022 * s; }, function (t, sa, p) { return t > 0.85 ? [0.7, 0.42, 0.16] : (hash(Math.round(p[0] * 500), Math.round(p[1] * 500), 9) > 0.75 ? [0.84, 0.74, 0.56] : [0.96, 0.9, 0.76]); }, { sx: 1, sy: 0.75, yaw: yaw });
      lathe(x, y, z, 1, 16, function () { return 0.04 * s; }, function (t) { return 0.022 * s * t; }, flat([0.74, 0.46, 0.18]), { sy: 0.75, yaw: yaw, axisC: true });
    }

    // =================== ホットワイン(VIN CHAUD) ===================
    function orangeSlice(x, y, z, yaw, R, tilt) {       // オレンジの 輪切り(皮・白い わた・ふさの すじ)
      var F = frame(x, y, z, yaw);
      surf(B, 3, 20, true, function (i, j) { var t = i / 3, a = j / 20 * TAU, r = R * t; var p = F(Math.cos(a) * r, Math.sin(a) * r * Math.cos(tilt || 0), Math.sin(a) * r * Math.sin(tilt || 0)); return p; },
        function () { return [x, y, z - 1]; }, function (t, sa) { if (t > 0.92) return [0.95, 0.5, 0.08]; if (t > 0.8) return [0.98, 0.92, 0.78]; var sg = Math.abs(Math.sin(sa * PI * 9)); return mix([0.98, 0.62, 0.16], [0.99, 0.86, 0.6], sg < 0.12 ? 0.8 : 0); });
    }
    function starAnise(x, y, z, yaw, s) {             // 八角(星の形)
      s = s || 1; var F = frame(x, y, z, yaw), c = lin([0.42, 0.2, 0.1]), c2 = lin([0.6, 0.32, 0.14]);
      for (var k = 0; k < 8; k++) { var a = k / 8 * TAU, a1 = a - 0.2, a2 = a + 0.2; B.tri3(F(0, 0, 0.004 * s), F(Math.cos(a1) * 0.01 * s, Math.sin(a1) * 0.01 * s, 0.004 * s), F(Math.cos(a) * 0.024 * s, Math.sin(a) * 0.024 * s, 0.002 * s), k % 2 ? c : c2, [0, 0, 1]); B.tri3(F(0, 0, 0.004 * s), F(Math.cos(a) * 0.024 * s, Math.sin(a) * 0.024 * s, 0.002 * s), F(Math.cos(a2) * 0.01 * s, Math.sin(a2) * 0.01 * s, 0.004 * s), k % 2 ? c2 : c, [0, 0, 1]); }
    }
    function cinnamonStick(a, b, s) { s = s || 1; tube(function (t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }, 2, 8, function (t, aa) { return 0.007 * s * (aa > 5.4 ? 0.7 : 1); }, function (t, sa) { return mix([0.55, 0.3, 0.14], [0.4, 0.2, 0.09], sa > 0.85 ? 1 : 0); }); }
    function apple(x, y, z, s, red) {                  // りんご(上が へこむ・赤に 黄の すじ・じく・葉)
      s = s || 1; var R = 0.045 * s;
      lathe(x, y, z, 12, 18, function (t) { return R * Math.sin(t * PI) * (1.02 - 0.12 * t); }, function (t) { return R * 1.75 * t - (t > 0.85 ? (t - 0.85) * R * 2.2 : 0) + (t < 0.1 ? -(0.1 - t) * R * 0.8 : 0); },
        function (t, sa, p, n) { var st = Math.abs(Math.sin(sa * TAU * 7 + grain(p, 70) * 3)); return red === false ? mix([0.62, 0.78, 0.24], [0.9, 0.78, 0.26], st * 0.5) : mix([0.72, 0.08, 0.06], [0.95, 0.6, 0.2], st > 0.85 ? 0.55 : 0.12 * grain(p, 40)); });
      stick([x, y, z + R * 1.45], [x + 0.004, y, z + R * 1.95], 0.0035 * s, [0.35, 0.22, 0.1]);
      blob(x + 0.016 * s, y, z + R * 1.85, 0.018 * s, 0.008 * s, 0.002, 0.3, 6, 3, null, flat([0.3, 0.55, 0.2]));
    }
    function orange(x, y, z, s) { s = s || 1; blob(x, y, z + 0.04 * s, 0.042 * s, 0.042 * s, 0.038 * s, 0, 14, 8, null, function (t, sa, p) { return mix([0.98, 0.56, 0.08], [0.9, 0.42, 0.04], grain(p, 160)); }); }
    function grapes(x, y, z, s) {                       // ぶどうの ふさ(上が 広く 下が せまい)
      s = s || 1; var k = 0;
      for (var row = 0; row < 5; row++) { var n = 6 - row, rr = 0.03 * s * (1 - row * 0.15); for (var i = 0; i < n; i++, k++) { var a = i / n * TAU + row; blob(x + Math.cos(a) * rr, y + Math.sin(a) * rr, z + 0.13 * s - row * 0.022 * s, 0.014 * s, 0.014 * s, 0.016 * s, 0, 7, 5, null, function (t, sa, p, nn) { return mix([0.32, 0.1, 0.32], [0.56, 0.42, 0.6], cl(nn[2]) * 0.4); }); } }
      stick([x, y, z + 0.13 * s], [x + 0.01, y, z + 0.17 * s], 0.003, [0.42, 0.3, 0.14]);
    }
    function glassMug(x, y, z, yaw, s, drink, garnish) {   // 耐熱ガラスの マグ(中に 飲み物・ふちに 飾り)
      s = s || 1; var R = 0.04 * s, H = 0.1 * s, F = frame(x, y, z, yaw);
      lathe(x, y, z + 0.006, 4, 18, function (t) { return (R - 0.004) * (0.94 + 0.06 * t); }, function (t) { return H * 0.8 * t; }, function (t, sa, p, n) { return n[2] > 0.9 ? mix(drink, [1, 1, 1], 0.08) : mul(drink, 0.85); }, { axisC: true });
      lathe(x, y, z, 4, 18, function (t) { return R * (0.94 + 0.06 * t); }, function (t) { return H * t; }, flat([0.82, 0.9, 0.95]), { axisC: true, B: BG });
      tube(function (t) { var a = -PI / 2 + t * PI; return F(R + 0.026 * s * Math.cos(a), 0, H * 0.5 + Math.sin(a) * H * 0.3); }, 8, 6, function () { return 0.006 * s; }, flat([0.82, 0.9, 0.95]), { B: BG, up: [0, 1, 0] });
      if (garnish === 'orange') orangeSlice(F(-R * 0.6, -R * 0.2)[0], F(-R * 0.6, -R * 0.2)[1], z + H * 0.82, yaw, 0.03 * s, 1.2);
      if (garnish === 'apple') blob(F(-R * 0.5, 0)[0], F(-R * 0.5, 0)[1], z + H * 0.82, 0.03 * s, 0.012 * s, 0.006 * s, yaw, 8, 4, null, function (t, sa) { return sa > 0.45 && sa < 0.55 ? [0.8, 0.12, 0.1] : [0.98, 0.94, 0.78]; });
      if (garnish !== 'apple') cinnamonStick(F(R * 0.2, 0, H * 0.7), F(R * 0.5, 0.01, H * 1.35), s);
    }
    function wineSurface(x, y, z, R) {                 // なべの ホットワイン: 深い赤・オレンジの 輪切り・八角・シナモン・クローブ
      surface(x, y, z, R, function (t, sa, p) { return mix([0.42, 0.04, 0.08], [0.58, 0.1, 0.1], grain(p, 14)); }, 30);
      for (var k = 0; k < 4; k++) { var a = k * 1.8 + 0.4, rr = R * (0.35 + 0.15 * (k % 2)); orangeSlice(x + Math.cos(a) * rr, y + Math.sin(a) * rr, z + 0.004, a, 0.045, 0); }
      for (k = 0; k < 3; k++) { var a2 = k * 2.2 + 1.3, r2 = R * 0.62; starAnise(x + Math.cos(a2) * r2, y + Math.sin(a2) * r2, z + 0.004, a2, 1.2); }
      cinnamonStick([x - R * 0.2, y + R * 0.1, z + 0.006], [x + R * 0.25, y - R * 0.05, z + 0.006], 1.2);
      for (k = 0; k < 8; k++) { var a3 = k * 2.7; blob(x + Math.cos(a3) * R * 0.75, y + Math.sin(a3) * R * 0.75, z + 0.004, 0.005, 0.005, 0.004, 0, 5, 3, null, flat([0.25, 0.12, 0.06])); }
    }

    // =================== スモア(S'MORES) ===================
    function graham(x, y, z, yaw, s, w) {               // グラハムクラッカー(角の丸い板・まん中の すじ・小さな 穴)
      s = s || 1; w = w || 0.075 * s; var F = frame(x, y, z, yaw), h = 0.009 * s, c = [0.82, 0.58, 0.3], c2 = [0.64, 0.4, 0.18];
      surf(B, 4, 4, false, function (i, j) { return F((j / 4 - 0.5) * w, (i / 4 - 0.5) * w, h); }, function () { return F(0, 0, -1); }, function (t, sa) { return Math.abs(sa - 0.5) < 0.03 ? c2 : c; });
      B.box(F(0, 0)[0], F(0, 0)[1], z, w, w, h * 0.98, yaw || 0, lin(mul(c, 0.86)));
      for (var i = 0; i < 4; i++) for (var j = 0; j < 2; j++) B.box(F((j - 0.5) * w * 0.5 - 0.004, (i - 1.5) * w * 0.22)[0], F((j - 0.5) * w * 0.5 - 0.004, (i - 1.5) * w * 0.22)[1], z + h, 0.004 * s, 0.004 * s, 0.001, 0, lin(c2));
    }
    function marshmallow(x, y, z, s, toast) {          // マシュマロ(白い 角の丸い つつ・焼くと 上と まわりが きつね色)
      s = s || 1; var R = 0.022 * s, H = 0.03 * s;
      lathe(x, y, z, 8, 16, function (t) { return R * (t < 0.15 ? Math.sin(t / 0.15 * PI / 2) : (t > 0.85 ? Math.cos((t - 0.85) / 0.15 * PI / 2) : 1)) + 0.0001; },
        function (t) { return H * (t < 0.15 ? 0 : (t > 0.85 ? 1 : (t - 0.15) / 0.7)); },
        function (t, sa, p) { var c = [0.98, 0.96, 0.92]; if (toast) c = mix(c, [0.82, 0.52, 0.2], (sm(0.55, 1, t) * 0.9 + 0.3 * grain(p, 120)) * toast); return c; });
    }
    function smore(x, y, z, yaw, s) {                  // スモア: クラッカー+ 焼いた マシュマロ(はみだして とろり)+ チョコ+ クラッカー
      s = s || 1; var F = frame(x, y, z, yaw), w = 0.078 * s;
      graham(x, y, z, yaw, s, w);
      B.box(x, y, z + 0.009 * s, w * 0.78, w * 0.55, 0.007 * s, yaw || 0, lin([0.3, 0.15, 0.08]));                   // 板チョコ
      blob(x, y, z + 0.03 * s, w * 0.56, w * 0.52, 0.02 * s, yaw, 16, 8, function (nx, ny, nz) { return 1 + 0.12 * Math.sin(nx * 6 + ny * 4) * (1 - Math.abs(nz)); },
        function (t, sa, p, n) { return mix([0.99, 0.96, 0.9], [0.84, 0.54, 0.22], cl(0.35 + 0.5 * grain(p, 70) - Math.abs(n[2]) * 0.3)); });
      for (var k = 0; k < 3; k++) { var q = F(-w * 0.4 + k * w * 0.4, -w * 0.5); tube(function (t) { return [q[0], q[1] - t * 0.006, z + 0.03 * s - t * 0.025 * s]; }, 4, 6, function (t) { return 0.007 * s * (1 - 0.4 * t); }, flat(k === 1 ? [0.36, 0.18, 0.08] : [0.97, 0.92, 0.82])); }   // とろり
      graham(x + 0.004, y - 0.003, z + 0.05 * s, (yaw || 0) + 0.12, s, w);
    }
    function cookie(x, y, z, yaw, s) {                 // チョコチップ クッキー(ひびの 入った ふくらみ・ふちは こんがり・チョコが ごろっ)
      s = s || 1; var R = 0.055 * s;
      lathe(x, y, z, 6, 24, function (t, a) { return R * (t < 0.7 ? t / 0.7 : 1) * (1 + 0.05 * Math.sin(a * 5 + x * 50)); }, function (t, a) { return 0.014 * s * (t < 0.7 ? 1 - 0.3 * Math.pow(t / 0.7, 2) : Math.cos((t - 0.7) / 0.3 * PI / 2) * 0.7) + 0.002 * Math.sin(a * 7 + t * 9); },
        function (t, sa, p) { var c = mix([0.88, 0.66, 0.36], [0.66, 0.4, 0.16], sm(0.6, 1, t) + 0.2 * grain(p, 90)); return Math.abs(Math.sin(sa * 20 + t * 7)) < 0.06 && t < 0.7 ? mix(c, [0.95, 0.8, 0.55], 0.6) : c; }, { yaw: yaw, hc: -0.02 });
      for (var k = 0; k < 7; k++) { var a = k * 2.4 + x * 10, rr = R * 0.6 * Math.sqrt((k + 0.4) / 7); blob(x + Math.cos(a) * rr, y + Math.sin(a) * rr, z + 0.013 * s, 0.009 * s, 0.008 * s, 0.006 * s, a, 6, 4, null, flat([0.22, 0.11, 0.06])); }
    }
    function cocoa(x, y, z, yaw, s, cupC) {             // ホットチョコの マグ: こい チョコの 面・ミニ マシュマロ・ココアの 粉
      s = s || 1; var R = 0.042 * s, H = 0.085 * s;
      mug(x, y, z, R, H, yaw, cupC || [0.74, 0.16, 0.14], [0.94, 0.9, 0.84]);
      surface(x, y, z + H * 0.84, R * 0.9, function (t, sa, p) { return mix([0.34, 0.18, 0.09], [0.48, 0.28, 0.14], grain(p, 90) * 0.7); });
      for (var k = 0; k < 4; k++) { var a = k * 1.9, rr = R * 0.45; marshmallow(x + Math.cos(a) * rr, y + Math.sin(a) * rr, z + H * 0.8, 0.45, 0.15); }
    }

    // =================== チュロス(CHURROS) ===================
    function churro(cf, s, choco, sugar, nRow) {             // チュロス: 星形の 断面(6本の みぞ)・山は 明るく みぞは こんがり・粉砂糖・チョコがけ
      s = s || 1; var r0 = 0.021 * s;
      tube(cf, nRow || 30, 24, function (t, a) { return r0 * (1 + 0.2 * Math.cos(a * 6)) * Math.min(1, Math.pow(Math.min(t, 1 - t) / 0.03, 0.4)); },
        function (t, sa, p, n) {
          var rid = (Math.cos(sa * TAU * 6) + 1) / 2, c = mix([0.62, 0.34, 0.1], [0.92, 0.64, 0.3], rid * (0.8 + 0.3 * grain(p, 60)));
          if (choco && t > choco[0] && t < choco[1] + 0.03 * Math.sin(sa * 31)) c = mix([0.2, 0.09, 0.04], [0.34, 0.17, 0.08], rid);
          else if (sugar && hash(Math.round(p[0] * 600), Math.round(p[1] * 600), Math.round(p[2] * 600)) > 0.74 && n[2] > 0.1) c = mix(c, [0.98, 0.96, 0.92], 0.7);
          return c;
        });
    }
    function cone(x, y, z, R, H, c1, c2) {             // 紙の コップ(しま)
      lathe(x, y, z, 2, 20, function (t) { return R * (0.6 + 0.4 * t); }, function (t) { return H * t; }, function (t, sa) { return Math.floor(sa * 10) % 2 ? c1 : c2; }, { axisC: true });
      lathe(x, y, z + 0.004, 2, 20, function (t) { return R * (0.6 + 0.4 * t) - 0.004; }, function (t) { return 0.004 + H * t; }, flat(mul(c2, 0.9)), { axisC: true, flip: true });
    }
    function churroCup(x, y, z, yaw, s, choco) {      // 紙コップに 立てた チュロス 4本
      s = s || 1; cone(x, y, z, 0.04 * s, 0.09 * s, [0.84, 0.16, 0.18], [0.98, 0.95, 0.9]);
      for (var k = 0; k < 4; k++) {
        (function (k) {
          var a = k * 1.57 + (yaw || 0), lx = Math.cos(a) * 0.014 * s, ly = Math.sin(a) * 0.014 * s, tl = 0.19 + 0.03 * (k % 2);
          churro(function (t) { return [x + lx * (1 + t * 1.3), y + ly * (1 + t * 1.3), z + 0.02 * s + t * tl * s]; }, s * 0.95, choco ? [0.55, 1.01] : null, !choco);
        })(k);
      }
    }
    function chocoCup(x, y, z, yaw, s) {               // 本場の チョコ(とろっと こい)+ 受け皿
      s = s || 1;
      lathe(x, y, z, 2, 22, function (t) { return 0.075 * s * t; }, function (t) { return 0.008 * s * t * t; }, flat([0.96, 0.94, 0.9]));
      mug(x, y, z + 0.004, 0.036 * s, 0.065 * s, yaw, [0.96, 0.94, 0.9], [0.96, 0.94, 0.9]);
      surface(x, y, z + 0.06 * s, 0.033 * s, function (t, sa, p) { return mix([0.2, 0.08, 0.03], [0.34, 0.15, 0.06], grain(p, 60) * 0.6 + (Math.abs(Math.sin(sa * TAU + t * 6)) > 0.95 ? 0.6 : 0)); });
      var F = frame(x, y, z, yaw);
      churro(function (t) { return F(0.02 * s - t * 0.07 * s, 0, 0.06 * s + t * 0.13 * s); }, s * 0.9, [0.0, 0.35], true);
    }
    function rueda(x, y, z, s) {                       // うずまきの チュロス(油の中で 揚がる)
      s = s || 1;
      churro(function (t) { var th = t * 3 * TAU, rho = 0.03 * s + 0.07 * s * t; return [x + Math.cos(th) * rho, y + Math.sin(th) * rho, z]; }, s * 0.95, null, false, 110);
    }

    return {
      croissant: croissant, boule: boule, cinnamonRoll: cinnamonRoll, baguette: baguette, paperBag: paperBag,
      ikayaki: ikayaki, ikaStand: ikaStand, sakanaStand: sakanaStand, xform: xform, yakizakana: yakizakana, sakanaKushi: sakanaKushi, hotate: hotate, funazara: funazara,
      bowl: bowl, mug: mug, surface: surface, potSoup: potSoup, potage: potage, breadSlice: breadSlice,
      orangeSlice: orangeSlice, starAnise: starAnise, cinnamonStick: cinnamonStick, apple: apple, orange: orange, grapes: grapes, glassMug: glassMug, wineSurface: wineSurface,
      graham: graham, marshmallow: marshmallow, smore: smore, cookie: cookie, cocoa: cocoa,
      churro: churro, cone: cone, churroCup: churroCup, chocoCup: chocoCup, rueda: rueda,
      lathe: lathe, tube: tube, blob: blob, stick: stick,
      tris: function () { return (B.I.length - TRI0) / 3; }
    };
  };
})();
