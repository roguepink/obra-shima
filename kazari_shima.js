/* オブラ・エテルナ 島じゅうのクリスマス(2026-11-30 ノブさん)
   「クリスマスのイベントを色々開催したいので、ほかの部分にもクリスマスの飾り付けを部品としてたくさん作っておいて。
     メインのストリートで クリスマスイベントをやっているような形。道の両側に町のシンボルツリーを街路樹のように。
     飾り付けは そこまでがっちりやらなくていい。部分部分で イベントをやっているようなイメージで ちりばめて。
     島全体を上空から見た時に すごく美しい光景に。星空が下にもあるような感じ。一部分は 天の川のような イルミネーションのライン」
   ・飾りの部品箱: 設計図 sekkeizu/machi/kazari/shima_xmas.json に「種類」と「位置」を書くだけで並ぶ。
       ツリー・小屋(クリスマスマーケット)・アーチ・トンネル・カーテン・ひも・放射のひも・ひもの道・つり飾り(星・雪の結晶)
       リース・建物の飾り・メリーゴーラウンド・トナカイ(そり)・雪だるま・プレゼント・ランタン・浮かぶランタン・行灯
       じゅうたん(地面の光)・光の彫刻(くじら・イルカ・星・サーフボード)・たき火・光の文字・並べる(くり返し)・天の川
   ・こよみ(OBRA_KOYOMI): sekkeizu/machi/kazari/kazari.json の季節(xmas・nenmatsu・oshougatsu)ごとに 設計図を えらぶ。島じゅうで共通の決まり。
       2026-12-26 ノブさん「年末モードから 徐々に。門松など 本当のお正月のものは、31日の夜から1日の朝に変わる時に 一気に」
       → 日付は 日本時間。飾りや場所に "から": "12-28"・"まで": "12-30" と書くと その日だけ 出る。
       → 島に居るまま 日づけが変わると、その場で 片づけて 作りかえる(OBRA_KOYOMI.on で 木・タワー・町の電球なども いっしょに)。
       確かめ用: ?hi=2026-12-31T23:59:30(hi_tameshi.js)
       町の電球(machi.js)・タワー(xmas.js)・円形劇場(meisho.js)・もみの木の飾り(tree.js)も これを見る。
       確かめ用: アドレスに ?kazari=なし / ?kazari=xmas
   ・電球は全部「点」で描く(xmas.js と同じしくみ。何万個でも軽い)。昼は形が見え、夜に光る。
     夜になると 場所ごとに まん中から点灯(点灯式)。
   座標: データは x=東・y=北。three.js では (x, 高さ, -y)。向き(度)は 北=0・東=90(時計回り)。
   古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。 */
(function () {
  'use strict';
  var TAU = Math.PI * 2, D2R = Math.PI / 180;
  function getJ(u) { return fetch(u).then(function (r) { if (!r.ok) throw new Error(u); return r.json(); }); }
  function g(o, k, d) { return o && o[k] !== undefined && o[k] !== null ? o[k] : d; }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function mulberry(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

  // ================= こよみ(季節の飾りを いつ付けるか。島じゅうで共通) =================
  var KZ = null, kzDone = false, kzWait = [], kzOn = [], kzSig = null, kzT = 0;
  function jmd() { var d = new Date(Date.now() + 9 * 3600e3); return (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); }      // 日本の 月日(1231 など)
  function mdn(s) { var a = String(s).split('-'); return +a[0] * 100 + +a[1]; }
  function inDays(from, to, md) { md = md || jmd(); var f = from ? mdn(from) : 101, t = to ? mdn(to) : 1231; if (from && !to && f > 1100) t = 630; return f <= t ? (md >= f && md <= t) : (md >= f || md <= t); }   // 年をまたいでも よい
  var KZ_DEF = { 'いまの飾り': '自動', 'こよみ': [{ '部品': 'xmas', 'から': '11-15', 'まで': '12-25' }, { '部品': 'nenmatsu', 'から': '12-26', 'まで': '12-31' }, { '部品': 'oshougatsu', 'から': '01-01', 'まで': '01-10' }] };   // こよみが読めないとき
  function pick(k) {
    k = k || KZ || KZ_DEF;
    var now = k['いまの飾り'] || '自動';
    if (now !== '自動') return now;
    var list = k['こよみ'] || [];
    for (var i = 0; i < list.length; i++) if (inDays(list[i]['から'], list[i]['まで'])) return list[i]['部品'];
    return 'なし';
  }
  function want() { try { var m = /[?&]kazari=([^&]+)/.exec(location.search); if (m) return decodeURIComponent(m[1]); } catch (e) {} return 'auto'; }
  function current() { var w = want(); return w === 'auto' ? pick() : w; }
  var K = window.OBRA_KOYOMI = {
    pick: pick, want: want, now: current,
    is: function (name) { return current() === name; },
    fuyu: function () { var n = current(); return n === 'xmas' || n === 'nenmatsu' || n === 'oshougatsu'; },      // 冬の灯りの季節(電球を ともす)
    md: jmd, inDays: inDays,
    on: function (cb) { kzOn.push(cb); },          // 季節が変わった時に 呼ぶ(cb(新しい季節, 前の季節))
    check: function (dt) {                         // 1秒ごとに 日づけを見る。変わったら その場で 飾りを 入れかえる
      kzT += dt; if (kzT < 1 || !kzDone) return; kzT = 0;
      var n = current(), sig = n + '|' + jmd(); if (kzSig === null) { kzSig = sig; return; } if (sig === kzSig) return;
      var was = kzSig.split('|')[0]; kzSig = sig;
      if (n !== was) { console.log('こよみ: ' + was + ' → ' + n); kzOn.forEach(function (cb, i) { setTimeout(function () { try { cb(n, was); } catch (e) { console.error('こよみの切りかえ', e); } }, i * 60); }); }
      rebuild(n, n !== was);
    },
    when: function (cb) { if (kzDone) cb(current()); else kzWait.push(cb); },
    zones: [],          // 前からある町の電球を出さない所(光の大通りなど)。shima_xmas.json の「前からある電球を消す所」
    quiet: function (x, y) { var Z = K.zones; for (var i = 0; i < Z.length; i++) { var q = Z[i]; if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) return true; } return false; }
  };
  function kzFinish() { kzDone = true; var w = kzWait; kzWait = []; w.forEach(function (cb) { try { cb(current()); } catch (e) { console.error('こよみ', e); } }); }
  if (window.fetch) getJ('kazari/kazari.json').then(function (j) { KZ = j; }).catch(function () {}).then(kzFinish); else kzFinish();

  // ================= 島に差しこむ =================
  var H = null, THREE = null, CFG = null, built = false, NIGHT = 0, ROOT = null, TRI = 0, NB = 0;
  var OBS = [], OBH = {}, EVS = [], TICKS = [], PTS = [], GLOWM = [], U = null, MILK = [], rr = mulberry(1224);
  var S = { ok: false, kazari: 'なし', events: [] }, CFGS = {};
  // 季節ごとの設計図(kazari.json の「島じゅうの設計図」)。「いっしょに読む」= ほかの季節と 共通の設計図(冬の灯り)
  function loadCfg(name) {
    if (CFGS[name]) return CFGS[name];
    var f = ((KZ && KZ['島じゅうの設計図']) || { xmas: 'shima_xmas.json' })[name]; if (!f) return Promise.resolve(null);
    return CFGS[name] = getJ('kazari/' + f).then(function (j) {
      return Promise.all((j['いっしょに読む'] || []).map(function (u) { return getJ('kazari/' + u); })).then(function (L2) {
        L2.forEach(function (q) { j['イベント'] = (j['イベント'] || []).concat(q['イベント'] || []); if (!j['天の川'] && q['天の川']) j['天の川'] = q['天の川']; });
        return j;
      });
    }).catch(function (e) { console.error('島じゅうの飾りの設計図', name, e); CFGS[name] = null; return null; });
  }
  if (window.fetch) K.when(function (name) {
    loadCfg(name).then(function (j) { CFG = j; K.zones = (j && j['前からある電球を消す所']) || []; tryBuild(); });
    if (name === 'nenmatsu') loadCfg('oshougatsu');      // 0時に すぐ 変われるように 先に 読んでおく
  });
  function tryBuild() {
    if (!H || !CFG || built) return;
    built = true; var name = current(), t0 = performance.now();
    S.kazari = name;
    try { buildAll(); S.ok = true; } catch (e) { console.error('島じゅうの飾り', e); }
    S.ms = Math.round(performance.now() - t0);
    night(NIGHT);
    console.log('島じゅうの飾り', JSON.stringify({ 季節: name, 電球: NB, 三角形: Math.round(TRI), 場所: EVS.length, ms: S.ms }));
  }
  function clearAll() {      // 今の飾りを 全部 片づける
    if (ROOT) { H.scene.remove(ROOT); ROOT.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.dispose) { if (o.material.userData.canvasMap && o.material.map) o.material.map.dispose(); o.material.dispose(); } }); }
    ROOT = null; GEO = {}; OBS = []; OBH = {}; EVS = []; TICKS = []; PTS = []; GLOWM = []; MILK = []; U = null; TRI = 0; NB = 0; rr = mulberry(1224); built = false; S.ok = false; S.kazari = 'なし'; inside = '';
  }
  function rebuild(name, kawatta) {      // 日づけが 変わった
    if (!H) return;
    loadCfg(name).then(function (j) {
      clearAll(); CFG = j; K.zones = (j && j['前からある電球を消す所']) || K.zones; tryBuild();
      if (kawatta && j && j['切りかわりの言葉'] && H.hint) setTimeout(function () { H.hint(j['切りかわりの言葉']); }, 1200);
    });
  }

  // ---------- 色 ----------
  function col(h) { var c = new THREE.Color(h); return [c.r, c.g, c.b]; }
  function cols(a) { if (!a) return null; if (typeof a === 'string') a = [a]; return a.map(col); }
  function mulc(c, k) { return [c[0] * k, c[1] * k, c[2] * k]; }

  // ---------- 向きと位置 ----------
  // 向き a(ラジアン。北=0・東=+): 前 = (sin a, cos a)、右 = (cos a, -sin a)
  function L(x, y, a, u, v) { var c = Math.cos(a), s = Math.sin(a); return [x + u * c + v * s, y - u * s + v * c]; }
  function ang(it) { return g(it, '向き', 0) * D2R; }
  function hz(x, y) { return H.hTerrain(x, y); }
  function gz(it) { var p = it['位置']; return it['地面'] !== undefined ? it['地面'] : hz(p[0], p[1]) + g(it, '足す高さ', 0); }

  // ================= 電球(点)をためる =================
  // 1個 = 位置・色・[大きさ m, ばらつき, 種類, 線の上の位置]・[となりまでの間かく, 点灯の遅れ 秒]
  // 種類: 0 = ゆらぐ / 1 = 線にそって光が走る / 2 = しずく / 3 = 星(ずっと明るい) / 4 = 飾り玉(息をする) / 5 = 天の川(ゆっくり流れる)
  //       6 = 火・ランタン(ゆらめく) / 7 = 火の粉(のぼる。線の上の位置 = のぼる高さ) / 8 = きらめき(ゆっくり・ランダム・波のように。ときどき十字に光る。2026-12-18 浜の星あかり道)
  function BL() { this.p = []; this.c = []; this.i = []; this.e = []; }
  var cur = null, EVC = [0, 0], EVD = 0;
  function bulb(x, y, z, c, sz, kind, s, sp, dl) {
    var d = dl !== undefined ? dl : EVD + Math.min(6, Math.hypot(x - EVC[0], y - EVC[1]) / 28) + rr() * 0.25;
    cur.p.push(x, z, -y); cur.c.push(c[0], c[1], c[2]); cur.i.push(sz, rr(), kind || 0, s || 0); cur.e.push(sp || 0.5, d);
  }
  // 線(点の列 [x,y,z])に だいたい sp m おきに電球を置く。cf(きょり, 番号) で色を変えられる
  function strand(pts, sp, c, sz, kind, cf, s0) {
    var acc = 0, next = 0, n = 0;
    for (var i = 1; i < pts.length; i++) {
      var a = pts[i - 1], b = pts[i], Ls = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
      while (next <= acc + Ls) { var t = Ls > 0 ? (next - acc) / Ls : 0; bulb(lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t), cf ? cf(next, n) : c, sz, kind, (s0 || 0) + next, sp); next += sp; n++; }
      acc += Ls;
    }
    return acc;
  }
  function catPts(a, b, sag, n) {   // たれ下がる線(a, b = [x,y,z])
    var pts = []; n = n || Math.max(4, Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / 1.5));
    for (var i = 0; i <= n; i++) { var t = i / n; pts.push([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t) - sag * 4 * t * (1 - t)]); }
    return pts;
  }
  function cycle(C) { return function (d, n) { return C[n % C.length]; }; }

  // ================= 形をためる(three.js の部品を まとめて 1つの形にする) =================
  var _v, _n, _m3, _q, _e, _s, _p, UPV;
  function Bd() { this.p = []; this.n = []; this.c = []; }
  Bd.prototype.add = function (geo, m, cl) {
    var pa = geo.attributes.position, na = geo.attributes.normal, idx = geo.index, n = idx ? idx.count : pa.count;
    _m3.getNormalMatrix(m);
    for (var k = 0; k < n; k++) {
      var i = idx ? idx.getX(k) : k;
      _v.fromBufferAttribute(pa, i).applyMatrix4(m); this.p.push(_v.x, _v.y, _v.z);
      _n.fromBufferAttribute(na, i).applyMatrix3(_m3).normalize(); this.n.push(_n.x, _n.y, _n.z);
      this.c.push(cl[0], cl[1], cl[2]);
    }
    TRI += n / 3;
  };
  Bd.prototype.geo = function () {
    var gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(this.p, 3));
    gg.setAttribute('normal', new THREE.Float32BufferAttribute(this.n, 3));
    gg.setAttribute('color', new THREE.Float32BufferAttribute(this.c, 3));
    gg.computeBoundingSphere(); return gg;
  };
  Bd.prototype.mesh = function (mat, parent) { if (!this.p.length) return null; var me = new THREE.Mesh(this.geo(), mat); me.receiveShadow = true; parent.add(me); return me; };
  // 細い線(昼に見える 光の彫刻の針金)
  function Ln() { this.p = []; this.c = []; }
  Ln.prototype.line = function (pts, cl) { for (var i = 1; i < pts.length; i++) { var a = pts[i - 1], b = pts[i]; this.p.push(a[0], a[2], -a[1], b[0], b[2], -b[1]); this.c.push(cl[0], cl[1], cl[2], cl[0], cl[1], cl[2]); } };

  var GEO = {};
  function geo(name) {
    if (GEO[name]) return GEO[name];
    var T = THREE, r;
    if (name === 'box') r = new T.BoxGeometry(1, 1, 1);
    else if (name === 'beam') r = new T.CylinderGeometry(0.5, 0.5, 1, 4, 1, true);
    else if (name === 'cyl') r = new T.CylinderGeometry(0.5, 0.5, 1, 8, 1, false);
    else if (name === 'cyl16') r = new T.CylinderGeometry(0.5, 0.5, 1, 16, 1, false);
    else if (name === 'cone') r = new T.ConeGeometry(0.5, 1, 9, 1, false);
    else if (name === 'cone16') r = new T.ConeGeometry(0.5, 1, 16, 1, true);
    else if (name === 'sph') r = new T.IcosahedronGeometry(0.5, 1);
    else if (name === 'orn') r = new T.IcosahedronGeometry(0.5, 0);
    else if (name === 'torus') r = new T.TorusGeometry(0.5, 0.15, 5, 12);
    else if (name === 'star') {
      var sh = new T.Shape(); for (var k = 0; k < 10; k++) { var a = Math.PI / 2 + k * Math.PI / 5, rr2 = k % 2 ? 0.21 : 0.5; if (k) sh.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2); else sh.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2); }
      sh.closePath(); r = new T.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: false }); r.translate(0, 0, -0.06);
    } else if (name === 'gable') {     // 三角の板(切妻の妻)。YZ の面・下の辺 z=-0.5〜0.5・てっぺん y=1
      r = new T.BufferGeometry();
      r.setAttribute('position', new T.Float32BufferAttribute([0, 0, -0.5, 0, 0, 0.5, 0, 1, 0, 0, 0, 0.5, 0, 0, -0.5, 0, 1, 0], 3));
      r.setAttribute('normal', new T.Float32BufferAttribute([1, 0, 0, 1, 0, 0, 1, 0, 0, -1, 0, 0, -1, 0, 0, -1, 0, 0], 3));
    } else if (name === 'disc') r = new T.CircleGeometry(0.5, 24);
    GEO[name] = r; return r;
  }
  // 行列: データの位置 (x, y, 高さ z)・向き a・大きさ。rx = 前後に かたむける
  function M(x, y, z, a, sx, sy, sz, rx, rz) {
    _e.set(rx || 0, -(a || 0), rz || 0, 'YXZ'); _q.setFromEuler(_e);
    return new THREE.Matrix4().compose(new THREE.Vector3(x, z, -y), _q.clone(), new THREE.Vector3(sx, sy === undefined ? sx : sy, sz === undefined ? sx : sz));
  }
  // 部品の中の位置(three.js の向き: 右 = +x・上 = +y・前 = -z)
  function ML(lx, ly, lz, sx, sy, sz, rx, ry, rz) {
    _e.set(rx || 0, ry || 0, rz || 0, 'YXZ'); _q.setFromEuler(_e);
    return new THREE.Matrix4().compose(new THREE.Vector3(lx, ly, lz), _q.clone(), new THREE.Vector3(sx, sy, sz));
  }
  function wP(Mo, lx, ly, lz) { _v.set(lx, ly, lz).applyMatrix4(Mo); return [_v.x, -_v.z, _v.y]; }   // 部品の中の位置 → データの位置
  function beam(bd, a, b, t, cl) {    // a, b = [x,y,z] のあいだの 細い棒
    var A = new THREE.Vector3(a[0], a[2], -a[1]), B = new THREE.Vector3(b[0], b[2], -b[1]), Lb = A.distanceTo(B); if (Lb < 1e-4) return;
    var q = new THREE.Quaternion().setFromUnitVectors(UPV, B.clone().sub(A).normalize());
    bd.add(geo('beam'), new THREE.Matrix4().compose(A.add(B).multiplyScalar(0.5), q, new THREE.Vector3(t, Lb, t)), cl);
  }

  // ================= 通れない所(歩く判定) =================
  function block(o) {   // o = {x, y, r} の円 か {x, y, a, hw, hd} の四角。z = 地面の高さ
    OBS.push(o); var R = o.r || Math.hypot(o.hw, o.hd);
    for (var gx = Math.floor((o.x - R) / 16); gx <= Math.floor((o.x + R) / 16); gx++) for (var gy = Math.floor((o.y - R) / 16); gy <= Math.floor((o.y + R) / 16); gy++) { var k = gx + ',' + gy; (OBH[k] = OBH[k] || []).push(o); }
  }
  function walk(x, y, gg) {
    var Lw = OBH[Math.floor(x / 16) + ',' + Math.floor(y / 16)]; if (!Lw) return null;
    for (var i = 0; i < Lw.length; i++) {
      var o = Lw[i]; if (gg !== undefined && o.z !== undefined && gg > o.z + 3) continue;
      if (o.r) { if ((x - o.x) * (x - o.x) + (y - o.y) * (y - o.y) < o.r * o.r) return false; }
      else { var dx = x - o.x, dy = y - o.y, c = Math.cos(o.a), s = Math.sin(o.a), u = dx * c - dy * s, v = dx * s + dy * c; if (Math.abs(u) < o.hw && Math.abs(v) < o.hd) return false; }
    }
    return null;
  }

  // ================= 部品 =================
  var C0 = {};    // よく使う色
  function initColors() {
    C0 = { wood: col('#7a4e32'), wood2: col('#b98a5a'), dark: col('#2a2522'), gold: col('#e8c060'), white: col('#f4f2ec'), snow: col('#f7f9fc'), green: col('#1d5a34'),
      warm: col('#ffd38a'), red: col('#c8282e'), iron: col('#3a3633'), frame: col('#efe6cf') };
  }

  // ---------- ツリー(電球を巻いた もみの木。街路樹にも、広場の大きなツリーにも) ----------
  function bTree(it, B) {
    var x = it['位置'][0], y = it['位置'][1], z = gz(it), Ht = g(it, '高さ', 10), R = g(it, '半径', Ht * 0.33), sc = Ht / 10;
    var GR = cols(g(it, '緑', ['#0e3a20', '#134a28', '#1a5a31'])), BC = cols(g(it, '電球の色', ['#ffd27a'])), OC = cols(g(it, '飾り玉の色', ['#d42a2a', '#e8b84a', '#f2efe6']));
    B.s.add(geo('cyl'), M(x, y, z + 0.6 * sc, 0, R * 0.16, 1.2 * sc, R * 0.16), C0.wood);
    for (var k = 0; k < 4; k++) { var t0 = 0.06 + k * 0.185, hh = Ht * 0.38, rk = R * (1 - k * 0.21); B.s.add(geo('cone'), M(x, y, z + Ht * t0 + hh / 2, k * 0.7, rk * 2, hh, rk * 2), GR[k % GR.length]); }
    function env(t) { return R * (1 - t) * 0.97 + 0.1; }
    var nS = g(it, '帯の数', 2), turns = g(it, 'まき数', 5.5), bs = g(it, '電球の大きさ', 0.14) * Math.sqrt(sc), sp = 0.34 * Math.max(0.9, Math.sqrt(sc));
    for (var s = 0; s < nS; s++) {
      var pts = []; for (var t = 0; t <= 1.0001; t += 0.004) { var a = s / nS * TAU + t * TAU * turns, r = env(t); pts.push([x + Math.cos(a) * r, y + Math.sin(a) * r, z + Ht * (0.07 + t * 0.9)]); }
      var off = s; strand(pts, sp, null, bs, s % 2 ? 1 : 0, function (d, n) { return BC[(n + off) % BC.length]; });
    }
    var nO = Math.round(g(it, '飾り玉の数', 10 * sc * sc));
    for (k = 0; k < nO; k++) {
      var t2 = Math.pow(rr(), 0.8) * 0.85, a2 = rr() * TAU, r2 = env(t2) - 0.05, ox = x + Math.cos(a2) * r2, oy = y + Math.sin(a2) * r2, oz = z + Ht * (0.08 + t2 * 0.9), oc = OC[k % OC.length], os = 0.36 * Math.sqrt(sc);
      B.s.add(geo('orn'), M(ox, oy, oz, 0, os), oc); bulb(ox, oy, oz, mulc(oc, 1.3), 0.3 * Math.sqrt(sc), 4);
    }
    // てっぺんの星
    var ts = g(it, '星の大きさ', 1.1 * sc), sz = z + Ht + ts * 0.42;
    B.s.add(geo('star'), M(x, y, sz, 0, ts * 2), C0.gold); B.s.add(geo('star'), M(x, y, sz, Math.PI / 2, ts * 2), C0.gold);
    starOutline(x, y, sz, ts, 0, [1, 0.92, 0.6], 3, 0.16 * Math.sqrt(sc)); starOutline(x, y, sz, ts, Math.PI / 2, [1, 0.92, 0.6], 3, 0.16 * Math.sqrt(sc));
    if (g(it, '通れない', true)) block({ x: x, y: y, r: Math.max(1.0, R * 0.78), z: z });
  }
  function starOutline(x, y, z, Rs, a, c, kind, bs) {    // 立てた星の形の電球(a = 面の向き)
    var pts = []; for (var k = 0; k <= 10; k++) { var t = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? Rs * 0.42 : Rs, q = L(x, y, a, Math.cos(t) * r, 0); pts.push([q[0], q[1], z + Math.sin(t) * r]); }
    strand(pts, Math.max(0.15, Rs * 0.18), c, bs || 0.16, kind || 3);
  }

  // ---------- 小屋(クリスマスマーケットのヒュッテ) ----------
  function bHut(it, B) {
    var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), Mo = M(x, y, z, a, 1), W2 = g(it, '幅', 3.6), D = 2.6;
    var SIGN = cols(g(it, '看板の色', ['#b8312f', '#2f6a3a', '#2c4f86', '#8a3a6a']))[(it._n || 0) % 4], GO = cols(['#d23a3a', '#e8b84a', '#3f8a4a', '#f2efe6', '#3a6ab0']);
    function P(gm, lx, ly, lz, sx, sy, sz, cl, rx) { (gm || B.s).add(geo('box'), Mo.clone().multiply(ML(lx, ly, lz, sx, sy, sz, rx || 0, 0, 0)), cl); }
    P(null, 0, 0.08, 0, W2 + 0.2, 0.16, D + 0.2, C0.dark);
    P(null, -W2 / 2 + 0.05, 1.2, 0.05, 0.1, 2.25, D - 0.1, C0.wood); P(null, W2 / 2 - 0.05, 1.2, 0.05, 0.1, 2.25, D - 0.1, C0.wood);
    P(null, 0, 1.2, D / 2 - 0.05, W2, 2.25, 0.1, C0.wood);
    P(B.g, 0, 1.45, D / 2 - 0.12, W2 - 0.3, 1.5, 0.03, col('#ffcf8a'));                // 中のあかり(夜に光る)
    P(null, 0, 0.58, -D / 2 + 0.18, W2 - 0.1, 1.0, 0.32, C0.wood2);                      // カウンター
    P(null, 0, 1.12, -D / 2 + 0.12, W2 + 0.05, 0.07, 0.5, col('#d8b07a'));
    for (var k = -1; k <= 1; k++) P(null, k * W2 * 0.27, 1.28, -D / 2 + 0.16, 0.42, 0.26, 0.3, GO[(k + 1 + (it._n || 0)) % GO.length]);
    P(null, 0, 2.45, -D / 2 - 0.02, W2 * 0.78, 0.46, 0.06, SIGN);                        // 看板
    // 屋根(切妻・雪がのる)
    var th = 32 * D2R, hl = (D / 2 + 0.45) / Math.cos(th), ry = 2.3 + Math.tan(th) * (D / 2 + 0.45), sn = Math.sin(th), cs = Math.cos(th);
    [-1, 1].forEach(function (sd) {
      P(null, 0, ry - sn * hl / 2, sd * cs * hl / 2, W2 + 0.7, 0.12, hl, col('#5d3324'), sd * th);
      P(null, 0, ry - sn * hl / 2 + 0.09, sd * cs * hl / 2, W2 + 0.55, 0.06, hl * 0.92, C0.snow, sd * th);
    });
    [-1, 1].forEach(function (sd) { B.s.add(geo('gable'), Mo.clone().multiply(ML(sd * (W2 / 2 - 0.02), 2.3, 0, 1, ry - 2.3, D, 0, 0, 0)), C0.wood2); });
    // 電球: 軒(のき)と 屋根のふち・看板のまわり
    var ez = ry - sn * hl, ex = W2 / 2 + 0.35, WM = [1, 0.85, 0.55];
    [-1, 1].forEach(function (sd) { strand([wP(Mo, -ex, ez - 0.05, sd * cs * hl), wP(Mo, ex, ez - 0.05, sd * cs * hl)], 0.3, WM, 0.11, 0); });
    [-1, 1].forEach(function (sx) { strand([wP(Mo, sx * ex, ez, -cs * hl), wP(Mo, sx * ex, ry + 0.08, 0), wP(Mo, sx * ex, ez, cs * hl)], 0.28, WM, 0.11, 0); });
    var GR3 = [col('#ff3040'), col('#ffd060'), col('#40ff70')], sw = W2 * 0.39;
    strand(catPts(wP(Mo, -sw, 2.72, -D / 2 - 0.08), wP(Mo, sw, 2.72, -D / 2 - 0.08), -0.0, 6), 0.22, null, 0.1, 1, cycle(GR3));
    strand(catPts(wP(Mo, -W2 / 2, 2.25, -D / 2 - 0.05), wP(Mo, W2 / 2, 2.25, -D / 2 - 0.05), 0.35, 8), 0.25, null, 0.1, 1, cycle(GR3));
    block({ x: x, y: y, a: a, hw: W2 / 2 + 0.3, hd: D / 2 + 0.25, z: z });
  }

  // ---------- アーチ(光の門。通りの上に かかる) ----------
  function bArch(it, B) {
    var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), Wd = g(it, '幅', 20), Hh = g(it, '高さ', 8), Hl = g(it, '足の高さ', Hh * 0.35);
    var BC = cols(g(it, '電球の色', ['#ffe2a8'])), BC2 = cols(g(it, '内の色', ['#ffb648'])), FR = col(g(it, '枠の色', '#efe6cf'));
    function at(t, off, dh) { var th = t * Math.PI, u = (Wd / 2 - (off || 0)) * Math.cos(th), hh = Hl + (Hh - Hl - (off || 0)) * Math.sin(th); var q = L(x, y, a, u, 0); return [q[0], q[1], z + hh + (dh || 0)]; }
    var N = 18, prev = null, arc = [], arc2 = [];
    for (var k = 0; k <= N; k++) { var p = at(k / N); if (prev) beam(B.s, prev, p, 0.16, FR); prev = p; }
    [-1, 1].forEach(function (sd) { var q = L(x, y, a, sd * Wd / 2, 0); beam(B.s, [q[0], q[1], z], [q[0], q[1], z + Hl], 0.22, FR); block({ x: q[0], y: q[1], r: 0.45, z: z }); });
    for (k = 0; k <= 60; k++) { arc.push(at(k / 60)); arc2.push(at(k / 60, 0.55)); }
    var legL = [], legR = [];
    [-1, 1].forEach(function (sd) { var q = L(x, y, a, sd * Wd / 2, 0), q2 = L(x, y, a, sd * (Wd / 2 - 0.55), 0); (sd < 0 ? legR : legL).push([[q[0], q[1], z + 0.3], [q[0], q[1], z + Hl]], [[q2[0], q2[1], z + 0.6], [q2[0], q2[1], z + Hl]]); });
    [-0.13, 0.13].forEach(function (dv) {
      var sh = arc.map(function (p) { var o = L(0, 0, a, 0, dv); return [p[0] + o[0], p[1] + o[1], p[2]]; });
      strand(sh, 0.3, null, 0.15, 1, cycle(BC));
    });
    strand(arc2, 0.34, null, 0.13, 0, cycle(BC2));
    legL.concat(legR).forEach(function (l2) { strand(l2, 0.3, null, 0.14, 1, cycle(BC)); });
    if (g(it, 'しずく', false)) {      // アーチの下に たれる光(しずく)
      var DC = col(g(it, 'しずくの色', '#dcefff'));
      for (k = 2; k <= 58; k += 2) { var p0 = arc2[k], len = 0.6 + rr() * 1.4 * Math.sin(k / 60 * Math.PI), nb = Math.max(3, Math.round(len / 0.22)), ph = rr(); for (var b = 0; b < nb; b++) { cur.p.push(p0[0], p0[2] - 0.2 - b / (nb - 1) * len, -p0[1]); cur.c.push(DC[0], DC[1], DC[2]); cur.i.push(0.11, ph, 2, b / (nb - 1)); cur.e.push(0.22, EVD + Math.min(6, Math.hypot(p0[0] - EVC[0], p0[1] - EVC[1]) / 28)); } }
    }
    if (g(it, '星', false)) { var tp = at(0.5); var ss = g(it, '星の大きさ', 1.1); B.s.add(geo('star'), M(tp[0], tp[1], tp[2] + ss * 0.9, a, ss * 2), C0.gold); starOutline(tp[0], tp[1], tp[2] + ss * 0.9, ss, a, [1, 0.93, 0.62], 3, 0.15); }
    if (it['文字']) textBulbs(it['文字'], x, y, z + g(it, '文字の高さ', Hh * 0.62), g(it, '文字の向き', g(it, '向き', 0) + 180) * D2R, g(it, '文字の大きさ', 1.3), col(g(it, '文字の色', '#fff0c8')), Wd * 0.8, it['文字の細かさ']);
  }

  // ---------- 光の文字(キャンバスに書いた字を 電球にする) ----------
  function textBulbs(txt, x, y, zb, a, hgt, c, maxW, fine) {      // fine = 電球の細かさ(小さいほど 細かい。漢字は 3 くらい)
    var W0 = 1024, H0 = 128, cv = document.createElement('canvas'); cv.width = W0; cv.height = H0;
    var cx = cv.getContext('2d'); cx.fillStyle = '#fff'; cx.textBaseline = 'middle'; cx.textAlign = 'center';
    cx.font = /[^\x00-\xff]/.test(txt) ? '700 92px "Hiragino Mincho ProN", "Yu Mincho", "Noto Serif JP", "Noto Sans JP", serif' : 'bold 92px Georgia, "Times New Roman", serif';
    var tw = cx.measureText(txt).width, sc = hgt / 92;
    if (maxW && tw * sc > maxW) sc = maxW / tw;
    cx.fillText(txt, W0 / 2, H0 / 2);
    var im = cx.getImageData(0, 0, W0, H0).data, st = fine || 5;
    for (var py = 0; py < H0; py += st) for (var px = 0; px < W0; px += st) {
      if (im[(py * W0 + px) * 4 + 3] < 150) continue;
      var u = (px - W0 / 2) * sc, hh = (H0 / 2 - py) * sc, q = L(x, y, a, -u, 0);
      bulb(q[0], q[1], zb + hh, c, 0.08 + st * sc * 0.12, 0, 0, st * sc);
    }
  }
  function bText(it, B) {
    var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), hgt = g(it, '大きさ', 1.2), zb = g(it, '下', 2.5), Wd = g(it, '幅', 10);
    if (g(it, '柱', true)) {
      var pcol = it['柱の色'] ? col(it['柱の色']) : C0.iron;          // 柱の色(竹・流木など 浜らしい色にしたいとき)。なければ 黒い鉄
      [-1, 1].forEach(function (sd) { var q = L(x, y, a, sd * Wd / 2, 0); beam(B.s, [q[0], q[1], z], [q[0], q[1], z + zb + hgt * 1.3], 0.18, pcol); block({ x: q[0], y: q[1], r: 0.35, z: z }); });
      var q1 = L(x, y, a, -Wd / 2, 0), q2 = L(x, y, a, Wd / 2, 0); beam(B.s, [q1[0], q1[1], z + zb + hgt * 1.3], [q2[0], q2[1], z + zb + hgt * 1.3], 0.12, pcol);
    }
    textBulbs(it['文字'], x, y, z + zb + hgt * 0.5, a, hgt, col(g(it, '色', '#fff0c8')), Wd * 0.92, it['文字の細かさ']);
  }

  // ---------- 光のトンネル ----------
  function bTunnel(it, B) {
    var A = it['から'], Bp = it['まで'], dx = Bp[0] - A[0], dy = Bp[1] - A[1], Lt = Math.hypot(dx, dy), a = Math.atan2(dx, dy);
    var Wd = g(it, '幅', 7), Hh = g(it, '高さ', 4.5), Hw = g(it, 'かべの高さ', Hh * 0.45), sp = g(it, '間かく', 2.4), FR = col(g(it, '枠の色', '#e9e2d0'));
    var BC = cols(g(it, '電球の色', ['#ffd890', '#fff2d6'])), LC = cols(g(it, '線の色', ['#ffcf70']));
    var prof = [], NP = 22;          // 輪の形(u, h)
    prof.push([-Wd / 2, 0.15]); for (var k = 0; k <= NP; k++) { var th = Math.PI - k / NP * Math.PI; prof.push([Wd / 2 * Math.cos(th), Hw + (Hh - Hw) * Math.sin(th)]); } prof.push([Wd / 2, 0.15]);
    var plen = [0]; for (k = 1; k < prof.length; k++) plen.push(plen[k - 1] + Math.hypot(prof[k][0] - prof[k - 1][0], prof[k][1] - prof[k - 1][1]));
    function pAt(s) { var i = 0; while (i < prof.length - 2 && plen[i + 1] < s) i++; var t = (s - plen[i]) / (plen[i + 1] - plen[i] || 1); return [lerp(prof[i][0], prof[i + 1][0], t), lerp(prof[i][1], prof[i + 1][1], t)]; }
    var PL = plen[plen.length - 1], nF = Math.max(2, Math.round(Lt / sp)), lines = [];
    var nl = Math.round(PL / 0.6); for (k = 0; k <= nl; k++) lines.push([]);
    for (var f = 0; f <= nF; f++) {
      var v = f / nF * Lt, c0 = [A[0] + dx / Lt * v, A[1] + dy / Lt * v], z = hz(c0[0], c0[1]);
      var ring = prof.map(function (q) { var w = L(c0[0], c0[1], a, q[0], 0); return [w[0], w[1], z + q[1]]; });
      for (k = 1; k < ring.length; k++) beam(B.s, ring[k - 1], ring[k], 0.07, FR);
      strand(ring, 0.26, null, 0.12, 0, cycle(BC));
      for (k = 0; k <= nl; k++) { var q2 = pAt(k / nl * PL), w2 = L(c0[0], c0[1], a, q2[0] * 0.985, 0); lines[k].push([w2[0], w2[1], z + q2[1] * 0.985]); }
      [-1, 1].forEach(function (sd) { var w3 = L(c0[0], c0[1], a, sd * Wd / 2, 0); block({ x: w3[0], y: w3[1], r: 0.22, z: z }); });
    }
    lines.forEach(function (ln, k) { if (k % 2) strand(ln, 0.5, null, 0.11, 1, cycle(LC)); });
  }

  // ---------- 光のカーテン(上の線から たれる光) ----------
  function bCurtain(it, B) {
    var A = it['から'], Bp = it['まで'], top = g(it, '高さ', 6), drop = g(it, '長さ', 3), sp = g(it, '間かく', 0.5), DC = cols(g(it, '色', ['#e8f2ff']));
    var za = it['地面'] !== undefined ? it['地面'] : hz(A[0], A[1]), zb = it['地面'] !== undefined ? it['地面'] : hz(Bp[0], Bp[1]), Lc = Math.hypot(Bp[0] - A[0], Bp[1] - A[1]), n = Math.round(Lc / sp);
    for (var k = 0; k <= n; k++) {
      var t = k / n, x = lerp(A[0], Bp[0], t), y = lerp(A[1], Bp[1], t), zt = lerp(za, zb, t) + top - g(it, 'たるみ', 0.3) * 4 * t * (1 - t), len = drop * (0.75 + 0.25 * Math.sin(t * 17 + 1.3)), nb = Math.max(3, Math.round(len / 0.22)), ph = rr(), c = DC[k % DC.length];
      for (var b = 0; b < nb; b++) { cur.p.push(x, zt - b / (nb - 1) * len, -y); cur.c.push(c[0], c[1], c[2]); cur.i.push(0.11, ph, 2, b / (nb - 1)); cur.e.push(0.22, EVD + Math.min(6, Math.hypot(x - EVC[0], y - EVC[1]) / 28)); }
    }
  }

  // ---------- 電球のひも(2つの点のあいだに たらす) ----------
  function bString(it, B) {
    var A = it['から'], Bp = it['まで'], za = A[2] + (it['地面'] !== undefined ? it['地面'] : hz(A[0], A[1])), zb = Bp[2] + (it['地面'] !== undefined ? it['地面'] : hz(Bp[0], Bp[1]));
    strand(catPts([A[0], A[1], za], [Bp[0], Bp[1], zb], g(it, 'たるみ', 0.6)), g(it, '間かく', 0.45), null, g(it, '電球の大きさ', 0.13), g(it, '光り方', 0), cycle(cols(g(it, '色', ['#ffd890']))));
  }
  // ---------- 放射のひも(まん中の高い所から まわりへ 何本も) ----------
  function bRadial(it, B) {
    var c = it['中心'], z0 = it['地面'] !== undefined ? it['地面'] : hz(c[0], c[1]), top = [c[0], c[1], z0 + g(it, '上の高さ', 10)], R = g(it, '半径', 20), n = g(it, '本数', 12), lo = g(it, '下の高さ', 5), CC = cols(g(it, '色', ['#ff8fb0', '#8fd0ff', '#ffe27a', '#a8ffb8', '#d8a8ff']));
    for (var k = 0; k < n; k++) {
      var a = k / n * TAU + g(it, '回す', 0) * D2R, x = c[0] + Math.cos(a) * R, y = c[1] + Math.sin(a) * R, z = hz(x, y) + lo, kk = k;
      strand(catPts(top, [x, y, z], 0.8), 0.42, null, 0.13, 1, function (d, m) { return CC[(m + kk) % CC.length]; });
      if (g(it, '柱', true)) { beam(B.s, [x, y, z - lo], [x, y, z + 0.3], 0.14, C0.iron); bulb(x, y, z + 0.4, [1, 0.85, 0.55], 0.3, 4); block({ x: x, y: y, r: 0.3, z: z - lo }); }
    }
  }
  // ---------- ひもの道(道にそって 柱を立て、ジグザグに ひもを渡す) ----------
  function bStringPath(it, B) {
    var pts = it['線'], sp = g(it, '間かく', 9), side = g(it, '横', 2.5), hgt = g(it, '高さ', 3.6), sag = g(it, 'たるみ', 0.5), zig = g(it, 'ジグザグ', true), CC = cols(g(it, '色', ['#3a7aff', '#ffffff'])), posts = [], bs = g(it, '電球の大きさ', 0.13);
    var acc = 0, segL = [];
    for (var i = 1; i < pts.length; i++) { var l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segL.push(l); acc += l; }
    var n = Math.max(1, Math.round(acc / sp));
    for (var k = 0; k <= n; k++) {
      var s = k / n * acc, j = 0; while (j < segL.length - 1 && s > segL[j]) { s -= segL[j]; j++; }
      var a0 = pts[j], b0 = pts[j + 1], t = segL[j] ? s / segL[j] : 0, x = lerp(a0[0], b0[0], t), y = lerp(a0[1], b0[1], t), dx = b0[0] - a0[0], dy = b0[1] - a0[1], Ls = Math.hypot(dx, dy) || 1;
      var sd = zig ? (k % 2 ? 1 : -1) : 1, px = x + dy / Ls * side * sd, py = y - dx / Ls * side * sd, z = hz(px, py);
      // 2026-12-14 ノブさん「少しでも止まるような形にしちゃダメ」: 柱が 道(階段の道など)の上に立って 通せんぼしていた → 道のはし(歩けない所の手前)まで 外へ寄せる
      var openP = false;   // 広い所(道のはしが近くにない): 細い柱は 通せんぼにしない(よその道が 交わる所で 道のまん中に立つことがある)
      if (H.canWalk && g(it, '柱', true)) { var ux = dy / Ls * sd, uy = -dx / Ls * sd, dd = side, zc = z + 0.2;
        if (H.canWalk(px, py, zc) !== false) { while (dd < side + 5 && H.canWalk(x + ux * (dd + 0.7), y + uy * (dd + 0.7), zc) !== false) dd += 0.3; if (dd >= side + 5) { dd = side; openP = true; } }
        px = x + ux * dd; py = y + uy * dd; z = hz(px, py); }
      if (z < g(it, '最低の高さ', 1.5)) { posts.push(null); continue; }      // 海の上には 柱を立てない
      posts.push([px, py, z + hgt]);
      if (g(it, '柱', true)) { beam(B.s, [px, py, z], [px, py, z + hgt + 0.2], 0.1, C0.iron); if (!openP) block({ x: px, y: py, r: 0.25, z: z }); }
    }
    for (k = 1; k < posts.length; k++) { if (!posts[k - 1] || !posts[k]) continue; var kk = k; strand(catPts(posts[k - 1], posts[k], sag), 0.42, null, bs, kk % 3 ? 0 : 1, function (d, m) { return CC[(m + kk) % CC.length]; }); }
  }

  // ---------- 天井(アーチとアーチのあいだに 光のひもを何本も渡す。上を見ると 光の天井) ----------
  function bCanopy(it, B) {
    var A = it['から'], Bp = it['まで'], dx = Bp[0] - A[0], dy = Bp[1] - A[1], Lt = Math.hypot(dx, dy), a = Math.atan2(dx, dy), sp = g(it, '間かく', 22), Wd = g(it, '幅', 27), Hh = g(it, '高さ', 9.5), Hl = g(it, '足の高さ', 3.2);
    var lines = g(it, 'すじ', [-6, 0, 6]), sag = g(it, 'たるみ', 0.8), CC = cols(g(it, '色', ['#fff2d8'])), skip = it['よける'] || [];
    function hAt(u) { var c = clamp(u / (Wd / 2), -1, 1); return Hl + (Hh - Hl) * Math.sqrt(1 - c * c) - 0.25; }
    function inSkip(p) { for (var i = 0; i < skip.length; i++) { var q = skip[i]; if (p[0] > q[0] && p[0] < q[2] && p[1] > q[1] && p[1] < q[3]) return true; } return false; }
    var n = Math.max(1, Math.round(Lt / sp));
    for (var k = 1; k <= n; k++) {
      var p0 = [A[0] + dx * (k - 1) / n, A[1] + dy * (k - 1) / n], p1 = [A[0] + dx * k / n, A[1] + dy * k / n];
      if (inSkip(p0) || inSkip(p1)) continue;
      lines.forEach(function (u, j) {
        var q0 = L(p0[0], p0[1], a, u, 0), q1 = L(p1[0], p1[1], a, u, 0);
        strand(catPts([q0[0], q0[1], hz(q0[0], q0[1]) + hAt(u)], [q1[0], q1[1], hz(q1[0], q1[1]) + hAt(u)], sag), 0.42, null, 0.12, j % 2 ? 1 : 0, function (d, m) { return CC[(m + j) % CC.length]; });
      });
    }
  }

  // ---------- つり飾り(星・雪の結晶) ----------
  function bHang(it, B) {
    var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), hgt = g(it, '高さ', 5), R = g(it, '大きさ', 1.2), kind = g(it, '形', '星'), zc = z + hgt;
    if (g(it, '柱', false)) { beam(B.s, [x, y, z], [x, y, zc - R - 0.1], 0.12, C0.iron); block({ x: x, y: y, r: 0.3, z: z }); }
    if (kind === '雪') {
      var c = col(g(it, '色', '#dff0ff'));
      var P2 = function (t, r, dt) { var q = L(x, y, a, Math.cos(t + dt) * r, 0); return [q[0], q[1], zc + Math.sin(t + dt) * r]; };
      for (var k = 0; k < 6; k++) {
        var t = k / 6 * TAU;
        beam(B.s, P2(t, 0, 0), P2(t, R, 0), 0.05, C0.white); strand([P2(t, 0.05, 0), P2(t, R, 0)], 0.16, c, 0.12, 0);
        [0.45, 0.72].forEach(function (f) { [-1, 1].forEach(function (sd) { var base = P2(t, R * f, 0), tip = P2(t, Math.hypot(R * f + R * 0.18, R * 0.22), sd * Math.atan2(R * 0.22, R * f + R * 0.18)); beam(B.s, base, tip, 0.04, C0.white); strand([base, tip], 0.14, c, 0.1, 0); }); });
      }
      bulb(x, y, zc, [1, 1, 1], 0.35, 3);
    } else {
      B.s.add(geo('star'), M(x, y, zc, a, R * 2), C0.gold);
      starOutline(x, y, zc, R + 0.08, a, col(g(it, '色', '#fff0b0')), 3, 0.15);
      starOutline(x, y, zc, R * 0.55, a, col(g(it, '内の色', '#ffc860')), 0, 0.12);
    }
  }

  // ---------- リース ----------
  function wreath(B, x, y, z, a, r) {
    B.s.add(geo('torus'), M(x, y, z, a, r * 2, r * 2, r * 2), col('#24603a'));
    var q = L(x, y, a, 0, 0.12);
    B.s.add(geo('box'), M(q[0], q[1], z - r * 0.95, a, r * 0.55, r * 0.35, 0.08, 0, 0.6), C0.red); B.s.add(geo('box'), M(q[0], q[1], z - r * 0.95, a, r * 0.55, r * 0.35, 0.08, 0, -0.6), C0.red);
    var pts = []; for (var k = 0; k <= 16; k++) { var t = k / 16 * TAU, w = L(x, y, a, Math.cos(t) * r, 0.16); pts.push([w[0], w[1], z + Math.sin(t) * r]); }
    strand(pts, r * 0.42, [1, 0.86, 0.55], 0.09, 0);
    for (k = 0; k < 4; k++) { var t2 = k / 4 * TAU + 0.4, w2 = L(x, y, a, Math.cos(t2) * r, 0.18); bulb(w2[0], w2[1], z + Math.sin(t2) * r, [1, 0.25, 0.25], 0.14, 4); }
  }
  function bWreath(it, B) { var p = it['位置']; wreath(B, p[0], p[1], gz(it) + g(it, '高さ', 2.5), ang(it), g(it, '大きさ', 0.5)); }
  // ---------- 建物の飾り(通りに面した町の家に リースと電球の ひも) ----------
  function bBuildings(it, B) {
    var W = H.W, R = it['範囲'], ln = it['通り'], mx = g(it, '最大', 30), H1 = (W.machiCfg && W.machiCfg['1階の階の高さ']) || 4.2, GC = cols(g(it, '色', ['#ffd27a', '#ff4a4a', '#ffd27a', '#5aff8a'])), n = 0;
    var ax = ln[0][0], ay = ln[0][1], vx = ln[1][0] - ax, vy = ln[1][1] - ay, L2 = vx * vx + vy * vy;
    (W.machi || []).forEach(function (b) {
      var x = b[0], y = b[1], w = b[2], d = b[3], rot = b[4]; if (x < R[0] || x > R[2] || y < R[1] || y > R[3]) return;
      var t = clamp(((x - ax) * vx + (y - ay) * vy) / L2, 0, 1), cx = ax + vx * t - x, cy = ay + vy * t - y, cl = Math.hypot(cx, cy) || 1; cx /= cl; cy /= cl;
      var c = Math.cos(rot), s = Math.sin(rot), faces = [[s, -c, d / 2, w], [c, s, w / 2, d], [-s, c, d / 2, w], [-c, -s, w / 2, d]], best = null, bd = 0.7;
      faces.forEach(function (f) { var dd = f[0] * cx + f[1] * cy; if (dd > bd) { bd = dd; best = f; } });
      if (!best) return;
      var fx = x + best[0] * best[2], fy = y + best[1] * best[2]; if (cl - best[2] > mx) return;
      var tx = -best[1], ty = best[0], Lf = best[3], z0 = hz(x, y), fa = Math.atan2(best[0], best[1]);
      var nw = Math.max(1, Math.floor(Lf / 7));
      var kb = g(it, '壁', 'リース');      // 壁の飾り: リース / しめ飾り / なし
      for (var k = 0; k < nw && kb !== 'なし'; k++) { var o = (k + 0.5) / nw * Lf - Lf / 2, wx = fx + tx * o + best[0] * 0.12, wy = fy + ty * o + best[1] * 0.12; if (kb === 'リース') wreath(B, wx, wy, z0 + 3.1, fa, 0.42); else if (KINDS[kb]) KINDS[kb]({ '位置': [wx, wy], '地面': z0, '向き': fa / D2R, '高さ': 3.2, '大きさ': 0.75 }, B); }
      var nb = Math.max(2, Math.round(Lf / 2.6)), z1 = z0 + H1 + 0.32, prev = null, kk = n++;
      for (k = 0; k <= nb; k++) { var o2 = k / nb * (Lf - 0.4) - (Lf - 0.4) / 2, p = [fx + tx * o2 + best[0] * 0.3, fy + ty * o2 + best[1] * 0.3, z1]; if (prev) strand(catPts(prev, p, 0.35, 6), 0.3, null, 0.1, 0, function (dd, m) { return GC[(m + kk) % GC.length]; }); prev = p; }
    });
  }

  // ---------- 家のふち(地中海の白い家の 屋上のふちを 電球でなぞる) ----------
  function bRoofline(it, B) {
    var L0 = H.W[g(it, '家', 'med')] || [], pr = g(it, '割合', 0.6), sp = g(it, '間かく', 0.45), CC = cols(g(it, '色', ['#ffffff', '#6aa8ff'])), seed = mulberry(g(it, 'たね', 31)), n = 0;
    L0.forEach(function (h) {
      if (seed() > pr) return;
      var x = h[0], y = h[1], w = h[2], d = h[3], fl = h[4], rot = h[5], c = Math.cos(rot), s = Math.sin(rot), z = -1e9;
      var k4 = [[-w / 2, -d / 2], [w / 2, -d / 2], [w / 2, d / 2], [-w / 2, d / 2]].map(function (q) { var p = [x + q[0] * c - q[1] * s, y + q[0] * s + q[1] * c]; z = Math.max(z, hz(p[0], p[1])); return p; });
      var zt = z + 3 * fl + 0.68, pts = k4.concat([k4[0]]).map(function (p) { return [p[0], p[1], zt]; }), cc = CC[n++ % CC.length];
      strand(pts, sp, cc, g(it, '電球の大きさ', 0.1), 0);
    });
  }

  // ---------- 雪だるま ----------
  function bSnowman(it, B) {
    var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), s = g(it, '大きさ', 1), Mo = M(x, y, z, a, s);
    function P(gm, gn, lx, ly, lz, sx, sy, sz, cl, rx) { (gm || B.s).add(geo(gn), Mo.clone().multiply(ML(lx, ly, lz, sx, sy, sz, rx || 0, 0, 0)), cl); }
    P(B.d, 'sph', 0, 0.5, 0, 1.1, 1.0, 1.1, C0.snow); P(B.d, 'sph', 0, 1.25, 0, 0.82, 0.8, 0.82, C0.snow); P(B.d, 'sph', 0, 1.84, 0, 0.6, 0.6, 0.6, C0.snow);
    P(null, 'cyl', 0, 2.2, 0, 0.5, 0.06, 0.5, C0.dark); P(null, 'cyl', 0, 2.42, 0, 0.36, 0.42, 0.36, C0.dark); P(null, 'cyl', 0, 2.3, 0, 0.37, 0.07, 0.37, C0.red);
    P(null, 'cone', 0, 1.86, -0.38, 0.1, 0.3, 0.1, col('#f07a22'), -Math.PI / 2);
    [-0.1, 0.1].forEach(function (ex) { P(null, 'orn', ex, 1.95, -0.27, 0.06, 0.06, 0.06, C0.dark); });
    [1.38, 1.2, 1.02].forEach(function (by) { P(null, 'orn', 0, by, -0.4, 0.07, 0.07, 0.07, C0.dark); });
    P(null, 'torus', 0, 1.56, 0, 0.66, 0.66, 0.9, C0.red, Math.PI / 2);
    [-1, 1].forEach(function (sd) { beam(B.s, wP(Mo, sd * 0.35, 1.35, 0), wP(Mo, sd * 0.95, 1.75, 0), 0.05 * s, C0.wood); });
    var pts = []; for (var k = 0; k <= 20; k++) { var t = k / 20 * TAU, q = wP(Mo, Math.cos(t) * 0.34, 1.56, Math.sin(t) * 0.34); pts.push(q); }
    strand(pts, 0.14 * s, [1, 0.3, 0.3], 0.07 * s, 4);
    block({ x: x, y: y, r: 0.6 * s, z: z });
  }
  // ---------- プレゼントの山 ----------
  function bGifts(it, B) {
    var x = it['位置'][0], y = it['位置'][1], z = gz(it), n = g(it, '数', 10), R = g(it, '半径', 1.6), GC = cols(['#c8282e', '#e8b84a', '#2f6fb0', '#2f8a4a', '#f2efe6', '#8a3aa0']), RC = cols(['#f2d060', '#c8282e', '#f2efe6', '#2f8a4a']);
    var placed = [];
    for (var k = 0; k < n; k++) {
      var s = 0.45 + rr() * 0.6, a = rr() * TAU, r = Math.sqrt(rr()) * R, px = x + Math.cos(a) * r, py = y + Math.sin(a) * r, pz = z;
      placed.forEach(function (q) { if (Math.hypot(q[0] - px, q[1] - py) < (q[3] + s) * 0.45) pz = Math.max(pz, q[2] + q[3]); });
      if (pz > z + 1.6) continue;
      var yaw = rr() * TAU, gc = GC[k % GC.length], rc = RC[(k + 1) % RC.length];
      B.d.add(geo('box'), M(px, py, pz + s / 2, yaw, s, s * 0.9, s), gc);
      B.s.add(geo('box'), M(px, py, pz + s / 2, yaw, s * 1.02, s * 0.92, s * 0.16), rc); B.s.add(geo('box'), M(px, py, pz + s / 2, yaw, s * 0.16, s * 0.92, s * 1.02), rc);
      B.s.add(geo('orn'), M(px, py, pz + s * 0.95, yaw, s * 0.3, s * 0.18, s * 0.3), rc);
      placed.push([px, py, pz, s * 0.9]);
      if (rr() < 0.5) bulb(px, py, pz + s, mulc(rc, 1.2), 0.18, 4);
    }
    if (g(it, '通れない', true)) block({ x: x, y: y, r: R + 0.3, z: z });
  }
  // ---------- ランタン(柱の上の灯り) ----------
  function bLantern(it, B) {
    var x = it['位置'][0], y = it['位置'][1], z = gz(it), hgt = g(it, '高さ', 3), c = col(g(it, '色', '#ffc070'));
    beam(B.s, [x, y, z], [x, y, z + hgt], 0.12, C0.iron);
    B.g.add(geo('box'), M(x, y, z + hgt + 0.3, 0, 0.4, 0.55, 0.4), c); B.s.add(geo('cone'), M(x, y, z + hgt + 0.7, 0.4, 0.62, 0.3, 0.62), C0.iron);
    bulb(x, y, z + hgt + 0.3, mulc(c, 1.1), 0.55, 6); block({ x: x, y: y, r: 0.3, z: z });
  }
  // ---------- 浮かぶランタン(運河の水の上) ----------
  function bFloat(it, B) {
    var pts = it['線'], w = g(it, '幅', 8), sp = g(it, '間かく', 4), wz = g(it, '水の高さ', 4.75), CC = cols(g(it, '色', ['#ff9a3a', '#ffb050', '#ff8a30']));
    for (var i = 1; i < pts.length; i++) {
      var a0 = pts[i - 1], b0 = pts[i], dx = b0[0] - a0[0], dy = b0[1] - a0[1], Ls = Math.hypot(dx, dy), n = Math.round(Ls / sp);
      for (var k = 0; k < n; k++) {
        var t = (k + rr()) / n, o = (rr() - 0.5) * (w - 2.4), x = a0[0] + dx * t + dy / Ls * o, y = a0[1] + dy * t - dx / Ls * o, c = CC[(k + i) % CC.length], s = 0.8 + rr() * 0.4, yaw = rr() * TAU;
        B.g.add(geo('box'), M(x, y, wz + 0.25 * s, yaw, 0.38 * s, 0.42 * s, 0.38 * s), c);
        B.s.add(geo('box'), M(x, y, wz + 0.04, yaw, 0.46 * s, 0.08, 0.46 * s), C0.wood);
        bulb(x, y, wz + 0.62 * s, mulc(c, 1.05), 0.5 * s, 6);
      }
    }
  }
  // ---------- 行灯(あんどん。足もとの和の灯り) ----------
  function bAndon(it, B) {
    var pts = it['線'], sides = g(it, '横', [-2.6, 2.6]), sp = g(it, '間かく', 4.5), c = col(g(it, '色', '#ffcf8a')), c2 = col(g(it, '光の色', '#ffa850'));
    for (var i = 1; i < pts.length; i++) {
      var a0 = pts[i - 1], b0 = pts[i], dx = b0[0] - a0[0], dy = b0[1] - a0[1], Ls = Math.hypot(dx, dy), n = Math.max(1, Math.round(Ls / sp)), yaw = Math.atan2(dx, dy);
      for (var k = 0; k < n; k++) {
        var t = (k + 0.5) / n;
        sides.forEach(function (o) {
          var x = a0[0] + dx * t + dy / Ls * o, y = a0[1] + dy * t - dx / Ls * o, z = H.ground ? H.ground(x, y) : hz(x, y);
          // 2026-12-23 白い箱に見えていたので、細い木の枠と台をつけた(灯りは中から)
          B.s.add(geo('box'), M(x, y, z + 0.04, yaw, 0.34, 0.1, 0.34), C0.dark);
          B.g.add(geo('box'), M(x, y, z + 0.34, yaw, 0.21, 0.48, 0.21), [c[0] * 0.7, c[1] * 0.47, c[2] * 0.25]);
          [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (q) { var a = q[0] * 0.12, b = q[1] * 0.12; B.s.add(geo('box'), M(x + a * Math.cos(yaw) - b * Math.sin(yaw), y - a * Math.sin(yaw) - b * Math.cos(yaw), z + 0.34, yaw, 0.03, 0.56, 0.03), C0.dark); });
          B.s.add(geo('box'), M(x, y, z + 0.42, yaw, 0.235, 0.018, 0.235), C0.dark); B.s.add(geo('box'), M(x, y, z + 0.62, yaw, 0.31, 0.035, 0.31), C0.dark);
          bulb(x, y, z + 0.36, c2, 0.5, 6);
        });
      }
    }
  }
  // ---------- じゅうたん(地面にしきつめた 光) ----------
  function bCarpet(it, B) {
    var c = it['中心'], R = g(it, '半径', 20), R0 = g(it, '内の半径', 0), sz = it['大きさ'], sp = g(it, '間かく', 1.5), CC = cols(g(it, '色', ['#cfe0ff', '#ffffff', '#9fc0ff'])), kind = g(it, '光り方', 0), bs = g(it, '電球の大きさ', 0.12), big = g(it, '大きい星', 0.04), dh = g(it, '浮かす', 0.15);
    var w = sz ? sz[0] : R * 2, d = sz ? sz[1] : R * 2, a = ang(it);
    for (var v = -d / 2; v <= d / 2; v += sp) for (var u = -w / 2; u <= w / 2; u += sp) {
      var uu = u + (rr() - 0.5) * sp * 0.9, vv = v + (rr() - 0.5) * sp * 0.9, r = Math.hypot(uu, vv);
      if (!sz && (r > R || r < R0)) continue;
      if (!sz && g(it, 'ふちをぼかす', true) && rr() > Math.min(1, (r - R0) / 4) * Math.min(1, Math.pow((R - r) / (R - R0) * 1.6, 1.5))) continue;   // 輪の形が くっきりしすぎないように
      var q = L(c[0], c[1], a, uu, vv), z = hz(q[0], q[1]), k = Math.floor(rr() * CC.length);
      if (it['模様'] === '輪') k = Math.floor(r / g(it, '輪の幅', 3)) % CC.length;
      if (it['模様'] === 'しま') k = Math.floor((vv + d / 2) / g(it, '輪の幅', 3)) % CC.length;
      var isBig = rr() < big;
      bulb(q[0], q[1], z + dh + rr() * 0.1, isBig ? [1, 0.97, 0.9] : CC[k], isBig ? bs * 2.4 : bs, isBig ? 3 : kind, kind === 1 ? vv + d / 2 : 0, sp);
    }
  }

  // ---------- 星ちらし(暗い野原に まばらな光。上から見ると 地面にも星空) ----------
  function bScatter(it, B) {
    var R = it['範囲'], n = g(it, '数', 2000), skip = it['よける'] || [], skipC = it['よける円'] || [], CC = cols(g(it, '色', ['#fff1d6', '#cfe0ff', '#ffe0a0', '#ffffff'])), seed = mulberry(g(it, 'たね', 9));
    var tries = 0, put = 0;
    while (put < n && tries++ < n * 8) {
      var x = lerp(R[0], R[2], seed()), y = lerp(R[1], R[3], seed()), z = hz(x, y), ok = z > g(it, '最低の高さ', 1.2), i;
      for (i = 0; ok && i < skip.length; i++) { var q = skip[i]; if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) ok = false; }
      for (i = 0; ok && i < skipC.length; i++) { var c = skipC[i]; if (Math.hypot(x - c[0], y - c[1]) < c[2]) ok = false; }
      if (!ok) continue;
      var big = seed() < 0.08, nb = seed() < 0.3 ? 3 : 1;           // ときどき 3つ ならぶ(小さな灯りの集まり)
      for (var k = 0; k < nb; k++) bulb(x + (seed() - 0.5) * 3 * (nb > 1), y + (seed() - 0.5) * 3 * (nb > 1), z + 0.25 + seed() * 0.5, CC[Math.floor(seed() * CC.length)], big ? 0.2 : 0.1, big ? 3 : g(it, '光り方', 0), 0, 4, EVD + seed() * 5);
      put++;
    }
  }

  // ---------- メリーゴーラウンド(ゆっくり回る) ----------
  function bCarousel(it, B, EG) {
    var x = it['位置'][0], y = it['位置'][1], z = gz(it), R = g(it, '半径', 4.5), CC = cols(g(it, '色', ['#f4b6c8', '#9fd6ee', '#f6e08a', '#b8e8c0']));
    B.s.add(geo('cyl16'), M(x, y, z + 0.22, 0, (R + 0.4) * 2, 0.44, (R + 0.4) * 2), col('#efe2cc'));
    B.s.add(geo('cyl16'), M(x, y, z + 0.47, 0, (R + 0.2) * 2, 0.06, (R + 0.2) * 2), col('#c84a5a'));
    var grp = new THREE.Group(); grp.position.set(x, z, -y); EG.add(grp);
    var rb = new Bd(), rd = new Bd(), hb = new Bd(), MS = B.matS, saveC = cur, saveE = EVC; cur = new BL(); EVC = [0, 0];
    rb.add(geo('cyl'), ML(0, 2.6, 0, 0.6, 4.4, 0.6), col('#f2d8a0'));
    rd.add(geo('cone16'), ML(0, 5.45, 0, (R + 0.5) * 2, 1.7, (R + 0.5) * 2), CC[0]);
    rd.add(geo('cone16'), ML(0, 5.3, 0, (R + 0.55) * 2, 1.5, (R + 0.55) * 2, 0, 0.2, 0), CC[1]);
    rb.add(geo('orn'), ML(0, 6.5, 0, 0.5, 0.5, 0.5), C0.gold);
    for (var k = 0; k < 16; k++) { var a = k / 16 * TAU; rb.add(geo('box'), ML(Math.cos(a) * (R + 0.45), 4.45, Math.sin(a) * (R + 0.45), 1.85, 0.5, 0.08, 0, -a + Math.PI / 2, 0), CC[k % CC.length]); }
    var NH = g(it, '馬の数', 8), HORS = [];
    for (k = 0; k < NH; k++) { var a2 = k / NH * TAU, px = Math.cos(a2) * R * 0.72, pz = Math.sin(a2) * R * 0.72; rb.add(geo('cyl'), ML(px, 2.45, pz, 0.08, 4.1, 0.08), C0.gold); }
    // 馬(1つの形を 馬の数だけ使う)
    hb.add(geo('box'), ML(0, 0, 0, 0.32, 0.42, 1.05), C0.white); hb.add(geo('box'), ML(0, 0.38, -0.5, 0.24, 0.55, 0.26, -0.5, 0, 0), C0.white);
    hb.add(geo('box'), ML(0, 0.62, -0.68, 0.22, 0.24, 0.42), C0.white); hb.add(geo('box'), ML(0, 0.62, -0.42, 0.06, 0.35, 0.3), col('#c8a050'));
    [[-0.1, -0.35], [0.1, -0.35], [-0.1, 0.38], [0.1, 0.38]].forEach(function (q, i) { hb.add(geo('box'), ML(q[0], -0.42, q[1], 0.08, 0.55, 0.08, i < 2 ? -0.5 : 0.5, 0, 0), C0.white); });
    hb.add(geo('box'), ML(0, 0.24, 0.05, 0.36, 0.08, 0.5), col('#c84a5a'));
    var hg = hb.geo();
    for (k = 0; k < NH; k++) { var a3 = k / NH * TAU, hm = new THREE.Mesh(hg, MS); hm.position.set(Math.cos(a3) * R * 0.72, 1.45, Math.sin(a3) * R * 0.72); hm.rotation.y = -a3; grp.add(hm); HORS.push([hm, a3]); }
    TRI += hg.attributes.position.count / 3 * (NH - 1);
    rb.mesh(MS, grp); rd.mesh(B.matD, grp);   // 屋根は 夜 電球に照らされて ほんのり明るい
    // 電球(回る): 屋根のふち・屋根の すじ・柱
    var rim = []; for (k = 0; k <= 64; k++) { var a4 = k / 64 * TAU; rim.push([Math.cos(a4) * (R + 0.5), Math.sin(a4) * (R + 0.5), 4.68]); }
    strand(rim, 0.25, null, 0.12, 1, cycle([[1, 0.9, 0.6], [1, 0.75, 0.85]]));
    for (k = 0; k < 16; k++) { var a5 = k / 16 * TAU; strand([[Math.cos(a5) * (R + 0.45), Math.sin(a5) * (R + 0.45), 4.62], [0, 0, 6.3]], 0.3, [1, 0.88, 0.62], 0.1, 1); }
    var rim2 = []; for (k = 0; k <= 48; k++) { var a6 = k / 48 * TAU; rim2.push([Math.cos(a6) * (R + 0.2), Math.sin(a6) * (R + 0.2), 0.62]); }
    strand(rim2, 0.3, [1, 0.85, 0.5], 0.1, 0);
    var pl = makePoints(cur); pl.position.set(0, 0, 0); grp.add(pl);
    cur = saveC; EVC = saveE;
    // 回るのは 地面の上(0 = 地面)。rim2 は台のふち(回らなくてよいが、いっしょに回っても見え方は同じ)
    var t = 0;
    TICKS.push(function (dt) { t += dt; grp.rotation.y += dt * 0.32; for (var i = 0; i < HORS.length; i++) HORS[i][0].position.y = 1.45 + 0.28 * Math.sin(t * 1.6 + i * 1.9); });
    block({ x: x, y: y, r: R + 0.5, z: z });
  }

  // ---------- 光の彫刻(針金の形に 電球。昼は白い針金が見える) ----------
  // 形は (u = 右, v = 前, h = 上) の線の集まり
  var SHAPES = {};
  function mirror(lines, du) { var out = []; lines.forEach(function (l) { [-1, 1].forEach(function (sd) { out.push(l.map(function (q) { return [q.length > 2 ? q[0] * sd : du * sd, q.length > 2 ? q[1] : q[0], q.length > 2 ? q[2] : q[1]]; })); }); }); return out; }
  function shapeDeer(red) {
    var body = [[-0.95, 1.0], [-0.75, 1.2], [0.2, 1.22], [0.6, 1.3], [0.78, 1.62], [0.92, 1.86], [1.22, 1.8], [1.3, 1.68], [1.02, 1.56], [0.9, 1.2], [0.72, 0.92], [-0.6, 0.88], [-0.95, 1.0]];
    var out = mirror([body], 0.19);
    out = out.concat(mirror([[[0.62, 0.95], [0.7, 0.5], [0.62, 0.0]], [[0.45, 0.92], [0.48, 0.5], [0.42, 0.0]], [[-0.55, 0.9], [-0.68, 0.45], [-0.6, 0.0]], [[-0.4, 0.9], [-0.42, 0.45], [-0.48, 0.0]]], 0.16));
    [-1, 1].forEach(function (sd) { out.push([[0.12 * sd, 0.9, 1.86], [0.22 * sd, 0.8, 2.15], [0.36 * sd, 0.65, 2.42]]); out.push([[0.2 * sd, 0.84, 2.05], [0.3 * sd, 1.0, 2.3]]); out.push([[0.3 * sd, 0.72, 2.3], [0.45 * sd, 0.55, 2.5]]); out.push([[0.32 * sd, 0.7, 2.34], [0.42 * sd, 0.85, 2.56]]); });
    [[-0.75, 1.2], [0.2, 1.22], [0.6, 1.3], [0.9, 1.2], [-0.6, 0.88], [1.22, 1.8]].forEach(function (q) { out.push([[-0.19, q[0], q[1]], [0.19, q[0], q[1]]]); });
    out.push([[0, -0.95, 1.0], [0, -1.08, 1.12]]);
    return { lines: out, nose: red ? [0, 1.32, 1.7] : null };
  }
  function shapeSleigh() {
    var body = [[-1.1, 0.55], [-1.25, 1.35], [-1.0, 1.45], [-0.75, 0.95], [0.55, 0.95], [0.85, 1.15], [1.05, 0.95], [1.0, 0.55], [-1.1, 0.55]], run = [[-1.3, 0.12], [1.1, 0.12], [1.45, 0.32], [1.45, 0.6], [1.25, 0.65]];
    var out = mirror([body], 0.75).concat(mirror([run, [[-0.8, 0.12], [-0.8, 0.55]], [[0.6, 0.12], [0.6, 0.55]]], 0.62));
    [[-1.1, 0.55], [-1.0, 1.45], [-0.75, 0.95], [0.55, 0.95], [1.05, 0.95], [1.0, 0.55]].forEach(function (q) { out.push([[-0.75, q[0], q[1]], [0.75, q[0], q[1]]]); });
    return { lines: out };
  }
  function bodyRings(len, rmax, nR, nL, rf, tilt) {    // 体の輪(くじら・イルカ): 前 = +v
    var out = [], rings = [], ct = Math.cos(tilt), st = Math.sin(tilt);
    function P(u, v, h) { return [u, v * ct - h * st, v * st + h * ct]; }
    for (var i = 0; i <= nR; i++) { var t = i / nR, v = (t - 0.5) * len, r = rmax * rf(t), ring = []; for (var k = 0; k <= 16; k++) { var a = k / 16 * TAU; ring.push(P(Math.cos(a) * r, v, Math.sin(a) * r * 0.82)); } rings.push([v, r]); if (i > 0 && i < nR) out.push(ring); }
    for (k = 0; k < nL; k++) { var a2 = k / nL * TAU, l = []; for (i = 0; i <= 24; i++) { var t2 = i / 24, v2 = (t2 - 0.5) * len, r2 = rmax * rf(t2); l.push(P(Math.cos(a2) * r2, v2, Math.sin(a2) * r2 * 0.82)); } out.push(l); }
    return { lines: out, P: P };
  }
  function shapeWhale() {
    var len = 13, b = bodyRings(len, 2.5, 9, 8, function (t) { return Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.05 + 0.02)), 0.6) * (t > 0.75 ? 1 - (t - 0.75) * 0.9 : 1); }, 0.14), P = b.P, out = b.lines;
    var tv = -len / 2 - 0.2; out.push([P(0, tv + 0.4, 0), P(-1.9, tv - 1.4, 0.4), P(-0.8, tv - 0.6, 0.1), P(0, tv - 0.9, 0), P(0.8, tv - 0.6, 0.1), P(1.9, tv - 1.4, 0.4), P(0, tv + 0.4, 0)]);
    [-1, 1].forEach(function (sd) { out.push([P(2.0 * sd, 1.2, -0.8), P(3.6 * sd, -0.2, -1.6), P(2.1 * sd, 0.2, -1.1)]); });
    return { lines: out, eye: [P(-1.5, 4.4, 0.3), P(1.5, 4.4, 0.3)], spout: P(0, 3.8, 1.9) };
  }
  function shapeDolphin() {
    var len = 3.2, b = bodyRings(len, 0.42, 6, 6, function (t) { return Math.pow(Math.sin(Math.PI * Math.min(1, t * 1.02)), 0.7) * (t > 0.85 ? 0.75 : 1); }, 0.45), P = b.P, out = b.lines;
    out.push([P(0, -len / 2, 0), P(-0.55, -len / 2 - 0.45, 0.05), P(0, -len / 2 - 0.25, 0), P(0.55, -len / 2 - 0.45, 0.05), P(0, -len / 2, 0)]);
    out.push([P(0, 0.1, 0.32), P(0, -0.3, 0.75), P(0, -0.45, 0.3)]);
    out.push([P(0, len / 2 - 0.05, 0), P(0, len / 2 + 0.35, -0.08)]);
    return { lines: out };
  }
  function shapeStar(R) { var l = [], l2 = []; for (var k = 0; k <= 10; k++) { var t = Math.PI / 2 + k * Math.PI / 5, r = k % 2 ? R * 0.42 : R; l.push([Math.cos(t) * r, 0, R + Math.sin(t) * r + 0.3]); l2.push([Math.cos(t) * r * 0.62, 0, R + Math.sin(t) * r * 0.62 + 0.3]); } return { lines: [l, l2, [[0, 0, 0], [0, 0, R * 0.58 + 0.3]]] }; }
  function shapeBoard() { var l = [], m = []; for (var k = 0; k <= 24; k++) { var t = k / 24 * TAU; l.push([Math.cos(t) * 0.32, 0, 1.25 + Math.sin(t) * 1.2]); } m.push([0, 0, 0.1], [0, 0, 2.4]); return { lines: [l, m] }; }
  function bSculpt(it, B) {
    var x = it['位置'][0], y = it['位置'][1], a = ang(it), z = gz(it), s = g(it, '大きさ', 1), kind = it['形'], CC = cols(g(it, '色', ['#e8f4ff'])), lift = g(it, '浮かす', 0), sh;
    if (kind === 'くじら') { sh = shapeWhale(); lift = g(it, '浮かす', 2.6); }
    else if (kind === 'イルカ') { sh = shapeDolphin(); lift = g(it, '浮かす', 1.6); }
    else if (kind === '星') sh = shapeStar(g(it, '半径', 2.2));
    else if (kind === 'サーフボード') sh = shapeBoard();
    else if (kind === 'トナカイ') sh = shapeDeer(it['赤い鼻']);
    else if (kind === 'そり') sh = shapeSleigh();
    if (!sh) return;
    function W2(q) { var w = L(x, y, a, q[0] * s, q[1] * s); return [w[0], w[1], z + (q[2] * s + lift)]; }
    var wire = col(g(it, '針金の色', '#f2f2f0')), sp = g(it, '間かく', 0.22) * Math.sqrt(s), bs = g(it, '電球の大きさ', 0.11) * Math.sqrt(s), kd = g(it, '光り方', 0);
    sh.lines.forEach(function (l, i) { var w = l.map(W2); B.l.line(w, wire); strand(w, sp, null, bs, kd, function (d, n) { return CC[(n + i) % CC.length]; }); });
    if (sh.nose) { var nq = W2(sh.nose); bulb(nq[0], nq[1], nq[2], [1, 0.12, 0.1], 0.32 * s, 3); }
    if (sh.eye) sh.eye.forEach(function (q) { var w = W2(q); bulb(w[0], w[1], w[2], [0.6, 0.85, 1], 0.3 * s, 3); });
    if (sh.spout) {        // しお(水の光が ふき上がる)
      var sp0 = W2(sh.spout);
      for (var k = 0; k < 7; k++) { var ka = k / 7 * TAU, pts = []; for (var t = 0; t <= 1.001; t += 0.05) { pts.push([sp0[0] + Math.cos(ka) * t * 1.6 * s, sp0[1] + Math.sin(ka) * t * 1.6 * s, sp0[2] + (3.2 * t - 2.6 * t * t) * s]); } strand(pts, 0.2, [0.75, 0.9, 1], 0.12, 1); }
    }
    if (kind !== 'サーフボード' && kind !== '星') block({ x: x, y: y, r: g(it, '通れない半径', (kind === 'くじら' ? 6 : 1.4) * s), z: z });
  }
  // ---------- トナカイとそり(4頭+そり。サンタの そりの形) ----------
  function bDeer(it, B) {
    var x = it['位置'][0], y = it['位置'][1], a = ang(it), s = g(it, '大きさ', 1), n = g(it, '数', 4), CC = g(it, '色', ['#fff1d0', '#ffd890']), lift = g(it, '浮かす', 0);
    for (var k = 0; k < n; k++) {
      var row = Math.floor(k / 2), sd = k % 2 ? 1 : -1, q = L(x, y, a, sd * 0.75 * s, (1.4 + row * 2.4) * s);
      bSculpt({ '位置': q, '向き': g(it, '向き', 0), '形': 'トナカイ', '大きさ': s, '色': CC, '赤い鼻': row === Math.floor((n - 1) / 2) && sd > 0 ? 1 : 0, '浮かす': lift + row * 0.35 * s, '光り方': 0, '通れない半径': 1.1 * s }, B);
    }
    var sq = L(x, y, a, 0, -1.8 * s);
    bSculpt({ '位置': sq, '向き': g(it, '向き', 0), '形': 'そり', '大きさ': s * 1.2, '色': g(it, 'そりの色', ['#ff3a3a', '#ffd060']), '浮かす': lift, '光り方': 1, '通れない半径': 1.8 * s }, B);
    bGifts({ '位置': [sq[0], sq[1]], '地面': hz(sq[0], sq[1]) + 1.15 * s + lift, '数': 5, '半径': 0.5 * s, '通れない': false }, B);
    // ひも(手綱)
    var z0 = hz(x, y) + lift;
    [-1, 1].forEach(function (sd2) { var p0 = L(x, y, a, sd2 * 0.7 * s, -0.7 * s), p1 = L(x, y, a, sd2 * 0.75 * s, (1.4 + (Math.ceil(n / 2) - 1) * 2.4 + 1.0) * s); strand([[p0[0], p0[1], z0 + 1.15 * s], [p1[0], p1[1], z0 + 1.35 * s]], 0.3, [1, 0.85, 0.5], 0.08, 1); });
  }

  // ---------- たき火(炎がゆれる・火の粉がのぼる) ----------
  var fireTex = null;
  function bFire(it, B, EG) {
    var x = it['位置'][0], y = it['位置'][1], z = gz(it), s = g(it, '大きさ', 1);
    for (var k = 0; k < 10; k++) { var a = k / 10 * TAU; B.s.add(geo('orn'), M(x + Math.cos(a) * 1.15 * s, y + Math.sin(a) * 1.15 * s, z + 0.12, a, 0.45 * s, 0.32 * s, 0.4 * s), col('#8a8478')); }
    for (k = 0; k < 6; k++) { var a2 = k / 6 * TAU + 0.3, p = [x + Math.cos(a2) * 0.7 * s, y + Math.sin(a2) * 0.7 * s, z + 0.05]; beam(B.s, p, [x, y, z + 1.3 * s], 0.16 * s, k % 2 ? C0.wood : col('#5a3a24')); }
    if (!fireTex) {
      var cv = document.createElement('canvas'); cv.width = 64; cv.height = 128; var c2 = cv.getContext('2d'), gr = c2.createRadialGradient(32, 92, 2, 32, 80, 60);
      gr.addColorStop(0, 'rgba(255,250,210,1)'); gr.addColorStop(0.25, 'rgba(255,200,90,0.9)'); gr.addColorStop(0.6, 'rgba(255,110,30,0.45)'); gr.addColorStop(1, 'rgba(255,60,10,0)');
      c2.fillStyle = gr; c2.beginPath(); c2.moveTo(32, 4); c2.bezierCurveTo(60, 50, 64, 100, 32, 126); c2.bezierCurveTo(0, 100, 4, 50, 32, 4); c2.fill();
      fireTex = new THREE.CanvasTexture(cv); fireTex.colorSpace = THREE.SRGBColorSpace;
    }
    var FL = [];
    for (k = 0; k < 3; k++) { var sm = new THREE.SpriteMaterial({ map: fireTex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0.9, fog: true }), sp = new THREE.Sprite(sm); sp.position.set(x + (k - 1) * 0.25 * s, z + 1.0 * s, -y); sp.scale.set(1.3 * s, 2.4 * s, 1); EG.add(sp); FL.push(sp); }
    for (k = 0; k < 60; k++) { var a3 = rr() * TAU, r3 = rr() * 0.5 * s; bulb(x + Math.cos(a3) * r3, y + Math.sin(a3) * r3, z + 0.8 * s, [1, 0.6 + rr() * 0.3, 0.25], 0.09, 7, (3 + rr() * 3) * s, 0.5, 0); }
    // 地面を照らす 光の輪(夜だけ)
    var gm = new THREE.MeshBasicMaterial({ map: radTex(), color: 0xff9a40, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, opacity: 0, fog: true }), gp = new THREE.Mesh(geo('disc'), gm);
    gp.rotation.x = -Math.PI / 2; gp.position.set(x, z + 0.06, -y); gp.scale.set(12 * s, 12 * s, 1); EG.add(gp); MILK.push([gm, 0.55]);
    var t = rr() * 10;
    TICKS.push(function (dt) { t += dt; for (var i = 0; i < FL.length; i++) { var f = 0.85 + 0.15 * Math.sin(t * (7 + i * 2.3) + i) * Math.sin(t * 4.1 + i * 3); FL[i].scale.set((1.2 + 0.2 * Math.sin(t * 5 + i)) * s, 2.4 * f * s, 1); FL[i].material.opacity = 0.75 + 0.2 * f; } });
    block({ x: x, y: y, r: 1.5 * s, z: z });
  }
  var RAD = null;
  function radTex() {
    if (RAD) return RAD;
    var cv = document.createElement('canvas'); cv.width = cv.height = 128; var c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64);
    gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.4, 'rgba(255,255,255,0.35)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = gr; c.fillRect(0, 0, 128, 128);
    RAD = new THREE.CanvasTexture(cv); return RAD;
  }

  // ---------- 並べる(1つの部品を 線にそって くり返す) ----------
  var KINDS = null;
  function bRepeat(it, B, EG) {
    var pts = it['線'] || [it['から'], it['まで']], sp = g(it, '間かく', 10), sides = g(it, '横', [0]), start = g(it, '始め', 0), skip = it['よける'] || [], mode = g(it, '向き', '通り'), tpl = it['部品'] || {}, n = 0;
    var acc = 0;
    for (var i = 1; i < pts.length; i++) {
      var a0 = pts[i - 1], b0 = pts[i], dx = b0[0] - a0[0], dy = b0[1] - a0[1], Ls = Math.hypot(dx, dy), da = Math.atan2(dx, dy) / D2R;
      for (var s = (start - acc % sp + sp) % sp; s <= Ls + 1e-6; s += sp) {
        sides.forEach(function (o) {
          var x = a0[0] + dx / Ls * s + dy / Ls * o, y = a0[1] + dy / Ls * s - dx / Ls * o;
          for (var k = 0; k < skip.length; k++) { var q = skip[k]; if (x > q[0] && x < q[2] && y > q[1] && y < q[3]) return; }
          var c = {}; for (var key in tpl) c[key] = tpl[key];
          c['位置'] = [x, y];
          c['向き'] = typeof mode === 'number' ? mode : (mode === 'そと' ? da + (o < 0 ? -90 : 90) : (mode === 'うち' ? da + (o < 0 ? 90 : -90) : da));
          c._n = n++;
          var f = KINDS[c['種類']]; if (f) f(c, B, EG);
        });
      }
      acc += Ls;
    }
  }

  // ================= 天の川(地面を流れる 光の帯) =================
  function bMilky(it, EG) {
    var pts = it['点'], Wd = g(it, '幅', 36), den = g(it, '密度', 0.8), CC = cols(g(it, '色', ['#cfe0ff', '#e8f0ff', '#ffffff', '#b8c8ff'])), XC = cols(g(it, 'まぜる色', ['#ffd0ec', '#c8b0ff', '#fff0c8'])), xr = g(it, 'まぜる割合', 0.12);
    // 線をなめらかにして 1m ごとに
    var P = [], i, k;
    for (i = 0; i < pts.length - 1; i++) {
      var p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)], Ls = Math.hypot(p2[0] - p1[0], p2[1] - p1[1]), n = Math.max(2, Math.round(Ls));
      for (k = 0; k < n; k++) { var t = k / n, t2 = t * t, t3 = t2 * t; P.push([0, 1].map(function (j) { return 0.5 * ((2 * p1[j]) + (-p0[j] + p2[j]) * t + (2 * p0[j] - 5 * p1[j] + 4 * p2[j] - p3[j]) * t2 + (-p0[j] + 3 * p1[j] - 3 * p2[j] + p3[j]) * t3); })); }
    }
    P.push(pts[pts.length - 1]);
    var save = cur; cur = new BL();
    var total = 0, rib = [], gr2 = mulberry(77);
    for (i = 0; i < P.length; i++) {
      var a = P[Math.max(0, i - 1)], b = P[Math.min(P.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], Ln2 = Math.hypot(dx, dy) || 1, nx = dy / Ln2, ny = -dx / Ln2;
      if (i) total += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]);
      var fade = Math.min(1, total / 60, (P.length - i) / 60), wHere = Wd * (0.75 + 0.25 * Math.sin(total * 0.011 + 1.2)) * (0.45 + 0.55 * fade);
      var lane = Math.sin(total * 0.008) * wHere * 0.18, laneW = wHere * 0.07 * (0.5 + 0.5 * Math.sin(total * 0.013));    // 暗い すじ(星のあいだの ちり)
      var clump = 0.45 + 0.55 * Math.pow(0.5 + 0.5 * Math.sin(total * 0.043 + Math.sin(total * 0.011) * 3), 2);   // 星の濃い所と うすい所
      var cnt = den * wHere * fade * clump;
      var nn = Math.floor(cnt) + (gr2() < cnt % 1 ? 1 : 0);
      for (k = 0; k < nn; k++) {
        var o, pk = gr2();
        if (pk < 0.16) o = (gr2() - 0.5) * wHere * 1.5;                                                     // まわりに ちらばる星
        else { var j = Math.floor(gr2() * 3); o = wHere * 0.26 * Math.sin(total * (0.009 + j * 0.004) + j * 2.1) + (gr2() + gr2() + gr2() - 1.5) / 1.5 * wHere * 0.2; }   // からみあう 3本の すじ
        if (Math.abs(o - lane) < laneW && gr2() < 0.8) continue;
        var along = gr2() - 0.5, x = P[i][0] + nx * o - dx / Ln2 * along, y = P[i][1] + ny * o - dy / Ln2 * along, z = hz(x, y);
        if (z < 0.6) continue;     // 海には 置かない
        var core = 1 - Math.min(1, Math.abs(o) / (wHere * 0.55)), big = gr2() < 0.025, c = gr2() < xr ? XC[Math.floor(gr2() * XC.length)] : CC[Math.floor(gr2() * CC.length)];
        var br = 0.55 + 0.6 * core;
        bulb(x, y, z + 0.12 + gr2() * 0.55, big ? [1.3, 1.3, 1.35] : mulc(c, br), big ? 0.24 : 0.07 + gr2() * 0.06, big ? 3 : 5, total, 1.0 / Math.sqrt(den), total / 110 + gr2() * 0.4);
      }
      if (i % 3 === 0) rib.push([P[i][0], P[i][1], nx, ny, wHere * 0.75, fade]);
    }
    var pl = makePoints(cur); EG.add(pl); cur = save;
    // 光のもや(上から見ると ぼんやり光る 帯)
    var mo = g(it, 'もやの濃さ', 0.22);
    if (mo > 0) {
      var pos = [], uv = [], idx = [];
      rib.forEach(function (r, j) { [-1, 1].forEach(function (sd) { var x = r[0] + r[2] * r[4] * sd, y = r[1] + r[3] * r[4] * sd; pos.push(x, hz(x, y) + 0.3, -y); uv.push(sd < 0 ? 0 : 1, r[5]); }); if (j) { var b0 = (j - 1) * 2; idx.push(b0, b0 + 1, b0 + 2, b0 + 1, b0 + 3, b0 + 2); } });
      var gg = new THREE.BufferGeometry(); gg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); gg.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); gg.setIndex(idx); gg.computeBoundingSphere();
      var cv = document.createElement('canvas'); cv.width = 64; cv.height = 4; var c2 = cv.getContext('2d'), gr = c2.createLinearGradient(0, 0, 64, 0);
      gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.5, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, 64, 4);
      var tx = new THREE.CanvasTexture(cv);
      var mm = new THREE.ShaderMaterial({ uniforms: { map: { value: tx }, uA: { value: 0 }, uC: { value: new THREE.Color(g(it, 'もやの色', '#7f9cff')) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform sampler2D map; uniform float uA; uniform vec3 uC; varying vec2 vU; void main(){ float a = texture2D(map, vec2(vU.x, 0.5)).r * vU.y; gl_FragColor = vec4(uC * a * uA, 1.0); }' });
      var me = new THREE.Mesh(gg, mm); me.renderOrder = 3; EG.add(me); MILK.push([mm, mo]); TRI += idx.length / 3;
    }
  }

  // ================= 電球の「点の群れ」(xmas.js と同じ光り方) =================
  function makeMat() {
    U = { uTime: { value: 0 }, uScale: { value: 800 }, uOn: { value: 0 }, uOnT: { value: 999 }, uMinPx: { value: 1.5 }, uMaxPx: { value: 60 }, uBright: { value: g(CFG['電球'], '明るさ', 1) },
      uFogC: { value: new THREE.Color(0x0c1530) }, uFogN: { value: 260 }, uFogF: { value: 2200 }, uFar: { value: g(CFG['電球'], '遠くの暗さ', 0.5) } };
    return new THREE.ShaderMaterial({
      uniforms: U, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
      vertexShader: [
        'uniform float uTime, uScale, uOn, uOnT, uMinPx, uMaxPx, uFogN, uFogF, uBright, uFar;',
        'attribute vec3 aCol; attribute vec4 aInf; attribute vec2 aEx;',
        'varying vec3 vCol; varying float vA; varying float vFog; varying float vK; varying float vTw;',
        'void main(){',
        '  vec3 p = position; float sz = aInf.x, ph = aInf.y, kd = aInf.z, s = aInf.w, b, tw = 0.0;',
        '  if (kd < 0.5) b = 0.72 + 0.28 * sin(uTime * (1.2 + ph * 2.6) + ph * 40.0) + step(0.94, ph) * 0.6 * pow(max(0.0, sin(uTime * 3.1 + ph * 90.0)), 12.0);',
        '  else if (kd < 1.5) b = 0.5 + 0.7 * pow(0.5 + 0.5 * sin(s * 0.55 - uTime * 2.4), 4.0);',
        '  else if (kd < 2.5) { float f = fract(uTime * 0.42 + ph); b = 0.25 + 1.5 * exp(-pow((s - f * 1.4 + 0.2) * 7.0, 2.0)); }',
        '  else if (kd < 3.5) b = 1.15 + 0.15 * sin(uTime * 2.0 + ph * 6.0);',
        '  else if (kd < 4.5) b = 0.75 + 0.35 * sin(uTime * 0.9 + ph * 6.3);',
        '  else if (kd < 5.5) b = 0.5 + 0.22 * sin(uTime * (0.4 + ph) + ph * 50.0) + 0.85 * pow(0.5 + 0.5 * sin(s * 0.028 - uTime * 0.55 + ph * 0.5), 10.0);',
        '  else if (kd < 6.5) b = 0.88 + 0.16 * sin(uTime * 8.0 + ph * 30.0) * sin(uTime * 5.3 + ph * 11.0);',
        '  else if (kd < 7.5) { float f = fract(uTime * (0.3 + ph * 0.35) + ph); p.y += f * s; p.x += sin(uTime * 2.0 + ph * 20.0) * 0.35 * f; p.z += cos(uTime * 1.7 + ph * 13.0) * 0.35 * f; b = 1.5 * (1.0 - f) * (1.0 - f); }',
        '  else { float w = 0.5 + 0.5 * sin(dot(p.xz, vec2(0.083, 0.057)) - uTime * 0.30 + ph * 1.9); float fl = pow(max(0.0, sin(uTime * (0.16 + ph * 0.38) + ph * 83.0)), 28.0); tw = max(pow(w, 9.0) * 0.85, fl); b = 0.10 + 1.55 * tw; }',
        '  float t0 = uOnT - aEx.y; float on = uOn * smoothstep(0.0, 0.8, t0); b += 0.9 * exp(-max(t0, 0.0) * 2.2) * step(0.0, t0);',
        '  vec4 mv = modelViewMatrix * vec4(p, 1.0); float d = max(-mv.z, 0.1);',
        '  float px = sz * uScale / d;',
        '  vA = on * clamp(px / uMinPx, 0.5, 1.0) * clamp(aEx.x * uScale / d / uMinPx, (kd > 4.5 && kd < 5.5) ? 0.45 : 0.15, 1.0) * ((kd > 4.5 && kd < 5.5) || aEx.x > 2.0 ? 1.0 : mix(1.0, uFar, smoothstep(250.0, 1300.0, d)));   // 遠くでは 重なって明るくなりすぎないように(天の川と まばらな星は そのまま)',
        '  gl_PointSize = clamp(px * 3.2 * (1.0 + tw * 1.8), uMinPx, uMaxPx * (kd > 7.5 ? 0.34 : 1.0)); vTw = tw; vK = clamp((gl_PointSize - uMinPx) / (5.0 * uMinPx), 0.0, 1.0);',
        '  vCol = aCol * b * uBright; vFog = smoothstep(uFogN, uFogF, d) * 0.55;',
        '  gl_Position = projectionMatrix * mv;',
        '}'].join('\n'),
      fragmentShader: [
        'uniform vec3 uFogC; varying vec3 vCol; varying float vA; varying float vFog; varying float vK; varying float vTw;',
        'void main(){',
        '  vec2 q = gl_PointCoord * 2.0 - 1.0; float r2 = dot(q, q); if (r2 > 1.0) discard;',
        '  float core = exp(-r2 * mix(1.2, 22.0, vK)), halo = exp(-r2 * mix(1.0, 4.5, vK)) * 0.32 * (1.0 - r2);',
        '  float cr = (exp(-abs(q.x) * 20.0) * exp(-abs(q.y) * 2.6) + exp(-abs(q.y) * 20.0) * exp(-abs(q.x) * 2.6)) * vTw * (1.0 - r2);',
        '  vec3 c = vCol * halo + mix(vCol, vec3(1.0), 0.2) * core * 0.95 + mix(vCol, vec3(1.0), 0.5) * cr * 0.85;',
        '  c = mix(c, uFogC * (core + halo + cr), vFog);',
        '  gl_FragColor = vec4(c * vA * 1.25, 1.0);',
        '}'].join('\n')
    });
  }
  var PMAT = null, WA = null;
  function makePoints(b) {
    var gg = new THREE.BufferGeometry();
    gg.setAttribute('position', new THREE.Float32BufferAttribute(b.p, 3));
    gg.setAttribute('aCol', new THREE.Float32BufferAttribute(b.c, 3));
    gg.setAttribute('aInf', new THREE.Float32BufferAttribute(b.i, 4));
    gg.setAttribute('aEx', new THREE.Float32BufferAttribute(b.e, 2));
    gg.computeBoundingSphere(); if (gg.boundingSphere) gg.boundingSphere.radius += 8;
    var pt = new THREE.Points(gg, PMAT); pt.visible = false; pt.renderOrder = 5; PTS.push(pt); NB += b.p.length / 3;
    return pt;
  }

  // ================= 組み立て =================
  function buildAll() {
    _v = new THREE.Vector3(); _n = new THREE.Vector3(); _m3 = new THREE.Matrix3(); _q = new THREE.Quaternion(); _e = new THREE.Euler(); _s = new THREE.Vector3(); _p = new THREE.Vector3(); UPV = new THREE.Vector3(0, 1, 0);
    initColors();
    KINDS = { 'ツリー': bTree, '小屋': bHut, 'アーチ': bArch, 'トンネル': bTunnel, 'カーテン': bCurtain, 'ひも': bString, '放射のひも': bRadial, 'ひもの道': bStringPath, '天井': bCanopy,
      'つり飾り': bHang, 'リース': bWreath, '建物の飾り': bBuildings, '家のふち': bRoofline,'メリーゴーラウンド': bCarousel, 'トナカイ': bDeer, '雪だるま': bSnowman, 'プレゼント': bGifts,
      'ランタン': bLantern, '浮かぶランタン': bFloat, '行灯': bAndon, 'じゅうたん': bCarpet, '星ちらし': bScatter,'光の彫刻': bSculpt, 'たき火': bFire, '光の文字': bText, '並べる': bRepeat };
    WA = window.OBRA_KAZARI_WA ? window.OBRA_KAZARI_WA({ THREE: THREE, H: H, g: g, lerp: lerp, clamp: clamp, L: L, ang: ang, hz: hz, gz: gz, M: M, ML: ML, wP: wP, geo: geo, beam: beam, bulb: bulb, strand: strand, catPts: catPts, cycle: cycle, block: block,
      col: col, cols: cols, mulc: mulc, C0: C0, rr: function () { return rr(); }, tick: function (f) { TICKS.push(f); }, glow: function (m, k, always) { m.userData.always = always || 0; H.glow(m, k); GLOWM.push(m); return m; }, tri: function (n) { TRI += n; } }) : null;
    if (WA) for (var wk in WA.kinds) KINDS[wk] = WA.kinds[wk];
    ROOT = new THREE.Group(); ROOT.name = 'shima-kazari'; H.scene.add(ROOT);
    PMAT = makeMat();
    var matS = new THREE.MeshLambertMaterial({ vertexColors: true });
    function glowMat(k, always) {
      var m = new THREE.MeshLambertMaterial({ vertexColors: true, emissive: 0xffffff, emissiveIntensity: 0 });
      m.onBeforeCompile = function (sh) { sh.fragmentShader = sh.fragmentShader.replace('vec3 totalEmissiveRadiance = emissive;', 'vec3 totalEmissiveRadiance = emissive * vColor.rgb;'); };
      m.customProgramCacheKey = function () { return 'shima-glow'; };
      m.userData.always = always || 0; H.glow(m, k); GLOWM.push(m); return m;
    }
    var matG = glowMat(0.8), matD = glowMat(0.22), matL = new THREE.LineBasicMaterial({ vertexColors: true, fog: true });
    var big = g(CFG['電球'], '遅れ', 1.6);
    (CFG['イベント'] || []).forEach(function (ev, ei) {
      if (ev['使う'] === false || !inDays(ev['から'], ev['まで'])) return;
      var EG = new THREE.Group(); EG.name = ev['名前']; ROOT.add(EG);
      var B = { s: new Bd(), g: new Bd(), d: new Bd(), l: new Ln(), matS: matS, matD: matD, bd: {} };
      cur = new BL(); EVC = ev['中心'] || [0, 0]; EVD = rr() * big;
      var tri0 = TRI, nb0 = NB;
      (ev['飾り'] || []).forEach(function (it) { var kf = typeof it['から'] === 'string' ? it['から'] : it['この日から'], kt = typeof it['まで'] === 'string' ? it['まで'] : it['この日まで']; if ((kf || kt) && !inDays(kf, kt)) return; var f = KINDS[it['種類']]; if (!f) { console.warn('知らない飾り', it['種類']); return; } try { f(it, B, EG); } catch (e) { console.error('飾り', ev['名前'], it['種類'], e); } });
      B.s.mesh(matS, EG); B.g.mesh(matG, EG); B.d.mesh(matD, EG);
      if (WA) WA.flush(B, EG);
      if (B.l.p.length) { var lg = new THREE.BufferGeometry(); lg.setAttribute('position', new THREE.Float32BufferAttribute(B.l.p, 3)); lg.setAttribute('color', new THREE.Float32BufferAttribute(B.l.c, 3)); EG.add(new THREE.LineSegments(lg, matL)); }
      if (cur.p.length) EG.add(makePoints(cur));
      EVS.push({ name: ev['名前'], hint: ev['ヒント'], c: ev['中心'], r: g(ev, '半径', 40), tri: Math.round(TRI - tri0), bulbs: NB - nb0 });
    });
    if (CFG['天の川'] && CFG['天の川']['使う'] !== false) { var MG = new THREE.Group(); MG.name = '天の川'; ROOT.add(MG); var t1 = TRI, n1 = NB; bMilky(CFG['天の川'], MG); EVS.push({ name: '天の川', hint: CFG['天の川']['ヒント'], c: null, tri: Math.round(TRI - t1), bulbs: NB - n1, path: CFG['天の川']['点'], r: g(CFG['天の川'], '幅', 36) }); }
    S.events = EVS;
  }

  // ================= 夜・動き =================
  var lastNow = 0, tmpV = null, hintT = 0, inside = '', manual = null;
  function night(n) {
    NIGHT = n; if (!U) return;
    var on = n < 0.3 ? 0 : n, was = U.uOn.value;
    U.uOn.value = on; PTS.forEach(function (p) { p.visible = on > 0; });
    GLOWM.forEach(function (m) { m.emissiveIntensity = Math.max(m.userData.always || 0, m.userData.k * n); });
    if (on > 0 && was === 0) U.uOnT.value = 0;          // 点灯式
  }
  function nearPath(P, x, y, r) { for (var i = 1; i < P.length; i++) { var a = P[i - 1], b = P[i], vx = b[0] - a[0], vy = b[1] - a[1], t = clamp(((x - a[0]) * vx + (y - a[1]) * vy) / (vx * vx + vy * vy), 0, 1); if (Math.hypot(x - a[0] - vx * t, y - a[1] - vy * t) < r) return true; } return false; }
  function tick(dt) {
    K.check(dt || 0.016);
    if (!built || !U) return;
    var now = performance.now() / 1000; dt = lastNow ? Math.min(1.0, Math.max(0, now - lastNow)) : (dt || 0.016); lastNow = now;
    if (manual) { U.uTime.value = manual.t; U.uOnT.value = manual.on; } else { U.uTime.value += dt; if (U.uOn.value > 0) U.uOnT.value += dt; }
    for (var i = 0; i < TICKS.length; i++) TICKS[i](dt);
    var on = U.uOn.value;
    MILK.forEach(function (q) { q[0].uniforms ? (q[0].uniforms.uA.value = on * q[1] * Math.min(1, U.uOnT.value / 6)) : (q[0].opacity = on * q[1]); });
    if (on > 0) {
      if (!tmpV) tmpV = new THREE.Vector2();
      H.renderer.getDrawingBufferSize(tmpV); U.uScale.value = tmpV.y / (2 * Math.tan(H.camera.fov * Math.PI / 360));
      var pr = H.renderer.getPixelRatio(); U.uMinPx.value = 1.8 * pr; U.uMaxPx.value = 64 * pr;
      var f = H.scene.fog; if (f && f.color) { U.uFogC.value.copy(f.color); U.uFogN.value = f.near; U.uFogF.value = f.far; }
    }
    hintT += dt;
    if (hintT > 0.6 && H.getPos && H.hint) {
      hintT = 0; var p = H.getPos(), where = '';
      var ugd = p && H.hTerrain ? p.g < H.hTerrain(p.x, p.y) - 3 : false;      // 2026-12-04 地下(鍾乳洞)では 地上の飾りの案内を出さない
      if (p && p.view === 'walk' && !ugd) for (i = 0; i < EVS.length; i++) { var e = EVS[i]; if (!e.hint) continue; if (e.c ? Math.hypot(p.x - e.c[0], p.y - e.c[1]) < e.r : nearPath(e.path, p.x, p.y, e.r)) { where = e.name; if (where !== inside) H.hint(e.hint); break; } }
      inside = where;
    }
  }

  var P = { name: 'shima_xmas' };
  P.build = function (h) { H = h; THREE = h.THREE; tryBuild(); };
  P.night = function (n) { night(n); };
  P.tick = function (dt) { try { tick(dt); } catch (e) { console.error('島じゅうの飾り tick', e); built = false; } };
  P.walk = function (x, y, gg) { return OBS.length ? walk(x, y, gg) : null; };
  P.obsNear = function (x, y, r) { return OBS.filter(function (o) { return Math.hypot(o.x - x, o.y - y) < (r || 6); }).map(function (o) { return [+o.x.toFixed(2), +o.y.toFixed(2), o.r || [o.hw, o.hd], o.k || '']; }); };   // 確かめ用
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push(P);
  // 確かめ用
  window.OBRA_shima = {
    info: function () { return { ok: S.ok, kazari: S.kazari, bulbs: NB, tri: Math.round(TRI), ms: S.ms, places: EVS.map(function (e) { return [e.name, e.tri, e.bulbs]; }) }; },
    events: function () { return EVS; }, root: function () { return ROOT; },
    show: function (v) { if (ROOT) ROOT.visible = !!v; },
    dbg: function (t, on) { manual = t === null || t === undefined ? null : { t: t, on: on === undefined ? 99 : on }; },
    walk: walk
  };
})();
