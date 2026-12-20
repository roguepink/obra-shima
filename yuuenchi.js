/* オブラ・エテルナ あそびの島 パルケ・アレグリア(遊園地)(2026-11-30 遊園地の係)
   ノブさん「遊園地のような部分も 島の別の部分で作り上げたい。アトラクション的なものも多く用意して、かなりポップな感じで 楽しいイメージ。
     各種イベントを用意したいので 飾り付けもできる形で。島を海へ出してよい。そこから入口を作って。美しい形よりも 面白さとポップさを大事に」
   ・場所: 島の南東の海へ出した はなれ島(だ円・ふちは花びらの波)。もとの島とは「にじの橋」でつながる。
   ・名前・形・キャラクターは ぜんぶオリジナル(実在の遊園地やキャラクターに似せない)。マスコットは しずくの形の「アレグ」と「リア」(手は2本)。
   ・乗れるもの(近づくと「乗る」ボタン): 観覧車・コースター・フリーフォール・メリーゴーラウンド・空中ブランコ・コーヒーカップ・海ぞく船・ゴーカート・気球
     中に入れるもの: おばけのやかた・かがみの迷路。ほかに 噴水・ステージ・屋台・パレードの山車。
   ・夜は 電球(点)とネオン。ときどき花火(点・音なし)。
   ・飾りを置ける場所は window.OBRA_yuuenchi().spots で外から読める(季節の飾りは kazari/shima_xmas.json の「あそびの島」)。
   数字・色・位置は 設計図 sekkeizu/machi/yuuenchi.json。島の土地は dougu/dodai_land.py が作る。
   座標: データは x=東・y=北・z=高さ。three.js では (x, 高さ, -y)。向き(度)は 北=0・東=90(時計回り)。
   古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。 */
(function () {
  'use strict';
  var D = null, H = null, THREE = null, built = false, NIGHT = 0, TAU = Math.PI * 2, D2R = Math.PI / 180;
  if (window.fetch) {
    fetch('yuuenchi.json').then(function (r) { if (!r.ok) throw new Error('yuuenchi.json'); return r.json(); })
      .then(function (j) { D = j; if (H && !built) start(); })
      .catch(function (e) { console.error('あそびの島の設計図', e); });
  }

  // ================= 小さな道具 =================
  function g(o, k, d) { return o && o[k] !== undefined && o[k] !== null ? o[k] : d; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  var CCACHE = {};
  // 形の色: この島は 色の自動変換を切っている(mukashi.js)ので、sRGB → リニアに直して使う(京都・タワーと同じ。白っぽくならない)
  function C(h) { if (!CCACHE[h]) { var c = new THREE.Color(h); c.convertSRGBToLinear(); CCACHE[h] = [c.r, c.g, c.b]; } return CCACHE[h]; }
  function CS(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }          // 電球の色(光るので そのまま)
  function mulc(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function mixc(a, b, t) { return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; }
  function wrapPi(a) { return ((a + Math.PI) % TAU + TAU) % TAU - Math.PI; }
  var _v, _n3, _q, _e, _s, _p, _m4, _q2, _v2, _v3, rnd = mulberry(1130);
  var TRI = 0, NB = 0;

  // ---------- まとめて作る形(three.js の形を 色つきで1つにまとめる) ----------
  function Bag() { this.p = []; this.n = []; this.c = []; this.i = []; this.nv = 0; }
  // col = [r,g,b] か、形の中の位置 (x, y, z) から色を返す関数
  Bag.prototype.add = function (geo, M, col) {
    var fn = typeof col === 'function', cc = col, k;
    if (fn && geo.index) { var g2 = geo.toNonIndexed(); geo.dispose(); geo = g2; }     // 色の関数のときは 三角形ごとに色をつける(しまが にじまない)
    var pa = geo.attributes.position, na = geo.attributes.normal, ix = geo.index;
    _n3.getNormalMatrix(M);
    for (k = 0; k < pa.count; k++) {
      if (fn && k % 3 === 0) { cc = col((pa.getX(k) + pa.getX(k + 1) + pa.getX(k + 2)) / 3, (pa.getY(k) + pa.getY(k + 1) + pa.getY(k + 2)) / 3, (pa.getZ(k) + pa.getZ(k + 1) + pa.getZ(k + 2)) / 3); }
      _v.fromBufferAttribute(pa, k);
      _v.applyMatrix4(M); this.p.push(_v.x, _v.y, _v.z);
      _v.fromBufferAttribute(na, k).applyMatrix3(_n3).normalize(); this.n.push(_v.x, _v.y, _v.z);
      this.c.push(cc[0], cc[1], cc[2]);
    }
    if (ix) for (k = 0; k < ix.count; k++) this.i.push(ix.getX(k) + this.nv); else for (k = 0; k < pa.count; k++) this.i.push(k + this.nv);
    this.nv += pa.count; geo.dispose();
  };
  Bag.prototype.geo = function () {
    var gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    gg.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    gg.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    gg.setIndex(this.nv > 65535 ? new THREE.Uint32BufferAttribute(this.i, 1) : new THREE.Uint16BufferAttribute(this.i, 1));
    gg.computeBoundingSphere(); TRI += this.i.length / 3;
    this.p = []; this.n = []; this.c = []; // 2026-12-21 組み立ての材料は もう使わないので捨てる(スマホの記憶のため)
    return gg;
  };
  Bag.prototype.mesh = function (mat, parent, noShadow) {
    if (!this.nv) return null;
    var m = new THREE.Mesh(this.geo(), mat); m.castShadow = !noShadow; m.receiveShadow = true; if (parent) parent.add(m); return m;
  };
  // 位置は データの向き(x 東・y 北・z 高さ)。大きさ sx 東西・sy 南北・sz 高さ。yaw は 上から見て 左回り(ラジアン)
  function mat(x, y, z, sx, sy, sz, yaw, pitch, roll) { _e.set(pitch || 0, yaw || 0, roll || 0, 'YXZ'); _q.setFromEuler(_e); return new THREE.Matrix4().compose(_p.set(x, z, -y), _q, _s.set(sx, sz, sy)); }
  function box(B, x, y, z, sx, sy, sz, col, yaw, pitch, roll) { B.add(new THREE.BoxGeometry(1, 1, 1), mat(x, y, z, sx, sy, sz, yaw, pitch, roll), col); }
  function cyl(B, x, y, z0, r0, r1, h, col, n, open) { B.add(new THREE.CylinderGeometry(r1, r0, h, n || 10, typeof col === 'function' ? Math.max(1, Math.round(h / 0.3)) : 1, !!open), mat(x, y, z0 + h / 2, 1, 1, 1), col); }
  function ball(B, x, y, z, rx, ry, rz, col, ws, hs, yaw) { B.add(new THREE.SphereGeometry(1, ws || 10, hs || 7), mat(x, y, z, rx, ry, rz, yaw), col); }
  function rod(B, a, b, r, col, n, r2) {
    _v.set(a[0], a[2], -a[1]); _v2.set(b[0], b[2], -b[1]); _v3.subVectors(_v2, _v); var L = _v3.length(); if (L < 1e-6) return;
    _q.setFromUnitVectors(_p.set(0, 1, 0), _v3.multiplyScalar(1 / L));
    B.add(new THREE.CylinderGeometry(r2 === undefined ? r : r2, r, L, n || 6, 1, true), new THREE.Matrix4().compose(_v.add(_v2).multiplyScalar(0.5), _q, _s.set(1, 1, 1)), col);
  }
  // 輪(軸の向き ax: 'z' = 水平にねる / 'x' = 東西の軸に立つ / 'y' = 南北の軸に立つ)
  function torus(B, x, y, z, R, r, col, ax, rs, ts, arc) {
    var M = mat(x, y, z, 1, 1, 1);
    if (ax === 'z') M.multiply(_m4.makeRotationX(-Math.PI / 2)); else if (ax === 'x') M.multiply(_m4.makeRotationY(Math.PI / 2));
    B.add(new THREE.TorusGeometry(R, r, rs || 6, ts || 24, arc || TAU), M, col);
  }
  function lathe(B, x, y, z, pts, s, col, n) { var a = []; pts.forEach(function (q) { a.push(new THREE.Vector2(q[0] * s, q[1] * s)); }); B.add(new THREE.LatheGeometry(a, n || 12), mat(x, y, z, 1, 1, 1), col); }
  // 色のしま(角度で色を変える): 上から見た角度を n こに分けて、色の一覧を順に
  function stripeA(cols, n) { return function (x, y, z) { var a = Math.atan2(z, x); return cols[((Math.floor((a / TAU + 0.5) * n) % cols.length) + cols.length) % cols.length]; }; }
  function stripeY(cols, w) { return function (x, y, z) { return cols[((Math.floor(y / w) % cols.length) + cols.length) % cols.length]; }; }
  function grp(x, y, z, deg, parent) { var G = new THREE.Group(); G.position.set(x, z, -y); G.rotation.y = -(deg || 0) * D2R; (parent || ROOT).add(G); return G; }
  function l2w(x0, y0, deg, lx, ly) { var a = -(deg || 0) * D2R, c = Math.cos(a), s = Math.sin(a); return [x0 + lx * c - ly * s, y0 + lx * s + ly * c]; }

  // ---------- 材料 ----------
  var matS, matG, matGA, matSign, matGlass, ROOT, KOMONO, GLOWM = [];
  function glowMat(k, always) {
    var m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: always || 0 });
    m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); };
    m.customProgramCacheKey = function () { return 'yuuenchi-glow'; };
    m.userData.always = always || 0; H.glow(m, k); GLOWM.push(m); return m;
  }

  // ---------- 看板(字の絵を1まいにまとめる) ----------
  var SIGN = { cv: null, cx: null, n: 0, map: {}, p: [], nn: [], u: [], i: [], nv: 0, COLS: 2, ROWS: 20, CW: 512, CH: 128 };
  var FONT = '"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP","Yu Gothic",sans-serif';
  function rrect(c, x, y, w, h, r) { c.beginPath(); c.moveTo(x + r, y); c.lineTo(x + w - r, y); c.quadraticCurveTo(x + w, y, x + w, y + r); c.lineTo(x + w, y + h - r); c.quadraticCurveTo(x + w, y + h, x + w - r, y + h); c.lineTo(x + r, y + h); c.quadraticCurveTo(x, y + h, x, y + h - r); c.lineTo(x, y + r); c.quadraticCurveTo(x, y, x + r, y); c.closePath(); }
  function signSlot(text, bg) {
    var key = text + '|' + bg; if (SIGN.map[key] !== undefined) return SIGN.map[key];
    if (!SIGN.cv) { SIGN.cv = document.createElement('canvas'); SIGN.cv.width = SIGN.COLS * SIGN.CW; SIGN.cv.height = SIGN.ROWS * SIGN.CH; SIGN.cx = SIGN.cv.getContext('2d'); }
    var k = SIGN.n++, c = SIGN.cx, x0 = (k % SIGN.COLS) * SIGN.CW, y0 = Math.floor(k / SIGN.COLS) * SIGN.CH, w = SIGN.CW, h = SIGN.CH;
    if (k >= SIGN.COLS * SIGN.ROWS) { SIGN.n--; return 0; }
    c.fillStyle = '#ffffff'; rrect(c, x0 + 3, y0 + 3, w - 6, h - 6, 30); c.fill();
    c.fillStyle = bg; rrect(c, x0 + 11, y0 + 11, w - 22, h - 22, 24); c.fill();
    var fs = 76; c.textAlign = 'center'; c.textBaseline = 'middle';
    do { c.font = 'bold ' + fs + 'px ' + FONT; fs -= 4; } while (c.measureText(text).width > w - 56 && fs > 20);
    c.lineJoin = 'round'; c.lineWidth = 9; c.strokeStyle = 'rgba(40,20,60,0.55)'; c.strokeText(text, x0 + w / 2, y0 + h / 2 + 3);
    c.fillStyle = '#ffffff'; c.fillText(text, x0 + w / 2, y0 + h / 2 + 3);
    SIGN.map[key] = k; return k;
  }
  // 看板の板(まん中 x,y,z・幅 w・高さ h・正面の向き deg。two = うらにも字)。SG = 位置をためる入れ物(グループごと)
  function SignBag() { this.p = []; this.n = []; this.u = []; this.i = []; this.nv = 0; }
  SignBag.prototype.mesh = function (parent) {
    if (!this.nv) return null; var gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); gg.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(this.u, 2)); gg.setIndex(this.i);
    TRI += this.i.length / 3; var m = new THREE.Mesh(gg, matSign); parent.add(m); return m;
  };
  function sign(SG, text, bg, x, y, z, w, h, deg, two) {
    var k = signSlot(text, bg), u0 = (k % SIGN.COLS) / SIGN.COLS, v1 = 1 - Math.floor(k / SIGN.COLS) / SIGN.ROWS, u1 = u0 + 1 / SIGN.COLS, v0 = v1 - 1 / SIGN.ROWS;
    var a = deg * D2R, fx = Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = -Math.sin(a);
    [1, -1].forEach(function (sd) {
      if (sd < 0 && !two) return;
      var ox = fx * 0.04 * sd, oy = fy * 0.04 * sd, lx = -rx * w / 2 * sd, ly = -ry * w / 2 * sd;      // 正面から見て 左はし
      var P4 = [[x + ox + lx, y + oy + ly, z - h / 2], [x + ox - lx, y + oy - ly, z - h / 2], [x + ox - lx, y + oy - ly, z + h / 2], [x + ox + lx, y + oy + ly, z + h / 2]];
      // 正面(fx,fy)から見ると、看板の右手(rx,ry)は 見る人の左になる → 字が裏返らないよう 左はし = +右手
      var UV = [[u1, v0], [u0, v0], [u0, v1], [u1, v1]];
      P4.forEach(function (q, n) { SG.p.push(q[0], q[2], -q[1]); SG.n.push(fx * sd, 0, -fy * sd); SG.u.push(UV[n][0], UV[n][1]); });
      SG.i.push(SG.nv, SG.nv + 1, SG.nv + 2, SG.nv, SG.nv + 2, SG.nv + 3); SG.nv += 4;
    });
  }

  // ---------- 電球(点)。xmas.js・kazari_shima.js と同じしくみ ----------
  // 種類: 0 = ゆらぐ / 1 = 線にそって光が走る / 3 = ずっと明るい / 4 = ゆっくり息をする / 6 = ネオン(ちらつく)
  var PMAT = null, PU = null, PTS = [], tmpV2 = null;
  function Bulbs() { this.p = []; this.c = []; this.i = []; this.e = []; this.sp = 1; }
  Bulbs.prototype.add = function (x, y, z, c, sz, kind, s) { this.p.push(x, z, -y); this.c.push(c[0], c[1], c[2]); this.i.push(sz || 0.2, rnd(), kind || 0, s || 0); this.e.push(this.sp, 0); };
  Bulbs.prototype.strand = function (pts, sp, col, sz, kind) {
    var acc = 0, next = 0, sp0 = this.sp, n = 0; this.sp = sp;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], L = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      while (next <= acc + L) { var t = L > 0 ? (next - acc) / L : 0; this.add(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), typeof col === 'function' ? col(n, next) : col, sz, kind, next); next += sp; n++; }
      acc += L;
    }
    this.sp = sp0;
  };
  Bulbs.prototype.points = function (parent) {
    if (!this.p.length) return null;
    var gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); gg.setAttribute('aCol', new THREE.Float32BufferAttribute(this.c, 3));
    gg.setAttribute('aInf', new THREE.Float32BufferAttribute(this.i, 4)); gg.setAttribute('aEx', new THREE.Float32BufferAttribute(this.e, 2));
    gg.computeBoundingSphere(); if (gg.boundingSphere) gg.boundingSphere.radius += 6;
    var pt = new THREE.Points(gg, PMAT); pt.visible = false; pt.renderOrder = 5; PTS.push(pt); NB += this.p.length / 3; (parent || ROOT).add(pt); return pt;
  };
  function makeBulbMat() {
    PU = { uTime: { value: 0 }, uScale: { value: 800 }, uOn: { value: 0 }, uMinPx: { value: 1.5 }, uMaxPx: { value: 60 }, uFogC: { value: new THREE.Color(0x0c1530) }, uFogN: { value: 260 }, uFogF: { value: 2200 } };
    return new THREE.ShaderMaterial({
      uniforms: PU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uTime, uScale, uOn, uMinPx, uMaxPx, uFogN, uFogF;',
        'attribute vec3 aCol; attribute vec4 aInf; attribute vec2 aEx;',
        'varying vec3 vCol; varying float vA; varying float vFog; varying float vK;',
        'void main(){',
        '  float sz = aInf.x, ph = aInf.y, kd = aInf.z, s = aInf.w, b;',
        '  if (kd < 0.5) b = 0.75 + 0.25 * sin(uTime * (1.2 + ph * 2.6) + ph * 40.0);',
        '  else if (kd < 1.5) b = 0.35 + 0.95 * pow(0.5 + 0.5 * sin(s * 0.9 - uTime * 4.0), 3.0);',
        '  else if (kd < 3.5) b = 1.15 + 0.15 * sin(uTime * 2.0 + ph * 6.0);',
        '  else if (kd < 4.5) b = 0.75 + 0.35 * sin(uTime * 0.9 + ph * 6.3);',
        '  else b = 0.9 + 0.14 * sin(uTime * 8.0 + ph * 30.0) * sin(uTime * 5.3 + ph * 11.0);',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(-mv.z, 0.1);',
        '  float px = sz * uScale / d;',
        '  vA = uOn * clamp(px / uMinPx, 0.6, 1.0) * clamp(aEx.x * uScale / d / uMinPx, 0.35, 1.0) * 1.15;',
        '  gl_PointSize = clamp(px * 4.6, uMinPx * 1.3, uMaxPx); vK = clamp((gl_PointSize - uMinPx) / (5.0 * uMinPx), 0.0, 1.0);',
        '  vCol = aCol * b; vFog = smoothstep(uFogN, uFogF, d) * 0.55;',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogC; varying vec3 vCol; varying float vA; varying float vFog; varying float vK;',
        'void main(){',
        '  vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;',
        '  float core = exp(-r2 * mix(1.2, 22.0, vK)), halo = exp(-r2 * mix(1.0, 4.5, vK)) * 0.32 * (1.0 - r2);',
        '  vec3 c = vCol * halo + mix(vCol, vec3(1.0), 0.2) * core * 0.95;',
        '  c = mix(c, uFogC * (core + halo), vFog);',
        '  gl_FragColor = vec4(c * vA * 1.25, 1.0);',
        '}'].join('\n')
    });
  }

  // ================= 島の形・橋・歩ける所 =================
  var CX, CY, RA, RB, NW, DP, DZ, BR = null, POP, FLOORC, EC, TICKS = [], RIDES = [], ATT = {}, SPOTS = {};
  // k = ふちを 1 としたときの 中心からの割合。2026-12-14: 前は (k || 1) で、k = 0(まん中)が ふち(1)になっていた →
  //   床のいちばん内がわの輪が「ふちから まん中近くまで」の 裏返しの大きな輪になり、ほかの床と同じ高さで重なって チカチカしていた
  function rimPt(th, k) { var f = (1 + DP * Math.cos(NW * th)) * (k === undefined ? 1 : k); return [CX + RA * f * Math.cos(th), CY + RB * f * Math.sin(th)]; }
  // 床のふちから 内がわへ 何m か(だいたい。外はマイナス)。dodai_land.py の Y_IN と同じ式
  function inM(x, y) { var u = (x - CX) / RA, v = (y - CY) / RB, th = Math.atan2(v, u); return (1 + DP * Math.cos(NW * th) - Math.sqrt(u * u + v * v)) * Math.hypot(RA * Math.cos(th), RB * Math.sin(th)); }
  function brTL(x, y) { var dx = x - BR.ax, dy = y - BR.ay; return [(dx * BR.ux + dy * BR.uy) / BR.L, -dx * BR.uy + dy * BR.ux]; }
  function brZ(t) { t = clamp(t, 0, 1); return BR.za + (DZ - BR.za) * t + BR.bul * Math.sin(Math.PI * t); }
  // 通れない所(円と四角)を マス目に入れておく
  var BLK = [], GRID = {}, GC = 6;
  function blkC(x, y, r) { BLK.push({ x: x, y: y, r: r + 0.3 }); }
  function blkR(x, y, w, d, deg) { var a = -(deg || 0) * D2R; BLK.push({ x: x, y: y, hw: w / 2 + 0.3, hd: d / 2 + 0.3, c: Math.cos(a), s: Math.sin(a), r: Math.hypot(w, d) / 2 + 0.4 }); }
  function gkey(i, j) { return (i + 4000) * 8192 + (j + 4000); }
  function gridBuild() { GRID = {}; BLK.forEach(function (b) { for (var i = Math.floor((b.x - b.r) / GC); i <= Math.floor((b.x + b.r) / GC); i++) for (var j = Math.floor((b.y - b.r) / GC); j <= Math.floor((b.y + b.r) / GC); j++) { var k = gkey(i, j); (GRID[k] = GRID[k] || []).push(b); } }); }
  function blocked(x, y) {
    var a = GRID[gkey(Math.floor(x / GC), Math.floor(y / GC))]; if (!a) return false;
    for (var i = 0; i < a.length; i++) { var b = a[i], dx = x - b.x, dy = y - b.y; if (b.hw === undefined) { if (dx * dx + dy * dy < b.r * b.r) return true; } else { var u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c; if (Math.abs(u) < b.hw && Math.abs(v) < b.hd) return true; } }
    return false;
  }
  // 道も木も 入れない所(建物の中 = 四角)と、木だけ入れない所(乗り場のホーム = 太い線)。2026-12-14
  var FORB = [], NOTREE = [];
  function forbidR(x, y, w, d, deg) { var a = -(deg || 0) * D2R; FORB.push({ x: x, y: y, hw: w / 2, hd: d / 2, c: Math.cos(a), s: Math.sin(a) }); }
  function inForb(x, y, m) { for (var i = 0; i < FORB.length; i++) { var b = FORB[i], dx = x - b.x, dy = y - b.y, u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c; if (Math.abs(u) < b.hw + m && Math.abs(v) < b.hd + m) return true; } return false; }
  var RIDING = null;
  function walk(x, y, gg) {
    if (RIDING) return false;                                   // 乗り物に乗っている間は 動かされる
    if (x < CX - RA - 110 || x > CX + RA + 20 || y < CY - RB - 20 || y > CY + RB + 80) return null;
    var q = brTL(x, y), t = q[0], lat = Math.abs(q[1]), hw = BR.w / 2;
    if (t > -0.004 && t < 1 + 7 / BR.L && lat < hw + 2.2) {
      if (gg !== undefined && t < 1 && gg < brZ(t) - 2.4) return null;    // 橋の下の砂浜を歩いている
      if (lat < hw - 0.38) return !blocked(x, y);                   // 2026-12-14 手すりの柱(はしから 0.25m・太さ 0.09m)の すぐ手前まで歩ける(前は 0.55m 手前で止まり、道のはしが せまかった)。2026-11-30 前は t>=0 だけで、橋のはしの手前 0.36m が 歩けない すき間になっていた(30cm ずつ歩くと 引っかかった)
      if (t > 0.02 && t < 1) return false;                        // 橋の手すり
    }
    var m = inM(x, y);
    if (m < -16) return null;
    if (m < 1.4) return false;                                   // 岸壁の手すりの外(海)
    return !blocked(x, y);
  }
  function ground(x, y, gg) {
    if (RIDING) return RIDING.g;
    if (x < CX - RA - 110 || x > CX + RA + 20 || y < CY - RB - 20 || y > CY + RB + 80) return null;
    var q = brTL(x, y), t = q[0];
    if (t > -0.004 && t < 1 && Math.abs(q[1]) < BR.w / 2 + 0.2) { var zb = brZ(t); if (gg !== undefined && gg < zb - 2.4) return null; return zb; }
    if (t >= 1 && t < 1 + 7 / BR.L && Math.abs(q[1]) < BR.w / 2 + 0.2) return DZ;     // 橋のはしと床のふちのあいだ
    return inM(x, y) > 0 ? DZ : null;
  }

  // 三角形をじかに足す(データの向き [x, y, z])
  Bag.prototype.tri = function (a, b, c, col) {
    var ax = a[0], ay = a[2], az = -a[1], bx = b[0], by = b[2], bz = -b[1], cx = c[0], cy = c[2], cz = -c[1];
    var ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
    var nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, l = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
    this.p.push(ax, ay, az, bx, by, bz, cx, cy, cz);
    for (var k = 0; k < 3; k++) { this.n.push(nx / l, ny / l, nz / l); this.c.push(col[0], col[1], col[2]); }
    this.i.push(this.nv, this.nv + 1, this.nv + 2); this.nv += 3;
  };
  Bag.prototype.quad = function (a, b, c, d, col) { this.tri(a, b, c, col); this.tri(a, c, d, col); };
  // 輪の帯(中心 cx, cy・半径 r0〜r1・高さ z)。colf(番号) で色
  function ann(B, cx, cy, r0, r1, n, colf, z) {
    for (var j = 0; j < n; j++) {
      var t0 = j / n * TAU, t1 = (j + 1) / n * TAU, c0 = Math.cos(t0), s0 = Math.sin(t0), c1 = Math.cos(t1), s1 = Math.sin(t1), cc = colf(j);
      B.quad([cx + r0 * c0, cy + r0 * s0, z], [cx + r1 * c0, cy + r1 * s0, z], [cx + r1 * c1, cy + r1 * s1, z], [cx + r0 * c1, cy + r0 * s1, z], cc);
    }
  }
  // 輪(トーラス)を 好きな向きに: 輪の面の正面が データの向き (fx, fy) を向く。a0 = 弧の始まり(0 で ∩、π で ∪)
  function torusF(B, x, y, z, R, r, col, fx, fy, arc, a0, rs, ts) {
    var M = new THREE.Matrix4().compose(_p.set(x, z, -y), _q.setFromAxisAngle(_v3.set(0, 1, 0), Math.atan2(fx, -fy)), _s.set(1, 1, 1));
    if (a0) M.multiply(_m4.makeRotationZ(a0));
    B.add(new THREE.TorusGeometry(R, r, rs || 6, ts || 20, arc || TAU), M, col);
  }
  function catPts(a, b, sag, n) { var o = []; for (var i = 0; i <= n; i++) { var t = i / n; o.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - sag * 4 * t * (1 - t)]); } return o; }
  function white(c, k) { return mixc(c, [1, 1, 1], k); }

  // ================= 組み立て =================
  var GATE, SU, SR, SL, PC, PR, RINGR, SG, READY = false, OK = false, MS = 0, FLOATS = [], JETS = null, GHOSTS = null, GHOST0 = [], BOBS = [], FIRE = null, matFloor, matJet, SPOTOUT = null;
  // 床の層(高さ と polygonOffset)。LB = 層ごとの まとめ袋(さいごに 1つずつ形にする = 描く回数が ふえない)
  var LB = null, LZ = { f: 0.06, o: 0.07 }, LU = { f: -4, o: -6 };
  function layerMat(units) { return new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: units }); }
  function lz(k) { return DZ + LZ[k]; }
  function SP(s, lat) { return [GATE[0] + SU[0] * s + SR[0] * lat, GATE[1] + SU[1] * s + SR[1] * lat]; }
  function hdg(dx, dy) { return Math.atan2(dx, dy) / D2R; }          // データの向き → 度(北 = 0・東 = 90)
  function yawTo(fx, fy, tx, ty) { return Math.atan2(-(tx - fx), ty - fy); }   // three.js の向き(島の歩く向き)
  function start() {
    if (built || !D || !H) return; built = true;
    var t0 = performance.now();
    try { buildAll(); OK = true; } catch (e) { console.error('あそびの島', e); }
    MS = Math.round(performance.now() - t0);
    setNight(NIGHT);
    console.log('あそびの島', JSON.stringify({ 三角形: Math.round(TRI), 電球: NB, 乗り物: RIDES.length, ms: MS }));
  }
  function buildAll() {
    _v = new THREE.Vector3(); _v2 = new THREE.Vector3(); _v3 = new THREE.Vector3(); _n3 = new THREE.Matrix3(); _q = new THREE.Quaternion(); _q2 = new THREE.Quaternion();
    _e = new THREE.Euler(); _s = new THREE.Vector3(); _p = new THREE.Vector3(); _m4 = new THREE.Matrix4();
    var I = D['島']; CX = I['中心'][0]; CY = I['中心'][1]; RA = I['半径'][0]; RB = I['半径'][1]; NW = I['ふちの波']['数']; DP = I['ふちの波']['深さ']; DZ = I['床の高さ'];
    POP = D['色']['ポップ'].map(C); FLOORC = D['色']['床'].map(C); EC = D['色']['電球'].map(CS);
    ROOT = new THREE.Group(); ROOT.name = 'yuuenchi'; H.scene.add(ROOT);
    KOMONO = new THREE.Group(); KOMONO.name = 'yuuenchi-komono'; ROOT.add(KOMONO);
    matS = new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide });
    // 床にかさねる模様は 層に分ける(2026-12-14 チカチカ直し)。下から: 床 → 色の道 → 模様(通り・広場・輪・コース・建物の床・星・木の輪)。
    //   同じ層の中では 色のちがう面が 重ならないように作り(色の道どうしは 同じ色なので 重なってよい)、層どうしは 高さを 0.5cm ずつ と polygonOffset で 必ず上の層が勝つ(遠くからでも ちらつかない)
    matFloor = layerMat(-2); LB = { f: new Bag(), o: new Bag() };
    matG = glowMat(0.9); matGA = glowMat(0.9, 0.6);
    PMAT = makeBulbMat(); SG = new SignBag();
    var bp = D['橋']['点'];
    BR = { ax: bp[0][0], ay: bp[0][1], bx: bp[1][0], by: bp[1][1], w: D['橋']['幅'], bul: D['橋']['ふくらみ'] };
    BR.L = Math.hypot(BR.bx - BR.ax, BR.by - BR.ay); BR.ux = (BR.bx - BR.ax) / BR.L; BR.uy = (BR.by - BR.ay) / BR.L; BR.za = H.hTerrain(BR.ax, BR.ay);
    GATE = [BR.bx + BR.ux * 5, BR.by + BR.uy * 5];
    PC = D['広場']['中心']; PR = D['広場']['半径']; RINGR = D['広場']['パレードの道の半径'];
    var dl = Math.hypot(PC[0] - GATE[0], PC[1] - GATE[1]); SU = [(PC[0] - GATE[0]) / dl, (PC[1] - GATE[1]) / dl]; SR = [SU[1], -SU[0]]; SL = dl - RINGR - 3.5;
    EC0 = D['飾りを置ける場所']['イベントの広場'];
    ROADS.push({ k: 'line', pts: [[BR.ax + BR.ux * 5, BR.ay + BR.uy * 5], [BR.bx, BR.by]], w: BR.w, name: 'にじの橋' });
    ROADS.push({ k: 'line', pts: [SP(-5, 0), SP(SL, 0)], w: 9, name: 'にじいろ通り' });
    ROADS.push({ k: 'ring', c: PC.slice(), r0: 0, r1: RINGR + 3.9, name: '広場とパレードの道' });
    ROADS.push({ k: 'ring', c: EC0['中心'].slice(), r0: 0, r1: EC0['半径'], name: 'イベントの広場' });
    var parts = [['床', buildFloor], ['岸壁', buildWall], ['橋', buildBridge], ['門', buildGate], ['通り', buildStreet], ['広場', buildPlaza], ['パレード', buildParade]];
    parts.forEach(function (p) { var t1 = TRI; try { p[1](); } catch (e) { console.error('あそびの島', p[0], e); } TRI_PART[p[0]] = Math.round(TRI - t1); });
    var MK = { '観覧車': rideWheel, 'コースター': rideCoaster, 'フリーフォール': rideFall, 'メリーゴーラウンド': rideMerry, '空中ブランコ': rideSwing, 'コーヒーカップ': rideCup,
      'バイキング': rideShip, 'ゴーカート': rideKart, '気球': rideBalloon, 'お化け屋敷': buildObake, '迷路': buildMaze, 'ステージ': buildStage, '噴水': function () {} };
    D['アトラクション'].forEach(function (A) {
      if (A['使う'] === false || !MK[A['種類']]) return;
      var t1 = TRI, nb1 = NB;
      try { var R = MK[A['種類']](A); if (R) { R.key = A['鍵']; R.name = A['名前']; R.emoji = A['絵文字'] || ''; if (A['乗れる'] !== false && R.pose) RIDES.push(R); } } catch (e) { console.error('あそびの島', A['名前'], e); }
      TRI_PART[A['名前']] = Math.round(TRI - t1); NB_PART[A['名前']] = NB - nb1;
    });
    var t2 = TRI; try { buildDeco(); } catch (e) { console.error('あそびの島 木と花', e); } TRI_PART['木と花'] = Math.round(TRI - t2);
    var t3 = TRI; ['f', 'o'].forEach(function (k) { LB[k].mesh(layerMat(LU[k]), ROOT, true); }); TRI_PART['床の模様'] = Math.round(TRI - t3);
    try { buildFire(); } catch (e) { console.error('あそびの島 花火', e); }
    // 看板の絵を1まいにして、看板をまとめて作る
    if (SIGN.cv) {
      var tex = new THREE.CanvasTexture(SIGN.cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = Math.min(8, H.renderer.capabilities.getMaxAnisotropy());
      matSign = new THREE.MeshLambertMaterial({ map: tex, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0, side: THREE.DoubleSide });
      H.glow(matSign, 0.55); SG.mesh(ROOT);
    }
    gridBuild(); makeUI(); makeSpots();
    READY = true;
  }
  var TRI_PART = {}, NB_PART = {}, EC0 = null;

  // ---------- 床(花びらの島の カラフルな舗装)と 上にかさねる模様 ----------
  function buildFloor() {
    var B = new Bag(), O = new Bag(), NR = 16, NS = 112, z = DZ + 0.05, k, j;
    for (k = 0; k < NR; k++) for (j = 0; j < NS; j++) {
      var r0 = k / NR, r1 = (k + 1) / NR, t0 = j / NS * TAU, t1 = (j + 1) / NS * TAU;
      var a = rimPt(t0, r0), b = rimPt(t0, r1), c = rimPt(t1, r1), d = rimPt(t1, r0);
      var col = mulc(FLOORC[(k + Math.floor((j + k * 3) / 7)) % FLOORC.length], ((j + k) & 1) ? 1 : 0.95);
      if (k === 0) B.tri([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], col);      // まん中は 三角形1つ(a と d は同じ点)
      else B.quad([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [d[0], d[1], z], col);
    }
    B.mesh(matFloor, ROOT, true);
    // にじいろ通り(門 → 広場): 横じまの にじ色。橋のはしから始めて、広場がわは パレードの道の 外がわの ふち(円)に ぴったり合わせて 止める
    //   (広場の模様と 同じ層で 描くので、重ならないように 円にそって 切る = チカチカしない・すき間は 5cm 以下)
    var S2 = LB.o, zs = lz('o'), n = 0, dlP = Math.hypot(PC[0] - GATE[0], PC[1] - GATE[1]), RO2 = RINGR + 3.9 + 0.03;
    function sEnd(l) { return dlP - Math.sqrt(RO2 * RO2 - l * l); }
    function stripe(s0, s1, l0, l1, col) {
      if (s1 <= sEnd(Math.min(Math.abs(l0), Math.abs(l1)))) { var a = SP(s0, l0), b = SP(s0, l1), c = SP(s1, l1), d = SP(s1, l0); S2.quad([a[0], a[1], zs], [b[0], b[1], zs], [c[0], c[1], zs], [d[0], d[1], zs], col); return; }
      var m = Math.max(1, Math.ceil(Math.abs(l1 - l0) / 1.2));
      for (var i = 0; i < m; i++) {
        var la = lerp(l0, l1, i / m), lb = lerp(l0, l1, (i + 1) / m), ea = Math.min(s1, sEnd(la)), eb = Math.min(s1, sEnd(lb));
        if (ea <= s0 + 0.01 && eb <= s0 + 0.01) continue;
        var p = SP(s0, la), q = SP(s0, lb), r = SP(Math.max(s0, eb), lb), t = SP(Math.max(s0, ea), la);
        S2.quad([p[0], p[1], zs], [q[0], q[1], zs], [r[0], r[1], zs], [t[0], t[1], zs], col);
      }
    }
    for (var s = -5; s < sEnd(4.85) - 0.01; s += 2.5, n++) {
      var e2 = s + 2.5;
      stripe(s, e2, -4.5, 4.5, white(POP[n % POP.length], 0.12));
      stripe(s, e2, -4.85, -4.5, C('#ffffff')); stripe(s, e2, 4.5, 4.85, C('#ffffff'));      // 両はしの 白い線(にじの帯の ふち)
    }
    var O2 = LB.o, zo = lz('o');
    // にじの広場: 同じ中心の にじ色の輪
    for (k = 0; k < 8; k++) (function (k) { ann(O2, PC[0], PC[1], k * PR / 8, (k + 1) * PR / 8, 48, function (j) { return white(POP[(k + (j & 1)) % POP.length], 0.06 + 0.1 * (j & 1)); }, zo); })(k);
    // パレードの道(黄色と白の だんだら)
    ann(O2, PC[0], PC[1], RINGR - 3.5, RINGR + 3.5, 80, function (j) { return (j & 1) ? C('#fff3c4') : C('#ffd23f'); }, zo);
    ann(O2, PC[0], PC[1], RINGR - 3.9, RINGR - 3.5, 80, function () { return C('#ff5d8f'); }, zo);
    ann(O2, PC[0], PC[1], RINGR + 3.5, RINGR + 3.9, 80, function () { return C('#ff5d8f'); }, zo);
    // イベントの広場(星の形の しま)
    ann(O2, EC0['中心'][0], EC0['中心'][1], 0, EC0['半径'] - 1, 16, function (j) { return (j & 1) ? C('#fff0f6') : C('#ffb3d0'); }, zo);
    ann(O2, EC0['中心'][0], EC0['中心'][1], EC0['半径'] - 1, EC0['半径'], 48, function (j) { return (j & 1) ? C('#b07cff') : C('#ffd23f'); }, zo);
  }
  // ---------- 岸壁(しましま)と ふちの手すり ----------
  function buildWall() {
    var B = new Bag(), BL = new Bulbs(), N = 220, j;
    for (j = 0; j < N; j++) {
      var t0 = j / N * TAU, t1 = (j + 1) / N * TAU, a = rimPt(t0), b = rimPt(t1);
      var col = (j % 2) ? C('#ffffff') : POP[Math.floor(j / 2) % POP.length];
      B.quad([a[0], a[1], -5], [b[0], b[1], -5], [b[0], b[1], DZ + 0.05], [a[0], a[1], DZ + 0.05], col);
      var a2 = rimPt(t0, 1.006), b2 = rimPt(t1, 1.006);
      B.quad([a[0], a[1], DZ + 0.3], [b[0], b[1], DZ + 0.3], [b2[0], b2[1], DZ + 0.3], [a2[0], a2[1], DZ + 0.3], C('#ffd23f'));
      B.quad([a2[0], a2[1], DZ - 0.2], [b2[0], b2[1], DZ - 0.2], [b2[0], b2[1], DZ + 0.3], [a2[0], a2[1], DZ + 0.3], C('#ffd23f'));
    }
    B.mesh(matS, ROOT, true);
    // 手すり(床のふちから 0.7m 内がわ)。橋の入口は あける
    var R2 = new Bag(), NP = 260, prev = null, cnt = 0;
    function railPt(t) { var r = rimPt(t), d = Math.hypot(r[0] - CX, r[1] - CY); return rimPt(t, 1 - 0.7 / d); }
    for (j = 0; j <= NP; j++) {
      var t = j / NP * TAU, q = railPt(t), gap = Math.hypot(q[0] - BR.bx, q[1] - BR.by) < BR.w / 2 + 1.0;
      if (gap) { prev = null; continue; }
      if (j < NP) cyl(R2, q[0], q[1], DZ, 0.07, 0.07, 1.1, j % 2 ? C('#ffffff') : POP[cnt++ % POP.length], 5, true);
      if (prev) { rod(R2, [prev[0], prev[1], DZ + 1.1], [q[0], q[1], DZ + 1.1], 0.06, C('#ff5d8f'), 4); rod(R2, [prev[0], prev[1], DZ + 0.6], [q[0], q[1], DZ + 0.6], 0.04, C('#ffffff'), 4); BL.strand([[prev[0], prev[1], DZ + 1.2], [q[0], q[1], DZ + 1.2]], 1.4, function (n) { return EC[(j + n) % EC.length]; }, 0.12, 1); }
      prev = q;
    }
    R2.mesh(matS, KOMONO, true); BL.points(ROOT);
  }
  // ---------- にじの橋 ----------
  function brP(t, lat, dz) { var rx = BR.uy, ry = -BR.ux; return [BR.ax + BR.ux * BR.L * t + rx * lat, BR.ay + BR.uy * BR.L * t + ry * lat, brZ(t) + (dz || 0)]; }
  function buildBridge() {
    var B = new Bag(), BG = new Bag(), BL = new Bulbs(), n = 48, hw = BR.w / 2, i, l;
    for (i = 0; i < n; i++) {
      var t0 = i / n, t1 = (i + 1) / n;
      for (l = 0; l < 5; l++) { var la = -hw + l * BR.w / 5, lb = la + BR.w / 5; B.quad(brP(t0, la), brP(t0, lb), brP(t1, lb), brP(t1, la), white(POP[l], (i & 1) ? 0.18 : 0.06)); }
      [-1, 1].forEach(function (sd) { var c = (i & 1) ? C('#ffffff') : C('#ff8fb4'); B.quad(brP(t0, sd * hw), brP(t1, sd * hw), brP(t1, sd * hw, -0.9), brP(t0, sd * hw, -0.9), c); });
      B.quad(brP(t0, -hw, -0.9), brP(t1, -hw, -0.9), brP(t1, hw, -0.9), brP(t0, hw, -0.9), C('#e8a0c0'));
    }
    // 手すり・柱・電球
    [-1, 1].forEach(function (sd) {
      var lat = sd * (hw - 0.25), last = null, k = 0;
      for (var s = 0; s <= BR.L + 0.01; s += 2.4, k++) {
        var t = s / BR.L, q = brP(t, lat);
        cyl(B, q[0], q[1], q[2], 0.09, 0.09, 1.15, k % 2 ? C('#ffffff') : POP[k % POP.length], 5, true);
        if (last) { rod(B, [last[0], last[1], last[2] + 1.15], [q[0], q[1], q[2] + 1.15], 0.08, C('#ffd23f'), 5); }
        last = q;
      }
      var line = []; for (var m = 0; m <= 40; m++) line.push(brP(m / 40, lat, 1.28)); BL.strand(line, 0.9, function (n2) { return EC[n2 % EC.length]; }, 0.13, 1);
      // のぼり(旗)
      for (var s2 = 6, kk = 0; s2 < BR.L - 3; s2 += 9, kk++) {
        var qb = brP(s2 / BR.L, sd * (hw + 0.35)); rod(B, [qb[0], qb[1], qb[2] - 0.5], [qb[0], qb[1], qb[2] + 4.6], 0.05, C('#ffffff'), 4);
        
        var cb = POP[(kk + (sd > 0 ? 2 : 0)) % POP.length], p0 = [qb[0], qb[1], qb[2] + 4.5], p1 = [qb[0] + BR.ux * 0.75, qb[1] + BR.uy * 0.75, qb[2] + 4.5], p2 = [qb[0] + BR.ux * 0.75, qb[1] + BR.uy * 0.75, qb[2] + 2.6], p3 = [qb[0], qb[1], qb[2] + 2.6];
        B.quad(p0, p1, p2, p3, cb);
      }
    });
    for (var s3 = 8; s3 < BR.L - 4; s3 += 13) [-1, 1].forEach(function (sd) { var q = brP(s3 / BR.L, sd * (hw - 1.2)); cyl(B, q[0], q[1], -4, 0.75, 0.75, q[2] - 0.9 + 4, stripeY([C('#ffffff'), C('#ff8fb4')], 1.0), 10); });
    // にじのアーチ 2つ(夜はネオン)
    [0.3, 0.7].forEach(function (t) {
      var q = brP(t, 0), fx = BR.ux, fy = BR.uy;
      for (var k = 0; k < 6; k++) torusF(BG, q[0], q[1], q[2], hw + 0.8 + k * 0.32, 0.15, POP[k], fx, fy, Math.PI, 0, 5, 26);
      var R0 = hw + 0.8 + 5 * 0.32 + 0.3, pts = [];
      for (var a = 0; a <= 32; a++) { var th = a / 32 * Math.PI; pts.push([q[0] + BR.uy * R0 * Math.cos(th), q[1] - BR.ux * R0 * Math.cos(th), q[2] + R0 * Math.sin(th)]); }
      BL.strand(pts, 0.7, function (n2) { return EC[n2 % EC.length]; }, 0.18, 1);
    });
    var tb = TRI; B.mesh(matS, ROOT); BG.mesh(matG, ROOT); BL.points(ROOT);
    sign(SG, D['橋']['名前'], '#3ec1f3', brP(0.02, 0)[0] - BR.uy * (hw + 1.2), brP(0.02, 0)[1] + BR.ux * (hw + 1.2), brZ(0.02) + 2.6, 4.2, 1.05, hdg(-BR.ux, -BR.uy), true);
    var sp = brP(0.02, -(hw + 1.2)); cyl(B = new Bag(), sp[0], sp[1], sp[2] - 1, 0.1, 0.1, 3.2, C('#ffffff'), 5); B.mesh(matS, KOMONO);
  }
  // ---------- マスコット「アレグ」と「リア」(しずくの形・手は2本・目は にっこり線) ----------
  function mascot(B, x, y, z, s, deg, body, acc) {
    var a = deg * D2R, fx = Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = -Math.sin(a);
    function W(lx, ly, lz) { return [x + rx * lx * s + fx * ly * s, y + ry * lx * s + fy * ly * s, z + lz * s]; }
    lathe(B, x, y, z, [[0, 0], [0.55, 0.06], [0.8, 0.32], [0.8, 0.7], [0.62, 1.05], [0.34, 1.36], [0.12, 1.6], [0, 1.7]], s, body, 14);
    var e1 = W(-0.24, 0.66, 1.0), e2 = W(0.24, 0.66, 1.0), m = W(0, 0.74, 0.8), c1 = W(-0.42, 0.6, 0.86), c2 = W(0.42, 0.6, 0.86);
    torusF(B, e1[0], e1[1], e1[2], 0.11 * s, 0.032 * s, C('#6a2a7a'), fx, fy, Math.PI, 0, 4, 8);
    torusF(B, e2[0], e2[1], e2[2], 0.11 * s, 0.032 * s, C('#6a2a7a'), fx, fy, Math.PI, 0, 4, 8);
    torusF(B, m[0], m[1], m[2], 0.13 * s, 0.035 * s, C('#c8325a'), fx, fy, Math.PI, Math.PI, 4, 8);
    ball(B, c1[0], c1[1], c1[2], 0.11 * s, 0.11 * s, 0.07 * s, C('#ff9ab8'), 6, 4); ball(B, c2[0], c2[1], c2[2], 0.11 * s, 0.11 * s, 0.07 * s, C('#ff9ab8'), 6, 4);
    // 手は 2本だけ(ばんざい)
    [-1, 1].forEach(function (sd) { var sh = W(sd * 0.7, 0.05, 0.8), hd = W(sd * 1.12, 0.15, 1.22); rod(B, sh, hd, 0.07 * s, body, 5); ball(B, hd[0], hd[1], hd[2], 0.13 * s, 0.13 * s, 0.13 * s, acc, 6, 4); var ft = W(sd * 0.32, 0.12, 0.05); ball(B, ft[0], ft[1], ft[2], 0.22 * s, 0.3 * s, 0.1 * s, acc, 6, 4); });
    var tp = W(0, 0, 1.68), st = W(0, 0, 1.98); rod(B, tp, st, 0.03 * s, acc, 4); ball(B, st[0], st[1], st[2], 0.13 * s, 0.13 * s, 0.13 * s, C('#ffd23f'), 6, 4);
  }
  // ---------- 大きなポップな門・チケット売り場・マスコット ----------
  function buildGate() {
    var GD = D['門'], gw = GD['幅'], gh = GD['高さ'], B = new Bag(), BG = new Bag(), BL = new Bulbs(), fdeg = hdg(-SU[0], -SU[1]), Rg = gw / 2 + 1.8;
    var z0 = DZ + gh - 5.5;
    [-1, 1].forEach(function (sd) {
      var q = SP(0, sd * Rg), tH = gh - 3;
      cyl(B, q[0], q[1], DZ, 2.1, 1.75, tH, stripeY([C('#ff5d8f'), C('#ffffff'), C('#3ec1f3'), C('#ffffff')], 1.1), 14);
      torusF(B, q[0], q[1], DZ + 0.4, 2.15, 0.3, C('#ffd23f'), 0, 1, TAU, 0, 5, 16);
      ball(B, q[0], q[1], DZ + tH + 0.6, 2.4, 2.4, 2.0, C('#ffd23f'), 14, 8);
      B.add(new THREE.ConeGeometry(1.2, 3.2, 10), mat(q[0], q[1], DZ + tH + 3.6, 1, 1, 1), C('#b07cff'));
      ball(BG, q[0], q[1], DZ + tH + 5.8, 0.75, 0.75, 0.75, C('#fff0a0'), 10, 6);
      blkC(q[0], q[1], 2.3);
      var pts = []; for (var h = 0.5; h < tH; h += 0.05) { var a2 = h * 1.4 + (sd > 0 ? 0 : Math.PI); pts.push([q[0] + Math.cos(a2) * 2.0, q[1] + Math.sin(a2) * 2.0, DZ + h]); }
      BL.strand(pts, 0.6, function (n) { return EC[n % EC.length]; }, 0.14, 1);
      // 塔の上の 風船
      for (var k = 0; k < 7; k++) { var aa = k / 7 * TAU, bx = q[0] + Math.cos(aa) * 1.1, by = q[1] + Math.sin(aa) * 1.1, bz = DZ + tH + 6.5 + (k % 3) * 0.9; rod(B, [q[0], q[1], DZ + tH + 2.4], [bx, by, bz - 0.6], 0.02, C('#ffffff'), 3); ball(B, bx, by, bz, 0.55, 0.55, 0.68, POP[k % POP.length], 8, 6); }
    });
    // にじのアーチ(夜はネオン)
    for (var k2 = 0; k2 < 6; k2++) torusF(BG, GATE[0], GATE[1], z0, Rg - 1.0 + k2 * 0.4, 0.2, POP[k2], SU[0], SU[1], Math.PI, 0, 5, 30);
    var R0 = Rg + 1.4, pts2 = [];
    for (var a3 = 0; a3 <= 40; a3++) { var th = a3 / 40 * Math.PI; pts2.push([GATE[0] + SR[0] * R0 * Math.cos(th), GATE[1] + SR[1] * R0 * Math.cos(th), z0 + R0 * Math.sin(th)]); }
    BL.strand(pts2, 0.55, function (n) { return EC[n % EC.length]; }, 0.2, 1);
    sign(SG, GD['看板'], '#ff4f8b', GATE[0], GATE[1], z0 + 5.4, 13, 3.25, fdeg, true);
    sign(SG, GD['下の看板'], '#3ec1f3', GATE[0], GATE[1], z0 + 1.8, 9, 1.75, fdeg, true);
    var ka = SP(0, -2.8), kb = SP(0, 2.8);                           // 看板をつる ひも
    rod(B, [ka[0], ka[1], z0 + 3.6], [ka[0], ka[1], z0 + 7.0], 0.04, C('#ffffff'), 3); rod(B, [kb[0], kb[1], z0 + 3.6], [kb[0], kb[1], z0 + 7.0], 0.04, C('#ffffff'), 3);
    // チケット売り場(門の内がわの両わき)
    [-1, 1].forEach(function (sd) {
      var q = SP(5, sd * 8.2), dg = hdg(-SR[0] * sd, -SR[1] * sd);
      box(B, q[0], q[1], DZ + 1.3, 3.4, 3.0, 2.6, C('#fff3c4'), -dg * D2R);
      box(BG, q[0] - SR[0] * sd * 1.55, q[1] - SR[1] * sd * 1.55, DZ + 1.55, 2.2, 0.12, 1.0, C('#9fe6ff'), -dg * D2R);
      B.add(new THREE.ConeGeometry(2.8, 1.8, 4), mat(q[0], q[1], DZ + 3.5, 1, 1, 1, Math.PI / 4 - dg * D2R), C(sd > 0 ? '#3ec1f3' : '#ff5d8f'));
      ball(B, q[0], q[1], DZ + 4.6, 0.35, 0.35, 0.35, C('#ffd23f'), 8, 5);
      sign(SG, 'チケット', sd > 0 ? '#3ec1f3' : '#ff5d8f', q[0] - SR[0] * sd * 1.75, q[1] - SR[1] * sd * 1.75, DZ + 2.55, 2.4, 0.6, dg, false);
      blkR(q[0], q[1], 3.4, 3.0, dg);
    });
    // マスコットの像(アレグ = ピンク・リア = 水色)
    [-1, 1].forEach(function (sd) {
      var q = SP(11, sd * 7.6);
      cyl(B, q[0], q[1], DZ, 1.5, 1.4, 1.2, stripeA([C('#ffd23f'), C('#ffffff')], 16), 16); blkC(q[0], q[1], 1.6);
      mascot(B, q[0], q[1], DZ + 1.2, 2.2, hdg(-SU[0], -SU[1]) + sd * 25, sd < 0 ? C('#ff8fb8') : C('#7fd6ff'), sd < 0 ? C('#ffd23f') : C('#ff8fb8'));
      sign(SG, sd < 0 ? 'アレグ' : 'リア', sd < 0 ? '#ff5d8f' : '#3ec1f3', q[0] - SU[0] * 1.55, q[1] - SU[1] * 1.55, DZ + 0.6, 1.8, 0.45, hdg(-SU[0], -SU[1]), false);
    });
    B.mesh(matS, ROOT); BG.mesh(matG, ROOT); BL.points(ROOT);
  }
  // ---------- にじいろ通り: 屋台・旗のひも・街灯 ----------
  var STALLS = [], OVER = [], ROADS = [];      // ROADS = 道として描いた所(歩ける地図の試しが読む)
  function stall(B, BG, BL, kind, x, y, deg, n) {
    var a = deg * D2R, fx = Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = -Math.sin(a), yw = -a, c1 = POP[n % POP.length], c2 = C('#ffffff');
    function W(lx, ly) { return [x + rx * lx + fx * ly, y + ry * lx + fy * ly]; }
    box(B, x, y, DZ + 0.55, 4.0, 2.4, 1.1, white(c1, 0.25), yw);                         // カウンター
    var bw = W(0, -1.25); box(B, bw[0], bw[1], DZ + 1.6, 4.0, 0.15, 3.2, white(c1, 0.55), yw);   // うしろの壁
    [[-1.9, 1.1], [1.9, 1.1], [-1.9, -1.15], [1.9, -1.15]].forEach(function (q) { var p = W(q[0], q[1]); cyl(B, p[0], p[1], DZ, 0.07, 0.07, 3.0, c2, 5, true); });
    // しましまの日よけ(前に かたむく)
    for (var k = 0; k < 8; k++) {
      var l0 = -2.2 + k * 0.55, l1 = l0 + 0.55, cc = (k & 1) ? c2 : c1, A0 = W(l0, -1.3), A1 = W(l1, -1.3), F0 = W(l0, 1.6), F1 = W(l1, 1.6);
      B.quad([A0[0], A0[1], DZ + 3.5], [A1[0], A1[1], DZ + 3.5], [F1[0], F1[1], DZ + 2.8], [F0[0], F0[1], DZ + 2.8], cc);
      var lm = (l0 + l1) / 2, Fm = W(lm, 1.6); B.tri([F0[0], F0[1], DZ + 2.8], [F1[0], F1[1], DZ + 2.8], [Fm[0], Fm[1], DZ + 2.45], cc);
    }
    var sg = W(0, 1.62); sign(SG, kind, '#' + new THREE.Color(c1[0], c1[1], c1[2]).convertLinearToSRGB().getHexString(), sg[0], sg[1], DZ + 3.25, 3.0, 0.62, deg, false);
    var lt = []; for (var m = 0; m <= 8; m++) { var pp = W(-2.2 + m * 0.55, 1.6); lt.push([pp[0], pp[1], DZ + 2.5]); } BL.strand(lt, 0.45, function (q) { return EC[(q + n) % EC.length]; }, 0.1, 0);
    var tp = W(0, 0), zt = DZ + 3.6;
    if (kind === '的あて') { for (var t = -1; t <= 1; t++) { var q = W(t * 1.1, -1.15); for (var r = 3; r >= 1; r--) cyl(BG, q[0], q[1], DZ + 1.75, r * 0.15, r * 0.15, 0.06 + (3 - r) * 0.02, r % 2 ? C('#ff3b5c') : c2, 12); } ball(B, tp[0], tp[1], zt + 0.6, 0.6, 0.6, 0.6, C('#ff3b5c'), 10, 6); }
    else if (kind === '輪投げ') { for (var b2 = -3; b2 <= 3; b2++) { var q2 = W(b2 * 0.45, 0.4); cyl(B, q2[0], q2[1], DZ + 1.1, 0.12, 0.07, 0.5, POP[(b2 + 9) % POP.length], 6); } torusF(B, tp[0], tp[1], zt + 0.8, 0.7, 0.16, C('#ffd23f'), fx, fy); }
    else if (kind === 'ポップコーン') { cyl(B, tp[0], tp[1], zt, 0.6, 0.85, 1.3, stripeA([C('#ff3b5c'), c2], 12), 12); for (var p2 = 0; p2 < 9; p2++) ball(B, tp[0] + Math.cos(p2) * 0.45, tp[1] + Math.sin(p2 * 1.7) * 0.45, zt + 1.4 + (p2 % 3) * 0.2, 0.32, 0.32, 0.3, C('#fff6d8'), 6, 4); }
    else if (kind === 'アイス') { B.add(new THREE.ConeGeometry(0.55, 1.6, 10), mat(tp[0], tp[1], zt + 0.8, 1, 1, 1, 0, Math.PI), C('#e8a35a')); ball(B, tp[0], tp[1], zt + 1.85, 0.62, 0.62, 0.55, C('#ff9ac2'), 10, 6); ball(B, tp[0], tp[1], zt + 2.5, 0.52, 0.52, 0.48, C('#8fe8c8'), 10, 6); ball(B, tp[0], tp[1], zt + 3.0, 0.15, 0.15, 0.15, C('#ff3b5c'), 6, 4); }
    else if (kind === 'わたあめ') { rod(B, [tp[0], tp[1], zt], [tp[0], tp[1], zt + 1.0], 0.06, c2, 4); for (var w2 = 0; w2 < 7; w2++) ball(B, tp[0] + Math.cos(w2 * 0.9) * 0.4, tp[1] + Math.sin(w2 * 0.9) * 0.4, zt + 1.5 + (w2 % 2) * 0.3, 0.55, 0.55, 0.5, C(w2 % 2 ? '#ffc4e1' : '#ffd6ec'), 8, 5); }
    else if (kind === '風船') { for (var f2 = 0; f2 < 9; f2++) { var bx = tp[0] + Math.cos(f2 * 0.7) * 0.9, by = tp[1] + Math.sin(f2 * 0.7) * 0.9, bz = zt + 1.6 + (f2 % 3) * 0.6; rod(B, [tp[0], tp[1], zt], [bx, by, bz - 0.4], 0.015, c2, 3); ball(B, bx, by, bz, 0.38, 0.38, 0.46, POP[f2 % POP.length], 8, 5); } }
    else if (kind === 'ジュース') { cyl(B, tp[0], tp[1], zt, 0.5, 0.65, 1.3, C('#ffb03c'), 12); cyl(B, tp[0], tp[1], zt + 1.3, 0.66, 0.66, 0.12, c2, 12); rod(B, [tp[0], tp[1], zt + 1.3], [tp[0] + 0.25, tp[1], zt + 2.3], 0.07, C('#ff3b5c'), 5); }
    else { box(B, tp[0], tp[1], zt + 0.45, 0.9, 0.9, 0.9, C('#b07cff'), yw); box(B, tp[0], tp[1], zt + 0.45, 0.95, 0.2, 0.95, C('#ffd23f'), yw); box(B, tp[0], tp[1], zt + 0.45, 0.2, 0.95, 0.95, C('#ffd23f'), yw); }
    blkR(x, y, 4.2, 2.6, deg);
    STALLS.push({ kind: kind, c: [x, y], front: W(0, 2.6), deg: deg });
  }
  function buildStreet() {
    var B = new Bag(), BG = new Bag(), BL = new Bulbs(), list = D['屋台']['並び'], n = 0, s, i;
    for (s = 18, i = 0; s < SL - 3 && n < list.length; s += 6.2, i++) {
      [-1, 1].forEach(function (sd) {
        if (n >= list.length) return;
        var q = SP(s, sd * 7.3); stall(B, BG, BL, list[n], q[0], q[1], hdg(-SR[0] * sd, -SR[1] * sd), n); n++;
      });
    }
    // 旗のひもと 電球のひも(通りの上を ジグザグに)。柱には 街灯
    var poles = [];
    for (s = 8; s < SL + 1; s += 12) poles.push(s);
    poles.forEach(function (s1, k) {
      [-1, 1].forEach(function (sd) {
        var q = SP(s1, sd * 10.6); cyl(B, q[0], q[1], DZ, 0.12, 0.1, 7.4, stripeY([C('#ffffff'), POP[(k * 2 + (sd > 0)) % POP.length]], 0.8), 6);
        ball(BG, q[0], q[1], DZ + 7.6, 0.42, 0.42, 0.42, C('#fff2c0'), 10, 6); BL.add(q[0], q[1], DZ + 7.6, C('#fff3d0'), 0.5, 3); blkC(q[0], q[1], 0.25);
      });
      var a = SP(s1, -10.6), b = SP(s1, 10.6), a2 = SP(s1 + 12, 10.6);
      var lines = [[[a[0], a[1], DZ + 7.0], [b[0], b[1], DZ + 7.0]]];
      if (k < poles.length - 1) lines.push([[a[0], a[1], DZ + 6.6], [a2[0], a2[1], DZ + 6.6]]);
      lines.forEach(function (L, li) {
        var P = catPts(L[0], L[1], 1.4, 26); OVER.push([L[0], L[1]]);
        for (var m = 0; m < P.length - 1; m++) { var c = POP[(m + k + li) % POP.length], mid = [(P[m][0] + P[m + 1][0]) / 2, (P[m][1] + P[m + 1][1]) / 2, (P[m][2] + P[m + 1][2]) / 2 - 0.75]; B.tri(P[m], P[m + 1], mid, c); }
        BL.strand(P, 0.6, function (q) { return EC[(q + k) % EC.length]; }, 0.12, 0);
      });
    });
    B.mesh(matS, KOMONO); BG.mesh(matG, KOMONO); BL.points(KOMONO);
  }
  // ---------- にじの広場: おどる噴水・ベンチ・街灯・ふわふわ風船 ----------
  function buildPlaza() {
    var B = new Bag(), BG = new Bag(), BL = new Bulbs(), x = PC[0], y = PC[1];
    lathe(B, x, y, DZ, [[6.3, 0], [7.0, 0], [7.0, 0.8], [6.6, 0.85], [6.6, 0.3], [0.01, 0.3]], 1, stripeA([C('#ffffff'), C('#9fe0ff')], 24), 32);
    cyl(B, x, y, DZ + 0.3, 6.6, 6.6, 0.25, C('#7fd8ff'), 32);
    blkC(x, y, 7.2);
    // 広場の目印「おかしの塔」(ドーナツ・カップケーキ・しましまの玉・にじのソフトクリーム・星。上の半分は ゆっくり回る)
    cyl(B, x, y, DZ + 0.3, 2.3, 1.9, 5.0, stripeY([C('#ff7fb0'), C('#ffffff')], 0.7), 16);
    torus(B, x, y, DZ + 5.9, 2.5, 1.05, C('#ff9cc4'), 'z', 10, 28);
    torus(B, x, y, DZ + 6.45, 2.5, 0.75, C('#7a4a2a'), 'z', 6, 28);
    for (var sp = 0; sp < 28; sp++) { var sa2 = sp / 28 * TAU + 0.1; box(B, x + Math.cos(sa2) * (2.5 + (sp % 3 - 1) * 0.45), y + Math.sin(sa2) * (2.5 + (sp % 3 - 1) * 0.45), DZ + 7.15, 0.38, 0.1, 0.1, POP[sp % POP.length], sa2 * 1.7); }
    cyl(B, x, y, DZ + 7.0, 1.9, 2.5, 2.4, stripeA([C('#7fd6ff'), C('#5ab8ea')], 24), 24);
    for (var fr = 0; fr < 7; fr++) { var fa = fr / 7 * TAU; ball(B, x + Math.cos(fa) * 1.6, y + Math.sin(fa) * 1.6, DZ + 9.6, 1.05, 1.05, 0.85, C('#fff0f6'), 10, 6); }
    ball(B, x, y, DZ + 10.0, 1.6, 1.6, 1.2, C('#fff0f6'), 12, 8); ball(B, x, y, DZ + 11.3, 0.45, 0.45, 0.45, C('#ff3b5c'), 8, 6);
    var TW = grp(x, y, DZ + 11.6, 0), TWB = new Bag(), TWG = new Bag(), TWL = new Bulbs();
    rod(TWB, [0, 0, 0], [0, 0, 2.2], 0.35, C('#ffffff'), 8);
    ball(TWB, 0, 0, 4.2, 2.5, 2.5, 2.5, stripeA([C('#ffd23f'), C('#ff5d8f'), C('#3ec1f3'), C('#7ed957'), C('#b07cff'), C('#ff8a3d')], 12), 18, 12);
    torus(TWG, 0, 0, 4.2, 3.6, 0.22, C('#ffffff'), 'z', 6, 36); torus(TWG, 0, 0, 4.2, 4.2, 0.12, C('#ffd23f'), 'z', 5, 40);
    TWB.add(new THREE.ConeGeometry(2.0, 7.5, 18, 20), mat(0, 0, 6.6 + 3.75, 1, 1, 1, 0, Math.PI), stripeY([C('#ff5d8f'), C('#ffd23f'), C('#7ed957'), C('#3ec1f3'), C('#b07cff')], 0.9));
    rod(TWB, [0, 0, 14.0], [0, 0, 15.6], 0.08, C('#ffffff'), 4);
    TWG.add(new THREE.IcosahedronGeometry(1.1, 0), mat(0, 0, 16.4, 1, 1, 1), C('#ffe27a'));
    var spi = []; for (var hh = 0; hh <= 7.2; hh += 0.05) { var rr2 = 2.05 * (hh / 7.6), aa2 = hh * 2.2; spi.push([Math.cos(aa2) * (rr2 + 0.15), Math.sin(aa2) * (rr2 + 0.15), 6.65 + hh]); } TWL.strand(spi, 0.45, function (n) { return EC[n % EC.length]; }, 0.16, 1);
    var sr = []; for (var a4 = 0; a4 <= 48; a4++) sr.push([Math.cos(a4 / 48 * TAU) * 3.8, Math.sin(a4 / 48 * TAU) * 3.8, 4.2]); TWL.strand(sr, 0.5, function (n) { return EC[(n * 2) % EC.length]; }, 0.18, 0);
    TWB.mesh(matS, TW); TWG.mesh(matG, TW); TWL.points(TW); BOBS.push({ g: TW, spin: 0.25 });
    var tl = []; for (var h2 = 0.5; h2 < 5.2; h2 += 0.05) { var a5 = h2 * 2.6; tl.push([x + Math.cos(a5) * 2.3, y + Math.sin(a5) * 2.3, DZ + 0.3 + h2]); } BL.strand(tl, 0.45, function (n) { return EC[n % EC.length]; }, 0.14, 1);
    var tsg = [x - SU[0] * 7.6, y - SU[1] * 7.6]; sign(SG, 'おかしの塔', '#ff5d8f', tsg[0], tsg[1], DZ + 1.4, 3.0, 0.7, hdg(-SU[0], -SU[1]), false);
    // 水しぶき(夜は 色の光)
    matJet = new THREE.MeshLambertMaterial({ color: 0xd8f6ff, transparent: true, opacity: 0.72, emissive: 0x66bbff, emissiveIntensity: 0, depthWrite: false });
    H.glow(matJet, 0.7);
    var jg = new THREE.CylinderGeometry(0.05, 0.22, 1, 6, 1, true); jg.translate(0, 0.5, 0);
    JETS = new THREE.InstancedMesh(jg, matJet, 13); JETS.userData = { x: x, y: y }; JETS.frustumCulled = false; ROOT.add(JETS); TRI += 13 * 12;
    for (var k = 0; k < 8; k++) { var a = k / 8 * TAU; ball(BG, x + Math.cos(a) * 6.8, y + Math.sin(a) * 6.8, DZ + 0.85, 0.18, 0.18, 0.18, EC[k % EC.length], 6, 4); }
    // ベンチと街灯(通りの向きは あける)
    var sa = Math.atan2(-SU[1], -SU[0]);
    for (var j = 0; j < 10; j++) {
      var aa = sa + (j + 0.5) / 10 * TAU; if (Math.abs(wrapPi(aa - sa)) < 0.35) continue;
      var bx = x + Math.cos(aa) * 18.8, by = y + Math.sin(aa) * 18.8, dg = hdg(-Math.cos(aa), -Math.sin(aa));
      box(B, bx, by, DZ + 0.45, 2.4, 0.6, 0.12, POP[j % POP.length], -dg * D2R);
      var bb = [bx + Math.cos(aa) * 0.3, by + Math.sin(aa) * 0.3]; box(B, bb[0], bb[1], DZ + 0.85, 2.4, 0.1, 0.7, POP[j % POP.length], -dg * D2R);
      [-1, 1].forEach(function (sd) { var lx = bx + Math.cos(aa + Math.PI / 2) * sd * 1.0, ly = by + Math.sin(aa + Math.PI / 2) * sd * 1.0; cyl(B, lx, ly, DZ, 0.06, 0.06, 0.45, C('#ffffff'), 4, true); });
      blkR(bx, by, 2.6, 1.0, dg);
      if (j % 2 === 0) { var lx2 = x + Math.cos(aa + 0.3) * 23.5, ly2 = y + Math.sin(aa + 0.3) * 23.5; cyl(B, lx2, ly2, DZ, 0.12, 0.09, 4.4, stripeY([C('#ffffff'), C('#ff8fb8')], 0.6), 6); ball(BG, lx2, ly2, DZ + 4.65, 0.4, 0.4, 0.4, C('#fff2c0'), 10, 6); BL.add(lx2, ly2, DZ + 4.65, C('#fff3d0'), 0.45, 3); blkC(lx2, ly2, 0.25); }
    }
    // 広場の上の 大きな風船の たば(ゆれる)
    var BB = new Bag(), bg = grp(x - 15, y - 13, DZ, 0, KOMONO);
    for (var f = 0; f < 15; f++) { var fa = f * 2.4, fr = 0.6 + (f % 4) * 0.45, bz = 9 + (f % 5) * 1.2; rod(BB, [0, 0, 1.0], [Math.cos(fa) * fr, Math.sin(fa) * fr, bz - 0.8], 0.02, C('#ffffff'), 3); ball(BB, Math.cos(fa) * fr, Math.sin(fa) * fr, bz, 0.8, 0.8, 0.98, POP[f % POP.length], 10, 7); }
    cyl(BB, 0, 0, 0, 0.6, 0.5, 1.0, C('#b07cff'), 8); BB.mesh(matS, bg); BOBS.push({ g: bg, ph: 0.3, amp: 0.05 }); blkC(x - 15, y - 13, 0.8);
    // イベントの広場: 小さな柱の灯り(まん中は あけておく)
    for (var e = 0; e < 8; e++) { var ea = e / 8 * TAU + 0.2, ex = EC0['中心'][0] + Math.cos(ea) * (EC0['半径'] + 0.6), ey = EC0['中心'][1] + Math.sin(ea) * (EC0['半径'] + 0.6); cyl(B, ex, ey, DZ, 0.18, 0.18, 0.9, C('#ffffff'), 6); ball(BG, ex, ey, DZ + 1.05, 0.25, 0.25, 0.25, EC[e % EC.length], 8, 5); blkC(ex, ey, 0.25); }
    var ep = [EC0['中心'][0] + EC0['半径'] + 2.2, EC0['中心'][1] + 4]; cyl(B, ep[0], ep[1], DZ, 0.08, 0.08, 2.6, C('#ffffff'), 5); blkC(ep[0], ep[1], 0.2);
    sign(SG, 'イベントの広場', '#b07cff', ep[0], ep[1], DZ + 2.6, 2.6, 0.62, hdg(SR[0], SR[1]) + 180, true);
    B.mesh(matS, ROOT); BG.mesh(matG, ROOT); BL.points(KOMONO);
  }
  // ---------- パレードの山車(広場のまわりを ゆっくり回る) ----------
  function buildParade() {
    var tops = ['ケーキ', 'ほし', 'にじ'];
    tops.forEach(function (tp, k) {
      var G = new THREE.Group(); ROOT.add(G);
      var B = new Bag(), BG = new Bag(), BL = new Bulbs(), c = POP[(k * 2) % POP.length];
      box(B, 0, 0, 0.75, 5.2, 2.8, 0.7, c); box(B, 0, 0, 0.3, 5.4, 3.0, 0.2, C('#ffffff'));
      [[-1.8, -1.4], [1.8, -1.4], [-1.8, 1.4], [1.8, 1.4]].forEach(function (w) { B.add(new THREE.CylinderGeometry(0.45, 0.45, 0.3, 10), mat(w[0], w[1], 0.45, 1, 1, 1, 0, Math.PI / 2), C('#ffd23f')); });
      if (tp === 'ケーキ') { cyl(B, 0, 0, 1.1, 1.4, 1.4, 0.9, C('#ffd6ec'), 16); cyl(B, 0, 0, 2.0, 1.0, 1.0, 0.8, C('#ffffff'), 16); cyl(B, 0, 0, 2.8, 0.65, 0.65, 0.7, C('#fff3a0'), 14); for (var cdl = 0; cdl < 6; cdl++) { var ca = cdl / 6 * TAU; cyl(B, Math.cos(ca) * 0.45, Math.sin(ca) * 0.45, 3.5, 0.05, 0.05, 0.5, POP[cdl % POP.length], 5); ball(BG, Math.cos(ca) * 0.45, Math.sin(ca) * 0.45, 4.1, 0.08, 0.08, 0.14, C('#ffcf60'), 5, 4); } }
      else if (tp === 'ほし') { B.add(new THREE.IcosahedronGeometry(1.3, 0), mat(-1.2, 0, 2.6, 1, 0.5, 1), C('#ffd23f')); mascot(B, 1.3, 0, 1.1, 1.5, 270, C('#ff8fb8'), C('#ffd23f')); }
      else { for (var r = 0; r < 6; r++) torusF(B, 0, 0, 1.1, 2.2 - r * 0.22, 0.11, POP[r], 1, 0, Math.PI); [-1, 1].forEach(function (sd) { for (var cl = 0; cl < 3; cl++) ball(B, sd * (2.0 + cl * 0.25), (cl - 1) * 0.35, 1.3 + cl * 0.1, 0.55, 0.55, 0.45, C('#ffffff'), 8, 5); }); }
      var edge = [[-2.6, -1.4, 1.15], [2.6, -1.4, 1.15], [2.6, 1.4, 1.15], [-2.6, 1.4, 1.15], [-2.6, -1.4, 1.15]];
      BL.strand(edge, 0.35, function (q) { return EC[q % EC.length]; }, 0.12, 1);
      B.mesh(matS, G); BG.mesh(matG, G); BL.points(G);
      FLOATS.push({ g: G, a0: k / 3 * TAU });
    });
  }

  // ================= 乗り物 =================
  // 乗り物は どれも同じ形: board = 乗り場(降りる所)・look = 降りたとき見る所・anim(dt) = いつも動く・begin() = 乗る・pose() = 乗っている人の位置
  //   progress() = 0〜1・done() = 終わったか・startLook = 乗ったとき最初に見る所
  function hubSign(text, bg, x, y, deg) { var B = new Bag(); cyl(B, x, y, DZ, 0.09, 0.09, 2.9, C('#ffffff'), 5); B.mesh(matS, KOMONO); sign(SG, text, bg, x, y, DZ + 2.9, 3.4, 0.8, deg, true); blkC(x, y, 0.2); }
  function reg(A, c, front, deg) { ATT[A['鍵']] = { key: A['鍵'], name: A['名前'], kind: A['種類'], c: c, front: front, deg: deg }; }
  function dirYaw(ang) { return Math.atan2(-Math.cos(ang), Math.sin(ang)); }       // データの向き(東から左回り ang)へ進むときの three.js の向き
  function setInst(IM, k, x, y, z, yaw, s) { _q.setFromAxisAngle(_v3.set(0, 1, 0), yaw || 0); _m4.compose(_p.set(x, z, -y), _q, _s.set(s || 1, s || 1, s || 1)); IM.setMatrixAt(k, _m4); }

  // ---------- 観覧車「そらのわ」 ----------
  function rideWheel(A) {
    var x = A['位置'][0], y = A['位置'][1], R = A['輪の半径'], zc = DZ + A['軸の高さ'], N = A['ゴンドラ'], per = A['1周の秒'], k;
    var B = new Bag(), BL0 = new Bulbs();
    [-1, 1].forEach(function (sx) {
      [-1, 1].forEach(function (sy) { rod(B, [x + sx * 7.5, y + sy * 15, DZ], [x + sx * 3.1, y, zc], 0.55, C('#ffffff'), 8); cyl(B, x + sx * 7.5, y + sy * 15, DZ, 1.0, 1.0, 0.5, C('#ff8fb8'), 10); blkC(x + sx * 7.5, y + sy * 15, 1.1); BL0.strand([[x + sx * 7.5, y + sy * 15, DZ + 0.6], [x + sx * 3.3, y, zc - 1]], 1.2, EC[(sx + sy + 4) % EC.length], 0.14, 1); });
      rod(B, [x + sx * 5.5, y - 9.6, DZ + 13], [x + sx * 5.5, y + 9.6, DZ + 13], 0.3, C('#ff8fb8'), 6);
    });
    rod(B, [x - 3.4, y, zc], [x + 3.4, y, zc], 0.8, C('#ffd23f'), 10);
    box(B, x, y, DZ + 0.12, 5, 10, 0.24, C('#fff3c4'));
    B.mesh(matS, ROOT); BL0.points(ROOT);
    var G = grp(x, y, zc, 0), W = new Bag(), WG = new Bag(), BL = new Bulbs();
    [-2.4, 2.4].forEach(function (ox) {
      torus(WG, ox, 0, 0, R, 0.42, function (xx, yy) { return POP[((Math.floor((Math.atan2(yy, xx) / TAU + 0.5) * N)) % POP.length + POP.length) % POP.length]; }, 'x', 6, 90);
      torus(W, ox, 0, 0, R * 0.55, 0.25, C('#ffffff'), 'x', 5, 48);
      for (k = 0; k < N; k++) { var f = k / N * TAU; rod(W, [ox, 0, 0], [ox, R * Math.sin(f), -R * Math.cos(f)], 0.13, C('#ffffff'), 4); BL.strand([[ox * 1.04, 0, 0], [ox * 1.04, (R - 0.6) * Math.sin(f), -(R - 0.6) * Math.cos(f)]], 1.5, EC[k % EC.length], 0.17, 1); }
      var rim = []; for (var a = 0; a <= 160; a++) { var f2 = a / 160 * TAU; rim.push([ox * 1.06, (R + 0.55) * Math.sin(f2), -(R + 0.55) * Math.cos(f2)]); }
      BL.strand(rim, 1.1, function (n) { return EC[n % EC.length]; }, 0.2, 0);
    });
    for (k = 0; k < N; k++) { var f3 = k / N * TAU; rod(W, [-2.6, R * Math.sin(f3), -R * Math.cos(f3)], [2.6, R * Math.sin(f3), -R * Math.cos(f3)], 0.17, C('#ffd23f'), 5); }
    ball(WG, 0, 0, 0, 2.2, 2.6, 2.6, C('#ff5d8f'), 14, 10);
    for (k = 0; k < 8; k++) { var fp = k / 8 * TAU; ball(WG, 2.6, 2.6 * Math.sin(fp), -2.6 * Math.cos(fp), 0.35, 1.2, 1.2, POP[k % POP.length], 8, 6); ball(WG, -2.6, 2.6 * Math.sin(fp), -2.6 * Math.cos(fp), 0.35, 1.2, 1.2, POP[k % POP.length], 8, 6); }
    W.mesh(matS, G); WG.mesh(matG, G); BL.points(G);
    // ゴンドラ(屋根と低いかべ。外がよく見える)
    var GB = new Bag();
    rod(GB, [0, 0, 0.3], [0, 0, -1.2], 0.08, C('#ffffff'), 4);
    GB.add(new THREE.ConeGeometry(1.8, 0.9, 12), mat(0, 0, -1.55, 1, 1, 1), C('#ffffff'));
    cyl(GB, 0, 0, -2.15, 1.8, 1.8, 0.15, C('#f4f4f4'), 14);
    [-1, 1].forEach(function (sd) { cyl(GB, 0, sd * 1.5, -4.55, 0.07, 0.07, 2.45, C('#ffffff'), 5, true); box(GB, 0, sd * 1.05, -4.25, 1.8, 0.45, 0.12, C('#f6f6f6')); });   // 柱は 北と南だけ(東と西の景色が よく見える)
    cyl(GB, 0, 0, -4.75, 1.6, 1.6, 0.2, C('#ffffff'), 14); torus(GB, 0, 0, -3.65, 1.55, 0.06, C('#ffffff'), 'z', 4, 24); torus(GB, 0, 0, -4.15, 1.55, 0.04, C('#ffffff'), 'z', 4, 24);
    var GI = new THREE.InstancedMesh(GB.geo(), matS, N); GI.castShadow = true; ROOT.add(GI); TRI += (N - 1) * GB.i.length / 3;
    for (k = 0; k < N; k++) GI.setColorAt(k, new THREE.Color().setRGB(white(POP[k % POP.length], 0.15)[0], white(POP[k % POP.length], 0.15)[1], white(POP[k % POP.length], 0.15)[2]));
    blkR(x, y, 4.2, 9, 0);
    var th = 0, kr = 0, acc = 0, lastTh = 0;
    function place() { G.rotation.x = th; for (var j = 0; j < N; j++) { var f = th + j / N * TAU; setInst(GI, j, x, y + R * Math.sin(f), zc - R * Math.cos(f), 0); } GI.instanceMatrix.needsUpdate = true; }
    place(); GI.computeBoundingSphere();
    var bd = [x - 7.0, y]; hubSign(A['名前'], '#ff5d8f', x - 7.5, y + 5.5, 270); reg(A, [x, y], bd, 270);
    return { board: bd, look: [x, y + 4], startLook: [300, -420], dur: per,
      anim: function (dt) { th += TAU / per * dt; place(); },
      begin: function () { var best = 9; for (var j = 0; j < N; j++) { var d = Math.abs(wrapPi(th + j / N * TAU)); if (d < best) { best = d; kr = j; } } acc = 0; lastTh = th; },
      pose: function () { acc += th - lastTh; lastTh = th; var f = th + kr / N * TAU; return { x: x, y: y + R * Math.sin(f), z: zc - R * Math.cos(f) - 4.55 }; },
      progress: function () { return acc / TAU; }, done: function () { return acc >= TAU - 0.01; } };
  }

  // ---------- コースター「ほしくずコースター」 ----------
  function rideCoaster(A) {
    var V3 = A['線'].map(function (p) { return new THREE.Vector3(p[0], DZ + p[2], -p[1]); });
    var curve = new THREE.CatmullRomCurve3(V3, true, 'catmullrom', 0.4);
    var LT = curve.getLength(), NS = Math.ceil(LT / 1.0), P = curve.getSpacedPoints(NS); P.pop(); NS = P.length;
    var ds = LT / NS, T = [], Lt = [], UPV = new THREE.Vector3(0, 1, 0), i, B = new Bag(), BR2 = new Bag(), BL = new Bulbs();
    for (i = 0; i < NS; i++) { T[i] = P[(i + 1) % NS].clone().sub(P[(i - 1 + NS) % NS]).normalize(); Lt[i] = new THREE.Vector3().crossVectors(T[i], UPV).normalize(); }
    function D3(v) { return [v.x, -v.z, v.y]; }
    function off(i2, lat, dz) { return D3(P[i2].clone().addScaledVector(Lt[i2], lat).addScaledVector(UPV, dz || 0)); }
    var zTop = -1e9, iTop = 0;
    for (i = 0; i < NS; i++) {
      var j = (i + 1) % NS;
      rod(BR2, off(i, 0.55), off(j, 0.55), 0.09, C('#ff3b6e'), 5); rod(BR2, off(i, -0.55), off(j, -0.55), 0.09, C('#ff3b6e'), 5);
      rod(B, off(i, 0, -0.42), off(j, 0, -0.42), 0.2, C('#ffd23f'), 5);
      if (i % 2 === 0) rod(B, off(i, 0.62, -0.08), off(i, -0.62, -0.08), 0.06, C('#ffffff'), 4);
      var dp = D3(P[i]), land = inM(dp[0], dp[1]) > 0.5, gz = land ? DZ : -4, hz = dp[2] - (land ? DZ : 0);
      if (i % 7 === 0 && dp[2] - 0.6 - gz > 2.6) { rod(B, [dp[0], dp[1], gz], [dp[0], dp[1], dp[2] - 0.55], 0.28, i % 14 ? C('#3ec1f3') : C('#ffffff'), 8); if (land) blkC(dp[0], dp[1], 0.5); }
      if (P[i].y - DZ < 3.4 && inM(dp[0], dp[1]) > -1.5) blkC(dp[0], dp[1], 1.7);
      if (P[i].y > zTop) { zTop = P[i].y; iTop = i; }
    }
    for (var sd = -1; sd <= 1; sd += 2) { var line = []; for (i = 0; i <= NS; i++) line.push(off(i % NS, sd * 0.75, 0.05)); BL.strand(line, 1.6, function (n) { return EC[(n + (sd > 0 ? 3 : 0)) % EC.length]; }, 0.14, 1); }
    // 駅(北がわに ホームと しましまの屋根)
    var i0 = Math.round(2 / ds), i1 = Math.round(33 / ds), im = Math.round(17 / ds);
    for (i = i0; i < i1; i++) {
      var a0 = off(i, -1.3), a1 = off(i, -4.2), b1 = off(i + 1, -4.2), b0 = off(i + 1, -1.3);
      var zp = lz('o'); LB.o.quad([a0[0], a0[1], zp], [a1[0], a1[1], zp], [b1[0], b1[1], zp], [b0[0], b0[1], zp], (Math.floor(i / 2) & 1) ? C('#fff3c4') : C('#ffd6ec'));     // ホームの床(床の模様の層)
      var r0 = off(i, -4.4), r1 = off(i, 1.6), r2 = off(i + 1, 1.6), r3 = off(i + 1, -4.4);
      B.quad([r0[0], r0[1], DZ + 4.3], [r1[0], r1[1], DZ + 4.6], [r2[0], r2[1], DZ + 4.6], [r3[0], r3[1], DZ + 4.3], (Math.floor(i / 2) & 1) ? C('#ffffff') : C('#b07cff'));
      if ((i - i0) % 8 === 0) [-4.3, 1.6].forEach(function (lat) { var q = off(i, lat); cyl(B, q[0], q[1], DZ, 0.12, 0.12, 4.4, C('#ffffff'), 5); blkC(q[0], q[1], 0.3); });
    }
    var sgp = off(im, -4.5); sign(SG, A['名前'], '#b07cff', sgp[0], sgp[1], DZ + 5.2, 6.0, 1.3, hdg(-Lt[im].x, Lt[im].z), true);
    var st0 = off(i0, -2.75), st1 = off(i1, -2.75); NOTREE.push([st0[0], st0[1], st1[0], st1[1], 4.5]);     // ホームの上には 木を置かない
    B.mesh(matS, ROOT); BR2.mesh(glowMat(0.7), ROOT); BL.points(ROOT);
    // 車両 5両
    var cars = [];
    for (var c = 0; c < A['車両']; c++) {
      var CB = new Bag(), col = POP[c % POP.length];
      box(CB, 0, 0, 0.45, 2.1, 1.5, 0.7, col); box(CB, -0.55, 0, 1.0, 0.2, 1.4, 0.7, white(col, 0.3)); box(CB, 0.45, 0, 0.95, 0.12, 1.2, 0.3, C('#ffffff'));
      if (c === 0) { ball(CB, 1.05, 0, 0.55, 0.55, 0.78, 0.45, C('#ffd23f'), 10, 6); ball(CB, 1.45, 0, 0.75, 0.25, 0.25, 0.25, C('#ffffff'), 6, 4); }
      var cm = CB.mesh(matS, ROOT); cm.matrixAutoUpdate = false; cars.push(cm);
    }
    var s = 0, wait = 3, lap = false, riding = false, sTop = iTop * ds, tmpM = new THREE.Matrix4(), tz = new THREE.Vector3(), tu = new THREE.Vector3();
    function at(s1) { s1 = ((s1 % LT) + LT) % LT; var f = s1 / ds, a = Math.floor(f) % NS, b = (a + 1) % NS, u = f - Math.floor(f); return { p: P[a].clone().lerp(P[b], u), t: T[a].clone().lerp(T[b], u).normalize(), l: Lt[a] }; }
    function vel(s1) { if (s1 < sTop) return 6.5; var z = at(s1).p.y, v = 0.92 * Math.sqrt(42 + 19.6 * Math.max(0, zTop - z)); if (s1 > LT - 30) v = Math.min(v, 3 + (LT - s1) * 0.4); return Math.max(v, 3); }
    function placeCars() { for (var c2 = 0; c2 < cars.length; c2++) { var q = at(s - c2 * 2.35); tz.crossVectors(q.t, UPV).normalize(); tu.crossVectors(tz, q.t).normalize(); tmpM.makeBasis(q.t, tu, tz); tmpM.setPosition(q.p.x + tu.x * 0.15, q.p.y + tu.y * 0.15, q.p.z + tu.z * 0.15); cars[c2].matrix.copy(tmpM); cars[c2].matrixWorldNeedsUpdate = true; } }
    placeCars();
    var bp0 = off(im, -3.2), bd = [bp0[0], bp0[1]], lk = D3(P[im]);
    reg(A, [CX, CY - RB + 10], bd, hdg(Lt[im].x, -Lt[im].z));
    return { board: bd, look: [lk[0], lk[1]], dur: 60, length: LT, top: zTop - DZ,
      anim: function (dt) { if (wait > 0) { wait -= dt; } else { s += vel(s) * dt; if (s >= LT) { s = 0; lap = true; wait = riding ? 0 : 5; } } placeCars(); },
      begin: function () { s = 0; wait = 1.2; lap = false; riding = true; },
      end: function () { riding = false; wait = 3; },
      pose: function () { var q = at(s); return { x: q.p.x, y: -q.p.z, z: q.p.y + 0.45, hd: Math.atan2(-q.t.x, -q.t.z), pt: Math.asin(Math.max(-1, Math.min(1, q.t.y))) * 0.8 }; },
      progress: function () { return s / LT; }, done: function () { return lap; } };
  }

  // ---------- フリーフォール「びっくりタワー」 ----------
  function rideFall(A) {
    var x = A['位置'][0], y = A['位置'][1], Ht = A['高さ'], B = new Bag(), BG = new Bag(), BL = new Bulbs(), k;
    cyl(B, x, y, DZ, 4.8, 4.8, 0.5, stripeA([C('#ff8fb8'), C('#ffffff')], 16), 28);
    cyl(B, x, y, DZ, 2.0, 1.4, Ht, stripeY([C('#3ec1f3'), C('#ffffff')], 2.2), 12);
    cyl(B, x, y, DZ + Ht, 2.8, 2.6, 1.4, C('#ffd23f'), 14);
    B.add(new THREE.ConeGeometry(1.0, 4.5, 10), mat(x, y, DZ + Ht + 3.6, 1, 1, 1), C('#ff5d8f'));
    ball(BG, x, y, DZ + Ht + 6.4, 1.1, 1.1, 1.1, C('#fff0a0'), 12, 8);
    for (k = 0; k < 6; k++) { var a = k / 6 * TAU, line = []; for (var h = 1; h < Ht; h += 1) { var r = lerp(2.08, 1.48, h / Ht); line.push([x + Math.cos(a) * r, y + Math.sin(a) * r, DZ + h]); } BL.strand(line, 0.8, EC[k % EC.length], 0.16, 1); }
    var ring = []; for (k = 0; k <= 40; k++) { var a2 = k / 40 * TAU; ring.push([x + Math.cos(a2) * 2.9, y + Math.sin(a2) * 2.9, DZ + Ht + 1.45]); } BL.strand(ring, 0.6, function (n) { return EC[n % EC.length]; }, 0.18, 0);
    sign(SG, 'びっくり', '#ff5d8f', x + 2.9, y, DZ + Ht - 2.5, 3.2, 0.8, 90, false);
    sign(SG, 'びっくり', '#3ec1f3', x - 2.9, y, DZ + Ht - 2.5, 3.2, 0.8, 270, false);
    B.mesh(matS, ROOT); BG.mesh(matG, ROOT); BL.points(ROOT);
    var RG = grp(x, y, DZ + 0.6, 0), RB2 = new Bag(), RL = new Bulbs();
    cyl(RB2, 0, 0, -0.4, 2.35, 2.35, 1.6, C('#ffffff'), 18, true);
    torus(RB2, 0, 0, 0, 2.9, 0.3, C('#ff5d8f'), 'z', 6, 36);
    for (k = 0; k < 12; k++) { var a3 = k / 12 * TAU, c3 = Math.cos(a3), s3 = Math.sin(a3), cc = POP[k % POP.length]; box(RB2, c3 * 3.25, s3 * 3.25, 0.05, 0.75, 0.62, 0.14, cc, a3); box(RB2, c3 * 2.85, s3 * 2.85, 0.55, 0.12, 0.62, 1.0, cc, a3); RL.add(c3 * 3.7, s3 * 3.7, 0.15, EC[k % EC.length], 0.22, 0); }
    RB2.mesh(matS, RG); RL.points(RG);
    blkC(x, y, 4.9);
    var zb = DZ + 0.6, zt = DZ + Ht - 4, tf = Math.sqrt(2 * (zt - zb - 12) / 9.8), vf = 9.8 * tf, ab = vf * vf / (2 * 11.5), tb = vf / ab, T1 = 14 + tf + tb + 2.2, tp = 0, riding = false;
    function prof(t) {
      if (t < 1.5) return zb;
      if (t < 11.5) { var u = (t - 1.5) / 10; return zb + (zt - zb) * u * u * (3 - 2 * u); }
      if (t < 14) return zt + 0.06 * Math.sin(t * 9);
      var tau = t - 14; if (tau < tf) return zt - 4.9 * tau * tau;
      tau -= tf; if (tau < tb) return zb + 12 - (vf * tau - 0.5 * ab * tau * tau);
      return zb;
    }
    var ph = Math.atan2(-300 - y, 300 - x), bd = [x + 6.6 * Math.cos(0.15), y + 6.6 * Math.sin(0.15)];
    hubSign(A['名前'], '#3ec1f3', x + 6.4, y - 4.2, 90); reg(A, [x, y], bd, 90);
    return { board: bd, look: [x, y], startLook: [x + Math.cos(ph) * 300, y + Math.sin(ph) * 300], dur: T1,
      anim: function (dt) { tp += dt; if (!riding && tp > T1 + 4) tp = 0; RG.position.y = prof(tp); },
      begin: function () { tp = 0; riding = true; }, end: function () { riding = false; },
      pose: function () { return { x: x + 3.25 * Math.cos(ph), y: y + 3.25 * Math.sin(ph), z: prof(tp) + 0.12 }; },
      progress: function () { return tp / T1; }, done: function () { return tp >= T1; } };
  }

  // ---------- メリーゴーラウンド「くるくるメリー」 ----------
  function horseGeo() {
    var B = new Bag(), w = C('#ffffff'), m = C('#ffe9a8');
    ball(B, 0, 0, 0, 0.85, 0.33, 0.4, w, 12, 8);
    rod(B, [0.55, 0, 0.12], [0.85, 0, 0.62], 0.15, w, 6);
    ball(B, 0.98, 0, 0.7, 0.34, 0.17, 0.18, w, 10, 6);
    [-1, 1].forEach(function (sd) { B.add(new THREE.ConeGeometry(0.06, 0.18, 5), mat(0.88, sd * 0.08, 0.92, 1, 1, 1), w); rod(B, [0.5, sd * 0.16, -0.18], [0.92, sd * 0.16, -0.62], 0.06, w, 4); rod(B, [-0.5, sd * 0.16, -0.18], [-0.9, sd * 0.16, -0.58], 0.06, w, 4); });
    rod(B, [-0.8, 0, 0.12], [-1.2, 0, -0.25], 0.07, m, 4);
    for (var k = 0; k < 5; k++) ball(B, 0.62 + k * 0.07, 0, 0.3 + k * 0.12, 0.09, 0.07, 0.09, m, 5, 3);
    box(B, 0, 0, 0.4, 0.55, 0.72, 0.1, C('#ffd0e0'));
    return B;
  }
  function rideMerry(A) {
    var x = A['位置'][0], y = A['位置'][1], Rr = A['半径'], G = grp(x, y, DZ, 0), B = new Bag(), BG = new Bag(), BL = new Bulbs(), N = 12, k;
    cyl(B, 0, 0, 0, Rr, Rr, 0.5, stripeA(POP.map(function (c) { return white(c, 0.4); }), 24), 32);
    cyl(B, 0, 0, 0.5, 1.4, 1.4, 6.0, stripeA([C('#ffd23f'), C('#fff6d8'), C('#ff8fb8'), C('#fff6d8')], 12), 16);
    BG.add(new THREE.ConeGeometry(Rr + 0.8, 2.8, 24), mat(0, 0, 6.5 + 1.4, 1, 1, 1), stripeA([C('#ff5d8f'), C('#ffffff')], 24));
    cyl(B, 0, 0, 5.9, Rr + 0.8, Rr + 0.8, 0.65, stripeA(POP, 24), 32, true);
    for (k = 0; k < 36; k++) { var a = k / 36 * TAU; ball(B, Math.cos(a) * (Rr + 0.8), Math.sin(a) * (Rr + 0.8), 5.85, 0.28, 0.28, 0.22, POP[k % POP.length], 6, 4); }
    rod(B, [0, 0, 9.2], [0, 0, 10.6], 0.06, C('#ffffff'), 4); ball(BG, 0, 0, 10.7, 0.45, 0.45, 0.45, C('#fff0a0'), 10, 6);
    B.quad([0, 0, 10.5], [0, 1.2, 10.3], [0, 1.2, 9.8], [0, 0, 9.9], C('#3ec1f3'));
    for (k = 0; k < N; k++) { var pa = k / N * TAU; cyl(B, Math.cos(pa) * 6.6, Math.sin(pa) * 6.6, 0.5, 0.06, 0.06, 5.5, C('#ffd23f'), 5, true); }
    var rim = []; for (k = 0; k <= 72; k++) { var a2 = k / 72 * TAU; rim.push([Math.cos(a2) * (Rr + 0.85), Math.sin(a2) * (Rr + 0.85), 5.95]); } BL.strand(rim, 0.5, function (n) { return EC[n % EC.length]; }, 0.14, 0);
    for (k = 0; k < 12; k++) { var a3 = k / 12 * TAU; BL.strand([[Math.cos(a3) * (Rr + 0.75), Math.sin(a3) * (Rr + 0.75), 6.55], [0, 0, 9.25]], 0.55, EC[k % EC.length], 0.12, 1); }
    B.mesh(matS, G); BG.mesh(matG, G); BL.points(G);
    var HG = horseGeo(), HI = new THREE.InstancedMesh(HG.geo(), matS, N); HI.castShadow = true; G.add(HI); TRI += (N - 1) * HG.i.length / 3;
    for (k = 0; k < N; k++) { var hc = white(POP[k % POP.length], 0.35); HI.setColorAt(k, new THREE.Color().setRGB(hc[0], hc[1], hc[2])); }
    blkC(x, y, Rr + 0.5);
    var th = 0, tt = 0, rt = 0;
    function bob(j) { return 1.5 + 0.4 * Math.sin(2.2 * tt + j * 1.3); }
    function place() { G.rotation.y = th; for (var j = 0; j < N; j++) { var f = j / N * TAU; setInst(HI, j, Math.cos(f) * 6.6, Math.sin(f) * 6.6, bob(j), f + Math.PI / 2, 1.1); } HI.instanceMatrix.needsUpdate = true; }
    place(); HI.computeBoundingSphere();
    var bd = [x, y + Rr + 3]; hubSign(A['名前'], '#ff5d8f', x + 4.5, y + Rr + 2.5, 0); reg(A, [x, y], bd, 0);
    return { board: bd, look: [x, y], dur: 36,
      anim: function (dt) { th += 0.5 * dt; tt += dt; rt += dt; place(); },
      begin: function () { rt = 0; },
      pose: function () { var f = th; return { x: x + 6.6 * Math.cos(f), y: y + 6.6 * Math.sin(f), z: DZ + bob(0) + 0.44 * 1.1 - 0.75, hd: dirYaw(f + Math.PI / 2) }; },
      progress: function () { return rt / 36; }, done: function () { return rt >= 36; } };
  }

  // ---------- 空中ブランコ「そよかぜブランコ」 ----------
  function rideSwing(A) {
    var x = A['位置'][0], y = A['位置'][1], HZ = 13.5, CH = 10.5, N = 10, AMAX = 52 * D2R, WMAX = 1.5, k;
    var B = new Bag(), BL0 = new Bulbs();
    cyl(B, x, y, DZ, 3.0, 3.0, 0.4, stripeA([C('#7ed957'), C('#ffffff')], 16), 20);
    cyl(B, x, y, DZ, 1.1, 0.8, HZ, stripeY([C('#7ed957'), C('#ffffff')], 1.5), 12);
    var sp = []; for (var h = 0.6; h < HZ; h += 0.1) sp.push([x + Math.cos(h * 1.3) * 1.05, y + Math.sin(h * 1.3) * 1.05, DZ + h]); BL0.strand(sp, 0.5, function (n) { return EC[n % EC.length]; }, 0.13, 1);
    B.mesh(matS, ROOT); BL0.points(ROOT);
    var TG = grp(x, y, DZ + HZ, 0), TB = new Bag(), TGl = new Bag(), BL = new Bulbs();
    cyl(TB, 0, 0, -0.4, 4.6, 4.6, 0.8, stripeA([C('#ffd23f'), C('#ff8fb8')], 16), 24);
    TB.add(new THREE.ConeGeometry(5.2, 3.2, 20), mat(0, 0, 0.4 + 1.6, 1, 1, 1), stripeA([C('#3ec1f3'), C('#ffffff')], 20));
    ball(TGl, 0, 0, 3.9, 0.6, 0.6, 0.6, C('#fff0a0'), 10, 6);
    var rim = []; for (k = 0; k <= 60; k++) { var a = k / 60 * TAU; rim.push([Math.cos(a) * 5.25, Math.sin(a) * 5.25, 0.35]); } BL.strand(rim, 0.55, function (n) { return EC[n % EC.length]; }, 0.15, 1);
    TB.mesh(matS, TG); TGl.mesh(matG, TG); BL.points(TG);
    var seats = [];
    for (k = 0; k < N; k++) {
      var f = k / N * TAU, sg = new THREE.Group(); sg.position.set(Math.cos(f) * 4, -0.4, -Math.sin(f) * 4); sg.rotation.order = 'YXZ'; TG.add(sg);
      var SB = new Bag(), cc = POP[k % POP.length];
      rod(SB, [0, 0.3, 0], [0, 0.3, -CH], 0.025, C('#ffffff'), 3); rod(SB, [0, -0.3, 0], [0, -0.3, -CH], 0.025, C('#ffffff'), 3);
      box(SB, 0, 0, -CH - 0.05, 0.62, 0.72, 0.12, cc); box(SB, 0, -0.33, -CH + 0.3, 0.62, 0.08, 0.6, cc);
      SB.mesh(matS, sg); seats.push({ g: sg, f: f });
    }
    blkC(x, y, 4 + CH * Math.sin(AMAX) + 1.2);
    var tc = 0, th = 0, al = 0, riding = false, CYC = 44;
    function om(t) { if (t < 4) return 0; if (t < 12) return WMAX * (t - 4) / 8; if (t < 34) return WMAX; if (t < 42) return WMAX * (42 - t) / 8; return 0; }
    function place() { TG.rotation.y = th; for (var j = 0; j < N; j++) seats[j].g.rotation.set(0, seats[j].f, al); }
    place();
    var bd = [x, y - (4 + CH * Math.sin(AMAX) + 3)]; hubSign(A['名前'], '#7ed957', x + 5, y - (4 + CH * Math.sin(AMAX) + 2.5), 180); reg(A, [x, y], bd, 180);
    return { board: bd, look: [x, y], dur: CYC,
      anim: function (dt) { tc += dt; if (!riding && tc > CYC) tc = 0; var w = om(tc); th += w * dt; al = AMAX * Math.pow(w / WMAX, 2); place(); },
      begin: function () { tc = 0; riding = true; }, end: function () { riding = false; },
      pose: function () { var f = th, r = 4 + CH * Math.sin(al) + 0.3 * Math.sin(al); return { x: x + r * Math.cos(f), y: y + r * Math.sin(f), z: DZ + HZ - 0.4 - CH * Math.cos(al) + 0.08, hd: dirYaw(f + Math.PI / 2) }; },
      progress: function () { return tc / CYC; }, done: function () { return tc >= CYC; } };
  }

  // ---------- コーヒーカップ「ぐるぐるカップ」 ----------
  function rideCup(A) {
    var x = A['位置'][0], y = A['位置'][1], Rc = A['半径'], TG = grp(x, y, DZ, 0), B = new Bag(), BL = new Bulbs(), N = 6, k;
    cyl(B, 0, 0, 0, Rc, Rc, 0.4, stripeA([C('#fff3c4'), C('#ffd6ec'), C('#c9f0ff')], 18), 36);
    lathe(B, 0, 0, 0.4, [[0.01, 0], [1.6, 0.1], [2.3, 1.0], [2.2, 2.0], [1.2, 2.6], [0.4, 2.8], [0.01, 2.85]], 1, stripeA([C('#ffffff'), C('#7fd6ff')], 12), 18);
    rod(B, [1.8, 0, 1.5], [3.3, 0, 2.7], 0.22, C('#ffffff'), 6); torusF(B, -2.3, 0, 1.8, 0.65, 0.16, C('#ffffff'), 0, 1);
    ball(B, 0, 0, 3.35, 0.4, 0.4, 0.4, C('#ff5d8f'), 8, 6);
    var rim = []; for (k = 0; k <= 70; k++) { var a = k / 70 * TAU; rim.push([Math.cos(a) * (Rc - 0.2), Math.sin(a) * (Rc - 0.2), 0.45]); } BL.strand(rim, 0.6, function (n) { return EC[n % EC.length]; }, 0.14, 1);
    B.mesh(matS, TG); BL.points(TG);
    var cups = [];
    for (k = 0; k < N; k++) {
      var f = k / N * TAU, cg = new THREE.Group(); cg.position.set(Math.cos(f) * 6.6, 0.4, -Math.sin(f) * 6.6); TG.add(cg);
      var CB = new Bag(), c1 = POP[k % POP.length];
      lathe(CB, 0, 0, 0, [[0.01, 0], [1.25, 0], [1.7, 0.35], [1.9, 0.9], [1.95, 1.35], [1.8, 1.35], [1.65, 0.95], [1.25, 0.45], [0.01, 0.45]], 1, stripeA([c1, white(c1, 0.6)], 10), 18);
      torusF(CB, 2.0, 0, 0.85, 0.42, 0.11, c1, 0, 1); cyl(CB, 0, 0, 0.45, 0.25, 0.25, 0.5, C('#ffffff'), 8); torus(CB, 0, 0, 1.0, 0.5, 0.06, C('#ffd23f'), 'z', 4, 14);
      CB.mesh(matS, cg); cups.push({ g: cg, w: (k % 2 ? -1 : 1) * (1.2 + 0.25 * k), a: 0 });
    }
    blkC(x, y, Rc + 0.3);
    var th = 0, rt = 0;
    var bd = [x, y + Rc + 3]; hubSign(A['名前'], '#ffb03c', x - 4.5, y + Rc + 2.5, 0); reg(A, [x, y], bd, 0);
    return { board: bd, look: [x, y], dur: 32,
      anim: function (dt) { th += 0.45 * dt; rt += dt; TG.rotation.y = th; for (var j = 0; j < N; j++) { cups[j].a += cups[j].w * dt; cups[j].g.rotation.y = cups[j].a; } },
      begin: function () { rt = 0; },
      pose: function () { var b = th + cups[0].a, cx = x + 6.6 * Math.cos(th), cy = y + 6.6 * Math.sin(th); return { x: cx - 0.95 * Math.cos(b), y: cy - 0.95 * Math.sin(b), z: DZ + 0.85, hd: dirYaw(b) }; },
      progress: function () { return rt / 32; }, done: function () { return rt >= 32; } };
  }

  // ---------- バイキング「ゆらゆら海ぞく船」 ----------
  function rideShip(A) {
    var x = A['位置'][0], y = A['位置'][1], PZ = DZ + 12.5, AR = 9.5, B = new Bag(), BL0 = new Bulbs(), k;
    [-1, 1].forEach(function (sy) {
      [-1, 1].forEach(function (sx) { rod(B, [x + sx * 7.5, y + sy * 3.7, DZ], [x, y + sy * 3.7, PZ], 0.4, C('#ffffff'), 8); cyl(B, x + sx * 7.5, y + sy * 3.7, DZ, 0.8, 0.8, 0.4, C('#ffd23f'), 10); BL0.strand([[x + sx * 7.5, y + sy * 3.9, DZ + 0.5], [x, y + sy * 3.9, PZ - 0.5]], 0.9, EC[(sx + 2 + sy) % EC.length], 0.13, 1); });
    });
    rod(B, [x, y - 4.2, PZ], [x, y + 4.2, PZ], 0.45, C('#ff5d8f'), 8);
    B.mesh(matS, ROOT); BL0.points(ROOT);
    var G = grp(x, y, PZ, 0), SB = new Bag(), BL = new Bulbs();
    SB.add(new THREE.SphereGeometry(1, 20, 8, 0, TAU, Math.PI / 2, Math.PI / 2), mat(0, 0, -AR, 7.5, 2.4, 2.3), function (xx, yy) { return yy > -0.25 ? C('#ffd23f') : (yy > -0.55 ? C('#ff5d8f') : C('#3ec1f3')); });
    box(SB, 0, 0, -AR + 0.05, 14.4, 4.6, 0.2, C('#e8b878'));
    [-1, 1].forEach(function (sd) { SB.add(new THREE.ConeGeometry(0.9, 3.4, 8), mat(sd * 7.0, 0, -AR + 1.0, 1, 1, 1, 0, 0, -sd * 0.55), C('#ffd23f')); ball(SB, sd * 7.9, 0, -AR + 2.6, 0.45, 0.45, 0.45, C('#ff5d8f'), 8, 6); });
    rod(SB, [0, 0, -AR], [0, 0, -1.2], 0.12, C('#ffffff'), 5);
    box(SB, 0.6, 0, -4.8, 0.08, 3.6, 3.6, stripeY([C('#ffffff'), C('#ff8fb8')], 0.12));
    SB.quad([0, 0, -1.2], [1.3, 0, -1.5], [1.3, 0, -2.1], [0, 0, -2.2], C('#7ed957'));
    [-1, 1].forEach(function (sx) { [-1, 1].forEach(function (sy) { rod(SB, [0, sy * 2.9, 0], [sx * 5.6, sy * 2.6, -AR + 0.3], 0.18, C('#ffffff'), 6); }); });
    for (var lx = -5.4; lx <= 5.5; lx += 1.8) box(SB, lx, 0, -AR + 0.3, 0.5, 4.0, 0.3, C('#ff8fb8'));
    var edge = []; for (k = 0; k <= 40; k++) { var a = k / 40 * TAU; edge.push([7.55 * Math.cos(a), 2.45 * Math.sin(a), -AR + 0.12]); } BL.strand(edge, 0.5, function (n) { return EC[n % EC.length]; }, 0.14, 1);
    SB.mesh(matS, G); BL.points(G);
    var sgp = [x - 9.5, y + 5]; hubSign(A['名前'], '#3ec1f3', sgp[0], sgp[1], 0);
    blkR(x, y, 2 * (AR * Math.sin(66 * D2R) + 7.8), 9.2, 0);
    var tc = 0, ang = 0, riding = false, CYC = 38;
    function amp(t) { if (t < 3) return 0; if (t < 15) return 1.15 * (t - 3) / 12; if (t < 27) return 1.15; if (t < 35) return 1.15 * (35 - t) / 8; return 0; }
    var bd = [x - 3, y + 7.2]; reg(A, [x, y], bd, 0);
    return { board: bd, look: [x, y], startLook: [x, y - 300], dur: CYC,          // 船の南がわに すわって 外(南)を見る
      anim: function (dt) { tc += dt; if (!riding && tc > CYC) tc = 0; ang = amp(tc) * Math.sin(TAU * (tc - 3) / 6.5); G.rotation.z = ang; },
      begin: function () { tc = 0; riding = true; }, end: function () { riding = false; },
      pose: function () { var lx2 = 5.2, lz = -AR + 0.85, c = Math.cos(ang), s = Math.sin(ang); return { x: x + lx2 * c - lz * s, y: y - 1.2, z: PZ + lx2 * s + lz * c }; },
      progress: function () { return tc / CYC; }, done: function () { return tc >= CYC; } };
  }

  // ---------- ゴーカート「ぶんぶんサーキット」 ----------
  function rideKart(A) {
    var V = A['線'].map(function (p) { return new THREE.Vector3(p[0], p[1], 0); }), curve = new THREE.CatmullRomCurve3(V, true, 'catmullrom', 0.5);
    var LK = curve.getLength(), NS = Math.ceil(LK / 1.0), P = curve.getSpacedPoints(NS); P.pop(); NS = P.length;
    var ds = LK / NS, TT = [], KAP = [], i, O = LB.o, B = new Bag(), BL = new Bulbs(), z = lz('o'), mx = 0, my = 0;
    for (i = 0; i < NS; i++) { var tn = P[(i + 1) % NS].clone().sub(P[(i - 1 + NS) % NS]).normalize(); TT.push(tn); mx += P[i].x / NS; my += P[i].y / NS; }
    for (i = 0; i < NS; i++) { var ta = TT[(i - 2 + NS) % NS], tb = TT[(i + 2) % NS]; KAP[i] = (ta.x * tb.y - ta.y * tb.x) / (4 * ds); }     // 曲がりぐあい(左へ曲がると +)
    // 2026-12-14 きついカーブの内がわは、コースのはしが うしろへ折れ返して 同じ高さで重なり(チカチカ)、ふちの赤白が ぐちゃぐちゃだった → 内がわだけ カーブの半径の 85% までに ちぢめる
    function latC(i2, lat) { var m = 0; for (var d = -3; d <= 3; d++) { var kk = KAP[((i2 + d) % NS + NS) % NS]; if (kk * lat < 0 && Math.abs(kk) > m) m = Math.abs(kk); } return m > 0 && Math.abs(lat) > 0.85 / m ? (lat < 0 ? -1 : 1) * 0.85 / m : lat; }
    function E(i2, lat) { i2 = ((i2 % NS) + NS) % NS; var p = P[i2], t = TT[i2], l = latC(i2, lat); return [p.x + t.y * l, p.y - t.x * l]; }
    for (i = 0; i < NS; i++) {
      var a = E(i, -3.5), b = E(i, 3.5), c = E(i + 1, 3.5), d = E(i + 1, -3.5);
      O.quad([a[0], a[1], z], [b[0], b[1], z], [c[0], c[1], z], [d[0], d[1], z], i < 3 ? ((i & 1) ? C('#ffffff') : C('#b07cff')) : C('#5d6378'));
      [[-4.2, -3.5], [3.5, 4.2]].forEach(function (e) { var p0 = E(i, e[0]), p1 = E(i, e[1]), p2 = E(i + 1, e[1]), p3 = E(i + 1, e[0]); O.quad([p0[0], p0[1], z], [p1[0], p1[1], z], [p2[0], p2[1], z], [p3[0], p3[1], z], (Math.floor(i / 2) & 1) ? C('#ffffff') : C('#ff3b5c')); });
      if (i % 3 === 0) { var q = E(i, 0); blkC(q[0], q[1], 4.6); }
      if (i % 4 === 0) [-4.8, 4.8].forEach(function (lat) { var q2 = E(i, lat); var ins = (q2[0] - mx) * (q2[0] - mx) + (q2[1] - my) * (q2[1] - my) < (P[i].x - mx) * (P[i].x - mx) + (P[i].y - my) * (P[i].y - my); if (!ins) { cyl(B, q2[0], q2[1], DZ, 0.35, 0.35, 0.55, (i / 4) % 2 ? C('#ffd23f') : C('#3ec1f3'), 8); BL.add(q2[0], q2[1], DZ + 0.7, EC[(i / 4) % EC.length], 0.18, 1, i); } });
    }
    B.mesh(matS, KOMONO); BL.points(ROOT);
    var karts = [];
    for (var k = 0; k < 5; k++) {
      var KB = new Bag(), col = POP[(k + 1) % POP.length];
      box(KB, 0, 0, 0.32, 1.9, 1.15, 0.25, col); box(KB, 0.85, 0, 0.32, 0.4, 1.3, 0.3, C('#ffffff')); box(KB, -0.35, 0, 0.62, 0.45, 0.7, 0.5, white(col, 0.4));
      rod(KB, [0.25, 0, 0.45], [0.05, 0, 0.85], 0.04, C('#ffffff'), 4); torus(KB, 0.05, 0, 0.88, 0.18, 0.04, C('#ffd23f'), 'z', 4, 10);
      [[0.6, 0.6], [0.6, -0.6], [-0.6, 0.6], [-0.6, -0.6]].forEach(function (w) { KB.add(new THREE.CylinderGeometry(0.24, 0.24, 0.22, 10), mat(w[0], w[1], 0.24, 1, 1, 1, 0, Math.PI / 2), C('#3a3d52')); });
      var km = KB.mesh(matS, ROOT); karts.push({ m: km, s: k * LK / 5, v: 7.2 + 0.6 * k });
    }
    function at(s1) { s1 = ((s1 % LK) + LK) % LK; var f = s1 / ds, a2 = Math.floor(f) % NS, b2 = (a2 + 1) % NS, u = f - Math.floor(f); return { x: lerp(P[a2].x, P[b2].x, u), y: lerp(P[a2].y, P[b2].y, u), t: TT[a2] }; }
    function placeK(K) { var q = at(K.s); K.m.position.set(q.x, DZ + 0.08, -q.y); K.m.rotation.y = Math.atan2(q.t.y, q.t.x); }
    karts.forEach(placeK);
    var riding = false, dist = 0, out = [P[0].x - mx, P[0].y - my], ol = Math.hypot(out[0], out[1]);
    var bd = [P[0].x + out[0] / ol * 7.2, P[0].y + out[1] / ol * 7.2]; hubSign(A['名前'], '#7ed957', bd[0] + 2.5, bd[1] + 1.5, hdg(out[0], out[1])); reg(A, [mx, my], bd, hdg(out[0], out[1]));
    return { board: bd, look: [P[0].x, P[0].y], dur: 2 * LK / 10, length: LK,
      anim: function (dt) { karts.forEach(function (K, j) { if (riding && j === 0) { K.s += 10 * dt; dist += 10 * dt; } else K.s += K.v * dt; placeK(K); }); },
      begin: function () { riding = true; dist = 0; karts[0].s = 0; }, end: function () { riding = false; },
      pose: function () { var q = at(karts[0].s); return { x: q.x, y: q.y, z: DZ + 0.12, hd: dirYaw(Math.atan2(q.t.y, q.t.x)) }; },
      progress: function () { return dist / (2 * LK); }, done: function () { return dist >= 2 * LK; } };
  }

  // ---------- 気球「ふわふわ気球」 ----------
  function rideBalloon(A) {
    var x = A['位置'][0], y = A['位置'][1], UP = A['上がる高さ'], B = new Bag(), k;
    cyl(B, x, y, DZ, 4.5, 4.5, 0.35, stripeA([C('#b07cff'), C('#ffffff')], 16), 24); torus(B, x, y, DZ + 1.0, 4.4, 0.08, C('#ffd23f'), 'z', 4, 40);
    for (k = 0; k < 12; k++) { var a = k / 12 * TAU; cyl(B, x + Math.cos(a) * 4.4, y + Math.sin(a) * 4.4, DZ, 0.06, 0.06, 1.0, C('#ffffff'), 4, true); }
    box(B, x + 3.2, y - 2.6, DZ + 0.8, 1.2, 1.0, 1.2, C('#ff8fb8'));
    B.mesh(matS, ROOT);
    var matB = glowMat(0.5), G = grp(x, y, DZ + 0.35, 0), EB = new Bag(), GB2 = new Bag();
    lathe(EB, 0, 0, 4.2, [[0.01, 0], [1.2, 0.3], [3.5, 2.2], [6.2, 5.5], [7.0, 8.5], [6.4, 11.5], [4.5, 13.6], [1.5, 14.6], [0.01, 14.8]], 1, stripeA(POP, 12), 24);
    EB.mesh(matB, G);
    box(GB2, 0, 0, 0.55, 2.6, 2.6, 1.1, C('#ffb03c')); torus(GB2, 0, 0, 1.12, 1.45, 0.1, C('#ffffff'), 'z', 4, 4);
    [[1.2, 1.2], [1.2, -1.2], [-1.2, 1.2], [-1.2, -1.2]].forEach(function (c) { rod(GB2, [c[0], c[1], 1.1], [c[0] * 0.8, c[1] * 0.8, 4.4], 0.04, C('#ffffff'), 3); });
    ball(GB2, 0, 0, 3.4, 0.3, 0.3, 0.3, C('#ffcf60'), 6, 4);
    GB2.mesh(matS, G);
    var tg = new THREE.CylinderGeometry(0.04, 0.04, 1, 4, 1, true); tg.translate(0, 0.5, 0);
    var tether = new THREE.Mesh(tg, new THREE.MeshLambertMaterial({ color: 0xffffff })); tether.position.set(x, DZ + 0.35, -y); ROOT.add(tether);
    blkC(x, y, 4.8);
    var tc = 0, riding = false, CYC = 61, zb = 0;
    function prof(t) { var u; if (t < 3) return 0; if (t < 28) { u = (t - 3) / 25; return UP * u * u * (3 - 2 * u); } if (t < 36) return UP; if (t < 58) { u = (t - 36) / 22; return UP * (1 - u * u * (3 - 2 * u)); } return 0; }
    var bd = [x, y + 7]; hubSign(A['名前'], '#b07cff', x - 4.5, y + 6.5, 0); reg(A, [x, y], bd, 0);
    return { board: bd, look: [x, y], startLook: [300, -420], dur: CYC,
      anim: function (dt) { tc += dt; if (!riding && tc > CYC + 6) tc = 0; zb = prof(tc); var sw = Math.min(1, zb / 20); G.position.set(x + Math.sin(tc * 0.4) * 1.2 * sw, DZ + 0.35 + zb, -(y + Math.cos(tc * 0.33) * 0.9 * sw)); G.rotation.z = Math.sin(tc * 0.5) * 0.02 * sw; tether.scale.y = Math.max(0.05, zb); tether.visible = zb > 0.3; tether.position.x = x; tether.rotation.z = -Math.sin(tc * 0.4) * 1.2 * sw / Math.max(1, zb); },
      begin: function () { tc = 0; riding = true; }, end: function () { riding = false; },
      pose: function () { return { x: G.position.x + 0.4, y: -G.position.z, z: G.position.y + 0.12 }; },
      progress: function () { return tc / CYC; }, done: function () { return tc >= CYC; } };
  }

  // ================= 中に入れる建物・ステージ =================
  function walls(x, y, deg) {
    function L(lx, ly) { return l2w(x, y, deg, lx, ly); }
    return { L: L, wall: function (Bg, lx0, ly0, lx1, ly1, h, col, th, z0) {
      var c = L((lx0 + lx1) / 2, (ly0 + ly1) / 2), along = Math.abs(lx1 - lx0) > Math.abs(ly1 - ly0), len = along ? Math.abs(lx1 - lx0) : Math.abs(ly1 - ly0);
      var sx = along ? len + th : th, sy = along ? th : len + th; box(Bg, c[0], c[1], (z0 || DZ) + h / 2, sx, sy, h, col, -deg * D2R); blkR(c[0], c[1], sx, sy, deg);
    } };
  }
  function ghostGeo() {
    var B = new Bag(), w = C('#ffffff');
    lathe(B, 0, 0, 0, [[0.8, 0], [0.62, 0.12], [0.76, 0.3], [0.7, 1.0], [0.5, 1.45], [0.01, 1.62]], 1, w, 12);
    [-1, 1].forEach(function (sd) { rod(B, [sd * 0.62, 0, 0.95], [sd * 1.05, 0.15, 1.2], 0.09, w, 4); ball(B, sd * 1.08, 0.15, 1.23, 0.13, 0.13, 0.13, w, 5, 4); });
    return B;
  }
  // ---------- おばけのやかた(中は くねくねの暗い通路) ----------
  function buildObake(A) {
    var x = A['位置'][0], y = A['位置'][1], deg = A['向き'], WL = walls(x, y, deg), L = WL.L, B = new Bag(), BI = new Bag(), BG = new Bag(), BA = new Bag(), O = new Bag();
    var out = C('#8a52c8'), dark = C('#2e1a42'), H7 = 7.2;
    WL.wall(B, -12, 8, -10.6, 8, H7, out, 0.4); WL.wall(B, -7.4, 8, 7.4, 8, H7, out, 0.4); WL.wall(B, 10.6, 8, 12, 8, H7, out, 0.4);
    WL.wall(B, -12, -8, 12, -8, H7, out, 0.4); WL.wall(B, -12, -8, -12, 8, H7, out, 0.4); WL.wall(B, 12, -8, 12, 8, H7, out, 0.4);
    WL.wall(BI, -6, -5, -6, 8, 4.5, dark, 0.4); WL.wall(BI, 0, -8, 0, 5, 4.5, dark, 0.4); WL.wall(BI, 6, -5, 6, 8, 4.5, dark, 0.4);
    var cz = L(0, 0); box(BI, cz[0], cz[1], DZ + 4.7, 24, 16, 0.3, dark, -deg * D2R);
    [[-10.6, -7.4], [7.4, 10.6]].forEach(function (g) { var q = L((g[0] + g[1]) / 2, 8); box(B, q[0], q[1], DZ + 4.4, 3.4, 0.5, 1.2, out, -deg * D2R); });
    box(B, cz[0], cz[1], DZ + H7 + 0.2, 24.8, 16.8, 0.4, C('#4a2a78'), -deg * D2R);
    // 屋根の上: とがった塔・ゆがんだ煙突
    [[-9.5, -5], [9.5, -5], [0, -3]].forEach(function (t, k) { var q = L(t[0], t[1]), hh = k === 2 ? 6 : 4.5; cyl(B, q[0], q[1], DZ + H7, 2.0, 2.0, hh, stripeY([C('#a070e0'), C('#8a52c8')], 0.9), 10); B.add(new THREE.ConeGeometry(2.7, 5.5, 10), mat(q[0], q[1], DZ + H7 + hh + 2.75, 1, 1, 1, 0, 0.08 * (k - 1)), C(k === 2 ? '#7ed957' : '#ff8fb8')); ball(BG, q[0], q[1], DZ + H7 + hh + 5.8, 0.4, 0.4, 0.4, C('#c8ff7a'), 8, 5); });
    // まど(夜は 黄緑に光る)・扉のふち
    [-9, -3, 3, 9].forEach(function (lx, k) { var q = L(lx, 8.25); box(BG, q[0], q[1], DZ + 5.6 + (k % 2) * 0.3, 1.5, 0.1, 1.6, C('#d8ff8a'), -deg * D2R + (k - 1.5) * 0.08); });
    [-9, 9].forEach(function (lx) { var q = L(lx, 8.25); box(B, q[0], q[1], DZ + 3.75, 3.6, 0.15, 0.3, C('#ffb03c'), -deg * D2R); [-1.65, 1.65].forEach(function (o) { var q2 = L(lx + o, 8.25); box(B, q2[0], q2[1], DZ + 1.9, 0.3, 0.15, 3.8, C('#ffb03c'), -deg * D2R); }); });
    var s1 = L(0, 8.3); sign(SG, A['名前'], '#6a2a9a', s1[0], s1[1], DZ + 4.2, 8.5, 1.7, deg, false);
    var s2 = L(-9, 8.35); sign(SG, 'いりぐち', '#7ed957', s2[0], s2[1], DZ + 4.4, 2.6, 0.62, deg, false);
    var s3 = L(9, 8.35); sign(SG, 'でぐち', '#ff8fb8', s3[0], s3[1], DZ + 4.4, 2.6, 0.62, deg, false);
    // 中: うす紫に光る板・暗い床
    [[-12, 0, 90], [-6, -1, 90], [0, 1, 90], [6, -1, 90], [12, 0, 90], [-3, -8, 0], [3, -8, 0]].forEach(function (p, k) { var q = L(p[0] + (p[2] === 90 ? (p[0] > 0 ? -0.25 : 0.25) : 0), p[1] + (p[2] === 0 ? 0.25 : 0)); box(BA, q[0], q[1], DZ + 2.4, p[2] === 90 ? 0.06 : 1.4, p[2] === 90 ? 1.4 : 0.06, 1.0, k % 2 ? C('#9a6aff') : C('#6affc8'), -deg * D2R); });
    var f0 = L(-12, -8), f1 = L(12, -8), f2 = L(12, 8), f3 = L(-12, 8), zf = lz('o'); LB.o.quad([f0[0], f0[1], zf], [f1[0], f1[1], zf], [f2[0], f2[1], zf], [f3[0], f3[1], zf], C('#241532'));
    forbidR(x, y, 25.5, 17.5, deg);                     // 建物の中には 色の道も 木も 入れない
    B.mesh(matS, ROOT); BI.mesh(matS, ROOT); BG.mesh(matG, ROOT); BA.mesh(matGA, ROOT);
    // おばけ(顔なし・手は2本)。中に 8・屋根のまわりに 3
    var gl = [[-9, -2, 2.0], [-3, 0, 2.3], [3, -1, 2.1], [9, 0, 2.2], [-9, 5, 2.2], [3, 5, 1.9], [-3, -6.5, 2.2], [9, -6.5, 2.4], [-5, 2, H7 + 2.5], [5, 0, H7 + 3.5], [0, 9.5, 5.8]];
    var GG = ghostGeo(); GHOSTS = new THREE.InstancedMesh(GG.geo(), matGA, gl.length); GHOSTS.frustumCulled = false; ROOT.add(GHOSTS); TRI += (gl.length - 1) * GG.i.length / 3;
    gl.forEach(function (p, k) { var q = L(p[0], p[1]); GHOST0.push([q[0], q[1], DZ + p[2], k]); var c = k % 3 === 0 ? [0.85, 1, 0.92] : (k % 3 === 1 ? [0.92, 0.88, 1] : [1, 1, 1]); GHOSTS.setColorAt(k, new THREE.Color().setRGB(c[0], c[1], c[2])); });
    var path = [[-9, 11], [-9, 6], [-9, -6.4], [-3, -6.4], [-3, 6.4], [3, 6.4], [3, -6.4], [9, -6.4], [9, 6], [9, 11]].map(function (p) { return L(p[0], p[1]); });
    reg(A, [x, y], L(-9, 11), deg); ATT[A['鍵']].path = path; ATT[A['鍵']].exit = L(9, 11);
    return null;
  }
  // ---------- かがみの迷路 ----------
  function buildMaze(A) {
    var x = A['位置'][0], y = A['位置'][1], deg = A['向き'], WL = walls(x, y, deg), L = WL.L, B = new Bag(), M = new Bag(), BG = new Bag(), BA = new Bag(), BL = new Bulbs();
    var out = C('#7fd6ff'), H5 = 5.6;
    WL.wall(B, -10, 8, -1.6, 8, H5, out, 0.4); WL.wall(B, 1.6, 8, 10, 8, H5, out, 0.4);
    WL.wall(B, -10, -8, 6.4, -8, H5, out, 0.4); WL.wall(B, 9.6, -8, 10, -8, H5, out, 0.4);
    WL.wall(B, -10, -8, -10, 8, H5, out, 0.4); WL.wall(B, 10, -8, 10, 8, H5, out, 0.4);
    var mc = [C('#a8dcff'), C('#ffbfe0'), C('#bff5c8'), C('#ffe9a0')];
    // 中の床: 水色と白の市松もよう(外の床と ちがう所にいると分かる)
    var MO = LB.o, zm = lz('o');
    for (var gx = -10; gx < 10; gx += 2) for (var gy = -8; gy < 8; gy += 2) { var c0 = L(gx, gy), c1 = L(gx + 2, gy), c2 = L(gx + 2, gy + 2), c3 = L(gx, gy + 2), cc = ((gx + gy) / 2) & 1 ? C('#ffffff') : C('#9fd8ff'); MO.quad([c0[0], c0[1], zm], [c1[0], c1[1], zm], [c2[0], c2[1], zm], [c3[0], c3[1], zm], cc); }
    forbidR(x, y, 21.5, 17.5, deg);
    [[-2, 4, -2, 8], [2, 4, 2, 8], [-10, 4, -5, 4], [5, 4, 10, 4], [-6, 0, 10, 0], [-6, -4, -6, 0], [-6, -4, 6, -4], [2, -4, 2, -1.5]].forEach(function (s, k) { WL.wall(M, s[0], s[1], s[2], s[3], 3.6, mc[k % mc.length], 0.3); });
    var cz = L(0, 0); box(B, cz[0], cz[1], DZ + 4.0, 20, 16, 0.3, C('#cfe6ff'), -deg * D2R);
    box(B, cz[0], cz[1], DZ + H5 + 0.2, 20.8, 16.8, 0.4, C('#3ec1f3'), -deg * D2R);
    for (var k = 0; k < 7; k++) { var q = L(-8 + k * 2.7, 8.25); box(BG, q[0], q[1], DZ + 4.7, 1.3, 0.1, 1.3, POP[k % POP.length], -deg * D2R, 0, Math.PI / 4); }
    [[-6, 2], [4, 2], [-8, -6], [0, -6], [6, -2]].forEach(function (p, k) { var q = L(p[0], p[1]); box(BA, q[0], q[1], DZ + 3.82, 1.0, 1.0, 0.05, POP[(k + 2) % POP.length], -deg * D2R + Math.PI / 4); });
    var tp = []; for (var a = 0; a <= 1; a += 0.02) { var q2 = L(-10 + 20 * a, 8.3); tp.push([q2[0], q2[1], DZ + H5 + 0.1]); } BL.strand(tp, 0.5, function (n) { return EC[n % EC.length]; }, 0.14, 1);
    var s1 = L(0, 8.35); sign(SG, A['名前'], '#3ec1f3', s1[0], s1[1], DZ + 3.2, 6.5, 1.4, deg, false);
    var s2 = L(8, -8.35); sign(SG, 'でぐち', '#ff8fb8', s2[0], s2[1], DZ + 3.5, 2.6, 0.62, deg + 180, false);
    var matM = new THREE.MeshPhongMaterial({ vertexColors: true, specular: 0xffffff, shininess: 110, emissive: 0x2a3550, side: THREE.DoubleSide });
    B.mesh(matS, ROOT); M.mesh(matM, ROOT); BG.mesh(matG, ROOT); BA.mesh(matGA, ROOT); BL.points(ROOT);
    var path = [[0, 10.5], [0, 6], [0, 2], [-8, 2], [-8, -2], [-8, -6], [8, -6], [8, -10.5]].map(function (p) { return L(p[0], p[1]); });
    reg(A, [x, y], L(0, 10.5), deg); ATT[A['鍵']].path = path; ATT[A['鍵']].exit = L(8, -10.5);
    return null;
  }
  // ---------- にじのステージ(マスコットが おどる) ----------
  function buildStage(A) {
    var x = A['位置'][0], y = A['位置'][1], deg = A['向き'], L = function (lx, ly) { return l2w(x, y, deg, lx, ly); }, yw = -deg * D2R, B = new Bag(), BG = new Bag(), BL = new Bulbs();
    var a = deg * D2R, fx = Math.sin(a), fy = Math.cos(a);
    box(B, x, y, DZ + 0.6, 14, 8, 1.2, C('#fff3c4'), yw);
    for (var k = 0; k < 14; k++) { var q = L(-6.5 + k, 4.03); box(B, q[0], q[1], DZ + 0.6, 1.0, 0.08, 1.15, POP[k % POP.length], yw); }
    var bw = L(0, -3.75); box(B, bw[0], bw[1], DZ + 1.2 + 3.6, 14, 0.5, 7.2, C('#b07cff'), yw);
    var bc = L(0, -3.45); for (k = 0; k < 6; k++) torusF(BG, bc[0], bc[1], DZ + 1.2 + 1.0, 5.6 - k * 0.38, 0.17, POP[k], fx, fy, Math.PI, 0, 5, 26);
    var st = L(0, -3.6); B.add(new THREE.IcosahedronGeometry(1.3, 0), mat(st[0], st[1], DZ + 9.5, 1, 0.45, 1, yw), C('#ffd23f')); ball(BG, st[0], st[1], DZ + 9.5, 0.5, 0.5, 0.5, C('#fff0a0'), 8, 5);
    [-6.2, 6.2].forEach(function (lx) { var q = L(lx, 2.4); box(B, q[0], q[1], DZ + 2.2, 1.3, 1.1, 2.0, C('#3a3d52'), yw); var q2 = L(lx, 2.97); cyl(BG, q2[0], q2[1], DZ + 2.2, 0.4, 0.4, 0.05, C('#ff5d8f'), 10); var sp = L(lx * 1.08, 3.8); rod(B, [sp[0], sp[1], DZ + 1.2], [sp[0], sp[1], DZ + 6.5], 0.08, C('#ffffff'), 4); ball(BG, sp[0], sp[1], DZ + 6.6, 0.35, 0.35, 0.3, C('#fff6c0'), 8, 5); });
    var stp = L(0, 4.7); box(B, stp[0], stp[1], DZ + 0.3, 3.2, 1.4, 0.6, C('#ff8fb8'), yw);
    var top = []; for (k = 0; k <= 28; k++) { var q3 = L(-7 + k * 0.5, -3.45); top.push([q3[0], q3[1], DZ + 8.5]); } BL.strand(top, 0.5, function (n) { return EC[n % EC.length]; }, 0.15, 1);
    for (k = 0; k <= 32; k++) { var th = k / 32 * Math.PI, q4 = L(Math.cos(th) * 6.0, -3.4); BL.add(q4[0], q4[1], DZ + 2.2 + Math.sin(th) * 6.0, EC[k % EC.length], 0.18, 1, k); }
    var sgp = L(0, -3.4); sign(SG, A['名前'], '#ff5d8f', sgp[0], sgp[1], DZ + 8.0 + 0.0, 6.0, 1.2, deg, false);
    B.mesh(matS, ROOT); BG.mesh(matG, ROOT); BL.points(ROOT);
    [[-2.6, '#ff8fb8', '#ffd23f'], [2.6, '#7fd6ff', '#ff8fb8']].forEach(function (m, k2) { var q = L(m[0], 0), g = grp(q[0], q[1], DZ + 1.2, 0), MB = new Bag(); mascot(MB, 0, 0, 0, 1.7, deg, C(m[1]), C(m[2])); MB.mesh(matS, g); BOBS.push({ g: g, ph: k2 * 1.6, up: 0.35, y0: DZ + 1.2, twist: 0.35, yaw0: 0 }); });
    blkR(x, y, 14.4, 8.4, deg); blkR(stp[0], stp[1], 3.4, 1.6, deg);
    reg(A, [x, y], L(0, 8), deg);
    return null;
  }

  // ================= 木・花だん・色の道・パラソル(あいている所を にぎやかに) =================
  function segD(px, py, ax, ay, bx, by) { var dx = bx - ax, dy = by - ay, L2 = dx * dx + dy * dy, t = L2 ? clamp(((px - ax) * dx + (py - ay) * dy) / L2, 0, 1) : 0; return Math.hypot(px - ax - dx * t, py - ay - dy * t); }
  function freeAt(x, y, r) { if (blocked(x, y)) return false; for (var k = 0; k < 8; k++) if (blocked(x + r * Math.cos(k * TAU / 8), y + r * Math.sin(k * TAU / 8))) return false; return true; }
  // ================= 色の道(広場・通り → 乗り物の乗り場・建物の入口と出口) =================
  // 2026-12-14 作りかえ: 前は 広場から まっすぐの線で、乗り物や建物を 突きぬけていた(道なのに 途中で止まる)。
  //   今は 1m のマス目で「道の幅 + すきま」が とれる所だけを通る いちばん近い道を さがし、まっすぐに なおしてから 描く。
  //   道の色は 全部 同じ色(重なっても チカチカしない)。道ごとの色は まん中の 小さな星で見せる(星どうしは 重ならない)
  var PW = 4.2, PATHC = null;
  function buildPaths(PATHS, GOALS) {
    PATHC = C('#fff3df');
    var G = 1.0, HC = PW / 2 + 0.25;
    var x0 = CX - RA * (1 + DP) - 2, y0 = CY - RB * (1 + DP) - 2, nx = Math.ceil(2 * RA * (1 + DP) / G) + 5, ny = Math.ceil(2 * RB * (1 + DP) / G) + 5, N = nx * ny;
    var ec = EC0['中心'], er = EC0['半径'], RO = RINGR + 3.9, SE = SL + 3.9;
    function cx(i) { return x0 + (i % nx + 0.5) * G; } function cy(i) { return y0 + (Math.floor(i / nx) + 0.5) * G; }
    function stL(x, y) { var dx = x - GATE[0], dy = y - GATE[1]; return [dx * SU[0] + dy * SU[1], dx * SR[0] + dy * SR[1]]; }   // 通りの (s, 横)
    // 1. 通れるマス(道の幅の半分 + 0.25m の すきまが とれる所)
    var free = new Uint8Array(N), i, j;
    for (i = 0; i < N; i++) {
      var x = cx(i), y = cy(i), q;
      if (inM(x, y) < HC + 1.6) continue;
      if (Math.hypot(x - PC[0], y - PC[1]) < RO) continue;                       // 広場とパレードの道(そこは もう道)
      if (Math.hypot(x - ec[0], y - ec[1]) < er + 0.5) continue;                  // イベントの広場
      q = stL(x, y); if (q[0] > -6 && q[0] < SE && Math.abs(q[1]) < 4.85) continue;   // にじいろ通り
      if (inForb(x, y, HC)) continue;
      free[i] = 1;
    }
    BLK.forEach(function (b) {
      var R = b.r + HC, ia = Math.max(0, Math.floor((b.x - R - x0) / G)), ib = Math.min(nx - 1, Math.floor((b.x + R - x0) / G)), ja = Math.max(0, Math.floor((b.y - R - y0) / G)), jb = Math.min(ny - 1, Math.floor((b.y + R - y0) / G));
      for (var jj = ja; jj <= jb; jj++) for (var ii = ia; ii <= ib; ii++) {
        var k2 = jj * nx + ii; if (!free[k2]) continue;
        var dx = x0 + (ii + 0.5) * G - b.x, dy = y0 + (jj + 0.5) * G - b.y;
        if (b.hw === undefined) { if (dx * dx + dy * dy < (b.r + HC) * (b.r + HC)) free[k2] = 0; }
        else { var u = dx * b.c + dy * b.s, v = -dx * b.s + dy * b.c; if (Math.abs(u) < b.hw + HC && Math.abs(v) < b.hd + HC) free[k2] = 0; }
      }
    });
    // 2. 出発のマス = 広場の輪 か 通り に となりあうマス。そこから 全部のマスへの 道のりを 一度に はかる
    var dist = new Float64Array(N).fill(1e9), prev = new Int32Array(N).fill(-1), start = new Int32Array(N).fill(-1), H = [];
    function push(k2, d) { H.push([d, k2]); var n = H.length - 1; while (n > 0) { var p = (n - 1) >> 1; if (H[p][0] <= H[n][0]) break; var t = H[p]; H[p] = H[n]; H[n] = t; n = p; } }
    function pop() { var top = H[0], last = H.pop(); if (H.length) { H[0] = last; var n = 0; for (;;) { var l = 2 * n + 1, r = l + 1, m = n; if (l < H.length && H[l][0] < H[m][0]) m = l; if (r < H.length && H[r][0] < H[m][0]) m = r; if (m === n) break; var t = H[m]; H[m] = H[n]; H[n] = t; n = m; } } return top; }
    for (i = 0; i < N; i++) {
      if (!free[i]) continue;
      var x1 = cx(i), y1 = cy(i), dP = Math.hypot(x1 - PC[0], y1 - PC[1]), q1 = stL(x1, y1);
      if (dP < RO + 1.2) { dist[i] = 0; start[i] = i; push(i, 0); }
      else if (q1[0] > 4 && q1[0] < SL && Math.abs(q1[1]) < 4.85 + 1.2) { dist[i] = 0.5; start[i] = i; push(i, 0.5); }
    }
    var NB = [[1, 0, 1], [-1, 0, 1], [0, 1, 1], [0, -1, 1], [1, 1, 1.4142], [1, -1, 1.4142], [-1, 1, 1.4142], [-1, -1, 1.4142]];
    while (H.length) {
      var top = pop(), k0 = top[1]; if (top[0] > dist[k0]) continue;
      var ci = k0 % nx, cj = (k0 - ci) / nx;
      for (j = 0; j < 8; j++) {
        var ni = ci + NB[j][0], nj = cj + NB[j][1]; if (ni < 0 || nj < 0 || ni >= nx || nj >= ny) continue;
        var k3 = nj * nx + ni; if (!free[k3]) continue;
        if (j >= 4 && (!free[cj * nx + ni] || !free[nj * nx + ci])) continue;      // ななめは 両どなりも 通れるときだけ
        var nd = dist[k0] + NB[j][2] * G; if (nd < dist[k3]) { dist[k3] = nd; prev[k3] = k0; start[k3] = start[k0]; push(k3, nd); }
      }
    }
    // まっすぐ通れるか(道の幅 h の半分 + すきま を、0.5m ごとに たしかめる)
    function clearAt(x, y, h) { if (blocked(x, y) || inForb(x, y, h)) return false; for (var a = 0; a < 8; a++) if (blocked(x + h * Math.cos(a * TAU / 8), y + h * Math.sin(a * TAU / 8))) return false; return true; }
    // endM = 行き先の手前 endM m は 幅を見ない(看板は 乗り物の さくの すぐ前に立っている)。ev = イベントの広場へ入ってよい
    function lineOK(a, b, h, endM, ev) {
      var L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / 0.5));
      for (var s = 0; s <= n; s++) {
        var t = s / n, x = lerp(a[0], b[0], t), y = lerp(a[1], b[1], t), near = endM && (1 - t) * L < endM;
        if (near ? blocked(x, y) : !clearAt(x, y, h)) return false;
        if (inM(x, y) < (near ? 1.6 : h + 1.6)) return false;
        if (!ev && Math.hypot(x - ec[0], y - ec[1]) < er + h) return false;
      }
      return true;
    }
    // 3. 行き先(乗り場の看板・建物の入口と出口・イベントの広場のふち)。近いものは 1つにまとめる
    var goals = [];
    function addG(p, endR) { if (!p) return; for (var g = 0; g < goals.length; g++) if (Math.hypot(goals[g].p[0] - p[0], goals[g].p[1] - p[1]) < 5) return; goals.push({ p: [p[0], p[1]], endR: endR }); }
    RIDES.forEach(function (r) { addG(r.board, 0); });
    for (var a in ATT) { addG(ATT[a].front, 0); addG(ATT[a].exit, 0); }
    var eu = Math.hypot(PC[0] - ec[0], PC[1] - ec[1]); addG([ec[0] + (PC[0] - ec[0]) / eu * (er - 0.6), ec[1] + (PC[1] - ec[1]) / eu * (er - 0.6)], 1);
    goals.forEach(function (g) { GOALS.push(g.p); });
    goals.forEach(function (g, gi) {
      var gx = g.p[0], gy = g.p[1];
      if (Math.hypot(gx - PC[0], gy - PC[1]) < RO + 1) return;                    // 広場の中
      var q2 = stL(gx, gy); if (q2[0] > -6 && q2[0] < SE && Math.abs(q2[1]) < 6.5) return;   // 通りの すぐ横
      // 行き先の近くで、道のりが いちばん短くなる「通れるマス」(そこから行き先まで まっすぐ行けること)
      var best = -1, bd = 1e9, hb = 0, R2 = 12;
      for (var jj = Math.floor((gy - R2 - y0) / G); jj <= Math.floor((gy + R2 - y0) / G); jj++) for (var ii = Math.floor((gx - R2 - x0) / G); ii <= Math.floor((gx + R2 - x0) / G); ii++) {
        if (ii < 0 || jj < 0 || ii >= nx || jj >= ny) continue;
        var k4 = jj * nx + ii; if (!free[k4] || dist[k4] >= 1e8) continue;
        var px = cx(k4), py = cy(k4), dd = Math.hypot(px - gx, py - gy); if (dd > R2) continue;
        var cost = dist[k4] + dd * 1.6; if (cost >= bd) continue;
        var hh = 0; [PW / 2, 1.7, 1.4].some(function (h) { if (lineOK([px, py], [gx, gy], h, h + 0.4, g.endR)) { hh = h; return true; } return false; });
        if (!hh) continue; best = k4; bd = cost; hb = hh;
      }
      if (best < 0) { console.warn('あそびの島 色の道: 行き先に つながらない', gx.toFixed(1), gy.toFixed(1)); return; }
      // マスを たどって 出発点まで
      var chain = [], k5 = best; while (k5 >= 0) { chain.push([cx(k5), cy(k5)]); if (prev[k5] < 0) break; k5 = prev[k5]; }
      chain.reverse();
      var s0 = chain[0], dP2 = Math.hypot(s0[0] - PC[0], s0[1] - PC[1]), first;
      if (dP2 < RO + 1.3) first = [PC[0] + (s0[0] - PC[0]) / dP2 * (RO - 0.8), PC[1] + (s0[1] - PC[1]) / dP2 * (RO - 0.8)];      // 輪の下から 始める(すき間なし)
      else { var q3 = stL(s0[0], s0[1]); first = SP(q3[0], (q3[1] < 0 ? -1 : 1) * 3.6); }                                      // 通りの下から 始める
      var pts = [first].concat(chain);
      // まっすぐに なおす(通れるかぎり 遠くの点まで 1本の線にする)
      var out = [pts[0]], cur = 0;
      while (cur < pts.length - 1) {
        var nxt = cur + 1;
        for (var jb = pts.length - 1; jb > cur + 1; jb--) if (lineOK(pts[cur], pts[jb], cur === 0 ? PW / 2 - 0.4 : PW / 2)) { nxt = jb; break; }
        out.push(pts[nxt]); cur = nxt;
      }
      var main = out, wM = PW, wA = 2 * hb, end = [gx, gy], last = main[main.length - 1];
      if (g.endR) { var el = Math.hypot(gx - last[0], gy - last[1]); end = [gx + (gx - last[0]) / el * 1.2, gy + (gy - last[1]) / el * 1.2]; }    // 広場の中まで すこし入れる(広場の層が上)
      drawPath(main, wM, gi, true, true);
      if (g.endR) drawPath([last, end], wA, gi, false, false);
      else drawTip(last, end, wA, 1.6);                                  // 乗り場・入口へは 先が 細くなる 矢じるしの形
      for (var m = 1; m < main.length; m++) PATHS.push([main[m - 1][0], main[m - 1][1], main[m][0], main[m][1]]);
      PATHS.push([last[0], last[1], gx, gy]);
      ROADS.push({ k: 'line', pts: main.map(function (p) { return [p[0], p[1]]; }), w: wM, name: '色の道' + gi });
      ROADS.push({ k: 'line', pts: [[last[0], last[1]], [gx, gy]], w: wA, w1: g.endR ? wA : 1.6, name: '色の道' + gi + 'の先' });
    });
  }
  var MARKS = [];
  // 道を描く(角は 丸くつなぐ)。star = まん中に 星をならべる
  function drawPath(pts, w, gi, star, cap) {
    var zf = lz('f'), zd = lz('o');
    function band(Bg, z, ww, col) {
      for (var m = 1; m < pts.length; m++) {
        var a = pts[m - 1], b = pts[m], L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 1e-3) continue;
        var rx = (b[1] - a[1]) / L * ww / 2, ry = -(b[0] - a[0]) / L * ww / 2;
        Bg.quad([a[0] + rx, a[1] + ry, z], [b[0] + rx, b[1] + ry, z], [b[0] - rx, b[1] - ry, z], [a[0] - rx, a[1] - ry, z], col);
      }
      for (m = 1; m < pts.length - (cap ? 0 : 1); m++) disc(Bg, pts[m][0], pts[m][1], ww / 2, z, col, 8);
    }
    band(LB.f, zf, w, PATHC);
    if (!star) return;
    var col = POP[gi % POP.length];
    for (var m = 1; m < pts.length; m++) {
      var a = pts[m - 1], b = pts[m], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (var s = 2.2; s < L - 1.0; s += 3.4) {
        var x = lerp(a[0], b[0], s / L), y = lerp(a[1], b[1], s / L);
        if (Math.hypot(x - PC[0], y - PC[1]) < RINGR + 5) continue;
        var dxg = x - GATE[0], dyg = y - GATE[1], sg = dxg * SU[0] + dyg * SU[1], lg = dxg * SR[0] + dyg * SR[1];
        if (sg > -6 && sg < SL + 4 && Math.abs(lg) < 4.85 + 0.8) continue;                                   // 通りの模様の上には 置かない(同じ層)
        if (Math.hypot(x - EC0['中心'][0], y - EC0['中心'][1]) < EC0['半径'] + 0.8 || inForb(x, y, 0.8)) continue;
        if (MARKS.some(function (p) { return Math.hypot(p[0] - x, p[1] - y) < 1.6; })) continue;
        if (NOTREE.some(function (c) { return segD(x, y, c[0], c[1], c[2], c[3]) < c[4] + 0.6; })) continue;
        MARKS.push([x, y]); starAt(LB.o, x, y, 0.55, zd, col, Math.atan2(b[1] - a[1], b[0] - a[0]));
      }
    }
  }
  function drawTip(a, b, w0, w1) {
    var L = Math.hypot(b[0] - a[0], b[1] - a[1]); if (L < 0.05) return;
    var ux = (b[0] - a[0]) / L, uy = (b[1] - a[1]) / L;
    function tz(Bg, z, e, col) { var p = [a[0] + uy * (w0 / 2 + e), a[1] - ux * (w0 / 2 + e)], q = [b[0] + uy * (w1 / 2 + e), b[1] - ux * (w1 / 2 + e)], r = [b[0] - uy * (w1 / 2 + e), b[1] + ux * (w1 / 2 + e)], t = [a[0] - uy * (w0 / 2 + e), a[1] + ux * (w0 / 2 + e)]; Bg.quad([p[0], p[1], z], [q[0], q[1], z], [r[0], r[1], z], [t[0], t[1], z], col); }
    tz(LB.f, lz('f'), 0, PATHC);
  }
  function disc(Bg, x, y, r, z, col, n) { for (var k = 0; k < n; k++) { var t0 = k / n * TAU, t1 = (k + 1) / n * TAU; Bg.tri([x, y, z], [x + r * Math.cos(t0), y + r * Math.sin(t0), z], [x + r * Math.cos(t1), y + r * Math.sin(t1), z], col); } }
  function starAt(Bg, x, y, r, z, col, a0) { for (var k = 0; k < 5; k++) { var t0 = a0 + k / 5 * TAU, t1 = t0 + TAU / 10, t2 = t0 + TAU / 5; Bg.tri([x, y, z], [x + r * Math.cos(t0), y + r * Math.sin(t0), z], [x + r * 0.45 * Math.cos(t1), y + r * 0.45 * Math.sin(t1), z], col); Bg.tri([x, y, z], [x + r * 0.45 * Math.cos(t1), y + r * 0.45 * Math.sin(t1), z], [x + r * Math.cos(t2), y + r * Math.sin(t2), z], col); } }

  var TREES = [];
  function buildDeco() {
    gridBuild();
    var rr = mulberry(4242), O = LB.o, B = new Bag(), PATHS = [], goals = [], keep = [], k;
    buildPaths(PATHS, goals);
    var TBL = new Bulbs();
    // 色の道の わきの 小さな街灯(白い柱・色の帽子・あかり)。道の外がわ 0.55m に 10m ごと、左右かわりばんこ。2026-12-14
    var LAMPS = [], lampCone = new THREE.ConeGeometry(0.26, 0.3, 5, 1, true);
    PATHS.forEach(function (sg, pi) {
      var L = Math.hypot(sg[2] - sg[0], sg[3] - sg[1]); if (L < 6) return;
      var ux = (sg[2] - sg[0]) / L, uy = (sg[3] - sg[1]) / L;
      for (var s = 4; s < L - 2; s += 10) {
        var sd = ((Math.round(s / 10) + pi) & 1) ? 1 : -1, x = sg[0] + ux * s + uy * sd * (PW / 2 + 0.55), y = sg[1] + uy * s - ux * sd * (PW / 2 + 0.55);
        if (Math.hypot(x - PC[0], y - PC[1]) < RINGR + 6 || Math.hypot(x - EC0['中心'][0], y - EC0['中心'][1]) < EC0['半径'] + 1.5) continue;
        var dxg = x - GATE[0], dyg = y - GATE[1], sgS = dxg * SU[0] + dyg * SU[1], lgS = dxg * SR[0] + dyg * SR[1];
        if (sgS > -6 && sgS < SL + 4 && Math.abs(lgS) < 6) continue;
        if (inM(x, y) < 3 || inForb(x, y, 0.8) || !freeAt(x, y, 0.7)) continue;
        if (PATHS.some(function (o) { return segD(x, y, o[0], o[1], o[2], o[3]) < PW / 2 + 0.35; })) continue;
        if (LAMPS.some(function (q) { return Math.hypot(q[0] - x, q[1] - y) < 5; })) continue;
        LAMPS.push([x, y]); var hc = POP[(pi + LAMPS.length) % POP.length];
        cyl(LB.o, x, y, DZ, 0.06, 0.05, 2.5, C('#ffffff'), 5, true);          // 床の模様と 同じ形に入れる(島じゅうに ちらばるので、別の形にすると 描く回数が ふえる)
        LB.o.add(lampCone, mat(x, y, DZ + 2.62, 1, 1, 1), hc);
        TBL.add(x, y, DZ + 2.4, C('#fff1c4'), 0.32, 0);
        blkC(x, y, 0.1);
      }
    });
    gridBuild();
    function ok(x, y, r) {
      if (inM(x, y) < 2.6 + r) return false;
      if (Math.hypot(x - BR.bx, y - BR.by) < 14) return false;
      if (segD(x, y, GATE[0], GATE[1], SP(SL + 4, 0)[0], SP(SL + 4, 0)[1]) < 9.8 + r) return false;
      if (Math.hypot(x - PC[0], y - PC[1]) < RINGR + 5 + r) return false;
      if (Math.hypot(x - EC0['中心'][0], y - EC0['中心'][1]) < EC0['半径'] + 2 + r) return false;
      for (var i = 0; i < goals.length; i++) if (Math.hypot(x - goals[i][0], y - goals[i][1]) < 6.5 + r) return false;
      for (i = 0; i < PATHS.length; i++) if (segD(x, y, PATHS[i][0], PATHS[i][1], PATHS[i][2], PATHS[i][3]) < PW / 2 + 1.2 + r) return false;
      for (i = 0; i < keep.length; i++) if (Math.hypot(x - keep[i][0], y - keep[i][1]) < r + keep[i][2] + 1.2) return false;
      if (inForb(x, y, r)) return false;
      for (i = 0; i < NOTREE.length; i++) if (segD(x, y, NOTREE[i][0], NOTREE[i][1], NOTREE[i][2], NOTREE[i][3]) < NOTREE[i][4] + r) return false;
      return freeAt(x, y, r + 0.6);
    }
    // パラソルのテーブル(広場のまわり)
    for (k = 0; k < 16; k++) {
      var pa = k / 16 * TAU + 0.15, px = PC[0] + Math.cos(pa) * (RINGR + 9.5), py = PC[1] + Math.sin(pa) * (RINGR + 9.5);
      if (!ok(px, py, 2.2)) continue; keep.push([px, py, 2.2]);
      cyl(B, px, py, DZ, 0.06, 0.06, 2.6, C('#ffffff'), 5); B.add(new THREE.ConeGeometry(2.1, 0.75, 12), mat(px, py, DZ + 2.75, 1, 1, 1), stripeA([POP[k % POP.length], C('#ffffff')], 12));
      cyl(B, px, py, DZ, 0.6, 0.6, 0.78, white(POP[(k + 2) % POP.length], 0.3), 12);
      for (var st = 0; st < 3; st++) { var sa = st / 3 * TAU + k; cyl(B, px + Math.cos(sa) * 1.25, py + Math.sin(sa) * 1.25, DZ, 0.28, 0.28, 0.45, POP[(k + st + 1) % POP.length], 8); }
      blkC(px, py, 1.6);
    }
    // 木: わたあめの木(丸)・ソフトクリームの木(とんがり)・ペロペロキャンディの木(うず)
    var tries = 0;
    while (TREES.length < 170 && tries++ < 9000) {
      var th = rr() * TAU, rho = rr() < 0.55 ? 0.82 + rr() * 0.16 : Math.sqrt(rr()) * 0.95, q = rimPt(th, rho), sc = 0.85 + rr() * 0.6;
      if (!ok(q[0], q[1], 1.3 * sc)) continue;
      keep.push([q[0], q[1], 1.3 * sc]); TREES.push([q[0], q[1], sc, Math.floor(rr() * 3), Math.floor(rr() * POP.length)]);
    }
    var tk = new THREE.CylinderGeometry(0.16, 0.22, 1, 6, 4, true); tk.translate(0, 0.5, 0);
    var tkB = new Bag(); tkB.add(tk, new THREE.Matrix4(), stripeY([C('#ffffff'), C('#ff8fb4')], 0.25));
    var shapes = [new THREE.IcosahedronGeometry(1, 1), new THREE.ConeGeometry(1, 1, 12), new THREE.CylinderGeometry(1, 1, 0.22, 18)];
    var TI = new THREE.InstancedMesh(tkB.geo(), matS, TREES.length); TI.castShadow = true; KOMONO.add(TI);
    var CI = shapes.map(function (gm, kind) { var m = new THREE.InstancedMesh(gm, new THREE.MeshLambertMaterial({ color: 0xffffff }), TREES.filter(function (t) { return t[3] === kind; }).length || 1); m.castShadow = true; m.count = 0; ROOT.add(m); return m; });
    var LI = new THREE.InstancedMesh(new THREE.TorusGeometry(0.62, 0.12, 3, 16), new THREE.MeshLambertMaterial({ color: 0xffffff }), TREES.filter(function (t) { return t[3] === 2; }).length || 1); LI.count = 0; KOMONO.add(LI);
    var col3 = new THREE.Color(), cnt = [0, 0, 0];
    TREES.forEach(function (t, i) {
      var x = t[0], y = t[1], s = t[2], kind = t[3], c = POP[t[4]], hT = (kind === 2 ? 3.4 : 2.6) * s;
      _m4.compose(_p.set(x, DZ, -y), _q.identity(), _s.set(s, hT, s)); TI.setMatrixAt(i, _m4);
      var M = CI[kind], j = cnt[kind]++;
      if (kind === 0) _m4.compose(_p.set(x, DZ + hT + 1.3 * s, -y), _q.identity(), _s.set(1.7 * s, 1.5 * s, 1.7 * s));
      else if (kind === 1) _m4.compose(_p.set(x, DZ + hT + 1.7 * s, -y), _q.identity(), _s.set(1.5 * s, 3.6 * s, 1.5 * s));
      else {
        _q.setFromEuler(_e.set(Math.PI / 2, rr() * TAU, 0, 'YXZ')); _m4.compose(_p.set(x, DZ + hT + 1.0 * s, -y), _q, _s.set(1.15 * s, 1.15 * s, 1.15 * s));
        LI.setMatrixAt(LI.count, _m4); col3.setRGB(1, 1, 1); LI.setColorAt(LI.count, col3); LI.count++;
      }
      M.setMatrixAt(j, _m4); var cc = kind === 1 ? white(c, 0.25) : c; col3.setRGB(cc[0], cc[1], cc[2]); M.setColorAt(j, col3); M.count = cnt[kind];
      blkC(x, y, 0.35);
      if (i % 2 === 0) {                                   // 木の根もとの 色の輪(となりの輪と 重ならない大きさに = チカチカしない)
        var rg = 1.9 * s; TREES.forEach(function (t2, i2) { if (i2 !== i && i2 % 2 === 0) rg = Math.min(rg, Math.hypot(t2[0] - x, t2[1] - y) / 2 - 0.05); });
        if (rg > 0.8) ann(O, x, y, 0.5, rg, 12, function (n) { return POP[(n + i) % POP.length]; }, lz('o'));
      }
      var zr = kind === 0 ? DZ + hT + 1.0 * s : (kind === 1 ? DZ + hT + 0.4 * s : DZ + hT + 0.2 * s), rl = kind === 0 ? 1.75 * s : (kind === 1 ? 1.4 * s : 0.4 * s);
      for (var b = 0; b < 8; b++) { var ba = b / 8 * TAU + i; TBL.add(x + Math.cos(ba) * rl, y + Math.sin(ba) * rl, zr + (b % 2) * 0.35 * s, EC[(b + i) % EC.length], 0.13, 0); }
    });
    CI.concat([TI, LI]).forEach(function (m) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; m.computeBoundingSphere(); TRI += m.count * (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3; });
    B.mesh(matS, KOMONO); TBL.points(ROOT);
  }

  // ================= 花火(点・音なし・夜だけ) =================
  function buildFire() {
    var F = D['花火']; if (!F || F['使う'] === false) return;
    var c = F['場所'], spread = F['広がり'], hz = F['高さ'], PER = F['くり返しの秒'], NF = F['発の数'], rr = mulberry(77), pos = [], vel = [], col = [], tin = [];
    for (var b = 0; b < NF; b++) {
      var ox = c[0] + (rr() - 0.5) * spread, oy = c[1] + (rr() - 0.5) * spread * 0.35, oz = hz[0] + rr() * (hz[1] - hz[0]), t0 = 1 + b * 1.35 + rr() * 0.4;
      var c1 = EC[Math.floor(rr() * EC.length)], c2 = EC[Math.floor(rr() * EC.length)], sp = 36 + rr() * 14, ring = rr() < 0.3, n = 260;
      for (var k = 0; k < n; k++) {
        var u = rr() * 2 - 1, ph = rr() * TAU, s = Math.sqrt(1 - u * u), dx = s * Math.cos(ph), dy = s * Math.sin(ph), dz = u;
        if (ring) { dz = (rr() - 0.5) * 0.12; var l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l; }
        var v = sp * (ring ? 1 : 0.8 + rr() * 0.2), cc = k % 3 ? c1 : c2;
        pos.push(ox, oz, -oy); vel.push(dx * v, dz * v, -dy * v); col.push(cc[0], cc[1], cc[2]); tin.push(t0, 0, rr());
      }
      pos.push(ox, oz, -oy); vel.push(0, oz - 1, 0); col.push(1, 0.85, 0.6); tin.push(t0, 1, rr());
    }
    var gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('aVel', new THREE.Float32BufferAttribute(vel, 3));
    gg.setAttribute('aCol', new THREE.Float32BufferAttribute(col, 3)); gg.setAttribute('aT', new THREE.Float32BufferAttribute(tin, 3));
    var U = { uTime: { value: 0 }, uPer: { value: PER }, uScale: PU.uScale, uOn: { value: 0 } };
    var m = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uTime, uPer, uScale, uOn; attribute vec3 aVel; attribute vec3 aCol; attribute vec3 aT; varying vec3 vCol; varying float vA;',
        'void main(){',
        '  float tl = mod(uTime, uPer) - aT.x; vec3 p = position; float a = 0.0, sz = 0.5;',
        '  if (aT.y < 0.5) { if (tl > 0.0 && tl < 3.4) { p += aVel * (1.0 - exp(-tl * 1.8)) / 1.8; p.y -= 2.2 * tl * tl; a = pow(1.0 - tl / 3.4, 1.3) * (0.75 + 0.25 * sin(uTime * 30.0 + aT.z * 50.0)); sz = 1.1; } }',
        '  else { float tr = tl + 1.3; if (tr > 0.0 && tr < 1.3) { p.y -= aVel.y * (1.0 - tr / 1.3); a = 1.0; sz = 0.45; } }',
        '  a *= uOn; vA = a; vCol = aCol;',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = max(-mv.z, 0.1);',
        '  gl_PointSize = a > 0.0 ? clamp(sz * uScale / d * 3.0, 2.5, 64.0) : 0.0;',
        '  gl_Position = a > 0.0 ? projectionMatrix * mv : vec4(2.0, 2.0, 2.0, 1.0);',
        '}'].join('\n'),
      fragmentShader: 'varying vec3 vCol; varying float vA; void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard; float core = exp(-r2 * 6.0), halo = exp(-r2 * 2.0) * 0.55; gl_FragColor = vec4((vCol * halo + mix(vCol, vec3(1.0), 0.12) * core) * vA * 1.5, 1.0); }'
    });
    var pts = new THREE.Points(gg, m); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 6; ROOT.add(pts);
    FIRE = { pts: pts, U: U, n: pos.length / 3, manual: null };
  }

  // ================= 乗る・降りる =================
  var btn = null, hud = null, hudN = null, hudBar = null, hudFast = null, NEAR = null, TT = 0;
  function makeUI() {
    var css = document.createElement('style');
    css.textContent = '#yuBtn{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(150px + env(safe-area-inset-bottom));z-index:30;border:0;border-radius:26px;padding:12px 22px;font-size:17px;font-weight:800;color:#fff;background:linear-gradient(90deg,#ff5d8f,#ffb03c);box-shadow:0 4px 16px rgba(0,0,0,.35);font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;white-space:nowrap;max-width:92vw;overflow:hidden;text-overflow:ellipsis}' +
      '#yuHud{position:absolute;left:50%;transform:translateX(-50%);top:max(60px,calc(env(safe-area-inset-top) + 52px));z-index:31;display:flex;align-items:center;gap:8px;background:rgba(70,24,90,.72);border:2px solid #ffd23f;border-radius:999px;color:#fff;padding:6px 8px 6px 14px;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;white-space:nowrap;max-width:94vw}' +
      '#yuHud .n{font-weight:800;font-size:14px;overflow:hidden;text-overflow:ellipsis;max-width:36vw}#yuHud .bar{width:54px;height:7px;background:rgba(255,255,255,.3);border-radius:4px;overflow:hidden;flex:none}#yuHud .bar i{display:block;height:100%;width:0;background:#ffd23f}' +
      '#yuHud button{border:0;border-radius:999px;background:#ffd23f;color:#5a2060;font-weight:800;font-size:13px;padding:7px 11px;flex:none}' +
      'body.photo #yuBtn,body.photo #yuHud,body.hito-talk #yuBtn{display:none !important}';
    document.head.appendChild(css);
    btn = document.createElement('button'); btn.id = 'yuBtn'; btn.type = 'button'; btn.hidden = true; document.body.appendChild(btn);
    hud = document.createElement('div'); hud.id = 'yuHud'; hud.hidden = true;
    hud.innerHTML = '<span class="n"></span><span class="bar"><i></i></span><button type="button" class="fast">⏩ はやく</button><button type="button" class="off">🚪 おりる</button>';
    document.body.appendChild(hud); hudN = hud.querySelector('.n'); hudBar = hud.querySelector('.bar i'); hudFast = hud.querySelector('.fast');
    btn.addEventListener('click', function () { if (NEAR) rideStart(NEAR); });
    hudFast.addEventListener('click', function () { if (RIDING) { RIDING.fast = RIDING.fast > 1 ? 1 : 4; hudFast.textContent = RIDING.fast > 1 ? '▶ ふつう' : '⏩ はやく'; } });
    hud.querySelector('.off').addEventListener('click', function () { if (RIDING) rideEnd(true); });
  }
  function look(yw, pt) { if (H.look) H.look(yw, pt); }
  function rideStart(R) {
    if (RIDING || !R) return;
    if (H.view && H.view() !== 'walk') H.teleport(R.board[0], R.board[1], 0, DZ, 0);      // 空から見ているときは 歩く目線にもどす
    RIDING = { R: R, fast: 1, g: DZ, lastHd: null, lastPt: null };
    R.begin(); var q = R.pose(); RIDING.g = q.z;
    if (H.setPos) H.setPos(q.x, q.y, q.z); else H.teleport(q.x, q.y, H.getPos().yaw, q.z, 0);
    var yw = q.hd !== undefined ? q.hd : (R.startLook ? yawTo(q.x, q.y, R.startLook[0], R.startLook[1]) : yawTo(q.x, q.y, R.look[0], R.look[1]) + Math.PI);
    look(yw, q.pt !== undefined ? q.pt - 0.08 : -0.06);
    RIDING.lastHd = q.hd; RIDING.lastPt = q.pt;
    btn.hidden = true; hud.hidden = false; hudN.textContent = R.emoji + ' ' + R.name; hudFast.textContent = '⏩ はやく'; hudBar.style.width = '0%';
    if (H.hint) H.hint(R.emoji + ' ' + R.name + ' に乗りました');
  }
  function rideTick() {
    var Rr = RIDING, R = Rr.R, q = R.pose();
    Rr.g = q.z;
    if (H.setPos) H.setPos(q.x, q.y, q.z); else H.teleport(q.x, q.y, H.getPos().yaw, q.z, H.getPos().pitch);
    if (q.hd !== undefined || q.pt !== undefined) {
      var p = H.getPos(), yw = p.yaw, pt = typeof p.pitch === 'number' ? p.pitch : 0;
      if (q.hd !== undefined && Rr.lastHd !== undefined && Rr.lastHd !== null) yw += wrapPi(q.hd - Rr.lastHd);
      if (q.pt !== undefined && Rr.lastPt !== undefined && Rr.lastPt !== null) pt = clamp(pt + (q.pt - Rr.lastPt), -1.3, 1.3);
      look(yw, pt); Rr.lastHd = q.hd; Rr.lastPt = q.pt;
    }
    if ((Rr.n = (Rr.n || 0) + 1) % 4 === 0) hudBar.style.width = Math.round(clamp(R.progress(), 0, 1) * 100) + '%';
    if (R.done()) rideEnd(false);
  }
  function rideEnd(early) {
    var R = RIDING.R; RIDING = null; if (R.end) R.end();
    hud.hidden = true;
    H.teleport(R.board[0], R.board[1], yawTo(R.board[0], R.board[1], R.look[0], R.look[1]), DZ, 0);
    if (H.hint) H.hint(early ? R.name + ' から おりました' : R.name + ' おしまい! また乗ってね');
  }
  function nearRide(p) { var best = null, bd = 5.2; for (var i = 0; i < RIDES.length; i++) { var d = Math.hypot(p.x - RIDES[i].board[0], p.y - RIDES[i].board[1]); if (d < bd && Math.abs(p.g - DZ) < 1.5) { bd = d; best = RIDES[i]; } } return best; }

  // ================= 飾りを置ける場所(外から読む) =================
  function makeSpots() {
    var GD = D['門'], att = []; for (var k in ATT) att.push(ATT[k]);
    SPOTOUT = {
      name: D['名前'], floor: DZ, center: [CX, CY], radius: [RA, RB],
      gate: { c: GATE.slice(), deg: hdg(-SU[0], -SU[1]), w: GD['幅'], h: GD['高さ'], front: SP(-4, 0), towers: [SP(0, -(GD['幅'] / 2 + 1.8)), SP(0, GD['幅'] / 2 + 1.8)] },
      bridge: { from: [BR.ax, BR.ay], to: [BR.bx, BR.by], w: BR.w },
      street: { from: SP(0, 0), to: SP(SL, 0), w: 9, deg: hdg(SU[0], SU[1]) },
      over: OVER, plaza: { c: PC.slice(), r: PR, ring: RINGR }, event: { c: EC0['中心'].slice(), r: EC0['半径'] },
      stalls: STALLS, attractions: att
    };
  }

  // ================= 夜・毎コマ =================
  function setNight(n) {
    NIGHT = n; if (!PU) return;
    var on = n < 0.3 ? 0 : n; PU.uOn.value = on; PTS.forEach(function (p) { p.visible = on > 0; });
    if (FIRE) { FIRE.U.uOn.value = n >= 0.9 ? 1 : 0; FIRE.pts.visible = n >= 0.9; }
  }
  var jM = null, gM = null;
  function tick(dt) {
    if (!READY) return;
    TT += dt;
    for (var i = 0; i < RIDES.length; i++) { var r = RIDES[i]; try { r.anim(RIDING && RIDING.R === r ? dt * RIDING.fast : dt); } catch (e) { console.error('あそびの島', r.name, e); } }
    if (RIDING) rideTick();
    FLOATS.forEach(function (f) { var a = f.a0 + TT * 0.045; f.g.position.set(PC[0] + RINGR * Math.cos(a), DZ + 0.08, -(PC[1] + RINGR * Math.sin(a))); f.g.rotation.y = a + Math.PI / 2; });
    if (JETS) {
      var x = JETS.userData.x, y = JETS.userData.y;
      for (var k = 0; k < 13; k++) { var a2 = k / 13 * TAU, h = 0.4 + 3.2 * Math.max(0, Math.sin(TT * 1.6 + k * 0.52)) * (0.6 + 0.4 * Math.sin(TT * 0.37)); setInst(JETS, k, x + Math.cos(a2) * 4.6, y + Math.sin(a2) * 4.6, DZ + 0.5, 0, 1); JETS.getMatrixAt(k, _m4); _m4.scale(_s.set(1, h, 1)); JETS.setMatrixAt(k, _m4); }
      JETS.instanceMatrix.needsUpdate = true;
    }
    if (GHOSTS) { for (var g = 0; g < GHOST0.length; g++) { var G0 = GHOST0[g]; setInst(GHOSTS, g, G0[0] + Math.sin(TT * 0.7 + g) * 0.5, G0[1] + Math.cos(TT * 0.6 + g * 2) * 0.5, G0[2] + Math.sin(TT * 1.8 + g) * 0.35, TT * 0.4 + g, 1); } GHOSTS.instanceMatrix.needsUpdate = true; if (!GHOSTS.boundingSphere || (TT < 1)) GHOSTS.computeBoundingSphere(); }
    BOBS.forEach(function (b) {
      if (b.amp) { b.g.rotation.z = b.amp * Math.sin(TT * 0.8 + b.ph); b.g.rotation.x = b.amp * 0.7 * Math.cos(TT * 0.6 + b.ph); }
      if (b.up) b.g.position.y = b.y0 + b.up * Math.abs(Math.sin(TT * 3.2 + b.ph));
      if (b.twist) b.g.rotation.y = b.twist * Math.sin(TT * 1.6 + b.ph);
      if (b.spin) b.g.rotation.y += b.spin * dt;
    });
    var cam = H.camera.position, dc = Math.hypot(cam.x - CX, -cam.z - CY);
    KOMONO.visible = dc < 560;
    if (PU && PU.uOn.value > 0) {
      if (!tmpV2) tmpV2 = new THREE.Vector2();
      H.renderer.getDrawingBufferSize(tmpV2); PU.uScale.value = tmpV2.y / (2 * Math.tan(H.camera.fov * Math.PI / 360));
      var pr = H.renderer.getPixelRatio(); PU.uMinPx.value = 1.8 * pr; PU.uMaxPx.value = 64 * pr; PU.uTime.value = TT;
      var f = H.scene.fog; if (f && f.color) { PU.uFogC.value.copy(f.color); PU.uFogN.value = f.near; PU.uFogF.value = f.far; }
    }
    if (FIRE) FIRE.U.uTime.value = FIRE.manual !== null ? FIRE.manual : TT;
    // 乗るボタン
    if (!RIDING) {
      var p = H.getPos ? H.getPos() : null, nr = p && p.view === 'walk' ? nearRide(p) : null;
      if (nr !== NEAR) { NEAR = nr; if (nr) btn.textContent = nr.emoji + ' ' + nr.name + ' に乗る'; }
      if (btn.hidden === !!nr) btn.hidden = !nr;
    }
  }

  // ================= 島に差しこむ =================
  var P = { name: 'yuuenchi' };
  P.build = function (h) { H = h; THREE = h.THREE; if (D) start(); };
  P.night = function (n) { NIGHT = n; setNight(n); };
  P.tick = function (dt) { try { tick(dt); } catch (e) { console.error('あそびの島 tick', e); } };
  P.walk = function (x, y, gg) { return READY ? walk(x, y, gg) : null; };
  P.ground = function (x, y, gg) { return READY ? ground(x, y, gg) : null; };
  P.noTree = function (x, y) { return !!D && READY && inM(x, y) > -25; };
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push(P);
  var API = {
    spots: null,
    info: function () { return { ok: OK, tri: Math.round(TRI), bulbs: NB, fire: FIRE ? FIRE.n : 0, ms: MS, parts: TRI_PART, bulbParts: NB_PART, rides: RIDES.map(function (r) { return r.key; }) }; },
    rides: function () { return RIDES.map(function (r) { return { key: r.key, name: r.name, board: r.board, look: r.look, dur: r.dur }; }); },
    att: function () { return ATT; },
    ride: function (key) { for (var i = 0; i < RIDES.length; i++) if (RIDES[i].key === key) { rideStart(RIDES[i]); return true; } return false; },
    riding: function () { return RIDING ? { key: RIDING.R.key, prog: RIDING.R.progress(), g: RIDING.g, fast: RIDING.fast } : null; },
    fast: function (k) { if (RIDING) RIDING.fast = k; },
    off: function () { if (RIDING) rideEnd(true); },
    fire: function (t) { if (FIRE) FIRE.manual = t === undefined ? null : t; },
    blocked: function (x, y) { return blocked(x, y); }, inM: function (x, y) { return inM(x, y); },
    roads: function () { return ROADS; }
  };
  window.OBRA_yuuenchi = function () { API.spots = SPOTOUT; return API; };
})();
