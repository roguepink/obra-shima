/* オブラ・エテルナ 地下の「メダルの大広間」  2026-12-05
   ノブさん「地下にカジノのようなメダルゲーム。プッシャー・スロット・ルーレットを かなり本格的に。
             メダルは価値のあるものに変えない、ちゃんとした合法の仕組みで。楽しみは作りたいので 面白いものに交換できる形に。
             ただし この中でしか交換できず、持ち出せないように。オブラ・エテルナのイメージを大事に」
   ・eiga.js が 箱(壁・柱・アーチ・タイル・天井・入口の看板)を作る。ここは 台(立体)・窓口・交換所・台の板(画面いっぱい)。
   ・台の遊びは 別のファイル(casino_pusher.js / casino_slot.js / casino_roulette.js)。遊ぶときだけ 読みこむ(島を重くしない)。
   ・メダルは この端末の中だけ。お金で買えない・お金や品物にかえられない・人に わたせない(docs/medal_kimari.md)。
   ・メダルの入手: 光るかけら 💎1 → 50枚・毎日の おくりもの 200枚・0枚近くになったら 休けいの おくりもの。 */
(function () {
  'use strict';
  window.OBRA_chika_casino = { build: function (A, T) {
    var CAS = A.casino; if (!CAS) return null;
    var THREE = A.THREE, K = A.K, b = CAS.box, Z = b.z, ROT = b.rot, H = b.h, group = A.group, hex = A.hex, TAU = Math.PI * 2;
    var ST = T.ST;
    if (!ST.cas) ST.cas = { m: 0, jp: 1000, gift: '', rec: 0, own: {}, title: '', g: {}, bet: 0, win: 0, big: 0, first: 1 };
    var CS = ST.cas;
    var N0 = group.children.length;     // 2026-12-06 重さを測るため(自分が足した部品の はじめ)
    function at(la, lb) { return b.Wp(la, lb); }
    var D = new A.Geo(), GL = new A.Geo();
    function box(la, lb, z0, z1, dl, dw, col, g, o) { var p = at(la, lb); K.bx(g || D, p[0], p[1], z0, z1, dl, dw, ROT, col, o); }
    function block(la, lb, dl, dw) { var pts = [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(function (q) { return at(la + q[0] * dl / 2, lb + q[1] * dw / 2); }); K.blockPoly(pts, Z - 0.5, Z + 3); }
    function ctex(w, h, draw) { return K.srgb(K.canvasTex(w, h, draw, false)); }
    function plane(la, lb, zz, w, h, tex, fla, flb) { var p = at(la, lb), f = at(fla, flb); return A.signAt(p[0], p[1], zz, f[0], f[1], w, h, tex, 'out'); }
    var NAVY = hex('#1b2350'), DEEP = hex('#0e1430'), GOLD = hex('#c9a04a'), GOLD2 = hex('#e8c878'), WOOD = hex('#4a2c1a'), RED = hex('#7a1626'), IVORY = hex('#efe4c8');
    function geoToBasic(g, k) {
      var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(g.p, 3));
      var c = new Float32Array(g.c.length); for (var i = 0; i < c.length; i++) c[i] = Math.min(1, g.c[i] * (k || 1.4) + 0.05);
      bg.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); var m = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); m.toneMapped = false; var me = new THREE.Mesh(bg, m); group.add(me); return me;
    }
    var SPOTS = [];      // 台の前の 立つ場所 [la, lb, 種類, 名前]
    var BULBS = [], SHINE = [], SLOTPOS = [];      // 2026-12-06 電球(まとめて 光らせる)・光が走る看板・スロットの受け皿
    function bulb(x, y, z, g, i, col) { BULBS.push({ p: [x, y, z], g: g, i: i, c: new THREE.Color(col) }); }
    function planeGeo(la, lb, zz, w, h, fla, flb, push) { var p = at(la, lb), f = at(fla, flb), L = Math.hypot(f[0] - p[0], f[1] - p[1]) || 1, k = (push || 0) / L, o = new THREE.Object3D(); o.position.set(p[0] + (f[0] - p[0]) * k, zz, -(p[1] + (f[1] - p[1]) * k)); o.lookAt(new THREE.Vector3(f[0], zz, -f[1])); o.updateMatrix(); var g = new THREE.PlaneGeometry(w, h); g.applyMatrix4(o.matrix); return g; }
    function mergePlanes(list) { var pos = [], uv = [], idx = [], base = 0; list.forEach(function (g) { var P = g.attributes.position.array, U = g.attributes.uv.array, I = g.index.array, i; for (i = 0; i < P.length; i++) pos.push(P[i]); for (i = 0; i < U.length; i++) uv.push(U[i]); for (i = 0; i < I.length; i++) idx.push(I[i] + base); base += P.length / 3; g.dispose(); }); var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeBoundingSphere(); return bg; }
    function texMesh(list, tex) { var m = new THREE.MeshBasicMaterial({ map: tex, fog: false }); m.toneMapped = false; var me = new THREE.Mesh(mergePlanes(list), m); group.add(me); return me; }
    // ================= 立体 =================
    // --- プッシャー(奥の壁の前) ---
    (function () {
      var la = 11.0;
      box(la, 0, Z, Z + 1.15, 3.4, 7.0, NAVY); box(la - 1.62, 0, Z + 1.0, Z + 1.18, 0.3, 7.1, GOLD);
      box(la + 0.9, 0, Z + 1.15, Z + 5.4, 1.4, 7.0, DEEP);
      [-1, 1].forEach(function (s) { box(la, s * 3.4, Z + 1.15, Z + 5.6, 3.3, 0.36, NAVY); box(la - 1.45, s * 3.4, Z + 1.15, Z + 5.8, 0.42, 0.46, GOLD); });
      box(la + 0.6, 0, Z + 5.4, Z + 5.75, 2.2, 7.4, GOLD);
      var field = ctex(512, 256, function (g, w, h) {
        g.fillStyle = '#141c44'; g.fillRect(0, 0, w, h);
        for (var i = 0; i < 260; i++) { var x = Math.random() * w, y = 30 + Math.random() * (h - 40), r = 13; var gr = g.createRadialGradient(x - 3, y - 3, 2, x, y, r); gr.addColorStop(0, '#fff0b0'); gr.addColorStop(0.7, '#d8a842'); gr.addColorStop(1, '#7a5214'); g.fillStyle = gr; g.beginPath(); g.ellipse(x, y, r, r * 0.6, 0, 0, TAU); g.fill(); }
        g.fillStyle = 'rgba(255,214,120,.5)'; g.fillRect(0, h - 10, w, 10);
      });
      var fp = new THREE.Mesh(new THREE.PlaneGeometry(6.4, 2.6), new THREE.MeshBasicMaterial({ map: field, fog: false })); fp.material.toneMapped = false; fp.material.color.setRGB(0.85, 0.8, 0.75);
      var c0 = at(la - 0.25, 0); fp.position.set(c0[0], Z + 1.2, -c0[1]); fp.rotation.x = -Math.PI / 2; fp.rotation.z = ROT - Math.PI / 2; group.add(fp);
      var scr = ctex(768, 420, function (g, w, h) {
        var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#1b2558'); gr.addColorStop(1, '#070b20'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.strokeStyle = '#e3c27a'; g.lineWidth = 8; g.strokeRect(10, 10, w - 20, h - 20);
        g.textAlign = 'center'; g.fillStyle = '#e3c27a'; g.font = '30px Didot, "Times New Roman", serif'; g.fillText('C A S C A D A   E T E R N A', w / 2, 66);
        g.shadowColor = '#f6c560'; g.shadowBlur = 20; g.fillStyle = '#fff6dc'; g.font = 'bold 92px "Hiragino Mincho ProN", serif'; g.fillText('光の滝', w / 2, 180); g.shadowBlur = 0;
        ['ミニ 80', 'メジャー 400', 'グランド 島の大JP'].forEach(function (t, i) { g.fillStyle = i === 2 ? '#5a1020' : '#121a40'; g.fillRect(40 + i * 236, 236, 216, 70); g.strokeStyle = '#c9a04a'; g.lineWidth = 3; g.strokeRect(40 + i * 236, 236, 216, 70); g.fillStyle = '#f3d98a'; g.font = 'bold 30px "Hiragino Sans", sans-serif'; g.fillText(t, 148 + i * 236, 282); });
        g.fillStyle = '#c8c0aa'; g.font = '28px "Hiragino Sans", sans-serif'; g.fillText('プッシャー ・ 押し出しメダル', w / 2, 370);
      });
      plane(la + 0.18, 0, Z + 3.35, 5.6, 3.0, scr, la - 4, 0); SHINE.push(planeGeo(la + 0.18, 0, Z + 3.35, 5.6, 3.0, la - 4, 0, 0.02));
      SPOTS.push([la - 2.6, 0, 'pusher', 'エテルナの光の滝(プッシャー)']); block(la, 0, 3.6, 7.6);
      for (var i = 0; i < 26; i++) { var bp = at(la - 0.55, -3.5 + i * 7 / 25); bulb(bp[0], Z + 5.57, -bp[1], 'pusher', i, i % 2 ? '#fff0c0' : '#ffc860'); }
      [-1, 1].forEach(function (s) { for (var j = 0; j < 7; j++) { var bq = at(la - 1.72, s * 3.4); bulb(bq[0], Z + 1.4 + j * 0.62, -bq[1], 'pusher', 30 + j * 2 + (s > 0 ? 1 : 0), j % 2 ? '#ff9ad0' : '#fff0c0'); } });
    })();
    // --- スロットの列(左右の壁ぞい) ---
    var slotTex = ctex(512, 384, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#0f2a5a'); gr.addColorStop(1, '#06102a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      var SYM = ['#ffd54a', '#2a58a2', '#e8483a', '#7cd0ff', '#f2c230'];
      for (var i = 0; i < 5; i++) for (var j = 0; j < 3; j++) {
        var x = 26 + i * 94, y = 60 + j * 96; g.fillStyle = '#f6efe0'; g.fillRect(x, y, 86, 88);
        var k = (i * 7 + j * 3 + (i === 2 ? 1 : 0)) % 5; g.fillStyle = SYM[k];
        if (k === 2) { g.font = '900 70px "Hiragino Mincho ProN", serif'; g.textAlign = 'center'; g.fillText('7', x + 43, y + 70); }
        else if (k === 0) { g.beginPath(); g.ellipse(x + 43, y + 46, 30, 22, 0.4, 0, TAU); g.fill(); }
        else if (k === 1) { g.fillRect(x + 16, y + 16, 54, 54); g.fillStyle = '#efe8d6'; g.beginPath(); g.arc(x + 43, y + 43, 16, 0, TAU); g.fill(); }
        else if (k === 3) { g.beginPath(); g.moveTo(x + 43, y + 10); g.lineTo(x + 66, y + 44); g.lineTo(x + 43, y + 80); g.lineTo(x + 20, y + 44); g.closePath(); g.fill(); }
        else { g.beginPath(); g.moveTo(x + 20, y + 62); g.lineTo(x + 66, y + 62); g.lineTo(x + 43, y + 18); g.closePath(); g.fill(); g.fillStyle = '#6a4020'; g.fillRect(x + 18, y + 62, 50, 8); }
      }
      g.fillStyle = '#e3c27a'; g.font = 'bold 34px "Hiragino Mincho ProN", serif'; g.textAlign = 'center'; g.fillText('地中海の宝箱', w / 2, 44);
      g.strokeStyle = 'rgba(255,90,120,.9)'; g.lineWidth = 4; g.beginPath(); g.moveTo(20, 200); g.lineTo(w - 20, 200); g.stroke();
    });
    var musouTex = ctex(512, 384, function (g, w, h) {         // 右の壁の台: 地底無双(アクションの台)
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a0a3a'); gr.addColorStop(1, '#08040e'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 14; i++) { var x = (i * 37) % w, y = 200 + (i * 53) % 150; g.fillStyle = '#3c5a2a'; g.beginPath(); g.arc(x, y, 16, 0, TAU); g.fill(); g.fillRect(x - 14, y + 10, 28, 40); g.fillStyle = '#ffe14a'; g.fillRect(x - 8, y - 4, 5, 5); g.fillRect(x + 3, y - 4, 5, 5); }
      g.save(); g.translate(w * 0.5, 230); g.fillStyle = '#e8f6ff'; g.beginPath(); g.arc(0, -70, 22, 0, TAU); g.fill(); g.fillRect(-18, -50, 36, 70); g.strokeStyle = '#9fe8ff'; g.lineWidth = 10; g.shadowColor = '#7ad8ff'; g.shadowBlur = 24; g.beginPath(); g.moveTo(20, -30); g.lineTo(120, -130); g.stroke(); g.restore();
      g.shadowBlur = 0; g.fillStyle = '#ffd24a'; g.font = '900 64px "Hiragino Mincho ProN", serif'; g.textAlign = 'center'; g.strokeStyle = '#5a0a14'; g.lineWidth = 8; g.strokeText('地底無双', w / 2, 74); g.fillText('地底無双', w / 2, 74);
      g.fillStyle = '#ff4a6a'; g.font = 'bold 28px "Hiragino Sans", sans-serif'; g.fillText('リーチ!', w * 0.8, 150);
    });
    var topTex2 = ctex(256, 72, function (g, w, h) { g.fillStyle = '#3a0a4a'; g.fillRect(0, 0, w, h); g.strokeStyle = '#ffd24a'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#ffe9a8'; g.font = 'bold 30px "Hiragino Mincho ProN", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('無双', w / 2, h / 2 + 2); });
    var topTex = ctex(256, 72, function (g, w, h) { g.fillStyle = '#5a1020'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e3c27a'; g.lineWidth = 4; g.strokeRect(3, 3, w - 6, h - 6); g.fillStyle = '#ffe9a8'; g.font = 'bold 30px "Hiragino Mincho ProN", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('宝箱', w / 2, h / 2 + 2); });
    var SLQ = { a: [], b: [], c: [], d: [] };      // 板は テクスチャごとに 1つの網へ(20 → 4)
    [-1, 1].forEach(function (s) {
      [-4.6, -2.2, 0.2, 2.6, 5.0].forEach(function (la) {
        var lb = s * 9.95;
        box(la, lb, Z, Z + 0.95, 1.5, 1.0, NAVY); box(la, lb + s * 0.1, Z + 0.95, Z + 2.25, 1.4, 0.8, DEEP); box(la, lb - s * 0.42, Z + 0.92, Z + 1.02, 1.5, 0.3, GOLD);
        [-1, 1].forEach(function (q) { box(la + q * 0.72, lb, Z + 0.95, Z + 2.35, 0.1, 1.0, GOLD); });
        box(la, lb, Z + 2.25, Z + 2.7, 1.5, 1.0, GOLD2);
        var mu = s > 0;         // 右の壁 = 地底無双、左の壁 = 地中海の宝箱
        SLQ[mu ? 'a' : 'b'].push(planeGeo(la, lb - s * 0.32, Z + 1.62, 1.2, 0.9, la, lb - s * 5));
        SLQ[mu ? 'c' : 'd'].push(planeGeo(la, lb - s * 0.52, Z + 2.48, 1.3, 0.36, la, lb - s * 5));
        var sn = SLOTPOS.length, tp = at(la, lb - s * 0.62); SLOTPOS.push([tp[0], Z + 1.05, -tp[1]]);
        box(la, lb - s * 1.25, Z, Z + 0.62, 0.42, 0.42, WOOD); box(la, lb - s * 1.25, Z + 0.62, Z + 0.72, 0.52, 0.52, RED);
        for (var i = 0; i < 6; i++) { var bp = at(la - 0.6 + i * 0.24, lb - s * 0.52); bulb(bp[0], Z + 2.75, -bp[1], 's' + sn, i, i % 2 ? '#fff0c0' : '#ff8ad0'); }
        SPOTS.push([la, lb - s * 1.6, mu ? 'musou' : 'slot', mu ? '地底無双(アクションの台)' : '地中海の宝箱(スロット)']); block(la, lb, 1.6, 1.1);
      });
    });
    texMesh(SLQ.a, musouTex); texMesh(SLQ.b, slotTex); texMesh(SLQ.c, topTex2); texMesh(SLQ.d, topTex);
    // --- ルーレットの台(まん中) ---
    var RL = { la: 0.6, lb: 0 };
    (function () {
      var la = RL.la;
      box(la, 0, Z, Z + 0.8, 1.2, 0.8, WOOD); box(la, 0, Z + 0.8, Z + 0.92, 5.2, 2.8, WOOD);
      [-1, 1].forEach(function (s) { box(la, s * 1.42, Z + 0.92, Z + 1.02, 5.3, 0.14, GOLD); box(la + s * 2.62, 0, Z + 0.92, Z + 1.02, 0.14, 2.9, GOLD); });
      var felt = ctex(640, 340, function (g, w, h) {
        g.fillStyle = '#122052'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e3c27a'; g.lineWidth = 3; g.fillStyle = '#e3c27a';
        var RED_ = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36], x0 = 210, cw = 34, ch = 54;
        g.strokeRect(x0 - 50, 40, 50, ch * 3); g.font = 'bold 26px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('0', x0 - 25, 40 + ch * 1.5);
        for (var c = 0; c < 12; c++) for (var r = 0; r < 3; r++) { var n = c * 3 + 3 - r, x = x0 + c * cw, y = 40 + r * ch; g.strokeRect(x, y, cw, ch); g.beginPath(); g.ellipse(x + cw / 2, y + ch / 2, 13, 13, 0, 0, TAU); g.fillStyle = RED_.indexOf(n) >= 0 ? '#b5243a' : '#111'; g.fill(); g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.fillText(String(n), x + cw / 2, y + ch / 2 + 1); }
        g.fillStyle = '#e3c27a'; g.font = 'bold 18px "Hiragino Sans", sans-serif'; ['1〜12', '13〜24', '25〜36'].forEach(function (t, i) { g.strokeRect(x0 + i * cw * 4, 40 + ch * 3, cw * 4, 40); g.fillText(t, x0 + i * cw * 4 + cw * 2, 60 + ch * 3); });
        ['前半', '偶数', '赤', '黒', '奇数', '後半'].forEach(function (t, i) { g.strokeRect(x0 + i * cw * 2, 80 + ch * 3, cw * 2, 40); g.fillText(t, x0 + i * cw * 2 + cw, 100 + ch * 3); });
        g.beginPath(); g.arc(80, h / 2, 70, 0, TAU); g.stroke(); g.font = 'bold 20px "Hiragino Mincho ProN", serif'; g.fillText('月の', 80, h / 2 - 10); g.fillText('ルーレット', 80, h / 2 + 18);
      });
      var fm = new THREE.Mesh(new THREE.PlaneGeometry(5.0, 2.66), new THREE.MeshBasicMaterial({ map: felt, fog: false })); fm.material.toneMapped = false; fm.material.color.setRGB(0.78, 0.74, 0.7);
      var c0 = at(la, 0); fm.position.set(c0[0], Z + 0.93, -c0[1]); fm.rotation.x = -Math.PI / 2; fm.rotation.z = ROT; group.add(fm);
      // 回る盤
      var wheelT = ctex(512, 512, function (g, w, h) {
        var ORD = [0, 32, 15, 19, 4, 21, 2, 25, 17, 34, 6, 27, 13, 36, 11, 30, 8, 23, 10, 5, 24, 16, 33, 1, 20, 14, 31, 9, 22, 18, 29, 7, 28, 12, 35, 3, 26], RED_ = [1, 3, 5, 7, 9, 12, 14, 16, 18, 19, 21, 23, 25, 27, 30, 32, 34, 36];
        g.fillStyle = '#3a2410'; g.fillRect(0, 0, w, h); g.translate(w / 2, h / 2);
        for (var i = 0; i < 37; i++) { var a0 = i * TAU / 37, a1 = a0 + TAU / 37, n = ORD[i]; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 240, a0, a1); g.closePath(); g.fillStyle = n === 0 ? '#1e7a46' : (RED_.indexOf(n) >= 0 ? '#b5243a' : '#141414'); g.fill(); g.strokeStyle = '#e3c27a'; g.lineWidth = 2; g.stroke();
          g.save(); g.rotate((a0 + a1) / 2); g.fillStyle = '#fff'; g.font = 'bold 22px sans-serif'; g.textAlign = 'center'; g.fillText(String(n), 212, 8); g.restore(); }
        g.beginPath(); g.arc(0, 0, 150, 0, TAU); g.fillStyle = '#5a3a1a'; g.fill(); g.beginPath(); g.arc(0, 0, 60, 0, TAU); g.fillStyle = '#c9a04a'; g.fill();
        for (i = 0; i < 4; i++) { g.save(); g.rotate(i * Math.PI / 2); g.fillStyle = '#e8c878'; g.fillRect(-6, -140, 12, 90); g.restore(); }
      });
      var wm = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.85, 0.16, 40), [new THREE.MeshBasicMaterial({ color: 0x8a6a30 }), new THREE.MeshBasicMaterial({ map: wheelT }), new THREE.MeshBasicMaterial({ color: 0x8a6a30 })]);
      wm.material.forEach(function (m) { m.toneMapped = false; m.fog = false; }); wm.material[1].color.setRGB(0.85, 0.8, 0.75);
      var wp = at(la - 1.55, 0); wm.position.set(wp[0], Z + 1.02, -wp[1]); group.add(wm); RL.wheel = wm;
      box(la - 1.55, 0, Z + 0.92, Z + 1.0, 2.0, 2.0, GOLD);
      [[-1.8, 1], [0, 1], [1.8, 1], [-1.8, -1], [0, -1], [1.8, -1]].forEach(function (q) { var lb = q[1] * 2.15; box(la + q[0], lb, Z, Z + 0.62, 0.38, 0.38, WOOD); box(la + q[0], lb, Z + 0.62, Z + 0.72, 0.5, 0.5, RED); });
      block(la, 0, 5.4, 3.0);
      [[-1.8, 1.7], [0.4, 1.7], [2.2, 1.7], [-1.8, -1.7], [0.4, -1.7], [2.2, -1.7], [3.4, 0], [-3.6, 0]].forEach(function (q) { SPOTS.push([la + q[0], q[1], 'roulette', '月のルーレット']); });
    })();
    // --- 新しい4台(2026-12-06 ノブさん「カジノっぽく、ゲームセンターも交えて、ゲーム以外でもいい。タロットが主役のものも」) ---
    //   奥の左 = 月影バカラの卓 ・ 奥の右 = 星詠みのアルカナ(タロット)の卓 ・ 入口の左 = 月読みの館の小屋 ・ 入口の右 = 潮騒ダービーの大画面
    //   2026-12-06 夜 みがき直し: 箱だけだった形を 半月の卓・丸い卓と布・テントの屋根・金の額の大画面に。
    //   丸い形は 卓ごとに 1つの網に まとめて(描く回数を ふやさない)、色に かんたんな陰を 焼きこむ。人形(ディーラー・占い師・からくり)は 少し動く。
    function signTex(title, sub, bg, fg) {
      return ctex(512, 160, function (g, w, h) {
        g.fillStyle = bg; g.fillRect(0, 0, w, h); g.strokeStyle = '#e3c27a'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10);
        g.textAlign = 'center'; g.fillStyle = '#e3c27a'; g.font = '24px Didot, "Times New Roman", serif'; g.fillText(sub, w / 2, 42);
        g.shadowColor = fg; g.shadowBlur = 14; g.fillStyle = '#fff6dc'; g.font = 'bold 56px "Hiragino Mincho ProN", serif'; g.fillText(title, w / 2, 118); g.shadowBlur = 0;
      });
    }
    function ballAt(la, lb, zz, r, col) { var p = at(la, lb), m = new THREE.MeshBasicMaterial({ color: col, fog: false }); m.toneMapped = false; var s = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), m); s.position.set(p[0], zz, -p[1]); group.add(s); return s; }
    // 卓ごとの 組み立て台: ローカルの +X が 遊ぶ人のほう、+Y が 上
    function rig(la, lb, fla, flb) { var g = new THREE.Group(), p = at(la, lb), f = at(fla, flb), dx = f[0] - p[0], dz = -(f[1] - p[1]); g.position.set(p[0], Z, -p[1]); g.rotation.y = Math.atan2(-dz, dx); group.add(g); g.updateMatrixWorld(true); return g; }
    var SHADE = new THREE.MeshBasicMaterial({ vertexColors: true, fog: false }); SHADE.toneMapped = false;
    var LD = new THREE.Vector3(0.45, 0.8, 0.4).normalize(), tM = new THREE.Matrix4(), tQ = new THREE.Quaternion(), tE = new THREE.Euler(), tV = new THREE.Vector3(), tS = new THREE.Vector3();
    function Kit(lum) { this.p = []; this.c = []; this.lum = lum || 1; }
    //   g: 形 / col: '#色' / pos [x,y,z] / rot [x,y,z] / sc [x,y,z] / glow: 陰をつけない(光る物)
    Kit.prototype.add = function (g, col, pos, rot, sc, glow) {
      var gg = g.index ? g.toNonIndexed() : g.clone(); tE.set(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0); tQ.setFromEuler(tE);
      tM.compose(tV.set(pos[0], pos[1], pos[2]), tQ, tS.set(sc ? sc[0] : 1, sc ? sc[1] : 1, sc ? sc[2] : 1)); gg.applyMatrix4(tM);
      var P = gg.attributes.position.array, N = gg.attributes.normal.array, c = new THREE.Color(col), k0 = this.lum;
      for (var i = 0; i < P.length; i += 3) {
        this.p.push(P[i], P[i + 1], P[i + 2]);
        var k = glow ? 1.15 : k0 * (0.58 + 0.36 * Math.max(0, N[i] * LD.x + N[i + 1] * LD.y + N[i + 2] * LD.z) + 0.1 * Math.max(0, N[i + 1]));
        this.c.push(Math.min(1, c.r * k), Math.min(1, c.g * k), Math.min(1, c.b * k));
      }
      gg.dispose(); return this;
    };
    Kit.prototype.box = function (w, h, d, col, pos, rot) { return this.add(new THREE.BoxGeometry(w, h, d), col, pos, rot); };
    Kit.prototype.done = function (parent) { var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3)); bg.computeBoundingSphere(); var m = new THREE.Mesh(bg, SHADE); parent.add(m); return m; };
    function lumAt(la, lb) { var p = at(la, lb); return Math.max(0.78, Math.min(1.1, 0.5 + A.lightAt(p[0], p[1], Z + 1.2) * 0.55)); }
    var G_ = { cyl: function (r0, r1, h, n, open, t0, tl) { return new THREE.CylinderGeometry(r0, r1, h, n || 16, 1, !!open, t0 || 0, tl || TAU); }, sph: function (r, a, b) { return new THREE.SphereGeometry(r, a || 12, b || 8); }, cone: function (r, h, n) { return new THREE.ConeGeometry(r, h, n || 12); }, tor: function (R, r, n, arc) { return new THREE.TorusGeometry(R, r, 6, n || 24, arc || TAU); } };
    // 人形(ディーラー・占い師・からくり): ローカルで作って 1つの網に。o: { robe, trim, skin, hat, hood }
    function doll(k, x, z, o) {
      k.add(G_.cyl(0.13, 0.36, 1.05, 14), o.robe, [x, 0.52, z]);                                 // ローブ
      k.add(G_.tor(0.3, 0.025, 20), o.trim, [x, 0.12, z], [Math.PI / 2, 0, 0]);                  // すその 金
      k.add(G_.cyl(0.07, 0.05, 0.42, 8), o.robe, [x + 0.18, 0.92, z - 0.17], [0.3, 0, -0.9]); k.add(G_.cyl(0.07, 0.05, 0.42, 8), o.robe, [x + 0.18, 0.92, z + 0.17], [-0.3, 0, -0.9]);   // うで
      k.add(G_.sph(0.055, 8, 6), o.skin, [x + 0.36, 0.8, z - 0.24]); k.add(G_.sph(0.055, 8, 6), o.skin, [x + 0.36, 0.8, z + 0.24]);   // 手
      k.add(G_.cyl(0.16, 0.13, 0.08, 14), o.trim, [x, 1.06, z]);                                  // えり
      k.add(G_.sph(0.19, 14, 10), o.skin, [x, 1.28, z]);                                          // 頭
      k.add(G_.sph(0.028, 6, 4), '#1a1430', [x + 0.17, 1.31, z - 0.065], null, null, true); k.add(G_.sph(0.028, 6, 4), '#1a1430', [x + 0.17, 1.31, z + 0.065], null, null, true);   // 目
      k.add(G_.sph(0.035, 6, 4), '#ff9ab0', [x + 0.155, 1.235, z - 0.11], null, [0.4, 0.6, 1], true); k.add(G_.sph(0.035, 6, 4), '#ff9ab0', [x + 0.155, 1.235, z + 0.11], null, [0.4, 0.6, 1], true);   // ほお
      if (o.hood) { k.add(G_.sph(0.25, 14, 10, 0), o.hood, [x - 0.05, 1.32, z], null, [1, 1.08, 1.05]); k.add(G_.cone(0.16, 0.42, 12), o.hood, [x - 0.1, 1.62, z], [0, 0, 0.35]); }
      if (o.hat) { k.add(G_.cyl(0.3, 0.3, 0.025, 20), o.hat, [x, 1.43, z]); k.add(G_.cone(0.17, 0.5, 14), o.hat, [x - 0.04, 1.69, z], [0, 0, 0.18]); k.add(G_.tor(0.06, 0.018, 12, Math.PI * 1.3), '#ffd24a', [x + 0.1, 1.72, z], [0, Math.PI / 2, 0.6], null, true); }
      if (o.mask) k.add(G_.cyl(0.2, 0.2, 0.03, 16, false), o.mask, [x + 0.15, 1.3, z], [0, 0, Math.PI / 2], [1, 1, 0.9]);
    }
    var NEW = { dolls: [] };
    // 奥の左: 月影バカラ(半月の卓・月の精のディーラー・つり下げの明かり)
    (function () {
      var la = 7.9, lb = -6.6, R = 1.3, rg = rig(la, lb, la - 4, lb), k = new Kit(lumAt(la, lb)), x0 = -0.35;
      k.add(G_.cyl(R * 0.9, R * 0.78, 0.72, 22, false, 0, Math.PI), '#4a2c1a', [x0, 0.36, 0]);          // 卓の胴(半月)
      k.box(0.1, 0.72, R * 1.8, '#3a2214', [x0, 0.36, 0]);                                              // 胴の まっすぐな面
      k.add(G_.cyl(R, R, 0.06, 26, false, 0, Math.PI), '#6a4024', [x0, 0.75, 0]);                       // 天板の木
      k.add(G_.tor(R, 0.075, 26, Math.PI), '#5a1622', [x0, 0.8, 0], [-Math.PI / 2, 0, -Math.PI / 2]);  // 赤い革の ふち
      k.add(G_.tor(R + 0.075, 0.018, 26, Math.PI), '#e8c878', [x0, 0.79, 0], [-Math.PI / 2, 0, -Math.PI / 2], null, true);   // 金の ふち
      k.box(0.16, 0.08, R * 2.06, '#5a1622', [x0, 0.8, 0]);                                              // ディーラーがわの ふち
      // チップの山(ディーラーの前の 箱と、席の前)
      k.box(0.34, 0.05, 0.9, '#2a1a10', [x0 + 0.2, 0.8, 0]);
      var CH = ['#e8483a', '#2a58a2', '#f3ecda', '#2e9a5a', '#e8c060'];
      for (var i = 0; i < 10; i++) { var hh = 0.03 + (i * 7 % 4) * 0.018; k.add(G_.cyl(0.04, 0.04, hh, 10), CH[i % 5], [x0 + 0.13 + (i % 2) * 0.12, 0.83 + hh / 2, -0.36 + Math.floor(i / 2) * 0.18]); }
      [-0.55, 0.55].forEach(function (a) { var cx = x0 + Math.cos(a) * 1.0, cz = Math.sin(a) * 1.0; for (var j = 0; j < 3; j++) k.add(G_.cyl(0.04, 0.04, 0.05 + j * 0.02, 10), CH[(j + (a > 0 ? 2 : 0)) % 5], [cx + (j % 2) * 0.09, 0.81 + (0.05 + j * 0.02) / 2, cz + j * 0.07 - 0.07]); });
      k.box(0.3, 0.12, 0.16, '#1e3a6a', [x0 + 0.22, 0.86, 0.66], [0, 0.4, 0.18]);                       // カードの くつ(箱)
      // 席(背もたれの 丸いす 2つ)
      [-0.62, 0.62].forEach(function (a) { var sx = x0 + Math.cos(a) * 1.95, sz = Math.sin(a) * 1.95;
        k.add(G_.cyl(0.06, 0.16, 0.6, 10), '#c9a04a', [sx, 0.3, sz]); k.add(G_.cyl(0.24, 0.22, 0.12, 16), '#7a1626', [sx, 0.66, sz]); k.add(G_.tor(0.235, 0.02, 16), '#e8c878', [sx, 0.66, sz], [Math.PI / 2, 0, 0], null, true);
        k.box(0.05, 0.3, 0.3, '#7a1626', [sx + Math.cos(a) * 0.2, 0.86, sz + Math.sin(a) * 0.2], [0, -a, 0]); });
      // つり下げの明かり
      k.add(G_.cyl(0.012, 0.012, H - 3.2, 6), '#7c5e2a', [x0, (H + 3.2) / 2, 0]); k.add(G_.cone(0.42, 0.3, 16), '#c9a04a', [x0, 3.1, 0]);      // 看板に かからない 高さ
      k.add(G_.sph(0.12, 10, 8), '#fff2c0', [x0, 2.95, 0], null, null, true);
      k.done(rg);
      // 卓の布(半月。カードと かけ場所を 描く)
      var felt = ctex(256, 512, function (g, w, h) {
        g.clearRect(0, 0, w, h); var cy = h / 2, r = w - 6;
        g.beginPath(); g.moveTo(0, cy - r); g.arc(0, cy, r, -Math.PI / 2, Math.PI / 2); g.closePath(); var gr = g.createRadialGradient(0, cy, 20, 0, cy, r); gr.addColorStop(0, '#1d4f74'); gr.addColorStop(1, '#0f2c48'); g.fillStyle = gr; g.fill();
        g.strokeStyle = '#e3c27a'; g.lineWidth = 3; [0.42, 0.66, 0.9].forEach(function (q) { g.beginPath(); g.arc(0, cy, r * q, -Math.PI / 2 + 0.12, Math.PI / 2 - 0.12); g.stroke(); });
        [[-0.75, '影', '#9fb4ff'], [0, 'ひきわけ', '#f3d98a'], [0.75, '光', '#fff2c0']].forEach(function (q) {     // かけ場所(遊ぶ人から 読める向き)
          var a = q[0], x = Math.cos(a) * r * 0.78, y = cy + Math.sin(a) * r * 0.78; g.save(); g.translate(x, y); g.rotate(a - Math.PI / 2); g.fillStyle = q[2]; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold ' + (q[1].length > 2 ? 26 : 38) + 'px "Hiragino Mincho ProN", serif'; g.fillText(q[1], 0, 0); g.restore(); });
        function card(x, y, a, red, back) { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = back ? '#3a2470' : '#f6efe0'; g.fillRect(-15, -21, 30, 42); g.strokeStyle = back ? '#c9a04a' : '#8a7a5a'; g.lineWidth = 2; g.strokeRect(-15, -21, 30, 42); if (!back) { g.fillStyle = red ? '#c0283a' : '#1a1a2a'; g.beginPath(); g.arc(0, 0, 7, 0, TAU); g.fill(); } g.restore(); }
        card(r * 0.5, cy - 70, 0.1, true); card(r * 0.5 + 18, cy - 62, 0.25, false); card(r * 0.5, cy + 66, -0.1, false); card(r * 0.5 + 18, cy + 74, -0.3, true, true);
        g.fillStyle = '#e3c27a'; g.font = '16px Didot, serif'; g.textAlign = 'center'; g.save(); g.translate(r * 0.24, cy); g.rotate(-Math.PI / 2); g.fillText('L U N A', 0, 0); g.restore();
      });
      var fm = new THREE.Mesh(new THREE.PlaneGeometry(R, R * 2), new THREE.MeshBasicMaterial({ map: felt, transparent: true, alphaTest: 0.3, fog: false })); fm.material.toneMapped = false; fm.material.color.setRGB(0.85, 0.85, 0.85);
      fm.rotation.x = -Math.PI / 2; fm.position.set(x0 + R / 2 - 0.02, 0.785, 0); rg.add(fm);
      // 月の精の ディーラー(うごく)
      var dk = new Kit(lumAt(la, lb)); doll(dk, 0, 0, { robe: '#26306e', trim: '#e8c878', skin: '#f6efe0', hat: '#3a3a8a' }); var dm = dk.done(rg); dm.position.x = x0 - 0.42; NEW.dolls.push({ m: dm, ph: 0, x: x0 - 0.42, near: at(la - 1.9, lb) });
      plane(la + 1.0, lb, Z + 2.85, 2.6, 0.82, signTex('月影バカラ', 'B A C C A R A T', '#141c48', '#9fc8ff'), la - 4, lb);
      SPOTS.push([la - 1.9, lb, 'shibori', '月影バカラ しぼりの間']); block(la, lb, 2.0, 2.8);
    })();
    // 奥の右: 星詠みのアルカナ(タロット。丸い卓・紫の布・星の天幕・占い師)
    (function () {
      var la = 7.9, lb = 6.6, rg = rig(la, lb, la - 4, lb), k = new Kit(lumAt(la, lb));
      k.add(G_.cyl(0.75, 0.88, 0.66, 28, true), '#4a2a7a', [0, 0.5, 0]);                               // 布の すそ
      k.add(G_.cyl(0.75, 0.75, 0.05, 28), '#5a3490', [0, 0.85, 0]);                                     // 卓の上
      k.add(G_.tor(0.88, 0.03, 30), '#e8c878', [0, 0.17, 0], [Math.PI / 2, 0, 0], null, true);       // 金の ふさ
      k.add(G_.tor(0.76, 0.025, 30), '#e8c878', [0, 0.87, 0], [Math.PI / 2, 0, 0], null, true);
      for (var i = 0; i < 24; i++) { var a = i / 24 * TAU; k.add(G_.cone(0.035, 0.12, 4), '#e8c878', [Math.cos(a) * 0.89, 0.1, Math.sin(a) * 0.89], [Math.PI, 0, 0], null, true); }   // ふさの 先
      for (i = 0; i < 6; i++) { a = 0.9 + i * 0.26; k.box(0.13, 0.008, 0.21, '#3a2470', [Math.cos(a - Math.PI / 2) * 0.46, 0.882, Math.sin(a - Math.PI / 2) * 0.46], [0, -a + Math.PI / 2, 0]); }   // ふせた カード(扇)
      k.box(0.14, 0.009, 0.22, '#f3e6c4', [0.24, 0.886, 0.02], [0, 0.2, 0]);                                // めくった 1枚
      k.add(G_.cyl(0.07, 0.12, 0.08, 14), '#c9a04a', [0, 0.92, 0]); k.add(G_.tor(0.1, 0.02, 14), '#e8c878', [0, 0.97, 0], [Math.PI / 2, 0, 0], null, true);   // 水晶の台
      [[-0.3, -0.45], [-0.3, 0.45]].forEach(function (q) { k.add(G_.cyl(0.05, 0.06, 0.03, 10), '#c9a04a', [q[0], 0.89, q[1]]); k.add(G_.cyl(0.035, 0.035, 0.2, 8), '#f3ecda', [q[0], 0.99, q[1]]); });   // ろうそく
      // 星の天幕(ななめに たれる 布の かさ)と 星の飾り
      k.add(G_.cyl(0.06, 0.95, 0.4, 16, true), '#2a1050', [0, 4.1, 0]); k.add(G_.tor(0.95, 0.03, 24), '#e8c878', [0, 3.9, 0], [Math.PI / 2, 0, 0], null, true);
      k.add(G_.cyl(0.015, 0.015, H - 4.3, 6), '#7c5e2a', [0, (H + 4.3) / 2, 0]);
      for (i = 0; i < 8; i++) { a = i / 8 * TAU + 0.2; var sx = Math.cos(a) * 0.9, sz = Math.sin(a) * 0.9, hl = 0.5 + (i % 3) * 0.25; k.add(G_.cyl(0.004, 0.004, hl, 4), '#c9a04a', [sx, 3.9 - hl / 2, sz]); k.add(new THREE.OctahedronGeometry(0.07), '#ffe9a0', [sx, 3.88 - hl, sz], [0, a, 0], [1, 1.3, 0.4], true); }
      // いす
      k.add(G_.cyl(0.06, 0.16, 0.6, 10), '#c9a04a', [1.42, 0.3, 0]); k.add(G_.cyl(0.24, 0.22, 0.12, 16), '#5a2a8a', [1.42, 0.66, 0]);
      k.done(rg);
      var tk = new Kit(lumAt(la, lb)); doll(tk, 0, 0, { robe: '#3a1a6a', trim: '#e8c878', skin: '#f3e2cc', hood: '#24104a' }); var tm = tk.done(rg); tm.position.x = -1.15; tm.scale.setScalar(0.9); NEW.dolls.push({ m: tm, ph: 2, x: -1.15, near: at(la - 2.0, lb) });
      var cm = new THREE.MeshBasicMaterial({ color: 0xffc860, fog: false }); cm.toneMapped = false; NEW.flames = [];
      [[-0.3, -0.45], [-0.3, 0.45]].forEach(function (q) { var f = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), cm); f.position.set(q[0], 1.13, q[1]); f.scale.set(1, 1.7, 1); rg.add(f); NEW.flames.push(f); });
      var bpw = new THREE.Vector3(0, 1.14, 0).applyMatrix4(rg.matrixWorld);
      var ib = new THREE.Mesh(new THREE.SphereGeometry(0.13, 16, 12), new THREE.MeshBasicMaterial({ color: 0xbfe0ff, fog: false })); ib.material.toneMapped = false; ib.position.copy(bpw); group.add(ib);
      NEW.tball = new THREE.Mesh(new THREE.SphereGeometry(0.17, 16, 12), new THREE.MeshBasicMaterial({ color: 0x7a5ad8, transparent: true, opacity: 0.35, depthWrite: false, fog: false })); NEW.tball.material.toneMapped = false; NEW.tball.position.copy(bpw); group.add(NEW.tball); NEW.tin = ib;
      var bk = ctex(512, 512, function (g, w, h) {
        var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#24104a'); gr.addColorStop(1, '#0a0620'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (var i = 0; i < 70; i++) { g.fillStyle = 'rgba(255,240,200,' + (0.3 + Math.random() * 0.7) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        g.strokeStyle = 'rgba(227,194,122,.5)'; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, 150, 110, 0, TAU); g.stroke(); g.beginPath(); g.arc(w / 2, 150, 86, 0, TAU); g.stroke();
        for (i = 0; i < 12; i++) { var a = i / 12 * TAU; g.save(); g.translate(w / 2 + Math.cos(a) * 98, 150 + Math.sin(a) * 98); g.fillStyle = '#e3c27a'; g.beginPath(); g.arc(0, 0, 5, 0, TAU); g.fill(); g.restore(); }
        g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(w / 2, 150, 46, 0, TAU); g.fill(); g.fillStyle = '#24104a'; g.beginPath(); g.arc(w / 2 + 20, 140, 42, 0, TAU); g.fill();
        for (i = 0; i < 5; i++) { var x = 56 + i * 100, y = 330 + Math.abs(i - 2) * 16; g.save(); g.translate(x, y); g.rotate((i - 2) * 0.12);
          g.fillStyle = '#f3e6c4'; g.fillRect(-36, -60, 72, 120); g.strokeStyle = '#c9a04a'; g.lineWidth = 4; g.strokeRect(-32, -56, 64, 112);
          g.fillStyle = '#3a2470'; g.beginPath(); if (i === 2) { g.arc(0, -6, 20, 0, TAU); } else { for (var k2 = 0; k2 < 5; k2++) { var a2 = -Math.PI / 2 + k2 * TAU / 5, b2 = a2 + TAU / 10; g.lineTo(Math.cos(a2) * 20, -6 + Math.sin(a2) * 20); g.lineTo(Math.cos(b2) * 8, -6 + Math.sin(b2) * 8); } } g.fill(); g.restore(); }
        g.textAlign = 'center'; g.fillStyle = '#e3c27a'; g.font = 'bold 36px "Hiragino Mincho ProN", serif'; g.fillText('星を 詠む', w / 2, 470);
      });
      plane(la + 1.55, lb, Z + 1.75, 2.4, 2.4, bk, la - 4, lb);
      plane(la + 1.57, lb, Z + 3.25, 2.6, 0.82, signTex('星詠みのアルカナ', 'T A R O T', '#2a1050', '#d6a8ff'), la - 4, lb);
      SPOTS.push([la - 2.0, lb, 'tarot', '星詠みのアルカナ(タロット)']); block(la + 0.1, lb, 2.4, 2.4);
    })();
    // 入口の左: 月読みの館(紫の小屋・テントの屋根・まく・からくり人形・水晶玉)
    (function () {
      var la = -6.3, lb = -5.2, PUR = hex('#3a1e5a'), rg = rig(la, lb, la - 6, lb), k = new Kit(lumAt(la, lb));
      box(la, lb - 0.95, Z, Z + 2.6, 1.9, 0.12, PUR); box(la, lb + 0.95, Z, Z + 2.6, 1.9, 0.12, PUR); box(la + 0.95, lb, Z, Z + 2.6, 0.12, 2.0, PUR);
      box(la, lb, Z + 2.6, Z + 2.68, 2.1, 2.2, GOLD); box(la, lb, Z, Z + 0.95, 1.0, 1.4, WOOD); box(la, lb, Z + 0.95, Z + 1.02, 1.1, 1.5, GOLD);
      // テントの屋根(8つの 面を 紫と金の しま)・てっぺんの 月
      var rf = new THREE.ConeGeometry(1.62, 1.15, 8, 1, true).toNonIndexed(), RP = rf.attributes.position.array, nT = RP.length / 9;
      for (var t = 0; t < nT; t++) { var tri = new THREE.BufferGeometry(); tri.setAttribute('position', new THREE.Float32BufferAttribute(Array.prototype.slice.call(RP, t * 9, t * 9 + 9), 3)); tri.computeVertexNormals(); k.add(tri, Math.floor(t / 1) % 2 ? '#e3c27a' : '#4a2470', [0, 3.27, 0], [0, Math.PI / 8, 0]); }
      k.add(G_.tor(1.6, 0.04, 8), '#e8c878', [0, 2.7, 0], [Math.PI / 2, 0, Math.PI / 8], null, true);
      k.add(G_.sph(0.1, 10, 8), '#e8c878', [0, 3.88, 0], null, null, true); k.add(G_.tor(0.17, 0.04, 16, Math.PI * 1.25), '#ffd24a', [0, 4.13, 0], [0, Math.PI / 2, 0.8], null, true);
      // 入口の まく(ひだ)と 金の ひも
      [-1, 1].forEach(function (s) { for (var f = 0; f < 3; f++) k.box(0.07, 2.3, 0.16, f % 2 ? '#5a1a4a' : '#6e2258', [0.98 + (f % 2) * 0.04, 1.35, s * (0.66 + f * 0.11)]); k.box(0.12, 0.06, 0.44, '#e8c878', [1.0, 1.15, s * 0.77]); });
      k.box(0.1, 0.24, 2.0, '#6e2258', [1.0, 2.5, 0]); k.box(0.12, 0.04, 2.02, '#e8c878', [1.0, 2.38, 0]);
      k.add(G_.cyl(0.06, 0.1, 0.1, 12), '#c9a04a', [0, 1.08, 0]); k.add(G_.tor(0.12, 0.022, 14), '#e8c878', [0, 1.13, 0], [Math.PI / 2, 0, 0], null, true);   // 水晶の台
      k.done(rg);
      var kk = new Kit(lumAt(la, lb)); doll(kk, 0, 0, { robe: '#f3ecda', trim: '#c9a04a', skin: '#f6e6cc', hat: '#8a2a5a', mask: '#e8c878' }); var km = kk.done(rg); km.position.set(-0.55, 0, 0.45); km.scale.setScalar(0.92); NEW.dolls.push({ m: km, ph: 4, x: -0.55, z: 0.45, near: at(la - 1.9, lb) });     // 水晶玉の よこから 顔を出す
      ballAt(la, lb, Z + 1.32, 0.2, 0xd8c0ff); NEW.kball = ballAt(la, lb, Z + 1.32, 0.26, 0xb070ff); NEW.kball.material.transparent = true; NEW.kball.material.opacity = 0.3; NEW.kball.material.depthWrite = false;
      plane(la + 0.87, lb, Z + 1.75, 1.8, 1.7, ctex(256, 240, function (g, w, h) {
        var gr = g.createRadialGradient(w / 2, 90, 10, w / 2, 110, 160); gr.addColorStop(0, '#5a2a8a'); gr.addColorStop(1, '#1a0a30'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (var i = 0; i < 40; i++) { g.fillStyle = 'rgba(255,236,190,' + (0.3 + Math.random() * 0.7) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(w / 2, 82, 46, 0, TAU); g.fill(); g.fillStyle = '#3a1a5a'; g.beginPath(); g.arc(w / 2 + 20, 70, 42, 0, TAU); g.fill();
        g.strokeStyle = '#c9a04a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12); g.fillStyle = '#e3c27a'; g.font = 'bold 26px "Hiragino Mincho ProN", serif'; g.textAlign = 'center'; g.fillText('占い ・ 写真 ・ 噴水', w / 2, 200);
      }), la - 6, lb);
      var sg = plane(la - 1.75, lb, Z + 3.0, 2.0, 0.64, signTex('月読みの館', 'O R Á C U L O', '#2a1050', '#ffd6a8'), la - 6, lb);
      [-0.8, 0.8].forEach(function (q) { box(la - 1.75, lb + q, Z + 3.3, Z + H - 0.3, 0.03, 0.03, GOLD2); });     // 看板の つり下げの 棒
      plane(la, lb + 1.03, Z + 1.45, 1.7, 2.2, ctex(256, 330, function (g, w, h) {       // 通路がわの壁: 星の幕と 案内
        var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#3a1a5a'); gr.addColorStop(1, '#1a0a30'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (var i = 0; i < 50; i++) { g.fillStyle = 'rgba(255,236,190,' + (0.3 + Math.random() * 0.7) + ')'; g.fillRect(Math.random() * w, Math.random() * h, 2, 2); }
        g.strokeStyle = '#c9a04a'; g.lineWidth = 5; g.strokeRect(10, 10, w - 20, h - 20);
        g.fillStyle = '#ffd98a'; g.beginPath(); g.arc(w / 2, 80, 34, 0, TAU); g.fill(); g.fillStyle = '#3a1a5a'; g.beginPath(); g.arc(w / 2 + 14, 72, 30, 0, TAU); g.fill();
        g.textAlign = 'center'; g.fillStyle = '#f3e6c4'; g.font = 'bold 30px "Hiragino Mincho ProN", serif'; g.fillText('月読みの館', w / 2, 170);
        g.fillStyle = '#e3c27a'; g.font = '20px "Hiragino Sans", sans-serif'; g.fillText('からくり占い', w / 2, 220); g.fillText('記念写真', w / 2, 252); g.fillText('光の噴水ショー', w / 2, 284);
      }), la, lb + 6);
      NEW.eaves = []; for (var e = 0; e < 16; e++) { var ea = e / 16 * TAU; var ep = new THREE.Vector3(Math.cos(ea) * 1.66, 2.66, Math.sin(ea) * 1.66).applyMatrix4(rg.matrixWorld); NEW.eaves.push([ep.x, ep.y, ep.z]); }
      SPOTS.push([la - 1.9, lb, 'tsukuyomi', '月読みの館(占いと記念写真)']); block(la, lb, 2.1, 2.2);
    })();
    // 入口の右: 潮騒ダービー(金の額の 大画面で レースが 流れる・観客の長いす)
    (function () {
      var la = -6.0, lb = 5.4, rg = rig(la, lb, la - 6, lb), k = new Kit(lumAt(la, lb));
      [-1, 1].forEach(function (q) { box(la + 0.4, lb + q * 1.68, Z, Z + 3.6, 0.2, 0.2, GOLD); box(la + 0.4, lb + q * 1.68, Z + 3.6, Z + 3.8, 0.3, 0.3, GOLD2); });
      box(la + 0.45, lb, Z + 1.2, Z + 3.35, 0.12, 3.36, DEEP);
      // 額(金の ふち)
      k.box(0.08, 0.1, 3.3, '#e8c878', [-0.32, 3.27, 0]); k.box(0.08, 0.1, 3.3, '#e8c878', [-0.32, 1.33, 0]); [-1, 1].forEach(function (q) { k.box(0.08, 2.04, 0.1, '#e8c878', [-0.32, 2.3, q * 1.6]); });
      k.box(0.14, 0.32, 1.5, '#121a40', [-0.42, 3.55, 0]);           // 上の 小さな 札(LIVE)
      // 長いす(背もたれ・赤い座面・金の脚)
      [-0.72, 0.72].forEach(function (q) {
        k.box(0.5, 0.08, 1.15, '#7a1626', [1.2, 0.48, q]); k.box(0.08, 0.44, 1.15, '#4a2c1a', [1.47, 0.74, q]); k.box(0.04, 0.05, 1.15, '#e8c878', [1.47, 0.97, q]);
        [-0.5, 0.5].forEach(function (r) { k.box(0.06, 0.44, 0.06, '#c9a04a', [1.2, 0.22, q + r]); });
      });
      k.done(rg);
      // レースが流れる 画面(近くにいるときだけ 1秒に 8回 かきかえる)
      var dc = document.createElement('canvas'); dc.width = 512; dc.height = 304; var dg = dc.getContext('2d');
      var bgc = document.createElement('canvas'); bgc.width = 512; bgc.height = 304; (function (g, w, h) {
        var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#6ad0ff'); gr.addColorStop(0.36, '#bff0ff'); gr.addColorStop(0.37, '#3aa8d8'); gr.addColorStop(0.86, '#2a90c8'); gr.addColorStop(0.87, '#f2deb0'); gr.addColorStop(1, '#e6c88a'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
        for (var i = 0; i < 6; i++) { g.strokeStyle = 'rgba(255,255,255,.35)'; g.lineWidth = 2; g.setLineDash([10, 8]); g.beginPath(); g.moveTo(0, 118 + i * 25); g.lineTo(w, 118 + i * 25); g.stroke(); } g.setLineDash([]);
        for (i = 0; i < 12; i++) { g.fillStyle = i % 2 ? '#fff' : '#1a1a2a'; g.fillRect(462, 106 + i * 13, 8, 13); }
        g.fillStyle = 'rgba(10,20,60,.86)'; g.fillRect(0, 0, w, 56); g.fillStyle = '#ffe9a8'; g.textAlign = 'center'; g.font = 'bold 34px "Hiragino Mincho ProN", serif'; g.fillText('潮騒ダービー', w / 2, 40);
        g.fillStyle = 'rgba(255,255,255,.6)'; for (i = 0; i < 9; i++) { g.beginPath(); g.ellipse(30 + i * 60, 96, 18, 4, 0, 0, TAU); g.fill(); }
      })(bgc.getContext('2d'), 512, 304);
      var RC = ['#3fae4f', '#ec5466', '#3a8ef0', '#f2b01e', '#5a5f86', '#f07a2a'], RN = ['カメ吉', 'タコすけ', 'キララ', 'タツノン', 'ペン太', 'カニ蔵'];
      var race = { x: [0, 0, 0, 0, 0, 0], v: [0, 0, 0, 0, 0, 0], ph: 'run', t: 0, win: -1, acc: 0 };
      function raceReset() { for (var i = 0; i < 6; i++) { race.x[i] = 0; race.v[i] = 26 + Math.random() * 8; } race.ph = 'run'; race.t = 0; race.win = -1; }
      raceReset();
      var dtex = K.srgb(new THREE.CanvasTexture(dc)); dtex.userData.moyou = false;   // 描きかえる絵(模様係に あずけない)
      function raceDraw(T0) {
        dg.drawImage(bgc, 0, 0);
        for (var i = 0; i < 6; i++) { var x = 24 + race.x[i] * 4.3, y = 118 + i * 25 + 12 + Math.sin(T0 * 8 + i) * 2;
          dg.fillStyle = 'rgba(0,0,0,.18)'; dg.beginPath(); dg.ellipse(x, y + 9, 13, 4, 0, 0, TAU); dg.fill();
          dg.fillStyle = '#fff'; dg.beginPath(); dg.arc(x, y, 12, 0, TAU); dg.fill(); dg.fillStyle = RC[i]; dg.beginPath(); dg.arc(x, y, 10, 0, TAU); dg.fill();
          dg.fillStyle = '#fff'; dg.font = 'bold 14px sans-serif'; dg.textAlign = 'center'; dg.fillText(String(i + 1), x, y + 5);
          if (race.ph === 'run') { dg.fillStyle = 'rgba(255,255,255,.5)'; dg.fillRect(x - 26, y - 1, 10, 2); } }
        var on = Math.floor(T0 * 2) % 2; dg.fillStyle = on ? '#e8483a' : '#a01a20'; dg.fillRect(12, 12, 62, 32); dg.fillStyle = '#fff'; dg.font = 'bold 20px sans-serif'; dg.textAlign = 'center'; dg.fillText('LIVE', 43, 35);
        if (race.ph !== 'run') {
          dg.fillStyle = 'rgba(10,14,40,.78)'; dg.fillRect(70, 110, 372, 120); dg.strokeStyle = '#e3c27a'; dg.lineWidth = 4; dg.strokeRect(74, 114, 364, 112);
          if (race.ph === 'goal') { dg.fillStyle = RC[race.win]; dg.beginPath(); dg.arc(134, 170, 30, 0, TAU); dg.fill(); dg.fillStyle = '#fff'; dg.font = 'bold 34px sans-serif'; dg.fillText(String(race.win + 1), 134, 182); dg.fillStyle = '#ffe9a8'; dg.font = 'bold 40px "Hiragino Mincho ProN", serif'; dg.fillText('1着 ' + RN[race.win], 290, 166); dg.fillStyle = '#c8f4ff'; dg.font = 'bold 22px "Hiragino Sans", sans-serif'; dg.fillText('おめでとう!', 290, 204);
            for (var c = 0; c < 26; c++) { dg.fillStyle = RC[c % 6]; dg.fillRect((c * 97 + race.t * 180) % 512, (c * 53 + race.t * 140) % 304, 6, 9); } }
          else { dg.fillStyle = '#ffe9a8'; dg.font = 'bold 30px "Hiragino Mincho ProN", serif'; dg.fillText('つぎの レース', 256, 162); dg.fillStyle = '#c8f4ff'; dg.font = 'bold 24px "Hiragino Sans", sans-serif'; dg.fillText('まもなく スタート', 256, 200); }
        }
        dtex.needsUpdate = true;
      }
      raceDraw(0);
      NEW.race = { step: function (dt, T0) {
        race.acc += dt; race.t += dt; if (race.acc < 0.125) return; var st = race.acc; race.acc = 0;
        if (race.ph === 'run') { for (var i = 0; i < 6; i++) { race.v[i] += (Math.random() - 0.5) * 18 * st; race.v[i] = Math.max(16, Math.min(40, race.v[i])); race.x[i] += race.v[i] * st * 0.42; if (race.x[i] >= 102 && race.win < 0) { race.win = i; race.ph = 'goal'; race.t = 0; if (NEW.onRace) NEW.onRace(i); } } }
        else if (race.ph === 'goal' && race.t > 4) { race.ph = 'wait'; race.t = 0; }
        else if (race.ph === 'wait' && race.t > 3) raceReset();
        raceDraw(T0);
      }, c: at(la, lb) };
      NEW.dscr = plane(la + 0.36, lb, Z + 2.3, 3.1, 1.84, dtex, la - 6, lb);
      plane(la + 0.33, lb, Z + 3.55, 1.4, 0.3, ctex(256, 56, function (g, w, h) { g.fillStyle = '#121a40'; g.fillRect(0, 0, w, h); g.fillStyle = '#ffd27a'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = 'bold 30px "Hiragino Sans", sans-serif'; g.fillText('レース 実況中', w / 2, h / 2 + 2); }), la - 6, lb);
      NEW.dframe = []; for (var q = 0; q < 22; q++) { var u = -1.55 + q * 3.1 / 21; [3.33, 1.27].forEach(function (yy) { var v = new THREE.Vector3(-0.26, yy, u).applyMatrix4(rg.matrixWorld); NEW.dframe.push([v.x, v.y, v.z]); }); }
      SPOTS.push([la - 2.1, lb, 'derby', '潮騒ダービー(レース)']); block(la - 0.4, lb, 2.2, 3.6);
    })();
    (NEW.eaves || []).forEach(function (q, i) { bulb(q[0], q[1], q[2], 'eaves', i, i % 2 ? '#ffd98a' : '#d8a8ff'); });
    (NEW.dframe || []).forEach(function (q, i) { bulb(q[0], q[1], q[2], 'derby', i >> 1, (i >> 1) % 2 ? '#7ad8ff' : '#fff0c0'); });
    SHINE.push(planeGeo(8.9, -6.6, Z + 2.85, 2.6, 0.82, 3.9, -6.6, 0.02), planeGeo(9.47, 6.6, Z + 3.25, 2.6, 0.82, 3.9, 6.6, 0.02), planeGeo(-8.05, -5.2, Z + 3.0, 2.0, 0.64, -12.3, -5.2, 0.02));
    // --- メダルの窓口(入口の右)・交換所(入口の左)・きまりの板 ---
    function counter(la, lb, s, title, sub, kind) {
      box(la, lb, Z, Z + 1.05, 3.6, 1.0, WOOD); box(la, lb, Z + 1.05, Z + 1.15, 3.8, 1.2, GOLD);
      box(la, lb + s * 1.3, Z, Z + 3.4, 3.8, 0.4, NAVY); box(la, lb + s * 1.3, Z + 3.4, Z + 3.6, 4.0, 0.5, GOLD);
      for (var i = 0; i < 9; i++) box(la - 1.6 + i * 0.4, lb + s * 0.3, Z + 1.15, Z + 2.5, 0.04, 0.04, GOLD2);
      box(la, lb + s * 0.3, Z + 2.5, Z + 2.6, 3.6, 0.1, GOLD);
      var t = ctex(512, 150, function (g, w, h) { g.fillStyle = '#121a40'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e3c27a'; g.lineWidth = 6; g.strokeRect(5, 5, w - 10, h - 10); g.textAlign = 'center'; g.fillStyle = '#e3c27a'; g.font = '24px Didot, "Times New Roman", serif'; g.fillText(sub, w / 2, 44); g.fillStyle = '#fff6dc'; g.font = 'bold 58px "Hiragino Mincho ProN", serif'; g.fillText(title, w / 2, 112); });
      plane(la, lb + s * 1.08, Z + 2.95, 3.0, 0.88, t, la, lb - s * 6); SHINE.push(planeGeo(la, lb + s * 1.08, Z + 2.95, 3.0, 0.88, la, lb - s * 6, 0.02));
      SPOTS.push([la, lb - s * 1.25, kind, title]); block(la, lb + s * 0.4, 3.8, 1.9);
    }
    counter(-10.4, 8.4, 1, 'メダルの窓口', 'C A M B I O', 'window');
    counter(-10.4, -8.4, -1, '交換所', 'P R E M I O S', 'shop');
    // 交換所の 飾り棚(交換した 記念品が並ぶ)
    var CASE = { la: -6.6, lb: -10.2 };
    box(CASE.la, CASE.lb, Z, Z + 0.9, 2.6, 0.8, WOOD); box(CASE.la, CASE.lb, Z + 2.3, Z + 2.45, 2.7, 0.9, GOLD);
    [-1, 1].forEach(function (q) { box(CASE.la + q * 1.28, CASE.lb, Z + 0.9, Z + 2.3, 0.08, 0.84, GOLD); });
    var caseGlass = new THREE.Mesh(new THREE.BoxGeometry(2.5, 1.38, 0.76), new THREE.MeshBasicMaterial({ color: 0xbfe0ff, transparent: true, opacity: 0.12, depthWrite: false, fog: false }));
    var cp = at(CASE.la, CASE.lb); caseGlass.position.set(cp[0], Z + 1.6, -cp[1]); caseGlass.rotation.y = ROT; group.add(caseGlass);
    block(CASE.la, CASE.lb, 2.8, 1.0);
    var rule = ctex(512, 360, function (g, w, h) {
      g.fillStyle = '#efe4c8'; g.fillRect(0, 0, w, h); g.strokeStyle = '#7c5e2a'; g.lineWidth = 8; g.strokeRect(6, 6, w - 12, h - 12);
      g.fillStyle = '#3a2a18'; g.textAlign = 'center'; g.font = 'bold 34px "Hiragino Mincho ProN", serif'; g.fillText('大広間の きまり', w / 2, 56);
      g.textAlign = 'left'; g.font = '24px "Hiragino Sans", sans-serif';
      ['・メダルは この島の中だけの 遊びのメダル', '・本物のお金は 使えません', '・お金や品物には かえられません', '・人に わたすことは できません', '・13歳以上むけ。30分ごとに ひと休みを'].forEach(function (t, i) { g.fillText(t, 34, 112 + i * 48); });
    });
    plane(-12.85, 4.6, Z + 2.0, 2.2, 1.55, rule, 0, 4.6);
    // --- シャンデリア(水晶) ---
    var CHB = [], gemL = [];
    (CAS.chand || []).forEach(function (q, ci) {
      var p = at(q[0], q[1]), zc = Z + H - 2.6, rings = [[1.5, 0], [1.0, 0.55], [0.55, 1.05]];
      var ringMat = new THREE.MeshBasicMaterial({ color: 0xb8903e, fog: false }); ringMat.toneMapped = false;
      rings.forEach(function (rg) { var tr = new THREE.Mesh(new THREE.TorusGeometry(rg[0], 0.05, 6, 40), ringMat); tr.rotation.x = Math.PI / 2; tr.position.set(p[0], zc + rg[1], -p[1]); group.add(tr);
        var n = Math.round(rg[0] * 14); for (var i = 0; i < n; i++) { var a = i * TAU / n; gemL.push([p[0] + Math.cos(a) * rg[0], p[1] + Math.sin(a) * rg[0], zc + rg[1] - 0.42, 0.09, 0.36, Math.PI, a, 0.85, 0.92, 1.0]); CHB.push([p[0] + Math.cos(a) * rg[0], zc + rg[1] + 0.08, -(p[1] + Math.sin(a) * rg[0])]); } });
      var rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 2.0, 6), ringMat); rod.position.set(p[0], zc + 1.9, -p[1]); group.add(rod);
      gemL.push([p[0], p[1], zc - 1.0, 0.22, 0.9, Math.PI, 0, 0.9, 0.95, 1.0]);
    });
    if (A.gems && gemL.length) A.gems(gemL, A.prismGeo, true);
    var bulbIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.07, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffe2a0, fog: false }), CHB.length);
    bulbIM.material.toneMapped = false; var m4 = new THREE.Matrix4(); CHB.forEach(function (c, i) { m4.makeTranslation(c[0], c[1], c[2]); bulbIM.setMatrixAt(i, m4); }); group.add(bulbIM);
    // 壁の燭台の炎
    var scIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.09, 8, 6), new THREE.MeshBasicMaterial({ color: 0xffc870, fog: false }), (CAS.sconce || []).length);
    scIM.material.toneMapped = false; (CAS.sconce || []).forEach(function (c, i) { m4.makeTranslation(c[0], c[2] + 0.12, -c[1]); scIM.setMatrixAt(i, m4); }); group.add(scIM);
    A.toMesh(D, A.MAT_DECO, { gain: 1.0 });
    // ================= 大広間の にぎわい(2026-12-06 夜 ノブさん「演出が多い・光が強い・ワクワク」) =================
    //   ・電球(プッシャー・スロット・月読みの屋根・ダービーの額)を 1つの網で まとめて、追いかけっこで 光らせる
    //   ・お客さん(座っている人)が 何人か いて、ときどき スロットが当たる(電球が金に光り メダルが はねる。あなたの台とは 関係なし)
    //   ・あなたが 大きく当てて 台を とじると、大広間ぜんたいが わく(シャンデリア・床の光・メダルの雨)
    //   ・看板に 光が すっと 走る / ダービーの画面で レースが 流れる / 人形が こちらを 向いて おじぎ
    var LIFE = (function () {
      // --- 電球 ---
      var bm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); bm.toneMapped = false;
      var BI = new THREE.InstancedMesh(new THREE.SphereGeometry(0.06, 6, 4), bm, BULBS.length), m4b = new THREE.Matrix4(), cc = new THREE.Color();
      BULBS.forEach(function (q, i) { m4b.makeTranslation(q.p[0], q.p[1], q.p[2]); BI.setMatrixAt(i, m4b); BI.setColorAt(i, q.c); });
      BI.instanceMatrix.needsUpdate = true; BI.frustumCulled = false; group.add(BI);
      var chC = CHB.map(function () { return 0.85 + Math.random() * 0.15; });
      // --- 床の光(シャンデリアの下・プッシャーの前) ---
      var poolTex = ctex(128, 128, function (g, w, h) { var gr = g.createRadialGradient(w / 2, h / 2, 2, w / 2, h / 2, w / 2); gr.addColorStop(0, 'rgba(255,220,150,1)'); gr.addColorStop(0.45, 'rgba(255,190,110,.45)'); gr.addColorStop(1, 'rgba(255,170,90,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      var poolM = new THREE.MeshBasicMaterial({ map: poolTex, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); poolM.toneMapped = false;
      var pq = (CAS.chand || []).map(function (q) { return [q[0], q[1], 7.5]; }).concat([[8.2, 0, 6]]), ppos = [], puv = [], pidx = [];
      pq.forEach(function (q, n) { var c = at(q[0], q[1]), r = q[2] / 2; [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (d) { ppos.push(c[0] + d[0] * r, Z + 0.03, -(c[1] + d[1] * r)); puv.push((d[0] + 1) / 2, (d[1] + 1) / 2); }); pidx.push(n * 4, n * 4 + 2, n * 4 + 1, n * 4, n * 4 + 3, n * 4 + 2); });
      var pg = new THREE.BufferGeometry(); pg.setAttribute('position', new THREE.Float32BufferAttribute(ppos, 3)); pg.setAttribute('uv', new THREE.Float32BufferAttribute(puv, 2)); pg.setIndex(pidx); pg.computeBoundingSphere();
      var POOL = new THREE.Mesh(pg, poolM); POOL.renderOrder = 3; group.add(POOL);
      // --- 看板に 光が 走る(1つの網) ---
      var shTex = ctex(512, 32, function (g, w, h) { var gr = g.createLinearGradient(220, 0, 300, 0); gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,250,225,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
      shTex.wrapS = THREE.RepeatWrapping; var shM = new THREE.MeshBasicMaterial({ map: shTex, transparent: true, opacity: 0.5, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); shM.toneMapped = false;
      var SH = new THREE.Mesh(mergePlanes(SHINE), shM); SH.renderOrder = 8; group.add(SH);
      // --- メダルの粒(はねる・雨) ---
      var NP = 260, cp = new Float32Array(NP * 3), cv = new Float32Array(NP * 3), cl = new Float32Array(NP); for (var i = 0; i < NP; i++) cp[i * 3 + 1] = -9999;
      var coinTex = ctex(32, 32, function (g) { var gr = g.createRadialGradient(13, 12, 2, 16, 16, 15); gr.addColorStop(0, '#fff6c8'); gr.addColorStop(0.6, '#e8b840'); gr.addColorStop(1, '#8a5a14'); g.fillStyle = gr; g.beginPath(); g.arc(16, 16, 14, 0, TAU); g.fill(); g.strokeStyle = '#fff0b0'; g.lineWidth = 2; g.beginPath(); g.arc(16, 16, 9, 0, TAU); g.stroke(); });
      var cgeo = new THREE.BufferGeometry(); cgeo.setAttribute('position', new THREE.BufferAttribute(cp, 3));
      var cmat = new THREE.PointsMaterial({ map: coinTex, size: 0.2, transparent: true, alphaTest: 0.35, depthWrite: false, fog: false }); cmat.toneMapped = false;
      var COIN = new THREE.Points(cgeo, cmat); COIN.frustumCulled = false; COIN.visible = false; group.add(COIN);
      var live = 0, ci = 0;
      function burst(x, y, z, n, up, spread, rain) { for (var k = 0; k < n; k++) { var j = ci; ci = (ci + 1) % NP; cp[j * 3] = x + (Math.random() - 0.5) * (rain ? spread : 0.2); cp[j * 3 + 1] = y + (rain ? Math.random() * 1.5 : 0); cp[j * 3 + 2] = z + (Math.random() - 0.5) * (rain ? spread : 0.2); var a = Math.random() * TAU, s = rain ? 0.3 : spread * (0.4 + Math.random() * 0.6); cv[j * 3] = Math.cos(a) * s; cv[j * 3 + 1] = rain ? -1.5 - Math.random() : up * (0.7 + Math.random() * 0.5); cv[j * 3 + 2] = Math.sin(a) * s; cl[j] = rain ? 2.6 + Math.random() : 1.4 + Math.random() * 0.5; } live = 3.6; COIN.visible = true; }
      function coinStep(dt) {
        if (!COIN.visible) return; live -= dt; if (live <= 0) { COIN.visible = false; for (var k = 0; k < NP; k++) cp[k * 3 + 1] = -9999; cgeo.attributes.position.needsUpdate = true; return; }
        for (var k = 0; k < NP; k++) { if (cl[k] <= 0) continue; cl[k] -= dt; if (cl[k] <= 0) { cp[k * 3 + 1] = -9999; continue; } cv[k * 3 + 1] -= 9.8 * dt; cp[k * 3] += cv[k * 3] * dt; cp[k * 3 + 1] += cv[k * 3 + 1] * dt; cp[k * 3 + 2] += cv[k * 3 + 2] * dt; if (cp[k * 3 + 1] < Z + 0.05) { cp[k * 3 + 1] = Z + 0.05; cv[k * 3 + 1] *= -0.35; cv[k * 3] *= 0.6; cv[k * 3 + 2] *= 0.6; } }
        cgeo.attributes.position.needsUpdate = true;
      }
      // --- お客さん(座っている人) ---
      var GU = [   // [la, lb, 見る la, lb, 座面の高さ, スロットの番号(-1 = ちがう)]
        [-4.6, -8.7, -4.6, -12, 0.72, 0], [0.2, -8.7, 0.2, -12, 0.72, 2], [-2.2, 8.7, -2.2, 12, 0.72, 6], [2.6, 8.7, 2.6, 12, 0.72, 8], [5.0, 8.7, 5.0, 12, 0.72, 9],
        [RL.la - 1.8, 2.15, RL.la - 1.8, 0, 0.72, -1], [RL.la + 1.8, -2.15, RL.la + 1.8, 0, 0.72, -1], [-7.2, 6.0, -3, 6.0, 0.52, -2], [-7.2, 4.6, -3, 4.6, 0.52, -2]];
      var SK = ['#f3d6b8', '#e2b48c', '#c08a60', '#f6e2cc', '#d8a478'], CL = ['#2a58a2', '#7a1626', '#2e7a5a', '#5a3a8a', '#c98a2a', '#3a3a4a', '#a83a6a', '#1e5a7a', '#6a4a2a'], HR = ['#2a1a10', '#5a3418', '#1a1a20', '#8a6a3a', '#c8c0b0'];
      var bodyG = new THREE.CylinderGeometry(0.15, 0.21, 0.56, 10); bodyG.translate(0, 0.3, 0);
      var gm = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false }); gm.toneMapped = false;
      var GB = new THREE.InstancedMesh(bodyG, gm, GU.length), GH = new THREE.InstancedMesh(new THREE.SphereGeometry(0.14, 12, 8), gm, GU.length), GR = new THREE.InstancedMesh(new THREE.SphereGeometry(0.15, 12, 8), gm, GU.length);
      [GB, GH, GR].forEach(function (m) { m.frustumCulled = false; group.add(m); });
      var guests = GU.map(function (q, n) {
        var p = at(q[0], q[1]), f = at(q[2], q[3]), L = Math.max(0.5, Math.min(1.0, 0.35 + A.lightAt(p[0], p[1], Z + 1.2) * 0.6));
        GB.setColorAt(n, cc.set(CL[n % CL.length]).multiplyScalar(L)); GH.setColorAt(n, cc.set(SK[n % SK.length]).multiplyScalar(L)); GR.setColorAt(n, cc.set(HR[n % HR.length]).multiplyScalar(L));
        return { x: p[0], y: p[1], yaw: Math.atan2(f[0] - p[0], -(f[1] - p[1])), z: Z + q[4], slot: q[5], ph: n * 1.7, jump: 0, hide: false };
      });
      var gq = new THREE.Quaternion(), gp = new THREE.Vector3(), gs = new THREE.Vector3(), gy = new THREE.Vector3(0, 1, 0), go = new THREE.Vector3();
      function guestUpd(t, pl) {
        guests.forEach(function (g, n) {
          g.hide = Math.hypot(pl.x - g.x, pl.y - g.y) < 1.3;     // あなたが 近くに来たら 席を ゆずる
          var hop = g.jump > 0 ? Math.abs(Math.sin(g.jump * 9)) * 0.22 : 0, sway = Math.sin(t * 1.3 + g.ph) * 0.04 + (g.jump > 0 ? Math.sin(g.jump * 14) * 0.2 : 0);
          var s = g.hide ? 0.0001 : 1, y0 = g.z + hop + Math.sin(t * 2 + g.ph) * 0.008;
          gq.setFromAxisAngle(gy, g.yaw + sway); gs.set(s, s, s);
          gp.set(g.x, y0, -g.y); m4b.compose(gp, gq, gs); GB.setMatrixAt(n, m4b);
          gp.set(g.x, y0 + 0.74, -g.y); m4b.compose(gp, gq, gs); GH.setMatrixAt(n, m4b);
          go.set(0, 0.79, -0.035).applyQuaternion(gq); gp.set(g.x + go.x, y0 + go.y, -g.y + go.z); gs.set(s, s * 0.82, s); m4b.compose(gp, gq, gs); GR.setMatrixAt(n, m4b);
        });
        GB.instanceMatrix.needsUpdate = GH.instanceMatrix.needsUpdate = GR.instanceMatrix.needsUpdate = true;
      }
      guestUpd(0, { x: 1e9, y: 1e9 }); [GB, GH, GR].forEach(function (m) { m.computeBoundingSphere(); m.userData.hosoNo = true; });     // 島の「遠くの小さな物を隠す」が 動く前の場所で 決めてしまわないように
      // --- 当たりの さわぎ ---
      var WIN = {}, CEL = 0, nextNpc = 6, bulbT = 0, near0 = {};
      function npcWin() {
        var c = guests.filter(function (g) { return g.slot >= 0 && !g.hide; }); if (!c.length) return; var g = c[Math.floor(Math.random() * c.length)];
        WIN['s' + g.slot] = 3.2; g.jump = 1.6; var tp = SLOTPOS[g.slot]; burst(tp[0], tp[1], tp[2], 36, 3.2, 1.0);
        [0, 140, 300, 520].forEach(function (d) { setTimeout(function () { sfx('coin'); }, d); });
      }
      function celebrate(n) {
        CEL = 6.5; guests.forEach(function (g) { g.jump = 2.2; });
        (CAS.chand || []).forEach(function (q) { var c = at(q[0], q[1]); burst(c[0], Z + H - 1.0, -c[1], Math.min(80, 30 + Math.round(n / 20)), 0, 5.0, true); });
        sfx(n >= 1000 ? 'jp' : 'big'); T.toast('🎉 大広間が わいた! ' + fmt(n) + '枚の 当たり');
      }
      NEW.onRace = function () { guests.forEach(function (g) { if (g.slot === -2) g.jump = 1.4; }); if (NEW.raceNear) sfx('win'); };
      var dollV = new THREE.Vector3();
      function step(dt, t, pl) {
        coinStep(dt);
        if (CEL > 0) CEL -= dt; for (var k in WIN) if (WIN[k] > 0) WIN[k] -= dt;
        guests.forEach(function (g) { if (g.jump > 0) g.jump = Math.max(0, g.jump - dt); });
        if (t > nextNpc) { nextNpc = t + 9 + Math.random() * 12; npcWin(); }
        guestUpd(t, pl);
        // 床の光・シャンデリア・看板の光
        poolM.opacity = CEL > 0 ? 0.4 + 0.3 * Math.abs(Math.sin(t * 7)) : 0.24 + 0.04 * Math.sin(t * 0.9);
        shTex.offset.x = -(t * (CEL > 0 ? 0.9 : 0.17)) % 1;
        bulbT += dt; if (bulbT < 1 / 15) { dolls(dt, t, pl); return; } bulbT = 0;
        var ph = Math.floor(t * (CEL > 0 ? 14 : 6));
        BULBS.forEach(function (q, i) {
          var w = WIN[q.g] > 0 || CEL > 0, k;
          if (w) { k = (ph + q.i) % 2 ? 1.6 : 0.35; cc.setRGB(1, 0.86, 0.5).multiplyScalar(k); }
          else { k = ((ph + q.i) % 3 === 0) ? 1.35 : 0.55; cc.copy(q.c).multiplyScalar(k); }
          BI.setColorAt(i, cc);
        });
        BI.instanceColor.needsUpdate = true;
        if (bulbIM) { for (var j = 0; j < CHB.length; j++) { if (Math.random() < 0.08) chC[j] = 0.7 + Math.random() * 0.6; var v = CEL > 0 ? 0.6 + Math.abs(Math.sin(t * 9 + j)) * 1.2 : chC[j]; bulbIM.setColorAt(j, cc.setRGB(v, v, v)); } bulbIM.instanceColor.needsUpdate = true; }
        dolls(dt, t, pl);
      }
      function dolls(dt, t, pl) {
        (NEW.dolls || []).forEach(function (d) {
          var rgp = d.m.parent; dollV.set(pl.x, 0, -pl.y); rgp.worldToLocal(dollV);
          var dist = Math.hypot(pl.x - d.near[0], pl.y - d.near[1]), want = dist < 4 ? Math.max(-0.7, Math.min(0.7, Math.atan2(-(dollV.z - (d.z || 0)), dollV.x - d.x))) : Math.sin(t * 0.4 + d.ph) * 0.3;
          d.m.rotation.y += (want - d.m.rotation.y) * Math.min(1, dt * 3);
          if (dist < 2.6 && !d.was) d.bow = 1; d.was = dist < 2.6;
          if (d.bow > 0) d.bow = Math.max(0, d.bow - dt * 1.1);
          d.m.rotation.z = (d.bow || 0) > 0 ? -Math.sin((1 - d.bow) * Math.PI) * 0.16 : 0;
          d.m.position.y = Math.sin(t * 2 + d.ph) * 0.012;
        });
        if (NEW.flames) NEW.flames.forEach(function (f, i) { var s = 0.85 + Math.sin(t * 11 + i * 2) * 0.12 + Math.sin(t * 23 + i) * 0.06; f.scale.set(s, 1.7 * s, s); });
        var pu = 0.5 + 0.5 * Math.sin(t * 1.6);
        if (NEW.tball) { NEW.tball.material.opacity = 0.25 + pu * 0.25; NEW.tball.scale.setScalar(1 + pu * 0.08); NEW.tin.material.color.setRGB(0.6 + pu * 0.4, 0.75 + pu * 0.25, 1); }
        if (NEW.kball) { var pk = 0.5 + 0.5 * Math.sin(t * 1.3 + 1); NEW.kball.material.opacity = 0.22 + pk * 0.25; NEW.kball.scale.setScalar(1 + pk * 0.1); }
        if (NEW.race) { var dr = Math.hypot(pl.x - NEW.race.c[0], pl.y - NEW.race.c[1]); NEW.raceNear = dr < 7; if (dr < 18) NEW.race.step(dt, t); }
      }
      return { step: step, celebrate: celebrate, npcWin: npcWin, guests: guests };
    })();
    // --- 飾り棚の記念品(交換すると 現れる) ---
    var GIFTS = [
      ['zou', 'メダルの金の像', 800, '金に光る 大広間の記念の像'],
      ['sara', 'アスレホの絵皿', 600, '青いタイル模様の 飾りの お皿'],
      ['fune', '水晶の帆船', 1200, '水晶で できた 小さな帆船'],
      ['orgo', '月のオルゴール', 1600, 'ふたを開けると 月が回る(飾り)'],
      ['dome', '光の滝のスノードーム', 2400, 'ふると メダルの雪が 降る(飾り)'],
      ['mokei', '大広間の模型', 6000, 'メダルの大広間を 小さくした模型']
    ];
    var TITLES = [['minarai', 'メダルの見習い', 300], ['jouren', '大広間の常連', 1500], ['meijin', '光の滝の名人', 5000], ['hoshi', '星をつかむ人', 12000]];
    var LANS = [['c_tsuki', '月光ランタン', 2000, [0.82, 0.9, 1.0]], ['c_kin', '金ぱくランタン', 4000, [1.0, 0.76, 0.32]]];
    if (T.LANC) LANS.forEach(function (L) { T.LANC[L[0]] = [L[1] + '(大広間)', L[3], 0, 'medal']; });
    var giftObjs = {};
    function showGifts() {
      GIFTS.forEach(function (gf, i) {
        if (!CS.own[gf[0]] || giftObjs[gf[0]]) return;
        var la = CASE.la - 1.0 + (i % 3) * 1.0, zz = Z + 0.98 + Math.floor(i / 3) * 0.68, p = at(la, CASE.lb), o;
        var gm = new THREE.MeshBasicMaterial({ color: [0xe8c060, 0x2a58a2, 0xbfe8ff, 0xf3ecda, 0x9fd8ff, 0xd9a35f][i], fog: false }); gm.toneMapped = false;
        if (i === 0) o = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, 0.42, 10), gm);
        else if (i === 1) o = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.03, 20), gm);
        else if (i === 2) o = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.4, 4), gm);
        else if (i === 3) o = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.2, 0.22), gm);
        else if (i === 4) o = new THREE.Mesh(new THREE.SphereGeometry(0.16, 16, 12), gm);
        else o = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.18, 0.36), gm);
        o.position.set(p[0], zz + 0.22, -p[1]); if (i === 1) { o.rotation.x = Math.PI / 2.4; o.position.y += 0.06; } group.add(o); giftObjs[gf[0]] = o;
      });
    }
    showGifts();
    // ================= メダル =================
    function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }
    function medals() { return CS.m; }
    var saveT = 0; function saveSoon() { saveT = 1; }
    function fmt(n) { return String(Math.floor(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    // ================= 音(その端末で。さわったあと) =================
    function tone(f, len, vol, type, slide) {
      var c = T.ac && T.ac(); if (!c) return; var t0 = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + len);
      g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol || 0.08, t0 + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t0 + len); o.connect(g); g.connect(c.destination); o.start(t0); o.stop(t0 + len + 0.05);
    }
    var lastSfx = {};
    function sfx(name) {
      var now = performance.now(); if (lastSfx[name] && now - lastSfx[name] < (name === 'coin' ? 60 : 40)) return; lastSfx[name] = now;
      if (name === 'click' || name === 'bet') tone(880, 0.06, 0.05, 'triangle');
      else if (name === 'coin') tone(1900 + Math.random() * 400, 0.12, 0.04, 'sine');
      else if (name === 'drop') tone(520, 0.08, 0.04, 'triangle', 300);
      else if (name === 'spin') tone(300, 0.35, 0.03, 'sawtooth', 600);
      else if (name === 'stop' || name === 'reel') tone(180, 0.09, 0.07, 'square', 120);
      else if (name === 'tease') tone(400, 0.9, 0.05, 'triangle', 1200);
      else if (name === 'ball') { tone(660, 0.2, 0.06); setTimeout(function () { tone(990, 0.3, 0.05); }, 120); }
      else if (name === 'win') { [784, 988, 1175].forEach(function (f, i) { setTimeout(function () { tone(f, 0.25, 0.06, 'triangle'); }, i * 90); }); }
      else if (name === 'big') { [523, 659, 784, 1047, 1319].forEach(function (f, i) { setTimeout(function () { tone(f, 0.4, 0.07, 'triangle'); }, i * 110); }); }
      else if (name === 'jp') { [523, 659, 784, 1047, 784, 1047, 1319, 1568].forEach(function (f, i) { setTimeout(function () { tone(f, 0.5, 0.08, 'square'); }, i * 140); }); }
      else if (name === 'lose') tone(220, 0.3, 0.04, 'sine', 160);
    }
    // ================= 台の板(画面いっぱい) =================
    var css = document.createElement('style');
    css.textContent = '#casOv{position:fixed;inset:0;z-index:30;display:flex;flex-direction:column;background:#070a18;font-family:"Hiragino Sans",system-ui,sans-serif;color:#f3ecda}' +
      '#casHd{flex:0 0 auto;display:flex;align-items:center;gap:8px;padding:max(8px,env(safe-area-inset-top)) max(10px,env(safe-area-inset-right)) 8px max(10px,env(safe-area-inset-left));background:linear-gradient(#141c44,#0b1024);border-bottom:1px solid rgba(227,194,122,.45)}' +
      '#casHd b{font-family:"Hiragino Mincho ProN",serif;color:#e3c27a;font-size:15px;flex:1;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}' +
      '#casHd span{font-size:13px;white-space:nowrap}#casHd .m{color:#ffe9a8;font-weight:700;font-size:15px}#casHd button{border:1px solid rgba(227,194,122,.6);background:transparent;color:#e3c27a;border-radius:999px;padding:6px 11px;font-size:13px;white-space:nowrap}' +
      '#casRoot{flex:1 1 auto;position:relative;overflow:hidden}#casLoad{position:absolute;inset:0;display:grid;place-items:center;color:#c8c0aa;font-size:14px}' +
      '#casMsg{position:absolute;inset:0;background:rgba(5,7,15,.86);display:grid;place-items:center;padding:16px;z-index:5}#casMsg div{max-width:400px;background:#121a36;border:1px solid rgba(227,194,122,.5);border-radius:16px;padding:18px;text-align:center;line-height:1.8;font-size:14px;color:#c8c0aa}' +
      '#casMsg h3{margin:0 0 6px;color:#e3c27a;font-family:"Hiragino Mincho ProN",serif}#casMsg button{margin:8px 4px 0;border:1px solid rgba(227,194,122,.7);background:rgba(20,28,68,.85);color:#f3d98a;border-radius:999px;padding:10px 16px;font-size:14px;font-weight:700}';
    document.head.appendChild(css);
    var OV = null, GM = null, RAF = 0, KIND = '', playT = 0, nextBreak = 1800, m0 = 0, sessBig = 0;
    var GTITLE = { pusher: 'エテルナの光の滝', slot: '地中海の宝箱', musou: '地底無双', roulette: '月のルーレット', shibori: '月影バカラ', derby: '潮騒ダービー', tsukuyomi: '月読みの館', tarot: '星詠みのアルカナ' };
    function hdUpd() { var m = document.getElementById('casM'), j = document.getElementById('casJ'); if (m) m.textContent = '🪙 ' + fmt(CS.m); if (j) j.textContent = '島の大JP ' + fmt(CS.jp); }
    var ctx = null;
    function makeCtx(root) {
      return {
        THREE: THREE, root: root, kind: KIND,
        medals: medals,
        spend: function (n) { if (CS.m < n) return false; CS.m -= n; CS.bet += n; CS.jp += n * 0.02; hdUpd(); saveSoon(); return true; },
        pay: function (n, why) { n = Math.floor(n); if (n <= 0) return; CS.m += n; CS.win += n; if (n > CS.big) CS.big = n; if (n > sessBig) sessBig = n; hdUpd(); saveSoon(); },
        jp: { get: function () { return CS.jp; }, win: function () { var v = Math.floor(CS.jp); CS.jp = 1000; sessBig = Math.max(sessBig, v); hdUpd(); saveSoon(); return v; } },
        save: function (k, o) { CS.g[k] = o; saveSoon(); },
        load: function (k) { return CS.g[k] ? JSON.parse(JSON.stringify(CS.g[k])) : null; },
        sfx: sfx, vibrate: function (ms) { try { if (navigator.vibrate) navigator.vibrate(ms); } catch (e) {} },
        ac: function () { return T.ac && T.ac(); }, // 台が 自分で 音を 作るとき用(さわったあとだけ 動く)
        toast: function (t) { var s = document.getElementById('casT'); if (s) { s.textContent = t; setTimeout(function () { if (s.textContent === t) s.textContent = ''; }, 2500); } },
        close: function () { closeGame(); }
      };
    }
    function openGame(kind) {
      if (OV) return; KIND = kind; T.ac && T.ac(); T.closePanel();
      OV = document.createElement('div'); OV.id = 'casOv';
      OV.innerHTML = '<div id="casHd"><b>' + GTITLE[kind] + '</b><span id="casT" style="color:#ffd27a"></span><span id="casJ"></span><span class="m" id="casM"></span><button id="casX">✕ とじる</button></div><div id="casRoot"><div id="casLoad">台を じゅんびしています…</div></div>';
      document.body.appendChild(OV); hdUpd();
      document.getElementById('casX').onclick = closeGame;
      window.OBRA_HOLD = true; playT = 0; nextBreak = 1800; m0 = CS.m; sessBig = 0;
      var start = function () {
        if (!OV) return; var F = window.OBRA_casino_games && OBRA_casino_games[kind], root = document.getElementById('casRoot'); root.innerHTML = '';
        if (!F) { root.innerHTML = '<div id="casLoad">台を 読みこめませんでした。電波のよい所で もう一度どうぞ。</div>'; return; }
        ctx = makeCtx(root);
        try { GM = F(ctx); } catch (e) { console.error('台', e); root.innerHTML = '<div id="casLoad">台の じゅんびで まちがいが ありました。</div>'; return; }
        var last = performance.now();
        (function loop(t) { if (!OV) return; RAF = requestAnimationFrame(loop); var dt = Math.min(0.05, (t - last) / 1000); last = t; playT += dt; if (playT > nextBreak) { nextBreak += 1800; breakCard(); } if (GM && GM.tick) GM.tick(dt, t / 1000); if (saveT) { saveT = 0; T.save(); } })(last);
        window.addEventListener('resize', onRes);
      };
      if (window.OBRA_casino_games && OBRA_casino_games[kind]) start();
      else { var s = document.createElement('script'); s.src = 'casino_' + kind + '.js'; s.onload = start; s.onerror = start; document.body.appendChild(s); }
    }
    function onRes() { if (GM && GM.resize) GM.resize(); }
    function breakCard() {
      var r = document.getElementById('casRoot'); if (!r || document.getElementById('casMsg')) return;
      var c = document.createElement('div'); c.id = 'casMsg';
      c.innerHTML = '<div><h3>🌙 ひと休みしませんか</h3><p>この台で ' + Math.round(playT / 60) + '分 遊びました。<br>はじめ ' + fmt(m0) + '枚 → いま ' + fmt(CS.m) + '枚</p><button id="casGo">つづける</button><button id="casEnd">やめて 島を歩く</button></div>';
      r.appendChild(c); document.getElementById('casGo').onclick = function () { r.removeChild(c); }; document.getElementById('casEnd').onclick = closeGame;
    }
    function closeGame() {
      window.removeEventListener('resize', onRes); if (RAF) cancelAnimationFrame(RAF); RAF = 0;
      try { if (GM && GM.destroy) GM.destroy(); } catch (e) { console.error(e); }
      GM = null; if (OV && OV.parentNode) OV.parentNode.removeChild(OV); OV = null; window.OBRA_HOLD = false; T.save(); T.refreshPanel();
      if (sessBig >= 150) { var big = sessBig; sessBig = 0; setTimeout(function () { LIFE.celebrate(big); }, 350); }     // 2026-12-06 大きく当てて もどると 大広間が わく
    }
    // ================= 窓口・交換所・台の前の板 =================
    function windowHtml() {
      var c = T.coins(), g = CS.gift !== today(), rec = CS.m < 30 && Date.now() - (CS.rec || 0) > 10 * 60 * 1000;
      var h = '<h4>🪙 メダルの窓口</h4><p>いまの メダル <b>' + fmt(CS.m) + '</b>枚 ・ 💎 ' + c + '</p><div class="row">' +
        '<button id="cwA"' + (c < 1 ? ' disabled' : '') + '>💎1 → 50枚</button><button id="cwB"' + (c < 5 ? ' disabled' : '') + '>💎5 → 300枚</button>' +
        (g ? '<button id="cwG" class="on">🎁 今日の おくりもの 200枚</button>' : '') + (rec ? '<button id="cwR" class="on">☕ 休けいの おくりもの 60枚</button>' : '') + '</div>' +
        '<p style="font-size:12px;margin-top:6px">メダルは この島の中だけの 遊びのメダルです。本物のお金では 買えません。お金や品物には かえられず、人にも わたせません。' + (g ? '' : ' 今日の おくりものは もらいました。') + (CS.m < 30 && !rec ? ' 休けいの おくりものは 10分ごとに もらえます。' : '') + '</p>';
      return h;
    }
    function bindWindow() {
      function done(n, msg) { CS.m += n; T.save(); T.chime(); T.toast('🪙 ' + msg); T.refreshPanel(); }
      var a = document.getElementById('cwA'), bb = document.getElementById('cwB'), g = document.getElementById('cwG'), r = document.getElementById('cwR');
      if (a) a.onclick = function () { if (!T.spend(1)) return; done(50, 'メダル 50枚に かえました'); };
      if (bb) bb.onclick = function () { if (!T.spend(5)) return; done(300, 'メダル 300枚に かえました'); };
      if (g) g.onclick = function () { CS.gift = today(); done(200, '今日の おくりもの 200枚'); };
      if (r) r.onclick = function () { CS.rec = Date.now(); done(60, '休けいの おくりもの 60枚'); };
    }
    function shopHtml() {
      var h = '<h4>🎁 交換所</h4><p>メダルで、この島の中だけで使える 記念品と交換できます。いまの メダル <b>' + fmt(CS.m) + '</b>枚</p>';
      h += '<p style="margin:6px 0 2px;color:#e3c27a">飾り棚の 記念品</p><div class="row">' + GIFTS.map(function (g) { var own = CS.own[g[0]]; return '<button data-g="' + g[0] + '"' + (own || CS.m < g[2] ? ' disabled' : '') + '>' + g[1] + (own ? ' ✓' : ' 🪙' + fmt(g[2])) + '</button>'; }).join('') + '</div>';
      h += '<p style="margin:6px 0 2px;color:#e3c27a">手のランタン(色)</p><div class="row">' + LANS.map(function (L) { var own = ST.own && ST.own[L[0]]; return '<button data-l="' + L[0] + '"' + (own || CS.m < L[2] ? ' disabled' : '') + '>' + L[1] + (own ? ' ✓(ランタン屋で えらべます)' : ' 🪙' + fmt(L[2])) + '</button>'; }).join('') + '</div>';
      h += '<p style="margin:6px 0 2px;color:#e3c27a">称号' + (CS.title ? '(いま: ' + CS.title + ')' : '') + '</p><div class="row">' + TITLES.map(function (t) { var own = CS.own[t[0]]; return '<button data-t="' + t[0] + '"' + (!own && CS.m < t[2] ? ' disabled' : '') + (CS.title === t[1] ? ' class="on"' : '') + '>' + t[1] + (own ? (CS.title === t[1] ? ' ✓' : '') : ' 🪙' + fmt(t[2])) + '</button>'; }).join('') + '</div>';
      h += '<p style="font-size:12px;margin-top:6px">記念品は この島の中だけのものです。本物の品物や お金には かわりません。いちばん大きな当たり: ' + fmt(CS.big) + '枚</p>';
      return h;
    }
    function bindShop() {
      document.querySelectorAll('button[data-g]').forEach(function (el) { el.onclick = function () { var g = GIFTS.filter(function (q) { return q[0] === el.dataset.g; })[0]; if (!g || CS.own[g[0]] || CS.m < g[2]) return; CS.m -= g[2]; CS.own[g[0]] = 1; T.save(); T.chime(); T.toast('🎁 「' + g[1] + '」を 飾り棚に 飾りました'); showGifts(); T.refreshPanel(); }; });
      document.querySelectorAll('button[data-l]').forEach(function (el) { el.onclick = function () { var L = LANS.filter(function (q) { return q[0] === el.dataset.l; })[0]; if (!L || (ST.own && ST.own[L[0]]) || CS.m < L[2]) return; CS.m -= L[2]; ST.own = ST.own || {}; ST.own[L[0]] = 1; ST.lan = L[0]; T.save(); T.chime(); T.toast('🏮 ランタンを「' + L[1] + '」に しました'); T.refreshPanel(); }; });
      document.querySelectorAll('button[data-t]').forEach(function (el) { el.onclick = function () { var t = TITLES.filter(function (q) { return q[0] === el.dataset.t; })[0]; if (!t) return; if (!CS.own[t[0]]) { if (CS.m < t[2]) return; CS.m -= t[2]; CS.own[t[0]] = 1; } CS.title = t[1]; T.save(); T.chime(); T.toast('🏅 称号「' + t[1] + '」'); T.refreshPanel(); }; });
    }
    var GDESC = {
      pusher: '動く台が メダルを押し出す。手前から落ちたら あなたのもの。光の門を通すと 絵が回り、段階が3つで JP チャンス。1枚ずつ 投げます。',
      slot: '5列の スロット。1回 3枚から。貝のコイン6つで 特別な回転、宝箱3つで 無料の回転。',
      musou: 'ゾンビの群れを 光の剣の勇者が なぎ倒す、アクションの台。リーチになると 勇者が戦う。勝てば 無双ラッシュ。',
      roulette: '玉が止まる数字を 予想して メダルを置く。月の光が当たった数字は 倍率が大きい。0 に入ると 島の大JP の抽選。',
      shibori: '光か 影か ひきわけに メダルを置く カードの勝負。9に近いほうが勝ち。最後の1枚は 指でなぞって 少しずつ めくる。',
      derby: '海の生きもの6匹の レース。1着を当てる・1着と2着を当てる。島のみんなと 大画面で 応援する。',
      tsukuyomi: 'からくり人形の 占い(1日1回 むりょう)・記念写真の機械・光の噴水ショー。勝ち負けは ない。',
      tarot: 'タロット78枚の 本格的な占いと、カードの役で 遊ぶ メダルの勝負。きょうの1枚も。'
    };
    var MM = SPOTS.map(function (s) { var p = at(s[0], s[1]); return { x: p[0], y: p[1], kind: s[2], name: s[3] }; });
    var wheelA = 0;
    function tick(dt, t, p) {
      wheelA += dt * 0.6; if (RL.wheel) RL.wheel.rotation.y = wheelA;
      if (OV) return true;
      if (!b.inside(p.x, p.y, p.g + 1)) return false;
      LIFE.step(dt, t, p);
      if (CS.first) { CS.first = 0; CS.m += 100; T.save(); T.toast('🪙 ようこそ メダルの大広間へ。はじめての おくりもの 100枚'); }
      var near = null, nd = 1.9;
      MM.forEach(function (m) { var d = Math.hypot(p.x - m.x, p.y - m.y); if (d < nd) { nd = d; near = m; } });
      if (!near) { T.openPanel('cas-hall' + CS.m, '<h4>🎰 メダルの大広間</h4><p>台の前に立つと 遊べます。プッシャー(奥) ・ スロット(左の壁) ・ 地底無双(右の壁) ・ ルーレット(まん中) ・ 月影バカラ と 星詠みのアルカナ(奥の両すみ) ・ 月読みの館 と 潮騒ダービー(入口の両わき)。メダルは 入口の右の <b>メダルの窓口</b>で。記念品は 左の <b>交換所</b>で。</p><p>いまの メダル <b>' + fmt(CS.m) + '</b>枚' + (CS.title ? ' ・ 称号「' + CS.title + '」' : '') + '</p>'); return true; }
      if (near.kind === 'window') { T.openPanel('cas-win' + CS.m + T.coins() + CS.gift + (CS.m < 30), windowHtml(), bindWindow); return true; }
      if (near.kind === 'shop') { T.openPanel('cas-shop' + CS.m + CS.title + JSON.stringify(CS.own).length, shopHtml(), bindShop); return true; }
      T.openPanel('cas-' + near.kind + CS.m, '<h4>🎰 ' + near.name + '</h4><p>' + GDESC[near.kind] + '</p><p>いまの メダル <b>' + fmt(CS.m) + '</b>枚</p><div class="row"><button id="casPlay"' + (CS.m < 1 ? ' disabled' : '') + '>▶ 遊ぶ</button></div>' + (CS.m < 3 ? '<p style="margin-top:6px">メダルが すくないときは 入口の右の メダルの窓口へ。</p>' : ''), function () {
        var bp = document.getElementById('casPlay'); if (bp) bp.onclick = function () { openGame(near.kind); };
      });
      return true;
    }
    var N1 = group.children.length;
    return { objs: function () { return group.children.slice(N0, N1); }, life: LIFE, tick: tick, open: openGame, close: closeGame, spots: MM, state: function () { return { open: !!OV, kind: KIND, g: GM, m: CS.m, jp: CS.jp, own: CS.own }; } };
  } };
})();
