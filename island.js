/* オブラ・エテルナ 土台の島(試し 第2版)── スマホで歩ける 3D
   three.js r187(egakikata/lib/three.min.js・dougu/three-build で作る)。古い iPhone でも動くよう、import や新しい書き方は使わない。
   座標: データは x=東・y=北(メートル)。three.js では (x, 高さ, -y) に置く。 */
(function () {
  'use strict';
  var app = document.getElementById('app');
  var statusEl = document.getElementById('status');
  var startBtn = document.getElementById('start');
  function fail(msg) {
    document.getElementById('intro').hidden = true;
    document.getElementById('fallback').hidden = false;
    if (msg) document.getElementById('fallbackMsg').textContent = msg;
  }
  function say(t) { if (statusEl) statusEl.textContent = t; }
  if (!window.THREE || !THREE.OrbitControls) { fail('3D の部品を読み込めませんでした。島の地図をごらんください。'); return; }

  var renderer;
  try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); }
  catch (e) { fail(); return; }
  var small = Math.min(window.innerWidth, window.innerHeight) < 600;
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, small ? 2 : 1.75));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  app.appendChild(renderer.domElement);

  var scene = new THREE.Scene();
  var camera = new THREE.PerspectiveCamera(60, 1, 0.3, 12000);
  camera.rotation.order = 'YXZ';

  // ---------- 読み込み ----------
  var W, T6, WALK, NX, NY, B;
  // 2026-12-19 読み込み画面(ノブさん「時間がかかるなら、だいたいの時間と、裏で動いていることを ちゃんと出したい」)
  //   受け取った量を 少しずつ数えて、はじめの画面の 進み具合(OBRA_yomi・index.html)に 知らせる
  var YOMI = window.OBRA_yomi || null, OOK = (window.OBRA_OOKISA && OBRA_OOKISA.f) || {}, GOT = {};
  function ySet(ph, fr, tx) { if (YOMI) { try { YOMI.set(ph, fr, tx); } catch (e) {} } }
  function yGot(u, n) {
    var k = u.split('?')[0]; GOT[k] = n;
    var want = 0, have = 0; DATA_FILES.forEach(function (f) { var w = OOK[f] || 200000; want += w; have += Math.min(w, GOT[f] || 0); });
    ySet('de', have / want, '島の地図と地形を受け取っています…' + (have > 3e5 ? '(' + (have / 1e6).toFixed(1) + ' / ' + (want / 1e6).toFixed(1) + 'MB)' : ''));
  }
  function getText(u) {
    return fetch(u).then(function (r) {
      if (!r.ok) throw new Error(u);
      if (!r.body || !r.body.getReader || !window.TextDecoder) return r.text().then(function (t) { yGot(u, t.length); return t; });
      var rd = r.body.getReader(), parts = [], n = 0;
      return (function pump() {
        return rd.read().then(function (c) {
          if (c.done) { var all = new Uint8Array(n), o = 0; parts.forEach(function (p) { all.set(p, o); o += p.length; }); yGot(u, n); return new TextDecoder('utf-8').decode(all); }
          parts.push(c.value); n += c.value.length; yGot(u, n); return pump();
        });
      })();
    });
  }
  function getImg(u) {
    return new Promise(function (ok, ng) { var im = new Image(); im.onload = function () { yGot(u, OOK[u] || 100000); ok(im); }; im.onerror = function () { ng(new Error(u)); }; im.src = u; });
  }
  var DATA_FILES = ['world.json', 'terrain.b64.txt', 'walk.png', 'ground.jpg', 'mini.jpg', 'minna/kukaku.json', 'minna/buildings.json', 'tower.json', 'kyoto.json', 'umi.json', 'chika_kei.json', 'chika.b64.txt'];
  // みんなの区画: ふだんは本番の設計書、?shitami=<合いことばの札> のときは その人の試し版
  var QS = (function () { var o = {}; (location.search || '').replace(/^\?/, '').split('&').forEach(function (kv) { var a = kv.split('='); if (a[0]) o[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); }); return o; })();
  // 2026-12-01 かるいモード(友だちのスマホで「重くて、少し歩くとスタート画面に戻る」= 記憶が足りずに読みこみ直し)
  //   スマホ(指でさわる画面・小さい画面)か ?karui=1 のとき。?karui=0 で いつもの細かさ。
  //   模様の絵を 512 までに縮める・画面の細かさを 1.25 倍まで・影の細かさを 1024 に。
  var KARUI = QS.karui === '1' || (QS.karui !== '0' && (small || !!(window.matchMedia && matchMedia('(pointer: coarse)').matches)));
  if (KARUI) renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
  // 2026-12-01 模様係(moyou.js): 模様を あずかって、描く側に置く量を 予算の中に おさめる。使えない端末・?moyou=0 では 今までの道(下の keiryou が 縮める)
  var MOYOU = false;
  try { MOYOU = !!(window.OBRA_moyou && OBRA_moyou.hajime({ THREE: THREE, renderer: renderer, scene: scene, camera: camera, karui: KARUI, qs: QS })); } catch (e) { MOYOU = false; console.error(e); }
  var minnaSrc = /^[a-z0-9-]{6,40}$/.test(QS.shitami || '') ? 'minna/shitami/' + QS.shitami + '.json' : 'minna/buildings.json';
  function optText(u, dflt) { return getText(u + '?t=' + Date.now()).catch(function () { return dflt; }); }
  // 2026-12-19 地下のデータ(約5MB)は 毎回 ?t= をつけて 取り直していた → 置き場の決まり(ETag)で、変わっていなければ 2回目からは 受け取らない
  function optTextC(u, dflt) { return getText(u).catch(function () { return dflt; }); }
  ySet('de', 0, '島の地図と地形を受け取っています…');
  Promise.all([getText('world.json'), getText('terrain.b64.txt'), getImg('walk.png'), getImg('ground.jpg'), getImg('mini.jpg'),
    optText('minna/kukaku.json', ''), optText(minnaSrc, '{"buildings":[]}'), getText('tower.json'), getText('kyoto.json'), getText('umi.json'), optTextC('chika_kei.json', ''), optTextC('chika.b64.txt', '')])
    .then(function (r) {
      W = JSON.parse(r[0]);
      window.OBRA_SEKKEI = { tower: JSON.parse(r[7]), kyoto: JSON.parse(r[8]), umi: JSON.parse(r[9]), chika: { kei: r[10] ? JSON.parse(r[10]) : null, mesh: r[11] || '' } };   // 町とタワーの設計図(sekkeizu/machi)
      if (window.OBRA_minna) { try { OBRA_minna.prep(W, r[5], r[6]); } catch (e) { console.error(e); } }
      var bin = atob(r[1].replace(/\s+/g, '')), buf = new ArrayBuffer(bin.length), u8 = new Uint8Array(buf);
      for (var i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      T6 = new Int16Array(buf); NX = W.nx6; NY = W.ny6; B = W.bounds;
      var cv = document.createElement('canvas'); cv.width = r[2].width; cv.height = r[2].height;
      var cx = cv.getContext('2d'); cx.drawImage(r[2], 0, 0);
      WALK = cx.getImageData(0, 0, cv.width, cv.height).data;
      if (!YOMI) say('島を組み立てています…'); ySet('ku', 0, '島を組み立てています…');
      setTimeout(function () {
        try { build(r[3], r[4], function () {
          try { keiryou(); } catch (e) { console.error(e); }
          BUILT = true; say(''); startBtn.disabled = false; if (YOMI) { try { YOMI.done(); } catch (e) {} }
        }); } catch (e) { console.error(e); fail('島を組み立てられませんでした。島の地図をごらんください。'); return; }
      }, 30);
    })
    .catch(function (e) { console.error(e); fail('島のデータを読み込めませんでした。島の地図をごらんください。'); });

  // ---------- 高さ・歩ける所 ----------
  function hTerrain(x, y) {
    var fx = (x - B[0]) / 6, fy = (y - B[2]) / 6;
    var i = Math.max(0, Math.min(NX - 2, Math.floor(fx))), j = Math.max(0, Math.min(NY - 2, Math.floor(fy)));
    var tx = Math.max(0, Math.min(1, fx - i)), ty = Math.max(0, Math.min(1, fy - j));
    var a = T6[j * NX + i], b = T6[j * NX + i + 1], c = T6[(j + 1) * NX + i], d = T6[(j + 1) * NX + i + 1];
    return (a * (1 - tx) * (1 - ty) + b * tx * (1 - ty) + c * (1 - tx) * ty + d * tx * ty) / 10;
  }
  function px(x, y) {
    var u = Math.round((x - B[0]) / W.px), v = Math.round((B[3] - y) / W.px);
    if (u < 0 || v < 0 || u >= W.walkW || v >= W.walkH) return -1;
    return (v * W.walkW + u) * 4;
  }
  function canWalk(x, y, g) {
    var pw = plug('walk', x, y, g); if (pw !== null) return pw;
    if (window.OBRA_minna) { var m = OBRA_minna.walk(x, y, g); if (m !== null) return m; }
    if (window.OBRA_chikei && chikeiReady) { var c = OBRA_chikei.walk(x, y, g); if (c !== null) return c; }   // タワー・迷路・新しい町
    var F = W.foot;   // 2026-11-30 総点検: 洞窟の前の木の橋の手すり(前は 手すりの外へ出て 2.4m 下の浜へ落ちられた)
    if (g !== undefined && g > F.top - 0.8 && x > F.x0 + 0.3 && x < F.x1 - 0.3 && Math.abs(y - F.y) > F.w / 2 - 0.3 && Math.abs(y - F.y) < F.w / 2 + 2.5) return false;
    var k = px(x, y); if (k < 0 || WALK[k] <= 128) return plug('walkSoft', x, y, g) === true;   // 2026-12-14 歩く地図のずれ(通りの上の見えない壁)は 部品が「ここは通り」と答えれば歩ける
    if (WALK[k + 1] <= 60 && WALK[k + 2] <= 128 && hTerrain(x, y) < -0.25) { var fl = plug('ground', x, y, g); if (fl === null || fl < 0.3) return false; }   // 2026-11-30 総点検: 水の中(川・入り江・運河の底)には入らない(部品が床を置いている所は べつ)。歩く地図の岸のふちの1マスが 水の上まで はみ出していた
    return true;
  }
  function ground(x, y, g) {
    var pg = plug('ground', x, y, g); if (pg !== null) return pg;
    if (window.OBRA_minna && OBRA_minna.ground) { var mg = OBRA_minna.ground(x, y, g); if (mg !== null) return mg; }   // お店の中(床・階段・上の階)
    if (window.OBRA_chikei && chikeiReady) { var cg = OBRA_chikei.ground(x, y, g); if (cg !== null) return cg; }
    var fs = footStep(x, y); if (fs !== null) return fs;      // 洞窟の前の木の橋の 両はしの段々
    var k = px(x, y);
    if (k >= 0) {
      if (WALK[k + 1] > 200) return 6.4;            // 道の橋
      if (WALK[k + 1] > 60) return W.foot.top;      // 洞窟の前の木の橋
      if (WALK[k + 2] > 128) return W.hill[2];      // 展望の丘の台
    }
    return hTerrain(x, y);
  }
  // 2026-11-30 総点検(つなぎ目): 洞窟の前の木の橋は 両はしが 地面より 0.9m 高い段になっていた → 木の段々(3段)で 地面へ下りる
  var FOOT_ST = 2.4;
  function footStep(x, y) {
    var F = W.foot; if (Math.abs(y - F.y) > F.w / 2 - 0.15) return null;
    var e = x < F.x0 ? F.x0 - x : (x > F.x1 ? x - F.x1 : -1); if (e < 0 || e > FOOT_ST) return null;
    var ex = x < F.x0 ? F.x0 - FOOT_ST : F.x1 + FOOT_ST, he = hTerrain(ex, F.y); if (he > F.top - 0.3) return null;
    return Math.max(hTerrain(x, y), F.top - (F.top - he) * Math.ceil(e / FOOT_ST * 3 - 0.001) / 3);
  }
  function nearestWalk(x, y) {
    for (var r = 0; r < 120; r += 1.5) {
      for (var a = 0; a < 360; a += (r ? 10 : 360)) {
        var qx = x + r * Math.cos(a * Math.PI / 180), qy = y + r * Math.sin(a * Math.PI / 180);
        if (canWalk(qx, qy) && canWalk(qx, qy, ground(qx, qy))) return [qx, qy];   // 2026-11-30 総点検: 高さも入れて確かめる(小さい地図で タワーの幹の中に降りて 動けなくなった)
      }
    }
    return [x, y];
  }
  function V(x, y, h) { return new THREE.Vector3(x, h, -y); }
  var chikeiReady = false;

  // ---------- 絵(キャンバスで作る模様) ----------
  function canvasTex(w, h, draw, repeat) {
    var c = document.createElement('canvas'); c.width = w; c.height = h;
    draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c);
    if (repeat) { t.wrapS = t.wrapT = THREE.RepeatWrapping; }
    t.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    return t;
  }
  function noiseTex() {
    return canvasTex(256, 256, function (g, w, h) {
      var im = g.createImageData(w, h), d = im.data;
      for (var i = 0; i < w * h; i++) { var v = 150 + Math.random() * 105; d[i * 4] = d[i * 4 + 1] = d[i * 4 + 2] = v; d[i * 4 + 3] = 255; }
      g.putImageData(im, 0, 0); g.globalAlpha = 0.5; g.filter && (g.filter = 'blur(1px)'); g.drawImage(g.canvas, 0, 0);
    }, true);
  }
  // 1枚 = 横 3m × 縦 3m(1階分)
  function machiyaTex(emit) {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = emit ? '#000' : '#efe7d6'; g.fillRect(0, 0, w, h);                    // 白壁
      if (!emit) { g.fillStyle = '#3b2a1e'; g.fillRect(0, h * 0.86, w, h * 0.14); g.fillRect(0, 0, w, h * 0.05); }  // 腰板・梁
      g.fillStyle = emit ? '#ffcf8a' : '#2a1d14'; g.fillRect(w * 0.12, h * 0.2, w * 0.76, h * 0.6);                // 格子の奥
      if (!emit) {
        g.fillStyle = '#8a5a3b';
        for (var x = w * 0.12; x < w * 0.88; x += 11) g.fillRect(x, h * 0.2, 6, h * 0.6);                            // 格子
        g.fillRect(w * 0.12, h * 0.2, w * 0.76, 7); g.fillRect(w * 0.12, h * 0.77, w * 0.76, 7);
      } else {
        g.fillStyle = '#000'; for (var x2 = w * 0.12; x2 < w * 0.88; x2 += 11) g.fillRect(x2, h * 0.2, 6, h * 0.6);
      }
    }, true);
  }
  function shopTex(emit) {
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = emit ? '#000' : '#f4efe6'; g.fillRect(0, 0, w, h);
      if (!emit) { g.fillStyle = 'rgba(0,0,0,.08)'; g.fillRect(0, h * 0.92, w, h * 0.08); }
      g.fillStyle = emit ? '#ffe2a8' : '#33475e'; g.fillRect(w * 0.16, h * 0.18, w * 0.68, h * 0.56);              // 窓
      if (!emit) {
        g.fillStyle = 'rgba(255,255,255,.25)'; g.fillRect(w * 0.18, h * 0.2, w * 0.2, h * 0.52);
        g.fillStyle = '#e8e0d0'; g.fillRect(w * 0.49, h * 0.18, 6, h * 0.56); g.fillRect(w * 0.16, h * 0.45, w * 0.68, 5);
        g.fillStyle = 'rgba(0,0,0,.25)'; g.fillRect(w * 0.13, h * 0.74, w * 0.74, 8);                                  // 窓台
      }
    }, true);
  }
  function roofTex() {
    return canvasTex(128, 128, function (g, w, h) {
      g.fillStyle = '#aab0bc'; g.fillRect(0, 0, w, h);
      g.fillStyle = '#6c7380'; for (var y = 0; y < h; y += 16) g.fillRect(0, y, w, 4);
      g.fillStyle = '#8e95a2'; for (var x = 0; x < w; x += 10) g.fillRect(x, 0, 2, h);
    }, true);
  }

  // ---------- まとめて作る形(たくさんの箱を1つの形にする) ----------
  function Geo() { this.p = []; this.n = []; this.u = []; this.c = []; }
  Geo.prototype.tri = function (a, b, c, na, ua, ub, uc, col) {
    this.p.push(a.x, a.y, a.z, b.x, b.y, b.z, c.x, c.y, c.z);
    for (var i = 0; i < 3; i++) { this.n.push(na.x, na.y, na.z); this.c.push(col[0], col[1], col[2]); }
    this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };
  Geo.prototype.quad = function (a, b, c, d, ua, ub, uc, ud, col) {
    var n = new THREE.Vector3().subVectors(b, a).cross(new THREE.Vector3().subVectors(d, a)).normalize();
    this.tri(a, b, c, n, ua, ub, uc, col); this.tri(a, c, d, n, ua, uc, ud, col);
  };
  Geo.prototype.mesh = function (mat) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    this.p = []; this.n = []; this.u = []; this.c = [];      // 2026-12-01 組み立ての材料は もう使わないので捨てる(スマホの記憶のため)
    var m = new THREE.Mesh(g, mat); m.castShadow = true; m.receiveShadow = true; return m;
  };
  // 箱: 壁は walls に(模様つき)、上の面は tops に
  function boxCorners(cx, cy, w, d, rot) {
    var c = Math.cos(rot), s = Math.sin(rot), out = [];
    [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].forEach(function (q) { out.push([cx + q[0] * c - q[1] * s, cy + q[0] * s + q[1] * c]); });
    return out;
  }
  function box(walls, tops, cx, cy, y0, y1, w, d, rot, col, vBase, topCol) {
    var k = boxCorners(cx, cy, w, d, rot), len = [w, d, w, d];
    var v0 = (y0 - vBase) / 3, v1 = (y1 - vBase) / 3;
    for (var i = 0; i < 4; i++) {
      var a = k[i], b = k[(i + 1) % 4], L = len[i] / 3;
      walls.quad(V(a[0], a[1], y0), V(b[0], b[1], y0), V(b[0], b[1], y1), V(a[0], a[1], y1), [0, v0], [L, v0], [L, v1], [0, v1], col);
    }
    if (tops) tops.quad(V(k[0][0], k[0][1], y1), V(k[1][0], k[1][1], y1), V(k[2][0], k[2][1], y1), V(k[3][0], k[3][1], y1), [0, 0], [1, 0], [1, 1], [0, 1], topCol || col);
  }
  // 切妻屋根(棟は w の向き)
  function gable(roofs, ends, cx, cy, y0, w, d, rh, rot, col, endCol) {
    var e = 0.6, k = boxCorners(cx, cy, w + 2 * e, d + 2 * e, rot);
    var c = Math.cos(rot), s = Math.sin(rot);
    var r1 = [cx - (w / 2 + e) * c, cy - (w / 2 + e) * s], r2 = [cx + (w / 2 + e) * c, cy + (w / 2 + e) * s];
    var top = y0 + rh, sl = Math.sqrt((d / 2 + e) * (d / 2 + e) + rh * rh) / 1.5, L = (w + 2 * e) / 3;
    roofs.quad(V(k[0][0], k[0][1], y0 - 0.2), V(k[1][0], k[1][1], y0 - 0.2), V(r2[0], r2[1], top), V(r1[0], r1[1], top), [0, 0], [L, 0], [L, sl], [0, sl], col);
    roofs.quad(V(k[2][0], k[2][1], y0 - 0.2), V(k[3][0], k[3][1], y0 - 0.2), V(r1[0], r1[1], top), V(r2[0], r2[1], top), [0, 0], [L, 0], [L, sl], [0, sl], col);
    var kk = boxCorners(cx, cy, w, d, rot);
    var n1 = new THREE.Vector3(-c, 0, s), n2 = new THREE.Vector3(c, 0, -s);
    ends.tri(V(kk[3][0], kk[3][1], y0), V(kk[0][0], kk[0][1], y0), V(cx - (w / 2) * c, cy - (w / 2) * s, top - 0.3), n1, [0, 0], [1, 0], [0.5, 1], endCol);
    ends.tri(V(kk[1][0], kk[1][1], y0), V(kk[2][0], kk[2][1], y0), V(cx + (w / 2) * c, cy + (w / 2) * s, top - 0.3), n2, [0, 0], [1, 0], [0.5, 1], endCol);
  }
  function hex(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }

  // ---------- 光と空 ----------
  var hemi = new THREE.HemisphereLight(0xdfeaff, 0x5a5040, 0.75); scene.add(hemi);
  var sun = new THREE.DirectionalLight(0xffffff, 1.6);
  sun.castShadow = true; sun.shadow.mapSize.set(small || KARUI ? 1024 : 2048, small || KARUI ? 1024 : 2048);
  var scam = sun.shadow.camera; scam.left = -95; scam.right = 95; scam.top = 95; scam.bottom = -95; scam.near = 10; scam.far = 900;
  sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.4;
  scene.add(sun); scene.add(sun.target);
  var skyU = { top: { value: new THREE.Color() }, hor: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3() }, glowP: { value: 8 } };
  var sky = new THREE.Mesh(new THREE.SphereGeometry(9000, 32, 16), new THREE.ShaderMaterial({
    uniforms: skyU, side: THREE.BackSide, depthWrite: false, fog: false,
    vertexShader: 'varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 hor; uniform vec3 glow; uniform vec3 sunDir; uniform float glowP; varying vec3 vD;' +
      'void main(){ float h = max(vD.y, 0.0); vec3 c = mix(hor, top, pow(h, 0.55)); if (vD.y < 0.0) c = hor*0.92;' +
      ' float s = max(dot(normalize(vD), sunDir), 0.0); c += glow * (pow(s, glowP)*0.9 + pow(s, 600.0)*3.0);' +
      ' gl_FragColor = vec4(c, 1.0); }'
  }));
  sky.renderOrder = -2; scene.add(sky);
  var sunDisc = new THREE.Mesh(new THREE.SphereGeometry(44, 20, 12), new THREE.MeshBasicMaterial({ color: 0xfff1cc, fog: false }));
  scene.add(sunDisc);
  var starGeo = new THREE.BufferGeometry(), sp = [];
  for (var si = 0; si < 1600; si++) {
    var th = Math.random() * Math.PI * 2, ph = Math.acos(Math.random() * 0.95);
    sp.push(8500 * Math.sin(ph) * Math.cos(th), 8500 * Math.cos(ph), 8500 * Math.sin(ph) * Math.sin(th));
  }
  starGeo.setAttribute('position', new THREE.Float32BufferAttribute(sp, 3));
  var stars = new THREE.Points(starGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 1.7, sizeAttenuation: false, transparent: true, opacity: 0, fog: false }));
  scene.add(stars);

  // 差しこみ部品(2026-11-30): 空・山・名所・人・町 などは別のファイルで作り、ここに入る
  //   window.OBRA_PLUGINS.push({ name, build(host), time(name, L), night(n), tick(dt, tt), walk(x,y,g), ground(x,y,g), replacesMountain, replacesArena, replacesHub, mini(ctx, toPx, w), indoor(x,y,g) })   // mini = 右下の小さい地図に描く(2026-12-06)
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  function plug(fn, a, b, c) { var P = window.OBRA_PLUGINS; for (var i = 0; i < P.length; i++) { if (P[i][fn] && P[i]._ok) { try { var r = P[i][fn](a, b, c); if (r !== undefined && r !== null && (fn === 'walk' || fn === 'ground' || fn === 'walkSoft')) return r; } catch (e) { console.error(P[i].name, fn, e); } } } return null; }
  function plugHas(flag) { return window.OBRA_PLUGINS.some(function (q) { return q[flag]; }); }
  var glowMats = [];      // 夜に光るもの
  function glow(mat, k) { mat.userData.k = k; glowMats.push(mat); return mat; }
  var mountain = null, mountainBase = null, water = null, portal = null, portalGlow = null, caveLight = null;

  // ---------- 組み立て ----------
  // 2026-12-19 組み立てを 小分けにして、あいだで 画面を描かせる(進み具合が 止まって見えないように)。
  //   見えていない(ほかのタブ)ときは 待たずに すぐ次へ(タイマーが ゆっくりになるため)
  var BUILT = false, KU_LOG = [];
  function yieldThen(fn) {
    if (document.hidden || !window.requestAnimationFrame) {
      if (window.MessageChannel) { var mc = new MessageChannel(); mc.port1.onmessage = function () { fn(); }; mc.port2.postMessage(0); } else setTimeout(fn, 0);
      return;
    }
    requestAnimationFrame(function () { setTimeout(fn, 0); });
  }
  function runSteps(steps, done) {
    var i = 0, wAll = 0, wDone = 0;   // st[3] = かかる時間の重み(はかった値から。ふつうは 1)
    steps.forEach(function (st) { wAll += st[3] || 1; });
    (function next() {
      if (i >= steps.length) { done(); return; }
      var st = steps[i++];
      ySet('ku', wDone / wAll, st[0]); wDone += st[3] || 1;
      yieldThen(function () {
        var a = performance.now();
        try { st[1](); } catch (e) { console.error(st[0], e); if (st[2]) { fail('島を組み立てられませんでした。島の地図をごらんください。'); return; } }
        KU_LOG.push([st[0], Math.round(performance.now() - a)]);
        next();
      });
    })();
  }
  function build(groundImg, miniImg, done) {
    var detail = noiseTex();
    // 地面
    var g = new THREE.BufferGeometry(), pos = new Float32Array(NX * NY * 3), uv = new Float32Array(NX * NY * 2);
    for (var j = 0; j < NY; j++) for (var i = 0; i < NX; i++) {
      var k = j * NX + i, x = B[0] + i * 6, y = B[2] + j * 6;
      pos[k * 3] = x; pos[k * 3 + 1] = T6[k] / 10; pos[k * 3 + 2] = -y;
      uv[k * 2] = i / (NX - 1); uv[k * 2 + 1] = j / (NY - 1);
    }
    var idx = new Uint32Array((NX - 1) * (NY - 1) * 6), q = 0;
    // 地下の鍾乳洞の入口: 山の斜面に穴をあける(穴のところは eiga.js の岩の顔が見える)
    var HO = window.OBRA_SEKKEI && OBRA_SEKKEI.chika && OBRA_SEKKEI.chika.kei ? OBRA_SEKKEI.chika.kei.entrance.hole : null, CIh = W.cine;
    function inHole(x, y) {
      if (!HO || !CIh) return false;
      var hux = Math.cos(CIh.a), huy = Math.sin(CIh.a), dx = x - (CIh.hx + hux * CIh.rm), dy = y - (CIh.hy + huy * CIh.rm);
      var la = -(dx * hux + dy * huy), lb = -dx * huy + dy * hux; if (la > HO.a[0] && la < HO.a[1] && Math.abs(lb) < HO.b) return true;
      var SK = OBRA_SEKKEI.chika.kei.skylight; return !!SK && Math.hypot(x - SK.c[0], y - SK.c[1]) < SK.hole;   // 光の天窓の穴
    }
    for (j = 0; j < NY - 1; j++) for (i = 0; i < NX - 1; i++) {
      var a = j * NX + i, b = a + 1, c = a + NX, d = c + 1;
      if (inHole(B[0] + i * 6 + 3, B[2] + j * 6 + 3)) continue;
      idx[q++] = a; idx[q++] = b; idx[q++] = d; idx[q++] = a; idx[q++] = d; idx[q++] = c;
    }
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    g.setIndex(new THREE.BufferAttribute(idx.subarray(0, q), 1));
    g.computeVertexNormals();
    var gt = new THREE.Texture(groundImg); gt.needsUpdate = true; gt.colorSpace = THREE.SRGBColorSpace;
    gt.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
    var gm = new THREE.MeshLambertMaterial({ map: gt, color: 0xdcdcdc });
    gm.onBeforeCompile = function (sh) {
      sh.uniforms.detail = { value: detail };
      sh.vertexShader = 'varying vec2 vDW;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vDW = (modelMatrix * vec4(transformed, 1.0)).xz;');
      sh.fragmentShader = 'uniform sampler2D detail; varying vec2 vDW;\n' + sh.fragmentShader.replace('#include <map_fragment>',
        '#include <map_fragment>\n float dn = texture2D(detail, vDW / 2.7).r * 0.55 + texture2D(detail, vDW / 23.0).r * 0.45; diffuseColor.rgb *= 0.78 + 0.34 * dn;');
    };
    var land = new THREE.Mesh(g, gm); land.receiveShadow = true; land.name = 'shima-jimen'; scene.add(land);

    // 海(島の下の地面が透けて、浅い所は明るく見える)
    var wn = canvasTex(256, 256, function (gg, w, h) {
      var im = gg.createImageData(w, h), dd = im.data;
      for (var yy = 0; yy < h; yy++) for (var xx = 0; xx < w; xx++) {
        var nx = Math.sin(xx / w * Math.PI * 8 + Math.sin(yy / h * Math.PI * 6) * 1.3) * 0.5 + Math.sin((xx + yy) / w * Math.PI * 14) * 0.25;
        var ny = Math.cos(yy / h * Math.PI * 10 + Math.sin(xx / w * Math.PI * 4)) * 0.5 + Math.cos((xx - yy) / w * Math.PI * 12) * 0.25;
        var o = (yy * w + xx) * 4; dd[o] = 128 + nx * 60; dd[o + 1] = 128 + ny * 60; dd[o + 2] = 255; dd[o + 3] = 255;
      }
      gg.putImageData(im, 0, 0);
    }, true);
    wn.repeat.set(900, 900);
    water = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000), new THREE.MeshPhongMaterial({
      color: 0x1aa3b4, specular: 0x99aabb, shininess: 90, transparent: true, opacity: 0.74, normalMap: wn, normalScale: new THREE.Vector2(0.35, 0.35), depthWrite: false }));
    water.rotation.x = -Math.PI / 2; water.position.y = 0.05; water.receiveShadow = true; water.renderOrder = 1; water.userData.sea = true; scene.add(water);   // sea: 地下にいる間は隠す(eiga.js)
    var seabed = new THREE.Mesh(new THREE.PlaneGeometry(30000, 30000), new THREE.MeshBasicMaterial({ color: 0x0d3f63 }));
    seabed.rotation.x = -Math.PI / 2; seabed.position.y = -46; seabed.userData.sea = true; scene.add(seabed);

    var tagAt = scene.children.length, HOST;
    function tagNew(nm) { for (var ti = tagAt; ti < scene.children.length; ti++) if (!scene.children[ti].userData.bu) scene.children[ti].userData.bu = nm; tagAt = scene.children.length; }   // 確かめ用: どの部品が描いた物か(重さの調べ dougu/tests/zen_bunseki.py)
    var NICE = { hito: '島の人たち', machi: '町並み', sora: '空', yama: '山の景色', med: '地中海の町', shima_xmas: '季節の飾り', kaisha: '島の会社', '区画読みこみ係': 'みんなの区画',
      'ゲンさん': '工事の人たち', 'タケさん': '工事の人たち', '1階': '島の会社', '2階': '島の会社', '落とし穴うめ': '地面の仕上げ', 'みんなと記念撮影': '記念撮影', 'なかま': 'ほかの人と会う しくみ' };
    function nice(nm) { nm = String(nm || '').replace(/[（(].*$/, ''); if (NICE[nm]) return NICE[nm]; return /[ぁ-んァ-ン一-龥]/.test(nm) ? nm : 'まわりの物'; }
    var steps = [
      ['山を組み立てています…', function () { if (!plugHas('replacesMountain')) buildMountain(); else mountain = { dummy: true }; tagNew('山'); }, true],
      ['町を組み立てています…', function () { buildTown(); tagNew('町(島)'); }, true],
      ['目じるしを置いています…', function () { buildLandmarks(); tagNew('目印(島)'); }, true],
      ['木を植えています…', function () { buildTrees(); tagNew('木(島)'); }],
      ['街灯をともしています…', function () { buildLamps(); tagNew('街灯(島)'); }],
      ['タワー・崖の迷路・地下の鍾乳洞を作っています…(いちばん時間がかかります)', function () {
    if (window.OBRA_chikei) { try { OBRA_chikei.build({ THREE: THREE, scene: scene, Geo: Geo, V: V, hex: hex, glow: glow, hTerrain: hTerrain, W: W, camera: camera, renderer: renderer, getPos: hostPos, teleport: hostTeleport, setG: hostSetG, setPos: hostSetPos, look: function (yw, pt) { yaw = yw; if (pt !== undefined) pitch = pt; }, hint: function (t) { showHint(t); } }); chikeiReady = true; } catch (e) { console.error(e); } }
        tagNew('地形の部品(chikei)'); }, false, 9],
      ['みんなの区画を並べています…', function () {
    if (window.OBRA_minna) { try { OBRA_minna.build({ THREE: THREE, scene: scene, Geo: Geo, V: V, hex: hex, glow: glow, hTerrain: hTerrain, camera: camera, getPos: hostPos, teleport: hostTeleport, look: function (yw) { yaw = yw; } }); } catch (e) { console.error(e); } }
      HOST = { THREE: THREE, scene: scene, Geo: Geo, V: V, hex: hex, glow: glow, hTerrain: hTerrain, ground: ground, canWalk: canWalk, W: W, camera: camera, renderer: renderer,
      getPos: hostPos, teleport: hostTeleport, hint: function (t) { showHint(t); }, sun: sun, hemi: hemi, sky: sky, skyU: skyU, stars: stars, sunDisc: sunDisc, sunDir: sunDir,
      timeName: function () { return timeName; }, TIMES: TIMES, mulberry: mulberry, canvasTex: canvasTex, view: function () { return view; },
      setPos: hostSetPos, setG: hostSetG, look: function (yw, pt) { yaw = yw; if (pt !== undefined) pitch = pt; } };   // 2026-11-30 乗り物で人を動かす(あそびの島)
        tagNew('みんな'); }]
    ];
    var HEAVY = { 'ツリー': 3, shima_xmas: 2, '世界の市場': 2 };
    window.OBRA_PLUGINS.forEach(function (q) {
      steps.push([nice(q.name) + 'を組み立てています…', function () { try { q.build(HOST); q._ok = true; } catch (e) { console.error('部品', q.name, e); } tagNew(q.name || '部品'); }, false, HEAVY[q.name] || 1]);
    });
    steps.push(['仕上げ(光と色を合わせています)…', function () {
      setupMini(miniImg);
      jikanAuto(true);          // 2026-12-25 入った瞬間は 今の時刻の明るさ(昼・夕方・夜)
      setView('walk');
      goSpot('cave');
      resize();
      renderer.render(scene, camera);
    }, true, 4]);
    runSteps(steps, done);
  }

  // 西の山 ── 2026-11-26 ノブさん「手のひらを上に向けて、5本の指を曲げて何かを包みこむような形の山。
  //   中はくぼんでいる。まん中(中指)がいちばん高く、親指は反対がわからみんなを包む。親指のてっぺんは富士山のように
  //   いびつに平ら。小指はとても とがっている。ほかは ふつうの とがった山。雪が積もると美しい形に」
  //   (1/10 の大きさで 1/10 の近さに置く。島から見て奥=西に 4本の指、手前=東に 親指)
  function buildMountain() {
    var K = 1.8, MX = -3800, N = 190;
    var g = new THREE.BufferGeometry(), P = [], Ccol = [], I = [];
    var x0 = MX - 1150 * K, x1 = MX + 950 * K, y0 = -1250 * K, y1 = 1250 * K;
    // 指: 手のひらの中心からの向き(東=0)・距離・高さ・すそ野の広さ・とがり方・平らな頭
    var F = [
      { n: '中指', a: Math.PI, r: 560, h: 700, s: 350, p: 1.0, el: 1.7 },
      { n: '人さし指', a: Math.PI - 0.62, r: 540, h: 520, s: 300, p: 1.0, el: 1.6 },
      { n: '薬指', a: Math.PI + 0.6, r: 530, h: 500, s: 290, p: 1.0, el: 1.6 },
      { n: '小指', a: Math.PI + 1.12, r: 470, h: 440, s: 205, p: 0.78, el: 1.4, sharp: true },
      { n: '親指', a: 0.95, r: 420, h: 380, s: 300, p: 1.15, el: 1.5, flat: 338 }];
    F.forEach(function (f) { f.x = MX + Math.cos(f.a) * f.r * K; f.y = Math.sin(f.a) * f.r * K; f.ux = -Math.cos(f.a); f.uy = -Math.sin(f.a); });
    function fingerH(f, x, y) {
      var dx = x - f.x, dy = y - f.y, along = dx * f.ux + dy * f.uy, side = -dx * f.uy + dy * f.ux;
      var inward = along > 0 ? along / f.el : along * 1.15;        // 内がわ(手のひらのほう)へは尾根がのびる=指が曲がって包む
      var r = Math.sqrt(inward * inward + side * side) / K, pr = Math.pow(r / f.s, f.p);
      var h = f.sharp ? f.h * Math.max(0, 1 - Math.pow(r / (f.s * 1.25), 0.72)) : f.h * Math.exp(-pr * 1.6);
      if (f.flat) { var wob = 6 * Math.sin(Math.atan2(dy, dx) * 5) + 4 * Math.sin(Math.atan2(dy, dx) * 9 + 1); h = Math.min(h, f.flat + wob); if (r < 45) h -= (45 - r) * 0.35; }   // いびつに平らな頭と小さな火口
      return h;
    }
    var base = [], hs = [];
    for (var j = 0; j < N; j++) for (var i = 0; i < N; i++) {
      var x = x0 + (x1 - x0) * i / (N - 1), y = y0 + (y1 - y0) * j / (N - 1);
      var r = Math.hypot(x - MX, y) / K;
      var palm = 190 * Math.exp(-Math.pow(r / 760, 3)) - 95 * Math.exp(-Math.pow(r / 300, 2));    // 手のひら(まわりが高く、まん中はくぼむ)
      var hm = palm, nearest = null, nh = -1;
      F.forEach(function (f) { var fh = fingerH(f, x, y); if (fh > nh) { nh = fh; nearest = f; } hm = Math.max(hm, fh) + Math.max(0, Math.min(hm, fh)) * 0.04; });
      hm += 7 * Math.sin(x / 61) * Math.sin(y / 53) + 4 * Math.sin(x / 23 + y / 31);
      hm = Math.max(hm - 3, -4);
      P.push(x, hm, -y); hs.push([hm, nearest]);
    }
    for (var k = 0; k < hs.length; k++) {
      var hm2 = hs[k][0], f2 = hs[k][1], xx = P[k * 3], yy = -P[k * 3 + 2];
      var az = Math.atan2(yy - f2.y, xx - f2.x), streak = 26 * Math.sin(az * 17 + f2.a * 3) + 14 * Math.sin(az * 41);   // 雪のすじ(尾根に残り、谷で切れる)
      var snowLine = f2.h * 0.58 + streak, col;
      if (hm2 > snowLine + 18) col = [0.96, 0.97, 1.0];
      else if (hm2 > snowLine - 10) { var t = (hm2 - snowLine + 10) / 28; col = [0.5 + 0.46 * t, 0.52 + 0.45 * t, 0.58 + 0.42 * t]; }
      else if (hm2 > 95) col = [0.42, 0.44, 0.48];
      else col = [0.32, 0.42, 0.36];
      base.push(col[0], col[1], col[2]); Ccol.push(col[0], col[1], col[2]);
    }
    for (j = 0; j < N - 1; j++) for (i = 0; i < N - 1; i++) { var a = j * N + i; I.push(a, a + 1, a + N + 1, a, a + N + 1, a + N); }
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(Ccol, 3));
    g.setIndex(I); g.computeVertexNormals();
    mountain = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ vertexColors: true, fog: false }));
    mountainBase = base; scene.add(mountain);
  }
  function tintMountain(haze, amt) {
    var c = mountain.geometry.attributes.color, hz = new THREE.Color(haze);
    for (var i = 0; i < c.count; i++) {
      c.setXYZ(i, mountainBase[i * 3] * (1 - amt) + hz.r * amt, mountainBase[i * 3 + 1] * (1 - amt) + hz.g * amt, mountainBase[i * 3 + 2] * (1 - amt) + hz.b * amt);
    }
    c.needsUpdate = true;
  }

  // 町家・お店・屋台
  function buildTown() {
    var mWall = new THREE.MeshLambertMaterial({ map: machiyaTex(false), vertexColors: true, emissive: 0xffc070, emissiveMap: machiyaTex(true), emissiveIntensity: 0 });
    var mShop = new THREE.MeshLambertMaterial({ map: shopTex(false), vertexColors: true, emissive: 0xffd9a0, emissiveMap: shopTex(true), emissiveIntensity: 0 });
    var mRoof = new THREE.MeshLambertMaterial({ map: roofTex(), vertexColors: true });
    var mPlain = new THREE.MeshLambertMaterial({ vertexColors: true });
    glow(mWall, 1.1); glow(mShop, 1.0);
    [mWall.map, mShop.map, mRoof.map].forEach(function (t) { t.colorSpace = THREE.SRGBColorSpace; });
    var walls = new Geo(), roofs = new Geo(), plain = new Geo(), shops = new Geo();
    var white = [1, 1, 1], wood = [0.78, 0.62, 0.48], kawara = hex('#4a5262'), kawara2 = hex('#5a5048');
    if (!plugHas('replacesTownHouses')) W.houses.forEach(function (h) {
      var x = h[0], y = h[1], w = h[2], d = h[3], fl = h[4], rot = h[5], k = h[6];
      var z = hTerrain(x, y), hh = 3 * fl;
      box(walls, null, x, y, z - 1, z + hh, w, d, rot, k ? white : wood, z);
      gable(roofs, plain, x, y, z + hh, w, d, 2.0 + 0.4 * fl, rot, k === 3 ? kawara2 : kawara, k ? hex('#efe7d6') : hex('#a7825f'));
    });
    var SC = [hex('#f1dcb6'), hex('#d68a62'), hex('#f6f2ea'), hex('#f1dcb6'), hex('#ecc3bd')];
    var rnd = mulberry(7);
    W.shops.forEach(function (s) {
      var x = s[0], y = s[1], w = s[2], d = s[3], fl = s[4], k = s[5];
      var z = hTerrain(x, y), hh = 3 * fl, col = SC[k];
      box(shops, plain, x, y, z - 1, z + hh, w, d, 0.10472, col, z, [col[0] * 0.8, col[1] * 0.8, col[2] * 0.8]);
      box(plain, plain, x, y, z + hh, z + hh + 0.5, w + 0.3, d + 0.3, 0.10472, [col[0] * 0.85, col[1] * 0.85, col[2] * 0.85], z);  // 屋上のふち
      if (rnd() < 0.45) box(plain, plain, x, y, z + hh + 0.5, z + hh + 1.4, w * 0.5, d * 0.5, 0.10472, hex('#3f8f8a'), z);
      if (rnd() < 0.5) {   // 日よけ
        var c = Math.cos(0.10472), sn = Math.sin(0.10472), ox = x - (d / 2 + 0.7) * -sn, oy = y - (d / 2 + 0.7) * c;
        box(plain, plain, ox, oy, z + 2.6, z + 2.8, w * 0.8, 1.4, 0.10472, [hex('#d9473d'), hex('#3a5f9e'), hex('#e9b53c'), hex('#e77fa6')][Math.floor(rnd() * 4)], z);
      }
    });
    var TENT = [hex('#d9473d'), hex('#f3eee6'), hex('#e9b53c'), hex('#3a5f9e'), hex('#e77fa6')];
    var lanternPos = [];
    W.stalls.forEach(function (s) {
      var x = s[0], y = s[1], z = hTerrain(x, y);
      box(plain, plain, x, y, z, z + 1.0, 2.6, 2.2, 0, hex('#8a5a3b'), z);                    // 台
      box(plain, null, x - 1.2, y - 1.2, z, z + 2.2, 0.15, 0.15, 0, hex('#5b4330'), z);
      box(plain, null, x + 1.2, y - 1.2, z, z + 2.2, 0.15, 0.15, 0, hex('#5b4330'), z);
      box(plain, null, x - 1.2, y + 1.2, z, z + 2.2, 0.15, 0.15, 0, hex('#5b4330'), z);
      box(plain, null, x + 1.2, y + 1.2, z, z + 2.2, 0.15, 0.15, 0, hex('#5b4330'), z);
      gable(plain, plain, x, y, z + 2.2, 2.6, 2.6, 1.1, 0, TENT[s[2]], TENT[s[2]]);
      lanternPos.push([x, y + 1.9, z + 2.0]);
    });
    scene.add(walls.mesh(mWall)); scene.add(shops.mesh(mShop)); scene.add(roofs.mesh(mRoof)); scene.add(plain.mesh(mPlain));
    // ちょうちん
    var lm = glow(new THREE.MeshLambertMaterial({ color: 0xff7a4a, emissive: 0xff9a50, emissiveIntensity: 0 }), 1.6);
    var lg = new THREE.SphereGeometry(0.28, 8, 6), li = new THREE.InstancedMesh(lg, lm, lanternPos.length), mm = new THREE.Matrix4();
    lanternPos.forEach(function (p, n) { mm.makeTranslation(p[0], p[2], -p[1]); li.setMatrixAt(n, mm); });
    scene.add(li);
  }

  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  function solid(geo, col, x, y, z, opts) {
    var m = new THREE.Mesh(geo, opts && opts.mat ? opts.mat : new THREE.MeshLambertMaterial({ color: col }));
    m.position.set(x, z, -y); m.castShadow = true; m.receiveShadow = true; scene.add(m); return m;
  }

  // プラサ・マヨール・会場・塔・丘・洞窟・橋・写真の場所
  function buildLandmarks() {
    buildMayor();
    var gold = new THREE.MeshPhongMaterial({ color: 0xd9a640, specular: 0xffe0a0, shininess: 60 });

    if (!plugHas('replacesArena')) {
    // イベント会場(ふだんは閉じている)
    var AX = W.arena[0], AY = W.arena[1];
    var cream = new THREE.MeshLambertMaterial({ color: 0xefd9b4 }), copper = new THREE.MeshPhongMaterial({ color: 0x5fa391, specular: 0x335544, shininess: 30 });
    solid(new THREE.CylinderGeometry(82, 82, 16, 72), 0, AX, AY, 6 + 8, { mat: cream });
    var dome = solid(new THREE.SphereGeometry(80, 56, 18, 0, Math.PI * 2, 0, Math.PI / 2), 0, AX, AY, 22, { mat: copper });
    dome.scale.y = 0.32;
    var door = solid(new THREE.BoxGeometry(16, 11, 1.2), 0, AX, AY - 82.2, 6 + 5.5, { mat: new THREE.MeshLambertMaterial({ color: 0x3a2b22 }) });
    door.castShadow = false;
    var ring = solid(new THREE.TorusGeometry(82.4, 0.5, 6, 96), 0, AX, AY, 21, { mat: glow(new THREE.MeshLambertMaterial({ color: 0x88aacc, emissive: 0x9fd8ff, emissiveIntensity: 0 }), 1.5) });
    ring.rotation.x = Math.PI / 2;

    }
    if (!plugHas('replacesHub')) {
    // 巣の真ん中の塔(五重)
    var HX = W.hub[0], HY = W.hub[1], hz = hTerrain(HX, HY), woodM = new THREE.MeshLambertMaterial({ color: 0x8a5a3b }), kawaraM = new THREE.MeshLambertMaterial({ color: 0x3b4352 });
    for (var t = 0; t < 5; t++) {
      var s = 12 - 1.6 * t;
      var b1 = solid(new THREE.BoxGeometry(s, 5, s), 0, HX, HY, hz + t * 7 + 2.5, { mat: woodM }); b1.rotation.y = 0.3;
      var r1 = solid(new THREE.ConeGeometry((s + 4) * 0.72, 2.4, 4), 0, HX, HY, hz + t * 7 + 6.2, { mat: kawaraM }); r1.rotation.y = 0.3 + Math.PI / 4;
    }
    solid(new THREE.CylinderGeometry(0.25, 0.25, 9, 8), 0, HX, HY, hz + 39, { mat: gold });

    }
    // 展望の丘の台
    var hx = W.hill[0], hy = W.hill[1], htop = W.hill[2];
    solid(new THREE.CylinderGeometry(10, 10.5, 2, 32), 0, hx, hy, htop - 1, { mat: new THREE.MeshLambertMaterial({ color: 0xd8cbb0 }) });
    var rail = solid(new THREE.TorusGeometry(9.8, 0.07, 6, 64), 0, hx, hy, htop + 1.05, { mat: woodM }); rail.rotation.x = Math.PI / 2; rail.castShadow = false;
    for (var pi = 0; pi < 24; pi++) {
      var pa = pi / 24 * Math.PI * 2;
      if (Math.abs(((pa - Math.PI * 1.25) + Math.PI * 3) % (Math.PI * 2) - Math.PI) < 0.2) continue;   // 入口
      solid(new THREE.BoxGeometry(0.12, 1.1, 0.12), 0, hx + 9.8 * Math.cos(pa), hy + 9.8 * Math.sin(pa), htop + 0.55, { mat: woodM });
    }

    // 洞窟(到着口)── 岩のドーム。口は東。
    var cv = W.cave, rr = mulberry(3), Pp = [], Ii = [], NA = 48, NE = 12, grid = [];
    for (var e = 0; e <= NE; e++) {
      grid.push([]);
      for (var ai = 0; ai <= NA; ai++) {
        var az = ai / NA * Math.PI * 2, el = e / NE * Math.PI / 2;
        var bumpy = 1 + 0.16 * Math.sin(az * 5 + 1.3) * Math.cos(el * 3) + 0.08 * (rr() - 0.5);
        var R = cv.r * bumpy * (e === NE ? 0.2 : 1);
        var x = cv.x + R * Math.cos(az) * Math.cos(el), y = cv.y + R * Math.sin(az) * Math.cos(el), z = 1.2 + cv.h * Math.sin(el) * (0.95 + 0.1 * rr());
        grid[e].push(Pp.length / 3); Pp.push(x, z, -y);
      }
    }
    for (e = 0; e < NE; e++) for (ai = 0; ai < NA; ai++) {
      var azc = (ai + 0.5) / NA * Math.PI * 2, elc = (e + 0.5) / NE * 90;
      var dd = Math.atan2(Math.sin(azc - cv.open), Math.cos(azc - cv.open));
      if (Math.abs(dd) < cv.half && elc < 44 * Math.sqrt(Math.max(0, 1 - Math.pow(dd / cv.half, 2)))) continue;   // 口(アーチ)
      var a0 = grid[e][ai], a1 = grid[e][ai + 1], b0 = grid[e + 1][ai], b1i = grid[e + 1][ai + 1];
      Ii.push(a0, a1, b1i, a0, b1i, b0);
    }
    var cg = new THREE.BufferGeometry(); cg.setAttribute('position', new THREE.Float32BufferAttribute(Pp, 3)); cg.setIndex(Ii); cg = cg.toNonIndexed(); cg.computeVertexNormals();
    var rock = new THREE.Mesh(cg, new THREE.MeshLambertMaterial({ color: 0x6f665a, side: THREE.DoubleSide }));
    rock.castShadow = true; rock.receiveShadow = true; scene.add(rock);
    // 光の輪(インターネットからの到着口)── ROGUE PINK の色
    portal = new THREE.Mesh(new THREE.TorusGeometry(2.3, 0.17, 10, 48), new THREE.MeshBasicMaterial({ color: 0xff5aa5 }));
    portal.position.set(cv.x - 9.5, 1.6 + 2.6, -cv.y); portal.rotation.y = Math.PI / 2; scene.add(portal);
    portalGlow = new THREE.Mesh(new THREE.CircleGeometry(2.2, 40), new THREE.MeshBasicMaterial({ color: 0xffb3d6, transparent: true, opacity: 0.35, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide }));
    portalGlow.position.copy(portal.position); portalGlow.rotation.y = Math.PI / 2; scene.add(portalGlow);
    caveLight = new THREE.PointLight(0xffa0c8, 1.4, 26, 2); caveLight.position.set(cv.x - 6, 4.5, -cv.y); scene.add(caveLight);
    // 洞窟の中の足もとあかり
    var fl2 = glow(new THREE.MeshLambertMaterial({ color: 0xffd08a, emissive: 0xffc070, emissiveIntensity: 0.8 }), 1.2); fl2.userData.always = 0.8;
    for (var li = 0; li < 6; li++) {
      var la = cv.open + (li < 3 ? 1 : -1) * (0.9 + (li % 3) * 0.55);
      solid(new THREE.SphereGeometry(0.22, 8, 6), 0, cv.x + (cv.r - 1.5) * Math.cos(la), cv.y + (cv.r - 1.5) * Math.sin(la), 1.9, { mat: fl2 }).castShadow = false;
    }

    // 橋(道の石橋)
    var bridgeM = new THREE.MeshLambertMaterial({ color: 0xcbbd9f }), railM = new THREE.MeshLambertMaterial({ color: 0xb3a587 });
    if (!plugHas('replacesBridges')) W.bridges.forEach(function (b) {
      var m = solid(new THREE.BoxGeometry(b[3], 1.2, b[4]), 0, b[0], b[1], b[5] - 0.6, { mat: bridgeM }); m.rotation.y = b[2];
      [-1, 1].forEach(function (sd) {
        var ox = -Math.sin(b[2]) * (b[4] / 2 - 0.2) * sd, oy = Math.cos(b[2]) * (b[4] / 2 - 0.2) * sd;
        var r = solid(new THREE.BoxGeometry(b[3], 0.9, 0.4), 0, b[0] + ox, b[1] + oy, b[5] + 0.45, { mat: railM }); r.rotation.y = b[2];
      });
    });
    // 洞窟の前の木の橋
    var F = W.foot, fw = new THREE.MeshLambertMaterial({ color: 0x9a6b45 });
    solid(new THREE.BoxGeometry(F.x1 - F.x0, 0.4, F.w), 0, (F.x0 + F.x1) / 2, F.y, F.top - 0.2, { mat: fw });
    [-1, 1].forEach(function (sd) { solid(new THREE.BoxGeometry(F.x1 - F.x0, 0.1, 0.1), 0, (F.x0 + F.x1) / 2, F.y + sd * (F.w / 2 - 0.1), F.top + 1.0, { mat: fw }).castShadow = false; });
    for (var fx = F.x0; fx <= F.x1; fx += 3) [-1, 1].forEach(function (sd) { solid(new THREE.BoxGeometry(0.12, 1.0, 0.12), 0, fx, F.y + sd * (F.w / 2 - 0.1), F.top + 0.5, { mat: fw }); });
    [[F.x0, -1], [F.x1, 1]].forEach(function (q) {     // 両はしの 木の段々(2026-11-30 総点検)
      var ex = q[0] + q[1] * FOOT_ST, he = hTerrain(ex, F.y); if (he > F.top - 0.3) return;
      for (var st = 1; st <= 3; st++) { var top = F.top - (F.top - he) * st / 3, cxs = q[0] + q[1] * (st - 0.5) * FOOT_ST / 3, bot = Math.min(top - 0.2, hTerrain(cxs, F.y) - 0.3);
        solid(new THREE.BoxGeometry(FOOT_ST / 3, top - bot, F.w - 0.3), 0, cxs, F.y, (top + bot) / 2, { mat: fw }); }
    });

    // 記念写真の場所(木の枠と看板)
    var P = W.photo, pz = hTerrain(P.x, P.y), frame = new THREE.MeshLambertMaterial({ color: 0x6b4a32 });
    solid(new THREE.BoxGeometry(0.35, 4.2, 0.35), 0, P.x - 2.4, P.y, pz + 2.1, { mat: frame });
    solid(new THREE.BoxGeometry(0.35, 4.2, 0.35), 0, P.x + 2.4, P.y, pz + 2.1, { mat: frame });
    solid(new THREE.BoxGeometry(5.2, 0.35, 0.35), 0, P.x, P.y, pz + 4.2, { mat: frame });
    var signTex = canvasTex(512, 128, function (gg, w, h) {
      gg.fillStyle = '#1b2240'; gg.fillRect(0, 0, w, h); gg.strokeStyle = '#e3c27a'; gg.lineWidth = 6; gg.strokeRect(8, 8, w - 16, h - 16);
      gg.fillStyle = '#e3c27a'; gg.textAlign = 'center'; gg.textBaseline = 'middle';
      gg.font = '600 46px Didot, "Times New Roman", serif'; gg.fillText('OBRA ETERNA', w / 2, h * 0.42);
      gg.font = '22px "Hiragino Sans", sans-serif'; gg.fillText('ようこそ ・ BIENVENIDOS', w / 2, h * 0.76);
    });
    signTex.colorSpace = THREE.SRGBColorSpace;
    var sign = solid(new THREE.BoxGeometry(5.0, 1.25, 0.15), 0, P.x, P.y, pz + 5.0, { mat: [frame, frame, frame, frame, new THREE.MeshBasicMaterial({ map: signTex }), new THREE.MeshBasicMaterial({ map: signTex })] });
  }

  // ---------- 木(スペインの4種類)----------
  // オリーブ・オレンジ・糸杉(いとすぎ)・ヤシ。近くの木だけ細かい形、遠くは簡単な形にして、スマホを重くしない。
  function partColor(g, col, jit, rnd, grad) {      // 形に色をぬる(下から上へ明るく・少しまだら)
    g = g.index ? g.toNonIndexed() : g;
    var pos = g.attributes.position, n = pos.count, c = new Float32Array(n * 3), b = new THREE.Color(col);
    g.computeBoundingBox(); var y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y || 1;
    for (var i = 0; i < n; i += 3) {
      var k = 1 + (rnd() - 0.5) * jit;
      for (var v = 0; v < 3; v++) {
        var gy = grad ? 1 + grad * ((pos.getY(i + v) - y0) / (y1 - y0 || 1) - 0.5) : 1;
        c[(i + v) * 3] = b.r * k * gy; c[(i + v) * 3 + 1] = b.g * k * gy; c[(i + v) * 3 + 2] = b.b * k * gy;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.deleteAttribute('uv'); return g;
  }
  function mergeParts(list) {
    var P = [], N = [], C = [];
    list.forEach(function (g) {
      g = g.index ? g.toNonIndexed() : g; if (!g.attributes.normal) g.computeVertexNormals();
      P.push.apply(P, g.attributes.position.array); N.push.apply(N, g.attributes.normal.array); C.push.apply(C, g.attributes.color.array);
    });
    var m = new THREE.BufferGeometry();
    m.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); m.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); m.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    m.computeBoundingSphere(); return m;
  }
  function bumpy(g, amt, seed) {                      // 形をでこぼこにする(つなぎ目がずれないよう、位置で決める)
    var pos = g.attributes.position, v = new THREE.Vector3();
    for (var i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i);
      var nz = Math.sin(v.x * 17.1 + seed) * Math.cos(v.y * 13.7 - seed * 0.7) * Math.sin(v.z * 15.3 + seed * 1.3) + 0.5 * Math.sin(v.x * 37 + v.z * 29 + seed);
      var d = Math.sqrt(v.x * v.x + v.z * v.z) || 1;
      pos.setXYZ(i, v.x + v.x / d * nz * amt, v.y + nz * amt * 0.5, v.z + v.z / d * nz * amt);
    }
    g.computeVertexNormals(); return g;
  }
  function limb(p0, p1, r0, r1, seg) {                // 2点のあいだの幹・枝
    var a = new THREE.Vector3().fromArray(p0), b2 = new THREE.Vector3().fromArray(p1), d = new THREE.Vector3().subVectors(b2, a), L = d.length();
    var g = new THREE.CylinderGeometry(r1, r0, L, seg || 6, 1, true); g.translate(0, L / 2, 0);
    g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()))); g.translate(a.x, a.y, a.z);
    return g;
  }
  function treeGeos() {
    var r = mulberry(11), T = {};
    var bark = 0x6b5640, barkO = 0x7d7466;
    // 糸杉: 細くて高い炎のような形
    var prof = [[0, 0.05], [0.06, 0.08], [0.095, 0.2], [0.105, 0.34], [0.098, 0.5], [0.08, 0.65], [0.055, 0.8], [0.028, 0.92], [0, 1]].map(function (q) { return new THREE.Vector2(q[0], q[1]); });
    var cyp = bumpy(new THREE.LatheGeometry(prof, 12), 0.012, 1.7);
    T.cypress = { near: mergeParts([partColor(limb([0, 0, 0], [0, 0.1, 0], 0.025, 0.02, 5), bark, 0.1, r), partColor(cyp, 0x2e4a2b, 0.35, r, 0.45)]),
                  far: mergeParts([partColor(new THREE.ConeGeometry(0.1, 0.95, 6).translate(0, 0.52, 0), 0x2e4a2b, 0.2, r, 0.4)]) };
    // オリーブ: ねじれた幹と、銀色がかった横に広い葉
    var ol = [partColor(limb([0, 0, 0], [0.06, 0.32, 0.02], 0.07, 0.05, 6), barkO, 0.2, r), partColor(limb([0.06, 0.3, 0.02], [-0.18, 0.55, 0.05], 0.045, 0.025, 5), barkO, 0.2, r),
              partColor(limb([0.06, 0.3, 0.02], [0.24, 0.58, -0.08], 0.045, 0.025, 5), barkO, 0.2, r), partColor(limb([0.06, 0.32, 0.02], [0.02, 0.62, 0.2], 0.04, 0.02, 5), barkO, 0.2, r)];
    [[-0.2, 0.62, 0.05, 0.26], [0.24, 0.64, -0.08, 0.27], [0.03, 0.7, 0.2, 0.25], [0.02, 0.8, -0.1, 0.24], [-0.05, 0.66, -0.25, 0.22]].forEach(function (q, k) {
      var g = new THREE.IcosahedronGeometry(q[3], 1); g.scale(1.15, 0.62, 1.15); g.translate(q[0], q[1], q[2]); bumpy(g, 0.035, k * 2.1);
      ol.push(partColor(g, k % 2 ? 0x6b7f47 : 0x5a6c3d, 0.3, r, 0.5));
    });
    T.olive = { near: mergeParts(ol), far: mergeParts([partColor(new THREE.IcosahedronGeometry(0.42, 0).scale(1.2, 0.6, 1.2).translate(0, 0.66, 0), 0x5f7044, 0.25, r, 0.4), partColor(limb([0, 0, 0], [0, 0.45, 0], 0.06, 0.04, 4), barkO, 0.1, r)]) };
    // オレンジ: 丸くこんもりした濃い緑と、だいだい色の実
    var orC = new THREE.IcosahedronGeometry(0.42, 2); orC.scale(1, 0.95, 1); orC.translate(0, 0.66, 0); bumpy(orC, 0.022, 4.4);
    var orP = [partColor(limb([0, 0, 0], [0, 0.36, 0], 0.05, 0.04, 6), bark, 0.1, r), partColor(orC, 0x2f5e2a, 0.35, r, 0.5)];
    for (var f = 0; f < 16; f++) {
      var th = r() * Math.PI * 2, ph = 0.25 + r() * 1.3, fr = new THREE.IcosahedronGeometry(0.038, 0);
      fr.translate(0.43 * Math.sin(ph) * Math.cos(th), 0.66 + 0.4 * Math.cos(ph), 0.43 * Math.sin(ph) * Math.sin(th));
      orP.push(partColor(fr, 0xf08a1c, 0.15, r));
    }
    T.orange = { near: mergeParts(orP), far: mergeParts([partColor(new THREE.IcosahedronGeometry(0.42, 0).translate(0, 0.66, 0), 0x356428, 0.25, r, 0.4), partColor(limb([0, 0, 0], [0, 0.3, 0], 0.05, 0.04, 4), bark, 0.1, r)]) };
    // ヤシ: 少し曲がった節のある幹と、垂れる大きな葉
    var pp = [], top = [0, 0, 0];
    for (var k2 = 0; k2 < 8; k2++) {
      var t0 = k2 / 8, t1 = (k2 + 1) / 8, a0 = [0.13 * t0 * t0, 0.86 * t0, 0], a1 = [0.13 * t1 * t1, 0.86 * t1, 0];
      pp.push(partColor(limb(a0, a1, 0.034 - 0.008 * t0, 0.034 - 0.008 * t1, 7), k2 % 2 ? 0x8a6f52 : 0x9b8163, 0.1, r)); top = a1;
    }
    for (var fr2 = 0; fr2 < 11; fr2++) {
      var ang = fr2 / 11 * Math.PI * 2 + r() * 0.3, dx = Math.cos(ang), dz = Math.sin(ang), px2 = -dz, pz = dx, len = 0.42 + r() * 0.1, P = [], N2 = [];
      var prev = null;
      for (var st = 0; st <= 6; st++) {
        var sv = st / 6, w2 = 0.085 * Math.sin(Math.PI * Math.min(1, sv * 1.1)), cxp = top[0] + dx * len * sv, cyp = top[1] + 0.1 * sv - 0.34 * sv * sv, czp = top[2] + dz * len * sv;
        var cur = [[cxp + px2 * w2, cyp - 0.03, czp + pz * w2], [cxp, cyp, czp], [cxp - px2 * w2, cyp - 0.03, czp - pz * w2]];
        if (prev) {
          [[0, 1], [1, 2]].forEach(function (e) { P.push.apply(P, prev[e[0]]); P.push.apply(P, cur[e[0]]); P.push.apply(P, cur[e[1]]); P.push.apply(P, prev[e[0]]); P.push.apply(P, cur[e[1]]); P.push.apply(P, prev[e[1]]); });
        }
        prev = cur;
      }
      var fg = new THREE.BufferGeometry(); fg.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); fg.computeVertexNormals();
      pp.push(partColor(fg, fr2 % 2 ? 0x4f7d33 : 0x5e8c3a, 0.25, r, 0.3));
    }
    for (var c3 = 0; c3 < 4; c3++) { var nut = new THREE.IcosahedronGeometry(0.03, 0); nut.translate(top[0] + Math.cos(c3 * 1.6) * 0.035, top[1] - 0.03, Math.sin(c3 * 1.6) * 0.035); pp.push(partColor(nut, 0x7a5a2e, 0.1, r)); }
    T.palm = { near: mergeParts(pp) };
    var pf = [partColor(limb([0, 0, 0], [0.1, 0.86, 0], 0.03, 0.025, 4), 0x8a6f52, 0.1, r)];
    for (var q2 = 0; q2 < 6; q2++) {
      var an = q2 / 6 * Math.PI * 2, g2 = new THREE.BufferGeometry();
      g2.setAttribute('position', new THREE.Float32BufferAttribute([0.1, 0.86, 0, 0.1 + Math.cos(an + 0.25) * 0.12, 0.86, Math.sin(an + 0.25) * 0.12, 0.1 + Math.cos(an) * 0.42, 0.62, Math.sin(an) * 0.42], 3));
      g2.computeVertexNormals(); pf.push(partColor(g2, 0x557f36, 0.2, r));
    }
    T.palm.far = mergeParts(pf);
    return T;
  }
  var treeSets = null, treeLodAt = null, lodTick = 0, casaShop = null, casaPos = null;
  function buildTrees() {
    var G = treeGeos(), rnd = mulberry(5), KIND = ['cypress', 'olive', 'orange', 'palm'];
    var SIZE = { cypress: 1.05, olive: 0.5, orange: 0.4, palm: 0.95 };
    var list = { cypress: [], olive: [], orange: [], palm: [] };
    var SKT = window.OBRA_SEKKEI && OBRA_SEKKEI.chika && OBRA_SEKKEI.chika.kei ? OBRA_SEKKEI.chika.kei.skylight : null;
    function add(kind, x, y, h) { var it = [x, y, hTerrain(x, y), h * SIZE[kind] * (0.85 + rnd() * 0.3), rnd() * 6.283, 0.85 + rnd() * 0.3]; if (SKT && Math.hypot(x - SKT.c[0], y - SKT.c[1]) < SKT.r + 5) return; if (noTreeAt(x, y)) return; list[kind].push(it); }   // 光の天窓の穴には木を置かない(乱数の順番は変えない)
    function noTreeAt(x, y) { var P = window.OBRA_PLUGINS || []; for (var i = 0; i < P.length; i++) { if (P[i].noTree) { try { if (P[i].noTree(x, y, hTerrain)) return true; } catch (e) {} } } return false; }   // 差しこみ部品の建物や畑の所にも木を置かない(2026-11-30)
    W.trees.forEach(function (t) {
      var z = hTerrain(t[0], t[1]), q = rnd(), kind;
      if (z < 3.2) kind = q < 0.85 ? 'palm' : 'olive';                                       // 海の近く
      else if (z > 4.8 && z < 7.6) kind = q < 0.5 ? 'orange' : q < 0.68 ? 'palm' : q < 0.86 ? 'cypress' : 'olive';   // 町の中
      else if (z > 45) kind = q < 0.7 ? 'cypress' : 'olive';                                   // 高い丘
      else kind = q < 0.55 ? 'olive' : 'cypress';                                               // 丘と森
      if (t[3]) kind = t[3];
      add(kind, t[0], t[1], t[2]);
    });
    // プラサ・マヨールの東の通り: オレンジの並木と、門の両わきのヤシ
    var M = W.mayor;
    for (var x = M.x + M.ow / 2 + 12; x < -118; x += 9) {
      if (window.OBRA_minna && OBRA_minna.inArea(x, M.y + 8.5)) continue;   // みんなの区画の中は、区画のすき間に植える(minna.js)
      add('orange', x, M.y + 8.5, 10); add('orange', x, M.y - 8.5, 10);
    }
    if (window.OBRA_minna) OBRA_minna.trees(add);
    add('palm', M.x + M.ow / 2 + 5, M.y + 7, 11); add('palm', M.x + M.ow / 2 + 5, M.y - 7, 11);
    add('palm', M.x - M.ow / 2 - 5, M.y + 7, 11); add('palm', M.x - M.ow / 2 - 5, M.y - 7, 11);
    treeSets = KIND.map(function (k) {
      var arr = list[k], mats = new Float32Array(arr.length * 16), m = new THREE.Matrix4(), q = new THREE.Quaternion(), sc = new THREE.Vector3(), pv = new THREE.Vector3(), ax = new THREE.Vector3(0, 1, 0);
      arr.forEach(function (t, i) { q.setFromAxisAngle(ax, t[4]); pv.set(t[0], t[2] - 0.15, -t[1]); sc.set(t[3] * t[5], t[3], t[3] * t[5]); m.compose(pv, q, sc); m.toArray(mats, i * 16); });
      var mat = new THREE.MeshLambertMaterial({ vertexColors: true, side: k === 'palm' ? THREE.DoubleSide : THREE.FrontSide });
      var near = new THREE.InstancedMesh(G[k].near, mat, Math.max(1, arr.length)), far = new THREE.InstancedMesh(G[k].far, mat, Math.max(1, arr.length));
      near.castShadow = true; far.castShadow = false; near.receiveShadow = true; near.frustumCulled = far.frustumCulled = false;
      near.count = 0; far.count = 0; scene.add(near); scene.add(far);
      return { kind: k, pos: arr, mats: mats, near: near, far: far };
    });
    updateTreeLod(true);
  }
  // 近い木(およそ 170m 以内)は細かい形、遠い木は簡単な形(空から見るときは全部簡単な形)
  function updateTreeLod(force) {
    if (!treeSets) return;
    var cx = camera.position.x, cz = camera.position.z;
    if (!force && treeLodAt && Math.hypot(cx - treeLodAt[0], cz - treeLodAt[1]) < 18 && treeLodAt[2] === view) return;
    treeLodAt = [cx, cz, view];
    var R2 = view === 'walk' ? 170 * 170 : 0, tmp = new THREE.Matrix4();
    // 森の中など、近くの木が多すぎるときは、細かく描く範囲をせまくする(細かい木は最大およそ 500 本)
    for (var tries = 0; tries < 3 && R2 > 0; tries++) {
      var cnt = 0;
      treeSets.forEach(function (S) { for (var i = 0; i < S.pos.length; i++) { var dx = S.pos[i][0] - cx, dz = -S.pos[i][1] - cz; if (dx * dx + dz * dz < R2) cnt++; } });
      if (cnt <= 500) break;
      R2 *= 0.5;
    }
    treeSets.forEach(function (S) {
      var nn = 0, nf = 0;
      for (var i = 0; i < S.pos.length; i++) {
        var dx = S.pos[i][0] - cx, dz = -S.pos[i][1] - cz;
        tmp.fromArray(S.mats, i * 16);
        if (dx * dx + dz * dz < R2) S.near.setMatrixAt(nn++, tmp); else S.far.setMatrixAt(nf++, tmp);
      }
      S.near.count = nn; S.far.count = nf; S.near.instanceMatrix.needsUpdate = true; S.far.instanceMatrix.needsUpdate = true;
    });
  }

  function buildLamps() {
    var n = W.lamps.length, poleG = new THREE.CylinderGeometry(0.09, 0.12, 4.6, 6), headG = new THREE.SphereGeometry(0.32, 10, 8);
    poleG.translate(0, 2.3, 0);
    var poles = new THREE.InstancedMesh(poleG, new THREE.MeshLambertMaterial({ color: 0x2f3440 }), n);
    var headM = glow(new THREE.MeshLambertMaterial({ color: 0xf2e6c8, emissive: 0xffd08a, emissiveIntensity: 0 }), 2.2);
    var heads = new THREE.InstancedMesh(headG, headM, n), m = new THREE.Matrix4();
    W.lamps.forEach(function (l, i) {
      var z = hTerrain(l[0], l[1]);
      m.makeTranslation(l[0], z, -l[1]); poles.setMatrixAt(i, m);
      m.makeTranslation(l[0], z + 4.75, -l[1]); heads.setMatrixAt(i, m);
    });
    poles.castShadow = true; scene.add(poles); scene.add(heads);
  }


  // ---------- プラサ・マヨール(大きな広場)----------
  // 四角い広場を4階建ての建物がぐるっと囲む。1階はアーチの通路とお店、上は窓ごとに鉄のバルコニー。
  // 柱の間かく 6m = お店の基本。西の辺のまん中は「カサ・マヨール」(塔が2本の、いちばん大事な建物)。
  function mayorFacadeTex(emit, red) {     // 1枚 = 横 6m × 縦 10.8m(上の3階分)
    return canvasTex(256, 512, function (g, w, h) {
      var fh = h / 3;
      g.fillStyle = emit ? '#000' : (red ? '#b5523b' : '#d9a35f'); g.fillRect(0, 0, w, h);
      for (var f = 0; f < 3; f++) {
        var y0 = f * fh;
        if (!emit) {
          g.fillStyle = red ? '#d8b56a' : '#efe0c0'; g.fillRect(0, y0 + fh - 7, w, 7);                 // 階ごとの帯
          if (red) { g.fillStyle = 'rgba(240,210,140,.55)'; g.fillRect(14, y0 + 22, 30, fh - 50); g.fillRect(w - 44, y0 + 22, 30, fh - 50); }  // 壁の絵(金の飾り)
          g.fillStyle = '#efe0c0'; g.fillRect(w * 0.30 - 6, y0 + fh * 0.14 - 6, w * 0.40 + 12, fh * 0.66 + 6); // 窓のふち
          g.fillStyle = '#3f6b4f'; g.fillRect(w * 0.19, y0 + fh * 0.14, w * 0.10, fh * 0.64); g.fillRect(w * 0.71, y0 + fh * 0.14, w * 0.10, fh * 0.64);  // よろい戸
        }
        var lit = emit && ((f * 7 + 3) % 5 !== 0);
        g.fillStyle = emit ? (lit ? '#ffcf8a' : '#000') : '#2c2a33'; g.fillRect(w * 0.30, y0 + fh * 0.14, w * 0.40, fh * 0.64);    // 窓
        if (!emit) {
          g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(w * 0.32, y0 + fh * 0.16, w * 0.12, fh * 0.58);
          g.fillStyle = '#2b2a2e'; g.fillRect(w * 0.24, y0 + fh * 0.78, w * 0.52, 6);                     // バルコニーの床
          g.fillRect(w * 0.24, y0 + fh * 0.62, w * 0.52, 4);                                               // 手すり
          for (var bx = w * 0.24; bx <= w * 0.76; bx += 9) g.fillRect(bx, y0 + fh * 0.62, 3, fh * 0.16);
          g.fillStyle = '#d0413a'; for (var fx2 = w * 0.27; fx2 < w * 0.74; fx2 += 16) { g.beginPath(); g.arc(fx2, y0 + fh * 0.6, 5, 0, 7); g.fill(); }  // 花
        } else { g.fillStyle = '#000'; g.fillRect(w * 0.24, y0 + fh * 0.62, w * 0.52, fh * 0.16); }
      }
    }, true);
  }
  function mayorShopTex(emit) {            // 1枚 = 横 6m × 縦 6.2m(1階のお店の入口)
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = emit ? '#000' : '#e9d9b8'; g.fillRect(0, 0, w, h);
      g.fillStyle = emit ? '#ffd9a0' : '#3a3036'; g.fillRect(w * 0.14, h * 0.30, w * 0.72, h * 0.70);      // 入口とショーウインドウ
      if (!emit) {
        g.fillStyle = '#6b4a32'; g.fillRect(w * 0.14, h * 0.30, w * 0.72, 8); g.fillRect(w * 0.47, h * 0.30, 8, h * 0.70);
        g.fillStyle = 'rgba(255,255,255,.16)'; g.fillRect(w * 0.18, h * 0.36, w * 0.2, h * 0.6);
        g.fillStyle = '#2f5fa8'; g.fillRect(w * 0.2, h * 0.12, w * 0.6, h * 0.1);                              // タイルの看板
        g.fillStyle = '#f4efe6'; for (var i = 0; i < 6; i++) g.fillRect(w * 0.22 + i * w * 0.095, h * 0.145, w * 0.05, h * 0.035);
      }
    }, true);
  }
  function mayorOuterTex(emit) {           // 外側の1階: 1枚 = 横 6m × 縦 6.6m(アーチ形の窓とお店の入口)
    return canvasTex(256, 256, function (g, w, h) {
      g.fillStyle = emit ? '#000' : '#d9a35f'; g.fillRect(0, 0, w, h);
      if (!emit) { g.fillStyle = '#c9ad80'; g.fillRect(0, h * 0.9, w, h * 0.1); g.fillStyle = 'rgba(0,0,0,.06)'; for (var y = 0; y < h * 0.9; y += 18) g.fillRect(0, y, w, 2); }
      var x0 = w * 0.26, x1 = w * 0.74, yb = h * 0.9, ys = h * 0.42, r = (x1 - x0) / 2;
      if (!emit) { g.fillStyle = '#efe0c0'; g.beginPath(); g.moveTo(x0 - 8, yb); g.lineTo(x0 - 8, ys); g.arc(w / 2, ys, r + 8, Math.PI, 0); g.lineTo(x1 + 8, yb); g.closePath(); g.fill(); }
      g.fillStyle = emit ? '#ffd9a0' : '#2c2a33'; g.beginPath(); g.moveTo(x0, yb); g.lineTo(x0, ys); g.arc(w / 2, ys, r, Math.PI, 0); g.lineTo(x1, yb); g.closePath(); g.fill();
      if (!emit) {
        g.fillStyle = '#6b4a32'; g.fillRect(w / 2 - 3, ys - r, 6, yb - ys + r); g.fillRect(x0, h * 0.6, x1 - x0, 5);
        g.fillStyle = 'rgba(255,255,255,.14)'; g.fillRect(x0 + 6, ys, 22, yb - ys - 6);
        g.fillStyle = '#efe0c0'; g.fillRect(w / 2 - 9, ys - r - 12, 18, 14);                 // かなめ石
      } else { g.fillStyle = '#000'; g.fillRect(w / 2 - 3, ys - r, 6, yb - ys + r); g.fillRect(x0, h * 0.6, x1 - x0, 5); }
    }, true);
  }
  function buildMayor() {
    var P = W.mayor, cx = P.x, cy = P.y, z0 = hTerrain(cx, cy);
    var hi = [P.iw / 2, P.ih / 2], ha = [hi[0] + P.arc, hi[1] + P.arc], ho = [P.ow / 2, P.oh / 2], wt = P.wall;
    var AH = 6.6, H = AH + 10.8, RH = 3.6;           // アーチの高さ・軒の高さ・屋根の高さ
    var stone = new THREE.MeshLambertMaterial({ color: 0xefe3c8 }), ochre = new THREE.MeshLambertMaterial({ color: 0xd9a35f });
    var facM = glow(new THREE.MeshLambertMaterial({ map: mayorFacadeTex(false), emissive: 0xffc070, emissiveMap: mayorFacadeTex(true), emissiveIntensity: 0, vertexColors: true }), 1.1);
    var redM = glow(new THREE.MeshLambertMaterial({ map: mayorFacadeTex(false, true), emissive: 0xffc070, emissiveMap: mayorFacadeTex(true, true), emissiveIntensity: 0, vertexColors: true }), 1.1);
    var shopM = glow(new THREE.MeshLambertMaterial({ map: mayorShopTex(false), emissive: 0xffd9a0, emissiveMap: mayorShopTex(true), emissiveIntensity: 0, vertexColors: true }), 1.0);
    var tileTex = canvasTex(128, 128, function (g, w, h) {      // 赤い瓦
      g.fillStyle = '#b8562f'; g.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 16) { g.fillStyle = '#8f3f22'; g.fillRect(0, y + 12, w, 4); for (var x = (y / 16) % 2 * 8; x < w; x += 16) { g.fillStyle = '#c96a40'; g.fillRect(x, y, 8, 12); } }
    }, true);
    [facM.map, redM.map, shopM.map, tileTex].forEach(function (t) { t.colorSpace = THREE.SRGBColorSpace; });
    var oTex = mayorOuterTex(false), oEm = mayorOuterTex(true);
    [oTex, oEm].forEach(function (t) { t.repeat.set(1 / 6, 1 / AH); t.offset.set(0.5, 0); });
    oTex.colorSpace = THREE.SRGBColorSpace;
    var outerM = glow(new THREE.MeshLambertMaterial({ map: oTex, emissive: 0xffd9a0, emissiveMap: oEm, emissiveIntensity: 0 }), 1.0);
    var roofM = new THREE.MeshLambertMaterial({ map: tileTex, vertexColors: true }), plainM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    var fac = new Geo(), redG = new Geo(), shopG = new Geo(), roof = new Geo(), plain = new Geo(), WHITE = [1, 1, 1], CREAM = hex('#efe3c8');
    // 4つの辺: 外向き n、横向き t = (-n.y, n.x)
    var SIDES = [{ n: [0, 1], L: P.iw, hi: hi[1], ha: ha[1], ho: ho[1], Lo: P.ow }, { n: [0, -1], L: P.iw, hi: hi[1], ha: ha[1], ho: ho[1], Lo: P.ow },
                 { n: [1, 0], L: P.ih, hi: hi[0], ha: ha[0], ho: ho[0], Lo: P.oh }, { n: [-1, 0], L: P.ih, hi: hi[0], ha: ha[0], ho: ho[0], Lo: P.oh }];
    function pt(sd, dist, u) { var t = [-sd.n[1], sd.n[0]]; return [cx + sd.n[0] * dist + t[0] * u, cy + sd.n[1] * dist + t[1] * u]; }
    function wallQ(geo, sd, dist, u0, u1, y0, y1, vScale, col, inward) {   // 辺にそった壁(inward なら広場向き)
      var a = pt(sd, dist, u0), b = pt(sd, dist, u1), A = inward ? b : a, Bq = inward ? a : b;
      var ua = (inward ? -u1 : u0) / 6 + 100, ub = (inward ? -u0 : u1) / 6 + 100;
      geo.quad(V(A[0], A[1], z0 + y0), V(Bq[0], Bq[1], z0 + y0), V(Bq[0], Bq[1], z0 + y1), V(A[0], A[1], z0 + y1), [ua, 0], [ub, 0], [ub, vScale], [ua, vScale], col);
    }
    // アーチの列(広場側の壁に、アーチの穴をあけて厚みをつける)
    function arcadeShape(L) {
      var s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, AH); s.lineTo(0, AH); s.lineTo(0, 0);
      var nb = Math.round(L / 6);
      for (var b = 0; b < nb; b++) {
        if (b === nb / 2 - 1) {                                  // まん中の大きなアーチ(2つ分)
          var x0 = b * 6 + 0.7, x1 = b * 6 + 11.3, r = (x1 - x0) / 2, hole = new THREE.Path();
          hole.moveTo(x0, 0); hole.lineTo(x1, 0); hole.lineTo(x1, 2.4); hole.absellipse(x0 + r, 2.4, r, 3.5, 0, Math.PI, false); hole.lineTo(x0, 0);
          s.holes.push(hole); b++; continue;
        }
        var a0 = b * 6 + 0.7, a1 = b * 6 + 5.3, rr = (a1 - a0) / 2, hp = new THREE.Path();
        hp.moveTo(a0, 0); hp.lineTo(a1, 0); hp.lineTo(a1, 3.4); hp.absarc(a0 + rr, 3.4, rr, 0, Math.PI, false); hp.lineTo(a0, 0);
        s.holes.push(hp);
      }
      return s;
    }
    function gateShape(L) {                                      // 外側の1階の壁(まん中に門のアーチ1つ)
      var s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(L, 0); s.lineTo(L, AH); s.lineTo(0, AH); s.lineTo(0, 0);
      var x0 = L / 2 - 3, x1 = L / 2 + 3, hp = new THREE.Path();
      hp.moveTo(x0, 0); hp.lineTo(x1, 0); hp.lineTo(x1, 3.2); hp.absarc(L / 2, 3.2, 3, 0, Math.PI, false); hp.lineTo(x0, 0); s.holes.push(hp);
      return s;
    }
    function placeShape(shape, mat, sd, dist, L) {
      var g = new THREE.ExtrudeGeometry(shape, { depth: wt, bevelEnabled: false, curveSegments: 10 });
      var m = new THREE.Mesh(g, mat), st = pt(sd, dist, -L / 2);
      m.position.set(st[0], z0, -st[1]); m.rotation.y = Math.atan2(sd.n[0], -sd.n[1]);
      m.castShadow = true; m.receiveShadow = true; scene.add(m);
    }
    // 2026-11-25 ノブさん「精密版を島に取りこんで」→ 西の辺のまん中 52m(塔こみ)は カサ・マヨール精密版(casa_model.js)。
    //   西の辺は、その両わき 10m ずつだけ ふつうの建物を作る。西の門はなくなった(北・南・東の門から入る)。
    var CW = 26;
    function isWest(sd) { return sd.n[0] === -1; }
    function segShape(u0, u1, holes) {
      var s = new THREE.Shape(); s.moveTo(0, 0); s.lineTo(u1 - u0, 0); s.lineTo(u1 - u0, AH); s.lineTo(0, AH); s.lineTo(0, 0);
      holes.forEach(function (hb) { var x0 = hb[0] - u0, x1 = hb[1] - u0, r = (x1 - x0) / 2, hp = new THREE.Path(); hp.moveTo(x0, 0); hp.lineTo(x1, 0); hp.lineTo(x1, 3.4); hp.absarc(x0 + r, 3.4, r, 0, Math.PI, false); hp.lineTo(x0, 0); s.holes.push(hp); });
      return s;
    }
    function westFill(sd) {
      [[-sd.L / 2, -CW, [[-35.3, -30.7]]], [CW, sd.L / 2, [[30.7, 35.3]]]].forEach(function (sgm) {
        var u0 = sgm[0], u1 = sgm[1];
        var g = new THREE.ExtrudeGeometry(segShape(u0, u1, sgm[2]), { depth: wt, bevelEnabled: false, curveSegments: 10 });
        var m = new THREE.Mesh(g, stone), st = pt(sd, sd.hi, u0); m.position.set(st[0], z0, -st[1]); m.rotation.y = Math.atan2(sd.n[0], -sd.n[1]); m.castShadow = m.receiveShadow = true; scene.add(m);
        wallQ(fac, sd, sd.hi, u0, u1, AH, H, 1, WHITE, true);
        var o0 = u0 < 0 ? -sd.Lo / 2 : CW, o1 = u0 < 0 ? -CW : sd.Lo / 2;
        wallQ(fac, sd, sd.ho, o0, o1, AH, H, 1, WHITE, false); wallQ(shopG, sd, sd.ho, o0, o1, 0, AH, 1, WHITE, false);
        var a0 = u0 < 0 ? -sd.L / 2 - P.arc : CW, a1 = u0 < 0 ? -CW : sd.L / 2 + P.arc;
        wallQ(shopG, sd, sd.ha, a0, a1, 0, AH, 1, WHITE, true);
        var a = pt(sd, sd.hi + wt, a0), b = pt(sd, sd.hi + wt, a1), c = pt(sd, sd.ha, a1), d = pt(sd, sd.ha, a0);
        plain.quad(V(b[0], b[1], z0 + AH - 0.4), V(a[0], a[1], z0 + AH - 0.4), V(d[0], d[1], z0 + AH - 0.4), V(c[0], c[1], z0 + AH - 0.4), [0, 0], [1, 0], [1, 1], [0, 1], hex('#e2d3b2'));
        // 両わきの終わりの壁(カサ・マヨールの塔と合わせる)
        var e1 = pt(sd, sd.hi, u0 < 0 ? -CW : CW), e2 = pt(sd, sd.ho, u0 < 0 ? -CW : CW);
        plain.quad(V(e1[0], e1[1], z0), V(e2[0], e2[1], z0), V(e2[0], e2[1], z0 + H), V(e1[0], e1[1], z0 + H), [0, 0], [1, 0], [1, 1], [0, 1], hex('#d9a35f'));
      });
    }
    SIDES.forEach(function (sd) {
      if (isWest(sd)) { westFill(sd); return; }
      placeShape(arcadeShape(sd.L), stone, sd, sd.hi, sd.L);                       // アーチの列
      placeShape(gateShape(sd.Lo), [outerM, stone], sd, sd.ho - wt, sd.Lo);        // 外の1階(アーチ形の窓)
      wallQ(fac, sd, sd.hi, -sd.L / 2, sd.L / 2, AH, H, 1, WHITE, true);            // 広場側の上の3階
      wallQ(fac, sd, sd.ho, -sd.Lo / 2, sd.Lo / 2, AH, H, 1, WHITE, false);         // 外側の上の3階
      // 通路の奥のお店(まん中は門への通り道)
      wallQ(shopG, sd, sd.ha, -sd.L / 2 - P.arc, -3, 0, AH, 1, WHITE, true);
      wallQ(shopG, sd, sd.ha, 3, sd.L / 2 + P.arc, 0, AH, 1, WHITE, true);
      wallQ(plain, sd, sd.ha, -3, 3, 5.6, AH, 1, CREAM, true);
      // 通路の天井
      var a = pt(sd, sd.hi + wt, -sd.L / 2 - P.arc), b = pt(sd, sd.hi + wt, sd.L / 2 + P.arc), c = pt(sd, sd.ha, sd.L / 2 + P.arc), d = pt(sd, sd.ha, -sd.L / 2 - P.arc);
      plain.quad(V(b[0], b[1], z0 + AH - 0.4), V(a[0], a[1], z0 + AH - 0.4), V(d[0], d[1], z0 + AH - 0.4), V(c[0], c[1], z0 + AH - 0.4), [0, 0], [1, 0], [1, 1], [0, 1], hex('#e2d3b2'));
      // 門の通り道(両がわの壁と天井)
      [-3, 3].forEach(function (u) {
        var p1 = pt(sd, sd.ha, u), p2 = pt(sd, sd.ho - wt, u), A = u < 0 ? p1 : p2, Bq = u < 0 ? p2 : p1;
        plain.quad(V(A[0], A[1], z0), V(Bq[0], Bq[1], z0), V(Bq[0], Bq[1], z0 + 6.25), V(A[0], A[1], z0 + 6.25), [0, 0], [1, 0], [1, 1], [0, 1], hex('#e6d6b6'));
      });
      var g1 = pt(sd, sd.ha, -3), g2 = pt(sd, sd.ha, 3), g3 = pt(sd, sd.ho - wt, 3), g4 = pt(sd, sd.ho - wt, -3);
      plain.quad(V(g2[0], g2[1], z0 + 6.25), V(g1[0], g1[1], z0 + 6.25), V(g4[0], g4[1], z0 + 6.25), V(g3[0], g3[1], z0 + 6.25), [0, 0], [1, 0], [1, 1], [0, 1], hex('#d8c6a2'));
    });
    // 屋根(内側の線 → 棟 → 外側の線。角は斜めに合わせる)
    var e = 0.6, rIn = [hi[0] - e, hi[1] - e], rMid = [(hi[0] + ho[0]) / 2, (hi[1] + ho[1]) / 2], rOut = [ho[0] + e, ho[1] + e];
    function ring(r, zz) { return [[cx - r[0], cy - r[1], zz], [cx + r[0], cy - r[1], zz], [cx + r[0], cy + r[1], zz], [cx - r[0], cy + r[1], zz]]; }
    var RI = ring(rIn, z0 + H - 0.2), RM = ring(rMid, z0 + H + RH), RO = ring(rOut, z0 + H - 0.2);
    RI[0][0] = RI[3][0] = cx - (hi[0] + 0.5); RO[0][0] = RO[3][0] = cx - (ho[0] - 0.5);
    for (var i = 0; i < 4; i++) {
      var j2 = (i + 1) % 4, Lr = Math.hypot(RO[j2][0] - RO[i][0], RO[j2][1] - RO[i][1]) / 3;
      roof.quad(V(RM[i][0], RM[i][1], RM[i][2]), V(RM[j2][0], RM[j2][1], RM[j2][2]), V(RI[j2][0], RI[j2][1], RI[j2][2]), V(RI[i][0], RI[i][1], RI[i][2]), [0, 3], [Lr, 3], [Lr, 0], [0, 0], WHITE);
      roof.quad(V(RO[i][0], RO[i][1], RO[i][2]), V(RO[j2][0], RO[j2][1], RO[j2][2]), V(RM[j2][0], RM[j2][1], RM[j2][2]), V(RM[i][0], RM[i][1], RM[i][2]), [0, 0], [Lr, 0], [Lr, 3], [0, 3], WHITE);
    }
    // カサ・マヨール(精密版)── 正面(+z)を広場(東)へ向けて、西の辺のまん中に置く。中の2区画は豪華なカフェ(歩いて入れる)
    var goldM = new THREE.MeshPhongMaterial({ color: 0xd9a640, specular: 0xffe0a0, shininess: 60 });
    if (window.OBRA_buildCasa) {
      var casa = OBRA_buildCasa({ aniso: Math.min(8, renderer.capabilities.getMaxAnisotropy()), shop: true });
      casa.group.position.set(cx - hi[0], z0, -cy); casa.group.rotation.y = Math.PI / 2;
      casa.glowMats.forEach(function (m) { glow(m, m.userData.k || 1.1); });
      scene.add(casa.group); casaShop = casa.shopGroup; casaPos = [cx - hi[0] - 9, cy - 12];
    }
    // 建物の外まわりの飾り(石の帯・角の柱・煙突)
    var CR = hex('#efe0c0'), PL = hex('#c9ad80');
    SIDES.forEach(function (sd, si) {
      var rot = sd.n[0] !== 0 ? Math.PI / 2 : 0;
      if (isWest(sd)) {
        [-1, 1].forEach(function (sg) {
          var um = sg * (CW + sd.L / 2) / 2, ul = sd.L / 2 - CW, uo = sg * (CW + sd.Lo / 2) / 2, ulo = sd.Lo / 2 - CW;
          var i1w = pt(sd, sd.hi - 0.2, um), o1w = pt(sd, sd.ho + 0.2, uo), o2w = pt(sd, sd.ho + 0.15, uo), o3w = pt(sd, sd.ho + 0.12, uo);
          box(plain, plain, i1w[0], i1w[1], z0 + H - 0.7, z0 + H + 0.05, ul + 0.2, 0.8, rot, CR, z0);
          box(plain, plain, o1w[0], o1w[1], z0 + H - 0.7, z0 + H + 0.05, ulo + 0.5, 0.8, rot, CR, z0);
          box(plain, plain, o2w[0], o2w[1], z0 + AH - 0.35, z0 + AH + 0.2, ulo + 0.3, 0.6, rot, CR, z0);
          box(plain, plain, o3w[0], o3w[1], z0 - 0.3, z0 + 0.7, ulo + 0.2, 0.5, rot, PL, z0);
        });
        return;
      }
      var o1 = pt(sd, sd.ho + 0.2, 0), o2 = pt(sd, sd.ho + 0.15, 0), o3 = pt(sd, sd.ho + 0.12, 0), i1 = pt(sd, sd.hi - 0.2, 0);
      box(plain, plain, o1[0], o1[1], z0 + H - 0.7, z0 + H + 0.05, sd.Lo + 1.0, 0.8, rot, CR, z0);          // 軒の下の石の帯(外)
      box(plain, plain, i1[0], i1[1], z0 + H - 0.7, z0 + H + 0.05, sd.L + 0.4, 0.8, rot, CR, z0);           // 軒の下の石の帯(広場側)
      box(plain, plain, o2[0], o2[1], z0 + AH - 0.35, z0 + AH + 0.2, sd.Lo + 0.6, 0.6, rot, CR, z0);       // 1階と2階のあいだの帯
      box(plain, plain, o3[0], o3[1], z0 - 0.3, z0 + 0.7, sd.Lo + 0.4, 0.5, rot, PL, z0);                   // 土台の石
      for (var u = -sd.Lo / 2 + 18; u < sd.Lo / 2 - 6; u += 18) {                                         // 煙突
        var cp = pt(sd, (sd.hi + sd.ho) / 2, u); if (Math.abs(u) < 10) continue;
        box(plain, plain, cp[0], cp[1], z0 + H + 1.5, z0 + H + RH + 1.6, 1.2, 1.2, 0, hex('#d9a35f'), z0);
        box(plain, plain, cp[0], cp[1], z0 + H + RH + 1.6, z0 + H + RH + 1.9, 1.6, 1.6, 0, hex('#b8562f'), z0);
      }
      [-1, 1].forEach(function (sg) {                                                                     // 門のまわりの石の柱
        var gp = pt(sd, sd.ho + 0.25, sg * 3.9); box(plain, plain, gp[0], gp[1], z0, z0 + AH + 0.2, 1.4, 0.6, rot, CR, z0);
      });
    });
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(function (q) {                                           // 角の柱(外)
      box(plain, plain, cx + q[0] * (ho[0] - 0.4), cy + q[1] * (ho[1] - 0.4), z0, z0 + H, 2.0, 2.0, 0, CR, z0);
    });
    // 東の門の上の名前の板(タイルの青に金の字)
    var plaqueTex = canvasTex(512, 160, function (g, w, h) {
      g.fillStyle = '#2f5fa8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#f4efe6'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
      g.fillStyle = '#f4efe6'; for (var k = 0; k < 6; k++) { g.beginPath(); g.arc(30 + k * 90.4, h - 22, 5, 0, 7); g.fill(); }
      g.fillStyle = '#e3c27a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = '600 64px Didot, "Times New Roman", serif'; g.fillText('PLAZA MAYOR', w / 2, h * 0.42);
      g.font = '24px "Hiragino Sans", sans-serif'; g.fillStyle = '#f4efe6'; g.fillText('プラサ・マヨール', w / 2, h * 0.76);
    });
    plaqueTex.colorSpace = THREE.SRGBColorSpace;
    var plaque = new THREE.Mesh(new THREE.PlaneGeometry(7.2, 2.25), new THREE.MeshLambertMaterial({ map: plaqueTex }));
    plaque.position.set(cx + ho[0] + 0.12, z0 + AH + 1.5, -cy); plaque.rotation.y = Math.PI / 2; scene.add(plaque);
    [fac.mesh(facM), shopG.mesh(shopM), roof.mesh(roofM), plain.mesh(plainM)].forEach(function (m) { scene.add(m); });
    // 噴水
    var basin = new THREE.MeshLambertMaterial({ color: 0xe6d8bb });
    solid(new THREE.CylinderGeometry(6, 6.3, 0.9, 40), 0, cx, cy, z0 + 0.45, { mat: basin });
    var wtr = solid(new THREE.CylinderGeometry(5.5, 5.5, 0.12, 40), 0, cx, cy, z0 + 0.86, { mat: glow(new THREE.MeshPhongMaterial({ color: 0x3f8fb0, emissive: 0x2a6f9a, emissiveIntensity: 0, shininess: 90, specular: 0xffffff }), 0.6) });
    wtr.castShadow = false;
    solid(new THREE.CylinderGeometry(0.55, 0.8, 3.4, 16), 0, cx, cy, z0 + 2.4, { mat: basin });
    solid(new THREE.CylinderGeometry(2.0, 1.2, 0.5, 24), 0, cx, cy, z0 + 4.1, { mat: basin });
    solid(new THREE.SphereGeometry(0.55, 12, 8), 0, cx, cy, z0 + 4.8, { mat: goldM });
    // カフェのパラソル(アーチの前に並ぶ)と、通路の明かり
    var umb = [], lights = [], wallL = [];
    SIDES.forEach(function (sd) {
      var wst = isWest(sd);
      for (var u = -sd.L / 2 + 6; u < sd.L / 2 - 2; u += 6) {
        if (Math.abs(u) < 7 || (wst && Math.abs(u) < CW + 2)) continue;
        umb.push(pt(sd, sd.hi - 5, u));
      }
      for (var u2 = -sd.L / 2 - 2; u2 <= sd.L / 2 + 2; u2 += 6) if (!wst || Math.abs(u2) > CW) lights.push(pt(sd, (sd.hi + wt + sd.ha) / 2, u2));
      for (var u3 = -sd.Lo / 2 + 9; u3 < sd.Lo / 2 - 3; u3 += 12) if (Math.abs(u3) > 6 && (!wst || Math.abs(u3) > CW)) wallL.push(pt(sd, sd.ho + 0.5, u3));
    });
    var umbG = new THREE.ConeGeometry(2.2, 0.9, 12, 1, true), poleG2 = new THREE.CylinderGeometry(0.05, 0.05, 2.6, 5), tabG = new THREE.CylinderGeometry(0.6, 0.6, 0.06, 12);
    var umbI = new THREE.InstancedMesh(umbG, new THREE.MeshLambertMaterial({ color: 0xffffff, side: THREE.DoubleSide }), umb.length);
    var poleI = new THREE.InstancedMesh(poleG2, new THREE.MeshLambertMaterial({ color: 0x2b2a2e }), umb.length);
    var tabI = new THREE.InstancedMesh(tabG, new THREE.MeshLambertMaterial({ color: 0xf4efe6 }), umb.length);
    var mm = new THREE.Matrix4(), cc = new THREE.Color(), UC = [0xf4efe6, 0xb8562f, 0x3f6b4f];
    umb.forEach(function (q, n) {
      mm.makeTranslation(q[0], z0 + 2.75, -q[1]); umbI.setMatrixAt(n, mm); umbI.setColorAt(n, cc.setHex(UC[n % 3]));
      mm.makeTranslation(q[0], z0 + 1.3, -q[1]); poleI.setMatrixAt(n, mm);
      mm.makeTranslation(q[0], z0 + 0.75, -q[1]); tabI.setMatrixAt(n, mm);
    });
    umbI.castShadow = true; poleI.castShadow = true; scene.add(umbI); scene.add(poleI); scene.add(tabI);
    var lampM = glow(new THREE.MeshLambertMaterial({ color: 0xf2e6c8, emissive: 0xffc878, emissiveIntensity: 0 }), 2.0);
    var lampI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.3, 8, 6), lampM, lights.length);
    lights.forEach(function (q, n) { mm.makeTranslation(q[0], z0 + AH - 1.1, -q[1]); lampI.setMatrixAt(n, mm); });
    scene.add(lampI);
    var wallI = new THREE.InstancedMesh(new THREE.BoxGeometry(0.4, 0.7, 0.4), lampM, wallL.length);
    wallL.forEach(function (q, n) { mm.makeTranslation(q[0], z0 + 4.4, -q[1]); wallI.setMatrixAt(n, mm); });
    scene.add(wallI);
  }

  // ---------- 時間 ----------
  var TIMES = {
    day:    { az: 150, el: 50, sun: 1.3, sunCol: 0xffffff, hemi: 0.62, hs: 0xdfeaff, hg: 0x5a5040, top: '#3f7fc4', hor: '#cfe2f1', glow: '#fff3d0', gp: 30, fog: '#c7dbeb', fn: 500, ff: 3600, night: 0, exp: 1.0, water: 0x1aa3b4, haze: '#a9c1d8', hz: 0.3, disc: 0xfff6dd },
    sunset: { az: 226, el: 3.2, sun: 1.5, sunCol: 0xffa860, hemi: 0.5, hs: 0xffc9a0, hg: 0x3a2a30, top: '#2b3a70', hor: '#f4a060', glow: '#ffb46a', gp: 6, fog: '#d79a80', fn: 380, ff: 3000, night: 0.55, exp: 1.08, water: 0x2a6f86, haze: '#8f6f8f', hz: 0.6, disc: 0xffd28a },
    night:  { az: 125, el: 38, sun: 0.28, sunCol: 0x9fb4ff, hemi: 0.2, hs: 0x5a6aa0, hg: 0x10131c, top: '#040818', hor: '#18244a', glow: '#3a4a80', gp: 40, fog: '#0c1530', fn: 260, ff: 2200, night: 1, exp: 1.25, water: 0x0b2236, haze: '#18244a', hz: 0.75, disc: 0xdde6ff }
  };
  var timeName = 'day', sunDir = new THREE.Vector3();
  function setTime(n) {
    timeName = n; var L = TIMES[n], az = L.az * Math.PI / 180, el = L.el * Math.PI / 180;
    sunDir.set(Math.sin(az) * Math.cos(el), Math.sin(el), -Math.cos(az) * Math.cos(el)).normalize();
    sun.intensity = L.sun; sun.color.setHex(L.sunCol);
    hemi.intensity = L.hemi; hemi.color.setHex(L.hs); hemi.groundColor.setHex(L.hg);
    skyU.top.value.set(L.top); skyU.hor.value.set(L.hor); skyU.glow.value.set(L.glow); skyU.sunDir.value.copy(sunDir); skyU.glowP.value = L.gp;
    scene.fog = new THREE.Fog(new THREE.Color(L.fog), L.fn, L.ff);
    scene.background = new THREE.Color(L.hor);
    stars.material.opacity = L.night >= 1 ? 1 : 0;
    sunDisc.visible = n === 'night'; sunDisc.material.color.setHex(L.disc); sunDisc.scale.setScalar(n === 'night' ? 0.6 : (n === 'sunset' ? 1.25 : 1));
    glowMats.forEach(function (m) { m.emissiveIntensity = Math.max(m.userData.always || 0, m.userData.k * L.night); });
    if (window.OBRA_minna && OBRA_minna.night) OBRA_minna.night(L.night);   // お店の中の明るさ
    if (window.OBRA_chikei && chikeiReady) OBRA_chikei.night(L.night);
    if (water) water.material.color.setHex(L.water);
    if (mountain && !mountain.dummy) tintMountain(L.haze, L.hz);
    plug('time', n, L); plug('night', L.night);
    renderer.toneMappingExposure = L.exp;
    mark('time', n);
  }

  // ---------- 今の時刻に合わせる(2026-12-25 ノブさん「入った瞬間は 今の時間を そのまま 写して。夕方なら夕方、日が沈んだら暗く、20時に入れば夜」) ----------
  //   日本時間で決める(花火も 日本時間の時計。だれが どこから見ても 同じ空)。日の出・日の入りは 東京の およその計算(1〜3分くらいの ずれ)。
  //   昼 = 日の出 〜 日の入りの60分前 / 夕方 = そこから 日の入りの25分後まで / 夜 = それから 日の出まで。
  //   メニューで 昼・夕方・夜を 選んだら、もう 自動では 変えない(「いまの時刻」を 押すと 自動に もどる)。
  //   確かめ用: ?jikan=18:30 で その時刻に 入った ことにする。
  var JIKAN = { auto: false, next: 0 };
  function hinode(d) {                          // d = 日本時間に ずらした Date → [日の出, 日の入り](0時からの 分)
    var n = Math.floor((Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()) - Date.UTC(d.getUTCFullYear(), 0, 0)) / 86400000), R = Math.PI / 180;
    var B = 2 * Math.PI * (n - 81) / 364, eot = 9.87 * Math.sin(2 * B) - 7.53 * Math.cos(B) - 1.5 * Math.sin(B);   // 均時差(分)
    var dec = 23.44 * R * Math.sin(2 * Math.PI * (284 + n) / 365), lat = 35.68 * R;
    var h = Math.acos((Math.sin(-0.833 * R) - Math.sin(lat) * Math.sin(dec)) / (Math.cos(lat) * Math.cos(dec))) / R * 4;
    var noon = 720 - (139.77 - 135) * 4 - eot; return [noon - h, noon + h];
  }
  function jikanName() {
    var d = new Date(Date.now() + 9 * 3600e3), m = d.getUTCHours() * 60 + d.getUTCMinutes(), q = /[?&]jikan=(\d{1,2})(?::|%3A)?(\d{2})?/i.exec(location.search), s = hinode(d);
    if (q) m = (+q[1]) * 60 + (+(q[2] || 0));
    return m < s[0] || m >= s[1] + 25 ? 'night' : (m >= s[1] - 60 ? 'sunset' : 'day');
  }
  function jikanAuto(force) { JIKAN.auto = true; var n = jikanName(); if (force || n !== timeName) setTime(n); mark('time', n); markAuto(); }
  function jikanPick(n) { JIKAN.auto = false; setTime(n); markAuto(); }       // 自分で えらんだ(花火の時間の「夜にする」も)
  function markAuto() { var b = document.getElementById('jikanBtn'); if (b) b.setAttribute('aria-pressed', String(JIKAN.auto)); }
  setInterval(function () { if (JIKAN.auto && jikanName() !== timeName) { var n = jikanName(); setTime(n); showHint({ day: '☀️ 朝になりました', sunset: '🌇 日が かたむいてきました', night: '🌙 日が 沈みました' }[n]); } }, 60000);

  // ---------- 歩く ----------
  var pos = { x: 0, y: 0, g: 0 }, yaw = 0, pitch = 0, eye = 1.6, camY = 0, run = false, view = 'walk';
  // みんなの区画(minna.js)から使う: いまの位置と、瞬間移動
  function hostPos() { return { x: pos.x, y: pos.y, g: pos.g, yaw: yaw, pitch: pitch, view: view }; }
  function hostSetG(g) { pos.g = g; camY = g + eye; camera.position.set(pos.x, camY, -pos.y); }
  function hostSetPos(x, y, g) { pos.x = x; pos.y = y; pos.g = g; camY = g + eye; camera.position.set(pos.x, camY, -pos.y); }   // 乗り物ごと動かす(向きはそのまま)
  function hostTeleport(x, y, yw, g, pt) { if (view !== 'walk') setView('walk'); pos.x = x; pos.y = y; pos.g = ground(x, y, g); camY = pos.g + eye; yaw = yw; pitch = pt || 0; camera.position.set(pos.x, camY, -pos.y); updateTreeLod(true); }
  var move = { x: 0, y: 0 }, keys = {};
  function goSpot(key) {
    var ug = key.indexOf('ug') === 0 && window.OBRA_chikei && OBRA_chikei.eiga() ? OBRA_chikei.eiga().spot(key) : null;
    if (ug) {     // 地下の鍾乳洞(地面の下なので、ふつうの名所とは別に)
      pos.x = ug.x; pos.y = ug.y; pos.g = ground(ug.x, ug.y, ug.g); camY = pos.g + eye; yaw = ug.yaw; pitch = ug.pitch || 0.05;
      if (view !== 'walk') setView('walk');
      showHint({ ughall: '大空洞 ・ 光の天窓(天井の高さ 約50m)', ugsky: '光の天窓 ・ のぞきこむと 下に大空洞', uglake: '地底湖 ・ 浮かぶろうそく', ugbridge: '天空の石橋', ugfall: '白糸の滝 と 段々の池', ugcrystal: '巨大水晶の間', ugcine: '映画館の通り', ugarcade: '地底ゲームセンター', ugcasino: 'メダルの大広間(プッシャー・スロット・ルーレット)', ugmound: '見晴らしの岩山' }[key] || '地下の鍾乳洞');
      camera.position.set(pos.x, camY, -pos.y); updateTreeLod(true); return;
    }
    var s = null; W.spots.forEach(function (t) { if (t.key === key) s = t; });
    if (!s) return;
    var p = (key === 'hill' || key === 'cave' || key === 'miharashi') ? [s.x, s.y] : nearestWalk(s.x, s.y), pier = key === 'pier' && window.OBRA_chikei && OBRA_chikei.umi() ? OBRA_chikei.umi().pier : null;
    if (pier) p = [pier.end[0] + pier.f.tx * 3.5 - pier.f.sx * 1.5, pier.end[1] + pier.f.ty * 3.5 - pier.f.sy * 1.5];          // 夕日の桟橋: 海の上の桟橋の先へ(灯りが夕日にかからない所)
    pos.x = p[0]; pos.y = p[1]; pos.g = pier ? pier.z : ground(pos.x, pos.y); camY = pos.g + eye;
    yaw = -s.yaw; pitch = key === 'hill' ? -0.12 : (key === 'tree' ? 0.3 : (key === 'miharashi' ? 0.12 : 0.02));   // three.js の向き: 北(=-z)が 0、東へ回るとマイナス
    if (view !== 'walk') setView('walk');
    showHint(s.name);
    camera.position.set(pos.x, camY, -pos.y); updateTreeLod(true);
  }
  var orbit = new THREE.OrbitControls(camera, renderer.domElement);
  orbit.enabled = false; orbit.enableDamping = true; orbit.maxPolarAngle = Math.PI * 0.47; orbit.minDistance = 30; orbit.maxDistance = 3200;
  function setView(v) {
    view = v; orbit.enabled = v === 'sky';
    document.getElementById('pad').hidden = v !== 'walk';
    if (v === 'sky') {
      orbit.target.set(pos.x, pos.g, -pos.y);
      camera.position.set(pos.x + 420, pos.g + 520, -pos.y + 560);
      camera.fov = 45; camera.updateProjectionMatrix(); orbit.update();
    } else { camera.fov = 60; camera.updateProjectionMatrix(); }
    updateTreeLod(true);
    mark('view', v);
  }
  // スティック
  var stick = document.getElementById('stick'), knob = document.getElementById('knob'), padId = null, padC = null;
  stick.addEventListener('pointerdown', function (e) {
    padId = e.pointerId; var r = stick.getBoundingClientRect(); padC = { x: r.left + r.width / 2, y: r.top + r.height / 2, r: r.width / 2 };
    try { stick.setPointerCapture(e.pointerId); } catch (er) {}
    padMove(e); e.preventDefault();
  });
  stick.addEventListener('pointermove', function (e) { if (e.pointerId === padId) padMove(e); });
  function padEnd(e) { if (e.pointerId === padId) { padId = null; move.x = move.y = 0; knob.style.transform = ''; } }
  stick.addEventListener('pointerup', padEnd); stick.addEventListener('pointercancel', padEnd);
  function padMove(e) {
    var dx = e.clientX - padC.x, dy = e.clientY - padC.y, d = Math.sqrt(dx * dx + dy * dy), m = padC.r * 0.78;
    if (d > m) { dx *= m / d; dy *= m / d; }
    knob.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
    move.x = dx / m; move.y = dy / m;
  }
  // 画面をなぞって見まわす(写真モード中は、さわると戻る)
  var lookId = null, last = null, downAt = null;
  renderer.domElement.addEventListener('pointerdown', function (e) {
    downAt = { x: e.clientX, y: e.clientY, t: Date.now() };
    if (view !== 'walk') return; lookId = e.pointerId; last = { x: e.clientX, y: e.clientY };
  });
  window.addEventListener('pointermove', function (e) {
    if (view !== 'walk' || e.pointerId !== lookId) return;
    yaw -= (e.clientX - last.x) * 0.0052; pitch -= (e.clientY - last.y) * 0.0042;
    pitch = Math.max(-1.35, Math.min(1.35, pitch)); last = { x: e.clientX, y: e.clientY };
  });
  // 2026-12-01 トンと押すと、そこまで歩く(友だち「動かし方が慣れないから 行きたい方向に進めない」)
  //   画面を すばやく1回押す(ほとんど動かさない)と、押した所の地面まで歩く。なぞると 今までどおり 見まわす。スティックを使うと やめる。
  var tapT = null, tapRing = null, _tv = new THREE.Vector3();
  function tapStop() { tapT = null; }
  function tapWalk(cx, cy) {
    var r = renderer.domElement.getBoundingClientRect();
    _tv.set((cx - r.left) / r.width * 2 - 1, -((cy - r.top) / r.height) * 2 + 1, 0.5).unproject(camera).sub(camera.position).normalize();
    var o = camera.position, hit = null, lastT = 0;
    for (var t = 1; t < 160; t += (t < 30 ? 0.5 : 1.5)) {
      var x = o.x + _tv.x * t, h = o.y + _tv.y * t, y = -(o.z + _tv.z * t), g = ground(x, y, pos.g);
      if (h <= g + 0.05) { hit = { x: x, y: y, g: g }; break; }
      lastT = t;
    }
    if (!hit) { if (_tv.y > -0.02) { var fx = _tv.x, fy = -_tv.z, fl = Math.hypot(fx, fy) || 1; hit = { x: pos.x + fx / fl * 40, y: pos.y + fy / fl * 40, g: pos.g }; } else return; }   // 空を押したら その向きへ 40m
    tapT = { x: hit.x, y: hit.y, g: hit.g, t: 0, moved: 0 };
    if (!tapRing) {
      tapRing = new THREE.Mesh(new THREE.RingGeometry(0.55, 0.8, 32), new THREE.MeshBasicMaterial({ color: 0xe3c27a, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
      tapRing.rotation.x = -Math.PI / 2; tapRing.renderOrder = 5; scene.add(tapRing);
    }
  }
  window.addEventListener('pointerup', function (e) {
    if (e.pointerId === lookId) lookId = null;
    if (view === 'walk' && !document.body.classList.contains('photo') && e.target === renderer.domElement && downAt && Math.abs(e.clientX - downAt.x) < 8 && Math.abs(e.clientY - downAt.y) < 8 && Date.now() - downAt.t < 350) { try { tapWalk(e.clientX, e.clientY); } catch (er) { console.error(er); } }
    if (document.body.classList.contains('photo') && downAt && Math.abs(e.clientX - downAt.x) < 8 && Math.abs(e.clientY - downAt.y) < 8 && Date.now() - downAt.t < 400) {
      document.body.classList.remove('photo');
    }
  });
  window.addEventListener('keydown', function (e) { keys[e.key.toLowerCase()] = true; if (e.key === 'Shift') run = true; });
  window.addEventListener('keyup', function (e) { keys[e.key.toLowerCase()] = false; if (e.key === 'Shift') run = document.getElementById('runBtn').getAttribute('aria-pressed') === 'true'; });

  // ---------- ボタン ----------
  function mark(group, val) {
    var bs = document.querySelectorAll('[data-' + group + ']');
    for (var i = 0; i < bs.length; i++) bs[i].setAttribute('aria-pressed', String(bs[i].getAttribute('data-' + group) === val));
  }
  var menu = document.getElementById('menu'), menuBtn = document.getElementById('menuBtn');
  menuBtn.addEventListener('click', function () { menu.hidden = !menu.hidden; menuBtn.setAttribute('aria-expanded', String(!menu.hidden)); });
  menu.addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return;
    if (b.dataset.time) jikanPick(b.dataset.time);
    if (b.id === 'jikanBtn') jikanAuto();
    if (b.dataset.view) setView(b.dataset.view);
    if (b.dataset.spot) { goSpot(b.dataset.spot); menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
    if (b.id === 'photoBtn') { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); document.body.classList.add('photo'); showHint('画面写真をどうぞ。画面をさわると戻ります', true); }
  });
  // 2026-12-21 👁 すっきり: 押すと 画面の 文字・ボタンが ぜんぶ 消える(3Dの 景色だけ)。もう一度 押すと 戻る。景色は さわって 見回せる・歩ける
  (function () {
    var sk = document.getElementById('skBtn'); if (!sk) return;
    function set(on) { document.body.classList.toggle('sukkiri', on); sk.setAttribute('aria-pressed', on ? 'true' : 'false'); sk.textContent = on ? '👁 もどす' : '👁 すっきり'; if (on) { menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); } }
    sk.addEventListener('click', function (e) { e.stopPropagation(); set(!document.body.classList.contains('sukkiri')); });
    window.OBRA_sukkiri = function (on) { if (on === undefined) return document.body.classList.contains('sukkiri'); set(!!on); };
  })();
  var runBtn = document.getElementById('runBtn');
  runBtn.addEventListener('click', function () { run = !run; runBtn.setAttribute('aria-pressed', String(run)); });
  var kimari = document.getElementById('kimari');
  document.getElementById('kimariBtn').addEventListener('click', function () { kimari.hidden = false; menu.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); });
  document.getElementById('kimariClose').addEventListener('click', function () { kimari.hidden = true; });
  kimari.addEventListener('click', function (e) { if (e.target === kimari) kimari.hidden = true; });
  var startCalle = document.getElementById('startCalle');
  if (startCalle) {
    startCalle.addEventListener('click', function () { document.getElementById('intro').hidden = true; goSpot('calle'); });
    new MutationObserver(function () { startCalle.disabled = startBtn.disabled; }).observe(startBtn, { attributes: true, attributeFilter: ['disabled'] });
    startCalle.disabled = startBtn.disabled;
  }
  startBtn.addEventListener('click', function () {
    document.getElementById('intro').hidden = true;
    if (QS.look && /^[A-Z][0-9]{1,2}$/.test(QS.look)) { goSpot('b_' + QS.look); return; }
    if (QS.look === 'calle' || QS.shitami) { goSpot('calle'); return; }
    var yb = window.OBRA_yomi && OBRA_yomi.basho; if (yb) { goSpot(yb); return; }   // 2026-12-19 待っている間に「ここから はじめる」を選んだ人
    showHint('洞窟の外へ、東へ歩いてみてください');
  });
  var hintEl = document.getElementById('hint'), hintT = null;
  function showHint(t, keepInPhoto) {
    hintEl.textContent = t; hintEl.hidden = false; hintEl.style.opacity = 1;
    clearTimeout(hintT); hintT = setTimeout(function () { hintEl.style.opacity = 0; setTimeout(function () { hintEl.hidden = true; }, 500); }, keepInPhoto ? 2200 : 2600);
  }

  // 行き先ボタンを作る
  (function () {
    var box = document.getElementById('spots');
    var NAMES = [['cave', '洞窟(到着口)'], ['tree', '🌲 まつりの岬(島でいちばん大きな木)'], ['miharashi', '🌅 見晴らしの岬(大きな木・タワー・山・夕日)'], ['photo', '記念写真の場所'], ['plaza', '屋台の広場'], ['street', '屋台通り'], ['mayor', 'プラサ・マヨール'], ['cafe', 'カフェ・エテルナ'], ['arena', '🏟 円形劇場(イベント会場)'], ['venezia', '🛶 ベネチアの運河'], ['shops', 'ベネチアの通り'], ['lisboa', '🟦 リスボンのロシオ広場'], ['barcelona', '🌳 バルセロナの並木道'], ['web', '🧺 世界の市場'], ['tulip', '🌷 風車とチューリップ畑'], ['abbey', '⛪ 岬の修道院'], ['hill', '見晴らしの丘'], ['sunrise', '朝日の浜'], ['tower', '🌳 巨大な木のタワー'], ['beach', '🏄 大きな砂浜(サーフィン)'], ['pier', '🌅 夕日の桟橋'], ['head', '🪨 崖の洞窟の迷路'], ['cine', '🎬 地下の映画館(鍾乳洞の入口)'], ['ugcine', '🍿 映画館の通り(上映中)'], ['ugarcade', '🎮 地底ゲームセンター'], ['ugcasino', '🎰 メダルの大広間'], ['ughall', '✨ 鍾乳洞の大空洞(光の天窓)'], ['ugbridge', '🌉 天空の石橋'], ['ugfall', '💦 白糸の滝と段々の池'], ['ugmound', '⛰ 見晴らしの岩山'], ['ugcrystal', '💎 巨大水晶の間'], ['ugsky', '🕳 光の天窓(山の上からのぞく)'], ['uglake', '💧 地底湖(浮かぶろうそく)'], ['kyoto', '🍁 とわの都'], ['med', '🏛 地中海の坂の町'], ['paris', '🗼 パリの大通り'], ['yuuenchi', '🎡 あそびの島(遊園地)'], ['yuhiroba', '🎠 あそびの島 ・ にじの広場']];
    NAMES.forEach(function (n) { var b = document.createElement('button'); b.type = 'button'; b.dataset.spot = n[0]; b.textContent = n[1]; box.appendChild(b); });
    // みんなの区画と、そこに建った建物(データが読めてから足す)
    var addMinna = function () {
      if (!W) { setTimeout(addMinna, 300); return; }
      W.spots.forEach(function (s) {
        if (s.key !== 'calle' && s.key.indexOf('b_') !== 0) return;
        var b = document.createElement('button'); b.type = 'button'; b.dataset.spot = s.key; b.textContent = s.key === 'calle' ? s.name : '🏠 ' + s.name; box.appendChild(b);
      });
    };
    addMinna();
  })();

  // ---------- 小さい地図 ----------
  var miniCv = document.getElementById('miniCv'), mctx = miniCv.getContext('2d'), miniImg = null;
  function setupMini(img) { miniImg = img; }
  function drawMini() {
    if (!miniImg) return;
    var w = miniCv.width, h = miniCv.height;
    mctx.drawImage(miniImg, 0, 0, w, h);
    plug('mini', mctx, function (x, y) { return [(x - B[0]) / (B[1] - B[0]) * w, (B[3] - y) / (B[3] - B[2]) * h]; }, w);   // 2026-12-06 差しこみ部品も 小さい地図に 描ける(花の街道)
    var u = (pos.x - B[0]) / (B[1] - B[0]) * w, v = (B[3] - pos.y) / (B[3] - B[2]) * h;
    var fx = -Math.sin(yaw), fy = -Math.cos(yaw);   // three.js の向き → 地図(右=東・上=北)
    if (view === 'sky') { u = (orbit.target.x - B[0]) / (B[1] - B[0]) * w; v = (B[3] + orbit.target.z) / (B[3] - B[2]) * h; }
    mctx.save(); mctx.translate(u, v);
    if (view === 'walk') {
      mctx.rotate(Math.atan2(fx, -fy));
      mctx.beginPath(); mctx.moveTo(0, -13); mctx.lineTo(8, 9); mctx.lineTo(0, 4); mctx.lineTo(-8, 9); mctx.closePath();
      mctx.fillStyle = '#ff5aa5'; mctx.strokeStyle = '#fff'; mctx.lineWidth = 2.5; mctx.fill(); mctx.stroke();
    } else { mctx.beginPath(); mctx.arc(0, 0, 7, 0, Math.PI * 2); mctx.fillStyle = '#ff5aa5'; mctx.fill(); mctx.strokeStyle = '#fff'; mctx.lineWidth = 2; mctx.stroke(); }
    mctx.restore();
    mctx.fillStyle = 'rgba(11,16,36,.7)'; mctx.fillRect(w - 30, 6, 24, 26); mctx.fillStyle = '#e3c27a'; mctx.font = 'bold 18px sans-serif'; mctx.textAlign = 'center'; mctx.fillText('北', w - 18, 26);
  }
  document.getElementById('mini').addEventListener('click', function (e) {
    var r = miniCv.getBoundingClientRect();
    var x = B[0] + (e.clientX - r.left) / r.width * (B[1] - B[0]), y = B[3] - (e.clientY - r.top) / r.height * (B[3] - B[2]);
    var p = nearestWalk(x, y); pos.x = p[0]; pos.y = p[1]; pos.g = ground(pos.x, pos.y); camY = pos.g + eye;
    if (view !== 'walk') setView('walk');
    showHint('ここへ来ました'); camera.position.set(pos.x, camY, -pos.y); updateTreeLod(true);
  });

  // いまの場所の名前
  var placeEl = document.getElementById('placeName'), placeNow = '';
  function updatePlace() {
    var best = null, br = 1e9;
    W.areas.forEach(function (a) { var d = Math.hypot(pos.x - a[1], pos.y - a[2]); if (d < a[3] && a[3] < br) { best = a[0]; br = a[3]; } });
    if (!best) best = hTerrain(pos.x, pos.y) > 30 ? '丘と森' : '島のはずれ';
    if (pos.g < hTerrain(pos.x, pos.y) - 3 && window.OBRA_chikei && OBRA_chikei.eiga && OBRA_chikei.eiga()) best = '地底劇場 ・ 鍾乳洞';     // 2026-12-04 地下にいるときは 上の地上の名前を出さない
    if (best !== placeNow) { placeNow = best; placeEl.textContent = best; }
  }

  // ---------- 大きさ ----------
  function resize() {
    var w = app.clientWidth, h = app.clientHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize);

  // ---------- 細かさの見張り(2026-11-30 総点検: 重さ) ----------
  //   画面の上で 2.5 点(ドット)より小さく見える物は 描かない(遠くの小さな看板・灯り・小物)。目で見て分からない物だけ。
  //   ・ふつうの物: 大きさ(包む球の半径)と きょりで決める
  //   ・まとめ描き(InstancedMesh): いちばん大きい1こ の大きさで決める。ただし 数が多くて 集まると色や模様に見える物は 描く
  //   (タワーの骨組みのような まとめ描きの 小さい部品を遠くで へらすのは やめた: 小さい部品も 集まると幹の色や模様になり、へらすと色が変わる)
  //   部品が自分で visible を切りかえるのと ぶつからないよう、隠すのは layers(写す層)で行う。
  var hosoTick = 0, hosoList = null, hosoAt = 0, HOSO_PX = 2.5, _hv = new THREE.Vector3(), _hm = new THREE.Matrix4(), _hs = new THREE.Vector3();
  function hosoRefresh() {
    hosoList = [];
    scene.traverse(function (o) {
      if (!o.isMesh || !o.geometry || o.userData.hosoNo) return;
      var g = o.geometry; if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingSphere || !isFinite(g.boundingSphere.radius)) return;
      var e = o.userData.hoso;
      if (!e) {
        e = { r: g.boundingSphere.radius, im: !!o.isInstancedMesh, s: 0 };
        if (o.isInstancedMesh) {
          for (var i = 0; i < o.count; i++) { o.getMatrixAt(i, _hm); _hs.setFromMatrixScale(_hm); e.s = Math.max(e.s, Math.max(_hs.x, _hs.y, _hs.z)); } e.s *= g.boundingSphere.radius; if (!e.s) return;
          o.computeBoundingSphere();
        } else if (e.r > 6) { o.userData.hosoNo = true; return; }   // 大きい物は いつも描く
        o.userData.hoso = e;
      }
      hosoList.push(o);
    });
  }
  function hosoCull() {
    var now = performance.now();
    if (!hosoList || now - hosoAt > 6000) { hosoRefresh(); hosoAt = now; }
    var foc = (renderer.domElement.clientHeight || 600) / 2 / Math.tan(camera.fov * Math.PI / 360), cp = camera.position;
    for (var i = 0; i < hosoList.length; i++) {
      var o = hosoList[i], e = o.userData.hoso, sz, d, px;
      if (e.im) {
        if (!o.boundingSphere) o.computeBoundingSphere();
        _hv.copy(o.boundingSphere.center).applyMatrix4(o.matrixWorld); _hs.setFromMatrixScale(o.matrixWorld);
        d = Math.max(1, _hv.distanceTo(cp) - o.boundingSphere.radius * Math.max(_hs.x, _hs.y, _hs.z));
        px = 2 * e.s * Math.max(_hs.x, _hs.y, _hs.z) * foc / d;
        if (px * px * o.count > 12) px = HOSO_PX;     // 1こは小さくても 数が多くて 集まると色や模様に見える物(花畑・飾り)は 描く
      } else {
        if (!o.geometry.boundingSphere) { if (!o.geometry.attributes.position) continue; o.geometry.computeBoundingSphere(); }   // 2026-12-21 あとから できた形は まだ 大きさを 計っていないことがある(本番で ときどき 止まった)
        _hv.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); _hs.setFromMatrixScale(o.matrixWorld);
        sz = e.r * Math.max(_hs.x, _hs.y, _hs.z); d = Math.max(1, _hv.distanceTo(cp) - sz); px = 2 * sz * foc / d;
      }
      var hide = px < HOSO_PX;
      if (hide !== !!e.off) { e.off = hide; if (hide) { e.mask = o.layers.mask; o.layers.set(31); } else o.layers.mask = ((e.mask || 1) | o.layers.mask | 1) & ~(1 << 31); }   // 2026-12-06 地下の層(5)など ほかの層を消さない
    }
  }

  // ---------- 毎コマ ----------
  var clock = { last: performance.now() / 1000, elapsedTime: 0, getDelta: function () { var n = performance.now() / 1000, d = n - this.last; this.last = n; this.elapsedTime += d; return d; } }, frame = 0;   // 時計(THREE.Clock は r183 で古い扱いになったので自前で)
  // のぼれる段は 1.3m まで。下りも 1.3m まで(2026-11-30 総点検: 前は 下りは何mでも落ちられた → 崖や橋・岸のふちから落ちて
  //   もどれない所があった。のぼれない段は 下りもしない = 行けた所からは かならず もどれる。崖のふちで止まる)
  var STEP_UP = 1.3, STEP_DOWN = 1.3;
  // 歩く決まり(2026-11-30 ノブさん「急すぎる坂は のぼれなくていい(遠回りすれば行ける)。でも のぼれる所は のぼれるように。のっぺり平らにはしない」)
  //   ・スマホの速さに 左右されないよう、いつも 30cm ずつ 足を出して確かめる(前は 1コマで進む長さで のぼれる坂が変わった)
  //   ・1歩の段差は のぼりも下りも 1.3m まで(石段・低い塀・岸の段)
  //   ・急すぎる地面(約46度より急な斜面)は、もともと 島の歩ける地図(dodai_web.py)で 入れない。地形は けずらない
  //   ・30cm ずつだけだと とても急な崖(洞窟の横の 40m の崖)も のぼれてしまったので、50cm 先までに 1.3m 以上の差があれば止める(約70度より急な崖)
  //   (1.5m 先を見て 60度で止める案は、階段や橋のつなぎ目で まちがって止まり、もどれない所が 48→564 にふえたので やめた)
  var SUB = 0.3, LOOK = 0.5;
  function madeAt(x, y, g) {      // そこの高さが 作った物(差しこみ部品・お店の中・町の道や階段・木の橋の段)から来ているか
    if (plug('ground', x, y, g) !== null) return true;
    if (window.OBRA_minna && OBRA_minna.ground && OBRA_minna.ground(x, y, g) !== null) return true;
    if (window.OBRA_chikei && chikeiReady && OBRA_chikei.ground(x, y, g) !== null) return true;
    return footStep(x, y) !== null;
  }
  function stepTo(x, y, g, nx, ny) {      // 1歩(30cm 以内)。行けるなら 新しい高さ、行けないなら NaN
    if (!canWalk(nx, ny, g)) return NaN;
    var gn = ground(nx, ny, g), dz = gn - g;
    if (dz >= STEP_UP || -dz >= STEP_DOWN) return NaN;
    if (dz > 0.25 || dz < -0.25) {        // 1歩で 25cm 以上 上下する所だけ: 50cm 先までに 1.3m 以上の差がある所(約70度より急な崖)は のぼれない・下りられない(橋のはしなど ゆるい所は見ない)
      var L = Math.hypot(nx - x, ny - y) || 1, lx = x + (nx - x) / L * LOOK, ly = y + (ny - y) / L * LOOK;
      // 階段・橋・建物など 作った段々は 見ない(自然の地面の 崖だけ)
      if (!madeAt(nx, ny, g) && canWalk(lx, ly, gn)) { var gl = ground(lx, ly, gn); if ((dz > 0 && gl - g >= STEP_UP) || (dz < 0 && g - gl >= STEP_DOWN)) return NaN; }
    }
    return gn;
  }
  function moveBy(dx, dy) {
    var steps = Math.max(1, Math.ceil(Math.hypot(dx, dy) / SUB));
    for (var s = 0; s < steps; s++) {
      var nx = pos.x + dx / steps, ny = pos.y + dy / steps;
      var ga = stepTo(pos.x, pos.y, pos.g, nx, pos.y); if (ga === ga) { pos.x = nx; pos.g = ga; }
      var gb = stepTo(pos.x, pos.y, pos.g, pos.x, ny); if (gb === gb) { pos.y = ny; pos.g = gb; }
    }
  }
  // 2026-12-06 ノブさん「街を歩くときは速いままでいい。細かい家やお店に入ったときは少しゆっくり。そうしないと扱いづらい」
  // 部屋の中かどうか: まわり12方向に 6m まで 歩いてみて、10方向以上で 壁に止められたら「部屋の中」(通り・トンネルは前後が開いているので 速いまま)。
  // 部品が indoor(x, y, g) を持っていれば、その答えを先に使う(true=中・false=外)。8コマに1回だけ調べ、速さは なめらかに変える。
  var INDOOR = { k: 1, want: 1, n: 0 };
  function roomCheck() {
    var r = plug('indoor', pos.x, pos.y, pos.g); if (r === true || r === false) return r;
    var blocked = 0;
    for (var i = 0; i < 12; i++) {
      var a = i / 12 * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a), x = pos.x, y = pos.y, g = pos.g, ok = true;
      for (var d = 0.75; d <= 6.01; d += 0.75) { var gn = stepTo(x, y, g, pos.x + cx * d, pos.y + cy * d); if (gn !== gn) { ok = false; break; } x = pos.x + cx * d; y = pos.y + cy * d; g = gn; }
      if (!ok) blocked++;
      if (blocked >= 10) return true;
      if (i - blocked > 2) return false;     // 3方向 以上 開いていたら 外
    }
    return blocked >= 10;
  }
  function tick() {
    requestAnimationFrame(tick);
    if (!W || !mountain || !BUILT) return;
    if (window.OBRA_HOLD) { clock.getDelta(); return; }        // 2026-12-05 メダルの台を遊んでいる間は 島を描かない(スマホを軽く)
    var dt = Math.min(clock.getDelta(), 0.05), tt = clock.elapsedTime;
    if (view === 'walk') {
      var mx = move.x + ((keys.d || keys.arrowright) ? 1 : 0) - ((keys.a || keys.arrowleft) ? 1 : 0);
      var my = move.y + ((keys.s || keys.arrowdown) ? 1 : 0) - ((keys.w || keys.arrowup) ? 1 : 0);
      var len = Math.sqrt(mx * mx + my * my); if (len > 1) { mx /= len; my /= len; }
      if ((++INDOOR.n & 7) === 0) INDOOR.want = roomCheck() ? 0.45 : 1;          // 部屋の中は 0.45 倍(歩く 12→約5.4・走る 30→約13.5)
      INDOOR.k += (INDOOR.want - INDOOR.k) * Math.min(1, dt * 4);
      var speed = (run ? 30 : 12) * INDOOR.k * dt;   // 2026-11-25 ノブさん「歩くのが遅い。走るくらいがちょうどいい」/ 12-06 部屋の中は ゆっくり
      // three.js の向き yaw: 前 = (-sin yaw, -cos yaw)(x, z)→ データの (x, y) では (-sin yaw, +cos yaw)
      var fx = -Math.sin(yaw), fy = Math.cos(yaw), rx = Math.cos(yaw), ry = Math.sin(yaw);
      var dx = (fx * -my + rx * mx) * speed, dy = (fy * -my + ry * mx) * speed;
      if (dx || dy) moveBy(dx, dy);
      if (len > 0.05 && tapT) tapStop();                     // スティックや キーを使ったら トンと押した行き先は やめる
      if (tapT) {                                            // トンと押した所へ 歩いていく(向きも ゆっくり そちらへ)
        var tdx = tapT.x - pos.x, tdy = tapT.y - pos.y, td = Math.hypot(tdx, tdy);
        if (td < 0.9) tapStop();
        else {
          var want = Math.atan2(-tdx, tdy), dyaw = want - yaw; dyaw -= Math.round(dyaw / (2 * Math.PI)) * 2 * Math.PI;
          yaw += dyaw * Math.min(1, dt * 5);
          var sp = (run || (td > 30 && INDOOR.want === 1) ? 26 : 11) * INDOOR.k * dt * Math.max(0.25, Math.cos(Math.min(1.5, Math.abs(dyaw)))), k = Math.min(1, sp / td);
          var ox = pos.x, oy = pos.y; moveBy(tdx * k, tdy * k); tapT.moved += Math.hypot(pos.x - ox, pos.y - oy); tapT.t += dt;
          if (tapT.t > 0.7) { if (tapT.moved < 0.15) tapStop(); else { tapT.t = 0; tapT.moved = 0; } }   // 壁などで進めないときは やめる
          len = 1;
        }
      }
      if (tapRing) { tapRing.visible = !!tapT; if (tapT) { tapRing.position.set(tapT.x, tapT.g + 0.08, -tapT.y); tapRing.scale.setScalar(1 + 0.15 * Math.sin(tt * 6)); } }
      var target = pos.g + eye + (len > 0.05 ? Math.sin(tt * (run ? 13 : 8.5)) * (run ? 0.06 : 0.035) : 0);
      camY += (target - camY) * Math.min(1, dt * 10);
      camera.position.set(pos.x, camY, -pos.y);
      camera.rotation.set(pitch, yaw, 0);
      if ((frame++ & 7) === 0) { updatePlace(); }
    } else {
      orbit.update();
      pos.x = orbit.target.x; pos.y = -orbit.target.z; pos.g = orbit.target.y;
    }
    if (window.OBRA_minna && OBRA_minna.tick) { try { OBRA_minna.tick(dt, tt); } catch (e) { console.error(e); } }
    if (window.OBRA_chikei && chikeiReady) { try { OBRA_chikei.tick(dt, tt); } catch (e) { console.error(e); } }   // お店のお客さん・店主の画面
    // 影は、見ている所のまわりだけ
    var cx = view === 'walk' ? pos.x : orbit.target.x, cz = view === 'walk' ? -pos.y : orbit.target.z;
    // 2026-11-30 総点検(重さ): 空の高い所(見ている所から 遠い)からは、影の範囲(190m 四方)は 小さな点にしか見えないので、
    //   650〜900m で 影を だんだん うすくし、900m より遠いと 影の範囲を だれもいない遠い海へ移す(影の絵に 何も描かない)。
    //   空撮で 影が ぱっと消えないように うすくしてから消す。歩く目線と 近い空からの影は 前と同じ
    var shD = view === 'sky' ? camera.position.distanceTo(orbit.target) : 0, shI = Math.max(0, Math.min(1, (900 - shD) / 250));
    if (sun.shadow.intensity !== shI) sun.shadow.intensity = shI;
    if (shI <= 0) { cx = 30000; cz = 30000; }
    sun.target.position.set(cx, 0, cz); sun.position.set(cx + sunDir.x * 500, sunDir.y * 500, cz + sunDir.z * 500);
    sky.position.copy(camera.position); stars.position.copy(camera.position);
    sunDisc.position.set(camera.position.x + sunDir.x * 8000, camera.position.y + sunDir.y * 8000, camera.position.z + sunDir.z * 8000);
    if (timeName === 'sunset') sunDisc.position.y = Math.max(sunDisc.position.y, camera.position.y + 8000 * Math.sin(4.9 * Math.PI / 180));
    if (water) { water.material.normalMap.offset.set(tt * 0.012, tt * 0.008); }
    if (portal) { portal.rotation.x = tt * 0.6; portalGlow.material.opacity = 0.28 + 0.12 * Math.sin(tt * 2.2); caveLight.intensity = 1.2 + 0.3 * Math.sin(tt * 2.2); }
    if ((++lodTick % 20) === 0) { updateTreeLod(false); if (casaShop) casaShop.visible = view === 'walk' && Math.hypot(pos.x - casaPos[0], pos.y - casaPos[1]) < 70; }
    plug('tick', dt, tt);
    if ((++hosoTick % 12) === 5) hosoCull();
    if ((frame & 3) === 0) drawMini();
    if (KARUI) autoPr();
    if (window.OBRA_GAMEN && window.OBRA_GAMEN(renderer, scene, dt)) return;          // 2026-12-26 特等席の「花火だけの画面」が 出ている間は、島の かわりに そちらを描く(hamabe_tokutou.js)
    renderer.render(scene, camera);
  }
  // 2026-12-21 ノブさん「重たさが 気になる。スマホで サクサク。パソコンは そのまま」
  //   → スマホ(かるいモード)だけ: 1コマが おそい(1秒 35コマ より 少ない)が つづいたら 画面の細かさを 少し下げる(いちばん下 0.85)。
  //      速い状態が 長く つづけば 少しずつ 戻す(上は 1.25)。パソコンは 何も 変えない。
  var AP = { t: 0, n: 0, sum: 0, good: 0, base: Math.min(window.devicePixelRatio || 1, 1.25) }; AP.pr = AP.base;
  function autoPr() {
    var now = performance.now(), d = AP.t ? now - AP.t : 0; AP.t = now; if (!d || d > 250) return;   // 画面が うしろに あった時は 数えない
    AP.sum += d; if (++AP.n < 90) return;
    var avg = AP.sum / AP.n; AP.n = 0; AP.sum = 0;
    if (avg > 28.5 && AP.pr > 0.86) { AP.pr = Math.max(0.85, AP.pr - 0.15); AP.good = 0; renderer.setPixelRatio(AP.pr); resize(); }
    else if (avg < 19 && AP.pr < AP.base) { if (++AP.good >= 4) { AP.pr = Math.min(AP.base, AP.pr + 0.1); AP.good = 0; renderer.setPixelRatio(AP.pr); resize(); } }
    else AP.good = 0;
  }
  tick();

  // ---------- 記憶を へらす(2026-12-01) ----------
  //   ・大きな形のデータ(頂点 3000 以上のふつうの物)は、描く側(GPU)に渡したら 手元(JS)の写しを捨てる(見た目は同じ)。
  //     あとで形を読む処理(光線あて など)は 島には無い。まとめ描き・点・線は 動かすことがあるので 残す。
  //   ・写真の模様(jpg)も 渡したら 手元の写しを捨てる。かるいモードでは 512 より大きい模様を縮めてから渡す。
  //   あとから作られる物(近づくと作る京都の家・季節の飾り など)のために、ときどき見回る。
  var MEMSEEN = new WeakSet(), TEXK = ['map', 'normalMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'specularMap'];
  function dropArr() { if (this.array) this.__bytes = this.array.byteLength; this.array = null; }
  // かるいモード: 色(0〜1)は 1色 1バイトに、面の向きは 1つ 1バイトに 詰めかえる(見た目は ほぼ同じ・形のデータが 約4割へる)
  //   タワーの段のように 同じデータを使い回している形があるので、詰めかえた物を おぼえて使い回す
  var PACKED = new WeakMap();
  function packAttr(a, kind) {
    if (!a || !a.array || a.normalized || !(a.array instanceof Float32Array)) return null;
    var done = PACKED.get(a); if (done) return done;
    var src = a.array, n = src.length, out = kind === 'color' ? new Uint8Array(n) : new Int8Array(n), i, v;
    if (kind === 'color') for (i = 0; i < n; i++) { v = src[i]; out[i] = v <= 0 ? 0 : (v >= 1 ? 255 : Math.round(v * 255)); }
    else for (i = 0; i < n; i++) { v = src[i]; out[i] = v <= -1 ? -127 : (v >= 1 ? 127 : Math.round(v * 127)); }
    var b = new THREE.BufferAttribute(out, a.itemSize, true); PACKED.set(a, b); return b;
  }
  function dropImg(t) { var im = t.image; if (im && im.width) t.image = { width: im.width, height: im.height }; }
  function shrinkTex(t) {
    var im = t.image, w = im.width, h = im.height, k = 512 / Math.max(w, h); if (k >= 1) return;
    var c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w * k)); c.height = Math.max(1, Math.round(h * k));
    c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); t.image = c; t.needsUpdate = true;
  }
  function keiryou() {
    // 模様は 模様係が あずかる(形のデータを捨てる前に 見てもらう: 模様の貼り方の細かさを はかるのに 形が要る)
    if (MOYOU) { try { OBRA_moyou.miru(); } catch (e) { console.error(e); } }
    scene.traverse(function (o) {
      var g = o.geometry;
      if (g && !MEMSEEN.has(g)) {
        MEMSEEN.add(g);
        var pa = g.attributes && g.attributes.position;
        if (o.isMesh && !o.isInstancedMesh && !o.isSkinnedMesh && pa && pa.count >= 3000 && !(g.userData && g.userData.keep)) {
          if (!g.boundingSphere) g.computeBoundingSphere(); if (!g.boundingBox) g.computeBoundingBox();
          if (KARUI) ['color', 'normal'].forEach(function (k) { var nb = packAttr(g.attributes[k], k); if (nb) g.setAttribute(k, nb); });
          Object.keys(g.attributes).forEach(function (k) { var a = g.attributes[k]; if (a && !a.isInterleavedBufferAttribute && a.onUpload) a.onUpload(dropArr); });
          if (g.index && g.index.onUpload) g.index.onUpload(dropArr);
        }
      }
      if (MOYOU) return;
      var ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach(function (m) {
        TEXK.forEach(function (k) {
          var t = m[k]; if (!t || MEMSEEN.has(t) || !t.image || t.isRenderTargetTexture) return; MEMSEEN.add(t);
          var im = t.image, isPic = (typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement);
          var isCv = typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement;
          // 手描きの模様は 1024 以上の大きい物だけ縮める(あとで描きかえる小さな看板などは そのまま)
          if (KARUI && (im.width > 512 || im.height > 512) && (isPic || (isCv && (!t.isCanvasTexture || Math.max(im.width, im.height) >= 1024)))) { try { shrinkTex(t); } catch (e) {} }
          if (isPic && !t.isCanvasTexture && !t.isVideoTexture) t.onUpdate = dropImg;
        });
      });
    });
  }
  // 記憶の帳簿(2026-12-01): いま描く側(GPU)に置いている 形と模様の量を、島が自分で数える(どのブラウザでも同じに はかれる)
  //   形 = 頂点のデータ(捨てた物は 捨てる前の大きさ)・模様 = 幅×高さ×4(小さく縮めた模様は その大きさ)×1.33(ぼかし用の縮小版)
  function memo() {
    var gB = 0, tB = 0, aS = new Set(), tS = new Set(), nG = 0;
    scene.traverse(function (o) {
      var g = o.geometry;
      if (g && g.attributes) { nG++; for (var k in g.attributes) { var a = g.attributes[k]; if (a && !aS.has(a)) { aS.add(a); gB += a.array ? a.array.byteLength : (a.__bytes || 0); } } if (g.index && !aS.has(g.index)) { aS.add(g.index); gB += g.index.array ? g.index.array.byteLength : (g.index.__bytes || 0); } }
      if (o.isInstancedMesh && !aS.has(o.instanceMatrix)) { aS.add(o.instanceMatrix); gB += o.instanceMatrix.array.byteLength; }
      var ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      ms.forEach(function (m) { TEXK.forEach(function (k) {
        var t = m[k]; if (!t) return;
        var me = MOYOU ? OBRA_moyou.bytesOf(t) : null;
        if (me) return;      // 模様係が あずかっている模様は、下で まとめて足す(いま 描く側に置いている 本当の量)
        var sk = t.source || t; if (!tS.has(sk) && t.image) { tS.add(sk); tB += (t.image.width || 0) * (t.image.height || 0) * 4 * (t.generateMipmaps === false ? 1 : 1.33); }
      }); });   // 同じ絵を使い回している模様(写し)は 1回だけ数える
    });
    var js = (performance.memory && performance.memory.usedJSHeapSize) || 0;
    // 区画読みこみ係(kukaku.js)が あずかっている組の ようす(形の量 MB・予算 MB・近く用/中くらい/遠く用の区画の数)も いっしょに見る
    var kk = null;
    if (window.OBRA_kukaku) { try { var ks = OBRA_kukaku.info().sets; kk = {}; Object.keys(ks).forEach(function (n) { var q = ks[n]; kk[n] = { MB: Math.round(q.bytes / 1e4) / 100, yosanMB: Math.round(q.yosan / 1e4) / 100, d0: q.d0, d1: q.d1, d2: q.d2, tokyu: q.tokyu, state: q.state }; }); } catch (e) {} }
    var my = null; if (window.OBRA_moyou) { try { my = OBRA_moyou.info(); } catch (e) {} }
    if (my && my.on) tB += my.gpuMB * 1e6;
    return { geoMB: Math.round(gB / 1e6), texMB: Math.round(tB / 1e6), jsMB: Math.round(js / 1e6), objects: nG, karui: KARUI, tri: renderer.info.render.triangles, calls: renderer.info.render.calls, kukaku: kk, moyou: my };
  }
  var memTick = 0; setInterval(function () { memTick++; if (memTick < 30 || memTick % 4 === 0) { try { keiryou(); } catch (e) { console.error(e); } } }, 2500);

  // 確かめ用(自動チェックが使う)
  window.__obra = { kuLog: function () { return KU_LOG; }, W: function () { return W; }, goSpot: goSpot, setTime: jikanPick, jikan: jikanAuto, hinode: hinode, setView: setView, state: function () { return { x: pos.x, y: pos.y, g: pos.g, yaw: yaw, place: placeNow, view: view, time: timeName }; },
    walk: function (sec, mxv, myv) { move.x = mxv || 0; move.y = myv === undefined ? -1 : myv; setTimeout(function () { move.x = move.y = 0; }, sec * 1000); },
    look: function (y, p) { yaw = y; pitch = p || 0; },
    step: function (meters, side) { var fx = -Math.sin(yaw), fy = Math.cos(yaw), rx = Math.cos(yaw), ry = Math.sin(yaw), n = Math.ceil(Math.abs(meters) / 0.4), sd = side || 0;   // 確かめ用: 前へ meters 歩く
      for (var i = 0; i < n; i++) moveBy((fx + rx * sd) * meters / n, (fy + ry * sd) * meters / n); camY = pos.g + eye; camera.position.set(pos.x, camY, -pos.y); camera.rotation.set(pitch, yaw, 0); },
    pr: function () { return renderer.getPixelRatio(); },
    info: function () { var r = renderer.info.render; return { tri: r.triangles, calls: r.calls, pts: r.points, lines: r.lines, geo: renderer.info.memory.geometries, tex: renderer.info.memory.textures }; },
    canWalk: function (x, y, g) { return canWalk(x, y, g); }, indoor: function () { return { k: +INDOOR.k.toFixed(2), room: INDOOR.want < 1, check: roomCheck() }; }, ground: function (x, y, g) { return ground(x, y, g); }, hT: function (x, y) { return hTerrain(x, y); },   // 確かめ用(2026-11-30 総点検): 歩ける所・高さ
    dev: function () { return { r: renderer, s: scene, c: camera }; }, karui: function () { return KARUI; }, memo: function () { return memo(); }, rules: { up: STEP_UP, down: STEP_DOWN, sub: SUB }, stepOK: function (x, y, g, nx, ny) { return stepTo(x, y, g, nx, ny); },
    setPosRaw: function (x, y, g) { pos.x = x; pos.y = y; pos.g = g; },   // 確かめ用: 立ち位置だけ変える(歩く判定を「そこに立っているとき」で調べる)                                                                                                 // 確かめ用: 重さを測る
    minna: function () { return window.OBRA_minna ? OBRA_minna.info() : null; },
    cam: function (x, y, z, tx, ty, tz) { setView('sky'); camera.position.set(x, z, -y); orbit.target.set(tx, tz, -ty); orbit.update(); },   // 確かめ用: 空から好きな所を見る
    at: function (x, y, yw, p, g) { if (view !== 'walk') setView('walk'); pos.x = x; pos.y = y; pos.g = ground(x, y, g); camY = pos.g + eye; yaw = yw; pitch = p || 0; camera.position.set(pos.x, camY, -pos.y); updateTreeLod(true); } };
})();
