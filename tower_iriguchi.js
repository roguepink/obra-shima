/* オブラ・エテルナ タワーの入口(2026-11-30 ノブさん)
   はじめの言葉「階段の入口とエレベーターの入口を、もっと分かりやすく。看板というより、インパクトのある しっかりした作りで」
   作り直しの言葉「目立つのはいいが、ポップすぎる。鳥居は合わないので やめる。もう少し タワーの入口っぽい形に。床の色は やめて、石畳の通路に。
                 『こっちですよ』という 遊園地のような感じは やめてほしい」
   → タワーと同じ材料(古い木・鉄・しんちゅう・石)だけで作る。色は 木の茶・鉄の黒・しんちゅうの金・石の灰・ほうろうの深い緑。
   ・エレベーター = 木組みの「巻き上げやぐら」(高さ15m。てっぺんに大きな車輪が回る)。ほうろうの看板と 鉄のランタン。レールを 小さな灯りが のぼっていく
   ・らせん階段 = 石のアーチの門(高さ8m)と、その先に 木の門わくが 3つ(階段にそって のぼる)。ほうろうの看板と ランタン、石の道しるべの柱
   ・地面 = 到着口から 2つの入口へ 石畳の道(矢印や色は なし)。道ぞいに 低い鉄のランタン。幹のまわりを ぐるっと回る 石畳の道(北から来ても 入口へ出られる)
   ・上の階 = エレベーターの乗り場と 階段の門に、しんちゅうのふちの 小さな丸い札
   場所と形は tower.js が決めたもの(OBRA_chikei.tower())を読むだけ。
   座標: データは x=東・y=北。three.js では (x, 高さ, -y)。古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。 */
(function () {
  'use strict';
  var H = null, THREE = null, T = null, built = false, TAU = Math.PI * 2;
  var BLOCKS = [], SPOTS = [], PULSE = [], WHEEL = null, tt = 0, lastNear = '';
  var WOOD = '#4d3b2c', WOOD2 = '#6a5441', IRONC = '#2a2a2e', BRASS = '#b9954c', STONE = '#b9ae9a', STONE2 = '#8e8573', ENAMEL = '#1d3a33', CREAM = '#efe3c2';

  function V(x, y, h) { return new THREE.Vector3(x, h, -y); }
  function canvas(w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; return c; }
  function tex(c, rep) { var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; if (rep) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = Math.min(8, H.renderer.capabilities.getMaxAnisotropy()); return t; }
  function yawOfNormal(nx, ny) { return Math.atan2(nx, -ny); }       // 面の向き(データの向き)→ rotation.y(面の正面は +z)
  function yawOfAxis(ax, ay) { return Math.atan2(ay, ax); }          // 横長の物の長い向き(データの向き)→ rotation.y(長い向きは +x)
  function mulb(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- 絵 ----------
  function pict(x, kind, cx, cy, s) {            // 小さな絵: エレベーター(かごと ▲▼)/ 階段(のぼる段)
    x.strokeStyle = CREAM; x.fillStyle = CREAM; x.lineJoin = 'round'; x.lineCap = 'round';
    if (kind === 'ev') {
      x.lineWidth = s * 0.07; x.strokeRect(cx - s * 0.36, cy - s * 0.5, s * 0.72, s);
      x.beginPath(); x.moveTo(cx, cy - s * 0.38); x.lineTo(cx + s * 0.22, cy - s * 0.08); x.lineTo(cx - s * 0.22, cy - s * 0.08); x.closePath(); x.fill();
      x.beginPath(); x.moveTo(cx, cy + s * 0.38); x.lineTo(cx + s * 0.22, cy + s * 0.08); x.lineTo(cx - s * 0.22, cy + s * 0.08); x.closePath(); x.fill();
    } else {
      x.lineWidth = s * 0.1; x.beginPath(); var q = s * 0.24, x0 = cx - s * 0.48, y0 = cy + s * 0.42;
      x.moveTo(x0, y0); for (var i = 0; i < 4; i++) { x.lineTo(x0 + q * (i + 1), y0 - q * i); x.lineTo(x0 + q * (i + 1), y0 - q * (i + 1)); } x.stroke();
    }
  }
  function boardTex(kind) {                       // ほうろうの看板(深い緑・しんちゅうのふち・クリーム色の字)
    var c = canvas(1024, 300), x = c.getContext('2d'), ev = kind === 'ev';
    x.fillStyle = BRASS; x.fillRect(0, 0, 1024, 300); x.fillStyle = ENAMEL; x.fillRect(14, 14, 996, 272);
    x.strokeStyle = 'rgba(239,227,194,0.55)'; x.lineWidth = 3; x.strokeRect(28, 28, 968, 244);
    pict(x, kind, 150, 150, 150);
    x.fillStyle = CREAM; x.textAlign = 'left'; x.font = '600 34px "Hiragino Mincho ProN", "Yu Mincho", serif'; x.fillText(ev ? 'E L E V A D O R' : 'E S C A L E R A', 290, 92);
    x.font = '700 92px "Hiragino Mincho ProN", "Yu Mincho", serif'; x.fillText(ev ? 'エレベーター' : 'らせん階段', 284, 190);
    x.font = '32px "Hiragino Mincho ProN", "Yu Mincho", serif'; x.fillStyle = 'rgba(239,227,194,0.85)'; x.fillText(ev ? 'てっぺん 634m まで ・ 景色を見ながら' : '歩いて てっぺん 634m まで', 290, 246);
    return tex(c, false);
  }
  function discTex(kind) {                        // 上の階の 小さな丸い札
    var c = canvas(256, 256), x = c.getContext('2d'); x.fillStyle = BRASS; x.beginPath(); x.arc(128, 128, 127, 0, TAU); x.fill();
    x.fillStyle = ENAMEL; x.beginPath(); x.arc(128, 128, 110, 0, TAU); x.fill(); pict(x, kind, 128, 128, 130); return tex(c, false);
  }
  function cobbleTex(seed) {                      // 石畳(少しずつ色のちがう切り石・両はしは 濃い縁石)
    var c = canvas(256, 256), x = c.getContext('2d'), r = mulb(seed); x.fillStyle = '#8f8778'; x.fillRect(0, 0, 256, 256);
    for (var j = 0; j < 8; j++) for (var i = -1; i < 7; i++) {
      var w = 36 + r() * 6, px = 22 + i * 38 + (j % 2) * 19, py = j * 32, k = 0.86 + r() * 0.2;
      if (px < 20 || px + w > 238) continue;
      x.fillStyle = 'rgb(' + Math.round(184 * k) + ',' + Math.round(175 * k) + ',' + Math.round(157 * k) + ')'; x.fillRect(px + 1.5, py + 1.5, w - 5, 29);
    }
    for (j = 0; j < 4; j++) { var k2 = 0.8 + r() * 0.15; x.fillStyle = 'rgb(' + Math.round(150 * k2) + ',' + Math.round(142 * k2) + ',' + Math.round(128 * k2) + ')'; x.fillRect(1, j * 64 + 1, 18, 62); x.fillRect(237, j * 64 + 1, 18, 62); }
    return tex(c, true);
  }

  function ashlarTex() {                          // 切り石を積んだ壁(門の柱とアーチ)
    var c = canvas(256, 256), x = c.getContext('2d'), r = mulb(5); x.fillStyle = '#7f7767'; x.fillRect(0, 0, 256, 256);
    for (var j = 0; j < 4; j++) for (var i = -1; i < 3; i++) { var k = 0.86 + r() * 0.22, px = i * 128 + (j % 2) * 64; x.fillStyle = 'rgb(' + Math.round(196 * k) + ',' + Math.round(186 * k) + ',' + Math.round(166 * k) + ')'; x.fillRect(px + 3, j * 64 + 3, 122, 58); }
    return tex(c, true);
  }

  // ---------- 形の道具 ----------
  function add(geo, mat, pos, ry, order, rx, rz, shadow) {
    var m = new THREE.Mesh(geo, mat); m.position.copy(pos); if (order) m.rotation.order = order; m.rotation.set(rx || 0, ry || 0, rz || 0); m.castShadow = shadow !== false; m.receiveShadow = true; H.scene.add(m); return m;
  }
  function beam(a, b, w, d, mat) {                // 2つの点をつなぐ 角材(a, b は three.js の点)
    var dir = b.clone().sub(a), L = dir.length(), m = new THREE.Mesh(new THREE.BoxGeometry(w, L, d), mat);
    m.position.copy(a).add(b).multiplyScalar(0.5); m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize()); m.castShadow = true; m.receiveShadow = true; H.scene.add(m); return m;
  }
  function board(mat, brassM, x, y, z, nx, ny, w, h) {    // 両面の看板(裏から見ても読める)+ しんちゅうの枠
    var g = new THREE.PlaneGeometry(w, h), ry = yawOfNormal(nx, ny);
    add(g, mat, V(x + nx * 0.07, y + ny * 0.07, z), ry, null, 0, 0, false); add(g, mat, V(x - nx * 0.07, y - ny * 0.07, z), ry + Math.PI, null, 0, 0, false);
    add(new THREE.BoxGeometry(w + 0.12, h + 0.12, 0.12), brassM, V(x, y, z), ry);
  }
  function lantern(ironM, glowM, x, y, z) {       // つり下げる 鉄のランタン(z = 上のはし)
    add(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 4), ironM, V(x, y, z - 0.25), 0, null, 0, 0, false);
    add(new THREE.CylinderGeometry(0.2, 0.26, 0.55, 6), glowM, V(x, y, z - 0.8), 0, null, 0, 0, false);
    add(new THREE.ConeGeometry(0.34, 0.26, 6), ironM, V(x, y, z - 0.42), 0, null, 0, 0, false); add(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 6), ironM, V(x, y, z - 1.1), 0, null, 0, 0, false);
  }
  function ribbon(pts, w, t, lift, closed) {      // 地面にそう帯
    var pos = [], uv = [], idx = [], acc = 0, n = 0, N = pts.length;
    for (var i = 0; i < N; i++) {
      var a = closed ? pts[(i + N - 1) % N] : pts[Math.max(0, i - 1)], b = closed ? pts[(i + 1) % N] : pts[Math.min(N - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      if (i) acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      for (var e = -1; e <= 1; e += 2) { var px = pts[i][0] + nx * e * w / 2, py = pts[i][1] + ny * e * w / 2; pos.push(px, H.hTerrain(px, py) + lift, -py); uv.push(e < 0 ? 0 : 1, acc / w); }
      if (n) idx.push(2 * n - 2, 2 * n, 2 * n - 1, 2 * n - 1, 2 * n, 2 * n + 1); n++;
    }
    if (closed) idx.push(2 * n - 2, 0, 2 * n - 1, 2 * n - 1, 0, 1);
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals();
    var m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ map: t, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 })); m.receiveShadow = true; H.scene.add(m); return m;
  }
  function pathPts(ax, ay, bx, by, step) { var L = Math.hypot(bx - ax, by - ay), n = Math.max(2, Math.ceil(L / step)), out = []; for (var i = 0; i <= n; i++) out.push([ax + (bx - ax) * i / n, ay + (by - ay) * i / n]); return out; }

  function build() {
    built = true;
    var Z0 = T.Z0, f0 = T.floors[0], ga = T.evAng(f0.h), E = T.evPos(f0.h), ox = Math.cos(ga), oy = Math.sin(ga), tx = -oy, ty = ox, gz = f0.z;
    var woodM = new THREE.MeshLambertMaterial({ color: new THREE.Color(WOOD) }), wood2M = new THREE.MeshLambertMaterial({ color: new THREE.Color(WOOD2) }), ironM = new THREE.MeshPhongMaterial({ color: new THREE.Color(IRONC), shininess: 30 });
    var brassM = new THREE.MeshPhongMaterial({ color: new THREE.Color(BRASS), shininess: 90, specular: 0xffe7b0, emissive: new THREE.Color('#7a5210'), emissiveIntensity: 0.08 }); H.glow(brassM, 0.4); brassM.userData.always = 0.08;
    var ashT = ashlarTex(); ashT.repeat.set(1.5, 2.5);
    var stoneM = new THREE.MeshLambertMaterial({ color: new THREE.Color('#e9e2d2'), map: ashT }), stone2M = new THREE.MeshLambertMaterial({ color: new THREE.Color(STONE2) });
    var glowM = new THREE.MeshLambertMaterial({ color: 0xfff0cc, emissive: new THREE.Color('#ffb860'), emissiveIntensity: 0.25 }); H.glow(glowM, 1.6); glowM.userData.always = 0.25;
    function signM(t) { var m = new THREE.MeshLambertMaterial({ map: t, emissive: 0xffffff, emissiveMap: t, emissiveIntensity: 0.1 }); H.glow(m, 0.75); m.userData.always = 0.1; return m; }
    function P2(px, py, pz) { return V(px, py, pz); }
    var evBoard = signM(boardTex('ev')), stBoard = signM(boardTex('st'));

    // ================= エレベーター: 木組みの 巻き上げやぐら =================
    var GX = E[0] + ox * 3.2, GY = E[1] + oy * 3.2, HW = 5.0, TW = 3.9, TOPH = 12.6;      // やぐらは かごの外がわ 3.2m に立つ(かごは やぐらのうしろを上がる)
    [-1, 1].forEach(function (sd) {
      var top = P2(GX + tx * sd * TW, GY + ty * sd * TW, gz + TOPH);
      [-1, 1].forEach(function (fr) {                                           // 1つの側に 2本の足(A の形)
        var fx = GX + tx * sd * HW + ox * fr * 1.9, fy = GY + ty * sd * HW + oy * fr * 1.9, fz = H.hTerrain(fx, fy);
        beam(P2(fx, fy, fz), top, 0.52, 0.52, woodM);
        add(new THREE.BoxGeometry(1.1, 0.5, 1.1), stone2M, P2(fx, fy, fz + 0.25), yawOfAxis(tx, ty));       // 石の土台
        add(new THREE.BoxGeometry(0.62, 0.3, 0.62), ironM, P2(fx, fy, fz + 0.72), yawOfAxis(tx, ty));       // 鉄のくつ
        BLOCKS.push([fx, fy, 0.85]);
      });
      [0.36, 0.7].forEach(function (k) {                                        // 足どうしを つなぐ 横木
        var lat = HW - (HW - TW) * k, rad = 1.9 * (1 - k), zz = gz + TOPH * k;
        beam(P2(GX + tx * sd * lat + ox * rad, GY + ty * sd * lat + oy * rad, zz), P2(GX + tx * sd * lat - ox * rad, GY + ty * sd * lat - oy * rad, zz), 0.3, 0.3, wood2M);
      });
    });
    beam(P2(GX - tx * (TW + 1.1), GY - ty * (TW + 1.1), gz + TOPH), P2(GX + tx * (TW + 1.1), GY + ty * (TW + 1.1), gz + TOPH), 0.6, 0.6, woodM);                 // てっぺんの大梁
    beam(P2(GX - tx * (TW + 0.5), GY - ty * (TW + 0.5), gz + TOPH - 2.2), P2(GX + tx * (TW + 0.5), GY + ty * (TW + 0.5), gz + TOPH - 2.2), 0.42, 0.42, wood2M);   // その下の梁(看板をつる)
    [-1, 1].forEach(function (sd) { beam(P2(GX + tx * sd * 4.2, GY + ty * sd * 4.2, gz + TOPH - 2.2), P2(GX - tx * sd * 0.6, GY - ty * sd * 0.6, gz + TOPH - 0.2), 0.09, 0.09, ironM); });   // 鉄のすじかい(X)
    // 大きな車輪(巻き上げの滑車): 大梁の上で ゆっくり回る。エレベーターが動くと 速く回る
    var wg = new THREE.Group(); wg.position.copy(P2(GX, GY, gz + TOPH + 2.35)); wg.rotation.y = yawOfNormal(tx, ty); H.scene.add(wg);
    var wheel = new THREE.Group(); wg.add(wheel);
    var rim = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.16, 8, 32), ironM); rim.castShadow = true; wheel.add(rim);
    var rim2 = new THREE.Mesh(new THREE.TorusGeometry(2.0, 0.07, 6, 32), brassM); rim2.scale.z = 2.6; wheel.add(rim2);
    for (var sp = 0; sp < 8; sp++) { var sm = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.9, 0.1), ironM); sm.rotation.z = sp * Math.PI / 8; wheel.add(sm); }
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.5, 12), brassM); hub.rotation.x = Math.PI / 2; wheel.add(hub);
    WHEEL = wheel;
    [-1, 1].forEach(function (sd) { beam(P2(GX + tx * sd * 0.55, GY + ty * sd * 0.55, gz + TOPH + 0.25), P2(GX + tx * sd * 0.55, GY + ty * sd * 0.55, gz + TOPH + 2.6), 0.26, 0.4, woodM); });   // 車輪の受け
    // 看板(ほうろう)と ランタン
    board(evBoard, brassM, GX, GY, gz + TOPH - 3.45, ox, oy, 6.4, 1.88);
    [-1, 1].forEach(function (sd) { lantern(ironM, glowM, GX + tx * sd * 4.15, GY + ty * sd * 4.15, gz + TOPH - 2.45); });
    SPOTS.push({ k: 'ev', x: E[0], y: E[1], r: 13, msg: '🛗 エレベーター ・ 景色を見ながら てっぺん 634m へ' });

    // レールをのぼっていく 小さな灯り(やわらかい金色)
    var lampG = new THREE.IcosahedronGeometry(0.13, 0), groups = [[], [], [], []], dum = new THREE.Object3D();
    for (var h = 3, k = 0; h < Math.min(110, T.floors[1].h + 14); h += 2.5, k++) {
      var a = T.evAng(h), c = T.XYh(a, T.R(a, h) + T.EVD, h), axo = Math.cos(a), ayo = Math.sin(a), atx = -ayo, aty = axo;
      [-1, 1].forEach(function (sd) { dum.position.set(c[0] + atx * sd * 2.1 + axo * 0.26, Z0 + h, -(c[1] + aty * sd * 2.1 + ayo * 0.26)); dum.updateMatrix(); groups[k % 4].push(dum.matrix.clone()); });
    }
    groups.forEach(function (g, gi) { var mat = new THREE.MeshBasicMaterial({ color: 0xffd08a }), im = new THREE.InstancedMesh(lampG, mat, g.length); g.forEach(function (m, i) { im.setMatrixAt(i, m); }); im.computeBoundingSphere(); H.scene.add(im); PULSE.push([mat, gi]); });

    // ================= らせん階段: 石のアーチの門 と 木の門わく =================
    var s0 = T.stairAt(0), th0 = s0.th, rmid = (s0.ri + s0.ro) / 2, r0 = T.R(th0, 0), thA = th0 - 1.8 / (r0 + 3), c00 = T.C(0);
    var cx = Math.cos(thA), cy = Math.sin(thA), bkx = Math.sin(thA), bky = -Math.cos(thA);      // (cx,cy) = 幹から外へ / (bkx,bky) = 門をくぐる人が来るほう
    var pin = [c00[0] + cx * (s0.ri - 0.85), c00[1] + cy * (s0.ri - 0.85)], pout = [c00[0] + cx * (s0.ro + 1.0), c00[1] + cy * (s0.ro + 1.0)], gm = [(pin[0] + pout[0]) / 2, (pin[1] + pout[1]) / 2], span = Math.hypot(pout[0] - pin[0], pout[1] - pin[1]), gb = Math.max(H.hTerrain(gm[0], gm[1]), Z0), PIER = 4.6;
    [pin, pout].forEach(function (p) {
      add(new THREE.BoxGeometry(1.5, 0.6, 1.7), stone2M, P2(p[0], p[1], gb + 0.3), yawOfAxis(cx, cy));
      add(new THREE.BoxGeometry(1.2, PIER, 1.4), stoneM, P2(p[0], p[1], gb + PIER / 2), yawOfAxis(cx, cy));
      add(new THREE.BoxGeometry(1.45, 0.3, 1.65), stone2M, P2(p[0], p[1], gb + PIER + 0.1), yawOfAxis(cx, cy));
      beam(P2(p[0], p[1], gb + 3.9), P2(p[0] + bkx * 1.15, p[1] + bky * 1.15, gb + 3.9), 0.06, 0.06, ironM);       // 門の手前がわに 鉄のうでと ランタン
      lantern(ironM, glowM, p[0] + bkx * 1.1, p[1] + bky * 1.1, gb + 3.9);
      BLOCKS.push([p[0], p[1], 0.95]);
    });
    var arch = add(new THREE.TorusGeometry(span / 2, 0.62, 6, 20, Math.PI), stoneM, P2(gm[0], gm[1], gb + PIER + 0.2), yawOfAxis(cx, cy)); arch.scale.z = 1.15;       // 石のアーチ
    add(new THREE.BoxGeometry(0.7, 1.05, 1.55), stone2M, P2(gm[0], gm[1], gb + PIER + 0.2 + span / 2), yawOfAxis(cx, cy));                                       // かなめ石
    var bw = Math.min(span - 1.7, 4.4); board(stBoard, brassM, gm[0], gm[1], gb + PIER - 0.35, bkx, bky, bw, bw * 0.293);                                       // アーチの下に 看板
    // 木の門わく(階段にそって3つ。タワーと同じ古い木・ランタン)
    [5, 10, 15].forEach(function (arc) {
      var q = T.stairAt(arc / (r0 + 3)), qc = T.C(q.h), ux = Math.cos(q.th), uy = Math.sin(q.th), pi2 = [qc[0] + ux * (q.ri - 0.2), qc[1] + uy * (q.ri - 0.2)], po2 = [qc[0] + ux * (q.ro + 0.4), qc[1] + uy * (q.ro + 0.4)], bz = Z0 + q.h, hg = 4.3;
      [pi2, po2].forEach(function (p) { beam(P2(p[0], p[1], bz - 0.4), P2(p[0], p[1], bz + hg), 0.34, 0.34, woodM); });
      beam(P2(pi2[0] - ux * 0.5, pi2[1] - uy * 0.5, bz + hg), P2(po2[0] + ux * 0.5, po2[1] + uy * 0.5, bz + hg), 0.4, 0.4, woodM);
      [[pi2, 1], [po2, -1]].forEach(function (pp) { beam(P2(pp[0][0], pp[0][1], bz + hg - 1.2), P2(pp[0][0] + ux * pp[1] * 1.1, pp[0][1] + uy * pp[1] * 1.1, bz + hg - 0.15), 0.16, 0.16, wood2M); });   // 方杖
      lantern(ironM, glowM, (pi2[0] + po2[0]) / 2, (pi2[1] + po2[1]) / 2, bz + hg - 0.2);
    });
    // 石の道しるべの柱(広場のほうへ 看板を向ける)
    var tp = [pout[0] + cx * 2.4, pout[1] + cy * 2.4], tz = H.hTerrain(tp[0], tp[1]);
    add(new THREE.BoxGeometry(1.3, 0.5, 1.3), stone2M, P2(tp[0], tp[1], tz + 0.25), yawOfAxis(cx, cy));
    add(new THREE.CylinderGeometry(0.34, 0.48, 5.2, 4), stoneM, P2(tp[0], tp[1], tz + 3.1), yawOfAxis(cx, cy) + Math.PI / 4);
    add(new THREE.BoxGeometry(0.8, 0.16, 0.8), stone2M, P2(tp[0], tp[1], tz + 5.78), yawOfAxis(cx, cy));
    add(new THREE.CylinderGeometry(0.26, 0.32, 0.7, 6), glowM, P2(tp[0], tp[1], tz + 6.2), 0, null, 0, 0, false); add(new THREE.ConeGeometry(0.44, 0.34, 6), ironM, P2(tp[0], tp[1], tz + 6.72));
    board(stBoard, brassM, tp[0] + cx * 0.45, tp[1] + cy * 0.45, tz + 3.9, cx, cy, 2.6, 0.76);
    BLOCKS.push([tp[0], tp[1], 0.9]);
    SPOTS.push({ k: 'st', x: gm[0], y: gm[1], r: 9, msg: '🪜 らせん階段 ・ ここから歩いて てっぺんまで登れます' });

    // ================= 地面: 石畳の道(色や矢印は なし)と 道ぞいの低いランタン =================
    var S0 = [T.TX, T.TY - 86], SY = 0;
    ((H.W && H.W.spots) || []).forEach(function (q) { if (q.key === 'tower') { S0 = [q.x, q.y]; SY = q.yaw; } });
    S0 = [S0[0] + Math.sin(SY) * 3, S0[1] + Math.cos(SY) * 3];                    // 到着口の少し前から(yaw は 北=0・東=90°)
    var cob = cobbleTex(11), PWd = 4.2, lanP = [];
    var pathE = pathPts(S0[0], S0[1], GX + ox * 3.4, GY + oy * 3.4, 2), sIn = [c00[0] + Math.cos(thA - 6 / rmid) * rmid, c00[1] + Math.sin(thA - 6 / rmid) * rmid], pathS = pathPts(S0[0], S0[1], sIn[0], sIn[1], 2).concat([[gm[0], gm[1]]]);
    ribbon(pathE, PWd, cob, 0.07); ribbon(pathS, PWd, cob, 0.075);
    // エレベーターの足もとの 丸い石畳
    var discT = cobbleTex(23); discT.repeat.set(4, 4);
    var disc = new THREE.Mesh(new THREE.CircleGeometry(8.2, 48), new THREE.MeshLambertMaterial({ map: discT, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 }));
    disc.rotation.x = -Math.PI / 2; disc.position.copy(P2(E[0] + ox * 1.6, E[1] + oy * 1.6, gz + 0.055)); disc.receiveShadow = true; H.scene.add(disc);
    // 幹のまわりを回る 石畳の道(北から来た人も、道をたどれば 入口に出る)
    var ringPts = []; for (var an = 0; an < TAU; an += 0.045) { var rr = T.R(an, 0) + 24; ringPts.push([c00[0] + Math.cos(an) * rr, c00[1] + Math.sin(an) * rr]); }
    ribbon(ringPts, 3.4, cob, 0.06, true);
    // 道ぞいの 低い鉄のランタン(左右かわりばんこ)
    function lanterns(pts, w, every) { var acc = 0, side = 1; for (var i = 1; i < pts.length - 1; i++) { acc += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); if (acc >= every) { acc = 0; side = -side; var dx = pts[i + 1][0] - pts[i - 1][0], dy = pts[i + 1][1] - pts[i - 1][1], L = Math.hypot(dx, dy) || 1; lanP.push([pts[i][0] - dy / L * side * (w / 2 + 0.6), pts[i][1] + dx / L * side * (w / 2 + 0.6)]); } } }
    lanterns(pathE, PWd, 9); lanterns(pathS, PWd, 9); lanterns(ringPts, 3.4, 16);
    var postI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.07, 0.1, 1.5, 6), ironM, lanP.length), headI = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.16, 0.2, 0.36, 6), glowM, lanP.length), capI = new THREE.InstancedMesh(new THREE.ConeGeometry(0.26, 0.2, 6), ironM, lanP.length), d2 = new THREE.Object3D();
    lanP.forEach(function (p, i) { var z = H.hTerrain(p[0], p[1]); d2.position.set(p[0], z + 0.75, -p[1]); d2.updateMatrix(); postI.setMatrixAt(i, d2.matrix); d2.position.y = z + 1.68; d2.updateMatrix(); headI.setMatrixAt(i, d2.matrix); d2.position.y = z + 1.96; d2.updateMatrix(); capI.setMatrixAt(i, d2.matrix); BLOCKS.push([p[0], p[1], 0.3]); });
    [postI, headI, capI].forEach(function (im) { im.computeBoundingSphere(); H.scene.add(im); });

    // ================= 上の階: 小さな丸い札(しんちゅうのふち・深い緑) =================
    var dG = new THREE.CircleGeometry(0.62, 24), evL = [], stL = [], d3 = new THREE.Object3D(), evD = signM(discTex('ev')), stD = signM(discTex('st'));
    T.floors.forEach(function (f) {
      if (f.i === 0) return;
      var a = f.ga, r = T.R(a, f.h), p = T.XYh(a, r + T.EVD - 1.75, f.h), nx = Math.cos(a), ny = Math.sin(a);
      [1, -1].forEach(function (s) { d3.position.set(p[0] + nx * 0.25 * s, f.z + 4.45, -(p[1] + ny * 0.25 * s)); d3.rotation.set(0, yawOfNormal(nx * s, ny * s), 0); d3.updateMatrix(); evL.push(d3.matrix.clone()); });
      if (f.crown) return;
      var b = f.sa, rb = T.R(b, f.h), q = T.XYh(b, rb + T.BIN + 0.3, f.h), mx = Math.cos(b), my = Math.sin(b);
      [1, -1].forEach(function (s) { d3.position.set(q[0] + mx * 0.3 * s, f.z + 4.65, -(q[1] + my * 0.3 * s)); d3.rotation.set(0, yawOfNormal(mx * s, my * s), 0); d3.updateMatrix(); stL.push(d3.matrix.clone()); });
    });
    [[evL, evD], [stL, stD]].forEach(function (q) { var im = new THREE.InstancedMesh(dG, q[1], q[0].length); q[0].forEach(function (m, i) { im.setMatrixAt(i, m); }); im.computeBoundingSphere(); H.scene.add(im); });
  }

  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: 'タワーの入口',
    build: function (host) { H = host; THREE = host.THREE; T = window.OBRA_chikei && OBRA_chikei.tower && OBRA_chikei.tower(); if (T && T.stairAt && !built) { try { build(); } catch (e) { console.error('タワーの入口', e); } } },
    tick: function (dt) {
      if (!built) return;
      tt += dt;
      for (var i = 0; i < PULSE.length; i++) { var ph = (tt * 0.9 - PULSE[i][1] / 4) % 1; if (ph < 0) ph += 1; var b = 0.62 + 0.55 * Math.pow(Math.max(0, 1 - Math.abs(ph - 0.5) * 3), 2); PULSE[i][0].color.setRGB(1.0 * b, 0.8 * b, 0.5 * b); }
      var rd = T.riding ? T.riding() : null; if (WHEEL) WHEEL.rotation.z += dt * (rd ? Math.min(6, 0.4 + rd.v * 0.12) : 0.18);
      var p = H.getPos ? H.getPos() : null; if (!p || p.view !== 'walk' || p.g > T.Z0 + 5) { lastNear = ''; return; }
      var near = ''; for (var k = 0; k < SPOTS.length; k++) if (Math.hypot(p.x - SPOTS[k].x, p.y - SPOTS[k].y) < SPOTS[k].r) { near = SPOTS[k].k; if (near !== lastNear && H.hint) H.hint(SPOTS[k].msg); }
      lastNear = near;
    },
    walk: function (x, y, g) { if (!built || (g !== undefined && g > T.Z0 + 6)) return null; for (var i = 0; i < BLOCKS.length; i++) if (Math.hypot(x - BLOCKS[i][0], y - BLOCKS[i][1]) < BLOCKS[i][2]) return false; return null; },
    info: function () { return { ok: built, spots: SPOTS }; }
  });
})();
