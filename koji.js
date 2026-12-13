/* koji: 工事中の場所(2026-12-06 工事係 第1版)
   ノブさん「工事している場所には作業員が何人かいて動き回り、終わって公開した瞬間に、作業場から工事の休憩所に戻るように」
   ・データは kaisha_ima.json の「工事」(会社の いまの様子と同じファイル。読みこみ時と5分ごとに読み直す。無い・こわれていても島は動く)
       {"id": "英小文字", "場所": "花の街道", "x": 東, "y": 北, "内容": "お店を増やす工事", "始め": ISO, "予定分": 120,
        "状態": "工事中" | "完了", "完了": ISO(完了のとき)}
     なくてもよいもの: "広さ": [東西m, 南北m](ふだん 14x10・8〜30)/"向き": 度(ふだん 0 = 入口が南)/"人数": 3〜5(ふだん 4)/
                       "休憩所": {"x":, "y":}(ふだん 現場の となりの 平らな所を自動でえらぶ)
     ・現場は 5つまで・作業員は ぜんぶで 16人まで。おかしな値・知らない状態は 使わない(工事中として扱う)。
     ・「完了」になると、作業員が 現場から 休憩所へ 歩いて戻り、ベンチに座って休む(開いたときに もう完了なら、はじめから休憩所)。
       看板は「完成しました!」に変わり、完了から 24時間たつと 現場ごと消える(「完了」の時刻が無いときは「更新」の時刻から数える)。
   ・形: 白と黄色のさく・コーン・点滅するランプ・足場と青いシート・作りかけの建物・小さなショベルカー・資材の山・看板・休憩所(プレハブ・ひさし・ベンチ・やかん)
       現場1つ = 形1つ(色は頂点の色・夜に光る所も同じ形の中)+ 看板1つ。作業員は 全部の現場で 1つの形(体の動きは 絵を描く係(GPU)が計算する)。
   ・さく・建物は 見た目だけ(歩くのを止めない。道や入口をふさがない)。遠い現場は描かない。影なし。
   ・作業員: ヘルメット(小さな R のマーク)・反射ベスト(夜に光る)・軍手。トンカチをふる/箱を運ぶ/一輪車を押す/見回る。
       近づくと 手を止めて こちらを向いて会釈。話しかけると「ただいま工事中です。○○を作っています」。 */
(function () {
  'use strict';
  var H = null, T = null;
  var MAX_SITE = 5, MAX_WK = 16, SHOW_R = 170, TALK_R = 4, DAY = 24 * 3600e3;
  var SHIFT = 0;                      // 確かめ用: 時計をずらす(ミリ秒)
  var SITES = [], WK = [], WMESH = null, WMAT = null, SMAT = null, SIG = '';
  var U = { uNight: { value: 0 }, uBlink: { value: 0 } };
  var UA = { value: [] }, UB = { value: [] }, UC = { value: [] };
  var HIDE = false, NIGHT = 0, ui = null, near = null, talk = null, inSite = null, HC = {}, nHC = 0, frame = 0, lastLoad = 0;
  function now() { return Date.now() + SHIFT; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function wrapA(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }
  function num(v) { return typeof v === 'number' && isFinite(v) ? v : null; }
  function str(v, n) { return typeof v === 'string' ? v.replace(/[\u0000-\u001f<>]/g, '').trim().slice(0, n) : ''; }
  function tms(v) { if (typeof v !== 'string') return null; var t = Date.parse(v); return isFinite(t) ? t : null; }
  function face(fx, fy) { return Math.atan2(fx, -fy); }       // 地図の向き(東,北) → 体の向き(three の rotation.y)
  function faceL(s, du, dv) { var c = Math.cos(s.rot), sn = Math.sin(s.rot); return face(du * c - dv * sn, du * sn + dv * c); }   // 現場の中の向き → 体の向き

  // ================= データ =================
  function normalize(j) {
    var out = [], seen = {}, upd = tms(j && j['更新']), L = j && Array.isArray(j['工事']) ? j['工事'] : [];
    for (var i = 0; i < L.length && out.length < MAX_SITE; i++) {
      var e = L[i]; if (!e || typeof e !== 'object') continue;
      var x = num(e.x), y = num(e.y); if (x === null || y === null || Math.abs(x) > 6000 || Math.abs(y) > 6000) continue;
      var id = typeof e.id === 'string' && /^[a-z0-9_-]{1,32}$/.test(e.id) ? e.id : 'k' + i + '_' + Math.round(x) + '_' + Math.round(y);
      if (seen[id]) continue; seen[id] = 1;
      var done = e['状態'] === '完了', t0 = tms(e['始め']), mins = num(e['予定分']);
      if (mins !== null) mins = clamp(mins, 1, 60 * 24 * 60);
      var tEnd = done ? (tms(e['完了']) || upd || now()) : null;
      if (done && now() - tEnd > DAY) continue;                       // 完了から 24時間で 消える
      var sz = Array.isArray(e['広さ']) ? e['広さ'] : [], w = num(sz[0]), d = num(sz[1]);
      var rot = num(e['向き']), n = num(e['人数']), rs = e['休憩所'] && typeof e['休憩所'] === 'object' ? e['休憩所'] : null;
      out.push({ id: id, x: x, y: y, w: w === null ? 14 : clamp(w, 8, 30), d: d === null ? 10 : clamp(d, 6, 24), rot: rot === null ? 0 : rot * Math.PI / 180,
        n: n === null ? 4 : Math.round(clamp(n, 3, 5)), rest: rs && num(rs.x) !== null && num(rs.y) !== null ? { x: rs.x, y: rs.y } : null,
        place: str(e['場所'], 14), what: str(e['内容'], 26) || '新しい場所', t0: t0, mins: mins, done: done, tEnd: tEnd });
    }
    var tot = 0; out.forEach(function (s) { tot += s.n; });
    while (tot > MAX_WK) { var big = null; out.forEach(function (s) { if (s.n > 3 && (!big || s.n > big.n)) big = s; }); if (!big) break; big.n--; tot--; }
    return out;
  }
  function sigOf(list) { return list.map(function (s) { return [s.id, s.x, s.y, s.w, s.d, s.rot, s.n, s.rest ? s.rest.x + '/' + s.rest.y : ''].join(','); }).join('|'); }
  function apply(j) {
    var list = normalize(j), sg = sigOf(list);
    if (sg !== SIG) { SIG = sg; rebuild(list); return; }
    list.forEach(function (n, i) {                                      // 形は同じ: 状態・時刻・字だけ入れかえる
      var s = SITES[i], was = s.done;
      s.done = n.done; s.tEnd = n.tEnd; s.t0 = n.t0; s.mins = n.mins; s.what = n.what; s.place = n.place;
      if (!was && s.done) WK.forEach(function (w) { if (w.s === s) goRest(w); });
      if (was && !s.done) WK.forEach(function (w) { if (w.s === s) backToWork(w); });
      s.signKey = '';
    });
  }
  var lastJ = null;
  function getJ() { return fetch('kaisha_ima.json?t=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('kaisha_ima.json ' + r.status); return r.json(); }); }
  // スクリプトを読みこんだ瞬間に 読みはじめる(島が木を置く前に 届くことが多い → 現場と休憩所には 木を置かない(noTree))
  var earlyP = window.fetch ? getJ() : null, EARLY_J = null, EARLY = { list: null, rest: {}, first: null, skipped: 0 };
  if (earlyP) earlyP.then(function (j) { EARLY_J = j; }, function () {});
  function load() {
    lastLoad = now();
    if (!window.fetch) return;
    var P = earlyP || getJ(); earlyP = null;
    P.then(function (j) { lastJ = j; try { apply(j); } catch (e) { console.error('koji', e); } })
      .catch(function (e) { console.warn('koji: いまの様子を読めませんでした(島はそのまま動きます)', e && e.message); });
  }

  // ================= 形をまとめる =================
  function Bag() { this.p = []; this.n = []; this.c = []; this.e = []; this.w = []; this.k = []; }
  Bag.prototype.add = function (geo, col, M, emi, wk, pt, deep) {
    var g = geo.index ? geo.toNonIndexed() : geo; g.applyMatrix4(M);
    if (!g.attributes.normal) g.computeVertexNormals();
    var P = g.attributes.position.array, N = g.attributes.normal.array, c = new T.Color(col), i;
    if (deep) { c.r = Math.pow(c.r, 1.3) * 0.84; c.g = Math.pow(c.g, 1.3) * 0.84; c.b = Math.pow(c.b, 1.3) * 0.84; }   // 島の明かりは強いので 少し深い色に(hito.js と同じ)
    for (i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (i = 0; i < P.length / 3; i++) { this.c.push(c.r, c.g, c.b); this.e.push(emi || 0); this.w.push(wk || 0); this.k.push(pt || 0); }
    if (g !== geo) g.dispose(); geo.dispose();
  };
  Bag.prototype.geo = function (withPose) {
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3));
    g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3));
    g.setAttribute('emi', new T.Float32BufferAttribute(this.e, 1));
    if (withPose) { g.setAttribute('wk', new T.Float32BufferAttribute(this.w, 1)); g.setAttribute('pt', new T.Float32BufferAttribute(this.k, 1)); }
    g.computeBoundingSphere();
    return g;
  };
  function M4(px, py, pz, rx, ry, rz, sx, sy, sz) {
    var q = new T.Quaternion().setFromEuler(new T.Euler(rx || 0, ry || 0, rz || 0, 'YXZ'));
    return new T.Matrix4().compose(new T.Vector3(px, py, pz), q, new T.Vector3(sx === undefined ? 1 : sx, sy === undefined ? (sx === undefined ? 1 : sx) : sy, sz === undefined ? (sx === undefined ? 1 : sx) : sz));
  }
  function mul(A, B) { return new T.Matrix4().multiplyMatrices(A, B); }
  function stickM(a, b) {        // a から b へ 立てる(長さ 1 の棒を のばす行列)
    var dir = new T.Vector3().subVectors(b, a), len = dir.length(); dir.normalize();
    var q = new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), dir);
    return new T.Matrix4().compose(new T.Vector3((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), q, new T.Vector3(1, len, 1));
  }
  // R のマーク(ROGUE PINK の R を 線で): 1x1 の四角(まん中が 0・手前が +z)に置く
  function addR(bag, P, col, emi, wk, pt, deep) {
    var t = 0.18, D = 0.25;
    [[0.12, 0, 0.32, 1], [0.12, 0.82, 0.72, 1], [0.12, 0.44, 0.72, 0.62], [0.64, 0.5, 0.84, 0.94]].forEach(function (r) {
      bag.add(new T.BoxGeometry(1, 1, 1), col, mul(P, M4((r[0] + r[2]) / 2 - 0.5, (r[1] + r[3]) / 2 - 0.5, 0, 0, 0, 0, r[2] - r[0], r[3] - r[1], D)), emi, wk, pt, deep);
    });
    var a = new T.Vector2(0.42, 0.52), b = new T.Vector2(0.86, 0), L = a.distanceTo(b), ang = Math.atan2(b.y - a.y, b.x - a.x);
    bag.add(new T.BoxGeometry(1, 1, 1), col, mul(P, M4((a.x + b.x) / 2 - 0.5, (a.y + b.y) / 2 - 0.5, 0, 0, 0, ang, L, t * 1.1, D)), emi, wk, pt, deep);
  }

  // ================= 光る所・体の動き(GPU で) =================
  var EMI_V = 'attribute float emi; varying float vKE;\n';
  function staticMat() {
    var m = new T.MeshLambertMaterial({ vertexColors: true });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uNight = U.uNight; sh.uniforms.uBlink = U.uBlink;
      sh.vertexShader = EMI_V + 'uniform float uNight; uniform float uBlink;\n' + sh.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vKE = emi < 1.5 ? emi * uNight : uBlink * (emi - 1.0);');
      sh.fragmentShader = 'varying float vKE;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vKE;');
    };
    m.customProgramCacheKey = function () { return 'koji_s1'; };
    return m;
  }
  // 作業員の部品の番号(pt): 0 体と頭 / 1,2 もも(左,右) / 5,6 すね / 3,4 腕(左,右) / 7 トンカチ / 8 湯のみ / 9 運ぶ箱 / 10 一輪車 / 11 板(バインダー)
  // 1人ぶんの動き(1人 3つの vec4): A = 東,高さ,南(three の x,y,z)・向き / B = もも左,もも右,腕左,腕右 / C = 座る,前かがみ,手の道具,運ぶ物
  var POSE = [
    'attribute float wk; attribute float pt; uniform float uNight; uniform vec4 uA[' + MAX_WK + ']; uniform vec4 uB[' + MAX_WK + ']; uniform vec4 uC[' + MAX_WK + '];',
    'mat3 kRX(float a){ float c = cos(a), s = sin(a); return mat3(1.0,0.0,0.0, 0.0,c,s, 0.0,-s,c); }',
    'mat3 kRY(float a){ float c = cos(a), s = sin(a); return mat3(c,0.0,-s, 0.0,1.0,0.0, s,0.0,c); }',
    'void kPose(inout vec3 p, inout vec3 n){',
    ' int i = int(wk + 0.5); vec4 A = uA[i]; vec4 B = uB[i]; vec4 C = uC[i]; float k = pt; float hide = 0.0;',
    ' if (k > 6.5 && k < 7.5) hide = step(0.5, abs(C.z - 1.0));',
    ' else if (k > 7.5 && k < 8.5) hide = step(0.5, abs(C.z - 2.0));',
    ' else if (k > 10.5) hide = step(0.5, abs(C.z - 3.0));',
    ' else if (k > 8.5 && k < 9.5) hide = step(0.5, abs(C.w - 1.0));',
    ' else if (k > 9.5 && k < 10.5) hide = step(0.5, abs(C.w - 2.0));',
    ' if (hide > 0.5) p = vec3(0.0, 0.5, 0.0);',
    ' bool leg = (k > 0.5 && k < 2.5) || (k > 4.5 && k < 6.5);',
    ' if (leg) {',
    '  bool L = (k < 1.5) || (k > 4.5 && k < 5.5); float sd = L ? 1.0 : -1.0; float hip = L ? B.x : B.y;',
    '  if (k > 4.5) { float knee = 0.9 * max(0.0, hip) + 1.5 * C.x; vec3 kp = vec3(0.085 * sd, 0.25, 0.0); mat3 r = kRX(knee); p = kp + r * (p - kp); n = r * n; }',
    '  vec3 hp = vec3(0.085 * sd, 0.46, 0.0); mat3 r2 = kRX(hip); p = hp + r2 * (p - hp); n = r2 * n;',
    ' } else {',
    '  if ((k > 2.5 && k < 4.5) || (k > 6.5 && k < 8.5) || k > 10.5) {',
    '   bool L = (k > 2.5 && k < 3.5) || k > 10.5; float sd = L ? 1.0 : -1.0; float a = L ? B.z : B.w;',
    '   vec3 sp = vec3(0.18 * sd, 0.87, 0.0); mat3 r = kRX(a); p = sp + r * (p - sp); n = r * n;',
    '  }',
    '  vec3 hc = vec3(0.0, 0.46, 0.0); mat3 r3 = kRX(C.y); p = hc + r3 * (p - hc); n = r3 * n;',
    ' }',
    ' mat3 ry = kRY(A.w); p = ry * p + A.xyz; n = ry * n;',
    '}'].join('\n') + '\n';
  function workerMat() {
    var m = new T.MeshLambertMaterial({ vertexColors: true });
    m.onBeforeCompile = function (sh) {
      sh.uniforms.uNight = U.uNight; sh.uniforms.uA = UA; sh.uniforms.uB = UB; sh.uniforms.uC = UC;
      sh.vertexShader = EMI_V + POSE + sh.vertexShader
        .replace('#include <beginnormal_vertex>', 'vec3 objectNormal = vec3( normal ); vec3 kP = vec3( position ); kPose(kP, objectNormal);')
        .replace('#include <begin_vertex>', 'vec3 transformed = kP; vKE = emi * uNight;');
      sh.fragmentShader = 'varying float vKE;\n' + sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += vColor.rgb * vKE;');
    };
    m.customProgramCacheKey = function () { return 'koji_w1'; };
    return m;
  }

  // ================= 地面の高さ =================
  function hRaw(x, y) {
    var k = Math.round(x * 2) + ',' + Math.round(y * 2), v = HC[k];
    if (v === undefined) {
      v = H.ground(Math.round(x * 2) / 2, Math.round(y * 2) / 2);
      if (!(v > -60 && v < 3000)) v = H.hTerrain(x, y);
      HC[k] = v; if (++nHC > 30000) { HC = {}; nHC = 0; }
    }
    return v;
  }
  function hAt(x, y) {          // 0.5m ごとの高さを なめらかにつなぐ
    var gx = Math.floor(x * 2) / 2, gy = Math.floor(y * 2) / 2, fx = (x - gx) * 2, fy = (y - gy) * 2;
    var a = hRaw(gx, gy), b = hRaw(gx + 0.5, gy), c = hRaw(gx, gy + 0.5), d = hRaw(gx + 0.5, gy + 0.5);
    return (a * (1 - fx) + b * fx) * (1 - fy) + (c * (1 - fx) + d * fx) * fy;
  }

  // ================= 現場の形 =================
  // 場所の中の座標(u = 現場の右・v = 現場の奥)。入口(看板)は v がマイナスの がわ
  function Frame(cx, cy, rot) {
    var c = Math.cos(rot), s = Math.sin(rot), F = this;
    F.cx = cx; F.cy = cy; F.rot = rot;
    F.M0 = M4(cx, 0, -cy, 0, rot, 0);
    F.toW = function (u, v) { return [cx + u * c - v * s, cy + u * s + v * c]; };
    F.g = function (u, v) { var p = F.toW(u, v); return hAt(p[0], p[1]); };
  }
  Frame.prototype.M = function (u, v, h, rx, ry, rz, sx, sy, sz) { return mul(this.M0, M4(u, h, -v, rx, ry, rz, sx, sy, sz)); };
  // 箱: 下の高さ h0 から(u,v は まん中・ry = 場所の中で回す)
  Frame.prototype.box = function (bag, u, v, h0, w, hh, d, col, ry, emi) { bag.add(new T.BoxGeometry(w, hh, d), col, this.M(u, v, h0 + hh / 2, 0, ry || 0, 0), emi); };
  Frame.prototype.stick = function (bag, a, b, r, col, seg, emi) {      // a, b = [u, v, h]
    var A = new T.Vector3(a[0], a[2], -a[1]), B = new T.Vector3(b[0], b[2], -b[1]);
    bag.add(new T.CylinderGeometry(r, r, 1, seg || 5, 1, true), col, mul(this.M0, stickM(A, B)), emi);
  };

  var C_WHITE = '#f2f1ea', C_YEL = '#f6c400', C_POLE = '#b9bec6', C_WOOD = '#d4a86a', C_CONC = '#c9c5bc', C_DARK = '#2c2e33';
  function buildFence(bag, F, s) {
    var hw = s.w / 2, hd = s.d / 2, P = [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [-hw, -hd]];
    var skip = false;
    for (var e = 0; e < 4; e++) {
      var a = P[e], b = P[e + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.round(L / 2)), ang = Math.atan2(b[1] - a[1], b[0] - a[0]);
      for (var i = 0; i < n; i++) {
        var t0 = i / n, t1 = (i + 1) / n, u0 = a[0] + (b[0] - a[0]) * t0, v0 = a[1] + (b[1] - a[1]) * t0, u1 = a[0] + (b[0] - a[0]) * t1, v1 = a[1] + (b[1] - a[1]) * t1;
        var um = (u0 + u1) / 2, vm = (v0 + v1) / 2, len = L / n;
        if (e === 0 && Math.abs(um) < 1.3) { skip = true; continue; }   // 入口(見た目だけ。さくは どこも歩くのを止めない)
        var g = F.g(um, vm);
        [[0.4, 0.13], [0.8, 0.15]].forEach(function (r) {                // 白と黄色の横木(4つに分けて 色ちがい)
          for (var q = 0; q < 4; q++) {
            var tq = (q + 0.5) / 4 - 0.5;
            bag.add(new T.BoxGeometry(len / 4 * 0.99, r[1], 0.04), q % 2 ? C_WHITE : C_YEL, F.M(um + Math.cos(ang) * tq * len, vm + Math.sin(ang) * tq * len, g + r[0], 0, ang, 0), q % 2 ? 0.45 : 0.25);
          }
        });
        if (i === 0 || skip) {
          F.box(bag, u0, v0, g, 0.07, 1.0, 0.07, C_WHITE, ang);
          F.box(bag, u0, v0, g, 0.42, 0.08, 0.3, C_DARK, ang);
        }
        F.box(bag, u1, v1, g, 0.07, 1.0, 0.07, C_WHITE, ang);
        F.box(bag, u1, v1, g, 0.42, 0.08, 0.3, C_DARK, ang);
        skip = false;
      }
    }
    // 点滅するランプ(4すみ と 入口の両がわ)
    [[-hw, -hd], [hw, -hd], [hw, hd], [-hw, hd], [-1.3, -hd], [1.3, -hd]].forEach(function (p) {
      var g = F.g(p[0], p[1]);
      bag.add(new T.SphereGeometry(0.1, 6, 4), '#ffb020', F.M(p[0], p[1], g + 1.08), 2.6);
      bag.add(new T.CylinderGeometry(0.06, 0.06, 0.06, 6), C_DARK, F.M(p[0], p[1], g + 1.0));
    });
  }
  function cone(bag, F, u, v) {
    var g = F.g(u, v);
    bag.add(new T.ConeGeometry(0.17, 0.62, 8, 1, true), '#ff6a1a', F.M(u, v, g + 0.36), 0.15);
    bag.add(new T.CylinderGeometry(0.1, 0.125, 0.12, 8, 1, true), C_WHITE, F.M(u, v, g + 0.38), 0.7);
    bag.add(new T.BoxGeometry(0.38, 0.05, 0.38), C_DARK, F.M(u, v, g + 0.025));
  }
  function buildWork(bag, F, s) {
    var hw = s.w / 2, hd = s.d / 2;
    var B = s.B = { u0: -hw + 1.8, u1: Math.min(1.2, hw - 4.6), v0: 0.4, v1: hd - 1.4 };
    var bu = (B.u0 + B.u1) / 2, bv = (B.v0 + B.v1) / 2, bw = B.u1 - B.u0, bd = B.v1 - B.v0, g = F.g(bu, bv);
    s.gB = g;
    // 作りかけの建物: 土台・奥の壁・横の壁・柱・手前の低い壁
    F.box(bag, bu, bv, g - 0.3, bw + 0.4, 0.55, bd + 0.4, '#a9a59c');
    F.box(bag, bu, B.v1 - 0.12, g + 0.25, bw, 2.9, 0.24, C_CONC);
    F.box(bag, B.u0 + 0.12, bv, g + 0.25, 0.24, 2.3, bd - 0.2, '#d2cec5');
    F.box(bag, B.u1 - 0.15, bv, g + 0.25, 0.3, 3.2, 0.3, '#b7b2a8');
    F.box(bag, bu - bw * 0.2, B.v0 + 0.12, g + 0.25, bw * 0.55, 1.1, 0.24, '#d2cec5');
    F.box(bag, B.u0 + 0.15, B.v1 - 0.15, g + 0.25, 0.32, 3.25, 0.32, '#b7b2a8');
    for (var r = 0; r < 4; r++) F.stick(bag, [B.u1 - 0.15 + (r % 2 ? 0.06 : -0.06), B.v1 - 0.15 + (r > 1 ? 0.06 : -0.06), g + 3.0], [B.u1 - 0.15 + (r % 2 ? 0.06 : -0.06), B.v1 - 0.15 + (r > 1 ? 0.06 : -0.06), g + 3.7], 0.012, '#8a5a3a', 3);   // 鉄筋
    // 足場(手前に 2列・高さ 4.2m)と 板・すじかい・はしご
    var vo = B.v0 - 0.95, vi = B.v0 - 0.2, n = Math.max(2, Math.round(bw / 1.8)), top = 4.2;
    for (var i = 0; i <= n; i++) {
      var u = B.u0 - 0.3 + (bw + 0.6) * i / n;
      F.stick(bag, [u, vo, g], [u, vo, g + top], 0.035, C_POLE, 5);
      F.stick(bag, [u, vi, g], [u, vi, g + top], 0.035, C_POLE, 5);
      [1.05, 2.05, 3.1, 4.1].forEach(function (h) { F.stick(bag, [u, vo, g + h], [u, vi, g + h], 0.025, C_POLE, 4); });
      if (i < n) {
        var u2 = B.u0 - 0.3 + (bw + 0.6) * (i + 1) / n;
        F.stick(bag, [u, vo, g + (i % 2 ? 0.1 : 2.05)], [u2, vo, g + (i % 2 ? 2.05 : 0.1)], 0.02, C_POLE, 4);
        F.stick(bag, [u, vo, g + (i % 2 ? 2.05 : 4.1)], [u2, vo, g + (i % 2 ? 4.1 : 2.05)], 0.02, C_POLE, 4);
      }
    }
    [1.05, 2.05, 3.1, 4.1].forEach(function (h) { F.stick(bag, [B.u0 - 0.3, vo, g + h], [B.u1 + 0.3, vo, g + h], 0.025, C_POLE, 4); F.stick(bag, [B.u0 - 0.3, vi, g + h], [B.u1 + 0.3, vi, g + h], 0.025, C_POLE, 4); });
    [2.0, 3.55].forEach(function (h) { F.box(bag, bu, (vo + vi) / 2, g + h, bw + 0.6, 0.06, 0.62, h > 3 ? '#9aa0a8' : C_WOOD); });
    s.plank = { u0: B.u0 + 0.2, u1: B.u1 - 0.2, v: (vo + vi) / 2, h: 2.06 };
    // 青いシート(足場の 左がわに かける)
    for (var tq = 0; tq < 3; tq++) F.box(bag, B.u0 - 0.3 + (bw * 0.3 + 0.3) * (tq + 0.5) / 3, vo - 0.06 - (tq % 2) * 0.03, g + 1.2, (bw * 0.3 + 0.3) / 3 + 0.02, 2.9, 0.02, tq % 2 ? '#123f8f' : '#0d3478');   // 青いシート(しわの濃い うすい)
    // 投光器(夜に 足場を照らす)
    var lu0 = B.u1 + 1.7, lv0 = B.v0 - 2.6, lg0 = F.g(lu0, lv0);
    [0, 2.1, 4.2].forEach(function (a) { F.stick(bag, [lu0 + Math.cos(a) * 0.35, lv0 + Math.sin(a) * 0.35, lg0], [lu0, lv0, lg0 + 1.6], 0.018, C_DARK, 4); });
    F.stick(bag, [lu0, lv0, lg0 + 1.5], [lu0, lv0, lg0 + 2.1], 0.025, C_DARK, 4);
    var lry = Math.atan2(bu - lu0, -((B.v0 - 0.5) - lv0));          // 足場のほうへ向ける
    bag.add(new T.BoxGeometry(0.5, 0.36, 0.16), C_DARK, F.M(lu0, lv0, lg0 + 2.2, 0.12, lry, 0));
    bag.add(new T.BoxGeometry(0.44, 0.3, 0.02), '#fff4c0', F.M(lu0, lv0, lg0 + 2.2, 0.12, lry, 0).multiply(M4(0, 0, 0.09)), 1.6);
    // はしご(足場の右はし)
    var lu = B.u1 + 0.75, lv = (vo + vi) / 2;
    s.ladder = { u: lu, v: lv };
    F.stick(bag, [lu - 0.22, lv - 0.45, g], [lu - 0.22, lv, g + 2.3], 0.025, '#d9dde3', 4);
    F.stick(bag, [lu + 0.22, lv - 0.45, g], [lu + 0.22, lv, g + 2.3], 0.025, '#d9dde3', 4);
    for (var st = 1; st <= 6; st++) { var tt = st / 7; F.stick(bag, [lu - 0.22, lv - 0.45 * (1 - tt), g + 2.3 * tt], [lu + 0.22, lv - 0.45 * (1 - tt), g + 2.3 * tt], 0.018, '#d9dde3', 3); }
    // 小さなショベルカー(右の奥)
    var eu = hw - 2.4, ev = hd - 2.5, eg = F.g(eu, ev), ey = Math.PI * 0.85;
    function ex(lu2, lv2, h, w, hh, d, col, emi, rx) {           // ショベルカーの中の箱(ey だけ回す)
      var c = Math.cos(ey), sn = Math.sin(ey);
      bag.add(new T.BoxGeometry(w, hh, d), col, F.M(eu + lu2 * c - lv2 * sn, ev + lu2 * sn + lv2 * c, eg + h, rx || 0, ey, 0), emi);
    }
    ex(0, 0.55, 0.22, 1.9, 0.42, 0.42, C_DARK); ex(0, -0.55, 0.22, 1.9, 0.42, 0.42, C_DARK);
    ex(0, 0, 0.55, 1.7, 0.36, 1.1, '#3a3d42');
    ex(-0.05, 0, 0.95, 1.5, 0.5, 1.35, '#f2b705');
    ex(-0.35, 0.25, 1.65, 0.8, 0.95, 0.75, '#f2b705');
    ex(-0.33, 0.25, 1.72, 0.84, 0.6, 0.62, '#3c5a76', 0.35);       // 窓
    ex(-0.75, 0, 1.1, 0.25, 0.55, 1.3, '#e0a400');
    var c2 = Math.cos(ey), s2 = Math.sin(ey);
    function wp(lu2, lv2, h) { return [eu + lu2 * c2 - lv2 * s2, ev + lu2 * s2 + lv2 * c2, eg + h]; }
    F.stick(bag, wp(0.55, -0.2, 1.1), wp(1.35, -0.2, 2.2), 0.11, '#f2b705', 6);
    F.stick(bag, wp(1.35, -0.2, 2.2), wp(1.75, -0.2, 0.9), 0.08, '#f2b705', 6);
    var bk = wp(1.8, -0.2, 0.55);
    bag.add(new T.BoxGeometry(0.42, 0.36, 0.5), '#55585e', F.M(bk[0], bk[1], bk[2], 0.4, ey, 0));
    // 資材の山(左の手前): 木材・ブロック・砂・土のう・パイプ
    var mu = -hw + 2.3, mv = -hd + 2.0, mg = F.g(mu, mv);
    s.pile = { u: mu + 1.3, v: mv + 0.4 };
    for (var ly = 0; ly < 2; ly++) for (var q = 0; q < 3; q++) F.box(bag, mu - 0.6, mv - 0.3 + q * 0.16, mg + ly * 0.13, 2.4, 0.12, 0.13, q % 2 ? '#d9b27c' : C_WOOD, ly ? 0.06 : 0);
    for (q = 0; q < 3; q++) F.box(bag, mu + 1.15, mv - 0.5 + q * 0.42, mg, 0.6, 0.2 + (q % 2) * 0.2, 0.4, q % 2 ? '#b7b4ad' : '#a6a39c');
    bag.add(new T.ConeGeometry(0.85, 0.55, 9, 1, true), '#d6bd86', F.M(mu - 0.4, mv + 1.15, mg + 0.27));
    for (q = 0; q < 3; q++) bag.add(new T.SphereGeometry(0.22, 6, 4), '#bda57a', F.M(mu + 0.5 + q * 0.38, mv + 1.25, mg + 0.11, 0, q, 0, 1, 0.5, 0.75));
    [[-0.07, 0.07], [0.07, 0.07], [0, 0.18]].forEach(function (o) { bag.add(new T.CylinderGeometry(0.06, 0.06, 2.2, 6, 1, true), '#9aa0a8', F.M(mu - 0.6, mv - 0.9 + o[0], mg + o[1], 0, 0, Math.PI / 2)); });
    // コーン
    [[-1.9, -hd - 0.5], [1.9, -hd - 0.5], [-hw + 0.8, hd - 0.8], [hw - 0.8, -hd + 0.8], [0.6, -hd + 1.6]].forEach(function (p) { cone(bag, F, p[0], p[1]); });
    // 看板の あし と うら(字の板は 別の形)
    var su = 3.0, sv = -hd - 1.0, sg = F.g(su, sv);
    s.signAt = { u: su, v: sv, g: sg };
    F.box(bag, su - 0.62, sv, sg, 0.07, 1.9, 0.07, C_WHITE); F.box(bag, su + 0.62, sv, sg, 0.07, 1.9, 0.07, C_WHITE);
    F.box(bag, su, sv + 0.045, sg + 0.78, 1.62, 1.13, 0.05, '#e7e3d8');
  }
  // 工事の休憩所(プレハブ・ひさし・ベンチ・やかん)。場所の中の座標で 手前(v マイナス)が 現場のほう
  function buildRest(bag, R, s) {
    var g = R.g(0, 0.4), gf = R.g(0, -1.4);
    s.gR = g;
    F_box(R, bag, 0, 0.6, g - 0.4, 3.8, 0.55, 2.6, '#6c6f75');                  // 土台
    F_box(R, bag, 0, 0.6, g + 0.15, 3.6, 2.35, 2.4, '#ebe6d8');                // かべ
    F_box(R, bag, 0, 0.6, g + 2.5, 3.8, 0.16, 2.6, '#55789a');                 // 屋根
    F_box(R, bag, 0, 0.6, g + 2.45, 3.66, 0.06, 2.46, '#3f5c78');
    F_box(R, bag, 1.05, -0.62, g + 0.15, 0.8, 1.95, 0.05, '#8f969e');          // 戸
    F_box(R, bag, 1.35, -0.66, g + 1.05, 0.06, 0.12, 0.04, '#d9dde3');
    F_box(R, bag, -0.7, -0.62, g + 1.0, 1.25, 0.85, 0.05, '#e9eef2');          // 窓わく
    F_box(R, bag, -0.7, -0.64, g + 1.06, 1.12, 0.73, 0.04, '#ffe2a0', 0, 0.95);   // 窓(夜に あかり)
    F_box(R, bag, -0.7, -0.665, g + 1.06, 0.04, 0.73, 0.02, '#e9eef2');
    // ピンクの R の札(会社のしるし)
    F_box(R, bag, 1.62, 0.6, g + 1.55, 0.04, 0.62, 0.62, '#ff4f9e', 0, 0.5);
    addR(bag, R.M(1.645, 0.6, g + 1.86, 0, Math.PI / 2, 0, 0.44, 0.44, 0.06), '#ffffff', 0.6);
    // ひさし(緑と白のしま)と 柱
    [-1.75, 1.75].forEach(function (u) { R.stick(bag, [u, -2.35, R.g(u, -2.35)], [u, -2.35, g + 2.3], 0.04, '#d9dde3', 5); });
    F_box(R, bag, 0, -2.335, g + 1.91, 1.28, 0.36, 0.03, '#5a3a22');            // 札の うらの板
    F_box(R, bag, 0, -2.35, g + 2.16, 3.5, 0.07, 0.07, '#d9dde3');
    for (var q = 0; q < 6; q++) bag.add(new T.BoxGeometry(3.7 / 6, 0.05, 1.85), q % 2 ? '#f4f2ea' : '#3f9d6a', R.M(-1.85 + 3.7 / 6 * (q + 0.5), -1.5, g + 2.32, -0.12, 0, 0));
    // ベンチ 2つ(座る所 4つ)と 木の箱(5人目)
    s.seats = [];
    [-0.9, 0.9].forEach(function (cu) {
      var bg = R.g(cu, -1.15);
      F_box(R, bag, cu, -1.15, bg + 0.36, 1.45, 0.06, 0.38, '#b98a55');
      F_box(R, bag, cu, -0.97, bg + 0.5, 1.45, 0.24, 0.05, '#a87a48');
      [-0.62, 0.62].forEach(function (d) { F_box(R, bag, cu + d, -1.15, bg, 0.06, 0.36, 0.34, '#5a5f66'); });
      s.seats.push({ u: cu - 0.36, v: -1.17, g: bg - 0.04, yaw: 0 }, { u: cu + 0.36, v: -1.17, g: bg - 0.04, yaw: 0 });
    });
    var xu = 2.35, xv = -1.9, xg = R.g(xu, xv);
    F_box(R, bag, xu, xv, xg, 0.5, 0.38, 0.42, '#c9944f');
    s.seats.push({ u: xu, v: xv, g: xg - 0.06, yaw: 1.1 });
    // 小さな机・やかん・湯のみ・休んでいる ヘルメット
    var tu = 0, tv = -2.15, tg = R.g(tu, tv);
    F_box(R, bag, tu, tv, tg + 0.58, 1.0, 0.04, 0.55, '#e9e6de');
    [[-0.44, -0.22], [0.44, -0.22], [-0.44, 0.22], [0.44, 0.22]].forEach(function (d) { R.stick(bag, [tu + d[0], tv + d[1], tg], [tu + d[0], tv + d[1], tg + 0.58], 0.015, '#8f969e', 4); });
    var kx = tu - 0.22, kh = tg + 0.6;
    bag.add(new T.SphereGeometry(0.13, 10, 6, 0, Math.PI * 2, 0, Math.PI * 0.62), '#cfd3d9', R.M(kx, tv, kh + 0.03, Math.PI, 0, 0, 1, 0.72, 1));
    bag.add(new T.CylinderGeometry(0.124, 0.124, 0.03, 10), '#bfc3c9', R.M(kx, tv, kh + 0.02));
    bag.add(new T.SphereGeometry(0.115, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#d9dde3', R.M(kx, tv, kh + 0.1, 0, 0, 0, 1, 0.55, 1));
    bag.add(new T.SphereGeometry(0.025, 5, 3), C_DARK, R.M(kx, tv, kh + 0.17));
    bag.add(new T.CylinderGeometry(0.014, 0.022, 0.16, 5), '#cfd3d9', R.M(kx + 0.15, tv, kh + 0.1, 0, 0, -0.9));
    bag.add(new T.TorusGeometry(0.09, 0.012, 3, 8, Math.PI), C_DARK, R.M(kx, tv, kh + 0.17, 0, Math.PI / 2, 0));
    [0.12, 0.3].forEach(function (d) { bag.add(new T.CylinderGeometry(0.04, 0.034, 0.08, 8), d > 0.2 ? '#7fb39a' : '#f2efe6', R.M(tu + d, tv - 0.08, kh + 0.04)); });
    bag.add(new T.SphereGeometry(0.15, 9, 4, 0, Math.PI * 2, 0, Math.PI / 2), '#ffd21f', R.M(tu + 0.32, tv + 0.12, kh));
    s.kettle = { u: kx, v: tv, h: kh + 0.3 };
    // 植木ばち(戸の よこ)
    F_box(R, bag, 1.75, -0.95, gf, 0.32, 0.3, 0.32, '#b0603a');
    bag.add(new T.SphereGeometry(0.28, 7, 5), '#4f9a52', R.M(1.75, -0.95, gf + 0.5, 0, 0, 0, 1, 1.1, 1));
  }
  function F_box(F, bag, u, v, h0, w, hh, d, col, ry, emi) { F.box(bag, u, v, h0, w, hh, d, col, ry, emi); }
  // 休憩所を置く所: 現場の となりで、歩けて・平らで・水の中でない所
  function restCands(s) {
    var hw = s.w / 2, hd = s.d / 2, c = Math.cos(s.rot), sn = Math.sin(s.rot);
    if (s.rest) return [[s.rest.x, s.rest.y]];
    return [[hw + 4.2, -0.5], [-hw - 4.2, -0.5], [1.5, -hd - 5.0], [0, hd + 4.4], [hw + 4.2, hd - 1], [-hw - 4.2, hd - 1]].map(function (q) { return [s.x + q[0] * c - q[1] * sn, s.y + q[0] * sn + q[1] * c]; });
  }
  function restScore(p, ci, hFn, walkFn) {
    var hs = [], ok = 0, tot = 0;
    for (var a = -2; a <= 2; a += 1) for (var b = -2; b <= 2; b += 1) {
      var x = p[0] + a * 1.1, y = p[1] + b * 1.1, h = hFn(x, y); hs.push(h); tot++;
      if (h > 0.3 && walkFn(x, y)) ok++;
    }
    var lo = Math.min.apply(null, hs), hi = Math.max.apply(null, hs);
    return { ok: ok / tot, score: ok / tot * 10 - Math.max(0, hi - lo - 0.6) * 3 - ci * 0.05 };
  }
  function bestRest(s, hFn, walkFn) {
    var best = null;
    restCands(s).forEach(function (p, ci) { var r = restScore(p, ci, hFn, walkFn); if (!best || r.score > best.score) best = { x: p[0], y: p[1], score: r.score, i: ci }; });
    return best;
  }
  function pickRest(s) {
    var best = null, e = EARLY.rest[s.id];
    if (e && e.sx === s.x && e.sy === s.y) {          // 木をよけた所(島が木を置く前に決めた所)が 歩けるなら そこにする
      var p = restCands(s)[e.i], r = p && restScore(p, e.i, hRaw, function (x, y) { return H.canWalk(x, y); });
      if (r && r.ok >= 0.8) best = { x: p[0], y: p[1] };
    }
    if (!best) best = bestRest(s, hRaw, function (x, y) { return H.canWalk(x, y); });
    var fx = s.x - best.x, fy = s.y - best.y, L = Math.hypot(fx, fy) || 1;
    return new Frame(best.x, best.y, face(fx / L, fy / L));
  }
  // 島が木を置くときに 聞いてくる: 現場の広さ+3m・休憩所のまわり 5.5m には 木を置かない
  //   (データが 木より後に届いたときは 今までどおり。木と重なっても こわれない)
  function noTree(x, y, hT) {
    if (EARLY.first === null) EARLY.first = !!EARLY_J;
    if (!EARLY_J) return false;
    if (!EARLY.list) {
      try { EARLY.list = normalize(EARLY_J); } catch (e) { EARLY.list = []; }
      EARLY.list.forEach(function (s) { var b = bestRest(s, hT, function () { return true; }); EARLY.rest[s.id] = { i: b.i, x: b.x, y: b.y, sx: s.x, sy: s.y }; });
    }
    for (var i = 0; i < EARLY.list.length; i++) {
      var s = EARLY.list[i], dx = x - s.x, dy = y - s.y, r = EARLY.rest[s.id];
      if (Math.abs(dx) > 60 || Math.abs(dy) > 60) continue;
      var c = Math.cos(s.rot), sn = Math.sin(s.rot), u = dx * c + dy * sn, v = -dx * sn + dy * c;
      if ((Math.abs(u) < s.w / 2 + 3 && Math.abs(v) < s.d / 2 + 3) || Math.hypot(x - r.x, y - r.y) < 5.5) { EARLY.skipped++; return true; }
    }
    return false;
  }

  // ================= 看板の字(現場ごとに 1まいの絵: 上が看板・下が 休憩所の札) =================
  function minsLeft(s) { if (s.t0 === null || s.mins === null) return null; return Math.ceil((s.t0 + s.mins * 60e3 - now()) / 60e3); }
  function signKey(s) { var m = minsLeft(s); return s.done ? 'done' : (m === null ? 'n' : (m <= 0 ? 'soon' : 'm' + m)); }
  function statusText(s) { var m = minsLeft(s); return s.done ? '完成しました!' : (m === null ? '工事中' : (m <= 0 ? 'もうすぐ完成' : 'あと約' + fmtMin(m))); }
  function fmtMin(m) { return m >= 120 ? Math.round(m / 60) + '時間' : m + '分'; }
  function wrapText(g, t, maxW) {
    var out = [], cur = ''; Array.from(t).forEach(function (ch) { if (g.measureText(cur + ch).width > maxW && cur) { out.push(cur); cur = ch; } else cur += ch; });
    if (cur) out.push(cur); return out.slice(0, 2);
  }
  function drawSign(s) {
    var c = s.cv, g = c.getContext('2d'), W = 512, done = s.done, m = minsLeft(s);
    g.clearRect(0, 0, 512, 512);
    g.fillStyle = '#fbfaf5'; g.fillRect(0, 0, W, 352);
    g.fillStyle = done ? '#2fa35a' : '#ff7414'; g.fillRect(0, 0, W, 96);
    g.fillStyle = '#ffffff'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = 'bold 62px "Hiragino Sans","Noto Sans JP",sans-serif'; g.fillText(done ? '完成しました!' : '工事中', W / 2, 52);
    g.fillStyle = '#20222a'; g.font = 'bold 44px "Hiragino Sans","Noto Sans JP",sans-serif';
    var ls = wrapText(g, s.what, W - 40); ls.forEach(function (l, i) { g.fillText(l, W / 2, (ls.length === 1 ? 160 : 140) + i * 52); });
    if (s.place) { g.fillStyle = '#6b6f78'; g.font = '28px "Hiragino Sans","Noto Sans JP",sans-serif'; g.fillText('(' + s.place + ')', W / 2, 228); }
    g.font = 'bold 40px "Hiragino Sans","Noto Sans JP",sans-serif';
    if (done) { g.fillStyle = '#2b8a4c'; g.fillText('ありがとうございました', W / 2, 284); }
    else { g.fillStyle = '#d6392e'; g.fillText(m === null ? 'ご注意ください' : (m <= 0 ? 'もうすぐ完成!' : 'あと 約' + fmtMin(m)), W / 2, 284); }
    for (var i = -2; i < 22; i++) { g.fillStyle = (i % 2) ? '#20222a' : '#f6c400'; g.beginPath(); g.moveTo(i * 28, 352); g.lineTo(i * 28 + 28, 352); g.lineTo(i * 28 + 46, 326); g.lineTo(i * 28 + 18, 326); g.fill(); }
    g.fillStyle = '#20222a'; g.font = 'bold 18px "Hiragino Sans",sans-serif'; g.textAlign = 'right'; g.fillText('ROUGEX TREE', W - 14, 312);
    // 休憩所の札
    g.fillStyle = '#7a5232'; g.fillRect(0, 384, W, 128);
    g.strokeStyle = '#f2d9a6'; g.lineWidth = 6; g.strokeRect(8, 392, W - 16, 112);
    g.fillStyle = '#fff6e2'; g.textAlign = 'center'; g.font = 'bold 54px "Hiragino Sans","Noto Sans JP",sans-serif'; g.fillText('工事の休憩所', W / 2, 450);
    s.tex.needsUpdate = true; s.signKey = signKey(s);
  }
  function buildSign(s) {
    var cv = document.createElement('canvas'); cv.width = cv.height = 512; s.cv = cv;
    s.tex = new T.CanvasTexture(cv); s.tex.colorSpace = T.SRGBColorSpace; s.tex.anisotropy = 4; s.tex.userData.moyou = false;   // あとで描きかえる(残り時間・完成)ので 模様係に あずけない
    var g = new T.BufferGeometry(), P = [], N = [], UV = [];
    function plane(M, w, h, v0, v1) {
      var pts = [[-w / 2, -h / 2, 0, v0], [w / 2, -h / 2, 1, v0], [w / 2, h / 2, 1, v1], [-w / 2, h / 2, 0, v1]], nm = new T.Vector3(0, 0, 1).transformDirection(M);
      [0, 1, 2, 0, 2, 3].forEach(function (k) { var q = pts[k], v = new T.Vector3(q[0], q[1], 0).applyMatrix4(M); P.push(v.x, v.y, v.z); N.push(nm.x, nm.y, nm.z); UV.push(q[2], q[3]); });
    }
    var A = s.signAt, R = s.R;
    plane(s.F.M(A.u, A.v - 0.0, A.g + 1.345), 1.5, 1.03, 1 - 352 / 512, 1);
    plane(R.M(0, -2.38, s.gR + 2.08), 1.2, 0.3, 0, 0.25);
    g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(N, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(UV, 2));
    g.computeBoundingSphere();
    s.signMat = new T.MeshLambertMaterial({ map: s.tex, emissive: 0xffffff, emissiveMap: s.tex, emissiveIntensity: 0.12 + 0.6 * NIGHT });
    s.sign = new T.Mesh(g, s.signMat); s.sign.userData.bu = '工事中の場所';
    H.scene.add(s.sign);
    drawSign(s);
  }

  // ================= 作業員の形 =================
  var LOOKS = [
    { name: 'ゲンさん', skin: '#f1c9a5', hel: '#ffd21f', vest: '#ff7a1a', shirt: '#36588a', pants: '#3b3f4a', towel: '#ffffff' },
    { name: 'タケさん', skin: '#d9a47a', hel: '#ffffff', vest: '#b9e832', shirt: '#59684a', pants: '#6b5a44', fat: 1, hige: '#3a2a1a' },
    { name: 'ヨシさん', skin: '#f5d2b8', hel: '#ff8c1a', vest: '#ffd21f', shirt: '#8c3b3b', pants: '#2f3a52' },
    { name: 'マサさん', skin: '#a8714f', hel: '#ffd21f', vest: '#b9e832', shirt: '#2b2a2e', pants: '#4a4f5a', towel: '#3a8fd6' },
    { name: 'ケンさん', skin: '#efc39b', hel: '#ffffff', vest: '#ff7a1a', shirt: '#3f7f6a', pants: '#3b3f4a', fat: 1 }];
  var ROLES = ['hammer', 'carry', 'barrow', 'inspect', 'hammer2'];
  function buildWorker(bag, wk, L) {
    var fat = !!L.fat, SH = fat ? 0.2 : 0.18, HY = 1.22, HR = 0.25, glove = '#f3f1ea', boot = '#3a3330';
    function V(x, y, z) { return new T.Vector3(x, y, z); }
    function add(geo, col, M, pt, emi) { bag.add(geo, col, M, emi || 0, wk, pt, true); }
    function lathe(pts, col, pt, emi) { add(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), 10), col, M4(0, 0, 0), pt, emi); }
    function ball(r, col, p, s, pt, w, h, emi) { add(new T.SphereGeometry(r, w || 6, h || 4), col, M4(p[0], p[1], p[2], 0, 0, 0, s ? s[0] : 1, s ? s[1] : 1, s ? s[2] : 1), pt, emi); }
    function stick(a, b, r, col, pt, seg) { add(new T.CylinderGeometry(r, r, 1, seg || 6), col, stickM(a, b), pt); }
    // 足(もも・すね・安全ぐつ)
    [1, -1].forEach(function (sd) {
      var hx = sd * 0.085;
      stick(V(hx, 0.47, 0), V(hx, 0.25, 0), fat ? 0.075 : 0.068, L.pants, sd > 0 ? 1 : 2, 7);
      stick(V(hx, 0.26, 0), V(hx, 0.07, 0), 0.062, L.pants, sd > 0 ? 5 : 6, 7);
      ball(0.085, boot, [hx, 0.05, 0.035], [0.95, 0.6, 1.35], sd > 0 ? 5 : 6);
    });
    // こし・胴(シャツ)・反射ベスト・反射のしま
    if (fat) lathe([[0.001, 0.4], [0.2, 0.41], [0.25, 0.5], [0.26, 0.64]], L.pants, 0);
    else lathe([[0.001, 0.4], [0.15, 0.402], [0.185, 0.45], [0.19, 0.64]], L.pants, 0);
    var tr = fat ? 0.27 : 0.2;
    lathe([[tr - 0.01, 0.6], [tr + 0.005, 0.74], [tr - 0.02, 0.86], [0.12, 0.95], [0.001, 0.99]], L.shirt, 0);
    lathe([[tr + 0.012, 0.6], [tr + 0.02, 0.74], [tr - 0.005, 0.86], [0.13, 0.935], [0.09, 0.95]], L.vest, 0, 0.12);
    [0.68, 0.79].forEach(function (y) { add(new T.CylinderGeometry(tr + 0.026, tr + 0.026, 0.035, 12, 1, true), '#eef3f6', M4(0, y, 0), 0, 1.1); });
    add(new T.BoxGeometry(0.04, 0.3, 0.02), '#eef3f6', M4(0.09, 0.76, tr + 0.012, 0.08, 0, 0), 0, 1.1);
    add(new T.BoxGeometry(0.04, 0.3, 0.02), '#eef3f6', M4(-0.09, 0.76, tr + 0.012, 0.08, 0, 0), 0, 1.1);
    // 腕(手は2本・軍手)
    [1, -1].forEach(function (sd) {
      var pt = sd > 0 ? 3 : 4, S = V(sd * SH, 0.87, 0);
      add(new T.CapsuleGeometry(0.056, 0.22, 1, 6), L.shirt, M4(S.x, S.y - 0.16, 0), pt);
      ball(0.064, glove, [S.x, S.y - 0.33, 0], null, pt);
    });
    // 首のタオル
    if (L.towel) { add(new T.TorusGeometry(0.12, 0.045, 4, 10), L.towel, M4(0, 0.965, 0, Math.PI / 2, 0, 0), 0); add(new T.BoxGeometry(0.07, 0.17, 0.03), L.towel, M4(0.07, 0.86, tr + 0.03, 0.12, 0, 0.1), 0); }
    // 頭と顔
    ball(HR, L.skin, [0, HY, 0], [1, 0.95, 0.96], 0, 11, 8);
    [1, -1].forEach(function (sd) { ball(0.045, L.skin, [sd * HR * 0.97, HY - 0.02, -0.01], [0.6, 1, 1], 0, 5, 3); });
    function fz(x, dy) { return 0.96 * Math.sqrt(Math.max(0, HR * HR - x * x - (dy / 0.95) * (dy / 0.95))); }
    [1, -1].forEach(function (sd) {
      var ex = sd * 0.085, ey = -0.03;
      ball(0.032, '#2b2116', [ex, HY + ey, fz(ex, ey) - 0.004], [1, 1.3, 0.55], 0, 5, 4);
      ball(0.011, '#ffffff', [ex + 0.01, HY + ey + 0.016, fz(ex, ey) + 0.012], null, 0, 3, 2);
      ball(0.042, '#ff9c9c', [sd * 0.15, HY - 0.1, fz(0.15, -0.1) - 0.002], [1, 0.65, 0.45], 0, 5, 3);
    });
    if (L.hige) ball(0.05, L.hige, [0, HY - 0.085, fz(0, -0.085) + 0.005], [1.6, 0.6, 0.6], 0, 6, 3);
    ball(0.024, '#9c4038', [0, HY - 0.13, fz(0, -0.13) - 0.004], [1.5, 0.7, 0.5], 0, 5, 3);
    // ヘルメット(ふち・まん中の すじ・R のマーク)
    add(new T.SphereGeometry(HR + 0.045, 12, 5, 0, Math.PI * 2, 0, Math.PI / 2), L.hel, M4(0, HY + 0.035, 0, 0, 0, 0, 1, 0.92, 1.04), 0, 0.15);
    add(new T.CylinderGeometry(HR + 0.075, HR + 0.08, 0.025, 14), L.hel, M4(0, HY + 0.04, 0.015, 0, 0, 0, 1, 1, 1.1), 0, 0.15);
    add(new T.TorusGeometry(HR + 0.045, 0.02, 4, 12, Math.PI), L.hel, M4(0, HY + 0.035, 0, 0, Math.PI / 2, 0, 1, 0.92, 1.04), 0);   // まん中の すじ(ヘルメットの形に そって)
    var fy = 0.52;      // R のマークを 貼る所(ヘルメットの おでこ・上向き 30度)
    add(new T.CylinderGeometry(0.074, 0.074, 0.012, 12), '#ff4f9e', M4(0, HY + 0.035 + 0.282 * Math.sin(fy), 0.31 * Math.cos(fy), Math.PI / 2 - fy, 0, 0), 0, 0.6);
    addR(bag, mul(M4(0, HY + 0.035 + 0.288 * Math.sin(fy), 0.316 * Math.cos(fy), -fy, 0, 0), M4(0, 0, 0, 0, 0, 0, 0.09, 0.09, 0.02)), '#ffffff', 0.7, wk, 0, true);
    // 持ち物: トンカチ(右手)・湯のみ(右手)・運ぶ箱・一輪車・バインダー(左手)
    var hr = V(-SH, 0.54, 0);
    stick(V(hr.x, hr.y - 0.02, -0.06), V(hr.x, hr.y - 0.02, 0.3), 0.016, '#8a5a3a', 7, 5);
    add(new T.BoxGeometry(0.05, 0.16, 0.055), '#4a4d55', M4(hr.x, hr.y - 0.02, 0.3), 7);
    add(new T.CylinderGeometry(0.038, 0.032, 0.08, 8), '#7fb39a', M4(hr.x, hr.y + 0.01, 0.05), 8);
    add(new T.BoxGeometry(0.44, 0.3, 0.34), '#c8955a', M4(0, 0.72, 0.4), 9);
    add(new T.BoxGeometry(0.45, 0.04, 0.12), '#e3c27a', M4(0, 0.86, 0.4), 9);
    // 一輪車(押す): 手で持つ棒・荷台・砂・車輪
    stick(V(0.2, 0.58, 0.16), V(0.22, 0.38, 1.05), 0.018, '#5a5f66', 10, 5); stick(V(-0.2, 0.58, 0.16), V(-0.22, 0.38, 1.05), 0.018, '#5a5f66', 10, 5);
    add(new T.CylinderGeometry(0.34, 0.22, 0.26, 8, 1, true), '#2f8f5a', M4(0, 0.48, 0.82, 0, 0, 0, 1, 1, 1.3), 10);
    add(new T.CylinderGeometry(0.22, 0.22, 0.02, 8), '#2f8f5a', M4(0, 0.35, 0.82, 0, 0, 0, 1, 1, 1.3), 10);
    add(new T.ConeGeometry(0.28, 0.16, 8), '#d6bd86', M4(0, 0.63, 0.82, 0, 0, 0, 1, 1, 1.25), 10);
    add(new T.CylinderGeometry(0.15, 0.15, 0.07, 10), C_DARK, M4(0, 0.15, 1.22, 0, 0, Math.PI / 2), 10);
    stick(V(0.16, 0.35, 0.95), V(0.16, 0.15, 1.22), 0.014, '#5a5f66', 10, 4); stick(V(-0.16, 0.35, 0.95), V(-0.16, 0.15, 1.22), 0.014, '#5a5f66', 10, 4);
    // バインダー(左手)
    add(new T.BoxGeometry(0.2, 0.02, 0.27), '#7a5a3a', M4(SH, 0.53, 0.13), 11);
    add(new T.BoxGeometry(0.17, 0.022, 0.22), '#ffffff', M4(SH, 0.535, 0.14), 11);
  }

  // ================= 組み立て =================
  function clearAll() {
    SITES.forEach(function (s) {
      if (s.mesh) { H.scene.remove(s.mesh); s.mesh.geometry.dispose(); }
      if (s.sign) { H.scene.remove(s.sign); s.sign.geometry.dispose(); s.signMat.dispose(); s.tex.dispose(); }
    });
    if (WMESH) { H.scene.remove(WMESH); WMESH.geometry.dispose(); WMESH = null; }
    SITES = []; WK = []; near = null; if (talk) endTalk(); inSite = null;
  }
  var stat = { tri: 0, ms: 0 };
  function rebuild(list) {
    var t0 = performance.now();
    clearAll(); HC = {}; nHC = 0;
    if (!SMAT) SMAT = staticMat();
    if (!WMAT) WMAT = workerMat();
    var tri = 0;
    list.forEach(function (s) {
      s.F = new Frame(s.x, s.y, s.rot);
      s.R = pickRest(s);
      var bag = new Bag();
      buildFence(bag, s.F, s); buildWork(bag, s.F, s); buildRest(bag, s.R, s);
      s.mesh = new T.Mesh(bag.geo(false), SMAT); s.mesh.userData.bu = '工事中の場所'; s.mesh.matrixAutoUpdate = false;
      H.scene.add(s.mesh); tri += bag.p.length / 9;
      buildSign(s);
      s.g0 = s.F.g(0, 0); s.vis = true; s.signKey = '';
      SITES.push(s);
    });
    // 作業員(全部の現場で 1つの形)
    var bag = new Bag(), k = 0;
    SITES.forEach(function (s, si) {
      for (var i = 0; i < s.n; i++) {
        var L = LOOKS[(i + si * 2) % LOOKS.length];
        buildWorker(bag, k, L);
        WK.push(newWorker(s, i, k, L)); k++;
      }
    });
    for (var j = 0; j < MAX_WK; j++) { if (!UA.value[j]) { UA.value[j] = new T.Vector4(0, -3000, 0, 0); UB.value[j] = new T.Vector4(); UC.value[j] = new T.Vector4(); } else UA.value[j].set(0, -3000, 0, 0); }
    if (k) {
      WMESH = new T.Mesh(bag.geo(true), WMAT); WMESH.frustumCulled = false; WMESH.matrixAutoUpdate = false; WMESH.userData.bu = '工事中の場所';
      WMESH.userData.hosoNo = true;      // 島の「小さい物は描かない」見張り(hosoCull)は 形の まん中(0,0,0)で きょりを測るので、作業員の形は 外してもらう
      H.scene.add(WMESH); stat.wtri = bag.p.length / 9; tri += stat.wtri;
    }
    try { if (H.renderer && H.renderer.compile && SITES.length) [SITES[0].mesh, SITES[0].sign, WMESH].forEach(function (o) { if (o) H.renderer.compile(o, H.camera, H.scene); }); } catch (e) {}   // 色の計算(シェーダー)を 先に作っておく(はじめて見たときに カクッとしないように)
    stat.tri = Math.round(tri); stat.ms = Math.round(performance.now() - t0);
    console.log('koji: 現場 ' + SITES.length + '・作業員 ' + WK.length + '人・三角形 ' + stat.tri + '・' + stat.ms + 'ms');
  }

  // ================= 作業員の動き =================
  function L2W(s, u, v) { return s.F.toW(u, v); }
  function newWorker(s, i, k, L) {
    var w = { s: s, i: i, k: k, L: L, role: ROLES[i], x: 0, y: 0, yaw: 0, lift: 0, ph: Math.random() * 10, t: Math.random() * 5,
      mode: 'work', task: null, path: [], hip: [0, 0], arm: [0, 0], sit: 0, tilt: 0, tool: 0, carry: 0, bow: 0, near: false, wait: 0, aim: 0 };
    if (s.done) { seatNow(w); return w; }
    startWork(w);
    return w;
  }
  function spot(w, u, v) { var p = L2W(w.s, u, v); return { x: p[0], y: p[1] }; }
  function startWork(w) {
    var s = w.s, B = s.B, hw = s.w / 2, hd = s.d / 2, p;
    w.mode = 'work'; w.sit = 0; w.lift = 0; w.path = []; w.carry = 0; w.tool = 0;
    if (w.role === 'hammer') { var pl = s.plank; p = spot(w, pl.u0 + (pl.u1 - pl.u0) * 0.6, pl.v); w.lift = pl.h; w.tool = 1; w.task = 'hammer'; w.wait = 4 + Math.random() * 4; }
    else if (w.role === 'hammer2') { p = spot(w, B.u0 - 0.55, (B.v0 + B.v1) / 2 + 0.2); w.tool = 1; w.task = 'hammer'; w.wait = 5 + Math.random() * 4; }
    else if (w.role === 'carry') { p = spot(w, s.pile.u, s.pile.v); w.task = 'carry'; w.carry = 1; w.stage = 0; w.tgt = null; w.wait = 0; }
    else if (w.role === 'barrow') { p = spot(w, s.pile.u + 0.6, s.pile.v - 0.8); w.task = 'barrow'; w.carry = 2; w.stage = 0; }
    else { p = spot(w, hw * 0.3, -hd * 0.5); w.task = 'inspect'; w.tool = 3; w.wait = 1; }
    w.x = p.x; w.y = p.y; w.yaw = faceL(s, 0, 1);
  }
  function backToWork(w) { startWork(w); }
  function seatNow(w) {
    var st = w.s.seats[w.i % w.s.seats.length], R = w.s.R, p = R.toW(st.u, st.v);
    w.mode = 'rest'; w.x = p[0]; w.y = p[1]; w.yaw = R.rot + st.yaw; w.sit = 1; w.lift = 0; w.tool = 0; w.carry = 0; w.path = []; w.seat = st; w.t = Math.random() * 6;
  }
  function goRest(w) {
    var s = w.s, st = s.seats[w.i % s.seats.length], R = s.R, p = R.toW(st.u, st.v), q = R.toW(st.u, st.v - 0.9);
    w.mode = 'toRest'; w.carry = 0; w.tool = 0; w.seat = st; w.path = [];
    if (w.lift > 0.1) {           // 足場の上の人は はしごまで歩いて、下りてから
      var l = s.ladder, a = L2W(s, l.u - 0.1, l.v + 0.05), b = L2W(s, l.u, l.v - 0.55);
      w.path.push({ x: a[0], y: a[1], lift: s.plank.h }, { x: b[0], y: b[1], lift: 0, climb: 1 });
    }
    w.path.push({ x: q[0], y: q[1] }, { x: p[0], y: p[1], sitDown: 1 });
    w.delay = 0.3 + w.i * 0.45;     // ばらばらに 歩きだす
  }
  // 1歩: 目的の所へ歩く。着いたら true
  function stepTo(w, tx, ty, dt, sp) {
    var dx = tx - w.x, dy = ty - w.y, d = Math.hypot(dx, dy);
    if (d < 0.06) return true;
    var want = face(dx / d, dy / d); w.yaw += wrapA(want - w.yaw) * Math.min(1, dt * 8);
    var m = Math.min(d, sp * dt); w.x += dx / d * m; w.y += dy / d * m;
    w.ph += dt * sp * 6.2; w.walking = sp;
    return false;
  }
  function turnTo(w, a, dt) { w.yaw += wrapA(a - w.yaw) * Math.min(1, dt * 5); }
  function updWorker(w, dt, tt, pos) {
    var s = w.s;
    w.walking = 0; w.t += dt;
    var dx = pos.x - w.x, dy = pos.y - w.y, dp = Math.hypot(dx, dy), close = pos.view === 'walk' && dp < 3.6 && Math.abs(pos.g - (hAt(w.x, w.y) + w.lift)) < 2.5;
    var talking = talk && talk.w === w;
    if ((close || talking) && !w.near) { w.near = true; w.bow = 1; }
    if (!close && !talking && dp > 5) w.near = false;
    var armL = 0, armR = 0, tilt = 0, hold = w.near && w.mode !== 'toRest';
    if (hold) {                       // 手を止めて こちらを向いて 会釈
      if (w.mode !== 'rest') turnTo(w, face(dx / (dp || 1), dy / (dp || 1)), dt);
      armL = w.carry === 1 ? -1.25 : (w.carry === 2 ? -0.45 : 0); armR = armL; if (w.tool === 3) armL = -0.9;
    } else if (w.mode === 'work') {
      var r = workStep(w, dt, tt); armL = r[0]; armR = r[1]; tilt = r[2];
    } else if (w.mode === 'toRest') {
      if (w.delay > 0) { w.delay -= dt; }
      else if (w.path.length) {
        var P = w.path[0];
        if (P.climb) { w.climb = Math.min(1, (w.climb || 0) + dt / 1.6); w.lift = s.plank.h * (1 - w.climb); w.x += (P.x - w.x) * Math.min(1, dt * 1.2); w.y += (P.y - w.y) * Math.min(1, dt * 1.2); armL = -2.2 + 0.5 * Math.sin(tt * 9); armR = -2.2 - 0.5 * Math.sin(tt * 9); w.hipClimb = 0.4 * Math.sin(tt * 9); if (w.climb >= 1) { w.path.shift(); w.hipClimb = 0; } }
        else if (stepTo(w, P.x, P.y, dt, 1.25)) { if (P.sitDown) { w.mode = 'rest'; w.sit = 0; w.yaw = w.yaw; } w.path.shift(); }
      }
    } else if (w.mode === 'rest') {
      var st = w.seat; turnTo(w, s.R.rot + st.yaw + 0.22 * Math.sin(w.t * 0.4 + w.i), dt);
      w.sit = Math.min(1, w.sit + dt / 0.5);
      armL = -0.45; armR = -0.45;
      var cyc = (w.t + w.i * 3.1) % 11;      // ときどき お茶を飲む・となりと話す
      if (cyc > 7.5 && cyc < 9.6) { w.tool = 2; armR = -0.45 - 1.9 * Math.min(1, (cyc - 7.5) * 2, (9.6 - cyc) * 2); }
      else w.tool = 0;
      tilt = 0.06 * Math.sin(w.t * 1.7 + w.i) + 0.04;
    }
    if (w.bow > 0) { w.bow = Math.max(0, w.bow - dt / 0.9); tilt += 0.45 * Math.sin((1 - w.bow) * Math.PI); }
    // 歩く足と腕
    var sw = w.walking ? Math.sin(w.ph) * Math.min(1, w.walking) * 0.55 : 0;
    var hipL = sw, hipR = -sw;
    if (w.walking && w.carry === 0 && w.tool !== 1 && w.tool !== 3) { armL += -hipL * 0.8; armR += -hipR * 0.8; }
    if (w.walking && w.tool === 3) armR += -hipR * 0.8;
    if (w.hipClimb) { hipL = w.hipClimb; hipR = -w.hipClimb; }
    hipL -= 1.5 * w.sit; hipR -= 1.5 * w.sit;
    var bob = w.walking ? Math.abs(Math.sin(w.ph)) * 0.035 : 0.006 * Math.sin(tt * 2.1 + w.ph);
    var g = hAt(w.x, w.y) + w.lift - (w.sit > 0 ? 0.04 * w.sit + (w.seat ? (hAt(w.x, w.y) - w.seat.g - 0.04) * w.sit : 0) : 0);
    UA.value[w.k].set(w.x, g + bob, -w.y, w.yaw);
    UB.value[w.k].set(hipL, hipR, armL, armR);
    UC.value[w.k].set(w.sit, tilt, w.tool, w.carry);
  }
  function workStep(w, dt, tt) {
    var s = w.s, armL = 0, armR = 0, tilt = 0, B = s.B, hw = s.w / 2, hd = s.d / 2, p;
    if (w.task === 'hammer') {
      if (w.path.length) { var P = w.path[0]; if (stepTo(w, P.x, P.y, dt, 0.9)) w.path.shift(); return [0, -0.9, 0.05]; }
      var wallFace = w.role === 'hammer' ? faceL(s, 0, 1) : faceL(s, 1, 0);   // 足場の人は 奥の壁へ・地面の人は 左の壁へ
      turnTo(w, wallFace, dt);
      var f = ((w.t * 1.25 + w.i * 0.37) % 1);
      armR = f < 0.62 ? -0.9 - 1.9 * Math.pow(f / 0.62, 0.8) : (f < 0.72 ? -2.8 + 2.1 * ((f - 0.62) / 0.1) : -0.7);
      armL = -0.95; tilt = 0.12 + (f > 0.62 && f < 0.8 ? 0.12 : 0);
      w.wait -= dt;
      if (w.wait < 0) {               // 場所を すこし変える
        w.wait = 5 + Math.random() * 5;
        if (w.role === 'hammer') { var pl = s.plank; p = spot(w, pl.u0 + (pl.u1 - pl.u0) * (0.4 + 0.6 * Math.random()), pl.v); }   // 青いシートの うらに かくれない所
        else p = spot(w, B.u0 - 0.55, B.v0 + 0.4 + (B.v1 - B.v0 - 0.8) * Math.random());
        w.path = [p];
      }
      return [armL, armR, tilt];
    }
    if (w.task === 'carry') {         // 資材の山 → 建物の前 を行ったり来たり(箱を運ぶ)
      if (w.wait > 0) { w.wait -= dt; return [-1.35, -1.35, 0.55 * Math.sin(Math.min(1, w.wait / 0.8) * Math.PI)]; }
      var tgt = w.stage === 0 ? spot(w, B.u1 - 0.6 - Math.random() * 0, B.v0 - 1.6) : spot(w, s.pile.u, s.pile.v);
      if (!w.tgt) w.tgt = tgt;
      if (stepTo(w, w.tgt.x, w.tgt.y, dt, 1.05)) { w.carry = w.stage === 0 ? 0 : 1; w.stage = 1 - w.stage; w.wait = 0.8; w.tgt = null; }
      return w.carry === 1 ? [-1.25, -1.25, 0.04] : [0, 0, 0];
    }
    if (w.task === 'barrow') {        // 一輪車で ぐるっと(資材の山 → 右の手前 → 右の奥 → 建物の前)
      if (!w.loop) w.loop = [[s.pile.u + 0.6, s.pile.v - 0.8], [hw - 1.4, -hd + 1.3], [hw - 1.6, 0.0], [B.u1 + 0.2, B.v0 - 1.9], [B.u0 + 1.0, B.v0 - 1.9]];
      if (w.wait > 0) { w.wait -= dt; return [-0.45, -0.45, 0.25]; }
      var q = w.loop[w.stage % w.loop.length]; p = spot(w, q[0], q[1]);
      if (stepTo(w, p.x, p.y, dt, 0.85)) { w.stage++; if (w.stage % w.loop.length === 0 || w.stage % w.loop.length === 4) w.wait = 1.6; }
      return [-0.45, -0.45, 0.12];
    }
    // 見回り: 歩いて とまって 見わたす・ときどき 指さす
    if (w.wait > 0) {
      w.wait -= dt; w.yaw += Math.sin(w.t * 0.9) * dt * 0.6;
      return [-0.9, w.wait > 1 && w.wait < 2 ? -1.55 : 0, 0.02];
    }
    if (!w.tgt) w.tgt = spot(w, (Math.random() * 2 - 1) * (hw - 1.6), -hd + 1.2 + Math.random() * (B.v0 - 1.4 + hd - 1.2));
    if (stepTo(w, w.tgt.x, w.tgt.y, dt, 0.8)) { w.tgt = null; w.wait = 2.5 + Math.random() * 2; }
    return [-0.9, 0, 0];
  }

  // ================= 話しかける =================
  var CSS = [
    '#kojiBtn { position: absolute; left: 50%; transform: translateX(-50%); bottom: calc(max(18px, env(safe-area-inset-bottom)) + 168px); z-index: 5;',
    '  border-radius: 999px; padding: 12px 20px; min-height: 48px; font-size: 15px; font-weight: 700; color: #ffd21f; border-color: #ffd21f;',
    '  max-width: calc(100vw - 32px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; box-shadow: 0 4px 18px rgba(0,0,0,.35); }',
    '#kojiBox { position: absolute; left: max(12px, env(safe-area-inset-left)); right: max(12px, env(safe-area-inset-right)); bottom: max(14px, env(safe-area-inset-bottom));',
    '  max-width: 560px; margin: 0 auto; border-radius: 18px; padding: 20px 16px 12px; z-index: 6; cursor: pointer; background: rgba(11,16,36,.9); }',
    '#kojiBox .kn { position: absolute; top: -15px; left: 16px; background: #ffd21f; color: #1a1408; border-radius: 999px; padding: 4px 14px; font-size: 14px; font-weight: 700; box-shadow: 0 2px 8px rgba(0,0,0,.35); }',
    '#kojiBox .kt { font-size: 16.5px; line-height: 1.8; min-height: 3.6em; white-space: pre-line; color: var(--fg); }',
    '#kojiBox .kf { display: flex; justify-content: space-between; margin-top: 8px; }',
    '#kojiBox .kf button { border: 0; background: transparent; border-radius: 999px; padding: 8px 14px; min-height: 40px; font-size: 14px; color: var(--soft); }',
    '#kojiBox .kf .kx2 { color: #1a1408; background: #ffd21f; font-weight: 700; padding: 8px 18px; }',
    'body.koji-talk #pad, body.koji-talk #mini, body.koji-talk #kojiBtn, body.koji-talk #hint, body.koji-talk #hitoBtn { display: none !important; }',
    'body.photo #kojiBtn, body.photo #kojiBox { display: none !important; }'].join('\n');
  function el(tag, id, cls, text) { var e = document.createElement(tag); if (id) e.id = id; if (cls) e.className = cls; if (text) e.textContent = text; return e; }
  function buildUI() {
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    var btn = el('button', 'kojiBtn', 'glass'); btn.type = 'button'; btn.hidden = true;
    btn.addEventListener('click', function () { if (near) startTalk(near); });
    var box = el('div', 'kojiBox', 'glass'); box.hidden = true; box.setAttribute('role', 'dialog'); box.setAttribute('aria-live', 'polite');
    var kn = el('div', null, 'kn'), kt = el('div', null, 'kt'), kf = el('div', null, 'kf'), kx = el('button', null, 'kx', '✕ おわる'), nx = el('button', null, 'kx2', 'つぎへ ▶');
    kx.type = nx.type = 'button'; kf.appendChild(kx); kf.appendChild(nx); box.appendChild(kn); box.appendChild(kt); box.appendChild(kf);
    kx.addEventListener('click', function (e) { e.stopPropagation(); endTalk(); });
    nx.addEventListener('click', function (e) { e.stopPropagation(); nextLine(); });
    box.addEventListener('click', function () { nextLine(); });
    document.body.appendChild(btn); document.body.appendChild(box);
    var mb = document.getElementById('menuBtn'); if (mb) mb.addEventListener('click', function () { if (talk) endTalk(); });
    window.addEventListener('keydown', function (e) {
      if (talk && e.key === 'Escape') { endTalk(); e.preventDefault(); }
    });
    ui = { btn: btn, box: box, kn: kn, kt: kt, nx: nx };
  }
  var FUN = ['足もとに 気をつけてね。', 'ヘルメットの Rのマーク、気づいた? ちょっと自慢なんだ。', '安全第一で がんばってます!', 'できあがったら、いちばんに 見に来てね。', 'トンカチの リズム、なかなか いいでしょ?'];
  function linesFor(w) {
    var s = w.s, what = s.what, m = minsLeft(s);
    if (s.done || w.mode !== 'work') return ['工事は おわりました! ' + what + 'が できあがりましたよ。', 'いまは ひと休み中です。お茶が おいしい〜。'];
    var a = /工事$/.test(what) ? 'ただいま工事中です。' + what + 'をしています。' : 'ただいま工事中です。' + what + 'を作っています。';
    return [a, m === null ? 'もうしばらく お待ちください。' : (m <= 0 ? 'もうすぐ完成です! たのしみにしていてね。' : 'あと 約' + fmtMin(m) + 'で できあがる予定です。'), FUN[(w.k + Math.floor(now() / 60e3)) % FUN.length]];
  }
  function startTalk(w) {
    talk = { w: w, q: linesFor(w) }; w.bow = 1; w.near = true;
    document.body.classList.add('koji-talk'); ui.box.hidden = false; ui.btn.hidden = true;
    ui.kn.textContent = '🚧 作業員の ' + w.L.name;
    var pos = H.getPos(), dx = w.x - pos.x, dy = w.y - pos.y, wg = hAt(w.x, w.y) + w.lift + (w.sit > 0.5 ? 0.55 : 0.85);
    if (window.__obra && __obra.look) __obra.look(Math.atan2(-dx, dy), clamp(Math.atan2(wg - (pos.g + 1.6), Math.max(0.5, Math.hypot(dx, dy))), -0.6, 0.4));   // 顔が 下の吹き出しに かくれないよう 少し下を見る
    nextLine();
  }
  function nextLine() {
    if (!talk) return;
    var t = talk.q.shift(); if (t === undefined) { endTalk(); return; }
    ui.kt.textContent = t; ui.nx.textContent = talk.q.length ? 'つぎへ ▶' : 'おわる ▶';
  }
  function endTalk() { if (!talk) return; talk = null; if (ui) ui.box.hidden = true; document.body.classList.remove('koji-talk'); }

  // ================= 右下の小さい地図 =================
  function drawMini(ctx, toPx) {
    SITES.forEach(function (s) {
      var p = toPx(s.x, s.y), x = p[0], y = p[1];
      ctx.save(); ctx.lineWidth = 2; ctx.strokeStyle = '#ffffff';
      if (s.done) { ctx.beginPath(); ctx.arc(x, y, 6.5, 0, Math.PI * 2); ctx.fillStyle = '#2fa35a'; ctx.fill(); ctx.stroke(); ctx.beginPath(); ctx.moveTo(x - 3, y); ctx.lineTo(x - 0.5, y + 2.5); ctx.lineTo(x + 3.5, y - 2.5); ctx.stroke(); }
      else { ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 7, y + 5); ctx.lineTo(x - 7, y + 5); ctx.closePath(); ctx.fillStyle = '#ff7414'; ctx.fill(); ctx.stroke(); ctx.fillStyle = '#ffffff'; ctx.fillRect(x - 3.5, y - 0.5, 7, 2); }
      ctx.restore();
    });
  }

  // ================= 毎コマ =================
  function night(n) { NIGHT = n; U.uNight.value = n; SITES.forEach(function (s) { if (s.signMat) s.signMat.emissiveIntensity = 0.12 + 0.6 * n; }); }
  function tick(dt, tt) {
    dt = Math.min(dt || 0.016, 0.1);
    if (now() - lastLoad > 300e3) load();                       // 5分ごとに 読み直す
    if (!SITES.length) return;
    if (HIDE) { SITES.forEach(function (s) { s.mesh.visible = s.sign.visible = false; }); if (WMESH) WMESH.visible = false; return; }
    var f = tt % 1.1; U.uBlink.value = f < 0.38 ? 1.8 : 0.06;
    var cam = H.camera.position, pos = H.getPos(), cx = cam.x, cy = -cam.z, any = false;
    if ((frame++ & 7) === 0) {
      SITES.forEach(function (s) {
        var d = Math.hypot(s.x - cx, s.y - cy) - Math.max(s.w, s.d) / 2;
        s.vis = d < SHOW_R && Math.abs(cam.y - s.g0) < 90;
        s.mesh.visible = s.vis; s.sign.visible = s.vis && d < 120;
        if (s.vis && s.signKey !== signKey(s)) drawSign(s);
        if (s.done && now() - s.tEnd > DAY) s.gone = true;
      });
      if (SITES.some(function (s) { return s.gone; }) && lastJ) { SIG = ''; apply(lastJ); return; }
      // 現場に入ったら ひとこと
      var inS = null;
      if (pos.view === 'walk') SITES.forEach(function (s) { if (Math.hypot(pos.x - s.x, pos.y - s.y) < Math.max(s.w, s.d) / 2 + 3) inS = s; });
      if (inS !== inSite) { inSite = inS; if (inS && H.hint) H.hint((inS.done ? '🎉 ' : '🚧 ') + inS.what + ' ・ ' + statusText(inS)); }
    }
    SITES.forEach(function (s) { if (s.vis) any = true; });
    if (WMESH) WMESH.visible = any;
    var best = null, bd = 1e9;
    for (var i = 0; i < WK.length; i++) {
      var w = WK[i];
      if (!w.s.vis) { UA.value[w.k].y = -3000; continue; }
      updWorker(w, dt, tt, pos);
      var d = Math.hypot(pos.x - w.x, pos.y - w.y);
      if (pos.view === 'walk' && d < TALK_R && d < bd && Math.abs(pos.g - (hAt(w.x, w.y) + w.lift)) < 3) { best = w; bd = d; }
    }
    near = best;
    if (ui) {
      var hb = document.getElementById('hitoBtn'), mn = document.getElementById('menu'), km = document.getElementById('kimari'), it = document.getElementById('intro');
      var show = !!near && !talk && pos.view === 'walk' && !document.body.classList.contains('photo') && !(hb && !hb.hidden) && !(mn && !mn.hidden) && !(km && !km.hidden) && !(it && !it.hidden);
      if (show) { var tx = '💬 ' + near.L.name + '(作業員)に話しかける'; if (ui.btn.textContent !== tx) ui.btn.textContent = tx; }
      if (ui.btn.hidden === show) ui.btn.hidden = !show;
      if (talk && (pos.view !== 'walk' || Math.hypot(pos.x - talk.w.x, pos.y - talk.w.y) > TALK_R + 4)) endTalk();
    }
  }

  // ================= 島に差しこむ =================
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: '工事中の場所',
    build: function (host) { H = host; T = host.THREE; buildUI(); load(); },
    night: night,
    tick: tick,
    mini: drawMini,
    noTree: noTree,
    info: function () { return { sites: SITES.length, workers: WK.length, tri: stat.tri, wtri: stat.wtri || 0, ms: stat.ms }; }
  });
  // 確かめ用(自動チェックが使う)
  window.OBRA_koji = {
    reload: function () { load(); },
    set: function (j) { lastJ = j; apply(j); },
    shift: function (ms) { SHIFT = ms; },
    info: function () {
      return { tri: stat.tri, wtri: stat.wtri || 0, ms: stat.ms,
        sites: SITES.map(function (s) { return { id: s.id, done: s.done, vis: s.vis, x: s.x, y: s.y, rest: [Math.round(s.R.cx * 10) / 10, Math.round(s.R.cy * 10) / 10], status: statusText(s), what: s.what }; }),
        workers: WK.map(function (w) { return { site: w.s.id, name: w.L.name, role: w.role, mode: w.mode, x: Math.round(w.x * 100) / 100, y: Math.round(w.y * 100) / 100, lift: Math.round(w.lift * 100) / 100, sit: Math.round(w.sit * 100) / 100, near: w.near }; }) };
    },
    near: function () { return near ? near.L.name : null; },
    talking: function () { return talk ? { name: talk.w.L.name, text: ui.kt.textContent } : null; },
    goTo: function (site, i, dist) {        // その作業員の前 dist m に立つ
      var w = null; WK.forEach(function (q) { if (q.s.id === site && q.i === i) w = q; }); if (!w) return false;
      var a = w.yaw, fx = Math.sin(a), fy = -Math.cos(a), x = w.x + fx * (dist || 2.5), y = w.y + fy * (dist || 2.5);
      __obra.at(x, y, Math.atan2(-(w.x - x), w.y - y), -0.1); return true;
    },
    stat: function () { return stat; },
    hide: function (b) { HIDE = !!b; },
    early: function () { return { first: EARLY.first, skipped: EARLY.skipped, sites: EARLY.list ? EARLY.list.length : 0, rest: EARLY.rest }; },   // 木を置く前に データが届いたか・よけた木の数      // 確かめ用: 重さを 同じ場所で 出し入れして比べる
    dev: function () { return { W: WMESH, UA: UA.value, UB: UB.value, UC: UC.value, S: SITES, K: WK }; }
  };
})();
