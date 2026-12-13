/* オブラ・エテルナ ― 模様を「小さいまま 描く側に置ける形(ASTC 4x4)」に詰める係(2026-12-01)
   ・ふつうの模様は 描く側(GPU)の中で 1点 = 4バイト。ASTC 4x4 は 4×4点のかたまり = 16バイト(1点 = 1バイト)。つまり 4分の1。
   ・iPhone・Android・新しい Mac は ASTC を そのまま使える。使えない端末では 模様係(moyou.js)が 今までの形で上げる。
   ・ページの中で描いた模様(canvas)は 前もってファイルにできないので、その場で詰める。そのための 小さな自前の詰め方。
     外の部品は使っていない(入れる物が無いので すり替えの心配も無い)。
   ・詰め方(1かたまりごと):
       ぜんぶ同じ色        → 「1色だけ」のかたまり(void-extent)。ぴったり同じ色。
       すきとおる所が無い  → 色2つ(8ビットずつ)+ 16点それぞれの まざり具合 3ビット(8段)
       すきとおる所がある  → 色とすきとおり 2つ(8ビットずつ)+ まざり具合 2ビット(4段)
   ・たしかめ: dougu/tests/moyou/astc_test.py(本物の描く側に上げて、読みもどして、元とくらべる) */
(function (root) {
  'use strict';
  var UQ3 = [0, 9, 18, 27, 37, 46, 55, 64], UQ2 = [0, 21, 43, 64];
  var REV3 = [0, 4, 2, 6, 1, 5, 3, 7], REV2 = [0, 2, 1, 3];
  var F3 = new Float64Array(8), F2 = new Float64Array(4), i0;
  for (i0 = 0; i0 < 8; i0++) F3[i0] = UQ3[i0] / 64;
  for (i0 = 0; i0 < 4; i0++) F2[i0] = UQ2[i0] / 64;
  var R = new Float64Array(16), G = new Float64Array(16), B = new Float64Array(16), A = new Float64Array(16), T = new Float64Array(16), Q = new Uint8Array(16);
  var EV = new Uint8Array(8);

  function c8(v) { return v <= 0 ? 0 : (v >= 255 ? 255 : (v + 0.5) | 0); }

  // px: RGBA の点(上の行から・w×h×4)。返り: ASTC 4x4 のデータ(ceil(w/4)×ceil(h/4)×16 バイト)
  //   st を渡すと、元の絵との ずれ を足しこむ(st.se = 色のずれの2乗の合計(すきとおり具合で重みづけ)・st.sa = すきとおりのずれ・st.n = 点の数
  //     ・st.bad = にじむ かたまり(4×4点の ずれの平均が 12 をこえる)の数・st.nb = かたまりの数・st.wmx = いちばん悪い かたまりの ずれ)
  //     ぜんたいの近さが よくても、文字のふち など 色が3つ以上まざる所は 2色では にじむ。そういう所が 多い模様(1% より多い)は 詰めない(moyou.js)
  var SE = 0, SA = 0, BAD = 0, WMX = 0;
  //   out・by0・by1 を渡すと、かたまりの行 by0〜by1 だけを out に書く(少しずつ詰めて、画面を止めないため)
  function encode(px, w, h, st, out, by0, by1) {
    var bw = (w + 3) >> 2, bh = (h + 3) >> 2;
    if (!out) { out = new Uint8Array(bw * bh * 16); by0 = 0; by1 = bh; }
    SE = 0; SA = 0; BAD = 0; WMX = 0;
    var bx, by, x, y, n, o, sx, sy, i, k, e0;
    for (by = by0; by < by1; by++) for (bx = 0; bx < bw; bx++) {
      var rmin = 255, rmax = 0, gmin = 255, gmax = 0, bmin = 255, bmax = 0, amin = 255, amax = 0, r, g, b, a;
      n = 0;
      for (y = 0; y < 4; y++) {
        sy = by * 4 + y; if (sy >= h) sy = h - 1;
        for (x = 0; x < 4; x++) {
          sx = bx * 4 + x; if (sx >= w) sx = w - 1;
          o = (sy * w + sx) * 4; r = px[o]; g = px[o + 1]; b = px[o + 2]; a = px[o + 3];
          R[n] = r; G[n] = g; B[n] = b; A[n] = a; n++;
          if (r < rmin) rmin = r; if (r > rmax) rmax = r; if (g < gmin) gmin = g; if (g > gmax) gmax = g;
          if (b < bmin) bmin = b; if (b > bmax) bmax = b; if (a < amin) amin = a; if (a > amax) amax = a;
        }
      }
      o = (by * bw + bx) * 16;
      if (rmin === rmax && gmin === gmax && bmin === bmax && amin === amax) {
        // 1色だけのかたまり
        out[o] = 0xFC; out[o + 1] = 0xFD; out[o + 2] = out[o + 3] = out[o + 4] = out[o + 5] = out[o + 6] = out[o + 7] = 0xFF;
        out[o + 8] = out[o + 9] = rmin; out[o + 10] = out[o + 11] = gmin; out[o + 12] = out[o + 13] = bmin; out[o + 14] = out[o + 15] = amin;
        continue;
      }
      e0 = SE + SA;
      if (amin === 255) blockRGB(out, o, rmax - rmin, gmax - gmin, bmax - bmin);
      else blockRGBA(out, o, amax - amin);
      e0 = SE + SA - e0; if (e0 > 144 * 48) BAD++; if (e0 > WMX) WMX = e0;      // 16点×3色で 平均のずれが 12 をこえた
    }
    if (st) { st.se = (st.se || 0) + SE; st.sa = (st.sa || 0) + SA; st.n = (st.n || 0) + bw * (by1 - by0) * 16; st.bad = (st.bad || 0) + BAD; st.nb = (st.nb || 0) + bw * (by1 - by0); if (WMX > (st.wmx || 0)) st.wmx = WMX; }
    return out;
  }
  // 元との近さ(PSNR)。色 と すきとおり。大きいほど 元に近い(40 以上で ほぼ見分けがつかない)
  function chikasa(st) {
    var mc = st.se / (st.n * 3), ma = st.sa / st.n;
    return { iro: mc > 0 ? 10 * Math.log(255 * 255 / mc) / Math.LN10 : 99, suki: ma > 0 ? 10 * Math.log(255 * 255 / ma) / Math.LN10 : 99, nijimi: st.nb ? 100 * (st.bad || 0) / st.nb : 0, warui: Math.sqrt((st.wmx || 0) / 48) };
  }

  // すきとおる所が無い かたまり(色2つ + 3ビット×16)
  function blockRGB(out, o, dr0, dg0, db0) {
    var i, mr = 0, mg = 0, mb = 0;
    for (i = 0; i < 16; i++) { mr += R[i]; mg += G[i]; mb += B[i]; }
    mr /= 16; mg /= 16; mb /= 16;
    var xx = 0, xy = 0, xz = 0, yy = 0, yz = 0, zz = 0, dr, dg, db;
    for (i = 0; i < 16; i++) { dr = R[i] - mr; dg = G[i] - mg; db = B[i] - mb; xx += dr * dr; xy += dr * dg; xz += dr * db; yy += dg * dg; yz += dg * db; zz += db * db; }
    // いちばん色がばらつく向き(くり返しで求める)
    var vx = dr0, vy = dg0, vz = db0, nx, ny, nz, m, it;
    for (it = 0; it < 4; it++) {
      nx = xx * vx + xy * vy + xz * vz; ny = xy * vx + yy * vy + yz * vz; nz = xz * vx + yz * vy + zz * vz;
      m = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz)); if (m < 1e-9) break;
      vx = nx / m; vy = ny / m; vz = nz / m;
    }
    m = Math.sqrt(vx * vx + vy * vy + vz * vz) || 1; vx /= m; vy /= m; vz /= m;
    var tmin = 1e9, tmax = -1e9, t;
    for (i = 0; i < 16; i++) { t = (R[i] - mr) * vx + (G[i] - mg) * vy + (B[i] - mb) * vz; T[i] = t; if (t < tmin) tmin = t; if (t > tmax) tmax = t; }
    var e0r = mr + vx * tmin, e0g = mg + vy * tmin, e0b = mb + vz * tmin, e1r = mr + vx * tmax, e1g = mg + vy * tmax, e1b = mb + vz * tmax;
    var sp = tmax - tmin, q, f, gq;
    if (sp > 1e-6) {
      // まざり具合を決めて、その まざり具合に いちばん合う2色を 解きなおす(2回)
      for (it = 0; it < 2; it++) {
        var Aa = 0, Bb = 0, Cc = 0, Xr = 0, Xg = 0, Xb = 0, Yr = 0, Yg = 0, Yb = 0;
        dr = e1r - e0r; dg = e1g - e0g; db = e1b - e0b; m = dr * dr + dg * dg + db * db; if (m < 1e-9) break;
        for (i = 0; i < 16; i++) {
          t = ((R[i] - e0r) * dr + (G[i] - e0g) * dg + (B[i] - e0b) * db) / m;
          q = t <= 0 ? 0 : (t >= 1 ? 7 : (t * 7 + 0.5) | 0);
          f = F3[q]; gq = 1 - f; Aa += gq * gq; Bb += f * gq; Cc += f * f;
          Xr += gq * R[i]; Xg += gq * G[i]; Xb += gq * B[i]; Yr += f * R[i]; Yg += f * G[i]; Yb += f * B[i];
        }
        var det = Aa * Cc - Bb * Bb;
        if (det < 1e-4) break;
        e0r = (Cc * Xr - Bb * Yr) / det; e0g = (Cc * Xg - Bb * Yg) / det; e0b = (Cc * Xb - Bb * Yb) / det;
        e1r = (Aa * Yr - Bb * Xr) / det; e1g = (Aa * Yg - Bb * Xg) / det; e1b = (Aa * Yb - Bb * Xb) / det;
      }
    }
    var E0r = c8(e0r), E0g = c8(e0g), E0b = c8(e0b), E1r = c8(e1r), E1g = c8(e1g), E1b = c8(e1b);
    dr = E1r - E0r; dg = E1g - E0g; db = E1b - E0b; m = dr * dr + dg * dg + db * db;
    for (i = 0; i < 16; i++) {
      if (m === 0) { Q[i] = 0; continue; }
      t = ((R[i] - E0r) * dr + (G[i] - E0g) * dg + (B[i] - E0b) * db) / m;
      Q[i] = t <= 0 ? 0 : (t >= 1 ? 7 : (t * 7 + 0.5) | 0);
    }
    for (i = 0; i < 16; i++) { f = F3[Q[i]]; t = R[i] - (E0r + dr * f); SE += t * t; t = G[i] - (E0g + dg * f); SE += t * t; t = B[i] - (E0b + db * f); SE += t * t; }
    // 決まり: 2つ目の色の合計が 1つ目より小さいと 別の読み方(青の詰め)になるので、入れかえる
    if (E1r + E1g + E1b < E0r + E0g + E0b) {
      t = E0r; E0r = E1r; E1r = t; t = E0g; E0g = E1g; E1g = t; t = E0b; E0b = E1b; E1b = t;
      for (i = 0; i < 16; i++) Q[i] = 7 - Q[i];
    }
    EV[0] = E0r; EV[1] = E1r; EV[2] = E0g; EV[3] = E1g; EV[4] = E0b; EV[5] = E1b;
    // 形の番号 83(4×4・3ビット)・色の持ち方 8(RGB そのまま)
    var L = 83 | (8 << 13);
    out[o] = L & 255; out[o + 1] = (L >> 8) & 255; out[o + 2] = (L >> 16) | ((EV[0] << 1) & 255);
    for (i = 1; i < 6; i++) out[o + 2 + i] = (EV[i - 1] >> 7) | ((EV[i] << 1) & 255);
    out[o + 8] = EV[5] >> 7;
    var pos, v;
    for (i = 0; i < 16; i++) { pos = 125 - 3 * i; v = REV3[Q[i]] << (pos & 7); out[o + (pos >> 3)] |= v & 255; if (v > 255) out[o + (pos >> 3) + 1] |= v >> 8; }
  }

  // すきとおる所がある かたまり(色とすきとおり 2つ + 2ビット×16)
  function blockRGBA(out, o, da0) {
    var i, mr = 0, mg = 0, mb = 0, ma = 0, nv = 0, cr = 0, cg = 0, cb = 0;
    // すっかり すきとおった点の色は 見えないので、見える点の色の平均に そろえる(ふちが黒ずまないように)
    for (i = 0; i < 16; i++) if (A[i] > 0) { cr += R[i]; cg += G[i]; cb += B[i]; nv++; }
    if (nv > 0 && nv < 16) { cr /= nv; cg /= nv; cb /= nv; for (i = 0; i < 16; i++) if (A[i] === 0) { R[i] = cr; G[i] = cg; B[i] = cb; } }
    for (i = 0; i < 16; i++) { mr += R[i]; mg += G[i]; mb += B[i]; ma += A[i]; }
    mr /= 16; mg /= 16; mb /= 16; ma /= 16;
    var c00 = 0, c01 = 0, c02 = 0, c03 = 0, c11 = 0, c12 = 0, c13 = 0, c22 = 0, c23 = 0, c33 = 0, dr, dg, db, da;
    var rmn = 255, rmx = 0, gmn = 255, gmx = 0, bmn = 255, bmx = 0;
    for (i = 0; i < 16; i++) {
      dr = R[i] - mr; dg = G[i] - mg; db = B[i] - mb; da = A[i] - ma;
      c00 += dr * dr; c01 += dr * dg; c02 += dr * db; c03 += dr * da; c11 += dg * dg; c12 += dg * db; c13 += dg * da; c22 += db * db; c23 += db * da; c33 += da * da;
      if (R[i] < rmn) rmn = R[i]; if (R[i] > rmx) rmx = R[i]; if (G[i] < gmn) gmn = G[i]; if (G[i] > gmx) gmx = G[i]; if (B[i] < bmn) bmn = B[i]; if (B[i] > bmx) bmx = B[i];
    }
    var vx = rmx - rmn, vy = gmx - gmn, vz = bmx - bmn, vw = da0, nx, ny, nz, nw, m, it, t;
    for (it = 0; it < 5; it++) {
      nx = c00 * vx + c01 * vy + c02 * vz + c03 * vw; ny = c01 * vx + c11 * vy + c12 * vz + c13 * vw; nz = c02 * vx + c12 * vy + c22 * vz + c23 * vw; nw = c03 * vx + c13 * vy + c23 * vz + c33 * vw;
      m = Math.max(Math.abs(nx), Math.abs(ny), Math.abs(nz), Math.abs(nw)); if (m < 1e-9) break;
      vx = nx / m; vy = ny / m; vz = nz / m; vw = nw / m;
    }
    m = Math.sqrt(vx * vx + vy * vy + vz * vz + vw * vw) || 1; vx /= m; vy /= m; vz /= m; vw /= m;
    var tmin = 1e9, tmax = -1e9;
    for (i = 0; i < 16; i++) { t = (R[i] - mr) * vx + (G[i] - mg) * vy + (B[i] - mb) * vz + (A[i] - ma) * vw; if (t < tmin) tmin = t; if (t > tmax) tmax = t; }
    var e0r = mr + vx * tmin, e0g = mg + vy * tmin, e0b = mb + vz * tmin, e0a = ma + vw * tmin, e1r = mr + vx * tmax, e1g = mg + vy * tmax, e1b = mb + vz * tmax, e1a = ma + vw * tmax;
    var q, f, gq;
    if (tmax - tmin > 1e-6) {
      for (it = 0; it < 2; it++) {
        var Aa = 0, Bb = 0, Cc = 0, Xr = 0, Xg = 0, Xb = 0, Xa = 0, Yr = 0, Yg = 0, Yb = 0, Ya = 0;
        dr = e1r - e0r; dg = e1g - e0g; db = e1b - e0b; da = e1a - e0a; m = dr * dr + dg * dg + db * db + da * da; if (m < 1e-9) break;
        for (i = 0; i < 16; i++) {
          t = ((R[i] - e0r) * dr + (G[i] - e0g) * dg + (B[i] - e0b) * db + (A[i] - e0a) * da) / m;
          q = t <= 0 ? 0 : (t >= 1 ? 3 : (t * 3 + 0.5) | 0);
          f = F2[q]; gq = 1 - f; Aa += gq * gq; Bb += f * gq; Cc += f * f;
          Xr += gq * R[i]; Xg += gq * G[i]; Xb += gq * B[i]; Xa += gq * A[i]; Yr += f * R[i]; Yg += f * G[i]; Yb += f * B[i]; Ya += f * A[i];
        }
        var det = Aa * Cc - Bb * Bb;
        if (det < 1e-4) break;
        e0r = (Cc * Xr - Bb * Yr) / det; e0g = (Cc * Xg - Bb * Yg) / det; e0b = (Cc * Xb - Bb * Yb) / det; e0a = (Cc * Xa - Bb * Ya) / det;
        e1r = (Aa * Yr - Bb * Xr) / det; e1g = (Aa * Yg - Bb * Xg) / det; e1b = (Aa * Yb - Bb * Xb) / det; e1a = (Aa * Ya - Bb * Xa) / det;
      }
    }
    var E0r = c8(e0r), E0g = c8(e0g), E0b = c8(e0b), E0a = c8(e0a), E1r = c8(e1r), E1g = c8(e1g), E1b = c8(e1b), E1a = c8(e1a);
    dr = E1r - E0r; dg = E1g - E0g; db = E1b - E0b; da = E1a - E0a; m = dr * dr + dg * dg + db * db + da * da;
    for (i = 0; i < 16; i++) {
      if (m === 0) { Q[i] = 0; continue; }
      t = ((R[i] - E0r) * dr + (G[i] - E0g) * dg + (B[i] - E0b) * db + (A[i] - E0a) * da) / m;
      Q[i] = t <= 0 ? 0 : (t >= 1 ? 3 : (t * 3 + 0.5) | 0);
    }
    var wa;
    for (i = 0; i < 16; i++) { f = F2[Q[i]]; wa = A[i] / 255; t = R[i] - (E0r + dr * f); SE += wa * t * t; t = G[i] - (E0g + dg * f); SE += wa * t * t; t = B[i] - (E0b + db * f); SE += wa * t * t; t = A[i] - (E0a + da * f); SA += t * t; }
    if (E1r + E1g + E1b < E0r + E0g + E0b) {
      t = E0r; E0r = E1r; E1r = t; t = E0g; E0g = E1g; E1g = t; t = E0b; E0b = E1b; E1b = t; t = E0a; E0a = E1a; E1a = t;
      for (i = 0; i < 16; i++) Q[i] = 3 - Q[i];
    }
    EV[0] = E0r; EV[1] = E1r; EV[2] = E0g; EV[3] = E1g; EV[4] = E0b; EV[5] = E1b; EV[6] = E0a; EV[7] = E1a;
    // 形の番号 66(4×4・2ビット)・色の持ち方 12(RGBA そのまま)
    var L = 66 | (12 << 13);
    out[o] = L & 255; out[o + 1] = (L >> 8) & 255; out[o + 2] = (L >> 16) | ((EV[0] << 1) & 255);
    for (i = 1; i < 8; i++) out[o + 2 + i] = (EV[i - 1] >> 7) | ((EV[i] << 1) & 255);
    out[o + 10] = EV[7] >> 7;
    var pos, v;
    for (i = 0; i < 16; i++) { pos = 126 - 2 * i; v = REV2[Q[i]] << (pos & 7); out[o + (pos >> 3)] |= v & 255; if (v > 255) out[o + (pos >> 3) + 1] |= v >> 8; }
  }

  // ---- 遠く用の 縮めた段(半分ずつ)を作る。色の模様は 光の強さに直してから平均する(描く側が作る物と 同じ明るさになる) ----
  var S2L = null, L2S = null;
  function lut() {
    if (S2L) return;
    S2L = new Float32Array(256); L2S = new Uint8Array(4097);
    var i, c;
    for (i = 0; i < 256; i++) { c = i / 255; S2L[i] = c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
    for (i = 0; i <= 4096; i++) { c = i / 4096; L2S[i] = Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); }
  }
  //   out・y0・y1 を渡すと、できあがりの行 y0〜y1 だけを out に書く(大きい絵を 少しずつ縮めて、画面を止めないため)
  function hanbun(px, w, h, srgb, out, ya, yb) {
    var nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), x, y, x0, x1, y0, y1, a, b, c, d, o, k;
    if (!out) { out = new Uint8Array(nw * nh * 4); ya = 0; yb = nh; }
    if (srgb) lut();
    for (y = ya; y < yb; y++) {
      y0 = Math.min(h - 1, y * 2); y1 = Math.min(h - 1, y * 2 + 1);
      for (x = 0; x < nw; x++) {
        x0 = Math.min(w - 1, x * 2); x1 = Math.min(w - 1, x * 2 + 1);
        a = (y0 * w + x0) * 4; b = (y0 * w + x1) * 4; c = (y1 * w + x0) * 4; d = (y1 * w + x1) * 4; o = (y * nw + x) * 4;
        if (srgb) { for (k = 0; k < 3; k++) out[o + k] = L2S[((S2L[px[a + k]] + S2L[px[b + k]] + S2L[px[c + k]] + S2L[px[d + k]]) * 1024 + 0.5) | 0]; }
        else { for (k = 0; k < 3; k++) out[o + k] = (px[a + k] + px[b + k] + px[c + k] + px[d + k] + 2) >> 2; }
        out[o + 3] = (px[a + 3] + px[b + 3] + px[c + 3] + px[d + 3] + 2) >> 2;
      }
    }
    return { px: out, w: nw, h: nh };
  }
  // 上下を ひっくり返す(描く側の決まりに合わせる)
  function sakasa(px, w, h) {
    var out = new Uint8Array(w * h * 4), y, row = w * 4;
    for (y = 0; y < h; y++) out.set(px.subarray(y * row, y * row + row), (h - 1 - y) * row);
    return out;
  }
  // まとめ: 点 → [{data,width,height}…](mips = true なら 1×1 まで)
  function tsumeru(px, w, h, opt) {
    opt = opt || {};
    var cur = { px: opt.flipY ? sakasa(px, w, h) : px, w: w, h: h }, out = [];
    for (;;) {
      out.push({ data: encode(cur.px, cur.w, cur.h), width: cur.w, height: cur.h });
      if (!opt.mips || (cur.w === 1 && cur.h === 1)) break;
      cur = hanbun(cur.px, cur.w, cur.h, !!opt.srgb);
    }
    return out;
  }
  function bytes(w, h, mips) { var b = 0; for (;;) { b += ((w + 3) >> 2) * ((h + 3) >> 2) * 16; if (!mips || (w === 1 && h === 1)) break; w = Math.max(1, w >> 1); h = Math.max(1, h >> 1); } return b; }

  root.OBRA_astc = { encode: encode, chikasa: chikasa, hanbun: hanbun, sakasa: sakasa, tsumeru: tsumeru, bytes: bytes };
})(typeof window !== 'undefined' ? window : this);
