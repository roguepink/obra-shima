/* オブラ・エテルナ メダルの大広間 ── プッシャー「エテルナの光の滝」(2026-12-05 第2版)
   ノブさん「上で色々回って、そこに何か貯めて、ぐるぐる回って穴に入ったら たくさんメダルが出る仕組み。
            メダルも色を分けて、たまにすごい高価なメダル。細かい部分も詳細に。気持ちよく。重さのチェックは欠かさず」
   しくみ(本物の人気台の型。名前や絵はまねない):
     メダルを投げる → 奥の壁の上の「光の門(チャッカー)」→ スロット(9回までためる)
       🪙 メダルが降る / 🔮 光の玉 / 🌙 チャンス / ⭐ ボーナス(壁・ラッシュ・フィーバー) / 💎 宝石 / 7 段階+1
     光の玉が手前から落ちる → 左の「らせんの坂」を上って「ためる皿」へ → 3つで 上の「光の盤」(回るすり鉢)へ放たれる
       → 外の穴 10〜30枚 / 内の穴 50〜200枚・段階+1 / まん中の穴 = JP チャンス(ミニ → メジャー → グランドへ昇格)
     メダル: 銅1・銀5・金20・にじ100(とてもまれ)。降るメダルに ときどき混ざる。手前から落ちたら その枚数。
   当たり外れは先にくじで決め、動きはそれに合わせる。押し出しは本物のように計算する(円・2段・重なり)。
   決まり: docs/medal_dai.md・docs/medal_kimari.md(メダルはお金と関係ない。「次は当たりそう」と言わない) */
(function () {
  'use strict';
  var G = window.OBRA_casino_games = window.OBRA_casino_games || {};
  function pusher(ctx) {
    var THREE = ctx.THREE, root = ctx.root, TAU = Math.PI * 2;
    var R = 1.0, FW = 12, ZF = 9, ZW = -16, DECK = 1.6, LAYER = 0.24, MAXC = 280, BALLR = 1.75, GEMR = 1.45, WALLH = 5, UP = DECK - 1;
    var TRAYN = 44, NINST = MAXC + 80 + TRAYN;
    var VAL = [1, 5, 20, 100], TNAME = ['銅', '銀', '金', 'にじ'];
    // くじの重さ(ここを変えると払い戻し率が変わる。かならず sim で確かめる)
    var P = { seven: 0.008, ball: 0.058, rain: 0.05, chance: 0.03, star: 0.022, gem: 0.008, boost: 1.8,
      tSil: 0.045, tGold: 0.008, tRain: 0.0006, coinB: 1.2, jpB: 2.5, ttJP: 0.025, ttIn: 0.18, ttRainF: 0.4, ttRainMax: 20,
      inV: [30, 'S', 60, 30, 'S', 120], outV: [10, 15, 10, 20, 10, 30, 10, 15, 10, 20, 10, 25], gemPay: 30, rushRate: 2.5, rushSec: 10, sideZ: 1.8 };
    var SV = ctx.load('pusher'); if (!SV || typeof SV !== 'object') SV = {};
    var REC = (SV.rec && typeof SV.rec === 'object') ? SV.rec : {};
    REC.big = Math.max(REC.big || 0, SV.best || 0); REC.silver = REC.silver || 0; REC.gold = REC.gold || 0; REC.rainbow = REC.rainbow || 0; REC.jp = REC.jp || 0; REC.grand = REC.grand || 0;
    SV.total = SV.total || 0;
    var ST = { thrown: 0, front: 0, color: 0, tt: 0, jp: 0, gem: 0, over: 0, lost: 0, rainN: 0, spins: 0, balls: 0, jps: 0, rel: 0, ttJP: 0, gold: 0, rainbow: 0, silver: 0 };
    var SIM = false, dead = false;
    function sfx(n) { if (!SIM) ctx.sfx(n); }
    function vib(ms) { if (!SIM) ctx.vibrate(ms); }
    function rnd(a, b) { return a + Math.random() * (b - a); }
    // ---------------- 画面の部品 ----------------
    var wrap = document.createElement('div'); wrap.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden;background:#05070f';
    root.appendChild(wrap);
    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    var cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    wrap.appendChild(cv);
    var css = document.createElement('style');
    css.textContent = '.pzUI{position:absolute;left:0;right:0;bottom:0;padding:8px 10px max(10px,env(safe-area-inset-bottom));display:flex;gap:8px;align-items:center;justify-content:space-between;background:linear-gradient(transparent,rgba(5,7,15,.88) 45%);pointer-events:none;font-family:"Hiragino Sans",system-ui,sans-serif}' +
      '.pzUI *{pointer-events:auto}.pzB{white-space:nowrap;border:1px solid rgba(227,194,122,.7);background:rgba(20,28,68,.85);color:#f3d98a;border-radius:16px;padding:12px 14px;font-size:15px;font-weight:700;min-width:64px}' +
      '.pzB.on{background:#e3c27a;color:#1a1408}.pzB:active{transform:translateY(2px)}.pzInfo{color:#f3ecda;font-size:12px;line-height:1.5;text-align:center;text-shadow:0 1px 3px #000}' +
      '.pzInfo b{color:#f6c560;font-size:17px}.pzHelp{position:absolute;left:10px;top:8px;border:1px solid rgba(227,194,122,.6);background:rgba(10,14,34,.8);color:#e3c27a;border-radius:999px;width:34px;height:34px;font-size:16px}' +
      '.pzCard{position:absolute;inset:0;background:rgba(5,7,15,.86);display:flex;align-items:center;justify-content:center;padding:16px}.pzCard>div{max-width:420px;background:#121a36;border:1px solid rgba(227,194,122,.5);border-radius:16px;padding:16px;color:#c8c0aa;font-size:13.5px;line-height:1.8;max-height:100%;overflow:auto}' +
      '.pzCard h3{margin:0 0 6px;color:#e3c27a;font-family:"Hiragino Mincho ProN",serif}.pzCard b{color:#f3ecda}.pzCard table{width:100%;border-collapse:collapse;font-size:13px}.pzCard td{border-top:1px solid rgba(227,194,122,.25);padding:3px 4px}.pzCard td+td{text-align:right;color:#f3d98a}' +
      '.pzToast{position:absolute;left:50%;top:21%;transform:translate(-50%,-50%) scale(.6);opacity:0;transition:all .35s;color:#fff6dc;font:900 28px "Hiragino Mincho ProN",serif;text-shadow:0 0 18px #f6c560,0 2px 4px #000;white-space:nowrap;pointer-events:none}' +
      '.pzToast.show{opacity:1;transform:translate(-50%,-50%) scale(1)}' +
      '.pzNum{position:absolute;left:0;top:0;font:900 34px "Hiragino Mincho ProN",serif;color:#fff;text-shadow:0 0 12px rgba(0,0,0,.7),0 2px 3px #000;pointer-events:none;white-space:nowrap;opacity:0}' +
      '.pzMir{position:absolute;left:50%;top:50px;width:92%;max-width:440px;height:auto;transform:translateX(-50%) scale(.82);opacity:0;transition:opacity .22s,transform .22s;pointer-events:none;border:2px solid #e3c27a;border-radius:12px;box-shadow:0 0 26px rgba(255,210,122,.65),0 4px 10px #000}.pzMir.show{opacity:1;transform:translateX(-50%) scale(1)}.pzMir.jp{border-color:#fff6dc;box-shadow:0 0 34px rgba(255,120,200,.8),0 0 60px rgba(255,220,120,.6)}' +
      '.pzFlash{position:absolute;inset:0;pointer-events:none;opacity:0;background:radial-gradient(circle at 50% 36%,rgba(255,238,176,.9),rgba(255,196,90,.28) 45%,rgba(255,196,90,0) 76%)}';
    wrap.appendChild(css);
    var flashEl = document.createElement('div'); flashEl.className = 'pzFlash'; wrap.appendChild(flashEl);
    var ui = document.createElement('div'); ui.className = 'pzUI';
    ui.innerHTML = '<button class="pzB" id="pzL">◀</button><div class="pzInfo">もらった<br><b id="pzGot">0</b> 枚</div><button class="pzB" id="pzAuto">オート</button><button class="pzB" id="pzR">▶</button>';
    wrap.appendChild(ui);
    var help = document.createElement('button'); help.className = 'pzHelp'; help.textContent = '？'; wrap.appendChild(help);
    var toastEl = document.createElement('div'); toastEl.className = 'pzToast'; wrap.appendChild(toastEl);
    var toastT = 0;
    function bigText(t, sec) { if (SIM) return; toastEl.textContent = t; toastEl.classList.add('show'); toastT = sec || 1.6; }
    help.onclick = function () {
      if (wrap.querySelector('.pzCard')) return;
      var c = document.createElement('div'); c.className = 'pzCard';
      c.innerHTML = '<div><h3>エテルナの光の滝 ── 遊び方</h3>' +
        '<p>画面を<b>おさえている間</b>、メダルを1枚ずつ投げます。<b>左右になぞる</b>か ◀ ▶ で、投げる場所を変えられます。</p>' +
        '<p>動く台が メダルを押し出します。<b>手前から落ちたメダル</b>は あなたのもの。横のすきまに落ちたメダルは なくなります。</p>' +
        '<p>メダルは4色。<b>銅 1枚</b> ・ <b>銀 5枚分</b> ・ <b>金 20枚分</b> ・ <b>にじ 100枚分</b>(とてもまれ)。上から降るメダルに ときどき混ざります。</p>' +
        '<p>奥の壁の上を動く<b>光の門</b>にメダルが入ると、上の画面の絵が回ります(9回までためられます)。</p>' +
        '<p>そろった絵: <b>🪙 メダルが降る</b> ・ <b>🔮 光の玉</b> ・ <b>🌙 チャンス(しばらく そろいやすい)</b> ・ <b>⭐ ボーナス</b>(横の壁・メダルラッシュ・フィーバー) ・ <b>💎 宝石</b> ・ <b>7 段階が1つ進む</b>。</p>' +
        '<p>光の玉が手前から落ちると、左の<b>らせんの坂</b>を上って<b>ためる皿</b>へ。3つたまると、上の<b>光の盤</b>に放たれます。外の穴 10〜30枚、内の穴 50〜200枚か 段階+1、<b>まん中の穴で JP チャンス</b>。</p>' +
        '<p>段階が<b>3つ</b>そろっても JP チャンス。<b>ミニ ' + JPS[0][1] + '枚</b> から始まって、<b>メジャー ' + JPS[1][1] + '枚</b>、<b>グランド(島の大JP)</b> へ上がることがあります。</p>' +
        '<p>💎 宝石を手前から落とすと、メダル ' + P.gemPay + '枚と 光の玉。</p>' +
        '<h3 style="margin-top:10px">きろく</h3><table>' +
        '<tr><td>いちばん大きな当たり</td><td>' + REC.big + ' 枚</td></tr><tr><td>金のメダル</td><td>' + REC.gold + ' 枚</td></tr>' +
        '<tr><td>にじのメダル</td><td>' + REC.rainbow + ' 枚</td></tr><tr><td>銀のメダル</td><td>' + REC.silver + ' 枚</td></tr>' +
        '<tr><td>JP</td><td>' + REC.jp + ' 回(グランド ' + REC.grand + ')</td></tr></table>' +
        '<p style="font-size:12px">メダルは この島の中だけの遊びのメダルです。本物のお金には かえられません。</p>' +
        '<p style="text-align:center"><button class="pzB" id="pzOK">とじる</button></p></div>';
      wrap.appendChild(c); c.querySelector('#pzOK').onclick = function () { wrap.removeChild(c); };
    };
    // 大きな数字(落ちた所に出す)
    var NUMS = [];
    for (var ni = 0; ni < 6; ni++) { var nd = document.createElement('div'); nd.className = 'pzNum'; wrap.appendChild(nd); NUMS.push({ el: nd, t: 0, x: 0, y: 0, z: 0, rb: false }); }
    var NCOL = ['#ffd2a8', '#eaf6ff', '#ffd84a', '#fff'];
    function popNum(txt, x, y, z, tr) {
      if (SIM) return; var best = NUMS[0], i;
      for (i = 1; i < NUMS.length; i++) if (NUMS[i].t < best.t) best = NUMS[i];
      best.t = 1.4; best.x = x; best.y = y; best.z = z; best.rb = tr === 3; best.el.textContent = txt;
      best.el.style.color = NCOL[tr] || '#fff'; best.el.style.fontSize = (tr >= 2 ? 44 : tr === 1 ? 32 : 30) + 'px';
    }
    // ---------------- 立体 ----------------
    var scene = new THREE.Scene(); scene.background = new THREE.Color(0x0a0e26);
    var cam = new THREE.PerspectiveCamera(48, 1, 0.5, 200);
    scene.add(new THREE.HemisphereLight(0xbcc8ff, 0x2a1a10, 0.5));
    var key = new THREE.DirectionalLight(0xfff0d8, 0.95); key.position.set(-6, 26, 18); scene.add(key);
    var warm = new THREE.PointLight(0xffc070, 1.35, 60); warm.position.set(0, 14, 2); scene.add(warm);
    var rim = new THREE.PointLight(0x7ab0ff, 0.9, 50); rim.position.set(0, 6, -10); scene.add(rim);
        function ctex(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; }
    function phong(o) { return new THREE.MeshPhongMaterial(o); }
    // メダルの表(木のタワーの紋)と裏(太陽と波)。色は 1枚ずつの色(銅・銀・金・にじ)でつける
    function coinFace(g, w, h, back) {
      // 2026-12-06 描き直し: ふちの ぎざぎざ・玉の輪・浮き彫り(左上が光・右下が影)の 木のタワーと星。色は 1枚ずつの色で つける
      var cx = w / 2, cy = h / 2, i, a, R0 = w / 2;
      var gr = g.createRadialGradient(w * 0.36, h * 0.3, 6, cx, cy, R0); gr.addColorStop(0, '#ececec'); gr.addColorStop(0.6, '#a8a8a8'); gr.addColorStop(1, '#6a6a6a');
      g.fillStyle = gr; g.fillRect(0, 0, w, h);
      // ふち(盛り上がり)
      g.lineWidth = 16; g.strokeStyle = '#8a8a8a'; g.beginPath(); g.arc(cx, cy, R0 - 9, 0, TAU); g.stroke();
      g.lineWidth = 3; g.strokeStyle = 'rgba(255,255,255,.55)'; g.beginPath(); g.arc(cx, cy, R0 - 3, Math.PI * 0.9, Math.PI * 1.75); g.stroke();
      g.strokeStyle = 'rgba(40,40,40,.55)'; g.beginPath(); g.arc(cx, cy, R0 - 16, Math.PI * 0.9, Math.PI * 1.75); g.stroke();
      g.strokeStyle = 'rgba(40,40,40,.5)'; g.beginPath(); g.arc(cx, cy, R0 - 3, -Math.PI * 0.25, Math.PI * 0.9); g.stroke();
      g.strokeStyle = 'rgba(255,255,255,.4)'; g.beginPath(); g.arc(cx, cy, R0 - 16, -Math.PI * 0.25, Math.PI * 0.9); g.stroke();
      // ふちの ぎざぎざ
      g.lineWidth = 2; for (i = 0; i < 72; i++) { a = i * TAU / 72; g.strokeStyle = i % 2 ? 'rgba(60,60,60,.55)' : 'rgba(250,250,250,.35)'; g.beginPath(); g.moveTo(cx + Math.cos(a) * (R0 - 5), cy + Math.sin(a) * (R0 - 5)); g.lineTo(cx + Math.cos(a) * (R0 - 14), cy + Math.sin(a) * (R0 - 14)); g.stroke(); }
      // 玉の輪
      for (i = 0; i < 36; i++) { a = i * TAU / 36; var bx = cx + Math.cos(a) * (R0 - 27), by = cy + Math.sin(a) * (R0 - 27); g.fillStyle = 'rgba(50,50,50,.6)'; g.beginPath(); g.arc(bx + 0.8, by + 0.8, 2.6, 0, TAU); g.fill(); g.fillStyle = 'rgba(245,245,245,.85)'; g.beginPath(); g.arc(bx - 0.5, by - 0.5, 2.2, 0, TAU); g.fill(); }
      g.lineWidth = 2; g.strokeStyle = 'rgba(70,70,70,.6)'; g.beginPath(); g.arc(cx, cy, R0 - 35, 0, TAU); g.stroke();
      // 浮き彫り: 同じ形を 影(右下)→光(左上)→本体 の順に描く
      function emboss(shape) {
        g.save(); g.translate(2.2, 2.6); g.fillStyle = 'rgba(30,30,30,.7)'; g.strokeStyle = 'rgba(30,30,30,.7)'; shape(); g.restore();
        g.save(); g.translate(-1.6, -1.8); g.fillStyle = 'rgba(255,255,255,.85)'; g.strokeStyle = 'rgba(255,255,255,.85)'; shape(); g.restore();
        g.fillStyle = '#9a9a9a'; g.strokeStyle = '#9a9a9a'; shape();
      }
      if (!back) {
        emboss(function () {   // 木のタワー(下が広い 5段)と てっぺんの星
          var ty = h * 0.25, i2;
          for (i2 = 0; i2 < 5; i2++) { var yy = ty + 22 + i2 * 20, hw = 12 + i2 * 9; g.beginPath(); g.moveTo(cx - hw, yy + 16); g.lineTo(cx - hw * 0.72, yy); g.lineTo(cx + hw * 0.72, yy); g.lineTo(cx + hw, yy + 16); g.closePath(); g.fill(); }
          g.fillRect(cx - 4, ty + 6, 8, 18);
          g.beginPath(); for (i2 = 0; i2 < 10; i2++) { var ra = i2 % 2 ? 5 : 12, aa = -Math.PI / 2 + i2 * Math.PI / 5; g.lineTo(cx + Math.cos(aa) * ra, ty + Math.sin(aa) * ra); } g.closePath(); g.fill();
          g.lineWidth = 4; g.beginPath(); g.moveTo(cx - 62, h * 0.73); g.quadraticCurveTo(cx, h * 0.69, cx + 62, h * 0.73); g.stroke();
          g.font = 'bold 25px Didot, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('OBRA', cx, h * 0.815);
        });
        g.fillStyle = 'rgba(60,60,60,.55)'; for (i = 0; i < 5; i++) { g.fillRect(cx - 2, h * 0.25 + 28 + i * 20, 4, 7); }   // タワーの まど
        [-1, 1].forEach(function (sd) { for (var k = 0; k < 5; k++) { var la = Math.PI / 2 + sd * (0.55 + k * 0.17), lx = cx + Math.cos(la) * (R0 - 50), ly = cy + Math.sin(la) * (R0 - 50) - 70; g.save(); g.translate(lx, ly); g.rotate(la + Math.PI / 2 * sd); g.fillStyle = 'rgba(70,70,70,.55)'; g.beginPath(); g.ellipse(0, 0, 3, 7, 0, 0, TAU); g.fill(); g.restore(); } });
      } else {
        emboss(function () {   // 太陽と 波
          var sy = h * 0.43, i2;
          g.beginPath(); g.arc(cx, sy, 24, 0, TAU); g.fill();
          for (i2 = 0; i2 < 16; i2++) { var aa = i2 * TAU / 16, r1 = 31, r2 = i2 % 2 ? 41 : 50; g.beginPath(); g.moveTo(cx + Math.cos(aa - 0.07) * r1, sy + Math.sin(aa - 0.07) * r1); g.lineTo(cx + Math.cos(aa) * r2, sy + Math.sin(aa) * r2); g.lineTo(cx + Math.cos(aa + 0.07) * r1, sy + Math.sin(aa + 0.07) * r1); g.closePath(); g.fill(); }
          g.lineWidth = 5; for (i2 = 0; i2 < 3; i2++) { g.beginPath(); for (var k = 0; k <= 24; k++) { var x = cx - 58 + k * 116 / 24, y = h * (0.68 + i2 * 0.055) + Math.sin(k * 0.8 + i2) * 4; if (k) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
          g.font = 'bold 21px Didot, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ETERNA', cx, h * 0.215);
        });
        g.fillStyle = 'rgba(80,80,80,.5)'; g.beginPath(); g.arc(cx - 7, h * 0.43 - 4, 3, 0, TAU); g.arc(cx + 7, h * 0.43 - 4, 3, 0, TAU); g.fill();   // 太陽の顔
        g.lineWidth = 2.5; g.strokeStyle = 'rgba(80,80,80,.5)'; g.beginPath(); g.arc(cx, h * 0.43 + 2, 9, 0.2, Math.PI - 0.2); g.stroke();
      }
    }
    var coinTexA = ctex(256, 256, function (g, w, h) { coinFace(g, w, h, false); }), coinTexB = ctex(256, 256, function (g, w, h) { coinFace(g, w, h, true); });
    var coinGeo = new THREE.CylinderGeometry(R, R, LAYER * 0.9, 22, 1);
    var coinMat = [phong({ color: 0xb0b0b0, specular: 0x404040, shininess: 30 }), phong({ map: coinTexA, specular: 0x3c3834, shininess: 22 }), phong({ map: coinTexB, specular: 0x3c3834, shininess: 22 })];
    var coinIM = new THREE.InstancedMesh(coinGeo, coinMat, NINST); coinIM.instanceMatrix.setUsage(THREE.DynamicDrawUsage); coinIM.frustumCulled = false; scene.add(coinIM);
    coinIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NINST * 3).fill(1), 3);
    var TCOL = [[1.4, 0.9, 0.5], [1.3, 1.42, 1.65], [1.9, 1.42, 0.28], [1, 1, 1]];
    // 光のにじみ(銀・金・にじのメダルのまわり)
    var glowTex = ctex(64, 64, function (g, w, h) { var gr = g.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.3, 'rgba(255,255,255,.5)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); });
    var haloGeo = new THREE.PlaneGeometry(1, 1); haloGeo.rotateX(-Math.PI / 2);
    var HALON = 50, haloIM = new THREE.InstancedMesh(haloGeo, new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false }), HALON);
    haloIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(HALON * 3).fill(1), 3); haloIM.frustumCulled = false; scene.add(haloIM);
    // ---------------- 動かない形は まとめて描く(描く回数を減らす) ----------------
    var MAT = {
      gold: phong({ color: 0xc9a04a, specular: 0xffe8a0, shininess: 80, emissive: 0x221500 }),
      navy: phong({ color: 0x1a2350, shininess: 20 }), navy2: phong({ color: 0x1a2350, shininess: 8, specular: 0x000000 }), deep: phong({ color: 0x060816, shininess: 6 })
    };
    var carveTex = ctex(256, 128, function (g, w, h) {   // 金の彫刻(つる草)
      g.fillStyle = '#141b44'; g.fillRect(0, 0, w, h);
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#fff0b8'); gr.addColorStop(0.5, '#c9a04a'); gr.addColorStop(1, '#7a5418');
      g.strokeStyle = gr; g.fillStyle = gr; g.lineCap = 'round';
      g.fillRect(0, 4, w, 6); g.fillRect(0, h - 10, w, 6);
      g.lineWidth = 7; g.beginPath(); g.moveTo(0, h / 2); g.bezierCurveTo(w * 0.25, h * 0.1, w * 0.25, h * 0.9, w * 0.5, h / 2); g.bezierCurveTo(w * 0.75, h * 0.1, w * 0.75, h * 0.9, w, h / 2); g.stroke();
      g.lineWidth = 4;
      [[0.25, 0.3, 1], [0.25, 0.7, -1], [0.75, 0.3, 1], [0.75, 0.7, -1]].forEach(function (q) { var x = q[0] * w, y = q[1] * h; g.beginPath(); g.arc(x, y, 13, 0, Math.PI * 1.6 * q[2], q[2] < 0); g.stroke(); g.beginPath(); g.arc(x, y, 4, 0, TAU); g.fill(); });
      for (var i = 0; i < 2; i++) { var x0 = (i + 0.5) * w / 2 - w / 4 + w / 4; g.beginPath(); g.ellipse(x0, h / 2, 9, 15, 0, 0, TAU); g.fill(); }
    });
    carveTex.wrapS = THREE.RepeatWrapping; MAT.carve = phong({ map: carveTex, shininess: 50, specular: 0x6a5020 });
    var backTex = ctex(256, 256, function (g, w, h) {   // 奥の板(星と ひし形)
      g.fillStyle = '#0a0e2c'; g.fillRect(0, 0, w, h); g.strokeStyle = 'rgba(227,194,122,.16)'; g.lineWidth = 2;
      g.beginPath(); g.moveTo(w / 2, 0); g.lineTo(w, h / 2); g.lineTo(w / 2, h); g.lineTo(0, h / 2); g.closePath(); g.stroke();
      g.fillStyle = 'rgba(255,233,168,.55)'; [[0.5, 0.5, 3], [0.15, 0.2, 1.5], [0.8, 0.3, 1.2], [0.3, 0.85, 1.4], [0.9, 0.8, 1.6]].forEach(function (q) { g.beginPath(); g.arc(q[0] * w, q[1] * h, q[2], 0, TAU); g.fill(); });
    });
    backTex.wrapS = backTex.wrapT = THREE.RepeatWrapping; MAT.back = phong({ map: backTex, shininess: 10, color: 0xb0b0b0 });
    var SG = { gold: [], navy: [], navy2: [], deep: [], carve: [], back: [] };
    var m4a = new THREE.Matrix4(), q4a = new THREE.Quaternion(), e4a = new THREE.Euler(), v4a = new THREE.Vector3(), s1 = new THREE.Vector3(1, 1, 1);
    function sb(k, geo, x, y, z, rx, ry, rz, par) {
      e4a.set(rx || 0, ry || 0, rz || 0); q4a.setFromEuler(e4a); v4a.set(x, y, z);
      var m = new THREE.Matrix4().compose(v4a, q4a, s1); if (par) m.premultiply(par); SG[k].push({ g: geo, m: m });
    }
    function bxs(k, w, h, d, x, y, z) { sb(k, new THREE.BoxGeometry(w, h, d), x, y, z); }
    function uvs(geo, su, sv) { var u = geo.attributes.uv; for (var i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * su, u.getY(i) * sv); return geo; }
    function mergeGeos(list) {
      var parts = [], total = 0, i;
      for (i = 0; i < list.length; i++) { var g0 = list[i].g, g = g0.index ? g0.toNonIndexed() : g0.clone(); g.applyMatrix4(list[i].m); parts.push(g); total += g.attributes.position.count; }
      var Pp = new Float32Array(total * 3), Nn = new Float32Array(total * 3), Uu = new Float32Array(total * 2), o = 0;
      for (i = 0; i < parts.length; i++) { var a = parts[i].attributes, c = a.position.count; Pp.set(a.position.array, o * 3); if (a.normal) Nn.set(a.normal.array, o * 3); if (a.uv) Uu.set(a.uv.array, o * 2); o += c; parts[i].dispose(); }
      for (i = 0; i < list.length; i++) list[i].g.dispose();
      var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.BufferAttribute(Pp, 3)); bg.setAttribute('normal', new THREE.BufferAttribute(Nn, 3)); bg.setAttribute('uv', new THREE.BufferAttribute(Uu, 2));
      return bg;
    }
    function tube(pts, r, segs, k, closed) { sb(k || 'gold', new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !!closed), segs, r, 5, !!closed), 0, 0, 0); }
    // ---------------- 台(場) ----------------
    var fieldTex = ctex(512, 512, function (g, w, h) {
      g.fillStyle = '#141c44'; g.fillRect(0, 0, w, h);
      g.strokeStyle = 'rgba(227,194,122,.35)'; g.lineWidth = 2;
      for (var i = -8; i < 16; i++) { g.beginPath(); g.moveTo(i * 48, 0); g.lineTo(i * 48 + h, h); g.stroke(); g.beginPath(); g.moveTo(i * 48 + h, 0); g.lineTo(i * 48, h); g.stroke(); }
      g.fillStyle = 'rgba(227,194,122,.5)'; for (i = 0; i < 11; i++) for (var j = 0; j < 11; j++) { g.beginPath(); g.arc(i * 48 + 24 + (j % 2 ? 0 : 0), j * 48, 3, 0, TAU); g.fill(); }
      g.strokeStyle = 'rgba(227,194,122,.8)'; g.lineWidth = 5; g.strokeRect(6, 6, w - 12, h - 12);
    });
    var field = new THREE.Mesh(new THREE.BoxGeometry(FW * 2, 0.6, ZF - ZW + 2), phong({ map: fieldTex, shininess: 50, specular: 0x404880 }));
    field.position.set(0, -0.3, (ZF + ZW) / 2 - 1); scene.add(field);
    var SZ = P.sideZ, wallLen = SZ - (ZW - 2), wallZ = (SZ + ZW - 2) / 2;
    var glassL = [];
    [-1, 1].forEach(function (s) {
      bxs('navy', 0.6, 3.2, wallLen, s * (FW + 0.3), 1.0, wallZ); bxs('gold', 0.7, 0.25, wallLen, s * (FW + 0.35), 2.7, wallZ);
      sb('carve', uvs(new THREE.PlaneGeometry(wallLen, 2.4), wallLen / 5, 1), s * (FW - 0.005), 1.15, wallZ, 0, -s * Math.PI / 2, 0);
      bxs('gold', 0.5, 0.5, 0.5, s * (FW + 0.3), 2.85, SZ - 0.1);
      bxs('deep', 1.4, 0.4, ZF + 1.4 - SZ, s * (FW + 0.7), -1.1, (ZF + 1.4 + SZ) / 2);        // 横の落とし穴(すきま)
      bxs('gold', 0.25, 0.3, ZF + 1.4 - SZ, s * (FW + 1.45), -0.55, (ZF + 1.4 + SZ) / 2);
      glassL.push({ g: new THREE.PlaneGeometry(ZF - ZW + 4, 12), m: new THREE.Matrix4().compose(new THREE.Vector3(s * (FW + 0.3), 7.5, (ZF + ZW) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)), s1) });
    });
    scene.add(new THREE.Mesh(mergeGeos(glassL), new THREE.MeshPhongMaterial({ color: 0x9fc8ff, transparent: true, opacity: 0.07, shininess: 100, specular: 0xffffff, side: THREE.DoubleSide, depthWrite: false })));
    // 手前: 金のふち・落とし口・受け皿・前の彫刻
    bxs('gold', FW * 2 + 1.2, 0.4, 1.2, 0, -0.9, ZF + 1.4);
    var slotGlowM = new THREE.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.35, depthWrite: false });
    var slotGlow = new THREE.Mesh(new THREE.PlaneGeometry(FW * 2, 1.4), slotGlowM); slotGlow.rotation.x = -Math.PI / 2; slotGlow.position.set(0, -0.62, ZF + 0.75); scene.add(slotGlow);
    var TRY = -2.75, TRZ0 = ZF + 2.3, TRZ1 = ZF + 5.0, TRX = 9.6;
    bxs('deep', TRX * 2 + 0.6, 0.3, TRZ1 - TRZ0 + 0.6, 0, TRY - 0.15, (TRZ0 + TRZ1) / 2);
    bxs('gold', TRX * 2 + 1.0, 0.9, 0.3, 0, TRY + 0.3, TRZ1 + 0.45);
    [-1, 1].forEach(function (s) { bxs('gold', 0.3, 0.9, TRZ1 - TRZ0 + 1.0, s * (TRX + 0.45), TRY + 0.3, (TRZ0 + TRZ1) / 2); });
    bxs('navy', FW * 2 + 1.2, 2.2, 0.3, 0, -1.9, ZF + 1.9);
    sb('carve', uvs(new THREE.PlaneGeometry(FW * 2 + 1.2, 1.6), 5, 1), 0, -2.0, ZF + 2.06, 0, 0, 0);
    sb('carve', uvs(new THREE.PlaneGeometry(TRX * 2 + 1.0, 2.2), 4, 1), 0, TRY - 1.3, TRZ1 + 0.61, 0, 0, 0);
    // 押し台(動く)
    var pushG = new THREE.Group(); scene.add(pushG);
    var pBody = new THREE.Mesh(new THREE.BoxGeometry(FW * 2, DECK, 22), MAT.navy); pBody.position.set(0, DECK / 2, -11); pushG.add(pBody);
    var pTop = new THREE.Mesh(new THREE.PlaneGeometry(FW * 2, 22), phong({ map: fieldTex, shininess: 40 })); pTop.rotation.x = -Math.PI / 2; pTop.position.set(0, DECK + 0.01, -11); pushG.add(pTop);
    var bandMat = phong({ color: 0xc9a04a, specular: 0xffe8a0, shininess: 80, emissive: 0x221500 });
    var pBand = new THREE.Mesh(new THREE.BoxGeometry(FW * 2, 0.34, 0.12), bandMat); pBand.position.set(0, DECK - 0.18, 0.02); pushG.add(pBand);
    // 奥の壁(アスレホのタイル)と チャッカー
    var tileTex = ctex(256, 256, function (g, w, h) {
      g.fillStyle = '#efe8d6'; g.fillRect(0, 0, w, h); g.strokeStyle = '#2a58a2'; g.fillStyle = '#2a58a2'; g.lineWidth = 6;
      for (var i = 0; i < 2; i++) for (var j = 0; j < 2; j++) { var cx = 64 + i * 128, cy = 64 + j * 128; g.beginPath(); g.arc(cx, cy, 44, 0, TAU); g.stroke(); for (var k = 0; k < 8; k++) { var a = k * TAU / 8; g.beginPath(); g.ellipse(cx + Math.cos(a) * 26, cy + Math.sin(a) * 26, 12, 5, a, 0, TAU); g.fill(); } g.beginPath(); g.arc(cx, cy, 9, 0, TAU); g.fillStyle = '#d9a35f'; g.fill(); g.fillStyle = '#2a58a2'; }
      g.strokeRect(0, 0, w, h);
    });
    tileTex.wrapS = tileTex.wrapT = THREE.RepeatWrapping; tileTex.repeat.set(8, WALLH / 5);
    var back = new THREE.Mesh(new THREE.BoxGeometry(FW * 2 + 1.2, WALLH, 0.8), phong({ map: tileTex, shininess: 30 })); back.position.set(0, DECK + WALLH / 2, ZW - 0.4); scene.add(back);
    bxs('gold', FW * 2 + 1.6, 0.5, 1.2, 0, DECK + WALLH + 0.25, ZW - 0.4);
    bxs('gold', FW * 2, 0.15, 0.3, 0, DECK + WALLH + 0.55, ZW - 0.05);
    var chk = new THREE.Group(); scene.add(chk);
    var chkParts = [];
    (function () {
      var ta = new THREE.TorusGeometry(1.5, 0.22, 8, 20, Math.PI); chkParts.push({ g: ta, m: new THREE.Matrix4().makeTranslation(0, 1.2, 0) });
      [-1, 1].forEach(function (s) { chkParts.push({ g: new THREE.CylinderGeometry(0.22, 0.22, 1.2, 8), m: new THREE.Matrix4().makeTranslation(s * 1.5, 0.6, 0) }); });
    })();
    chk.add(new THREE.Mesh(mergeGeos(chkParts), MAT.gold));
    var chkGlow = new THREE.Mesh(new THREE.CircleGeometry(1.25, 20, 0, Math.PI), new THREE.MeshBasicMaterial({ color: 0x7ad8ff, transparent: true, opacity: 0.55, side: THREE.DoubleSide })); chkGlow.position.y = 1.2; chk.add(chkGlow);
    var chkBase = new THREE.Mesh(new THREE.BoxGeometry(3.4, 1.2, 0.5), new THREE.MeshBasicMaterial({ color: 0x7ad8ff, transparent: true, opacity: 0.35 })); chkBase.position.y = 0.6; chk.add(chkBase);
    chk.position.set(0, DECK + WALLH + 0.5, ZW - 0.2);
    // ---------------- 上の部分: 画面・光の盤・らせんの坂・ためる皿・段階の塔 ----------------
    var ZB = ZW - 0.9, SCY = UP + 11.4, SCWW = 15.2, SCHH = 6.4;
    sb('back', uvs(new THREE.PlaneGeometry(FW * 2 + 1.6, 26), 6, 6.5), 0, DECK + WALLH + 12, ZW - 4.6, 0, 0, 0);     // 奥の板
    [-1, 1].forEach(function (s) {
      bxs('navy', 1.4, 31, 1.4, s * (FW + 1.0), 14.5, ZW - 0.6); bxs('gold', 1.8, 0.6, 1.8, s * (FW + 1.0), 0.0, ZW - 0.6); bxs('gold', 1.8, 0.6, 1.8, s * (FW + 1.0), 29.6, ZW - 0.6);
      bxs('gold', 1.6, 0.3, 1.6, s * (FW + 1.0), 7.5, ZW - 0.6); bxs('gold', 1.6, 0.3, 1.6, s * (FW + 1.0), 18.5, ZW - 0.6);
    });
    // 画面
    var SCW = 1024, SCH = 432, scCan = document.createElement('canvas'); scCan.width = SCW; scCan.height = SCH; var sg = scCan.getContext('2d');
    scCan.className = 'pzMir'; wrap.insertBefore(scCan, toastEl); var mirOn = false, mirT = 0, mirJP = false;
    var scTex = new THREE.CanvasTexture(scCan); scTex.anisotropy = 4; scTex.colorSpace = THREE.SRGBColorSpace;
    var screen = new THREE.Mesh(new THREE.PlaneGeometry(SCWW, SCHH), new THREE.MeshBasicMaterial({ map: scTex })); screen.position.set(0, SCY, ZB); scene.add(screen);
    bxs('gold', SCWW + 1.0, 0.45, 0.6, 0, SCY + SCHH / 2 + 0.2, ZB - 0.1); bxs('gold', SCWW + 1.0, 0.45, 0.6, 0, SCY - SCHH / 2 - 0.2, ZB - 0.1);
    [-1, 1].forEach(function (s) { bxs('gold', 0.5, SCHH + 0.9, 0.6, s * (SCWW / 2 + 0.25), SCY, ZB - 0.1); });
    sb('carve', uvs(new THREE.PlaneGeometry(SCWW + 1.0, 1.2), 4, 1), 0, SCY - SCHH / 2 - 1.05, ZB - 0.35, 0, 0, 0);
    // 光の盤(すり鉢。前に傾けて見せる)
    var TTR = 5.6, TTD = 0.95, TTA = 0.92, HOLE = 0.8, OUT_R = 4.55, IN_R = 2.45, PHE = Math.PI + 0.45, TTW = 0.55;
    var OUT_V = P.outV, IN_V = P.inV;
    function outA(k) { return (k + 0.5) * TAU / 12; }
    function inA(k) { return (k + 0.5) * TAU / 6 + 0.26; }
    function bowlH(r) { return r < HOLE ? -TTD - (HOLE - r) * 1.4 : -TTD * (1 - (r - HOLE) / (TTR - HOLE)); }
    var TT = new THREE.Group(); TT.position.set(0, UP + 21.4, -15.4); TT.rotation.x = TTA; scene.add(TT); TT.updateMatrixWorld(true);
    var TTm = TT.matrixWorld.clone();
    var spinG = new THREE.Group(); TT.add(spinG);
    var discTex = ctex(512, 512, function (g, w, h) {
      var s = 256 / TTR, cx = 256, cy = 256, i, a;
      var bgr = g.createRadialGradient(cx, cy, 20, cx, cy, 256); bgr.addColorStop(0, '#05081c'); bgr.addColorStop(1, '#1a2460'); g.fillStyle = bgr; g.fillRect(0, 0, w, h);
      function sector(r0, r1, a0, a1, col) { g.beginPath(); g.arc(cx, cy, r1 * s, a0, a1); g.arc(cx, cy, r0 * s, a1, a0, true); g.closePath(); g.fillStyle = col; g.fill(); }
      for (i = 0; i < 12; i++) sector(3.65, TTR, i * TAU / 12, (i + 1) * TAU / 12, i % 2 ? '#1c2766' : '#2a52a0');
      for (i = 0; i < 6; i++) { var v = IN_V[i]; sector(1.45, 3.65, inA(i) - TAU / 12, inA(i) + TAU / 12, v === 'S' ? '#16706a' : (v >= 100 ? '#9a2238' : '#6a3a9a')); }
      var cg = g.createRadialGradient(cx, cy, HOLE * s, cx, cy, 1.45 * s); cg.addColorStop(0, '#fff0b8'); cg.addColorStop(0.6, '#e0b04a'); cg.addColorStop(1, '#8a5e18');
      g.beginPath(); g.arc(cx, cy, 1.45 * s, 0, TAU); g.fillStyle = cg; g.fill();
      g.strokeStyle = '#e3c27a'; g.lineWidth = 3;
      [TTR - 0.06, 3.65, 1.45].forEach(function (r) { g.beginPath(); g.arc(cx, cy, r * s, 0, TAU); g.stroke(); });
      for (i = 0; i < 12; i++) { a = i * TAU / 12; g.beginPath(); g.moveTo(cx + Math.cos(a) * 3.65 * s, cy + Math.sin(a) * 3.65 * s); g.lineTo(cx + Math.cos(a) * TTR * s, cy + Math.sin(a) * TTR * s); g.stroke(); }
      for (i = 0; i < 6; i++) { a = inA(i) - TAU / 12; g.beginPath(); g.moveTo(cx + Math.cos(a) * 1.45 * s, cy + Math.sin(a) * 1.45 * s); g.lineTo(cx + Math.cos(a) * 3.65 * s, cy + Math.sin(a) * 3.65 * s); g.stroke(); }
      function hole(r, a, hr) { var x = cx + Math.cos(a) * r * s, y = cy + Math.sin(a) * r * s, gr = g.createRadialGradient(x, y, 1, x, y, hr * s); gr.addColorStop(0, '#000'); gr.addColorStop(0.72, '#0a0a18'); gr.addColorStop(1, '#4a4068'); g.fillStyle = gr; g.beginPath(); g.arc(x, y, hr * s, 0, TAU); g.fill(); g.strokeStyle = '#ffe2a0'; g.lineWidth = 3; g.stroke(); }
      function label(t, r, a, fs, col) { g.save(); g.translate(cx + Math.cos(a) * r * s, cy + Math.sin(a) * r * s); g.rotate(a + Math.PI / 2); g.fillStyle = col; g.font = 'bold ' + fs + 'px "Hiragino Sans", sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(t, 0, 0); g.restore(); }
      for (i = 0; i < 12; i++) { hole(OUT_R, outA(i), 0.46); label(String(OUT_V[i]), 5.24, outA(i), 24, '#fff6dc'); }
      for (i = 0; i < 6; i++) { hole(IN_R, inA(i), 0.55); label(IN_V[i] === 'S' ? '段階' : String(IN_V[i]), 3.2, inA(i), 27, '#ffe9a8'); }
      g.fillStyle = '#5a1020'; g.font = 'bold 15px Didot, serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      for (i = 0; i < 4; i++) { a = i * TAU / 4 + 0.4; g.save(); g.translate(cx + Math.cos(a) * 1.13 * s, cy + Math.sin(a) * 1.13 * s); g.rotate(a + Math.PI / 2); g.fillText('JP', 0, 0); g.restore(); }
      g.fillStyle = '#ffe9a8'; for (i = 0; i < 24; i++) { a = i * TAU / 24 + 0.13; g.beginPath(); g.arc(cx + Math.cos(a) * 3.85 * s, cy + Math.sin(a) * 3.85 * s, 2.2, 0, TAU); g.fill(); }
    });
    (function () {   // すり鉢の形
      var pos = [], uv = [], idx = [], SA = 48, SRr = 6, i, j;
      for (i = 0; i <= SRr; i++) { var r = HOLE + (TTR - HOLE) * i / SRr, hh = bowlH(r); for (j = 0; j <= SA; j++) { var a = j / SA * TAU, x = Math.cos(a) * r, z = Math.sin(a) * r; pos.push(x, hh, z); uv.push(0.5 + x / (2 * TTR), 0.5 - z / (2 * TTR)); } }
      for (i = 0; i < SRr; i++) for (j = 0; j < SA; j++) { var a0 = i * (SA + 1) + j, b0 = a0 + SA + 1; idx.push(a0, a0 + 1, b0, a0 + 1, b0 + 1, b0); }
      var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); bg.setIndex(idx); bg.computeVertexNormals();
      spinG.add(new THREE.Mesh(bg, phong({ map: discTex, color: 0xc8c8d8, shininess: 8, specular: 0x000000, emissive: 0x0a0c1c })));
      var pegs = [];   // 盤の上の 金のくぎ(盤といっしょに回る)
      for (i = 0; i < 12; i++) { var a2 = i * TAU / 12, pr = 4.95; pegs.push({ g: new THREE.CylinderGeometry(0.09, 0.12, 0.42, 6), m: new THREE.Matrix4().makeTranslation(Math.cos(a2) * pr, bowlH(pr) + 0.2, Math.sin(a2) * pr) }); }
      for (i = 0; i < 6; i++) { var a3 = inA(i) - TAU / 12, pr2 = 2.6; pegs.push({ g: new THREE.CylinderGeometry(0.09, 0.12, 0.4, 6), m: new THREE.Matrix4().makeTranslation(Math.cos(a3) * pr2, bowlH(pr2) + 0.2, Math.sin(a3) * pr2) }); }
      spinG.add(new THREE.Mesh(mergeGeos(pegs), MAT.gold));
    })();
    sb('deep', new THREE.CircleGeometry(HOLE + 0.05, 20), 0, -TTD - 0.9, 0, -Math.PI / 2, 0, 0, TTm);
    sb('deep', new THREE.CylinderGeometry(HOLE + 0.02, HOLE + 0.02, 0.9, 20, 1, true), 0, -TTD - 0.45, 0, 0, 0, 0, TTm);
    var jpRingM = new THREE.MeshBasicMaterial({ color: 0xffd27a }); var jpRing = new THREE.Mesh(new THREE.TorusGeometry(HOLE + 0.02, 0.1, 6, 28), jpRingM); jpRing.rotation.x = Math.PI / 2; jpRing.position.y = -TTD + 0.02; TT.add(jpRing);
    sb('gold', new THREE.TorusGeometry(TTR, 0.26, 6, 56), 0, 0, 0, Math.PI / 2, 0, 0, TTm);
    sb('navy2', new THREE.RingGeometry(TTR + 0.2, TTR + 1.05, 56, 1), 0, -0.05, 0, -Math.PI / 2, 0, 0, TTm);
    sb('gold', new THREE.TorusGeometry(TTR + 1.05, 0.13, 4, 56), 0, -0.02, 0, Math.PI / 2, 0, 0, TTm);
    sb('navy2', new THREE.CylinderGeometry(TTR + 1.0, TTR + 0.6, 1.4, 40, 1, true), 0, -0.75, 0, 0, 0, 0, TTm);
    var POCKG = [], glowGeo = new THREE.RingGeometry(0.42, 0.95, 20, 1); glowGeo.rotateX(-Math.PI / 2);
    for (var pg = 0; pg < 3; pg++) { var gm = new THREE.Mesh(glowGeo, new THREE.MeshBasicMaterial({ color: 0xffe08a, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false })); gm.visible = false; spinG.add(gm); POCKG.push({ m: gm, t: 0 }); }
    // 盤の後ろの 題字の輪
    var crest = ctex(512, 512, function (g, w, h) {
      var cx = 256, cy = 256; g.clearRect(0, 0, w, h);
      g.beginPath(); g.arc(cx, cy, 252, 0, TAU); g.arc(cx, cy, 190, 0, TAU, true); g.fillStyle = '#121a40'; g.fill('evenodd');
      g.strokeStyle = '#e3c27a'; g.lineWidth = 6; g.beginPath(); g.arc(cx, cy, 248, 0, TAU); g.stroke(); g.lineWidth = 3; g.beginPath(); g.arc(cx, cy, 194, 0, TAU); g.stroke();
      function arcText(t, r, a0, a1, font, col) { g.font = font; g.fillStyle = col; g.textAlign = 'center'; g.textBaseline = 'middle'; for (var i = 0; i < t.length; i++) { var a = a0 + (a1 - a0) * (i + 0.5) / t.length; g.save(); g.translate(cx + Math.cos(a) * r, cy + Math.sin(a) * r); g.rotate(a + Math.PI / 2); g.fillText(t[i], 0, 0); g.restore(); } }
      arcText('OBRA ETERNA', 222, -Math.PI * 0.84, -Math.PI * 0.16, '30px Didot, "Times New Roman", serif', '#e3c27a');
      arcText('光の滝', 222, Math.PI * 0.28, Math.PI * 0.72, 'bold 34px "Hiragino Mincho ProN", serif', '#fff6dc');
      g.fillStyle = '#ffe9a8'; [-0.9, -0.1, 0.2, 0.8].forEach(function (k) { var a = Math.PI * k; g.beginPath(); g.arc(cx + Math.cos(a) * 222, cy + Math.sin(a) * 222, 7, 0, TAU); g.fill(); });
    });
    var crestM = new THREE.Mesh(new THREE.PlaneGeometry(15.2, 15.2), new THREE.MeshBasicMaterial({ map: crest, transparent: true, alphaTest: 0.5 })); crestM.position.set(0, UP + 21.4, ZW - 4.3); scene.add(crestM);
    // 光の滝の口(盤の下から メダルが降る)
    [-1, 1].forEach(function (s) { sb('gold', new THREE.CylinderGeometry(0.85, 0.42, 0.9, 12, 1, true), s * 3.9, UP + 16.2, -13.6, 0.5, 0, 0); sb('gold', new THREE.TorusGeometry(0.85, 0.12, 5, 16), s * 3.9, UP + 16.65, -13.82, Math.PI / 2 + 0.5, 0, 0); });
    // らせんの坂(左の塔)とためる皿
    var HX = -9.7, HZ = -16.3, HR = 0.75, HY0 = DECK + WALLH + 0.6, HY1 = UP + 19.6, HT = 3.25, HPH = Math.PI / 2;
    function helixP(u, out, rr, dy) { var a = HPH + u * HT * TAU; return out.set(HX + Math.cos(a) * (rr || HR), HY0 + (HY1 - HY0) * u + (dy || 0), HZ + Math.sin(a) * (rr || HR)); }
    (function () { var pts = []; for (var i = 0; i <= 70; i++) pts.push(helixP(i / 70, new THREE.Vector3())); tube(pts, 0.08, 150);
      var pts2 = []; for (i = 0; i <= 70; i++) pts2.push(helixP(i / 70, new THREE.Vector3(), HR + 0.35, 0.18)); tube(pts2, 0.05, 150); })();
    sb('gold', new THREE.CylinderGeometry(0.16, 0.16, HY1 - HY0 + 1.4, 8), HX, (HY0 + HY1) / 2, HZ, 0, 0, 0);
    sb('gold', new THREE.CylinderGeometry(1.2, 1.4, 0.5, 14), HX, HY0 - 0.35, HZ, 0, 0, 0);
    var DSR = 1.35, DISH = new THREE.Group(); DISH.position.set(-9.1, UP + 21.4, -16.2); DISH.rotation.x = TTA; scene.add(DISH); DISH.updateMatrixWorld(true);
    var DSm = DISH.matrixWorld.clone(), dspin = new THREE.Group(); DISH.add(dspin);
    (function () {
      var dp = [new THREE.Vector2(0.01, -0.32), new THREE.Vector2(0.5, -0.3), new THREE.Vector2(1.05, -0.18), new THREE.Vector2(DSR, 0.02)];
      var parts = [{ g: new THREE.LatheGeometry(dp, 24), m: new THREE.Matrix4() }];
      dspin.add(new THREE.Mesh(mergeGeos(parts), phong({ color: 0x2a3a86, emissive: 0x0a1030, shininess: 90, specular: 0xaab8ff, side: THREE.DoubleSide })));
      var cups = []; for (var i = 0; i < 3; i++) { var a = i * TAU / 3; cups.push({ g: new THREE.TorusGeometry(0.4, 0.07, 5, 14), m: new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * 0.72, -0.18, Math.sin(a) * 0.72), new THREE.Quaternion().setFromEuler(new THREE.Euler(Math.PI / 2, 0, 0)), s1) }); }
      dspin.add(new THREE.Mesh(mergeGeos(cups), MAT.gold));
    })();
    sb('gold', new THREE.TorusGeometry(DSR, 0.13, 5, 28), 0, 0.02, 0, Math.PI / 2, 0, 0, DSm);
    // 皿から盤への坂
    var CH0 = new THREE.Vector3(DSR - 0.1, 0.25, 0).applyMatrix4(DSm), CH1 = new THREE.Vector3(Math.cos(PHE) * (TTR - 0.35), 0.3, Math.sin(PHE) * (TTR - 0.35)).applyMatrix4(TTm);
    var CHM = new THREE.Vector3().addVectors(CH0, CH1).multiplyScalar(0.5); CHM.y += 0.5;
    var chute = new THREE.QuadraticBezierCurve3(CH0, CHM, CH1);
    (function () { var pts = chute.getPoints(12), a = [], b = []; for (var i = 0; i < pts.length; i++) { a.push(pts[i].clone().add(new THREE.Vector3(0, -0.32, 0.22))); b.push(pts[i].clone().add(new THREE.Vector3(0, -0.32, -0.22))); } tube(a, 0.06, 16); tube(b, 0.06, 16); })();
    // 段階の塔(右)
    var GX = 9.7, GZ = -16.1;
    sb('gold', new THREE.CylinderGeometry(0.16, 0.16, 13.6, 8), GX, UP + 13.0, GZ - 0.3, 0, 0, 0);
    sb('gold', new THREE.CylinderGeometry(1.2, 1.4, 0.5, 14), GX, HY0 - 0.35, GZ, 0, 0, 0);
    (function () { var pts = []; for (var i = 0; i <= 50; i++) { var u = i / 50, a = -HPH - u * 2.4 * TAU; pts.push(new THREE.Vector3(GX + Math.cos(a) * 0.95, HY0 + 0.3 + u * 11.5, GZ - 0.3 + Math.sin(a) * 0.95)); } tube(pts, 0.06, 100); })();
    var stG = [], gemGeo = new THREE.OctahedronGeometry(0.72, 0);
    for (var si = 0; si < 3; si++) { var sm = new THREE.Mesh(gemGeo, phong({ color: 0x6a4a18, emissive: 0x000000, specular: 0xffffff, shininess: 90, flatShading: true })); sm.position.set(GX, UP + 9.0 + si * 2.7, GZ + 0.4); scene.add(sm); stG.push(sm); sb('gold', new THREE.TorusGeometry(0.9, 0.08, 4, 18), GX, UP + 9.0 + si * 2.7, GZ + 0.2, 0, 0, 0); }
    var crownTex = ctex(128, 128, function (g, w, h) { var gr = g.createRadialGradient(64, 64, 10, 64, 64, 62); gr.addColorStop(0, '#fff6d0'); gr.addColorStop(0.7, '#e0b04a'); gr.addColorStop(1, 'rgba(120,80,20,0)'); g.fillStyle = gr; g.beginPath(); g.arc(64, 64, 62, 0, TAU); g.fill(); g.fillStyle = '#5a1020'; g.font = 'bold 50px Didot, serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('JP', 64, 68); });
    var crownM = new THREE.MeshBasicMaterial({ map: crownTex, transparent: true, alphaTest: 0.3, color: 0x777777 });
    var crown = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 2.4), crownM); crown.position.set(GX, UP + 17.6, GZ + 0.3); scene.add(crown);
    sb('gold', new THREE.TorusGeometry(1.15, 0.12, 5, 24), GX, UP + 17.6, GZ + 0.2, 0, 0, 0);
    // まとめて作る
    var STATIC = [];
    ['gold', 'navy', 'navy2', 'deep', 'carve', 'back'].forEach(function (k) { if (!SG[k].length) return; var m = new THREE.Mesh(mergeGeos(SG[k]), MAT[k]); scene.add(m); STATIC.push(m); });
    // ---------------- 電球(画面・盤・横・手前) ----------------
    var BP = [], i0;
    for (i0 = 0; i0 < 36; i0++) { var t0 = i0 / 36, bx0, by0, hw = SCWW / 2 + 0.25, hh = SCHH / 2 + 0.2; if (t0 < 0.3) { bx0 = -hw + t0 / 0.3 * hw * 2; by0 = hh; } else if (t0 < 0.5) { bx0 = hw; by0 = hh - (t0 - 0.3) / 0.2 * hh * 2; } else if (t0 < 0.8) { bx0 = hw - (t0 - 0.5) / 0.3 * hw * 2; by0 = -hh; } else { bx0 = -hw; by0 = -hh + (t0 - 0.8) / 0.2 * hh * 2; } BP.push(new THREE.Vector3(bx0, SCY + by0, ZB + 0.28)); }
    var B_DISC = BP.length; for (i0 = 0; i0 < 30; i0++) { var ab = i0 / 30 * TAU; BP.push(new THREE.Vector3(Math.cos(ab) * (TTR + 0.62), 0.12, Math.sin(ab) * (TTR + 0.62)).applyMatrix4(TTm)); }
    var B_SIDE = BP.length; for (i0 = 0; i0 < 24; i0++) { var sd = i0 < 12 ? -1 : 1, kz = (i0 % 12) / 11; BP.push(new THREE.Vector3(sd * (FW + 0.35), 2.95, ZW - 1 + kz * (SZ - ZW + 0.6))); }
    var B_FRONT = BP.length; for (i0 = 0; i0 < 18; i0++) BP.push(new THREE.Vector3(-FW + i0 / 17 * FW * 2, -0.62, ZF + 1.95));
    var bulbN = BP.length, bulbIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.21, 6, 4), new THREE.MeshBasicMaterial({ color: 0xffffff }), bulbN);
    bulbIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(bulbN * 3).fill(1), 3);
    BP.forEach(function (p, i) { m4a.makeTranslation(p.x, p.y, p.z); bulbIM.setMatrixAt(i, m4a); }); scene.add(bulbIM);
    // ---------------- 光の玉・宝石・紙ふぶき ----------------
    var ballMat = new THREE.MeshPhongMaterial({ color: 0x9fe8ff, emissive: 0x2a6a9a, shininess: 120, specular: 0xffffff, transparent: true, opacity: 0.92 });
    var ballGeo = new THREE.SphereGeometry(BALLR, 24, 16);
    var gemMat = phong({ color: 0xff6ad0, emissive: 0x501040, specular: 0xffffff, shininess: 120, flatShading: true });
    var gemBig = new THREE.OctahedronGeometry(1.15, 0); gemBig.scale(1, 1.3, 1);
    var gemRing = new THREE.TorusGeometry(1.1, 0.16, 5, 18); gemRing.rotateX(Math.PI / 2);
    var orbN = 9, orbIM = new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 14, 10), new THREE.MeshPhongMaterial({ color: 0xd8f8ff, emissive: 0x4aa0e0, shininess: 120, specular: 0xffffff }), orbN);
    orbIM.frustumCulled = false; orbIM.count = 0; scene.add(orbIM);
    var CFN = 150, cfIM = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.42, 0.26), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), CFN);
    cfIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(CFN * 3).fill(1), 3); cfIM.frustumCulled = false; cfIM.count = 0; cfIM.visible = false; scene.add(cfIM);
    var CF = [], CFC = [[1, 0.84, 0.4], [0.5, 0.86, 1], [1, 0.5, 0.75], [1, 1, 1], [0.6, 1, 0.7]];
    function confetti(n, x, y, z, sp) {
      if (SIM) return;
      for (var i = 0; i < n && CF.length < CFN; i++) { var a = Math.random() * TAU, v = rnd(4, 11) * (sp || 1); CF.push({ x: x + rnd(-1, 1), y: y, z: z + rnd(-1, 1), vx: Math.cos(a) * v * 0.6, vy: rnd(6, 13), vz: Math.sin(a) * v * 0.4, rx: rnd(0, 6), ry: rnd(0, 6), rs: rnd(-9, 9), life: rnd(1.6, 2.6), c: CFC[i % 5] }); }
    }
    // 横の壁(ボーナス)
    var wallGeo = new THREE.PlaneGeometry(ZF + 1 - SZ, 3.0); wallGeo.translate(0, 1.5, 0);
    var wparts = []; [-1, 1].forEach(function (s) { wparts.push({ g: wallGeo.clone(), m: new THREE.Matrix4().compose(new THREE.Vector3(s * (FW + 0.05), 0, (ZF + 1 + SZ) / 2), new THREE.Quaternion().setFromEuler(new THREE.Euler(0, Math.PI / 2, 0)), s1) }); });
    var wallTex = ctex(128, 64, function (g, w, h) { var gr = g.createLinearGradient(0, h, 0, 0); gr.addColorStop(0, 'rgba(160,240,255,1)'); gr.addColorStop(0.7, 'rgba(90,200,255,.35)'); gr.addColorStop(1, 'rgba(90,200,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,255,255,.9)'; g.fillRect(0, h - 5, w, 5); for (var i = 0; i < 8; i++) g.fillRect(i * 16 + 7, 8, 2, h - 12); });
    wallTex.wrapS = THREE.RepeatWrapping; wallTex.repeat.set(4, 1);
    var wallM = new THREE.MeshBasicMaterial({ map: wallTex, color: 0xffffff, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide });
    var walls = new THREE.Mesh(mergeGeos(wparts), wallM); walls.visible = false; scene.add(walls); wallGeo.dispose();
    // ---------------- メダルと玉(計算) ----------------
    var C = [];       // {x, z, t: 0 下の段 / 1 上の段, L: 重なり, k: 0 メダル / 1 光の玉 / 2 宝石, tr: 色, fall, ft, lost}
    function add(x, z, t, L, k, tr) { if (C.length >= MAXC + (k ? 8 : 0)) return null; var c = { x: x, z: z, t: t, L: L || 0, k: k || 0, big: k ? 1 : 0, tr: tr || 0, rx: rnd(-0.06, 0.06), ry: rnd(0, TAU), y: 0 }; C.push(c); return c; }
    var pzPh = 0, pz = -9;
    if (SV.coins && SV.coins.length > 40) SV.coins.forEach(function (q) { if (!q || q.length < 4) return; var kk = q[4] === 1 || q[4] === 2 ? q[4] : 0, tr = q[5] >= 1 && q[5] <= 3 ? q[5] : 0; add(+q[0] || 0, +q[1] || 0, q[2] === 1 ? 1 : 0, q[3] === 1 ? 1 : 0, kk, tr); });
    else {
      for (var n = 0; n < 120; n++) add(rnd(-FW + R, FW - R), rnd(-4.5, ZF - 2.2), 0, 0);
      for (n = 0; n < 30; n++) add(rnd(-FW + R, FW - R), rnd(1.5, ZF - 2.4), 0, 1);
      for (n = 0; n < 34; n++) add(rnd(-FW + R, FW - R), rnd(ZW + R, -9.5), 1, 0);
    }
    var FRESH = !(SV.coins && SV.coins.length > 40);
    // 近くのメダルさがし(ます目)。毎回 新しい入れ物を作らない(ごみを出さない・軽く)
    var GS = 2.2, GX0 = -FW - 4, GZ0 = ZW - 4, GNX = Math.ceil((FW * 2 + 8) / GS) + 1, GNZ = Math.ceil((ZF + 8 - GZ0) / GS) + 1;
    var GHEAD = new Int32Array(GNX * GNZ), GNEXT = new Int32Array(MAXC + 64), NB = new Int32Array(64);
    function gcx(x) { var k = Math.floor((x - GX0) / GS); return k < 0 ? 0 : k >= GNX ? GNX - 1 : k; }
    function gcz(z) { var k = Math.floor((z - GZ0) / GS); return k < 0 ? 0 : k >= GNZ ? GNZ - 1 : k; }
    function buildGrid() {
      GHEAD.fill(-1); if (GNEXT.length < C.length) GNEXT = new Int32Array(C.length + 64);
      for (var i = 0; i < C.length; i++) { var c = C[i]; if (c.fall) continue; var k = gcx(c.x) + GNX * gcz(c.z); GNEXT[i] = GHEAD[k]; GHEAD[k] = i; }
    }
    function neighList(c) {   // まわり 3×3 のます目のメダルの番号を NB に入れて 数を返す
      var gx = gcx(c.x), gz = gcz(c.z), n = 0, a, b;
      for (a = gx - 1; a <= gx + 1; a++) { if (a < 0 || a >= GNX) continue; for (b = gz - 1; b <= gz + 1; b++) { if (b < 0 || b >= GNZ) continue; for (var j = GHEAD[a + GNX * b]; j >= 0; j = GNEXT[j]) { if (n >= NB.length) { var nb2 = new Int32Array(NB.length * 2); nb2.set(NB); NB = nb2; } NB[n++] = j; } } }
      return n;
    }
    function rad(c) { return c.k === 1 ? BALLR : c.k === 2 ? GEMR : R; }
    var gotRun = 0, payQ = 0, lostN = 0, wallT = 0, feverT = 0, rushT = 0, rushAcc = 0;
    function step(dt) {
      pzPh += dt * TAU / (feverT > 0 ? 2.6 : 4.2); var npz = -9 + 2.6 * (1 - Math.cos(pzPh)), dpz = npz - pz; pz = npz;
      var i, k, nn, c, r;
      for (i = 0; i < C.length; i++) { c = C[i]; if (c.fall) continue; if (c.t === 1) c.z += dpz; }
      var wallOn = wallT > 0;
      for (var it = 0; it < 3; it++) {
        buildGrid();
        for (i = 0; i < C.length; i++) {
          var a = C[i]; if (a.fall) continue;
          nn = neighList(a); var ra = rad(a);
          for (k = 0; k < nn; k++) {
            var j = NB[k]; if (j <= i) continue; var b = C[j]; if (b.fall || b.t !== a.t) continue;
            if (!a.big && !b.big && a.L !== b.L) continue;
            var dx = b.x - a.x, dz = b.z - a.z, d2 = dx * dx + dz * dz, rr = ra + rad(b) - 0.02; if (d2 >= rr * rr || d2 < 1e-8) continue;
            var d = Math.sqrt(d2), o = (rr - d), nx = dx / d, nz = dz / d, wa = a.big ? 0.25 : 0.5, wb = b.big ? 0.25 : 0.5;
            if (a.big && b.big) { wa = wb = 0.5; }
            a.x -= nx * o * wa * 1.02; a.z -= nz * o * wa * 1.02; b.x += nx * o * wb * 1.02; b.z += nz * o * wb * 1.02;
            if (o > 0.55 && !a.big && !b.big && a.t === 0 && a.L === 0 && b.L === 0 && Math.random() < 0.06) { var up = a.z < b.z ? b : a; up.L = 1; }   // 押されて 重なる
          }
        }
        for (i = 0; i < C.length; i++) {
          c = C[i]; if (c.fall) continue; r = rad(c);
          if (c.t === 1) { if (c.z < ZW + r) c.z = ZW + r; if (c.z > pz) { c.t = 0; c.y = DECK; c.L = c.big ? 0 : 1; } }
          else if (c.z < pz + r) c.z = pz + r;
          if (c.t === 1 || c.z < P.sideZ || wallOn) { if (c.x < -FW + r) c.x = -FW + r; if (c.x > FW - r) c.x = FW - r; }
        }
      }
      buildGrid();
      for (i = 0; i < C.length; i++) {
        c = C[i]; if (c.fall || c.L !== 1 || c.big) continue; var sup = 0;
        nn = neighList(c);
        for (k = 0; k < nn; k++) { var b2 = C[NB[k]]; if (b2.L === 0 && b2.t === c.t && !b2.fall) { var dx2 = b2.x - c.x, dz2 = b2.z - c.z; if (dx2 * dx2 + dz2 * dz2 < 1.7 * 1.7) { sup++; break; } } }
        if (sup === 0) c.L = 0;
      }
      for (i = 0; i < C.length; i++) {
        c = C[i]; if (c.fall) continue;
        if (c.t === 0 && c.z > ZF) { c.fall = 1; c.ft = 0; if (c.k === 1) orbFromField(c.x); else if (c.k === 2) gemOut(c); else coinOut(c); }
        else if (c.t === 0 && (c.x < -FW - 0.2 || c.x > FW + 0.2)) { c.fall = 2; c.ft = 0; c.lost = 1; lostN++; ST.lost += c.big ? 0 : VAL[c.tr]; }
      }
      for (i = C.length - 1; i >= 0; i--) { c = C[i]; if (c.fall) { c.ft += dt; if (c.ft > 0.6) { if (c.fall === 1 && !c.big) trayAdd(c); C.splice(i, 1); } } else if (c.y > 0) c.y = Math.max(0, c.y - dt * 9); }
    }
    var avN = 0, avT = 0, avOn = false, shakeT = 0;
    function shake(s) { if (!SIM) shakeT = Math.max(shakeT, s); }
    function coinOut(c) {
      var v = VAL[c.tr]; payQ += v;
      if (!SIM) { avN += v; avT = 0.9; if (!avOn && avN >= 12) { avOn = true; bigText('ザザーッ! なだれ!', 1.3); shake(0.3); sfx('win'); vib(30); } }
      if (!c.tr) { ST.front++; return; }
      ST.color += v;
      if (c.tr === 1) { REC.silver++; ST.silver++; popNum('+5', c.x, 0.6, ZF + 0.8, 1); }
      else { if (c.tr === 2) { REC.gold++; ST.gold++; } else { REC.rainbow++; ST.rainbow++; } popNum('+' + v, c.x, 0.8, ZF + 0.8, c.tr); bigText((c.tr === 3 ? '🌈 にじのメダル ' : '金のメダル ') + v + ' 枚!', 1.8); sfx('big'); shake(c.tr === 3 ? 0.6 : 0.3); vib(c.tr === 3 ? 90 : 40); confetti(c.tr === 3 ? 80 : 40, c.x, 0.5, ZF); flashT = c.tr === 3 ? 0.9 : 0.5; rec(v); }
    }
    // 受け皿(落ちたメダルが たまっていく。見た目だけ)
    var TR = [], TRH = [];
    for (var th = 0; th < 24; th++) TRH.push(0);
    function trayAdd(c) {
      if (SIM) return;
      var x = Math.max(-TRX + 0.9, Math.min(TRX - 0.9, c.x + rnd(-1.2, 1.2))), z = rnd(TRZ0 + 0.6, TRZ1 - 0.5), cell = Math.min(23, Math.max(0, Math.floor((x + TRX) / (TRX * 2) * 8))) * 3 + Math.min(2, Math.floor((z - TRZ0) / (TRZ1 - TRZ0) * 3));
      var h = TRH[cell]; TRH[cell] = Math.min(6, h + 1);
      TR.push({ x: x, z: z, y: TRY + LAYER / 2 + Math.min(5, h) * LAYER * 0.8, ry: rnd(0, TAU), rx: rnd(-0.12, 0.12), tr: c.tr, cell: cell, t: 0 });
      if (TR.length > TRAYN) { var o = TR.shift(); TRH[o.cell] = Math.max(0, TRH[o.cell] - 1); }
    }
    // ---------------- 投げる・降る ----------------
    var aim = 0, holding = false, auto = false, thrT = 0, FLY = [], gateX = 0, Tg = 0, rainQPend = [];
    function throwOne() {
      if (!ctx.spend(1)) { var nw = Date.now(); if (!(nw - (throwOne.noT || 0) < 1500)) { throwOne.noT = nw; bigText('メダルが たりません', 1.4); sfx('lose'); } auto = false; A.classList.remove('on'); return; }   // 押しつづけても 1.5秒に1回だけ知らせる
      SV.total++; ST.thrown++; sfx('drop');
      var x = aim + rnd(-0.4, 0.4);
      FLY.push({ sx: x, sy: DECK + WALLH + 3, sz: ZW - 2, x1: x, z1: rnd(-14.5, -10.5), t: 0, T: 0.75, chk: false, tr: 0, th: 1 });
    }
    function flyStep(dt) {
      for (var i = FLY.length - 1; i >= 0; i--) {
        var f = FLY[i]; f.t += dt; var k = Math.min(1, f.t / f.T);
        f.x = f.sx + (f.x1 - f.sx) * k; f.z = f.sz + (f.z1 - f.sz) * k; f.y = f.sy + (DECK + 0.6 - f.sy) * k * k + (f.th ? 2.5 : 2.2) * Math.sin(Math.PI * k);
        if (!f.chk && f.y < DECK + WALLH + 1.6) { f.chk = true; if (Math.abs(f.x - gateX) < 1.25) { f.hit = true; f.sx = f.x1 = gateX; addStock(); } }
        if (k >= 1) {
          FLY.splice(i, 1); var c = add(f.x1, f.z1, f.z1 < pz ? 1 : 0, 0, 0, f.tr);
          if (c) c.y = 0.6; else pay(f.th ? 1 : VAL[f.tr], 'プッシャー', 'over');
          if (!f.rain || Math.random() < 0.35) sfx('coin');
        }
      }
    }
    var rainQ = rainQPend, rainAcc = 0;
    function rollTier(b) { var r = Math.random(); if (r < P.tRain * b) return 3; if (r < P.tGold * b) return 2; if (r < P.tSil * b) return 1; return 0; }
    function queueRain(n, b, force) { for (var i = 0; i < n; i++) rainQ.push(typeof force === 'number' && i === 0 ? force : rollTier(b || 1)); }
    function rainStep(dt) {
      if (!rainQ.length) { rainAcc = 0; return; }
      rainAcc += dt;
      while (rainAcc > 0.055 && rainQ.length) {
        rainAcc -= 0.055; var tr = rainQ.shift(), s = Math.random() < 0.5 ? -1 : 1; ST.rainN++;
        FLY.push({ sx: s * rnd(3.4, 4.4), sy: UP + 15.9, sz: -13.4, x1: Math.max(-FW + 1.5, Math.min(FW - 1.5, s * rnd(1, 9))), z1: rnd(-14, -2.5), t: 0, T: rnd(0.7, 0.95), chk: true, tr: tr, rain: 1 });
      }
    }
    var LATER = [];
    function later(sec, fn) { LATER.push({ t: sec, fn: fn }); }
    function laterStep(dt) { for (var i = LATER.length - 1; i >= 0; i--) { LATER[i].t -= dt; if (LATER[i].t <= 0) { var f = LATER[i].fn; LATER.splice(i, 1); f(); } } }
    var got = 0;
    function pay(n, why, key) { if (n <= 0) return; ctx.pay(n, why); got += n; if (key) ST[key] += n; }
    function rec(v) { if (v > REC.big) REC.big = v; SV.best = REC.big; }
    // ---------------- スロット(上の画面) ----------------
    var SYM = ['7', '🪙', '🔮', '🌙', '⭐', '💎'], reels = [{ p: 0, v: 0, stop: -1 }, { p: 0, v: 0, stop: -1 }, { p: 0, v: 0, stop: -1 }];
    var spin = null, chance = 0, mode = 'slot', jpc = null, bon = null, stageFlash = 0, scDirty = true, jpWait = [], jpHold = 0;
    var stock = Math.max(0, Math.min(9, SV.stock | 0)), stage = Math.max(0, Math.min(2, SV.stage | 0));
    var chkFlash = 0, flashT = 0;
    (function () {   // 前に閉じたときの とちゅうのものを もどす
      var pd = SV.pend; if (!pd || typeof pd !== 'object') return;
      if (pd.jp && pd.jp.length) for (var i = 0; i < pd.jp.length && i < 9; i++) { var k = pd.jp[i] | 0; jpWait.push(k >= 0 && k <= 2 ? k : -1); }
      if (pd.spin) stock = Math.min(9, stock + 1);
      SV.pendBon = (pd.bon | 0) >= 0 && (pd.bon | 0) <= 2 && pd.bon !== -1 ? pd.bon | 0 : -1;
      if (pd.rain && pd.rain.length) for (i = 0; i < pd.rain.length && i < 400; i++) { var tr = pd.rain[i] | 0; rainQPend.push(tr >= 0 && tr <= 3 ? tr : 0); }
      if (pd.tm && pd.tm.length === 4) SV.pendTm = pd.tm;
      SV.pend = null;
    })();
    function addStock() { if (stock < 9) { stock++; sfx('click'); scDirty = true; } chkFlash = 0.5; }
    function pickSpin() {
      var r = Math.random(), b = chance > 0 ? P.boost : 1, a = 0;
      a += P.seven * b; if (r < a) return 0;
      a += P.ball * b; if (r < a) return 2;
      a += P.rain * b; if (r < a) return 1;
      a += P.star * b; if (r < a) return 4;
      a += P.gem * b; if (r < a) return 5;
      a += P.chance; if (r < a && chance <= 0) return 3;
      return -1;
    }
    function startSpin() {
      stock--; ST.spins++; var res = pickSpin(), st;
      if (res >= 0) st = [res, res, res];
      else { var a = Math.floor(Math.random() * 6), b = Math.floor(Math.random() * 6), c = Math.floor(Math.random() * 6); if (Math.random() < 0.18) { b = a; c = (a + 1 + Math.floor(Math.random() * 5)) % 6; } if (a === b && b === c) c = (c + 1) % 6; st = [a, b, c]; }
      var reach = st[0] === st[1];
      spin = { t: 0, res: res, st: st, reach: reach, dur: [1.0, 1.5, reach ? 3.0 : 2.0], done: [false, false, false] };
      reels.forEach(function (r) { r.v = 22; r.stop = -1; });
      sfx('spin'); if (chance > 0) chance--;
    }
    function spinStep(dt) {
      if (!spin) { if (stock > 0) startSpin(); return; }
      spin.t += dt; scDirty = true;
      for (var i = 0; i < 3; i++) {
        var r = reels[i];
        if (!spin.done[i]) { r.p += r.v * dt * (i === 2 && spin.reach && spin.t > 2.0 ? 0.35 : 1); if (spin.t > spin.dur[i]) { spin.done[i] = true; r.p = spin.st[i] + 6 * Math.ceil(r.p / 6) + 0.18; r.stop = spin.st[i]; sfx('stop'); if (i === 1 && spin.reach) sfx('tease'); } }
        else r.p += (Math.round(r.p) - r.p) * Math.min(1, dt * 14);
      }
      if (spin.done[2] && spin.t > spin.dur[2] + 0.4) { var res = spin.res; spin = null; prize(res); }
    }
    function placeBig(k) { var b = add(rnd(-6, 6), rnd(ZW + 3, -12.5), 1, 0, k, 0); if (b) b.y = 4; return b; }
    function prize(res) {
      if (res === 1) { bigText('🪙 メダルが 降る!', 1.6); sfx('win'); queueRain(10, P.coinB); }
      else if (res === 2) { bigText('🔮 光の玉!', 1.6); sfx('ball'); placeBig(1); }
      else if (res === 3) { bigText('🌙 チャンス!', 1.6); sfx('win'); chance = 10; }
      else if (res === 0) { bigText('7 7 7  段階 +1', 1.8); sfx('big'); queueRain(5, 1.5); stageUp(); }
      else if (res === 4) { startBonus(-1); }
      else if (res === 5) { bigText('💎 宝石が 出た!', 1.6); sfx('ball'); placeBig(2); }
      scDirty = true;
    }
    function stageUp() { stage++; stageFlash = 1.4; vib(40); if (stage >= 3) { stage = 0; reqJP(-1, 1.4); } scDirty = true; }
    // ボーナス(⭐): 横の壁・メダルラッシュ・フィーバー
    var BON = [['横の壁', '横に こぼれない'], ['メダルラッシュ', 'メダルが 降りつづく'], ['フィーバー', '押し台が 速くなる']];
    function startBonus(k) { bon = { t: 0, k: k >= 0 ? k : Math.floor(Math.random() * 3), T: 2.4 }; mode = 'bonus'; sfx('tease'); scDirty = true; }
    function bonusStep(dt) {
      bon.t += dt; scDirty = true;
      if (bon.t > bon.T && !bon.done) {
        bon.done = true; var k = bon.k; sfx('big'); vib(40);
        if (k === 0) { wallT = 25; bigText('横の壁! 25秒', 1.8); }
        else if (k === 1) { rushT = P.rushSec; rushAcc = 0; bigText('メダルラッシュ!', 1.8); }
        else { feverT = 20; bigText('フィーバー! 20秒', 1.8); }
      }
      if (bon.t > bon.T + 1.1) { bon = null; mode = 'slot'; }
    }
    // JP チャンス(ミニから始まって 昇格する)
    // 2026-12-06: ミニ 50→80・メジャー 300→400(早送り 24時間ぶんで もどる割合が 約93% と 低めだったので 約95% へ)
    var JPS = [['ミニ', 80, 78], ['メジャー', 400, 19.5], ['グランド', 0, 2.5]];
    function reqJP(k, hold) { jpWait.push(k); if (hold) jpHold = Math.max(jpHold, hold); }
    function startJP(force) {
      ST.jps++; var k = 0;
      if (force >= 0) k = force; else { var r = Math.random() * 100; for (; k < 2; k++) { r -= JPS[k][2]; if (r < 0) break; } }
      jpc = { t: 0, k: k, lv: 0, up: 0, T: 1.8 + 2.1 * k + 1.5 }; mode = 'jp'; sfx('jp'); bigText('JP チャンス!', 2.0); vib(60); scDirty = true;
    }
    function jpStep(dt) {
      jpc.t += dt; scDirty = true; jpc.up -= dt;
      var lv = jpc.t < 1.8 ? 0 : Math.min(jpc.k, Math.floor((jpc.t - 1.8) / 2.1) + 1);
      if (lv > jpc.lv) { jpc.lv = lv; jpc.up = 1.2; bigText(JPS[lv][0] + ' に 昇格!', 1.6); sfx('big'); vib(70); shake(0.35 + 0.2 * lv); confetti(40, 0, UP + 14, -13, 0.8); flashT = 0.5; }
      if (jpc.t > jpc.T && !jpc.done) {
        jpc.done = true; var J = JPS[jpc.k], v = J[1]; if (jpc.k === 2) { v = ctx.jp.win(); REC.grand++; }
        jpc.v = v; REC.jp++; pay(v, 'プッシャー JP ' + J[0], 'jp'); bigText(J[0] + ' JP  ' + v + ' 枚!', 3.2); sfx('jp'); vib(140);
        queueRain(Math.min(40, 10 + Math.floor(v / 25)), P.jpB); rec(v); confetti(150, 0, UP + 12, -8, 1.3); flashT = 1.2; shake(0.9);
      }
      if (jpc.t > jpc.T + 3.4) { jpc = null; mode = 'slot'; }
    }
    // ---------------- 光の玉 → らせんの坂 → ためる皿 → 光の盤 ----------------
    var dishN = Math.max(0, Math.min(9, SV.orbs | 0)), LIFT = [], REL = null, DB = [], ttAng = 0, dishAng = 0, ttForce = [];
    var LIFT_T = 3.45;
    function orbFromField(x) { ST.balls++; sfx('ball'); bigText('🔮 光の玉が 上へ!', 1.4); LIFT.push({ t: 0, x0: x }); }
    function gemOut(c) { pay(P.gemPay, 'プッシャー 宝石', 'gem'); rec(P.gemPay); bigText('💎 宝石ボーナス ' + P.gemPay + '枚 + 光の玉', 2.0); sfx('big'); vib(60); popNum('+' + P.gemPay, c.x, 1.2, ZF + 0.8, 2); confetti(60, c.x, 0.5, ZF); flashT = 0.6; shake(0.3); LIFT.push({ t: -0.3, x0: c.x }); }
    function newDiscBall() {
      var r = Math.random(), kind, k, f = ttForce.shift();
      if (f) { kind = f[0]; k = f[1]; }
      else if (r < P.ttJP) { kind = 2; k = 0; } else if (r < P.ttJP + P.ttIn) { kind = 1; k = Math.floor(Math.random() * 6); } else { kind = 0; k = Math.floor(Math.random() * 12); }
      return { ph: 0, t: 0, kind: kind, k: k, a: kind === 0 ? outA(k) : kind === 1 ? inA(k) : 0, rk: kind === 0 ? OUT_R : kind === 1 ? IN_R : 0, T: rnd(5.0, 6.4), lx: 0, ly: 0, lz: 0, sc: 1 };
    }
    function orbStep(dt) {
      ttAng += dt * TTW; dishAng += dt * (REL ? 7 : 0.8);
      for (var i = LIFT.length - 1; i >= 0; i--) { var l = LIFT[i]; l.t += dt; if (l.t > LIFT_T) { LIFT.splice(i, 1); dishN = Math.min(9, dishN + 1); sfx('click'); scDirty = true; if (dishN < 3) bigText('光の玉 ' + dishN + ' / 3', 1.2); } }
      if (!REL && dishN >= 3 && !DB.length) { REL = { t: 0, sent: 0 }; ST.rel++; bigText('光の盤へ!', 1.8); sfx('tease'); vib(50); }
      if (REL) { REL.t += dt; while (REL.sent < 3 && REL.t > 0.9 + REL.sent * 1.1) { REL.sent++; dishN--; DB.push(newDiscBall()); sfx('reel'); } if (REL.sent >= 3) REL = null; }
      for (i = DB.length - 1; i >= 0; i--) if (discBall(DB[i], dt)) DB.splice(i, 1);
      for (i = 0; i < POCKG.length; i++) if (POCKG[i].t > 0) POCKG[i].t -= dt;
    }
    function discBall(b, dt) {
      b.t += dt; var u, r, psi;
      if (b.ph === 0) { if (b.t > 0.55) { b.ph = 1; b.t = 0; b.psi0 = PHE + ttAng; b.psiT = b.a + TAU * Math.floor((b.psi0 - 4 * Math.PI - b.a) / TAU); } return false; }
      if (b.ph === 1) {
        u = Math.min(1, b.t / b.T); var e = 1 - Math.pow(1 - u, 2.4); psi = b.psi0 + (b.psiT - b.psi0) * e;
        var rim0 = TTR - 0.42; r = u < 0.42 ? rim0 : rim0 + (b.rk - rim0) * smooth((u - 0.42) / 0.58);
        if (u > 0.42) r += 0.32 * Math.sin(u * 52) * (1 - u) * (1 - u);
        r = Math.max(0, r); var phi = psi - ttAng;
        b.lx = Math.cos(phi) * r; b.lz = Math.sin(phi) * r; b.ly = bowlH(r) + 0.42 + Math.abs(Math.sin(u * 34)) * 0.28 * (1 - u) * (1 - u);
        if (u >= 1) { b.ph = 2; b.t = 0; ttLand(b); }
        return false;
      }
      var phi2 = b.a - ttAng; r = b.rk;
      b.lx = Math.cos(phi2) * r; b.lz = Math.sin(phi2) * r;
      if (b.kind === 2) { b.ly = bowlH(0) + 0.42 - Math.min(1, b.t / 0.6) * 1.4; b.sc = Math.max(0, 1 - b.t / 0.6); return b.t > 0.7; }
      b.ly = bowlH(r) + 0.2 - (b.t > 1.4 ? (b.t - 1.4) * 1.8 : 0); b.sc = b.t > 1.4 ? Math.max(0, 1 - (b.t - 1.4) / 0.4) : 1;
      return b.t > 1.8;
    }
    function smooth(x) { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); }
    function ttLand(b) {
      var gl = POCKG[0]; for (var i = 1; i < POCKG.length; i++) if (POCKG[i].t < gl.t) gl = POCKG[i];
      gl.t = 1.8; gl.a = b.a; gl.r = b.rk; gl.kind = b.kind;
      v4a.set(b.lx, b.ly, b.lz).applyMatrix4(TTm); var wx = v4a.x, wy = v4a.y, wz = v4a.z;
      if (b.kind === 2) { ST.ttJP++; bigText('まん中の穴! JP チャンス', 2.0); sfx('jp'); vib(100); confetti(80, wx, wy, wz + 2, 0.9); flashT = 0.8; reqJP(-1); return; }
      var v = b.kind === 0 ? P.outV[b.k] : P.inV[b.k];
      if (v === 'S') { bigText('光の盤  段階 +1', 1.6); sfx('big'); stageUp(); queueRain(8, 1.5); popNum('段階+1', wx, wy, wz, 2); return; }
      var rn = Math.min(P.ttRainMax, Math.round(v * P.ttRainF)); pay(v - rn, 'プッシャー 光の盤', 'tt'); queueRain(rn, b.kind ? 2 : 1.2);
      bigText('光の盤 ' + v + ' 枚!', 1.6); popNum('+' + v, wx, wy, wz, b.kind ? 2 : 0); sfx(b.kind ? 'big' : 'win'); vib(b.kind ? 50 : 20); rec(v);
      if (b.kind) { confetti(50, wx, wy, wz + 2, 0.8); flashT = 0.4; }
    }
    function liftPos(l, out) {
      var t = Math.max(0, l.t), u;
      if (t < 0.9) { u = t / 0.9; var a0 = (1 - u) * (1 - u), a1 = 2 * u * (1 - u), a2 = u * u; helixP(0, v4a, HR, 0.32); return out.set(a0 * l.x0 + a1 * -13.4 + a2 * v4a.x, a0 * -0.4 + a1 * 10 + a2 * v4a.y, a0 * (ZF + 0.8) + a1 * -3 + a2 * v4a.z); }
      if (t < 3.1) return helixP((t - 0.9) / 2.2, out, HR, 0.32);
      u = Math.min(1, (t - 3.1) / 0.35); helixP(1, v4a, HR, 0.32); var ex = DISH.position.x, ey = DISH.position.y + 0.3, ez = DISH.position.z;
      return out.set(v4a.x + (ex - v4a.x) * u, v4a.y + (ey - v4a.y) * u + Math.sin(u * Math.PI) * 0.8, v4a.z + (ez - v4a.z) * u);
    }
    // ---------------- 画面を描く ----------------
    var symCan = document.createElement('canvas'); symCan.width = 160; symCan.height = 160 * 6; (function () {
      var g = symCan.getContext('2d');
      for (var i = 0; i < 6; i++) {
        var y = i * 160 + 80; g.save(); g.translate(80, y);
        if (i === 0) { g.font = '900 120px "Hiragino Mincho ProN", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; var gr = g.createLinearGradient(0, -60, 0, 60); gr.addColorStop(0, '#fff2b8'); gr.addColorStop(0.5, '#f0b030'); gr.addColorStop(1, '#a8601a'); g.lineWidth = 8; g.strokeStyle = '#5a1020'; g.strokeText('7', 0, 6); g.fillStyle = gr; g.fillText('7', 0, 6); }
        else { g.font = '96px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(SYM[i], 0, 6); }
        g.restore();
      }
    })();
    function txt(g, s, x, y, font, col, al) { g.font = font; g.fillStyle = col; g.textAlign = al || 'center'; g.textBaseline = 'middle'; g.fillText(s, x, y); }
    function drawScreen(t) {
      var g = sg, W = SCW, H = SCH, i;
      var gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#1b2558'); gr.addColorStop(1, '#070b20'); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      g.strokeStyle = '#e3c27a'; g.lineWidth = 6; g.strokeRect(8, 8, W - 16, H - 16);
      // JP の板
      var jl = mode === 'jp' && jpc ? jpc.lv : -1;
      for (i = 0; i < 3; i++) {
        var x = 26 + i * 328, w = 316, on = jl === i, pul = on ? 0.5 + 0.5 * Math.sin(t * 10) : 0;
        g.fillStyle = on ? (i === 2 ? 'rgb(' + Math.round(150 + 80 * pul) + ',40,60)' : 'rgb(40,' + Math.round(70 + 60 * pul) + ',150)') : (i === 2 ? '#5a1020' : '#121a40'); g.fillRect(x, 20, w, 64);
        g.strokeStyle = on ? '#fff6dc' : (i === 2 ? '#ffd27a' : '#c9a04a'); g.lineWidth = on ? 5 : 3; g.strokeRect(x, 20, w, 64);
        txt(g, JPS[i][0], x + 14, 52, '22px "Hiragino Sans", sans-serif', '#c8c0aa', 'left');
        txt(g, i === 2 ? String(Math.floor(ctx.jp.get())) : String(JPS[i][1]), x + w - 14, 54, 'bold 40px "Hiragino Mincho ProN", serif', i === 2 ? '#ffe9a8' : '#f3d98a', 'right');
      }
      if (mode === 'slot') {
        for (i = 0; i < 3; i++) {
          var x0 = 268 + i * 168, y0 = 100, rw = 152, rh = 220; g.fillStyle = '#f6efe0'; g.fillRect(x0, y0, rw, rh);
          g.save(); g.beginPath(); g.rect(x0, y0, rw, rh); g.clip();
          var p = reels[i].p, base = Math.floor(p), off = p - base;
          for (var k = -1; k <= 2; k++) { var s = ((base + k) % 6 + 6) % 6, yy = y0 + rh / 2 - 64 + (k - off) * 132; g.drawImage(symCan, 0, s * 160, 160, 160, x0 + 12, yy, 128, 128); }
          var sh = g.createLinearGradient(0, y0, 0, y0 + rh); sh.addColorStop(0, 'rgba(0,0,20,.55)'); sh.addColorStop(0.25, 'rgba(0,0,20,0)'); sh.addColorStop(0.75, 'rgba(0,0,20,0)'); sh.addColorStop(1, 'rgba(0,0,20,.55)'); g.fillStyle = sh; g.fillRect(x0, y0, rw, rh);
          g.restore(); g.strokeStyle = '#c9a04a'; g.lineWidth = 5; g.strokeRect(x0, y0, rw, rh);
        }
        g.strokeStyle = spin && spin.reach && spin.done[1] ? 'rgba(255,90,120,' + (0.5 + 0.5 * Math.sin(t * 20)) + ')' : 'rgba(255,210,122,.6)'; g.lineWidth = 4; g.beginPath(); g.moveTo(256, 210); g.lineTo(W - 256, 210); g.stroke();
        // 左: 段階と 光の玉
        txt(g, '段階', 132, 118, 'bold 24px "Hiragino Sans", sans-serif', '#e3c27a');
        for (i = 0; i < 3; i++) { var lit = i < stage || (stageFlash > 0 && i === stage - 1 && Math.sin(t * 30) > 0); g.beginPath(); g.arc(72 + i * 60, 164, 22, 0, TAU); g.fillStyle = lit ? '#ffd27a' : '#2a3060'; g.fill(); g.strokeStyle = '#e3c27a'; g.lineWidth = 2; g.stroke(); }
        txt(g, '光の玉', 132, 226, 'bold 24px "Hiragino Sans", sans-serif', '#9fe8ff');
        for (i = 0; i < 3; i++) { g.beginPath(); g.arc(72 + i * 60, 272, 20, 0, TAU); g.fillStyle = i < dishN ? '#bff4ff' : '#1e2650'; g.fill(); g.strokeStyle = '#7ad8ff'; g.lineWidth = 2; g.stroke(); }
        if (dishN > 3) txt(g, '+' + (dishN - 3), 236, 272, 'bold 22px "Hiragino Sans", sans-serif', '#bff4ff', 'left');
        // 右: いま起きていること
        var L = [];
        if (chance > 0) L.push(['🌙 チャンス', 'あと ' + chance + ' 回', '#ffd27a']);
        if (wallT > 0) L.push(['横の壁', Math.ceil(wallT) + ' 秒', '#7ae0ff']);
        if (rushT > 0) L.push(['ラッシュ', Math.ceil(rushT) + ' 秒', '#ffe9a8']);
        if (feverT > 0) L.push(['フィーバー', Math.ceil(feverT) + ' 秒', '#ff8a7a']);
        if (DB.length) L.push(['光の盤', 'まわっています', '#bff4ff']);
        if (!L.length) { txt(g, 'きろく', 892, 130, 'bold 22px "Hiragino Sans", sans-serif', '#c8c0aa'); txt(g, REC.big + ' 枚', 892, 172, 'bold 34px "Hiragino Mincho ProN", serif', '#f3d98a'); txt(g, '金 ' + REC.gold + '  にじ ' + REC.rainbow, 892, 222, '20px "Hiragino Sans", sans-serif', '#c8c0aa'); }
        for (i = 0; i < L.length && i < 4; i++) { txt(g, L[i][0], 892, 122 + i * 56, 'bold 22px "Hiragino Sans", sans-serif', L[i][2]); txt(g, L[i][1], 892, 146 + i * 56, '18px "Hiragino Sans", sans-serif', '#e8e0cc'); }
      } else if (mode === 'bonus' && bon) {
        var kb = Math.min(1, bon.t / bon.T), eb = 1 - Math.pow(1 - kb, 3), idx = bon.done ? bon.k : (kb >= 1 ? bon.k : (Math.floor(eb * 14) + bon.k + 1) % 3);
        if (!bon.done && kb > 0.93) idx = bon.k;
        txt(g, '⭐ ボーナス', W / 2, 116, 'bold 30px "Hiragino Mincho ProN", serif', '#ffe9a8');
        for (i = 0; i < 3; i++) { var bx = 92 + i * 290, onb = idx === i; g.fillStyle = onb ? ['#1f6a8a', '#8a6a1f', '#8a2a2a'][i] : '#141c44'; g.fillRect(bx, 150, 260, 170); g.strokeStyle = onb ? '#fff6dc' : '#3a4580'; g.lineWidth = onb ? 6 : 2; g.strokeRect(bx, 150, 260, 170);
          txt(g, BON[i][0], bx + 130, 212, 'bold 34px "Hiragino Mincho ProN", serif', onb ? '#fff' : '#8088b0'); txt(g, BON[i][1], bx + 130, 270, '22px "Hiragino Sans", sans-serif', onb ? '#fff6dc' : '#6a70a0'); }
      } else if (mode === 'jp' && jpc) {
        txt(g, 'JP チャンス', W / 2, 118, 'bold 34px "Hiragino Mincho ProN", serif', '#ffe9a8');
        for (i = 0; i < 3; i++) {
          var jx = 100 + i * 300, onj = jpc.lv === i, past = i < jpc.lv, sc = onj && jpc.up > 0 ? 1 + 0.12 * Math.sin(jpc.up * 18) : 1;
          g.save(); g.translate(jx + 115, 236); g.scale(sc, sc);
          g.fillStyle = onj ? ['#2a58a2', '#b5523b', '#c9902a'][i] : (past ? '#2a2f55' : '#141c44'); g.fillRect(-115, -82, 230, 164); g.strokeStyle = onj ? '#fff6dc' : '#3a4580'; g.lineWidth = onj ? 6 : 2; g.strokeRect(-115, -82, 230, 164);
          txt(g, JPS[i][0], 0, -26, 'bold 38px "Hiragino Mincho ProN", serif', onj ? '#fff' : '#8088b0'); txt(g, i === 2 ? String(Math.floor(ctx.jp.get())) : String(JPS[i][1]), 0, 36, 'bold 32px "Hiragino Sans", sans-serif', onj ? '#fff6dc' : '#6a70a0');
          g.restore();
          if (i < 2) txt(g, '▶', jx + 265, 236, 'bold 30px sans-serif', i < jpc.lv ? '#ffd27a' : '#3a4580');
        }
        if (jpc.up > 0) txt(g, '昇格!', W / 2, 342, '900 40px "Hiragino Mincho ProN", serif', 'rgba(255,233,168,' + Math.min(1, jpc.up) + ')');
        if (jpc.done) { g.fillStyle = 'rgba(255,214,120,' + (0.25 + 0.25 * Math.sin(t * 12)) + ')'; g.fillRect(12, 96, W - 24, 250); txt(g, jpc.v + ' 枚!', W / 2, 232, '900 72px "Hiragino Mincho ProN", serif', '#fff6dc'); }
      }
      // 下: チャッカー
      txt(g, 'チャッカー', W - 236, 390, '20px "Hiragino Sans", sans-serif', '#c8c0aa', 'right');
      for (i = 0; i < 9; i++) { g.fillStyle = i < stock ? '#7ad8ff' : '#1e2650'; g.fillRect(W - 222 + i * 21, 378, 16, 24); }
      txt(g, 'メダルは 島の中だけの 遊びのメダルです', 30, 390, '18px "Hiragino Sans", sans-serif', '#6a70a0', 'left');
      scTex.needsUpdate = true;
    }
    // ---------------- 見た目の更新 ----------------
    var m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), s4 = new THREE.Vector3(1, 1, 1), p4 = new THREE.Vector3(), col = new THREE.Color(), sv = new THREE.Vector3();
    var BALLS = [], GEMS = [];
    function tierCol(tr, t, i) { if (tr === 3) { col.setHSL((t * 0.4 + i * 0.13) % 1, 0.95, 0.62); col.multiplyScalar(1.6); } else col.setRGB(TCOL[tr][0], TCOL[tr][1], TCOL[tr][2]); return col; }
    function draw(t, dt) {
      pushG.position.z = pz;
      if (feverT > 0) { var fp = 0.5 + 0.5 * Math.sin(t * 14); bandMat.emissive.setRGB(0.6 * fp + 0.2, 0.12 * fp, 0.05); } else bandMat.emissive.setRGB(0.13, 0.08, 0);
      var n = 0, h = 0, near = 0, i, c;
      for (i = 0; i < C.length; i++) {
        c = C[i]; if (c.big) continue;
        var y = (c.t === 1 ? DECK : 0) + LAYER / 2 + c.L * LAYER * 0.9 + c.y, x = c.x, z = c.z, rx = c.rx;
        if (c.fall) { var k = c.ft / 0.6; if (c.lost) { x += (x > 0 ? 1 : -1) * k * 1.5; y -= k * k * 8; } else { z += k * 2.4; y += k * (TRY + 0.2 - y) * k; } rx += k * 2.4; }
        e4.set(rx, c.ry, 0); q4.setFromEuler(e4); p4.set(x, y, z); m4.compose(p4, q4, s4); coinIM.setMatrixAt(n, m4);
        tierCol(c.tr, t, i);
        if (!c.tr && !c.fall && c.t === 0 && z > ZF - 1.3) { var ed = 0.1 + 0.08 * Math.sin(t * 10 + i); col.r += ed; col.g += ed * 0.8; col.b += ed * 0.3; }
        coinIM.setColorAt(n, col); n++;
        if (c.tr && !c.fall && h < HALON) {
          var hs = c.tr === 1 ? 2.4 + 0.5 * Math.max(0, Math.sin(t * 7 + i * 3)) : c.tr === 2 ? 3.3 + 0.5 * Math.sin(t * 5 + i) : 4.0 + 0.7 * Math.sin(t * 6 + i);
          sv.set(hs, 1, hs); p4.set(x, y + LAYER * 0.5, z); q4.identity(); m4.compose(p4, q4, sv); haloIM.setMatrixAt(h, m4);
          if (c.tr === 1) col.setRGB(0.55, 0.75, 1.0); else if (c.tr === 2) col.setRGB(0.95, 0.7, 0.18); else { col.setHSL((t * 0.5 + i * 0.2) % 1, 1, 0.55); }
          haloIM.setColorAt(h, col); h++;
          if (c.tr >= 2 && c.t === 0 && z > ZF - 3.4 && c.tr > near) near = c.tr;
        }
      }
      for (i = 0; i < FLY.length && n < NINST - TRAYN; i++) {
        var f = FLY[i]; e4.set(f.t * 9, f.rain ? f.t * 5 : 0, 0); q4.setFromEuler(e4); p4.set(f.x, f.y, f.z); m4.compose(p4, q4, s4); coinIM.setMatrixAt(n, m4);
        if (f.hit) col.setRGB(1.4, 1.2, 1.6); else tierCol(f.tr, t, i);
        coinIM.setColorAt(n, col); n++;
        if (f.tr && h < HALON) { sv.set(3, 1, 3); m4.compose(p4, q4.identity(), sv); haloIM.setMatrixAt(h, m4); haloIM.setColorAt(h, f.tr === 1 ? col.setRGB(0.5, 0.6, 0.75) : f.tr === 2 ? col.setRGB(0.95, 0.7, 0.18) : col.setHSL((t * 0.5) % 1, 1, 0.55)); h++; }
      }
      for (i = 0; i < TR.length; i++) {
        var q = TR[i]; e4.set(q.rx, q.ry, 0); q4.setFromEuler(e4); p4.set(q.x, q.y, q.z); m4.compose(p4, q4, s4); coinIM.setMatrixAt(n, m4); coinIM.setColorAt(n, tierCol(q.tr, t, i)); n++;
      }
      coinIM.count = n; coinIM.instanceMatrix.needsUpdate = true; coinIM.instanceColor.needsUpdate = true;
      haloIM.count = h; haloIM.visible = h > 0; if (h) { haloIM.instanceMatrix.needsUpdate = true; haloIM.instanceColor.needsUpdate = true; }
      // 光の玉・宝石(場の上)
      var bi = 0, gi = 0;
      for (i = 0; i < C.length; i++) {
        c = C[i]; if (!c.big) continue;
        var by = (c.t === 1 ? DECK : 0) + c.y, bz = c.z, kk = c.fall ? c.ft / 0.6 : 0; if (c.fall) { bz += kk * 2; by -= kk * kk * 9; }
        if (c.k === 1) { var bm = BALLS[bi]; if (!bm) { bm = new THREE.Mesh(ballGeo, ballMat); scene.add(bm); BALLS.push(bm); } bm.position.set(c.x, by + BALLR, bz); bm.rotation.x = c.z * 0.6; bm.visible = true; bi++; }
        else { var gm2 = GEMS[gi]; if (!gm2) { gm2 = new THREE.Group(); var gA = new THREE.Mesh(gemBig, gemMat), gB = new THREE.Mesh(gemRing, MAT.gold); gA.position.y = 1.0; gB.position.y = 0.15; gm2.add(gA); gm2.add(gB); scene.add(gm2); GEMS.push(gm2); } gm2.position.set(c.x, by, bz); gm2.children[0].rotation.y = t * 1.4; gm2.children[0].position.y = 1.5 + 0.12 * Math.sin(t * 3); gm2.visible = true; gi++; }
      }
      for (; bi < BALLS.length; bi++) BALLS[bi].visible = false;
      for (; gi < GEMS.length; gi++) GEMS[gi].visible = false;
      ballMat.emissiveIntensity = 1 + 0.4 * Math.sin(t * 4); gemMat.emissiveIntensity = 1 + 0.5 * Math.sin(t * 5);
      // 光の盤・皿・らせん の玉
      spinG.rotation.y = ttAng; dspin.rotation.y = dishAng; DISH.updateMatrixWorld(true);
      var on2 = 0;
      for (i = 0; i < LIFT.length && on2 < orbN; i++) { if (LIFT[i].t < 0) continue; liftPos(LIFT[i], p4); m4.makeTranslation(p4.x, p4.y, p4.z); orbIM.setMatrixAt(on2++, m4); }
      var inDish = Math.min(3, dishN);
      for (i = 0; i < inDish && on2 < orbN; i++) { var ca = i * TAU / 3; p4.set(Math.cos(ca) * 0.72, -0.02, Math.sin(ca) * 0.72).applyMatrix4(dspin.matrixWorld); m4.makeTranslation(p4.x, p4.y, p4.z); orbIM.setMatrixAt(on2++, m4); }
      for (i = 0; i < DB.length && on2 < orbN; i++) {
        var b = DB[i];
        if (b.ph === 0) { chute.getPoint(Math.min(1, b.t / 0.55), p4); p4.y += 0.1; }
        else p4.set(b.lx, b.ly, b.lz).applyMatrix4(TTm);
        sv.set(b.sc, b.sc, b.sc); m4.compose(p4, q4.identity(), sv); orbIM.setMatrixAt(on2++, m4);
      }
      orbIM.count = on2; orbIM.visible = on2 > 0; if (on2) orbIM.instanceMatrix.needsUpdate = true;
      for (i = 0; i < POCKG.length; i++) {
        var pg2 = POCKG[i]; pg2.m.visible = pg2.t > 0;
        if (pg2.t > 0) { pg2.m.position.set(Math.cos(pg2.a) * pg2.r, bowlH(pg2.r) + 0.05, Math.sin(pg2.a) * pg2.r); var gs = pg2.kind === 2 ? 2.2 : pg2.kind === 1 ? 1.4 : 1; pg2.m.scale.set(gs, 1, gs); pg2.m.material.opacity = Math.min(1, pg2.t) * (0.6 + 0.4 * Math.sin(t * 16)); pg2.m.material.color.setHex(pg2.kind === 2 ? 0xffe08a : pg2.kind === 1 ? 0xff9ad0 : 0x9fe8ff); }
      }
      var jpOn = mode === 'jp';
      jpRingM.color.setHSL(jpOn ? (t * 0.6) % 1 : 0.12, jpOn ? 1 : 0.8, 0.45 + 0.2 * Math.sin(t * (jpOn ? 12 : 3)));
      crownM.color.setScalar(jpOn ? 0.85 + 0.15 * Math.sin(t * 12) : 0.45);
      for (i = 0; i < 3; i++) { var lit = i < stage || (stageFlash > 0 && i === stage - 1 && Math.sin(t * 24) > 0) || jpOn; stG[i].material.emissive.setRGB(lit ? 0.9 : 0.05, lit ? 0.6 : 0.03, lit ? 0.15 : 0); stG[i].rotation.y = t * (lit ? 1.6 : 0.4) + i; }
      // チャッカー
      chk.position.x = gateX; chkGlow.material.opacity = 0.45 + (chkFlash > 0 ? 0.5 : 0.15 * Math.sin(t * 6));
      // 電球
      var busy = mode !== 'slot', spinning = DB.length > 0;
      for (i = 0; i < bulbN; i++) {
        var lit2;
        if (i < B_DISC) { lit2 = busy ? ((i + Math.floor(t * 18)) % 3 === 0) : ((i + Math.floor(t * 6)) % 4 === 0); if (jpOn) col.setHSL(((i / 36) + t * 0.8) % 1, 1, lit2 ? 0.62 : 0.2); else col.setRGB(lit2 ? 1 : 0.35, lit2 ? 0.86 : 0.25, lit2 ? 0.5 : 0.12); }
        else if (i < B_SIDE) { var j = i - B_DISC; lit2 = spinning ? ((j + Math.floor(t * 16)) % 5 < 2) : ((j + Math.floor(t * 3)) % 6 === 0); if (jpOn) col.setHSL(((j / 30) - t) % 1 + 1, 1, 0.6); else if (lit2) col.setRGB(spinning ? 0.7 : 1, spinning ? 0.95 : 0.88, spinning ? 1.1 : 0.55); else col.setRGB(0.3, 0.24, 0.14); }
        else if (i < B_FRONT) { var j2 = i - B_SIDE; lit2 = (j2 % 12 + Math.floor(t * 5)) % 3 === 0; if (feverT > 0) col.setRGB(Math.sin(t * 14) > 0 ? 1.2 : 0.4, 0.2, 0.15); else if (wallT > 0) col.setRGB(0.4, lit2 ? 1 : 0.6, 1.1); else col.setRGB(lit2 ? 1 : 0.4, lit2 ? 0.88 : 0.32, lit2 ? 0.6 : 0.18); }
        else { var j3 = i - B_FRONT; if (avOn) col.setHSL(((j3 / 18) - t * 2.2) % 1 + 1, 0.9, Math.sin(t * 22 - j3 * 0.9) > 0 ? 0.68 : 0.3); else if (near === 3) col.setHSL(((j3 / 18) + t * 1.5) % 1, 1, 0.6); else if (near === 2) col.setRGB(Math.sin(t * 16 + j3) > 0 ? 1.4 : 0.6, 1.0, 0.25); else col.setRGB(0.9, 0.75, 0.45); }
        bulbIM.setColorAt(i, col);
      }
      bulbIM.instanceColor.needsUpdate = true;
      // 手前のふち(金・にじが近づくと 光る)
      if (near === 3) { slotGlowM.color.setHSL((t * 1.2) % 1, 1, 0.6); slotGlowM.opacity = 0.6 + 0.3 * Math.sin(t * 14); }
      else if (near === 2) { slotGlowM.color.setRGB(1, 0.85, 0.3); slotGlowM.opacity = 0.55 + 0.3 * Math.sin(t * 12); }
      else { slotGlowM.color.setRGB(1, 0.82, 0.48); slotGlowM.opacity = 0.25 + 0.15 * Math.sin(t * 3) + (gotRun > 0 ? 0.3 : 0); }
      // 横の壁
      walls.visible = wallT > 0; if (wallT > 0) { var wk = Math.min(1, (25 - wallT) * 3, wallT * 2); walls.scale.y = Math.max(0.01, wk); wallM.opacity = 0.75 + 0.25 * Math.sin(t * 6); wallTex.offset.x = -t * 0.6; }
      warm.intensity = 1.35 + flashT * 2.0;
      // 紙ふぶき
      var cn = 0;
      for (i = CF.length - 1; i >= 0; i--) { var p = CF[i]; p.life -= dt; if (p.life <= 0) { CF.splice(i, 1); continue; } p.vy -= 14 * dt; p.vx *= 0.985; p.vz *= 0.985; if (p.vy < -4) p.vy = -4; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; }
      for (i = 0; i < CF.length; i++) { var pc = CF[i]; e4.set(pc.rx + t * pc.rs, pc.ry + t * pc.rs * 0.7, 0); q4.setFromEuler(e4); p4.set(pc.x, pc.y, pc.z); m4.compose(p4, q4, s4); cfIM.setMatrixAt(cn, m4); cfIM.setColorAt(cn, col.setRGB(pc.c[0], pc.c[1], pc.c[2])); cn++; }
      cfIM.count = cn; cfIM.visible = cn > 0; if (cn) { cfIM.instanceMatrix.needsUpdate = true; cfIM.instanceColor.needsUpdate = true; }
    }
    // ---------------- 操作 ----------------
    var gotEl = wrap.querySelector('#pzGot');
    function setAimFromX(px) { var r = cv.getBoundingClientRect(); aim = Math.max(-FW + 1.5, Math.min(FW - 1.5, ((px - r.left) / r.width - 0.5) * 2 * (FW - 1.5) * 1.15)); }
    function down(e) { if (e.target !== cv) return; holding = true; setAimFromX(e.clientX); thrT = 0; e.preventDefault(); }
    function move(e) { if (holding) setAimFromX(e.clientX); }
    function up() { holding = false; }
    cv.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    var Lb = wrap.querySelector('#pzL'), Rb = wrap.querySelector('#pzR'), A = wrap.querySelector('#pzAuto');
    Lb.onclick = function () { aim = Math.max(-FW + 1.5, aim - 2.2); sfx('click'); }; Rb.onclick = function () { aim = Math.min(FW - 1.5, aim + 2.2); sfx('click'); };
    A.onclick = function () { auto = !auto; A.classList.toggle('on', auto); sfx('click'); };
    var aimM = new THREE.Mesh(new THREE.PlaneGeometry(0.5, 8), new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0.3, depthWrite: false })); aimM.rotation.x = -Math.PI / 2; aimM.position.set(0, DECK + 0.05, -12.5); scene.add(aimM);
    // ---------------- カメラ ----------------
    var VW = 360, VH = 640;
    function resize() {
      if (dead) return;
      var w = wrap.clientWidth || 360, h = wrap.clientHeight || 640; VW = w; VH = h; renderer.setSize(w, h, false); cam.aspect = w / h;
      var port = h > w; cam.fov = port ? 66 : 52;
      if (P.camP) { cam.position.set(P.camP[0], P.camP[1], P.camP[2]); cam.lookAt(P.camL[0], P.camL[1], P.camL[2]); if (P.camF) cam.fov = P.camF; }
      else if (port) { var k = Math.max(1, 0.56 / cam.aspect); cam.fov = 65; cam.position.set(0, 32.6 * k, 29 * k); cam.lookAt(0, 8.0, -5.2); } else { cam.fov = 57; cam.position.set(0, 38, 35); cam.lookAt(0, 8.6, -4.6); }
      cam.updateProjectionMatrix(); camBase.copy(cam.position);
    }
    var camBase = new THREE.Vector3();
    resize();
    // ---------------- まわす ----------------
    var acc = 0, saveT = 0, lastScr = -1, gotShown = -1;
    function logic(dt) {
      Tg += dt; gateX = Math.sin(Tg * 0.85) * (FW - 2.5);
      if (holding || auto) { thrT -= dt; if (thrT <= 0) { throwOne(); thrT = 0.42; } }
      step(dt); flyStep(dt); rainStep(dt); laterStep(dt); orbStep(dt);
      if (wallT > 0) wallT -= dt; if (feverT > 0) feverT -= dt;
      if (rushT > 0) { rushT -= dt; rushAcc += dt * P.rushRate; while (rushAcc >= 1) { rushAcc -= 1; queueRain(1, 1.2); } }
      if (jpHold > 0) jpHold -= dt;
      if (mode === 'slot' && !spin && jpWait.length && jpHold <= 0) startJP(jpWait.shift());
      if (mode === 'slot') spinStep(dt); else if (mode === 'bonus') bonusStep(dt); else if (mode === 'jp') jpStep(dt);
      if (payQ > 0) { pay(payQ, 'プッシャー'); payQ = 0; gotRun = 0.4; sfx('coin'); }
    }
    function tick(dt, t) {
      if (dead) return; dt = Math.min(dt, 0.05);
      acc += dt; var ns = 0; while (acc > 1 / 60 && ns < 4) { logic(1 / 60); acc -= 1 / 60; ns++; } if (ns >= 4) acc = 0;
      gotRun -= dt; chkFlash -= dt; stageFlash -= dt; if (flashT > 0) flashT = Math.max(0, flashT - dt * 1.4);
      flashEl.style.opacity = flashT > 0 ? Math.min(0.85, flashT).toFixed(2) : '0';
      if ((scDirty && t - lastScr > 1 / 30) || t - lastScr > (stageFlash > 0 || (spin && spin.reach) ? 0.06 : 0.25) || t < lastScr) { drawScreen(t); scDirty = false; lastScr = t; }
      if (toastT > 0) { toastT -= dt; if (toastT <= 0) toastEl.classList.remove('show'); }
      if (got !== gotShown) { gotShown = got; gotEl.textContent = got; }
      aimM.position.x = aim; aimM.material.opacity = holding || auto ? 0.45 : 0.22;
      if (avT > 0) { avT -= dt; if (avT <= 0) { if (avOn) { popNum('なだれ +' + avN, 0, 1.4, ZF + 0.4, avN >= 40 ? 2 : 1); confetti(Math.min(90, 20 + avN), 0, 0.5, ZF, 1.1); rec(avN); } avN = 0; avOn = false; } }
      var mirWant = (spin && spin.reach && spin.done[1]) || mode !== 'slot';
      if (mirWant) mirT = 1.1; else mirT -= dt;
      var mon = mirT > 0; if (mon !== mirOn) { mirOn = mon; scCan.classList.toggle('show', mon); toastEl.style.top = mon ? '40%' : ''; }
      var mj = mode === 'jp'; if (mj !== mirJP) { mirJP = mj; scCan.classList.toggle('jp', mj); }
      draw(t, dt);
      if (shakeT > 0) { shakeT = Math.max(0, shakeT - dt); var sa = Math.min(1, shakeT * 2.2) * 0.55; cam.position.set(camBase.x + rnd(-sa, sa), camBase.y + rnd(-sa, sa) * 0.6, camBase.z); }
      else if (cam.position.x !== camBase.x || cam.position.y !== camBase.y) cam.position.copy(camBase);
      renderer.render(scene, cam);
      for (var i = 0; i < NUMS.length; i++) {
        var nb = NUMS[i]; if (nb.t <= 0) { if (nb.on) { nb.el.style.opacity = '0'; nb.on = false; } continue; }
        nb.t -= dt; nb.on = true; p4.set(nb.x, nb.y + (1.4 - nb.t) * 2.2, nb.z).project(cam);
        var sc2 = 1 + Math.max(0, nb.t - 1.1) * 2;
        nb.el.style.transform = 'translate(' + ((p4.x * 0.5 + 0.5) * VW).toFixed(1) + 'px,' + ((-p4.y * 0.5 + 0.5) * VH).toFixed(1) + 'px) translate(-50%,-50%) scale(' + sc2.toFixed(2) + ')';
        nb.el.style.opacity = Math.min(1, nb.t / 0.4).toFixed(2); if (nb.rb) nb.el.style.color = 'hsl(' + Math.round(t * 400 % 360) + ',100%,70%)';
      }
      saveT += dt; if (saveT > 5) { saveT = 0; persist(); }
    }
    function persist() {
      SV.stage = stage; SV.stock = stock; SV.rec = REC; SV.best = REC.big; SV.v = 2;
      var pend = 0; for (var i = 0; i < DB.length; i++) if (DB[i].ph < 2) pend++;
      SV.orbs = Math.min(9, dishN + LIFT.length + pend);
      SV.coins = C.filter(function (c) { return !c.fall; }).map(function (c) { return [Math.round(c.x * 100) / 100, Math.round(c.z * 100) / 100, c.t, c.L, c.k, c.tr]; });
      // とちゅうのもの(閉じても なくさない): JP・ボーナス・回っている絵・降るメダル(空中のメダルも)・時間
      var rq = rainQ.slice(0, 400); for (i = 0; i < FLY.length; i++) rq.push(FLY[i].tr || 0);
      SV.pend = { jp: jpWait.concat(jpc && !jpc.done ? [jpc.k] : []).slice(0, 9), bon: bon && !bon.done ? bon.k : -1, spin: spin ? 1 : 0, rain: rq, tm: [Math.max(0, wallT), Math.max(0, feverT), Math.max(0, rushT), chance] };
      ctx.save('pusher', SV);
    }
    function destroy() {
      if (dead) return; persist(); dead = true; LATER = [];
      cv.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      var mats = [], geos = [];
      scene.traverse(function (o) { if (o.geometry && geos.indexOf(o.geometry) < 0) geos.push(o.geometry); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (mats.indexOf(m) < 0) mats.push(m); }); });
      geos.forEach(function (g) { g.dispose(); });
      mats.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
      [ballGeo, gemBig, gemRing, glowTex, coinTexA, coinTexB, scTex].forEach(function (o) { o.dispose(); });
      renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {}
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }
    if (FRESH) { SIM = true; for (var q = 0; q < 240; q++) step(1 / 60); SIM = false; payQ = 0; lostN = 0; ST.front = 0; ST.lost = 0; }     // はじめての時は ならしておく
    if (SV.pendTm) { wallT = +SV.pendTm[0] || 0; feverT = +SV.pendTm[1] || 0; rushT = +SV.pendTm[2] || 0; chance = Math.max(0, Math.min(10, SV.pendTm[3] | 0)); SV.pendTm = null; }
    if (SV.pendBon >= 0) { startBonus(SV.pendBon); } SV.pendBon = -1;
    drawScreen(0);
    // 見えていない形の色づけ(シェーダー)を先に作っておく(はじめて出たときに 引っかからないように)
    (function () {
      var hid = [walls, cfIM, haloIM, orbIM], b0 = new THREE.Mesh(ballGeo, ballMat), g0 = new THREE.Mesh(gemBig, gemMat), vis = [];
      scene.add(b0); scene.add(g0); POCKG.forEach(function (p) { hid.push(p.m); });
      hid.forEach(function (o) { vis.push(o.visible); o.visible = true; });
      try { renderer.compile(scene, cam); } catch (e) {}
      hid.forEach(function (o, i) { o.visible = vis[i]; });
      b0.visible = false; BALLS.push(b0); var gg = new THREE.Group(); scene.remove(g0); gg.add(g0); g0.position.y = 1.0; var gr = new THREE.Mesh(gemRing, MAT.gold); gr.position.y = 0.15; gg.add(gr); gg.visible = false; scene.add(gg); GEMS.push(gg);
    })();
    return {
      tick: tick, resize: resize, destroy: destroy,
      // 試し用
      force: function (k) {
        if (k === 'jp') startJP(-1); else if (k === 'jpwin') startJP(2); else if (k === 'ball') prize(2); else if (k === 'stock') stock = 9;
        else if (k === 'seven') prize(0); else if (k === 'rain') prize(1); else if (k === 'bonus') prize(4); else if (k === 'treasure') prize(5);
        else if (k === 'mech' || k === 'lot') { ttForce = [[0, 5], [1, 2], [2, 0]]; dishN = Math.max(dishN, 3); }
        else if (k === 'mechjp') { ttForce = [[2, 0]]; dishN = Math.max(dishN, 3); }
        else if (k === 'orb') orbFromField(0);
        else if (k === 'colors') { [[-5, 1], [-1.5, 2], [2.5, 3], [6, 2]].forEach(function (q) { add(q[0], ZF - 2.6, 0, 1, 0, q[1]); }); queueRain(4, 1, 1); queueRain(3, 1, 2); }
        else if (k === 'rush') { rushT = P.rushSec; rushAcc = 0; } else if (k === 'wall') wallT = 25; else if (k === 'fever') feverT = 20; else if (k === 'wallfever') { wallT = 25; feverT = 20; }
        else if (k === 'auto') { auto = true; A.classList.add('on'); }
      },
      tune: function (o) { for (var k in o) if (o.hasOwnProperty(k)) P[k] = o[k]; },
      info: function () { return { coins: C.length, deck: C.filter(function (c) { return c.t === 1; }).length, layer1: C.filter(function (c) { return c.L === 1; }).length, got: got, lost: lostN, total: SV.total, stage: stage, stock: stock, mode: mode, spins: ST.spins, jps: ST.jps, balls: ST.balls, dish: dishN, jpv: Math.round(ctx.jp.get()), st: ST }; },
      sim: function (sec) { SIM = true; var au = auto; auto = true; for (var i = 0; i < sec * 60; i++) logic(1 / 60); auto = au; SIM = false; return this.info(); }
    };
  }
  pusher.title = 'エテルナの光の滝';
  G.pusher = pusher;
})();
