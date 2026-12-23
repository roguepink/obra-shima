/* 手のひらの山 ── 2026-11-30 ノブさん
   「遠くに見える山の形は富士山をモチーフにしていい。ただ形は似たような形にしたくなくて、
     手のひらを上に向けて、指を5本 上に立てている感じに。色合いは富士山をイメージして」
   ・広い手のひらの台の上に、5本の高い峰がまっすぐ上に立つ(中指がいちばん高い・親指は低めで横に離れ、頭が富士山のように平ら・小指は細くとがる)
   ・色は富士山: 自然な灰茶の山肌(2026-12-24 ノブさん: 紫に見えるので直した)・白い雪の帽子・尾根にそって下へのびる雪のすじ・ふもとは青いかすみと雲の海
   ・時間で色が変わる: 昼=灰茶の岩と白 / 夕方=雪がピンクとオレンジに染まる(紅富士) / 夜=月明かりの灰白の雪
   ・遠くても霧で消えないように、山には霧をかけず(fog:false)、自分で「かすみ」の色をまぜる(ふもとほど濃い)
   ・西の浜から見て、夕日(226°・高さ3.2°)が 人さし指と親指のあいだに沈むように置いた
   数字は 設計図 sekkeizu/machi/yama.json。古い iPhone でも動くように、昔の書き方(var・function)だけで書く。 */
(function () {
  'use strict';
  var D2R = Math.PI / 180;
  var H = null, THREE = null, Y = null;
  var mesh = null, clouds = null, MU = null, CU = null, curTime = 'day';

  // ---------- 小さな道具 ----------
  function smax(a, b, k) { var d = a - b; return (a + b + Math.sqrt(d * d + k * k)) / 2; }   // なめらかに つなぐ「大きいほう」
  function sstep(a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); }
  function hash(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
  function vnoise(x, y) {      // なめらかな でこぼこ(0〜1)
    var i = Math.floor(x), j = Math.floor(y), fx = x - i, fy = y - j;
    var ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
    var a = hash(i, j), b = hash(i + 1, j), c = hash(i, j + 1), d = hash(i + 1, j + 1);
    return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
  }
  function fbm(x, y) { return vnoise(x, y) * 0.5 + vnoise(x * 2.03 + 5.1, y * 2.03 + 1.7) * 0.3 + vnoise(x * 4.1 + 2.3, y * 4.1 + 9.2) * 0.2; }

  // ---------- 山の形(高さ) ----------
  //  s = 浜から見て右へ(m)、t = 浜から見て奥へ(m)
  function makeHeight() {
    var F = Y['指'], P = Y['手のひら'], WR = Y['手首のふくらみ'], SK = Y['すそ野'];
    F.forEach(function (f, i) { f.i = i; f.lean = (f['横'] - P['横']) / Math.max(1, Math.abs(f['横'] - P['横'])) * (f['かたむき'] || 0); });
    // 1本の指の高さ。ox = 柱の中心を横にずらす量(上ほど外へ かたむけるため)
    function finger(f, s, t, ox, fine) {
      var ds = s - f['横'] - ox, dt = t - f['奥'];
      var r = Math.sqrt(ds * ds / (f['太さ'] * f['太さ']) + dt * dt / (f['奥行き'] * f['奥行き']));
      if (r > 3.2) return { h: 0, r: r };
      var th = Math.atan2(dt, ds), cth = Math.cos(th), sth = Math.sin(th);    // 角度は 円の上の点にして使う(ぐるっと回ってもつなぎ目が出ないように)
      if (fine) {
        r *= 1 + 0.16 * (vnoise(cth * 1.4 + f.i * 13 + r * 1.3, sth * 1.4 - r * 1.1) - 0.5) + 0.06 * (vnoise(cth * 4 + f.i * 3 + r * 3, sth * 4 + r * 2) - 0.5);   // 柱のふちを いびつに
        if (f['形'] !== '平ら') {
          r *= 1 + 0.05 * Math.sin(th * 9 + f.i * 2 + 2.5 * vnoise(cth * 2 + f.i, sth * 2));      // 岩の柱の たてのひだ
          var g0 = r < 1 ? Math.pow(1 - Math.pow(r, 1.6), 0.62) : 0;                             // だいたいの高さ(0〜1)
          r *= 1 + 0.16 * (vnoise(g0 * 7 + f.i * 5, cth * 0.8 + sth * 0.6 + f.i) - 0.5);          // 高さごとに 太さを変える(岩の段・くびれ)
        }
        else r *= 1 + 0.035 * Math.sin(th * 16 + 3 * vnoise(cth * 3, sth * 3 + f.i));                                   // 富士山のような すそのひだ
      }
      var fh, H0 = f['高さ'];
      if (f['形'] === 'とがる') fh = r < 1 ? H0 * Math.pow(1 - Math.pow(r, 1.3), 1.05) : 0;                         // 細くとがる
      else if (f['形'] === '平ら') {
        fh = r < 1 ? H0 * Math.pow(1 - r, 1.6) : 0;                                                                   // 富士山のような、すそがそり返って広がる形
        var top = f['平らな頭'] + 16 * Math.sin(th * 5) + 10 * Math.sin(th * 9 + 1);
        if (fh > top) fh = top + (fh - top) * 0.05;                                                                    // いびつに平らな頭
        if (r < 0.09) fh -= (0.09 - r) * 900;                                                                          // 小さな火口
      } else fh = r < 1 ? H0 * Math.pow(1 - Math.pow(r, 1.6), 0.62) : 0;                                            // 太い岩の柱(横は切り立ち、頭は少しとがる)
      fh += H0 * (typeof f['肩'] === 'number' ? f['肩'] : 0.3) * Math.exp(-Math.pow(r / 1.55, 2));                  // 指の根もと(手のひらへつながる肩)
      if (fine && f['形'] !== '平ら') {
        fh += 80 * (fbm(s / 140 + f.i * 7, fh / 160) - 0.5) * Math.min(1, fh / H0 * 1.5);                         // 岩の段・でっぱり
        if (fh > H0 * 0.8) fh += 70 * (vnoise(ds / 70 + f.i * 9, dt / 70) - 0.5) * (fh / H0 - 0.8) * 5;          // 頭の ぎざぎざ
      }
      return { h: fh, r: r };
    }
    return function (s, t) {
      var dsP = s - P['横'], dtP = t - P['奥'];
      var q = Math.pow(Math.abs(dsP) / P['横の広さ'], 4) + Math.pow(Math.abs(dtP) / P['奥の広さ'], 2);
      var palm = P['高さ'] * Math.exp(-2.3 * Math.pow(q, 1.2));                                    // 手のひら: 上は広く平ら、ふちで下がる
      var rS = Math.sqrt(dsP * dsP + dtP * dtP);
      var skirt = SK['高さ'] * Math.exp(-Math.pow(rS / SK['広さ'], 1.5));                        // すそ野
      var dw = Math.hypot(s - WR['横'], t - WR['奥']);
      var wrist = WR['高さ'] * Math.exp(-Math.pow(dw / WR['広さ'], 2));                         // 手首のふくらみ(手前)
      var h = smax(palm + skirt, wrist + skirt * 0.5, 160), best = -1, bf = null;
      for (var k = 0; k < F.length; k++) {
        var f = F[k];
        if (Math.abs(s - f['横']) > f['太さ'] * 3.4 + 300 || Math.abs(t - f['奥']) > f['奥行き'] * 3.4) continue;
        var ox = 0;
        if (f.lean) { var e = finger(f, s, t, 0, false); ox = f.lean * Math.min(1, e.h / f['高さ']); }   // 上ほど 外へ かたむく(指を広げた感じ)
        var fh = finger(f, s, t, ox, true).h;
        if (fh > best) { best = fh; bf = f; }
        h = smax(h, fh, 140);
      }
      // 岩のでこぼこ
      h += 26 * (fbm(s / 210, t / 210) - 0.5) + 10 * (vnoise(s / 55, t / 55) - 0.5);
      return { h: h, f: bf, fh: best };
    };
  }

  function build() {
    var T0 = Date.now(), A = Y['置き場所'], az = A['方角'] * D2R, V0 = A['見る所'], DIST = A['きょり'];
    var Dx = Math.sin(az), Dy = Math.cos(az), Rx = Math.cos(az), Ry = -Math.sin(az);
    var cx = V0[0] + Dx * DIST, cy = V0[1] + Dy * DIST;
    function toW(s, t) { return [cx + s * Rx + t * Dx, cy + s * Ry + t * Dy]; }
    var hf = makeHeight(), STEP = Y['細かさ'] || 24;
    var s0 = -3500, s1 = 4300, t0 = -2600, t1 = 2600;
    var NS = Math.round((s1 - s0) / STEP) + 1, NT = Math.round((t1 - t0) / STEP) + 1;
    var N = NS * NT, P = new Float32Array(N * 3), HH = new Float32Array(N), FI = new Int8Array(N), FR = new Float32Array(N), LS = new Float32Array(N * 2);
    for (var j = 0; j < NT; j++) for (var i = 0; i < NS; i++) {
      var s = s0 + i * STEP, t = t0 + j * STEP, k = j * NS + i, r = hf(s, t), w = toW(s, t);
      var ef = Math.min(sstep(s0, s0 + 700, s), sstep(s1, s1 - 700, s), sstep(t0, t0 + 700, t), sstep(t1, t1 - 700, t));   // 四角のふちは 海の下へ しずめる(ふちが見えないように)
      var h = Math.max((r.h - 8) * ef - 40 * (1 - ef), -30);
      P[k * 3] = w[0]; P[k * 3 + 1] = h; P[k * 3 + 2] = -w[1];
      HH[k] = h; FI[k] = r.f ? r.f.i : -1; FR[k] = r.f ? r.fh / r.f['高さ'] : 0; LS[k * 2] = s; LS[k * 2 + 1] = t;
    }
    var idx = [];
    for (j = 0; j < NT - 1; j++) for (i = 0; i < NS - 1; i++) {
      var a = j * NS + i, b = a + 1, c = a + NS, d = c + 1;
      if (HH[a] < -5 && HH[b] < -5 && HH[c] < -5 && HH[d] < -5) continue;    // 海の下にしずんだ所は描かない
      idx.push(a, b, d, a, d, c);
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(P, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    // 雪と岩の色合い(点ごとに決めておく。色そのものは時間ごとに shader で)
    var NR = g.attributes.normal.array, SN = new Float32Array(N), TN = new Float32Array(N);
    var F = Y['指'];
    for (k = 0; k < N; k++) {
      var h2 = HH[k], ny = NR[k * 3 + 1], ls = LS[k * 2], lt = LS[k * 2 + 1];
      var thg = Math.atan2(lt + 3000, ls);                                    // 山の手前の下から見た角度(雪のすじを たてに流すため)
      var st = vnoise(thg * 40, h2 / 300), st2 = vnoise(thg * 75 + 3, h2 / 170);
      var flat = sstep(0.4, 0.7, ny + 0.3 * (st - 0.5));
      var hk = sstep(380, 780, h2 + 260 * (st - 0.5));
      var snowA = hk * flat;                                                   // ゆるい所に つもる雪
      var ff = FI[k] >= 0 ? F[FI[k]] : null, fTop = ff ? (ff['平らな頭'] || ff['高さ']) : 1, c0 = ff ? (ff['雪の帽子'] || 0.74) : 2;
      var cap = ff ? sstep(c0, c0 + 0.12, h2 / fTop + 0.1 * (st2 - 0.5)) * sstep(0.06, 0.28, ny) : 0;   // 頭の白い帽子
      var snowB = sstep(0.6, 0.74, st2) * sstep(220, 600, h2) * sstep(0.22, 0.45, ny);    // 下へのびる雪のすじ
      var snowC = ff ? sstep(0.66, 0.8, vnoise(thg * 160 + 7, h2 / 120)) * sstep(c0 - 0.4, c0, h2 / fTop) * sstep(0.1, 0.26, ny) : 0;   // 切り立った指の、たての溝に残る雪
      var cliff = 1 - sstep(0.05, 0.22, ny);                                   // 切り立った がけは 雪がのらない
      SN[k] = Math.max(0, Math.min(1, Math.max(snowA, cap, snowB * 0.9, snowC * 0.85) * (1 - cliff * 0.85)));
      TN[k] = Math.max(0, Math.min(1, 0.55 * fbm(ls / 260, lt / 260) + 0.45 * vnoise(thg * 120, h2 / 70)));
    }
    g.setAttribute('aSnow', new THREE.BufferAttribute(SN, 1));
    g.setAttribute('aTone', new THREE.BufferAttribute(TN, 1));
    MU = {
      rock: { value: new THREE.Color() }, rock2: { value: new THREE.Color() }, snowTop: { value: new THREE.Color() }, snowLow: { value: new THREE.Color() }, snowShade: { value: new THREE.Color() },
      lDir: { value: new THREE.Vector3(0, 1, 0) }, lit: { value: 0.6 }, amb: { value: 0.5 }, hazeCol: { value: new THREE.Color() }, haze: { value: 0.2 },
      rimCol: { value: new THREE.Color() }, rimK: { value: 0 }, sunDir: { value: new THREE.Vector3() }, topH: { value: 2150 },
      hAx: { value: new THREE.Vector2(Rx, -Ry) }      // 浜から見て 横の向き(three.js の x・z)
    };
    var mat = new THREE.ShaderMaterial({
      uniforms: MU, fog: false,
      vertexShader: [
        'attribute float aSnow; attribute float aTone; varying float vS; varying float vT; varying vec3 vN; varying vec3 vW;',
        'void main(){ vS = aSnow; vT = aTone; vN = normal; vW = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }'].join('\n'),
      fragmentShader: [
        'uniform vec3 rock; uniform vec3 rock2; uniform vec3 snowTop; uniform vec3 snowLow; uniform vec3 snowShade; uniform vec3 lDir; uniform float lit; uniform float amb;',
        'uniform vec3 hazeCol; uniform float haze; uniform vec3 rimCol; uniform float rimK; uniform vec3 sunDir; uniform float topH;',
        'uniform vec2 hAx; varying float vS; varying float vT; varying vec3 vN; varying vec3 vW;',
        'float hs(vec2 p){ vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }',
        'float vn(vec2 p){ vec2 i = floor(p); vec2 f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);',
        '  return mix(mix(hs(i), hs(i + vec2(1.0, 0.0)), u.x), mix(hs(i + vec2(0.0, 1.0)), hs(i + vec2(1.0, 1.0)), u.x), u.y); }',
        'void main(){',
        '  float vH = vW.y; float hc = dot(vW.xz, hAx);',
        '  float gu = vn(vec2(hc / 70.0, vH / 320.0)) * 0.6 + vn(vec2(hc / 24.0, vH / 105.0)) * 0.4;',   // 岩の たてのすじ(細かいところは ここで描く)
        '  vec3 n = normalize(vN); float d = dot(n, lDir);',
        '  vec3 rk = mix(rock, rock2, clamp(vT * 0.6 + gu * 0.6 - 0.1, 0.0, 1.0)) * (amb + lit * max(d, 0.0)) * (0.7 + 0.5 * gu) * (0.82 + 0.18 * smoothstep(0.0, 900.0, vH));',
        '  vec3 sc = mix(snowLow, snowTop, smoothstep(500.0, topH, vH));',
        '  vec3 sn = mix(snowShade, sc, smoothstep(-0.15, 0.55, d)) * (0.93 + 0.07 * vT);',
        '  vec3 c = mix(rk, sn, smoothstep(0.4, 0.6, vS + (gu - 0.5) * 0.8));',
        '  c += rimCol * pow(max(dot(n, sunDir), 0.0), 3.0) * rimK;',                    // 夕方: 夕日に向いた ふちが光る
        '  float hz = haze + (1.0 - haze) * exp(-max(vH, 0.0) / 230.0);',                // ふもとほど かすむ(海の霧の色になじむ)
        '  c = mix(c, hazeCol, clamp(hz, 0.0, 1.0));',
        '  gl_FragColor = vec4(c, 1.0);',
        '}'].join('\n')
    });
    mesh = new THREE.Mesh(g, mat); mesh.frustumCulled = true; mesh.matrixAutoUpdate = false;
    H.scene.add(mesh);
    clouds = buildClouds(toW, V0); var buildMs = Date.now() - T0;   // 作るのにかかった時間(確かめ用)
    paint(curTime);
    window.OBRA_yama = { mesh: mesh, clouds: clouds, info: function () { return { tri: idx.length / 3 + (clouds ? clouds.n * 2 : 0), center: [Math.round(cx), Math.round(cy)], ms: buildMs }; } };
  }

  // ---------- ふもとの雲の海 ----------
  function cloudTex() {
    var cv = document.createElement('canvas'); cv.width = 512; cv.height = 128;
    var g = cv.getContext('2d'), R = H.mulberry ? H.mulberry(99) : Math.random;
    for (var v = 0; v < 2; v++) {
      var ox = v * 256;
      for (var i = 0; i < 60; i++) {
        var x = 26 + R() * 204, dome = Math.sin(Math.PI * (x - 26) / 204);
        var rr = 12 + (14 + 34 * dome) * (0.5 + 0.5 * R()), cy = 112 - rr * 0.6 - dome * 34 * R();
        var gr = g.createRadialGradient(ox + x, cy - rr * 0.35, rr * 0.1, ox + x, cy, rr);
        gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(205,205,205,0.85)'); gr.addColorStop(1, 'rgba(160,160,160,0)');
        g.fillStyle = gr; g.beginPath(); g.arc(ox + x, cy, rr, 0, Math.PI * 2); g.fill();
      }
    }
    g.globalCompositeOperation = 'destination-in';     // 下のはしを ふんわり消す
    var lg = g.createLinearGradient(0, 0, 0, 128); lg.addColorStop(0, 'rgba(0,0,0,1)'); lg.addColorStop(0.72, 'rgba(0,0,0,1)'); lg.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = lg; g.fillRect(0, 0, 512, 128);
    var t = new THREE.CanvasTexture(cv); return t;
  }
  function buildClouds(toW, V0) {
    var C = Y['雲の海'] || {}, n = C['数'] || 150, R = H.mulberry ? H.mulberry(31) : Math.random, list = [];
    var A = Y['置き場所'], DIST = A['きょり'];
    for (var i = 0; i < n; i++) {
      var s, t;
      if (i < n * 0.62) { s = -3400 + R() * 7400; t = -2300 + R() * 1300; }                   // 手前の帯
      else { var a = R() * Math.PI * 2; s = 300 + Math.cos(a) * (3300 + R() * 500); t = Math.sin(a) * (2100 + R() * 400); }   // まわり
      var w = 700 + R() * 1000, hh = 220 + R() * 300, yc = 110 + R() * 220;
      var ang = Math.atan2(s, DIST + t) / D2R;                       // 浜から見た角度(右が +)
      var gap = Y['雲の海_夕日のすき間'] || [-11, -2.5];
      var hw = Math.atan2(w / 2, DIST + t) / D2R;                     // 雲の はばの半分(角度)
      var top = (ang + hw > gap[0] && ang - hw < gap[1]) ? 170 : 540;   // 夕日が沈む すき間にかかる雲は、低く
      if (top < 300) hh = Math.min(hh, 200);
      if (yc + hh / 2 > top) yc = top - hh / 2;
      var p = toW(s, t);
      list.push({ x: p[0], y: p[1], w: w, h: hh, yc: yc, v: R() < 0.5 ? 0 : 0.5, d: Math.hypot(p[0] - V0[0], p[1] - V0[1]) });
    }
    list.sort(function (a, b) { return b.d - a.d; });              // 遠いものから描く
    var P = [], UV = [], I = [];
    list.forEach(function (c, k) {
      var nx = -c.x, ny = -c.y, L = Math.hypot(nx, ny); nx /= L; ny /= L;       // 島のまん中を向く
      var px = -ny * c.w / 2, py = nx * c.w / 2, y0 = c.yc - c.h / 2, y1 = c.yc + c.h / 2;
      P.push(c.x - px, y0, -(c.y - py), c.x + px, y0, -(c.y + py), c.x + px, y1, -(c.y + py), c.x - px, y1, -(c.y - py));
      UV.push(c.v, 0, c.v + 0.5, 0, c.v + 0.5, 1, c.v, 1);
      var b = k * 4; I.push(b, b + 1, b + 2, b, b + 2, b + 3);
    });
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(UV, 2));
    g.setIndex(I);
    CU = { map: { value: cloudTex() }, topC: { value: new THREE.Color() }, botC: { value: new THREE.Color() }, hazeCol: { value: new THREE.Color() } };
    var m = new THREE.ShaderMaterial({
      uniforms: CU, transparent: true, depthWrite: false, fog: false, side: THREE.DoubleSide,
      vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
      fragmentShader: [
        'uniform sampler2D map; uniform vec3 topC; uniform vec3 botC; uniform vec3 hazeCol; varying vec2 vUv;',
        'void main(){ vec4 t = texture2D(map, vUv); float k = clamp(t.r * 0.75 + vUv.y * 0.45 - 0.2, 0.0, 1.0);',
        '  vec3 c = mix(botC, topC, k); c = mix(c, hazeCol, 0.25 + 0.75 * smoothstep(0.5, 0.0, vUv.y));',   // 下のほうは 海の霧の色に とける
        '  gl_FragColor = vec4(c, t.a * 0.95); }'].join('\n')
    });
    var me = new THREE.Mesh(g, m); me.renderOrder = 2; me.matrixAutoUpdate = false; H.scene.add(me);
    return { mesh: me, n: list.length };
  }

  // ---------- 時間ごとの色 ----------
  function paint(n) {
    curTime = n; if (!MU) return;
    var c = (Y['色'] && Y['色'][n]) || Y['色'].day;
    MU.rock.value.set(c['岩']); MU.rock2.value.set(c['岩2']); MU.snowTop.value.set(c['雪の上']); MU.snowLow.value.set(c['雪の下']); MU.snowShade.value.set(c['雪の影']);
    MU.lit.value = c['光']; MU.amb.value = c['まわりの光']; MU.haze.value = c['かすみ'];
    MU.rimCol.value.set(c['ふちの光'] || '#ffffff'); MU.rimK.value = c['ふちの強さ'] || 0;
    var ld = c['光の向き'];
    if (ld && ld.length === 2) { var a = ld[0] * D2R, e = ld[1] * D2R; MU.lDir.value.set(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)).normalize(); }
    else MU.lDir.value.copy(H.sunDir);
    MU.sunDir.value.copy(H.sunDir);
    var top = 0; Y['指'].forEach(function (f) { top = Math.max(top, f['高さ']); }); MU.topH.value = top;
    if (CU) { var cc = ((Y['雲の海'] || {})['色'] || {})[n] || { '上': '#ffffff', '下': '#b4c2e0' }; CU.topC.value.set(cc['上']); CU.botC.value.set(cc['下']); }
  }

  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: 'yama',
    replacesMountain: true,
    build: function (host) {
      H = host; THREE = host.THREE; curTime = host.timeName();
      fetch('yama.json').then(function (r) { if (!r.ok) throw new Error('yama.json'); return r.json(); })
        .then(function (j) { Y = j; build(); })
        .catch(function (e) { console.error('yama: 山の設計図が読めない', e); });
    },
    time: function (n) { paint(n); },
    tick: function () {
      if (!MU) return;
      var f = H.scene.fog ? H.scene.fog.color : H.scene.background;     // 霧の色は 空(sora.js)が あとから変えることがあるので、毎回 合わせる
      if (f && f.isColor) { MU.hazeCol.value.copy(f); if (CU) CU.hazeCol.value.copy(f); }
    }
  });
})();
