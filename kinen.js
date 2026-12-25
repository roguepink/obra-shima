/* みんなと記念撮影(2026-12-19 ノブさん「島に誰か一人でも入ったら記念撮影をしたい。自分で選んだアバターのまわりに、
   今回参加した俺のキャラクターたちがみんな映る形に。毎回作るのではなく、一人メインで入れるスペースを開けて、みんなが仲良く集まっている形に」)

   しくみ
   ・集合写真は 1枚の決まった絵(PV「みんなが来た夜」の係が作る。まん中の前に 1人分の空き)。sozai/kinen/ に置き、設定は kinen.json。
   ・「📸 みんなと記念撮影」を押すと、その人のアバター(なかま.js の人形・色/髪/帽子)を 別の小さな描き場で 3D で描き、
     空いた場所に 背の高さを合わせて重ねる(足もとの影・ふちどり・光の色をなじませる)。白いふちの写真にして、日付と名前を入れる。
   ・ポーズは 3つ(きをつけ・手をふる・ばんざい)。保存は 共有(写真に保存)か ダウンロード。だめなときは 長押しで保存。
   ・絵がまだ無いとき(kinen.json の「絵」が空)は 何も出さない。サーバーには何も送らない(写真は その端末の中だけで作る)。
   ・?satsuei=1(撮影モード)・?kinen=0 では 何もしない。
   ・重さ: ふだんは 描くものなし(三脚の小物 1つ=近くだけ)。撮るときだけ 絵を読みこみ、小さな描き場を作って すぐ捨てる。 */
(function () {
  'use strict';
  var QS = location.search || '';
  if (/[?&]kinen=0/.test(QS) || /[?&]satsuei=1/.test(QS)) return;

  var H = null, CF = null, READY = false, UI = null, POSE = 0, BUSY = false, LAST_URL = '', uiT = 0, TRIPOD = null;
  var POSES = [['きをつけ', null, null], ['手をふる', null, [-0.55, 0.83, 0.12]], ['ばんざい', [0.42, 0.9, 0.08], [-0.42, 0.9, 0.08]]];   // [名前, 左腕(しるし3)の向き, 右腕(しるし4)の向き]

  // ---------- 設定を読む ----------
  function loadConf() {
    fetch('kinen.json').then(function (r) { if (!r.ok) throw new Error('kinen.json'); return r.json(); }).then(function (j) {
      CF = j; READY = !!(j && j['絵'] && j['立つ所']);
      if (READY && H) { makeTripod(); makeSpot(); }
    }).catch(function () { READY = false; });
  }

  // ---------- 人形を描く(別の小さな描き場で。終わったら すぐ捨てる) ----------
  function poseGeo(T, g, pose) {
    var p = new Float32Array(g.p), n = new Float32Array(g.n), arms = [null, null];
    [3, 4].forEach(function (part, i) {
      var tgt = pose[1 + i]; if (!tgt) return;
      var sd = part === 3 ? 1 : -1, from = new T.Vector3(sd * 0.3, -1, 0.06).normalize(), to = new T.Vector3(tgt[0], tgt[1], tgt[2]).normalize();
      arms[i] = { part: part, q: new T.Quaternion().setFromUnitVectors(from, to), S: new T.Vector3(sd * 0.18, 0.87, 0) };
    });
    var v = new T.Vector3();
    for (var i = 0; i < g.k.length; i++) {
      var a = g.k[i] > 3.5 ? arms[1] : (g.k[i] > 2.5 ? arms[0] : null); if (!a) continue;
      v.set(p[i * 3], p[i * 3 + 1], p[i * 3 + 2]).sub(a.S).applyQuaternion(a.q).add(a.S); p[i * 3] = v.x; p[i * 3 + 1] = v.y; p[i * 3 + 2] = v.z;
      v.set(n[i * 3], n[i * 3 + 1], n[i * 3 + 2]).applyQuaternion(a.q); n[i * 3] = v.x; n[i * 3 + 1] = v.y; n[i * 3 + 2] = v.z;
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(p, 3)); geo.setAttribute('normal', new T.BufferAttribute(n, 3)); geo.setAttribute('color', new T.BufferAttribute(new Float32Array(g.c), 3));
    return geo;
  }
  // 返す: { cv: 透明な絵, foot: [x,y], head: [x,y] }(ピクセル。head は 体の高さ 1.47m の点)
  function renderDoll(look, pose, wantPx) {
    if (window.OBRA_avatar2) return renderDoll2(look, pose, wantPx);
    var T = H.THREE, g = window.OBRA_nakama && OBRA_nakama.avatarGeo ? OBRA_nakama.avatarGeo(T, look) : null;
    if (!g) throw new Error('人形の形がありません');
    var L = CF['光'] || {}, BODY = 1.47, top = Math.max(g.top, 1.6);
    var HPX = Math.max(320, Math.min(1400, Math.round(wantPx * 1.25 * 2))), WPX = Math.round(HPX * 0.8);   // 2倍で描いて あとで縮める(なめらか)
    var cv = document.createElement('canvas'); cv.width = WPX; cv.height = HPX;
    var R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    try {
      R.setPixelRatio(1); R.setSize(WPX, HPX, false); R.setClearColor(0x000000, 0);
      R.outputColorSpace = T.SRGBColorSpace; R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = L['明るさ'] || 1;
      var sc = new T.Scene();
      sc.add(new T.HemisphereLight(L['空'] || '#8ea4d6', L['地面'] || '#3b2c22', L['空の強さ'] === undefined ? 0.9 : L['空の強さ']));
      var key = new T.DirectionalLight(L['主'] || '#ffd2a0', L['主の強さ'] === undefined ? 1.5 : L['主の強さ']), kd = L['主の向き'] || [-0.6, 0.55, 0.8];
      key.position.set(kd[0], kd[1], kd[2]); sc.add(key);
      var rim = new T.DirectionalLight(L['ふち'] || '#a9c6ff', L['ふちの強さ'] === undefined ? 0.9 : L['ふちの強さ']), rd = L['ふちの向き'] || [0.7, 0.6, -0.9];
      rim.position.set(rd[0], rd[1], rd[2]); sc.add(rim);
      var geo = poseGeo(T, g, pose), mat;
      if (CF['塗り'] === 'アニメ') {                                       // 段のある塗り(まわりのアニメの絵に なじむ)
        var gm = new T.DataTexture(new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]), 3, 1, T.RGBAFormat);
        gm.minFilter = gm.magFilter = T.NearestFilter; gm.needsUpdate = true;
        mat = new T.MeshToonMaterial({ vertexColors: true, gradientMap: gm });
      } else mat = new T.MeshLambertMaterial({ vertexColors: true });
      var mesh = new T.Mesh(geo, mat); mesh.rotation.y = (CF['立つ所']['向き'] || 0) * Math.PI / 180; sc.add(mesh);
      var fov = 16, el = (CF['見下ろし'] === undefined ? 6 : CF['見下ろし']) * Math.PI / 180, ty = top * 0.5;
      var d = (top * 1.18 / 2) / Math.tan(fov * Math.PI / 360);
      var cam = new T.PerspectiveCamera(fov, WPX / HPX, 0.1, 100);
      cam.position.set(0, ty + d * Math.sin(el), d * Math.cos(el)); cam.lookAt(0, ty, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      R.render(sc, cam);
      function px(y) { var v = new T.Vector3(0, y, 0).project(cam); return [(v.x + 1) / 2 * WPX, (1 - v.y) / 2 * HPX]; }
      var out = document.createElement('canvas'); out.width = WPX; out.height = HPX; out.getContext('2d').drawImage(cv, 0, 0);
      geo.dispose(); if (mat.gradientMap) mat.gradientMap.dispose(); mat.dispose();
      return { cv: out, foot: px(0), head: px(BODY) };
    } finally { R.dispose(); try { R.forceContextLoss(); } catch (e) {} }
  }

  // 新しいアバター(avatar2.js・2026-12-19 第2版): 作りこんだ形(段の塗り・ふちどり・顔の絵)で描く
  var POSE2 = { 'きをつけ': 'たつ', '手をふる': 'てをふる', 'ばんざい': 'ばんざい' };
  function renderDoll2(look, pose, wantPx) {
    var T = H.THREE, A2 = window.OBRA_avatar2, L = A2.decode(look), BODY = 1.47;
    var d = A2.doll(T, L, { pose: POSE2[pose && pose[0]] || 'たつ', amb: (CF['アバター'] && CF['アバター']['光の色']) || '#f1e4d8' });
    var top = Math.max(d.userData.top, 1.6);
    var HPX = Math.max(320, Math.min(1400, Math.round(wantPx * 1.25 * 2))), WPX = Math.round(HPX * 0.8);
    var cv = document.createElement('canvas'); cv.width = WPX; cv.height = HPX;
    var R = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true, powerPreference: 'low-power' });
    try {
      R.setPixelRatio(1); R.setSize(WPX, HPX, false); R.setClearColor(0x000000, 0); R.outputColorSpace = T.SRGBColorSpace;
      var sc = new T.Scene(); d.rotation.y = (CF['立つ所']['向き'] || 0) * Math.PI / 180; sc.add(d);
      var fov = 16, el = (CF['見下ろし'] === undefined ? 6 : CF['見下ろし']) * Math.PI / 180, ty = top * 0.5;
      var dd = (top * 1.18 / 2) / Math.tan(fov * Math.PI / 360);
      var cam = new T.PerspectiveCamera(fov, WPX / HPX, 0.1, 100);
      cam.position.set(0, ty + dd * Math.sin(el), dd * Math.cos(el)); cam.lookAt(0, ty, 0); cam.updateMatrixWorld(); cam.updateProjectionMatrix();
      R.render(sc, cam);
      function px(y) { var v = new T.Vector3(0, y, 0).project(cam); return [(v.x + 1) / 2 * WPX, (1 - v.y) / 2 * HPX]; }
      var out = document.createElement('canvas'); out.width = WPX; out.height = HPX; out.getContext('2d').drawImage(cv, 0, 0);
      return { cv: out, foot: px(0), head: px(BODY) };
    } finally {
      d.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } });
      R.dispose(); try { R.forceContextLoss(); } catch (e) {}
    }
  }

  // ---------- 花火(2D。ステージの空に 上げる。半分の大きさの描き場に描いて、あとで広げる) ----------
  var FCOL = ['#ff5a7a', '#ffd25a', '#7ad7ff', '#b48cff', '#7dffb0', '#ffffff', '#ff9a3c', '#ff7ae0', '#9cf0ff'];
  function Fx(w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var c = cv.getContext('2d'), P = [], R = mulberry32(Date.now() & 0xffff);
    function hexRGB(hx) { var n = parseInt(hx.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; }
    function add(x, y, vx, vy, col, o) { P.push({ x: x, y: y, vx: vx, vy: vy, c: col, t: 0, L: o.L || 1.6, g: o.g === undefined ? 0.12 : o.g, dr: o.dr || 0.985, s: o.s || 1.6, fl: !!o.fl }); }
    // 種類: 菊(まる)・牡丹(二重)・しだれ柳(金・ながい)・ハート・星・土星(輪)
    function burst(kind, nx, ny, big) {
      var x = nx * w, y = ny * h, sc = (big ? 1.25 : 1) * w / 540, col = hexRGB(FCOL[Math.floor(R() * FCOL.length)]), col2 = hexRGB(FCOL[Math.floor(R() * FCOL.length)]), i, a, n;
      add(x, y, 0, 0, [255, 255, 240], { L: 0.18, g: 0, s: 9 * sc });                                     // 開いた瞬間の光
      if (kind === 'kiku' || kind === 'botan') {
        n = 70; for (i = 0; i < n; i++) { a = i / n * 6.283 + R() * 0.05; var sp = (2.3 + R() * 0.35) * sc; add(x, y, Math.cos(a) * sp, Math.sin(a) * sp, col, { L: 1.5 + R() * 0.4, s: 1.7 * sc, fl: R() < 0.3 }); }
        if (kind === 'botan') for (i = 0; i < 40; i++) { a = i / 40 * 6.283; add(x, y, Math.cos(a) * 1.2 * sc, Math.sin(a) * 1.2 * sc, col2, { L: 1.2, s: 1.6 * sc }); }
      } else if (kind === 'yanagi') {
        n = 60; for (i = 0; i < n; i++) { a = i / n * 6.283; var sp2 = (1.7 + R() * 0.5) * sc; add(x, y, Math.cos(a) * sp2, Math.sin(a) * sp2, [255, 200, 110], { L: 2.6 + R() * 0.6, g: 0.06, dr: 0.975, s: 1.5 * sc, fl: true }); }
      } else if (kind === 'heart') {
        n = 64; for (i = 0; i < n; i++) { a = i / n * 6.283; var hx = 16 * Math.pow(Math.sin(a), 3), hy = -(13 * Math.cos(a) - 5 * Math.cos(2 * a) - 2 * Math.cos(3 * a) - Math.cos(4 * a)); add(x, y, hx * 0.15 * sc, hy * 0.15 * sc, [255, 110, 170], { L: 1.6, g: 0.03, dr: 0.97, s: 1.8 * sc }); }
      } else if (kind === 'hoshi') {
        n = 75; for (i = 0; i < n; i++) { a = i / n * 6.283; var rr = 1.6 + 0.9 * Math.abs(Math.cos(a * 2.5)); add(x, y, Math.cos(a - 1.571) * rr * sc, Math.sin(a - 1.571) * rr * sc, col, { L: 1.5, g: 0.04, dr: 0.97, s: 1.7 * sc }); }
      } else {                                                                                                // 土星: まん中の玉+ななめの輪
        for (i = 0; i < 36; i++) { a = i / 36 * 6.283; add(x, y, Math.cos(a) * 1.2 * sc, Math.sin(a) * 1.2 * sc, col, { L: 1.4, s: 1.6 * sc }); }
        var tl = -0.35; for (i = 0; i < 60; i++) { a = i / 60 * 6.283; var ex = Math.cos(a) * 2.6, ey = Math.sin(a) * 0.7; add(x, y, (ex * Math.cos(tl) - ey * Math.sin(tl)) * sc, (ex * Math.sin(tl) + ey * Math.cos(tl)) * sc, col2, { L: 1.6, g: 0.03, dr: 0.975, s: 1.5 * sc }); }
      }
    }
    var KINDS = ['kiku', 'kiku', 'botan', 'yanagi', 'heart', 'hoshi', 'dosei'];
    function random(big) { burst(KINDS[Math.floor(R() * KINDS.length)], 0.12 + R() * 0.76, 0.07 + R() * 0.33, big); }
    function step(dt) {
      var k = Math.min(dt * 60, 3);
      c.globalCompositeOperation = 'destination-out'; c.fillStyle = 'rgba(0,0,0,' + Math.min(0.5, 0.2 * k) + ')'; c.fillRect(0, 0, w, h);   // 前の絵を 少しずつ消す(尾を引く)
      c.globalCompositeOperation = 'lighter';
      for (var i = P.length - 1; i >= 0; i--) {
        var q = P[i]; q.t += dt; if (q.t > q.L) { P.splice(i, 1); continue; }
        q.vx *= Math.pow(q.dr, k); q.vy = q.vy * Math.pow(q.dr, k) + q.g * k * 0.5; q.x += q.vx * k; q.y += q.vy * k;
        var f = 1 - q.t / q.L, al = f * f * (q.fl && R() < 0.35 ? 0.3 : 1);
        c.fillStyle = 'rgba(' + q.c[0] + ',' + q.c[1] + ',' + q.c[2] + ',' + al.toFixed(3) + ')';
        c.beginPath(); c.arc(q.x, q.y, q.s * (0.6 + f * 0.6), 0, 6.283); c.fill();
      }
      c.globalCompositeOperation = 'source-over';
    }
    function snap() { var o = document.createElement('canvas'); o.width = w; o.height = h; o.getContext('2d').drawImage(cv, 0, 0); return o; }
    return { cv: cv, burst: burst, random: random, step: step, snap: snap, count: function () { return P.length; } };
  }
  function mulberry32(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ---------- 絵を読む ----------
  function loadImg(src) { return new Promise(function (ok, ng) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = function () { ng(new Error(src)); }; im.src = src; }); }
  function opt(src) { return src ? loadImg(src).catch(function () { return null; }) : Promise.resolve(null); }
  // L = { base, haikei, hito:[後ろ→前], front }。背景と人が分かれていれば「みんなが現れる」動きになる
  function loadLayers() {
    var hs = CF['人の絵'] || [];
    return Promise.all([loadImg(CF['絵']), opt(CF['背景の絵']), opt(CF['前の絵'])].concat(hs.map(opt))).then(function (r) {
      var L = { base: r[0], haikei: r[1], front: r[2], hito: r.slice(3).filter(Boolean) };
      if (!L.haikei || !L.hito.length) { L.haikei = null; L.hito = []; }
      return L;
    });
  }
  function two(n) { return (n < 10 ? '0' : '') + n; }

  // ---------- その人のアバターを 絵と同じ大きさの すき通った層にする(影・ふちどり・光の色つき) ----------
  function avatarLayer(BW, BH) {
    var S = CF['立つ所'], me = window.OBRA_nakama && OBRA_nakama.me ? OBRA_nakama.me() : { n: '', l: [0, 0, 0] };
    var want = 147 * (S.cm || 4.4) * (CF['大きさ'] || 1);                     // 人形の体(1.47m)を 何ピクセルにするか
    var D = renderDoll(me.l, POSES[POSE], want), k = want / Math.max(1, D.foot[1] - D.head[1]);
    var tint = CF['光'] && CF['光']['色をのせる'], ta = CF['光'] && CF['光']['のせる強さ'];
    if (tint && ta) { var tg = D.cv.getContext('2d'); tg.globalCompositeOperation = 'source-atop'; tg.globalAlpha = ta; tg.fillStyle = tint; tg.fillRect(0, 0, D.cv.width, D.cv.height); tg.globalAlpha = 1; tg.globalCompositeOperation = 'source-over'; }
    var cv = document.createElement('canvas'); cv.width = BW; cv.height = BH; var c = cv.getContext('2d');
    var fx = S.x, fy = S.y, dw = D.cv.width * k, dh = D.cv.height * k, dx = fx - D.foot[0] * k, dy = fy - D.foot[1] * k;
    var sw = want * 0.36, sh = sw * 0.24, sd = c.createRadialGradient(fx, fy, 0, fx, fy, sw);
    var so = CF['影'] && CF['影']['濃さ'] !== undefined ? CF['影']['濃さ'] : 0.45;
    sd.addColorStop(0, 'rgba(10,8,20,' + so + ')'); sd.addColorStop(0.6, 'rgba(10,8,20,' + (so * 0.45) + ')'); sd.addColorStop(1, 'rgba(10,8,20,0)');
    c.save(); c.translate(fx, fy); c.scale(1, sh / sw); c.translate(-fx, -fy); c.fillStyle = sd; c.beginPath(); c.arc(fx, fy, sw, 0, Math.PI * 2); c.fill(); c.restore();
    var OL = CF['ふちどり'] || {}, ow = (OL['太さ'] === undefined ? 2.2 : OL['太さ']) * (BW / 1080);
    if (ow > 0) {
      var sil = document.createElement('canvas'); sil.width = D.cv.width; sil.height = D.cv.height;
      var sg = sil.getContext('2d'); sg.drawImage(D.cv, 0, 0); sg.globalCompositeOperation = 'source-in'; sg.fillStyle = OL['色'] || '#1c1a28'; sg.fillRect(0, 0, sil.width, sil.height);
      c.globalAlpha = OL['濃さ'] === undefined ? 0.85 : OL['濃さ'];
      for (var a = 0; a < 12; a++) { var an = a / 12 * Math.PI * 2; c.drawImage(sil, dx + Math.cos(an) * ow, dy + Math.sin(an) * ow, dw, dh); }
      c.globalAlpha = 1;
    }
    c.imageSmoothingQuality = 'high'; c.drawImage(D.cv, dx, dy, dw, dh);
    return { cv: cv, fx: fx, fy: fy, me: me };
  }

  // ---------- 場面を描く(ステージの画面と 写真の 両方で使う) ----------
  // st = { show: 0〜1(背景), rows: [0〜1…](人の列), av: 0〜1(アバター), avS: 大きさ }
  function drawScene(c, L, AV, fxCv, w, h, st) {
    var BW = L.base.naturalWidth, BH = L.base.naturalHeight;
    c.save(); c.scale(w / BW, h / BH);
    c.globalAlpha = st.show; c.drawImage(L.haikei || L.base, 0, 0);
    if (fxCv) {                                                                                    // 花火(空の上のほうだけ・人の うしろ)
      c.globalCompositeOperation = 'lighter'; c.drawImage(fxCv, 0, 0, BW, BH); c.globalCompositeOperation = 'source-over';
    }
    var behind = L.haikei ? (CF['主役より後ろの列'] === undefined ? L.hito.length : CF['主役より後ろの列']) : 0;   // 背景 → 後ろの列 → 主役 → 前の列
    function row(i) {
      var a = st.rows ? (st.rows[i] === undefined ? 1 : st.rows[i]) : 1; if (a <= 0) return;
      c.globalAlpha = a * st.show; c.drawImage(L.hito[i], 0, (1 - a) * 18 * BW / 1080);
    }
    var i;
    if (L.haikei) for (i = 0; i < Math.min(behind, L.hito.length); i++) row(i);
    if (AV && st.av > 0) {
      c.globalAlpha = st.av * st.show; var s = st.avS || 1;
      c.translate(AV.fx, AV.fy); c.scale(s, s); c.translate(-AV.fx, -AV.fy); c.drawImage(AV.cv, 0, 0);
      c.setTransform(1, 0, 0, 1, 0, 0); c.scale(w / BW, h / BH);
    }
    if (L.haikei) for (i = behind; i < L.hito.length; i++) row(i);
    c.globalAlpha = st.show; if (L.front) c.drawImage(L.front, 0, 0);
    c.restore();
  }

  // ---------- 写真(白いふち+題・日付・名前) ----------
  function compose(L, AV, fxSnap) {
    var BW = L.base.naturalWidth, BH = L.base.naturalHeight, PAD = Math.round(BW * 0.04), BOT = Math.round(BW * 0.19);
    var cv = document.createElement('canvas'); cv.width = BW + PAD * 2; cv.height = BH + PAD + BOT;
    var c = cv.getContext('2d');
    c.fillStyle = '#fbf7ee'; c.fillRect(0, 0, cv.width, cv.height);
    var pg = c.createLinearGradient(0, 0, cv.width, cv.height); pg.addColorStop(0, 'rgba(255,255,255,0.5)'); pg.addColorStop(1, 'rgba(214,196,160,0.18)'); c.fillStyle = pg; c.fillRect(0, 0, cv.width, cv.height);
    var sc = document.createElement('canvas'); sc.width = BW; sc.height = BH;
    drawScene(sc.getContext('2d'), L, AV, fxSnap, BW, BH, { show: 1, av: 1 });
    c.drawImage(sc, PAD, PAD);
    c.strokeStyle = 'rgba(60,45,25,0.25)'; c.lineWidth = 2; c.strokeRect(PAD - 1, PAD - 1, BW + 2, BH + 2);
    var F = CF['札'] || {}, now = new Date(), U = BW / 1080, cx = cv.width / 2, y0 = PAD + BH, me = AV.me;
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillStyle = '#1b2240'; c.font = '600 ' + Math.round(44 * U) + 'px Didot, "Times New Roman", "Hiragino Mincho ProN", serif';
    c.fillText(F['題'] || 'OBRA ETERNA', cx, y0 + BOT * 0.34);
    var line2 = now.getFullYear() + '.' + two(now.getMonth() + 1) + '.' + two(now.getDate()) + (me.n ? '  ✦  ' + me.n + ' さん' : '  ✦  ようこそ');
    c.fillStyle = '#7a6440'; c.font = '600 ' + Math.round(34 * U) + 'px "Hiragino Mincho ProN", "Yu Mincho", serif';
    c.fillText(line2, cx, y0 + BOT * 0.62);
    if (F['下']) { c.fillStyle = 'rgba(27,34,64,0.55)'; c.font = Math.round(22 * U) + 'px Didot, "Times New Roman", serif'; c.fillText(F['下'], cx, y0 + BOT * 0.85); }
    return cv;
  }
  function toResult(cv) {
    return new Promise(function (ok) { cv.toBlob(function (b) { ok(b); }, 'image/jpeg', 0.9); }).then(function (b) {
      if (!b) throw new Error('blob');
      if (LAST_URL) URL.revokeObjectURL(LAST_URL);
      LAST_URL = URL.createObjectURL(b); UI.blob = b;
      UI.img.src = LAST_URL; UI.img.style.opacity = '1'; UI.st.textContent = ''; UI.save.disabled = false;
    });
  }

  // ---------- 花火のステージへ行く(ノブさん 12-19「空いっぱいに花火が一斉に開いた瞬間に、ステージの上で撮る。
  //            そこは全く別の場所。ボタンで行くと、メンバーがみんな現れた状態で撮って、写真が送られる」) ----------
  var TRIP = null, SNAP = null, LAYERS = null;
  // 時間割(秒): 0 暗くなる → 0.7 ステージ → 1.5〜 列ごとに みんな → アバター → 3・2・1 → パシャ
  // 掛け声: 言葉と、パシャの何秒前に出すか(声の録音と そろえてある。dougu/kinen_koe.py)
  // 2026-12-26 季節で変える(kinen.json「季節の掛け声」)。声の録音は メリークリスマス だけなので、ほかの季節は 文字だけ
  function KSEA() { return (CF['季節の掛け声'] || {})[window.OBRA_KOYOMI ? OBRA_KOYOMI.now() : 'なし'] || CF; }
  function KKOE() { return KSEA()['掛け声の声']; }
  function KWORDS() { var s = KSEA(); return s['掛け声'] && s['掛け声'].length ? s['掛け声'] : ['3', '2', '1']; }
  function KTIME() { var w = KWORDS(), t = KSEA()['掛け声の時間']; if (t && t.length === w.length) return t; var o = []; for (var i = 0; i < w.length; i++) o.push(-(w.length - i) * 0.7 + 0.35); return o; }
  // ---------- 声(島の 音を つけた人だけ。はじめは 音なし) ----------
  var OTO = { on: false, ctx: null, buf: null, loading: null };
  try { OTO.on = localStorage.getItem('obraOto') === '1'; } catch (e) {}   // 島で 音を つけた人(浜の「音をつける」・ここの「声あり」)は ずっと 音あり。つけていない人は 音なし(ノブさん 12-19)
  window.addEventListener('obra-oto', function (e) { OTO.on = !!(e.detail && e.detail.on); if (UI) document.querySelectorAll('.knOto').forEach(function (x) { x.textContent = otoLabel(); }); });
  function otoFetch(u) {          // 2026-12-20 音のファイルを 読む。置けない所(Claude の島のページ)では 文字に直した写し(<名前>.b64.txt)を 読む
    return fetch(u).then(function (r) { if (r.ok) return r.arrayBuffer(); throw new Error(u); }).catch(function () {
      return fetch(u + '.b64.txt').then(function (r) { if (!r.ok) throw new Error(u); return r.text(); }).then(function (t) { var s = atob(t.replace(/\s/g, '')), a = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i); return a.buffer; });
    });
  }
  function otoPrep() {                                  // ボタンを おした その時に 呼ぶ(iPhone は さわった時しか 音の準備が できない)
    if (!OTO.on || !KKOE()) return;
    var AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    if (!OTO.ctx) OTO.ctx = new AC();
    if (OTO.ctx.state === 'suspended') OTO.ctx.resume();
    if (!OTO.buf && !OTO.loading) OTO.loading = otoFetch(KKOE()).then(function (ab) {
      return new Promise(function (ok, ng) { OTO.ctx.decodeAudioData(ab, ok, ng); });
    }).then(function (b) { OTO.buf = b; }).catch(function (e) { console.warn('掛け声の声', e); OTO.loading = null; });
  }
  function otoPlay(at) {                                // at = 何秒後に 鳴らすか
    if (!OTO.on || !OTO.ctx || !OTO.buf || !KKOE()) return false;
    var src = OTO.ctx.createBufferSource(), g = OTO.ctx.createGain(); g.gain.value = 0.9; src.buffer = OTO.buf; src.connect(g); g.connect(OTO.ctx.destination);
    src.start(OTO.ctx.currentTime + Math.max(0, at)); return true;
  }
  function otoShutter() {                               // パシャ(小さな 音を その場で作る)
    if (!OTO.on || !OTO.ctx) return;
    var c = OTO.ctx, n = Math.round(c.sampleRate * 0.09), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, 3) * (i < n * 0.4 ? 1 : 0.5);
    var s2 = c.createBufferSource(), g = c.createGain(); g.gain.value = 0.35; s2.buffer = b; s2.connect(g); g.connect(c.destination); s2.start();
  }
  function otoLabel() { return OTO.on ? '🔊 声あり' : '🔇 声なし'; }
  function otoToggle(b) {
    OTO.on = !OTO.on; try { localStorage.setItem('obraOto', OTO.on ? '1' : '0'); } catch (e) {}
    if (OTO.on) otoPrep(); document.querySelectorAll('.knOto').forEach(function (x) { x.textContent = otoLabel(); x.setAttribute('aria-pressed', OTO.on ? 'true' : 'false'); });
  }
  function plan(nRows) {
    var t = 1.5, rows = []; for (var i = 0; i < Math.max(1, nRows); i++) { rows.push(t); t += 0.6; }
    var av = t + 0.2, lead = KTIME()[0] * -1; return { show: 0.7, rows: rows, av: av, cd: av + 0.6, shot: av + 0.6 + lead };
  }
  function trip() {
    if (BUSY || !READY) return; BUSY = true;
    if (!UI) buildUI();
    UI.ov.hidden = true; UI.stage.hidden = false; UI.cap.textContent = '✦ 花火のステージへ ✦'; UI.cap.style.opacity = '1'; UI.cd.textContent = ''; UI.flash.style.opacity = '0';
    document.body.classList.add('kinen-stage');
    loadLayers().then(function (L) {
      LAYERS = L;
      var BW = L.base.naturalWidth, BH = L.base.naturalHeight, AV = avatarLayer(BW, BH);
      var FX = Fx(Math.round(BW / 2), Math.round(BH / 2)), P = plan(L.hito.length), t0 = performance.now(), last = t0, nextB = P.show + 0.2, cdShown = 0, bigDone = false, voiced = false;
      TRIP = { L: L, AV: AV, FX: FX, P: P, t0: t0, skip: false };
      function fit() {
        var vw = UI.stage.clientWidth, vh = UI.stage.clientHeight, s = Math.min(vw / BW, vh / BH), dpr = Math.min(window.devicePixelRatio || 1, 2);
        var w = Math.round(BW * s), h = Math.round(BH * s);
        if (UI.cv.width !== Math.round(w * dpr)) { UI.cv.width = Math.round(w * dpr); UI.cv.height = Math.round(h * dpr); UI.cv.style.width = w + 'px'; UI.cv.style.height = h + 'px'; }
      }
      function ease(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
      function frame(now) {
        if (!TRIP) return;
        var dt = Math.min(0.05, (now - last) / 1000), t = (now - t0) / 1000; last = now;
        if (TRIP.skip && t < P.shot - 0.45) { t0 -= (P.shot - 0.45 - t) * 1000; t = P.shot - 0.45; TRIP.skip = false; voiced = true; }
        if (t > nextB && t < P.shot - 0.6) { FX.random(false); nextB = t + 0.3 + Math.random() * 0.45; }
        if (!bigDone && t > P.shot - 0.4) { bigDone = true; [[0.2, 0.16], [0.5, 0.1], [0.8, 0.17], [0.33, 0.33], [0.67, 0.32], [0.5, 0.26]].forEach(function (q, i) { FX.burst(['kiku', 'yanagi', 'botan', 'heart', 'hoshi', 'dosei'][i], q[0], q[1], true); }); }
        FX.step(dt);
        fit();
        var rows = P.rows.map(function (r) { return ease((t - r) / 0.5); }), avA = ease((t - P.av) / 0.35), avS = 0.82 + 0.18 * ease((t - P.av) / 0.35) + 0.04 * Math.sin(Math.min(1, Math.max(0, (t - P.av) / 0.5)) * Math.PI);
        var c = UI.cv.getContext('2d'); c.fillStyle = '#05060f'; c.fillRect(0, 0, UI.cv.width, UI.cv.height);
        drawScene(c, L, AV, FX.cv, UI.cv.width, UI.cv.height, { show: ease((t - P.show) / 0.8), rows: rows, av: avA, avS: avS });
        UI.cap.style.opacity = String(1 - ease((t - P.show - 0.6) / 0.6));
        var WORDS = KWORDS(), KT = KTIME(), n = 0;                                 // ノブさん 12-19「掛け声は メリークリスマス」。最後の言葉で パシャ
        for (var wi = 0; wi < WORDS.length; wi++) if (t >= P.shot + KT[wi]) n = wi + 1;
        var vs = P.shot + (KSEA()['掛け声の声の始まり'] || KT[0]) - 0.02; if (!voiced && t >= vs) { if (otoPlay(0) || t > vs + 0.4) voiced = true; }   // 声の読みこみが 少し おくれても 0.4秒までは 待って 鳴らす
        if (n > 0 && n !== cdShown) {
          cdShown = n; var wd = String(WORDS[n - 1]); UI.cd.textContent = wd;
          UI.cd.style.fontSize = wd.length <= 2 ? '' : 'min(' + Math.round(88 / wd.length) + 'vw,' + Math.round(560 / wd.length) + 'px)';
          UI.cd.classList.remove('pop'); void UI.cd.offsetWidth; UI.cd.classList.add('pop');
        }
        if (t >= P.shot) {                                                       // パシャ
          SNAP = FX.snap(); otoShutter(); UI.flash.style.transition = 'none'; UI.flash.style.opacity = '1';
          requestAnimationFrame(function () { UI.flash.style.transition = 'opacity .5s'; UI.flash.style.opacity = '0'; });
          var cv = compose(L, AV, SNAP);
          TRIP = null;
          toResult(cv).then(function () {
            setTimeout(function () { UI.cd.textContent = ''; UI.stage.hidden = true; document.body.classList.remove('kinen-stage'); UI.ov.hidden = false; drawPoses(); BUSY = false; }, 380);
          }).catch(fail);
          return;
        }
        requestAnimationFrame(frame);
      }
      requestAnimationFrame(frame);
    }).catch(fail);
  }
  function fail(e) {
    console.error('記念撮影', e); TRIP = null; BUSY = false;
    if (UI) { UI.stage.hidden = true; document.body.classList.remove('kinen-stage'); UI.ov.hidden = false; UI.st.textContent = 'うまく撮れませんでした。少ししてから もう一度 押してください。'; UI.img.style.opacity = '1'; }
  }
  // ポーズを かえる: 同じ花火の瞬間のまま、アバターだけ 描きなおす(すぐ)
  function take() {
    if (BUSY || !READY) return;
    if (!LAYERS || !SNAP) { trip(); return; }
    BUSY = true; UI.img.style.opacity = '0.35'; UI.st.textContent = '撮りなおしています…';
    setTimeout(function () {
      try { var AV = avatarLayer(LAYERS.base.naturalWidth, LAYERS.base.naturalHeight); toResult(compose(LAYERS, AV, SNAP)).catch(fail).then(function () { BUSY = false; }); }
      catch (e) { fail(e); }
    }, 30);
  }
  function fileName() { var d = new Date(); return 'obra_kinen_' + d.getFullYear() + two(d.getMonth() + 1) + two(d.getDate()) + '_' + two(d.getHours()) + two(d.getMinutes()) + '.jpg'; }
  function saveIt() {
    if (!UI.blob) return;
    var f = null; try { f = new File([UI.blob], fileName(), { type: 'image/jpeg' }); } catch (e) {}
    if (f && navigator.canShare && navigator.canShare({ files: [f] })) {
      navigator.share({ files: [f], title: 'オブラ・エテルナの記念写真' }).catch(function () {});
      return;
    }
    var a = document.createElement('a'); a.href = LAST_URL; a.download = fileName(); document.body.appendChild(a); a.click(); a.remove();
    UI.st.textContent = '保存されないときは、写真を長押しして「写真に保存」を選んでください。';
  }

  // ---------- 画面 ----------
  var CSS = [
    '#knSpot{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(max(18px,env(safe-area-inset-bottom)) + 252px);z-index:6;border:1px solid rgba(255,214,140,.8);border-radius:999px;padding:11px 20px;font-size:16px;font-weight:800;color:#2a1a08;background:linear-gradient(180deg,#fff3d6,#ffd27a);box-shadow:0 4px 16px rgba(0,0,0,.35);white-space:nowrap;max-width:92vw;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif}',
    'body.hito-near #knSpot{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 332px)}',
    'body.photo #knSpot,body.hito-talk #knSpot,body.kinen-stage #knSpot{display:none!important}',
    '#knStage{position:fixed;inset:0;z-index:31;background:#05060f;display:flex;align-items:center;justify-content:center;overflow:hidden;touch-action:none}',
    '#knStage[hidden]{display:none}',
    '#knStage canvas{display:block}',
    '#knStage .cap{position:absolute;left:0;right:0;top:42%;text-align:center;color:#f3e2b4;font:600 22px/1.4 "Hiragino Mincho ProN","Yu Mincho",serif;letter-spacing:.18em;text-shadow:0 0 18px rgba(255,200,120,.7);pointer-events:none;transition:opacity .2s}',
    '#knStage .cd{position:absolute;left:0;right:0;top:30%;text-align:center;color:#fff;font:800 min(26vw,150px)/1 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;text-shadow:0 0 30px rgba(255,190,90,.9),0 4px 0 rgba(0,0,0,.3);pointer-events:none}',
    '#knStage .cd.pop{animation:knPop .7s ease-out}',
    '@keyframes knPop{0%{transform:scale(1.8);opacity:0}25%{transform:scale(1);opacity:1}100%{transform:scale(.95);opacity:.55}}',
    '#knStage .fl{position:absolute;inset:0;background:#fff;opacity:0;pointer-events:none}',
    '#knStage .sk{position:absolute;right:max(12px,env(safe-area-inset-right));top:calc(max(12px,env(safe-area-inset-top)) + 4px);font:700 13px/1 "Hiragino Sans",sans-serif;border-radius:999px;padding:9px 13px;border:1px solid rgba(255,255,255,.35);background:rgba(0,0,0,.35);color:#eee;cursor:pointer}',
    '#knOv{position:fixed;inset:0;z-index:30;background:rgba(6,9,22,.94);display:flex;flex-direction:column;align-items:center;gap:10px;padding:calc(max(12px,env(safe-area-inset-top)) + 4px) 12px calc(max(12px,env(safe-area-inset-bottom)) + 6px);color:#f3ecda;font-family:"Hiragino Sans",sans-serif;overflow-y:auto;-webkit-overflow-scrolling:touch}',
    '#knOv[hidden]{display:none}',
    '#knOv .kt{display:flex;align-items:center;justify-content:space-between;width:min(460px,100%);gap:8px}',
    '#knOv .kt b{font-size:16px;color:#e3c27a;letter-spacing:.04em}',
    '#knOv button{font:700 14px/1 "Hiragino Sans",sans-serif;border-radius:999px;padding:10px 14px;border:1px solid rgba(227,194,122,.6);background:rgba(255,255,255,.06);color:#f3ecda;cursor:pointer}',
    '#knOv button[aria-pressed="true"]{background:#e3c27a;color:#1a1408;border-color:#e3c27a}',
    '#knOv button.go{background:linear-gradient(180deg,#ffe6ad,#ffbf5a);color:#2a1a08;border-color:rgba(255,214,140,.9);font-size:16px;padding:12px 22px}',
    '#knOv button:disabled{opacity:.45}',
    '#knOv img{display:block;max-width:min(460px,100%);max-height:calc(100vh - 250px);max-height:calc(100dvh - 250px);width:auto;height:auto;border-radius:4px;box-shadow:0 8px 30px rgba(0,0,0,.6);transition:opacity .2s;-webkit-touch-callout:default;user-select:auto}',
    '#knOv .row{display:flex;flex-wrap:wrap;gap:8px;justify-content:center}',
    '#knOv .st{min-height:1.2em;font-size:13px;color:#c8c0aa;text-align:center;line-height:1.6;max-width:min(460px,100%)}',
    '#knOv .note{font-size:11.5px;color:#a9a18c;text-align:center;line-height:1.7;max-width:min(460px,100%);margin:0}'
  ].join('\n');
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function btn(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; b.addEventListener('click', fn); return b; }
  function buildUI() {
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    UI = {};
    UI.spot = btn('', '📸 花火のステージで みんなと記念撮影', function () { open(); }); UI.spot.id = 'knSpot'; UI.spot.hidden = true;
    // ステージ(全く別の場所)
    UI.stage = el('div'); UI.stage.id = 'knStage'; UI.stage.hidden = true; UI.stage.setAttribute('role', 'dialog'); UI.stage.setAttribute('aria-label', '花火のステージで記念撮影');
    UI.cv = el('canvas'); UI.stage.appendChild(UI.cv);
    UI.cap = el('div', 'cap'); UI.stage.appendChild(UI.cap);
    UI.cd = el('div', 'cd'); UI.cd.setAttribute('aria-live', 'assertive'); UI.stage.appendChild(UI.cd);
    UI.flash = el('div', 'fl'); UI.stage.appendChild(UI.flash);
    UI.stage.appendChild(btn('sk', 'すぐ撮る ▶▶', function () { if (TRIP) TRIP.skip = true; }));
    if (KKOE()) { var ob = btn('sk knOto', otoLabel(), function () { otoToggle(ob); }); ob.style.right = 'auto'; ob.style.left = 'max(12px,env(safe-area-inset-left))'; ob.setAttribute('aria-pressed', OTO.on ? 'true' : 'false'); UI.stage.appendChild(ob); }
    // できた写真
    UI.ov = el('div'); UI.ov.id = 'knOv'; UI.ov.hidden = true; UI.ov.setAttribute('role', 'dialog'); UI.ov.setAttribute('aria-label', 'みんなとの記念写真');
    var t = el('div', 'kt'); t.appendChild(el('b', null, '📸 みんなと記念撮影')); t.appendChild(btn('', '島にもどる ✕', close)); UI.ov.appendChild(t);
    UI.img = el('img'); UI.img.alt = 'みんなとの記念写真'; UI.ov.appendChild(UI.img);
    UI.st = el('div', 'st'); UI.st.setAttribute('role', 'status'); UI.ov.appendChild(UI.st);
    UI.poses = el('div', 'row');
    POSES.forEach(function (p, i) { var b = btn('', p[0], function () { if (BUSY) return; POSE = i; drawPoses(); take(); }); UI.poses.appendChild(b); });
    UI.ov.appendChild(UI.poses);
    var r2 = el('div', 'row');
    UI.save = btn('go', '保存する・送る', saveIt); r2.appendChild(UI.save);
    r2.appendChild(btn('', '🎆 もう一回 撮る', function () { if (!BUSY) { otoPrep(); trip(); } }));
    if (KKOE()) { var ob2 = btn('knOto', otoLabel(), function () { otoToggle(ob2); }); ob2.setAttribute('aria-pressed', OTO.on ? 'true' : 'false'); r2.appendChild(ob2); }
    UI.edit = btn('', '名前・見た目を かえる', function () { close(); if (window.OBRA_nakama && OBRA_nakama.openEdit) OBRA_nakama.openEdit(); });
    r2.appendChild(UI.edit); UI.ov.appendChild(r2);
    UI.ov.appendChild(el('p', 'note', 'この写真は あなたの端末の中だけで作っています(どこにも送りません)。保存できないときは、写真を長押しして「写真に保存」を選んでください。'));
    document.body.appendChild(UI.spot); document.body.appendChild(UI.stage); document.body.appendChild(UI.ov);
  }
  function drawPoses() { Array.prototype.forEach.call(UI.poses.children, function (b, i) { b.setAttribute('aria-pressed', i === POSE ? 'true' : 'false'); }); }
  function open() {
    if (!READY) return false;
    if (!UI) buildUI();
    UI.save.disabled = true; drawPoses();
    var me = window.OBRA_nakama && OBRA_nakama.me ? OBRA_nakama.me() : null;
    UI.edit.textContent = me && me.n ? '名前・見た目を かえる' : '名前・見た目を 決める';
    SNAP = null; otoPrep(); trip(); return true;
  }
  function close() { if (UI) { UI.ov.hidden = true; UI.stage.hidden = true; document.body.classList.remove('kinen-stage'); } TRIP = null; BUSY = false; }

  // ---------- 三脚(ここで撮れる しるし。近くだけ描く) ----------
  function makeTripod() {
    var P = CF['三脚']; if (!P || TRIPOD || !H) return;
    var T = H.THREE, parts = [], wood = new T.Color('#5a3e28'), black = new T.Color('#1d1d22'), gold = new T.Color('#c9a35a');
    function add(geo, col, pos, rot) {
      var g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(pos[0], pos[1], pos[2]), new T.Quaternion().setFromEuler(new T.Euler(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0)), new T.Vector3(1, 1, 1)));
      var n = g.attributes.position.count, c = new Float32Array(n * 3); for (var i = 0; i < n; i++) { c[i * 3] = col.r; c[i * 3 + 1] = col.g; c[i * 3 + 2] = col.b; }
      g.setAttribute('color', new T.BufferAttribute(c, 3)); if (g.attributes.uv) g.deleteAttribute('uv'); parts.push(g); if (g !== geo) geo.dispose();
    }
    for (var i = 0; i < 3; i++) { var a = i / 3 * Math.PI * 2; add(new T.CylinderGeometry(0.018, 0.024, 1.42, 5), wood, [Math.cos(a) * 0.28, 0.68, Math.sin(a) * 0.28], [Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2]); }
    add(new T.BoxGeometry(0.3, 0.2, 0.18), black, [0, 1.46, 0]);
    add(new T.CylinderGeometry(0.06, 0.07, 0.12, 10), black, [0, 1.46, 0.14], [Math.PI / 2, 0, 0]);
    add(new T.CylinderGeometry(0.05, 0.05, 0.015, 10), gold, [0, 1.46, 0.205], [Math.PI / 2, 0, 0]);
    add(new T.BoxGeometry(0.08, 0.04, 0.05), gold, [0.08, 1.58, -0.02]);
    var geo = mergeGeos(T, parts), m = new T.Mesh(geo, new T.MeshLambertMaterial({ vertexColors: true }));
    var gz = H.hTerrain ? H.hTerrain(P.x, P.y) : 0;
    m.position.set(P.x, gz, -P.y); m.rotation.y = (P['向き'] || 0) * Math.PI / 180; m.name = '記念撮影の三脚';
    m.visible = false; H.scene.add(m); TRIPOD = m;
  }
  // ---------- 記念撮影の場所(2026-12-19 ノブさん「どこに行けば記念撮影なのか よく分からない。ここです という形で 1つ用意して」) ----------
  //   看板(両面)・足もとの丸い印・空に浮かぶ 📸 の目印(遠くから見える)・夜は 光の柱。ボタンは 印の上と まわり(kinen.json「撮影スポット」)
  var SPOT = null;
  function canvasTex(T, w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new T.CanvasTexture(c); if (T.SRGBColorSpace) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData.moyou = false; return t; }
  function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
  function camIcon(g, cx, cy, s, col) {          // カメラの絵(絵文字は 端末で 形が ちがうので 線で描く)
    g.fillStyle = col; roundRect(g, cx - s, cy - s * 0.55, s * 2, s * 1.3, s * 0.22); g.fill();
    g.fillRect(cx - s * 0.42, cy - s * 0.8, s * 0.84, s * 0.32);
    g.fillStyle = '#2a1d14'; g.beginPath(); g.arc(cx, cy + s * 0.1, s * 0.46, 0, 7); g.fill();
    g.fillStyle = col; g.beginPath(); g.arc(cx, cy + s * 0.1, s * 0.3, 0, 7); g.fill();
    g.fillStyle = '#2a1d14'; g.beginPath(); g.arc(cx, cy + s * 0.1, s * 0.17, 0, 7); g.fill();
  }
  function makeSpot() {
    var Q = CF['撮影スポット']; if (!Q || SPOT || !H) return;
    var T = H.THREE, gz = H.hTerrain ? H.hTerrain(Q.x, Q.y) : 0, root = new T.Group(); root.name = '記念撮影の場所';
    root.position.set(Q.x, gz, -Q.y);
    // 足もとの丸い印
    var ft = canvasTex(T, 512, 512, function (g, w) {
      g.clearRect(0, 0, w, w); g.strokeStyle = 'rgba(90,55,30,0.9)'; g.lineWidth = 34; g.beginPath(); g.arc(256, 256, 232, 0, 7); g.stroke(); g.strokeStyle = 'rgba(255,214,130,0.95)'; g.lineWidth = 22; g.beginPath(); g.arc(256, 256, 232, 0, 7); g.stroke();
      g.setLineDash([26, 20]); g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 196, 0, 7); g.stroke(); g.setLineDash([]);
      g.fillStyle = 'rgba(90,55,30,0.35)'; g.beginPath(); g.arc(256, 256, 186, 0, 7); g.fill();
      camIcon(g, 256, 214, 78, '#ffd682');
      g.fillStyle = '#fff1da'; g.font = '900 62px sans-serif'; g.textAlign = 'center'; g.fillText('ここに立つ', 256, 362);
    });
    var fm = new T.Mesh(new T.PlaneGeometry(Q['印の大きさ'] || 3.2, Q['印の大きさ'] || 3.2), new T.MeshBasicMaterial({ map: ft, transparent: true, depthWrite: false, opacity: 1 }));
    fm.rotation.x = -Math.PI / 2; fm.rotation.z = (Q['看板の向き'] || 0) * Math.PI / 180; fm.position.y = 0.06; fm.renderOrder = 3; root.add(fm);
    // 看板(木の足 2本+板。両面に 同じ字)
    var st = canvasTex(T, 640, 400, function (g, w, h) {
      g.fillStyle = '#3a2618'; roundRect(g, 0, 0, w, h, 34); g.fill();
      g.strokeStyle = '#ffd682'; g.lineWidth = 12; roundRect(g, 14, 14, w - 28, h - 28, 26); g.stroke();
      camIcon(g, 116, 150, 64, '#ffd682');
      g.fillStyle = '#fff1da'; g.textAlign = 'left'; g.font = '900 78px sans-serif'; g.fillText('記念撮影', 218, 146); g.font = '900 64px sans-serif'; g.fillText('はここ!', 218, 222);
      g.textAlign = 'center'; g.fillStyle = '#ffd682'; g.font = '800 34px sans-serif'; g.fillText('PHOTO SPOT  ✦  みんなが来た夜', w / 2, 300);
      g.fillStyle = '#f3e3c3'; g.font = '700 30px sans-serif'; g.fillText('まるい印に立って「📸」ボタンを押してね', w / 2, 352);
    });
    var sign = new T.Group(), SW = 2.4, SH = 1.5, mat = new T.MeshBasicMaterial({ map: st }), wood = new T.MeshLambertMaterial({ color: 0x5a3e28 });
    var f1 = new T.Mesh(new T.PlaneGeometry(SW, SH), mat); f1.position.set(0, 1.55, 0.04); sign.add(f1);
    var f2 = f1.clone(); f2.rotation.y = Math.PI; f2.position.z = -0.04; sign.add(f2);
    var board = new T.Mesh(new T.BoxGeometry(SW + 0.12, SH + 0.12, 0.06), wood); board.position.y = 1.55; sign.add(board);
    [-0.85, 0.85].forEach(function (x) { var leg = new T.Mesh(new T.BoxGeometry(0.1, 1.0, 0.1), wood); leg.position.set(x, 0.5, 0); sign.add(leg); });
    sign.position.set(Q['看板'][0] - Q.x, 0, -(Q['看板'][1] - Q.y)); sign.rotation.y = (Q['看板の向き'] || 0) * Math.PI / 180; root.add(sign);
    // 空に浮かぶ 目印(遠くからでも見える・いつも こちらを向く)
    var it = canvasTex(T, 256, 256, function (g) {
      var gr = g.createRadialGradient(128, 128, 60, 128, 128, 128); gr.addColorStop(0, 'rgba(255,214,130,0.55)'); gr.addColorStop(1, 'rgba(255,214,130,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
      g.fillStyle = '#ffd682'; g.beginPath(); g.arc(128, 128, 84, 0, 7); g.fill(); g.strokeStyle = '#fff1da'; g.lineWidth = 8; g.stroke();
      camIcon(g, 128, 124, 44, '#3a2618');
    });
    var icon = new T.Sprite(new T.SpriteMaterial({ map: it, transparent: true, depthWrite: false, fog: false })); icon.scale.set(3.2, 3.2, 1); icon.position.set(sign.position.x, 5.4, sign.position.z); icon.renderOrder = 7; root.add(icon);
    // 夜の 光の柱
    var bg = new T.CylinderGeometry(0.55, 0.9, 16, 16, 1, true), bc = new Float32Array(bg.attributes.position.count * 3);
    for (var i = 0; i < bg.attributes.position.count; i++) { var k = 1 - (bg.attributes.position.getY(i) + 8) / 16; bc[i * 3] = 1.0 * k; bc[i * 3 + 1] = 0.78 * k; bc[i * 3 + 2] = 0.45 * k; }
    bg.setAttribute('color', new T.BufferAttribute(bc, 3));
    var beam = new T.Mesh(bg, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.0, depthWrite: false, blending: T.AdditiveBlending, side: T.DoubleSide, fog: false }));
    beam.position.y = 8; beam.renderOrder = 5; root.add(beam);
    root.visible = false; H.scene.add(root);
    SPOT = { root: root, icon: icon, beam: beam, y0: icon.position.y, t: 0, night: 0 };
  }
  function mergeGeos(T, list) {
    var np = 0; list.forEach(function (g) { np += g.attributes.position.count; });
    var P = new Float32Array(np * 3), N = new Float32Array(np * 3), C = new Float32Array(np * 3), o = 0;
    list.forEach(function (g) { P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); C.set(g.attributes.color.array, o * 3); o += g.attributes.position.count; g.dispose(); });
    var geo = new T.BufferGeometry(); geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3)); geo.setAttribute('color', new T.BufferAttribute(C, 3)); return geo;
  }

  // ---------- 近くに来たら ボタン ----------
  function tick(dt) {
    uiT += dt; if (uiT < 0.15) return; uiT = 0;
    if (!READY || !H) return;
    var p = H.getPos(), walkV = p.view === 'walk', photo = document.body.classList.contains('photo'), intro = document.getElementById('intro'), introOn = !!(intro && intro.offsetWidth > 0);
    if (TRIPOD) { var tv = Math.hypot(p.x - CF['三脚'].x, p.y - CF['三脚'].y) < 70; if (TRIPOD.visible !== tv) TRIPOD.visible = tv; }
    if (SPOT) { var Q = CF['撮影スポット'], sv = Math.hypot(p.x - Q.x, p.y - Q.y) < (Q['見える距離'] || 260); if (SPOT.root.visible !== sv) SPOT.root.visible = sv; }
    var near = false;
    if (walkV && !photo && !introOn) (CF['場所'] || []).forEach(function (s) { if (Math.hypot(p.x - s.x, p.y - s.y) < (s.r || 6)) near = true; });
    if (near && !UI) buildUI();
    if (UI && UI.spot.hidden === near) UI.spot.hidden = !near;
  }

  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: 'みんなと記念撮影',
    build: function (host) { H = host; loadConf(); },
    time: function (name, L) { if (SPOT) SPOT.night = L.night || 0; if (TRIPOD && TRIPOD.material) TRIPOD.material.emissive && TRIPOD.material.emissive.setRGB(L.night * 0.06, L.night * 0.05, L.night * 0.04); },
    tick: function (dt) {
      if (SPOT && SPOT.root.visible) { SPOT.t += dt; SPOT.icon.position.y = SPOT.y0 + Math.sin(SPOT.t * 1.6) * 0.18; SPOT.beam.material.opacity = 0.16 * SPOT.night * (0.85 + 0.15 * Math.sin(SPOT.t * 2.1)); SPOT.beam.visible = SPOT.night > 0.05; }
      tick(dt);
    }
  });

  // なかま.js のパネルと 確かめ用
  window.OBRA_kinen = {
    ready: function () { return READY; },
    open: open,
    close: close,
    pose: function (i) { POSE = i; if (UI) drawPoses(); },
    take: function () { take(); },
    busy: function () { return BUSY; },
    conf: function () { return CF; },
    _setConf: function (j) { CF = j; READY = !!(j && j['絵'] && j['立つ所']); }
  };
})();
