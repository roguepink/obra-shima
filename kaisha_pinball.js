/* オブラ・エテルナ 島の会社 ROUGEX TREE 3階の休憩所 ── ピンボール「ROUGEX TREE ピンボール」(2026-12-06 第1版)
   ノブさん「1つだけなので かなり本格的に。人気のアプリを参考に、確変のような仕組み・スーパーボールのように はねる仕組みなど、
            いろいろな要素を集めて。後ろでデジタルが回るような形で、複雑だけどシンプルなイメージ」
   メダルは使わない(遊び放題・点数で遊ぶ)。ctx で使うのは THREE・root・save/load・ac・sfx・vibrate・toast・close・record(あれば)だけ。

   台の作り(オリジナル。本物の台の型だけを参考にする):
     下: フリッパー2本・スリングショット2つ・左右のインレーン/アウトレーン・左アウトレーンのキックバック・救いのポスト(ボールセーブ中)
     まん中: 「TREE」の落ちる的4枚 ── 全部たおすと 奥の「スタートの穴」が開く(パチンコの電チューのまね)
             スタートの穴に入ると 後ろの電光(ドット)の数字が回る。そろうと大当たり「TREE FEVER」(2球・点数2倍)
             奇数でそろうと「確変」(的が開きっぱなし・そろいやすい・点数2倍・台の光が虹色)。保留は4つまで(色で先読み)
     左右: ランプ2本(高い所を通って 反対のインレーンへもどる・交差する)・オービット2本(上を回って反対へ)・左オービットのスピナー
     左右の壁: 「P I N K」の的 ── 全部当てると スーパーボール(よくはねる・虹色・分身して3球・重力が少し軽い)
     上: トップレーン3本(フリッパーで光を動かす。全部で ボーナス倍率+1。打ち出し直後の光るレーン=スキルショット)・バンパー3つ
     ミッション6つ(順番に) → 全部で ウィザードモード「ROUGEX TREE 大祭り」(4球・全部のスイッチが大きな点・虹)
     コンボ・ジャックポット(大当たり中のランプ)・スーパージャックポット(大当たり中のスタートの穴)・エキストラボール・ボーナスの数え上げ
     ゆらし(上にはらう / ゆらすボタン)。やりすぎると「ティルト」(台の光が消える・そのボールはおしまい)
     社員(会社の8人)が ときどき ちらっと出てきて ひとこと(冗談半分)。
   物理: 2Dの台の上を 細かく区切って計算(1歩でボールの半径の3割より進まない)・フリッパーは回る速さを ボールに伝える・
         はまったら自動で救う・外に出たら もどす(試しで数える)。 */
(function () {
  'use strict';
  var G = window.OBRA_casino_games = window.OBRA_casino_games || {};
  function pinball(ctx) {
    var THREE = ctx.THREE, root = ctx.root, TAU = Math.PI * 2;
    var dead = false, SIM = false;
    function rnd(a, b) { return a + Math.random() * (b - a); }
    function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
    function fmt(n) { n = Math.floor(n); return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ','); }
    function pick(a) { return a[Math.floor(Math.random() * a.length)]; }

    // ================= 記録 =================
    var REC = ctx.load('pinball'); if (!REC || typeof REC !== 'object') REC = {};
    REC.best = +REC.best || 0; REC.plays = +REC.plays || 0; REC.combo = +REC.combo || 0; REC.kak = +REC.kak || 0; REC.fever = +REC.fever || 0;
    REC.jp = +REC.jp || 0; REC.sb = +REC.sb || 0; REC.wiz = +REC.wiz || 0; REC.skill = +REC.skill || 0;
    if (!REC.mis || typeof REC.mis !== 'object') REC.mis = {};
    if (!Array.isArray(REC.top)) REC.top = [];
    function persist() { if (!SIM) { try { ctx.save('pinball', REC); } catch (e) {} } }

    // ================= 台の形(2D の台。x=横 -5〜5.75、y=縦 0=フリッパーの下、上が +) =================
    var BR = 0.27;                         // ボールの半径
    var GRAV = 20, VMAX = 52, ARCDRAG = 0.9, LV0 = 27.45, LV1 = 1.5;
    var SEG = [], CIR = [], SENS = [], POSTS = [];
    function seg(ax, ay, bx, by, o) {
      o = o || {}; var dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, l = Math.sqrt(l2);
      var s = { ax: ax, ay: ay, bx: bx, by: by, dx: dx, dy: dy, l2: l2, l: l, r: o.r || 0.05, e: o.e == null ? 0.42 : o.e, fr: o.fr == null ? 0.03 : o.fr,
        kind: o.kind || 'wall', id: o.id || '', one: !!o.one, drag: o.drag || 0, on: true, look: o.look || 'metal', h: o.h || 0.42, kick: o.kick || 0,
        nx: -dy / l, ny: dx / l };
      var m = s.r + BR + 0.05;
      s.x0 = Math.min(ax, bx) - m; s.x1 = Math.max(ax, bx) + m; s.y0 = Math.min(ay, by) - m; s.y1 = Math.max(ay, by) + m;
      SEG.push(s); return s;
    }
    function poly(pts, o) { for (var i = 0; i < pts.length - 1; i++) seg(pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], o); }
    function cir(x, y, r, o) { o = o || {}; var c = { x: x, y: y, r: r, e: o.e == null ? 0.7 : o.e, kind: o.kind || 'post', id: o.id || '', kick: o.kick || 0, on: true, fl: 0 }; CIR.push(c); return c; }
    function sens(ax, ay, bx, by, id, o) { o = o || {}; var s = { ax: ax, ay: ay, bx: bx, by: by, dx: bx - ax, dy: by - ay, id: id, nx: -(by - ay), ny: bx - ax, on: true, dir: o.dir || 0 }; SENS.push(s); return s; }

    // 外の壁(木)
    var XL = -5.0, XR = 5.75, XS = 5.0, ARC_C = [0.375, 15.0], ARC_R = 5.375;
    seg(XL, -1.2, XL, 15.0, { look: 'wood', h: 0.75, e: 0.38 });
    var arcPts = []; for (var ai = 0; ai <= 26; ai++) { var aa = Math.PI - ai * Math.PI / 26; arcPts.push([ARC_C[0] + Math.cos(aa) * ARC_R, ARC_C[1] + Math.sin(aa) * ARC_R]); }
    poly(arcPts, { look: 'none', h: 0.75, e: 0.38, fr: 0.01, drag: 1 });   // 見た目は なめらかな 1つの形(下で作る)
    seg(XR, 15.0, XR, -1.2, { look: 'wood', h: 0.75, e: 0.38 });
    // 打ち出しのレーン
    seg(XS, 0.3, XR, 0.3, { look: 'metal', e: 0.1 });
    seg(XS, -1.2, XS, 14.8, { look: 'metal', h: 0.5 });
    var GATE = seg(XS, 14.8, 5.67, 15.9, { look: 'gate', one: true, h: 0.3 });     // 一方通行の戸(打ち出しは通る・もどりは はね返す)
    // オービット(左右の外の道)
    // 内がわの壁。P I N K の的は 壁そのもの(出っぱらない = はまらない)
    var PINK = [];
    [-1, 1].forEach(function (s) {
      seg(4.2 * s, 8.4, 4.2 * s, 8.75, { look: 'neon', h: 0.5 }); seg(4.2 * s, 9.3, 4.2 * s, 9.4, { look: 'neon', h: 0.5 }); seg(4.2 * s, 9.95, 4.2 * s, 14.6, { look: 'neon', h: 0.5 });
      [[8.75, 9.3], [9.4, 9.95]].forEach(function (q, j) {
        var i = (s < 0 ? 0 : 2) + j, sg = seg(4.2 * s, q[0], 4.2 * s, q[1], { look: 'none', kind: 'pink', id: 'p' + i, e: 0.45 });
        PINK[i] = { s: sg, lit: false, fl: 0, x: 4.2 * s, y: (q[0] + q[1]) / 2, ch: 'PINK'[i] };
      });
    });
    cir(-4.2, 8.4, 0.1, { e: 0.6 }); cir(4.2, 8.4, 0.1, { e: 0.6 }); cir(-4.2, 14.6, 0.08, { e: 0.5 }); cir(4.2, 14.6, 0.08, { e: 0.5 });
    seg(XL, 6.8, -4.0, 5.4, { look: 'metal' }); seg(XS, 6.8, 4.0, 5.4, { look: 'metal' });          // オービットの出口(インレーンの方へ)
    cir(-4.0, 5.4, 0.1, { e: 0.6 }); cir(4.0, 5.4, 0.1, { e: 0.6 });
    // インレーン・アウトレーン
    [-1, 1].forEach(function (s) {
      seg(4.2 * s, 4.6, 4.2 * s, 2.9, { look: 'metal' }); seg(4.2 * s, 2.9, 2.2 * s, 1.85, { look: 'metal' }); seg(4.2 * s, 2.9, 4.2 * s, -1.2, { look: 'metal' });
      cir(4.2 * s, 4.6, 0.13, { e: 0.72, kind: 'post' });
      seg(2.2 * s, 1.85, 2.2 * s, -1.2, { look: 'none', e: 0.3 });   // フリッパーの根もとの下(すき間に もぐらない)
      // スリングショット(三角。内がわの長い辺が はじく)
      var A = [3.4 * s, 4.7], B = [3.4 * s, 3.33], C = [2.4 * s, 2.8];
      seg(A[0], A[1], B[0], B[1], { look: 'rubber', e: 0.6, r: 0.07 }); seg(B[0], B[1], C[0], C[1], { look: 'rubber', e: 0.5, r: 0.07 });
      seg(A[0], A[1], C[0], C[1], { look: 'sling', e: 0.72, r: 0.08, kind: 'sling', id: s < 0 ? 'slL' : 'slR', kick: 13 });
      cir(A[0], A[1], 0.12, { e: 0.6 }); cir(B[0], B[1], 0.1, { e: 0.5 }); cir(C[0], C[1], 0.12, { e: 0.6 });
    });
    // スタートの穴の囲いと「TREE」の的(4枚)
    seg(-1.0, 7.0, -1.0, 8.9, { look: 'neon', h: 0.45 }); seg(1.0, 7.0, 1.0, 8.9, { look: 'neon', h: 0.45 });
    cir(-1.0, 8.9, 0.1, { e: 0.6 }); cir(1.0, 8.9, 0.1, { e: 0.6 }); cir(-1.0, 7.0, 0.1, { e: 0.6 }); cir(1.0, 7.0, 0.1, { e: 0.6 });
    var DROPS = [];
    for (var di = 0; di < 4; di++) { var dx0 = -0.95 + di * 0.475; var ds = seg(dx0 + 0.02, 7.0, dx0 + 0.455, 7.0, { look: 'none', kind: 'drop', id: 'd' + di, e: 0.35, r: 0.06 }); DROPS.push({ s: ds, up: true, y: 0, x: dx0 + 0.2375 }); }
    // 穴の上は あけておく(上から ころがりこむのも あり = パチンコの まぐれ)
    var SAUCER = { x: 0, y: 8.15, r: 0.36 };
    // ランプの入口(左右)
    var RAMPS = [];
    [-1, 1].forEach(function (s) {
      var Dx = 0.41 * s, Dy = 0.91, Sx = 2.45 * s, Sy = 9.0, Ln = 1.8, Px = Dy * 0.5, Py = -Dx * 0.5;   // P = 道の はば(D に直角)
      var Ex = Sx + Dx * Ln, Ey = Sy + Dy * Ln;
      seg(Sx - Px, Sy - Py, Ex - Px, Ey - Py, { look: 'neon', h: 0.5 }); seg(Sx + Px, Sy + Py, Ex + Px, Ey + Py, { look: 'neon', h: 0.5 });
      cir(Sx - Px, Sy - Py, 0.1, { e: 0.6 }); cir(Sx + Px, Sy + Py, 0.1, { e: 0.6 });
      var Bx = Ex + Dx * 0.8, By = Ey + Dy * 0.8;
      seg(Ex - Px, Ey - Py, Bx - Px, By - Py, { look: 'none' }); seg(Ex + Px, Ey + Py, Bx + Px, By + Py, { look: 'none' }); seg(Bx - Px, By - Py, Bx + Px, By + Py, { look: 'none', e: 0.2 });
      // 入口の外がわの すき間を ふさぐ(はまり止め): 下からは ふた、上からは 坂(ころがって 外へ)
      seg(4.2 * s, 10.6, s < 0 ? Ex - Px : Ex + Px, s < 0 ? Ey - Py : Ey + Py, { look: 'metal', h: 0.35 });
      seg(4.2 * s, 12.3, s < 0 ? Bx + Px : Bx - Px, s < 0 ? By + Py : By - Py, { look: 'metal', h: 0.35 });
      RAMPS.push({ s: s, id: s < 0 ? 'rampL' : 'rampR', ex: Ex, ey: Ey, dx: Dx, dy: Dy, sx: Sx, sy: Sy, px: Px, py: Py });
      sens(Ex - Px, Ey - Py, Ex + Px, Ey + Py, s < 0 ? 'rampL' : 'rampR');
    });
    // バンパー
    var BUMP = [cir(-1.35, 14.25, 0.58, { kind: 'bump', id: 'b0', e: 0.6, kick: 17 }), cir(1.35, 14.25, 0.58, { kind: 'bump', id: 'b1', e: 0.6, kick: 17 }), cir(0, 12.7, 0.58, { kind: 'bump', id: 'b2', e: 0.6, kick: 17 })];
    // トップレーン
    [-1.8, -0.6, 0.6, 1.8].forEach(function (x) { seg(x, 16.4, x, 17.5, { look: 'metal', h: 0.35 }); cir(x, 17.5, 0.09, { e: 0.5 }); cir(x, 16.4, 0.1, { e: 0.65 }); });
    [-1.2, 0, 1.2].forEach(function (x, i) { sens(x - 0.6, 16.95, x + 0.6, 16.95, 'lane' + i); });
    // そのほかのセンサー
    sens(XL, 8.6, -4.2, 8.6, 'orbLin'); sens(4.2, 8.6, XS, 8.6, 'orbRin');           // オービットの入口
    sens(XL, 14.4, -4.2, 14.4, 'orbLtop'); sens(4.2, 14.4, XS, 14.4, 'orbRtop');     // オービットの上(ここを上に通ったら1本)
    sens(XL, 9.7, -4.2, 9.7, 'spin');                                                   // スピナー
    sens(XL, 1.4, -4.2, 1.4, 'outL'); sens(4.2, 1.4, XS, 1.4, 'outR');               // アウトレーン
    sens(-4.2, 3.6, -3.4, 3.6, 'inL'); sens(3.4, 3.6, 4.2, 3.6, 'inR');               // インレーン
    sens(XS, 14.0, XR, 14.0, 'shoot');                                                  // 打ち出しのレーンの上
    // 救いのポスト(ボールセーブ中に まん中に出る)
    var CPOST = cir(0, 0.82, 0.2, { e: 0.55, kind: 'cpost' }); CPOST.on = false;
    // フリッパー
    var FL = 1.7, FR1 = 0.25, FR2 = 0.13, TH0 = -0.53, TH1 = 0.53, WUP = 23, WDN = 15;
    var FLIP = [{ px: -2.0, py: 1.6, dir: 1, base: 0, th: TH0, w: 0, on: false, id: 'L' }, { px: 2.0, py: 1.6, dir: -1, base: Math.PI, th: TH0, w: 0, on: false, id: 'R' }];
    function fAng(f) { return f.base + f.dir * f.th; }
    // 中に入ってはいけない所(試しで数える・入ったら もどす)
    var DEAD = [
      [[-4.2, 2.9], [-2.2, 1.85], [-2.2, -1.2], [-4.2, -1.2]], [[4.2, 2.9], [2.2, 1.85], [2.2, -1.2], [4.2, -1.2]],
      [[-3.4, 4.7], [-3.4, 3.33], [-2.4, 2.8]], [[3.4, 4.7], [3.4, 3.33], [2.4, 2.8]]
    ];
    function inPoly(x, y, P) { var c = false; for (var i = 0, j = P.length - 1; i < P.length; j = i++) { if (((P[i][1] > y) !== (P[j][1] > y)) && (x < (P[j][0] - P[i][0]) * (y - P[i][1]) / (P[j][1] - P[i][1]) + P[i][0])) c = !c; } return c; }
    // ランプの道(3D: x, y(台), 高さ)
    var RPATH = [
      [[-3.19, 10.64, 0.04], [-3.55, 11.7, 0.55], [-3.85, 13.2, 1.35], [-3.5, 15.1, 2.1], [-2.3, 16.7, 2.55], [0, 17.5, 2.75], [2.3, 17.1, 2.7], [3.65, 15.7, 2.35], [3.95, 13.2, 1.85], [3.9, 10.2, 1.35], [3.85, 7.6, 0.85], [3.8, 5.4, 0.35], [3.8, 4.45, 0.03]],
      [[3.19, 10.64, 0.04], [3.55, 11.7, 0.6], [3.85, 13.2, 1.5], [3.4, 15.3, 2.5], [2.2, 17.2, 3.15], [0, 18.15, 3.35], [-2.2, 17.7, 3.2], [-3.6, 16.0, 2.75], [-3.95, 13.2, 2.05], [-3.9, 10.2, 1.45], [-3.85, 7.6, 0.9], [-3.8, 5.4, 0.35], [-3.8, 4.45, 0.03]]
    ];

    // ================= ゲームの状態 =================
    var balls = [];                 // {x,y,vx,vy,st:'lane'|'field'|'held'|'ramp',...}
    var state = 'attract', ballNo = 0, ballsLeft = 0, score = 0, extraBalls = 0, games = 0;
    var tilt = 0, tilted = false, tiltWarn = 0;
    var saveT = 0, saveGrace = 0;
    var bonusX = 1, lanes = [false, false, false], skillLane = -1, skillT = 0;
    var kickback = false, extraLit = false;
    var combo = 0, comboT = 0, lastShot = '', orbFrom = { L: -9, R: -9 };
    var mission = 0, misCnt = 0, missionsDone = 0;
    var MIS = [
      { id: 'bump', name: 'バンパーを 30回', n: 30 }, { id: 'ramp', name: 'ランプを 4回', n: 4 }, { id: 'tree', name: 'TREE を たおす', n: 1 },
      { id: 'orb', name: 'オービット 3回', n: 3 }, { id: 'hole', name: 'スタートの穴に 3回', n: 3 }, { id: 'combo', name: '3コンボ', n: 1 }
    ];
    var fever = 0, feverKak = false, kakuhen = false, kakT = 0, superT = 0, wizT = 0, jpVal = 1000000, jpN = 0;
    var holds = [], spin = null, openT = 0;
    var plunge = 0, plunging = false, autoPlay = false, autoQ = { L: -1, R: -1 }, autoMiss = 0.1, lastLaunch = -9;
    var CNT = { bump: 0, ramp: 0, orb: 0, drop: 0, spin: 0, pink: 0, lane: 0, hole: 0 };
    var ST = { esc: 0, rescue: 0, maxV: 0, drains: 0, spins: 0, hits: 0, kak: 0, sb: 0, wiz: 0, jp: 0, mis: 0, ramps: 0, orbs: 0, holes: 0, bumps: 0, games: 0, saves: 0, tilts: 0, kicks: 0, skill: 0, combos: 0, extra: 0, reach: 0 };
    var T = 0;   // 台の時計
    var bonusShow = null, overT = 0, recDone = false, kimaT = 80, bumpT = 0, mulT = 0;
    var spinVis = 0, spinnerA = 0, spinnerW = 0;
    var lightMode = 'normal';

    // ================= 音 =================
    var AU = { c: null, o: null, nb: null, last: {}, w: 0, n: 0, bgm: 0, bgT: 0, step: 0 };
    var SFB = { flip: 'click', bump: 'ball', sling: 'ball', drop: 'stop', spinner: '', ramp: 'spin', lane: 'coin', hole: 'drop', reel: '', stop: 'stop', reach: 'tease', fever: 'big', kak: 'big', jp: 'win', drain: 'lose', tilt: 'lose', save: 'win', skill: 'win', combo: 'coin', boing: 'ball', launch: 'spin', mission: 'win', start: 'click', talk: '', warn: 'tease', kick: 'drop', extra: 'big', open: 'win', target: 'stop', post: '' };
    function auc() {
      if (SIM) return null;
      if (AU.c) return AU.c.state === 'closed' ? null : AU.c;
      var c = null; try { c = ctx.ac ? ctx.ac() : null; } catch (e) { c = null; } if (!c || !c.createOscillator) return null;
      try { AU.o = c.createGain(); AU.o.gain.value = 0.9; AU.o.connect(c.destination); var n = c.sampleRate | 0, b = c.createBuffer(1, n, c.sampleRate), dd = b.getChannelData(0); for (var i = 0; i < n; i++) dd[i] = Math.random() * 2 - 1; AU.nb = b; AU.c = c; } catch (e) { return null; }
      return c;
    }
    function os(c, f, len, vol, type, f2, dl, lfo, lfd) {
      var t = c.currentTime + (dl || 0), o = c.createOscillator(), gn = c.createGain(); o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + len);
      gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(vol, t + 0.008); gn.gain.exponentialRampToValueAtTime(0.0004, t + len); o.connect(gn); gn.connect(AU.o);
      if (lfo) { var l = c.createOscillator(), lg = c.createGain(); l.frequency.value = lfo; lg.gain.value = lfd || 10; l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + len + 0.05); }
      o.start(t); o.stop(t + len + 0.05);
    }
    function nz(c, len, vol, ft, f1, f2, q, dl) {
      var t = c.currentTime + (dl || 0), s = c.createBufferSource(), fl = c.createBiquadFilter(), gn = c.createGain(); s.buffer = AU.nb; s.loop = true; fl.type = ft || 'bandpass'; fl.frequency.setValueAtTime(f1, t); if (f2) fl.frequency.exponentialRampToValueAtTime(f2, t + len); fl.Q.value = q || 1;
      gn.gain.setValueAtTime(0.0001, t); gn.gain.linearRampToValueAtTime(vol, t + Math.min(0.01, len * 0.3)); gn.gain.exponentialRampToValueAtTime(0.0004, t + len); s.connect(fl); fl.connect(gn); gn.connect(AU.o);
      s.start(t, Math.random() * 0.5); s.stop(t + len + 0.05);
    }
    function snd(n, v) {
      if (SIM) return;
      var k = performance.now(); if (AU.last[n] && k - AU.last[n] < (n === 'reel' || n === 'spinner' ? 40 : 60)) return; AU.last[n] = k;
      if (k - AU.w > 120) { AU.w = k; AU.n = 0; } if (++AU.n > 7) return;
      var c = auc(); if (!c) { if (SFB[n]) { try { ctx.sfx(SFB[n]); } catch (e) {} } return; }
      v = v || 1; var i;
      try {
        if (n === 'flip') { nz(c, 0.05, 0.07, 'lowpass', 1400, 300, 0.8); os(c, 95, 0.07, 0.06, 'square', 48); }
        else if (n === 'bump') { os(c, 360 + Math.random() * 60, 0.13, 0.055, 'square', 150); nz(c, 0.07, 0.05, 'bandpass', 2600, 0, 1.4); }
        else if (n === 'sling') { nz(c, 0.06, 0.07, 'highpass', 1800, 0, 0.8); os(c, 230, 0.09, 0.045, 'square', 110); }
        else if (n === 'drop') { os(c, 150, 0.12, 0.07, 'triangle', 70); nz(c, 0.05, 0.05, 'lowpass', 900, 0, 0.7); }
        else if (n === 'target') { os(c, 520, 0.09, 0.05, 'square', 260); }
        else if (n === 'spinner') { os(c, 1700 + Math.random() * 300, 0.025, 0.025, 'square'); }
        else if (n === 'ramp') { os(c, 260, 0.6, 0.04, 'sawtooth', 1040); os(c, 390, 0.6, 0.025, 'square', 1560, 0.05); }
        else if (n === 'lane') { os(c, 880, 0.09, 0.04, 'sine', 1320); }
        else if (n === 'hole') { os(c, 120, 0.3, 0.08, 'sine', 55); nz(c, 0.12, 0.05, 'lowpass', 700, 200, 0.8); }
        else if (n === 'reel') { os(c, 1100 + Math.random() * 500, 0.03, 0.018, 'square'); }
        else if (n === 'stop') { os(c, 660, 0.08, 0.05, 'square', 440); }
        else if (n === 'reach') { os(c, 520, 1.1, 0.04, 'sawtooth', 1250, 0, 7, 30); os(c, 780, 1.1, 0.02, 'square', 1870, 0.05, 7, 30); }
        else if (n === 'fever') { var F = [523, 659, 784, 1047, 784, 1047, 1319, 1568], Tm = [0, 0.11, 0.22, 0.34, 0.5, 0.6, 0.72, 0.86]; for (i = 0; i < F.length; i++) { os(c, F[i], i === F.length - 1 ? 0.9 : 0.16, 0.045, 'square', 0, Tm[i]); os(c, F[i] / 2, i === F.length - 1 ? 0.9 : 0.16, 0.03, 'triangle', 0, Tm[i]); } nz(c, 1.0, 0.04, 'highpass', 5000, 0, 0.6, 0.86); }
        else if (n === 'kak') { for (i = 0; i < 12; i++) os(c, 440 * Math.pow(2, i / 6), 0.14, 0.035, i % 2 ? 'square' : 'triangle', 0, i * 0.06); os(c, 1760, 1.0, 0.03, 'sine', 0, 0.72, 6, 20); }
        else if (n === 'jp') { var J = [262, 330, 392, 523, 659]; for (i = 0; i < 5; i++) os(c, J[i], 1.1, 0.028, 'sawtooth', 0, 0, 5, 3); nz(c, 0.8, 0.06, 'highpass', 3500, 0, 0.6); os(c, 1047, 0.5, 0.04, 'square', 2093, 0.3); }
        else if (n === 'drain') { os(c, 420, 0.9, 0.05, 'triangle', 80); os(c, 300, 0.9, 0.03, 'sine', 60, 0.15); }
        else if (n === 'tilt') { os(c, 82, 1.0, 0.08, 'sawtooth', 70, 0, 8, 18); nz(c, 0.6, 0.04, 'lowpass', 400, 0, 0.7); }
        else if (n === 'warn') { os(c, 300, 0.18, 0.05, 'square', 0, 0); os(c, 300, 0.18, 0.05, 'square', 0, 0.25); }
        else if (n === 'save') { os(c, 988, 0.2, 0.04, 'sine'); os(c, 1319, 0.4, 0.04, 'sine', 0, 0.12); }
        else if (n === 'skill') { var S2 = [784, 988, 1175, 1568]; for (i = 0; i < 4; i++) os(c, S2[i], 0.2, 0.04, 'square', 0, i * 0.07); }
        else if (n === 'combo') { var b0 = 523 * Math.pow(2, Math.min(combo, 8) / 12); os(c, b0, 0.15, 0.04, 'square'); os(c, b0 * 1.5, 0.25, 0.035, 'square', 0, 0.08); }
        else if (n === 'boing') { os(c, 180 + Math.random() * 60, 0.3, 0.05, 'sine', 620, 0, 12, 50); }
        else if (n === 'launch') { nz(c, 0.35, 0.06, 'bandpass', 400, 2400, 1.2); }
        else if (n === 'mission') { var M2 = [659, 784, 988, 1319, 1568]; for (i = 0; i < 5; i++) os(c, M2[i], 0.22, 0.04, 'triangle', 0, i * 0.08); os(c, 1975, 0.6, 0.03, 'sine', 0, 0.42, 7, 15); }
        else if (n === 'start') { os(c, 523, 0.1, 0.04, 'square'); os(c, 784, 0.18, 0.04, 'square', 0, 0.1); }
        else if (n === 'kick') { nz(c, 0.25, 0.08, 'lowpass', 900, 120, 0.8); os(c, 70, 0.25, 0.08, 'sine', 40); }
        else if (n === 'extra') { var E2 = [523, 659, 784, 1047, 1319, 1047, 1319, 1568]; for (i = 0; i < 8; i++) os(c, E2[i], 0.12, 0.04, 'square', 0, i * 0.07); }
        else if (n === 'open') { os(c, 600, 0.3, 0.04, 'sine', 1200); os(c, 900, 0.3, 0.03, 'sine', 1800, 0.1); }
        else if (n === 'post') { os(c, 1200, 0.2, 0.03, 'sine', 2400); }
        else if (n === 'talk') { for (i = 0; i < 7; i++) os(c, (v || 1) * (380 + Math.random() * 260), 0.06, 0.03, 'square', 0, i * 0.075); }
      } catch (e) {}
    }
    function bgmTick() {   // 大当たり・確変・大祭りのときだけ 小さな音楽
      var c = AU.c; if (!c || SIM) return;
      var want = wizT > 0 ? 3 : fever > 0 ? 2 : kakuhen ? 1 : 0; if (!want) return;
      var now = c.currentTime; if (AU.bgT < now) AU.bgT = now + 0.05;
      var stepLen = want === 3 ? 0.12 : 0.14;
      var BASS = want === 1 ? [57, 57, 64, 57, 60, 60, 67, 64] : [45, 45, 52, 45, 48, 48, 55, 52];
      try {
        while (AU.bgT < now + 0.3) {
          var s = AU.step++ % 16, f = 440 * Math.pow(2, (BASS[(s >> 1) % 8] - 69) / 12), dl = AU.bgT - now;
          if (s % 2 === 0) os(c, f, stepLen * 1.6, 0.03, 'triangle', 0, dl);
          if (s % 4 === 2) nz(c, 0.04, 0.02, 'highpass', 7000, 0, 0.7, dl);
          if (want >= 2 && s % 4 === 0) os(c, f * 4, 0.08, 0.012, 'square', 0, dl);
          AU.bgT += stepLen;
        }
      } catch (e) {}
    }
    function vib(ms) { if (!SIM) { try { ctx.vibrate(ms); } catch (e) {} } }

    // ================= 画面の部品(HTML) =================
    var wrap = document.createElement('div');
    wrap.style.cssText = 'position:absolute;inset:0;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-touch-callout:none;overflow:hidden;background:#070915';
    root.appendChild(wrap);
    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    var cv = renderer.domElement; cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    wrap.appendChild(cv);
    var css = document.createElement('style');
    css.textContent =
      '.pbHud{position:absolute;left:0;right:0;top:0;display:flex;align-items:flex-start;justify-content:space-between;padding:6px 10px 0 52px;pointer-events:none;font-family:"Hiragino Sans",system-ui,sans-serif;color:#fff;text-shadow:0 1px 3px #000,0 0 8px rgba(0,0,0,.8)}' +
      '.pbSc{font:900 22px/1.1 "Hiragino Sans",system-ui,sans-serif;letter-spacing:.5px}.pbSc small{display:block;font-size:12px;font-weight:700;color:#ffd38a;opacity:.95}' +
      '.pbR{text-align:right;font-size:14px;font-weight:800;line-height:1.35}.pbR b{color:#ff6fb5;font-size:18px}' +
      '.pbHelp{position:absolute;left:10px;top:8px;border:1px solid rgba(227,194,122,.6);background:rgba(10,14,34,.8);color:#e3c27a;border-radius:999px;width:34px;height:34px;font-size:16px;z-index:3}' +
      '.pbNudge{position:absolute;left:50%;bottom:max(10px,env(safe-area-inset-bottom));transform:translateX(-50%);border:1px solid rgba(255,111,181,.7);background:rgba(30,10,30,.7);color:#ffc2e0;border-radius:999px;padding:8px 16px;font:800 14px "Hiragino Sans",system-ui,sans-serif;z-index:3}' +
      '.pbNudge:active{transform:translateX(-50%) translateY(2px)}' +
      '.pbBig{position:absolute;left:50%;top:30%;transform:translate(-50%,-50%) scale(.6);opacity:0;transition:transform .3s,opacity .3s;color:#fff;font:900 34px "Hiragino Sans",system-ui,sans-serif;white-space:nowrap;pointer-events:none;text-align:center;line-height:1.15}' +
      '.pbBig.show{opacity:1;transform:translate(-50%,-50%) scale(1)}.pbBig small{display:block;font-size:17px;font-weight:800}' +
      '.pbTalk{position:absolute;top:58px;left:50%;transform:translateX(-50%) translateY(-8px);max-width:86%;background:rgba(255,250,240,.96);color:#2a1630;border-radius:14px;padding:7px 12px;font:700 14px/1.4 "Hiragino Sans",system-ui,sans-serif;opacity:0;transition:opacity .25s,transform .25s;pointer-events:none;box-shadow:0 3px 12px rgba(0,0,0,.5);white-space:nowrap}' +
      '.pbTalk.show{opacity:1;transform:translateX(-50%) translateY(0)}.pbTalk b{color:#d0287a;margin-right:6px}' +
      '.pbHint{position:absolute;left:0;right:0;top:63%;text-align:center;color:#ffe6b0;font:800 15px/1.6 "Hiragino Sans",system-ui,sans-serif;text-shadow:0 1px 4px #000,0 0 10px #000;pointer-events:none}' +
      '.pbCard{position:absolute;inset:0;background:rgba(5,7,15,.88);display:flex;align-items:center;justify-content:center;padding:16px;z-index:5}.pbCard>div{max-width:420px;background:#141a3a;border:1px solid rgba(255,111,181,.5);border-radius:16px;padding:16px;color:#d6cfe6;font-size:14px;line-height:1.75;max-height:100%;overflow:auto}' +
      '.pbCard h3{margin:0 0 6px;color:#ff8cc4}.pbCard b{color:#fff}.pbCard table{width:100%;border-collapse:collapse;font-size:14px}.pbCard td{border-top:1px solid rgba(255,140,196,.25);padding:3px 4px}.pbCard td+td{text-align:right;color:#ffd38a}' +
      '.pbBtn{border:1px solid rgba(255,140,196,.7);background:#2a1640;color:#ffd0e8;border-radius:14px;padding:10px 18px;font-size:15px;font-weight:800}' +
      '.pbFlash{position:absolute;inset:0;pointer-events:none;opacity:0}' +
      '.pbNum{position:absolute;left:0;top:0;font:900 26px "Hiragino Sans",system-ui,sans-serif;color:#fff;text-shadow:0 0 10px rgba(255,80,170,.9),0 2px 3px #000;pointer-events:none;white-space:nowrap;opacity:0}';
    wrap.appendChild(css);
    var flashEl = document.createElement('div'); flashEl.className = 'pbFlash'; wrap.appendChild(flashEl);
    var hud = document.createElement('div'); hud.className = 'pbHud';
    hud.innerHTML = '<div class="pbSc"><span id="pbScore">0</span><small id="pbMis"></small></div><div class="pbR"><span id="pbBall"></span><br><b id="pbMul"></b></div>';
    wrap.appendChild(hud);
    var scoreEl = hud.querySelector('#pbScore'), misEl = hud.querySelector('#pbMis'), ballEl = hud.querySelector('#pbBall'), mulEl = hud.querySelector('#pbMul');
    var help = document.createElement('button'); help.className = 'pbHelp'; help.textContent = '？'; wrap.appendChild(help);
    var nudgeB = document.createElement('button'); nudgeB.className = 'pbNudge'; nudgeB.textContent = 'ゆらす'; wrap.appendChild(nudgeB);
    var bigEl = document.createElement('div'); bigEl.className = 'pbBig'; wrap.appendChild(bigEl);
    var talkEl = document.createElement('div'); talkEl.className = 'pbTalk'; wrap.appendChild(talkEl);
    var hintEl = document.createElement('div'); hintEl.className = 'pbHint'; wrap.appendChild(hintEl);
    var gauge = document.createElement('div');
    gauge.style.cssText = 'position:absolute;right:8px;bottom:70px;width:18px;height:150px;border:1px solid rgba(255,220,160,.7);border-radius:9px;overflow:hidden;background:linear-gradient(to top,rgba(122,216,255,.4) 0 34%,rgba(255,210,74,.4) 34% 66%,rgba(255,111,181,.45) 66% 95%,rgba(255,80,80,.7) 96%);pointer-events:none;opacity:0;transition:opacity .2s;z-index:2';
    gauge.innerHTML = '<div style="position:absolute;left:0;right:0;bottom:0;height:0;background:linear-gradient(to top,#ffe2a8,#ff4fa3);opacity:.9"></div>';
    var gaugeBar = gauge.firstChild; wrap.appendChild(gauge); var gaugeOn = false;
    // 横の画面のときは 電光を 左に大きく出す
    var sideDmd = document.createElement('canvas'); sideDmd.width = 640; sideDmd.height = 200;
    sideDmd.style.cssText = 'position:absolute;left:12px;top:50%;transform:translateY(-50%);width:34%;max-width:420px;height:auto;border:3px solid #6a3d22;border-radius:10px;box-shadow:0 0 22px rgba(255,79,163,.45);display:none;pointer-events:none;z-index:1';
    wrap.appendChild(sideDmd); var sideG = sideDmd.getContext('2d'), landscape = false;
    var bigT = 0, talkT = 0, flashT = 0, flashCol = '255,200,120';
    function bigText(t, sub, sec, col) {
      if (SIM) return; bigEl.innerHTML = t + (sub ? '<small>' + sub + '</small>' : '');
      bigEl.style.textShadow = '0 0 18px ' + (col || '#ff4fa3') + ',0 0 34px ' + (col || '#ff4fa3') + ',0 3px 4px #000';
      bigEl.classList.add('show'); bigT = sec || 1.6;
    }
    function flash(sec, col) { if (SIM) return; flashT = Math.max(flashT, sec || 0.5); flashCol = col || '255,200,120'; }
    var NUMS = [];
    for (var ni = 0; ni < 5; ni++) { var nd = document.createElement('div'); nd.className = 'pbNum'; wrap.appendChild(nd); NUMS.push({ el: nd, t: 0, x: 0, y: 0, h: 0, on: false }); }
    function popNum(txt, x, y, col) {
      if (SIM) return; var best = NUMS[0], i; for (i = 1; i < NUMS.length; i++) if (NUMS[i].t < best.t) best = NUMS[i];
      best.t = 1.3; best.x = x; best.y = y; best.el.textContent = txt; best.el.style.color = col || '#fff';
    }
    help.onclick = function (e) {
      e.stopPropagation(); if (wrap.querySelector('.pbCard')) return;
      var mis = 0; for (var k in REC.mis) if (REC.mis[k]) mis++;
      var c = document.createElement('div'); c.className = 'pbCard';
      c.innerHTML = '<div><h3>ROUGEX TREE ピンボール</h3>' +
        '<p>画面の<b>左はんぶん</b>で左のフリッパー、<b>右はんぶん</b>で右のフリッパー。<br>ボールを打ち出すときは <b>右を長おし → はなす</b>(長いほど強い)。<br><b>上にはらう</b>か「ゆらす」で台をゆらせます(やりすぎると ティルト)。</p>' +
        '<p><b>TREE</b> の的を全部たおすと、奥の<b>スタートの穴</b>が開きます。穴に入ると 後ろの数字が回って、そろうと<b>大当たり</b>。奇数でそろうと<b>確変</b>。</p>' +
        '<p>左右のかべの <b>P・I・N・K</b> を全部当てると <b>スーパーボール</b>。ランプ・オービット・コンボ・ミッションも ねらってみてください。</p>' +
        '<h3 style="margin-top:10px">きろく</h3><table>' +
        '<tr><td>いちばんの点数</td><td>' + fmt(REC.best) + '</td></tr><tr><td>遊んだ回数</td><td>' + REC.plays + ' 回</td></tr>' +
        '<tr><td>大当たり / 確変</td><td>' + REC.fever + ' / ' + REC.kak + ' 回</td></tr><tr><td>スーパーボール</td><td>' + REC.sb + ' 回</td></tr>' +
        '<tr><td>ジャックポット</td><td>' + REC.jp + ' 回</td></tr><tr><td>いちばんのコンボ</td><td>' + REC.combo + '</td></tr>' +
        '<tr><td>ミッション(全6)</td><td>' + mis + ' / 6</td></tr><tr><td>大祭り</td><td>' + REC.wiz + ' 回</td></tr></table>' +
        '<p style="font-size:13px;color:#a99fc0">お金は いりません。点数で遊ぶ台です。</p>' +
        '<p style="text-align:center;margin:8px 0 0"><button class="pbBtn" id="pbOK">とじる</button></p></div>';
      wrap.appendChild(c); c.querySelector('#pbOK').onclick = function (ev) { ev.stopPropagation(); wrap.removeChild(c); };
      c.addEventListener('pointerdown', function (ev) { ev.stopPropagation(); });
    };

    // ================= 社員(ちらっと出てくる) =================
    var STAFF = [
      { id: 'nobu', n: 'NOBU 社長', skin: '#e9c4a0', hair: '#1b1b1b', hs: 0, acc: 'cap', col: '#ff4fa3', pitch: 0.8 },
      { id: 'arjun', n: 'アルジュン', skin: '#a87650', hair: '#151010', hs: 1, acc: 'none', col: '#ffd24a', pitch: 0.9 },
      { id: 'freya', n: 'フレイヤ', skin: '#f6dcc8', hair: '#f0d27a', hs: 2, acc: 'none', col: '#7ad8ff', pitch: 1.3 },
      { id: 'lucas', n: 'ルーカス', skin: '#c99670', hair: '#3a2416', hs: 3, acc: 'band', col: '#5cf0a0', pitch: 1.0 },
      { id: 'amara', n: 'アマラ', skin: '#6b4430', hair: '#0e0a08', hs: 4, acc: 'none', col: '#ffa04a', pitch: 1.25 },
      { id: 'mateo', n: 'マテオ', skin: '#c08a62', hair: '#20140c', hs: 5, acc: 'beard', col: '#ff6a6a', pitch: 0.95 },
      { id: 'chloe', n: 'クロエ', skin: '#f3d6c2', hair: '#4a2a1a', hs: 6, acc: 'glasses', col: '#c49aff', pitch: 1.35 },
      { id: 'yui', n: 'ユイ', skin: '#f2d2b6', hair: '#2a1a14', hs: 7, acc: 'bow', col: '#ff8cc4', pitch: 1.45 }
    ];
    // 名前の字の色: 男性=青・女性=ピンク(2026-12-06 ノブさん「男性か女性か分からないから色で分けて」)
    var SEXC = { nobu: '#1d6fc4', arjun: '#1d6fc4', lucas: '#1d6fc4', mateo: '#1d6fc4', freya: '#d02f7c', amara: '#d02f7c', chloe: '#d02f7c', yui: '#d02f7c', sofia: '#d02f7c' };
    var LINES = {
      start: [['yui', 'いってらっしゃ〜い!'], ['nobu', 'よし、いい点 たのむぞ'], ['mateo', '今日は 当たる気がする!']],
      drain: [['lucas', 'あ〜っ…!'], ['arjun', 'バグじゃないです、実力です'], ['chloe', 'いまのは 取れたわね'], ['mateo', 'ドンマイ!']],
      save: [['freya', 'セーフ! 守っておきました'], ['yui', 'もう1回どうぞ〜']],
      tilt: [['freya', 'ゆらしすぎです。止めました'], ['nobu', 'こらこら…'], ['chloe', '台は大事にしてね']],
      warn: [['freya', 'それ以上は 危ないですよ'], ['arjun', '台が ガタガタいってます']],
      fever: [['nobu', 'でかした!!'], ['amara', 'きた〜〜!'], ['mateo', 'お祭りだ〜!']],
      kak: [['amara', '確変! 流行の先どり!'], ['yui', '台を 虹色に ぬりました!']],
      jp: [['nobu', 'ボーナス 出すぞ〜!'], ['lucas', 'それ、点検で 見つけたやつ!']],
      skill: [['chloe', '…まあ、悪くないわ'], ['lucas', 'いい打ち出し!']],
      reach: [['yui', 'がんばれ〜!'], ['mateo', 'そろえ〜!'], ['amara', 'いける いける!']],
      miss: [['chloe', 'おしい。でも もう1回'], ['lucas', 'あと1つでしたね…']],
      sb: [['mateo', 'ぼよよ〜ん!'], ['yui', 'ボールに 虹を ぬりました']],
      wiz: [['nobu', '全員 集合!! 大祭りだ!'], ['amara', '会社じゅう 大さわぎ!']],
      rescue: [['arjun', 'はまってたので 出しました'], ['lucas', 'よいしょっと!']],
      idle: [['yui', 'コーヒー いれました〜'], ['arjun', '見回り中です'], ['amara', 'それ、流行りの打ち方?'], ['mateo', 'もっと 派手にいこう!'], ['chloe', 'ちゃんと 見てるわよ'], ['nobu', '休憩も 仕事のうち!']],
      mission: [['nobu', 'ミッション達成! えらい!'], ['amara', 'いい感じ!']],
      over: [['nobu', 'おつかれさま!'], ['yui', 'また遊んでね〜'], ['chloe', '次は もっと いけるわ']]
    };
    var peek = { t: 0, who: 0, side: 1, line: '' }, idleT = 25;
    function staffIdx(id) { for (var i = 0; i < STAFF.length; i++) if (STAFF[i].id === id) return i; return 0; }
    function say(kind) {
      if (SIM) return; var L = LINES[kind]; if (!L) return; var q = pick(L), i = staffIdx(q[0]);
      peek.t = 3.2; peek.who = i; peek.side = Math.random() < 0.5 ? -1 : 1; peek.line = q[1];
      talkEl.innerHTML = '<b style="color:' + (SEXC[STAFF[i].id] || '') + '">' + STAFF[i].n + '</b>' + q[1]; talkEl.classList.add('show'); talkT = 3.0; snd('talk', STAFF[i].pitch);
      dmdFace = { i: i, t: 2.6, line: q[1] };
      setStaffFace(i); idleT = rnd(35, 60);
    }

    // ================= 立体 =================
    var scene = new THREE.Scene(); scene.background = new THREE.Color(0x070915);
    var cam = new THREE.PerspectiveCamera(50, 1, 0.5, 200);
    var hemi = new THREE.HemisphereLight(0xc8d0ff, 0x30202a, 0.65); scene.add(hemi);
    var key = new THREE.DirectionalLight(0xfff2e0, 0.75); key.position.set(-4, 24, 10); scene.add(key);
    var pl1 = new THREE.PointLight(0xff5fb0, 1.4, 26); pl1.position.set(-3, 4, -14); scene.add(pl1);
    var pl2 = new THREE.PointLight(0xffc070, 1.2, 26); pl2.position.set(3, 4, -4); scene.add(pl2);
    function ctex(w, h, draw) { var c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); var t = new THREE.CanvasTexture(c); t.anisotropy = 4; t.colorSpace = THREE.SRGBColorSpace; return t; }
    function phong(o) { return new THREE.MeshPhongMaterial(o); }
    var DISP = [];   // 片づける物
    function keep(o) { DISP.push(o); return o; }
    // R のマーク(100 の箱で描く)
    function rMark(g, x, y, s, fill, stroke) {
      g.save(); g.translate(x, y); g.scale(s / 100, s / 100); g.beginPath();
      g.moveTo(4, 0); g.lineTo(62, 0); g.arc(62, 34, 34, -Math.PI / 2, Math.PI / 2); g.lineTo(42, 68); g.lineTo(42, 56); g.lineTo(62, 56); g.arc(62, 34, 22, Math.PI / 2, -Math.PI / 2, true); g.lineTo(15, 12); g.closePath();
      g.moveTo(0, 22); g.lineTo(46, 22); g.lineTo(46, 33); g.lineTo(13, 33); g.lineTo(13, 100); g.lineTo(0, 100); g.closePath();
      g.moveTo(17, 41); g.lineTo(31, 41); g.lineTo(66, 100); g.lineTo(52, 100); g.closePath();
      g.moveTo(44, 70); g.lineTo(58, 70); g.lineTo(92, 100); g.lineTo(76, 100); g.closePath();
      if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.lineWidth = 2.2; g.strokeStyle = stroke; g.stroke(); }
      g.restore();
    }
    var glowTex = keep(ctex(64, 64, function (g, w, h) { var r = g.createRadialGradient(32, 32, 0, 32, 32, 32); r.addColorStop(0, 'rgba(255,255,255,1)'); r.addColorStop(0.25, 'rgba(255,255,255,.55)'); r.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }));
    // ---- 台の絵 ----
    var FX0 = -5.25, FX1 = 6.0, FY0 = -1.3, FY1 = 20.6, FW = FX1 - FX0, FH = FY1 - FY0;
    var fieldTex = keep(ctex(768, 1536, function (g, w, h) {
      function X(x) { return (x - FX0) / FW * w; } function Y(y) { return (1 - (y - FY0) / FH) * h; } var S = w / FW, i, k;
      var bg = g.createLinearGradient(0, 0, 0, h); bg.addColorStop(0, '#1d0f3c'); bg.addColorStop(0.45, '#0f1438'); bg.addColorStop(0.8, '#0a1a3a'); bg.addColorStop(1, '#071026'); g.fillStyle = bg; g.fillRect(0, 0, w, h);
      // 木の板目(木造の会社)
      g.globalAlpha = 0.07; for (i = 0; i < 40; i++) { g.strokeStyle = i % 3 ? '#d9a066' : '#000'; g.lineWidth = 1 + (i % 4); var xx = (i / 40) * w; g.beginPath(); g.moveTo(xx, 0); for (k = 0; k <= 20; k++) g.lineTo(xx + Math.sin(k * 0.7 + i) * 4, k * h / 20); g.stroke(); } g.globalAlpha = 1;
      // 星
      for (i = 0; i < 140; i++) { var sx = Math.random() * w, sy = Math.random() * h * 0.55; g.fillStyle = 'rgba(255,240,220,' + (0.2 + Math.random() * 0.6) + ')'; g.fillRect(sx, sy, Math.random() < 0.1 ? 2.4 : 1.3, Math.random() < 0.1 ? 2.4 : 1.3); }
      // 上の 木のタワー(シルエット)と 月
      g.fillStyle = 'rgba(255,230,170,.16)'; g.beginPath(); g.arc(X(3.0), Y(18.6), 0.9 * S, 0, TAU); g.fill();
      g.fillStyle = 'rgba(255,170,90,.10)'; for (i = 0; i < 7; i++) { var ty = 13.2 + i * 0.85, hw = 2.1 - i * 0.27; g.beginPath(); g.moveTo(X(-hw), Y(ty)); g.lineTo(X(hw), Y(ty)); g.lineTo(X(hw * 0.75), Y(ty + 0.8)); g.lineTo(X(-hw * 0.75), Y(ty + 0.8)); g.closePath(); g.fill(); }
      // 海と波(下の方)
      var sea = g.createLinearGradient(0, Y(7.5), 0, Y(-1)); sea.addColorStop(0, 'rgba(40,90,170,0)'); sea.addColorStop(0.35, 'rgba(30,80,160,.35)'); sea.addColorStop(1, 'rgba(10,40,100,.6)'); g.fillStyle = sea; g.fillRect(0, Y(7.5), w, Y(-1.3) - Y(7.5));
      g.lineWidth = 3; for (i = 0; i < 9; i++) { g.strokeStyle = 'rgba(140,210,255,' + (0.08 + i * 0.025) + ')'; g.beginPath(); for (k = 0; k <= 60; k++) { var wx = k / 60 * w, wy = Y(6.2 - i * 0.75) + Math.sin(k * 0.55 + i * 1.7) * 5; if (k) g.lineTo(wx, wy); else g.moveTo(wx, wy); } g.stroke(); }
      // まん中の 大きな R(ピンクの光)
      var cx = X(0), cy = Y(4.6);
      var halo = g.createRadialGradient(cx, cy, 10, cx, cy, 3.2 * S); halo.addColorStop(0, 'rgba(255,90,170,.35)'); halo.addColorStop(1, 'rgba(255,90,170,0)'); g.fillStyle = halo; g.beginPath(); g.arc(cx, cy, 3.2 * S, 0, TAU); g.fill();
      var rg = g.createLinearGradient(0, cy - 1.2 * S, 0, cy + 1.2 * S); rg.addColorStop(0, '#ff9ccc'); rg.addColorStop(1, '#d6337f');
      rMark(g, cx - 1.05 * S, cy - 1.1 * S, 2.2 * S, rg, 'rgba(255,225,160,.9)');
      // ミッションの輪
      g.strokeStyle = 'rgba(227,194,122,.55)'; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 1.85 * S, Math.PI * 1.1, Math.PI * 1.9); g.stroke();
      // 文字
      g.textAlign = 'center'; g.textBaseline = 'middle';
      g.font = '900 ' + (0.5 * S) + 'px "Hiragino Sans",sans-serif'; g.fillStyle = '#ffe2a8'; g.shadowColor = '#ff4fa3'; g.shadowBlur = 14; g.fillText('ROUGEX TREE', cx, Y(2.55)); g.shadowBlur = 0;
      g.font = '700 ' + (0.24 * S) + 'px "Hiragino Sans",sans-serif'; g.fillStyle = 'rgba(255,200,230,.8)'; g.fillText('by ROGUE PINK', cx, Y(2.05));
      g.font = '900 ' + (0.36 * S) + 'px "Hiragino Sans",sans-serif'; g.fillStyle = '#fff4d6';
      ['T', 'R', 'E', 'E'].forEach(function (ch, j) { g.fillText(ch, X(-0.71 + j * 0.475), Y(6.45)); });
      g.font = '800 ' + (0.2 * S) + 'px "Hiragino Sans",sans-serif'; g.fillStyle = '#ffd38a'; g.fillText('スタート', X(0), Y(9.25));
      g.fillStyle = 'rgba(255,220,160,.75)'; g.fillText('ボーナス倍率', X(0), Y(3.42)); g.fillText('ホールド', X(0), Y(5.42));
      g.save(); g.translate(X(-2.95), Y(10.0)); g.rotate(-0.42); g.fillStyle = '#ffd38a'; g.fillText('ランプ', 0, 0); g.restore();
      g.save(); g.translate(X(2.95), Y(10.0)); g.rotate(0.42); g.fillStyle = '#ffd38a'; g.fillText('ランプ', 0, 0); g.restore();
      g.fillStyle = 'rgba(255,220,160,.7)'; g.fillText('キック', X(-4.6), Y(2.6)); g.fillText('バック', X(-4.6), Y(2.35));
      g.font = '900 ' + (0.28 * S) + 'px "Hiragino Sans",sans-serif'; g.fillStyle = '#fff'; g.fillText('もう1回', X(0), Y(-0.15));
      // 金の線(かべに そって)
      g.strokeStyle = 'rgba(227,194,122,.35)'; g.lineWidth = 2;
      g.beginPath(); g.arc(X(ARC_C[0]), Y(ARC_C[1]), (ARC_R - 0.35) * S, Math.PI, TAU); g.stroke();
      // レーンの床(打ち出しのレーンは 金属)
      g.fillStyle = 'rgba(160,170,200,.12)'; g.fillRect(X(XS), Y(15), X(XR) - X(XS), Y(-1.3) - Y(15));
      // 下の かざり(エプロンの上)
      g.fillStyle = 'rgba(0,0,0,.35)'; g.fillRect(0, Y(-0.55), w, h - Y(-0.55));
    }));
    var fieldMat = keep(phong({ map: fieldTex, shininess: 60, specular: 0x333333 }));
    var fieldM = new THREE.Mesh(keep(new THREE.PlaneGeometry(FW, FH)), fieldMat); fieldM.rotation.x = -Math.PI / 2; fieldM.position.set((FX0 + FX1) / 2, 0, -(FY0 + FY1) / 2); scene.add(fieldM);
    // ---- かべ(まとめて描く) ----
    var boxG = keep(new THREE.BoxGeometry(1, 1, 1));
    var WALLMAT = { wood: keep(phong({ color: 0x6a3d22, shininess: 30, specular: 0x332211 })), metal: keep(phong({ color: 0xc9ced8, shininess: 110, specular: 0xffffff })), neon: keep(phong({ color: 0xc9ced8, shininess: 110, specular: 0xffffff })), rubber: keep(phong({ color: 0xf4f0e8, shininess: 20 })), sling: keep(phong({ color: 0xf4f0e8, shininess: 20 })), gate: keep(phong({ color: 0xffd38a, shininess: 90, specular: 0xffffff })) };
    var neonMat = keep(new THREE.MeshBasicMaterial({ color: 0xff4fa3 }));
    (function () {
      var groups = {}; SEG.forEach(function (s) { if (s.look === 'none') return; (groups[s.look] = groups[s.look] || []).push(s); });
      var m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), sc = new THREE.Vector3();
      Object.keys(groups).forEach(function (k) {
        var L = groups[k], im = new THREE.InstancedMesh(boxG, WALLMAT[k], L.length);
        L.forEach(function (s, i) {
          var th = k === 'wood' ? 0.22 : k === 'rubber' || k === 'sling' ? 0.14 : 0.1;
          e.set(0, -Math.atan2(s.dy, s.dx), 0); q.setFromEuler(e); p.set((s.ax + s.bx) / 2, s.h / 2, -(s.ay + s.by) / 2); sc.set(s.l + (k === 'wood' ? 0.08 : 0.02), s.h, th);
          m4.compose(p, q, sc); im.setMatrixAt(i, m4);
        });
        scene.add(im);
        if (k === 'neon') {   // かべの上の ピンクの光の線
          var nm = new THREE.InstancedMesh(boxG, neonMat, L.length);
          L.forEach(function (s, i) { e.set(0, -Math.atan2(s.dy, s.dx), 0); q.setFromEuler(e); p.set((s.ax + s.bx) / 2, s.h + 0.03, -(s.ay + s.by) / 2); sc.set(s.l, 0.06, 0.13); m4.compose(p, q, sc); nm.setMatrixAt(i, m4); });
          scene.add(nm);
        }
      });
      // 柱(ゴム)
      var cyl = keep(new THREE.CylinderGeometry(1, 1, 1, 12)), posts = CIR.filter(function (c) { return c.kind === 'post'; });
      var pm = new THREE.InstancedMesh(cyl, WALLMAT.rubber, posts.length), pm2 = new THREE.InstancedMesh(cyl, WALLMAT.gate, posts.length);
      posts.forEach(function (c, i) { p.set(c.x, 0.22, -c.y); q.identity(); sc.set(c.r, 0.44, c.r); m4.compose(p, q, sc); pm.setMatrixAt(i, m4); p.set(c.x, 0.5, -c.y); sc.set(c.r * 0.55, 0.14, c.r * 0.55); m4.compose(p, q, sc); pm2.setMatrixAt(i, m4); });
      scene.add(pm); scene.add(pm2);
    })();
    // 上の まるい かべ(木)を 1つの形で
    (function () {
      var sh = new THREE.Shape(), n = 48, i, a;
      for (i = 0; i <= n; i++) { a = i * Math.PI / n; sh[i ? 'lineTo' : 'moveTo'](ARC_C[0] + Math.cos(a) * (ARC_R + 0.3), ARC_C[1] + Math.sin(a) * (ARC_R + 0.3)); }
      for (i = n; i >= 0; i--) { a = i * Math.PI / n; sh.lineTo(ARC_C[0] + Math.cos(a) * (ARC_R + 0.03), ARC_C[1] + Math.sin(a) * (ARC_R + 0.03)); }
      var g = keep(new THREE.ExtrudeGeometry(sh, { depth: 0.75, bevelEnabled: false, curveSegments: 4 })); g.rotateX(-Math.PI / 2);
      scene.add(new THREE.Mesh(g, WALLMAT.wood));
      var sh2 = new THREE.Shape();   // 内がわの 金の線
      for (i = 0; i <= n; i++) { a = i * Math.PI / n; sh2[i ? 'lineTo' : 'moveTo'](ARC_C[0] + Math.cos(a) * (ARC_R + 0.1), ARC_C[1] + Math.sin(a) * (ARC_R + 0.1)); }
      for (i = n; i >= 0; i--) { a = i * Math.PI / n; sh2.lineTo(ARC_C[0] + Math.cos(a) * (ARC_R + 0.03), ARC_C[1] + Math.sin(a) * (ARC_R + 0.03)); }
      var g2 = keep(new THREE.ExtrudeGeometry(sh2, { depth: 0.05, bevelEnabled: false })); g2.rotateX(-Math.PI / 2); g2.translate(0, 0.76, 0);
      scene.add(new THREE.Mesh(g2, neonMat));
    })();
    // 横の 木の囲い(台の箱)
    var cabMat = keep(phong({ color: 0x3a2214, shininess: 25 }));
    [[FX0 - 0.25, 0.5, -(FY0 + FY1) / 2, 0.5, 1.0, FH + 0.6], [FX1 + 0.25, 0.5, -(FY0 + FY1) / 2, 0.5, 1.0, FH + 0.6], [(FX0 + FX1) / 2, 0.4, -FY0 + 0.25, FW + 1.0, 0.8, 0.5]].forEach(function (b) {
      var m = new THREE.Mesh(boxG, cabMat); m.position.set(b[0], b[1], b[2]); m.scale.set(b[3], b[4], b[5]); scene.add(m);
    });
    // 金の飾り線(囲いの上)
    var goldMat = keep(new THREE.MeshBasicMaterial({ color: 0xe3c27a }));
    [[FX0 - 0.25, FX0 - 0.25], [FX1 + 0.25, FX1 + 0.25]].forEach(function (xx) { var m = new THREE.Mesh(boxG, goldMat); m.position.set(xx[0], 1.02, -(FY0 + FY1) / 2); m.scale.set(0.12, 0.04, FH + 0.6); scene.add(m); });
    // エプロン(下の板)
    var apronTex = keep(ctex(512, 96, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a1640'); gr.addColorStop(1, '#120a20'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      g.strokeStyle = '#e3c27a'; g.lineWidth = 3; g.strokeRect(4, 4, w - 8, h - 8);
      rMark(g, 18, 18, 60, '#ff6fb5'); rMark(g, w - 78, 18, 60, '#ff6fb5');
      g.fillStyle = '#ffe2a8'; g.font = '900 30px "Hiragino Sans",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('ROUGEX TREE', w / 2, 38);
      g.fillStyle = '#ffb6da'; g.font = '700 17px "Hiragino Sans",sans-serif'; g.fillText('3F 休憩所 ・ ピンボール', w / 2, 70);
    }));
    var apron = new THREE.Mesh(keep(new THREE.PlaneGeometry(6.0, 1.15)), keep(phong({ map: apronTex, shininess: 40 }))); apron.rotation.x = -Math.PI / 2; apron.position.set(0, 0.32, 0.65); scene.add(apron);
    var apronL = new THREE.Mesh(boxG, keep(phong({ color: 0x241436 }))); apronL.position.set(0, 0.15, 0.65); apronL.scale.set(6.0, 0.3, 1.15); scene.add(apronL);
    // ---- 光(ランプ)。全部を 1つの形で描く ----
    var LAMP = [];
    function lamp(x, y, r, col, kind) { var L = { x: x, y: y, r: r || 0.17, col: new THREE.Color(col || 0xff4fa3), v: 0, kind: kind || '' }; LAMP.push(L); return L; }
    var LP = {
      lane: [lamp(-1.2, 16.05, 0.17, 0xffd24a), lamp(0, 16.05, 0.17, 0xffd24a), lamp(1.2, 16.05, 0.17, 0xffd24a)],
      ramp: [lamp(-2.2, 8.55, 0.2, 0xff4fa3), lamp(2.2, 8.55, 0.2, 0xff4fa3)],
      jp: [lamp(-1.85, 7.85, 0.16, 0xffd24a), lamp(1.85, 7.85, 0.16, 0xffd24a)],
      orb: [lamp(-4.6, 7.6, 0.18, 0x7ad8ff), lamp(4.6, 7.6, 0.18, 0x7ad8ff)],
      hold: [lamp(-0.6, 5.85, 0.13, 0xffffff), lamp(-0.2, 5.85, 0.13, 0xffffff), lamp(0.2, 5.85, 0.13, 0xffffff), lamp(0.6, 5.85, 0.13, 0xffffff)],
      tree: [lamp(-0.71, 6.45, 0.21, 0x5cf0a0), lamp(-0.24, 6.45, 0.21, 0x5cf0a0), lamp(0.24, 6.45, 0.21, 0x5cf0a0), lamp(0.71, 6.45, 0.21, 0x5cf0a0)],
      pink: [lamp(-3.8, 9.02, 0.15, 0xff4fa3), lamp(-3.62, 9.67, 0.15, 0xff4fa3), lamp(3.8, 9.02, 0.15, 0xff4fa3), lamp(3.62, 9.67, 0.15, 0xff4fa3)],
      mis: [], bx: [],
      kick: lamp(-4.6, 1.95, 0.16, 0xffa04a), extra: lamp(0, 7.55, 0.14, 0xff6a6a), again: lamp(0, 0.25, 0.22, 0xff4fa3),
      start: lamp(0, 8.15, 0.42, 0xffd24a), chase: [], inl: [lamp(-3.8, 4.1, 0.13, 0x7ad8ff), lamp(3.8, 4.1, 0.13, 0x7ad8ff)]
    };
    for (var mi = 0; mi < 6; mi++) { var ma = Math.PI * (0.88 - mi * 0.152); LP.mis.push(lamp(Math.cos(ma) * 1.85, 4.6 + Math.sin(ma) * 1.85, 0.15, 0xffd24a)); }
    for (var bi = 0; bi < 5; bi++) LP.bx.push(lamp(-1.0 + bi * 0.5, 3.1, 0.13, 0xff8cc4));
    for (var ci = 0; ci < 16; ci++) { var ca = Math.PI * (0.06 + ci * 0.88 / 15); LP.chase.push(lamp(ARC_C[0] + Math.cos(ca) * (ARC_R - 0.55), ARC_C[1] + Math.sin(ca) * (ARC_R - 0.55), 0.12, 0xff4fa3)); }
    var NL = LAMP.length;
    var lampGeo = keep(new THREE.CircleGeometry(1, 16)); lampGeo.rotateX(-Math.PI / 2);
    var lampIM = new THREE.InstancedMesh(lampGeo, keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), NL);
    lampIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NL * 3), 3);
    var glowGeo = keep(new THREE.PlaneGeometry(1, 1)); glowGeo.rotateX(-Math.PI / 2);
    var lampGlow = new THREE.InstancedMesh(glowGeo, keep(new THREE.MeshBasicMaterial({ map: glowTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })), NL);
    lampGlow.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(NL * 3), 3);
    (function () { var m4 = new THREE.Matrix4(); LAMP.forEach(function (L, i) { m4.makeScale(L.r, 1, L.r); m4.setPosition(L.x, 0.012, -L.y); lampIM.setMatrixAt(i, m4); m4.makeScale(L.r * 6, 1, L.r * 6); m4.setPosition(L.x, 0.03, -L.y); lampGlow.setMatrixAt(i, m4); }); })();
    lampGlow.renderOrder = 2; scene.add(lampIM); scene.add(lampGlow);
    var tmpC = new THREE.Color(), hsl = new THREE.Color();
    // ---- バンパー ----
    var bumpCapTex = keep(ctex(128, 128, function (g, w, h) {
      var r = g.createRadialGradient(64, 64, 4, 64, 64, 64); r.addColorStop(0, '#ffffff'); r.addColorStop(0.5, '#ffd0e6'); r.addColorStop(1, '#ff4fa3'); g.fillStyle = r; g.fillRect(0, 0, w, h);
      rMark(g, 36, 34, 58, 'rgba(120,10,60,.85)');
    }));
    var cylG = keep(new THREE.CylinderGeometry(1, 1, 1, 24));
    var bumpBase = new THREE.InstancedMesh(cylG, keep(phong({ color: 0x1a1030, shininess: 60 })), 3);
    var bumpRing = new THREE.InstancedMesh(cylG, keep(phong({ color: 0xd8dce6, shininess: 120, specular: 0xffffff })), 3);
    var bumpCapMat = keep(new THREE.MeshBasicMaterial({ map: bumpCapTex }));
    var bumpCap = []; BUMP.forEach(function (b) { var m = new THREE.Mesh(cylG, bumpCapMat.clone()); keep(m.material); m.position.set(b.x, 0.62, -b.y); m.scale.set(b.r * 0.92, 0.14, b.r * 0.92); scene.add(m); bumpCap.push(m); });
    (function () { var m4 = new THREE.Matrix4(); BUMP.forEach(function (b, i) { m4.makeScale(b.r * 1.08, 0.5, b.r * 1.08); m4.setPosition(b.x, 0.25, -b.y); bumpBase.setMatrixAt(i, m4); m4.makeScale(b.r * 1.0, 0.08, b.r * 1.0); m4.setPosition(b.x, 0.36, -b.y); bumpRing.setMatrixAt(i, m4); }); })();
    scene.add(bumpBase); scene.add(bumpRing);
    var bumpHalo = new THREE.InstancedMesh(glowGeo, lampGlow.material, 3); bumpHalo.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(9), 3); bumpHalo.renderOrder = 2; scene.add(bumpHalo);
    // ---- スリング(光るプラスチック) ----
    var slingMat = [keep(phong({ color: 0xff4fa3, emissive: 0x3a0820, transparent: true, opacity: 0.88, shininess: 90 })), keep(phong({ color: 0xff4fa3, emissive: 0x3a0820, transparent: true, opacity: 0.88, shininess: 90 }))];
    [-1, 1].forEach(function (s, i) {
      var sh = new THREE.Shape(); sh.moveTo(3.4 * s, 4.7); sh.lineTo(3.4 * s, 3.33); sh.lineTo(2.4 * s, 2.8); sh.closePath();
      var g = keep(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false })); g.rotateX(-Math.PI / 2); g.translate(0, 0.46, 0);
      var m = new THREE.Mesh(g, slingMat[i]); scene.add(m);
    });
    var slingFl = [0, 0];
    // ---- 落ちる的(TREE)・P I N K の的 ----
    var dropIM = new THREE.InstancedMesh(boxG, keep(phong({ color: 0xffffff, shininess: 80 })), 4); dropIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(12).fill(1), 3); scene.add(dropIM);
    var pinkIM = new THREE.InstancedMesh(boxG, keep(phong({ color: 0xffffff, shininess: 80, emissive: 0x220010 })), 4); pinkIM.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(12).fill(1), 3); scene.add(pinkIM);
    // ---- スタートの穴(チューリップ) ----
    var holeM = new THREE.Mesh(keep(new THREE.CircleGeometry(SAUCER.r, 20)), keep(new THREE.MeshBasicMaterial({ color: 0x050208 }))); holeM.rotation.x = -Math.PI / 2; holeM.position.set(SAUCER.x, 0.02, -SAUCER.y); scene.add(holeM);
    var holeRing = new THREE.Mesh(keep(new THREE.TorusGeometry(SAUCER.r + 0.04, 0.05, 6, 24)), WALLMAT.gate); holeRing.rotation.x = -Math.PI / 2; holeRing.position.set(SAUCER.x, 0.05, -SAUCER.y); scene.add(holeRing);
    var tulMat = keep(phong({ color: 0xff4fa3, emissive: 0x400a24, shininess: 80 }));
    var tul = [-1, 1].map(function (s) { var g = new THREE.Group(), m = new THREE.Mesh(boxG, tulMat); m.scale.set(0.42, 0.4, 0.06); m.position.set(0.21 * s, 0.2, 0); g.add(m); g.position.set(SAUCER.x + 0.38 * s * 0 - 0.0, 0, -(SAUCER.y - 0.42)); scene.add(g); return { g: g, s: s }; });
    // ---- スピナー ----
    var spinnerM = new THREE.Mesh(keep(new THREE.BoxGeometry(0.76, 0.5, 0.04)), keep(phong({ color: 0xffd38a, shininess: 120, specular: 0xffffff, emissive: 0x201000 }))); spinnerM.position.set(-4.6, 0.45, -9.7); scene.add(spinnerM);
    var spinBar = new THREE.Mesh(boxG, WALLMAT.metal); spinBar.position.set(-4.6, 0.72, -9.7); spinBar.scale.set(0.9, 0.04, 0.04); scene.add(spinBar);
    // ---- フリッパー ----
    var flipMat = keep(phong({ color: 0xfff6ea, shininess: 60 })), flipRub = keep(phong({ color: 0xff4fa3, shininess: 30, emissive: 0x2a0616 }));
    var FLM = FLIP.map(function (f) {
      var sh = new THREE.Shape(), n = 10, i, a;
      for (i = 0; i <= n; i++) { a = Math.PI / 2 + i * Math.PI / n; sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * FR1, Math.sin(a) * FR1); }
      for (i = 0; i <= n; i++) { a = -Math.PI / 2 + i * Math.PI / n; sh.lineTo(FL + Math.cos(a) * FR2, Math.sin(a) * FR2); }
      var g = keep(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: false })); g.rotateX(-Math.PI / 2);
      var g2 = keep(new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false })); g2.rotateX(-Math.PI / 2); g2.scale(1.04, 1, 1.25);
      var grp = new THREE.Group(), m = new THREE.Mesh(g, flipMat), r2 = new THREE.Mesh(g2, flipRub); r2.position.y = 0.09; m.position.y = 0.03;
      grp.add(m); grp.add(r2);
      var cap = new THREE.Mesh(cylG, WALLMAT.gate); cap.scale.set(0.11, 0.06, 0.11); cap.position.y = 0.36; grp.add(cap);
      grp.position.set(f.px, 0, -f.py); scene.add(grp); return grp;
    });
    // ---- 救いのポスト・プランジャー ----
    var cpostM = new THREE.Mesh(cylG, keep(new THREE.MeshBasicMaterial({ color: 0xff8cc4 }))); cpostM.scale.set(0.2, 0.5, 0.2); cpostM.position.set(CPOST.x, -0.3, -CPOST.y); scene.add(cpostM);
    var plungerM = new THREE.Mesh(cylG, keep(phong({ color: 0xd8dce6, shininess: 120, specular: 0xffffff }))); plungerM.rotation.x = Math.PI / 2; plungerM.scale.set(0.16, 1.4, 0.16); scene.add(plungerM);
    var plungerKnob = new THREE.Mesh(cylG, keep(phong({ color: 0xff4fa3, shininess: 80 }))); plungerKnob.rotation.x = Math.PI / 2; plungerKnob.scale.set(0.3, 0.3, 0.3); scene.add(plungerKnob);
    // ---- ランプ(高い道) ----
    var rampFloorTex = keep(ctex(64, 256, function (g, w, h) { g.fillStyle = 'rgba(255,120,190,.35)'; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,240,250,.85)'; for (var i = 0; i < 4; i++) { var y = i * 64 + 10; g.beginPath(); g.moveTo(12, y + 34); g.lineTo(32, y + 8); g.lineTo(52, y + 34); g.lineTo(44, y + 34); g.lineTo(32, y + 18); g.lineTo(20, y + 34); g.closePath(); g.fill(); } }));
    rampFloorTex.wrapS = rampFloorTex.wrapT = THREE.RepeatWrapping;
    var RCURVE = [], rampMats = [], railMat = keep(phong({ color: 0x8a90a8, shininess: 90, specular: 0xffffff }));
    RPATH.forEach(function (P, ri) {
      var pts = P.map(function (q) { return new THREE.Vector3(q[0], q[2] + 0.02, -q[1]); });
      var cu = new THREE.CatmullRomCurve3(pts, false, 'centripetal'); var len = cu.getLength();
      var SP = cu.getSpacedPoints(120); RCURVE.push({ cu: cu, len: len, sp: SP });
      // 床(リボン)
      var pos = [], uv = [], idx = [], up = new THREE.Vector3(0, 1, 0), tg = new THREE.Vector3(), sd = new THREE.Vector3();
      for (var i = 0; i < SP.length; i++) {
        var a = SP[Math.max(0, i - 1)], b = SP[Math.min(SP.length - 1, i + 1)]; tg.subVectors(b, a).normalize(); sd.crossVectors(tg, up).normalize().multiplyScalar(0.36);
        pos.push(SP[i].x - sd.x, SP[i].y, SP[i].z - sd.z, SP[i].x + sd.x, SP[i].y, SP[i].z + sd.z); uv.push(0, i / 6, 1, i / 6);
        if (i) { var k = i * 2; idx.push(k - 2, k - 1, k, k - 1, k + 1, k); }
      }
      var fg = keep(new THREE.BufferGeometry()); fg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); fg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); fg.setIndex(idx); fg.computeVertexNormals();
      var fm = keep(new THREE.MeshBasicMaterial({ map: rampFloorTex.clone(), transparent: true, side: THREE.DoubleSide, depthWrite: false, color: 0xffffff }));
      fm.map.wrapS = fm.map.wrapT = THREE.RepeatWrapping; fm.map.needsUpdate = true; keep(fm.map); rampMats.push(fm);
      var fmesh = new THREE.Mesh(fg, fm); fmesh.renderOrder = 3; scene.add(fmesh);
      // 手すり(金属の線 2本)と 支え
      [-1, 1].forEach(function (s2) {
        var rp = SP.filter(function (_, j) { return j % 3 === 0 || j === SP.length - 1; }).map(function (v, j, arr) { var a2 = arr[Math.max(0, j - 1)], b2 = arr[Math.min(arr.length - 1, j + 1)]; tg.subVectors(b2, a2).normalize(); sd.crossVectors(tg, up).normalize().multiplyScalar(0.38 * s2); return new THREE.Vector3(v.x + sd.x, v.y + 0.15, v.z + sd.z); });
        var tc = new THREE.CatmullRomCurve3(rp); var tgm = keep(new THREE.TubeGeometry(tc, 80, 0.026, 4, false)); scene.add(new THREE.Mesh(tgm, railMat));
      });
    });
    // 支えの柱(まとめて)
    (function () {
      var sup = []; RCURVE.forEach(function (rc) { for (var i = 12; i < rc.sp.length - 6; i += 14) { var v = rc.sp[i]; if (v.y > 0.6) sup.push(v); } });
      var im = new THREE.InstancedMesh(boxG, WALLMAT.metal, sup.length), m4 = new THREE.Matrix4();
      sup.forEach(function (v, i) { m4.makeScale(0.05, v.y, 0.05); m4.setPosition(v.x, v.y / 2, v.z); im.setMatrixAt(i, m4); }); scene.add(im);
    })();
    // ---- ボール ----
    var matcapTex = keep(ctex(128, 128, function (g, w, h) {
      var r = g.createRadialGradient(46, 40, 2, 64, 64, 64); r.addColorStop(0, '#ffffff'); r.addColorStop(0.2, '#f2f5fb'); r.addColorStop(0.5, '#a3abbc'); r.addColorStop(0.78, '#4a5266'); r.addColorStop(0.92, '#c3cad8'); r.addColorStop(1, '#5a6070');
      g.fillStyle = r; g.fillRect(0, 0, w, h); g.fillStyle = 'rgba(255,170,220,.35)'; g.beginPath(); g.ellipse(64, 104, 40, 10, 0, 0, TAU); g.fill();
    }));
    var ballGeo = keep(new THREE.SphereGeometry(BR, 20, 14));
    var BMESH = []; for (var bm = 0; bm < 6; bm++) { var mm = new THREE.Mesh(ballGeo, keep(new THREE.MeshMatcapMaterial({ matcap: matcapTex, color: 0xffffff }))); mm.visible = false; scene.add(mm); BMESH.push(mm); }
    // ボールの下の 光(スマホで ボールを 見うしなわない)
    var ballGlow = new THREE.InstancedMesh(glowGeo, lampGlow.material, 6); ballGlow.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(18), 3); ballGlow.renderOrder = 2; ballGlow.frustumCulled = false; scene.add(ballGlow);
    // ボールの光の尾・火花(まとめて 1つ)
    var PN = 220, pPos = new Float32Array(PN * 3), pCol = new Float32Array(PN * 3), PART = [];
    for (var pi = 0; pi < PN; pi++) PART.push({ t: 0, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 1, g: 1, b: 1, life: 1 });
    var pGeo = keep(new THREE.BufferGeometry()); pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3).setUsage(THREE.DynamicDrawUsage)); pGeo.setAttribute('color', new THREE.BufferAttribute(pCol, 3).setUsage(THREE.DynamicDrawUsage));
    var pts = new THREE.Points(pGeo, keep(new THREE.PointsMaterial({ size: 0.42, map: glowTex, vertexColors: true, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, sizeAttenuation: true })));
    pts.frustumCulled = false; pts.renderOrder = 4; scene.add(pts);
    var pNext = 0;
    function spark(x, y, h, n, col, sp, life) {
      if (SIM) return; var c = tmpC.set(col); sp = sp || 4;
      for (var i = 0; i < n; i++) { var p = PART[pNext]; pNext = (pNext + 1) % PN; var a = Math.random() * TAU, u = Math.random(); p.t = p.life = (life || 0.5) * rnd(0.6, 1.2); p.x = x; p.y = h; p.z = -y; p.vx = Math.cos(a) * sp * u; p.vz = Math.sin(a) * sp * u; p.vy = rnd(0.5, 1.6) * sp * 0.6; p.r = c.r; p.g = c.g; p.b = c.b; }
    }
    // ---- 後ろの箱(バックボックス)と 電光(ドット) ----
    var BBY = 21.0, bb = new THREE.Group(); bb.position.set(0.375, 0, -BBY); bb.rotation.x = -0.18; scene.add(bb);
    var bbFrame = new THREE.Mesh(boxG, cabMat); bbFrame.scale.set(11.6, 7.4, 0.8); bbFrame.position.set(0, 3.7, -0.45); bb.add(bbFrame);
    var DW = 160, DH = 50, DP = 4;
    var dLow = document.createElement('canvas'); dLow.width = DW; dLow.height = DH; var dg = dLow.getContext('2d');
    var dOut = document.createElement('canvas'); dOut.width = DW * DP; dOut.height = DH * DP; var dog = dOut.getContext('2d');
    var dOff = document.createElement('canvas'); dOff.width = DW * DP; dOff.height = DH * DP;
    var dMask = document.createElement('canvas'); dMask.width = DW * DP; dMask.height = DH * DP;
    (function () {
      var g = dOff.getContext('2d'); g.fillStyle = '#0c0408'; g.fillRect(0, 0, dOff.width, dOff.height); g.fillStyle = 'rgba(255,90,60,.09)';
      var m = dMask.getContext('2d'); m.fillStyle = '#0a0306'; m.fillRect(0, 0, dMask.width, dMask.height); m.globalCompositeOperation = 'destination-out';
      for (var y = 0; y < DH; y++) for (var x = 0; x < DW; x++) { g.beginPath(); g.arc(x * DP + 2, y * DP + 2, 1.5, 0, TAU); g.fill(); m.beginPath(); m.arc(x * DP + 2, y * DP + 2, 1.65, 0, TAU); m.fill(); }
    })();
    var dmdTex = keep(new THREE.CanvasTexture(dOut)); dmdTex.colorSpace = THREE.SRGBColorSpace; dmdTex.anisotropy = 4;
    var dmdM = new THREE.Mesh(keep(new THREE.PlaneGeometry(10.4, 3.25)), keep(new THREE.MeshBasicMaterial({ map: dmdTex }))); dmdM.position.set(0, 2.55, 0.0); bb.add(dmdM);
    var headTex = keep(ctex(1024, 256, function (g, w, h) {
      var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#2a0f3a'); gr.addColorStop(1, '#0d0a24'); g.fillStyle = gr; g.fillRect(0, 0, w, h);
      for (var i = 0; i < 18; i++) { g.strokeStyle = 'rgba(255,111,181,' + (0.05 + i * 0.01) + ')'; g.lineWidth = 2; g.beginPath(); g.arc(w / 2, h * 1.6, 120 + i * 30, Math.PI * 1.1, Math.PI * 1.9); g.stroke(); }
      var lg = g.createLinearGradient(0, 50, 0, 200); lg.addColorStop(0, '#ffb3d6'); lg.addColorStop(1, '#ff3d96');
      rMark(g, 60, 40, 170, lg, '#ffe2a8'); rMark(g, w - 230, 40, 170, lg, '#ffe2a8');
      g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = '#ff4fa3'; g.shadowBlur = 26;
      g.font = '900 104px "Hiragino Sans",sans-serif'; g.fillStyle = '#fff1d0'; g.fillText('ROUGEX', w / 2, 100);
      g.font = '900 64px "Hiragino Sans",sans-serif'; g.fillStyle = '#ffd38a'; g.fillText('T R E E', w / 2, 190); g.shadowBlur = 0;
      g.strokeStyle = '#e3c27a'; g.lineWidth = 6; g.strokeRect(6, 6, w - 12, h - 12);
    }));
    var headM = new THREE.Mesh(keep(new THREE.PlaneGeometry(10.8, 2.7)), keep(new THREE.MeshBasicMaterial({ map: headTex }))); headM.position.set(0, 5.75, 0.0); bb.add(headM);
    // 箱の上の 光の玉(まとめて)
    var BBL = 13, bbBulb = new THREE.InstancedMesh(keep(new THREE.SphereGeometry(0.16, 8, 6)), keep(new THREE.MeshBasicMaterial({ color: 0xffffff })), BBL);
    bbBulb.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(BBL * 3).fill(1), 3);
    (function () { var m4 = new THREE.Matrix4(); for (var i = 0; i < BBL; i++) { m4.makeTranslation(-5.4 + i * 0.9, 7.45, 0.0); bbBulb.setMatrixAt(i, m4); } })(); bb.add(bbBulb);
    // 光の筋(大当たりのとき 上から ふる)
    var beamTex = keep(ctex(32, 256, function (g, w, h) { var gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, w, h); var gx = g.createLinearGradient(0, 0, w, 0); gx.addColorStop(0, 'rgba(0,0,0,1)'); gx.addColorStop(0.5, 'rgba(0,0,0,0)'); gx.addColorStop(1, 'rgba(0,0,0,1)'); g.globalCompositeOperation = 'destination-out'; g.fillStyle = gx; g.fillRect(0, 0, w, h); }));
    var BEAMS = [];
    for (var bmi = 0; bmi < 4; bmi++) { var bmat = keep(new THREE.MeshBasicMaterial({ map: beamTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, color: 0xff4fa3, side: THREE.DoubleSide })); var bmsh = new THREE.Mesh(keep(new THREE.PlaneGeometry(1.4, 20)), bmat); bmsh.visible = false; bmsh.renderOrder = 5; scene.add(bmsh); BEAMS.push(bmsh); }
    // 社員の顔(ちらっと)
    var faceCan = document.createElement('canvas'); faceCan.width = 128; faceCan.height = 160; var fcg = faceCan.getContext('2d');
    function drawFace(g, f, x, y, s) {   // 顔(64x80 の箱が s=1)
      g.save(); g.translate(x, y); g.scale(s, s);
      g.fillStyle = f.col; g.beginPath(); g.moveTo(6, 80); g.quadraticCurveTo(32, 54, 58, 80); g.fill();   // 服
      rMark(g, 27, 66, 10, '#fff');                                                                       // 胸の R
      g.fillStyle = f.skin; g.beginPath(); g.ellipse(32, 38, 17, 20, 0, 0, TAU); g.fill();
      g.fillStyle = f.hair; var hs = f.hs;
      if (hs === 0) { g.beginPath(); g.ellipse(32, 24, 18, 10, 0, Math.PI, TAU); g.fill(); }
      else if (hs === 1) { g.beginPath(); g.ellipse(32, 23, 18, 11, 0, Math.PI, TAU); g.fill(); g.fillRect(14, 22, 5, 10); g.fillRect(45, 22, 5, 10); }
      else if (hs === 2) { g.beginPath(); g.ellipse(32, 26, 19, 14, 0, Math.PI, TAU); g.fill(); g.fillRect(13, 26, 6, 30); g.fillRect(45, 26, 6, 30); }
      else if (hs === 3) { g.beginPath(); g.ellipse(32, 22, 18, 12, 0, Math.PI, TAU); g.fill(); for (var i = 0; i < 5; i++) { g.beginPath(); g.arc(18 + i * 7, 16, 4, 0, TAU); g.fill(); } }
      else if (hs === 4) { g.beginPath(); g.arc(32, 22, 20, 0, TAU); g.fill(); g.fillStyle = f.skin; g.beginPath(); g.ellipse(32, 40, 15, 17, 0, 0, TAU); g.fill(); g.fillStyle = f.hair; }
      else if (hs === 5) { g.beginPath(); g.ellipse(32, 23, 18, 10, 0, Math.PI, TAU); g.fill(); }
      else if (hs === 6) { g.beginPath(); g.ellipse(32, 25, 19, 13, 0, Math.PI, TAU); g.fill(); g.fillRect(13, 25, 7, 22); g.fillRect(44, 25, 7, 22); }
      else { g.beginPath(); g.ellipse(32, 25, 19, 13, 0, Math.PI, TAU); g.fill(); g.beginPath(); g.arc(49, 24, 7, 0, TAU); g.fill(); g.fillRect(14, 25, 6, 18); }
      if (f.acc === 'cap') { g.fillStyle = '#ff4fa3'; g.beginPath(); g.ellipse(32, 21, 19, 9, 0, Math.PI, TAU); g.fill(); g.fillRect(30, 18, 24, 5); rMark(g, 28, 13, 8, '#fff'); }
      if (f.acc === 'band') { g.fillStyle = '#5cf0a0'; g.fillRect(14, 22, 36, 4); }
      if (f.acc === 'bow') { g.fillStyle = '#ff4fa3'; g.beginPath(); g.moveTo(44, 16); g.lineTo(54, 10); g.lineTo(54, 22); g.closePath(); g.moveTo(44, 16); g.lineTo(36, 10); g.lineTo(36, 22); g.closePath(); g.fill(); }
      g.fillStyle = '#1a1010'; g.beginPath(); g.arc(25, 38, 2.4, 0, TAU); g.arc(39, 38, 2.4, 0, TAU); g.fill();
      if (f.acc === 'glasses') { g.strokeStyle = '#2a1a30'; g.lineWidth = 1.6; g.beginPath(); g.arc(25, 38, 5, 0, TAU); g.moveTo(44, 38); g.arc(39, 38, 5, 0, TAU); g.moveTo(30, 38); g.lineTo(34, 38); g.stroke(); }
      if (f.acc === 'beard') { g.fillStyle = f.hair; g.beginPath(); g.ellipse(32, 52, 11, 6, 0, 0, Math.PI); g.fill(); }
      g.strokeStyle = '#7a2a2a'; g.lineWidth = 1.8; g.beginPath(); g.arc(32, 45, 6, 0.2, Math.PI - 0.2); g.stroke();
      g.fillStyle = 'rgba(255,120,150,.35)'; g.beginPath(); g.arc(20, 45, 3.5, 0, TAU); g.arc(44, 45, 3.5, 0, TAU); g.fill();
      g.restore();
    }
    var faceTex = keep(new THREE.CanvasTexture(faceCan)); faceTex.colorSpace = THREE.SRGBColorSpace;
    var faceSpr = new THREE.Sprite(keep(new THREE.SpriteMaterial({ map: faceTex, depthTest: true }))); faceSpr.scale.set(2.4, 3.0, 1); faceSpr.visible = false; bb.add(faceSpr);
    function setStaffFace(i) { fcg.clearRect(0, 0, 128, 160); drawFace(fcg, STAFF[i], 0, 0, 2); faceTex.needsUpdate = true; }

    // ================= 電光(ドット)の中身 =================
    var dmdFace = null, dmdQ = [], dmdDirty = true, dmdLast = -1;
    function dmdEv(type, o, dur, pri) { if (SIM) return; o = o || {}; o.type = type; o.t = 0; o.dur = dur || 2; o.pri = pri || 1; for (var i = 0; i < dmdQ.length; i++) if (dmdQ[i].pri < o.pri) break; dmdQ.splice(i, 0, o); if (dmdQ.length > 6) dmdQ.length = 6; }
    var DCOL = '#ff8a3a';
    function dcol() { if (tilted) return '#ff3a2a'; if (wizT > 0) return 'hsl(' + ((T * 220) % 360) + ',100%,62%)'; if (kakuhen) return '#ff4fc8'; if (superT > 0) return '#4ae8ff'; if (fever > 0) return '#ffd24a'; return DCOL; }
    function dtext(t, x, y, size, col, align, wt) { dg.font = (wt || 800) + ' ' + size + 'px "Hiragino Sans","Helvetica Neue",sans-serif'; dg.textAlign = align || 'center'; dg.textBaseline = 'middle'; dg.fillStyle = col || dcol(); dg.fillText(t, x, y); }
    function digCol(d) { return d === 7 ? '#ff3a3a' : d % 2 ? '#ff6fd0' : '#7ad8ff'; }
    function drawReels(t) {
      var s = spin; if (!s) return;
      var wx = [22, 80, 138], i;
      if (s.reach && s.ph >= 2) {   // リーチの背景
        var rt = s.rt;
        if (s.reach === 'nami') { for (i = 0; i < 4; i++) { dg.strokeStyle = 'rgba(80,170,255,' + (0.4 + i * 0.15) + ')'; dg.lineWidth = 2; dg.beginPath(); for (var k = 0; k <= 40; k++) { var xx = k * 4, yy = 44 - i * 4 + Math.sin(k * 0.5 + t * 6 + i) * 2.5; if (k) dg.lineTo(xx, yy); else dg.moveTo(xx, yy); } dg.stroke(); } }
        else if (s.reach === 'ki') { var hh = Math.min(1, rt / Math.max(1, s.rdur - 0.6)), th = 46 - hh * 40; dg.fillStyle = '#8a5a30'; dg.fillRect(78, th, 4, 48 - th); dg.fillStyle = '#5cf0a0'; for (i = 0; i < 4; i++) { var ly = th + i * 9; if (ly < 46) { dg.beginPath(); dg.moveTo(80, ly - 4); dg.lineTo(80 - (12 - i * 2), ly + 6); dg.lineTo(80 + (12 - i * 2), ly + 6); dg.closePath(); dg.fill(); } } if (s.done && s.hit) { dg.fillStyle = '#ff8cc4'; for (i = 0; i < 12; i++) dg.fillRect(68 + (i * 37) % 24, th + (i * 13) % 26, 2, 2); } }
        else if (s.reach === 'shain') { for (i = 0; i < 4; i++) { var fi = [7, 3, 5, 4][i]; drawFace(dg, STAFF[fi], [0, 44, 100, 144][i], 33 - Math.abs(Math.sin(t * 8 + i)) * 4, 0.2); } if (Math.floor(t * 3) % 2) dtext('がんばれ〜', 80, 47, 8, '#fff'); }
        else if (s.reach === 'zen') { for (i = 0; i < 20; i++) { dg.fillStyle = 'hsl(' + ((i * 18 + t * 300) % 360) + ',100%,60%)'; dg.fillRect(0, i * 2.5, DW, 1); } }
        if (Math.floor(t * 4) % 2 === 0 && !s.done) dtext('リーチ!', 80, 6, 11, '#fff', 'center', 900);
      }
      for (i = 0; i < 3; i++) {
        var r = s.reel[i], v = r.pos, base = Math.floor(v), fr = v - base, d1 = ((base % 9) + 9) % 9 + 1, d2 = (d1 % 9) + 1;
        var big = s.reach === 'zen' && s.ph >= 2;
        dg.save(); dg.beginPath(); dg.rect(wx[i] - 22, 6, 44, 40); dg.clip();
        if (r.stop) { var bo = r.bounce > 0 ? Math.sin(r.bounce * 20) * r.bounce * 6 : 0; dtext(String(r.val), wx[i], 26 + bo, 36, big ? 'hsl(' + ((t * 300) % 360) + ',100%,65%)' : digCol(r.val), 'center', 900); }
        else { dtext(String(d1), wx[i], 26 + fr * 40, 36, digCol(d1), 'center', 900); dtext(String(d2), wx[i], 26 + fr * 40 - 40, 36, digCol(d2), 'center', 900); }
        dg.restore();
      }
      if (s.reach && s.ph >= 2 && !s.reel[1].stop) { dg.strokeStyle = '#fff'; dg.lineWidth = 1; dg.strokeRect(58, 5, 44, 42); }
    }
    function drawDMD(t) {
      dg.clearRect(0, 0, DW, DH); dg.globalAlpha = 1;
      var ev = dmdQ[0], c = dcol(), i;
      if (ev) {
        var p = ev.t / ev.dur;
        if (ev.type === 'text') {
          if (ev.fx === 'flash' && Math.floor(t * 10) % 2) { dg.fillStyle = c; dg.fillRect(0, 0, DW, DH); dtext(ev.a, 80, ev.b ? 18 : 25, ev.size || 22, '#000', 'center', 900); if (ev.b) dtext(ev.b, 80, 39, 12, '#000'); }
          else { var zz = Math.min(1, ev.t * 5); dg.save(); dg.translate(80, ev.b ? 18 : 25); dg.scale(zz, zz); dtext(ev.a, 0, 0, ev.size || 22, ev.col || c, 'center', 900); dg.restore(); if (ev.b) dtext(ev.b, 80, 39, 12, ev.col2 || '#fff'); }
          if (ev.stars) for (i = 0; i < 14; i++) { var sa = i / 14 * TAU + t, sr = 10 + ((t * 60 + i * 13) % 70); dg.fillStyle = 'hsl(' + (i * 25) + ',100%,70%)'; dg.fillRect(80 + Math.cos(sa) * sr * 1.8, 25 + Math.sin(sa) * sr * 0.6, 2, 2); }
        } else if (ev.type === 'fever') {
          for (i = 0; i < 16; i++) { dg.strokeStyle = 'hsla(' + ((i * 22 + t * 200) % 360) + ',100%,60%,.6)'; dg.lineWidth = 2; dg.beginPath(); dg.moveTo(80, 25); var ra = i / 16 * TAU + t * 2; dg.lineTo(80 + Math.cos(ra) * 120, 25 + Math.sin(ra) * 120); dg.stroke(); }
          var sc = 1 + Math.sin(t * 12) * 0.08; dg.save(); dg.translate(80, 20); dg.scale(sc, sc); dtext(ev.d + ' ' + ev.d + ' ' + ev.d, 0, 0, 26, digCol(ev.d), 'center', 900); dg.restore();
          dtext(ev.kak ? '確変 大当たり!!' : '大当たり!!', 80, 41, 13, '#fff', 'center', 900);
        } else if (ev.type === 'face') {
          drawFace(dg, STAFF[ev.i], 2, 2, 0.58); dg.fillStyle = '#fff'; dg.fillRect(42, 8, 116, 34);
          dtext(STAFF[ev.i].n, 100, 16, 10, '#d0287a', 'center', 900); var ln = ev.line.length > 11 ? ev.line.slice(0, 11) : ev.line; dtext(ln, 100, 32, 11, '#2a1630', 'center', 800);
        } else if (ev.type === 'bonus') {
          dtext('ボーナス', 80, 8, 11, c); var sh = Math.min(ev.rows.length, Math.floor(ev.t * 3) + 1);
          for (i = Math.max(0, sh - 2); i < sh; i++) { var row = ev.rows[i]; dtext(row[0], 6, 22 + (i - Math.max(0, sh - 2)) * 12, 11, '#fff', 'left'); dtext(fmt(row[1]), 154, 22 + (i - Math.max(0, sh - 2)) * 12, 11, c, 'right'); }
          if (ev.t > ev.rows.length / 3) { dg.fillStyle = '#000'; dg.fillRect(0, 14, DW, 36); dtext('合計 ' + fmt(ev.total), 80, 32, 16, '#fff', 'center', 900); }
        } else if (ev.type === 'tilt') {
          dtext('TILT', 80, 22, 30, Math.floor(t * 3) % 2 ? '#ff3a2a' : '#601010', 'center', 900); dtext('ゆらしすぎ', 80, 43, 11, '#ff8a6a');
        } else if (ev.type === 'sb') {
          for (i = 0; i < 6; i++) { var bx = (i * 31 + t * 70 * (i % 2 ? 1 : -1)) % 180; if (bx < 0) bx += 180; var by = 44 - Math.abs(Math.sin(t * 5 + i)) * 34; dg.fillStyle = 'hsl(' + ((i * 60 + t * 200) % 360) + ',100%,62%)'; dg.beginPath(); dg.arc(bx - 10, by, 4, 0, TAU); dg.fill(); }
          dtext('スーパーボール!', 80, 20, 17, '#fff', 'center', 900); dtext('ぼよよ〜ん', 80, 38, 11, '#4ae8ff');
        } else if (ev.type === 'wiz') {
          for (i = 0; i < 8; i++) drawFace(dg, STAFF[i], i * 20 - 2, 22 - Math.abs(Math.sin(t * 7 + i)) * 8, 0.32);
          dtext('ROUGEX TREE 大祭り!', 80, 8, 12, 'hsl(' + ((t * 300) % 360) + ',100%,65%)', 'center', 900);
        } else if (ev.type === 'drain') {
          drawFace(dg, STAFF[ev.i], 60 + Math.sin(t * 30) * 2 * (1 - p), 4 + p * 30, 0.55); dtext('あ〜っ', 30, 25, 14, '#fff', 'center', 900); dtext('…', 130, 25, 14, '#fff');
        } else if (ev.type === 'over') {
          dtext('ゲームオーバー', 80, 10, 12, c, 'center', 900); dtext(fmt(ev.s), 80, 28, 18, '#fff', 'center', 900); if (ev.best) dtext('新記録!!', 80, 44, 11, Math.floor(t * 6) % 2 ? '#ffd24a' : '#ff4fa3', 'center', 900); else dtext('いちばん ' + fmt(REC.best), 80, 44, 10, c);
        }
        if (ev.type !== 'face' && ev.type !== 'drain' && ev.type !== 'bonus' && ev.type !== 'over') { /* ふち */ }
      } else if (spin) {
        drawReels(t);
        dtext(fmt(score), 157, 47, 8, c, 'right', 700);
      } else if (state === 'attract') {
        var ph = Math.floor(t / 3.2) % 4;
        if (ph === 0) { rMark(dg, 4, 6, 38, '#ff6fb5'); dtext('ROUGEX TREE', 102, 17, 14, '#ffe2a8', 'center', 900); dtext('ピンボール', 102, 35, 13, c, 'center', 900); }
        else if (ph === 1) { dtext('いちばんの点数', 80, 12, 11, c); dtext(fmt(REC.best), 80, 33, 20, '#fff', 'center', 900); }
        else if (ph === 2) { for (i = 0; i < 3; i++) { var dd = (Math.floor(t * 8) + i * 3) % 9 + 1; dtext(String(dd), 32 + i * 48, 22, 30, digCol(dd), 'center', 900); } dtext('穴に入れて そろえよう', 80, 44, 10, c); }
        else { var bl = Math.floor(t * 2) % 2; dtext('さわって スタート', 80, 25, 15, bl ? '#fff' : c, 'center', 900); }
      } else {
        // ふだんの画面: 点数・ボール・ミッション
        dtext('BALL ' + Math.min(3, ballNo) + (extraBalls ? '+' + extraBalls : ''), 3, 6, 9, c, 'left', 800);
        var mul = curMul(); if (mul > 1) dtext('×' + mul, 157, 6, 10, '#ff6fd0', 'right', 900);
        dtext(fmt(score), 80, 23, score >= 1e9 ? 18 : 22, '#fff', 'center', 900);
        var mtxt = bumpT > 0 ? 'バンパー祭り! ×10' : wizT > 0 ? '大祭り のこり ' + Math.ceil(wizT) + '秒' : fever > 0 ? 'FEVER のこり ' + Math.ceil(fever) + '秒' : superT > 0 ? 'スーパーボール ' + Math.ceil(superT) : kakuhen ? '確変中! 穴をねらえ' : (mission < 6 ? MIS[mission].name + ' ' + misProg() : '');
        dtext(mtxt, 80, 42, 10, kakuhen ? '#ff8ce0' : c, 'center', 800);
        if (holds.length) for (i = 0; i < holds.length; i++) { dg.fillStyle = holds[i].col; dg.beginPath(); dg.arc(146 - i * 6, 17, 2, 0, TAU); dg.fill(); }
      }
      // 合成: 暗い点 → 光る点 → 点の穴
      dog.drawImage(dOff, 0, 0); dog.imageSmoothingEnabled = false; dog.drawImage(dLow, 0, 0, DW * DP, DH * DP); dog.drawImage(dMask, 0, 0);
      dmdTex.needsUpdate = true;
      if (landscape) sideG.drawImage(dOut, 0, 0);
    }
    function misProg() { var m = MIS[mission]; if (!m) return ''; return m.n > 1 ? Math.min(misCnt, m.n) + '/' + m.n : ''; }

    // ================= 点数・ゲームの決まり =================
    // 社長の きまぐれ(ときどき 何かが起きる。冗談半分)
    function kimagure() {
      var K = [
        ['バンパー祭り!', 'バンパーの点 10倍', function () { bumpT = 15; }],
        ['穴を あけといたぞ', 'スタートの穴 オープン', function () { DROPS.forEach(function (d) { d.up = false; d.s.on = false; }); openT = Math.max(openT, 15); }],
        ['太っ腹タイム!', '15秒 点数 ×2', function () { mulT = 15; }],
        ['ポスト 出しとくね', 'ボールセーブ 10秒', function () { saveT = Math.max(saveT, 10); }]
      ], k = pick(K);
      k[2](); ST.kima = (ST.kima || 0) + 1;
      if (SIM) return;
      dmdEv('face', { i: 0, line: k[0] }, 2.2, 3); bigText(k[0], '社長の きまぐれ ・ ' + k[1], 1.8, '#ff9a3a'); snd('open'); flash(0.3, '255,170,90');
      peek.t = 3.2; peek.who = 0; peek.side = Math.random() < 0.5 ? -1 : 1; setStaffFace(0);
      talkEl.innerHTML = '<b style="color:' + SEXC.nobu + '">NOBU 社長</b>' + k[0]; talkEl.classList.add('show'); talkT = 2.6; snd('talk', 0.8);
    }
    function curMul() { var m = 1; if (mulT > 0) m *= 2; if (fever > 0) m *= 2; if (kakuhen) m *= 2; if (superT > 0) m *= 2; if (wizT > 0) m *= 2; return Math.min(8, m); }
    function add(p) { if (state !== 'play' || tilted) return 0; var v = Math.round(p * curMul()); score += v; return v; }
    function shot(id, b) {   // 大きなねらい所(コンボ)
      if (tilted || state !== 'play') return;
      if (T - comboT < 4.0 && lastShot) { combo++; } else combo = 1;
      comboT = T; lastShot = id;
      if (combo >= 2) {
        var v = add(50000 * combo); ST.combos++; if (combo > REC.combo) REC.combo = combo;
        dmdEv('text', { a: combo + ' COMBO!', b: '+' + fmt(v), size: 20, stars: combo >= 3 }, 1.2, 2); snd('combo'); if (combo >= 3) { flash(0.3, '255,120,220'); vib(20); }
        if (mission < 6 && MIS[mission].id === 'combo' && combo >= 3) misAdd(1);
      }
    }
    function misAdd(n) {
      if (mission >= 6 || state !== 'play' || tilted) return; misCnt += n;
      if (misCnt >= MIS[mission].n) {
        var v = add(500000 * (mission + 1)); REC.mis[MIS[mission].id] = 1; ST.mis++; missionsDone++;
        dmdEv('text', { a: 'ミッション達成!', b: MIS[mission].name + '  +' + fmt(v), size: 18, stars: true, fx: 'flash' }, 2.2, 4); snd('mission'); bigText('ミッション達成!', MIS[mission].name, 1.8, '#ffd24a'); say('mission');
        if (mission === 2 && !extraLit) { extraLit = true; }
        mission++; misCnt = 0;
        if (mission >= 6) { startWizard(); }
        persist();
      }
    }
    function lampsRotate(dir) { if (state !== 'play') return; var l = lanes.slice(); if (dir > 0) lanes = [l[2], l[0], l[1]]; else lanes = [l[1], l[2], l[0]]; if (skillT > 0 && skillLane >= 0) skillLane = (skillLane + (dir > 0 ? 1 : 2)) % 3; }
    function onSwitch(kind, id, b, sp) {
      if (state !== 'play' || tilted) return;
      if (wizT > 0) { add(50000); }
      if (kind === 'bump') {
        var bi = +id.slice(1); BUMP[bi].fl = 1; add(bumpT > 0 ? 10000 : 1000); CNT.bump++; ST.bumps++; snd('bump'); vib(6); spark(BUMP[bi].x, BUMP[bi].y, 0.7, 8, superT > 0 ? '#4ae8ff' : '#ff8cc4', 4.5, 0.4);
        if (mission < 6 && MIS[mission].id === 'bump') misAdd(1);
      } else if (kind === 'sling') { slingFl[id === 'slL' ? 0 : 1] = 1; add(110); snd('sling'); spark(b.x, b.y, 0.4, 5, '#fff2c0', 3, 0.3); }
      else if (kind === 'drop') { var di = +id.slice(1), D = DROPS[di]; if (!D.up || b.y > 7.0) return; /* うしろから当たっても たおれない */ D.up = false; D.s.on = false; add(5000); CNT.drop++; snd('drop'); spark(D.x, 7.0, 0.4, 6, '#5cf0a0', 3, 0.4); checkTree(); }
      else if (kind === 'pink') {
        var pi2 = +id.slice(1), P2 = PINK[pi2]; if ((P2.x < 0) !== (b.x > P2.x)) return; /* 道(オービット)の がわから こすっても 数えない */ P2.fl = 1; if (superT > 0) { add(10000); snd('target'); return; }
        if (!P2.lit) { P2.lit = true; add(8000); CNT.pink++; snd('target'); spark(P2.x, P2.y, 0.4, 6, '#ff4fa3', 3, 0.4); } else { add(2000); snd('target'); }
        if (PINK.every(function (q) { return q.lit; })) startSuper();
      } else if (kind === 'cpost') { snd('post'); }
    }
    function onSensor(id, b, dy) {
      if (id === 'rampL' || id === 'rampR') {   // 入口の奥まで来たら ランプに乗る
        if (b.st === 'field') { var R = id === 'rampL' ? RAMPS[0] : RAMPS[1]; if (b.vx * R.dx + b.vy * R.dy > 0.5) enterRamp(b, id === 'rampL' ? 0 : 1); }
        return;
      }
      if (id === 'shoot') { if (dy > 0) { b.launched = true; } return; }
      if (state !== 'play' || tilted) return;
      if (id.indexOf('lane') === 0) {
        if (dy >= 0) return; var li = +id.slice(4); add(1000); CNT.lane++; snd('lane');
        if (skillT > 0 && skillLane === li) { skillT = 0; var v = add(250000); ST.skill++; REC.skill++; dmdEv('text', { a: 'スキルショット!', b: '+' + fmt(v), size: 17, stars: true, fx: 'flash' }, 2, 3); bigText('スキルショット!', '+' + fmt(v), 1.6, '#7ad8ff'); snd('skill'); say('skill'); }
        lanes[li] = true;
        if (lanes[0] && lanes[1] && lanes[2]) { lanes = [false, false, false]; bonusX = Math.min(6, bonusX + 1); add(25000); dmdEv('text', { a: 'ボーナス ×' + bonusX, size: 20 }, 1.4, 2); snd('mission'); }
      } else if (id === 'orbLtop' || id === 'orbRtop') {
        if (dy <= 0) return; var side = id === 'orbLtop' ? 'L' : 'R'; orbFrom[side] = T;
        add(20000); CNT.orb++; ST.orbs++; snd('ramp'); shot('orb' + side, b);
        dmdEv('text', { a: 'オービット', b: '+' + fmt(20000 * curMul()), size: 16 }, 0.9, 1);
        if (mission < 6 && MIS[mission].id === 'orb') misAdd(1);
        if (fever > 0 || wizT > 0) jackpot(b, side === 'L' ? -4.6 : 4.6, 12);
      } else if (id === 'spin') { spinnerW = Math.min(60, Math.abs(b.vy) * 2.2); }
      else if (id === 'outL' || id === 'outR') {
        if (dy >= 0) return;
        if (id === 'outL' && kickback) { kickback = false; b.vx = rnd(-0.5, 0.5); b.vy = 30; b.y = 1.5; snd('kick'); vib(30); flash(0.25, '255,170,80'); dmdEv('text', { a: 'キックバック!', size: 17 }, 1.2, 2); ST.kicks++; spark(-4.6, 1.5, 0.3, 14, '#ffa04a', 6, 0.5); return; }
        add(5000);
      } else if (id === 'inL' || id === 'inR') { if (dy < 0) { add(3000); snd('lane'); } }
    }
    function checkTree() {
      if (DROPS.every(function (d) { return !d.up; })) {
        var v = add(50000); CNT.tree = (CNT.tree || 0) + 1; openT = kakuhen ? 9999 : 18; kickback = true;
        dmdEv('text', { a: 'TREE!', b: 'スタートの穴 オープン  +' + fmt(v), size: 24, stars: true }, 1.8, 3); snd('open'); bigText('TREE!', 'スタートの穴 オープン', 1.4, '#5cf0a0');
        if (mission < 6 && MIS[mission].id === 'tree') misAdd(1);
      }
    }
    function raiseDrops() { DROPS.forEach(function (d) { d.up = true; d.s.on = true; }); }
    function jackpot(b, x, y) {
      if (tilted || state !== 'play') return;
      var v = add(jpVal); jpN++; ST.jp++; REC.jp++; jpVal += 250000;
      dmdEv('text', { a: 'JACKPOT!', b: '+' + fmt(v), size: 24, stars: true, fx: 'flash' }, 1.8, 4); bigText('JACKPOT!', '+' + fmt(v), 1.6, '#ffd24a'); snd('jp'); flash(0.5, '255,220,120'); vib(40);
      spark(x, y, 1.0, 30, '#ffd24a', 7, 0.8); if (jpN === 1 || Math.random() < 0.3) say('jp');
    }
    // ---- スタートの穴 → 数字の くじ(先に決める) ----
    function lot() {
      var p = kakuhen ? 1 / 3.2 : 1 / 7, hit = Math.random() < p, d = 1 + Math.floor(Math.random() * 9), reach = null, res;
      if (hit) { reach = pick(['normal', 'nami', 'nami', 'shain', 'shain', 'ki', 'ki', 'zen']); res = [d, d, d]; }
      else {
        if (Math.random() < 0.3) { reach = pick(['normal', 'normal', 'normal', 'nami', 'nami', 'shain', 'ki']); var m = ((d - 1 + (Math.random() < 0.5 ? 1 : 8)) % 9) + 1; res = [d, m, d]; }
        else { var r = (d % 9) + 1 + Math.floor(Math.random() * 7); r = ((r - 1) % 9) + 1; if (r === d) r = (d % 9) + 1; res = [d, 1 + Math.floor(Math.random() * 9), r]; }
      }
      var col = '#ffffff'; if (reach) col = hit ? (Math.random() < 0.5 ? '#ff4fa3' : '#ffd24a') : (Math.random() < 0.25 ? '#ff4fa3' : '#7ad8ff'); if (reach === 'zen') col = '#ff3a3a';
      return { hit: hit, res: res, reach: reach, kak: hit && (d % 2 === 1), col: col, fake: hit && reach && reach !== 'zen' && Math.random() < 0.3 };
    }
    function holeIn(b) {
      if (tilted) { b.st = 'held'; b.heldT = 0.8; b.x = SAUCER.x; b.y = SAUCER.y; b.vx = b.vy = 0; return; }
      CNT.hole++; ST.holes++; add(10000); snd('hole'); vib(15); spark(SAUCER.x, SAUCER.y, 0.3, 12, '#ffd24a', 4, 0.5);
      if (mission < 6 && MIS[mission].id === 'hole') misAdd(1);
      if (fever > 0 || wizT > 0) { var v = add(5000000); ST.jp++; REC.jp++; dmdEv('text', { a: 'SUPER JACKPOT!!', b: '+' + fmt(v), size: 17, stars: true, fx: 'flash' }, 2.2, 5); bigText('SUPER JACKPOT!!', '+' + fmt(v), 2, '#ff4fa3'); snd('jp'); flash(0.7, '255,140,220'); vib(60); spark(0, 8.2, 1.2, 50, '#ff4fa3', 8, 1); }
      if (extraLit) { extraLit = false; extraBalls++; ST.extra++; dmdEv('text', { a: 'エキストラボール!', b: 'もう1球 遊べます', size: 15, stars: true }, 2, 4); bigText('もう1球!', 'エキストラボール', 1.8, '#ff6a6a'); snd('extra'); }
      if (holds.length < 4) { holds.push(lot()); } else add(20000);
      shot('hole', b);
      b.st = 'held'; b.heldT = kakuhen ? 0.6 : 1.1; b.x = SAUCER.x; b.y = SAUCER.y; b.vx = b.vy = 0;
    }
    function startSpin() {
      var L = holds.shift(); ST.spins++; spinVis = 0;
      spin = { t: 0, ph: 0, res: L.res, hit: L.hit, kak: L.kak, reach: L.reach, fake: L.fake, rt: 0, rdur: L.reach === 'zen' ? 3.2 : L.reach === 'normal' ? 2.6 : L.reach ? rnd(3.6, 5.2) : 0, done: false, endT: 0,
        reel: [0, 1, 2].map(function (i) { return { pos: Math.random() * 9, sp: 16 + i * 1.5, stop: false, val: 0, bounce: 0 }; }) };
      if (spin.reach) ST.reach++;
    }
    function stopReel(i, v) { var r = spin.reel[i]; r.stop = true; r.val = v; r.bounce = 0.35; snd('stop'); }
    function spinStep(dt) {
      if (!spin) { if (holds.length && fever <= 0 && wizT <= 0 && state === 'play') startSpin(); return; }
      var s = spin, i; s.t += dt;
      for (i = 0; i < 3; i++) { var r = s.reel[i]; if (!r.stop) { r.pos += r.sp * dt; if (Math.floor(r.pos) !== Math.floor(r.pos - r.sp * dt)) snd('reel'); } else if (r.bounce > 0) r.bounce = Math.max(0, r.bounce - dt); }
      if (s.ph === 0 && s.t > (kakuhen ? 0.6 : 1.1)) { stopReel(0, s.res[0]); s.ph = 1; }
      if (s.ph === 1 && s.t > (kakuhen ? 1.0 : 1.7)) {
        stopReel(2, s.res[2]); s.ph = 2;
        if (s.reach) { snd('reach'); if (s.reach === 'zen') { s.reel.forEach(function (r) { r.stop = false; r.sp = 10; }); dmdEv('text', { a: '全回転!!', size: 26, stars: true, fx: 'flash' }, 1.0, 3); flash(0.4, '255,80,80'); } else { flash(0.2, '255,255,255'); } if (Math.random() < 0.6) say('reach'); }
      }
      if (s.ph === 2) {
        if (!s.reach) { stopReel(1, s.res[1]); s.ph = 3; s.endT = s.t + 0.5; }
        else {
          s.rt += dt; var mr = s.reel[1];
          if (s.reach === 'zen') { s.reel.forEach(function (r) { r.sp = Math.max(2, 10 - s.rt * 2.5); }); }
          else mr.sp = Math.max(1.6, 16 * (1 - s.rt / s.rdur));
          if (s.rt > 0.6 && Math.floor(T * 1.5) !== Math.floor((T - dt) * 1.5)) snd('reach');
          if (s.rt >= s.rdur) {
            if (s.reach === 'zen') { stopReel(0, s.res[0]); stopReel(1, s.res[1]); stopReel(2, s.res[2]); s.ph = 3; s.endT = s.t + 0.6; }
            else if (s.fake) { var off = ((s.res[1] + 7) % 9) + 1; stopReel(1, off); s.ph = 4; s.fakeT = s.t + 1.0; }
            else { stopReel(1, s.res[1]); s.ph = 3; s.endT = s.t + 0.6; }
          }
        }
      }
      if (s.ph === 4 && s.t > s.fakeT) { stopReel(1, s.res[1]); s.reel[1].bounce = 0.6; dmdEv('text', { a: 'ガコッ!!', b: '復活!', size: 24, fx: 'flash' }, 0.8, 3); snd('kick'); flash(0.4, '255,255,255'); s.ph = 3; s.endT = s.t + 0.6; }
      if (s.ph === 3 && s.t > s.endT && !s.done) {
        s.done = true;
        if (s.hit) startFever(s.res[0], s.kak); else if (s.reach) { if (Math.random() < 0.5) say('miss'); }
        s.closeT = s.t + (s.hit ? 0.2 : 0.4);
      }
      if (s.done && s.t > s.closeT) spin = null;
    }
    function launchExtra(n, from) {
      for (var i = 0; i < n; i++) {
        if (balls.length >= 6) return;
        if (from) { balls.push(newBall(from.x + rnd(-0.3, 0.3), from.y + rnd(-0.2, 0.3), rnd(-10, 10), rnd(6, 14), 'field')); }
        else { var b = newBall(5.375, 0.6 + BR, 0, 0, 'lane'); b.auto = 0.4 + i * 0.7; balls.push(b); }
      }
    }
    function startFever(d, kak) {
      ST.hits++; REC.fever++; fever = 25; feverKak = kak; kakuhen = false; kakT = 0; jpVal = Math.max(jpVal, 1000000);
      var v = add(kak ? 2000000 : 1000000);
      dmdEv('fever', { d: d, kak: kak }, 3.2, 6); bigText(kak ? '確変 大当たり!!' : '大当たり!!', d + ' ' + d + ' ' + d + '  +' + fmt(v), 2.6, kak ? '#ff4fc8' : '#ffd24a');
      snd('fever'); flash(0.9, kak ? '255,120,220' : '255,220,120'); vib(80); say('fever');
      launchExtra(1); saveT = Math.max(saveT, 10); openT = Math.max(openT, 25);
      persist();
    }
    function startKakuhen() { kakuhen = true; kakT = 90; ST.kak++; REC.kak++; openT = 9999; DROPS.forEach(function (d) { d.up = false; d.s.on = false; }); dmdEv('text', { a: '確変 突入!!', b: 'そろいやすい ・ 点数 ×2', size: 22, stars: true, fx: 'flash', col: '#ff4fc8' }, 2.4, 5); bigText('確変 突入!!', 'しばらく そろいやすい', 2, '#ff4fc8'); snd('kak'); say('kak'); }
    function startSuper() {
      superT = 20; ST.sb++; REC.sb++; PINK.forEach(function (q) { q.lit = false; });
      dmdEv('sb', {}, 2.4, 5); bigText('スーパーボール!!', 'よく はねる ・ 分身', 2, '#4ae8ff'); snd('boing'); snd('mission'); flash(0.6, '120,230,255'); say('sb');
      var src = null; for (var i = 0; i < balls.length; i++) if (balls[i].st === 'field') { src = balls[i]; break; }
      launchExtra(2, src); saveT = Math.max(saveT, 8); persist();
    }
    function startWizard() {
      wizT = 40; ST.wiz++; REC.wiz++;
      dmdEv('wiz', {}, 3.5, 7); bigText('ROUGEX TREE 大祭り!!', '全員集合 ・ 4球 ・ 全部が大きな点', 3, '#ff4fa3'); snd('fever'); snd('kak'); flash(1, '255,255,255'); say('wiz');
      var n = 4 - balls.filter(function (b) { return b.st !== 'gone'; }).length; launchExtra(Math.max(1, n)); saveT = Math.max(saveT, 20); persist();
    }
    function endWizard() { var v = add(10000000); dmdEv('text', { a: '大団円!!', b: '+' + fmt(v), size: 24, stars: true, fx: 'flash' }, 2.6, 6); bigText('大団円!!', '+' + fmt(v), 2.2, '#ffd24a'); snd('jp'); mission = 0; misCnt = 0; }

    // ---- ボール ----
    function newBall(x, y, vx, vy, st) { return { x: x, y: y, vx: vx, vy: vy, st: st, px: x, py: y, heldT: 0, rp: 0, ri: 0, rv: 0, stuck: 0, ax: x, ay: y, anT: 0, auto: 0, launched: false, trail: 0, hue: Math.random() }; }
    function enterRamp(b, ri) {
      b.st = 'ramp'; b.ri = ri; b.rp = 0; b.rv = clamp(Math.hypot(b.vx, b.vy) * 0.8, 12, 26);
      if (tilted || state !== 'play') return;
      add(25000 + CNT.ramp * 2500); CNT.ramp++; ST.ramps++; snd('ramp'); shot(ri ? 'rampR' : 'rampL', b);
      if (mission < 6 && MIS[mission].id === 'ramp') misAdd(1);
      if (fever > 0 || wizT > 0) jackpot(b, ri ? 3 : -3, 11); else dmdEv('text', { a: 'ランプ!', b: '+' + fmt((25000 + (CNT.ramp - 1) * 2500) * curMul()), size: 18 }, 0.9, 1);
      if (wizT > 0) add(5000000);
    }
    function rampStep(b, dt) {
      var rc = RCURVE[b.ri], sp = rc.sp, n = sp.length - 1, i = Math.min(n - 1, Math.floor(b.rp * n));
      var dh = sp[i + 1].y - sp[i].y;
      b.rv = clamp(b.rv + (dh < 0 ? 8 : -6) * dt, 9, 28);
      b.rp += b.rv * dt / rc.len;
      if (b.rp >= 1) { var e = RPATH[b.ri][RPATH[b.ri].length - 1]; b.st = 'field'; b.x = e[0]; b.y = e[1]; b.vx = 0; b.vy = -6; b.px = b.x; b.py = b.y; }
    }
    function rampPos(b, out) { var rc = RCURVE[b.ri]; var p = rc.cu.getPointAt(clamp(b.rp, 0, 1)); out.set(p.x, p.y + BR + 0.02, p.z); return out; }

    // ================= 物理 =================
    var curG = GRAV;
    function eBoost(e) { return superT > 0 ? Math.min(0.94, e + 0.42) : e; }
    function collide(b, h) {
      var i, s, hitAny = false;
      for (i = 0; i < SEG.length; i++) {
        s = SEG[i]; if (!s.on || b.x < s.x0 || b.x > s.x1 || b.y < s.y0 || b.y > s.y1) continue;
        var px = b.x - s.ax, py = b.y - s.ay, t = (px * s.dx + py * s.dy) / s.l2; t = t < 0 ? 0 : t > 1 ? 1 : t;
        var ex = b.x - (s.ax + s.dx * t), ey = b.y - (s.ay + s.dy * t), d2 = ex * ex + ey * ey, rr = BR + s.r;
        if (d2 >= rr * rr) continue;
        if (s.one && px * s.nx + py * s.ny < 0) continue;
        var d = Math.sqrt(d2) || 1e-6, nx = ex / d, ny = ey / d; b.x += nx * (rr - d); b.y += ny * (rr - d);
        if (s.drag) { var dk = 1 - ARCDRAG * h; b.vx *= dk; b.vy *= dk; }   // 上の丸いかべを ころがる時の 手ごたえ
        var vn = b.vx * nx + b.vy * ny;
        if (vn < 0) {
          var e = eBoost(s.e); b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny;
          if (-vn > 1.2) { var tx = -ny, ty = nx, vt = b.vx * tx + b.vy * ty; b.vx -= vt * s.fr * tx; b.vy -= vt * s.fr * ty; }   // こすれは ぶつかった時だけ
          if (s.kick && -vn > 1.5) { b.vx += nx * s.kick; b.vy += ny * s.kick; onSwitch(s.kind, s.id, b, -vn); }
          else if (s.kind !== 'wall' && -vn > 0.8) onSwitch(s.kind, s.id, b, -vn);
          if (superT > 0 && -vn > 6 && !SIM) { if (Math.random() < 0.35) snd('boing'); add(2500); spark(b.x, b.y, 0.3, 3, 'hsl(' + Math.floor(Math.random() * 360) + ',100%,65%)', 3, 0.35); }
        }
        hitAny = true;
      }
      for (i = 0; i < CIR.length; i++) {
        var c = CIR[i]; if (!c.on) continue;
        var cx = b.x - c.x, cy = b.y - c.y, rr2 = BR + c.r; if (cx > rr2 || cx < -rr2 || cy > rr2 || cy < -rr2) continue;
        var dd = cx * cx + cy * cy; if (dd >= rr2 * rr2) continue;
        var dl = Math.sqrt(dd) || 1e-6, nx2 = cx / dl, ny2 = cy / dl; b.x += nx2 * (rr2 - dl); b.y += ny2 * (rr2 - dl);
        var vn2 = b.vx * nx2 + b.vy * ny2;
        if (vn2 < 0) {
          b.vx -= (1 + eBoost(c.e)) * vn2 * nx2; b.vy -= (1 + eBoost(c.e)) * vn2 * ny2;
          if (c.kind === 'bump') { var k = c.kick * (superT > 0 ? 1.45 : 1), vn3 = b.vx * nx2 + b.vy * ny2; if (vn3 < k) { b.vx += (k - vn3) * nx2; b.vy += (k - vn3) * ny2; } onSwitch('bump', c.id, b, -vn2); }
          else if (c.kind === 'cpost') onSwitch('cpost', '', b, -vn2);
        }
      }
      // フリッパー
      for (i = 0; i < 2; i++) {
        var f = FLIP[i], a = fAng(f), ca = Math.cos(a), sa = Math.sin(a), tx2 = f.px + ca * FL, ty2 = f.py + sa * FL;
        var qx = b.x - f.px, qy = b.y - f.py; if (qx * qx + qy * qy > (FL + 0.8) * (FL + 0.8)) continue;
        var tt = (qx * ca + qy * sa) / FL; tt = tt < 0 ? 0 : tt > 1 ? 1 : tt;
        var cxp = f.px + ca * FL * tt, cyp = f.py + sa * FL * tt, rad = FR1 + (FR2 - FR1) * tt, rr3 = BR + rad;
        var fx = b.x - cxp, fy = b.y - cyp, fd2 = fx * fx + fy * fy; if (fd2 >= rr3 * rr3) continue;
        var fd = Math.sqrt(fd2) || 1e-6, fnx = fx / fd, fny = fy / fd; b.x += fnx * (rr3 - fd); b.y += fny * (rr3 - fd);
        var wW = f.dir * f.w, cpx = cxp + fnx * rad - f.px, cpy = cyp + fny * rad - f.py, svx = -wW * cpy, svy = wW * cpx;
        var rvx = b.vx - svx, rvy = b.vy - svy, rvn = rvx * fnx + rvy * fny;
        if (rvn < 0) {
          var fe = superT > 0 ? 0.75 : 0.45; rvx -= (1 + fe) * rvn * fnx; rvy -= (1 + fe) * rvn * fny;
          if (-rvn > 1.2) { var ftx = -fny, fty = fnx, fvt = rvx * ftx + rvy * fty; rvx -= fvt * 0.06 * ftx; rvy -= fvt * 0.06 * fty; }
          b.vx = rvx + svx; b.vy = rvy + svy;
        }
        b.onFlip = i + 1;
      }
      return hitAny;
    }
    function sensorsCheck(b) {
      for (var i = 0; i < SENS.length; i++) {
        var s = SENS[i], s0 = (b.px - s.ax) * s.nx + (b.py - s.ay) * s.ny, s1 = (b.x - s.ax) * s.nx + (b.y - s.ay) * s.ny;
        if ((s0 < 0) === (s1 < 0)) continue;
        var tt = s0 / (s0 - s1), ix = b.px + (b.x - b.px) * tt, iy = b.py + (b.y - b.py) * tt, u = ((ix - s.ax) * s.dx + (iy - s.ay) * s.dy) / (s.dx * s.dx + s.dy * s.dy);
        if (u < 0 || u > 1) continue;
        onSensor(s.id, b, b.y - b.py);
        if (b.st !== 'field' && b.st !== 'lane') return;
      }
    }
    function nudge(dx) {
      if (state !== 'play' || tilted) return;
      var kx = dx || rnd(-1, 1);
      balls.forEach(function (b) { if (b.st === 'field') { b.vx += kx * 2.2; b.vy += rnd(1.2, 2.6); } });
      tilt += 1; shakeT = 0.25; snd('flip');
      if (tilt > 3.6) { tilted = true; ST.tilts++; FLIP.forEach(function (f) { f.on = false; }); dmdEv('tilt', {}, 3, 8); bigText('TILT', 'ゆらしすぎ', 2.4, '#ff3a2a'); snd('tilt'); say('tilt'); saveT = 0; }
      else if (tilt > 2.4 && tiltWarn <= 0) { tiltWarn = 2; dmdEv('text', { a: 'あぶない!', b: 'ゆらしすぎ注意', size: 20, fx: 'flash', col: '#ff6a3a' }, 1.4, 4); snd('warn'); say('warn'); }
    }
    var shakeT = 0;
    function physStep(dt) {
      // 細かく区切る(速い物ほど細かく)
      var vmax = 0, i, b, n;
      for (i = 0; i < balls.length; i++) { b = balls[i]; if (b.st === 'field' || b.st === 'lane') { var v = Math.abs(b.vx) + Math.abs(b.vy); if (v > vmax) vmax = v; } }
      for (i = 0; i < 2; i++) vmax = Math.max(vmax, FLIP[i].on || FLIP[i].th > TH0 ? WUP * FL : 0);
      n = Math.ceil((vmax + curG * dt) * dt / (BR * 0.3)); n = n < 2 ? 2 : n > 40 ? 40 : n;
      var h = dt / n;
      for (var k = 0; k < n; k++) {
        for (i = 0; i < 2; i++) {
          var f = FLIP[i], want = f.on && !tilted && state !== 'attract' ? TH1 : TH0, ws = want > f.th ? WUP : -WDN, nt = f.th + ws * h;
          if ((ws > 0 && nt >= want) || (ws < 0 && nt <= want)) { nt = want; } f.w = (nt - f.th) / h; f.th = nt;
        }
        for (i = 0; i < balls.length; i++) {
          b = balls[i]; if (b.st !== 'field' && b.st !== 'lane') continue;
          b.px = b.x; b.py = b.y; b.onFlip = 0;
          b.vy -= curG * h; var sp2 = b.vx * b.vx + b.vy * b.vy; if (sp2 > VMAX * VMAX) { var sc = VMAX / Math.sqrt(sp2); b.vx *= sc; b.vy *= sc; }
          b.x += b.vx * h; b.y += b.vy * h;
          collide(b, h);
          sp2 = b.vx * b.vx + b.vy * b.vy; if (sp2 > VMAX * VMAX * 1.3) { var sc2 = VMAX * 1.14 / Math.sqrt(sp2); b.vx *= sc2; b.vy *= sc2; }
          sensorsCheck(b);
          if (b.st !== 'field' && b.st !== 'lane') continue;
          // スタートの穴
          var sdx = b.x - SAUCER.x, sdy = b.y - SAUCER.y, open = openT > 0 || kakuhen, cr = open ? 0.42 : 0.3;
          if (sdx * sdx + sdy * sdy < cr * cr && b.st === 'field' && state === 'play') { var bsp = Math.hypot(b.vx, b.vy); if (bsp < (open ? 26 : 16)) { holeIn(b); continue; } }
          if (b.st === 'field' && ((open && sdx * sdx + sdy * sdy < 1.0) || (Math.abs(b.x) < 1.0 && b.y < 8.9)) && b.y > 7.0) { var sk = open ? 9 : 5; b.vx -= sdx * sk * h; b.vy -= sdy * sk * h; if (Math.abs(b.x) < 1.0 && Math.abs(b.vx) + Math.abs(b.vy) < 3 && state === 'play') { b.pk = (b.pk || 0) + h; if (b.pk > 0.4) { b.pk = 0; holeIn(b); continue; } } }   // 囲いの中は 穴へ すいこむ(的の うらで止まらない)
          // 外に出た・入ってはいけない所
          if (!(b.x > XL - 0.2 && b.x < XR + 0.2 && b.y < 20.7 && b.y > -3) || b.x !== b.x || b.y !== b.y) { escLog('out', b); resetToLane(b); continue; }
          if (b.y < 5.0 && b.y > -1.2) { for (var dz = 0; dz < DEAD.length; dz++) if (inPoly(b.x, b.y, DEAD[dz])) { escLog('dead' + dz, b); b.x = b.px; b.y = b.py; b.vx = -b.vx * 0.5; b.vy = Math.abs(b.vy) * 0.5; break; } }
          if (b.x < XS - 0.1 && b.st === 'lane') { b.st = 'field'; }
          if (b.x > XS + 0.05 && b.y < 14.6 && b.st === 'field' && b.py < 14.6 && b.px < XS) { escLog('lane', b); b.x = b.px; b.y = b.py; b.vx = -Math.abs(b.vx); }
        }
        // ボールどうし
        for (i = 0; i < balls.length; i++) {
          var A = balls[i]; if (A.st !== 'field') continue;
          for (var j = i + 1; j < balls.length; j++) {
            var B = balls[j]; if (B.st !== 'field') continue;
            var bx = B.x - A.x, by = B.y - A.y, bd = bx * bx + by * by; if (bd >= 4 * BR * BR || bd < 1e-9) continue;
            var bl = Math.sqrt(bd), nx = bx / bl, ny = by / bl, pen = (2 * BR - bl) / 2; A.x -= nx * pen; A.y -= ny * pen; B.x += nx * pen; B.y += ny * pen;
            var rv = (B.vx - A.vx) * nx + (B.vy - A.vy) * ny; if (rv < 0) { var jj = -(1 + 0.9) * rv / 2; A.vx -= jj * nx; A.vy -= jj * ny; B.vx += jj * nx; B.vy += jj * ny; }
          }
        }
      }
    }
    var ESC = [];
    function escLog(k, b) { ST.esc++; if (ESC.length < 30) ESC.push([k, +b.px.toFixed(2), +b.py.toFixed(2), +b.x.toFixed(2), +b.y.toFixed(2), +b.vx.toFixed(1), +b.vy.toFixed(1), b.st]); }
    function resetToLane(b) { b.st = 'lane'; b.x = 5.375; b.y = 0.3 + BR + 0.05; b.vx = 0; b.vy = 0; b.px = b.x; b.py = b.y; b.auto = 0.8; }

    // ================= ゲームの流れ =================
    function startGame() {
      state = 'play'; score = 0; ballNo = 0; recDone = false; extraBalls = 0; bonusX = 1; lanes = [false, false, false]; mission = 0; misCnt = 0; missionsDone = 0;
      fever = 0; kakuhen = false; kakT = 0; superT = 0; wizT = 0; kimaT = rnd(50, 90); bumpT = 0; mulT = 0; jpVal = 1000000; jpN = 0; holds = []; spin = null; openT = 0; kickback = false; extraLit = false; combo = 0;
      CNT = { bump: 0, ramp: 0, orb: 0, drop: 0, spin: 0, pink: 0, lane: 0, hole: 0 }; raiseDrops(); PINK.forEach(function (q) { q.lit = false; });
      REC.plays++; games++; ST.games++; persist(); dmdQ = []; snd('start'); say('start');
      nextBall();
    }
    function nextBall() {
      ballNo++; tilted = false; tilt = 0; balls = [newBall(5.375, 0.3 + BR + 0.05, 0, 0, 'lane')]; skillLane = Math.floor(Math.random() * 3); skillT = 0; saveGrace = 0; saveT = 0;
      if (!SIM) dmdEv('text', { a: 'BALL ' + Math.min(ballNo, 3) + (ballNo > 3 ? ' (もう1球)' : ''), b: '右を長おし → はなす', size: 20 }, 1.6, 2);
    }
    function launch(b, pw) {
      pw = clamp(pw, 0, 1); b.vy = pw >= 0.97 ? 42 : LV0 + LV1 * pw + rnd(-0.05, 0.05); /* 弱い=右のレーン・中=まん中・強い=左・いっぱい=ぐるっと1周 */ b.vx = 0; b.st = 'lane'; lastLaunch = T; snd('launch'); vib(10);
      if (!b.saved && balls.length === 1 && saveGrace === 0) { saveT = 10; saveGrace = 1; skillT = 5; }
    }
    function drained(b) {
      b.st = 'gone';
      var live = balls.filter(function (q) { return q.st !== 'gone'; }).length;
      if (state !== 'play') return;
      if (!tilted && saveT > 0) {   // ボールセーブ
        ST.saves++; var nb = newBall(5.375, 0.3 + BR + 0.05, 0, 0, 'lane'); nb.auto = 0.6; nb.saved = true; balls.push(nb);
        if (live === 0 || balls.length <= 2) { dmdEv('text', { a: 'ボールセーブ!', b: 'もう1回', size: 18, fx: 'flash' }, 1.4, 4); snd('save'); say('save'); }
        return;
      }
      if (live > 0) { if (live === 1) { /* マルチボール おわり */ } return; }
      ST.drains++; snd('drain'); dmdEv('drain', { i: pick([3, 1, 6, 5]) }, 1.4, 6); if (Math.random() < 0.7) say('drain');
      endBall();
    }
    function endBall() {
      state = 'bonus'; var rows = [], tot = 0;
      function r(n, v) { if (v > 0) { rows.push([n, v]); tot += v; } }
      if (!tilted) {
        r('バンパー ' + CNT.bump, CNT.bump * 500); r('ランプ ' + CNT.ramp, CNT.ramp * 20000); r('オービット ' + CNT.orb, CNT.orb * 15000); r('的 ' + (CNT.drop + CNT.pink), (CNT.drop + CNT.pink) * 3000);
        r('スタートの穴 ' + CNT.hole, CNT.hole * 25000); r('ミッション ' + missionsDone, missionsDone * 100000);
        tot *= bonusX; rows.push(['倍率', 'x' + bonusX]); rows[rows.length - 1][1] = bonusX;
      }
      score += tot; bonusShow = { t: 0, dur: tilted ? 1.5 : 1.2 + rows.length / 3 };
      if (!SIM && !tilted) dmdEv('bonus', { rows: rows.slice(0, -1).concat([['ボーナス倍率', bonusX]]), total: tot }, bonusShow.dur + 0.6, 7);
      CNT = { bump: 0, ramp: 0, orb: 0, drop: 0, spin: 0, pink: 0, lane: 0, hole: 0 }; bonusX = 1; missionsDone = 0;
      if (fever > 0 && feverKak) { kakuhen = true; kakT = 90; openT = 9999; }   // 確変の大当たり中に落ちても 確変は のこす
      fever = 0; superT = 0; spin = null; holds = []; if (wizT > 0) wizT = 0;
    }
    function afterBonus() {
      if (extraBalls > 0) { extraBalls--; state = 'play'; nextBall(); return; }
      if (ballNo >= 3) { gameOver(); return; }
      state = 'play'; nextBall();
    }
    function gameOver() {
      state = 'over'; overT = 0; kakuhen = false; openT = 0; var best = score > REC.best; if (best) REC.best = score;
      REC.top.push(score); REC.top.sort(function (a, b) { return b - a; }); REC.top = REC.top.slice(0, 5); persist();
      try { if (ctx.record && !SIM && !recDone) { recDone = true; ctx.record(Math.floor(score) || 0); } } catch (e) {}   // 島の会社の ネオンの点数板へ(1ゲーム1回)
      if (!SIM) { dmdEv('over', { s: score, best: best }, 6, 9); bigText(best ? '新記録!!' : 'ゲームオーバー', fmt(score) + ' 点', 3, best ? '#ffd24a' : '#ff4fa3'); if (best) { snd('extra'); flash(0.8, '255,220,120'); } say('over'); }
    }

    // ================= 自動で打つ(試し用・見本) =================
    function autoStep(dt) {
      var want = { L: false, R: false };
      for (var i = 0; i < balls.length; i++) {
        var b = balls[i]; if (b.st === 'lane' && b.y < 1.2 && Math.abs(b.vy) < 0.5 && T - lastLaunch > 0.6 && !b.auto) { b.autoP = (b.autoP || 0) + dt; if (b.autoP > 0.4) { launch(b, rnd(0.45, 1)); b.autoP = 0; } }
        if (b.st !== 'field' || b.y > 3.6 || b.y < 0.5 || b.vy > 3) continue;
        var side = b.x < 0 ? 'L' : 'R', f = FLIP[side === 'L' ? 0 : 1];
        var dx = (b.x - f.px) * f.dir; if (dx < -0.3 || dx > FL + 0.3) continue;
        var tipY = f.py + Math.sin(fAng(f)) * FL * clamp(dx / FL, 0, 1);
        if (autoQ[side] < -0.28 && b.y - tipY < 0.75 + Math.random() * 0.3) autoQ[side] = Math.random() < autoMiss ? 0 : rnd(0.12, 0.2);   // ときどき 空ぶり(人っぽく)
      }
      autoQ.L -= dt; autoQ.R -= dt; FLIP[0].on = autoQ.L > 0; FLIP[1].on = autoQ.R > 0;
    }

    // ================= 1こまの計算 =================
    function logic(dt) {
      T += dt;
      if (autoPlay) autoStep(dt);
      if (state === 'over') { overT += dt; if (autoPlay && overT > (SIM ? 0.1 : 4)) startGame(); }
      if (state === 'bonus') { bonusShow.t += dt; if (bonusShow.t > bonusShow.dur) afterBonus(); }
      curG = superT > 0 ? GRAV * 0.8 : GRAV;
      physStep(dt);
      var i, b;
      for (i = 0; i < balls.length; i++) {
        b = balls[i];
        if (b.st === 'held') {
          b.heldT -= dt;
          if (b.heldT <= 0) {   // 的が立っていたら 上へ、開いていたら 下(フリッパーの方)へ 出す
            var anyUp = DROPS.some(function (d) { return d.up; });
            b.st = 'field'; b.x = SAUCER.x + rnd(-0.1, 0.1); b.px = b.x;
            if (anyUp) { b.y = SAUCER.y + 0.5; b.vx = rnd(-3, 3); b.vy = rnd(9, 12); } else { b.y = SAUCER.y - 0.55; b.vx = rnd(-6, 6); b.vy = rnd(-9, -5); }
            b.py = b.y; snd('kick');
          }
        }
        else if (b.st === 'ramp') rampStep(b, dt);
        else if (b.st === 'lane') {
          if (b.auto > 0 && b.y < 1.2) { b.auto -= dt; if (b.auto <= 0) { b.auto = 0; launch(b, rnd(0.62, 0.95)); } }
          if (b.y > 15.2 || b.x < XS - 0.05) b.st = 'field';
        }
        if (b.st === 'field') {
          if (b.y < -0.9) { drained(b); continue; }
          // はまり(ゆっくり すぎる・同じ所に ずっと) → 救う
          var sp = Math.abs(b.vx) + Math.abs(b.vy), cradle = b.y < 3.4 && (FLIP[0].on || FLIP[1].on) && Math.abs(b.x) < 2.4;
          if (sp < 0.9 && !cradle) b.stuck += dt; else b.stuck = 0;
          if (Math.hypot(b.x - b.ax, b.y - b.ay) > 0.9 || cradle) { b.ax = b.x; b.ay = b.y; b.anT = 0; } else b.anT += dt;
          if (b.stuck > 3.0 || b.anT > 8) { if (ESC.length < 60) ESC.push(['rescue', +b.x.toFixed(2), +b.y.toFixed(2), b.stuck > 3 ? 'slow' : 'area']); b.stuck = 0; b.anT = 0; ST.rescue++; b.vx = rnd(-5, 5); b.vy = rnd(8, 12); if (!SIM && Math.random() < 0.6) say('rescue'); }
        }
        var bv = Math.hypot(b.vx, b.vy); if (b.st === 'field' && bv > ST.maxV) ST.maxV = bv;
      }
      for (i = balls.length - 1; i >= 0; i--) if (balls[i].st === 'gone') balls.splice(i, 1);
      // 打ち出し(ためる)
      var laneBall = null; for (i = 0; i < balls.length; i++) if (balls[i].st === 'lane' && balls[i].y < 1.2 && !balls[i].auto) { laneBall = balls[i]; break; }
      if (plunging && laneBall) plunge = Math.min(1, plunge + dt * 1.1); else if (!plunging && plunge > 0) { if (laneBall) launch(laneBall, plunge < 0.08 ? 0.5 : plunge); plunge = 0; } else if (!laneBall) plunge = 0;
      // 時間
      if (saveT > 0) saveT -= dt; CPOST.on = saveT > 0 && state === 'play' && !tilted;
      if (skillT > 0) skillT -= dt;
      if (tilt > 0) tilt = Math.max(0, tilt - dt * 0.4); if (tiltWarn > 0) tiltWarn -= dt;
      if (openT > 0 && !kakuhen) { openT -= dt; if (openT <= 0) { var blocked = balls.some(function (q) { return q.st === 'field' && Math.abs(q.y - 7.0) < 0.6 && Math.abs(q.x) < 1.1; }); if (blocked) openT = 0.3; else raiseDrops(); } }
      if (fever > 0) { fever -= dt; if (fever <= 0) { fever = 0; if (feverKak) startKakuhen(); else dmdEv('text', { a: 'FEVER おわり', size: 16 }, 1.2, 2); } }
      if (kakuhen) { kakT -= dt; if (kakT <= 0) { kakuhen = false; openT = 0.01; dmdEv('text', { a: '確変 おわり', b: 'また ねらおう', size: 18 }, 1.6, 3); } }
      if (superT > 0) { superT -= dt; if (superT <= 0) { superT = 0; dmdEv('text', { a: 'スーパーボール おわり', size: 13 }, 1.2, 2); } }
      if (wizT > 0) { wizT -= dt; if (wizT <= 0) { wizT = 0; endWizard(); } }
      if (combo && T - comboT > 4) combo = 0;
      if (bumpT > 0) bumpT -= dt; if (mulT > 0) mulT -= dt;
      if (state === 'play' && !tilted && fever <= 0 && wizT <= 0 && balls.length) { kimaT -= dt; if (kimaT <= 0) { kimaT = rnd(70, 130); kimagure(); } }
      spinStep(dt);
      // スピナー
      if (spinnerW > 0) { var prev = spinnerA; spinnerA += spinnerW * dt; spinnerW = Math.max(0, spinnerW - dt * (8 + spinnerW * 0.4)); if (Math.floor(spinnerA / Math.PI) !== Math.floor(prev / Math.PI)) { add(500); CNT.spin++; snd('spinner'); } }
      // 社員の ひとこと(ときどき)
      if (state === 'play' && !SIM) { idleT -= dt; if (idleT <= 0) say('idle'); }
    }

    // ================= 入力 =================
    var PTR = {}, keyL = false, keyR = false, keyP = false;
    function sideOf(x) { return x < (wrap.clientWidth || 360) / 2 ? 'L' : 'R'; }
    function refreshFlips() {
      if (autoPlay) return; var L = keyL, R = keyR, P = keyP; for (var k in PTR) { if (PTR[k].side === 'L') L = true; else { R = true; P = true; } }
      var was0 = FLIP[0].on, was1 = FLIP[1].on; FLIP[0].on = L; FLIP[1].on = R; plunging = P;
      if (state === 'play' && !tilted) { if (L && !was0) { snd('flip'); lampsRotate(-1); } if (R && !was1) { snd('flip'); lampsRotate(1); } }
    }
    function down(e) {
      if (e.target !== cv && e.target !== wrap) return; e.preventDefault();
      auc();
      if (state === 'attract' || (state === 'over' && overT > 1.5)) { if (!autoPlay) { startGame(); return; } }
      PTR[e.pointerId] = { side: sideOf(e.clientX - wrap.getBoundingClientRect().left), x: e.clientX, y: e.clientY, t: performance.now() }; refreshFlips();
    }
    function move(e) { var p = PTR[e.pointerId]; if (!p) return; var dy = p.y - e.clientY, dtm = performance.now() - p.t; if (dy > 70 && dtm < 260 && !p.nudged) { p.nudged = true; nudge((e.clientX - p.x) / 120); } }
    function up(e) { if (PTR[e.pointerId]) { delete PTR[e.pointerId]; refreshFlips(); } }
    function kdown(e) {
      var k = e.key; if (k === 'ArrowLeft' || k === 'z' || k === 'Z' || k === 'Shift' && e.location === 1) keyL = true; else if (k === 'ArrowRight' || k === '/' || k === 'm' || k === 'M') keyR = true; else if (k === ' ' || k === 'ArrowDown' || k === 'Enter') { keyP = true; if (state === 'attract' || (state === 'over' && overT > 1.5)) startGame(); } else if (k === 'ArrowUp' || k === 'x' || k === 'X') nudge(); else return;
      e.preventDefault(); refreshFlips();
    }
    function kup(e) { var k = e.key; if (k === 'ArrowLeft' || k === 'z' || k === 'Z' || k === 'Shift') keyL = false; else if (k === 'ArrowRight' || k === '/' || k === 'm' || k === 'M') keyR = false; else if (k === ' ' || k === 'ArrowDown' || k === 'Enter') keyP = false; else return; refreshFlips(); }
    wrap.addEventListener('pointerdown', down); window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    window.addEventListener('keydown', kdown); window.addEventListener('keyup', kup);
    nudgeB.addEventListener('pointerdown', function (e) { e.stopPropagation(); e.preventDefault(); auc(); nudge(); });
    function blur() { PTR = {}; keyL = keyR = keyP = false; refreshFlips(); }
    window.addEventListener('blur', blur);

    // ================= カメラ =================
    var VW = 360, VH = 640, camBase = new THREE.Vector3(), camTgt = new THREE.Vector3();
    var FIT = [[FX0, FY0, 0], [FX1, FY0, 0], [FX0 - 0.3, 18.5, 0], [FX1 + 0.3, 18.5, 0], [FX0, -1.6, 0.8], [FX1, -1.6, 0.8]];
    var fitV = new THREE.Vector3();
    function resize() {
      if (dead) return;
      var w = wrap.clientWidth || 360, h = wrap.clientHeight || 640; VW = w; VH = h; renderer.setSize(w, h, false); cam.aspect = w / h;
      var port = h > w * 1.05, el = port ? 1.02 : 1.22; cam.fov = port ? 46 : 40;
      landscape = !port && w > 500; sideDmd.style.display = landscape ? 'block' : 'none'; if (landscape) sideG.drawImage(dOut, 0, 0); cam.clearViewOffset(); nudgeB.style.left = landscape ? '20%' : '50%';
      // 後ろの箱の上の角も 入れる
      var bbTop = new THREE.Vector3(5.6, 7.6, 0).applyMatrix4(bb.matrixWorld.identity().compose(bb.position, bb.quaternion, bb.scale));
      var pts2 = FIT.map(function (q) { return new THREE.Vector3(q[0], q[2], -q[1]); });
      if (landscape) pts2.push(new THREE.Vector3(FX0, 0, -20.4), new THREE.Vector3(FX1, 0, -20.4)); else pts2.push(new THREE.Vector3(-5.2 + 0.375, bbTop.y, bbTop.z), new THREE.Vector3(5.6 + 0.375, bbTop.y, bbTop.z));
      var best = null;
      for (var tz = -12.5; tz <= -7.5; tz += 0.5) {
        var lo = 8, hi = 90;
        for (var it = 0; it < 22; it++) {
          var mid = (lo + hi) / 2; cam.position.set(0.375, Math.sin(el) * mid, tz + Math.cos(el) * mid); cam.lookAt(0.375, 0, tz); cam.updateProjectionMatrix(); cam.updateMatrixWorld();
          var ok = true; for (var k = 0; k < pts2.length; k++) { fitV.copy(pts2[k]).project(cam); if (fitV.x < -0.97 || fitV.x > 0.97 || fitV.y < -0.97 || fitV.y > (port ? 0.86 : 0.9)) { ok = false; break; } }
          if (ok) hi = mid; else lo = mid;
        }
        if (!best || hi < best.d) best = { d: hi, tz: tz };
      }
      cam.position.set(0.375, Math.sin(el) * best.d, best.tz + Math.cos(el) * best.d); camTgt.set(0.375, 0, best.tz); cam.lookAt(camTgt);
      if (landscape) cam.setViewOffset(w, h, -w * 0.14, 0, w, h); else cam.clearViewOffset();   // 横: 台を 少し右へ(左は電光)
      cam.updateProjectionMatrix(); camBase.copy(cam.position);
    }
    resize();

    // ================= 描く =================
    var v3 = new THREE.Vector3(), m4 = new THREE.Matrix4(), q4 = new THREE.Quaternion(), e4 = new THREE.Euler(), s3 = new THREE.Vector3();
    var THEME = { normal: [0xff5fb0, 0xffc070, 0x070915], kak: [0xff3ad0, 0x9a6aff, 0x14061e], fever: [0xffd24a, 0xff6a3a, 0x140c06], sb: [0x4ae8ff, 0x7a6aff, 0x041420], wiz: [0xffffff, 0xff4fa3, 0x100818], tilt: [0x301010, 0x100808, 0x020102] };
    function lampSet(L, on, col) { L.v = on; if (col != null) L.cc = col; }
    function draw(t, dt) {
      var i, k;
      // 台の光の色
      lightMode = tilted ? 'tilt' : wizT > 0 ? 'wiz' : fever > 0 ? 'fever' : superT > 0 ? 'sb' : kakuhen ? 'kak' : 'normal';
      var th = THEME[lightMode];
      if (lightMode === 'wiz' || lightMode === 'kak') { pl1.color.setHSL((t * 0.4) % 1, 1, 0.6); pl2.color.setHSL((t * 0.4 + 0.5) % 1, 1, 0.6); } else { pl1.color.setHex(th[0]); pl2.color.setHex(th[1]); }
      var dim = tilted ? 0.15 : 1; pl1.intensity = 1.4 * dim; pl2.intensity = 1.2 * dim; hemi.intensity = tilted ? 0.18 : 0.65; key.intensity = tilted ? 0.15 : 0.75;
      scene.background.setHex(th[2]);
      if (lightMode === 'kak' || lightMode === 'wiz') neonMat.color.setHSL((t * 0.3) % 1, 1, 0.6); else neonMat.color.setHex(tilted ? 0x200810 : lightMode === 'sb' ? 0x4ae8ff : lightMode === 'fever' ? 0xffd24a : 0xff4fa3);
      // ランプ
      var blink = Math.floor(t * 6) % 2 === 0, slow = Math.floor(t * 2.5) % 2 === 0, attract = state === 'attract' || state === 'over';
      for (i = 0; i < 3; i++) lampSet(LP.lane[i], lanes[i] ? 1 : (skillT > 0 && skillLane === i ? (blink ? 1 : 0) : 0.0));
      var rj = fever > 0 || wizT > 0;
      for (i = 0; i < 2; i++) { lampSet(LP.ramp[i], rj ? (blink ? 1 : 0.3) : (T - comboT < 4 && combo ? (blink ? 1 : 0.2) : 0.55)); lampSet(LP.jp[i], rj ? (blink ? 0 : 1) : 0); lampSet(LP.orb[i], rj ? (slow ? 1 : 0.3) : 0.45); }
      for (i = 0; i < 4; i++) { var hd = holds[i]; LP.hold[i].v = hd ? 1 : 0; if (hd) LP.hold[i].col.set(hd.col); LP.tree[i].v = DROPS[i].up ? 0.25 : 1; LP.pink[i].v = PINK[i].lit ? 1 : (superT > 0 ? (blink ? 1 : 0.2) : 0.15); }
      for (i = 0; i < 6; i++) LP.mis[i].v = i < mission ? 1 : (i === mission ? (slow ? 1 : 0.2) : 0.08);
      for (i = 0; i < 5; i++) LP.bx[i].v = bonusX >= i + 2 ? 1 : 0.1;
      LP.kick.v = kickback ? (slow ? 1 : 0.5) : 0.05; LP.extra.v = extraLit ? (blink ? 1 : 0.2) : 0; LP.again.v = saveT > 0 ? (saveT < 3 ? (blink ? 1 : 0) : 1) : 0;
      LP.start.v = (openT > 0 || kakuhen) ? (slow ? 1 : 0.6) : 0.12;
      for (i = 0; i < 2; i++) LP.inl[i].v = 0.3;
      for (i = 0; i < 16; i++) { var ch = LP.chase[i]; var ph2 = attract || fever > 0 || wizT > 0 || kakuhen ? ((Math.floor(t * 14) - i) % 16 + 16) % 16 : -1; ch.v = ph2 >= 0 ? (ph2 < 3 ? 1 - ph2 * 0.3 : 0.08) : 0.25; }
      if (attract) { for (i = 0; i < NL; i++) if (LAMP[i] !== LP.start && LP.chase.indexOf(LAMP[i]) < 0) LAMP[i].v = ((Math.floor(t * 8) + i * 3) % 11 < 3) ? 1 : 0.1; }
      var rainbow = lightMode === 'wiz' || lightMode === 'kak';
      for (i = 0; i < NL; i++) {
        var L = LAMP[i], v = L.v * dim;
        if (rainbow && L.v > 0.5) tmpC.setHSL((t * 0.5 + i * 0.07) % 1, 1, 0.6); else tmpC.copy(L.col);
        if (lightMode === 'sb' && LP.chase.indexOf(L) >= 0) tmpC.setHex(0x4ae8ff);
        lampIM.setColorAt(i, hsl.copy(tmpC).multiplyScalar(0.12 + v * 0.95));
        lampGlow.setColorAt(i, hsl.copy(tmpC).multiplyScalar(v * 1.0));
      }
      lampIM.instanceColor.needsUpdate = true; lampGlow.instanceColor.needsUpdate = true;
      // バンパー
      for (i = 0; i < 3; i++) {
        var B = BUMP[i]; B.fl = Math.max(0, B.fl - dt * 4);
        var bc = bumpCap[i]; bc.position.y = 0.62 - B.fl * 0.18; bc.material.color.setRGB(0.55 + B.fl * 0.6, 0.55 + B.fl * 0.6, 0.55 + B.fl * 0.6);
        if (rainbow) { hsl.setHSL((t * 0.5 + i / 3) % 1, 1, 0.6); bc.material.color.lerp(hsl, 0.5); } else if (lightMode === 'sb') bc.material.color.lerp(tmpC.setHex(0x4ae8ff), 0.6);
        if (bumpT > 0) bc.material.color.setHSL((t * 2 + i / 3) % 1, 1, 0.6);
        if (tilted) bc.material.color.setRGB(0.15, 0.1, 0.12);
        m4.makeScale(B.r * (4 + B.fl * 3), 1, B.r * (4 + B.fl * 3)); m4.setPosition(B.x, 0.75, -B.y); bumpHalo.setMatrixAt(i, m4);
        bumpHalo.setColorAt(i, tmpC.set(rainbow ? hsl : lightMode === 'sb' ? 0x4ae8ff : 0xff6fb5).multiplyScalar((0.25 + B.fl * 0.9) * dim));
      }
      bumpHalo.instanceMatrix.needsUpdate = true; bumpHalo.instanceColor.needsUpdate = true;
      // スリング
      for (i = 0; i < 2; i++) { slingFl[i] = Math.max(0, slingFl[i] - dt * 5); slingMat[i].emissive.setRGB((0.22 + slingFl[i] * 0.8) * dim, (0.03 + slingFl[i] * 0.5) * dim, (0.12 + slingFl[i] * 0.6) * dim); }
      // 落ちる的・PINK
      for (i = 0; i < 4; i++) {
        var D = DROPS[i]; D.y += ((D.up ? 0 : -0.5) - D.y) * Math.min(1, dt * 14);
        m4.makeScale(0.43, 0.5, 0.08); m4.setPosition(D.x, 0.25 + D.y, -7.0); dropIM.setMatrixAt(i, m4);
        dropIM.setColorAt(i, tmpC.setHex(kakuhen ? 0xff6fd0 : 0x5cf0a0).multiplyScalar(dim));
        var P = PINK[i]; P.fl = Math.max(0, P.fl - dt * 4);
        m4.makeScale(0.08, 0.42, 0.62); m4.setPosition(P.x + (P.x < 0 ? 0.1 : -0.1) * (1 + P.fl * 1.5), 0.21, -P.y); pinkIM.setMatrixAt(i, m4);
        pinkIM.setColorAt(i, tmpC.setHex(P.lit ? 0xff4fa3 : 0x6a3050).multiplyScalar((0.7 + P.fl) * dim));
      }
      dropIM.instanceMatrix.needsUpdate = true; dropIM.instanceColor.needsUpdate = true; pinkIM.instanceMatrix.needsUpdate = true; pinkIM.instanceColor.needsUpdate = true;
      // チューリップ
      var open = openT > 0 || kakuhen;
      tul.forEach(function (o) { var want = open ? 0.9 : 0.15; o.g.rotation.y += ((want * o.s) - o.g.rotation.y) * Math.min(1, dt * 8); });
      tulMat.emissive.setRGB(open ? 0.6 : 0.25, open ? 0.15 : 0.04, open ? 0.35 : 0.14);
      // スピナー
      spinnerM.rotation.x = spinnerA;
      // フリッパー
      for (i = 0; i < 2; i++) FLM[i].rotation.y = fAng(FLIP[i]);
      // 救いのポスト
      cpostM.position.y += ((CPOST.on ? 0.25 : -0.3) - cpostM.position.y) * Math.min(1, dt * 10);
      cpostM.material.color.setHSL(0.92, 1, 0.55 + Math.sin(t * 10) * 0.15);
      // プランジャー
      var pz = -(0.3 - 0.75 - plunge * 0.9); plungerM.position.set(5.375, 0.25, pz + 0.0); plungerKnob.position.set(5.375, 0.25, pz + 0.75);
      // ランプの 床の矢印
      for (i = 0; i < 2; i++) { rampMats[i].map.offset.y -= dt * (rj ? 3 : 1.2); var rcol = rj ? (blink ? 0xffd24a : 0xff4fa3) : rainbow ? hsl.setHSL((t * 0.4 + i * 0.5) % 1, 1, 0.65).getHex() : lightMode === 'sb' ? 0x4ae8ff : 0xffffff; rampMats[i].color.setHex(rcol); rampMats[i].opacity = tilted ? 0.2 : 1; }
      // ボール
      for (i = 0; i < BMESH.length; i++) {
        var bm = BMESH[i], b = balls[i];
        if (!b || b.st === 'gone') { bm.visible = false; m4.makeScale(0.001, 1, 0.001); ballGlow.setMatrixAt(i, m4); continue; }
        bm.visible = true;
        if (b.st === 'ramp') rampPos(b, bm.position); else bm.position.set(b.x, BR + (b.st === 'held' ? -0.12 : 0.0), -b.y);
        m4.makeScale(1.5, 1, 1.5); m4.setPosition(bm.position.x, bm.position.y - BR + 0.04, bm.position.z); ballGlow.setMatrixAt(i, m4);
        ballGlow.setColorAt(i, tmpC.setHex(superT > 0 || wizT > 0 ? 0x66ddff : kakuhen ? 0xff60c0 : 0xffd0e8).multiplyScalar(tilted ? 0.1 : 0.55));
        if (superT > 0 || wizT > 0) { bm.material.color.setHSL((t * 0.8 + i * 0.17) % 1, 1, 0.62); } else bm.material.color.setHex(0xffffff);
        var spd = Math.hypot(b.vx, b.vy);
        if (!SIM && (superT > 0 || wizT > 0 || spd > 22 || b.st === 'ramp')) { b.trail += dt; if (b.trail > 0.025) { b.trail = 0; var pp = PART[pNext]; pNext = (pNext + 1) % PN; pp.t = pp.life = 0.35; pp.x = bm.position.x; pp.y = bm.position.y; pp.z = bm.position.z; pp.vx = pp.vy = pp.vz = 0; tmpC.copy(superT > 0 || wizT > 0 ? bm.material.color : tmpC.setHex(kakuhen ? 0xff6fd0 : 0xffb0d8)); pp.r = tmpC.r; pp.g = tmpC.g; pp.b = tmpC.b; } }
      }
      ballGlow.instanceMatrix.needsUpdate = true; ballGlow.instanceColor.needsUpdate = true;
      // 火花
      for (i = 0; i < PN; i++) {
        var p = PART[i], o = i * 3;
        if (p.t > 0) { p.t -= dt; p.vy -= 6 * dt; p.x += p.vx * dt; p.y = Math.max(0.05, p.y + p.vy * dt); p.z += p.vz * dt; var a = Math.max(0, p.t / p.life); pPos[o] = p.x; pPos[o + 1] = p.y; pPos[o + 2] = p.z; pCol[o] = p.r * a; pCol[o + 1] = p.g * a; pCol[o + 2] = p.b * a; }
        else if (pCol[o] !== 0 || pCol[o + 1] !== 0) { pCol[o] = pCol[o + 1] = pCol[o + 2] = 0; pPos[o + 1] = -5; }
      }
      pGeo.attributes.position.needsUpdate = true; pGeo.attributes.color.needsUpdate = true;
      // 箱の上の光
      for (i = 0; i < BBL; i++) { var on = attract ? ((Math.floor(t * 8) + i) % 4 === 0) : rainbow ? true : fever > 0 ? ((Math.floor(t * 12) + i) % 2 === 0) : ((Math.floor(t * 3) + i) % 6 === 0); if (rainbow) tmpC.setHSL((t * 0.6 + i / BBL) % 1, 1, 0.6); else tmpC.setHex(fever > 0 ? 0xffd24a : 0xff6fb5); bbBulb.setColorAt(i, hsl.copy(tmpC).multiplyScalar(on ? dim : 0.15 * dim)); }
      bbBulb.instanceColor.needsUpdate = true;
      // 光の筋(大当たり・大祭り・確変に入るとき)
      var beamOn = (fever > 0 || wizT > 0 || (kakuhen && kakT > 85)) && !tilted;
      for (i = 0; i < BEAMS.length; i++) {
        var bmh = BEAMS[i]; bmh.visible = beamOn; if (!beamOn) continue;
        var ang = Math.sin(t * 1.3 + i * 1.7) * 0.5; bmh.position.set(-4 + i * 2.8, 4, -17.5); bmh.rotation.set(-1.2, 0, ang); bmh.material.color.setHSL(rainbow || wizT > 0 ? (t * 0.5 + i * 0.25) % 1 : fever > 0 ? 0.13 : 0.9, 1, 0.55); bmh.material.opacity = 0.5;
      }
      // 社員(後ろの箱の横から ちらっと)
      if (peek.t > 0) {
        peek.t -= dt; var pin = Math.min(1, (3.2 - peek.t) * 4, peek.t * 4), bob = Math.sin(t * 9) * 0.06;
        faceSpr.visible = true; faceSpr.position.set(peek.side * (6.3 - pin * 1.1), 1.2 + pin * 0.4 + bob, 0.3); faceSpr.material.rotation = peek.side * (0.25 - pin * 0.15);
      } else faceSpr.visible = false;
      // ゆれ
      if (shakeT > 0) { shakeT = Math.max(0, shakeT - dt); var sa = shakeT * 1.2; cam.position.set(camBase.x + rnd(-sa, sa), camBase.y + rnd(-sa, sa) * 0.4, camBase.z); }
      else if (fever > 0 && fever > 23.5) { cam.position.set(camBase.x + rnd(-0.12, 0.12), camBase.y, camBase.z); }
      else if (cam.position.x !== camBase.x || cam.position.y !== camBase.y) cam.position.copy(camBase);
    }

    // ================= まわす =================
    var acc = 0, lastHud = '', dmdT = 0;
    function hudUpd() {
      var mul = curMul(), s = fmt(score) + '|' + ballNo + '|' + extraBalls + '|' + mul + '|' + state + '|' + mission + '|' + misCnt + '|' + kakuhen + '|' + Math.ceil(fever) + '|' + Math.ceil(superT) + '|' + Math.ceil(wizT);
      if (s === lastHud) return; lastHud = s;
      scoreEl.textContent = state === 'attract' ? 'いちばん ' + fmt(REC.best) : fmt(score);
      ballEl.textContent = state === 'play' || state === 'bonus' ? 'BALL ' + Math.min(3, ballNo) + '/3' + (extraBalls ? ' +' + extraBalls : '') : '';
      mulEl.textContent = mul > 1 ? '×' + mul : '';
      misEl.textContent = state !== 'play' ? '' : wizT > 0 ? '大祭り のこり ' + Math.ceil(wizT) + '秒' : fever > 0 ? (feverKak ? '確変 ' : '') + '大当たり のこり ' + Math.ceil(fever) + '秒' : superT > 0 ? 'スーパーボール ' + Math.ceil(superT) + '秒' : kakuhen ? '確変中!' : mission < 6 ? 'ミッション: ' + MIS[mission].name + ' ' + misProg() : '';
      hintEl.textContent = state === 'attract' ? 'さわって スタート' : state === 'over' ? '' : '';
    }
    function tick(dt, t) {
      if (dead) return; dt = Math.min(dt, 0.05);
      acc += dt; var ns = 0; while (acc >= 1 / 60 && ns < 4) { logic(1 / 60); acc -= 1 / 60; ns++; } if (ns >= 4) acc = 0;
      // 電光
      for (var i = 0; i < dmdQ.length; i++) { if (i === 0) dmdQ[0].t += dt; }
      if (dmdQ.length && dmdQ[0].t >= dmdQ[0].dur) dmdQ.shift();
      dmdT += dt; var fast = (spin && !spin.done) || dmdQ.length || wizT > 0 || state === 'attract';
      if (dmdT > (fast ? 1 / 24 : 1 / 8)) { dmdT = 0; drawDMD(T); }
      if (bigT > 0) { bigT -= dt; if (bigT <= 0) bigEl.classList.remove('show'); }
      if (talkT > 0) { talkT -= dt; if (talkT <= 0) talkEl.classList.remove('show'); }
      if (flashT > 0) { flashT = Math.max(0, flashT - dt * 1.6); flashEl.style.background = 'radial-gradient(circle at 50% 40%,rgba(' + flashCol + ',.85),rgba(' + flashCol + ',.25) 45%,rgba(' + flashCol + ',0) 75%)'; flashEl.style.opacity = Math.min(0.85, flashT).toFixed(2); } else if (flashEl.style.opacity !== '0') flashEl.style.opacity = '0';
      hudUpd();
      var gOn = state === 'play' && balls.some(function (q) { return q.st === 'lane' && q.y < 1.2 && !q.auto; });
      if (gOn !== gaugeOn) { gaugeOn = gOn; gauge.style.opacity = gOn ? '1' : '0'; }
      if (gOn) gaugeBar.style.height = (plunge * 100).toFixed(1) + '%';
      bgmTick();
      draw(T, dt);
      renderer.render(scene, cam);
      for (i = 0; i < NUMS.length; i++) {
        var nb = NUMS[i]; if (nb.t <= 0) { if (nb.on) { nb.el.style.opacity = '0'; nb.on = false; } continue; }
        nb.t -= dt; nb.on = true; v3.set(nb.x, 1 + (1.3 - nb.t) * 1.5, -nb.y).project(cam);
        nb.el.style.transform = 'translate(' + ((v3.x * 0.5 + 0.5) * VW).toFixed(1) + 'px,' + ((-v3.y * 0.5 + 0.5) * VH).toFixed(1) + 'px) translate(-50%,-50%)'; nb.el.style.opacity = Math.min(1, nb.t / 0.4).toFixed(2);
      }
    }
    function destroy() {
      if (dead) return; persist(); dead = true;
      wrap.removeEventListener('pointerdown', down); window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
      window.removeEventListener('keydown', kdown); window.removeEventListener('keyup', kup); window.removeEventListener('blur', blur);
      var mats = [], geos = [];
      scene.traverse(function (o) { if (o.geometry && geos.indexOf(o.geometry) < 0) geos.push(o.geometry); if (o.material) (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { if (mats.indexOf(m) < 0) mats.push(m); }); if (o.isInstancedMesh && o.dispose) o.dispose(); });
      geos.forEach(function (g) { g.dispose(); }); mats.forEach(function (m) { if (m.map) m.map.dispose(); m.dispose(); });
      DISP.forEach(function (o) { try { o.dispose(); } catch (e) {} });
      renderer.dispose(); try { renderer.forceContextLoss(); } catch (e) {}
      if (wrap.parentNode) wrap.parentNode.removeChild(wrap);
    }
    drawDMD(0);
    // 色づけ(シェーダー)を先に作っておく
    (function () { BMESH.forEach(function (m) { m.visible = true; }); BEAMS.forEach(function (m) { m.visible = true; }); faceSpr.visible = true; try { renderer.compile(scene, cam); } catch (e) {} BMESH.forEach(function (m) { m.visible = false; }); BEAMS.forEach(function (m) { m.visible = false; }); faceSpr.visible = false; })();
    hudUpd();

    return {
      tick: tick, resize: resize, destroy: destroy,
      // ---- 試し用 ----
      force: function (k) {
        if (k === 'start') { if (state !== 'play') startGame(); }
        else if (k === 'auto') { autoPlay = true; } else if (k === 'manual') { autoPlay = false; autoQ = { L: -1, R: -1 }; FLIP[0].on = FLIP[1].on = false; }
        else if (k === 'fever') { if (state !== 'play') startGame(); startFever(4, false); }
        else if (k === 'kakuhen') { if (state !== 'play') startGame(); startFever(7, true); fever = 0.05; }
        else if (k === 'kak') { if (state !== 'play') startGame(); startKakuhen(); }
        else if (k === 'superball') { if (state !== 'play') startGame(); PINK.forEach(function (q) { q.lit = true; }); startSuper(); }
        else if (k === 'wizard') { if (state !== 'play') startGame(); mission = 6; startWizard(); }
        else if (k === 'reach' || k === 'zen' || k === 'ki' || k === 'nami' || k === 'shain') { if (state !== 'play') startGame(); var L = lot(); L.reach = k === 'reach' ? 'shain' : k; L.hit = true; var d = 7; L.res = [d, d, d]; L.kak = true; L.fake = false; holds.push(L); }
        else if (k === 'miss') { if (state !== 'play') startGame(); holds.push({ hit: false, res: [3, 4, 3], reach: 'nami', kak: false, col: '#7ad8ff', fake: false }); }
        else if (k === 'tilt') { for (var i = 0; i < 5; i++) nudge(); }
        else if (k === 'raise') raiseDrops();
        else if (k === 'drops') { DROPS.forEach(function (d) { d.up = false; d.s.on = false; }); checkTree(); }
        else if (k === 'mission') misAdd(99);
        else if (k === 'stuck') { var b = balls[0]; if (b) { b.st = 'field'; b.x = -0.9 + 0.0; b.y = 8.8; b.vx = 0; b.vy = 0; } }
        else if (k === 'drain') { balls.forEach(function (b) { if (b.st === 'field' || b.st === 'lane') { b.st = 'field'; b.x = 0; b.y = -1.0; b.vx = 0; b.vy = -5; } }); saveT = 0; }
        else if (k === 'say') say('idle');
        else if (k === 'kima') { if (state !== 'play') startGame(); kimagure(); }
      },
      info: function () { return { state: state, score: score, ball: ballNo, balls: balls.map(function (b) { return { st: b.st, x: +b.x.toFixed(2), y: +b.y.toFixed(2), v: +Math.hypot(b.vx, b.vy).toFixed(1) }; }), games: games, mission: mission, fever: fever, kakuhen: kakuhen, superT: superT, wizT: wizT, holds: holds.length, spin: !!spin, st: ST, rec: { best: REC.best, plays: REC.plays }, flips: [FLIP[0].th, FLIP[1].th], calls: renderer.info.render.calls, esc: ESC, tris: renderer.info.render.triangles, light: lightMode }; },
      miss: function (v) { autoMiss = v; },
      drag: function (v) { ARCDRAG = v; },
      lv: function (a, b) { LV0 = a; LV1 = b; },
      shoot: function (pw) {   // 打ち出しの強さごとに どこへ行くか(試し用)
        SIM = true; var au = autoPlay; autoPlay = false; if (state !== 'play') startGame();
        balls = [newBall(5.375, 0.62, 0, 0, 'lane')]; launch(balls[0], pw); var lane = -1, maxY = 0, l0 = CNT.lane;
        var LS = lanes.slice(); lanes = [false, false, false];
        var path = []; for (var i = 0; i < 240; i++) { logic(1 / 60); var b = balls[0]; if (!b) break; maxY = Math.max(maxY, b.y); if (i % 6 === 0) path.push(b.x.toFixed(1) + ',' + b.y.toFixed(1)); if (CNT.lane > l0 && lane < 0) { lane = lanes.indexOf(true); } }
        var b2 = balls[0]; lanes = LS; autoPlay = au; SIM = false; return { path: path.join(' '), lane: lane, maxY: +maxY.toFixed(1), end: b2 ? [+b2.x.toFixed(1), +b2.y.toFixed(1), b2.st] : null };
      },
      sim: function (sec) { SIM = true; var au = autoPlay; autoPlay = true; if (state !== 'play') startGame(); for (var i = 0; i < sec * 60; i++) logic(1 / 60); autoPlay = au; SIM = false; return this.info(); },
      press: function (side, on) { if (side === 'L') keyL = on; else if (side === 'R') keyR = on; else keyP = on; refreshFlips(); },
      free: function (x, y) {   // その場所が あいているか(試し用)
        if (x < XL + 0.35 || x > XS - 0.35 || y < 0.3 || y > 19.8) return false;
        if (Math.hypot(x - ARC_C[0], y - ARC_C[1]) > ARC_R - 0.4 && y > 15) return false;
        for (var i = 0; i < SEG.length; i++) { var s = SEG[i]; if (!s.on) continue; var t = clamp(((x - s.ax) * s.dx + (y - s.ay) * s.dy) / s.l2, 0, 1), ex = x - s.ax - s.dx * t, ey = y - s.ay - s.dy * t; if (ex * ex + ey * ey < (BR + s.r + 0.05) * (BR + s.r + 0.05)) return false; }
        for (i = 0; i < CIR.length; i++) { var c = CIR[i]; if (c.on && Math.hypot(x - c.x, y - c.y) < BR + c.r + 0.05) return false; }
        for (i = 0; i < DEAD.length; i++) if (inPoly(x, y, DEAD[i])) return false;
        if (Math.abs(x) < 1.0 && y > 6.9 && y < 9.0) return false;
        for (i = 0; i < 2; i++) { var f = FLIP[i]; if (Math.hypot(x - f.px, y - f.py) < FL + 0.5) return false; }
        return true;
      },
      put: function (x, y, vx, vy) { var b = balls[0] || newBall(0, 0, 0, 0, 'field'); if (!balls.length) balls.push(b); b.st = 'field'; b.x = x; b.y = y; b.vx = vx; b.vy = vy; b.px = x; b.py = y; return b; }
    };
  }
  pinball.title = 'ROUGEX TREE ピンボール';
  G.pinball = pinball;
})();
