/* オブラ・エテルナ 地中海の坂の町(2026-11-30 作り直し・外観 → 2026-12-01 新しい仕組みの「試し」に作り直し)
   ノブさん「地中海の町並みも 外観だけ とりあえず美しく。かっこいい形の美しい見た目で バランスよく配置して」
   ノブさん(12-01)「スマホ、とくに iPhone で、重い3Dを自由に扱える仕組みを先に作りたい。見た目はむしろ良く、重さは軽く」
   見本の考え方: アマルフィ海岸(ポジターノ)のように、パステル色の家が 段々に すき間なく重なって 丘をのぼる。
     ・家は 等高線(丘を同じ高さで回る線)にそって 何列も並ぶ。坂の下がわは 石の土台(段々畑のような石垣)。
     ・色は 近い家どうしで ゆるくまとまり(色の群れ)、となりは 同じ色にしない。
     ・屋根は 平ら(手すり壁)がふつう。ところどころ 白いかまぼこ屋根・つる棚の屋上・マヨルカ焼きの丸屋根。
     ・家と家のあいだは ときどき 小さな庭(レモンの木・糸杉)。町のふちと 道ぞいにも 糸杉。
     ・てっぺんに 白い教会と マヨルカ焼きの大きな丸屋根・鐘の塔。道(等高線の道・階段の道)は 石だたみ。

   ★ 作りは「並び」と「形」に分かれている(設計書 kimari/shikumi_sekkei.md)
     ・並び(narabi): 家・庭・教会・噴水・木の場所を決める。乱数は 並び専用(種 30111)。家ごとに 自分の種を持つ。
         歩けない所・夜あかりが使う W.med・木をよける所 は 並びから作る(形を読みこむ前でも 歩く判定は正しい)。
     ・形(katachi): 区画(64m 四方)ごと・細かさ d ごとに 形を作る。乱数は 家ごとの種だけ(並びの乱数と まざらない)。
         d=0 近く用: アーチの窓(本物のくぼみ・空のうつった 青いガラス・桟・窓台)・よろい戸(家ごとに こい緑・青緑・くすんだ青 の どれか)・バルコニー・アーチの玄関・帯・軒・屋上の手すり壁・屋上の物・日よけ・
                     ブーゲンビリア(花と葉の 小さな札を 重ねた しげみ)・鉢植え・石垣。影の濃淡は 色に焼きつけ
         d=1 中くらい: 箱+窓の模様(アーチの窓+よろい戸。よろい戸の色ごとに 模様の だんを かえる)。教会と 噴水は 近く用の形を そのまま使う
         d=2 遠く用: 色だけの軽い箱(教会は 窓・入口・鐘の窓・帯を 色の面で)
         ★ 近く用と 中くらいの さかい目を 目立たせない決まり(2026-12-01 見た目の仕上げ):
             ・窓の場所と大きさは 1つの決まり(MADO・wari)から。近く用は 形で、中くらいは 模様で、同じ場所に 同じ大きさの窓を作る。
             ・近く用の ガラスと「ひらいた よろい戸」は、中くらい用の 窓の模様(wall1)の その所を はる → 色も 夜の ともり方も ぴったり同じ。
             ・壁の色と 影の濃淡(下が暗く 上が明るい)も 同じ式(K1B・K1T・K1)。よろい戸の色も 同じ家は 同じ(S.sv・madoU)。
             ・かくれて見えない窓(前の家の かげ)は、近く用では 作らない(軽い。見た目は 変わらない)。
         地面と道(庭の緑・石だたみ)は 軽いので、町ぜんぶで 1つにして「いつも持つ」物にする(細かさを変えない)。
         糸杉・レモンの木・マヨルカ焼きの丸屋根は まとめ描き(軽いので ページで作る)。
     ・形は Mac で前もって作って ファイルにしておく(焼きこみ)。スマホは 近くの区画だけ読む(egakikata/kukaku.js)。
     ・材料は 8つだけ(区画をまたいで 使い回す): wall しっくいの壁・wall1 窓の模様(中くらい用の壁。近く用の ガラスと よろい戸にも使う)・plain 色だけ・
         glassOn 夜に光るガラス(教会の窓。家の窓と 玄関のあかりは wall1 の「ともるガラス」の所を はる)・stone 石垣・cobble 石だたみ・ground 庭の緑・hana 花と葉の 切りぬき模様。
         面の向きのデータは 持たず、平らな面として描く(軽い)。
     ・色の注意: この島では、点の色(hex)は 数字を そのまま 光の量として使い、絵(模様)の色は 画面の色から 光の量に直して使う。
         絵と同じ色に見せたい 点の色は rin() で直す(直さないと 点の色のほうが ずっと明るく見える)。
     ・確かめ用(アドレスの後ろ): ?kukaku=0 ページで組み立てる(前のやり方・中くらいの形)/ ?med_d=0|1|2 そのとき作る細かさ /
         ?med_naiyaku=1 近く用の三角形の内わけを数える(OBRA_med.info().naiyaku)

   ★★ この町の設計(このファイル・設計図の world.json の medc / medRings / medStairs・島の地形)を変えたら、焼き直しが要る:
         ~/.local/venvs/ryokoshi/bin/python dougu/yaki/yaki.py med
       形だけ変えたときは、下の KATACHI_HAN を 1つ ふやしてから 焼き直す。
       焼き直しを忘れても 島は開く(並びが ちがうと気づいて、ページで組み立てる 前のやり方に 自動でもどる。コンソールに 警告が出る)。

   three.js r187・ES5。座標はデータの x=東・y=北(m)。three.js では (x, 高さ, -y)。 */
(function () {
  'use strict';
  var KATACHI_HAN = 3;
  var MASU = 64, UVQ = 256, FH = 3.1, LW = 2.6, TAU = Math.PI * 2;
  var INFO = { houses: 0, gardens: 0, trees: 0, why: { town: 0, low: 0, laneC: 0, laneK: 0, occ: 0 }, katachi: '' };
  var ST = null;
  // 窓の決まり(近く用の形 と 中くらい用の 窓の模様 で 同じ数字を使う → 細かさが切りかわっても 窓が そろう)
  //   P 窓の列の間かく(m)・W 窓の幅・SW よろい戸1枚の幅・ZA / ZB 床から 窓の下 / 上まで(アーチの てっぺんは ZB - 0.03)
  //   shut よろい戸の色 3種(家ごとに 1つ: 0 こい緑・1 青緑・2 くすんだ青)・SHUT_W その出やすさ・
  //   glb / glt ガラスの下 / 上(空が うつった 青。下が明るい)・san 桟・sill 窓台 の色(壁の色を かける前)
  //   窓の模様は よろい戸の色ごとに 1だん(たてに 3だん)。どの だんを使うかは 模様の横の位置に 32×(色の番号)を 足して しらせる
  //   (形は ふやさない。材料 wall1 の 描き方で、横の 32ごとの 区切りを だんに 読みかえる。madoU)
  var MADO = { P: 2.9, W: 0.9, SW: 0.44, ZA: 0.85, ZB: 2.35, shut: ['#3d7150', '#326c68', '#4b6888'], glb: '#4b688a', glt: '#1e3250', san: '#d9d2c0', sill: '#ddd5c4' };
  var SHUT_W = [0.5, 0.3, 0.2], SHUTV = 3, SHUTU = 32;
  function madoU(u, sv) { return u + SHUTU * sv; }
  // 夜に ともる窓の ならび(横4こま×たて2こま のうち 3こま)
  var LIT = [[1, 0, 0, 1], [0, 1, 0, 0]];

  // ---------- 形を集める入れ物(点・色・模様の位置。面の向きは 持たない = 平らな面として描く) ----------
  function Atsume(uv) { this.p = []; this.c = []; this.u = uv ? [] : null; }
  Atsume.prototype.v = function (p, c, u) { this.p.push(p[0], p[2], -p[1]); this.c.push(c[0], c[1], c[2]); if (this.u) { if (u) this.u.push(u[0], u[1]); else this.u.push(0, 0); } };
  Atsume.prototype.tri = function (a, b, c, ca, cb, cc, ua, ub, uc) { this.v(a, ca, ua); this.v(b, cb, ub); this.v(c, cc, uc); };
  Atsume.prototype.quad = function (a, b, c, d, ca, cb, cc, cd, ua, ub, uc, ud) { this.tri(a, b, c, ca, cb, cc, ua, ub, uc); this.tri(a, c, d, ca, cc, cd, ua, uc, ud); };
  function gaiseki(a, b, c) { var ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2]; return [uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx]; }
  // 向き n のほうから見て 表になるように 並べかえて入れる
  Atsume.prototype.triN = function (a, b, c, n, ca, cb, cc) { var g = gaiseki(a, b, c); if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] < 0) this.tri(a, c, b, ca, cc || ca, cb || ca); else this.tri(a, b, c, ca, cb || ca, cc || ca); };
  Atsume.prototype.quadN = function (a, b, c, d, n, ca, cb, cc, cd) { var g = gaiseki(a, b, c); cb = cb || ca; cc = cc || ca; cd = cd || ca; if (g[0] * n[0] + g[1] * n[1] + g[2] * n[2] < 0) this.quad(a, d, c, b, ca, cd, cc, cb); else this.quad(a, b, c, d, ca, cb, cc, cd); };
  function hitokumi() { return { wall: new Atsume(true), wall1: new Atsume(true), plain: new Atsume(false), glassOn: new Atsume(false), stone: new Atsume(true), cobble: new Atsume(true), ground: new Atsume(false), hana: new Atsume(true) }; }

  function mix(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
  function mul(a, k) { return [a[0] * k, a[1] * k, a[2] * k]; }
  function vn(x, y) { return 0.5 + 0.3 * Math.sin(x * 0.031 + y * 0.017 + 1.3) + 0.2 * Math.sin(x * 0.011 - y * 0.043 + 4.1); }
  function chira(x, y) { var s = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return s - Math.floor(s); }
  function ckey(x, y) { return Math.floor(x / MASU) + '_' + Math.floor(y / MASU); }

  // =====================================================================================================
  //  並び(narabi): 場所を決める。乱数 R は ここだけで使う
  // =====================================================================================================
  function narabi(host, K) {
    var hex = host.hex, hT = host.hTerrain, W = host.W;
    var C = W.medc, CX = C[0], CY = C[1], SX = 165, SY = 105, RX = 222, RY = 182;
    var R = K.rnd(30111);
    function inTown(x, y) { return Math.pow((x - CX) / RX, 2) + Math.pow((y - CY) / RY, 2) < 1; }
    function cornersZ(x, y, w, d, rot) { var lo = 1e9, hi = -1e9; K.rectPts(x, y, w, d, rot).concat([[x, y]]).forEach(function (p) { var z = hT(p[0], p[1]); if (z < lo) lo = z; if (z > hi) hi = z; }); return [lo, hi]; }

    // 道(等高線の道と 階段の道)
    var LANES = (W.medRings || []).concat(W.medStairs || []), SEG = [];
    LANES.forEach(function (p) { for (var i = 1; i < p.length; i++) SEG.push([p[i - 1][0], p[i - 1][1], p[i][0], p[i][1]]); });
    function laneD(x, y) {
      var best = 1e9;
      for (var i = 0; i < SEG.length; i++) {
        var s = SEG[i], dx = s[2] - s[0], dy = s[3] - s[1], L2 = dx * dx + dy * dy || 1, t = ((x - s[0]) * dx + (y - s[1]) * dy) / L2; t = t < 0 ? 0 : (t > 1 ? 1 : t);
        var ex = s[0] + dx * t - x, ey = s[1] + dy * t - y, d = ex * ex + ey * ey; if (d < best) best = d;
      }
      return Math.sqrt(best);
    }
    // すでに使った所(1m のます目)
    var OCC = {}; function key(i, j) { return i * 100003 + j; }
    function rectCells(x, y, w, d, rot, fn) {
      var k = K.rectPts(x, y, w, d, rot), x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      k.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
      for (var i = Math.floor(x0); i <= Math.ceil(x1); i++) for (var j = Math.floor(y0); j <= Math.ceil(y1); j++) if (K.inPoly(i + 0.5, j + 0.5, k)) { if (fn(i, j) === false) return false; }
      return true;
    }
    function free(x, y, w, d, rot) { return rectCells(x, y, w, d, rot, function (i, j) { return !OCC[key(i, j)]; }); }
    function mark(x, y, w, d, rot, v) { rectCells(x, y, w, d, rot, function (i, j) { OCC[key(i, j)] = v || 1; }); }
    // 教会は 広場の北西がわ(階段の道と道のあいだ)。正面が 広場を向く。まん中は 広場としてあける
    var CA = 2.04, QX = CX + 27 * Math.cos(CA), QY = CY + 27 * Math.sin(CA), cA = Math.cos(CA), sA = Math.sin(CA);
    function CL(u, v) { return [QX + u * cA - v * sA, QY + u * sA + v * cA]; }
    var BT = CL(2, 8.5);
    mark(CX, CY, 34, 34, 0, 2); mark(QX, QY, 27, 16, CA, 2); mark(BT[0], BT[1], 8, 8, CA, 2);

    // 家の並び(等高線にそって 列ごとに)
    var NPAL = 12, HOUSES = [], GARD = [], STEP = 0.07;
    function rows(r0, WS, DMAX, gapP) {
      for (var rr = r0, row = 0; rr < 1.5; rr += STEP, row++) {
        var th = R() * TAU, end = th + TAU, prevK = -1;
        while (th < end) {
          var dsd = rr * Math.sqrt(Math.pow(SX * Math.sin(th), 2) + Math.pow(SY * Math.cos(th), 2));
          var w = WS[Math.floor(R() * WS.length)], gap = R() < gapP ? 2.6 : 0.25 + R() * 0.4;
          var tm = th + (w / 2) / dsd;
          var x = CX + SX * rr * Math.cos(tm), y = CY + SY * rr * Math.sin(tm);
          var nx = Math.cos(tm) / SX, ny = Math.sin(tm) / SY, nl = Math.hypot(nx, ny); nx /= nl; ny /= nl;
          var rot = Math.atan2(ny, nx) + Math.PI / 2;
          var sp = STEP / Math.sqrt(Math.pow(Math.cos(tm) / SX, 2) + Math.pow(Math.sin(tm) / SY, 2));
          var d = Math.max(4.5, Math.min(DMAX, sp * 0.97 - 0.2));
          th += (w + gap) / dsd;
          if (!inTown(x, y)) { INFO.why.town++; continue; }
          var ok = true, k4 = K.rectPts(x, y, w, d, rot), q;
          for (q = 0; q < 4 && ok; q++) { if (hT(k4[q][0], k4[q][1]) < 2.2 || !inTown(k4[q][0], k4[q][1])) ok = false; }
          if (!ok) { INFO.why.low++; continue; }
          if (laneD(x, y) < LW + 1.5) { INFO.why.laneC++; continue; }
          for (q = 0; q < 4 && ok; q++) { var qa = k4[q], qb = k4[(q + 1) % 4]; if (laneD(qa[0], qa[1]) < LW + 0.5 || laneD((qa[0] + qb[0]) / 2, (qa[1] + qb[1]) / 2) < LW + 0.5) ok = false; }
          if (!ok) { INFO.why.laneK++; continue; }
          if (!free(x, y, w + 0.2, d + 0.2, rot)) { INFO.why.occ++; continue; }
          if (R() < 0.065) { GARD.push([x, y, w, d, rot]); mark(x, y, w, d, rot, 3); continue; }
          mark(x, y, w + 0.2, d + 0.2, rot);
          // 色: 近い家どうしは ゆるく同じ群れ・となりは ちがう色
          var kk = Math.floor(vn(x, y) * NPAL * 0.999 + (R() - 0.5) * 3.2); kk = ((kk % NPAL) + NPAL) % NPAL;
          if (kk === prevK) kk = (kk + 1 + Math.floor(R() * 3)) % NPAL;
          prevK = kk;
          var fl = 2 + (R() < 0.52 ? 1 : 0) + (R() < 0.2 ? 1 : 0); if (rr < 0.34) fl = Math.min(fl, 2 + (R() < 0.3 ? 1 : 0));
          var roof = R(); roof = roof < 0.2 ? 'vault' : (roof < 0.32 ? 'pergola' : (roof < 0.35 && w >= 7 ? 'dome' : (roof < 0.43 ? 'tower' : 'flat')));
          HOUSES.push({ x: x, y: y, w: w, d: d, rot: rot, fl: fl, k: kk, roof: roof, flower: R() < 0.26, rr: rr, set: R() < 0.4 });
        }
      }
    }
    INFO.why = { town: 0, low: 0, laneC: 0, laneK: 0, occ: 0 };
    rows(0.2, [5, 6, 6, 7, 7, 8, 9], 10, 0.1);
    rows(0.2 + STEP / 2, [4, 5, 5, 6], 6.5, 0.04);
    rows(0.2 + STEP / 4, [4, 4, 5], 5, 0.0);

    // 家ごとの 高さ・種・区画。となりの家が くっついている面(open=false)は 窓を作らない
    var HG = {};
    HOUSES.forEach(function (h, i) {
      var zz = cornersZ(h.x, h.y, h.w, h.d, h.rot);
      h.i = i; h.seed = 9001 + i * 7919; h.zlo = zz[0]; h.zhi = zz[1]; h.z = zz[1] + 0.3; h.hh = FH * h.fl; h.ck = ckey(h.x, h.y);
      if (h.set && h.fl < 3) h.set = false;
      h.poly = K.rectPts(h.x, h.y, h.w + 0.3, h.d + 0.3, h.rot);
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
      h.poly.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
      for (var a = Math.floor(x0 / 8); a <= Math.floor(x1 / 8); a++) for (var b = Math.floor(y0 / 8); b <= Math.floor(y1 / 8); b++) { var kq = a * 100003 + b; (HG[kq] = HG[kq] || []).push(h); }
    });
    function fusagu(h, x, y) {      // その点に 自分より低くない ほかの家があるか
      var Lh = HG[Math.floor(x / 8) * 100003 + Math.floor(y / 8)]; if (!Lh) return false;
      for (var i = 0; i < Lh.length; i++) { var o = Lh[i]; if (o !== h && o.z + o.hh > h.z + 2 && K.inPoly(x, y, o.poly)) return true; }
      return false;
    }
    var OG = [[-1, -1], [1, -1], [1, 1], [-1, 1]], DR = [[1, 0], [0, 1], [-1, 0], [0, -1]], NR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    HOUSES.forEach(function (h) {
      var c = Math.cos(h.rot), s = Math.sin(h.rot);
      h.open = [true, true, true, true];
      for (var j = 0; j < 4; j++) {
        var Lj = (j % 2) ? h.d : h.w, n = 0;
        for (var q = 0; q < 3; q++) {
          var sq = Lj * (0.25 + 0.25 * q), u = OG[j][0] * h.w / 2 + DR[j][0] * sq + NR[j][0] * 1.3, v = OG[j][1] * h.d / 2 + DR[j][1] * sq + NR[j][1] * 1.3;
          if (fusagu(h, h.x + u * c - v * s, h.y + u * s + v * c)) n++;
        }
        h.open[j] = n < 2;
      }
      // 玄関: 坂の上がわ(地面と同じ高さ)に。ふさがっていれば 正面か 横
      var fz = hT(h.x + (h.d / 2 + 0.6) * s, h.y - (h.d / 2 + 0.6) * c);
      h.door = h.open[2] ? 2 : (h.z - fz < 1.3 ? 0 : (h.open[1] ? 1 : (h.open[3] ? 3 : -1)));
    });

    // 木: 糸杉(細長い濃い緑)・レモンの木(丸い明るい緑)
    var cyp = [], lem = [];
    GARD.forEach(function (g) { var n = 1 + Math.floor(R() * 3); for (var i = 0; i < n; i++) { var u = (R() - 0.5) * g[2] * 0.6, v = (R() - 0.5) * g[3] * 0.5, c = Math.cos(g[4]), s = Math.sin(g[4]); (R() < 0.45 ? cyp : lem).push([g[0] + u * c - v * s, g[1] + u * s + v * c]); } });
    LANES.forEach(function (p) {
      for (var i = 1; i < p.length; i++) {
        var a = p[i - 1], b = p[i], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.floor(L / 9);
        for (var k = 0; k < n; k++) {
          if (R() > 0.32) continue;
          var t = (k + R()) / Math.max(1, n), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L, sd = R() < 0.5 ? -1 : 1;
          var tx = x + nx * sd * (LW + 1.1), ty = y + ny * sd * (LW + 1.1);
          if (inTown(tx, ty) && hT(tx, ty) > 2 && free(tx, ty, 1.6, 1.6, 0)) { mark(tx, ty, 1.6, 1.6, 0, 4); cyp.push([tx, ty]); }
        }
      }
    });
    for (var a2 = 0; a2 < TAU; a2 += 0.05) {
      var ex = CX + RX * 0.93 * Math.cos(a2), ey = CY + RY * 0.93 * Math.sin(a2);
      if (R() < 0.45 && hT(ex, ey) > 2 && free(ex, ey, 2, 2, 0)) { mark(ex, ey, 2, 2, 0, 4); cyp.push([ex, ey]); }
    }
    for (a2 = 0; a2 < TAU; a2 += TAU / 14) { var qx = CX + 21 * Math.cos(a2), qy = CY + 21 * Math.sin(a2); if (free(qx, qy, 2, 2, 0)) cyp.push([qx, qy]); }
    cyp.forEach(function (p) { p.push(1.0 + R() * 0.6, 8 + R() * 6); });
    lem.forEach(function (p) { p.push(1.8 + R() * 1.2); });

    var tz = hT(QX, QY), bz = hT(BT[0], BT[1]), DM = CL(4, 0);
    var domes = [];
    HOUSES.forEach(function (h) { if (h.roof === 'dome' && !h.set) domes.push([h.x, h.y, h.z + h.hh + 0.75, Math.min(h.w, h.d) * 0.34]); });
    domes.push([DM[0], DM[1], tz + 18, 6.0, true]); domes.push([BT[0], BT[1], bz + 27, 2.9, true]);

    var wa = 0; HOUSES.forEach(function (h) { wa += h.x + h.y + h.z; });
    return { CX: CX, CY: CY, RX: RX, RY: RY, inTown: inTown, laneD: laneD, LANES: LANES, houses: HOUSES, gard: GARD, cyp: cyp, lem: lem, domes: domes,
      church: { CA: CA, QX: QX, QY: QY, BT: BT, DM: DM, tz: tz, bz: bz, fz: Math.max(tz, hT(CL(-13.2, 0)[0], CL(-13.2, 0)[1])), ck: ckey(QX, QY) }, fountain: { fz: hT(CX, CY), ck: ckey(CX, CY) },
      shirushi: { ie: HOUSES.length, niwa: GARD.length, ki: cyp.length + lem.length, wa: Math.round(wa * 10) / 10, masu: MASU, katachi: KATACHI_HAN } };
  }

  // =====================================================================================================
  //  形(katachi): 区画ごと・細かさごとに 形を作る。乱数は 家ごとの種だけ
  // =====================================================================================================
  function dougu(host, K, L) {
    var hex = host.hex, hT = host.hTerrain, B0 = host.W.bounds[0], B2 = host.W.bounds[2];
    var PAL = ['#f2b072', '#f7d36b', '#e88b6a', '#f4b6aa', '#fbefd9', '#e3a24e', '#d9785a', '#fff4e4', '#efa38a', '#eec27e', '#f9dca0', '#e9967a'].map(hex);
    var WHITE = hex('#f6f1e7'), CREAM = hex('#ece3d2'), WOOD = hex('#8a6a4a'), IRON = hex('#2a2b2e'), TERRA = hex('#dcae90'), POT = hex('#c4683f'), STONE = hex('#c9bb9f'), BARK = hex('#6b5038');
    // 絵(模様)の色を 点の色に直す。この島では、点の色は 数字を そのまま 光の量として使い、絵の色は 画面の色(sRGB)から 光の量に直して使う。
    //   なので、絵と 同じ色に見せたい 点の色は、ここで 光の量に直してから使う(直さないと 点の色のほうが ずっと明るく見える)
    function rin(h) { var n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map(function (v) { v /= 255; return v <= 0.04045 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }); }
    // 窓の色(中くらい用の 窓の模様と 同じ色)。どちらも 壁の色を かけて使う → よろい戸は 家の色によって 少しずつ ちがう緑になる(こい緑・青緑・オリーブの緑)
    var C_SHUT = MADO.shut.map(rin), C_GLB = rin(MADO.glb), C_GLT = rin(MADO.glt), C_SAN = rin(MADO.san), C_SILL = rin(MADO.sill);
    var DOORC = ['#3f7358', '#356a78', '#4f7340', '#8a6240', '#2f6450'].map(rin);
    var GL0 = hex('#141c2a'), GL1 = hex('#2f4a66'), LEAF = rin('#5f9440'), LEAF2 = rin('#356f2e'), LEAF3 = rin('#86b052');
    var FLW = ['#d6338a', '#c8267c', '#e0457f', '#b3247a', '#d83a6e'].map(rin), HACHIBANA = ['#d8412f', '#e8607a', '#f2efe6', '#e8b83a', '#d6338a'].map(rin);
    var AWN = [['#c8553f', '#f3ead6'], ['#3f7a6a', '#f3ead6'], ['#d9a13f', '#f6efdc'], ['#3e6a96', '#f3ead6'], ['#f1e6cf', '#f1e6cf']].map(function (q) { return [hex(q[0]), hex(q[1])]; });
    var CLOTH = ['#f4f1ea', '#f4f1ea', '#7fa6c9', '#d86a5a', '#e8c95a', '#9fc6a0'].map(hex);
    // STAVG 石垣の模様の 平均の色・WIN_AVG 窓の模様の 平均の色(壁を 1 として。遠く用の箱の色に使う)・STK しっくいの模様の 地の色
    var STAVG = [0.61, 0.53, 0.39], WIN_AVG = [0.79, 0.81, 0.83], STK = [0.93, 0.905, 0.847];
    // 模様の 決まった場所: UV0 しっくいの 何もない すみ・UVB 窓の模様の 何もない すみ・UVL 窓の模様の「夜に ともる ガラス」の中
    var UV0 = [1 / 256, 1 / 256], UVB = [0.06, 0.06], UVL = [0.42, 0.4], GLL = mix(C_GLB, C_GLT, 0.27);
    // 壁の 影の濃淡(下が暗く 上が明るい)。中くらい用は この2つを 下と上の点に つける。近く用も 同じ式(地面ぎわ と 軒の下だけ もう少し暗い)
    //   (2026-12-01 仕上げ: 0.86〜0.98 → 0.82〜0.99。立体感を 少しだけ強く)
    var K1B = 0.82, K1T = 0.99;
    function K1(t) { return K1B + (K1T - K1B) * t; }

    // 島の地面と同じ高さ(島の地面は 6m のます目を 三角形2枚に割っている。その三角形の上の高さ)
    function hM(x, y) {
      var fx = (x - B0) / 6, fy = (y - B2) / 6, i = Math.floor(fx + 1e-9), j = Math.floor(fy + 1e-9), tx = fx - i, ty = fy - j;
      var x0 = B0 + i * 6, y0 = B2 + j * 6, a = hT(x0, y0), d = hT(x0 + 6, y0 + 6);
      if (tx >= ty) { var b = hT(x0 + 6, y0); return a + (b - a) * tx + (d - b) * ty; }
      var c = hT(x0, y0 + 6); return a + (c - a) * ty + (d - c) * tx;
    }
    // 家の中の場所 (u=横, v=奥, z=高さ) → 島の場所
    function waku(x, y, rot) { var c = Math.cos(rot), s = Math.sin(rot); var P = function (u, v, z) { return [x + u * c - v * s, y + u * s + v * c, z]; }; P.c = c; P.s = s; return P; }
    // 面の枠: (s=面にそって右, z=高さ, t=外へ) → 島の場所。i = 0 正面(坂の下)・1 右・2 うしろ(坂の上)・3 左
    var OG = [[-1, -1], [1, -1], [1, 1], [-1, 1]], DR = [[1, 0], [0, 1], [-1, 0], [0, -1]], NR = [[0, -1], [1, 0], [0, 1], [-1, 0]];
    function men(P, cu, cv, bw, bd, i) {
      var ou = cu + OG[i][0] * bw / 2, ov = cv + OG[i][1] * bd / 2, du = DR[i][0], dv = DR[i][1], nu = NR[i][0], nv = NR[i][1];
      var f = function (s, z, t) { return P(ou + du * s + nu * t, ov + dv * s + nv * t, z); };
      f.L = (i % 2) ? bd : bw; f.n = [nu * P.c - nv * P.s, nu * P.s + nv * P.c, 0]; f.d = [du * P.c - dv * P.s, du * P.s + dv * P.c, 0];
      return f;
    }
    // 箱の面(F 正面・K うら・T 上・B 下・L 左・R 右)。
    //   色は 点の高さで決める(下の点は暗く・上の点は明るく = 影の濃淡の 焼きつけ)。面ごとに色を変えないので、角の点を 面どうしで分けあえる(軽い)。
    //   面の向きによる明るさのちがいは 本物の光(太陽と空)が つける
    function hako(m, f, s0, s1, z0, z1, t0, t1, col, faces, k, kb) {
      k = k || 1;
      var cl = mul(col, (kb || 0.8) * k), ch = mul(col, 1.04 * k);
      for (var i = 0; i < faces.length; i++) {
        var ch1 = faces.charAt(i);
        if (ch1 === 'F') m.quad(f(s0, z0, t1), f(s1, z0, t1), f(s1, z1, t1), f(s0, z1, t1), cl, cl, ch, ch);
        else if (ch1 === 'K') m.quad(f(s0, z0, t0), f(s0, z1, t0), f(s1, z1, t0), f(s1, z0, t0), cl, ch, ch, cl);
        else if (ch1 === 'T') m.quad(f(s0, z1, t0), f(s0, z1, t1), f(s1, z1, t1), f(s1, z1, t0), ch, ch, ch, ch);
        else if (ch1 === 'B') m.quad(f(s0, z0, t0), f(s1, z0, t0), f(s1, z0, t1), f(s0, z0, t1), cl, cl, cl, cl);
        else if (ch1 === 'R') m.quad(f(s1, z0, t0), f(s1, z1, t0), f(s1, z1, t1), f(s1, z0, t1), cl, ch, ch, cl);
        else if (ch1 === 'L') m.quad(f(s0, z0, t0), f(s0, z0, t1), f(s0, z1, t1), f(s0, z1, t0), cl, cl, ch, ch);
      }
    }
    function mae(m, f, s0, s1, z0, z1, t, cb, ct) { ct = ct || cb; m.quad(f(s0, z0, t), f(s1, z0, t), f(s1, z1, t), f(s0, z1, t), cb, cb, ct, ct); }
    // 家の中の箱(u, v の範囲)。P だけで使う
    function hakoP(m, P, u0, u1, v0, v1, z0, z1, col, faces, k) { hako(m, function (s, z, t) { return P(s, -t, z); }, u0, u1, z0, z1, -v1, -v0, col, faces, k); }
    // 模様つきの箱(壁4枚+上)。模様の横は ぐるっと続く
    function hakoB(m, mTop, P, cu, cv, bw, bd, z0, z1, col, o) {
      o = o || {};
      var us = o.us || 3, vs = o.vs || 3, vb = o.vb === undefined ? z0 : o.vb, u = 0, cb = o.colB || col;
      var k = [[cu - bw / 2, cv - bd / 2], [cu + bw / 2, cv - bd / 2], [cu + bw / 2, cv + bd / 2], [cu - bw / 2, cv + bd / 2]], len = [bw, bd, bw, bd];
      for (var i = 0; i < 4; i++) {
        var a = k[i], b = k[(i + 1) % 4], Lu = len[i] / us, cc = o.cols ? o.cols[i] : col, cbb = o.cols ? mul(o.cols[i], o.kb || 1) : cb;
        m.quad(P(a[0], a[1], z0), P(b[0], b[1], z0), P(b[0], b[1], z1), P(a[0], a[1], z1), cbb, cbb, cc, cc, [u, (z0 - vb) / vs], [u + Lu, (z0 - vb) / vs], [u + Lu, (z1 - vb) / vs], [u, (z1 - vb) / vs]);
        u += Lu;
      }
      if (o.top !== false) { var tc = o.topCol || col; (mTop || m).quad(P(k[0][0], k[0][1], z1), P(k[1][0], k[1][1], z1), P(k[2][0], k[2][1], z1), P(k[3][0], k[3][1], z1), tc, tc, tc, tc, [0, 0], [0, 0], [0, 0], [0, 0]); }
    }
    function sub(a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function mulC(a, b) { return [a[0] * b[0], a[1] * b[1], a[2] * b[2]]; }
    function maxc(a) { return Math.max(a[0], a[1], a[2]); }

    // ---------- 花と葉(小さな面=札 を たくさん重ねた しげみ)。材料 hana(花びら・葉の 切りぬき模様) ----------
    //   模様は 4こま: 0 花びらの かたまり・1 花びらの 枝先(たれる)・2 葉の しげみ・3 細長い葉(鉢植え)。
    //   絵は 白っぽく描いてあり、色は 点の色で つける(こい桃色〜赤むらさき・緑)。下の点は暗く 上の点は明るく(影の濃淡)
    var KOMA = [[0, 0.5], [0.5, 0.5], [0, 0], [0.5, 0]], KP = 3 / 256;
    // 札1枚: まん中 C・横の半分 a・たての半分 b
    function fuda(G, C, a, b, koma, c0, c1) {
      var k = KOMA[koma], u0 = k[0] + KP, u1 = k[0] + 0.5 - KP, v0 = k[1] + KP, v1 = k[1] + 0.5 - KP;
      G.hana.quad([C[0] - a[0] - b[0], C[1] - a[1] - b[1], C[2] - a[2] - b[2]], [C[0] + a[0] - b[0], C[1] + a[1] - b[1], C[2] + a[2] - b[2]], [C[0] + a[0] + b[0], C[1] + a[1] + b[1], C[2] + a[2] + b[2]], [C[0] - a[0] + b[0], C[1] - a[1] + b[1], C[2] - a[2] + b[2]], c0, c0, c1, c1, [u0, v0], [u1, v0], [u1, v1], [u0, v1]);
    }
    // しげみ: 点 C のまわり(半径 ex・ey・ez の だ円体)に n 枚の札を ばらまく。札は だいたい out(外向き)を向き、少しずつ かたむく。
    //   iro(r) → [こま, 色]
    function shigemi(G, C, ex, ey, ez, n, sz, out, iro, r) {
      for (var i = 0; i < n; i++) {
        var a = r() * TAU, zz = r() * 2 - 1, q = Math.sqrt(1 - zz * zz) * (0.5 + 0.5 * r()), x = Math.cos(a) * q, y = Math.sin(a) * q;
        var p = [C[0] + ex[0] * x + ey[0] * y + ez[0] * zz, C[1] + ex[1] * x + ey[1] * y + ez[1] * zz, C[2] + ex[2] * x + ey[2] * y + ez[2] * zz];
        var nx = out[0] + (r() - 0.5) * 1.5, ny = out[1] + (r() - 0.5) * 1.5, nz = out[2] + (r() - 0.5) * 1.2 + 0.2, nl = Math.sqrt(nx * nx + ny * ny + nz * nz) || 1;
        nx /= nl; ny /= nl; nz /= nl;
        var ax = -ny, ay = nx, al = Math.sqrt(ax * ax + ay * ay);
        if (al < 0.25) { ax = 1; ay = 0; al = 1; }
        ax /= al; ay /= al;
        var bx = -nz * ay, by = nz * ax, bz = nx * ay - ny * ax;
        var w = (r() - 0.5) * 1.0, cw = Math.cos(w), sw = Math.sin(w), s = sz * (0.75 + r() * 0.6), I = iro(r), sh = 0.6 + 0.26 * (zz * 0.5 + 0.5);
        fuda(G, p, [(ax * cw + bx * sw) * s, (ay * cw + by * sw) * s, bz * sw * s], [(-ax * sw + bx * cw) * s, (-ay * sw + by * cw) * s, bz * cw * s], I[0], mul(I[1], sh), mul(I[1], sh + 0.3));
      }
    }
    // 植木鉢(4角の鉢+ 十字に組んだ 葉や花の札 2枚)
    function hachi(G, P, u, v, z, sc, r) {
      var n = 4, r0 = 0.16 * sc, r1 = 0.24 * sc, hgt = 0.3 * sc, a0 = r() * TAU, i, pb = [], pt = [], cl = mul(POT, 0.55), ch = mul(POT, 0.95);
      for (i = 0; i < n; i++) { var a = a0 + i * TAU / n; pb.push(P(u + Math.cos(a) * r0, v + Math.sin(a) * r0, z)); pt.push(P(u + Math.cos(a) * r1, v + Math.sin(a) * r1, z + hgt)); }
      for (i = 0; i < n; i++) { var j = (i + 1) % n; G.plain.quad(pb[i], pb[j], pt[j], pt[i], cl, cl, ch, ch); }
      var kind = r(), rr = (0.3 + r() * 0.14) * sc, hz, koma, c0, c1;
      if (kind < 0.42) { koma = 2; c1 = mix(LEAF, LEAF3, r()); c0 = mul(c1, 0.55); hz = rr * 1.05; }
      else if (kind < 0.74) { koma = 0; c1 = HACHIBANA[Math.floor(r() * HACHIBANA.length)]; c0 = mul(LEAF, 0.7); hz = rr * 0.95; }
      else { koma = 3; c1 = mix(LEAF2, LEAF3, 0.3 + r() * 0.5); c0 = mul(c1, 0.6); rr *= 1.15; hz = rr * 1.3; }
      var C = P(u, v, z + hgt * 0.75 + hz), O = P(u, v, 0);
      for (i = 0; i < 2; i++) { var b = a0 + 0.4 + i * TAU / 4; fuda(G, C, sub(P(u + Math.cos(b) * rr, v + Math.sin(b) * rr, 0), O), [0, 0, hz], koma, c0, mul(c1, 1.1)); }
    }

    // ---------- 窓の割りつけ(近く用の形 と 中くらい用の模様 で 同じ決まり → 細かさが切りかわっても 窓の場所・大きさが 変わらない) ----------
    //   面の長さ Lq に、窓の列を n こ。列の間かく p は ふつう MADO.P(m)。面の はしが 窓や よろい戸に かからないよう、少しだけ 伸び縮みさせる(s = 横の倍率。0.89〜1.12)
    function wari(Lq) {
      var m = (MADO.P - (MADO.W + MADO.SW * 2 + 0.02)) / 2, a = 2 * m / MADO.P, b = 2 * (m - 0.14) / MADO.P;
      var n0 = Math.max(1, Math.floor(Lq / MADO.P)), best = null, n;
      for (n = n0; n <= n0 + 1; n++) {
        var p = Math.max(Lq / (n + a), Math.min(MADO.P, Lq / (n - b))), sc = Math.abs(Math.log(p / MADO.P));
        if (!best || sc < best.sc - 1e-9) best = { n: n, p: p, s: p / MADO.P, sc: sc };
      }
      return best;
    }
    // かくれた窓は 作らない: 窓の すぐ前(0.8m)が、窓より背の高い となりの家で ふさがれている(左・まん中・右の 3点とも)。
    //   段々に重なる町なので、下の階の窓は 前の家の かげに かくれている物が多い。見えないので、作らなくても 見た目は 変わらない
    var HG = {};
    L.houses.forEach(function (h) {
      var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9, a, b;
      h.poly.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
      for (a = Math.floor(x0 / 8); a <= Math.floor(x1 / 8); a++) for (b = Math.floor(y0 / 8); b <= Math.floor(y1 / 8); b++) { var kq = a * 100003 + b; (HG[kq] = HG[kq] || []).push(h); }
    });
    function kakure(h, f, sa, sb, za, zb) {
      var ss = [sa + 0.08, (sa + sb) / 2, sb - 0.08], i, j;
      for (i = 0; i < 3; i++) {
        var p = f(ss[i], 0, 0.8), Lh = HG[Math.floor(p[0] / 8) * 100003 + Math.floor(p[1] / 8)], ok = false;
        if (Lh) for (j = 0; j < Lh.length; j++) { var o = Lh[j]; if (o !== h && o.z + o.hh - (o.set ? FH : 0) + 0.3 >= zb && o.zlo - 1.5 <= za && K.inPoly(p[0], p[1], o.poly)) { ok = true; break; } }
        if (!ok) return false;
      }
      return true;
    }
    // その面に 窓があるか(正面は いつも ある。となりの家に ふさがれた面・「窓なし」と決めた面は ない)
    function madoAri(B, i) { return i === 0 || (B.open[i] && !B.blank[i]); }

    // ---------- 壁(窓の穴つき)。穴のまわりは ます目に割って、すき間(ちらつき)が出ないようにする ----------
    //   返すもの: { zl: 横の区切りの高さ, iro(z): その高さの 壁の色, uv(s, z): 模様の位置 }(窓のない壁は null)
    function kabeMasu(G, f, L, z0, zt, tint, cols, ops, uo, kOpen) {
      var US = 3, r, c, i;
      function uv(s, z) { return [(uo + s) / US, (z - z0) / US]; }
      if (!ops || !ops.length) {
        var cb = mul(tint, K1B * kOpen), ct = mul(tint, K1T * kOpen);
        G.wall.quad(f(0, z0, 0), f(L, z0, 0), f(L, zt, 0), f(0, zt, 0), cb, cb, ct, ct, uv(0, z0), uv(L, z0), uv(L, zt), uv(0, zt));
        return null;
      }
      // 影の濃淡: 下から上へ ゆるく明るく。地面ぎわ と 軒の下は 暗く
      function sh(z) { return K1((z - z0) / (zt - z0)) * (z <= z0 + 0.011 ? 0.86 : (z >= zt - 0.011 ? 0.9 : 1)) * kOpen; }
      var sl = [0], zl = [z0, zt];
      for (i = 0; i < cols.length; i++) sl.push(cols[i][0], cols[i][1]);
      sl.push(L);
      ops.forEach(function (q) { zl.push(q.za, q.zb); });
      zl.sort(function (a, b) { return a - b; });
      zl = zl.filter(function (z, k) { return k === 0 || z - zl[k - 1] > 0.02; });
      for (r = 0; r < zl.length - 1; r++) for (c = 0; c < sl.length - 1; c++) {
        var za = zl[r], zb = zl[r + 1], hole = false;
        if (c % 2 === 1) { for (i = 0; i < ops.length; i++) if (ops[i].c === (c >> 1) && ops[i].za <= za + 0.021 && ops[i].zb >= zb - 0.021) { hole = true; break; } }
        if (hole) continue;
        var ca = mul(tint, sh(za)), cz = mul(tint, sh(zb));
        G.wall.quad(f(sl[c], za, 0), f(sl[c + 1], za, 0), f(sl[c + 1], zb, 0), f(sl[c], zb, 0), ca, ca, cz, cz, uv(sl[c], za), uv(sl[c + 1], za), uv(sl[c + 1], zb), uv(sl[c], zb));
      }
      function iro(z) {
        for (var k = 1; k < zl.length; k++) if (z <= zl[k] + 1e-6 || k === zl.length - 1) { var a = sh(zl[k - 1]), b = sh(zl[k]); return mul(tint, a + (b - a) * (z - zl[k - 1]) / (zl[k] - zl[k - 1])); }
        return tint;
      }
      return { zl: zl, iro: iro, uv: uv };
    }
    // 影を落とす板(ガラス・木の戸・しめた よろい戸・屋上の床)。壁と同じ材料で作る
    //   (飾りの材料 plain は 影を落とさないので、これが ないと 日の光が 窓の穴から 家を つきぬけて、地面に 白い筋が出る)
    function ita(G, f, s0, s1, z0, z1, t, cb, ct) {
      ct = ct || cb;
      cb = [cb[0] / STK[0], cb[1] / STK[1], cb[2] / STK[2]]; ct = [ct[0] / STK[0], ct[1] / STK[1], ct[2] / STK[2]];
      G.wall.quad(f(s0, z0, t), f(s1, z0, t), f(s1, z1, t), f(s0, z1, t), cb, cb, ct, ct, UV0, UV0, UV0, UV0);
    }
    // アーチの形(半円)の点。横の半径 rh・たての半径 rv・N 等分
    function archPts(sc, zs, rh, rv, N) {
      var a = [], i;
      for (i = 0; i <= N; i++) { var t = Math.PI * (1 - i / N); a.push([sc + Math.cos(t) * rh, zs + Math.sin(t) * rv]); }
      a[0] = [sc - rh, zs]; a[N] = [sc + rh, zs];
      return a;
    }
    // アーチの 上の すみを ふさぐ板(壁と同じ面・同じ模様・同じ色)。壁の四角い穴が アーチの形に見える。
    //   アーチの ふちは 少しだけ暗く(丸みの 影)
    function archIta(G, f, K, sa, sb, zb, sm, zs, rh, rv, N) {
      var ar = archPts(sm, zs, rh, rv, N), h2 = N / 2, i, V = [];
      function v(s, z, k) { return { p: f(s, z, 0), c: k ? mul(K.iro(z), k) : K.iro(z), u: K.uv(s, z) }; }
      function tri(a, b, c) { G.wall.tri(a.p, b.p, c.p, a.c, b.c, c.c, a.u, b.u, c.u); }
      for (i = 0; i <= N; i++) V.push(v(ar[i][0], ar[i][1], (i === 0 || i === N) ? 0 : 0.9));
      var TL = v(sa, zb), TR = v(sb, zb);
      for (i = 0; i < h2; i++) tri(TL, V[i], V[i + 1]);
      tri(TL, V[h2], TR);
      for (i = h2; i < N; i++) tri(TR, V[i], V[i + 1]);
    }
    // 丸い穴の板(壁の 真四角の穴を 丸い穴に見せる)。教会の 丸窓に使う
    function maruIta(G, f, K, sa, sb, za, zb, N) {
      var cs = (sa + sb) / 2, cz = (za + zb) / 2, R = (sb - sa) / 2, n4 = N / 4, q, i, kado = [[sb, zb], [sa, zb], [sa, za], [sb, za]];
      function v(s, z, k) { return { p: f(s, z, 0), c: mul(K.iro(z), k), u: K.uv(s, z) }; }
      function pt(j) { var a = j * TAU / N; return v(cs + Math.cos(a) * R, cz + Math.sin(a) * R, (j % n4) ? 0.88 : 1); }
      for (q = 0; q < 4; q++) {
        var Cn = v(kado[q][0], kado[q][1], 1);
        for (i = 0; i < n4; i++) { var A = pt(q * n4 + i + 1), B = pt(q * n4 + i); G.wall.tri(Cn.p, A.p, B.p, Cn.c, A.c, B.c, Cn.u, A.u, B.u); }
      }
    }
    // くぼみ(穴の内がわ: 左右と上。soko のときは 下も)。おくへ行くほど暗く、上のおくは いちばん暗く(影の濃淡)。
    //   左右は 壁の ます目と 同じ高さで割る(すき間が出ないように)
    function kubomi(m, f, sa, sb, za, zb, zl, dep, col, soko) {
      var co = mul(col, 0.9), it = mul(col, 0.3), ib = mul(col, 0.5), i, zs = [za];
      for (i = 0; i < zl.length; i++) if (zl[i] > za + 0.021 && zl[i] < zb - 0.021) zs.push(zl[i]);
      zs.push(zb);
      function ic(z) { return mix(ib, it, (z - za) / (zb - za)); }
      for (i = 0; i < zs.length - 1; i++) {
        var c0 = ic(zs[i]), c1 = ic(zs[i + 1]);
        m.quad(f(sa, zs[i], -dep), f(sa, zs[i + 1], -dep), f(sa, zs[i + 1], 0), f(sa, zs[i], 0), c0, c1, co, co);
        m.quad(f(sb, zs[i], -dep), f(sb, zs[i], 0), f(sb, zs[i + 1], 0), f(sb, zs[i + 1], -dep), c0, co, co, c1);
      }
      m.quad(f(sa, zb, -dep), f(sb, zb, -dep), f(sb, zb, 0), f(sa, zb, 0), it, it, co, co);
      if (soko) m.quad(f(sa, za, -dep), f(sa, za, 0), f(sb, za, 0), f(sb, za, -dep), ib, co, co, ib);
    }
    // 窓1つ: アーチの形の窓(くぼみ・ガラス・桟・窓台)と こい緑の よろい戸(ひらいて壁に ぴたり・少し ひらいた角度・しめている)。
    //   ガラスは、中くらい用の 窓の模様(材料 wall1)の ガラスの所を そのまま はる → 桟も 夜のあかりも 模様から来る。
    //   中くらいと ぴったり同じ色・同じ ともり方になり、桟の形を 作らなくてよい(軽い)。
    //   omote = 正面と 玄関のある面(アーチを なめらかに)
    //   模様は 窓のまん中の下(sm, zc)から 少しだけ 大きく はる(横 1.12 倍・たて 1.1 倍):
    //   ガラスは 壁より おくに あるので、ななめから見ると ずれて、模様の「壁の所」が アーチの ふちに 白く のぞく。それを ふせぐ
    function garasu(G, f, K, tint, s0, s1, z0, z1, t, sm, zc) {
      var cb = mul(tint, 1.06), ct = mul(tint, 0.84);
      function u(s, z) { return K.um(sm + (s - sm) / 1.12, zc + (z - zc) / 1.1); }
      G.wall1.quad(f(s0, z0, t), f(s1, z0, t), f(s1, z1, t), f(s0, z1, t), cb, cb, ct, ct, u(s0, z0), u(s1, z0), u(s1, z1), u(s0, z1));
    }
    // よろい戸(ひらいて 壁に ぴたり): 窓の模様の よろい戸の所を そのまま はる(よろい板の すじも 模様から)
    function yoroi(G, f, K, tint, s0, s1, z0, z1) {
      var cb = mul(tint, 0.9), ct = mul(tint, 1.0);
      G.wall1.quad(f(s0, z0, 0.035), f(s1, z0, 0.035), f(s1, z1, 0.035), f(s0, z1, 0.035), cb, cb, ct, ct, K.um(s0, z0), K.um(s1, z0), K.um(s1, z1), K.um(s0, z1));
    }
    function mado(G, f, q, K, tint, S, r, omote) {
      var sa = q.sa, sb = q.sb, za = q.za, zb = q.zb, sm = (sa + sb) / 2, rh = (sb - sa) / 2, rv = MADO.W / 2, zt = zb - 0.03, zs = zt - rv, dep = 0.13, tob = q.kind === 'tobira';
      var st = r(), cS = mul(S.shutC, maxc(tint)), lw = rh * 2 * MADO.SW / MADO.W, c0 = mul(cS, 0.88), c1 = mul(cS, 1.04), d0 = mul(cS, 0.5), d1 = mul(cS, 0.68), cl = mulC(C_SILL, tint);
      archIta(G, f, K, sa, sb, zb, sm, zs, rh, rv, omote ? 8 : 6);
      if (st < 0.07 && !tob) {
        // よろい戸を しめている
        ita(G, f, sa - 0.15, sb + 0.15, za - 0.1, zb + 0.1, -0.05, mul(cS, 0.6), mul(cS, 0.8));
        mae(G.plain, f, sm - 0.012, sm + 0.012, za, zt, -0.044, mul(cS, 0.34));
        hako(G.plain, f, sa - 0.08, sb + 0.08, za - 0.09, za, -0.05, 0.09, cl, 'FT', 1, 0.85);
        return;
      }
      kubomi(G.plain, f, sa, sb, za, zb, K.zl, dep, mul(tint, 0.92), tob);
      // ガラス(穴より ひとまわり大きく: ななめの光も 通さない)。上のほうが暗い(アーチの影)。バルコニーの戸は 下に 色の板を足す
      var zg = zb - MADO.ZB + MADO.ZA;
      if (tob) { ita(G, f, sa - 0.15, sb + 0.15, za - 0.08, zg, -dep, mul(C_GLB, maxc(tint) * 0.95)); garasu(G, f, K, tint, sa - 0.15, sb + 0.15, zg, zb + 0.12, -dep, sm, zg); }
      else garasu(G, f, K, tint, sa - 0.15, sb + 0.15, za - 0.08, zb + 0.12, -dep, sm, za);
      if (!tob) hako(G.plain, f, sa - 0.08, sb + 0.08, za - 0.09, za, -dep, 0.09, cl, 'FT', 1, 0.85);
      if (st < 0.8) {
        // ひらいて 壁に ぴたり
        if (tob) { mae(G.plain, f, sa - 0.01 - lw, sa - 0.01, za, zb, 0.035, c0, c1); mae(G.plain, f, sb + 0.01, sb + 0.01 + lw, za, zb, 0.035, c0, c1); }
        else { yoroi(G, f, K, tint, sa - 0.01 - lw, sa - 0.01, za, zb); yoroi(G, f, K, tint, sb + 0.01, sb + 0.01 + lw, za, zb); }
      } else {
        // 少し ひらいた角度(うらも見える)
        var th = 0.45 + r() * 0.7, ce = Math.cos(th) * lw, te = 0.03 + Math.sin(th) * lw;
        G.plain.quad(f(sa - ce, za, te), f(sa, za, 0.03), f(sa, zb, 0.03), f(sa - ce, zb, te), c0, c0, c1, c1);
        G.plain.quad(f(sa, za, 0.03), f(sa - ce, za, te), f(sa - ce, zb, te), f(sa, zb, 0.03), d0, d0, d1, d1);
        th = 0.45 + r() * 0.7; ce = Math.cos(th) * lw; te = 0.03 + Math.sin(th) * lw;
        G.plain.quad(f(sb, za, 0.03), f(sb + ce, za, te), f(sb + ce, zb, te), f(sb, zb, 0.03), c0, c0, c1, c1);
        G.plain.quad(f(sb + ce, za, te), f(sb, za, 0.03), f(sb, zb, 0.03), f(sb + ce, zb, te), d0, d0, d1, d1);
      }
    }
    // アーチの玄関(くぼみ・木の戸・上の 欄間のガラス・石の段・あかり)。q.rv = アーチの たての半径・q.N = アーチの細かさ・q.dep = くぼみの深さ(教会の 大きな入口に使う)
    function genkan(G, f, q, K, tint, S, r) {
      var sa = q.sa, sb = q.sb, za = q.za, zb = q.zb, sm = (sa + sb) / 2, rh = (sb - sa) / 2, rv = q.rv || MADO.W / 2, zt = zb - 0.03, zs = zt - rv, dep = q.dep || 0.3, dc = S.doorC;
      archIta(G, f, K, sa, sb, zb, sm, zs, rh, rv, q.N || 8);
      kubomi(G.plain, f, sa, sb, za, zb, K.zl, dep, mul(tint, 0.92), false);
      ita(G, f, sa - 0.15, sb + 0.15, za - 0.1, zs, -dep, mul(dc, 0.5), mul(dc, 0.95));
      mae(G.plain, f, sm - 0.015, sm + 0.015, za, zs, -dep + 0.012, mul(dc, 0.28));
      // 戸の 鏡板(かがみいた): 左右の戸に 1枚ずつ。大きな入口(教会)は 上下2枚ずつ
      var e, pc, pw, zm;
      if (q.kazari) {
        pw = rh - 0.3; zm = za + (zs - za) * 0.42;
        for (e = -1; e <= 1; e += 2) { pc = sm + e * rh / 2; mae(G.plain, f, pc - pw / 2, pc + pw / 2, za + 0.25, zm - 0.12, -dep + 0.014, mul(dc, 0.4), mul(dc, 0.62)); mae(G.plain, f, pc - pw / 2, pc + pw / 2, zm + 0.12, zs - 0.25, -dep + 0.014, mul(dc, 0.5), mul(dc, 0.72)); }
      } else {
        pw = rh - 0.17;
        for (e = -1; e <= 1; e += 2) { pc = sm + e * rh / 2; mae(G.plain, f, pc - pw / 2, pc + pw / 2, za + 0.2, zs - 0.16, -dep + 0.014, mul(dc, 0.42), mul(dc, 0.7)); }
      }
      // 欄間のガラス(家の玄関は 窓の模様の 上の丸い所を はる。教会の 大きな入口は 夜に ともるガラス)
      if (K.um) garasu(G, f, K, tint, sa - 0.15, sb + 0.15, zs, zb + 0.12, -dep, sm, zb - MADO.ZB + MADO.ZA); else mae(G.glassOn, f, sa - 0.15, sb + 0.15, zs, zb + 0.12, -dep, mulC(C_GLB, tint), mulC(C_GLT, tint));
      mae(G.plain, f, sa, sb, zs - 0.035, zs + 0.035, -dep + 0.02, mul(mulC(C_SAN, tint), 0.92));
      hako(G.plain, f, sa - 0.22, sb + 0.22, za - 0.2, za, -dep, 0.5, STONE, 'FTLR', 1, 0.7);
      if (S.akari) {
        // 玄関の あかり(夜に ともる)。窓の模様の「ともるガラス」の所を はる(材料を ふやさない = 描く回数が ふえない)
        var ls = sb + 0.3 < f.L - 0.2 ? sb + 0.3 : sa - 0.3, l0 = ls - 0.08, l1 = ls + 0.08, y0 = za + 1.95, y1 = za + 2.2, W1 = [1, 1, 1];
        [[f(l0, y0, 0.2), f(l1, y0, 0.2), f(l1, y1, 0.2), f(l0, y1, 0.2)], [f(l0, y0, 0.06), f(l0, y0, 0.2), f(l0, y1, 0.2), f(l0, y1, 0.06)], [f(l1, y0, 0.2), f(l1, y0, 0.06), f(l1, y1, 0.06), f(l1, y1, 0.2)]].forEach(function (v) { G.wall1.quad(v[0], v[1], v[2], v[3], W1, W1, W1, W1, UVL, UVL, UVL, UVL); });
        hako(G.plain, f, ls - 0.11, ls + 0.11, za + 2.2, za + 2.26, 0.02, 0.23, IRON, 'FT');
      }
    }
    // バルコニー(床・鉄の手すり か 壁の手すり)
    function barukoni(G, f, s0, s1, zf, tint, S, r) {
      var sc = mix(tint, WHITE, 0.6), D = 0.9, i, n;
      hako(G.plain, f, s0, s1, zf - 0.16, zf + 0.02, 0, D, sc, 'FTBLR');
      hako(G.plain, f, s0 + 0.12, s0 + 0.3, zf - 0.44, zf - 0.16, 0, 0.5, sc, 'FBLR', 0.9); hako(G.plain, f, s1 - 0.3, s1 - 0.12, zf - 0.44, zf - 0.16, 0, 0.5, sc, 'FBLR', 0.9);
      if (S.balc === 'kabe') {
        hako(G.plain, f, s0, s1, zf + 0.02, zf + 0.9, D - 0.12, D, sc, 'FTK'); hako(G.plain, f, s0, s0 + 0.12, zf + 0.02, zf + 0.9, 0, D - 0.12, sc, 'LRT'); hako(G.plain, f, s1 - 0.12, s1, zf + 0.02, zf + 0.9, 0, D - 0.12, sc, 'LRT');
        n = 1 + Math.floor(r() * 2);
        for (i = 0; i < n; i++) { var ps = s0 + 0.3 + r() * (s1 - s0 - 0.6), pp = f(ps, zf + 0.9, D - 0.06); hachiAt(G, pp, 0.8, r); }
        return;
      }
      var zr = zf + 0.95, ti = D - 0.05;
      hako(G.plain, f, s0 + 0.03, s1 - 0.03, zr - 0.05, zr, ti - 0.03, ti + 0.02, IRON, 'FTK'); hako(G.plain, f, s0 + 0.03, s1 - 0.03, zf + 0.1, zf + 0.13, ti - 0.01, ti, IRON, 'FK');
      hako(G.plain, f, s0 + 0.02, s0 + 0.07, zr - 0.05, zr, 0, ti, IRON, 'LRT'); hako(G.plain, f, s1 - 0.07, s1 - 0.02, zr - 0.05, zr, 0, ti, IRON, 'LRT');
      n = Math.max(3, Math.round((s1 - s0) / 0.3));
      for (i = 0; i <= n; i++) { var bs = s0 + 0.045 + (s1 - s0 - 0.09) * i / n; G.plain.quad(f(bs - 0.017, zf + 0.02, ti), f(bs + 0.017, zf + 0.02, ti), f(bs + 0.017, zr - 0.05, ti), f(bs - 0.017, zr - 0.05, ti), IRON, IRON, IRON, IRON); G.plain.quad(f(bs + 0.017, zf + 0.02, ti), f(bs - 0.017, zf + 0.02, ti), f(bs - 0.017, zr - 0.05, ti), f(bs + 0.017, zr - 0.05, ti), IRON, IRON, IRON, IRON); }
      for (i = 1; i <= 2; i++) {
        var bt = ti * i / 3;
        [s0 + 0.045, s1 - 0.045].forEach(function (ss) { G.plain.quad(f(ss, zf + 0.02, bt - 0.017), f(ss, zr - 0.05, bt - 0.017), f(ss, zr - 0.05, bt + 0.017), f(ss, zf + 0.02, bt + 0.017), IRON, IRON, IRON, IRON); G.plain.quad(f(ss, zf + 0.02, bt + 0.017), f(ss, zr - 0.05, bt + 0.017), f(ss, zr - 0.05, bt - 0.017), f(ss, zf + 0.02, bt - 0.017), IRON, IRON, IRON, IRON); });
      }
      if (r() < 0.6) hachiAt(G, f(s0 + 0.25 + r() * (s1 - s0 - 0.5), zf + 0.02, D - 0.25), 0.9, r);
    }
    function hachiAt(G, p, sc, r) { hachi(G, function (u, v, z) { return [p[0] + u, p[1] + v, p[2] + z]; }, 0, 0, 0, sc, r); }
    // 日よけ(ななめの布)
    function hiyoke(G, f, s0, s1, zw, S, r) {
      var zo = zw - 0.42, to = 0.85, n = S.shima ? 5 : 1, i, up = [f.n[0] * 0.4, f.n[1] * 0.4, 1];
      for (i = 0; i < n; i++) {
        var a = s0 + (s1 - s0) * i / n, b = s0 + (s1 - s0) * (i + 1) / n, c = S.awn[i % 2];
        G.plain.quadN(f(a, zw, 0.02), f(a, zo, to), f(b, zo, to), f(b, zw, 0.02), up, c, mul(c, 0.92), mul(c, 0.92), c);
        G.plain.quadN(f(a, zw, 0.02), f(a, zo, to), f(b, zo, to), f(b, zw, 0.02), [-up[0], -up[1], -1], mul(c, 0.55), mul(c, 0.6), mul(c, 0.6), mul(c, 0.55));
        mae(G.plain, f, a, b, zo - 0.16, zo, to, mul(c, 0.82), mul(c, 0.9));
      }
    }
    // ---------- ブーゲンビリア(こい桃色〜赤むらさきの花と 緑の葉が まじった しげみ) ----------
    //   3つの形: kabe  家の角を のぼって、1階の窓の上で 横へ ひろがる(窓は かくさない)
    //            genkan 玄関の わきを のぼって、玄関の上に かぶさる
    //            tare   屋上の手すり壁から たれさがる
    // 玄関の場所(面・左右のはし)。近く用と 中くらいで 同じ
    function genkanDoko(P, h, S) {
      var f = men(P, 0, 0, h.w, h.d, h.door), Wq = wari(f.L), c = Math.floor(S.doorR * Wq.n), sc = f.L / 2 + (c - (Wq.n - 1) / 2) * Wq.p, hw = MADO.W * Wq.s / 2;
      return { f: f, c: c, sa: sc - hw, sb: sc + hw };
    }
    // しげみの設計(種から)。fine = 近く用の 小さな かたまり・coarse = 中くらい用の 大きな かたまり・stem = 幹 [横の場所, 下, 上]
    function hanaPlan(P, h, S) {
      var r = K.rnd(h.seed + 31), f, Lq, fine = [], coarse = [], z = h.z, kind = S.hanaK, i, n;
      function cl(v) { return Math.max(0.25, Math.min(Lq - 0.25, v)); }
      if (kind === 'genkan') {
        var D = genkanDoko(P, h, S); f = D.f; Lq = f.L;
        var xs = cl(S.fx < 0 ? D.sa - 0.34 : D.sb + 0.34), xo = cl(S.fx < 0 ? D.sb + 0.34 : D.sa - 0.34), zt = z + MADO.ZB + 0.32, span = Math.abs(xo - xs);
        n = 4;
        for (i = 0; i < n; i++) fine.push({ s: xs + (r() - 0.5) * 0.12, z: z + 0.45 + (zt - z - 0.6) * i / (n - 1), t: 0.04, hs: 0.2, hz: 0.36, ht: 0.09, n: 4, sz: 0.24, leaf: 0.55 });
        n = Math.max(3, Math.round(span / 0.4));
        for (i = 0; i <= n; i++) fine.push({ s: xs + (xo - xs) * i / n, z: zt + 0.14 * Math.sin(Math.PI * i / n) + (r() - 0.5) * 0.1, t: 0.05, hs: 0.3, hz: 0.3, ht: 0.15, n: 5, sz: 0.3, leaf: 0.2 });
        fine.push({ s: xo, z: zt - 0.45, t: 0.04, hs: 0.18, hz: 0.3, ht: 0.08, n: 4, sz: 0.24, leaf: 0.15 }, { s: xo + (r() - 0.5) * 0.1, z: zt - 0.95, t: 0.04, hs: 0.14, hz: 0.26, ht: 0.07, n: 3, sz: 0.22, leaf: 0.1, eda: true });
        coarse.push({ s: (xs + xo) / 2, z: zt + 0.05, hs: span / 2 + 0.3, hz: 0.36, n: 6 }, { s: xs, z: (z + zt) / 2, hs: 0.24, hz: (zt - z) / 2, n: 4, leaf: true });
        return { f: f, fine: fine, coarse: coarse, stem: [xs, z, zt] };
      }
      f = men(P, 0, 0, h.w, h.d, 0); Lq = f.L;
      var sx = S.fx < 0 ? 1 : -1, s0 = S.fx < 0 ? 0.3 : Lq - 0.3, hiro = Math.min(Lq - 0.7, 1.7 + r() * 2.3);
      if (kind === 'tare') {
        var zp = h.set ? z + FH * (h.fl - 1) + 0.75 : z + h.hh + (h.roof === 'vault' ? 0.3 : 0.75), dl0 = 1.3 + r() * 0.9;
        n = Math.max(3, Math.round(hiro / 0.5));
        for (i = 0; i < n; i++) {
          var ss = s0 + sx * hiro * i / (n - 1), dl = i === 0 ? dl0 : 0.25 + r() * r() * 1.1, zz;
          fine.push({ s: ss, z: zp + 0.08, t: -0.2, hs: 0.3, hz: 0.2, ht: 0.2, n: 3, sz: 0.3, leaf: 0.45 });
          for (zz = 0.38; zz < dl; zz += 0.42) fine.push({ s: ss + (r() - 0.5) * 0.15, z: zp - zz, t: 0.06, hs: 0.24, hz: 0.27, ht: 0.09, n: 3, sz: 0.28, leaf: 0.15, eda: zz + 0.42 >= dl });
        }
        coarse.push({ s: s0 + sx * hiro / 2, z: zp - 0.2, hs: hiro / 2 + 0.2, hz: 0.45, n: 6 }, { s: s0, z: zp - dl0 / 2, hs: 0.3, hz: dl0 / 2 + 0.1, n: 4 });
        return { f: f, fine: fine, coarse: coarse, stem: null };
      }
      var zg = z - Math.min(2.5, h.z - h.zlo), top = z + FH + 0.15;
      n = Math.max(2, Math.round((top - zg) / 0.8));
      for (i = 0; i < n; i++) fine.push({ s: s0 + sx * r() * 0.08, z: zg + 0.5 + (top - zg - 0.8) * i / n + r() * 0.15, t: 0.03, hs: 0.2, hz: 0.38, ht: 0.09, n: 3, sz: 0.22, leaf: 0.8 });
      n = Math.max(3, Math.round(hiro / 0.6));
      for (i = 0; i < n; i++) { var k = i / (n - 1), w = 1 - k * 0.4; fine.push({ s: s0 + sx * k * hiro, z: top + (r() - 0.5) * 0.22, t: 0.04, hs: 0.42, hz: 0.42 * w, ht: 0.17, n: 6, sz: 0.33, leaf: 0.22 }); }
      n = 2 + Math.floor(r() * 2);
      for (i = 0; i < n; i++) fine.push({ s: s0 + sx * r() * hiro, z: top - 0.55 - r() * 0.3, t: 0.05, hs: 0.15, hz: 0.28, ht: 0.07, n: 3, sz: 0.22, leaf: 0.1, eda: true });
      coarse.push({ s: s0 + sx * hiro / 2, z: top, hs: hiro / 2 + 0.25, hz: 0.5, n: 6 }, { s: s0, z: (zg + top) / 2, hs: 0.2, hz: (top - zg) / 2, n: 4, leaf: true });
      return { f: f, fine: fine, coarse: coarse, stem: [s0, zg, top] };
    }
    // 近く用: 札の しげみ
    function hana0(G, P, h, S) {
      var pl = hanaPlan(P, h, S), f = pl.f, r = K.rnd(h.seed + 43), i;
      if (pl.stem) mae(G.plain, f, pl.stem[0] - 0.035, pl.stem[0] + 0.035, pl.stem[1], pl.stem[2], 0.03, mul(BARK, 0.7), BARK);
      function iroOf(q) {
        return function (rr) {
          if (rr() < q.leaf) return [2, mul(mix(LEAF, LEAF2, rr()), 0.95 + rr() * 0.3)];
          return [(q.eda || rr() < 0.22) ? 1 : 0, mul(mix(S.hana, S.hana2, rr()), 0.88 + rr() * 0.3)];
        };
      }
      for (i = 0; i < pl.fine.length; i++) { var q = pl.fine[i]; shigemi(G, f(Math.max(0.2, Math.min(f.L - 0.2, q.s)), q.z, q.t + q.ht), mul(f.d, q.hs), mul(f.n, q.ht), [0, 0, q.hz], q.n, q.sz, f.n, iroOf(q), r); }
    }
    // 中くらい用: 同じ場所に、小さな三角形を ちらす(花の色と 葉の色を まぜて。大きな ひし形の かたまりに 見えないように)
    function hana1(G, P, h, S) {
      var pl = hanaPlan(P, h, S), f = pl.f, r = K.rnd(h.seed + 47), i, k, ch = mix(S.hana, S.hana2, 0.5), cf = mix(LEAF, LEAF2, 0.4);
      for (i = 0; i < pl.coarse.length; i++) {
        var q = pl.coarse[i], n = i === 0 ? Math.max(5, Math.min(9, Math.round(q.hs * 4))) : 3, sz = Math.max(0.3, Math.min(0.48, q.hz * 0.9));
        for (k = 0; k < n; k++) {
          // 三角形は 上の辺を 壁がわ・下の点を 外がわに かたむける(面が 少し上を向く → 近く用の札と 明るさが 近くなる)
          var a = r() * TAU, d = Math.sqrt(r()) * 0.9, cs = q.s + Math.cos(a) * d * q.hs, cz = q.z + Math.sin(a) * d * q.hz, t = 0.1 + r() * 0.1;
          var leaf = r() < (q.leaf ? 0.75 : 0.28), c = mul(leaf ? cf : ch, 0.9 + r() * 0.3), rr = sz * (0.8 + r() * 0.5), e = (r() - 0.5) * rr;
          G.plain.triN(f(cs - rr * 1.1, cz + rr * (0.35 + r() * 0.3), t), f(cs + rr * 1.1, cz + rr * (0.35 + r() * 0.3), t), f(cs + e, cz - rr * 0.9, t + rr * 1.1), [f.n[0], f.n[1], 1], c, mul(c, 1.12), mul(c, 0.66));
        }
      }
    }

    // 家ごとの決まり(種から)。細かさが変わっても 同じ家に見えるよう、ここで決める
    function shiyou(h) {
      var r = K.rnd(h.seed), S = {};
      S.towerOx = (r() - 0.5) * h.w * 0.4;
      S.doorC = DOORC[Math.floor(r() * DOORC.length)]; S.akari = r() < 0.5; S.doorR = r();
      S.balc = r() < 0.32 ? (r() < 0.62 ? 'iron' : 'kabe') : ''; S.balcF = r(); S.balcC = r(); S.balcW = r() < 0.3;
      S.hiyoke = r() < 0.17; S.awn = AWN[Math.floor(r() * AWN.length)]; S.shima = r() < 0.4; S.hiyokeC = r();
      var y = r(); S.yuka = y < 0.24 ? TERRA : (y < 0.8 ? CREAM : hex('#d6d0c4'));
      S.entotsu = r() < 0.35; S.sentaku = r() < 0.11; S.hachi = Math.floor(r() * 3); S.kasa = r() < 0.45;
      S.fx = r() < 0.5 ? -1 : 1; S.hana = FLW[Math.floor(r() * FLW.length)]; S.hana2 = FLW[Math.floor(r() * FLW.length)];
      S.tint2 = mix(PAL[h.k], PAL[(h.k + 3) % PAL.length], 0.35);
      // 窓のない面(横と うしろの 一部)。正面と 玄関のある面は かならず 窓あり
      S.blank = [false, r() < 0.45, r() < 0.25, r() < 0.45];
      if (h.door > 0) S.blank[h.door] = false;
      // 夜に ともる窓の ならび(窓の模様の こまを ずらす量。近く用も 同じ ならびで ともす)
      S.ou = Math.floor(r() * 4); S.ov = Math.floor(r() * 2);
      // 花: 効く所だけに(花のある家の 6わり)
      var hk = r(), hr = r();
      S.hanaK = !(h.flower && hr < 0.62) ? '' : (hk < 0.34 && h.door >= 0 ? 'genkan' : (hk < 0.64 && h.roof !== 'vault' ? 'tare' : 'kabe'));
      // 正面の下が 前の家に かくれている家は、壁をのぼる花が 見えない → 屋上から たれる花に
      if (S.hanaK === 'kabe' && !h.open[0]) S.hanaK = h.roof !== 'vault' ? 'tare' : '';
      // よろい戸の色(家ごとに 1つ。最後に 決める = ほかの決まりの 乱数の ならびを 変えない)
      var sr = r(); S.sv = sr < SHUT_W[0] ? 0 : (sr < SHUT_W[0] + SHUT_W[1] ? 1 : 2); S.shutC = C_SHUT[S.sv];
      return S;
    }
    L.houses.forEach(function (h) { h.S = shiyou(h); });

    // 確かめ用: 近く用の三角形が 何に使われているか(INFO.naiyaku)。ふだんは 数えない
    var NAI = /[?&]med_naiyaku=1/.test(location.search || '') ? (INFO.naiyaku = {}) : null;
    function kazu(G) { var n = 0; for (var k in G) n += G[k].p.length; return n / 9; }
    function kazoe(G, name, fn) { if (!NAI) { fn(); return; } var n0 = kazu(G); fn(); NAI[name] = (NAI[name] || 0) + kazu(G) - n0; }
    function tsutsumu(name, fn) { return function () { var G = arguments[0], n0 = kazu(G), r = fn.apply(null, arguments); NAI[name] = (NAI[name] || 0) + kazu(G) - n0; return r; }; }
    if (NAI) { okujou = tsutsumu('okujou', okujou); kasa = tsutsumu('kasa', kasa); entotsu = tsutsumu('entotsu', entotsu); sentaku = tsutsumu('sentaku', sentaku); tsurudana = tsutsumu('tsurudana', tsurudana); touya = tsutsumu('touya', touya); hachi = tsutsumu('hachi', hachi); ie0 = tsutsumu('ie0_zenbu', ie0); }

    // ---------- 家(近く用 d=0) ----------
    // 1つの かたまり(箱)の 4面を作る。B = { cu, cv, bw, bd, z0, nf, tint, open, blank, door, balc, hiyoke, terasu, obi }
    function katamari(G, P, h, S, r, B) {
      var zt = B.z0 + B.nf * FH, uo = 0, fl0 = Math.round((B.z0 - h.z) / FH);
      for (var i = 0; i < 4; i++) {
        var f = men(P, B.cu, B.cv, B.bw, B.bd, i), Lq = f.L, front = i === 0;
        if (!madoAri(B, i)) {
          kabeMasu(G, f, Lq, B.z0, zt, B.tint, null, null, uo, (!B.open[i] && !front) ? 0.72 : 1);
        } else {
          var Wq = wari(Lq), n = Wq.n, ww = MADO.W * Wq.s, cols = [], ops = [], c, fl, dc = (B.door === i) ? Math.floor(S.doorR * n) : -1;
          for (c = 0; c < n; c++) { var scn = Lq / 2 + (c - (n - 1) / 2) * Wq.p; cols.push([scn - ww / 2, scn + ww / 2]); }
          var bf = -1, bc = -1;
          if (front && B.balc && B.nf >= 2) { bf = 1 + Math.floor(S.balcF * (B.nf - 1)); bc = Math.floor(S.balcC * n); }
          for (fl = 0; fl < B.nf; fl++) for (c = 0; c < n; c++) {
            var zf = B.z0 + fl * FH, q = { c: c, fl: fl, sa: cols[c][0], sb: cols[c][1], zb: zf + MADO.ZB };
            if (fl === 0 && c === dc) { q.kind = 'genkan'; q.za = zf; }
            else if (fl === bf && (c === bc || S.balcW)) { q.kind = 'tobira'; q.za = zf + 0.06; }
            else if (B.terasu && front && c === 0) { q.kind = 'tobira'; q.za = zf; }
            else { q.kind = 'mado'; q.za = zf + MADO.ZA; }
            if (kakure(h, f, q.sa, q.sb, q.za, q.zb)) continue;
            ops.push(q);
          }
          var Kw;
          kazoe(G, 'kabe', function () { Kw = kabeMasu(G, f, Lq, B.z0, zt, B.tint, cols, ops, uo, 1); });
          if (Kw) {
            // 窓の模様の位置(中くらい用の kabe1 と 同じ式)
            //   横に 32×(よろい戸の色の番号)を 足す(madoU)
            var ua0 = madoU(S.ou + i + n / 2 - Lq / (2 * Wq.p), S.sv), va0 = S.ov + fl0;
            Kw.um = function (s, z) { return [ua0 + s / Wq.p, va0 + (z - B.z0) / FH]; };
          }
          for (c = 0; c < ops.length; c++) {
            var o = ops[c];
            if (o.kind === 'genkan') kazoe(G, 'genkan', function () { genkan(G, f, o, Kw, B.tint, S, r); });
            else kazoe(G, 'mado', function () { mado(G, f, o, Kw, B.tint, S, r, front || B.door === i); });
          }
          if (bf >= 0) {
            var zb2 = B.z0 + bf * FH;
            kazoe(G, 'barukoni', function () {
              if (S.balcW && n >= 2) barukoni(G, f, Math.max(0.15, cols[0][0] - 0.45), Math.min(Lq - 0.15, cols[n - 1][1] + 0.45), zb2, B.tint, S, r);
              else barukoni(G, f, Math.max(0.1, cols[bc][0] - 0.45), Math.min(Lq - 0.1, cols[bc][1] + 0.45), zb2, B.tint, S, r);
            });
          }
          if (front && B.hiyoke) { var hc = Math.floor(S.hiyokeC * n), hf = B.terasu ? 0 : Math.min(B.nf - 1, bf === 0 ? 1 : 0); if (!(hf === bf)) hiyoke(G, f, Math.max(0.05, cols[hc][0] - 0.3), Math.min(Lq - 0.05, cols[hc][1] + 0.3), B.z0 + hf * FH + 2.75, S, r); }
        }
        // 1階と2階のさかいの帯・軒の飾り(となりの家に ふさがれた面には つけない)
        if (B.open[i] || front) kazoe(G, 'obi_noki', function () {
          if (B.obi && B.nf >= 2) hako(G.plain, f, -0.06, Lq + 0.06, B.z0 + FH - 0.1, B.z0 + FH + 0.08, 0, 0.06, mul(B.tint, 0.86), 'F', 1, 0.66);
          hako(G.plain, f, -0.14, Lq + 0.14, zt - 0.26, zt - 0.06, 0, 0.14, mix(B.tint, WHITE, 0.5), 'FTB', 1, 0.6);
        });
        uo += Lq;
      }
    }
    // 屋上の 厚みのある手すり壁と 床(ふちは 少し暗く)。床は しっくいの模様つき(壁の材料)。
    //   手すり壁の 上の面は かどを ななめに つなぐ(外の面・内の面と 点を 分けあえる = 軽い)
    function okujou(G, P, cu, cv, bw, bd, zt, ph, tint, yuka, noBack) {
      var rim = mix(tint, WHITE, 0.55), th = 0.2, i;
      for (i = 0; i < 4; i++) {
        if (noBack && i === 2) continue;
        var f = men(P, cu, cv, bw, bd, i), Lq = f.L;
        mae(G.plain, f, -0.03, Lq + 0.03, zt - 0.06, zt + ph, 0.03, rim, mul(rim, 1.04));
        var ci = rim, cj = mul(rim, 0.56), co = mul(rim, 1.04);
        G.plain.quad(f(th, zt + ph, -th), f(-0.03, zt + ph, 0.03), f(Lq + 0.03, zt + ph, 0.03), f(Lq - th, zt + ph, -th), ci, co, co, ci);
        G.plain.quad(f(th, zt, -th), f(th, zt + ph, -th), f(Lq - th, zt + ph, -th), f(Lq - th, zt, -th), cj, ci, ci, cj);
      }
      var u0 = cu - bw / 2 + th, u1 = cu + bw / 2 - th, v0 = cv - bd / 2 + th, v1 = cv + bd / 2 - th, e = Math.min(0.6, (u1 - u0) / 3, (v1 - v0) / 3);
      var ce = [yuka[0] * 0.64 / STK[0], yuka[1] * 0.64 / STK[1], yuka[2] * 0.64 / STK[2]], cc = [yuka[0] / STK[0], yuka[1] / STK[1], yuka[2] / STK[2]];
      var o = [[u0, v0], [u1, v0], [u1, v1], [u0, v1]], n = [[u0 + e, v0 + e], [u1 - e, v0 + e], [u1 - e, v1 - e], [u0 + e, v1 - e]];
      function uq(p) { return [p[0] / 3, p[1] / 3]; }
      for (i = 0; i < 4; i++) { var j = (i + 1) % 4; G.wall.quad(P(o[i][0], o[i][1], zt), P(o[j][0], o[j][1], zt), P(n[j][0], n[j][1], zt), P(n[i][0], n[i][1], zt), ce, ce, cc, cc, uq(o[i]), uq(o[j]), uq(n[j]), uq(n[i])); }
      G.wall.quad(P(n[0][0], n[0][1], zt), P(n[1][0], n[1][1], zt), P(n[2][0], n[2][1], zt), P(n[3][0], n[3][1], zt), cc, cc, cc, cc, uq(n[0]), uq(n[1]), uq(n[2]), uq(n[3]));
    }
    // かまぼこ屋根
    function kamaboko(m, P, z0, w, d, col, n, kb) {
      var rh = d / 2, i;
      for (i = 0; i < n; i++) {
        var a0 = Math.PI * i / n, a1 = Math.PI * (i + 1) / n, v0 = -Math.cos(a0) * rh, v1 = -Math.cos(a1) * rh, za = z0 + Math.sin(a0) * rh * 0.7, zb = z0 + Math.sin(a1) * rh * 0.7;
        var k0 = kb + (1 - kb) * Math.sin(a0), k1 = kb + (1 - kb) * Math.sin(a1);
        m.quad(P(-w / 2, v0, za), P(w / 2, v0, za), P(w / 2, v1, zb), P(-w / 2, v1, zb), mul(col, k0), mul(col, k0), mul(col, k1), mul(col, k1));
        m.triN(P(w / 2, 0, z0), P(w / 2, v0, za), P(w / 2, v1, zb), [P.c, P.s, 0], mul(col, 0.9)); m.triN(P(-w / 2, 0, z0), P(-w / 2, v0, za), P(-w / 2, v1, zb), [-P.c, -P.s, 0], mul(col, 0.84));
      }
    }
    function ie0(G, h) {
      var S = h.S, r = K.rnd(h.seed + 17), P = waku(h.x, h.y, h.rot), w = h.w, d = h.d, z = h.z, hh = h.hh, tint = PAL[h.k], i;
      // 段々の石垣(土台)。下へ行くほど 少し外へ ひろがる。地面ぎわは 暗く
      var Hs = z - (h.zlo - 1.2), bt = Math.min(0.4, 0.05 * Hs), uq = 0, zb = h.zlo - 1.2;
      for (i = 0; i < 4; i++) {
        var f = men(P, 0, 0, w + 0.3, d + 0.3, i), Lq = f.L;
        G.stone.quad(f(-bt, zb, bt), f(Lq + bt, zb, bt), f(Lq, z, 0), f(0, z, 0), [0.66, 0.66, 0.66], [0.66, 0.66, 0.66], [1, 1, 1], [1, 1, 1], [uq / 2.4, zb / 1.6], [(uq + Lq) / 2.4, zb / 1.6], [(uq + Lq) / 2.4, z / 1.6], [uq / 2.4, z / 1.6]);
        uq += Lq;
      }
      hakoP(G.plain, P, -w / 2 - 0.15, w / 2 + 0.15, -d / 2 - 0.15, d / 2 + 0.15, z - 0.1, z, mul(STONE, 0.86), 'T');
      if (h.set) {
        var nl = h.fl - 1, lo = z + FH * nl, off = d * 0.2, d2 = d * 0.58, w2 = w * 0.86;
        katamari(G, P, h, S, r, { cu: 0, cv: 0, bw: w, bd: d, z0: z, nf: nl, tint: tint, open: h.open, blank: S.blank, door: h.door, balc: !!S.balc && h.open[0], hiyoke: false, obi: true });
        okujou(G, P, 0, 0, w, d, lo, 0.75, tint, TERRA, true);
        katamari(G, P, h, S, r, { cu: 0, cv: off, bw: w2, bd: d2, z0: lo, nf: 1, tint: S.tint2, open: [true, h.open[1], h.open[2], h.open[3]], blank: S.blank, door: -1, balc: false, hiyoke: S.hiyoke || S.kasa === false, terasu: true, obi: false });
        okujou(G, P, 0, off, w2, d2, z + hh, 0.55, S.tint2, S.yuka, false);
        // テラス: パラソル か 植木鉢
        var tv = -d / 2 + (d * 0.41) / 2 + 0.1;
        if (S.kasa) kasa(G, P, (r() - 0.5) * w * 0.3, tv, lo, S, r);
        for (i = 0; i < 1 + S.hachi % 2; i++) hachi(G, P, (r() - 0.5) * (w - 1.2), -d / 2 + 0.45 + r() * 0.3, lo, 0.9 + r() * 0.5, r);
        if (S.entotsu) entotsu(G, P, (r() - 0.5) * w2 * 0.5, off + (r() - 0.5) * d2 * 0.4, z + hh, tint);
      } else {
        var vault = h.roof === 'vault';
        katamari(G, P, h, S, r, { cu: 0, cv: 0, bw: w, bd: d, z0: z, nf: h.fl, tint: tint, open: h.open, blank: S.blank, door: h.door, balc: !!S.balc && h.open[0], hiyoke: S.hiyoke && h.open[0], obi: true });
        okujou(G, P, 0, 0, w, d, z + hh, vault ? 0.3 : 0.75, tint, S.yuka, false);
        var zr = z + hh;
        if (vault) kamaboko(G.plain, P, zr + 0.02, w * 0.92, d * 0.9, WHITE, 7, 0.7);
        else if (h.roof === 'pergola') tsurudana(G, P, w, d, zr, S, r);
        else if (h.roof === 'dome') { hakoP(G.plain, P, -w * 0.3, w * 0.3, -d * 0.3, d * 0.3, zr, zr + 0.75, WHITE, 'FKLRT'); }
        else if (h.roof === 'tower') touya(G, P, S.towerOx, zr, tint, S, r);
        if (!vault) {
          var ex = h.roof === 'flat' ? 1 : 0.5;
          if (S.entotsu) entotsu(G, P, (S.fx * 0.3) * w, d * 0.3, zr, tint);
          if (S.sentaku && h.roof === 'flat') sentaku(G, P, w, d, zr, r);
          for (i = 0; i < Math.min(1, S.hachi) * ex; i++) { var eu = (r() < 0.5 ? -1 : 1) * (w / 2 - 0.5), ev = (r() - 0.5) * (d - 1.2); hachi(G, P, r() < 0.5 ? eu : (r() - 0.5) * (w - 1.2), r() < 0.5 ? ev : -d / 2 + 0.5, zr, 0.9 + r() * 0.6, r); }
        }
      }
      // ブーゲンビリア
      if (S.hanaK) kazoe(G, 'hana', function () { hana0(G, P, h, S); });
      // 壁ぎわの植木鉢(玄関のよこ)
      if (h.door >= 0 && r() < 0.45) { var fd = men(P, 0, 0, w, d, h.door), pp = fd(fd.L * (0.2 + r() * 0.6), z, 0.35); hachiAt(G, [pp[0], pp[1], Math.max(z - 0.6, hM(pp[0], pp[1]))], 1.1 + r() * 0.5, r); }
    }
    function entotsu(G, P, u, v, z, tint) { hakoP(G.plain, P, u - 0.25, u + 0.25, v - 0.25, v + 0.25, z, z + 1.1, mix(tint, WHITE, 0.3), 'FKLR'); hakoP(G.plain, P, u - 0.34, u + 0.34, v - 0.34, v + 0.34, z + 1.1, z + 1.22, TERRA, 'FKLRTB'); }
    function kasa(G, P, u, v, z, S, r) {
      var n = 8, ap = P(u, v, z + 2.35), i, c0 = S.awn[0], c1 = S.awn[1], R1 = 1.25;
      for (i = 0; i < n; i++) {
        var a = i * TAU / n, b = (i + 1) * TAU / n, pa = P(u + Math.cos(a) * R1, v + Math.sin(a) * R1, z + 2.0), pb = P(u + Math.cos(b) * R1, v + Math.sin(b) * R1, z + 2.0), c = i % 2 ? c0 : c1;
        G.plain.triN(pa, pb, ap, [0, 0, 1], mul(c, 0.9), mul(c, 0.9), c); G.plain.triN(pa, pb, ap, [0, 0, -1], mul(c, 0.5), mul(c, 0.5), mul(c, 0.6));
      }
      hakoP(G.plain, P, u - 0.03, u + 0.03, v - 0.03, v + 0.03, z, z + 2.3, hex('#d9d2c4'), 'FKLR');
      hakoP(G.plain, P, u - 0.45, u + 0.45, v - 0.45, v + 0.45, z + 0.68, z + 0.74, WHITE, 'FKLRT');
    }
    function sentaku(G, P, w, d, z, r) {
      var u0 = -w / 2 + 0.6, u1 = w / 2 - 0.6, v = (r() - 0.5) * d * 0.4, i, n = 3 + Math.floor(r() * 2), fq = function (s, zz, t) { return P(s, v - t, zz); };
      hakoP(G.plain, P, u0 - 0.04, u0 + 0.04, v - 0.04, v + 0.04, z, z + 2.0, IRON, 'FKLR'); hakoP(G.plain, P, u1 - 0.04, u1 + 0.04, v - 0.04, v + 0.04, z, z + 2.0, IRON, 'FKLR');
      hako(G.plain, fq, u0, u1, z + 1.93, z + 1.95, 0, 0, IRON, 'FK', 1.1);
      for (i = 0; i < n; i++) { var cu = u0 + (u1 - u0) * (i + 0.5) / n, cw = 0.25 + r() * 0.2, ch = 0.5 + r() * 0.5, c = CLOTH[Math.floor(r() * CLOTH.length)]; hako(G.plain, fq, cu - cw, cu + cw, z + 1.93 - ch, z + 1.93, 0, 0, c, 'FK'); }
    }
    function tsurudana(G, P, w, d, z, S, r) {      // つる棚(柱4本・はり・たるき・葉の屋根・ふちから たれる花)
      var px = w * 0.24, py = d * 0.2, i, top = z + 2.3, O = P(0, 0, 0), eu = sub(P(1, 0, 0), O), ev = sub(P(0, 1, 0), O);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { hakoP(G.plain, P, q[0] * px - 0.07, q[0] * px + 0.07, q[1] * py - 0.07, q[1] * py + 0.07, z, top, WOOD, 'FKLR'); });
      [-1, 1].forEach(function (sd) { hakoP(G.plain, P, -px - 0.3, px + 0.3, sd * py - 0.06, sd * py + 0.06, top, top + 0.14, WOOD, 'FKT'); });
      for (i = 0; i < 4; i++) { var su = -px - 0.2 + (2 * px + 0.4) * i / 3; hakoP(G.plain, P, su - 0.05, su + 0.05, -py - 0.35, py + 0.35, top + 0.14, top + 0.24, WOOD, 'LRT'); }
      function iro(leaf, eda) {
        return function (rr) {
          if (rr() < leaf) return [2, mul(mix(LEAF, LEAF3, rr()), 0.9 + rr() * 0.3)];
          return [eda ? 1 : 0, mul(mix(S.hana, S.hana2, rr()), 0.9 + rr() * 0.3)];
        };
      }
      shigemi(G, P(0, 0, top + 0.32), mul(eu, px + 0.35), mul(ev, py + 0.4), [0, 0, 0.12], 12, 0.5, [0, 0, 1], iro(0.72, false), r);
      for (i = 0; i < 3; i++) {
        var a = r() * TAU, ca = Math.cos(a), sa = Math.sin(a);
        shigemi(G, P(ca * (px + 0.3), sa * (py + 0.35), top - 0.12), mul(eu, 0.25), mul(ev, 0.25), [0, 0, 0.34], 4, 0.26, [ca * eu[0] + sa * ev[0], ca * eu[1] + sa * ev[1], 0], iro(0.15, r() < 0.5), r);
      }
    }
    function touya(G, P, ox, z, tint, S, r) {      // 屋上の小さな塔屋(階段室)
      hakoB(G.wall, null, P, ox, 0, 2.4, 2.4, z, z + 2.6, tint, { top: false, colB: mul(tint, 0.8) });
      hakoP(G.plain, P, ox - 1.32, ox + 1.32, -1.32, 1.32, z + 2.6, z + 2.74, mix(tint, WHITE, 0.5), 'FKLRTB');
      var f = men(P, ox, 0, 2.4, 2.4, 0);
      mae(G.plain, f, 0.75, 1.65, z + 0.02, z + 2.05, 0.012, mul(S.doorC, 0.6), mul(S.doorC, 0.85));
      var f2 = men(P, ox, 0, 2.4, 2.4, 1); mae(G.plain, f2, 0.9, 1.5, z + 1.3, z + 1.95, 0.012, GL0, GL1);
    }

    // ---------- 家(中くらい d=1): 箱+窓の模様 ----------
    //   窓の模様(1こま = 窓1つ)を、近く用の窓と 同じ場所・同じ大きさに はる(wari の決まり)。壁の色・影の濃淡も 近く用と そろえる
    //   → 近く用と 中くらいの さかい目が 目立たない
    function kabe1(m, P, h, S, B) {
      var zt = B.z0 + B.nf * FH, v0 = S.ov + Math.round((B.z0 - h.z) / FH), v1 = v0 + B.nf, i;
      for (i = 0; i < 4; i++) {
        var f = men(P, B.cu, B.cv, B.bw, B.bd, i), Lq = f.L, ko = (!B.open[i] && i !== 0) ? 0.72 : 1, cb = mul(B.tint, K1B * ko), ct = mul(B.tint, K1T * ko);
        if (madoAri(B, i)) {
          var Wq = wari(Lq), ua = madoU(S.ou + i + Wq.n / 2 - Lq / (2 * Wq.p), S.sv), ub = ua + Lq / Wq.p;
          m.quad(f(0, B.z0, 0), f(Lq, B.z0, 0), f(Lq, zt, 0), f(0, zt, 0), cb, cb, ct, ct, [ua, v0], [ub, v0], [ub, v1], [ua, v1]);
        } else m.quad(f(0, B.z0, 0), f(Lq, B.z0, 0), f(Lq, zt, 0), f(0, zt, 0), cb, cb, ct, ct, UVB, UVB, UVB, UVB);
      }
    }
    function ie1(G, h) {
      var S = h.S, P = waku(h.x, h.y, h.rot), w = h.w, d = h.d, z = h.z, hh = h.hh, tint = PAL[h.k], rimC = mix(tint, WHITE, 0.55);
      function futa(cu, cv, bw, bd, zz, col) { G.plain.quad(P(cu - bw / 2, cv - bd / 2, zz), P(cu + bw / 2, cv - bd / 2, zz), P(cu + bw / 2, cv + bd / 2, zz), P(cu - bw / 2, cv + bd / 2, zz), col, col, col, col); }
      hakoB(G.stone, null, P, 0, 0, w + 0.3, d + 0.3, h.zlo - 1.2, z, [1, 1, 1], { top: false, us: 2.4, vs: 1.6, vb: 0, colB: [0.7, 0.7, 0.7] });
      if (h.set) {
        var nl = h.fl - 1, lo = z + FH * nl, off = d * 0.2, d2 = d * 0.58, w2 = w * 0.86, t2 = S.tint2;
        kabe1(G.wall1, P, h, S, { cu: 0, cv: 0, bw: w, bd: d, z0: z, nf: nl, tint: tint, open: h.open, blank: S.blank });
        futa(0, 0, w, d, lo, TERRA);
        hakoB(G.plain, null, P, 0, 0, w + 0.12, d + 0.12, lo, lo + 0.6, rimC, { top: false });
        kabe1(G.wall1, P, h, S, { cu: 0, cv: off, bw: w2, bd: d2, z0: lo, nf: 1, tint: t2, open: [true, h.open[1], h.open[2], h.open[3]], blank: S.blank });
        futa(0, off, w2, d2, z + hh, S.yuka);
        hakoB(G.plain, null, P, 0, off, w2 + 0.1, d2 + 0.1, z + hh, z + hh + 0.55, mix(t2, WHITE, 0.55), { top: false });
      } else {
        kabe1(G.wall1, P, h, S, { cu: 0, cv: 0, bw: w, bd: d, z0: z, nf: h.fl, tint: tint, open: h.open, blank: S.blank });
        futa(0, 0, w, d, z + hh, S.yuka);
        hakoB(G.plain, null, P, 0, 0, w + 0.12, d + 0.12, z + hh, z + hh + (h.roof === 'vault' ? 0.3 : 0.75), rimC, { top: false });
        if (h.roof === 'vault') kamaboko(G.plain, P, z + hh + 0.02, w * 0.92, d * 0.9, WHITE, 5, 0.7);
        else if (h.roof === 'pergola') {
          var px = w * 0.24, py = d * 0.2;
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { hakoP(G.plain, P, q[0] * px - 0.1, q[0] * px + 0.1, q[1] * py - 0.1, q[1] * py + 0.1, z + hh, z + hh + 2.3, WOOD, 'FKLR'); });
          hakoP(G.plain, P, -px - 0.3, px + 0.3, -py - 0.35, py + 0.35, z + hh + 2.3, z + hh + 2.55, mix(mix(LEAF, LEAF3, 0.5), S.hana, 0.12), 'FKLRTB');
        } else if (h.roof === 'dome') hakoP(G.plain, P, -w * 0.3, w * 0.3, -d * 0.3, d * 0.3, z + hh, z + hh + 0.75, WHITE, 'FKLRT');
        else if (h.roof === 'tower') { hakoB(G.plain, G.plain, P, S.towerOx, 0, 2.4, 2.4, z + hh, z + hh + 2.6, tint, { topCol: mix(tint, WHITE, 0.5), colB: mul(tint, 0.8) }); }
      }
      if (S.hanaK) hana1(G, P, h, S);
    }
    // ---------- 家(遠く用 d=2): 色だけの軽い箱 ----------
    //   壁は 窓の模様の 平均の色。上のほうは 手すり壁の明るさを まぜる(遠くから見た 色あいが 中くらいと そろうように)。
    //   1軒 1色(高さで 少し変えるだけ)なので 角の点を 分けあえる
    function ie2(G, h) {
      var S = h.S, P = waku(h.x, h.y, h.rot), w = h.w, d = h.d, z = h.z, hh = h.hh, tint = PAL[h.k];
      function kabe(t) { return [t[0] * WIN_AVG[0], t[1] * WIN_AVG[1], t[2] * WIN_AVG[2]]; }
      function ue(t) { return mix(kabe(t), mix(t, WHITE, 0.55), 0.22); }
      function yaneC(c, t) { return mix(c, mix(t, WHITE, 0.55), 0.35); }
      var tall = z - h.zlo > 1.2, zb = tall ? z : h.zlo - 0.6;
      if (tall) hakoB(G.plain, null, P, 0, 0, w + 0.3, d + 0.3, h.zlo - 1.2, z, STAVG, { top: false, colB: mul(STAVG, 0.78) });
      if (h.set) {
        var lo = z + FH * (h.fl - 1);
        hakoB(G.plain, null, P, 0, 0, w, d, zb, lo + 0.6, ue(tint), { colB: kabe(tint), topCol: yaneC(TERRA, tint) });
        hakoB(G.plain, null, P, 0, d * 0.2, w * 0.86, d * 0.58, lo + 0.6, z + hh + 0.5, ue(S.tint2), { colB: kabe(S.tint2), topCol: yaneC(S.yuka, S.tint2) });
      } else {
        hakoB(G.plain, null, P, 0, 0, w, d, zb, z + hh + 0.6, ue(tint), { colB: kabe(tint), topCol: h.roof === 'vault' ? WHITE : yaneC(S.yuka, tint) });
        if (h.roof === 'vault') kamaboko(G.plain, P, z + hh + 0.6, w * 0.92, d * 0.9, WHITE, 3, 0.78);
        else if (h.roof === 'tower') hakoB(G.plain, null, P, S.towerOx, 0, 2.4, 2.4, z + hh + 0.6, z + hh + 2.6, kabe(tint), {});
      }
    }

    // ---------- 教会 ----------
    //   近く用(d=0)の形を 中くらい(d=1)でも そのまま使う(1つだけの建物なので 軽い。窓・入口・鐘の窓・帯が 遠めでも 分かる)。
    //   遠く用(d=2)は 軽い箱に、窓・入口のアーチ・丸窓・鐘の窓・帯を 色の面で はる
    // アーチの形の 色の面(四角+上の丸み)。t = 壁から うかせる量
    function archMen(m, f, sc, hw, za, zb, t, col) {
      var zs = zb - hw, k = 0.7, c2 = mul(col, 0.8);
      mae(m, f, sc - hw, sc + hw, za, zs, t, col, c2);
      var C = f(sc, zs, t), ps = [f(sc + hw, zs, t), f(sc + hw * k, zs + hw * k, t), f(sc, zb, t), f(sc - hw * k, zs + hw * k, t), f(sc - hw, zs, t)], i;
      for (i = 0; i < 4; i++) m.triN(C, ps[i], ps[i + 1], f.n, c2, c2, c2);
    }
    function kyoukai(G, d) {
      var c = L.church, P = waku(c.QX, c.QY, c.CA), tz = c.tz, bz = c.bz, fz = c.fz, PB = waku(c.BT[0], c.BT[1], c.CA), i, k, f;
      var FC = hex('#f3e6c6'), RIM = hex('#e7d9b8'), TW = hex('#f7efdc'), DOOR = rin('#7a5a3c'), OBI = hex('#dcc898'), KANE = hex('#e2cfa6');
      if (d >= 1) {
        var m = G.plain, E = 0.3, GLc = hex('#1c2c46'), KURO = hex('#1a1c22'), RC = hex('#35557a');
        hakoB(m, m, P, 0, 0, 24, 13, tz - 3, tz + 13, WHITE, { colB: mul(WHITE, 0.84), top: false });
        hakoB(m, m, P, 0, 0, 24.8, 13.8, tz + 13, tz + 13.6, RIM, { topCol: RIM });
        yane(m, P, tz + 13.6, d);
        hakoB(m, m, P, -11.5, 0, 2.5, 13, tz - 3, tz + 18, FC, { colB: mul(FC, 0.84) });
        hakoB(m, m, P, 4, 0, 11, 11, tz + 14, tz + 18, WHITE, {});
        hakoB(m, m, PB, 0, 0, 5.5, 5.5, bz - 3, bz + 27, TW, { colB: mul(TW, 0.82) });
        // 身廊の 背の高い窓(左右の面に 4つずつ)
        for (i = 0; i < 4; i += 2) { f = men(P, 0, 0, 24, 13, i); for (k = 0; k < 4; k++) archMen(m, f, 3.5 + k * 5.2, 0.8, tz + 5.2, tz + 10.4, E, GLc); }
        // 正面: 入口のアーチ・丸窓・帯・三角の破風
        f = men(P, -11.5, 0, 2.5, 13, 3);
        archMen(m, f, 6.5, 1.5, fz + 0.1, fz + 5.0, E, mul(DOOR, 0.9));
        var C = f(6.5, tz + 11.3, E);
        for (k = 0; k < 8; k++) m.triN(C, f(6.5 + Math.cos(k * TAU / 8) * 1.45, tz + 11.3 + Math.sin(k * TAU / 8) * 1.45, E), f(6.5 + Math.cos((k + 1) * TAU / 8) * 1.45, tz + 11.3 + Math.sin((k + 1) * TAU / 8) * 1.45, E), f.n, RC, mul(RC, 0.6), mul(RC, 0.6));
        mae(m, f, 0, 13, tz + 8.3, tz + 8.8, E, OBI); mae(m, f, 0, 13, tz + 17.4, tz + 18, E, OBI);
        m.triN(f(0, tz + 18, 0), f(13, tz + 18, 0), f(6.5, tz + 20.8, 0), f.n, FC, FC, mix(FC, WHITE, 0.4)); m.triN(f(0, tz + 18, -2.5), f(13, tz + 18, -2.5), f(6.5, tz + 20.8, -2.5), [-f.n[0], -f.n[1], 0], mul(FC, 0.85));
        m.quadN(f(0, tz + 18, 0), f(6.5, tz + 20.8, 0), f(6.5, tz + 20.8, -2.5), f(0, tz + 18, -2.5), [0, 0, 1], RIM); m.quadN(f(13, tz + 18, 0), f(6.5, tz + 20.8, 0), f(6.5, tz + 20.8, -2.5), f(13, tz + 18, -2.5), [0, 0, 1], RIM);
        // 丸屋根の台の 小窓・鐘の塔(鐘の窓・帯)
        for (i = 0; i < 4; i++) {
          f = men(P, 4, 0, 11, 11, i); mae(m, f, 4.9, 6.1, tz + 15.2, tz + 17, E, GLc);
          f = men(PB, 0, 0, 5.5, 5.5, i);
          archMen(m, f, 2.75, 1.0, bz + 18.6, bz + 22.2, E, KURO);
          mae(m, f, -E, 5.5 + E, bz + 23, bz + 24, E, KANE, mul(KANE, 1.05)); mae(m, f, -E, 5.5 + E, bz + 16.6, bz + 17.1, E, KANE);
        }
        return;
      }
      // 近く用: 身廊(横に 背の高い アーチの窓)・正面(アーチの入口・丸窓・柱形・三角の破風)・丸屋根の台・鐘の塔(鐘の窓)
      var uo = 0, gA = mulC(C_GLT, WHITE), gB = mulC(C_GLB, WHITE);
      for (i = 0; i < 4; i++) {
        f = men(P, 0, 0, 24, 13, i);
        var cols = [], ops = [], n = (i % 2 === 0) ? 4 : 0;
        for (k = 0; k < n; k++) { var sc = 3.5 + k * 5.2; cols.push([sc - 0.7, sc + 0.7]); ops.push({ c: k, sa: sc - 0.7, sb: sc + 0.7, za: tz + 5.2, zb: tz + 10.4 }); }
        var Kq = kabeMasu(G, f, f.L, tz - 3, tz + 13, WHITE, cols, ops, uo, 1);
        for (k = 0; k < ops.length; k++) {
          var q = ops[k], sm = (q.sa + q.sb) / 2;
          archIta(G, f, Kq, q.sa, q.sb, q.zb, sm, q.zb - 0.03 - 0.7, 0.7, 0.7, 6);
          kubomi(G.plain, f, q.sa, q.sb, q.za, q.zb, Kq.zl, 0.45, WHITE, true);
          mae(G.glassOn, f, q.sa - 0.3, q.sb + 0.3, q.za - 0.3, q.zb + 0.3, -0.45, gA, gB);
          mae(G.plain, f, sm - 0.04, sm + 0.04, q.za, q.zb - 0.03, -0.43, mul(WHITE, 0.62));
        }
        hako(G.plain, f, -0.4, f.L + 0.4, tz + 13, tz + 13.6, 0, 0.4, RIM, 'FTB', 1, 0.7);
        uo += f.L;
      }
      yane(G.plain, P, tz + 13.6, 0);
      // 正面の高い壁
      uo = 0;
      for (i = 0; i < 4; i++) {
        f = men(P, -11.5, 0, 2.5, 13, i);
        if (i !== 3) { kabeMasu(G, f, f.L, tz - 3, tz + 18, FC, null, null, uo, 1); uo += f.L; continue; }
        var gq = { c: 0, sa: 5.0, sb: 8.0, za: fz + 0.1, zb: fz + 5.0, rv: 1.5, N: 12, dep: 0.5, kazari: true }, rq = { c: 0, sa: 5.0, sb: 8.0, za: tz + 9.8, zb: tz + 12.8 };
        var K2 = kabeMasu(G, f, 13, tz - 3, tz + 18, FC, [[5.0, 8.0]], [gq, rq], uo, 1);
        genkan(G, f, gq, K2, FC, { doorC: DOOR, akari: false }, K.rnd(4));
        // 丸窓(夜に ともる)と 石の ふち・十字の桟
        maruIta(G, f, K2, rq.sa, rq.sb, rq.za, rq.zb, 16);
        kubomi(G.plain, f, rq.sa, rq.sb, rq.za, rq.zb, K2.zl, 0.35, WHITE, true); mae(G.plain, f, rq.sa, rq.sb, rq.za, rq.zb, -0.35, mul(WHITE, 0.66), mul(WHITE, 0.5));
        var C2 = f(6.5, tz + 11.3, -0.33);
        for (k = 0; k < 12; k++) { var a0 = k * TAU / 12, a1 = (k + 1) * TAU / 12; G.glassOn.tri(C2, f(6.5 + Math.cos(a0) * 1.3, tz + 11.3 + Math.sin(a0) * 1.3, -0.33), f(6.5 + Math.cos(a1) * 1.3, tz + 11.3 + Math.sin(a1) * 1.3, -0.33), gB, gA, gA); }
        mae(G.plain, f, 6.5 - 0.05, 6.5 + 0.05, tz + 10.0, tz + 12.6, -0.31, mul(WHITE, 0.8)); mae(G.plain, f, 5.2, 7.8, tz + 11.25, tz + 11.35, -0.31, mul(WHITE, 0.8));
        [0.5, 4.1, 8.9, 12.5].forEach(function (ps) { hako(G.plain, f, ps - 0.4, ps + 0.4, fz, tz + 17.5, 0, 0.22, mix(FC, WHITE, 0.5), 'FLR', 1, 0.86); });
        hako(G.plain, f, -0.3, 13.3, tz + 8.3, tz + 8.8, 0, 0.35, OBI, 'FTB', 1, 0.7); hako(G.plain, f, -0.35, 13.35, tz + 17.5, tz + 18.1, 0, 0.4, OBI, 'FTBLR', 1, 0.7);
        G.plain.triN(f(0, tz + 18.1, 0), f(13, tz + 18.1, 0), f(6.5, tz + 20.8, 0), f.n, FC, FC, mix(FC, WHITE, 0.4)); G.plain.triN(f(0, tz + 18.1, -2.5), f(13, tz + 18.1, -2.5), f(6.5, tz + 20.8, -2.5), [-f.n[0], -f.n[1], 0], mul(FC, 0.85));
        G.plain.quadN(f(0, tz + 18.1, 0), f(6.5, tz + 20.8, 0), f(6.5, tz + 20.8, -2.5), f(0, tz + 18.1, -2.5), [0, 0, 1], RIM); G.plain.quadN(f(13, tz + 18.1, 0), f(6.5, tz + 20.8, 0), f(6.5, tz + 20.8, -2.5), f(13, tz + 18.1, -2.5), [0, 0, 1], RIM);
        uo += f.L;
      }
      hakoB(G.wall, G.plain, P, 4, 0, 11, 11, tz + 14, tz + 18, WHITE, { colB: mul(WHITE, 0.82), topCol: RIM });
      for (i = 0; i < 4; i++) { f = men(P, 4, 0, 11, 11, i); hako(G.plain, f, -0.3, 11.3, tz + 17.5, tz + 18.05, 0, 0.3, RIM, 'FTB', 1, 0.7); mae(G.plain, f, 4.9, 6.1, tz + 15.2, tz + 17, 0.02, GL0, GL1); }
      // 鐘の塔
      uo = 0;
      for (i = 0; i < 4; i++) {
        f = men(PB, 0, 0, 5.5, 5.5, i);
        var bq = { c: 0, sa: 1.75, sb: 3.75, za: bz + 18.6, zb: bz + 22.2 };
        var K3 = kabeMasu(G, f, 5.5, bz - 3, bz + 27, TW, [[1.75, 3.75]], [bq], uo, 1);
        archIta(G, f, K3, bq.sa, bq.sb, bq.zb, 2.75, bq.zb - 0.03 - 1.0, 1.0, 1.0, 6);
        kubomi(G.plain, f, bq.sa, bq.sb, bq.za, bq.zb, K3.zl, 0.7, TW, true); mae(G.plain, f, bq.sa, bq.sb, bq.za, bq.zb, -0.7, mul(GL0, 0.7), mul(GL0, 0.4));
        hako(G.plain, f, -0.45, 5.95, bz + 23, bz + 24, 0, 0.45, KANE, 'FTB', 1, 0.7); hako(G.plain, f, -0.3, 5.8, bz + 16.6, bz + 17.1, 0, 0.3, KANE, 'FTB', 1, 0.7); hako(G.plain, f, -0.3, 5.8, bz + 26.5, bz + 27, 0, 0.3, KANE, 'FTB', 1, 0.7);
        uo += 5.5;
      }
      hakoP(G.plain, PB, -2.75, 2.75, -2.75, 2.75, bz + 26.9, bz + 27, RIM, 'T');
    }
    function yane(m, P, z, d) {      // 身廊の 赤い瓦の ゆるい屋根
      var e = 0.5, hw = 6.5 + e, rz = z + 2.4, c = hex('#c0785a');
      m.quadN(P(-12.4, -hw, z), P(12.4, -hw, z), P(12.4, 0, rz), P(-12.4, 0, rz), [0, 0, 1], mul(c, 0.86), mul(c, 0.86), c, c);
      m.quadN(P(-12.4, hw, z), P(12.4, hw, z), P(12.4, 0, rz), P(-12.4, 0, rz), [0, 0, 1], mul(c, 0.8), mul(c, 0.8), mul(c, 0.94), mul(c, 0.94));
      if (d < 2) { m.triN(P(12.4, -hw, z), P(12.4, hw, z), P(12.4, 0, rz), [P.c, P.s, 0], WHITE); m.triN(P(-12.4, -hw, z), P(-12.4, hw, z), P(-12.4, 0, rz), [-P.c, -P.s, 0], WHITE); }
    }
    // ---------- 噴水 ----------
    function funsui(G, d) {
      var fz = L.fountain.fz, P = waku(L.CX, L.CY, 0.4), ST = hex('#efe6d4'), i;
      if (d >= 1) {
        hakoP(G.plain, P, -3.5, 3.5, -3.5, 3.5, fz - 0.5, fz + 0.7, ST, 'FKLRT');
        if (d === 1) { hakoP(G.plain, P, -0.6, 0.6, -0.6, 0.6, fz + 0.7, fz + 2.6, hex('#e6dcc6'), 'FKLR'); hakoP(G.plain, P, -1.5, 1.5, -1.5, 1.5, fz + 2.6, fz + 2.9, ST, 'FKLRTB'); }
        return;
      }
      function wa(r0, z0, r1, z1, c0, c1, n, hint) {
        for (var k = 0; k < n; k++) {
          var a = k * TAU / n, b = (k + 1) * TAU / n, am = (a + b) / 2, nv = hint === 'ue' ? [0, 0, 1] : (hint === 'shita' ? [0, 0, -1] : (hint === 'uchi' ? [-(Math.cos(am) * P.c - Math.sin(am) * P.s), -(Math.cos(am) * P.s + Math.sin(am) * P.c), 0.2] : [Math.cos(am) * P.c - Math.sin(am) * P.s, Math.cos(am) * P.s + Math.sin(am) * P.c, 0.2]));
          var sh = hint === 'soto' ? 0.82 + 0.18 * Math.cos(am - 0.8) : 1;
          G.plain.quadN(P(Math.cos(a) * r0, Math.sin(a) * r0, z0), P(Math.cos(b) * r0, Math.sin(b) * r0, z0), P(Math.cos(b) * r1, Math.sin(b) * r1, z1), P(Math.cos(a) * r1, Math.sin(a) * r1, z1), nv, mul(c0, sh), mul(c0, sh), mul(c1, sh), mul(c1, sh));
        }
      }
      wa(3.6, fz - 0.5, 3.5, fz + 0.7, mul(ST, 0.72), ST, 8, 'soto'); wa(3.5, fz + 0.7, 3.1, fz + 0.7, mul(ST, 1.06), mul(ST, 1.06), 8, 'ue'); wa(3.1, fz + 0.7, 3.1, fz + 0.3, mul(ST, 0.8), mul(ST, 0.6), 8, 'uchi');
      var wc = hex('#3f8f9a');
      for (i = 0; i < 8; i++) G.plain.triN(P(0, 0, fz + 0.5), P(Math.cos(i * TAU / 8) * 3.1, Math.sin(i * TAU / 8) * 3.1, fz + 0.5), P(Math.cos((i + 1) * TAU / 8) * 3.1, Math.sin((i + 1) * TAU / 8) * 3.1, fz + 0.5), [0, 0, 1], mul(wc, 1.2), wc, wc);
      wa(0.55, fz + 0.3, 0.4, fz + 2.2, mul(ST, 0.8), ST, 8, 'soto'); wa(0.4, fz + 2.2, 1.6, fz + 2.7, mul(ST, 0.6), mul(ST, 0.85), 8, 'shita'); wa(1.6, fz + 2.7, 1.6, fz + 2.85, ST, ST, 8, 'soto'); wa(1.6, fz + 2.85, 0.2, fz + 2.75, mul(wc, 1.1), mul(wc, 1.3), 8, 'ue');
      wa(0.2, fz + 2.7, 0.12, fz + 3.5, mul(ST, 0.85), ST, 6, 'soto');
    }

    // ---------- 地面(庭の緑・石だたみの広場)と 道 ----------
    //   島の地面と同じ 6m のます目・同じ三角形の割り方で作る(島の地面に ぴったり重なる)。広場は その中を 3m に割る。
    //   地面と道は 軽くて、細かさを変えても 得をしないので、町ぜんぶで 1つにして「いつも持つ」物にする(描く回数が ふえない)
    var G0 = hex('#5c8638'), G1 = hex('#93a24f'), GLN = hex('#cdbd9c');
    function gcol(x, y) { var c = mix(G0, G1, vn(x * 3.1, y * 2.7) * 0.8 + chira(x, y) * 0.2), ld = L.laneD(x, y); return ld < LW + 1.5 ? mix(c, GLN, 0.5 * Math.min(1, (LW + 1.5 - ld) / 2.5)) : c; }
    function jimen(G) {
      var i0 = Math.floor((L.CX - L.RX - B0) / 6), i1 = Math.ceil((L.CX + L.RX - B0) / 6), j0 = Math.floor((L.CY - L.RY - B2) / 6), j1 = Math.ceil((L.CY + L.RY - B2) / 6), i, j, a, b, pg = G.ground;
      // 石だたみの模様は 上から見て 2m で1枚
      var ox = Math.round(L.CX / 2) * 2, oy = Math.round(L.CY / 2) * 2, W1 = [1, 1, 1], W0 = [0.86, 0.86, 0.86];
      function uvc(x, y) { return [(x - ox) / 2, (y - oy) / 2]; }
      function lp(x, y, zz) { return [x, y, hM(x, y) + zz]; }
      for (i = i0; i < i1; i++) for (j = j0; j < j1; j++) {
        var x = B0 + i * 6, y = B2 + j * 6, mx = x + 3, my = y + 3;
        if (!L.inTown(mx, my) || hT(mx, my) < 1.4) continue;
        pg.quad([x, y, hT(x, y) + 0.05], [x + 6, y, hT(x + 6, y) + 0.05], [x + 6, y + 6, hT(x + 6, y + 6) + 0.05], [x, y + 6, hT(x, y + 6) + 0.05], gcol(x, y), gcol(x + 6, y), gcol(x + 6, y + 6), gcol(x, y + 6));
        if (Math.hypot(mx - L.CX, my - L.CY) < 26) for (a = 0; a < 2; a++) for (b = 0; b < 2; b++) {
          var sx = x + a * 3, sy = y + b * 3; if (Math.hypot(sx + 1.5 - L.CX, sy + 1.5 - L.CY) >= 19) continue;
          G.cobble.quad(lp(sx, sy, 0.09), lp(sx + 3, sy, 0.09), lp(sx + 3, sy + 3, 0.09), lp(sx, sy + 3, 0.09), W1, W1, W1, W1, uvc(sx, sy), uvc(sx + 3, sy), uvc(sx + 3, sy + 3), uvc(sx, sy + 3));
        }
      }
      // 道: 2m ごとの帯。曲がり角は なめらかに つなぐ。まん中で2つに割る(地面の でこぼこに そいやすい)。ふちは 少し暗く
      L.LANES.forEach(function (p) {
        var n = p.length, nr = [], k;
        for (k = 0; k < n; k++) { var pa = p[Math.max(0, k - 1)], pb = p[Math.min(n - 1, k + 1)], dx = pb[0] - pa[0], dy = pb[1] - pa[1], dl = Math.hypot(dx, dy) || 1; nr.push([-dy / dl * LW, dx / dl * LW]); }
        for (k = 1; k < n; k++) {
          var A = p[k - 1], Bp = p[k], Ls = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]) || 1, st = Math.max(1, Math.ceil(Ls / 2)), q;
          for (q = 0; q < st; q++) {
            var t0 = q / st, t1 = (q + 1) / st, ax = A[0] + (Bp[0] - A[0]) * t0, ay = A[1] + (Bp[1] - A[1]) * t0, bx = A[0] + (Bp[0] - A[0]) * t1, by = A[1] + (Bp[1] - A[1]) * t1;
            if (!L.inTown((ax + bx) / 2, (ay + by) / 2) || hT((ax + bx) / 2, (ay + by) / 2) < 1.4) continue;
            var anx = nr[k - 1][0] + (nr[k][0] - nr[k - 1][0]) * t0, any = nr[k - 1][1] + (nr[k][1] - nr[k - 1][1]) * t0, bnx = nr[k - 1][0] + (nr[k][0] - nr[k - 1][0]) * t1, bny = nr[k - 1][1] + (nr[k][1] - nr[k - 1][1]) * t1;
            G.cobble.quad(lp(ax - anx, ay - any, 0.12), lp(bx - bnx, by - bny, 0.12), lp(bx, by, 0.12), lp(ax, ay, 0.12), W0, W0, W1, W1, uvc(ax - anx, ay - any), uvc(bx - bnx, by - bny), uvc(bx, by), uvc(ax, ay));
            G.cobble.quad(lp(ax, ay, 0.12), lp(bx, by, 0.12), lp(bx + bnx, by + bny, 0.12), lp(ax + anx, ay + any, 0.12), W1, W1, W0, W0, uvc(ax, ay), uvc(bx, by), uvc(bx + bnx, by + bny), uvc(ax + anx, ay + any));
          }
        }
      });
      return G;
    }
    // 小さな庭の 低い石の囲い(近く用だけ)。坂にそって かたむく
    function niwa(G, g) {
      var P = waku(g[0], g[1], g[4]), sc = mul(STONE, 0.74), sd = mul(STONE, 0.56), st = mul(STONE, 0.84);
      for (var s = 0; s < 4; s++) {
        var f = men(P, 0, 0, g[2] - 0.4, g[3] - 0.4, s), a = f(0, 0, 0), b = f(f.L, 0, 0), ai = f(0, 0, -0.3), bi = f(f.L, 0, -0.3), za = hT(a[0], a[1]), zb = hT(b[0], b[1]);
        G.plain.quad([a[0], a[1], za - 0.5], [b[0], b[1], zb - 0.5], [b[0], b[1], zb + 0.7], [a[0], a[1], za + 0.7], sd, sd, sc, sc);
        G.plain.quad([bi[0], bi[1], zb - 0.5], [ai[0], ai[1], za - 0.5], [ai[0], ai[1], za + 0.7], [bi[0], bi[1], zb + 0.7], sd, sd, sc, sc);
        G.plain.quad([ai[0], ai[1], za + 0.7], [a[0], a[1], za + 0.7], [b[0], b[1], zb + 0.7], [bi[0], bi[1], zb + 0.7], st, st, st, st);
      }
    }

    // ---------- 区画ひとつ分の形(家・教会・噴水) ----------
    var CELL = {};
    function cellOf(k) { return CELL[k] || (CELL[k] = { k: k, houses: [], gard: [] }); }
    L.houses.forEach(function (h) { cellOf(h.ck).houses.push(h); });
    L.gard.forEach(function (g) { cellOf(ckey(g[0], g[1])).gard.push(g); });
    cellOf(L.church.ck); cellOf(L.fountain.ck);
    // 中くらい用に 1つの材料(wall1)へ まとめる: 色に kake を かけ、模様の位置は 決まった1点 uv に
    function awase(w, a, kake, uv) {
      var n = a.p.length / 3, i;
      if (!n) return;
      w.p = w.p.concat(a.p);
      for (i = 0; i < n; i++) {
        if (kake) w.c.push(Math.min(1, a.c[i * 3] * kake[0]), Math.min(1, a.c[i * 3 + 1] * kake[1]), Math.min(1, a.c[i * 3 + 2] * kake[2])); else w.c.push(a.c[i * 3], a.c[i * 3 + 1], a.c[i * 3 + 2]);
        w.u.push(uv[0], uv[1]);
      }
    }
    function katachi(k, d, G) {
      var cell = CELL[k], i; G = G || hitokumi(); if (!cell) return G;
      // 中くらい(d=1)は 材料を1つ(窓の模様つきの壁 wall1)にまとめる → 1区画が 1回で描ける。
      //   模様のない所(屋上・手すり壁・石垣・教会の壁)は、模様の 何もない すみ(UVB)を指す。
      //   教会と 噴水は 1つだけの物なので、近く用の形を そのまま使う(広場に立ったとき、予算の つごうで 中くらいのままでも きれいに見える)。
      //   夜に ともるガラス(教会の窓)は、模様の「ともるガラス」の中(UVL)を指す → 中くらいでも 夜に ともる
      var T = d === 1 ? hitokumi() : G, fn = d === 0 ? ie0 : (d === 1 ? ie1 : ie2);
      for (i = 0; i < cell.houses.length; i++) fn(T, cell.houses[i]);
      if (k === L.church.ck) kyoukai(T, d === 1 ? 0 : d);
      if (k === L.fountain.ck) funsui(T, d === 1 ? 0 : d);
      if (d === 0) cell.gard.forEach(function (g) { niwa(T, g); });
      if (d === 1) {
        var w = G.wall1;
        w.p = w.p.concat(T.wall1.p); w.c = w.c.concat(T.wall1.c); w.u = w.u.concat(T.wall1.u);
        awase(w, T.plain, null, UVB); awase(w, T.wall, null, UVB); awase(w, T.stone, STAVG, UVB); awase(w, T.glassOn, [1 / GLL[0], 1 / GLL[1], 1 / GLL[2]], UVL);
      }
      return G;
    }
    return { katachi: katachi, jimen: jimen, cells: function () { return Object.keys(CELL).sort(); }, hM: hM, PAL: PAL };
  }

  // =====================================================================================================
  //  材料(少ない種類を 区画をまたいで 使い回す)
  // =====================================================================================================
  function zairyou(host, K) {
    var THREE = host.THREE;
    function lam(o) { o.flatShading = true; return new THREE.MeshLambertMaterial(o); }
    // 模様の位置は 16ビットの整数(1/256 が 模様1枚)で持つので、模様のほうを 1/256 に縮めておく(絵は 元の物を使い回す)
    function tq(t) { var c = t.clone(); c.repeat.set(1 / UVQ, 1 / UVQ); c.needsUpdate = true; return c; }
    // しっくいの壁(むら・小さな しみ)。k = 絵の大きさの倍率(256 が 1)
    function shikkui(g, w, h, seed, k, usui) {
      var r = K.rnd(seed), i;
      usui = usui || 1;
      g.fillStyle = '#f7f4ed'; g.fillRect(0, 0, w, h);
      for (i = 0; i < 26; i++) { var x = r() * w, y = r() * h, rad = (20 + r() * 50) * k, gr = g.createRadialGradient(x, y, 0, x, y, rad), dk = r() < 0.5; gr.addColorStop(0, dk ? 'rgba(196,186,166,' + (0.16 * usui) + ')' : 'rgba(255,255,255,' + (0.3 * usui) + ')'); gr.addColorStop(1, 'rgba(230,224,210,0)'); g.fillStyle = gr; [-w, 0, w].forEach(function (ox) { [-h, 0, h].forEach(function (oy) { g.fillRect(x + ox - rad, y + oy - rad, rad * 2, rad * 2); }); }); }
      for (i = 0; i < 1500 * k * k; i++) { g.fillStyle = 'rgba(' + (180 + r() * 40 | 0) + ',' + (172 + r() * 36 | 0) + ',' + (150 + r() * 36 | 0) + ',' + (r() * 0.13) + ')'; g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5); }
    }
    var stucco = K.srgb(K.canvasTex(256, 256, function (g, w, h) {
      shikkui(g, w, h, 4401, 1);
      // すみの 2×2 は 地の色だけ(ガラスや戸の板が ここを指す。dougu の UV0)
      g.fillStyle = '#f7f4ed'; g.fillRect(0, 0, 2, 2);
    }));
    var stoneT = K.srgb(K.canvasTex(128, 128, function (g, w, h) {      // 石垣(不ぞろいな石)
      var r = K.rnd(77); g.fillStyle = '#b9a98c'; g.fillRect(0, 0, w, h);
      for (var y = 0; y < h; y += 16) for (var x = -(y / 16 % 2) * 12; x < w; x += 24) { var c = 196 + r() * 34 | 0; g.fillStyle = 'rgb(' + c + ',' + (c - 12) + ',' + (c - 34) + ')'; g.fillRect(x + 1.5, y + 1.5, 21, 13); }
    }));
    // 窓の形の道(アーチの窓)。こま(x0, y0, w, h)= 横 MADO.P m × たて FH m。近く用の窓(dougu の mado)と 同じ数字
    function madoMichi(g, x0, y0, w, h) {
      var hw = MADO.W / 2, zt = MADO.ZB - 0.03, zs = zt - hw;
      function X(m) { return x0 + (0.5 + m / MADO.P) * w; }
      function Y(z) { return y0 + (1 - z / FH) * h; }
      g.beginPath(); g.moveTo(X(-hw), Y(MADO.ZA)); g.lineTo(X(-hw), Y(zs)); g.ellipse(X(0), Y(zs), X(hw) - X(0), Y(zs) - Y(zt), 0, Math.PI, Math.PI * 2); g.lineTo(X(hw), Y(MADO.ZA)); g.closePath();
      return { X: X, Y: Y, hw: hw, zt: zt, zs: zs };
    }
    // 中くらい用の 窓の模様(1こま = 窓1つ・1階ぶん)。しっくいの壁に、アーチの窓(空のうつった 青いガラス・白い桟・窓台)と よろい戸。
    //   よろい戸の色ごとに 1だん(たてに 3だん: 下から 0 こい緑・1 青緑・2 くすんだ青)。どの だんかは 横の位置で しらせる(madoU・下の mado3)
    var madoT = K.srgb(K.canvasTex(256, 256 * SHUTV, function (g, w, h) {
      shikkui(g, w, h, 4402, 1, 0.45);
      for (var sv = 0; sv < SHUTV; sv++) madoKoma(g, 0, (SHUTV - 1 - sv) * 256, w, 256, MADO.shut[sv]);
    }));
    madoT.repeat.set(1 / UVQ, 1 / UVQ);
    function madoKoma(g, x0, y0, w, h, shut) {
      var q = madoMichi(g, x0, y0, w, h), X = q.X, Y = q.Y, hw = q.hw, x;
      // よろい戸(わく・よろい板の すじ。ならした色が shut に 近くなるように、地を 少し明るく)
      [[-hw - 0.01 - MADO.SW, -hw - 0.01], [hw + 0.01, hw + 0.01 + MADO.SW]].forEach(function (e) {
        var x0 = X(e[0]), x1 = X(e[1]), y0 = Y(MADO.ZB), y1 = Y(MADO.ZA), yy;
        g.fillStyle = shut; g.fillRect(x0, y0, x1 - x0, y1 - y0);
        g.fillStyle = 'rgba(255,255,255,0.12)'; g.fillRect(x0 + 2, y0 + 2, x1 - x0 - 4, y1 - y0 - 4);
        g.fillStyle = 'rgba(0,0,0,0.24)';
        for (yy = y0 + 4; yy < y1 - 3; yy += 4) g.fillRect(x0 + 3, yy, x1 - x0 - 6, 1);
        g.fillRect(x0 + 2, (y0 + y1) / 2 - 1, x1 - x0 - 4, 2);
      });
      g.fillStyle = MADO.sill; x = X(-hw - 0.08); g.fillRect(x, Y(MADO.ZA), X(hw + 0.08) - x, Y(MADO.ZA - 0.09) - Y(MADO.ZA));
      var gr = g.createLinearGradient(0, Y(MADO.ZA), 0, Y(q.zt)); gr.addColorStop(0, MADO.glb); gr.addColorStop(1, MADO.glt);
      madoMichi(g, x0, y0, w, h); g.fillStyle = gr; g.fill();
      g.fillStyle = MADO.san; g.globalAlpha = 0.85;
      x = X(-0.02); g.fillRect(x, Y(q.zt), X(0.02) - x, Y(MADO.ZA) - Y(q.zt));
      g.fillRect(X(-hw), Y(q.zs + 0.02), X(hw) - X(-hw), Y(q.zs - 0.02) - Y(q.zs + 0.02));
      g.globalAlpha = 1;
      // よろい戸と ガラスの所は 模様の すけ具合を 半分にして「壁の色を かけない所」の しるしにする(mado3 が 読む)
      g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = 'rgba(0,0,0,0.5)';
      [[-hw - 0.01 - MADO.SW, -hw - 0.01], [hw + 0.01, hw + 0.01 + MADO.SW]].forEach(function (e) { g.fillRect(X(e[0]), Y(MADO.ZB), X(e[1]) - X(e[0]), Y(MADO.ZA) - Y(MADO.ZB)); });
      madoMichi(g, x0, y0, w, h); g.fill();
      g.restore();
    }
    // 夜の あかり: 横4こま×たて2こま のうち 3こまだけ ともる(LIT)。近く用の ともる窓も 同じ ならび
    var madoE = K.canvasTex(256, 128, function (g, w, h) {
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff';
      for (var j = 0; j < 2; j++) for (var i = 0; i < 4; i++) { if (!LIT[j][i]) continue; madoMichi(g, i * w / 4, (1 - j) * h / 2, w / 4, h / 2); g.fill(); }
    });
    madoE.repeat.set(1 / (UVQ * 4), 1 / (UVQ * 2));
    // 花と葉の 切りぬき模様(4こま)。白っぽく描いて、色は 点の色で つける
    //   左上 0 花びらの かたまり・右上 1 花びらの 枝先(たれる)・左下 2 葉の しげみ・右下 3 細長い葉(鉢植え)
    var hanaT = K.srgb(K.canvasTex(256, 256, function (g, w, h) {
      var r = K.rnd(5521), T = 128, i;
      // ごく うすい下地(切りぬきの ふちが 黒ずまないように)
      g.fillStyle = 'rgba(225,225,225,0.03)'; g.fillRect(0, 0, w, h);
      function koma(ix, iy, fn) { g.save(); g.beginPath(); g.rect(ix * T + 4, iy * T + 4, T - 8, T - 8); g.clip(); g.translate(ix * T, iy * T); fn(); g.restore(); }
      function hai(L) { L = Math.max(0, Math.min(255, L | 0)); return 'rgb(' + L + ',' + L + ',' + L + ')'; }
      // 紙のような 3枚の花びら(ほう)
      function hanabira(x, y, s, a) {
        for (var k = 0; k < 3; k++) { var b = a + k * TAU / 3; g.fillStyle = hai(196 + r() * 59); g.beginPath(); g.ellipse(x + Math.cos(b) * s * 0.5, y + Math.sin(b) * s * 0.5, s * 0.62, s * 0.4, b, 0, TAU); g.fill(); }
      }
      // 先の とがった葉
      function ha(x, y, s, a, L, hoso) {
        g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = hai(L);
        g.beginPath(); g.moveTo(-s, 0); g.quadraticCurveTo(0, -s * hoso, s, 0); g.quadraticCurveTo(0, s * hoso, -s, 0); g.fill();
        g.strokeStyle = hai(L * 0.72); g.lineWidth = 1; g.beginPath(); g.moveTo(-s * 0.85, 0); g.lineTo(s * 0.85, 0); g.stroke();
        g.restore();
      }
      koma(0, 0, function () { for (i = 0; i < 46; i++) { var a = r() * TAU, d = Math.sqrt(r()) * 50; hanabira(64 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.92, 8 + r() * 5, r() * TAU); } });
      koma(1, 0, function () {
        // 上から たれる枝に 花びらが つく
        for (var b = 0; b < 3; b++) { var x = 40 + b * 24 + r() * 8, y = 6, n = 7 + Math.floor(r() * 4), k; for (k = 0; k < n; k++) { x += (r() - 0.5) * 16; y += 9 + r() * 6; if (y > 116) break; hanabira(x, y, (9 - k * 0.4) + r() * 3, r() * TAU); } }
      });
      koma(0, 1, function () { for (i = 0; i < 70; i++) { var a = r() * TAU, d = Math.sqrt(r()) * 52; ha(64 + Math.cos(a) * d, 64 + Math.sin(a) * d * 0.92, 9 + r() * 6, r() * TAU, 150 + r() * 105, 0.62); } });
      koma(1, 1, function () {
        // 下のまん中から ひろがる 細長い葉
        for (i = 0; i < 15; i++) { var a = -Math.PI / 2 + (i / 14 - 0.5) * 2.3 + (r() - 0.5) * 0.2, len = 34 + r() * 20; ha(64 + Math.cos(a) * len, 120 + Math.sin(a) * len, len, a, 150 + r() * 105, 0.2); }
      });
    }));
    var M = {
      wall: lam({ map: tq(stucco), vertexColors: true }),
      wall1: lam({ map: madoT, vertexColors: true, emissive: 0xffc070, emissiveMap: madoE, emissiveIntensity: 0 }),
      plain: lam({ vertexColors: true }),
      glassOn: lam({ vertexColors: true, emissive: 0xffc070, emissiveIntensity: 0 }),
      stone: lam({ map: tq(stoneT), vertexColors: true }),
      cobble: lam({ map: tq(K.T.cobble), vertexColors: true, color: 0xf3e9d8, polygonOffset: true, polygonOffsetFactor: -2 }),
      ground: lam({ vertexColors: true, polygonOffset: true, polygonOffsetFactor: -1 }),
      hana: new THREE.MeshLambertMaterial({ map: tq(hanaT), vertexColors: true, alphaTest: 0.45, side: THREE.DoubleSide })
    };
    // 地面・石だたみ・花と葉の札は 面の向きを いつも「上」として描く。
    //   地面: 島の地面の 三角形ごとに 明るさが変わって 筋が見えるのを ふせぐ。
    //   札: うら・おもて どちらから見ても、どちらを向いていても 同じ明るさ(明るさの ちがいは 点の色で つけてある)。
    //   (面の向きのデータを 持たない形は、three.js が 画面の上で 向きを計算する。その計算を「上向き」に さしかえる)
    [M.cobble, M.ground, M.hana].forEach(function (m) {
      m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize( ( viewMatrix * vec4( 0.0, 1.0, 0.0, 0.0 ) ).xyz );\nvec3 nonPerturbedNormal = normal;'); };
      m.customProgramCacheKey = function () { return 'obra-ue2'; };
    });
    // 窓の模様(mado3): 横の位置の 32ごとの 区切り = よろい戸の色の だん。よろい戸と ガラスは 壁の色みを かけない(模様の すけ具合が しるし)。模様の (横, たて の はした + だん) / 3 を 読む。
    //   こまの さかいで 読む場所が とんでも、細かさ(ミップ)は 元の位置の 変わり方で えらぶ(textureGrad)→ さかいに 線が出ない
    M.wall1.onBeforeCompile = function (sh) {
      sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', [
        'float mTint = 1.0;',
        '#ifdef USE_MAP',
        '  vec2 mU = vMapUv; float sv = floor((mU.x + 4.0) / ' + SHUTU.toFixed(1) + '); mU.x -= sv * ' + SHUTU.toFixed(1) + ';',
        '  vec2 gS = vec2(1.0, ' + (1 / SHUTV).toFixed(6) + ');',
        '  vec4 sampledDiffuseColor = textureGrad(map, vec2(mU.x, (fract(mU.y) + sv) * gS.y), dFdx(mU) * gS, dFdy(mU) * gS);',
        '  diffuseColor.rgb *= sampledDiffuseColor.rgb; mTint = smoothstep(0.5, 1.0, sampledDiffuseColor.a);',
        '#endif'].join('\n')).replace('#include <color_fragment>', [
        // よろい戸と ガラスには 壁の色(点の色)の 明るさだけを かける(色みは かけない)→ どの色の壁でも よろい戸が 同じ色に見える
        '#if defined( USE_COLOR )',
        '  float vMx = max(vColor.r, max(vColor.g, vColor.b));',
        '  diffuseColor.rgb *= mix(vec3(vMx), vColor.rgb, mTint);',
        '#endif'].join('\n'));
    };
    M.wall1.customProgramCacheKey = function () { return 'obra-mado3'; };
    K.NIGHT.push([M.wall1, 1.15]); K.NIGHT.push([M.glassOn, 1.15]);
    return M;
  }
  // 材料ごとの [影を落とす, 影を受ける]。細かい飾り(plain: 軒・窓台・手すり・屋上の物)は 影を落とさない
  //   (影の絵の細かさでは ぎざぎざになるだけ。影は 壁と石垣が落とす。描く回数も へる)
  //   夜に ともるガラス(glassOn)は 影を落とす: 落とさないと、日の光が 窓の穴から 家を つきぬけて、地面に 白い筋が出る
  //   (ともらないガラス・木の戸は 壁と同じ材料で作ってある。dougu の ita)
  var KAGE = { ground: [false, true], cobble: [false, true], plain: [false, true], hana: [false, true] };
  // 記憶の予算(MB・この町の形ぜんぶで)。前の作り(ページで組み立て)は スマホで 5.19MB・パソコンで 8.74MB だった → その半分以下に
  var YOSAN = { tei: 2.3, chu: 2.55, kou: 4.3 };

  function narabe(G) { var out = []; Object.keys(G).forEach(function (m) { if (G[m].p.length) out.push({ mat: m, p: G[m].p, c: G[m].c, u: G[m].u }); }); return out; }
  window.OBRA_med = {
    info: function () { return INFO; },
    // 確かめ用: 花のある家 [x, y, 向き, 幅, 奥行き, 床の高さ, 家の高さ, 花の形, 玄関の面]
    hanaIe: function () { return ST ? ST.L.houses.filter(function (h) { return h.S.hanaK; }).map(function (h) { return [h.x, h.y, h.rot, h.w, h.d, h.z, h.hh, h.S.hanaK, h.door]; }) : []; },
    MASU: MASU, UVQ: UVQ,
    // 焼きこむ道具(dougu/yaki/yaki.py)が使う: 並びのしるし・区画の一覧・区画ひとつ分の形
    yaki: {
      junbi: function () { return ST ? { set: 'med', masu: MASU, uvq: UVQ, shirushi: ST.L.shirushi, cells: ST.D.cells(), zairyou: Object.keys(ST.M) } : null; },
      katachi: function (k, d) { return narabe(ST.D.katachi(k, d)); },
      // いつも持つ物(地面と道)。遠く用のファイルに いっしょに入れる
      itsumo: function () { return narabe(ST.D.jimen(hitokumi())); }
    },
    build: function (host, K) {
      var THREE = host.THREE, scene = host.scene, hT = host.hTerrain, W = host.W;
      var L = narabi(host, K), HOUSES = L.houses, CX = L.CX, CY = L.CY, RX = L.RX, RY = L.RY;
      INFO.houses = HOUSES.length; INFO.gardens = L.gard.length; INFO.trees = L.cyp.length + L.lem.length; INFO.shirushi = L.shirushi;
      // 夜あかりの部品などが使う
      W.med = HOUSES.map(function (h) { return [Math.round(h.x * 10) / 10, Math.round(h.y * 10) / 10, h.w, h.d, h.fl, Math.round(h.rot * 1000) / 1000, h.k % 6]; });
      // 家は 歩いて通れない(8m のます目に分けて、近くの家だけ調べる → 軽い)。形を読みこむ前でも 正しい
      var BG = {};
      function addBlk(pts) {
        var x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; pts.forEach(function (p) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); });
        for (var i = Math.floor(x0 / 8); i <= Math.floor(x1 / 8); i++) for (var j = Math.floor(y0 / 8); j <= Math.floor(y1 / 8); j++) { var kk = i * 100003 + j; (BG[kk] = BG[kk] || []).push(pts); }
      }
      K.BLOCK.push({ bb: [CX - RX - 2, CY - RY - 2, CX + RX + 2, CY + RY + 2], z0: -99, z1: 999, f: function (x, y) { var Lq = BG[Math.floor(x / 8) * 100003 + Math.floor(y / 8)]; if (!Lq) return false; for (var i = 0; i < Lq.length; i++) if (K.inPoly(x, y, Lq[i])) return true; return false; } });
      HOUSES.forEach(function (h) { addBlk(K.rectPts(h.x, h.y, h.w + 0.6, h.d + 0.6, h.rot)); });
      var ch = L.church, cA = Math.cos(ch.CA), sA = Math.sin(ch.CA);
      addBlk(K.rectPts(ch.QX, ch.QY, 24.6, 13.6, ch.CA)); addBlk(K.rectPts(ch.QX - 11.5 * cA, ch.QY - 11.5 * sA, 3.1, 13.6, ch.CA)); addBlk(K.rectPts(ch.BT[0], ch.BT[1], 6, 6, ch.CA)); addBlk(K.rectPts(CX, CY, 7.4, 7.4, 0.4));
      // 島の木(丘の森)は 町の中に生やさない
      window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
      window.OBRA_PLUGINS.push({ name: '地中海の町(木をよける)', build: function () {}, noTree: function (x, y) { return Math.pow((x - CX) / (RX + 6), 2) + Math.pow((y - CY) / (RY + 6), 2) < 1; } });

      var M = zairyou(host, K), D = dougu(host, K, L);
      ST = { L: L, D: D, M: M };

      // まとめ描きの物(軽いので ページで作る): マヨルカ焼きの丸屋根・糸杉・レモンの木
      function lamb(o) { return new THREE.MeshLambertMaterial(o); }
      var majo = K.srgb(K.canvasTex(256, 128, function (g, w, h) {
        var CC = ['#f2c43a', '#3aa36a', '#3b7fd6', '#f7e7b0'];
        for (var y = 0; y < h; y += 16) for (var x = 0; x < w; x += 16) { g.fillStyle = CC[((x / 16) + (y / 16) * 2) % 4]; g.beginPath(); g.moveTo(x, y + 16); g.lineTo(x + 8, y); g.lineTo(x + 16, y + 16); g.fill(); g.fillStyle = CC[((x / 16) + (y / 16) * 2 + 1) % 4]; g.beginPath(); g.moveTo(x + 8, y); g.lineTo(x + 16, y + 16); g.lineTo(x + 24, y); g.fill(); }
      }));
      majo.repeat.set(4, 1);
      var domeM = new THREE.MeshPhongMaterial({ map: majo, shininess: 70, specular: 0x665544 }), mm = new THREE.Matrix4();
      var di = new THREE.InstancedMesh(new THREE.SphereGeometry(1, 20, 10, 0, TAU, 0, Math.PI / 2), domeM, L.domes.length);
      L.domes.forEach(function (q, n) { mm.makeScale(q[3], q[3] * (q[4] ? 1.25 : 1.05), q[3]); mm.setPosition(q[0], q[2], -q[1]); di.setMatrixAt(n, mm); });
      di.castShadow = true; scene.add(di);
      var lantern = new THREE.Mesh(new THREE.CylinderGeometry(1.0, 1.2, 3, 12), lamb({ color: 0xf7f2e6 })); lantern.position.set(ch.DM[0], ch.tz + 18 + 6.0 * 1.25 + 1.2, -ch.DM[1]); scene.add(lantern);
      var cross = new THREE.Mesh(new THREE.BoxGeometry(0.3, 2.2, 0.3), lamb({ color: 0xd8b860 })); cross.position.set(ch.DM[0], ch.tz + 18 + 6.0 * 1.25 + 3.6, -ch.DM[1]); scene.add(cross);
      var cypG = new THREE.ConeGeometry(1, 1, 8); cypG.translate(0, 0.5, 0);
      var ci = new THREE.InstancedMesh(cypG, lamb({ color: 0x2e4a2b }), L.cyp.length);
      L.cyp.forEach(function (p, n) { mm.makeScale(p[2], p[3], p[2]); mm.setPosition(p[0], hT(p[0], p[1]) - 0.3, -p[1]); ci.setMatrixAt(n, mm); });
      ci.castShadow = true; scene.add(ci);
      var li = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), lamb({ color: 0x5b8a34 }), L.lem.length);
      L.lem.forEach(function (p, n) { mm.makeScale(p[2], p[2] * 0.85, p[2]); mm.setPosition(p[0], hT(p[0], p[1]) + p[2] * 0.9, -p[1]); li.setMatrixAt(n, mm); });
      li.castShadow = true; scene.add(li);

      // 形: 前もって作ったファイルを 区画読みこみ係が 近くだけ読む。だめなら 今までどおり ページで組み立てる(中くらいの形で)
      function pagede(why) {
        // ふつうは 中くらいの形(d=1)。確かめ用に ?med_d=0 / 2 で ほかの細かさを ページで作れる
        var md = /[?&]med_d=([012])/.exec(location.search || ''), dd = md ? +md[1] : 1, G = hitokumi();
        D.cells().forEach(function (k) { D.katachi(k, dd, G); });
        D.jimen(G);
        Object.keys(G).forEach(function (name) {
          var a = G[name]; if (!a.p.length) return;
          var g = new THREE.BufferGeometry(), i;
          g.setAttribute('position', new THREE.Float32BufferAttribute(a.p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(a.c, 3));
          if (a.u) { for (i = 0; i < a.u.length; i++) a.u[i] *= UVQ; g.setAttribute('uv', new THREE.Float32BufferAttribute(a.u, 2)); }
          g.computeBoundingSphere(); a.p = a.c = a.u = null;
          var m = new THREE.Mesh(g, M[name]), kg = KAGE[name] || [true, true]; m.castShadow = kg[0]; m.receiveShadow = kg[1]; m.userData.kukaku = 'med'; m.userData.pagede = true; scene.add(m);
        });
        INFO.katachi = 'ページで組み立て(' + why + ')';
      }
      var sh = L.shirushi;
      function tashikame(Mk) { var s = Mk.shirushi || {}; return s.ie === sh.ie && s.niwa === sh.niwa && s.ki === sh.ki && s.masu === sh.masu && s.katachi === sh.katachi && Math.abs(s.wa - sh.wa) < 2; }
      if (window.OBRA_kukaku) OBRA_kukaku.hajimeru({ name: 'med', base: 'yaki/med/', materials: M, kage: KAGE, yosan: YOSAN, tashikame: tashikame, fallback: pagede, onReady: function () { INFO.katachi = '区画読みこみ'; } }, host);
      else pagede('区画読みこみ係がない');
    }
  };
})();
