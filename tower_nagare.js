/* オブラ・エテルナ タワーの「のぼる光」(2026-12-26 ノブさん)
   「大きなタワーのイルミネーションを 年末バージョンに。下から上に流れるようなイメージで、力強く光っている形に。前のイメージとは ちょっと違うイメージで」
   ・地面から 光が集まって 4本の足と幹へ → 幹を 何本もの光の流れが 駆け上がる → てっぺんの光の玉が ひかって、火の粉が 空へ吹き上がる
   ・ふだんは 流れがずっと のぼり続け、十数秒に1回「大きなうねり」が 根もとから てっぺんまで 一気に かけ上がる(回廊の輪・枝も 通りすぎる時に 光る)
   ・色は 下から上へ 変わる(年末 = 赤 → 金 → 白 / お正月 = 紅 → 金 → 白)
   クリスマス版(xmas.js)とは 別の部品。どちらを使うかは tower.js が こよみで決める。数字と色は tower.json の「のぼる光」。
   電球は全部「点」。古い iPhone でも動くよう、新しい書き方は使わない。 */
(function () {
  'use strict';
  window.OBRA_nagare = { build: function (host, A) {
    var THREE = host.THREE, scene = new THREE.Group(), camera = host.camera, renderer = host.renderer, hTerr = host.hTerrain;
    scene.name = 'tower-nagare'; host.scene.add(scene);
    var X = A.cfg || {}, C = A.C, R = A.R, XYh = A.XYh, Z0 = A.Z0, HTOP = A.HTOP, HTIP = A.HTIP, BOUT = A.BOUT, TAU = Math.PI * 2, rr = A.rnd(2027);
    function g(k, d) { return X[k] !== undefined ? X[k] : d; }
    function col(s) { var c = new THREE.Color(s); return [c.r, c.g, c.b]; }
    function lerp(a, b, t) { return a + (b - a) * t; }
    var GR = g('色', ['#ff2a08', '#ff7a12', '#ffb52e', '#ffe2a0', '#fff8ea']).map(col);      // 下 → 上
    function grad(h) { var t = Math.max(0, Math.min(0.9999, h / HTIP)) * (GR.length - 1), i = Math.floor(t), f = t - i; return [lerp(GR[i][0], GR[i + 1][0], f), lerp(GR[i][1], GR[i + 1][1], f), lerp(GR[i][2], GR[i + 1][2], f)]; }

    // 1個 = 位置・色・[大きさ, ばらつき, 種類, 流れの上の高さ]・[流れの番号の ずれ, 流れの速さ, 尾の長さ, 間かく]
    // 種類: 0 = 流れ / 1 = うねりが通る時に光る(回廊・枝・足もと) / 2 = のぼる火の粉 / 3 = てっぺんから 吹き上がる光
    var P = [], CL = [], I = [], F = [];
    function bulb(x, y, z, c, sz, kd, vh, a, b, d, sp) { P.push(x, z, -y); CL.push(c[0], c[1], c[2]); I.push(sz, rr(), kd, vh); F.push(a || 0, b || 0, d || 0, sp || 0.7); }

    // ================= 幹をのぼる 光の流れ =================
    var NS = g('流れの本数', 18), TW = g('ねじれ(回転)', 0.55) * TAU, SP = g('電球の間かく', 0.75), H1 = HTOP - 1.5;
    for (var s = 0; s < NS; s++) {
      var ph = rr(), sp0 = lerp(0.85, 1.25, rr()), ln = lerp(80, 150, rr()), wide = s % 3 === 0, nl = wide ? 5 : 3;
      for (var k = 0; k < nl; k++) {
        var o = k - (nl - 1) / 2, mid = Math.abs(o) < 0.6, step = SP * (mid ? 1 : 1.5);
        for (var h = 2; h < H1; h += step) {
          var th = s / NS * TAU + TW * h / HTOP + 0.05 * Math.sin(h * 0.02 + s), r = R(th, h) + 0.95;
          th += o * 0.62 / Math.max(2, r); var p = XYh(th, r, h);
          bulb(p[0], p[1], Z0 + h, grad(h), mid ? (wide ? 0.95 : 0.75) : 0.45, 0, h - Math.abs(o) * 5, ph, sp0, ln, step);
        }
      }
    }
    // とがり先: 3本の流れが てっぺんへ まきつく
    for (s = 0; s < 3; s++) for (h = H1; h < HTIP - 1; h += 0.4) { var t = (h - H1) / (HTIP - H1), c = C(h), w = (h < HTOP + 10 ? 5.5 : 4.2 * (1 - t) + 0.4) / 2 + 0.6, a = s / 3 * TAU + h * 0.22; if (h < HTOP + 9) w = lerp(R(a, H1), 3, (h - H1) / 11); bulb(c[0] + Math.cos(a) * w, c[1] + Math.sin(a) * w, Z0 + h, grad(h), 0.6, 0, h, s / 3, 1.1, 90, 0.4); }

    // ================= 4本の足: 下から 光が まきつきながら のぼる =================
    (A.subs || []).forEach(function (S2, si) {
      for (var q = 0; q < 4; q++) for (var h = S2.h0 + 0.6; h < S2.h1 - 0.3; h += 0.42) {
        var c2 = S2.at(h), a = si * 1.3 + q / 4 * TAU + (h - S2.h0) * 0.09, rl = c2[2] * (1 + 0.12 * Math.cos(2 * a)) + 0.5;
        bulb(c2[0] + Math.cos(a) * rl, c2[1] + Math.sin(a) * rl, Z0 + h, grad(h * 0.6), 0.5, 0, h, si * 0.23 + q * 0.25, 1, 70, 0.5);
      }
    });
    // ================= 足もと: まわりの地面から 光が 根もとへ 集まる =================
    var GN = g('地面の線の数', 26), GRD = g('地面の広さ', 62);
    for (s = 0; s < GN; s++) {
      var ga = s / GN * TAU + 0.05, r0 = R(ga, 0) + 2.5;
      for (var d = 0; d < GRD; d += 0.8) {
        var gx = A.TX + Math.cos(ga + d * 0.004) * (r0 + d), gy = A.TY + Math.sin(ga + d * 0.004) * (r0 + d), gzz = hTerr(gx, gy);
        if (gzz < 1 || Math.abs(gzz - Z0) > 9) continue;
        bulb(gx, gy, gzz + 0.14, grad(0), 0.34 * (1 - d / GRD * 0.5), 0, -d * 0.9, (s % 5) * 0.2, 0.9, 45, 0.9);
      }
    }
    // ================= 回廊: うねりが通ると 輪が ぱっと光る =================
    (A.floors || []).forEach(function (f) {
      if (f.i === 0) return;
      var N = 200, L = 0, prev = null, acc = 0;
      for (var i = 0; i <= N; i++) {
        var a = i / N * TAU, r = R(a, f.h) + BOUT + 0.2, p = XYh(a, r, f.h);
        if (prev) {
          var dl = Math.hypot(p[0] - prev[0], p[1] - prev[1]);
          while (acc < dl) { var t = acc / dl, x = lerp(prev[0], p[0], t), y = lerp(prev[1], p[1], t); if (!A.nearGap(f, a, r)) bulb(x, y, f.z - 0.5, grad(f.h), 0.5, 1, f.h, 0, 0, 0, 0.7);
            acc += 0.7; }
          acc -= dl;
        }
        prev = p;
      }
    });
    // ================= 枝と広場: 幹から 先へ 光が走る =================
    (A.branches || []).forEach(function (B) {
      [-1, 1].forEach(function (sd) {
        var wp = B.pts, wh = B.hs, run = 0;
        for (var k = 1; k < wp.length; k++) {
          var a = wp[k - 1], b = wp[k], dx = b[0] - a[0], dy = b[1] - a[1], Ls = Math.hypot(dx, dy) || 1, n = Math.max(1, Math.round(Ls / 0.55));
          for (var j = 0; j < n; j++) { var t = j / n, zz = lerp(wh[k - 1], wh[k], t); bulb(a[0] + dx * t - dy / Ls * 2.44 * sd, a[1] + dy * t + dx / Ls * 2.44 * sd, zz + 1.18, grad(zz - Z0), 0.26, 0, zz - Z0 + (run + Ls * t) * 0.8, 0.3, 1, 60, 0.55); }
          run += Ls;
        }
      });
    });
    (A.districts || []).forEach(function (D) {
      var F2 = D.F, per = D.poly;
      for (var i = 0; i < per.length; i++) {
        var a = per[i], b = per[(i + 1) % per.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.round(L / 0.55);
        for (var j = 0; j < n; j++) { var x = lerp(a[0], b[0], j / n), y = lerp(a[1], b[1], j / n), dx = x - F2.cx, dy = y - F2.cy, v = -dx * F2.s + dy * F2.c + F2.d / 2; if (v < 0.8) continue; bulb(x, y, D.z + 1.15, grad(D.z - Z0), 0.26, 1, D.z - Z0 + v * 0.9, 0, 0, 0, 0.55); }
      }
      // 広場の通りの上: まっすぐな光の線が 奥へ走る(前の ジグザグの飾りは やめた)
      var hgt = D.row ? 5.2 : 6.6, half = D.lane / 2 - 0.9;
      [-half, 0, half].forEach(function (u) { for (var v = 1.5; v < D.Ld - 1.5; v += 0.5) { var q = F2.P(u, v, hgt - (u ? 0 : -0.5)); bulb(q.x, -q.z, q.y, grad(D.z - Z0), 0.24, 0, D.z - Z0 + v * 1.2, 0.5, 1, 50, 0.5); } });
    });
    // ================= のぼる火の粉・てっぺんから吹き上がる光 =================
    var NF = g('火の粉の数', 2200);
    for (s = 0; s < NF; s++) { h = rr() * HTOP * 0.92; a = rr() * TAU; var r3 = R(a, h) + 1.5 + rr() * rr() * 16, p3 = XYh(a, r3, h); bulb(p3[0], p3[1], Z0 + h, grad(h), 0.5 + rr() * 0.6, 2, h, 40 + rr() * 90, 0.12 + rr() * 0.2, 0, 2); }
    var tipC = C(HTIP), TO = X['てっぺん'] || {}, SR = TO['大きさ'] || 8, TZ = Z0 + HTIP + SR * 0.9;
    var NB2 = g('吹き上がる光の数', 700);
    for (s = 0; s < NB2; s++) { a = rr() * TAU; var vh = Math.pow(rr(), 1.4) * 30, vz = 34 + rr() * 42; bulb(tipC[0], tipC[1], TZ, s % 3 ? GR[GR.length - 1] : GR[Math.max(0, GR.length - 3)], 0.7 + rr() * 0.6, 3, HTIP, Math.cos(a) * vh, vz, Math.sin(a) * vh, 2); }

    // ================= てっぺんの 光の玉 =================
    var topG = new THREE.Group(); topG.position.set(tipC[0], TZ, -tipC[1]); scene.add(topG);
    var topM = new THREE.MeshStandardMaterial({ color: new THREE.Color(TO['色'] || '#ffc860'), metalness: 0.45, roughness: 0.35, emissive: new THREE.Color(TO['光の色'] || '#ffb040'), emissiveIntensity: 0.15 });
    topG.add(new THREE.Mesh(new THREE.IcosahedronGeometry(SR * 0.62, 3), topM));
    var ringM = new THREE.MeshStandardMaterial({ color: 0xe8c060, metalness: 0.8, roughness: 0.3, emissive: 0xffc040, emissiveIntensity: 0.1 });
    [0, 1].forEach(function (i) { var m = new THREE.Mesh(new THREE.TorusGeometry(SR * 0.86, SR * 0.035, 6, 40), ringM); m.rotation.set(i ? 1.2 : 1.9, i ? 0.4 : -0.3, 0); topG.add(m); });
    function radTex(st) { var cv = document.createElement('canvas'); cv.width = cv.height = 128; var x = cv.getContext('2d'), gr = x.createRadialGradient(64, 64, 0, 64, 64, 64); st.forEach(function (q) { gr.addColorStop(q[0], 'rgba(255,255,255,' + q[1] + ')'); }); x.fillStyle = gr; x.fillRect(0, 0, 128, 128); var t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; return t; }
    var haloT = radTex([[0, 1], [0.12, 0.6], [0.4, 0.15], [1, 0]]), glowT = radTex([[0, 1], [0.35, 0.35], [1, 0]]), HALO = TO['光のにじみ'] || 120;
    var haloM = new THREE.SpriteMaterial({ map: haloT, color: new THREE.Color(TO['にじみの色'] || '#ffd890'), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: false }), halo = new THREE.Sprite(haloM); topG.add(halo);
    // 幹を包む やわらかい光(うねりが通ると 強くなる)
    var GLOWS = [], GA = g('幹のにじみ', 0.5);
    for (h = 20; h <= HTOP + 40; h += 50) { var gc = C(Math.min(h, HTIP)), cc = grad(h), gs = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowT, color: new THREE.Color(cc[0], cc[1], cc[2]), blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: true })); gs.userData.h = h; gs.position.set(gc[0], Z0 + h, -gc[1]); gs.scale.set(190, 180, 1); gs.renderOrder = 4; gs.visible = false; scene.add(gs); GLOWS.push(gs); }

    // ================= 1つの「点の群れ」 =================
    var geo = new THREE.BufferGeometry(), NBULB = P.length / 3;
    geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('aCol', new THREE.Float32BufferAttribute(CL, 3));
    geo.setAttribute('aInf', new THREE.Float32BufferAttribute(I, 4)); geo.setAttribute('aFlo', new THREE.Float32BufferAttribute(F, 4));
    P = CL = I = F = null;
    var U = { uTime: { value: 0 }, uScale: { value: 800 }, uOn: { value: 0 }, uOnH: { value: -120 }, uZ0: { value: Z0 }, uSur: { value: -1e4 }, uTop: { value: 99 }, uV: { value: g('流れの速さ', 85) }, uMinPx: { value: 1.5 }, uMaxPx: { value: 80 },
      uFogC: { value: new THREE.Color(0x0c1530) }, uFogN: { value: 260 }, uFogF: { value: 2200 } };
    var mat = new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uTime, uScale, uOn, uOnH, uZ0, uSur, uTop, uV, uMinPx, uMaxPx, uFogN, uFogF;',
        'attribute vec3 aCol; attribute vec4 aInf; attribute vec4 aFlo;',
        'varying vec3 vCol; varying float vA; varying float vFog; varying float vK;',
        'void main(){',
        '  vec3 p = position; float sz = aInf.x, ph = aInf.y, kd = aInf.z, vh = aInf.w, b = 0.0, hot = 0.0, sp = aFlo.w;',
        '  float ds = uSur - vh; float sur = ds > 0.0 ? exp(-ds / 95.0) : exp(ds / 5.0);',           // 大きなうねり: 前は するどく、うしろに 長い尾
        '  if (kd < 0.5) { float x = fract((uTime * uV * aFlo.y - vh) / aFlo.z + aFlo.x); float tail = pow(1.0 - x, 3.2);',      // 頭が上・尾が下
        '    b = 0.13 + 0.05 * sin(uTime * (1.0 + ph * 2.0) + ph * 40.0) + 1.25 * tail; hot = pow(1.0 - x, 14.0) + sur; b += sur * 1.7; sz *= 0.85 + 0.5 * tail + 0.7 * sur; }',
        '  else if (kd < 1.5) { b = 0.32 + 0.08 * sin(uTime * 1.7 + ph * 40.0) + 1.9 * sur; hot = sur; sz *= 1.0 + 0.8 * sur; }',
        '  else if (kd < 2.5) { float f = fract(uTime * aFlo.y + ph); p.y += f * aFlo.x; p.x += sin(uTime * 1.3 + ph * 30.0) * 3.0 * f; p.z += cos(uTime * 1.1 + ph * 21.0) * 3.0 * f; b = 1.1 * sin(f * 3.14159) + sur; }',
        '  else { float t = uTop - ph * 0.7; if (t > 0.0 && t < 4.5) { p += vec3(aFlo.x * t, aFlo.y * t - 7.5 * t * t, aFlo.z * t); b = 1.8 * exp(-t * 0.75) * step(0.02, t); hot = exp(-t * 2.0); } }',
        '  float on = uOn * (kd > 2.5 ? 1.0 : smoothstep(uOnH, uOnH - 25.0, vh));',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = max(-mv.z, 0.1), px = sz * uScale / d;',
        '  vA = on * clamp(px / uMinPx, 0.55, 1.0) * clamp(sp * uScale / d / uMinPx, 0.42, 1.0); if (b < 0.002) vA = 0.0;',
        '  gl_PointSize = clamp(px * 3.2, uMinPx, uMaxPx); vK = clamp((gl_PointSize - uMinPx) / (5.0 * uMinPx), 0.0, 1.0);',
        '  vCol = mix(aCol, vec3(1.0, 0.95, 0.85), clamp(hot, 0.0, 1.0) * 0.55) * b; vFog = smoothstep(uFogN, uFogF, d) * 0.45;',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogC; varying vec3 vCol; varying float vA; varying float vFog; varying float vK;',
        'void main(){',
        '  vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0 || vA < 0.003) discard;',
        '  float core = exp(-r2 * mix(1.2, 20.0, vK)), halo = exp(-r2 * mix(1.0, 4.2, vK)) * 0.34 * (1.0 - r2);',
        '  vec3 c = vCol * halo + mix(vCol, vec3(dot(vCol, vec3(0.34))), 0.12) * core;',
        '  c = mix(c, uFogC * (core + halo) * 0.4, vFog);',
        '  gl_FragColor = vec4(c * vA * 1.7, 1.0);',
        '}'].join('\n')
    });
    var pts = new THREE.Points(geo, mat); pts.frustumCulled = false; pts.visible = false; pts.renderOrder = 5; scene.add(pts);

    // ================= 光の衣: 幹と足の表面を そのまま流れる 太い光(遠くからも 力強く見えるように) =================
    // 1枚の うすい皮。横 = 流れの番号・縦 = 高さ。光の計算は 画面の点ごと なので 三角形は少ない。すぐ近くでは うすくする(まぶしくないように)
    var KP = [], KC = [], KU = [], KI = [];
    function skin(nh, na, posAt, hAt, bands, twist, seed) {
      var base = KP.length / 3;
      for (var i = 0; i <= nh; i++) for (var j = 0; j <= na; j++) { var h = hAt(i / nh), a = j / na * TAU, p = posAt(a, h), c = grad(h); KP.push(p[0], p[2], -p[1]); KC.push(c[0], c[1], c[2]); KU.push(j / na * bands - twist * bands * h / HTOP, h, seed, bands); }
      for (i = 0; i < nh; i++) for (j = 0; j < na; j++) { var q = base + i * (na + 1) + j; KI.push(q, q + 1, q + na + 2, q, q + na + 2, q + na + 1); }
    }
    skin(150, 72, function (a, h) { var p = XYh(a, R(a, h) + 0.55, h); return [p[0], p[1], Z0 + h]; }, function (t) { return 1 + (H1 - 1) * t; }, g('太い流れの本数', 14), g('ねじれ(回転)', 0.55), 0);
    (A.subs || []).forEach(function (S2, si) {
      skin(Math.round((S2.h1 - S2.h0) / 4), 14, function (a, h) { var c = S2.at(h), rl = c[2] * (1 + 0.12 * Math.cos(2 * a)) + 0.4; return [c[0] + Math.cos(a) * rl, c[1] + Math.sin(a) * rl, Z0 + h]; }, function (t) { return lerp(S2.h0 + 0.5, S2.h1 - 0.5, t); }, 3, 2.2, 31 + si * 7);
    });
    var kg = new THREE.BufferGeometry();
    kg.setAttribute('position', new THREE.Float32BufferAttribute(KP, 3)); kg.setAttribute('aCol', new THREE.Float32BufferAttribute(KC, 3)); kg.setAttribute('aU', new THREE.Float32BufferAttribute(KU, 4)); kg.setIndex(KI); KP = KC = KU = KI = null;
    var KM = new THREE.ShaderMaterial({ uniforms: { uTime: U.uTime, uOn: U.uOn, uOnH: U.uOnH, uSur: U.uSur, uV: U.uV, uK: { value: g('光の衣の強さ', 2.9) }, uFogN: U.uFogN, uFogF: U.uFogF }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
      vertexShader: 'attribute vec3 aCol; attribute vec4 aU; varying vec3 vC; varying vec4 vU; varying float vD; void main(){ vC = aCol; vU = aU; vec4 mv = modelViewMatrix * vec4(position, 1.0); vD = -mv.z; gl_Position = projectionMatrix * mv; }',
      fragmentShader: ['precision highp float; uniform float uTime, uOn, uOnH, uSur, uV, uK, uFogN, uFogF; varying vec3 vC; varying vec4 vU; varying float vD;',
        'float hs(float n){ return fract(sin(n * 12.9898 + 4.1414) * 43758.5453); }',
        'void main(){',
        '  float b = floor(vU.x), x = fract(vU.x) - 0.5, id = mod(b, vU.w) + vU.z, h = vU.y;',
        '  float sp = 0.8 + 0.5 * hs(id), ln = 130.0 + 90.0 * hs(id + 9.0);',
        '  x += 0.10 * sin(h * 0.045 + id * 2.1);',                                                        // 流れが すこし うねる
        '  float f = fract((uTime * uV * sp - h) / ln + hs(id + 3.0)), tail = pow(1.0 - f, 2.6);',        // 頭が上・尾が下
        '  float core = exp(-x * x * 210.0), wide = exp(-x * x * 26.0), edge = smoothstep(0.5, 0.36, abs(x));',
        '  float ds = uSur - h, sur = ds > 0.0 ? exp(-ds / 95.0) : exp(ds / 5.0);',
        '  float e = core * (0.22 + 1.5 * tail) + wide * edge * (0.13 + 0.85 * tail) + sur * (0.6 + 1.1 * wide);',
        '  vec3 c = mix(vC, vec3(1.0, 0.95, 0.84), clamp(core * tail * tail * 0.75 + sur * wide * 0.5, 0.0, 0.85));',
        '  float nr = mix(0.22, 1.0, smoothstep(8.0, 70.0, vD)), on = uOn * smoothstep(uOnH, uOnH - 25.0, h);',
        '  gl_FragColor = vec4(c * e * nr * on * uK * (1.0 - 0.35 * smoothstep(uFogN, uFogF, vD)), 1.0);',
        '}'].join('\n') });
    var kmesh = new THREE.Mesh(kg, KM); kmesh.frustumCulled = false; kmesh.visible = false; kmesh.renderOrder = 4; scene.add(kmesh);

    // ================= 夜・動き =================
    var ONS = g('点灯の秒', 6), CYC = g('うねりの間かく(秒)', 12), RISE = g('うねりが のぼる秒', 4.6), nightN = 0, onT = -1, t = 0, lastNow = 0, tmpV = new THREE.Vector2(), manual = null, TOPH = HTIP + 20;
    function night(nv) {
      var was = nightN; nightN = nv; var on = nv < 0.3 ? 0 : nv;
      U.uOn.value = on; pts.visible = kmesh.visible = on > 0; topM.emissiveIntensity = 0.15 + 1.3 * on; ringM.emissiveIntensity = 0.1 + 0.9 * on; GLOWS.forEach(function (q) { q.visible = on > 0; });
      if (on > 0 && was < 0.3) {
        onT = 0; t = 0; U.uOnH.value = -120;
        var p = host.getPos ? host.getPos() : null;
        if (p && host.hint && X['ヒント'] && Math.hypot(p.x - A.TX, p.y - A.TY) < 1800) host.hint(X['ヒント']);
      } else if (on === 0) { onT = -1; haloM.opacity = 0; GLOWS.forEach(function (q) { q.material.opacity = 0; }); }
    }
    function tick(dt) {
      topG.rotation.y += dt * 0.35;
      if (U.uOn.value === 0) { lastNow = 0; return; }
      var now = performance.now() / 1000; dt = lastNow ? Math.min(2.0, Math.max(0, now - lastNow)) : dt; lastNow = now;
      if (manual) { t = manual.t; onT = manual.on; } else { t += dt; if (onT >= 0) onT += dt; }
      U.uTime.value = t;
      renderer.getDrawingBufferSize(tmpV); U.uScale.value = tmpV.y / (2 * Math.tan(camera.fov * Math.PI / 360));
      var pr = renderer.getPixelRatio(); U.uMinPx.value = 2.0 * pr; U.uMaxPx.value = 72 * pr;
      var fg = host.scene.fog; if (fg && fg.color) { U.uFogC.value.copy(fg.color); U.uFogN.value = fg.near; U.uFogF.value = fg.far; }
      // 大きなうねり: はじめ ゆっくり → だんだん速く(力をためて かけ上がる)。はじめの1回が 点灯式
      var c = t % CYC, rs = t < CYC ? ONS : RISE, u = Math.min(1, c / rs), hS = -70 + (TOPH + 70) * Math.pow(u, 1.55);
      U.uSur.value = u < 1 ? hS : TOPH + (c - rs) * 260; U.uOnH.value = t < CYC ? (u < 1 ? hS + 12 : 1e4) : 1e4;
      U.uTop.value = c > rs ? c - rs : 99;
      var flash = c > rs ? Math.exp(-(c - rs) * 1.3) : 0, lit = t < rs ? 0 : 1, nearK = Math.min(1, Math.max(0.1, (camera.position.distanceTo(topG.position) - 60) / 500));
      haloM.opacity = U.uOn.value * Math.min(1, (0.42 * lit + flash) * (0.35 + 0.65 * nearK)); var hs = HALO * (1 + flash * 1.4); halo.scale.set(hs, hs, 1);
      topM.emissiveIntensity = 0.15 + U.uOn.value * (0.9 * lit + 1.6 * flash);
      var cd = Math.hypot(camera.position.x - A.TX, -camera.position.z - A.TY), gA = U.uOn.value * GA * Math.min(1, Math.max(0, (cd - 120) / 400));
      GLOWS.forEach(function (q) { var d = U.uSur.value - q.userData.h, w = d > 0 ? Math.exp(-d / 110) : Math.exp(d / 30); q.material.opacity = gA * (U.uOnH.value > q.userData.h ? 1 : 0) * (0.6 + 1.9 * w); });
    }
    return { night: night, tick: tick, count: NBULB, points: pts, star: topG,
      dispose: function () { host.scene.remove(scene); scene.traverse(function (o) { if (o.geometry && !o.isSprite) o.geometry.dispose(); if (o.material) o.material.dispose(); }); haloT.dispose(); glowT.dispose(); },
      dbg: function (tt, ot) { manual = tt === null ? null : { t: tt, on: ot }; }, info: function () { return { bulbs: NBULB, on: U.uOn.value, sur: U.uSur.value }; } };
  } };
})();
