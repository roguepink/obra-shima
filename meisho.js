/* オブラ・エテルナ 島の名所(2026-11-30 名所の係)
   ノブさん「地中海や色々な世界遺産をふんだんに。ただそこにあればいいのではなく、バランスがとても大事。
   見て楽しいアート作品のように、色と鮮やかさとバランスを保つ。歩いていて面白く。なるべく中に入れるように。クリスマスのライトアップの季節」
   本物の写しではなく「〜風」。数字と色は 設計図 sekkeizu/machi/meisho.json。
   ① 円形劇場(コロッセオ風)… イベント会場。4か所のアーチから中へ歩いて入れる。冬はスケートリンクと大きなツリー
   ② 神殿(ギリシャ風)……… 見晴らしの丘のてっぺん。床の上を歩ける
   ③ 風車とチューリップ畑 …… 南西の低い丘(キンデルダイク風)。羽根がゆっくり回る
   ④ 熱気球 ………………… 島の上空をゆっくり流れる(カッパドキア風)
   ⑤ 岬の修道院 …………… 到着口の西どなりの岬(モン・サン・ミッシェル風)
   座標: データは x=東・y=北。three.js では (x, 高さ, -y)。
   古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。 */
(function () {
  'use strict';
  var D = null, H = null, THREE = null, built = false, NIGHT = 0, TAU = Math.PI * 2;
  var S = {};   // 名所ごとの「歩ける所・床の高さ」の計算に使う数字(設計図を読んだら すぐ作る)

  // 設計図を読む(島の大きいデータより先に届くので、木を置く前に間に合う)
  if (window.fetch) {
    fetch('meisho.json').then(function (r) { if (!r.ok) throw new Error('meisho.json'); return r.json(); })
      .then(function (j) { D = j; try { prep(); } catch (e) { console.error('名所の準備', e); D = null; return; } if (H && !built) buildAll(); })
      .catch(function (e) { console.error('名所の設計図', e); });
  }

  // ================= 小さな道具 =================
  function g(o, k, d) { return o && o[k] !== undefined && o[k] !== null ? o[k] : d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rad(d) { return d * Math.PI / 180; }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var CC = {};
  function C(h) { if (!CC[h]) { var c = new THREE.Color(h); CC[h] = [c.r, c.g, c.b]; } return CC[h]; }
  function mul(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function mix(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function P(x, y, h) { return [x, h, -y]; }          // データの位置 → three.js の位置
  function segDist(px, py, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, L = dx * dx + dy * dy, t = L ? clamp(((px - ax) * dx + (py - ay) * dy) / L, 0, 1) : 0; return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
  var HTF = null;
  function hT(x, y) { return HTF(x, y); }

  // ---------- まとめて作る形 ----------
  // 3つずつの点で三角形を足していく。色は点ごと、夜の灯りの強さ(e)も点ごと(下から照らす光を作る)
  function Bld(su, sv) { this.p = []; this.n = []; this.c = []; this.u = []; this.e = []; this.su = su || 3; this.sv = sv || 1.6; }
  Bld.prototype.tri = function (a, b, c, ca, cb, cc, ea, eb, ec) {
    var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz);
    if (l < 1e-9) return; nx /= l; ny /= l; nz /= l;
    this.p.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
    this.n.push(nx, ny, nz, nx, ny, nz, nx, ny, nz);
    this.c.push(ca[0], ca[1], ca[2], cb[0], cb[1], cb[2], cc[0], cc[1], cc[2]);
    var pts = [a, b, c];
    var su = this.su, sv = this.sv;
    if (Math.abs(ny) > 0.72) { for (var i = 0; i < 3; i++) this.u.push(pts[i][0] / su, pts[i][2] / su); }   // 床・屋根: 真上から
    else { var tl = Math.sqrt(nz * nz + nx * nx) || 1, tx = nz / tl, tz = -nx / tl; for (var j = 0; j < 3; j++) this.u.push((pts[j][0] * tx + pts[j][2] * tz) / su, pts[j][1] / sv); }   // 壁: ふつうは 横 3m・縦 1.6m で石の目
    this.e.push(0.5, ea, 0.5, eb, 0.5, ec);
  };
  // 四角(a→b→c→d の順)。col は1色か4色、e は1つか4つ
  Bld.prototype.quad = function (a, b, c, d, col, e) {
    var c4 = col && col.length === 4 && col[0].length ? col : [col, col, col, col];
    var e4 = (e && e.length === 4) ? e : [e || 0, e || 0, e || 0, e || 0];
    this.tri(a, b, c, c4[0], c4[1], c4[2], e4[0], e4[1], e4[2]);
    this.tri(a, c, d, c4[0], c4[2], c4[3], e4[0], e4[2], e4[3]);
  };
  Bld.prototype.count = function () { return this.p.length / 9 + (this._done || 0); };
  Bld.prototype.mesh = function (mat, shadow) {
    var gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    gg.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    gg.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    gg.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2));
    gg.setAttribute('uv1', new THREE.Float32BufferAttribute(this.e, 2));
    gg.computeBoundingSphere();
    var m = new THREE.Mesh(gg, mat); m.castShadow = shadow !== false; m.receiveShadow = true; m.userData.meisho = true;
    H.scene.add(m); TRI += this.count();
    this._done = (this._done || 0) + this.p.length / 9; this.p = []; this.n = []; this.c = []; this.u = []; this.e = [];   // 2026-12-01 組み立ての材料を捨てる(スマホの記憶のため)
    return m;
  };
  // 向きのある箱(データの中心 cx,cy・幅 w(向き rot の方向)・奥行き d・高さ h0〜h1)
  Bld.prototype.box = function (cx, cy, w, d, rot, h0, h1, col, e0, e1, noBottom, topCol) {
    var c = Math.cos(rot), s = Math.sin(rot), k = [];
    [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].forEach(function (q) { k.push([cx + q[0] * c - q[1] * s, cy + q[0] * s + q[1] * c]); });
    var ea = e0 === undefined ? 0 : e0, eb = e1 === undefined ? ea : e1;
    for (var i = 0; i < 4; i++) { var a = k[i], b = k[(i + 1) % 4]; this.quad(P(a[0], a[1], h0), P(b[0], b[1], h0), P(b[0], b[1], h1), P(a[0], a[1], h1), col, [ea, ea, eb, eb]); }
    this.quad(P(k[0][0], k[0][1], h1), P(k[1][0], k[1][1], h1), P(k[2][0], k[2][1], h1), P(k[3][0], k[3][1], h1), topCol || col, eb);
    if (!noBottom) this.quad(P(k[0][0], k[0][1], h0), P(k[3][0], k[3][1], h0), P(k[2][0], k[2][1], h0), P(k[1][0], k[1][1], h0), col, ea);
  };
  // 円柱(先細り)。seg 角形
  Bld.prototype.cyl = function (cx, cy, r0, r1, h0, h1, seg, col, e0, e1, cap, a0, a1) {
    var A0 = a0 || 0, A1 = a1 === undefined ? TAU : a1;
    for (var i = 0; i < seg; i++) {
      var t0 = A0 + (A1 - A0) * i / seg, t1 = A0 + (A1 - A0) * (i + 1) / seg;
      this.quad(P(cx + r0 * Math.cos(t0), cy + r0 * Math.sin(t0), h0), P(cx + r0 * Math.cos(t1), cy + r0 * Math.sin(t1), h0),
        P(cx + r1 * Math.cos(t1), cy + r1 * Math.sin(t1), h1), P(cx + r1 * Math.cos(t0), cy + r1 * Math.sin(t0), h1), col, [e0 || 0, e0 || 0, e1 || 0, e1 || 0]);
      if (cap && r1 > 0.001) this.tri(P(cx, cy, h1), P(cx + r1 * Math.cos(t0), cy + r1 * Math.sin(t0), h1), P(cx + r1 * Math.cos(t1), cy + r1 * Math.sin(t1), h1), col, col, col, e1 || 0, e1 || 0, e1 || 0);
    }
  };
  // 切妻の屋根(棟は rot の向き)
  Bld.prototype.gable = function (cx, cy, w, d, rot, h0, rh, col, endCol, e0) {
    var c = Math.cos(rot), s = Math.sin(rot), o = 0.45, ee = e0 || 0;
    function W(u, v, h) { return P(cx + u * c - v * s, cy + u * s + v * c, h); }
    var hu = w / 2 + o, hv = d / 2 + o;
    this.quad(W(-hu, -hv, h0 - 0.25), W(hu, -hv, h0 - 0.25), W(hu, 0, h0 + rh), W(-hu, 0, h0 + rh), col, ee);
    this.quad(W(hu, hv, h0 - 0.25), W(-hu, hv, h0 - 0.25), W(-hu, 0, h0 + rh), W(hu, 0, h0 + rh), col, ee);
    this.tri(W(-w / 2, -d / 2, h0), W(-w / 2, d / 2, h0), W(-w / 2, 0, h0 + rh - 0.2), endCol, endCol, endCol, ee, ee, ee);
    this.tri(W(w / 2, d / 2, h0), W(w / 2, -d / 2, h0), W(w / 2, 0, h0 + rh - 0.2), endCol, endCol, endCol, ee, ee, ee);
  };

  // ---------- 模様と材料 ----------
  var TRI = 0, MATS = {}, NIGHTFN = [], TICKS = [];
  function canvasTex(w, h, draw) { var cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h); var t = new THREE.CanvasTexture(cv); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; }
  // 石の目(トラバーチン: 横に流れる小さな穴) 1枚 = 横 3m × 縦 1.6m(石が2段)
  function stoneTex() {
    var rnd = mulberry(91);
    return canvasTex(256, 256, function (cx, w, h) {
      cx.fillStyle = '#f2f2f2'; cx.fillRect(0, 0, w, h);
      for (var i = 0; i < 2600; i++) { var v = 200 + rnd() * 55 | 0; cx.fillStyle = 'rgb(' + v + ',' + v + ',' + v + ')'; cx.fillRect(rnd() * w, rnd() * h, 2 + rnd() * 3, 1 + rnd() * 2); }
      for (var j = 0; j < 260; j++) { cx.fillStyle = 'rgba(90,80,70,' + (0.15 + rnd() * 0.25) + ')'; cx.fillRect(rnd() * w, rnd() * h, 3 + rnd() * 9, 1 + rnd() * 1.5); }   // 横長の穴
      cx.fillStyle = 'rgba(70,60,50,.55)';
      for (var r = 0; r < 2; r++) {
        var y = r * h / 2; cx.fillRect(0, y, w, 3);
        var x0 = r ? 0 : 64; for (var x = x0; x < w + 1; x += 128) cx.fillRect(x - 1, y, 3, h / 2);
      }
    });
  }
  // 家の壁(石と小さな窓・よろい戸)と、夜に光る窓だけの模様。1枚 = 横 6m × 縦 6m(2×2 マス。窓は3つ、大きさもばらばら)
  function houseTex(emit) {
    return canvasTex(256, 256, function (cx, w, h) {
      cx.fillStyle = emit ? '#000' : '#f2eee6'; cx.fillRect(0, 0, w, h);
      var rnd = mulberry(55);
      if (!emit) { for (var i = 0; i < 900; i++) { var v = 205 + rnd() * 50 | 0; cx.fillStyle = 'rgba(' + v + ',' + (v - 4) + ',' + (v - 10) + ',.6)'; cx.fillRect(rnd() * w, rnd() * h, 6 + rnd() * 10, 3 + rnd() * 4); } }
      [[0, 0, 0.36, 0.5, 1], [1, 0, 0.3, 0.42, 0], [1, 1, 0.34, 0.46, 1]].forEach(function (q, k) {
        var x0 = q[0] * w / 2 + (w / 2) * (0.5 - q[2] / 2), y0 = q[1] * h / 2 + (h / 2) * 0.22, ww = q[2] * w / 2, hh = q[3] * h / 2;
        cx.fillStyle = emit ? (k === 1 ? '#000' : '#ffc77a') : '#2f2c2a'; cx.fillRect(x0, y0, ww, hh);
        if (!emit) {
          cx.fillStyle = '#efe9dc'; cx.fillRect(x0 + ww / 2 - 1.5, y0, 3, hh); cx.fillRect(x0, y0 + hh * 0.45, ww, 3);
          cx.fillStyle = 'rgba(0,0,0,.28)'; cx.fillRect(x0 - 4, y0 + hh, ww + 8, 6);
          if (q[4]) { cx.fillStyle = k === 2 ? '#3f6b4f' : '#7a4a3a'; cx.fillRect(x0 - ww * 0.42, y0, ww * 0.38, hh); cx.fillRect(x0 + ww * 1.04, y0, ww * 0.38, hh); }   // よろい戸
        }
      });
    });
  }
  // 大理石(つるつる。うすい すじと、うすい石の継ぎ目)1枚 = 横 3m × 縦 1.6m
  function marbleTex() {
    var rnd = mulberry(17);
    return canvasTex(256, 256, function (cx, w, h) {
      cx.fillStyle = '#f6f6f6'; cx.fillRect(0, 0, w, h);
      for (var i = 0; i < 40; i++) { cx.strokeStyle = 'rgba(120,115,110,' + (0.04 + rnd() * 0.08) + ')'; cx.lineWidth = 0.6 + rnd() * 1.4; cx.beginPath(); var x = rnd() * w, y = rnd() * h; cx.moveTo(x, y); for (var k = 0; k < 5; k++) { x += (rnd() - 0.3) * 60; y += (rnd() - 0.5) * 30; cx.lineTo(x, y); } cx.stroke(); }
      cx.fillStyle = 'rgba(90,80,70,.12)'; cx.fillRect(0, 0, w, 2); cx.fillRect(0, h / 2, w, 2); cx.fillRect(0, 0, 2, h / 2); cx.fillRect(w / 2, h / 2, 2, h / 2);
    });
  }
  // 花のつぶ(チューリップの頭)1枚 = 3m
  function bloomTex() {
    var rnd = mulberry(23);
    return canvasTex(256, 256, function (cx, w, h) {
      cx.fillStyle = '#b8b8b8'; cx.fillRect(0, 0, w, h);
      for (var i = 0; i < 520; i++) { var x = rnd() * w, y = rnd() * h, r = 4 + rnd() * 5; var gr = cx.createRadialGradient(x, y - r * 0.3, 1, x, y, r); gr.addColorStop(0, '#ffffff'); gr.addColorStop(1, 'rgba(255,255,255,0)'); cx.fillStyle = gr; cx.beginPath(); cx.arc(x, y, r, 0, Math.PI * 2); cx.fill(); }
      for (var j = 0; j < 260; j++) { cx.fillStyle = 'rgba(40,70,30,.35)'; cx.fillRect(rnd() * w, rnd() * h, 2, 5 + rnd() * 5); }
    });
  }
  function rampTex() { var t = canvasTex(4, 256, function (cx, w, h) { var gr = cx.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, '#000'); gr.addColorStop(1, '#fff'); cx.fillStyle = gr; cx.fillRect(0, 0, w, h); }); t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.NoColorSpace; t.channel = 1; return t; }
  // 石の材料: 色は点ごと、夜は「下から照らす光」(点ごとの e)で光る
  function stoneMat(name, lightHex, k, map) {
    var m = new THREE.MeshLambertMaterial({ vertexColors: true, map: map === undefined ? MATS.stoneT : map, emissive: new THREE.Color(lightHex), emissiveMap: MATS.ramp, emissiveIntensity: 0, side: THREE.DoubleSide });
    H.glow(m, k); MATS[name] = m; return m;
  }
  function plainMat(name, opt) { var m = new THREE.MeshLambertMaterial(opt || { vertexColors: true, side: THREE.DoubleSide }); MATS[name] = m; return m; }

  // ---------- 電球(点)----------
  // 1つの材料で、ゆらぐ電球を全部描く。昼はうすく、夜は明るく
  var BULB = null;
  function bulbMat() {
    if (BULB) return BULB;
    BULB = new THREE.ShaderMaterial({
      uniforms: { uTime: { value: 0 }, uScale: { value: 600 }, uOn: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uTime, uScale, uOn; attribute vec3 aCol; attribute vec2 aInf; varying vec3 vCol; varying float vA;',
        'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(-mv.z, 0.5);',
        ' float b = 0.7 + 0.3 * sin(uTime * (1.3 + aInf.y * 2.4) + aInf.y * 37.0);',
        ' float px = aInf.x * uScale / d; gl_PointSize = clamp(px * 3.0, 1.6, 22.0);',
        ' vA = mix(0.18, 1.0, uOn) * clamp(px / 1.2, 0.35, 1.0); vCol = aCol * b;',
        ' gl_Position = projectionMatrix * mv; }'].join('\n'),
      fragmentShader: [
        'varying vec3 vCol; varying float vA;',
        'void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;',
        ' float core = exp(-r2 * 9.0), halo = exp(-r2 * 2.5) * 0.35 * (1.0 - r2);',
        ' gl_FragColor = vec4((vCol * halo + mix(vCol, vec3(1.0), 0.3) * core) * vA * 1.25, 1.0); }'].join('\n')
    });
    TICKS.push(function (dt, tt) { BULB.uniforms.uTime.value = tt; var cam = H.camera, el = H.renderer.domElement; BULB.uniforms.uScale.value = el.height / (2 * Math.tan(cam.fov * Math.PI / 360)); });
    NIGHTFN.push(function (n) { BULB.uniforms.uOn.value = n; });
    return BULB;
  }
  function Bulbs() { this.p = []; this.c = []; this.i = []; }
  Bulbs.prototype.add = function (x, y, h, col, sz, rnd) { this.p.push(x, h, -y); this.c.push(col[0], col[1], col[2]); this.i.push(sz || 0.25, rnd ? rnd() : Math.random()); };
  Bulbs.prototype.line = function (a, b, sp, col, sz, rnd, colFn) {   // a, b = [x, y, h]
    var L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]), n = Math.max(1, Math.round(L / sp));
    for (var k = 0; k <= n; k++) { var t = k / n; this.add(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), colFn ? colFn(k) : col, sz, rnd); }
  };
  Bulbs.prototype.points = function () {
    var gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    gg.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3));
    gg.setAttribute('aInf', new THREE.Float32BufferAttribute(this.i, 2));
    var pt = new THREE.Points(gg, bulbMat()); pt.frustumCulled = false; pt.renderOrder = 6; pt.userData.meisho = true; H.scene.add(pt); return pt;
  };

  // ================= 設計図を読んだら、まず計算に使う数字を作る =================
  function prep() {
    // ① 円形劇場
    var A = D['円形劇場'], cs = A['客席'];
    var c = {
      cx: A['中心'][0], cy: A['中心'][1], z: g(A, '地面の高さ', 6), a0: A['舞台の半径'][0], b0: A['舞台の半径'][1], tO: A['舞台から外壁まで'],
      fT: A['外壁の厚さ'], corr: A['回廊の幅'], inT: A['内壁の厚さ'], K: A['アーチの数'], TH: A['層の高さ'], aw: A['アーチの幅(柱の間に対して)'] / 2, AH: A['アーチの高さ'],
      s0: cs['はじめ'], s1: cs['おわり'], sd: cs['段の奥行き'], sh: cs['段の高さ'], sz0: cs['一番下の段の高さ'], pod: A['舞台のまわりの壁の高さ'],
      tw: A['トンネルの幅'] / 2, sw: A['階段の幅'] / 2, st: A['階段の一段'][0], sr: A['階段の一段'][1]
    };
    c.tFi = c.tO - c.fT; c.tCi = c.tFi - c.corr; c.tWi = c.tCi - c.inT;   // 外壁の内がわ・回廊の内がわ(内壁の外の面)・内壁の内の面(客席の上のはし)
    c.rows = Math.round((c.s1 - c.s0) / c.sd);
    c.seatH = function (t) { var i = clamp(Math.floor((t - c.s0) / c.sd), 0, c.rows - 1); return c.sz0 + i * c.sh; };
    c.stairRaw = function (t) { return c.z + Math.floor((c.tCi - t) / c.st) * c.sr; };
    c.stairH = function (t) { return Math.min(c.stairRaw(t), t < c.s0 ? 99 : c.seatH(t)); };
    var tTop = c.tCi, tM = c.tCi;
    for (var t = c.tCi; t > c.s0; t -= 0.02) { if (c.stairRaw(t) >= c.seatH(t)) { tTop = t; break; } }
    for (var t2 = c.tCi; t2 > c.s0; t2 -= 0.02) { if (c.stairRaw(t2) + 3.4 >= c.seatH(t2)) { tM = t2; break; } }
    c.oA = c.s0 + c.sd * Math.floor((tTop - c.s0) / c.sd);   // 階段の出口(客席に開いた穴)の はじめと おわり。段の区切りにそろえる
    c.oB = c.s0 + c.sd * Math.ceil((tM - c.s0) / c.sd);
    // だ円の長さの表(外壁のだ円で、角度 → 長さ)
    var N = 4096, AO = c.a0 + c.tO, BO = c.b0 + c.tO, cum = [0], px0 = AO, py0 = 0;
    for (var i = 1; i <= N; i++) { var th = TAU * i / N, qx = AO * Math.cos(th), qy = BO * Math.sin(th); cum.push(cum[i - 1] + Math.hypot(qx - px0, qy - py0)); px0 = qx; py0 = qy; }
    c.L = cum[N]; c.Lb = c.L / c.K;
    c.thAt = function (s) { s = ((s % c.L) + c.L) % c.L; var lo = 0, hi = N; while (hi - lo > 1) { var m = (lo + hi) >> 1; if (cum[m] <= s) lo = m; else hi = m; } return TAU * (lo + (s - cum[lo]) / (cum[hi] - cum[lo])) / N; };
    c.sAt = function (th) { th = ((th % TAU) + TAU) % TAU; var f = th / TAU * N, i0 = Math.floor(f); return lerp(cum[i0], cum[Math.min(N, i0 + 1)], f - i0); };
    // 点 (dx, dy) が どのだ円の上か(t)を探す
    c.tOf = function (dx, dy) {
      var lo = -c.b0 + 0.01, hi = 200;
      var f = function (t) { var p = dx / (c.a0 + t), q = dy / (c.b0 + t); return p * p + q * q; };
      if (f(lo) <= 1) return lo;
      for (var k = 0; k < 26; k++) { var m = (lo + hi) / 2; if (f(m) > 1) lo = m; else hi = m; }
      return (lo + hi) / 2;
    };
    c.pt = function (t, s, h) { var th = c.thAt(s); return P(c.cx + (c.a0 + t) * Math.cos(th), c.cy + (c.b0 + t) * Math.sin(th), h); };
    c.ptTh = function (t, th, h) { return P(c.cx + (c.a0 + t) * Math.cos(th), c.cy + (c.b0 + t) * Math.sin(th), h); };
    var X = D['クリスマス'] || {};
    c.fuyu = !!X['ある'] && (!window.OBRA_KOYOMI || OBRA_KOYOMI.fuyu());   // リンクと 光の天蓋は 冬のあいだ(年末・お正月も)
    c.xmas = !!X['ある'] && (!window.OBRA_KOYOMI || OBRA_KOYOMI.is('xmas'));   // こよみ(kazari.json)でクリスマスの季節だけ
    c.treeR = c.xmas ? 2.6 : (c.fuyu ? 1.6 : 0);
    S.ar = c;

    // ② 神殿
    var T = D['神殿'], tc = { cx: T['中心'][0], cy: T['中心'][1], a: rad(T['正面の向き(度)']), z: T['台の高さ'], rim: T['台のふち'], st: T['段'], nc: T['柱の数'], sp: T['柱の間'], cd: T['柱の太さ'], ch: T['柱の高さ'] };
    tc.ux = Math.cos(tc.a); tc.uy = Math.sin(tc.a); tc.vx = -tc.uy; tc.vy = tc.ux;
    tc.hu = (tc.nc[1] - 1) * tc.sp / 2 + tc.cd * 0.65; tc.hv = (tc.nc[0] - 1) * tc.sp / 2 + tc.cd * 0.65;   // 床(柱の台)の半分の長さ・幅
    tc.top = tc.z + tc.st['数'] * tc.st['高さ'];
    tc.loc = function (x, y) { var dx = x - tc.cx, dy = y - tc.cy; return [dx * tc.ux + dy * tc.uy, dx * tc.vx + dy * tc.vy]; };
    tc.w = function (u, v) { return [tc.cx + tc.ux * u + tc.vx * v, tc.cy + tc.uy * u + tc.vy * v]; };
    tc.cols = [];   // [u, v, 高さ]
    var broken = {}; (T['折れた柱']['柱'] || []).forEach(function (b) { broken[b[0] + ',' + b[1]] = b[2]; });
    for (var iu = 0; iu < tc.nc[1]; iu++) for (var iv = 0; iv < tc.nc[0]; iv++) {
      if (iu > 0 && iu < tc.nc[1] - 1 && iv > 0 && iv < tc.nc[0] - 1) continue;   // まわりだけ
      var ku = tc.nc[1] - 1 - iu;   // 正面(u が大きい)から数えた列
      var hh = broken[ku + ',' + iv]; tc.cols.push([-((tc.nc[1] - 1) * tc.sp / 2) + iu * tc.sp, -((tc.nc[0] - 1) * tc.sp / 2) + iv * tc.sp, hh === undefined ? tc.ch : hh]);
    }
    var cel = T['内の部屋']; tc.cel = cel;
    tc.cols.push([cel['前'] + tc.sp * 1.1, -tc.sp / 2, tc.ch], [cel['前'] + tc.sp * 1.1, tc.sp / 2, tc.ch]);   // 前の間の2本の柱
    tc.drums = T['落ちた石']; tc.stair = T['階段'];
    S.te = tc;

    // ③ 風車と花畑
    var F = D['風車と花畑'], ca = F['運河'];
    var fc = { ax: ca['始め'][0], ay: ca['始め'][1], bx: ca['終わり'][0], by: ca['終わり'][1], wl: ca['水の高さ'], hw: ca['水の幅'] / 2, top: ca['土手の上の幅'], br: ca['橋'] };
    fc.L = Math.hypot(fc.bx - fc.ax, fc.by - fc.ay); fc.ux = (fc.bx - fc.ax) / fc.L; fc.uy = (fc.by - fc.ay) / fc.L; fc.sx = fc.uy; fc.sy = -fc.ux;   // s = 運河にそって、o = 南へ
    fc.dt = fc.wl + 0.5;   // 土手の上の高さ
    fc.so = function (x, y) { var dx = x - fc.ax, dy = y - fc.ay; return [dx * fc.ux + dy * fc.uy, dx * fc.sx + dy * fc.sy]; };
    fc.w = function (s, o) { return [fc.ax + fc.ux * s + fc.sx * o, fc.ay + fc.uy * s + fc.sy * o]; };
    // 水のある四角からの距離 → 土手の高さ
    fc.dist = function (s, o) { var ds = s < 0 ? -s : (s > fc.L ? s - fc.L : 0), dd = Math.max(0, Math.abs(o) - fc.hw); return Math.hypot(ds, dd); };
    fc.prof = function (dw) { if (dw <= 0) return fc.wl - 0.6; if (dw < 1) return lerp(fc.wl - 0.6, fc.dt, dw); if (dw < 1 + fc.top) return fc.dt; return fc.dt - (dw - 1 - fc.top) / 2; };
    fc.dike = function (x, y) {   // 土手の高さ(土手がない所は null)
      var so = fc.so(x, y); if (so[0] < -30 || so[0] > fc.L + 30 || Math.abs(so[1]) > 30) return null;
      var dw = fc.dist(so[0], so[1]), pr = fc.prof(dw), ht = hT(x, y);
      return pr > ht + 0.05 ? pr : null;
    };
    var MS = F['風車の形']; fc.ms = MS;
    fc.mills = [];
    F['運河ぞいの風車(運河の始めからの距離)'].forEach(function (s) { var p = fc.w(s, -F['風車と運河の間']); fc.mills.push(p); });
    F['斜面の風車'].forEach(function (p) { fc.mills.push([p[0], p[1]]); });
    fc.path = [[-560, 175], [-615, 148], [-615, 138], [-700, 30], [-800, -60], [-880, -120], [-930, -175], [-985, -215]];
    var FL = F['花畑']; fc.fl = FL;
    fc.fa = rad(FL['枠の向き(度)']); fc.fox = FL['枠の原点'][0]; fc.foy = FL['枠の原点'][1];
    fc.Ax = Math.cos(fc.fa); fc.Ay = Math.sin(fc.fa); fc.Bx = fc.Ay; fc.By = -fc.Ax;
    // 区切り: 最初の数が はじまり、あとは幅。区切りのあいだに 道の幅をあける
    function cells(list, sign) { var out = [], p = list[0]; for (var i = 1; i < list.length; i++) { var q = p + sign * list[i]; out.push(sign > 0 ? [p, q] : [q, p]); p = q; } return out; }
    fc.ca = cells(FL['東西の区切り'], 1); fc.cbN = cells(FL['南北の区切り(運河の北)'], -1); fc.cbS = cells(FL['南北の区切り(運河の南)'], 1);
    fc.gap = FL['道の幅'];
    fc.ab = function (x, y) { var dx = x - fc.fox, dy = y - fc.foy; return [dx * fc.Ax + dy * fc.Ay, dx * fc.Bx + dy * fc.By]; };
    fc.xy = function (a, b) { return [fc.fox + fc.Ax * a + fc.Bx * b, fc.foy + fc.Ay * a + fc.By * b]; };
    // 花を植えてよい所か(海・崖・道・土手・風車・岬をよける)
    fc.ok = function (x, y) {
      if (x < -868 || x > -548 || y < -336 || y > -40) return false;
      var hh = hT(x, y); if (hh < 4.5) return false;
      if (Math.abs(hT(x + 2, y) - hT(x - 2, y)) > 1.7 || Math.abs(hT(x, y + 2) - hT(x, y - 2)) > 1.7) return false;   // 急な崖
      for (var i = 1; i < fc.path.length; i++) if (segDist(x, y, fc.path[i - 1][0], fc.path[i - 1][1], fc.path[i][0], fc.path[i][1]) < 9) return false;
      if (Math.hypot(x + 1005, y + 255) < 150) return false;
      var so = fc.so(x, y); if (so[0] > -25 && so[0] < fc.L + 25 && fc.dist(so[0], so[1]) < 1 + fc.top + Math.max(0, fc.dt - hh) * 2 + 2) return false;
      for (var m = 0; m < fc.mills.length; m++) if (Math.hypot(x - fc.mills[m][0], y - fc.mills[m][1]) < 9) return false;
      return true;
    };
    fc.cellOf = function (x, y) {   // 畑の区切りの中(道のすき間でない)か
      var ab = fc.ab(x, y), a = ab[0], b = ab[1], hg = fc.gap / 2, ia = -1, ib = -1, i;
      for (i = 0; i < fc.ca.length; i++) if (a > fc.ca[i][0] + hg && a < fc.ca[i][1] - hg) ia = i;
      var rows = b < 0 ? fc.cbN : fc.cbS;
      for (i = 0; i < rows.length; i++) if (b > rows[i][0] + hg && b < rows[i][1] - hg) ib = i;
      return ia < 0 || ib < 0 ? null : [ia, ib, b < 0];
    };
    fc.zone = function (x, y) {   // 畑の広がり全体(木を置かない所)
      var ab = fc.ab(x, y), a = ab[0], b = ab[1];
      if (a < fc.ca[0][0] - 2 || a > fc.ca[fc.ca.length - 1][1] + 2) return false;
      if (b < fc.cbN[fc.cbN.length - 1][0] - 2 || b > fc.cbS[fc.cbS.length - 1][1] + 2) return false;
      return fc.ok(x, y);
    };
    S.fl = fc;

    // ⑤ 修道院
    var M = D['修道院'], mc = { cx: M['岩山の中心'][0], cy: M['岩山の中心'][1], ra: M['岩山の足もと'][0], rb: M['岩山の足もと'][1], prof: M['岩山の形']['点'], wall: M['城壁'] };
    mc.wx = mc.wall['中心'][0]; mc.wy = mc.wall['中心'][1]; mc.wa = mc.wall['半径'][0]; mc.wb = mc.wall['半径'][1];
    mc.houses = [];   // [x, y, 幅, 奥行き, 向き, 床, 階の高さ, 色の番号] あとで作る(木と歩く計算にも使う)
    S.ab = mc;
    planAbbeyHouses();
  }

  // ================= 木を置かない所(island.js の木を置く所から聞かれる)=================
  function noTree(x, y, ht) {
    if (!D) return false;
    if (!HTF && ht) HTF = ht;
    if (!HTF) return false;
    var a = S.ar; if (Math.hypot(x - a.cx, y - a.cy) < 92) return true;
    var t = S.te, l = t.loc(x, y); if (Math.abs(l[0]) < t.hu + t.rim + t.stair['長さ'] + 4 && Math.abs(l[1]) < t.hv + t.rim + 5) return true;
    var f = S.fl; if (x > -880 && x < -540 && y > -345 && y < -30) { if (f.zone(x, y)) return true; var so = f.so(x, y); if (so[0] > -30 && so[0] < f.L + 30 && Math.abs(so[1]) < 26) return true; for (var m = 0; m < f.mills.length; m++) if (Math.hypot(x - f.mills[m][0], y - f.mills[m][1]) < 16) return true; }
    var b = S.ab, ex = (x - b.wx) / (b.wa + 8), ey = (y - b.wy) / (b.wb + 8); if (ex * ex + ey * ey < 1) return true;
    ex = (x - b.wx) / (b.wa + 26); ey = (y - b.wy) / (b.wb + 18); if (ex * ex + ey * ey < 1 && hT(x, y) > 9 && y < -528) return true;   // 岬の崖(岩はだを見せる)
    return false;
  }

  // ================= 歩ける所・床の高さ =================
  // 円形劇場
  function arWalk(x, y, g0) {
    var c = S.ar, dx = x - c.cx, dy = y - c.cy, r2 = dx * dx + dy * dy;
    if (r2 > 96 * 96) return null;
    var gg = (g0 === undefined || g0 === null) ? c.z : g0, low = gg < c.z + 6;
    var t = c.tOf(dx, dy);
    if (t > c.tO) return r2 < 88 * 88 ? true : null;                    // 外壁のまわり(前の丸い会場の所も歩ける)
    if (t > c.tFi) {                                                    // 外壁: 1階のアーチの所だけ通れる
      if (!low) return false;
      var th = Math.atan2(dy / (c.b0 + t), dx / (c.a0 + t)), s = c.sAt(th), f = s / c.Lb - Math.round(s / c.Lb);
      return Math.abs(f) < c.aw - 0.05;
    }
    if (t > c.tCi) return low;                                          // 1階の回廊
    if (t > c.tWi) return low && (Math.abs(dy) < c.tw - 0.4 && Math.abs(dx) > 10 || Math.abs(dx) < c.sw - 0.4 && Math.abs(dy) > 10);   // 内壁: 4か所の通り道だけ
    if (Math.abs(dy) < c.tw - 0.4 && Math.abs(dx) > 10 && gg < c.z + 3.5) return true;   // 東西のトンネル
    if (Math.abs(dx) < c.sw - 0.4 && Math.abs(dy) > 10 && t >= c.oA) {   // 北と南の階段
      if (t <= c.oB || gg < c.seatH(t) - 2) return true;
    }
    if (Math.abs(dx) < c.sw + 0.6 && Math.abs(dy) > 10 && t >= c.oA - 0.3 && t <= c.oB + 0.6 && gg > c.stairH(clamp(t, c.oA, c.oB)) + 1.5) return false;   // 階段の口のふち(客席から落ちない)
    if (t >= 0.4) return gg > c.z + 3;                                  // 客席と、舞台のまわりの通路
    if (t >= 0) return false;                                           // 舞台のまわりの壁と手すり
    if (gg > c.z + 3) return false;
    if (c.fuyu && dx * dx + dy * dy < c.treeR * c.treeR) return false;  // ツリーの幹
    return true;                                                        // 舞台(スケートリンク)
  }
  function arGround(x, y, g0) {
    var c = S.ar, dx = x - c.cx, dy = y - c.cy, r2 = dx * dx + dy * dy;
    if (r2 > 96 * 96) return null;
    var gg = (g0 === undefined || g0 === null) ? c.z : g0;
    var t = c.tOf(dx, dy);
    if (t > c.tO) return r2 < 88 * 88 ? c.z : null;
    if (Math.abs(dx) < c.sw && Math.abs(dy) > 10 && t >= c.oA && t <= c.tCi) {                  // 北と南の階段(内壁の中から始まる)
      if (t <= c.oB || gg < c.seatH(Math.min(t, c.tWi - 0.01)) - 2) return Math.max(c.z + 0.04, c.stairH(t));
    }
    if (t > c.tWi) return c.z + 0.04;
    if (Math.abs(dy) < c.tw && Math.abs(dx) > 10 && gg < c.z + 3.5) return c.z + 0.04;          // 東西のトンネル
    if (t >= c.s0) return c.seatH(t);
    if (t >= 0) return c.z + c.pod;
    return c.z + 0.1;
  }
  // 神殿
  function teWalk(x, y, g0) {
    var t = S.te, l = t.loc(x, y), u = l[0], v = l[1];
    var R = t.hu + t.rim + t.stair['長さ'] + 1;
    if (Math.abs(u) > R || Math.abs(v) > t.hv + t.rim + 2) { return Math.hypot(x - H.W.hill[0], y - H.W.hill[1]) < 13 ? true : null; }
    var gg = (g0 === undefined || g0 === null) ? t.top : g0;
    if (gg > t.z - 0.8) {
      for (var i = 0; i < t.cols.length; i++) { var cc = t.cols[i]; if (cc[2] > 0.6 && Math.hypot(u - cc[0], v - cc[1]) < t.cd * 0.55) return false; }
      for (var j = 0; j < t.drums.length; j++) { var d = t.drums[j]; if (Math.hypot(u - d[0], v - d[1]) < 0.9) return false; }
      var ce = t.cel, hw = ce['幅'] / 2;
      var inU = u > ce['後ろ'] - 0.45 && u < ce['前'] + 0.45, onSideV = Math.abs(Math.abs(v) - hw) < 0.45;
      if (inU && onSideV) return false;                                                            // 横の壁
      if (Math.abs(u - ce['前']) < 0.45 && Math.abs(v) < hw + 0.45 && Math.abs(v) > ce['戸の幅'] / 2) return false;   // 前の壁(戸だけ通れる)
      if (Math.abs(u - ce['後ろ']) < 0.45 && Math.abs(v) < hw + 0.45) return false;               // 後ろの壁
    }
    return true;
  }
  function teGround(x, y, g0) {
    var t = S.te, l = t.loc(x, y), u = l[0], v = l[1], st = t.st, sh = st['高さ'], sd = st['奥行き'], n = st['数'];
    var au = Math.abs(u), av = Math.abs(v);
    if (g0 !== undefined && g0 !== null && g0 < hT(x, y) - 6) return null;     // 2026-12-04 真下の地下(鍾乳洞の回廊)を歩いているときは 神殿の床を答えない
    var hill = Math.hypot(x - H.W.hill[0], y - H.W.hill[1]) < 13;
    var ou = t.hu + n * sd, ov = t.hv + n * sd;          // いちばん下の段の外
    if (au <= t.hu && av <= t.hv) return t.top;
    if (au <= ou && av <= ov) { var k = Math.max(Math.ceil((au - t.hu) / sd), Math.ceil((av - t.hv) / sd)); return t.top - k * sh; }   // 段
    if (au <= ou + t.rim && av <= ov + t.rim) return t.z;                                           // 台のふち
    var S2 = t.stair, sw = S2['幅'] / 2;
    if (u > 0 && u <= ou + t.rim + S2['長さ'] && av <= sw) {                                         // 正面の大階段
      var kk = Math.ceil((u - ou - t.rim) / S2['一段'][0]), hh = t.z - kk * S2['一段'][1], ht = hT(x, y);
      return Math.max(hh, ht);
    }
    return hill ? hT(x, y) : null;                                                                   // 前の丸い展望台の所は 地面
  }
  // 風車と運河
  function flWalk(x, y, g0) {
    if (x < -900 || x > -540 || y < -350 || y > -30) return null;
    var f = S.fl;
    for (var m = 0; m < f.mills.length; m++) if (Math.hypot(x - f.mills[m][0], y - f.mills[m][1]) < f.ms['下の半径'] + 0.4) return false;
    var so = f.so(x, y);
    if (so[0] > -2 && so[0] < f.L + 2 && Math.abs(so[1]) < f.hw + 0.3) { return Math.abs(so[0] - f.br) < 1.6; }   // 水の中は歩けない(橋だけ)
    return null;
  }
  function flGround(x, y, g0) {
    if (x < -900 || x > -540 || y < -350 || y > -30) return null;
    var f = S.fl, so = f.so(x, y);
    if (Math.abs(so[0] - f.br) < 1.6 && Math.abs(so[1]) < f.hw + 1.2) return f.dt + 0.35;          // 橋
    return f.dike(x, y);
  }
  // 修道院(家・岩山・城壁は通れない。北の門から入る)
  function abWalk(x, y, g0) {
    var b = S.ab, ex = (x - b.wx) / b.wa, ey = (y - b.wy) / b.wb, e2 = ex * ex + ey * ey;
    if (e2 > 1.25) return null;
    var wt = b.wall['厚さ'] / Math.min(b.wa, b.wb) * 0.5, er = Math.sqrt(e2);
    if (Math.abs(er - 1) < wt + 0.012) {                                                              // 城壁
      var an = Math.atan2(ey, ex), ga = rad(b.wall['門の向き(度)']), gw = b.wall['門の幅'] / 2 / b.wb;
      return Math.abs(Math.atan2(Math.sin(an - ga), Math.cos(an - ga))) < gw;
    }
    if (er > 1) return null;
    var mx = (x - b.cx) / b.ra, my = (y - b.cy) / b.rb; if (mx * mx + my * my < 1.06 * 1.06) return false;   // 岩山
    for (var i = 0; i < b.houses.length; i++) {
      var hs = b.houses[i]; if (hs[5] !== null) continue;
      var dx = x - hs[0], dy = y - hs[1], c = Math.cos(hs[4]), s = Math.sin(hs[4]), u = dx * c + dy * s, v = -dx * s + dy * c;
      if (Math.abs(u) < hs[2] / 2 + 0.3 && Math.abs(v) < hs[3] / 2 + 0.3) return false;
    }
    return true;
  }

  // ================= 組み立て =================
  function buildAll() {
    built = true;
    THREE = H.THREE;
    MATS.stoneT = stoneTex(); MATS.ramp = rampTex();
    var parts = [['円形劇場', buildArena], ['神殿', buildTemple], ['風車と花畑', buildMills], ['熱気球', buildBalloons], ['修道院', buildAbbey]].filter(function (p) { return !(p[0] === '熱気球' && D['熱気球'] && D['熱気球']['描く'] === false); });   // 気球は meisho.json の「描く」で消せる(2026-11-30)
    parts.forEach(function (p) { var t0 = TRI; try { p[1](); } catch (e) { console.error('名所', p[0], e); } S['tri_' + p[0]] = TRI - t0; });
    hideOldHill();
    var n = H.timeName ? H.TIMES[H.timeName()] : null; setNight(n ? n.night : 0);
  }
  // 丘の上の 前の丸い展望台(床・手すり・柱)は 神殿にかわったので隠す
  function hideOldHill() {
    var hx = H.W.hill[0], hy = H.W.hill[1], hz = H.W.hill[2];
    H.scene.children.forEach(function (m) {
      if (!m.isMesh || m.userData.meisho || m.isInstancedMesh) return;
      var gt = m.geometry && m.geometry.type;
      if (gt !== 'CylinderGeometry' && gt !== 'TorusGeometry' && gt !== 'BoxGeometry') return;
      if (Math.hypot(m.position.x - hx, -m.position.z - hy) < 11.5 && Math.abs(m.position.y - hz) < 3.5) m.visible = false;
    });
  }
  function setNight(n) { NIGHT = n; NIGHTFN.forEach(function (f) { try { f(n); } catch (e) { console.error(e); } }); }

  // ================= ① 円形劇場 =================
  function buildArena() {
    var c = S.ar, A = D['円形劇場'], CO = A['色'], rnd = mulberry(1201);
    var STONE = CO['石'].map(C), DIRT = C(CO['石の汚れ']), MARBLE = C(CO['大理石']), RED = C(CO['赤い帯']), BRICK = C(CO['れんが']);
    var mat = stoneMat('ar', A['夜の灯り'], 1.25);
    var B = new Bld(), Bs = new Bld();   // 壁と、客席
    var z = c.z, TH = c.TH, K = c.K, Lb = c.Lb, tO = c.tO, tFi = c.tFi, tCi = c.tCi, tWi = c.tWi;
    var lv = [z]; for (var i = 0; i < TH.length; i++) lv.push(lv[i] + TH[i]);   // 各層の床の高さ
    var bayCol = []; for (var k = 0; k < K; k++) bayCol.push(STONE[Math.floor(rnd() * STONE.length)]);
    function stoneAt(k, h) { var b = bayCol[(k + K) % K]; return h < z + 2.2 ? mix(b, DIRT, 0.35 * (1 - (h - z) / 2.2)) : b; }   // 足もとは少し汚れる
    // 崩れ: アーチごとに 残る層の数(と、こわれた柱の高さ)
    var RU = A['崩れ'], rf = RU['から'], rt = RU['まで'], keep = RU['残す層'];
    function tiers(k) {
      if (k >= rf && k <= rt) return keep;
      var d = k < rf ? rf - k : k - rt;
      if (d === 1) return keep + 1; if (d === 2) return keep + 2; if (d === 3) return 3.5;   // 3.5 = 4層目(上の壁)が半分だけ
      return 4;
    }
    var E = c.aw;   // アーチの半分の幅(柱の間に対して)
    // 1つのアーチ(柱の間 k、層 ti)を、外の面 tA と内の面 tB のあいだに作る
    function arch(k, ti, tA, tB, h0, h1, archH, eFace, eIn, through, broken) {
      var sc = k * Lb, s0 = sc - Lb / 2, s1 = sc + Lb / 2, w = Lb * E, hs = h0 + archH - w, N = 8, i2;
      var col = function (h) { return stoneAt(k, h); };
      var eF = function (h) { return lerp(eFace, eFace * 0.25, clamp((h - h0) / (h1 - h0), 0, 1)); };
      var eI = function (h) { return lerp(eIn, eIn * 0.35, clamp((h - h0) / (h1 - h0), 0, 1)); };
      [tA, tB].forEach(function (t, side) {
        if (broken) {   // こわれた層: 柱が2本、ちがう高さで残るだけ
          var bh1 = h0 + broken[0], bh2 = h0 + broken[1];
          B.quad(c.pt(t, s0, h0), c.pt(t, sc - w, h0), c.pt(t, sc - w, bh1), c.pt(t, s0, bh1), [col(h0), col(h0), col(bh1), col(bh1)], [eF(h0), eF(h0), eF(bh1), eF(bh1)]);
          B.quad(c.pt(t, sc + w, h0), c.pt(t, s1, h0), c.pt(t, s1, bh2), c.pt(t, sc + w, bh2), [col(h0), col(h0), col(bh2), col(bh2)], [eF(h0), eF(h0), eF(bh2), eF(bh2)]);
          return;
        }
        B.quad(c.pt(t, s0, h0), c.pt(t, sc - w, h0), c.pt(t, sc - w, h1), c.pt(t, s0, h1), [col(h0), col(h0), col(h1), col(h1)], [eF(h0), eF(h0), eF(h1), eF(h1)]);
        B.quad(c.pt(t, sc + w, h0), c.pt(t, s1, h0), c.pt(t, s1, h1), c.pt(t, sc + w, h1), [col(h0), col(h0), col(h1), col(h1)], [eF(h0), eF(h0), eF(h1), eF(h1)]);
        for (i2 = 0; i2 < N; i2++) {
          var p0 = Math.PI - Math.PI * i2 / N, p1 = Math.PI - Math.PI * (i2 + 1) / N;
          var sa = sc + w * Math.cos(p0), sb = sc + w * Math.cos(p1), ha = hs + w * Math.sin(p0), hb = hs + w * Math.sin(p1);
          B.quad(c.pt(t, sa, ha), c.pt(t, sb, hb), c.pt(t, sb, h1), c.pt(t, sa, h1), [col(ha), col(hb), col(h1), col(h1)], [eF(ha), eF(hb), eF(h1), eF(h1)]);
        }
      });
      if (broken) {   // こわれた柱の上の面
        B.quad(c.pt(tA, s0, h0 + broken[0]), c.pt(tA, sc - w, h0 + broken[0]), c.pt(tB, sc - w, h0 + broken[0]), c.pt(tB, s0, h0 + broken[0]), DIRT, 0.1);
        B.quad(c.pt(tA, sc + w, h0 + broken[1]), c.pt(tA, s1, h0 + broken[1]), c.pt(tB, s1, h0 + broken[1]), c.pt(tB, sc + w, h0 + broken[1]), DIRT, 0.1);
        B.quad(c.pt(tA, sc - w, h0), c.pt(tA, sc - w, h0 + broken[0]), c.pt(tB, sc - w, h0 + broken[0]), c.pt(tB, sc - w, h0), col(h0), eIn);
        B.quad(c.pt(tA, sc + w, h0), c.pt(tA, sc + w, h0 + broken[1]), c.pt(tB, sc + w, h0 + broken[1]), c.pt(tB, sc + w, h0), col(h0), eIn);
        return;
      }
      // アーチの内がわ(下から照らされて あたたかく光る)
      for (i2 = 0; i2 < N; i2++) {
        var q0 = Math.PI - Math.PI * i2 / N, q1 = Math.PI - Math.PI * (i2 + 1) / N;
        var ta = sc + w * Math.cos(q0), tb = sc + w * Math.cos(q1), ga = hs + w * Math.sin(q0), gb = hs + w * Math.sin(q1);
        B.quad(c.pt(tA, ta, ga), c.pt(tA, tb, gb), c.pt(tB, tb, gb), c.pt(tB, ta, ga), col(ga), [eI(ga), eI(gb), eI(gb), eI(ga)]);
      }
      B.quad(c.pt(tA, sc - w, h0), c.pt(tA, sc - w, hs), c.pt(tB, sc - w, hs), c.pt(tB, sc - w, h0), col(h0), [eIn, eI(hs), eI(hs), eIn]);
      B.quad(c.pt(tA, sc + w, h0), c.pt(tA, sc + w, hs), c.pt(tB, sc + w, hs), c.pt(tB, sc + w, h0), col(h0), [eIn, eI(hs), eI(hs), eIn]);
      if (!through) {   // 通りぬけない飾りのアーチ: 奥の壁(中の明かりで光る)
        B.quad(c.pt(tB, sc - w, h0), c.pt(tB, sc + w, h0), c.pt(tB, sc + w, hs), c.pt(tB, sc - w, hs), mul(col(h0), 0.55), eIn * 1.1);
        for (i2 = 0; i2 < N; i2++) {
          var r0 = Math.PI - Math.PI * i2 / N, r1 = Math.PI - Math.PI * (i2 + 1) / N;
          B.tri(c.pt(tB, sc, hs), c.pt(tB, sc + w * Math.cos(r0), hs + w * Math.sin(r0)), c.pt(tB, sc + w * Math.cos(r1), hs + w * Math.sin(r1)), mul(col(h0), 0.55), mul(col(h0), 0.55), mul(col(h0), 0.55), eIn * 0.8, eIn * 0.6, eIn * 0.6);
        }
      } else if (ti > 0) {   // 上の層の窓の下(床のふち)
        B.quad(c.pt(tA, sc - w, h0), c.pt(tA, sc + w, h0), c.pt(tB, sc + w, h0), c.pt(tB, sc - w, h0), col(h0), eIn);
      }
    }
    // 半分うまった柱(外の面の、アーチとアーチのあいだ)
    function column(s, ti, h0, h1) {
      var th = c.thAt(s), r = c.a0 + tO, q = c.b0 + tO, px = c.cx + r * Math.cos(th), py = c.cy + q * Math.sin(th);
      var nx = Math.cos(th) / r, ny = Math.sin(th) / q, nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;   // 外向き
      var tx = -ny, ty = nx, R = A['柱の太さ'][ti] || 0.45, seg = 6, kk = Math.round(s / Lb - 0.5);
      var col = stoneAt(kk, h0 + 3), ccol = mix(col, [1, 1, 1], 0.12);
      for (var i3 = 0; i3 < seg; i3++) {
        var a0 = -Math.PI / 2 + Math.PI * i3 / seg, a1 = -Math.PI / 2 + Math.PI * (i3 + 1) / seg;
        var x0 = px + nx * (R * Math.cos(a0) - 0.12) + tx * R * Math.sin(a0), y0 = py + ny * (R * Math.cos(a0) - 0.12) + ty * R * Math.sin(a0);
        var x1 = px + nx * (R * Math.cos(a1) - 0.12) + tx * R * Math.sin(a1), y1 = py + ny * (R * Math.cos(a1) - 0.12) + ty * R * Math.sin(a1);
        B.quad(P(x0, y0, h0 + 0.5), P(x1, y1, h0 + 0.5), P(x1, y1, h1 - 0.55), P(x0, y0, h1 - 0.55), [col, col, ccol, ccol], [0.16, 0.16, 0.05, 0.05]);
      }
      // 台と、頭(層ごとに形を変える: 1層=トスカナ・2層=イオニア・3層=コリント)
      var rot = Math.atan2(ty, tx), cap = ti === 0 ? 0.3 : (ti === 1 ? 0.4 : 0.55), cw = ti === 2 ? R * 2.9 : R * 2.5;
      B.box(px + nx * 0.15, py + ny * 0.15, R * 2.6, R * 1.5, rot, h0, h0 + 0.5, ccol, 0.5, 0.45, true);
      if (ti === 2) B.cyl(px + nx * 0.1, py + ny * 0.1, R * 1.0, R * 1.5, h1 - 0.55 - cap, h1 - 0.55, 6, ccol, 0.25, 0.2, false, rot - Math.PI / 2, rot + Math.PI / 2);
      B.box(px + nx * 0.15, py + ny * 0.15, cw, R * 1.6, rot, h1 - 0.55 - (ti === 2 ? 0.15 : cap), h1 - 0.55, ccol, 0.22, 0.2, false);
      if (ti === 1) { B.box(px + nx * 0.3 + tx * R * 1.15, py + ny * 0.3 + ty * R * 1.15, 0.28, 0.5, rot, h1 - 0.95, h1 - 0.6, ccol, 0.2, 0.2); B.box(px + nx * 0.3 - tx * R * 1.15, py + ny * 0.3 - ty * R * 1.15, 0.28, 0.5, rot, h1 - 0.95, h1 - 0.6, ccol, 0.2, 0.2); }   // うずまき
    }
    // 層の上の梁と、ひさし(だ円にそって ぐるっと)
    function cornice(h, kFrom, kTo, deep) {
      var segs = 3;
      for (var k2 = kFrom; k2 <= kTo; k2++) for (var j = 0; j < segs; j++) {
        var sa = (k2 - 0.5) * Lb + Lb * j / segs, sb = sa + Lb / segs, cl = stoneAt(k2, h), cl2 = mix(cl, [1, 1, 1], 0.08);
        var o1 = tO + 0.25, o2 = tO + (deep || 0.65);
        B.quad(c.pt(o1, sa, h - 1.45), c.pt(o1, sb, h - 1.45), c.pt(o1, sb, h - 0.45), c.pt(o1, sa, h - 0.45), cl2, 0.06);   // 梁の前
        B.quad(c.pt(tO, sa, h - 1.45), c.pt(tO, sb, h - 1.45), c.pt(o1, sb, h - 1.45), c.pt(o1, sa, h - 1.45), cl, 0.12);
        B.quad(c.pt(o1, sa, h - 0.45), c.pt(o1, sb, h - 0.45), c.pt(o2, sb, h - 0.45), c.pt(o2, sa, h - 0.45), mul(cl, 0.85), 0.1);   // ひさしの下
        B.quad(c.pt(o2, sa, h - 0.45), c.pt(o2, sb, h - 0.45), c.pt(o2, sb, h), c.pt(o2, sa, h), cl2, 0.05);
        B.quad(c.pt(o2, sa, h), c.pt(o2, sb, h), c.pt(tO, sb, h), c.pt(tO, sa, h), cl2, 0.03);
      }
    }
    // ---- 外壁(1〜3層のアーチ・4層目の壁)----
    var ATTIC_EMIT = 0.2;
    for (k = 0; k < K; k++) {
      var nt = tiers(k), axial = k % (K / 4) === 0;
      for (var ti = 0; ti < 3; ti++) {
        if (ti < Math.floor(nt)) {
          arch(k, ti, tO, tFi, lv[ti], lv[ti + 1], c.AH[ti] + (axial && ti === 0 ? 0.6 : 0), 0.1, 1.05, true, null);
        } else if (ti === Math.floor(nt) && nt < 3) {
          var rr = mulberry(k * 7 + 3); arch(k, ti, tO, tFi, lv[ti], lv[ti + 1], c.AH[ti], 0.1, 0.9, true, [1.5 + rr() * 6, 1 + rr() * 5]);
          break;
        } else break;
      }
      // 4層目: 窓のある壁と平たい柱
      if (nt >= 3.5) {
        var h0 = lv[3], h1 = lv[4], hTop = nt >= 4 ? h1 : h0 + 3.5 + mulberry(k)() * 2.5, sc = k * Lb, s0 = sc - Lb / 2, s1 = sc + Lb / 2, win = (k % 2 === 0), ww = 0.75, wb = h0 + 3.0, wt = h0 + 5.0;
        [tO, tFi].forEach(function (t) {
          var cl = stoneAt(k, h0 + 4);
          if (win && hTop > wt) {
            B.quad(c.pt(t, s0, h0), c.pt(t, sc - ww, h0), c.pt(t, sc - ww, hTop), c.pt(t, s0, hTop), cl, [0.1, 0.1, 0.02, 0.02]);
            B.quad(c.pt(t, sc + ww, h0), c.pt(t, s1, h0), c.pt(t, s1, hTop), c.pt(t, sc + ww, hTop), cl, [0.1, 0.1, 0.02, 0.02]);
            B.quad(c.pt(t, sc - ww, h0), c.pt(t, sc + ww, h0), c.pt(t, sc + ww, wb), c.pt(t, sc - ww, wb), cl, 0.08);
            B.quad(c.pt(t, sc - ww, wt), c.pt(t, sc + ww, wt), c.pt(t, sc + ww, hTop), c.pt(t, sc - ww, hTop), cl, 0.03);
          } else B.quad(c.pt(t, s0, h0), c.pt(t, s1, h0), c.pt(t, s1, hTop), c.pt(t, s0, hTop), cl, [0.1, 0.1, 0.02, 0.02]);
        });
        if (win && hTop > wt) {   // 窓の中(夜は 中が光る)
          B.quad(c.pt(tO, sc - ww, wb), c.pt(tO, sc + ww, wb), c.pt(tFi, sc + ww, wb), c.pt(tFi, sc - ww, wb), stoneAt(k, wb), 0.6);
          B.quad(c.pt(tO, sc - ww, wt), c.pt(tO, sc + ww, wt), c.pt(tFi, sc + ww, wt), c.pt(tFi, sc - ww, wt), stoneAt(k, wb), 0.6);
          B.quad(c.pt(tO, sc - ww, wb), c.pt(tO, sc - ww, wt), c.pt(tFi, sc - ww, wt), c.pt(tFi, sc - ww, wb), stoneAt(k, wb), 0.6);
          B.quad(c.pt(tO, sc + ww, wb), c.pt(tO, sc + ww, wt), c.pt(tFi, sc + ww, wt), c.pt(tFi, sc + ww, wb), stoneAt(k, wb), 0.6);
        }
        B.quad(c.pt(tO, s0, hTop), c.pt(tO, s1, hTop), c.pt(tFi, s1, hTop), c.pt(tFi, s0, hTop), stoneAt(k, hTop), 0.05);   // 壁の上
        if (nt >= 4) {   // 平たい柱と、上の帆柱の受け(石のでっぱり)
          var thp = c.thAt(s0), rP = c.a0 + tO, qP = c.b0 + tO, ppx = c.cx + rP * Math.cos(thp), ppy = c.cy + qP * Math.sin(thp), nnx = Math.cos(thp) / rP, nny = Math.sin(thp) / qP, nnl = Math.hypot(nnx, nny);
          nnx /= nnl; nny /= nnl;
          B.box(ppx + nnx * 0.12, ppy + nny * 0.12, 0.95, 0.3, Math.atan2(nnx, -nny), h0 + 0.3, h1 - 1.2, stoneAt(k, h0 + 3), 0.1, 0.02, true);
          B.box(ppx + nnx * 0.2, ppy + nny * 0.2, 1.2, 0.45, Math.atan2(nnx, -nny), h1 - 1.2, h1 - 0.9, stoneAt(k, h1), 0.08, 0.06, true);
          var thc = c.thAt(sc), pcx = c.cx + rP * Math.cos(thc), pcy = c.cy + qP * Math.sin(thc);
          B.box(pcx + nnx * 0.3, pcy + nny * 0.3, 0.5, 0.6, Math.atan2(nnx, -nny), h1 - 2.6, h1 - 2.1, stoneAt(k, h1), 0.08, 0.06);
        }
      }
      // 柱
      for (ti = 0; ti < 3; ti++) { if (ti < Math.floor(nt)) column(k * Lb - Lb / 2, ti, lv[ti], lv[ti + 1]); }
    }
    // ひさし(残っている所だけ)
    for (var tt = 1; tt <= 4; tt++) {
      var runStart = null;
      for (k = 0; k <= K; k++) {
        var ok = k < K && (tiers(k) >= tt);
        if (ok && runStart === null) runStart = k;
        if (!ok && runStart !== null) { cornice(lv[tt], runStart, k - 1, tt === 4 ? 0.85 : 0.65); runStart = null; }
      }
    }
    // ---- 回廊の床と天井、内壁(2番目のアーチの輪)----
    for (k = 0; k < K; k++) {
      var nt2 = tiers(k), scc = k * Lb;
      for (var j2 = 0; j2 < 2; j2++) {
        var sa2 = (k - 0.5) * Lb + Lb * j2 / 2, sb2 = sa2 + Lb / 2;
        B.quad(c.pt(tCi, sa2, z + 0.03), c.pt(tCi, sb2, z + 0.03), c.pt(tO + 0.05, sb2, z + 0.03), c.pt(tO + 0.05, sa2, z + 0.03), C(CO['回廊の床']), 0.5);
        for (var fl = 1; fl <= 3; fl++) {
          if (fl > Math.ceil(nt2) && !(fl === 1)) continue;
          var hf = lv[fl], outer = fl > Math.floor(nt2) ? tO : tFi;
          B.quad(c.pt(tCi, sa2, hf - 0.7), c.pt(tCi, sb2, hf - 0.7), c.pt(outer, sb2, hf - 0.7), c.pt(outer, sa2, hf - 0.7), stoneAt(k, hf), 0.75);   // 天井(下から照らす)
          if (fl > Math.floor(nt2)) {   // 崩れた所: 床の上の面と、ふち
            B.quad(c.pt(tCi, sa2, hf), c.pt(tCi, sb2, hf), c.pt(outer, sb2, hf), c.pt(outer, sa2, hf), mix(stoneAt(k, hf), [0.42, 0.5, 0.3], 0.35), 0.05);
            B.quad(c.pt(outer, sa2, hf - 0.7), c.pt(outer, sb2, hf - 0.7), c.pt(outer, sb2, hf), c.pt(outer, sa2, hf), stoneAt(k, hf), 0.2);
          }
        }
      }
      // 内壁: 外がわ(回廊がわ)の面に アーチ。4か所(東西南北)の1階は 本当に通りぬける
      var topT = 3;
      for (var t3 = 0; t3 < topT; t3++) arch(k, t3, tCi, tCi - 0.8, lv[t3], lv[t3 + 1], c.AH[t3] - 0.8, 0.3, 1.1, k % (K / 4) === 0 && t3 === 0, null);
      // 内壁の厚み(アーチの奥から客席がわの面まで)と、客席がわの面
      var hIn = nt2 >= 4 ? lv[4] : lv[3];
      for (j2 = 0; j2 < 2; j2++) {
        var sa3 = (k - 0.5) * Lb + Lb * j2 / 2, sb3 = sa3 + Lb / 2, cl3 = stoneAt(k, 30);
        var upper = lv[topT];
        if (nt2 >= 4) B.quad(c.pt(tCi, sa3, lv[3]), c.pt(tCi, sb3, lv[3]), c.pt(tCi, sb3, hIn), c.pt(tCi, sa3, hIn), cl3, [0.3, 0.3, 0.06, 0.06]);
        B.quad(c.pt(tWi, sa3, c.seatH(c.s1 - 0.01)), c.pt(tWi, sb3, c.seatH(c.s1 - 0.01)), c.pt(tWi, sb3, hIn), c.pt(tWi, sa3, hIn), cl3, [0.15, 0.15, 0.05, 0.05]);
        B.quad(c.pt(tWi, sa3, hIn), c.pt(tWi, sb3, hIn), c.pt(nt2 >= 4 ? tO : tCi, sb3, hIn), c.pt(nt2 >= 4 ? tO : tCi, sa3, hIn), cl3, 0.04);   // てっぺんの通路
      }
      // 客席の上の出入り口(暗い四角)
      var sm = scc, hb0 = c.seatH(c.s1 - 0.01);
      B.quad(c.pt(tWi - 0.02, sm - 1.0, hb0), c.pt(tWi - 0.02, sm + 1.0, hb0), c.pt(tWi - 0.02, sm + 1.0, hb0 + 2.6), c.pt(tWi - 0.02, sm - 1.0, hb0 + 2.6), [0.08, 0.07, 0.06], 0.7);
    }
    // ---- れんがの支え(崩れた所の両はし)----
    [rf - 1.5, rt + 1.5].forEach(function (kk, side) {
      var s = kk * Lb, dir = side === 0 ? 1 : -1, len = 7.5, hTop = lv[3] - 1;
      var a = c.pt(tO + 0.2, s, z), b = c.pt(tO + 0.2, s + dir * len, z), cc = c.pt(tO + 0.2, s, hTop), a2 = c.pt(tCi, s, z), b2 = c.pt(tCi, s + dir * len, z), c2 = c.pt(tCi, s, hTop);
      B.tri(a, b, cc, BRICK, BRICK, BRICK, 0.4, 0.4, 0.1); B.tri(a2, b2, c2, BRICK, BRICK, BRICK, 0.4, 0.4, 0.1);
      B.quad(b, b2, c2, cc, mul(BRICK, 0.9), [0.4, 0.4, 0.1, 0.1]);
    });
    // ---- 客席 ----
    var SC = C(CO['客席']), SR = C(CO['客席の段']), AI = C(CO['通路']), nAisle = A['客席']['通路数'] || A['客席']['通路の数'] || 12;
    var M = 144;
    for (var row = 0; row < c.rows; row++) {
      var t0 = c.s0 + row * c.sd, t1 = t0 + c.sd, hR = c.sz0 + row * c.sh, hPrev = row === 0 ? z + c.pod : hR - c.sh;
      var ths = []; for (var m = 0; m < M; m++) ths.push(c.thAt(m * c.L / M));
      // 北と南の階段の口: 穴のふちの角度を足す
      var Am = c.a0 + t0;
      [c.sw, -c.sw].forEach(function (xx) { var q = Math.acos(clamp(xx / Am, -1, 1)); ths.push(q, TAU - q); });
      ths.sort(function (p, q) { return p - q; });
      var open = t0 >= c.oA - 0.01 && t1 <= c.oB + 0.01;
      for (m = 0; m < ths.length; m++) {
        var th0 = ths[m], th1 = m + 1 < ths.length ? ths[m + 1] : ths[0] + TAU, thm = (th0 + th1) / 2;
        if (th1 - th0 < 1e-5) continue;
        var xm = (c.a0 + t0) * Math.cos(thm), ym = (c.b0 + t0) * Math.sin(thm);
        if (open && Math.abs(xm) < c.sw && Math.abs(ym) > 10) continue;   // 階段の口(穴)
        var sm2 = c.sAt(thm), aisle = Math.abs(sm2 / (c.L / nAisle) - Math.round(sm2 / (c.L / nAisle))) * (c.L / nAisle) < 0.9;
        var band = Math.floor(row / 15) % 2 ? 0.93 : 1.0, sect = Math.floor(sm2 / (c.L / nAisle)) % 2 ? 0.96 : 1.0, cc2 = aisle ? AI : mul(SC, band * sect * (0.96 + 0.04 * Math.sin(m * 1.7 + row)));
        Bs.quad(c.ptTh(t0, th0, hR), c.ptTh(t0, th1, hR), c.ptTh(t1, th1, hR), c.ptTh(t1, th0, hR), cc2, 0.03);
        Bs.quad(c.ptTh(t0, th0, hPrev), c.ptTh(t0, th1, hPrev), c.ptTh(t0, th1, hR), c.ptTh(t0, th0, hR), aisle ? mul(AI, 0.9) : SR, 0.05);
      }
    }
    // ---- 舞台のまわりの壁(大理石と赤い帯)と手すり ----
    var Mp = 144;
    for (var mp = 0; mp < Mp; mp++) {
      var tha = c.thAt(mp * c.L / Mp), thb = c.thAt((mp + 1) * c.L / Mp), thm2 = (tha + thb) / 2, xm2 = c.a0 * Math.cos(thm2), ym2 = c.b0 * Math.sin(thm2);
      var gate = Math.abs(ym2) < c.tw && Math.abs(xm2) > 10, hB = gate ? z + 3.8 : z;
      Bs.quad(c.ptTh(0, tha, hB), c.ptTh(0, thb, hB), c.ptTh(0, thb, z + c.pod - 0.7), c.ptTh(0, tha, z + c.pod - 0.7), MARBLE, [0.6, 0.6, 0.3, 0.3]);
      Bs.quad(c.ptTh(0, tha, z + c.pod - 0.7), c.ptTh(0, thb, z + c.pod - 0.7), c.ptTh(0, thb, z + c.pod - 0.3), c.ptTh(0, tha, z + c.pod - 0.3), RED, 0.3);
      Bs.quad(c.ptTh(0, tha, z + c.pod - 0.3), c.ptTh(0, thb, z + c.pod - 0.3), c.ptTh(0, thb, z + c.pod + 1.1), c.ptTh(0, tha, z + c.pod + 1.1), MARBLE, 0.25);
      Bs.quad(c.ptTh(0, tha, z + c.pod + 1.1), c.ptTh(0, thb, z + c.pod + 1.1), c.ptTh(0.4, thb, z + c.pod + 1.1), c.ptTh(0.4, tha, z + c.pod + 1.1), MARBLE, 0.2);
      Bs.quad(c.ptTh(0.4, tha, z + c.pod), c.ptTh(0.4, thb, z + c.pod), c.ptTh(0.4, thb, z + c.pod + 1.1), c.ptTh(0.4, tha, z + c.pod + 1.1), MARBLE, 0.15);
      Bs.quad(c.ptTh(0.4, tha, z + c.pod), c.ptTh(0.4, thb, z + c.pod), c.ptTh(c.s0, thb, z + c.pod), c.ptTh(c.s0, tha, z + c.pod), mul(SC, 0.96), 0.15);   // 舞台のまわりの通路
    }
    // 舞台の砂の床
    var SAND = C(CO['舞台の砂']);
    for (mp = 0; mp < 72; mp++) {
      var u0 = TAU * mp / 72, u1 = TAU * (mp + 1) / 72;
      Bs.tri(P(c.cx, c.cy, z + 0.08), c.ptTh(0.01, u0, z + 0.08), c.ptTh(0.01, u1, z + 0.08), SAND, SAND, SAND, 0.3, 0.3, 0.3);
    }
    // ---- 東西のトンネル ----
    [1, -1].forEach(function (sx) {
      var x0 = c.cx + sx * c.a0, x1 = c.cx + sx * (c.a0 + tCi), y0 = c.cy - c.tw, y1 = c.cy + c.tw, hw = z + 3, hc = z + 3.8;
      var dc = mul(STONE[1], 0.8);
      B.quad(P(x0, y0, z), P(x1, y0, z), P(x1, y0, hw), P(x0, y0, hw), dc, [0.9, 0.9, 0.5, 0.5]);
      B.quad(P(x0, y1, z), P(x1, y1, z), P(x1, y1, hw), P(x0, y1, hw), dc, [0.9, 0.9, 0.5, 0.5]);
      B.quad(P(x0, y0, hw), P(x1, y0, hw), P(x1, c.cy, hc), P(x0, c.cy, hc), mul(dc, 0.9), 0.45);
      B.quad(P(x0, y1, hw), P(x1, y1, hw), P(x1, c.cy, hc), P(x0, c.cy, hc), mul(dc, 0.9), 0.45);
      B.quad(P(x0, y0, z + 0.04), P(x1, y0, z + 0.04), P(x1, y1, z + 0.04), P(x0, y1, z + 0.04), C(CO['回廊の床']), 0.6);
      // 門の上の飾り(入口の番号のかわりに 三角の屋根)
      var gx = c.cx + sx * (tO + c.a0 + 0.3), top = lv[1] - 0.2;
      B.quad(P(gx, c.cy - 4.2, top - 1.6), P(gx, c.cy + 4.2, top - 1.6), P(gx, c.cy + 4.2, top - 0.6), P(gx, c.cy - 4.2, top - 0.6), MARBLE, 0.4);
    });
    // 北と南の門の三角屋根
    [1, -1].forEach(function (sy) {
      var gy = c.cy + sy * (c.b0 + tO + 0.3), top = lv[1] - 0.2;
      B.quad(P(c.cx - 4.2, gy, top - 1.6), P(c.cx + 4.2, gy, top - 1.6), P(c.cx + 4.2, gy, top - 0.6), P(c.cx - 4.2, gy, top - 0.6), MARBLE, 0.4);
    });
    // ---- 北と南の階段(回廊 → 客席)----
    [1, -1].forEach(function (sy) {
      var nStep = 0, tEnd = c.oA, dc = mul(STONE[2], 0.85);
      function Y(t) { return c.cy + sy * (c.b0 + t); }   // 軸の上では だ円の t はそのまま y になる
      for (var t4 = tCi; t4 > tEnd + 0.001; t4 -= c.st) {
        var ta = Math.max(tEnd, t4 - c.st), hh = c.stairH((ta + t4) / 2), hp = c.stairH(t4 + 0.01);
        if (t4 >= tCi - 0.01) hp = z;
        B.quad(P(c.cx - c.sw, Y(t4), hh), P(c.cx + c.sw, Y(t4), hh), P(c.cx + c.sw, Y(ta), hh), P(c.cx - c.sw, Y(ta), hh), mul(SC, 0.92), 0.55);   // 踏み面
        B.quad(P(c.cx - c.sw, Y(t4), hp), P(c.cx + c.sw, Y(t4), hp), P(c.cx + c.sw, Y(t4), hh), P(c.cx - c.sw, Y(t4), hh), SR, 0.65);           // けこみ
        var ceil = ta > c.oB ? hh + 3.4 : c.seatH(ta);
        if (ta >= c.oB - 0.01) B.quad(P(c.cx - c.sw, Y(t4), hh + 3.4), P(c.cx + c.sw, Y(t4), hh + 3.4), P(c.cx + c.sw, Y(ta), hh + 3.4), P(c.cx - c.sw, Y(ta), hh + 3.4), dc, 0.35);   // 天井
        [-1, 1].forEach(function (sx) {
          var wx = c.cx + sx * c.sw, topA = ta >= c.oB - 0.01 ? hh + 3.4 : c.seatH(ta) + 0.25;
          B.quad(P(wx, Y(t4), hp - 0.3), P(wx, Y(ta), hp - 0.3), P(wx, Y(ta), topA), P(wx, Y(t4), topA), dc, [0.75, 0.75, 0.3, 0.3]);
        });
        nStep++;
      }
      // 口の奥の壁(天井から客席まで)
      var hO = c.stairH(c.oB) + 3.4, hS = c.seatH(c.oB + 0.01);
      B.quad(P(c.cx - c.sw, Y(c.oB), hO), P(c.cx + c.sw, Y(c.oB), hO), P(c.cx + c.sw, Y(c.oB), hS), P(c.cx - c.sw, Y(c.oB), hS), dc, 0.3);
    });
    // ---- 4つの門の上: 赤い旗(金のふち)と、クリスマスの飾り ----
    var dec = new Bld(), BAN = C('#a3201c'), GOLDC = C('#d9a640'), GRN = C('#1d5a2e');
    for (var q4 = 0; q4 < 4; q4++) {
      var kq = q4 * K / 4;
      [-1, 1].forEach(function (sd) {
        var sb4 = (kq + sd * 0.5) * Lb, h0b = lv[2] - 0.6, h1b = lv[3] - 1.6, o = tO + 0.7, w4 = 0.75;
        dec.quad(c.pt(o, sb4 - w4, h0b + 0.8), c.pt(o, sb4 + w4, h0b + 0.8), c.pt(o, sb4 + w4, h1b), c.pt(o, sb4 - w4, h1b), BAN, [0.6, 0.6, 0.3, 0.3]);
        dec.quad(c.pt(o, sb4 - w4, h0b + 0.8), c.pt(o, sb4, h0b), c.pt(o, sb4, h0b + 0.4), c.pt(o, sb4 - w4, h0b + 1.2), BAN, 0.6);
        dec.quad(c.pt(o, sb4, h0b), c.pt(o, sb4 + w4, h0b + 0.8), c.pt(o, sb4 + w4, h0b + 1.2), c.pt(o, sb4, h0b + 0.4), BAN, 0.6);
        dec.quad(c.pt(o + 0.02, sb4 - w4, h1b - 0.35), c.pt(o + 0.02, sb4 + w4, h1b - 0.35), c.pt(o + 0.02, sb4 + w4, h1b), c.pt(o + 0.02, sb4 - w4, h1b), GOLDC, 0.5);
        dec.quad(c.pt(o + 0.02, sb4 - 0.12, h1b - 3.4), c.pt(o + 0.02, sb4 + 0.12, h1b - 3.4), c.pt(o + 0.02, sb4 + 0.12, h1b - 1.0), c.pt(o + 0.02, sb4 - 0.12, h1b - 1.0), GOLDC, 0.5);
      });
      if (c.xmas) {   // 門のアーチにそって 緑の飾りと赤いリボン
        var w5 = Lb * E, hs5 = lv[0] + c.AH[0] + 0.6 - w5, sc5 = kq * Lb;
        for (var i5 = 0; i5 < 12; i5++) {
          var f0 = Math.PI - Math.PI * i5 / 12, f1 = Math.PI - Math.PI * (i5 + 1) / 12, rr0 = w5 + 0.45, rr1 = w5 + 0.45;
          var A5 = c.pt(tO + 0.35, sc5 + rr0 * Math.cos(f0), hs5 + rr0 * Math.sin(f0)), B5 = c.pt(tO + 0.35, sc5 + rr1 * Math.cos(f1), hs5 + rr1 * Math.sin(f1));
          var C5 = c.pt(tO + 0.35, sc5 + (w5 - 0.1) * Math.cos(f1), hs5 + (w5 - 0.1) * Math.sin(f1)), D5 = c.pt(tO + 0.35, sc5 + (w5 - 0.1) * Math.cos(f0), hs5 + (w5 - 0.1) * Math.sin(f0));
          dec.quad(A5, B5, C5, D5, i5 === 6 ? C('#c8302c') : GRN, 0.4);
        }
        var rb = c.pt(tO + 0.45, sc5, hs5 + w5 + 0.2);
        dec.box(rb[0], -rb[2], 1.1, 0.2, q4 % 2 ? 0 : Math.PI / 2, rb[1] - 0.5, rb[1] + 0.5, C('#c8302c'), 0.6, 0.6);
      }
    }
    dec.mesh(stoneMat('arDec', A['夜の灯り'], 1.0, null), false);
    var meshA = B.mesh(mat), meshS = Bs.mesh(mat);
    S.arTri = B.count() + Bs.count();
    if (c.fuyu) buildXmas();
    // 中に入ったら ひとこと
    var inside = false;
    TICKS.push(function () {
      var p = H.getPos(); if (!p || p.view !== 'walk') return;
      var r = Math.hypot((p.x - c.cx) / (c.a0 + tO), (p.y - c.cy) / (c.b0 + tO)), now = r < 0.98;
      if (now && !inside) H.hint(c.xmas ? '🏛 円形劇場 ・ 冬のスケートリンクと 大きなツリー' : c.fuyu ? '🏛 円形劇場 ・ 冬のスケートリンクと 光の天蓋' : '🏛 円形劇場(コロッセオ風)');
      inside = now;
    });
  }

  // ---------- 円形劇場のクリスマス: スケートリンク・ツリー・光の天蓋 ----------
  function buildXmas() {
    var c = S.ar, X = D['クリスマス'], RK = X['リンク'], TR = X['ツリー'], EL = X['電球'], z = c.z, rnd = mulberry(77);
    var Ra = RK['外の半径'][0], Rb = RK['外の半径'][1], Ri = RK['島の半径'];
    // 氷(青白く光る)
    var ice = new Bld(), IC = C(RK['氷の色']);
    for (var i = 0; i < 96; i++) {
      var a0 = TAU * i / 96, a1 = TAU * (i + 1) / 96;
      ice.quad(P(c.cx + Ri * Math.cos(a0), c.cy + Ri * Math.sin(a0), z + 0.14), P(c.cx + Ra * Math.cos(a0), c.cy + Rb * Math.sin(a0), z + 0.14),
        P(c.cx + Ra * Math.cos(a1), c.cy + Rb * Math.sin(a1), z + 0.14), P(c.cx + Ri * Math.cos(a1), c.cy + Ri * Math.sin(a1), z + 0.14), mix(IC, [1, 1, 1], 0.2 * Math.sin(i * 0.7) * Math.sin(i * 0.7)), 1);
    }
    var iceM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 120, specular: 0x9fb8c8, emissive: new THREE.Color(RK['氷の光']), emissiveMap: MATS.ramp, emissiveIntensity: 0 });
    H.glow(iceM, 0.55); iceM.userData.always = 0.05;
    var im = ice.mesh(iceM, false); im.castShadow = false;
    // リンクの板(白と赤)・島の雪とプレゼント
    var bd = new Bld(), WB = C(RK['板の色']), RT = C(RK['板の上']);
    for (i = 0; i < 120; i++) {
      var b0 = TAU * i / 120, b1 = TAU * (i + 1) / 120, bm = (b0 + b1) / 2;
      if (Math.abs(Math.sin(bm)) < 0.05 || Math.abs(Math.cos(bm)) < 0.03) continue;   // 4か所の出入り口
      var p0 = [c.cx + Ra * Math.cos(b0), c.cy + Rb * Math.sin(b0)], p1 = [c.cx + Ra * Math.cos(b1), c.cy + Rb * Math.sin(b1)];
      bd.quad(P(p0[0], p0[1], z), P(p1[0], p1[1], z), P(p1[0], p1[1], z + 0.95), P(p0[0], p0[1], z + 0.95), WB, 0.4);
      bd.quad(P(p0[0], p0[1], z + 0.95), P(p1[0], p1[1], z + 0.95), P(p1[0], p1[1], z + 1.1), P(p0[0], p0[1], z + 1.1), RT, 0.3);
    }
    bd.cyl(c.cx, c.cy, Ri, Ri, z, z + 0.6, 32, WB, 0.3, 0.3, true);   // 島(雪)
    var GC = X['プレゼント'].map(C);
    if (c.xmas) for (i = 0; i < 16; i++) {
      var ga = TAU * i / 16 + rnd() * 0.2, gr = 3.6 + rnd() * 2.6, gs = 0.7 + rnd() * 0.7;
      bd.box(c.cx + gr * Math.cos(ga), c.cy + gr * Math.sin(ga), gs, gs, rnd() * 3, z + 0.6, z + 0.6 + gs * 0.9, GC[i % GC.length], 0.5, 0.5);
    }
    bd.mesh(stoneMat('xmasBd', '#ffd9a0', 0.6, null));
    // ツリー: 段の円すい(ぎざぎざの枝先)
    var tr = new Bld(), TH = TR['高さ'], R0 = TR['下の半径'], NL = TR['段'], G1 = C(TR['緑']), G2 = C(TR['緑2']), base = z + 0.6;
    if (c.xmas) tr.cyl(c.cx, c.cy, 0.9, 0.7, base, base + 2.2, 8, C('#4a3020'), 0, 0);
    else tr.cyl(c.cx, c.cy, 0.55, 0.3, base, base + TH - 2, 10, C('#e9dfc8'), 0.25, 0.15);   // 年末・お正月: ツリーのかわりに 光の柱(天蓋の ひもを 支える)
    for (var l = 0; l < (c.xmas ? NL : 0); l++) {
      var f0 = l / NL, hb = base + 1.6 + (TH - 3) * f0 * 0.92, ht = hb + (TH - 3) / NL * 1.9, rb = R0 * (1 - f0 * 0.86), seg = 18;
      for (var s = 0; s < seg; s++) {
        var q0 = TAU * s / seg + l * 0.4, q1 = TAU * (s + 1) / seg + l * 0.4, qm = (q0 + q1) / 2, rr = rb * 1.12;
        var A0 = P(c.cx + rb * Math.cos(q0), c.cy + rb * Math.sin(q0), hb + 0.3), Am = P(c.cx + rr * Math.cos(qm), c.cy + rr * Math.sin(qm), hb - 0.25), A1 = P(c.cx + rb * Math.cos(q1), c.cy + rb * Math.sin(q1), hb + 0.3), T = P(c.cx, c.cy, ht);
        var cl = s % 2 ? G1 : G2, tip = mix(cl, [0.92, 0.95, 1], 0.22);   // 枝先に 少し雪
        tr.tri(A0, Am, T, cl, tip, mul(cl, 0.8), 0.15, 0.1, 0.05);
        tr.tri(Am, A1, T, tip, cl, mul(cl, 0.8), 0.1, 0.15, 0.05);
      }
    }
    var trM = stoneMat('xmasTr', '#ffcf86', 0.12, null);
    tr.mesh(trM);
    // 星(金色・昼も少し光る)
    var st = new Bld(), SC2 = C(TR['星の色']), sh = base + TH + 0.6, sp = [];
    for (i = 0; i < 10; i++) { var ra = i % 2 ? 0.75 : 1.8, an = Math.PI / 2 + TAU * i / 10; sp.push([ra * Math.cos(an), ra * Math.sin(an)]); }
    [0.35, -0.35].forEach(function (d) { for (var k = 0; k < 10; k++) { var p = sp[k], q = sp[(k + 1) % 10]; st.tri(P(c.cx, c.cy - d, sh), P(c.cx + p[0], c.cy, sh + p[1]), P(c.cx + q[0], c.cy, sh + q[1]), SC2, SC2, SC2, 1, 1, 1); } });
    for (i = 0; i < 10; i++) { var p2 = sp[i], q2 = sp[(i + 1) % 10]; st.quad(P(c.cx + p2[0], c.cy, sh + p2[1]), P(c.cx + q2[0], c.cy, sh + q2[1]), P(c.cx, c.cy + 0.35, sh), P(c.cx, c.cy - 0.35, sh), SC2, 1); }
    var stM = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color('#ffc040'), emissiveMap: MATS.ramp, emissiveIntensity: 0, side: THREE.DoubleSide });
    H.glow(stM, 2.2); stM.userData.always = 0.45;
    if (c.xmas) st.mesh(stM, false);
    // 飾り玉
    var ON = c.xmas ? TR['飾り玉の数'] : 0, OC = TR['飾り玉の色'].map(function (h) { return new THREE.Color(h); });
    var orn = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(0.42, 1), new THREE.MeshPhongMaterial({ shininess: 90, specular: 0xffffff }), ON), mm = new THREE.Matrix4();
    for (i = 0; i < ON; i++) {
      var f = Math.pow(rnd(), 0.8), hh = base + 2.2 + (TH - 4.5) * f, rad2 = R0 * (1 - (hh - base - 1.6) / (TH - 1.2) * 0.98) * 0.92 + 0.2, aa = rnd() * TAU, sc = 0.7 + rnd() * 0.6;
      mm.makeScale(sc, sc, sc); mm.setPosition(c.cx + rad2 * Math.cos(aa), hh, -(c.cy + rad2 * Math.sin(aa))); orn.setMatrixAt(i, mm); orn.setColorAt(i, OC[i % OC.length]);
    }
    orn.castShadow = true; orn.userData.meisho = true; if (ON) H.scene.add(orn); TRI += ON * 80;
    // 電球: ツリーのらせん・光の天蓋(ツリーの上から 舞台のまわりの手すりへ)・手すりの光
    var bl = new Bulbs(), EC = (c.xmas ? EL['色'] : OBRA_KOYOMI.is('oshougatsu') ? ['#ff5a4a', '#fff4e6', '#ffd27a', '#fff4e6'] : ['#ffd27a', '#fff4e6', '#ffe2a8', '#fff0d0']).map(C), warm = C('#ffd9a0');
    var NB = EL['ツリーの電球'];
    for (i = 0; i < NB; i++) {
      var ff = i / NB, h2 = base + 1.8 + (TH - 2.5) * ff, r2 = R0 * (1 - (h2 - base - 1.6) / (TH - 1.2) * 0.98) + 0.25, a2 = ff * TAU * 11 + rnd() * 0.3;
      if (!c.xmas) { r2 = 0.75 + 0.35 * Math.sin(ff * TAU * 3); if (h2 > base + TH - 2) continue; }
      bl.add(c.cx + r2 * Math.cos(a2), c.cy + r2 * Math.sin(a2), h2, EC[Math.floor(rnd() * EC.length)], 0.17, rnd);
    }
    var NS = EL['光の天蓋の本数'], topH = base + TH - 3.5;
    for (i = 0; i < NS; i++) {
      var an2 = TAU * i / NS, ex = c.cx + (c.a0 + 0.2) * Math.cos(an2), ey = c.cy + (c.b0 + 0.2) * Math.sin(an2), eh = z + c.pod + 1.2, sx = c.cx + 1.2 * Math.cos(an2), sy = c.cy + 1.2 * Math.sin(an2);
      var L = Math.hypot(ex - sx, ey - sy), nb = Math.round(L / 1.4), cl2 = i % 2 ? warm : EC[(i >> 1) % EC.length];
      for (var k2 = 0; k2 <= nb; k2++) { var t = k2 / nb, sag = Math.sin(t * Math.PI) * 2.8; bl.add(lerp(sx, ex, t), lerp(sy, ey, t), lerp(topH, eh, t) - sag, cl2, 0.2, rnd); }
    }
    for (i = 0; i < 520; i++) { var a3 = TAU * i / 520; bl.add(c.cx + (c.a0 + 0.2) * Math.cos(a3), c.cy + (c.b0 + 0.2) * Math.sin(a3), z + c.pod + 1.25, i % 6 === 0 && !(c.fuyu && !c.xmas && !OBRA_KOYOMI.is('oshougatsu')) ? C('#ff6b6b') : warm, 0.18, rnd); }
    for (i = 0; i < 240; i++) { var a4 = TAU * i / 240; bl.add(c.cx + Ra * Math.cos(a4), c.cy + Rb * Math.sin(a4), z + 1.2, i % 2 ? C('#9fdcff') : C('#ffffff'), 0.14, rnd); }
    bl.points();
  }

  // ================= ② 神殿 =================
  function buildTemple() {
    var t = S.te, T = D['神殿'], CO = T['色'], rnd = mulberry(4401);
    var MB = C(CO['大理石']), MB2 = C(CO['大理石2']), OLD = C(CO['古び']), ROOF = C(CO['屋根']), BASE = C(CO['台の石']);
    var B = new Bld(), mat = stoneMat('te', T['夜の灯り'], 0.6, marbleTex());
    var PB = C('#2c4f8e'), PR = C('#a3302a'), PG = C('#d9a640');   // 青・赤・金(飾りの色。昔のギリシャ神殿は色がぬってあった)
    function W(u, v, h) { var p = t.w(u, v); return P(p[0], p[1], h); }
    function rect(u0, u1, v0, v1, h0, h1, col, e0, e1, noBottom) { var cu = (u0 + u1) / 2, cv = (v0 + v1) / 2, p = t.w(cu, cv); B.box(p[0], p[1], u1 - u0, v1 - v0, t.a, h0, h1, col, e0, e1, noBottom); }
    var st = t.st, n = st['数'], sh = st['高さ'], sd = st['奥行き'], ou = t.hu + n * sd, ov = t.hv + n * sd;
    // 台(まわりは石垣。地面の低い所まで下ろす)
    var lowZ = 999; for (var a = -1; a <= 1; a += 0.5) for (var b = -1; b <= 1; b += 0.5) { var p = t.w(a * (ou + t.rim), b * (ov + t.rim)); lowZ = Math.min(lowZ, hT(p[0], p[1])); }
    rect(-(ou + t.rim), ou + t.rim, -(ov + t.rim), ov + t.rim, lowZ - 1.5, t.z, BASE, 0.5, 0.25, true);
    // 3段
    for (var i = 0; i < n; i++) { var d = (n - i) * sd; rect(-(t.hu + d), t.hu + d, -(t.hv + d), t.hv + d, t.z + i * sh, t.z + (i + 1) * sh, i === n - 1 ? MB : mix(MB, OLD, 0.4), 0.55, 0.45, true); }
    // 正面の大階段
    var S2 = t.stair, sw = S2['幅'] / 2, run = S2['一段'][0], rise = S2['一段'][1], u0 = ou + t.rim;
    for (var k = 1; k * rise < 8; k++) {
      var hh = t.z - k * rise, ua = u0 + (k - 1) * run, ub = u0 + k * run, pc = t.w((ua + ub) / 2, 0);
      if (hh + rise < hT(pc[0], pc[1]) - 0.3) break;
      rect(ua, ub, -sw, sw, hh - 1.2, hh + rise, mix(BASE, MB, 0.5), 0.5, 0.45, true);
    }
    // 柱(16角の みぞのある柱・先細り)
    var R0 = t.cd / 2, R1 = R0 * 0.8, base = t.top;
    t.cols.forEach(function (cc, idx) {
      var p = t.w(cc[0], cc[1]), hTop = base + cc[2], full = cc[2] >= t.ch - 0.01, seg = 16, col = idx % 3 ? MB : MB2;
      for (var s = 0; s < seg; s++) {
        var q0 = TAU * s / seg, q1 = TAU * (s + 1) / seg, rr0 = R0 * (s % 2 ? 0.94 : 1), rr1 = R0 * ((s + 1) % 2 ? 0.94 : 1);
        var rt0 = full ? R1 : lerp(R0, R1, cc[2] / t.ch);
        B.quad(P(p[0] + rr0 * Math.cos(q0), p[1] + rr0 * Math.sin(q0), base), P(p[0] + rr1 * Math.cos(q1), p[1] + rr1 * Math.sin(q1), base),
          P(p[0] + rt0 * (rr1 / R0) * Math.cos(q1), p[1] + rt0 * (rr1 / R0) * Math.sin(q1), hTop), P(p[0] + rt0 * (rr0 / R0) * Math.cos(q0), p[1] + rt0 * (rr0 / R0) * Math.sin(q0), hTop), [col, col, mix(col, OLD, 0.15), mix(col, OLD, 0.15)], [0.9, 0.9, 0.18, 0.18]);
      }
      if (full) {   // 頭(まんじゅう形+四角い板)
        B.cyl(p[0], p[1], R1, R1 * 1.45, hTop, hTop + 0.45, 12, MB, 0.35, 0.3, false);
        B.box(p[0], p[1], t.cd * 1.3, t.cd * 1.3, t.a, hTop + 0.45, hTop + 0.8, MB, 0.3, 0.28);
      } else {      // 折れた所(ぎざぎざの上の面)
        B.cyl(p[0], p[1], R1, R1 * 0.2, hTop, hTop + 0.35, 8, OLD, 0.2, 0.15, false);
      }
    });
    var hA = base + t.ch + 0.8, EH = T['梁の高さ'], hF = hA + EH[0], hC = hF + EH[1], hR = hC + EH[2], RH = T['屋根の高さ'], keep = T['屋根の残り(正面から)'];
    var uCut = t.hu - 2 * t.hu * keep;   // ここより後ろ(西)は 屋根が落ちた
    var eu = t.hu - 0.15, ev = t.hv - 0.15;
    // 梁(正面と両わき。後ろの左の角は 柱が折れたので 梁もない)
    var uL = -eu + t.sp * 3.2;   // 左(北)がわは ここから前だけ残る
    function beam(ua, ub, va, vb) {
      rect(ua, ub, va, vb, hA, hF, MB, 0.4, 0.3);
      rect(ua, ub, va, vb, hF, hC, MB2, 0.3, 0.25);
      rect(ua - 0.35, ub + 0.35, va - 0.35, vb + 0.35, hC, hR, MB, 0.25, 0.2);
      rect(ua - 0.05, ub + 0.05, va - 0.05, vb + 0.05, hF - 0.22, hF, PR, 0.3, 0.3);
    }
    beam(eu - 1.4, eu, -ev, ev);                    // 正面
    beam(-eu, eu - 1.4, -ev, -ev + 1.4);           // 右(南)がわ: 全部
    beam(uL, eu - 1.4, ev - 1.4, ev);              // 左(北)がわ: 前だけ
    beam(-eu, -eu + 1.4, -ev, -ev + t.sp * 2.1);    // 後ろ: 右の角だけ少し
    // 帯の飾り(トリグリフ: 黒っぽい縦の板)
    for (var tu = -eu + 0.6; tu < eu; tu += t.sp / 2) {
      [-ev - 0.02, ev + 0.02].forEach(function (vv, si) { if (si === 1 && tu < uL) return; var p = t.w(tu, vv); B.box(p[0], p[1], 0.6, 0.08, t.a, hF + 0.05, hC - 0.05, PB, 0.25, 0.2); });
    }
    for (var tv = -ev + 0.6; tv < ev; tv += t.sp / 2) { var pq = t.w(eu + 0.02, tv); B.box(pq[0], pq[1], 0.08, 0.6, t.a, hF + 0.05, hC - 0.05, PB, 0.25, 0.2); }
    // 三角の屋根(正面だけ残る)と、屋根の面
    var front = eu + 0.35, apex = hR + RH;
    var pw = ev + 0.35, inW = pw - 1.3, inB = hR + 0.5, inA = apex - 0.62;
    B.quad(W(front, -pw, hR), W(front, pw, hR), W(front, inW, inB), W(front, -inW, inB), MB, 0.3);           // 三角のふち(下)
    B.quad(W(front, -pw, hR), W(front, -inW, inB), W(front, 0, inA), W(front, 0, apex), MB, [0.3, 0.3, 0.15, 0.12]);   // 三角のふち(左)
    B.quad(W(front, pw, hR), W(front, inW, inB), W(front, 0, inA), W(front, 0, apex), MB, [0.3, 0.3, 0.15, 0.12]);    // 三角のふち(右)
    B.quad(W(front, -inW, inB), W(front, inW, inB), W(front - 0.6, inW, inB), W(front - 0.6, -inW, inB), MB2, 0.3);     // ふちの厚み
    [-1, 1].forEach(function (sv) { B.quad(W(front, sv * inW, inB), W(front, 0, inA), W(front - 0.6, 0, inA), W(front - 0.6, sv * inW, inB), MB2, 0.2); });
    B.tri(W(front - 0.6, -inW, inB), W(front - 0.6, inW, inB), W(front - 0.6, 0, inA), PB, PB, PB, 0.3, 0.3, 0.12);   // 三角の中は青
    B.quad(W(front - 0.55, -ev, hR - 0.25), W(front - 0.55, ev, hR - 0.25), W(front - 0.55, ev, hR - 0.05), W(front - 0.55, -ev, hR - 0.05), PR, 0.2);
    [-0.62, -0.31, 0, 0.31, 0.62].forEach(function (f) { var hh2 = (1 - Math.abs(f)) * (inA - inB - 0.5) + 0.3, pv = t.w(front - 0.45, f * inW); B.box(pv[0], pv[1], 0.25, 0.75, t.a, inB, inB + hh2, PG, 0.5, 0.5); B.box(pv[0], pv[1], 0.3, 0.35, t.a, inB + hh2, inB + hh2 + 0.35, PG, 0.5, 0.5); });   // 三角の中の金の像
    [-1, 1].forEach(function (sv) {
      B.quad(W(front, sv * (ev + 0.6), hR - 0.05), W(uCut, sv * (ev + 0.6), hR - 0.05), W(uCut, 0, apex), W(front, 0, apex), ROOF, 0.1);
      // 屋根の切れ目(落ちた所の断面)
      B.quad(W(uCut, sv * (ev + 0.6), hR - 0.05), W(uCut, sv * (ev + 0.6), hR - 0.6), W(uCut, 0, apex - 0.55), W(uCut, 0, apex), OLD, 0.1);
      // 屋根のふちの飾り(三角屋根の ふち)
      B.quad(W(front + 0.05, sv * (ev + 0.6), hR - 0.05), W(front + 0.05, 0, apex), W(front + 0.05, 0, apex + 0.3), W(front + 0.05, sv * (ev + 0.6), hR + 0.25), MB, 0.2);
    });
    // 屋根のてっぺんと角の飾り
    var pa = t.w(front, 0); B.box(pa[0], pa[1], 0.5, 1.6, t.a, apex, apex + 1.4, PG, 0.3, 0.3);
    [-1, 1].forEach(function (sv) { var pp = t.w(front, sv * (ev + 0.4)); B.box(pp[0], pp[1], 0.5, 0.8, t.a, hR, hR + 1.0, PG, 0.3, 0.3); });
    // 屋根の下の木の梁が 落ちた所に少し見える
    for (var bu = uCut - 1.2; bu > -eu + 2; bu -= 2.6) { if (bu < uCut - 6) break; rect(bu - 0.18, bu + 0.18, -ev + 0.5, ev - 0.5, hR - 0.4, hR - 0.05, C('#6b4a32'), 0.1, 0.1); }
    // 内の部屋(石の壁。後ろは崩れて低い)
    var ce = t.cel, hw = ce['幅'] / 2, cu0 = ce['後ろ'], cu1 = ce['前'], wallTop = hA, dw = ce['戸の幅'] / 2, dh = ce['戸の高さ'];
    rect(cu1 - 0.45, cu1 + 0.45, -hw - 0.45, -dw, base, wallTop, MB, 0.7, 0.25, true);
    rect(cu1 - 0.45, cu1 + 0.45, dw, hw + 0.45, base, wallTop, MB, 0.7, 0.25, true);
    rect(cu1 - 0.45, cu1 + 0.45, -dw, dw, base + dh, wallTop, MB, 0.35, 0.25, true);
    // 横の壁: 前は高く、後ろへ行くほど崩れてぎざぎざ
    var nW = 9;
    for (i = 0; i < nW; i++) {
      var ua2 = lerp(cu0, cu1 - 0.45, i / nW), ub2 = lerp(cu0, cu1 - 0.45, (i + 1) / nW), fr = (ua2 - cu0) / (cu1 - cu0);
      var hS = base + (wallTop - base) * clamp(0.18 + fr * 1.3 + (rnd() - 0.5) * 0.15, 0.15, 1), hN = base + (wallTop - base) * clamp(0.1 + fr * 1.1 + (rnd() - 0.5) * 0.25, 0.1, 1);
      rect(ua2, ub2, -hw - 0.45, -hw + 0.45, base, hS, MB, 0.7, 0.3, true);
      rect(ua2, ub2, hw - 0.45, hw + 0.45, base, hN, MB2, 0.7, 0.3, true);
    }
    rect(cu0 - 0.45, cu0 + 0.45, -hw - 0.45, hw + 0.45, base, base + 1.9, OLD, 0.6, 0.4, true);
    // 部屋の中: 青銅の火ばち(夜は光る)
    var bp = t.w(cu0 + 4.5, 0);
    B.cyl(bp[0], bp[1], 0.12, 0.12, base, base + 1.2, 6, C(CO['銅']), 0.3, 0.3);
    B.cyl(bp[0], bp[1], 0.3, 0.9, base + 1.2, base + 1.7, 10, C(CO['銅']), 0.6, 0.6, false);
    // 落ちた柱の石(横だおし)
    t.drums.forEach(function (dd, j) {
      var p = t.w(dd[0], dd[1]), z0 = Math.max(teGroundAt(p[0], p[1]), hT(p[0], p[1])), r = R0 * 0.95, L = 1.1 + (j % 2) * 0.5, an = dd[2], seg = 10;
      var ax = Math.cos(an) * L / 2, ay = Math.sin(an) * L / 2;
      for (var s = 0; s < seg; s++) {
        var q0 = TAU * s / seg, q1 = TAU * (s + 1) / seg;
        var off0 = [-Math.sin(an) * r * Math.cos(q0), Math.cos(an) * r * Math.cos(q0), r + r * Math.sin(q0)], off1 = [-Math.sin(an) * r * Math.cos(q1), Math.cos(an) * r * Math.cos(q1), r + r * Math.sin(q1)];
        B.quad(P(p[0] - ax + off0[0], p[1] - ay + off0[1], z0 + off0[2]), P(p[0] + ax + off0[0], p[1] + ay + off0[1], z0 + off0[2]), P(p[0] + ax + off1[0], p[1] + ay + off1[1], z0 + off1[2]), P(p[0] - ax + off1[0], p[1] - ay + off1[1], z0 + off1[2]), mix(MB2, OLD, 0.5), 0.3);
      }
    });
    // 台のふちの足もとの灯り(夜)
    var lamps = new Bld();
    [[-1, -1], [-1, 1], [1, -1], [1, 1], [0, -1], [0, 1]].forEach(function (q) { var p = t.w(q[0] * (ou + t.rim - 0.6), q[1] * (ov + t.rim - 0.6)); lamps.box(p[0], p[1], 0.5, 0.5, t.a, t.z, t.z + 0.45, C('#fff1d6'), 1, 1); });
    var lampM = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: new THREE.Color('#ffd9a0'), emissiveMap: MATS.ramp, emissiveIntensity: 0 }); H.glow(lampM, 2);
    lamps.mesh(lampM, false);
    B.mesh(mat);
    var fire = new Bld(); fire.cyl(bp[0], bp[1], 0.75, 0.05, base + 1.65, base + 2.6, 8, C('#ffb347'), 1, 1, false);
    var fireM = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    var fm = fire.mesh(fireM, false); fm.castShadow = false;
    NIGHTFN.push(function (nn) { fireM.opacity = nn > 0.3 ? 0.9 : 0; });
    var inside = false;
    TICKS.push(function () { var p = H.getPos(); if (!p || p.view !== 'walk') return; var l = t.loc(p.x, p.y), now = Math.abs(l[0]) < t.hu + 2 && Math.abs(l[1]) < t.hv + 2; if (now && !inside) H.hint('🏛 丘の上の神殿 ・ 北東に町と海'); inside = now; });
  }
  function teGroundAt(x, y) { var r = teGround(x, y); return r === null ? hT(x, y) : r; }

  // ================= ③ 風車とチューリップ畑 =================
  function buildMills() {
    var f = S.fl, F = D['風車と花畑'], FL = f.fl, MS = f.ms, MC = F['風車の色'], rnd = mulberry(5150);
    // ---- 花畑: うね(山形)を並べる。根もとは葉の緑、てっぺんは花の色 ----
    var fb = new Bld(), LEAF = C(FL['葉の色']), PAL = FL['色'], SEQ = FL['色の並び'], sp = FL['うねの間'], per = FL['同じ色のうね'], step = 4;
    function addRow(ax, ay, bx, by, col, nx, ny) {   // 線(a→b)にそって うねを作る(植えてよい所だけ)
      var L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / step)), prev = null;
      for (var i = 0; i <= n; i++) {
        var x = lerp(ax, bx, i / n), y = lerp(ay, by, i / n), ok = f.ok(x, y);
        var cur = ok ? { x: x, y: y, h: hT(x, y) } : null;
        if (cur && prev) {
          // うねの切り口: 根もと(葉の緑・はば 1.5m)→ 肩(花の色)→ 平らな てっぺん(花の色・はば 0.7m)
          var hw = 0.78, tw = 0.36, hr = 0.45, c2 = mul(col, 0.92 + rnd() * 0.12), lf = mix(LEAF, col, 0.25);
          var a0 = P(prev.x - nx * hw, prev.y - ny * hw, prev.h - 0.06), a1 = P(cur.x - nx * hw, cur.y - ny * hw, cur.h - 0.06);
          var l0 = P(prev.x - nx * tw, prev.y - ny * tw, prev.h + hr), l1 = P(cur.x - nx * tw, cur.y - ny * tw, cur.h + hr);
          var r0 = P(prev.x + nx * tw, prev.y + ny * tw, prev.h + hr), r1 = P(cur.x + nx * tw, cur.y + ny * tw, cur.h + hr);
          var b0 = P(prev.x + nx * hw, prev.y + ny * hw, prev.h - 0.06), b1 = P(cur.x + nx * hw, cur.y + ny * hw, cur.h - 0.06);
          fb.quad(a0, a1, l1, l0, [lf, lf, c2, c2], 0.04);
          fb.quad(l0, l1, r1, r0, c2, 0.04);
          fb.quad(r0, r1, b1, b0, [c2, c2, lf, lf], 0.04);
        }
        prev = cur;
      }
    }
    var cellsB = f.cbN.map(function (q) { return [q, true]; }).concat(f.cbS.map(function (q) { return [q, false]; })), hg = f.gap / 2;
    f.ca.forEach(function (ca, ia) {
      cellsB.forEach(function (cbx, ib) {
        var cb = cbx[0], a0 = ca[0] + hg, a1 = ca[1] - hg, b0 = cb[0] + hg, b1 = cb[1] - hg, seq = SEQ[(ia * 3 + ib * 5) % SEQ.length].map(function (nm) { return C(PAL[nm]); });
        var alongA = (ia + ib) % 2 === 0, off = (ia * 7 + ib * 3) % seq.length;
        if (alongA) {   // うねは東西(a)に長い
          var nr = Math.floor((b1 - b0) / sp);
          for (var r = 0; r <= nr; r++) { var b = b0 + r * sp, p0 = f.xy(a0, b), p1 = f.xy(a1, b); addRow(p0[0], p0[1], p1[0], p1[1], seq[(Math.floor(r / per) + off) % seq.length], f.Bx, f.By); }
        } else {
          var nr2 = Math.floor((a1 - a0) / sp);
          for (var r2 = 0; r2 <= nr2; r2++) { var a = a0 + r2 * sp, q0 = f.xy(a, b0), q1 = f.xy(a, b1); addRow(q0[0], q0[1], q1[0], q1[1], seq[(Math.floor(r2 / per) + off) % seq.length], f.Ax, f.Ay); }
        }
      });
    });
    var flM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, map: bloomTex() });
    var flMesh = fb.mesh(flM, false); flMesh.castShadow = false;
    S.flowerTri = fb.count();
    // ---- 畑のあいだの土の小道 ----
    var pb = new Bld(), PC = C(FL['道の色']);
    function strip(ax, ay, bx, by, w) {
      var L = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.round(L / 3)), nx = -(by - ay) / L * w / 2, ny = (bx - ax) / L * w / 2, prev = null;
      for (var i = 0; i <= n; i++) {
        var x = lerp(ax, bx, i / n), y = lerp(ay, by, i / n), ok = f.ok(x + nx * 2, y + ny * 2) || f.ok(x - nx * 2, y - ny * 2);
        var cur = ok ? [x, y] : null;
        if (cur && prev) pb.quad(P(prev[0] - nx, prev[1] - ny, hT(prev[0] - nx, prev[1] - ny) + 0.05), P(cur[0] - nx, cur[1] - ny, hT(cur[0] - nx, cur[1] - ny) + 0.05), P(cur[0] + nx, cur[1] + ny, hT(cur[0] + nx, cur[1] + ny) + 0.05), P(prev[0] + nx, prev[1] + ny, hT(prev[0] + nx, prev[1] + ny) + 0.05), mul(PC, 0.95 + 0.1 * rnd()), 0);
        prev = cur;
      }
    }
    var aMin = f.ca[0][0], aMax = f.ca[f.ca.length - 1][1], bMin = f.cbN[f.cbN.length - 1][0], bMax = f.cbS[f.cbS.length - 1][1];
    f.ca.forEach(function (ca, i) { if (i === 0) return; var p0 = f.xy(ca[0], bMin), p1 = f.xy(ca[0], bMax); strip(p0[0], p0[1], p1[0], p1[1], 2.6); });
    f.cbS.concat(f.cbN).forEach(function (cb) { [cb[0], cb[1]].forEach(function (bb) { if (Math.abs(bb) < 15) return; var p0 = f.xy(aMin, bb), p1 = f.xy(aMax, bb); strip(p0[0], p0[1], p1[0], p1[1], 2.6); }); });
    var pM = new THREE.MeshLambertMaterial({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -4 });
    var pMesh = pb.mesh(pM, false); pMesh.castShadow = false;
    // ---- 運河(高い土手のあいだの水)----
    var dk = new Bld(), DC = C(F['運河']['土手の色']), sStep = 3, oList = [];
    for (var o = -16; o <= 16.01; o += 1) oList.push(o);
    [-f.hw - 1, -f.hw, f.hw, f.hw + 1, -f.hw - 1 - f.top, f.hw + 1 + f.top].forEach(function (q) { oList.push(q); });
    oList.sort(function (p, q) { return p - q; });
    var dkUp = false;
    function dikeH(s, o) { var p = f.w(s, o), ht = hT(p[0], p[1]), pr = f.prof(f.dist(s, o)); if (pr > ht + 0.12) { dkUp = true; return pr; } return ht - 0.35; }
    for (var s = -16; s < f.L + 16; s += sStep) {
      for (var j = 0; j < oList.length - 1; j++) {
        var oa = oList[j], ob = oList[j + 1], sa = s, sb = s + sStep;
        if (f.dist((sa + sb) / 2, (oa + ob) / 2) <= 0.01) continue;   // 水の所は別に
        var pa = f.w(sa, oa), pb2 = f.w(sb, oa), pc = f.w(sb, ob), pd = f.w(sa, ob);
        dkUp = false; var ha = dikeH(sa, oa), hb = dikeH(sb, oa), hc = dikeH(sb, ob), hd = dikeH(sa, ob);
        if (!dkUp) continue;
        var cl = mul(DC, 0.9 + 0.12 * Math.sin(s * 0.3 + j));
        dk.quad(P(pa[0], pa[1], ha), P(pb2[0], pb2[1], hb), P(pc[0], pc[1], hc), P(pd[0], pd[1], hd), cl, 0);
      }
    }
    // 土手の上の道(北がわ)
    for (s = 0; s < f.L; s += sStep) {
      var q1 = f.w(s, -f.hw - 1.4), q2 = f.w(s + sStep, -f.hw - 1.4), q3 = f.w(s + sStep, -f.hw - 1 - f.top + 0.4), q4 = f.w(s, -f.hw - 1 - f.top + 0.4);
      dk.quad(P(q1[0], q1[1], f.dt + 0.04), P(q2[0], q2[1], f.dt + 0.04), P(q3[0], q3[1], f.dt + 0.04), P(q4[0], q4[1], f.dt + 0.04), PC, 0);
    }
    // 小さな白い はね橋
    var bw = new Bld(), WH = C('#f4f1ea');
    var bA = f.w(f.br, -f.hw - 1), bB = f.w(f.br, f.hw + 1), ang = Math.atan2(bB[1] - bA[1], bB[0] - bA[0]), bc = f.w(f.br, 0);
    bw.box(bc[0], bc[1], 2 * f.hw + 2.4, 2.6, ang, f.dt + 0.15, f.dt + 0.35, C('#8a6a48'), 0.2, 0.2);
    [-1, 1].forEach(function (sd) {
      var rp = f.w(f.br + sd * 1.2, 0); bw.box(rp[0], rp[1], 2 * f.hw + 2.4, 0.12, ang, f.dt + 1.1, f.dt + 1.2, WH, 0.2, 0.2);
      [-f.hw - 0.8, f.hw + 0.8].forEach(function (oo) { var pp = f.w(f.br + sd * 1.2, oo); bw.box(pp[0], pp[1], 0.25, 0.25, ang, f.dt + 0.2, f.dt + 4.2, WH, 0.2, 0.2); });
      var tp = f.w(f.br + sd * 1.2, -f.hw - 0.8); bw.box(tp[0], tp[1], 0.2, 0.2, ang, f.dt + 4.1, f.dt + 4.3, WH, 0.2, 0.2);
    });
    var tb = f.w(f.br, -f.hw - 0.8); bw.box(tb[0], tb[1], 0.25, 2.6, ang, f.dt + 4.05, f.dt + 4.3, WH, 0.2, 0.2);
    var dkM = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    dk.mesh(dkM); bw.mesh(stoneMat('br', '#ffd9a0', 0.3, null));
    var wt = new Bld(), WC = C(F['運河']['水の色']);
    for (s = 0; s < f.L; s += 6) {
      var w1 = f.w(s, -f.hw), w2 = f.w(Math.min(f.L, s + 6), -f.hw), w3 = f.w(Math.min(f.L, s + 6), f.hw), w4 = f.w(s, f.hw);
      wt.quad(P(w1[0], w1[1], f.wl), P(w2[0], w2[1], f.wl), P(w3[0], w3[1], f.wl), P(w4[0], w4[1], f.wl), WC, 0.15);
    }
    var wM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 110, specular: 0xbfd8e8, side: THREE.DoubleSide, emissive: new THREE.Color('#ffb070'), emissiveMap: MATS.ramp, emissiveIntensity: 0 });
    H.glow(wM, 0.6);
    var wm = wt.mesh(wM, false); wm.castShadow = false;
    // ---- 風車(8角の塔・れんがの足・見晴らし台・帽子)----
    var mb = new Bld(), BR = C(MC['れんが']), TH = C(MC['かや']), CAP = C(MC['帽子']), WIN = C(MC['窓']), DOOR = C(MC['戸']);
    var wd = rad(F['風の来る向き(度)']), fx = Math.sin(wd), fy = Math.cos(wd);   // 風の来る方(羽根が向く方)
    var HT = MS['塔の高さ'], RB = MS['下の半径'], RT = MS['上の半径'], HB = MS['れんがの高さ'], HS = MS['見晴らし台の高さ'];
    f.rotors = [];
    f.mills.forEach(function (m, mi) {
      var z0 = 1e9; for (var a = 0; a < 8; a++) z0 = Math.min(z0, hT(m[0] + RB * Math.cos(a * TAU / 8), m[1] + RB * Math.sin(a * TAU / 8)));
      var zb = z0 - 0.8, zt = z0 + HT, rot0 = TAU / 16;
      mb.cyl(m[0], m[1], RB + 0.3, RB + 0.1, zb, z0 + HB, 8, BR, 0.5, 0.4, false, rot0, rot0 + TAU);
      mb.cyl(m[0], m[1], RB, RT, z0 + HB, zt, 8, TH, 0.35, 0.15, true, rot0, rot0 + TAU);
      // 見晴らし台(板の輪)と手すり
      var rs = lerp(RB, RT, (HS - HB) / (HT - HB)) + 1.6;
      mb.cyl(m[0], m[1], rs, rs, z0 + HS - 0.25, z0 + HS, 8, C('#5a4636'), 0.4, 0.4, true, rot0, rot0 + TAU);
      mb.cyl(m[0], m[1], rs, rs, z0 + HS + 0.95, z0 + HS + 1.05, 8, C('#e8e2d6'), 0.3, 0.3, false, rot0, rot0 + TAU);
      for (var pi = 0; pi < 16; pi++) { var pa2 = pi / 16 * TAU; mb.box(m[0] + rs * Math.cos(pa2), m[1] + rs * Math.sin(pa2), 0.1, 0.1, 0, z0 + HS, z0 + HS + 1.0, C('#e8e2d6'), 0.3, 0.3); }
      // 戸と窓(風下がわ)
      var dx = -fx, dy = -fy, dr = RB + 0.32;
      mb.box(m[0] + dx * dr, m[1] + dy * dr, 1.5, 0.1, Math.atan2(dx, -dy), z0, z0 + 2.4, DOOR, 0.3, 0.3);
      [[1, 3.2], [-1, 6.5], [1, 9.6]].forEach(function (wq) { var ws = lerp(RB, RT, (wq[1] - HB) / (HT - HB)) + 0.05, aa = Math.atan2(dy, dx) + wq[0] * 0.9; mb.box(m[0] + Math.cos(aa) * ws, m[1] + Math.sin(aa) * ws, 0.8, 0.1, aa + Math.PI / 2, z0 + wq[1], z0 + wq[1] + 1.1, WIN, 1, 1); });
      // 帽子(舟の形)
      var capL = RT * 2 + 1.6, capW = RT * 2 + 0.6, ca = Math.atan2(fy, fx);
      mb.box(m[0], m[1], capL, capW, ca, zt - 0.2, zt + 1.0, CAP, 0.12, 0.1, true);
      mb.gable(m[0], m[1], capL, capW, ca + Math.PI / 2 * 0, zt + 1.0, 1.9, CAP, CAP, 0.08);
      var hub = [m[0] + fx * (capL / 2 + 0.3), m[1] + fy * (capL / 2 + 0.3), zt + 1.0];
      mb.box(m[0] + fx * (capL / 2), m[1] + fy * (capL / 2), 1.0, 0.8, ca, zt + 0.6, zt + 1.4, C('#3a2f26'), 0.1, 0.1);
      f.rotors.push({ x: hub[0], y: hub[1], h: hub[2], ph: mi * 0.7, sp: MS['回る速さ'] * (0.85 + 0.3 * rnd()) });
    });
    var mbM = stoneMat('mill', '#ffcf8a', 0.2, null);
    mb.mesh(mbM);
    // ---- 羽根(4枚の格子と布)を1つの形にして、風車の数だけ回す ----
    var sb = new Bld(), FR = C(MC['羽根の枠']), RD = C(MC['羽根の赤']), CL = C(MC['布']), LN = MS['羽根の長さ'], SW = MS['羽根の幅'];
    // 形の向き: x = 羽根の面の横、y = 上、z = 前(風の来る方)
    for (var bl = 0; bl < 4; bl++) {
      var ba = bl * Math.PI / 2, cx2 = Math.cos(ba), sy2 = Math.sin(ba);
      function Q(r, w, d) { return [cx2 * r - sy2 * w, sy2 * r + cx2 * w, d]; }
      // 軸の棒
      sb.quad(Q(0, -0.18, 0.1), Q(LN, -0.12, 0.1), Q(LN, 0.12, 0.1), Q(0, 0.18, 0.1), RD, 0.2);
      sb.quad(Q(0, -0.18, -0.15), Q(LN, -0.12, -0.15), Q(LN, -0.12, 0.1), Q(0, -0.18, 0.1), mul(RD, 0.8), 0.2);
      // 格子の枠
      var r0 = 2.2, sw0 = 0.15;
      sb.quad(Q(r0, sw0, 0.05), Q(LN, sw0, 0.05), Q(LN, sw0 + 0.12, 0.05), Q(r0, sw0 + 0.12, 0.05), FR, 0.2);
      sb.quad(Q(r0, SW, 0.05), Q(LN, SW, 0.05), Q(LN, SW - 0.12, 0.05), Q(r0, SW - 0.12, 0.05), FR, 0.2);
      for (var rr2 = r0; rr2 <= LN + 0.01; rr2 += (LN - r0) / 9) sb.quad(Q(rr2 - 0.06, sw0, 0.06), Q(rr2 + 0.06, sw0, 0.06), Q(rr2 + 0.06, SW, 0.06), Q(rr2 - 0.06, SW, 0.06), FR, 0.2);
      // 布(2枚は張る、2枚はたたむ)
      sb.quad(Q(r0 + 0.2, sw0 + 0.1, 0.0), Q(LN - 0.4, sw0 + 0.1, 0.0), Q(LN - 0.4, SW - 0.15, 0.0), Q(r0 + 0.2, SW - 0.15, 0.0), bl % 2 ? mul(CL, 0.93) : CL, 0.3);
    }
    var sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.Float32BufferAttribute(sb.p, 3)); sGeo.setAttribute('normal', new THREE.Float32BufferAttribute(sb.n, 3));
    sGeo.setAttribute('color', new THREE.Float32BufferAttribute(sb.c, 3)); sGeo.setAttribute('uv', new THREE.Float32BufferAttribute(sb.u, 2)); sGeo.setAttribute('uv1', new THREE.Float32BufferAttribute(sb.e, 2));
    var sMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, emissive: new THREE.Color('#ffd9a0'), emissiveMap: MATS.ramp, emissiveIntensity: 0 }); H.glow(sMat, 0.4);
    var rotI = new THREE.InstancedMesh(sGeo, sMat, f.rotors.length); rotI.castShadow = true; rotI.frustumCulled = false; rotI.userData.meisho = true; H.scene.add(rotI); TRI += sb.count() * f.rotors.length;
    // 羽根のふちの電球(夜、羽根といっしょに回る)
    var lights = [], LB = new Bulbs(), lc = C('#ffe2a8');
    f.rotors.forEach(function () { for (var b2 = 0; b2 < 4; b2++) for (var q = 0; q <= 12; q++) { var r = 2.2 + (LN - 2.2) * q / 12; lights.push([b2 * Math.PI / 2, r, SW + 0.05]); LB.add(0, 0, 0, lc, 0.16); } for (var q2 = 0; q2 < 4; q2++) { lights.push([q2 * Math.PI / 2 + 0.6, 0, 0]); LB.add(0, 0, 0, lc, 0.16); } });
    var lpts = LB.points(), lpos = lpts.geometry.attributes.position;
    var qq = new THREE.Quaternion(), qa = new THREE.Quaternion(), up = new THREE.Vector3(0, 1, 0), fw = new THREE.Vector3(0, 0, 1), mtx = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1), pv = new THREE.Vector3(), v3 = new THREE.Vector3();
    var yQ = new THREE.Quaternion().setFromAxisAngle(up, Math.atan2(fx, -fy));   // 形の z(前)を 風の来る方 (fx, fy) に向ける: three.js の (fx, 0, -fy)
    var tiltQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), -0.08);
    function updRot(tt) {
      var li = 0;
      f.rotors.forEach(function (R, i) {
        qa.setFromAxisAngle(fw, -(R.ph + tt * R.sp));
        qq.copy(yQ).multiply(tiltQ).multiply(qa);
        pv.set(R.x, R.h, -R.y); mtx.compose(pv, qq, one); rotI.setMatrixAt(i, mtx);
        for (var k = 0; k < 56; k++, li++) {
          var L2 = lights[li]; if (L2[1] === 0) { v3.set(0, 0, 0.3); }
          else { var ca2 = Math.cos(L2[0]), sa2 = Math.sin(L2[0]); v3.set(ca2 * L2[1] - sa2 * L2[2], sa2 * L2[1] + ca2 * L2[2], 0.12); }
          v3.applyQuaternion(qq).add(pv); lpos.setXYZ(li, v3.x, v3.y, v3.z);
        }
      });
      rotI.instanceMatrix.needsUpdate = true; lpos.needsUpdate = true;
    }
    updRot(0);
    TICKS.push(function (dt, tt) {
      var p = H.getPos(), near = p && Math.hypot(p.x + 720, p.y + 170) < 1400;
      if (near) updRot(tt);
    });
    var inside = false;
    TICKS.push(function () { var p = H.getPos(); if (!p || p.view !== 'walk') return; var now = f.zone(p.x, p.y) || Math.hypot(p.x - f.mills[2][0], p.y - f.mills[2][1]) < 30; if (now && !inside) H.hint('🌷 風車とチューリップの丘'); inside = now; });
  }

  // ================= ④ 熱気球 =================
  function buildBalloons() {
    var BA = D['熱気球'], SZ = BA['大きさ'], HH = SZ['高さ'], RR = SZ['半径'], PATS = BA['模様の色'], LIST = BA['気球'], rnd = mulberry(808);
    // 気球の横から見た形(しずく形): [半径の割合, 高さの割合]
    var prof = [[0.16, 0], [0.42, 0.12], [0.72, 0.27], [0.93, 0.45], [1.0, 0.6], [0.96, 0.74], [0.82, 0.86], [0.56, 0.95], [0.25, 0.99], [0.0, 1.0]];
    var NG = 16, groups = [];
    PATS.forEach(function (pal, pi) {
      var b = new Bld(), cols = pal.map(C);
      for (var gI = 0; gI < NG; gI++) {
        var a0 = TAU * gI / NG, a1 = TAU * (gI + 1) / NG;
        for (var r = 0; r < prof.length - 1; r++) {
          var p0 = prof[r], p1 = prof[r + 1], ci;
          if (pi === 0) ci = gI % cols.length;                                   // 虹の縦じま
          else if (pi === 1) ci = r >= 7 ? 4 : gI % 2;                           // 赤白の縦じま+黄色の頭
          else if (pi === 2) ci = r >= 7 ? 2 : (gI + r) % 2;                     // 市松
          else if (pi === 3) ci = (r + (gI % 4 < 2 ? 0 : 1)) % 3;                // ぎざぎざの横じま
          else if (pi === 4) ci = r === 4 || r === 5 ? 2 : (gI % 2);             // 赤い帯
          else ci = (gI + r * 2) % 3;                                            // ねじれ
          var cl = cols[ci % cols.length];
          var A0 = [RR * p0[0] * Math.cos(a0), HH * p0[1], RR * p0[0] * Math.sin(a0)], A1 = [RR * p0[0] * Math.cos(a1), HH * p0[1], RR * p0[0] * Math.sin(a1)];
          var B1 = [RR * p1[0] * Math.cos(a1), HH * p1[1], RR * p1[0] * Math.sin(a1)], B0 = [RR * p1[0] * Math.cos(a0), HH * p1[1], RR * p1[0] * Math.sin(a0)];
          b.quad(A0, A1, B1, B0, cl, 1 - p0[1]);
        }
      }
      groups.push(b);
    });
    var items = LIST.map(function (q, i) { return { cx: q[0], cy: q[1], rx: q[2], ry: q[3], h: q[4], v: q[5], pat: q[6], a0: rad(q[7]), ph: rnd() * 10, burn: 0, next: 2 + rnd() * 10 }; });
    var meshes = groups.map(function (b, pi) {
      var gg = new THREE.BufferGeometry();
      gg.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(b.n, 3));
      gg.setAttribute('color', new THREE.Float32BufferAttribute(b.c, 3)); gg.setAttribute('uv1', new THREE.Float32BufferAttribute(b.e, 2));
      var mine = items.filter(function (it) { return it.pat === pi; });
      var glowA = new THREE.InstancedBufferAttribute(new Float32Array(Math.max(1, mine.length)), 1); gg.setAttribute('aGlow', glowA);
      var m = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
      // 夜、火をたくと 気球が中から光る(下ほど明るい)
      m.onBeforeCompile = function (sh) {
        sh.vertexShader = 'attribute float aGlow; varying float vGlow;\n' + sh.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\n vGlow = aGlow * (1.15 - position.y / ' + HH.toFixed(1) + ');');
        sh.fragmentShader = 'varying float vGlow;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb * vGlow * 1.35;');
      };
      var im = new THREE.InstancedMesh(gg, m, Math.max(1, mine.length)); im.count = mine.length; im.frustumCulled = false; im.castShadow = false; im.userData.meisho = true;
      mine.forEach(function (it, k) { it.mesh = im; it.k = k; it.glowA = glowA; });
      H.scene.add(im); TRI += b.count() * mine.length; return im;
    });
    // かごと綱・火
    var kb = new Bld(), KC = C(BA['かご']), RP = C('#3a3028');
    kb.box(0, 0, 1.8, 1.8, 0, -6.2, -4.9, KC, 0, 0);
    [[0.8, 0.8], [-0.8, 0.8], [0.8, -0.8], [-0.8, -0.8]].forEach(function (q) { kb.quad(P(q[0], q[1], -4.9), P(q[0] * 1.05, q[1] * 1.05, -4.9), P(q[0] * 1.9, q[1] * 1.9, 0.2), P(q[0] * 1.85, q[1] * 1.85, 0.2), RP, 0); });
    var kGeo = new THREE.BufferGeometry(); kGeo.setAttribute('position', new THREE.Float32BufferAttribute(kb.p, 3)); kGeo.setAttribute('normal', new THREE.Float32BufferAttribute(kb.n, 3)); kGeo.setAttribute('color', new THREE.Float32BufferAttribute(kb.c, 3));
    var kI = new THREE.InstancedMesh(kGeo, new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), items.length); kI.frustumCulled = false; kI.userData.meisho = true; H.scene.add(kI); TRI += kb.count() * items.length;
    var fGeo = new THREE.ConeGeometry(0.55, 2.4, 8, 1, true); fGeo.translate(0, -2.9, 0);
    var fMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(BA['火']), transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false });
    var fI = new THREE.InstancedMesh(fGeo, fMat, items.length); fI.frustumCulled = false; fI.userData.meisho = true; H.scene.add(fI);
    var mtx = new THREE.Matrix4(), q = new THREE.Quaternion(), pv = new THREE.Vector3(), sc = new THREE.Vector3(1, 1, 1), zero = new THREE.Vector3(0.001, 0.001, 0.001), fsc = new THREE.Vector3(), eu = new THREE.Euler();
    function upd(dt, tt) {
      items.forEach(function (it, i) {
        var a = it.a0 + it.v * tt / ((it.rx + it.ry) / 2), x = it.cx + it.rx * Math.cos(a), y = it.cy + it.ry * Math.sin(a), h = it.h + 9 * Math.sin(tt * 0.11 + it.ph) + 3 * Math.sin(tt * 0.37 + it.ph * 2);
        eu.set(0.04 * Math.sin(tt * 0.5 + it.ph), a, 0.04 * Math.cos(tt * 0.43 + it.ph)); q.setFromEuler(eu); pv.set(x, h, -y);
        mtx.compose(pv, q, sc); it.mesh.setMatrixAt(it.k, mtx); kI.setMatrixAt(i, mtx);
        // 火: ときどき 2秒ほど ぼっと たく
        it.next -= dt; if (it.next <= 0) { it.burn = 2 + rnd() * 1.5; it.next = 6 + rnd() * 12; }
        if (it.burn > 0) it.burn -= dt;
        var on = it.burn > 0 ? Math.min(1, it.burn * 2) * (0.85 + 0.15 * Math.sin(tt * 40 + i)) : 0;
        it.glowA.setX(it.k, on * (0.25 + 0.95 * NIGHT));
        fsc.set(1, 0.6 + on * 0.6, 1); mtx.compose(pv, q, on > 0.02 ? fsc : zero); fI.setMatrixAt(i, mtx);
      });
      meshes.forEach(function (m) { m.instanceMatrix.needsUpdate = true; m.geometry.attributes.aGlow.needsUpdate = true; });
      kI.instanceMatrix.needsUpdate = true; fI.instanceMatrix.needsUpdate = true;
    }
    upd(0, 0);
    TICKS.push(upd);
  }

  // ================= ⑤ 岬の修道院 =================
  function planAbbeyHouses() {
    var b = S.ab, M = D['修道院'], rnd = mulberry(3003), rows = M['家の段']['段'];
    rows.forEach(function (rw, ri) {
      var sc = rw[0], floor = rw[1], n = rw[2], gapDeg = rw[3], ra = b.ra * sc, rb = b.rb * sc;
      for (var i = 0; i < n; i++) {
        var th = TAU * (i + 0.5) / n + ri * 0.17, nd = ((th * 180 / Math.PI - 90) % 360 + 540) % 360 - 180;
        if (gapDeg && Math.abs(nd) < gapDeg) continue;                 // 北の大きな建物の所はあける
        if (floor === null && Math.abs(nd) < 14) continue;             // 地面の段: 北の門からの通り道をあける
        var x = b.cx + ra * Math.cos(th), y = b.cy + rb * Math.sin(th);
        var nx = Math.cos(th) / ra, ny = Math.sin(th) / rb, nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
        var w = 5.2 + rnd() * 2.6, d = floor === null ? 6 + rnd() * 2 : 5.2 + rnd() * 1.2, fl = 2 + Math.floor(rnd() * 2) + (ri === 2 ? 0 : (rnd() < 0.3 ? 1 : 0));
        var per = Math.hypot(ra, rb) * TAU / Math.SQRT2 / n; w = Math.min(w, per * 0.92);
        var cx = x + nx * (floor === null ? d / 2 + 0.3 : -0.3), cy = y + ny * (floor === null ? d / 2 + 0.3 : -0.3);
        b.houses.push([cx, cy, w, d, Math.atan2(ny, nx) + Math.PI / 2, floor, fl * 3.1, Math.floor(rnd() * 4), rnd()]);
      }
    });
  }
  function buildAbbey() {
    var b = S.ab, M = D['修道院'], CO = M['色'], rnd = mulberry(3131);
    var ROCK = C(CO['岩']), ROCK2 = C(CO['岩2']), MOSS = C(CO['こけ']), ST = C(CO['石']), ST2 = C(CO['石2']), WW = C(CO['白壁']), TIMB = C(CO['木組み']), RF = C(CO['屋根']), RF2 = C(CO['屋根2']), GOLD = C(CO['金']);
    // ---- 岩山(上ほど細く、家の段がある)----
    var rk = new Bld(), prof = b.prof, NA = 72, grid = [];
    for (var r = 0; r < prof.length; r++) {
      grid.push([]);
      var flat = r > 0 && Math.abs(prof[r][1] - prof[r - 1][1]) < 0.5;
      for (var i = 0; i <= NA; i++) {
        var th = TAU * i / NA, nz = prof[r][0] > 0.05 ? 1 + 0.06 * Math.sin(th * 5 + r * 1.3) + 0.04 * Math.sin(th * 13 + r * 2.1) + (rnd() - 0.5) * 0.03 : 1;
        var sc = prof[r][0] * nz, x = b.cx + b.ra * sc * Math.cos(th), y = b.cy + b.rb * sc * Math.sin(th);
        grid[r].push([P(x, y, prof[r][1] + (flat ? 0 : (rnd() - 0.5) * 0.6)), flat]);
      }
    }
    for (r = 0; r < prof.length - 1; r++) for (i = 0; i < NA; i++) {
      var A0 = grid[r][i][0], A1 = grid[r][i + 1][0], B1 = grid[r + 1][i + 1][0], B0 = grid[r + 1][i][0], fl2 = Math.abs(prof[r + 1][1] - prof[r][1]) < 0.5;
      var cl = fl2 ? MOSS : mix(ROCK, ROCK2, 0.5 + 0.5 * Math.sin(i * 1.7 + r));
      rk.quad(A0, A1, B1, B0, cl, fl2 ? 0.05 : 0.18);
    }
    rk.mesh(stoneMat('rock', M['夜の灯り'], 0.6, MATS.stoneT));
    // ---- 家(石の壁・木組みの白壁・急な黒い屋根・煙突)----
    var hw = new Bld(6, 6), hr = new Bld(), HC = [ST, ST2, WW, mix(ST2, [0.85, 0.7, 0.55], 0.25)];
    b.houses.forEach(function (hs) {
      var x = hs[0], y = hs[1], w = hs[2], d = hs[3], rot = hs[4], floor = hs[5], hh = hs[6], col = HC[hs[7]], rr = hs[8];
      var z0 = floor;
      if (z0 === null) { z0 = 1e9; for (var a = -1; a <= 1; a += 1) for (var c2 = -1; c2 <= 1; c2 += 1) { var cs = Math.cos(rot), sn = Math.sin(rot); z0 = Math.min(z0, hT(x + a * w / 2 * cs - c2 * d / 2 * sn, y + a * w / 2 * sn + c2 * d / 2 * cs)); } }
      hw.box(x, y, w, d, rot, z0 - 2.5, z0 + hh, col, 0, 0, true);
      if (hs[7] === 2) {   // 木組み(白壁に こげ茶の線)
        var cs2 = Math.cos(rot), sn2 = Math.sin(rot), nxp = -sn2, nyp = cs2;
        [-1, 1].forEach(function (side) {
          var fx = x + nxp * side * (d / 2 + 0.03), fy = y + nyp * side * (d / 2 + 0.03);
          hr.box(fx, fy, w, 0.06, rot, z0 + 3.0, z0 + 3.25, TIMB, 0, 0);
          for (var k = -1; k <= 1; k += 2) hr.box(fx + cs2 * k * w * 0.32, fy + sn2 * k * w * 0.32, 0.22, 0.06, rot, z0 + 3.1, z0 + hh, TIMB, 0, 0);
        });
      }
      hr.gable(x, y, w, d, rot, z0 + hh, Math.min(w, d) * 0.85, rr < 0.5 ? RF : RF2, col, 0.02);
      if (rr > 0.35) { var cx3 = x + Math.cos(rot) * w * 0.3, cy3 = y + Math.sin(rot) * w * 0.3; hr.box(cx3, cy3, 0.8, 0.8, rot, z0 + hh, z0 + hh + Math.min(w, d) * 0.85 + 0.6, ST, 0, 0); }
    });
    var hwM = new THREE.MeshLambertMaterial({ vertexColors: true, map: houseTex(false), emissive: new THREE.Color('#ffc98a'), emissiveMap: houseTex(true), emissiveIntensity: 0 });
    H.glow(hwM, 1.1);
    hw.mesh(hwM); hr.mesh(stoneMat('abRoof', M['夜の灯り'], 0.15, null));
    // ---- 教会・塔・尖塔・北の大きな建物(石。夜は下から照らす)----
    var ab = new Bld(), gl = new Bld(), CH = M['教会'], top = prof[prof.length - 1][1], cx = b.cx, cy = b.cy;
    var NL = CH['長さ'], NWd = CH['幅'], WH = CH['壁の高さ'], RH = CH['屋根の高さ'], TA = CH['十字の腕'], TW = CH['塔'], SPH = CH['尖塔の高さ'];
    var GL = M['ステンドグラス'].map(C);
    function lit(h0, h1, h) { return lerp(0.95, 0.3, clamp((h - h0) / (h1 - h0), 0, 1)); }
    // 本堂(東西)と十字の腕(南北)
    ab.box(cx, cy, NL, NWd, 0, top - 18, top + WH, ST2, 1.1, 0.12, true);
    ab.box(cx - 3, cy, TA[1], TA[0], 0, top - 16, top + WH, ST2, 1.1, 0.12, true);
    ab.gable(cx, cy, NL, NWd, 0, top + WH, RH, RF, ST2, 0.25);
    ab.gable(cx - 3, cy, TA[1], TA[0], Math.PI / 2, top + WH, RH, RF, ST2, 0.25);
    // 東のはしの丸い後ろ(半円)と、飛び梁
    var apx = cx + NL / 2, apR = NWd / 2;
    ab.cyl(apx, cy, apR, apR, top - 18, top + WH, 10, ST2, 1.1, 0.12, false, -Math.PI / 2, Math.PI / 2);
    for (i = 0; i < 10; i++) { var q0 = -Math.PI / 2 + Math.PI * i / 10, q1 = -Math.PI / 2 + Math.PI * (i + 1) / 10; ab.tri(P(apx, cy, top + WH + RH * 0.7), P(apx + apR * 1.08 * Math.cos(q0), cy + apR * 1.08 * Math.sin(q0), top + WH - 0.2), P(apx + apR * 1.08 * Math.cos(q1), cy + apR * 1.08 * Math.sin(q1), top + WH - 0.2), RF, RF, RF, 0.2, 0.25, 0.25); }
    for (i = 0; i < 7; i++) {   // 飛び梁(本堂の両がわ)と とがった小塔
      var bx = cx - NL / 2 + 3 + i * (NL - 6) / 6;
      if (Math.abs(bx - (cx - 3)) < TA[1] / 2 + 1) continue;
      [-1, 1].forEach(function (s) {
        var py = cy + s * (NWd / 2 + 3.2);
        ab.box(bx, py, 1.0, 1.4, 0, top - 16, top + WH - 2, ST, 1.0, 0.15, true);
        ab.cyl(bx, py, 0.7, 0.05, top + WH - 2, top + WH + 2.2, 4, ST, 0.4, 0.3, false);
        ab.quad(P(bx - 0.35, py, top + WH - 3), P(bx + 0.35, py, top + WH - 3), P(bx + 0.35, cy + s * NWd / 2, top + WH - 0.5), P(bx - 0.35, cy + s * NWd / 2, top + WH - 0.5), ST, 0.5);
      });
    }
    // とがった窓(ステンドグラス・夜に色がつく)
    function gWin(x0, y0, nx, ny, w, h0, h1) {
      var tx = -ny, ty = nx, cl = GL[Math.floor(rnd() * GL.length)], cl2 = GL[Math.floor(rnd() * GL.length)];
      var o = 0.08, p = function (u, h) { return P(x0 + nx * o + tx * u, y0 + ny * o + ty * u, h); }, hs = h1 - w * 0.9;
      gl.quad(p(-w / 2, h0), p(w / 2, h0), p(w / 2, hs), p(-w / 2, hs), [cl, cl, cl2, cl2], 1);
      gl.tri(p(-w / 2, hs), p(w / 2, hs), p(0, h1), cl2, cl2, cl, 1, 1, 1);
    }
    for (i = 0; i < 6; i++) { var wx = cx - NL / 2 + 2.5 + i * (NL - 5) / 5; if (Math.abs(wx - (cx - 3)) < TA[1] / 2 + 0.6) continue; gWin(wx, cy - NWd / 2, 0, -1, 1.5, top + 4, top + WH - 1.5); gWin(wx, cy + NWd / 2, 0, 1, 1.5, top + 4, top + WH - 1.5); }
    gWin(cx - 3, cy - TA[0] / 2, 0, -1, 3.2, top + 3, top + WH - 0.5); gWin(cx - 3, cy + TA[0] / 2, 0, 1, 3.2, top + 3, top + WH - 0.5);
    gWin(cx - NL / 2, cy, -1, 0, 3.6, top + 3, top + WH - 0.8);
    for (i = 0; i < 5; i++) { var aa = -Math.PI / 2 + Math.PI * (i + 0.5) / 5; gWin(apx + apR * Math.cos(aa), cy + apR * Math.sin(aa), Math.cos(aa), Math.sin(aa), 1.2, top + 3.5, top + WH - 1.5); }
    // 十字の所の四角い塔 → 8角の尖塔 → 金の像
    var tx0 = cx - 3, tz0 = top + WH, tz1 = tz0 + TW[1];
    ab.box(tx0, cy, TW[0], TW[0], 0, tz0 - 1, tz1, ST2, 0.6, 0.3, true);
    [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(function (q) { gWin(tx0 + q[0] * TW[0] / 2, cy + q[1] * TW[0] / 2, q[0], q[1], 1.2, tz0 + 3, tz1 - 1.5); });
    for (i = 0; i < 4; i++) { var pa = Math.PI / 4 + i * Math.PI / 2, pr = TW[0] / 2 * Math.SQRT2 - 0.3; ab.cyl(tx0 + pr * Math.cos(pa), cy + pr * Math.sin(pa), 0.6, 0.02, tz1, tz1 + 5, 4, ST, 0.4, 0.25, false); }
    ab.box(tx0, cy, TW[0] + 0.6, TW[0] + 0.6, 0, tz1, tz1 + 0.8, ST, 0.35, 0.3);
    ab.cyl(tx0, cy, TW[0] * 0.42, 0.25, tz1 + 0.8, tz1 + SPH, 8, mix(RF2, ST, 0.3), 0.45, 0.2, false, TAU / 16, TAU / 16 + TAU);
    for (i = 0; i < 6; i++) { var hz = tz1 + 4 + i * (SPH - 8) / 5, rz = lerp(TW[0] * 0.42, 0.25, (hz - tz1 - 0.8) / (SPH - 0.8)) + 0.35; ab.cyl(tx0, cy, rz, rz - 0.05, hz, hz + 0.35, 8, ST, 0.35, 0.3, false, TAU / 16, TAU / 16 + TAU); }   // 尖塔の飾りの輪
    var tip = tz1 + SPH;
    // ---- 北の大きな建物(高い壁と控え壁)----
    var MV = M['北の大きな建物'], mx0 = MV['x'][0], mx1 = MV['x'][1], my0 = MV['y'][0], my1 = MV['y'][1], mh0 = MV['高さ'][0], mh1 = MV['高さ'][1];
    ab.box((mx0 + mx1) / 2, (my0 + my1) / 2, mx1 - mx0, my1 - my0, 0, mh0, mh1, ST, 1.1, 0.1, true);
    ab.gable((mx0 + mx1) / 2, (my0 + my1) / 2, mx1 - mx0, my1 - my0, 0, mh1, 4, RF, ST, 0.2);
    for (var bxx = mx0 + 1.5; bxx <= mx1 - 1; bxx += 4.2) {
      ab.box(bxx, my1 + 0.9, 1.2, 1.8, 0, mh0, mh1 - 1, ST2, 1.1, 0.1);
      for (var lv = 0; lv < 3; lv++) gWin(bxx + 2.1, my1, 0, 1, 1.2, mh0 + 4 + lv * 7.5, mh0 + 9 + lv * 7.5);
    }
    // ---- 城壁と丸い塔(のこぎりの歯の形のふち)----
    var WL = b.wall, NWALL = 160, wh = WL['高さ'], wt = WL['厚さ'], ga = rad(WL['門の向き(度)']), gw = WL['門の幅'] / 2;
    function wPt(an, off) { var ex = Math.cos(an), ey = Math.sin(an), nx = ex / b.wa, ny = ey / b.wb, nl = Math.hypot(nx, ny); return [b.wx + b.wa * ex + nx / nl * off, b.wy + b.wb * ey + ny / nl * off]; }
    function wz(an) { var p = wPt(an, 0); return hT(p[0], p[1]); }
    var lightsB = new Bulbs(), warm = C('#ffd9a0');
    for (i = 0; i < NWALL; i++) {
      var an0 = TAU * i / NWALL, an1 = TAU * (i + 1) / NWALL, anm = (an0 + an1) / 2, dGate = Math.abs(Math.atan2(Math.sin(anm - ga), Math.cos(anm - ga)));
      var arcLen = Math.hypot(b.wa, b.wb) * Math.SQRT1_2 * (an1 - an0);
      var gate = dGate * b.wb < gw;
      var o0 = wPt(an0, -wt / 2), o1 = wPt(an1, -wt / 2), e0 = wPt(an0, wt / 2), e1 = wPt(an1, wt / 2), zb0 = wz(an0) - 3, zb1 = wz(an1) - 3, zt0 = wz(an0) + wh, zt1 = wz(an1) + wh;
      var hb0 = gate ? zt0 - 2.2 : zb0, hb1 = gate ? zt1 - 2.2 : zb1;
      ab.quad(P(e0[0], e0[1], hb0), P(e1[0], e1[1], hb1), P(e1[0], e1[1], zt1), P(e0[0], e0[1], zt0), ST, [0.55, 0.55, 0.08, 0.08]);
      ab.quad(P(o0[0], o0[1], hb0), P(o1[0], o1[1], hb1), P(o1[0], o1[1], zt1), P(o0[0], o0[1], zt0), mul(ST, 0.92), [0.4, 0.4, 0.15, 0.15]);
      ab.quad(P(o0[0], o0[1], zt0), P(o1[0], o1[1], zt1), P(e1[0], e1[1], zt1), P(e0[0], e0[1], zt0), mul(ST, 0.9), 0.1);
      if (gate) ab.quad(P(o0[0], o0[1], hb0), P(o1[0], o1[1], hb1), P(e1[0], e1[1], hb1), P(e0[0], e0[1], hb0), mul(ST, 0.7), 0.6);
      if (i % 2 === 0) { var mp = wPt(anm, wt / 2 - 0.4); ab.box(mp[0], mp[1], arcLen * 0.9, 0.8, Math.atan2(e1[1] - e0[1], e1[0] - e0[0]), (zt0 + zt1) / 2, (zt0 + zt1) / 2 + 1.1, ST, 0.2, 0.15); }
      if (i % 2 === 1) { var lp = wPt(anm, wt / 2 + 0.05); lightsB.add(lp[0], lp[1], (zt0 + zt1) / 2 + 0.6, warm, 0.2); }
    }
    var NT = WL['塔の数'], TR = WL['塔の半径'];
    for (i = 0; i < NT; i++) {
      var an = ga + TAU * (i + 0.5) / NT, p = wPt(an, 0), zz = hT(p[0], p[1]);
      if (Math.abs(Math.atan2(Math.sin(an - ga), Math.cos(an - ga))) < 0.2) continue;
      ab.cyl(p[0], p[1], TR, TR * 0.92, zz - 3, zz + wh + 3, 12, ST2, 0.8, 0.12, false);
      ab.cyl(p[0], p[1], TR * 1.05, TR * 1.05, zz + wh + 3, zz + wh + 4, 12, ST, 0.3, 0.25, true);
      if (i % 2) ab.cyl(p[0], p[1], TR * 1.1, 0.1, zz + wh + 4, zz + wh + 4 + TR * 1.6, 12, RF, 0.15, 0.1, false);
    }
    // 門の両がわの塔(大きい)
    [-1, 1].forEach(function (s) {
      var an = ga + s * (gw / b.wb + 0.07), p = wPt(an, 0), zz = hT(p[0], p[1]);
      ab.cyl(p[0], p[1], 4.4, 4.0, zz - 3, zz + wh + 6, 12, ST2, 0.9, 0.12, false);
      ab.cyl(p[0], p[1], 4.7, 0.1, zz + wh + 6, zz + wh + 13, 12, RF, 0.2, 0.1, false);
    });
    ab.mesh(stoneMat('abbey', M['夜の灯り'], 0.7, MATS.stoneT));
    var glM = new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide });
    var glMesh = gl.mesh(glM, false); glMesh.castShadow = false;
    NIGHTFN.push(function (n) { glM.color.setScalar(0.13 + 1.35 * n); });
    // 金の像(羽を広げた天使の形)
    var gd = new Bld(), sx = tx0, sy = cy;
    gd.cyl(sx, sy, 0.15, 0.15, tip - 0.5, tip + 0.3, 6, GOLD, 1, 1);
    gd.cyl(sx, sy, 0.55, 0.25, tip + 0.3, tip + 2.6, 8, GOLD, 1, 1, false);
    gd.cyl(sx, sy, 0.3, 0.3, tip + 2.6, tip + 3.1, 8, GOLD, 1, 1, true);
    [-1, 1].forEach(function (s) { gd.tri(P(sx, sy, tip + 2.3), P(sx + s * 1.6, sy + 0.1, tip + 3.4), P(sx + s * 0.4, sy, tip + 1.2), GOLD, GOLD, GOLD, 1, 1, 1); });
    gd.box(sx + 0.35, sy, 0.08, 0.08, 0, tip + 2.2, tip + 4.4, GOLD, 1, 1);   // 剣
    var gdM = new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 80, specular: 0xffe7a0, emissive: new THREE.Color('#ffb84a'), emissiveMap: MATS.ramp, emissiveIntensity: 0, side: THREE.DoubleSide }); H.glow(gdM, 1.6); gdM.userData.always = 0.15;
    gd.mesh(gdM, false);
    // 城壁の電球(クリスマス)
    if (S.ar.fuyu) {
      for (i = 0; i < 40; i++) { var ra = 0.5 + 0.5 * Math.sin(i), sp2 = tz1 + SPH * (i / 40); lightsB.add(tx0 + (TW[0] * 0.42) * (1 - i / 40) * Math.cos(i * 1.3), cy + (TW[0] * 0.42) * (1 - i / 40) * Math.sin(i * 1.3), sp2, C('#ffe9b0'), 0.22); }
      lightsB.points();
    }
    var inside = false;
    TICKS.push(function () { var p = H.getPos(); if (!p || p.view !== 'walk') return; var ex = (p.x - b.wx) / b.wa, ey = (p.y - b.wy) / b.wb, now = ex * ex + ey * ey < 1; if (now && !inside) H.hint('⛪ 岬の修道院 ・ てっぺんに金の天使'); inside = now; });
  }

  // ================= 島に差しこむ =================
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: '名所',
    replacesArena: true,
    build: function (host) { H = host; THREE = host.THREE; HTF = host.hTerrain; if (D && !built) buildAll(); },
    night: function (n) { if (built) setNight(n); },
    tick: function (dt, tt) { if (!built) return; for (var i = 0; i < TICKS.length; i++) { try { TICKS[i](dt, tt); } catch (e) { console.error('名所 tick', e); TICKS.splice(i, 1); i--; } } },
    walk: function (x, y, gg) { if (!built) return null; var r = arWalk(x, y, gg); if (r !== null) return r; r = teWalk(x, y, gg); if (r !== null) return r; r = flWalk(x, y, gg); if (r !== null) return r; return abWalk(x, y, gg); },
    ground: function (x, y, gg) { if (!built) return null; var r = arGround(x, y, gg); if (r !== null) return r; r = teGround(x, y, gg); if (r !== null) return r; return flGround(x, y, gg); },
    noTree: noTree,
    info: function () { return { tri: TRI, parts: { arena: S['tri_円形劇場'], temple: S['tri_神殿'], mills: S['tri_風車と花畑'], balloons: S['tri_熱気球'], abbey: S['tri_修道院'] }, flowers: S.flowerTri }; }
  });
  window.OBRA_meisho = function () { return { S: S, D: D, info: window.OBRA_PLUGINS.filter(function (q) { return q.name === '名所'; })[0].info() }; };
})();
