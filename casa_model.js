// カサ・マヨール(精密版)の形を作る部品。見るページ(casa.js)と歩ける島(island.js)の両方で使う。
// 2026-11-25 ノブさん「建物を1つだけ精密に」→「これを島に取りこんで、中のお店を1つ、めちゃめちゃ豪華に作りこんで」
// 使い方: var r = OBRA_buildCasa({ aniso, context, shop }); scene.add(r.group); r.glowMats(夜に光る材料)
// 向き: 正面(広場側)が +z、建物の幅は x(-26〜26、塔こみ)、奥は z=-18。地面は y=0。
window.OBRA_buildCasa = function (opts) {
  'use strict';
  opts = opts || {};
  var group = new THREE.Group(), lights = [];
  // ---------- 絵(キャンバス) ----------
  function tex(w, h, draw, rx, ry) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = opts.aniso || 4;
    if (rx) t.repeat.set(rx, ry || rx); return t;
  }
  function noise(g, w, h, a, b) { var im = g.getImageData(0, 0, w, h), d = im.data; for (var i = 0; i < d.length; i += 4) { var n = (Math.random() - 0.5) * a; d[i] += n; d[i + 1] += n * b; d[i + 2] += n * b; } g.putImageData(im, 0, 0); }
  var stucco = tex(256, 256, function (g, w, h) { g.fillStyle = '#b5523b'; g.fillRect(0, 0, w, h); noise(g, w, h, 26, 0.85); for (var i = 0; i < 40; i++) { g.fillStyle = 'rgba(80,20,10,' + (Math.random() * 0.06) + ')'; g.beginPath(); g.arc(Math.random() * w, Math.random() * h, 10 + Math.random() * 40, 0, 7); g.fill(); } }, 1 / 4);
  var ochre = tex(256, 256, function (g, w, h) { g.fillStyle = '#d9a35f'; g.fillRect(0, 0, w, h); noise(g, w, h, 20, 0.9); }, 1 / 4);
  var stoneT = tex(256, 256, function (g, w, h) { g.fillStyle = '#efe3c8'; g.fillRect(0, 0, w, h); noise(g, w, h, 18, 1); g.strokeStyle = 'rgba(120,100,70,.18)'; g.lineWidth = 2; for (var y = 0; y < h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); } }, 1 / 2);
  var tileT = tex(128, 128, function (g, w, h) { g.fillStyle = '#9c4a28'; g.fillRect(0, 0, w, h); for (var y = 0; y < h; y += 16) { g.fillStyle = '#7a3519'; g.fillRect(0, y + 12, w, 4); for (var x = (y / 16) % 2 * 8; x < w; x += 16) { g.fillStyle = 'hsl(' + (16 + Math.random() * 6) + ',55%,' + (44 + Math.random() * 8) + '%)'; g.fillRect(x, y, 8, 12); } } }, 1 / 1.5);
  var slateT = tex(128, 128, function (g, w, h) { g.fillStyle = '#2f3540'; g.fillRect(0, 0, w, h); for (var y = 0; y < h; y += 16) for (var x = (y / 16) % 2 * 8; x < w + 8; x += 16) { g.fillStyle = 'hsl(215,10%,' + (24 + Math.random() * 8) + '%)'; g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + 8, y); g.lineTo(x + 8, y + 10); g.arc(x, y + 10, 8, 0, Math.PI); g.closePath(); g.fill(); } }, 1 / 1.2);
  var paveT = tex(512, 512, function (g, w, h) { g.fillStyle = '#cdbb98'; g.fillRect(0, 0, w, h); noise(g, w, h, 24, 1); g.strokeStyle = 'rgba(110,92,64,.45)'; g.lineWidth = 2; for (var y = 0; y <= h; y += 64) { g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); for (var x = (y / 64) % 2 * 48; x <= w; x += 96) { g.beginPath(); g.moveTo(x, y); g.lineTo(x, y + 64); g.stroke(); } } }, 1 / 6);
  var glassT = tex(128, 256, function (g, w, h) { g.fillStyle = '#1e2430'; g.fillRect(0, 0, w, h); var gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, 'rgba(255,255,255,.18)'); gr.addColorStop(0.5, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#e8dcc0'; g.fillRect(w / 2 - 3, 0, 6, h); for (var y = h / 3; y < h; y += h / 3) g.fillRect(0, y - 3, w, 6); g.fillRect(0, 0, w, 6); g.fillRect(0, h - 6, w, 6); g.fillRect(0, 0, 6, h); g.fillRect(w - 6, 0, 6, h); });
  var glowT = tex(128, 256, function (g, w, h) { g.fillStyle = '#000'; g.fillRect(0, 0, w, h); for (var i = 0; i < 6; i++) { var x = (i % 2) * w / 2, y = Math.floor(i / 2) * h / 3; g.fillStyle = 'hsl(36,90%,' + (55 + Math.random() * 15) + '%)'; g.fillRect(x + 8, y + 8, w / 2 - 14, h / 3 - 14); } });
  var muralT = tex(128, 256, function (g, w, h) {   // 壁の金の飾り絵(唐草)
    g.clearRect(0, 0, w, h); g.strokeStyle = 'rgba(232,196,112,.92)'; g.lineWidth = 4;
    g.strokeRect(10, 10, w - 20, h - 20); g.lineWidth = 2; g.strokeRect(18, 18, w - 36, h - 36);
    g.lineWidth = 3;
    for (var k = 0; k < 3; k++) { var cy = 50 + k * 78; g.beginPath(); g.moveTo(w / 2, cy - 30); g.bezierCurveTo(w / 2 + 34, cy - 30, w / 2 + 34, cy + 14, w / 2, cy + 6); g.bezierCurveTo(w / 2 - 34, cy - 2, w / 2 - 30, cy + 34, w / 2, cy + 34); g.stroke(); g.beginPath(); g.arc(w / 2, cy, 5, 0, 7); g.fillStyle = 'rgba(240,210,130,.95)'; g.fill(); }
  });
  var tileSignT = tex(256, 64, function (g, w, h) { g.fillStyle = '#f2ede2'; g.fillRect(0, 0, w, h); for (var x = 0; x < w; x += 32) for (var y = 0; y < h; y += 32) { g.strokeStyle = '#2f5fa8'; g.lineWidth = 3; g.strokeRect(x + 2, y + 2, 28, 28); g.fillStyle = '#2f5fa8'; g.beginPath(); g.moveTo(x + 16, y + 6); g.lineTo(x + 26, y + 16); g.lineTo(x + 16, y + 26); g.lineTo(x + 6, y + 16); g.closePath(); g.fill(); g.fillStyle = '#e8b53c'; g.beginPath(); g.arc(x + 16, y + 16, 3.5, 0, 7); g.fill(); } });
  var clockT = tex(256, 256, function (g, w, h) { g.fillStyle = '#f4efe6'; g.beginPath(); g.arc(128, 128, 124, 0, 7); g.fill(); g.strokeStyle = '#d9a640'; g.lineWidth = 10; g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(128, 128, 100, 0, 7); g.stroke(); g.fillStyle = '#2b2a2e'; g.font = 'bold 24px Didot, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; var R = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']; for (var k = 0; k < 12; k++) { var a = k / 12 * Math.PI * 2; g.fillText(R[k], 128 + Math.sin(a) * 82, 128 - Math.cos(a) * 82); } g.strokeStyle = '#2b2a2e'; g.lineWidth = 7; g.beginPath(); g.moveTo(128, 128); g.lineTo(128, 70); g.stroke(); g.lineWidth = 5; g.beginPath(); g.moveTo(128, 128); g.lineTo(170, 150); g.stroke(); g.fillStyle = '#d9a640'; g.beginPath(); g.arc(128, 128, 9, 0, 7); g.fill(); });

  // ---------- 材料 ----------
  var glowMats = [];
  function lam(o) { return new THREE.MeshLambertMaterial(o); }
  var MAT = {
    red: lam({ map: stucco }), ochre: lam({ map: ochre }), stone: lam({ map: stoneT }), tile: lam({ map: tileT }), slate: lam({ map: slateT }),
    iron: new THREE.MeshPhongMaterial({ color: 0x24232a, shininess: 40, specular: 0x444444 }),
    gold: new THREE.MeshPhongMaterial({ color: 0xd9a640, shininess: 80, specular: 0xffe2a0 }),
    shutter: lam({ color: 0x3f6b4f }), wood: lam({ color: 0x6b4a32 }), pot: lam({ color: 0xb8562f }),
    flower: lam({ color: 0xd0413a }), leaf: lam({ color: 0x3e6b34 }),
    glass: new THREE.MeshPhongMaterial({ map: glassT, emissive: 0xffc070, emissiveMap: glowT, emissiveIntensity: 0, shininess: 90, specular: 0x667788 }),
    mural: lam({ map: muralT, transparent: true, alphaTest: 0.1 }),
    sign: lam({ map: tileSignT }), clock: lam({ map: clockT }),
    lamp: lam({ color: 0xf2e6c8, emissive: 0xffc070, emissiveIntensity: 0 }),
    pave: lam({ map: paveT })
  };
  var curtainT = tex(128, 256, function (g, w, h) {      // 窓の内側のカーテン(両わきに寄せた布・上にひだの飾り)
    g.clearRect(0, 0, w, h);
    [[0, 34], [w - 34, w]].forEach(function (r) { for (var x = r[0]; x < r[1]; x++) { var f = 0.78 + 0.22 * Math.sin(x * 0.9); g.fillStyle = 'rgba(' + Math.round(236 * f) + ',' + Math.round(222 * f) + ',' + Math.round(196 * f) + ',1)'; g.fillRect(x, 0, 1, h); } });
    for (var x2 = 0; x2 < w; x2++) { var f2 = 0.8 + 0.2 * Math.sin(x2 * 0.7); g.fillStyle = 'rgba(' + Math.round(150 * f2) + ',' + Math.round(40 * f2) + ',' + Math.round(40 * f2) + ',1)'; g.beginPath(); g.moveTo(x2, 0); g.lineTo(x2, 26 + 8 * Math.sin(x2 / w * Math.PI * 3)); g.lineTo(x2 + 1, 26 + 8 * Math.sin(x2 / w * Math.PI * 3)); g.lineTo(x2 + 1, 0); g.fill(); }
    g.fillStyle = '#d9b860'; g.fillRect(0, 0, w, 4); g.fillRect(26, h * 0.55, 10, 6); g.fillRect(w - 36, h * 0.55, 10, 6);
  });
  MAT.curtain = lam({ map: curtainT, transparent: true, alphaTest: 0.5 });
  glowMats.push(MAT.glass, MAT.lamp); MAT.glass.userData.k = 1.1; MAT.lamp.userData.k = 2.2;

  // ---------- まとめて作る道具 ----------
  var batches = {};
  var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), P = new THREE.Vector3(), S = new THREE.Vector3();
  function put(key, geo, x, y, z, rx, ry, rz, sx, sy, sz) {
    E.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(E); P.set(x, y, z); S.set(sx || 1, sy || 1, sz || 1); M4.compose(P, Q, S);
    var g = geo.index ? geo.toNonIndexed() : geo.clone(); g.applyMatrix4(M4);
    (batches[key] = batches[key] || []).push(g);
  }
  var BOX = new THREE.BoxGeometry(1, 1, 1);
  function box(key, w, h, d, x, y, z, ry) { var g = BOX.clone(); g.scale(w, h, d); boxUV(g, w, h, d); put(key, g, x, y + h / 2, z, 0, ry || 0); }
  function boxUV(g, w, h, d) {   // 箱の模様を 1m = 1 にそろえる
    var uv = g.attributes.uv, pos = g.attributes.position, n = g.attributes.normal;
    for (var i = 0; i < uv.count; i++) {
      var ax = Math.abs(n.getX(i)), ay = Math.abs(n.getY(i));
      if (ax > 0.5) uv.setXY(i, pos.getZ(i), pos.getY(i)); else if (ay > 0.5) uv.setXY(i, pos.getX(i), pos.getZ(i)); else uv.setXY(i, pos.getX(i), pos.getY(i));
    }
  }
  function cyl(key, rt, rb, h, seg, x, y, z) { put(key, new THREE.CylinderGeometry(rt, rb, h, seg), x, y + h / 2, z); }
  function flush(target) {
    target = target || group;
    Object.keys(batches).forEach(function (k) {
      var list = batches[k], P2 = [], N2 = [], U2 = [];
      list.forEach(function (g) {
        if (!g.attributes.normal) g.computeVertexNormals();
        P2.push.apply(P2, g.attributes.position.array); N2.push.apply(N2, g.attributes.normal.array);
        if (g.attributes.uv) U2.push.apply(U2, g.attributes.uv.array); else for (var i = 0; i < g.attributes.position.count; i++) U2.push(0, 0);
      });
      var bg = new THREE.BufferGeometry();
      bg.setAttribute('position', new THREE.Float32BufferAttribute(P2, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(N2, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(U2, 2));
      var m = new THREE.Mesh(bg, MAT[k]); m.castShadow = k !== 'glass' && k !== 'mural' && k !== 'pave'; m.receiveShadow = true; target.add(m);
    });
    batches = {};
  }
  // 三角の飾り屋根(切妻): 幅 W・高さ Hp・奥行き D。下の辺が ybase、前の面が z+D/2
  function gableTri(key, W, Hp, D, x, ybase, z) {
    var r = W / Math.sqrt(3), g = new THREE.CylinderGeometry(r, r, D, 3, 1);
    g.rotateX(-Math.PI / 2); g.scale(1, Hp / (1.5 * r), 1); g.translate(0, (r / 2) * Hp / (1.5 * r), 0);
    put(key, g, x, ybase, z);
  }
  // 穴のあいた壁(窓・アーチ)。前の面が z=0、厚み t
  function wall(key, w, h, t, holes, x0, y0, z0, ry) {
    var s = new THREE.Shape(); s.moveTo(-w / 2, 0); s.lineTo(w / 2, 0); s.lineTo(w / 2, h); s.lineTo(-w / 2, h); s.lineTo(-w / 2, 0);
    holes.forEach(function (o) {
      var p = new THREE.Path(), l = o.cx - o.w / 2, r = o.cx + o.w / 2;
      p.moveTo(l, o.y); p.lineTo(r, o.y);
      if (o.arch) { p.lineTo(r, o.y + o.h - o.w / 2); p.absarc(o.cx, o.y + o.h - o.w / 2, o.w / 2, 0, Math.PI, false); }
      else { p.lineTo(r, o.y + o.h); p.lineTo(l, o.y + o.h); }
      p.lineTo(l, o.y); s.holes.push(p);
    });
    var g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 14 });
    g.translate(0, 0, -t);
    put(key, g, x0, y0, z0, 0, ry || 0);
  }

  // ---------- 寸法 ----------
  var BW = 36, BD = 18, AH = 6.6, FL = [6.6, 10.2, 13.8, 17.4, 21.0], TOP = 22.4, BAYS = [-15, -9, -3, 3, 9, 15];
  var WIN = [   // [下, 高さ, 幅, 上がアーチ?]
    [7.2, 2.6, 1.6, true], [10.8, 2.2, 1.5, false], [14.4, 2.0, 1.4, false], [17.95, 1.5, 1.1, true]
  ];
  var TW = 8, TX = BW / 2 + TW / 2, TH = 30;

  // ---------- 正面の上の壁(窓の穴つき) ----------
  var holes = [];
  BAYS.forEach(function (bx) { WIN.forEach(function (wv) { holes.push({ cx: bx, y: wv[0] - AH, w: wv[2], h: wv[1], arch: wv[3] }); }); });
  wall('red', BW, TOP - AH, 0.45, holes, 0, AH, 0);
  // 横と後ろ(窓は絵だけ・見えるところだけ)

  box('red', BW, TOP, 0.45, 0, 0, -BD + 0.22);
  // 窓のガラス・枠・飾り
  BAYS.forEach(function (bx, bi) {
    WIN.forEach(function (wv, fi) {
      var y0 = wv[0], hh = wv[1], ww = wv[2];
      var gl = new THREE.PlaneGeometry(ww, hh); put('glass', gl, bx, y0 + hh / 2, -0.32);
      if (fi < 3) put('curtain', new THREE.PlaneGeometry(ww, hh), bx, y0 + hh / 2, -0.3);
      // 枠(石): 左右・下の台・上の飾り
      box('stone', 0.2, hh + 0.1, 0.16, bx - ww / 2 - 0.1, y0 - 0.05, 0.08);
      box('stone', 0.2, hh + 0.1, 0.16, bx + ww / 2 + 0.1, y0 - 0.05, 0.08);
      box('stone', ww + 0.7, 0.14, 0.32, bx, y0 - 0.16, 0.12);
      if (fi === 0) {          // 2階(いちばん立派な階): 三角の飾り屋根
        gableTri('stone', ww + 1.0, 0.55, 0.3, bx, y0 + hh + 0.18, 0.15);
        box('stone', ww + 0.8, 0.16, 0.3, bx, y0 + hh + 0.02, 0.12);
      } else if (fi < 3) box('stone', ww + 0.6, 0.18, 0.28, bx, y0 + hh, 0.12);
      // よろい戸(少し開いている)
      if (fi < 3) [-1, 1].forEach(function (sg) {
        var sh = BOX.clone(); sh.scale(ww / 2, hh, 0.06);
        put('shutter', sh, bx + sg * (ww / 2 + 0.2 + ww / 4 * Math.cos(0.5)), y0 + hh / 2, 0.06 + ww / 4 * Math.sin(0.5), 0, sg * -0.5);
        for (var k = 1; k < 7; k++) { var sl = BOX.clone(); sl.scale(ww / 2 - 0.06, 0.02, 0.07); put('stone', sl, bx + sg * (ww / 2 + 0.2 + ww / 4 * Math.cos(0.5)), y0 + hh * k / 7, 0.07 + ww / 4 * Math.sin(0.5), 0, sg * -0.5); }
      });
      // バルコニー(2階・3階は張り出し、4階は窓の前だけの手すり)
      if (fi <= 2) {
        var royal = fi === 0 && (bx === -3 || bx === 3);
        if (royal && bx === 3) return;   // まん中の大バルコニーは 1つにまとめる(下で作る)
        var bw2 = royal ? 10.6 : ww + 0.9, bd = fi === 2 ? 0.25 : (royal ? 1.3 : 0.75), bcx = royal ? 0 : bx;
        box('stone', bw2, 0.16, bd, bcx, y0 - 0.2, bd / 2);
        box('stone', bw2 - 0.15, 0.1, bd - 0.1, bcx, y0 - 0.32, bd / 2 - 0.05);
        if (fi < 2) for (var c = 0; c < (royal ? 7 : 3); c++) { var cx = bcx - bw2 / 2 + 0.3 + c * (bw2 - 0.6) / ((royal ? 7 : 3) - 1); box('stone', 0.12, 0.3, 0.14, cx, y0 - 0.58, bd - 0.12); }
        // 手すり(鉄)
        var rh = 1.0, front = bd - 0.04;
        box('iron', bw2, 0.05, 0.05, bcx, y0 - 0.04 + rh, front); box('iron', bw2, 0.04, 0.04, bcx, y0 + 0.08, front);
        [-1, 1].forEach(function (sg) { box('iron', 0.05, 0.05, bd, bcx + sg * bw2 / 2, y0 - 0.04 + rh, bd / 2); box('iron', 0.04, rh, 0.04, bcx + sg * bw2 / 2, y0 - 0.04, front); });
        var nb = Math.round(bw2 / 0.14);
        for (var b = 1; b < nb; b++) { var xb = bcx - bw2 / 2 + b * bw2 / nb; cyl('iron', 0.012, 0.012, rh - 0.08, 4, xb, y0 + 0.04, front); }
        for (var b2 = 0; b2 < nb / 4; b2++) { var xr = bcx - bw2 / 2 + (b2 + 0.5) * bw2 / (nb / 4); put('iron', new THREE.TorusGeometry(0.1, 0.012, 4, 10), xr, y0 + rh - 0.22, front); }
        // 花の鉢
        if (fi < 2) for (var f = 0; f < (royal ? 6 : 2); f++) {
          var fx = bcx - bw2 / 2 + 0.45 + f * (bw2 - 0.9) / Math.max(1, (royal ? 5 : 1));
          box('pot', 0.42, 0.26, 0.24, fx, y0 - 0.04, front - 0.16);
          for (var q = 0; q < 5; q++) put(q % 2 ? 'leaf' : 'flower', new THREE.IcosahedronGeometry(0.09, 0), fx - 0.14 + q * 0.07, y0 + 0.28 + (q % 2) * 0.05, front - 0.16 + ((q * 37) % 5 - 2) * 0.02);
        }
      }
    });
  });
  // 壁の金の飾り絵(窓と窓のあいだ)
  [-18, -12, -6, 0, 6, 12, 18].forEach(function (x) {
    for (var fi = 0; fi < 3; fi++) {
      var y0 = FL[fi] + 0.5, hh = FL[fi + 1] - FL[fi] - 1.0, wx = Math.abs(x) === 18 ? 0 : (x === 0 ? 0 : 1);
      if (x === 0 && fi === 0) continue;
      if (Math.abs(x) === 18) continue;
      put('mural', new THREE.PlaneGeometry(1.5, hh), x, y0 + hh / 2, 0.012);
    }
  });
  // 角の石(コーナーの石積み)
  [-1, 1].forEach(function (sg) { for (var y = AH; y < TOP; y += 0.9) box('stone', y % 1.8 < 0.9 ? 1.2 : 0.8, 0.82, 0.2, sg * (BW / 2 - 0.5), y, 0.08); });
  // 階ごとの帯と、いちばん上の軒(歯のような飾りつき)
  box('stone', BW + 0.6, 0.55, 0.6, 0, AH - 0.3, 0.2);
  [FL[1], FL[2], FL[3]].forEach(function (y) { box('stone', BW, 0.18, 0.24, 0, y - 0.09, 0.1); });
  box('stone', BW + 0.4, 0.3, 0.5, 0, FL[4], 0.2); box('stone', BW + 0.9, 0.35, 0.9, 0, FL[4] + 0.75, 0.38);
  for (var dx = -BW / 2; dx <= BW / 2; dx += 0.42) box('stone', 0.18, 0.22, 0.3, dx, FL[4] + 0.42, 0.42);
  box('stone', BW + 1.3, 0.3, 1.2, 0, TOP - 0.3, 0.5);

  // ---------- 1階: アーチの通路 ----------
  var arch = []; BAYS.forEach(function (bx) { arch.push({ cx: bx, y: 0, w: 4.8, h: 6.0, arch: true }); });
  wall('stone', BW, AH, 1.0, arch, 0, 0, 0);
  BAYS.concat([-21, 21]).forEach(function () {});
  [-18, -12, -6, 0, 6, 12, 18].forEach(function (x) {
    box('stone', 1.5, 0.7, 1.3, x, 0, -0.4);                 // 柱の足もと
    box('stone', 1.6, 0.18, 1.25, x, 3.42, -0.4); box('stone', 1.45, 0.16, 1.15, x, 3.3, -0.4);   // 柱の頭
  });
  BAYS.forEach(function (bx) {
    var ring = new THREE.Shape(); ring.absarc(0, 0, 2.72, 0, Math.PI, false); ring.lineTo(-2.42, 0); ring.absarc(0, 0, 2.42, Math.PI, 0, true); ring.lineTo(2.72, 0);
    var rg = new THREE.ExtrudeGeometry(ring, { depth: 0.14, bevelEnabled: false, curveSegments: 16 }); put('stone', rg, bx, 3.6, 0.0);
    box('stone', 0.5, 0.75, 0.2, bx, 5.72, 0.08);            // かなめ石
  });
  // アーチの柱の外側に、鉄の腕つきの壁ランプ
  [-12, 0, 12].forEach(function (x) {
    box('iron', 0.06, 0.06, 0.7, x, 4.6, 0.35); box('iron', 0.18, 0.5, 0.06, x, 4.4, 0.03);
    box('iron', 0.36, 0.05, 0.36, x, 4.62, 0.72); box('lamp', 0.26, 0.5, 0.26, x, 4.1, 0.72); box('iron', 0.3, 0.05, 0.3, x, 4.05, 0.72);
    put('iron', new THREE.ConeGeometry(0.26, 0.25, 4), x, 4.8, 0.72, 0, Math.PI / 4);
  });
  // 吊りランプ(鉄の枠+光る中)
  function lampAt(bx) {
    cyl('iron', 0.015, 0.015, 1.1, 4, bx, 4.85, -2.9);
    box('iron', 0.42, 0.06, 0.42, bx, 4.85, -2.9); box('iron', 0.32, 0.05, 0.32, bx, 4.2, -2.9);
    box('lamp', 0.3, 0.6, 0.3, bx, 4.25, -2.9);
    put('iron', new THREE.ConeGeometry(0.3, 0.3, 4), bx, 5.02, -2.9, 0, Math.PI / 4);
  }
  // 通路の天井(梁)と、奥のお店
  box('stone', BW, 0.3, 4.4, 0, 6.2, -3.2);
  for (var bz = -1.4; bz > -5; bz -= 1.2) box('wood', BW, 0.22, 0.2, 0, 5.98, bz);
  var SHOPX = opts.shop ? [-18, -6] : null;       // 豪華なお店にする所(2区画ぶん)
  if (SHOPX) { box('red', BW / 2 - SHOPX[1], AH, 0.3, (SHOPX[1] + BW / 2) / 2, 0, -5.3); box('red', 0.6, AH, 0.3, -18, 0, -5.3); box('red', 12, AH - 4.9, 0.3, -12, 4.9, -5.3); }
  else box('red', BW, AH, 0.3, 0, 0, -5.3);
  BAYS.forEach(function (bx, i) {
    if (SHOPX && bx > SHOPX[0] && bx < SHOPX[1]) { lampAt(bx); return; }
    box('wood', 3.8, 0.25, 0.25, bx, 4.3, -5.05); box('wood', 0.25, 4.3, 0.25, bx - 1.9, 0, -5.05); box('wood', 0.25, 4.3, 0.25, bx + 1.9, 0, -5.05);
    box('wood', 0.12, 4.3, 0.12, bx, 0, -5.06);
    put('glass', new THREE.PlaneGeometry(3.55, 4.05), bx, 2.15, -5.12);
    put('sign', new THREE.PlaneGeometry(3.2, 0.8), bx, 5.0, -5.13);
    lampAt(bx);
    // カフェのテーブル(通路の中)
    if (i % 2 === 0) { cyl('iron', 0.04, 0.06, 0.72, 6, bx - 0.6, 0, -2.2); cyl('stone', 0.42, 0.42, 0.04, 16, bx - 0.6, 0.72, -2.2); [-0.65, 0.65].forEach(function (o) { box('wood', 0.42, 0.45, 0.42, bx - 0.6 + o, 0, -2.2); box('wood', 0.42, 0.5, 0.06, bx - 0.6 + o, 0.45, -2.2 - 0.18 * Math.sign(o) * 0 - 0.18); }); }
  });

  // ---------- 屋根(瓦)と、屋根の小窓・煙突 ----------
  (function () {
    var g = new THREE.BufferGeometry(), y0 = TOP, rh = 4.2, zf = 0.9, zb = -BD - 0.6, zm = (zf + zb) / 2, xl = -BW / 2, xr = BW / 2;
    var p = [xl, y0, zf, xr, y0, zf, xr, y0 + rh, zm, xl, y0, zf, xr, y0 + rh, zm, xl, y0 + rh, zm,
             xr, y0, zb, xl, y0, zb, xl, y0 + rh, zm, xr, y0, zb, xl, y0 + rh, zm, xr, y0 + rh, zm];
    var L = Math.hypot(rh, zf - zm), u = [0, 0, BW, 0, BW, L, 0, 0, BW, L, 0, L, 0, 0, BW, 0, BW, L, 0, 0, BW, L, 0, L];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals();
    put('tile', g, 0, 0, 0);
    box('stone', BW, 0.25, 0.4, 0, y0 + rh - 0.05, zm);
    [-10, 0, 10].forEach(function (x) {   // 屋根の小窓
      box('red', 2.0, 1.8, 2.2, x, y0 + 0.6, zf - 2.2); put('glass', new THREE.PlaneGeometry(1.0, 1.2), x, y0 + 1.5, zf - 1.09);
      gableTri('tile', 2.6, 1.0, 2.4, x, y0 + 2.4, zf - 2.2);
      box('stone', 1.4, 0.12, 0.2, x, y0 + 0.82, zf - 1.05);
    });
    [-14, -5, 5, 14].forEach(function (x) { box('ochre', 1.1, 3.0, 1.1, x, y0 + rh - 1.2, zm - 2.5); box('stone', 1.4, 0.2, 1.4, x, y0 + rh + 1.8, zm - 2.5); });
  })();
  // 時計の飾り(軒の上・まん中)
  box('stone', 7.0, 3.6, 0.9, 0, TOP, 0.2);
  box('red', 6.2, 3.0, 0.92, 0, TOP + 0.3, 0.2);
  put('clock', new THREE.CircleGeometry(1.25, 40), 0, TOP + 1.8, 0.69);
  put('gold', new THREE.TorusGeometry(1.32, 0.07, 6, 40), 0, TOP + 1.8, 0.69);
  gableTri('stone', 7.6, 1.6, 1.0, 0, TOP + 3.6, 0.25); gableTri('red', 6.4, 1.15, 1.02, 0, TOP + 3.75, 0.25);
  cyl('gold', 0.05, 0.05, 2.6, 6, 0, TOP + 5.2, 0.2); put('gold', new THREE.SphereGeometry(0.28, 12, 8), 0, TOP + 7.9, 0.2);
  [-3.6, 3.6].forEach(function (x) { put('gold', new THREE.SphereGeometry(0.32, 12, 8), x, TOP + 3.95, 0.4); box('stone', 0.6, 0.4, 0.6, x, TOP + 3.5, 0.4); });

  // ---------- 塔(左右) ----------
  [-1, 1].forEach(function (sg) {
    var cx = sg * TX, zf = 0.6, zc = zf - TW / 2;
    // 正面と外側の面は窓の穴つき、ほかは平らな壁
    var th = [];
    th.push({ cx: 0, y: 0, w: 3.6, h: 5.4, arch: true });
    [[7.2, 2.6], [10.8, 2.2], [14.4, 2.0], [17.95, 1.5], [21.6, 1.8]].forEach(function (wv) { th.push({ cx: 0, y: wv[0], w: 1.5, h: wv[1], arch: true }); });
    th.push({ cx: -1.6, y: 24.6, w: 1.4, h: 3.2, arch: true }); th.push({ cx: 1.6, y: 24.6, w: 1.4, h: 3.2, arch: true });
    wall('red', TW, TH, 0.5, th, cx, 0, zf);
    var side = th.slice(1); wall('red', TW, TH, 0.5, side, cx + sg * TW / 2, 0, zc, sg * Math.PI / 2);
    box('red', TW, TH, 0.5, cx, 0, zf - TW + 0.25);
    box('red', 0.5, TH, TW, cx - sg * (TW / 2 - 0.25), 0, zc);
    th.slice(1).forEach(function (o) {
      put('glass', new THREE.PlaneGeometry(o.w, o.h), cx + o.cx, o.y + o.h / 2, zf - 0.4);
      box('stone', o.w + 0.6, 0.14, 0.3, cx + o.cx, o.y - 0.14, zf + 0.1);
      var gs = new THREE.PlaneGeometry(o.w, o.h); gs.rotateY(sg * Math.PI / 2); put('glass', gs, cx + sg * (TW / 2 - 0.4), o.y + o.h / 2, zc + o.cx * sg * -1);
    });
    put('wood', new THREE.PlaneGeometry(3.4, 5.2), cx, 2.6, zf - 0.45);
    // 角の石と帯・軒
    [-1, 1].forEach(function (s2) { for (var y = 0; y < TH; y += 0.9) box('stone', y % 1.8 < 0.9 ? 1.1 : 0.7, 0.82, 0.18, cx + s2 * (TW / 2 - 0.45), y, zf + 0.07); });
    [6.6, 13.8, 21.0, 24.0].forEach(function (y) { box('stone', TW + 0.3, 0.3, TW + 0.3, cx, y - 0.15, zc); });
    box('stone', TW + 0.8, 0.4, TW + 0.8, cx, TH - 0.4, zc); box('stone', TW + 1.2, 0.3, TW + 1.2, cx, TH, zc);
    // とがった黒い屋根(スレート)と、屋根の小窓・金の玉
    put('slate', new THREE.ConeGeometry((TW + 0.9) / Math.SQRT2, 13, 4, 1), cx, TH + 0.3 + 6.5, zc, 0, Math.PI / 4);
    for (var k = 0; k < 4; k++) {
      var a = k * Math.PI / 2, ox = Math.sin(a) * 2.35, oz = Math.cos(a) * 2.35;
      box('slate', 1.3, 1.5, 1.3, cx + ox, TH + 3.0, zc + oz, a);
      var dg = new THREE.PlaneGeometry(0.7, 0.9); dg.rotateY(a); put('glass', dg, cx + Math.sin(a) * 3.02, TH + 3.75, zc + Math.cos(a) * 3.02);
      put('slate', new THREE.ConeGeometry(0.95, 0.8, 4, 1), cx + ox, TH + 4.9, zc + oz, 0, Math.PI / 4 + a);
    }
    put('gold', new THREE.SphereGeometry(0.55, 16, 12), cx, TH + 13.6, zc);
    cyl('iron', 0.05, 0.05, 3.2, 6, cx, TH + 13.9, zc);
    put('gold', new THREE.TorusGeometry(0.35, 0.04, 6, 16), cx, TH + 16.2, zc);
  });

  if (opts.context) {
  // ---------- まわり: 広場の石だたみ・となりの建物・噴水 ----------
  var pv = new THREE.PlaneGeometry(220, 160); pv.rotateX(-Math.PI / 2); put('pave', pv, 0, 0, 40);
  [-1, 1].forEach(function (sg) {
    var nx = sg * (TX + TW / 2 + 22);
    box('ochre', 44, 17.4, 18, nx, 0, -8.4);
    box('stone', 44, 6.6, 0.4, nx, 0, 0.62);
    for (var x = -18; x <= 18; x += 6) {
      put('glass', new THREE.PlaneGeometry(1.4, 2.0), nx + x, 8.6, 0.62); put('glass', new THREE.PlaneGeometry(1.4, 2.0), nx + x, 12.2, 0.62); put('glass', new THREE.PlaneGeometry(1.3, 1.8), nx + x, 15.6, 0.62);
      box('iron', 2.0, 0.06, 0.6, nx + x, 7.5, 0.9); box('wood', 3.6, 4.2, 0.1, nx + x + 3, 0, 0.64);
    }
    var rg = new THREE.BufferGeometry(), y0 = 17.4, zf = 0.9, zb = -17.4, zm = (zf + zb) / 2, a = nx - 22, b = nx + 22;
    rg.setAttribute('position', new THREE.Float32BufferAttribute([a, y0, zf, b, y0, zf, b, y0 + 3.6, zm, a, y0, zf, b, y0 + 3.6, zm, a, y0 + 3.6, zm], 3));
    rg.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, 44, 0, 44, 9, 0, 0, 44, 9, 0, 9], 2)); rg.computeVertexNormals(); put('tile', rg, 0, 0, 0);
  });
  cyl('stone', 6, 6.3, 0.9, 40, 0, 0, 34); cyl('stone', 0.6, 0.8, 3.4, 16, 0, 0.9, 34); cyl('stone', 2.0, 1.2, 0.5, 24, 0, 4.0, 34); put('gold', new THREE.SphereGeometry(0.5, 12, 8), 0, 4.9, 34);
  var water = new THREE.Mesh(new THREE.CylinderGeometry(5.5, 5.5, 0.1, 40), new THREE.MeshPhongMaterial({ color: 0x3f8fb0, shininess: 100, specular: 0xffffff, transparent: true, opacity: 0.85 }));
  water.position.set(0, 0.86, 34); group.add(water);
  }
  // ================= 豪華なお店「CAFÉ ETERNA」(2区画ぶん・中を歩ける) =================
  // 2026-11-25 ノブさん「建物の中の箱のお店を1つだけ、すごく作りこんで。かなり豪華な感じで」
  // 部屋: x -18〜-6、z -5.45〜-17.5、天井 5.9m。入口はアーチの通路側(z=-5.3)。
  flush(); var shopGroup = new THREE.Group(); group.add(shopGroup);   // お店の中は別のまとまり(遠いときは描かない)
  if (opts.shop) (function () {
    var X0 = -17.7, X1 = -6.3, Z0 = -5.45, Z1 = -17.3, CH = 5.9, CX = (X0 + X1) / 2, CZ = (Z0 + Z1) / 2, RW = X1 - X0, RD = Z0 - Z1;
    var ph = function (o) { return new THREE.MeshPhongMaterial(o); };
    var marbleFloor = tex(512, 512, function (g, w, h) {
      for (var y = 0; y < 8; y++) for (var x = 0; x < 8; x++) {
        var dark = (x + y) % 2; g.fillStyle = dark ? '#1c1a1e' : '#efeae0'; g.fillRect(x * 64, y * 64, 64, 64);
        g.strokeStyle = dark ? 'rgba(200,200,210,.18)' : 'rgba(120,110,100,.25)'; g.lineWidth = 1.2;
        for (var k = 0; k < 3; k++) { g.beginPath(); g.moveTo(x * 64 + Math.random() * 64, y * 64); g.bezierCurveTo(x * 64 + Math.random() * 64, y * 64 + 20, x * 64 + Math.random() * 64, y * 64 + 44, x * 64 + Math.random() * 64, y * 64 + 64); g.stroke(); }
      }
      g.strokeStyle = 'rgba(201,162,74,.8)'; g.lineWidth = 2; for (var i = 0; i <= 512; i += 64) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 512); g.moveTo(0, i); g.lineTo(512, i); g.stroke(); }
    }, 1 / 4.8);
    var marbleT = tex(256, 256, function (g, w, h) { g.fillStyle = '#f1ece4'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(140,130,125,.35)'; for (var k = 0; k < 14; k++) { g.lineWidth = Math.random() * 2 + 0.5; g.beginPath(); var x = Math.random() * w; g.moveTo(x, 0); for (var y = 0; y <= h; y += 32) g.lineTo(x + Math.sin(y * 0.05 + k) * 30 + Math.random() * 10, y); g.stroke(); } }, 1 / 1.2);
    var damask = tex(256, 256, function (g, w, h) {
      g.fillStyle = '#2c6e52'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(232,200,120,.5)';
      for (var y = 0; y < 2; y++) for (var x = 0; x < 2; x++) { var cx = x * 128 + 64 + (y % 2) * 0, cy = y * 128 + 64; g.save(); g.translate(cx, cy);
        for (var r = 0; r < 4; r++) { g.rotate(Math.PI / 2); g.beginPath(); g.moveTo(0, -8); g.bezierCurveTo(26, -30, 40, -6, 18, 10); g.bezierCurveTo(8, 18, 2, 8, 0, 4); g.fill(); }
        g.beginPath(); g.arc(0, 0, 7, 0, 7); g.fill(); g.restore(); }
    }, 1 / 1.1);
    var coffer = tex(256, 256, function (g, w, h) {
      g.fillStyle = '#efe3c8'; g.fillRect(0, 0, w, h); var gr = g.createRadialGradient(128, 128, 10, 128, 128, 120); gr.addColorStop(0, '#8fb4d8'); gr.addColorStop(1, '#3d5f8f');
      g.fillStyle = '#c9a24a'; g.fillRect(14, 14, w - 28, h - 28); g.fillStyle = '#e8dcc0'; g.fillRect(26, 26, w - 52, h - 52); g.fillStyle = gr; g.fillRect(40, 40, w - 80, h - 80);
      g.fillStyle = '#d9b860'; for (var k = 0; k < 8; k++) { var a = k / 8 * Math.PI * 2; g.beginPath(); g.ellipse(128 + Math.cos(a) * 44, 128 + Math.sin(a) * 44, 16, 6, a, 0, 7); g.fill(); } g.beginPath(); g.arc(128, 128, 14, 0, 7); g.fill();
    }, 1 / 1.9);
    var woodT = tex(256, 256, function (g, w, h) { g.fillStyle = '#3a2416'; g.fillRect(0, 0, w, h); for (var y = 0; y < h; y += 3) { g.strokeStyle = 'rgba(' + (90 + Math.random() * 40) + ',' + (55 + Math.random() * 20) + ',30,.35)'; g.beginPath(); g.moveTo(0, y); for (var x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.04 + y) * 2); g.stroke(); } }, 1 / 1.2);
    var rugT = tex(512, 512, function (g, w, h) {
      g.fillStyle = '#6e1420'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9b860'; g.lineWidth = 14; g.strokeRect(20, 20, w - 40, h - 40); g.strokeStyle = '#1f3a5e'; g.lineWidth = 28; g.strokeRect(52, 52, w - 104, h - 104);
      g.fillStyle = '#1f3a5e'; g.beginPath(); g.moveTo(256, 120); g.lineTo(392, 256); g.lineTo(256, 392); g.lineTo(120, 256); g.closePath(); g.fill();
      g.fillStyle = '#d9b860'; g.beginPath(); g.moveTo(256, 170); g.lineTo(342, 256); g.lineTo(256, 342); g.lineTo(170, 256); g.closePath(); g.fill();
      g.fillStyle = '#6e1420'; g.beginPath(); g.arc(256, 256, 40, 0, 7); g.fill();
      for (var k = 0; k < 40; k++) { g.fillStyle = k % 2 ? '#d9b860' : '#f0e2c0'; g.fillRect(70 + (k % 10) * 38, k < 20 ? 80 : 420, 14, 14); }
    });
    function paintingTex(kind) {
      return tex(256, 192, function (g, w, h) {
        var gr = g.createLinearGradient(0, 0, 0, h);
        if (kind === 0) { gr.addColorStop(0, '#f2b36b'); gr.addColorStop(0.55, '#e7714a'); gr.addColorStop(0.56, '#2d5a7a'); gr.addColorStop(1, '#173a52'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#ffe0a0'; g.beginPath(); g.arc(150, 100, 22, 0, 7); g.fill(); g.fillStyle = '#3a2a40'; g.beginPath(); g.moveTo(0, 108); g.lineTo(60, 70); g.lineTo(120, 108); g.fill(); }
        else if (kind === 1) { gr.addColorStop(0, '#9cc6e6'); gr.addColorStop(1, '#e8dcc0'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = '#d9a35f'; g.fillRect(40, 70, 170, 90); g.fillStyle = '#b8562f'; g.beginPath(); g.moveTo(30, 72); g.lineTo(125, 30); g.lineTo(220, 72); g.fill(); for (var i = 0; i < 6; i++) { g.fillStyle = '#2c2a33'; g.fillRect(55 + i * 26, 100, 12, 22); } }
        else { g.fillStyle = '#20302a'; g.fillRect(0, 0, w, h); for (var k = 0; k < 18; k++) { g.fillStyle = ['#d0413a', '#f0e2c0', '#e8b53c', '#d97a8a'][k % 4]; g.beginPath(); g.arc(70 + Math.random() * 120, 50 + Math.random() * 90, 10 + Math.random() * 10, 0, 7); g.fill(); } g.fillStyle = '#7d8d5e'; g.fillRect(118, 130, 20, 50); }
        var v = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, 160); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(30,15,5,.45)'); g.fillStyle = v; g.fillRect(0, 0, w, h);
      });
    }
    var mirrorT = tex(128, 256, function (g, w, h) { var gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#5a6470'); gr.addColorStop(0.35, '#c8d0d8'); gr.addColorStop(0.5, '#7a848e'); gr.addColorStop(0.8, '#b0b8c0'); gr.addColorStop(1, '#4a525c'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    var signT = tex(512, 96, function (g, w, h) { g.fillStyle = '#123a2b'; g.fillRect(0, 0, w, h); g.strokeStyle = '#d9b860'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.lineWidth = 2; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#e8c878'; g.font = '600 52px Didot, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('C A F É   E T E R N A', w / 2, h / 2 + 3); });
    marbleFloor.colorSpace = THREE.SRGBColorSpace;
    Object.assign(MAT, {
      floorM: ph({ map: marbleFloor, shininess: 90, specular: 0x555555 }), marble: ph({ map: marbleT, shininess: 70, specular: 0x444444 }),
      damask: lam({ map: damask }), coffer: lam({ map: coffer }), darkwood: ph({ map: woodT, shininess: 50, specular: 0x332211 }),
      brass: ph({ color: 0xc9a24a, shininess: 100, specular: 0xfff0c0 }), velvetR: lam({ color: 0x7a1420 }), velvetG: lam({ color: 0x1f4a35 }),
      rug: lam({ map: rugT }), pianoB: ph({ color: 0x08080a, shininess: 120, specular: 0x999999 }), keysW: lam({ color: 0xf4f0e8 }),
      mirror: ph({ map: mirrorT, shininess: 140, specular: 0xffffff }), crystal: ph({ color: 0xffffff, shininess: 150, specular: 0xffffff, emissive: 0xfff2d8, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 }),
      bulb: lam({ color: 0xfff1d0, emissive: 0xffd08a, emissiveIntensity: 1.6 }), shopSign: lam({ map: signT }),
      botA: ph({ color: 0xb8701c, emissive: 0x6a3008, emissiveIntensity: 0.6, shininess: 120, specular: 0xffffff, transparent: true, opacity: 0.9 }),
      botG: ph({ color: 0x2f6a3a, emissive: 0x123a18, emissiveIntensity: 0.6, shininess: 120, specular: 0xffffff, transparent: true, opacity: 0.9 }),
      botC: ph({ color: 0xd8e4e8, emissive: 0x6a7a80, emissiveIntensity: 0.5, shininess: 120, specular: 0xffffff, transparent: true, opacity: 0.75 }),
      backlight: lam({ color: 0xffe6b8, emissive: 0xffc878, emissiveIntensity: 1.2 }), leafD: lam({ color: 0x2f5a2c }),
      paint0: lam({ map: paintingTex(0) }), paint1: lam({ map: paintingTex(1) }), paint2: lam({ map: paintingTex(2) })
    });
    MAT.bulb.userData.always = 1.6; MAT.bulb.userData.k = 2.2; MAT.backlight.userData.always = 1.2; MAT.backlight.userData.k = 1.6;
    glowMats.push(MAT.bulb, MAT.backlight);

    // --- 細かい形の道具(2026-11-25 ノブさん「もっと細かい部分まで気を使って」) ---
    function lathe(key, pts, seg, x, y, z) { put(key, new THREE.LatheGeometry(pts.map(function (q) { return new THREE.Vector2(q[0], q[1]); }), seg || 16), x, y, z); }
    function rbox(key, w, h, d, r, x, y, z, ry, rx) {     // 角の丸い箱(クッション・座面)。y は下の面
      r = Math.min(r, w / 2 - 0.005, h / 2 - 0.005, d / 2 - 0.005);
      var sh = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r; sh.moveTo(-a, -b); sh.lineTo(a, -b); sh.lineTo(a, b); sh.lineTo(-a, b); sh.lineTo(-a, -b);
      var g = new THREE.ExtrudeGeometry(sh, { depth: Math.max(0.001, d - 2 * r), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 3, curveSegments: 4 });
      g.translate(0, 0, -(d - 2 * r) / 2); if (rx) g.rotateX(rx); put(key, g, x, y + h / 2, z, 0, ry || 0);
    }
    var labelT = tex(256, 64, function (g, w, h) { var C = ['#f4ecd8', '#1f2a4a', '#7a1420', '#f0e2c0']; for (var k = 0; k < 4; k++) { g.fillStyle = C[k]; g.fillRect(k * 64, 0, 64, h); g.strokeStyle = '#c9a24a'; g.lineWidth = 3; g.strokeRect(k * 64 + 6, 8, 52, h - 16); g.fillStyle = k % 2 ? '#e8c878' : '#5a3a20'; g.fillRect(k * 64 + 16, 26, 32, 4); g.fillRect(k * 64 + 20, 36, 24, 3); } });
    MAT.label = lam({ map: labelT });
    // --- 床・天井・壁 ---
    var fl = new THREE.PlaneGeometry(RW, RD); fl.rotateX(-Math.PI / 2); put('floorM', fl, CX, 0.02, CZ);
    var cf = new THREE.PlaneGeometry(RW, RD); cf.rotateX(Math.PI / 2); put('coffer', cf, CX, CH, CZ);
    for (var gx = X0; gx <= X1 + 0.01; gx += RW / 6) box('brass', 0.14, 0.18, RD, gx, CH - 0.18, CZ);
    for (var gz = Z1; gz <= Z0 + 0.01; gz += RD / 6.5) box('brass', RW, 0.18, 0.14, CX, CH - 0.18, gz);
    // 壁: 下は木の腰板、上は緑のダマスク、いちばん上は金の飾り
    function wallSet(ax, az, len, ry, skipDoor) {
      var c = Math.cos(ry), sn = Math.sin(ry);
      function at(u, y, d, w, h, dep, key) {   // 壁にそって u、壁から内側へ d
        var x = ax + c * u - sn * d, z = az - sn * u - c * d; box(key, w, h, dep, x, y, z, ry);
      }
      var wg = new THREE.PlaneGeometry(len, CH - 1.2); wg.rotateY(ry); put('damask', wg, ax + c * len / 2, 1.2 + (CH - 1.2) / 2, az - sn * len / 2);
      at(len / 2, 0, 0.06, len, 1.1, 0.12, 'darkwood');
      at(len / 2, 1.1, 0.12, len, 0.08, 0.14, 'brass');
      at(len / 2, CH - 0.55, 0.1, len, 0.35, 0.22, 'stone'); at(len / 2, CH - 0.2, 0.14, len, 0.2, 0.3, 'brass');
      for (var u = 0.6; u < len - 0.3; u += 1.3) { at(u, 0.18, 0.12, 0.9, 0.74, 0.04, 'darkwood'); at(u, 0.16, 0.14, 0.96, 0.03, 0.03, 'brass'); at(u, 0.92, 0.14, 0.96, 0.03, 0.03, 'brass'); }
      for (var u2 = 0; u2 <= len + 0.01; u2 += len / 4) { at(u2, 1.2, 0.12, 0.34, CH - 1.75, 0.16, 'marble'); at(u2, CH - 0.85, 0.16, 0.46, 0.3, 0.22, 'brass'); }
    }
    wallSet(X1, Z1, RD, -Math.PI / 2);          // 右の壁(x=X1、内側は -x)
    wallSet(X0, Z0, RD, Math.PI / 2);           // 左の壁(x=X0)
    wallSet(X0, Z1, RW, 0);                     // 奥の壁(z=Z1、内側は +z)
    // 入口の上の壁(内側)と、入口のまん中の大理石の柱
    var lw = new THREE.PlaneGeometry(RW, CH - 4.9); lw.rotateY(Math.PI); put('damask', lw, CX, 4.9 + (CH - 4.9) / 2, Z0 - 0.01);
    cyl('marble', 0.32, 0.36, 4.6, 20, -12, 0.3, -5.3); cyl('brass', 0.48, 0.48, 0.3, 20, -12, 0, -5.3); box('brass', 0.9, 0.3, 0.9, -12, 4.9, -5.3);
    // 入口のガラスの扉(内側へ開いている)
    [[-17.2, 1], [-12.4, -1], [-11.6, 1], [-6.8, -1]].forEach(function (d) {
      var hinge = d[0], dir = d[1], ang = dir * 1.1, wd = 1.5;
      var cxd = hinge + dir * Math.cos(ang) * wd / 2 * 1, czd = -5.35 - Math.sin(Math.abs(ang)) * wd / 2;
      put('glass', new THREE.PlaneGeometry(wd - 0.2, 3.9), cxd, 2.1, czd, 0, -ang);
      box('brass', wd, 0.08, 0.06, cxd, 0.1, czd, -ang); box('brass', wd, 0.08, 0.06, cxd, 4.05, czd, -ang);
      cyl('brass', 0.025, 0.025, 0.9, 6, cxd + Math.cos(ang) * 0.5 * dir, 1.4, czd);
    });
    // 外の看板(アーチの通路から見える)
    put('shopSign', new THREE.PlaneGeometry(8.6, 1.0), -12, 5.35, -5.12);
    // --- じゅうたん ---
    var rg = new THREE.PlaneGeometry(6.4, 6.0); rg.rotateX(-Math.PI / 2); put('rug', rg, -12, 0.03, -10.6);
    // --- カウンター(奥) ---
    var KX0 = -16.6, KX1 = -8.4, KZ = -15.5, KL = KX1 - KX0, KM = (KX0 + KX1) / 2;
    box('darkwood', KL, 1.05, 0.75, KM, 0, KZ);
    for (var px = KX0 + 0.5; px < KX1 - 0.3; px += 0.95) { box('darkwood', 0.75, 0.65, 0.06, px + 0.37, 0.2, KZ + 0.4); box('brass', 0.79, 0.03, 0.07, px + 0.37, 0.18, KZ + 0.41); box('brass', 0.79, 0.03, 0.07, px + 0.37, 0.86, KZ + 0.41); }
    box('marble', KL + 0.3, 0.08, 0.95, KM, 1.05, KZ + 0.05); box('brass', KL + 0.32, 0.04, 0.04, KM, 1.06, KZ + 0.53);
    put('brass', new THREE.CylinderGeometry(0.03, 0.03, KL, 8).rotateZ(Math.PI / 2), KM, 0.22, KZ + 0.62);
    for (var rx = KX0 + 0.3; rx <= KX1; rx += 1.6) box('brass', 0.03, 0.22, 0.25, rx, 0.06, KZ + 0.5);
    // 丸いすの止まり木(6つ)
    for (var si = 0; si < 6; si++) {
      var sx = KX0 + 0.7 + si * (KL - 1.4) / 5, sz = KZ + 1.15;
      cyl('brass', 0.22, 0.24, 0.04, 16, sx, 0.02, sz); cyl('brass', 0.035, 0.035, 0.72, 8, sx, 0.05, sz);
      put('brass', new THREE.TorusGeometry(0.17, 0.015, 6, 16).rotateX(Math.PI / 2), sx, 0.32, sz);
      cyl('velvetR', 0.2, 0.2, 0.09, 16, sx, 0.77, sz); put('brass', new THREE.TorusGeometry(0.2, 0.012, 6, 18).rotateX(Math.PI / 2), sx, 0.81, sz);
    }
    // --- 奥の棚: 大きな鏡・光る板・酒びん ---
    box('darkwood', KL + 0.6, 0.9, 0.5, KM, 0, Z1 + 0.27);
    box('marble', KL + 0.7, 0.06, 0.56, KM, 0.9, Z1 + 0.29);
    put('mirror', new THREE.PlaneGeometry(KL - 0.4, 2.3), KM, 2.25, Z1 + 0.04);
    put('backlight', new THREE.PlaneGeometry(KL - 0.4, 0.06), KM, 1.12, Z1 + 0.08);
    box('darkwood', KL + 0.6, 0.12, 0.42, KM, 3.45, Z1 + 0.22); box('brass', KL + 0.64, 0.05, 0.44, KM, 3.57, Z1 + 0.22);
    [-1, 1].forEach(function (sg) { box('darkwood', 0.3, 3.6, 0.45, KM + sg * (KL / 2 + 0.15), 0, Z1 + 0.24); cyl('brass', 0.12, 0.12, 0.2, 12, KM + sg * (KL / 2 + 0.15), 3.6, Z1 + 0.3); });
    [1.55, 2.25, 2.95].forEach(function (y, li) {
      box('darkwood', KL - 0.4, 0.05, 0.3, KM, y - 0.05, Z1 + 0.2); box('brass', KL - 0.38, 0.03, 0.03, KM, y - 0.03, Z1 + 0.36);
      put('backlight', new THREE.PlaneGeometry(KL - 0.4, 0.03), KM, y - 0.06, Z1 + 0.37);
      var n2 = 0;
      for (var bx2 = KX0 + 0.12; bx2 < KX1 - 0.15; bx2 += 0.19) {
        var k = ['botA', 'botG', 'botC'][(n2 * 7 + li * 5) % 3], kind = (n2 * 5 + li * 3) % 4, zb = Z1 + 0.22; n2++;
        if (kind === 0) { lathe(k, [[0, 0], [0.042, 0], [0.045, 0.02], [0.045, 0.2], [0.03, 0.26], [0.014, 0.3], [0.014, 0.38], [0, 0.38]], 10, bx2, y, zb); cyl('label', 0.047, 0.047, 0.08, 10, bx2, y + 0.07, zb); cyl('brass', 0.016, 0.016, 0.04, 6, bx2, y + 0.36, zb); }
        else if (kind === 1) { lathe(k, [[0, 0], [0.05, 0], [0.075, 0.06], [0.07, 0.14], [0.03, 0.2], [0.016, 0.24], [0.03, 0.27], [0, 0.29]], 12, bx2, y, zb); }
        else if (kind === 2) { box(k, 0.08, 0.24, 0.08, bx2, y, zb); box('label', 0.084, 0.09, 0.084, bx2, y + 0.06, zb); cyl(k, 0.018, 0.022, 0.06, 6, bx2, y + 0.24, zb); cyl('brass', 0.02, 0.02, 0.03, 6, bx2, y + 0.3, zb); }
        else { lathe(k, [[0, 0], [0.038, 0], [0.04, 0.24], [0.026, 0.29], [0.012, 0.33], [0.012, 0.4], [0, 0.4]], 10, bx2, y, zb); cyl('label', 0.042, 0.042, 0.1, 10, bx2, y + 0.08, zb); cyl('velvetR', 0.014, 0.014, 0.04, 6, bx2, y + 0.38, zb); }
      }
    });
    // カウンターの上: 木の梁から下がる逆さのワイングラス
    box('darkwood', KL - 1.0, 0.1, 0.5, KM, CH - 0.95, KZ - 0.15); box('brass', KL - 0.96, 0.025, 0.52, KM, CH - 0.97, KZ - 0.15);
    for (var gx3 = KX0 + 1.0; gx3 < KX1 - 0.8; gx3 += 0.16) for (var gz3 = -0.32; gz3 <= 0.02; gz3 += 0.17) lathe('crystal', [[0, 0], [0.035, 0.0], [0.006, 0.012], [0.004, 0.09], [0.012, 0.11], [0.038, 0.15], [0.042, 0.2], [0, 0.2]], 10, gx3, CH - 1.18, KZ - 0.15 + gz3 + 0.15);
    // カウンターの上のグラス・真ちゅうのランプ
    for (var gx2 = KX0 + 0.8; gx2 < KX1 - 0.5; gx2 += 1.4) { cyl('crystal', 0.035, 0.02, 0.16, 8, gx2, 1.09, KZ - 0.1); cyl('brass', 0.07, 0.07, 0.02, 10, gx2 + 0.4, 1.09, KZ); }
    [KX0 + 1.5, KM, KX1 - 1.5].forEach(function (lx) { cyl('brass', 0.012, 0.012, 1.6, 4, lx, CH - 1.6, KZ); put('brass', new THREE.ConeGeometry(0.22, 0.26, 16, 1, true), lx, CH - 1.72, KZ); put('bulb', new THREE.SphereGeometry(0.07, 10, 8), lx, CH - 1.84, KZ); });
    // --- ソファ(左の壁ぞい)と、テーブル ---
    var BZ0 = -6.4, BZ1 = -13.6, BL = BZ0 - BZ1, BM = (BZ0 + BZ1) / 2;
    rbox('darkwood', 0.78, 0.2, BL, 0.03, X0 + 0.45, 0, BM);
    for (var cs = 0; cs < 5; cs++) { var cl = BL / 5; rbox('velvetR', 0.7, 0.22, cl - 0.03, 0.07, X0 + 0.46, 0.2, BZ1 + cl * (cs + 0.5)); }
    rbox('velvetR', 0.24, 0.86, BL, 0.08, X0 + 0.17, 0.4, BM, 0, 0); box('brass', 0.26, 0.04, BL + 0.04, X0 + 0.15, 1.3, BM);
    [BZ0, BZ1].forEach(function (ez) { var ar = new THREE.CylinderGeometry(0.11, 0.11, 0.78, 14); ar.rotateZ(Math.PI / 2); put('velvetR', ar, X0 + 0.45, 0.58, ez); put('brass', new THREE.CircleGeometry(0.11, 14), X0 + 0.45 + 0.391, 0.58, ez, 0, Math.PI / 2); });
    for (var tz = BZ1 + 0.3; tz < BZ0 - 0.2; tz += 0.42) for (var ty = 0.62; ty < 1.25; ty += 0.28) put('brass', new THREE.SphereGeometry(0.022, 6, 4), X0 + 0.27, ty, tz + ((ty * 10) % 2 ? 0.21 : 0));
    [-7.6, -10.0, -12.4].forEach(function (tz2) { table(X0 + 1.45, tz2, 0.36, false); armchair(X0 + 2.35, tz2, -Math.PI / 2, 'velvetR'); });
    // まん中の丸テーブル(大理石)とビロードのひじかけ椅子
    [[-14.0, -9.0], [-10.0, -9.0], [-14.0, -12.2], [-10.0, -12.2]].forEach(function (t, i) {
      table(t[0], t[1], 0.48, true);
      armchair(t[0] - 0.95, t[1], Math.PI / 2, i % 2 ? 'velvetG' : 'velvetR'); armchair(t[0] + 0.95, t[1], -Math.PI / 2, i % 2 ? 'velvetR' : 'velvetG');
    });
    function table(x, z, r, vase) {
      lathe('brass', [[0, 0.06], [0.05, 0.06], [0.065, 0.12], [0.04, 0.2], [0.035, 0.45], [0.06, 0.52], [0.035, 0.6], [0.05, 0.7], [0.11, 0.74], [0, 0.74]], 14, x, 0, z);
      for (var f = 0; f < 3; f++) { var fa = f / 3 * Math.PI * 2 + 0.3; box('brass', 0.32, 0.04, 0.05, x + Math.cos(fa) * 0.16, 0.03, z + Math.sin(fa) * 0.16, -fa); put('brass', new THREE.SphereGeometry(0.03, 8, 6), x + Math.cos(fa) * 0.31, 0.03, z + Math.sin(fa) * 0.31); }
      cyl('marble', r, r, 0.045, 32, x, 0.75, z);
      put('brass', new THREE.TorusGeometry(r, 0.016, 6, 40).rotateX(Math.PI / 2), x, 0.773, z);
      // コーヒーカップとお皿・スプーン(2人分)
      [-1, 1].forEach(function (sg) {
        var cx = x + sg * r * 0.55, cz = z + 0.04;
        cyl('keysW', 0.075, 0.07, 0.012, 20, cx, 0.795, cz); put('brass', new THREE.TorusGeometry(0.07, 0.004, 4, 24).rotateX(Math.PI / 2), cx, 0.808, cz);
        lathe('keysW', [[0, 0], [0.025, 0], [0.04, 0.03], [0.045, 0.07], [0.042, 0.072], [0, 0.072]], 16, cx, 0.807, cz);
        put('keysW', new THREE.TorusGeometry(0.018, 0.005, 4, 10), cx + sg * 0.05, 0.85, cz, 0, Math.PI / 2);
        box('brass', 0.008, 0.004, 0.09, cx + 0.06 * -sg, 0.81, cz + 0.02);
      });
      if (vase) {
        lathe('crystal', [[0, 0], [0.04, 0], [0.055, 0.06], [0.03, 0.16], [0.04, 0.22], [0, 0.22]], 14, x, 0.795, z);
        for (var q = 0; q < 9; q++) { var qa = q / 9 * Math.PI * 2; put(q % 3 ? 'flower' : 'leafD', new THREE.IcosahedronGeometry(0.026, 1), x + Math.cos(qa) * 0.045, 1.04 + (q % 2) * 0.035, z + Math.sin(qa) * 0.045); }
        lathe('brass', [[0, 0], [0.04, 0], [0.03, 0.02], [0.01, 0.03], [0.012, 0.08], [0, 0.08]], 10, x + 0.22, 0.795, z - 0.16); put('bulb', new THREE.SphereGeometry(0.022, 8, 6), x + 0.22, 0.9, z - 0.16);
        var mc = new THREE.PlaneGeometry(0.1, 0.14); put('label', mc, x - 0.2, 0.87, z - 0.15, -0.25);
      }
    }
    function armchair(x, z, ry, key) {
      var c = Math.cos(ry), sn = Math.sin(ry);
      function P2(u, d) { return [x + c * u + sn * d, z - sn * u + c * d]; }
      [[-0.25, -0.25], [0.25, -0.25], [-0.25, 0.25], [0.25, 0.25]].forEach(function (l) { var q = P2(l[0], l[1]); lathe('darkwood', [[0, 0], [0.028, 0], [0.032, 0.04], [0.022, 0.08], [0.03, 0.12], [0.026, 0.16], [0, 0.16]], 8, q[0], 0, q[1]); put('brass', new THREE.SphereGeometry(0.02, 6, 4), q[0], 0.01, q[1]); });
      var q0 = P2(0, 0); rbox('darkwood', 0.66, 0.1, 0.64, 0.03, q0[0], 0.15, q0[1], ry);
      rbox(key, 0.6, 0.16, 0.56, 0.06, q0[0], 0.24, q0[1], ry);
      var qb = P2(0, 0.27); rbox(key, 0.62, 0.62, 0.14, 0.06, qb[0], 0.32, qb[1], ry, -0.12);
      put('brass', new THREE.TorusGeometry(0.31, 0.008, 4, 24, Math.PI), qb[0], 0.66, qb[1], 0, ry);
      [-1, 1].forEach(function (sg) {
        var qa = P2(sg * 0.31, 0.02); rbox(key, 0.1, 0.24, 0.6, 0.045, qa[0], 0.24, qa[1], ry);
        var ar = new THREE.CylinderGeometry(0.055, 0.055, 0.6, 12); ar.rotateX(Math.PI / 2); put(key, ar, qa[0], 0.5, qa[1], 0, ry);
        for (var nn = 0; nn < 6; nn++) { var qn = P2(sg * 0.31, -0.27 + nn * 0.1); put('brass', new THREE.SphereGeometry(0.009, 5, 4), qn[0], 0.31, qn[1]); }
      });
    }
    // --- グランドピアノ(右の奥) ---
    (function () {
      var px = -7.9, pz = -14.4, s = new THREE.Shape();
      s.moveTo(-0.75, 0); s.lineTo(0.75, 0); s.lineTo(0.75, -1.2); s.bezierCurveTo(0.75, -1.9, 0.2, -2.0, -0.1, -1.6); s.bezierCurveTo(-0.4, -1.2, -0.75, -1.4, -0.75, -1.0); s.lineTo(-0.75, 0);
      var body = new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 2, curveSegments: 16 });
      body.rotateX(Math.PI / 2); put('pianoB', body, px, 1.0, pz, 0, 0.6);
      var lid = new THREE.ShapeGeometry(s, 16); lid.rotateX(Math.PI / 2); put('pianoB', lid, px, 1.02, pz, -0.55, 0.6);
      [[-0.6, -0.1], [0.6, -0.1], [0.05, -1.5]].forEach(function (l) { var lx = px + Math.cos(0.6) * l[0] + Math.sin(0.6) * -l[1] * -1, lz = pz - Math.sin(0.6) * l[0] + Math.cos(0.6) * l[1] * -1; cyl('pianoB', 0.06, 0.05, 0.68, 10, lx, 0, lz); cyl('brass', 0.06, 0.06, 0.05, 10, lx, 0, lz); });
      box('keysW', 1.4, 0.04, 0.22, px + Math.sin(0.6) * 0.12, 0.72, pz + Math.cos(0.6) * 0.12, 0.6);
      box('pianoB', 1.4, 0.08, 0.06, px + Math.sin(0.6) * 0.22, 0.86, pz + Math.cos(0.6) * 0.22, 0.6);
      box('pianoB', 0.9, 0.08, 0.38, px + Math.sin(0.6) * 0.85, 0.5, pz + Math.cos(0.6) * 0.85, 0.6); box('velvetR', 0.86, 0.06, 0.34, px + Math.sin(0.6) * 0.85, 0.58, pz + Math.cos(0.6) * 0.85, 0.6);
    })();
    // --- 右の壁: アーチ形の鏡(金の枠) / 左の壁: 絵画(金の額) ---
    [-7.6, -11.4].forEach(function (mz) {
      var mg = new THREE.PlaneGeometry(1.5, 2.4); mg.rotateY(-Math.PI / 2); put('mirror', mg, X1 - 0.13, 2.6, mz);
      var tg = new THREE.TorusGeometry(0.75, 0.06, 6, 24, Math.PI); tg.rotateY(-Math.PI / 2); put('brass', tg, X1 - 0.13, 3.8, mz);
      var mt = new THREE.CircleGeometry(0.75, 24, 0, Math.PI); mt.rotateY(-Math.PI / 2); put('mirror', mt, X1 - 0.13, 3.8, mz);
      box('brass', 0.08, 2.4, 0.08, X1 - 0.13, 1.4, mz - 0.78); box('brass', 0.08, 2.4, 0.08, X1 - 0.13, 1.4, mz + 0.78); box('brass', 0.1, 0.1, 1.7, X1 - 0.13, 1.35, mz);
      put('bulb', new THREE.SphereGeometry(0.06, 10, 8), X1 - 0.3, 3.2, mz - 1.05); put('bulb', new THREE.SphereGeometry(0.06, 10, 8), X1 - 0.3, 3.2, mz + 1.05);
      box('brass', 0.2, 0.04, 0.04, X1 - 0.2, 3.1, mz - 1.05); box('brass', 0.2, 0.04, 0.04, X1 - 0.2, 3.1, mz + 1.05);
    });
    [[-7.4, 'paint0'], [-10.0, 'paint1'], [-12.6, 'paint2']].forEach(function (pp) {
      var pg = new THREE.PlaneGeometry(1.6, 1.2); pg.rotateY(Math.PI / 2); put(pp[1], pg, X0 + 0.15, 2.55, pp[0]);
      box('brass', 0.08, 0.12, 1.86, X0 + 0.13, 3.15, pp[0]); box('brass', 0.08, 0.12, 1.86, X0 + 0.13, 1.83, pp[0]);
      box('brass', 0.08, 1.4, 0.12, X0 + 0.13, 1.89, pp[0] - 0.87); box('brass', 0.08, 1.4, 0.12, X0 + 0.13, 1.89, pp[0] + 0.87);
    });
    // --- 大理石の柱(部屋のまん中に2本) ---
    [[-12, -7.6], [-12, -13.6]].forEach(function (c2) {
      box('marble', 0.7, 0.16, 0.7, c2[0], 0, c2[1]);
      lathe('brass', [[0, 0.16], [0.34, 0.16], [0.34, 0.2], [0.3, 0.24], [0.32, 0.28], [0.28, 0.33], [0.26, 0.36], [0, 0.36]], 24, c2[0], 0, c2[1]);
      cyl('marble', 0.24, 0.26, CH - 1.36, 24, c2[0], 0.36, c2[1]);
      for (var fl2 = 0; fl2 < 16; fl2++) { var fa = fl2 / 16 * Math.PI * 2; box('marble', 0.028, CH - 1.6, 0.028, c2[0] + Math.cos(fa) * 0.248, 0.46, c2[1] + Math.sin(fa) * 0.248); }
      var yc = CH - 1.0;
      lathe('brass', [[0, 0], [0.25, 0], [0.26, 0.04], [0.25, 0.06], [0.3, 0.3], [0.36, 0.5], [0, 0.5]], 24, c2[0], yc, c2[1]);
      for (var lv = 0; lv < 2; lv++) for (var lf2 = 0; lf2 < 8; lf2++) {
        var la2 = (lf2 + lv * 0.5) / 8 * Math.PI * 2, rr2 = 0.27 + lv * 0.04;
        put('brass', new THREE.ConeGeometry(0.07, 0.22 + lv * 0.08, 4), c2[0] + Math.cos(la2) * rr2, yc + 0.16 + lv * 0.14, c2[1] + Math.sin(la2) * rr2, Math.sin(la2) * 0.35, 0, -Math.cos(la2) * 0.35);
        put('brass', new THREE.TorusGeometry(0.035, 0.01, 4, 10, Math.PI * 1.4), c2[0] + Math.cos(la2) * (rr2 + 0.05), yc + 0.42, c2[1] + Math.sin(la2) * (rr2 + 0.05), 0, -la2 + Math.PI / 2);
      }
      box('brass', 0.82, 0.1, 0.82, c2[0], yc + 0.5, c2[1]); box('marble', 0.76, 0.12, 0.76, c2[0], yc + 0.6, c2[1]);
    });
    // --- 植物(大きな鉢) ---
    [[-17.0, -5.95], [-6.9, -5.95], [-17.0, -16.6], [-6.9, -12.6]].forEach(function (pl) {
      cyl('brass', 0.32, 0.24, 0.6, 16, pl[0], 0, pl[1]); put('brass', new THREE.TorusGeometry(0.32, 0.03, 6, 20).rotateX(Math.PI / 2), pl[0], 0.6, pl[1]);
      cyl('wood', 0.04, 0.05, 1.3, 6, pl[0], 0.6, pl[1]);
      for (var lf = 0; lf < 9; lf++) { var la = lf / 9 * Math.PI * 2; put('leafD', new THREE.ConeGeometry(0.12, 0.9, 4), pl[0] + Math.cos(la) * 0.35, 1.95, pl[1] + Math.sin(la) * 0.35, Math.sin(la) * 1.1, 0, -Math.cos(la) * 1.1); }
    });
    // --- シャンデリア(クリスタル・2つ) ---
    [[-12, -9.1], [-12, -12.6]].forEach(function (ch, ci) {
      var x = ch[0], z = ch[1], y = CH - 1.6;
      cyl('brass', 0.02, 0.02, 1.0, 6, x, y + 0.6, z); cyl('brass', 0.18, 0.08, 0.25, 12, x, y + 1.35, z);
      cyl('brass', 0.06, 0.06, 0.9, 10, x, y - 0.3, z); put('brass', new THREE.SphereGeometry(0.12, 12, 8), x, y - 0.35, z);
      [[0.95, 0.0, 12], [0.65, 0.35, 8], [0.38, 0.7, 6]].forEach(function (ring) {
        var R = ring[0], yy = y + ring[1];
        put('brass', new THREE.TorusGeometry(R, 0.025, 6, 32).rotateX(Math.PI / 2), x, yy, z);
        for (var k = 0; k < ring[2]; k++) {
          var a = k / ring[2] * Math.PI * 2, ax = x + Math.cos(a) * R, az = z + Math.sin(a) * R;
          cyl('brass', 0.04, 0.035, 0.06, 8, ax, yy, az); cyl('keysW', 0.018, 0.018, 0.16, 6, ax, yy + 0.06, az); put('bulb', new THREE.SphereGeometry(0.035, 8, 6), ax, yy + 0.25, az);
          for (var d = 0; d < 3; d++) put('crystal', new THREE.OctahedronGeometry(0.035 - d * 0.006, 0), ax + Math.cos(a + 0.26) * 0.02, yy - 0.08 - d * 0.075, az + Math.sin(a + 0.26) * 0.02, 0, 0, 0, 1, 1.8, 1);
        }
        for (var k2 = 0; k2 < ring[2] * 2; k2++) { var a2 = (k2 + 0.5) / (ring[2] * 2) * Math.PI * 2; put('crystal', new THREE.OctahedronGeometry(0.028, 0), x + Math.cos(a2) * R, yy - 0.12, z + Math.sin(a2) * R, 0, 0, 0, 1, 2.2, 1); }
      });
      for (var dr = 0; dr < 6; dr++) put('crystal', new THREE.OctahedronGeometry(0.05 - dr * 0.005, 0), x, y - 0.55 - dr * 0.12, z, 0, 0, 0, 1, 1.6, 1);
      lathe('stone', [[0, 0], [0.75, 0], [0.7, -0.04], [0.55, -0.06], [0.5, -0.1], [0.3, -0.12], [0.2, -0.16], [0, -0.17]], 32, x, CH - 0.01, z);
      for (var pe = 0; pe < 16; pe++) { var pa = pe / 16 * Math.PI * 2; put('brass', new THREE.SphereGeometry(0.035, 6, 4), x + Math.cos(pa) * 0.62, CH - 0.05, z + Math.sin(pa) * 0.62, 0, 0, 0, 1.6, 0.6, 1.6); }
      for (var sw = 0; sw < 12; sw++) {                  // 腕と腕のあいだに垂れる、クリスタルの玉の鎖
        var s0 = sw / 12 * Math.PI * 2, s1 = (sw + 1) / 12 * Math.PI * 2;
        for (var bd = 1; bd < 8; bd++) { var tt = bd / 8, aa = s0 + (s1 - s0) * tt, sag = Math.sin(tt * Math.PI) * 0.12; put('crystal', new THREE.SphereGeometry(0.014, 6, 4), x + Math.cos(aa) * 0.95, y - 0.02 - sag, z + Math.sin(aa) * 0.95); }
      }
      var pl2 = new THREE.PointLight(0xffd6a0, 2.2, 16, 1.6); pl2.position.set(x, y - 0.2, z); pl2.userData.base = 2.2; shopGroup.add(pl2); lights.push(pl2);
    });
    flush(shopGroup);
  })();
  flush();

  return { group: group, shopGroup: shopGroup, glowMats: glowMats, lights: lights, MAT: MAT };
};
