/* オブラ・エテルナ 世界の市場(2026-11-30 ノブさん)
   「人が住むところではなく、世界の市場みたいな平らなショッピングモールのような形。世界各国の建物が並んでて、いびつでいい」
   「迷宮のような道。一度入ってしまうとどこを歩いているかわからない。全くまっすぐな道が見当たらないような、ワクワクする町並み」
   「外国のイメージの木や草や花。区画で全然違う色とりどりの建物。歩いているだけでウィンドウショッピングができる」
   「そこ(市場)を抜けた先に まつりの岬がある」
   ・形(路地・広場・お店の場所)は dougu/ichiba_make.py が作った sekkeizu/zumen/ichiba_kei.json と ichiba_walk.png(歩ける所 0.5m)。
   ・色・国・売り物は 設計図 sekkeizu/machi/ichiba.json。この部品は「描き方」だけ。
   ・国ごとに 壁の模様・窓・ショーウィンドウの売り物・屋根の形・吊り飾り・木が ちがう。夜はショーウィンドウとランプが光る。
   ・入れるお店(中を歩ける)・屋根つきの通り・国ざかいのアーチ・門・道の段・段の上の広場・目印(時計塔・噴水・丸屋根・風車・火の見やぐら など)。
   ・ほかの係(クリスマスの飾りなど)が使える場所: window.OBRA_ichiba().spots(お店の入口・路地の上にひもを渡す所・広場・門)。
   座標: データは x=東・y=北。three.js では (x, 高さ, -y)。古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。 */
(function () {
  'use strict';
  var K = null, CFG = null, WPX = null, H = null, THREE = null, built = false;
  var S = { ok: false, tri: 0, spots: null };
  var NIGHTFN = [], TICKS = [], DETAIL = [], NIGHT = 0;
  var OBST = {}, SHOPS = [], SHOPHASH = {}, TERR = [], HUMPS = [], HUB = [560, 470], BB = null;
  var KEY = { 'モロッコ': 'ma', 'トルコ': 'tr', 'インド': 'in', 'タイ': 'th', 'メキシコ': 'mx', 'オランダ': 'nl', '北欧': 'no', '日本': 'jp', 'イギリス': 'uk' };

  function getJ(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  function getPx(u) {
    return new Promise(function (ok, ng) {
      var im = new Image(); im.onload = function () {
        var c = document.createElement('canvas'); c.width = im.width; c.height = im.height; var g = c.getContext('2d'); g.drawImage(im, 0, 0);
        var d = g.getImageData(0, 0, im.width, im.height).data, a = new Uint8Array(im.width * im.height);
        for (var i = 0; i < a.length; i++) a[i] = d[i * 4];
        ok({ w: im.width, h: im.height, a: a });
      }; im.onerror = ng; im.src = u;
    });
  }
  if (window.fetch) {
    Promise.all([getJ('ichiba_kei.json'), getJ('ichiba.json'), getPx('ichiba_walk.png')])
      .then(function (r) { K = r[0]; CFG = r[1]; WPX = r[2]; if (H && !built) buildAll(); })
      .catch(function (e) { console.error('世界の市場の図面', e); });
  }

  // ================= 小さな道具 =================
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function col(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }
  function mul(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function hT(x, y) { return H.hTerrain(x, y); }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, rep) {
    var t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (rep) { t.wrapS = THREE.RepeatWrapping; t.wrapT = rep === 2 ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping; }
    t.anisotropy = Math.min(8, H.renderer.capabilities.getMaxAnisotropy()); return t;
  }

  // ---------- 形をまとめる(データの座標 x=東 y=北 z=高さ → three の (x, z, -y)) ----------
  function G() { this.p = []; this.n = []; this.u = []; this.c = []; }
  G.prototype.tri = function (a, b, c, ua, ub, uc, cl) {
    var ax = a[0], ay = a[2], az = -a[1], bx = b[0], by = b[2], bz = -b[1], cx = c[0], cy = c[2], cz = -c[1];
    var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    nx /= L; ny /= L; nz /= L;
    this.p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    for (var i = 0; i < 3; i++) { this.n.push(nx, ny, nz); this.c.push(cl[0], cl[1], cl[2]); }
    this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };
  G.prototype.quad = function (a, b, c, d, ua, ub, uc, ud, cl) { this.tri(a, b, c, ua, ub, uc, cl); this.tri(a, c, d, ua, uc, ud, cl); };
  G.prototype.q = function (a, b, c, d, cl) { this.quad(a, b, c, d, Z2, Z2, Z2, Z2, cl); };
  G.prototype.q2 = function (a, b, c, d, cl) { this.q(a, b, c, d, cl); this.q(d, c, b, a, cl); };
  G.prototype.mesh = function (mat, shadow, parent) {
    if (!this.p.length) return null;
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    var m = new THREE.Mesh(g, mat); m.castShadow = !!shadow; m.receiveShadow = true; (parent || H.scene).add(m); S.tri += this.p.length / 9; return m;
  };
  var Z2 = [0, 0];
  function box(g, cx, cy, z0, z1, w, d, rot, cl, opt) {
    opt = opt || {};
    var c = Math.cos(rot), s = Math.sin(rot);
    var k = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(function (q) { return [cx + q[0] * c - q[1] * s, cy + q[0] * s + q[1] * c]; });
    for (var i = 0; i < 4; i++) {
      var a = k[i], b = k[(i + 1) % 4];
      g.q([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], (i % 2) ? mul(cl, opt.sh || 0.86) : cl);
    }
    if (opt.top !== false) g.q([k[0][0], k[0][1], z1], [k[1][0], k[1][1], z1], [k[2][0], k[2][1], z1], [k[3][0], k[3][1], z1], opt.topCol || cl);
    if (opt.bottom) g.q([k[3][0], k[3][1], z0], [k[2][0], k[2][1], z0], [k[1][0], k[1][1], z0], [k[0][0], k[0][1], z0], cl);
  }
  function cyl(g, cx, cy, z0, z1, r0, r1, n, cl, top) {
    for (var i = 0; i < n; i++) {
      var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      g.q([cx + r0 * Math.cos(a0), cy + r0 * Math.sin(a0), z0], [cx + r0 * Math.cos(a1), cy + r0 * Math.sin(a1), z0], [cx + r1 * Math.cos(a1), cy + r1 * Math.sin(a1), z1], [cx + r1 * Math.cos(a0), cy + r1 * Math.sin(a0), z1], cl);
      if (top && r1 > 0.001) g.tri([cx, cy, z1], [cx + r1 * Math.cos(a0), cy + r1 * Math.sin(a0), z1], [cx + r1 * Math.cos(a1), cy + r1 * Math.sin(a1), z1], Z2, Z2, Z2, cl);
    }
  }
  function dome(g, cx, cy, z0, r, h, n, m, cl, cl2) {
    for (var j = 0; j < m; j++) for (var i = 0; i < n; i++) {
      var e0 = j / m * Math.PI / 2, e1 = (j + 1) / m * Math.PI / 2, a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      var P = function (a, e) { return [cx + r * Math.cos(e) * Math.cos(a), cy + r * Math.cos(e) * Math.sin(a), z0 + h * Math.sin(e)]; };
      var c2 = cl2 && (i % 2) ? cl2 : cl;
      if (j === m - 1) g.tri(P(a0, e0), P(a1, e0), P(a0, e1), Z2, Z2, Z2, c2);
      else g.q(P(a0, e0), P(a1, e0), P(a1, e1), P(a0, e1), c2);
    }
  }
  // 四角(中心・向き u・幅 W・奥 D)の上の屋根。ridge: 'u' = 正面にそう棟 / 'v' = 正面に向かう棟
  function gable(g, cx, cy, z0, W2, D2, rh, ux, uy, ridge, cl, gcl, eave) {
    var e = eave || 0.4, vx = -uy, vy = ux;
    function P(a, b, z) { return [cx + ux * a + vx * b, cy + uy * a + vy * b, z]; }
    var A = W2 / 2 + e, B = D2 / 2 + e, zt = z0 + rh;
    if (ridge === 'u') {
      g.quad(P(-A, -B, z0), P(A, -B, z0), P(A, 0, zt), P(-A, 0, zt), [0, 0], [A, 0], [A, B / 2], [0, B / 2], cl);
      g.quad(P(A, B, z0), P(-A, B, z0), P(-A, 0, zt), P(A, 0, zt), [0, 0], [A, 0], [A, B / 2], [0, B / 2], mul(cl, 0.9));
      g.tri(P(-W2 / 2, -D2 / 2, z0), P(-W2 / 2, 0, zt - rh * e / B), P(-W2 / 2, D2 / 2, z0), Z2, Z2, Z2, gcl);
      g.tri(P(W2 / 2, D2 / 2, z0), P(W2 / 2, 0, zt - rh * e / B), P(W2 / 2, -D2 / 2, z0), Z2, Z2, Z2, gcl);
    } else {
      g.quad(P(A, -B, z0), P(A, B, z0), P(0, B, zt), P(0, -B, zt), [0, 0], [B, 0], [B, A / 2], [0, A / 2], cl);
      g.quad(P(-A, B, z0), P(-A, -B, z0), P(0, -B, zt), P(0, B, zt), [0, 0], [B, 0], [B, A / 2], [0, A / 2], mul(cl, 0.9));
      g.tri(P(-W2 / 2, -D2 / 2, z0), P(W2 / 2, -D2 / 2, z0), P(0, -D2 / 2, zt - rh * e / A), Z2, Z2, Z2, gcl);
      g.tri(P(W2 / 2, D2 / 2, z0), P(-W2 / 2, D2 / 2, z0), P(0, D2 / 2, zt - rh * e / A), Z2, Z2, Z2, gcl);
    }
  }
  function hip(g, cx, cy, z0, W2, D2, rh, ux, uy, cl, eave) {
    var e = eave || 0.5, vx = -uy, vy = ux;
    function P(a, b, z) { return [cx + ux * a + vx * b, cy + uy * a + vy * b, z]; }
    var A = W2 / 2 + e, B = D2 / 2 + e, zt = z0 + rh, r = Math.max(0, A - B);
    if (A >= B) {
      g.quad(P(-A, -B, z0), P(A, -B, z0), P(r, 0, zt), P(-r, 0, zt), [0, 0], [A, 0], [A, 1], [0, 1], cl);
      g.quad(P(A, B, z0), P(-A, B, z0), P(-r, 0, zt), P(r, 0, zt), [0, 0], [A, 0], [A, 1], [0, 1], mul(cl, 0.9));
      g.tri(P(A, -B, z0), P(A, B, z0), P(r, 0, zt), [0, 0], [B, 0], [B / 2, 1], mul(cl, 0.82));
      g.tri(P(-A, B, z0), P(-A, -B, z0), P(-r, 0, zt), [0, 0], [B, 0], [B / 2, 1], mul(cl, 0.82));
    } else {
      r = B - A;
      g.quad(P(A, -B, z0), P(A, B, z0), P(0, r, zt), P(0, -r, zt), [0, 0], [B, 0], [B, 1], [0, 1], mul(cl, 0.9));
      g.quad(P(-A, B, z0), P(-A, -B, z0), P(0, -r, zt), P(0, r, zt), [0, 0], [B, 0], [B, 1], [0, 1], mul(cl, 0.82));
      g.tri(P(-A, -B, z0), P(A, -B, z0), P(0, -r, zt), [0, 0], [A, 0], [A / 2, 1], cl);
      g.tri(P(A, B, z0), P(-A, B, z0), P(0, r, zt), [0, 0], [A, 0], [A / 2, 1], mul(cl, 0.9));
    }
  }

  // ================= 壁の模様(国ごと)=================
  // 1枚 = 横 512(2 間 = 6.6m)× 縦 1024。上から 0:上の階の窓A 1:上の階の窓B 2:1階のお店(ショーウィンドウ) 3:1階の戸口
  // 色の絵の アルファ = 「壁の所」(255 = 建物ごとの色をのせる / 128 = 絵の色のまま)。夜の明かりは 別の小さい絵。
  function P_(g, kind, cc, isWall, glowCol) {
    if (kind === 'c') g.fillStyle = cc;
    else if (kind === 'm') g.fillStyle = isWall ? '#fff' : '#000';
    else g.fillStyle = glowCol || '#000';
  }
  function rr_(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function arch(g, x, y, w, h, kindA) {      // 窓の輪郭(下が y+h)。kindA: 'r' 半円 / 'p' とがり / 'h' 馬てい / 'c' 花形 / 's' 四角
    g.beginPath();
    if (kindA === 's') { g.rect(x, y, w, h); return; }
    if (kindA === 'h') { g.moveTo(x + w * 0.08, y + h); g.lineTo(x + w * 0.08, y + w * 0.55); g.arc(x + w / 2, y + w * 0.5, w * 0.5, Math.PI * 0.85, Math.PI * 2.15); g.lineTo(x + w * 0.92, y + h); g.closePath(); return; }
    g.moveTo(x, y + h); g.lineTo(x, y + w / 2);
    if (kindA === 'p') { g.quadraticCurveTo(x, y, x + w / 2, y - w * 0.22); g.quadraticCurveTo(x + w, y, x + w, y + w / 2); }
    else if (kindA === 'c') { var r = w / 6; g.arc(x + r, y + w / 2, r, Math.PI, Math.PI * 1.5); g.arc(x + w / 2, y + w / 2 - r * 1.2, r * 1.5, Math.PI, 0); g.arc(x + w - r, y + w / 2, r, Math.PI * 1.5, 0); }
    else g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
    g.lineTo(x + w, y + h); g.closePath();
  }
  function stucco(g, kind, rr, base, soft) {
    P_(g, kind, base || '#efeae2', true); g.fillRect(0, 0, 512, 256);
    if (kind === 'c') { for (var i = 0; i < 300; i++) { g.fillStyle = 'rgba(' + (rr() < 0.5 ? '90,70,50' : '255,255,255') + ',' + ((0.03 + rr() * 0.05) * (soft || 1)) + ')'; var r = 4 + rr() * 22; g.beginPath(); g.arc(rr() * 512, rr() * 256, r, 0, 7); g.fill(); } }
  }
  function bricks(g, kind, rr, base, bw, bh) {
    P_(g, kind, base, true); g.fillRect(0, 0, 512, 256);
    if (kind !== 'c') return;
    for (var y = 0; y < 256; y += bh) for (var x = -((y / bh) % 2) * bw / 2; x < 512; x += bw) { var k = 0.86 + rr() * 0.22; g.fillStyle = 'rgba(' + (k > 1 ? '255,255,255,' + (k - 1) : '0,0,0,' + (1 - k)) + ')'; g.fillRect(x + 1, y + 1, bw - 2, bh - 2); }
    g.fillStyle = 'rgba(255,250,240,0.35)'; for (y = 0; y < 256; y += bh) g.fillRect(0, y, 512, 1.5);
  }
  function boards(g, kind, rr, base) {
    P_(g, kind, base, true); g.fillRect(0, 0, 512, 256);
    if (kind !== 'c') return;
    for (var x = 0; x < 512; x += 18) { g.fillStyle = 'rgba(0,0,0,' + (0.08 + rr() * 0.06) + ')'; g.fillRect(x, 0, 2, 256); g.fillStyle = 'rgba(255,255,255,' + (rr() * 0.06) + ')'; g.fillRect(x + 3, 0, 14, 256); }
  }
  // 売り物の絵(ショーウィンドウの中)。棚 rows 段 × 1段に いくつも。大きさは 1つの場所の大きさ(s)に合わせる
  function goods(g, key, x, y, w, h, rr, v, dim) {
    var P = ['#d6453a', '#2f6f9f', '#e2b33c', '#3a8a5a', '#8a4a9a', '#e07a2e', '#f2efe6', '#1f4f7f', '#c83a6a'];
    function pick() { return P[Math.floor(rr() * P.length)]; }
    var rows = 4, cols = Math.max(4, Math.round(w / 24)), cw = w / cols, ch = h / rows, s = Math.min(cw, ch) / 2.1;
    g.fillStyle = dim ? '#3a2a1a' : '#6a4a30'; for (var j = 1; j < rows; j++) g.fillRect(x, y + ch * j - 2, w, 3);      // 棚
    for (j = 0; j < rows; j++) {
      var sy = y + ch * j, cy = sy + ch - 3;
      for (var i = 0; i < cols; i++) {
        var cx = x + cw * (i + 0.5), c1 = pick(), k;
        if (rr() < 0.12) continue;                                    // ところどころ すき間
        if (key === 'ma') {
          if ((i + j + (v ? 1 : 0)) % 2) { g.fillStyle = '#c9a640'; g.beginPath(); g.moveTo(cx, sy + 2); g.lineTo(cx + s * 0.8, sy + ch * 0.45); g.lineTo(cx, cy - 2); g.lineTo(cx - s * 0.8, sy + ch * 0.45); g.fill(); g.fillStyle = c1; g.fillRect(cx - s * 0.3, sy + ch * 0.38, s * 0.6, s * 0.6); }
          else { g.fillStyle = c1; g.fillRect(cx - s, sy + 3, s * 2, ch - 5); g.fillStyle = pick(); for (k = 0; k < 3; k++) g.fillRect(cx - s, sy + 5 + k * ch / 4, s * 2, 2); }
        } else if (key === 'tr') {
          g.fillStyle = '#c9a640'; g.fillRect(cx - 0.5, sy, 1, ch * 0.3);
          g.fillStyle = c1; g.beginPath(); g.arc(cx, sy + ch * 0.3 + s * 0.8, s * 0.8, 0, 7); g.fill(); g.fillStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(cx - s * 0.25, sy + ch * 0.3 + s * 0.6, s * 0.25, 0, 7); g.fill();
        } else if (key === 'in') {
          if (j < 3) { g.fillStyle = c1; g.fillRect(cx - s * 0.8, sy + 2, s * 1.6, ch - 4); g.fillStyle = '#e2b33c'; g.fillRect(cx - s * 0.8, cy - 5, s * 1.6, 2); }
          else { g.fillStyle = ['#d64a1a', '#e2b33c', '#7a3a1a', '#3a8a3a', '#c8324e'][i % 5]; g.beginPath(); g.moveTo(cx - s, cy); g.quadraticCurveTo(cx, cy - s * 2.2, cx + s, cy); g.fill(); }
        } else if (key === 'th') {
          if (j === 0) { g.fillStyle = c1; g.beginPath(); g.ellipse(cx, sy + ch * 0.5, s * 0.6, s * 0.9, 0, 0, 7); g.fill(); g.fillStyle = '#e2b33c'; g.fillRect(cx - s * 0.6, sy + ch * 0.5 - 1, s * 1.2, 2); }
          else if (j === 3) { for (k = 0; k < 3; k++) { g.fillStyle = ['#f2c12e', '#e2342f', '#7ab83a', '#f28a2e'][(i + k) % 4]; g.beginPath(); g.arc(cx - s * 0.5 + k * s * 0.5, cy - s * 0.4, s * 0.38, 0, 7); g.fill(); } }
          else { g.fillStyle = c1; g.fillRect(cx - s * 0.8, sy + 3, s * 1.6, ch - 5); g.fillStyle = 'rgba(255,255,255,.35)'; g.fillRect(cx - s * 0.8, sy + 3, s * 0.4, ch - 5); }
        } else if (key === 'mx') {
          if (j === 0) { g.fillStyle = c1; g.beginPath(); g.ellipse(cx, cy - s * 0.3, s, s * 0.35, 0, 0, 7); g.fill(); g.beginPath(); g.ellipse(cx, cy - s * 0.75, s * 0.45, s * 0.55, 0, 0, 7); g.fill(); }
          else if (j === 3) { g.fillStyle = c1; g.beginPath(); for (k = 0; k < 5; k++) { var a5 = k / 5 * 6.283 - 1.57; g.lineTo(cx + Math.cos(a5) * s, cy - s + Math.sin(a5) * s); g.lineTo(cx + Math.cos(a5 + 0.63) * s * 0.4, cy - s + Math.sin(a5 + 0.63) * s * 0.4); } g.fill(); }
          else { g.fillStyle = ['#b8642e', '#2f5fbf', '#e2b33c', '#2f8f4a'][(i + j) % 4]; g.beginPath(); g.ellipse(cx, cy - s * 0.7, s * 0.7, s * 0.75, 0, 0, 7); g.fill(); g.fillRect(cx - s * 0.3, cy - s * 1.7, s * 0.6, s * 0.4); g.fillStyle = '#f2efe6'; g.fillRect(cx - s * 0.7, cy - s * 0.8, s * 1.4, 1.5); }
        } else if (key === 'nl') {
          if (j < 2) { g.fillStyle = '#f2c12e'; g.beginPath(); g.ellipse(cx, cy - s * 0.5, s, s * 0.55, 0, 0, 7); g.fill(); g.fillStyle = '#d6453a'; g.fillRect(cx - s, cy - s * 0.55, s * 2, 2); }
          else if (j === 2) { g.fillStyle = ['#f6f6f2', '#2f5f9f'][i % 2]; g.beginPath(); g.ellipse(cx, cy - s * 0.6, s * 0.55, s * 0.7, 0, 0, 7); g.fill(); g.fillStyle = '#2f5f9f'; g.fillRect(cx - s * 0.3, cy - s * 0.8, s * 0.6, 1.5); }
          else { for (k = 0; k < 4; k++) { g.fillStyle = pick(); g.beginPath(); g.arc(cx - s * 0.6 + k * s * 0.4, cy - s * 1.2 - (k % 2) * s * 0.3, s * 0.3, 0, 7); g.fill(); } g.fillStyle = '#5a7a3a'; g.fillRect(cx - s * 0.7, cy - s * 0.8, s * 1.4, s * 0.8); }
        } else if (key === 'no') {
          if (j < 2) { g.fillStyle = c1; g.fillRect(cx - s, sy + 3, s * 2, ch - 5); g.fillStyle = '#f2efe6'; for (k = 0; k < 3; k++) g.fillRect(cx - s, sy + 6 + k * ch / 4, s * 2, 1.5); }
          else if (j === 2) { g.fillStyle = ['#c8964f', '#a87a3a', '#e8c890'][i % 3]; g.beginPath(); g.ellipse(cx, cy - s * 0.4, s * 0.9, s * 0.45, 0, 0, 7); g.fill(); }
          else { g.fillStyle = '#f2efe6'; g.fillRect(cx - s * 0.25, cy - s * 1.4, s * 0.5, s * 1.4); g.fillStyle = '#ffcf5a'; g.beginPath(); g.arc(cx, cy - s * 1.6, s * 0.2, 0, 7); g.fill(); }
        } else if (key === 'jp') {
          if (j === 0) { g.fillStyle = '#d6453a'; g.beginPath(); g.ellipse(cx, sy + ch * 0.5, s * 0.6, s * 0.85, 0, 0, 7); g.fill(); g.fillStyle = '#1a1a1a'; g.fillRect(cx - s * 0.35, sy + ch * 0.5 - s, s * 0.7, 2); }
          else if (j === 1) { g.fillStyle = c1; g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, s, Math.PI, 0); g.fill(); }
          else if (j === 2) { g.fillStyle = '#e8c890'; g.fillRect(cx - s * 0.25, cy - s * 1.5, s * 0.5, s * 1.5); g.fillStyle = '#d6453a'; g.beginPath(); g.arc(cx, cy - s * 1.6, s * 0.35, 0, 7); g.fill(); }
          else { g.fillStyle = ['#f2c8d8', '#f2efe6', '#a8d08a', '#e2b33c'][i % 4]; g.beginPath(); g.arc(cx - s * 0.4, cy - s * 0.4, s * 0.42, 0, 7); g.arc(cx + s * 0.45, cy - s * 0.4, s * 0.42, 0, 7); g.fill(); }
        } else {
          if (j < 2) { for (k = 0; k < 5; k++) { g.fillStyle = pick(); g.fillRect(cx - s + k * s * 0.4, sy + 4 + (k % 3), s * 0.36, ch - 6); } }
          else if (j === 2) { g.fillStyle = c1; g.beginPath(); g.ellipse(cx, cy - s * 0.35, s, s * 0.3, 0, 0, 7); g.fill(); g.fillRect(cx - s * 0.5, cy - s, s, s * 0.7); }
          else { g.fillStyle = '#f2efe6'; g.beginPath(); g.arc(cx, cy - s * 0.6, s * 0.6, 0, Math.PI); g.fill(); g.fillRect(cx - s * 0.6, cy - s, s * 1.2, s * 0.4); }
        }
      }
    }
  }
  function facadeTex(key) {
    var D = { ma: { a: 'h', fr: '#6b3f22', gl: '#2a2420', fas: '#1f6f8b' }, tr: { a: 'r', fr: '#d8c8a8', gl: '#26303a', fas: '#b5442f' }, 'in': { a: 'c', fr: '#f2e6d0', gl: '#2a2a34', fas: '#2f9a8a' },
      th: { a: 's', fr: '#7a4a24', gl: '#2a2420', fas: '#c8302a' }, mx: { a: 's', fr: '#f6f2ea', gl: '#25303a', fas: '#2f8f4a' }, nl: { a: 's', fr: '#f6f6f2', gl: '#1f2a33', fas: '#2f5f3f' },
      no: { a: 's', fr: '#f6f6f2', gl: '#1f2a33', fas: '#2a2a2a' }, jp: { a: 's', fr: '#3a2a1e', gl: '#e8dcc0', fas: '#1f3f6f' }, uk: { a: 's', fr: '#f2ede2', gl: '#1f2a33', fas: '#1f4f3a' } }[key];
    function draw(g, row, kind) {
      var rr = mulberry(key.charCodeAt(0) * 97 + key.charCodeAt(1) * 13 + row * 7);
      // 壁
      if (key === 'nl') bricks(g, kind, rr, '#c8c8c8', 22, 9);
      else if (key === 'uk' && row < 2) bricks(g, kind, rr, '#d4d4d4', 26, 10);
      else if (key === 'no') boards(g, kind, rr, '#d8d8d8');
      else if (key === 'jp' && row >= 2) boards(g, kind, rr, '#b8b8b8');
      else stucco(g, kind, rr, key === 'tr' ? '#f0ece4' : '#e9e6e0', key === 'ma' ? 1.6 : 0.8);
      if (key === 'tr' && row < 2) { P_(g, kind, '#b5543a', false); g.fillRect(0, 236, 512, 10); g.fillRect(0, 210, 512, 6); }
      if (key === 'in') { P_(g, kind, '#000', true); if (kind === 'c') { g.fillStyle = 'rgba(80,30,30,.18)'; g.fillRect(0, 0, 512, 10); g.fillRect(0, 246, 512, 10); for (var x0 = 0; x0 < 512; x0 += 32) { g.beginPath(); g.arc(x0 + 16, 10, 12, 0, Math.PI); g.fill(); } } }
      if (key === 'th' && row >= 2) { P_(g, kind, '#8a5a30', false); g.fillRect(0, 0, 512, 256); if (kind === 'c') { g.fillStyle = 'rgba(0,0,0,.18)'; for (var xb = 0; xb < 512; xb += 16) g.fillRect(xb, 0, 2, 256); } }
      for (var b = 0; b < 2; b++) {
        var X = b * 256;
        if (row < 2) {
          // ---- 上の階の窓
          var ww = { ma: 70, tr: 84, 'in': 90, th: 100, mx: 82, nl: 92, no: 92, jp: 170, uk: 86 }[key], wh = { ma: 120, tr: 140, 'in': 140, th: 130, mx: 140, nl: 170, no: 130, jp: 70, uk: 160 }[key];
          var wx = X + 128 - ww / 2, wy = key === 'jp' ? 70 : 52;
          if (key === 'ma' && row === 1 && b === 1) continue;                     // モロッコは 窓が少ない
          if (key === 'mx' || key === 'uk' || key === 'nl') { P_(g, kind, D.fr, false); g.fillRect(wx - 10, wy - 10, ww + 20, wh + 22); }
          if (key === 'in') { P_(g, kind, D.fr, false); arch(g, wx - 10, wy - 6, ww + 20, wh + 14, 'c'); g.fill(); }
          if (key === 'tr') { P_(g, kind, '#d8c8a8', false); arch(g, wx - 8, wy - 8, ww + 16, wh + 14, 'r'); g.fill(); }
          P_(g, kind, D.gl, false, row === 0 ? '#ffc070' : (b ? '#000' : '#ffb060'));
          arch(g, wx, wy, ww, wh, D.a === 'c' ? 'c' : (key === 'ma' ? 'h' : D.a)); g.fill();
          if (kind === 'c') {
            g.strokeStyle = D.fr; g.lineWidth = 6;
            if (key === 'ma') { g.strokeStyle = '#6b3f22'; g.lineWidth = 3; for (var lx = wx + 8; lx < wx + ww; lx += 10) { g.beginPath(); g.moveTo(lx, wy + 30); g.lineTo(lx, wy + wh); g.stroke(); } for (var ly = wy + 34; ly < wy + wh; ly += 10) { g.beginPath(); g.moveTo(wx + 4, ly); g.lineTo(wx + ww - 4, ly); g.stroke(); } }
            else if (key === 'jp') { g.strokeStyle = '#3a2a1e'; g.lineWidth = 5; for (var jx = wx; jx <= wx + ww; jx += 14) { g.beginPath(); g.moveTo(jx, wy); g.lineTo(jx, wy + wh); g.stroke(); } }
            else if (key === 'nl' || key === 'uk' || key === 'no') { g.strokeStyle = D.fr; g.lineWidth = 6; g.strokeRect(wx, wy, ww, wh); g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.moveTo(wx, wy + wh / 2); g.lineTo(wx + ww, wy + wh / 2); if (key === 'nl') { g.moveTo(wx, wy + wh / 4); g.lineTo(wx + ww, wy + wh / 4); g.moveTo(wx, wy + wh * 0.75); g.lineTo(wx + ww, wy + wh * 0.75); } g.stroke(); }
            else if (key === 'th') { g.fillStyle = '#7a4a24'; g.fillRect(wx - 30, wy, 28, wh); g.fillRect(wx + ww + 2, wy, 28, wh); g.fillStyle = 'rgba(0,0,0,.2)'; for (var sy2 = wy; sy2 < wy + wh; sy2 += 8) { g.fillRect(wx - 30, sy2, 28, 2); g.fillRect(wx + ww + 2, sy2, 28, 2); } }
            else if (key === 'mx') { g.fillStyle = '#2a2a2a'; for (var mxx = wx; mxx <= wx + ww; mxx += 10) g.fillRect(mxx, wy + wh * 0.55, 2, wh * 0.45); g.fillRect(wx - 6, wy + wh * 0.55, ww + 12, 3); g.fillStyle = '#b8642e'; g.fillRect(wx + 6, wy + wh - 14, 22, 14); g.fillStyle = '#3a9a3a'; g.beginPath(); g.arc(wx + 17, wy + wh - 16, 10, 0, 7); g.fill(); g.fillStyle = '#e2342f'; g.beginPath(); g.arc(wx + 13, wy + wh - 20, 3, 0, 7); g.arc(wx + 21, wy + wh - 18, 3, 0, 7); g.fill(); }
            else if (key === 'in' && row === 1) { g.fillStyle = 'rgba(242,161,43,.9)'; for (var gx2 = wx; gx2 < wx + ww; gx2 += 9) { g.beginPath(); g.arc(gx2 + 4, wy + 4 + Math.sin(gx2 / 9) * 3, 4, 0, 7); g.fill(); } }
            else if (key === 'tr') { g.strokeStyle = '#5a4a3a'; g.lineWidth = 2; g.beginPath(); g.moveTo(wx + ww / 2, wy); g.lineTo(wx + ww / 2, wy + wh); g.stroke(); }
            // ガラスの光
            g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(wx + 4, wy + 6, ww * 0.3, wh - 10);
          }
          if (key === 'nl' && row === 1 && kind === 'c') { g.fillStyle = '#5a7a3a'; g.fillRect(wx - 6, wy + wh + 2, ww + 12, 10); g.fillStyle = ['#e2342f', '#f2c12e', '#e86aa0'][b + 0]; for (var fl2 = 0; fl2 < 8; fl2++) { g.beginPath(); g.arc(wx + fl2 * ww / 7, wy + wh, 5, 0, 7); g.fill(); } }
        } else if (row === 2) {
          // ---- 1階のお店: 看板の帯・ショーウィンドウ(売り物)。2つめの間は 戸口と 小さめの窓
          P_(g, kind, D.fas, false, '#000'); g.fillRect(X + 4, 10, 248, 32);
          if (kind === 'c') { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(X + 4, 10, 248, 4); }
          var shp = D.a === 's' || key === 'mx' ? 's' : (D.a === 'c' ? 'c' : (key === 'ma' ? 'h' : D.a));
          var wins = b === 0 ? [[X + 22, 212]] : [[X + 14, 128]];
          if (b === 1) {        // 戸口
            P_(g, kind, D.fr, false); arch(g, X + 156, 60, 88, 196, shp === 'c' ? 'r' : shp); g.fill();
            P_(g, kind, key === 'jp' ? '#1f3f6f' : (key === 'ma' ? '#1f6f8b' : (key === 'mx' ? '#2f8f4a' : '#4a3020')), false, '#5a3a20'); arch(g, X + 164, 68, 72, 188, shp === 'c' ? 'r' : shp); g.fill();
            if (kind === 'c') { g.fillStyle = 'rgba(255,240,200,.55)'; g.fillRect(X + 172, 80, 56, 60); g.fillStyle = '#d9b347'; g.beginPath(); g.arc(X + 226, 170, 4, 0, 7); g.fill(); }
            if (kind === 'e') { g.fillStyle = '#c8904a'; g.fillRect(X + 172, 80, 56, 60); }
          }
          wins.forEach(function (wq) {
            var sx = wq[0], sw = wq[1], sy3 = 62, sh3 = 156;
            P_(g, kind, D.fr, false); if (shp === 's') g.fillRect(sx - 7, sy3 - 7, sw + 14, sh3 + 12); else { arch(g, sx - 7, sy3 - 7, sw + 14, sh3 + 12, shp); g.fill(); }
            if (kind === 'm') { g.fillStyle = '#000'; if (shp === 's') g.fillRect(sx, sy3, sw, sh3); else { arch(g, sx, sy3, sw, sh3, shp); g.fill(); } return; }
            g.save(); if (shp === 's') { g.beginPath(); g.rect(sx, sy3, sw, sh3); } else arch(g, sx, sy3, sw, sh3, shp);
            g.clip(); var bg = g.createLinearGradient(0, sy3, 0, sy3 + sh3);
            if (kind === 'c') { bg.addColorStop(0, '#f6e6c8'); bg.addColorStop(1, '#c8a878'); } else { bg.addColorStop(0, '#e8b878'); bg.addColorStop(1, '#a06838'); }
            g.fillStyle = bg; g.fillRect(sx, sy3, sw, sh3);
            var top = shp === 's' ? 8 : sw * 0.42;
            goods(g, key, sx + 5, sy3 + top, sw - 10, sh3 - top - 4, mulberry(b * 31 + row + key.charCodeAt(0) + (kind === 'e' ? 0 : 0)), b, false);
            if (kind === 'c') { g.fillStyle = 'rgba(255,255,255,.13)'; g.beginPath(); g.moveTo(sx, sy3 + sh3); g.lineTo(sx + sw * 0.25, sy3); g.lineTo(sx + sw * 0.42, sy3); g.lineTo(sx + sw * 0.17, sy3 + sh3); g.fill(); }
            g.restore();
            if (kind === 'c' && sw > 150) { g.strokeStyle = D.fr; g.lineWidth = 5; g.beginPath(); g.moveTo(sx + sw / 2, sy3 + (shp === 's' ? 0 : sw * 0.3)); g.lineTo(sx + sw / 2, sy3 + sh3); g.stroke(); }
          });
          P_(g, kind, '#5a4a3a', false); g.fillRect(X + 8, 228, b === 0 ? 240 : 140, 28);
          if (kind === 'c') { g.fillStyle = 'rgba(0,0,0,.18)'; g.fillRect(X + 8, 228, b === 0 ? 240 : 140, 3); }
        } else {
          // ---- 1階の戸口(片方が戸・片方が小さい窓)
          if (b === 0) {
            P_(g, kind, D.fr, false); arch(g, X + 70, 56, 116, 200, D.a === 'c' ? 'c' : (key === 'ma' ? 'h' : (D.a === 's' ? 's' : 'r'))); g.fill();
            P_(g, kind, key === 'jp' ? '#1f3f6f' : (key === 'ma' ? '#1f6f8b' : '#5a3a24'), false, '#ff9a4a'); arch(g, X + 80, 66, 96, 190, D.a === 'c' ? 'c' : (key === 'ma' ? 'h' : (D.a === 's' ? 's' : 'r'))); g.fill();
            if (kind === 'c') { g.fillStyle = 'rgba(255,255,255,.18)'; for (var dy = 86; dy < 250; dy += 22) g.fillRect(X + 86, dy, 84, 2); g.fillStyle = '#d9b347'; g.beginPath(); g.arc(X + 160, 170, 4, 0, 7); g.fill(); }
            if (key === 'jp' && kind === 'c') { g.fillStyle = '#1f3f6f'; g.fillRect(X + 60, 50, 136, 70); g.fillStyle = '#f2efe6'; g.font = 'bold 34px sans-serif'; g.textAlign = 'center'; g.fillText('〇', X + 128, 98); g.fillStyle = 'rgba(0,0,0,.25)'; for (var nx2 = X + 60 + 34; nx2 < X + 196; nx2 += 34) g.fillRect(nx2, 50, 2, 70); }
          } else {
            P_(g, kind, D.fr, false); g.fillRect(X + 60, 70, 136, 110);
            P_(g, kind, D.gl, false, '#ffc070'); g.fillRect(X + 68, 78, 120, 94);
            if (kind === 'c') { g.fillStyle = '#b8642e'; g.fillRect(X + 64, 182, 128, 16); g.fillStyle = '#4a9a4a'; for (var pl = 0; pl < 5; pl++) { g.beginPath(); g.arc(X + 76 + pl * 26, 178, 12, 0, 7); g.fill(); } }
          }
        }
      }
    }
    var cv = canvas(512, 1024), mk = canvas(512, 1024), em = canvas(512, 1024);
    [[cv, 'c'], [mk, 'm'], [em, 'e']].forEach(function (q) { var g = q[0].getContext('2d'); for (var r = 0; r < 4; r++) { g.save(); g.translate(0, r * 256); g.beginPath(); g.rect(0, 0, 512, 256); g.clip(); draw(g, r, q[1]); g.restore(); } });
    var gc = cv.getContext('2d'), id = gc.getImageData(0, 0, 512, 1024), md = mk.getContext('2d').getImageData(0, 0, 512, 1024).data;
    for (var i = 0; i < md.length; i += 4) id.data[i + 3] = md[i] > 127 ? 255 : 128;
    gc.putImageData(id, 0, 0);
    var e2 = canvas(128, 256); e2.getContext('2d').drawImage(em, 0, 0, 128, 256);
    return { c: tex(cv, true, 1), e: tex(e2, true, 1) };
  }
  function maskMat(T, emiss, k) {           // 色の絵 × (壁の所だけ 建物の色)
    var m = new THREE.MeshLambertMaterial({ map: T.c, vertexColors: true, emissive: emiss || 0xffc98a, emissiveMap: T.e || null, emissiveIntensity: 0 });
    m.onBeforeCompile = function (sh) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <color_fragment>', '')
        .replace('#include <map_fragment>', 'vec4 texelColor = texture2D( map, vMapUv ); float wm = smoothstep( 0.62, 0.95, texelColor.a ); diffuseColor.rgb *= mix( texelColor.rgb, texelColor.rgb * vColor.rgb, wm );');
    };
    if (k) H.glow(m, k);
    return m;
  }
  function roofTex() {
    var c = canvas(128, 128), g = c.getContext('2d'); g.fillStyle = '#e6e6e6'; g.fillRect(0, 0, 128, 128);
    for (var y = 0; y < 128; y += 16) { g.fillStyle = 'rgba(0,0,0,.26)'; g.fillRect(0, y, 128, 3); for (var x = (y / 16 % 2) * 8; x < 128; x += 16) { g.fillStyle = 'rgba(255,255,255,.2)'; g.fillRect(x, y + 4, 8, 11); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 7, y + 3, 2, 13); } }
    return tex(c, true, 2);
  }
  function paveTex() {
    var c = canvas(256, 256), g = c.getContext('2d'), rr = mulberry(55); g.fillStyle = '#8a8a8a'; g.fillRect(0, 0, 256, 256);
    for (var y = 0; y < 256; y += 21) for (var x = ((y / 21) % 2) * 12; x < 256 + 24; x += 24) { var k = 200 + Math.floor(rr() * 50); g.fillStyle = 'rgb(' + k + ',' + k + ',' + k + ')'; rr_(g, x - 11 + rr() * 2, y + 2, 21, 17, 5); g.fill(); }
    return tex(c, true, 2);
  }
  function stripeTex() {          // 日よけ(しま模様。アルファ 255 = 色の所)
    var c = canvas(64, 16), g = c.getContext('2d');
    for (var x = 0; x < 64; x += 16) { g.fillStyle = 'rgba(255,255,255,1)'; g.fillRect(x, 0, 8, 16); g.fillStyle = 'rgba(250,248,240,0.5)'; g.fillRect(x + 8, 0, 8, 16); }
    var t = tex(c, true, 2); return { c: t };
  }
  function signTex() {            // 看板(64 まい: 横 4 × 縦 16。1 まい 256×64)
    var c = canvas(1024, 1024), g = c.getContext('2d'), e = canvas(256, 256), ge = e.getContext('2d');
    var words = { ma: ['SOUK ÉPICES', 'TAPIS', 'LANTERNES'], tr: ['ÇARŞI', 'LOKUM', 'KAHVE'], 'in': ['MASALA', 'CHAI', 'SAREE'], th: ['THAI SILK', 'THAI TEA', 'ORCHID'],
      mx: ['MERCADO', 'TACOS', 'ARTESANÍAS'], nl: ['KAAS', 'BLOEMEN', 'KLOMPEN'], no: ['BAGERI', 'KAFFE', 'STICKAT'], jp: ['和菓子', 'ちょうちん', 'お茶'], uk: ['TEA ROOM', 'BOOKS', 'HATTER'] };
    var bgs = { ma: ['#1f6f8b', '#f2e6c8'], tr: ['#b5442f', '#f6e6b0'], 'in': ['#2f9a8a', '#ffe9a0'], th: ['#c8302a', '#ffd860'], mx: ['#2f8f4a', '#fff2d0'], nl: ['#2f5f3f', '#f6f2e6'], no: ['#2a2a2a', '#f2efe6'], jp: ['#1f3f6f', '#f6f2e6'], uk: ['#1f4f3a', '#e8c86a'] };
    var keys = ['ma', 'tr', 'in', 'th', 'mx', 'nl', 'no', 'jp', 'uk'], idx = {}, n = 0;
    function cell(i, bg, fg, text, font, glow) {
      var x = (i % 4) * 256, y = Math.floor(i / 4) * 64;
      g.fillStyle = bg; rr_(g, x + 3, y + 3, 250, 58, 8); g.fill(); g.strokeStyle = fg; g.lineWidth = 3; rr_(g, x + 8, y + 8, 240, 48, 6); g.stroke();
      g.fillStyle = fg; g.font = font || 'bold 30px "Hiragino Sans","Noto Sans JP",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var s = text; g.save(); var tw = g.measureText(s).width; if (tw > 220) { g.translate(x + 128, y + 33); g.scale(220 / tw, 1); g.fillText(s, 0, 0); } else g.fillText(s, x + 128, y + 33); g.restore();
      ge.fillStyle = glow ? '#ffd9a0' : '#3a2a1a'; ge.fillRect(x / 4, y / 4, 64, 16);
    }
    keys.forEach(function (k) { idx[k] = []; words[k].forEach(function (w) { idx[k].push(n); cell(n++, bgs[k][0], bgs[k][1], w, null, true); }); });
    idx.district = [];
    (K.districts || []).forEach(function (d) { idx.district.push(n); cell(n++, '#3a2a1e', '#f6e2a8', d.name, 'bold 28px "Hiragino Sans","Noto Sans JP",sans-serif', true); });
    idx.market = n; cell(n++, '#7a2a2a', '#f6d870', '世界の市場 WORLD MARKET', 'bold 28px "Hiragino Sans","Noto Sans JP",sans-serif', true);
    var JF = 'bold 30px "Hiragino Sans","Noto Sans JP",sans-serif';
    idx.tokei = [n, n + 1]; cell(n++, '#f2ead8', '#3a2a1e', '時計塔  ▶', JF, true); cell(n++, '#f2ead8', '#3a2a1e', '◀  時計塔', JF, true);
    idx.funsui = [n, n + 1]; cell(n++, '#2f6f9f', '#f6f2ea', '噴水の広場  ▶', JF, true); cell(n++, '#2f6f9f', '#f6f2ea', '◀  噴水の広場', JF, true);
    return { c: tex(c, true, 0), e: tex(e, true, 0), idx: idx };
  }
  function clockTex(em) {
    var c = canvas(256, 256), g = c.getContext('2d');
    g.fillStyle = em ? '#000' : '#3a2a1e'; g.fillRect(0, 0, 256, 256);
    g.fillStyle = em ? '#ffe2a8' : '#f6f0e0'; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.fill();
    if (!em) { g.strokeStyle = '#c9a640'; g.lineWidth = 8; g.beginPath(); g.arc(128, 128, 112, 0, 7); g.stroke(); g.fillStyle = '#2a2a2a'; g.font = 'bold 26px serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      var R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      for (var i = 0; i < 12; i++) { var a = i / 12 * Math.PI * 2 - Math.PI / 2; g.fillText(R[i], 128 + Math.cos(a) * 88, 128 + Math.sin(a) * 88); } }
    return tex(c, true, 0);
  }

  // ================= 組み立て =================
  function buildAll() {
    if (built || !K || !H) return; built = true;
    var t0 = performance.now();
    THREE = H.THREE;
    BB = { x0: K.grid[0], y0: K.grid[1], nx: K.grid[2], ny: K.grid[3], r: K.grid[4] };
    BB.x1 = BB.x0 + BB.nx * BB.r; BB.y1 = BB.y0 + BB.ny * BB.r;
    HUB = K.hub;
    var DIST = CFG['国'];
    var DK = DIST.map(function (d) { return KEY[d['国']] || 'ma'; });
    S.detail = new THREE.Group(); H.scene.add(S.detail);
    var steps = [buildLanes, buildBuildings, buildShops, buildCovered, buildDeco, buildPlazas, buildLandmarks, buildTrees, buildLights];
    steps.forEach(function (f) { try { f(DIST, DK); } catch (e) { console.error('世界の市場', f.name, e); } });
    makeSpots();
    S.ok = true; S.ms = Math.round(performance.now() - t0);
    if (H.view) applyNight(NIGHT);
  }

  // ---------- 路地の石だたみ ----------
  function buildLanes(DIST, DK) {
    var g = new G(), PT = paveTex(), DC = DIST.map(function (d) { return col(d['道の色']); });
    function zat(x, y) { return hT(x, y) + 0.07; }
    function UV(x, y) { return [x / 2.6, y / 2.6]; }
    K.lanes.forEach(function (ln) {
      var p = ln.p, cl = mix(DC[ln.d], [1, 1, 1], 0.12);
      for (var i = 0; i < p.length - 1; i++) {
        var a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1e-6, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
        var wa = a[2] / 2 + 0.7, wb = b[2] / 2 + 0.7;
        var A1 = [a[0] + nx * wa, a[1] + ny * wa], A2 = [a[0] - nx * wa, a[1] - ny * wa], B1 = [b[0] + nx * wb, b[1] + ny * wb], B2 = [b[0] - nx * wb, b[1] - ny * wb];
        g.quad([A2[0], A2[1], zat(A2[0], A2[1])], [B2[0], B2[1], zat(B2[0], B2[1])], [B1[0], B1[1], zat(B1[0], B1[1])], [A1[0], A1[1], zat(A1[0], A1[1])], UV(A2[0], A2[1]), UV(B2[0], B2[1]), UV(B1[0], B1[1]), UV(A1[0], A1[1]), cl);
      }
    });
    function fan(cx, cy, pts, cl) {
      var c = [cx, cy, zat(cx, cy)];
      for (var i = 0; i < pts.length; i++) { var a = pts[i], b = pts[(i + 1) % pts.length]; g.tri(c, [a[0], a[1], zat(a[0], a[1])], [b[0], b[1], zat(b[0], b[1])], UV(cx, cy), UV(a[0], a[1]), UV(b[0], b[1]), cl); }
    }
    function circ(cx, cy, r, n) { var o = []; for (var i = 0; i < n; i++) { var a = i / n * Math.PI * 2; o.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]); } return o; }
    K.nodes.forEach(function (nd) { fan(nd[0], nd[1], circ(nd[0], nd[1], nd[2] / 2 + 1.4, 14), mix(DC[districtOf(nd[0], nd[1], DIST)], [1, 1, 1], 0.12)); });
    K.plazas.forEach(function (p) { if (p.kind !== 'terrace') fan(p.c[0], p.c[1], p.pts.map(function (q) { return [p.c[0] + (q[0] - p.c[0]) * 1.08, p.c[1] + (q[1] - p.c[1]) * 1.08]; }), mix(DC[p.d], [1, 1, 1], 0.2)); });
    K.dead.forEach(function (d) { fan(d[0], d[1], circ(d[0], d[1], 4.0, 12), mix(DC[d[4]], [1, 1, 1], 0.12)); });
    fan(HUB[0], HUB[1], circ(HUB[0], HUB[1], 20, 32), col('#d8ccb4'));
    var m = new THREE.MeshLambertMaterial({ map: PT, vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    g.mesh(m, false);
  }
  function districtOf(x, y, DIST) {
    var x2 = x + 14 * Math.sin(y / 31.0 + 0.4), y2 = y + 14 * Math.sin(x / 27.0 + 1.9), best = 0, bd = 1e18;
    for (var i = 0; i < DIST.length; i++) { var d = (DIST[i]['点'][0] - x2) * (DIST[i]['点'][0] - x2) + (DIST[i]['点'][1] - y2) * (DIST[i]['点'][1] - y2); if (d < bd) { bd = d; best = i; } }
    return best;
  }

  // ---------- お店の建物(1けんずつ) ----------
  function buildBuildings(DIST, DK) {
    var FH = CFG['階の高さ'], H1 = FH['1階'], HU = FH['上の階'];
    var TX = {}, MATS = {}, WALL = {};
    DK.forEach(function (k) { if (!TX[k]) { TX[k] = facadeTex(k); MATS[k] = maskMat(TX[k], 0xffc98a, 0.95); WALL[k] = new G(); } });
    var trim = new G(), roof = new G(), plain = new G(), gold = new G(), awn = new G(), sign = new G(), flw = new G();
    var RT = roofTex(), ST = stripeTex(), SG = signTex(); S._sign = SG;
    var shopU = {}; K.shops.forEach(function (s) { shopU[s.u] = s; });
    var WHITE = [1, 1, 1];
    S.doors = []; S.signs = 0;
    K.units.forEach(function (u, ui) {
      var D = DIST[u.d], key = DK[u.d], rr = mulberry(u.seed + 11);
      var wcl = col(D['壁の色'][Math.floor(rr() * D['壁の色'].length)]), acc = col(D['かざりの色'][Math.floor(rr() * D['かざりの色'].length)]);
      var f = u.f, inn = u.i, n = f.length;
      var fm = [(f[0][0] + f[n - 1][0]) / 2, (f[0][1] + f[n - 1][1]) / 2], z0 = hT(fm[0], fm[1]), zb = z0 - 1.6, ht = z0 + u.h;
      var chord = Math.hypot(f[n - 1][0] - f[0][0], f[n - 1][1] - f[0][1]) || 1, ux = (f[n - 1][0] - f[0][0]) / chord, uy = (f[n - 1][1] - f[0][1]) / chord;
      var vx = -uy, vy = ux;                // 中への向き(かたまりは左)
      var shop = shopU[ui], groundRow = u.out ? 3 : (rr() < 0.82 ? 2 : 3), uoff = Math.floor(rr() * 2) * 0.5;
      // ---- 正面(階ごと)
      var acc_ = 0, U = [0];
      for (var i = 1; i < n; i++) { acc_ += Math.hypot(f[i][0] - f[i - 1][0], f[i][1] - f[i - 1][1]); U.push(acc_); }
      var Wg = WALL[key];
      for (var fl = 0; fl < u.fl; fl++) {
        var za = fl === 0 ? z0 - 0.6 : z0 + H1 + (fl - 1) * HU, zc = fl === 0 ? z0 + H1 : z0 + H1 + fl * HU;
        if (fl === u.fl - 1) zc = ht;
        var row = fl === 0 ? groundRow : ((u.seed >> fl) & 1), v0 = 1 - (row + 1) / 4 + 0.003, v1 = 1 - row / 4 - 0.003;
        var vb = v0;
        if (fl === 0 && shop) continue;                                  // 入れるお店の1階は 別に作る
        for (i = 0; i < n - 1; i++) {
          var a = f[i], b = f[i + 1], ua = U[i] / 6.6 + uoff, ub = U[i + 1] / 6.6 + uoff;
          Wg.quad([a[0], a[1], za], [b[0], b[1], za], [b[0], b[1], zc], [a[0], a[1], zc], [ua, vb], [ub, vb], [ub, v1], [ua, v1], wcl);
        }
      }
      // ---- うしろと横の壁(のっぺり)
      var bw = mul(wcl, 0.82);
      var iA = inn[0], iB = inn[n - 1];
      plain.q([iB[0], iB[1], zb], [iA[0], iA[1], zb], [iA[0], iA[1], ht], [iB[0], iB[1], ht], bw);
      plain.q([inn[0][0], inn[0][1], zb], [f[0][0], f[0][1], zb], [f[0][0], f[0][1], ht], [inn[0][0], inn[0][1], ht], mul(bw, 0.95));
      plain.q([f[n - 1][0], f[n - 1][1], zb], [inn[n - 1][0], inn[n - 1][1], zb], [inn[n - 1][0], inn[n - 1][1], ht], [f[n - 1][0], f[n - 1][1], ht], mul(bw, 0.95));
      // ---- 平らな屋上(全部の建物。傾いた屋根は この上に のせる)
      var rc = { ma: col('#b8744a'), tr: col('#cdb48c'), 'in': col('#d8907e'), th: col('#c8b8a0'), mx: col('#d0b8a0'), nl: col('#6a4a3a'), no: col('#5a5a5a'), jp: col('#5a5e66'), uk: col('#6a6a72') }[key];
      if (key === 'mx' || key === 'ma' || key === 'in') rc = mul(mix(rc, wcl, key === 'mx' ? 0.85 : 0.35), key === 'mx' ? 0.86 : 0.92);      // 上から見ても 色とりどりに
      if (key === 'tr') rc = mix(rc, col('#c86a4a'), (u.seed & 3) === 0 ? 0.5 : 0);
      for (i = 0; i < n - 1; i++) plain.tri([iA[0], iA[1], ht], [f[i][0], f[i][1], ht], [f[i + 1][0], f[i + 1][1], ht], Z2, Z2, Z2, rc);
      plain.tri([iA[0], iA[1], ht], [f[n - 1][0], f[n - 1][1], ht], [iB[0], iB[1], ht], Z2, Z2, Z2, rc);
      // ---- 正面のてっぺんの縁(コーニス・手すり壁)
      var flatTop = key === 'ma' || key === 'tr' || key === 'in' || key === 'mx';
      var ch = flatTop ? 0.9 : 0.35, tcl = key === 'mx' ? mix(wcl, WHITE, 0.25) : (key === 'in' ? mul(wcl, 0.92) : (key === 'uk' ? col('#ece4d2') : mix(wcl, WHITE, 0.4)));
      for (i = 0; i < n - 1; i++) {
        var a2 = f[i], b2 = f[i + 1], L2 = Math.hypot(b2[0] - a2[0], b2[1] - a2[1]) || 1, ox = -(b2[1] - a2[1]) / L2 * -0.18, oy = (b2[0] - a2[0]) / L2 * -0.18;
        trim.q([a2[0] + ox, a2[1] + oy, ht - 0.25], [b2[0] + ox, b2[1] + oy, ht - 0.25], [b2[0] + ox, b2[1] + oy, ht + ch], [a2[0] + ox, a2[1] + oy, ht + ch], tcl);
        trim.q([a2[0] + ox, a2[1] + oy, ht + ch], [b2[0] + ox, b2[1] + oy, ht + ch], [b2[0], b2[1], ht + ch], [a2[0], a2[1], ht + ch], mul(tcl, 0.9));
        // 1階と2階のあいだの帯
        if (u.fl > 1 && (key === 'tr' || key === 'nl' || key === 'uk')) trim.q([a2[0] + ox * 0.6, a2[1] + oy * 0.6, z0 + H1 - 0.1], [b2[0] + ox * 0.6, b2[1] + oy * 0.6, z0 + H1 - 0.1], [b2[0] + ox * 0.6, b2[1] + oy * 0.6, z0 + H1 + 0.15], [a2[0] + ox * 0.6, a2[1] + oy * 0.6, z0 + H1 + 0.15], mul(tcl, 0.95));
      }
      // ---- 屋根(国ごと)
      var cx = 0, cy = 0; for (i = 0; i < n; i++) { cx += f[i][0] + inn[i][0]; cy += f[i][1] + inn[i][1]; } cx /= 2 * n; cy /= 2 * n;
      var dep = 0; for (i = 0; i < n; i++) dep += (inn[i][0] - f[i][0]) * vx + (inn[i][1] - f[i][1]) * vy; dep /= n; dep = Math.max(2, dep);
      var Wd = chord;
      var big = u.fw > 4.2 && dep > 3.2;
      if (key === 'tr' && big) {
        var nd = Wd > 8 && rr() < 0.6 ? 2 : 1, dr = Math.min(Wd / nd, dep) * 0.36;
        for (var di = 0; di < nd; di++) { var t = (di + 0.5) / nd - 0.5, px = cx + ux * t * Wd * 0.8, py = cy + uy * t * Wd * 0.8; cyl(plain, px, py, ht, ht + 0.6, dr, dr, 10, col('#e8e0d0'), false); var dc = (u.seed >> 3) % 4 === 0 ? col('#4f9a92') : col('#7e8a98'); dome(plain, px, py, ht + 0.6, dr, dr * 0.85, 10, 3, dc, mul(dc, 0.92)); cyl(gold, px, py, ht + 0.6 + dr * 0.85, ht + 1.4 + dr * 0.85, 0.08, 0.02, 4, col('#d9b347'), true); }
      } else if (key === 'in' && big && rr() < 0.38) {
        var hx = cx + vx * dep * 0.15, hy = cy + vy * dep * 0.15, hr = Math.min(1.6, Wd * 0.22);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { box(plain, hx + (ux * q[0] + vx * q[1]) * hr * 0.75, hy + (uy * q[0] + vy * q[1]) * hr * 0.75, ht, ht + 1.9, 0.25, 0.25, 0, col('#f0d8c0')); });
        cyl(plain, hx, hy, ht + 1.9, ht + 2.2, hr * 1.15, hr * 1.15, 8, col('#f0d8c0'), true); dome(plain, hx, hy, ht + 2.2, hr, hr * 0.9, 8, 3, col('#f2e2cc'));
        cyl(gold, hx, hy, ht + 2.2 + hr * 0.9, ht + 2.8 + hr * 0.9, 0.07, 0.02, 4, col('#d9b347'), true);
      } else if (key === 'th') {
        var rh = Math.min(Wd, 9) * 0.55, rcl = rr() < 0.6 ? col('#b8342a') : col('#2f7f52');
        var gcl2 = mix(wcl, col('#e2b33c'), 0.45);
        gable(roof, cx, cy, ht, Wd, dep, rh, ux, uy, 'v', rcl, gcl2, 0.6);
        gable(roof, cx + vx * dep * 0.12, cy + vy * dep * 0.12, ht + rh * 0.55, Wd * 0.62, dep * 0.8, rh * 0.75, ux, uy, 'v', mul(rcl, 1.08), col('#e2b33c'), 0.4);
        // 棟の はしの金の角(チョーファー)
        var tz = ht + rh * 0.55 + rh * 0.75 + 0.1, fx = cx - vx * (dep * 0.4 - dep * 0.12) + vx * dep * 0.12, fy = cy - vy * (dep * 0.4 - dep * 0.12) + vy * dep * 0.12;
        cyl(gold, fx, fy, tz - 0.2, tz + 1.4, 0.18, 0.03, 4, col('#e2b33c'), true);
      } else if (key === 'nl') {
        // 階段の切妻(正面に)・うしろへ 屋根
        var gh = Math.min(5.5, Wd * 0.9), stepsN = 3, gc = mix(wcl, [0, 0, 0], 0.05);
        var f0 = [cx - vx * dep / 2, cy - vy * dep / 2];
        for (var s = 0; s < stepsN; s++) {
          var w0 = Wd * (1 - s / stepsN), w1 = Wd * (1 - (s + 1) / stepsN) + 0.6, za0 = ht + gh * s / stepsN, za1 = ht + gh * (s + 1) / stepsN;
          if (rr() < 0.25 && s === stepsN - 1) w1 = w0;
          box(trim, f0[0] + vx * 0.25, f0[1] + vy * 0.25, za0, za1, w0, 0.5, Math.atan2(uy, ux), gc);
          box(trim, f0[0] + vx * 0.25, f0[1] + vy * 0.25, za1 - 0.12, za1, w0 + 0.12, 0.62, Math.atan2(uy, ux), col('#f2f0ea'));
        }
        gable(roof, cx + vx * 0.4, cy + vy * 0.4, ht, Wd * 0.94, dep - 0.6, gh * 0.92, ux, uy, 'v', col('#5a3f34'), gc, 0.1);
      } else if (key === 'no') {
        var rdg = rr() < 0.55 ? 'v' : 'u', rhn = (rdg === 'v' ? Wd : dep) * 0.5;
        gable(roof, cx, cy, ht, Wd, dep, rhn, ux, uy, rdg, rr() < 0.5 ? col('#3a3a3e') : col('#6a3a2e'), wcl, 0.5);
      } else if (key === 'jp') {
        hip(roof, cx, cy, ht + 0.1, Wd, dep, Math.min(Wd, dep) * 0.36, ux, uy, col('#5a5e66'), 0.8);
        // 1階の上の ひさし
        if (u.fl > 1) for (i = 0; i < n - 1; i++) { var a3 = f[i], b3 = f[i + 1], L3 = Math.hypot(b3[0] - a3[0], b3[1] - a3[1]) || 1, ox3 = (b3[1] - a3[1]) / L3, oy3 = -(b3[0] - a3[0]) / L3;
          roof.quad([b3[0], b3[1], z0 + H1 + 0.3], [a3[0], a3[1], z0 + H1 + 0.3], [a3[0] + ox3 * 1.0, a3[1] + oy3 * 1.0, z0 + H1 - 0.25], [b3[0] + ox3 * 1.0, b3[1] + oy3 * 1.0, z0 + H1 - 0.25], [0, 0], [L3 / 2, 0], [L3 / 2, 0.5], [0, 0.5], col('#5a5e66'));
          trim.q([b3[0] + ox3 * 1.0, b3[1] + oy3 * 1.0, z0 + H1 - 0.25], [a3[0] + ox3 * 1.0, a3[1] + oy3 * 1.0, z0 + H1 - 0.25], [a3[0], a3[1], z0 + H1 - 0.05], [b3[0], b3[1], z0 + H1 - 0.05], col('#3a2a1e')); }
      } else if (key === 'uk') {
        gable(roof, cx, cy, ht + 0.3, Wd, dep, dep * 0.36, ux, uy, 'u', col('#5e6470'), col('#ece4d2'), 0.25);
        if (rr() < 0.7) { var chx = cx + ux * Wd * 0.38, chy = cy + uy * Wd * 0.38; box(plain, chx, chy, ht, ht + dep * 0.36 + 1.4, 0.7, 1.1, Math.atan2(uy, ux), col('#9a5a44')); cyl(plain, chx, chy, ht + dep * 0.36 + 1.4, ht + dep * 0.36 + 1.9, 0.14, 0.14, 4, col('#b8643a'), true); }
      } else if (key === 'mx' && big && rr() < 0.3) {
        var ex = cx - vx * dep * 0.45, ey = cy - vy * dep * 0.45, ea = Math.atan2(uy, ux);
        box(trim, ex, ey, ht + ch, ht + ch + 1.6, 2.2, 0.35, ea, tcl); trim.tri([ex - ux * 1.1, ey - uy * 1.1, ht + ch + 1.6], [ex + ux * 1.1, ey + uy * 1.1, ht + ch + 1.6], [ex, ey, ht + ch + 2.5], Z2, Z2, Z2, tcl);
        cyl(gold, ex, ey - 0.0, ht + ch + 0.5, ht + ch + 1.1, 0.25, 0.32, 6, col('#b8902a'), true);
      } else if (key === 'ma' && big) {
        if (rr() < 0.18) hip(roof, cx, cy, ht + ch, Wd * 0.7, dep * 0.7, 1.4, ux, uy, col('#2f7a52'), 0.2);
        else if (rr() < 0.3) { for (var mi = -Wd / 2 + 0.5; mi < Wd / 2 - 0.3; mi += 1.3) { var mxp = cx - vx * (dep / 2 - 0.15) + ux * mi, myp = cy - vy * (dep / 2 - 0.15) + uy * mi; box(trim, mxp, myp, ht + ch, ht + ch + 0.55, 0.55, 0.32, Math.atan2(uy, ux), tcl, { sh: 0.9 }); } }
      }
      // ---- 壁の角の ブーゲンビリア(モロッコ・メキシコ・インド)
      if ((key === 'ma' || key === 'mx' || key === 'in') && u.fl >= 2 && !u.out && rr() < 0.3) {
        var fa = f[0], fb = f[1], Lf = Math.hypot(fb[0] - fa[0], fb[1] - fa[1]) || 1, dfx = (fb[0] - fa[0]) / Lf, dfy = (fb[1] - fa[1]) / Lf, ofx = dfy * 0.25, ofy = -dfx * 0.25;
        var FC2 = [col('#d63a8a'), col('#e85aa8'), col('#c8287a'), col('#f08ac0')];
        for (var fk = 0; fk < 5; fk++) { var t2 = 0.4 + fk * 0.45, zf = z0 + H1 - 0.6 + fk * 0.55 + (fk % 2) * 0.3, px2 = fa[0] + dfx * t2 + ofx, py2 = fa[1] + dfy * t2 + ofy, rf = 0.55 - fk * 0.05;
          flw.tri([px2 - dfx * rf, py2 - dfy * rf, zf], [px2 + dfx * rf, py2 + dfy * rf, zf], [px2 + ofx * 2, py2 + ofy * 2, zf + rf], Z2, Z2, Z2, FC2[fk % 4]);
          flw.tri([px2 + dfx * rf, py2 + dfy * rf, zf], [px2 - dfx * rf, py2 - dfy * rf, zf], [px2 + ofx * 2, py2 + ofy * 2, zf - rf * 0.8], Z2, Z2, Z2, mul(FC2[(fk + 1) % 4], 0.85));
          flw.tri([px2 - dfx * rf, py2 - dfy * rf, zf], [px2 + ofx * 2, py2 + ofy * 2, zf + rf], [px2 + ofx * 2, py2 + ofy * 2, zf - rf * 0.8], Z2, Z2, Z2, mul(FC2[fk % 4], 0.9));
          flw.tri([px2 + dfx * rf, py2 + dfy * rf, zf], [px2 + ofx * 2, py2 + ofy * 2, zf - rf * 0.8], [px2 + ofx * 2, py2 + ofy * 2, zf + rf], Z2, Z2, Z2, mul(FC2[fk % 4], 0.95)); }
        flw.q([fa[0] + ofx, fa[1] + ofy, z0], [fa[0] + dfx * 0.12 + ofx, fa[1] + dfy * 0.12 + ofy, z0], [fa[0] + dfx * 0.5 + ofx, fa[1] + dfy * 0.5 + ofy, z0 + H1], [fa[0] + dfx * 0.38 + ofx, fa[1] + dfy * 0.38 + ofy, z0 + H1], col('#5a4030'));
      }
      // ---- 日よけ・看板(1階)
      if (!u.out && !shop && groundRow === 2) {
        if (rr() < D['日よけ']) {
          var ac = mix(acc, WHITE, 0.05);
          for (i = 0; i < n - 1; i++) { var a4 = f[i], b4 = f[i + 1], L4 = Math.hypot(b4[0] - a4[0], b4[1] - a4[1]) || 1, ox4 = (b4[1] - a4[1]) / L4, oy4 = -(b4[0] - a4[0]) / L4;
            awn.quad([a4[0], a4[1], z0 + 3.45], [b4[0], b4[1], z0 + 3.45], [b4[0] + ox4 * 1.5, b4[1] + oy4 * 1.5, z0 + 2.75], [a4[0] + ox4 * 1.5, a4[1] + oy4 * 1.5, z0 + 2.75], [U[i] / 1.6, 0], [U[i + 1] / 1.6, 0], [U[i + 1] / 1.6, 1], [U[i] / 1.6, 1], ac);
            awn.quad([a4[0] + ox4 * 1.5, a4[1] + oy4 * 1.5, z0 + 2.75], [b4[0] + ox4 * 1.5, b4[1] + oy4 * 1.5, z0 + 2.75], [b4[0] + ox4 * 1.5, b4[1] + oy4 * 1.5, z0 + 2.45], [a4[0] + ox4 * 1.5, a4[1] + oy4 * 1.5, z0 + 2.45], [U[i] / 1.6, 0], [U[i + 1] / 1.6, 0], [U[i + 1] / 1.6, 1], [U[i] / 1.6, 1], ac); }
        }
        if (chord > 3.2 && rr() < 0.55) {        // 看板の帯(正面のまん中・まっすぐな板)
          var si = SG.idx[key][Math.floor(rr() * 3)], scx = (si % 4) / 4, scy = Math.floor(si / 4) / 16, sw2 = Math.min(3.6, chord - 0.6), mid = [fm[0] - vx * 0.22, fm[1] - vy * 0.22];
          // 正面の線の まん中に いちばん近い点に合わせる
          var best = 1e9, bp = mid; for (i = 0; i < n; i++) { var dd2 = Math.hypot(f[i][0] - fm[0], f[i][1] - fm[1]); if (dd2 < best) { best = dd2; } }
          var sz0 = z0 + 3.55, sz1 = z0 + 4.25;
          var off = 0; for (i = 0; i < n; i++) off = Math.min(off, (f[i][0] - fm[0]) * vx + (f[i][1] - fm[1]) * vy);
          var bx = fm[0] + vx * (off - 0.12), by = fm[1] + vy * (off - 0.12);
          sign.quad([bx - ux * sw2 / 2, by - uy * sw2 / 2, sz0], [bx + ux * sw2 / 2, by + uy * sw2 / 2, sz0], [bx + ux * sw2 / 2, by + uy * sw2 / 2, sz1], [bx - ux * sw2 / 2, by - uy * sw2 / 2, sz1], [scx + 0.002, 1 - scy - 1 / 16 + 0.002], [scx + 0.248, 1 - scy - 1 / 16 + 0.002], [scx + 0.248, 1 - scy - 0.002], [scx + 0.002, 1 - scy - 0.002], WHITE);
          S.signs++;
        }
      }
      // 入口の場所(ほかの係が使う)
      if (!u.out) S.doors.push([Math.round(fm[0] * 100) / 100, Math.round(fm[1] * 100) / 100, Math.round(z0 * 100) / 100, Math.round(Math.atan2(vx, -vy) * 1000) / 1000, u.d]);
    });
    DK.forEach(function (k, i) { if (WALL[k] && WALL[k].p.length) { WALL[k].mesh(MATS[k], true); WALL[k] = new G(); } });
    var trimM = new THREE.MeshLambertMaterial({ vertexColors: true });
    trim.mesh(trimM, true); plain.mesh(trimM, true);
    roof.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, map: RT }), true);
    gold.mesh(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: 0x886622 }), false);
    var am = maskMat(ST, 0, 0); am.side = THREE.DoubleSide; awn.mesh(am, false, S.detail);
    flw.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), false, S.detail);
    var sm = new THREE.MeshLambertMaterial({ map: SG.c, emissive: 0xffffff, emissiveMap: SG.c, emissiveIntensity: 0, polygonOffset: true, polygonOffsetFactor: -1 }); H.glow(sm, 0.42);
    sign.mesh(sm, false, S.detail);
  }

  // ---------- 入れるお店(中を歩ける) ----------
  function buildShops(DIST, DK) {
    var FH = CFG['階の高さ'], H1 = FH['1階'];
    var TX = {}, MATS = {}, WALLG = {}, inner = new G(), goodsG = new G(), lampG = new G();
    K.shops.forEach(function (sp, si) {
      var u = K.units[sp.u], key = DK[u.d], D = DIST[u.d], rr = mulberry(u.seed + 5);
      if (!TX[key]) { TX[key] = facadeTex(key); MATS[key] = maskMat(TX[key], 0xffc98a, 0.95); WALLG[key] = new G(); }
      var wcl = col(D['壁の色'][Math.floor(mulberry(u.seed + 11)() * D['壁の色'].length)]);
      var ux = sp.ux, uy = sp.uy, vx = -uy, vy = ux, w = sp.w, d = sp.d, dw = sp.dw;
      var z0 = hT(sp.x0, sp.y0), fz = z0 + 0.06, cz = z0 + 3.6, f = u.f, n = f.length;
      function P(a, b, z) { return [sp.x0 + ux * a + vx * b, sp.y0 + uy * a + vy * b, z]; }
      var Wg = WALLG[key], v0 = 1 - 3 / 4 + 0.003, v1 = 1 - 2 / 4 - 0.003;
      // 正面(まっすぐ): 戸口の左右に ショーウィンドウ
      var ua = 0;
      [[-w / 2, -dw / 2], [dw / 2, w / 2]].forEach(function (q) {
        var A = P(q[0], 0, z0 - 1.6), B = P(q[1], 0, z0 - 1.6), C = P(q[1], 0, z0 + H1), Dd = P(q[0], 0, z0 + H1);
        var u0 = (q[0] + w / 2) / 6.6, u1 = (q[1] + w / 2) / 6.6;
        Wg.quad(A, B, C, Dd, [u0, v0], [u1, v0], [u1, v1], [u0, v1], wcl);
      });
      // 戸口の上(梁)
      var tc = mix(wcl, [1, 1, 1], 0.3);
      inner.q(P(-dw / 2, -0.05, cz), P(dw / 2, -0.05, cz), P(dw / 2, -0.05, z0 + H1), P(-dw / 2, -0.05, z0 + H1), mul(tc, 0.9));
      // 正面の線(まがり)と まっすぐな正面のすき間をうめる(両はし)
      // 中: 床・天井・壁
      var IC = mix(col(D['壁の色'][0]), [1, 1, 1], 0.55), FC = { ma: col('#9a5a3a'), tr: col('#8a6a4a'), 'in': col('#b07a5a'), th: col('#7a4a2a'), mx: col('#b8643a'), nl: col('#7a5a3a'), no: col('#c8a878'), jp: col('#8a7a5a'), uk: col('#5a3a2a') }[key];
      var iw = w / 2 - 0.25, idp = d;
      inner.q(P(-iw, 0.05, fz), P(iw, 0.05, fz), P(iw, idp, fz), P(-iw, idp, fz), FC);
      inner.q(P(-iw, idp, cz), P(iw, idp, cz), P(iw, 0.05, cz), P(-iw, 0.05, cz), mul(IC, 0.85));
      inner.q(P(iw, idp, fz), P(-iw, idp, fz), P(-iw, idp, cz), P(iw, idp, cz), IC);
      inner.q(P(-iw, idp, fz), P(-iw, 0.05, fz), P(-iw, 0.05, cz), P(-iw, idp, cz), mul(IC, 0.94));
      inner.q(P(iw, 0.05, fz), P(iw, idp, fz), P(iw, idp, cz), P(iw, 0.05, cz), mul(IC, 0.94));
      inner.q(P(-iw, 0.06, fz), P(-dw / 2, 0.06, fz), P(-dw / 2, 0.06, cz), P(-iw, 0.06, cz), IC);
      inner.q(P(dw / 2, 0.06, fz), P(iw, 0.06, fz), P(iw, 0.06, cz), P(dw / 2, 0.06, cz), IC);
      // 売り物: 奥のカウンター・左右の棚・まん中の台
      var GC = { ma: ['#b33a2e', '#1f6f8b', '#e2b33c', '#2f8f5a'], tr: ['#2f6f9f', '#b5442f', '#d9b347', '#3a8a7a'], 'in': ['#f2a12b', '#c8324e', '#2f9a8a', '#f6e27a'], th: ['#c8302a', '#e2b33c', '#2f7f52', '#8a4a9a'],
        mx: ['#e2342f', '#2f8f4a', '#f2c12e', '#2f5fbf'], nl: ['#f2c12e', '#e2342f', '#f2efe6', '#2f5f9f'], no: ['#a8322a', '#f2efe6', '#2f5f8f', '#e2b33c'], jp: ['#c8302a', '#f2efe6', '#1f3f6f', '#e2b33c'], uk: ['#1f4f3a', '#6a1f2a', '#d9b347', '#f2efe6'] }[key].map(col);
      var ct = P(0, idp - 1.0, 0); box(goodsG, ct[0], ct[1], fz, fz + 1.0, w * 0.55, 0.7, Math.atan2(uy, ux), col('#6a4a30'));
      [-1, 1].forEach(function (sg) {
        var sp2 = P(sg * (iw - 0.35), idp * 0.5, 0);
        box(goodsG, sp2[0], sp2[1], fz, fz + 2.3, 0.6, idp * 0.7, Math.atan2(uy, ux), col('#7a5a3a'));
        for (var sh = 0; sh < 4; sh++) for (var it = 0; it < 4; it++) {
          var q = P(sg * (iw - 0.45), idp * 0.2 + it * idp * 0.17, 0), c1 = GC[(sh + it + si) % 4];
          if (key === 'nl' || key === 'tr') cyl(goodsG, q[0], q[1], fz + 0.45 + sh * 0.5, fz + 0.75 + sh * 0.5, 0.2, 0.2, 6, c1, true);
          else box(goodsG, q[0], q[1], fz + 0.42 + sh * 0.5, fz + 0.78 + sh * 0.5, 0.36, 0.5, Math.atan2(uy, ux), c1);
        }
      });
      var tb = P(0, idp * 0.45, 0); box(goodsG, tb[0], tb[1], fz, fz + 0.8, Math.min(2.4, w * 0.35), 1.2, Math.atan2(uy, ux), col('#8a6a4a'));
      var tw2 = Math.min(1.1, w * 0.16);
      for (var it2 = 0; it2 < 12; it2++) { var q2 = P(-tw2 + (it2 % 4) * tw2 * 0.66, idp * 0.45 - 0.35 + Math.floor(it2 / 4) * 0.35, 0); box(goodsG, q2[0], q2[1], fz + 0.8, fz + 0.95 + rr() * 0.18, 0.2, 0.2, rr(), GC[it2 % 4]); }
      var rgc = GC[(si + 2) % 4]; goodsG.q(P(-w * 0.3, 0.8, fz + 0.02), P(w * 0.3, 0.8, fz + 0.02), P(w * 0.3, idp * 0.32, fz + 0.02), P(-w * 0.3, idp * 0.32, fz + 0.02), mul(rgc, 0.85));
      if (key === 'ma' || key === 'in') { for (var rg = 0; rg < 3; rg++) { var rq = P(-iw + 0.02, idp * 0.25 + rg * idp * 0.22, 0); goodsG.q2([rq[0], rq[1], fz + 0.6], [rq[0] + vx * 1.2, rq[1] + vy * 1.2, fz + 0.6], [rq[0] + vx * 1.2, rq[1] + vy * 1.2, fz + 2.8], [rq[0], rq[1], fz + 2.8], GC[rg]); } }
      // 天井の明かり(国のランプ)
      for (var lp = 0; lp < 3; lp++) { var lq = P(-w * 0.25 + lp * w * 0.25, idp * 0.5, 0); cyl(lampG, lq[0], lq[1], cz - 0.9, cz - 0.4, 0.25, 0.32, 6, GC[(lp + 1) % 4], true); }
      // 歩く: 中
      var rec = { x: sp.x0, y: sp.y0, ux: ux, uy: uy, vx: vx, vy: vy, w: w, d: d, dw: dw, z: fz, name: D['名前'] + ' ・ ' + D['売り物'][si % D['売り物'].length] + 'のお店',
        ct: { a0: -w * 0.275, a1: w * 0.275, b0: idp - 1.35, b1: idp - 0.65 }, tb: { a0: -Math.min(1.2, w * 0.175), a1: Math.min(1.2, w * 0.175), b0: idp * 0.45 - 0.6, b1: idp * 0.45 + 0.6 } };
      SHOPS.push(rec);
      var cx0 = Math.floor(sp.x0 / 20), cy0 = Math.floor(sp.y0 / 20);
      for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var kk = (cx0 + i) + ',' + (cy0 + j); (SHOPHASH[kk] = SHOPHASH[kk] || []).push(rec); }
    });
    Object.keys(WALLG).forEach(function (k) { WALLG[k].mesh(MATS[k], true); });
    var im = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffe0b0, emissiveIntensity: 0, side: THREE.DoubleSide }); H.glow(im, 0.5); im.userData.always = 0.22;
    inner.mesh(im, false); goodsG.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), false, S.detail);
    var lm = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffd9a0, emissiveIntensity: 0.4 }); H.glow(lm, 1.4); lm.userData.always = 0.5;
    lampG.mesh(lm, false, S.detail);
  }

  // ---------- 屋根つきの通り ----------
  function buildCovered(DIST, DK) {
    var vault = new G(), glass = new G(), ribs = new G(), lamps = new G();
    K.lanes.forEach(function (ln) {
      if (!ln.cov) return;
      var key = DK[ln.d], p = ln.p, n = p.length, rr = mulberry(n * 7 + Math.round(p[0][0]));
      var zs = 5.3, isUK = key === 'uk';
      var cl = key === 'tr' ? col('#efe6d4') : (key === 'ma' ? col('#b88a5a') : col('#3a4a44'));
      for (var i = 2; i < n - 3; i += 2) {
        var a = p[i], b = p[Math.min(n - 3, i + 2)];
        var La = Math.hypot(p[i + 1][0] - a[0], p[i + 1][1] - a[1]) || 1, nax = -(p[i + 1][1] - a[1]) / La, nay = (p[i + 1][0] - a[0]) / La;
        var j2 = Math.min(n - 2, i + 2), Lb = Math.hypot(p[j2 + 1][0] - b[0], p[j2 + 1][1] - b[1]) || 1, nbx = -(p[j2 + 1][1] - b[1]) / Lb, nby = (p[j2 + 1][0] - b[0]) / Lb;
        var wa = a[2] / 2 + 0.5, wb = b[2] / 2 + 0.5, za = hT(a[0], a[1]) + zs, zb = hT(b[0], b[1]) + zs, ra = a[2] * 0.32, rb = b[2] * 0.32;
        var SEG = 6;
        for (var k = 0; k < SEG; k++) {
          var t0 = k / SEG, t1 = (k + 1) / SEG;
          var Q = function (x, y, nx, ny, w, z, r, t) { var s = (t * 2 - 1); return [x + nx * w * s, y + ny * w * s, z + r * Math.sqrt(Math.max(0, 1 - s * s))]; };
          var A0 = Q(a[0], a[1], nax, nay, wa, za, ra, t0), A1 = Q(a[0], a[1], nax, nay, wa, za, ra, t1), B0 = Q(b[0], b[1], nbx, nby, wb, zb, rb, t0), B1 = Q(b[0], b[1], nbx, nby, wb, zb, rb, t1);
          var tgt = isUK ? glass : vault, shade = 0.9 + 0.1 * Math.sin(t0 * 3.1);
          if (key === 'tr' && (i % 8 === 0) && k === 2) { tgt = glass; }
          tgt.q(A1, B1, B0, A0, mul(cl, shade));
          if (!isUK) vault.q(A0, B0, B1, A1, mul(cl, 0.62));
        }
        if (i % 4 === 0) {        // アーチの骨
          var rc = isUK ? col('#2a3a34') : (key === 'tr' ? col('#c8644a') : col('#6a4a2a'));
          for (var k2 = 0; k2 < 8; k2++) {
            var s0 = k2 / 8 * 2 - 1, s1 = (k2 + 1) / 8 * 2 - 1;
            var R0 = [a[0] + nax * wa * s0, a[1] + nay * wa * s0, za + ra * Math.sqrt(1 - s0 * s0) - 0.02], R1 = [a[0] + nax * wa * s1, a[1] + nay * wa * s1, za + ra * Math.sqrt(1 - s1 * s1) - 0.02];
            ribs.q2(R0, R1, [R1[0], R1[1], R1[2] - 0.35], [R0[0], R0[1], R0[2] - 0.35], rc);
          }
          // 吊りランプ
          if (!isUK || i % 8 === 0) { var lz = za + ra - 1.4; cyl(lamps, a[0], a[1], lz, lz + 0.5, 0.2, 0.3, 6, key === 'tr' ? [col('#2f6f9f'), col('#b5442f'), col('#d9b347'), col('#3a8a7a')][i % 4] : col('#e2b33c'), true); }
        }
      }
    });
    vault.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    var gm = new THREE.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: 0.32, side: THREE.DoubleSide, depthWrite: false }); glass.mesh(gm, false);
    ribs.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), false);
    var lm = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc070, emissiveIntensity: 0 }); H.glow(lm, 1.6); lm.userData.always = 0.35;
    lamps.mesh(lm, false, S.detail);
  }

  // ---------- 吊り飾り・アーチ・道の段・屋台の島・行き止まり ----------
  function addObst(x, y, r, rect) { var k = Math.floor(x / 10) + ',' + Math.floor(y / 10); var o = rect ? { x: x, y: y, rect: rect } : { x: x, y: y, r: r }; [-1, 0, 1].forEach(function (i) { [-1, 0, 1].forEach(function (j) { var kk = (Math.floor(x / 10) + i) + ',' + (Math.floor(y / 10) + j); (OBST[kk] = OBST[kk] || []).push(o); }); }); }
  function buildDeco(DIST, DK) {
    var flags = new G(), lant = new G(), arch = new G(), stone = new G(), signG = new G(), PT = [];
    var SG = S._sign;
    // 路地の上に渡すもの: 国ごと(メキシコ=切り紙の旗・インド=花かざり・北欧/オランダ/イギリス=電球のひも・日本=ちょうちん・モロッコ/タイ=ランプ)
    S.over = [];
    function nearArch(x, y) { for (var q = 0; q < K.arches.length; q++) if (Math.hypot(x - K.arches[q][0], y - K.arches[q][1]) < 7) return true; return false; }
    K.lanes.forEach(function (ln, li) {
      var key = DK[ln.d], p = ln.p, n = p.length;
      var every = ln.cov ? 999 : ({ mx: 6, 'in': 9, jp: 8, ma: 10, th: 9, no: 12, nl: 14, uk: 14, tr: 11 }[key] || 12);
      for (var i = 3; i < n - 3; i++) {
        var a = p[i], b = p[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, hw = a[2] / 2 + 0.2, z0 = hT(a[0], a[1]);
        if (i % 5 === 0) S.over.push([Math.round((a[0] + nx * hw) * 100) / 100, Math.round((a[1] + ny * hw) * 100) / 100, Math.round((a[0] - nx * hw) * 100) / 100, Math.round((a[1] - ny * hw) * 100) / 100, Math.round((z0 + 5.4) * 100) / 100]);
        if (i % every !== 0) continue;
        if (nearArch(a[0], a[1])) continue;     // 2026-12-14 ノブさん「看板の字が読めない」: 門・アーチの名前の板の前後 7m には 吊り飾りを渡さない
        var zA = z0 + 5.0 + ((i * 7) % 3) * 0.25, sag = 0.7;
        var m = Math.max(4, Math.round(hw * 2 / 0.55));
        for (var k = 0; k <= m; k++) {
          var t = k / m, x = a[0] + nx * hw * (1 - 2 * t), y = a[1] + ny * hw * (1 - 2 * t), z = zA - sag * 4 * t * (1 - t);
          if (key === 'mx') {
            if (k === m) break;
            var c1 = ['#e2342f', '#f2c12e', '#2f8f4a', '#2f5fbf', '#e86aa0', '#ff8f2e'][(k + i) % 6], t2 = (k + 0.9) / m, x2 = a[0] + nx * hw * (1 - 2 * t2), y2 = a[1] + ny * hw * (1 - 2 * t2), z2 = zA - sag * 4 * t2 * (1 - t2);
            flags.q2([x, y, z], [x2, y2, z2], [x2, y2, z2 - 0.5], [x, y, z - 0.55], col(c1));
          } else if (key === 'in') PT.push([x, y, z, k % 2 ? '#f2a12b' : '#ffd23a', 0.22], [x, y, z - 0.25, '#f2a12b', 0.18]);
          else if (key === 'jp' && (k % 3 === 1)) { var cc = col(k % 4 === 1 ? '#f2efe6' : '#e8402e'); cyl(lant, x, y, z - 0.8, z - 0.5, 0.15, 0.24, 8, cc, false); cyl(lant, x, y, z - 0.5, z - 0.2, 0.24, 0.15, 8, cc, true); cyl(flags, x, y, z - 0.86, z - 0.8, 0.13, 0.13, 6, col('#1a1a1a'), false); }
          else if ((key === 'ma' || key === 'th' || key === 'tr') && (k % 3 === 1)) { var lc = key === 'th' ? col(['#e8402e', '#e2b33c', '#f26aa0'][k % 3]) : (key === 'tr' ? col(['#2f6f9f', '#b5442f', '#3a8a7a'][k % 3]) : col('#d9a840')); cyl(lant, x, y, z - 0.7, z - 0.3, 0.22, 0.12, 6, lc, true); cyl(lant, x, y, z - 1.0, z - 0.7, 0.05, 0.22, 6, lc, false); }
          else if (key === 'no' || key === 'nl' || key === 'uk') PT.push([x, y, z, '#ffe6b0', 0.1, 1]);
        }
      }
    });
    // 国ざかいのアーチ・市場の門
    K.arches.forEach(function (ar) {
      var x = ar[0], y = ar[1], ang = ar[2], w = ar[3] + 1.0, key = DK[ar[4]], gate = ar[5] === 1, z0 = hT(x, y);
      var nx = -Math.sin(ang), ny = Math.cos(ang), D = DIST[ar[4]], c1 = col(D['かざりの色'][0]), c2 = col(D['壁の色'][0]);
      var hh = gate ? 6.2 : 5.4, pw = 0.8;
      [-1, 1].forEach(function (sg) { var px = x + nx * (w / 2 + pw / 2) * sg, py = y + ny * (w / 2 + pw / 2) * sg; box(arch, px, py, z0 - 1, z0 + hh, pw, pw, ang, mix(c2, [1, 1, 1], 0.2)); box(arch, px, py, z0 + hh, z0 + hh + 0.3, pw + 0.3, pw + 0.3, ang, c1); addObst(px, py, pw * 0.75); });
      // アーチ(国の形)
      var segN = 10, rise = key === 'jp' || key === 'no' || key === 'nl' || key === 'uk' ? 0.25 : w * 0.4;
      for (var k = 0; k < segN; k++) {
        var s0 = k / segN * 2 - 1, s1 = (k + 1) / segN * 2 - 1;
        var h0 = key === 'ma' ? rise * Math.pow(Math.max(0, 1 - s0 * s0), 0.6) : rise * Math.sqrt(Math.max(0, 1 - s0 * s0)), h1 = key === 'ma' ? rise * Math.pow(Math.max(0, 1 - s1 * s1), 0.6) : rise * Math.sqrt(Math.max(0, 1 - s1 * s1));
        if (key === 'in' || key === 'tr') { h0 = rise * (1 - Math.abs(s0)) * 1.1; h1 = rise * (1 - Math.abs(s1)) * 1.1; }
        var A = [x + nx * (w / 2 + pw) * s0, y + ny * (w / 2 + pw) * s0], B = [x + nx * (w / 2 + pw) * s1, y + ny * (w / 2 + pw) * s1];
        var dx = Math.cos(ang) * 0.4, dy = Math.sin(ang) * 0.4;
        arch.q([A[0] - dx, A[1] - dy, z0 + hh + 0.3 + h0], [B[0] - dx, B[1] - dy, z0 + hh + 0.3 + h1], [B[0] - dx, B[1] - dy, z0 + hh + 0.3 + h1 + 0.6], [A[0] - dx, A[1] - dy, z0 + hh + 0.3 + h0 + 0.6], c1);
        arch.q([B[0] + dx, B[1] + dy, z0 + hh + 0.3 + h1], [A[0] + dx, A[1] + dy, z0 + hh + 0.3 + h0], [A[0] + dx, A[1] + dy, z0 + hh + 0.3 + h0 + 0.6], [B[0] + dx, B[1] + dy, z0 + hh + 0.3 + h1 + 0.6], c1);
        arch.q([A[0] - dx, A[1] - dy, z0 + hh + 0.9 + h0], [B[0] - dx, B[1] - dy, z0 + hh + 0.9 + h1], [B[0] + dx, B[1] + dy, z0 + hh + 0.9 + h1], [A[0] + dx, A[1] + dy, z0 + hh + 0.9 + h0], mul(c1, 0.85));
      }
      if (key === 'jp') { var bw2 = w + pw * 2 + 1.4; box(arch, x, y, z0 + hh + 0.9, z0 + hh + 1.25, bw2, 0.6, ang + Math.PI / 2, col('#2a2a2a')); }
      // 名前の板(両面)
      var si = gate ? SG.idx.market : SG.idx.district[ar[4]], scx = (si % 4) / 4, scy = Math.floor(si / 4) / 16, sw = Math.min(w + 0.6, 5.2), sz0 = z0 + hh - 1.15, sz1 = sz0 + sw * 0.25;
      [-1, 1].forEach(function (sg) {
        var dx = Math.cos(ang) * 0.45 * sg, dy = Math.sin(ang) * 0.45 * sg, A2 = [x + dx - nx * sw / 2 * sg, y + dy - ny * sw / 2 * sg], B2 = [x + dx + nx * sw / 2 * sg, y + dy + ny * sw / 2 * sg];
        signG.quad([A2[0], A2[1], sz0], [B2[0], B2[1], sz0], [B2[0], B2[1], sz1], [A2[0], A2[1], sz1], [scx + 0.002, 1 - scy - 1 / 16 + 0.002], [scx + 0.248, 1 - scy - 1 / 16 + 0.002], [scx + 0.248, 1 - scy - 0.002], [scx + 0.002, 1 - scy - 0.002], [1, 1, 1]);
      });
      box(arch, x, y, sz0 - 0.08, sz1 + 0.08, sw + 0.16, 0.5, ang + Math.PI / 2, col('#3a2a1e'));
    });
    // 道しるべ: 分かれ道に 時計塔と 噴水の広場の向き(迷いっぱなしに ならないように)
    var FP = null; K.plazas.forEach(function (p) { if (p.kind === 'fountain') FP = p.c; });
    var nPost = 0; S.posts = [];
    K.nodes.forEach(function (nd, ni) {
      if (nd[3] < 3) return;
      if (K.plazas.some(function (p) { return Math.hypot(nd[0] - p.c[0], nd[1] - p.c[1]) < p.r + 3; })) return;
      var r1 = nd[2] / 2 + 0.9, best = null;
      for (var k = 0; k < 24; k++) { var a = k / 24 * Math.PI * 2 + ni, px = nd[0] + Math.cos(a) * r1, py = nd[1] + Math.sin(a) * r1;
        if (cell(px, py) === 255 && cell(nd[0] + Math.cos(a) * (r1 + 1.0), nd[1] + Math.sin(a) * (r1 + 1.0)) !== 255) { best = [px, py]; break; } }
      if (!best) return;
      var x = best[0], y = best[1], z = hT(x, y);
      box(stone, x, y, z - 0.3, z + 3.0, 0.16, 0.16, 0.4, col('#3a2a1e')); cyl(stone, x, y, z + 3.0, z + 3.25, 0.13, 0.03, 4, col('#d9b347'), true);
      [[HUB, SG.idx.tokei, 2.45], [FP, SG.idx.funsui, 1.95]].forEach(function (tq) {
        var T = tq[0]; if (!T || Math.hypot(T[0] - x, T[1] - y) < 25) return;
        var dx = T[0] - x, dy = T[1] - y, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L, c0 = [x + ux * 0.78, y + uy * 0.78], z0 = z + tq[2], z1 = z0 + 0.36;
        var A = [c0[0] - ux * 0.72, c0[1] - uy * 0.72], B = [c0[0] + ux * 0.72, c0[1] + uy * 0.72];
        function UVc(i, flip) { var cx2 = (i % 4) / 4, cy2 = Math.floor(i / 4) / 16, u0 = cx2 + 0.002, u1 = cx2 + 0.248, v0 = 1 - cy2 - 1 / 16 + 0.002, v1 = 1 - cy2 - 0.002; return [[u0, v0], [u1, v0], [u1, v1], [u0, v1]]; }
        var U1 = UVc(tq[1][0]), U2 = UVc(tq[1][1]);
        signG.quad([A[0], A[1], z0], [B[0], B[1], z0], [B[0], B[1], z1], [A[0], A[1], z1], U1[0], U1[1], U1[2], U1[3], [1, 1, 1]);
        signG.quad([B[0], B[1], z0], [A[0], A[1], z0], [A[0], A[1], z1], [B[0], B[1], z1], U2[0], U2[1], U2[2], U2[3], [1, 1, 1]);
      });
      addObst(x, y, 0.3); nPost++; S.posts.push([Math.round(x * 100) / 100, Math.round(y * 100) / 100]);
    });
    S.nPost = nPost;
    // 道の段(のぼって おりる)
    K.humps.forEach(function (hp) {
      var x = hp[0], y = hp[1], ang = hp[2], w = hp[3] + 1.6, z0 = hT(x, y), D = DIST[hp[4]], sc = mix(col(D['道の色']), [1, 1, 1], 0.15);
      box(stone, x, y, z0 - 0.3, z0 + 0.3, 4.2, w, ang, sc, { topCol: mul(sc, 1.05) });
      box(stone, x, y, z0 + 0.3, z0 + 0.6, 2.2, w, ang, mul(sc, 0.97), { topCol: mul(sc, 1.08) });
      HUMPS.push({ x: x, y: y, c: Math.cos(ang), s: Math.sin(ang), w: hp[3] / 2 + 0.8 });
    });
    // 屋台の島
    K.kiosks.forEach(function (kq) {
      var x = kq[0], y = kq[1], L = Math.max(3, kq[2]), Wd = Math.max(2, kq[3]), rot = kq[4], z0 = hT(x, y), D = DIST[kq[5]], c1 = col(D['かざりの色'][0]);
      box(stone, x, y, z0 - 0.5, z0 + 0.9, L, Wd, rot, col('#8a6a4a'));
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { var px = x + Math.cos(rot) * q[0] * L / 2 - Math.sin(rot) * q[1] * Wd / 2, py = y + Math.sin(rot) * q[0] * L / 2 + Math.cos(rot) * q[1] * Wd / 2; box(stone, px, py, z0, z0 + 2.6, 0.12, 0.12, 0, col('#5a4330')); });
      gable(flags, x, y, z0 + 2.6, L, Wd, 1.0, Math.cos(rot), Math.sin(rot), 'u', c1, c1, 0.3);
      for (var it = 0; it < 8; it++) { box(stone, x + Math.cos(rot) * (it - 3.5) * L / 9, y + Math.sin(rot) * (it - 3.5) * L / 9, z0 + 0.9, z0 + 1.2, L / 10, Wd * 0.6, rot, col(D['かざりの色'][it % D['かざりの色'].length])); }
    });
    // 行き止まり: 壁の泉(タイル)と ベンチ
    K.dead.forEach(function (d) {
      var x = d[0] + d[2] * 2.6, y = d[1] + d[3] * 2.6, ang = Math.atan2(d[3], d[2]) + Math.PI / 2, z0 = hT(x, y), D = DIST[d[4]], c1 = col(D['かざりの色'][0]);
      box(stone, x, y, z0 - 0.3, z0 + 0.6, 2.4, 0.9, ang, col('#d8d0c0'), { topCol: col('#3f8fb0') });
      box(stone, x + d[2] * 0.4, y + d[3] * 0.4, z0, z0 + 2.4, 1.6, 0.25, ang, c1);
      addObst(x, y, 1.4);
    });
    flags.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), false, S.detail);
    var lm = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffb860, emissiveIntensity: 0 }); H.glow(lm, 1.5); lm.userData.always = 0.06;
    lant.mesh(lm, false, S.detail);
    arch.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    stone.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    var sm = new THREE.MeshLambertMaterial({ map: SG.c, emissive: 0xffffff, emissiveMap: SG.c, emissiveIntensity: 0 }); H.glow(sm, 0.45);
    signG.mesh(sm, false);
    S._pts = PT;
  }

  // ---------- 広場(噴水・段の上の広場・ふつうの広場) ----------
  function buildPlazas(DIST, DK) {
    var g = new G(), water = new G(), fall = new G();
    K.plazas.forEach(function (p) {
      var cx = p.c[0], cy = p.c[1], z0 = hT(cx, cy), D = DIST[p.d], sc = mix(col(D['道の色']), [1, 1, 1], 0.2);
      if (p.kind === 'terrace') {
        var top = z0 + p.h, outl = p.pts;
        // 段(外から 5 段)
        for (var st = 4; st >= 0; st--) {
          var sc2 = st === 0 ? 1.0 : 1 + st * 0.6 / p.r, zt = top - st * p.h / 5, zb = z0 - 1.2;
          var cl = mul(sc, st % 2 ? 0.92 : 1.0);
          for (var i = 0; i < outl.length; i++) {
            var a = outl[i], b = outl[(i + 1) % outl.length];
            var A = [cx + (a[0] - cx) * (st === 0 ? 1 : (p.r + st * 0.6) / p.r), cy + (a[1] - cy) * (st === 0 ? 1 : (p.r + st * 0.6) / p.r)], B = [cx + (b[0] - cx) * (st === 0 ? 1 : (p.r + st * 0.6) / p.r), cy + (b[1] - cy) * (st === 0 ? 1 : (p.r + st * 0.6) / p.r)];
            g.q([B[0], B[1], zb], [A[0], A[1], zb], [A[0], A[1], zt], [B[0], B[1], zt], mul(cl, 0.85));
            g.tri([cx, cy, zt], [A[0], A[1], zt], [B[0], B[1], zt], Z2, Z2, Z2, cl);
          }
        }
        TERR.push({ x: cx, y: cy, r: p.r, top: top, z0: z0, h: p.h });
        // まん中に 大きな鉢と木(木は buildTrees)
        cyl(g, cx, cy, top, top + 0.8, 1.6, 1.9, 12, col('#b8643a'), true); addObst(cx, cy, 2.1);
      } else if (p.kind === 'fountain') {
        // 噴水: 丸い水盤(2段)・まん中の柱・上の皿・水
        cyl(g, cx, cy, z0 - 0.3, z0 + 0.7, 4.4, 4.4, 28, col('#e6dccb'), false); cyl(g, cx, cy, z0 + 0.7, z0 + 0.85, 4.6, 4.6, 28, col('#f2ebdc'), true);
        cyl(water, cx, cy, z0 + 0.55, z0 + 0.6, 4.2, 4.2, 28, col('#3f8fb0'), true);
        cyl(g, cx, cy, z0 + 0.6, z0 + 2.4, 0.5, 0.35, 10, col('#e6dccb'), false); cyl(g, cx, cy, z0 + 2.4, z0 + 2.7, 1.8, 1.4, 16, col('#e6dccb'), true);
        cyl(water, cx, cy, z0 + 2.7, z0 + 2.75, 1.65, 1.65, 16, col('#4fa0c0'), true);
        cyl(g, cx, cy, z0 + 2.7, z0 + 3.7, 0.25, 0.18, 8, col('#e6dccb'), false); cyl(g, cx, cy, z0 + 3.7, z0 + 3.9, 0.8, 0.6, 12, col('#e6dccb'), true);
        cyl(fall, cx, cy, z0 + 0.62, z0 + 2.7, 1.95, 1.66, 20, col('#cfeaf2'), false); cyl(fall, cx, cy, z0 + 2.7, z0 + 3.95, 0.62, 0.2, 10, col('#e0f4f8'), false);
        addObst(cx, cy, 4.9);
        // まわりのタイルの輪
        for (var t = 0; t < 48; t++) { var a2 = t / 48 * Math.PI * 2, a3 = (t + 1) / 48 * Math.PI * 2, tc = col(['#2f6f9f', '#f2efe6', '#e2b33c', '#f2efe6', '#b5442f', '#f2efe6'][t % 6]);
          g.q([cx + Math.cos(a2) * 5.4, cy + Math.sin(a2) * 5.4, hT(cx + Math.cos(a2) * 5.4, cy + Math.sin(a2) * 5.4) + 0.1], [cx + Math.cos(a2) * 6.4, cy + Math.sin(a2) * 6.4, hT(cx + Math.cos(a2) * 6.4, cy + Math.sin(a2) * 6.4) + 0.1], [cx + Math.cos(a3) * 6.4, cy + Math.sin(a3) * 6.4, hT(cx + Math.cos(a3) * 6.4, cy + Math.sin(a3) * 6.4) + 0.1], [cx + Math.cos(a3) * 5.4, cy + Math.sin(a3) * 5.4, hT(cx + Math.cos(a3) * 5.4, cy + Math.sin(a3) * 5.4) + 0.1], tc); }
      } else if (p.kind === 'normal') {
        // ふつうの広場: 井戸か 鉢
        cyl(g, cx, cy, z0 - 0.3, z0 + 0.8, 1.3, 1.3, 12, col('#d8cbb0'), true); cyl(g, cx, cy, z0 + 0.8, z0 + 0.86, 1.1, 1.1, 12, col('#3f6f80'), true);
        [-1, 1].forEach(function (sg) { box(g, cx + sg * 1.0, cy, z0 + 0.8, z0 + 2.6, 0.18, 0.18, 0, col('#5a4330')); });
        box(g, cx, cy, z0 + 2.6, z0 + 2.8, 2.4, 0.3, 0, col('#5a4330')); hipRoof(g, cx, cy, z0 + 2.8);
        addObst(cx, cy, 1.6);
      }
      // ベンチ
      for (var bn = 0; bn < 3; bn++) {
        var ba = bn / 3 * Math.PI * 2 + p.r, br = p.r * 0.72, bx = cx + Math.cos(ba) * br, by = cy + Math.sin(ba) * br, bz = p.kind === 'terrace' ? z0 + p.h : hT(bx, by);
        if (!walkCell(bx, by)) continue;
        box(g, bx, by, bz + 0.42, bz + 0.5, 1.8, 0.5, ba + Math.PI / 2, col('#7a5236')); box(g, bx, by, bz, bz + 0.42, 1.5, 0.3, ba + Math.PI / 2, col('#4a3a2e'));
        addObst(bx, by, 0, { c: Math.cos(ba + Math.PI / 2), s: Math.sin(ba + Math.PI / 2), hw: 1.0, hd: 0.4 });
      }
    });
    g.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    var wm = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: 0xffffff, transparent: true, opacity: 0.85 }); water.mesh(wm, false);
    var fm = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0xffffff, transparent: true, opacity: 0.38, side: THREE.DoubleSide, depthWrite: false }); var fmesh = fall.mesh(fm, false);
    if (fmesh && fm.map === null) { TICKS.push(function (dt, tt) { fm.opacity = 0.32 + 0.08 * Math.sin(tt * 7.0); }); }
  }
  function hipRoof(g, cx, cy, z) { hip(g, cx, cy, z, 2.6, 1.6, 0.9, 1, 0, col('#b8643a'), 0.2); }

  // ---------- 目印(時計塔・国ごとの広場の目印) ----------
  function buildLandmarks(DIST, DK) {
    var g = new G(), gold = new G(), glowG = new G(), clockG = new G(), roofG = new G();
    // 時計塔(時計塔の広場のまん中)
    var X = HUB[0], Y = HUB[1], z0 = hT(X, Y), st = col('#e8dcc4'), st2 = col('#d4c4a4'), br = col('#b8644a');
    box(g, X, Y, z0 - 1, z0 + 1.2, 8.2, 8.2, 0.3, st2);
    box(g, X, Y, z0 + 1.2, z0 + 20, 5.6, 5.6, 0.3, st, { sh: 0.9 });
    for (var b = 0; b < 5; b++) box(g, X, Y, z0 + 4 + b * 4, z0 + 4.35 + b * 4, 6.0, 6.0, 0.3, b % 2 ? br : st2);
    box(g, X, Y, z0 + 20, z0 + 25.5, 6.4, 6.4, 0.3, st2, { sh: 0.9 });
    var c = Math.cos(0.3), s = Math.sin(0.3);
    for (var sd = 0; sd < 4; sd++) {        // 時計の顔
      var a = 0.3 + sd * Math.PI / 2, nx = Math.cos(a - Math.PI / 2), ny = Math.sin(a - Math.PI / 2), ux = Math.cos(a), uy = Math.sin(a), cx = X + nx * 3.22, cy = Y + ny * 3.22, R = 2.3, zc = z0 + 22.7;
      clockG.quad([cx - ux * R, cy - uy * R, zc - R], [cx + ux * R, cy + uy * R, zc - R], [cx + ux * R, cy + uy * R, zc + R], [cx - ux * R, cy - uy * R, zc + R], [0, 0], [1, 0], [1, 1], [0, 1], [1, 1, 1]);
    }
    box(g, X, Y, z0 + 25.5, z0 + 26.2, 7.2, 7.2, 0.3, st2);
    [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { box(g, X + (q[0] * c - q[1] * s) * 2.6, Y + (q[0] * s + q[1] * c) * 2.6, z0 + 26.2, z0 + 30.2, 0.8, 0.8, 0.3, st); });
    box(g, X, Y, z0 + 30.2, z0 + 30.9, 6.6, 6.6, 0.3, st2);
    cyl(glowG, X, Y, z0 + 26.6, z0 + 29.4, 1.2, 1.0, 8, col('#e2b33c'), true);
    // とがり屋根(銅の緑)
    var tp = z0 + 30.9;
    for (var k = 0; k < 4; k++) { var a0 = 0.3 + k * Math.PI / 2 + Math.PI / 4, a1 = a0 + Math.PI / 2, r0 = 4.6; roofG.tri([X + Math.cos(a0) * r0, Y + Math.sin(a0) * r0, tp], [X + Math.cos(a1) * r0, Y + Math.sin(a1) * r0, tp], [X, Y, tp + 9], Z2, Z2, Z2, k % 2 ? col('#4f8f7a') : col('#5fa08a')); }
    cyl(gold, X, Y, tp + 8.6, tp + 11.5, 0.12, 0.04, 6, col('#e2b33c'), true); cyl(gold, X, Y, tp + 9.6, tp + 10.1, 0.35, 0.35, 8, col('#e2b33c'), true);
    S.clock = { x: X, y: Y, z: z0 + 22.7, hands: [] };
    // 時計の針(本当の時刻で動く)
    for (sd = 0; sd < 4; sd++) {
      var a2 = 0.3 + sd * Math.PI / 2, nx2 = Math.cos(a2 - Math.PI / 2), ny2 = Math.sin(a2 - Math.PI / 2);
      ['h', 'm'].forEach(function (kind) {
        var L = kind === 'h' ? 1.3 : 1.95, wdt = kind === 'h' ? 0.16 : 0.1;
        var geo = new THREE.BoxGeometry(wdt, L, 0.06); geo.translate(0, L / 2 - 0.15, 0);
        var m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0x1a1a1a }));
        var hold = new THREE.Object3D(); hold.position.set(X + nx2 * 3.3, z0 + 22.7, -(Y + ny2 * 3.3)); hold.rotation.y = Math.atan2(nx2, -ny2); hold.add(m); H.scene.add(hold);
        S.clock.hands.push({ m: m, kind: kind });
      });
    }
    addObst(X, Y, 4.6);
    // 国ごとの目印
    K.plazas.forEach(function (p) {
      var cx = p.c[0], cy = p.c[1], z = hT(cx, cy), D = DIST[p.d], c1 = col(D['かざりの色'][0]), c2 = col(D['かざりの色'][1] || D['かざりの色'][0]);
      if (p.kind === 'dome') {            // トルコ: 8本柱の 丸屋根の東屋
        var R = Math.min(6.5, p.r * 0.62);
        for (var i = 0; i < 8; i++) { var aa = i / 8 * Math.PI * 2, px = cx + Math.cos(aa) * R, py = cy + Math.sin(aa) * R; cyl(g, px, py, z - 0.5, z + 4.6, 0.32, 0.32, 8, col('#efe6d4'), false); addObst(px, py, 0.5); }
        for (i = 0; i < 8; i++) { var a3 = i / 8 * Math.PI * 2, a4 = (i + 1) / 8 * Math.PI * 2; for (var q = 0; q < 6; q++) { var t0 = q / 6, t1 = (q + 1) / 6, h0 = Math.sin(t0 * Math.PI) * 1.4, h1 = Math.sin(t1 * Math.PI) * 1.4;
          var A = [cx + Math.cos(a3) * R * (1 - t0) + Math.cos(a4) * R * t0, cy + Math.sin(a3) * R * (1 - t0) + Math.sin(a4) * R * t0], B = [cx + Math.cos(a3) * R * (1 - t1) + Math.cos(a4) * R * t1, cy + Math.sin(a3) * R * (1 - t1) + Math.sin(a4) * R * t1];
          g.q2([A[0], A[1], z + 4.6 + h0], [B[0], B[1], z + 4.6 + h1], [B[0], B[1], z + 6.6], [A[0], A[1], z + 6.6], (q + i) % 2 ? col('#c8644a') : col('#efe6d4')); } }
        cyl(g, cx, cy, z + 6.6, z + 8.0, R + 0.3, R, 16, col('#efe6d4'), false);
        dome(roofG, cx, cy, z + 8.0, R, R * 0.8, 16, 5, col('#7e8a94'), col('#8a96a0'));
        cyl(gold, cx, cy, z + 8 + R * 0.8, z + 10.8 + R * 0.8, 0.12, 0.03, 6, col('#d9b347'), true);
        cyl(glowG, cx, cy, z + 4.2, z + 5.0, 0.6, 0.8, 8, col('#3a8ad0'), true);
      } else if (p.kind === 'windmill') { // オランダ: 風車(羽が回る)
        var wx = cx, wy = cy; cyl(g, wx, wy, z - 0.5, z + 21, 3.4, 2.1, 8, col('#5a3a2e'), false); box(g, wx, wy, z + 4.5, z + 4.8, 8, 8, 0, col('#e8e0d0'));
        hip(roofG, wx, wy, z + 21, 4.4, 4.4, 3.2, 1, 0, col('#3a3a3a'), 0.1);
        var sail = new G(); for (var bl = 0; bl < 4; bl++) { var ba = bl * Math.PI / 2; var dx = Math.cos(ba), dy = Math.sin(ba);
          sail.q2([0.0, 0, 0], [dx * 11.5, 0, dy * 11.5], [dx * 11.5 - dy * 1.9, 0, dy * 11.5 + dx * 1.9], [dx * 1.0 - dy * 1.9, 0, dy * 1.0 + dx * 1.9], col('#f2efe6'));
          sail.q2([-dy * 0.15, 0, dx * 0.15], [dx * 11.8 - dy * 0.15, 0, dy * 11.8 + dx * 0.15], [dx * 11.8 + dy * 0.15, 0, dy * 11.8 - dx * 0.15], [dy * 0.15, 0, -dx * 0.15], col('#4a3a2e')); }
        var sm = sail.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), true);
        var hold = new THREE.Object3D(); var yaw = Math.atan2(HUB[1] - wy, HUB[0] - wx); hold.position.set(wx + Math.cos(yaw) * 3.2, z + 20.2, -(wy + Math.sin(yaw) * 3.2)); hold.rotation.y = Math.atan2(Math.cos(yaw), -Math.sin(yaw));
        H.scene.remove(sm); sm.position.set(0, 0, 0); hold.add(sm); H.scene.add(hold);
        TICKS.push(function (dt) { sm.rotation.z += dt * 0.5; });
        addObst(wx, wy, 3.4);
      } else if (p.kind === 'yagura') {   // 日本: 火の見やぐら
        var Rr = 2.0; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q2) { var px = cx + q2[0] * Rr, py = cy + q2[1] * Rr; box(g, px, py, z - 0.5, z + 14, 0.3, 0.3, 0, col('#4a3426')); addObst(px, py, 0.45);
          box(g, (px + cx) / 2 + q2[0] * 0.4, (py + cy) / 2, z + 5, z + 5.2, 0.15, Rr * 2, 0, col('#4a3426')); });
        for (var lv = 1; lv < 4; lv++) box(g, cx, cy, z + lv * 3.6, z + lv * 3.6 + 0.2, Rr * 2 + 0.4, Rr * 2 + 0.4, 0, col('#5a4330'), { top: false });
        box(g, cx, cy, z + 14, z + 14.3, 5.2, 5.2, 0, col('#5a4330'));
        hip(roofG, cx, cy, z + 16.3, 5.4, 5.4, 1.8, 1, 0, col('#4a4e56'), 0.4);
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q3) { box(g, cx + q3[0] * 2.4, cy + q3[1] * 2.4, z + 14.3, z + 16.3, 0.18, 0.18, 0, col('#4a3426')); });
        cyl(gold, cx, cy, z + 15.0, z + 15.9, 0.35, 0.45, 8, col('#b8902a'), true);
        cyl(glowG, cx, cy, z + 14.3, z + 14.9, 0.25, 0.25, 6, col('#e8402e'), true);
      } else if (p.kind === 'sala') {     // タイ: 金の屋根の東屋
        var Ws = Math.min(7, p.r * 0.8);
        [[-1, -1], [1, -1], [1, 1], [-1, 1], [0, -1], [0, 1]].forEach(function (q4) { var px = cx + q4[0] * Ws / 2, py = cy + q4[1] * Ws * 0.35; cyl(g, px, py, z - 0.4, z + 3.6, 0.22, 0.22, 6, col('#f2efe6'), false); addObst(px, py, 0.4); });
        box(g, cx, cy, z - 0.4, z + 0.35, Ws + 0.8, Ws * 0.7 + 0.8, 0, col('#e8e0d0'));
        gable(roofG, cx, cy, z + 3.6, Ws, Ws * 0.7, 3.0, 1, 0, 'u', col('#b8342a'), col('#e2b33c'), 0.8);
        gable(roofG, cx, cy, z + 5.2, Ws * 0.6, Ws * 0.45, 2.6, 1, 0, 'u', col('#c84a2e'), col('#e2b33c'), 0.5);
        [-1, 1].forEach(function (sg) { cyl(gold, cx + sg * (Ws * 0.3 + 0.5), cy, z + 7.6, z + 9.4, 0.2, 0.03, 4, col('#e2b33c'), true); });
      } else if (p.kind === 'kiosko') {   // メキシコ: 八角の あずまや(音楽の台)
        var Rk = Math.min(5.5, p.r * 0.6);
        cyl(g, cx, cy, z - 0.4, z + 0.9, Rk + 0.4, Rk + 0.4, 8, col('#f2e6d0'), true);
        for (i = 0; i < 8; i++) { var ak = i / 8 * Math.PI * 2; cyl(g, cx + Math.cos(ak) * Rk, cy + Math.sin(ak) * Rk, z + 0.9, z + 4.4, 0.13, 0.13, 6, col(['#2f8f4a', '#f2efe6', '#e2342f'][i % 3]), false); }
        cyl(roofG, cx, cy, z + 4.4, z + 6.6, Rk + 0.6, 0.3, 8, col('#2f8f4a'), true);
        cyl(gold, cx, cy, z + 6.6, z + 7.6, 0.25, 0.1, 6, col('#e2b33c'), true);
        addObst(cx, cy, Rk + 0.6);
      } else if (p.kind === 'chhatri') {  // インド: 丸屋根の東屋
        var Rc = Math.min(4.5, p.r * 0.55);
        box(g, cx, cy, z - 0.4, z + 1.0, Rc * 2 + 1, Rc * 2 + 1, 0, col('#e8b8a0'));
        [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q5) { box(g, cx + q5[0] * Rc, cy + q5[1] * Rc, z + 1, z + 4.5, 0.55, 0.55, 0, col('#f0d0b8')); });
        box(g, cx, cy, z + 4.5, z + 5.1, Rc * 2 + 1.2, Rc * 2 + 1.2, 0, col('#e8b8a0'));
        dome(roofG, cx, cy, z + 5.1, Rc * 0.95, Rc * 1.1, 12, 5, col('#f6e6d6'));
        cyl(gold, cx, cy, z + 5.1 + Rc * 1.1, z + 6.8 + Rc * 1.1, 0.15, 0.03, 6, col('#d9b347'), true);
        addObst(cx, cy, Rc + 1.0);
      } else if (p.kind === 'lantern') {  // モロッコ: タイルの泉と 大きな真ちゅうのランプ
        box(g, cx, cy, z - 0.4, z + 0.8, 3.6, 3.6, 0.4, col('#2f8f9a'), { topCol: col('#3f8fb0') });
        box(g, cx, cy, z + 0.8, z + 5.2, 0.3, 0.3, 0.4, col('#3a2a1e'));
        cyl(glowG, cx, cy, z + 5.2, z + 6.6, 0.4, 0.95, 8, col('#e2b33c'), false); cyl(glowG, cx, cy, z + 6.6, z + 7.4, 0.95, 0.2, 8, col('#e2b33c'), true);
        addObst(cx, cy, 2.6);
      } else if (p.kind === 'maypole') {  // 北欧: 夏至祭のポール
        cyl(g, cx, cy, z - 0.5, z + 11, 0.25, 0.2, 8, col('#f2efe6'), false); box(g, cx, cy, z + 7.5, z + 7.8, 4.2, 0.3, 0, col('#f2efe6'));
        [-1, 1].forEach(function (sg) { var tq = new THREE.Mesh(new THREE.TorusGeometry(0.9, 0.22, 6, 14), new THREE.MeshLambertMaterial({ color: 0x3f7f3a })); tq.position.set(cx + sg * 1.9, z + 6.7, -cy); H.scene.add(tq); S.tri += 168; });
        var tq2 = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.25, 6, 16), new THREE.MeshLambertMaterial({ color: 0x3f7f3a })); tq2.position.set(cx, z + 9.5, -cy); tq2.rotation.x = Math.PI / 2; H.scene.add(tq2);
        for (i = 0; i < 6; i++) { var ar = i / 6 * Math.PI * 2; g.q2([cx, cy, z + 10.5], [cx + Math.cos(ar) * 0.2, cy + Math.sin(ar) * 0.2, z + 10.5], [cx + Math.cos(ar) * 3.8, cy + Math.sin(ar) * 3.8, z + 3.0], [cx + Math.cos(ar) * 3.6, cy + Math.sin(ar) * 3.6, z + 3.0], col(['#2f5f8f', '#e2b33c', '#a8322a'][i % 3])); }
        addObst(cx, cy, 0.6);
      } else if (p.kind === 'clockpost') { // イギリス: 柱の時計と 赤い電話ボックス
        cyl(g, cx, cy, z - 0.3, z + 4.2, 0.14, 0.14, 6, col('#1f3a2a'), false); cyl(g, cx, cy, z, z + 0.6, 0.35, 0.3, 8, col('#1f3a2a'), true);
        box(clockG, cx, cy, z + 4.2, z + 5.2, 1.0, 1.0, 0, [1, 1, 1]);
        box(g, cx + 3, cy + 1, z - 0.2, z + 2.6, 1.0, 1.0, 0, col('#c8202a')); box(g, cx + 3, cy + 1, z + 2.6, z + 2.9, 1.15, 1.15, 0, col('#c8202a'));
        addObst(cx, cy, 0.5); addObst(cx + 3, cy + 1, 0.9);
      }
    });
    g.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    roofG.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    gold.mesh(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: 0x886622 }), false);
    var gm = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc870, emissiveIntensity: 0 }); H.glow(gm, 1.4); gm.userData.always = 0.1; glowG.mesh(gm, false);
    var cm = new THREE.MeshLambertMaterial({ map: clockTex(false), emissive: 0xffffff, emissiveMap: clockTex(true), emissiveIntensity: 0 }); H.glow(cm, 0.8); clockG.mesh(cm, false);
  }

  // ---------- 国の木と草花 ----------
  function buildTrees(DIST, DK) {
    var g = new G();
    var NAMES = {};
    function trunk(x, y, z, h, r, cl) { cyl(g, x, y, z - 0.3, z + h, r, r * 0.7, 5, cl || col('#6a4a30'), false); }
    var ROUND = true;
    function blob(x, y, z, r, h, cl, n) { // 丸い葉(ROUND = 2段の輪で まるく / そうでなければ 1段で軽く)
      var top = [x, y, z + h], bot = [x, y, z - h * 0.35], k = n || 6, P = [], Q = [], ph = x * 0.37 + y * 0.11;
      if (ROUND && k >= 5) {
        k = Math.max(k, 7);
        for (var i = 0; i < k; i++) { var a = i / k * Math.PI * 2 + ph, w = 1 + 0.12 * Math.sin(a * 3 + x); P.push([x + Math.cos(a) * r * w, y + Math.sin(a) * r * w, z + h * 0.15]); Q.push([x + Math.cos(a + Math.PI / k) * r * 0.72, y + Math.sin(a + Math.PI / k) * r * 0.72, z + h * 0.62]); }
        for (i = 0; i < k; i++) { var A = P[i], B = P[(i + 1) % k], C = Q[i], D2 = Q[(i + 1) % k];
          g.tri(A, B, C, Z2, Z2, Z2, cl); g.tri(B, D2, C, Z2, Z2, Z2, mul(cl, 1.06)); g.tri(C, D2, top, Z2, Z2, Z2, mul(cl, 1.12)); g.tri(B, A, bot, Z2, Z2, Z2, mul(cl, 0.75)); }
        return;
      }
      for (i = 0; i < k; i++) { var a2 = i / k * Math.PI * 2 + ph; P.push([x + Math.cos(a2) * r, y + Math.sin(a2) * r, z + h * 0.25]); }
      for (i = 0; i < k; i++) { var A2 = P[i], B2 = P[(i + 1) % k]; g.tri(A2, B2, top, Z2, Z2, Z2, cl); g.tri(B2, A2, bot, Z2, Z2, Z2, mul(cl, 0.78)); }
    }
    function cone(x, y, z, r, h, cl, n) { cyl(g, x, y, z, z + h, r, 0.02, n || 6, cl, false); }
    function palm(x, y, z, h, s) {
      var lean = 0.06 * h, tx = x + lean * Math.cos(s * 9), ty = y + lean * Math.sin(s * 9);
      for (var k = 0; k < 4; k++) { var t0 = k / 4, t1 = (k + 1) / 4; cyl(g, x + (tx - x) * t0, y + (ty - y) * t0, z + h * t0, z + h * t1, 0.28 - t0 * 0.08, 0.28 - t1 * 0.08, 5, col('#8a6a48'), false); }
      for (var f = 0; f < 7; f++) { var a = f / 7 * Math.PI * 2 + s * 3, L = 3.2, cx = tx + Math.cos(a) * L, cy = ty + Math.sin(a) * L;
        g.q2([tx, ty, z + h], [tx + Math.cos(a + 0.5) * 0.7, ty + Math.sin(a + 0.5) * 0.7, z + h + 0.3], [cx, cy, z + h - 1.3], [tx + Math.cos(a - 0.5) * 0.7, ty + Math.sin(a - 0.5) * 0.7, z + h + 0.3], col(f % 2 ? '#3f7a3a' : '#4f8a3f')); }
    }
    function flowers(x, y, z, r, cols) { box(g, x, y, z - 0.2, z + 0.45, r * 2, r * 2, x, col('#8a6a4a')); for (var i = 0; i < 7; i++) { var a = i * 2.4, rr = r * 0.6 * ((i % 3) / 3 + 0.3); blob(x + Math.cos(a) * rr, y + Math.sin(a) * rr, z + 0.6, 0.32, 0.3, col(cols[i % cols.length]), 4); } }
    var LSEG = {};
    K.lanes.forEach(function (ln) { var p = ln.p; for (var i = 1; i < p.length; i++) { var a = p[i - 1], b = p[i], k = Math.floor((a[0] + b[0]) / 20) + ',' + Math.floor((a[1] + b[1]) / 20); (LSEG[k] = LSEG[k] || []).push([a[0], a[1], b[0], b[1], Math.min(a[2], b[2]) / 2]); } });
    function onLaneMid(x, y) {      // 路地の中心線から (道幅の半分 - 0.9m) より内がわ = 歩く人の通り道
      var gx = Math.floor(x / 10), gy = Math.floor(y / 10);
      for (var i = -2; i <= 2; i++) for (var j = -2; j <= 2; j++) { var L = LSEG[Math.floor((gx + i) / 1) + ',' + Math.floor((gy + j) / 1)]; if (!L) continue;
        for (var k = 0; k < L.length; k++) { var q = L[k], vx = q[2] - q[0], vy = q[3] - q[1], l2 = vx * vx + vy * vy || 1, t = Math.max(0, Math.min(1, ((x - q[0]) * vx + (y - q[1]) * vy) / l2)); if (Math.hypot(q[0] + vx * t - x, q[1] + vy * t - y) < Math.max(0.9, q[4] - 0.9)) return true; } }
      return false;
    }
    K.trees.forEach(function (t, ti) {
      var x = t[0], y = t[1], D = DIST[t[3]], nm = D['木'][t[2] % D['木'].length], s = t[4], z = hT(x, y), court = t[5] === 1;
      if (!court && onLaneMid(x, y)) { S.treeSkip = (S.treeSkip || 0) + 1; return; }   // 2026-12-14 ノブさん「少しでも止まるような形にしちゃダメ」: 路地のまん中の木は 植えない
      ROUND = !court;
      if (!court) { var tr = terraceAt(x, y); if (tr) z = tr.top; }
      NAMES[nm] = (NAMES[nm] || 0) + 1;
      if (nm === 'ナツメヤシ' || nm === 'ヤシ') palm(x, y, z, 7 * s, ti);
      else if (nm === 'オレンジ') { trunk(x, y, z, 1.6 * s, 0.14); blob(x, y, z + 2.4 * s, 1.6 * s, 1.4 * s, col('#2f6a2f')); for (var o = 0; o < 4; o++) blob(x + Math.cos(o * 1.7) * 1.2, y + Math.sin(o * 1.7) * 1.2, z + 2.6 * s, 0.18, 0.16, col('#f2902e'), 4); }
      else if (nm === 'ブーゲンビリア') { blob(x, y, z + 0.9, 1.6 * s, 1.4 * s, col('#d63a8a')); blob(x + 0.6, y, z + 1.6, 1.0 * s, 0.9, col('#3f7a3a'), 5); }
      else if (nm === '糸杉') { trunk(x, y, z, 0.8, 0.15); cyl(g, x, y, z + 0.6, z + 9 * s, 0.9 * s, 0.05, 7, col('#2a4a2e'), false); }
      else if (nm === 'プラタナス' || nm === 'ボダイジュ') { trunk(x, y, z, 3.2 * s, 0.25, col('#9a8a70')); blob(x, y, z + 5.2 * s, 3.2 * s, 2.6 * s, col('#4f7f3a'), 7); }
      else if (nm === 'ベンガルボダイジュ') { trunk(x, y, z, 3.0 * s, 0.6, col('#7a6a5a')); blob(x, y, z + 5 * s, 4.6 * s, 2.4 * s, col('#2f5a2e'), 8); }
      else if (nm === 'マリーゴールド') flowers(x, y, z, 1.2, ['#f2a12b', '#f6c42e', '#e2702e']);
      else if (nm === 'プルメリア') { trunk(x, y, z, 1.8 * s, 0.16); blob(x, y, z + 2.8 * s, 1.8 * s, 1.2 * s, col('#4f8a3f')); for (var pf = 0; pf < 5; pf++) blob(x + Math.cos(pf * 1.3) * 1.3, y + Math.sin(pf * 1.3) * 1.3, z + 3.3 * s, 0.25, 0.2, col(pf % 2 ? '#fff4f0' : '#f6a0c0'), 4); }
      else if (nm === 'バナナ') { trunk(x, y, z, 2.6 * s, 0.22, col('#6a8a3a')); for (var bf = 0; bf < 5; bf++) { var a2 = bf * 1.25; g.q2([x, y, z + 2.6 * s], [x + Math.cos(a2 + 0.3) * 0.6, y + Math.sin(a2 + 0.3) * 0.6, z + 2.9 * s], [x + Math.cos(a2) * 2.6, y + Math.sin(a2) * 2.6, z + 2.3 * s], [x + Math.cos(a2 - 0.3) * 0.6, y + Math.sin(a2 - 0.3) * 0.6, z + 2.9 * s], col('#5f9a3a')); } }
      else if (nm === 'サボテン') { var hs = 3.6 * s; cyl(g, x, y, z - 0.2, z + hs, 0.35, 0.3, 6, col('#3f7a4a'), true); cyl(g, x + 0.55, y, z + hs * 0.35, z + hs * 0.7, 0.2, 0.18, 5, col('#3f7a4a'), true); cyl(g, x - 0.5, y + 0.1, z + hs * 0.45, z + hs * 0.8, 0.2, 0.18, 5, col('#3f7a4a'), true); box(g, x + 0.3, y, z + hs * 0.33, z + hs * 0.4, 0.6, 0.3, 0, col('#3f7a4a')); }
      else if (nm === 'リュウゼツラン') { for (var ag = 0; ag < 7; ag++) { var a3 = ag * 0.9; g.q2([x + Math.cos(a3 + 1.5) * 0.15, y + Math.sin(a3 + 1.5) * 0.15, z], [x + Math.cos(a3 - 1.5) * 0.15, y + Math.sin(a3 - 1.5) * 0.15, z], [x + Math.cos(a3) * 1.3, y + Math.sin(a3) * 1.3, z + 1.3], [x + Math.cos(a3) * 1.25, y + Math.sin(a3) * 1.25, z + 1.35], col('#6a9a8a')); } }
      else if (nm === 'チューリップ') flowers(x, y, z, 1.4, ['#e2342f', '#f2c12e', '#e86aa0', '#f6f2ea', '#8a3aa0']);
      else if (nm === '白樺') { trunk(x, y, z, 4.5 * s, 0.16, col('#f2efe6')); blob(x, y, z + 5.4 * s, 1.7 * s, 2.4 * s, col('#8ab85a'), 6); }
      else if (nm === 'トウヒ') { trunk(x, y, z, 0.8, 0.2); cone(x, y, z + 0.6, 2.2 * s, 7.5 * s, col('#22452e'), 7); }
      else if (nm === '桜') { trunk(x, y, z, 2.0 * s, 0.22, col('#5a4038')); blob(x, y, z + 3.2 * s, 2.8 * s, 1.8 * s, col('#f6b8cc'), 7); blob(x + 0.8, y - 0.4, z + 3.8 * s, 1.6 * s, 1.0 * s, col('#fbd0dc'), 5); }
      else if (nm === '松') { trunk(x, y, z, 3.0 * s, 0.22, col('#5a4a3a')); blob(x + 0.6, y, z + 3.4 * s, 2.0 * s, 0.6, col('#2f5a3a'), 6); blob(x - 0.7, y + 0.4, z + 2.6 * s, 1.6 * s, 0.5, col('#2f5a3a'), 6); }
      else if (nm === '竹') { for (var bb = 0; bb < 6; bb++) { var bx = x + Math.cos(bb * 2.1) * 0.6, by = y + Math.sin(bb * 2.1) * 0.6; cyl(g, bx, by, z - 0.2, z + 6 * s, 0.07, 0.06, 4, col('#7aa04a'), false); blob(bx, by, z + 5.6 * s, 0.8, 1.0, col('#6a9a3a'), 4); } }
      else if (nm === 'バラ') { blob(x, y, z + 0.6, 1.0, 0.8, col('#3f6a3a'), 5); for (var rs = 0; rs < 5; rs++) blob(x + Math.cos(rs * 1.3) * 0.7, y + Math.sin(rs * 1.3) * 0.7, z + 1.1, 0.2, 0.18, col(rs % 2 ? '#d6304a' : '#f2a0b8'), 4); }
      else if (nm === 'トピアリー') { box(g, x, y, z - 0.2, z + 0.5, 1.0, 1.0, 0, col('#8a6a4a')); blob(x, y, z + 1.3, 0.8, 0.8, col('#3f7a3a'), 6); blob(x, y, z + 2.5, 0.55, 0.55, col('#3f7a3a'), 6); }
      else { trunk(x, y, z, 2.5 * s, 0.2); blob(x, y, z + 3.8 * s, 2.2 * s, 1.8 * s, col('#4f7f3a')); }
      if (!court && walkCell(x, y)) addObst(x, y, nm === 'ベンガルボダイジュ' ? 0.9 : (nm === 'マリーゴールド' || nm === 'チューリップ' ? 1.5 : 0.6));
    });
    g.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), true);
    S.treeNames = NAMES;
  }

  // ---------- 夜の灯り(点)・花かざり(点) ----------
  function buildLights(DIST, DK) {
    var PT = S._pts || [], pos = [], cl = [], sz = [], pos2 = [], cl2 = [], sz2 = [];
    PT.forEach(function (q) { var c = col(q[3]); if (q[5]) { pos2.push(q[0], q[2], -q[1]); cl2.push(c[0], c[1], c[2]); sz2.push(q[4]); } else { pos.push(q[0], q[2], -q[1]); cl.push(c[0], c[1], c[2]); sz.push(q[4]); } });
    // ショーウィンドウの前の あたたかい光(夜)・ランプの光
    function pts(P, C, Z, additive) {
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('aCol', new THREE.Float32BufferAttribute(C, 3)); g.setAttribute('aSize', new THREE.Float32BufferAttribute(Z, 1));
      var m = new THREE.ShaderMaterial({ uniforms: { uScale: { value: 600 }, uOn: { value: additive ? 0 : 1 }, uT: { value: 0 } },
        vertexShader: 'attribute vec3 aCol; attribute float aSize; uniform float uScale, uOn, uT; varying vec3 vC; varying float vA; void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; float d = max(-mv.z, 1.0); float px = aSize*2.0*uScale/d; gl_PointSize = clamp(px, 1.5, 40.0); vC = aCol*(0.85+0.15*sin(uT*2.0+position.x*3.0)); vA = uOn*clamp(px/2.5, 0.3, 1.0); }',
        fragmentShader: additive ? 'varying vec3 vC; varying float vA; void main(){ vec2 q = gl_PointCoord-0.5; float r = length(q); if (r > 0.5) discard; float core = smoothstep(0.5, 0.0, r); gl_FragColor = vec4(vC*core*1.3, core*vA); }'
          : 'varying vec3 vC; varying float vA; void main(){ vec2 q = gl_PointCoord-0.5; float r = length(q); if (r > 0.5) discard; gl_FragColor = vec4(vC*(1.0-r*0.6), 1.0); }',
        transparent: !!additive, depthWrite: !additive, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, fog: false });
      var p = new THREE.Points(g, m); p.frustumCulled = false; S.detail.add(p); return p;
    }
    if (pos.length) S.garland = pts(pos, cl, sz, false);
    if (pos2.length) { S.strings = pts(pos2, cl2, sz2, true); S.strings.visible = false; }
    S.ptsCount = (pos.length + pos2.length) / 3;
  }

  // ================= 歩く =================
  function cell(x, y) {
    var i = Math.round((x - BB.x0) / BB.r), j = Math.round((y - BB.y0) / BB.r);
    if (i < 0 || j < 0 || i >= BB.nx || j >= BB.ny) return 0;
    return WPX.a[j * WPX.w + i];
  }
  function walkCell(x, y) { return !BB || cell(x, y) === 255; }
  function terraceAt(x, y) { for (var i = 0; i < TERR.length; i++) { var t = TERR[i]; if (Math.hypot(x - t.x, y - t.y) < t.r + 2.4) return t; } return null; }
  function shopAt(x, y) {
    var L = SHOPHASH[Math.floor(x / 20) + ',' + Math.floor(y / 20)]; if (!L) return null;
    for (var i = 0; i < L.length; i++) { var r = L[i], dx = x - r.x, dy = y - r.y, a = dx * r.ux + dy * r.uy, b = dx * r.vx + dy * r.vy; if (Math.abs(a) < r.w / 2 + 0.3 && b > -1.2 && b < r.d + 0.3) return { r: r, a: a, b: b }; }
    return null;
  }
  function obstAt(x, y) {
    var L = OBST[Math.floor(x / 10) + ',' + Math.floor(y / 10)]; if (!L) return false;
    for (var i = 0; i < L.length; i++) { var o = L[i];
      if (o.rect) { var dx = x - o.x, dy = y - o.y, a = dx * o.rect.c + dy * o.rect.s, b = -dx * o.rect.s + dy * o.rect.c; if (Math.abs(a) < o.rect.hw && Math.abs(b) < o.rect.hd) return true; }
      else if ((x - o.x) * (x - o.x) + (y - o.y) * (y - o.y) < o.r * o.r) return true; }
    return false;
  }
  function walk(x, y, gg) {
    if (!S.ok || x < BB.x0 || y < BB.y0 || x > BB.x1 || y > BB.y1) return null;
    var s = shopAt(x, y);
    if (s) {
      var r = s.r;
      if (s.b > 0.3 && s.b < r.d - 0.4 && Math.abs(s.a) < r.w / 2 - 0.55) {          // お店の中
        if (s.a > r.ct.a0 - 0.3 && s.a < r.ct.a1 + 0.3 && s.b > r.ct.b0 - 0.3 && s.b < r.ct.b1 + 0.3) return false;
        if (s.a > r.tb.a0 - 0.3 && s.a < r.tb.a1 + 0.3 && s.b > r.tb.b0 - 0.3 && s.b < r.tb.b1 + 0.3) return false;
        if (Math.abs(s.a) > r.w / 2 - 1.2 && s.b > r.d * 0.15 && s.b < r.d * 0.85) return false;   // 左右の棚
        return true;
      }
      if (Math.abs(s.a) < r.dw / 2 - 0.3 && s.b <= 0.3) return true;                    // 戸口と その前
      if (s.b > -0.25 && s.b < r.d + 0.3) return false;                                 // 壁
    }
    var v = cell(x, y);
    if (v === 0) { if (Math.hypot(x - HUB[0], y - HUB[1]) < 30 && obstAt(x, y)) return false; return null; }
    if (v !== 255) return false;
    if (obstAt(x, y)) return false;
    return true;
  }
  function ground(x, y, gg) {
    if (!S.ok || x < BB.x0 || y < BB.y0 || x > BB.x1 || y > BB.y1) return null;
    var s = shopAt(x, y);
    if (s && Math.abs(s.a) < s.r.w / 2 && s.b > -0.4 && s.b < s.r.d) return s.r.z;
    var t = terraceAt(x, y);
    if (t) {
      var d = Math.hypot(x - t.x, y - t.y);
      if (d < t.r) return t.top;
      var k = Math.min(4, Math.floor((d - t.r) / 0.6)), fr = 1 - (k + 1) / 5, hh = hT(x, y);
      return Math.max(hh, hh + (t.top - hh) * fr);
    }
    for (var i = 0; i < HUMPS.length; i++) {
      var hp = HUMPS[i], dx = x - hp.x, dy = y - hp.y; if (Math.abs(dx) > 8 || Math.abs(dy) > 8) continue;
      var a = dx * hp.c + dy * hp.s, b = -dx * hp.s + dy * hp.c;
      if (Math.abs(b) < hp.w && Math.abs(a) < 2.1) return hT(x, y) + (Math.abs(a) < 1.1 ? 0.6 : 0.3);
    }
    return null;
  }

  // ================= 夜・毎コマ =================
  function applyNight(n) {
    NIGHT = n;
    if (S.strings) { S.strings.visible = n > 0.02; S.strings.material.uniforms.uOn.value = n; }
  }
  var inside = '', lodT = 0;
  function tick(dt, tt) {
    if (!S.ok) return;
    TICKS.forEach(function (f) { f(dt, tt); });
    var sc = H.renderer.domElement.height / (2 * Math.tan(H.camera.fov * Math.PI / 360));
    if (S.garland) { S.garland.material.uniforms.uScale.value = sc; S.garland.material.uniforms.uT.value = tt; }
    if (S.strings) { S.strings.material.uniforms.uScale.value = sc; S.strings.material.uniforms.uT.value = tt; }
    // 時計の針
    if (S.clock && (lodT & 15) === 0) {
      var d = new Date(), hh = (d.getHours() % 12 + d.getMinutes() / 60) / 12, mm = (d.getMinutes() + d.getSeconds() / 60) / 60;
      S.clock.hands.forEach(function (h) { h.m.rotation.z = -(h.kind === 'h' ? hh : mm) * Math.PI * 2; });
    }
    // 遠くからは 細かい物を出さない
    if ((++lodT % 10) === 0) {
      var cp = H.camera.position, cx = cp.x, cy = -cp.z, dx = Math.max(BB.x0 - cx, 0, cx - BB.x1), dy = Math.max(BB.y0 - cy, 0, cy - BB.y1), far = Math.hypot(dx, dy) > 220 || cp.y > 260;
      S.detail.visible = !far;
      var p = H.getPos ? H.getPos() : null;
      if (p && p.view === 'walk') {
        var s = shopAt(p.x, p.y), where = s && s.b > 0.5 ? s.r.name : '';
        if (where && where !== inside && H.hint) H.hint('🛍 ' + where);
        inside = where;
      }
    }
  }

  // ================= ほかの係が使う場所 =================
  function makeSpots() {
    S.spots = {
      doors: S.doors,          // [x, y, 地面の高さ, 正面の向き(three の yaw: その向きを見ると お店の前から路地を見る), 国の番号]
      over: S.over,            // [x1, y1, x2, y2, 高さ] 路地の上に ひもを渡せる所(5m ごと)
      plazas: K.plazas.map(function (p) { return [p.c[0], p.c[1], p.r, p.kind, p.kind === 'terrace' ? hT(p.c[0], p.c[1]) + p.h : hT(p.c[0], p.c[1])]; }),
      gates: K.gates.map(function (g) { return [g.x, g.y, g.name]; }),
      shops: SHOPS.map(function (r) { return [r.x, r.y, r.z, Math.atan2(r.vx, -r.vy), r.name]; }),
      clock: [HUB[0], HUB[1], hT(HUB[0], HUB[1])]
    };
  }

  // ================= 島に差しこむ =================
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: '世界の市場',
    build: function (host) { H = host; THREE = host.THREE; if (K && !built) buildAll(); },
    night: function (n) { applyNight(n); },
    tick: tick,
    walk: walk, ground: ground,
    noTree: function (x, y) { return !!BB && x > BB.x0 && y > BB.y0 && x < BB.x1 && y < BB.y1 && cell(x, y) > 0; },
    info: function () { return { ok: S.ok, tri: Math.round(S.tri), units: K ? K.units.length : 0, shops: SHOPS.length, ms: S.ms, signs: S.signs, pts: S.ptsCount, trees: K ? K.trees.length : 0 }; }
  });
  window.OBRA_ichiba = function () { return S; };
  S.walk = walk; S.ground = ground; S.shopsList = function () { return SHOPS; }; S.cell = function (x, y) { return cell(x, y); }; S.kei = function () { return K; };   // 確かめ用
})();
