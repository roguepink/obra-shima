/* オブラ・エテルナ 夜景(やけい)── 2026-11-30 ノブさん
   「島全体を上空から見た時に すごく美しい光景に。星空が 下にもあるような感じ」
   ・夜になると、町の家の軒(のき)・世界の市場のお店と路地・京都・地中海の町・パリ・街灯に、小さな灯りが ともる
   ・1つ1つは「点」なので軽い(約1万5千個)。歩く目線では 軒先の灯り、空から見ると 地上の星空
   ・クリスマスとは別で、一年じゅう ともる(季節の飾りは kazari_*.js)
   数字は 下の CFG。座標: データは x=東・y=北。three.js では (x, 高さ, -y)。古い iPhone でも動くよう、新しい書き方は使わない。 */
(function () {
  'use strict';
  var H = null, THREE = null, PTS = null, U = null, tmp = null, built = false, tt = 0, wantN = 0;
  var CFG = { warm: ['#ffcf8a', '#ffd9a0', '#ffe6bf', '#ffbf70'], cool: '#dfeaff', red: '#ff8a70', teal: '#8fe6e0' };

  function build() {
    built = true;
    var W = H.W || {}, hT = H.hTerrain, POS = [], COL = [], INF = [], rnd = H.mulberry ? H.mulberry(4711) : Math.random;
    var cols = CFG.warm.map(function (c) { return new THREE.Color(c); }), cool = new THREE.Color(CFG.cool), red = new THREE.Color(CFG.red), teal = new THREE.Color(CFG.teal);
    function pick() { var r = rnd(); return r < 0.06 ? cool : (r < 0.085 ? red : (r < 0.11 ? teal : cols[Math.floor(rnd() * cols.length)])); }
    function add(x, y, z, sz, c) { c = c || pick(); POS.push(x, z, -y); COL.push(c.r, c.g, c.b); INF.push(sz, rnd()); }
    // 町の家: 軒先に 2〜3個(壁の少し外)
    var mc = W.machiCfg || {}, H1 = mc['1階の階の高さ'] || 4.2, HU = mc['上の階の高さ'] || 3.3;
    (W.machi || []).forEach(function (b) {
      var x = b[0], y = b[1], w = b[2], d = b[3], rot = b[4], fl = b[5], c = Math.cos(rot), s = Math.sin(rot), top = hT(x, y) + H1 + (fl - 1) * HU, n = 2 + (rnd() < 0.4 ? 1 : 0);
      for (var i = 0; i < n; i++) { var side = Math.floor(rnd() * 4), u = side < 2 ? (rnd() - 0.5) * w : (side === 2 ? -1 : 1) * (w / 2 + 0.35), v = side < 2 ? (side === 0 ? -1 : 1) * (d / 2 + 0.35) : (rnd() - 0.5) * d; add(x + u * c - v * s, y + u * s + v * c, top - 0.4 - rnd() * (fl > 2 ? HU : 0), 0.34); }
      if (rnd() < 0.35) add(x, y, top + 0.9, 0.3);                    // 屋上の灯り
    });
    // 世界の市場: お店の正面と 路地の上
    var IC = window.OBRA_ichiba && OBRA_ichiba(), K = IC && (IC.kei || IC.K || IC.data);
    function market(K) {
      (K.units || []).forEach(function (un) { var f = un.f; if (!f || !f.length) return; var m = f[Math.floor(f.length / 2)]; add(m[0], m[1], hT(m[0], m[1]) + Math.min(un.h || 6, 9) - 0.3, 0.32); if (rnd() < 0.5) { var e = f[0]; add(e[0], e[1], hT(e[0], e[1]) + 3.2, 0.26); } });
      (K.lanes || []).forEach(function (ln) { var p = ln.p || []; for (var i = 0; i < p.length; i += 5) add(p[i][0], p[i][1], hT(p[i][0], p[i][1]) + 4.2, 0.24); });
      (K.plazas || []).forEach(function (pl) { for (var a = 0; a < 12; a++) add(pl.c[0] + Math.cos(a * 0.5236) * pl.r * 0.8, pl.c[1] + Math.sin(a * 0.5236) * pl.r * 0.8, hT(pl.c[0], pl.c[1]) + 4.5, 0.36); });
    }
    if (K && K.units) market(K);
    else if (window.fetch) fetch('ichiba_kei.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { if (j) { market(j); finish(); } }).catch(function () {});
    // 京都・地中海・パリ・街灯
    (W.kyoto || []).forEach(function (b) { add(b[0], b[1], (b[5] || hT(b[0], b[1])) + 4.2, 0.34, cols[3]); if (rnd() < 0.5) add(b[0] + (rnd() - 0.5) * 5, b[1] + (rnd() - 0.5) * 5, (b[5] || hT(b[0], b[1])) + 2.2, 0.26, cols[3]); });
    (W.med || []).forEach(function (b) { var z = hT(b[0], b[1]); add(b[0], b[1], z + 3.2 * (b[4] || 1) + 0.6, 0.34); add(b[0] + (rnd() - 0.5) * 5, b[1] + (rnd() - 0.5) * 5, z + 2.4, 0.26, rnd() < 0.4 ? cool : null); });
    (W.paris || []).forEach(function (b) { var z = hT(b[0], b[1]); for (var i = 0; i < 8; i++) add(b[0] + (rnd() - 0.5) * b[2], b[1] + (rnd() - 0.5) * b[3], z + 6 + rnd() * 14, 0.34); });
    (W.lamps || []).forEach(function (l) { add(l[0], l[1], hT(l[0], l[1]) + 5.2, 0.5, cols[1]); });
    (W.stalls || []).forEach(function (st, i) { if (i % 2 === 0) add(st[0], st[1], hT(st[0], st[1]) + 3.0, 0.28); });

    var geo = new THREE.BufferGeometry();
    function finish() {
      geo.setAttribute('position', new THREE.Float32BufferAttribute(POS, 3)); geo.setAttribute('aCol', new THREE.Float32BufferAttribute(COL, 3)); geo.setAttribute('aInf', new THREE.Float32BufferAttribute(INF, 2));
      geo.computeBoundingSphere(); S.count = POS.length / 3;
    }
    finish();
    U = { uTime: { value: 0 }, uScale: { value: 800 }, uOn: { value: 0 }, uMin: { value: 2 }, uMax: { value: 40 } };
    var mat = new THREE.ShaderMaterial({ uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uTime, uScale, uOn, uMin, uMax; attribute vec3 aCol; attribute vec2 aInf; varying vec3 vC; varying float vA; varying float vK;',
        'void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); float d = max(-mv.z, 0.1);',
        '  float tw = 0.8 + 0.2 * sin(uTime * (0.9 + aInf.y * 2.2) + aInf.y * 50.0) + step(0.95, aInf.y) * 0.5 * pow(max(0.0, sin(uTime * 2.3 + aInf.y * 80.0)), 10.0);',
        '  float px = aInf.x * 3.0 * uScale / d; gl_PointSize = clamp(px, uMin, uMax);',
        '  vK = clamp((gl_PointSize - uMin) / (5.0 * uMin), 0.0, 1.0);',
        '  vA = uOn * tw * clamp(px / uMin, 0.8, 1.0) * (1.0 + 1.6 * smoothstep(250.0, 1400.0, d)); vC = aCol; gl_Position = projectionMatrix * mv; }'].join('\n'),   // 遠く(空の上)からは 明るめに → 地上の星空
      fragmentShader: [
        'varying vec3 vC; varying float vA; varying float vK;',
        'void main(){ vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;',
        '  float core = exp(-r2 * mix(1.4, 16.0, vK)), halo = exp(-r2 * mix(1.0, 4.0, vK)) * 0.3 * (1.0 - r2);',
        '  gl_FragColor = vec4((vC * halo + mix(vC, vec3(1.0), 0.25) * core) * vA, 1.0); }'].join('\n') });
    PTS = new THREE.Points(geo, mat); PTS.frustumCulled = false; PTS.visible = false; PTS.renderOrder = 5; H.scene.add(PTS);
    tmp = new THREE.Vector2();
    setNight(wantN);
  }
  var S = { count: 0 };
  function setNight(n) { wantN = n; if (!U) return; var on = n < 0.3 ? 0 : n; U.uOn.value = on; PTS.visible = on > 0; }

  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: '夜景',
    build: function (host) { H = host; THREE = host.THREE; },
    night: function (n) { setNight(n); },
    tick: function (dt) {
      if (!built && H) { try { build(); } catch (e) { built = true; console.error('夜景', e); } }     // ほかの部品(市場など)ができてから 1回だけ作る
      if (!U || U.uOn.value === 0) return;
      tt += dt; U.uTime.value = tt;
      H.renderer.getDrawingBufferSize(tmp); U.uScale.value = tmp.y / (2 * Math.tan(H.camera.fov * Math.PI / 360));
      var pr = H.renderer.getPixelRatio(); U.uMin.value = 2.6 * pr; U.uMax.value = 34 * pr;
    },
    info: function () { return { points: S.count }; }
  });
})();
