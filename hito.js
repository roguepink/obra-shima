/* hito: 島で話しかけられる人(2026-11-30 第1版)
   ノブさん「アバターで用意した人やキャラクターは喋れるようにして、話しかけるとイベントが始まる。
   見たり聞いたり話したりして楽しむ空間にしたい」── その第1歩。
   ・人と言葉は設計図 sekkeizu/machi/hito.json(人を足すのは、そこに書き足すだけ)
   ・人の形: まるい人形のような、やわらかい形(体・頭・手足を簡単な形で)。服の色・帽子・持ち物で役がわかる
     1人ぶんを1つの形にまとめて描く(軽くするため)。遠くの人は描かない
   ・息をするように少し動き、近づくとこちらを向く。夕方と夜は、何人かがランタンを持って光る
   ・近く(6m)に来ると、画面の下に「💬 ◯◯さんに話しかける」。押すと、下に吹き出しが出る
   ・イベントの種類(EVENTS): none=ふつうの会話 / tour=案内 / quiz=クイズ / omikuji=今日の運勢 / xmas=サンタのプレゼント
     新しい種類は、下の EVENTS に足す。hito.json の「説明」にも書き方を足しておく
   ・2026-12-19 花火大会の間(hito.json の「花火大会」の から〜まで)は、人ごとの「花火大会のせりふ」(1人 10こくらい)を 1つずつ話す。
     案内の人は 行き先の いちばん上に「花火の浜」。終わると ふだんの せりふに 戻る。?ibento=1 / 0 で 確かめられる。
   ・2026-12-19 addTalker: 体は ほかの部品が描く人(屋台の店の人)にも 話しかけられる(yatai.js)。近くに何人かいるときは 見ている方の人 */
(function () {
  'use strict';
  var H = null, DATA = null, PEOPLE = [], NIGHT = 0, TIME = 'day', BODY_MAT = null, LANT_MAT = null, HALO_TEX = null, BUILD_MS = 0, TRIS = 0, VERTS = 0;
  var TALK_R = 6, SHOW_R = 140, LABEL_R = 22, LABEL_W = 1.05;   // 話しかけられる近さ・描く近さ・名前の札を出す近さ(m)
  var near = null, talk = null, turn = null, ui = null;
  // 撮影モード: アドレスに ?satsuei=1 → 住民・社員・屋台の店の人(?mise=1 なら 店の人だけ残す)・吹き出し・画面の札を 全部消す(アニメのキャラを画像で入れるため)
  var SATSUEI = /[?&]satsuei=1/.test(location.search), MISE = /[?&]mise=1/.test(location.search);
  var CROWD = [], CROWDQ = [];       // 「まとめて描く人」(話しかけない人。屋台の店の人など)。1つの形に まとめる = ほかの部品(ほかの人のアバター)もここに寄せられる
  var TALKERS = [];                  // 体は ほかの部品が描き、ここでは「話しかける」だけ を受けもつ人(屋台の店の人など。yatai.js が addTalker で足す 2026-12-19)
  var EVQ = /[?&]ibento=([01])/.exec(location.search);   // 確かめ用: ?ibento=1 で いつでも 花火大会の せりふ・?ibento=0 で ふだんの せりふ

  // 設計図は、島を組み立てる前から読みはじめておく
  var dataP = fetch('hito.json?t=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('hito.json'); return r.json(); });

  // ---------- 小さな道具 ----------
  function rnd(n) { return Math.floor(Math.random() * n); }
  function shuffle(a) { a = a.slice(); for (var i = a.length - 1; i > 0; i--) { var j = rnd(i + 1), t = a[i]; a[i] = a[j]; a[j] = t; } return a; }
  function wrapA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || 'null'); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } return null; }   // 見る人の端末にだけ残す(なくても動く)
  function yobina(d) { return d['呼び名'] || (d['名前'] + 'さん'); }
  function today() { var t = new Date(); return t.getFullYear() + '-' + (t.getMonth() + 1) + '-' + t.getDate(); }

  // ---------- 形をまとめる(たくさんの部品を、1人ぶん1つの形にする) ----------
  function Parts(T) { this.T = T; this.p = []; this.n = []; this.c = []; }
  // geo: three.js の形 / col: 色 / pos: [x,y,z] / rot: [x,y,z](回す角度) か 回し方(Quaternion) / scl: 数 か [x,y,z]
  Parts.prototype.add = function (geo, col, pos, rot, scl) {
    var T = this.T, g = geo.index ? geo.toNonIndexed() : geo;
    var q = rot && rot.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0));
    var s = scl === undefined || scl === null ? [1, 1, 1] : (typeof scl === 'number' ? [scl, scl, scl] : scl);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(pos[0], pos[1], pos[2]), q, new T.Vector3(s[0], s[1], s[2])));
    var P = g.attributes.position.array, N = g.attributes.normal.array, c = new T.Color(col);
    // 島の明かりは強いので、そのままだと白っぽく飛ぶ。少し深い色にしてから塗る
    c.r = Math.pow(c.r, 1.3) * 0.84; c.g = Math.pow(c.g, 1.3) * 0.84; c.b = Math.pow(c.b, 1.3) * 0.84;
    for (var i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (i = 0; i < P.length / 3; i++) this.c.push(c.r, c.g, c.b);
    if (g !== geo) g.dispose(); geo.dispose();
  };
  Parts.prototype.mesh = function (mat) {
    var T = this.T, g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.computeBoundingSphere();
    return new T.Mesh(g, mat);
  };

  // ---------- 人の形 ----------
  // 人の向きの中で: +z = 前(顔の向き)・y = 上・+x = その人の左手がわ
  var FRONT_BOTH = { 'カメラ': 1, '本': 1, 'おみくじ箱': 1, 'パンかご': 1, '毛糸': 1, '栗の袋': 1 };
  function buildModel(T, d) {
    var L = d['見た目'] || {}, P = new Parts(T);
    var type = L['体'] || 'ふつう', skin = L['肌'] || '#f1c9a5', hair = L['髪'] || '#3a2a1a', top = L['服'] || '#2f5fa8', bot = L['下'] || '#3a3f4c', shoe = L['くつ'] || '#2b2a2e';
    var style = L['髪型'] || 'みじかい', hat = L['帽子'] || 'なし', hatC = L['帽子の色'] || '#b5523b', item = L['持ち物'] || 'なし', itemC = L['持ち物の色'] || '#e3c27a';
    var fat = type === 'ふとめ', kid = type === 'こども', dress = type === 'ドレス', hakama = type === 'はかま';
    var HY = kid ? 1.2 : 1.22, HR = kid ? 0.27 : 0.25, SH = 0.18 * (fat ? 1.3 : 1);
    function V(x, y, z) { return new T.Vector3(x, y, z); }
    function lathe(pts, col) { P.add(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), 10), col, [0, 0, 0]); }
    function ball(r, col, pos, scl, w, h) { P.add(new T.SphereGeometry(r, w || 6, h || 4), col, pos, null, scl); }
    function cyl(rt, rb, h, col, pos, rot, seg) { P.add(new T.CylinderGeometry(rt, rb, h, seg || 8), col, pos, rot); }
    function stick(a, b, r, col, seg) {          // a から b へ 細い棒
      var dir = new T.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
      P.add(new T.CylinderGeometry(r, r, len, seg || 5), col, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir));
    }

    // 足とくつ
    var legTop = dress ? 0.32 : 0.46, legC = dress ? skin : bot;
    if (!hakama) [1, -1].forEach(function (sd) {
      cyl(0.062, 0.068, legTop - 0.04, legC, [sd * 0.085, 0.04 + (legTop - 0.04) / 2, 0], null, 7);
      ball(0.08, shoe, [sd * 0.085, 0.045, 0.03], [0.9, 0.55, 1.3]);
    });
    else [1, -1].forEach(function (sd) { ball(0.075, shoe, [sd * 0.09, 0.04, 0.12], [0.9, 0.5, 1.2]); });
    // 下(ズボン・スカート・はかま)
    if (hakama) lathe([[0.001, 0.05], [0.27, 0.06], [0.245, 0.36], [0.2, 0.66]], bot);
    else if (dress) lathe([[0.001, 0.27], [0.29, 0.28], [0.25, 0.42], [0.2, 0.66]], bot);
    else if (fat) lathe([[0.001, 0.4], [0.2, 0.41], [0.25, 0.5], [0.26, 0.66]], bot);
    else lathe([[0.001, 0.4], [0.15, 0.402], [0.185, 0.45], [0.19, 0.66]], bot);
    // 上の服(まるい胴)
    if (fat) lathe([[0.26, 0.6], [0.275, 0.72], [0.235, 0.86], [0.14, 0.96], [0.001, 1.0]], top);
    else lathe([[0.19, 0.6], [0.198, 0.74], [0.18, 0.86], [0.12, 0.95], [0.001, 0.99]], top);
    if (hat === 'サンタ') {     // サンタの服: 白いふち・黒いベルト・金の留め金
      var rb = fat ? 0.262 : 0.2;
      cyl(rb + 0.012, rb + 0.012, 0.06, '#2b2a2e', [0, 0.645, 0], null, 10);
      P.add(new T.BoxGeometry(0.09, 0.07, 0.03), '#e3c27a', [0, 0.645, rb + 0.01]);
      cyl(0.262, 0.262, 0.05, '#ffffff', [0, 0.43, 0], null, 10);
      P.add(new T.BoxGeometry(0.06, 0.3, 0.03), '#ffffff', [0, 0.8, 0.245]);
    }

    // 腕(手は2本)。持ち物によって、腕の向きを変える
    function armDir(sd) {      // sd: +1 = 左手・-1 = 右手
      var both = FRONT_BOTH[item];
      if (both) return V(sd * 0.18, -0.55, 0.8);
      if (sd > 0 && (item === 'おぼん' || item === 'パレット')) return V(0.2, -0.55, 0.8);
      if (sd > 0 && item === 'サーフボード') return V(0.55, -1, 0.05);
      if (sd < 0 && item === '旗') return V(-0.42, -0.45, 0.45);
      if (sd < 0 && item === '風船') return V(-0.4, -0.3, 0.35);
      if (sd < 0 && item === 'つりざお') return V(-0.12, -0.45, 0.85);
      if (sd < 0 && item === 'マイク') return V(0.41, 0.34, 0.85);
      if (sd < 0 && item === 'パレット') return V(-0.15, -0.5, 0.8);
      return V(sd * 0.3, -1, 0.06);
    }
    var hands = {};
    [1, -1].forEach(function (sd) {
      var S = V(sd * SH, 0.87, 0), dir = armDir(sd).normalize();
      P.add(new T.CapsuleGeometry(0.056, 0.22, 1, 6), top, [S.x + dir.x * 0.16, S.y + dir.y * 0.16, S.z + dir.z * 0.16], new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir));
      var h = V(S.x + dir.x * 0.33, S.y + dir.y * 0.33, S.z + dir.z * 0.33);
      if (hat === 'サンタ') P.add(new T.TorusGeometry(0.055, 0.025, 3, 6), '#ffffff', [h.x - dir.x * 0.05, h.y - dir.y * 0.05, h.z - dir.z * 0.05], new T.Quaternion().setFromUnitVectors(V(0, 0, 1), dir));
      ball(0.062, skin, [h.x, h.y, h.z]);
      hands[sd > 0 ? 'l' : 'r'] = h;
    });

    // 頭と顔
    ball(HR, skin, [0, HY, 0], [1, 0.95, 0.96], 11, 8);
    [1, -1].forEach(function (sd) { ball(0.045, skin, [sd * HR * 0.97, HY - 0.02, -0.01], [0.6, 1, 1], 5, 3); });   // 耳
    function fz(x, dy) { return 0.96 * Math.sqrt(Math.max(0, HR * HR - x * x - (dy / 0.95) * (dy / 0.95))); }
    [1, -1].forEach(function (sd) {
      var ex = sd * 0.085, ey = -0.02;
      ball(0.033, '#2b2116', [ex, HY + ey, fz(ex, ey) - 0.004], [1, 1.35, 0.55], 5, 4);                // 目
      ball(0.011, '#ffffff', [ex + 0.01, HY + ey + 0.016, fz(ex, ey) + 0.012], null, 3, 2);           // 目の光
      var cx = sd * 0.15, cy = -0.09;
      ball(0.042, '#ff9c9c', [cx, HY + cy, fz(cx, cy) - 0.002], [1, 0.65, 0.45], 5, 3);               // ほっぺ
    });
    if (!L['ひげ']) ball(0.024, '#9c4038', [0, HY - 0.1, fz(0, -0.1) - 0.004], [1.5, 0.7, 0.5], 5, 3); // 口
    else {        // ひげ(口をかくす)
      ball(0.2, L['ひげ'], [0, HY - 0.22, 0.12], [1.05, 1.05, 0.75], 8, 5);
      [1, -1].forEach(function (sd) { ball(0.05, L['ひげ'], [sd * 0.05, HY - 0.085, fz(0.05, -0.085) + 0.005], [1.3, 0.75, 0.7], 5, 3); });
    }
    // 髪(帽子があるときは、前髪とうしろだけ)
    var HRh = HR + 0.013;
    if (style !== 'なし') {
      var hatOn = hat !== 'なし';
      if (!hatOn) P.add(new T.SphereGeometry(HRh, 11, 4, 0, Math.PI * 2, 0, 1.15), hair, [0, HY + 0.03, -0.02]);
      else P.add(new T.SphereGeometry(HRh, 6, 2, 0, Math.PI, 0.5, 0.65), hair, [0, HY + 0.03, -0.02]);
      P.add(new T.SphereGeometry(HRh - 0.004, 6, 4, Math.PI, Math.PI, hatOn ? 0.4 : 0.9, style === 'ながい' ? 1.55 : 1.15), hair, [0, HY - 0.005, -0.02]);
      if (style === 'ながい') ball(1, hair, [0, HY - 0.3, -0.13], [0.23, 0.3, 0.09], 6, 4);
      if (style === 'おだんご') ball(0.1, hair, [0, HY + 0.2, -0.15], null, 6, 4);
    }
    // 帽子
    var HB = HY + HR * 0.55;
    if (hat === 'サンタ' || hat === 'とんがり') {
      var santa = hat === 'サンタ', cr = santa ? 0.22 : 0.24, ch = santa ? 0.44 : 0.52, tilt = santa ? 0.5 : -0.35;
      P.add(new T.ConeGeometry(cr, ch, 8, 1, true), hatC, [-Math.sin(tilt) * ch / 2, HB + Math.cos(tilt) * ch / 2, -0.02], [0, 0, tilt]);
      P.add(new T.TorusGeometry(cr + 0.01, santa ? 0.055 : 0.035, 4, 10), santa ? '#ffffff' : hatC, [0, HB, -0.02], [Math.PI / 2, 0, 0]);
      ball(santa ? 0.075 : 0.05, santa ? '#ffffff' : '#ffd24a', [-Math.sin(tilt) * ch, HB + Math.cos(tilt) * ch, -0.02]);
    } else if (hat === 'ベレー') {
      ball(1, hatC, [0.03, HB + 0.07, -0.01], [0.28, 0.085, 0.28], 10, 4);
      cyl(0.012, 0.016, 0.05, hatC, [0.03, HB + 0.16, -0.01]);
    } else if (hat === '麦わら') {
      cyl(0.42, 0.42, 0.02, hatC, [0, HB, 0], null, 12);
      cyl(0.19, 0.22, 0.15, hatC, [0, HB + 0.08, 0], null, 10);
      cyl(0.222, 0.222, 0.04, '#b5523b', [0, HB + 0.03, 0], null, 10);
    } else if (hat === 'キャップ') {
      P.add(new T.SphereGeometry(HR + 0.02, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2), hatC, [0, HY + 0.05, 0]);
      cyl(0.17, 0.17, 0.02, hatC, [0, HY + 0.06, 0.2], [0.12, 0, 0], 8);
    } else if (hat === 'コック') {
      cyl(0.2, 0.2, 0.2, hatC, [0, HB + 0.07, 0], null, 10);
      ball(0.25, hatC, [0, HB + 0.22, 0], [1, 0.62, 1], 10, 5);
    } else if (hat === 'ニット') {
      P.add(new T.SphereGeometry(HR + 0.025, 10, 4, 0, Math.PI * 2, 0, 1.45), hatC, [0, HY + 0.05, 0]);   // 目にかからない深さ
      P.add(new T.TorusGeometry(HR + 0.012, 0.04, 4, 10), hatC, [0, HY + 0.085, 0], [Math.PI / 2, 0, 0]);
      ball(0.075, '#ffffff', [0, HY + HR + 0.1, 0]);
    }
    // マフラー
    if (L['マフラー']) {
      P.add(new T.TorusGeometry(0.13, 0.05, 4, 10), L['マフラー'], [0, 0.97, 0], [Math.PI / 2, 0, 0]);
      P.add(new T.BoxGeometry(0.075, 0.2, 0.035), L['マフラー'], [0.07, 0.83, (fat ? 0.24 : 0.19)], [0.15, 0, 0.08]);
    }

    // 持ち物
    addItem(T, P, item, itemC, hands.r, hands.l);
    var tris = P.p.length / 9;
    return { mesh: P.mesh(BODY_MAT), hands: hands, leftFree: !FRONT_BOTH[item] && item !== 'おぼん' && item !== 'パレット' && item !== 'サーフボード', top: HY + HR + (hat === 'サンタ' || hat === 'とんがり' ? 0.5 : (hat !== 'なし' ? 0.22 : 0.05)), tris: tris };
  }

  // 持ち物(前の見た目と 第2版の 両方が使う)。R・Lh = 右手・左手の位置
  function addItem(T, P, item, itemC, R, Lh) {
    function V(x, y, z) { return new T.Vector3(x, y, z); }
    function ball(r, col, pos, scl, w, h) { P.add(new T.SphereGeometry(r, w || 6, h || 4), col, pos, null, scl); }
    function cyl(rt, rb, h, col, pos, rot, seg) { P.add(new T.CylinderGeometry(rt, rb, h, seg || 8), col, pos, rot); }
    function stick(a, b, r, col, seg) {
      var dir = new T.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
      P.add(new T.CylinderGeometry(r, r, len, seg || 5), col, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir));
    }
    var mid = V((R.x + Lh.x) / 2, (R.y + Lh.y) / 2, (R.z + Lh.z) / 2 + 0.04);
    var wood = '#6e5a46';
    if (item === '旗') {
      stick(V(R.x, R.y - 0.3, R.z), V(R.x, R.y + 1.0, R.z), 0.014, wood);
      P.add(new T.BoxGeometry(0.36, 0.24, 0.015), itemC, [R.x - 0.19, R.y + 0.86, R.z]);
      ball(0.03, '#e3c27a', [R.x, R.y + 1.02, R.z]);
    } else if (item === 'カメラ') {
      P.add(new T.BoxGeometry(0.22, 0.14, 0.1), itemC, [mid.x, mid.y + 0.04, mid.z]);
      cyl(0.045, 0.05, 0.08, '#8a8f99', [mid.x, mid.y + 0.04, mid.z + 0.08], [Math.PI / 2, 0, 0], 8);
      P.add(new T.BoxGeometry(0.06, 0.03, 0.05), '#c0c4cc', [mid.x - 0.06, mid.y + 0.125, mid.z]);
    } else if (item === '本') {
      P.add(new T.BoxGeometry(0.24, 0.3, 0.05), itemC, [mid.x, mid.y + 0.06, mid.z], [-0.45, 0, 0]);   // 表紙
      P.add(new T.BoxGeometry(0.236, 0.29, 0.038), '#f4efe6', [mid.x + 0.008, mid.y + 0.06, mid.z], [-0.45, 0, 0]);   // 紙(横からだけ見える)
    } else if (item === 'おみくじ箱') {
      cyl(0.1, 0.1, 0.3, itemC, [mid.x, mid.y + 0.06, mid.z], [-0.35, 0, 0], 6);
      cyl(0.102, 0.102, 0.03, '#c8302c', [mid.x, mid.y + 0.12, mid.z - 0.02], [-0.35, 0, 0], 6);
    } else if (item === '袋') {
      ball(0.3, itemC, [0.3, 0.6, -0.24], [1, 1.15, 0.9], 8, 5);
      cyl(0.06, 0.09, 0.1, '#e3c27a', [0.3, 0.97, -0.24], null, 8);
    } else if (item === 'サーフボード') {
      ball(1, itemC, [Lh.x + 0.14, 0.95, 0.0], [0.24, 0.95, 0.045], 10, 6);
      P.add(new T.BoxGeometry(0.035, 1.6, 0.095), '#3a9fa0', [Lh.x + 0.14, 0.95, 0.0]);
    } else if (item === 'つりざお') {
      var tipR = V(R.x - 0.1, R.y + 1.25, R.z + 1.15);
      stick(V(R.x + 0.03, R.y - 0.15, R.z - 0.12), tipR, 0.013, itemC);
      stick(tipR, V(tipR.x, 0.35, tipR.z + 0.1), 0.004, '#f4efe6', 3);
      ball(0.035, '#d0413a', [tipR.x, 0.35, tipR.z + 0.1]);
    } else if (item === '風船') {
      [[0, 1.0, 0, itemC], [-0.22, 0.88, 0.05, '#ffd24a'], [0.18, 0.85, -0.05, '#5aa0ff']].forEach(function (b) {
        var top2 = V(R.x + b[0], R.y + b[1], R.z + b[2]);
        stick(V(R.x, R.y, R.z), top2, 0.004, '#f4efe6', 3);
        ball(0.16, b[3], [top2.x, top2.y + 0.17, top2.z], [1, 1.15, 1], 8, 5);
      });
    } else if (item === 'パレット') {
      cyl(0.15, 0.15, 0.015, itemC, [Lh.x, Lh.y + 0.03, Lh.z], [-0.9, 0, 0], 12);
      [['#d0413a', 0.06, 0.02], ['#2f5fa8', -0.04, 0.06], ['#ffd24a', 0.0, -0.06]].forEach(function (c) { ball(0.025, c[0], [Lh.x + c[1], Lh.y + 0.035 + c[2] * 0.6, Lh.z + 0.02 + c[2] * 0.7], null, 5, 4); });
      stick(V(R.x, R.y - 0.08, R.z - 0.05), V(R.x - 0.02, R.y + 0.18, R.z + 0.08), 0.01, wood);
    } else if (item === 'おぼん') {
      cyl(0.17, 0.17, 0.018, itemC, [Lh.x - 0.04, Lh.y + 0.03, Lh.z], null, 12);
      cyl(0.04, 0.035, 0.07, '#ffffff', [Lh.x - 0.06, Lh.y + 0.075, Lh.z + 0.02], null, 8);
      cyl(0.04, 0.035, 0.07, '#f4efe6', [Lh.x + 0.05, Lh.y + 0.075, Lh.z - 0.03], null, 8);
    } else if (item === 'パンかご') {
      cyl(0.17, 0.13, 0.13, itemC, [mid.x, mid.y + 0.04, mid.z + 0.03], null, 10);
      [[-0.05, 0.3], [0.05, -0.4]].forEach(function (b) { P.add(new T.CapsuleGeometry(0.04, 0.14, 2, 6), '#d79a52', [mid.x + b[0], mid.y + 0.14, mid.z + 0.03], [0, 0, Math.PI / 2 + b[1]]); });
    } else if (item === '望遠鏡') {
      var base = V(0.5, 0, 0.15), head2 = V(0.5, 1.05, 0.15);
      [0, 2.1, 4.2].forEach(function (a) { stick(V(base.x + Math.cos(a) * 0.22, 0.02, base.z + Math.sin(a) * 0.22), head2, 0.012, '#3d4552'); });
      cyl(0.05, 0.065, 0.62, itemC, [0.5, 1.18, 0.18], [0.9, 0, 0], 10);
    } else if (item === 'マイク') {
      cyl(0.018, 0.022, 0.15, '#2b2a2e', [R.x, R.y + 0.05, R.z], [0.4, 0, 0], 6);
      ball(0.04, '#8a8f99', [R.x, R.y + 0.13, R.z + 0.03]);
    } else if (item === '栗の袋') {
      P.add(new T.ConeGeometry(0.09, 0.2, 8), itemC, [mid.x, mid.y + 0.02, mid.z], [Math.PI, 0, 0]);
      [[-0.03, 0.01], [0.03, -0.01], [0, 0.03]].forEach(function (b) { ball(0.03, '#6b3a1e', [mid.x + b[0], mid.y + 0.13, mid.z + b[1]], null, 5, 4); });
    } else if (item === '毛糸') {
      ball(0.09, itemC, [mid.x, mid.y + 0.04, mid.z], null, 8, 6);
      stick(V(mid.x - 0.12, mid.y + 0.02, mid.z), V(mid.x + 0.1, mid.y + 0.14, mid.z + 0.05), 0.006, '#c0c4cc', 3);
      stick(V(mid.x - 0.1, mid.y + 0.14, mid.z + 0.05), V(mid.x + 0.12, mid.y + 0.02, mid.z), 0.006, '#c0c4cc', 3);
    }
  }

  // ランタン(夕方と夜だけ。左手に持つ。手がふさがっている人は、足もとの台に置く)
  function buildLantern(T, onStand) {
    var P = new Parts(T), g = new T.Group();
    var y0 = onStand ? 0.98 : -0.15;
    P.add(new T.CylinderGeometry(0.05, 0.065, 0.03, 6), '#3a2a1a', [0, y0 + 0.09, 0]);
    P.add(new T.CylinderGeometry(0.055, 0.055, 0.14, 6), '#ffd28a', [0, y0, 0]);
    P.add(new T.CylinderGeometry(0.065, 0.05, 0.025, 6), '#3a2a1a', [0, y0 - 0.08, 0]);
    P.add(new T.TorusGeometry(0.04, 0.008, 3, 8), '#3a2a1a', [0, y0 + 0.13, 0]);
    if (onStand) { P.add(new T.CylinderGeometry(0.018, 0.022, 0.9, 5), '#3a2a1a', [0, 0.45, 0]); P.add(new T.CylinderGeometry(0.12, 0.14, 0.04, 8), '#3a2a1a', [0, 0.02, 0]); }
    var m = P.mesh(LANT_MAT); g.add(m);
    var halo = new T.Sprite(new T.SpriteMaterial({ map: HALO_TEX, color: 0xffb35a, transparent: true, blending: T.AdditiveBlending, depthWrite: false, opacity: 0 }));
    halo.position.set(0, y0, 0); halo.scale.set(0.6, 0.6, 1);   // 大きいと体が白く飛ぶので、小さめ halo.renderOrder = 4; g.add(halo);
    return { g: g, halo: halo };
  }

  // =====================================================================
  // 町の人 第2版(2026-12-20 ノブさん「町の人のアバターが古っぽい。新しいアバター(avatar2.js)の仕組みを取り入れて、
  //   軽めのまま なるべく作り込んで、町の人全体を 新しい見た目に」)
  //   ・体・髪・服・頭の物・顔の絵は avatar2.js の 軽い形(lod)。hito.json の「見た目」(前の書き方)を 自動で 第2版に 読みかえる。
  //     もっと細かく決めたい人は「見た目2」に avatar2 の書き方(body・hair・top…)で 書くと、そこだけ 上書き。
  //   ・持ち物・ひげ・麦わら/コック/とんがり帽子・エプロン・ふとめ は ここで足す(avatar2 には ないもの)。
  //   ・軽くするため: 1人ぶん(体+顔)を 1つの形・1回の描画のまま(前と同じ回数)。重なった点は まとめて 番号で指す(weld)。
  //     顔の絵は 全員ぶんを 1枚の絵(ATL)に並べ、頭そのものに 前から写す。体は その絵の まっ白な所を指す → 塗り(材質)は 全員で 1つ。
  //     絵の まわりは その人の肌の色で塗ってあるので、すき通しの塗りも 顔の板も いらない(つなぎ目が出ない)。
  //   ・前の見た目に戻す: アドレスに ?hito2=0
  var HITO2 = !/[?&]hito2=0/.test(location.search);
  var A2 = null, ATL = null, ATL_TX = null, ATL_KEY = {}, ATL_N = 1;
  var ACOL = 8, AROW = 6, CELL = 96;                        // 顔の絵の並び(768x576・47人分。0番目 = 左上は まっ白)
  //   1024 より小さくしてある: 島の「記憶を へらす」係は かるいモードで 1024 以上の絵を 縮めた写しに 差しかえるため(あとから描き足せなくなる)
  var WU = 0.5 / ACOL, WV = 1 - 0.5 / AROW;                // まっ白な所(左上のます)の まん中の uv
  function hashS(s) { var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function rgbOf(hex) { var c = parseInt(String(hex || '#888888').slice(1), 16); return [c >> 16, (c >> 8) & 255, c & 255]; }
  function nearest(list, hex) { var a = rgbOf(hex), bi = 0, bd = 1e9; list.forEach(function (h, i) { var b = rgbOf(h), d = (a[0] - b[0]) * (a[0] - b[0]) * 0.3 + (a[1] - b[1]) * (a[1] - b[1]) * 0.59 + (a[2] - b[2]) * (a[2] - b[2]) * 0.11; if (d < bd) { bd = d; bi = i; } }); return bi; }
  function lum(hex) { var a = rgbOf(hex); return (a[0] * 0.3 + a[1] * 0.59 + a[2] * 0.11) / 255; }
  function dk(c) { c.r = Math.pow(c.r, 1.3) * 0.84; c.g = Math.pow(c.g, 1.3) * 0.84; c.b = Math.pow(c.b, 1.3) * 0.84; return c; }   // 前と同じ「少し深い色」(島の明かりが強いので)
  var OWN_HAT = { '麦わら': 1, 'コック': 1, 'とんがり': 1 };   // avatar2 にない帽子(ここで足す)
  var A2_HAT = { 'ニット': 1, 'ベレー': 1, 'キャップ': 1, 'サンタ': 1 };

  // 前の「見た目」→ 第2版の 見た目(L)。h: その人ごとの 決まった数(同じ人は いつも同じ見た目)
  function toL2(d) {
    var O = d['見た目'] || {}, h = hashS(String(d.id || JSON.stringify(O)));
    var type = O['体'] || 'ふつう', style = O['髪型'] || 'みじかい', hat = O['帽子'] || 'なし', item = O['持ち物'] || 'なし';
    var kid = type === 'こども', beard = O['ひげ'] || null, gray = lum(O['髪'] || '#333') > 0.48 && !kid && style !== 'ながい';
    var fem = !beard && (type === 'ドレス' || type === 'はかま' || style === 'ながい' || style === 'おだんご');
    var L = { body: kid ? 'ちび' : (fem ? 'ふつう' : 'おとこ') };
    L.skin = nearest(A2.SKINS, O['肌'] || '#f1c9a5');
    L.hairC = nearest(A2.HAIR_C, O['髪'] || '#3a2a1a');
    if (style === 'ながい') L.hair = ['ロング', 'ポニー', 'ロング'][h % 3];
    else if (style === 'おだんご') L.hair = 'おだんご';
    else if (fem || (kid && h % 3 === 0)) L.hair = ['ボブ', 'ショート'][h % 2];
    else if (kid) L.hair = 'ショート';
    else L.hair = gray || beard ? 'さっぱり' : ['さっぱり', 'ショート', 'ツンツン', 'ショート'][h % 4];
    if (OWN_HAT[hat] && L.hair === 'ツンツン') L.hair = 'ショート';
    L.kao = L.body === 'おとこ' || gray ? 'きりっ' : 'かわいい';
    L.face = gray || beard ? 'ほほえみ' : ['えがお', 'にこっ', 'ほほえみ', 'えがお'][(h >>> 3) % 4];
    L.eye = [0, 0, 5, 1, 2, 4, 3, 6][(h >>> 6) % 8];
    L.top = hat === 'サンタ' ? 'コート' : (['コート', 'セーター', 'ダウン', 'パーカー', 'コート', 'セーター'][(h >>> 9) % 6]);
    L.topC = O['服'] || '#2f5fa8';
    L.top2 = O['マフラー'] || (lum(L.topC) < 0.45 ? '#f2ede2' : '#5a4a3e');
    if (hat === 'サンタ') L.top2 = '#fff7f0';
    L.bot = type === 'ドレス' || type === 'はかま' ? 'スカート' : (kid ? (fem ? 'スカート' : 'ショート') : 'ズボン');
    L.botC = O['下'] || '#3a3f4c';
    L.leg = L.bot === 'ズボン' ? L.botC : (kid ? '#f2efe8' : '#4a3a3a');
    L.shoe = O['くつ'] || '#2b2a2e';
    L.hat = A2_HAT[hat] ? hat : 'なし';
    L.hatC = O['帽子の色'] || '#b5523b';
    L.item = O['マフラー'] ? 'マフラー' : 'なし';
    L.itemC = O['マフラー'] || '#e3c27a';
    L.ahoge = kid && !!(h & 1) && hat === 'なし';
    var X = { L: L, hairHex: O['髪'] || null, fat: type === 'ふとめ', beard: beard, hat: OWN_HAT[hat] ? hat : null, hatC: O['帽子の色'] || '#e3c27a', item: item, itemC: O['持ち物の色'] || '#e3c27a', apron: null, h: h,
      sc: kid ? 1 : (O['大きさ'] || 1) };   // こどもは 体そのものが 小さい(ちび)ので、前の「大きさ」で もっと小さくしない
    var V2 = d['見た目2'];
    if (V2) Object.keys(V2).forEach(function (k) {
      if (k === 'エプロン') X.apron = V2[k]; else if (k === 'ふとめ') X.fat = !!V2[k]; else if (k === '大きさ') X.sc = V2[k]; else if (k === '髪の色') X.hairHex = V2[k]; else L[k] = V2[k];
      if (k === 'hairC') X.hairHex = null;
    });
    return X;
  }

  // 持ち物ごとの 腕の形(avatar2 の ポーズ: [肩の前後, 肩の開き, ひじの曲げ]。0 = 左手・1 = 右手)
  var ARM_REST = [[0.12, 0.05, 0.35], [0.1, 0.08, 0.5]];
  function armsFor(X, lantern) {
    var it = X.item, a = [ARM_REST[0].slice(), ARM_REST[1].slice()];
    if (FRONT_BOTH[it]) { a[0] = [0.35, -0.15, 1.2]; a[1] = [0.35, -0.15, 1.2]; }
    else if (it === 'おぼん' || it === 'パレット') a[0] = [0.3, 0.1, 1.3];
    else if (it === 'サーフボード') a[0] = [0.05, 0.12, 0.15];
    if (it === '旗') a[1] = [0.45, 0.3, 1.1];
    else if (it === '風船') a[1] = [0.3, 0.35, 0.8];
    else if (it === 'つりざお') a[1] = [0.35, 0, 1.0];
    else if (it === 'マイク') a[1] = [0.6, -0.3, 2.2];
    else if (it === 'パレット') a[1] = [0.35, -0.1, 1.0];
    if (lantern && a[0][2] < 0.5) a[0] = [0.2, 0.2, 0.35];
    return a;
  }

  // 顔の絵を 1枚の絵(ATL)に 置く。同じ顔は 使い回す。まわりは その人の肌の色(少し深くした色)で塗る
  function faceCell(L, bgStyle) {
    var key = [L.skin, L.eye, L.face, L.kao, L.item === 'メガネ' ? L.itemC : ''].join('/');
    if (ATL_KEY[key] !== undefined) return ATL_KEY[key];
    if (ATL_N >= ACOL * AROW) return 1;                    // 絵が いっぱい → 1番目の顔を 使う
    var n = ATL_N++, col = n % ACOL, row = Math.floor(n / ACOL);
    var cv = ATL_TX && ATL_TX.image && ATL_TX.image.getContext ? ATL_TX.image : ATL, k = cv.width / (ACOL * CELL), cx = cv.getContext('2d');   // 絵が 差しかえられていても その絵に描く
    cx.fillStyle = bgStyle; cx.fillRect(col * CELL * k, row * CELL * k, CELL * k, CELL * k);
    cx.drawImage(A2.face(L), col * CELL * k, row * CELL * k, CELL * k, CELL * k);
    ATL_KEY[key] = n; if (ATL_TX) ATL_TX.needsUpdate = true;
    return n;
  }
  function makeAtlas(T) {
    ATL = document.createElement('canvas'); ATL.width = ACOL * CELL; ATL.height = AROW * CELL;
    var cx = ATL.getContext('2d'); cx.fillStyle = '#ffffff'; cx.fillRect(0, 0, CELL, CELL);   // 0番 = まっ白(体は ここを指す)
    ATL_N = 1;   // 顔は 1 から(左上から右へ)
    ATL_TX = new T.CanvasTexture(ATL); ATL_TX.colorSpace = T.SRGBColorSpace; ATL_TX.anisotropy = 2;
    ATL_TX.userData.moyou = false;   // 模様係に あずけない(あとから 顔を描き足すので。moyou.js の決まり)
  }

  function buildModel2(T, d, lantern) {
    var X = toL2(d), L = X.L, B = A2.build(T, L, { lod: true }), J = B.joints, D = B.D, s = D.s, HY = D.HY, HR = D.HR, HIP = D.HIP, NK = D.NECK;
    var arm = armsFor(X, lantern), tilt = ((X.h >>> 12) % 5 - 2) * 0.05, lean = FRONT_BOTH[X.item] || X.item === 'マイク' ? 0 : [1, -1, 0][(X.h >>> 15) % 3];
    A2.POSES.__hito = { lean: lean, tilt: tilt, arm: arm };
    var g; try { g = A2.pose(T, B, '__hito'); } finally { delete A2.POSES.__hito; }
    B.geo.dispose();
    var pa = g.attributes.position.array, na = g.attributes.normal.array, ca = g.attributes.color.array, ka = g.attributes.aP.array, ma = g.attributes.aM.array, nv = ka.length, i;
    var hairCol = X.hairHex ? new T.Color(X.hairHex) : null;   // 髪は 前の見た目の 色のまま(白髪・ピンクなど。avatar2 の 9色に 丸めない)
    // ふとめ: 胴を 横と前に ふくらませ、腕と足を 少し外へ
    var fx = function () { return 1; };
    if (X.fat) {
      var sm = function (a, b, x) { var t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      fx = function (y) { return sm(HIP * 0.45, HIP, y) * (1 - sm(NK - 0.14 * s, NK, y)); };
      for (i = 0; i < nv; i++) {
        var k = ka[i], y = pa[i * 3 + 1];
        if (k === 0) { var w = fx(y); pa[i * 3] *= 1 + 0.3 * w; pa[i * 3 + 2] *= 1 + 0.38 * w; }
        else if (k >= 3 && k <= 6) pa[i * 3] += (k === 3 || k === 5 ? 1 : -1) * 0.045 * s;
        else if (k === 1 || k === 2) pa[i * 3] += (k === 1 ? 1 : -1) * 0.02 * s;
      }
    }
    // 手の位置(avatar2 の pose と 同じ計算で、手首の少し下)
    var hands = {}, V = function (x, y, z) { return new T.Vector3(x, y, z); };
    [1, -1].forEach(function (sd) {
      var ai = sd > 0 ? 0 : 1, a = arm[ai], S = V(sd * J.S[0], J.S[1], 0);
      var qU = new T.Quaternion().setFromEuler(new T.Euler(-a[0], 0, sd * a[1], 'YXZ'));
      var E = V(sd * J.EO[0], J.EO[1], J.EO[2]).applyQuaternion(qU).add(S);
      var qL = new T.Quaternion().setFromAxisAngle(V(1, 0, 0).applyQuaternion(qU), -a[2]);
      var W0 = V(sd * (J.S[0] + J.HAND[0]), S.y + J.HAND[1], J.HAND[2]);   // avatar2 の 手の玉の まん中
      var hnd = W0.sub(S).applyQuaternion(qU).add(S).sub(E).applyQuaternion(qL).add(E);
      if (hnd.y > HIP * 0.85) hnd.x += lean * 0.012;
      if (X.fat) hnd.x += sd * 0.045 * s;
      hands[sd > 0 ? 'l' : 'r'] = hnd;
    });
    // 足すもの(ひげ・帽子・エプロン・持ち物)。色は 前と同じ「少し深い色」
    var P = new Parts(T), HRr = HR * 1.07, top = B.top;
    function ball(r, col, pos, scl, w, hh) { P.add(new T.SphereGeometry(r, w || 7, hh || 5), col, pos, null, scl); }
    if (X.beard) {
      var big = X.L.hat === 'サンタ';
      ball(HR * (big ? 0.78 : 0.58), X.beard, [0, HY - HR * (big ? 0.72 : 0.62), HR * (big ? 0.42 : 0.4)], big ? [1.2, 1.2, 0.8] : [1.15, 1.0, 0.75], 8, 6);
      [1, -1].forEach(function (sd) { ball(HR * 0.2, X.beard, [sd * HR * 0.17, HY - HR * 0.47, HR * 0.86], [1.3, 0.5, 0.7], 6, 4); });
    }
    if (X.hat === '麦わら') {
      P.add(new T.CylinderGeometry(HR * 2.3, HR * 2.3, HR * 0.05, 14), X.hatC, [0, HY + HR * 0.58, -HR * 0.03], [-0.06, 0, 0]);
      P.add(new T.CylinderGeometry(HRr * 1.02, HRr * 1.1, HR * 0.78, 12, 1, false), X.hatC, [0, HY + HR * 0.96, -HR * 0.05], [-0.06, 0, 0]);
      P.add(new T.CylinderGeometry(HRr * 1.105, HRr * 1.12, HR * 0.2, 12, 1, true), '#b5523b', [0, HY + HR * 0.7, -HR * 0.04], [-0.06, 0, 0]);
      top = HY + HR * 1.45;
    } else if (X.hat === 'コック') {
      P.add(new T.CylinderGeometry(HRr * 1.0, HRr * 1.04, HR * 0.95, 12, 1, true), X.hatC, [0, HY + HR * 1.02, -HR * 0.04]);
      ball(HR * 1.22, X.hatC, [0, HY + HR * 1.62, -HR * 0.04], [1, 0.6, 1], 10, 5);
      top = HY + HR * 2.4;
    } else if (X.hat === 'とんがり') {
      P.add(new T.ConeGeometry(HRr * 1.1, HR * 2.6, 10, 1, true), X.hatC, [HR * 0.45, HY + HR * 1.75, -HR * 0.04], [0, 0, -0.35]);
      P.add(new T.TorusGeometry(HRr * 1.08, HR * 0.13, 5, 14), X.hatC, [0, HY + HR * 0.55, -HR * 0.03], [Math.PI / 2 - 0.12, 0, 0]);
      ball(HR * 0.2, '#ffd24a', [HR * 0.9, HY + HR * 2.95, -HR * 0.04]);
      top = HY + HR * 3.2;
    }
    if (X.L.hat === 'サンタ' && X.fat) {   // サンタの服: 黒いベルトと 金の留め金
      var rB = 0.19 * s, wB = fx(HIP + 0.03);
      P.add(new T.CylinderGeometry(rB, rB, 0.05 * s, 16, 1, true), '#2b2a2e', [0, HIP + 0.03, 0], null, [1 + 0.3 * wB, 1, (1 + 0.38 * wB) * 0.89]);
      P.add(new T.BoxGeometry(0.07 * s, 0.06 * s, 0.02), '#e3c27a', [0, HIP + 0.03, rB * (1 + 0.38 * wB) * 0.89 + 0.012]);
    }
    if (X.apron) {
      // 服の丸みに そう 前かけ(板だと すそから はみ出す)。上 = 服の上・下 = スカートの すその 少し上
      var skirt = L.bot === 'スカート', fw = X.fat ? [1.3, 1, 1.24] : [1, 1, 0.9], aT = HIP + 0.075 * s, aM = HIP - 0.02 * s, aB = HIP - (skirt ? 0.105 : 0.15) * s;
      var r1 = 0.184 * s, r2 = 0.196 * s, r3 = (skirt ? 0.236 : 0.196) * s;
      P.add(new T.CylinderGeometry(r1, r2, aT - aM, 6, 1, true, -0.62, 1.24), X.apron, [0, (aT + aM) / 2, 0], null, fw);
      P.add(new T.CylinderGeometry(r2, r3, aM - aB, 6, 1, true, -0.62, 1.24), X.apron, [0, (aM + aB) / 2, 0], null, fw);
      P.add(new T.CylinderGeometry(r1 + 0.003, r1 + 0.004, 0.026 * s, 14, 1, true), X.apron, [0, aT, 0], null, fw);
    }
    addItem(T, P, X.item, X.itemC, hands.r, hands.l);
    // 顔: 頭そのものに 顔の絵を写す(前から まっすぐ 写す。avatar2 の 顔の板と 同じ写し方)。
    //   頭(と耳)の点は 色を白にして、色は 絵から取る(絵の まわりは その人の肌の色)。うしろ側の点は 絵の ふち(肌の色だけの所)を指す。
    //   別の板を 貼らないので、つなぎ目・影の差が 出ない(2026-12-20 板だと 顔の四角が 見えた)。
    var sk = dk(new T.Color(A2.SKINS[L.skin] || A2.SKINS[0])), cell = faceCell(L, sk.getStyle());
    var cu = cell % ACOL, cr = Math.floor(cell / ACOL), FW = HR * 1.62, FY = HY - HR * 0.1, ct = Math.cos(-tilt), st2 = Math.sin(-tilt), NKy = J.NECK;
    var HU = new Float32Array(nv * 2), isHead = new Uint8Array(nv);
    for (i = 0; i < nv; i++) {
      HU[i * 2] = WU; HU[i * 2 + 1] = WV;
      if (ka[i] !== 7 || ma[i] !== 2) continue;                  // 頭と耳(はだの塗り)だけ
      var hx = pa[i * 3] - lean * 0.012, hy = pa[i * 3 + 1] - NKy, hz = pa[i * 3 + 2];
      var lx = hx * ct - hy * st2, ly = hx * st2 + hy * ct + NKy;  // 首のかしげを もどして 頭の向きで 見る
      var u = (lx + FW / 2) / FW, w = (ly - FY + FW / 2) / FW;
      if (hz < HR * 0.05) {                                       // うしろ側: まん中から 外へ 押し出して ふち(肌の色)に
        var du = u - 0.5, dw = w - 0.5, m = Math.max(Math.abs(du), Math.abs(dw)); if (m < 1e-4) { du = 0; dw = -1; m = 1; }
        u = 0.5 + du / m * 0.5; w = 0.5 + dw / m * 0.5;
      }
      u = Math.max(0.03, Math.min(0.97, u)); w = Math.max(0.03, Math.min(0.97, w));
      HU[i * 2] = (cu + u) / ACOL; HU[i * 2 + 1] = 1 - (cr + 1) / AROW + w / AROW; isHead[i] = 1;
    }
    // ひとつの形に まとめる(体 + 足したもの)。体は 絵の まっ白な所を指す
    var na2 = P.p.length / 3, tot = nv + na2;
    var PP = new Float32Array(tot * 3), NN = new Float32Array(tot * 3), CC = new Float32Array(tot * 3), UU = new Float32Array(tot * 2), c = new T.Color();
    PP.set(pa, 0); NN.set(na, 0);
    for (i = 0; i < nv; i++) {
      if (isHead[i]) { CC[i * 3] = CC[i * 3 + 1] = CC[i * 3 + 2] = 1; continue; }
      if (hairCol && ma[i] === 1) c.copy(hairCol); else c.setRGB(ca[i * 3], ca[i * 3 + 1], ca[i * 3 + 2]); dk(c); CC[i * 3] = c.r; CC[i * 3 + 1] = c.g; CC[i * 3 + 2] = c.b;
    }
    PP.set(P.p, nv * 3); NN.set(P.n, nv * 3); CC.set(P.c, nv * 3);
    UU.set(HU, 0); for (i = nv; i < tot; i++) { UU[i * 2] = WU; UU[i * 2 + 1] = WV; }
    g.dispose();
    var geo = weld(T, PP, NN, CC, UU, tot);
    geo.computeBoundingSphere();
    return { mesh: new T.Mesh(geo, BODY_MAT), hands: hands, leftFree: !FRONT_BOTH[X.item] && X.item !== 'おぼん' && X.item !== 'パレット' && X.item !== 'サーフボード',
      top: top, tris: tot / 3, verts: geo.attributes.position.count, sc: X.sc, v2: true };
  }
  // 同じ点(位置・向き・色・uv が同じ)を 1つにまとめて、番号で指す形にする(点のデータが 約3分の1・描く側の計算も へる)
  function weld(T, PP, NN, CC, UU, tot) {
    // 速さのため: 点ごとに 11この整数(丸めた 位置・向き・色・uv)を作り、数の表(開番地法)で 同じ点を さがす(文字の札は 使わない)
    var K = 11, q = new Int32Array(tot * K), i, k, R = Math.round;
    for (i = 0; i < tot; i++) {
      var a = i * 3, b = i * 2, o = i * K;
      q[o] = R(PP[a] * 4000); q[o + 1] = R(PP[a + 1] * 4000); q[o + 2] = R(PP[a + 2] * 4000);
      q[o + 3] = R(NN[a] * 300); q[o + 4] = R(NN[a + 1] * 300); q[o + 5] = R(NN[a + 2] * 300);
      q[o + 6] = R(CC[a] * 500); q[o + 7] = R(CC[a + 1] * 500); q[o + 8] = R(CC[a + 2] * 500);
      q[o + 9] = R(UU[b] * 4000); q[o + 10] = R(UU[b + 1] * 4000);
    }
    var size = 1; while (size < tot * 2) size *= 2;
    var tab = new Int32Array(size), first = new Int32Array(tot), idx = tot > 65535 ? new Uint32Array(tot) : new Uint16Array(tot), n = 0, mask = size - 1;
    for (i = 0; i < size; i++) tab[i] = -1;
    for (i = 0; i < tot; i++) {
      var o2 = i * K, h = 2166136261;
      for (k = 0; k < K; k++) h = Math.imul(h ^ q[o2 + k], 16777619);
      h = (h ^ (h >>> 15)) & mask;
      for (;;) {
        var u = tab[h];
        if (u < 0) { tab[h] = n; first[n] = i; idx[i] = n++; break; }
        var p2 = first[u] * K, same = true;
        for (k = 0; k < K; k++) if (q[p2 + k] !== q[o2 + k]) { same = false; break; }
        if (same) { idx[i] = u; break; }
        h = (h + 1) & mask;
      }
    }
    var P2 = new Float32Array(n * 3), N2 = new Float32Array(n * 3), C2 = new Float32Array(n * 3), U2 = new Float32Array(n * 2);
    for (var j = 0; j < n; j++) {
      var f = first[j], f3 = f * 3, f2 = f * 2;
      P2[j * 3] = PP[f3]; P2[j * 3 + 1] = PP[f3 + 1]; P2[j * 3 + 2] = PP[f3 + 2]; N2[j * 3] = NN[f3]; N2[j * 3 + 1] = NN[f3 + 1]; N2[j * 3 + 2] = NN[f3 + 2];
      C2[j * 3] = CC[f3]; C2[j * 3 + 1] = CC[f3 + 1]; C2[j * 3 + 2] = CC[f3 + 2]; U2[j * 2] = UU[f2]; U2[j * 2 + 1] = UU[f2 + 1];
    }
    var geo = new T.BufferGeometry();
    geo.setAttribute('position', new T.BufferAttribute(P2, 3)); geo.setAttribute('normal', new T.BufferAttribute(N2, 3));
    geo.setAttribute('color', new T.BufferAttribute(C2, 3)); geo.setAttribute('uv', new T.BufferAttribute(U2, 2));
    geo.setIndex(new T.BufferAttribute(n > 65535 || !(idx instanceof Uint16Array) ? (idx instanceof Uint32Array ? idx : new Uint32Array(idx)) : idx, 1));
    return geo;
  }
  // 前の見た目の形にも uv を足す(第2版の 塗りは 絵を使うので。まっ白な所を指す)
  function addWhiteUV(T, mesh) { var n = mesh.geometry.attributes.position.count, u = new Float32Array(n * 2); for (var i = 0; i < n; i++) { u[i * 2] = WU; u[i * 2 + 1] = WV; } mesh.geometry.setAttribute('uv', new T.BufferAttribute(u, 2)); }
  function buildAny(T, d, lantern) {
    if (A2) { try { return buildModel2(T, d, lantern); } catch (e) { console.error('hito: 第2版の形を作れなかった(前の形にする)', d && d.id, e); } }
    var md = buildModel(T, d); if (A2) addWhiteUV(T, md.mesh); return md;
  }

  // 頭の上の名前の札
  function buildLabel(T, d) {
    var tex = H.canvasTex(320, 120, function (c, w, h) {
      c.clearRect(0, 0, w, h);
      var bw = w - 8, bh = h - 26, r = 22;
      c.beginPath(); c.moveTo(4 + r, 4); c.lineTo(4 + bw - r, 4); c.quadraticCurveTo(4 + bw, 4, 4 + bw, 4 + r); c.lineTo(4 + bw, 4 + bh - r); c.quadraticCurveTo(4 + bw, 4 + bh, 4 + bw - r, 4 + bh);
      c.lineTo(w / 2 + 12, 4 + bh); c.lineTo(w / 2, h - 4); c.lineTo(w / 2 - 12, 4 + bh); c.lineTo(4 + r, 4 + bh); c.quadraticCurveTo(4, 4 + bh, 4, 4 + bh - r); c.lineTo(4, 4 + r); c.quadraticCurveTo(4, 4, 4 + r, 4); c.closePath();
      c.fillStyle = 'rgba(11,16,36,0.84)'; c.fill(); c.lineWidth = 4; c.strokeStyle = '#e3c27a'; c.stroke();
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillStyle = '#e3c27a'; c.font = '600 22px "Hiragino Sans","Hiragino Kaku Gothic ProN","Yu Gothic",sans-serif';
      c.fillText('💬 ' + (d['肩書き'] || ''), w / 2, 32);
      c.fillStyle = '#fffaf0'; c.font = '700 34px "Hiragino Mincho ProN","Yu Mincho",serif';
      c.fillText(d['名前'], w / 2, 70);
    });
    var sp = new T.Sprite(new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0 }));
    sp.scale.set(LABEL_W, LABEL_W * 120 / 320, 1); sp.renderOrder = 6; sp.visible = false;
    return sp;
  }

  // ---------- 置く ----------
  function placeOf(d) {
    var W = H.W, x, y, face = null, s = null;
    if (d['位置']) { x = d['位置'][0]; y = d['位置'][1]; }
    else {
      (W.spots || []).forEach(function (t) { if (t.key === d['場所']) s = t; });
      if (!s) { console.warn('hito: 行き先が見つからない', d['場所'], d['名前']); return null; }
      var z = d['ずらし'] || [5, 0], a = s.yaw;           // s.yaw: 北から東まわりの向き(行き先に着いたときに見る方)
      var fx = Math.sin(a), fy = Math.cos(a), rx = Math.cos(a), ry = -Math.sin(a);
      x = s.x + fx * z[0] + rx * z[1]; y = s.y + fy * z[0] + ry * z[1];
      // 島を作り直すと 家の位置が少し変わる。立つ所が家の中になっていたら、近くの あいている所へ ずらす(2026-11-30)
      if (H.canWalk) {
        var free = function (px, py) { if (!H.canWalk(px, py)) return false; for (var k = 0; k < 4; k++) if (!H.canWalk(px + 1.6 * Math.cos(k * Math.PI / 2), py + 1.6 * Math.sin(k * Math.PI / 2))) return false; return true; };
        if (!free(x, y)) { var done = false; for (var rr = 3; rr <= 15 && !done; rr += 3) for (var an = 0; an < 8 && !done; an++) { var qx = x + rr * Math.cos(an * Math.PI / 4 + rr), qy = y + rr * Math.sin(an * Math.PI / 4 + rr); if (free(qx, qy) && Math.hypot(qx - s.x, qy - s.y) > 2.5) { x = qx; y = qy; done = true; } } }
      }
      face = Math.atan2(s.x - x, -(s.y - y));             // 着いた人の方を向く(three.js の回し方)
    }
    if (d['向き'] !== undefined) { var c = d['向き'] * Math.PI / 180; face = Math.atan2(Math.sin(c), -Math.cos(c)); }
    if (face === null) face = 0;
    var g = H.ground(x, y, d['高さ']);
    return { x: x, y: y, g: g, face: face };
  }

  function buildPeople() {
    var T = H.THREE;
    A2 = HITO2 && window.OBRA_avatar2 && OBRA_avatar2.build && OBRA_avatar2.pose && OBRA_avatar2.face ? window.OBRA_avatar2 : null;   // 第2版(?hito2=0 なら 前の見た目)
    if (A2) makeAtlas(T);
    BODY_MAT = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x16130f, map: A2 ? ATL_TX : null });   // 第2版: 体は 絵の まっ白・顔は 絵の顔(塗りは 全員で1つ)
    BODY_MAT.emissiveIntensity = NIGHT; H.glow(BODY_MAT, 1);          // 夜は少しだけ明るく(顔が見えるように)
    LANT_MAT = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0xffa040 });
    LANT_MAT.emissiveIntensity = 1.6 * NIGHT; H.glow(LANT_MAT, 1.6);
    HALO_TEX = H.canvasTex(64, 64, function (c, w, h) {
      var gr = c.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2);
      gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.25, 'rgba(255,255,255,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      c.fillStyle = gr; c.fillRect(0, 0, w, h);
    });
    var tris = 0, verts = 0, t0 = performance.now();
    (DATA['人'] || []).forEach(function (d, i) {
      if (d['期間'] && window.OBRA_KOYOMI && !OBRA_KOYOMI.inDays(d['期間']['から'], d['期間']['まで'])) return;   // 季節の人(サンタさんなど)は その期間だけ
      if (PEOPLE.length >= 40) return;                  // 多すぎるとスマホが重くなる
      var at = placeOf(d); if (!at) return;
      var md = buildAny(T, d, !!d['ランタン']), sc = md.sc || (d['見た目'] && d['見た目']['大きさ']) || 1;
      var root = new T.Group(), body = new T.Group();
      root.position.set(at.x, at.g, -at.y); root.rotation.y = at.face;
      body.scale.setScalar(sc); root.add(body);
      md.mesh.castShadow = true; md.mesh.receiveShadow = false; body.add(md.mesh);
      var lan = null;
      if (d['ランタン']) {
        lan = buildLantern(T, !md.leftFree);
        if (md.leftFree) lan.g.position.copy(md.hands.l); else lan.g.position.set(0.48, 0, 0.12);
        lan.g.visible = NIGHT > 0.3; body.add(lan.g);
      }
      var label = buildLabel(T, d); label.position.set(0, md.top * sc + 0.32, 0); root.add(label);
      H.scene.add(root);
      tris += md.tris; verts += md.verts || md.mesh.geometry.attributes.position.count;
      PEOPLE.push({ d: d, i: i, root: root, body: body, label: label, lan: lan, x: at.x, y: at.y, z: at.g, home: at.face, ang: at.face, sc: sc,
        orig: { x: at.x, y: at.y, g: at.g, face: at.face }, labelY: label.position.y, ph: Math.random() * 10, nod: 0, hop: 0, shake: 0, r: 0.45 * sc, tris: md.tris });
    });
    BUILD_MS = Math.round(performance.now() - t0); TRIS = tris; VERTS = verts;
    console.log('hito: ' + PEOPLE.length + ' 人・三角形 ' + tris + '・点 ' + verts + '・作る時間 ' + BUILD_MS + 'ms' + (A2 ? '(第2版)' : '(前の見た目)'));
    applyNight(); relocate(); flushCrowd();
  }

  // ---------- 夜は浜へ(「浜の夜」を書いた人だけ。花火の浜で 屋台や花火を楽しむ) ----------
  function beachAt(p) {
    var b = p.d['浜の夜']; if (!b) return null;
    if (!p.beach) {
      var z = null; try { var hm = window.OBRA_hamabe && window.OBRA_hamabe(); if (hm && hm.ground) z = hm.ground(b['x'], b['y']); } catch (e) { z = null; }
      if (z === null || z === undefined) z = H.ground(b['x'], b['y'], b['高さ']) + (b['足す高さ'] || 0);
      var c = (b['向き'] || 0) * Math.PI / 180;
      p.beach = { x: b['x'], y: b['y'], g: z, face: Math.atan2(Math.sin(c), -Math.cos(c)) };
    }
    return p.beach;
  }
  function relocate() {
    PEOPLE.forEach(function (p) {
      if (!p.d['浜の夜'] || (talk && talk.p === p)) return;
      var to = TIME === 'night' ? beachAt(p) : p.orig; if (!to || p.at === to) return;
      p.at = to; p.x = to.x; p.y = to.y; p.z = to.g; p.home = to.face; p.ang = to.face;
      p.root.position.set(to.x, to.g, -to.y); p.root.rotation.y = to.face;
    });
  }
  // まとめて描く人: list = [{ look: 見た目, x, y, z, face, size }]。話しかけない・動かない。1つの形(1回の描画)にする
  function buildCrowd(c) {
    var T = H.THREE, Pp = [], Nn = [], Cc = [], Uu = [], Ii = [], sx = 0, sy = 0;
    c.list.forEach(function (m) {
      var md = buildAny(T, { '見た目': m.look || {}, '見た目2': m.look2 }), g = md.mesh.geometry, pa = g.attributes.position.array, na = g.attributes.normal.array, ca = g.attributes.color.array, ua = g.attributes.uv ? g.attributes.uv.array : null;
      var sc = (md.sc || (m.look && m.look['大きさ']) || 1) * (m.size || 1), co = Math.cos(m.face || 0), si = Math.sin(m.face || 0), i, base = Pp.length / 3;
      if (g.index) { var ia = g.index.array; for (i = 0; i < ia.length; i++) Ii.push(ia[i] + base); } else for (i = 0; i < pa.length / 3; i++) Ii.push(base + i);
      for (i = 0; i < pa.length; i += 3) {
        var x = pa[i] * sc, y = pa[i + 1] * sc, z = pa[i + 2] * sc;
        Pp.push(m.x + x * co + z * si, m.z + y, -m.y - x * si + z * co);
        Nn.push(na[i] * co + na[i + 2] * si, na[i + 1], -na[i] * si + na[i + 2] * co); Cc.push(ca[i], ca[i + 1], ca[i + 2]);
        if (ua) Uu.push(ua[i / 3 * 2], ua[i / 3 * 2 + 1]);
      }
      sx += m.x; sy += m.y; g.dispose();
    });
    var g2 = new T.BufferGeometry();
    g2.setAttribute('position', new T.Float32BufferAttribute(Pp, 3)); g2.setAttribute('normal', new T.Float32BufferAttribute(Nn, 3)); g2.setAttribute('color', new T.Float32BufferAttribute(Cc, 3));
    if (Uu.length) g2.setAttribute('uv', new T.Float32BufferAttribute(Uu, 2));
    if (A2) g2.setIndex(Ii);
    g2.computeBoundingSphere();
    var mesh = new T.Mesh(g2, BODY_MAT); mesh.name = 'まとめて描く人: ' + c.name; mesh.frustumCulled = true; H.scene.add(mesh);
    c.mesh = mesh; c.cx = sx / c.list.length; c.cy = sy / c.list.length; c.tris = (A2 ? Ii.length : Pp.length / 3) / 3; c.verts = Pp.length / 3;
    console.log('hito: まとめて描く人 ' + c.name + ' ' + c.list.length + ' 人・三角形 ' + c.tris);
  }
  function flushCrowd() { if (!BODY_MAT) return; while (CROWDQ.length) { var c = CROWDQ.shift(), t1 = performance.now(); try { buildCrowd(c); c.ms = Math.round(performance.now() - t1); CROWD.push(c); } catch (e) { console.error('hito: まとめて描く人', e); } } }
  function applyNight() {
    PEOPLE.forEach(function (p) { if (p.lan) p.lan.g.visible = NIGHT > 0.3; });
    if (BODY_MAT) BODY_MAT.emissiveIntensity = NIGHT;
    if (LANT_MAT) LANT_MAT.emissiveIntensity = 1.6 * NIGHT;
  }

  // ---------- 画面の部品(吹き出し・ボタン) ----------
  var CSS = [
    '#hitoBtn { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(max(18px, env(safe-area-inset-bottom)) + 168px); z-index: 5;',
    '  border-radius: 999px; padding: 12px 20px; min-height: 48px; font-size: 15px; font-weight: 700; color: var(--gold); border-color: var(--gold);',
    '  max-width: calc(100vw - 32px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-shadow: 0 4px 18px rgba(0,0,0,.35); animation: hitoPulse 2.4s ease-in-out infinite; }',
    '#hitoBtn.up { bottom: calc(max(18px, env(safe-area-inset-bottom)) + 222px); }',
    '@keyframes hitoPulse { 0%,100% { box-shadow: 0 4px 18px rgba(0,0,0,.35), 0 0 0 0 rgba(227,194,122,.45); } 50% { box-shadow: 0 4px 18px rgba(0,0,0,.35), 0 0 0 8px rgba(227,194,122,0); } }',
    'body.hito-near #hint { bottom: calc(max(18px, env(safe-area-inset-bottom)) + 232px); }',
    '#hitoBox { position: absolute; left: max(12px, env(safe-area-inset-left)); right: max(12px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom));',
    '  max-width: 560px; margin: 0 auto; border-radius: 18px; padding: 20px 16px 12px; z-index: 6; cursor: pointer; background: rgba(11,16,36,.88); }',
    '#hitoBox .hn { position: absolute; top: -15px; left: 16px; background: var(--gold); color: #1a1408; border-radius: 999px; padding: 4px 14px; font-size: 13.5px; font-weight: 700; letter-spacing: .04em; box-shadow: 0 2px 8px rgba(0,0,0,.35); }',
    '#hitoBox .hn small { font-weight: 500; opacity: .75; margin-left: 6px; font-size: 11.5px; }',
    '#hitoBox .hbig { font-family: var(--mincho); font-size: 34px; font-weight: 700; color: var(--gold); text-align: center; letter-spacing: .3em; margin: 2px 0 2px; }',
    '#hitoBox .ht { font-size: 16.5px; line-height: 1.8; min-height: 3.6em; white-space: pre-line; text-wrap: pretty; color: var(--fg); }',
    '#hitoBox .hc { display: grid; gap: 8px; margin-top: 10px; }',
    '#hitoBox .hc button { text-align: left; border: 1px solid var(--line); background: rgba(255,255,255,.05); border-radius: 12px; padding: 11px 14px; font-size: 15.5px; color: var(--fg); min-height: 46px; }',
    '#hitoBox .hc button:active, #hitoBox .hc button:hover { background: var(--gold); color: #1a1408; border-color: var(--gold); }',
    '#hitoBox .hf { display: flex; justify-content: space-between; align-items: center; margin-top: 8px; gap: 8px; }',
    '#hitoBox .hf button { border: 0; background: transparent; border-radius: 999px; padding: 8px 12px; min-height: 40px; font-size: 14px; }',
    '#hitoBox .hx { color: var(--soft); }',
    '#hitoBox .hnx { color: #1a1408; background: var(--gold) !important; font-weight: 700; padding: 8px 18px !important; }',
    'body.hito-talk #pad, body.hito-talk #mini, body.hito-talk #hitoBtn, body.hito-talk #hint, body.hito-talk #ownerBtn { display: none !important; }',
    'body.photo #hitoBtn, body.photo #hitoBox, body.photo #hitoGift { display: none !important; }',
    'body.satsuei #hint, body.satsuei #kyoBtn, body.satsuei #kyoPane, body.satsuei #hamabeFW, body.satsuei #ownerBtn, body.satsuei #kimari, body.satsuei #hitoBtn { display: none !important; }',
    '#hitoGift { position: absolute; inset: 0; z-index: 8; display: grid; place-items: center; padding: 20px; background: radial-gradient(ellipse at 50% 55%, rgba(60,20,20,.55), rgba(5,8,18,.85)); }',
    '#hitoGift .card { width: min(360px, 100%); border-radius: 22px; padding: 26px 20px 20px; text-align: center; display: grid; gap: 10px; background: var(--panel-solid); border: 1px solid var(--gold); }',
    '#hitoGift .gi { font-size: 84px; line-height: 1.1; cursor: pointer; border: 0; background: transparent; animation: hitoBounce 1.1s ease-in-out infinite; }',
    '#hitoGift .gi.open { animation: hitoPop .5s ease-out; }',
    '#hitoGift h3 { margin: 0; font-family: var(--mincho); font-size: 21px; color: var(--gold); letter-spacing: .08em; }',
    '#hitoGift p { margin: 0; font-size: 14.5px; line-height: 1.8; color: var(--soft); }',
    '#hitoGift .gc { margin-top: 6px; border: 0; border-radius: 999px; padding: 12px; font-size: 15px; font-weight: 700; background: var(--gold); color: #1a1408; }',
    '@keyframes hitoBounce { 0%,100% { transform: translateY(0) rotate(-4deg); } 50% { transform: translateY(-10px) rotate(4deg); } }',
    '@keyframes hitoPop { 0% { transform: scale(.3); } 70% { transform: scale(1.15); } 100% { transform: scale(1); } }',
    '#hitoFade { position: absolute; inset: 0; z-index: 9; background: #fff6e2; opacity: 0; pointer-events: none; transition: opacity .35s; }',
    '@media (prefers-reduced-motion: reduce) { #hitoBtn, #hitoGift .gi { animation: none; } }'
  ].join('\n');

  function el(tag, id, cls, text) { var e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function buildUI() {
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    var btn = el('button', 'hitoBtn', 'glass'); btn.type = 'button'; btn.hidden = true;
    btn.addEventListener('click', function () { if (near) startTalk(near); });
    var box = el('div', 'hitoBox', 'glass'); box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-live', 'polite');
    var hn = el('div', null, 'hn'), big = el('div', null, 'hbig'), ht = el('div', null, 'ht'), hc = el('div', null, 'hc'), hf = el('div', null, 'hf');
    var hx = el('button', null, 'hx', '✕ おわる'), hnx = el('button', null, 'hnx', 'つぎへ ▶'); hx.type = hnx.type = 'button';
    hf.appendChild(hx); hf.appendChild(hnx); box.appendChild(hn); box.appendChild(big); box.appendChild(ht); box.appendChild(hc); box.appendChild(hf);
    hx.addEventListener('click', function (e) { e.stopPropagation(); endTalk(); });
    hnx.addEventListener('click', function (e) { e.stopPropagation(); nextStep(); });
    box.addEventListener('click', function (e) { if (e.target.closest('button')) return; nextStep(); });
    var gift = el('div', 'hitoGift'); gift.hidden = true;
    var fade = el('div', 'hitoFade');
    [btn, box, gift, fade].forEach(function (e) { document.body.appendChild(e); });
    // メニューを開いたら、お話はおしまい(重ならないように)
    var mb = document.getElementById('menuBtn'); if (mb) mb.addEventListener('click', function () { if (talk) endTalk(); });
    window.addEventListener('keydown', onKey);
    ui = { btn: btn, box: box, hn: hn, big: big, ht: ht, hc: hc, hx: hx, hnx: hnx, gift: gift, fade: fade };
  }
  function onKey(e) {
    var ae = document.activeElement, onBtn = ae && ae.tagName === 'BUTTON';
    if (talk) {
      if (e.key === 'Escape') { endTalk(); e.preventDefault(); return; }
      if (/^[1-9]$/.test(e.key)) { var bs = ui.hc.querySelectorAll('button'), b = bs[+e.key - 1]; if (b) { b.click(); e.preventDefault(); } return; }
      if ((e.key === 'Enter' || e.key === ' ') && !onBtn) { nextStep(); e.preventDefault(); }
      return;
    }
    if (e.key === 'Enter' && near && !onBtn && !(ae && /INPUT|TEXTAREA|SELECT/.test(ae.tagName))) { startTalk(near); e.preventDefault(); }
  }

  // ---------- お話の進め方 ----------
  // 1つの「場面(step)」= { t: 言葉(または言葉を返す関数), big: 大きな字, ch: [{ label, go }], wait: ミリ秒(自動で次へ), then: 次へ進むときにすること, act: 出たときの動き }
  function startTalk(p) {
    if (talk && talk.p === p) return;
    if (talk) endTalk(true);
    talk = { p: p, q: [], cur: null, typing: null, timer: null };
    document.body.classList.add('hito-talk'); ui.box.hidden = false; ui.btn.hidden = true;
    ui.hn.innerHTML = ''; ui.hn.appendChild(document.createTextNode(p.d['名前'])); if (p.d['肩書き']) ui.hn.appendChild(el('small', null, null, p.d['肩書き']));
    // こちらを向く・こちらもその人を見る
    var pos = H.getPos(), dx = p.x - pos.x, dy = p.y - pos.y, dist = Math.max(0.5, Math.hypot(dx, dy));
    var yaw = Math.atan2(-dx, dy), pitch = Math.atan2((p.z + 1.1 * p.sc) - (pos.g + 1.6), dist);
    turn = { from: pos.yaw, to: pos.yaw + wrapA(yaw - pos.yaw), p0: 0, p1: Math.max(-0.5, Math.min(0.3, pitch)), t: 0 };
    if (p.talk) { var st = null; try { st = p.talk(TAPI, p); } catch (er) { console.error('hito: 話しかけ', er); } play(st && st.length ? st : [{ t: 'いらっしゃい!' }]); return; }   // 屋台の店の人など
    var ev = p.d['イベント'] || {}, fn = EVENTS[ev['種類']] || EVENTS.none;
    play(fn(p, ev));
  }
  function endTalk(quiet) {
    if (!talk) return;
    clearInterval(talk.typing); clearTimeout(talk.timer);
    talk = null; ui.box.hidden = true; ui.gift.hidden = true; document.body.classList.remove('hito-talk');
    if (document.activeElement && ui.box.contains(document.activeElement)) document.activeElement.blur();
    void quiet;
  }
  function play(steps) { if (!talk) return; talk.q = steps.slice(); advance(); }
  function advance() {
    if (!talk) return;
    var s = talk.q.shift();
    if (!s) { endTalk(); return; }
    talk.cur = s; show(s);
  }
  function lines(p) {
    if (evOn() && p.d['花火大会のせりふ']) { var ev = evLines(p.d['花火大会のせりふ'], 'obra_hito_ev_' + p.d.id); if (ev.length) return ev; }   // 花火大会の間は その間だけの せりふ(期間は hito.json の「花火大会」)
    var n = TIME === 'night' && p.d['夜のせりふ'] ? p.d['夜のせりふ'] : (p.d['せりふ'] || []); return n.map(function (t) { return { t: t }; });
  }

  // ---------- 花火大会の間だけの せりふ(2026-12-19 ノブさん「いつもの会話しかしない。イベント限定の話し方に全部変えて。1人10種類くらい」) ----------
  //   hito.json の「花火大会」= { から: "12-18", まで: "12-25" }(日本の日付・月-日)。この間だけ、人ごとの「花火大会のせりふ」を使う。終わると ふだんの せりふに 戻る。
  //   「花火大会のせりふ」= { いつも: [...], 昼: [...], 夜: [...] }。話しかけるたびに 1つずつ(まだ聞いていない話から ランダム)。全部 聞いたら また はじめから。
  //   1つの せりふは 文字(1場面) か 文字の並び(何場面か)。花火の打ち上げ中・もうすぐの時は、先に そのひとことが入る。
  function jstNow() { return new Date(Date.now() + 9 * 3600e3); }      // 日本時間(getUTC〜 で読む)
  function evOn() {
    if (EVQ) return EVQ[1] === '1';
    var E = DATA && DATA['花火大会']; if (!E || !E['から'] || !E['まで']) return false;
    var t = jstNow(), md = (t.getUTCMonth() + 1) * 100 + t.getUTCDate();
    function n(s) { var a = String(s).split('-'); return (+a[0]) * 100 + (+a[1]); }
    var a = n(E['から']), b = n(E['まで']);
    return a <= b ? (md >= a && md <= b) : (md >= a || md <= b);       // 年をまたぐ期間(12-28 〜 01-03 など)も
  }
  function isNightTalk() { return TIME === 'night' || TIME === 'sunset'; }
  // 花火の いま: 'live'(打ち上げ中)・'soon'(30分以内)・null。数字は花火の浜(hamabe.js)の時計から
  function hanabiNow() {
    try {
      var hm = window.OBRA_hamabe && window.OBRA_hamabe(), st = hm && hm.fw && hm.fw.state && hm.fw.state(); if (!st) return null;
      var now = Date.now();
      if (st.cur) return { k: 'live', name: st.cur.name, left: Math.max(1, Math.round((st.cur.start + st.cur.dur * 1000 - now) / 60000)) };
      if (st.nxt && st.nxt.start - now < 30 * 60000) return { k: 'soon', name: st.nxt.name, hhmm: st.nxt.hhmm, left: Math.max(1, Math.round((st.nxt.start - now) / 60000)) };
    } catch (e) { }
    return null;
  }
  function fillHanabi(t, h) { return String(t).replace(/\{名前\}/g, h.name || '花火').replace(/\{あと\}/g, String(h.left)).replace(/\{時刻\}/g, h.hhmm || ''); }
  // せりふの組 S から 1つ えらぶ(key ごとに 聞いた話を 覚える)。返すのは 場面の並び
  var EVSEEN = {};
  function evPick(S, key) {
    var night = isNightTalk(), pool = [];
    (S['いつも'] || []).forEach(function (t, i) { pool.push(['i' + i, t]); });
    (night ? (S['夜'] || []) : (S['昼'] || [])).forEach(function (t, i) { pool.push([(night ? 'n' : 'd') + i, t]); });
    if (!pool.length) return null;
    var m = EVSEEN[key] || store(key) || { s: [], last: '' }; if (!m.s) m.s = [];
    var left = pool.filter(function (q) { return m.s.indexOf(q[0]) < 0 && q[0] !== m.last; });
    if (!left.length) { var ids = pool.map(function (q) { return q[0]; }); m.s = m.s.filter(function (x) { return ids.indexOf(x) < 0; }); left = pool.filter(function (q) { return q[0] !== m.last; }); if (!left.length) left = pool; }
    var q = left[rnd(left.length)]; m.s.push(q[0]); m.last = q[0]; EVSEEN[key] = m; store(key, m);
    return q[1];
  }
  function toSteps(x) { if (!x) return []; return (typeof x === 'string' ? [x] : x).map(function (t) { return { t: t }; }); }
  function evLines(S, key) {
    var out = [], h = hanabiNow(), E = (DATA && DATA['花火大会']) || {};
    if (h) { var L = E[h.k === 'live' ? '打ち上げ中のひとこと' : 'もうすぐのひとこと'] || []; if (L.length) out.push({ t: fillHanabi(L[rnd(L.length)], h) }); }
    return out.concat(toSteps(evPick(S, key)));
  }
  // 花火の浜へ 連れていく(案内の人が使う。行き先は hito.json の「花火大会」の「浜の行き先」= 行き先の名前(hamabe) か [x, y, 向き(北0・東90)])
  function goHama() {
    var E = (DATA && DATA['花火大会']) || {}, q = E['浜の行き先'] || 'hamabe';
    if (typeof q === 'string') { goTo(q); return; }                    // 行き先の名前(メニューの「花火の浜」= hamabe)
    ui.fade.style.opacity = 1;
    setTimeout(function () {
      endTalk();
      var c = (q[2] || 0) * Math.PI / 180, z = null;
      try { var hm = window.OBRA_hamabe && window.OBRA_hamabe(); if (hm && hm.ground) z = hm.ground(q[0], q[1]); } catch (e) { z = null; }
      if (window.__obra && __obra.at) __obra.at(q[0], q[1], -c, -0.04, z === null || z === undefined ? undefined : z);
      setTimeout(function () { ui.fade.style.opacity = 0; }, 120);
    }, 380);
  }
  // 話しかける人(TALKERS)に わたす 道具
  var TAPI = {
    pick: function (S, key) { return toSteps(evPick(S, key)); }, lines: function (S, key) { return evLines(S, key); },
    play: function (st) { play(st); }, end: function () { endTalk(); }, store: store, rnd: rnd, shuffle: shuffle,
    night: isNightTalk, time: function () { return TIME; }, evOn: function () { return evOn(); }, hanabi: hanabiNow,
    jstDay: function () { return jstNow().toISOString().slice(0, 10); }
  };
  function show(s) {
    var t = typeof s.t === 'function' ? s.t() : (s.t || '');
    clearInterval(talk.typing); clearTimeout(talk.timer);
    ui.big.textContent = s.big || ''; ui.big.hidden = !s.big;
    ui.hc.innerHTML = ''; ui.hnx.hidden = true; ui.ht.textContent = '';
    talk.p.nod = 1; if (s.act) s.act(talk.p);
    var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches, k = 0, chars = Array.from(t);
    function done() {
      clearInterval(talk.typing); talk.typing = null; ui.ht.textContent = t;
      if (s.ch) {
        s.ch.forEach(function (c, i) {
          var b = el('button', null, null, c.label); b.type = 'button';
          b.addEventListener('click', function (e) { e.stopPropagation(); if (!talk) return; var r = c.go(); if (r) play(r); });
          ui.hc.appendChild(b); if (i === 0) try { b.focus({ preventScroll: true }); } catch (er) {}
        });
      } else if (s.wait) {
        talk.timer = setTimeout(function () { nextStep(true); }, s.wait);
      } else { ui.hnx.hidden = false; ui.hnx.textContent = talk.q.length ? 'つぎへ ▶' : 'おわる ▶'; try { ui.hnx.focus({ preventScroll: true }); } catch (er) {} }
    }
    talk.done = done;
    if (reduce || !chars.length) done();
    else talk.typing = setInterval(function () { k += 2; ui.ht.textContent = chars.slice(0, k).join(''); if (k >= chars.length) done(); }, 32);
  }
  function nextStep(auto) {
    if (!talk || !talk.cur) return;
    if (talk.typing) { talk.done(); return; }       // 字を出しているとちゅうなら、まず全部出す
    if (talk.cur.ch) return;                         // えらぶ場面は、ボタンで
    if (talk.cur.wait && !auto) return;
    var then = talk.cur.then; talk.cur = null;
    if (then) { if (then() === true) return; if (!talk) return; if (talk.cur) return; }   // then が true を返したら、その場で待つ(プレゼントなど)
    advance();
  }
  // ほかの場所へ連れていく(白くふわっと)
  function goTo(key) {
    ui.fade.style.opacity = 1;
    setTimeout(function () {
      endTalk();
      if (window.__obra && __obra.goSpot) __obra.goSpot(key);
      setTimeout(function () { ui.fade.style.opacity = 0; }, 120);
    }, 380);
  }

  // ---------- イベントの種類 ----------
  // ここに足すと、hito.json の "イベント": { "種類": "◯◯" } で使えるようになる。
  // それぞれ、場面(step)の並びを返す。
  var EVENTS = {
    // ふつうの会話
    none: function (p) { return lines(p); },

    // 案内: 行き先をえらぶと、そこへ連れていく
    tour: function (p, ev) {
      var dests = (ev['行き先'] || []).slice(0, 6), hama = evOn() && (DATA['花火大会'] || {})['浜の行き先'] ? [{ label: (DATA['花火大会']['浜のボタン'] || '🎆 花火の浜(屋台と花火の会場)'), go: function () { return [{ t: (ev['出発'] || 'いってらっしゃい!') + '\n(花火の浜 へ)', wait: 1300, act: function (q) { q.hop = 1; }, then: function () { goHama(); } }]; } }] : [];   // 花火大会の間は いちばん上に 浜
      return lines(p).concat([{
        t: ev['聞く'] || 'どこへ行く?',
        ch: hama.concat(dests.slice(0, hama.length ? 5 : 6).map(function (d) {
          return { label: d[1], go: function () { return [{ t: (ev['出発'] || 'いってらっしゃい!') + '\n(' + d[1].replace(/^[^\wぁ-んァ-ヶ一-龠]+\s*/, '') + ' へ)', wait: 1300, act: function (q) { q.hop = 1; }, then: function () { goTo(d[0]); } }]; } };
        })).concat([{ label: 'また今度にする', go: function () { return [{ t: 'またいつでも声をかけてね。' }]; } }])
      }]);
    },

    // クイズ: 組の中からランダムに出す
    quiz: function (p, ev) {
      return lines(p).concat(quizRound(p, ev));
    },

    // おみくじ: 今日の運勢(1日1回。同じ日は同じ運勢)
    omikuji: function (p) {
      return lines(p).concat([{ t: 'おみくじを引きますか?', ch: [
        { label: '🎴 おみくじを引く', go: function () { return omikujiDraw(); } },
        { label: 'やめておく', go: function () { return [{ t: 'またいつでもどうぞ。' }]; } }
      ] }]);
    },

    // サンタのプレゼント
    xmas: function (p) {
      return lines(p).concat([{ t: 'さあ、どうぞ!', wait: 700, act: function (q) { q.hop = 1; }, then: function () { showGift(); return true; } }]);
    }
  };

  function quizRound(p, ev) {
    var Q = (DATA['クイズ'] || {})[ev['問題の組']] || [];
    if (!Q.length) return [{ t: '…おや、問題をどこかに置いてきてしまったようじゃ。' }];
    var n = Math.min(ev['数'] || 3, Q.length), qs = shuffle(Q).slice(0, n), score = { v: 0 };
    function ask(k) {
      var q = qs[k];
      return [{ t: 'だい ' + (k + 1) + ' もん(' + n + ' もん中)\n' + q['問い'], ch: shuffle(q['えらぶ']).map(function (c) {
        return { label: c, go: function () {
          var ok = c === q['正解']; if (ok) score.v++;
          var res = { t: (ok ? 'せいかい!' : 'ざんねん! こたえは「' + q['正解'] + '」。') + (q['ひとこと'] ? '\n' + q['ひとこと'] : ''), big: ok ? '⭕' : '❌', act: function (pp) { if (ok) pp.hop = 1; else pp.shake = 1; } };
          return [res].concat(k + 1 < n ? ask(k + 1) : finish());
        } };
      }) }];
    }
    function finish() {
      return [{ t: function () { return n + ' もん中 ' + score.v + ' もん せいかい。\n' + (score.v === n ? 'ぜんぶ正解! おみごと!🎉' : (score.v ? 'よくできました!' : 'つぎは きっとできるよ!')); },
        act: function (pp) { if (score.v === n) pp.hop = 1; },
        ch: [{ label: '🔁 もう一回 ちょうせんする', go: function () { return quizRound(p, ev); } }, { label: 'おわる', go: function () { return [{ t: 'また遊びに来てね。' }]; } }] }];
    }
    return ask(0);
  }

  function omikujiDraw() {
    var O = DATA['おみくじ'] || []; if (!O.length) return [{ t: '…おみくじが、からっぽでした。' }];
    var mem = store('obra_hito_omikuji'), again = mem && mem.day === today() && O[mem.i], idx = again ? mem.i : rnd(O.length);
    if (!again) store('obra_hito_omikuji', { day: today(), i: idx });
    var o = O[idx], place = o['ラッキーな場所'];
    var res = { t: o['ことば'] + (place ? '\nラッキーな場所は「' + place[1] + '」。' : ''), big: o['運'], act: function (q) { q.hop = 1; },
      ch: (place ? [{ label: '📍 ' + place[1] + 'へ行ってみる', go: function () { return [{ t: 'いってらっしゃいませ。', wait: 1000, then: function () { goTo(place[0]); } }]; } }] : [])
        .concat([{ label: 'おわる', go: function () { return [{ t: 'よい一日を。' }]; } }]) };
    if (again) return [{ t: '今日はもう引きましたね。\n今日の運勢は…' }, res];
    return [{ t: 'がらがら、がらがら……', wait: 1200, act: function (q) { q.shake = 1.6; } }, res];
  }

  function showGift() {
    var G = DATA['プレゼント'] || []; if (!G.length) return;
    var g = G[rnd(G.length)], got = store('obra_hito_gifts') || [];
    if (got.indexOf(g['名前']) < 0) { got.push(g['名前']); store('obra_hito_gifts', got); }
    var box = ui.gift; box.innerHTML = ''; box.hidden = false;
    var card = el('div', null, 'card'), gi = el('button', null, 'gi', '🎁'), h3 = el('h3', null, null, 'サンタさんからのプレゼント'), p = el('p', null, null, 'さわって、あけてね'), gc = el('button', null, 'gc', 'ありがとう!');
    gi.type = gc.type = 'button'; gi.setAttribute('aria-label', 'プレゼントをあける'); gc.hidden = true;
    [gi, h3, p, gc].forEach(function (e) { card.appendChild(e); }); box.appendChild(card);
    try { gi.focus({ preventScroll: true }); } catch (er) {}
    gi.addEventListener('click', function () {
      if (gi.classList.contains('open')) return;
      gi.classList.add('open'); gi.textContent = g['絵']; h3.textContent = g['名前'];
      p.textContent = g['ことば'] + (got.length > 1 ? '\n(これまでに もらったプレゼント: ' + got.length + ' 種類)' : '');
      p.style.whiteSpace = 'pre-line'; gc.hidden = false; try { gc.focus({ preventScroll: true }); } catch (er) {}
    });
    gc.addEventListener('click', function () {
      box.hidden = true;
      if (talk) play([{ t: 'ほっほっほ! よろこんでもらえて、うれしいぞ。\nメリークリスマス! よい夜を。', act: function (q) { q.hop = 1; } }]);
    });
  }

  // ---------- 毎コマ ----------
  var frame = 0, tmp = null;
  function tick(dt, tt) {
    if (CROWD.length) { var cp = H.getPos(); CROWD.forEach(function (c) { if (c.mesh) c.mesh.visible = (!SATSUEI || (MISE && c.mise)) && Math.hypot(cp.x - c.cx, cp.y - c.cy) < (c.lim || 160); }); }
    if (!PEOPLE.length && !TALKERS.length) return;
    var T = H.THREE, cam = H.camera, pos = H.getPos(), walk = pos.view === 'walk';
    if (!tmp) tmp = new T.Vector3();
    var best = null, bd = 1e9, lfx = -Math.sin(pos.yaw || 0), lfy = Math.cos(pos.yaw || 0);
    // 近くに何人かいるときは、見ている方の人を えらぶ(2026-12-19 夜の浜は 屋台の店の人と 遊びに来た人が 近い)
    function score(px, py, d) { if (d < 0.01) return 0; var c = ((px - pos.x) * lfx + (py - pos.y) * lfy) / d, f = Math.max(0.15, (c + 1) / 2); return d / (f * f); }   // 正面=そのまま・横=4倍・うしろ=ずっと遠い あつかい
    for (var j = 0; j < TALKERS.length; j++) {
      var tk = TALKERS[j]; if (SATSUEI || tk.off) continue;
      var tdx = pos.x - tk.x, tdy = pos.y - tk.y, td = Math.sqrt(tdx * tdx + tdy * tdy), tdz = tk.z === null || tk.z === undefined ? 0 : Math.abs(pos.g - tk.z);
      if (tk.nod > 0) tk.nod = Math.max(0, tk.nod - dt * 3); tk.hop = 0; tk.shake = 0;
      if (walk && td < (tk.r || TALK_R) && tdz < 3) { var ts = score(tk.x, tk.y, td); if (ts < bd) { best = tk; bd = ts; } }
    }
    for (var i = 0; i < PEOPLE.length; i++) {
      var p = PEOPLE[i], dx = pos.x - p.x, dy = pos.y - p.y, d = Math.sqrt(dx * dx + dy * dy), dz = Math.abs(pos.g - p.z);
      var vis = !SATSUEI && d < SHOW_R && dz < 40; p.root.visible = vis;
      if (!vis) continue;
      if (walk && d < TALK_R && dz < 3) { var sc2 = score(p.x, p.y, d); if (sc2 < bd) { best = p; bd = sc2; } }
      // こちらを向く(近いとき)・はなれたら元の向きへ
      var want = (d < 10 && dz < 4) || (talk && talk.p === p) ? Math.atan2(cam.position.x - p.root.position.x, cam.position.z - p.root.position.z) : p.home;
      p.ang += wrapA(want - p.ang) * Math.min(1, dt * 4);
      p.root.rotation.y = p.ang;
      // 息をする・うなずく・はねる・ゆれる
      var br = Math.sin(tt * 2.1 + p.ph);
      p.body.scale.set(p.sc * (1 - 0.006 * br), p.sc * (1 + 0.018 * br), p.sc * (1 - 0.006 * br));
      if (p.nod > 0) p.nod = Math.max(0, p.nod - dt * 3);
      if (p.hop > 0) p.hop = Math.max(0, p.hop - dt * 2.2);
      if (p.shake > 0) p.shake = Math.max(0, p.shake - dt * 2);
      p.body.rotation.x = 0.12 * Math.sin(p.nod * Math.PI);
      p.body.rotation.z = 0.02 * Math.sin(tt * 0.8 + p.ph) + 0.12 * Math.sin(p.shake * 18) * Math.min(1, p.shake);
      p.body.position.y = 0.22 * Math.sin(p.hop * Math.PI);
      // ランタンの光のゆらぎ
      if (p.lan && p.lan.g.visible) { var f = 0.85 + 0.1 * Math.sin(tt * 11 + p.ph) + 0.05 * Math.sin(tt * 23 + p.ph * 3); p.lan.halo.material.opacity = 0.55 * NIGHT * f; p.lan.halo.scale.setScalar(0.52 + 0.08 * f); }
      // 名前の札(近いときだけ)
      var lo = d < LABEL_R && dz < 6 && !(talk && talk.p === p) ? Math.min(1, (LABEL_R - d) / 5, (d - 3.2) / 1.5) : 0;   // 遠すぎず、近すぎない時だけ(近いと顔にかぶるので消す)
      var fwk = Math.max(0, Math.min(1, ((window.OBRA_FWK === undefined ? 1 : window.OBRA_FWK) - 0.3) / 0.7)), fws = 0.55 + 0.45 * fwk;       // 花火の最中は 名前の札も 小さく・うすく
      p.label.visible = lo > 0.01; p.label.material.opacity = lo * (0.5 + 0.5 * fwk);
      var big = (p === near ? 1.12 : 1) * fws; p.label.scale.set(LABEL_W * big, LABEL_W * 120 / 320 * big, 1);
      p.label.position.y = p.labelY + 0.05 * Math.sin(tt * 2 + p.ph);
    }
    // 話しかけられる人
    if (best !== near) {
      near = best;
      if (near) ui.btn.textContent = '💬 ' + yobina(near.d) + 'に話しかける';
    }
    var mn = document.getElementById('menu'), km = document.getElementById('kimari'), it = document.getElementById('intro');   // メニュー・決まり帳・最初の画面を開いている間は出さない(重なるので)
    var showBtn = !!near && !talk && walk && !document.body.classList.contains('photo') && !(mn && !mn.hidden) && !(km && !km.hidden) && !(it && !it.hidden);
    if (ui.btn.hidden === showBtn) ui.btn.hidden = !showBtn;
    document.body.classList.toggle('hito-near', showBtn);
    if ((frame++ & 15) === 0) { var ob = document.getElementById('ownerBtn'); ui.btn.classList.toggle('up', !!ob && ob.style.display === 'block'); }
    // お話の相手からはなれたら(歩いて行ってしまったら)おしまい
    if (talk) {
      var tp = talk.p;
      if (!walk || Math.hypot(pos.x - tp.x, pos.y - tp.y) > TALK_R + 4) endTalk();
    }
    // 話しはじめに、その人の方へ顔を向ける
    if (turn) {
      turn.t = Math.min(1, turn.t + dt / 0.45);
      var e = turn.t * turn.t * (3 - 2 * turn.t);
      if (window.__obra) __obra.look(turn.from + (turn.to - turn.from) * e, turn.p1 * e);
      if (turn.t >= 1) turn = null;
    }
  }

  // 人の体に、歩いてめりこまないように(人のまわり 約0.45m)
  function walkHook(x, y, g) {
    if (!PEOPLE.length || window.OBRA_hito._noBlock) return null;   // _noBlock: 確かめ用(足もとが歩ける所かを調べるとき)
    var cur = null;
    for (var i = 0; i < PEOPLE.length; i++) {
      var p = PEOPLE[i]; if (Math.abs(p.x - x) > 1 || Math.abs(p.y - y) > 1) continue;
      if (!cur) cur = H.getPos();
      if (g !== undefined && Math.abs((g || 0) - p.z) > 2.5) continue;
      var dn = Math.hypot(x - p.x, y - p.y);
      if (dn < p.r && dn < Math.hypot(cur.x - p.x, cur.y - p.y) - 0.001) return false;
    }
    return null;
  }

  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: 'hito',
    build: function (host) {
      H = host; buildUI();
      if (SATSUEI && document.body) document.body.classList.add('photo', 'satsuei');
      dataP.then(function (j) { DATA = j; try { buildPeople(); } catch (e) { console.error('hito', e); } })
        .catch(function (e) { console.error('hito: 設計図 hito.json を読めませんでした', e); });
    },
    time: function (name, L) { TIME = name; NIGHT = L.night; applyNight(); relocate(); if (talk) { /* 話のとちゅうは そのまま */ } },
    tick: function (dt, tt) { tick(dt, tt); },
    walk: function (x, y, g) { return walkHook(x, y, g); }
  });

  // 確かめ用(自動チェックが使う)
  window.OBRA_hito = {
    list: function () { return PEOPLE.map(function (p) { return { id: p.d.id, name: p.d['名前'], ev: (p.d['イベント'] || {})['種類'] || 'none', x: p.x, y: p.y, z: p.z, tris: p.tris, place: p.d['場所'] || null, ang: p.ang, home: p.home }; }); },
    near: function () { return near ? near.d.id : null; },
    talking: function () { return talk ? { id: talk.p.d.id, text: ui.ht.textContent, big: ui.big.textContent, choices: Array.prototype.map.call(ui.hc.querySelectorAll('button'), function (b) { return b.textContent; }), typing: !!talk.typing } : null; },
    goTo: function (id, dist) {      // その人の前 dist m に立つ(確かめ用)
      var p = null; PEOPLE.forEach(function (q) { if (q.d.id === id) p = q; }); if (!p) return false;
      var a = p.home, fx = Math.sin(a), fz = Math.cos(a), x = p.x + fx * (dist || 3), y = p.y - fz * (dist || 3);
      __obra.at(x, y, Math.atan2(-(p.x - x), p.y - y), -0.05, p.z); return true;
    },
    ready: function () { return PEOPLE.length > 0; },
    // 話しかけるだけの人を足す(体は ほかの部品が描く)。o = { id, 名前, 肩書き, 呼び名, x, y, z, r(話せる近さ), talk: function (api, o) { return 場面の並び } }
    addTalker: function (o) { var t = { d: { id: o.id, '名前': o['名前'], '肩書き': o['肩書き'] || '', '呼び名': o['呼び名'] }, x: o.x, y: o.y, z: o.z, r: o.r, talk: o.talk, sc: 1, nod: 0, hop: 0, shake: 0, off: false, src: o }; TALKERS.push(t); return t; },
    talkers: function () { return TALKERS.map(function (t) { return { id: t.d.id, name: t.d['名前'], x: t.x, y: t.y, z: t.z }; }); },
    goToTalker: function (id, dx, dy) { var t = null; TALKERS.forEach(function (q) { if (q.d.id === id) t = q; }); if (!t) return false; var x = t.x + (dx || 0), y = t.y + (dy === undefined ? -3 : dy); __obra.at(x, y, Math.atan2(-(t.x - x), t.y - y), -0.05); return true; },   // 確かめ用
    crowd: function (name) { var r = null; CROWD.concat(CROWDQ).forEach(function (c) { if (c.name === name) r = c.list; }); return r; },   // まとめて描く人の 並び(屋台の店の人の 立つ所を知るため)
    evOn: function () { return evOn(); },
    addCrowd: function (name, list, opt) { CROWDQ.push({ name: name, list: list, mise: !!(opt && opt.mise), lim: opt && opt.lim }); flushCrowd(); },      // まとめて描く人を足す(店の人・ほかの人のアバターなど)
    satsuei: function () { return SATSUEI; },
    _model: function (d, lan) { return buildAny(H.THREE, d, lan); },   // 確かめ用: 1人の形を作る(並べて見るため。島には置かない)
    _data: function () { return DATA; },
    omosa: function () { var ct = 0; CROWD.forEach(function (c) { ct += c.tris || 0; }); return { v2: !!A2, hito: PEOPLE.length, tris: TRIS, verts: VERTS, ms: BUILD_MS, crowdTris: ct, crowdVerts: CROWD.map(function (c) { return c.verts || 0; }), crowd: CROWD.map(function (c) { return c.name + ' ' + c.list.length + '人 ' + (c.ms || 0) + 'ms'; }), faces: A2 ? ATL_N - 1 : 0 }; }   // 確かめ用: 重さ(三角形・作る時間)
  };
})();
