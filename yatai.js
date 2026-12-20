/* yatai: 花火の浜の 屋台の 店の人に 話しかける・注文する・食べ歩き帳(2026-12-19 人の係)
   ノブさん「屋台に入っても、誰も話しかけられないのが意味がわからない。行っても何もイベントが起きないのが面白くない。何か面白い仕組みを」
   ・店の人の 体と 立つ所は 花火の浜(hamabe.js・hamabe.json)。体は hito.js の「まとめて描く人」。ここでは 話す・注文する だけを 足す(描く回数は ふやさない)。
   ・話す中身は 設計図 sekkeizu/machi/yatai.json(店ごと。店は 看板の字「名」で つなぐ)。話す画面は hito.js と同じ(addTalker)。
   ・近づくと「💬 ◯◯さんに話しかける」→ ひとこと →「🛒 注文する / 💬 もっと話す / 📖 食べ歩き帳 / またね」。
   ・注文した品は 手に持つ(画面の右上に「🦑 イカ焼き 😋食べる」)。食べ物は 地面に 置かない。好きな時に 食べる → ひとこと。
   ・今日の おすすめ(日本の日付で 毎日かわる)は おまけで もう1つ。1つの店の3品を ぜんぶ食べると ひみつの「まかない」。18品で 名人。
   ・覚えるのは この端末だけ(localStorage。なくても動く)。お金は いっさい 動かない。音は 出さない。
   ・撮影モード(?satsuei=1)・写真モードでは 出さない。?yatai=0 / ?hamabe=0 で 入らない。古い iPhone でも動くよう var と function だけ。 */
(function () {
  'use strict';
  var OFF = /[?&](yatai|hamabe)=0/.test(location.search), SATSUEI = /[?&]satsuei=1/.test(location.search);
  if (OFF) return;
  var H = null, Y = null, SHOPS = [], READY = false, tries = 0, waitT = 0, UI = null;
  var KEY = 'obra_yatai_v1', M = { held: null, ate: {}, visit: {}, tip: 0, meijin: 0 };
  var dataP = fetch('yatai.json?t=' + Date.now()).then(function (r) { if (!r.ok) throw new Error('yatai.json'); return r.json(); });

  function rnd(n) { return Math.floor(Math.random() * n); }
  function load() { try { var o = JSON.parse(localStorage.getItem(KEY) || 'null'); if (o) { M.held = o.held || null; M.ate = o.ate || {}; M.visit = o.visit || {}; M.tip = o.tip || 0; M.meijin = o.meijin || 0; } } catch (e) { } }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(M)); } catch (e) { } }
  function jstDay() { return new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10); }
  function hashStr(t) { var h = 2166136261; for (var i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  function fill(t, o) { t = String(t || ''); for (var k in o) t = t.split('{' + k + '}').join(o[k]); return t; }
  function word(k, o) { return fill(((Y && Y['ことば']) || {})[k] || '', o || {}); }

  // ================= 店の じゅんび(花火の浜と 店の人が できてから) =================
  function findCfg(sh) {
    var S = Y['店'] || {}; if (S[sh['名']]) return S[sh['名']];
    for (var k in S) if (S[k]['種類'] && S[k]['種類'] === sh['種類']) return S[k];
    return null;
  }
  function setup() {
    var hm = null; try { hm = window.OBRA_hamabe && window.OBRA_hamabe(); } catch (e) { hm = null; }
    if (!Y || !hm || !hm.cfg || !window.OBRA_hito || !OBRA_hito.addTalker) return false;
    var crew = OBRA_hito.crowd ? OBRA_hito.crowd('屋台の店の人') : null;
    if (!crew) return false;                             // 店の人を 描き終わるまで 待つ(立つ所を そろえるため)
    var Z = hm.cfg['会場'] && hm.cfg['会場']['屋台']; if (!Z) return true;
    var shops = Z['店'] || [], gap = Z['間'] || 8, yF = Z['y'][0];
    shops.forEach(function (sh, k) {
      var C = findCfg(sh); if (!C) return;
      var cx = Z['x'][0] + gap * k, m = null;
      crew.forEach(function (q) { if (!m && Math.abs(q.x - cx) < gap / 2 && Math.abs(q.y - yF) < 4) m = q; });
      var p0 = (sh['店の人'] || [])[0] || {}, x = m ? m.x : cx + (p0['x'] || 0), y = m ? m.y : yF + (p0['y'] || 1.2), z = m ? m.z : null;
      var S = { k: k, name: sh['名'], C: C, cx: cx };
      S.t = OBRA_hito.addTalker({ id: C.id || ('yatai' + k), '名前': C['名前'], '呼び名': C['呼び名'], '肩書き': C['肩書き'], x: x, y: y, z: z, r: 5, talk: function (api) { return talk(api, S); } });
      SHOPS.push(S);
    });
    console.log('yatai: 屋台の店の人 ' + SHOPS.length + ' 人に 話しかけられる');
    return true;
  }

  // ================= 品・おすすめ・食べ歩き帳 =================
  function items(S) { return (S.C['品'] || []).slice(0, 3); }
  function osusume(S) { var n = items(S).length; return n ? hashStr(jstDay() + '|' + S.name) % n : -1; }
  function itemOf(sname, i) { var S = null; SHOPS.forEach(function (q) { if (q.name === sname) S = q; }); if (!S) return null; return i === 3 ? S.C['まかない'] : items(S)[i]; }
  function ateKey(S, i) { return S.name + ':' + i; }
  function ateCount(S) { var n = 0; items(S).forEach(function (it, i) { if (M.ate[ateKey(S, i)]) n++; }); return n; }
  function makanaiOK(S) { return !!S.C['まかない'] && items(S).length > 0 && ateCount(S) >= items(S).length; }
  function totalAte() { var n = 0, all = 0; SHOPS.forEach(function (S) { items(S).forEach(function (it, i) { all++; if (M.ate[ateKey(S, i)]) n++; }); }); return { n: n, all: all }; }
  function heldItem() { return M.held ? itemOf(M.held.s, M.held.i) : null; }

  function hold(S, i, n) { M.held = { s: S.name, i: i, n: n }; save(); chipDraw(true); }
  function eat() {
    var it = heldItem(); if (!it) { M.held = null; save(); chipDraw(false); return null; }
    var S = null; SHOPS.forEach(function (q) { if (q.name === M.held.s) S = q; });
    var L = it['ひとこと'] || ['おいしい!'], msg = it['絵'] + ' ' + L[rnd(L.length)], before = S ? makanaiOK(S) : false;
    var k = M.held.s + ':' + M.held.i; M.ate[k] = (M.ate[k] || 0) + 1;
    M.held.n--; if (M.held.n <= 0) M.held = null;
    var extra = [];
    if (S && !before && makanaiOK(S)) extra.push(word('まかない解禁', { '店': S.name, '品': S.C['まかない']['名'] }));
    var T = totalAte(); if (T.all && T.n >= T.all && !M.meijin) { M.meijin = 1; extra.push(word('名人')); }
    save(); chipDraw(false);
    toast(msg, 3000);
    if (extra.length) setTimeout(function () { toast(extra.join('\n'), 4200); }, 3100);
    return msg;
  }
  function bookText() {
    var T = totalAte(), out = [word('帳の題') + '(食べた品 ' + T.n + ' / ' + T.all + ')'];
    SHOPS.forEach(function (S) {
      var row = S.name + '  ';
      items(S).forEach(function (it, i) { row += (M.ate[ateKey(S, i)] ? it['絵'] : '?') + ' '; });
      if (S.C['まかない']) row += M.ate[ateKey(S, 3)] ? S.C['まかない']['絵'] : (makanaiOK(S) ? '🤫' : '');
      out.push(row);
    });
    if (M.meijin) out.push('🏅 浜の食いしんぼう名人');
    return out.join('\n');
  }

  // ================= 話す(hito.js の 画面で) =================
  // 場面 = { t: 言葉, big: 大きな字, ch: [{ label, go }], wait, act, then }(hito.js と同じ)
  function talk(api, S) {
    var C = S.C, v = M.visit[S.name] || 0, first;
    M.visit[S.name] = v + 1; save();
    if (!v && C['はじめて']) first = [{ t: C['はじめて'] }];
    else if (v >= 2 && C['常連'] && C['常連'].length && Math.random() < 0.35) first = [{ t: C['常連'][rnd(C['常連'].length)] }];
    else first = api.lines(C['せりふ'] || {}, 'obra_yatai_ev_' + S.name);
    if (!first.length) first = [{ t: 'いらっしゃい!' }];
    return first.concat([menu(api, S)]);
  }
  function menu(api, S) {
    var C = S.C, o = osusume(S), it = items(S)[o];
    return {
      t: it ? fill(C['おすすめの言い方'] || '今日の おすすめは {品}!', { '品': it['絵'] + ' ' + it['名'] }) : 'なんに しましょう?',
      ch: [
        { label: '🛒 注文する', go: function () { return order(api, S); } },
        { label: '💬 もっと話す', go: function () { return api.pick(C['せりふ'] || {}, 'obra_yatai_ev_' + S.name).concat([menu(api, S)]); } },
        { label: '📖 食べ歩き帳', go: function () { return [{ t: bookText() }, menu(api, S)]; } },
        { label: 'またね', go: function () { return [{ t: C['またね'] || 'ありがとう!' }]; } }
      ]
    };
  }
  function order(api, S) {
    var h = heldItem();
    if (h) return [{ t: word('持ったまま', { '品': h['絵'] + ' ' + h['名'] }), ch: [
      { label: '😋 いま 食べる', go: function () { var m = eat(); return [{ t: m || 'ごちそうさま!' }].concat(order(api, S)); } },
      { label: 'あとにする', go: function () { return [menu(api, S)]; } }
    ] }];
    var o = osusume(S), list = items(S).map(function (it, i) { return { label: it['絵'] + ' ' + it['名'] + (i === o ? '  ★おすすめ' : ''), go: function () { return serve(S, i, i === o); } }; });
    if (makanaiOK(S)) { var mk = S.C['まかない']; list.push({ label: '🤫 ' + mk['名'] + '(ひみつの まかない)', go: function () { return serve(S, 3, false); } }); }
    list.push({ label: 'やっぱり やめる', go: function () { return [menu(api, S)]; } });
    return [{ t: 'どれに する?', ch: list }];
  }
  function serve(S, i, osu) {
    var C = S.C, it = i === 3 ? C['まかない'] : items(S)[i], n = osu ? 2 : 1;
    var out = [
      { t: C['作る'] || 'はい、ただいま…', wait: 1200 },
      { t: (i === 3 && it['出す'] ? it['出す'] : fill(C['出す'] || 'はい、{品}!', { '品': it['名'] })) + (osu && C['おまけ'] ? '\n' + C['おまけ'] : ''), big: it['絵'] + (n > 1 ? ' ×' + n : ''), act: function () { hold(S, i, n); } }
    ];
    if (M.tip < 2) out.push({ t: word('食べ方'), act: function () { M.tip++; save(); } });
    return out;
  }

  // ================= 画面(手に持った品・ひとこと) =================
  var CSS = [
    '#ytChip{position:absolute;right:max(12px,env(safe-area-inset-right));top:46%;z-index:4;display:flex;align-items:center;gap:6px;padding:6px 6px 6px 11px;border-radius:999px;background:rgba(14,20,40,.78);border:1px solid rgba(255,207,112,.55);color:#fff1da;font:700 13px/1.2 "Hiragino Sans","Noto Sans JP",sans-serif;-webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:0 3px 12px rgba(0,0,0,.3);max-width:min(300px,70vw)}',
    '#ytChip .e{font-size:20px;line-height:1}',
    '#ytChip .n{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}',
    '#ytChip button{border:0;border-radius:999px;padding:7px 12px;min-height:34px;font:800 13.5px/1 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;background:linear-gradient(180deg,#ffe6ad,#ffbf5a);color:#2a1a08;white-space:nowrap}',
    '#ytChip.pop{animation:ytPop .6s}@keyframes ytPop{0%{transform:scale(.6)}60%{transform:scale(1.12)}100%{transform:scale(1)}}',
    '#ytToast{position:absolute;left:50%;top:34%;transform:translateX(-50%);z-index:8;padding:10px 16px;border-radius:14px;background:rgba(255,250,240,.96);color:#2b2116;font:800 15px/1.55 "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif;max-width:86vw;text-align:center;white-space:pre-line;opacity:0;transition:opacity .3s;pointer-events:none;box-shadow:0 4px 16px rgba(0,0,0,.35)}',
    'body.photo #ytChip,body.photo #ytToast,body.satsuei #ytChip,body.satsuei #ytToast{display:none !important}',
    '@media (prefers-reduced-motion: reduce){#ytChip.pop{animation:none}}'
  ].join('\n');
  function makeUI() {
    if (UI || SATSUEI) return;
    var st = document.createElement('style'); st.textContent = CSS; document.head.appendChild(st);
    var chip = document.createElement('div'); chip.id = 'ytChip'; chip.hidden = true;
    chip.innerHTML = '<span class="e"></span><span class="n"></span><button type="button">😋 食べる</button>';
    var toastEl = document.createElement('div'); toastEl.id = 'ytToast'; toastEl.hidden = true; toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(chip); document.body.appendChild(toastEl);
    chip.querySelector('button').addEventListener('click', function (e) { e.stopPropagation(); eat(); });
    UI = { chip: chip, e: chip.querySelector('.e'), n: chip.querySelector('.n'), toast: toastEl };
  }
  var toastT = null;
  function toast(t, ms) { if (!UI) return; UI.toast.textContent = t; UI.toast.hidden = false; UI.toast.style.opacity = 1; clearTimeout(toastT); toastT = setTimeout(function () { UI.toast.style.opacity = 0; setTimeout(function () { UI.toast.hidden = true; }, 350); }, ms || 3000); }
  function chipDraw(pop) {
    if (!UI) return;
    var it = READY ? heldItem() : null;
    if (!it) { UI.chip.hidden = true; return; }
    UI.e.textContent = it['絵']; UI.n.textContent = it['名'] + (M.held.n > 1 ? ' ×' + M.held.n : '');
    UI.chip.setAttribute('aria-label', it['名'] + 'を 持っています');
    if (pop) { UI.chip.classList.remove('pop'); void UI.chip.offsetWidth; UI.chip.classList.add('pop'); }
    chipVis();
  }
  function chipVis() {
    if (!UI) return;
    var it = READY && M.held, intro = document.getElementById('intro'), mn = document.getElementById('menu');
    var on = !!it && !(intro && !intro.hidden && intro.offsetWidth > 0) && !(mn && !mn.hidden) && (!H || !H.view || H.view() === 'walk');
    if (UI.chip.hidden === on) UI.chip.hidden = !on;
  }

  // ================= 毎コマ =================
  function tick(dt) {
    if (!READY) {
      waitT += dt || 0.016; if (waitT < 0.5) return; waitT = 0;
      if (tries++ > 600) return;                         // 5分 待っても 浜ができなければ あきらめる(浜が ない島など)
      try { if (setup()) { READY = true; chipDraw(false); } } catch (e) { console.error('yatai', e); tries = 1e9; }
      return;
    }
    waitT += dt || 0.016; if (waitT > 0.25) { waitT = 0; chipVis(); }
  }

  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: 'yatai',
    build: function (host) {
      H = host; load(); makeUI();
      dataP.then(function (j) { Y = j; }).catch(function (e) { console.error('yatai: 設計図 yatai.json を読めませんでした', e); });
    },
    tick: function (dt) { tick(dt); }
  });

  // 確かめ用(自動チェックが使う)
  window.OBRA_yatai = {
    ready: function () { return READY; },
    shops: function () { return SHOPS.map(function (S) { return { name: S.name, id: S.t.d.id, who: S.C['名前'], x: S.t.x, y: S.t.y, z: S.t.z, osusume: osusume(S), ate: ateCount(S), makanai: makanaiOK(S) }; }); },
    state: function () { return { held: M.held, ate: M.ate, visit: M.visit, total: totalAte(), chip: UI ? (UI.chip.hidden ? null : UI.chip.textContent) : null, toast: UI && !UI.toast.hidden ? UI.toast.textContent : null }; },
    eat: eat, book: bookText,
    reset: function () { M = { held: null, ate: {}, visit: {}, tip: 0, meijin: 0 }; save(); chipDraw(false); }
  };
})();
