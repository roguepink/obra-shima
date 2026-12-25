/* オブラ・エテルナ 年末・お正月の 和の飾りの部品(2026-12-26 ノブさん「年末モードから 少しずつ。門松など 本当のお正月のものは 年を越した時に 一気に」)
   島じゅうの飾り(kazari_shima.js)の 部品箱に足す形。電球・形・通せんぼの道具は 向こうから A で受けとる。並べ方は 設計図(kazari/shima_nenmatsu.json・shima_oshougatsu.json)。
   年末でも使う: ちょうちん / ちょうちんの列 / ちょうちんの輪 / やぐら / 紅白幕 / 看板 / お正月まで / 和の屋台 / 餅つき / 鐘 / かがり火 / 光の木
   お正月だけ : 門松 / 鏡餅 / しめ縄 / しめ飾り / 凧 / 羽子板 / だるま / ひつじ / 初日の出(光の木の "餅花": true も)
   決まり: 食べ物は 床に置かない(台・屋台の上)。字の絵は 部品1つに1枚。新しい書き方は使わない(古い iPhone のため)。 */
(function () {
  'use strict';
  window.OBRA_KAZARI_WA = function (A) {
    var THREE = A.THREE, H = A.H, g = A.g, L = A.L, ang = A.ang, gz = A.gz, hz = A.hz, M = A.M, ML = A.ML, wP = A.wP, beam = A.beam, bulb = A.bulb, strand = A.strand, catPts = A.catPts, block = A.block, col = A.col, cols = A.cols, mulc = A.mulc, C0 = A.C0, rr = A.rr, TAU = Math.PI * 2, D2R = Math.PI / 180;
    var RED = col('#d8242c'), WHITE = col('#f8f4ea'), GOLD = col('#e6b84a'), INK = '#2a1c16', WOODL = col('#caa06a'), STRAW = col('#d9b86a'), BAM = col('#6fa04a'), BAM2 = col('#8fbc5e'), PINE = col('#1f5a34'), KURO = col('#241d1b');
    var MIN = '"Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Sans JP", serif';

    // ---------- 形(この部品だけで使う) ----------
    var GX = {};
    function gx(n) {
      if (GX[n]) return GX[n]; var T = THREE, r;
      if (n === 'choch') r = new T.LatheGeometry([[0.28, -0.5], [0.44, -0.3], [0.5, 0], [0.44, 0.3], [0.28, 0.5]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 9);
      else if (n === 'mochi') r = new T.LatheGeometry([[0.0, 0], [0.42, 0], [0.5, 0.22], [0.44, 0.42], [0.22, 0.5], [0, 0.52]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 18);
      else if (n === 'take') {      // 門松の竹: 上を ななめに切った 筒
        r = new T.CylinderGeometry(0.5, 0.5, 1, 10, 1, false); var p = r.attributes.position; for (var i = 0; i < p.count; i++) if (p.getY(i) > 0) p.setY(i, 0.5 + p.getZ(i)); r = r.toNonIndexed(); r.computeVertexNormals();
      } else if (n === 'kane') r = new T.LatheGeometry([[0.5, 0], [0.47, 0.06], [0.42, 0.3], [0.4, 0.75], [0.34, 0.92], [0.16, 1], [0, 1.01]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 16);
      else if (n === 'usu') r = new T.LatheGeometry([[0, 0], [0.5, 0], [0.38, 0.45], [0.5, 0.95], [0.5, 1], [0.38, 1], [0.3, 0.82], [0, 0.78]].map(function (q) { return new T.Vector2(q[0], q[1]); }), 14);
      else if (n === 'hago') { var s = new T.Shape(); s.moveTo(-0.13, 0); s.lineTo(0.13, 0); s.lineTo(0.13, 0.36); s.lineTo(0.3, 0.5); s.lineTo(0.42, 1.4); s.lineTo(0, 1.47); s.lineTo(-0.42, 1.4); s.lineTo(-0.3, 0.5); s.lineTo(-0.13, 0.36); s.closePath(); r = new T.ExtrudeGeometry(s, { depth: 0.08, bevelEnabled: false }); r.translate(0, 0, -0.04); }
      GX[n] = r; return r;
    }
    function put(Mo, B) { return function (bd, n, lx, ly, lz, sx, sy, sz, cl, rx, ry, rz) { (bd || B.s).add(GX[n] || /^(choch|mochi|take|kane|usu|hago)$/.test(n) ? gx(n) : A.geo(n), Mo.clone().multiply(ML(lx, ly, lz, sx, sy, sz, rx || 0, ry || 0, rz || 0)), cl); }; }

    // ---------- 字の板(キャンバスの絵) ----------
    function plate(EG, Mo, lx, ly, lz, w, h, draw, o) {      // o: {pw, ph, k = 夜の明るさ, both = 両面}
      o = o || {}; var cv = document.createElement('canvas'); cv.width = o.pw || 512; cv.height = o.ph || Math.max(32, Math.round((o.pw || 512) * h / w)); var c = cv.getContext('2d'); draw(c, cv.width, cv.height);
      var tx = new THREE.CanvasTexture(cv); tx.colorSpace = THREE.SRGBColorSpace; tx.anisotropy = 4; tx.userData = tx.userData || {}; tx.userData.moyou = false;
      var m = new THREE.MeshLambertMaterial({ map: tx, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0, transparent: !!o.suke, alphaTest: o.suke ? 0.4 : 0, side: o.both ? THREE.DoubleSide : THREE.FrontSide }); m.userData.canvasMap = true; A.glow(m, o.k || 0.6);
      var me = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); me.applyMatrix4(Mo.clone().multiply(ML(lx, ly, lz, 1, 1, 1, 0, Math.PI, 0))); EG.add(me); A.tri(2);
      return { mesh: me, redraw: function (f) { f(c, cv.width, cv.height); tx.needsUpdate = true; } };
    }
    // 同じ字の板は 1つの絵・1つの形に まとめる(屋台が たくさん並んでも 重くならない)
    var SAME = {}, POOL = [];
    function plateSame(key, Mo, lx, ly, lz, w, h, draw, o) { var q = SAME[key] = SAME[key] || { draw: draw, o: o, w: w, h: h, m: [] }; q.m.push(Mo.clone().multiply(ML(lx, ly, lz, 1, 1, 1, 0, Math.PI, 0))); }
    function flushSame(EG) {
      Object.keys(SAME).forEach(function (k) {
        var q = SAME[k], r = plate(EG, q.m[0].clone().multiply(ML(0, 0, 0, 1, 1, 1, 0, Math.PI, 0)), 0, 0, 0, q.w, q.h, q.draw, q.o), me = r.mesh, ps = [], ns = [], us = [], ix = [], v = new THREE.Vector3(), nm = new THREE.Matrix3(), hw = q.w / 2, hh = q.h / 2;
        q.m.forEach(function (m, i) { nm.getNormalMatrix(m); [[-hw, -hh, 0, 0], [hw, -hh, 1, 0], [hw, hh, 1, 1], [-hw, hh, 0, 1]].forEach(function (c) { v.set(c[0], c[1], 0).applyMatrix4(m); ps.push(v.x, v.y, v.z); v.set(0, 0, 1).applyMatrix3(nm).normalize(); ns.push(v.x, v.y, v.z); us.push(c[2], c[3]); }); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
        var ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(us, 2)); ge.setIndex(ix); ge.computeBoundingSphere();
        me.geometry.dispose(); me.geometry = ge; me.position.set(0, 0, 0); me.quaternion.set(0, 0, 0, 1); me.scale.set(1, 1, 1); me.updateMatrix(); A.tri(q.m.length * 2 - 2);
      }); SAME = {};
    }
    // 地面に落ちる あたたかい灯りだまり(木・ちょうちんの下)。全部で1つの形
    var POOLM = null;
    function pool(x, y, z, r, c) { POOL.push([x, y, z, r, c]); }
    function flushPool(EG) {
      if (!POOL.length) return;
      if (!POOLM) {
        var cv = document.createElement('canvas'); cv.width = cv.height = 64; var c = cv.getContext('2d'), gr = c.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, '#ffffff'); gr.addColorStop(0.35, '#8a8a8a'); gr.addColorStop(0.7, '#262626'); gr.addColorStop(1, '#000000'); c.fillStyle = gr; c.fillRect(0, 0, 64, 64);
        var tx = new THREE.CanvasTexture(cv); tx.userData.moyou = false;
        POOLM = new THREE.MeshLambertMaterial({ color: 0x000000, vertexColors: true, emissive: 0xffffff, emissiveMap: tx, emissiveIntensity: 0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); POOLM.userData.canvasMap = true;
        POOLM.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); }; POOLM.customProgramCacheKey = function () { return 'wa-pool'; }; A.glow(POOLM, 0.55);
      }
      var ps = [], cs = [], us = [], ns = [], ix = [];
      POOL.forEach(function (q, i) { [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (c) { var X = q[0] + c[0] * q[3], Y = q[1] + c[1] * q[3]; ps.push(X, Math.max(q[2] - 1, Math.min(q[2] + 1, hz(X, Y))) + 0.07, -Y); cs.push(q[4][0], q[4][1], q[4][2]); us.push((c[0] + 1) / 2, (c[1] + 1) / 2); ns.push(0, 1, 0); }); ix.push(i * 4, i * 4 + 1, i * 4 + 2, i * 4, i * 4 + 2, i * 4 + 3); });
      var ge = new THREE.BufferGeometry(); ge.setAttribute('position', new THREE.Float32BufferAttribute(ps, 3)); ge.setAttribute('color', new THREE.Float32BufferAttribute(cs, 3)); ge.setAttribute('normal', new THREE.Float32BufferAttribute(ns, 3)); ge.setAttribute('uv', new THREE.Float32BufferAttribute(us, 2)); ge.setIndex(ix);
      var me = new THREE.Mesh(ge, POOLM); me.renderOrder = 2; EG.add(me); A.tri(POOL.length * 2); POOL = [];
    }
    function fitText(c, t, x, y, px, maxW) { c.font = '800 ' + px + 'px ' + MIN; var w = c.measureText(t).width; if (w > maxW) { px = px * maxW / w; c.font = '800 ' + px + 'px ' + MIN; } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, x, y); }
    function tate(c, t, x, y0, y1, px) { var n = t.length, st = (y1 - y0) / n; px = Math.min(px, st * 0.95); c.font = '800 ' + px + 'px ' + MIN; c.textAlign = 'center'; c.textBaseline = 'middle'; for (var i = 0; i < n; i++) { var ch = t.charAt(i); if (ch === 'ー') { c.save(); c.translate(x, y0 + st * (i + 0.5)); c.rotate(Math.PI / 2); c.fillText(ch, 0, 0); c.restore(); } else c.fillText(ch, x, y0 + st * (i + 0.5)); } }
    function paper(c, w, h, bg, fr) { c.fillStyle = bg || '#fbf4e2'; c.fillRect(0, 0, w, h); c.strokeStyle = fr || '#b8302c'; c.lineWidth = Math.min(w, h) * 0.035; var m = Math.min(w, h) * 0.05; c.strokeRect(m, m, w - 2 * m, h - 2 * m); }

    // ================= ちょうちん =================
    function chochin(B, x, y, z, s, c) {      // z = まん中の高さ
      var aka = c[1] < 0.2; B.g.add(gx('choch'), M(x, y, z, 0, 0.62 * s, 0.78 * s, 0.62 * s), aka ? [c[0] * 0.5, c[1] * 0.2, c[2] * 0.2] : c);
      B.s.add(A.geo('box'), M(x, y, z + 0.42 * s, 0, 0.34 * s, 0.07 * s, 0.34 * s), KURO); B.s.add(A.geo('box'), M(x, y, z - 0.42 * s, 0, 0.34 * s, 0.07 * s, 0.34 * s), KURO);
      if (c[1] < 0.2) bulb(x, y, z, [0.5, 0.05, 0.02], 0.4 * s, 6); else bulb(x, y, z, [0.95, 0.72, 0.42], 0.5 * s, 6);      // 赤は 赤く光る(白っぽい にじみを のせると ピンクに見えた)
    }
    function bChochin(it, B) {      // 柱つき 1つ(または 縦に いくつか)
      var x = it['位置'][0], y = it['位置'][1], z = gz(it), h = g(it, '高さ', 3), s = g(it, '大きさ', 1), n = g(it, '数', 1), a = ang(it), CC = cols(g(it, '色', ['#e8322c', '#fbf0dc']));
      beam(B.s, [x, y, z], [x, y, z + h + 0.5 * s], 0.12, C0.wood); var q = L(x, y, a, 0, 0.6 * s); beam(B.s, [x, y, z + h + 0.45 * s], [q[0], q[1], z + h + 0.45 * s], 0.07, C0.wood);
      for (var k = 0; k < n; k++) chochin(B, q[0], q[1], z + h - k * 0.95 * s, s, CC[(k + (it._n || 0)) % CC.length]);
      block({ x: x, y: y, r: 0.3, z: z });
    }
    function bRetsu(it, B) {      // 列: 線(点の列)にそって 柱を立て、ひもに ちょうちんを下げる
      var pts = it['線'], h = g(it, '高さ', 4), sp = g(it, '間かく', 1.6), s = g(it, '大きさ', 0.8), side = g(it, '横', [0]), pole = g(it, '柱', true), span = g(it, '柱の間かく', 9), CC = cols(g(it, '色', ['#e8322c', '#fbf0dc'])), skip = it['よける'] || [], n = 0;
      side.forEach(function (o) {
        for (var i = 1; i < pts.length; i++) {
          var a0 = pts[i - 1], b0 = pts[i], dx = b0[0] - a0[0], dy = b0[1] - a0[1], Ls = Math.hypot(dx, dy), m = Math.max(1, Math.round(Ls / span)), prev = null;
          for (var k = 0; k <= m; k++) {
            var x = a0[0] + dx * k / m + dy / Ls * o, y = a0[1] + dy * k / m - dx / Ls * o, z = it['地面'] !== undefined ? it['地面'] : hz(x, y), out = false;
            skip.forEach(function (q) { if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) out = true; });
            if (out) { prev = null; continue; }
            if (pole && (k || i === 1)) { beam(B.s, [x, y, z], [x, y, z + h + 0.1], 0.13, C0.wood); block({ x: x, y: y, r: 0.28, z: z }); }
            var p = [x, y, z + h];
            if (prev) { var cp = catPts(prev, p, 0.35, 6), Lp = Math.hypot(p[0] - prev[0], p[1] - prev[1]), nn = Math.max(1, Math.round(Lp / sp)); B.l.line(cp, KURO); for (var j = 0; j < nn; j++) { var t = (j + 0.5) / nn; chochin(B, prev[0] + (p[0] - prev[0]) * t, prev[1] + (p[1] - prev[1]) * t, prev[2] + (p[2] - prev[2]) * t - 0.35 * 4 * t * (1 - t) - 0.5 * s, s, CC[n++ % CC.length]); } }
            prev = p;
          }
        }
      });
    }
    function bRing(it, B) {       // 広場の輪: まん中の柱から 放射に ちょうちんのひも
      var c = it['中心'], z0 = hz(c[0], c[1]), top = g(it, '上の高さ', 9), R = g(it, '半径', 14), n = g(it, '本数', 8), lo = g(it, '下の高さ', 4), s = g(it, '大きさ', 0.9), CC = cols(g(it, '色', ['#e8322c', '#fbf0dc'])), k2 = 0;
      for (var k = 0; k < n; k++) {
        var a = k / n * TAU + g(it, '回す', 0) * D2R, x = c[0] + Math.cos(a) * R, y = c[1] + Math.sin(a) * R, z = hz(x, y), m = Math.max(3, Math.round(R / 1.9)), A0 = [c[0], c[1], z0 + top], B0 = [x, y, z + lo];
        B.l.line(catPts(A0, B0, 0.7, 8), KURO); beam(B.s, [x, y, z], [x, y, z + lo + 0.2], 0.13, C0.wood); block({ x: x, y: y, r: 0.28, z: z });
        for (var j = 1; j < m; j++) { var t = j / m; chochin(B, A0[0] + (B0[0] - A0[0]) * t, A0[1] + (B0[1] - A0[1]) * t, A0[2] + (B0[2] - A0[2]) * t - 0.7 * 4 * t * (1 - t) - 0.5 * s, s, CC[k2++ % CC.length]); }
      }
      if (g(it, 'まん中の柱', true)) { beam(B.s, [c[0], c[1], z0], [c[0], c[1], z0 + top + 0.4], 0.24, C0.wood); block({ x: c[0], y: c[1], r: 0.4, z: z0 }); }
    }
    function bYagura(it, B, EG) {      // 祭りの やぐら(四方に ちょうちんの段・紅白の幕・屋根)
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), s = g(it, '大きさ', 1), Mo = M(x, y, z, a, s), P = put(Mo, B), W = 2.6, Hh = g(it, '高さ', 9) / s, dan = g(it, '段', 4), CC = cols(g(it, '色', ['#e8322c', '#fbf0dc']));
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { P(null, 'cyl', q[0] * W, Hh / 2, q[1] * W, 0.24, Hh, 0.24, C0.wood); });
      P(null, 'box', 0, 2.5, 0, W * 2 + 0.7, 0.16, W * 2 + 0.7, WOODL);
      for (var sd = 0; sd < 4; sd++) {
        var th = sd * Math.PI / 2, R = Mo.clone().multiply(ML(0, 0, 0, 1, 1, 1, 0, th, 0)), Q = put(R, B);
        for (var k = 0; k < 13; k++) Q(k % 2 ? B.d : B.d, 'box', (k - 6) * (W * 2 + 0.5) / 13, 1.95, -W - 0.18, (W * 2 + 0.5) / 13, 0.95, 0.05, k % 2 ? RED : WHITE);
        Q(null, 'box', 0, 3.15, -W - 0.2, W * 2 + 0.6, 0.1, 0.1, C0.wood); Q(null, 'box', 0, 2.85, -W - 0.2, W * 2 + 0.6, 0.06, 0.06, C0.wood);
        for (var r = 0; r < dan; r++) { var hy = Hh - 0.6 - r * (Hh - 4) / dan; Q(null, 'box', 0, hy + 0.5, -W - 0.05, W * 2 + 0.6, 0.09, 0.09, C0.wood); for (k = 0; k < 5; k++) { var wp = wP(R, (k - 2) * (W * 2 / 5) * 1.02, hy, -W - 0.12); chochin(B, wp[0], wp[1], wp[2], 0.95 * s, CC[(k + r) % CC.length]); } }
      }
      P(null, 'cone', 0, Hh + 0.85, 0, W * 3.5, 1.7, W * 3.5, col('#5a2e22'), 0, Math.PI / 9); P(B.g, 'sph', 0, Hh + 1.85, 0, 0.5, 0.5, 0.5, GOLD); var tp = wP(Mo, 0, Hh + 1.85, 0); bulb(tp[0], tp[1], tp[2], [1, 0.85, 0.5], 1.1 * s, 4);
      if (it['文字']) [0, Math.PI].forEach(function (th2) { plate(EG, Mo.clone().multiply(ML(0, 0, 0, 1, 1, 1, 0, th2, 0)), 0, Hh + 0.02, -W - 0.36, W * 2, 1.05, function (c, w, h) { paper(c, w, h, '#fff6e0'); c.fillStyle = '#b8201c'; fitText(c, it['文字'], w / 2, h / 2, h * 0.62, w * 0.86); }, { k: 0.8 }); });
      block({ x: x, y: y, a: a, hw: (W + 0.35) * s, hd: (W + 0.35) * s, z: z });
    }

    // ================= 紅白幕 =================
    function bMaku(it, B) {
      var A0 = it['から'], B0 = it['まで'], top = g(it, '高さ', 2.4), h = g(it, '長さ', 1.5), dx = B0[0] - A0[0], dy = B0[1] - A0[1], Lm = Math.hypot(dx, dy), a = Math.atan2(-dy, dx), sw = 0.5, n = Math.max(2, Math.round(Lm / sw)), pole = g(it, '柱', true);
      for (var k = 0; k < n; k++) { var t = (k + 0.5) / n, x = A0[0] + dx * t, y = A0[1] + dy * t, z = (it['地面'] !== undefined ? it['地面'] : hz(x, y)) + top - h / 2; B.d.add(A.geo('box'), M(x + Math.sin(k * 1.9) * 0.03, y, z, a, Lm / n * 1.02, h, 0.05), k % 2 ? RED : WHITE); }
      var np = Math.max(1, Math.round(Lm / 5));
      if (pole) for (k = 0; k <= np; k++) { var px = A0[0] + dx * k / np, py = A0[1] + dy * k / np, pz = it['地面'] !== undefined ? it['地面'] : hz(px, py); beam(B.s, [px, py, pz], [px, py, pz + top + 0.15], 0.1, C0.wood); }
      var za = (it['地面'] !== undefined ? it['地面'] : hz(A0[0], A0[1])) + top + 0.05, zb = (it['地面'] !== undefined ? it['地面'] : hz(B0[0], B0[1])) + top + 0.05; beam(B.s, [A0[0], A0[1], za], [B0[0], B0[1], zb], 0.07, GOLD);
      if (g(it, '通れない', true)) block({ x: (A0[0] + B0[0]) / 2, y: (A0[1] + B0[1]) / 2, a: a, hw: Lm / 2, hd: 0.25, z: hz(A0[0], A0[1]) });
    }

    // ================= 看板・お正月まで =================
    function bKanban(it, B, EG) {
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), w = g(it, '幅', 1.1), h = g(it, 'たけ', 2.4), up = g(it, '下', 0.6), t = String(it['文字']).split('\n'), ta = g(it, '縦書き', h > w), Mo = M(x, y, z, a, 1), P = put(Mo, B), bg = g(it, '地の色', '#fbf4e2'), ink = g(it, '字の色', INK);
      [-1, 1].forEach(function (sd) { P(null, 'box', sd * (w / 2 + 0.06), (up + h) / 2 + 0.05, 0, 0.12, up + h + 0.1, 0.14, C0.wood); }); P(null, 'box', 0, up + h + 0.12, 0, w + 0.55, 0.12, 0.34, col('#5a2e22')); P(null, 'box', 0, up + h / 2, 0, w, h, 0.06, WOODL);
      function d(c, W, H2) { paper(c, W, H2, bg, g(it, '枠の色', '#b8302c')); c.fillStyle = ink; if (ta) t.forEach(function (q, i) { tate(c, q, W * (t.length - i) / (t.length + 1), H2 * 0.09, H2 * 0.91, W / (t.length + 0.6) * 0.86); }); else t.forEach(function (q, i) { fitText(c, q, W / 2, H2 * (i + 0.6) / (t.length + 0.2), H2 / (t.length + 0.3) * 0.72, W * 0.84); }); }
      plate(EG, Mo, 0, up + h / 2, -0.045, w, h, d, { pw: ta ? 256 : 512, k: 0.7 }); plate(EG, Mo.clone().multiply(ML(0, 0, 0, 1, 1, 1, 0, Math.PI, 0)), 0, up + h / 2, -0.045, w, h, d, { pw: ta ? 256 : 512, k: 0.7 });
      block({ x: x, y: y, a: a, hw: w / 2 + 0.15, hd: 0.25, z: z });
    }
    function nokori() { var now = Date.now(), j = new Date(now + 9 * 3600e3), t = Date.UTC(j.getUTCFullYear() + 1, 0, 1) - 9 * 3600e3 - now; return { ms: t, d: Math.ceil(t / 86400e3), y: j.getUTCFullYear() + 1 }; }
    function p2(n) { return (n < 10 ? '0' : '') + n; }
    function bMade(it, B, EG) {       // お正月まで あと ○日(大晦日は 時・分・秒)
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), s = g(it, '大きさ', 1), Mo = M(x, y, z, a, s), P = put(Mo, B), W = 4.2, Hh = 2.5, up = 1.3, last = '';
      [-1, 1].forEach(function (sd) { P(null, 'box', sd * (W / 2 + 0.12), (up + Hh) / 2 + 0.1, 0, 0.22, up + Hh + 0.2, 0.24, C0.wood); var q = wP(Mo, sd * (W / 2 + 0.6), up + Hh - 0.35, 0); chochin(B, q[0], q[1], q[2], 0.95 * s, RED); q = wP(Mo, sd * (W / 2 + 0.6), up + Hh - 1.35, 0); chochin(B, q[0], q[1], q[2], 0.95 * s, WHITE); P(null, 'box', sd * (W / 2 + 0.4), up + Hh + 0.08, 0, 0.7, 0.08, 0.08, C0.wood); });
      P(null, 'box', 0, up + Hh + 0.26, 0, W + 1.0, 0.16, 0.6, col('#5a2e22')); P(null, 'box', 0, up + Hh / 2, 0, W, Hh, 0.12, WOODL);
      function d(c, w, h) {
        var n = nokori(), big = n.ms > 86400e3 ? 'あと ' + n.d + ' 日' : (n.ms > 0 && n.ms < 86400e3 ? p2(Math.floor(n.ms / 3600e3)) + ':' + p2(Math.floor(n.ms / 60e3) % 60) + ':' + p2(Math.floor(n.ms / 1000) % 60) : '');
        paper(c, w, h, '#fff7e4', '#b8201c'); c.fillStyle = INK; fitText(c, n.ms > 86400e3 ? 'お正月まで' : n.y + '年まで あと', w / 2, h * 0.25, h * 0.2, w * 0.8); c.fillStyle = '#c4201c'; fitText(c, big, w / 2, h * 0.56, h * 0.38, w * 0.86); c.fillStyle = INK; fitText(c, 'よいお年を', w / 2, h * 0.85, h * 0.12, w * 0.8); return big;
      }
      var pl = [plate(EG, Mo, 0, up + Hh / 2, -0.07, W, Hh, d, { pw: 512, k: 0.8 }), plate(EG, Mo.clone().multiply(ML(0, 0, 0, 1, 1, 1, 0, Math.PI, 0)), 0, up + Hh / 2, -0.07, W, Hh, d, { pw: 512, k: 0.8 })], acc = 0;
      A.tick(function (dt) { acc += dt; if (acc < 0.5) return; acc = 0; var n = nokori(), k = n.ms > 86400e3 ? 'd' + n.d : 's' + Math.floor(n.ms / 1000); if (k === last) return; var p = H.getPos ? H.getPos() : null; if (last && p && Math.hypot(p.x - x, p.y - y) > 140) return; last = k; pl.forEach(function (q) { q.redraw(d); }); });
      block({ x: x, y: y, a: a, hw: (W / 2 + 0.3) * s, hd: 0.35 * s, z: z });
    }

    // ================= 和の屋台(のれん・ちょうちん・カウンター) =================
    var YA = [['甘酒', '#8a2a2a'], ['年越しそば', '#2c3f6a'], ['焼きいも', '#7a3a1c'], ['おしるこ', '#6a2440'], ['みかん', '#b8601c'], ['たこ焼き', '#a8241c'], ['おでん', '#2a4a3a'], ['お茶', '#2f5a34']], YN = 0;
    function bYatai(it, B, EG) {
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), Mo = M(x, y, z, a, 1), P = put(Mo, B), W = g(it, '幅', 3.6), D = 2.6, L0 = it['品'] ? it['品'].map(function (q) { return typeof q === 'string' ? [q, '#8a2a2a'] : q; }) : YA, sh = L0[(it._n === undefined ? YN++ : it._n) % L0.length], cl = col(sh[1]);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { P(null, 'box', q[0] * (W / 2 - 0.06), 1.3, q[1] * (D / 2 - 0.06), 0.12, 2.6, 0.12, C0.wood); });
      P(null, 'box', 0, 0.06, 0, W + 0.1, 0.12, D + 0.1, C0.wood); P(null, 'box', 0, 1.25, D / 2 - 0.05, W - 0.1, 2.4, 0.06, WOODL); P(B.g, 'box', 0, 1.7, D / 2 - 0.1, W - 0.4, 1.2, 0.02, col('#ffcf8a'));
      P(null, 'box', 0, 0.55, -D / 2 + 0.22, W - 0.1, 0.96, 0.34, cl); P(null, 'box', 0, 1.07, -D / 2 + 0.2, W + 0.05, 0.08, 0.6, WOODL);
      // 屋根(紅白の布)
      var n = 9, th = 0.36, hl = D / 2 / Math.cos(th) + 0.35; for (var k = 0; k < n; k++) [-1, 1].forEach(function (sd) { P(null, 'box', (k - (n - 1) / 2) * (W + 0.5) / n, 2.98 - Math.sin(th) * hl / 2, sd * Math.cos(th) * hl / 2, (W + 0.5) / n, 0.05, hl, k % 2 ? WHITE : cl, sd * th); });
      // 台の上の品(湯気の出る鍋・どんぶり・かご)
      P(null, 'cyl16', -W * 0.27, 1.27, -D / 2 + 0.22, 0.62, 0.32, 0.5, KURO); P(B.g, 'cyl16', -W * 0.27, 1.44, -D / 2 + 0.22, 0.54, 0.02, 0.42, cl);
      for (k = 0; k < 3; k++) { P(null, 'cone', W * (0.02 + k * 0.16), 1.2, -D / 2 + 0.2, 0.32, 0.22, 0.32, k % 2 ? RED : WHITE, Math.PI); P(null, 'orn', W * (0.02 + k * 0.16), 1.3, -D / 2 + 0.2, 0.22, 0.1, 0.22, sh[0] === 'みかん' ? col('#f2901c') : col('#e8c890')); }
      // のれん
      pool(x, y, z, W * 1.3, [0.75, 0.42, 0.18]);
      plateSame(sh[0] + sh[1] + W, Mo, 0, 2.28, -D / 2 - 0.03, W - 0.2, 0.72, function (c, w, h) { c.fillStyle = sh[1]; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.25)'; for (var i = 1; i < 5; i++) c.fillRect(w * i / 5 - 2, h * 0.25, 4, h); c.fillStyle = '#fff6e2'; fitText(c, sh[0], w / 2, h * 0.54, h * 0.72, w * 0.82); }, { pw: 384, k: 0.6 });
      plateSame(sh[0] + sh[1] + W, Mo.clone().multiply(ML(0, 0, 0, 1, 1, 1, 0, Math.PI, 0)), 0, 2.28, D / 2 - 0.0, W - 0.2, 0.72, function (c, w, h) { c.fillStyle = sh[1]; c.fillRect(0, 0, w, h); c.fillStyle = 'rgba(0,0,0,0.25)'; for (var i = 1; i < 5; i++) c.fillRect(w * i / 5 - 2, h * 0.25, 4, h); c.fillStyle = '#fff6e2'; fitText(c, sh[0], w / 2, h * 0.54, h * 0.72, w * 0.82); }, { pw: 384, k: 0.6 });   // 裏からも 字が 正しく読めるように
      [-1, 1].forEach(function (sd) { var q = wP(Mo, sd * (W / 2 + 0.05), 2.1, -D / 2 - 0.25); chochin(B, q[0], q[1], q[2], 0.75, sd < 0 ? RED : WHITE); });
      strand([wP(Mo, -W / 2 - 0.2, 2.62, -D / 2 - 0.3), wP(Mo, W / 2 + 0.2, 2.62, -D / 2 - 0.3)], 0.3, [1, 0.82, 0.5], 0.11, 0);
      block({ x: x, y: y, a: a, hw: W / 2 + 0.3, hd: D / 2 + 0.25, z: z });
    }
    function bMochi(it, B) {      // 臼と杵(もちは 臼の中と、台の上のせいろだけ)
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), Mo = M(x, y, z, a, g(it, '大きさ', 1)), P = put(Mo, B);
      P(null, 'box', 0, 0.05, 0, 3.4, 0.1, 2.6, col('#a8b07a')); P(null, 'usu', -0.5, 0.1, 0, 1.0, 0.8, 1.0, C0.wood2); P(null, 'mochi', -0.5, 0.66, 0, 0.62, 0.36, 0.62, WHITE);
      P(null, 'cyl', -0.42, 1.12, 0, 0.24, 0.62, 0.24, WOODL, 0, 0, 0.12); var p0 = wP(Mo, -0.4, 1.3, 0), p1 = wP(Mo, 0.95, 1.05, 0.1); beam(B.s, p0, p1, 0.08, C0.wood);
      P(null, 'box', 0.95, 0.36, 0.75, 1.2, 0.06, 0.7, WOODL); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { P(null, 'box', 0.95 + q[0] * 0.52, 0.18, 0.75 + q[1] * 0.28, 0.07, 0.36, 0.07, C0.wood); });
      P(null, 'box', 0.75, 0.52, 0.75, 0.56, 0.26, 0.5, C0.wood2); for (var k = 0; k < 4; k++) P(null, 'mochi', 1.28 + (k % 2) * 0.18, 0.39, 0.62 + Math.floor(k / 2) * 0.24, 0.17, 0.17, 0.17, WHITE);
      block({ x: x, y: y, a: a, hw: 1.6, hd: 1.2, z: z });
    }
    function bKane(it, B, EG) {      // 除夜の鐘(鐘つき堂)
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), Mo = M(x, y, z, a, g(it, '大きさ', 1)), P = put(Mo, B), W = 2.1;
      P(null, 'box', 0, 0.35, 0, W * 2 + 1.4, 0.7, W * 2 + 1.4, col('#a8a298')); [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { P(null, 'cyl', q[0] * W, 2.3, q[1] * W, 0.34, 3.3, 0.34, C0.wood); });
      [-1, 1].forEach(function (q) { P(null, 'box', 0, 3.75, q * W, W * 2 + 0.8, 0.28, 0.24, C0.wood); P(null, 'box', q * W, 3.75, 0, 0.24, 0.28, W * 2 + 0.8, C0.wood); }); P(null, 'box', 0, 3.8, 0, 0.3, 0.3, W * 2, C0.wood);
      for (var k = 0; k < 3; k++) P(null, 'cone', 0, 4.15 + k * 0.62, 0, (W * 4.1) * (1 - k * 0.26), 0.95, (W * 4.1) * (1 - k * 0.26), k ? col('#4a4f55') : col('#3f444a'), 0, Math.PI / 9);
      P(null, 'kane', 0, 1.75, 0, 1.5, 1.85, 1.5, col('#5d6a4e')); P(null, 'torus', 0, 3.68, 0, 0.3, 0.3, 0.3, KURO); [0.32, 0.9].forEach(function (h) { P(null, 'cyl16', 0, 1.75 + h, 0, 1.38 - h * 0.12, 0.05, 1.38 - h * 0.12, col('#7a8a62')); });
      var s0 = wP(Mo, 1.0, 2.35, 0), s1 = wP(Mo, 2.9, 2.35, 0); beam(B.s, s0, s1, 0.26, WOODL); [1.3, 2.5].forEach(function (u) { B.l.line([wP(Mo, u, 2.35, 0), wP(Mo, u, 3.7, 0)], STRAW); });
      [-1, 1].forEach(function (sd) { var q = wP(Mo, sd * (W + 0.1), 3.25, -W - 0.55); chochin(B, q[0], q[1], q[2], 0.95, sd < 0 ? RED : WHITE); });
      strand([wP(Mo, -W - 1.1, 4.0, -W - 1.1), wP(Mo, W + 1.1, 4.0, -W - 1.1), wP(Mo, W + 1.1, 4.0, W + 1.1), wP(Mo, -W - 1.1, 4.0, W + 1.1), wP(Mo, -W - 1.1, 4.0, -W - 1.1)], 0.42, [1, 0.8, 0.45], 0.13, 0);
      block({ x: x, y: y, a: a, hw: W + 0.8, hd: W + 0.8, z: z });
    }
    function bKagari(it, B) {      // かがり火(鉄のかご・炎は 光の粒)
      var x = it['位置'][0], y = it['位置'][1], z = gz(it), h = g(it, '高さ', 1.5), k, a;
      for (k = 0; k < 3; k++) { a = k / 3 * TAU; beam(B.s, [x + Math.cos(a) * 0.5, y + Math.sin(a) * 0.5, z], [x - Math.cos(a) * 0.12, y - Math.sin(a) * 0.12, z + h], 0.07, KURO); }
      for (k = 0; k < 7; k++) { a = k / 7 * TAU; beam(B.s, [x + Math.cos(a) * 0.2, y + Math.sin(a) * 0.2, z + h], [x + Math.cos(a) * 0.42, y + Math.sin(a) * 0.42, z + h + 0.55], 0.045, KURO); }
      B.g.add(A.geo('orn'), M(x, y, z + h + 0.35, 0, 0.6, 0.5, 0.6), col('#ff7a1c')); B.g.add(A.geo('cone'), M(x, y, z + h + 0.85, 0.5, 0.42, 0.8, 0.42), col('#ffb03a'));
      for (k = 0; k < 9; k++) bulb(x + (rr() - 0.5) * 0.35, y + (rr() - 0.5) * 0.35, z + h + 0.4 + k * 0.1, [1, 0.62 + rr() * 0.25, 0.22], 0.75 - k * 0.05, 6);
      for (k = 0; k < 22; k++) bulb(x + (rr() - 0.5) * 0.5, y + (rr() - 0.5) * 0.5, z + h + 0.5, [1, 0.6, 0.25], 0.09, 7, 2 + rr() * 2.5, 0.5, 0);
      block({ x: x, y: y, r: 0.6, z: z });
    }

    // ================= 光の木(葉のない木に 灯り)・餅花 =================
    function bKi(it, B) {
      var x = it['位置'][0], y = it['位置'][1], z = gz(it), Ht = g(it, '高さ', 9), hana = g(it, '餅花', false), CC = cols(g(it, '電球の色', hana ? ['#ff8a92', '#fff4e6'] : ['#ffd27a', '#fff3d6'])), BK = col('#5a4334'), nb = g(it, '枝の数', 11), seed = (it._n || 0) * 1.7 + x * 0.13, bs = g(it, '電球の大きさ', 0.21) * Math.sqrt(Ht / 9), MC = [col('#f07a88'), WHITE], cnt = 0;
      var top = [x + Math.sin(seed) * 0.25, y + Math.cos(seed) * 0.25, z + Ht * 0.5]; beam(B.s, [x, y, z], top, 0.045 * Ht, BK);
      strand([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].map(function (k) { var t = k / 16, a = t * TAU * 3; return [x + (top[0] - x) * t + Math.cos(a) * 0.036 * Ht, y + (top[1] - y) * t + Math.sin(a) * 0.036 * Ht, z + 0.4 + (Ht * 0.5 - 0.4) * t]; }), 0.4, null, bs, 1, A.cycle(CC));
      for (var k = 0; k < nb; k++) {
        var a = k / nb * TAU + seed, up = 0.42 + 0.5 * ((k * 7) % nb) / nb, R = Ht * (0.24 + 0.1 * Math.sin(k * 2.3 + seed)), h0 = z + Ht * (0.3 + 0.2 * ((k * 5) % nb) / nb), p0 = [x + (top[0] - x) * 0.8, y + (top[1] - y) * 0.8, h0], p1 = [x + Math.cos(a) * R * 0.6, y + Math.sin(a) * R * 0.6, z + Ht * (up + 0.04)];
        beam(B.s, p0, p1, 0.02 * Ht, BK);
        for (var j = -1; j <= 1; j++) {
          var a2 = a + j * 0.42, p2b = [x + Math.cos(a2) * R * 1.08, y + Math.sin(a2) * R * 1.08, z + Ht * (up + 0.2 - Math.abs(j) * 0.05)]; beam(B.s, p1, p2b, 0.01 * Ht, BK);
          var tip = hana ? [x + Math.cos(a2) * R * 1.45, y + Math.sin(a2) * R * 1.45, p2b[2] - Ht * 0.2] : [x + Math.cos(a2 + 0.12) * R * 1.4, y + Math.sin(a2 + 0.12) * R * 1.4, p2b[2] + Ht * 0.1];
          var pts = hana ? catPts(p2b, tip, -Ht * 0.045, 5) : [p2b, tip]; if (hana) { for (var q = 1; q < pts.length; q++) beam(B.s, pts[q - 1], pts[q], 0.035, BK); } else beam(B.s, p2b, tip, 0.006 * Ht, BK);
          strand([p0, p1, p2b].concat(pts), hana ? 0.36 : 0.27, null, bs, 0, A.cycle(CC));
          if (!hana && j) { var tw = [p2b[0] + Math.cos(a2 + j * 0.9) * R * 0.34, p2b[1] + Math.sin(a2 + j * 0.9) * R * 0.34, p2b[2] + Ht * 0.07]; beam(B.s, p2b, tw, 0.005 * Ht, BK); strand([p2b, tw], 0.24, null, bs, 0, A.cycle(CC)); }   // 小枝
          if (hana) for (q = 1; q < pts.length; q++) { B.d.add(A.geo('orn'), M(pts[q][0], pts[q][1], pts[q][2] - 0.04, 0, 0.24), MC[(q + j + k) % 2 ? 0 : 1]); cnt++; }
        }
      }
      bulb(x, y, z + Ht * 0.68, hana ? [0.5, 0.2, 0.18] : [0.5, 0.33, 0.14], Ht * 0.26, 6); pool(x, y, z, Ht * 0.62, hana ? [0.85, 0.5, 0.27] : [0.85, 0.52, 0.22]);      // 木ぜんたいを包む やわらかい あかり
      block({ x: x, y: y, r: Math.max(0.5, Ht * 0.05), z: z });
    }

    // ================= ここから お正月だけ =================
    function bKado(it, B) {       // 門松(1つ、または 「あいだ」を書くと 左右に1つずつ)
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), s = g(it, '大きさ', 1), gap = g(it, 'あいだ', 0);
      (gap ? [-1, 1] : [0]).forEach(function (sd) {
        var q = L(x, y, a, sd * gap / 2, 0), z = it['地面'] !== undefined ? it['地面'] : hz(q[0], q[1]), Mo = M(q[0], q[1], z, a, s), P = put(Mo, B);
        P(null, 'cyl16', 0, 0.4, 0, 1.12, 0.8, 1.12, STRAW); [0.16, 0.42, 0.68].forEach(function (h) { P(null, 'cyl16', 0, h, 0, 1.18, 0.07, 1.18, col('#8a6a34')); });
        [[0, 1.55, 0.04], [-0.2, 1.3, -0.12], [0.2, 1.1, -0.12]].forEach(function (t, i) { P(B.d, 'take', t[0], 0.6 + t[1] / 2, t[2], 0.3, t[1], 0.3, i ? BAM2 : BAM, 0, 0, 0); [0.42, 0.78].forEach(function (f) { P(null, 'cyl', t[0], 0.6 + t[1] * f, t[2], 0.32, 0.035, 0.32, col('#4f7a34')); }); });
        for (var k = 0; k < 11; k++) { var b = k / 11 * TAU, r = 0.4; P(null, 'cone', Math.cos(b) * r, 1.0 + (k % 3) * 0.12, Math.sin(b) * r, 0.24, 0.72, 0.24, k % 2 ? PINE : col('#2c6e3e'), Math.sin(b) * 0.5, 0, -Math.cos(b) * 0.5); }
        for (k = 0; k < 6; k++) P(B.d, 'orn', -0.3 + k * 0.12, 0.9 + (k % 2) * 0.1, -0.5, 0.11, 0.11, 0.11, RED);
        P(B.d, 'box', -0.17, 0.62, -0.6, 0.3, 0.2, 0.05, RED, 0, 0, 0.35); P(B.d, 'box', 0.17, 0.62, -0.6, 0.3, 0.2, 0.05, WHITE, 0, 0, -0.35); P(B.d, 'orn', 0, 0.62, -0.62, 0.14, 0.14, 0.1, GOLD);
        strand([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map(function (i) { var t = i / 12 * TAU; return wP(Mo, Math.cos(t) * 0.62, 0.86, Math.sin(t) * 0.62); }), 0.3 * s, [1, 0.82, 0.45], 0.11 * Math.sqrt(s), 0);
        block({ x: q[0], y: q[1], r: 0.66 * s, z: z });
      });
    }
    function bKagami(it, B) {      // 鏡餅(台の上)
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), s = g(it, '大きさ', 1), Mo = M(x, y, z, a, s), P = put(Mo, B);
      P(null, 'box', 0, 0.42, 0, 1.0, 0.84, 1.0, WOODL); P(null, 'cyl', 0, 0.45, -0.51, 0.34, 0.02, 0.34, C0.wood, Math.PI / 2); P(null, 'box', 0, 0.9, 0, 1.5, 0.12, 1.5, col('#dcb984')); P(null, 'box', 0, 0.98, 0, 1.32, 0.03, 1.32, WHITE); P(B.d, 'box', 0, 0.86, -0.77, 0.72, 0.3, 0.02, RED);
      P(B.d, 'mochi', 0, 1.0, 0, 1.26, 0.95, 1.26, WHITE); P(B.d, 'mochi', 0, 1.42, 0, 0.92, 0.86, 0.92, WHITE); P(B.d, 'sph', 0, 2.0, 0, 0.4, 0.36, 0.4, col('#f08a1c')); P(null, 'cone', 0.12, 2.24, 0, 0.14, 0.32, 0.05, PINE, 0, 0, -0.9); P(null, 'cone', -0.1, 2.24, 0, 0.12, 0.28, 0.05, PINE, 0, 0, 0.9);
      block({ x: x, y: y, a: a, hw: 0.8 * s, hd: 0.8 * s, z: z });
    }
    function shide(P, B, u, h, s) { [0, 1, 2].forEach(function (k) { P(B.d, 'box', u + (k % 2 ? 0.07 : -0.07) * s, h - (0.14 + k * 0.2) * s, -0.02, 0.2 * s, 0.24 * s, 0.02, WHITE, 0, 0, 0.12); }); }
    function bShime(it, B) {      // 大しめ縄(から→まで。高さ つき)
      var A0 = it['から'], B0 = it['まで'], h = g(it, '高さ', 4), th = g(it, '太さ', 0.5), sag = g(it, 'たるみ', 0.5), dx = B0[0] - A0[0], dy = B0[1] - A0[1], Lm = Math.hypot(dx, dy), a = Math.atan2(-dy, dx), z0 = it['地面'] !== undefined ? it['地面'] : hz(A0[0], A0[1]), z1 = it['地面'] !== undefined ? it['地面'] : hz(B0[0], B0[1]), n = Math.max(12, Math.round(Lm / (th * 0.8))), prev = [null, null];
      for (var k = 0; k <= n; k++) for (var st = 0; st < 2; st++) {
        var t = k / n, w = th * (0.35 + 0.65 * Math.sin(t * Math.PI)), ph = k * 0.95 + st * Math.PI, zc = z0 + (z1 - z0) * t + h - sag * 4 * t * (1 - t), p = [A0[0] + dx * t - dy / Lm * Math.cos(ph) * w * 0.3, A0[1] + dy * t + dx / Lm * Math.cos(ph) * w * 0.3, zc + Math.sin(ph) * w * 0.3];
        if (prev[st]) beam(B.s, prev[st], p, w * 0.75, st ? STRAW : col('#c9a252')); prev[st] = p;
      }
      var m = Math.max(2, Math.round(Lm / 1.7)), Mo, P; for (k = 1; k < m; k++) { t = k / m; Mo = M(A0[0] + dx * t, A0[1] + dy * t, z0 + (z1 - z0) * t + h - sag * 4 * t * (1 - t) - th * 0.35, a, 1); P = put(Mo, B); if (k % 2) shide(P, B, 0, 0, Math.min(1.5, th * 2)); else P(null, 'cone', 0, -0.35 * th * 2, 0, 0.26 * th * 2, 0.75 * th * 2, 0.26 * th * 2, STRAW); }
      if (g(it, '柱', false)) [[A0, z0], [B0, z1]].forEach(function (q) { beam(B.s, [q[0][0], q[0][1], q[1]], [q[0][0], q[0][1], q[1] + h + 0.5], 0.3, C0.wood); block({ x: q[0][0], y: q[0][1], r: 0.35, z: q[1] }); });
      strand(catPts([A0[0], A0[1], z0 + h + th * 0.5], [B0[0], B0[1], z1 + h + th * 0.5], sag, 10), 0.4, [1, 0.84, 0.5], 0.13, 0);
    }
    function bKazari(it, B) {      // しめ飾り(輪)。「柱」で 立て札のように 立てる
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), s = g(it, '大きさ', 1), h = g(it, '高さ', 2.6), Mo = M(x, y, z + h, a, s), P = put(Mo, B);
      P(null, 'torus', 0, 0, 0, 0.9, 0.9, 0.9, STRAW); [-1, 0, 1].forEach(function (k) { P(null, 'cone', k * 0.2, -0.75, 0, 0.2, 0.85, 0.14, STRAW, 0, 0, k * 0.22); }); P(B.d, 'sph', 0, 0.34, -0.14, 0.26, 0.24, 0.24, col('#f08a1c')); P(B.d, 'box', -0.2, 0.05, -0.1, 0.3, 0.16, 0.04, RED, 0, 0, 0.4); P(B.d, 'box', 0.2, 0.05, -0.1, 0.3, 0.16, 0.04, WHITE, 0, 0, -0.4);
      [-1, 1].forEach(function (k) { P(null, 'cone', k * 0.28, 0.42, -0.05, 0.12, 0.5, 0.08, PINE, 0, 0, -k * 0.9); });
      if (g(it, '柱', false)) { beam(B.s, [x, y, z], [x, y, z + h + 0.6 * s], 0.13, C0.wood); block({ x: x, y: y, r: 0.3, z: z }); }
    }
    function bTako(it, B, EG) {      // 空の凧(風に ゆれる)
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), h = g(it, '高さ', 18), s = g(it, '大きさ', 2.6), z = hz(x, y), t = rr() * 9, w = String(g(it, '文字', '寿')), CC = [['#d8242c', '#fff6e0'], ['#1f4f9a', '#fff6e0'], ['#fff6e0', '#c4201c'], ['#e6a020', '#3a1c10']][g(it, '色の番号', 0) % 4], G = new THREE.Group(), Mi = new THREE.Matrix4();
      plate(G, Mi, 0, 0, 0, s, s * 1.28, function (c, W, H2) { c.fillStyle = CC[0]; c.fillRect(0, 0, W, H2); c.strokeStyle = CC[1]; c.lineWidth = W * 0.05; c.strokeRect(W * 0.06, W * 0.06, W * 0.88, H2 - W * 0.12); c.fillStyle = CC[1]; if (w.length > 1) tate(c, w, W / 2, H2 * 0.08, H2 * 0.92, W * 0.62); else fitText(c, w, W / 2, H2 * 0.52, W * 0.74, W * 0.84); }, { pw: 256, both: true, k: 0.75 });
      var tm = new THREE.MeshLambertMaterial({ color: new THREE.Color('#fff6e0'), side: THREE.DoubleSide, emissive: new THREE.Color('#fff0d0'), emissiveIntensity: 0 }); A.glow(tm, 0.45);
      [-1, 1].forEach(function (sd) { var m = new THREE.Mesh(new THREE.PlaneGeometry(0.22 * s / 2.6, s * 1.5), tm); m.position.set(sd * s * 0.32, -s * 1.36, 0); m.rotation.z = sd * 0.1; G.add(m); });
      G.position.set(x, z + h, -y); G.rotation.order = 'YXZ'; G.rotation.y = -a; G.rotation.x = -0.35; EG.add(G);
      var q = L(x, y, a, g(it, '糸の横', 3), -h * 0.75); B.l.line(catPts([q[0], q[1], hz(q[0], q[1]) + 1], [x, y, z + h], 1.2, 8), WHITE);
      A.tick(function (dt) { t += dt; G.position.x = x + Math.sin(t * 0.7) * 0.7; G.position.y = z + h + Math.sin(t * 1.1) * 0.6; G.rotation.z = Math.sin(t * 0.9) * 0.13; G.rotation.x = -0.35 + Math.sin(t * 1.3) * 0.07; });
    }
    function bHago(it, B) {      // 羽子板(大きな立て飾り。絵は 花と 市松の形だけ)
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), s = g(it, '大きさ', 2), Mo = M(x, y, z + 0.35, a, s), P = put(Mo, B), F = [RED, WHITE, GOLD, col('#f08aa0'), col('#7a4ab0')], c1 = col(g(it, '色', '#d8242c'));
      put(M(x, y, z, a, 1), B)(null, 'box', 0, 0.2, 0, 0.7 * s, 0.4, 0.4 * s, KURO);
      P(null, 'hago', 0, 0, 0, 1, 1, 1, col('#e8c890')); P(B.d, 'box', 0, 0.93, -0.05, 0.6, 0.8, 0.03, c1);
      [[-0.14, 1.1, 0.24, 1], [0.13, 0.9, 0.28, 3], [-0.12, 0.72, 0.2, 2]].forEach(function (f) { for (var k = 0; k < 5; k++) { var b = k / 5 * TAU; P(B.d, 'orn', f[0] + Math.cos(b) * f[2] * 0.36, f[1] + Math.sin(b) * f[2] * 0.36, -0.08, f[2] * 0.5, f[2] * 0.5, 0.05, F[f[3]]); } P(B.d, 'orn', f[0], f[1], -0.1, f[2] * 0.3, f[2] * 0.3, 0.05, GOLD); });
      P(null, 'cyl', 0, 0.2, 0, 0.28, 0.1, 0.12, RED); block({ x: x, y: y, a: a, hw: 0.4 * s, hd: 0.3 * s, z: z });
    }
    function bDaruma(it, B) {
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), s = g(it, '大きさ', 1.6), Mo = M(x, y, z, a, s), P = put(Mo, B), c = col(g(it, '色', '#d8242c'));
      P(null, 'box', 0, 0.06, 0, 1.2, 0.12, 1.0, KURO); P(B.d, 'sph', 0, 0.56, 0, 1.0, 0.94, 0.9, c); P(B.d, 'sph', 0, 0.7, -0.24, 0.64, 0.44, 0.5, col('#fbf0da'));
      [-1, 1].forEach(function (k) { P(null, 'orn', k * 0.13, 0.75, -0.46, 0.13, 0.15, 0.08, WHITE); P(null, 'orn', k * 0.13, 0.75, -0.5, 0.07, 0.08, 0.05, KURO); P(null, 'box', k * 0.15, 0.87, -0.42, 0.18, 0.05, 0.05, KURO, 0, 0, -k * 0.35); P(null, 'box', k * 0.17, 0.6, -0.44, 0.15, 0.04, 0.05, KURO, 0, 0, k * 0.4); P(B.d, 'box', k * 0.3, 0.3, -0.36, 0.07, 0.36, 0.05, GOLD, 0, 0, k * 0.4); });
      P(null, 'box', 0, 0.56, -0.48, 0.1, 0.03, 0.03, RED); P(B.d, 'orn', 0, 0.3, -0.44, 0.24, 0.24, 0.08, GOLD); block({ x: x, y: y, r: 0.6 * s, z: z });
    }
    function bHitsuji(it, B) {      // 2027年の えと
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), s = g(it, '大きさ', 1), Mo = M(x, y, z, a, s), P = put(Mo, B), W2 = col('#fbf7ee'), F = col('#e9cfae');
      for (var k = 0; k < 16; k++) { var b = k * 2.4, v = 1 - 2 * (k + 0.5) / 16, r = Math.sqrt(1 - v * v); P(B.d, 'orn', Math.cos(b) * r * 0.4, 0.86 + v * 0.34, 0.1 + Math.sin(b) * r * 0.55, 0.52, 0.5, 0.52, W2); }
      P(B.d, 'sph', 0, 0.86, 0.1, 0.95, 0.85, 1.25, W2); [[-0.26, -0.28], [0.26, -0.28], [-0.26, 0.45], [0.26, 0.45]].forEach(function (q) { P(null, 'cyl', q[0], 0.25, q[1], 0.17, 0.5, 0.17, F); });
      P(null, 'sph', 0, 1.18, -0.66, 0.46, 0.5, 0.46, F); [0, 1, 2, 3, 4].forEach(function (q) { P(B.d, 'orn', (q - 2) * 0.12, 1.42 + (q % 2) * 0.06, -0.62, 0.24, 0.22, 0.26, W2); });
      [-1, 1].forEach(function (q) { P(null, 'sph', q * 0.3, 1.16, -0.6, 0.24, 0.12, 0.12, F, 0, 0, -q * 0.4); P(null, 'orn', q * 0.1, 1.22, -0.88, 0.07, 0.09, 0.05, KURO); P(null, 'orn', q * 0.15, 1.12, -0.86, 0.08, 0.05, 0.04, col('#f0a0a0')); P(null, 'torus', q * 0.27, 1.34, -0.58, 0.26, 0.26, 0.26, GOLD, 0, Math.PI / 2, 0); });
      P(null, 'cyl16', 0, 0.98, -0.52, 0.5, 0.08, 0.5, RED, 0.5); P(B.g, 'orn', 0, 0.9, -0.8, 0.13, 0.13, 0.13, GOLD); block({ x: x, y: y, r: 0.75 * s, z: z });
    }
    function bHinode(it, B) {      // 初日の出(光の彫刻: 山なみ・日・光のすじ)
      var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), s = g(it, '大きさ', 1), RC = [1, 0.22, 0.12], GC = [1, 0.8, 0.4], BC = [0.45, 0.7, 1], up = g(it, '下', 1.2), k, i;
      function at(u, h) { var q = L(x, y, a, -u * s, 0); return [q[0], q[1], z + up + h * s]; }
      for (var r = 0.35; r <= 3.01; r += 0.35) { var ar = []; for (k = 0; k <= 24; k++) { var t = k / 24 * Math.PI; ar.push(at(Math.cos(t) * r, 1.6 + Math.sin(t) * r)); } strand(ar, 0.3, r > 2.8 ? GC : RC, 0.17 * s, 0); }
      for (k = 0; k <= 12; k++) { t = k / 12 * Math.PI; var ln = k % 2 ? 4.7 : 5.8; strand([at(Math.cos(t) * 3.5, 1.6 + Math.sin(t) * 3.5), at(Math.cos(t) * ln, 1.6 + Math.sin(t) * ln)], 0.27, GC, 0.16 * s, 1); }
      var mt = [[-6.4, 0], [-3.4, 1.1], [-1.2, 2.5], [-0.6, 2.35], [0, 2.6], [0.6, 2.35], [1.2, 2.5], [3.4, 1.1], [6.4, 0]].map(function (q) { return at(q[0], q[1]); }); strand(mt, 0.22, BC, 0.17 * s, 0); strand([at(-1.75, 2.15), at(-1.1, 1.75), at(-0.6, 2.05), at(0, 1.65), at(0.6, 2.05), at(1.1, 1.75), at(1.75, 2.15)], 0.24, [1, 1, 1], 0.17 * s, 0);
      for (i = 0; i < 3; i++) { var wv = []; for (k = 0; k <= 40; k++) wv.push(at(-6.4 + k * 0.32, -0.35 - i * 0.32 + Math.sin(k * 0.9 + i * 1.6) * 0.12)); strand(wv, 0.3, BC, 0.13 * s, 1); }
      for (i = 1; i < mt.length; i++) beam(B.s, mt[i - 1], mt[i], 0.08, C0.iron); [-6.2, 0, 6.2].forEach(function (u) { var q = L(x, y, a, -u * s, 0.05), h = u ? 0.2 : 7.6; beam(B.s, [q[0], q[1], z], [q[0], q[1], z + up + h * s], 0.14, C0.iron); block({ x: q[0], y: q[1], r: 0.3, z: z }); });
    }

    return { flush: function (B, EG) { flushSame(EG); flushPool(EG); }, kinds: { 'ちょうちん': bChochin, 'ちょうちんの列': bRetsu, 'ちょうちんの輪': bRing, 'やぐら': bYagura, '紅白幕': bMaku, '看板': bKanban, 'お正月まで': bMade, '和の屋台': bYatai, '餅つき': bMochi, '鐘': bKane, 'かがり火': bKagari, '光の木': bKi,
      '門松': bKado, '鏡餅': bKagami, 'しめ縄': bShime, 'しめ飾り': bKazari, '凧': bTako, '羽子板': bHago, 'だるま': bDaruma, 'ひつじ': bHitsuji, '初日の出': bHinode } };
  };
})();
