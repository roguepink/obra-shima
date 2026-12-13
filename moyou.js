/* オブラ・エテルナ ― 模様係(2026-12-01)
   島じゅうの模様(テクスチャ)を あずかって、「描く側(GPU)に置く量」を 予算の中に おさめる係。
   形の区画読みこみ(kukaku.js)と 同じ考え方: 近くだけ 細かく・遠くは 軽く・予算をこえたら 遠い物から 軽くする。

   ■ やっていること
   1. 見つける: 0.8秒ごとに 島の中の物を見て、模様(canvas で描いた物・写真)を あずかる。作った js は 何も変えなくてよい。
   2. 2つの版を作る:
        遠く用 = 元の 4分の1 以下(長い辺 128 まで)。いつも 描く側に置く。とても軽い(元の 16分の1 以下)。
        近く用 = 元の大きさ(等級ごとの上限まで)。その模様が 画面で 細かく見える近さに来たときだけ 置く。
      遠く用は「近く用を 半分ずつに縮めた段」そのもの。描く側は もともと 遠い物を 縮めた段で描くので、
      切りかえる所を ちゃんと選べば 見た目は 変わらない(下の「切りかえの決まり」)。
   3. 小さいまま置く: iPhone・Android・新しい Mac では、模様を ASTC という形に詰めて置く(4分の1。moyou_astc.js)。
      詰めたときの 元との近さ を自分で数えて、足りない模様(葉っぱの ふち など)は 詰めずに置く。
   4. 手元を片づける: 描いた canvas は PNG にして しまい(ページの外の置き場)、canvas は放す。写真は アドレスだけ覚える。
      近く用が また要るときは、しまった絵から 作りなおす(毎回 同じ絵)。
   5. 予算: 置いている量が 予算をこえそうなら、いちばん遠い物から 近く用を 片づける。

   ■ 切りかえの決まり(見た目を変えないため)
      その模様が 画面の上で 1点あたり 何点ぶんの細かさで見えるか を、物の uv(模様の貼り方)と きょりから 計算する。
      画面が 遠く用の細かさより 半段ぶん 粗くしか使わない きょりに なったら 遠く用にする。近づいたら 近く用にもどす。

   ■ three.js とのつなぎ方
      あずかった模様は「外で作った模様(isExternalTexture)」として three.js に渡す。three.js は 結ぶだけで、上げ下ろしは この係がする。
      だめな時(WebGL2 でない・とちゅうで失敗)は あずからず、今までの道(three.js が そのまま上げる)にもどる。 ?moyou=0 で 係を休ませる。

   ■ 作る人への決まり
      ・あとで描きかえる模様(毎秒かわる看板など)は texture.userData.moyou = false を付ける(あずからない)。
      ・シェーダーの uniform に直接入れた模様は 見つけられない。あずけたい時は OBRA_moyou.azukaru(texture, {…}) を呼ぶ(空の絵が そうしている)。
      ・模様を捨てるときは 今までどおり texture.dispose()。

   ■ 確かめ: __obra.memo().moyou / OBRA_moyou.info() / dougu/tests/moyou/ */
(function () {
  'use strict';
  var T3, RD, gl, ST, scene, camera, AST = null, ANI = null, MAXANI = 1, A = null;
  var ON = false, WAKE = 'まだ', QS = {}, CFG = null;
  var ENT = [], MISE, TEXENT, SEEN, DENS, HAKO, CVUSE, TVER;
  var TEXK = ['map', 'normalMap', 'emissiveMap', 'alphaMap', 'bumpMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'specularMap', 'lightMap'];
  var ST_ = { hairu: 0, chikaku: 0, tooku: 0, shimau: 0, nama: 0, err: 0, yosanOchi: 0, msTsumeru: 0, msHajime: 0, okureta: 0, nagai: 0, kakikae: 0 };
  var ERR = [];
  var blobNG = false, shimaiChu = 0, susumeChu = false, tickN = 0, hajimeChu = true;

  // 等級ごとの決まり(yosan = 模様の予算 MB・yosanNama = 小さいまま置けない端末(ASTC が無い)の予算・men = 近く用の 点の数の上限(たて×よこ))
  var TOKYU = {
    hikui: { yosan: 30, yosanNama: 50, men: 2048 * 2048, menNama: 512 * 512 },
    naka: { yosan: 60, yosanNama: 90, men: 2048 * 2048, menNama: 1024 * 1024 },
    takai: { yosan: 120, yosanNama: 160, men: 2048 * 2048, menNama: 2048 * 2048 }
  };

  function log(e, w) { ST_.err++; if (ERR.length < 12) ERR.push((w || '') + ' ' + (e && e.message ? e.message : e)); if (window.console) console.warn('模様係:', w || '', e); }
  function now() { return (window.performance && performance.now) ? performance.now() : Date.now(); }

  // ---------- はじめ ----------
  function hajime(h) {
    try {
      T3 = h.THREE; RD = h.renderer; scene = h.scene; camera = h.camera; QS = h.qs || {};
      if (QS.moyou === '0') { WAKE = '?moyou=0(休み)'; return false; }
      gl = RD.getContext(); ST = RD.state;
      if (!gl || !gl.texStorage2D || !gl.compressedTexSubImage2D || !ST || !ST.bindTexture || !ST.unbindTexture || !ST.pixelStorei || typeof WeakMap === 'undefined' || typeof WeakSet === 'undefined') { WAKE = 'この端末では使えない(WebGL2 が無い)'; return false; }
      A = window.OBRA_astc || null;
      AST = (QS.moyou_astc !== '0' && A && RD.extensions.has('WEBGL_compressed_texture_astc')) ? RD.extensions.get('WEBGL_compressed_texture_astc') : null;
      ANI = RD.extensions.has('EXT_texture_filter_anisotropic') ? RD.extensions.get('EXT_texture_filter_anisotropic') : null;
      MAXANI = RD.capabilities.getMaxAnisotropy() || 1;
      var tk = TOKYU[QS.moyou_tokyu] ? QS.moyou_tokyu : (h.karui ? 'hikui' : 'takai'), q = TOKYU[tk];
      // 詰めてよいかの決まり: iro/data = 色の近さ(PSNR)・suki = すきとおりの近さ・nijimi = にじむ かたまりの割合(%)の上限・
      //   warui = いちばん悪い かたまりの ずれ の上限(小さい模様だけ。細い色の線が 1本 にじむ のも防ぐ。小さいので 詰めなくても 軽い)
      // men = 詰めて置ける模様の 近く用の上限(点の数)・menNama = 詰められない模様(と 詰められない端末)の上限。詰めれば 4分の1 なので、そのぶん 元の細かさのまま置ける
      CFG = { tokyu: tk, yosan: (+QS.moyou_yosan || (AST ? q.yosan : q.yosanNama)) * 1e6, men: q.men, menNama: q.menNama, yoyu: 0.5, modori: 0.4, iro: 34, suki: 36, data: 38, nijimi: 1, warui: 30 };
      MISE = new WeakMap(); TEXENT = new WeakMap(); SEEN = new WeakSet(); DENS = new WeakMap(); HAKO = new WeakMap(); CVUSE = new WeakMap(); TVER = new WeakMap();
      RD.domElement.addEventListener('webglcontextrestored', function () { try { yarinaoshi(); } catch (e) { log(e, '作りなおし'); } }, false);
      ON = true; WAKE = '';
      setInterval(function () { if (!ON) return; try { tickN++; if (tickN % 2 === 0 && !nokoriT) miru(SLICE); mawasu(); shimau(); } catch (e) { log(e, '見回り'); } }, 400);
      return true;
    } catch (e) { ON = false; WAKE = 'はじめで失敗: ' + (e && e.message); return false; }
  }

  // ---------- 絵の大きさ ----------
  function ookisa(im) { return (typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement) ? [im.naturalWidth, im.naturalHeight] : [im.width, im.height]; }
  // 近く用の大きさ(上限まで 半分ずつ)と、遠く用が 何段目か
  function dan(w, h, opt, nama) {
    var s0 = 0, men = opt && opt.zenbu ? 1e12 : ((AST && !nama) ? CFG.men : CFG.menNama);
    while ((w >> s0) * (h >> s0) > men && Math.max(w >> s0, h >> s0) > 64) s0++;
    var fw = Math.max(1, w >> s0), fh = Math.max(1, h >> s0), s1 = 0;
    if (opt && opt.tooku !== undefined) s1 = opt.tooku;
    else if (fw * fh > 128 * 128) { s1 = 2; while ((fw >> s1) * (fh >> s1) > 128 * 128) s1++; }      // 遠く用 = 点の数が 128×128 以下になる段(少なくとも 4分の1)
    return { s0: s0, w: fw, h: fh, s1: s1 };
  }

  // ---------- 絵 → 点(上の行から)→ 半分ずつの段 ----------
  var scratch = null;
  function ten(d, srgb) {
    var sz = ookisa(d), w = sz[0], h = sz[1], px = null, k = 1;
    while ((w / k) * (h / k) > 4200000) k *= 2;        // とても大きい絵は 先に縮めて読む
    // 作った人の canvas からは 直接読まない(何度も読むと Chrome が「遅い」と注意を出す)。いつも 読む用の canvas に写してから読む
    if (!px) {
      if (!scratch) scratch = document.createElement('canvas');
      var W = Math.max(1, Math.round(w / k)), H = Math.max(1, Math.round(h / k));
      scratch.width = W; scratch.height = H;
      var c2 = scratch.getContext('2d', { willReadFrequently: true }); c2.clearRect(0, 0, W, H); c2.drawImage(d, 0, 0, W, H);
      px = c2.getImageData(0, 0, W, H).data; w = W; h = H;
      scratch.width = scratch.height = 1;
    }
    return { px: px, w: w, h: h };
  }
  // upto: 縮めた段を使わない模様で、何段目まで要るか(はぶくと 遠く用の段まで)
  function piramiddo(d, ent, upto) {
    var p = ten(d, ent.srgb), dn = dan(p.w, p.h, ent.opt, ent.mise.astc === false), cur = p, s;
    for (s = 0; s < dn.s0; s++) cur = A_hanbun(cur, ent.srgb);
    if (ent.flipY) cur = { px: sakasa(cur.px, cur.w, cur.h), w: cur.w, h: cur.h };
    if (ent.premult) kakeru(cur.px);
    var out = [cur], maxLv = ent.mips ? 99 : (upto === undefined ? dn.s1 : upto);
    while ((cur.w > 1 || cur.h > 1) && out.length <= maxLv) { cur = A_hanbun(cur, ent.srgb); out.push(cur); }
    out.dn = dn;
    return out;
  }
  function kakeru(px) { for (var i = 0; i < px.length; i += 4) { var a = px[i + 3]; if (a < 255) { px[i] = (px[i] * a + 127) / 255 | 0; px[i + 1] = (px[i + 1] * a + 127) / 255 | 0; px[i + 2] = (px[i + 2] * a + 127) / 255 | 0; } } }
  // 半分にする・ひっくり返す(moyou_astc.js が無くても動くように、同じ物を ここにも持つ)
  var S2L = null, L2S = null;
  function A_hanbun(c, srgb, out, ya, yb) {
    if (A) return A.hanbun(c.px, c.w, c.h, srgb, out, ya, yb);
    var px = c.px, w = c.w, h = c.h, nw = Math.max(1, w >> 1), nh = Math.max(1, h >> 1), x, y, x0, x1, y0, y1, a, b, cc, d, o, k, i, v;
    if (!out) { out = new Uint8Array(nw * nh * 4); ya = 0; yb = nh; }
    if (srgb && !S2L) { S2L = new Float32Array(256); L2S = new Uint8Array(4097); for (i = 0; i < 256; i++) { v = i / 255; S2L[i] = v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); } for (i = 0; i <= 4096; i++) { v = i / 4096; L2S[i] = Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055)); } }
    for (y = ya; y < yb; y++) {
      y0 = Math.min(h - 1, y * 2); y1 = Math.min(h - 1, y * 2 + 1);
      for (x = 0; x < nw; x++) {
        x0 = Math.min(w - 1, x * 2); x1 = Math.min(w - 1, x * 2 + 1);
        a = (y0 * w + x0) * 4; b = (y0 * w + x1) * 4; cc = (y1 * w + x0) * 4; d = (y1 * w + x1) * 4; o = (y * nw + x) * 4;
        if (srgb) { for (k = 0; k < 3; k++) out[o + k] = L2S[((S2L[px[a + k]] + S2L[px[b + k]] + S2L[px[cc + k]] + S2L[px[d + k]]) * 1024 + 0.5) | 0]; }
        else { for (k = 0; k < 3; k++) out[o + k] = (px[a + k] + px[b + k] + px[cc + k] + px[d + k] + 2) >> 2; }
        out[o + 3] = (px[a + 3] + px[b + 3] + px[cc + 3] + px[d + 3] + 2) >> 2;
      }
    }
    return { px: out, w: nw, h: nh };
  }
  function sakasa(px, w, h) { var out = new Uint8Array(w * h * 4), y, row = w * 4; for (y = 0; y < h; y++) out.set(px.subarray(y * row, y * row + row), (h - 1 - y) * row); return out; }

  // ---------- 描く側に 模様を作る ----------
  var WRAP = {}, FIL = {};
  function glParams(ent, hasMips) {
    if (!WRAP[1000]) { WRAP[1000] = gl.REPEAT; WRAP[1001] = gl.CLAMP_TO_EDGE; WRAP[1002] = gl.MIRRORED_REPEAT; FIL[1003] = gl.NEAREST; FIL[1004] = gl.NEAREST_MIPMAP_NEAREST; FIL[1005] = gl.NEAREST_MIPMAP_LINEAR; FIL[1006] = gl.LINEAR; FIL[1007] = gl.LINEAR_MIPMAP_NEAREST; FIL[1008] = gl.LINEAR_MIPMAP_LINEAR; }
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, WRAP[ent.wrapS] || gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, WRAP[ent.wrapT] || gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, FIL[ent.mag] === gl.NEAREST ? gl.NEAREST : gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, hasMips ? (FIL[ent.min] || gl.LINEAR_MIPMAP_LINEAR) : ((ent.min === 1003 || ent.min === 1004 || ent.min === 1005) ? gl.NEAREST : gl.LINEAR));
    if (ANI && ent.aniso > 1 && ent.mag !== 1003 && (ent.min === 1005 || ent.min === 1008) && hasMips) gl.texParameterf(gl.TEXTURE_2D, ANI.TEXTURE_MAX_ANISOTROPY_EXT, Math.min(ent.aniso, MAXANI));
  }
  // pyr の s 段目から下を 1枚の模様にする。返り { tex, bytes, astc }
  //   pre = 前もって詰めておいたデータ(少しずつ詰めた時)
  function tsukuru(ent, pyr, s, pre) {
    var lv = ent.mips ? pyr.slice(s) : [pyr[s]], n = lv.length, w = lv[0].w, h = lv[0].h, i, bytes = 0, mise = ent.mise;
    var useA = !!(AST && mise.astc !== false && w * h >= 1024), datas = null, t0 = now();
    if (useA && pre) datas = pre;
    else if (useA) {
      var st = {}, q;
      datas = [A.encode(lv[0].px, w, h, st)]; q = A.chikasa(st);
      if (q.iro < (ent.srgb ? CFG.iro : CFG.data) || q.suki < CFG.suki || q.nijimi > CFG.nijimi || (q.warui > CFG.warui && w * h <= 65536)) { useA = false; datas = null; if (s === 0) { if (mise.astc !== false) ST_.nama++; mise.astc = false; mise.q = [Math.round(q.iro), Math.round(q.suki)]; } }      // 元との近さが足りない → 詰めずに置く(近く用で決まったら その絵は ずっと詰めない。遠く用だけ足りない時は 遠く用だけ そのまま)
      else { for (i = 1; i < n; i++) datas.push(A.encode(lv[i].px, lv[i].w, lv[i].h)); if (s === 0) mise.astc = true; }
    }
    ST_.msTsumeru += now() - t0;
    var tex = gl.createTexture(); if (!tex) throw new Error('模様を作れない');
    gl.getError();      // 前の残りを読みすてる
    ST.bindTexture(gl.TEXTURE_2D, tex);
    if (useA) {
      var f = ent.srgb ? AST.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR : AST.COMPRESSED_RGBA_ASTC_4x4_KHR;
      gl.texStorage2D(gl.TEXTURE_2D, n, f, w, h);
      for (i = 0; i < n; i++) { gl.compressedTexSubImage2D(gl.TEXTURE_2D, i, 0, 0, lv[i].w, lv[i].h, f, datas[i]); bytes += datas[i].byteLength; }
    } else {
      ST.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); ST.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); ST.pixelStorei(gl.UNPACK_ALIGNMENT, 4);
      gl.texStorage2D(gl.TEXTURE_2D, n, ent.srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8, w, h);
      for (i = 0; i < n; i++) { var p = lv[i].px; gl.texSubImage2D(gl.TEXTURE_2D, i, 0, 0, lv[i].w, lv[i].h, gl.RGBA, gl.UNSIGNED_BYTE, (p instanceof Uint8Array) ? p : new Uint8Array(p.buffer, p.byteOffset, p.byteLength)); bytes += lv[i].w * lv[i].h * 4; }
    }
    glParams(ent, n > 1);
    var er = gl.getError();
    ST.unbindTexture();
    if (er) { gl.deleteTexture(tex); if (useA) { mise.astc = false; return tsukuru(ent, pyr, s); } throw new Error('描く側のエラー ' + er); }
    return { tex: tex, bytes: bytes, astc: useA, w: w, h: h };
  }
  // 近く用を作る。詰めてみて 元との近さが足りなかった模様は、「詰めない物の上限」の大きさで 遠く用ごと 作りなおす
  function chikakuTsukuru(ent, d, pyr0, pre) {
    var pyr = pyr0 || piramiddo(d, ent, 0), near = tsukuru(ent, pyr, 0, pre);
    if (!near.astc && AST && ent.mise.astc === false && near.w * near.h > CFG.menNama && !(ent.opt && ent.opt.zenbu)) {
      gl.deleteTexture(near.tex);
      pyr = piramiddo(d, ent);
      var far = tsukuru(ent, pyr, Math.min(pyr.dn.s1, pyr.length - 1)), old = ent.far;
      ent.dn = pyr.dn; if (ent.dn.s1 >= pyr.length) ent.dn.s1 = pyr.length - 1;
      ent.far = far; if (old) gl.deleteTexture(old.tex);
      near = ent.dn.s1 > 0 ? tsukuru(ent, pyr, 0) : null;
    }
    ent.near = near; ST_.chikaku++;
  }
  // 近く用を 少しずつ作る(歩いている とちゅうで 画面が止まらないように、1回の仕事を 小さく切る)。終わったら done()
  //   1回の仕事は だいたい SLICE ミリ秒まで。かかった時間を はかって、次に どれだけ進めるかを 決めなおす(速い端末は たくさん・遅い端末は 少し)
  //   HB = 4×4点を詰める時間の はかり・HP = 点を縮める時間の はかり(はじめは 遅めに見つもる)・HAJIME_MS = 島を開くときに 模様を あずかる時間の上限(のこりは 開いたあとで 少しずつ)
  //   はかり方: かかった時間と 仕事の量を 少しずつ忘れながら 足していき、その割り算で 見つもる(時計が 1ミリ秒きざみの端末でも ならせば 正しくなる)
  var SLICE = 4, HAJIME_MS = 250, HB = { t: 20, n: 10000 }, HP = { t: 20, n: 500000 };
  function hakaru(h, dt, n) { h.t = h.t * 0.9 + dt; h.n = h.n * 0.9 + n; }
  function mitsumori(h, lo) { return Math.max(lo, h.t / Math.max(1, h.n)); }
  // 仕事の順番待ち: 1コマ(画面を1回描く間)に するのは SLICE ミリ秒ぶん まで。描いた すぐ後に 動く(次の絵を描くまでの すき間を使う)
  //   前のコマが 遅れていたら(端末が いそがしい)、そのコマは 休む(ただし 4コマに1回は 進める)
  var Q = [], qOn = false, KT = 0, KDT = 16, yasumi = 0;
  function koma(f) { if (window.requestAnimationFrame) requestAnimationFrame(function (t) { if (KT) KDT = t - KT; KT = t; setTimeout(f, 0); }); else setTimeout(f, 16); }
  function yoyaku(f) { Q.push(f); if (!qOn) { qOn = true; KT = 0; KDT = 16; koma(junban); } }
  function junban() {
    if (KDT > 24 && yasumi < 3) { yasumi++; koma(junban); return; }
    yasumi = 0;
    var t0 = now(); while (Q.length && now() - t0 < SLICE) Q.shift()();
    if (Q.length) koma(junban); else qOn = false;
  }
  function chikakuYukkuri(ent, d, done) {
    var pyr = null, datas = [], st = {}, lvI = 0, by = 0, cur = null, dn = null, s0 = 0, nx = null, ny = 0, maxLv = 0;
    function tsugi(f, nm) { yoyaku(function () { var t0 = now(); try { f(); } catch (e) { log(e, '近く用(少しずつ)'); ent.mise.dame2 = Date.now() + 15000; done(); } var dt = now() - t0; if (dt > ST_.nagai) { ST_.nagai = Math.round(dt); ST_.nagaiDoko = (nm || '') + ' ' + (ent.dn ? ent.dn.w + 'x' + ent.dn.h : ''); } if (dt > 50) ST_.okureta++; }); }
    function iranai() { return !ent.far || ENT.indexOf(ent) < 0 || !ent.want || !!ent.near; }      // とちゅうで 捨てられた・もう要らなくなった
    function owari(pre) {
      if (iranai()) { done(); return; }
      if (!pre && AST && ent.mise.astc === false && pyr[0].w * pyr[0].h > CFG.menNama && !(ent.opt && ent.opt.zenbu)) { chikakuTsukuru(ent, d, pyr, null); sasu(ent); done(); return; }      // 詰められず 大きすぎる(まれ)→ 小さく作りなおす
      // 描く側へ 少しずつ上げる(大きい模様を 1回で上げると そのコマが 遅れる)。上げ終わってから 入れかえる
      var lv = ent.mips ? pyr : [pyr[0]], useA = !!pre, fmt, tex = gl.createTexture(), i = 0, y = 0, bytes = 0, BAND = 262144;
      if (!tex) { done(); return; }
      fmt = useA ? (ent.srgb ? AST.COMPRESSED_SRGB8_ALPHA8_ASTC_4x4_KHR : AST.COMPRESSED_RGBA_ASTC_4x4_KHR) : (ent.srgb ? gl.SRGB8_ALPHA8 : gl.RGBA8);
      gl.getError();
      ST.bindTexture(gl.TEXTURE_2D, tex); gl.texStorage2D(gl.TEXTURE_2D, lv.length, fmt, lv[0].w, lv[0].h); ST.unbindTexture();
      function age() {
        if (iranai()) { gl.deleteTexture(tex); done(); return; }
        var t0 = now(), L, y2, bw, b0, b1;
        ST.bindTexture(gl.TEXTURE_2D, tex);
        if (!useA) { ST.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false); ST.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); ST.pixelStorei(gl.UNPACK_ALIGNMENT, 4); }
        while (i < lv.length && now() - t0 < SLICE) {
          L = lv[i];
          if (useA) {
            bw = (L.w + 3) >> 2; b0 = y >> 2; b1 = Math.min((L.h + 3) >> 2, b0 + Math.max(1, Math.floor(BAND / (bw * 16)))); y2 = Math.min(L.h, b1 * 4);
            gl.compressedTexSubImage2D(gl.TEXTURE_2D, i, 0, y, L.w, y2 - y, fmt, pre[i].subarray(b0 * bw * 16, b1 * bw * 16)); bytes += (b1 - b0) * bw * 16;
          } else {
            y2 = Math.min(L.h, y + Math.max(1, Math.floor(BAND / (L.w * 4))));
            var px = L.px instanceof Uint8Array ? L.px : new Uint8Array(L.px.buffer, L.px.byteOffset, L.px.byteLength);
            gl.texSubImage2D(gl.TEXTURE_2D, i, 0, y, L.w, y2 - y, gl.RGBA, gl.UNSIGNED_BYTE, px.subarray(y * L.w * 4, y2 * L.w * 4)); bytes += (y2 - y) * L.w * 4;
          }
          y = y2; if (y >= L.h) { i++; y = 0; }
        }
        ST.unbindTexture();
        if (i < lv.length) return tsugi(age, '描く側に置く');
        ST.bindTexture(gl.TEXTURE_2D, tex); glParams(ent, lv.length > 1); var er = gl.getError(); ST.unbindTexture();
        if (er) { gl.deleteTexture(tex); if (useA) ent.mise.astc = false; chikakuTsukuru(ent, d, pyr, null); sasu(ent); done(); return; }      // だめなら 1回で 作りなおす(詰めずに)
        ent.near = { tex: tex, bytes: bytes, astc: useA, w: lv[0].w, h: lv[0].h }; ST_.chikaku++; sasu(ent); done();
      }
      tsugi(age, '描く側に置く');
    }
    // 半分に縮めるのを 行ごとに少しずつ。終わったら 縮めた絵を返す
    function chijimu(c, fin) {
      var nw = Math.max(1, c.w >> 1), nh = Math.max(1, c.h >> 1), rows = Math.max(1, Math.min(nh - ny, Math.floor(SLICE / (mitsumori(HP, 0.000005) * nw * 4))));
      if (!nx) { nx = new Uint8Array(nw * nh * 4); ny = 0; }
      var t0 = now(), e = Math.min(nh, ny + rows);
      A_hanbun(c, ent.srgb, nx, ny, e);
      hakaru(HP, now() - t0, (e - ny) * nw * 4); ny = e;
      if (ny < nh) return tsugi(function () { chijimu(c, fin); }, '縮める');
      var r = { px: nx, w: nw, h: nh }; nx = null; ny = 0;
      tsugi(function () { fin(r); }, '縮めた後');
    }
    function moto() {      // 近く用の大きさまで 縮める
      if (s0 < dn.s0) { s0++; return chijimu(cur, function (r) { cur = r; moto(); }); }
      if (ent.flipY) cur = { px: sakasa(cur.px, cur.w, cur.h), w: cur.w, h: cur.h };
      if (ent.premult) kakeru(cur.px);
      pyr = [cur]; pyr.dn = dn; maxLv = ent.mips ? 99 : 0;
      tsugi(dan2, '縮める');
    }
    function dan2() {      // 縮めた段(遠くで使う)を作る
      var c = pyr[pyr.length - 1];
      if ((c.w > 1 || c.h > 1) && pyr.length <= maxLv) return chijimu(c, function (r) { pyr.push(r); dan2(); });
      if (!(AST && ent.mise.astc !== false && pyr[0].w * pyr[0].h >= 1024)) return tsugi(function () { owari(null); }, '詰めずに置く');
      tsugi(tsumeru, '詰める');
    }
    function tsumeru() {
      var L = ent.mips ? pyr[lvI] : pyr[0], bw = (L.w + 3) >> 2, bh = (L.h + 3) >> 2;
      if (by === 0) datas[lvI] = new Uint8Array(bw * bh * 16);
      var rows = Math.max(1, Math.min(bh - by, Math.floor(SLICE / (mitsumori(HB, 0.0002) * bw)))), t0 = now(), e = Math.min(bh, by + rows);
      A.encode(L.px, L.w, L.h, lvI === 0 ? st : null, datas[lvI], by, e);
      var dt = now() - t0; hakaru(HB, dt, (e - by) * bw); by = e;
      ST_.msTsumeru += dt;
      if (by < bh) return tsugi(tsumeru, '詰める');
      if (lvI === 0) {      // いちばん細かい段が 詰め終わった → 元との近さを見る。足りなければ 詰めずに置く
        var q = A.chikasa(st);
        if (q.iro < (ent.srgb ? CFG.iro : CFG.data) || q.suki < CFG.suki || q.nijimi > CFG.nijimi || (q.warui > CFG.warui && L.w * L.h <= 65536)) { if (ent.mise.astc !== false) ST_.nama++; ent.mise.astc = false; ent.mise.q = [Math.round(q.iro), Math.round(q.suki)]; return tsugi(function () { owari(null); }, '詰めずに置く'); }
        ent.mise.astc = true;
      }
      lvI++; by = 0;
      if (ent.mips && lvI < pyr.length) return tsugi(tsumeru, '詰める');
      tsugi(function () { owari(datas); }, '描く側に置く');
    }
    tsugi(function () {
      cur = ten(d, ent.srgb); dn = dan(cur.w, cur.h, ent.opt, ent.mise.astc === false);
      tsugi(moto, '縮める');
    }, '絵を読む');
  }
  function sasu(ent) { var g = ent.near ? ent.near.tex : (ent.far ? ent.far.tex : null), i; for (i = 0; i < ent.texs.length; i++) ent.texs[i].sourceTexture = g; ent.bytes = (ent.near ? ent.near.bytes : 0) + (ent.far ? ent.far.bytes : 0); }

  // ---------- あずかる ----------
  function kagi(t) { return [t.wrapS, t.wrapT, t.magFilter, t.minFilter, t.anisotropy, t.flipY ? 1 : 0, t.premultiplyAlpha ? 1 : 0, t.colorSpace, t.generateMipmaps ? 1 : 0].join('|'); }
  function atarashiiMise(t, im) {
    var sz = ookisa(im), mise = { src: t.source, moto: im, w: sz[0], h: sz[1], blob: null, url: '', dataUrl: '', astc: undefined, q: null, ents: [], chibi: null, shimai: 0, machi: null };
    // three.js が もしも 自分で上げようとした時のための 小さな写し(ふだんは 使われない)
    var c = document.createElement('canvas'), k = 16 / Math.max(sz[0], sz[1]); c.width = Math.max(1, Math.round(sz[0] * Math.min(1, k))); c.height = Math.max(1, Math.round(sz[1] * Math.min(1, k)));
    try { c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); } catch (e) {}
    mise.chibi = c;
    if (typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement) CVUSE.set(im, (CVUSE.get(im) || 0) + 1);
    return mise;
  }
  function atarashiiEnt(mise, t, opt) {
    var mips = t.generateMipmaps !== false && t.minFilter !== 1003 && t.minFilter !== 1006;
    if (!mips && t.minFilter !== 1003 && t.minFilter !== 1006) mips = true;      // 縮めた段を使う設定なのに 作らない設定の模様は、作っておく(まっ黒を防ぐ)
    return { mise: mise, key: kagi(t), texs: [], users: [], uset: new WeakSet(), near: null, far: null, bytes: 0, want: false, m: 99, busy: false,
      srgb: t.colorSpace === T3.SRGBColorSpace, flipY: !!t.flipY, premult: !!t.premultiplyAlpha, mips: mips, wrapS: t.wrapS, wrapT: t.wrapT, mag: t.magFilter, min: t.minFilter, aniso: t.anisotropy || 1,
      opt: opt || null, manual: opt && opt.pin ? true : undefined, dn: null, rep: 1, nm: t.name || '' };
  }
  function hairu(t, key, o, opt) {
    if (TEXENT.has(t)) return TEXENT.get(t);
    if (t.isRenderTargetTexture || t.isVideoTexture || t.isCompressedTexture || t.isDataTexture || t.isCubeTexture || t.isDepthTexture || t.isExternalTexture || t.isData3DTexture || t.isDataArrayTexture || t.isFramebufferTexture ||
      (t.userData && t.userData.moyou === false) || (t.mipmaps && t.mipmaps.length) || t.format !== T3.RGBAFormat || t.type !== T3.UnsignedByteType) { SEEN.add(t); return null; }
    var mise = MISE.get(t.source), isNew = !mise;
    if (mise && mise.dame) { SEEN.add(t); return null; }
    if (!mise) {
      var im = t.image; if (!im) return null;
      var isImg = (typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement), isCv = (typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement), isBmp = (typeof ImageBitmap !== 'undefined' && im instanceof ImageBitmap);
      if (isImg) { if (!im.complete || !im.naturalWidth) return null; }
      else if (!isCv && !isBmp) { SEEN.add(t); return null; }
      var sz = ookisa(im); if (sz[0] < 1 || sz[1] < 1) return null;
      if (sz[0] * sz[1] <= 1024 && !opt) { SEEN.add(t); return null; }      // とても小さい模様は そのまま(three.js に まかせる)
      mise = atarashiiMise(t, im);
    }
    var k = kagi(t), ent = null, i;
    for (i = 0; i < mise.ents.length; i++) if (mise.ents[i].key === k) ent = mise.ents[i];
    if (!ent) {
      if (!mise.moto) {      // 同じ絵を 別の上げ方で使う模様が あとから来た(絵は もう しまってある)→ 取り出してから あずかる
        if (!mise.machi) { mise.machi = []; toridasu(mise, function (d) { var q = mise.machi; mise.machi = null; if (!d) return; mise.moto = d; q.forEach(function (x) { try { hairu(x[0], x[1], x[2], x[3]); } catch (e) { log(e, 'あとから'); } }); mise.moto = null; }); }
        mise.machi.push([t, key, o, opt]); return null;
      }
      ent = atarashiiEnt(mise, t, opt);
      try {
        var pyr = piramiddo(mise.moto, ent);
        ent.dn = pyr.dn;
        if (ent.dn.s1 >= pyr.length) ent.dn.s1 = pyr.length - 1;
        ent.far = tsukuru(ent, pyr, ent.dn.s1);
        if (ent.dn.s1 > 0 && (hajimeChu || ent.manual)) {
          // 島を開いた時: いま近くで使う物は、手元の絵が あるうちに 近く用も作ってしまう(歩いている とちゅうで見つけた模様は、見回りが 少しずつ作る)
          var m = ent.manual !== undefined ? (ent.manual ? -9 : 99) : (o ? hitsuyou(ent, o, t) : 99);
          if (m < ent.dn.s1 + CFG.yoyu && goukei() + nearBytes(ent) <= CFG.yosan) chikakuTsukuru(ent, mise.moto, pyr);
        }
      } catch (e) {
        log(e, 'あずかれない模様'); if (ent.far) gl.deleteTexture(ent.far.tex); if (ent.near) gl.deleteTexture(ent.near.tex);
        if (isNew) mise.dame = true; SEEN.add(t); return null;
      }
      mise.ents.push(ent); ENT.push(ent);
    }
    if (isNew) MISE.set(t.source, mise);
    // three.js が もう上げていたら 下ろしてもらい、これからは 外の模様として 結んでもらう
    try { t.dispose(); } catch (e2) {}
    t.isExternalTexture = true;
    ent.texs.push(t); TEXENT.set(t, ent); SEEN.add(t); TVER.set(t, t.version);
    try { t.addEventListener('dispose', suteta); } catch (e3) {}
    var r = Math.sqrt(Math.abs((t.repeat ? t.repeat.x : 1) * (t.repeat ? t.repeat.y : 1))) || 1;
    ent.rep = ent.texs.length === 1 ? r : Math.min(ent.rep, r);
    sasu(ent); ST_.hairu++;
    return ent;
  }
  function nearBytes(ent) {
    var w = ent.dn.w, h = ent.dn.h;
    if (AST && ent.mise.astc !== false && A) return A.bytes(w, h, ent.mips);
    return w * h * 4 * (ent.mips ? 1.334 : 1);
  }
  // 作った人が 模様を捨てた
  function suteta(ev) {
    var t = ev.target, ent = TEXENT.get(t); if (!ent) return;
    var i = ent.texs.indexOf(t); if (i >= 0) ent.texs.splice(i, 1);
    // three.js に返す。また使われたら 見回りが あずかり直す(それまでは 手元の小さな写しで描かれる)
    TEXENT.delete(t); SEEN.delete(t); t.sourceTexture = null; t.isExternalTexture = false;
    try { t.removeEventListener('dispose', suteta); } catch (e) {}
    if (!ent.texs.length) kesu(ent);
  }
  function kesu(ent) {
    if (ent.near) gl.deleteTexture(ent.near.tex); if (ent.far) gl.deleteTexture(ent.far.tex); ent.near = ent.far = null; ent.bytes = 0;
    var i = ENT.indexOf(ent); if (i >= 0) ENT.splice(i, 1);
    i = ent.mise.ents.indexOf(ent); if (i >= 0) ent.mise.ents.splice(i, 1);
  }
  // こちらから 名ざしで あずける(シェーダーの uniform に入れた模様など)。opt: { pin: いつも近く用にするか(あとで chikaku で変えられる)・zenbu: 大きさの上限なし・tooku: 遠く用の段 }
  function azukaru(t, opt) {
    if (!ON || !t) return false;
    try { var e = hairu(t, 'map', null, opt || {}); return !!e; } catch (er) { log(er, 'azukaru'); return false; }
  }
  // 名ざしで あずけた模様を 近く用にする(true)/ 遠く用にする(false)
  function chikaku(t, on) { var ent = t && TEXENT && TEXENT.get(t); if (!ent) return; ent.manual = !!on; ent.want = !!on; if (!on) sageru(ent); else susumeru(); }

  // ---------- 見つける ----------
  //   budget(ミリ秒)を渡すと、その時間で やめて、のこりは 少しあとに 続ける(新しい場所で 模様が たくさん出ても 画面を止めない)。
  //   近くで使う(細かさが要る)模様から 先に あずかる
  var NOKORI = false, nokoriT = 0;
  function yusen(t, o) { var im = t.image; if (!im) return 99; var sz = ookisa(im); if (!sz[0] || !sz[1]) return 99; return hitsuyou({ dn: dan(sz[0], sz[1], null, false), rep: 1 }, o, t); }
  function miru(budget) {
    if (!ON) return;
    var cand = [], t0 = now(), i, c, ent;
    scene.traverse(function (o) {
      var mm = o.material; if (!mm) return;
      var ms = Array.isArray(mm) ? mm : [mm], i, k, m, t, ent, any = false;
      for (i = 0; i < ms.length; i++) {
        m = ms[i]; if (!m) continue;
        for (k = 0; k < TEXK.length; k++) {
          t = m[TEXK[k]]; if (!t || !t.isTexture) continue;
          any = true;
          ent = TEXENT.get(t);
          if (!ent) { if (!SEEN.has(t)) cand.push([t, TEXK[k], o, 0]); continue; }
          else if (t.source.data !== ent.mise.chibi && t.source.data !== ent.mise.moto && t.source.data) { try { kaeta(ent, t); } catch (e2) { log(e2, '入れかえ'); } continue; }
          else if (t.version !== TVER.get(t)) kakikaeta(t);
          if (!ent.uset.has(o)) { ent.uset.add(o); ent.users.push(o); }
        }
      }
      if (any && !DENS.has(o)) { mitsudo(o); hako(o); }      // 形のデータが 手元にあるうちに、模様の貼り方の細かさと 物の箱を はかっておく
    });
    NOKORI = false;
    if (!cand.length) return;
    if (budget) { camYomu(); for (i = 0; i < cand.length; i++) cand[i][3] = yusen(cand[i][0], cand[i][2]); cand.sort(function (a, b) { return a[3] - b[3]; }); }
    for (i = 0; i < cand.length; i++) {
      c = cand[i]; ent = TEXENT.get(c[0]);
      if (!ent) {
        if (SEEN.has(c[0])) continue;
        if (budget && now() - t0 > budget) { NOKORI = true; break; }
        try { ent = hairu(c[0], c[1], c[2]); } catch (e) { log(e, '見つける'); SEEN.add(c[0]); ent = null; }
        if (!ent) continue;
      }
      if (!ent.uset.has(c[2])) { ent.uset.add(c[2]); ent.users.push(c[2]); }
    }
    if (NOKORI && !nokoriT) nokoriT = setTimeout(function () { nokoriT = 0; try { miru(SLICE); mawasu(); } catch (e) { log(e, '見つける(のこり)'); } }, 16);
  }
  // 作った人が 絵を入れかえた(t.image = 新しい絵; needsUpdate)→ あずかり直す
  function kaeta(ent, t) {
    var texs = ent.texs.slice(), users = ent.users.slice(), i;
    kesu(ent);
    for (i = 0; i < texs.length; i++) { TEXENT.delete(texs[i]); SEEN.delete(texs[i]); texs[i].isExternalTexture = false; texs[i].sourceTexture = null; try { texs[i].removeEventListener('dispose', suteta); } catch (e) {} }
    MISE.delete(t.source);
    for (i = 0; i < texs.length; i++) { var e2 = hairu(texs[i], 'map', users[0] || null); if (e2) users.forEach(function (u) { if (!e2.uset.has(u)) { e2.uset.add(u); e2.users.push(u); } }); else texs[i].needsUpdate = true; }
  }

  // 作った人が 同じ canvas に描きなおして needsUpdate した(あずかった模様では 見えない)→ 作る人に知らせる(1つの模様につき 1回)
  function kakikaeta(t) {
    TVER.set(t, t.version); ST_.kakikae++;
    if (window.console && ST_.kakikae <= 5) console.warn('模様係: あずかった模様が 描きなおされた。描きかえる模様には texture.userData.moyou = false を付けてください', t.name || '', t.__doko || '');
  }

  // ---------- 模様の貼り方の細かさ(uv の 1 が 何メートルか の逆) ----------
  function okisa(o) { var e = o.matrixWorld.elements; return Math.sqrt(Math.max(e[0] * e[0] + e[1] * e[1] + e[2] * e[2], e[4] * e[4] + e[5] * e[5] + e[6] * e[6], e[8] * e[8] + e[9] * e[9] + e[10] * e[10])) || 1; }
  function mitsudo(o) {
    var d = DENS.get(o); if (d !== undefined) return d;
    d = 0;
    try {
      var g = o.geometry, P = g && g.attributes && g.attributes.position, U = g && g.attributes && g.attributes.uv;
      if (o.isSprite) d = 1 / okisa(o);
      else if (o.isMesh && P && U && P.array && U.array) {
        o.updateWorldMatrix(true, false);
        var ix = g.index && g.index.array ? g.index : null, nt = Math.floor((ix ? ix.count : P.count) / 3), step = Math.max(1, Math.floor(nt / 60)), vals = [], sc = okisa(o), t, a, b, c;
        if (o.isInstancedMesh && o.instanceMatrix && o.instanceMatrix.array) { var im = o.instanceMatrix.array, mx = 0, j, q; for (j = 0; j < o.count; j += Math.max(1, Math.floor(o.count / 24))) { q = j * 16; mx = Math.max(mx, im[q] * im[q] + im[q + 1] * im[q + 1] + im[q + 2] * im[q + 2], im[q + 4] * im[q + 4] + im[q + 5] * im[q + 5] + im[q + 6] * im[q + 6], im[q + 8] * im[q + 8] + im[q + 9] * im[q + 9] + im[q + 10] * im[q + 10]); } if (mx > 0) sc *= Math.sqrt(mx); }
        for (t = 0; t < nt; t += step) {
          a = ix ? ix.getX(t * 3) : t * 3; b = ix ? ix.getX(t * 3 + 1) : t * 3 + 1; c = ix ? ix.getX(t * 3 + 2) : t * 3 + 2;
          var ax = P.getX(a), ay = P.getY(a), az = P.getZ(a), e1x = P.getX(b) - ax, e1y = P.getY(b) - ay, e1z = P.getZ(b) - az, e2x = P.getX(c) - ax, e2y = P.getY(c) - ay, e2z = P.getZ(c) - az;
          var cx = e1y * e2z - e1z * e2y, cy = e1z * e2x - e1x * e2z, cz = e1x * e2y - e1y * e2x, wa = Math.sqrt(cx * cx + cy * cy + cz * cz) * 0.5 * sc * sc;
          var u0 = U.getX(a), v0 = U.getY(a), ua = Math.abs((U.getX(b) - u0) * (U.getY(c) - v0) - (U.getX(c) - u0) * (U.getY(b) - v0)) * 0.5;
          if (wa > 1e-7 && ua > 1e-12) vals.push(Math.sqrt(ua / wa));
        }
        if (vals.length) { vals.sort(function (x, y) { return x - y; }); d = vals[Math.floor(vals.length * 0.1)]; }
      }
    } catch (e) { d = 0; }
    DENS.set(o, d); return d;
  }
  // 物の世界での箱(動いたら 作りなおす)
  var V8 = null;
  function hako(o) {
    var e = o.matrixWorld.elements, h = HAKO.get(o);
    if (h && Math.abs(h.tx - e[12]) < 0.05 && Math.abs(h.ty - e[13]) < 0.05 && Math.abs(h.tz - e[14]) < 0.05 && h.e0 === e[0] && h.e5 === e[5]) return h;
    var bb = null, g = o.geometry;
    try {
      if (o.isInstancedMesh) { if (!o.boundingBox && o.instanceMatrix && o.instanceMatrix.array && g && (g.boundingBox || (g.attributes.position && g.attributes.position.array))) o.computeBoundingBox(); bb = o.boundingBox; }
      else if (g) { if (!g.boundingBox && g.attributes && g.attributes.position && g.attributes.position.array) g.computeBoundingBox(); bb = g.boundingBox; }
    } catch (er) { bb = null; }
    h = { tx: e[12], ty: e[13], tz: e[14], e0: e[0], e5: e[5], ok: false, x0: 0, y0: 0, z0: 0, x1: 0, y1: 0, z1: 0, r: 0 };
    if (bb && isFinite(bb.min.x) && isFinite(bb.max.x)) {
      var i, x, y, z, wx, wy, wz, x0 = 1e30, y0 = 1e30, z0 = 1e30, x1 = -1e30, y1 = -1e30, z1 = -1e30;
      for (i = 0; i < 8; i++) {
        x = (i & 1) ? bb.max.x : bb.min.x; y = (i & 2) ? bb.max.y : bb.min.y; z = (i & 4) ? bb.max.z : bb.min.z;
        wx = e[0] * x + e[4] * y + e[8] * z + e[12]; wy = e[1] * x + e[5] * y + e[9] * z + e[13]; wz = e[2] * x + e[6] * y + e[10] * z + e[14];
        if (wx < x0) x0 = wx; if (wx > x1) x1 = wx; if (wy < y0) y0 = wy; if (wy > y1) y1 = wy; if (wz < z0) z0 = wz; if (wz > z1) z1 = wz;
      }
      h.ok = true; h.x0 = x0; h.y0 = y0; h.z0 = z0; h.x1 = x1; h.y1 = y1; h.z1 = z1; h.r = 0.5 * Math.sqrt((x1 - x0) * (x1 - x0) + (y1 - y0) * (y1 - y0) + (z1 - z0) * (z1 - z0));
    } else if (o.isSprite) { var s = okisa(o); h.ok = true; h.x0 = e[12] - s; h.x1 = e[12] + s; h.y0 = e[13] - s; h.y1 = e[13] + s; h.z0 = e[14] - s; h.z1 = e[14] + s; h.r = s; }
    HAKO.set(o, h); return h;
  }
  // この物の上で、この模様が 何段目の細かさで 画面に出るか(小さいほど 細かさが要る。0 より小さい = 元の細かさが ぜんぶ要る)
  var CAM = { x: 0, y: 0, z: 0, F: 900 };
  function hitsuyou(ent, o, t) {
    var h = hako(o); if (!h.ok) return -9;
    var dx = CAM.x < h.x0 ? h.x0 - CAM.x : (CAM.x > h.x1 ? CAM.x - h.x1 : 0), dy = CAM.y < h.y0 ? h.y0 - CAM.y : (CAM.y > h.y1 ? CAM.y - h.y1 : 0), dz = CAM.z < h.z0 ? h.z0 - CAM.z : (CAM.z > h.z1 ? CAM.z - h.z1 : 0);
    var dnear = Math.sqrt(dx * dx + dy * dy + dz * dz); if (dnear < 0.5) return -9;
    var dn = ent.dn, d = mitsudo(o), rep = t ? (Math.sqrt(Math.abs(t.repeat.x * t.repeat.y)) || 1) : ent.rep;
    var pxm = d > 0 ? d * rep * Math.sqrt(dn.w * dn.h) : Math.max(dn.w, dn.h) / Math.max(0.2, 2 * h.r);      // 1メートルあたりの 模様の点の数(貼り方が分からない物は「物いっぱいに1枚」と考える = いちばん用心ぶかい)
    return Math.log(pxm * dnear / CAM.F) / Math.LN2;
  }
  function camYomu() {
    camera.updateMatrixWorld(); var e = camera.matrixWorld.elements; CAM.x = e[12]; CAM.y = e[13]; CAM.z = e[14];
    var hh = RD.domElement.height || 800, fov = (camera.fov || 60) * Math.PI / 180;
    CAM.F = (hh / 2) / Math.tan(fov / 2) * (camera.zoom || 1);
  }

  // ---------- 見回り: 近く用が要る物・要らない物を決める ----------
  function goukei() { var b = 0, i; for (i = 0; i < ENT.length; i++) b += ENT[i].bytes; return b; }
  function mawasu() {
    if (!ON) return;
    camYomu();
    var i, j, ent, o, p, vis, top, m, best;
    for (i = 0; i < ENT.length; i++) {
      ent = ENT[i];
      if (ent.dn.s1 === 0) { ent.want = false; continue; }
      if (ent.manual !== undefined) { ent.want = ent.manual; ent.m = ent.manual ? -9 : 99; continue; }
      best = 99;
      for (j = ent.users.length - 1; j >= 0; j--) {
        o = ent.users[j]; vis = true; top = o;
        for (p = o; p; p = p.parent) { if (!p.visible) vis = false; top = p; }
        if (top !== scene) { ent.users.splice(j, 1); ent.uset.delete(o); continue; }
        if (!vis) continue;
        m = hitsuyou(ent, o, null); if (m < best) best = m;
        if (best <= -9) break;
      }
      ent.m = best;
      // 行ったり来たりで ばたばたしないよう、もどす時は 少し余分に離れてから
      ent.want = ent.near ? (best < ent.dn.s1 + CFG.yoyu + CFG.modori) : (best < ent.dn.s1 + CFG.yoyu);
    }
    // 予算: 近く用を ぜんぶ置くと こえるなら、遠い物(細かさが いちばん要らない物)から あきらめる
    var need = 0, list = [];
    for (i = 0; i < ENT.length; i++) { ent = ENT[i]; need += ent.far ? ent.far.bytes : 0; if (ent.want) { need += ent.near ? ent.near.bytes : nearBytes(ent); list.push(ent); } }
    if (need > CFG.yosan) {
      list.sort(function (a, b) { return b.m - a.m; });
      for (i = 0; i < list.length && need > CFG.yosan; i++) { if (list[i].manual) continue; need -= list[i].near ? list[i].near.bytes : nearBytes(list[i]); list[i].want = false; ST_.yosanOchi++; }
    }
    for (i = 0; i < ENT.length; i++) if (ENT[i].near && !ENT[i].want && !ENT[i].busy) sageru(ENT[i]);
    susumeru();
  }
  function sageru(ent) { if (!ent.near) return; var old = ent.near.tex; ent.near = null; sasu(ent); gl.deleteTexture(old); ST_.tooku++; }

  // ---------- 近く用を作る(しまった絵を取り出して) ----------
  function susumeru() {
    if (susumeChu || !ON) return;
    var i, best = null;
    for (i = 0; i < ENT.length; i++) { var e = ENT[i]; if (e.want && !e.near && !e.busy && e.dn.s1 > 0 && !(e.mise.dame2 && e.mise.dame2 > Date.now()) && (!best || e.m < best.m)) best = e; }
    if (!best) return;
    if (goukei() + nearBytes(best) > CFG.yosan + 2e6) return;
    susumeChu = true; best.busy = true;
    var mise = best.mise;
    mise.lock = (mise.lock || 0) + 1;
    toridasu(mise, function (d) {
      function owari() { best.busy = false; susumeChu = false; mise.lock--; if (!mise.lock && mise.hanasuMachi) { mise.hanasuMachi = false; hanasu(mise); } setTimeout(susumeru, 20); }
      if (!d) { mise.dame2 = Date.now() + 15000; log('絵を取り出せない', mise.url || 'しまった絵'); owari(); return; }
      var list = mise.ents.filter(function (ent) { return ent.want && !ent.near && ent.dn.s1 > 0; }), i = 0;
      (function tsugi() { if (i >= list.length) { owari(); return; } var ent = list[i++]; if (ent.near || !ent.far) { tsugi(); return; } chikakuYukkuri(ent, d, tsugi); })();
    });
  }
  function toridasu(mise, cb) {
    if (mise.moto) { cb(mise.moto); return; }
    var img = new Image(), u = '', isBlob = false, done = false;
    function owari(v) { if (done) return; done = true; if (isBlob) { try { URL.revokeObjectURL(u); } catch (e) {} } cb(v); }
    img.onload = function () { if (img.decode) img.decode().then(function () { owari(img); }, function () { owari(img); }); else owari(img); };      // 絵を ほどくのは 裏で(描くときに 画面が止まらないように)
    img.onerror = function () {
      if (isBlob && mise.blob && typeof FileReader !== 'undefined') {      // blob のアドレスを 読めない置き場(枠の中など)→ 文字に直して読む
        blobNG = true; isBlob = false;
        var fr = new FileReader(); fr.onload = function () { var i2 = new Image(); i2.onload = function () { owari(i2); }; i2.onerror = function () { owari(null); }; i2.src = fr.result; }; fr.onerror = function () { owari(null); }; fr.readAsDataURL(mise.blob);
      } else owari(null);
    };
    if (mise.url) u = mise.url; else if (mise.dataUrl) u = mise.dataUrl;
    else if (mise.blob) {
      if (blobNG && typeof FileReader !== 'undefined') { var fr2 = new FileReader(); fr2.onload = function () { img.src = fr2.result; }; fr2.onerror = function () { owari(null); }; fr2.readAsDataURL(mise.blob); return; }
      u = URL.createObjectURL(mise.blob); isBlob = true;
    } else { owari(null); return; }
    img.src = u;
  }

  // ---------- 手元を片づける(絵を しまって、canvas を放す) ----------
  var shimaiI = 0;
  function shimau() {
    var n = 0, N = ENT.length;
    while (shimaiChu < 2 && n < N) {
      var ent = ENT[shimaiI % N]; shimaiI++; n++;
      var mise = ent.mise; if (!mise.moto || mise.shimai) continue;
      shimau1(mise);
    }
  }
  function hanasu(mise) {
    var im = mise.moto; if (!im) return;
    if (mise.lock) { mise.hanasuMachi = true; return; }      // いま この絵から 近く用を作っている → 終わってから放す
    if (mise.src.data === im) mise.src.data = mise.chibi;
    mise.moto = null; mise.shimai = 2; ST_.shimau++;
    if (typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement) {
      var c = (CVUSE.get(im) || 1) - 1; CVUSE.set(im, c);
      if (c <= 0 && !im.isConnected) { try { im.width = im.height = 0; } catch (e) {} }      // ほかで使っていない canvas は 中身を放す(iPhone は こうしないと なかなか放してくれない)
    }
  }
  function shimau1(mise) {
    var im = mise.moto, isImg = (typeof HTMLImageElement !== 'undefined' && im instanceof HTMLImageElement);
    try {
      if (isImg) {
        var s = im.currentSrc || im.src || '';
        if (s && s.indexOf('blob:') !== 0) { if (s.indexOf('data:') === 0) mise.dataUrl = s; else mise.url = s; hanasu(mise); return; }
      }
      var cv = im;
      if (!(typeof HTMLCanvasElement !== 'undefined' && im instanceof HTMLCanvasElement)) { cv = document.createElement('canvas'); cv.width = mise.w; cv.height = mise.h; cv.getContext('2d').drawImage(im, 0, 0); }
      mise.shimai = 1; shimaiChu++;
      if (cv.toBlob) cv.toBlob(function (b) {
        shimaiChu--; if (b && b.size) { mise.blob = b; hanasu(mise); } else { mise.shimai = 3; }
        if (cv !== im) cv.width = cv.height = 0;
        setTimeout(function () { try { shimau(); } catch (e) {} }, 0);      // 終わったら 次の1枚へ
      }, 'image/png');
      else { shimaiChu--; mise.dataUrl = cv.toDataURL('image/png'); hanasu(mise); }
    } catch (e) { if (mise.shimai === 1 && shimaiChu > 0) shimaiChu--; mise.shimai = 3; log(e, 'しまう'); }
  }

  // ---------- 描く側が 作りなおされた(スマホで 裏に回ったあと など) ----------
  function yarinaoshi() {
    ENT.forEach(function (ent) {
      ent.near = null; ent.far = null; ent.bytes = 0; ent.busy = false;
      ent.texs.forEach(function (t) { t.sourceTexture = null; });
      toridasu(ent.mise, function (d) { if (!d) return; try { var pyr = piramiddo(d, ent); ent.far = tsukuru(ent, pyr, ent.dn.s1); sasu(ent); } catch (e) { log(e, '作りなおし'); } });
    });
  }

  // ---------- ようす ----------
  function bytesOf(t) { var ent = TEXENT && TEXENT.get(t); return ent ? ent : null; }
  function info(kuwashiku) {
    if (!ON) return { on: false, wake: WAKE };
    var b = 0, nNear = 0, nA = 0, held = 0, blob = 0, seen = [], i, far = 0, wantN = 0;
    for (i = 0; i < ENT.length; i++) {
      var e = ENT[i]; b += e.bytes; far += e.far ? e.far.bytes : 0; if (e.near) nNear++; if (e.want && !e.near) wantN++; if ((e.near || e.far || {}).astc) nA++;
      if (seen.indexOf(e.mise) < 0) { seen.push(e.mise); if (e.mise.moto && typeof HTMLCanvasElement !== 'undefined' && e.mise.moto instanceof HTMLCanvasElement) held += e.mise.w * e.mise.h * 4; if (e.mise.blob) blob += e.mise.blob.size; if (e.mise.dataUrl) blob += e.mise.dataUrl.length; }
    }
    var r = { on: true, astc: !!AST, tokyu: CFG.tokyu, yosanMB: Math.round(CFG.yosan / 1e5) / 10, gpuMB: Math.round(b / 1e4) / 100, tookuMB: Math.round(far / 1e4) / 100, n: ENT.length, chikaku: nNear, machi: wantN, tsumeta: nA,
      temotoMB: Math.round(held / 1e5) / 10, shimattaMB: Math.round(blob / 1e5) / 10, kazu: ST_, err: ERR.slice(0, 6) };
    if (kuwashiku) r.list = ENT.map(function (e2) { return { w: e2.dn.w, h: e2.dn.h, s1: e2.dn.s1, near: !!e2.near, astc: !!(e2.near || e2.far || {}).astc, bytes: e2.bytes, m: Math.round(e2.m * 10) / 10, users: e2.users.length, q: e2.mise.q, manual: e2.manual, shimai: e2.mise.shimai }; });
    return r;
  }

  window.OBRA_moyou = { hajime: hajime, on: function () { return ON; }, miru: function () { if (ON) { var t0 = now(); try { miru(hajimeChu ? HAJIME_MS : SLICE * 2); mawasu(); } catch (e) { log(e, '見る'); } if (hajimeChu && ENT.length) { hajimeChu = false; ST_.msHajime = Math.round(now() - t0); } } }, mawasu: mawasu,
    azukaru: azukaru, chikaku: chikaku, info: info, bytesOf: bytesOf, cfg: function () { return CFG; } };
})();
