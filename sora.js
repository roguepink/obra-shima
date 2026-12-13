/* 空(そら)── 2026-11-30
   AI で作った空の絵(昼・夕方・夜。左右はつなぎ目なしの ぐるっと360°)を、空の球の内がわに貼る。
   ・横 = 方角、縦 = 高さ。絵の下のはし = 地平線。絵の上のほうは、てっぺんの色へ なめらかにまぜる(真上が引きのばされないように)
   ・地平線より下は、海の霧の色。島の霧と背景の色も、絵の地平線の色に合わせる(遠くの島や海が空になじむ)
   ・夕方は、絵のいちばん明るい所を 夕日の方角(226°)に回して合わせる。太陽の円と光のにじみは上から足す
   ・夜は、月(island.js の sunDisc)に もようをつけ、まわりに 青い光のにじみ。真上には 星を足す
   ・雲が流れるように、空を ごくゆっくり回す(夕方は 少しゆれるだけ。夕日の位置がずれないように)
   ・絵が読めるまでは(読めなかったときも)、今までの空のまま
   数字は 設計図 sekkeizu/machi/sora.json(読めなかったときは、下の「予備」を使う)
   古い iPhone でも動くように、昔の書き方(var・function)だけで書く。 */
(function () {
  'use strict';
  var D2R = Math.PI / 180;

  // 設計図が読めなかったときの予備(sora.json と同じ中身)
  var YOBI = {
    '絵の上のはしの高さ': 72, 'てっぺんへまぜ始める所': 0.74, '地平線をなじませる高さ': 1.6,
    '時間': {
      day: { '絵': 'sora/sora_hiru.jpg', '絵の左はしの方角': 17, '回る': 'まわる', '1周の秒': 2400, '明るさ': 1, '霧を元の色に近づける': 0.15,
        '太陽のにじみ': { '色': '#fff3d0', '広さ': 60, '強さ': 0.22, '円の強さ': 1.4 } },
      sunset: { '絵': 'sora/sora_yuu.jpg', '絵の左はしの方角': 35, '回る': 'ゆれる', 'ゆれの幅': 4, '1往復の秒': 900, '明るさ': 1, '霧を元の色に近づける': 0.3,
        '太陽のにじみ': { '色': '#ffb46a', '広さ': 30, '強さ': 0.35, '円の強さ': 2.6 } },
      night: { '絵': 'sora/sora_yoru.jpg', '絵の左はしの方角': 25, '回る': 'まわる', '1周の秒': 5400, '明るさ': 1, '霧を元の色に近づける': 0.35, '霧の明るさ': 0.55, '上のぼかし': 0, 'てっぺんへまぜ始める所': 0.6,
        '太陽のにじみ': { '色': '#9fb4ff', '広さ': 200, '強さ': 0.32, '円の強さ': 0 }, '月の大きさ': 2.6, 'てっぺんの星の数': 1400 }
    }
  };

  var H = null, THREE = null, S = YOBI, jsonDone = false;
  var mat = null, origMat = null, U = null;
  var E = {};            // 時間ごとの絵: { img, tex, horizon:[r,g,b], top:[r,g,b], state: 'yomu'|'ok'|'dame' }
  var cur = null, curL = null, using = null;   // いまの時間・いま貼っている絵の時間
  var zStars = null, moonTex = null, prefetched = false;

  // ---------- 空の球の ぬり方 ----------
  var VS = 'varying vec3 vD; void main(){ vD = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }';
  var FS = [
    'uniform sampler2D map; uniform float off; uniform float vMax; uniform float mixLo; uniform float horB; uniform float gain; uniform float blur;',
    'uniform vec3 topCol; uniform vec3 fogCol; uniform vec3 glowCol; uniform vec3 sunDir; uniform float glowP; uniform float glowK; uniform float discK;',
    'varying vec3 vD;',
    'void main(){',
    '  vec3 d = normalize(vD);',
    '  float az = atan(d.x, -d.z);',                         // 方角(北=0・東=+)
    '  float el = asin(clamp(d.y, -1.0, 1.0));',            // 高さ
    '  float u = fract(az / 6.2831853 - off);',
    '  float v = el / vMax;',
    '  float vv = clamp(v, 0.003, 0.997);',
    '  float sp = blur * vv * vv * vv * vv / max(cos(el), 0.12);',             // 上のほうは 横にぼかす(真上に向かって 雲がすじになって集まって見えないように)
    '  vec3 img = (texture2D(map, vec2(u - 2.0 * sp, vv)).rgb + 2.0 * texture2D(map, vec2(u - sp, vv)).rgb + 3.0 * texture2D(map, vec2(u, vv)).rgb',
    '            + 2.0 * texture2D(map, vec2(u + sp, vv)).rgb + texture2D(map, vec2(u + 2.0 * sp, vv)).rgb) * (gain / 9.0);',
    '  vec3 c = mix(img, topCol, smoothstep(mixLo, 1.0, v));',            // 上は てっぺんの色へ
    '  c = mix(fogCol, c, smoothstep(-0.002, horB, el));',               // 地平線から下は 海の霧の色
    '  float s = max(dot(d, sunDir), 0.0);',
    '  c += glowCol * (pow(s, glowP) * glowK + pow(s, glowP * 12.0) * glowK * 1.5 + pow(s, 5000.0) * discK);',   // 太陽(夜は月)のにじみと円
    '  gl_FragColor = vec4(c, 1.0);',
    '}'].join('\n');

  // 日替わりの空: 各時間の「日替わり」から 日付で1つ選んで、その時間の設定に上書きする(?sora=番号 で選べる)
  var DAILY = {};
  function pickDaily() {
    var q = /[?&]sora=(\d+)/.exec(location.search), d = new Date(), day = Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 86400000), mo = d.getMonth() + 1;
    ['day', 'sunset', 'night'].forEach(function (n, k) {
      var t = S['時間'] && S['時間'][n], L = t && t['日替わり']; if (!L || !L.length) return;
      var ok = L.filter(function (v) { return !v['月'] || v['月'].indexOf(mo) >= 0; });
      var v = q ? L[(+q[1]) % L.length] : ok[(day * (k + 3) + k * 7) % ok.length];
      for (var key in v) if (key !== '名前' && key !== '月') t[key] = v[key];
      DAILY[n] = v['名前'];
    });
  }
  window.OBRA_soraDaily = function () { return DAILY; };
  function col(h) { return new THREE.Color(h); }
  function cfg(n) { return (S['時間'] && S['時間'][n]) || YOBI['時間'][n]; }
  function num(v, d) { return typeof v === 'number' ? v : d; }

  // 絵の地平線の色と てっぺんの色を、小さく縮めて はかる
  function measure(img) {
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 64;
    var g = cv.getContext('2d'); g.drawImage(img, 0, 0, 128, 64);
    var d = g.getImageData(0, 0, 128, 64).data;
    function avg(y0, y1) { var r = 0, gg = 0, b = 0, n = 0; for (var y = y0; y < y1; y++) for (var x = 0; x < 128; x++) { var o = (y * 128 + x) * 4; r += d[o]; gg += d[o + 1]; b += d[o + 2]; n++; } return [r / n / 255, gg / n / 255, b / n / 255]; }
    return { horizon: avg(59, 63), top: avg(0, 5) };     // 地平線 = 下から 2〜8%・てっぺん = 上の 8%
  }

  function load(n, then) {
    var e = E[n];
    if (e) { if (e.state === 'ok' && then) then(); else if (e.state === 'yomu' && then) e.wait.push(then); return; }
    e = E[n] = { state: 'yomu', wait: then ? [then] : [] };
    var img = new Image();
    img.onload = function () {
      try {
        var m = measure(img);
        var t = new THREE.Texture(img);
        t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping;
        t.minFilter = THREE.LinearFilter; t.magFilter = THREE.LinearFilter; t.generateMipmaps = false;   // つなぎ目に線が出ないように、縮小の段は作らない
        t.needsUpdate = true;
        // 模様係に あずける(小さいまま置ける形にする・使っていない時間の絵は 4分の1の大きさで持つ)。あずけられたら 元の絵は 手元に持たない
        var az = !!(window.OBRA_moyou && OBRA_moyou.azukaru(t, { zenbu: true, tooku: 2, pin: !using }));
        e.img = az ? null : img; e.moyou = az; e.tex = t; e.horizon = m.horizon; e.top = m.top; e.state = 'ok';
      } catch (er) { e.state = 'dame'; console.error('sora: 絵の準備', n, er); }
      var w = e.wait; e.wait = []; if (e.state === 'ok') w.forEach(function (f) { f(); });
      if (!prefetched) { prefetched = true; setTimeout(function () { ['day', 'sunset', 'night'].forEach(function (k) { load(k); }); }, 15000); }   // ほかの絵は、あとで ゆっくり読んでおく
    };
    img.onerror = function () { e.state = 'dame'; console.warn('sora: 空の絵が読めない', n); };
    img.src = cfg(n)['絵'];
  }

  // 絵の空にする
  function apply(n) {
    var e = E[n], c = cfg(n), L = curL || H.TIMES[n]; if (!e || e.state !== 'ok') return;
    var gl = c['太陽のにじみ'] || {};
    U.map.value = e.tex;
    if (e.moyou) OBRA_moyou.chikaku(e.tex, true);
    U.vMax.value = num(S['絵の上のはしの高さ'], 72) * D2R;
    U.mixLo.value = num(c['てっぺんへまぜ始める所'], num(S['てっぺんへまぜ始める所'], 0.74));
    U.blur.value = num(c['上のぼかし'], 0.008);
    U.horB.value = num(S['地平線をなじませる高さ'], 1.6) * D2R;
    U.gain.value = num(c['明るさ'], 1);
    U.topCol.value.setRGB(e.top[0], e.top[1], e.top[2]);
    // 霧の色 = 絵の地平線の色(少しだけ 今までの霧の色に近づける)
    var fb = num(c['霧の明るさ'], 1), fk = num(c['霧を元の色に近づける'], 0), old = col(L.fog);
    var fog = new THREE.Color(e.horizon[0] * fb, e.horizon[1] * fb, e.horizon[2] * fb).lerp(old, fk);
    U.fogCol.value.copy(fog);
    U.glowCol.value.set(gl['色'] || '#ffffff'); U.glowP.value = num(gl['広さ'], 40); U.glowK.value = num(gl['強さ'], 0.2); U.discK.value = num(gl['円の強さ'], 0);
    U.sunDir.value.copy(H.sunDir);
    if (H.scene.fog) H.scene.fog.color.copy(fog);
    H.scene.background = fog.clone();
    H.sky.material = mat;
    H.stars.visible = false;
    zStars.visible = n === 'night';
    if (using && using !== n && E[using] && E[using].tex) { if (E[using].moyou) OBRA_moyou.chikaku(E[using].tex, false); else E[using].tex.dispose(); }   // 使わない絵は 画面の記憶から外す(また使うときに 自動で入れ直す。模様係に あずけた絵は 小さい版にする)
    using = n;
  }
  function revert() {     // 今までの空に戻す
    if (!origMat) return;
    H.sky.material = origMat; H.stars.visible = true; if (zStars) zStars.visible = false; using = null;
  }

  // 真上の星(絵の上のはしより上を うめる)
  function makeStars(count) {
    var R = H.mulberry ? H.mulberry(4711) : Math.random, P = [], C = [];
    for (var i = 0; i < count; i++) {
      var s0 = Math.sin(46 * D2R), el = Math.asin(s0 + (1 - s0) * R()), az = R() * Math.PI * 2;     // 空に むらなく散らす
      var k = Math.min(1, Math.max(0, (el / D2R - 50) / 14)), b = (0.25 + 0.75 * Math.pow(R(), 4)) * k;
      P.push(8400 * Math.cos(el) * Math.sin(az), 8400 * Math.sin(el), -8400 * Math.cos(el) * Math.cos(az));
      var w = R(); C.push(b * (0.85 + 0.15 * w), b * 0.92, b * (0.95 + 0.05 * (1 - w)));
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(C, 3));
    var p = new THREE.Points(g, new THREE.PointsMaterial({ size: 1.8, sizeAttenuation: false, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
    p.visible = false; p.renderOrder = -1; H.scene.add(p);
    return p;
  }

  // 月のもよう(球の、こちらを向く半分に描く。tick で いつも こちらを向かせる)
  function makeMoonTex() {
    var Wd = 256, Hd = 128, cv = document.createElement('canvas'); cv.width = Wd; cv.height = Hd;
    var g = cv.getContext('2d'), im = g.createImageData(Wd, Hd), d = im.data;
    var MARE = [[-0.30, 0.28, 0.30, 0.42], [0.05, 0.36, 0.22, 0.38], [0.30, 0.10, 0.26, 0.35], [-0.12, -0.05, 0.24, 0.30], [0.18, -0.30, 0.20, 0.28], [-0.42, -0.18, 0.16, 0.25]];
    var CR = [[0.12, -0.62, 0.07], [-0.5, 0.5, 0.05], [0.55, 0.4, 0.06], [-0.2, -0.45, 0.05], [0.42, -0.1, 0.04]];
    for (var j = 0; j < Hd; j++) for (var i = 0; i < Wd; i++) {
      var th = Math.PI * (j + 0.5) / Hd, ph = Math.PI * 2 * (i + 0.5) / Wd;
      var x = -Math.cos(ph) * Math.sin(th), y = Math.cos(th), z = Math.sin(ph) * Math.sin(th), b = 0.8;
      if (z > 0) {
        b = 1.0;
        for (var m = 0; m < MARE.length; m++) { var q = MARE[m], r2 = ((x - q[0]) * (x - q[0]) + (y - q[1]) * (y - q[1])) / (q[2] * q[2]); b -= q[3] * Math.exp(-r2 * 1.6); }
        for (m = 0; m < CR.length; m++) { var c = CR[m], rr = Math.sqrt((x - c[0]) * (x - c[0]) + (y - c[1]) * (y - c[1])) / c[2]; if (rr < 1.4) b += rr < 1 ? -0.08 * (1 - rr) : 0.1 * (1.4 - rr); }
        b += 0.04 * Math.sin(x * 37 + y * 11) * Math.sin(y * 29 - x * 7);
        b *= 0.8 + 0.2 * Math.sqrt(z);       // ふちは少し暗く
      }
      var o = (j * Wd + i) * 4; b = Math.max(0, Math.min(1, b));
      d[o] = 255 * b; d[o + 1] = 250 * b; d[o + 2] = 238 * b; d[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    var t = new THREE.CanvasTexture(cv); return t;
  }

  function onTime(n, L) {
    cur = n; curL = L;
    var e = E[n];
    if (e && e.state === 'ok') apply(n);
    else { revert(); load(n, function () { if (cur === n) apply(n); }); }
    if (n === 'night') H.sunDisc.scale.setScalar(num(cfg('night')['月の大きさ'], 2.6));
  }

  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: 'sora',
    build: function (host) {
      H = host; THREE = host.THREE; origMat = host.sky.material;
      U = { map: { value: null }, off: { value: 0 }, vMax: { value: 72 * D2R }, mixLo: { value: 0.74 }, horB: { value: 0.028 }, gain: { value: 1 }, blur: { value: 0.008 },
        topCol: { value: new THREE.Color() }, fogCol: { value: new THREE.Color() }, glowCol: { value: new THREE.Color() }, sunDir: { value: new THREE.Vector3(0, 1, 0) },
        glowP: { value: 40 }, glowK: { value: 0.2 }, discK: { value: 0 } };
      mat = new THREE.ShaderMaterial({ uniforms: U, vertexShader: VS, fragmentShader: FS, side: THREE.BackSide, depthWrite: false, fog: false });
      zStars = makeStars(num(cfg('night')['てっぺんの星の数'], 1400));
      try { moonTex = makeMoonTex(); var dm = host.sunDisc.material; dm.map = moonTex; dm.toneMapped = false; dm.needsUpdate = true; } catch (er) { console.warn('sora: 月のもよう', er); }
      fetch('sora.json').then(function (r) { if (!r.ok) throw new Error('sora.json'); return r.json(); })
        .then(function (j) { S = j; try { pickDaily(); } catch (e) { console.error('日替わりの空', e); } }).catch(function () { S = YOBI; })
        .then(function () { jsonDone = true; var n = host.timeName(); onTime(n, host.TIMES[n]); });
    },
    time: function (n, L) { if (!jsonDone) { cur = n; curL = L; return; } onTime(n, L); },
    tick: function (dt, tt) {
      if (!using) return;
      var c = cfg(using), deg = num(c['絵の左はしの方角'], 0);
      if (c['回る'] === 'ゆれる') deg += num(c['ゆれの幅'], 4) * Math.sin(tt * Math.PI * 2 / num(c['1往復の秒'], 900));
      else deg += 360 * tt / num(c['1周の秒'], 2400);
      U.off.value = deg / 360;
      U.sunDir.value.copy(H.sunDir);
      if (zStars.visible) { zStars.position.copy(H.camera.position); zStars.rotation.y = -deg * D2R; }
      if (using === 'night' && H.sunDisc.visible) H.sunDisc.lookAt(H.camera.position);
    }
  });
})();
