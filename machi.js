/* オブラ・エテルナ 島のまん中の町(2026-11-30)
   ノブさん「地中海や色々な世界遺産を ふんだんに。ただ あればいいのではなく バランスが大事。見て楽しいアート作品のように、
   色と鮮やかさとバランス。歩いて面白く。外壁を整え、見た目を重視。なるべく入れるように。クリスマスのライトアップの季節」
   ・西 = ベネチア風(運河・石の岸・アーチの橋・ゴンドラ・鐘楼)
   ・まん中 = リスボン風(タイル貼りのカラフルな細い家)
   ・東 = バルセロナ風(角を切った街区・鉄のバルコニー・モザイクの丸屋根)
   ・(2026-11-30 蜘蛛の巣の町=青い迷路の町は 世界の市場 egakikata/ichiba.js に作りかえた。buildMedina は もう使わない)
   建物の場所は dougu/dodai_land.py が決めて world.json の machi に入る。色や数字は sekkeizu/machi/machi.json。
   夜は窓があかるくなり、クリスマスの電球が町じゅうに灯る。 */
(function () {
  'use strict';
  var THREE, scene, W, hT, CFG, host;
  var P = { name: 'machi', replacesBridges: true, replacesTownHouses: true, replacesHub: true };
  var NIGHTM = [], XM = null, GOND = [], gondI = null, OPEN = [], OPENHASH = {}, BLOCKS = [], CANSEG = [], CANHASH = {}, BRIDGES = [];

  function rnd(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function col(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }
  function mul(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }

  // ---------- 形をまとめる道具(データの座標 x=東 y=北 z=高さ → three の (x, z, -y)) ----------
  function G() { this.p = []; this.n = []; this.u = []; this.c = []; }
  G.prototype.tri = function (a, b, c, ua, ub, uc, cl, nn) {
    var ax = a[0], ay = a[2], az = -a[1], bx = b[0], by = b[2], bz = -b[1], cx = c[0], cy = c[2], cz = -c[1];
    var n = nn;
    if (!n) {
      var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, L = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
      n = [nx / L, ny / L, nz / L];
    }
    this.p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    for (var i = 0; i < 3; i++) { this.n.push(n[0], n[1], n[2]); this.c.push(cl[0], cl[1], cl[2]); }
    this.u.push(ua[0], ua[1], ub[0], ub[1], uc[0], uc[1]);
  };
  G.prototype.quad = function (a, b, c, d, ua, ub, uc, ud, cl) { this.tri(a, b, c, ua, ub, uc, cl); this.tri(a, c, d, ua, uc, ud, cl); };
  // 2面(うらからも見える板)
  G.prototype.quad2 = function (a, b, c, d, cl) { this.quad(a, b, c, d, [0, 0], [1, 0], [1, 1], [0, 1], cl); this.quad(d, c, b, a, [0, 1], [1, 1], [1, 0], [0, 0], cl); };
  G.prototype.mesh = function (mat, shadow) {
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    var m = new THREE.Mesh(g, mat); m.castShadow = shadow !== false; m.receiveShadow = true; scene.add(m); return m;
  };
  G.prototype.count = function () { return this.p.length / 9; };
  // 箱(回転つき)。top=false でふたなし
  function box(g, cx, cy, z0, z1, w, d, rot, cl, opt) {
    opt = opt || {};
    var c = Math.cos(rot), s = Math.sin(rot);
    var k = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(function (q) { return [cx + q[0] * c - q[1] * s, cy + q[0] * s + q[1] * c]; });
    var len = [w, d, w, d];
    for (var i = 0; i < 4; i++) {
      var a = k[i], b = k[(i + 1) % 4], sh = (i % 2) ? 0.82 : 1;
      g.quad([a[0], a[1], z0], [b[0], b[1], z0], [b[0], b[1], z1], [a[0], a[1], z1], [0, 0], [len[i], 0], [len[i], z1 - z0], [0, z1 - z0], opt.side ? mul(cl, sh) : cl);
    }
    if (opt.top !== false) g.quad([k[0][0], k[0][1], z1], [k[1][0], k[1][1], z1], [k[2][0], k[2][1], z1], [k[3][0], k[3][1], z1], [0, 0], [1, 0], [1, 1], [0, 1], opt.topCol || cl);
    if (opt.bottom) g.quad([k[3][0], k[3][1], z0], [k[2][0], k[2][1], z0], [k[1][0], k[1][1], z0], [k[0][0], k[0][1], z0], [0, 0], [1, 0], [1, 1], [0, 1], cl);
  }
  // 円柱(n 角)
  function cyl(g, cx, cy, z0, z1, r0, r1, n, cl, top) {
    for (var i = 0; i < n; i++) {
      var a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      g.quad([cx + r0 * Math.cos(a0), cy + r0 * Math.sin(a0), z0], [cx + r0 * Math.cos(a1), cy + r0 * Math.sin(a1), z0], [cx + r1 * Math.cos(a1), cy + r1 * Math.sin(a1), z1], [cx + r1 * Math.cos(a0), cy + r1 * Math.sin(a0), z1], [i / n, 0], [(i + 1) / n, 0], [(i + 1) / n, 1], [i / n, 1], cl);
      if (top) g.tri([cx, cy, z1], [cx + r1 * Math.cos(a0), cy + r1 * Math.sin(a0), z1], [cx + r1 * Math.cos(a1), cy + r1 * Math.sin(a1), z1], [0.5, 0.5], [0, 0], [1, 0], cl);
    }
  }
  // 丸屋根(半球を n×m で)
  function dome(g, cx, cy, z0, r, h, n, m, colf) {
    for (var j = 0; j < m; j++) for (var i = 0; i < n; i++) {
      var e0 = j / m * Math.PI / 2, e1 = (j + 1) / m * Math.PI / 2, a0 = i / n * Math.PI * 2, a1 = (i + 1) / n * Math.PI * 2;
      function P(a, e) { return [cx + r * Math.cos(e) * Math.cos(a), cy + r * Math.cos(e) * Math.sin(a), z0 + h * Math.sin(e)]; }
      var cl = colf(i, j);
      if (j === m - 1) g.tri(P(a0, e0), P(a1, e0), P(a0, e1), [0, 0], [1, 0], [0, 1], cl);
      else g.quad(P(a0, e0), P(a1, e0), P(a1, e1), P(a0, e1), [0, 0], [1, 0], [1, 1], [0, 1], cl);
    }
  }
  // 寄棟屋根
  function hip(g, cx, cy, z0, w, d, rh, rot, cl, eave) {
    var e = eave || 0.5, c = Math.cos(rot), s = Math.sin(rot);
    function Pt(u, v, z) { return [cx + u * c - v * s, cy + u * s + v * c, z]; }
    var W2 = w / 2 + e, D2 = d / 2 + e, ridge = Math.max(0, W2 - D2), zt = z0 + rh;
    if (w < d) { ridge = Math.max(0, D2 - W2); }
    var a = Pt(-W2, -D2, z0 - 0.15), b = Pt(W2, -D2, z0 - 0.15), cc = Pt(W2, D2, z0 - 0.15), dd = Pt(-W2, D2, z0 - 0.15);
    var r1, r2;
    if (w >= d) { r1 = Pt(-ridge, 0, zt); r2 = Pt(ridge, 0, zt); g.quad(a, b, r2, r1, [0, 0], [w / 3, 0], [w / 3, 1], [0, 1], cl); g.quad(cc, dd, r1, r2, [0, 0], [w / 3, 0], [w / 3, 1], [0, 1], cl); g.tri(b, cc, r2, [0, 0], [1, 0], [0.5, 1], mul(cl, 0.9)); g.tri(dd, a, r1, [0, 0], [1, 0], [0.5, 1], mul(cl, 0.9)); }
    else { r1 = Pt(0, -ridge, zt); r2 = Pt(0, ridge, zt); g.quad(b, cc, r2, r1, [0, 0], [d / 3, 0], [d / 3, 1], [0, 1], mul(cl, 0.9)); g.quad(dd, a, r1, r2, [0, 0], [d / 3, 0], [d / 3, 1], [0, 1], mul(cl, 0.9)); g.tri(a, b, r1, [0, 0], [1, 0], [0.5, 1], cl); g.tri(cc, dd, r2, [0, 0], [1, 0], [0.5, 1], cl); }
    g.quad(dd, cc, b, a, [0, 0], [1, 0], [1, 1], [0, 1], mul(cl, 0.5));       // 軒の裏
  }

  // ---------- 壁の模様(1マス = 横 3.3m × 1階分。上から 0:上の階の窓A 1:上の階の窓B 2:1階のお店 3:1階の戸口) ----------
  // 絵の色 + 「壁の所」の印(白い所だけ 建物の色をのせる)。夜の窓あかり用の絵も作る。
  function tex4(draw) {
    function make(kind) {
      var cv = document.createElement('canvas'); cv.width = 256; cv.height = 1024; var g = cv.getContext('2d');
      for (var k = 0; k < 4; k++) { g.save(); g.translate(0, k * 256); g.beginPath(); g.rect(0, 0, 256, 256); g.clip(); draw(g, k, kind); g.restore(); }
      var t = new THREE.CanvasTexture(cv); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
      t.anisotropy = Math.min(8, host.renderer.capabilities.getMaxAnisotropy());
      if (kind === 'c') t.colorSpace = THREE.SRGBColorSpace;
      return t;
    }
    return { c: make('c'), m: make('m'), e: make('e') };
  }
  // kind: 'c' = 色, 'm' = 壁の印(白=建物の色をのせる), 'e' = 夜の窓あかり
  function P_(g, kind, cc, isWall, glowCol) {      // 塗る色を決める
    if (kind === 'c') g.fillStyle = cc;
    else if (kind === 'm') g.fillStyle = isWall ? '#fff' : '#000';
    else g.fillStyle = glowCol || '#000';
  }
  function stucco(g, kind, rr, base, soft) {       // しっくいの壁(まだら)
    P_(g, kind, base || '#efeae2', true); g.fillRect(0, 0, 256, 256);
    if (kind === 'c') { for (var i = 0; i < 260; i++) { g.fillStyle = 'rgba(' + (rr() < 0.5 ? '90,70,50' : '255,255,255') + ',' + ((0.03 + rr() * 0.05) * (soft || 1)) + ')'; var r = 4 + rr() * 22; g.beginPath(); g.arc(rr() * 256, rr() * 256, r, 0, 7); g.fill(); } }
  }
  function archPath(g, x, y, w, h, pointed) {      // アーチ形の窓の輪郭(下が y+h)
    g.beginPath(); g.moveTo(x, y + h); g.lineTo(x, y + w / 2);
    if (pointed) { g.quadraticCurveTo(x, y, x + w / 2, y - w * 0.18); g.quadraticCurveTo(x + w, y, x + w, y + w / 2); }
    else g.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
    g.lineTo(x + w, y + h); g.closePath();
  }
  function texVenezia() {
    return tex4(function (g, k, kind) {
      var rr = rnd(11 + k); stucco(g, kind, rr, '#f1ebe1');
      var stone = '#f3eee4', glass = '#2a2b33', shut = '#3f5f4a';
      if (k === 0 || k === 1) {
        if (k === 0) {        // とがったアーチの窓(ベネチアン・ゴシック)+よろい戸
          P_(g, kind, stone, false); archPath(g, 84, 46, 88, 186, true); g.fill();
          P_(g, kind, glass, false, '#000'); archPath(g, 96, 60, 64, 166, true); g.fill();
          if (kind === 'e') { g.fillStyle = '#e8a860'; archPath(g, 96, 60, 64, 166, true); g.fill(); }
          P_(g, kind, shut, false); g.fillRect(48, 70, 30, 156); g.fillRect(178, 70, 30, 156);
          if (kind === 'c') { g.fillStyle = 'rgba(0,0,0,.25)'; for (var y = 74; y < 226; y += 9) { g.fillRect(50, y, 26, 2); g.fillRect(180, y, 26, 2); } }
          P_(g, kind, stone, false); g.fillRect(70, 230, 116, 12);
        } else {              // 2つ並んだアーチ窓(ビフォラ)+小さなバルコニーの石の手すり
          P_(g, kind, stone, false); g.fillRect(52, 36, 152, 206);
          [62, 132].forEach(function (x) { P_(g, kind, glass, false, '#000'); archPath(g, x, 50, 62, 172, true); g.fill(); });
          if (kind === 'e') { g.fillStyle = '#ffd59a'; archPath(g, 62, 50, 62, 172, true); g.fill(); }
          P_(g, kind, stone, false); g.fillRect(44, 196, 168, 10); for (var x = 50; x < 206; x += 12) g.fillRect(x, 206, 6, 30); g.fillRect(44, 234, 168, 10);
        }
      } else if (k === 2) {   // 1階: 大きな丸アーチ(水の門・お店)
        P_(g, kind, '#e8dfcf', false); archPath(g, 40, 30, 176, 226, false); g.fill();
        P_(g, kind, '#2b2622', false, '#ffb862'); archPath(g, 56, 46, 144, 210, false); g.fill();
        if (kind === 'c') { g.fillStyle = 'rgba(255,190,110,.18)'; g.fillRect(56, 150, 144, 106); g.fillStyle = '#6b4a2e'; for (var xx = 64; xx < 200; xx += 22) g.fillRect(xx, 120, 4, 136); }
        P_(g, kind, '#e8dfcf', false); g.fillRect(0, 0, 256, 14);
      } else {                // 1階: 木の扉と 鉄格子の小窓
        P_(g, kind, '#e8dfcf', false); g.fillRect(0, 226, 256, 30); g.fillRect(0, 0, 256, 14);
        P_(g, kind, stone, false); archPath(g, 86, 70, 84, 186, false); g.fill();
        P_(g, kind, '#5a3a24', false, '#7a4a20'); archPath(g, 96, 80, 64, 176, false); g.fill();
        P_(g, kind, glass, false, '#000'); g.fillRect(20, 90, 44, 70); g.fillRect(192, 90, 44, 70);
        if (kind === 'c') { g.fillStyle = '#222'; for (var x2 = 22; x2 < 64; x2 += 9) { g.fillRect(x2, 90, 2, 70); g.fillRect(x2 + 172, 90, 2, 70); } }
      }
    });
  }
  function texLisboa() {
    return tex4(function (g, k, kind) {
      var rr = rnd(31 + k);
      // アズレージョ(タイル): 壁の色の上に もようを白っぽく
      P_(g, kind, '#e9edf2', true); g.fillRect(0, 0, 256, 256);
      if (kind === 'c') {
        for (var ty = 0; ty < 256; ty += 32) for (var tx = 0; tx < 256; tx += 32) {
          g.fillStyle = 'rgba(255,255,255,.55)'; g.fillRect(tx + 1, ty + 1, 30, 30);
          g.strokeStyle = 'rgba(40,60,110,.35)'; g.lineWidth = 2; g.beginPath(); g.arc(tx + 16, ty + 16, 9, 0, 7); g.stroke();
          g.beginPath(); g.moveTo(tx + 16, ty + 2); g.lineTo(tx + 30, ty + 16); g.lineTo(tx + 16, ty + 30); g.lineTo(tx + 2, ty + 16); g.closePath(); g.stroke();
          g.fillStyle = 'rgba(30,50,100,.25)'; g.fillRect(tx, ty, 32, 1); g.fillRect(tx, ty, 1, 32);
        }
      }
      var stone = '#f7f5ef', glass = '#273042';
      if (k === 0 || k === 1) {
        P_(g, kind, stone, false); g.fillRect(70, 30, 116, 214);
        P_(g, kind, glass, false, k === 0 ? '#ffd38e' : '#000'); g.fillRect(84, 44, 88, 186);
        if (kind === 'c') { g.fillStyle = '#f7f5ef'; g.fillRect(126, 44, 4, 186); g.fillRect(84, 110, 88, 4); g.fillRect(84, 170, 88, 4); }
        if (k === 1) {       // 鉄の小さなバルコニー
          P_(g, kind, '#242424', false); g.fillRect(60, 190, 136, 6); g.fillRect(60, 238, 136, 6); for (var x = 64; x < 196; x += 10) g.fillRect(x, 196, 3, 42);
        }
      } else if (k === 2) {
        P_(g, kind, stone, false); g.fillRect(24, 40, 208, 216);
        P_(g, kind, '#2a2a2e', false, '#ffcc88'); g.fillRect(38, 54, 180, 202);
        if (kind === 'c') { g.fillStyle = 'rgba(255,210,150,.22)'; g.fillRect(38, 140, 180, 116); g.fillStyle = stone; g.fillRect(126, 54, 5, 202); }
        P_(g, kind, '#c9b48a', false); g.fillRect(0, 0, 256, 12);
      } else {
        P_(g, kind, stone, false); g.fillRect(84, 40, 88, 216); g.fillRect(0, 0, 256, 12);
        P_(g, kind, '#2f5a46', false, '#5a3a1a'); g.fillRect(96, 54, 64, 202);
        P_(g, kind, glass, false, '#000'); g.fillRect(16, 70, 48, 92); g.fillRect(192, 70, 48, 92);
      }
    });
  }
  function texEixample() {
    return tex4(function (g, k, kind) {
      var rr = rnd(51 + k);
      P_(g, kind, '#eee7da', true); g.fillRect(0, 0, 256, 256);
      if (kind === 'c') { g.fillStyle = 'rgba(120,100,70,.10)'; for (var y = 0; y < 256; y += 32) g.fillRect(0, y, 256, 2); for (var i = 0; i < 160; i++) { g.fillStyle = 'rgba(120,100,70,' + (rr() * 0.05) + ')'; g.fillRect(rr() * 256, rr() * 256, 6 + rr() * 20, 3); } }
      var stone = '#f5efe2', glass = '#2c3038';
      if (k === 0 || k === 1) {      // 背の高いバルコニーの扉(石のかざり枠)
        P_(g, kind, stone, false); g.fillRect(66, 18, 124, 238);
        if (kind === 'c') { g.fillStyle = '#e4d6bb'; g.beginPath(); g.moveTo(58, 26); g.lineTo(128, 0); g.lineTo(198, 26); g.closePath(); g.fill(); }
        P_(g, kind, glass, false, k === 0 ? '#ffd9a0' : '#000'); g.fillRect(80, 34, 96, 222);
        if (kind === 'c') { g.fillStyle = stone; g.fillRect(126, 34, 4, 222); g.fillStyle = '#5d6b55'; g.fillRect(74, 34, 6, 222); g.fillRect(176, 34, 6, 222); }
        if (kind === 'c' && k === 1) { g.fillStyle = '#d65a3a'; g.fillRect(66, 18, 124, 6); g.fillStyle = '#2f7f8a'; g.fillRect(66, 24, 124, 4); }   // モザイクの差し色
      } else if (k === 2) {
        P_(g, kind, '#d8ccb4', false); g.fillRect(0, 0, 256, 256);
        if (kind === 'c') { g.fillStyle = 'rgba(0,0,0,.08)'; for (var y2 = 0; y2 < 256; y2 += 24) g.fillRect(0, y2, 256, 2); }
        P_(g, kind, '#272a30', false, '#ffd093'); g.fillRect(22, 36, 212, 220);
        if (kind === 'c') { g.fillStyle = 'rgba(255,215,160,.25)'; g.fillRect(22, 130, 212, 126); g.fillStyle = '#d8ccb4'; g.fillRect(124, 36, 8, 220); g.fillRect(22, 90, 212, 6); }
      } else {
        P_(g, kind, '#d8ccb4', false); g.fillRect(0, 0, 256, 256);
        P_(g, kind, '#6b4a30', false, '#6a4420'); archPath(g, 78, 40, 100, 216, false); g.fill();
        P_(g, kind, glass, false, '#000'); g.fillRect(14, 60, 44, 110); g.fillRect(198, 60, 44, 110);
      }
    });
  }
  function texMedina() {
    return tex4(function (g, k, kind) {
      var rr = rnd(71 + k); stucco(g, kind, rr, '#f2f0ec', 0.35);
      if (k === 0 || k === 1) {
        P_(g, kind, '#1d2a44', false, k === 0 ? '#ffb86a' : '#000'); archPath(g, 100, 80, 56, 100, false); g.fill();
        if (kind === 'c') { g.fillStyle = '#c99f5a'; for (var x = 104; x < 154; x += 10) g.fillRect(x, 92, 3, 88); }
        if (k === 1) { P_(g, kind, '#c4572e', false); g.fillRect(92, 184, 72, 18); P_(g, kind, '#3e8a3e', false); g.beginPath(); g.arc(110, 182, 10, 0, 7); g.arc(138, 180, 12, 0, 7); g.fill(); }
      } else {
        P_(g, kind, '#e9e5dc', false); archPath(g, 78, 60, 100, 196, false); g.fill();
        P_(g, kind, k === 2 ? '#1f4f8f' : '#8a5a2b', false, '#ff9a4a'); archPath(g, 88, 70, 80, 186, false); g.fill();
        if (kind === 'c') { g.fillStyle = 'rgba(255,255,255,.25)'; for (var y = 90; y < 250; y += 18) g.fillRect(92, y, 72, 2); g.fillStyle = '#d4a849'; g.beginPath(); g.arc(150, 170, 4, 0, 7); g.fill(); }
        if (kind === 'c') { g.fillStyle = '#b8502a'; g.fillRect(24, 214, 30, 42); g.fillRect(202, 214, 30, 42); g.fillStyle = '#4a9a4a'; g.beginPath(); g.arc(39, 208, 16, 0, 7); g.arc(217, 208, 16, 0, 7); g.fill(); }
      }
    });
  }
  function roofTex() {
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 128; var g = cv.getContext('2d');
    g.fillStyle = '#d8d8d8'; g.fillRect(0, 0, 128, 128);
    for (var y = 0; y < 128; y += 16) { g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(0, y, 128, 3); for (var x = (y / 16 % 2) * 8; x < 128; x += 16) { g.fillStyle = 'rgba(255,255,255,.18)'; g.fillRect(x, y + 4, 8, 11); g.fillStyle = 'rgba(0,0,0,.12)'; g.fillRect(x + 7, y + 3, 2, 13); } }
    var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function facadeMat(T) {
    var m = new THREE.MeshLambertMaterial({ map: T.c, vertexColors: true, emissive: 0xffc98a, emissiveMap: T.e, emissiveIntensity: 0 });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.tMask = { value: T.m };
      sh.fragmentShader = 'uniform sampler2D tMask;\n' + sh.fragmentShader
        .replace('#include <color_fragment>', '')
        .replace('#include <map_fragment>', 'vec4 texelColor = texture2D( map, vMapUv ); float wm = texture2D( tMask, vMapUv ).r; diffuseColor.rgb *= mix( texelColor.rgb, texelColor.rgb * vColor.rgb, wm );');
    };
    host.glow(m, 0.9); return m;
  }

  // ---------- 建物 ----------
  var ZN = ['ベネチア', 'リスボン', 'バルセロナ'];
  var TRIM = null, ROOFC = null;
  function buildMachi() {
    var TX = [texVenezia(), texLisboa(), texEixample()];
    var mats = TX.map(facadeMat), walls = [new G(), new G(), new G()];
    var trim = new G(), roof = new G(), iron = new G(), cloth = new G(), inner = new G(), dark = new G();
    var H1 = CFG['1階の階の高さ'] || 4.2, HU = CFG['上の階の高さ'] || 3.3;
    TRIM = [col('#efe6d6'), col('#f6f3ec'), col('#e9dfcc')];
    ROOFC = [col('#b5583a'), col('#c8643c'), col('#c49a78')];
    var AWN = [col('#b9352f'), col('#2f6f9f'), col('#e0a33a'), col('#2f7a52'), col('#d9667a')];
    var TOPZ = [];
    W.machi.forEach(function (b, bi) {
      var x = b[0], y = b[1], w = b[2], d = b[3], rot = b[4], fl = b[5], z = b[6], ci = b[7], seed = b[8], fg = b[9];
      var rr = rnd(seed + 7), D = CFG['地区'][ZN[z]], cl = col(D['色'][ci % D['色'].length]);
      var c = Math.cos(rot), s = Math.sin(rot);
      function Pt(u, v, h) { return [x + u * c - v * s, y + u * s + v * c, h]; }
      var z0 = hT(x, y), Ht = H1 + (fl - 1) * HU, ztop = z0 + Ht;
      var open = (fg & 2) !== 0, water = (fg & 1) !== 0, corner = (fg & 4) !== 0;
      var ow = Math.min(w - 2.4, 5.4);
      // 壁: 4つの面 × 階
      var sides = [[-w / 2, -d / 2, w / 2, -d / 2, w], [w / 2, -d / 2, w / 2, d / 2, d], [w / 2, d / 2, -w / 2, d / 2, w], [-w / 2, d / 2, -w / 2, -d / 2, d]];
      sides.forEach(function (sd, si) {
        var L = sd[4], bays = Math.max(1, Math.round(L / 3.3));
        for (var f = 0; f < fl; f++) {
          var zb = z0 + (f === 0 ? -1.2 : H1 + (f - 1) * HU), zt = z0 + (f === 0 ? H1 : H1 + f * HU);
          var tile = f === 0 ? ((si === 0 && (rr() < 0.55 || water)) ? 2 : 3) : (((seed >> (f + si)) & 1) ? 0 : 1);
          if (z === 2 && f > 0 && si === 0) tile = (f % 2) ? 1 : 0;
          var v0 = 1 - (tile + 1) / 4 + 0.002, v1 = 1 - tile / 4 - 0.002;
          var wc = (si % 2) ? mul(cl, 0.9) : cl;
          if (f === 0 && si === 0 && open) {          // 入れるお店: 正面の1階に大きな入口
            var u0 = -ow / 2, u1 = ow / 2, A = sd[0], tl = function (u) { return (u + w / 2) / 3.3; };
            walls[z].quad(Pt(-w / 2, -d / 2, zb), Pt(u0, -d / 2, zb), Pt(u0, -d / 2, zt), Pt(-w / 2, -d / 2, zt), [tl(-w / 2), v0], [tl(u0), v0], [tl(u0), v1], [tl(-w / 2), v1], wc);
            walls[z].quad(Pt(u1, -d / 2, zb), Pt(w / 2, -d / 2, zb), Pt(w / 2, -d / 2, zt), Pt(u1, -d / 2, zt), [tl(u1), v0], [tl(w / 2), v0], [tl(w / 2), v1], [tl(u1), v1], wc);
            trim.quad(Pt(u0, -d / 2, z0 + 3.1), Pt(u1, -d / 2, z0 + 3.1), Pt(u1, -d / 2, zt), Pt(u0, -d / 2, zt), [0, 0], [1, 0], [1, 1], [0, 1], TRIM[z]);
            continue;
          }
          var A2 = Pt(sd[0], sd[1], zb), B2 = Pt(sd[2], sd[3], zb), C2 = Pt(sd[2], sd[3], zt), D2 = Pt(sd[0], sd[1], zt);
          walls[z].quad(A2, B2, C2, D2, [0, v0], [bays, v0], [bays, v1], [0, v1], wc);
        }
      });
      // 屋根の上のふた(寄棟は下にかくれる)
      var k4 = [Pt(-w / 2, -d / 2, ztop), Pt(w / 2, -d / 2, ztop), Pt(w / 2, d / 2, ztop), Pt(-w / 2, d / 2, ztop)];
      roof.quad(k4[0], k4[1], k4[2], k4[3], [0, 0], [1, 0], [1, 1], [0, 1], mul(ROOFC[z], 0.8));
      // 1階と2階のあいだの帯・てっぺんの軒(コーニス)
      box(trim, x, y, z0 + H1 - 0.12, z0 + H1 + 0.18, w + 0.24, d + 0.24, rot, TRIM[z], { top: true });
      if (z === 2) box(trim, x, y, ztop - 0.2, ztop + 0.55, w + 0.7, d + 0.7, rot, TRIM[z], { top: true });
      else box(trim, x, y, ztop - 0.15, ztop + 0.35, w + 0.5, d + 0.5, rot, TRIM[z], { top: false });
      // 屋根
      if (z === 0) {
        hip(roof, x, y, ztop + 0.35, w, d, 1.6 + rr() * 0.6, rot, mix(ROOFC[0], [0.62, 0.3, 0.2], rr() * 0.4), 0.55);
        var nch = 1 + (rr() < 0.5 ? 1 : 0);      // ベネチアの じょうご形の煙突
        for (var q = 0; q < nch; q++) {
          var pc = Pt((rr() - 0.5) * w * 0.6, (rr() - 0.5) * d * 0.5, 0);
          cyl(trim, pc[0], pc[1], ztop + 0.8, ztop + 3.0, 0.32, 0.32, 6, mul(cl, 0.85), false);
          cyl(trim, pc[0], pc[1], ztop + 3.0, ztop + 3.9, 0.32, 0.75, 6, mul(cl, 0.8), true);
        }
      } else if (z === 1) {
        hip(roof, x, y, ztop + 0.35, w, d, 1.9 + rr() * 0.6, rot, mix(ROOFC[1], [0.85, 0.42, 0.25], rr() * 0.5), 0.6);
      } else {
        // 平らな屋根: 手すり壁と屋上の小屋。角の建物はモザイクの丸屋根の塔
        box(trim, x, y, ztop + 0.55, ztop + 1.4, w + 0.7, d + 0.7, rot, mul(TRIM[2], 0.95), { top: false });
        if (rr() < 0.5) box(roof, x + (rr() - 0.5) * w * 0.4, y + (rr() - 0.5) * d * 0.3, ztop + 0.55, ztop + 3.0, 3.2, 3.2, rot, mul(cl, 0.95), { side: true });
        if (corner) {
          var pc2 = Pt(0, -d / 2 + 2.6, 0), TR = [col('#2f8fa0'), col('#e2b33c'), col('#d65a3a'), col('#4a9a5a'), col('#f2efe6'), col('#3a62b0')];
          cyl(walls[2], pc2[0], pc2[1], ztop + 0.5, ztop + 4.6, 2.6, 2.6, 12, cl, false);
          box(trim, pc2[0], pc2[1], ztop + 4.5, ztop + 4.9, 6.0, 6.0, rot + Math.PI / 4, TRIM[2], { top: true });
          dome(roof, pc2[0], pc2[1], ztop + 4.9, 2.7, 3.6, 12, 5, function (i, j) { return TR[(i * 7 + j * 3 + seed) % TR.length]; });
          cyl(iron, pc2[0], pc2[1], ztop + 8.4, ztop + 10.2, 0.12, 0.02, 5, col('#c9a640'), true);
        }
      }
      // バルコニー
      if (fl > 1) {
        var bays0 = Math.max(1, Math.round(w / 3.3)), bw = w / bays0;
        for (var f2 = 1; f2 < fl; f2++) {
          for (var bi2 = 0; bi2 < bays0; bi2++) {
            var uc = -w / 2 + bw * (bi2 + 0.5), zf = z0 + H1 + (f2 - 1) * HU;
            var want = z === 2 ? (f2 === 1 || ((seed >> bi2) & 1) || f2 === fl - 1) : (z === 1 ? ((seed >> (bi2 + f2)) & 3) === 0 : (f2 === 1 && bi2 === Math.floor(bays0 / 2) && rr() < 0.7));
            if (!want) continue;
            var bwid = z === 2 && f2 === 1 ? bw * 0.98 : 2.0, dep = z === 2 ? 0.95 : 0.7;
            var p0 = Pt(uc, -d / 2 - dep / 2, 0);
            box(trim, p0[0], p0[1], zf + 0.05, zf + 0.25, bwid, dep, rot, TRIM[z], { top: true, bottom: true });
            var a1 = Pt(uc - bwid / 2, -d / 2 - dep, zf + 0.25), b1 = Pt(uc + bwid / 2, -d / 2 - dep, zf + 0.25), b2 = Pt(uc + bwid / 2, -d / 2 - dep, zf + 1.2), a2 = Pt(uc - bwid / 2, -d / 2 - dep, zf + 1.2);
            iron.quad2(a1, b1, b2, a2, z === 0 ? TRIM[0] : col('#2a2a2a'));
            iron.quad2(Pt(uc - bwid / 2, -d / 2, zf + 0.25), a1, a2, Pt(uc - bwid / 2, -d / 2, zf + 1.2), z === 0 ? TRIM[0] : col('#2a2a2a'));
            iron.quad2(b1, Pt(uc + bwid / 2, -d / 2, zf + 0.25), Pt(uc + bwid / 2, -d / 2, zf + 1.2), b2, z === 0 ? TRIM[0] : col('#2a2a2a'));
          }
        }
      }
      // 日よけ(お店の1階)
      if (!water && z !== 0 && rr() < 0.45) {
        var ac = AWN[Math.floor(rr() * AWN.length)], aw = Math.min(w - 1, 6.5);
        cloth.quad2(Pt(-aw / 2, -d / 2, z0 + 3.3), Pt(aw / 2, -d / 2, z0 + 3.3), Pt(aw / 2, -d / 2 - 1.5, z0 + 2.6), Pt(-aw / 2, -d / 2 - 1.5, z0 + 2.6), ac);
      }
      // 入れるお店の中
      if (open) {
        var iw = w - 0.6, id = d - 0.6, fz = z0 + 0.06, cz = z0 + 3.3;
        var IC = [col('#f3e6cf'), col('#efd9c2'), col('#e8e2d4'), col('#f0e0c8')][seed % 4], FC = [col('#8a6040'), col('#b08a5e'), col('#7a7a7a'), col('#9a5a3a')][(seed >> 2) % 4];
        function IP(u, v, h) { return Pt(u, v, h); }
        inner.quad(IP(-iw / 2, -id / 2, fz), IP(iw / 2, -id / 2, fz), IP(iw / 2, id / 2, fz), IP(-iw / 2, id / 2, fz), [0, 0], [1, 0], [1, 1], [0, 1], FC);        // 床
        inner.quad(IP(-iw / 2, id / 2, cz), IP(iw / 2, id / 2, cz), IP(iw / 2, -id / 2, cz), IP(-iw / 2, -id / 2, cz), [0, 0], [1, 0], [1, 1], [0, 1], mul(IC, 0.9));   // 天井
        inner.quad(IP(iw / 2, id / 2, fz), IP(-iw / 2, id / 2, fz), IP(-iw / 2, id / 2, cz), IP(iw / 2, id / 2, cz), [0, 0], [1, 0], [1, 1], [0, 1], IC);          // 奥の壁
        inner.quad(IP(-iw / 2, id / 2, fz), IP(-iw / 2, -id / 2, fz), IP(-iw / 2, -id / 2, cz), IP(-iw / 2, id / 2, cz), [0, 0], [1, 0], [1, 1], [0, 1], mul(IC, 0.95));
        inner.quad(IP(iw / 2, -id / 2, fz), IP(iw / 2, id / 2, fz), IP(iw / 2, id / 2, cz), IP(iw / 2, -id / 2, cz), [0, 0], [1, 0], [1, 1], [0, 1], mul(IC, 0.95));
        inner.quad(IP(-iw / 2, -id / 2, fz), IP(-ow / 2, -id / 2, fz), IP(-ow / 2, -id / 2, cz), IP(-iw / 2, -id / 2, cz), [0, 0], [1, 0], [1, 1], [0, 1], IC);     // 入口の内がわ
        inner.quad(IP(ow / 2, -id / 2, fz), IP(iw / 2, -id / 2, fz), IP(iw / 2, -id / 2, cz), IP(ow / 2, -id / 2, cz), [0, 0], [1, 0], [1, 1], [0, 1], IC);
        var kind = (seed >> 4) % 4, R2 = rnd(seed);
        if (kind === 0) {           // カフェ: 丸いテーブルといす
          for (var t = 0; t < 3; t++) { var tp = Pt(-iw / 2 + 1.6 + (iw - 3.2) * R2(), -id / 2 + 2.2 + (id - 4.4) * R2(), 0); cyl(dark, tp[0], tp[1], fz, fz + 0.75, 0.08, 0.08, 5, col('#333'), false); cyl(dark, tp[0], tp[1], fz + 0.72, fz + 0.78, 0.5, 0.5, 10, col('#e8e0d0'), true); }
          box(dark, Pt(0, id / 2 - 0.8, 0)[0], Pt(0, id / 2 - 0.8, 0)[1], fz, fz + 1.05, iw * 0.7, 0.7, rot, col('#5a3a28'), { side: true });
        } else if (kind === 1) {    // パン屋: カウンターと たなに並ぶパン
          box(dark, Pt(0, 0.5, 0)[0], Pt(0, 0.5, 0)[1], fz, fz + 1.0, iw * 0.6, 0.8, rot, col('#7a5236'), { side: true });
          for (var sh = 0; sh < 3; sh++) box(dark, Pt(0, id / 2 - 0.35, 0)[0], Pt(0, id / 2 - 0.35, 0)[1], fz + 0.6 + sh * 0.6, fz + 0.66 + sh * 0.6, iw * 0.85, 0.5, rot, col('#c8964f'), { side: true });
        } else if (kind === 2) {    // 雑貨: 左右の棚(色とりどり)
          [-1, 1].forEach(function (sg) { for (var sh2 = 0; sh2 < 4; sh2++) { var p3 = Pt(sg * (iw / 2 - 0.35), 0, 0); box(dark, p3[0], p3[1], fz + 0.4 + sh2 * 0.5, fz + 0.75 + sh2 * 0.5, 0.5, id * 0.7, rot, [col('#d65a3a'), col('#2f7f8a'), col('#e2b33c'), col('#6a4a9a')][(sh2 + seed) % 4], { side: true }); } });
        } else {                    // 画廊: 壁に絵
          for (var pf = 0; pf < 3; pf++) { var pu = -iw / 2 + iw * (pf + 0.5) / 3; dark.quad(Pt(pu - 0.7, id / 2 - 0.02, fz + 1.3), Pt(pu + 0.7, id / 2 - 0.02, fz + 1.3), Pt(pu + 0.7, id / 2 - 0.02, fz + 2.5), Pt(pu - 0.7, id / 2 - 0.02, fz + 2.5), [0, 0], [1, 0], [1, 1], [0, 1], [col('#c8553d'), col('#2f6f9f'), col('#e0a33a')][pf]); }
          box(dark, Pt(0, 0, 0)[0], Pt(0, 0, 0)[1], fz, fz + 0.45, 2.2, 0.6, rot, col('#3a3a3a'), { side: true });
        }
        var rec = { x: x, y: y, c: c, s: s, w: w, d: d, ow: ow, z: fz };
        OPEN.push(rec); var hk = Math.floor(x / 20) + ',' + Math.floor(y / 20);
        [-1, 0, 1].forEach(function (i) { [-1, 0, 1].forEach(function (j) { var kk = (Math.floor(x / 20) + i) + ',' + (Math.floor(y / 20) + j); (OPENHASH[kk] = OPENHASH[kk] || []).push(rec); }); });
      }
    });
    walls.forEach(function (g, i) { if (g.count()) g.mesh(mats[i]); });
    var trimM = new THREE.MeshLambertMaterial({ vertexColors: true });
    trim.mesh(trimM);
    var roofM = new THREE.MeshLambertMaterial({ vertexColors: true, map: roofTex() });
    roof.mesh(roofM);
    iron.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), false);
    cloth.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), false);
    var innerM = host.glow(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffd9a8, emissiveIntensity: 0, side: THREE.DoubleSide }), 0.55);
    innerM.userData.always = 0.18;
    inner.mesh(innerM, false); dark.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), false);
  }

  // ---------- 青い迷路の町(蜘蛛の巣の町の家を シャウエン風に) ----------
  function buildMedina() {
    var T = texMedina(), m = facadeMat(T), g = new G(), top = new G(), trim = new G();
    var BL = ['#2f6fc0', '#3d82d6', '#5b9be0', '#1f5aa8', '#77b0ea', '#4a8fdc', '#f3f1eb', '#2a64b8', '#6aa8ec'].map(col);
    W.houses.forEach(function (h, hi) {
      var x = h[0], y = h[1], w = h[2], d = h[3], fl = h[4], rot = h[5], rr = rnd(hi * 13 + 5);
      var cl = BL[Math.floor(rr() * BL.length)], z0 = hT(x, y), hh = 3.2 * fl + (rr() < 0.3 ? 1.2 : 0);
      var c = Math.cos(rot), s = Math.sin(rot);
      function Pt(u, v, hz) { return [x + u * c - v * s, y + u * s + v * c, hz]; }
      var sides = [[-w / 2, -d / 2, w / 2, -d / 2, w], [w / 2, -d / 2, w / 2, d / 2, d], [w / 2, d / 2, -w / 2, d / 2, w], [-w / 2, d / 2, -w / 2, -d / 2, d]];
      sides.forEach(function (sd, si) {
        var bays = Math.max(1, Math.round(sd[4] / 3.3));
        for (var f = 0; f < fl; f++) {
          var zb = z0 + (f === 0 ? -1.5 : 3.2 * f), zt = z0 + 3.2 * (f + 1) + (f === fl - 1 ? hh - 3.2 * fl : 0);
          var tile = f === 0 ? (si === 0 ? (rr() < 0.4 ? 2 : 3) : 0) : (rr() < 0.5 ? 0 : 1), v0 = 1 - (tile + 1) / 4 + 0.002, v1 = 1 - tile / 4 - 0.002;
          g.quad(Pt(sd[0], sd[1], zb), Pt(sd[2], sd[3], zb), Pt(sd[2], sd[3], zt), Pt(sd[0], sd[1], zt), [0, v0], [bays, v0], [bays, v1], [0, v1], (si % 2) ? mul(cl, 0.92) : cl);
        }
      });
      var zt2 = z0 + hh;
      top.quad(Pt(-w / 2, -d / 2, zt2), Pt(w / 2, -d / 2, zt2), Pt(w / 2, d / 2, zt2), Pt(-w / 2, d / 2, zt2), [0, 0], [1, 0], [1, 1], [0, 1], col('#e9e4da'));
      box(trim, x, y, zt2, zt2 + 0.7, w + 0.2, d + 0.2, rot, mix(cl, [1, 1, 1], 0.5), { top: false });      // 屋上の手すり壁
      if (rr() < 0.35) box(trim, x + (rr() - 0.5) * w * 0.3, y + (rr() - 0.5) * d * 0.3, zt2, zt2 + 2.4, 2.6, 2.6, rot, mix(cl, [1, 1, 1], 0.3), { side: true });
    });
    g.mesh(m); top.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); trim.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
    // まん中の塔(青い迷路の町の目じるし): 細長い四角の塔に アーチ窓・タイルの帯・のこぎり歯・上に小さな塔と金の飾り
    var HX = W.hub[0], HY = W.hub[1], hz = hT(HX, HY), t = new G(), tw = new G(), r = 0.3, cc0 = col('#f1e7d4');
    function band(z0, z1, sz, cl2) { box(t, HX, HY, z0, z1, sz, sz, r, cl2, { top: false }); }
    for (var f = 0; f < 7; f++) {        // 壁(窓の模様)を 4.2m ごとに
      var zb = hz - 1 + f * 4.2, zt = zb + 4.2, k = f === 0 ? 2 : (f % 2 ? 0 : 1), v0 = 1 - (k + 1) / 4 + 0.002, v1 = 1 - k / 4 - 0.002;
      for (var sd = 0; sd < 4; sd++) { var a0 = r + sd * Math.PI / 2, ca = Math.cos(a0), sa = Math.sin(a0); var A = [HX + (-3.6) * ca - (-3.6) * sa, HY + (-3.6) * sa + (-3.6) * ca], B = [HX + 3.6 * ca - (-3.6) * sa, HY + 3.6 * sa + (-3.6) * ca]; tw.quad([A[0], A[1], zb], [B[0], B[1], zb], [B[0], B[1], zt], [A[0], A[1], zt], [0, v0], [2, v0], [2, v1], [0, v1], cc0); }
    }
    band(hz + 8.2, hz + 9.0, 7.5, col('#2f7f8a')); band(hz + 16.6, hz + 17.4, 7.5, col('#3f78c4')); band(hz + 25.0, hz + 25.8, 7.5, col('#c9a640'));
    box(t, HX, HY, hz + 28.4, hz + 29.4, 8.4, 8.4, r, col('#f2ece0'), { top: true });
    for (var mi = 0; mi < 16; mi++) { var side = Math.floor(mi / 4), kk = mi % 4, u = -3.0 + kk * 2.0, cs = Math.cos(r + side * Math.PI / 2), ss = Math.sin(r + side * Math.PI / 2); box(t, HX + u * cs - 3.9 * ss, HY + u * ss + 3.9 * cs, hz + 29.4, hz + 30.8, 1.0, 0.5, r + side * Math.PI / 2, col('#f2ece0'), { top: true }); }
    box(t, HX, HY, hz + 29.4, hz + 35.4, 3.6, 3.6, r, cc0, { side: true });
    band(hz + 33.2, hz + 33.8, 3.8, col('#2f7f8a'));
    dome(t, HX, HY, hz + 35.4, 1.9, 2.4, 10, 4, function (i, j) { return (i + j) % 2 ? col('#3f9a6a') : col('#2f7f5a'); });
    cyl(t, HX, HY, hz + 37.6, hz + 40.6, 0.1, 0.04, 5, col('#d9b347'), true);
    for (var gb = 0; gb < 3; gb++) cyl(t, HX, HY, hz + 38.2 + gb * 0.7, hz + 38.6 + gb * 0.7, 0.32 - gb * 0.07, 0.32 - gb * 0.07, 8, col('#d9b347'), true);
    t.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })); tw.mesh(m);
  }

  // ---------- 運河(石の岸・水・岸の上の石だたみ) ----------
  function segDist(px, py, a, b) { var vx = b[0] - a[0], vy = b[1] - a[1], L2 = vx * vx + vy * vy || 1e-9, t = Math.max(0, Math.min(1, ((px - a[0]) * vx + (py - a[1]) * vy) / L2)); return Math.hypot(px - a[0] - t * vx, py - a[1] - t * vy); }
  function canalDist(x, y) {        // いちばん近い運河の「水のふちからの きょり」(水の中はマイナス)
    var k = Math.floor(x / 24) + ',' + Math.floor(y / 24), L = CANHASH[k], best = 1e9;
    if (!L) return 1e9;
    for (var i = 0; i < L.length; i++) { var q = L[i], dd = segDist(x, y, q[0], q[1]) - q[2] / 2; if (dd < best) best = dd; }
    return best;
  }
  function inCity(x, y) { return x > -480 && x < 470 && y > -480 && y < 370; }
  function buildCanals() {
    W.canals.forEach(function (cn) {
      var pts = cn[0], w = cn[1];
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], seg = [a, b, w];
        CANSEG.push(seg);
        var x0 = Math.min(a[0], b[0]) - w / 2 - 12, x1 = Math.max(a[0], b[0]) + w / 2 + 12, y0 = Math.min(a[1], b[1]) - w / 2 - 12, y1 = Math.max(a[1], b[1]) + w / 2 + 12;
        for (var gx = Math.floor(x0 / 24); gx <= Math.floor(x1 / 24); gx++) for (var gy = Math.floor(y0 / 24); gy <= Math.floor(y1 / 24); gy++) { var kk = gx + ',' + gy; (CANHASH[kk] = CANHASH[kk] || []).push(seg); }
      }
    });
    var water = new G(), quay = new G(), pave = new G(), cope = new G();
    var WZ = 4.75, QC = col('#b9a98c'), PC = col('#c9bb9c'), CC = col('#e2d8c5');
    W.canals.forEach(function (cn) {
      var pts = cn[0], w = cn[1];
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        if (L < 0.1) continue;
        var nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
        // 町の中だけ(まわりの地面が平らな所)
        var ok = [1, -1].every(function (sg) { var m = [(a[0] + b[0]) / 2 + nx * sg * (w / 2 + 13), (a[1] + b[1]) / 2 + ny * sg * (w / 2 + 13)]; return hT(m[0], m[1]) > 5.0; });
        if (!ok || !inCity(a[0], a[1])) continue;
        // 前後の点で向きをなめらかに(つぎ目にすき間が出ないように 少し重ねる)
        var e = 0.3, ax = a[0] - (b[0] - a[0]) / L * e, ay = a[1] - (b[1] - a[1]) / L * e, bx = b[0] + (b[0] - a[0]) / L * e, by = b[1] + (b[1] - a[1]) / L * e;
        function Q(px, py, o, h) { return [px + nx * o, py + ny * o, h]; }
        [1, -1].forEach(function (sg) {
          var o = sg * w / 2, mxq = (ax + bx) / 2 + nx * o * 1.02, myq = (ay + by) / 2 + ny * o * 1.02;
          if (canalDist(mxq + nx * sg * 0.6, myq + ny * sg * 0.6) < -0.2) return;      // ほかの運河の水の上には壁を立てない
          if (sg > 0) quay.quad(Q(bx, by, o, 3.4), Q(ax, ay, o, 3.4), Q(ax, ay, o, 6.05), Q(bx, by, o, 6.05), [0, 0], [L, 0], [L, 1], [0, 1], QC);
          else quay.quad(Q(ax, ay, o, 3.4), Q(bx, by, o, 3.4), Q(bx, by, o, 6.05), Q(ax, ay, o, 6.05), [0, 0], [L, 0], [L, 1], [0, 1], QC);
          var o1 = sg * (w / 2), o2 = sg * (w / 2 + 0.55);
          var cA = Q(ax, ay, o1, 6.12), cB = Q(bx, by, o1, 6.12), cC = Q(bx, by, o2, 6.12), cD = Q(ax, ay, o2, 6.12);
          if (sg > 0) cope.quad(cD, cC, cB, cA, [0, 0], [1, 0], [1, 1], [0, 1], CC); else cope.quad(cA, cB, cC, cD, [0, 0], [1, 0], [1, 1], [0, 1], CC);
          // 岸の上の石だたみ(ほかの運河の水の上にかからない所だけ)
          for (var st = 0; st < 3; st++) {
            var r0 = w / 2 + 0.55 + st * 3.2, r1 = r0 + 3.2;
            var cs = [[ax, ay, r0], [bx, by, r0], [bx, by, r1], [ax, ay, r1]].map(function (q) { return Q(q[0], q[1], sg * q[2], 6.03); });
            if (cs.some(function (q) { return canalDist(q[0], q[1]) < 0.4; })) continue;
            if (sg > 0) pave.quad(cs[3], cs[2], cs[1], cs[0], [cs[3][0] / 3, cs[3][1] / 3], [cs[2][0] / 3, cs[2][1] / 3], [cs[1][0] / 3, cs[1][1] / 3], [cs[0][0] / 3, cs[0][1] / 3], PC);
            else pave.quad(cs[0], cs[1], cs[2], cs[3], [cs[0][0] / 3, cs[0][1] / 3], [cs[1][0] / 3, cs[1][1] / 3], [cs[2][0] / 3, cs[2][1] / 3], [cs[3][0] / 3, cs[3][1] / 3], PC);
          }
        });
      }
    });
    // 水: ゆらぐ模様(キャンバスの波)を少しずつ動かす
    var wcv = document.createElement('canvas'); wcv.width = wcv.height = 128; var wg = wcv.getContext('2d');
    wg.fillStyle = '#356b62'; wg.fillRect(0, 0, 128, 128);
    for (var k = 0; k < 90; k++) { wg.strokeStyle = 'rgba(' + (k % 3 ? '190,235,225' : '20,70,80') + ',' + (0.12 + (k % 5) * 0.03) + ')'; wg.lineWidth = 1 + (k % 3); wg.beginPath(); var yy = (k * 37) % 128, xx = (k * 53) % 128; wg.moveTo(xx - 10, yy); wg.quadraticCurveTo(xx + 5, yy - 3, xx + 20, yy); wg.stroke(); }
    var wt = new THREE.CanvasTexture(wcv); wt.wrapS = wt.wrapT = THREE.RepeatWrapping; wt.colorSpace = THREE.SRGBColorSpace;
    // 水は 町ぜんたいの下に1枚(地面は 6m、水は 4.75m なので、溝の所だけ見える。つなぎ目にすき間が出ない)
    var X0 = -470, X1 = 460, Y0 = -470, Y1 = 360;
    water.quad([X0, Y0, WZ], [X1, Y0, WZ], [X1, Y1, WZ], [X0, Y1, WZ], [X0 / 8, Y0 / 8], [X1 / 8, Y0 / 8], [X1 / 8, Y1 / 8], [X0 / 8, Y1 / 8], [1, 1, 1]);
    var wm = new THREE.MeshPhongMaterial({ map: wt, color: 0xa9d4c8, specular: 0x8fb0a8, shininess: 80, emissive: 0x06201f, emissiveIntensity: 0.5 });
    P._water = wt; P._wm = wm;
    var wmesh = water.mesh(wm, false); wmesh.receiveShadow = true;
    quay.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), false);
    cope.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), false);
    var pm = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1 });
    pave.mesh(pm, false).castShadow = false;
  }

  // ---------- 橋(石のアーチ橋・白い石の手すり) ----------
  function buildBridges() {
    var g = new G(), rail = new G(), SC = col('#bfae8e'), SD = col('#ad9a78'), RC = col('#d6c9b0');
    W.bridges.forEach(function (bq) {
      var cx = bq[0], cy = bq[1], rot = bq[2], L = bq[3], Wd = bq[4], top = bq[5];
      var c = Math.cos(rot), s = Math.sin(rot);
      // 2026-11-30 総点検(つなぎ目): 橋のはしが 岸(石だたみ)まで とどいていない橋があった(はしの先が 運河の水 → 落ちる・行き止まり)。
      //   はしの先が 水のふちから 0.6m 以上 岸に入るまで、橋を のばす(片がわ 10m まで)
      function wet(u) { var ok = true; [-Wd / 2 + 0.3, 0, Wd / 2 - 0.3].forEach(function (v) { if (canalDist(cx + u * c - v * s, cy + u * s + v * c) < 0.6) ok = false; }); return !ok; }
      var e0 = 0, e1 = 0;
      while (e1 < 10 && wet(L / 2 + e1)) e1 += 0.5;
      while (e0 < 10 && wet(-L / 2 - e0)) e0 += 0.5;
      if (e0 || e1) { cx += c * (e1 - e0) / 2; cy += s * (e1 - e0) / 2; L += e0 + e1; P._bridgeExt = (P._bridgeExt || 0) + 1; }
      BRIDGES.push({ x: cx, y: cy, c: c, s: s, L: L, W: Wd, top: top, ext: [e0, e1] });
      function Pt(u, v, h) { return [cx + u * c - v * s, cy + u * s + v * c, h]; }
      var span = Math.max(4, L - 6), zt = top, zd = top - 0.45, zw = 4.6, N = 12;
      g.quad(Pt(-L / 2, -Wd / 2, zt), Pt(L / 2, -Wd / 2, zt), Pt(L / 2, Wd / 2, zt), Pt(-L / 2, Wd / 2, zt), [0, 0], [L / 3, 0], [L / 3, Wd / 3], [0, Wd / 3], SC);
      function za(u) { var t = Math.abs(u) / (span / 2); return t >= 1 ? zw - 1 : zw + (zd - 0.35 - zw) * Math.sqrt(1 - t * t); }
      for (var i = 0; i < N; i++) {
        var u0 = -L / 2 + L * i / N, u1 = -L / 2 + L * (i + 1) / N;
        [-1, 1].forEach(function (sg) {
          var v = sg * Wd / 2, A = Pt(u0, v, za(u0)), B = Pt(u1, v, za(u1)), C = Pt(u1, v, zt), D = Pt(u0, v, zt);
          if (sg < 0) g.quad(A, B, C, D, [0, 0], [1, 0], [1, 1], [0, 1], SD); else g.quad(B, A, D, C, [0, 0], [1, 0], [1, 1], [0, 1], SD);
        });
        g.quad(Pt(u1, -Wd / 2, za(u1)), Pt(u0, -Wd / 2, za(u0)), Pt(u0, Wd / 2, za(u0)), Pt(u1, Wd / 2, za(u1)), [0, 0], [1, 0], [1, 1], [0, 1], mul(SD, 0.7));   // アーチの裏
      }
      [-1, 1].forEach(function (sg) {     // 手すり(白い石)
        var p = Pt(0, sg * (Wd / 2 - 0.2), 0);
        box(rail, p[0], p[1], zt, zt + 0.72, L, 0.26, rot, RC, { top: true, side: true });
      });
    });
    g.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
    rail.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
  }

  // ---------- ゴンドラ ----------
  function buildGondolas() {
    var hull = new THREE.BufferGeometry(), pos = [], idx = [];
    var N = 9;
    for (var i = 0; i <= N; i++) {
      var t = i / N, u = (t - 0.5) * 10.5, wdt = 0.75 * Math.sin(Math.PI * Math.min(1, Math.max(0.02, t))) + 0.05, lift = 0.25 + 1.0 * Math.pow(Math.abs(t - 0.5) * 2, 3);
      pos.push(u, lift, -wdt, u, lift, wdt, u, 0, 0);
    }
    for (i = 0; i < N; i++) { var a = i * 3, b = (i + 1) * 3; idx.push(a, b, a + 2, b, b + 2, a + 2, a + 1, a + 2, b + 1, b + 1, a + 2, b + 2, a, a + 1, b, b, a + 1, b + 1); }
    hull.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); hull.setIndex(idx); hull.computeVertexNormals();
    gondI = new THREE.InstancedMesh(hull, new THREE.MeshLambertMaterial({ color: 0x15161a, side: THREE.DoubleSide }), 16);
    var man = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.2, 0.28, 1.6, 6), new THREE.MeshLambertMaterial({ color: 0xf2f2f2 }), 16);
    var hat = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 8), new THREE.MeshLambertMaterial({ color: 0xd8b860 }), 16);
    var rr = rnd(77), segs = CANSEG.filter(function (q) { var m = [(q[0][0] + q[1][0]) / 2, (q[0][1] + q[1][1]) / 2]; return inCity(m[0], m[1]) && m[0] < -100 && canalDist(m[0], m[1]) < 0 && hT(m[0] + 20, m[1]) > 4; });
    for (var k = 0; k < 16 && segs.length; k++) GOND.push({ seg: Math.floor(rr() * segs.length), t: rr(), v: (rr() < 0.5 ? -1 : 1) * (0.8 + rr() * 0.6), off: (rr() - 0.5) * 2 });
    P._segs = segs; P._man = man; P._hat = hat;
    scene.add(gondI); scene.add(man); scene.add(hat);
  }
  function tickGondolas(dt) {
    if (!gondI || !P._segs.length) return;
    var mm = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), one = new THREE.Vector3(1, 1, 1), v3 = new THREE.Vector3();
    GOND.forEach(function (g, i) {
      var sgm = P._segs[g.seg], a = sgm[0], b = sgm[1], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      g.t += g.v * dt / L;
      if (g.t > 1 || g.t < 0) {         // つぎの区間へ(となりにつながる区間をさがす)
        var end = g.t > 1 ? b : a, nxt = -1;
        for (var j = 0; j < P._segs.length; j++) { if (j === g.seg) continue; var s2 = P._segs[j]; if (Math.hypot(s2[0][0] - end[0], s2[0][1] - end[1]) < 0.6) { nxt = j; g.t = 0; g.v = Math.abs(g.v); break; } if (Math.hypot(s2[1][0] - end[0], s2[1][1] - end[1]) < 0.6) { nxt = j; g.t = 1; g.v = -Math.abs(g.v); break; } }
        if (nxt < 0) { g.v = -g.v; g.t = Math.max(0, Math.min(1, g.t)); } else g.seg = nxt;
        sgm = P._segs[g.seg]; a = sgm[0]; b = sgm[1]; L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      }
      var nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, x = a[0] + (b[0] - a[0]) * g.t + nx * g.off, y = a[1] + (b[1] - a[1]) * g.t + ny * g.off;
      var ang = Math.atan2(b[1] - a[1], b[0] - a[0]) + (g.v < 0 ? Math.PI : 0);
      e.set(0, ang, 0); q.setFromEuler(e); v3.set(x, 4.78, -y); mm.compose(v3, q, one); gondI.setMatrixAt(i, mm);
      var bx = x - Math.cos(ang) * 3.6, by = y - Math.sin(ang) * 3.6;
      mm.makeTranslation(bx, 5.9, -by); P._man.setMatrixAt(i, mm); mm.makeTranslation(bx, 6.75, -by); P._hat.setMatrixAt(i, mm);
    });
    gondI.instanceMatrix.needsUpdate = true; P._man.instanceMatrix.needsUpdate = true; P._hat.instanceMatrix.needsUpdate = true;
  }

  // ---------- 鐘楼(カンポ・サン・ルーカ) ----------
  function buildCampanile() {
    (CFG['カンポ'] || []).forEach(function (cp) {
      if (!cp['鐘楼']) return;
      var X = cp['鐘楼']['位置'][0], Y = cp['鐘楼']['位置'][1], Hh = cp['鐘楼']['高さ'], z0 = hT(X, Y), g = new G(), gl = new G();
      var brick = col('#b8573c'), stone = col('#f1ebdf'), cu = col('#5d9e88');
      box(g, X, Y, z0 - 1, z0 + Hh * 0.62, 7, 7, 0, brick, { side: true, top: false });
      [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { box(g, X + sx * 3.2, Y + sy * 3.2, z0, z0 + Hh * 0.62, 1.0, 1.0, 0, mul(brick, 0.9), { top: false }); }); });
      var zb = z0 + Hh * 0.62;
      box(g, X, Y, zb, zb + 0.6, 7.8, 7.8, 0, stone, { top: true });
      // 鐘のある階: 白い柱とアーチ(4本ずつ)
      for (var sd = 0; sd < 4; sd++) for (var k = 0; k < 4; k++) {
        var a = sd * Math.PI / 2, u = -3 + k * 2, cx = X + Math.cos(a) * 3.4 - Math.sin(a) * u, cy = Y + Math.sin(a) * 3.4 + Math.cos(a) * u;
        cyl(g, cx, cy, zb + 0.6, zb + 6.2, 0.28, 0.28, 6, stone, false);
      }
      box(g, X, Y, zb + 0.6, zb + 6.2, 4.6, 4.6, 0, col('#3a2b22'), { top: false });
      box(gl, X, Y, zb + 1.8, zb + 4.4, 1.6, 1.6, 0, col('#d9b347'), { top: true });
      box(g, X, Y, zb + 6.2, zb + 7.2, 7.8, 7.8, 0, stone, { top: true });
      box(g, X, Y, zb + 7.2, zb + 11, 6.4, 6.4, 0, brick, { side: true, top: false });
      hip(g, X, Y, zb + 11, 6.4, 6.4, Hh * 0.2, 0, cu, 0.25);
      cyl(gl, X, Y, zb + 11 + Hh * 0.2 - 0.2, zb + 11 + Hh * 0.2 + 2.6, 0.5, 0.15, 6, col('#e2be55'), true);
      g.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }));
      gl.mesh(host.glow(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc860, emissiveIntensity: 0 }), 0.8));
      BLOCKS.push({ x: X, y: Y, r: 5.0 });
    });
  }

  // ---------- クリスマスの電球(町じゅう) ----------
  var XMT = [];
  function clearXmas() {        // 季節が変わったとき 電球とツリーを はずす
    XMT.concat([XM]).forEach(function (m) { if (!m) return; scene.remove(m); if (m.geometry) m.geometry.dispose(); });
    XMT = []; XM = null; for (var i = BLOCKS.length - 1; i >= 0; i--) if (BLOCKS[i].xmas) BLOCKS.splice(i, 1);
  }
  function buildXmas() {
    var pos = [], cl = [], inf = [], rr = rnd(1225);
    function add(x, y, z, c, size, kind) { pos.push(x, z, -y); cl.push(c[0], c[1], c[2]); inf.push(size, rr(), kind || 0); }
    // 2026-12-26 クリスマスが終わっても 冬の灯りは残す。色は季節で(年末=金と白・お正月=紅白と金)。広場の大きなツリーは クリスマスだけ
    var SEA = window.OBRA_KOYOMI ? OBRA_KOYOMI.now() : 'xmas', XMAS = SEA === 'xmas', OSH = SEA === 'oshougatsu';
    var GOLD = col('#ffc56a'), WARM = col('#ffe0a8'), RED = col(XMAS || OSH ? '#ff3b3b' : '#fff4e0'), PAST = (XMAS ? null : OSH ? ['#ff5a4a', '#fff4e6', '#ffd27a', '#fff4e6'] : ['#ffc870', '#fff0d0', '#ffdc98', '#fff6e4']) || ['#ff8fb0', '#8fd0ff', '#ffe27a', '#a8ffb8', '#d8a8ff', '#ffb070'].map(col);
    function catenary(ax, ay, bx, by, z, sag, step, cf, size) {
      var L = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.round(L / step));
      for (var i = 0; i <= n; i++) { var t = i / n; add(ax + (bx - ax) * t, ay + (by - ay) * t, z - sag * 4 * t * (1 - t), cf(i), size); }
    }
    // 通りの上に渡す電球のひも
    W.cityst.forEach(function (st) {
      var pts = st[0], w = st[1], k = st[2];
      var every = k === 'e' ? 13 : (k === 'a' ? 16 : (k === 'l' ? 9 : (k === 'v' ? 8 : 0)));
      if (!every) return;
      var acc = 0;
      for (var i = 1; i < pts.length; i++) {
        var a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.01) continue;
        var nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, t = (every - acc) % every;
        while (t <= L) {
          var x = a[0] + (b[0] - a[0]) * t / L, y = a[1] + (b[1] - a[1]) * t / L, half = w / 2 + 1.3, z0 = hT(x, y);
          if (window.OBRA_KOYOMI && OBRA_KOYOMI.quiet(x, y)) { t += every; continue; }   // 光の大通りなど(kazari_shima.js が かわりに飾る所)
          if (k === 'l') {           // リスボン: ななめに交差する色とりどりのひも
            catenary(x + nx * half, y + ny * half, x - nx * half + (b[0] - a[0]) / L * 4.5, y - ny * half + (b[1] - a[1]) / L * 4.5, z0 + 7.2, 0.8, 0.45, function (j) { return PAST[j % PAST.length]; }, 0.13);
          } else if (k === 'v') {    // ベネチア: 金と赤
            catenary(x + nx * half, y + ny * half, x - nx * half, y - ny * half, z0 + 6.8, 0.6, 0.4, function (j) { return j % 5 === 0 ? RED : GOLD; }, 0.12);
          } else {                   // バルセロナ: あたたかい白の光のカーテン(しずく)
            catenary(x + nx * half, y + ny * half, x - nx * half, y - ny * half, z0 + 9.0, 1.1, 0.5, function () { return WARM; }, 0.14);
            for (var dz = 0; dz < 5; dz++) { var tt = 0.2 + dz * 0.15; add(x + nx * half * (1 - 2 * tt), y + ny * half * (1 - 2 * tt), z0 + 9.0 - 1.1 * 4 * tt * (1 - tt) - 0.6 - dz * 0.1, GOLD, 0.22, 1); }
          }
          t += every;
        }
        acc = (acc + L) % every;
      }
    });
    // 運河ぞいの金のひも(柱から柱へ)
    CANSEG.forEach(function (q, i) {
      var a = q[0], b = q[1], w = q[2], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.5 || !inCity(a[0], a[1])) return;
      var nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L;
      [1, -1].forEach(function (sg) {
        var ax = a[0] + nx * sg * (w / 2 + 0.4), ay = a[1] + ny * sg * (w / 2 + 0.4), bx = b[0] + nx * sg * (w / 2 + 0.4), by = b[1] + ny * sg * (w / 2 + 0.4);
        if (hT(ax + nx * sg * 12, ay + ny * sg * 12) < 5 || canalDist((ax + bx) / 2 + nx * sg * 1.5, (ay + by) / 2 + ny * sg * 1.5) < 0.2) return;
        catenary(ax, ay, bx, by, 9.6, 0.5, 0.5, function () { return GOLD; }, 0.12);
      });
    });
    // 橋の手すりの光
    BRIDGES.forEach(function (bq) {
      [-1, 1].forEach(function (sg) { for (var u = -bq.L / 2; u <= bq.L / 2; u += 0.5) add(bq.x + u * bq.c - sg * (bq.W / 2 - 0.2) * bq.s, bq.y + u * bq.s + sg * (bq.W / 2 - 0.2) * bq.c, bq.top + 1.0, WARM, 0.1); });
    });
    // 並木の木に巻く光
    (W.trees || []).forEach(function (t) {
      var x = t[0], y = t[1], h = t[2]; if (!inCity(x, y) || !(h === 11 || h === 7.5 || h === 9)) return;
      var z0 = hT(x, y), cz = z0 + h * 0.5, r = h * 0.4, n = 56, c2 = rr() < 0.5 ? GOLD : WARM;
      for (var i = 0; i < n; i++) { var u = rr() * 1.6 - 0.6, a = rr() * Math.PI * 2, s = Math.sqrt(Math.max(0, 1 - u * u)); add(x + r * s * Math.cos(a), y + r * s * Math.sin(a), cz + r * 0.6 * u, c2, 0.11, 0); }
    });
    // 屋台(クリスマスマーケット)の屋根のふち
    (W.stalls || []).forEach(function (s, i) { var z0 = hT(s[0], s[1]) + 2.25; for (var k = 0; k < 8; k++) { var t = k / 7; add(s[0] - 1.3 + 2.6 * t, s[1] - 1.3, z0, i % 3 ? GOLD : RED, 0.11); add(s[0] - 1.3 + 2.6 * t, s[1] + 1.3, z0, GOLD, 0.11); } });
    // 青い迷路の町: 戸口のランタン(銅色と青緑)
    (W.houses || []).forEach(function (h, i) { var c = Math.cos(h[5]), s = Math.sin(h[5]); add(h[0] + (h[3] / 2 + 0.3) * s, h[1] - (h[3] / 2 + 0.3) * c, hT(h[0], h[1]) + 2.6, i % 3 ? col('#ff9a4a') : col('#5ae0d0'), 0.32, 2); });
    // 広場の大きなツリー
    var trees = XMAS ? [[120, -395, 20], [-40, -300, 14], [-60, 250, 10], [-382, -282, 12]] : [];
    var tg = new G(), star = new G(), DG = col('#1f5a35');
    trees.forEach(function (T) {
      var x = T[0], y = T[1], hh = T[2], z0 = hT(x, y), R = hh * 0.36;
      for (var lay = 0; lay < 4; lay++) { var zb = z0 + 0.6 + lay * hh * 0.2, r0 = R * (1 - lay * 0.2); cyl(tg, x, y, zb, zb + hh * 0.36, r0, 0.2, 14, mix(DG, col('#2f7a46'), lay / 4), false); }
      cyl(tg, x, y, z0, z0 + 1.0, 0.5, 0.5, 8, col('#6b4a30'), false);
      for (var i = 0; i < 520; i++) { var t = i / 520, zz = z0 + 0.8 + t * hh * 0.92, rad = R * (1 - t * 0.95) + 0.1, a = t * Math.PI * 2 * 9; add(x + rad * Math.cos(a), y + rad * Math.sin(a), zz, i % 7 === 0 ? RED : (i % 3 ? GOLD : WARM), 0.17, 1); }
      for (i = 0; i < 70; i++) { var t2 = rr(), zz2 = z0 + 1 + t2 * hh * 0.85, rad2 = R * (1 - t2 * 0.95) * 0.98, a2 = rr() * 7; add(x + rad2 * Math.cos(a2), y + rad2 * Math.sin(a2), zz2, PAST[i % PAST.length], 0.45, 0); }
      for (i = 0; i < 5; i++) { var a3 = i / 5 * Math.PI * 2 + Math.PI / 2, a4 = a3 + Math.PI / 5; star.tri([x, y, z0 + hh + 1.3], [x + Math.cos(a3) * 1.6, y, z0 + hh + 1.3 + Math.sin(a3) * 1.6], [x + Math.cos(a4) * 0.65, y, z0 + hh + 1.3 + Math.sin(a4) * 0.65], [0, 0], [1, 0], [0, 1], col('#ffd860')); star.tri([x, y, z0 + hh + 1.3], [x + Math.cos(a3 - Math.PI / 5 * 2) * 0.65, y, z0 + hh + 1.3 + Math.sin(a3 - Math.PI / 5 * 2) * 0.65], [x + Math.cos(a3) * 1.6, y, z0 + hh + 1.3 + Math.sin(a3) * 1.6], [0, 0], [1, 0], [0, 1], col('#ffd860')); }
      BLOCKS.push({ x: x, y: y, r: R * 0.9, xmas: true });
    });
    if (trees.length) XMT.push(tg.mesh(new THREE.MeshLambertMaterial({ vertexColors: true })));
    var sm = host.glow(new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffd050, emissiveIntensity: 0, side: THREE.DoubleSide }), 1.6); sm.userData.always = 0.35;
    if (trees.length) XMT.push(star.mesh(sm, false));
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('aCol', new THREE.Float32BufferAttribute(cl, 3));
    g.setAttribute('aInf', new THREE.Float32BufferAttribute(inf, 3));
    var mat = new THREE.ShaderMaterial({
      uniforms: { uOn: { value: 0 }, uT: { value: 0 }, uScale: { value: 600 } },
      vertexShader: 'attribute vec3 aCol; attribute vec3 aInf; uniform float uOn, uT, uScale; varying vec3 vC; varying float vA;' +
        'void main(){ vec4 mv = modelViewMatrix*vec4(position,1.0); gl_Position = projectionMatrix*mv; float d = max(-mv.z, 1.0);' +
        ' float tw = 0.72 + 0.28*sin(uT*(aInf.z > 0.5 ? 3.1 : 1.7) + aInf.y*40.0);' +
        ' float px = aInf.x*2.4*uScale/d; gl_PointSize = clamp(px, 1.6, 28.0); vC = aCol*tw; vA = uOn*clamp(px/3.0, 0.35, 1.0)*mix(1.0, 0.55, smoothstep(300.0, 1300.0, d)); }',   // 遠く(空の上)から見たとき 明るくなりすぎないように
      fragmentShader: 'varying vec3 vC; varying float vA; void main(){ vec2 q = gl_PointCoord-0.5; float r = length(q); if (r > 0.5) discard;' +
        ' float core = smoothstep(0.5, 0.0, r); float hot = smoothstep(0.18, 0.0, r); gl_FragColor = vec4(vC*core*1.25 + vec3(hot*0.35), core*vA); }',
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, fog: false
    });
    XM = new THREE.Points(g, mat); XM.frustumCulled = false; XM.visible = false; scene.add(XM);
    P._xcount = pos.length / 3;
  }

  // ---------- 歩く: 入れるお店の中・運河の岸の上・鐘楼やツリーは通れない ----------
  function shopAt(x, y) {
    var L = OPENHASH[Math.floor(x / 20) + ',' + Math.floor(y / 20)]; if (!L) return null;
    for (var i = 0; i < L.length; i++) {
      var r = L[i], dx = x - r.x, dy = y - r.y, u = dx * r.c + dy * r.s, v = -dx * r.s + dy * r.c;
      if (Math.abs(u) < r.w / 2 + 0.2 && v > -r.d / 2 - 2.4 && v < r.d / 2 + 0.2) return { r: r, u: u, v: v };
    }
    return null;
  }
  function onBridge(x, y) {
    for (var i = 0; i < BRIDGES.length; i++) { var b = BRIDGES[i], dx = x - b.x, dy = y - b.y; if (Math.abs(dx) > b.L || Math.abs(dy) > b.L) continue; var u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c; if (Math.abs(u) < b.L / 2 + 0.15 && Math.abs(v) < b.W / 2 - 0.2) return b; }
    return null;
  }
  var SH = null;
  function onStreet(x, y) {   // 町の通り(W.cityst)の上か
    if (!SH) { SH = {}; (W.cityst || []).forEach(function (st) { var P = st[0], hw = st[1] / 2 - 0.4; if (hw < 0.8) return; for (var i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i]; if (Math.hypot(b[0] - a[0], b[1] - a[1]) < 0.05) continue; var sg = [a[0], a[1], b[0], b[1], hw];
      for (var gx = Math.floor((Math.min(a[0], b[0]) - hw) / 20); gx <= Math.floor((Math.max(a[0], b[0]) + hw) / 20); gx++) for (var gy = Math.floor((Math.min(a[1], b[1]) - hw) / 20); gy <= Math.floor((Math.max(a[1], b[1]) + hw) / 20); gy++) (SH[gx + ',' + gy] = SH[gx + ',' + gy] || []).push(sg); } }); }
    var L = SH[Math.floor(x / 20) + ',' + Math.floor(y / 20)]; if (!L) return false;
    for (var i = 0; i < L.length; i++) { var q = L[i], vx = q[2] - q[0], vy = q[3] - q[1], l2 = vx * vx + vy * vy, t = Math.max(0, Math.min(1, ((x - q[0]) * vx + (y - q[1]) * vy) / l2)); if (Math.hypot(q[0] + vx * t - x, q[1] + vy * t - y) < q[4]) return true; }
    return false;
  }
  var BH = null;
  function inBld(x, y) {      // 建物の中か(W.machi の四角。0.35m 大きめに見る)
    if (!BH) { BH = {}; (W.machi || []).forEach(function (h) { var R = Math.hypot(h[2], h[3]) / 2 + 0.5; for (var gx = Math.floor((h[0] - R) / 20); gx <= Math.floor((h[0] + R) / 20); gx++) for (var gy = Math.floor((h[1] - R) / 20); gy <= Math.floor((h[1] + R) / 20); gy++) (BH[gx + ',' + gy] = BH[gx + ',' + gy] || []).push(h); }); }
    var L = BH[Math.floor(x / 20) + ',' + Math.floor(y / 20)]; if (!L) return false;
    for (var i = 0; i < L.length; i++) { var h = L[i], dx = x - h[0], dy = y - h[1], c = Math.cos(h[4]), sn = Math.sin(h[4]), u = dx * c + dy * sn, v = -dx * sn + dy * c; if (Math.abs(u) < h[2] / 2 + 0.35 && Math.abs(v) < h[3] / 2 + 0.35) return true; }
    return false;
  }
  P.walk = function (x, y, g) {
    if (!inCity(x, y)) return null;
    for (var i = 0; i < BLOCKS.length; i++) if (Math.hypot(x - BLOCKS[i].x, y - BLOCKS[i].y) < BLOCKS[i].r) return false;
    var ob = onBridge(x, y);
    if (ob && (g === undefined || Math.abs(g - ob.top) < 2.5)) return true;                                          // 橋の上(はしまで)
    if ((g === undefined || g < 7.5) && CANSEG.length && canalDist(x, y) < -0.3 && !ob && hT(x, y) < 4.6) return false;   // 2026-11-30 総点検: 運河の水の上には出ない(歩く地図の岸のふちが 水の上まで はみ出していた → 運河に落ちて出られなかった)
    var s = shopAt(x, y);
    if (s && (g === undefined || g < s.r.z + 2.5)) {
      var r = s.r;
      if (Math.abs(s.u) < r.w / 2 - 0.45 && s.v > -r.d / 2 + 0.25 && s.v < r.d / 2 - 0.45) return true;        // お店の中
      if (Math.abs(s.u) < r.ow / 2 - 0.3 && s.v <= -r.d / 2 + 0.25) return true;                                  // 入口と その前(地図のマス目が粗く 建物が少し大きく記録されるため)
      if (s.v < -r.d / 2 - 0.1) return null;
      if (s.v > -r.d / 2 + 0.05) return false;                                                                    // 壁
    }
    return null;
  };
  // 歩く地図(walk.png)が「歩けない」と言ったときだけ 聞かれる(ほかの部品の「通れない」= 飾り・屋台などは そのまま効く)
  P.walkSoft = function (x, y, g) {
    if (!inCity(x, y)) return null;
    for (var i = 0; i < BLOCKS.length; i++) if (Math.hypot(x - BLOCKS[i].x, y - BLOCKS[i].y) < BLOCKS[i].r) return null;
    var ob = onBridge(x, y);
    // 2026-12-14 ノブさん「普通に道が続いているように」: 石だたみの下が 溝で 低い所は、高さは石だたみ(6.03)なのに 歩く地図だけ「歩けない」になっていて、道の途中で止まった
    //   → 石だたみの高さを返す所(P.ground と同じ決まり)は、建物の中でなければ 歩ける
    if ((g === undefined || (g > 4 && g < 7.5)) && !ob && x > -470 && x < 460 && y > -470 && y < 360 && hT(x, y) < 5.95 && CANSEG.length && canalDist(x, y) > 0.3 && !inBld(x, y) && !shopAt(x, y)) return true;
    // 同じく: 通りとして描かれている所(通りの中心線から 道幅の内がわ)で、建物・お店・運河でなければ 歩ける(歩く地図に 坂の計算のずれで 1m ほどの 見えない壁が残っていた)
    if ((g === undefined || (g > 4 && g < 7.5)) && !ob && hT(x, y) >= 5.9 && onStreet(x, y) && (!CANSEG.length || canalDist(x, y) > 0.3) && !inBld(x, y) && !shopAt(x, y)) return true;
    return null;
  };
  P.ground = function (x, y, g) {
    if (!inCity(x, y)) return null;
    var s = shopAt(x, y);
    if (s && Math.abs(s.u) < s.r.w / 2 && s.v > -s.r.d / 2 - 0.6 && s.v < s.r.d / 2 && (g === undefined || Math.abs(g - s.r.z) < 1.5)) return s.r.z;
    if (g !== undefined && (g < 4 || g > 7.5)) return null;
    var ob = onBridge(x, y); if (ob) return ob.top;                                                                   // 2026-11-30 総点検: 橋の上は はしまで 橋の高さ(前は はしの近くに 穴があった)
    var cd = canalDist(x, y);
    if (x > -470 && x < 460 && y > -470 && y < 360 && hT(x, y) < 5.95 && cd > -0.3 && !onBridge(x, y)) return 6.03;   // 町の平らな所は 溝の上でも石だたみの高さ                                   // 運河の岸の石だたみ(下の溝に落ちない)
    return null;
  };

  P.build = function (h) {
    host = h; THREE = h.THREE; scene = h.scene; W = h.W; hT = h.hTerrain; CFG = W.machiCfg;
    if (!W.machi || !CFG) { console.warn('町の建物の図面がない'); return; }
    var t0 = performance.now();
    var XM_ON = !window.OBRA_KOYOMI || OBRA_KOYOMI.fuyu();   // クリスマスの電球と広場のツリーは こよみ(kazari.json)の季節だけ
    [buildCanals, buildMachi, buildBridges, buildGondolas, buildCampanile, XM_ON ? buildXmas : null].filter(Boolean).forEach(function (f) { try { f(); } catch (e) { console.error('machi', f.name, e); } });
    if (window.OBRA_KOYOMI && OBRA_KOYOMI.on) OBRA_KOYOMI.on(function () { clearXmas(); if (OBRA_KOYOMI.fuyu()) { buildXmas(); P.night(NV); } });
    P._ms = Math.round(performance.now() - t0);
  };
  var NV = 0;
  P.night = function (n) {
    NV = n;
    if (XM) { XM.material.uniforms.uOn.value = n; XM.visible = n > 0.01; }
    if (P._wm) { var k = Math.max(0, Math.min(1, n)); P._wm.color.setRGB(0.66 - 0.56 * k, 0.83 - 0.68 * k, 0.78 - 0.58 * k); P._wm.emissiveIntensity = 0.5 * (1 - k); }   // 夜の運河は 暗い水(上空から 水の形だけが光って見えないように。2026-11-30)
  };
  P.tick = function (dt, tt) {
    if (XM && XM.visible) { XM.material.uniforms.uT.value = tt; XM.material.uniforms.uScale.value = host.renderer.domElement.height / (2 * Math.tan(host.camera.fov * Math.PI / 360)); }
    if (P._water) { P._water.offset.x = tt * 0.01; P._water.offset.y = tt * 0.006; }
    tickGondolas(dt);
  };
  P.opens = function () { return OPEN; };
  P.scene = function () { return scene; };   // 確かめ用
  P.info = function () { return { buildings: W.machi.length, open: OPEN.length, bridges: BRIDGES.length, lights: P._xcount, ms: P._ms }; };
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push(P);
  window.OBRA_machi = P;
})();
