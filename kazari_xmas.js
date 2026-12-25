/* オブラ・エテルナ 世界一のクリスマスツリーの「クリスマスの飾り」(2026-11-30)
   ノブさん「もみの木は ずっとそこにあって、クリスマスの季節だけ飾りをつける。お正月・ハロウィンなどイベントごとに飾りを変えたい。
     飾りは別の部品にして、すぐ取り外したり 戻したりできる形に」
   → この部品は 木(tree.js)とは別。tree.js が「こよみ」(sekkeizu/machi/kazari/kazari.json)を見て、季節のときだけ組み立てる。
   ・飾り玉(赤・金・シャンパン)・リボン・金の星・つらら・金のビーズ・てっぺんの大きな星・プレゼントの山
   ・電球 約4万個・金のらせん・参道の光のアーチ・点灯式と光の演出(15秒ごと)
   ・2026-11-30 木が 屋久杉のような 高さ150mの木(大枝の先に 葉のかたまりがのる形・かたまりのあいだに すき間)になったので、
     ビーズ・らせん・きらめきの電球は 葉の近くにだけ つける。飾り玉・リボン・つらら・星は 葉の雲のふち(T.HANG)に下げる。
     木が育つと(T.HT が高くなると) 飾りも電球も 自動で上まで付く。
   数字と色は sekkeizu/machi/kazari/xmas.json。古い iPhone でも動くよう、新しい書き方は使わない。 */
(function () {
  'use strict';
  window.OBRA_KAZARI = window.OBRA_KAZARI || {};
  // 2026-12-26 年末(nenmatsu.json)・お正月(oshougatsu.json)も 同じ部品で、設計図の数字と色だけで 変える:
  //   てっぺんの星 "形":"玉"(光の玉)・プレゼント 数 0・"リース":"なし"・"しめ縄"(幹に巻く)・"点灯の言葉"・"床の光"
  var KZX = window.OBRA_KAZARI.xmas = { name: 'クリスマス', build: function (T) {
    var THREE = T.THREE, H = T.H, scene = T.group, D = T.cfg, TAU = Math.PI * 2;
    var g = T.g, clamp = T.clamp, lerp = T.lerp, col = T.col, V = T.V, canvas = T.canvas, tex = T.tex, radTex = T.radTex, Bld = T.Bld, M = T.M, starGeo = T.starGeo, bowGeo = T.bowGeo, giftTex = T.giftTex;
    var rnd = T.mulberry(4242), dum = new THREE.Object3D(); dum.rotation.order = 'YZX';
    var CX = T.CX, CY = T.CY, Z0 = T.Z0, FZ = T.FZ, HT = T.HT, HB = T.HB, RB = T.RB, RT = T.RT, RP = T.RP, PR = T.PR, PH = T.PH, crownR = T.crownR, P3 = T.P3, ANCH = T.ANCH;
    var wcol = new THREE.Color(1, 1, 1), IRON = col('#23262b'), TRI = 0, S = {}, NIGHTFN = [], NIGHT = 0;
    T.setSnow(g(D, '雪の量', 0.4));
    // ---------- 飾り玉 ----------
    var OR = D['飾り玉'] || {}, BIG = D['大きな飾り玉'] || {}, used = {};
    function freeSpot(p, r) { var key = Math.floor(p.x / 1.5) + ',' + Math.floor(p.y / 1.5) + ',' + Math.floor(p.z / 1.5); if (used[key]) return false; used[key] = 1; return true; }
    function onSurface(h, az, inK) { var r = crownR(h) * inK; return P3(az, r, h); }
    // 飾りを下げる所: 葉の雲のふち(外がわのものだけ)。木に T.HANG がなければ 木の外がわの面
    var HG = (T.HANG || []).filter(function (q) { return q.t > 0.5; });   // 葉のかたまりの外がわ(大きく張り出す かたまりにも)
    function hangAt(hmin, hmax, inMin) {
      if (!HG.length) { var h0 = lerp(hmin, hmax, Math.pow(rnd(), 1.15)), a0 = rnd() * TAU; return { p: onSurface(h0, a0, lerp(inMin, 1, rnd())), az: a0, h: h0 }; }
      for (var k = 0; k < 6; k++) { var q = HG[Math.floor(rnd() * HG.length)]; if (q.h >= hmin && q.h <= hmax && q.t >= inMin) return { p: P3(q.az, q.r, q.h), az: q.az, h: q.h }; }
      return null;
    }
    var ballList = [];
    function addBalls(nb, szr, cols, hmin, hmax, inMin, inMax) {
      var tries = 0;
      while (nb > 0 && tries++ < nb * 30) {
        var sp0 = hangAt(hmin, hmax, inMin); if (!sp0) continue;
        var hh = sp0.h, az = sp0.az, p = sp0.p;
        if (!freeSpot(p)) continue;
        var r = lerp(szr[0], szr[1], rnd()) * lerp(1, 0.7, (hh - HB) / (HT - HB));
        p.y -= r * 1.1;
        ballList.push({ p: p, r: r, c: col(cols[Math.floor(rnd() * cols.length)]), az: az, h: hh }); nb--;
      }
    }
    addBalls(g(BIG, '数', 80), g(BIG, '大きさ', [1.6, 2.3]), g(BIG, '色', ['#b0102a']), HB - 2, HT * 0.62, 0.8, 0.98);
    addBalls(g(OR, '数', 1150), g(OR, '大きさ', [0.55, 1.25]), g(OR, '色', ['#b0102a']), HB - 2, HT - 12, 0.7, 1.0);
    var ballGeo = new THREE.IcosahedronGeometry(1, 1), capGeo = new THREE.CylinderGeometry(0.2, 0.24, 0.28, 6);
    var ballMat = new THREE.MeshPhongMaterial({ color: 0xffffff, shininess: 70, specular: new THREE.Color(0.55, 0.5, 0.42), emissive: new THREE.Color(0, 0, 0) });
    var BU = { uN: { value: 0 } };
    ballMat.onBeforeCompile = function (sh) {     // 夜: まわりの電球が映りこむ(ふちの光 + 小さな光の点が 動くと きらきら)
      sh.uniforms.uN = BU.uN;
      sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uN;')
        .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n{ vec3 vn = normalize(normal); float fr = pow(1.0 - abs(vn.z), 2.6); totalEmissiveRadiance += diffuseColor.rgb * uN * 0.22 + vec3(1.0, 0.8, 0.5) * fr * 0.55 * uN; }');
    };
    var CHO = g(OR, '形', '玉') === 'ちょうちん';      // 年末・お正月: 玉のかわりに 紅白の ちょうちん
    if (CHO) { ballGeo = new THREE.LatheGeometry([[0.5, -1.1], [0.86, -0.75], [1, 0], [0.86, 0.75], [0.5, 1.1]].map(function (q) { return new THREE.Vector2(q[0], q[1]); }), 10); ballMat = new THREE.MeshLambertMaterial({ color: 0xffffff, emissive: 0xffffff, emissiveIntensity: 0, side: THREE.DoubleSide }); ballMat.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); }; H.glow(ballMat, 0.55); ballMat.emissiveIntensity = 0; }
    var balls = new THREE.InstancedMesh(ballGeo, ballMat, ballList.length), caps = new THREE.InstancedMesh(capGeo, new THREE.MeshPhongMaterial({ color: CHO ? 0x2a211e : 0xd9b25a, shininess: CHO ? 5 : 90, specular: CHO ? 0x000000 : 0xfff0c0 }), ballList.length);
    ballList.forEach(function (bl, i) {
      dum.rotation.set(0, 0, 0); dum.position.copy(bl.p); dum.scale.setScalar(bl.r); dum.updateMatrix(); balls.setMatrixAt(i, dum.matrix); balls.setColorAt(i, bl.c);
      dum.position.set(bl.p.x, bl.p.y + bl.r * (CHO ? 1.15 : 0.98), bl.p.z); dum.scale.setScalar(bl.r * (CHO ? 2.1 : 0.9)); dum.updateMatrix(); caps.setMatrixAt(i, dum.matrix);
    });
    balls.castShadow = true; balls.computeBoundingSphere(); caps.computeBoundingSphere(); scene.add(balls); scene.add(caps);
    TRI += ballList.length * (80 + 24); S.balls = ballList.length;
    NIGHTFN.push(function (n) { BU.uN.value = n; });

    // ---------- リボン ----------
    var RB_ = D['リボン'] || {}, bows = new THREE.InstancedMesh(bowGeo(), new THREE.MeshPhongMaterial({ color: 0xffffff, vertexColors: true, side: THREE.DoubleSide, shininess: 18, specular: 0x331818 }), g(RB_, '数', 90)), bcols = g(RB_, '色', ['#a50f26']).map(col);
    var nbw = 0;
    for (var bwi = 0; bwi < g(RB_, '数', 90) * 4 && nbw < g(RB_, '数', 90); bwi++) {
      var bsp = hangAt(HB - 2, HT - 14, 0.75); if (!bsp) continue; var bh = bsp.h, baz = bsp.az, bpnt = bsp.p; bpnt.y += 0.4;
      if (!freeSpot(bpnt)) continue;
      var bs = lerp(g(RB_, '大きさ', 2.4), g(RB_, '大きさ', 2.4) * 0.6, (bh - HB) / (HT - HB));
      dum.position.copy(bpnt); dum.rotation.order = 'YXZ'; dum.rotation.set(0, Math.PI / 2 + baz, 0); dum.scale.setScalar(bs); dum.updateMatrix(); bows.setMatrixAt(nbw, dum.matrix); bows.setColorAt(nbw, bcols[Math.floor(rnd() * bcols.length)]);
      dum.rotation.order = 'YZX'; nbw++;
    }
    bows.count = nbw; bows.castShadow = true; bows.computeBoundingSphere(); scene.add(bows); TRI += nbw * 300;

    // ---------- 金の星飾り ----------
    var GS = D['金の星飾り'] || {}, sgeo = starGeo(1, 0.42, 0.18), gstars = new THREE.InstancedMesh(sgeo, new THREE.MeshPhongMaterial({ color: col(g(GS, '色', '#e6b84a')), shininess: 120, specular: 0xfff2c0, emissive: new THREE.Color('#ffb040'), emissiveIntensity: 0, flatShading: true }), g(GS, '数', 170));
    H.glow(gstars.material, 0.55);
    var ngs = 0;
    for (var gsi = 0; gsi < g(GS, '数', 170) * 4 && ngs < g(GS, '数', 170); gsi++) {
      var gsp = hangAt(HB - 2, HT - 8, 0.7); if (!gsp) continue; var gh = gsp.h, gaz = gsp.az, gp = gsp.p; gp.y += 0.3;
      if (!freeSpot(gp)) continue;
      dum.rotation.order = 'YXZ'; dum.position.copy(gp); dum.rotation.set((rnd() - 0.5) * 0.4, Math.PI / 2 + gaz, rnd() * TAU); dum.scale.setScalar(lerp(g(GS, '大きさ', 1.3), g(GS, '大きさ', 1.3) * 0.6, gh / HT)); dum.updateMatrix(); gstars.setMatrixAt(ngs++, dum.matrix);
    }
    dum.rotation.order = 'YZX'; gstars.count = ngs; gstars.computeBoundingSphere(); scene.add(gstars); TRI += ngs * 20;

    // ---------- つらら飾り(枝の先から さがるガラス) ----------
    var IC2 = D['つらら飾り'] || {}, icN = g(IC2, '数', 520), tips = HG.length ? HG : ANCH.filter(function (q) { return q.t > 0.82; }), icMat = new THREE.MeshPhongMaterial({ color: col(g(IC2, '色', '#dfe9f2')), shininess: 140, specular: 0xffffff, emissive: new THREE.Color('#cfe4ff'), emissiveIntensity: 0, flatShading: true });
    H.glow(icMat, 0.6);
    var icicles = new THREE.InstancedMesh(new THREE.ConeGeometry(0.11, 1.3, 6), icMat, icN), nic = 0;
    for (var ici = 0; ici < icN * 3 && nic < icN && tips.length; ici++) {
      var tq = tips[Math.floor(rnd() * tips.length)], ip = P3(tq.az + (rnd() - 0.5) * 0.04, tq.r * (0.98 + rnd() * 0.03), tq.h - 0.9);
      if (!freeSpot(ip)) continue;
      var il = (0.7 + rnd() * 0.6) * g(IC2, '長さ', 1.6); dum.rotation.order = 'YXZ'; dum.position.copy(ip); dum.rotation.set(Math.PI, 0, 0); dum.scale.set(1, il, 1); dum.updateMatrix(); icicles.setMatrixAt(nic++, dum.matrix);
    }
    dum.rotation.order = 'YZX'; icicles.count = nic; icicles.computeBoundingSphere(); scene.add(icicles); TRI += nic * 12; S.icicles = nic;

    // ---------- 金のビーズ(段ごとに たれ下がる弧) ----------
    var GB = D['金のビーズ'] || {}, bead = [], BSP = g(GB, '段の間かく', 6.2);
    function tubeAdd(pts, rad, out, tc) {
      for (var i = 0; i < pts.length - 1; i++) {
        var a0 = pts[i], a1 = pts[i + 1], d = a1.clone().sub(a0), len = d.length(), cyl = new THREE.CylinderGeometry(rad, rad, len, 4, 1, true), mm = new THREE.Matrix4();
        mm.compose(a0.clone().add(a1).multiplyScalar(0.5), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); out.add(cyl, mm, tc || wcol);
      }
    }
    // 葉のある所の地図(3m の升目)。屋久杉の木は 葉のかたまりのあいだに すき間があるので、ビーズと らせんの電球は 葉の近くにだけ つける
    var LEAFMAP = {}; ANCH.forEach(function (q) { var p = P3(q.az, q.r, q.h); LEAFMAP[Math.floor(p.x / 3) + ',' + Math.floor(p.y / 3) + ',' + Math.floor(p.z / 3)] = 1; });
    function nearLeaf(p) { var x = Math.floor(p.x / 3), y = Math.floor(p.y / 3), z = Math.floor(p.z / 3), i, j, k; for (i = -1; i <= 1; i++) for (j = -1; j <= 1; j++) for (k = -1; k <= 1; k++) if (LEAFMAP[(x + i) + ',' + (y + j) + ',' + (z + k)]) return true; return false; }
    var BD = new Bld(), beadLights = [];
    for (var bhh = HB + 3.5, tier = 0; bhh < HT - 8 && !GB['なし']; bhh += BSP, tier++) {
      var rr0 = crownR(bhh), ns = Math.max(4, Math.round(TAU * rr0 / 10.5)), off = tier * 0.7;
      for (var si = 0; si < ns; si++) {
        var A0 = off + si / ns * TAU, A1 = off + (si + 1) / ns * TAU, sag = Math.min(2.6, 0.24 * TAU * rr0 / ns), pts = [];
        for (var sj = 0; sj <= 10; sj++) { var st = sj / 10, hz2 = bhh - sag * 4 * st * (1 - st); pts.push(P3(lerp(A0, A1, st), crownR(hz2) * 0.92 + 0.55, hz2)); }
        if (!nearLeaf(pts[0]) || !nearLeaf(pts[5]) || !nearLeaf(pts[10])) continue;     // 宙に浮く弧は つけない
        pts.forEach(function (q) { beadLights.push(q); }); tubeAdd(pts, 0.055, BD);
      }
    }
    var beadMat = new THREE.MeshPhongMaterial({ vertexColors: true, color: col(g(GB, '色', '#e9c46a')), shininess: 90, specular: 0xffd890, emissive: new THREE.Color('#ffb040'), emissiveIntensity: 0 });
    H.glow(beadMat, 0.5); if (BD.p.length) BD.mesh(beadMat, false);

    // ---------- てっぺんの星 ----------
    var TS = D['てっぺんの星'] || {}, SR = g(TS, '大きさ', 6.8), starCol = col(g(TS, '色', '#ffcf5c'));
    var starG = new THREE.Group(); var tc_ = T.cxy(HT); starG.position.copy(V(tc_[0], tc_[1], Z0 + HT + SR * 0.82)); scene.add(starG);
    var starMat = new THREE.MeshPhongMaterial({ color: starCol, shininess: 140, specular: 0xffffff, emissive: new THREE.Color('#ffc04a'), emissiveIntensity: 0.15, flatShading: true });
    H.glow(starMat, 1.6); starMat.userData.always = 0.15;
    var TAMA = g(TS, '形', '星') === '玉', star = new THREE.Mesh(TAMA ? new THREE.IcosahedronGeometry(SR * 0.62, 2) : starGeo(SR, SR * 0.43, SR * 0.3), starMat); starG.add(star);
    var star2 = new THREE.Mesh(starGeo(SR * 0.62, SR * 0.3, SR * 0.36, 5), new THREE.MeshPhongMaterial({ color: 0xfff6dc, shininess: 160, specular: 0xffffff, emissive: new THREE.Color('#fff0c8'), emissiveIntensity: 0.2, flatShading: true }));
    H.glow(star2.material, 2.2); star2.material.userData.always = 0.2; star2.rotation.z = Math.PI / 5; star2.position.z = 0.01; if (!TAMA) starG.add(star2);
    // 光の筋(8本の細い金の とげ)
    var spikeG = new THREE.ConeGeometry(0.22, SR * 1.0, 4);
    for (var spi = 0; spi < (TAMA ? 0 : 10); spi++) { var sm = new THREE.Mesh(spikeG, starMat), sa2 = spi / 10 * TAU + Math.PI / 10; sm.position.set(Math.cos(sa2 + Math.PI / 2) * SR * 0.95, Math.sin(sa2 + Math.PI / 2) * SR * 0.95, 0); sm.rotation.z = sa2; sm.scale.setScalar(spi % 2 ? 0.55 : 0.85); star.add(sm); }
    var haloM = new THREE.SpriteMaterial({ map: radTex([[0, 'rgba(255,240,200,1)'], [0.2, 'rgba(255,210,120,0.55)'], [0.55, 'rgba(255,170,60,0.12)'], [1, 'rgba(255,150,40,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 });
    var halo = new THREE.Sprite(haloM); halo.scale.set(SR * 7, SR * 7, 1); halo.renderOrder = 6; starG.add(halo);
    var rc = canvas(256, 256), rx = rc.getContext('2d'); rx.translate(128, 128);
    for (var ray = 0; ray < 16; ray++) { rx.rotate(TAU / 16); var gr2 = rx.createLinearGradient(0, 0, 0, -128); gr2.addColorStop(0, 'rgba(255,240,210,0.9)'); gr2.addColorStop(1, 'rgba(255,200,120,0)'); rx.fillStyle = gr2; rx.beginPath(); var wr = ray % 2 ? 2 : 5; rx.moveTo(-wr, 0); rx.lineTo(0, -128 * (ray % 2 ? 0.7 : 1)); rx.lineTo(wr, 0); rx.fill(); }
    var rayM = new THREE.SpriteMaterial({ map: tex(rc, false), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }), raySp = new THREE.Sprite(rayM); raySp.scale.set(SR * 9, SR * 9, 1); raySp.renderOrder = 6; starG.add(raySp);
    TRI += 200;
    if (g(TS, '形', '星') === 'なし') starG.visible = false;       // てっぺんは 木のまま
    S.starPos = starG.position.clone();

    // ---------- プレゼントの山 ----------
    var GF = D['プレゼント'] || {}, GN = g(GF, '数', 28), gcols = g(GF, '紙の色', ['#b0102a']), gmats = [], GIFTS = [];
    for (var gm = 0; gm < 8; gm++) gmats.push(new THREE.MeshLambertMaterial({ map: giftTex(gcols[gm % gcols.length], gm % 4, rnd) }));
    var ribbonB = new Bld(), bowMesh = bowGeo(), ribCols = [col('#e8c060'), col('#f4f1ea'), col('#b0102a'), col('#d6a23a')];
    var placed = [];
    for (var gt = 0; gt < GN * 6 && placed.length < GN; gt++) {
      var ga2 = rnd() * TAU, gr3 = PR + 1.6 + rnd() * 5.5, w = 1.6 + rnd() * 2.4, dd = w * (0.7 + rnd() * 0.5), hh2 = w * (0.6 + rnd() * 0.6), gx = CX + Math.cos(ga2) * gr3, gy = CY + Math.sin(ga2) * gr3, rot = rnd() * TAU;
      var dAx = Math.abs(((ga2 - T.roadAz) + 3 * Math.PI) % TAU - Math.PI);   // 参道の正面は あけておく
      if (dAx < 0.32) continue;
      var ok = true; for (var pi2 = 0; pi2 < placed.length; pi2++) { var q2 = placed[pi2]; if (Math.hypot(q2.x - gx, q2.y - gy) < (q2.w + w) * 0.6) { ok = false; break; } }
      if (!ok) continue;
      placed.push({ x: gx, y: gy, w: w, d: dd, rot: rot });
      var stack = rnd() < 0.3 ? 2 : 1, z = FZ;
      for (var stk = 0; stk < stack; stk++) {
        var sw = stk ? w * 0.62 : w, sd2 = stk ? dd * 0.62 : dd, sh2 = stk ? hh2 * 0.7 : hh2, mt = gmats[Math.floor(rnd() * gmats.length)];
        var box = new THREE.Mesh(new THREE.BoxGeometry(sw, sh2, sd2), mt); box.position.copy(V(gx, gy, z + sh2 / 2)); box.rotation.y = rot + stk * 0.5; box.castShadow = true; box.receiveShadow = true; scene.add(box); TRI += 12;
        var rcol = ribCols[Math.floor(rnd() * ribCols.length)], ry2 = rot + stk * 0.5, bc = V(gx, gy, z + sh2 / 2);
        ribbonB.add(new THREE.BoxGeometry(sw + 0.04, sh2 + 0.04, sd2 * 0.16), M(bc, 0, ry2, 0), rcol);
        ribbonB.add(new THREE.BoxGeometry(sw * 0.16, sh2 + 0.04, sd2 + 0.04), M(bc, 0, ry2, 0), rcol);
        ribbonB.add(bowMesh, M(V(gx, gy, z + sh2 + 0.12 * sw), -0.2, ry2, 0, sw * 0.7), rcol);
        z += sh2;
      }
      GIFTS.push({ x: gx, y: gy, hw: w / 2 + 0.25, hd: dd / 2 + 0.25, rot: rot });
    }
    if (ribbonB.p.length) ribbonB.mesh(new THREE.MeshPhongMaterial({ vertexColors: true, shininess: 60, specular: 0x665544 }), true);
    S.gifts = GIFTS;
    // 夜: ツリーの光が 床に落ちる
    var poolM = new THREE.MeshBasicMaterial({ map: radTex([[0, 'rgba(255,190,110,0.9)'], [0.35, 'rgba(255,170,90,0.45)'], [1, 'rgba(255,150,60,0)']]), blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, opacity: 0 });
    var pool = new THREE.Mesh(new THREE.CircleGeometry(RB * 2.1, 48), poolM); pool.rotation.x = -Math.PI / 2; pool.position.copy(V(CX, CY, FZ + 0.06)); pool.renderOrder = 3; scene.add(pool);
    // 遠くから見たとき ツリー全体を包む やわらかい光
    var glowSp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radTex([[0, 'rgba(255,200,130,0.8)'], [0.4, 'rgba(255,170,90,0.25)'], [1, 'rgba(255,150,60,0)']]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0 }));
    glowSp.position.copy(V(CX, CY, Z0 + HT * 0.42)); glowSp.scale.set(RB * 4.2, HT * 1.5, 1); glowSp.renderOrder = 4; scene.add(glowSp);
    // ================= 電球 =================
    var LT = D['電球'] || {}, POS = [], COLS = [], INF = [];
    var WH = (LT['白'] || ['#ffd59a']).map(col), SPIRC = col(g(LT, 'らせんの電球の色', '#ffc35a'));
    function bulb(p, c, sz, kind, s) { POS.push(p.x, p.y, p.z); COLS.push(c.r, c.g, c.b); var az = Math.atan2(-p.z - CY, p.x - CX); INF.push(sz, rnd(), kind, kind === 1 ? s : (az < 0 ? az + TAU : az)); }
    // ① あたたかい白の電球: 枝にそって、外側ほど多く
    var NW = g(LT, '白い電球の数', 26000), wsum = 0; ANCH.forEach(function (q) { q.w = 0.25 + Math.min(1, q.t) * Math.min(1, q.t) * 1.6; wsum += q.w; });
    ANCH.forEach(function (q) {
      var cnt = q.w / wsum * NW, nn = Math.floor(cnt) + (rnd() < cnt % 1 ? 1 : 0);
      for (var i = 0; i < nn; i++) { var r2 = q.r + (rnd() - 0.3) * 1.6, a2 = q.az + (rnd() - 0.5) * 2.2 / Math.max(2, q.r), h2 = q.h + 0.3 + (rnd() - 0.4) * 1.2; if (r2 < q.r - 0.8) r2 = q.r - 0.8; /* 葉のそばに(すき間へ 引きもどさない) */ bulb(P3(a2, r2, h2), WH[Math.floor(rnd() * WH.length)], 0.16 + rnd() * 0.05, 0, 0); }
    });
    var NWB = POS.length / 3;
    // ② 金のらせん(大きめの電球が 光を走らせる)
    var NS = g(LT, 'らせんの本数', 3), TURN = g(LT, 'らせんの巻き数', 7);
    for (var sp = 0; sp < NS; sp++) {
      var sacc = 1e9, prevP = null;
      for (var hs = HB + 0.5; hs < HT - 2; hs += 0.1) {
        var aa = sp / NS * TAU + (hs - HB) / (HT - HB) * TURN * TAU, pp2 = P3(aa, crownR(hs) * 0.92 + 0.65, hs);
        if (prevP) sacc += prevP.distanceTo(pp2);
        prevP = pp2;
        if (sacc >= 1.5) { if (nearLeaf(pp2)) bulb(pp2, SPIRC, 0.33, 1, sp * 1000 + hs * 3); sacc = 0; }
      }
    }
    // ③ きらめき(いつも明るい星の光)
    var SKA = ANCH.filter(function (q) { return q.t > 0.55; });     // 葉のかたまりの外がわに
    for (var sk = 0; sk < g(LT, 'きらめきの数', 900) && SKA.length; sk++) { var skq = SKA[Math.floor(rnd() * SKA.length)]; bulb(P3(skq.az, skq.r + 0.4, skq.h + 0.2), new THREE.Color(1, 0.95, 0.85), 0.24, 3, 0); }
    // ④ ビーズの弧にも小さな金の光
    beadLights.forEach(function (bp2, i) { if (i % 2 === 0) bulb(bp2, col('#ffcf7a'), 0.13, 4, 0); });
    // ⑤ 星のふちの光
    for (var se = 0; se < (TAMA || g(TS, '形', '星') === 'なし' ? 0 : 10); se++) { var ea = Math.PI / 2 + se * Math.PI / 5, eb = Math.PI / 2 + (se + 1) * Math.PI / 5, er = se % 2 ? SR * 0.43 : SR, er2 = se % 2 ? SR : SR * 0.43; for (var st2 = 0; st2 < 1; st2 += 0.08) { var ex = lerp(Math.cos(ea) * er, Math.cos(eb) * er2, st2), ey = lerp(Math.sin(ea) * er, Math.sin(eb) * er2, st2); bulb(new THREE.Vector3(starG.position.x + ex, starG.position.y + ey, starG.position.z + SR * 0.05), new THREE.Color(1, 0.97, 0.9), 0.3, 3, 0); } }
    // ⑥ 植えこみのふち・広場の灯りのまわり
    for (var pr2 = 0; pr2 < 260; pr2++) { var pa2 = pr2 / 260 * TAU; bulb(P3(pa2, PR - 0.2, 0).setY(FZ + PH + 0.35 + 0.15 * Math.sin(pr2 * 0.9)), WH[pr2 % WH.length], 0.14, 0, 0); }
    // ⑦ 参道の 光のアーチ
    var AR = D['光のアーチ'] || {}, ASP = g(AR, '間かく', 6.5), ARR = g(AR, '半径', 6.2), ux = Math.cos(T.roadAz), uy = Math.sin(T.roadAz), archBase = [];
    var axLen = T.roadLen;
    for (var ad = RP + 3; ad < Math.min(axLen - 30, RP + 75); ad += ASP) {
      var acx = CX + ux * ad, acy = CY + uy * ad, az0 = H.hTerrain(acx, acy), azz = Math.max(6.03, az0);
      for (var aj = 0; aj <= 56; aj++) { var th = aj / 56 * Math.PI, ox = Math.cos(th) * ARR, oz = Math.sin(th) * ARR * 1.15; bulb(V(acx + -uy * ox, acy + ux * ox, azz + 1.0 + oz), aj % 4 === 0 ? col('#ffc760') : WH[aj % 3], 0.24, 5, 0); INF[INF.length - 1] = ad * 0.4 + aj * 0.35; }
      archBase.push([acx, acy, azz]);
    }
    // アーチの柱(細い鉄)
    var AB = new Bld();
    archBase.forEach(function (q) { for (var s = -1; s <= 1; s += 2) AB.add(new THREE.CylinderGeometry(0.07, 0.09, 1.2, 6), M(V(q[0] + -uy * s * ARR, q[1] + ux * s * ARR, q[2] + 0.6)), IRON); var arc = []; for (var aj = 0; aj <= 16; aj++) { var th = aj / 16 * Math.PI; arc.push(V(q[0] + -uy * Math.cos(th) * ARR, q[1] + ux * Math.cos(th) * ARR, q[2] + 1.0 + Math.sin(th) * ARR * 1.15)); } tubeAdd(arc, 0.035, AB, IRON); });
    if (archBase.length) AB.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), false);
    S.arches = archBase.length;

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(POS, 3));
    geo.setAttribute('aCol', new THREE.Float32BufferAttribute(COLS, 3));
    geo.setAttribute('aInf', new THREE.Float32BufferAttribute(INF, 4));
    geo.computeBoundingSphere();
    var U = { uTime: { value: 0 }, uScale: { value: 800 }, uOn: { value: 0 }, uOnH: { value: -10 }, uZ0: { value: Z0 }, uHT: { value: HT }, uMinPx: { value: 1.5 }, uMaxPx: { value: 60 },
      uMode: { value: 0 }, uPrev: { value: 0 }, uMix: { value: 1 }, uMT: { value: 0 }, uFlash: { value: 0 },
      uFogC: { value: new THREE.Color(0x0c1530) }, uFogN: { value: 260 }, uFogF: { value: 2200 } };
    var mat = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uTime, uScale, uOn, uOnH, uZ0, uHT, uMinPx, uMaxPx, uFogN, uFogF, uMode, uPrev, uMix, uMT, uFlash;',
        'attribute vec3 aCol; attribute vec4 aInf;',
        'varying vec3 vCol; varying float vA; varying float vFog; varying float vK;',
        'float hash(float n){ return fract(sin(n) * 43758.5453); }',
        'vec3 hsv(float h){ vec3 k = clamp(abs(mod(h * 6.0 + vec3(0.0, 4.0, 2.0), 6.0) - 3.0) - 1.0, 0.0, 1.0); return mix(vec3(1.0), k, 0.82); }',
        'vec3 prog(float m, vec3 c, float ph, float kd, float a, float h, float s){',
        '  float tw = 0.74 + 0.26 * sin(uTime * (1.1 + ph * 2.4) + ph * 40.0) + step(0.94, ph) * 0.7 * pow(max(0.0, sin(uTime * 2.7 + ph * 90.0)), 14.0);',
        '  float u = h / uHT;',
        '  if (m < 0.5) {',                                          // やさしいまたたき
        '    if (kd > 0.5 && kd < 1.5) return c * (0.45 + 0.8 * pow(0.5 + 0.5 * sin(s * 0.42 - uTime * 2.4), 5.0));',
        '    return c * tw; }',
        '  if (m < 1.5) { vec3 r = hsv(fract(a / 6.2832 - u * 1.6 + uTime * 0.11)); return mix(c * tw, r * (0.75 + 0.35 * tw), 0.85); }',   // 虹のらせん
        '  if (m < 2.5) { float f = fract(u * 2.6 + uTime * 0.32); return c * 0.2 + vec3(0.8, 0.9, 1.0) * pow(f, 5.0) * 2.6 + vec3(0.4, 0.6, 1.0) * 0.12 * tw; }',   // 光の滝(上から下へ)
        '  if (m < 3.5) { float w = 0.5 + 0.5 * sin(a * 3.0 + u * 22.0 - uTime * 1.8); return mix(vec3(1.0, 0.04, 0.06), vec3(1.0, 0.66, 0.18), smoothstep(0.35, 0.65, w)) * (0.7 + 0.45 * tw); }',   // 赤と金の波
        '  float sp = step(0.9, hash(floor(uTime * 11.0) + ph * 977.0));',                                  // シャンパンのきらめき
        '  return c * 0.45 * tw + vec3(1.6, 1.5, 1.3) * sp;',
        '}',
        'void main(){',
        '  vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(-mv.z, 0.1);',
        '  float sz = aInf.x, ph = aInf.y, kd = aInf.z, a = aInf.w, h = position.y - uZ0;',
        '  float on = uOn * smoothstep(uOnH, uOnH - 10.0, h);',
        '  vec3 c;',
        '  if (kd > 2.5 && kd < 3.5) c = aCol * (1.1 + 0.25 * sin(uTime * 3.0 + ph * 6.0)) * (0.6 + 0.6 * step(0.8, hash(floor(uTime * 6.0) + ph * 311.0)));',   // きらめき
        '  else if (kd > 4.5) c = aCol * (1.0 + 0.9 * pow(0.5 + 0.5 * sin(a * 0.9 - uTime * 2.2), 8.0));',
        '  else if (kd > 3.5) c = aCol * (0.7 + 0.3 * sin(uTime * 0.8 + ph * 6.3));',
        '  else c = mix(prog(uPrev, aCol, ph, kd, a, h, aInf.w), prog(uMode, aCol, ph, kd, a, h, aInf.w), uMix);',
        '  c += vec3(1.0, 0.9, 0.75) * uFlash;',
        '  float px = sz * uScale / d;',
        '  vA = on * clamp(px / uMinPx, 0.35, 1.0);',
        '  gl_PointSize = clamp(px * 3.2, uMinPx, uMaxPx); vK = clamp((gl_PointSize - uMinPx) / (5.0 * uMinPx), 0.0, 1.0);',
        '  vCol = c; vFog = smoothstep(uFogN, uFogF, d) * 0.5;',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogC; varying vec3 vCol; varying float vA; varying float vFog; varying float vK;',
        'void main(){',
        '  vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;',
        '  float core = exp(-r2 * mix(1.2, 22.0, vK)), halo = exp(-r2 * mix(1.0, 4.5, vK)) * 0.32 * (1.0 - r2);',
        '  vec3 c = vCol * halo + mix(vCol, vec3(1.0), 0.2) * core * 0.95;',
        '  c = mix(c, uFogC * (core + halo), vFog);',
        '  gl_FragColor = vec4(c * vA * 1.2, 1.0);',
        '}'].join('\n')
    });
    var pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 5; scene.add(pts);
    S.bulbs = POS.length / 3; S.whiteBulbs = NWB;
    // ================= 夜・点灯式・演出 =================
    var EN = D['演出'] || {}, ONS = g(EN, '点灯の秒', 6), MT = g(EN, 'ひとつの演出の秒', 15), ORDER = (EN['順番'] || ['やさしいまたたき']).map(function (nm) { return { 'やさしいまたたき': 0, '虹のらせん': 1, '光の滝': 2, '赤と金の波': 3, 'シャンパンのきらめき': 4 }[nm] || 0; });
    var onT = -1, t = 0, flash = 0, lastNow = 0, tmpV = new THREE.Vector2(), manual = null, starWP = starG.position.clone();
    function night(nv) {
      var was = NIGHT; NIGHT = nv;
      var on = nv < 0.3 ? 0 : nv;
      U.uOn.value = on; pts.visible = on > 0;
      NIGHTFN.forEach(function (f) { f(on); });
      if (T.setLeafGlow) T.setLeafGlow(0.24 * on);      // 電球の光で 葉が あたたかく照らされる
      if (on > 0 && was < 0.3) {
        onT = 0; U.uOnH.value = -10;
        var p = H.getPos ? H.getPos() : null;
        if (p && H.hint && Math.hypot(p.x - CX, p.y - CY) < 700) H.hint(g(D, '点灯の言葉', '🎄 世界一のクリスマスツリー 点灯'));
      } else if (on === 0) { onT = -1; haloM.opacity = rayM.opacity = poolM.opacity = glowSp.material.opacity = 0; }
    }
    function tick(dt) {
      star.rotation.y += dt * 0.12; star2.rotation.y = star.rotation.y;
      if (U.uOn.value === 0) { lastNow = 0; return; }
      var now = performance.now() / 1000; dt = lastNow ? Math.min(2.0, Math.max(0, now - lastNow)) : dt; lastNow = now;
      if (manual) { t = manual.t; onT = manual.on; } else t += dt;
      U.uTime.value = t;
      H.renderer.getDrawingBufferSize(tmpV); U.uScale.value = tmpV.y / (2 * Math.tan(H.camera.fov * Math.PI / 360));
      var pr = H.renderer.getPixelRatio(); U.uMinPx.value = 2.0 * pr; U.uMaxPx.value = 56 * pr;
      if (H.scene.fog && H.scene.fog.color) { U.uFogC.value.copy(H.scene.fog.color); U.uFogN.value = H.scene.fog.near; U.uFogF.value = H.scene.fog.far; }
      // 点灯式: 下から上へ → てっぺんで 星がぱっと光る
      if (onT >= 0) { if (!manual) onT += dt; U.uOnH.value = -10 + (HT + 20) * Math.min(1, onT / ONS); if (onT > ONS && onT - dt <= ONS) flash = 1; }
      flash = Math.max(0, flash - dt * 0.7); U.uFlash.value = flash * 0.35;
      // 演出の切りかえ(2秒かけて まぜる)
      var ceremony = onT >= 0 && onT < ONS + 3, cyc = Math.floor(t / MT), ph = t % MT;
      if (ceremony) { U.uMode.value = 0; U.uPrev.value = 0; U.uMix.value = 1; }
      else { U.uMode.value = ORDER[cyc % ORDER.length]; U.uPrev.value = ORDER[(cyc + ORDER.length - 1) % ORDER.length]; U.uMix.value = Math.min(1, ph / 2.0); }
      // 星・光
      var starOn = U.uOn.value * (onT < 0 ? 1 : clamp((U.uOnH.value - HT) / 10, 0, 1));
      var dS = H.camera.position.distanceTo(starWP), nearK = clamp((dS - 30) / 300, 0.15, 1);
      var nk = clamp((NIGHT - 0.3) / 0.6, 0.18, 1);   // 夕方は 星の光を小さく(木の先をかくさない)
      haloM.opacity = (starOn * (0.8 + 0.12 * Math.sin(t * 1.6)) * (0.4 + 0.6 * nearK) + flash * 0.9) * nk; rayM.opacity = (starOn * 0.6 + flash) * nearK * nk; rayM.rotation = -t * 0.06;
      var hs = (1 + flash * 0.8) * (0.55 + 0.45 * nk); halo.scale.set(SR * 7 * hs, SR * 7 * hs, 1); raySp.scale.set(SR * 9 * hs, SR * 9 * hs, 1);
      var cd = Math.hypot(H.camera.position.x - CX, -H.camera.position.z - CY);
      poolM.opacity = U.uOn.value * clamp(onT < 0 ? 1 : onT / ONS, 0, 1) * 0.55;
      glowSp.material.opacity = U.uOn.value * 0.32 * clamp((cd - 90) / 300, 0, 1) * clamp(onT < 0 ? 1 : onT / ONS, 0, 1);
    }
    // 灯りの柱のリース(緑の輪 + 赤いリボン)
    var WR = new Bld();
    if (g(D, 'リース', '') !== 'なし') (T.posts || []).forEach(function (q) { var la2 = q[3]; WR.add(new THREE.TorusGeometry(0.55, 0.16, 6, 14), M(V(q[0] - Math.cos(la2) * 0.3, q[1] - Math.sin(la2) * 0.3, FZ + 3.6), 0, la2 + Math.PI / 2, 0), col('#1f4d2c')); WR.add(new THREE.BoxGeometry(0.34, 0.3, 0.12), M(V(q[0] - Math.cos(la2) * 0.42, q[1] - Math.sin(la2) * 0.42, FZ + 4.15), 0, la2 + Math.PI / 2, 0), col('#b0102a')); });
    if (WR.p.length) WR.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), true);
    // お正月: 幹に巻く 大きな しめ縄(ねじった わら)と 白い紙垂(しで)
    var SN = D['しめ縄'];
    if (SN) {
      var RW = new Bld(), SHZ = g(SN, '高さ', 7), SRR = g(SN, '太さ', 0.7), STR = [col('#d9bd7a'), col('#c6a55e')], NSG = 72, sa, k3;
      var ropeAt = function (a, off) { var th = a * 9 + off; return P3(a, T.trunkR(a, SHZ) + SRR * 0.9 + Math.cos(th) * SRR * 0.45, SHZ + Math.sin(th) * SRR * 0.45); };
      for (k3 = 0; k3 < 2; k3++) for (sa = 0; sa < NSG; sa++) tubeAdd([ropeAt(sa / NSG * TAU, k3 * Math.PI), ropeAt((sa + 1.15) / NSG * TAU, k3 * Math.PI)], SRR * 0.62, RW, STR[k3]);
      var WP = col('#fbfaf4'), SNN = g(SN, '紙垂の数', 10);
      for (sa = 0; sa < SNN; sa++) for (k3 = 0; k3 < 4; k3++) { var pa = sa / SNN * TAU + (k3 % 2 ? 0.045 : 0), pp3 = P3(pa, T.trunkR(pa, SHZ) + SRR * 1.9, SHZ - SRR - 0.35 - k3 * 0.62); RW.add(new THREE.BoxGeometry(0.62, 0.66, 0.05), M(pp3, 0, pa + Math.PI / 2, 0), WP); }
      RW.mesh(new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }), true);
    }
    function walkFn(x, y) { for (var i = 0; i < GIFTS.length; i++) if (T.inRect(x, y, GIFTS[i])) return false; return null; }
    S.tri = TRI;
    return { night: night, tick: tick, walk: walkFn, U: U, pts: pts,
      dbg: function (tt, ot, mode) { manual = tt === null ? null : { t: tt, on: ot }; if (mode !== undefined) { ORDER = [mode]; } },
      info: function () { return { tri: Math.round(TRI), balls: S.balls, bulbs: S.bulbs, icicles: S.icicles, arches: S.arches }; } };
  } };
  window.OBRA_KAZARI.nenmatsu = { name: '年末', build: KZX.build };
  window.OBRA_KAZARI.oshougatsu = { name: 'お正月', build: KZX.build };
})();
