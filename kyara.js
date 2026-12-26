/* kyara: ノブさんの作品のキャラクターが 島を歩き、話しかけられる(2026-12-21)
   ノブさん「ベルがなったら だけじゃなく 30円の先生とか 色々な キャラクターを。島の中で 登場してもらって 話しかけられる仕組みに。
            一方通行で いいので いろんな 会話を。アバターみたいな形の 仕組みで」
   ・設計図 sekkeizu/machi/kyara.json(キャラを 1行 足せば 島を歩く。作品ごとに 出る期間を 決められる)。
   ・形は 2つ: 「絵」= 切りぬいた絵(絵本から 出てきた 紙の人形のように、いつも こちらを向いて ぴょこぴょこ 歩く)
                「アバター」= 島のアバター(avatar2.js)の 人形。見た目は アバターと 同じ 書き方。
   ・近くに 来たときだけ 形を作る(遠くは 描かない)。頭の上に 名前の札。
   ・話しかける画面は hito.js と同じ(addTalker)。話している間は 止まって こちらを向く。最後に「もっと話す / 作品を見る / またね」。
   ・撮影モード(?satsuei=1)・写真モードでは 出さない。?kyara=0 で 入らない。古い iPhone でも動くよう var と function だけ。 */
(function () {
  'use strict';
  if (/[?&]kyara=0/.test(location.search)) return;
  var SATSUEI = /[?&]satsuei=1/.test(location.search);
  var H = null, T = null, D = null, LIST = [], NIGHT = 0, built = false, ROOT = null, LOADER = null, A2 = null, V3 = null;
  var SHOW_R = 150, TAG_R = 26;
  var dataP = fetch('kyara.json?t=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('kyara.json'); return r.json(); });

  function jst() { return new Date(Date.now() + 9 * 3600e3); }
  function md(d) { return ('0' + (d.getUTCMonth() + 1)).slice(-2) + '-' + ('0' + d.getUTCDate()).slice(-2); }
  function inKikan(k) {          // 作品の 出る期間(日本の日付・月-日。年をまたぐ 期間も よい)
    if (!k || !k['から'] || !k['まで']) return true;
    var q = /[?&]kyara=all/.test(location.search); if (q) return true;          // 確かめ用: 期間の外でも 全部 出す
    var t = md(jst()), a = k['から'], b = k['まで'];
    return a <= b ? (t >= a && t <= b) : (t >= a || t <= b);
  }
  // 2026-12-26 お正月の姿(ノブさん「見た目も 話す内容も お正月バージョンに」): 島のこよみが 年末モード・お正月の間だけ。せりふは 0時に その場で かわる
  function nenmatsuNen() { var n = window.OBRA_KOYOMI ? OBRA_KOYOMI.now() : ''; return n === 'nenmatsu' ? '年末' : (n === 'oshougatsu' ? '年明け' : ''); }
  function haregi(d) {            // はれ着の 見た目(絵・服・名前)を 上から 重ねた 写し
    var o = ((D['お正月の姿'] || {})['キャラ'] || {})[d.id]; if (!o) return d;
    var e = {}, k; for (k in d) e[k] = d[k];
    ['名前', '肩書き', '絵', '高さ'].forEach(function (q) { if (o[q]) e[q] = o[q]; });
    if (o['名前']) e['呼び名'] = o['名前'];
    if (o['見た目']) { e['見た目'] = {}; for (k in d['見た目'] || {}) e['見た目'][k] = d['見た目'][k]; for (k in o['見た目']) e['見た目'][k] = o['見た目'][k]; }
    e.oshou = o; return e;
  }
  function serifu(K) {            // いまの 季節の せりふ { hajime, L, mata, key }
    var d = K.d, o = d.oshou, m = o ? nenmatsuNen() : '', q = m && o[m];
    if (!q) return { hajime: d['はじめて'], L: d['せりふ'] || {}, mata: d['またね'], key: '' };
    return { hajime: q['はじめて'], L: q, mata: (m === '年明け' && o['またね年明け']) || o['またね'] || (m === '年末' ? 'よい お年を!' : 'またね! ことしも よろしく!'), key: m === '年末' ? '_nen' : '_ake' };
  }
  function rnd(a, b) { return a + Math.random() * (b - a); }

  // ================= 形を作る =================
  function texOf(src, cb) {
    if (!LOADER) LOADER = new T.TextureLoader();
    LOADER.load(src, function (tx) { tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 2; cb(tx); }, undefined, function () { console.warn('kyara: 絵が 読めません', src); });
  }
  function makeE(K) {             // 切りぬいた絵: 下が 足もとの 板(こちらを向く)
    var g = new T.Group(), h = K.d['高さ'] || 1.3;
    var mat = new T.MeshBasicMaterial({ transparent: true, alphaTest: 0.35, side: T.DoubleSide, depthWrite: true, color: 0xffffff });
    var pl = new T.Mesh(new T.PlaneGeometry(1, 1), mat); pl.visible = false; g.add(pl);
    texOf(K.d['絵'], function (tx) { mat.map = tx; mat.needsUpdate = true; var im = tx.image, w = h * (im.width / im.height); pl.geometry.dispose(); pl.geometry = new T.PlaneGeometry(w, h); pl.geometry.translate(0, h / 2, 0); pl.visible = true; K.w = w; });
    K.pl = pl; K.mat = mat; K.top = h;
    return g;
  }
  function makeA(K) {             // アバターの 人形
    var L = A2.copy(A2.LOOKS[0]), v = K.d['見た目'] || {}, k; for (k in v) L[k] = v[k]; delete L.name;
    var dl = A2.doll(T, L, { pose: 'たつ', lod: true }), g = new T.Group(); g.add(dl);
    K.doll = dl; K.top = (dl.userData && dl.userData.top) || 1.2;
    var sc = +K.d['大きさ'] || 1; if (sc !== 1) { dl.scale.multiplyScalar(sc); K.top *= sc; }   // 背の 高い人・低い人(剛士・三浦さんなど)
    return g;
  }
  function shadow() {
    var c = document.createElement('canvas'); c.width = c.height = 64; var x = c.getContext('2d'), gr = x.createRadialGradient(32, 32, 2, 32, 32, 31);
    gr.addColorStop(0, 'rgba(0,0,0,.38)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gr; x.fillRect(0, 0, 64, 64);
    var tx = new T.CanvasTexture(c), m = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false }));
    m.rotation.x = -Math.PI / 2; m.renderOrder = 2; return m;
  }
  function tagEl(K) {             // 頭の上の 名前の札(画面の 文字)
    var e = document.createElement('div'); e.className = 'kyTag';
    var n = document.createElement('b'); n.textContent = K.d['名前']; e.appendChild(n);
    var s = document.createElement('small'); s.textContent = '「' + K.w0 + '」'; e.appendChild(s);
    UI.appendChild(e); return e;
  }
  var UI = null;
  function buildUI() {
    var st = document.createElement('style');
    st.textContent = '#kyTags{position:fixed;inset:0;pointer-events:none;z-index:6;overflow:hidden}' +
      '.kyTag{position:absolute;left:0;top:0;display:none;text-align:center;white-space:nowrap;padding:3px 9px 4px;border-radius:12px;background:rgba(20,26,52,.66);border:1px solid rgba(255,215,140,.55);color:#fff4dc;font:700 12.5px/1.25 "Hiragino Sans","Noto Sans JP",sans-serif;-webkit-backdrop-filter:blur(4px);backdrop-filter:blur(4px)}' +
      '.kyTag small{display:block;font-weight:500;font-size:10px;opacity:.82}' +
      'body.photo #kyTags,body.hito-talk #kyTags,body.satsuei #kyTags{display:none}';
    document.head.appendChild(st);
    UI = document.createElement('div'); UI.id = 'kyTags'; document.body.appendChild(UI);
  }

  // ================= じゅんび =================
  function buildAll() {
    if (built || !D || !H) return; built = true; T = H.THREE; A2 = window.OBRA_avatar2 || null; V3 = new T.Vector3();
    ROOT = new T.Group(); ROOT.name = '作品のキャラクター'; H.scene.add(ROOT); buildUI();
    var W = D['作品'] || {}, byId = {}, oshou = !!nenmatsuNen(), OS = (D['お正月の姿'] || {})['作品'] || [];
    (D['キャラ'] || []).forEach(function (d) {
      var w = W[d['作品']] || {}; if (!inKikan(w['期間']) && !(oshou && OS.indexOf(d['作品']) >= 0)) return;
      if (oshou) d = haregi(d);
      if (d['形'] === 'アバター' && !A2) return;
      var K = { d: d, w: w, w0: w['名前'] || '', g: null, x: 0, y: 0, z: 0, ang: 0, tx: 0, ty: 0, wait: rnd(0, 2), ph: rnd(0, 6), mv: 0, made: false, talkT: null, face: 0 };
      byId[d.id] = K; LIST.push(K);
    });
    LIST.forEach(function (K) {                     // 立つ所(ついて行く人は その人の そば)
      var d = K.d, L = d['ついて行く'] && byId[d['ついて行く']];
      if (L) { K.lead = L; var p = L.d['場所'] || [0, 0]; K.x = p[0] + ((d['ずらし'] || [1, 1])[0]); K.y = p[1] - ((d['ずらし'] || [1, 1])[1]); }
      else if (d['道']) { K.x = d['道'][0][0]; K.y = d['道'][0][1]; K.leg = 1; }
      else { var q = d['場所'] || [0, 0]; K.x = q[0]; K.y = q[1]; }
      K.hx = K.x; K.hy = K.y; K.tx = K.x; K.ty = K.y;
      K.z = H.ground(K.x, K.y);
      addTalk(K);
    });
  }
  function make(K) {
    K.g = K.d['形'] === 'アバター' ? makeA(K) : makeE(K);
    var sh = shadow(), s = (K.d['形'] === 'アバター' ? 0.9 : Math.max(0.8, (K.d['高さ'] || 1.3) * 0.75)) * (K.d['バイク'] ? 1.8 : 1); sh.scale.set(s, s * 0.7, 1); K.sh = sh; ROOT.add(sh);
    ROOT.add(K.g); K.tag = tagEl(K); K.made = true;
  }

  // ================= 話しかける =================
  function addTalk(K) {
    if (!window.OBRA_hito || !OBRA_hito.addTalker) { setTimeout(function () { addTalk(K); }, 500); return; }
    var d = K.d;
    K.t = OBRA_hito.addTalker({ id: 'ky_' + d.id, '名前': d['名前'], '呼び名': d['呼び名'] || d['名前'], '肩書き': d['肩書き'] || ('「' + K.w0 + '」より'), x: K.x, y: K.y, z: K.z, r: d['バイク'] ? 6 : 4.5,
      talk: function (api) { return talk(api, K); } });
  }
  function store(k, v) { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } }
  function talk(api, K) {
    var d = K.d, q = serifu(K), key = 'obra_kyara_' + d.id + q.key, seen = store(key + '_n') === '1', first;
    if (!seen && q.hajime) { store(key + '_n', '1'); first = steps(q.hajime); }
    else first = api.lines(q.L, key);
    if (!first || !first.length) first = [{ t: 'こんにちは!' }];
    return first.concat([menu(api, K)]);
  }
  function steps(s) { return (Array.isArray(s) ? s : [s]).map(function (t) { return { t: t }; }); }
  function menu(api, K) {
    var d = K.d, w = K.w, ch = [{ label: '💬 もっと話す', go: function () { var q = serifu(K); return api.pick(q.L, 'obra_kyara_' + d.id + q.key).concat([menu(api, K)]); } }];
    if (w['リンク'] && /^https:\/\//.test(w['リンク'])) ch.push({ label: '🎬 「' + K.w0 + '」を見る', go: function () { try { window.open(w['リンク'], '_blank', 'noopener'); } catch (e) { } return [{ t: (w['ひとこと'] ? w['ひとこと'] + '。' : '') + 'YouTube で 見られるよ!' }, menu(api, K)]; } });
    ch.push({ label: 'またね', go: function () { return [{ t: serifu(K).mata || 'またね!' }]; } });
    return { t: (d['呼び名'] || d['名前']) + 'と 話しています', ch: ch };
  }

  // ================= 毎コマ: 歩く =================
  function pickTarget(K) {
    var d = K.d;
    if (d['道']) { var a = d['道'][K.leg % d['道'].length]; K.leg++; K.tx = a[0]; K.ty = a[1]; return; }
    var R = d['広さ'] || 10;
    for (var i = 0; i < 8; i++) {
      var an = rnd(0, 6.283), r = Math.sqrt(Math.random()) * R, x = K.hx + Math.cos(an) * r, y = K.hy + Math.sin(an) * r;
      if (!H.canWalk || H.canWalk(x, y)) { K.tx = x; K.ty = y; return; }
    }
    K.tx = K.hx; K.ty = K.hy;
  }
  function tick(dt, tt) {
    if (!built || !LIST.length) return;
    var p = H.getPos(), cam = H.camera, talkId = window.OBRA_hito && OBRA_hito.talking ? (OBRA_hito.talking() || {}).id : null;
    var photo = document.body.classList.contains('photo') || SATSUEI, Wd = window.innerWidth, Hd = window.innerHeight;
    LIST.forEach(function (K) {
      var dP = Math.hypot(K.x - p.x, K.y - p.y), near = dP < SHOW_R && !photo;
      if (near && !K.made) make(K);
      if (!K.made) return;
      K.g.visible = near; K.sh.visible = near; if (!near) { if (K.tag.style.display !== 'none') K.tag.style.display = 'none'; return; }
      var d = K.d, sp = (d['速さ'] || 1) * 1.1, talking = talkId === 'ky_' + d.id, moving = false;
      if (talking || (K.lead && talkId === 'ky_' + K.lead.d.id)) {              // 話している間は 止まって こちらを向く
        K.ang += wrap(Math.atan2(p.x - K.x, p.y - K.y) - K.ang) * Math.min(1, dt * 6);
      } else if (K.lead) {                                                        // ついて行く
        var L = K.lead, of = d['ずらし'] || [1, 1], ca = Math.cos(L.ang), sa = Math.sin(L.ang);
        var gx = L.x + of[0] * ca - of[1] * sa, gy = L.y - of[0] * sa - of[1] * ca, dx = gx - K.x, dy = gy - K.y, dd = Math.hypot(dx, dy);
        if (dd > 0.25) { var st = Math.min(dd, (L.mv > 0.1 ? sp * 1.25 : sp) * dt * (dd > 4 ? 2 : 1)); K.x += dx / dd * st; K.y += dy / dd * st; moving = true; K.ang += wrap(Math.atan2(dx, dy) - K.ang) * Math.min(1, dt * 5); }
        else K.ang += wrap(L.ang - K.ang) * Math.min(1, dt * 3);
      } else if (K.wait > 0) { K.wait -= dt; }
      else {
        var ex = K.tx - K.x, ey = K.ty - K.y, ed = Math.hypot(ex, ey);
        if (ed < 0.3) { K.wait = d['道'] ? rnd(0.5, 2) : rnd(1.5, 6); pickTarget(K); }
        else {
          var s2 = Math.min(ed, sp * dt), nx = K.x + ex / ed * s2, ny = K.y + ey / ed * s2;
          if (H.canWalk && !d['道'] && !H.canWalk(nx, ny)) { pickTarget(K); K.wait = 0.4; }
          else { K.x = nx; K.y = ny; moving = true; K.ang += wrap(Math.atan2(ex, ey) - K.ang) * Math.min(1, dt * 5); }
        }
      }
      K.mv += ((moving ? 1 : 0) - K.mv) * Math.min(1, dt * 6);
      K.ph += dt * (d['バイク'] ? 14 : 8.5) * (0.3 + 0.7 * K.mv);
      var gz = H.ground(K.x, K.y, K.z); if (isFinite(gz)) K.z += (gz - K.z) * Math.min(1, dt * 10);
      var fl = d['浮く'] || 0, hop = d['はねる'] ? Math.abs(Math.sin(K.ph * 0.5)) * 0.22 * (0.4 + 0.6 * K.mv) : 0;
      var bob = (d['バイク'] ? 0.02 * Math.sin(K.ph * 2.3) : Math.abs(Math.sin(K.ph)) * 0.07 * K.mv) + hop + (fl ? 0.12 * Math.sin(tt * 1.7 + K.face) : 0);
      K.g.position.set(K.x, K.z + fl + bob, -K.y); K.sh.position.set(K.x, K.z + 0.04, -K.y);
      if (K.pl) {                                                                  // 絵: いつも こちらを向く。歩く向きで 左右を 入れかえる
        var cy = Math.atan2(cam.position.x - K.x, cam.position.z + K.y); K.g.rotation.y = cy;
        var rx = Math.cos(cy), ry = -Math.sin(cy), side = Math.sin(K.ang) * rx + Math.cos(K.ang) * ry;   // 歩く向きが 画面の 右か 左か
        if (Math.abs(side) > 0.25) K.face = side > 0 ? 1 : -1; if (!K.face) K.face = 1;
        if (d.oshou && d.oshou['むき固定']) K.pl.scale.x = 1;     // 着物の 合わせが うらがえると 左前になる → うらがえさない
        else K.pl.scale.x += ((K.face > 0 ? -1 : 1) - K.pl.scale.x) * Math.min(1, dt * 10);   // もとの絵は 右向きが 多い → 右へ歩くとき そのまま
        K.pl.rotation.z = (d['バイク'] ? 0.015 : 0.07) * Math.sin(K.ph) * K.mv;
        var nk = 1 - 0.5 * NIGHT; K.mat.color.setRGB(nk, nk, nk * 1.05);
      } else {                                                                     // アバター: 歩く向きを向いて ゆらゆら
        K.g.rotation.y = Math.PI - K.ang; K.g.rotation.z = 0.06 * Math.sin(K.ph) * K.mv;
      }
      if (K.t) { K.t.x = K.x; K.t.y = K.y; K.t.z = K.z; }
      // 名前の札
      var show = dP < TAG_R && !talkId;
      if (show) { V3.set(K.x, K.z + fl + K.top + 0.35, -K.y).project(cam); show = V3.z < 1 && Math.abs(V3.x) < 1.1 && V3.y > -1.1 && V3.y < 1.2; }
      if (show) { var sc = Math.max(0.7, Math.min(1, 12 / Math.max(1, dP))); K.tag.style.transform = 'translate(' + ((V3.x + 1) / 2 * Wd).toFixed(1) + 'px,' + ((1 - V3.y) / 2 * Hd).toFixed(1) + 'px) translate(-50%,-100%) scale(' + sc.toFixed(2) + ')'; }
      var dsp = show ? 'block' : 'none'; if (K.tag.style.display !== dsp) K.tag.style.display = dsp;
    });
  }
  function wrap(a) { while (a > Math.PI) a -= 6.283185; while (a < -Math.PI) a += 6.283185; return a; }

  // ================= 差しこむ =================
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: '作品のキャラクター',
    build: function (host) { H = host; dataP.then(function (j) { D = j; return window.OBRA_KOYOMI ? new Promise(function (r) { OBRA_KOYOMI.when(r); }) : null; }).then(function () { try { buildAll(); } catch (e) { console.error('kyara', e); } }).catch(function (e) { console.error('kyara: 設計図 kyara.json を読めませんでした', e); }); },
    night: function (n) { NIGHT = n; },
    tick: function (dt, tt) { try { tick(dt, tt); } catch (e) { console.error('kyara tick', e); built = false; } }
  });
  window.OBRA_kyara = {          // 確かめ用(自動チェックが使う)
    list: function () { return LIST.map(function (K) { return { id: K.d.id, name: K.d['名前'], x: +K.x.toFixed(1), y: +K.y.toFixed(1), z: +K.z.toFixed(2), made: K.made, oshou: !!K.d.oshou, first: serifu(K).hajime, vis: !!(K.g && K.g.visible), mv: +K.mv.toFixed(2) }; }); },
    go: function (id, back) { var K = null; LIST.forEach(function (q) { if (q.d.id === id) K = q; }); if (!K) return false; var b = back === undefined ? 3.2 : back; __obra.at(K.x, K.y - b, 0, 0.05); return true; }
  };
})();
