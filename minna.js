/* オブラ・エテルナ みんなの区画(カジェ・ヌエバ = 新しい通り)
   友だちの注文から作った「建物の設計書」(minna/buildings.json)を、決まった部品の組み合わせで建てる。
   設計書は数字と色と短い文字だけ。ここにプログラムは入らない(入口を狭くする決まり)。
   three.js r128・古い iPhone 向けに import や新しい書き方は使わない。 */
(function () {
  'use strict';
  var K = null, BL = [], api = null;
  var plots = {};          // id → 区画

  function plotFrame(p) {  // 区画の中の向き: u=右, v=奥(通りから見て)
    var f = p.face;        // +1: 正面が北(+y)を向く / -1: 南(-y)を向く
    var frontY = p.y + f * p.d / 2;
    return { f: f, px: p.x, frontY: frontY,
      toXY: function (u, v) { return [p.x - f * u, frontY - f * v]; } };
  }

  // ---------- 読み込みの前の下ごしらえ(島の古い店や木を区画からどける) ----------
  function prep(W, kukakuText, bldText) {
    try { K = JSON.parse(kukakuText); } catch (e) { K = null; }
    try { BL = (JSON.parse(bldText) || {}).buildings || []; } catch (e) { BL = []; }
    if (!K) return;
    K.plots.forEach(function (p) { plots[p.id] = p; });
    var A = K.area;  // 通りの区域 [x0, x1, y0, y1]
    function inA(x, y, r) { return x > A[0] - r && x < A[1] + r && y > A[2] - r && y < A[3] + r; }
    W.shops = W.shops.filter(function (s) { return !inA(s[0], s[1], Math.max(s[2], s[3]) / 2); });
    W.houses = W.houses.filter(function (s) { return !inA(s[0], s[1], Math.max(s[2], s[3]) / 2); });
    W.trees = W.trees.filter(function (t) { return !inA(t[0], t[1], 2); });
    // 行き先
    W.spots.push({ key: 'calle', name: K.name, x: K.entry[0], y: K.entry[1], yaw: K.entry[2] });
    W.areas.push([K.name, (A[0] + A[1]) / 2, (A[2] + A[3]) / 2, 45]);
    BL.forEach(function (b) {
      var p = plots[b.plot]; if (!p) return;
      var fr = plotFrame(p), q = fr.toXY(0, -11);
      W.spots.push({ key: 'b_' + b.plot, name: b.name + '(' + b.owner + 'さん)', x: q[0], y: q[1], yaw: fr.f > 0 ? -Math.PI : 0 });
      var c = fr.toXY(0, b.setback + b.depth / 2);
      W.areas.push([b.name, c[0], c[1], Math.max(b.width, b.depth) * 0.8]);
      PLAN[b.plot] = planOf(b, p);
    });
  }

  // ---------- 建物の中(入口・床・階段・上の階) ----------
  // 壁の厚さ 0.2m。1階の天井 3.6m、2階から上は 3.2m ずつ。左の壁ぞいに階段(屋上テラスの家は屋上まで)。
  var PLAN = {}, MG = 0.35;          // MG = 壁から体までのすき間
  function planOf(b, p) {
    var bw = b.width, bd = b.depth, v0 = b.setback, v1 = v0 + bd, G1 = 3.6, FH = 3.2, H = G1 + FH * (b.floors - 1), T = 0.2;
    var lv = [0]; for (var k = 1; k < b.floors; k++) lv.push(G1 + FH * (k - 1));
    var roofUp = b.roof && b.roof.type === 'terrace';
    if (roofUp) lv.push(H + 0.32);
    var ui0 = -bw / 2 + T, ui1 = bw / 2 - T, vi0 = v0 + T, vi1 = v1 - T;
    var st = lv.length > 1 ? { u0: ui0, u1: ui0 + 1.1, v0: v0 + 1.3, v1: vi1 } : null;
    return { b: b, fr: plotFrame(p), bw: bw, bd: bd, v0: v0, v1: v1, G1: G1, FH: FH, H: H, T: T, lv: lv, nF: b.floors, roofUp: roofUp,
      dwid: b.door && b.door.wide ? 2.4 : 1.4, ui0: ui0, ui1: ui1, vi0: vi0, vi1: vi1, st: st, z0: 0, blk: [] };
  }
  function findPlan(x, y) {
    for (var id in PLAN) {
      var P = PLAN[id], f = P.fr.f, u = f * (P.fr.px - x), v = f * (P.fr.frontY - y);
      if (u > -P.bw / 2 - MG && u < P.bw / 2 + MG && v > P.v0 - MG && v < P.v1 + MG) return [P, u, v];
    }
    return null;
  }
  function inStair(P, u, v) { var s = P.st; return s && u < s.u1 && v > s.v0 && v < s.v1; }
  // その場所で立てる高さの候補 [高さ, 階(0,1,… / 階段は 0.5 など)]
  function cands(P, u, v) {
    var out = [], s = P.st, lv = P.lv, i;
    if (inStair(P, u, v)) {
      var t = Math.max(0, Math.min(1, (v - s.v0) / (s.v1 - s.v0)));
      for (i = 0; i < lv.length - 1; i++) out.push([lv[i] + t * (lv[i + 1] - lv[i]), i + 0.5]);
    } else for (i = 0; i < lv.length; i++) out.push([lv[i], i]);
    return out;
  }
  function nearest(cs, gl) {
    var best = cs[0];
    for (var i = 1; i < cs.length; i++) if (Math.abs(cs[i][0] - gl) < Math.abs(best[0] - gl)) best = cs[i];
    return best;
  }
  function inner(P, u, v) { return u > P.ui0 + MG && u < P.ui1 - MG && v > P.vi0 + MG && v < P.vi1 - MG; }
  function doorway(P, u, v, gl) { return Math.abs(u) < P.dwid / 2 - 0.28 && v < P.vi0 + MG + 0.05 && gl < 1.0; }
  function ground(x, y, g) {
    if (!K) return null;
    var r = findPlan(x, y); if (!r) return null;
    var P = r[0], u = r[1], v = r[2], gl = Math.max(0, (g == null ? P.z0 : g) - P.z0);
    if (inner(P, u, v)) return P.z0 + nearest(cands(P, u, v), gl)[0];
    return P.z0;
  }
  // 歩けるか: 通りの区域の中は、建物の外と、入口から入った中なら歩ける(null = 島の地図にまかせる)
  function walk(x, y, g) {
    if (!K) return null;
    var A = K.area;
    if (x < A[0] || x > A[1] || y < A[2] || y > A[3]) return null;
    var r = findPlan(x, y);
    if (OW.on && OW.P) { if (!r || r[0] !== OW.P) return false; var oc = OW.P.counter; return r[1] > oc.u0 + 0.1 && r[1] < oc.u1 - 0.1 && r[2] > oc.v1 + 0.2 && r[2] < OW.P.vi1 - 0.45; }
    if (!r) return true;
    var P = r[0], u = r[1], v = r[2], gl = Math.max(0, (g == null ? P.z0 : g) - P.z0);
    if (inner(P, u, v)) {
      var c = nearest(cands(P, u, v), gl);
      if (Math.abs(c[0] - gl) > 0.7) return false;
      for (var i = 0; i < P.blk.length; i++) {
        var q = P.blk[i]; if (q.k !== c[1]) continue;
        if (u > q.r[0] - 0.25 && u < q.r[1] + 0.25 && v > q.r[2] - 0.25 && v < q.r[3] + 0.25) return false;
      }
      return true;
    }
    return doorway(P, u, v, gl);
  }

  // ---------- 形づくりの道具 ----------
  var THREE_, Geo, V, hex, glow, hT;
  function col(h) { return hex(h || '#cccccc'); }
  function shade(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }
  function mix(c, d, t) { return [c[0] + (d[0] - c[0]) * t, c[1] + (d[1] - c[1]) * t, c[2] + (d[2] - c[2]) * t]; }

  function Ctx(fr, z0) {     // 1つの区画の中で使う道具
    this.fr = fr; this.z0 = z0;
  }
  Ctx.prototype.P = function (u, v, h) { var q = this.fr.toXY(u, v); return V(q[0], q[1], this.z0 + h); };
  Ctx.prototype.quad = function (g, a, b, c, d, cl, uv) {
    uv = uv || [[0, 0], [1, 0], [1, 1], [0, 1]];
    g.quad(this.P(a[0], a[1], a[2]), this.P(b[0], b[1], b[2]), this.P(c[0], c[1], c[2]), this.P(d[0], d[1], d[2]), uv[0], uv[1], uv[2], uv[3], cl);
  };
  Ctx.prototype.tri = function (g, a, b, c, cl) {
    var A = this.P(a[0], a[1], a[2]), B = this.P(b[0], b[1], b[2]), C = this.P(c[0], c[1], c[2]);
    var n = new THREE_.Vector3().subVectors(B, A).cross(new THREE_.Vector3().subVectors(C, A)).normalize();
    g.tri(A, B, C, n, [0, 0], [1, 0], [0.5, 1], cl);
  };
  // 箱(u0..u1, v0..v1, h0..h1)。bottom=true で下の面も
  Ctx.prototype.box = function (g, u0, u1, v0, v1, h0, h1, cl, topCl, bottom) {
    var s = shade(cl, 0.93);
    this.quad(g, [u0, v0, h0], [u1, v0, h0], [u1, v0, h1], [u0, v0, h1], cl);
    this.quad(g, [u1, v0, h0], [u1, v1, h0], [u1, v1, h1], [u1, v0, h1], s);
    this.quad(g, [u1, v1, h0], [u0, v1, h0], [u0, v1, h1], [u1, v1, h1], cl);
    this.quad(g, [u0, v1, h0], [u0, v0, h0], [u0, v0, h1], [u0, v1, h1], s);
    this.quad(g, [u0, v0, h1], [u1, v0, h1], [u1, v1, h1], [u0, v1, h1], topCl || cl);
    if (bottom) this.quad(g, [u0, v1, h0], [u1, v1, h0], [u1, v0, h0], [u0, v0, h0], shade(cl, 0.7));
  };
  // ろくろ(まわりを回した形)。prof = [[半径, 高さ], …] 下から上へ
  Ctx.prototype.lathe = function (g, cu, cv, prof, seg, cl, cl2) {
    for (var i = 0; i < seg; i++) {
      var a1 = i / seg * Math.PI * 2, a2 = (i + 1) / seg * Math.PI * 2;
      for (var j = 0; j < prof.length - 1; j++) {
        var r0 = prof[j][0], h0 = prof[j][1], r1 = prof[j + 1][0], h1 = prof[j + 1][1];
        var c = (cl2 && j % 2) ? cl2 : cl;
        var A = [cu + r0 * Math.cos(a1), cv + r0 * Math.sin(a1), h0], B = [cu + r0 * Math.cos(a2), cv + r0 * Math.sin(a2), h0];
        var C = [cu + r1 * Math.cos(a2), cv + r1 * Math.sin(a2), h1], D = [cu + r1 * Math.cos(a1), cv + r1 * Math.sin(a1), h1];
        // 外向き: (A→B)×(A→D) が外を向く並び。ふたの所は三角に
        if (r1 < 0.001) this.tri(g, A, B, D, c);
        else if (r0 < 0.001) this.tri(g, A, D, C, c);
        else this.quad(g, A, B, C, D, c);
      }
    }
  };

  // 壁の面(facade)。s = 外から見て右へ、t = 外へ出る量
  function faces(bw, bd, v0) {
    var v1 = v0 + bd;
    return {
      front: { w: bw, m: function (s, t, h) { return [s, v0 - t, h]; } },
      right: { w: bd, m: function (s, t, h) { return [bw / 2 + t, v0 + bd / 2 + s, h]; } },
      back: { w: bw, m: function (s, t, h) { return [-s, v1 + t, h]; } },
      left: { w: bd, m: function (s, t, h) { return [-bw / 2 - t, v0 + bd / 2 - s, h]; } }
    };
  }
  Ctx.prototype.frect = function (g, F, s0, s1, h0, h1, t, cl, uv) {
    this.quad(g, F.m(s0, t, h0), F.m(s1, t, h0), F.m(s1, t, h1), F.m(s0, t, h1), cl, uv);
  };
  Ctx.prototype.fbox = function (g, F, s0, s1, h0, h1, t0, t1, cl) {   // 壁から出っぱる箱
    var p = [F.m(s0, t0, h0), F.m(s1, t1, h1)];
    this.box(g, Math.min(p[0][0], p[1][0]), Math.max(p[0][0], p[1][0]), Math.min(p[0][1], p[1][1]), Math.max(p[0][1], p[1][1]), h0, h1, cl, null, true);
  };
  Ctx.prototype.farch = function (g, F, s0, s1, h0, h1, t, cl) {      // 上が半円の形
    var r = (s1 - s0) / 2, cs = (s0 + s1) / 2, hs = h1 - r;
    if (hs > h0) this.frect(g, F, s0, s1, h0, hs, t, cl);
    var n = 8;
    for (var i = 0; i < n; i++) {
      var a1 = Math.PI * i / n, a2 = Math.PI * (i + 1) / n;
      this.tri(g, F.m(cs, t, hs), F.m(cs + r * Math.cos(a1), t, hs + r * Math.sin(a1)), F.m(cs + r * Math.cos(a2), t, hs + r * Math.sin(a2)), cl);
    }
  };
  Ctx.prototype.fcircle = function (g, F, cs, ch, r, t, cl) {
    var n = 12;
    for (var i = 0; i < n; i++) {
      var a1 = Math.PI * 2 * i / n, a2 = Math.PI * 2 * (i + 1) / n;
      this.tri(g, F.m(cs, t, ch), F.m(cs + r * Math.cos(a1), t, ch + r * Math.sin(a1)), F.m(cs + r * Math.cos(a2), t, ch + r * Math.sin(a2)), cl);
    }
  };

  // ---------- 看板の文字(キャンバス) ----------
  function signTex(text, fg, bg, w, h) {
    var cv = document.createElement('canvas'); cv.width = w; cv.height = h;
    var g = cv.getContext('2d');
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = fg; g.lineWidth = Math.max(3, h * 0.05); g.strokeRect(h * 0.08, h * 0.08, w - h * 0.16, h - h * 0.16);
    g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle';
    var size = h * 0.5;
    g.font = '700 ' + size + "px 'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',serif";
    while (g.measureText(text).width > w * 0.86 && size > 10) { size -= 2; g.font = '700 ' + size + "px 'Hiragino Mincho ProN','Yu Mincho','Noto Serif JP',serif"; }
    g.fillText(text, w / 2, h * 0.54);
    var t = new THREE_.CanvasTexture(cv); t.colorSpace = THREE_.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  function tileTex() {
    var cv = document.createElement('canvas'); cv.width = 128; cv.height = 128;
    var g = cv.getContext('2d');
    g.fillStyle = '#ffffff'; g.fillRect(0, 0, 128, 128);
    g.fillStyle = '#c9c9c9';
    for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
      var x = i * 32 + 16, y = j * 32 + 16;
      g.beginPath(); g.moveTo(x, y - 11); g.lineTo(x + 11, y); g.lineTo(x, y + 11); g.lineTo(x - 11, y); g.closePath(); g.fill();
      g.beginPath(); g.arc(x, y, 3.5, 0, Math.PI * 2); g.fillStyle = '#ffffff'; g.fill(); g.fillStyle = '#c9c9c9';
    }
    g.strokeStyle = '#e4e4e4'; g.lineWidth = 2;
    for (i = 0; i <= 4; i++) { g.beginPath(); g.moveTo(i * 32, 0); g.lineTo(i * 32, 128); g.stroke(); g.beginPath(); g.moveTo(0, i * 32); g.lineTo(128, i * 32); g.stroke(); }
    var t = new THREE_.CanvasTexture(cv); t.wrapS = t.wrapT = THREE_.RepeatWrapping; t.colorSpace = THREE_.SRGBColorSpace;
    return t;
  }

  var RND = 7; function rnd() { RND = (RND * 16807) % 2147483647; return (RND - 1) / 2147483646; }
  // ---------- 1つの建物 ----------
  var M = {};
  function buildOne(scene, b) {
    var p = plots[b.plot]; if (!p) return;
    var fr = plotFrame(p);
    var bw = b.width, bd = b.depth, sb = b.setback, v0 = sb, v1 = sb + bd;
    // 床の高さ = 建物の4すみの地面のいちばん高い所
    var zs = [];
    [[-bw / 2, v0], [bw / 2, v0], [bw / 2, v1], [-bw / 2, v1], [0, 0]].forEach(function (q) { var xy = fr.toXY(q[0], q[1]); zs.push(hT(xy[0], xy[1])); });
    var zTop = Math.max.apply(null, zs), zLow = Math.min.apply(null, zs);
    var c = new Ctx(fr, zTop + 0.25), PL = PLAN[b.plot] || planOf(b, p), T = PL.T;
    PL.z0 = zTop + 0.25;
    var g = new Geo(), gl = new Geo(), gt = new Geo();     // ふつう / 光る窓 / タイル
    var wall = col(b.wall), wall2 = b.wall2 ? col(b.wall2) : wall, trim = col(b.trim || '#efe7d6');
    var glass = b.light === 'cool' ? col('#7f97b3') : col('#8a7a5e'), dark = col('#2b2a2e');
    var G1 = 3.6, FH = 3.2, H = G1 + FH * (b.floors - 1);
    // 土台(石)
    c.box(g, -bw / 2 - 0.25, bw / 2 + 0.25, v0 - 0.25, v1 + 0.25, zLow - zTop - 0.6 - 0.25, 0, col('#b9ab8e'));
    // 壁(厚さ 0.2m の4枚。正面の1階に入口の穴)
    function wbox(u0, u1, va, vb, h0, h1, bottom) {
      if (h0 < G1) c.box(g, u0, u1, va, vb, h0, Math.min(h1, G1), wall2, null, bottom);
      if (h1 > G1) c.box(g, u0, u1, va, vb, Math.max(h0, G1), h1, wall, null, bottom && h0 >= G1);
    }
    var dwid = PL.dwid, dh = 2.7, ds0 = -dwid / 2, ds1 = dwid / 2;
    wbox(-bw / 2, -bw / 2 + T, v0, v1, 0, H); wbox(bw / 2 - T, bw / 2, v0, v1, 0, H);
    wbox(-bw / 2 + T, bw / 2 - T, v1 - T, v1, 0, H);
    wbox(-bw / 2 + T, ds0, v0, v0 + T, 0, H); wbox(ds1, bw / 2 - T, v0, v0 + T, 0, H);
    var ar = dwid / 2, ahs = dh - ar;
    function archH(s) { return ahs + Math.sqrt(Math.max(0, ar * ar - s * s)); }
    if (b.door.arch) {          // 上が丸い入口: 細切れにして、穴の上の壁を作る
      var NA = 10, plas = col('#efe6d6');
      for (var ai = 0; ai < NA; ai++) {
        var sa = ds0 + dwid * ai / NA, sb2 = ds0 + dwid * (ai + 1) / NA, ha = archH(sa), hb3 = archH(sb2);
        c.quad(g, [sa, v0, ha], [sb2, v0, hb3], [sb2, v0, G1], [sa, v0, G1], wall2);
        c.quad(M.gIn, [sb2, v0 + T, hb3], [sa, v0 + T, ha], [sa, v0 + T, G1], [sb2, v0 + T, G1], plas);
        c.quad(M.gIn, [sa, v0 + T, ha], [sb2, v0 + T, hb3], [sb2, v0, hb3], [sa, v0, ha], shade(wall2, 0.8));
      }
      wbox(ds0, ds1, v0, v0 + T, G1, H);
    } else wbox(ds0, ds1, v0, v0 + T, dh, H, true);
    function ring(h0, h1, e, cl) {
      c.box(g, -bw / 2 - e, bw / 2 + e, v0 - e, v0, h0, h1, cl, null, true); c.box(g, -bw / 2 - e, bw / 2 + e, v1, v1 + e, h0, h1, cl, null, true);
      c.box(g, -bw / 2 - e, -bw / 2, v0, v1, h0, h1, cl, null, true); c.box(g, bw / 2, bw / 2 + e, v0, v1, h0, h1, cl, null, true);
    }
    // 階ごとの帯
    for (var fl = 1; fl < b.floors; fl++) { var hb = G1 + FH * (fl - 1); ring(hb - 0.12, hb + 0.12, 0.12, trim); }
    ring(H - 0.05, H + 0.3, 0.22, trim);   // 軒の帯
    var F = faces(bw, bd, v0);
    // タイルの帯(アスレホ)
    if (b.tiles) {
      var tc = col(b.tiles);
      ['front', 'right', 'left'].forEach(function (k) {
        var Fk = F[k], L = Fk.w / 0.9;
        c.frect(gt, Fk, -Fk.w / 2, Fk.w / 2, 0.0, 0.9, 0.02, tc, [[0, 0], [L, 0], [L, 1], [0, 1]]);
      });
    }
    // ---- 1階の正面: 入口とショーウィンドウ ----
    var Fr = F.front;
    var dcol = col(b.door.color), frame = trim;
    function FI(Fk) { return { w: Fk.w, m: function (s, t, h) { return Fk.m(-s, t, h); } }; }   // 内がわを向く面
    var paneIn = col('#dbe8f0'), tIn = -T - 0.012;
    function opening(s0, s1, h0, h1, arch, colPane, gpane) {
      if (arch) { c.farch(g, Fr, s0 - 0.14, s1 + 0.14, h0, h1 + 0.14, 0.03, frame); c.farch(gpane, Fr, s0, s1, h0, h1, 0.05, colPane); }
      else { c.frect(g, Fr, s0 - 0.14, s1 + 0.14, h0, h1 + 0.14, 0.03, frame); c.frect(gpane, Fr, s0, s1, h0, h1, 0.05, colPane); }
    }
    // 入口のふち(わくだけ。戸は内がわに開けてある)
    if (b.door.arch) {
      c.frect(g, Fr, ds0 - 0.14, ds0, 0, ahs, 0.03, frame); c.frect(g, Fr, ds1, ds1 + 0.14, 0, ahs, 0.03, frame);
      for (var fi = 0; fi < 10; fi++) {
        var fa1 = Math.PI * fi / 10, fa2 = Math.PI * (fi + 1) / 10, r1 = ar, r2 = ar + 0.14;
        c.quad(g, Fr.m(r1 * Math.cos(fa1), 0.03, ahs + r1 * Math.sin(fa1)), Fr.m(r2 * Math.cos(fa1), 0.03, ahs + r2 * Math.sin(fa1)),
          Fr.m(r2 * Math.cos(fa2), 0.03, ahs + r2 * Math.sin(fa2)), Fr.m(r1 * Math.cos(fa2), 0.03, ahs + r1 * Math.sin(fa2)), frame);
      }
    } else {
      c.frect(g, Fr, ds0 - 0.14, ds0, 0, dh, 0.03, frame); c.frect(g, Fr, ds1, ds1 + 0.14, 0, dh, 0.03, frame);
      c.frect(g, Fr, ds0 - 0.14, ds1 + 0.14, dh, dh + 0.14, 0.03, frame);
    }
    (b.door.wide ? [[ds0, 1, dwid / 2], [ds1, -1, dwid / 2]] : [[ds0, 1, dwid]]).forEach(function (L) {   // 開いた戸
      var hu = L[0] + L[1] * 0.04, lw = L[2] - 0.06, lh = b.door.arch ? ahs + ar * 0.55 : dh - 0.04;
      c.box(M.gIn, Math.min(hu, hu + L[1] * 0.06), Math.max(hu, hu + L[1] * 0.06), v0 + T + 0.03, v0 + T + 0.03 + lw, 0.02, lh, dcol);
      c.box(M.gIn, Math.min(hu, hu + L[1] * 0.075), Math.max(hu, hu + L[1] * 0.075), v0 + T + 0.15, v0 + T + lw - 0.12, 0.25, lh * 0.45, shade(dcol, 0.85));
      c.box(M.gIn, Math.min(hu, hu + L[1] * 0.075), Math.max(hu, hu + L[1] * 0.075), v0 + T + 0.15, v0 + T + lw - 0.12, lh * 0.52, lh - 0.2, shade(dcol, 0.85));
    });
    c.fbox(g, Fr, -dwid / 2 - 0.3, dwid / 2 + 0.3, -0.25, 0.0, 0, 0.6, col('#a59a86'));     // 戸の前の段
    var room = (bw - dwid) / 2 - 0.6;
    if (room > 1.0) {
      var sw = Math.min(2.4, room - 0.2);
      [-1, 1].forEach(function (sg) {
        var cs = sg * (dwid / 2 + 0.4 + room / 2);
        opening(cs - sw / 2, cs + sw / 2, 0.7, 2.7, b.door.arch, glass, gl);
        if (b.door.arch) c.farch(M.gWin, FI(Fr), -cs - sw / 2, -cs + sw / 2, 0.7, 2.7, tIn, paneIn); else c.frect(M.gWin, FI(Fr), -cs - sw / 2, -cs + sw / 2, 0.7, 2.7, tIn, paneIn);
        c.fbox(M.gIn, Fr, cs - sw / 2 - 0.12, cs + sw / 2 + 0.12, 0.6, 0.7, -T - 0.25, -T, trim);
        c.fbox(g, Fr, cs - sw / 2 - 0.15, cs + sw / 2 + 0.15, 0.55, 0.7, 0, 0.25, trim);     // 窓の下の台
      });
    }
    // 日よけ(しま模様)
    if (b.awning) {
      var aw0 = -bw / 2 + 0.3, aw1 = bw / 2 - 0.3, ah = 3.25, ac1 = col(b.awning.color), ac2 = b.awning.stripe ? col(b.awning.stripe) : ac1;
      var n = Math.max(3, Math.round((aw1 - aw0) / 0.6));
      for (var i = 0; i < n; i++) {
        var s0 = aw0 + (aw1 - aw0) * i / n, s1 = aw0 + (aw1 - aw0) * (i + 1) / n, ccl = i % 2 ? ac2 : ac1;
        c.quad(g, Fr.m(s0, 1.4, ah - 0.65), Fr.m(s1, 1.4, ah - 0.65), Fr.m(s1, 0.02, ah), Fr.m(s0, 0.02, ah), ccl);
        c.quad(g, Fr.m(s0, 0.02, ah - 0.02), Fr.m(s1, 0.02, ah - 0.02), Fr.m(s1, 1.4, ah - 0.67), Fr.m(s0, 1.4, ah - 0.67), shade(ccl, 0.7));
        c.quad(g, Fr.m(s0, 1.4, ah - 0.95), Fr.m(s1, 1.4, ah - 0.95), Fr.m(s1, 1.4, ah - 0.65), Fr.m(s0, 1.4, ah - 0.65), ccl);   // たれ
      }
    }
    // ---- 2階から上の窓 ----
    var ws = b.windows.shape, wwid = 1.1, whei = 1.65;
    var shut = b.windows.shutters ? col(b.windows.shutters) : null, flowerC = col('#d0413a'), leaf = col('#4f7a3a');
    function windowsOn(Fk, fl0, maxN) {
      var nwin = Math.max(1, Math.min(maxN, Math.floor((Fk.w - 0.8) / 2.3)));
      for (var fl = fl0; fl < b.floors; fl++) {
        var h0 = G1 + FH * (fl - 1) + 0.75;
        for (var k = 0; k < nwin; k++) {
          var cs = -Fk.w / 2 + Fk.w * (k + 0.5) / nwin, s0 = cs - wwid / 2, s1 = cs + wwid / 2;
          if (ws === 'round') c.fcircle(M.gWin, FI(Fk), -cs, h0 + 0.85, 0.58, tIn, paneIn);
          else if (ws === 'arch') c.farch(M.gWin, FI(Fk), -s1, -s0, h0, h0 + whei, tIn, paneIn);
          else c.frect(M.gWin, FI(Fk), -s1, -s0, h0, h0 + whei, tIn, paneIn);
          c.fbox(M.gIn, Fk, s0 - 0.1, s1 + 0.1, h0 - 0.07, h0, -T - 0.2, -T, trim);   // 内がわの窓台
          if (ws === 'round') { c.fcircle(g, Fk, cs, h0 + 0.85, 0.72, 0.03, trim); c.fcircle(gl, Fk, cs, h0 + 0.85, 0.58, 0.05, glass); }
          else if (ws === 'arch') { c.farch(g, Fk, s0 - 0.13, s1 + 0.13, h0 - 0.1, h0 + whei + 0.13, 0.03, trim); c.farch(gl, Fk, s0, s1, h0, h0 + whei, 0.05, glass); }
          else { c.frect(g, Fk, s0 - 0.13, s1 + 0.13, h0 - 0.1, h0 + whei + 0.13, 0.03, trim); c.frect(gl, Fk, s0, s1, h0, h0 + whei, 0.05, glass); }
          if (ws !== 'round') c.frect(g, Fk, cs - 0.04, cs + 0.04, h0, h0 + whei - (ws === 'arch' ? 0.55 : 0), 0.07, trim);   // 窓の桟
          if (shut && ws !== 'round') {
            c.frect(g, Fk, s0 - 0.62, s0 - 0.1, h0, h0 + whei - 0.05, 0.06, shut);
            c.frect(g, Fk, s1 + 0.1, s1 + 0.62, h0, h0 + whei - 0.05, 0.06, shut);
            for (var sl = 0; sl < 5; sl++) {
              var hh = h0 + 0.2 + sl * 0.28;
              c.frect(g, Fk, s0 - 0.6, s0 - 0.12, hh, hh + 0.05, 0.075, shade(shut, 0.75));
              c.frect(g, Fk, s1 + 0.12, s1 + 0.6, hh, hh + 0.05, 0.075, shade(shut, 0.75));
            }
          }
          if (b.windows.balcony && Fk === Fr) {
            c.fbox(g, Fk, s0 - 0.45, s1 + 0.45, h0 - 0.28, h0 - 0.12, 0, 0.7, col('#b9ab8e'));
            c.fbox(g, Fk, s0 - 0.45, s1 + 0.45, h0 + 0.78, h0 + 0.83, 0.62, 0.68, dark);       // 手すり
            for (var bb = 0; bb <= 8; bb++) { var ss = s0 - 0.45 + (s1 - s0 + 0.9) * bb / 8; c.fbox(g, Fk, ss - 0.02, ss + 0.02, h0 - 0.12, h0 + 0.8, 0.63, 0.67, dark); }
            c.fbox(g, Fk, s0 - 0.45, s0 - 0.41, h0 - 0.12, h0 + 0.8, 0.05, 0.67, dark);
            c.fbox(g, Fk, s1 + 0.41, s1 + 0.45, h0 - 0.12, h0 + 0.8, 0.05, 0.67, dark);
            if (b.windows.flowers) {
              c.fbox(g, Fk, s0 - 0.35, s1 + 0.35, h0 - 0.12, h0 + 0.12, 0.45, 0.62, col('#a0522d'));
              for (var fw = 0; fw < 6; fw++) {
                var fs = s0 - 0.3 + (s1 - s0 + 0.6) * (fw + 0.5) / 6;
                c.fbox(g, Fk, fs - 0.11, fs + 0.11, h0 + 0.1, h0 + 0.3, 0.43, 0.64, leaf);
                c.fbox(g, Fk, fs - 0.07, fs + 0.07, h0 + 0.27, h0 + 0.4, 0.46, 0.6, (fw % 3 === 2) ? col('#f4efe6') : flowerC);
              }
            }
          } else {
            c.fbox(g, Fk, s0 - 0.18, s1 + 0.18, h0 - 0.2, h0 - 0.08, 0, 0.22, trim);           // 窓の下の台
            if (b.windows.flowers) {
              c.fbox(g, Fk, s0 - 0.05, s1 + 0.05, h0 - 0.08, h0 + 0.12, 0.02, 0.24, col('#a0522d'));
              for (var fx = 0; fx < 4; fx++) { var f2 = s0 + (s1 - s0) * (fx + 0.5) / 4; c.fbox(g, Fk, f2 - 0.09, f2 + 0.09, h0 + 0.1, h0 + 0.28, 0.04, 0.22, fx % 2 ? leaf : flowerC); }
            }
          }
        }
      }
    }
    windowsOn(Fr, 1, 4);
    windowsOn(F.right, 1, 3); windowsOn(F.left, 1, 3); windowsOn(F.back, 1, 3);
    if (b.floors === 1) {   // 平屋は横にも小さい窓
      [F.right, F.left].forEach(function (Fk) { c.frect(g, Fk, -0.6, 0.6, 1.2, 2.5, 0.03, trim); c.frect(gl, Fk, -0.48, 0.48, 1.3, 2.4, 0.05, glass); c.frect(M.gWin, FI(Fk), -0.48, 0.48, 1.3, 2.4, tIn, paneIn); });
    }
    // ---- 屋根 ----
    var rc = col(b.roof.color), rt = b.roof.type, e = 0.45;
    if (rt === 'gable' || rt === 'hip') {
      var u0 = -bw / 2 - e, u1 = bw / 2 + e, va = v0 - e, vb = v1 + e, rh = 1.2 + Math.min(bw, bd) * 0.18, top = H + 0.3 + rh, hb2 = H + 0.25;
      var du = u1 - u0, dv = vb - va, vm = (va + vb) / 2;
      var r = rt === 'gable' ? du / 2 : Math.max(0, (du - dv) / 2);
      c.quad(g, [u0, va, hb2], [u1, va, hb2], [r, vm, top], [-r, vm, top], rc);
      c.quad(g, [u1, vb, hb2], [u0, vb, hb2], [-r, vm, top], [r, vm, top], shade(rc, 0.9));
      var endC = rt === 'gable' ? wall : shade(rc, 0.95);
      c.tri(g, [u1, va, hb2], [u1, vb, hb2], [r, vm, top], endC);
      c.tri(g, [u0, vb, hb2], [u0, va, hb2], [-r, vm, top], endC);
      // 瓦のすじ
      for (var rr = 1; rr < 7; rr++) {
        var tt = rr / 7, hh2 = hb2 + (top - hb2) * tt, vv = va + (vm - va) * tt;
        var uu = u0 + (rt === 'hip' ? (du / 2 - r) * tt : 0);
        c.quad(g, [uu, vv - 0.03, hh2 + 0.05], [-uu, vv - 0.03, hh2 + 0.05], [-uu, vv + 0.07, hh2 + 0.07], [uu, vv + 0.07, hh2 + 0.07], shade(rc, 0.8));
      }
    } else {   // 平らな屋根(flat / terrace / dome / mirador)
      var ph = rt === 'flat' ? 0.6 : 1.0;
      c.box(g, -bw / 2 - 0.2, bw / 2 + 0.2, v0 - 0.2, v0 + 0.15, H + 0.3, H + 0.3 + ph, trim);
      c.box(g, -bw / 2 - 0.2, bw / 2 + 0.2, v1 - 0.15, v1 + 0.2, H + 0.3, H + 0.3 + ph, trim);
      c.box(g, -bw / 2 - 0.2, -bw / 2 + 0.15, v0, v1, H + 0.3, H + 0.3 + ph, trim);
      c.box(g, bw / 2 - 0.15, bw / 2 + 0.2, v0, v1, H + 0.3, H + 0.3 + ph, trim);
      minusRect([-bw / 2 + 0.15, bw / 2 - 0.15, v0 + 0.15, v1 - 0.15], PL.roofUp && PL.st ? [PL.st.u0, PL.st.u1, PL.st.v0, PL.st.v1] : null).forEach(function (q) {
        c.box(g, q[0], q[1], q[2], q[3], H + 0.25, H + 0.32, rt === 'terrace' ? col('#c8714a') : col('#bdb3a2'));
      });
      if (rt === 'terrace') {      // 屋上テラス: パラソルと植木
        c.lathe(g, -bw * 0.18, v0 + bd * 0.45, [[0.04, H + 0.3], [0.04, H + 2.5]], 6, dark);
        c.lathe(g, -bw * 0.18, v0 + bd * 0.45, [[0.05, H + 2.2], [1.5, H + 2.25], [0.05, H + 2.75]], 12, rc, col('#f4efe6'));
        [[bw / 2 - 0.8, v0 + 0.8], [-bw / 2 + 0.8, v0 + 0.7], [bw / 2 - 0.8, v1 - 0.8]].forEach(function (q) {
          c.lathe(g, q[0], q[1], [[0.25, H + 0.3], [0.32, H + 0.8], [0.0, H + 0.8]], 8, col('#b5523b'));
          c.lathe(g, q[0], q[1], [[0.01, H + 0.75], [0.45, H + 1.1], [0.4, H + 1.5], [0.0, H + 1.75]], 8, leaf);
        });
        c.box(g, bw * 0.05, bw * 0.05 + 1.6, v0 + bd * 0.3, v0 + bd * 0.3 + 0.6, H + 0.3, H + 0.75, col('#2f5fa8'));   // ベンチ
      }
      if (rt === 'dome') {         // 小さな丸屋根
        var dr = Math.min(bw, bd) * 0.28, du0 = 0, dv0 = v0 + bd / 2, dh0 = H + 0.3;
        c.lathe(g, du0, dv0, [[dr, dh0], [dr, dh0 + 1.4], [dr * 1.08, dh0 + 1.5], [dr * 1.08, dh0 + 1.65]], 16, trim);
        var prof = []; for (var q2 = 0; q2 <= 6; q2++) { var a = q2 / 6 * Math.PI / 2; prof.push([dr * Math.cos(a), dh0 + 1.65 + dr * 1.1 * Math.sin(a)]); }
        c.lathe(g, du0, dv0, prof, 16, rc);
        c.lathe(g, du0, dv0, [[0.12, dh0 + 1.6 + dr * 1.1], [0.12, dh0 + 2.3 + dr * 1.1], [0.0, dh0 + 2.5 + dr * 1.1]], 6, col('#d4af37'));
        for (var wi = 0; wi < 8; wi++) {
          var aa = wi / 8 * Math.PI * 2, wu = du0 + (dr + 0.01) * Math.cos(aa), wv = dv0 + (dr + 0.01) * Math.sin(aa);
          c.box(gl, wu - 0.15, wu + 0.15, wv - 0.15, wv + 0.15, dh0 + 0.3, dh0 + 1.1, glass);
        }
      }
      if (rt === 'mirador') {      // 見晴らしの小部屋
        var mu0 = -bw * 0.25, mu1 = bw * 0.25, mv0 = v0 + bd * 0.35, mv1 = v1 - 0.6, mh = H + 0.3;
        c.box(g, mu0, mu1, mv0, mv1, mh, mh + 2.6, wall);
        var Fm = { w: mu1 - mu0, m: function (s, t, h) { return [s, mv0 - t, h]; } };
        for (var mk = 0; mk < 2; mk++) { var mc = mu0 + (mu1 - mu0) * (mk + 0.5) / 2; c.farch(gl, Fm, mc - 0.45, mc + 0.45, mh + 0.6, mh + 2.1, 0.03, glass); }
        var mr = 1.0, e2 = 0.3;
        c.quad(g, [mu0 - e2, mv0 - e2, mh + 2.6], [mu1 + e2, mv0 - e2, mh + 2.6], [0, (mv0 + mv1) / 2, mh + 2.6 + mr], [0, (mv0 + mv1) / 2, mh + 2.6 + mr], rc);
        c.quad(g, [mu1 + e2, mv1 + e2, mh + 2.6], [mu0 - e2, mv1 + e2, mh + 2.6], [0, (mv0 + mv1) / 2, mh + 2.6 + mr], [0, (mv0 + mv1) / 2, mh + 2.6 + mr], shade(rc, 0.9));
        c.tri(g, [mu1 + e2, mv0 - e2, mh + 2.6], [mu1 + e2, mv1 + e2, mh + 2.6], [0, (mv0 + mv1) / 2, mh + 2.6 + mr], shade(rc, 0.95));
        c.tri(g, [mu0 - e2, mv1 + e2, mh + 2.6], [mu0 - e2, mv0 - e2, mh + 2.6], [0, (mv0 + mv1) / 2, mh + 2.6 + mr], shade(rc, 0.95));
      }
    }
    if (b.chimney) {
      var chu = bw / 2 - 1.0, chv = v1 - 1.2, chTop = H + 0.3 + (rt === 'gable' || rt === 'hip' ? 1.2 + Math.min(bw, bd) * 0.18 + 0.4 : 1.6);
      c.box(g, chu - 0.35, chu + 0.35, chv - 0.35, chv + 0.35, H, chTop, wall);
      c.box(g, chu - 0.45, chu + 0.45, chv - 0.45, chv + 0.45, chTop, chTop + 0.2, trim);
      c.box(g, chu - 0.2, chu + 0.2, chv - 0.2, chv + 0.2, chTop + 0.2, chTop + 0.55, rc);
    }
    // 入口のランプ
    var lampP = [];
    [-1, 1].forEach(function (sg) {
      var s = sg * (dwid / 2 + 0.45);
      c.fbox(g, Fr, s - 0.03, s + 0.03, 2.5, 2.55, 0, 0.35, dark);
      var q = Fr.m(s, 0.35, 2.3); lampP.push(c.P(q[0], q[1], q[2]));
      c.fbox(g, Fr, s - 0.13, s + 0.13, 2.15, 2.5, 0.22, 0.48, dark);
    });

    // ---- 看板 ----
    if (b.sign && b.sign.text) {
      var st = signTex(b.sign.text, b.sign.color, b.sign.bg, 1024, 192);
      var sm = glow(new THREE_.MeshLambertMaterial({ map: st, emissive: 0xffffff, emissiveMap: st, emissiveIntensity: 0 }), 0.45);
      var gs = new Geo(), white = [1, 1, 1];
      if (b.sign.hanging) {
        var hs = Math.min(bw / 2 - 0.4, dwid / 2 + 1.2), hw = 1.5, hh0 = 2.95, hh1 = hh0 + 0.6;
        c.fbox(g, Fr, hs - 0.03, hs + 0.03, hh1 + 0.05, hh1 + 0.1, 0, hw + 0.3, dark);   // 腕木
        c.quad(gs, Fr.m(hs, 0.3, hh0), Fr.m(hs, 0.3 + hw, hh0), Fr.m(hs, 0.3 + hw, hh1), Fr.m(hs, 0.3, hh1), white);
        c.quad(gs, Fr.m(hs, 0.3 + hw, hh0), Fr.m(hs, 0.3, hh0), Fr.m(hs, 0.3, hh1), Fr.m(hs, 0.3 + hw, hh1), white);
      } else {
        var sw2 = Math.min(bw - 0.8, 5.4), sh0 = (b.awning ? 3.32 : 2.95), sh1 = sh0 + sw2 * 192 / 1024;
        if (sh1 > G1 - 0.05) { sh1 = G1 - 0.05; }
        c.quad(gs, Fr.m(-sw2 / 2, 0.08, sh0), Fr.m(sw2 / 2, 0.08, sh0), Fr.m(sw2 / 2, 0.08, sh1), Fr.m(-sw2 / 2, 0.08, sh1), white);
      }
      scene.add(gs.mesh(sm));
    }

    // ---- 前庭のもの ----
    (b.yard || []).forEach(function (it) {
      var u = it.x * (p.w - 1.0), v = Math.max(0.5, Math.min(sb - 0.4, it.y * sb)), ic = it.color ? col(it.color) : null;
      var wood = col('#8a5a3b'), iron = dark;
      switch (it.type) {
        case 'bench':
          c.box(g, u - 0.8, u + 0.8, v - 0.22, v + 0.22, 0.42, 0.5, ic || col('#2f5fa8'));
          c.box(g, u - 0.8, u + 0.8, v + 0.18, v + 0.24, 0.5, 0.95, ic || col('#2f5fa8'));
          [-0.7, 0.7].forEach(function (d) { c.box(g, u + d - 0.04, u + d + 0.04, v - 0.2, v + 0.2, 0, 0.42, iron); });
          break;
        case 'table':
          c.lathe(g, u, v, [[0.25, 0], [0.04, 0.05], [0.04, 0.72], [0.4, 0.72], [0.4, 0.76], [0.0, 0.76]], 12, ic || col('#f4efe6'));
          [-0.65, 0.65].forEach(function (d) { c.box(g, u + d - 0.2, u + d + 0.2, v - 0.2, v + 0.2, 0.44, 0.48, iron); c.box(g, u + d + (d > 0 ? 0.16 : -0.2), u + d + (d > 0 ? 0.2 : -0.16), v - 0.2, v + 0.2, 0.48, 0.9, iron); c.box(g, u + d - 0.02, u + d + 0.02, v - 0.02, v + 0.02, 0, 0.44, iron); });
          break;
        case 'umbrella':
          c.lathe(g, u, v, [[0.03, 0], [0.03, 2.3]], 6, iron);
          c.lathe(g, u, v, [[0.02, 2.0], [1.4, 2.05], [0.02, 2.55]], 12, ic || col('#d0413a'), col('#f4efe6'));
          c.lathe(g, u, v, [[0.3, 0], [0.3, 0.08], [0.0, 0.08]], 8, iron);
          break;
        case 'plant':
          c.lathe(g, u, v, [[0.22, 0], [0.3, 0.55], [0.0, 0.55]], 8, ic || col('#b5523b'));
          c.lathe(g, u, v, [[0.01, 0.5], [0.4, 0.8], [0.35, 1.2], [0.0, 1.4]], 8, leaf);
          break;
        case 'flowerbox':
          c.box(g, u - 0.6, u + 0.6, v - 0.2, v + 0.2, 0, 0.4, col('#a0522d'));
          for (var k = 0; k < 5; k++) { var fu = u - 0.5 + k * 0.25; c.box(g, fu - 0.09, fu + 0.09, v - 0.1, v + 0.1, 0.38, 0.6, leaf); c.box(g, fu - 0.06, fu + 0.06, v - 0.07, v + 0.07, 0.58, 0.7, ic || flowerC); }
          break;
        case 'tree_orange': case 'tree_olive':
          var isO = it.type === 'tree_orange';
          c.lathe(g, u, v, [[0.45, 0], [0.45, 0.4], [0.0, 0.4]], 10, col('#b9ab8e'));
          c.lathe(g, u, v, [[0.12, 0.4], [0.09, 1.7]], 6, col(isO ? '#6b4a32' : '#7a7266'));
          c.lathe(g, u, v, [[0.05, 1.4], [0.9, 1.8], [1.05, 2.4], [0.8, 2.95], [0.0, 3.15]], 10, col(isO ? '#3f6b3a' : '#8a9a6a'));
          if (isO) for (var o = 0; o < 9; o++) { var oa = o * 2.39, orr = 0.85 + (o % 3) * 0.1, oh = 1.9 + (o % 4) * 0.25; c.box(g, u + orr * Math.cos(oa) - 0.09, u + orr * Math.cos(oa) + 0.09, v + orr * Math.sin(oa) - 0.09, v + orr * Math.sin(oa) + 0.09, oh, oh + 0.18, col('#f08a24')); }
          break;
        case 'lamp':
          c.lathe(g, u, v, [[0.18, 0], [0.06, 0.3], [0.05, 3.0]], 8, iron);
          c.box(g, u - 0.2, u + 0.2, v - 0.2, v + 0.2, 3.0, 3.45, iron);
          lampP.push(c.P(u, v, 3.22));
          break;
        case 'chalkboard':
          c.quad(g, [u - 0.4, v - 0.25, 0], [u + 0.4, v - 0.25, 0], [u + 0.4, v, 1.1], [u - 0.4, v, 1.1], col('#2e3b33'));
          c.quad(g, [u + 0.4, v + 0.25, 0], [u - 0.4, v + 0.25, 0], [u - 0.4, v, 1.1], [u + 0.4, v, 1.1], col('#2e3b33'));
          c.quad(g, [u - 0.32, v - 0.235, 0.35], [u + 0.32, v - 0.235, 0.35], [u + 0.32, v - 0.035, 0.95], [u - 0.32, v - 0.035, 0.95], col('#e8e4d8'));
          break;
        case 'barrel':
          c.lathe(g, u, v, [[0.3, 0], [0.38, 0.25], [0.4, 0.45], [0.38, 0.65], [0.3, 0.9], [0.0, 0.9]], 10, wood, col('#5b4330'));
          break;
        case 'fountain_small':
          c.lathe(g, u, v, [[0.8, 0], [0.8, 0.45], [0.7, 0.45], [0.7, 0.3], [0.0, 0.3]], 14, col('#cdbb98'));
          c.lathe(g, u, v, [[0.69, 0.38], [0.0, 0.38]], 14, col('#5aa0c0'));
          c.lathe(g, u, v, [[0.12, 0.38], [0.1, 1.0], [0.35, 1.05], [0.35, 1.12], [0.0, 1.12]], 10, col('#cdbb98'));
          break;
        case 'bicycle':
          [-0.5, 0.5].forEach(function (d) { c.lathe(g, u + d, v, [[0.34, 0.0], [0.36, 0.02], [0.34, 0.7], [0.32, 0.68]], 3, iron); });
          c.box(g, u - 0.5, u + 0.5, v - 0.02, v + 0.02, 0.5, 0.55, ic || col('#d0413a'));
          c.box(g, u - 0.05, u + 0.05, v - 0.02, v + 0.02, 0.35, 0.9, ic || col('#d0413a'));
          break;
      }
    });

    try { interior(c, PL, b); } catch (e) { console.error('お店の中を作れませんでした', b.plot, e); }
    var mesh = g.mesh(M.base); scene.add(mesh);
    scene.add(gl.mesh(b.light === 'cool' ? M.cool : (b.light === 'none' ? M.off : M.warm)));
    if (gt.p.length) scene.add(gt.mesh(M.tile));
    if (b.light !== 'none') lampP.forEach(function (q) { M.lamps.push(q); });
  }

  // ---------- お店の中(床・壁・天井・階段・家具) ----------
  function minusRect(r, h) {     // 四角 r から穴 h を抜いた四角たち
    if (!h || h[0] >= r[1] || h[1] <= r[0] || h[2] >= r[3] || h[3] <= r[2]) return [r];
    var out = [], va = Math.max(r[2], h[2]), vb = Math.min(r[3], h[3]);
    if (h[2] > r[2]) out.push([r[0], r[1], r[2], h[2]]);
    if (h[3] < r[3]) out.push([r[0], r[1], h[3], r[3]]);
    if (h[0] > r[0]) out.push([r[0], h[0], va, vb]);
    if (h[1] < r[1]) out.push([h[1], r[1], va, vb]);
    return out;
  }
  var KINDS = [['カフェ', 'cafe'], ['珈琲', 'cafe'], ['喫茶', 'cafe'], ['居酒屋', 'izakaya'], ['バル', 'izakaya'], ['パン', 'bakery'], ['花', 'flower'],
    ['宿', 'inn'], ['ホテル', 'inn'], ['アパート', 'apart'], ['レシデンシア', 'apart'], ['マンション', 'apart'], ['ブティック', 'boutique'], ['服', 'boutique'],
    ['本', 'books'], ['アイス', 'ice'], ['ヘラード', 'ice'], ['雑貨', 'zakka'], ['アクセ', 'jewel'], ['宝石', 'jewel'], ['ケーキ', 'cake'], ['菓子', 'cake'],
    ['くだもの', 'fruit'], ['果物', 'fruit'], ['八百屋', 'fruit']];
  var RECIPE = {   // 床の模様・腰の板の色・カウンター・後ろの棚・横の壁・まん中
    cafe:     { floor: 'wood', f1: '#9a6b45', f2: '#86593a', wains: '#24345e', counter: 1, back: 'jars', side: 'board', center: 'tables' },
    izakaya:  { floor: 'terra', f1: '#a8603f', f2: '#94543a', wains: '#5b3a24', counter: 1, back: 'bottles', side: 'lanterns', center: 'barrels' },
    bakery:   { floor: 'terra', f1: '#c98b5e', f2: '#b87b52', wains: '#3f6b4f', counter: 1, back: 'bread', side: 'bread', center: 'breadtable', glass: 'bread' },
    flower:   { floor: 'check', f1: '#e9e3d6', f2: '#9fb59a', wains: '#7d8a4e', counter: 1, back: 'pots', side: 'buckets', center: 'buckets' },
    inn:      { floor: 'wood', f1: '#7a5236', f2: '#6a4630', wains: '#5b4330', counter: 1, back: 'keys', side: 'sofa', center: 'lobby' },
    apart:    { floor: 'check', f1: '#e8e0cf', f2: '#2f5fa8', wains: '#24345e', counter: 0, back: 'mail', side: 'bench', center: 'lobby' },
    boutique: { floor: 'wood', f1: '#d8c7ad', f2: '#cbb89c', wains: '#c86a7a', counter: 1, back: 'clothes', side: 'racks', center: 'racks', mirror: 1 },
    books:    { floor: 'wood', f1: '#8a5d3a', f2: '#7a5132', wains: '#3f6b4f', counter: 1, back: 'books', side: 'books', center: 'booktable' },
    ice:      { floor: 'check', f1: '#f4efe6', f2: '#f2b8c6', wains: '#2f5fa8', counter: 1, back: 'jars', side: 'board', center: 'tables', glass: 'ice' },
    zakka:    { floor: 'wood', f1: '#a77a52', f2: '#966b46', wains: '#7d8a4e', counter: 1, back: 'goods', side: 'goods', center: 'goodstable' },
    jewel:    { floor: 'check', f1: '#efe8da', f2: '#24345e', wains: '#24345e', counter: 1, back: 'jewelboard', side: 'jewelcase', center: 'jewelcase', mirror: 1 },
    cake:     { floor: 'check', f1: '#f7efe4', f2: '#e7c9a5', wains: '#d0413a', counter: 1, back: 'jars', side: 'board', center: 'tables', glass: 'cake' },
    fruit:    { floor: 'terra', f1: '#b97852', f2: '#a86c4a', wains: '#3f6b4f', counter: 1, back: 'crates', side: 'crates', center: 'crates' },
    shop:     { floor: 'wood', f1: '#9a6b45', f2: '#86593a', wains: '#5b4330', counter: 1, back: 'goods', side: 'goods', center: 'goodstable' }
  };
  function kindOf(b) {
    if (b.kind && RECIPE[b.kind]) return b.kind;
    var n = b.name || '';
    for (var i = 0; i < KINDS.length; i++) if (n.indexOf(KINDS[i][0]) >= 0) return KINDS[i][1];
    return 'shop';
  }
  function night(n) {
    if (M.inMat) { M.inMat.emissiveIntensity = 0.32 + 0.38 * n; M.inMat.emissive.setHex(n > 0.5 ? 0xffd9a8 : 0xfff2e0); }
    if (M.winMat) { M.winMat.emissiveIntensity = 0.8 * (1 - n) + 0.05; M.winMat.emissive.setHex(n > 0.5 ? 0x24345e : 0xe8f2fa); }
  }
  var PAL = ['#d0413a', '#2f5fa8', '#3f6b4f', '#d4af37', '#7d3c6b', '#e07a2e', '#24345e', '#8a5a3b', '#c86a7a', '#5aa0c0', '#efe6d6', '#2b2a2e'];
  function pick() { return col(PAL[Math.floor(rnd() * PAL.length)]); }

  function interior(c, P, b) {
    var gi = M.gIn, R = RECIPE[kindOf(b)], T = P.T, s = P.st, lv = P.lv, H = P.H, nF = P.nF;
    var ui0 = P.ui0, ui1 = P.ui1, vi0 = P.vi0, vi1 = P.vi1, F = faces(P.bw, P.bd, P.v0);
    var hole = s ? [s.u0, s.u1, s.v0, s.v1] : null;
    var plaster = col('#efe6d6'), wains = col(R.wains), wood = col('#8a5a3b'), wood2 = col('#6b4a32'), iron = col('#2b2a2e'), white = col('#f4efe6');
    var leaf = col('#4f7a3a'), glassC = col('#cfe6ee');
    function B(u0, u1, v0, v1, h0, h1, cl, bottom) { c.box(gi, Math.min(u0, u1), Math.max(u0, u1), Math.min(v0, v1), Math.max(v0, v1), h0, h1, cl, null, bottom); }
    function up(r, h, cl) { c.quad(gi, [r[0], r[2], h], [r[1], r[2], h], [r[1], r[3], h], [r[0], r[3], h], cl); }
    function down(r, h, cl) { c.quad(gi, [r[0], r[3], h], [r[1], r[3], h], [r[1], r[2], h], [r[0], r[2], h], cl); }
    function FI(Fk) { return { w: Fk.w, m: function (q, t, h) { return Fk.m(-q, t, h); } }; }
    function lin(Fk, sa, sb, h0, h1, cl, t) { c.frect(gi, FI(Fk), -sb, -sa, h0, h1, t || (-T - 0.01), cl); }
    // 床の模様
    function floorPat(r, h, style, c1, c2) {
      var i, j, u, v;
      if (style === 'wood') {
        for (u = r[0], i = 0; u < r[1] - 0.001; u += 0.3, i++) { var k = 0.94 + rnd() * 0.1; up([u, Math.min(r[1], u + 0.3), r[2], r[3]], h, shade(i % 2 ? c1 : c2, k)); }
      } else {
        var q = style === 'check' ? 0.5 : 0.42;
        for (u = r[0], i = 0; u < r[1] - 0.001; u += q, i++) for (v = r[2], j = 0; v < r[3] - 0.001; v += q, j++) {
          var cl = style === 'check' ? ((i + j) % 2 ? c2 : c1) : shade(c1, 0.9 + rnd() * 0.16);
          up([u, Math.min(r[1], u + q), v, Math.min(r[3], v + q)], h, cl);
        }
      }
    }
    // ---- 階ごとに: 床・壁の内がわ・天井・明かり ----
    for (var k = 0; k < nF; k++) {
      var hf = lv[k], hc = k < nF - 1 ? lv[k + 1] - 0.22 : H, rr = [ui0, ui1, vi0, vi1];
      var hasUp = s && k < lv.length - 1;
      var parts = k === 0 ? [rr] : minusRect(rr, hole);
      parts.forEach(function (q) {
        if (k === 0) floorPat(q, hf + 0.01, R.floor, col(R.f1), col(R.f2));
        else floorPat(q, hf + 0.01, 'wood', col('#a77a52'), col('#966b46'));
      });
      (hasUp ? minusRect(rr, hole) : [rr]).forEach(function (q) { down(q, hc - 0.005, col('#fbf5ea')); });
      // 壁の内がわ(しっくい)と、腰の板
      var wc = k === 0 ? wains : col('#b9a68a');
      [F.left, F.right, F.back].forEach(function (Fk) {
        var hw = Fk.w / 2 - T;
        lin(Fk, -hw, hw, hf, hc, plaster); lin(Fk, -hw, hw, hf, hf + 0.9, wc, -T - 0.02); lin(Fk, -hw, hw, hf + 0.9, hf + 0.96, white, -T - 0.025);
      });
      var hw2 = P.bw / 2 - T, dw = P.dwid / 2;
      if (k === 0) {
        lin(F.front, -hw2, -dw, hf, hc, plaster); lin(F.front, dw, hw2, hf, hc, plaster);
        if (!b.door.arch) lin(F.front, -dw, dw, 2.7, hc, plaster); else lin(F.front, -dw, dw, P.G1, hc, plaster);
        lin(F.front, -hw2, -dw - 0.02, hf, hf + 0.9, wc, -T - 0.02); lin(F.front, dw + 0.02, hw2, hf, hf + 0.9, wc, -T - 0.02);
      } else {
        lin(F.front, -hw2, hw2, hf, hc, plaster); lin(F.front, -hw2, hw2, hf, hf + 0.9, wc, -T - 0.02); lin(F.front, -hw2, hw2, hf + 0.9, hf + 0.96, white, -T - 0.025);
      }
      // 天井の明かり(つり下げ)
      var lu = s ? (s.u1 + ui1) / 2 : 0, lvv = (vi0 + vi1) / 2;
      [[lu, lvv - P.bd * 0.18], [lu, lvv + P.bd * 0.18]].forEach(function (q) {
        B(q[0] - 0.01, q[0] + 0.01, q[1] - 0.01, q[1] + 0.01, hc - 0.42, hc, iron);
        c.lathe(gi, q[0], q[1], [[0.07, hc - 0.4], [0.3, hc - 0.6]], 10, k === 0 ? wains : iron);
        M.lamps.push(c.P(q[0], q[1], hc - 0.55));
      });
    }
    // ---- 階段(左の壁ぞい) ----
    if (s) {
      var tread = col('#7a5236'), side = col('#5b4330');
      for (var i = 0; i < lv.length - 1; i++) {
        var ha = lv[i], hb = lv[i + 1], n = Math.max(10, Math.round((hb - ha) / 0.19)), dv = (s.v1 - s.v0) / n, rise = (hb - ha) / n;
        for (var j = 0; j < n; j++) {
          var va = s.v0 + j * dv, top = ha + (j + 1) * rise;
          B(s.u0 + 0.01, s.u1, va, va + dv, top - rise - 0.06, top, j % 2 ? tread : shade(tread, 0.92), true);
          if (j % 3 === 0) B(s.u1 - 0.05, s.u1, va + dv / 2 - 0.025, va + dv / 2 + 0.025, top, top + 0.9, iron);   // 手すりの柱
          B(s.u1 - 0.06, s.u1 + 0.01, va, va + dv, top + 0.86, top + 0.92, wood2);                         // 手すり
        }
        c.quad(gi, [s.u1 + 0.005, s.v0, ha - 0.3], [s.u1 + 0.005, s.v1, hb - 0.3], [s.u1 + 0.005, s.v1, hb], [s.u1 + 0.005, s.v0, ha], side);   // 横板
        // 上の階の床の穴のふち
        var e0 = i + 1 < lv.length - 1 || !P.roofUp ? hb - 0.22 : H, e1 = hb;
        if (i + 1 === lv.length - 1 && P.roofUp) e0 = H;
        c.quad(gi, [s.u1, s.v1, e0], [s.u1, s.v0, e0], [s.u1, s.v0, e1], [s.u1, s.v1, e1], plaster);
        c.quad(gi, [s.u1, s.v0, e0], [s.u0, s.v0, e0], [s.u0, s.v0, e1], [s.u1, s.v0, e1], plaster);
      }
      // いちばん上の階(または屋上)の穴のまわりの手すり
      var ht = lv[lv.length - 1];
      for (var pv = s.v0; pv <= s.v1 + 0.01; pv += 0.6) B(s.u1, s.u1 + 0.05, pv - 0.025, pv + 0.025, ht, ht + 0.95, iron);
      B(s.u1, s.u1 + 0.06, s.v0, s.v1, ht + 0.92, ht + 0.98, wood2);
      for (var pu = s.u0; pu <= s.u1 + 0.01; pu += 0.55) B(pu - 0.025, pu + 0.025, s.v0 - 0.05, s.v0, ht, ht + 0.95, iron);
      B(s.u0, s.u1 + 0.06, s.v0 - 0.06, s.v0, ht + 0.92, ht + 0.98, wood2);
      if (P.roofUp) {   // 屋上の出入口の小さな屋根
        B(s.u0 - 0.05, s.u0 + 0.05, s.v1 - 0.05, s.v1 + 0.05, ht, ht + 2.3, iron);
      }
    }
    // ---- 家具 ----
    function blk(k, u0, u1, v0, v1) { P.blk.push({ k: k, r: [Math.min(u0, u1), Math.max(u0, u1), Math.min(v0, v1), Math.max(v0, v1)] }); }
    function chair(u, v, h, face) {   // face: 座る人が向く方向 +1/-1(u の向き)
      B(u - 0.2, u + 0.2, v - 0.2, v + 0.2, h + 0.43, h + 0.48, wood);
      B(u - face * 0.2, u - face * 0.16, v - 0.2, v + 0.2, h + 0.48, h + 0.95, wood);
      [[-0.17, -0.17], [0.17, -0.17], [-0.17, 0.17], [0.17, 0.17]].forEach(function (q) { B(u + q[0] - 0.02, u + q[0] + 0.02, v + q[1] - 0.02, v + q[1] + 0.02, h, h + 0.43, wood2); });
    }
    function table(u, v, h, k) {
      c.lathe(gi, u, v, [[0.25, h], [0.05, h + 0.06], [0.04, h + 0.72], [0.38, h + 0.72], [0.38, h + 0.76], [0.0, h + 0.76]], 12, white, iron);
      chair(u - 0.62, v, h, 1); chair(u + 0.62, v, h, -1);
      c.lathe(gi, u - 0.12, v + 0.05, [[0.05, h + 0.76], [0.045, h + 0.86], [0.0, h + 0.86]], 8, white);
      blk(k, u - 0.4, u + 0.4, v - 0.4, v + 0.4);
    }
    function stool(u, v, h) { c.lathe(gi, u, v, [[0.16, h], [0.03, h + 0.05], [0.03, h + 0.68], [0.19, h + 0.68], [0.19, h + 0.74], [0.0, h + 0.74]], 10, iron, col('#a0522d')); }
    function sofa(u0, u1, va, vb, h, cl) {
      var dir = va < vb ? 1 : -1;   // va = 背もたれのがわ
      B(u0, u1, va, vb, h + 0.12, h + 0.45, cl); B(u0, u1, va, va + dir * 0.22, h + 0.45, h + 0.9, shade(cl, 0.92));
      B(u0, u0 + 0.2, va, vb, h + 0.45, h + 0.65, shade(cl, 0.9)); B(u1 - 0.2, u1, va, vb, h + 0.45, h + 0.65, shade(cl, 0.9));
      B(u0 + 0.05, u0 + 0.12, va, vb, h, h + 0.12, wood2); B(u1 - 0.12, u1 - 0.05, va, vb, h, h + 0.12, wood2);
    }
    function sofaV(uw, va, vb, h, cl) {   // 壁(uw)を背にした ソファ(v の向きに長い)
      var dir = uw > 0 ? -1 : 1, u1 = uw + dir * 0.85;
      B(uw, u1, va, vb, h + 0.12, h + 0.45, cl); B(uw, uw + dir * 0.22, va, vb, h + 0.45, h + 0.9, shade(cl, 0.92));
      B(uw, u1, va, va + 0.2, h + 0.45, h + 0.65, shade(cl, 0.9)); B(uw, u1, vb - 0.2, vb, h + 0.45, h + 0.65, shade(cl, 0.9));
    }
    function plant(u, v, h, big) {
      var z = big ? 1.4 : 1;
      c.lathe(gi, u, v, [[0.18 * z, h], [0.24 * z, h + 0.42 * z], [0.0, h + 0.42 * z]], 8, col('#b5523b'));
      c.lathe(gi, u, v, [[0.01, h + 0.38 * z], [0.32 * z, h + 0.7 * z], [0.28 * z, h + 1.05 * z], [0.0, h + 1.3 * z]], 8, leaf);
    }
    function rug(u0, u1, v0, v1, h, cl) { B(u0, u1, v0, v1, h + 0.01, h + 0.03, cl); B(u0 + 0.15, u1 - 0.15, v0 + 0.15, v1 - 0.15, h + 0.03, h + 0.035, shade(cl, 0.8)); }
    function bed(u0, u1, v0, v1, h, cl) {   // v1 = 頭のがわ
      B(u0, u1, v0, v1, h + 0.1, h + 0.35, wood); B(u0 + 0.05, u1 - 0.05, v0 + 0.05, v1 - 0.05, h + 0.35, h + 0.55, white);
      B(u0 + 0.03, u1 - 0.03, v0 + 0.03, v0 + (v1 - v0) * 0.62, h + 0.4, h + 0.6, cl);
      B(u0 + 0.15, u1 - 0.15, v1 - 0.55, v1 - 0.15, h + 0.55, h + 0.68, white);
      B(u0, u1, v1 - 0.06, v1, h + 0.1, h + 1.1, wood2);
    }
    function crate(u, v, h, fc, tilt) {
      B(u - 0.32, u + 0.32, v - 0.24, v + 0.24, h, h + 0.3, col('#b08a5c'));
      for (var a = 0; a < 3; a++) for (var d = 0; d < 2; d++) {
        var fu = u - 0.2 + a * 0.2, fv = v - 0.1 + d * 0.2;
        c.lathe(gi, fu, fv, [[0.0, h + 0.24], [0.08, h + 0.29], [0.085, h + 0.34], [0.06, h + 0.39], [0.0, h + 0.41]], 6, shade(fc, 0.92 + rnd() * 0.16));
      }
    }
    function bucket(u, v, h, fc) {
      c.lathe(gi, u, v, [[0.13, h], [0.17, h + 0.32], [0.0, h + 0.32]], 8, col('#9aa3a8'));
      for (var a = 0; a < 5; a++) {
        var an = a * 1.26, fu = u + 0.08 * Math.cos(an), fv = v + 0.08 * Math.sin(an), fh = h + 0.62 + (a % 3) * 0.08;
        B(fu - 0.008, fu + 0.008, fv - 0.008, fv + 0.008, h + 0.3, fh, leaf);
        c.lathe(gi, fu, fv, [[0.0, fh - 0.05], [0.07, fh], [0.0, fh + 0.06]], 6, a === 4 ? white : fc);
      }
    }
    // 棚: 壁にそって(axis 'u' = 奥の壁 / 'v' = 横の壁)。d = 壁からの深さ
    function shelf(axis, a0, a1, wall, dir, h, k, kind, hgt) {
      hgt = hgt || 2.1;
      function X(a, d) { return axis === 'u' ? [a, wall + dir * d] : [wall + dir * d, a]; }
      function SB(aa, ab, da, db, h0, h1, cl) { var p1 = X(aa, da), p2 = X(ab, db); B(p1[0], p2[0], p1[1], p2[1], h0, h1, cl); }
      var dep = 0.42, sc = kind === 'books' ? wood2 : wood;
      if (kind === 'mail') {   // 郵便受け
        SB(a0, a1, 0, 0.3, h + 0.9, h + 1.7, col('#b08a3c'));
        for (var m = 0; m < 6; m++) for (var r2 = 0; r2 < 3; r2++) { var ma = a0 + 0.08 + (a1 - a0 - 0.16) * (m + 0.5) / 6; SB(ma - 0.12, ma + 0.12, 0.3, 0.32, h + 1.0 + r2 * 0.24, h + 1.18 + r2 * 0.24, col('#7a5a22')); }
        blk(k, X(a0, 0)[0], X(a1, 0.4)[0], X(a0, 0)[1], X(a1, 0.4)[1]); return;
      }
      if (kind === 'board' || kind === 'keys' || kind === 'jewelboard') {   // 壁の黒板・鍵の板・首かざりの板
        SB(a0, a1, 0, 0.04, h + 1.1, h + 2.1, kind === 'board' ? col('#2e3b33') : kind === 'keys' ? wood : col('#24345e'));
        for (var e = 0; e < 8; e++) for (var r3 = 0; r3 < 3; r3++) {
          var ea = a0 + 0.15 + (a1 - a0 - 0.3) * (e + 0.5) / 8, eh = h + 1.3 + r3 * 0.27;
          if (kind === 'board') SB(ea - 0.1, ea + 0.1, 0.04, 0.045, eh, eh + 0.03, white);
          else SB(ea - 0.025, ea + 0.025, 0.04, 0.07, eh - (kind === 'jewelboard' ? 0.12 : 0.04), eh, kind === 'keys' ? col('#d4af37') : (e % 2 ? col('#d4af37') : col('#d9dde2')));
        }
        return;
      }
      if (kind === 'lanterns') {   // 赤ちょうちん
        for (var l = 0; l < 3; l++) { var la = a0 + (a1 - a0) * (l + 0.5) / 3, lp = X(la, 0.35); c.lathe(gi, lp[0], lp[1], [[0.0, h + 2.0], [0.17, h + 2.08], [0.21, h + 2.3], [0.17, h + 2.52], [0.0, h + 2.6]], 10, col('#d63a2e'), col('#f0c0a0')); }
        return;
      }
      if (kind === 'racks' || kind === 'clothes') {   // 洋服かけ
        SB(a0, a0 + 0.04, 0.25, 0.29, h, h + 1.7, iron); SB(a1 - 0.04, a1, 0.25, 0.29, h, h + 1.7, iron); SB(a0, a1, 0.25, 0.29, h + 1.62, h + 1.66, iron);
        for (var cl2 = a0 + 0.12; cl2 < a1 - 0.1; cl2 += 0.14) SB(cl2 - 0.05, cl2 + 0.05, 0.08, 0.46, h + 0.65 + rnd() * 0.25, h + 1.6, pick());
        blk(k, X(a0, 0)[0], X(a1, 0.5)[0], X(a0, 0)[1], X(a1, 0.5)[1]); return;
      }
      if (kind === 'crates' || kind === 'buckets' || kind === 'bread' && axis === 'v' && false) {}
      if (kind === 'crates') {   // 段になった木箱
        for (var t2 = 0; t2 < 2; t2++) for (var a2 = a0 + 0.35; a2 < a1 - 0.3; a2 += 0.68) { var cp = X(a2, 0.3 + t2 * 0.5); crate(cp[0], cp[1], h + 0.55 - t2 * 0.35, col(['#e0402a', '#f08a24', '#e9c43a', '#7cb342', '#8e3b6b'][Math.floor(rnd() * 5)])); SB(a2 - 0.32, a2 + 0.32, 0.06 + t2 * 0.5, 0.54 + t2 * 0.5, h, h + 0.55 - t2 * 0.35, wood2); }
        blk(k, X(a0, 0)[0], X(a1, 1.0)[0], X(a0, 0)[1], X(a1, 1.0)[1]); return;
      }
      if (kind === 'buckets') {   // 段の花台とバケツ
        SB(a0, a1, 0, 0.45, h, h + 0.6, wood); SB(a0, a1, 0, 0.25, h + 0.6, h + 1.0, wood);
        for (var a3 = a0 + 0.2; a3 < a1 - 0.15; a3 += 0.34) { var bp = X(a3, 0.35), bq = X(a3, 0.13); bucket(bp[0], bp[1], h + 0.6, pick()); bucket(bq[0], bq[1], h + 1.0, pick()); }
        blk(k, X(a0, 0)[0], X(a1, 0.5)[0], X(a0, 0)[1], X(a1, 0.5)[1]); return;
      }
      // ふつうの棚: たて板・横板・品物
      SB(a0, a1, 0, 0.03, h, h + hgt, shade(sc, 0.8));
      for (var u2 = 0; u2 <= 1; u2 += 1) { var ua = u2 ? a1 - 0.04 : a0; SB(ua, ua + 0.04, 0, dep, h, h + hgt, sc); }
      var ns = Math.round(hgt / 0.45);
      for (var sl = 0; sl < ns; sl++) {
        var sh = h + 0.12 + sl * (hgt - 0.1) / ns;
        SB(a0, a1, 0, dep, sh - 0.03, sh, sc);
        var a = a0 + 0.06;
        while (a < a1 - 0.1) {
          var w, p;
          if (kind === 'books') { w = 0.035 + rnd() * 0.05; SB(a, a + w, 0.05, 0.3, sh, sh + 0.2 + rnd() * 0.12, pick()); }
          else if (kind === 'bottles') { w = 0.13; p = X(a + 0.065, 0.2); c.lathe(gi, p[0], p[1], [[0.045, sh], [0.045, sh + 0.2], [0.015, sh + 0.28], [0.015, sh + 0.33], [0.0, sh + 0.33]], 6, col(['#2f5a32', '#5b3a24', '#cfe6ee', '#8a2a2a'][Math.floor(rnd() * 4)])); }
          else if (kind === 'bread') { w = 0.3; SB(a + 0.02, a + 0.27, 0.06, 0.34, sh, sh + 0.05, col('#b08a5c')); p = X(a + 0.145, 0.2); c.lathe(gi, p[0], p[1], [[0.11, sh + 0.04], [0.12, sh + 0.09], [0.08, sh + 0.15], [0.0, sh + 0.17]], 8, shade(col('#c98a3e'), 0.85 + rnd() * 0.25)); }
          else if (kind === 'jars' || kind === 'pots') { w = 0.2; p = X(a + 0.1, 0.2); c.lathe(gi, p[0], p[1], kind === 'pots' ? [[0.06, sh], [0.08, sh + 0.12], [0.0, sh + 0.12]] : [[0.065, sh], [0.065, sh + 0.17], [0.05, sh + 0.2], [0.0, sh + 0.2]], 8, kind === 'pots' ? col('#b5523b') : (rnd() < 0.5 ? glassC : pick())); if (kind === 'pots') c.lathe(gi, p[0], p[1], [[0.01, sh + 0.11], [0.09, sh + 0.2], [0.0, sh + 0.3]], 6, leaf); }
          else if (kind === 'jewelcase') { w = 0.3; }
          else { w = 0.12 + rnd() * 0.16; if (rnd() < 0.5) SB(a, a + w - 0.02, 0.06, 0.34, sh, sh + 0.1 + rnd() * 0.22, pick()); else { p = X(a + w / 2, 0.2); c.lathe(gi, p[0], p[1], [[w * 0.35, sh], [w * 0.45, sh + 0.12], [w * 0.3, sh + 0.22], [0.0, sh + 0.22]], 8, pick()); } }
          a += w;
        }
      }
      blk(k, X(a0, 0)[0], X(a1, dep)[0], X(a0, 0)[1], X(a1, dep)[1]);
    }
    function glassCase(u0, u1, v0, v1, h, kind) {   // ガラスのケース(わくだけ・中が見える)
      B(u0, u1, v0, v1, h, h + 0.8, wood2); B(u0 + 0.03, u1 - 0.03, v0 + 0.03, v1 - 0.03, h + 0.8, h + 0.82, kind === 'jewel' ? col('#24345e') : white);
      [[u0, v0], [u1, v0], [u0, v1], [u1, v1]].forEach(function (q) { B(q[0] - 0.02, q[0] + 0.02, q[1] - 0.02, q[1] + 0.02, h + 0.8, h + 1.25, col('#c9c2b4')); });
      B(u0, u1, v0 - 0.02, v1 + 0.02, h + 1.23, h + 1.26, col('#c9c2b4'));
      var n = Math.max(2, Math.floor((u1 - u0) / 0.3));
      for (var i = 0; i < n; i++) for (var j = 0; j < 2; j++) {
        var cu = u0 + (u1 - u0) * (i + 0.5) / n, cv = v0 + (v1 - v0) * (j + 0.5) / 2, hh = h + 0.82;
        if (kind === 'cake') { var cc = col(['#f2b8c6', '#f4efe6', '#7a4a2a', '#e9c43a'][(i + j) % 4]); c.lathe(gi, cu, cv, [[0.11, hh], [0.11, hh + 0.08], [0.1, hh + 0.08], [0.1, hh + 0.14], [0.0, hh + 0.14]], 10, cc, white); c.lathe(gi, cu, cv, [[0.0, hh + 0.14], [0.02, hh + 0.16], [0.0, hh + 0.18]], 6, col('#d0413a')); }
        else if (kind === 'ice') { B(cu - 0.12, cu + 0.12, cv - 0.1, cv + 0.1, hh, hh + 0.07, col('#c9c2b4')); B(cu - 0.1, cu + 0.1, cv - 0.08, cv + 0.08, hh + 0.07, hh + 0.12, col(['#f2b8c6', '#f4efe6', '#7a4a2a', '#9fd39f', '#f6e27a', '#c6a3e0'][(i * 2 + j) % 6])); }
        else if (kind === 'bread') { c.lathe(gi, cu, cv, [[0.1, hh], [0.11, hh + 0.05], [0.07, hh + 0.1], [0.0, hh + 0.12]], 8, shade(col('#c98a3e'), 0.85 + rnd() * 0.25)); }
        else { B(cu - 0.1, cu + 0.1, cv - 0.07, cv + 0.07, hh, hh + 0.02, col('#f4efe6')); B(cu - 0.03, cu + 0.03, cv - 0.02, cv + 0.02, hh + 0.02, hh + 0.05, (i + j) % 2 ? col('#d4af37') : col('#d9dde2')); }
      }
    }
    function counter(u0, u1, v0, v1, h, k) {
      B(u0, u1, v0, v1, h, h + 0.95, wains); B(u0 - 0.04, u1 + 0.04, v0 - 0.06, v1 + 0.02, h + 0.95, h + 1.0, col('#b98a5a'));
      B(u0, u1, v0 - 0.01, v0, h + 0.1, h + 0.85, shade(wains, 0.85));
      blk(k, u0, u1, v0, v1);
    }
    // 1階(お店)
    var h0 = 0, L = s ? s.u1 + 0.4 : ui0 + 0.05, Rr = ui1 - 0.05, dw2 = P.dwid / 2;
    var vc0 = vi1 - 1.7, vc1 = vi1 - 1.12;     // カウンターの前と後ろ
    var kind = kindOf(b);
    if (R.counter) {
      var cu0 = Math.max(L + 0.6, -1.6), cu1 = Rr - 0.95;
      if (R.glass) { counter(cu0, cu1, vc0, vc1, h0, 0); glassCase(cu0 + 0.05, Math.min(cu1, cu0 + 1.9) - 0.05, vc0 + 0.03, vc1 - 0.03, h0 + 0.2, R.glass); }
      else counter(cu0, cu1, vc0, vc1, h0, 0);
      if (kind === 'cafe') { B(cu1 - 0.7, cu1 - 0.15, vc0 + 0.1, vc1 - 0.05, h0 + 1.0, h0 + 1.45, col('#c9c2b4')); B(cu1 - 0.62, cu1 - 0.23, vc0 + 0.05, vc0 + 0.12, h0 + 1.1, h0 + 1.3, iron); }
      if (kind === 'izakaya') for (var su = cu0 + 0.35; su < cu1 - 0.2; su += 0.65) stool(su, vc0 - 0.45, h0);
      if (kind === 'inn') c.lathe(gi, cu0 + 0.4, vc0 + 0.25, [[0.08, h0 + 1.0], [0.05, h0 + 1.06], [0.0, h0 + 1.08]], 8, col('#d4af37'));
      if (kind === 'fruit') { B(cu1 - 0.6, cu1 - 0.2, vc0 + 0.1, vc1 - 0.1, h0 + 1.0, h0 + 1.12, col('#c9c2b4')); c.lathe(gi, cu1 - 0.4, (vc0 + vc1) / 2, [[0.15, h0 + 1.12], [0.17, h0 + 1.16], [0.0, h0 + 1.16]], 10, col('#d9dde2')); }
    }
    P.kind = kind; if (R.counter) P.counter = { u0: cu0, u1: cu1, v0: vc0, v1: vc1 };
    if (R.back) shelf('u', L, Rr, vi1, -1, h0, 0, R.back, R.back === 'mail' ? 2 : 2.1);
    var sv0 = vi0 + 0.9, sv1 = (R.counter ? vc0 - 0.7 : vi1 - 0.9);
    if (sv1 - sv0 > 1.0 && R.side) {
      if (R.side === 'sofa' || R.side === 'bench') { sofaV(ui1, sv0 + 0.2, Math.min(sv1, sv0 + 2.2), h0, R.side === 'sofa' ? col('#7d3c6b') : col('#2f5fa8')); blk(0, ui1 - 0.85, ui1, sv0 + 0.2, Math.min(sv1, sv0 + 2.2)); plant(ui1 - 0.4, Math.min(sv1, sv0 + 2.2) + 0.45, h0, true); }
      else shelf('v', sv0, sv1, ui1, -1, h0, 0, R.side === 'jewelcase' ? 'jewelboard' : R.side);
      if (!s && R.side !== 'sofa' && R.side !== 'bench') shelf('v', sv0, sv1, ui0, 1, h0, 0, R.side === 'jewelcase' ? 'jewelboard' : R.side);
    }
    if (R.mirror) { var mu = s ? ui1 : ui0, md = s ? -1 : 1; B(mu + md * 0.02, mu + md * 0.06, vi0 + 0.35, vi0 + 0.95, h0 + 0.2, h0 + 2.1, col('#d4af37')); B(mu + md * 0.06, mu + md * 0.07, vi0 + 0.42, vi0 + 0.88, h0 + 0.28, h0 + 2.02, col('#dfeef5')); }
    // まん中の品物: 入口の通り道をさけて並べる
    var cL = (s ? s.u1 : ui0) + 0.75 + (R.side && !s ? 0.55 : 0), cR = ui1 - (R.side ? 1.25 : 0.7);
    var rows = [], vr = vi0 + 2.0;
    while (vr < (R.counter ? vc0 - 0.95 : vi1 - 1.2)) { rows.push(vr); vr += 1.75; }
    var lobbyDone = 0;
    rows.forEach(function (rv, ri) {
      for (var cu = cL; cu <= cR + 0.01; cu += 1.75) {
        if (Math.abs(cu) < dw2 + 0.55 && ri === 0) continue;
        switch (R.center) {
          case 'tables': table(cu, rv, h0, 0); break;
          case 'barrels':
            c.lathe(gi, cu, rv, [[0.3, h0], [0.38, h0 + 0.3], [0.4, h0 + 0.5], [0.38, h0 + 0.75], [0.3, h0 + 1.0], [0.0, h0 + 1.0]], 10, wood, col('#5b4330'));
            stool(cu - 0.6, rv, h0); stool(cu + 0.6, rv, h0); blk(0, cu - 0.4, cu + 0.4, rv - 0.4, rv + 0.4); break;
          case 'breadtable': case 'goodstable': case 'booktable':
            B(cu - 0.55, cu + 0.55, rv - 0.4, rv + 0.4, h0 + 0.7, h0 + 0.76, wood); [[-0.5, -0.35], [0.5, -0.35], [-0.5, 0.35], [0.5, 0.35]].forEach(function (q) { B(cu + q[0] - 0.03, cu + q[0] + 0.03, rv + q[1] - 0.03, rv + q[1] + 0.03, h0, h0 + 0.7, wood2); });
            for (var it = 0; it < 6; it++) {
              var iu = cu - 0.35 + (it % 3) * 0.35, iv = rv - 0.18 + Math.floor(it / 3) * 0.36, ih = h0 + 0.76;
              if (R.center === 'breadtable') c.lathe(gi, iu, iv, [[0.12, ih], [0.13, ih + 0.06], [0.08, ih + 0.12], [0.0, ih + 0.14]], 8, shade(col('#c98a3e'), 0.85 + rnd() * 0.25));
              else if (R.center === 'booktable') { var bh = 0.05 + Math.floor(rnd() * 4) * 0.04; B(iu - 0.12, iu + 0.12, iv - 0.15, iv + 0.15, ih, ih + bh, pick()); }
              else if (it % 2) B(iu - 0.1, iu + 0.1, iv - 0.1, iv + 0.1, ih, ih + 0.15 + rnd() * 0.15, pick()); else c.lathe(gi, iu, iv, [[0.08, ih], [0.12, ih + 0.12], [0.06, ih + 0.25], [0.0, ih + 0.25]], 8, pick());
            }
            blk(0, cu - 0.55, cu + 0.55, rv - 0.4, rv + 0.4); break;
          case 'buckets': B(cu - 0.5, cu + 0.5, rv - 0.35, rv + 0.35, h0, h0 + 0.5, wood); for (var bi = 0; bi < 4; bi++) bucket(cu - 0.25 + (bi % 2) * 0.5, rv - 0.15 + Math.floor(bi / 2) * 0.3, h0 + 0.5, pick()); blk(0, cu - 0.5, cu + 0.5, rv - 0.35, rv + 0.35); break;
          case 'crates': B(cu - 0.5, cu + 0.5, rv - 0.55, rv + 0.55, h0, h0 + 0.5, wood2); crate(cu - 0.17, rv - 0.27, h0 + 0.5, col('#e0402a')); crate(cu + 0.17, rv + 0.27, h0 + 0.5, col('#f08a24')); crate(cu - 0.17, rv + 0.27, h0 + 0.5, col('#7cb342')); crate(cu + 0.17, rv - 0.27, h0 + 0.5, col('#e9c43a')); blk(0, cu - 0.5, cu + 0.5, rv - 0.55, rv + 0.55); break;
          case 'racks': shelf('u', cu - 0.6, cu + 0.6, rv - 0.27, 1, h0, 0, 'racks'); break;
          case 'jewelcase': glassCase(cu - 0.55, cu + 0.55, rv - 0.3, rv + 0.3, h0, 'jewel'); blk(0, cu - 0.55, cu + 0.55, rv - 0.3, rv + 0.3); break;
          case 'lobby':   // 入口の広間: じゅうたん1枚・ひじかけいす2つ・小さな机・大きな植木だけ
            if (lobbyDone) break; lobbyDone = 1;
            var lc = (cL + cR) / 2 + 0.3; rug(lc - 1.2, lc + 1.2, rv - 0.9, rv + 0.9, h0, col('#a0522d'));
            B(lc - 0.35, lc + 0.35, rv - 0.25, rv + 0.25, h0 + 0.4, h0 + 0.45, wood); B(lc - 0.3, lc + 0.3, rv - 0.2, rv + 0.2, h0, h0 + 0.4, wood2);
            sofa(lc - 0.45, lc + 0.45, rv + 0.95, rv + 0.35, h0, col('#7d3c6b')); plant(lc - 1.0, rv + 0.75, h0, true);
            blk(0, lc - 0.5, lc + 0.5, rv - 0.3, rv + 0.95); break;
        }
      }
    });
    plant(ui1 - 0.4, vi0 + 0.45, h0);
    // 2階から上(すまい・宿の部屋)
    for (var f = 1; f < nF; f++) {
      var hf2 = lv[f], cl0 = s ? s.u1 + 0.5 : ui0 + 0.3, mid = (cl0 + ui1) / 2, room = kind === 'inn' || (f % 2 === 0);
      if (room) {   // 寝室
        bed(ui1 - 1.55, ui1 - 0.1, vi1 - 2.2, vi1 - 0.05, hf2, pick()); blk(f, ui1 - 1.55, ui1 - 0.1, vi1 - 2.2, vi1 - 0.05);
        B(ui1 - 2.05, ui1 - 1.65, vi1 - 0.5, vi1 - 0.05, hf2, hf2 + 0.55, wood); c.lathe(gi, ui1 - 1.85, vi1 - 0.27, [[0.1, hf2 + 0.55], [0.03, hf2 + 0.6], [0.03, hf2 + 0.85], [0.14, hf2 + 0.9], [0.0, hf2 + 1.05]], 8, white);
        if (vi1 - vi0 > 6) { bed(ui1 - 1.55, ui1 - 0.1, vi0 + 1.0, vi0 + 3.0, hf2, pick()); blk(f, ui1 - 1.55, ui1 - 0.1, vi0 + 1.0, vi0 + 3.0); }
        B(cl0, cl0 + 1.2, vi1 - 0.6, vi1 - 0.02, hf2, hf2 + 2.0, wood); blk(f, cl0, cl0 + 1.2, vi1 - 0.6, vi1);   // たんす
        rug(mid - 0.9, mid + 0.4, (vi0 + vi1) / 2 - 0.8, (vi0 + vi1) / 2 + 0.6, hf2, col('#2f5fa8'));
      } else {      // 居間
        rug(mid - 1.1, mid + 1.1, (vi0 + vi1) / 2 - 1.0, (vi0 + vi1) / 2 + 1.0, hf2, col(['#a0522d', '#7d3c6b', '#3f6b4f'][f % 3]));
        sofaV(ui1, (vi0 + vi1) / 2 - 1.0, (vi0 + vi1) / 2 + 1.0, hf2, col(['#2f5fa8', '#d0413a', '#7d8a4e'][f % 3])); blk(f, ui1 - 0.85, ui1, (vi0 + vi1) / 2 - 1.0, (vi0 + vi1) / 2 + 1.0);
        B(mid - 0.45, mid + 0.45, (vi0 + vi1) / 2 - 0.3, (vi0 + vi1) / 2 + 0.3, hf2 + 0.38, hf2 + 0.43, wood); B(mid - 0.4, mid + 0.4, (vi0 + vi1) / 2 - 0.25, (vi0 + vi1) / 2 + 0.25, hf2, hf2 + 0.38, wood2); blk(f, mid - 0.45, mid + 0.45, (vi0 + vi1) / 2 - 0.3, (vi0 + vi1) / 2 + 0.3);
        shelf('u', cl0, Math.min(ui1 - 0.2, cl0 + 2.2), vi1, -1, hf2, f, 'books', 1.8);
        table(cl0 + 0.9, vi0 + 1.4, hf2, f);
        plant(ui1 - 0.4, vi1 - 0.45, hf2, true);
      }
    }
  }

  // 空き区画: 石の床と「募集中」の札
  function buildEmpty(scene, p, gEmpty) {
    var fr = plotFrame(p), z = hT(p.x, p.y);
    var c = new Ctx(fr, z + 0.05);
    c.box(gEmpty, -p.w / 2 + 0.3, p.w / 2 - 0.3, 0.4, p.d - 0.4, -0.3, 0.06, col('#d8cdb4'));
    [[-p.w / 2 + 0.3, 0.4], [p.w / 2 - 0.3, 0.4], [p.w / 2 - 0.3, p.d - 0.4], [-p.w / 2 + 0.3, p.d - 0.4]].forEach(function (q) {
      c.box(gEmpty, q[0] - 0.08, q[0] + 0.08, q[1] - 0.08, q[1] + 0.08, 0, 0.7, col('#8a5a3b'));
    });
    c.box(gEmpty, -0.05, 0.05, 1.0, 1.1, 0, 1.3, col('#8a5a3b'));
    var st = signTex(p.id + ' 空き区画', '#3a2a1a', '#efe2c4', 512, 160);
    var sm = new THREE_.MeshLambertMaterial({ map: st }), gs = new Geo(), F = { m: function (s, t, h) { return [s, 1.0 - t, h]; } };
    c.quad(gs, F.m(-0.55, 0.06, 1.05), F.m(0.55, 0.06, 1.05), F.m(0.55, 0.06, 1.4), F.m(-0.55, 0.06, 1.4), [1, 1, 1]);
    scene.add(gs.mesh(sm));
  }


  // ---------- 道路(石畳の車道・一段高い歩道・縁石・まん中の石の溝・街灯・お店の前のタイル) ----------
  function canvasTex(draw, n) {
    var cv = document.createElement('canvas'); cv.width = cv.height = n || 256;
    draw(cv.getContext('2d'), cv.width);
    var t = new THREE_.CanvasTexture(cv); t.wrapS = t.wrapT = THREE_.RepeatWrapping; t.colorSpace = THREE_.SRGBColorSpace; t.anisotropy = 4;
    return t;
  }
  function cobbleTex() {   // 512px = 2m。大きさ・色のちがう丸っこい石を、ずらしながら並べる(古いスペインの石畳)
    return canvasTex(function (g, n) {
      g.fillStyle = '#4e463d'; g.fillRect(0, 0, n, n);
      var y = 0;
      while (y < n - 4) {
        var h = Math.min(n - y, 30 + rnd() * 16), x = -rnd() * 30;
        while (x < n) {
          var w = h * (0.8 + rnd() * 0.7), k = 0.72 + rnd() * 0.42, wa = rnd();
          var c = [Math.round((150 + wa * 18) * k), Math.round((140 + wa * 6) * k), Math.round((124 - wa * 8) * k)];
          var x0 = x + 2.5 + rnd() * 1.5, y0 = y + 2.5 + rnd() * 1.5, ww = Math.max(2, w - 5 - rnd() * 2), hh = Math.max(2, h - 5 - rnd() * 2), rr = Math.min(ww, hh) * 0.38;
          [0, n].forEach(function (off) {
            g.fillStyle = 'rgb(' + c + ')';
            g.beginPath(); g.moveTo(x0 + rr - off, y0); g.arcTo(x0 + ww - off, y0, x0 + ww - off, y0 + hh, rr); g.arcTo(x0 + ww - off, y0 + hh, x0 - off, y0 + hh, rr);
            g.arcTo(x0 - off, y0 + hh, x0 - off, y0, rr); g.arcTo(x0 - off, y0, x0 + ww - off, y0, rr); g.closePath(); g.fill();
            g.fillStyle = 'rgba(255,255,255,0.12)'; g.beginPath(); g.ellipse(x0 + ww * 0.42 - off, y0 + hh * 0.36, ww * 0.28, hh * 0.18, 0, 0, Math.PI * 2); g.fill();
            g.fillStyle = 'rgba(0,0,0,0.13)'; g.fillRect(x0 + rr * 0.6 - off, y0 + hh - 3, ww - rr * 1.2, 2.5);
          });
          x += w;
        }
        y += h;
      }
    }, 512);
  }
  function slabTex() {     // 256px = 2m。歩道の石の板(大きさ・色が少しずつちがう)
    return canvasTex(function (g, n) {
      g.fillStyle = '#8c8170'; g.fillRect(0, 0, n, n);
      var y = 0;
      while (y < n - 2) {
        var h = Math.min(n - y, 40 + rnd() * 30), x = -rnd() * 40;
        while (x < n) {
          var w = 50 + rnd() * 60, k = 0.86 + rnd() * 0.2;
          g.fillStyle = 'rgb(' + [Math.round(214 * k), Math.round(202 * k), Math.round(180 * k)] + ')';
          [0, n].forEach(function (off) { g.fillRect(x + 2 - off, y + 2, w - 4, h - 4); });
          x += w;
        }
        y += h;
      }
    });
  }
  function patioTex() {    // 256px = 2m。お店の前の素焼きタイル(50cm)と白い小さな四角
    return canvasTex(function (g, n) {
      g.fillStyle = '#e9dfc9'; g.fillRect(0, 0, n, n);
      var q = n / 4;
      for (var i = 0; i < 4; i++) for (var j = 0; j < 4; j++) {
        var k = 0.9 + rnd() * 0.15;
        g.fillStyle = 'rgb(' + [Math.round(196 * k), Math.round(120 * k), Math.round(84 * k)] + ')';
        g.fillRect(i * q + 2, j * q + 2, q - 4, q - 4);
      }
      g.fillStyle = '#efe6d2';
      for (i = 0; i <= 4; i++) for (j = 0; j <= 4; j++) g.fillRect(i * q - 7, j * q - 7, 14, 14);
    });
  }
  function buildStreet(scene) {
    var A = K.area, y0 = K.entry[1];
    var X0 = A[0] - 6.5, X1 = A[1];                 // 広場のふちから東のはしまで
    var R0 = y0 - 4, R1 = y0 + 4, S0 = y0 - 7, S1 = y0 + 7, CURB = 0.15;
    var gR = new Geo(), gS = new Geo(), gP = new Geo(), gC = new Geo();
    function flat(g, x0, x1, ya, yb, dh, sc) {      // 地面にそって平らな面(2m ごとに区切る)
      for (var x = x0; x < x1 - 0.01; x += 2) {
        var xb = Math.min(x1, x + 2);
        g.quad(V(x, ya, hT(x, ya) + dh), V(xb, ya, hT(xb, ya) + dh), V(xb, yb, hT(xb, yb) + dh), V(x, yb, hT(x, yb) + dh),
          [x / sc, ya / sc], [xb / sc, ya / sc], [xb / sc, yb / sc], [x / sc, yb / sc], [1, 1, 1]);
      }
    }
    function side(g, xa, ya, xb, yb, h0, h1, cl) {  // A→B の右がわを向く たての面
      g.quad(V(xa, ya, hT(xa, ya) + h0), V(xb, yb, hT(xb, yb) + h0), V(xb, yb, hT(xb, yb) + h1), V(xa, ya, hT(xa, ya) + h1), [0, 0], [1, 0], [1, 1], [0, 1], cl);
    }
    flat(gR, X0, X1, R0, R1, 0.04, 2);                        // 車道の石畳
    flat(gS, X0, X1, R1, S1, CURB, 2); flat(gS, X0, X1, S0, R0, CURB, 2);   // 歩道
    var curb = col('#cfc6b4'), dark = col('#5a5348');
    for (var x = X0; x < X1 - 0.01; x += 2) {                 // 縁石(車道がわの たての面)
      var xb = Math.min(X1, x + 2);
      side(gC, x, R1, xb, R1, 0.0, CURB, curb);             // 北の歩道のふち(南を向く)
      side(gC, xb, R0, x, R0, 0.0, CURB, curb);             // 南の歩道のふち(北を向く)
    }
    // お店の前の素焼きタイル(建物がある区画の前庭)
    BL.forEach(function (b) {
      var p = plots[b.plot]; if (!p || b.setback < 0.3) return;
      var fr = plotFrame(p), a = fr.toXY(-p.w / 2, 0), c = fr.toXY(p.w / 2, b.setback);
      var xa = Math.min(a[0], c[0]), xc = Math.max(a[0], c[0]), ya = Math.min(a[1], c[1]), yc = Math.max(a[1], c[1]);
      flat(gP, xa, xc, ya, yc, CURB + 0.01, 2);
    });
    M.road = new THREE_.MeshLambertMaterial({ map: cobbleTex() });
    M.walkw = new THREE_.MeshLambertMaterial({ map: slabTex() });
    M.patio = new THREE_.MeshLambertMaterial({ map: patioTex() });
    [[gR, M.road], [gS, M.walkw], [gP, M.patio], [gC, M.base]].forEach(function (q) { if (q[0].p.length) { var m = q[0].mesh(q[1]); m.castShadow = false; scene.add(m); } });
    // 街灯(区画の境目に1つおき・並木と交互)
    var gL = new Geo(), iron = col('#2b2a2e'), xs = [];
    K.plots.forEach(function (p) { if (p.face < 0) xs.push(p.x + p.w / 2); });
    xs.sort(function (a, b) { return a - b; });
    xs.forEach(function (lx, i) {
      if (i % 2 !== 1 || lx > A[1] - 3) return;
      [[y0 + 6.3, -1], [y0 - 6.3, 1]].forEach(function (q) {
        var c = new Ctx({ toXY: function (u, v) { return [lx + u, q[0] + v]; } }, hT(lx, q[0]) + CURB);
        c.box(gL, -0.16, 0.16, -0.16, 0.16, 0, 0.5, iron);
        c.box(gL, -0.07, 0.07, -0.07, 0.07, 0.5, 3.6, iron);
        c.box(gL, -0.07, 0.07, 0, q[1] * 0.9, 3.5, 3.6, iron);
        var lv = q[1] * 0.9;
        c.box(gL, -0.2, 0.2, lv - 0.2, lv + 0.2, 3.0, 3.05, iron);
        c.box(gL, -0.22, 0.22, lv - 0.22, lv + 0.22, 3.5, 3.6, iron);
        M.lamps.push(V(lx, q[0] + lv, hT(lx, q[0]) + CURB + 3.28));
      });
    });
    if (gL.p.length) scene.add(gL.mesh(M.base));
  }

  function build(A) {
    if (!K) return;
    api = A; THREE_ = A.THREE; Geo = A.Geo; V = A.V; hex = A.hex; glow = A.glow; hT = A.hTerrain;
    var scene = A.scene;
    M.base = new THREE_.MeshLambertMaterial({ vertexColors: true });
    M.warm = glow(new THREE_.MeshLambertMaterial({ vertexColors: true, emissive: 0xffc070, emissiveIntensity: 0 }), 0.9);
    M.cool = glow(new THREE_.MeshLambertMaterial({ vertexColors: true, emissive: 0xcfe4ff, emissiveIntensity: 0 }), 0.8);
    M.off = new THREE_.MeshLambertMaterial({ vertexColors: true });
    M.tile = new THREE_.MeshLambertMaterial({ vertexColors: true, map: tileTex() });
    M.lamps = [];
    M.gIn = new Geo(); M.gWin = new Geo();
    var used = {};
    BL.forEach(function (b) { try { buildOne(scene, b); used[b.plot] = 1; } catch (e) { console.error('建物を建てられませんでした', b.plot, e); } });
    try { buildStreet(scene); } catch (e) { console.error('道路を作れませんでした', e); }
    // お店の中: 影を受けない明るい材料(夜は少しあたたかく光る)・窓は昼に明るく
    // 光る色を「その場所の色」にかけ合わせる(色がうすく白っぽくならず、天井まで同じ明るさになる)
    M.inMat = new THREE_.MeshLambertMaterial({ vertexColors: true, color: 0x9a948c, emissive: 0xfff2e0, emissiveIntensity: 0.32 });
    M.inMat.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n\ttotalEmissiveRadiance *= vColor.rgb;'); };
    M.winMat = new THREE_.MeshLambertMaterial({ vertexColors: true, emissive: 0xe8f2fa, emissiveIntensity: 0.8 });
    if (M.gIn.p.length) { var mi = M.gIn.mesh(M.inMat); mi.castShadow = false; mi.receiveShadow = false; scene.add(mi); }
    if (M.gWin.p.length) { var mw = M.gWin.mesh(M.winMat); mw.castShadow = false; mw.receiveShadow = false; scene.add(mw); }
    var gE = new Geo();
    K.plots.forEach(function (p) { if (!used[p.id]) buildEmpty(scene, p, gE); });
    if (gE.p.length) scene.add(gE.mesh(M.base));
    // 通りの入口の門(アーチと名前)
    var gA = new Geo(), e = K.gate, ca = new Ctx({ toXY: function (u, v) { return [e[0] + v, e[1] - u]; } }, hT(e[0], e[1]));
    var stone = col('#cdbb98'), iron = col('#2b2a2e');
    ca.box(gA, -6.0, -5.2, -0.45, 0.45, 0, 5.2, stone); ca.box(gA, 5.2, 6.0, -0.45, 0.45, 0, 5.2, stone);
    ca.box(gA, -6.2, -5.0, -0.6, 0.6, 5.2, 5.6, stone); ca.box(gA, 5.0, 6.2, -0.6, 0.6, 5.2, 5.6, stone);
    ca.lathe(gA, -5.6, 0, [[0.3, 5.6], [0.12, 6.2], [0.0, 6.35]], 8, col('#d4af37')); ca.lathe(gA, 5.6, 0, [[0.3, 5.6], [0.12, 6.2], [0.0, 6.35]], 8, col('#d4af37'));
    ca.box(gA, -5.2, 5.2, -0.12, 0.12, 5.0, 5.15, iron);
    for (var k = 0; k <= 12; k++) { var a = Math.PI * k / 12, au = -5.2 * Math.cos(a), ah = 5.15 + 1.2 * Math.sin(a); ca.box(gA, au - 0.08, au + 0.08, -0.08, 0.08, 5.15, ah, iron); }
    scene.add(gA.mesh(M.base));
    var gst = signTex(K.gateText, '#f3e3b0', '#24345e', 1024, 160), gsm = glow(new THREE_.MeshLambertMaterial({ map: gst, emissive: 0xffffff, emissiveMap: gst, emissiveIntensity: 0 }), 0.5);
    var gs = new Geo(), Fg = { m: function (s, t, h) { return [s, -t, h]; } };
    ca.quad(gs, Fg.m(-3.8, 0.15, 5.75), Fg.m(3.8, 0.15, 5.75), Fg.m(3.8, 0.15, 6.94), Fg.m(-3.8, 0.15, 6.94), [1, 1, 1]);
    ca.quad(gs, Fg.m(3.8, -0.15, 5.75), Fg.m(-3.8, -0.15, 5.75), Fg.m(-3.8, -0.15, 6.94), Fg.m(3.8, -0.15, 6.94), [1, 1, 1]);
    scene.add(gs.mesh(gsm));
    // ランプの光る玉
    if (M.lamps.length) {
      var lm = glow(new THREE_.MeshLambertMaterial({ color: 0xffe2a8, emissive: 0xffc070, emissiveIntensity: 0 }), 1.8);
      var lg = new THREE_.SphereGeometry(0.12, 8, 6), li = new THREE_.InstancedMesh(lg, lm, M.lamps.length), mm = new THREE_.Matrix4();
      M.lamps.forEach(function (q, n) { mm.makeTranslation(q.x, q.y, q.z); li.setMatrixAt(n, mm); });
      scene.add(li);
    }
  }

  // ---------- 店主になる(カウンターの中から、お客さんをもてなす) ----------
  // お客さんは「試しのお客さん」(この画面の中だけで動く)。ほかの人とはつながらない。
  var MENU = {
    izakaya: ['生ビール', 'やきとり', '枝豆', '日本酒', 'だし巻きたまご', 'ハイボール'], cafe: ['カフェ・コン・レチェ', 'カプチーノ', 'チュロス', 'オレンジジュース'],
    bakery: ['クロワッサン', 'バゲット', 'メロンパン', 'あんパン'], flower: ['バラの花束', 'ひまわり', '小さな鉢植え'],
    inn: ['一泊の部屋', '朝ごはんつき', '夕日の見える部屋'], boutique: ['白いワンピース', '麦わら帽子', '青いシャツ'],
    books: ['旅の本', '絵本', '島の地図'], ice: ['いちごアイス', 'バニラ', 'チョコミントのダブル'], zakka: ['青いお皿', '手作りのかご', 'キャンドル'],
    jewel: ['真珠のネックレス', '銀の指輪', '貝のイヤリング'], cake: ['チーズケーキ', 'いちごのショート', 'タルト'], fruit: ['オレンジ', 'ぶどう', 'すいか'],
    shop: ['おすすめの品', 'いつものやつ']
  };
  var GNAMES = ['マリア', 'ホセ', 'ルシア', 'パブロ', 'カルメン', 'ミゲル', 'ソフィア', 'ハビエル', 'ハナ', 'ケンタ', 'ユイ', 'ソラ', 'エレナ', 'ディエゴ'];
  var HELLO = ['こんにちは!', 'おじゃまします', 'やってますか?', 'いい店ですね', 'どうもー!'];
  var CHAT = [['この島、いい所ですね', 'でしょう?'], ['今日はいい天気だったね', 'ほんとに'], ['ここ、はじめて来ました', 'うれしい!'],
    ['お店、かわいいですね', 'ありがとう!'], ['仕事帰りなんです', 'おつかれさま!'], ['この通り、石畳がすてき', 'みんなで作ったんだ']];
  var OW = { on: false, P: null, guests: [], next: 0, star: 0, served: 0, sayT: 0, frame: 0, ui: null };
  var GM = null;   // 人形の形と材料(みんなで使う)
  function owUI() {
    if (OW.ui) return OW.ui;
    var app = document.getElementById('app') ? document.getElementById('app').parentNode : document.body;
    function el(tag, id, cls, html) { var e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (html) e.innerHTML = html; app.appendChild(e); return e; }
    var btn = el('button', 'ownerBtn', 'glass', '🧑‍🍳 店主になる'); btn.type = 'button';
    var panel = el('div', 'ownerPanel', 'glass',
      '<div class="stat"><span id="owShop"></span><span>おもてなし <b id="owStar">0</b> ・ お客さん <b id="owServed">0</b>人</span></div>' +
      '<div class="pick"><button type="button" data-a="prev">◀</button><span id="owWho">お客さんを待っています…</span><button type="button" data-a="next">▶</button></div>' +
      '<div class="acts"><button type="button" data-a="hello">いらっしゃい</button><button type="button" data-a="rec">おすすめ</button><button type="button" data-a="serve">お出しする</button>' +
      '<button type="button" data-a="chat">お話</button><button type="button" data-a="thanks">ありがとう</button><button type="button" data-a="quit" class="quit">店主をやめる</button></div>');
    var say = el('div', 'ownerSay');
    var layer = el('div', 'gbubLayer'); layer.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:3;overflow:hidden';
    btn.addEventListener('click', function () { if (OW.cand) ownerStart(OW.cand); });
    panel.addEventListener('click', function (e) { var b = e.target.closest('button'); if (b) ownerAct(b.getAttribute('data-a')); });
    OW.ui = { btn: btn, panel: panel, say: say, layer: layer };
    return OW.ui;
  }
  function ownerSay(t) { var u = owUI(); u.say.textContent = t; u.say.style.opacity = 1; OW.sayT = 2.2; }
  function shopName(P) { return P.b.name; }
  function ownerSpot(P) {   // カウンターの中: まん中・お客さんの方(入口)を向く
    var c = P.counter, u = (c.u0 + c.u1) / 2, v = P.vi1 - 0.5, q = P.fr.toXY(u, v);
    return { x: q[0], y: q[1], yaw: P.fr.f > 0 ? 0 : Math.PI };
  }
  function ownerStart(P) {
    var sp = ownerSpot(P); OW.on = true; OW.P = P; OW.next = 1.5; OW.star = 0; OW.served = 0;
    document.body.classList.add('owner');
    var u = owUI(); u.btn.style.display = 'none';
    document.getElementById('owShop').textContent = shopName(P); updStat();
    api.camera.fov = innerWidth < innerHeight ? 80 : 66; api.camera.updateProjectionMatrix(); OW.sel = null; OW.lastTg = undefined;   // 店主のときは少し広く見る
    api.teleport(sp.x, sp.y, sp.yaw, P.z0, -0.05);
    ownerSay('今日も開店です!');
  }
  function ownerStop() {
    var P = OW.P; OW.on = false;
    OW.guests.forEach(function (g) { removeGuest(g); }); OW.guests = [];
    document.body.classList.remove('owner'); api.camera.fov = 60; api.camera.updateProjectionMatrix();
    if (P) { var q = P.fr.toXY(0, P.vi0 + 1.0); api.teleport(q[0], q[1], P.fr.f > 0 ? Math.PI : 0, P.z0, 0); }
    OW.P = null;
  }
  function updStat() { document.getElementById('owStar').textContent = OW.star; document.getElementById('owServed').textContent = OW.served; }

  // ---- 人形 ----
  function gmInit() {
    if (GM) return GM;
    var T = THREE_;
    GM = { head: new T.SphereGeometry(0.15, 12, 9), hair: new T.SphereGeometry(0.158, 12, 7, 0, Math.PI * 2, 0, Math.PI * 0.55),
      body: new T.CylinderGeometry(0.15, 0.19, 0.56, 10), limb: new T.CylinderGeometry(0.05, 0.045, 0.5, 6), eye: new T.SphereGeometry(0.02, 6, 4), mouth: new T.BoxGeometry(0.06, 0.012, 0.01),
      foot: new T.BoxGeometry(0.1, 0.06, 0.17), mats: {} };
    GM.limb.translate(0, -0.25, 0); GM.foot.translate(0, -0.5, 0.03);
    return GM;
  }
  function gmat(hexc) { var m = GM.mats[hexc]; if (!m) { m = GM.mats[hexc] = new THREE_.MeshLambertMaterial({ color: hexc }); } return m; }
  var SKIN = [0xf1c9a5, 0xe0ac85, 0xc68a5f, 0x8d5a3b], HAIR = [0x2b2118, 0x5b3a24, 0x8a5a3b, 0xd8c09a, 0x1b1b1f, 0xa8a8ae],
    SHIRT = [0xd0413a, 0x2f5fa8, 0x3f6b4f, 0xe9c43a, 0x7d3c6b, 0xf4efe6, 0xe07a2e, 0x5aa0c0], PANTS = [0x24345e, 0x3a3a40, 0x6b4a32, 0xb9ab8e];
  function rpick(a) { return a[Math.floor(Math.random() * a.length)]; }
  function makePerson() {
    gmInit();
    var T = THREE_, g = new T.Group(), skin = gmat(rpick(SKIN)), shirt = gmat(rpick(SHIRT)), pants = gmat(rpick(PANTS)), hair = gmat(rpick(HAIR)), dark = gmat(0x1a1a1a);
    var sc = 0.92 + Math.random() * 0.14; g.scale.set(sc, sc, sc);
    var hip = new T.Group(); hip.position.y = 0.86; g.add(hip);
    var body = new T.Mesh(GM.body, shirt); body.position.y = 0.3; hip.add(body);
    var head = new T.Mesh(GM.head, skin); head.position.y = 0.76; hip.add(head);
    var hr = new T.Mesh(GM.hair, hair); hr.position.y = 0.78; hr.rotation.x = -0.25; hip.add(hr);
    [-0.05, 0.05].forEach(function (x) { var e = new T.Mesh(GM.eye, dark); e.scale.set(0.7, 0.85, 0.5); e.position.set(x, 0.78, 0.142); hip.add(e); });
    var mo = new T.Mesh(GM.mouth, gmat(0xa0463c)); mo.position.set(0, 0.705, 0.137); hip.add(mo);
    var ck = gmat(0xf2a49a); [-0.085, 0.085].forEach(function (x) { var e = new T.Mesh(GM.eye, ck); e.scale.set(1.1, 0.6, 0.3); e.position.set(x, 0.735, 0.128); hip.add(e); });
    var legs = [], arms = [];
    [-0.08, 0.08].forEach(function (x) {
      var l = new T.Mesh(GM.limb, pants); l.position.set(x, 0.02, 0); l.scale.set(1.25, 1.65, 1.25); hip.add(l); legs.push(l);
      var f = new T.Mesh(GM.foot, dark); l.add(f); f.scale.set(0.8, 0.6, 0.8);
      var a = new T.Mesh(GM.limb, shirt); a.position.set(x * 2.55, 0.55, 0); a.scale.set(1, 1.05, 1); hip.add(a); arms.push(a);
    });
    var hand = new T.Mesh(GM.eye, skin); hand.scale.set(2.2, 2.2, 2.2); hand.position.y = -0.52; arms[0].add(hand);
    var hand2 = hand.clone(); arms[1].add(hand2);
    if (Math.random() < 0.3) { var hat = new T.Mesh(new T.CylinderGeometry(0.11, 0.17, 0.12, 10), gmat(rpick([0xe9d8a6, 0x24345e, 0xd0413a]))); hat.position.y = 0.92; hip.add(hat); var br = new T.Mesh(new T.CylinderGeometry(0.26, 0.26, 0.015, 14), hat.material); br.position.y = 0.86; hip.add(br); }
    g.traverse(function (o) { o.castShadow = false; });
    g.userData = { hip: hip, legs: legs, arms: arms, head: head };
    return g;
  }
  function pose(g, kind, t) {   // kind: walk / stand / sit / bow / happy
    var U = g.userData, sw = kind === 'walk' ? Math.sin(t * 8) * 0.55 : 0;
    U.legs[0].rotation.x = sw; U.legs[1].rotation.x = -sw; U.arms[0].rotation.x = -sw * 0.8; U.arms[1].rotation.x = sw * 0.8;
    U.hip.position.y = 0.86 + (kind === 'walk' ? Math.abs(Math.sin(t * 8)) * 0.03 : 0); U.hip.rotation.x = 0; U.arms[0].rotation.z = 0; U.arms[1].rotation.z = 0;
    if (kind === 'sit') { U.legs[0].rotation.x = U.legs[1].rotation.x = -1.35; U.hip.position.y = 0.78; U.arms[0].rotation.x = U.arms[1].rotation.x = -0.7; }
    if (kind === 'bow') U.hip.rotation.x = 0.45;
    if (kind === 'happy') { U.arms[0].rotation.z = -2.4 - Math.sin(t * 9) * 0.25; U.arms[1].rotation.z = 2.4 + Math.sin(t * 9) * 0.25; }
  }

  // ---- お客さん ----
  function seatsOf(P) {
    var c = P.counter, out = [], mid = (c.u0 + c.u1) / 2;   // 店主の正面に3席(スマホのたて画面でも見えるように)
    [-0.72, 0, 0.72].forEach(function (d) { var u = Math.max(c.u0 + 0.3, Math.min(c.u1 - 0.3, mid + d)); out.push({ u: u, v: c.v0 - (P.kind === 'izakaya' ? 0.42 : 0.5), sit: P.kind === 'izakaya', busy: false }); });
    return out;
  }
  function L2W(P, u, v) { var q = P.fr.toXY(u, v), h = v > P.v0 - 0.3 ? P.z0 : hT(q[0], q[1]) + 0.16; return [q[0], q[1], h]; }
  function spawnGuest() {
    var P = OW.P; if (!P.seats) P.seats = seatsOf(P);
    var free = P.seats.filter(function (s) { return !s.busy; }); if (!free.length) return;
    var seat = rpick(free); seat.busy = true; seat.no = P.seats.indexOf(seat) + 1;
    var m = makePerson(); api.scene.add(m);
    var us = (Math.random() < 0.5 ? -1 : 1) * (2 + Math.random() * 3), vin = P.vi0 + 0.9;
    var g = { m: m, seat: seat, path: [[us, P.v0 - 5.5], [us * 0.3, P.v0 - 1.4], [0, P.v0 - 0.4], [0, vin], [seat.u, Math.min(vin + 0.6, seat.v)], [seat.u, seat.v]],
      name: rpick(GNAMES), pi: 0, pos: [us, P.v0 - 5.5], st: 'in', t: 0, happy: 0, order: null, orders: 0, chatN: 0, text: '', textT: 0, item: null, warn: 0 };
    g.bub = document.createElement('div'); g.bub.className = 'gbub'; g.bub.style.display = 'none'; owUI().layer.appendChild(g.bub);
    OW.guests.push(g);
  }
  function removeGuest(g) {
    if (g.m.parent) g.m.parent.remove(g.m);
    if (g.item && g.item.parent) g.item.parent.remove(g.item);
    if (g.bub.parentNode) g.bub.parentNode.removeChild(g.bub);
    if (g.seat) g.seat.busy = false;
  }
  function talk(g, t, sec) { g.text = t; g.textT = sec || 3.5; }
  function face(g) { return g.happy >= 4 ? '😊 ' : g.happy >= 1 ? '🙂 ' : g.happy >= 0 ? '' : '😟 '; }
  function itemMesh(P, g) {
    var T = THREE_, grp = new T.Group(), k = P.kind;
    if (k === 'izakaya' || k === 'cafe' || k === 'ice') {
      var cupC = k === 'izakaya' ? 0xe0a030 : k === 'cafe' ? 0xf4efe6 : 0xf2b8c6;
      var cup = new T.Mesh(new T.CylinderGeometry(0.05, 0.045, k === 'izakaya' ? 0.16 : 0.09, 10), gmat(cupC)); cup.position.y = k === 'izakaya' ? 0.08 : 0.045; grp.add(cup);
      var top = new T.Mesh(new T.CylinderGeometry(0.052, 0.052, 0.03, 10), gmat(k === 'cafe' ? 0x7a4a2a : 0xfffaf0)); top.position.y = (k === 'izakaya' ? 0.16 : 0.09) + 0.01; grp.add(top);
    } else {
      var plate = new T.Mesh(new T.CylinderGeometry(0.13, 0.11, 0.02, 14), gmat(0xfffaf0)); plate.position.y = 0.01; grp.add(plate);
      var thing = new T.Mesh(new T.SphereGeometry(0.07, 10, 7), gmat(rpick([0xc98a3e, 0xd0413a, 0xe9c43a, 0x7cb342, 0xf2b8c6, 0xd4af37]))); thing.scale.y = 0.7; thing.position.y = 0.06; grp.add(thing);
    }
    var w = L2W(P, g.seat.u, P.counter.v0 + 0.22); grp.position.set(w[0], P.z0 + 1.0, -w[1]); api.scene.add(grp);
    return grp;
  }
  function seated() { return OW.guests.filter(function (g) { return g.st !== 'in' && g.st !== 'out'; }).sort(function (a, b) { return a.seat.u - b.seat.u; }); }
  var NEED = { arrive: 0, wait: 1, done: 2, think: 3, eat: 4, bow: 5 };
  function target() {   // 店主が相手をしているお客さん(◀ ▶ で えらぶ。えらんでいなければ、待たせている人)
    var ss = seated();
    if (OW.sel && ss.indexOf(OW.sel) >= 0) return OW.sel;
    var best = null; ss.forEach(function (g) { if (!best || NEED[g.st] < NEED[best.st]) best = g; });
    return best;
  }
  function pickNext(d) {
    var ss = seated(); if (!ss.length) return;
    var i = ss.indexOf(target()); OW.sel = ss[(i + d + ss.length) % ss.length]; OW.turnT = 1.0;
  }
  function leave(g) {
    g.st = 'out'; g.pi = 0; g.seat.busy = false;
    var P = OW.P, us = (Math.random() < 0.5 ? -1 : 1) * (3 + Math.random() * 3);
    g.path = [[g.seat.u, P.vi0 + 1.5], [0, P.vi0 + 0.9], [0, P.v0 - 0.4], [us * 0.4, P.v0 - 1.6], [us, P.v0 - 6]];
    if (g.item) { var it = g.item; setTimeout(function () { if (it.parent) it.parent.remove(it); }, 1500); g.item = null; }
  }
  function ownerAct(a) {
    if (a === 'quit') { ownerStop(); return; }
    if (a === 'prev' || a === 'next') { pickNext(a === 'prev' ? -1 : 1); return; }
    var g = target(), lines = { hello: 'いらっしゃいませ!', rec: '今日のおすすめは…', serve: 'お待たせしました!', chat: 'どちらから来られたんですか?', thanks: 'ありがとうございました!' };
    ownerSay(lines[a]);
    if (!g) return;
    var menu = MENU[OW.P.kind] || MENU.shop;
    if (a === 'hello') {
      if (g.st === 'arrive') { g.happy += 2; g.st = 'think'; g.t = 0; talk(g, 'どうもー!', 2); }
      else talk(g, 'もう いますよ〜', 2);
    } else if (a === 'rec') {
      if (g.st === 'arrive' || g.st === 'think' || g.st === 'wait' || g.st === 'eat') {
        var r = rpick(menu); g.order = r; g.st = 'wait'; g.t = 0; g.happy += 1; talk(g, 'じゃあ、' + r + 'で!', 3.5); ownerSay('今日のおすすめは「' + r + '」です!');
      } else talk(g, 'もう おなかいっぱい', 2);
    } else if (a === 'serve') {
      if (g.st === 'wait' && g.order) {
        g.happy += g.t < 10 ? 3 : 2; g.st = 'eat'; g.t = 0; g.orders++; talk(g, 'わあ、おいしそう!', 3);
        if (g.item && g.item.parent) g.item.parent.remove(g.item); g.item = itemMesh(OW.P, g); g.order = null;
      } else if (g.st === 'arrive' || g.st === 'think') talk(g, 'まだ 頼んでないよ〜', 2.2);
      else talk(g, 'もう だいじょうぶです', 2);
    } else if (a === 'chat') {
      if (g.chatN < 3) { var c = rpick(CHAT); g.chatN++; g.happy += 1; talk(g, c[0], 3.2); setTimeout(function () { ownerSay(c[1]); }, 900); }
      else talk(g, 'ふふふ', 1.6);
    } else if (a === 'thanks') {
      if (g.st === 'done') { g.happy += 2; OW.star += Math.max(0, g.happy); OW.served++; updStat(); talk(g, face(g) + 'また来ます!', 3); g.st = 'bow'; g.t = 0; }
      else talk(g, 'まだ いますよ〜', 2);
    }
  }
  function tickGuest(g, dt) {
    var P = OW.P, menu = MENU[P.kind] || MENU.shop;
    g.t += dt; if (g.textT > 0) { g.textT -= dt; if (g.textT <= 0) g.text = ''; }
    var kind = 'stand';
    if (g.st === 'in' || g.st === 'out') {
      var tgt = g.path[g.pi], dx = tgt[0] - g.pos[0], dv = tgt[1] - g.pos[1], d = Math.sqrt(dx * dx + dv * dv), sp = 1.3 * dt;
      if (d <= sp) { g.pos = [tgt[0], tgt[1]]; g.pi++; } else { g.pos[0] += dx / d * sp; g.pos[1] += dv / d * sp; }
      if (d > 0.001) { var f = P.fr.f, wx = -f * dx, wy = -f * dv; g.m.rotation.y = Math.atan2(wx, -wy); }
      kind = 'walk';
      if (g.pi >= g.path.length) {
        if (g.st === 'in') { g.st = 'arrive'; g.t = 0; talk(g, rpick(HELLO), 4); }
        else { g.gone = true; return; }
      }
    } else {
      var f2 = P.fr.f; g.m.rotation.y = Math.atan2(0, f2);   // カウンター(店主)の方を向く: 向き +v
      kind = g.seat.sit ? 'sit' : 'stand';
      if (g.st === 'arrive' && g.t > 11) { g.happy -= 1; g.st = 'think'; g.t = 0; talk(g, '…(気づいてくれない)', 2.5); }
      else if (g.st === 'think' && g.t > 2.2) { g.order = rpick(menu); g.st = 'wait'; g.t = 0; talk(g, g.order + 'ください!', 5); }
      else if (g.st === 'wait') {
        if (g.t > 16 && g.warn === 0) { g.warn = 1; g.happy -= 1; talk(g, 'まだかな…', 3); }
        if (g.t > 30) { g.happy -= 2; talk(g, '😟 また今度にします…', 3); OW.served++; updStat(); leave(g); }
        if (!g.text && g.order) talk(g, g.order + 'ください!', 999);
      } else if (g.st === 'eat') {
        if (g.t > 7) { if (g.orders < 2 && Math.random() < 0.6) { g.order = rpick(menu); g.st = 'wait'; g.t = 0; g.warn = 0; talk(g, 'おかわり!' + g.order + 'も!', 5); } else { g.st = 'done'; g.t = 0; talk(g, face(g) + 'ごちそうさま!', 999); } }
        else if (g.t > 2 && g.t < 2.3 && !g.text) talk(g, '😊 おいしい!', 2);
      } else if (g.st === 'done' && g.t > 14) { OW.star += Math.max(0, g.happy - 1); OW.served++; updStat(); talk(g, 'ごちそうさまでした', 2.5); leave(g); }
      else if (g.st === 'bow') { kind = g.t < 1.2 ? 'bow' : 'happy'; if (g.t > 2.2) leave(g); }
      if (g.st === 'eat' && g.t < 1.5) kind = 'happy';
    }
    var w = L2W(P, g.pos[0], g.pos[1]);
    g.m.position.set(w[0], w[2] + (kind === 'sit' ? 0.0 : 0), -w[1]);
    pose(g.m, kind, OW.clock);
  }
  function tick(dt) {
    if (!K || !api || !api.getPos) return;
    dt *= OW.speed || 1;   // 試しのときだけ早送り(ふだんは 1)
    var u = owUI();
    OW.clock = (OW.clock || 0) + dt;
    if (OW.sayT > 0) { OW.sayT -= dt; if (OW.sayT <= 0) u.say.style.opacity = 0; }
    if (!OW.on) {
      if ((OW.frame++ & 7) !== 0) return;
      var p = api.getPos(), r = p.view === 'walk' ? findPlan(p.x, p.y) : null, ok = r && r[0].counter && inner(r[0], r[1], r[2]) && p.g - r[0].z0 < 1.0;
      OW.cand = ok ? r[0] : null;
      u.btn.style.display = ok && !document.body.classList.contains('photo') ? 'block' : 'none';
      if (ok) u.btn.textContent = '🧑‍🍳 ' + r[0].b.name + 'の店主になる';
      return;
    }
    OW.next -= dt;
    if (OW.next <= 0) { spawnGuest(); OW.next = 7 + Math.random() * 7; }
    OW.guests.forEach(function (g) { tickGuest(g, dt); });
    OW.guests = OW.guests.filter(function (g) { if (g.gone) { removeGuest(g); return false; } return true; });
    // 相手のお客さんの方へ、ゆっくり向く(相手が変わったときだけ)
    var tg = target();
    if (tg !== OW.lastTg) { OW.lastTg = tg; OW.turnT = 1.0; document.getElementById('owWho').textContent = tg ? 'お相手: ' + tg.name + 'さん' : 'お客さんを待っています…'; }
    if (tg && OW.turnT > 0) {
      OW.turnT -= dt;
      var pp = api.getPos(), dx = tg.m.position.x - pp.x, dy = -tg.m.position.z - pp.y, want = Math.atan2(-dx, dy), cur = pp.yaw;
      var dd = Math.atan2(Math.sin(want - cur), Math.cos(want - cur)); api.look(cur + dd * Math.min(1, dt * 5));
    }
    // 吹き出し
    var cam = api.camera, v = new THREE_.Vector3(), W = u.layer.clientWidth, H = u.layer.clientHeight;
    OW.guests.forEach(function (g) {
      var txt = g.text || (g === tg ? '▼' : '');
      v.copy(g.m.position); v.y += 1.95; v.project(cam);
      var vis = txt && v.z < 1 && Math.abs(v.x) < 1.1 && Math.abs(v.y) < 1.1;
      g.bub.style.display = vis ? 'block' : 'none';
      if (!vis) return;
      if (g.bub.textContent !== txt) g.bub.textContent = txt;
      g.bub.style.left = ((v.x + 1) / 2 * W) + 'px'; g.bub.style.top = ((1 - v.y) / 2 * H) + 'px';
      g.bub.className = 'gbub' + (g === tg ? ' tg' : ' dim');
    });
  }

  // 並木: 区画の中には植えず、区画と区画のすき間に、通りのふちに植える
  function inArea(x, y) { if (!K) return false; var A = K.area; return x > A[0] && x < A[1] && y > A[2] && y < A[3]; }
  function trees(add) {
    if (!K) return;
    // 区画の境目に、1つおきに植える(区画がすき間なしで並ぶので)
    var xs = {}; K.plots.forEach(function (p) { xs[Math.round((p.x + p.w / 2) * 10) / 10] = 1; });
    var y0 = K.entry[1], ks = Object.keys(xs).map(Number).sort(function (a, b) { return a - b; });
    ks.forEach(function (x, i) { if (i % 2 === 0 && x < K.area[1] - 3) { add('orange', x, y0 + 6.2, 9); add('orange', x, y0 - 6.2, 9); } });
  }
  window.OBRA_minna = { prep: prep, walk: walk, ground: ground, build: build, night: night, tick: tick,
    owner: function (plot) { var P = PLAN[plot]; if (P && P.counter) ownerStart(P); }, ownerAct: function (a) { ownerAct(a); }, ownerSpeed: function (k) { OW.speed = k; }, ownerInfo: function () { return { on: OW.on, guests: OW.guests.map(function (g) { return g.st + ':' + g.text; }), star: OW.star, served: OW.served }; }, inArea: inArea, trees: trees,
    info: function () { return { plots: K ? K.plots.length : 0, buildings: BL.map(function (b) { return b.plot + ':' + b.name; }) }; } };
})();
