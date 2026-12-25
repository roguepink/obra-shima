/* オブラ・エテルナ まつりの岬の 大きな杉の木(屋久杉のような木)と 広場・貝殻の弧の道・見晴らしの丘
   2026-11-30 ノブさん「大きなツリーを 屋久杉をイメージした感じに。それを少しクリスマスツリーっぽい形に直して、てっぺんを自然な形で
     上の方にかなり伸ばして、とにかく高さをすごく出してほしい。枝の作りを整えて、美しい感じに。何もない状態(飾りなし)でも 美しい形に。
     この木も この物語と一緒で、ずっと成長し続けられるような形に設計したい」
   (前の言葉)「世界でたった一つのものとして作り上げたい」「枝ぶりを ほんの少しいびつに、本物の木っぽく」「飾りは季節ごとに付けはずしできる別の部品」
   ・この部品 = ずっとあるもの:
       木(幹 = とても太い・こぶ・深いひだ・ねじれ・板のような根・うろ・こけ / 大枝 = 太く張り出して 先で持ち上がる / 葉の雲 = 枝の上にのる 杉の葉のかたまり
          / てっぺん = 細く長い 1本の芯 / 折れた枝のあと・葉のない 白い枯れ枝)
       植えこみ(低い石のふちと こけの盛り土。根のあいだを歩けて、うろに入れる)・広場(リスボン風の波もようの石だたみ)・灯り・ベンチ・岬への道の石だたみ
       貝殻の弧の道・見晴らしの丘(手すり・ベンチ・案内板)
   ・成長: 設計図の「成長」(植えた日・植えたときの高さ・1年に伸びる高さ…)と 今日の日付から、いまの高さ・幹の太さ・枝の段の数が決まる。
       枝は 段ごとに「その段だけの乱数」で作るので、育っても 下の段の形は変わらず、上に新しい段が足される。
       確かめ用: アドレスに ?ki_nen=5 で 5年後の姿。
   ・季節の飾り = 別の部品(kazari_xmas.js など)。こよみ sekkeizu/machi/kazari/kazari.json を見て、その季節だけ組み立てる。
     __obra の確かめ用: OBRA_tree().kazariSet('xmas' / 'なし') で その場で付けかえ。アドレスに ?kazari=なし でも外せる。
   ・飾りの部品に渡すもの(T): crownR(高さ)=木の外がわの半径 / P3(向き, きょり, 高さ)=場所 / cxy(高さ)=幹のまん中 / ANCH=葉の房の場所 / HANG=葉の雲のふち(飾りを下げる所)
       / LIMBS=大枝の道すじ / TIERS=段ごとの枝先 / trunkR(向き, 高さ)=幹の表面 / setSnow・setLeafGlow など
   数字は 設計図 sekkeizu/machi/tree.json(木と広場)・matsuri.json(岬・弧の道・見晴らしの丘)。
   座標: データは x=東・y=北。three.js では (x, 高さ, -y)。古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。 */
(function () {
  'use strict';
  var D = null, MT = null, KZ = null, H = null, THREE = null, built = false, TAU = Math.PI * 2;
  var S = { ok: false };            // 歩く判定などに使う数字
  var NIGHTFN = [], TICKS = [], NIGHT = 0, TRI = 0;

  function getJ(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  if (window.fetch) {
    Promise.all([getJ('tree.json'), getJ('matsuri.json'), getJ('kazari/kazari.json').catch(function () { return {}; })])
      .then(function (a) {
        D = a[0]; MT = a[1]; KZ = a[2]; KZ['飾りの設計図'] = {};
        var files = KZ['部品の設計図'] || {}, keys = Object.keys(files);
        return Promise.all(keys.map(function (k) { return getJ('kazari/' + files[k]).then(function (j) { KZ['飾りの設計図'][k] = j; }).catch(function (e) { console.error('飾りの設計図', k, e); }); }));
      })
      .then(function () { if (H && !built) buildAll(); })
      .catch(function (e) { console.error('ツリーの設計図', e); });
  }

  // ================= 小さな道具 =================
  function g(o, k, d) { return o && o[k] !== undefined && o[k] !== null ? o[k] : d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function col(h) { return new THREE.Color(h); }
  function V(x, y, h) { return new THREE.Vector3(x, h, -y); }      // データの位置 → three.js の位置
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, srgb, rep) {
    var t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace;
    if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.anisotropy = Math.min(8, H.renderer.capabilities.getMaxAnisotropy()); return t;
  }
  function radTex(stops) {
    var c = canvas(128, 128), x = c.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64);
    stops.forEach(function (s) { gr.addColorStop(s[0], s[1]); }); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); return tex(c, false);
  }

  // ---------- 形をまとめる(色つき・平らな面) ----------
  function Bld() { this.p = []; this.n = []; this.c = []; }
  var _m4 = null, _n3 = null, _v = null;
  Bld.prototype.add = function (geo, m, c) {     // geo を m で動かして、色 c で足す
    var gg = geo.index ? geo.toNonIndexed() : geo; if (!gg.attributes.normal) gg.computeVertexNormals();
    var P = gg.attributes.position, N = gg.attributes.normal; _n3.getNormalMatrix(m);
    for (var i = 0; i < P.count; i++) {
      _v.set(P.getX(i), P.getY(i), P.getZ(i)).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _v.set(N.getX(i), N.getY(i), N.getZ(i)).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(c.r, c.g, c.b);
    }
  };
  Bld.prototype.tri = function (a, b, c, k) {    // three.js の点3つ
    var e1 = new THREE.Vector3().subVectors(b, a), e2 = new THREE.Vector3().subVectors(c, a), n = e1.cross(e2).normalize();
    [a, b, c].forEach(function (q) { this.p.push(q.x, q.y, q.z); this.n.push(n.x, n.y, n.z); this.c.push(k.r, k.g, k.b); }, this);
  };
  Bld.prototype.mesh = function (mat, shadow) {
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    geo.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    geo.computeBoundingSphere();
    var m = new THREE.Mesh(geo, mat); m.castShadow = !!shadow; m.receiveShadow = true; (Bld.target || H.scene).add(m); TRI += this.p.length / 9; this.p = []; this.n = []; this.c = []; return m; // 2026-12-21 組み立ての材料は もう使わないので捨てる(スマホの記憶のため)
  };
  function M(pos, rx, ry, rz, sx, sy, sz, order) {   // 位置・回転・大きさ → 行列
    var o = new THREE.Object3D(); o.rotation.order = order || 'YXZ'; o.position.copy(pos); o.rotation.set(rx || 0, ry || 0, rz || 0);
    o.scale.set(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz); o.updateMatrix(); return o.matrix.clone();
  }

  // ================= 葉の房の絵(杉の葉: ふさふさした ひものような小枝が 扇に広がる) =================
  function sprayTextures(rnd) {
    var W = 512, Hh = 256, c = canvas(W, Hh), x = c.getContext('2d'), s = canvas(W, Hh), y = s.getContext('2d');
    var greens = ['#0f2d1a', '#143821', '#1a4728', '#22572f', '#2d6936', '#3d7e3f', '#58984b'];
    x.lineCap = 'round';
    function rope(x0, y0, ang, L, wd, dep) {      // 1本の小枝: しんの枝 → わかれる小枝 → 短い針の葉を たくさん
      var ux = Math.cos(ang), uy = Math.sin(ang), nd = Math.round(L * 1.0 + 16), i;
      x.strokeStyle = '#3b2f20'; x.lineWidth = Math.max(1.2, wd * 0.14); x.beginPath(); x.moveTo(x0, y0); x.lineTo(x0 + ux * L * 0.9, y0 + uy * L * 0.9); x.stroke();
      if (dep > 0) {
        var n = dep > 1 ? 12 : 5;
        for (i = 0; i < n; i++) {
          var t = 0.08 + (i + rnd() * 0.5) / n * 0.82, sd = i % 2 ? 1 : -1;
          rope(x0 + ux * L * t, y0 + uy * L * t, ang + sd * (0.48 + rnd() * 0.26), ((1 - t) * 0.36 + 0.09) * L * (0.85 + rnd() * 0.3), wd * 0.8, dep - 1);
        }
      }
      for (i = 0; i < nd; i++) {
        var t2 = Math.pow(rnd(), 0.8), px = x0 + ux * L * t2, py = y0 + uy * L * t2, sd2 = rnd() < 0.5 ? -1 : 1, a2 = ang + sd2 * (0.35 + rnd() * 0.55), len = wd * (0.8 + rnd() * 0.7) * (1 - 0.5 * t2 * t2);
        var k = Math.floor(clamp(rnd() * 3 + t2 * 3 + (dep === 0 ? 1.2 : 0), 0, 6.99));
        x.strokeStyle = greens[k]; x.lineWidth = 2 + rnd() * 2.4; x.beginPath(); x.moveTo(px, py);
        x.quadraticCurveTo(px + Math.cos(a2) * len * 0.6, py + Math.sin(a2) * len * 0.6, px + Math.cos(a2 - sd2 * 0.35) * len, py + Math.sin(a2 - sd2 * 0.35) * len); x.stroke();
        if (rnd() < 0.3) { y.fillStyle = 'rgba(255,255,255,' + (0.4 + rnd() * 0.6) + ')'; y.beginPath(); y.arc(px + rnd() * 8 - 4, py + rnd() * 8 - 4, 3 + rnd() * 7, 0, TAU); y.fill(); }
      }
    }
    rope(6, 128, 0, 500, 15, 2);
    // 雪の絵: 葉のあるところだけ
    y.globalCompositeOperation = 'destination-in'; y.drawImage(c, 0, 0);
    var tc = tex(c, true), ts = tex(s, false);
    return { color: tc, snow: ts };
  }

  // 葉の房の形: 長さ 1(+x)・幅 1(z)・まん中が少し盛り上がり、先が垂れる(三角形 4枚。数を多く並べられるよう 軽く)
  function sprayGeo() {
    var xs = [0, 0.5, 1], zs = [-0.5, 0.5], P = [], UV = [], UP = [], I = [];
    for (var i = 0; i < 3; i++) for (var k = 0; k < 2; k++) {
      var X = xs[i], Z = zs[k], arch = 0.1 * Math.sin(Math.PI * X), droop = -0.14 * (0.4 + X) - 0.1 * X * X;
      P.push(X, arch + droop, Z); UV.push(X, 0.5 - Z); UP.push(0.8);
    }
    for (i = 0; i < 2; i++) {
      var a = i * 2, b = i * 2 + 1, c = (i + 1) * 2, d = (i + 1) * 2 + 1;
      I.push(a, b, c, c, b, d);
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    geo.setAttribute('gUp', new THREE.Float32BufferAttribute(UP, 1));
    geo.setIndex(I); geo.computeVertexNormals();
    return geo;
  }

  // 葉の雲の下の 暗いかたまり(すき間から空が見えすぎないように。六角の まんじゅう形・三角形 12枚)
  function domeGeo() {
    var P = [0, 0.55, 0], I = [], i;
    for (i = 0; i < 6; i++) { var a = i / 6 * TAU; P.push(Math.cos(a), 0, Math.sin(a)); }
    P.push(0, -0.45, 0);
    for (i = 0; i < 6; i++) { var j = 1 + i, k = 1 + (i + 1) % 6; I.push(0, k, j, 7, j, k); }
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setIndex(I); geo.computeVertexNormals(); return geo;
  }

  // 杉の皮の絵(縦に細長く さける皮)。色の絵と、でこぼこの絵(明るい=高い)
  function barkTex(rnd) {
    var W = 512, Hh = 1024, c = canvas(W, Hh), x = c.getContext('2d'), b = canvas(W, Hh), y = b.getContext('2d'), i, k;
    x.fillStyle = '#a89684'; x.fillRect(0, 0, W, Hh); y.fillStyle = '#6a6a6a'; y.fillRect(0, 0, W, Hh);
    var cols = ['#7c6957', '#93806c', '#b8a691', '#6a5848', '#cbbda9', '#a08b76', '#857260'];
    x.lineCap = 'round'; y.lineCap = 'round';
    function strip(ctx, px, py, len, wdt, sway, ph) {     // ゆるく曲がる 縦の帯(はしで つながるように 4回描く)
      for (var ox = -W; ox <= 0; ox += W) for (var oy = -Hh; oy <= 0; oy += Hh) {
        ctx.beginPath(); ctx.moveTo(px + ox, py + oy);
        for (var d = 24; d <= len; d += 24) ctx.lineTo(px + ox + Math.sin(d * 0.021 + ph) * sway, py + oy + d);
        ctx.lineWidth = wdt; ctx.stroke();
      }
    }
    for (i = 0; i < 1500; i++) {
      var px = rnd() * W, py = rnd() * Hh, len = 70 + rnd() * 330, wd = 2 + rnd() * 9, sw = 2 + rnd() * 7, ph = rnd() * 6, g2 = Math.floor(70 + rnd() * 150);
      x.strokeStyle = cols[Math.floor(rnd() * cols.length)]; x.globalAlpha = 0.75; strip(x, px, py, len, wd, sw, ph);
      y.strokeStyle = 'rgb(' + g2 + ',' + g2 + ',' + g2 + ')'; y.globalAlpha = 0.8; strip(y, px, py, len, wd, sw, ph);
    }
    for (i = 0; i < 260; i++) {     // 深い さけ目
      px = rnd() * W; py = rnd() * Hh; len = 80 + rnd() * 420; wd = 1.2 + rnd() * 3.2; sw = 2 + rnd() * 8; ph = rnd() * 6;
      x.strokeStyle = '#30241b'; x.globalAlpha = 0.8; strip(x, px, py, len, wd, sw, ph);
      y.strokeStyle = '#000000'; y.globalAlpha = 0.95; strip(y, px, py, len, wd + 1, sw, ph);
    }
    x.globalAlpha = 0.5; y.globalAlpha = 0.5;
    for (i = 0; i < 500; i++) {     // 皮が はがれた 短い横のすじ
      px = rnd() * W; py = rnd() * Hh; k = 4 + rnd() * 12;
      x.strokeStyle = rnd() < 0.5 ? '#4a3a2c' : '#d6c9b6'; x.lineWidth = 1 + rnd(); x.beginPath(); x.moveTo(px, py); x.lineTo(px + k, py + rnd() * 3 - 1.5); x.stroke();
      y.strokeStyle = '#303030'; y.lineWidth = 1.5; y.beginPath(); y.moveTo(px, py); y.lineTo(px + k, py + 1); y.stroke();
    }
    x.globalAlpha = 1; y.globalAlpha = 1;
    return { map: tex(c, true, true), bump: tex(b, false, true) };
  }

  // 石だたみ(リスボン風: 白い石に 黒い石の波。ツリーを中心に 波の輪)
  function plazaTex(R, rnd, r0) {      // r0 = 植えこみのまわりの星が始まる半径(書かなければ 10.6)
    r0 = r0 || 10.6; var r1 = r0 + 2.6;
    var N = 1024, c = canvas(N, N), x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data;
    function hsh(a, b) { var s = Math.sin(a * 127.1 + b * 311.7) * 43758.5453; return s - Math.floor(s); }
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
      var X = (i / N * 2 - 1) * R, Y = (1 - j / N * 2) * R, r = Math.hypot(X, Y), th = Math.atan2(Y, X), o = (j * N + i) * 4;
      var cell = hsh(Math.floor(X * 9), Math.floor(Y * 9)), stone = 0.86 + cell * 0.14;   // 小さな石(約11cm)
      var gx = (X * 9) % 1, gy = (Y * 9) % 1; if (gx < 0) gx += 1; if (gy < 0) gy += 1;
      var joint = (gx < 0.1 || gy < 0.1) ? 0.86 : 1;
      var base = [236, 231, 220], dark = false, terra = false;
      if (r > r1 && r < 50.5) { var w = r + 1.15 * Math.sin(th * 14 + r * 0.05); dark = ((w / 3.4) % 1) < 0.3; }
      if (r >= r0 && r <= r1) {          // 植えこみのまわり: 8つのとがった星(羅針盤)
        var a8 = ((th / TAU * 8) % 1 + 1) % 1, tri = Math.abs(a8 - 0.5) * 2; dark = (r - r0) / 2.6 < 1 - tri; terra = !dark && r > r0 + 1.8;
      }
      if (r > 50.5 && r < 52.2) dark = true;
      if (r >= 52.2) { base = [214, 200, 178]; }
      if (dark) base = [52, 50, 52]; else if (terra) base = [176, 98, 66];
      var k = stone * joint;
      d[o] = base[0] * k; d[o + 1] = base[1] * k; d[o + 2] = base[2] * k; d[o + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    var t = tex(c, true); t.generateMipmaps = true; return t;
  }

  // 包み紙
  function giftTex(base, pat, rnd) {
    var c = canvas(256, 256), x = c.getContext('2d');
    x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    var light = 'rgba(255,240,200,0.85)';
    if (pat === 0) { x.fillStyle = light; for (var i = 0; i < 40; i++) { x.beginPath(); x.arc((i % 7) * 40 + (Math.floor(i / 7) % 2) * 20, Math.floor(i / 7) * 44 + 10, 6, 0, TAU); x.fill(); } }
    else if (pat === 1) { x.strokeStyle = light; x.lineWidth = 12; for (i = -256; i < 512; i += 46) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i + 256, 256); x.stroke(); } }
    else if (pat === 2) { x.fillStyle = light; for (i = 0; i < 24; i++) { var cx = (i % 5) * 56 + 20 + (Math.floor(i / 5) % 2) * 28, cy = Math.floor(i / 5) * 56 + 22; x.beginPath(); for (var k = 0; k < 10; k++) { var rr = k % 2 ? 6 : 14, a = k * Math.PI / 5 - Math.PI / 2; x.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.fill(); } }
    else { x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 18; for (i = 0; i < 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } x.strokeStyle = 'rgba(255,220,120,0.6)'; x.lineWidth = 3; for (i = 20; i < 256; i += 64) { x.beginPath(); x.moveTo(i, 0); x.lineTo(i, 256); x.stroke(); x.beginPath(); x.moveTo(0, i); x.lineTo(256, i); x.stroke(); } }
    return tex(c, true);
  }

  // 3D の星の形(とがった 5つの先・表と裏にふくらむ)
  function starGeo(R, r, dep, n) {
    n = n || 5; var P = [], i, F = [0, 0, dep], B = [0, 0, -dep];
    for (i = 0; i < n * 2; i++) { var rr = i % 2 ? r : R, a = Math.PI / 2 + i * Math.PI / n; P.push([Math.cos(a) * rr, Math.sin(a) * rr, 0]); }
    var pos = [];
    for (i = 0; i < n * 2; i++) { var a1 = P[i], b1 = P[(i + 1) % (n * 2)]; pos.push(F[0], F[1], F[2], a1[0], a1[1], a1[2], b1[0], b1[1], b1[2]); pos.push(B[0], B[1], B[2], b1[0], b1[1], b1[2], a1[0], a1[1], a1[2]); }
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.computeVertexNormals(); return geo;
  }

  // リボンの形(輪が2つ・結び目・たれる2本)。大きさ 1 ≒ 幅 1m
  function bowGeo() {        // 正面(+z)を向いた リボン: 輪2つ(内がわは少し暗く見える厚み)・結び目・たれ2本
    var B = new Bld(), w = new THREE.Color(1, 1, 1), dk = new THREE.Color(0.55, 0.5, 0.5), z = new THREE.Vector3();
    var ring = new THREE.TorusGeometry(0.2, 0.075, 5, 14), fill = new THREE.CircleGeometry(0.2, 12);
    [-1, 1].forEach(function (sd) {
      B.add(ring, M(new THREE.Vector3(sd * 0.27, 0.07, 0), 0, 0, sd * 0.32, 1.35, 0.85, 0.9), w);
      B.add(fill, M(new THREE.Vector3(sd * 0.27, 0.07, -0.03), 0, 0, sd * 0.32, 1.35, 0.85, 1), dk);
      B.add(new THREE.BoxGeometry(0.14, 0.62, 0.03), M(new THREE.Vector3(sd * 0.13, -0.33, 0.01), 0.12, 0, -sd * 0.3), w);
    });
    B.add(new THREE.IcosahedronGeometry(0.11, 1), M(new THREE.Vector3(0, 0.04, 0.04), 0, 0, 0, 1, 0.9, 0.8), w);
    var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(B.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(B.n, 3)); geo.setAttribute('color', new THREE.Float32BufferAttribute(B.c, 3));
    return geo;
  }

  // ================= 組み立て =================
  function buildAll() {
    built = true;
    try { build(); S.ok = true; } catch (e) { console.error('ツリー', e); }
  }

  // ---------- 管(枝・根)をまとめる: 道すじの点と太さ → 皮の絵つきの 丸い管 ----------
  function Tube() { this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; }
  Tube.prototype.add = function (pts, rads, sides, colFn, cap) {
    var N = pts.length, base = this.p.length / 3, Tg = new THREE.Vector3(), Nn = new THREE.Vector3(0, 1, 0), B = new THREE.Vector3(), d = new THREE.Vector3(), dist = 0, i, s, cc = new THREE.Color(), ur = Math.max(1, Math.round(rads[0] * 1.5));
    for (i = 0; i < N; i++) {
      Tg.subVectors(pts[Math.min(N - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      if (i === 0 && Math.abs(Tg.y) > 0.9) Nn.set(1, 0, 0);
      Nn.addScaledVector(Tg, -Nn.dot(Tg)).normalize(); B.crossVectors(Tg, Nn);
      if (i) dist += pts[i].distanceTo(pts[i - 1]);
      for (s = 0; s <= sides; s++) {
        var a = s / sides * TAU, ca = Math.cos(a), sa = Math.sin(a);
        d.set(Nn.x * ca + B.x * sa, Nn.y * ca + B.y * sa, Nn.z * ca + B.z * sa);
        this.p.push(pts[i].x + d.x * rads[i], pts[i].y + d.y * rads[i], pts[i].z + d.z * rads[i]); this.n.push(d.x, d.y, d.z);
        this.uv.push(s / sides * ur, dist / 10);
        colFn(cc, d, i / (N - 1)); this.c.push(cc.r, cc.g, cc.b);
      }
    }
    for (i = 0; i < N - 1; i++) for (s = 0; s < sides; s++) { var q = base + i * (sides + 1) + s; this.i.push(q, q + 1, q + sides + 1, q + 1, q + sides + 2, q + sides + 1); }
    if (cap) {       // 折れた先(ぎざぎざに とがらせて ふさぐ)
      var e = pts[N - 1], ci = this.p.length / 3, lb = base + (N - 1) * (sides + 1);
      this.p.push(e.x + Tg.x * rads[N - 1] * 1.4, e.y + Tg.y * rads[N - 1] * 1.4, e.z + Tg.z * rads[N - 1] * 1.4); this.n.push(Tg.x, Tg.y, Tg.z); this.uv.push(0.5, dist / 10 + 0.1);
      colFn(cc, Tg, 1); this.c.push(cc.r * 0.8, cc.g * 0.8, cc.b * 0.8);
      for (s = 0; s < sides; s++) this.i.push(lb + s, lb + s + 1, ci);
    }
  };
  Tube.prototype.mesh = function (mat) {
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2)); geo.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); geo.setIndex(this.i); geo.computeBoundingSphere();
    var m = new THREE.Mesh(geo, mat); m.castShadow = true; m.receiveShadow = true; H.scene.add(m); TRI += this.i.length / 3; this.p = []; this.n = []; this.uv = []; this.c = []; this.i = []; return m; // 2026-12-21 組み立ての材料は もう使わないので捨てる(スマホの記憶のため)
  };

  function build() {
    _m4 = new THREE.Matrix4(); _n3 = new THREE.Matrix3(); _v = new THREE.Vector3();
    var scene = H.scene, rnd = mulberry(78017), i, k;
    var CX = D['中心'][0], CY = D['中心'][1];
    function sstep(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
    function angd(a, b) { var d = (a - b) % TAU; if (d > Math.PI) d -= TAU; if (d < -Math.PI) d += TAU; return d; }

    // ---------- 成長: 今日の日付から いまの高さ・幹の太さ・枝の広がりが決まる ----------
    var GR = g(D, '成長', {}), nen = 0;
    try { nen = (Date.now() - new Date(g(GR, '植えた日', '2026-11-30') + 'T00:00:00').getTime()) / 31557600000; } catch (e0) {}
    if (!(nen > 0)) nen = 0;
    try { var qn = /[?&]ki_nen=([0-9.]+)/.exec(location.search); if (qn && isFinite(parseFloat(qn[1]))) nen += parseFloat(qn[1]); } catch (e1) {}   // 確かめ用: ?ki_nen=5 で 5年後の姿
    var HT = Math.min(g(GR, '高さの上限', 240), g(GR, '植えたときの高さ', 150) + g(GR, '1年に伸びる高さ', 2.4) * nen);
    var RT = Math.min(g(GR, '幹の太さの上限(半径)', 7), g(GR, '植えたときの幹の太さ(半径)', 6) + g(GR, '幹が1年に太る(半径)', 0.03) * nen);
    var RB = Math.min(g(GR, '枝の広がりの上限(半径)', 36), g(GR, '植えたときの枝の広がり(半径)', 30) + g(GR, '枝の広がりが1年に伸びる', 0.12) * nen);
    var HB = g(D, '一番下の枝の高さ', 22), WSP = g(D, '枝の段の間かく', 4.2), SEED = g(D, '種', 1130);
    var PL = g(D, '植えこみ', {}), PR = g(PL, '半径', 17.5), PH = g(PL, 'ふちの高さ', 0.45), MH = g(PL, '土の高さ', 1.4);
    var RP = g(D, '広場の半径', 54), RDP = MT['道']['点'], roadLen = Math.hypot(RDP[0][0] - CX, RDP[0][1] - CY), roadAz = Math.atan2(RDP[0][1] - CY, RDP[0][0] - CX);   // 岬への道(広場から 町のまん中への向き)
    // いびつさ: 幹が少し傾く・ゆれる・折れて伸びなおした所で ずれる・片側がよく茂る
    var IB = g(D, 'いびつさ', {}), LEAN = g(IB, 'かたむき(m)', 3), LEANA = g(IB, 'かたむきの向き(度)', 210) * Math.PI / 180, FULL = g(IB, '片側のしげり', 0.1), FULLA = g(IB, 'しげる向き(度)', 170) * Math.PI / 180, SWAY = g(IB, '幹のゆれ(m)', 1.1);
    var KINK = (IB['折れて伸びなおした所'] || []).filter(function (q) { return q['高さ'] < HT - 12; });
    function cxy(h) {      // 高さ h での 幹のまん中(育っても 同じ高さの所は 動かない)
      var hh = Math.max(0, h), kk = LEAN * Math.pow(hh / 150, 2), x = CX + Math.cos(LEANA) * kk, y = CY + Math.sin(LEANA) * kk, sw = SWAY * Math.min(1, hh / 70), j;
      x += sw * Math.sin(hh / 21 + 1.3); y += sw * Math.cos(hh / 29 + 0.4);
      for (j = 0; j < KINK.length; j++) { var s = sstep((hh - KINK[j]['高さ'] + 4) / 8), a = KINK[j]['向き(度)'] * Math.PI / 180; x += Math.cos(a) * KINK[j]['ずれ(m)'] * s; y += Math.sin(a) * KINK[j]['ずれ(m)'] * s; }
      return [x, y];
    }
    // 広場の床の高さ(地面のいちばん高い所)
    var hmax = -1e9, hmin = 1e9;
    for (var a = 0; a < 24; a++) for (var rr = 0; rr <= RP; rr += RP / 4) { var hh = H.hTerrain(CX + Math.cos(a / 24 * TAU) * rr, CY + Math.sin(a / 24 * TAU) * rr); hmax = Math.max(hmax, hh); hmin = Math.min(hmin, hh); }
    var FZ = hmax + 0.02;
    var Z0 = FZ + MH;               // 木の根元(盛り土の上)
    S.CX = CX; S.CY = CY; S.FZ = FZ; S.RP = RP; S.PR = PR; S.HT = HT; S.hRange = [hmin, hmax]; S.nen = nen; S.Z0 = Z0; S.MH = MH;
    // 木の外がわの形: 少しクリスマスツリーらしい円すい。上へ行くほど細く、てっぺんは 細く長く 空へ
    function crownR(h) { var u = clamp((h - HB) / (HT - HB), 0, 1); return RB * Math.pow(1 - u, 1.02) * (1 - 0.27 * sstep((u - 0.5) / 0.5)) * (0.84 + 0.16 * sstep(u / 0.1)) * (1 + 0.03 * Math.sin(h * 0.61)) + 0.4; }
    S.crownR = crownR;
    function P3(az, r, h) { var c = cxy(h); return V(c[0] + Math.cos(az) * r, c[1] + Math.sin(az) * r, Z0 + h); }
    function moundH(d) {     // 植えこみの 土の高さ(広場の床から)
      if (d > PR + 0.35) return 0; if (d > PR - 0.55) return PH;
      return 0.2 + (MH - 0.2) * sstep((PR - 0.55 - d) / (PR - 0.55 - RT * 1.1));
    }
    S.moundH = moundH;

    // ================= 幹の形(屋久杉: とても太い・こぶ・深いひだ・ねじれ・板のような根・うろ) =================
    var TK = g(D, '幹', {}), rr1 = mulberry(SEED + 17), TW = g(TK, 'ねじれ(度)', 75) * Math.PI / 180;
    function twist(h) { return TW * (1 - Math.exp(-Math.max(h, 0) / 50)); }
    function coreR(h) {      // ひだ・根・こぶを のぞいた 幹の太さ
      var q = Math.max(h, 0); if (q < 10) { var e = 1 - q / 10; return RT * (1 + 0.32 * e * e); }
      var x = (q - 10) / (HT - 10), KB = g(g(D, '幹', {}), 'ずんぐり', 0.55);      // 屋久杉: 上へ行っても 細くなりにくい(高さの KB まで ゆっくり)。その上は てっぺんの芯へ 細くなる
      if (x < KB) return RT * (1 - 0.42 * x / KB);
      return Math.max(0.1, RT * 0.58 * Math.pow(Math.max(0, 1 - (x - KB) / (1 - KB)), 1.35));
    }
    var LOBES = [[7, 0.0, 0.17, 1.0], [11, 1.7, 0.075, 1.6], [4, 0.6, 0.06, 0.5]];   // ひだ: [数, ずれ, 深さ, ねじれの倍率]
    function lobeF(th, h) {
      var kk = 0.3 + 0.7 * clamp(1 - h / 60, 0, 1), f = 0, j, tw = twist(h);
      for (j = 0; j < 3; j++) { var L = LOBES[j]; f += L[2] * (1 - Math.pow(Math.abs(Math.sin(L[0] * (th - tw * L[3]) / 2 + L[1] + 0.35 * Math.sin(h * 0.045 + j * 2.1))), 0.5)); }
      return f * kk;
    }
    // 板のように張り出す根
    var ROOTS = [], NR = g(TK, '板のような根の数', 9);
    for (i = 0; i < NR; i++) ROOTS.push({ a: (i + 0.5 + (rr1() - 0.5) * 0.5) / NR * TAU, len: lerp(4.2, 7.0, rr1()), hk: lerp(5, 11, rr1()), p: lerp(1.5, 2.1, rr1()), w: lerp(0.12, 0.19, rr1()), curl: (rr1() - 0.5) * 0.5 });
    // うろ(根と根のあいだに 入れる くぼみ)。岬への道から 少しずれた向きに
    var UR = g(TK, 'うろ', {}), UW = g(UR, '幅', 3.8), UH = g(UR, '高さ', 8.5), UD = g(UR, '深さ(幹の太さの何倍)', 0.5), UA = 0, ubest = 9;
    for (i = 0; i < NR; i++) { var ra = ROOTS[i].a, rb = ROOTS[(i + 1) % NR].a + (i === NR - 1 ? TAU : 0), mid = (ra + rb) / 2, dd = Math.abs(angd(mid, roadAz - 0.45)); if (dd < ubest) { ubest = dd; UA = mid; S.uroI = i; } }
    ROOTS[S.uroI].a -= 0.07; ROOTS[(S.uroI + 1) % NR].a += 0.07;
    if (!UW) UH = -9;
    function uroM(th, h, c) { if (h > UH || h < -3) return 0; var hw = UW / 2 * Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(h, 0) / UH, 1.7))), da = Math.abs(angd(th, UA)) * c; return 1 - sstep((da - hw * 0.45) / (hw * 0.55 + 0.01)); }
    // こぶ
    var BURL = [], NBU = g(TK, 'こぶの数', 18);
    for (i = 0; i < NBU; i++) {
      var big = i < 3, bq = { a: rr1() * TAU, h: big ? lerp(2.5, 7, rr1()) : lerp(1.5, HB + 6, Math.pow(rr1(), 1.5)), sh: lerp(0.9, 2.2, rr1()) * (big ? 1.5 : 1), sa: lerp(1.0, 2.4, rr1()) * (big ? 1.4 : 1), amp: lerp(0.5, 1.3, rr1()) * (big ? 1.5 : 1) };
      if (Math.abs(angd(bq.a, UA)) < 0.55 && bq.h < UH + 3) bq.a += 1.1;
      BURL.push(bq);
    }
    function trunkR(th, h) {     // 向き th・高さ h での 幹の表面までの きょり
      var c = coreR(h), r = c * (1 - lobeF(th, h)) * (1 + 0.05 * Math.cos(th - 1.0) + 0.03 * Math.cos(2 * th + 0.4)), j, q;
      if (h < 12) for (j = 0; j < NR; j++) {
        q = ROOTS[j]; if (h >= q.hk) continue;
        var e = Math.min(1.12, 1 - h / q.hk), da = angd(th, q.a + q.curl * (1 - e)) / (q.w * (1.5 - 0.6 * Math.min(1, e)));
        if (da > -3 && da < 3) r += q.len * Math.pow(e, q.p) * Math.exp(-da * da);
      }
      if (h < HB + 12) for (j = 0; j < NBU; j++) {
        q = BURL[j]; var dh = (h - q.h) / q.sh;
        if (dh > -2.6 && dh < 2.6) { var dq = angd(th, q.a) * c / q.sa; if (dq > -2.6 && dq < 2.6) r += q.amp * Math.exp(-dh * dh - dq * dq); }
      }
      var um = uroM(th, h, c); if (um > 0) r *= 1 - UD * um;
      return r;
    }
    S.trunkR = trunkR; S.uro = { az: UA, w: UW, h: UH };

    var bark = barkTex(mulberry(77)), NU = { uNt: { value: 0 }, uFz: { value: FZ } };
    var barkMat = new THREE.MeshLambertMaterial({ map: bark.map, bumpMap: bark.bump, bumpScale: g(TK, '皮のでこぼこ', 3), vertexColors: true, color: col(g(TK, '皮の色', '#a39a92')) });
    barkMat.onBeforeCompile = function (sh) {     // 夜: 広場の灯りが 根もとを ほんのり照らす
      sh.uniforms.uNt = NU.uNt; sh.uniforms.uFz = NU.uFz;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying float vWy;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvWy = (modelMatrix * vec4(transformed, 1.0)).y;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNt; uniform float uFz; varying float vWy;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * vec3(1.0, 0.74, 0.46) * uNt * 0.42 * exp(-max(vWy - uFz, 0.0) / 15.0);');
    };
    var LGL = { n: 0, deco: 0 };      // 葉の光: 夜は 月あかりで うっすら青緑。季節の飾りがあるときは 電球の光で あたたかく
    function leafLight() { if (!S.leafMat) return; if (LGL.deco > 0) { S.leafMat.emissive.set('#ff9a48'); S.leafMat.emissiveIntensity = LGL.deco; } else { S.leafMat.emissive.set(g(D, '月あかりの色', '#7f9cc8')); S.leafMat.emissiveIntensity = g(D, '月あかりの強さ', 0.5) * LGL.n; } }
    S.nightFn = function (n) { NU.uNt.value = n; LGL.n = n; leafLight(); };
    var BARKC = new THREE.Color(1.0, 0.8, 0.66), BARKH = new THREE.Color(0.95, 0.88, 0.82), MOSSC = col(g(TK, 'こけの色', '#5f9a3a')).multiplyScalar(1.5), DEADC = new THREE.Color(1.3, 1.27, 1.2);
    function nz(a2, b2) { return 0.5 + 0.25 * Math.sin(a2 * 5 + b2 * 0.31 + 1.7) + 0.15 * Math.sin(a2 * 11 - b2 * 0.53 + 0.3) + 0.1 * Math.sin(a2 * 23 + b2 * 1.1); }
    // 幹の網: 下(根もと〜36m)は細かく、上は あらく
    function trunkPart(hs, NA) {
      var tp = [], tuv = [], tix = [], NRg = hs.length, ri, cj;
      for (ri = 0; ri < NRg; ri++) {
        var hv = hs[ri], c0 = cxy(hv);
        for (cj = 0; cj <= NA; cj++) { var th = cj / NA * TAU, R = hv >= HT ? 0.02 : trunkR(th, hv); tp.push(c0[0] + Math.cos(th) * R, Z0 + hv, -(c0[1] + Math.sin(th) * R)); tuv.push(cj / NA * 8, hv / 10); }
      }
      for (ri = 0; ri < NRg - 1; ri++) for (cj = 0; cj < NA; cj++) { var a0 = ri * (NA + 1) + cj, b0 = a0 + 1, c1 = a0 + NA + 1, d0 = c1 + 1; tix.push(a0, b0, c1, b0, d0, c1); }
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(tp, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(tuv, 2)); geo.setIndex(tix); geo.computeVertexNormals();
      var nn = geo.attributes.normal, tc = [], cc = new THREE.Color();
      for (ri = 0; ri < NRg; ri++) {      // つなぎ目の向きを そろえる
        var p = ri * (NA + 1), q = p + NA, nx = nn.getX(p) + nn.getX(q), ny = nn.getY(p) + nn.getY(q), nz2 = nn.getZ(p) + nn.getZ(q), nl = Math.hypot(nx, ny, nz2) || 1;
        nn.setXYZ(p, nx / nl, ny / nl, nz2 / nl); nn.setXYZ(q, nx / nl, ny / nl, nz2 / nl);
      }
      for (ri = 0; ri < NRg; ri++) for (cj = 0; cj <= NA; cj++) {      // 色: みぞは暗く・下と北がわと 上を向いた面に こけ・うろの中は まっ暗
        var hv2 = hs[ri], th2 = (cj % NA) / NA * TAU, lob = clamp(lobeF(th2, hv2) / 0.25, 0, 1), up = nn.getY(ri * (NA + 1) + cj);
        var mk = clamp((nz(th2, hv2) - 0.5) * 2.4 + 0.5 * clamp(1 - hv2 / 16, 0, 1) + 0.2 * Math.sin(th2) - 0.3, 0, 1);
        mk = Math.max(mk, sstep((up - 0.2) / 0.45) * clamp(1.2 - hv2 / (HB + 14), 0, 1));
        cc.copy(BARKC).lerp(BARKH, clamp(hv2 / 70, 0, 1)).lerp(MOSSC, mk * 0.8).multiplyScalar((1 - 0.55 * lob) * (1 - 0.9 * uroM(th2, hv2, coreR(hv2))) * (0.82 + 0.3 * nz(th2 * 2.3 + 1, hv2 * 0.7)));
        tc.push(cc.r, cc.g, cc.b);
      }
      geo.setAttribute('color', new THREE.Float32BufferAttribute(tc, 3)); geo.computeBoundingSphere();
      var m = new THREE.Mesh(geo, barkMat); m.castShadow = true; m.receiveShadow = true; scene.add(m); TRI += tix.length / 3;
    }
    var hsA = [], hsB = [], hq;
    for (hq = -MH - 0.4; hq < 36; hq += (hq < 13 ? 0.45 : 0.75)) hsA.push(hq);
    hsB.push(hsA[hsA.length - 1] - 0.4);
    for (hq = hsA[hsA.length - 1] + 2.4; hq < HT - 1.5; hq += 2.4) hsB.push(hq);
    hsB.push(HT - 0.6); hsB.push(HT);
    trunkPart(hsA, 144); trunkPart(hsB, 48);

    // ================= 大枝・葉の雲 =================
    var TX = sprayTextures(mulberry(2025)), SG = sprayGeo(), TB = new Tube();
    var LEAF = [], ANCH = [], HANG = [], DOME = [], LIMB = [], TIERS = [];   // LEAF = [x,y,z(three), 向き, 上向き, ひねり, 大きさ, 色の明るさ, 雪]
    S.clouds = 0;
    function toAR(x, y, z, bi) { var h = y - Z0, c = cxy(h), dx = x - c[0], dy = -z - c[1], r = Math.hypot(dx, dy); return { az: Math.atan2(dy, dx), r: r, h: h, t: clamp(r / crownR(h), 0, 1.05), u: clamp((h - HB) / (HT - HB), 0, 1), bi: bi }; }
    function leaf(x, y, z, yaw, pitch, roll, sz, tone, snowK, bi) {
      LEAF.push(x, y, z, yaw, pitch, roll, sz, tone, snowK);
      var cp = Math.cos(pitch) * sz * 0.5; ANCH.push(toAR(x + Math.cos(yaw) * cp, y + Math.sin(pitch) * sz * 0.5 + 0.1, z - Math.sin(yaw) * cp, bi));
    }
    // 葉の雲: 枝の上にのる 平たい まんじゅう形。まん中は上向き、ふちは 外へ広がって 少し垂れる
    var RINGS = [[0.0, 3, 1.0, 0.62, 0.26], [0.3, 6, 0.45, 0.64, 0.17], [0.58, 10, 0.08, 0.66, 0.05], [0.84, 7, -0.32, 0.5, -0.04]];   // [始まる所, 数, 上向き, 長さ, 高さ](大きさ Rc の何倍か)
    var DENSE = g(D, '葉のこさ', 1) * Math.pow(Math.min(1, 150 / HT), 0.6);     // 木が育って高くなるほど 葉の房を少し大きく・少なく(重さを保つ)
    function cloud(c, Rc, lr0, bi) {
      var lr = mulberry(Math.floor(lr0() * 1e9));      // 葉の雲ごとに 自分の乱数(葉の数が変わっても まわりの枝の形は変わらない)
      var kk = clamp(Rc / 4.5, 0.75, 1.3) * DENSE, tone = 0.82 + lr() * 0.3, ri, j;
      for (ri = 0; ri < 4; ri++) {
        var Rg = RINGS[ri], n = Math.max(ri === 0 ? 2 : 3, Math.round(Rg[1] * kk)), ph = lr() * TAU;
        for (j = 0; j < n; j++) {
          var a2 = ph + (j + (lr() - 0.5) * 0.5) / n * TAU, rho = Rg[0] * Rc * (0.85 + lr() * 0.3), sz = Rg[3] * Rc * (0.85 + lr() * 0.35) / Math.sqrt(DENSE / g(D, '葉のこさ', 1)), pit = Rg[2] + (lr() - 0.5) * 0.3;
          var x = c.x + Math.cos(a2) * rho, y = c.y + Rg[4] * Rc + (lr() - 0.5) * 0.12 * Rc, z = c.z - Math.sin(a2) * rho;
          leaf(x, y, z, a2, pit, (lr() - 0.5) * 0.5, sz, tone * (ri < 2 ? 1.08 : (ri === 3 ? 0.86 : 1)) + (lr() < 0.18 ? 0.22 : 0), ri < 3 ? 0.5 + lr() * 0.5 : 0.25, bi);
          if (ri >= 2) { var cp = Math.cos(pit) * sz; HANG.push(toAR(x + Math.cos(a2) * cp, y + Math.sin(pit) * sz - 0.15 * sz - 0.2, z - Math.sin(a2) * cp, bi)); }
        }
      }
      DOME.push(c.x, c.y + 0.09 * Rc, c.z, Rc); S.clouds++;
    }
    function limbCol(cc, d) { cc.copy(BARKC).lerp(MOSSC, sstep((d.y - 0.1) / 0.7) * 0.7).multiplyScalar(0.95 - 0.3 * Math.max(0, -d.y)); }
    function rootCol(cc, d) { cc.copy(BARKC).lerp(MOSSC, sstep((d.y + 0.1) / 0.6) * 0.85).multiplyScalar(0.9); }
    function deadCol(cc, d) { cc.copy(DEADC).multiplyScalar(0.85 - 0.25 * Math.max(0, -d.y)); }
    function limbPt(b, t) { var r = b.r0 + b.L * t; return P3(b.az + b.bend * t * t + b.wig * Math.sin(t * 8.5 + b.wph) * t / Math.max(5, r), r, b.h + b.L * (b.s0 * t - b.dr * t * t + b.up * t * t * t)); }
    function makeLimb(o, tier, dead) {
      // 屋久杉の大枝: 太く 斜め上へ のびて、先に こんもりした葉のかたまり。幹の近くには 葉をつけない(大枝と空が見える すき間)
      var u = clamp((o.h - HB) / (HT - HB), 0, 1), full = 1 + FULL * Math.cos(o.az - FULLA), wild = o.miss > 0.93, lr = mulberry(o.seed), j;
      var LK = g(D, '大枝', {});
      var b = { az: o.az, h: o.h, u: u, bend: o.bend, wig: o.wig, wph: o.wph, r0: coreR(o.h) * 0.5, L: 10,
        s0: lerp(g(LK, '下の枝の上向き', 0.42), g(LK, '上の枝の上向き', 0.85), Math.pow(u, 0.8)) + (o.a - 0.5) * 0.3,   // 出る角度(斜め上)
        dr: lerp(0.3, 0.08, u) * (0.6 + o.b * 0.8),                          // 途中の 垂れ(ゆるく)
        up: lerp(0.2, 0.05, u) * (0.6 + o.c * 0.8) };                        // 先が 持ち上がる
      var lf = o.lf * full * (wild ? g(LK, '大きく張り出す枝の長さ', 1.32) : 1) * (dead ? 0.7 : 1);
      for (j = 0; j < 6; j++) b.L = Math.max(1.5, crownR(b.h + b.L * (b.s0 - b.dr + b.up)) * lf - b.r0);
      var NS = b.L > 14 ? 14 : (b.L > 6 ? 9 : 5), pts = [], rads = [], R0 = (g(LK, '太さ', 0.055) * b.L + 0.3) * (wild ? 1.2 : 1);
      for (j = 0; j <= NS; j++) { var t = j / NS; pts.push(limbPt(b, t)); rads.push(R0 * ((1 - t) * 0.85 + 0.15) * (1 + 0.9 * Math.exp(-t * 8))); }   // 付け根は 太く ふくらむ
      TB.add(pts, rads, b.L > 14 ? 10 : (b.L > 6 ? 8 : 6), dead ? deadCol : limbCol, dead);
      var bi = LIMB.length; LIMB.push({ pts: pts, rad: rads, u: u, L: b.L, dead: !!dead });
      // 葉のかたまり: 中心のまわりに 葉の雲を いくつも 重ねる(上が こんもり・下は 平ら)。大きさに 差をつける
      function clump(c, Rk, lr0) {
        var cr = mulberry(Math.floor(lr0() * 1e9)), n = Math.max(3, Math.round(Rk / 1.35) + 1 + Math.floor(cr() * 2)), q;
        cloud(new THREE.Vector3(c.x, c.y + Rk * 0.2, c.z), Rk * 0.6, cr, bi);
        for (q = 1; q < n; q++) {
          var a3 = cr() * TAU, rr3 = Rk * (0.3 + cr() * 0.5), up3 = (cr() - 0.3) * Rk * 0.75;
          cloud(new THREE.Vector3(c.x + Math.cos(a3) * rr3, c.y + up3, c.z - Math.sin(a3) * rr3), Rk * (0.4 + cr() * 0.25) * (1 - Math.max(0, up3) / Rk * 0.4), cr, bi);
        }
      }
      var KS = g(D, '葉のかたまりの大きさ', [3.5, 11]), Rk0 = clamp(b.L * 0.5, KS[0], KS[1]) * (0.65 + lr() * 0.7) * (wild ? 1.25 : 1) * clamp((HT - o.h) / 45, 0.32, 1);   // てっぺんに近いほど 小さく(芯が見えるように)
      var forks = b.L > 12 ? [0.42, 0.62] : (b.L > 6 ? [0.55] : []), sd0 = lr() < 0.5 ? 1 : -1;
      forks.forEach(function (tf0, fi) {       // わかれる枝(横へ 斜め上に出て、先に 小さめの かたまり)。わかれる枝ごとに 自分の乱数
        var lr = mulberry(o.seed + 7717 * (fi + 1));
        var tf = tf0 + (lr() - 0.5) * 0.1, p0 = limbPt(b, tf), dir = limbPt(b, tf + 0.04).sub(p0); dir.y = 0; dir.normalize();
        var ang = (fi % 2 ? 1 : -1) * sd0 * (0.75 + lr() * 0.5), ca = Math.cos(ang), sa = Math.sin(ang), fd = new THREE.Vector3(dir.x * ca - dir.z * sa, 0, dir.x * sa + dir.z * ca);
        var Lf = ((1 - tf) * b.L * (0.55 + lr() * 0.3) + 2) * (dead ? 0.45 : 1), rise = 0.3 + lr() * 0.3, curl = 0.1 + lr() * 0.15, rf = R0 * ((1 - tf) * 0.85 + 0.15) * 0.62, fp = [], fr = [], s;
        function fpt(s2) { return new THREE.Vector3(p0.x + fd.x * Lf * s2 + dir.x * Lf * 0.25 * s2 * s2, p0.y + Lf * (rise * s2 + curl * s2 * s2 * s2), p0.z + fd.z * Lf * s2 + dir.z * Lf * 0.25 * s2 * s2); }
        for (s = 0; s <= 5; s++) { fp.push(fpt(s / 5)); fr.push(rf * (1 - s / 5 * 0.75) * (1 + 0.5 * Math.exp(-s * 1.6)) + 0.06); }
        TB.add(fp, fr, 6, dead ? deadCol : limbCol, dead);
        LIMB.push({ pts: fp, rad: fr, u: u, L: Lf, fork: true, dead: !!dead });
        if (dead) return;
        var ce = fpt(1), Rk = Rk0 * (0.55 + lr() * 0.35); ce.y += Rk * 0.25; clump(ce, Rk, lr);
        tier.push(toAR(ce.x, ce.y, ce.z, bi));
      });
      if (dead) return;
      var tip = limbPt(b, 1); tip.y += Rk0 * 0.3; clump(tip, Rk0, lr);
      if (b.L > 9 && lr() < 0.7) { var mid = limbPt(b, 0.7), Rm = Rk0 * (0.5 + lr() * 0.25); mid.y += Rm * 0.4; clump(mid, Rm, lr); }   // ときどき 途中にも 小さな かたまり
      tier.push(toAR(tip.x, tip.y, tip.z, bi));
    }
    // 段ごとに その段だけの乱数を使う → 育っても 下の段の形は そのまま、上に 新しい段が足される
    var wi = 0, hW = HB, NDEAD = 0;
    while (hW < HT - 5 && wi < 400) {
      var wr = mulberry(SEED + wi * 7919), gap = WSP * (0.7 + wr() * 0.6), nlim = 3 + Math.floor(wr() * 2.6) + (hW - HB > 45 ? 1 : 0), base = wi * 2.39996 + wr() * 0.6, tier = [];
      for (k = 0; k < nlim; k++) {
        var o = { az: base + k * TAU / nlim + (wr() - 0.5) * 0.9, h: hW + (wr() - 0.5) * gap * 0.6, lf: 0.72 + wr() * 0.38, vig: wr(), a: wr(), b: wr(), c: wr(), bend: (wr() - 0.5) * 0.6, wig: 0.4 + wr() * 1.4, wph: wr() * TAU, miss: wr(), seed: Math.floor(wr() * 1e9) };
        var dTop = HT - o.h; if (dTop < 9) continue;                         // いちばん上は 1本の芯だけ
        if (dTop < 32 && o.vig < (32 - dTop) / 32 * 0.45) continue;          // てっぺんに近いほど 枝が まばら
        if (o.miss < 0.06) { if (o.vig > 0.35) { makeLimb(o, tier, true); NDEAD++; } continue; }   // 枝のぬけた所・葉のない 白い枯れ枝
        makeLimb(o, tier, false);
      }
      TIERS.push(tier); hW += gap; wi++;
    }
    S.tiers = wi;
    // てっぺんの芯(細く長く のびる 若い幹に、短い葉と 段々の 小さな葉のかたまり)
    var ldr = mulberry(SEED + 5);
    for (var tz = HT - 26; tz < HT - 1.3; tz += 0.85) {
      var tu = (tz - (HT - 26)) / 25, ct = cxy(tz), tr = coreR(tz);
      for (k = 0; k < 3; k++) { var ta = tz * 2.4 + k * 2.1 + ldr() * 0.6; leaf(ct[0] + Math.cos(ta) * tr, Z0 + tz, -(ct[1] + Math.sin(ta) * tr), ta, lerp(0.7, 1.25, tu), 0, lerp(2.8, 1.0, tu) * (0.8 + ldr() * 0.4), 1.08, 0.3, -1); }
    }
    for (var sz2 = HT - 30, si2 = 0; sz2 < HT - 4; sz2 += 3.6, si2++) {       // 芯のまわりの 小さな葉のかたまり(上ほど 小さく)
      var su = (sz2 - (HT - 30)) / 26, sc = cxy(sz2), sa3 = si2 * 2.2 + ldr(), so = coreR(sz2) + lerp(1.6, 0.5, su), sR = lerp(2.0, 0.7, su) * (0.8 + ldr() * 0.4);
      cloud(V(sc[0] + Math.cos(sa3) * so, sc[1] + Math.sin(sa3) * so, Z0 + sz2), sR, ldr, -1);
      if (su < 0.6) cloud(V(sc[0] - Math.cos(sa3) * so * 0.8, sc[1] - Math.sin(sa3) * so * 0.8, Z0 + sz2 + 1.6), sR * 0.8, ldr, -1);
    }
    // 折れた枝のあと(幹の下のほうの 白い切り株)と、折れて伸びなおした所の 古い先
    var NSN = g(IB, '折れた枝のあと(数)', 6);
    for (i = 0; i < NSN; i++) {
      var sh = lerp(9, HB - 1, ldr()), sa2 = ldr() * TAU, sl = lerp(2.0, 5.5, ldr()), r0s = trunkR(sa2, sh), srad = lerp(0.45, 0.85, ldr()), sup = 0.25 + ldr() * 0.5, sp = [], srr = [];
      for (k = 0; k <= 4; k++) { var st = k / 4; sp.push(P3(sa2, r0s * 0.7 + (sl + r0s * 0.3) * st, sh + sl * (sup * st + 0.25 * st * st))); srr.push(srad * (1 - 0.45 * st) * (1 + 0.5 * Math.exp(-st * 6))); }
      TB.add(sp, srr, 6, deadCol, true);
    }
    KINK.forEach(function (q) {
      var kh = q['高さ'], c0 = cxy(kh - 4), kp = [], kr = [], r0k = coreR(kh) * 0.62, j;
      for (j = 0; j <= 4; j++) { kp.push(V(c0[0], c0[1], Z0 + kh - 3 + j * 1.9)); kr.push(r0k * (1 - j * 0.2) + 0.05); }
      TB.add(kp, kr, 6, deadCol, true);
    });
    // 板の根の先から 土の上を はう根
    ROOTS.forEach(function (q, ri) {
      var n = 7, rp = [], rrd = [], r1 = coreR(0) + q.len * 0.72, r2 = PR - 1.4 - ldr() * 2.5, wob = (ldr() - 0.5) * 0.5, j; if (r2 < r1 + 1) return;
      for (j = 0; j <= n; j++) { var t = j / n, r = lerp(r1, r2, t), a3 = q.a + wob * t * t + 0.05 * Math.sin(t * 7 + ri), rd = lerp(0.62, 0.16, t); rp.push(V(CX + Math.cos(a3) * r, CY + Math.sin(a3) * r, FZ + moundH(r) + rd * (0.35 - 0.9 * t * t))); rrd.push(rd); }
      TB.add(rp, rrd, 6, rootCol, false);
    });
    // こぶの上に 根をおろした 小さな木(屋久杉の着生)
    for (i = 3; i < NBU && i < 3 + g(TK, 'こぶの上の小さな木', 5); i++) { var eb = BURL[i]; if (eb.h < 5) continue; var ep = P3(eb.a, trunkR(eb.a, eb.h + eb.sh * 0.6) + 0.5, eb.h + eb.sh * 0.6); cloud(ep, 1.3 + ldr() * 0.7, ldr, -1); }
    TB.mesh(barkMat);
    S.branches = LIMB.length; S.dead = NDEAD;

    // ---------- 葉の房を まとめて描く(順番を まぜておく → 遠くから見るときは 前のほうだけ描いて軽く) ----------
    var NL = LEAF.length / 9, stride = 7919; function gcd(p, q) { return q ? gcd(q, p % q) : p; } while (gcd(stride, NL) !== 1) stride++;
    var LG = new THREE.InstancedBufferAttribute(new Float32Array(NL), 1);
    var leafMat = new THREE.MeshLambertMaterial({ map: TX.color, alphaTest: 0.42, side: THREE.DoubleSide, emissive: new THREE.Color('#ff9a48'), emissiveMap: TX.color, emissiveIntensity: 0 });   // 光るのは 季節の飾りが決める
    var SU = { uSnowMap: { value: TX.snow }, uSnow: { value: 0 } };   // 雪も 季節の飾りが決める
    leafMat.onBeforeCompile = function (sh) {
      sh.uniforms.uSnowMap = SU.uSnowMap; sh.uniforms.uSnow = SU.uSnow;
      sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nattribute float aSnow; attribute float gUp; varying float vSnow;')
        .replace('#include <begin_vertex>', '#include <begin_vertex>\nvSnow = aSnow * gUp;');
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D uSnowMap; uniform float uSnow; varying float vSnow;')
        .replace('#include <color_fragment>', '#include <color_fragment>\n{ float sn = gl_FrontFacing ? texture2D(uSnowMap, vMapUv).r * vSnow * vSnow * uSnow * 1.5 : 0.0; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.9, 0.93, 0.98), clamp(sn, 0.0, 0.92)); }')
        .replace('#include <alphatest_fragment>', '{ diffuseColor.a = min(1.0, diffuseColor.a * (1.0 + length(vViewPosition) / 260.0)); }\n#include <alphatest_fragment>');   // 遠くでは 小さくなった葉の絵が すけて消えないよう こくする
    };
    leafMat.alphaToCoverage = true;
    var dum = new THREE.Object3D(); dum.rotation.order = 'YZX';
    var leafMesh = new THREE.InstancedMesh(SG, leafMat, NL), cc = new THREE.Color(), LC = (D['葉の色のかたより'] || [1, 1, 1]);
    for (var li = 0; li < NL; li++) {
      var o9 = ((li * stride) % NL) * 9; dum.position.set(LEAF[o9], LEAF[o9 + 1], LEAF[o9 + 2]); dum.rotation.set(LEAF[o9 + 5], LEAF[o9 + 3], LEAF[o9 + 4]); var sz = LEAF[o9 + 6]; dum.scale.set(sz, sz, sz * 0.72); dum.updateMatrix();
      leafMesh.setMatrixAt(li, dum.matrix);
      var gk = LEAF[o9 + 7] * lerp(0.95, 1.1, clamp((LEAF[o9 + 1] - Z0 - HB) / (HT - HB), 0, 1)); cc.setRGB(gk * (0.9 + rnd() * 0.14) * LC[0], gk * (0.96 + rnd() * 0.12) * LC[1], gk * (0.86 + rnd() * 0.16) * LC[2]);
      if (LEAF[o9 + 7] > 1.2) cc.lerp(new THREE.Color(1.3, 1.5, 0.95), 0.4);      // 新芽は 明るい黄緑
      leafMesh.setColorAt(li, cc);
      LG.array[li] = LEAF[o9 + 8];
    }
    SG.setAttribute('aSnow', LG);
    leafMesh.castShadow = true; leafMesh.receiveShadow = true; leafMesh.computeBoundingSphere(); scene.add(leafMesh);
    TRI += NL * 4; S.leaves = NL; S.leafMesh = leafMesh; S.leafMat = leafMat; leafLight();
    // 葉の雲の下の 暗いかたまり(設計図の「葉の雲の下を暗く」が true のときだけ。ふだんは 板のように見えるので使わない)
    var ND = g(D, '葉の雲の下を暗く', false) ? DOME.length / 4 : 0, domeM = new THREE.InstancedMesh(domeGeo(), new THREE.MeshLambertMaterial({ color: col(g(D, '奥の色', '#07120a')) }), Math.max(1, ND)); domeM.count = ND;
    dum.rotation.set(0, 0, 0);
    if (ND) { domeM.castShadow = true; domeM.computeBoundingSphere(); scene.add(domeM); TRI += ND * 12; }
    domeM.castShadow = true; domeM.computeBoundingSphere(); scene.add(domeM); TRI += ND * 12;
    dum.rotation.order = 'YZX';

    // ---------- 植えこみ(低い石のふち・こけの生えた 盛り土。根のあいだを 歩ける) ----------
    var PB = new Bld(), stone = col(g(PL, '石の色', '#e7ddc9'));
    PB.add(new THREE.LatheGeometry([new THREE.Vector2(PR - 0.55, 0.15), new THREE.Vector2(PR - 0.55, PH), new THREE.Vector2(PR + 0.22, PH), new THREE.Vector2(PR + 0.35, PH - 0.1), new THREE.Vector2(PR + 0.35, 0)], 96), M(V(CX, CY, FZ)), stone);
    PB.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    (function () {
      var NS2 = 96, rs = [], pos = [], colr = [], idx = [], SOIL = col(g(PL, '土の色', '#4b3a2a')), MOSS2 = col(g(PL, 'こけの色', '#476b2c')), NEED = col(g(PL, '落ち葉の色', '#6d4b2c')), c3 = new THREE.Color(), ri, sj, r;
      for (r = RT * 0.6; r < PR - 0.56; r += 0.9) rs.push(r); rs.push(PR - 0.55);
      for (ri = 0; ri < rs.length; ri++) for (sj = 0; sj <= NS2; sj++) {
        var a2 = sj / NS2 * TAU, n1 = nz(a2 * 1.7, rs[ri] * 2.1), n2 = nz(a2 * 3.1 + 2, rs[ri] * 0.9 + 4);
        pos.push(CX + Math.cos(a2) * rs[ri], FZ + moundH(rs[ri]) + (ri && ri < rs.length - 1 ? (n1 - 0.5) * 0.12 : 0), -(CY + Math.sin(a2) * rs[ri]));
        c3.copy(SOIL).lerp(NEED, clamp((n2 - 0.4) * 2, 0, 1) * 0.7).lerp(MOSS2, clamp((n1 - 0.42) * 3 + (1 - rs[ri] / PR) * 0.6, 0, 1) * 0.85); colr.push(c3.r, c3.g, c3.b);
      }
      for (ri = 0; ri < rs.length - 1; ri++) for (sj = 0; sj < NS2; sj++) { var p = ri * (NS2 + 1) + sj; idx.push(p, p + NS2 + 1, p + 1, p + 1, p + NS2 + 1, p + NS2 + 2); }
      var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(colr, 3)); gg.setIndex(idx); gg.computeVertexNormals();
      var m = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true })); m.receiveShadow = true; scene.add(m); TRI += idx.length / 3;
    })();
    // ---------- 広場の床(石だたみ) ----------
    var floor = new THREE.Mesh(new THREE.CircleGeometry(RP, 128), new THREE.MeshLambertMaterial({ map: plazaTex(RP, rnd, PR + 1.1), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    floor.rotation.x = -Math.PI / 2; floor.position.copy(V(CX, CY, FZ)); floor.receiveShadow = true; scene.add(floor); TRI += 128;
    // 岬への道の石だたみ(リスボンの「大きな波」もよう。坂にそって 帯をしく)
    (function () {
      var sw = MT['道']['幅'] || 10, c = canvas(256, 512), x2 = c.getContext('2d'), im = x2.createImageData(256, 512), dd = im.data;
      for (var j = 0; j < 512; j++) for (var i = 0; i < 256; i++) {
        var X = i / 256 * sw, Y = j / 512 * 7, o = (j * 256 + i) * 4, w = (Y + 1.5 * Math.sin(X / sw * TAU * 2)) / 3.5, dark = ((w % 1) + 1) % 1 < 0.27;
        var cell = Math.sin(Math.floor(X * 9) * 127.1 + Math.floor(Y * 9) * 311.7) * 43758.5; cell -= Math.floor(cell); var k = 0.88 + cell * 0.12;
        var b = dark ? [52, 50, 52] : [236, 231, 220]; if (X < 0.6 || X > sw - 0.6) b = [176, 98, 66];
        dd[o] = b[0] * k; dd[o + 1] = b[1] * k; dd[o + 2] = b[2] * k; dd[o + 3] = 255;
      }
      x2.putImageData(im, 0, 0); var tt = tex(c, true, true);
      var ux = Math.cos(roadAz), uy = Math.sin(roadAz), nx = -uy, ny = ux, s0 = RP - 1.5, s1 = Math.min(roadLen - 20, RP + 90), pos = [], uv = [], idx = [], n = 0;
      for (var s = s0; s <= s1 + 0.01; s += 2) {
        var cx = CX + ux * s, cy = CY + uy * s;
        for (var e = -1; e <= 1; e += 2) { var px = cx + nx * e * sw / 2, py = cy + ny * e * sw / 2, hz = H.hTerrain(px, py) + 0.07; pos.push(px, hz, -py); uv.push(e < 0 ? 0 : 1, (s - s0) / 7); }
        if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); n++;
      }
      var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
      var strip = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ map: tt, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); strip.receiveShadow = true; scene.add(strip);
    })();

    // ---------- 広場の灯り・ベンチ ----------
    var LP = D['広場の灯り'] || {}, LN = g(LP, '数', 18), LR = g(LP, '半径', 49), IRON = col('#23262b'), LB = new Bld(), GLB = new Bld(), lampPts = [], POSTS = [];
    var axisA = roadAz;
    for (var lpi = 0; lpi < LN; lpi++) {
      var la2 = axisA + (lpi + 0.5) / LN * TAU, lx = CX + Math.cos(la2) * LR, ly = CY + Math.sin(la2) * LR;
      LB.add(new THREE.CylinderGeometry(0.42, 0.55, 0.8, 8), M(V(lx, ly, FZ + 0.4)), IRON);
      LB.add(new THREE.CylinderGeometry(0.11, 0.16, 5.4, 8), M(V(lx, ly, FZ + 3.1)), IRON);
      LB.add(new THREE.BoxGeometry(2.2, 0.1, 0.1), M(V(lx, ly, FZ + 5.4), 0, la2 + Math.PI / 2, 0), IRON);
      for (var sg = -1; sg <= 1; sg += 2) {
        var lq = V(lx + Math.cos(la2 + Math.PI / 2) * sg * 1.05, ly + Math.sin(la2 + Math.PI / 2) * sg * 1.05, FZ + 5.05);
        LB.add(new THREE.ConeGeometry(0.42, 0.4, 4), M(lq.clone().setY(FZ + 5.62), 0, Math.PI / 4, 0), IRON);
        GLB.add(new THREE.CylinderGeometry(0.3, 0.22, 0.75, 8), M(lq), col('#ffe2a8')); lampPts.push(lq);
      }
      POSTS.push([lx, ly, 0.6, la2]);
    }
    var BN2 = D['ベンチ'] || {}, BNN = g(BN2, '数', 10), BNR = g(BN2, '半径', 35), WOOD = col('#7a5232'), BENCH = [];
    for (var bni = 0; bni < BNN; bni++) {
      var ba = axisA + (bni + 0.5) / BNN * TAU; if (Math.abs(((ba - axisA) + 3 * Math.PI) % TAU - Math.PI) < 0.3) continue;
      var bx = CX + Math.cos(ba) * BNR, by = CY + Math.sin(ba) * BNR, byaw = ba + Math.PI / 2;
      LB.add(new THREE.BoxGeometry(3.2, 0.12, 0.7), M(V(bx, by, FZ + 0.5), 0, byaw, 0), WOOD);
      LB.add(new THREE.BoxGeometry(3.2, 0.6, 0.1), M(V(bx + Math.cos(ba) * 0.36, by + Math.sin(ba) * 0.36, FZ + 0.92), -0.15, byaw, 0), WOOD);
      for (var bl2 = -1; bl2 <= 1; bl2 += 2) LB.add(new THREE.BoxGeometry(0.1, 0.5, 0.65), M(V(bx + Math.cos(ba + Math.PI / 2) * bl2 * 1.4, by + Math.sin(ba + Math.PI / 2) * bl2 * 1.4, FZ + 0.25), 0, byaw, 0), IRON);
      BENCH.push({ x: bx, y: by, hw: 1.75, hd: 0.55, rot: ba + Math.PI / 2 });
    }
    LB.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    var glassM = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color('#ffc870'), emissiveIntensity: 0.05 }); H.glow(glassM, 1.4); GLB.mesh(glassM, false);
    S.posts = POSTS; S.benches = BENCH;

    // ================= 貝の砂州(アンモナイトの金色の岩のひだ)と 見晴らし台(ずっとある) =================
    var MV = MT['見晴らし台'], VX = MV['中心'][0], VY = MV['中心'][1], HV = MV['高さ'], VR = MV['平らな所の半径'] || 13;
    var SL = MT['砂州']['線'], RIBG = MT['砂州']['ひだの間かく'] || 4.5, RIBH = MT['砂州']['ひだの高さ'] || 1.2, PWH = 2.3;   // PWH = 道の半分の幅
    // 線を 1m ごとに細かくする: [x, y, 幅, 高さ, 長さ, 向きx, 向きy]
    var SP = [], acc = 0;
    for (var si = 0; si < SL.length - 1; si++) {
      var A = SL[si], B = SL[si + 1], LL = Math.hypot(B[0] - A[0], B[1] - A[1]), nn = Math.max(1, Math.round(LL)), ex = (B[0] - A[0]) / LL, ey = (B[1] - A[1]) / LL;
      for (var sj = 0; sj < nn; sj++) { var t = sj / nn; SP.push([lerp(A[0], B[0], t), lerp(A[1], B[1], t), lerp(A[2], B[2], t), lerp(A[3], B[3], t), acc + LL * t, ex, ey]); }
      acc += LL;
    }
    var LST = SL[SL.length - 1], PEN = SL[SL.length - 2]; SP.push([LST[0], LST[1], LST[2], LST[3], acc, (LST[0] - PEN[0]) / Math.hypot(LST[0] - PEN[0], LST[1] - PEN[1]), (LST[1] - PEN[1]) / Math.hypot(LST[0] - PEN[0], LST[1] - PEN[1])]);
    S.SP = SP; S.PWH = PWH;
    // 見晴らし台への橋: 砂州のいちばん近い所から
    var bi = 0, bd0 = 1e9; SP.forEach(function (q, i) { var d = Math.hypot(q[0] - VX, q[1] - VY); if (d < bd0) { bd0 = d; bi = i; } });
    if (bd0 < 0.5) { bi = Math.max(0, SP.length - 12); bd0 = Math.hypot(SP[bi][0] - VX, SP[bi][1] - VY); }   // 道が丘に着く(橋はいらない)
    var NOBR = Math.hypot(SP[SP.length - 1][0] - VX, SP[SP.length - 1][1] - VY) < VR + 2;
    var BQ = SP[bi], bdx = (VX - BQ[0]) / bd0, bdy = (VY - BQ[1]) / bd0, BR0 = [BQ[0] + bdx * (PWH - 0.3), BQ[1] + bdy * (PWH - 0.3), BQ[3] + 0.06], BR1 = [VX - bdx * (VR - 0.2), VY - bdy * (VR - 0.2), HV + 0.06];
    S.bridge = NOBR ? null : { a: BR0, b: BR1, w: 1.5 };
    S.MV = { x: VX, y: VY, h: HV + 0.06, r: VR, gapA: Math.atan2(-bdy, -bdx) };
    // 芝生からの小道(2026-12-14): ツリーの北の芝生のはしから 砂州の道へ(地面に沿った石の小道)
    S.link = null;
    (function () {
      var LK = MT['芝生からの小道']; if (!LK || !Array.isArray(LK['から'])) return;
      var ax = LK['から'][0], ay = LK['から'][1], li = 0, ld = 1e9;
      SP.forEach(function (q, i) { var d = Math.hypot(q[0] - ax, q[1] - ay); if (d < ld) { ld = d; li = i; } });
      var q = SP[li], ux = (ax - q[0]) / ld, uy = (ay - q[1]) / ld;
      S.link = { a: [ax, ay], b: [q[0] + ux * (PWH - 0.6), q[1] + uy * (PWH - 0.6)], w: (LK['幅'] || 3.4) / 2, i: li, s: q[4] };
    })();
    var GOLD1 = col('#9a6428'), GOLD2 = col('#7e4f1f'), GOLD3 = col('#c0873e'), GOLDD = col('#4e3218'), STN = col('#d9cfbd'), STD = col('#a89c88'), RB2 = new Bld(), RGL = new Bld(), WOODC = col('#8a6240');
    (function () {
      // 道(金色がかった石の敷石)
      var c = canvas(128, 256), x2 = c.getContext('2d'); x2.fillStyle = '#c9ad7c'; x2.fillRect(0, 0, 128, 256);
      for (var j = 0; j < 256; j += 16) for (var i = (j / 16 % 2) * 16; i < 128; i += 32) { x2.fillStyle = 'rgb(' + (205 + (i * 7 + j) % 30) + ',' + (180 + (i * 3 + j) % 28) + ',' + (130 + (i + j) % 24) + ')'; x2.fillRect(i + 1, j + 1, 30, 14); }
      var tt = tex(c, true, true), pos = [], uv = [], idx = [], n = 0;
      for (var k = 0; k < SP.length; k += 2) {
        var q = SP[k], nx = -q[6], ny = q[5], hz = q[3] + 0.05;
        for (var e = -1; e <= 1; e += 2) { pos.push(q[0] + nx * e * PWH, hz, -(q[1] + ny * e * PWH)); uv.push(e < 0 ? 0 : 1, q[4] / 8); }
        if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); n++;
      }
      var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
      var m = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ map: tt, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m);
    })();
    // 岩の土台(ひだのすき間に見える 暗いみぞ)
    (function () {
      var pos = [], col3 = [], idx = [], n = 0;
      for (var k = 0; k < SP.length; k += 2) {
        var q = SP[k], nx = -q[6], ny = q[5], hw = q[2] / 2 + 0.9, b = q[3] - 0.45;
        [-1, -0.55, 0.55, 1].forEach(function (e) { var hz = b + (Math.abs(e) < 0.9 ? 0.25 : -0.6); pos.push(q[0] + nx * e * hw, hz, -(q[1] + ny * e * hw)); col3.push(GOLDD.r, GOLDD.g, GOLDD.b); });
        if (n) for (var c = 0; c < 3; c++) { var a0 = (n - 1) * 4 + c, b0 = n * 4 + c; idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); }
        n++;
      }
      var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('color', new THREE.Float32BufferAttribute(col3, 3)); gg.setIndex(idx); gg.computeVertexNormals();
      var m = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide })); m.receiveShadow = true; scene.add(m);
    })();
    // アンモナイトのひだ: 道の両がわから外へ、少し後ろへ反った岩の帯。ひだのすき間に潮だまり
    var poolG = new Bld(), rr3 = mulberry(909), lastRib = -99;
    for (var k3 = 6; k3 < SP.length - 3; k3++) {
      var q3 = SP[k3]; if (Math.hypot(q3[0] - VX, q3[1] - VY) < VR + 3) continue; if (S.link && Math.abs(q3[4] - S.link.s) < RIBG * 1.4) continue; if (q3[4] - lastRib < RIBG * (0.85 + rr3() * 0.3)) continue; lastRib = q3[4];
      var nx3 = -q3[6], ny3 = q3[5], half = q3[2] / 2 + 0.6, base = q3[3] - 0.5;
      for (var e3 = -1; e3 <= 1; e3 += 2) {
        var segs = 3, prev = null;
        for (var g3 = 0; g3 <= segs; g3++) {
          var f3 = g3 / segs, off = PWH + 0.35 + (half - PWH - 0.35) * f3, back = -3.2 * f3 * f3,   // 外へ行くほど 後ろへ反る
            px = q3[0] + nx3 * e3 * off + q3[5] * back, py = q3[1] + ny3 * e3 * off + q3[6] * back, ht = base + RIBH * (1.05 - 0.55 * f3) * (0.75 + rr3() * 0.5) + 0.5;
          if (prev) {
            var mx = (prev[0] + px) / 2, my = (prev[1] + py) / 2, ln = Math.hypot(px - prev[0], py - prev[1]), hh3 = Math.max(0.3, (prev[2] + ht) / 2 - base), ya = Math.atan2(py - prev[1], px - prev[0]);
            var cc3 = rr3() < 0.33 ? GOLD1 : (rr3() < 0.5 ? GOLD2 : GOLD3);
            RB2.add(new THREE.BoxGeometry(ln + 0.5, hh3, (1.7 + 0.9 * (1 - f3)) * RIBG / 4.5), M(V(mx, my, base + hh3 / 2), (rr3() - 0.5) * 0.15, ya, (rr3() - 0.5) * 0.1), cc3);
            RB2.add(new THREE.BoxGeometry(ln * 0.8, 0.25, (0.9 + 0.5 * (1 - f3)) * RIBG / 4.5), M(V(mx, my, base + hh3 + 0.1), 0, ya, 0), GOLD3);   // ひだの背(明るい)
          }
          prev = [px, py, ht];
        }
        // 潮だまり(ひだとひだのあいだ・外がわ)
        if (rr3() < 0.45 && q3[2] > 10) { var po = PWH + (half - PWH) * (0.55 + rr3() * 0.3), pr = 0.8 + rr3() * 1.0; poolG.add(new THREE.CircleGeometry(pr, 12), M(V(q3[0] + nx3 * e3 * po + q3[5] * (RIBG * 0.5), q3[1] + ny3 * e3 * po + q3[6] * (RIBG * 0.5), base + 0.08), -Math.PI / 2, 0, 0), col('#6fd3d6')); }
      }
      // 道ばたの灯り(12m ごと・左右かわりばんこ)
      if (Math.round(q3[4] / RIBG) % 3 === 0) { var es = (Math.round(q3[4] / RIBG / 3) % 2) ? 1 : -1, lx = q3[0] + nx3 * es * (PWH + 0.2), ly = q3[1] + ny3 * es * (PWH + 0.2); RB2.add(new THREE.CylinderGeometry(0.12, 0.16, 0.8, 8), M(V(lx, ly, q3[3] + 0.45)), col('#2b2a2e')); RGL.add(new THREE.CylinderGeometry(0.15, 0.15, 0.26, 8), M(V(lx, ly, q3[3] + 0.98)), col('#ffe2a8')); }
    }
    var poolM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: 0xffffff, transparent: true, opacity: 0.85, polygonOffset: true, polygonOffsetFactor: -2 });
    if (poolG.p.length) poolG.mesh(poolM, false);
    // 見晴らしの丘の 海がわのはし: 金色の巻き貝のモニュメント
    (function () {
      var ea = Math.atan2(VY - MT['入り江']['中心'][1], VX - MT['入り江']['中心'][0]), e = [VX + Math.cos(ea) * (VR - 3.5), VY + Math.sin(ea) * (VR - 3.5), 0, HV + 0.06 - 0.05], z = HV + 0.06;
      RB2.add(new THREE.CylinderGeometry(3.4, 3.6, 0.3, 24), M(V(e[0], e[1], z + 0.1)), STN);
      for (var i = 0; i < 9; i++) { var f = i / 9, r = 1.6 * (1 - f) + 0.15; RB2.add(new THREE.TorusGeometry(r, 0.32 * (1 - f) + 0.08, 6, 16), M(V(e[0] + Math.cos(i * 0.7) * 0.25 * (1 - f), e[1] + Math.sin(i * 0.7) * 0.25 * (1 - f), z + 0.6 + i * 0.42), Math.PI / 2, 0, 0), GOLD1); }
    })();
    // 芝生からの小道を描く(地面に沿う金色の石の道・芝生がわに灯り2本・道しるべ)
    if (S.link) (function () {
      var A = S.link.a, B = S.link.b, L = Math.hypot(B[0] - A[0], B[1] - A[1]), ux = (B[0] - A[0]) / L, uy = (B[1] - A[1]) / L, nx = -uy, ny = ux, w = S.link.w;
      var c = canvas(128, 256), x2 = c.getContext('2d'); x2.fillStyle = '#b89a68'; x2.fillRect(0, 0, 128, 256);
      for (var j = 0; j < 256; j += 16) for (var i = (j / 16 % 2) * 16; i < 128; i += 32) { x2.fillStyle = 'rgb(' + (200 + (i * 7 + j) % 30) + ',' + (176 + (i * 3 + j) % 28) + ',' + (126 + (i + j) % 24) + ')'; x2.fillRect(i + 1, j + 1, 30, 14); }
      var tt = tex(c, true, true), pos = [], uv = [], idx = [], n = 0;
      for (var s2 = -1; s2 <= L + 0.6; s2 += 1) {
        var cx = A[0] + ux * s2, cy = A[1] + uy * s2;
        for (var e = -1; e <= 1; e += 2) { var px = cx + nx * e * w, py = cy + ny * e * w, sp2 = spitAt(px, py), hz = (sp2 && sp2.d < PWH + 0.3) ? sp2.q[3] + 0.06 : H.hTerrain(px, py) + 0.08; pos.push(px, hz, -py); uv.push(e < 0 ? 0 : 1, s2 / 8); }
        if (n) idx.push(2 * n - 2, 2 * n - 1, 2 * n, 2 * n - 1, 2 * n + 1, 2 * n); n++;
      }
      var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeVertexNormals();
      var m = new THREE.Mesh(gg, new THREE.MeshLambertMaterial({ map: tt, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })); m.receiveShadow = true; scene.add(m);
      for (var e2 = -1; e2 <= 1; e2 += 2) { var lx = A[0] + nx * e2 * (w + 0.4), ly = A[1] + ny * e2 * (w + 0.4), lz = H.hTerrain(lx, ly); RB2.add(new THREE.CylinderGeometry(0.1, 0.14, 1.6, 8), M(V(lx, ly, lz + 0.8)), col('#2b2a2e')); RGL.add(new THREE.CylinderGeometry(0.17, 0.17, 0.3, 8), M(V(lx, ly, lz + 1.7)), col('#ffe2a8')); }
      var sx = A[0] - nx * (w + 1.2) - ux * 0.5, sy = A[1] - ny * (w + 1.2) - uy * 0.5, sz = H.hTerrain(sx, sy);   // 道しるべ(見晴らしの丘へ)
      RB2.add(new THREE.CylinderGeometry(0.08, 0.1, 1.9, 6), M(V(sx, sy, sz + 0.95)), WOODC);
      RB2.add(new THREE.BoxGeometry(1.3, 0.34, 0.08), M(V(sx + ux * 0.45, sy + uy * 0.45, sz + 1.65), 0, Math.atan2(uy, ux), 0), col('#d8b77a'));
      RB2.add(new THREE.ConeGeometry(0.2, 0.3, 3), M(V(sx + ux * 1.15, sy + uy * 1.15, sz + 1.65), 0, 0, -Math.PI / 2), col('#d8b77a'));
    })();
    // 見晴らし台への木の橋(手すりつき)。道が丘に着くときは なし
    if (!NOBR) (function () {
      var a = BR0, b = BR1, L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(2, Math.round(L / 1.2)), nx = -bdy, ny = bdx;
      for (var i = 0; i < n; i++) { var t = (i + 0.5) / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), z = lerp(a[2], b[2], t) + 0.04 * Math.sin(Math.PI * t) * L / 6; RB2.add(new THREE.BoxGeometry(L / n - 0.08, 0.12, 3.0), M(V(x, y, z - 0.06), 0, Math.atan2(bdy, bdx), 0), WOODC); }
      for (var e = -1; e <= 1; e += 2) for (var i2 = 0; i2 <= n; i2 += 2) { var t2 = i2 / n, x2 = lerp(a[0], b[0], t2) + nx * e * 1.45, y2 = lerp(a[1], b[1], t2) + ny * e * 1.45, z2 = lerp(a[2], b[2], t2); RB2.add(new THREE.CylinderGeometry(0.07, 0.07, 1.0, 6), M(V(x2, y2, z2 + 0.5)), WOODC); }
      for (var e2 = -1; e2 <= 1; e2 += 2) { var p0 = V(a[0] + nx * e2 * 1.45, a[1] + ny * e2 * 1.45, a[2] + 1.0), p1 = V(b[0] + nx * e2 * 1.45, b[1] + ny * e2 * 1.45, b[2] + 1.0), mm = new THREE.Matrix4(); mm.compose(p0.clone().add(p1).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), p1.clone().sub(p0).normalize()), new THREE.Vector3(1, 1, 1)); RB2.add(new THREE.CylinderGeometry(0.06, 0.06, p0.distanceTo(p1), 6), mm, WOODC); }
      for (var e3 = -1; e3 <= 1; e3 += 2) for (var i3 = 0; i3 <= n; i3 += Math.max(1, Math.floor(n / 3))) { var t3 = i3 / n; RB2.add(new THREE.CylinderGeometry(0.18, 0.22, 4, 6), M(V(lerp(a[0], b[0], t3) + nx * e3 * 1.3, lerp(a[1], b[1], t3) + ny * e3 * 1.3, lerp(a[2], b[2], t3) - 2.1)), col('#5e4630')); }
    })();
    // 見晴らし台: 丸い石の床(羅針盤の星)・手すり・ベンチ・案内板
    var vfl = new THREE.Mesh(new THREE.CircleGeometry(VR + 0.6, 64), new THREE.MeshLambertMaterial({ map: plazaTex(VR + 0.6, mulberry(31)) }));
    vfl.rotation.x = -Math.PI / 2; vfl.position.copy(V(VX, VY, HV + 0.06)); vfl.receiveShadow = true; scene.add(vfl);
    RB2.add(new THREE.CylinderGeometry(VR + 0.9, VR + 2.2, 6.4, 48, 1, true), M(V(VX, VY, HV - 3.1)), GOLD2);   // 台のふちの岩の石垣
    var gapA = S.MV.gapA, NPOST = Math.round(TAU * (VR + 0.3) / 1.4);
    for (var pi3 = 0; pi3 < NPOST; pi3++) {
      var pa3 = pi3 / NPOST * TAU, dg = Math.abs(((pa3 - gapA) + 3 * Math.PI) % TAU - Math.PI);
      if (dg < 0.2) continue;                                        // 橋からの入口
      var px3 = VX + Math.cos(pa3) * (VR + 0.3), py3 = VY + Math.sin(pa3) * (VR + 0.3);
      RB2.add(new THREE.CylinderGeometry(0.13, 0.16, 0.95, 6), M(V(px3, py3, HV + 0.55)), STN);
      var pb3 = (pi3 + 1) / NPOST * TAU, dgb = Math.abs(((pb3 - gapA) + 3 * Math.PI) % TAU - Math.PI);
      if (dgb >= 0.2) { var qx = VX + Math.cos(pb3) * (VR + 0.3), qy = VY + Math.sin(pb3) * (VR + 0.3), a0 = V(px3, py3, HV + 1.08), a1 = V(qx, qy, HV + 1.08), mm = new THREE.Matrix4(); mm.compose(a0.clone().add(a1).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), a1.clone().sub(a0).normalize()), new THREE.Vector3(1, 1, 1)); RB2.add(new THREE.CylinderGeometry(0.11, 0.11, a0.distanceTo(a1), 6), mm, STN); }
    }
    // ベンチ2つ(タワーと山の方を向いて座る)
    var faceA = Math.atan2(10 - VY, 10 - VX), VBEN = [];
    [-0.5, 0.5].forEach(function (off) {
      var ba = faceA + Math.PI + off * 0.0, bx = VX + Math.cos(faceA + Math.PI / 2) * off * 7 + Math.cos(faceA) * -3, by = VY + Math.sin(faceA + Math.PI / 2) * off * 7 + Math.sin(faceA) * -3, byaw = faceA + Math.PI / 2;
      RB2.add(new THREE.BoxGeometry(3.4, 0.12, 0.7), M(V(bx, by, HV + 0.55), 0, byaw, 0), col('#7a5232'));
      RB2.add(new THREE.BoxGeometry(3.4, 0.6, 0.1), M(V(bx - Math.cos(faceA) * 0.36, by - Math.sin(faceA) * 0.36, HV + 0.97), 0.15, byaw, 0), col('#7a5232'));
      for (var lg = -1; lg <= 1; lg += 2) RB2.add(new THREE.BoxGeometry(0.1, 0.5, 0.65), M(V(bx + Math.cos(byaw) * lg * 1.5, by + Math.sin(byaw) * lg * 1.5, HV + 0.3), 0, byaw, 0), col('#2b2a2e'));
      VBEN.push({ x: bx, y: by, hw: 1.8, hd: 0.55, rot: byaw });
    });
    S.vbench = VBEN;
    // 案内板「見晴らしの岬」
    (function () {
      var c = canvas(512, 160), x2 = c.getContext('2d'); x2.fillStyle = '#5b3e27'; x2.fillRect(0, 0, 512, 160); x2.strokeStyle = '#d9b25a'; x2.lineWidth = 6; x2.strokeRect(8, 8, 496, 144);
      x2.fillStyle = '#f6ead2'; x2.textAlign = 'center'; x2.font = 'bold 54px serif'; x2.fillText('見晴らしの岬', 256, 76); x2.font = '28px serif'; x2.fillText('大きな木 ・ タワー ・ 手のひらの山 ・ 夕日', 256, 124);
      var sa = gapA + 0.5, sx = VX + Math.cos(sa) * (VR - 1.2), sy = VY + Math.sin(sa) * (VR - 1.2);
      RB2.add(new THREE.BoxGeometry(0.14, 2.2, 0.14), M(V(sx, sy, HV + 1.1)), col('#3d2a1c'));
      var bd = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.7), new THREE.MeshLambertMaterial({ map: tex(c, true), side: THREE.DoubleSide })); bd.position.copy(V(sx, sy, HV + 2.0)); bd.rotation.y = Math.PI / 2 + gapA; bd.material.side = THREE.FrontSide; scene.add(bd);   // 橋から来た人のほうを向く
      var bd2 = bd.clone(); bd2.rotation.y += Math.PI; scene.add(bd2);                               // うらがわにも同じ板
    })();
    RB2.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    var rglM = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color('#ffc870'), emissiveIntensity: 0.05 }); H.glow(rglM, 1.4); RGL.mesh(rglM, false);

    // ================= 季節の飾り(付けはずしできる別の部品) =================
    T = { THREE: THREE, H: H, g: g, clamp: clamp, lerp: lerp, col: col, V: V, canvas: canvas, tex: tex, radTex: radTex, Bld: Bld, M: M, mulberry: mulberry,
      starGeo: starGeo, bowGeo: bowGeo, giftTex: giftTex, inRect: inRect, CX: CX, CY: CY, Z0: Z0, FZ: FZ, HT: HT, HB: HB, RB: RB, RT: RT, RP: RP, PR: PR, PH: PH,
      crownR: crownR, P3: P3, cxy: cxy, ANCH: ANCH, posts: POSTS, roadAz: roadAz, roadLen: roadLen, leafMat: leafMat,
      HANG: HANG, LIMBS: LIMB, TIERS: TIERS, trunkR: trunkR, coreR: coreR, moundH: moundH, nen: nen,      // 葉の雲のふち(飾りを下げる所)・大枝の道すじ・段ごとの枝先・幹の表面
      setSnow: function (v) { SU.uSnow.value = v; }, setLeafGlow: function (v) { LGL.deco = v; leafLight(); } };
    S.treeTri = Math.round(TRI);      // 木と広場と岬だけ(飾りなし)の三角形
    var want = 'auto'; try { var qm = /[?&]kazari=([^&]+)/.exec(location.search); if (qm) want = decodeURIComponent(qm[1]); } catch (e) {}
    setKazari(want === 'auto' ? pickKazari() : want);
    if (want === 'auto' && window.OBRA_KOYOMI && OBRA_KOYOMI.on) OBRA_KOYOMI.on(function () { setKazari(pickKazari()); });   // 島に居るまま 日づけが変わったら 飾りも変わる(大晦日 → 元日)
    S.tri = TRI;
    console.log('ツリー', JSON.stringify({ 高さ: Math.round(HT * 10) / 10, 植えてからの年: Math.round(nen * 100) / 100, 幹の太さ: Math.round(RT * 100) / 100, 枝の段: S.tiers, 枝: LIMB.length, 葉の雲: S.clouds, 葉: NL, 三角形: Math.round(TRI), 床: FZ, 地面: S.hRange, 飾り: S.kazari }));
  }

  // ================= 季節の飾りの付けはずし =================
  var T = null, KG = null, KOBJ = null;
  function pickKazari() {          // こよみ(kazari.json)で 今日の飾りを決める。「いまの飾り」が "自動" 以外なら それにする
    if (window.OBRA_KOYOMI) return OBRA_KOYOMI.pick(KZ);          // 島じゅうで共通の決まり(kazari_shima.js)
    var k = KZ || {}, now = k['いまの飾り'] || '自動';
    if (now !== '自動') return now;
    var d = new Date(), md = (d.getMonth() + 1) * 100 + d.getDate(), list = k['こよみ'] || [];
    for (var i = 0; i < list.length; i++) {
      var a = list[i]['から'].split('-'), b = list[i]['まで'].split('-'), f = +a[0] * 100 + +a[1], t = +b[0] * 100 + +b[1];
      if (f <= t ? (md >= f && md <= t) : (md >= f || md <= t)) return list[i]['部品'];
    }
    return 'なし';
  }
  function setKazari(name) {       // 今の飾りを外して、name の飾りをつける('なし' なら木だけ)
    if (KG) { H.scene.remove(KG); KG.traverse(function (o) { if (o.geometry) o.geometry.dispose(); }); KG = null; KOBJ = null; }
    if (T) { T.setSnow(0); T.setLeafGlow(0); }
    S.kazari = 'なし';
    var P = window.OBRA_KAZARI && window.OBRA_KAZARI[name];
    if (!P || !T) return S.kazari;
    var cfg = (KZ && KZ['飾りの設計図'] && KZ['飾りの設計図'][name]) || {};
    KG = new THREE.Group(); KG.name = 'kazari-' + name; H.scene.add(KG); T.group = KG; T.cfg = cfg; Bld.target = KG;
    try { KOBJ = P.build(T); S.kazari = name; } catch (e) { console.error('飾り ' + name, e); }
    Bld.target = null;
    if (KOBJ && KOBJ.night) KOBJ.night(NIGHT);
    return S.kazari;
  }
  S.kazari = 'なし';

  // ================= 歩く =================
  function inRect(x, y, q) { var dx = x - q.x, dy = y - q.y, c = Math.cos(-q.rot), s = Math.sin(-q.rot), u = dx * c - dy * s, v = dx * s + dy * c; return Math.abs(u) < q.hw && Math.abs(v) < q.hd; }
  function spitAt(x, y) {      // 砂州の道: いちばん近い点と、道のまん中からのずれ
    var P = S.SP; if (!P) return null; var best = null, bd = 1e9;
    for (var i = 0; i < P.length; i += 3) { var d = (P[i][0] - x) * (P[i][0] - x) + (P[i][1] - y) * (P[i][1] - y); if (d < bd) { bd = d; best = i; } }
    if (bd > 30 * 30) return null;
    for (var j = Math.max(0, best - 3); j <= Math.min(P.length - 1, best + 3); j++) { var d2 = (P[j][0] - x) * (P[j][0] - x) + (P[j][1] - y) * (P[j][1] - y); if (d2 < bd) { bd = d2; best = j; } }
    var q = P[best]; return { q: q, d: Math.sqrt(bd), i: best };
  }
  function onBridge(x, y) { var b = S.bridge; if (!b) return null; var vx = b.b[0] - b.a[0], vy = b.b[1] - b.a[1], L2 = vx * vx + vy * vy, t = ((x - b.a[0]) * vx + (y - b.a[1]) * vy) / L2; if (t < -0.05 || t > 1.05) return null; var d = Math.abs(-(x - b.a[0]) * vy + (y - b.a[1]) * vx) / Math.sqrt(L2); return d < b.w ? lerp(b.a[2], b.b[2], clamp(t, 0, 1)) : (d < 4 ? false : null); }
  function onLink(x, y) { var k = S.link; if (!k) return false; var vx = k.b[0] - k.a[0], vy = k.b[1] - k.a[1], L2 = vx * vx + vy * vy, t = ((x - k.a[0]) * vx + (y - k.a[1]) * vy) / L2; if (t < -0.08 || t > 1.08) return false; return Math.abs(-(x - k.a[0]) * vy + (y - k.a[1]) * vx) / Math.sqrt(L2) < k.w - 0.3; }
  function walk(x, y, gg) {
    if (!S.ok) return null;
    if (gg !== undefined && gg > S.FZ + 8) return null;
    var i, d = Math.hypot(x - S.CX, y - S.CY);
    if (d <= S.RP + 1) {
      if (d < S.PR + 0.5) {                                     // 植えこみの中: 土の上は歩ける。幹と 板の根には 入れない(根のあいだ・うろの中は 入れる)
        var az = Math.atan2(y - S.CY, x - S.CX), hf = S.moundH(d) - S.MH;
        return d > Math.max(S.trunkR(az, hf + 0.5), S.trunkR(az, hf + 1.3)) + 0.45;
      }
      if (KOBJ && KOBJ.walk) { var kw = KOBJ.walk(x, y); if (kw !== null && kw !== undefined) return kw; }
      for (i = 0; i < S.benches.length; i++) if (inRect(x, y, S.benches[i])) return false;
      for (i = 0; i < S.posts.length; i++) if (Math.hypot(x - S.posts[i][0], y - S.posts[i][1]) < S.posts[i][2]) return false;
      return null;
    }
    var v = S.MV, dv = Math.hypot(x - v.x, y - v.y), ob = onBridge(x, y), sp = spitAt(x, y);
    if (ob !== null && ob !== false) return true;
    if (sp && sp.d < S.PWH - 0.2) return true;                    // 砂州の道の上
    if (onLink(x, y)) return true;                                // 芝生からの小道
    if (dv < v.r + 6) {                                          // 見晴らし台: 手すりの内がわだけ
      for (i = 0; i < S.vbench.length; i++) if (inRect(x, y, S.vbench[i])) return false;
      return dv < v.r;
    }
    if (ob === false) return false;
    if (sp && sp.q[4] > 4) return false;             // 貝の砂州: 道の上だけ(ひだの岩と潮だまりは入らない)
    return null;
  }
  function ground(x, y, gg) {
    if (!S.ok) return null;
    if (gg !== undefined && gg > S.FZ + 8) return null;
    var dc = Math.hypot(x - S.CX, y - S.CY); if (dc < S.RP) return S.FZ + (dc < S.PR + 0.4 ? S.moundH(dc) : 0);
    var v = S.MV; if (Math.hypot(x - v.x, y - v.y) < v.r + 0.5) return v.h;
    var ob = onBridge(x, y); if (ob !== null && ob !== false) return ob;
    var sp = spitAt(x, y); if (sp && sp.d < S.PWH + 0.3) return sp.q[3] + 0.05;
    if (onLink(x, y)) return H.hTerrain(x, y);
    return null;
  }

  // ================= 島に差しこむ =================
  var inside = '';
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: 'ツリー',
    build: function (host) { H = host; THREE = host.THREE; if (D && !built) buildAll(); },
    night: function (n) { NIGHT = n; if (S.nightFn) S.nightFn(n); if (KOBJ && KOBJ.night) KOBJ.night(n); },
    tick: function (dt, tt) {
      if (!S.ok) return;
      var p = H.getPos ? H.getPos() : null;
      if (S.leafMesh) {        // 遠くから見るときは 葉の房を へらして軽く(近づくと 全部)
        var cd = Math.hypot(H.camera.position.x - S.CX, -H.camera.position.z - S.CY), want = Math.round(S.leaves * clamp(1.25 - cd / 1600, 0.6, 1));
        if (want !== S.leafMesh.count) S.leafMesh.count = want;
      }
      if (p && p.view === 'walk') {
        var where = Math.hypot(p.x - S.CX, p.y - S.CY) < S.RP + 2 ? 'tree' : (Math.hypot(p.x - S.MV.x, p.y - S.MV.y) < S.MV.r + 2 ? 'view' : '');
        if (where && where !== inside && H.hint) H.hint(where === 'tree' ? '🌲 まつりの岬 ・ 大きな杉の木(高さ ' + Math.round(S.HT) + 'm ・ いまも育っています)' : '🌅 見晴らしの岬 ・ 山・タワー・大きな木・夕日');
        inside = where;
      }
      if (KOBJ && KOBJ.tick) { try { KOBJ.tick(dt, tt); } catch (e) { console.error('飾り tick', e); KOBJ.tick = null; } }
    },
    walk: walk, ground: ground,
    noTree: function (x, y) { var c = D && D['中心']; if (c && Math.hypot(x - c[0], y - c[1]) < 85) return true; if (MT) { var v = MT['見晴らし台']['中心']; if (Math.hypot(x - v[0], y - v[1]) < 26) return true; var r = spitAt(x, y); if (r && r.d < r.q[2] / 2 + 6) return true; } return false; },
    info: function () { return { ok: S.ok, tri: Math.round(TRI), treeTri: S.treeTri, leaves: S.leaves, branches: S.branches, clouds: S.clouds, tiers: S.tiers, height: S.HT, nen: S.nen, floor: S.FZ, ground: S.hRange, kazari: S.kazari, deco: KOBJ && KOBJ.info ? KOBJ.info() : null }; }
  });
  S.kazariSet = function (n) { return setKazari(n); };
  window.OBRA_tree = function () { S.dbg = KOBJ && KOBJ.dbg ? KOBJ.dbg : function () {}; S.U = KOBJ && KOBJ.U; S.pts = KOBJ && KOBJ.pts; S.kazari_ = KOBJ; S.kazari = S.kazari; return S; };
})();
