/* オブラ・エテルナ 区画読みこみ係(くかく よみこみ がかり)── 2026-12-01
   ノブさん「スマホ、とくに iPhone で、重い3Dを自由に扱える仕組みを先に作りたい。見た目はむしろ良く、重さは軽く」
   設計書: kimari/shikumi_sekkei.md(柱1 焼きこみ・柱2 区画読みこみ・柱3 記憶の予算係)

   しくみ
   ・島を ます目(区画)に分ける。ふつうは 128m 四方。家が ぎっしりの町は 組ごとに 64m に割れる(目録の masu)。
     区画の番号 = floor(x / ます), floor(y / ます)。x=東・y=北(m)。
   ・区画ごとに 細かさを3つ持つ。d=0 近く用(いちばん細かい)・d=1 中くらい・d=2 遠く用(軽い箱)。
     いつも どれか1つだけを見せる。
   ・遠く用(d=2)は 最初に まとめて読んで ずっと持つ → 遠くの景色は 消えない。
     遠く用の家は 組ぜんぶで 1つの物(1回で描ける)。細かい形を見せている区画の分だけ 描かない。地面や道など「いつも持つ物」も 同じファイルに入る。
   ・近づいたら d=1、もっと近づいたら d=0 を読みこみ、「読み終わってから」切りかえる(穴があく瞬間を作らない)。
     離れたら 片づける(geometry.dispose)。行ったり来たりで ばたつかないよう、切りかえの距離に 余裕をつける。
     d=1 は とても小さいので、d=0 を見せている間も かくして持っておく(離れるとき 読み直さない)。
   ・記憶の予算係: 読みこんだ形の量(バイト)を数え、予算をこえそうなら 遠い区画から d=0→d=1→d=2 に落とす。
     読みこむ前に かならず「いま持っている量+これから読む量 ≦ 予算」を確かめる → 予算の中で 止まり続ける。
   ・読みこみは 近い順・同時に2つまで。
   ・形のファイルは 正しい GLB(glTF 2.0・KHR_mesh_quantization)。焼きこむ道具 dougu/yaki/yaki.py が作る。
     ここでは 自前の小さな読み手で読む(自分が書いた決まった形だけ)。読んだデータの上に そのまま 型つき配列をのせ(写しを作らない)、
     描く側(GPU)に渡したら 手元は捨てる。

   使い方(組 = ひとまとまりの場所。たとえば 地中海の町)
     OBRA_kukaku.hajimeru({ name: 'med', base: 'yaki/med/', materials: { wall: 材料, ... },
                            tashikame: function (目録) { return 並びが同じなら true; },
                            yosan: { tei: 2.5, chu: 4, kou: 8 },          // 記憶の予算(MB)。端末の等級ごと
                            kage: { ground: [false, true] },               // 材料ごとの [影を落とす, 影を受ける](書かなければ 両方 true)
                            fallback: function (理由) { 今までどおり ページで組み立てる; } });
     ・?kukaku=0 のとき・目録が読めないとき・並びが ちがうとき は fallback が呼ばれる(まっ白にしない)。
   アドレスの後ろ
     ?kukaku=0          新しい仕組みを使わない(くらべる試し用)
     ?tokyu=tei|chu|kou 端末の等級(低・中・高)。書かなければ かるいモード(スマホ)は 低、ちがえば 高
     ?yosan=<MB>        予算を 手で決める(試し用)
   確かめ用: OBRA_kukaku.info() → { sets: { med: { kukaku, d0, d1, d2, bytes, yosan, yomikomi, tokyu, ... } } }

   three.js r187・ES5。座標: データは x=東・y=北。three.js では (x, 高さ, -y)。古い iPhone でも動くよう、新しい書き方は使わない。 */
(function () {
  'use strict';
  // 形のファイルを読む。ふつうは .glb を そのまま。目録に "b64": true があれば、文字に直した写し(<名前>.txt・base64)を読んで 元にもどす
  //   (2026-12-01: 限定公開のページの置き場は .glb を置けないので、島の地形 terrain.b64.txt と同じやり方で置く。dougu/art_b64.py が作る)
  function yomuBuf(S, file, hash, msg) {
    var url = S.base + file + (S.b64 ? '.txt' : '') + '?h=' + (hash || '');
    return fetch(url).then(function (r) {
      if (!r.ok) throw new Error(msg + ' ' + r.status);
      if (!S.b64) return r.arrayBuffer();
      return r.text().then(function (t) { var bin = atob(t.replace(/\s+/g, '')), n = bin.length, u8 = new Uint8Array(n); for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i); return u8.buffer; });
    });
  }
  var H = null, THREE = null, SETS = [], frame = 0;
  var QS = (function () { var o = {}; (location.search || '').replace(/^\?/, '').split('&').forEach(function (kv) { var a = kv.split('='); if (a[0]) o[decodeURIComponent(a[0])] = decodeURIComponent(a[1] || ''); }); return o; })();
  // 細かさを切りかえる距離(m): near より近い = d0、mid より近い = d1、それより遠い = d2
  var TOKYU = { tei: { near: 110, mid: 350 }, chu: { near: 150, mid: 500 }, kou: { near: 220, mid: 800 } };
  var YOYUU = 1.15, YOYUU_M = 6;      // 粗くするほうは この分だけ 遠くまで待つ(ばたつき止め)
  var DOUJI = 2;                      // 同時に読むファイルの数
  var HAN = 1;                        // 目録の版(合わない目録は使わない)

  function tokyu() {
    if (TOKYU[QS.tokyu]) return QS.tokyu;
    try { return (window.__obra && __obra.karui && __obra.karui()) ? 'tei' : 'kou'; } catch (e) { return 'kou'; }
  }
  function on() { return QS.kukaku !== '0' && !!window.fetch && typeof Uint16Array !== 'undefined'; }

  // ---------- GLB の読み手(自分が書いた形だけ) ----------
  //   点の位置 = 符号なし16ビット×3(+すき間1つ = 8バイト)・色 = 8ビット×4・模様の位置 = 16ビット×2(1/uvq が 模様1枚)・索引 = 16 か 32ビット
  //   返すもの: [{ name: 区画の名前, t: [位置], s: 倍率, parts: [{ mat: 材料の名前, geo: BufferGeometry, tri: 三角形の数, bytes: 描く側に置く量 }] }]
  function yomu(buf) {
    var dv = new DataView(buf);
    if (dv.getUint32(0, true) !== 0x46546C67 || dv.getUint32(4, true) !== 2) throw new Error('GLB ではない');
    var jl = dv.getUint32(12, true); if (dv.getUint32(16, true) !== 0x4E4F534A) throw new Error('GLB: JSON がない');
    var u8 = new Uint8Array(buf, 20, jl), str = '', i;
    for (i = 0; i < jl; i += 4096) str += String.fromCharCode.apply(null, u8.subarray(i, Math.min(jl, i + 4096)));
    var J = JSON.parse(str), b0 = 20 + jl;
    if (dv.getUint32(b0 + 4, true) !== 0x004E4942) throw new Error('GLB: BIN がない');
    var bin = b0 + 8, out = [];
    function view(ai, Type, per) {
      var a = J.accessors[ai], v = J.bufferViews[a.bufferView];
      return new Type(buf, bin + (v.byteOffset || 0) + (a.byteOffset || 0), a.count * per);
    }
    (J.nodes || []).forEach(function (nd) {
      if (nd.mesh === undefined) return;
      var o = { name: nd.name || '', t: nd.translation || [0, 0, 0], s: (nd.scale || [1, 1, 1])[0], parts: [] };
      J.meshes[nd.mesh].primitives.forEach(function (pr) {
        var g = new THREE.BufferGeometry(), A = pr.attributes, pa = J.accessors[A.POSITION], bytes = 0, at;
        if (pa.componentType !== 5123) throw new Error('GLB: 位置の型がちがう');
        at = new THREE.BufferAttribute(view(A.POSITION, Uint16Array, 4), 4, false); g.setAttribute('position', at); bytes += at.array.byteLength;
        if (A.COLOR_0 !== undefined) { at = new THREE.BufferAttribute(view(A.COLOR_0, Uint8Array, 4), 4, true); g.setAttribute('color', at); bytes += at.array.byteLength; }
        if (A.TEXCOORD_0 !== undefined) { at = new THREE.BufferAttribute(view(A.TEXCOORD_0, Int16Array, 2), 2, false); g.setAttribute('uv', at); bytes += at.array.byteLength; }
        var ia = J.accessors[pr.indices];
        at = new THREE.BufferAttribute(view(pr.indices, ia.componentType === 5125 ? Uint32Array : Uint16Array, 1), 1); g.setIndex(at); bytes += at.array.byteLength;
        // まわりの箱と球は 目録の最小・最大から(データを なめない)
        var mn = new THREE.Vector3(pa.min[0], pa.min[1], pa.min[2]), mx = new THREE.Vector3(pa.max[0], pa.max[1], pa.max[2]);
        g.boundingBox = new THREE.Box3(mn, mx);
        g.boundingSphere = new THREE.Sphere(mn.clone().add(mx).multiplyScalar(0.5), mn.distanceTo(mx) / 2 + 1);
        g.userData.keep = true;
        o.parts.push({ mat: J.materials[pr.material].name, geo: g, tri: ia.count / 3, bytes: bytes });
      });
      out.push(o);
    });
    return out;
  }
  // 描く側(GPU)に渡したら 手元の写しを捨てる(記憶の帳簿 __obra.memo が数えられるよう 大きさだけ残す)
  function suteru() { if (this.array) { this.__bytes = this.array.byteLength; this.array = null; } }
  function meshOf(S, nd, d) {
    var list = [];
    nd.parts.forEach(function (p) {
      var mat = S.materials[p.mat]; if (!mat) { console.warn('区画: 材料がない', p.mat); p.geo.dispose(); return; }
      var g = p.geo, k;
      for (k in g.attributes) { g.attributes[k].__bytes = g.attributes[k].array.byteLength; g.attributes[k].onUpload(suteru); }
      g.index.__bytes = g.index.array.byteLength; g.index.onUpload(suteru);
      var m = new THREE.Mesh(g, mat), kg = (S.kage && S.kage[p.mat]) || [true, true];
      m.position.set(nd.t[0], nd.t[1], nd.t[2]); m.scale.set(nd.s, nd.s, nd.s); m.updateMatrix(); m.matrixAutoUpdate = false; m.updateMatrixWorld(true);
      m.castShadow = kg[0]; m.receiveShadow = kg[1]; m.visible = false;
      m.userData.kukaku = S.name; m.userData.k = nd.name; m.userData.d = d; m.userData.bu = '区画(' + S.name + ')'; m.userData.hosoNo = true; m.userData.bytes = p.bytes; m.userData.tri = p.tri;
      H.scene.add(m); list.push(m);
    });
    return list;
  }
  function kesu(list) { if (!list) return; list.forEach(function (m) { H.scene.remove(m); m.geometry.dispose(); }); }
  function miseru(list, v) { if (list) list.forEach(function (m) { m.visible = v; }); }

  // ---------- 組を始める ----------
  function hajimeru(S, host) {
    if (host && !H) { H = host; THREE = host.THREE; }
    S.state = 'junbi'; S.cells = []; S.held = 0; S.nload = 0; S.riyuu = ''; S.otoshi = 0; S.kiroku = { yomi: 0, kirikae: 0, shippai: 0, saidai: 0 };
    SETS.push(S);
    function dame(why) {
      if (S.state === 'fallback') return;
      S.state = 'fallback'; S.riyuu = why; console.warn('区画(' + S.name + '): 前もって作った形を使わず、ページで組み立てます ── ' + why);
      S.cells.forEach(function (c) { kesu(c.m[0]); kesu(c.m[1]); }); kesu(S.itsumo); S.itsumo = null; if (S.tooku) kesu([S.tooku]); S.tooku = null; S.cells = []; S.held = 0;
      try { S.fallback(why); } catch (e) { console.error(e); }
    }
    S.dame = dame;
    if (!on()) { dame(QS.kukaku === '0' ? '?kukaku=0' : 'このブラウザでは使えない'); return S; }
    fetch(S.base + 'mokuroku.json?t=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('目録が読めない(' + r.status + ')'); return r.json(); }).then(function (M) {
      if (M.han !== HAN) throw new Error('目録の版がちがう');
      if (S.tashikame && !S.tashikame(M)) throw new Error('並びが 焼きこんだ時と ちがう(焼き直しが要る: dougu/yaki/yaki.py)');
      S.M = M; S.masu = M.masu || 128;
      S.b64 = M.b64 === true;
      return yomuBuf(S, M.d2.file, M.d2.hash, '遠く用の形が読めない');
    }).then(function (buf) {
      if (S.state !== 'junbi') return;
      var nodes = yomu(buf), byName = {}, maxG1 = 0;
      nodes.forEach(function (n) { byName[n.name] = n; });
      S.M.kukaku.forEach(function (k) {
        var c = { k: k.k, box: new THREE.Box3(new THREE.Vector3(k.box[0], k.box[1], k.box[2]), new THREE.Vector3(k.box[3], k.box[4], k.box[5])), f: [k.d0, k.d1], g: [k.d0 ? k.d0.gpu : 0, k.d1 ? k.d1.gpu : 0],
          m: [null, null], cur: 2, want: 2, plan: 2, loading: -1, dist: 1e9, miss: [0, 0], wait: [0, 0] };
        c.r2 = k.d2 ? [k.d2.start, k.d2.count] : null;
        if (c.g[1] > maxG1) maxG1 = c.g[1];
        S.cells.push(c);
      });
      // 区画の名前でない物(地面や道など)は「いつも持つ・いつも見せる」物
      //   遠く用の家は 町ぜんぶで 1つの物(1回で描ける)。区画ごとの 索引の範囲(目録の d2.start / count)で、見せる所だけ描く
      S.itsumo = []; S.tooku = null;
      var mt = S.M.d2.matome;
      Object.keys(byName).forEach(function (nm) {
        var l = meshOf(S, byName[nm], 2); miseru(l, true);
        if (mt && nm === mt.node && l.length === 1) { S.tooku = l[0]; S.tooku.material = [S.tooku.material]; } else S.itsumo = S.itsumo.concat(l);
      });
      d2kousin(S);
      // 遠く用のファイルの中身は ずっと持つ(予算の土台)
      S.base2 = S.M.d2.gpu; S.held = S.base2; S.yoyuu = maxG1 * DOUJI; S.state = 'ok';
      if (S.onReady) { try { S.onReady(S.M); } catch (e) { console.error(e); } }
    }).catch(function (e) { dame(String(e && e.message || e)); });
    return S;
  }

  // ---------- 予算 ----------
  function yosanOf(S) {
    var mb = parseFloat(QS.yosan);
    if (!(mb > 0)) { var y = S.yosan || {}; mb = y[tokyu()] || y.kou || 24; }
    return mb * 1e6;
  }
  function boxDist(b, p) {
    var dx = Math.max(b.min.x - p.x, 0, p.x - b.max.x), dy = Math.max(b.min.y - p.y, 0, p.y - b.max.y), dz = Math.max(b.min.z - p.z, 0, p.z - b.max.z);
    return Math.sqrt(dx * dx + dy * dy + dz * dz);
  }
  function lv(d, near, mid) { return d < near ? 0 : (d < mid ? 1 : 2); }
  // 区画 c を 細かさ d に切りかえる(d の形は もう読んである)。ほかの細かさは 片づける(遠く用は かくすだけ)
  //   中くらい(d1)は とても小さいので、近く用(d0)を見せている間も かくして持っておく → 離れるときに 読み直さず すぐ もどせる
  function kirikae(S, c, d) {
    if (c.cur === d) return;
    function suteru2(k) { if (c.m[k]) { kesu(c.m[k]); c.m[k] = null; S.held -= c.g[k]; } }
    if (d === 0) { miseru(c.m[0], true); miseru(c.m[1], false); }
    else if (d === 1) { miseru(c.m[1], true); suteru2(0); }
    else { suteru2(0); suteru2(1); }
    c.cur = d; S.kiroku.kirikae++;
    d2kousin(S);
  }
  // 遠く用(町ぜんぶで1つの物)の 描く範囲を 作り直す: いま遠く用を見せる区画の分だけ。となりあう範囲は つなぐ(描く回数が へる)
  function d2kousin(S) {
    var m = S.tooku; if (!m) return;
    var g = m.geometry, rs = [], i, a = -1, n = 0;
    S.cells.forEach(function (c) { if (c.r2 && c.cur === 2) rs.push(c.r2); });
    rs.sort(function (p, q) { return p[0] - q[0]; });
    g.clearGroups();
    for (i = 0; i < rs.length; i++) { if (n && rs[i][0] === a + n) n += rs[i][1]; else { if (n) g.addGroup(a, n, 0); a = rs[i][0]; n = rs[i][1]; } }
    if (n) g.addGroup(a, n, 0);
    m.visible = g.groups.length > 0;
  }
  function yomikomi(S, c, d) {
    var f = c.f[d]; if (!f) return;
    c.loading = d; S.nload++; S.held += c.g[d]; S.kiroku.yomi++;
    if (S.held > S.kiroku.saidai) S.kiroku.saidai = S.held;
    yomuBuf(S, f.file, f.hash, f.file).then(function (buf) {
      c.loading = -1; S.nload--;
      if (S.state !== 'ok') return;
      // 読んでいる間に もう要らなくなった(遠ざかった・予算が変わった)ら 使わずに捨てる。
      //   中くらいは、近く用へ行く とちゅう(遠く用 → 中くらい → 近く用)でも 使う
      if (c.cur === d || c.m[d] || !(c.plan === d || (d === 1 && c.plan === 0 && c.cur === 2))) { S.held -= c.g[d]; return; }
      var nodes = yomu(buf), list = [];
      nodes.forEach(function (n) { list = list.concat(meshOf(S, n, d)); });
      c.m[d] = list; kirikae(S, c, d);
    }).catch(function (e) {
      c.loading = -1; S.nload--; S.held -= c.g[d]; S.kiroku.shippai++;
      c.miss[d]++; c.wait[d] = Date.now() + 8000 * c.miss[d];      // 読めなかったら 今の細かさのまま。少し待って やり直す
      console.warn('区画(' + S.name + '): 読めない', String(e && e.message || e));
    });
  }
  function mawasu(S) {
    if (S.state !== 'ok') return;
    var cam = H.camera.position, T = TOKYU[tokyu()], yosan = yosanOf(S), cap = yosan - S.yoyuu, now = Date.now(), i, c;
    var order = S.cells.slice();
    for (i = 0; i < order.length; i++) {
      c = order[i]; c.dist = boxDist(c.box, cam);
      var fine = lv(c.dist, T.near, T.mid), coarse = lv(c.dist, T.near * YOYUU + YOYUU_M, T.mid * YOYUU + YOYUU_M);
      if (fine < c.want) c.want = fine; else if (coarse > c.want) c.want = coarse;
      // 予算の順番も ばたつかないよう、いま細かい区画を 少しだけ ひいきする
      c.key = c.dist - (c.cur === 0 ? 10 : 0);
    }
    order.sort(function (a, b) { return a.key - b.key; });
    // 予算の割りふり(近い順に 入るだけ)。3回に分ける:
    //   あ) まず 近く(near の 1.6 倍まで)の区画に 中くらい(d1)を 配る … 近くに のっぺりした箱(d2)を 見せないため
    //   い) 次に いちばん近い区画から 近く用(d0)に 上げる
    //   う) のこりで 遠めの区画に 中くらい(d1)を 配る
    //   え) 下に説明
    var used = S.base2, oto = 0, mamoru = T.near * 1.6;
    for (i = 0; i < order.length; i++) { c = order[i]; c.plan = 2; if (c.want <= 1 && c.dist < mamoru && c.f[1] && used + c.g[1] <= cap) { c.plan = 1; used += c.g[1]; } }
    for (i = 0; i < order.length; i++) {
      c = order[i]; if (c.want !== 0 || !c.f[0] || c.plan !== 1) continue;
      // 近く用にしても 中くらいは 持ったまま(上の説明)なので、近く用の分だけ 足す
      if (used + c.g[0] <= cap) { c.plan = 0; used += c.g[0]; }
    }
    for (i = 0; i < order.length; i++) { c = order[i]; if (c.plan === 2 && c.want <= 1 && c.f[1] && used + c.g[1] <= cap) { c.plan = 1; used += c.g[1]; } }
    //   え) それでも 予算が あまっていれば(空から ながめている時など)、決まりの距離(mid)より遠い区画も 中くらいに(mid の 2.5 倍まで)
    //       → スマホでも 遠くの家に 窓が見える。町の中を歩いている時は 近く用が 予算を使うので、遠くは 軽い箱のまま
    for (i = 0; i < order.length; i++) { c = order[i]; if (c.plan === 2 && c.f[1] && c.dist < T.mid * (c.cur === 1 ? 2.7 : 2.5) && used + c.g[1] <= cap) { c.plan = 1; used += c.g[1]; } }
    for (i = 0; i < order.length; i++) if (order[i].plan > order[i].want) oto++;      // 予算のせいで 細かくできなかった区画の数
    S.otoshi = oto;
    // 1) 遠く用に落とす(すぐできる・記憶があく)
    for (i = order.length - 1; i >= 0; i--) { c = order[i]; if (c.plan === 2 && c.cur !== 2 && c.loading < 0) kirikae(S, c, 2); }
    // 2) 近く用 → 中くらい(中くらいを読んでから切りかえる。読む余地がなければ 遠く用に落としてから)
    for (i = order.length - 1; i >= 0; i--) {
      c = order[i];
      if (c.plan === 1 && c.cur === 0 && c.loading < 0) {
        if (c.m[1]) kirikae(S, c, 1);
        else if (now < c.wait[1]) continue;
        else if (S.held + c.g[1] <= yosan) { if (S.nload < DOUJI) yomikomi(S, c, 1); }
        else kirikae(S, c, 2);
      }
    }
    // 3) 細かくする(近い順)。1段ずつ: 遠く用 → 中くらい(小さいので すぐ読める)→ 近く用
    for (i = 0; i < order.length && S.nload < DOUJI; i++) {
      c = order[i]; if (c.plan >= c.cur || c.loading >= 0) continue;
      var d = c.cur - 1;
      if (d === 0 && !c.f[0]) continue;
      if (now >= c.wait[d] && S.held + c.g[d] <= yosan) yomikomi(S, c, d);
    }
  }
  function infoOf(S, kuwashiku) {
    var n = [0, 0, 0], o;
    S.cells.forEach(function (c) { n[c.cur]++; });
    o = { kukaku: S.cells.length, d0: n[0], d1: n[1], d2: n[2], bytes: S.held, yosan: S.state === 'ok' ? yosanOf(S) : 0, yomikomi: S.nload, tokyu: tokyu(), state: S.state, riyuu: S.riyuu, masu: S.masu || 0, base: S.base2 || 0, otoshi: S.otoshi, kiroku: S.kiroku };
    if (S.state === 'ok') { o.ochitsuita = S.nload === 0 && S.cells.every(function (c) { return c.cur === c.plan; }); }
    // くわしく: 区画ごとに [名前, いまの細かさ, 予定, 距離, 近く用が見えているか, 中くらいが見えているか, 遠く用が描かれているか](本当に描いている物を見る)
    if (kuwashiku) {
      var gr = S.tooku && S.tooku.visible ? S.tooku.geometry.groups : [];
      o.cells = S.cells.map(function (c) {
        function mieru(l) { return l && l.length && l[0].visible ? 1 : 0; }
        var v2 = c.r2 ? (gr.some(function (q) { return q.start <= c.r2[0] && c.r2[0] + c.r2[1] <= q.start + q.count; }) ? 1 : 0) : (c.cur === 2 ? 1 : 0);
        return [c.k, c.cur, c.plan, Math.round(c.dist), mieru(c.m[0]), mieru(c.m[1]), v2];
      });
      o.d2kai = gr.length;
    }
    return o;
  }

  window.OBRA_kukaku = {
    MASU: 128, on: on, tokyu: tokyu, hajimeru: hajimeru, yomu: yomu,
    key: function (x, y, masu) { masu = masu || 128; return Math.floor(x / masu) + '_' + Math.floor(y / masu); },
    info: function (kuwashiku) { var o = { sets: {} }; SETS.forEach(function (S) { o.sets[S.name] = infoOf(S, kuwashiku); }); return o; }
  };
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: '区画読みこみ係',
    build: function (host) { H = host; THREE = host.THREE; },
    tick: function () { if (!H) return; if ((++frame % 6) !== 0) return; for (var i = 0; i < SETS.length; i++) { try { mawasu(SETS[i]); } catch (e) { console.error('区画', e); } } },
    info: function () { return window.OBRA_kukaku.info(); }
  });
})();
