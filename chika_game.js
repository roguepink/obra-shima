/* オブラ・エテルナ 地下の「地底ゲームセンター」  2026-12-05
   ノブさん「クリスタル(光るかけら)を使ったゲームも、簡単なゲームを試しに。UFOキャッチャー・射的・積み上げバランス・パズル。
             それが遊べるゲームセンターみたいなところを。映画館の近く」
   ・eiga.js が 箱・入口・看板・じゅうたん・天井の明かりを作る。ここは ゲーム機(立体)と 4つのゲーム(画面いっぱいの板)。
   ・1回 💎1(光るかけら)。かけらが足りないときは「おためし」(景品なし)で遊べる。
   ・とった景品と いちばんの記録は この端末に覚える(chika_asobi.js の ST に入れる)。 */
(function () {
  'use strict';
  window.OBRA_chika_game = { build: function (A, T) {
    var ARC = A.arcade; if (!ARC) return null;
    var THREE = A.THREE, K = A.K, b = ARC.box, Z = b.z, ROT = b.rot, group = A.group, hex = A.hex, TAU = Math.PI * 2;
    var ST = T.ST; if (!ST.gc) ST.gc = { prize: {}, best: {}, plays: 0 };
    var N0 = group.children.length;     // 2026-12-06 重さを測るため(自分が足した部品の はじめ)
    var tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpE = new THREE.Euler(), tmpC = new THREE.Color();
    function at(la, lb) { return b.Wp(la, lb); }
    function W3(la, lb, zz) { var p = at(la, lb); return new THREE.Vector3(p[0], zz, -p[1]); }
    var D = new A.Geo(), GL = new A.Geo();
    function box(la, lb, z0, z1, dl, dw, col, g) { var p = at(la, lb); K.bx(g || D, p[0], p[1], z0, z1, dl, dw, ROT, col); }
    function block(la, lb, dl, dw) { var pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) { return at(la + q[0] * dl / 2, lb + q[1] * dw / 2); }); K.blockPoly(pts, Z - 0.5, Z + 3); }

    // ================= 立体: 光る管・ゲーム機・景品カウンター =================
    var neonMat = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); neonMat.toneMapped = false;
    (function () {
      var g = new A.Geo();
      ARC.neon.forEach(function (n) { K.bx(g, n[0], n[1], n[2] - 0.04, n[2] + 0.04, n[3], 0.07, n[4], hex(n[5])); });
      var m = geoToBasic(g); group.add(m);
    })();
    function geoToBasic(g) {
      var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
      var c = new Float32Array(g.c.length); for (var i = 0; i < c.length; i++) c[i] = Math.min(1, g.c[i] * 1.6 + 0.1);
      bg.setAttribute('color', new THREE.BufferAttribute(c, 3)); var m = new THREE.Mesh(bg, neonMat); m.frustumCulled = false; return m;
    }
    function lightSign(la, lb, zz, w, h, draw, faceLa, faceLb) {
      var tex = K.srgb(K.canvasTex(Math.round(w * 160), Math.round(h * 160), draw, false));
      var p = at(la, lb), f = at(faceLa, faceLb); return A.signAt(p[0], p[1], zz, f[0], f[1], w, h, tex, 'out');
    }
    function neonText(txt, sub, c1, c2) {
      return function (g, W_, H_) {
        g.fillStyle = '#120a2a'; g.fillRect(0, 0, W_, H_); g.strokeStyle = c1; g.lineWidth = 6; g.shadowColor = c1; g.shadowBlur = 16; g.strokeRect(8, 8, W_ - 16, H_ - 16);
        g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.font = 'bold ' + Math.round(H_ * (sub ? 0.36 : 0.5)) + 'px "Hiragino Sans", sans-serif'; g.fillText(txt, W_ / 2, sub ? H_ * 0.4 : H_ / 2);
        if (sub) { g.shadowColor = c2; g.fillStyle = c2; g.font = 'bold ' + Math.round(H_ * 0.2) + 'px "Hiragino Sans", sans-serif'; g.fillText(sub, W_ / 2, H_ * 0.76); }
      };
    }
    var MACH = [];
    // --- UFOキャッチャー(奥の左。ならんで2台) ---
    var PLUSH = [];
    [-6.75, -4.35].forEach(function (lb, n) {
      var la = 7.0, col = n ? hex('#36c6ff') : hex('#ff5aa8');
      box(la, lb, Z, Z + 0.95, 2.0, 2.2, col); box(la, lb, Z + 0.95, Z + 1.0, 2.05, 2.25, hex('#f6f2ff'));
      box(la, lb, Z + 2.35, Z + 2.85, 2.05, 2.25, col); box(la - 1.03, lb, Z + 2.4, Z + 2.8, 0.03, 2.1, hex('#fff2a8'));
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { box(la + q[0] * 0.98, lb + q[1] * 1.08, Z + 0.95, Z + 2.35, 0.07, 0.07, hex('#f0f0ff')); });
      box(la - 0.75, lb + 0.75, Z + 0.95, Z + 1.35, 0.45, 0.45, hex('#ffe680'));       // 景品の出口(取り出し口のまわり)
      box(la - 1.02, lb + 0.75, Z + 0.25, Z + 0.7, 0.04, 0.5, hex('#0c0818'));
      box(la - 1.05, lb - 0.5, Z + 0.88, Z + 0.95, 0.25, 0.7, hex('#2a1e52'));        // ボタンの台
      // ガラス
      var g0 = W3(la, lb, Z + 1.65), gm = new THREE.Mesh(new THREE.BoxGeometry(1.94, 1.36, 2.14), new THREE.MeshBasicMaterial({ color: 0xbfe8ff, transparent: true, opacity: 0.1, depthWrite: false, fog: false }));
      gm.position.copy(g0); gm.rotation.y = ROT; gm.renderOrder = 9; group.add(gm);
      for (var i = 0; i < 16; i++) PLUSH.push([la + (rr() - 0.5) * 1.5, lb + (rr() - 0.5) * 1.5, Z + 1.06 + rr() * 0.22, 0.13 + rr() * 0.07, i]);
      MACH.push({ k: 'ufo', claw: null, la: la, lb: lb });
      block(la, lb, 2.2, 2.4);
    });
    function rr() { return Math.random(); }
    // ぬいぐるみ(まるい 頭+耳)。色は ろうそくの光の強さを かけて 1つずつ
    (function () {
      var hg = new THREE.SphereGeometry(1, 8, 6), n = PLUSH.length, mt = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }), im = new THREE.InstancedMesh(hg, mt, n * 5);
      var PC = [[1, 0.62, 0.75], [0.72, 0.52, 0.36], [1, 0.8, 0.36], [0.55, 0.82, 1], [0.55, 0.95, 0.55], [0.95, 0.95, 0.95], [0.78, 0.6, 1]];
      PLUSH.forEach(function (p, i) {
        var w = at(p[0], p[1]), c = PC[i % PC.length], L = Math.min(1.1, 0.45 + A.lightAt(w[0], w[1], p[2] + 0.4) * 0.5);
        // 2026-12-06 耳を 左右に(前は 前後で 雲のように見えた)・前を向いた 目を 足した
        [[0, 0, 0, 1], [0, -0.62, 0.72, 0.4], [0, 0.62, 0.72, 0.4], [-0.9, -0.32, 0.12, 0.13, 1], [-0.9, 0.32, 0.12, 0.13, 1]].forEach(function (e, j) {
          var q = at(p[0] + e[0] * p[3], p[1] + e[1] * p[3]); tmpP.set(q[0], p[2] + e[2] * p[3], -q[1]); tmpS.set(p[3] * e[3], p[3] * e[3], p[3] * e[3]); tmpQ.identity(); tmpM.compose(tmpP, tmpQ, tmpS); im.setMatrixAt(i * 5 + j, tmpM);
          if (e[4]) im.setColorAt(i * 5 + j, tmpC.setRGB(0.06, 0.04, 0.08)); else im.setColorAt(i * 5 + j, tmpC.setRGB(c[0] * L, c[1] * L, c[2] * L));
        });
      });
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.frustumCulled = false; group.add(im);
    })();
    // クレーン(つめ): 動く
    var CLAWS = [];
    MACH.filter(function (m) { return m.k === 'ufo'; }).forEach(function (m, n) {
      var cg = new THREE.Group(), mt = new THREE.MeshBasicMaterial({ color: 0xd8d8e8, fog: false });
      var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.5, 6), mt); rod.position.y = 0.25; cg.add(rod);
      var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.08, 10), new THREE.MeshBasicMaterial({ color: n ? 0x36c6ff : 0xff5aa8, fog: false })); cg.add(hub);
      for (var k = 0; k < 3; k++) { var arm = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.28, 0.025), mt); var a = k / 3 * TAU; arm.position.set(Math.cos(a) * 0.09, -0.13, Math.sin(a) * 0.09); arm.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35); cg.add(arm); }
      group.add(cg); CLAWS.push({ g: cg, m: m, ph: n * 2.1 });
    });
    MACH.push({ k: 'ufo-play', name: 'UFOキャッチャー', game: 'ufo', spot: [5.0, -5.55], face: [8, -5.55] });
    lightSign(7.0, -5.55, Z + 3.35, 4.4, 0.75, neonText('UFOキャッチャー', null, '#ff5aa8'), 0, -5.55);

    // --- 積み上げバランス(奥の右) ---
    (function () {
      var la = 7.0, lb = 5.4;
      box(la, lb, Z, Z + 0.8, 2.4, 2.4, hex('#3a2c6a')); box(la, lb, Z + 0.8, Z + 0.86, 2.5, 2.5, hex('#ffd54a'));
      var CC = ['#ff5aa8', '#36d6ff', '#ffd54a', '#7cff7a', '#b07cff', '#ff8a4a', '#5af0d0', '#ff5aa8', '#36d6ff'], zz = Z + 0.86, off = 0, wv = 1.6;
      for (var i = 0; i < 9; i++) { off += (Math.sin(i * 2.3) * 0.12); wv -= 0.07; box(la, lb + off, zz, zz + 0.22, 1.2, wv, hex(CC[i]), GL); zz += 0.22; }
      box(la + 1.05, lb, Z + 0.86, Z + 4.3, 0.12, 0.12, hex('#c8c8d8')); box(la + 0.2, lb, Z + 4.2, Z + 4.32, 1.8, 0.12, hex('#c8c8d8'));       // つり下げの うで
      box(la - 0.6, lb + 0.6, Z + 3.6, Z + 3.82, 1.2, 1.0, hex('#ffd54a'), GL); box(la - 0.6, lb + 0.6, Z + 3.82, Z + 4.2, 0.03, 0.03, hex('#c8c8d8'));
      block(la, lb, 2.6, 2.6);
      MACH.push({ k: 'tsumi', name: '積み上げバランス', game: 'tsumi', spot: [5.0, 5.4], face: [8, 5.4] });
      lightSign(la, lb, Z + 4.9, 3.8, 0.7, neonText('積み上げバランス', null, '#ffd54a'), 0, lb);
    })();

    // --- 射的(左のかべ) ---
    (function () {
      var lb = -6.2;
      box(-1.0, lb, Z, Z + 1.0, 5.6, 0.8, hex('#8a4a2a')); box(-1.0, lb, Z + 1.0, Z + 1.08, 5.8, 0.95, hex('#c88a50'));
      for (var s = 0; s < 3; s++) box(-1.0, -8.05, Z + 1.0 + s * 0.7, Z + 1.08 + s * 0.7, 5.4, 0.7, hex('#6a3a20'));
      // 景品(的): 小さな箱・つつ
      var TC = ['#ff5aa8', '#36d6ff', '#ffd54a', '#7cff7a', '#b07cff', '#ffffff', '#ff8a4a'];
      for (var s2 = 0; s2 < 3; s2++) for (var q = 0; q < 6; q++) { var la2 = -3.3 + q * 0.92, h = 0.2 + ((q + s2) % 3) * 0.1; box(la2, -8.0, Z + 1.08 + s2 * 0.7, Z + 1.08 + s2 * 0.7 + h, 0.24, 0.24, hex(TC[(q * 3 + s2) % TC.length])); }
      // しまの ひさし
      for (var k = 0; k < 8; k++) box(-3.8 + k * 0.7 + 0.35, -7.0, Z + 3.25, Z + 3.35, 0.7, 2.2, hex(k % 2 ? '#ffffff' : '#e8304a'));
      // コルクの鉄砲
      [-2.6, -1.0, 0.6].forEach(function (la3) { box(la3, lb + 0.1, Z + 1.09, Z + 1.16, 0.08, 0.7, hex('#3a2a1a')); box(la3, lb + 0.35, Z + 1.09, Z + 1.2, 0.14, 0.24, hex('#6a4a2a')); });
      [[-1.0, lb, 6.0, 1.0], [-1.0, -7.6, 6.0, 1.6]].forEach(function (q) { block(q[0], q[1], q[2], q[3]); });
      MACH.push({ k: 'shateki', name: '射的', game: 'shateki', spot: [-1.0, -4.6], face: [-1.0, -8] });
      lightSign(-1.0, -7.9, Z + 3.85, 3.4, 0.7, neonText('射 的', 'コルクで 景品を 落とせ', '#ff4f6a', '#ffe680'), -1.0, 0);
    })();

    // --- 光のパズル(右のかべ。台が2つ) ---
    var puzTex = K.srgb(K.canvasTex(256, 256, function (g, W_, H_) { drawPuzzleArt(g, W_, H_); var s = W_ / 3; g.strokeStyle = '#120a2a'; g.lineWidth = 6; for (var i = 1; i < 3; i++) { g.beginPath(); g.moveTo(i * s, 0); g.lineTo(i * s, H_); g.moveTo(0, i * s); g.lineTo(W_, i * s); g.stroke(); } g.fillStyle = '#120a2a'; g.fillRect(2 * s + 3, 2 * s + 3, s - 6, s - 6); }, false));
    [-2.5, -0.1].forEach(function (la) {
      var lb = 7.55;
      box(la, lb, Z, Z + 1.95, 1.0, 1.0, hex('#2a1e62')); box(la, lb, Z + 1.95, Z + 2.35, 1.05, 1.1, hex('#36d6ff'));
      box(la, lb - 0.55, Z + 0.95, Z + 1.0, 1.0, 0.25, hex('#120a2a'));
      var sm = new THREE.MeshBasicMaterial({ map: puzTex, fog: false }); sm.toneMapped = false;
      var sc = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.78), sm), p = W3(la, lb - 0.51, Z + 1.45); sc.position.copy(p);
      var f = at(la, 0); sc.lookAt(new THREE.Vector3(f[0], Z + 1.45, -f[1])); group.add(sc);
      block(la, lb, 1.2, 1.3);
    });
    MACH.push({ k: 'puzzle', name: '光のパズル', game: 'puzzle', spot: [-1.3, 5.9], face: [-1.3, 8] });
    lightSign(-1.3, 8.1, Z + 3.1, 3.4, 0.7, neonText('光のパズル', '絵を もとに もどそう', '#36d6ff', '#c8f4ff'), -1.3, 0);

    // --- 景品カウンター(入口の右) ---
    (function () {
      box(-6.8, 6.4, Z, Z + 1.05, 3.4, 0.8, hex('#5a2a6a')); box(-6.8, 6.4, Z + 1.05, Z + 1.12, 3.6, 0.95, hex('#ffd54a'));
      for (var s = 0; s < 3; s++) box(-6.8, 8.05, Z + 0.9 + s * 0.75, Z + 0.96 + s * 0.75, 3.6, 0.7, hex('#3a2a52'));
      var gemsL = [];
      for (var s2 = 0; s2 < 3; s2++) for (var q = 0; q < 7; q++) { var p = at(-8.3 + q * 0.5, 8.0); gemsL.push([p[0], p[1], Z + 1.12 + s2 * 0.75, 0.16, 0.34, 0.15, q * 1.3, 0.4 + 0.6 * ((q * 5 + s2) % 3) / 2, 0.5 + 0.5 * ((q + s2) % 2), 1.0 - 0.4 * ((q * 2 + s2) % 3) / 2]); }
      if (A.gems) A.gems(gemsL, A.prismGeo, true);
      block(-6.8, 6.6, 3.8, 1.2); block(-6.8, 8.0, 3.8, 0.9);
      MACH.push({ k: 'prize', name: '景品カウンター', game: null, spot: [-6.8, 5.0], face: [-6.8, 8] });
      lightSign(-6.8, 8.1, Z + 3.4, 3.0, 0.7, neonText('景品カウンター', 'とった景品と 記録', '#ffd54a', '#fff2a8'), -6.8, 0);
    })();
    // まん中: 大きな 光る水晶の台(待ち合わせの目じるし)
    (function () {
      box(1.6, 0, Z, Z + 0.6, 1.6, 1.6, hex('#3a2c6a')); box(1.6, 0, Z + 0.6, Z + 0.66, 1.7, 1.7, hex('#ffd54a'));
      var p = at(1.6, 0); if (A.gems) A.gems([[p[0], p[1], Z + 0.66, 0.7, 2.2, 0.05, 0, 0.7, 0.85, 1.0], [p[0] + 0.35, p[1] + 0.2, Z + 0.66, 0.4, 1.2, 0.35, 0.8, 1.0, 0.6, 0.9], [p[0] - 0.3, p[1] - 0.25, Z + 0.66, 0.38, 1.0, 0.4, 3.6, 0.6, 1.0, 0.7]], A.prismGeo, true);
      block(1.6, 0, 1.9, 1.9);
    })();
    // 天井の明かり(光る四角)
    (function () { var g = new A.Geo(); (ARC.lamps || []).forEach(function (q) { box(q[0], q[1], Z + b.h - 0.12, Z + b.h - 0.04, 1.1, 1.1, hex('#fff4d8'), g); }); group.add(geoToBasic(g)); })();
    A.toMesh(D, A.MAT_DECO, { gain: 1.0 });
    (function () { var m = geoToBasic(GL); group.add(m); })();      // 光る積み木(積み上げの見本)

    // ================= ゲームの板(画面いっぱい) =================
    //   2026-12-05 見た目を作り直し(本物のゲーム機の質に)。重い絵(ぼかし・大きなグラデーション)は
    //   開くときに 1回だけ 別の canvas に描いて、毎フレームは それを 貼るだけ。画像ファイルは 使わない。
    var css=document.createElement('style');
    var FF='"Hiragino Maru Gothic ProN","Hiragino Sans","Noto Sans JP",sans-serif';
    css.textContent=[
      '#gcOv{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:radial-gradient(ellipse at 50% 35%,rgba(34,28,92,.9),rgba(5,3,16,.95));touch-action:none;user-select:none;-webkit-user-select:none}',
      '#gcBox{width:min(96vw,440px);display:flex;flex-direction:column;gap:8px;align-items:stretch;color:#fff;font:14px/1.4 '+FF+'}',
      '#gcHead{display:flex;align-items:center;gap:8px}',
      '#gcHead b{flex:1;font-size:18px;color:#ffe08a;letter-spacing:.04em;text-shadow:0 2px 0 #7a4a12,0 0 12px rgba(255,190,80,.55);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
      '#gcHead b:before{content:"✦ ";color:#8fe0ff}#gcHead b:after{content:" ✦";color:#8fe0ff}',
      '#gcHead span{background:linear-gradient(#1c2466,#10153e);border:1px solid #d9a845;border-radius:999px;padding:6px 11px;color:#fff3c8;white-space:nowrap}',
      '#gcHead button,#gcFoot button{font:700 15px/1 '+FF+';border:2px solid #fff4c6;border-radius:999px;padding:12px 18px;min-height:46px;color:#3a1c00;background:linear-gradient(#fff0a8,#f7c640 55%,#e09a1c);box-shadow:0 5px 0 #8a5410,0 8px 14px rgba(0,0,0,.45);transition:transform .05s,box-shadow .05s;-webkit-tap-highlight-color:transparent}',
      '#gcHead button{background:linear-gradient(#2a3380,#161c50);color:#ffe9a8;border-color:#d9a845;padding:8px 13px;min-height:36px;box-shadow:0 3px 0 #070a24}',
      '#gcHead button:active,#gcFoot button:active,#gcFoot button.dn{transform:translateY(4px);box-shadow:0 1px 0 #6a3e08,0 2px 5px rgba(0,0,0,.45)}',
      '#gcCv{border-radius:16px;background:#0b0e2a;box-shadow:0 0 0 3px #d4a446,0 0 0 6px #141a4a,0 0 0 7px rgba(212,164,70,.4),0 0 34px rgba(255,196,90,.32);touch-action:none}',
      '#gcFoot{display:flex;gap:10px;justify-content:center;flex-wrap:wrap;padding-bottom:4px}',
      '#gcFoot button.b2{background:linear-gradient(#c8f6ff,#4ad2ff 55%,#1c98d8);box-shadow:0 5px 0 #0c5a8a,0 8px 14px rgba(0,0,0,.45)}',
      '#gcFoot button.b3{background:linear-gradient(#fff,#e2dcff 55%,#b8aef0);box-shadow:0 5px 0 #5a4ea0,0 8px 14px rgba(0,0,0,.45)}',
      '#gcMsg{text-align:center;min-height:20px;color:#ffe9b0;text-shadow:0 1px 2px #000}'
    ].join('\n');
    document.head.appendChild(css);
    var OV=null, CV=null, CX=null, RAF=0, G=null, CW=360, CH=520;
    function el(tag, attrs, html) {var e=document.createElement(tag);for (var k in attrs) e.setAttribute(k, attrs[k]);if (html !== undefined) e.innerHTML=html;return e;}
    function cvP(e) {var r=CV.getBoundingClientRect();return [(e.clientX-r.left) / r.width * CW, (e.clientY-r.top) / r.height * CH];}
    function openGame(kind, free) {
      closeGame();
      OV=el('div', {id: 'gcOv'});var bx=el('div', {id: 'gcBox'});OV.appendChild(bx);
      var head=el('div', {id: 'gcHead'});head.innerHTML='<b></b><span id="gcCoin"></span><button id="gcX">✕ とじる</button>';bx.appendChild(head);
      CV=el('canvas', {id: 'gcCv', width: CW * 2, height: CH * 2});bx.appendChild(CV);CX=CV.getContext('2d');CX.setTransform(2, 0, 0, 2, 0, 0);
      bx.appendChild(el('div', {id: 'gcMsg'}));bx.appendChild(el('div', {id: 'gcFoot'}));
      ['pointerdown', 'pointerup', 'pointermove', 'click', 'touchstart', 'touchend', 'wheel'].forEach(function (ev) {OV.addEventListener(ev, function (e) {e.stopPropagation();}, {passive: ev==='wheel'||ev.indexOf('touch')===0});});
      document.body.appendChild(OV);fit();window.addEventListener('resize', fit);
      document.getElementById('gcX').onclick=function () {closeGame();};
      FX.length=0;
      G=GAMES[kind](free);G.kind=kind;G.free=free;head.querySelector('b').textContent=G.title+(free ? '(おためし)' : '');
      coinTxt();
      CV.addEventListener('pointerdown', function (e) {var p=cvP(e);try {CV.setPointerCapture(e.pointerId);} catch (er) {} if (G&&G.tap) G.tap(p[0], p[1], e);e.preventDefault();});
      CV.addEventListener('pointermove', function (e) {if (G&&G.move) {var p=cvP(e);G.move(p[0], p[1], e);}});
      CV.addEventListener('pointerup', function (e) {if (G&&G.up) {var p=cvP(e);G.up(e, p[0], p[1]);}});
      var last=performance.now();
      (function loop(now) {RAF=requestAnimationFrame(loop);var dt=Math.min(0.05, (now-last) / 1000);last=now;if (G) {G.step(dt);fxStep(dt);CX.setTransform(2, 0, 0, 2, 0, 0);G.draw(CX);fxDraw(CX);}})(last);
      ST.gc.plays=(ST.gc.plays||0)+1;T.save();
      window.OBRA_HOLD=true;      // 2026-12-06 ゲームの板の うしろで 島を描かない(スマホが軽い。大広間と同じ)
   }
    function fit() {     // 画面に おさまる大きさ(上の題名・下のボタンが はみ出さない)
      if (!CV) return;var bx=document.getElementById('gcBox'), aw=Math.min(440, window.innerWidth * 0.96), ah=window.innerHeight-170;
      var k=Math.max(0.4, Math.min(aw / CW, ah / CH));CV.style.width=Math.round(CW * k)+'px';CV.style.height=Math.round(CH * k)+'px';CV.style.alignSelf='center';
      if (bx) bx.style.width=Math.max(300, Math.round(CW * k))+'px';
   }
    function closeGame() {var was=!!OV;window.removeEventListener('resize', fit);if (RAF) cancelAnimationFrame(RAF);RAF=0;if (OV&&OV.parentNode) OV.parentNode.removeChild(OV);OV=null;G=null;if (was) window.OBRA_HOLD=false;T.refreshPanel();}
    function coinTxt() {var c=document.getElementById('gcCoin');if (c) c.textContent='💎 '+T.coins();}
    function msg(t) {var m=document.getElementById('gcMsg');if (m) m.textContent=t;}
    function foot(btns) {
      var f=document.getElementById('gcFoot');if (!f) return;f.innerHTML='';
      btns.forEach(function (bt) {
        var e=el('button', bt.cls ? {'class': bt.cls} : {}, bt.t);if (bt.dis) e.disabled=true;e.onclick=function (ev) {ev.stopPropagation();T.ac();bt.f();};
        e.addEventListener('pointerdown', function () {e.classList.add('dn');});['pointerup', 'pointerleave', 'pointercancel'].forEach(function (k) {e.addEventListener(k, function () {e.classList.remove('dn');});});
        if (bt.hold) {e.onpointerdown=function (ev) {ev.stopPropagation();T.ac();bt.hold(true);};e.onpointerup=e.onpointerleave=function () {bt.hold(false);};} f.appendChild(e);
     });
   }
    function win(name, emoji, n) {
      if (G&&G.free) {msg('🎉 '+emoji+' '+name+'(おためしなので 景品は なし)');return;}
      ST.gc.prize[name]=(ST.gc.prize[name]||0)+(n||1);T.save();T.chime();
      msg('🎉 景品ゲット! '+emoji+' '+name);T.toast('🎉 景品ゲット! '+emoji+' '+name+'(景品カウンターで 見られます)');
   }
    function best(k, v, lower) {var o=ST.gc.best[k];if (o===undefined||(lower ? v<o : v>o)) {ST.gc.best[k]=v;T.save();return true;} return false;}
    function again(kind) {return {t: '🔁 もう1回(💎1)', f: function () {if (!G.free&&!T.spend(1)) {msg('💎が たりません。鍾乳洞で 光るかけらを 集めてね');return;} openGame(kind, G ? G.free : false);}};}

    // ---- 描く道具 ----
    function ADD(g) {g.globalCompositeOperation='lighter';} function NRM(g) {g.globalCompositeOperation='source-over';}
    function FR(g,c,x,y,w,h) {g.fillStyle=c;g.fillRect(x,y,w,h);} function SK(g,c,w) {g.strokeStyle=c;g.lineWidth=w;g.stroke();}
    function rnd(a,b) {return a+Math.random()*(b-a);}
    function mk(w,h,fn) {var c=document.createElement('canvas');c.width=Math.ceil(w*2);c.height=Math.ceil(h*2);var g=c.getContext('2d');g.scale(2,2);fn(g,w,h);return c;}
    function lg(g,x0,y0,x1,y1,st) {var r=g.createLinearGradient(x0,y0,x1,y1);for (var i=0;i<st.length;i += 2) r.addColorStop(st[i],st[i+1]);return r;}
    function rg(g,x,y,r1,st,fx,fy) {var r=g.createRadialGradient(fx===undefined ? x : fx,fy===undefined ? y : fy,0,x,y,r1);for (var i=0;i<st.length;i += 2) r.addColorStop(st[i],st[i+1]);return r;}
    function ell(g,x,y,rx,ry,f,rot) {g.beginPath();g.ellipse(x,y,Math.max(0.01,rx),Math.max(0.01,ry),rot||0,0,TAU);if (f) {g.fillStyle=f;g.fill();}}
    function poly(g,p,f) {g.beginPath();g.moveTo(p[0],p[1]);for (var i=2;i<p.length;i += 2) g.lineTo(p[i],p[i+1]);g.closePath();if (f) {g.fillStyle=f;g.fill();}}
    function rrect(g,x,y,w,h,r) {g.beginPath();g.moveTo(x+r,y);g.arcTo(x+w,y,x+w,y+h,r);g.arcTo(x+w,y+h,x,y+h,r);g.arcTo(x,y+h,x,y,r);g.arcTo(x,y,x+w,y,r);g.closePath();}
    function star8(g,x,y,R,r,f) {var p=[];for (var i=0;i<16;i++) {var a=i/16*TAU,q=i % 2 ? r : R;p.push(x+Math.cos(a)*q,y+Math.sin(a)*q);} poly(g,p,f);}
    var GLW={},STR={},SHD=null;
    function glow(c) {return GLW[c]||(GLW[c]=mk(48,48,function (g) {FR(g,rg(g,24,24,24,[0,'rgba('+c+',1)',0.22,'rgba('+c+',.5)',1,'rgba('+c+',0)']),0,0,48,48);}));}
    function starS(c) {return STR[c]||(STR[c]=mk(32,32,function (g) {g.drawImage(glow(c),2,2,28,28);poly(g,[16,1,17.6,14.4,31,16,17.6,17.6,16,31,14.4,17.6,1,16,14.4,14.4],'#fff');}));}
    function shd() {return SHD||(SHD=mk(48,16,function (g) {ell(g,24,8,24,8,rg(g,24,8,24,[0,'rgba(0,0,0,.7)',0.6,'rgba(0,0,0,.3)',1,'#0000']));}));}
    function gl(g,c,x,y,r,a) {g.globalAlpha=a===undefined ? 1 : Math.max(0,Math.min(1,a));g.drawImage(glow(c),x-r,y-r,r*2,r*2);g.globalAlpha=1;}
    function fancy(g,t,x,y,sz,f1,edge) {     // 題名の 飾り文字(金。ふちどり)
      g.font='900 '+sz+'px '+FF;g.textAlign='center';g.textBaseline='middle';g.lineJoin='round';
      g.lineWidth=sz*0.3;g.strokeStyle=edge||'#2a1203';g.strokeText(t,x,y+sz*0.07);
      g.lineWidth=sz*0.12;g.strokeStyle='rgba(255,248,214,.95)';g.strokeText(t,x,y);
      g.fillStyle=f1||lg(g,0,y-sz*0.5,0,y+sz*0.5,[0,'#fffbe0',0.42,'#ffd65a',0.58,'#e39a1e',1,'#ffe18a']);g.fillText(t,x,y);
  }
    function txt(g,t,x,y,sz,col,al,edge) {g.font='900 '+sz+'px '+FF;g.textAlign=al||'center';g.textBaseline='middle';g.lineJoin='round';if (edge) {g.lineWidth=sz*0.22;g.strokeStyle=edge;g.strokeText(t,x,y);} g.fillStyle=col;g.fillText(t,x,y);}
    var AZ=null;
    function azu(g) {     // スペインの タイル(アズレージョ)の もよう
      if (!AZ) AZ=mk(24,24,function (q) {q.fillStyle='#efe8d4';q.fillRect(0,0,24,24);[[0,0],[24,0],[0,24],[24,24]].forEach(function (c) {ell(q,c[0],c[1],7,7,'#2b5cb8');ell(q,c[0],c[1],3,3,'#efe8d4');});star8(q,12,12,9.5,4.6,'#2b5cb8');star8(q,12,12,5.4,2.6,'#efe8d4');ell(q,12,12,2,2,'#d8a23a');});
      var p=g.createPattern(AZ,'repeat');try {p.setTransform(new DOMMatrix([0.5,0,0,0.5,0,0]));} catch (e) {} return p;
  }
    function goldRim(g,x,y,w,h,r,lw) {rrect(g,x,y,w,h,r);SK(g,lg(g,x,y,x+w*0.3,y+h,[0,'#fff3b8',0.35,'#d9a23e',0.7,'#8a5a14',1,'#f2c868']),lw||3);}

    // ---- 紙ふぶき・光(4つの ゲームで 共通) ----
    var FX=[],CONF=['#ffd65a','#ff6fb0','#5fd8ff','#ffffff','#9dff8a','#c99bff'];
    function confetti(x,y,n,up) {for (var i=0;i<n;i++) FX.push({k: 0,x: x+rnd(-20,20),y: y,vx: rnd(-1,1)*190,vy: -rnd(160,420)*(up||1),r: rnd(0,TAU),vr: rnd(-12,12),w: rnd(4,7),h: rnd(7,11),c: CONF[i % CONF.length],l: rnd(2.2,3.2),t: 0});}
    function sparks(x,y,n,col,sp) {for (var i=0;i<n;i++) {var a=rnd(0,TAU),v=rnd(0.3,1)*(sp||160);FX.push({k: 1,x: x,y: y,vx: Math.cos(a)*v,vy: Math.sin(a)*v,l: rnd(0.45,0.9),t: 0,s: rnd(5,12),c: col||'255,236,170'});}}
    function ring(x,y,r,col,sq) {FX.push({k: 2,x: x,y: y,r: r,l: 0.7,t: 0,c: col||'255,230,150',sq: sq||1});}
    function pop(t,x,y,sz) {for(var i=FX.length-1;i>=0;i--)if(FX[i].k===3)FX.splice(i,1);FX.push({k: 3,x: x,y: y,txt: t,sz: sz||30,l: 1.7,t: 0});}
    function flash(x,y,r,col) {FX.push({k: 4,x: x,y: y,r: r,l: 0.55,t: 0,c: col||'255,240,190'});}
    function fxStep(dt) {
      for (var i=FX.length-1;i >= 0;i--) {
        var f=FX[i];f.t += dt;if (f.t>f.l) {FX.splice(i,1);continue;}
        if (f.k===0) {f.vy += 320*dt;f.vx *= Math.pow(0.3,dt);f.vy *= Math.pow(0.1,dt);f.x += (f.vx+Math.sin(f.t*6+f.r)*34)*dt;f.y += f.vy*dt;f.r += f.vr*dt;}
        else if (f.k===1) {f.vx *= Math.pow(0.04,dt);f.vy=f.vy*Math.pow(0.04,dt)+50*dt;f.x += f.vx*dt;f.y += f.vy*dt;}
    }
  }
    function fxDraw(g) {
      for (var i=0;i<FX.length;i++) {
        var f=FX[i],a=1-f.t/f.l;
        if (f.k===0) {var c=Math.cos(f.r),s=Math.sin(f.r),fl=Math.cos(f.t*9+f.r);g.globalAlpha=Math.min(1,a*3);g.setTransform(2*c*fl,2*s*fl,-2*s,2*c,2*f.x,2*f.y);FR(g,f.c,-f.w/2,-f.h/2,f.w,f.h);}
        else if (f.k===1) {ADD(g);g.globalAlpha=a;g.drawImage(starS(f.c),f.x-f.s,f.y-f.s,f.s*2,f.s*2);NRM(g);}
        else if (f.k===2) {var rr=f.r*(0.3+(1-a)*1.3);g.globalAlpha=a;g.strokeStyle='rgba('+f.c+',1)';g.lineWidth=1+a*5;ell(g,f.x,f.y,rr,rr*f.sq);g.stroke();}
        else if (f.k===4) {ADD(g);gl(g,f.c,f.x,f.y,f.r*(0.6+(1-a)*0.6),a);NRM(g);}
    }
      g.setTransform(2,0,0,2,0,0);g.globalAlpha=1;
      for (i=0;i<FX.length;i++) {
        f=FX[i];if (f.k !== 3) continue;a=1-f.t/f.l;
        var sc=f.t<0.18 ? f.t/0.18*1.25 : Math.max(1,1.25-(f.t-0.18)*1.6);
        g.globalAlpha=Math.min(1,a*2.5);g.save();g.translate(f.x,f.y-f.t*18);g.scale(sc,sc);txt(g,f.txt,0,0,f.sz,'#ffe36a','center','#3a1606');g.restore();
    }
      g.globalAlpha=1;
  }

    // ---- ぬいぐるみ(canvas で 描く。種類ごとに 形が ちがう) ----
    var PL={'うさぎ': ['#ffd9e6','#fff6f9','#e09ab2'],'くま': ['#b88152','#e6b98c','#74481f'],'きつね': ['#f39a3c','#ffd29a','#b0581a'],'ぺんぎん': ['#34457e','#6274b4','#18204a'],'かえる': ['#72cc4e','#bff294','#3a8424'],'ねこ': ['#a5aaba','#e6e9f0','#666c80'],'ひよこ': ['#ffd84a','#fff6b0','#dc9a14']},PLS={};
    function plush(n) {return PLS[n]||(PLS[n]=mk(64,64,function (g) {drawPlush(g,n,PL[n]);}));}
    function plushG(n) {return PLS['金'+n]||(PLS['金'+n]=mk(64,64,function (g) {g.drawImage(plush(n),0,0,64,64);g.globalCompositeOperation='source-atop';FR(g,lg(g,0,0,64,64,[0,'rgba(255,248,190,.55)',0.45,'rgba(255,196,40,.62)',1,'rgba(170,100,10,.6)']),0,0,64,64);g.globalCompositeOperation='source-over';}));}   // 2026-12-06 金の ぬいぐるみ(ときどき 1つ まざる)
    function drawPlush(g,n,c) {
      function sh(x,y,r) {return rg(g,x,y,r,[0,c[1],0.5,c[0],1,c[2]],x-r*0.35,y-r*0.45);}
      function B(x,y,rx,ry,rot) {ell(g,x,y,rx,ry,sh(x,y,Math.max(rx,ry)),rot);SK(g,'rgba(40,20,30,.35)',1);}
      function stitch(f) {g.save();g.setLineDash([1.6,1.8]);g.strokeStyle='rgba(70,35,25,.5)';g.lineWidth=0.8;g.beginPath();f();g.stroke();g.restore();}
      function eyes(y,gap,r) {r=r||2.8;[-1,1].forEach(function (s) {ell(g,32+s*gap,y,r,r*1.2,'#1a1020');ell(g,32+s*gap-r*0.35,y-r*0.45,r*0.38,r*0.38,'#fff');});}
      function blush(y,gap) {[-1,1].forEach(function (s) {ell(g,32+s*gap,y,3.2,1.9,'rgba(255,105,140,.45)');});}
      function mouthW(y) {g.strokeStyle='#4a2018';g.lineWidth=0.9;g.beginPath();g.arc(30.4,y,1.6,0.1,Math.PI-0.1);g.arc(33.6,y,1.6,0.1,Math.PI-0.1);g.stroke();}
      function feet(col) {[-1,1].forEach(function (s) {B(32+s*8,58,5.5,3.6);ell(g,32+s*8,58.6,2.6,1.6,col||'rgba(255,255,255,.45)');});}
      function tri(p,f) {poly(g,p,f);SK(g,'rgba(40,20,30,.35)',1);}
      if (n==='ぺんぎん') {
        [-1,1].forEach(function (s) {B(32+s*16.5,40,3.8,10,s*-0.35);});ell(g,25,59,5,3,'#ff9a2a');ell(g,39,59,5,3,'#ff9a2a');
        B(32,38,17.5,21.5);ell(g,32,45,11.5,13,'#f4f4fa');ell(g,27.4,28,6.6,7.4,'#f4f4fa');ell(g,36.6,28,6.6,7.4,'#f4f4fa');
        eyes(28,4.6,2.4);ell(g,32,33,3.8,2.4,'#ffa11c');blush(32,9);stitch(function () {g.moveTo(32,36);g.lineTo(32,56);});return;
    }
      if (n==='ひよこ') {
        feet('#ff9a2a');[-1,1].forEach(function (s) {B(32+s*17,40,4.5,7.5,s*-0.5);});B(32,38,19,20);
        g.strokeStyle=c[2];g.lineWidth=1.6;g.lineCap='round';g.beginPath();g.moveTo(32,19);g.quadraticCurveTo(30,13,27,12);g.moveTo(32,19);g.quadraticCurveTo(33,12,36,11);g.stroke();
        eyes(34,6.5);poly(g,[28.6,38.5,32,36,35.4,38.5,32,41.5],'#ff9a1c');blush(39,11);stitch(function () {g.arc(32,38,15,0.25*Math.PI,0.75*Math.PI);});return;
    }
      // しっぽ・耳(頭より うしろ)
      if (n==='きつね') {B(47,46,6.5,12,-0.7);ell(g,52.5,38.5,3.5,4,'#fff6ea',-0.7);}
      if (n==='ねこ') {g.strokeStyle=c[2];g.lineWidth=4.5;g.lineCap='round';g.beginPath();g.moveTo(44,54);g.quadraticCurveTo(56,50,52,38);g.stroke();}
      if (n==='うさぎ') {B(25,10,4.8,12,-0.18);B(39.5,10,4.8,12,0.22);ell(g,25,11,2.2,8.5,'#ffaac4',-0.18);ell(g,39.5,11,2.2,8.5,'#ffaac4',0.22);}
      if (n==='くま') {B(18.5,15,6,6);B(45.5,15,6,6);ell(g,18.5,15,3,3,c[1]);ell(g,45.5,15,3,3,c[1]);}
      if (n==='きつね'||n==='ねこ') {tri([16,22,20,4,30,14],c[0]);tri([48,22,44,4,34,14],c[0]);poly(g,n==='きつね' ? [19.4,9,20,4,23,7.5] : [19.5,17,20.5,8,26,13.5],n==='きつね' ? '#3a2014' : '#ffb2c6');poly(g,n==='きつね' ? [44.6,9,44,4,41,7.5] : [44.5,17,43.5,8,38,13.5],n==='きつね' ? '#3a2014' : '#ffb2c6');}
      if (n==='かえる') {B(22,19,6.5,6.5);B(42,19,6.5,6.5);}
      // からだ・手・足
      feet();[-1,1].forEach(function (s) {B(32+s*14.5,44,4.5,7,s*-0.55);});B(32,46,14.5,12.5);ell(g,32,48,8,7,'rgba(255,255,255,.28)');
      stitch(function () {g.moveTo(32,36);g.lineTo(32,57);});
      // 頭
      if (n==='かえる') B(32,30,18,13);else B(32,28,16,15.5);
      stitch(function () {if (n==='かえる') {g.moveTo(32,17.5);g.lineTo(32,23);} else {g.moveTo(32,13);g.lineTo(32,20);}});
      if (n==='うさぎ') {ell(g,32,33,5.5,4,'#fff8fa');eyes(28,6.4);poly(g,[30.6,31,33.4,31,32,32.8],'#ff7a9a');mouthW(33);blush(32,10);}
      else if (n==='くま') {ell(g,32,33,7,5.4,'#f2d8b4');eyes(26.5,7);ell(g,32,31.2,2.6,1.8,'#3a1a10');mouthW(33.4);blush(31,11);stitch(function () {g.ellipse(32,33,8.5,6.8,0,0.1,Math.PI-0.1);});}
      else if (n==='きつね') {ell(g,24.5,34,7,5.5,'#fff6ea',0.3);ell(g,39.5,34,7,5.5,'#fff6ea',-0.3);ell(g,32,36,5,4,'#fff6ea');eyes(27,6.8);ell(g,32,33,2,1.5,'#2a140c');mouthW(35);blush(31.5,11);}
      else if (n==='ねこ') {g.strokeStyle=c[2];g.lineWidth=1.6;g.lineCap='round';g.beginPath();g.moveTo(28,15);g.lineTo(29,19);g.moveTo(32,14);g.lineTo(32,18.5);g.moveTo(36,15);g.lineTo(35,19);g.stroke();ell(g,32,33,5.5,4,'#f4f4f8');eyes(27.5,6.8);poly(g,[30.8,31,33.2,31,32,32.5],'#ff8aa8');mouthW(33);g.strokeStyle='rgba(60,40,40,.55)';g.lineWidth=0.7;g.beginPath();[-1,1].forEach(function (s) {g.moveTo(32+s*6,32);g.lineTo(32+s*14,30.5);g.moveTo(32+s*6,33.5);g.lineTo(32+s*14,34.5);});g.stroke();blush(31,10.5);}
      else if (n==='かえる') {[-1,1].forEach(function (s) {ell(g,32+s*10,19,4.4,4.4,'#fff');ell(g,32+s*10,19.5,2.4,2.6,'#1a1020');ell(g,32+s*10-0.9,18.4,0.9,0.9,'#fff');});g.strokeStyle='#2a4a18';g.lineWidth=1.1;g.beginPath();g.arc(32,29,8,0.18*Math.PI,0.82*Math.PI);g.stroke();blush(32,12);}
  }

    var GAMES={};
    // ---------- 1. UFOキャッチャー ----------
    var PRIZES_UFO=[['うさぎ','🐰'],['くま','🐻'],['きつね','🦊'],['ぺんぎん','🐧'],['かえる','🐸'],['ねこ','🐱'],['ひよこ','🐥']];
    var UFOA=null;
    function ufoArt() {     // 筐体の 中(奥のかべ・天井の明かり・床・レール・落とし口・そうさ盤)と、前のガラス
      if (UFOA) return UFOA;
      var bulbs=[],i;
      for (i=0;i<17;i++) {bulbs.push([16+i*20.5,7]);} for (i=0;i<3;i++) bulbs.push([351,20+i*12]);for (i=16;i >= 0;i--) bulbs.push([16+i*20.5,57]);for (i=2;i >= 0;i--) bulbs.push([9,20+i*12]);
      var back=mk(CW,CH,function (g) {
        FR(g,'#0a0d2a',0,0,CW,CH);
        rrect(g,3,1,CW-6,62,12);g.fillStyle=lg(g,0,1,0,63,[0,'#ff86c8',0.5,'#c2338a',1,'#5a1450']);g.fill();goldRim(g,3,1,CW-6,62,12,3);
        rrect(g,18,13,CW-36,39,9);g.fillStyle='rgba(24,8,44,.6)';g.fill();
        fancy(g,'UFOキャッチャー',CW/2,33,27);
        bulbs.forEach(function (b) {ell(g,b[0],b[1],3,3,'#6a2a48');ell(g,b[0]-0.8,b[1]-0.8,1,1,'rgba(255,255,255,.3)');});
        poly(g,[12,64,348,64,322,92,38,92],lg(g,0,64,0,92,[0,'#30306a',1,'#16163e']));
        FR(g,lg(g,0,92,0,334,[0,'#3c2c80',0.55,'#251a5c',1,'#140d36']),38,92,284,242);
        ADD(g);
        [90,180,270].forEach(function (x) {ell(g,x,92,70,110,rg(g,x,92,110,[0,'rgba(255,236,200,.30)',0.5,'rgba(255,220,180,.08)',1,'rgba(255,220,180,0)']));});
        NRM(g);
        for (i=0;i<26;i++) {var sx=46+(i*97) % 268,sy=104+(i*61) % 190;g.globalAlpha=0.25+(i % 3)*0.15;poly(g,[sx,sy-3,sx+0.8,sy-0.8,sx+3,sy,sx+0.8,sy+0.8,sx,sy+3,sx-0.8,sy+0.8,sx-3,sy,sx-0.8,sy-0.8],'#ffe7a0');} g.globalAlpha=1;
        ell(g,270,140,16,16,'#ffeec0');ell(g,277,135,14,14,'#2c1f66');     // 三日月
        FR(g,azu(g),38,306,284,28);FR(g,'rgba(20,10,50,.35)',38,306,284,28);FR(g,'#d9a23e',38,304,284,2.5);g.fillRect(38,333,284,2);
        [[12,38,1],[348,322,-1]].forEach(function (q) {poly(g,[q[0],64,q[1],92,q[1],334,q[0],452],lg(g,q[0],0,q[1],0,[0,'#100a2c',1,'#2c2066']));});
        [[22,'255,90,168'],[338,'80,210,255']].forEach(function (q) {ADD(g);FR(g,'rgba('+q[1]+',.22)',q[0]-3,86,6,350);FR(g,'rgba('+q[1]+',.8)',q[0]-0.8,90,1.6,340);NRM(g);});
        poly(g,[38,334,322,334,348,452,12,452],lg(g,0,334,0,452,[0,'#3e2462',1,'#7a3c8c']));
        g.fillStyle='rgba(255,255,255,.05)';for (i=0;i<60;i++) {g.fillRect(30+(i*53) % 300,340+(i*29) % 108,1.5,1.5);}
        [86,102].forEach(function (y,n) {FR(g,lg(g,0,y,0,y+5,[0,'#f4f6ff',0.5,'#8a90b0',1,'#40445e']),28-n*4,y,304+n*8,5);});
        rrect(g,20,404,80,44,6);g.fillStyle=lg(g,0,404,0,448,[0,'#000',1,'#24143a']);g.fill();SK(g,'#b8c0e8',1.5);
        FR(g,'rgba(190,235,255,.10)',20,362,80,42);g.strokeStyle='rgba(220,245,255,.45)';g.lineWidth=1;g.strokeRect(20,362,80,42);
        // そうさ盤
        FR(g,lg(g,0,452,0,520,[0,'#2e3478',0.2,'#1c2156',1,'#0a0d2c']),0,452,CW,68);FR(g,lg(g,0,452,0,456,[0,'#fff0b0',1,'#b07a20']),0,452,CW,4);
        rrect(g,14,462,92,50,8);g.fillStyle='#07040f';g.fill();goldRim(g,14,462,92,50,8,2.5);
        FR(g,'rgba(255,255,255,.08)',18,466,84,20);txt(g,'とりだし口',60,503,10,'#ffe08a');
        ell(g,176,498,20,7,'#05050f');ell(g,176,496,17,6,lg(g,160,0,192,0,[0,'#555a78',0.5,'#d0d4ea',1,'#3a3e58']));g.strokeStyle='#c8ccdc';g.lineWidth=4;g.lineCap='round';g.beginPath();g.moveTo(176,496);g.lineTo(176,476);g.stroke();
        ell(g,176,472,9,9,rg(g,176,472,9,[0,'#ffb8d8',0.5,'#ff3a8a',1,'#8a0a40'],173,469));
        rrect(g,222,470,22,32,5);g.fillStyle=lg(g,222,0,244,0,[0,'#4a4e6a',0.5,'#c8ccdc',1,'#3a3e58']);g.fill();FR(g,'#05050f',231.5,476,3,20);txt(g,'💎1',233,511,9,'#bfefff');
        ell(g,300,491,26,26,'#05050f');ell(g,300,489,24,24,lg(g,280,470,320,510,[0,'#fff3b8',0.4,'#d9a23e',1,'#7a4a10']));
    });
      var front=mk(CW,CH,function (g) {
        g.save();g.beginPath();g.rect(12,64,336,388);g.clip();
        poly(g,[58,64,120,64,34,452,-28,452],'rgba(255,255,255,.055)');poly(g,[140,64,158,64,72,452,54,452],'rgba(255,255,255,.04)');poly(g,[318,64,348,64,300,452,270,452],'rgba(255,255,255,.035)');
        FR(g,lg(g,0,64,0,130,[0,'rgba(255,255,255,.10)',1,'#fff0']),12,64,336,66);
        g.restore();
        FR(g,'rgba(200,240,255,.13)',16,366,88,86);g.strokeStyle='rgba(235,252,255,.8)';g.lineWidth=1.6;g.strokeRect(16,366,88,86);
        FR(g,'rgba(255,255,255,.5)',16,366,88,2);poly(g,[24,372,34,372,22,446,18,446],'rgba(255,255,255,.14)');
        rrect(g,26,414,68,18,9);g.fillStyle='#ff4f9e';g.fill();SK(g,'#fff',1.2);txt(g,'ここに おとす',60,423.5,9.5,'#fff');
        [0,346].forEach(function (x) {FR(g,lg(g,x,0,x+14,0,[0,'#4a4e70',0.35,'#f2f4ff',0.6,'#9aa0c0',1,'#30344e']),x,62,14,392);});
        FR(g,lg(g,0,448,0,454,[0,'#fff0b0',1,'#9a6a18']),0,449,CW,4);
    });
      UFOA={back: back,front: front,bulbs: bulbs};return UFOA;
  }
    function clawDraw(g,x0,y0,o,part) {    // つめ(part 0: おくの つめ / 1: 本体と 左右の つめ)。1.2倍
      g.save();g.translate(x0,y0);g.scale(1.2,1.2);clawIn(g,0,0,o,part);g.restore();
  }
    function clawIn(g,x,y,o,part) {
      g.lineCap='round';g.lineJoin='round';
      if (!part) {g.beginPath();g.moveTo(x,y+6);g.lineTo(x+1,y+30);g.lineTo(x+3,y+36);SK(g,'#22243a',5);SK(g,'#8a90b0',2.6);return;}
      [-1,1].forEach(function (s) {
        var ex=x+s*(7+o*13),tx=x+s*(3+o*9);
        g.beginPath();g.moveTo(x+s*5,y+5);g.lineTo(ex,y+23);g.quadraticCurveTo(ex+s*2.5,y+33,tx,y+40);
        SK(g,'#22243a',6);SK(g,'#dfe3f6',3.4);SK(g,'rgba(255,255,255,.9)',1);
        ell(g,ex,y+23,2.6,2.6,'#ff5aa8');
    });
      rrect(g,x-15,y-9,30,15,5);g.fillStyle=lg(g,x-15,0,x+15,0,[0,'#9a1c62',0.35,'#ff8ac8',0.6,'#e04a98',1,'#7a1050']);g.fill();SK(g,'#2a0a20',1);
      FR(g,'rgba(255,255,255,.55)',x-11,y-7,22,2);ell(g,x,y+7,6.5,3,'#cfd4ea');ell(g,x-8,y-2,1.8,1.8,'#fff8b0');
  }
    GAMES.ufo=function () {
      var P=ufoArt(),RY=104,XL=58,XR=290,HOME=132;
      var S={title: 'UFOキャッチャー',ph: 'move',cx: HOME,vx: 0,dir: 1,sp: 92,cy: 150,sw: 0,swv: 0,open: 0.3,grab: null,tgt: null,items: [],t: 0,btn: 0,door: null,doorT: 0};
      var pool=PRIZES_UFO.slice().sort(function () {return Math.random()-0.5;}),i;
      function flo(d) {return 416+d*24;}
      function kk(it) {return 0.92+it.d*0.16;}
      function mkIt(x,lay,pz) {var d=lay ? 0.4 : Math.random();return {x: x,y: 0,d: d,lay: lay,n: pz[0],e: pz[1],vy: 0,sq: 0,sqv: 0,a: 0,av: 0};}
      for (i=0;i<6;i++) S.items.push(mkIt(122+i*36+rnd(-5,5),0,pool[i % 7]));
      for (i=0;i<3;i++) S.items.push(mkIt(150+i*66+rnd(-8,8),1,pool[(i+6) % 7]));
      if (Math.random()<0.3) {S.items[(Math.random()*S.items.length)|0].gold=true;}     // 2026-12-06 ときどき 金の ぬいぐるみ
      function rest(it) {var r=flo(it.d);if (!it.lay) return r;S.items.forEach(function (o) {if (o !== it&&!o.lay&&!o.gone&&o !== S.grab&&Math.abs(o.x-it.x)<40) r=Math.min(r,o.y-38*kk(o));});return r;}
      S.items.forEach(function (it) {if (!it.lay) it.y=rest(it);});S.items.forEach(function (it) {if (it.lay) it.y=rest(it);});
      function hx() {return S.cx+Math.sin(S.sw)*(S.cy-RY);}
      function stop() {if (S.ph !== 'move') return;S.ph='down';S.td=0;S.btn=1;foot([]);msg('つめが 下りていく…');T.bell(520,0.05,0.2);}
      function setBtns() {
        if (S.ph==='move') foot([{t: '⏹ ここで ストップ!',f: stop}]);
        else if (S.ph==='end') foot([again('ufo'),{t: 'おわる',cls: 'b3',f: closeGame}]);
    }
      function slip(m) {var it=S.grab;S.grab=null;it.vy=0;it.av=0;it.sqv += 1.5;msg(m);if (it.x<104) {it.chute=true;it.gone=true;it.x=Math.max(36,Math.min(84,it.x));} else {it.lay=1;it.x=Math.max(116,it.x);}}
      function finish() {
        S.ph='end';var got=S.items.filter(function (it) {return it.chute;})[0];
        if (got) {S.door=got;S.doorT=0;win((got.gold ? '金の ' : '')+got.n+'の ぬいぐるみ',got.e);if (!G.free) best('ufo',(ST.gc.best.ufo||0)+1);confetti(60,470,got.gold ? 140 : 70,1.3);confetti(180,260,got.gold ? 110 : 50);ring(60,487,46);flash(60,487,80);pop(got.gold ? 'きんいろ ゲット!' : 'ゲット!',180,240,got.gold ? 40 : 48);sparks(60,480,got.gold ? 40 : 14,got.gold ? '255,214,90' : undefined,got.gold ? 260 : undefined);if (got.gold) {flash(180,260,200,'255,220,120');T.bell(1568,0.08,0.6);}}
        else msg('ざんねん! もう少しで とれそう…');
        setBtns();
    }
      msg(S.items.some(function (it) {return it.gold;}) ? '✨ 金の ぬいぐるみが まざっている! 真上で「ストップ」' : 'つめは 左右に 動いています。ねらった景品の 真上で「ストップ」(画面を さわっても とまるよ)');setBtns();
      S.tap=function () {stop();};
      S.step=function (dt) {
        S.t += dt;S.btn=Math.max(0,S.btn-dt*3);var pv=S.vx;
        if (S.ph==='move') {if (S.cx>XR) S.dir=-1;if (S.cx<96) S.dir=1;S.vx += (S.dir*S.sp-S.vx)*Math.min(1,dt*5);}
        else if (S.ph==='carry') S.vx += (-115-S.vx)*Math.min(1,dt*3);
        else if (S.ph==='end') S.vx += ((S.cx<HOME-2 ? 70 : 0)-S.vx)*Math.min(1,dt*4);
        else S.vx += (0-S.vx)*Math.min(1,dt*20);
        S.cx += S.vx*dt;var acc=(S.vx-pv)/Math.max(dt,0.001);
        for (var k=0;k<2;k++) {var L=Math.max(30,S.cy-RY);S.swv += (-(900/L)*Math.sin(S.sw)-2.6*S.swv-acc/L)*dt/2;S.sw=Math.max(-0.45,Math.min(0.45,S.sw+S.swv*dt/2));}
        var h=hx();
        if (S.ph==='down') {
          S.td += dt;S.cy += (45+150*Math.min(1,S.td*1.5))*dt;S.open=Math.min(1,S.open+dt*2.5);
          var tip=S.cy+48,hit=null,hy=1e9;
          S.items.forEach(function (it) {if (it.gone) return;var top=it.y-52*kk(it);if (Math.abs(it.x-h)<28&&tip>top&&top<hy) {hy=top;hit=it;}});
          if (hit||S.cy>392) {
            S.ph='close';S.tc=0;S.tgt=null;
            if (hit) {var off=Math.abs(hit.x-h),p=off<8 ? 0.9 : (off<15 ? 0.65 : (off<22 ? 0.35 : 0.12));if (Math.random()<p) S.tgt=hit;else {hit.sqv += 3;hit.x += (hit.x>h ? 1 : -1)*5;} S.off=hit.x-h;hit.sqv += 2;}
            else msg('あれ? 下まで 行っちゃった');
        }
      } else if (S.ph==='close') {
          S.tc += dt;S.open=Math.max(S.tgt ? 0.42 : 0,S.open-dt*1.8);
          if (S.tgt&&S.open <= 0.43&&!S.grab) {S.grab=S.tgt;S.grab.sqv -= 3;S.grab.a=0;S.grab.av=0;}
          if (S.tc>0.75) {S.ph='up';S.tu=0;T.bell(660,0.06,0.4);if (S.grab) msg('つかんだ! そのまま… そのまま…');}
      } else if (S.ph==='up') {
          S.tu += dt;S.cy -= (18+78*Math.min(1,S.tu))*dt;
          if (S.grab&&Math.random()<dt*0.22) slip('あっ… すべり落ちた!');
          if (S.cy <= 150) {S.cy=150;S.ph='carry';}
      } else if (S.ph==='carry') {
          if (S.grab&&Math.random()<dt*0.1) slip('あっ… 落ちた!');
          if (S.cx <= XL) {S.cx=XL;S.vx=0;S.ph='release';S.tr=0;}
      } else if (S.ph==='release') {
          S.tr += dt;S.open=Math.min(1,S.open+dt*2.5);
          if (S.grab&&S.open>0.7) {var g0=S.grab;S.grab=null;g0.chute=true;g0.gone=true;g0.vy=30;g0.x=Math.max(36,Math.min(84,g0.x));}
          if (S.tr>1.3) finish();
      } else if (S.ph==='end') {S.open += (0.3-S.open)*Math.min(1,dt*3);S.doorT += dt;}
        // ぬいぐるみ: つかまれている / 落ちて つもる / ばねで ぷにっと
        S.items.forEach(function (it) {
          it.sqv += (-280*it.sq-8*it.sqv)*dt;it.sq += it.sqv*dt;
          if (it===S.grab) {var kq=kk(it);it.x=h+S.off*0.4;it.y=S.cy+46+38*kq;it.av += (-26*Math.sin(it.a)-2.2*it.av-acc*0.012-S.swv*2*dt*60)*dt;it.a += it.av*dt;return;}
          if (it.chute) {if (!it.fell) {it.vy += 1100*dt;it.y += it.vy*dt;if (it.y>520) it.fell=true;} return;}
          it.a *= Math.pow(0.02,dt);
          var r=rest(it);if (it.y<r-0.5) {it.vy += 1100*dt;it.y += it.vy*dt;if (it.y >= r) {it.y=r;if (it.vy>120) it.sqv += it.vy*0.012;it.vy=0;}} else {it.y=r;it.vy=0;}
      });
    };
      function drawIt(g,it,k) {
        k=k||kk(it);var s=64*k,sx=1+it.sq*0.13,sy=1-it.sq*0.13;g.save();
        if (it===S.grab) {g.translate(it.x,it.y-s*0.75);g.rotate(it.a);g.translate(0,s*0.75);} else {g.translate(it.x,it.y);g.rotate(it.a);}
        g.scale(sx,sy);g.drawImage(it.gold ? plushG(it.n) : plush(it.n),-s/2,-s*0.94,s,s);
        if (it.gold) {ADD(g);var tw=Math.sin(S.t*5+it.x);if (tw>0) g.drawImage(starS('255,230,140'),s*0.18,-s*0.9,14*tw,14*tw);gl(g,'255,210,90',0,-s*0.45,s*0.7,0.42+Math.sin(S.t*3)*0.12);NRM(g);txt(g,'金',s*0.3,-s*0.82,11,'#fff3b0','center','#7a4a00');}
        g.restore();
    }
      S.draw=function (g) {
        g.drawImage(P.back,0,0,CW,CH);
        var ph=Math.floor(S.t*7) % 4;
        ADD(g);P.bulbs.forEach(function (b,i) {if ((i+ph) % 4) return;g.drawImage(glow('255,214,130'),b[0]-9,b[1]-9,18,18);});NRM(g);
        P.bulbs.forEach(function (b,i) {if ((i+ph) % 4===0) ell(g,b[0],b[1],2.7,2.7,'#fff6c8');});
        var h=hx();
        g.globalAlpha=0.5;S.items.forEach(function (it) {if (it.gone||it.lay||it===S.grab) return;var k=kk(it);g.drawImage(shd(),it.x-27*k,it.y-7,54*k,13);});
        g.globalAlpha=0.18+(S.cy-150)/900;g.drawImage(shd(),h-20,428+(S.cy-150)*0.02,40,11);g.globalAlpha=1;
        S.items.filter(function (it) {return !it.gone&&it !== S.grab;}).sort(function (a,b) {return a.lay-b.lay||a.y-b.y;}).forEach(function (it) {drawIt(g,it);});
        // レールの台車と ワイヤー
        g.strokeStyle='#c8cce0';g.lineWidth=1.4;g.beginPath();g.moveTo(S.cx-2,104);g.lineTo(h-2,S.cy-10);g.moveTo(S.cx+2,104);g.lineTo(h+2,S.cy-10);g.stroke();
        rrect(g,S.cx-20,84,40,24,5);g.fillStyle=lg(g,0,84,0,108,[0,'#eef0fa',0.5,'#8a90b0',1,'#3e425c']);g.fill();FR(g,'#ff5aa8',S.cx-20,94,40,3);ell(g,S.cx-12,108,3,3,'#22243a');ell(g,S.cx+12,108,3,3,'#22243a');
        clawDraw(g,h,S.cy,S.open,0);
        if (S.grab) drawIt(g,S.grab);
        clawDraw(g,h,S.cy,S.open,1);
        g.save();g.beginPath();g.rect(14,150,92,298);g.clip();S.items.forEach(function (it) {if (it.chute&&!it.fell) drawIt(g,it);});g.restore();
        g.drawImage(P.front,0,0,CW,CH);
        // ボタン(おすと しずむ)
        var bp=S.btn>0.5 ? 3.5 : 0,lit=S.ph==='move';
        if (lit) {ADD(g);gl(g,'255,80,150',300,488,38,0.35+Math.sin(S.t*6)*0.2);NRM(g);}
        ell(g,300,491,19,19,'#5a0828');ell(g,300,487+bp,18.5,18.5,rg(g,300,487+bp,19,[0,lit ? '#ffc0dc' : '#d890b0',0.5,lit ? '#ff3a8a' : '#a83a6a',1,'#7a0a3c'],295,481+bp));
        ell(g,294,480+bp,7,3.6,'rgba(255,255,255,.55)',-0.4);txt(g,'ストップ',300,488+bp,7.5,'#fff','center','rgba(90,0,30,.6)');
        if (S.door) {
          var e=Math.min(1,S.doorT*2.2),bob=Math.sin(S.doorT*5)*1.5;
          ADD(g);gl(g,'255,220,120',60,488,48,0.5+Math.sin(S.doorT*6)*0.25);NRM(g);
          g.save();rrect(g,16,464,88,46,7);g.clip();g.drawImage(S.door.gold ? plushG(S.door.n) : plush(S.door.n),60-28,522-e*56+bob,56,56);g.restore();
      }
    };
      return S;
  };

    // ---------- 2. 射的 ----------
    var PRIZES_SHA=[['こま','🪀',1],['あめ','🍬',1],['だるま','🎎',2],['くまの人形','🧸',2],['ロケット','🚀',1],['ギター','🎸',2],['かいじゅう','🦖',2],['サイコロ','🎲',1],['あひる','🦆',1]];
    var PZS={};
    function prizeSpr(n) {return PZS[n]||(PZS[n]=mk(60,60,function (g) {PZD[n](g);}));}
    function edge(g,w) {SK(g,'rgba(30,12,6,.55)',w||1);}
    var PZD={    // 景品の 絵(60×60。底が (30,58))
      '金のまと': function (g) {     // 2026-12-06 当てると コルクが 2発 ふえる
        rrect(g,27,40,6,18,2);g.fillStyle='#6a4a18';g.fill();
        [[23,'#fff3b8'],[19,'#d9a23e'],[14,'#fff8d8'],[9,'#e8483a'],[4,'#fff3b8']].forEach(function (c) {ell(g,30,24,c[0],c[0],c[1]);});
        g.beginPath();g.arc(30,24,23,0,TAU);edge(g,1.4);ell(g,23,16,5,3,'rgba(255,255,255,.6)',-0.6);txt(g,'+2',30,24.5,9,'#5a1a00');
    },
      'こま': function (g) {
        g.save();g.beginPath();g.moveTo(9,30);g.quadraticCurveTo(11,47,30,58);g.quadraticCurveTo(49,47,51,30);g.closePath();g.clip();
        ['#e8303a','#ffd23a','#2f7ae0','#3ec060','#e8303a'].forEach(function (c,i) {FR(g,c,0,26+i*6.5,60,6.5);});
        FR(g,lg(g,9,0,51,0,[0,'rgba(255,255,255,.35)',0.4,'#fff0',1,'rgba(0,0,0,.4)']),0,20,60,40);g.restore();
        g.beginPath();g.moveTo(9,30);g.quadraticCurveTo(11,47,30,58);g.quadraticCurveTo(49,47,51,30);edge(g);
        ell(g,30,29,21,6.5,lg(g,9,0,51,0,[0,'#f6dcae',1,'#b88450']));edge(g);ell(g,30,29,13,4,null);g.strokeStyle='rgba(120,70,30,.5)';g.stroke();
        rrect(g,27,9,6,20,2.5);g.fillStyle=lg(g,27,0,33,0,[0,'#a86a3a',0.4,'#e2aa70',1,'#6a3a18']);g.fill();edge(g);ell(g,30,9,4.5,3,'#c0303a');
    },
      'あめ': function (g) {
        rrect(g,11,20,38,38,10);g.fillStyle='rgba(210,236,255,.35)';g.fill();
        g.save();rrect(g,11,20,38,38,10);g.clip();var C=['#ff5a8a','#ffd23a','#5ad0ff','#8aff7a','#c87aff','#ff9a3a'];
        for (var i=0;i<16;i++) {var x=16+(i*7) % 30,y=54-Math.floor(i/4.2)*8-(i % 2)*2;ell(g,x,y,4.4,4.4,rg(g,x,y,4.4,[0,'#fff',0.35,C[i % 6],1,C[i % 6]],x-1.5,y-1.5));}
        g.restore();rrect(g,11,20,38,38,10);SK(g,'rgba(255,255,255,.8)',1.3);
        FR(g,'rgba(255,255,255,.45)',15,25,3,26);
        rrect(g,13,12,34,10,3);g.fillStyle='#d8283c';g.fill();edge(g);g.fillStyle='#fff';for (i=0;i<6;i++) ell(g,17+i*5.2,17,1.2,1.2,'#fff');
        rrect(g,18,36,24,12,2);g.fillStyle='#fffbea';g.fill();txt(g,'あめ',30,42.5,8,'#d8283c');
    },
      'だるま': function (g) {
        ell(g,30,37,21,22,rg(g,30,37,24,[0,'#ff6a5a',0.6,'#d81e24',1,'#7a0a10'],22,28));edge(g);
        ell(g,30,31,13,11,rg(g,30,31,13,[0,'#fff8ec',1,'#f0d8b8']));edge(g,0.8);
        g.strokeStyle='#1a0a0a';g.lineWidth=2.4;g.lineCap='round';g.beginPath();g.moveTo(21,24);g.quadraticCurveTo(25,21,28,25);g.moveTo(39,24);g.quadraticCurveTo(35,21,32,25);g.stroke();
        ell(g,25,29.5,3.4,3.4,'#fff');ell(g,35,29.5,3.4,3.4,'#fff');g.lineWidth=0.8;g.strokeStyle='#1a0a0a';ell(g,25,29.5,3.4,3.4);g.stroke();ell(g,35,29.5,3.4,3.4);g.stroke();ell(g,25,29.5,2,2,'#1a0a0a');
        g.lineWidth=1.6;g.beginPath();g.moveTo(24,36);g.quadraticCurveTo(28,34,30,36.5);g.quadraticCurveTo(32,34,36,36);g.stroke();
        txt(g,'福',30,49.5,11,'#ffd65a','center','#7a3a00');g.fillStyle='rgba(255,255,255,.35)';ell(g,17,30,3,9,'rgba(255,255,255,.3)',0.3);
    },
      'くまの人形': function (g) {g.drawImage(plush('くま'),-1,-3,62,62);poly(g,[24,40,30,43,24,46],'#e8304a');poly(g,[36,40,30,43,36,46],'#e8304a');ell(g,30,43,2,2,'#ff6a7a');},
      'ロケット': function (g) {
        poly(g,[17,36,7,57,19,52],'#e8303a');poly(g,[43,36,53,57,41,52],'#e8303a');edge(g);
        g.beginPath();g.moveTo(30,3);g.quadraticCurveTo(46,20,43,50);g.lineTo(17,50);g.quadraticCurveTo(14,20,30,3);g.closePath();
        g.fillStyle=lg(g,16,0,44,0,[0,'#8a90a8',0.35,'#ffffff',0.6,'#c8ccdc',1,'#5a6078']);g.fill();edge(g);
        g.save();g.clip();FR(g,'#e8303a',0,0,60,13);g.fillRect(0,42,60,3);g.restore();
        ell(g,30,25,6,6,'#3a3e58');ell(g,30,25,4.6,4.6,rg(g,30,25,5,[0,'#c8f4ff',1,'#2a7ad0'],28.5,23.5));poly(g,[28,50,32,50,31,58,29,58],'#c03028');
        rrect(g,23,50,14,6,2);g.fillStyle='#3a3e58';g.fill();
    },
      'ギター': function (g) {
        rrect(g,27.5,3,5,30,1.5);g.fillStyle='#5a3018';g.fill();rrect(g,25.5,0.5,9,7,2);g.fillStyle='#3a1e0c';g.fill();
        ell(g,30,46,14,12,rg(g,30,46,15,[0,'#ffc070',0.6,'#e08a2a',1,'#8a4a10'],26,42));ell(g,30,32,10.5,9,rg(g,30,32,11,[0,'#ffc070',0.6,'#e08a2a',1,'#8a4a10'],27,29));
        g.beginPath();g.ellipse(30,46,14,12,0,0,TAU);edge(g);ell(g,30,38,4,4,'#2a1408');rrect(g,25,48,10,3,1);g.fillStyle='#3a1e0c';g.fill();
        g.strokeStyle='rgba(255,255,240,.8)';g.lineWidth=0.5;g.beginPath();for (var i=-1.5;i <= 1.5;i++) {g.moveTo(30+i,4);g.lineTo(30+i,49);} g.stroke();
    },
      'かいじゅう': function (g) {
        var gr='#3ec05a',dk='#1e7a30';
        for (var i=0;i<5;i++) poly(g,[14+i*3,46-i*7,8+i*3,42-i*7,15+i*3,39-i*7],'#ffd23a');
        poly(g,[18,46,3,56,22,55],gr);rrect(g,18,47,9,11,3);g.fillStyle=dk;g.fill();rrect(g,31,47,9,11,3);g.fill();
        ell(g,28,39,14,15,rg(g,28,39,16,[0,'#8af08a',0.55,gr,1,dk],24,34));edge(g);ell(g,32,42,7,9,'#c8f0a0');
        ell(g,36,19,12,10,rg(g,36,19,13,[0,'#8af08a',0.55,gr,1,dk],33,15));edge(g);
        ell(g,39,16,3.4,3.8,'#fff');ell(g,40,16.5,2,2.4,'#1a1020');ell(g,39.4,15.4,0.8,0.8,'#fff');
        g.strokeStyle='#1a3a12';g.lineWidth=1.2;g.beginPath();g.moveTo(37,24);g.quadraticCurveTo(42,26,46,22);g.stroke();poly(g,[40,24.6,41.5,27,43,24.6],'#fff');
        ell(g,40,34,4,2.4,gr,-0.6);ell(g,31,13,2.5,5,'rgba(255,255,255,.35)',-0.4);
    },
      'サイコロ': function (g) {
        poly(g,[12,27,21,18,51,18,42,27],'#ffffff');poly(g,[42,27,51,18,51,48,42,57],'#c8c8d4');FR(g,lg(g,12,27,42,57,[0,'#ffffff',1,'#dcdce8']),12,27,30,30);
        g.beginPath();g.moveTo(12,27);g.lineTo(21,18);g.lineTo(51,18);g.lineTo(51,48);g.lineTo(42,57);g.lineTo(12,57);g.closePath();edge(g);g.beginPath();g.moveTo(12,27);g.lineTo(42,27);g.lineTo(51,18);g.moveTo(42,27);g.lineTo(42,57);edge(g,0.7);
        [[19,34],[35,34],[27,42],[19,50],[35,50]].forEach(function (p) {ell(g,p[0],p[1],2.8,2.8,'#1a1a2a');});
        [[24,22.5],[36,22.5],[48,22.5]].forEach(function (p) {ell(g,p[0]-2,p[1],2.4,1.2,'#1a1a2a');});ell(g,46.5,31,1.3,2.6,'#1a1a2a');ell(g,46.5,44,1.3,2.6,'#1a1a2a');
    },
      'あひる': function (g) {
        var y1='#ffd83a';
        poly(g,[12,40,6,32,16,37],y1);ell(g,30,45,20,13,rg(g,30,45,22,[0,'#fff6b0',0.55,y1,1,'#d89a10'],24,39));edge(g);
        ell(g,35,24,11.5,11,rg(g,35,24,12,[0,'#fff6b0',0.55,y1,1,'#d89a10'],32,20));edge(g);
        ell(g,46.5,27,7,3.4,'#ff8a1c');ell(g,46,28.6,5.5,1.6,'#e0600c');ell(g,38,21,2.2,2.6,'#1a1020');ell(g,37.3,20.2,0.8,0.8,'#fff');
        g.strokeStyle='#d8980c';g.lineWidth=1.6;g.beginPath();g.moveTo(20,42);g.quadraticCurveTo(28,50,38,42);g.stroke();ell(g,29,18,3,5,'rgba(255,255,255,.5)',-0.5);ell(g,41,30,3,1.8,'rgba(255,110,140,.4)');
    }
  };
    var SHA=null;
    function shaArt() {     // お祭りの 屋台(赤い毛せん・木の棚・のれん・ちょうちん・紅白の幕)
      if (SHA) return SHA;
      var ROWY=[150,258,366],LAN=[[46,47],[108,53],[180,56],[252,53],[314,47]];
      var back=mk(CW,CH,function (g) {
        FR(g,lg(g,0,40,0,430,[0,'#4a0a12',0.25,'#8e1a24',0.75,'#7a1420',1,'#4a0a10']),0,0,CW,CH);
        for (var x=0;x<CW;x += 22) {FR(g,'rgba(0,0,0,.12)',x,0,9,CH);FR(g,'rgba(255,140,120,.05)',x+11,0,5,CH);}
        ADD(g);LAN.forEach(function (l) {ell(g,l[0],l[1]+30,60,70,rg(g,l[0],l[1]+30,70,[0,'rgba(255,170,80,.28)',1,'rgba(255,140,60,0)']));});NRM(g);
        ROWY.forEach(function (y) {FR(g,lg(g,0,y+16,0,y+46,[0,'rgba(0,0,0,.5)',1,'#0000']),0,y+16,CW,30);});
    });
      var front=mk(CW,CH,function (g) {
        ROWY.forEach(function (y) {
          FR(g,lg(g,0,y-3,0,y+3,[0,'#f0b878',1,'#b47a42']),0,y-3,CW,5);
          FR(g,lg(g,0,y+2,0,y+18,[0,'#a0602e',1,'#5a2e12']),0,y+2,CW,16);
          g.strokeStyle='rgba(40,14,2,.28)';g.lineWidth=0.8;for (var i=0;i<5;i++) {g.beginPath();g.moveTo(0,y+5+i*2.6);for (var x=0;x <= CW;x += 30) g.quadraticCurveTo(x+15,y+5+i*2.6+((x/30+i) % 3-1)*1.4,x+30,y+5+i*2.6);g.stroke();}
          FR(g,'rgba(255,230,180,.45)',0,y+2,CW,1);FR(g,lg(g,0,y+18,0,y+26,[0,'rgba(0,0,0,.4)',1,'#0000']),0,y+18,CW,8);
      });
        [0,340].forEach(function (x) {FR(g,lg(g,x,0,x+20,0,[0,'#2e160a',0.4,'#8a5428',1,'#24100a']),x,0,20,CH);});
        g.strokeStyle='#3a2410';g.lineWidth=1.2;g.beginPath();g.moveTo(0,44);g.quadraticCurveTo(180,70,CW,44);g.stroke();
        for (var p=0;p<5;p++) {
          var x0=6+p*70;g.beginPath();g.moveTo(x0,10);g.lineTo(x0+66,10);g.lineTo(x0+66,42);g.quadraticCurveTo(x0+33,45,x0,42);g.closePath();g.fillStyle=lg(g,0,10,0,44,[0,'#2a3478',1,'#141a4a']);g.fill();
          g.strokeStyle='rgba(255,255,255,.55)';g.lineWidth=1;for (var w=0;w<4;w++) {g.beginPath();g.arc(x0+8+w*17,44,7,Math.PI*1.1,Math.PI*1.9);g.stroke();}
      }
        FR(g,lg(g,0,0,0,11,[0,'#b07a44',1,'#5a3418']),0,0,CW,11);
        fancy(g,'射  的',CW/2,26,21,'#ffffff','#0a0e2a');
        [[40,26],[320,26]].forEach(function (c) {ell(g,c[0],c[1],10,10,'#fff');ell(g,c[0],c[1],7,7,'#d8283c');ell(g,c[0],c[1],4,4,'#fff');ell(g,c[0],c[1],1.8,1.8,'#d8283c');});
        FR(g,lg(g,0,416,0,434,[0,'#f4cc96',1,'#bc8650']),0,416,CW,18);FR(g,'rgba(255,255,255,.45)',0,416,CW,1.2);
        FR(g,'#3a1a0a',0,434,CW,8);
        for (var s=0;s<15;s++) {g.beginPath();g.moveTo(s*24,442);g.lineTo(s*24+24,442);g.lineTo(s*24+24,520);g.lineTo(s*24,520);g.fillStyle=s % 2 ? '#fbf6ee' : '#d8283c';g.fill();}
        FR(g,lg(g,0,442,0,462,[0,'rgba(0,0,0,.35)',1,'#0000']),0,442,CW,20);
        rrect(g,16,419,118,13,6);g.fillStyle='#5a3418';g.fill();FR(g,'rgba(0,0,0,.35)',20,421,110,3);
        rrect(g,276,466,70,40,4);g.fillStyle='#fffbea';g.fill();SK(g,'#3a1a0a',1.5);txt(g,'コルク',311,478,11,'#1a0a0a');txt(g,'6ぱつ',311,494,12,'#d8283c');
    });
      var lan=mk(24,34,function (g) {
        FR(g,'#1a1010',7,0,10,4);g.fillRect(7,30,10,4);
        ell(g,12,17,11,13.5,rg(g,12,17,14,[0,'#fff2b8',0.4,'#ff6a3a',1,'#a01a12'],10,14));
        g.strokeStyle='rgba(100,10,0,.35)';g.lineWidth=0.6;for (var y=7;y<29;y += 2.6) {var w=11*Math.sqrt(Math.max(0,1-Math.pow((y-17)/13.5,2)));g.beginPath();g.moveTo(12-w,y);g.quadraticCurveTo(12,y+1.6,12+w,y);g.stroke();}
        txt(g,'祭',12,18,10,'#2a0a0a');
    });
      var gun=mk(34,150,function (g) {
        poly(g,[3,150,31,150,27,96,7,96],lg(g,3,0,31,0,[0,'#3a1a08',0.45,'#8a4e22',1,'#2a1206']));
        rrect(g,9,48,16,56,5);g.fillStyle=lg(g,9,0,25,0,[0,'#6a3a18',0.45,'#c88a50',1,'#4a2410']);g.fill();
        rrect(g,12.5,6,9,92,3);g.fillStyle=lg(g,12.5,0,21.5,0,[0,'#22222c',0.4,'#b8bccc',1,'#30303c']);g.fill();
        rrect(g,11,1,12,8,2);g.fillStyle=lg(g,11,0,23,0,[0,'#8a6a20',0.45,'#ffe08a',1,'#6a4a10']);g.fill();
        FR(g,'rgba(255,255,255,.12)',9,96,3,50);
    });
      var cork=mk(16,12,function (g) {rrect(g,1,2,12,8,2);g.fillStyle=lg(g,0,2,0,10,[0,'#f0c890',0.5,'#c8925a',1,'#8a5a2a']);g.fill();ell(g,13,6,2.4,4,'#e8c08a');g.fillStyle='rgba(90,50,20,.5)';[[4,4],[7,7],[9,4.5],[5,8]].forEach(function (q) {g.fillRect(q[0],q[1],1,1);});});
      var corkF=mk(20,20,function (g) {ell(g,10,10,9,9,rg(g,10,10,9,[0,'#f6d8a8',0.7,'#c8925a',1,'#8a5a2a'],8,8));g.fillStyle='rgba(90,50,20,.45)';[[6,7],[11,5],[13,11],[8,13],[10,9]].forEach(function (q) {g.fillRect(q[0],q[1],1.2,1.2);});});
      SHA={back: back,front: front,lan: lan,gun: gun,cork: cork,corkF: corkF,ROWY: ROWY,LAN: LAN};return SHA;
  }
    GAMES.shateki=function () {
      var P=shaArt(),GX=180,GY=572;
      var S={title: '射的',shots: 6,rows: [],corks: [],fall: [],drop: [],got: [],aim: {x: 180,y: 250,on: false},t: 0,rec: 0,ang: 0};
      for (var r=0;r<3;r++) {
        var row={y: P.ROWY[r],v: (r % 2 ? -1 : 1)*(22+r*8),it: []};
        for (var i=0;i<5;i++) {var pz=PRIZES_SHA[(r*5+i+Math.floor(Math.random()*9)) % PRIZES_SHA.length];row.it.push({x: 40+i*84,n: pz[0],e: pz[1],hp: pz[2],s: pz[2]>1 ? 40 : 32,a: 0,av: 0});}
        if (r===0&&Math.random()<0.7) {var gi=row.it[(Math.random()*5)|0];gi.n='金のまと';gi.e='🎯';gi.hp=1;gi.s=30;gi.gold=true;}     // 2026-12-06 上の段に ときどき 金のまと
        S.rows.push(row);
    }
      function D(it) {return it.s*1.75;}
      msg('景品を おして ねらい、はなすと コルクが 飛ぶよ。上のほうに 当てると 落ちやすい(のこり '+S.shots+'発)');
      function endCheck() {
        if (S.shots>0||S.corks.length||S.fall.length||S.done) return;
        S.done=true;
        if (S.got.length) {S.got.forEach(function (it) {win(it.n,it.e);});msg('🎉 '+S.got.length+'こ 落とした! '+S.got.map(function (i) {return i.e;}).join(''));best('shateki',S.got.length);confetti(180,300,80);pop('おみごと!',180,220,44);}
        else {msg('ざんねん! 景品は かたいぞ…');pop('ざんねん',180,230,34);}
        foot([again('shateki'),{t: 'おわる',cls: 'b3',f: closeGame}]);
    }
      function muz() {return [GX+Math.sin(S.ang)*150,GY-Math.cos(S.ang)*150];}
      function fire() {
        if (S.shots <= 0||S.done) return;S.shots--;var m=muz();S.corks.push({x0: m[0],y0: m[1],x: S.aim.x,y: S.aim.y,t: 0});S.rec=1;T.bell(220,0.08,0.25);
        sparks(m[0],m[1]-4,6,'255,250,235',70);msg('のこり '+S.shots+'発');
    }
      foot([]);
      S.tap=function (x,y) {if (S.shots <= 0||S.done) return;S.aim.x=x;S.aim.y=Math.min(y,410);S.aim.on=true;};
      S.move=function (x,y) {S.aim.x=x;S.aim.y=Math.min(y,410);};
      S.up=function () {if (S.aim.on) {S.aim.on=false;fire();}};
      S.step=function (dt) {
        S.t += dt;S.rec=Math.max(0,S.rec-dt*5);
        var ta=Math.max(-0.55,Math.min(0.55,Math.atan2(S.aim.x-GX,GY-S.aim.y)));S.ang += (ta-S.ang)*Math.min(1,dt*14);
        S.rows.forEach(function (row) {row.it.forEach(function (it) {it.x += row.v*dt;if (it.x>CW+30) it.x -= CW+60;if (it.x<-30) it.x += CW+60;it.av += (-170*it.a-6*it.av)*dt;it.a += it.av*dt;});});
        for (var i=S.corks.length-1;i >= 0;i--) {
          var c=S.corks[i];c.t += dt*4.5;
          if (c.t >= 1) {
            S.corks.splice(i,1);var hit=null,hr=null;
            S.rows.forEach(function (row) {row.it.forEach(function (it) {if (it.down) return;var d=D(it);if (Math.abs(c.x-it.x)<d*0.36&&c.y<row.y+4&&c.y>row.y-d*0.95) {hit=it;hr=row;}});});
            if (hit) {
              var top=(hr.y-c.y)/(D(hit)*0.95);      // 上のほうほど 落ちやすい
              hit.av += (c.x<hit.x ? 1 : -1)*(3+top*7);T.bell(880,0.07,0.3);sparks(c.x,c.y,8,'255,240,200',110);ring(c.x,c.y,18,'255,255,255');
              hit.hp -= top>0.55 ? 1 : (Math.random()<0.5 ? 1 : 0);
              if (hit.hp <= 0) {hit.down=true;S.fall.push({it: hit,row: hr,x: hit.x,ang: 0,av: 3,y: 0,vy: 0});if (hit.gold) {S.shots += 2;flash(c.x,c.y,120,'255,220,120');sparks(c.x,c.y,30,'255,214,90',240);pop('コルク +2!',Math.max(70,Math.min(290,c.x)),c.y-30,24);T.bell(1318,0.08,0.5);msg('🎯 金のまと! コルクが 2発 ふえた(のこり '+S.shots+'発)');} else S.got.push(hit);}
          } else {S.drop.push({x: c.x,y: c.y,vx: rnd(-50,50),vy: -70,r: 0});sparks(c.x,c.y,4,'200,180,160',50);}
            endCheck();
        }
      }
        for (var j=S.fall.length-1;j >= 0;j--) {
          var f=S.fall[j];f.x += f.row.v*dt;
          if (f.ang<1.5) {f.av += 16*dt;f.ang=Math.min(1.5,f.ang+f.av*dt);if (f.ang >= 1.5&&!f.it.gold) {flash(f.x,f.row.y-22,70);sparks(f.x,f.row.y-20,16);pop(f.it.n+' ゲット!',Math.max(70,Math.min(290,f.x)),f.row.y-50,19);T.bell(1175,0.08,0.5);}}
          else {f.vy += 900*dt;f.y += f.vy*dt;if (f.y>70) {S.fall.splice(j,1);endCheck();}}
      }
        for (j=S.drop.length-1;j >= 0;j--) {var q=S.drop[j];q.vy += 900*dt;q.x += q.vx*dt;q.y += q.vy*dt;q.r += dt*12;if (q.y>CH+20) S.drop.splice(j,1);}
    };
      S.draw=function (g) {
        g.drawImage(P.back,0,0,CW,CH);
        S.rows.forEach(function (row) {row.it.forEach(function (it) {if (it.down) return;var d=D(it);if (it.gold) {ADD(g);gl(g,'255,210,90',it.x,row.y-d*0.6,d*0.75,0.35+Math.sin(S.t*6)*0.12);NRM(g);} g.save();g.translate(it.x,row.y);g.rotate(it.a);g.drawImage(prizeSpr(it.n),-d/2,-d*0.97,d,d);g.restore();});});
        S.fall.forEach(function (f) {var d=D(f.it);g.save();g.beginPath();g.rect(0,f.row.y-110,CW,111);g.clip();g.translate(f.x,f.row.y+f.y);g.scale(1,Math.max(0.04,Math.cos(f.ang)));g.globalAlpha=1-f.ang*0.3;g.drawImage(prizeSpr(f.it.n),-d/2,-d*0.97,d,d);g.restore();});
        g.globalAlpha=1;g.drawImage(P.front,0,0,CW,CH);
        P.LAN.forEach(function (l,i) {
          var a=Math.sin(S.t*1.5+i*1.3)*0.08,fl=0.75+Math.sin(S.t*9+i*2)*0.08;
          ADD(g);gl(g,'255,160,70',l[0]-Math.sin(a)*18,l[1]+18,30,fl*0.6);NRM(g);
          g.save();g.translate(l[0],l[1]);g.rotate(a);g.drawImage(P.lan,-12,0,24,34);g.restore();
      });
        for (var s=0;s<S.shots;s++) g.drawImage(P.cork,22+s*18,418,16,12);
        S.got.forEach(function (it,i) {g.drawImage(prizeSpr(it.n),150+(i % 6)*21-12,393-Math.floor(i/6)*8,26,26);});
        S.drop.forEach(function (q) {g.save();g.translate(q.x,q.y);g.rotate(q.r);g.drawImage(P.cork,-6,-4.5,12,9);g.restore();});
        S.corks.forEach(function (c) {var t=c.t,x=c.x0+(c.x-c.x0)*t,y=c.y0+(c.y-c.y0)*t-Math.sin(Math.PI*t)*22,z=11-t*6.5;g.drawImage(P.corkF,x-z/2,y-z/2,z,z);});
        if (!S.done&&S.shots>0) {
          var ax=S.aim.x,ay=S.aim.y,on=S.aim.on,m=muz();
          if (on) {g.fillStyle='rgba(255,255,255,.55)';for (var k=1;k<9;k++) {var t=k/9;ell(g,m[0]+(ax-m[0])*t,m[1]+(ay-m[1])*t-Math.sin(Math.PI*t)*22,1.6,1.6);g.fill();}}
          var rr=on ? 15+Math.sin(S.t*10)*1.5 : 13;g.globalAlpha=on ? 1 : 0.55;
          g.lineWidth=4;g.strokeStyle='rgba(0,0,0,.45)';ell(g,ax,ay,rr,rr);g.stroke();g.lineWidth=2;g.strokeStyle='#fff';ell(g,ax,ay,rr,rr);g.stroke();
          g.beginPath();g.moveTo(ax-rr-6,ay);g.lineTo(ax-rr+5,ay);g.moveTo(ax+rr-5,ay);g.lineTo(ax+rr+6,ay);g.moveTo(ax,ay-rr-6);g.lineTo(ax,ay-rr+5);g.moveTo(ax,ay+rr-5);g.lineTo(ax,ay+rr+6);g.stroke();
          ell(g,ax,ay,2.6,2.6,'#ff3a4a');g.globalAlpha=1;
      }
        g.save();g.translate(GX-Math.sin(S.ang)*S.rec*12,GY+Math.cos(S.ang)*S.rec*12);g.rotate(S.ang);g.drawImage(P.gun,-17,-150,34,150);
        if (S.shots>0&&S.rec<0.4) g.drawImage(P.corkF,-6,-157,12,12);g.restore();
    };
      return S;
  };

    // ---------- 3. 積み上げバランス ----------
    var TSA=null;
    function tsuArt() {     // 洞窟 → 空(高く積むほど 空へ)。ガラスの 光は 色なしで 1枚
      if (TSA) return TSA;
      var cave=mk(CW,CH+120,function (g,w,h) {
        FR(g,lg(g,0,0,0,h,[0,'#0c0824',0.5,'#24164e',1,'#120a2c']),0,0,w,h);
        ADD(g);ell(g,180,0,120,260,rg(g,180,0,260,[0,'rgba(160,140,255,.25)',1,'rgba(160,140,255,0)']));NRM(g);
        [[0,1],[w,-1]].forEach(function (q) {g.beginPath();g.moveTo(q[0],0);for (var y=0;y <= h;y += 40) g.lineTo(q[0]+q[1]*(34+Math.sin(y*0.031+q[1])*18+Math.sin(y*0.11)*8),y);g.lineTo(q[0],h);g.closePath();g.fillStyle=lg(g,q[0],0,q[0]+q[1]*60,0,[0,'#08051a',1,'#2a1c58']);g.fill();});
        for (var i=0;i<14;i++) {var x=10+i*26+(i*7) % 11,L=30+(i*37) % 70,wd=6+(i % 3)*3;poly(g,[x-wd,0,x+wd,0,x+1,L*0.8,x,L],lg(g,x-wd,0,x+wd,0,[0,'#6a5a9a',0.5,'#3a2c6a',1,'#1a1240']));}
        [[40,h-40,1,300],[322,h-60,1.2,190],[70,h-160,0.6,160],[300,h-220,0.7,320]].forEach(function (c) {
          ADD(g);ell(g,c[0],c[1]-20*c[2],60*c[2],60*c[2],rg(g,c[0],c[1]-20*c[2],60*c[2],[0,'hsla('+c[3]+',90%,70%,.35)',1,'hsla('+c[3]+',90%,60%,0)']));NRM(g);
          [[-14,30,-0.4],[0,46,0],[13,34,0.35],[-6,22,-0.15],[22,18,0.6]].forEach(function (p) {g.save();g.translate(c[0]+p[0]*c[2],c[1]);g.rotate(p[2]);var hh=p[1]*c[2],ww=6*c[2];poly(g,[-ww,0,-ww,-hh*0.8,0,-hh,0,0],'hsla('+c[3]+',85%,72%,.9)');poly(g,[0,0,0,-hh,ww,-hh*0.8,ww,0],'hsla('+c[3]+',70%,45%,.9)');g.restore();});
      });
        for (i=0;i<30;i++) {g.globalAlpha=0.2+(i % 4)*0.15;ell(g,(i*113) % w,(i*71) % h,1.2,1.2,'#c8b8ff');} g.globalAlpha=1;
    });
      var sky=mk(CW,CH,function (g,w,h) {
        FR(g,lg(g,0,0,0,h,[0,'#050a2a',0.55,'#1a2470',0.85,'#4a3a8a',1,'#c87aa0']),0,0,w,h);
        ADD(g);g.save();g.translate(180,230);g.rotate(-0.5);ell(g,0,0,260,50,rg(g,0,0,260,[0,'rgba(180,170,255,.18)',1,'rgba(180,170,255,0)']));g.restore();
        for (var i=0;i<140;i++) {var x=(i*137.5) % w,y=(i*53.3) % (h*0.8);g.globalAlpha=0.3+(i % 5)*0.14;ell(g,x,y,i % 9 ? 0.8 : 1.4,i % 9 ? 0.8 : 1.4,'#fff');}
        g.globalAlpha=1;gl(g,'255,240,200',280,90,60,0.5);NRM(g);
        ell(g,280,90,20,20,'#fff6d8');ell(g,289,84,17,17,'#0e1648');
        g.fillStyle='#0a0a24';g.beginPath();g.moveTo(0,h);g.lineTo(0,h-50);g.quadraticCurveTo(40,h-80,70,h-30);g.lineTo(290,h-30);g.quadraticCurveTo(320,h-90,w,h-60);g.lineTo(w,h);g.fill();
        FR(g,'#141236',150,h-120,8,90);poly(g,[146,h-120,154,h-150,162,h-120],'#141236');
        for (i=0;i<6;i++) ell(g,154,h-115+i*13,1.4,1.4,'#ffd88a');
    });
      var glass=mk(200,22,function (g) {
        FR(g,lg(g,0,0,0,22,[0,'rgba(255,255,255,.5)',0.2,'rgba(255,255,255,.12)',0.6,'#fff0',1,'rgba(0,0,0,.3)']),0,0,200,22);
        for (var i=0;i<10;i++) {var x=i*22+6;poly(g,[x,0,x+8,0,x-4,22,x-12,22],'rgba(255,255,255,'+(i % 3 ? 0.07 : 0.16)+')');}
        FR(g,'rgba(255,255,255,.75)',0,1,200,1);
    });
      var base=mk(280,80,function (g) {
        poly(g,[20,6,260,6,276,80,4,80],lg(g,0,6,0,80,[0,'#4a3c7a',1,'#140c30']));FR(g,lg(g,0,0,0,7,[0,'#fff0b0',1,'#a8781e']),16,0,248,7);
        FR(g,azu(g),40,18,200,18);FR(g,'rgba(10,8,40,.35)',40,18,200,18);g.strokeStyle='#d9a23e';g.lineWidth=1.5;g.strokeRect(40,18,200,18);
    });
      var hud=mk(132,64,function (g) {rrect(g,2,2,128,60,12);g.fillStyle=lg(g,0,2,0,62,[0,'rgba(30,36,100,.9)',1,'rgba(12,14,44,.9)']);g.fill();goldRim(g,2,2,128,60,12,2.5);});
      var tag8=mk(96,22,function(g){rrect(g,1,1,94,20,10);g.fillStyle='rgba(60,30,10,.85)';g.fill();SK(g,'#e0a060',1.2);txt(g,'🥉 8だん で 景品',48,11.5,10,'#ffe0c0');}),tag14=mk(96,22,function(g){rrect(g,1,1,94,20,10);g.fillStyle='rgba(80,50,0,.85)';g.fill();SK(g,'#ffd65a',1.2);txt(g,'🏆 14だん で 金',48,11.5,10,'#fff2b0');});
      TSA={cave: cave,sky: sky,glass: glass,base: base,hud: hud,tag8: tag8,tag14: tag14};return TSA;
  }
    GAMES.tsumi=function () {
      var P=tsuArt(),BH=22,DP=7,BASEY=CH-100,S={title: '積み上げバランス',st: [],cur: null,cut: [],cam: 0,over: false,t: 0,perfect: 0,combo: 0,shake: 0,zoom: 1,bgp: 0,fin: 0};
      var HUE=300;
      S.st.push({x: CW/2-90,w: 180,h: -1,fl: 0});
      function next() {var top=S.st[S.st.length-1];HUE=(HUE+24) % 360;S.cur={x: 0,w: top.w,v: 120+S.st.length*9,dir: 1,h: HUE};if (S.st.length % 2===0) {S.cur.x=CW-top.w;S.cur.dir=-1;}}
      function yOf(i) {return BASEY-(i-S.cam)*BH;}
      next();msg('ゆれる 水晶の 積み木を タップで 落とそう。はみ出した所は 落ちる。ぴったり 3回で 少し 広がるよ');
      foot([{t: '⬇ 落とす',f: function () {S.tap();}}]);
      S.tap=function () {
        if (S.over||!S.cur) return;
        var top=S.st[S.st.length-1],c=S.cur,l=Math.max(c.x,top.x),r=Math.min(c.x+c.w,top.x+top.w),w=r-l,i=S.st.length,y=yOf(i);
        S.shake=1;
        if (w <= 0) {S.over=true;S.cut.push({x: c.x,w: c.w,yi: i,vy: 0,vx: c.dir*40,r: 0,vr: c.dir*2,h: c.h});S.cur=null;finish();return;}
        if (Math.abs(c.x-top.x)<5) {
          l=top.x;w=top.w;S.perfect++;S.combo++;T.bell(1318,0.08,0.5);
          ring(l+w/2+DP/2,y-DP/2,w/2+14,'200,240,255',0.3);sparks(l,y,6,'200,240,255',90);sparks(l+w,y,6,'200,240,255',90);
          if (S.combo >= 3&&w<180) {var add=Math.min(10,180-w);l -= add/2;w += add;pop('ひろがった!',CW/2,y-40,20);} else pop('ぴったり!',CW/2,y-36,22);
      } else {
          S.combo=0;T.bell(520+S.st.length*30,0.07,0.35);
          if (c.x<l) S.cut.push({x: c.x,w: l-c.x,yi: i,vy: 0,vx: -60,r: 0,vr: -rnd(2,5),h: c.h});
          if (c.x+c.w>r) S.cut.push({x: r,w: c.x+c.w-r,yi: i,vy: 0,vx: 60,r: 0,vr: rnd(2,5),h: c.h});
      }
        S.st.push({x: l,w: w,h: c.h,fl: 1});
        if (S.st.length-1===8||S.st.length-1===14) {flash(CW/2,y,140,'255,220,140');sparks(CW/2,y,18);}
        var MS={5: 'いいね!',11: 'すごい たかさ!',17: 'もうすぐ てっぺん!'}[S.st.length-1];     // 2026-12-06 とちゅうの かけ声
        if (MS) {pop(MS,CW/2,y-60,26);confetti(CW/2,y,30);T.bell(1046,0.07,0.4);}
        if (S.st.length-1 >= 20) {S.over=true;S.cur=null;finish();return;}
        next();
    };
      function finish() {
        var n=S.st.length-1;best('tsumi',n);
        if (n >= 14) win('金のトロフィー','🏆');else if (n >= 8) win('小さなトロフィー','🥉');else msg(''+n+'だん! 8だんで 景品だよ');
        if (n >= 14&&!G.free&&!ST.gc.tsumiGold) {ST.gc.tsumiGold=1;T.bonus(2);msg('🏆 '+n+'だん! 金のトロフィーと かけら 2こ プレゼント 💎');}
        if (n >= 20) {confetti(180,120,160,1.4);flash(180,200,240,'255,236,170');sparks(180,160,40,'255,236,170',300);pop('てっぺん 20だん!',180,150,32);}
        else if (n >= 8) {confetti(180,200,90);pop(n >= 14 ? '金の トロフィー!' : n+'だん!',180,150,36);} else pop(n+'だん',180,160,34);
        foot([again('tsumi'),{t: 'おわる',cls: 'b3',f: closeGame}]);
    }
      S.step=function (dt) {
        S.t += dt;S.shake=Math.max(0,S.shake-dt*6);
        if (S.cur) {S.cur.x += S.cur.dir*S.cur.v*dt;if (S.cur.x>CW-S.cur.w*0.15) S.cur.dir=-1;if (S.cur.x<-S.cur.w*0.85) S.cur.dir=1;}
        S.cut.forEach(function (c) {c.vy += 40*dt;c.yi -= c.vy*dt;c.x += c.vx*dt;c.r += c.vr*dt;});
        for (var i=S.cut.length-1;i >= 0;i--) if (yOf(S.cut[i].yi)>CH+80) S.cut.splice(i,1);
        S.st.forEach(function (b) {if (b.fl>0) b.fl=Math.max(0,b.fl-dt*3);});
        var n=S.st.length-1,want=S.over ? 0 : Math.max(0,n-11),zw=S.over ? Math.min(1,(CH-190)/((n+2)*BH)) : 1;
        S.cam += (want-S.cam)*Math.min(1,dt*4);S.zoom += (zw-S.zoom)*Math.min(1,dt*2.5);
        S.bgp += (Math.max(0,Math.min(1,(n-2)/12))-S.bgp)*Math.min(1,dt*1.5);
        if (S.over) S.fin += dt;
    };
      function blk(g,x,w,y,h,fl,glow2) {
        var A1=h<0 ? '#5a4a8a' : 'hsla('+h+',80%,86%,.95)',A2=h<0 ? '#2a1e52' : 'hsla('+h+',72%,36%,.92)',A3=h<0 ? '#3a2c6a' : 'hsla('+h+',72%,62%,.8)';
        poly(g,[x,y,x+DP,y-DP,x+w+DP,y-DP,x+w,y],A1);
        poly(g,[x+w,y,x+w+DP,y-DP,x+w+DP,y+BH-DP,x+w,y+BH],A2);
        FR(g,A3,x,y,w,BH);
        if (h >= 0) g.drawImage(P.glass,0,0,Math.max(1,Math.min(200,w))*2,44,x,y,w,BH);else {FR(g,'#d9a23e',x,y,w,2);g.fillRect(x,y+BH-2,w,2);}
        g.strokeStyle='rgba(255,255,255,.8)';g.lineWidth=1;g.beginPath();g.moveTo(x,y+0.5);g.lineTo(x+w,y+0.5);g.lineTo(x+w+DP,y-DP+0.5);g.stroke();
        var f2=Math.max(fl||0,glow2||0);if (f2>0) {FR(g,'rgba(255,255,255,'+(f2*0.65)+')',x,y,w,BH);poly(g,[x,y,x+DP,y-DP,x+w+DP,y-DP,x+w,y]);g.fill();}
    }
      S.draw=function (g) {
        g.drawImage(P.cave,0,-120+S.bgp*120,CW,CH+120);
        if (S.bgp>0.01) {g.globalAlpha=S.bgp;g.drawImage(P.sky,0,0,CW,CH);g.globalAlpha=1;}
        if (S.bgp>0.3) {ADD(g);for (var k=0;k<6;k++) {var tw=Math.sin(S.t*2.3+k*1.7);if (tw>0.3) g.drawImage(starS('200,220,255'),(k*71+30) % 330,(k*47+20) % 260,12*tw,12*tw);} NRM(g);}
        var n=S.st.length-1,sx=(Math.random()-0.5)*3*S.shake,sy=S.shake*2;
        g.save();g.translate(sx,sy);g.translate(CW/2,BASEY+BH);g.scale(S.zoom,S.zoom);g.translate(-CW/2,-(BASEY+BH));
        g.drawImage(P.base,CW/2-140,yOf(0)+BH-4,280,80);
        [[8,P.tag8],[14,P.tag14]].forEach(function (m) {var y=yOf(m[0])-DP;if (y<-30||y>CH) return;var ok=n >= m[0];g.globalAlpha=ok ? 1 : 0.75;g.strokeStyle=ok ? '#ffe9a0' : 'rgba(255,220,140,.55)';g.lineWidth=ok ? 2 : 1.2;g.setLineDash(ok ? [] : [6,5]);g.beginPath();g.moveTo(14,y);g.lineTo(CW-14,y);g.stroke();g.setLineDash([]);g.drawImage(m[1],CW-106,y-24,96,22);g.globalAlpha=1;});
        var wave=S.over&&n >= 8 ? S.fin*14 : -99;
        S.st.forEach(function (bk,i) {blk(g,bk.x,bk.w,yOf(i),bk.h,bk.fl,Math.max(0,1-Math.abs(wave-i)/2.5)*0.8);});
        ADD(g);S.st.forEach(function (bk,i) {var tw=Math.sin(S.t*3+i*2.1);if (i&&tw>0.4) g.drawImage(starS('220,240,255'),bk.x+(i*47) % Math.max(8,bk.w-8)-5,yOf(i)+2,14*tw,14*tw);});NRM(g);
        if (S.cur) {
          var y=yOf(S.st.length),top=S.st[S.st.length-1];
          g.strokeStyle='rgba(255,255,255,.22)';g.lineWidth=1;g.beginPath();g.moveTo(S.cur.x,y+BH);g.lineTo(S.cur.x,yOf(S.st.length-1));g.moveTo(S.cur.x+S.cur.w,y+BH);g.lineTo(S.cur.x+S.cur.w,yOf(S.st.length-1));g.stroke();
          ADD(g);gl(g,'180,220,255',S.cur.x+S.cur.w/2,y+BH/2,S.cur.w*0.5,0.18);NRM(g);
          blk(g,S.cur.x,S.cur.w,y,S.cur.h,0,0.12+Math.sin(S.t*8)*0.08);
      }
        S.cut.forEach(function (c) {g.save();g.translate(c.x+c.w/2,yOf(c.yi)+BH/2);g.rotate(c.r);blk(g,-c.w/2,c.w,-BH/2,c.h,0,0);g.restore();});
        g.restore();
        g.drawImage(P.hud,8,8,132,64);
        txt(g,String(n),52,34,32,'#ffe36a','center','#3a1606');txt(g,'だん',100,38,15,'#fff2c8','center');
        if (ST.gc.best.tsumi) txt(g,'いちばん '+ST.gc.best.tsumi+'だん',74,60,10,'#bfe8ff');
        if (S.combo >= 2&&!S.over) txt(g,'ぴったり ×'+S.combo,CW-14,26,14,'#c8f4ff','right','#0a1a3a');
    };
      return S;
  };

    // ---------- 4. 光のパズル(3×3 の すべらせるパズル) ----------
    function CANDLE() {return [[0.21,0.61,1],[0.79,0.57,0.95],[0.5,0.93,1.1]];}      // ろうそくの 場所(絵と 完成の光で 共通)
    function drawPuzzleArt(g,W_,H_) {     // パズルの絵: 鍾乳洞の 水晶と ろうそく(この島の絵)。大きさが ちがっても 同じ絵
      var u=W_/100,v=H_/100,sd=7;
      function R() {sd=(sd*16807) % 2147483647;return (sd-1)/2147483646;}
      FR(g,lg(g,0,0,0,H_,[0,'#120a34',0.45,'#2c1c66',0.78,'#3a2470',1,'#0c0820']),0,0,W_,H_);
      ell(g,50*u,0,34*u,46*v,rg(g,50*u,0,46*u,[0,'rgba(255,236,190,.5)',1,'rgba(255,236,190,0)']));
      [[0,1,'#0c0726','#2a1c5a'],[W_,-1,'#0c0726','#2a1c5a']].forEach(function (q) {g.beginPath();g.moveTo(q[0],0);for (var y=0;y <= 100;y += 6) g.lineTo(q[0]+q[1]*(8+Math.sin(y*0.13+q[1]*2)*5+R()*4)*u,y*v);g.lineTo(q[0],H_);g.closePath();g.fillStyle=lg(g,q[0],0,q[0]+q[1]*20*u,0,[0,q[2],1,q[3]]);g.fill();});
      poly(g,[41*u,0,59*u,0,76*u,100*v,24*u,100*v],lg(g,0,0,0,H_,[0,'rgba(255,240,200,.32)',0.8,'rgba(255,240,200,.04)',1,'rgba(255,240,200,0)']));
      for (var i=0;i<36;i++) {var y=R()*80,x=50+(R()-0.5)*(18+y*0.32);g.globalAlpha=0.25+R()*0.5;ell(g,x*u,y*v,0.45*u,0.45*u,'#fff6d8');} g.globalAlpha=1;
      for (i=0;i<12;i++) {
        var sx=(3+i*8.6+R()*3)*u,L=(9+R()*20)*v,w=(2+R()*2.2)*u;
        poly(g,[sx-w,0,sx+w,0,sx+w*0.25,L*0.85,sx,L],lg(g,sx-w,0,sx+w,0,[0,'#8a7ab8',0.45,'#4a3a7a',1,'#1e1444']));
        if (R()<0.5) ell(g,sx,L+1.6*v,0.6*u,0.9*v,'rgba(190,235,255,.85)');
    }
      FR(g,lg(g,0,78*v,0,H_,[0,'#1c2c70',1,'#080c2c']),0,78*v,W_,22*v);
      [[0,60,27,1],[100,56,73,-1]].forEach(function (q) {poly(g,[q[0]*u,q[1]*v,(q[0]+q[3]*10)*u,(q[1]-1.5)*v,q[2]*u,(q[1]+1)*v,(q[2]-q[3]*4)*u,(q[1]+5)*v,q[0]*u,(q[1]+9)*v],lg(g,0,q[1]*v,0,(q[1]+9)*v,[0,'#5a4a8a',0.25,'#2a1e52',1,'#120a2c']));});
      g.strokeStyle='rgba(160,200,255,.25)';g.lineWidth=Math.max(0.6,0.3*u);for (i=0;i<7;i++) {var ry=(81+i*2.6)*v,rx=(10+R()*70)*u;g.beginPath();g.moveTo(rx,ry);g.lineTo(rx+(8+R()*14)*u,ry);g.stroke();}
      var CL=[[29,79,1.8,320],[71,79,1.9,175],[50,78.5,2.6,268],[9,60.5,0.85,40],[90,56.5,0.8,200]];
      function cluster(c,refl) {
        var x=c[0]*u,y=c[1]*v,k=c[2]*u;
        if (!refl) {ADD(g);ell(g,x,y-8*k,13*k,13*k,rg(g,x,y-8*k,13*k,[0,'hsla('+c[3]+',100%,75%,.55)',1,'hsla('+c[3]+',100%,60%,0)']));NRM(g);}
        [[-4,9,-0.38],[3.5,10,0.3],[0,15,0.02],[-1.5,7,-0.6],[5.5,6,0.7]].forEach(function (p) {
          g.save();g.translate(x+p[0]*k,y);if (refl) g.scale(1,-0.55);g.rotate(p[2]);var hh=p[1]*k,ww=2.2*k;
          poly(g,[-ww,0,-ww,-hh*0.78,0,-hh,0,0],'hsl('+c[3]+',90%,78%)');poly(g,[0,0,0,-hh,ww,-hh*0.78,ww,0],'hsl('+c[3]+',72%,48%)');
          poly(g,[-ww,-hh*0.78,0,-hh,-ww*0.2,-hh*0.55],'rgba(255,255,255,.55)');g.restore();
      });
    }
      g.globalAlpha=0.28;CL.forEach(function (c) {if (c[1]>70) cluster(c,true);});g.globalAlpha=1;
      CL.forEach(function (c) {cluster(c,false);});
      CANDLE().forEach(function (c) {
        var x=c[0]*W_,y=c[1]*H_,k=c[2]*u;
        ADD(g);ell(g,x,y-11*k,11*k,11*k,rg(g,x,y-11*k,11*k,[0,'rgba(255,210,120,.75)',1,'rgba(255,150,60,0)']));NRM(g);
        FR(g,lg(g,x-1.6*k,0,x+1.6*k,0,[0,'#c8b890',0.4,'#fff6dc',1,'#a89870']),x-1.6*k,y-7*k,3.2*k,7*k);
        ell(g,x-1*k,y-5.5*k,0.7*k,1.6*k,'#fff8e8');FR(g,'#2a1a10',x-0.15*k,y-8*k,0.3*k,1.2*k);
        g.beginPath();g.moveTo(x,y-12.5*k);g.quadraticCurveTo(x+1.6*k,y-9*k,x,y-7.8*k);g.quadraticCurveTo(x-1.6*k,y-9*k,x,y-12.5*k);
        g.fillStyle=rg(g,x,y-9*k,3*k,[0,'#fff',0.4,'#ffe680',1,'#ff8a2a']);g.fill();
    });
      for (i=0;i<10;i++) {var px=(10+R()*80)*u,py=(12+R()*50)*v,s=(0.6+R()*1.2)*u;g.globalAlpha=0.5+R()*0.5;poly(g,[px,py-s*2,px+s*0.4,py-s*0.4,px+s*2,py,px+s*0.4,py+s*0.4,px,py+s*2,px-s*0.4,py+s*0.4,px-s*2,py,px-s*0.4,py-s*0.4],'#fff');} g.globalAlpha=1;
  }
    var PZA=null,BX=36,BY=104,BS=288,CS=96;
    function puzArt() {     // 額縁(金・アズレージョ・ムーアの アーチ)と ピース(立体の ふち)を 1回だけ
      if (PZA) return PZA;
      var art=mk(300,300,function (g) {drawPuzzleArt(g,300,300);});
      var back=mk(CW,CH,function (g) {
        FR(g,lg(g,0,0,0,CH,[0,'#141a52',1,'#070a24']),0,0,CW,CH);
        g.globalAlpha=0.07;FR(g,azu(g),0,0,CW,CH);g.globalAlpha=1;
        FR(g,rg(g,CW/2,CH/2,380,[0,'#0000',0.6,'rgba(0,0,0,.15)',1,'rgba(0,0,0,.6)']),0,0,CW,CH);
        g.beginPath();g.moveTo(66,86);g.lineTo(66,50);g.bezierCurveTo(66,22,120,10,180,6);g.bezierCurveTo(240,10,294,22,294,50);g.lineTo(294,86);g.closePath();g.fillStyle=lg(g,0,6,0,86,[0,'#fff0b0',0.4,'#d9a23e',1,'#8a5a14']);g.fill();SK(g,'#4a2a08',1.5);
        g.beginPath();g.moveTo(76,86);g.lineTo(76,52);g.bezierCurveTo(76,30,124,18,180,15);g.bezierCurveTo(236,18,284,30,284,52);g.lineTo(284,86);g.closePath();g.fillStyle=lg(g,0,15,0,86,[0,'#24307a',1,'#101446']);g.fill();
        fancy(g,'光のパズル',CW/2,52,27);star8(g,180,24,5,2.2,'#ffe9a0');
        rrect(g,12,82,336,336,12);g.fillStyle=lg(g,12,82,348,418,[0,'#fff0b0',0.25,'#d9a23e',0.55,'#8a5a14',0.8,'#e8b850',1,'#9a6a1e']);g.fill();SK(g,'#3a2006',1.5);
        rrect(g,20,90,320,320,7);g.fillStyle=lg(g,20,90,340,410,[0,'#7a4e12',0.5,'#c8922e',1,'#fff0b0']);g.fill();
        FR(g,azu(g),25,95,310,310);
        FR(g,'#05061a',BX-5,BY-5,BS+10,BS+10);goldRim(g,BX-5,BY-5,BS+10,BS+10,2,2);
        FR(g,lg(g,0,BY,0,BY+14,[0,'rgba(0,0,0,.7)',1,'#0000']),BX,BY,BS,14);FR(g,lg(g,BX,0,BX+12,0,[0,'rgba(0,0,0,.6)',1,'#0000']),BX,BY,12,BS);
        g.strokeStyle='rgba(140,170,255,.07)';g.lineWidth=1;for (var i=1;i<3;i++) {g.beginPath();g.moveTo(BX+i*CS,BY);g.lineTo(BX+i*CS,BY+BS);g.moveTo(BX,BY+i*CS);g.lineTo(BX+BS,BY+i*CS);g.stroke();}
        [[20,90],[340,90],[20,410],[340,410]].forEach(function (c) {star8(g,c[0],c[1],13,7,lg(g,c[0]-13,c[1]-13,c[0]+13,c[1]+13,[0,'#fff3c0',0.5,'#d9a23e',1,'#7a4a10']));ell(g,c[0],c[1],5.5,5.5,rg(g,c[0],c[1],6,[0,'#c8f4ff',0.5,'#36a8ff',1,'#0a3a8a'],c[0]-2,c[1]-2));ell(g,c[0]-1.8,c[1]-1.8,1.4,1.4,'#fff');});
        rrect(g,12,430,226,80,14);g.fillStyle=lg(g,0,430,0,510,[0,'#222c78',1,'#0e1240']);g.fill();goldRim(g,12,430,226,80,14,2.5);rrect(g,18,436,214,68,10);SK(g,'rgba(217,162,62,.4)',1);
        rrect(g,250,426,98,90,8);g.fillStyle=lg(g,250,426,348,516,[0,'#fff0b0',0.5,'#c8922e',1,'#7a4a10']);g.fill();g.drawImage(art,258,434,82,74);
        rrect(g,268,419,62,15,7.5);g.fillStyle='#d8283c';g.fill();SK(g,'#ffe9a0',1);txt(g,'お手本',299,427,9.5,'#fff');
    });
      var pc=[],pn=[];
      for (var v=0;v<9;v++) (function (v) {
        pc[v]=mk(CS,CS,function (g) {
          g.save();rrect(g,1,1,CS-2,CS-2,7);g.clip();g.drawImage(art,(v % 3)*200,((v/3) | 0)*200,200,200,0,0,CS,CS);
          FR(g,lg(g,0,0,0,12,[0,'rgba(255,255,255,.5)',1,'#fff0']),0,0,CS,12);
          FR(g,lg(g,0,0,10,0,[0,'rgba(255,255,255,.35)',1,'#fff0']),0,0,10,CS);
          FR(g,lg(g,0,CS-12,0,CS,[0,'#0000',1,'rgba(0,0,0,.55)']),0,CS-12,CS,12);
          FR(g,lg(g,CS-10,0,CS,0,[0,'#0000',1,'rgba(0,0,0,.45)']),CS-10,0,10,CS);
          poly(g,[0,0,CS*0.55,0,0,CS*0.55],'rgba(255,255,255,.07)');g.restore();
          rrect(g,1.5,1.5,CS-3,CS-3,7);SK(g,'rgba(255,236,180,.6)',1.2);
      });
        pn[v]=mk(CS,CS,function (g) {g.drawImage(pc[v],0,0,CS,CS);ell(g,18,18,11.5,11.5,rg(g,18,18,12,[0,'#fff6c8',0.6,'#e8b040',1,'#9a6410'],15,15));SK(g,'#5a3a08',1.2);txt(g,String(v+1),18,18.5,14,'#1a1f52');});
    })(v);
      var shadow=mk(CS+24,CS+24,function (g) {g.shadowColor='rgba(0,0,0,.85)';g.shadowBlur=14;g.shadowOffsetY=0;g.fillStyle='#000';rrect(g,12,12,CS,CS,8);g.fill();});
      var sweep=mk(90,400,function (g) {FR(g,lg(g,0,0,90,0,[0,'#fff0',0.5,'rgba(255,255,240,.55)',1,'#fff0']),0,0,90,400);});
      PZA={art: art,back: back,pc: pc,pn: pn,shadow: shadow,sweep: sweep};return PZA;
  }
    GAMES.puzzle=function () {
      var N=3,P=puzArt(),S={title: '光のパズル',b: [],moves: 0,t: 0,tm: 0,anim: null,done: false,num: true,bad: null,dt2: 0};
      for (var i=0;i<N*N;i++) S.b.push(i);
      var blank=N*N-1,last=-1;
      for (var k=0;k<80;k++) {var e=S.b.indexOf(blank),ex=e % N,ey=(e/N) | 0,nb=[];[[1,0],[-1,0],[0,1],[0,-1]].forEach(function (d) {var x=ex+d[0],y=ey+d[1];if (x >= 0&&y >= 0&&x<N&&y<N&&y*N+x !== last) nb.push(y*N+x);});var pick=nb[(Math.random()*nb.length) | 0];S.b[e]=S.b[pick];S.b[pick]=blank;last=e;}
      if (S.b.every(function (v,i) {return v===i;})) {var t0=S.b[0];S.b[0]=S.b[1];S.b[1]=t0;var t1=S.b[3];S.b[3]=S.b[4];S.b[4]=t1;}
      msg('となりの すき間へ すべらせて、絵を もとに もどそう');
      foot([{t: '🔢 番号 けす/だす',cls: 'b2',f: function () {S.num=!S.num;}}]);
      S.tap=function (x,y) {
        if (S.done||S.anim) return;var cx=Math.floor((x-BX)/CS),cy=Math.floor((y-BY)/CS);if (cx<0||cy<0||cx >= N||cy >= N) return;
        var i=cy*N+cx,e=S.b.indexOf(blank),ex=e % N,ey=(e/N) | 0;
        if (Math.abs(ex-cx)+Math.abs(ey-cy) !== 1) {if (i !== e) S.bad={i: i,t: 0.3};return;}
        S.anim={from: i,to: e,v: S.b[i],t: 0};S.b[e]=S.b[i];S.b[i]=blank;S.moves++;T.bell(700,0.05,0.25);
    };
      S.step=function (dt) {
        S.t += dt;if (!S.done&&S.moves>0) S.tm += dt;if (S.bad) {S.bad.t -= dt;if (S.bad.t <= 0) S.bad=null;}
        if (S.done) {var o=S.dt2;S.dt2 += dt;if (o<0.35&&S.dt2 >= 0.35) {confetti(180,250,90);sparks(180,250,20,'255,236,170',220);pop('かんせい!',180,250,46);} [0.9,1.3,1.7].forEach(function (q,k) {if (k<(S.star||0)&&o<q&&S.dt2 >= q) {sparks(130+k*50,330,16,'255,220,120',160);T.bell(988+k*196,0.07,0.4);}});}
        if (S.anim) {S.anim.t += dt*6.5;if (S.anim.t >= 1) {S.anim=null;if (!S.done&&S.b.every(function (v,i) {return v===i;})) {S.done=true;var nb=best('puzzle',S.moves,true);win('パズルの記念メダル','🏅');if (S.moves <= 30&&!G.free&&!ST.gc.puzzleFast) {ST.gc.puzzleFast=1;T.bonus(1);} S.star=S.moves <= 26 ? 3 : (S.moves <= 46 ? 2 : 1);msg('🎉 できた! '+S.moves+'手 ・ '+'★★★'.slice(0,S.star)+'☆☆☆'.slice(S.star)+(nb ? '(いちばんの記録!)' : ''));foot([again('puzzle'),{t: 'おわる',cls: 'b3',f: closeGame}]);}}}
    };
      S.draw=function (g) {
        g.drawImage(P.back,0,0,CW,CH);
        ADD(g);
        [[20,90],[340,90],[20,410],[340,410]].forEach(function (c,i) {gl(g,'120,200,255',c[0],c[1],22+Math.sin(S.t*2+i)*3,0.35);});
        NRM(g);
        var mv=null,off=function (i) {return S.bad&&S.bad.i===i ? Math.sin(S.bad.t*70)*3*(S.bad.t/0.3) : 0;};
        for (var i=0;i<N*N;i++) {
          var v=S.b[i];if (v===blank&&!S.done) continue;
          if (S.anim&&S.anim.to===i) {mv=i;continue;}
          var px=BX+(i % N)*CS+off(i),py=BY+((i/N) | 0)*CS;
          if (v===blank) {g.globalAlpha=Math.min(1,S.dt2*2.5);}
          g.globalAlpha *= 0.6;g.drawImage(P.shadow,px-12+2,py-12+4,CS+24,CS+24);g.globalAlpha=v===blank ? Math.min(1,S.dt2*2.5) : 1;
          g.drawImage(S.num&&!S.done ? P.pn[v] : P.pc[v],px,py,CS,CS);g.globalAlpha=1;
      }
        if (mv !== null) {
          var a=S.anim,fx=a.from % N,fy=(a.from/N) | 0,cx=mv % N,cy=(mv/N) | 0,t=a.t-1,ez=1+2.2*t*t*t+1.2*t*t,lift=Math.sin(Math.PI*Math.min(1,a.t))*0.05;
          var qx=BX+(fx+(cx-fx)*ez)*CS,qy=BY+(fy+(cy-fy)*ez)*CS,s=CS*(1+lift);
          g.globalAlpha=0.55;g.drawImage(P.shadow,qx-12+4,qy-12+8,CS+24,CS+24);g.globalAlpha=1;
          g.drawImage(S.num ? P.pn[a.v] : P.pc[a.v],qx-(s-CS)/2,qy-(s-CS)/2-lift*40,s,s);
      }
        if (S.done) {
          var d=S.dt2;
          if (d>0.4&&d<2.2) {g.save();g.beginPath();g.rect(BX,BY,BS,BS);g.clip();ADD(g);g.translate(BX-120+(d-0.4)*300,BY-40);g.rotate(0.35);g.drawImage(P.sweep,0,0,90,400);g.restore();}
          ADD(g);
          CANDLE().forEach(function (c,i) {var fl=0.7+Math.sin(S.t*11+i*2)*0.15+Math.sin(S.t*23+i)*0.08;gl(g,'255,190,90',BX+c[0]*BS,BY+c[1]*BS-11*c[2]*BS/100,18*c[2]*fl,fl*Math.min(1,d));});
          var pu=0.5+Math.sin(S.t*3)*0.3;[[20,90],[340,90],[20,410],[340,410]].forEach(function (c) {gl(g,'255,220,140',c[0],c[1],46,pu*Math.min(1,d));});
          NRM(g);
          g.globalAlpha=Math.min(1,d)*(0.6+Math.sin(S.t*3)*0.3);goldRim(g,BX-5,BY-5,BS+10,BS+10,2,3);g.globalAlpha=1;
      }
        txt(g,'手数',40,470,13,'#d9c690');txt(g,String(S.moves),106,468,34,'#ffe36a','center','#3a1606');txt(g,'手',146,474,14,'#fff2c8');
        txt(g,ST.gc.best.puzzle ? 'いちばん '+ST.gc.best.puzzle+'手' : 'はじめての 挑戦',196,462,10.5,'#bfe8ff');
        var mm=Math.floor(S.tm/60),ss=Math.floor(S.tm % 60);txt(g,'⏱ '+mm+':'+(ss<10 ? '0' : '')+ss,196,486,14,'#fff2c8');
        if (S.done&&S.star&&S.dt2>0.6) {g.globalAlpha=Math.min(1,(S.dt2-0.6)*3);rrect(g,90,300,180,62,31);g.fillStyle='rgba(10,8,40,.72)';g.fill();goldRim(g,90,300,180,62,31,2);g.globalAlpha=1;
          for (var k=0;k<3;k++) {var on=k<S.star&&S.dt2>0.9+k*0.4,sc=on ? 1+Math.max(0,0.5-(S.dt2-0.9-k*0.4))*1.4 : 1;g.save();g.translate(124+k*56,331);g.scale(sc,sc);if (on) {ADD(g);gl(g,'255,210,90',0,0,34,0.5);NRM(g);} star8(g,0,0,on ? 25 : 19,on ? 11 : 8,on ? lg(g,-25,-25,25,25,[0,'#fff6c0',0.5,'#ffc83a',1,'#c07a10']) : 'rgba(255,255,255,.22)');g.restore();}}
    };
      return S;
  };

    // ================= ゲーム機の前に立ったら =================
    var MM = MACH.filter(function (m) { return m.spot; }).map(function (m) { var p = at(m.spot[0], m.spot[1]); m.x = p[0]; m.y = p[1]; return m; });
    var GDESC = {
      ufo: 'つめを 景品の 真上で とめよう。とれたら ぬいぐるみが 景品に。',
      shateki: 'コルク6発で 景品を ねらおう。落とした景品が もらえる。',
      tsumi: 'ゆれる積み木を 落として 高く積もう。8だんで 🥉、14だんで 🏆。',
      puzzle: '3×3 の絵を すべらせて もとに もどそう。できたら 記念メダル。'
    };
    function prizeHtml() {
      var ks = Object.keys(ST.gc.prize || {});
      var h = ks.length ? ks.map(function (k) { return '<span style="display:inline-block;margin:2px 6px 2px 0">' + k + ' ×' + ST.gc.prize[k] + '</span>'; }).join('') : 'まだ 景品は ありません。ゲームで とってね!';
      var bst = ST.gc.best || {}, rec = [];
      if (bst.tsumi) rec.push('積み上げ ' + bst.tsumi + 'だん'); if (bst.shateki) rec.push('射的 ' + bst.shateki + 'こ'); if (bst.puzzle) rec.push('パズル ' + bst.puzzle + '手'); if (bst.ufo) rec.push('UFO ' + bst.ufo + 'こ');
      return '<p>' + h + '</p>' + (rec.length ? '<p>いちばんの記録: ' + rec.join(' ・ ') + '</p>' : '');
    }
    function tick(dt, t, p) {
      // つめの ゆらゆら(待っている間)
      CLAWS.forEach(function (c) { var m = c.m, u = Math.sin(t * 0.5 + c.ph) * 0.6, v = Math.cos(t * 0.37 + c.ph) * 0.6, w = W3(m.la + u, m.lb + v, Z + 2.05 + Math.max(0, Math.sin(t * 0.8 + c.ph)) * -0.5); c.g.position.copy(w); c.g.rotation.y = t * 0.3; });
      if (OV) return true;
      if (!b.inside(p.x, p.y, p.g + 1)) return false;
      var nk = 0.86 + 0.14 * Math.sin(t * 2.4) + (Math.sin(t * 17) > 0.97 ? 0.12 : 0); neonMat.color.setRGB(nk, nk, nk);     // 2026-12-06 光る管が ゆっくり 息をする(ときどき ちらっと)
      var near = null, nd = 2.2;
      MM.forEach(function (m) { var d = Math.hypot(p.x - m.x, p.y - m.y); if (d < nd) { nd = d; near = m; } });
      if (!near) { T.openPanel('gc-hall', '<h4>🎮 地底ゲームセンター</h4><p>ゲーム機の前に 立つと 遊べます。1回 💎1(光るかけら)。UFOキャッチャー ・ 射的 ・ 積み上げバランス ・ 光のパズル。景品は 入口の右の 景品カウンターへ。</p>'); return true; }
      if (!near.game) { T.openPanel('gc-prize' + JSON.stringify(ST.gc.prize).length, '<h4>🎁 景品カウンター</h4>' + prizeHtml()); return true; }
      var c = T.coins();
      T.openPanel('gc-' + near.game + c, '<h4>🎮 ' + near.name + '</h4><p>' + GDESC[near.game] + '</p><div class="row"><button id="gcPlay"' + (c < 1 ? ' disabled' : '') + '>▶ あそぶ(💎1)</button><button id="gcFree" class="on">おためし(景品なし)</button></div>' + (c < 1 ? '<p style="margin-top:6px">💎が たりません。鍾乳洞で 光るかけらを 集めてね</p>' : ''), function () {
        var bp = document.getElementById('gcPlay'), bf = document.getElementById('gcFree');
        if (bp) bp.onclick = function () { T.ac(); if (!T.spend(1)) return; openGame(near.game, false); };
        if (bf) bf.onclick = function () { T.ac(); openGame(near.game, true); };
      });
      return true;
    }
    var N1 = group.children.length;
    return { objs: function () { return group.children.slice(N0, N1); }, tick: tick, open: openGame, close: closeGame, machines: MM, state: function () { return { open: !!OV, kind: G ? G.kind : null, g: G }; } };
  } };
})();
