/* オブラ・エテルナ 花火の浜の あそび(2026-12-19 浜辺の係)
   ノブさんが選んだ 3つの しくみ:
     1. 願いの花火: 浜の「願いの花火」の台に 近づくと ボタン。ひとこと(20文字まで)を書くと、名札になって 台に出て、
        それが 筒から 上がって、空で 字の形の花火になる。花火の時間でなくても 上げられる。見えるのは 自分の画面だけ・保存しない。
        悪い言葉・電話番号・メール・ネットのアドレスは「＊＊＊」(下の fuseru。仲間の島の見張り nakama_mihari.js と あとで そろえられる形)。
     2. たき火で マシュマロ: たき火(会場の2つ)と S'MORES の屋台の 火のテーブルに 近づくと ボタン。串を 手に持って 火に かざす。
        白 → きつね色 → こげ → 燃える。ちょうどいい所で「食べる」。焼け具合で ひとこと。くり返し 遊べる。串は 手に持つ(地面に 置かない)。
     3. 屋台めぐりのスタンプ: 6軒の 屋台の前に 立つと スタンプ。カードは 右上に 小さく。6つで 特等席のデッキ(会場の デッキの 西の はし)に 入れる。
        スタンプは 端末に 覚える(localStorage)。日本の日付が かわると やり直し。
   ・数字は 設計図 sekkeizu/machi/hamabe.json の「あそび」。説明は docs/hamabe.md の 16。
   ・形(台・のぼり・筒・特等席の ソファ・ロープ)は hamabe.js の 同じ材料の形に 入れる(描く回数を ふやさない)。
     ふえるのは: 特等席の 門のロープ(入れない間だけ 1)・マシュマロ(焼いている間だけ 1)・願いの花火(上がっている間だけ 2)。
   ・撮影モード(?satsuei=1)・写真モードでは ボタン・カード・ふきだしを 出さない。?asobi=0 で 入らない。
   ・hamabe.js から 呼ばれる: signs(list) → build(api) → tick(dt) / night(n)。古い iPhone でも動くよう ES5 だけで書く。 */
(function () {
  'use strict';
  var OFF = /[?&](hamabe|asobi)=0/.test(location.search);
  var SATSUEI = /[?&]satsuei=1/.test(location.search);
  var A = null, CF = null, THREE = null, H = null, READY = false, TT = 0, uiT = 0, NIGHT = 0;
  var TAU = Math.PI * 2;
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pickOne(L) { return L[Math.floor(Math.random() * L.length)]; }
  function yawTo(fx, fy, tx, ty) { return Math.atan2(-(tx - fx), ty - fy); }          // 島の向き(前 = (-sin, cos))
  function hexc(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }
  function cps(s) { return Array.from ? Array.from(String(s || '')) : String(s || '').split(''); }

  // ================= 言葉の見張り(小さな関数。仲間の島の見張りと 同じ形: { text, masked }) =================
  //   見つけ方: 全角/半角・カタカナ/ひらがな・大文字/小文字を そろえ、空白や記号を 飛ばして さがす。
  //   よい言葉(シネマ・くずもち など)の中の 悪い言葉は 消さない。言葉の表に 足すときは ひらがな(漢字は そのまま)で書く。
  var MASK = '＊＊＊';
  var WARUI = ['しね', '死ね', 'しんでくれ', '死んでくれ', 'ころす', '殺す', '殺せ', 'ころせ', 'ころしてやる', 'きえろ', '消えろ', 'くたばれ',
    'うざい', 'うぜえ', 'うぜー', 'きもい', 'きしょい', 'きっしょ', '気持ち悪い', 'ぶす', 'でぶ', 'くず', 'くそ', '糞', 'ばかやろう', 'ばかやろ', 'ばーか', 'あほんだら', 'ごみくず',
    'きちがい', '気違い', 'がいじ', 'かたわ', 'めくら', 'つんぼ', 'しなじん', '支那人',
    'ちんこ', 'ちんぽ', 'まんこ', 'おっぱい', 'せっくす', 'えっち', 'えろい', 'えろどうが', 'えろ動画', 'えろがぞう', 'えろ画像', 'れいぷ', 'ぽるの', 'おなにー', 'やらせろ',
    'fuck', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'asshole', 'pussy', 'porn', 'sex', 'rape', 'kys', 'whore', 'slut', 'faggot', 'dick',
    'でんわばんごう', '電話番号', '住所', 'めあど', 'めーるあどれす', 'らいんこうかん', 'らいん交換', 'line交換', 'lineid', 'らいんid', 'いんすたおしえ', 'あっとまーく', 'どっとこむ', 'どっとじぇーぴー'];
  var YOI = ['しねま', 'しねん', 'ころすけ', 'ぶすっ', 'くずもち', 'くずきり', 'くずゆ', 'くずれ', 'くずす', 'くずし', 'くずさ', 'くずせ', 'くずの', 'くずは', 'くそうず', 'がいじん', 'えっちら',
    'ちんこう', 'まんこう', 'すまんこ', 'sexy', 'sussex', 'essex', 'grape', 'drape', 'scrape', 'trapeze', 'dickens'];
  var KAN = { '〇': '0', '零': '0', '一': '1', '二': '2', '三': '3', '四': '4', '五': '5', '六': '6', '七': '7', '八': '8', '九': '9' };
  function soroe(C, keepSep) {
    var out = [], at = [];
    for (var i = 0; i < C.length; i++) {
      var n = C[i]; try { n = n.normalize('NFKC'); } catch (e) { }
      var B = cps(n.toLowerCase());
      for (var k = 0; k < B.length; k++) {
        var c = B[k], code = c.charCodeAt(0);
        if (code >= 0x30A1 && code <= 0x30F6) c = String.fromCharCode(code - 0x60);
        if (!keepSep && !/[0-9a-zぁ-ゖー一-鿿々]/.test(c)) continue;
        out.push(c); at.push(i);
      }
    }
    return { s: out.join(''), at: at, n: out };
  }
  function sagasu(C) {
    var hits = [];
    function mark(a, b) { if (b >= a) hits.push([a, b]); }
    var W = soroe(C, false), s = W.s, ok = [], p, q, i, j;
    YOI.forEach(function (y) { p = s.indexOf(y); while (p >= 0) { for (q = p; q < p + y.length; q++) ok[q] = 1; p = s.indexOf(y, p + 1); } });
    WARUI.forEach(function (w) {
      p = s.indexOf(w);
      while (p >= 0) { var all = true; for (q = p; q < p + w.length; q++) if (!ok[q]) { all = false; break; } if (!all) mark(W.at[p], W.at[p + w.length - 1]); p = s.indexOf(w, p + 1); }
    });
    var R = soroe(C, true), rs = R.n;                    // 数字の並び(電話番号): 間に 空白・-・ー・.・( ) が 2つまで 入っても 1つの並び
    i = 0;
    while (i < rs.length) {
      var d0 = KAN[rs[i]] || rs[i];
      if (/[0-9]/.test(d0) || (rs[i] === '+' && i + 1 < rs.length && /[0-9]/.test(KAN[rs[i + 1]] || rs[i + 1]))) {
        var cnt = 0, first = null, gap = 0, last = i; j = i;
        while (j < rs.length) {
          var dj = KAN[rs[j]] || rs[j];
          if (/[0-9]/.test(dj)) { cnt++; if (first === null) first = dj; last = j; gap = 0; }
          else if (/[\s\-‐-―−ーｰ.()+]/.test(rs[j]) && gap < 2) gap++;
          else break;
          j++;
        }
        if (cnt >= 9 || (first === '0' && cnt >= 7) || (rs[i] === '+' && cnt >= 8)) mark(R.at[i], R.at[last]);
        i = Math.max(j, i + 1);
      } else i++;
    }
    var rstr = R.s, RX = [/[a-z0-9._%+\-]+\s*@\s*[a-z0-9\-]+(\s*[.。]\s*[a-z0-9\-]+)*/g, /@\s*[a-z0-9_.]{2,}/g, /(h\s*t\s*t\s*p\s*s?\s*:?\s*\/\s*\/|www\s*[.。])\S*/g,
      /[a-z0-9\-]+(\s*[.。]\s*[a-z0-9\-]+)*\s*[.。]\s*(com|net|org|jp|co|io|me|ly|be|gl|info|xyz|app|dev|tv|to|link|site|page|biz|us|uk|cn|kr|ru|cc|ws|gg|online|shop|store|club|top|vip|live|fun)(?![a-z])(\s*\/\S*)?/g];
    RX.forEach(function (rx) {
      rx.lastIndex = 0; var m;
      while ((m = rx.exec(rstr))) { if (!m[0].length) { rx.lastIndex++; continue; } var pre = cps(rstr.slice(0, m.index)).length, len = cps(m[0]).length; mark(R.at[pre], R.at[pre + len - 1]); }
    });
    return hits;
  }
  // 書いた言葉 → 見せる言葉(max 文字まで)。悪い所は ＊＊＊(つづいた所は 1つに)
  function fuseru(s, max) {
    var t = String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').replace(/^\s+|\s+$/g, '');
    var C = cps(t).slice(0, 80); if (!C.length) return { text: '', masked: false };
    var cut = [], out = '', inCut = false, any = false, i;
    sagasu(C).forEach(function (h) { for (var k = h[0]; k <= h[1]; k++) cut[k] = 1; });
    for (i = 0; i < C.length; i++) { if (cut[i]) { if (!inCut) { out += MASK; inCut = true; any = true; } } else { out += C[i]; inCut = false; } }
    return { text: cps(out).slice(0, max || 20).join('').replace(/\s+$/, ''), masked: any };          // 見つけるのは 全部の文で、切るのは そのあと(切れ目に かかった 番号も 見のがさない)
  }
  window.OBRA_hamabeKotoba = { fuseru: fuseru, MASK: MASK };

  // ================= 場所 =================
  var POST = null, TUBE = null, FIRES = [], STALLS = [], VIP = null;
  function prep() {
    var C = A.CFG, W = CF['願いの花火'], M = CF['マシュマロ'];
    POST = { x: W['台'][0], y: W['台'][1] }; POST.z = A.hT(POST.x, POST.y);
    TUBE = { x: W['筒'][0], y: W['筒'][1] }; TUBE.z = A.hT(TUBE.x, TUBE.y);
    FIRES = [];
    C['会場']['たき火'].forEach(function (p, j) { var z = A.hT(p[0], p[1]); FIRES.push({ x: p[0], y: p[1], z: z, zm: z + 0.95, off: 0.3, r: M['近づく'][0], name: 'たき火' + (j + 1) }); });
    var Z = C['会場']['屋台'], shops = Z['店'];
    shops.forEach(function (sh, k) {
      var cx = Z['x'][0] + Z['間'] * k, yF = Z['y'][0], yB = Z['y'][1], yc = (yF + yB) / 2;
      STALLS.push({ k: k, cx: cx, name: sh['名'], bg: sh['看板の地'], fg: sh['看板の字'], mark: (CF['スタンプ']['しるし'] || [])[k] || '★', dwell: 0 });
      if (sh['種類'] === 'sumoa') {                 // hamabe.js の buildStalls と 同じ 計算(焚き火のテーブル)
        var zmax = Math.max(A.hT(cx - 3, yF - 3), A.hT(cx + 3, yF - 3), A.hT(cx - 3, yB), A.hT(cx + 3, yB), A.hT(cx, yc)), zT = zmax + 0.1, tw = Z['幅'] + 1.1;
        var fx = cx - tw / 2 + 0.75, fy = yF - 2.65 + 0.95;
        FIRES.push({ x: fx, y: fy, z: zT + 0.4, zm: zT + 0.4 + 0.5, off: 0.12, r: M['近づく'][1], name: "S'MORES の火" });
      }
    });
  }

  // ================= 形(同じ材料の形に 入れる) =================
  var DRIFT = [0.74, 0.66, 0.55], DARKW = [0.3, 0.24, 0.2], OAK = [0.68, 0.49, 0.31], BAMB = [0.62, 0.66, 0.38], BRASS = [0.8, 0.62, 0.3], VELVET = [0.5, 0.05, 0.1], CREAM = [0.95, 0.91, 0.82];
  function buildPost() {
    var x = POST.x, y = POST.y, z = POST.z, G = A.G, WV = A.linB(G.vw), CV = A.linB(G.vc), GV = A.linB(G.vg), k;
    // 台(書く台): 4本の脚・ななめの天板(人は 北の 浜みちから 来る)・前の板に 看板「願いの花火」
    [[-0.52, 0.2], [0.52, 0.2], [-0.52, -0.22], [0.52, -0.22]].forEach(function (o) { WV.beam([x + o[0], y + o[1], z - 0.15], [x + o[0], y + o[1], z + (o[1] > 0 ? 0.94 : 1.06)], 0.045, 0.045, 6, DRIFT, true); });
    WV.quad([x - 0.64, y + 0.32, z + 0.96], [x + 0.64, y + 0.32, z + 0.96], [x + 0.64, y - 0.32, z + 1.1], [x - 0.64, y - 0.32, z + 1.1], OAK);          // 天板
    WV.quad([x + 0.64, y + 0.32, z + 0.92], [x - 0.64, y + 0.32, z + 0.92], [x - 0.64, y + 0.32, z + 0.96], [x + 0.64, y + 0.32, z + 0.96], [0.5, 0.36, 0.22]);
    WV.box(x, y + 0.29, z + 0.46, 1.36, 0.04, 0.46, 0, DARKW);                                                                       // 前の板(看板の うら)
    A.addSign('negai', [x + 0.62, y + 0.315, z + 0.5], [x - 0.62, y + 0.315, z + 0.5], 0.33, [0, 1, 0]);
    for (k = 0; k < 3; k++) CV.box(x - 0.32 + k * 0.03, y - 0.02, z + 1.02 + k * 0.012, 0.22, 0.12, 0.012, 0.15 * k, CREAM);        // 名札の紙(重ねて)
    WV.beam([x - 0.05, y - 0.05, z + 1.05], [x + 0.13, y + 0.04, z + 1.05], 0.008, 0.006, 5, [0.2, 0.3, 0.55], true);              // えんぴつ
    WV.beam([x + 0.38, y - 0.08, z + 1.05], [x + 0.38, y - 0.08, z + 1.12], 0.1, 0.1, 8, DARKW, true);                              // ちょうちん
    GV.sphere(x + 0.38, y - 0.08, z + 1.27, 0.13, 8, 6, [1.0, 0.86, 0.62]); WV.beam([x + 0.38, y - 0.08, z + 1.39], [x + 0.38, y - 0.08, z + 1.44], 0.07, 0.04, 8, DARKW, true);
    A.bulb(A.LY, x + 0.38, y - 0.08, z + 1.27, [1.0, 0.74, 0.42], 0.75, 0, 0);
    // のぼり(竹の竿・紺の布・字は 書かない。花火の 線の しるし)
    var px = x + 1.9, py = y + 1.25, zt = z + 3.25;          // 台の 東の 手前(花火を 見上げる 目の前に 入らない所。布は 外がわ = 東へ)
    WV.beam([px, py, z - 0.2], [px, py, zt + 0.1], 0.035, 0.03, 6, BAMB, true);
    WV.beam([px, py, zt], [px + 0.62, py, zt], 0.014, 0.014, 4, BAMB, true);
    var cw = 0.56, c0 = zt - 0.02, c1 = z + 1.45, NAVY = [0.2, 0.27, 0.5], GOLD = [0.93, 0.76, 0.42], cx0 = px + 0.04;
    CV.quad([cx0, py, c1], [cx0 + cw, py, c1], [cx0 + cw, py, c0], [cx0, py, c0], NAVY, null, [0, 1, 0]);
    for (k = 0; k < 4; k++) CV.quad([cx0 + k * cw / 4 + 0.01, py, c1 - 0.12 - (k % 2) * 0.05], [cx0 + (k + 1) * cw / 4 - 0.01, py, c1 - 0.12 - ((k + 1) % 2) * 0.05], [cx0 + (k + 1) * cw / 4 - 0.01, py, c1], [cx0 + k * cw / 4 + 0.01, py, c1], NAVY, null, [0, 1, 0]);   // すその ぎざぎざ
    var mx = cx0 + cw / 2, mz = (c0 + c1) / 2 + 0.25;
    [0.012, -0.012].forEach(function (off) {
      for (k = 0; k < 10; k++) { var a = k / 10 * TAU + 0.3, r0 = 0.05, r1 = 0.2 + (k % 2) * 0.05, ca = Math.cos(a), sa = Math.sin(a), nx = -sa * 0.012, nz = ca * 0.012;
        CV.quad([mx + ca * r0 - nx, py + off, mz + sa * r0 - nz], [mx + ca * r1 - nx, py + off, mz + sa * r1 - nz], [mx + ca * r1 + nx, py + off, mz + sa * r1 + nz], [mx + ca * r0 + nx, py + off, mz + sa * r0 + nz], GOLD, null, [0, off > 0 ? 1 : -1, 0]); }
      for (k = 0; k < 3; k++) CV.quad([mx - 0.2, py + off, mz - 0.42 - k * 0.12], [mx + 0.2 - k * 0.07, py + off, mz - 0.42 - k * 0.12], [mx + 0.2 - k * 0.07, py + off, mz - 0.4 - k * 0.12], [mx - 0.2, py + off, mz - 0.4 - k * 0.12], GOLD, null, [0, off > 0 ? 1 : -1, 0]);     // 読めない線
    });
    A.bulb(A.LY, px, py, zt + 0.16, [1.0, 0.82, 0.5], 0.4, 4, 0); A.bulb(A.LY, px + 0.62, py, zt - 0.02, [1.0, 0.6, 0.8], 0.25, 8, 0);
    A.addRect(x, y, 0.66, 0.34, 0, 0.05); A.addBlock(px, py, 0.12);
    // 打ち上げの筒(竹・木の箱の上)
    var tx = TUBE.x, ty = TUBE.y, tz = TUBE.z;
    WV.box(tx, ty, tz - 0.1, 0.62, 0.62, 0.42, 0.2, OAK); WV.box(tx, ty, tz + 0.3, 0.66, 0.66, 0.04, 0.2, DARKW);
    WV.beam([tx, ty, tz + 0.3], [tx, ty, tz + 1.25], 0.13, 0.12, 10, BAMB, true); WV.beam([tx, ty, tz + 0.75], [tx, ty, tz + 0.8], 0.135, 0.135, 10, [0.5, 0.52, 0.28], false);
    WV.beam([tx, ty, tz + 1.2], [tx, ty, tz + 1.26], 0.14, 0.14, 10, VELVET, false);                                                   // 赤い ひも
    GV.disc(tx, ty, tz + 1.255, 0.1, 10, [1.0, 0.62, 0.28]); A.bulb(A.LY, tx, ty, tz + 1.3, [1.0, 0.6, 0.25], 0.35, 4, 0);
    // (のぼりと 筒を つなぐ 電球の ひもは やめた: 見上げた 花火の 前を 横切るため)
    A.addBlock(tx, ty, 0.45);
  }
  // 特等席(会場のデッキの 西の はし): ソファ・ひくい机(飲み物は 机の上)・ストーブ・光の天井・赤いロープと 門
  function buildVip() {
    var V = CF['特等席'], X = V['仕切りのx'], g0 = V['門のy'][0], g1 = V['門のy'][1], z = A.DECK_Z, G = A.G, WV = A.linB(G.vw), CV = A.linB(G.vc), GV = A.linB(G.vg), yN = null, yS = null, y, k;
    for (y = -548; y > -572; y -= 0.05) { if (A.inDeck(X, y)) { if (yN === null) yN = y; yS = y; } }
    if (yN === null) return;
    VIP = { X: X, g0: g0, g1: g1, yN: yN, yS: yS, z: z, gx: X + 0.9, gy: (g0 + g1) / 2 };
    // ロープの くい(真ちゅう色)と 赤いロープ(門のところは 別の形 = あくと 消える)
    var posts = [yN - 0.18, (yN + g1) / 2, g1, g0, (g0 + yS) / 2, yS + 0.18];
    posts.forEach(function (py) { WV.beam([X, py, z], [X, py, z + 0.04], 0.15, 0.15, 10, mulc3(BRASS, 0.7), true); WV.beam([X, py, z + 0.04], [X, py, z + 0.95], 0.028, 0.028, 6, BRASS, true); GV.sphere(X, py, z + 0.99, 0.055, 6, 4, [1.0, 0.82, 0.5]); A.addBlock(X, py, 0.17); });
    for (k = 0; k + 1 < posts.length; k++) {
      if (posts[k] === g1) continue;
      var pts = A.catenary([X, posts[k], z + 0.86], [X, posts[k + 1], z + 0.86], 0.14, 6);
      for (var q = 1; q < pts.length; q++) WV.beam(pts[q - 1], pts[q], 0.024, 0.024, 5, VELVET);
      A.addSeg(X, posts[k], X, posts[k + 1], 0.1);
    }
    // 門のロープ(入れない間だけ 見える)
    var GB = new A.Batch(), gp = A.catenary([X, g1, z + 0.86], [X, g0, z + 0.86], 0.12, 6), GL = A.linB(GB);
    for (k = 1; k < gp.length; k++) GL.beam(gp[k - 1], gp[k], 0.026, 0.026, 6, VELVET);
    GL.sphere(X, g1 - 0.06, z + 0.86, 0.035, 5, 4, BRASS); GL.sphere(X, g0 + 0.06, z + 0.86, 0.035, 5, 4, BRASS);
    VIP.rope = GB.mesh(new THREE.MeshLambertMaterial({ vertexColors: true }), A.root, '特等席の 門のロープ');
    // 札「特等席」(東から 来る人に 読める・門の 北の くいの となり)
    var sx = X + 0.2, sy0 = g1 + 0.25, sy1 = g1 + 1.25;
    [sy0 + 0.08, sy1 - 0.08].forEach(function (py) { WV.beam([sx, py, z], [sx, py, z + 1.28], 0.025, 0.025, 5, DARKW, true); });
    WV.box(sx - 0.03, (sy0 + sy1) / 2, z + 0.98, 0.04, sy1 - sy0 + 0.08, 0.31, 0, DARKW);
    A.addSign('vip', [sx + 0.001, sy0, z + 1.01], [sx + 0.001, sy1, z + 1.01], 0.25, [1, 0, 0]);
    A.addSeg(sx, sy0, sx, sy1, 0.08);
    // じゅうたん・ソファ2つ(南を向く = 花火の まんなか)・ひくい机・ストーブ
    var RUG = [0.42, 0.12, 0.16], RUG2 = [0.82, 0.66, 0.42];
    flatQ(CV, 14.95, 18.25, -560.0, -555.5, z + 0.012, RUG); flatQ(CV, 15.15, 18.05, -559.8, -555.7, z + 0.018, mulc3(RUG, 1.25)); flatQ(CV, 15.35, 17.85, -559.6, -555.9, z + 0.024, RUG);
    for (k = 0; k < 2; k++) { flatQ(CV, 15.0 + k * 3.18, 15.07 + k * 3.18, -559.95, -555.55, z + 0.03, RUG2); }
    [[15.75, -555.95], [17.65, -556.25]].forEach(function (s, i) { sofa(WV, CV, s[0], s[1], z, i); A.addRect(s[0], s[1], 0.8, 0.42, 0, 0.04); });
    var tx = 16.65, ty = -557.75;
    WV.beam([tx, ty, z], [tx, ty, z + 0.04], 0.32, 0.32, 14, DARKW, true); WV.beam([tx, ty, z + 0.04], [tx, ty, z + 0.42], 0.05, 0.05, 6, DARKW, true);
    WV.beam([tx, ty, z + 0.42], [tx, ty, z + 0.47], 0.46, 0.46, 18, OAK, true);
    mug(WV, tx - 0.17, ty + 0.12, z + 0.47, [0.7, 0.16, 0.16]); mug(WV, tx + 0.2, ty + 0.06, z + 0.47, [0.92, 0.9, 0.84]);
    WV.box(tx + 0.02, ty - 0.18, z + 0.47, 0.26, 0.16, 0.025, 0.3, [0.9, 0.88, 0.82]);                                     // お皿(マシュマロ3つ)
    for (k = 0; k < 3; k++) WV.beam([tx - 0.05 + k * 0.06, ty - 0.2 + (k % 2) * 0.04, z + 0.495], [tx - 0.05 + k * 0.06, ty - 0.2 + (k % 2) * 0.04, z + 0.53], 0.024, 0.024, 8, [0.97, 0.95, 0.9], true);
    WV.beam([tx - 0.05, ty - 0.02, z + 0.47], [tx - 0.05, ty - 0.02, z + 0.5], 0.08, 0.08, 8, DARKW, true); GV.beam([tx - 0.05, ty - 0.02, z + 0.5], [tx - 0.05, ty - 0.02, z + 0.66], 0.065, 0.065, 8, [1.0, 0.8, 0.52], true);   // ランタン
    A.bulb(A.LY, tx - 0.05, ty - 0.02, z + 0.6, [1.0, 0.72, 0.4], 0.7, 0, 0); A.addBlock(tx, ty, 0.5); A.deckLight(tx, ty, 1.1);
    var hx = 14.75, hy = -553.85;
    WV.beam([hx, hy, z], [hx, hy, z + 0.04], 0.28, 0.28, 10, DARKW, true); WV.beam([hx, hy, z + 0.04], [hx, hy, z + 2.05], 0.035, 0.035, 6, [0.55, 0.58, 0.62], true);
    WV.beam([hx, hy, z + 2.02], [hx, hy, z + 2.26], 0.05, 0.48, 12, [0.42, 0.44, 0.48], false); GV.sphere(hx, hy, z + 1.98, 0.09, 6, 4, [1, 0.55, 0.2]);
    A.bulb(A.LY, hx, hy, z + 1.96, [1.0, 0.55, 0.2], 1.1, 0, 0); A.bulb(A.LY, hx, hy, z + 0.6, [1.0, 0.5, 0.2], 1.3, 3, 0); A.addBlock(hx, hy, 0.32); A.deckLight(hx, hy, 0.8);
    // 光の天井(3本の 竿に 電球の ひも)
    var P3 = [[14.35, -553.35], [18.6, -553.2], [16.35, -561.1]], top = z + 2.7;
    P3.forEach(function (p) { WV.beam([p[0], p[1], z - 0.05], [p[0], p[1], top + 0.1], 0.04, 0.035, 6, DRIFT, true); GV.sphere(p[0], p[1], top + 0.14, 0.05, 6, 4, [1, 0.86, 0.55]); A.addBlock(p[0], p[1], 0.12); });
    for (k = 0; k < 3; k++) { var a = P3[k], b = P3[(k + 1) % 3]; A.strand(A.LY, A.catenary([a[0], a[1], top], [b[0], b[1], top], 0.5, 10), 0.3, function (d, n) { return n % 4 === 0 ? [1.0, 0.95, 0.88] : (n % 9 === 4 ? [1.0, 0.5, 0.7] : [1.0, 0.78, 0.42]); }, 0.11, 1, k * 3); }
    A.strand(A.LY, A.catenary([P3[0][0], P3[0][1], top - 0.05], [(P3[1][0] + P3[2][0]) / 2, (P3[1][1] + P3[2][1]) / 2, top - 0.05], 0.7, 10), 0.34, function () { return [1.0, 0.86, 0.6]; }, 0.1, 8, 1);
  }
  function mulc3(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function flatQ(B, x0, x1, y0, y1, z, c) { B.quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z], c, null, [0, 0, 1]); }
  function mug(WV, x, y, z, c) { WV.beam([x, y, z], [x, y, z + 0.1], 0.04, 0.045, 8, c, true); WV.beam([x + 0.045, y, z + 0.03], [x + 0.065, y, z + 0.07], 0.01, 0.01, 4, c, true); WV.beam([x, y, z + 0.09], [x, y, z + 0.092], 0.038, 0.038, 8, [0.36, 0.2, 0.1], false); }
  // ふっくらした クッション(角の丸い箱: 球を 箱に 近づけた形。e が 小さいほど 四角い)
  function pillow(B, cx, cy, z0, sx, sy, sz, c, e, tilt) {
    var SW = 14, SH = 8, rows = [], i, j, cl = A.lin(c), hx = sx / 2, hy = sy / 2, hz = sz / 2, zc = z0 + hz, ct = Math.cos(tilt || 0), st = Math.sin(tilt || 0);
    function sg(t) { return (t < 0 ? -1 : 1) * Math.pow(Math.abs(t), e); }
    for (j = 0; j <= SH; j++) {
      var ph = Math.PI * j / SH, row = [];
      for (i = 0; i <= SW; i++) {
        var th = TAU * i / SW, nx = Math.sin(ph) * Math.cos(th), ny = Math.sin(ph) * Math.sin(th), nz = Math.cos(ph);
        var lx = sg(nx) * hx, ly = sg(ny) * hy, lz = sg(nz) * hz, py = ly * ct - lz * st, pz = ly * st + lz * ct, my = ny * ct - nz * st, mz = ny * st + nz * ct;   // うしろへ 少し たおす(背もたれ)
        var sh = 0.92 + 0.08 * nz;
        row.push(B.v(cx + lx, cy + py, zc + pz, nx, my, mz, [cl[0] * sh, cl[1] * sh, cl[2] * sh]));
      }
      rows.push(row);
    }
    for (j = 0; j < SH; j++) for (i = 0; i < SW; i++) { B.t(rows[j][i], rows[j][i + 1], rows[j + 1][i + 1]); B.t(rows[j][i], rows[j + 1][i + 1], rows[j + 1][i]); }
  }
  // 毛布: 背もたれに かけて、うしろへ たれる(うしろから 見ても ソファと 分かる)。すそに 白い しまと ふさ
  function drape(CV, x0, x1, yF, yB, zTop, zFront, zBack, c) {
    var N = 8, k, stripe = [0.95, 0.92, 0.84];
    function fy(x) { return yB + 0.018 * Math.sin((x - x0) * 17) + 0.012; }                    // なだらかな ひだ(となりと つながる)
    for (k = 0; k < N; k++) {
      var a = x0 + (x1 - x0) * k / N, b = x0 + (x1 - x0) * (k + 1) / N, ya = fy(a), yb = fy(b), na = [0, 1, 0];
      CV.quad([a, yF, zFront], [b, yF, zFront], [b, yF + 0.06, zTop + 0.02], [a, yF + 0.06, zTop + 0.02], c, null);                         // 前がわ
      CV.quad([a, yF + 0.06, zTop + 0.02], [b, yF + 0.06, zTop + 0.02], [b, yb, zTop - 0.02], [a, ya, zTop - 0.02], c, null, [0, 0, 1]);   // 上
      CV.quad([a, ya, zTop - 0.02], [b, yb, zTop - 0.02], [b, yb + 0.03, zBack + 0.07], [a, ya + 0.03, zBack + 0.07], c, null, na);        // うしろへ たれる
      CV.quad([a, ya + 0.03, zBack + 0.07], [b, yb + 0.03, zBack + 0.07], [b, yb + 0.032, zBack + 0.035], [a, ya + 0.032, zBack + 0.035], stripe, null, na);   // しま
      CV.quad([a, ya + 0.032, zBack + 0.035], [b, yb + 0.032, zBack + 0.035], [b, yb + 0.034, zBack], [a, ya + 0.034, zBack], c, null, na);
      CV.quad([a + 0.01, ya + 0.034, zBack], [b - 0.01, yb + 0.034, zBack], [b - 0.02, yb + 0.035, zBack - 0.05], [a + 0.02, ya + 0.035, zBack - 0.05], mulc3(stripe, 0.9), null, na);   // ふさ
    }
  }
  function sofa(WV, CV, cx, cy, z, i) {          // 2人がけ(背もたれは 北・座る人は 南を向く)。i=0 生成りに 赤い毛布、i=1 深い赤に 生成りの毛布
    var B = A.G.vc, w = 1.62, d = 0.86, KINARI = [0.96, 0.92, 0.82], AKA = [0.55, 0.1, 0.12], BODY = i ? AKA : KINARI, CU = i ? [0.6, 0.13, 0.15] : [0.94, 0.9, 0.8], TH = i ? KINARI : AKA, LEG = [0.3, 0.2, 0.13];
    var yF = cy - d / 2, yB = cy + d / 2;
    [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { WV.beam([cx + q[0] * (w / 2 - 0.1), cy + q[1] * (d / 2 - 0.1), z], [cx + q[0] * (w / 2 - 0.1), cy + q[1] * (d / 2 - 0.1), z + 0.1], 0.03, 0.022, 6, LEG, true); });
    pillow(B, cx, cy, z + 0.08, w, d, 0.26, BODY, 0.28);                                                 // 土台(布ばり・角が 丸い)
    pillow(B, cx, yB - 0.12, z + 0.2, w - 0.06, 0.24, 0.66, BODY, 0.3, -0.12);                           // 背もたれ(うしろも 布ばり)
    [-1, 1].forEach(function (sd) { pillow(B, cx + sd * (w / 2 - 0.1), cy + 0.02, z + 0.22, 0.22, d - 0.04, 0.36, BODY, 0.32); });   // ひじかけ(丸い)
    pillow(B, cx - 0.36, cy - 0.08, z + 0.3, 0.66, 0.6, 0.17, CU, 0.42);                                // 座面の クッション(ふくらみ)
    pillow(B, cx + 0.36, cy - 0.08, z + 0.3, 0.66, 0.6, 0.17, mulc3(CU, 0.97), 0.42);
    pillow(B, cx - 0.35, yB - 0.27, z + 0.43, 0.6, 0.18, 0.42, mulc3(CU, 0.98), 0.45, -0.2);             // 背の クッション
    pillow(B, cx + 0.35, yB - 0.27, z + 0.43, 0.6, 0.18, 0.42, mulc3(CU, 0.95), 0.45, -0.2);
    pillow(B, cx + (i ? 0.52 : -0.52), yB - 0.36, z + 0.47, 0.3, 0.13, 0.28, TH, 0.5, -0.35);           // 小さい クッション
    drape(CV, cx - (i ? 0.1 : 0.62), cx + (i ? 0.62 : 0.1), yB - 0.2, yB + 0.09, z + 0.9, z + 0.62, z + 0.46, TH);   // 背に かけた 毛布
  }

  // ================= スタンプ(端末に 覚える・日本の日付で やり直し) =================
  var KEY = 'obra_hamabe_stamp_v1', ST = { d: '', s: [] }, UNLOCK = false, inVipNow = false, vipHintT = -99, vipWelcome = false;
  function jstDay() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
  function stLoad() {
    var d = jstDay(), o = null;
    try { o = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) { o = null; }
    ST = (o && o.d === d && o.s && o.s.length !== undefined) ? { d: d, s: o.s.filter(function (k) { return k >= 0 && k < STALLS.length; }) } : { d: d, s: [] };
  }
  function stSave() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) { } }
  function stDone() { return STALLS.length > 0 && ST.s.length >= STALLS.length; }
  function stAdd(k) {
    if (ST.d !== jstDay()) stLoad();
    if (ST.s.indexOf(k) >= 0) return false;
    ST.s.push(k); stSave(); cardDraw(true);
    if (stDone()) toast('✨ スタンプ 6つ! 特等席のデッキ(会場の 西の はし)に 入れます', 4200);
    return true;
  }
  function stampTick(p, step) {
    if (ST.d !== jstDay()) { stLoad(); cardDraw(false); }
    var Z = CF['スタンプ']['前の広さ'], need = CF['スタンプ']['いる秒'];
    STALLS.forEach(function (s) {
      var inZ = Math.abs(p.x - s.cx) < Z['横'] && p.y > Z['y'][0] && p.y < Z['y'][1];
      if (!inZ) { s.dwell = 0; return; }
      s.dwell += step; if (s.dwell >= need) stAdd(s.k);
    });
  }
  function inVip(x, y) { return !!VIP && x < VIP.X + 0.12 && x > 13 && y < -551.5 && y > -566 && A.inDeck(x, y); }
  function vipBlock(x, y) { return !UNLOCK && !!VIP && x < VIP.X + 0.12 && x > 13 && y < -551.5 && y > -566 && A.inDeck(x, y); }

  // ================= マシュマロ =================
  var MM = null, MMcol = null, MMinfo = null, ROAST = null;
  function buildMarsh() {
    var prof = [], L = 0.1, r = 0.058, i;
    [[0, -0.5], [0.8, -0.5], [0.95, -0.44], [1, -0.32], [1.02, 0], [1, 0.32], [0.95, 0.44], [0.8, 0.5], [0, 0.5]].forEach(function (q) { prof.push(new THREE.Vector2(q[0] * r, q[1] * L)); });
    var g1 = new THREE.LatheGeometry(prof, 14); g1.rotateX(Math.PI / 2);
    var g2 = new THREE.CylinderGeometry(0.0055, 0.0075, 2.75, 5, 1); g2.rotateX(Math.PI / 2); g2.translate(0, 0, 1.3);
    var a = g1.index ? g1.toNonIndexed() : g1, b = g2.index ? g2.toNonIndexed() : g2, pa = a.attributes.position.array, pb = b.attributes.position.array;
    var na = pa.length / 3, nb = pb.length / 3, pos = new Float32Array((na + nb) * 3), colA = new Float32Array((na + nb) * 3), low = new Float32Array(na), shade = new Float32Array(na), nz = new Float32Array(na);
    pos.set(pa, 0); pos.set(pb, na * 3);
    a.computeVertexNormals(); var nrm = a.attributes.normal.array;
    for (i = 0; i < na; i++) {
      var ly = pa[i * 3 + 1] / r, lz = pa[i * 3 + 2] / L;
      low[i] = clamp(0.5 - 0.5 * ly, 0, 1); nz[i] = Math.abs(lz);
      shade[i] = 0.62 + 0.38 * Math.max(0, nrm[i * 3 + 1] * 0.8 + nrm[i * 3 + 2] * 0.3) + (Math.sin(i * 12.9898) * 0.5) * 0.04;
    }
    var stick = lin3([0.8, 0.66, 0.46]);
    for (i = 0; i < nb; i++) { colA[(na + i) * 3] = stick[0]; colA[(na + i) * 3 + 1] = stick[1]; colA[(na + i) * 3 + 2] = stick[2]; }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); MMcol = new THREE.BufferAttribute(colA, 3); g.setAttribute('color', MMcol);
    g.computeBoundingSphere();
    MM = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ vertexColors: true })); MM.scale.setScalar(1.35); MM.name = 'マシュマロ(串)'; MM.visible = false; MM.frustumCulled = false; MM.renderOrder = 3; A.root.add(MM);
    MMinfo = { na: na, low: low, shade: shade, nz: nz };
    a.dispose(); b.dispose(); if (a !== g1) g1.dispose(); if (b !== g2) g2.dispose();
  }
  function lin3(c) { return [Math.pow(c[0], 2.2), Math.pow(c[1], 2.2), Math.pow(c[2], 2.2)]; }
  var RAMP = [[0, [0.98, 0.96, 0.92]], [0.35, [0.96, 0.88, 0.7]], [0.58, [0.88, 0.62, 0.3]], [0.86, [0.66, 0.38, 0.14]], [1.1, [0.32, 0.17, 0.07]], [1.38, [0.08, 0.06, 0.05]], [2, [0.05, 0.04, 0.04]]];
  function ramp(d) { for (var i = 1; i < RAMP.length; i++) if (d <= RAMP[i][0]) { var t = (d - RAMP[i - 1][0]) / (RAMP[i][0] - RAMP[i - 1][0]), a = RAMP[i - 1][1], b = RAMP[i][1]; return [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]; } return RAMP[RAMP.length - 1][1]; }
  function zoneOf(d) { var Z = CF['マシュマロ']['焼け具合']; return d < Z['うす焼け'] ? 'なま' : d < Z['きつね色'] ? 'うす焼け' : d < Z['こんがり'] ? 'きつね色' : d < Z['こげ'] ? 'こんがり' : d < Z['もえた'] ? 'こげ' : 'もえた'; }
  var ZWORD = { 'なま': 'まだ 白い', 'うす焼け': 'ほんのり 色づいてきた', 'きつね色': 'きつね色! いまが 食べごろ', 'こんがり': 'こんがり', 'こげ': '焦げてきた!', 'もえた': '燃えてる!!' };
  var ZEMO = { 'なま': '🤍', 'うす焼け': '🙂', 'きつね色': '😋', 'こんがり': '😊', 'こげ': '😅', 'もえた': '🔥' };
  function marshColor() {
    var I = MMinfo, c = MMcol.array, d = ROAST.d, fl = ROAST.t, burn = d > CF['マシュマロ']['焼け具合']['もえた'], warm = NIGHT > 0.3 ? [1.0, 0.84, 0.66] : [1, 1, 1];
    for (var i = 0; i < I.na; i++) {
      var dv = d * (0.7 + 0.55 * I.low[i] + 0.12 * I.nz[i]), q = lin3(ramp(dv)), s = I.shade[i];
      var r = q[0] * s * warm[0], g = q[1] * s * warm[1], b = q[2] * s * warm[2];
      if (NIGHT > 0.3) { var gl = 0.22 * I.low[i]; r += gl * 0.9; g += gl * 0.4; b += gl * 0.1; }
      if (burn) { var f = I.low[i] * (0.6 + 0.4 * Math.sin(fl * 23 + i)) * clamp((d - 1.38) * 4, 0, 1); r += f * 1.4; g += f * 0.55; b += f * 0.08; }
      c[i * 3] = r; c[i * 3 + 1] = g; c[i * 3 + 2] = b;
    }
    MMcol.needsUpdate = true;
  }
  function marshPlace(p) {
    var f = ROAST.f, dx = p.x - f.x, dy = p.y - f.y, dl = Math.hypot(dx, dy) || 1, ux = dx / dl, uy = dy / dl, t = ROAST.t;
    var mx = f.x + ux * f.off + Math.sin(t * 1.3) * 0.012, my = f.y + uy * f.off + Math.cos(t * 1.1) * 0.012, mz = f.zm + Math.sin(t * 1.7) * 0.01;
    var fx = -Math.sin(p.yaw), fy = Math.cos(p.yaw), rx = Math.cos(p.yaw), ry = Math.sin(p.yaw);
    var hx = p.x + rx * 0.3 + fx * 0.12, hy = p.y + ry * 0.3 + fy * 0.12, hz = p.g + 1.6 - 0.55;
    MM.position.set(mx, mz, -my); MM.lookAt(hx, hz, -hy); ROAST.m = [mx, my, mz];
  }
  function roastStart(f) {
    if (!MM) return;
    var M = CF['マシュマロ'], sp = M['速さのばらつき'], p = H.getPos();
    ROAST = { f: f, d: 0, t: 0, sp: rnd(sp[0], sp[1]), done: false, n: ROAST ? ROAST.n + 1 : 1 };
    MM.visible = true; marshPlace(p); marshColor();
    var m = ROAST.m, hd = Math.hypot(m[0] - p.x, m[1] - p.y);
    if (H.look) H.look(yawTo(p.x, p.y, m[0], m[1]), Math.atan2(m[2] - (p.g + 1.6), Math.max(0.4, hd)) - 0.13);          // 少し 下を 見て、マシュマロが 画面の 上の方(ボタンに かくれない所)に 来るように
    roastHud();
  }
  function roastStop() { ROAST = null; if (MM) MM.visible = false; roastHud(); }
  function roastEat(auto) {
    if (!ROAST || ROAST.done) return;
    var z = zoneOf(ROAST.d), L = CF['マシュマロ']['ひとこと'][z] || ['…'];
    toast(ZEMO[z] + ' ' + (auto ? '燃えつきた…! ' : '') + pickOne(L), 3400);
    ROAST.done = true; ROAST.last = z; MM.visible = false; roastHud();
  }
  function roastTick(dt) {
    var p = H.getPos(), f = ROAST.f;
    if (p.view !== 'walk' || Math.hypot(p.x - f.x, p.y - f.y) > f.r + 0.9 || document.body.classList.contains('photo')) { roastStop(); return; }
    if (ROAST.done) return;
    var M = CF['マシュマロ'], heat = 0.86 + 0.22 * Math.sin(ROAST.t * 1.9) + 0.1 * Math.sin(ROAST.t * 5.3 + 1);
    ROAST.t += dt;
    ROAST.d += dt * M['焼ける速さ'] * ROAST.sp * heat;
    marshPlace(p); marshColor();
    if (ROAST.d >= M['焼け具合']['おわり']) roastEat(true);
    roastHudTick();
  }

  // ================= 願いの花火 =================
  var WISH = null;
  function wrapLines(g, text, maxW, maxLines) {
    var C = cps(text), lines = [], cur = '';
    for (var i = 0; i < C.length; i++) {
      var t = cur + C[i];
      if (cur && g.measureText(t).width > maxW) { lines.push(cur); cur = C[i].replace(/^\s+/, ''); } else cur = t;
    }
    if (cur) lines.push(cur);
    return lines.slice(0, maxLines);
  }
  var FONT = '"Hiragino Sans","Hiragino Kaku Gothic ProN","Noto Sans JP","Yu Gothic",sans-serif';
  function textPoints(text, em, step) {
    var fs = 64, cv = document.createElement('canvas'), g = cv.getContext('2d'), W = CF['願いの花火'], i;
    g.font = '900 ' + fs + 'px ' + FONT;
    var lines = wrapLines(g, text, fs * W['1行の字'] * 1.02, 3), lw = 0;
    lines.forEach(function (l) { lw = Math.max(lw, g.measureText(l).width); });
    var lh = fs * 1.18; cv.width = Math.ceil(lw + 16); cv.height = Math.ceil(lines.length * lh + 16);
    g = cv.getContext('2d'); g.font = '900 ' + fs + 'px ' + FONT; g.fillStyle = '#fff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    lines.forEach(function (l, k) { g.fillText(l, cv.width / 2, 8 + lh * (k + 0.5)); });
    var D = g.getImageData(0, 0, cv.width, cv.height).data, m = em / fs, out = [];
    function samp(st) { out = []; for (var y = 0; y < cv.height; y += st) for (var x = 0; x < cv.width; x += st) { var xi = Math.floor(x + ((y / st) % 2) * st * 0.5); if (xi < cv.width && D[(Math.floor(y) * cv.width + xi) * 4 + 3] > 110) out.push([(xi - cv.width / 2) * m, (cv.height / 2 - y) * m]); } }
    samp(step); var lim = A.KARUI ? 2200 : 3400;
    while (out.length > lim && step < 9) { step *= 1.18; samp(step); }
    return { pts: out, w: cv.width * m, h: cv.height * m, lines: lines };
  }
  function canvasSprite(w, h, draw, additive) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h; draw(cv.getContext('2d'), w, h);
    var tex = new THREE.CanvasTexture(cv); if (THREE.SRGBColorSpace) tex.colorSpace = THREE.SRGBColorSpace; tex.userData.moyou = false;
    var mat = new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, fog: false, blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending, opacity: 0 });
    var sp = new THREE.Sprite(mat); sp.renderOrder = 7; sp.frustumCulled = false; return sp;
  }
  function rr(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r); g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h); g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath(); }
  function wishLaunch(text) {
    if (WISH || !text) return;
    var W = CF['願いの花火'], p = H.getPos(), K = A.KARUI;
    var fx = -Math.sin(p.yaw), fy = Math.cos(p.yaw); if (fy > -0.35) { fx = 0.15; fy = -1; } var fl = Math.hypot(fx, fy); fx /= fl; fy /= fl;
    var D = W['ひらく距離'], cz = W['ひらく高さ'], bx = p.x + fx * D, by = p.y + fy * D, rx = fy, ry = -fx;
    var T0 = W['名札の秒'], rise = 2.1 + cz / 100 * 1.1, tb = T0 + rise;
    var TP = textPoints(text, W['字の大きさ'], K ? 3.6 : 3.0);
    var pals = W['輪の色'], pal = pals[Math.floor(Math.random() * pals.length)], c1 = hexc(pal[0]), c2 = hexc(pal[1]);
    var B = { pos: [], v: [], a: [], c: [] }, i, k;
    var X = bx, Y = cz, Zt = -by, lx = TUBE.x, ly = TUBE.z + 1.3, lz = -TUBE.y;
    function add(px, py, pz, vx, vy, vz, t, life, kd, lag, c, size) { B.pos.push(px, py, pz); B.v.push(vx, vy, vz); B.a.push(t, life, kd, lag || 0); B.c.push(c[0], c[1], c[2], size); }
    add(X, Y, Zt, lx, ly, lz, tb, rise, 0, 0, [1, 0.85, 0.55], 0.9);                                                   // のぼる玉(しっぽつき)
    for (i = 1; i <= (K ? 4 : 7); i++) add(X, Y, Zt, lx, ly, lz, tb, rise, 1, i * 0.07, [1, 0.7, 0.35], 0.6);
    // 字の形(ゆっくり 広がって とまる): 速さ = 位置 × 2.2(kd 7 は k = 2.2)
    TP.pts.forEach(function (q, j) {
      var u = q[0], v = q[1], cc = (j % 7 === 0) ? [1.0, 0.97, 0.9] : [lerp(1.0, c1[0], 0.35), lerp(0.86, c1[1], 0.35), lerp(0.55, c1[2], 0.35)];
      add(X, Y, Zt, rx * u * 2.2, v * 2.2, -ry * u * 2.2, tb + Math.min(0.18, Math.hypot(u, v) * 0.012), 5.2, 7, 0, cc, K ? 0.27 : 0.24);
      if (j % (K ? 9 : 5) === 0) {                                                                                     // 字から こぼれる 金の しずく
        var t2 = tb + 2.9 + Math.random() * 0.7;
        for (k = 0; k < (K ? 3 : 5); k++) add(X + rx * u, Y + v - 0.1, Zt - ry * u, (Math.random() - 0.5) * 1.2, 0.4 + Math.random() * 0.6, (Math.random() - 0.5) * 1.2, t2, 3.2, 3, k * 0.05, [1.0, 0.62, 0.18], 0.55);
      }
    });
    // まわりの 輪(見る人に 向いた 円)と ぱちぱち
    var Rr = Math.max(TP.w * 0.62, TP.h * 0.95) + 3.5, nR = K ? 64 : 100;
    for (i = 0; i < nR; i++) { var th = i / nR * TAU, cs = Math.cos(th), sn = Math.sin(th), sp = Rr * 2 * (0.97 + Math.random() * 0.06), cc2 = i % 5 === 0 ? c2 : c1;
      for (k = 0; k < (K ? 4 : 6); k++) add(X, Y, Zt, rx * cs * sp, sn * sp, -ry * cs * sp, tb + 0.05, 2.8, 2, k * 0.05, cc2, 1.25 * (1 - 0.7 * k / 6)); }
    for (i = 0; i < (K ? 50 : 90); i++) { var a1 = Math.random() * TAU, a2 = Math.acos(Math.random() * 2 - 1), s2 = Rr * (0.5 + Math.random() * 0.9); add(X, Y, Zt, Math.sin(a2) * Math.cos(a1) * s2, Math.cos(a2) * s2, Math.sin(a2) * Math.sin(a1) * s2, tb + 0.1, 4.0, 5, 0, [1, 0.95, 0.82], 1.0); }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(B.pos, 3)); g.setAttribute('aV', new THREE.Float32BufferAttribute(B.v, 3));
    g.setAttribute('aA', new THREE.Float32BufferAttribute(B.a, 4)); g.setAttribute('aC', new THREE.Float32BufferAttribute(B.c, 4));
    if (!WSH) { WSH = A.fwShared(); WMAT = A.fwMat(WSH, 0); }
    var pts = new THREE.Points(g, WMAT); pts.frustumCulled = false; pts.renderOrder = 6; pts.name = '願いの花火'; pts.visible = false; A.root.add(pts);
    // 名札(台の上に 出て、筒へ すいこまれる)
    var tag = canvasSprite(512, 256, function (c, w, h) {
      c.save(); c.translate(w / 2, h / 2); c.rotate(-0.03); c.translate(-w / 2, -h / 2);
      c.fillStyle = 'rgba(255,214,140,0.35)'; rr(c, 6, 14, w - 12, h - 22, 26); c.fill();
      c.fillStyle = '#fbf3df'; rr(c, 14, 22, w - 28, h - 38, 20); c.fill(); c.strokeStyle = '#c8a45a'; c.lineWidth = 5; rr(c, 24, 32, w - 48, h - 58, 14); c.stroke();
      c.fillStyle = '#e8d6ae'; c.beginPath(); c.arc(54, h / 2, 14, 0, TAU); c.fill(); c.strokeStyle = '#b5523b'; c.lineWidth = 4; c.beginPath(); c.moveTo(54, h / 2); c.quadraticCurveTo(30, h / 2 - 50, 8, h / 2 - 90); c.stroke();
      c.fillStyle = '#1d2a4a'; c.textAlign = 'center'; c.textBaseline = 'middle'; var fs = 46; c.font = '800 ' + fs + 'px ' + FONT;
      var L = wrapLines(c, text, w - 140, 3); while (L.length > 2 && fs > 30) { fs -= 4; c.font = '800 ' + fs + 'px ' + FONT; L = wrapLines(c, text, w - 140, 3); }
      L.forEach(function (l, k2) { c.fillText(l, w / 2 + 22, h / 2 + (k2 - (L.length - 1) / 2) * fs * 1.15); });
      c.restore();
    }, false);
    tag.scale.set(1.15, 0.575, 1); A.root.add(tag);
    // 空の 字の 光(花火の 字が 読みやすいように うしろで ふわっと 光る)
    var glow = canvasSprite(1024, 512, function (c, w, h) {
      c.textAlign = 'center'; c.textBaseline = 'middle'; var L = TP.lines, fs = Math.min(150, (w - 80) / Math.max(1, W['1行の字'])), lh = fs * 1.18; c.font = '900 ' + fs + 'px ' + FONT;
      L.forEach(function (l, k2) { var yy = h / 2 + (k2 - (L.length - 1) / 2) * lh;
        c.shadowColor = 'rgba(255,190,90,0.9)'; c.shadowBlur = 40; c.fillStyle = 'rgba(255,200,120,0.55)'; c.fillText(l, w / 2, yy);
        c.shadowBlur = 12; c.fillStyle = 'rgba(255,244,220,0.5)'; c.fillText(l, w / 2, yy); });
    }, true);
    var gfs = Math.min(150, (1024 - 80) / Math.max(1, W['1行の字'])), gscale = W['字の大きさ'] / gfs;
    glow.scale.set(1024 * gscale, 512 * gscale, 1); glow.position.set(X, Y, Zt); A.root.add(glow);
    WISH = { t: 0, tb: tb, T0: T0, pts: pts, tag: tag, glow: glow, burst: [bx, by, cz], text: text, n: B.pos.length / 3, look: null, p0: { x: p.x, y: p.y, g: p.g } };
    if (H.hint && NIGHT < 0.25) H.hint('🌙 夜にすると もっと きれいに 見えます');
  }
  var WSH = null, WMAT = null;
  function wishTick(dt) {
    var w = WISH; w.t += dt; var t = w.t, W = CF['願いの花火'];
    // 大きさ・霧(hamabe の 花火と 同じ)
    var r = H.renderer, v2 = w.v2 || (w.v2 = new THREE.Vector2()); r.getDrawingBufferSize(v2);
    WSH.uT.value = t; WSH.uScale.value = v2.y / (2 * Math.tan(H.camera.fov * Math.PI / 360)); var pr = r.getPixelRatio(); WSH.uMinPx.value = 1.4 * pr; WSH.uMaxPx.value = 14 * pr;
    var f = H.scene.fog; if (f && f.color) { WSH.uFogC.value.copy(f.color); WSH.uFogN.value = f.near; WSH.uFogF.value = f.far; }
    w.pts.visible = t > w.T0 - 0.05 && t < w.tb + 6.6;
    // 名札: 0〜T0 台の上で ふわっと → 筒へ
    var tg = w.tag, a0 = clamp(t / 0.3, 0, 1);
    if (t < w.T0) { tg.position.set(POST.x, POST.z + 1.72 + Math.sin(t * 3) * 0.03, -POST.y); tg.material.opacity = a0; tg.visible = true; }
    else if (t < w.T0 + 0.45) { var u = (t - w.T0) / 0.45, e = u * u; tg.position.set(lerp(POST.x, TUBE.x, e), lerp(POST.z + 1.72, TUBE.z + 1.4, e), -lerp(POST.y, TUBE.y, e)); tg.scale.set(1.15 * (1 - 0.85 * u), 0.575 * (1 - 0.85 * u), 1); tg.material.opacity = 1 - u * 0.6; }
    else tg.visible = false;
    // 見上げる(のぼり はじめに ゆっくり)
    if (t > w.T0 - 0.2 && t < w.T0 + 1.0 && H.look) {
      var p = H.getPos();
      if (p.view === 'walk' && Math.hypot(p.x - w.p0.x, p.y - w.p0.y) < 1.5) {
        if (!w.look) w.look = { y0: p.yaw, p0: p.pitch || 0, y1: yawTo(p.x, p.y, w.burst[0], w.burst[1]), p1: Math.atan2(w.burst[2] - (p.g + 1.6), Math.hypot(w.burst[0] - p.x, w.burst[1] - p.y)) * 0.95 };
        var L = w.look, dy = L.y1 - L.y0; while (dy > Math.PI) dy -= TAU; while (dy < -Math.PI) dy += TAU;
        var k = clamp((t - (w.T0 - 0.2)) / 1.2, 0, 1), s = k * k * (3 - 2 * k); H.look(L.y0 + dy * s, lerp(L.p0, L.p1, s));
      }
    }
    // 空の 字の 光
    var gt = t - w.tb, ga = gt < 0 ? 0 : (gt < 0.5 ? gt / 0.5 : (gt < 2.8 ? 1 : Math.max(0, 1 - (gt - 2.8) / 1.6)));
    w.glow.material.opacity = ga * (0.55 + 0.45 * Math.max(NIGHT, 0.25)); w.glow.visible = ga > 0.001; w.glow.position.y = w.burst[2] - (gt > 0 ? 0.1 * gt * gt * 0.5 : 0);
    if (t > w.tb + 6.8) wishEnd();
  }
  function wishEnd() {
    var w = WISH; if (!w) return;
    [w.pts, w.tag, w.glow].forEach(function (o) { A.root.remove(o); if (o.geometry && o !== w.tag && o !== w.glow) o.geometry.dispose(); if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); } });
    WISH = null; btnRefresh(true);
  }

  // ================= 画面(ボタン・カード・ふきだし) =================
  var UI = null;
  function makeUI() {
    if (SATSUEI || UI) return;
    var css = document.createElement('style');
    css.textContent = [
      '#hmaBtn{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(max(18px,env(safe-area-inset-bottom)) + 196px);z-index:6;border:1px solid rgba(255,214,140,.8);border-radius:999px;padding:11px 20px;font-size:16px;font-weight:800;color:#2a1a08;background:linear-gradient(180deg,#ffe6ad,#ffbf5a);box-shadow:0 4px 16px rgba(0,0,0,.35);white-space:nowrap;max-width:92vw;font-family:"Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif}',
      'body.hito-near #hmaBtn{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 276px)}',
      '#hmaCard{position:absolute;right:max(12px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 100px);z-index:3;display:flex;align-items:center;gap:4px;padding:5px 8px 5px 9px;border-radius:999px;background:rgba(14,20,40,.72);border:1px solid rgba(255,207,112,.45);color:#fff1da;font:700 11px/1 "Hiragino Sans",sans-serif;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);cursor:pointer}',
      '#hmaCard b{font-weight:700;margin-right:2px;letter-spacing:.04em}',
      '#hmaCard i{display:inline-grid;place-items:center;width:18px;height:18px;border-radius:50%;border:1px dashed rgba(255,241,218,.4);font-style:normal;font-size:10.5px;line-height:1;filter:grayscale(1);opacity:.35}',
      '#hmaCard i.on{border:1px solid #ffcf70;background:rgba(255,207,112,.22);filter:none;opacity:1}',
      '#hmaCard.done{border-color:#ffcf70;box-shadow:0 0 12px rgba(255,207,112,.5)}',
      '#hmaCard.pop{animation:hmaPop .7s}@keyframes hmaPop{0%{transform:scale(1)}30%{transform:scale(1.22)}100%{transform:scale(1)}}',
      '#hmaTip{position:absolute;right:max(12px,env(safe-area-inset-right));top:calc(max(10px,env(safe-area-inset-top)) + 132px);z-index:3;max-width:min(260px,70vw);padding:7px 10px;border-radius:12px;background:rgba(14,20,40,.82);color:#fff1da;font:600 12px/1.55 "Hiragino Sans",sans-serif;pointer-events:none}',
      '#hmaWish{position:absolute;left:50%;top:calc(max(10px,env(safe-area-inset-top)) + 100px);transform:translateX(-50%);z-index:9;width:min(340px,calc(100vw - 24px));padding:12px 12px 10px;border-radius:16px;background:rgba(14,20,40,.9);border:1px solid rgba(255,207,112,.6);color:#fff1da;display:grid;gap:8px;font-family:"Hiragino Sans",sans-serif}',
      '#hmaWish .t{font-weight:800;font-size:14px;color:#ffd27a}',
      '#hmaWish input{font-size:16px;padding:10px 12px;border-radius:10px;border:1px solid rgba(255,207,112,.55);background:rgba(255,255,255,.08);color:#fff;width:100%;outline:none;-webkit-user-select:text;user-select:text}',
      '#hmaWish .r{display:flex;gap:8px;justify-content:flex-end;align-items:center}#hmaWish .n{margin-right:auto;font-size:11px;color:rgba(255,241,218,.6)}',
      '#hmaWish button,#hmaRoast button{border-radius:999px;padding:8px 16px;font-size:14px;font-weight:800;border:1px solid rgba(255,207,112,.6);background:rgba(255,207,112,.14);color:#fff1da}',
      '#hmaWish button.go,#hmaRoast button.go{background:linear-gradient(180deg,#ffe6ad,#ffbf5a);color:#2a1a08;border-color:#ffd27a}',
      '#hmaRoast{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(max(18px,env(safe-area-inset-bottom)) + 196px);z-index:6;display:grid;gap:7px;justify-items:center;padding:9px 12px 10px;border-radius:16px;background:rgba(14,20,40,.72);border:1px solid rgba(255,207,112,.45);color:#fff1da;font:700 13px/1.3 "Hiragino Sans",sans-serif;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px)}',
      'body.hito-near #hmaRoast{bottom:calc(max(18px,env(safe-area-inset-bottom)) + 276px)}',
      '#hmaRoast .g{position:relative;width:min(210px,56vw);height:9px;border-radius:5px;background:linear-gradient(90deg,#f7f2e8 0%,#f3dfb6 20%,#dba15a 33%,#c47a34 49%,#7a4318 63%,#1c1410 79%,#120e0c 100%)}',
      '#hmaRoast .g s{position:absolute;top:-3px;bottom:-3px;left:33%;width:16%;border:2px solid #ffd27a;border-radius:6px;text-decoration:none}',
      '#hmaRoast .g b{position:absolute;top:-5px;width:5px;height:19px;margin-left:-2px;border-radius:3px;background:#fff;box-shadow:0 0 5px rgba(0,0,0,.8)}',
      '#hmaRoast .r{display:flex;gap:8px}',
      '#hmaToast{position:absolute;left:50%;top:26%;transform:translateX(-50%);z-index:8;padding:10px 16px;border-radius:14px;background:rgba(255,250,240,.96);color:#2b2116;font:800 15px/1.5 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;max-width:86vw;text-align:center;opacity:0;transition:opacity .3s;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,.35)}',
      'body.photo #hmaBtn,body.photo #hmaCard,body.photo #hmaTip,body.photo #hmaWish,body.photo #hmaRoast,body.photo #hmaToast,body.satsuei #hmaBtn,body.satsuei #hmaCard,body.satsuei #hmaTip,body.satsuei #hmaWish,body.satsuei #hmaRoast,body.satsuei #hmaToast{display:none !important}'
    ].join('\n');
    document.head.appendChild(css);
    function el(tag, id, html) { var e = document.createElement(tag); if (id) e.id = id; if (html) e.innerHTML = html; e.hidden = true; document.body.appendChild(e); return e; }
    UI = {};
    UI.btn = el('button', 'hmaBtn'); UI.btn.type = 'button';
    UI.card = el('div', 'hmaCard'); UI.card.setAttribute('role', 'button'); UI.card.setAttribute('aria-label', '屋台めぐりの スタンプカード');
    UI.tip = el('div', 'hmaTip');
    UI.wish = el('div', 'hmaWish', '<div class="t">🎆 願いの花火</div><input type="text" maxlength="20" enterkeyhint="send" autocomplete="off" placeholder="ひとこと(20文字まで)"><div class="r"><span class="n">0 / 20</span><button type="button" class="no">やめる</button><button type="button" class="go">上げる</button></div>');
    UI.roast = el('div', 'hmaRoast', '<div class="w"></div><div class="g"><s></s><b></b></div><div class="r"><button type="button" class="go"></button><button type="button" class="no">やめる</button></div>');
    UI.toast = el('div', 'hmaToast');
    UI.input = UI.wish.querySelector('input'); UI.cnt = UI.wish.querySelector('.n');
    ['keydown', 'keyup', 'keypress'].forEach(function (ev) { UI.wish.addEventListener(ev, function (e) { e.stopPropagation(); if (ev === 'keydown' && e.key === 'Enter' && !e.isComposing) { e.preventDefault(); wishSubmit(); } if (ev === 'keydown' && e.key === 'Escape') wishClose(); }); });
    UI.input.addEventListener('input', function () { var n = cps(UI.input.value).length; UI.cnt.textContent = Math.min(n, 99) + ' / ' + CF['願いの花火']['文字の数']; UI.cnt.style.color = n > CF['願いの花火']['文字の数'] ? '#ff9a9a' : ''; });
    UI.wish.querySelector('.no').addEventListener('click', wishClose);
    UI.wish.querySelector('.go').addEventListener('click', wishSubmit);
    UI.btn.addEventListener('click', function () { var n = NEAR; if (!n) return; if (n.kind === 'post') wishOpen(); else if (n.kind === 'fire') roastStart(n.f); btnRefresh(true); });
    UI.roast.querySelector('.go').addEventListener('click', function () { if (!ROAST) return; if (ROAST.done) roastStart(ROAST.f); else roastEat(false); });
    UI.roast.querySelector('.no').addEventListener('click', function () { roastStop(); btnRefresh(true); });
    UI.card.addEventListener('click', function () { tip(stDone() ? '✨ 特等席に 入れます(会場の デッキの 西の はし)' : '屋台の前に 立つと スタンプ。6つで 特等席へ(今日だけ)'); });
    UI.rw = UI.roast.querySelector('.w'); UI.rb = UI.roast.querySelector('.g b'); UI.rg = UI.roast.querySelector('.go');
    cardDraw(false);
  }
  var toastT = null, tipT = null;
  function toast(t, ms) { if (!UI) return; UI.toast.textContent = t; UI.toast.hidden = false; UI.toast.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(function () { UI.toast.style.opacity = 0; setTimeout(function () { UI.toast.hidden = true; }, 350); }, ms || 3000); }
  function tip(t) { if (!UI) return; UI.tip.textContent = t; UI.tip.hidden = false; clearTimeout(tipT); tipT = setTimeout(function () { UI.tip.hidden = true; }, 3600); }
  function cardDraw(pop) {
    if (!UI) return;
    var h = '<b>屋台めぐり</b>';
    STALLS.forEach(function (s) { h += '<i class="' + (ST.s.indexOf(s.k) >= 0 ? 'on' : '') + '" title="' + s.name.replace(/[<>&"]/g, '') + '">' + s.mark + '</i>'; });
    if (stDone()) h += '<b style="margin-left:4px;color:#ffd27a">特等席 OK</b>';
    UI.card.innerHTML = h; UI.card.classList.toggle('done', stDone());
    if (pop) { UI.card.classList.remove('pop'); void UI.card.offsetWidth; UI.card.classList.add('pop'); }
  }
  function wishOpen() { if (!UI || WISH) return; UI.wish.hidden = false; UI.input.value = ''; UI.cnt.textContent = '0 / ' + CF['願いの花火']['文字の数']; UI.cnt.style.color = ''; setTimeout(function () { try { UI.input.focus(); } catch (e) { } }, 30); }
  function wishClose() { if (!UI) return; try { UI.input.blur(); } catch (e) { } UI.wish.hidden = true; btnRefresh(true); }
  function wishSubmit() {
    var r = fuseru(UI.input.value, CF['願いの花火']['文字の数']);
    if (!r.text.replace(/[\s＊]/g, '')) { UI.input.focus(); UI.cnt.textContent = 'ひとこと 書いてね'; UI.cnt.style.color = '#ffd27a'; return; }
    wishClose(); wishLaunch(r.text);
    if (r.masked) toast('一部の言葉は「＊＊＊」に なりました', 2600);
  }
  function roastHud() {
    if (!UI) return;
    UI.roast.hidden = !ROAST; if (!ROAST) return;
    if (ROAST.done) { UI.rw.textContent = ZEMO[ROAST.last] + ' ' + ROAST.last; UI.rg.textContent = '🔥 もう1本'; UI.rb.style.display = 'none'; }
    else { UI.rg.textContent = '😋 食べる'; UI.rb.style.display = ''; roastHudTick(); }
  }
  function roastHudTick() {
    if (!UI || !ROAST || ROAST.done) return;
    var z = zoneOf(ROAST.d); UI.rb.style.left = clamp(ROAST.d / CF['マシュマロ']['焼け具合']['おわり'] * 100, 0, 100).toFixed(1) + '%';
    if (UI.rw._z !== z) { UI.rw._z = z; UI.rw.textContent = ZEMO[z] + ' ' + ZWORD[z]; }
  }
  var NEAR = null;
  function btnRefresh(force) {
    if (!UI) return;
    var show = !!NEAR && !ROAST && UI.wish.hidden && !WISH;
    if (show) { var t = NEAR.kind === 'post' ? '🎆 願いの花火を 上げる' : '🔥 マシュマロを 焼く'; if (UI.btn.textContent !== t) UI.btn.textContent = t; }
    UI.btn.hidden = !show;
  }

  // ================= 毎コマ =================
  var lastNow = 0;
  function tick(dt0) {
    if (!READY) return;
    var now = (window.performance && performance.now) ? performance.now() : Date.now(), dt = lastNow ? clamp((now - lastNow) / 1000, 0, 0.25) : dt0; lastNow = now;      // 本物の時間で(コマが おそい スマホでも 花火・焼ける速さが かわらない)
    TT += dt;
    if (WISH) { try { wishTick(dt); } catch (e) { console.error('願いの花火', e); wishEnd(); } }
    if (ROAST) roastTick(dt);
    uiT += dt; if (uiT < 0.12) return;
    var step = uiT; uiT = 0;
    var p = H.getPos(), walkV = p.view === 'walk', photo = document.body.classList.contains('photo'), intro = document.getElementById('intro'), introOn = !!(intro && intro.offsetWidth > 0);
    var nearVenue = p.x > -20 && p.x < 85 && p.y > -585 && p.y < -515;
    if (walkV && nearVenue) stampTick(p, step);
    // 特等席: たまったら あく(中に いる間は 日がかわっても しめない)
    inVipNow = inVip(p.x, p.y);
    var want = stDone() || (UNLOCK && inVipNow); if (want !== UNLOCK) UNLOCK = want;
    if (VIP && VIP.rope) VIP.rope.visible = !UNLOCK;
    if (VIP && !UNLOCK && walkV && Math.hypot(p.x - VIP.gx, p.y - VIP.gy) < 2.3 && TT - vipHintT > 12) { vipHintT = TT; if (H.hint) H.hint('🎟 特等席: 屋台を 6つ まわると 入れます(いま ' + ST.s.length + ' / ' + STALLS.length + ')'); }
    if (inVipNow && !vipWelcome) { vipWelcome = true; toast('🎆 特等席へ ようこそ。花火の まんなかが まっすぐ 見えます', 3200); }
    // ボタン
    NEAR = null;
    if (walkV && !photo && !introOn && nearVenue) {
      var best = 1e9, dpo = Math.hypot(p.x - POST.x, p.y - POST.y);
      if (dpo < CF['願いの花火']['近づく']) { NEAR = { kind: 'post' }; best = dpo; }
      FIRES.forEach(function (f) { var d = Math.hypot(p.x - f.x, p.y - f.y); if (d < f.r && d < best) { best = d; NEAR = { kind: 'fire', f: f }; } });
    }
    btnRefresh(false);
    if (UI) { var cardOn = nearVenue && walkV && !photo && !introOn; if (UI.card.hidden === cardOn) UI.card.hidden = !cardOn; if (!cardOn) UI.tip.hidden = true; if ((!walkV || photo) && !UI.wish.hidden) wishClose(); }
  }
  function night(n) { NIGHT = n; }

  // ================= hamabe.js から 呼ばれる =================
  function signs(list) {
    list.push({ k: 'negai', t: '願いの花火', w: 2, bg: '#14234a', fg: '#ffd27a', serif: 1 });
    list.push({ k: 'vip', t: '特等席', w: 1, bg: '#3a1420', fg: '#ffe3b0', serif: 1 });
  }
  function build(api) {
    A = api; THREE = api.THREE; H = api.H; CF = api.CFG['あそび']; if (!CF) return;
    prep(); buildPost(); buildVip(); buildMarsh();
    A.setBlock(vipBlock);
    stLoad(); makeUI();
    READY = true;
  }
  window.OBRA_hamabeAsobi = OFF ? null : {
    signs: signs, build: build, tick: tick, night: night, fuseru: fuseru,
    dbg: {          // 確かめ用(試しが使う)
      state: function () { return { ready: READY, stamps: ST.s.slice(), day: ST.d, unlock: UNLOCK, inVip: inVipNow, near: NEAR ? (NEAR.kind + (NEAR.f ? ':' + NEAR.f.name : '')) : null, roast: ROAST ? { d: +ROAST.d.toFixed(3), done: ROAST.done, zone: zoneOf(ROAST.d), m: ROAST.m } : null, wish: WISH ? { t: +WISH.t.toFixed(2), tb: WISH.tb, n: WISH.n, text: WISH.text, burst: WISH.burst } : null, post: POST, tube: TUBE, fires: FIRES.map(function (f) { return [f.name, +f.x.toFixed(2), +f.y.toFixed(2), +f.z.toFixed(2), f.r]; }), vip: VIP ? { X: VIP.X, yN: VIP.yN, yS: VIP.yS, gx: VIP.gx, gy: VIP.gy, rope: !!(VIP.rope && VIP.rope.visible) } : null, ui: UI ? { btn: UI.btn.hidden ? null : UI.btn.textContent, card: !UI.card.hidden, roast: !UI.roast.hidden, wish: !UI.wish.hidden, toast: UI.toast.hidden ? null : UI.toast.textContent } : null }; },
      stampAll: function () { STALLS.forEach(function (s) { stAdd(s.k); }); }, stampReset: function () { ST = { d: jstDay(), s: [] }; stSave(); cardDraw(false); },
      stampFake: function (d, s) { ST = { d: d, s: s }; stSave(); }, stLoad: function () { stLoad(); return ST; },
      wish: function (t) { var r = fuseru(t, CF['願いの花火']['文字の数']); wishLaunch(r.text); return r; }, wishOpen: wishOpen,
      roast: function (i) { roastStart(FIRES[i || 0]); }, setD: function (d) { if (ROAST) ROAST.d = d; }, eat: function () { roastEat(false); }, stop: roastStop,
      vipBlock: function (x, y) { return vipBlock(x, y); }
    }
  };
})();
