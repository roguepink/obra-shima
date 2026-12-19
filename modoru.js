/* 島から出るときに 1回たずねる(2026-12-19 ノブさん「戻るボタンを押すと 一気に元の画面に戻っちゃうから、1回 戻りますか みたいな質問をおいて」)
   ・スマホ・ブラウザの「戻る」(← ボタン・画面のはしを横になぞる・Android の戻る)を押すと、すぐには出ずに「島から出ますか?」と聞く。
   ・「島にのこる」→ そのまま歩ける。「島から出る」→ 本当に 前のページへ。
   ・しくみ: 歩きはじめたときに 履歴を1つ足しておき(history.pushState)、戻るで それが消えたら(popstate)たずねる。
   ・?satsuei=1(撮影モード)・?modoru=0 では 何もしない。 */
(function () {
  'use strict';
  var QS = location.search || '';
  if (/[?&]modoru=0/.test(QS) || /[?&]satsuei=1/.test(QS)) return;
  if (!window.history || !history.pushState) return;
  var armed = false, leaving = false, box = null;

  function arm() {
    if (armed) return; armed = true;
    try { history.pushState({ obraShima: 1 }, '', location.href); } catch (e) { armed = false; }
  }
  function css() {
    var st = document.createElement('style');
    st.textContent = [
      '#mdBox{position:fixed;inset:0;z-index:40;display:flex;align-items:center;justify-content:center;background:rgba(5,8,20,.55);padding:20px}',
      '#mdBox[hidden]{display:none}',
      '#mdBox .in{width:min(340px,100%);padding:20px 18px 16px;border-radius:18px;background:rgba(14,20,40,.96);border:1px solid rgba(227,194,122,.6);color:#f3ecda;text-align:center;font-family:"Hiragino Sans",sans-serif;box-shadow:0 10px 40px rgba(0,0,0,.5)}',
      '#mdBox b{display:block;font-size:18px;color:#e3c27a;margin-bottom:8px}',
      '#mdBox p{margin:0 0 16px;font-size:13.5px;line-height:1.7;color:#c8c0aa}',
      '#mdBox .bt{display:grid;gap:9px}',
      '#mdBox button{font:800 16px/1 "Hiragino Sans",sans-serif;border-radius:999px;padding:13px 16px;cursor:pointer}',
      '#mdBox .stay{background:linear-gradient(180deg,#ffe6ad,#ffbf5a);color:#2a1a08;border:1px solid rgba(255,214,140,.9)}',
      '#mdBox .go{background:transparent;color:#f3ecda;border:1px solid rgba(227,194,122,.55);font-weight:700;font-size:14px}'
    ].join('\n');
    document.head.appendChild(st);
  }
  function ask() {
    if (!box) {
      css();
      box = document.createElement('div'); box.id = 'mdBox'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-modal', 'true'); box.setAttribute('aria-label', '島から出ますか');
      box.innerHTML = '<div class="in"><b>島から出ますか?</b><p>出ると、いまの場所は 残りません。<br>もう一度 入ると、はじめの場所からです。</p><div class="bt"><button type="button" class="stay">島にのこる</button><button type="button" class="go">島から出る</button></div></div>';
      box.querySelector('.stay').addEventListener('click', stay);
      box.querySelector('.go').addEventListener('click', leave);
      document.body.appendChild(box);
    }
    box.hidden = false;
    try { box.querySelector('.stay').focus({ preventScroll: true }); } catch (e) {}
  }
  function stay() { box.hidden = true; armed = false; arm(); }
  function leave() { leaving = true; box.hidden = true; history.back(); }

  window.addEventListener('popstate', function () {
    if (leaving || !armed) return;
    armed = false;     // 足しておいた 1つが 消えた = 戻るを押した
    ask();
  });
  // 歩きはじめたら(はじめの画面のボタン)見張りを入れる。ボタンをさわらない人のために、さわった・押したでも入れる
  function hook() {
    ['start', 'startCalle'].forEach(function (id) { var b = document.getElementById(id); if (b) b.addEventListener('click', function () { setTimeout(arm, 50); }); });
    var once = function () { arm(); window.removeEventListener('pointerdown', once, true); window.removeEventListener('keydown', once, true); };
    window.addEventListener('pointerdown', once, true); window.addEventListener('keydown', once, true);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', hook); else hook();

  window.OBRA_modoru = { armed: function () { return armed; }, asking: function () { return !!(box && !box.hidden); } };   // 試し用
})();
