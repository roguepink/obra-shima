/* nakama: ほかの人が見える島(2026-12-19 第1版。設計図 docs/nakama_sekkei.md)
   ノブさん「他の人が見えるような仕組みにしたい。簡単なアバターで良い」「ニックネームは自分で決めたい。個人情報を入れないルールを守れば、多少チャットできてもいい」
   ・集まり場(サーバー): server/nakama/(Cloudflare Workers + Durable Objects・WebSocket)。位置・名前・言葉を 配るだけで、何も保存しない
   ・自分の名前(10文字まで)と見た目(体の色12・髪6・帽子5)は この端末にだけ覚える。チャット(40文字まで)・スタンプ8種は どこにも保存しない
   ・言葉の見張り: nakama_mihari.js(サーバーと同じもの)。名前は通さない・チャットは ＊＊＊ に
   ・ほかの人の形: 島の住民(hito.js)と同じ「やわらかい人形」。全員を 1つの形にまとめ、1回で描く(人がいるとき +1回・いないとき +0)
     歩く足・腕のふり・向き・はねる・手をふる は、形を作り直さずに 描く側(シェーダー)で動かす
   ・名前の札・ふきだしは 画面の文字(HTML)で重ねる(描く回数は ふえない)
   ・届いた位置の間を なめらかにつなぐ(少し遅らせて 2つの位置の間を描く)
   ・つながらないとき・サーバーが止まっているときは、ひとりの島のまま ふつうに動く
   ・?satsuei=1(撮影モード)・?nakama=0 では 何もしない(つながない・何も出さない)
   ・大将だけ: アドレスに ?taishou=1 → 合言葉の欄が出る(合言葉は この端末の このタブの間だけ覚える)→ 一覧に「島から出す」 */
(function () {
  'use strict';
  var QS = location.search || '';
  if (/[?&]nakama=0/.test(QS) || /[?&]satsuei=1/.test(QS)) return;
  var M = window.OBRA_MIHARI;
  if (!M) { console.error('nakama: 見張り(nakama_mihari.js)が読めていません'); return; }

  // つなぐ先(試しのときだけ ?nakama_url= で変えられる。知らない所へ つながないように 形を限る)
  var SERVER = 'wss://obra-nakama.roguepinkstudios.workers.dev/ws';
  var uq = (QS.match(/[?&]nakama_url=([^&]+)/) || [])[1];
  if (uq) { try { uq = decodeURIComponent(uq); if (/^wss:\/\/[a-z0-9-]+\.roguepinkstudios\.workers\.dev\/ws$/.test(uq) || /^ws:\/\/(127\.0\.0\.1|localhost):\d+\/ws$/.test(uq)) SERVER = uq; } catch (e) {} }
  var TAISHOU = /[?&]taishou=1/.test(QS);

  var SLOTS = 30;                     // 描く人の数の上限(シェーダーの箱の数)
  var SHOW_R = 160, SHOW_DZ = 40;     // 描く近さ(横 m・高さ m)
  var LABEL_R = 45;                   // 名前の札を出す近さ
  var DELAY = 0.32;                   // 届いた位置を 少し遅らせて描く(秒)。1秒に4回 届くので、いつも2つの位置の間を描ける
  var SEND_DT = 0.25;                 // 位置を送る間(1秒に4回)
  var CHAT_GAP = 3000, STAMP_GAP = 3000;
  var STAMPS = [['👋', 'やあ'], ['👏', 'はくしゅ'], ['🎆', 'わあ'], ['❤️', 'すき'], ['😂', 'わらう'], ['🙏', 'ありがとう'], ['🎉', 'おめでとう'], ['👍', 'いいね']];
  var COLORS = ['#d0413a', '#e8823a', '#e3b23c', '#7cb342', '#2e8b57', '#3a9fa0', '#2f5fa8', '#5b4fb5', '#a04ca8', '#e86aa0', '#8a5a3c', '#f4efe6'];
  var COLOR_NAMES = ['赤', 'だいだい', '黄', 'わかば', '緑', '青緑', '青', '紺むらさき', 'むらさき', 'ピンク', '茶', '白'];
  var HAIRS = [['みじかい', '#3a2a1a', 'みじかい・黒'], ['みじかい', '#8a5a2b', 'みじかい・茶'], ['ながい', '#2b2116', 'ながい・黒'], ['ながい', '#c08a3e', 'ながい・金茶'], ['おだんご', '#3a2a1a', 'おだんご'], ['ふわふわ', '#b9b4ad', 'ふわふわ・銀']];
  var HATS = ['なし', 'キャップ', 'ベレー', '麦わら', 'ニット'];

  var A2 = window.OBRA_avatar2 || null;   // 新しいアバター(avatar2.js・2026-12-19 第2版)。無いときは 古い人形
  var H = null, KARUI = false, MAXV = SLOTS, NIGHT = 0;
  var MAT = null, MESH = null, FMAT = null, FMESH = null, ATLAS = null, ATLAS_TX = null, FACE_CACHE = {}, UA = [], UB = [], UC = [], GEO_CACHE = {};
  var me = load(), ws = null, myId = '', myCh = 0, status = 'off', why = '', retry = 0, retryT = 0, pingT = 0, kickOn = false, owner = false;
  var others = {}, order = [], slotIds = [], slotKey = null, hiddenIds = {}, log = [];
  var sendAcc = 0, last = null, lastSent = null, lastChat = 0, lastStamp = 0, selT = 0, uiT = 0, tt0 = 0;
  var ui = {};

  // ---------- 端末に覚える(名前と見た目だけ。なくても動く) ----------
  // 2026-12-20 ノブさん「誰かと出会うのが前提。ボタンを押さないと出会えないのはだめ。嫌だったら出ればいい」→ いつも つなぐ(「ひとりで歩く」は なくした)
  function load() { try { var o = JSON.parse(localStorage.getItem('obra_nakama') || 'null'); if (o && typeof o.n === 'string' && Array.isArray(o.l)) return { n: o.n, l: cleanL(A2 ? A2.encode(A2.decode(o.l)) : o.l.slice(0, 3)), on: true }; } catch (e) {} return { n: '', l: A2 ? A2.encode(A2.omakase()) : [Math.floor(Math.random() * 12), Math.floor(Math.random() * 6), 0], on: true }; }
  var NAMES = ['たびびと', 'ほしのこ', 'うみかぜ', 'あおぞら', 'こもれび', 'ゆきんこ', 'はなび', 'つきあかり', 'そよかぜ', 'ひだまり', 'わたぐも', 'さんご', 'かもめ', 'どんぐり', 'しろくま', 'ことり', 'ひつじぐも', 'あさなぎ', 'ゆうなぎ', 'ほたる', 'みずたま', 'くじら', 'こぐま', 'まつぼっくり', 'あかとんぼ', 'さくらもち', 'ながれぼし', 'しゃぼんだま'];
  function randName(not) { var n; do { n = NAMES[Math.floor(Math.random() * NAMES.length)]; } while (n === not); return n; }
  function cleanL(l) { return (Array.isArray(l) ? l : [0, 0, 0]).slice(0, 24).map(function (v) { v = v | 0; return v >= 0 && v < 128 ? v : 0; }); }
  function lookOf(l) { return A2 ? A2.decode(l) : null; }
  function dotColor(l) { if (A2) { var L = A2.decode(l); return L.topC; } return COLORS[l[0]] || '#888'; }
  function save() { try { localStorage.setItem('obra_nakama', JSON.stringify({ n: me.n, l: me.l, on: me.on })); } catch (e) {} }
  function dameUntil() { try { return +(localStorage.getItem('obra_nakama_dame') || 0); } catch (e) { return 0; } }
  function taishouKey() { try { return sessionStorage.getItem('obra_nakama_k') || ''; } catch (e) { return ''; } }

  // ---------- 人の形(hito.js の人形と同じ作り。部分ごとに しるしをつける: 0=体 1=左足 2=右足 3=左腕 4=右腕) ----------
  function Parts(T) { this.T = T; this.p = []; this.n = []; this.c = []; this.k = []; }
  Parts.prototype.add = function (geo, col, pos, rot, scl, part) {
    var T = this.T, g = geo.index ? geo.toNonIndexed() : geo;
    var q = rot && rot.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0));
    var s = scl === undefined || scl === null ? [1, 1, 1] : (typeof scl === 'number' ? [scl, scl, scl] : scl);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(pos[0], pos[1], pos[2]), q, new T.Vector3(s[0], s[1], s[2])));
    var P = g.attributes.position.array, N = g.attributes.normal.array, c = new T.Color(col);
    c.r = Math.pow(c.r, 1.3) * 0.84; c.g = Math.pow(c.g, 1.3) * 0.84; c.b = Math.pow(c.b, 1.3) * 0.84;   // hito.js と同じ 少し深い色
    for (var i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (i = 0; i < P.length / 3; i++) { this.c.push(c.r, c.g, c.b); this.k.push(part || 0); }
    if (g !== geo) g.dispose(); geo.dispose();
  };
  function buildAvatar(T, l) {
    var key = l.join(','); if (GEO_CACHE[key]) return GEO_CACHE[key];
    if (A2) { var g2 = A2.islandGeo(T, A2.decode(l)); g2.L = A2.decode(l); GEO_CACHE[key] = g2; return g2; }
    var P = new Parts(T), top = COLORS[l[0]] || COLORS[0], hr = HAIRS[l[1]] || HAIRS[0], hat = HATS[l[2]] || 'なし';
    var skin = '#f1c9a5', bot = '#3a3f4c', shoe = '#2b2a2e', hair = hr[1], style = hr[0];
    var HY = 1.22, HR = 0.25, SH = 0.18;
    function V(x, y, z) { return new T.Vector3(x, y, z); }
    function lathe(pts, col) { P.add(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), 10), col, [0, 0, 0]); }
    function ball(r, col, pos, scl, w, h, part) { P.add(new T.SphereGeometry(r, w || 6, h || 4), col, pos, null, scl, part); }
    // 足とくつ
    [1, -1].forEach(function (sd) {
      var pt = sd > 0 ? 1 : 2;
      P.add(new T.CylinderGeometry(0.062, 0.068, 0.42, 7), bot, [sd * 0.085, 0.25, 0], null, null, pt);
      ball(0.08, shoe, [sd * 0.085, 0.045, 0.03], [0.9, 0.55, 1.3], 6, 4, pt);
    });
    lathe([[0.001, 0.4], [0.15, 0.402], [0.185, 0.45], [0.19, 0.66]], bot);                       // ズボン
    lathe([[0.19, 0.6], [0.198, 0.74], [0.18, 0.86], [0.12, 0.95], [0.001, 0.99]], top);          // 上の服(まるい胴)
    P.add(new T.TorusGeometry(0.125, 0.035, 4, 10), '#fffaf0', [0, 0.955, 0], [Math.PI / 2, 0, 0]);   // えり(住民と見分けやすいように 白いえり)
    // 腕(手は2本)
    [1, -1].forEach(function (sd) {
      var pt = sd > 0 ? 3 : 4, S = V(sd * SH, 0.87, 0), dir = V(sd * 0.3, -1, 0.06).normalize();
      P.add(new T.CapsuleGeometry(0.056, 0.22, 1, 6), top, [S.x + dir.x * 0.16, S.y + dir.y * 0.16, S.z + dir.z * 0.16], new T.Quaternion().setFromUnitVectors(V(0, 1, 0), dir), null, pt);
      ball(0.062, skin, [S.x + dir.x * 0.33, S.y + dir.y * 0.33, S.z + dir.z * 0.33], null, 6, 4, pt);
    });
    // 頭と顔
    ball(HR, skin, [0, HY, 0], [1, 0.95, 0.96], 11, 8);
    [1, -1].forEach(function (sd) { ball(0.045, skin, [sd * HR * 0.97, HY - 0.02, -0.01], [0.6, 1, 1], 5, 3); });
    function fz(x, dy) { return 0.96 * Math.sqrt(Math.max(0, HR * HR - x * x - (dy / 0.95) * (dy / 0.95))); }
    [1, -1].forEach(function (sd) {
      var ex = sd * 0.085, ey = -0.02;
      ball(0.033, '#2b2116', [ex, HY + ey, fz(ex, ey) - 0.004], [1, 1.35, 0.55], 5, 4);
      ball(0.011, '#ffffff', [ex + 0.01, HY + ey + 0.016, fz(ex, ey) + 0.012], null, 3, 2);
      var cx = sd * 0.15, cy = -0.09;
      ball(0.042, '#ff9c9c', [cx, HY + cy, fz(cx, cy) - 0.002], [1, 0.65, 0.45], 5, 3);
    });
    ball(0.024, '#9c4038', [0, HY - 0.1, fz(0, -0.1) - 0.004], [1.5, 0.7, 0.5], 5, 3);
    // 髪
    var HRh = HR + 0.013, hatOn = hat !== 'なし';
    if (!hatOn) P.add(new T.SphereGeometry(HRh, 11, 4, 0, Math.PI * 2, 0, 1.15), hair, [0, HY + 0.03, -0.02]);
    else P.add(new T.SphereGeometry(HRh, 6, 2, 0, Math.PI, 0.5, 0.65), hair, [0, HY + 0.03, -0.02]);
    P.add(new T.SphereGeometry(HRh - 0.004, 6, 4, Math.PI, Math.PI, hatOn ? 0.4 : 0.9, style === 'ながい' ? 1.55 : 1.15), hair, [0, HY - 0.005, -0.02]);
    if (style === 'ながい') ball(1, hair, [0, HY - 0.3, -0.13], [0.23, 0.3, 0.09], 6, 4);
    if (style === 'おだんご') ball(0.1, hair, [0, HY + 0.2, -0.15], null, 6, 4);
    if (style === 'ふわふわ') [[0.17, 0.1, -0.06], [-0.17, 0.1, -0.06], [0.12, 0.02, -0.17], [-0.12, 0.02, -0.17], [0, 0.12, -0.2]].forEach(function (b) { ball(0.1, hair, [b[0], HY + b[1], b[2]], null, 6, 4); });
    // 帽子
    var HB = HY + HR * 0.55;
    if (hat === 'ベレー') { ball(1, top, [0.03, HB + 0.07, -0.01], [0.28, 0.085, 0.28], 10, 4); P.add(new T.CylinderGeometry(0.012, 0.016, 0.05, 8), top, [0.03, HB + 0.16, -0.01]); }
    else if (hat === '麦わら') { P.add(new T.CylinderGeometry(0.42, 0.42, 0.02, 12), '#e2c27a', [0, HB, 0]); P.add(new T.CylinderGeometry(0.19, 0.22, 0.15, 10), '#e2c27a', [0, HB + 0.08, 0]); P.add(new T.CylinderGeometry(0.222, 0.222, 0.04, 10), top, [0, HB + 0.03, 0]); }
    else if (hat === 'キャップ') { P.add(new T.SphereGeometry(HR + 0.02, 10, 3, 0, Math.PI * 2, 0, Math.PI / 2), top, [0, HY + 0.05, 0]); P.add(new T.CylinderGeometry(0.17, 0.17, 0.02, 8), top, [0, HY + 0.06, 0.2], [0.12, 0, 0]); }
    else if (hat === 'ニット') { P.add(new T.SphereGeometry(HR + 0.025, 10, 4, 0, Math.PI * 2, 0, 1.45), top, [0, HY + 0.05, 0]); P.add(new T.TorusGeometry(HR + 0.012, 0.04, 4, 10), top, [0, HY + 0.085, 0], [Math.PI / 2, 0, 0]); ball(0.075, '#ffffff', [0, HY + HR + 0.1, 0]); }
    var r = { p: new Float32Array(P.p), n: new Float32Array(P.n), c: new Float32Array(P.c), k: new Float32Array(P.k), top: HY + HR + (hatOn ? 0.22 : 0.05) };
    r.v = new Float32Array(r.k.length * 2); for (var vi = 0; vi < r.k.length; vi++) { r.v[vi * 2] = r.k[vi] > 2.5 ? 0.87 : 0.46; r.v[vi * 2 + 1] = 0.18; }   // 回す高さ・肩の横
    GEO_CACHE[key] = r; return r;
  }

  // ---------- 全員を 1つの形に(描く側で 1人ずつ 動かす) ----------
  var VS_HEAD = 'uniform vec4 nkA[' + SLOTS + ']; uniform vec4 nkB[' + SLOTS + ']; uniform vec4 nkC[' + SLOTS + ']; attribute float aW; attribute float aP; attribute vec2 aV;\n';
  var VS_NORMAL = [
    '#include <beginnormal_vertex>',
    'int nkI = int(aW + 0.5); vec4 nA = nkA[nkI]; vec4 nB = nkB[nkI]; vec4 nC = nkC[nkI];',
    'float nkS = 0.0; float nkZ = 0.0;',
    'if (aP > 0.5) { float sd = (aP < 1.5 || (aP > 2.5 && aP < 3.5)) ? 1.0 : -1.0; nkS = sin(nB.x) * nB.y * sd * (aP > 2.5 ? -0.7 : 1.0);',
    '  if (aP > 3.5) nkZ = -nC.x * (2.3 + 0.35 * sin(nC.y * 11.0)); }',          // 右腕: 手をふる
    'float nkCs = cos(nkS), nkSn = sin(nkS), nkZc = cos(nkZ), nkZs = sin(nkZ), nkYc = cos(nA.w), nkYs = sin(nA.w);',
    'objectNormal = vec3(objectNormal.x, objectNormal.y * nkCs - objectNormal.z * nkSn, objectNormal.y * nkSn + objectNormal.z * nkCs);',
    'objectNormal = vec3(objectNormal.x * nkZc - objectNormal.y * nkZs, objectNormal.x * nkZs + objectNormal.y * nkZc, objectNormal.z);',
    'objectNormal = vec3(objectNormal.x * nkYc + objectNormal.z * nkYs, objectNormal.y, -objectNormal.x * nkYs + objectNormal.z * nkYc);'
  ].join('\n');
  var VS_POS = [
    '#include <begin_vertex>',
    'float nkPv = aV.x;',
    'vec3 nkQ = transformed - vec3(0.0, nkPv, 0.0);',
    'nkQ = vec3(nkQ.x, nkQ.y * nkCs - nkQ.z * nkSn, nkQ.y * nkSn + nkQ.z * nkCs);',
    'if (aP > 3.5) { nkQ.x += aV.y; nkQ = vec3(nkQ.x * nkZc - nkQ.y * nkZs, nkQ.x * nkZs + nkQ.y * nkZc, nkQ.z); nkQ.x -= aV.y; }',
    'nkQ += vec3(0.0, nkPv, 0.0); nkQ *= nB.w;',
    'transformed = vec3(nkQ.x * nkYc + nkQ.z * nkYs, nkQ.y + nB.z, -nkQ.x * nkYs + nkQ.z * nkYc) + nA.xyz;'
  ].join('\n');
  function makeMesh() {
    var T = H.THREE;
    for (var i = 0; i < SLOTS; i++) { UA.push(new T.Vector4()); UB.push(new T.Vector4()); UC.push(new T.Vector4()); }
    MAT = new T.MeshLambertMaterial({ vertexColors: true, emissive: 0x16130f });
    MAT.emissiveIntensity = NIGHT; H.glow(MAT, 1);
    MAT.onBeforeCompile = function (sh) {
      sh.uniforms.nkA = { value: UA }; sh.uniforms.nkB = { value: UB }; sh.uniforms.nkC = { value: UC };
      sh.vertexShader = VS_HEAD + sh.vertexShader.replace('#include <beginnormal_vertex>', VS_NORMAL).replace('#include <begin_vertex>', VS_POS);
    };
    MAT.customProgramCacheKey = function () { return 'obra-nakama-2'; };
    MESH = new T.Mesh(new T.BufferGeometry(), MAT);
    MESH.name = 'ほかの人(なかま)'; MESH.frustumCulled = false; MESH.castShadow = false; MESH.receiveShadow = true; MESH.visible = false;
    H.scene.add(MESH);
    if (A2) {   // 顔の絵(30人分を 1枚の絵に並べて 1回で描く)
      ATLAS = document.createElement('canvas'); ATLAS.width = ATLAS.height = 1024;
      ATLAS_TX = new T.CanvasTexture(ATLAS); ATLAS_TX.colorSpace = T.SRGBColorSpace;
      FMAT = new T.MeshLambertMaterial({ map: ATLAS_TX, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, emissive: 0x16130f });
      FMAT.emissiveIntensity = NIGHT; H.glow(FMAT, 1);
      FMAT.onBeforeCompile = MAT.onBeforeCompile; FMAT.customProgramCacheKey = function () { return 'obra-nakama-2f'; };
      FMESH = new T.Mesh(new T.BufferGeometry(), FMAT); FMESH.name = 'ほかの人の顔'; FMESH.frustumCulled = false; FMESH.renderOrder = 2; FMESH.visible = false;
      H.scene.add(FMESH);
    }
  }
  function faceCell(L) {   // 1人の顔の絵(128 の大きさ。同じ見た目は 使い回す)
    var k = A2.lookKey(L); if (FACE_CACHE[k]) return FACE_CACHE[k];
    var cv = document.createElement('canvas'); cv.width = cv.height = 128; cv.getContext('2d').drawImage(A2.face(L), 0, 0, 128, 128);
    FACE_CACHE[k] = cv; return cv;
  }
  function rebuild(ids) {
    var T = H.THREE, parts = ids.map(function (id) { return buildAvatar(T, others[id].l); }), nv = 0, i;
    parts.forEach(function (q) { nv += q.p.length / 3; });
    var P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), C = new Float32Array(nv * 3), W = new Float32Array(nv), K = new Float32Array(nv), AV = new Float32Array(nv * 2), o = 0;
    parts.forEach(function (q, s) { P.set(q.p, o * 3); N.set(q.n, o * 3); C.set(q.c, o * 3); K.set(q.k, o); AV.set(q.v, o * 2); for (i = 0; i < q.p.length / 3; i++) W[o + i] = s; o += q.p.length / 3; others[ids[s]].top = q.top; });
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('color', new T.BufferAttribute(C, 3));
    g.setAttribute('aW', new T.BufferAttribute(W, 1)); g.setAttribute('aP', new T.BufferAttribute(K, 1)); g.setAttribute('aV', new T.BufferAttribute(AV, 2));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); g.userData.keep = true;   // keep: 島の「記憶を へらす」係に 形をさわらせない(すぐ作り直すので)
    MESH.geometry.dispose(); MESH.geometry = g;
    if (FMESH) rebuildFaces(T, parts);
    slotIds = ids; ids.forEach(function (id, s) { others[id].slot = s; });
    for (i = ids.length; i < SLOTS; i++) UB[i].w = 0;
  }

  function rebuildFaces(T, parts) {
    var cx = ATLAS.getContext('2d'), fv = 0, i; cx.clearRect(0, 0, 1024, 1024);
    parts.forEach(function (q) { if (q.face) fv += q.face.p.length / 3; });
    var P = new Float32Array(fv * 3), N = new Float32Array(fv * 3), U = new Float32Array(fv * 2), W = new Float32Array(fv), K = new Float32Array(fv), AV = new Float32Array(fv * 2), o = 0;
    parts.forEach(function (q, s) {
      if (!q.face) return;
      var col = s % 8, row = Math.floor(s / 8), n = q.face.p.length / 3;
      cx.drawImage(faceCell(q.L), col * 128, row * 128);
      P.set(q.face.p, o * 3); N.set(q.face.n, o * 3);
      for (i = 0; i < n; i++) { U[(o + i) * 2] = (col + q.face.uv[i * 2]) / 8; U[(o + i) * 2 + 1] = 1 - (row + 1) / 8 + q.face.uv[i * 2 + 1] / 8; W[o + i] = s; AV[(o + i) * 2] = q.J.HIP; AV[(o + i) * 2 + 1] = q.J.S[0]; }
      o += n;
    });
    var g = new T.BufferGeometry();
    g.setAttribute('position', new T.BufferAttribute(P, 3)); g.setAttribute('normal', new T.BufferAttribute(N, 3)); g.setAttribute('uv', new T.BufferAttribute(U, 2));
    g.setAttribute('aW', new T.BufferAttribute(W, 1)); g.setAttribute('aP', new T.BufferAttribute(K, 1)); g.setAttribute('aV', new T.BufferAttribute(AV, 2));
    g.boundingSphere = new T.Sphere(new T.Vector3(), 1e5); g.userData.keep = true;
    FMESH.geometry.dispose(); FMESH.geometry = g; ATLAS_TX.needsUpdate = true;
  }

  // ---------- 画面の部品 ----------
  var CSS = [
    '#nkBtn { position: absolute; right: max(12px, env(safe-area-inset-right)); top: calc(max(10px, env(safe-area-inset-top)) + 50px); z-index: 4; border-radius: 999px; padding: 8px 13px; min-height: 40px; font-size: 13.5px; font-weight: 700; color: var(--gold); }',
    '#nkBtn .dot { display: inline-block; width: 8px; height: 8px; border-radius: 50%; margin-right: 6px; background: #8a8f99; vertical-align: 1px; }',
    '#nkBtn.on .dot { background: #7cdb8a; box-shadow: 0 0 6px #7cdb8a; }',
    '#nkPanel { position: absolute; right: max(12px, env(safe-area-inset-right)); top: calc(max(10px, env(safe-area-inset-top)) + 98px); z-index: 7; width: min(350px, calc(100vw - 24px));',
    '  max-height: calc(100% - 130px); overflow-y: auto; border-radius: 16px; padding: 12px 14px 14px; display: grid; gap: 10px; background: rgba(11,16,36,.92); }',
    '#nkPanel h3 { margin: 0; font-size: 12.5px; color: var(--soft); font-weight: 500; letter-spacing: .06em; }',
    '#nkPanel .nkTitle { display: flex; justify-content: space-between; align-items: center; gap: 8px; }',
    '#nkPanel .nkTitle b { font-family: var(--mincho); font-size: 16px; color: var(--gold); letter-spacing: .06em; }',
    '#nkPanel .nkX { border: 0; background: transparent; color: var(--soft); font-size: 14px; padding: 8px 10px; min-height: 40px; }',
    '#nkPanel .nkSt { font-size: 13px; color: var(--soft); line-height: 1.6; }',
    '#nkPanel .nkSt.ng { color: #ffb0a0; }',
    '#nkPanel input[type=text], #nkPanel input[type=password] { width: 100%; font: inherit; font-size: 16px; color: var(--fg); background: rgba(255,255,255,.06); border: 1px solid var(--line); border-radius: 10px; padding: 9px 11px; min-height: 42px; }',
    '#nkPanel .nkRow { display: flex; gap: 6px; align-items: center; }',
    '#nkPanel .nkRow input { flex: 1; min-width: 0; }',
    '#nkPanel button.nkGo { border: 0; border-radius: 999px; padding: 9px 16px; min-height: 42px; font-size: 14.5px; font-weight: 700; background: var(--gold); color: #1a1408; white-space: nowrap; }',
    '#nkPanel button.nkSub { border: 1px solid var(--line); background: transparent; border-radius: 999px; padding: 7px 12px; min-height: 38px; font-size: 13.5px; color: var(--fg); }',
    '#nkPanel .nkSw { display: grid; grid-template-columns: repeat(6, 1fr); gap: 6px; }',
    '#nkPanel .nkSw button { height: 36px; border-radius: 10px; border: 2px solid transparent; }',
    '#nkPanel .nkSw button[aria-pressed=true] { border-color: #fff; box-shadow: 0 0 0 2px var(--gold); }',
    '#nkPanel .nkCh { display: flex; flex-wrap: wrap; gap: 6px; }',
    '#nkPanel .nkCh button { border: 1px solid var(--line); background: transparent; border-radius: 999px; padding: 7px 11px; min-height: 38px; font-size: 13.5px; color: var(--fg); }',
    '#nkPanel .nkCh button[aria-pressed=true] { background: var(--gold); color: #1a1408; border-color: var(--gold); font-weight: 700; }',
    '#nkPanel .nkLook { display: flex; gap: 10px; align-items: center; position: sticky; top: -12px; z-index: 2; margin: 0 -14px; padding: 8px 14px 8px; background: #0b1024; border-bottom: 1px solid rgba(255,207,112,.18); }',
    '#nkPanel .nkPrevW { position: relative; flex: none; }',
    '#nkPanel .nkBuild { position: absolute; left: 0; right: 0; bottom: 6px; text-align: center; font-size: 11.5px; color: #ffe3a8; text-shadow: 0 1px 3px #000; pointer-events: none; }',
    '#nkPanel .nkPrev { width: 150px; height: 200px; flex: none; border-radius: 12px; background: radial-gradient(circle at 50% 42%, rgba(255,240,220,.16), rgba(255,255,255,.03) 70%); }',
    '#nkPanel .nkLookSide { display: grid; gap: 8px; align-content: center; }',
    '#nkPanel .nkMihon { display: grid; grid-template-columns: repeat(6, 1fr); gap: 4px; }',
    '#nkPanel .nkMihon button { height: 68px; padding: 0; border-radius: 9px; border: 2px solid transparent; background: #1b2240 url(avatar/mihon.jpg) 0 0 / 600% 600% no-repeat; }',
    '#nkPanel .nkMihon button[aria-pressed=true] { border-color: var(--gold); box-shadow: 0 0 0 1px var(--gold); }',
    '#nkPanel .nkSw.nkSw10 { grid-template-columns: repeat(10, 1fr); gap: 5px; }',
    '#nkPanel .nkSw.nkSw10 button { height: 28px; border-radius: 8px; }',
    '#nkPanel .nkTabs button { padding: 7px 13px; }',
    '#nkPanel .nkStamps { display: grid; grid-template-columns: repeat(4, 1fr); gap: 6px; }',
    '#nkPanel .nkStamps button { border: 1px solid var(--line); background: rgba(255,255,255,.04); border-radius: 12px; padding: 4px 2px; min-height: 48px; font-size: 22px; line-height: 1.1; color: var(--fg); }',
    '#nkPanel .nkStamps button small { display: block; font-size: 11px; color: var(--soft); }',
    '#nkPanel .nkLog { font-size: 13.5px; line-height: 1.6; color: var(--fg); display: grid; gap: 2px; }',
    '#nkPanel .nkLog b { color: var(--gold); font-weight: 700; margin-right: 4px; }',
    '#nkPanel .nkList { display: grid; gap: 6px; }',
    '#nkPanel .nkP { display: flex; align-items: center; gap: 8px; font-size: 14px; }',
    '#nkPanel .nkP i { width: 14px; height: 14px; border-radius: 50%; flex: none; border: 1px solid rgba(255,255,255,.5); }',
    '#nkPanel .nkP span { flex: 1; min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }',
    '#nkPanel .nkP small { color: var(--soft); font-size: 12px; }',
    '#nkPanel .nkNote { font-size: 12px; line-height: 1.7; color: var(--soft); margin: 0; }',
    '#nkLabels { position: absolute; inset: 0; pointer-events: none; overflow: hidden; z-index: 2; }',
    '.nkTag { position: absolute; left: 0; top: 0; will-change: transform; display: grid; justify-items: center; gap: 4px; }',
    '.nkTag .nm { padding: 2px 9px 3px; border-radius: 999px; background: rgba(11,16,36,.8); border: 1.5px solid #e3c27a; color: #fffaf0; font-size: 13px; font-weight: 700; white-space: nowrap; }',
    '.nkTag.own .nm { background: #e3c27a; color: #1a1408; }',
    '.nkTag .bb { max-width: 220px; padding: 6px 11px; border-radius: 14px; background: #fffaf0; color: #2b2116; font-size: 14px; font-weight: 700; line-height: 1.45; box-shadow: 0 2px 8px rgba(0,0,0,.35); text-align: center; overflow-wrap: anywhere; position: relative; }',
    '.nkTag .bb::after { content: ""; position: absolute; left: 50%; bottom: -7px; margin-left: -6px; border: 6px solid transparent; border-top-color: #fffaf0; border-bottom: 0; }',
    '.nkTag .bb.st { font-size: 30px; padding: 2px 10px; background: rgba(255,250,240,.92); }',
    '#nkToast { position: absolute; left: 50%; top: calc(max(10px, env(safe-area-inset-top)) + 54px); transform: translateX(-50%); z-index: 6; padding: 7px 14px; border-radius: 999px; font-size: 13.5px; pointer-events: none; transition: opacity .4s; max-width: calc(100vw - 32px); white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }',
    // 2026-12-20 島に入るときの「姿を えらぶ」画面(まん中に大きく・後ろは 暗く)
    '#nkDim { position: fixed; inset: 0; z-index: 29; background: rgba(4,6,16,.6); }',
    '#nkPanel.gate { background: #0b1024; position: fixed; left: 0; right: 0; top: max(8px, env(safe-area-inset-top)); bottom: max(8px, env(safe-area-inset-bottom)); margin: 0 auto; width: min(460px, calc(100vw - 16px)); max-height: none; z-index: 30; padding-bottom: 0; align-content: start; }',
    '#nkPanel.gate .nkTitle b { font-size: 17px; }',
    '#nkPanel .nkGateBar { position: sticky; bottom: 0; z-index: 2; margin: 0 -14px; padding: 10px 14px 12px; background: #0b1024; border-top: 1px solid rgba(255,207,112,.18); display: grid; gap: 8px; }',
    '#nkPanel .nkGateBar .nkLab { font-size: 13px; color: var(--soft); flex: none; }',
    '#nkPanel .nkGateBar .nkSt:empty { display: none; }',
    '#nkPanel button.nkBig { width: 100%; min-height: 50px; font-size: 16.5px; }',
    '#nkPanel button.nkMore { width: 100%; }',
    '#nkPanel .nkHello { font-size: 14px; color: var(--fg); line-height: 1.7; margin: 0; }',
    '@media (max-height: 700px) { #nkPanel.gate .nkPrev { width: 120px; height: 160px; } #nkPanel.gate .nkMihon button { height: 58px; } }',
    'body.photo #nkBtn, body.photo #nkPanel, body.photo #nkLabels, body.photo #nkToast, body.photo #nkDim, body.hito-talk #nkBtn { display: none !important; }',
    '@media (max-width: 420px) { #nkBtn { top: calc(max(10px, env(safe-area-inset-top)) + 50px); } }'
  ].join('\n');
  function el(tag, cls, text) { var e = document.createElement(tag); if (cls) e.className = cls; if (text !== undefined) e.textContent = text; return e; }
  function btn(cls, text, fn) { var b = el('button', cls, text); b.type = 'button'; if (fn) b.addEventListener('click', fn); return b; }
  function quiet(inp) { ['keydown', 'keyup', 'keypress'].forEach(function (ev) { inp.addEventListener(ev, function (e) { e.stopPropagation(); }); }); }   // 文字を打つ間 島が歩かないように
  function buildUI() {
    var st = el('style'); st.textContent = CSS; document.head.appendChild(st);
    ui.btn = btn('glass', '', function () { setPanel(ui.panel.hidden); }); ui.btn.id = 'nkBtn'; ui.btn.hidden = true;
    ui.btn.setAttribute('aria-controls', 'nkPanel'); ui.btn.setAttribute('aria-expanded', 'false');
    ui.panel = el('div', 'glass'); ui.panel.id = 'nkPanel'; ui.panel.hidden = true; ui.panel.setAttribute('role', 'dialog'); ui.panel.setAttribute('aria-label', 'ほかの人と いっしょに歩く');
    ui.labels = el('div'); ui.labels.id = 'nkLabels';
    ui.toast = el('div', 'glass'); ui.toast.id = 'nkToast'; ui.toast.style.opacity = '0';
    ui.dim = el('div'); ui.dim.id = 'nkDim'; ui.dim.hidden = true;
    var app = document.getElementById('app');
    if (app && app.parentNode) app.parentNode.insertBefore(ui.labels, app.nextSibling); else document.body.appendChild(ui.labels);
    document.body.appendChild(ui.btn); document.body.appendChild(ui.dim); document.body.appendChild(ui.panel); document.body.appendChild(ui.toast);
    drawPanel(); drawBtn();
  }
  function setPanel(open) {
    if (!open && ui.gate) { ui.gate = false; ui.panel.classList.remove('gate'); ui.dim.hidden = true; }
    ui.panel.hidden = !open; ui.btn.setAttribute('aria-expanded', open ? 'true' : 'false'); if (open) { if (ui.panel.hidden === false && !PV.R) PV.key = null; drawPanel(); } else closePreview();
  }
  // 島に入るときの「姿を えらぶ」画面(はじめの画面を 閉じたら 自動で出る。出口は「この姿で 島に入る」だけ)
  function openGate() {
    ui.gate = true; ui.more = false; ui.gname = me.n || randName(); ui.panel.classList.add('gate'); ui.dim.hidden = false;
    PV.key = null; PV.big = 1; ui.panel.hidden = false; drawPanel(); ui.panel.scrollTop = 0;
  }
  function enterGate(name) {
    var r = M.name(name, !!taishouKey());
    if (!r.ok) return r;
    var first = !me.n; me.n = r.name; me.on = true; ui.edit = false; save(); setPanel(false); reconnect(); drawBtn();
    toast(first ? me.n + 'さん、ようこそ。ほかの人が来ると 見えます' : me.n + 'さん、おかえりなさい');
    return r;
  }
  function toast(t) { ui.toast.textContent = t; ui.toast.style.opacity = '1'; clearTimeout(ui.toastT); ui.toastT = setTimeout(function () { ui.toast.style.opacity = '0'; }, 2600); }
  function count() { return order.length + (status === 'on' ? 1 : 0); }
  function drawBtn() {
    var on = status === 'on';
    ui.btn.className = 'glass' + (on ? ' on' : '');
    ui.btn.innerHTML = '';
    ui.btn.appendChild(el('span', 'dot'));
    ui.btn.appendChild(document.createTextNode(on ? '👥 なかま ' + count() + '人' : (me.n ? '👥 なかま' : '👥 ほかの人と会う')));
  }
  function statusText() {
    if (dameUntil() > Date.now()) return ['島の係が、この島から出しました。しばらく(1時間)入れません。ひとりの島は そのまま歩けます。', true];
    if (status === 'on') return ['つながっています(島' + myCh + '・' + count() + '人)。', false];
    if (status === 'connecting') return ['つないでいます…', false];
    if (status === 'ng') return [why || 'つなげませんでした。', true];
    if (!me.on) return ['ひとりで歩いています(つないでいません)。', false];
    if (!me.n) return ['名前を決めると、ほかの人と会えます。', false];
    return ['いまは つながっていません。ひとりの島は そのまま歩けます。' + (retryT ? '(少ししたら また つなぎます)' : ''), true];
  }
  // ---------- 見た目を選ぶ(新しいアバター) ----------
  var TAB = 0, TABS = ['頭', '髪', '顔', '上', '下', '小物'], PV = { R: null, cv: null };
  var FACE_NAMES = { 'えがお': 'えがお', 'にこっ': 'にっこり', 'ほほえみ': 'ほほえみ', 'びっくり': 'びっくり' };
  // 2026-12-20 ノブさん「作っている最中に、自分のアバターが どういう風に 作られているのかを 表示して」
  //   → 見た目は 上に 止まったまま(下を見ても 消えない)・ゆっくり 回る(指で 回せる)・見本や おまかせを 選ぶと 足から 頭へ 組み上がる(金の 光の輪+「いま 作っている所」)
  var BUILD_STEPS = [[0.0, '足・くつ'], [0.28, 'スカート・ズボン'], [0.5, '上の服・うで'], [0.72, '顔'], [0.84, '髪・帽子']];
  function previewCanvas() {
    if (!PV.cv) {
      PV.cv = document.createElement('canvas'); PV.cv.className = 'nkPrev'; PV.cv.width = 300; PV.cv.height = 400; PV.cv.setAttribute('aria-label', 'いまの見た目(指で 回せます)');
      var cv = PV.cv, dn = null;
      cv.addEventListener('pointerdown', function (e) { dn = { x: e.clientX, a: PV.ang }; PV.hold = Date.now() + 1e9; try { cv.setPointerCapture(e.pointerId); } catch (er) {} });
      cv.addEventListener('pointermove', function (e) { if (dn) { PV.ang = dn.a + (e.clientX - dn.x) * 0.02; } });
      var up = function () { if (dn) { dn = null; PV.hold = Date.now() + 2500; } };
      cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);
      cv.style.touchAction = 'none';
    }
    if (!PV.lab) { PV.lab = el('div', 'nkBuild', ''); PV.lab.setAttribute('aria-live', 'polite'); }
    return PV.cv;
  }
  function pvDispose() { if (PV.d) { if (PV.d.parent) PV.d.parent.remove(PV.d); PV.d.traverse(function (o) { if (o.geometry) o.geometry.dispose(); if (o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); PV.d = null; } }
  function drawPreview(big) {   // 選んでいる間だけ 小さな描き場を作る(閉じたら すぐ捨てる)
    if (!A2 || !H || !PV.cv || !ui.panel || ui.panel.hidden) return;          // 閉じている間は 描き場を 作らない
    var T = H.THREE;
    try {
      if (!PV.R) { PV.R = new T.WebGLRenderer({ canvas: PV.cv, alpha: true, antialias: true, powerPreference: 'low-power' }); PV.R.setPixelRatio(1); PV.R.setSize(300, 400, false); PV.R.setClearColor(0x000000, 0); PV.R.outputColorSpace = T.SRGBColorSpace; }
      var key = me.l.join(',');
      if (key !== PV.key || !PV.d) {
        var first = !PV.d; pvDispose(); PV.key = key;
        PV.d = A2.doll(T, A2.decode(me.l), { pose: 'てをふる' });
        if (!PV.sc) {
          PV.sc = new T.Scene(); PV.cam = new T.PerspectiveCamera(16, 0.75, 0.1, 60); PV.ang = PV.ang || 0.3; PV.hold = 0;
          PV.ring = new T.Mesh(new T.TorusGeometry(1, 0.035, 6, 48), new T.MeshBasicMaterial({ color: 0xffd27a, transparent: true, opacity: 0.9, blending: T.AdditiveBlending, depthWrite: false }));
          PV.ring.rotation.x = Math.PI / 2 - 0.42; PV.rs = new T.Scene(); PV.rs.add(PV.ring);
        }
        PV.sc.add(PV.d);
        if (first || big) PV.t0 = performance.now(); else PV.pop = performance.now();
      }
      if (!PV.raf) PV.raf = requestAnimationFrame(pvLoop);
    } catch (e) {}
  }
  function pvLoop(now) {
    PV.raf = 0; if (!PV.R || !PV.cv || !PV.d || !PV.cv.isConnected || ui.panel.hidden) return;
    var T = H.THREE, d = PV.d, top = d.userData.top, ty = top * 0.53, dist = (top * 1.32 / 2) / Math.tan(8 * Math.PI / 180);
    var dt = PV.last ? Math.min(0.1, (now - PV.last) / 1000) : 0; PV.last = now;
    if (Date.now() > PV.hold) PV.ang += dt * 0.55;
    d.rotation.y = PV.ang;
    var cam = PV.cam; cam.position.set(0, ty + 0.15, dist); cam.lookAt(0, ty, 0);
    var BT = 1.6, k = PV.t0 ? (now - PV.t0) / 1000 / BT : 9, pk = PV.pop ? (now - PV.pop) / 1000 : 9;
    var sc = 1 + (pk < 0.35 ? Math.sin(pk / 0.35 * Math.PI) * 0.045 : 0); d.scale.set(sc, sc, sc);
    var R = PV.R; R.autoClear = true;
    if (k < 1) {
      var e = 1 - Math.pow(1 - Math.max(0, k), 2), h = -0.02 + e * (top + 0.06);
      // 人形の 塗りは 切り取りに 対応していないので、画面の 下から 輪の 高さまでだけ 描く(はさみ)
      var pv = new T.Vector3(0, h, 0).project(cam), sy = Math.max(0, Math.min(400, Math.round((pv.y * 0.5 + 0.5) * 400)));
      R.clear(); if (sy > 0) { R.setScissorTest(true); R.setScissor(0, 0, 300, sy); R.autoClear = false; R.render(PV.sc, cam); R.setScissorTest(false); }
      R.autoClear = false; var rr = top * (0.2 + 0.08 * Math.sin(Math.min(1, h / top) * Math.PI)); PV.ring.scale.set(rr, rr, rr); PV.ring.position.y = h; PV.ring.material.opacity = 0.9; R.render(PV.rs, cam); R.autoClear = true;
      var f = h / top, lab = BUILD_STEPS[0][1]; for (var i = 0; i < BUILD_STEPS.length; i++) if (f >= BUILD_STEPS[i][0]) lab = BUILD_STEPS[i][1];
      if (PV.lab && PV.lab.textContent !== '🔨 ' + lab) PV.lab.textContent = '🔨 ' + lab;
    } else {
      R.render(PV.sc, cam);
      if (PV.lab && k < 9 && PV.lab.textContent.indexOf('できあがり') < 0) PV.lab.textContent = '✨ できあがり!';
      if (PV.lab && k >= 4 && PV.lab.textContent) PV.lab.textContent = '';
      if (k >= 4) PV.t0 = 0;
    }
    PV.raf = requestAnimationFrame(pvLoop);
  }
  function closePreview() { if (PV.raf) { cancelAnimationFrame(PV.raf); PV.raf = 0; } pvDispose(); if (PV.sc) { PV.ring.geometry.dispose(); PV.ring.material.dispose(); PV.sc = null; } PV.key = null; PV.last = 0; if (PV.R) { try { PV.R.dispose(); PV.R.forceContextLoss(); } catch (e) {} PV.R = null; } PV.cv = null; PV.lab = null; }
  function lookEditor(P, fold) {   // fold: 島に入るときの画面(着せかえは「細かく 着せかえる」を押したら 出す)
    var L = A2.decode(me.l), key = me.l.join(',');
    function set(fn) { fn(L); me.l = A2.encode(L); drawPanel(); }
    var top = el('div', 'nkLook'), pw = el('div', 'nkPrevW'); pw.appendChild(previewCanvas()); pw.appendChild(PV.lab); top.appendChild(pw);
    var side = el('div', 'nkLookSide');
    side.appendChild(btn('nkGo', '🎲 おまかせ', function () { me.l = A2.encode(A2.omakase()); PV.big = 1; drawPanel(); }));
    side.appendChild(el('p', 'nkNote', fold ? '下の 見本を さわると、その姿が 組み上がります。' : '見本を えらんで、下の「着せかえ」で 好きなところを 変えられます。'));
    top.appendChild(side); P.appendChild(top);
    P.appendChild(el('h3', null, '見本から えらぶ(' + A2.LOOKS.filter(A2.kisetsuOK).length + '人)'));
    var g = el('div', 'nkMihon');
    A2.LOOKS.forEach(function (Lk, i) {
      if (!A2.kisetsuOK(Lk)) return;
      var b = btn('', '', function () { var c = A2.copy(Lk); delete c.name; me.l = A2.encode(c); PV.big = 1; drawPanel(); });
      b.style.backgroundPosition = ((i % 6) * 20) + '% ' + (Math.floor(i / 6) * 20) + '%';
      b.setAttribute('aria-label', Lk.name); b.title = Lk.name; b.setAttribute('aria-pressed', A2.lookKey(Lk) === key ? 'true' : 'false'); g.appendChild(b);
    });
    P.appendChild(g);
    if (fold && !ui.more) { var mb = btn('nkSub nkMore', '✂️ 細かく 着せかえる(髪・顔・服・小物)', function () { ui.more = true; drawPanel(); }); P.appendChild(mb); return; }
    P.appendChild(el('h3', null, '着せかえ'));
    var tb = el('div', 'nkCh nkTabs');
    TABS.forEach(function (t, i) { var b = btn('', t, function () { TAB = i; drawPanel(); }); b.setAttribute('aria-pressed', TAB === i ? 'true' : 'false'); tb.appendChild(b); });
    P.appendChild(tb);
    function chips(label, list, cur, fn, names) {
      if (label) P.appendChild(el('h3', null, label));
      var d = el('div', 'nkCh');
      list.forEach(function (v) { var b = btn('', (names && names[v]) || v, function () { set(function (x) { fn(x, v); }); }); b.setAttribute('aria-pressed', v === cur ? 'true' : 'false'); d.appendChild(b); });
      P.appendChild(d);
    }
    function swatches(label, list, cur, fn) {   // cur: 色(文字) か 番号
      P.appendChild(el('h3', null, label));
      var d = el('div', 'nkSw nkSw10');
      list.forEach(function (c, i) { var b = btn('', '', function () { set(function (x) { fn(x, c, i); }); }); b.style.background = c; b.setAttribute('aria-label', label + ' ' + (i + 1)); b.setAttribute('aria-pressed', (c === cur || i === cur) ? 'true' : 'false'); d.appendChild(b); });
      P.appendChild(d);
    }
    var O = A2.OPT, SW = A2.SWATCH;
    if (TAB === 0) {
      chips('', O.hat, L.hat, function (x, v) { x.hat = v; });
      if (['ニット', 'ベレー', 'キャップ', 'リボン'].indexOf(L.hat) >= 0) swatches('帽子・リボンの色', SW, L.hatC, function (x, c) { x.hatC = c; });
    } else if (TAB === 1) {
      chips('', O.hair, L.hair, function (x, v) { x.hair = v; });
      swatches('髪の色', A2.HAIR_C, L.hairC, function (x, c, i) { x.hairC = i; });
      chips('アホ毛(頭の上の ぴょんと はねた毛)', ['なし', 'あり'], L.ahoge ? 'あり' : 'なし', function (x, v) { x.ahoge = v === 'あり'; });
    } else if (TAB === 2) {
      chips('', O.face, L.face, function (x, v) { x.face = v; }, FACE_NAMES);
      chips('顔だち', O.kao, L.kao || 'かわいい', function (x, v) { x.kao = v; }, { 'かわいい': 'かわいい(まつげ・ほお)', 'きりっ': 'きりっ(男の子・男の人)' });
      swatches('目の色', A2.EYE_C, L.eye, function (x, c, i) { x.eye = i; });
      swatches('はだの色', A2.SKINS, L.skin, function (x, c, i) { x.skin = i; });
      chips('体', O.body, L.body, function (x, v) { x.body = v; }, { 'ふつう': 'ふつう', 'ちび': 'ちいさい', 'おとこ': '大人の男の人(背が高い)' });
    } else if (TAB === 3) {
      chips('', O.top, L.top, function (x, v) { x.top = v; });
      swatches('上の色', SW, L.topC, function (x, c) { x.topC = c; });
      swatches('えり・そで口の色', SW, L.top2, function (x, c) { x.top2 = c; });
    } else if (TAB === 4) {
      chips('', O.bot, L.bot, function (x, v) { x.bot = v; });
      swatches('下の色', SW, L.botC, function (x, c) { x.botC = c; });
      if (L.bot !== 'ズボン') swatches('くつした', SW, L.leg, function (x, c) { x.leg = c; });
      swatches('くつ', SW, L.shoe, function (x, c) { x.shoe = c; });
    } else {
      chips('', O.item, L.item, function (x, v) { x.item = v; });
      if (L.item !== 'なし') swatches('小物の色', SW, L.itemC, function (x, c) { x.itemC = c; });
    }
  }
  function drawPanel() { var P0 = ui.panel, st = P0 ? P0.scrollTop : 0; drawPanel0(); if (P0 && !P0.hidden) P0.scrollTop = st; }
  function drawGate(P) {
    var back = !!me.n, t = el('div', 'nkTitle');
    t.appendChild(el('b', null, back ? 'おかえりなさい、' + me.n + 'さん' : 'あなたの姿を えらんでください')); P.appendChild(t);
    P.appendChild(el('p', 'nkHello', back ? 'いまの姿で 入れます。変えたいときは 見本を さわってください。' : 'この島では、ほかの人と いっしょに歩きます。見本から えらぶと すぐ入れます。'));
    if (A2) { lookEditor(P, true); var bg = PV.big; PV.big = 0; setTimeout(function () { drawPreview(bg); }, 0); }
    P.appendChild(el('p', 'nkNote', '名前は ニックネームで(本名・電話番号・住所などは 書かないでください)。名前と姿は この端末にだけ 覚えます。いやな人は「見えなくする」で 自分の画面から 消せます。'));
    var bar = el('div', 'nkGateBar'), nr = el('div', 'nkRow'), nmNg = el('div', 'nkSt ng', '');
    nr.appendChild(el('span', 'nkLab', '名前'));
    var inp = el('input'); inp.type = 'text'; inp.id = 'nkName'; inp.maxLength = 20; inp.value = ui.gname || ''; inp.placeholder = '例: たびびと'; inp.autocomplete = 'off'; quiet(inp);
    inp.addEventListener('input', function () { ui.gname = inp.value; nmNg.textContent = ''; });
    nr.appendChild(inp);
    var rb = btn('nkSub', '🎲', function () { ui.gname = randName(inp.value); inp.value = ui.gname; nmNg.textContent = ''; }); rb.setAttribute('aria-label', '名前を おまかせで かえる'); nr.appendChild(rb);
    bar.appendChild(nr); bar.appendChild(nmNg);
    bar.appendChild(btn('nkGo nkBig', 'この姿で 島に入る', function () { var r = enterGate(inp.value); if (!r.ok) nmNg.textContent = r.why; }));
    P.appendChild(bar);
  }
  function drawPanel0() {
    var P = ui.panel; if (!P) return; P.innerHTML = '';
    if (ui.gate) { drawGate(P); return; }
    var t = el('div', 'nkTitle'); t.appendChild(el('b', null, 'ほかの人と いっしょに歩く')); t.appendChild(btn('nkX', 'とじる ✕', function () { setPanel(false); })); P.appendChild(t);
    var s = statusText(), sp = el('div', 'nkSt' + (s[1] ? ' ng' : ''), s[0]); sp.setAttribute('role', 'status'); P.appendChild(sp);
    if (window.OBRA_kinen && OBRA_kinen.ready()) { var kb = btn('nkGo', '📸 みんなと記念撮影', function () { setPanel(false); OBRA_kinen.open(); }); kb.style.width = '100%'; P.appendChild(kb); }   // 2026-12-19 記念撮影(kinen.js)
    var editing = !me.n || ui.edit;
    if (editing) {
      P.appendChild(el('h3', null, 'あなたの名前(' + M.NAME_MAX + '文字まで・ニックネーム)'));
      var inp = el('input'); inp.type = 'text'; inp.id = 'nkName'; inp.maxLength = 20; inp.value = me.n || ''; inp.placeholder = '例: たびびと'; inp.autocomplete = 'off'; quiet(inp); P.appendChild(inp);
      var nmNg = el('div', 'nkSt ng', ''); P.appendChild(nmNg);
      if (A2) { lookEditor(P); var bg = PV.big; PV.big = 0; setTimeout(function () { drawPreview(bg); }, 0); }
      else {
      P.appendChild(el('h3', null, '体の色'));
      var sw = el('div', 'nkSw'); COLORS.forEach(function (c, i) { var b = btn('', '', function () { me.l[0] = i; drawPanel(); }); b.style.background = c; b.setAttribute('aria-label', COLOR_NAMES[i]); b.setAttribute('aria-pressed', me.l[0] === i ? 'true' : 'false'); sw.appendChild(b); }); P.appendChild(sw);
      P.appendChild(el('h3', null, '髪'));
      var hh = el('div', 'nkCh'); HAIRS.forEach(function (h, i) { var b = btn('', h[2], function () { me.l[1] = i; drawPanel(); }); b.setAttribute('aria-pressed', me.l[1] === i ? 'true' : 'false'); hh.appendChild(b); }); P.appendChild(hh);
      P.appendChild(el('h3', null, '帽子'));
      var ht = el('div', 'nkCh'); HATS.forEach(function (h, i) { var b = btn('', h, function () { me.l[2] = i; drawPanel(); }); b.setAttribute('aria-pressed', me.l[2] === i ? 'true' : 'false'); ht.appendChild(b); }); P.appendChild(ht);
      }
      var go = btn('nkGo', me.n ? 'この名前・姿に かえる' : 'この名前で 島に入る', function () {
        var r = M.name(inp.value, !!taishouKey());
        if (!r.ok) { nmNg.textContent = r.why; return; }
        me.n = r.name; me.on = true; ui.edit = false; save(); closePreview(); reconnect(); drawPanel(); drawBtn();
      });
      P.appendChild(go);
      if (me.n) P.appendChild(btn('nkSub', 'やめる(前のまま)', function () { ui.edit = false; me = load(); closePreview(); drawPanel(); }));
      inp.addEventListener('input', function () { nmNg.textContent = ''; });
    } else {
      var row = el('div', 'nkRow'); row.appendChild(el('span', null, 'あなた: ')); var mn = el('b', null, me.n); mn.style.color = 'var(--gold)'; mn.style.flex = '1'; row.appendChild(mn);
      row.appendChild(btn('nkSub', '名前・姿を かえる', function () { ui.edit = true; drawPanel(); })); P.appendChild(row);
    }
    if (status === 'on') {
      P.appendChild(el('h3', null, 'ひとこと(' + M.CHAT_MAX + '文字まで・頭の上に しばらく出ます)'));
      var cr = el('div', 'nkRow'), ci = el('input'); ci.type = 'text'; ci.id = 'nkChat'; ci.maxLength = M.CHAT_MAX; ci.placeholder = 'こんにちは!'; ci.autocomplete = 'off'; quiet(ci);
      var cs = btn('nkGo', '送る', function () { if (sendChat(ci.value)) ci.value = ''; });
      ci.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (sendChat(ci.value)) ci.value = ''; } });
      cr.appendChild(ci); cr.appendChild(cs); P.appendChild(cr);
      var sg = el('div', 'nkStamps'); STAMPS.forEach(function (s2, i) { var b = btn('', '', function () { sendStamp(i); }); b.appendChild(document.createTextNode(s2[0])); b.appendChild(el('small', null, s2[1])); b.setAttribute('aria-label', s2[1]); sg.appendChild(b); }); P.appendChild(sg);
      if (log.length) { var lg = el('div', 'nkLog'); log.slice(-5).forEach(function (m) { var d = el('div'); d.appendChild(el('b', null, m[0])); d.appendChild(document.createTextNode(m[1])); lg.appendChild(d); }); P.appendChild(lg); }
      P.appendChild(el('h3', null, 'いま この島にいる人'));
      var li = el('div', 'nkList');
      if (!order.length) li.appendChild(el('div', 'nkSt', 'まだ だれもいません。だれかが来ると、ここに出ます。'));
      var pos = H.getPos();
      order.forEach(function (id) {
        var o = others[id], r = el('div', 'nkP'), dot = el('i'); dot.style.background = dotColor(o.l); r.appendChild(dot);
        var nm = el('span', null, (o.o ? '👑 ' : '') + o.n); r.appendChild(nm);
        if (o.cur) r.appendChild(el('small', null, Math.round(Math.hypot(o.cur.x - pos.x, o.cur.y - pos.y)) + 'm'));
        r.appendChild(btn('nkSub', hiddenIds[id] ? '見えるように' : '見えなくする', function () { setHidden(id, !hiddenIds[id]); drawPanel(); }));
        if (owner && kickOn) r.appendChild(btn('nkSub', '島から出す', function () { kick(id); }));
        li.appendChild(r);
      });
      P.appendChild(li);
    }
    if (TAISHOU) {
      P.appendChild(el('h3', null, '大将の合言葉(このタブを閉じるまで覚えます)'));
      var kr = el('div', 'nkRow'), ki = el('input'); ki.type = 'password'; ki.id = 'nkKey'; ki.autocomplete = 'off'; ki.value = taishouKey(); quiet(ki);
      kr.appendChild(ki); kr.appendChild(btn('nkSub', 'おぼえる', function () { try { sessionStorage.setItem('obra_nakama_k', ki.value); } catch (e) {} toast('合言葉を覚えました。入り直します'); reconnect(); }));
      P.appendChild(kr);
    }
    P.appendChild(el('p', 'nkNote', '名前とひとことは 保存されません(この端末に 名前と見た目だけ 覚えます)。電話番号・メール・住所・アドレスなどは 書かないでください。自動で「＊＊＊」になります。いやな人は「見えなくする」で 自分の画面から消せます。'));
  }
  function addLog(name, text) { log.push([name, text]); if (log.length > 20) log.shift(); if (!ui.panel.hidden) redrawKeepChat(); }   // 記憶の中だけ(保存しない)
  function redrawKeepChat() { var c = document.getElementById('nkChat'), v = c ? c.value : '', f = c && document.activeElement === c; drawPanel(); var c2 = document.getElementById('nkChat'); if (c2) { c2.value = v; if (f) try { c2.focus({ preventScroll: true }); } catch (e) {} } }

  // ---------- つなぐ ----------
  function reconnect() { disconnect(true); retry = 0; connect(); }
  function disconnect(keep) {
    clearTimeout(retryT); retryT = 0; clearInterval(pingT); pingT = 0;
    if (ws) { var w = ws; ws = null; try { w.onclose = w.onmessage = w.onerror = null; w.close(1000, 'bye'); } catch (e) {} }
    clearOthers(); status = 'off'; if (!keep) why = ''; drawBtn(); if (!ui.panel.hidden) drawPanel();
  }
  function later() {
    if (!me.on || !me.n || retryT) return;
    var s = [2, 4, 8, 15, 30, 60][Math.min(retry, 5)]; retry++;
    retryT = setTimeout(function () { retryT = 0; connect(); }, s * 1000);
  }
  function connect() {
    if (ws || !me.on || !me.n || dameUntil() > Date.now()) return;
    if (!('WebSocket' in window)) { status = 'ng'; why = 'この端末では つなげません。ひとりの島は そのまま歩けます。'; drawBtn(); return; }
    var w;
    try { w = new WebSocket(SERVER); } catch (e) { status = 'ng'; why = 'このページからは つなげません(ひとりの島は そのまま歩けます)。'; drawBtn(); if (!ui.panel.hidden) drawPanel(); return; }
    ws = w; status = 'connecting'; drawBtn();
    var opened = false;
    w.onopen = function () {
      opened = true;
      var p = H.getPos(), hi = { t: 'hi', n: me.n, l: me.l, x: +p.x.toFixed(2), y: +p.y.toFixed(2), g: +p.g.toFixed(2), a: +p.yaw.toFixed(2), m: 0 };
      var k = taishouKey(); if (TAISHOU && k) hi.k = k;
      w.send(JSON.stringify(hi)); lastSent = { x: p.x, y: p.y, g: p.g, a: p.yaw, m: 0 };
      pingT = setInterval(function () { if (ws === w && w.readyState === 1) try { w.send('ping'); } catch (e) {} }, 25000);
    };
    w.onmessage = function (e) { if (ws !== w || e.data === 'pong') return; var q; try { q = JSON.parse(e.data); } catch (er) { return; } try { onMsg(q); } catch (er) { console.error('nakama', er); } };
    w.onerror = function () {};
    w.onclose = function (e) {
      if (ws !== w) return;
      ws = null; clearInterval(pingT); pingT = 0; clearOthers();
      if (status !== 'ng') status = 'off';
      if (e && e.code === 4003) { try { localStorage.setItem('obra_nakama_dame', String(Date.now() + 3600e3)); } catch (er) {} }
      else if (status !== 'ng') { if (opened) retry = 0; later(); }
      drawBtn(); if (!ui.panel.hidden) drawPanel();
    };
  }
  function onMsg(q) {
    var now = performance.now() / 1000;
    if (q.t === 'ok') {
      myId = q.id; myCh = q.ch; owner = !!q.o; kickOn = !!q.kick; status = 'on'; why = ''; retry = 0;
      (q.list || []).forEach(function (o) { addOther(o, now); });
      toast(order.length ? '島' + q.ch + 'に入りました。いま ' + (order.length + 1) + '人' : '島' + q.ch + 'に入りました(いまは あなただけ)');
      drawBtn(); if (!ui.panel.hidden) drawPanel();
    } else if (q.t === 'ng') {
      status = 'ng'; why = q.why || 'その名前は使えません'; ui.edit = true; disconnect(true); status = 'ng'; setPanel(true);
    } else if (q.t === 'in') { addOther(q, now); toast((q.o ? '👑 ' : '') + q.n + 'さんが来ました'); drawBtn(); if (!ui.panel.hidden) redrawKeepChat(); }
    else if (q.t === 'out') { var o = others[q.id]; if (o) { removeOther(q.id); drawBtn(); if (!ui.panel.hidden) redrawKeepChat(); } }
    else if (q.t === 'p') { var o2 = others[q.id]; if (o2) pushPos(o2, q.p, q.w, now); }
    else if (q.t === 'c') {
      if (q.id === myId) { addLog('あなた', q.s); toast('あなた: ' + q.s); return; }
      var o3 = others[q.id]; if (!o3 || hiddenIds[q.id]) return;
      say(o3, q.s, false); addLog(o3.n, q.s);
    } else if (q.t === 's') {
      var sk = STAMPS[q.k]; if (!sk) return;
      if (q.id === myId) { toast('あなた: ' + sk[0] + ' ' + sk[1]); return; }
      var o4 = others[q.id]; if (!o4 || hiddenIds[q.id]) return;
      say(o4, sk[0], true); o4.hop = 1; if (q.k === 0) o4.wave = 1;
    } else if (q.t === 'kickok') { toast('島から出しました'); }
    else if (q.t === 'kickng') { toast('合言葉が ちがいます'); }
    else if (q.t === 'bye') {
      if (q.why === 'kick') { try { localStorage.setItem('obra_nakama_dame', String(Date.now() + 3600e3)); } catch (e) {} status = 'ng'; why = '島の係が、この島から出しました。しばらく(1時間)入れません。'; }
      if (q.why === 'rate') { status = 'off'; }
    }
  }
  function addOther(o, now) {
    if (!o || !o.id || o.id === myId) return;
    var l = Array.isArray(o.l) ? o.l : [0, 0, 0];
    var x = others[o.id] || { id: o.id, buf: [], ph: Math.random() * 6, amp: 0, hop: 0, wave: 0, slot: -1, cur: null, ang: 0 };
    x.n = String(o.n || '').slice(0, 20); x.l = cleanL(l); x.o = o.o ? 1 : 0;
    if (!others[o.id]) { others[o.id] = x; order.push(o.id); makeTag(x); }
    if (o.p) pushPos(x, o.p, 1, now);
    slotKey = null;     // 描く人を 選び直す
  }
  function removeOther(id) {
    var o = others[id]; if (!o) return;
    if (o.tag && o.tag.parentNode) o.tag.parentNode.removeChild(o.tag);
    delete others[id]; order = order.filter(function (k) { return k !== id; }); slotKey = null;
  }
  function clearOthers() { order.slice().forEach(removeOther); myId = ''; slotIds = []; slotKey = null; if (MESH) MESH.visible = false; if (FMESH) FMESH.visible = false; }
  function pushPos(o, p, warp, now) {
    if (!Array.isArray(p) || p.length < 4) return;
    var s = { t: now, x: +p[0], y: +p[1], g: +p[2], a: +p[3], m: p[4] | 0 };
    if (!isFinite(s.x + s.y + s.g + s.a)) return;
    if (warp || !o.buf.length) { o.buf = [s]; o.cur = { x: s.x, y: s.y, g: s.g, a: s.a }; o.ang = s.a; return; }
    o.buf.push(s); if (o.buf.length > 12) o.buf.shift();
  }
  function setHidden(id, h) { if (h) hiddenIds[id] = 1; else delete hiddenIds[id]; var o = others[id]; if (o && h) { o.bubT = 0; if (o.bb) o.bb.hidden = true; } slotKey = null; }
  function kick(id) {
    var k = taishouKey(); if (!ws || ws.readyState !== 1 || !k) { toast('合言葉を入れてください'); return; }
    ws.send(JSON.stringify({ t: 'kick', id: id, k: k }));
  }
  function sendChat(text) {
    if (!ws || ws.readyState !== 1) return false;
    var now = Date.now(); if (now - lastChat < CHAT_GAP) { toast('少し間をあけてから 送ってください'); return false; }
    var c = M.chat(text); if (!c.text) return false;
    lastChat = now; ws.send(JSON.stringify({ t: 'c', s: c.text })); return true;
  }
  function sendStamp(k) {
    if (!ws || ws.readyState !== 1) return;
    var now = Date.now(); if (now - lastStamp < STAMP_GAP) { toast('スタンプは 3秒に1回です'); return; }
    lastStamp = now; ws.send(JSON.stringify({ t: 's', k: k }));
  }

  // ---------- 名前の札・ふきだし ----------
  function makeTag(o) {
    var t = el('div', 'nkTag' + (o.o ? ' own' : '')), bb = el('div', 'bb'), nm = el('div', 'nm', (o.o ? '👑 ' : '') + o.n);
    bb.hidden = true; t.appendChild(bb); t.appendChild(nm); t.style.display = 'none';
    ui.labels.appendChild(t); o.tag = t; o.bb = bb; o.nm = nm; o.bubT = 0;
  }
  function say(o, text, stamp) {
    o.bb.textContent = text; o.bb.className = 'bb' + (stamp ? ' st' : ''); o.bb.hidden = false;
    o.bubT = stamp ? 3 : Math.min(9, 5 + text.length * 0.12);
  }

  // ---------- 毎コマ ----------
  var V3 = null;
  function lerpA(a, b, k) { var d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * k; }
  function sample(o, rt) {
    var b = o.buf; if (!b.length) return null;
    if (rt <= b[0].t || b.length === 1) return b[0];
    for (var i = b.length - 1; i > 0; i--) {
      if (b[i - 1].t <= rt) {
        var A = b[i - 1], B = b[i];
        if (rt >= B.t) return B;      // まだ次が来ていない → 最後の位置で待つ
        var k = (rt - A.t) / Math.max(1e-3, B.t - A.t);
        return { x: A.x + (B.x - A.x) * k, y: A.y + (B.y - A.y) * k, g: A.g + (B.g - A.g) * k, a: lerpA(A.a, B.a, k), m: B.m };
      }
    }
    return b[b.length - 1];
  }
  function sendTick(dt) {
    var p = H.getPos();
    if (last) {
      var sp = Math.hypot(p.x - last.x, p.y - last.y) / Math.max(1e-3, dt);
      last.sp = last.sp === undefined ? sp : last.sp * 0.8 + sp * 0.2;
    }
    last = { x: p.x, y: p.y, g: p.g, a: p.yaw, sp: last ? last.sp : 0 };
    sendAcc += dt; if (sendAcc < SEND_DT) return; sendAcc = 0;
    if (!ws || ws.readyState !== 1 || status !== 'on' || !lastSent) return;
    var m = last.sp > 18 ? 2 : (last.sp > 0.4 ? 1 : 0);
    var moved = Math.hypot(p.x - lastSent.x, p.y - lastSent.y, p.g - lastSent.g) > 0.04 || Math.abs(lerpA(0, p.yaw - lastSent.a, 1)) > 0.05;
    if (!moved && !(lastSent.m && !m)) return;      // 止まっているときは送らない(止まった時に1回だけ「止まった」を送る)
    if (!moved) m = 0;
    if (ws.bufferedAmount > 4096) return;
    ws.send(JSON.stringify({ t: 'p', x: +p.x.toFixed(2), y: +p.y.toFixed(2), g: +p.g.toFixed(2), a: +p.yaw.toFixed(2), m: m }));
    lastSent = { x: p.x, y: p.y, g: p.g, a: p.yaw, m: m };
  }
  function tick(dt, tt) {
    if (!H) return;
    dt = Math.min(0.1, dt || 0.016); tt0 = tt;
    sendTick(dt);
    // 描く人を選ぶ(近い人から MAXV 人)。顔ぶれが変わったときだけ 形を作り直す
    var p = H.getPos(), now = performance.now() / 1000, rt = now - DELAY;
    order.forEach(function (id) {
      var o = others[id], s = sample(o, rt); if (!s) return;
      // 古い位置を すてる
      while (o.buf.length > 2 && o.buf[1].t < rt) o.buf.shift();
      var px = o.cur ? o.cur.x : s.x, py = o.cur ? o.cur.y : s.y;
      o.cur = { x: s.x, y: s.y, g: s.g, a: s.a };
      var v = Math.hypot(s.x - px, s.y - py) / dt;
      o.v = o.v === undefined ? v : o.v * 0.7 + v * 0.3;
      o.d = Math.hypot(s.x - p.x, s.y - p.y); o.dz = Math.abs(s.g - p.g);
    });
    selT -= dt;
    if (selT <= 0 || slotKey === null) {
      selT = 0.5;
      var cand = order.filter(function (id) { var o = others[id]; return o.cur && !hiddenIds[id] && o.d < SHOW_R && o.dz < SHOW_DZ; });
      cand.sort(function (a, b) { return others[a].d - others[b].d; });
      cand = cand.slice(0, MAXV); cand.sort();
      var key = cand.map(function (id) { return id + ':' + others[id].l.join(''); }).join('|');
      if (key !== slotKey) { order.forEach(function (id) { others[id].slot = -1; }); rebuild(cand); slotKey = key; }
    }
    MESH.visible = slotIds.length > 0; if (FMESH) FMESH.visible = MESH.visible;
    // 1人ずつ: 位置・向き・足のふり・はねる・手をふる
    var cam = H.camera, W = ui.labels.clientWidth, Hh = ui.labels.clientHeight, photo = document.body.classList.contains('photo');
    if (!V3) V3 = new H.THREE.Vector3();
    order.forEach(function (id) {
      var o = others[id], s = o.slot, c = o.cur;
      if (o.bubT > 0) { o.bubT -= dt; if (o.bubT <= 0) o.bb.hidden = true; }
      o.hop = Math.max(0, o.hop - dt * 2.2); o.wave = Math.max(0, o.wave - dt * 0.55);
      var walking = (o.v || 0) > 0.6;
      o.amp += ((walking ? Math.min(0.6, 0.3 + o.v * 0.012) : 0) - o.amp) * Math.min(1, dt * 8);
      if (walking) o.ph += dt * Math.min(15, 6 + o.v * 0.35);
      else o.ph += (Math.round(o.ph / Math.PI) * Math.PI - o.ph) * Math.min(1, dt * 6);   // 止まったら 足をそろえる
      if (s >= 0 && c) {
        var bob = 0.25 * Math.sin(o.hop * Math.PI) + (walking ? Math.abs(Math.sin(o.ph)) * 0.05 * o.amp : 0.01 * Math.sin(tt * 2.1 + o.ph));
        UA[s].set(c.x, c.g, -c.y, c.a + Math.PI);     // カメラの向き yaw → 人の顔の向き(+z が前)
        UB[s].set(o.ph, o.amp, bob, 1);
        UC[s].set(o.wave, tt, 0, 0);
      }
      // 名前の札とふきだし(画面の文字)
      var show = s >= 0 && c && !photo && o.d < LABEL_R && o.dz < 8;
      if (show) {
        V3.set(c.x, c.g + (o.top || 1.5) + 0.25, -c.y).project(cam);
        show = V3.z < 1 && V3.x > -1.2 && V3.x < 1.2 && V3.y > -1.2 && V3.y < 1.3;
        if (show) {
          var sx = (V3.x + 1) / 2 * W, sy = (1 - V3.y) / 2 * Hh, sc = Math.max(0.7, Math.min(1, 14 / Math.max(1, o.d)));
          o.tag.style.transform = 'translate(' + sx.toFixed(1) + 'px,' + sy.toFixed(1) + 'px) translate(-50%,-100%) scale(' + sc.toFixed(2) + ')';
          o.tag.style.transformOrigin = '50% 100%';
          o.nm.style.opacity = o.d > 30 ? String(Math.max(0.35, 1 - (o.d - 30) / 20)) : '1';
        }
      }
      var disp = show ? '' : 'none'; if (o.tag.style.display !== disp) o.tag.style.display = disp;
    });
    // ボタンを出す・隠す(メニュー・はじめの画面・決まり帳の間は 出さない)
    uiT -= dt;
    if (uiT <= 0) {
      uiT = 0.25;
      var mn = document.getElementById('menu'), it = document.getElementById('intro'), km = document.getElementById('kimari');
      var introOn = !!(it && !it.hidden);
      // 2026-12-20 はじめの画面を閉じたら(=島に入ったら)、自動で「姿を えらぶ」画面を出す。写真の間は 待つ
      if (introOn) ui.introSeen = true;
      else if (!ui.gateDone && !document.body.classList.contains('photo')) { ui.gateDone = true; openGate(); }
      var hide = introOn || (mn && !mn.hidden) || (km && !km.hidden) || ui.gate;
      if (ui.btn.hidden !== !!hide) ui.btn.hidden = !!hide;
      if (hide && !ui.panel.hidden && !ui.gate) setPanel(false);
    }
  }

  // ---------- 差しこむ ----------
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: 'なかま(ほかの人)',
    build: function (host) {
      H = host;
      try { KARUI = !!(window.__obra && __obra.karui && __obra.karui()); } catch (e) {}
      MAXV = KARUI ? 10 : SLOTS;           // スマホ(軽い版)は 近い10人まで
      makeMesh(); buildUI();
      if (me.n && me.on) setTimeout(connect, 800);
      document.addEventListener('visibilitychange', function () { if (!document.hidden && me.n && me.on && !ws && !retryT) connect(); });
    },
    time: function (name, L) { NIGHT = L.night; if (MAT) MAT.emissiveIntensity = NIGHT; if (FMAT) FMAT.emissiveIntensity = NIGHT; },
    tick: function (dt, tt) { tick(dt, tt); },
    mini: function (ctx, toPx) {           // 右下の小さい地図に ほかの人を 点で(遠くの人も ここで分かる)
      order.forEach(function (id) {
        var o = others[id]; if (!o.cur || hiddenIds[id]) return;
        var q = toPx(o.cur.x, o.cur.y);
        ctx.beginPath(); ctx.arc(q[0], q[1], 5, 0, Math.PI * 2); ctx.fillStyle = dotColor(o.l); ctx.fill(); ctx.lineWidth = 2; ctx.strokeStyle = '#fffaf0'; ctx.stroke();
      });
    }
  });

  // 確かめ用(自動チェックが使う)
  window.OBRA_nakama = {
    state: function () { return { status: status, why: why, id: myId, ch: myCh, n: me.n, on: me.on, owner: owner, people: order.length, slots: slotIds.length, visible: !!(MESH && MESH.visible), server: SERVER }; },
    others: function () { return order.map(function (id) { var o = others[id]; return { id: id, n: o.n, l: o.l, slot: o.slot, cur: o.cur, d: o.d, amp: o.amp, hidden: !!hiddenIds[id], bubble: o.bb && !o.bb.hidden ? o.bb.textContent : '', tag: o.tag && o.tag.style.display !== 'none' }; }); },
    setMe: function (n, l) { var r = M.name(n, !!taishouKey()); if (!r.ok) return r; me.n = r.name; if (l) me.l = l; me.on = true; save(); if (ui.gate) setPanel(false); ui.gateDone = true; reconnect(); return r; },
    pvCount: function () { return PV.sc ? PV.sc.children.length : 0; },   // 試し用: 見本の場面にいる人形の数(1 のはず)
    gate: function () { return !!ui.gate; },                       // 島に入るときの「姿を えらぶ」画面が 出ているか
    gateEnter: function (n) { return enterGate(n === undefined ? ui.gname : n); },
    chat: function (t) { lastChat = 0; return sendChat(t); },
    stamp: function (k) { lastStamp = 0; sendStamp(k); },
    hide: function (id, h) { setHidden(id, h !== false); },
    off: function () { me.on = false; save(); disconnect(); },
    on: function () { me.on = true; save(); reconnect(); },
    log: function () { return log.slice(); },
    _kick: function (id) { kick(id); },
    me: function () { return { n: me.n, l: me.l.slice(), look: lookOf(me.l) }; },                        // 記念撮影(kinen.js)が 使う
    avatarGeo: function (T, l) { return buildAvatar(T, l); },
    openEdit: function () { ui.edit = true; setPanel(true); },
    tris: function () { return MESH && MESH.geometry.attributes.position ? MESH.geometry.attributes.position.count / 3 : 0; }
  };
})();
