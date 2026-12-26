// 花火の スターマイン(年末年始) ── 2026-12-26
//   ノブさん「いろいろな模様を いろいろな色と形で。次は何が出るんだろう、と ずっと見ていて おもしろいものに。3Dグラフィック・デジタルの良さを」
//   ノブさん「細々している。いちばん でかい花火を ふんだんに・思い切った演出・龍も 大きく・ぜんぶ スターマインで・10分に 凝縮」→ 10の幕(下の star)
//   しくみ: ふつうの花火(hanabi_keshiki.js の P・G)に、「絵の玉」(D)を まぜる。
//     絵の玉 = 花火の星が 開いて → 空中で 形になって 止まり → 立体で 回り → 色が 流れ → べつの形に 変わり → 火の粉になって 散る
//   粒は 専用の材料(下の mat)で 描く。hamabe.js の fwChunkMake が B.dj を 見て 形を 作る(絵の玉が ない間は 描く回数 +0)
//   動き(aM.x): 0 まん中から 開く / 1 その場に 描く(ペンの ように 順に) / 2 船から のぼって 形になる / 3 ゆれる(鐘) / 4 ゆっくり のぼる(日の出・月)
//              5 鶴(はばたいて 飛ぶ) / 6 龍(道に そって のぼる) / 7 布(なみうつ) / 8 光の柱(音の波) / 9 銀河(内側ほど 速く 回る) / 10 龍の 火の粉 / 11 火の鳥 / 12 大滝
//   終わり方(aM.z): 0 消える / 1 金の 火の粉になって 落ちる / 2 はじけて 散る
(function () {
  'use strict';
  var PI = Math.PI, TAU = PI * 2;
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  // ================= 形(線の たば)。大きさは だいたい 半径 1 =====================
  //   線 = { p: [[x,y,z]…], g: 色の組, c: 輪に とじる }
  function maru(r, z, g, cx, cy, n) { var p = [], i; n = n || 48; for (i = 0; i < n; i++) p.push([(cx || 0) + Math.cos(i / n * TAU) * r, (cy || 0) + Math.sin(i / n * TAU) * r, z || 0]); return { p: p, g: g || 0, c: 1 }; }
  function sen(g, pts) { return { p: pts, g: g }; }
  function mawasu(l, a) { var c = Math.cos(a), s = Math.sin(a); return { g: l.g, c: l.c, p: l.p.map(function (q) { return [q[0] * c - q[1] * s, q[0] * s + q[1] * c, q[2]]; }) }; }
  function kurikaesu(n, l, a0) { var o = [], i; for (i = 0; i < n; i++) o.push(mawasu(l, (a0 || 0) + i / n * TAU)); return o; }
  function hanabira(r0, r1, w, z0, z1, g) { var p = [], i, n = 14; for (i = 0; i <= n; i++) { var u = i / n; p.push([lerp(r0, r1, u), Math.sin(u * PI) * w * (0.6 + 0.6 * u), lerp(z0, z1, u)]); } for (i = n - 1; i > 0; i--) { u = i / n; p.push([lerp(r0, r1, u), -Math.sin(u * PI) * w * (0.6 + 0.6 * u), lerp(z0, z1, u)]); } return { p: p, g: g, c: 1 }; }
  var MANDALA = {
    // 花: 花びら 3重
    hana: function () { return [].concat(kurikaesu(6, hanabira(0.1, 0.42, 0.13, 0.32, 0.2, 0)), kurikaesu(12, hanabira(0.36, 0.74, 0.12, 0.16, 0, 1)), kurikaesu(12, hanabira(0.68, 1, 0.1, 0, -0.2, 2), PI / 12), [maru(0.09, 0.34, 3)]); },
    // 星: {12/5} の 星形と 輪
    hoshi: function () { var p = [], q = [], i; for (i = 0; i < 12; i++) p.push([Math.cos(i * 5 / 12 * TAU) * 0.8, Math.sin(i * 5 / 12 * TAU) * 0.8, 0.12]); for (i = 0; i < 8; i++) q.push([Math.cos(i * 3 / 8 * TAU) * 0.42, Math.sin(i * 3 / 8 * TAU) * 0.42, 0.3]); return [{ p: p, g: 1, c: 1 }, { p: q, g: 0, c: 1 }, maru(0.86, 0, 2), maru(1, -0.12, 2)].concat(kurikaesu(24, sen(3, [[0.88, 0, 0], [0.98, 0, -0.1]]))); },
    // 雪の結晶
    yuki: function () { var o = [], e; [[0.95, 0], [0.62, PI / 6]].forEach(function (q, h) { e = q[0]; o = o.concat(kurikaesu(6, sen(h, [[0.1, 0, 0.1], [e, 0, 0]]), q[1])); (h ? [0.5, 0.78] : [0.36, 0.58, 0.8]).forEach(function (f) { var l = e * (1.05 - f) * 0.62 + 0.05; [1, -1].forEach(function (s) { o = o.concat(kurikaesu(6, sen(2, [[e * f, 0, 0.04], [e * f + l * 0.6, s * l * 0.85, 0.02]]), q[1])); }); }); }); o.push(maru(0.2, 0.16, 3, 0, 0, 6)); return o; },
    // 七宝(輪の かさなり)
    shippo: function () { var o = [maru(0.36, 0.2, 0)], i; for (i = 0; i < 6; i++) o.push(maru(0.36, 0.12, 1, Math.cos(i / 6 * TAU) * 0.36, Math.sin(i / 6 * TAU) * 0.36)); for (i = 0; i < 12; i++) { var r = i % 2 ? 0.62 : 0.72; o.push(maru(0.27, -0.05, 2, Math.cos(i / 12 * TAU) * r, Math.sin(i / 12 * TAU) * r, 30)); } o.push(maru(1, -0.16, 3)); return o; },
    // うず(両まわりの らせん)
    uzu: function () { var o = [], h, i; for (h = 0; h < 2; h++) { var p = []; for (i = 0; i <= 26; i++) { var u = i / 26, r = 0.08 + 0.92 * u, a = (h ? -1 : 1) * u * 2.4; p.push([Math.cos(a) * r, Math.sin(a) * r, 0.34 * (1 - u * u) * (h ? 1 : -1)]); } o = o.concat(kurikaesu(12, sen(h, p))); } return o; },
    // 麻の葉(六角)
    asanoha: function () { var o = [], R = 0.5, i, j, C = [[0, 0]]; for (i = 0; i < 6; i++) C.push([Math.cos(i / 6 * TAU + PI / 6) * R * 1.0, Math.sin(i / 6 * TAU + PI / 6) * R * 1.0]); C.forEach(function (c, h) { for (j = 0; j < 6; j++) { var a = j / 6 * TAU, b = a + TAU / 12, v = [c[0] + Math.cos(a) * R * 0.98, c[1] + Math.sin(a) * R * 0.98, h ? 0 : 0.2], m = [c[0] + Math.cos(b) * R * 0.5, c[1] + Math.sin(b) * R * 0.5, h ? 0 : 0.2], w = [c[0] + Math.cos(b + TAU / 12) * R * 0.98, c[1] + Math.sin(b + TAU / 12) * R * 0.98, h ? 0 : 0.2]; o.push(sen(h ? 1 + h % 2 : 0, [[c[0], c[1], h ? 0 : 0.2], v])); o.push(sen(h ? 1 + h % 2 : 0, [v, m, w])); o.push(sen(3, [[c[0], c[1], h ? 0 : 0.2], m])); } }); return o; },
    // 梅
    ume: function () { var o = [], p = [], i; for (i = 0; i <= 22; i++) { var a = lerp(-2.2, 2.2, i / 22); p.push([0.56 + Math.cos(a) * 0.4, Math.sin(a) * 0.4, 0.1 - 0.2 * Math.cos(a)]); } o = kurikaesu(5, sen(0, p), PI / 2); o = o.concat(kurikaesu(15, sen(3, [[0.1, 0, 0.12], [0.36, 0, 0.26]]), PI / 2)); o.push(maru(0.09, 0.14, 3, 0, 0, 12)); return o; }
  };
  function tama(l) { return l.map(function (q) { return { g: q.g, c: q.c, p: q.p.map(function (v) { var r = Math.hypot(v[0], v[1]), a = Math.atan2(v[1], v[0]), f = Math.min(1, r) * PI * 0.98; return [Math.sin(f) * Math.cos(a), Math.sin(f) * Math.sin(a), Math.cos(f)]; }) }; }); }          // 平らな もようを 球に まるめる
  // ---- 立体 ----
  function hen(V, d, tol, g) { var o = [], i, j; for (i = 0; i < V.length; i++) for (j = i + 1; j < V.length; j++) { var L = Math.hypot(V[i][0] - V[j][0], V[i][1] - V[j][1], V[i][2] - V[j][2]); if (Math.abs(L - d) < tol) o.push(sen((g || 0) + (i % 3), [V[i], V[j]])); } return o; }
  function kakeru(l, s) { return l.map(function (q) { return { g: q.g, c: q.c, p: q.p.map(function (v) { return [v[0] * s, v[1] * s, v[2] * s]; }) }; }); }
  var RITTAI = {
    rippou: function () { var V = [], k = 0.577; [-k, k].forEach(function (x) { [-k, k].forEach(function (y) { [-k, k].forEach(function (z) { V.push([x, y, z]); }); }); }); var o = hen(V, 2 * k, 0.01, 0), W = V.map(function (v) { return [v[0] * 0.5, v[1] * 0.5, v[2] * 0.5]; }); o = o.concat(hen(W, k, 0.01, 1)); V.forEach(function (v, i) { o.push(sen(3, [v, W[i]])); }); return o; },          // 立方体の 中に 立方体
    nijumen: function () { var f = 1.618034, k = 1 / Math.hypot(1, f), V = []; [-1, 1].forEach(function (a) { [-1, 1].forEach(function (b) { V.push([0, a * k, b * f * k], [a * k, b * f * k, 0], [b * f * k, 0, a * k]); }); }); return hen(V, 2 * k, 0.01, 0); },
    musubi: function () { var p = [], i, n = 260; for (i = 0; i < n; i++) { var t = i / n * TAU, r = 0.66 + 0.3 * Math.cos(3 * t); p.push([r * Math.cos(2 * t), r * Math.sin(2 * t), 0.36 * Math.sin(3 * t)]); } var q = p.map(function (v) { return [v[0] * 0.93, v[1] * 0.93, v[2] + 0.09]; }), s = p.map(function (v) { return [v[0] * 1.06, v[1] * 1.06, v[2] - 0.06]; }); return [{ p: p, g: 0, c: 1 }, { p: q, g: 1, c: 1 }, { p: s, g: 2, c: 1 }]; },
    chikyu: function () { var o = [], i, j; for (i = 0; i < 8; i++) { var p = []; for (j = 0; j < 40; j++) { var a = j / 40 * TAU; p.push([Math.cos(a) * Math.cos(i * PI / 8), Math.sin(a), Math.cos(a) * Math.sin(i * PI / 8)]); } o.push({ p: p, g: 0, c: 1 }); } [-0.75, -0.4, 0, 0.4, 0.75].forEach(function (y) { var r = Math.sqrt(1 - y * y), q = []; for (j = 0; j < 40; j++) q.push([Math.cos(j / 40 * TAU) * r, y, Math.sin(j / 40 * TAU) * r]); o.push({ p: q, g: 1, c: 1 }); }); return o; },
    rasen: function () { var a = [], b = [], o = [], i; for (i = 0; i <= 90; i++) { var u = i / 90, t = u * TAU * 2.1, y = lerp(-1.1, 1.1, u); a.push([Math.cos(t) * 0.42, y, Math.sin(t) * 0.42]); b.push([-Math.cos(t) * 0.42, y, -Math.sin(t) * 0.42]); if (i % 5 === 2) o.push(sen(2, [a[i], b[i]])); } return [sen(0, a), sen(1, b)].concat(o); },
    jairo: function () { return [0, 1, 2].map(function (h) { var l = maru(1 - h * 0.22, 0, h, 0, 0, 60); return { g: h, c: 1, p: l.p.map(function (v) { return h === 0 ? v : (h === 1 ? [v[0], v[2] + v[1] * 0.3, v[1] * 0.95] : [v[1] * 0.3, v[0], v[1] * 0.95]); }) }; }).concat(kakeru(RITTAI.nijumen(), 0.32).map(function (q) { q.g = 3; return q; })); }
  };
  // ---- 布の もよう(横 -1.2〜1.2・縦 -0.7〜0.7) ----
  var NUNO = {
    seigaiha: function () { var o = [], y, x, h, r = 0.24; for (y = 0; y < 7; y++) for (x = -5; x <= 5; x++) { var cx = x * r * 1.0 + (y % 2 ? r / 2 : 0), cy = -0.72 + y * r * 0.86; if (Math.abs(cx) > 1.12) continue; for (h = 0; h < 3; h++) { var p = [], R = r * (0.5 - h * 0.15), i; for (i = 0; i <= 8; i++) { var a = lerp(0.12, PI - 0.12, i / 8); p.push([cx + Math.cos(a) * R, cy + Math.sin(a) * R * 1.35, 0]); } o.push(sen(h, p)); } } return o; },
    asanoha: function () { var o = [], R = 0.3, y, x, j; for (y = -2; y <= 2; y++) for (x = -4; x <= 4; x++) { var cx = x * R * 0.866 * 1.0 * 1.0 + (y % 2 ? R * 0.433 : 0), cy = y * R * 0.75 * 1.2; if (Math.abs(cx) > 1.08) continue; for (j = 0; j < 6; j++) { var a = j / 6 * TAU + PI / 6, b = a + TAU / 12; o.push(sen(j % 2, [[cx, cy, 0], [cx + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.6, 0]])); o.push(sen(2, [[cx + Math.cos(a) * R * 0.5, cy + Math.sin(a) * R * 0.6, 0], [cx + Math.cos(b) * R * 0.26, cy + Math.sin(b) * R * 0.31, 0]])); } } return o; },
    shippo: function () { var o = [], y, x, r = 0.2; for (y = -3; y <= 3; y++) for (x = -5; x <= 5; x++) { var cx = x * r * 1.0 + (y % 2 ? 0 : 0), cy = y * r; if (Math.abs(cx) > 1.1) continue; o.push(maru(r * 0.71, 0, (x + y) % 2 ? 0 : 1, cx, cy, 18)); } return o; },
    yagasuri: function () { var o = [], y, x, h; for (x = -4; x <= 4; x++) for (y = -2; y <= 2; y++) { var w = 0.12, cx = x * 0.26, cy = y * 0.3 + (x % 2 ? 0.15 : 0); for (h = 0; h < 4; h++) { o.push(sen(x % 2 ? 0 : 1, [[cx - w, cy + h * 0.06 - 0.09, 0], [cx, cy + h * 0.06 - 0.16, 0], [cx + w, cy + h * 0.06 - 0.09, 0]])); } } return o; }
  };
  // ---- 線の たば → n個の 星(長さに あわせて 同じ間で)。[x, y, z, 組, 0〜1] ----
  function hoshiNarabe(L, n) {
    var tot = 0, i, j, S = [], out = [];
    L.forEach(function (l) { var p = l.c ? l.p.concat([l.p[0]]) : l.p; for (j = 0; j < p.length - 1; j++) { var d = Math.hypot(p[j + 1][0] - p[j][0], p[j + 1][1] - p[j][1], p[j + 1][2] - p[j][2]); S.push([p[j], p[j + 1], d, l.g]); tot += d; } });
    var k = 0, ac = 0;
    for (i = 0; i < n; i++) { var t = (i + 0.5) / n * tot; while (k < S.length - 1 && ac + S[k][2] < t) { ac += S[k][2]; k++; } var s = S[k], u = s[2] ? clamp((t - ac) / s[2], 0, 1) : 0; out.push([lerp(s[0][0], s[1][0], u), lerp(s[0][1], s[1][1], u), lerp(s[0][2], s[1][2], u), s[3], i / n]); }
    return out;
  }
  // ---- 文字・数字 → 星 ----
  function moji(t, n, gyou) {
    var c = document.createElement('canvas'), L = String(t).split('\n'), fs = 120, w = 0, x, y, i; var g = c.getContext('2d', { willReadFrequently: true }), F = '900 ' + fs + 'px "Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Noto Sans CJK JP",sans-serif';
    g.font = F; L.forEach(function (s) { w = Math.max(w, g.measureText(s).width); }); c.width = Math.ceil(w) + 24; c.height = Math.ceil(fs * 1.16 * L.length) + 24;
    g.font = F; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; L.forEach(function (s, h) { g.fillText(s, c.width / 2, 12 + fs * 1.16 * (h + 0.5)); });
    var D = g.getImageData(0, 0, c.width, c.height).data, P = [], cnt = 0; for (i = 3; i < D.length; i += 4) if (D[i] > 128) cnt++;
    var st = Math.max(1, Math.sqrt(cnt / n)); for (y = 0, i = 0; y < c.height; y += st, i++) for (x = (i % 2) * st / 2; x < c.width; x += st) { if (D[(Math.floor(y) * c.width + Math.floor(x)) * 4 + 3] > 128) P.push([-(x - c.width / 2) / c.width * 2, -(y - c.height / 2) / c.width * 2, 0, 0, x / c.width]); }
    var o = []; if (!P.length) P.push([0, 0, 0, 0, 0]); for (i = 0; i < n; i++) o.push(P[Math.floor(i * P.length / n) % P.length]); return o;
  }
    
  // ================= 粒の 材料 =================
  function mat(THREE, shared, mir) {
    var u = { uMir: { value: mir } }, k; for (k in shared) u[k] = shared[k];
    return new THREE.ShaderMaterial({
      uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uT, uScale, uMinPx, uMaxPx, uMir, uWater, uFogN, uFogF; uniform vec2 uYose;',
        'attribute vec3 aP; attribute vec3 aQ; attribute vec4 aT; attribute vec4 aC; attribute vec4 aD; attribute vec4 aR; attribute vec4 aM;',
        'varying vec3 vCol; varying float vA; varying float vFog;',
        'mat2 ro(float a){ float c = cos(a), s = sin(a); return mat2(c, s, -s, c); }',
        'vec3 michi(float w, vec3 o){ float u = w / o.y, ph = o.x; float R = mix(4.0, 31.0, smoothstep(0.0, 80.0, u)), a = ph + u * 0.037, h = max(0.0, u) * 0.44, k = h / 104.0; k *= k; return vec3(R * sin(a), h / sqrt(sqrt(1.0 + k * k)) * o.z, R * cos(a) * 0.8) * o.y; }',
        'vec3 niji(float h){ return clamp(abs(fract(h + vec3(0.0, 0.667, 0.333)) * 6.0 - 3.0) - 1.0, 0.0, 1.0) * 0.86 + 0.14; }',
        'void main(){',
        '  float A = uT - aT.w - aT.x, a = A - aM.y, md = aM.x, b = 0.0; vec3 q = aP, col = aC.rgb;',
        '  vec3 ps = vec3(40.0 + (position.x - 40.0) * uYose.x, position.y * uYose.y, position.z);',
        '  float sd = fract(sin(dot(aP + aQ, vec3(12.9898, 78.233, 37.719))) * 43758.5453);',
        '  if (a > 0.0 && A < aT.y) {',
        '    float s = 1.0 - pow(1.0 - clamp(a / aM.w, 0.0, 1.0), 3.0), f = aT.z > 0.0 ? smoothstep(0.0, 1.4, A - aT.z - sd * 0.4) : 0.0, X = max(0.0, A - aT.y + 2.2), em = aM.z, tr = 1.0;',
        '    b = 0.95 * smoothstep(0.0, 0.12, a) + 1.5 * exp(-a * 4.5);',
        '    if (md < 4.5) {',
        '      if (md < 0.5) q = aP * s; else if (md > 1.5 && md < 2.5) q = mix(vec3(aP.x * 0.1, 15.0 - ps.y, 0.0), aP, vec3(s * s, s, s));',
        '      q = mix(q, aQ, f); float w = sin(3.14159 * f); q.xz = ro(w * 0.45) * q.xz; q *= 1.0 + 0.16 * w; b += 0.7 * w;',
        '      if (md > 2.5 && md < 3.5) q.xy = ro(0.3 * sin(A * 2.0)) * q.xy;',
        '      if (md > 3.5) q.y += mix(-aR.z, 0.0, smoothstep(0.0, 6.0, A)); else q.xy = ro(aR.z * A) * q.xy;',
        '      q.xz = ro(aR.x * (md > 0.2 && md < 0.4 ? max(0.0, A - aT.z - 0.7) : A) + aR.y * sin(A * 0.9)) * q.xz;',
        '    } else if (md < 5.5) {',                     // 鶴
        '      float an = 0.62 * sin(A * 4.4 + aQ.y) * smoothstep(0.0, 9.0, abs(aP.z)) + 0.16; q = vec3(aP.x, aP.y + abs(aP.z) * sin(an), aP.z * cos(an)); q.y += 0.9 * sin(A * 4.4 + aQ.y + 1.6);',
        '      q.yz = ro(-0.42) * q.yz; q.xz = ro(aR.x) * q.xz; q.x *= aQ.x; q.x += aQ.x * aR.z * (A - aT.y * 0.5); q.y += 5.0 * sin(A * 0.7 + aQ.y); em = 0.0;',
        '    } else if (md < 6.5) {',                     // 龍
        '      float uu = aR.z * A - max(aP.x, 0.0), kk = aQ.y; if (uu < 0.0) b = 0.0;',          // 頭(aP.x < 0)は 曲げずに まっすぐ 前へ
        '      vec3 c0 = michi(uu, aQ), tg = normalize((michi(uu + kk, aQ) - michi(uu - kk, aQ)) * vec3(1.0, uYose.y, 1.0)), n1 = normalize(cross(tg, vec3(0.0, 1.0, 0.0))), n2 = cross(n1, tg);',
        '      float wv = 1.6 * kk * sin(uu / kk * 0.13 - A * 2.0); q = c0; q.y *= uYose.y; q += n1 * aP.y + n2 * (aP.z + wv) - tg * min(aP.x, 0.0); b *= smoothstep(0.0, 5.0 * kk, uu);',
        '    } else if (md < 7.5) {',                     // 布
        '      q = mix(aP * vec3(s, 1.0, 1.0), aQ, f); b += 0.8 * sin(3.14159 * f); q.z += 11.0 * sin(q.x * 0.07 + A * 1.7); q.y += 4.0 * sin(q.x * 0.055 - A * 1.2); q.xz = ro(aR.y * sin(A * 0.7)) * q.xz;',
        '      b *= 0.72 + 0.5 * pow(0.5 + 0.5 * cos(q.x * 0.07 + A * 1.7), 3.0);',          // 波の 山が 光る
        '    } else if (md < 8.5) {',                     // 光の柱
        '      float hx = aP.x * aQ.y, h = 5.0 + 15.0 * (0.5 + 0.5 * sin(hx * 0.16 + A * 3.1)) + 15.0 * (0.5 + 0.5 * sin(hx * 0.09 - A * 2.2)) * (0.5 + 0.5 * sin(A * 6.2)) + 7.0 * sin(hx * 0.31 + A * 5.0);',
        '      h *= 1.3 * aQ.x * smoothstep(0.0, 1.5, a) * (1.0 - smoothstep(0.0, 1.8, X)); float e = h - aP.y; b *= step(0.0, e) * (0.5 + 1.4 * exp(-e * 0.45 / aQ.x)); em = 0.0;',
        '    } else if (md > 11.5) {',                    // 大滝: 空の上の 線から 海まで 落ちつづける
        '      float ta = fract(A * aR.z + aP.y), en = smoothstep(0.0, 0.25, a) * (1.0 - smoothstep(0.0, 2.0, X)); q = vec3(aP.x + aP.z * ta, -(ps.y - 1.0) * ta * ta, aP.z); if (a < ta / aR.z) en = 0.0;',
        '      b = en * (0.55 + 0.5 * step(0.5, fract(A * 7.0 + sd * 31.0))) * (1.15 - 0.75 * ta) * smoothstep(0.0, 0.03, ta) + en * 1.6 * exp(-ta * 60.0); em = 0.0;',
        '    } else if (md > 10.5) {',                    // 火の鳥(正面・はばたく)。aQ.x = 大きさ・aQ.y = のぼる高さ
        '      float ax = abs(aP.x) / aQ.x, wk = smoothstep(0.03, 0.35, ax), fl = sin(A * 2.7 - ax * 0.9), an = 0.08 + 0.46 * fl; q = vec3(aP.x * mix(1.0, cos(an), wk), aP.y + abs(aP.x) * sin(an) * wk, aP.z + abs(aP.x) * 0.35 * fl * wk);',
        '      float dn = max(0.0, -aP.y / aQ.x - 0.16) * (1.0 - wk); q.x += aQ.x * 0.17 * dn * sin(A * 2.1 + dn * 4.5); q.xz = ro(aR.y * sin(A * 0.7)) * q.xz; q.y += aQ.x * 0.05 * cos(A * 2.7) - aQ.y * (1.0 - smoothstep(0.0, 4.5, A));',
        '      b *= 0.85 + 0.35 * sin(A * 5.0 - length(aP.xy) / aQ.x * 8.0);',
        '    } else if (md > 9.5) {',                     // 龍が こぼす 火の粉
        '      q = michi(aP.x, aQ); q.y *= uYose.y; q += vec3(aP.y, 1.0, aP.z) * 5.0 * aQ.y * (1.0 - exp(-a * 1.6)); q.y -= 1.7 * a * a; b *= exp(-a * 0.9) * (1.0 - smoothstep(1.8, 2.6, a)) * (0.4 + step(0.4, fract(A * 9.0 + sd * 31.0))); em = 0.0;',
        '    } else {',                                   // 銀河
        '      float rr = length(aP.xz) , th = aR.x * A * 26.0 / (12.0 + rr); q = aP * s; q.xz = ro(th) * q.xz; q = mix(q, aQ, f); q.yz = ro(0.95 + 0.18 * sin(A * 0.5)) * q.yz; q.xy = ro(0.28) * q.xy;',
        '    }',
        '    vec3 c2 = aD.rgb; float wt = aD.w;',
        '    if (wt < 0.5) col = mix(col, c2, f); else if (wt < 1.5) { float k = 0.5 + 0.5 * sin(aR.w * 6.2832 - A * 2.6); col = mix(col, c2, k); b *= 0.75 + 0.5 * k; } else if (wt < 2.5) col = niji(aR.w - A * 0.16) * max(col.r, max(col.g, col.b)); else col = mix(col, c2, smoothstep(0.35, 0.65, aR.w + 0.12 * sin(A * 2.0)));',
        '    col = mix(vec3(1.0, 0.96, 0.88) * max(col.r, max(col.g, col.b)), col, smoothstep(0.0, 0.5, a));',
        '    b *= 0.84 + 0.16 * sin(A * 13.0 + sd * 60.0);',
        '    if (X > 0.0) {',
        '      if (em > 1.5) { vec3 dr = normalize(q + vec3(sd - 0.5, 0.3 - sd * 0.4, 0.2)); q += dr * (26.0 + 26.0 * sd) * (1.0 - exp(-2.0 * X)) * 0.9; q.y -= 1.9 * X * X; b *= 1.0 + 1.2 * exp(-X * 6.0); }',
        '      else if (em > 0.5) { q.y -= (1.6 + 2.6 * sd) * X * X; q.x += (sd - 0.5) * 4.0 * X; col = mix(col, vec3(1.0, 0.62, 0.22), smoothstep(0.0, 0.9, X)); b *= 0.6 + 0.9 * step(0.45, fract(A * 9.0 + sd * 31.0)); }',
        '      b *= 1.0 - smoothstep(0.5, 2.2, X);',
        '    }',
        '    b *= exp(-aT.w * 7.0);',
        '  }',
        '  if (b <= 0.004) { gl_Position = vec4(2.0, 2.0, 2.0, 1.0); gl_PointSize = 0.0; vA = 0.0; vCol = vec3(0.0); vFog = 0.0; return; }',
        '  vec3 p = ps + q; if (uMir > 0.5) { p.y = uWater - (max(p.y, uWater) - uWater) * 0.34; b *= 0.42; } else p.y = max(p.y, 0.4);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0); float d2 = max(-mv.z, 0.1);',
        '  gl_PointSize = clamp(aC.w * uScale / d2 * 2.6 * (0.7 + 0.35 * min(b, 1.6)), uMinPx, uMaxPx);',
        '  vCol = col * b * aC.w; vA = 1.0; vFog = smoothstep(uFogN, uFogF, d2) * 0.3;',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogC; varying vec3 vCol; varying float vA; varying float vFog;',
        'void main(){',
        '  vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;',
        '  float core = exp(-r2 * 7.0), halo = exp(-r2 * 2.4) * 0.28 * (1.0 - r2), mx = max(vCol.r, max(vCol.g, vCol.b));',
        '  vec3 c = vCol * halo + (vCol * 0.78 + vec3(mx * 0.22)) * core * 0.9;',
        '  gl_FragColor = vec4(mix(c, uFogC * (core + halo), vFog) * vA, 1.0);',
        '}'].join('\n')
    });
  }
  var ZOKU = [['position', 'o', 3], ['aP', 'p', 3], ['aQ', 'q', 3], ['aT', 't', 4], ['aC', 'c', 4], ['aD', 'd', 4], ['aR', 'r', 4], ['aM', 'm', 4]];
  function geo(THREE, D) { var g = new THREE.BufferGeometry(); ZOKU.forEach(function (z) { g.setAttribute(z[0], new THREE.Float32BufferAttribute(D[z[1]], z[2])); }); return g; }

  // ================= 絵の玉 → 粒 =================
  function emit(B, sh, karui, X) {
    var o = sh.o, D = B.dj || (B.dj = { o: [], p: [], q: [], t: [], c: [], d: [], r: [], m: [] }), R0 = X.mulberry(sh.seed), kk = karui ? 0.6 : 1;
    function C(h) { return typeof h === 'string' ? X.col((window.OBRA_HANABI && OBRA_HANABI.iro[h]) || h) : h; }
    var BR = function (q) { var k = o.bri == null ? 1 : o.bri; return [q[0] * k, q[1] * k, q[2] * k]; }, cs = (o.c || ['kin', 'shiro']).map(C), c2 = (o.c2 || o.c || ['shiro']).map(C), R = o.R || 40, life = o.life || 8, nT = o.nT || (karui ? 2 : 3), st = o.step || 0.05;
    function put(P, Q, e) {
      var i, k, z = (e.size || 1.5) === 1.5 && o.size ? o.size : (e.size || 1.5), ZB = Math.pow(Math.min(1, 1.5 / z), 0.85); BR = function (q) { var h = (o.bri == null ? 1 : o.bri) * ZB; return [q[0] * h, q[1] * h, q[2] * h]; };          // 太い粒は 明るさも 上がる(材料が 大きさを かける)ので その分 下げる = 色が 白く つぶれない
      for (i = 0; i < P.length; i++) {
        var a = P[i], b = Q ? Q[i] : a, g = a[3] || 0, c = BR(cs[g % cs.length]), d = BR(c2[(Q ? b[3] || 0 : g) % c2.length]), dl = e.dl ? e.dl(a, i) : 0, wz = e.wz ? (typeof e.wz === 'function' ? e.wz(g) : e.wz) : 0, m = e.nT || nT;
        for (k = 0; k < m; k++) {
          D.o.push(sh.cx, sh.cz, -sh.cy); D.p.push(a[0], a[1], a[2]); D.q.push(b[0], b[1], b[2]); D.t.push(sh.tb, life, Q ? (o.tm || life * 0.45) : 0, k * st);
          D.c.push(c[0], c[1], c[2], z * (1 - 0.5 * k / m)); D.d.push(d[0], d[1], d[2], o.wave || 0); D.r.push(e.wy || 0, e.sway || 0, wz, e.ph ? e.ph(a) : a[4] || 0); D.m.push(e.md || 0, dl, o.ex == null ? 2 : o.ex, o.op || 1.1);
        }
      }
    }
    function big(P, s) { return P.map(function (v) { return [v[0] * s, v[1] * s, v[2] * s, v[3], v[4]]; }); }
    // 形を 変えるとき: 近い 角度どうしを つなぐ(まっすぐ ぐちゃっと ならず、うずを まいて 変わる)
    function narabe(P) { return P.slice().sort(function (a, b) { return Math.atan2(a[1], a[0]) - Math.atan2(b[1], b[0]); }); }
    var N = Math.round((o.n || 620) * kk), P, Q = null, i, k, ty = o.k;
    function rad(a) { return Math.hypot(a[0], a[1]) / R; }
    if (ty === 'mandala') {
      P = big(hoshiNarabe(MANDALA[o.a](), N), R); if (o.b) Q = big(hoshiNarabe(o.b === 'tama' ? tama(MANDALA[o.a]()) : MANDALA[o.b](), N), R * (o.b === 'tama' ? 0.9 : 1)); if (Q && o.b !== 'tama') { P = narabe(P); Q = narabe(Q); }
      put(P, Q, { wz: o.gyaku ? function (g) { return (g % 2 ? -1 : 1) * (o.wz || 0.3); } : o.wz || 0.25, sway: o.sway == null ? 0.38 : o.sway, wy: o.wy || 0, md: o.b === 'tama' ? 0.3 : 0, dl: function (a) { return rad(a) * 0.5; }, ph: function (a) { return rad(a) * 1.2; } });
    } else if (ty === 'rittai') {
      P = big(hoshiNarabe(RITTAI[o.a](), N), R); if (o.b) Q = big(hoshiNarabe(o.b === 'tama' ? RITTAI.chikyu() : RITTAI[o.b](), N), R);
      put(P, Q, { wy: o.wy || 0.8, wz: o.wz || 0.12, dl: function (a, h) { return h / P.length * 0.7; } });
    } else if (ty === 'nuno') {
      P = big(hoshiNarabe(NUNO[o.a](), N), R); Q = o.b ? big(hoshiNarabe(NUNO[o.b](), N), R) : null; if (Q) { var key = function (a, b) { return Math.round(a[0] / 6) - Math.round(b[0] / 6) || a[1] - b[1]; }; P.sort(key); Q.sort(key); }
      put(P, Q, { md: 7, sway: 0.35, nT: 1, dl: function (a) { return (a[0] / R + 1.2) * 0.7; }, ph: function (a) { return a[0] / R * 0.6 + a[1] / R * 0.35; } });
    } else if (ty === 'moji') {
      P = big(moji(o.a, N), R); if (o.b) Q = big(moji(o.b, N), o.Rb || R);
      put(P, Q, { md: o.md || 0, sway: 0.22, nT: karui ? 1 : 2, dl: function (a) { return a[4] * (o.okure || 0.4); } });
    } else if (ty === 'ginga') {
      P = []; for (i = 0; i < N; i++) { var u = Math.pow(R0(), 0.62), arm = i % 4, jt = (R0() - 0.5) * 0.7 * (1 - u * 0.6), th = arm * PI / 2 + u * 4.6 + jt, r = u * R, core = i % 6 === 0; if (core) { r = R0() * R * 0.22; th = R0() * TAU; } P.push([Math.cos(th) * r, (R0() - 0.5) * R * 0.1 * (core ? 2.2 : 1 - u), Math.sin(th) * r, core ? 3 : (u < 0.45 ? 0 : (u < 0.75 ? 1 : 2)), u]); }
      put(P, null, { md: 9, wy: o.wy || 0.55, dl: function (a) { return a[4] * 0.7; }, nT: karui ? 1 : 2 });
    } else if (ty === 'hashira') {
      P = []; var nc = (karui ? 21 : 33) + (o.K ? 6 : 0), nr = (karui ? 16 : 22) + (o.K ? 12 : 0); for (i = 0; i < nc; i++) for (k = 0; k < nr; k++) P.push([lerp(-R, R, i / (nc - 1)), (k * 52 / nr + 0.4) * (o.K || 1), 0, k > nr * 0.7 ? 2 : (k > nr * 0.4 ? 1 : 0), i / nc + k * 0.012]);
      Q = P.map(function (v) { return [o.K || 1, 44 / R, 0, v[3], 0]; }); put(P, Q, { md: 8, nT: 1 });
    } else if (ty === 'fuji') {
      // 富士: 光の線で 立体の 山。上は 雪、すそは 青〜むらさき。ゆっくり 回る
      var L = [], nm = 30, prof = function (h) { return 0.13 + 0.87 * Math.pow(1 - h, 1.7); }; for (i = 0; i < nm; i++) { var th2 = i / nm * TAU, ys = 0.62 + (i % 2 ? 0.08 : -0.08), a1 = [], a2 = []; for (k = 0; k <= 12; k++) { var h = k / 12, rf = prof(h), pt = [Math.cos(th2) * rf, h * 0.94, Math.sin(th2) * rf * 0.7]; if (h <= ys) a1.push(pt); if (h >= ys - 0.05) a2.push(pt); } L.push(sen(k % 2, a1)); L.push(sen(2, a2)); }
      var sn = [], kr = []; for (i = 0; i <= nm; i++) { var t3 = i / nm * TAU, y3 = 0.62 + (i % 2 ? 0.08 : -0.08), r3 = prof(y3); sn.push([Math.cos(t3) * r3, y3 * 0.94, Math.sin(t3) * r3 * 0.7]); kr.push([Math.cos(t3) * 0.13, 0.94, Math.sin(t3) * 0.09]); } L.push(sen(2, sn)); L.push(sen(2, kr)); L.push(sen(2, sn));
      P = big(hoshiNarabe(L, N), R); put(P, null, { md: 1, wy: 0.16, nT: 1, dl: function (a) { return a[1] / R * 2.0; } });
    } else if (ty === 'hi') {          // 日の出(月): 輪を かさねた 丸 + 光の すじ
      var H = []; if (o.suji) H = H.concat(kurikaesu(24, sen(1, [[0.72, 0, 0], [1.0, 0, 0]])), kurikaesu(24, sen(1, [[0.72, 0, 0], [0.86, 0, 0]]), TAU / 48));
      var nh = Math.round(N * (o.suji ? 0.62 : 1)); P = H.length ? hoshiNarabe(H, N - nh) : []; for (i = 0; i < nh; i++) { var rh = Math.sqrt((i + 0.5) / nh) * 0.62, th = i * 2.39996; P.push([Math.cos(th) * rh, Math.sin(th) * rh, 0, 0, 0]); } P = big(P, R); put(P, null, { md: 4, wz: o.noboru || 34, nT: 1, ph: function (a) { return rad(a); } });
    } else if (ty === 'ougi') {        // 扇: はしから ぱらぱらと 開く
      var OL = [], no = 15, p0, p1; for (i = 0; i <= no; i++) { var ao = lerp(PI * 0.94, PI * 0.06, i / no); OL.push(sen(1, [[Math.cos(ao) * 0.1, Math.sin(ao) * 0.1, 0], [Math.cos(ao) * 0.45, Math.sin(ao) * 0.45, i % 2 ? 0.05 : -0.05]])); OL.push(sen(0, [[Math.cos(ao) * 0.45, Math.sin(ao) * 0.45, i % 2 ? 0.05 : -0.05], [Math.cos(ao), Math.sin(ao), i % 2 ? 0.1 : -0.1]])); }
      [0.45, 0.72, 1].forEach(function (r, h) { p0 = []; for (i = 0; i <= 48; i++) { p1 = lerp(PI * 0.94, PI * 0.06, i / 48); p0.push([Math.cos(p1) * r, Math.sin(p1) * r, 0]); } OL.push(sen(h === 1 ? 2 : 0, p0)); }); OL.push(maru(0.16, 0.05, 2, -0.42, 0.62, 20)); OL.push(maru(0.13, 0.05, 2, 0.02, 0.84, 20)); OL.push(maru(0.17, 0.05, 2, 0.46, 0.6, 20));
      P = big(hoshiNarabe(OL, N), R).map(function (v) { return [v[0], v[1] - R * 0.45, v[2], v[3], v[4]]; }); put(P, null, { md: 1, sway: 0.4, nT: 1, dl: function (a) { return clamp(1 - Math.atan2(a[1] + R * 0.45, a[0]) / PI, 0, 1) * 1.6; } });
    } else if (ty === 'kane') {        // 除夜の鐘
      var KL = [], pr = [[0, 0], [0.2, -0.02], [0.33, -0.12], [0.38, -0.3], [0.41, -0.8], [0.44, -1.15], [0.5, -1.3], [0.5, -1.36]]; for (i = 0; i < 14; i++) { var tk = i / 14 * TAU; KL.push(sen(0, pr.map(function (q) { return [Math.cos(tk) * q[0], q[1], Math.sin(tk) * q[0]]; }))); } [[0.37, -0.28], [0.4, -0.62], [0.425, -0.95], [0.5, -1.33]].forEach(function (q) { var l = maru(q[0], 0, 1, 0, 0, 40); KL.push({ g: 1, c: 1, p: l.p.map(function (v) { return [v[0], q[1], v[1]]; }) }); }); KL.push(maru(0.09, 0, 1, 0, 0.09, 16));
      P = big(hoshiNarabe(KL, N), R); put(P, null, { md: 3, nT: 2, dl: function (a) { return -a[1] / R * 0.6; } });
    } else if (ty === 'tsuru') {       // 鶴: x=前・y=上・z=つばさ
      P = []; var TL = [sen(0, [[-6, 0, 0], [-2, 0.7, 0], [2, 0.9, 0], [4.5, 1.4, 0], [7, 2.3, 0], [9.4, 2.7, 0]]), sen(0, [[-6, 0, 0], [-2, -0.9, 0], [2, -0.6, 0], [4.5, 0.7, 0], [7, 1.9, 0]]), sen(2, [[9.2, 2.9, 0], [10, 2.8, 0]]), sen(1, [[10, 2.7, 0], [11.8, 2.4, 0]]), sen(1, [[-6, 0, 0], [-12.5, -0.6, 0.3]]), sen(1, [[-6, -0.2, 0], [-12.5, -1, -0.3]])];
      [1, -1].forEach(function (s) { TL.push(sen(0, [[2.8, 0.8, 0], [3.6, 0.8, 5 * s], [2.2, 0.8, 10 * s], [-0.6, 0.8, 15 * s]])); for (i = 0; i < 11; i++) { var w = i / 10, x0 = lerp(2.9, -0.4, w * w), z0 = lerp(0.8, 14.6, w), ln = lerp(4.6, 5.6, Math.sin(w * PI)) * (1 - 0.25 * w); TL.push(sen(w > 0.55 ? 3 : 0, [[x0, 0.8, z0 * s], [x0 - ln, 0.7, (z0 + w * 2.2) * s]])); } });
      P = big(hoshiNarabe(TL, N), R); P.forEach(function (v) { v[5] = 1; }); Q = P.map(function (v) { return [o.dir || 1, o.ph || 0, 0, v[3], 0]; });
      put(P, Q, { md: 5, wy: 0.5, wz: o.v || 13, nT: 1, size: o.size || 0.95 });
    } else if (ty === 'taki') {        // 大滝
      var nx = karui ? 46 : 74; P = []; for (i = 0; i < N; i++) { var xi = (i % nx + 0.5) / nx * 2 - 1; P.push([xi * R, R0(), (R0() - 0.5) * 7, i % 4 === 0 ? 1 : (i % 7 === 0 ? 2 : 0), 0]); }
      put(P, null, { md: 12, wz: 0.3, nT: karui ? 1 : 2, dl: function (a) { return Math.abs(a[0]) / R * 1.6; } });
    } else if (ty === 'houou') {       // 火の鳥: 正面を 向いて つばさを ひろげる(横の はば = 半径1)
      var HL = [], fe = function (g, x0, y0, x1, y1, w, z) { var dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy) || 1, nx2 = -dy / l * w, ny2 = dx / l * w, a1 = [], a2 = []; for (var h = 0; h <= 10; h++) { var u = h / 10, f = Math.sin(Math.pow(u, 0.75) * PI); a1.push([x0 + dx * u + nx2 * f, y0 + dy * u + ny2 * f, z || 0]); a2.push([x0 + dx * u - nx2 * f, y0 + dy * u - ny2 * f, z || 0]); } HL.push(sen(g, a1)); HL.push(sen(g, a2)); HL.push(sen(2, [[x0, y0, z || 0], [x1, y1, z || 0]])); };
      [1, -1].forEach(function (s) {
        var ed = function (w) { return [0.05 + 0.87 * w, 0.06 + 0.4 * Math.sin(Math.pow(w, 0.8) * 2.35)]; }, e0 = [], j; for (j = 0; j <= 20; j++) { var q3 = ed(j / 20); e0.push([q3[0] * s, q3[1], 0]); } HL.push(sen(3, e0)); HL.push(sen(2, e0.map(function (v) { return [v[0], v[1] - 0.025, 0]; })));
        for (j = 0; j < 13; j++) { var w = (j + 0.6) / 13, a3 = ed(w), an2 = lerp(-1.75, 0.02, Math.pow(w, 1.35)), ln2 = lerp(0.3, 0.52, Math.sin(w * 2.2)); fe(w > 0.6 ? 0 : 1, a3[0] * s, a3[1], (a3[0] + Math.cos(an2) * ln2 * 0.62) * s, a3[1] + Math.sin(an2) * ln2, 0.026, 0.01); }          // 風切り羽
        for (j = 0; j < 8; j++) { w = (j + 0.5) / 9; a3 = ed(w); fe(2, a3[0] * s, a3[1], (a3[0] + 0.03) * s, a3[1] - lerp(0.17, 0.2, w), 0.022, 0.03); }          // 内がわの 羽
        [[0.10, -0.86], [0.26, -0.74], [0.42, -0.55]].forEach(function (q4, h) { var c5 = []; for (j = 0; j <= 16; j++) { var u5 = j / 16; c5.push([(0.03 + (q4[0] - 0.03) * u5 + 0.05 * Math.sin(u5 * PI)) * s, -0.2 + (q4[1] + 0.2) * u5, 0]); } HL.push(sen(h % 2 ? 1 : 0, c5)); HL.push(sen(2, c5.map(function (v) { return [v[0] + 0.018 * s, v[1], 0]; }))); HL.push(maru(0.058, 0, 2, q4[0] * s, q4[1] - 0.05, 18)); HL.push(maru(0.03, 0, 1, q4[0] * s, q4[1] - 0.05, 12)); fe(0, q4[0] * s, q4[1] - 0.1, (q4[0] * 1.1) * s, q4[1] - 0.24, 0.024); });          // 尾の かざり羽
        HL.push(sen(0, [[0.035 * s, 0.28, 0.04], [0.05 * s, 0.18, 0.05], [0.085 * s, 0.05, 0.06], [0.08 * s, -0.08, 0.05], [0.04 * s, -0.22, 0.02]])); HL.push(sen(1, [[0.0, 0.2, 0.08], [0.045 * s, 0.05, 0.09], [0.0, -0.12, 0.08]]));          // 胸
        HL.push(sen(2, [[0.012 * s, 0.4, 0], [0.05 * s, 0.5, 0], [0.12 * s, 0.55, 0]])); HL.push(sen(2, [[0.006 * s, 0.41, 0], [0.025 * s, 0.54, 0], [0.05 * s, 0.62, 0]]));          // 冠羽
      });
      fe(1, 0, -0.2, 0, -0.98, 0.03); HL.push(maru(0.05, 0.05, 0, 0, 0.345, 20)); HL.push(maru(0.03, 0.06, 2, 0, 0.345, 12)); HL.push(sen(3, [[-0.02, 0.33, 0.1], [0, 0.285, 0.13], [0.02, 0.33, 0.1]])); HL.push(sen(2, [[0, 0.4, 0], [0, 0.6, 0]]));          // 尾の まん中・頭・くちばし
      P = big(hoshiNarabe(HL, N), R); Q = P.map(function (v) { return [R, o.noboru || 95, 0, v[3], 0]; }); P.forEach(function (v) { v[4] = Math.hypot(v[0], v[1]) / R * 1.3; });
      var tmH = o.tm; o.tm = 0.0001; put(P, Q, { md: 11, sway: 0.22, nT: karui ? 1 : 2, dl: function (a) { return a[4] * 0.8; }, ph: function (a) { return a[4]; } }); o.tm = tmH;
    } else if (ty === 'ryu') {
      // 龍: x = 頭からの 長さ(うしろへ +)・y = 横・z = 上。S = 体の 太さ・K = 道も 体も ぜんぶ 大きく
      var BL = o.nagasa || 125, S = o.S || 1, KR = o.K || 1, ring = Math.round((karui ? 6 : 8) + S * (karui ? 1.8 : 3)), dx = (karui ? 1.3 : 0.95) * (0.6 + S * 0.42), VK = (o.v || 17) * KR, q2; P = [];
      var futo = function (x) { return S * 3.1 * Math.min(1, 0.72 + x / (9 * S)) * Math.pow(1 - clamp((x - BL * 0.4) / (BL * 0.6), 0, 1), 0.72); };
      for (var x = 0, h2 = 0; x < BL; x += dx, h2++) { var rf2 = futo(x); for (i = 0; i < ring; i++) { var tr = (i + (h2 % 2) * 0.5) / ring * TAU, up = Math.sin(tr); P.push([x + (up < 0 ? 0.5 : 0), Math.cos(tr) * rf2, up * rf2, up < -0.45 ? 1 : 0, x * 0.02 + i % 2 * 0.1]); } if (h2 % 2 === 0) for (k = 1; k < 6; k++) P.push([x + k * 0.42 * S, 0, rf2 + k * 0.62 * S, 2, x * 0.02]); }          // 体・うろこ・背びれ
      [17 * S, 44 * S].forEach(function (fx) { if (fx > BL * 0.85) return; [1, -1].forEach(function (s) { for (k = 0; k < 16; k++) P.push([fx + k * 0.3 * S, s * (2.6 + k * 0.25) * S, (-1.8 - k * 0.27) * S, 0, 0]); for (i = -1; i <= 1; i++) for (k = 0; k < 7; k++) P.push([fx + (4.8 - k * 0.5) * S, s * (6.4 + i * k * 0.22) * S, (-5.9 - k * 0.22) * S, 2, 0]); }); });          // 手足と つめ
      var KAO = [sen(0, [[1, 3.0], [-2, 3.7], [-5, 3.3], [-7, 2.0], [-11, 1.8], [-12.6, 2.6], [-13.4, 1.6], [-12.6, 0.4], [-9, 0.2], [-5, -0.2]]), sen(0, [[-5, -0.5], [-9, -1.6], [-11.6, -2.0], [-11.4, -3.0], [-7, -3.0], [-2, -2.8], [1, -3.0]]), sen(1, [[-11.6, 0.4], [-11.2, -0.9], [-10.8, 0.3], [-9, 0.2], [-8.7, -0.8], [-8.3, 0.1]]), sen(2, [[-1.5, 3.7], [2, 6.0], [6.5, 7.6]]), sen(2, [[1.4, 5.7], [2.6, 8.2]]), sen(3, [[-5.6, 2.4], [-4.4, 2.9], [-3.6, 2.2], [-4.8, 1.8], [-5.6, 2.4]]), sen(3, [[-5.2, 2.3], [-4.4, 2.5], [-4.0, 2.2], [-4.8, 2.0]])];          // [前後, 上]
      [1, -1].forEach(function (s) { hoshiNarabe(KAO.map(function (l) { return { g: l.g, p: l.p.map(function (v) { return [v[0], v[1], 0]; }) }; }), Math.round((170 + 60 * S) * kk)).forEach(function (v) { var ww = (v[3] === 2 ? 1.5 : (v[0] < -7 ? 1.3 : 2.2)); P.push([v[0] * S, s * ww * S * (v[3] === 1 ? 0.9 : 1), v[1] * S, v[3], 0.5]); });
        for (k = 0; k < 40; k++) { var w2 = k / 39; P.push([(-12.6 + w2 * 17) * S, s * (1.3 + Math.sin(w2 * 3) * 4.2) * S, (1.4 + Math.sin(w2 * 5) * 2.0) * S, 2, w2]); }          // ひげ
        for (i = 0; i < 7; i++) for (k = 0; k < 12; k++) P.push([(1 + k * 0.72) * S, s * (2.4 + k * 0.24 + (i % 2) * 0.4) * S, (3.2 - i * 1.0 + k * 0.12) * S, 1, k * 0.07]); });          // たてがみ
      P = big(P, KR); q2 = [o.ph || 0, KR, o.hk || 1]; Q = P.map(function (v) { return [q2[0], q2[1], q2[2], v[3], 0]; });
      var tmS = o.tm; o.tm = 0.0001; put(P, Q, { md: 6, wz: VK, nT: 1, size: (o.size || 1) * Math.pow(S * KR, 0.55) * 1.0 }); o.tm = tmS;
      // 通ったあとに こぼれる 金の 火の粉
      var KO = [], KQ = [], KD = []; for (var t4 = 0.6; t4 < life - 2.6; t4 += karui ? 0.07 : 0.035) { var uk = VK * t4 - (4 + R0() * 70) * KR; if (uk < 3) continue; KO.push([uk, R0() * 2 - 1, R0() * 2 - 1, 0, 0]); KQ.push([q2[0], q2[1], q2[2], 0, 0]); KD.push(t4); }
      var bS = o.bri; o.bri = 1; put(KO, KQ, { md: 10, nT: 1, size: 1.1 * KR * 1.2, dl: function (a, h) { return KD[h]; } }); o.bri = bS;
    } else return false;
    return true;
  }

  // ================= 10の幕(ぜんぶ スターマイン・10分) ── 2026-12-26 作り直し =================
  //   ノブさん「全体的に 細々している。いちばん でかい花火を ふんだんに。龍も もっと大きく。すべてが スターマインで ガンガン 打って かまわない。10分に 凝縮して」
  //   → 玉は 半径 55〜105m(前は 20〜45m)・星も 太く。絵は 画面の 幅いっぱい。静かな 時間は 作らない(幕の おわりと つぎの はじまりを かさねる)
  //   K = { P: 空で 開く玉, G: 船から 出るもの, D: 絵の玉, rr, pick, sweep, xAt, toki('yuku' 年内 / 'kuru' 年明け), nen(年) }
  var BYOU = 616;          // 10幕 × 約1分
  var KEI = [
    ['maku', '黄金の幕開け', '3、2、1。いきなり いちばん 大きな花から'],
    ['mangekyo', '万華鏡(まんげきょう)', '空ぜんぶが くるりと 回る'],
    ['ryu', 'のぼり双龍(そうりゅう)', '海から 二ひき。そして、金の 大龍'],
    ['hana', '百花繚乱(ひゃっかりょうらん)', '春も 夏も、ひとつの 空に'],
    ['taki', '光の大滝', '空の上から 海まで、光が 落ちる'],
    ['ginga', '銀河と 光の結晶', '星が あつまり、形に なって、また 星に かえる'],
    ['hinotori', '錦絵と 火の鳥', '布が ひろがり、扇が ひらき、鳥が はばたく'],
    ['taiko', '祭り太鼓', 'ドン、ドン、ドドン。お腹に ひびく'],
    ['yukutoshi', 'ゆく年 くる年', 'ことしに ありがとう。そして、つぎの年へ'],
    ['grand', 'グランドフィナーレ 三尺玉', 'さいごは、空が ぜんぶ 花になる']
  ];
  function kei(toki) {
    return KEI.map(function (k, i) { var o = { key: k[0], name: k[1], sub: k[2], star: i + 1, label: '第' + (i + 1) + '幕「' + k[1] + '」' }; if (k[0] === 'yukutoshi' && toki === 'kuru') o.sub = 'あけまして おめでとう。あたらしい 年へ'; if (k[0] === 'grand') o.fin = 1; return o; });
  }
  // 12/26〜12/31 = 年内 / 1/1〜1/10 = 年明け / ほかは ふだんの 20の景
  function toki(ms) { if (/[?&]star=0/.test(location.search)) return ''; var d = new Date(ms + 9 * 3600e3), m = d.getUTCMonth() + 1, q = d.getUTCDate(); return m === 12 && q >= 26 ? 'yuku' : (m === 1 && q <= 10 ? 'kuru' : ''); }
  function nen(ms) { var d = new Date(ms + 9 * 3600e3); return d.getUTCMonth() === 11 ? d.getUTCFullYear() : d.getUTCFullYear() - 1; }          // ゆく年

  function star(K) {
    var P = K.P, G = K.G, D = K.D, rr = K.rr, pick = K.pick, sweep = K.sweep, NN = ['aka', 'dai', 'ki', 'midori', 'mizu', 'ao', 'murasaki'];
    // 大玉: R = 開いた ときの 半径(m)。その大きさに なるように big を 決め、星も 太くする(futo)
    var RT = { kiku: 44, yae: 44, botan: 42, kamuro: 54, yanagi: 41, yashi: 66, senrin: 33, cross: 42, tenmetsu: 36, dosei: 46, wa: 42, himawari: 36, heart: 30, cho: 30, hoshi: 31, hachi: 27, kurage: 34, rai: 20 };
    function W(tb, ty, R, o) { var q = {}, k; for (k in o) q[k] = o[k]; q.s = 1; q.big = R / RT[ty]; q.futo = 1.25 * Math.pow(Math.max(1, q.big), 0.85); if (q.u == null) q.u = 0.5; if (q.h == null) q.h = 105; q.span = ty === 'kamuro' || ty === 'yanagi' ? 2.4 : 0; return P(tb, ty, q); }
    function tW(tb, ty, R, u, o) { var a = {}, b = {}, k; for (k in o) { a[k] = o[k]; b[k] = o[k]; } a.u = u; b.u = 1 - u; W(tb, ty, R, a); W(tb + 0.05, ty, R, b); }          // 左右 おなじ
    function kabe(tb, n, ty, R, h, cols, ch) { for (var k = 0; k < n; k++) W(tb + Math.abs(k - (n - 1) / 2) * 0.1, ty, R, { u: k / (n - 1), h: h + (k % 2) * 16, c: [cols[k % cols.length], 'shiro'], ch: ch }); }          // まん中から 外へ いっせい
    // 船からの 大きな 扇: 高い扇(せまく・高く)と 広い扇
    function takaougi(tb, cols, o) { o = o || {}; G(tb, 'fan', { u: 0.5, c: cols, futo: 2.7, o: { n: o.n || 9, a0: -29, a1: 29, v: o.v || (o.pop ? 100 : 122), life: 3.2, rainbow: o.niji, pop: o.pop, tl: 1 } }); }
    function hiroougi(tb, cols, o) { o = o || {}; G(tb, 'fan', { u: 0.5, c: cols, futo: 2.4, o: { n: o.n || 11, a0: -64, a1: 64, v: o.v || 74, life: 3.0, rainbow: o.niji, tl: 1 } }); }
    function yokoougi(tb, cols, o) { o = o || {}; G(tb, 'fan', { u: 0.02, c: cols, futo: 2.3, o: { n: 6, a0: -46, a1: 8, v: o.v || 96, life: 3.0, rainbow: o.niji } }); G(tb + 0.05, 'fan', { u: 0.98, c: cols, futo: 2.3, o: { n: 6, a0: 46, a1: -8, v: o.v || 96, life: 3.0, rainbow: o.niji } }); }
    // 足もと: 扇と 低い 大玉を 休まず
    function dodai(a, b, gap, cols, o) {
      o = o || {}; var ty = o.ty || ['botan', 'yae', 'kiku']; for (var tt = a, k = 0; tt < b; tt += gap, k++) {
        var c = [cols[k % cols.length], cols[(k + 1) % cols.length]], w = k % 4;
        if (w === 0) hiroougi(tt, c, o); else if (w === 2) yokoougi(tt, c, o); else tW(tt, ty[(k >> 1) % ty.length], o.R || 46, w === 1 ? 0.02 : 0.16, { h: w === 1 ? 52 : 44, c: [c[0], 'shiro'] });
      }
    }
    // 連打: 大玉を 上へ下へ 右へ左へ
    function ren(a, b, gap, tys, cols, R0, R1, ch) { for (var tt = a, k = 0; tt < b; tt += gap, k++) { var ty = tys[k % tys.length]; W(tt, ty, rr(R0, R1), { u: (k * 0.618 + 0.1) % 1, h: k % 2 ? rr(112, 138) : rr(64, 88), c: [cols[k % cols.length], 'shiro'], ch: ch && ty !== 'kamuro' ? [ch[k % ch.length], 1.5] : null }); } }
    // しめ: 壁 → いちばん 大きな 花と 冠
    function shime(tb, cols, ch, ty) { ty = ty || 'yae'; kabe(tb, 5, 'yae', 62, 78, cols, [ch || 'kin', 1.4]); takaougi(tb + 0.5, [cols[0], 'shiro'], { n: 11 }); kabe(tb + 1.1, 5, 'kiku', 62, 120, cols.slice().reverse()); W(tb + 2.0, 'rai', 50, { h: 90 }); tW(tb + 2.2, 'kamuro', 82, 0.05, { h: 104 }); W(tb + 2.5, ty, 104, { h: 122, c: [cols[0], 'shiro'], ch: [ch || 'kin', 1.6] }); }

    return {
      // 第1幕 黄金の幕開け
      maku: function (t) {
        var k; [['3', 'sora'], ['2', 'momo'], ['1', 'kin']].forEach(function (q, i) { D(t + 0.8 + i * 1.4, 'moji', { a: q[0], g: 1, h: 112, R: 48, n: 420, life: 3.3, c: [q[1]], wave: 0, ex: 2, size: 3.2, bri: 1, op: 0.5, okure: 0, snd: 'mid' }); hiroougi(t + 0.8 + i * 1.4, [q[1], 'shiro']); });
        W(t + 5.4, 'yae', 105, { h: 118, c: ['kin', 'shiro'], ch: ['aka', 1.7] }); W(t + 5.5, 'rai', 60, { h: 90 }); tW(t + 5.8, 'kamuro', 84, 0.02, { h: 92 }); takaougi(t + 5.6, ['kin', 'shiro'], { n: 13 }); hiroougi(t + 6.4, ['kin', 'dai'], { n: 15 });
        for (k = 0; k < 7; k++) W(t + 8.2 + k * 1.35, k % 3 === 2 ? 'yashi' : 'kamuro', k % 3 === 2 ? 95 : 84, { u: [0.1, 0.9, 0.5, 0.25, 0.75, 0.5, 0.05][k], h: k % 2 ? 128 : 96 });
        dodai(t + 8, t + 19, 0.7, ['kin', 'dai', 'shiro']);
        // 色が 1つずつ 加わる
        for (k = 0; k < 8; k++) { W(t + 18.5 + k * 1.5, 'yae', 92, { u: k % 2 ? 0.8 : 0.2, h: k % 2 ? 126 : 90, c: [NN[k % 7], 'shiro'], ch: [NN[(k + 3) % 7], 1.6] }); takaougi(t + 19 + k * 1.5, [NN[k % 7], 'shiro'], { n: 7 }); }
        // 三重の 輪が 空いっぱいに 回る
        D(t + 31, 'rittai', { a: 'jairo', h: 112, R: 96, n: 1100, life: 10.5, wy: 0.9, wz: 0.35, wave: 1, c: ['aka', 'kin', 'dai', 'shiro'], c2: ['ki', 'aka', 'shiro', 'kin'], ex: 2, size: 3.4 });
        for (k = 0; k < 6; k++) W(t + 32.6 + k * 1.3, k % 2 ? 'kiku' : 'botan', 44, { h: 112, c: [k % 2 ? 'kin' : 'aka', 'shiro'] });
        dodai(t + 32, t + 42, 0.6, ['aka', 'kin', 'dai']);
        ren(t + 41.5, t + 54.5, 0.4, ['kiku', 'yae', 'botan', 'kiku', 'kamuro'], ['kin', 'aka', 'shiro', 'dai'], 60, 80, ['shiro', 'kin', 'aka']); for (k = 0; k < 6; k++) (k % 2 ? yokoougi : takaougi)(t + 42.5 + k * 2, ['kin', 'aka']);
        shime(t + 55, ['kin', 'aka', 'shiro']);
      },
      // 第2幕 万華鏡
      mangekyo: function (t) {
        var k; D(t + 1.2, 'mandala', { a: 'hana', b: 'hoshi', h: 112, R: 96, n: 1050, life: 10.4, tm: 4.6, c: ['kin', 'beni', 'momo', 'shiro'], c2: ['ki', 'sora', 'fuji', 'shiro'], ex: 2, size: 3.5 });
        dodai(t + 1.6, t + 10.5, 0.75, ['momo', 'kin', 'beni']);
        W(t + 11, 'yae', 100, { h: 112, c: ['sora', 'shiro'], ch: ['shiro', 1.4] }); tW(t + 11.3, 'tenmetsu', 62, 0.05, { h: 70, c: ['gin', 'shiro'] });
        D(t + 12.6, 'mandala', { a: 'yuki', b: 'tama', h: 112, R: 96, n: 1050, life: 9.8, tm: 4.4, wy: 0.35, c: ['gin', 'sora', 'mizu', 'shiro'], c2: ['ao', 'mizu', 'shiro'], ex: 2, size: 3.5 });
        dodai(t + 13, t + 21.5, 0.75, ['sora', 'gin', 'mizu'], { ty: ['tenmetsu', 'kiku'] });
        kabe(t + 21.6, 5, 'botan', 62, 88, NN); W(t + 22.4, 'senrin', 92, { h: 118, c: ['ki', 'momo'] });
        D(t + 23.6, 'mandala', { a: 'shippo', b: 'asanoha', h: 112, R: 98, n: 1200, life: 9.6, tm: 4.4, wave: 2, gyaku: 1, wz: 0.5, ex: 2, size: 3.4 });
        dodai(t + 24, t + 32, 0.7, NN, { niji: 1 });
        [[0.02, 54, 'ume', ['aka', 'dai', 'ki', 'ki']], [0.98, 98, 'hoshi', ['shiro', 'kin', 'dai', 'ki']], [0.02, 142, 'ume', ['momo', 'beni', 'ki', 'ki']]].forEach(function (q, i) { D(t + 33.6 + i * 0.4, 'mandala', { a: q[2], u: q[0], h: q[1], R: 62, n: 560, life: 6.4, c: q[3], wz: i === 1 ? -0.7 : 0.7, ex: 2, size: 3.0 }); });
        for (k = 0; k < 5; k++) takaougi(t + 34 + k * 1.3, [NN[k], 'shiro'], { niji: 1 });
        kabe(t + 40.2, 5, 'yae', 66, 100, NN, ['shiro', 1.4]);
        D(t + 41.6, 'mandala', { a: 'uzu', b: 'tama', h: 114, R: 104, n: 1500, life: 12, tm: 5.6, wave: 2, gyaku: 1, wz: 0.6, wy: 0.3, ex: 2, size: 3.6 });
        dodai(t + 42, t + 53, 0.5, NN, { niji: 1 }); for (k = 0; k < 5; k++) tW(t + 45 + k * 1.6, 'kiku', 58, k % 2 ? 0 : 0.12, { h: k % 2 ? 130 : 60, c: [NN[k], 'shiro'], ch: [NN[(k + 3) % 7], 1.4] });
        shime(t + 54.6, ['momo', 'ki', 'sora'], 'shiro', 'senrin');
      },
      // 第3幕 のぼり双龍
      ryu: function (t) {
        var k; for (k = 0; k < 8; k++) G(t + 0.4 + k * 0.4, 'suichu', { u: 0.5 + (k % 2 ? 1 : -1) * k * 0.06, big: 3.4, futo: 2.4, c: [k % 2 ? 'sora' : 'kin', 'shiro'] });
        W(t + 1.0, 'rai', 60, { u: 0.2, h: 80 }); W(t + 1.6, 'rai', 60, { u: 0.8, h: 110 }); hiroougi(t + 1.2, ['kin', 'sora'], { n: 15 });
        D(t + 1.8, 'ryu', { g: 1, life: 23, v: 15.5, S: 2.5, K: 1.75, hk: 0.85, nagasa: 165, bri: 0.5, ph: 0, c: ['kin', 'dai', 'aka', 'shiro'], ex: 2 });
        D(t + 2.0, 'ryu', { g: 1, life: 22.8, v: 15.5, S: 2.5, K: 1.75, hk: 0.85, nagasa: 165, bri: 0.5, ph: PI, c: ['sora', 'ao', 'shiro', 'ki'], ex: 2, snd: 'none' });
        for (k = 0; k < 10; k++) (k % 2 ? hiroougi : yokoougi)(t + 4 + k * 1.9, k % 4 < 2 ? ['kin', 'aka'] : ['sora', 'ao']);
        for (k = 0; k < 5; k++) tW(t + 9 + k * 2.8, 'kamuro', 62, 0, { h: k % 2 ? 120 : 66, c: k % 2 ? ['gin', 'shiro'] : ['kin', 'shiro'] });
        // 二ひきが ぶつかる
        W(t + 24.4, 'rai', 60, { h: 130 }); W(t + 24.6, 'yae', 105, { h: 124, c: ['kin', 'shiro'], ch: ['mizu', 1.5] }); kabe(t + 25.4, 5, 'kiku', 66, 80, ['aka', 'kin', 'sora']); takaougi(t + 25.6, ['kin', 'aka'], { n: 13 });
        ren(t + 26.2, t + 32, 0.45, ['botan', 'yae', 'kiku'], ['aka', 'kin', 'sora'], 60, 78, ['kin', 'shiro']);
        // 金の 大龍
        W(t + 32.4, 'rai', 60, { h: 70 }); hiroougi(t + 32.6, ['kin', 'aka'], { n: 17 });
        D(t + 32.8, 'ryu', { g: 1, life: 22, v: 19, S: 3.7, K: 1.8, hk: 0.85, nagasa: 230, bri: 0.55, ph: 1.2, c: ['kin', 'aka', 'aka', 'shiro'], ex: 2, size: 1.15 });
        dodai(t + 34.5, t + 53, 1.0, ['kin', 'aka', 'dai'], { R: 54 }); for (k = 0; k < 7; k++) tW(t + 38 + k * 2.1, k % 2 ? 'kamuro' : 'yae', 62, 0, { h: 90 + (k % 3) * 24, c: ['kin', 'shiro'], ch: k % 2 ? null : ['aka', 1.5] });
        shime(t + 55, ['kin', 'aka', 'dai'], 'shiro', 'yashi');
      },
      // 第4幕 百花繚乱
      hana: function (t) {
        var k; W(t + 1.0, 'himawari', 92, { h: 112, c: ['ki', 'cha'] }); tW(t + 2.2, 'himawari', 66, 0.02, { h: 74, c: ['ki', 'dai'] }); W(t + 3.6, 'himawari', 80, { u: 0.25, h: 134, c: ['ki', 'cha'] }); W(t + 4.4, 'himawari', 80, { u: 0.75, h: 100, c: ['ki', 'aka'] }); kabe(t + 6, 5, 'himawari', 60, 86, ['ki', 'dai']);
        dodai(t + 1.5, t + 9, 0.9, ['ki', 'midori', 'dai']);
        // 桜
        for (k = 0; k < 6; k++) W(t + 8.8 + k * 1.15, 'senrin', 90, { u: [0.5, 0.12, 0.88, 0.35, 0.65, 0.5][k], h: [116, 88, 130, 80, 112, 126][k], c: [k % 2 ? 'momo' : 'sakura', 'shiro'] }); for (k = 0; k < 4; k++) W(t + 10 + k * 1.7, 'yanagi', 88, { u: [0.2, 0.8, 0.4, 0.6][k], h: 136, c: ['momo', 'sakura'] }); for (k = 0; k < 4; k++) takaougi(t + 9.5 + k * 1.8, ['momo', 'shiro']);
        // 梅が 3つ → 大輪
        [[0.0, 54, 'aka'], [1.0, 98, 'shiro'], [0.0, 142, 'beni']].forEach(function (q, i) { D(t + 17.6 + i * 0.5, 'mandala', { a: 'ume', u: q[0], h: q[1], R: 66, n: 560, life: 6.4, c: [q[2], q[2], q[2], 'ki'], wz: i === 1 ? -0.4 : 0.4, ex: 2, size: 3.3 }); });
        dodai(t + 18.4, t + 25, 0.8, ['aka', 'shiro', 'ki']); kabe(t + 24.4, 5, 'yae', 64, 96, ['aka', 'shiro', 'momo'], ['ki', 1.4]);
        D(t + 26, 'mandala', { a: 'hana', b: 'tama', h: 114, R: 100, n: 1300, life: 11, tm: 5, wave: 1, c: ['beni', 'momo', 'ki', 'shiro'], c2: ['ki', 'dai', 'shiro', 'kin'], ex: 2, size: 3.6, wz: 0.35 });
        dodai(t + 26.6, t + 36.5, 0.65, ['beni', 'ki', 'momo']);
        // ちょうが 舞う → 花の あらし
        for (k = 0; k < 4; k++) W(t + 37 + k * 0.8, 'cho', 78, { u: [0.15, 0.85, 0.5, 0.3][k], h: [90, 124, 106, 134][k], c: [['ki', 'ao'], ['momo', 'murasaki'], ['mizu', 'ki'], ['dai', 'fuji']][k] });
        kabe(t + 37.1, 5, 'botan', 62, 82, ['ki', 'momo', 'sakura', 'murasaki', 'midori']); W(t + 38.3, 'yae', 92, { h: 118, c: ['momo', 'shiro'], ch: ['ki', 1.5] });
        ren(t + 39.6, t + 54.4, 0.42, ['senrin', 'yae', 'himawari', 'kiku', 'botan'], ['momo', 'ki', 'aka', 'sakura', 'murasaki', 'midori'], 60, 82, ['shiro', 'ki', 'momo']); for (k = 0; k < 7; k++) (k % 2 ? hiroougi : takaougi)(t + 40.4 + k * 1.95, [pick(['momo', 'ki', 'midori']), 'shiro']);
        shime(t + 54.8, ['momo', 'shiro', 'beni'], 'ki', 'himawari');
      },
      // 第5幕 光の大滝
      taki: function (t) {
        var k; kabe(t + 0.9, 5, 'kamuro', 74, 118, ['kin']); W(t + 1.4, 'rai', 60, { h: 130 });
        D(t + 2.2, 'taki', { g: 1, h: 150, R: 100, n: 2300, life: 22, c: ['kin', 'shiro', 'dai'], c2: ['kin', 'shiro', 'dai'], wave: 0, ex: 0, size: 2.5, snd: 'taki' });
        for (k = 0; k < 11; k++) G(t + 5 + k * 1.6, 'suichu', { u: (k * 0.37) % 1, big: 4.2, futo: 2.6, c: [pick(['kin', 'shiro', 'sora']), 'shiro'] });
        for (k = 0; k < 7; k++) W(t + 6 + k * 2.4, k % 2 ? 'yae' : 'yashi', k % 2 ? 86 : 96, { u: [0.5, 0.15, 0.85, 0.5, 0.3, 0.7, 0.5][k], h: 122, c: [['kin', 'aka', 'sora'][k % 3], 'shiro'], ch: ['shiro', 1.5] }); for (k = 0; k < 5; k++) takaougi(t + 8 + k * 3, ['kin', 'shiro']);
        kabe(t + 23.6, 5, 'yae', 66, 100, ['sora', 'gin', 'mizu'], ['shiro', 1.4]); W(t + 24.4, 'botan', 98, { h: 116, c: ['mizu', 'shiro'] });
        // 光の柱(音の波)と オーロラ
        D(t + 25.4, 'hashira', { g: 1, h: 6, R: 98, K: 4.4, life: 23, wave: 2, ex: 0, size: 3.6, bri: 1.5, snd: 'none' });
        for (k = 0; k < 9; k++) W(t + 27 + k * 2.1, k % 2 ? 'yanagi' : 'kiku', k % 2 ? 90 : 84, { u: [0.2, 0.8, 0.5, 0.35, 0.65, 0.1, 0.9, 0.4, 0.6][k], h: 146, c: [k % 2 ? 'midori' : pick(['murasaki', 'sora', 'momo']), 'mizu'], ch: ['fuji', 1.9] }); for (k = 0; k < 6; k++) hiroougi(t + 28 + k * 2.8, ['mizu', 'murasaki'], { niji: 1, n: 13 });
        // 金の 冠の 雨
        for (k = 0; k < 9; k++) W(t + 46 + k * 0.85, 'kamuro', 88, { u: (k * 0.382 + 0.1) % 1, h: 100 + (k % 3) * 18, c: k % 3 === 2 ? ['gin', 'shiro'] : ['kin', 'shiro'] }); for (k = 0; k < 4; k++) yokoougi(t + 46.5 + k * 2, ['kin', 'gin']);
        shime(t + 55, ['kin', 'shiro', 'sora'], 'shiro');
      },
      // 第6幕 銀河と 光の結晶
      ginga: function (t) {
        var k, CC = ['ao', 'murasaki', 'sora', 'fuji', 'mizu']; kabe(t + 0.9, 5, 'tenmetsu', 66, 90, ['shiro', 'gin']); W(t + 1.3, 'dosei', 96, { h: 118, c: ['fuji', 'ki'] });
        D(t + 3, 'ginga', { h: 112, R: 106, n: 3000, life: 13, wy: 0.6, c: ['fuji', 'sora', 'ao', 'shiro'], c2: ['fuji', 'sora', 'ao', 'shiro'], ex: 2, size: 2.7 });
        for (k = 0; k < 6; k++) { takaougi(t + 4.6 + k * 1.9, [CC[k % 5], 'shiro'], { pop: 1 }); if (k % 2) tW(t + 5 + k * 1.9, 'botan', 52, 0, { h: 50, c: [CC[k % 5], 'shiro'] }); }
        W(t + 14.2, 'yae', 94, { h: 114, c: ['ao', 'shiro'], ch: ['fuji', 1.5] }); W(t + 15, 'cross', 96, { h: 112, c: ['gin', 'sora'] }); kabe(t + 15.8, 5, 'yae', 62, 90, CC, ['shiro', 1.4]);
        D(t + 17.2, 'rittai', { a: 'rippou', b: 'nijumen', h: 112, R: 96, n: 1150, life: 10, tm: 4.4, wy: 0.75, wz: 0.18, c: ['mizu', 'sora', 'shiro', 'ao'], c2: ['ki', 'dai', 'momo'], ex: 2, size: 3.7 });
        dodai(t + 17.8, t + 26.4, 0.75, ['mizu', 'fuji', 'sora'], { ty: ['tenmetsu', 'yae'] });
        kabe(t + 26.8, 5, 'botan', 66, 100, ['ki', 'momo', 'mizu']);
        D(t + 27.4, 'rittai', { a: 'rasen', h: 112, R: 104, n: 1100, life: 5.6, wy: 1.4, c: ['ki', 'momo', 'shiro'], ex: 2, size: 4 }); [['nijumen', 0.0, 52, ['momo', 'fuji', 'shiro']], ['rippou', 1.0, 98, ['ki', 'dai', 'shiro']], ['nijumen', 0.0, 144, ['mizu', 'midori', 'shiro']]].forEach(function (q, i) { D(t + 31.6 + i * 0.35, 'rittai', { a: q[0], u: q[1], h: q[2], R: 60, n: 560, life: 5.4, wy: i === 1 ? -1.4 : 1.4, c: q[3], ex: 2, size: 3.4 }); });
        for (k = 0; k < 4; k++) hiroougi(t + 28.6 + k * 1.9, ['momo', 'mizu'], { n: 13 }); 
        W(t + 36, 'yae', 102, { h: 114, c: ['murasaki', 'shiro'], ch: ['mizu', 1.5] }); tW(t + 36.6, 'kiku', 66, 0, { h: 80, c: ['sora', 'shiro'] });
        D(t + 38, 'rittai', { a: 'musubi', b: 'chikyu', h: 114, R: 102, n: 1600, life: 11, tm: 5.6, wy: 0.6, wave: 2, ex: 2, size: 3.8 });
        dodai(t + 38.6, t + 48, 0.6, CC, { niji: 1 });
        W(t + 48.6, 'rai', 60, { h: 112 }); D(t + 49, 'ginga', { h: 114, R: 108, n: 2700, life: 7.6, wy: 1.3, wave: 2, c: ['shiro', 'mizu', 'fuji', 'shiro'], ex: 2, size: 2.9, op: 0.7 }); for (k = 0; k < 4; k++) takaougi(t + 49.4 + k * 1.4, ['mizu', 'fuji'], { niji: 1, n: 11 });
        shime(t + 55, ['murasaki', 'sora', 'fuji'], 'shiro', 'dosei');
      },
      // 第7幕 錦絵と 火の鳥
      hinotori: function (t) {
        var k; W(t + 0.9, 'kiku', 96, { h: 112, c: ['ao', 'shiro'], ch: ['shiro', 1.5] });
        D(t + 2.2, 'nuno', { a: 'seigaiha', b: 'asanoha', h: 112, R: 84, n: 2300, life: 12, tm: 5.6, wave: 1, c: ['ao', 'sora', 'shiro'], c2: ['aka', 'kin', 'shiro'], ex: 2, size: 2.5, bri: 1.05 });
        dodai(t + 2.8, t + 13, 0.8, ['sora', 'shiro', 'aka']);
        kabe(t + 13.6, 5, 'yae', 64, 92, ['aka', 'shiro', 'kin'], ['kin', 1.4]);
        // 扇: 左右 → まん中に 大扇
        [[0.1, 62], [0.9, 128]].forEach(function (q, i) { D(t + 14.6 + i * 0.7, 'ougi', { u: q[0], h: q[1], R: 84, n: 1000, life: 5.4, c: ['kin', 'shiro', 'aka'], ex: 2, op: 0.4, size: 2.6 }); }); D(t + 18.4, 'ougi', { u: 0.5, h: 108, R: 104, n: 1400, life: 7.4, c: ['aka', 'kin', 'shiro'], ex: 2, op: 0.4, size: 3.1 });
        dodai(t + 16, t + 25, 0.9, ['aka', 'kin', 'shiro']);
        // 大きな 鶴が 2羽 すれちがう
        [[1, 98, 0], [-1, 134, 2.2]].forEach(function (q, i) { D(t + 22.6 + i * 1.6, 'tsuru', { g: 1, u: 0.5, h: q[1], R: 4.8, n: 900, life: 8.6, v: 12, dir: q[0], ph: q[2], c: ['shiro', 'aka', 'aka', 'gin'], c2: ['shiro', 'aka', 'aka', 'gin'], snd: 'none', ex: 0, bri: 0.8, size: 2.2 }); });
        for (k = 0; k < 3; k++) tW(t + 25 + k * 1.9, 'yanagi', 70, 0, { h: 76, c: ['midori', 'wakaba'] });
        // 火の鳥
        W(t + 32, 'rai', 60, { h: 60 }); hiroougi(t + 32.2, ['aka', 'kin'], { n: 17 }); for (k = 0; k < 5; k++) G(t + 32.2 + k * 0.3, 'suichu', { u: k / 4, big: 4.4, futo: 2.7, c: ['kin', 'aka'] });
        D(t + 32.6, 'houou', { g: 1, h: 124, R: 102, n: 3000, life: 20, wave: 1, c: ['aka', 'dai', 'ki', 'shiro'], c2: ['kin', 'aka', 'dai', 'ki'], ex: 2, size: 2.7 });
        dodai(t + 35, t + 50.5, 0.85, ['aka', 'kin', 'dai'], { ty: ['kamuro', 'kiku'], R: 52 });
        W(t + 52.4, 'yae', 105, { h: 124, c: ['aka', 'ki'], ch: ['kin', 1.6] }); W(t + 52.5, 'rai', 60, { h: 120 }); tW(t + 53, 'yae', 74, 0.05, { h: 80, c: ['dai', 'shiro'], ch: ['aka', 1.4] }); takaougi(t + 53, ['aka', 'kin'], { n: 13 });
        shime(t + 55.2, ['aka', 'kin', 'dai'], 'kin');
      },
      // 第8幕 祭り太鼓: ドン、ドン、ドドン
      taiko: function (t) {
        var k = 0, tt = t + 1, m = 0, A2 = [['aka', 'shiro'], ['shiro', 'aka'], ['kin', 'shiro']];
        while (tt < t + 24) { var ph = k % 4; if (ph < 2) W(tt, 'botan', 76, { u: ph ? 0.92 : 0.08, h: 92, c: A2[m % 3] }); else W(tt, ph === 2 ? 'kiku' : 'yae', ph === 2 ? 70 : 100, { u: 0.5, h: ph === 2 ? 72 : 122, c: A2[(m + ph) % 3], ch: ph === 3 ? ['kin', 1.4] : null }); if (ph === 3) { (m % 2 ? hiroougi : takaougi)(tt + 0.05, ['aka', 'kin'], { n: 13 }); W(tt + 0.05, 'rai', 50, { h: 60 }); m++; } tt += ph < 2 ? 0.8 : (ph === 2 ? 0.4 : 0.9); k++; }
        // 波: 左から右、右から左
        for (m = 0; m < 6; m++) (function (q) { sweep(t + 25 + q * 2.6, 1.7, 7, q % 2 ? -1 : 1, function (tb, u, i) { W(tb, ['yae', 'botan', 'kiku'][q % 3], 60, { u: u, h: q % 2 ? 128 : 78, c: [['aka', 'kin', 'shiro', 'momo', 'sora', 'ki'][q], 'shiro'], ch: q % 3 ? null : ['kin', 1.4] }); }); yokoougi(t + 25.6 + q * 2.6, [['aka', 'kin', 'shiro', 'momo', 'sora', 'ki'][q], 'shiro']); })(m);
        // 乱れ打ち
        ren(t + 40.6, t + 54.6, 0.34, ['botan', 'kiku', 'yae', 'botan', 'hachi', 'kamuro'], ['aka', 'kin', 'shiro', 'dai', 'ki'], 58, 82, ['kin', 'shiro', 'aka']); for (k = 0; k < 9; k++) (k % 2 ? hiroougi : takaougi)(t + 41.4 + k * 1.45, ['aka', 'kin'], { n: 11 }); for (k = 0; k < 6; k++) W(t + 42 + k * 2.1, 'rai', 50, { u: rr(0.2, 0.8), h: rr(60, 120) });
        shime(t + 55, ['aka', 'shiro', 'kin'], 'kin');
      },
      // 第9幕 ゆく年 くる年
      yukutoshi: function (t) {
        var k, ku = K.toki === 'kuru', y = K.nen; kabe(t + 0.8, 5, 'botan', 62, 80, ['aka', 'shiro']);
        D(t + 2.2, 'moji', { a: String(y), b: ku ? String(y + 1) : 'あり\nがとう', h: 116, R: 98, Rb: ku ? 102 : 90, n: 1200, bri: 1.05, life: 11.6, tm: 4.6, c: ['gin'], c2: [ku ? 'kin' : 'momo'], ex: 2, size: 2.5, op: 1.6 });
        dodai(t + 3, t + 13, 0.8, ['kin', 'aka', 'shiro']); tW(t + 7.4, 'kamuro', 62, 0, { h: 56 });
        kabe(t + 13.6, 5, 'kiku', 66, 96, ku ? ['kin', 'aka'] : ['momo', 'shiro']);
        // 富士と 月 / 初日の出
        D(t + 14.6, 'fuji', { g: 1, h: 8, R: 100, n: 2300, life: 16.4, c: ['ao', 'murasaki', 'shiro'], c2: ['ao', 'murasaki', 'shiro'], ex: 2, op: 0.4, size: 2.4, bri: 0.85 });
        D(t + 16.2, 'hi', { g: 1, h: ku ? 118 : 146, y: -790, R: ku ? 82 : 48, n: ku ? 1000 : 620, life: 14.4, suji: ku, noboru: ku ? 80 : 70, c: ku ? ['aka', 'kin'] : ['ki', 'shiro'], c2: ku ? ['dai', 'ki'] : ['shiro', 'shiro'], wave: 1, ex: 0, size: 3.1, bri: 1.3, snd: 'none' });
        for (k = 0; k < 6; k++) tW(t + 18 + k * 1.9, k % 2 ? 'senrin' : 'kiku', 56, 0, { h: 118 + (k % 2) * 20, c: [ku ? ['aka', 'kin'][k % 2] : ['gin', 'fuji'][k % 2], 'shiro'] }); for (k = 0; k < 4; k++) hiroougi(t + 19 + k * 2.6, ku ? ['kin', 'aka'] : ['fuji', 'gin'], { n: 13 });
        // 紅白の 連打
        ren(t + 29.6, t + 40.4, 0.4, ['yae', 'botan', 'kiku'], ['aka', 'shiro', 'kin'], 62, 84, ['shiro', 'aka', 'kin']); for (k = 0; k < 5; k++) takaougi(t + 30.6 + k * 1.9, ['aka', 'shiro'], { n: 11 });
        D(t + 41, 'moji', { a: ku ? 'おめで\nとう' : 'よい\nお年を', h: 118, R: 98, n: 1300, bri: 1.25, life: 9.4, c: ['kin'], c2: ['aka'], wave: 1, ex: 2, size: 2.7, okure: 0.8 });
        for (k = 0; k < 6; k++) (k % 2 ? hiroougi : yokoougi)(t + 42 + k * 1.3, ['kin', 'aka']);
        tW(t + 47.6, 'kamuro', 78, 0.05, { h: 96 }); W(t + 48.8, 'yae', 98, { h: 116, c: ['aka', 'shiro'], ch: ['kin', 1.5] });
        sweep(t + 50, 2.2, 7, 1, function (tb, u) { W(tb, 'yae', 62, { u: u, h: 76, c: ['aka', 'shiro'], ch: ['kin', 1.3] }); }); sweep(t + 51, 2.2, 7, -1, function (tb, u) { W(tb, 'yae', 62, { u: u, h: 130, c: ['shiro', 'kin'], ch: ['aka', 1.3] }); });
        shime(t + 54.8, ['kin', 'aka', 'shiro'], 'shiro');
      },
      // 第10幕 グランドフィナーレ と 三尺玉
      grand: function (t) {
        var k, tt, ku = K.toki === 'kuru'; G(t + 0.6, 'niagara', { span: 42 });
        // 主役が 次々に
        D(t + 1, 'mandala', { a: 'hana', h: 114, R: 98, n: 900, life: 4.6, c: ['kin', 'beni', 'momo', 'shiro'], ex: 2, size: 3.7, wz: 0.6 }); D(t + 4.4, 'rittai', { a: 'jairo', h: 114, R: 98, n: 1000, life: 4.8, wy: 1.4, c: ['mizu', 'sora', 'fuji', 'shiro'], ex: 2, size: 3.7 }); D(t + 8, 'mandala', { a: 'uzu', h: 114, R: 102, n: 1100, life: 4.8, wave: 2, gyaku: 1, wz: 0.8, ex: 2, size: 3.7 });
        for (k = 0; k < 9; k++) (k % 3 === 0 ? takaougi : k % 3 === 1 ? hiroougi : yokoougi)(t + 1.2 + k * 1.2, [NN[k % 7], 'shiro'], { niji: k % 2 });
        // 連打 → もっと 連打
        ren(t + 12, t + 24, 0.42, ['yae', 'botan', 'kiku', 'senrin', 'himawari', 'cross'], NN, 60, 84, ['shiro', 'kin', 'momo']); for (k = 0; k < 4; k++) W(t + 13 + k * 3, 'kamuro', 92, { u: k % 2 ? 0.8 : 0.2, h: 124 });
        for (k = 0; k < 9; k++) (k % 2 ? hiroougi : takaougi)(t + 12.5 + k * 1.35, ['kin', 'shiro'], { niji: k % 3 === 0, n: 11 });
        ren(t + 24, t + 36, 0.38, ['botan', 'yae', 'kiku', 'botan', 'tenmetsu', 'kiku'], ['kin', 'aka', 'sora', 'momo', 'midori', 'murasaki', 'shiro'], 60, 90, ['kin', 'shiro']); for (k = 0; k < 10; k++) (k % 2 ? yokoougi : takaougi)(t + 24.4 + k * 1.2, ['kin', 'aka'], { niji: 1, n: 13 }); for (k = 0; k < 5; k++) W(t + 25 + k * 2.3, 'rai', 60, { u: rr(0.2, 0.8), h: rr(70, 130) });
        // 頂点: 壁 → 金の 冠が 空いっぱい
        kabe(t + 36.4, 5, 'yae', 74, 80, ['aka', 'kin', 'shiro'], ['kin', 1.3]); kabe(t + 37.2, 5, 'botan', 74, 124, ['kin', 'momo', 'sora']); kabe(t + 38, 5, 'yae', 74, 96, ['shiro', 'kin'], ['aka', 1.3]);
        W(t + 39, 'rai', 60, { h: 110 }); kabe(t + 39, 5, 'kamuro', 92, 112, ['kin']);
        // ひと呼吸 → 三尺玉を 2つ
        [[45.2, 'aka'], [51, 'kin']].forEach(function (q) { var s = P(t + q[0], 'sanjaku', { x: 40, s: 1, h: 128, futo: 1.9, c: [q[1], 'shiro'], snd: 'sanjaku' }); s.rise = 4.4; s.lx = 41; s.span = 6; s.sty = 'しだれ'; });
      }
    };
  }

  window.OBRA_DEJI = { mat: mat, geo: geo, emit: emit, kei: kei, toki: toki, nen: nen, star: star, byou: BYOU };
})();
