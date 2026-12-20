/* game_hiroba: 期間限定の「OBRA ゲーム広場」(2026-12-21)
   ノブさん「期間限定で ステージの周りに スペースを作って、地下でやっている メダルゲームや ピンボールなどを 全部 遊べるように。
            居酒屋ノブで作っているゲーム(その中だけのもの)も 遊べる場所を。ゲーム開放みたいな形の場所に」
   ・花火の浜のステージの 東どなりの 砂浜に、ゲーム機を 輪に並べる。まん中に 看板の柱と 旗の飾り。入口に 門。
   ・ゲーム機の前に立つと「🎮 ◯◯で あそぶ」。台の中身は 元の場所のものを そのまま 呼ぶ:
       メダル = 地下の メダルの大広間(chika_casino.js)/ かけら = 地底ゲームセンター(chika_game.js)
       ピンボール = 会社の ピンボール(kaisha.js)/ 居酒屋 = 居酒屋ノブの ミニゲーム(izakaya_game/・遊び放題)
     メダル・光るかけら・景品は 地下と 同じもの(この端末の中だけ。お金や品物には かわらない)。
   ・設計図 sekkeizu/machi/game_hiroba.json(期間・場所・台の並び)。期間の外は 何も作らない。?hiroba=0 で 入らない、?hiroba=all で いつでも。
   ・近くに来たときだけ 形を作る。古い iPhone でも動くよう var と function だけ。 */
(function () {
  'use strict';
  if (/[?&]hiroba=0/.test(location.search)) return;
  var ALL = /[?&]hiroba=all/.test(location.search);
  var H = null, T = null, D = null, ROOT = null, built = false, made = false, NIGHT = 0, MACH = [], CX = 0, CY = 0, CZ = 0, R = 9.5;
  var BTN = null, SHEET = null, near = null, entered = false, bulbs = null;
  var dataP = fetch('game_hiroba.json?t=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('game_hiroba.json'); return r.json(); });

  function jst() { return new Date(Date.now() + 9 * 3600e3); }
  function md() { var d = jst(); return ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  function dayKey() { var d = jst(); return d.getUTCFullYear() + '-' + (d.getUTCMonth() + 1) + '-' + d.getUTCDate(); }
  function inKikan(k) {
    if (ALL) return true; if (!k || !k['から'] || !k['まで']) return true;
    var t = md(), a = k['から'], b = k['まで'];
    return a <= b ? (t >= a && t <= b) : (t >= a || t <= b);
  }
  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); }
  function fmt(n) { return Math.floor(n).toLocaleString('ja-JP'); }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }

  // ================= 絵(板の文字) =================
  function tex(w, h, draw) {
    var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); draw(x, w, h);
    var t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  var FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP",sans-serif', MIN = '"Hiragino Mincho ProN","Noto Serif JP",serif';
  function fitText(x, s, maxW, px, font, weight) { var p = px; do { x.font = (weight || '700') + ' ' + p + 'px ' + font; p -= 2; } while (x.measureText(s).width > maxW && p > 10); }
  function screenTex(m) {
    return tex(256, 192, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0d1638'); g.addColorStop(1, m.col); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = 'rgba(255,220,150,.75)'; x.lineWidth = 6; x.strokeRect(5, 5, w - 10, h - 10);
      x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '78px ' + FONT; x.fillStyle = '#fff'; x.fillText(m.d['絵文字'] || '🎮', w / 2, 76);
      fitText(x, m.d['名前'], w - 24, 30, FONT); x.fillStyle = '#fff4dc'; x.fillText(m.d['名前'], w / 2, 154);
    });
  }
  function marqTex(s, col) {
    return tex(256, 64, function (x, w, h) {
      x.fillStyle = col; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.14)'; x.fillRect(0, 0, w, h / 2);
      x.textAlign = 'center'; x.textBaseline = 'middle'; fitText(x, s, w - 20, 30, FONT); x.fillStyle = '#ffe9a8'; x.fillText(s, w / 2, h / 2 + 2);
    });
  }
  function signTex() {
    return tex(1024, 400, function (x, w, h) {
      var g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#1b2350'); g.addColorStop(1, '#3a1f5a'); x.fillStyle = g; x.fillRect(0, 0, w, h);
      x.strokeStyle = '#e3c27a'; x.lineWidth = 12; x.strokeRect(14, 14, w - 28, h - 28); x.lineWidth = 3; x.strokeRect(34, 34, w - 68, h - 68);
      x.textAlign = 'center'; x.textBaseline = 'middle';
      x.font = '600 46px ' + MIN; x.fillStyle = '#e3c27a'; x.fillText('OBRA ETERNA', w / 2, 92);
      fitText(x, D['名前'] || 'ゲーム広場', w - 120, 112, FONT, '800'); x.fillStyle = '#fff'; x.fillText(D['名前'] || 'ゲーム広場', w / 2, 200);
      fitText(x, '🎮 ' + (D['ひとこと'] || '期間限定'), w - 140, 54, FONT, '700'); x.fillStyle = '#ffd27a'; x.fillText('🎮 ' + (D['ひとこと'] || '期間限定'), w / 2, 302);
    });
  }

  // ================= 形 =================
  function compass(deg) { var a = deg * Math.PI / 180; return [Math.sin(a), Math.cos(a)]; }
  function prepare() {
    var c = D['中心'] || [124, -540]; CX = c[0]; CY = c[1]; R = D['半径'] || 9.5;
    var L = (D['台'] || []), n = L.length, open = D['入口の向き'] == null ? 270 : D['入口の向き'], gap = D['入口のあき'] || 50;
    L.forEach(function (d, i) {
      var deg = open + gap / 2 + (360 - gap) * (n === 1 ? 0.5 : i / (n - 1)), v = compass(deg);
      var x = CX + v[0] * R, y = CY + v[1] * R;
      MACH.push({ d: d, x: x, y: y, nx: -v[0], ny: -v[1], fx: x - v[0] * 1.25, fy: y - v[1] * 1.25, col: d['色'] || '#1b2350', z: 0 });
    });
  }
  function make() {
    made = true; ROOT = new T.Group(); ROOT.name = 'ゲーム広場'; H.scene.add(ROOT);
    CZ = H.ground(CX, CY);
    var bodyG = new T.BoxGeometry(1.1, 1.62, 0.82); bodyG.translate(0, 0.81, 0);
    var topG = new T.BoxGeometry(1.16, 0.34, 0.9); topG.translate(0, 0, 0);
    var scrG = new T.PlaneGeometry(0.86, 0.645), padG = new T.BoxGeometry(1.0, 0.1, 0.36);
    var GN = D['種類の名前'] || {}, marq = {}, bodyM = {};
    MACH.forEach(function (m) {
      var g = new T.Group(), z = H.ground(m.x, m.y); m.z = z; g.position.set(m.x, z, -m.y); g.rotation.y = Math.atan2(m.nx, -m.ny);   // 前(画面)が 広場の まん中を 向く
      var bm = bodyM[m.col] || (bodyM[m.col] = new T.MeshLambertMaterial({ color: new T.Color(m.col) }));
      g.add(new T.Mesh(bodyG, bm));
      var kind = m.d['種類'], mk = marq[kind] || (marq[kind] = new T.MeshBasicMaterial({ map: marqTex(GN[kind] || kind, kind === '居酒屋' ? '#a8331e' : (kind === 'かけら' ? '#6a3aa0' : (kind === 'ピンボール' ? '#d6487e' : '#1b2350'))) }));
      var top = new T.Mesh(topG, [bm, bm, bm, bm, mk, bm]); top.position.set(0, 1.62 + 0.17, 0.02); g.add(top);
      var sm = new T.MeshBasicMaterial({ map: screenTex(m) }), sc = new T.Mesh(scrG, sm); sc.position.set(0, 1.2, 0.415); sc.rotation.x = -0.12; g.add(sc); m.scr = sm;
      var pad = new T.Mesh(padG, new T.MeshLambertMaterial({ color: 0x2a2438 })); pad.position.set(0, 0.86, 0.5); pad.rotation.x = 0.35; g.add(pad);
      ROOT.add(g); m.g = g;
    });
    // まん中の 看板の柱
    var pole = new T.Mesh(new T.CylinderGeometry(0.12, 0.16, 5.6, 10), new T.MeshLambertMaterial({ color: 0xc9a04a })); pole.position.set(CX, CZ + 2.8, -CY); ROOT.add(pole);
    var sT = signTex(), sM = new T.MeshBasicMaterial({ map: sT, side: T.DoubleSide }), sign = new T.Mesh(new T.PlaneGeometry(3.6, 1.4), sM);
    sign.position.set(CX, CZ + 4.2, -CY); ROOT.add(sign); bulbs = { sign: sign };
    var star = new T.Mesh(new T.OctahedronGeometry(0.32), new T.MeshBasicMaterial({ color: 0xffe08a })); star.position.set(CX, CZ + 5.85, -CY); ROOT.add(star); bulbs.star = star;
    // 旗の飾り(柱の上から 台の上へ)と 電球
    var lp = [], lc = [], bp = [], bc = [], cols = [[1, .4, .5], [1, .85, .3], [.4, .8, 1], [.6, 1, .5], [.85, .55, 1]];
    MACH.forEach(function (m, i) {
      var ax = CX, ay = CZ + 5.4, az = -CY, bx = m.x, by = m.z + 2.05, bz = -m.y, N = 10, k;
      for (k = 0; k < N; k++) {
        var t0 = k / N, t1 = (k + 1) / N, s0 = Math.sin(t0 * Math.PI) * 0.6, s1 = Math.sin(t1 * Math.PI) * 0.6;
        lp.push(ax + (bx - ax) * t0, ay + (by - ay) * t0 - s0, az + (bz - az) * t0, ax + (bx - ax) * t1, ay + (by - ay) * t1 - s1, az + (bz - az) * t1);
        lc.push(.35, .3, .25, .35, .3, .25);
        if (k > 0) { var c = cols[(i + k) % cols.length]; bp.push(ax + (bx - ax) * t0, ay + (by - ay) * t0 - s0 - 0.05, az + (bz - az) * t0); bc.push(c[0], c[1], c[2]); }
      }
    });
    var lg = new T.BufferGeometry(); lg.setAttribute('position', new T.Float32BufferAttribute(lp, 3)); lg.setAttribute('color', new T.Float32BufferAttribute(lc, 3));
    ROOT.add(new T.LineSegments(lg, new T.LineBasicMaterial({ vertexColors: true })));
    var pgeo = new T.BufferGeometry(); pgeo.setAttribute('position', new T.Float32BufferAttribute(bp, 3)); pgeo.setAttribute('color', new T.Float32BufferAttribute(bc, 3));
    var pm = new T.PointsMaterial({ size: 0.22, vertexColors: true, transparent: true, opacity: 0.95, depthWrite: false }); bulbs.pts = new T.Points(pgeo, pm); bulbs.pm = pm; ROOT.add(bulbs.pts);
    // 入口の門
    var od = D['入口の向き'] == null ? 270 : D['入口の向き'], v = compass(od), gx = CX + v[0] * (R + 1.2), gy = CY + v[1] * (R + 1.2), side = [v[1], -v[0]], gz = H.ground(gx, gy);
    var postM = new T.MeshLambertMaterial({ color: 0xc9a04a }), postG = new T.CylinderGeometry(0.11, 0.13, 3.4, 8);
    [-1, 1].forEach(function (s) { var p = new T.Mesh(postG, postM); p.position.set(gx + side[0] * 2.6 * s, gz + 1.7, -(gy + side[1] * 2.6 * s)); ROOT.add(p); });
    var gT = tex(768, 160, function (x, w, h) { x.fillStyle = '#a8331e'; x.fillRect(0, 0, w, h); x.strokeStyle = '#ffd27a'; x.lineWidth = 8; x.strokeRect(8, 8, w - 16, h - 16); x.textAlign = 'center'; x.textBaseline = 'middle'; fitText(x, '🎮 GAME 開放中 ・ 期間限定', w - 60, 72, FONT, '800'); x.fillStyle = '#fff'; x.fillText('🎮 GAME 開放中 ・ 期間限定', w / 2, h / 2 + 3); });
    [1, -1].forEach(function (s) {      // 看板は 外がわと 内がわの 2まい(裏から見ても 字が 反対に ならない)
      var gate = new T.Mesh(new T.PlaneGeometry(5.6, 1.17), new T.MeshBasicMaterial({ map: gT })); gate.position.set(gx + v[0] * 0.03 * s, gz + 3.5, -(gy + v[1] * 0.03 * s)); gate.lookAt(gx + v[0] * 9 * s, gz + 3.5, -(gy + v[1] * 9 * s)); ROOT.add(gate);
    });
  }

  // ================= ボタンと 板 =================
  function buildUI() {
    var st = document.createElement('style');
    st.textContent = '#ghBtn{position:fixed;left:50%;bottom:calc(150px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);z-index:12;border:1px solid rgba(255,215,140,.8);background:rgba(20,26,60,.9);color:#ffe9a8;border-radius:999px;padding:11px 18px;font:700 15px/1.2 "Hiragino Sans","Noto Sans JP",sans-serif;white-space:nowrap;box-shadow:0 4px 18px rgba(0,0,0,.35)}' +
      '#ghSheet{position:fixed;left:50%;bottom:calc(14px + env(safe-area-inset-bottom,0px));transform:translateX(-50%);width:min(94vw,420px);z-index:26;background:rgba(14,20,48,.96);border:1px solid rgba(227,194,122,.6);border-radius:18px;padding:14px 16px 12px;color:#f3ecda;font:14px/1.65 "Hiragino Sans","Noto Sans JP",sans-serif;box-shadow:0 8px 30px rgba(0,0,0,.45)}' +
      '#ghSheet h4{margin:0 0 4px;color:#e3c27a;font:700 17px/1.4 "Hiragino Mincho ProN",serif}#ghSheet p{margin:4px 0}#ghSheet small{opacity:.8;font-size:12px}' +
      '#ghSheet .row{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}#ghSheet button{border:1px solid rgba(227,194,122,.7);background:rgba(30,40,90,.9);color:#f3d98a;border-radius:999px;padding:10px 15px;font:700 14px "Hiragino Sans",sans-serif}' +
      '#ghSheet button.go{background:#c9a04a;color:#1a1408}#ghSheet button:disabled{opacity:.4}#ghSheet .x{position:absolute;right:10px;top:8px;padding:4px 10px;font-size:12px}' +
      'body.photo #ghBtn,body.hito-talk #ghBtn,body.photo #ghSheet,body.hito-talk #ghSheet{display:none}';
    document.head.appendChild(st);
    BTN = document.createElement('button'); BTN.id = 'ghBtn'; BTN.type = 'button'; BTN.hidden = true; document.body.appendChild(BTN);
    BTN.onclick = function (e) { e.stopPropagation(); if (near) openSheet(near); };
    ['pointerdown', 'pointerup', 'touchstart'].forEach(function (ev) { BTN.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: true }); });
  }
  function closeSheet() { if (SHEET && SHEET.parentNode) SHEET.parentNode.removeChild(SHEET); SHEET = null; }
  function sheet(html, bind) {
    closeSheet(); SHEET = document.createElement('div'); SHEET.id = 'ghSheet'; SHEET.innerHTML = '<button class="x" type="button">✕</button>' + html; document.body.appendChild(SHEET);
    ['pointerdown', 'pointerup', 'touchstart', 'click', 'wheel'].forEach(function (ev) { SHEET.addEventListener(ev, function (e) { e.stopPropagation(); }, { passive: ev !== 'click' }); });
    SHEET.querySelector('.x').onclick = closeSheet; if (bind) bind(SHEET);
  }
  function asobi() { try { var e = window.OBRA_chikei && OBRA_chikei.eiga && OBRA_chikei.eiga(); return (e && e.asobi) || null; } catch (er) { return null; } }
  function cas() {          // 地下の メダルの記録(地下と 同じもの)
    var A = asobi(); if (!A) return null; var ST = A.state();
    if (!ST.cas) ST.cas = { m: 0, jp: 1000, gift: '', rec: 0, own: {}, title: '', g: {}, bet: 0, win: 0, big: 0, first: 1 };
    return ST.cas;
  }
  function today() { var d = new Date(); return d.getFullYear() + '-' + (d.getMonth() + 1) + '-' + d.getDate(); }   // 地下の窓口と 同じ形
  var DESC = {
    pusher: '動く台が メダルを押し出す。手前から落ちたら あなたのもの。光の門を通すと 絵が回り、段階が3つで JP チャンス。',
    slot: '5列の スロット。1回 3枚から。貝のコイン6つで 特別な回転、宝箱3つで 無料の回転。',
    musou: 'ゾンビの群れを 光の剣の勇者が なぎ倒す、アクションの台。リーチになると 勇者が戦う。',
    roulette: '玉が止まる数字を 予想して メダルを置く。月の光が当たった数字は 倍率が大きい。',
    shibori: '光か 影か ひきわけに メダルを置く カードの勝負。9に近いほうが勝ち。最後の1枚は 指で めくる。',
    derby: '海の生きもの6匹の レース。1着を当てる・1着と2着を当てる。',
    tsukuyomi: 'からくり人形の 占い(1日1回 むりょう)・記念写真の機械・光の噴水ショー。',
    tarot: 'タロット78枚の 本格的な占いと、カードの役で 遊ぶ メダルの勝負。',
    ufo: 'つめを 景品の 真上で とめよう。とれたら ぬいぐるみが 景品に。',
    shateki: 'コルク6発で 景品を ねらおう。落とした景品が もらえる。',
    tsumi: 'ゆれる積み木を 落として 高く積もう。8だんで 🥉、14だんで 🏆。',
    puzzle: '3×3 の絵を すべらせて もとに もどそう。できたら 記念メダル。',
    pinball: 'フリッパーで 打ち返す 本格ピンボール。確変・スーパーボール・マルチボール。遊び放題(メダルは 使いません)。'
  };
  var NOTE = '<small>メダル・光るかけら・景品は この島の中だけの 遊びのものです。本物のお金では 買えず、お金や品物には かわりません。</small>';
  function firstGift(CS) { if (CS && CS.first) { CS.first = 0; CS.m += 100; var A = asobi(); if (A && A.save) A.save(); return '<p>🪙 ようこそ。はじめての おくりもの <b>100枚</b>!</p>'; } return ''; }

  function openSheet(m) {
    var d = m.d, kind = d['種類'], A = asobi();
    if (kind === '窓口') return windowSheet();
    if (kind === 'メダル') {
      var CS = cas(); if (!CS || !A || !A.cas) return sheet('<h4>' + esc(d['名前']) + '</h4><p>台を じゅんび中です。少したってから もう一度どうぞ。</p>');
      var hi = firstGift(CS);
      return sheet('<h4>' + (d['絵文字'] || '🎰') + ' ' + esc(d['名前']) + '</h4>' + hi + '<p>' + (DESC[d.id] || '') + '</p><p>いまの メダル <b>' + fmt(CS.m) + '</b>枚</p>' +
        '<div class="row"><button class="go" id="ghGo"' + (CS.m < 1 ? ' disabled' : '') + '>▶ あそぶ</button>' + (CS.m < 30 ? '<button id="ghWin">🪙 メダルの窓口へ</button>' : '') + '</div>' + NOTE,
        function (S) { var g = S.querySelector('#ghGo'), w = S.querySelector('#ghWin'); if (g) g.onclick = function () { closeSheet(); A.cas.open(d.id); }; if (w) w.onclick = windowSheet; });
    }
    if (kind === 'かけら') {
      if (!A || !A.gc) return sheet('<h4>' + esc(d['名前']) + '</h4><p>台を じゅんび中です。</p>');
      var c = A.coins ? A.coins() : 0;
      return sheet('<h4>' + (d['絵文字'] || '🎮') + ' ' + esc(d['名前']) + '</h4><p>' + (DESC[d.id] || '') + '</p><p>💎 光るかけら <b>' + c + '</b>こ <small>(かけらは 地下の 鍾乳洞を 歩くと 集まります)</small></p>' +
        '<div class="row"><button class="go" id="ghGo"' + (c < 1 ? ' disabled' : '') + '>▶ あそぶ(💎1)</button><button id="ghFree">おためし(景品なし)</button></div>' + NOTE,
        function (S) {
          S.querySelector('#ghGo').onclick = function () { if (!A.spend || !A.spend(1)) return; closeSheet(); A.gc.open(d.id, false); };
          S.querySelector('#ghFree').onclick = function () { closeSheet(); A.gc.open(d.id, true); };
        });
    }
    if (kind === 'ピンボール') {
      var K = window.OBRA_kaisha;
      return sheet('<h4>' + (d['絵文字'] || '🕹️') + ' ' + esc(d['名前']) + '</h4><p>' + DESC.pinball + '</p><p><small>ふだんは 島の会社 ROUGEX TREE の 3階の 休憩所に あります。</small></p><div class="row"><button class="go" id="ghGo"' + (K && K.pinball ? '' : ' disabled') + '>▶ あそぶ</button></div>',
        function (S) { S.querySelector('#ghGo').onclick = function () { closeSheet(); K.pinball(); }; });
    }
    if (kind === '居酒屋') return izaSheet(m);
  }
  function windowSheet() {
    var A = asobi(), CS = cas(); if (!A || !CS) return sheet('<h4>🪙 メダルの窓口</h4><p>じゅんび中です。</p>');
    var hi = firstGift(CS), c = A.coins ? A.coins() : 0, g = CS.gift !== today(), rec = CS.m < 30 && Date.now() - (CS.rec || 0) > 10 * 60 * 1000;
    sheet('<h4>🪙 メダルの窓口</h4>' + hi + '<p>いまの メダル <b>' + fmt(CS.m) + '</b>枚 ・ 💎 ' + c + '</p><div class="row">' +
      '<button id="cwA"' + (c < 1 ? ' disabled' : '') + '>💎1 → 50枚</button><button id="cwB"' + (c < 5 ? ' disabled' : '') + '>💎5 → 300枚</button>' +
      (g ? '<button id="cwG" class="go">🎁 今日の おくりもの 200枚</button>' : '') + (rec ? '<button id="cwR" class="go">☕ 休けいの おくりもの 60枚</button>' : '') + '</div>' +
      '<p><small>メダルは この島の中だけの 遊びのメダルです。本物のお金では 買えません。お金や品物には かえられず、人にも わたせません。地下の メダルの大広間と 同じ メダルです。' + (g ? '' : ' 今日の おくりものは もらいました。また あした。') + '</small></p>',
      function (S) {
        function done(n) { CS.m += n; if (A.save) A.save(); windowSheet(); }
        var a = S.querySelector('#cwA'), b = S.querySelector('#cwB'), gg = S.querySelector('#cwG'), r = S.querySelector('#cwR');
        if (a) a.onclick = function () { if (A.spend && A.spend(1)) done(50); };
        if (b) b.onclick = function () { if (A.spend && A.spend(5)) done(300); };
        if (gg) gg.onclick = function () { CS.gift = today(); done(200); };
        if (r) r.onclick = function () { CS.rec = Date.now(); done(60); };
      });
  }
  // 居酒屋ノブの ミニゲーム(遊ぶときだけ 読みこむ)
  var izaP = null;
  function izaLoad() {
    if (window.IZGAME) return Promise.resolve();
    if (izaP) return izaP;
    window.IZGAME_BASE = 'izakaya_game/';
    function js(src) { return new Promise(function (ok, ng) { var s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = function () { izaP = null; ng(new Error(src)); }; document.head.appendChild(s); }); }
    izaP = js('izakaya_game/games.js').then(function () { return js('izakaya_game/game-kit.js'); });
    return izaP;
  }
  function izaSheet(m) {
    var d = m.d, BK = 'obra_hiroba_iza', best = store(BK) || {}, b = best[d.id] || 0;
    sheet('<h4>' + (d['絵文字'] || '🏮') + ' ' + esc(d['名前']) + '</h4><p>居酒屋ノブの お店で 遊べる ミニゲームです。ここでは 遊び放題。</p>' + (b ? '<p>この島での 自分の最高: <b>' + fmt(b) + '</b></p>' : '') +
      '<div class="row"><button class="go" id="ghGo">▶ あそぶ</button></div>',
      function (S) {
        S.querySelector('#ghGo').onclick = function () {
          var bt = S.querySelector('#ghGo'); bt.disabled = true; bt.textContent = 'じゅんび中…';
          izaLoad().then(function () {
            closeSheet(); window.OBRA_HOLD = true;
            IZGAME.open({ game: d.id, any: true, seed: 'obra-hiroba-' + dayKey(), best: ((store(BK + '_day') || {})[dayKey() + d.id]) || 0,
              onEnd: function (score, aborted) {
                if (aborted) return '';
                var bb = store(BK) || {}, dd = store(BK + '_day') || {}, k = dayKey() + d.id, msg = '';
                if (score > (dd[k] || 0)) { dd[k] = score; store(BK + '_day', dd); }
                if (score > (bb[d.id] || 0)) { bb[d.id] = score; store(BK, bb); msg = '🎉 この島での 自分の最高を 更新!'; }
                return msg;
              },
              onClose: function () { window.OBRA_HOLD = false; } });
          }).catch(function () { bt.disabled = false; bt.textContent = '▶ あそぶ'; var p = document.createElement('p'); p.textContent = 'ゲームを 読みこめませんでした。電波のよい所で もう一度どうぞ。'; S.appendChild(p); });
        };
      });
  }

  // ================= 毎コマ =================
  function tick(dt, tt) {
    if (!built) return;
    var p = H.getPos(), dC = Math.hypot(p.x - CX, p.y - CY), vis = dC < 170 && p.view === 'walk' || dC < 400 && p.view !== 'walk';
    if (vis && !made) make();
    if (!made) return;
    ROOT.visible = vis; if (!vis) { if (!BTN.hidden) BTN.hidden = true; return; }
    if (bulbs) { bulbs.star.rotation.y = tt * 0.8; bulbs.pm.size = 0.18 + 0.1 * NIGHT + 0.03 * Math.sin(tt * 3); bulbs.pm.opacity = 0.6 + 0.4 * NIGHT; bulbs.sign.rotation.y = tt * 0.25; }
    if (dC < R + 4 && !entered) { entered = true; if (H.hint) H.hint('🎮 ' + (D['名前'] || 'ゲーム広場') + ' ・ ゲーム機の前に立つと 遊べます'); }
    if (dC > R + 12) entered = false;
    var cand = null, cd = 1.7, busy = window.OBRA_HOLD || document.body.classList.contains('hito-talk') || p.view !== 'walk';
    if (!busy && dC < R + 3) MACH.forEach(function (m) { var d = Math.hypot(p.x - m.fx, p.y - m.fy); if (d < cd) { cd = d; cand = m; } });
    if (cand !== near) { near = cand; if (!near) closeSheet(); }
    if (near) { var t = (near.d['種類'] === '窓口' ? '🪙 ' : '🎮 ') + near.d['名前'] + (near.d['種類'] === '窓口' ? ' を ひらく' : ' で あそぶ'); if (BTN.textContent !== t) BTN.textContent = t; }
    var hide = !near || !!SHEET; if (BTN.hidden !== hide) BTN.hidden = hide;
  }
  function walk(x, y, g) {        // ゲーム機の中は 通れない(台から 離れる向きは 通れる)
    if (!made || Math.abs(x - CX) > R + 2 || Math.abs(y - CY) > R + 2) return null;
    var cur = null;
    for (var i = 0; i < MACH.length; i++) {
      var m = MACH[i], dn = Math.hypot(x - m.x, y - m.y); if (dn > 0.75) continue;
      if (!cur) cur = H.getPos(); if (dn < Math.hypot(cur.x - m.x, cur.y - m.y) - 0.001) return false;
    }
    if (Math.hypot(x - CX, y - CY) < 0.45) { if (!cur) cur = H.getPos(); if (Math.hypot(x - CX, y - CY) < Math.hypot(cur.x - CX, cur.y - CY)) return false; }
    return null;
  }

  // ================= 差しこむ =================
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: 'ゲーム広場',
    build: function (host) {
      H = host; T = host.THREE;
      dataP.then(function (j) { D = j; if (!inKikan(D['期間'])) return; prepare(); buildUI(); built = true; }).catch(function (e) { console.error('game_hiroba: 設計図 game_hiroba.json を読めませんでした', e); });
    },
    night: function (n) { NIGHT = n; },
    tick: function (dt, tt) { try { tick(dt, tt); } catch (e) { console.error('game_hiroba tick', e); built = false; } },
    walk: walk
  });
  window.OBRA_hiroba = {          // 確かめ用
    info: function () { return { built: built, made: made, n: MACH.length, c: [CX, CY], near: near ? near.d.id : null, sheet: !!SHEET }; },
    go: function (id) { var m = null; MACH.forEach(function (q) { if (q.d.id === id) m = q; }); if (!m) return false; __obra.at(m.fx - m.nx * 0.3, m.fy - m.ny * 0.3, Math.atan2(m.nx, -m.ny), -0.12); return true; },
    open: function (id) { var m = null; MACH.forEach(function (q) { if (q.d.id === id) m = q; }); if (m) openSheet(m); return !!m; },
    machines: function () { return MACH.map(function (m) { return { id: m.d.id, kind: m.d['種類'], x: +m.x.toFixed(1), y: +m.y.toFixed(1), z: +m.z.toFixed(2) }; }); }
  };
})();
