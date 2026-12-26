// 花火の 景(けい) ── 2026-12-20
//   ノブさん「1分ごとに イメージを分けて、前半30秒は やわらかく・後半30秒は 強く。それを 20分。
//            宇宙・花・オブラ・エテルナの世界…題材を探して、花火で描く美しさと表現力で。ただ上がるだけだと 飽きる。
//            確実に 花火で(CGっぽくしない)」
//   → 20の景 × 1分。本物の 日本の花火の 技だけで 描く:
//      八重芯(やえしん)・変化(へんか=色が変わる)・冠(かむろ)・柳(やなぎ)・椰子(やし)・千輪(せんりん)・クロセット(分かれ星)
//      点滅(てんめつ)・型物(かたもの=土星・蝶・星・ハート・虹・ツリー)・水中花火・ナイアガラ・スターマイン(地上からの彗星の扇)・雷(らい)
//   hamabe.js が gen(筋書き)と emit(光の粒)を 呼ぶ。この部品が 無いときは 前の花火のまま。
//   粒の しくみ(hamabe.js の シェーダー): kd = 粒の種類
//      2 ふつうの星 / 3 柳 / 5 ぱちぱち / 6 型物 / 8 地上からの彗星 / 9 ナイアガラ / 10 点滅 / 11 冠(金のきらめき) / 12 蜂 / 13 水中
//      aE = 色が変わる星(変化): rgb = 変わったあとの色・w = 変わる秒(0 = 変わらない)
(function () {
  'use strict';
  var Z4 = [0, 0, 0, 0];

  // ---- 色(花火の星の 色。本物の 炎色に 近い) ----
  var HX = {
    kin: '#ffc463', shiro: '#fff4e2', gin: '#e9f1ff', aka: '#ff3b2e', beni: '#ff5d8f', momo: '#ff9cc8', sakura: '#ffc2dc',
    dai: '#ff8a26', ki: '#ffe04a', midori: '#4dff7e', wakaba: '#c4ff52', ao: '#3d7dff', sora: '#76c4ff', mizu: '#5ff0dc',
    murasaki: '#a66bff', fuji: '#c9a2ff', wabi: '#ff8a3c', cha: '#ff6a14'
  };
  var NIJI = ['#ff3b2e', '#ff8a26', '#ffe04a', '#4dff7e', '#3dd0ff', '#3d7dff', '#a66bff'];

  // ---- 20の景 ----
  //   name = 景の名前 / sub = ひとこと(画面に 少しだけ 出る)
  var SCENES = [
    { key: 'hajimari', name: 'はじまりの灯', sub: 'ひとつ、またひとつ。夜に 灯が ともる' },
    { key: 'umi', name: '海のゆりかご', sub: '海の上に 光の波が ひろがる' },
    { key: 'sakura', name: '桜の雨', sub: '春の夜、花びらが 降ってくる' },
    { key: 'himawari', name: 'ひまわり畑', sub: '夏の 太陽の 花が 夜空に 咲く' },
    { key: 'hoshi', name: '星のうまれる場所', sub: '宇宙の 奥で 星と 惑星が 生まれる' },
    { key: 'nagare', name: '流れ星', sub: '願いごとを 3回 となえる 時間' },
    { key: 'aurora', name: 'オーロラ', sub: '北の空に ゆれる 光のカーテン' },
    { key: 'hotaru', name: '蛍の川', sub: '水辺に 小さな 光が 舞う' },
    { key: 'obra', name: 'オブラ・エテルナ ── 終わらない工事', sub: '光の塔が 一段ずつ 積み上がっていく' },
    { key: 'nakama', name: '仲間がつどう', sub: '島の 東から 西から、光が 集まってくる' },
    { key: 'yuki', name: '銀の月夜', sub: '月あかりの 空に、銀の 花が ひらく' },
    { key: 'wabi', name: '和火(わび) ── 花火師の心', sub: '昔ながらの 炭の色。そして 尺玉' },
    { key: 'taisetsu', name: '大切な人へ', sub: 'となりの人に ありがとうを' },
    { key: 'cho', name: '蝶の舞', sub: '色を 変えながら 蝶が 舞う' },
    { key: 'taiko', name: '祭り太鼓', sub: 'ドン、ドン、ドドン。お腹に ひびく' },
    { key: 'taki', name: '光の滝', sub: '船から 金の滝が 海へ 流れ落ちる' },
    { key: 'niji', name: '虹のかけ橋', sub: '夜空に 七色の 橋を かける' },
    { key: 'kurage', name: 'くらげの海', sub: '深い海を ふわりと ただよう' },
    { key: 'nishiki', name: '錦の夜空', sub: '空いっぱいの 金の 錦' },
    { key: 'eien', name: '永遠(エテルナ)へ', sub: '終わらない夜の、最後の ひとしずく' }
  ];

  // ================= 筋書き =================
  function gen(seed, dur, kind, xmas, X) {
    var toki = X.toki || '', DJ = toki && window.OBRA_DEJI ? window.OBRA_DEJI : null, KL = DJ ? DJ.kei(toki) : SCENES;          // 2026-12-26 年末年始(hanabi_dejitaru.js): 10分・ぜんぶ スターマインの 10幕
    var r = X.mulberry(seed), F = X.CFG['花火'], pl = F['打ち上げ場所'], lerp = X.lerp, clamp = X.clamp, out = [];
    var X0 = pl['ひらく場所のx'][0], X1 = pl['ひらく場所のx'][1], SX = pl['台船'][0], SY = pl['台船'][1], LZ = pl['高さ'], LW = pl['はば'];
    var NG = F['ナイアガラ'] || { 'x': [19, 61], 'y': -695.2, '高さ': 5.6 };
    var H0 = pl['ひらく高さ'][0], H1 = pl['ひらく高さ'][1];
    var cache = {};
    function C(h) { if (typeof h !== 'string') return h; return cache[h] || (cache[h] = X.col(HX[h] || h)); }
    function xAt(u) { return lerp(X0 + 8, X1 - 8, 0.06 + 0.88 * clamp(u, 0, 1)); }
    var SND = { kiku: 'big', yae: 'big', kamuro: 'big', dosei: 'big', rai: 'rai', botan: 'mid', yanagi: 'mid', yashi: 'big', senrin: 'mid', cross: 'mid', tenmetsu: 'mid', cho: 'mid', hoshi: 'mid', kurage: 'mid', himawari: 'mid', hachi: 'mid', heart: 'mid', wa: 'mid', niji: 'mid', tree: 'mid', pachi: 'mid', fan: 'none', niagara: 'taki', suichu: 'small' };
    var STY = { pachi: 'ぱちぱち', yanagi: 'しだれ', kamuro: 'しだれ', nishiki: 'しだれ', hachi: 'ぱちぱち', tenmetsu: 'ぱちぱち', senrin: 'ぱちぱち', cross: 'ぱちぱち' };
    // 空で ひらく玉
    function P(tb, ty, o) {
      o = o || {};
      var s = o.s != null ? o.s : lerp(0.55, 0.95, r()), sn = clamp((s - 0.45) / 0.55, 0, 1);
      var cz = o.h != null ? o.h + (r() - 0.5) * 3 : lerp(H0, H1, clamp(0.75 * sn + 0.25 * r(), 0, 1));
      var cx = o.x != null ? o.x : xAt(o.u != null ? o.u + (r() - 0.5) * 0.03 : r());
      var cy = lerp(pl['ひらく場所のy'][0], pl['ひらく場所のy'][1], r());
      var lx = clamp(lerp(SX, cx, 0.5) + (r() - 0.5) * 6, SX + LW[0], SX + LW[1]);
      var c = o.c || ['kin', 'shiro'], sh = {
        x2: 1, tb: tb, rise: 2.1 + cz / 100 * 1.1, lx: lx, ly: SY + (r() - 0.5) * 2, lz: LZ, cx: cx, cy: cy, cz: cz, type: ty, sz: s, big: o.big || 1,
        c1: C(c[0]), c2: C(c[1] || c[0]), seed: Math.floor(r() * 1e6), nobori: !!o.nobori, futo: o.futo || 0, span: o.span || 0, o: o.o || null, snd: o.snd || SND[ty] || 'mid', sty: STY[ty] || ty
      };
      if (o.ch) { sh.c3 = C(o.ch[0]); sh.tc = o.ch[1] || 1.3; }
      out.push(sh); return sh;
    }
    // 船(打ち上げ場所)から 出るもの: 彗星の扇・ナイアガラ・水中花火
    function G(tb, ty, o) {
      o = o || {};
      var c = o.c || ['kin', 'shiro'], lx = o.x != null ? o.x : SX + lerp(LW[0] + 3, LW[1] - 3, o.u != null ? o.u : r());
      var sh = { x2: 1, ground: 1, tb: tb, rise: 0, lx: lx, ly: SY, lz: LZ, cx: lx, cy: SY, cz: LZ, type: ty, sz: o.s != null ? o.s : 0.5, big: o.big || 1, futo: o.futo || 0,
        c1: C(c[0]), c2: C(c[1] || c[0]), seed: Math.floor(r() * 1e6), o: o.o || {}, span: o.span || 0, snd: o.snd || SND[ty] || 'none', sty: ty };
      if (ty === 'suichu') { sh.cy = SY + 6.5 + r() * 3; sh.cz = 0.3; sh.sz = o.s != null ? o.s : 0.45; }
      if (ty === 'niagara') { sh.cx = (NG['x'][0] + NG['x'][1]) / 2; sh.cy = NG['y']; sh.cz = NG['高さ']; sh.sz = 0.3; sh.o.x0 = NG['x'][0]; sh.o.x1 = NG['x'][1]; }
      out.push(sh); return sh;
    }
    // 絵の玉(hanabi_dejitaru.js)。o.g = 船から じかに(のぼる玉なし)
    function D(tb, k, o) {
      var g = !!o.g, cx = o.x != null ? o.x : (g || o.u == null ? SX : xAt(o.u)), h = o.h || LZ, R0 = o.R || 40, KR = o.K || 1, w = k === 'ryu' ? (36 + (o.S || 1) * 7) * KR : k === 'tsuru' ? 58 * Math.max(1, R0 / 1.8) : k === 'nuno' ? R0 * 1.15 : R0, ce = o.c || ['kin', 'shiro'], q = {}, m;
      for (m in o) q[m] = o[m]; q.k = k;
      var z0 = k === 'ryu' || k === 'hashira' || k === 'fuji' ? -4 : k === 'kane' ? -R0 * 1.4 : k === 'moji' ? -R0 * 0.8 : k === 'tsuru' ? -9 * Math.max(1.5, R0) : k === 'taki' ? 2 - h : k === 'houou' ? 4 - h : k === 'nuno' ? -R0 * 0.8 : -R0, z1 = k === 'ryu' ? 104 * KR * (o.hk || 1) + (o.S || 1) * 6 * KR : k === 'taki' ? 3 : k === 'houou' ? R0 * 0.85 : k === 'hashira' ? 54 * KR : k === 'fuji' ? R0 : k === 'kane' ? 6 : k === 'moji' ? R0 * 0.8 : k === 'tsuru' ? 10 * Math.max(1.6, R0) : k === 'nuno' ? R0 * 0.8 : R0;
      if (o.ex === 2 && k !== 'ryu') { w += R0 > 95 ? 26 : R0 > 70 ? 14 : 9; z1 += R0 > 95 ? 14 : 7; }
      var sh = { x2: 1, tb: tb, rise: g ? 0 : 2.1 + h / 100 * 1.1, ground: g ? 1 : 0, lx: g ? cx : clamp(lerp(SX, cx, 0.5), SX + LW[0], SX + LW[1]), ly: SY, lz: LZ, cx: cx, cy: o.y || -728, cz: k === 'ryu' ? LZ - 2 : h, type: 'dj', sz: clamp(R0 / 45, 0.4, 1), big: 1,
        c1: C(ce[0]), c2: C(ce[1] || ce[0]), seed: Math.floor(r() * 1e6), o: q, snd: o.snd || 'big', sty: 'きく', span: Math.max(0, (o.life || 8) - 5), hiro: { life: o.life || 8, x0: -w, x1: w, z0: z0, z1: z1, yo: k === 'ryu' ? 1 : 0 } };
      out.push(sh); return sh;
    }
    function rr(a, b) { return lerp(a, b, r()); }
    function pick(a) { return a[Math.floor(r() * a.length)]; }
    // 左から右へ(dir=-1 で 右から左)、t0 から len 秒で n 発
    function sweep(t0, len, n, dir, fn) { for (var i = 0; i < n; i++) { var u = (i + 0.5) / n; fn(t0 + len * i / Math.max(1, n - 1) + (r() - 0.5) * 0.25, dir > 0 ? u : 1 - u, i); } }

    var B = {
      // 1 はじまりの灯
      hajimari: [function (t) {
        P(t + 1.0, 'kiku', { u: 0.5, s: 0.85, c: ['kin', 'kin'], nobori: 1 });
        P(t + 7.5, 'kiku', { u: 0.32, s: 0.8, c: ['shiro', 'kin'], ch: ['kin', 1.7], nobori: 1 });
        P(t + 13.0, 'kiku', { u: 0.68, s: 0.8, c: ['shiro', 'kin'], ch: ['kin', 1.7], nobori: 1 });
        P(t + 18.5, 'kamuro', { u: 0.5, s: 0.9 });
        P(t + 24.0, 'yae', { u: 0.42, s: 0.85, c: ['kin', 'shiro'], ch: ['shiro', 1.5] });
        P(t + 26.5, 'yae', { u: 0.58, s: 0.85, c: ['kin', 'shiro'], ch: ['shiro', 1.5] });
        [4, 10.5, 16, 21.5].forEach(function (d, q) { P(t + d, 'kamuro', { u: q % 2 ? 0.7 : 0.3, s: 0.5, h: 42 }); });
      }, function (t, L) {
        sweep(t + 0.5, 11, 9, 1, function (tb, u, i) { P(tb, i % 2 ? 'kamuro' : 'kiku', { u: u, s: rr(0.7, 0.9), c: ['kin', 'shiro'] }); });
        for (var k = 0; k < 8; k++) P(t + 13 + k * 1.5, 'yae', { u: k % 2 ? rr(0.6, 0.85) : rr(0.15, 0.4), s: rr(0.75, 0.95), c: [pick(['kin', 'shiro']), 'kin'], ch: [pick(['shiro', 'kin', 'beni']), 1.5] });
        P(t + L - 3, 'kamuro', { u: 0.2, s: 0.95 }); P(t + L - 2.9, 'kamuro', { u: 0.8, s: 0.95 }); P(t + L - 2.6, 'kamuro', { u: 0.5, s: 1, h: 88 }); P(t + L - 2.6, 'rai', { u: 0.5, s: 0.9, h: 60 });
      }],
      // 2 海のゆりかご
      umi: [function (t) {
        for (var k = 0; k < 12; k++) G(t + 0.8 + k * 2.3 + rr(0, 0.5), 'suichu', { u: (k * 0.37) % 1, c: [pick(['sora', 'mizu', 'shiro']), 'shiro'] });
        P(t + 9, 'botan', { u: 0.35, s: 0.7, c: ['sora', 'shiro'], ch: ['mizu', 1.6] }); P(t + 19, 'botan', { u: 0.65, s: 0.7, c: ['mizu', 'shiro'], ch: ['sora', 1.6] });
        P(t + 26, 'yanagi', { u: 0.5, s: 0.8, c: ['sora', 'shiro'] });
      }, function (t, L) {
        sweep(t + 0.5, 6, 8, 1, function (tb, u) { P(tb, 'botan', { u: u, s: rr(0.6, 0.8), h: 58 + Math.sin(u * 6.28) * 10, c: [pick(['ao', 'sora', 'mizu']), 'shiro'] }); });
        G(t + 7, 'fan', { u: 0.5, c: ['sora'], o: { n: 7, a0: -45, a1: 45 } });
        sweep(t + 9, 6, 8, -1, function (tb, u) { P(tb, 'botan', { u: u, s: rr(0.6, 0.8), h: 58 + Math.sin(u * 6.28 + 2) * 10, c: [pick(['ao', 'sora', 'mizu']), 'shiro'] }); });
        G(t + 16, 'fan', { u: 0.2, c: ['mizu'], o: { n: 5, a0: -30, a1: 30 } }); G(t + 16.4, 'fan', { u: 0.8, c: ['mizu'], o: { n: 5, a0: -30, a1: 30 } });
        for (var k = 0; k < 6; k++) P(t + 18 + k * 1.3, 'kiku', { u: rr(0.15, 0.85), s: rr(0.75, 0.95), c: ['ao', 'shiro'], ch: ['mizu', 1.4] });
        for (k = 0; k < 6; k++) G(t + L - 4 + k * 0.25, 'suichu', { u: k / 5, s: 0.6, c: ['shiro', 'sora'] });
        P(t + L - 3, 'yae', { u: 0.5, s: 1, c: ['ao', 'shiro'], ch: ['shiro', 1.5] });
      }],
      // 3 桜の雨
      sakura: [function (t) {
        for (var k = 0; k < 7; k++) P(t + 1 + k * 4 + rr(0, 0.8), 'senrin', { u: rr(0.2, 0.8), s: rr(0.6, 0.8), c: ['sakura', 'shiro'] });
        P(t + 14, 'yanagi', { u: 0.3, s: 0.8, c: ['momo', 'sakura'] }); P(t + 24, 'yanagi', { u: 0.7, s: 0.8, c: ['momo', 'sakura'] });
        [3, 9, 17, 27].forEach(function (d) { P(t + d, 'botan', { u: rr(0.15, 0.85), s: 0.45, h: rr(38, 48), c: ['sakura', 'shiro'] }); });
      }, function (t, L) {
        for (var k = 0; k < 10; k++) P(t + 0.5 + k * 1.4, 'yae', { u: k % 2 ? rr(0.55, 0.85) : rr(0.15, 0.45), s: rr(0.7, 0.95), c: ['momo', 'shiro'], ch: ['shiro', 1.5] });
        for (k = 0; k < 8; k++) P(t + 6 + k * 1.6, 'senrin', { u: rr(0.1, 0.9), s: rr(0.6, 0.85), c: [pick(['sakura', 'momo']), 'shiro'] });
        for (k = 0; k < 4; k++) P(t + 19 + k * 0.9, 'tenmetsu', { u: rr(0.2, 0.8), s: 0.6, c: ['shiro', 'shiro'] });
        P(t + L - 4, 'senrin', { u: 0.2, s: 0.95, c: ['sakura', 'shiro'] }); P(t + L - 3.8, 'senrin', { u: 0.8, s: 0.95, c: ['sakura', 'shiro'] }); P(t + L - 3.5, 'senrin', { u: 0.5, s: 1, h: 88, c: ['momo', 'shiro'] });
        sweep(t + L - 3.2, 1.2, 5, 1, function (tb, u) { P(tb, 'yanagi', { u: u, s: 0.75, h: 70, c: ['momo', 'sakura'] }); });
      }],
      // 4 ひまわり畑
      himawari: [function (t) {
        for (var k = 0; k < 5; k++) P(t + 1 + k * 5.8, 'himawari', { u: [0.5, 0.3, 0.7, 0.4, 0.6][k], s: rr(0.75, 0.9), c: ['ki', 'cha'], nobori: 1 });
        for (k = 0; k < 5; k++) P(t + 4 + k * 5.8, 'kiku', { u: rr(0.15, 0.85), s: 0.45, h: rr(36, 44), c: ['ki', 'kin'] });
      }, function (t, L) {
        sweep(t + 0.5, 9, 8, 1, function (tb, u) { P(tb, 'himawari', { u: u, s: rr(0.6, 0.75), h: 52, c: ['ki', 'cha'] }); });
        sweep(t + 5, 9, 6, -1, function (tb, u) { P(tb, 'himawari', { u: u, s: rr(0.75, 0.9), h: 80, c: ['ki', 'dai'] }); });
        for (var k = 0; k < 5; k++) P(t + 15 + k * 1.6, 'kamuro', { u: rr(0.15, 0.85), s: rr(0.7, 0.85), h: 60 });
        for (k = 0; k < 5; k++) P(t + L - 4 + k * 0.15, 'himawari', { u: k / 4, s: 0.9, h: 72 + (k % 2) * 10, c: ['ki', 'cha'] });
      }],
      // 5 星のうまれる場所(宇宙)
      hoshi: [function (t) {
        for (var k = 0; k < 11; k++) P(t + 0.8 + k * 2.6 + rr(0, 0.6), 'tenmetsu', { u: rr(0.05, 0.95), s: rr(0.45, 0.6), h: rr(60, 95), c: [pick(['shiro', 'gin', 'sora']), 'shiro'] });
        P(t + 8, 'kiku', { u: 0.4, s: 0.8, c: ['ao', 'gin'], ch: ['murasaki', 1.8] }); P(t + 18, 'kiku', { u: 0.62, s: 0.8, c: ['murasaki', 'gin'], ch: ['ao', 1.8] });
        P(t + 26, 'dosei', { u: 0.5, s: 0.85, c: ['fuji', 'ki'] });
      }, function (t, L) {
        for (var k = 0; k < 6; k++) P(t + 0.5 + k * 3.2, 'dosei', { u: [0.25, 0.7, 0.45, 0.85, 0.15, 0.55][k], s: rr(0.75, 0.95), c: [pick(['fuji', 'sora', 'murasaki']), pick(['ki', 'kin', 'shiro'])] });
        for (k = 0; k < 7; k++) P(t + 2 + k * 2.6, 'yae', { u: rr(0.1, 0.9), s: rr(0.7, 0.9), c: [pick(['ao', 'murasaki']), 'gin'], ch: [pick(['shiro', 'sora']), 1.5] });
        for (k = 0; k < 8; k++) P(t + 6 + k * 2.2, 'tenmetsu', { u: rr(0.05, 0.95), s: 0.55, h: rr(70, 100), c: ['gin', 'shiro'] });
        P(t + L - 3, 'dosei', { u: 0.5, s: 1, h: 85, big: 1.2, c: ['murasaki', 'kin'] });
        for (k = 0; k < 6; k++) P(t + L - 3.3 + k * 0.1, 'tenmetsu', { u: k / 5, s: 0.6, h: 62, c: ['shiro', 'shiro'] });
      }],
      // 6 流れ星
      nagare: [function (t) {
        for (var k = 0; k < 11; k++) { var d = k % 2 ? 1 : -1; G(t + 0.8 + k * 2.6, 'fan', { u: d > 0 ? 0.15 : 0.85, c: [pick(['gin', 'shiro', 'sora'])], o: { n: 1 + (k % 3 === 0 ? 1 : 0), a0: d * 38, a1: d * 46, v: 62, life: 3.4, tl: 1 } }); }
        P(t + 12, 'kiku', { u: 0.5, s: 0.75, c: ['gin', 'shiro'] }); P(t + 24, 'cross', { u: 0.4, s: 0.8, c: ['kin', 'shiro'] });
      }, function (t, L) {
        for (var k = 0; k < 9; k++) P(t + 0.5 + k * 1.8, 'cross', { u: rr(0.1, 0.9), s: rr(0.7, 0.9), c: [pick(['kin', 'gin']), pick(['shiro', 'sora'])] });
        for (k = 0; k < 5; k++) G(t + 2 + k * 3.4, 'fan', { u: (k * 0.31 + 0.1) % 1, c: [pick(['gin', 'sora', 'kin'])], o: { n: 7, a0: -50, a1: 50, v: 58, pop: 1 } });
        for (k = 0; k < 4; k++) G(t + L - 5 + k * 0.4, 'fan', { u: k / 3, c: ['gin'], o: { n: 6, a0: -40 + k * 10, a1: 40 + k * 10, v: 64, tl: 1 } });
        for (k = 0; k < 3; k++) P(t + L - 3 + k * 0.3, 'cross', { u: 0.25 + k * 0.25, s: 0.95, c: ['kin', 'shiro'] });
      }],
      // 7 オーロラ
      aurora: [function (t) {
        for (var k = 0; k < 7; k++) P(t + 1 + k * 4.2, 'yanagi', { u: [0.3, 0.7, 0.5, 0.2, 0.8, 0.4, 0.6][k], s: rr(0.8, 0.95), h: rr(78, 92), c: [k % 2 ? 'murasaki' : 'midori', 'mizu'] });
      }, function (t, L) {
        sweep(t + 0.5, 12, 10, 1, function (tb, u) { P(tb, 'yanagi', { u: u, s: rr(0.8, 0.95), h: rr(80, 95), c: ['midori', 'mizu'], ch: ['murasaki', 2.2] }); });
        for (var k = 0; k < 6; k++) P(t + 13 + k * 1.8, 'yae', { u: rr(0.15, 0.85), s: rr(0.7, 0.9), c: ['midori', 'shiro'], ch: ['murasaki', 1.5] });
        sweep(t + L - 5, 2, 7, -1, function (tb, u) { P(tb, 'yanagi', { u: u, s: 0.95, h: 90, c: ['mizu', 'midori'], ch: ['fuji', 2.0] }); });
      }],
      // 8 蛍の川
      hotaru: [function (t) {
        for (var k = 0; k < 13; k++) P(t + 0.8 + k * 2.1 + rr(0, 0.5), 'tenmetsu', { u: rr(0.1, 0.9), s: 0.45, h: rr(32, 48), c: [pick(['wakaba', 'midori']), 'wakaba'], o: { hotaru: 1 } });
        for (k = 0; k < 6; k++) G(t + 3 + k * 4.4, 'suichu', { u: rr(0, 1), s: 0.35, c: ['wakaba', 'ki'] });
      }, function (t, L) {
        for (var k = 0; k < 10; k++) P(t + 0.5 + k * 1.5, 'hachi', { u: rr(0.1, 0.9), s: rr(0.6, 0.8), c: [pick(['kin', 'wakaba']), 'shiro'] });
        sweep(t + 8, 10, 8, 1, function (tb, u) { P(tb, 'kamuro', { u: u, s: rr(0.6, 0.75), h: 48 }); });
        for (k = 0; k < 8; k++) P(t + 16 + k * 1.2, 'tenmetsu', { u: rr(0.1, 0.9), s: 0.6, h: rr(55, 75), c: ['wakaba', 'shiro'] });
        for (k = 0; k < 5; k++) P(t + L - 3.5 + k * 0.2, 'kamuro', { u: k / 4, s: 0.85, h: 70 });
      }],
      // 9 オブラ・エテルナ ── 終わらない工事(光の塔が 1段ずつ 積み上がる)
      obra: [function (t) {
        var HS = [30, 41, 52, 63, 74, 85, 96];
        for (var k = 0; k < 7; k++) {
          P(t + 1 + k * 3.8, k % 3 === 2 ? 'tenmetsu' : (k % 2 ? 'wa' : 'botan'), { u: 0.5, s: 0.5 + k * 0.05, h: HS[k], c: ['kin', 'shiro'], o: { flat: 1 } });
          G(t + 0.4 + k * 3.8, 'fan', { u: 0.5, c: ['kin'], o: { n: 3, a0: -12, a1: 12, v: 36 + k * 3 } });
        }
      }, function (t, L) {
        for (var k = 0; k < 6; k++) { P(t + 0.5 + k * 0.9, 'botan', { u: 0.2, s: 0.55, h: 35 + k * 11, c: ['kin', 'shiro'] }); P(t + 0.8 + k * 0.9, 'botan', { u: 0.8, s: 0.55, h: 35 + k * 11, c: ['kin', 'shiro'] }); }
        P(t + 7, 'kamuro', { u: 0.5, s: 1, h: 100, big: 1.15 });
        for (k = 0; k < 5; k++) G(t + 9 + k * 1.6, 'fan', { u: k / 4, c: ['kin'], o: { n: 5, a0: -25, a1: 25, v: 55, pop: 1 } });
        for (k = 0; k < 8; k++) P(t + 12 + k * 1.4, 'yae', { u: rr(0.1, 0.9), s: rr(0.75, 0.95), c: ['kin', 'shiro'], ch: [pick(['shiro', 'beni', 'sora']), 1.5] });
        P(t + L - 3.5, 'kamuro', { u: 0.2, s: 0.95 }); P(t + L - 3.5, 'kamuro', { u: 0.8, s: 0.95 }); P(t + L - 3.2, 'hoshi', { u: 0.5, s: 1, h: 98, c: ['kin', 'shiro'] }); P(t + L - 3.0, 'kamuro', { u: 0.5, s: 1, h: 78 });
      }],
      // 10 仲間がつどう
      nakama: [function (t) {
        var CC = ['aka', 'ki', 'midori', 'ao', 'murasaki', 'momo', 'dai', 'mizu'];
        for (var k = 0; k < 10; k++) { var u = 0.04 + k * 0.045; P(t + 1 + k * 2.6, 'botan', { u: u, s: 0.55, c: [CC[k % 8], 'shiro'] }); P(t + 1.3 + k * 2.6, 'botan', { u: 1 - u, s: 0.55, c: [CC[(k + 3) % 8], 'shiro'] }); }
      }, function (t, L) {
        var CC = ['aka', 'ki', 'midori', 'ao', 'murasaki', 'momo', 'dai', 'mizu'], k;
        for (k = 0; k < 8; k++) { var a = k / 8 * 6.2832; P(t + 1, 'botan', { x: xAt(0.5) + Math.cos(a) * 38, h: 68 + Math.sin(a) * 22, s: 0.5, c: [CC[k], 'shiro'] }); }
        P(t + 1.6, xmas ? 'tree' : 'heart', { u: 0.5, s: 0.9, h: 68, c: xmas ? ['midori', 'kin'] : ['beni', 'shiro'] });
        for (k = 0; k < 12; k++) P(t + 6 + k * 1.2, k % 3 ? 'botan' : 'yae', { u: rr(0.1, 0.9), s: rr(0.65, 0.9), c: [CC[k % 8], 'shiro'], ch: k % 3 ? null : [CC[(k + 4) % 8], 1.5] });
        if (xmas) { P(t + 14, 'tree', { u: 0.25, s: 0.8 , c: ['midori', 'kin'] }); P(t + 16, 'tree', { u: 0.75, s: 0.8, c: ['midori', 'kin'] }); }
        for (k = 0; k < 7; k++) P(t + L - 4 + k * 0.12, 'botan', { u: k / 6, s: 0.85, h: 70, c: [CC[k], 'shiro'] });
        P(t + L - 2.8, 'tenmetsu', { u: 0.5, s: 1, h: 90, c: ['shiro', 'shiro'] });
      }],
      // 11 銀の月夜(2026-12-25 もとは「雪の夜」。ノブさん「花火なのか 雪なのか 星なのか 分からない」→ 白い点滅が ゆっくり 落ちる玉を やめて、丸く ひらく 銀の花に)
      yuki: [function (t) {
        for (var k = 0; k < 7; k++) P(t + 1 + k * 4 + rr(0, 0.6), k % 2 ? 'yanagi' : 'senrin', { u: rr(0.2, 0.8), s: rr(0.7, 0.85), c: ['gin', 'shiro'] });
        for (k = 0; k < 5; k++) P(t + 3 + k * 5.5, 'botan', { u: rr(0.1, 0.9), s: 0.45, h: rr(40, 55), c: ['gin', 'sora'] });
      }, function (t, L) {
        for (var k = 0; k < 10; k++) P(t + 0.5 + k * 1.5, 'kiku', { u: rr(0.1, 0.9), s: rr(0.7, 0.9), c: ['gin', 'shiro'], ch: xmas && k % 3 === 0 ? [pick(['aka', 'midori']), 1.6] : null });
        for (k = 0; k < 6; k++) P(t + 6 + k * 2.4, 'yae', { u: rr(0.1, 0.9), s: 0.7, c: ['gin', 'shiro'], ch: ['sora', 1.5] });
        for (k = 0; k < 4; k++) P(t + 15 + k * 2.5, 'rai', { u: rr(0.2, 0.8), s: 0.8, h: rr(45, 60) });
        for (k = 0; k < 3; k++) P(t + L - 3.4 + k * 0.2, 'kamuro', { u: 0.2 + k * 0.3, s: 0.95, c: ['gin', 'shiro'] });
        P(t + L - 3, 'kiku', { u: 0.5, s: 1, h: 60, c: ['gin', 'sora'] });
      }],
      // 12 和火 ── 花火師の心
      wabi: [function (t) {
        for (var k = 0; k < 5; k++) P(t + 1.2 + k * 5.8, 'kiku', { u: [0.5, 0.35, 0.65, 0.45, 0.55][k], s: rr(0.75, 0.9), c: ['wabi', 'wabi'], o: { wabi: 1 } });
        for (k = 0; k < 4; k++) P(t + 4.2 + k * 5.8, 'kiku', { u: rr(0.2, 0.8), s: 0.5, h: rr(42, 50), c: ['wabi', 'wabi'], o: { wabi: 1 } });
      }, function (t, L) {
        P(t + 2, 'yae', { u: 0.5, s: 1, h: 92, big: 1.4, c: ['kin', 'shiro'], ch: ['beni', 1.7] });
        P(t + 9, 'kamuro', { u: 0.5, s: 1, h: 95, big: 1.35 });
        P(t + 16, 'kiku', { u: 0.3, s: 1, h: 86, big: 1.2, c: ['shiro', 'kin'], ch: ['sora', 1.8] }); P(t + 17.5, 'kiku', { u: 0.7, s: 1, h: 86, big: 1.2, c: ['shiro', 'kin'], ch: ['midori', 1.8] });
        P(t + L - 4, 'yae', { u: 0.5, s: 1, h: 94, big: 1.45, c: ['kin', 'shiro'], ch: ['shiro', 1.6] }); P(t + L - 3.7, 'rai', { u: 0.5, s: 1, h: 60 });
      }],
      // 13 大切な人へ
      taisetsu: [function (t) {
        for (var k = 0; k < 6; k++) P(t + 1 + k * 4.8, 'heart', { u: [0.5, 0.3, 0.7, 0.45, 0.6, 0.5][k], s: rr(0.75, 0.9), c: [pick(['beni', 'momo']), 'shiro'] });
        for (k = 0; k < 5; k++) P(t + 3.4 + k * 4.8, 'botan', { u: rr(0.15, 0.85), s: 0.45, h: rr(38, 48), c: [pick(['momo', 'sakura']), 'shiro'] });
      }, function (t, L) {
        for (var k = 0; k < 8; k++) P(t + 0.5 + k * 1.8, 'heart', { u: rr(0.1, 0.9), s: rr(0.7, 0.95), c: [pick(['beni', 'momo', 'aka']), 'shiro'] });
        for (k = 0; k < 8; k++) P(t + 1.2 + k * 2, 'yae', { u: rr(0.1, 0.9), s: rr(0.7, 0.9), c: ['momo', 'shiro'], ch: ['beni', 1.5] });
        for (k = 0; k < 4; k++) P(t + 16 + k * 2, 'senrin', { u: rr(0.15, 0.85), s: 0.8, c: ['aka', 'momo'] });
        P(t + L - 3.4, 'heart', { u: 0.2, s: 0.9 , c: ['momo', 'shiro'] }); P(t + L - 3.3, 'heart', { u: 0.8, s: 0.9, c: ['momo', 'shiro'] }); P(t + L - 3.0, 'heart', { u: 0.5, s: 1, h: 85, big: 1.2, c: ['beni', 'shiro'] });
      }],
      // 14 蝶の舞
      cho: [function (t) {
        var CC = [['ki', 'ao'], ['momo', 'murasaki'], ['mizu', 'ki'], ['dai', 'fuji'], ['midori', 'momo'], ['sora', 'kin']];
        for (var k = 0; k < 6; k++) P(t + 1 + k * 4.7, 'cho', { u: rr(0.2, 0.8), s: rr(0.75, 0.9), c: CC[k] });
        for (k = 0; k < 4; k++) P(t + 3.5 + k * 6, 'senrin', { u: rr(0.15, 0.85), s: 0.5, h: rr(42, 52), c: [pick(['ki', 'fuji', 'mizu']), 'shiro'] });
      }, function (t, L) {
        var CC = [['ki', 'ao'], ['momo', 'murasaki'], ['mizu', 'ki'], ['dai', 'fuji'], ['midori', 'momo'], ['sora', 'kin']];
        for (var k = 0; k < 10; k++) P(t + 0.5 + k * 1.7, 'cho', { u: rr(0.08, 0.92), s: rr(0.7, 0.95), c: CC[k % 6] });
        for (k = 0; k < 6; k++) P(t + 2 + k * 2.6, 'hachi', { u: rr(0.1, 0.9), s: 0.7, c: [pick(['ki', 'kin']), 'shiro'] });
        for (k = 0; k < 4; k++) P(t + 9 + k * 2.4, 'wa', { u: rr(0.2, 0.8), s: 0.8, c: [pick(['fuji', 'sora']), 'shiro'] });
        P(t + L - 3.3, 'cho', { u: 0.2, s: 0.95, c: CC[0] }); P(t + L - 3.2, 'cho', { u: 0.8, s: 0.95, c: CC[1] }); P(t + L - 3, 'cho', { u: 0.5, s: 1, h: 86, big: 1.2, c: CC[2] });
      }],
      // 15 祭り太鼓
      taiko: [function (t) {
        var k = 0, tt = t + 1;
        while (tt < t + 29) { var ph = k % 4; if (ph !== 3) P(tt, 'botan', { u: k % 2 ? 0.32 : 0.68, s: 0.5, h: 48, c: [pick(['aka', 'kin', 'dai']), 'shiro'] }); tt += ph === 2 ? 0.5 : 1.0; k++; }
      }, function (t, L) {
        var k = 0, tt = t + 0.3;
        while (tt < t + L - 4) { if (k % 4 === 0) P(tt, 'rai', { u: rr(0.3, 0.7), s: 0.8, h: rr(50, 62) }); else P(tt, 'botan', { u: (k * 0.29) % 1, s: rr(0.5, 0.7), h: rr(48, 70), c: [pick(['aka', 'kin', 'dai', 'ki']), 'shiro'] }); if (k % 8 === 4) G(tt, 'fan', { u: (k * 0.17) % 1, c: ['kin'], o: { n: 5, a0: -30, a1: 30, v: 50 } }); tt += 0.5; k++; }
        for (k = 0; k < 5; k++) P(t + L - 3.6 + k * 0.25, 'rai', { u: 0.2 + k * 0.15, s: 1, h: 58 });
        P(t + L - 2.4, 'kiku', { u: 0.5, s: 1, h: 85, c: ['aka', 'kin'], ch: ['kin', 1.4] });
      }],
      // 16 光の滝(ナイアガラ)
      taki: [function (t, L) {
        G(t + 1, 'niagara', { span: 2 * L - 6, c: ['kin'] });
        P(t + 12, 'kamuro', { u: 0.4, s: 0.85 }); P(t + 22, 'kamuro', { u: 0.6, s: 0.85 });
      }, function (t, L) {
        sweep(t + 0.5, 12, 8, 1, function (tb, u) { P(tb, 'yanagi', { u: u, s: rr(0.75, 0.9), h: rr(70, 86), c: ['kin', 'kin'] }); });
        for (var k = 0; k < 8; k++) P(t + 13 + k * 1.3, 'kamuro', { u: rr(0.1, 0.9), s: rr(0.75, 0.95), h: rr(75, 95) });
        P(t + L - 3.5, 'kamuro', { u: 0.2, s: 1 }); P(t + L - 3.4, 'kamuro', { u: 0.8, s: 1 }); P(t + L - 3.2, 'yashi', { u: 0.5, s: 1, h: 90 });
      }],
      // 17 虹のかけ橋
      niji: [function (t) {
        var NN = ['aka', 'dai', 'ki', 'midori', 'mizu', 'ao', 'murasaki'];
        for (var k = 0; k < 7; k++) P(t + 1 + k * 3.9, 'botan', { u: 0.2 + k * 0.1, s: 0.7, c: [NN[k], NN[k]] });
        for (k = 0; k < 3; k++) P(t + 5 + k * 8, 'tenmetsu', { u: rr(0.1, 0.9), s: 0.45, h: rr(40, 50), c: ['shiro', 'shiro'] });
      }, function (t, L) {
        P(t + 1, 'niji', { u: 0.5, s: 0.95, h: 60 });
        sweep(t + 4, 8, 7, 1, function (tb, u, i) { P(tb, 'botan', { u: u, s: 0.7, c: [NIJI[i], 'shiro'] }); });
        G(t + 13, 'fan', { u: 0.5, o: { n: 7, a0: -55, a1: 55, v: 58, rainbow: 1 } });
        P(t + 16, 'niji', { u: 0.25, s: 0.8, h: 56 }); P(t + 17.5, 'niji', { u: 0.75, s: 0.8, h: 56 });
        sweep(t + 19, 6, 7, -1, function (tb, u, i) { P(tb, 'kiku', { u: u, s: 0.8, c: [NIJI[i], 'shiro'], ch: [NIJI[(i + 3) % 7], 1.5] }); });
        P(t + L - 3.4, 'niji', { u: 0.5, s: 1, h: 64, big: 1.2 }); P(t + L - 3, 'kamuro', { u: 0.5, s: 0.95, h: 92 });
      }],
      // 18 くらげの海
      kurage: [function (t) {
        for (var k = 0; k < 6; k++) P(t + 1 + k * 4.7, 'kurage', { u: rr(0.2, 0.8), s: rr(0.7, 0.85), h: rr(68, 82), c: [pick(['sora', 'fuji', 'mizu']), 'fuji'] });
        for (k = 0; k < 5; k++) G(t + 3 + k * 5, 'suichu', { u: rr(0, 1), s: 0.4, c: ['mizu', 'sora'] });
      }, function (t, L) {
        for (var k = 0; k < 7; k++) P(t + 0.5 + k * 2.2, 'kurage', { u: rr(0.1, 0.9), s: rr(0.75, 0.95), h: rr(70, 88), c: [pick(['sora', 'fuji', 'mizu', 'momo']), 'fuji'] });
        for (k = 0; k < 6; k++) P(t + 3 + k * 2.4, 'yae', { u: rr(0.15, 0.85), s: rr(0.7, 0.9), c: ['mizu', 'shiro'], ch: ['ao', 1.5] });
        for (k = 0; k < 10; k++) G(t + 14 + k * 0.9, 'suichu', { u: (k * 0.37) % 1, s: 0.55, c: [pick(['mizu', 'sora', 'shiro']), 'shiro'] });
        G(t + 18, 'fan', { u: 0.3, c: ['mizu'], o: { n: 5, a0: -30, a1: 30 } }); G(t + 18.6, 'fan', { u: 0.7, c: ['mizu'], o: { n: 5, a0: -30, a1: 30 } });
        P(t + L - 3.2, 'kurage', { u: 0.5, s: 1, h: 88, big: 1.25, c: ['fuji', 'mizu'] });
      }],
      // 19 錦の夜空
      nishiki: [function (t) {
        for (var k = 0; k < 4; k++) P(t + 1.5 + k * 7, 'kamuro', { u: [0.5, 0.3, 0.7, 0.5][k], s: 1, h: rr(86, 96), big: 1.2 });
        P(t + 25, 'yashi', { u: 0.5, s: 0.9 });
      }, function (t, L) {
        sweep(t + 0.5, 20, 14, 1, function (tb, u, i) { P(tb, i % 4 === 3 ? 'yashi' : 'kamuro', { u: u, s: rr(0.8, 1), h: rr(72, 95) }); });
        sweep(t + 6, 16, 10, -1, function (tb, u) { P(tb, 'kamuro', { u: u, s: rr(0.6, 0.8), h: rr(50, 62) }); });
        for (var k = 0; k < 7; k++) P(t + L - 4 + k * 0.15, 'kamuro', { u: k / 6, s: 1, h: 88 });
      }],
      // 20 永遠へ
      eien: [function (t, L) {
        P(t + 2, 'yae', { u: 0.5, s: 0.95, c: ['shiro', 'gin'], ch: ['kin', 1.8] });
        P(t + 9, 'yae', { u: 0.35, s: 0.95, c: ['shiro', 'gin'], ch: ['sora', 1.8] });
        P(t + 16, 'yae', { u: 0.65, s: 0.95, c: ['shiro', 'gin'], ch: ['beni', 1.8] });
        for (var k = 0; k < 10; k++) P(t + 21 + k * (8 / 10) * (1 - k * 0.04), pick(['botan', 'kiku']), { u: rr(0.1, 0.9), s: rr(0.6, 0.85), c: [pick(['kin', 'shiro', 'beni', 'sora', 'midori']), 'shiro'] });
      }, function (t, L) {
        var end = t + L - 3, k, tt;
        for (k = 0; k < 6; k++) G(t + 0.5 + k * 3, 'fan', { u: (k * 0.41) % 1, c: [pick(['kin', 'gin'])], o: { n: 7, a0: -50, a1: 50, v: 60, pop: 1 } });
        for (tt = t + 0.3, k = 0; tt < end - 7; tt += rr(0.45, 0.75), k++) {
          var ty = ['yae', 'botan', 'kiku', 'cross', 'botan', 'tenmetsu', 'yae', 'senrin'][k % 8];
          P(tt, ty, { u: rr(0.05, 0.95), s: rr(0.6, 0.95), c: [pick(['kin', 'shiro', 'beni', 'sora', 'midori', 'murasaki']), 'shiro'], ch: ty === 'yae' ? [pick(['shiro', 'kin', 'sora']), 1.5] : null });
        }
        for (k = 0; k < 6; k++) P(end - 7 + k * 0.5, 'tenmetsu', { u: k / 5, s: 0.85, h: 70, c: ['shiro', 'shiro'] });
        for (k = 0; k < 5; k++) P(end - 4 + k * 0.18, 'kamuro', { u: k / 4, s: 1, h: 86 });
        for (k = 0; k < 3; k++) P(end - 3.4 + k * 0.4, 'rai', { u: 0.3 + k * 0.2, s: 1, h: 60 });
        P(end - 1.5, 'yae', { u: 0.5, s: 1, h: 96, big: 1.45, c: ['kin', 'shiro'], ch: ['shiro', 1.8] });
        P(end - 0.2, 'kamuro', { u: 0.5, s: 1, h: 80, big: 1.3 });
      }]
    };

    // どの景を 流すか: 20分なら 全部(順番どおり)。短い花火大会は はじまり+いくつか+永遠へ(毎回 ちがう 組み合わせ)
    var n = Math.max(3, Math.round(dur / 60)), idx = [], i;
    var ST = DJ ? DJ.star({ P: P, G: G, D: D, rr: rr, pick: pick, sweep: sweep, toki: toki, nen: X.nen }) : {};
    if (n >= KL.length) { for (i = 0; i < KL.length; i++) idx.push(i); }
    else if (DJ) {          // 短い花火大会: 幕を いくつか えらぶ(さいごは かならず グランドフィナーレ)。お正月 0:00 は「ゆく年 くる年」から
      var ix = function (k) { for (var q = 0; q < KL.length; q++) if (KL[q].key === k) return q; return 0; }, sm = ['mangekyo', 'ryu', 'hana', 'taki', 'ginga', 'hinotori', 'taiko']; shuf(sm);
      idx = (kind === 'special' ? ['yukutoshi', 'ryu', 'mangekyo', 'hinotori', 'ginga', 'taiko'] : ['maku'].concat(sm)).slice(0, n - 1).concat(['grand']).map(ix);
    }
    else {
      var mid = []; for (i = 1; i < SCENES.length - 1; i++) mid.push(i);
      if (xmas || kind === 'special') { mid = [9, 10, 12].concat(mid.filter(function (q) { return [9, 10, 12].indexOf(q) < 0; })); var head = mid.slice(0, 3), rest = mid.slice(3); shuf(rest); mid = head.concat(rest); }
      else shuf(mid);
      idx = [0].concat(mid.slice(0, n - 2).sort(function (a, b) { return a - b; })).concat([SCENES.length - 1]);
    }
    function shuf(a) { for (var k = a.length - 1; k > 0; k--) { var q = Math.floor(r() * (k + 1)), tmp = a[k]; a[k] = a[q]; a[q] = tmp; } }
    // 2026-12-20 ノブさん「20分のあとに30秒。20景の いちばん すごいやつを 全部まとめて、下も上も。最後に びっくりするぐらい 大きいのを1発(三尺玉)で 終わり」
    var GF = !DJ && dur >= 1230 ? dur - 50 : 0, main = GF || dur;
    var L = (main - 4) / idx.length, h = L / 2, scenes = [];
    idx.forEach(function (si, j) {
      var sc = KL[si], t0 = 2.5 + j * L;
      scenes.push({ t0: t0, t1: t0 + L, no: j + 1, name: sc.name, sub: sc.sub, key: sc.key, label: sc.label, star: sc.star, fin: sc.fin });
      if (ST[sc.key]) { ST[sc.key](t0, L); return; }
      var f = B[sc.key]; if (!f) return;
      f[0](t0, h); f[1](t0 + h, h);
      fill(t0 + 0.5, t0 + h, 4.2, false); fill(t0 + h, t0 + L - 2.5, 1.9, true);
    });
    // グランドフィナーレ(30秒)と 三尺玉
    function grand(t) {
      var k, tt, NN = ['aka', 'dai', 'ki', 'midori', 'ao', 'murasaki', 'momo'];
      scenes.push({ t0: t, t1: t + 30, no: 21, name: 'グランドフィナーレ', sub: '20の景が、ひとつに', key: 'grand', label: 'グランドフィナーレ' });
      scenes.push({ t0: t + 30, t1: dur, no: 22, name: '三尺玉', sub: 'さいごに、いちばん大きな花', key: 'sanjaku', label: '三尺玉' });
      // ---- 下: 船べりの ナイアガラ・海の 水中花火・扇の スターマイン(ずっと) ----
      G(t + 0.2, 'niagara', { span: 29 });
      for (k = 0; k < 18; k++) G(t + 0.6 + k * 1.6, 'suichu', { u: (k * 0.37) % 1, s: 0.55, c: [pick(['sora', 'mizu', 'kin', 'momo', 'shiro']), 'shiro'] });
      for (k = 0; k < 15; k++) G(t + 1 + k * 1.85, 'fan', { u: (k * 0.29 + 0.1) % 1, c: [pick(['kin', 'gin', 'momo', 'sora'])], o: { n: k > 9 ? 9 : 7, a0: -55, a1: 55, v: 58 + k, pop: 1, rainbow: k % 3 === 1 } });
      // ---- 0〜10秒: 20の景の 主役が 次々に(思い出の 行進) ----
      var parade = [
        ['kiku', ['kin', 'kin']], ['botan', ['sora', 'shiro']], ['senrin', ['sakura', 'shiro']], ['himawari', ['ki', 'cha']],
        ['tenmetsu', ['gin', 'shiro']], ['yanagi', ['gin', 'shiro']], ['yanagi', ['midori', 'murasaki']], ['tenmetsu', ['wakaba', 'ki'], { hotaru: 1 }],
        ['dosei', ['kin', 'beni']], ['wa', ['sora', 'kin']], ['kamuro', ['gin', 'gin']], ['kiku', ['wabi', 'wabi'], { wabi: 1 }],
        ['heart', ['beni', 'shiro']], ['cho', ['ki', 'momo']], ['rai', ['shiro', 'shiro']], ['yashi', ['kin', 'kin']],
        ['niji', ['shiro', 'shiro']], ['kurage', ['mizu', 'fuji']], ['yae', ['beni', 'kin']], ['kamuro', ['kin', 'kin']]];
      parade.forEach(function (q, i) { P(t + 0.4 + i * 0.5, q[0], { u: (i * 0.618 + 0.12) % 1, s: rr(0.7, 0.9), h: q[0] === 'niji' || q[0] === 'heart' || q[0] === 'cho' ? rr(62, 72) : rr(55, 88), c: q[1], o: q[2] || null, ch: q[0] === 'yae' ? ['shiro', 1.5] : null }); });
      // ---- 10〜22秒: 壁のような 連発(低い所も 高い所も) ----
      for (tt = t + 10, k = 0; tt < t + 22; tt += 0.3, k++) {
        var ty = ['botan', 'kiku', 'yae', 'senrin', 'botan', 'cross', 'kiku', 'tenmetsu'][k % 8];
        P(tt, ty, { u: (k * 0.381) % 1, s: rr(0.55, 0.85), h: k % 2 ? rr(36, 55) : rr(65, 92), c: [NN[k % 7], 'shiro'], ch: ty === 'yae' ? [pick(['shiro', 'kin', 'sora']), 1.4] : null });
        if (k % 5 === 2) P(tt + 0.1, 'kamuro', { u: ((k * 0.53) % 1), s: rr(0.85, 1), h: rr(85, 98) });
      }
      // ---- 22〜28秒: 頂点 ----
      for (tt = t + 22, k = 0; tt < t + 27; tt += 0.15, k++) P(tt, ['yae', 'botan', 'senrin', 'kiku', 'rai', 'botan'][k % 6], { u: (k * 0.618) % 1, s: rr(0.75, 1), h: rr(45, 95), c: [pick(['kin', 'shiro', 'beni', 'sora', 'midori', 'murasaki', 'momo']), 'shiro'], ch: k % 6 === 0 ? ['kin', 1.3] : null });
      for (k = 0; k < 9; k++) P(t + 27 + k * 0.06, 'kamuro', { u: k / 8, s: 1, h: 92 + (k % 2) * 6 });          // 金の 冠が 空いっぱいに 垂れる
      for (k = 0; k < 5; k++) P(t + 27.4 + k * 0.08, 'rai', { u: 0.1 + k * 0.2, s: 1, h: 58 });
      // ---- 最後: 静かになって ひと呼吸 → 三尺玉 ----
      var sj = P(t + 34, 'sanjaku', { x: (X0 + X1) / 2, s: 1, h: 112, c: ['kin', 'shiro'], snd: 'sanjaku' });
      sj.rise = 4.4; sj.lx = SX + (LW[0] + LW[1]) / 2; sj.span = 6; sj.sty = 'しだれ';
    }
    // すき間うめ: 前半は 4秒、後半は 2秒 以上 なにも 上がらない所に、その景の 色で 小さめの 玉を 足す(飽きさせない)
    function fill(a, b, gap, strong) {
      var inn = out.filter(function (q) { return q.tb >= a - 1 && q.tb < b; }).sort(function (x, y) { return x.tb - y.tb; });
      if (!inn.length) return;
      var ts = [a].concat(inn.map(function (q) { return q.tb; })).concat([b]), add = [];
      for (var k = 0; k < ts.length - 1; k++) {
        var g0 = ts[k], g1 = ts[k + 1];
        for (var tt = g0 + gap * 0.75; tt < g1 - gap * 0.4; tt += gap * rr(0.6, 0.85)) add.push(tt);
      }
      add.forEach(function (tt) {
        var ref = inn[Math.floor(r() * inn.length)];
        if (strong) P(tt, r() < 0.5 ? 'botan' : 'kiku', { u: rr(0.1, 0.9), s: rr(0.55, 0.8), c: [ref.c1, ref.c2] });
        else P(tt, 'kiku', { u: rr(0.15, 0.85), s: 0.45, h: rr(38, 50), c: [ref.c1, ref.c2] });
      });
    }
    if (GF) grand(GF + 0.5);
    out = out.filter(function (s) { return s.tb > 0.8 && s.tb < dur - 0.5; });
    out.scenes = scenes;
    return out;
  }

  // ================= 光の粒 =================
  function emit(B, sh, karui, X) {
    var R = X.mulberry(sh.seed), kk = karui ? 0.6 : 1, tq = karui ? 0.65 : 1, sz = sh.sz || 0.7, SZ = 1.35 * (0.45 + 0.55 * sz) * (sh.big || 1), nm = 0.75 + 0.35 * sz, ft = sh.futo || 1, lk = 1;          // futo: 大玉(年末年始)の 星の 太さ。数も 長さも ふやす
    var px = sh.cx, py = sh.cz, pz = -sh.cy, tb = sh.tb, c1 = sh.c1, c2 = sh.c2 || sh.c1, EC = sh.c3 ? [sh.c3[0], sh.c3[1], sh.c3[2], sh.tc || 1.3] : Z4;
    var i, q, n, d, sp, ph = R() * 6.2832, o = sh.o || {}, cc, life, ty = sh.type, PI = Math.PI;
    var GOLD = [1.0, 0.62, 0.22], WHITE = [1.0, 0.95, 0.86];
    if (sh.futo) { nm *= clamp1(0.72 + 0.3 * (sh.big || 1)); if (/^(botan|kiku|yae|kamuro|yanagi|yashi|himawari|dosei|heart|cho|hoshi|wa|kurage)$/.test(ty)) lk = 1.4; }
    var KB = sh.futo ? 3 : 2, VB = sh.futo ? 0.62 : 1, TB = sh.futo ? 1.35 : 1, CB = Math.pow(ft, -0.75);          // 大玉: ゆっくり 大きく 開いて、長い 光の 線を ひく(kd 3)。太い分 明るさを おさえて 色を のこす
    function clamp1(v) { return Math.max(1, Math.min(1.7, v)); }
    function A(x, y, z, vx, vy, vz, t, lf, kd, lag, c, size, e) {
      if (kd > 1.5 && kd < 13.5) { size *= ft; lf *= lk; if (sh.futo) c = [c[0] * CB, c[1] * CB, c[2] * CB]; } else if (kd < 1.5) size *= Math.min(2.4, ft);
      B.pos.push(x, y, z); B.v.push(vx, vy, vz); B.a.push(t, lf, kd, lag || 0); B.c.push(c[0], c[1], c[2], size);
      if (B.e) { e = e || Z4; B.e.push(e[0], e[1], e[2], e[3]); }
    }
    function TL(x, y, z, t, kd, vx, vy, vz, lf, c, size, nT, step, e) { nT = Math.max(1, Math.round(nT * tq)); for (var k = 0; k < nT; k++) A(x, y, z, vx, vy, vz, t, lf, kd, k * step * (sh.futo && kd === 3 ? 1 + k * 0.05 : 1), c, size * (1 - 0.72 * k / Math.max(1, nT)), e); }
    function tails(kd, vx, vy, vz, lf, c, size, nT, step, e) { TL(px, py, pz, tb, kd, vx, vy, vz, lf, c, size, nT, step, e); }
    function sph(k, m, p) { var y = 1 - 2 * (k + 0.5) / m, rr = Math.sqrt(Math.max(0, 1 - y * y)), th = k * 2.399963 + p; return [rr * Math.cos(th), y, rr * Math.sin(th)]; }
    function jd(v, a) { var x = v[0] + (R() - 0.5) * a, y = v[1] + (R() - 0.5) * a, z = v[2] + (R() - 0.5) * a, l = Math.hypot(x, y, z) || 1; return [x / l, y / l, z / l]; }
    function at2(v, t) { var dd = (1 - Math.exp(-2 * t)) / 2; return [px + v[0] * dd, py + v[1] * dd - 1.5 * t * t, pz + v[2] * dd]; }          // ふつうの星(kd 2)の 位置
    function lerp(a, b, t) { return a + (b - a) * t; }

    // ---- 打ち上げの玉(のぼる光)・昇り小花 ----
    if (!sh.ground) {
      A(px, py, pz, sh.lx, sh.lz, -sh.ly, tb, sh.rise, 0, 0, [1, 0.85, 0.55], 0.9);
      for (i = 1; i <= (karui ? 4 : 7); i++) A(px, py, pz, sh.lx, sh.lz, -sh.ly, tb, sh.rise, 1, i * 0.07, [1, 0.7, 0.35], 0.6);
      if (ty === 'sanjaku') { A(px, py, pz, sh.lx, sh.lz, -sh.ly, tb, sh.rise, 0, 0, [1, 0.95, 0.8], 2.4); for (i = 1; i <= 24; i++) A(px, py, pz, sh.lx, sh.lz, -sh.ly, tb, sh.rise, 1, i * 0.045, [1, 0.75 - i * 0.01, 0.4], 2.0 - i * 0.05); }
      if (sh.nobori) {
        for (i = 0; i < 3; i++) {
          var u = 0.38 + i * 0.18, e = 1 - (1 - u) * (1 - u), bx = lerp(sh.lx, px, e), by = lerp(sh.lz, py, e), bz = lerp(-sh.ly, pz, e), t0 = tb - sh.rise * (1 - u);
          n = Math.round(18 * kk); for (q = 0; q < n; q++) { d = sph(q, n, i * 1.7); sp = 8 + R() * 2.5; A(bx, by, bz, d[0] * sp, d[1] * sp, d[2] * sp, t0, 0.9 + R() * 0.3, 2, 0, i % 2 ? c2 : GOLD, 1.0); }
        }
      }
    }

    // 開いた瞬間、まわりの 煙が 照らされて ぼうっと 光る(本物の 花火の 空気感)
    if (!sh.ground || ty === 'suichu') { var gc = [c1[0] * 0.7 + 0.3, c1[1] * 0.7 + 0.3, c1[2] * 0.7 + 0.3], gpz = ty === 'suichu' ? [sh.cx, 1.2, -sh.cy] : [px, py, pz]; A(gpz[0], gpz[1], gpz[2], 0, 0, 0, tb, ty === 'rai' ? 1.2 : 3.0, 14, 0, ty === 'rai' ? [1, 1, 1] : gc, (ty === 'suichu' ? 7 : 15) * SZ * (ty === 'rai' ? 1.3 : 1)); }
    if (ty === 'botan') {
      n = Math.round(150 * kk * nm * (sh.futo ? 1.15 : 1)); if (sh.futo) for (i = 0; i < n * 0.45; i++) { d = jd(sph(i, n * 0.45, ph + 1), 0.05); sp = 36 * SZ * VB; tails(KB, d[0] * sp, d[1] * sp, d[2] * sp, 2.5 + R() * 0.4, c2, 1.5, 6, 0.05); }
      for (i = 0; i < n; i++) { d = jd(sph(i, n, ph), 0.05); sp = 62 * SZ * VB * (0.93 + R() * 0.14); tails(KB, d[0] * sp, d[1] * sp, d[2] * sp, 2.6 + R() * 0.5, R() < 0.8 ? c1 : c2, 1.5 + R() * 0.4, 6, 0.05, EC); }
    } else if (ty === 'kiku') {
      var wabi = o.wabi;
      n = Math.round(96 * kk * nm); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph), 0.035); sp = 66 * SZ * VB * (0.94 + R() * 0.1); tails(wabi ? 3 : KB, d[0] * sp, d[1] * sp, d[2] * sp, (wabi ? 3.8 : 3.2) + R() * 0.4, R() < 0.86 ? c1 : c2, wabi ? 1.3 : 1.7, wabi ? 16 : Math.round(12 * TB), 0.042 * TB, EC); }
    } else if (ty === 'yae') {          // 八重芯: 外の 菊(色が 変わる)+ 中の 芯 + いちばん中の 芯
      n = Math.round(104 * kk * nm); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph), 0.03); sp = 66 * SZ * VB * (0.95 + R() * 0.08); tails(KB, d[0] * sp, d[1] * sp, d[2] * sp, 3.2 + R() * 0.3, c1, 1.7, Math.round(9 * TB), 0.045 * TB, EC); }
      n = Math.round(66 * kk); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph + 1), 0.04); sp = 40 * SZ * VB * (0.95 + R() * 0.08); tails(KB, d[0] * sp, d[1] * sp, d[2] * sp, 2.9 + R() * 0.3, c2, 1.4, sh.futo ? 8 : 3, 0.04); }
      n = Math.round(40 * kk); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph + 2), 0.05); sp = 21 * SZ * (0.95 + R() * 0.1); A(px, py, pz, d[0] * sp, d[1] * sp, d[2] * sp, tb, 2.6 + R() * 0.3, 2, 0, EC[3] ? [EC[0], EC[1], EC[2]] : WHITE, 1.3, EC[3] ? [c1[0], c1[1], c1[2], 1.2] : Z4); }
    } else if (ty === 'kamuro') {      // 冠: 金のきらめきが 長く 垂れる
      cc = (c1[2] > 0.5 && c1[0] > 0.6) ? [0.92, 0.94, 1.0] : GOLD;          // 銀冠 か 金冠
      n = Math.round(104 * kk * nm); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph), 0.06); sp = 42 * SZ * (0.88 + R() * 0.24); tails(11, d[0] * sp, (d[1] + 0.12) * sp, d[2] * sp, 5.4 + R() * 1.4, cc, 1.2 + R() * 0.25, 14, 0.065); }
    } else if (ty === 'yanagi') {      // 柳(色つき)
      n = Math.round(112 * kk * nm); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph), 0.05); sp = 34 * SZ * (0.85 + R() * 0.3); tails(3, d[0] * sp, (d[1] + 0.3) * sp, d[2] * sp, 6.4 + R() * 0.9, R() < 0.8 ? c1 : c2, 1.05 + R() * 0.2, 18, 0.05, EC); }
    } else if (ty === 'yashi') {       // 椰子: 太い 金の星が 少しだけ
      n = sh.futo ? 16 : 11; for (i = 0; i < n; i++) { d = jd(sph(i, n, ph), 0.12); sp = 54 * SZ * (0.92 + R() * 0.16); tails(3, d[0] * sp, (d[1] + 0.2) * sp, d[2] * sp, 4.4 + R() * 0.5, GOLD, 2.6, 28, 0.032); }
      n = Math.round(30 * kk); for (i = 0; i < n; i++) { d = sph(i, n, ph); sp = 12 * SZ; A(px, py, pz, d[0] * sp, d[1] * sp, d[2] * sp, tb, 1.4, 2, 0, WHITE, 1.4); }
    } else if (ty === 'senrin') {      // 千輪: 小さな花が いくつも 咲く
      var NS = Math.round(16 * nm * (karui ? 0.75 : 1));
      for (i = 0; i < NS; i++) {
        d = jd(sph(i, NS, ph), 0.2); sp = 36 * SZ * (0.85 + R() * 0.3); var v = [d[0] * sp, d[1] * sp, d[2] * sp], t1 = 0.8 + R() * 0.7;
        tails(2, v[0], v[1], v[2], t1, [1, 0.78, 0.42], 0.9, 4, 0.04);
        var cp = at2(v, t1), m = Math.round(24 * kk), cs = i % 2 ? c1 : c2;
        for (q = 0; q < m; q++) { var dd = sph(q, m, i * 0.7), s2 = 12.5 * SZ * (0.9 + R() * 0.2); A(cp[0], cp[1], cp[2], dd[0] * s2, dd[1] * s2, dd[2] * s2, tb + t1, 1.3 + R() * 0.4, 2, 0, cs, 1.25); }
      }
    } else if (ty === 'cross') {       // クロセット: 星が 4つに 分かれる
      var NC = 14;
      for (i = 0; i < NC; i++) {
        d = jd(sph(i, NC, ph), 0.08); sp = 44 * SZ; var vv = [d[0] * sp, d[1] * sp, d[2] * sp], tc = 1.0 + R() * 0.15;
        tails(2, vv[0], vv[1], vv[2], tc + 0.03, c1, 1.6, 6, 0.04);
        var sp4 = at2(vv, tc), ax = Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0];
        var u1 = [d[1] * ax[2] - d[2] * ax[1], d[2] * ax[0] - d[0] * ax[2], d[0] * ax[1] - d[1] * ax[0]], l1 = Math.hypot(u1[0], u1[1], u1[2]) || 1; u1 = [u1[0] / l1, u1[1] / l1, u1[2] / l1];
        var u2 = [d[1] * u1[2] - d[2] * u1[1], d[2] * u1[0] - d[0] * u1[2], d[0] * u1[1] - d[1] * u1[0]], a0 = R() * 6.28;
        for (q = 0; q < 4; q++) { var ca = Math.cos(a0 + q * PI / 2), sa = Math.sin(a0 + q * PI / 2), s4 = 18 * SZ; TL(sp4[0], sp4[1], sp4[2], tb + tc, 2, (u1[0] * ca + u2[0] * sa + d[0] * 0.35) * s4, (u1[1] * ca + u2[1] * sa + d[1] * 0.35) * s4, (u1[2] * ca + u2[2] * sa + d[2] * 0.35) * s4, 1.5 + R() * 0.3, c2, 1.35, 5, 0.04); }
      }
    } else if (ty === 'tenmetsu') {    // 点滅: 白く ちかちか
      var hot = o.hotaru;
      n = Math.round((hot ? 50 : 120) * kk * nm); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph), 0.08); sp = (hot ? 30 : 54) * SZ * (0.9 + R() * 0.2); A(px, py, pz, d[0] * sp, d[1] * sp, d[2] * sp, tb, (hot ? 4.2 : 3.0) + R() * 0.6, 10, 0, R() < 0.85 ? c1 : c2, hot ? 1.3 : 1.6); }
    } else if (ty === 'dosei') {       // 土星: 球と、ななめの 輪
      n = Math.round(80 * kk * nm); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph), 0.04); sp = 27 * SZ; tails(2, d[0] * sp, d[1] * sp, d[2] * sp, 3.0 + R() * 0.3, c2, 1.4, 4, 0.045); }
      var tl = 0.3 + R() * 0.15, ro = (R() - 0.5) * 0.5, cr = Math.cos(ro), sr = Math.sin(ro);
      n = Math.round(150 * kk); for (i = 0; i < n; i++) { var th = i / n * 6.2832, rx = Math.cos(th), ry = Math.sin(th) * Math.sin(tl), rz = Math.sin(th) * Math.cos(tl), qx = rx * cr - ry * sr, qy = rx * sr + ry * cr; sp = 62 * SZ * (0.98 + R() * 0.04); tails(6, qx * sp, qy * sp, rz * sp, 3.4, c1, 1.5, 4, 0.05); }
    } else if (ty === 'cho' || ty === 'hoshi' || ty === 'heart' || ty === 'tree' || ty === 'niji') {          // 型物: 見る人の方を 向いた 形
      var yaw = (R() - 0.5) * 0.6, cy = Math.cos(yaw), syw = Math.sin(yaw), pts = [];
      var put = function (x, y, c, k, size, kd) { pts.push([x, y, c, k || 1, size || 1.5, kd || 6]); };
      if (ty === 'cho') {
        var mx = 0, raw = [], NB = Math.round(170 * (karui ? 0.7 : 1));
        for (i = 0; i < NB; i++) { var tt = i / NB * 6.2832, rr2 = Math.exp(Math.sin(tt)) - 2 * Math.cos(4 * tt); raw.push([Math.sin(tt) * rr2, Math.cos(tt) * rr2]); mx = Math.max(mx, Math.abs(raw[i][0]), Math.abs(raw[i][1])); }
        raw.forEach(function (p) { put(p[0] / mx * 30, -p[1] / mx * 30 + 4, -p[1] > 0 ? c1 : c2); });
        for (i = 0; i < 8; i++) put(0, -10 + i * 2.6, WHITE, 1, 1.1);
      } else if (ty === 'hoshi') {
        var V = []; for (i = 0; i < 10; i++) { var aa = PI / 2 + i * PI / 5, R5 = i % 2 ? 13 : 31; V.push([Math.cos(aa) * R5, Math.sin(aa) * R5]); }
        var per = karui ? 8 : 11; for (i = 0; i < 10; i++) { var p0 = V[i], p1 = V[(i + 1) % 10]; for (q = 0; q < per; q++) put(lerp(p0[0], p1[0], q / per), lerp(p0[1], p1[1], q / per), c1); }
      } else if (ty === 'heart') {
        n = Math.round(110 * kk); for (i = 0; i < n; i++) { var t2 = i / n * 6.2832, hx = 16 * Math.pow(Math.sin(t2), 3), hz = 13 * Math.cos(t2) - 5 * Math.cos(2 * t2) - 2 * Math.cos(3 * t2) - Math.cos(4 * t2) + 1.5; put(hx * 1.85, hz * 1.85, c1, 1, 1.9); }
      } else if (ty === 'tree') {
        var ap = [0, 34], bl = [-22, -16], br = [22, -16], per2 = karui ? 18 : 26;
        for (q = 0; q <= per2; q++) { put(lerp(ap[0], bl[0], q / per2), lerp(ap[1], bl[1], q / per2), c1); put(lerp(ap[0], br[0], q / per2), lerp(ap[1], br[1], q / per2), c1); }
        for (q = 0; q < 12; q++) put(lerp(-22, 22, q / 11), -16, c1);
        for (var gz = 0; gz < 3; gz++) { var gy = 20 - gz * 13, gw = 8 + gz * 6; for (q = 0; q < 9; q++) { var gx = lerp(-gw, gw, q / 8); put(gx, gy - 3 + 0.03 * gx * gx * (gz % 2 ? 1 : -0.4), [1, 0.85, 0.4], 1, 1.1, 10); } }
        for (i = 0; i < 10; i++) { var aa2 = PI / 2 + i * PI / 5, R6 = i % 2 ? 2.4 : 5.5; put(Math.cos(aa2) * R6, 38 + Math.sin(aa2) * R6, c2, 1, 1.8); }
        for (i = 0; i < 12; i++) { var oy = -12 + R() * 38, ow = (34 - oy) / 50 * 20; put((R() - 0.5) * 2 * ow, oy, [[1, 0.2, 0.15], [1, 0.8, 0.3], [0.9, 0.9, 1]][i % 3], 1, 1.7, 10); }
      } else if (ty === 'niji') {
        var NR = karui ? 22 : 32; for (var bj = 0; bj < 7; bj++) { var RB = 44 - bj * 3.6, cb = X.col(NIJI[bj]); for (q = 0; q < NR; q++) { var aq = lerp(0.1, PI - 0.1, q / (NR - 1)); put(Math.cos(aq) * RB, Math.sin(aq) * RB - 12, cb, 1, 1.4); } }
      }
      var KS = SZ * 1.8 / 1.35;          // 型物の粒(kd 6)は 速さ/1.8 m で とまる
      pts.forEach(function (p) {
        var vx = p[0] * KS * (0.985 + R() * 0.03), vy = p[1] * KS * (0.985 + R() * 0.03);
        if (p[5] === 10) A(px, py, pz, vx * cy, vy, vx * syw, tb, 3.4 + R() * 0.4, 10, 0, p[2], p[4]);
        else tails(6, vx * cy, vy, vx * syw, 3.5 + R() * 0.3, p[2], p[4], 4, 0.05);
      });
      if (ty !== 'niji' && ty !== 'tree') { n = Math.round(26 * kk); for (i = 0; i < n; i++) { d = sph(i, n, ph); sp = 13 * SZ; A(px, py, pz, d[0] * sp, d[1] * sp, d[2] * sp, tb, 2.2, 2, 0, ty === 'hoshi' ? c2 : WHITE, 1.1); } }
    } else if (ty === 'wa') {
      n = Math.round(150 * kk); var ax2 = R() * 1.2 - 0.6, ay2 = R() * 6.28;
      for (i = 0; i < n; i++) { var th2 = i / n * 6.2832, ux = Math.cos(th2), uy = Math.sin(th2), vx2 = ux, vy2 = uy * Math.cos(ax2), vz2 = uy * Math.sin(ax2), cx2 = vx2 * Math.cos(ay2) - vz2 * Math.sin(ay2), cz2 = vx2 * Math.sin(ay2) + vz2 * Math.cos(ay2); if (o.flat) { cx2 = ux; vy2 = uy * 0.25; cz2 = uy * 0.1; } sp = 56 * SZ; tails(6, cx2 * sp, vy2 * sp, cz2 * sp, 3.0, c1, 1.5, 5, 0.05); }
      n = Math.round(40 * kk); for (i = 0; i < n; i++) { d = sph(i, n, ph); sp = 22 * SZ; A(px, py, pz, d[0] * sp, d[1] * sp, d[2] * sp, tb, 2.8, 2, 0, c2, 1.2); }
    } else if (ty === 'kurage') {      // くらげ: 上の 丸い傘 + 垂れる 足
      n = Math.round(200 * kk * nm); for (i = 0; i < n; i++) { d = sph(i, n, ph); if (d[1] < 0.08) continue; d = jd(d, 0.03); sp = 50 * SZ; tails(2, d[0] * sp, d[1] * sp * 0.8, d[2] * sp, 2.8 + R() * 0.3, c1, 1.5, 5, 0.045); }
      var NT = karui ? 7 : 10; for (i = 0; i < NT; i++) { var ang = i / NT * 6.2832 + ph; for (q = 0; q < 3; q++) { var so = 15 * SZ * (0.75 + q * 0.18); tails(3, Math.cos(ang) * so, -2 - q * 2.5, Math.sin(ang) * so * 0.6, 6.2 + R() * 0.6, c2, 1.05, 20, 0.05); } }
    } else if (ty === 'himawari') {    // ひまわり: 黄色い 花びら 2重 + 茶色い まんなか(見る人の方を 向く)
      var yw = (R() - 0.5) * 0.5, cyw = Math.cos(yw), syy = Math.sin(yw);
      for (var rg = 0; rg < 2; rg++) { n = Math.round(42 * kk); for (i = 0; i < n; i++) { var ah = (i + rg * 0.5) / n * 6.2832, dx = Math.cos(ah), dy = Math.sin(ah), dz = (R() - 0.5) * 0.14; sp = (54 - rg * 9) * SZ * VB * (0.97 + R() * 0.06); tails(KB, dx * sp * cyw, dy * sp, dx * sp * syy + dz * sp, 2.9 + R() * 0.2, rg ? [1, 0.62, 0.08] : c1, 1.75, 7, 0.05); } }
      n = Math.round(120 * kk); for (i = 0; i < n; i++) { var rd = Math.sqrt(R()), ac = R() * 6.2832; sp = 21 * SZ; A(px, py, pz, Math.cos(ac) * rd * sp * cyw, Math.sin(ac) * rd * sp, Math.cos(ac) * rd * sp * syy + (R() - 0.5) * 3, tb, 2.4 + R() * 0.3, 2, 0, c2, 1.25); }
    } else if (ty === 'sanjaku') {     // 三尺玉: 空いっぱいの 金の菊 → 白へ → 金の冠が 長く 垂れる
      var GW = [1.0, 0.8, 0.45];
      for (i = 0; i < 4; i++) A(px, py, pz, 0, 0, 0, tb + i * 0.15, 4.5 - i * 0.6, 14, 0, i ? GW : [1, 0.95, 0.85], 60 + i * 20);
      n = Math.round(420 * kk); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph), 0.02); sp = (sh.futo ? 158 : 330) * (0.96 + R() * 0.06); tails(KB, d[0] * sp, d[1] * sp, d[2] * sp, 5.2 + R() * 0.6, sh.futo ? c1 : GOLD, 2.6, sh.futo ? 14 : 10, 0.06, [1.0, 0.97, 0.9, 1.9]); }
      n = Math.round(240 * kk); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph + 1), 0.03); sp = (sh.futo ? 100 : 210) * (0.95 + R() * 0.08); tails(KB, d[0] * sp, d[1] * sp, d[2] * sp, 4.4 + R() * 0.4, [1, 0.35, 0.25], 2.2, 6, 0.05, [1.0, 0.75, 0.3, 1.6]); }
      n = Math.round(160 * kk); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph + 2), 0.05); sp = 110 * (0.9 + R() * 0.2); A(px, py, pz, d[0] * sp, d[1] * sp, d[2] * sp, tb, 4.6 + R() * 0.8, 10, 0, WHITE, 2.2); }
      n = Math.round(440 * kk); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph + 3), 0.06); sp = 150 * (0.9 + R() * 0.2); tails(11, d[0] * sp, (d[1] + 0.1) * sp, d[2] * sp, 9.5 + R() * 2, GOLD, 2.6, 16, 0.07); }
    } else if (ty === 'rai') {         // 雷: 白い 一瞬の 光
      n = Math.round(60 * kk); for (i = 0; i < n; i++) { d = sph(i, n, ph); sp = 30 * SZ * (0.8 + R() * 0.4); A(px, py, pz, d[0] * sp, d[1] * sp, d[2] * sp, tb, 0.3 + R() * 0.12, 2, 0, [1, 1, 1], 2.6); }
    } else if (ty === 'hachi') {       // 蜂: くるくる 飛びまわる
      n = Math.round(60 * kk); for (i = 0; i < n; i++) { d = jd(sph(i, n, ph), 0.1); sp = 30 * SZ; tails(12, d[0] * sp, d[1] * sp, d[2] * sp, 2.2 + R() * 0.5, R() < 0.7 ? c1 : c2, 1.3, 4, 0.04); }
    } else if (ty === 'pachi') {
      n = Math.round(80 * kk); for (i = 0; i < n; i++) { d = sph(i, n, ph); sp = 54 * SZ; A(px, py, pz, d[0] * sp, d[1] * sp, d[2] * sp, tb, 3.0, 2, 0, c1, 1.3); }
      n = Math.round(150 * kk); for (i = 0; i < n; i++) { d = sph(i, n, ph + 2); sp = 26 * SZ * (0.5 + R()); A(px, py, pz, d[0] * sp, d[1] * sp, d[2] * sp, tb, 4.2, 5, 0, [1.0, 0.95, 0.8], 1.1); }
    } else if (ty === 'fan') {         // スターマイン: 船から 扇の形に 彗星を 撃つ
      var lx = sh.lx, ly = sh.lz, lz = -sh.ly, NF = o.n || 5, a0 = (o.a0 != null ? o.a0 : -30) * PI / 180, a1 = (o.a1 != null ? o.a1 : 30) * PI / 180, V0 = o.v || 55, lf = o.life || 2.6;
      for (i = 0; i < NF; i++) {
        var af = NF > 1 ? lerp(a0, a1, i / (NF - 1)) : (a0 + a1) / 2; af += (R() - 0.5) * 0.04;
        var vf = [Math.sin(af) * V0, Math.cos(af) * V0, -0.1 * V0], cf = o.rainbow ? X.col(NIJI[i % 7]) : (i % 3 === 2 ? c2 : c1);
        TL(lx, ly, lz, tb + i * 0.02, 8, vf[0], vf[1], vf[2], lf, cf, 1.9, o.tl ? 22 : 14, 0.03);
        if (o.pop) {
          var te = lf - 0.05, kq = 0.45, df = (1 - Math.exp(-kq * te)) / kq, ex = lx + vf[0] * df, ey = ly + vf[1] * df - 4 * te * te, ez = lz + vf[2] * df, mp = Math.round(22 * kk);
          for (q = 0; q < mp; q++) { var dq = sph(q, mp, i); A(ex, ey, ez, dq[0] * 11, dq[1] * 11, dq[2] * 11, tb + te, 1.2 + R() * 0.3, 2, 0, i % 2 ? c2 : WHITE, 1.2); }
        }
      }
    } else if (ty === 'niagara') {     // ナイアガラ: 船べりの 線から 金の 火の粉が 海へ 落ちる
      var x0 = o.x0, x1 = o.x1, zr = sh.cz, yr = -sh.cy, NP = karui ? 18 : 30, dt = karui ? 0.2 : 0.14, span = sh.span || 20;
      for (i = 0; i < NP; i++) {
        var xi = lerp(x0, x1, (i + 0.5) / NP), ti = tb + (i / NP) * 2.4, tend = tb + span - R() * 1.5;
        for (var tk = ti; tk < tend; tk += dt * (0.75 + R() * 0.5)) {
          var cn = R() < 0.25 ? WHITE : [1.0, 0.7, 0.3], vx3 = (R() - 0.5) * 1.4, vy3 = -R() * 1.2, vz3 = (R() - 0.5) * 0.8 - 0.3, lf3 = 1.3 + R() * 0.5;
          A(xi + (R() - 0.5) * 1.2, zr, yr, vx3, vy3, vz3, tk, lf3, 9, 0, cn, 1.15);
          if (!karui) A(xi + (R() - 0.5) * 1.2, zr, yr, vx3, vy3, vz3, tk, lf3, 9, 0.035, cn, 0.8);
        }
      }
    } else if (ty === 'suichu') {      // 水中花火: 海の面で 半円に ひらく
      px = sh.cx; py = 0.3; pz = -sh.cy;
      n = Math.round(64 * kk); for (i = 0; i < n; i++) { var aw = 0.15 + R() * (PI - 0.3), dw = [Math.cos(aw), Math.sin(aw), (R() - 0.5) * 0.6]; sp = 26 * SZ * (0.8 + R() * 0.35); tails(13, dw[0] * sp, dw[1] * sp, dw[2] * sp, 1.5 + R() * 0.4, R() < 0.75 ? c1 : c2, 1.5, 7, 0.04); }
      n = Math.round(14 * kk); for (i = 0; i < n; i++) { A(px, py + 0.3, pz, (R() - 0.5) * 4, R() * 5, (R() - 0.5) * 3, tb, 0.8, 13, 0, WHITE, 1.8); }
    } else if (ty === 'dj' && window.OBRA_DEJI) {          // 絵の玉
      return window.OBRA_DEJI.emit(B, sh, karui, X);
    } else {
      return false;
    }
    return true;
  }

  window.OBRA_HANABI = { gen: gen, emit: emit, iro: HX };
  // 景の 一覧(えらんで見る・特等席)。年末年始は いまの 日付の 一覧に なる
  Object.defineProperty(window.OBRA_HANABI, 'scenes', { get: function () { var k = window.OBRA_DEJI ? window.OBRA_DEJI.toki(Date.now()) : ''; return k ? window.OBRA_DEJI.kei(k) : SCENES; } });
})();
