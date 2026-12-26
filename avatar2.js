/* アバター 第2版(2026-12-19 ノブさん「案B+案C」→「ア: 立体を作りこむ。かわいさ・表現力を。軽く」)
 *   体の形は1つ(ふつう・ちび)。違いは 色・顔の絵・髪・頭の物・上・下・小物 で出す。
 *   ・髪は「毛先のとがった房」を重ねる(アニメの髪)。髪のツヤ(天使の輪)は 塗りで出す。
 *   ・顔は絵(描き場に描いて 頭の前に貼る)。表情は 絵を替えるだけ。
 *   ・塗りは 自前の段の塗り(影は 少しむらさき寄り・ふちに光)。ふちどり線は 服の色の濃い色。
 *   ・部分の しるし(aP): 0=体 1=左足 2=右足 3=左腕 4=右腕 5=左の前腕 6=右の前腕 7=頭(首から上)
 *   島では islandGeo(軽い形・ほかの人)、記念撮影では doll(作りこんだ形)を使う。見た目は encode/decode で 数の並びにして送る。
 */
(function () {
  'use strict';
  var SKINS = ['#fbdcc6', '#f3cdb0', '#e2ac86', '#b97c58', '#7f5038'];
  var HAIR_C = ['#3a2c3e', '#5a3a2c', '#8a5232', '#c8894e', '#f0cf86', '#e3e6ee', '#f19ab8', '#86a8e6', '#a77fd6'];
  var EYE_C = ['#7a4a2e', '#3a64b8', '#2f8a68', '#9a4a8e', '#c07a28', '#5a5a74', '#d04a5a'];

  // 見本。色は 合う組み合わせだけ。
  var LOOKS = [
    {"name": "ふわもこ", "body": "ふつう", "skin": 0, "hair": "ボブ", "hairC": 3, "eye": 0, "top": "コート", "topC": "#f4a9c0", "top2": "#fff7f0", "bot": "スカート", "botC": "#6a4f86", "leg": "#4a3a5a", "shoe": "#8a5242", "hat": "ニット", "item": "マフラー", "face": "えがお", "hatC": "#fff7f0", "itemC": "#ffd77a", "ahoge": true},
    {"name": "げんき", "kao": "きりっ", "body": "ふつう", "skin": 1, "hair": "ショート", "hairC": 0, "eye": 1, "top": "パーカー", "topC": "#5a92d6", "top2": "#f6f3ec", "bot": "ズボン", "botC": "#3e4658", "leg": "#3e4658", "shoe": "#f2efe8", "hat": "なし", "item": "なし", "face": "にこっ", "ahoge": true},
    {"name": "おしゃれ", "body": "ふつう", "skin": 0, "hair": "ロング", "hairC": 4, "eye": 2, "top": "コート", "topC": "#efe3cd", "top2": "#b98a5e", "bot": "スカート", "botC": "#7a4a3e", "leg": "#5a3e36", "shoe": "#5a3a2a", "hat": "ベレー", "item": "マフラー", "face": "ほほえみ", "hatC": "#c4464a", "itemC": "#c4464a"},
    {"name": "ツイン", "body": "ふつう", "skin": 0, "hair": "ツイン", "hairC": 6, "eye": 6, "top": "パーカー", "topC": "#fff2c8", "top2": "#f19ab8", "bot": "スカート", "botC": "#f19ab8", "leg": "#ffffff", "shoe": "#c4464a", "hat": "なし", "item": "なし", "face": "えがお"},
    {"name": "しずか", "body": "ふつう", "skin": 1, "hair": "ポニー", "hairC": 1, "eye": 5, "top": "コート", "topC": "#3e4a6e", "top2": "#d9c9a8", "bot": "ズボン", "botC": "#2e3446", "leg": "#2e3446", "shoe": "#3a2a24", "hat": "なし", "item": "マフラー", "face": "ほほえみ", "itemC": "#d9c9a8"},
    {"name": "ねこ", "body": "ふつう", "skin": 0, "hair": "ボブ", "hairC": 8, "eye": 4, "top": "パーカー", "topC": "#c9b6ec", "top2": "#fff7f0", "bot": "ショート", "botC": "#4a3a66", "leg": "#3a2e4a", "shoe": "#f2efe8", "hat": "ねこみみ", "item": "なし", "face": "えがお"},
    {"name": "サンタ", "body": "ふつう", "skin": 0, "hair": "ロング", "hairC": 3, "eye": 6, "top": "コート", "topC": "#d23a3a", "top2": "#fff7f0", "bot": "スカート", "botC": "#d23a3a", "leg": "#3a2a2a", "shoe": "#3a2a2a", "hat": "サンタ", "item": "なし", "face": "にこっ"},
    {"name": "ぽかぽか", "body": "ふつう", "skin": 1, "hair": "おだんご", "hairC": 2, "eye": 0, "top": "セーター", "topC": "#e6b04a", "top2": "#fff1d6", "bot": "スカート", "botC": "#4f6a4a", "leg": "#5a3e36", "shoe": "#6a3e2e", "hat": "なし", "item": "イヤーマフ", "face": "えがお", "itemC": "#f6efe6"},
    {"name": "もふもふ", "body": "ふつう", "skin": 0, "hair": "ショート", "hairC": 5, "eye": 1, "top": "ダウン", "topC": "#f2f0ea", "top2": "#8aa8d8", "bot": "ズボン", "botC": "#5a6a86", "leg": "#5a6a86", "shoe": "#7a5a42", "hat": "なし", "item": "マフラー", "face": "ほほえみ", "itemC": "#8aa8d8"},
    {"name": "スポーツ", "kao": "きりっ", "body": "ふつう", "skin": 2, "hair": "ショート", "hairC": 0, "eye": 4, "top": "パーカー", "topC": "#2e9a6a", "top2": "#f6f3ec", "bot": "ショート", "botC": "#2e3446", "leg": "#2e3446", "shoe": "#f2efe8", "hat": "キャップ", "item": "なし", "face": "にこっ", "hatC": "#2e3446", "ahoge": true},
    {"name": "ものしり", "body": "ふつう", "skin": 1, "hair": "ボブ", "hairC": 0, "eye": 5, "top": "セーター", "topC": "#7a8aa0", "top2": "#e8e2d4", "bot": "ズボン", "botC": "#4a4038", "leg": "#4a4038", "shoe": "#3a2a24", "hat": "なし", "item": "メガネ", "face": "ほほえみ", "itemC": "#5a3a2a"},
    {"name": "おんがく", "body": "ふつう", "skin": 0, "hair": "ポニー", "hairC": 7, "eye": 1, "top": "ダウン", "topC": "#3e4a6e", "top2": "#f2d27a", "bot": "ショート", "botC": "#2e3446", "leg": "#3a3a4a", "shoe": "#f2efe8", "hat": "なし", "item": "ヘッドホン", "face": "えがお", "itemC": "#f2d27a"},
    {"name": "おひめさま", "body": "ふつう", "skin": 0, "hair": "ロング", "hairC": 4, "eye": 3, "top": "コート", "topC": "#f7c7d8", "top2": "#fff7f0", "bot": "スカート", "botC": "#f7c7d8", "leg": "#ffffff", "shoe": "#e88aa8", "hat": "リボン", "item": "なし", "face": "えがお", "hatC": "#e86a90"},
    {"name": "こもれび", "body": "ふつう", "skin": 1, "hair": "ロング", "hairC": 1, "eye": 2, "top": "セーター", "topC": "#b8d4a8", "top2": "#fff7ea", "bot": "スカート", "botC": "#6a7a4e", "leg": "#5a4a3a", "shoe": "#6a4a32", "hat": "ベレー", "item": "なし", "face": "ほほえみ", "hatC": "#6a7a4e"},
    {"name": "よぞら", "body": "ふつう", "skin": 0, "hair": "ポニー", "hairC": 8, "eye": 3, "top": "コート", "topC": "#2e2e4e", "top2": "#c9b6ec", "bot": "スカート", "botC": "#4a3a66", "leg": "#2a2438", "shoe": "#2a2438", "hat": "ねこみみ", "item": "マフラー", "face": "えがお", "itemC": "#c9b6ec"},
    {"name": "ひだまり", "body": "ふつう", "skin": 2, "hair": "ボブ", "hairC": 2, "eye": 4, "top": "ダウン", "topC": "#f0a04a", "top2": "#fff1d6", "bot": "ズボン", "botC": "#5a4a3e", "leg": "#5a4a3e", "shoe": "#3a2a24", "hat": "ニット", "item": "なし", "face": "にこっ", "hatC": "#fff1d6"},
    {"name": "うみ", "kao": "きりっ", "body": "ふつう", "skin": 1, "hair": "ショート", "hairC": 7, "eye": 1, "top": "パーカー", "topC": "#4ab0c8", "top2": "#ffffff", "bot": "ショート", "botC": "#2e5a7a", "leg": "#2e5a7a", "shoe": "#ffffff", "hat": "キャップ", "item": "なし", "face": "えがお", "hatC": "#ffffff", "ahoge": true},
    {"name": "いちご", "body": "ふつう", "skin": 0, "hair": "ツイン", "hairC": 0, "eye": 6, "top": "セーター", "topC": "#ffffff", "top2": "#e84a5a", "bot": "スカート", "botC": "#e84a5a", "leg": "#ffffff", "shoe": "#a03040", "hat": "リボン", "item": "なし", "face": "えがお", "hatC": "#e84a5a"},
    {"name": "ゆき", "body": "ふつう", "skin": 0, "hair": "ロング", "hairC": 5, "eye": 1, "top": "コート", "topC": "#ffffff", "top2": "#a8c8f0", "bot": "スカート", "botC": "#a8c8f0", "leg": "#ffffff", "shoe": "#a8c8f0", "hat": "ニット", "item": "イヤーマフ", "face": "ほほえみ", "hatC": "#a8c8f0", "itemC": "#ffffff"},
    {"name": "どんぐり", "kao": "きりっ", "body": "ふつう", "skin": 3, "hair": "ショート", "hairC": 1, "eye": 0, "top": "コート", "topC": "#8a5a3a", "top2": "#e8d4b0", "bot": "ズボン", "botC": "#3e3a34", "leg": "#3e3a34", "shoe": "#2a1e18", "hat": "なし", "item": "マフラー", "face": "にこっ", "itemC": "#e8a040"},
    {"name": "さくら", "body": "ふつう", "skin": 0, "hair": "おだんご", "hairC": 6, "eye": 2, "top": "パーカー", "topC": "#ffd6e2", "top2": "#ffffff", "bot": "スカート", "botC": "#8a6aa8", "leg": "#ffffff", "shoe": "#e88aa8", "hat": "なし", "item": "なし", "face": "えがお"},
    {"name": "ひかり", "body": "ふつう", "skin": 4, "hair": "ポニー", "hairC": 0, "eye": 4, "top": "ダウン", "topC": "#f2d27a", "top2": "#ffffff", "bot": "ズボン", "botC": "#3e4658", "leg": "#3e4658", "shoe": "#f2efe8", "hat": "なし", "item": "ヘッドホン", "face": "にこっ", "itemC": "#ffffff"},
    {"name": "たんけん", "kao": "きりっ", "body": "ふつう", "skin": 2, "hair": "ショート", "hairC": 3, "eye": 2, "top": "コート", "topC": "#6a7a4e", "top2": "#e8d4b0", "bot": "ズボン", "botC": "#5a4a3a", "leg": "#5a4a3a", "shoe": "#4a3428", "hat": "キャップ", "item": "なし", "face": "えがお", "hatC": "#e8d4b0", "ahoge": true},
    {"name": "ちびねこ", "body": "ちび", "skin": 0, "hair": "ボブ", "hairC": 3, "eye": 0, "top": "パーカー", "topC": "#f4a9c0", "top2": "#ffffff", "bot": "ショート", "botC": "#6a4f86", "leg": "#ffffff", "shoe": "#f19ab8", "hat": "ねこみみ", "item": "なし", "face": "えがお"},
    {"name": "ちびサンタ", "body": "ちび", "skin": 0, "hair": "ショート", "hairC": 2, "eye": 1, "top": "コート", "topC": "#d23a3a", "top2": "#fff7f0", "bot": "ズボン", "botC": "#3a2a2a", "leg": "#3a2a2a", "shoe": "#3a2a2a", "hat": "サンタ", "item": "なし", "face": "にこっ"},
    {"name": "ちびゆき", "body": "ちび", "skin": 1, "hair": "ツイン", "hairC": 4, "eye": 1, "top": "ダウン", "topC": "#bcd8f6", "top2": "#ffffff", "bot": "スカート", "botC": "#7a9ad0", "leg": "#ffffff", "shoe": "#7a9ad0", "hat": "ニット", "item": "なし", "face": "えがお", "hatC": "#ffffff"},
    {"name": "ちびげんき", "kao": "きりっ", "body": "ちび", "skin": 1, "hair": "ショート", "hairC": 0, "eye": 4, "top": "パーカー", "topC": "#f0a04a", "top2": "#ffffff", "bot": "ショート", "botC": "#3e4658", "leg": "#3e4658", "shoe": "#ffffff", "hat": "キャップ", "item": "なし", "face": "にこっ", "hatC": "#3e4658", "ahoge": true},
    {"name": "ちびリボン", "body": "ちび", "skin": 0, "hair": "ロング", "hairC": 1, "eye": 3, "top": "セーター", "topC": "#c9b6ec", "top2": "#ffffff", "bot": "スカート", "botC": "#e88aa8", "leg": "#ffffff", "shoe": "#e88aa8", "hat": "リボン", "item": "なし", "face": "えがお", "hatC": "#e86a90"},
    {"name": "ちびめがね", "body": "ちび", "skin": 2, "hair": "ボブ", "hairC": 0, "eye": 5, "top": "セーター", "topC": "#5a92d6", "top2": "#ffffff", "bot": "ズボン", "botC": "#4a4038", "leg": "#4a4038", "shoe": "#3a2a24", "hat": "なし", "item": "メガネ", "face": "ほほえみ", "itemC": "#3a2a2a"},
    {"name": "ちびもこ", "body": "ちび", "skin": 0, "hair": "おだんご", "hairC": 3, "eye": 0, "top": "コート", "topC": "#fff1d6", "top2": "#d8a868", "bot": "スカート", "botC": "#b0413e", "leg": "#5a3e36", "shoe": "#6a3e2e", "hat": "なし", "item": "マフラー", "face": "えがお", "itemC": "#b0413e"},
    {"name": "おとうさん", "kao": "きりっ", "body": "おとこ", "skin": 1, "hair": "さっぱり", "hairC": 0, "eye": 0, "top": "コート", "topC": "#3e4a6e", "top2": "#d9c9a8", "bot": "ズボン", "botC": "#3e3a34", "leg": "#3e3a34", "shoe": "#3a2a24", "hat": "なし", "item": "マフラー", "itemC": "#c4464a", "face": "ほほえみ"},
    {"name": "クール", "kao": "きりっ", "body": "おとこ", "skin": 0, "hair": "ツンツン", "hairC": 0, "eye": 5, "top": "ダウン", "topC": "#2e3446", "top2": "#7a8aa0", "bot": "ズボン", "botC": "#2e2e4e", "leg": "#2e2e4e", "shoe": "#f2efe8", "hat": "なし", "item": "なし", "face": "ほほえみ"},
    {"name": "やさしい", "kao": "きりっ", "body": "おとこ", "skin": 1, "hair": "さっぱり", "hairC": 2, "eye": 0, "top": "セーター", "topC": "#d9c9a8", "top2": "#f6f3ec", "bot": "ズボン", "botC": "#5a4a3a", "leg": "#5a4a3a", "shoe": "#5a3a2a", "hat": "なし", "item": "メガネ", "itemC": "#5a3a2a", "face": "えがお"},
    {"name": "ワイルド", "kao": "きりっ", "body": "おとこ", "skin": 3, "hair": "ツンツン", "hairC": 1, "eye": 4, "top": "パーカー", "topC": "#f0a04a", "top2": "#f6f3ec", "bot": "ズボン", "botC": "#3e4658", "leg": "#3e4658", "shoe": "#2a1e18", "hat": "キャップ", "hatC": "#2e3446", "item": "なし", "face": "にこっ"},
    {"name": "ジェントル", "kao": "きりっ", "body": "おとこ", "skin": 0, "hair": "さっぱり", "hairC": 5, "eye": 5, "top": "コート", "topC": "#b98a5e", "top2": "#5a3a2a", "bot": "ズボン", "botC": "#4a4038", "leg": "#4a4038", "shoe": "#2a1e18", "hat": "なし", "item": "マフラー", "itemC": "#7a8aa0", "face": "ほほえみ"},
    {"name": "スノボ", "kao": "きりっ", "body": "おとこ", "skin": 1, "hair": "ツンツン", "hairC": 4, "eye": 1, "top": "ダウン", "topC": "#f2f0ea", "top2": "#5a92d6", "bot": "ズボン", "botC": "#5a92d6", "leg": "#5a92d6", "shoe": "#3e4658", "hat": "ニット", "hatC": "#5a92d6", "item": "なし", "face": "にこっ"}
  ];

  // ---------- 見た目を 数の並びに(ほかの人に送る・端末に覚える) ----------
  // 並び: [2, 体, はだ, 髪, 髪の色, 目の色, 顔, 頭の物, その色, 上, 上の色, 上の2色め, 下, 下の色, くつした, くつ, 小物, 小物の色, アホ毛, 顔だち]
  // 色は PAL の番号(この並びは 変えない。足すときは うしろに足す)。
  var PAL = ["#f4a9c0", "#fff7f0", "#6a4f86", "#4a3a5a", "#8a5242", "#ffd77a", "#5a92d6", "#f6f3ec", "#3e4658", "#f2efe8", "#efe3cd", "#b98a5e", "#7a4a3e", "#5a3e36", "#5a3a2a", "#c4464a", "#fff2c8", "#f19ab8", "#ffffff", "#3e4a6e", "#d9c9a8", "#2e3446", "#3a2a24", "#c9b6ec", "#4a3a66", "#3a2e4a", "#d23a3a", "#3a2a2a", "#e6b04a", "#fff1d6", "#4f6a4a", "#6a3e2e", "#f6efe6", "#f2f0ea", "#8aa8d8", "#5a6a86", "#7a5a42", "#2e9a6a", "#7a8aa0", "#e8e2d4", "#4a4038", "#f2d27a", "#3a3a4a", "#f7c7d8", "#e88aa8", "#e86a90", "#b8d4a8", "#fff7ea", "#6a7a4e", "#5a4a3a", "#6a4a32", "#2e2e4e", "#2a2438", "#f0a04a", "#5a4a3e", "#4ab0c8", "#2e5a7a", "#e84a5a", "#a03040", "#a8c8f0", "#8a5a3a", "#e8d4b0", "#3e3a34", "#2a1e18", "#e8a040", "#ffd6e2", "#8a6aa8", "#4a3428", "#bcd8f6", "#7a9ad0", "#d8a868", "#b0413e"];
  var SWATCH = ['#fff7f0', '#ffffff', '#e8e2d4', '#f7c7d8', '#f4a9c0', '#e86a90', '#d23a3a', '#f0a04a', '#f2d27a', '#b8d4a8', '#2e9a6a', '#4ab0c8', '#5a92d6', '#3e4a6e', '#c9b6ec', '#6a4f86', '#8a5a3a', '#5a4a3e', '#3e4658', '#2e3446'];   // 選ぶ画面の 服の色(20色)
  var OPT = { body: ['ふつう', 'ちび', 'おとこ'], kao: ['かわいい', 'きりっ'], hair: ['ボブ', 'ショート', 'ロング', 'ツイン', 'ポニー', 'おだんご', 'ツンツン', 'さっぱり'], face: ['えがお', 'にこっ', 'ほほえみ', 'びっくり'],
    hat: ['なし', 'ニット', 'ベレー', 'キャップ', 'ねこみみ', 'リボン', 'サンタ'], top: ['コート', 'パーカー', 'セーター', 'ダウン'], bot: ['スカート', 'ズボン', 'ショート'],
    item: ['なし', 'マフラー', 'イヤーマフ', 'ヘッドホン', 'メガネ'] };
  var KEYS = ['body', 'skin', 'hair', 'hairC', 'eye', 'face', 'hat', 'hatC', 'top', 'topC', 'top2', 'bot', 'botC', 'leg', 'shoe', 'item', 'itemC', 'ahoge', 'kao'];   // うしろに足すだけ(前の並びは変えない)
  var COLK = { hatC: 1, topC: 1, top2: 1, botC: 1, leg: 1, shoe: 1, itemC: 1 };
  var LIM = { skin: SKINS.length, hairC: HAIR_C.length, eye: EYE_C.length };
  function copy(L) { return JSON.parse(JSON.stringify(L)); }
  function palIndex(c) { var i = PAL.indexOf(String(c || '').toLowerCase()); return i < 0 ? 1 : i; }
  function encode(L) {
    return [2].concat(KEYS.map(function (k) {
      var v = L[k];
      if (COLK[k]) return palIndex(v);
      if (OPT[k]) { var i = OPT[k].indexOf(v); return i < 0 ? 0 : i; }
      if (k === 'ahoge') return v ? 1 : 0;
      return Math.max(0, Math.min((LIM[k] || 1) - 1, v | 0));
    }));
  }
  function fromOld(a) { a = Array.isArray(a) ? a : [0, 0, 0]; return copy(LOOKS[(((a[0] | 0) * 7 + (a[1] | 0) * 3 + (a[2] | 0)) % LOOKS.length + LOOKS.length) % LOOKS.length]); }
  function decode(a) {
    if (!Array.isArray(a) || a[0] !== 2 || a.length < 19) return fromOld(a);
    var L = {};
    KEYS.forEach(function (k, i) {
      var v = (a[i + 1] | 0);
      if (COLK[k]) L[k] = PAL[v] || PAL[1];
      else if (OPT[k]) L[k] = OPT[k][v] || OPT[k][0];
      else if (k === 'ahoge') L[k] = !!v;
      else L[k] = Math.max(0, Math.min((LIM[k] || 1) - 1, v));
    });
    return L;
  }
  function kisetsuOK(L) { return L.hat !== 'サンタ' || !window.OBRA_KOYOMI || OBRA_KOYOMI.is('xmas'); }   // サンタの姿は クリスマスの間だけ 見本に出す(着ている人は そのまま)
  function lookKey(L) { return encode(L).join(','); }
  // おまかせ: 見本から1つ選び、髪の色・顔・小物を少し変える(合う色の中で)
  function omakase(rnd) {
    rnd = rnd || Math.random; var li = Math.floor(rnd() * LOOKS.length); if (!kisetsuOK(LOOKS[li])) li = (li + 1) % LOOKS.length; var L = copy(LOOKS[li]);
    if (rnd() < 0.5) L.hairC = Math.floor(rnd() * HAIR_C.length);
    if (rnd() < 0.5) L.face = OPT.face[Math.floor(rnd() * 3)];
    if (rnd() < 0.35) L.eye = Math.floor(rnd() * EYE_C.length);
    if (rnd() < 0.3) { L.topC = SWATCH[Math.floor(rnd() * SWATCH.length)]; }
    delete L.name; return L;
  }

  // ---------- 島で使う 軽い形(ほかの人。遠くから見る) ----------
  // しるしを 島の動かし方(なかま nakama.js)に合わせる: 0=体と頭 1=左足 2=右足 3=左腕 4=右腕。v: [回す高さ, 肩の横の位置]
  function faceGeo(T, B, seg) {
    var HR = B.faceAt.r, HY = B.faceAt.y, W = HR * 1.62, pg = new T.PlaneGeometry(W, W, seg, seg), p = pg.attributes.position;
    for (var i = 0; i < p.count; i++) {
      var x = p.getX(i), y = p.getY(i) - HR * 0.1, yy = y / (HR * (y < 0 ? YDN : 1)), k = headK(yy), ch = cheekK(yy), rx = HR * k * ch, rz = HR * k * 0.95, q = 1 - (x * x) / (rx * rx) - yy * yy;
      p.setXYZ(i, x, y + HY, Math.sqrt(Math.max(0, q)) * rz + 0.0022);
    }
    return pg;
  }
  function islandGeo(T, L) {
    var B = build(T, L, { lod: true }), g = B.geo, K = g.attributes.aP.array, n = K.length, J = B.joints;
    var k = new Float32Array(n), v = new Float32Array(n * 2);
    for (var i = 0; i < n; i++) { var t = K[i], nk = t === 7 ? 0 : (t === 5 ? 3 : (t === 6 ? 4 : t)); k[i] = nk; v[i * 2] = nk > 2.5 ? J.S[1] : J.HIP; v[i * 2 + 1] = J.S[0]; }
    var fg = faceGeo(T, B, 6).toNonIndexed();
    var fn = new Float32Array(fg.attributes.position.count * 3); for (i = 0; i < fn.length; i += 3) fn[i + 2] = 1;
    var r = { p: g.attributes.position.array, n: g.attributes.normal.array, c: g.attributes.color.array, k: k, v: v, top: B.top, tris: B.tris,
      face: { p: fg.attributes.position.array, n: fn, uv: fg.attributes.uv.array }, J: J };
    g.dispose(); fg.dispose(); return r;
  }

  // ---------- 形を集める ----------
  // m: 塗りの種類 0=ふつう 1=髪(ツヤ) 2=はだ 3=布(影やわらか)
  function Parts(T) { this.T = T; this.p = []; this.n = []; this.c = []; this.k = []; this.m = []; }
  Parts.prototype.add = function (geo, col, pos, rot, scl, part, mat) {
    var T = this.T, g = geo.index ? geo.toNonIndexed() : geo;
    var q = rot && rot.isQuaternion ? rot : new T.Quaternion().setFromEuler(new T.Euler(rot ? rot[0] : 0, rot ? rot[1] : 0, rot ? rot[2] : 0));
    var s = scl == null ? [1, 1, 1] : (typeof scl === 'number' ? [scl, scl, scl] : scl);
    g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(pos[0], pos[1], pos[2]), q, new T.Vector3(s[0], s[1], s[2])));
    var P = g.attributes.position.array, N = g.attributes.normal.array, c = new T.Color(col);
    for (var i = 0; i < P.length; i++) { this.p.push(P[i]); this.n.push(N[i]); }
    for (i = 0; i < P.length / 3; i++) { this.c.push(c.r, c.g, c.b); this.k.push(part || 0); this.m.push(mat || 0); }
    if (g !== geo) g.dispose(); geo.dispose();
  };
  Parts.prototype.tris = function () { return this.p.length / 9; };

  // 毛先のとがった房(根もと a → ふくらみ b → 毛先 c の曲線。断面は 平たい楕円)
  function strand(T, a, b, c, w, th, out, seg) {
    seg = seg || 7; var R = seg < 5 ? 4 : 5, pos = [], idx = [], V = T.Vector3;
    for (var i = 0; i <= seg; i++) {
      var t = i / seg, u = 1 - t;
      var p = new V(a.x * u * u + 2 * b.x * u * t + c.x * t * t, a.y * u * u + 2 * b.y * u * t + c.y * t * t, a.z * u * u + 2 * b.z * u * t + c.z * t * t);
      var tg = new V(2 * u * (b.x - a.x) + 2 * t * (c.x - b.x), 2 * u * (b.y - a.y) + 2 * t * (c.y - b.y), 2 * u * (b.z - a.z) + 2 * t * (c.z - b.z)).normalize();
      var o = out(p).normalize(), sd = new V().crossVectors(tg, o).normalize(); o = new V().crossVectors(sd, tg).normalize();
      var ww = w * Math.pow(Math.sin(Math.min(1, t * 1.6 + 0.35) * Math.PI * 0.5), 0.6) * Math.pow(1 - t, 0.75), tt = th * (1 - t * 0.7);
      if (i === seg) { ww = 0.0004; tt = 0.0004; }
      for (var j = 0; j < R; j++) {
        var an = j / R * Math.PI * 2, cx = Math.cos(an), sy = Math.sin(an);
        pos.push(p.x + sd.x * cx * ww + o.x * sy * tt, p.y + sd.y * cx * ww + o.y * sy * tt, p.z + sd.z * cx * ww + o.z * sy * tt);
      }
    }
    for (i = 0; i < seg; i++) for (var k = 0; k < R; k++) { var a0 = i * R + k, a1 = i * R + (k + 1) % R, b0 = a0 + R, b1 = a1 + R; idx.push(a0, b0, a1, a1, b0, b1); }
    for (k = 1; k < R - 1; k++) idx.push(0, k + 1, k);
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }

  function lodT(T, QS) {
    var o = Object.create(T);
    o.SphereGeometry = function (r, w, h, a, b, c, d) { return new T.SphereGeometry(r, QS(w || 32), QS(h || 16), a, b, c, d); };
    o.TorusGeometry = function (r, t, rs, ts, arc) { return new T.TorusGeometry(r, t, QS(rs || 12), QS(ts || 48), arc); };
    o.CylinderGeometry = function (a, b, h, rs, hs, op, ts, tl) { return new T.CylinderGeometry(a, b, h, QS(rs || 32), hs, op, ts, tl); };
    o.ConeGeometry = function (r, h, rs, hs, op, ts, tl) { return new T.ConeGeometry(r, h, QS(rs || 32), hs, op, ts, tl); };
    o.LatheGeometry = function (pts, seg, ps, pl) { return new T.LatheGeometry(pts, QS(seg || 12), ps, pl); };
    return o;
  }
  // 頭の形(y は -1〜1)。2026-12-25 作り直し: ほおが ふっくら・あごは 小さく 丸い(デフォルメ)。顔の板も 同じ形にそわせる。
  function headK(y) { if (y >= 0) return 1.03; var a = -y; return 1.03 + 0.05 * Math.sin(Math.min(1, a / 0.7) * Math.PI) - 0.62 * Math.pow(Math.max(0, a - 0.42), 2); }
  function cheekK(y) { return 1; }
  var YDN = 0.93;            // 頭の下半分の つぶし(あごを 短く = 子どもっぽく かわいい顔)
  function dims(body) {
    // 2026-12-25 ノブさん「かわいらしく、かっこよく」→ 頭を大きく(デフォルメ)。ふつう: 約2.8頭身・ちび: 約2.4頭身・おとこ: 約3.6頭身(すらっと)
    if (body === 'ちび') return { s: 0.8, HY: 0.79, HR: 0.215, NECK: 0.575, SH: 0.098, HIP: 0.255, ARM: 0.25 };
    if (body === 'おとこ') return { s: 1.04, HY: 1.315, HR: 0.208, NECK: 1.095, SH: 0.15, HIP: 0.6, ARM: 0.44 };
    return { s: 1, HY: 1.05, HR: 0.245, NECK: 0.8, SH: 0.12, HIP: 0.385, ARM: 0.325 };
  }
  // 線にそって 太さを変えながら のばした形(うで・足・しっぽの髪・マフラー)。r: [半径 か [横, 奥]] の並び
  function sweep(T, pts, r, R, up) {
    var n = pts.length, pos = [], idx = [], V = T.Vector3, i, j, U = up || new V(0, 0, 1);
    for (i = 0; i < n; i++) {
      var tg = new V().subVectors(pts[Math.min(n - 1, i + 1)], pts[Math.max(0, i - 1)]).normalize();
      var sd = new V().crossVectors(tg, U); if (sd.lengthSq() < 1e-6) sd.set(1, 0, 0); sd.normalize(); var o = new V().crossVectors(sd, tg).normalize();
      var rr = r[i], a = rr.length ? rr[0] : rr, b = rr.length ? rr[1] : rr;
      for (j = 0; j < R; j++) { var an = j / R * Math.PI * 2, c = Math.cos(an) * a, s = Math.sin(an) * b; pos.push(pts[i].x + sd.x * c + o.x * s, pts[i].y + sd.y * c + o.y * s, pts[i].z + sd.z * c + o.z * s); }
    }
    for (i = 0; i < n - 1; i++) for (j = 0; j < R; j++) { var p = i * R + j, q = i * R + (j + 1) % R; idx.push(p, p + R, q, q, p + R, q + R); }
    for (j = 1; j < R - 1; j++) { idx.push(0, j, j + 1); var e = (n - 1) * R; idx.push(e, e + j + 1, e + j); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
  }
  // 髪のひとかたまり: 頭を つつむ 1枚の殻。すそを「房」の並びで ぎざぎざに し、房ごとに 少し ふくらませる(板でなく 毛のたばに 見える)
  //   locks: [まん中の角度(正面0・左+), はば, 毛先の高さ(頭の半径 = 1。まん中 0), 毛先を ずらす角度, 谷の高さ]
  function hairShell(T, HR, C, locks, prof, rows, fine) {
    var ph = [], i, j, k, L = locks.length;
    locks.forEach(function (l, n) {
      var a = l[0] - l[1] / 2, w = l[1], nx = locks[(n + 1) % L], pv = locks[(n + L - 1) % L];
      var v0 = Math.max(l[4], pv[4]);                                     // となりと そろえる 谷の高さ
      ph.push([a, v0, 0, 0]); if (fine) ph.push([a + w * 0.25, l[2] + (v0 - l[2]) * 0.42, 0.7, l[3] * 0.6]);
      ph.push([a + w * 0.5, l[2], 1, l[3]]); if (fine) { var v1 = Math.max(l[4], nx[4]); ph.push([a + w * 0.75, l[2] + (v1 - l[2]) * 0.42, 0.7, l[3] * 0.6]); }
    });
    var N = ph.length, pos = [], idx = [], top = 1.1;
    for (i = 0; i <= rows + 1; i++) for (k = 0; k < N; k++) {
      var q = ph[k], inner = i > rows, s = inner ? 0.86 : i / rows, ye = q[1], tot = ye >= 0 ? Math.acos(Math.min(1, ye)) : Math.PI / 2 - ye;
      var d = tot * (inner ? s : Math.pow(s, 0.92)), y, r;
      if (d < Math.PI / 2) { y = Math.cos(d); r = Math.sin(d); } else { y = -(d - Math.PI / 2); r = prof(y, q[0]); }
      var a2 = q[0] + q[3] * Math.pow(s, 2.2), vo = (inner ? 0.955 : top + (q[2] * 0.075 - 0.02) * Math.min(1, s * 1.6) * (1 - 0.5 * Math.pow(s, 6)));
      if (!inner && i === rows) vo -= 0.035;                              // 毛先は 少し 内がわへ
      var bk = y < -0.75 ? (y + 0.75) * 0.16 * Math.max(0, -Math.cos(a2)) : 0;    // 長い髪は 背中の うしろへ
      pos.push(C.x + Math.sin(a2) * r * vo * HR, C.y + y * HR * (y > 0 ? vo : 1), C.z + (Math.cos(a2) * r * vo + bk) * HR);
    }
    for (i = 0; i <= rows; i++) for (k = 0; k < N; k++) { var a3 = i * N + k, b3 = i * N + (k + 1) % N; idx.push(a3, a3 + N, b3, b3, a3 + N, b3 + N); }
    var g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    // てっぺんの点(重なった点)の 向きを そろえる
    var nn = g.attributes.normal; for (k = 0; k < N; k++) nn.setXYZ(k, 0, 1, 0);
    return g;
  }

  function build(T, L, opt) {
    var lod = !!(opt && opt.lod), Q = lod ? 0.42 : 1, QS = function (n) { return Math.max(3, Math.round(n * Q)); };
    if (lod) T = lodT(T, QS);   // 軽い形: 丸い部品の きざみを 全部へらす
    var D = dims(L.body), s = D.s, P = new Parts(T), skin = SKINS[L.skin] || SKINS[0], hairC = (typeof L.hairC === 'string' && L.hairC.charAt(0) === '#') ? L.hairC : (HAIR_C[L.hairC] || HAIR_C[0]);   // '#' の色も そのまま 使える(作品のキャラ用 2026-12-21)
    var V = function (x, y, z) { return new T.Vector3(x, y, z); };
    function lathe(pts, col, seg, part, mat, sc) { P.add(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), seg || 20), col, [0, 0, 0], null, sc || [1, 1, 0.86], part, mat); }
    function ball(r, col, pos, scl, w, h, part, rot, mat) { P.add(new T.SphereGeometry(r, w || 12, h || 8), col, pos, rot || null, scl, part, mat); }
    function tube(a, b, ra, rb, col, part, seg, mat) { P.add(sweep(T, [a, b], [ra, rb], QS(seg || 12)), col, [0, 0, 0], null, null, part, mat); }
    function sw(pts, r, col, part, mat, seg, up) { P.add(sweep(T, pts, r, lod ? Math.max(5, QS(seg || 12)) : (seg || 12), up), col, [0, 0, 0], null, null, part, mat); }
    function ring(r, t, col, pos, rot, scl, part, mat) { P.add(new T.TorusGeometry(r, t, lod ? 12 : 10, lod ? 24 : 26), col, pos, rot || [Math.PI / 2, 0, 0], scl, part, mat); }
    var HY = D.HY, HR = D.HR, HIP = D.HIP, SH = D.SH, NK = D.NECK, i, j, T2 = L.top2 || '#fff7f0', TL = NK - HIP, man = L.body === 'おとこ';
    var skirt = L.bot === 'スカート', shorts = L.bot === 'ショート', wa = L.top === 'きもの', hakama = wa && L.bot === 'はかま';   // きもの = 作品のキャラの お正月の はれ着(2026-12-26。選ぶ画面には 出さない)
    function mixc(c, d, k) { return '#' + new T.Color(c).lerp(new T.Color(d), k).getHexString(); }

    // ===== 足とくつ(丸い 大きめのブーツ) =====
    [1, -1].forEach(function (sd) {
      var pt = sd > 0 ? 1 : 2, x = sd * (man ? 0.078 : 0.07) * s, legC = L.bot === 'ズボン' ? L.botC : L.leg, w = L.bot === 'ズボン' ? 1.18 : 1, BT = 0.15 * s;
      sw([V(x, HIP + 0.03 * s, 0), V(x, HIP * 0.62, 0.004), V(x, BT - 0.01, 0)], [0.068 * s * w, (man ? 0.054 : 0.058) * s * w, (man ? 0.043 : 0.05) * s * w], legC, pt, 0, 12);
      if (shorts) sw([V(x, HIP + 0.02 * s, 0), V(x * 1.04, HIP - 0.1 * s, 0.002)], [0.082 * s, 0.09 * s], L.botC, pt, 3, 14);
      sw([V(x, BT + 0.012 * s, -0.002), V(x, BT * 0.55, 0), V(x, 0.03 * s, 0.006)], [0.062 * s, 0.06 * s, 0.066 * s], L.shoe, pt, 0, 12);
      ball(0.07 * s, L.shoe, [x * 1.03, 0.046 * s, 0.04 * s], [0.98, 0.7, 1.4], 14, 9, pt);
      P.add(new T.CylinderGeometry(0.071 * s, 0.073 * s, 0.022 * s, 16), mixc(L.shoe, '#2a1c20', 0.6), [x * 1.03, 0.011 * s, 0.034 * s], null, [0.98, 1, 1.42], pt);   // くつ底
      if (!wa) ring(0.058 * s, 0.017 * s, T2, [x, BT + 0.012 * s, -0.002], null, null, pt, 3);                                     // ブーツの もこもこ
    });
    // ===== 下 =====
    if (wa) {                                                                      // きものの すそ(まっすぐ)/ はかま(ひだのある すそ広がり)
      var kt = HIP + 0.1 * s, kb = 0.075 * s, kw = hakama ? 0.215 : 0.158, kc = hakama ? L.botC : L.topC, kg = new T.LatheGeometry([new T.Vector2(0.001, kb + 0.02), new T.Vector2(kw * 0.97 * s, kb), new T.Vector2(kw * s, kb + 0.012 * s), new T.Vector2(lerpN(kw, 0.165, 0.5) * s, (kb + HIP) / 2), new T.Vector2(0.16 * s, HIP), new T.Vector2(0.13 * s, kt)], 48), kp = kg.attributes.position;
      if (hakama) for (i = 0; i < kp.count; i++) { var kx = kp.getX(i), kz = kp.getZ(i), ky = kp.getY(i); if (Math.hypot(kx, kz) < 0.01) continue; var ka = Math.atan2(kz, kx), kf = Math.max(0, (HIP - ky) / (HIP - kb)), kv = 1 + 0.055 * kf * Math.cos(ka * 12); kp.setXYZ(i, kx * kv, ky, kz * kv); }
      kg.computeVertexNormals(); P.add(kg, kc, [0, 0, 0], null, [1, 1, 0.86], 0, 3);
      if (!hakama) {                                                               // 前の 合わせ目(左の身ごろが 上)と すその もよう
        sw([V(-0.035 * s, HIP + 0.02 * s, 0.158 * s * 0.86 + 0.002), V(-0.05 * s, (kb + HIP) / 2, 0.16 * s * 0.86), V(-0.07 * s, kb + 0.01 * s, 0.142 * s * 0.86 + 0.004)], [[0.006 * s, 0.005], [0.006 * s, 0.005], [0.006 * s, 0.005]], mixc(L.topC, '#3a2030', 0.35), 0, 3, 6);
        [[0.4, 0.05, 0.03], [0.75, 0.1, 0.022], [0.1, 0.09, 0.02], [-0.55, 0.055, 0.026], [-0.9, 0.12, 0.02], [1.35, 0.06, 0.026], [-1.5, 0.08, 0.026], [2.3, 0.06, 0.028], [-2.4, 0.1, 0.026], [3.1, 0.07, 0.026]].forEach(function (q, n) { var hx2 = Math.sin(q[0]) * kw * s, hz2 = Math.cos(q[0]) * kw * s * 0.86; ball(q[2] * s, n % 3 ? T2 : (L.obiC || '#e6b04a'), [hx2 * 0.985, kb + q[1] * s, hz2 * 0.985], [1, 1, 0.35], 8, 6, 0, [0, q[0], 0], 3); });
      }
    } else if (skirt) {
      var top = HIP + 0.1 * s, bot = HIP - 0.13 * s, sk0 = new T.LatheGeometry([new T.Vector2(0.001, bot + 0.02), new T.Vector2(0.2 * s, bot), new T.Vector2(0.22 * s, bot + 0.004), new T.Vector2(0.168 * s, HIP - 0.01 * s), new T.Vector2(0.13 * s, HIP + 0.045 * s), new T.Vector2(0.09 * s, top)], lod ? 48 : 48), sp = sk0.attributes.position;
      for (i = 0; i < sp.count; i++) { var x0 = sp.getX(i), z0 = sp.getZ(i), y0 = sp.getY(i), r0 = Math.hypot(x0, z0); if (r0 < 0.01) continue; var an = Math.atan2(z0, x0), f = (top - y0) / (top - bot), wv = 1 + 0.06 * f * Math.cos(an * (lod ? 10 : 12)); sp.setXYZ(i, x0 * wv, y0, z0 * wv); }
      sk0.computeVertexNormals(); P.add(sk0, L.botC, [0, 0, 0], null, [1, 1, 0.9], 0, 3);
    } else lathe([[0.001, HIP - 0.06 * s], [0.115 * s, HIP - 0.055 * s], [0.15 * s, HIP + 0.01], [0.145 * s, HIP + 0.1 * s]], L.botC, 20, 0, 3);
    // ===== 上の服(まるみのある 形) =====
    var coat = L.top === 'コート', down = L.top === 'ダウン', hoody = L.top === 'パーカー', knit = L.top === 'セーター';
    var hem = coat ? (skirt ? 0.03 : 0.1) : -0.015, hy = HIP - hem * s, wd = (man ? 0.98 : 1) * s, hr = (coat ? 0.196 : (skirt ? 0.176 : 0.162)) * wd, chest = (man ? 0.144 : 0.124) * s;
    lathe([[0.001, hy + 0.012], [hr * 0.94, hy], [hr, hy + 0.012 * s], [hr * 0.93, HIP + 0.05 * s], [chest * 1.04, HIP + TL * 0.45], [chest, NK - 0.12 * s], [chest * 0.86, NK - 0.06 * s], [0.066 * s, NK - 0.008], [0.001, NK]], L.topC, 30, 0, 3);
    if (coat) {
      ring(hr * 0.965, 0.026 * s, T2, [0, hy + 0.012, 0], null, [1, 0.86, 1], 0, 3);                                      // すその ふわふわ
      sw([V(0.004, hy + 0.02, hr * 0.86 + 0.004), V(0.004, HIP + TL * 0.45, chest * 0.9 + 0.012), V(0.004, NK - 0.06 * s, chest * 0.72 + 0.012)], [[0.017 * s, 0.008], [0.016 * s, 0.008], [0.014 * s, 0.008]], T2, 0, 3, 8);
      [0.24, 0.5, 0.76].forEach(function (b) { var yb = lerpN(HIP - 0.02 * s, NK - 0.08 * s, b); ball(0.0165 * s, mixc(L.topC, '#4a2c22', 0.7), [-0.042 * s, yb, zAt(yb) + 0.006], [1, 1, 0.55], 10, 7); });
      [1, -1].forEach(function (sd) { var yp = HIP + 0.035 * s; P.add(new T.BoxGeometry(0.062 * s, 0.02 * s, 0.014), mixc(L.topC, T2, 0.45), [sd * 0.1 * s, yp, zAt(yp) * 0.82], [0, sd * 0.6, sd * 0.14]); });   // ポケットの ふた
      ring(0.082 * s, 0.038 * s, T2, [0, NK - 0.018 * s, 0.006], [Math.PI / 2 - 0.16, 0, 0], [1.12, 1, 1], 0, 3);          // 大きな ふわふわの えり
    } else if (knit) {
      ring(0.07 * s, 0.03 * s, mixc(L.topC, '#ffffff', 0.14), [0, NK - 0.01, 0.004], [Math.PI / 2 - 0.08, 0, 0], [1.05, 1, 1.15], 0, 3);   // ふっくら タートルネック
      ring(hr * 0.95, 0.017 * s, T2, [0, hy + 0.014, 0], null, [1, 0.86, 1], 0, 3);
      [0.44, 0.6].forEach(function (b, n) { var ys = HIP + TL * b; ring(zAt(ys) / 0.86 + 0.001, (n ? 0.007 : 0.014) * s, T2, [0, ys, 0], null, [1, 0.86, 1], 0, 3); });   // 胸の 編みこみの 線
    } else if (down) {
      for (j = 0; j < 4; j++) { var yd = lerpN(HIP + 0.02 * s, NK - 0.09 * s, j / 3); ring((j === 3 ? chest * 0.84 : lerpN(hr * 0.86, chest * 0.92, j / 3)), 0.043 * s, L.topC, [0, yd, 0], null, [1, 0.87, 1.1], 0, 3); }
      ring(0.076 * s, 0.03 * s, mixc(L.topC, T2, 0.5), [0, NK - 0.012, 0.004], [Math.PI / 2 - 0.1, 0, 0], [1.08, 1, 1.3], 0, 3);
      sw([V(0, hy + 0.01, hr * 0.86 + 0.028), V(0, HIP + TL * 0.45, chest * 0.9 + 0.036), V(0, NK - 0.04 * s, chest * 0.66 + 0.03)], [[0.01 * s, 0.008], [0.01 * s, 0.008], [0.01 * s, 0.008]], T2, 0, 0, 6);
    } else if (hoody) {
      ball(0.112 * s, L.topC, [0, NK - 0.03 * s, -0.075 * s], [1.2, 0.74, 0.72], 14, 9, 0, [0.35, 0, 0], 3);                  // うしろの フード
      ring(0.082 * s, 0.032 * s, mixc(L.topC, '#ffffff', 0.12), [0, NK - 0.016 * s, 0.004], [Math.PI / 2 - 0.2, 0, 0], [1.12, 1, 1], 0, 3);
      var yk = HIP + 0.062 * s; ball(0.078 * s, mixc(L.topC, T2, 0.5), [0, yk, zAt(yk) - 0.02 * s], [1.15, 0.52, 0.42], 14, 8, 0, null, 3);   // おなかの ポケット
      ring(hr * 0.95, 0.017 * s, T2, [0, hy + 0.014, 0], null, [1, 0.86, 1], 0, 3);
      [1, -1].forEach(function (sd) { var y1 = NK - 0.05 * s, y2 = NK - 0.135 * s; tube(V(sd * 0.03 * s, y1, zAt(y1) + 0.026 * s), V(sd * 0.036 * s, y2, zAt(y2) + 0.012 * s), 0.0065 * s, 0.0065 * s, T2, 0, 6); ball(0.0115 * s, T2, [sd * 0.036 * s, y2 - 0.004, zAt(y2) + 0.012 * s], null, 7, 5); });
    }
    if (wa) {
      // えり: 右を先に、左の身ごろが 上(見る人から「y」の形)。中に 白い半えり
      [[-1, 0, 0], [1, 0.006, 1]].forEach(function (q) {
        var sd = q[0], ye = hakama ? 0.22 : 0.36, y1 = NK + 0.004 * s, y2 = NK - 0.075 * s, y3 = HIP + TL * 0.42, x1 = sd * 0.062 * s, x3 = -sd * 0.05 * s;
        sw([V(x1, y1, 0.028 * s), V(sd * 0.05 * s, y2, zAt(y2) + 0.002 + q[1]), V(x3 * 0.2, HIP + TL * 0.6, zAt(HIP + TL * 0.6) + 0.004 + q[1])], [[0.016 * s, 0.01], [0.013 * s, 0.009], [0.004 * s, 0.008]], '#fffaf2', 0, 3, 8);
        sw([V(x1 + sd * 0.016 * s, y1 - 0.004 * s, 0.024 * s), V(sd * 0.064 * s, y2, zAt(y2) + 0.005 + q[1]), V(sd * 0.012 * s, HIP + TL * 0.56, zAt(HIP + TL * 0.56) + 0.008 + q[1]), V(x3 * 0.8, HIP + TL * ye, zAt(HIP + TL * ye) - 0.004)], [[0.018 * s, 0.01], [0.019 * s, 0.01], [0.019 * s, 0.01], [0.018 * s, 0.006]], mixc(L.topC, lumOf(L.topC) > 0.42 ? '#7a2f4a' : '#ffffff', q[2] ? 0.24 : 0.3), 0, 3, 8);
      });
      sw([V(0, NK - 0.002 * s, 0.05 * s), V(0, NK - 0.05 * s, zAt(NK - 0.05 * s) + 0.001), V(0, HIP + TL * 0.6, zAt(HIP + TL * 0.6) + 0.001)], [[0.05 * s, 0.01], [0.04 * s, 0.01], [0.004 * s, 0.008]], '#fffaf2', 0, 3, 8);     // えりの 中の 白
      ring(0.07 * s, 0.017 * s, '#fffaf2', [0, NK - 0.004 * s, -0.006 * s], [Math.PI / 2 - 0.12, 0, 0], [1, 0.95, 1], 0, 3);
      // 帯(はかまは 細い ひも)
      var oc = L.obiC || '#e6b04a', oy = HIP + TL * (hakama ? 0.2 : 0.3), oh = hakama ? 0.022 : 0.05, od = new T.CylinderGeometry(1, 1, oh * 2 * s, 30, 1), oq = (zAt(oy) / 0.86 + 0.009 * s);
      P.add(od, oc, [0, oy, 0], null, [oq, 1, oq * 0.87], 0, 3);
      if (hakama) { [1, -1].forEach(function (sd) { sw([V(0, oy, zAt(oy) + 0.012 * s), V(sd * 0.03 * s, oy - 0.05 * s, zAt(oy) + 0.02 * s), V(sd * 0.026 * s, oy - 0.12 * s, zAt(oy) + 0.024 * s)], [0.009 * s, 0.009 * s, 0.009 * s], oc, 0, 3, 6); }); ball(0.018 * s, oc, [0, oy, zAt(oy) + 0.016 * s], null, 8, 6, 0, null, 3); }
      else {
        P.add(new T.CylinderGeometry(1, 1, 0.014 * s, 30, 1), mixc(oc, '#c4464a', 0.75), [0, oy, 0], null, [oq + 0.004 * s, 1, (oq + 0.004 * s) * 0.87], 0, 3);        // 帯じめ
        P.add(new T.BoxGeometry(0.15 * s, 0.135 * s, 0.07 * s), oc, [0, oy + 0.005 * s, -zAt(oy) - 0.03 * s], [0.08, 0, 0], null, 0, 3);                              // うしろの お太鼓
        P.add(new T.BoxGeometry(0.156 * s, 0.022 * s, 0.078 * s), mixc(oc, '#ffffff', 0.35), [0, oy + 0.0 * s, -zAt(oy) - 0.031 * s], [0.08, 0, 0], null, 0, 3);
      }
    }
    function lerpN(a, b, t) { return a + (b - a) * t; }
    function zAt(y) {                                                            // 服の 前の面(ボタンや ポケットを 服に ぴったり つける)
      var K = [[hy, hr], [HIP + 0.05 * s, hr * 0.93], [HIP + TL * 0.45, chest * 1.04], [NK - 0.12 * s, chest], [NK - 0.055 * s, chest * 0.82], [NK, 0.07 * s]], q = K[0][1];
      for (var a = 0; a < K.length - 1; a++) if (y >= K[a][0]) q = lerpN(K[a][1], K[a + 1][1], Math.min(1, (y - K[a][0]) / (K[a + 1][0] - K[a][0])));
      return q * 0.86;
    }
    tube(V(0, NK - 0.03, 0), V(0, HY - HR * 0.7, 0.004), 0.05 * s, 0.046 * s, mixc(skin, '#c98a94', 0.28), 7, 12, 0);        // 首(あごの影の色)
    // ===== 腕(上腕3/4・前腕5/6)。手は2本。 =====
    var EO = [0.045 * s, -D.ARM * 0.47, -0.008], WO = [0.078 * s, -D.ARM * 0.86, 0.03 * s], puf = down ? 1.22 : (coat ? 1.1 : 1.04);
    [1, -1].forEach(function (sd) {
      var up = sd > 0 ? 3 : 4, lo = sd > 0 ? 5 : 6, Sx = V(sd * (SH - 0.016), NK - 0.085 * s, 0), E = V(Sx.x + sd * EO[0], Sx.y + EO[1], EO[2]), W = V(Sx.x + sd * WO[0], Sx.y + WO[1], WO[2]);
      sw([V(Sx.x - sd * 0.03 * s, Sx.y + 0.05 * s, 0), V(Sx.x - sd * 0.008 * s, Sx.y + 0.03 * s, 0), Sx.clone().lerp(E, 0.2), Sx.clone().lerp(E, 0.55), E], [0.012 * s, 0.038 * s * puf, 0.05 * s * puf, 0.053 * s * puf, 0.05 * s * puf], L.topC, up, 3, 12);
      ball(0.05 * s * puf, L.topC, [E.x, E.y, E.z], null, 11, 7, lo, null, 3);
      sw([E, E.clone().lerp(W, 0.6), W], [0.05 * s * puf, 0.054 * s * puf, 0.05 * s * puf], L.topC, lo, 3, 12);
      var dr = new T.Vector3().subVectors(W, E).normalize(), q0 = new T.Quaternion().setFromUnitVectors(V(0, 0, 1), dr);
      P.add(new T.TorusGeometry(0.042 * s * puf, (wa ? 0.011 : 0.019) * s, 10, 22), wa ? mixc(L.topC, '#ffffff', 0.35) : T2, [W.x, W.y, W.z], q0, null, lo, 3);                  // そで口
      if (wa) {                                                                    // たもと: ひじから手首に さがる 袖(手は 出ている)
        var tl = (hakama ? 0.13 : 0.2) * s, tg = new T.SphereGeometry(1, 14, 10), tp = tg.attributes.position;
        for (j = 0; j < tp.count; j++) { var u = tp.getX(j), v2 = tp.getY(j), w3 = tp.getZ(j), pw = function (q) { return (q < 0 ? -1 : 1) * Math.pow(Math.abs(q), 0.55); }; tp.setXYZ(j, u * 0.034 * s, pw(v2) * tl * 0.5, pw(w3) * 0.07 * s); }
        tg.computeVertexNormals(); P.add(tg, L.topC, [lerpN(E.x, W.x, 0.6), lerpN(E.y, W.y, 0.6) - tl * 0.42, lerpN(E.z, W.z, 0.6)], null, null, lo, 3);
        [[0.62, 0.012], [0.85, -0.018]].forEach(function (q, n) { ball(0.018 * s, n ? (L.obiC || '#e6b04a') : T2, [lerpN(E.x, W.x, 0.6) + sd * 0.031 * s, lerpN(E.y, W.y, 0.6) - tl * q[0], lerpN(E.z, W.z, 0.6) + q[1] * s], [0.4, 1, 1], 8, 6, lo, null, 3); });
      }
      ball(0.042 * s, skin, [W.x + sd * 0.004, W.y - 0.036 * s, W.z + 0.006], [0.86, 1.05, 0.8], 12, 8, lo, null, 2);         // 丸い手
      ball(0.017 * s, skin, [W.x - sd * 0.026 * s, W.y - 0.024 * s, W.z + 0.024 * s], [1, 1.3, 1], 8, 6, lo, null, 2);
    });
    if (L.item === 'マフラー') {
      ring(0.088 * s, 0.04 * s, L.itemC, [0, NK - 0.006, 0.008], [Math.PI / 2 - 0.16, 0, 0], [1.12, 1, 1.05], 0, 3);
      var mc = mixc(L.itemC, lumOf(L.itemC) > 0.5 ? '#7a3a3a' : '#ffffff', 0.35), zz = zAt(NK - 0.1 * s) + 0.03 * s, zz2 = zAt(NK - 0.2 * s) + 0.03 * s;
      sw([V(0.05 * s, NK - 0.02 * s, zz + 0.004), V(0.058 * s, NK - 0.1 * s, zz + 0.006), V(0.064 * s, NK - 0.2 * s, zz2)], [[0.03 * s, 0.014 * s], [0.034 * s, 0.015 * s], [0.038 * s, 0.013 * s]], L.itemC, 0, 3, 8);
      P.add(new T.BoxGeometry(0.077 * s, 0.018 * s, 0.03 * s), mc, [0.062 * s, NK - 0.178 * s, zz2 + 0.001], null, null, 0, 3);
    }
    // ===== 頭 =====
    var head = new T.SphereGeometry(HR, lod ? 38 : 32, lod ? 26 : 22), hp = head.attributes.position;
    for (i = 0; i < hp.count; i++) { var y = hp.getY(i) / HR, kk = headK(y); hp.setXYZ(i, hp.getX(i) * kk, hp.getY(i) * (y < 0 ? YDN : 1), hp.getZ(i) * kk * 0.95); }
    head.computeVertexNormals();
    var hn = head.attributes.normal;   // 顔に 影の帯を出さない(前を向いた面を 前にそろえる)
    for (i = 0; i < hn.count; i++) { var nz = hn.getZ(i); if (nz > -0.1) { var w2 = Math.min(1, (nz + 0.1) * 1.6), nx = hn.getX(i), ny = hn.getY(i); var tx = nx * (1 - w2 * 0.6), ty = ny * (1 - w2 * 0.6) + 0.08 * w2, tz = nz + w2 * 1.2, ln = Math.hypot(tx, ty, tz); hn.setXYZ(i, tx / ln, ty / ln, tz / ln); } }
    P.add(head, skin, [0, HY, 0], null, null, 7, 2);
    [1, -1].forEach(function (sd) { ball(HR * 0.17, skin, [sd * HR * 1.03, HY - HR * 0.13, -HR * 0.02], [0.5, 1, 0.8], 8, 6, 7, null, 2); });

    // ===== 髪 =====
    var st = L.hair, C = V(0, HY + HR * 0.02, -HR * 0.03), hatOn = L.hat === 'ニット' || L.hat === 'ベレー' || L.hat === 'キャップ' || L.hat === 'サンタ', HRr = HR * 1.12;
    function at(ph, y, r) { r = (r || 1.12) * HR; var c = Math.sqrt(Math.max(0, 1 - y * y)); return V(C.x + Math.sin(ph) * c * r, C.y + y * r, C.z + Math.cos(ph) * c * r); }
    function outOf(p) { return new T.Vector3().subVectors(p, C); }
    function hs(a, b, c, w, th) { P.add(strand(T, a, b, c, w, th, outOf, lod ? 3 : 7), hairC, [0, 0, 0], null, null, 7, 1); }
    function smooth(pts, r, n) { var cv = new T.CatmullRomCurve3(pts), op = [], or = [], m = r.length - 1; for (var a = 0; a <= n; a++) { var t = a / n, f = t * m, b = Math.min(m - 1, Math.floor(f)), u = f - b; u = u * u * (3 - 2 * u); op.push(cv.getPoint(t)); or.push((r[b] + (r[b + 1] - r[b]) * u) * HR); } return [op, or]; }
    function tail(pts, r, seg) { var q = smooth(pts, r, lod ? 6 : 14); P.add(sweep(T, q[0], q[1].map(function (w) { return [w, w * 0.82]; }), lod ? 6 : (seg || 10)), hairC, [0, 0, 0], null, null, 7, 1); }
    var bob = st === 'ボブ', lng = st === 'ロング', mans = st === 'ツンツン' || st === 'さっぱり', LK, r5 = [-0.92, -0.46, 0, 0.46, 0.92];
    // 前髪(正面 ±66度)。形で 印象を かえる
    if (st === 'さっぱり') LK = [[-0.95, 0.42, 0.02, 0.05, 0.42], [-0.5, 0.5, 0.36, 0.2, 0.56], [0.02, 0.56, 0.3, 0.26, 0.58], [0.55, 0.52, 0.2, 0.2, 0.5], [0.98, 0.36, 0.0, 0.06, 0.4]];   // 横に ながす
    else if (st === 'ツンツン') LK = r5.map(function (a, n) { return [a, 0.46, [0.05, 0.24, 0.16, 0.3, 0.02][n], [0.02, 0.1, -0.1, -0.12, 0][n], 0.52]; });
    else if (st === 'ロング' || st === 'おだんご') LK = r5.map(function (a, n) { return [a, 0.46, [-0.12, 0.2, 0.3, 0.2, -0.12][n], [-0.05, -0.08, 0.04, 0.08, 0.05][n], 0.44]; });                 // まん中が 短い 丸い前髪
    else if (bob) LK = r5.map(function (a, n) { return [a, 0.46, [0.04, 0.12, 0.15, 0.12, 0.04][n], [0, -0.03, 0.02, 0.03, 0][n], 0.27]; });                                                      // ぱっつん
    else LK = r5.map(function (a, n) { return [a, 0.46, [-0.06, 0.18, 0.08, 0.24, -0.04][n], [0, 0.08, 0.1, 0.12, 0.04][n], 0.42]; });                                                          // ななめに 流す
    // 横(±66〜110度)と うしろ
    var sideY = mans ? -0.22 : (bob ? -0.82 : (lng ? -1.5 : -0.62)), backY = mans ? -0.5 : (bob ? -0.92 : (lng ? -2.3 : -0.66));
    if (L.body === 'ちび' && lng) backY = -1.75;
    LK.push([1.36, 0.42, sideY, 0, lng || bob ? sideY + 0.3 : -0.02]);
    var nb = lod ? 5 : 7, bw = (2 * Math.PI - 2.3 - 0.84) / nb;
    for (j = 0; j < nb; j++) LK.push([1.57 + bw * (j + 0.5), bw, backY - (j % 2 ? 0.12 : 0), (j - (nb - 1) / 2) * -0.02, backY + (lng ? 0.5 : 0.24)]);
    LK.push([2 * Math.PI - 1.36, 0.42, sideY, 0, lng || bob ? sideY + 0.3 : -0.02]);
    LK.sort(function (a, b) { return a[0] - b[0]; });
    var prof = bob ? function (y) { return 1 + 0.12 * Math.sin(Math.min(1, -y / 0.75) * Math.PI * 0.62) - 0.24 * Math.max(0, -y - 0.55); }
      : (lng ? function (y) { return y > -0.8 ? 1 + 0.03 * y : 0.976 - 0.16 * (-y - 0.8); } : function (y) { return Math.sqrt(Math.max(0.1, 1 - y * y * 0.9)); });
    P.add(hairShell(T, HR, C, LK, prof, lod ? 5 : 10, !lod), hairC, [0, 0, 0], null, null, 7, 1);
    if (st === 'ポニー') {
      var tp = at(Math.PI, 0.52, 1.14); ring(HR * 0.17, HR * 0.075, T2, [tp.x, tp.y, tp.z - HR * 0.02], [0.75, 0, 0], null, 7, 3);
      tail([V(tp.x, tp.y, tp.z + HR * 0.1), V(tp.x, tp.y + HR * 0.16, tp.z - HR * 0.3), V(tp.x + HR * 0.04, tp.y - HR * 0.35, tp.z - HR * 0.62), V(tp.x + HR * 0.02, tp.y - HR * 1.15, tp.z - HR * 0.5), V(tp.x + HR * 0.12, tp.y - HR * 1.75, tp.z - HR * 0.2)], [0.14, 0.27, 0.38, 0.29, 0.02], 11);
    } else if (st === 'ツイン') {
      [1, -1].forEach(function (sd) {
        var tt = at(sd * 1.95, 0.42, 1.14); ring(HR * 0.15, HR * 0.075, T2, [tt.x, tt.y, tt.z], [0, Math.PI / 2 - sd * 0.35, 0], null, 7, 3);
        tail([V(tt.x - sd * HR * 0.08, tt.y, tt.z), V(tt.x + sd * HR * 0.3, tt.y + HR * 0.16, tt.z), V(tt.x + sd * HR * 0.6, tt.y - HR * 0.35, tt.z), V(tt.x + sd * HR * 0.5, tt.y - HR * 1.05, tt.z + HR * 0.06), V(tt.x + sd * HR * 0.78, tt.y - HR * 1.6, tt.z + HR * 0.16)], [0.14, 0.27, 0.36, 0.26, 0.02], 11);
      });
    } else if (st === 'おだんご') {
      [1, -1].forEach(function (sd) { var bb = at(sd * 1.15, hatOn ? -0.55 : 0.8, hatOn ? 1.25 : 1.32); ball(HR * 0.37, hairC, [bb.x, bb.y, bb.z - HR * 0.1], [1, 0.94, 1], 14, 10, 7, null, 1); if (!hatOn) ring(HR * 0.23, HR * 0.06, T2, [bb.x - sd * HR * 0.13, bb.y - HR * 0.24, bb.z - HR * 0.1], [Math.PI / 2, sd * 0.5, 0], null, 7, 3); });
    } else if (st === 'ツンツン' && !hatOn) {
      [[0.45, 0.8, 0.4, 1.46], [-0.3, 0.84, 0.42, 1.54], [-1.0, 0.8, 0.4, 1.46], [1.15, 0.82, 0.4, 1.44], [0.1, 0.97, 0.4, 1.5], [3.0, 0.92, 0.42, 1.5], [2.2, 0.82, 0.4, 1.46], [-2.1, 0.84, 0.4, 1.46], [3.14, 0.6, 0.42, 1.42]].forEach(function (q) {
        var b0 = at(q[0], q[1] - 0.12, 1.02), b1 = at(q[0], q[1] + 0.02, 1.27), b2 = at(q[0], Math.min(0.96, q[1] + 0.02), q[3]); b2.z -= HR * 0.22; b2.y += HR * 0.1; hs(b0, b1, b2, HR * q[2], HR * 0.2);
      });
    } else if ((st === 'ショート' || st === 'さっぱり') && !hatOn) {
      [[0.7, 0.9, 1.36], [-0.5, 0.92, 1.32], [2.6, 0.8, 1.3]].forEach(function (q) { hs(at(q[0] - 0.5, q[1], 1.04), at(q[0], q[1] + 0.05, 1.27), at(q[0] + 0.7, q[1] - 0.12, q[2] * 0.98), HR * 0.26, HR * 0.1); });
    }
    if (L.ahoge && !hatOn) hs(at(0.2, 0.97, 1.05), V(C.x + HR * 0.1, C.y + HR * 1.62, C.z + HR * 0.05), V(C.x + HR * 0.5, C.y + HR * 1.42, C.z + HR * 0.22), HR * 0.13, HR * 0.06);   // アホ毛
    // ===== 頭の物 =====
    if (L.hat === 'ニット') {
      P.add(new T.SphereGeometry(HR * 1.24, 30, 14, 0, Math.PI * 2, 0, 1.5), L.hatC, [0, HY + HR * 0.36, -HR * 0.08], [-0.2, 0, 0], [1, 1.02, 1], 7, 3);
      ring(HR * 1.18, HR * 0.17, mixc(L.hatC, '#ffffff', 0.25), [0, HY + HR * 0.5, -HR * 0.06], [Math.PI / 2 - 0.2, 0, 0], [1, 1, 1.15], 7, 3);
      ball(HR * 0.36, mixc(L.hatC, '#ffffff', 0.45), [0, HY + HR * 1.74, -HR * 0.36], null, 14, 10, 7, null, 3);
    } else if (L.hat === 'ベレー') {
      ball(1, L.hatC, [HR * 0.2, HY + HR * 1.0, -HR * 0.12], [HR * 1.3, HR * 0.46, HR * 1.22], 26, 12, 7, [-0.1, 0, -0.24], 3);
      ring(HR * 0.98, HR * 0.09, mixc(L.hatC, '#201018', 0.3), [HR * 0.06, HY + HR * 0.8, -HR * 0.08], [Math.PI / 2 - 0.12, 0.16, 0], null, 7, 3);
      tube(V(HR * 0.3, HY + HR * 1.4, -HR * 0.12), V(HR * 0.36, HY + HR * 1.62, -HR * 0.12), HR * 0.05, HR * 0.035, L.hatC, 7, 7);
    } else if (L.hat === 'キャップ') {
      P.add(new T.SphereGeometry(HR * 1.22, 28, 12, 0, Math.PI * 2, 0, 1.42), L.hatC, [0, HY + HR * 0.36, -HR * 0.08], [-0.2, 0, 0], [1, 0.92, 1.02], 7, 3);
      ball(1, mixc(L.hatC, '#201018', 0.18), [0, HY + HR * 0.56, HR * 1.12], [HR * 0.82, HR * 0.07, HR * 0.66], 20, 8, 7, [0.2, 0, 0], 3);   // つば
      ball(HR * 0.1, T2, [0, HY + HR * 1.47, -HR * 0.3], [1, 0.7, 1], 8, 6, 7);
      ball(HR * 0.24, T2, [0, HY + HR * 1.03, HR * 0.95], [1, 0.9, 0.3], 12, 8, 7, [-0.5, 0, 0]);                                       // 前の まるい しるし
    } else if (L.hat === 'ねこみみ') {
      [1, -1].forEach(function (sd) {
        P.add(new T.ConeGeometry(HR * 0.4, HR * 0.68, lod ? 10 : 12, 1), hairC, [sd * HR * 0.64, HY + HR * 1.18, -HR * 0.1], [0, 0, -sd * 0.4], [1, 1, 0.55], 7, 1);
        P.add(new T.ConeGeometry(HR * 0.25, HR * 0.46, lod ? 10 : 12, 1), '#f7b0c4', [sd * HR * 0.65, HY + HR * 1.13, HR * 0.05], [0, 0, -sd * 0.4], [1, 1, 0.4], 7, 0);
      });
    } else if (L.hat === 'リボン') {
      var bx = HR * 0.62, by = HY + HR * 0.98, bz = HR * 0.25;
      [1, -1].forEach(function (sd) { ball(HR * 0.3, L.hatC, [bx + sd * HR * 0.27, by + sd * -HR * 0.13 + HR * 0.04, bz], [1.05, 0.72, 0.42], 12, 8, 7, [0, 0, sd * 0.35 - 0.45], 3); });
      ball(HR * 0.13, mixc(L.hatC, '#ffffff', 0.3), [bx, by, bz + HR * 0.08], null, 10, 7, 7, null, 3);
    } else if (L.hat === 'サンタ') {
      sw([V(0, HY + HR * 0.5, -HR * 0.06), V(HR * 0.03, HY + HR * 1.0, -HR * 0.12), V(HR * 0.2, HY + HR * 1.5, -HR * 0.22), V(HR * 0.62, HY + HR * 1.78, -HR * 0.3), V(HR * 1.02, HY + HR * 1.55, -HR * 0.3)], [HR * 1.2, HR * 1.02, HR * 0.66, HR * 0.36, HR * 0.12], '#d8353c', 7, 3, 22);
      ring(HR * 1.18, HR * 0.2, '#fff7f0', [0, HY + HR * 0.52, -HR * 0.06], [Math.PI / 2 - 0.18, 0, 0], [1, 1, 1.05], 7, 3);
      ball(HR * 0.27, '#fff7f0', [HR * 1.1, HY + HR * 1.44, -HR * 0.3], null, 12, 8, 7, null, 3);
    }
    // ===== 小物: イヤーマフ・ヘッドホン =====
    if (L.item === 'イヤーマフ' || L.item === 'ヘッドホン') {
      var ic = L.itemC, mf = L.item === 'イヤーマフ';
      [1, -1].forEach(function (sd) { ball(HR * (mf ? 0.38 : 0.33), ic, [sd * HR * 1.16, HY - HR * 0.08, -HR * 0.02], [0.62, 1, 1], 14, 9, 7, null, mf ? 3 : 0); if (!mf) ball(HR * 0.2, mixc(ic, '#ffffff', 0.5), [sd * HR * 1.33, HY - HR * 0.08, -HR * 0.02], [0.4, 1, 1], 10, 7, 7); });
      P.add(new T.TorusGeometry(HR * 1.24, HR * 0.07, 8, 26, Math.PI), mf ? T2 : '#3a3a44', [0, HY - HR * 0.02, -HR * 0.06], null, [1, 1.04, 1.2], 7);
    }
    var body = new T.BufferGeometry();
    body.setAttribute('position', new T.BufferAttribute(new Float32Array(P.p), 3));
    body.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.n), 3));
    body.setAttribute('color', new T.BufferAttribute(new Float32Array(P.c), 3));
    body.setAttribute('aP', new T.BufferAttribute(new Float32Array(P.k), 1));
    body.setAttribute('aM', new T.BufferAttribute(new Float32Array(P.m), 1));
    var hatTop = L.hat === 'ニット' ? 2.1 : L.hat === 'サンタ' ? 2.05 : L.hat === 'ねこみみ' ? 1.55 : L.hat === 'ベレー' ? 1.62 : L.hat === 'キャップ' ? 1.52 : (st === 'おだんご' ? 1.42 : (st === 'ツンツン' ? 1.45 : 1.18));
    return { geo: body, D: D, tris: P.tris(), top: HY + HR * hatTop, faceAt: { y: HY, r: HR },
      joints: { S: [SH - 0.016, NK - 0.085 * s], E: D.ARM * 0.47, EO: EO, HAND: [WO[0] + 0.004, WO[1] - 0.036 * s, WO[2] + 0.006], HIP: HIP, NECK: NK - 0.02 } };
  }
  function lumOf(hex) { var c = parseInt(String(hex).slice(1), 16); return ((c >> 16) * 0.3 + ((c >> 8) & 255) * 0.59 + (c & 255) * 0.11) / 255; }

  // ---------- ポーズ(しるしの部分を回す) ----------
  // lean: 体重をのせる足(1/-1)・tilt: 首のかしげ・arm: [左, 右] = [肩の前後, 肩の開き, ひじの曲げ]
  var POSES = {
    'たつ': { lean: 1, tilt: 0.1, arm: [[0.12, 0.05, 0.35], [0.1, 0.08, 0.5]] },
    'てをふる': { lean: -1, tilt: -0.12, arm: [[0.1, 0.05, 0.3], [0.1, 2.05, 0.5]] },
    'ばんざい': { lean: 0, tilt: 0.05, arm: [[0.1, 2.2, 0.2], [0.1, 2.2, 0.2]] },
    'ガッツ': { lean: 1, tilt: 0.14, arm: [[0.1, 0.06, 0.4], [0.55, 0.32, 2.05]] }
  };
  function pose(T, B, name) {
    var pz = POSES[name] || POSES['たつ'], g = B.geo.clone(), P = g.attributes.position, N = g.attributes.normal, K = g.attributes.aP, J = B.joints;
    var v = new T.Vector3(), n = new T.Vector3(), i, k;
    function rotAbout(i, piv, q) { v.fromBufferAttribute(P, i).sub(piv).applyQuaternion(q).add(piv); P.setXYZ(i, v.x, v.y, v.z); n.fromBufferAttribute(N, i).applyQuaternion(q); N.setXYZ(i, n.x, n.y, n.z); }
    var Q = function (x, y, z) { return new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')); };
    [0, 1].forEach(function (ai) {
      var sd = ai === 0 ? 1 : -1, a = pz.arm[ai], S = new T.Vector3(sd * J.S[0], J.S[1], 0);
      var qU = Q(-a[0], 0, sd * a[1]), E = new T.Vector3(sd * J.EO[0], J.EO[1], J.EO[2]).applyQuaternion(qU).add(S);
      var qL = new T.Quaternion().setFromAxisAngle(new T.Vector3(1, 0, 0).applyQuaternion(qU), -a[2]);
      for (var i2 = 0; i2 < K.count; i2++) {
        var k2 = K.getX(i2);
        if (k2 === 3 + ai || k2 === 5 + ai) rotAbout(i2, S, qU);
        if (k2 === 5 + ai) rotAbout(i2, E, qL);
      }
    });
    var qH = Q(0, 0, pz.tilt), neck = new T.Vector3(0, J.NECK, 0);
    for (i = 0; i < K.count; i++) {
      k = K.getX(i);
      if (k === 7) rotAbout(i, neck, qH);
      if (pz.lean && (k === 1 || k === 2)) { if ((k === 1 ? 1 : -1) === -pz.lean) { v.fromBufferAttribute(P, i); var f = 1 - v.y / J.HIP; P.setXYZ(i, v.x - pz.lean * 0.012 * f, v.y + 0.004 * f, v.z + 0.02 * f * f); } }
      if (pz.lean && k !== 1 && k !== 2) { v.fromBufferAttribute(P, i); if (v.y > J.HIP * 0.85) P.setX(i, v.x + pz.lean * 0.012); }
    }
    g.computeBoundingSphere(); return g;
  }

  // ---------- 顔の絵(2026-12-25 描き直し: 大きな うるんだ目・同じ向きの ひかり・ふんわりした ほお・小さな口) ----------
  function face(L, kind) {
    var S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
    var g = cv.getContext('2d'), eye = EYE_C[L.eye] || EYE_C[0], line = '#3b2430', KR = L.kao === 'きりっ', PI = Math.PI;
    kind = kind || L.face || 'えがお';
    var happy = kind === 'にこっ', surprise = kind === 'びっくり', calm = kind === 'ほほえみ';
    g.scale(2, 2);   // 256 の座標で描く(まん中 128・頭の半径 = およそ 158)
    g.lineCap = 'round'; g.lineJoin = 'round';
    function ell(x, y, rx, ry, col, a, rot) { g.save(); g.globalAlpha = a == null ? 1 : a; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, PI * 2); g.fill(); g.restore(); }
    var EX = KR ? 47 : 52, EY = KR ? 138 : 142, RX = KR ? 24 : 28.5, RY = surprise ? (KR ? 29 : 37) : (KR ? 25 : 34.5);
    [1, -1].forEach(function (sd) {   // ほお(ふんわり 横長)
      var cx = 128 + sd * (KR ? 74 : 80), cy = EY + (KR ? 33 : 36), al = KR ? 0.2 : 0.55; g.save(); g.translate(cx, cy); g.scale(1.35, 0.85);
      var gr = g.createRadialGradient(0, 0, 1, 0, 0, 19); gr.addColorStop(0, 'rgba(255,112,128,' + al + ')'); gr.addColorStop(0.55, 'rgba(255,120,135,' + al * 0.6 + ')'); gr.addColorStop(1, 'rgba(255,120,135,0)'); g.fillStyle = gr; g.fillRect(-20, -20, 40, 40); g.restore();
      if (!KR) ell(cx - 7, cy - 4, 3.4, 2, '#ffffff', 0.45, -0.4);
    });
    [1, -1].forEach(function (sd) {
      var cx = 128 + sd * EX, cy = EY, rx = RX, ry = RY, X = function (v) { return cx + sd * v; };   // X(+) = 顔の 外がわ
      // まゆ
      var by = cy - ry - (surprise ? 15 : 10); g.strokeStyle = '#6a4438'; g.lineWidth = KR ? 5 : 4; g.globalAlpha = 0.85; g.beginPath();
      if (KR) { g.moveTo(X(-15), by + 5); g.quadraticCurveTo(X(3), by - 3, X(20), by - 1); } else { g.moveTo(X(-11), by + 2); g.quadraticCurveTo(X(2), by - 5, X(15), by + 2); }
      g.stroke(); g.globalAlpha = 1;
      if (happy) {                       // にこっ: 弓なりの 目
        g.strokeStyle = line; g.lineWidth = KR ? 5.5 : 6; g.beginPath(); g.moveTo(cx - rx * 0.92, cy + 7); g.quadraticCurveTo(cx, cy - (KR ? 14 : 19), cx + rx * 0.92, cy + 7); g.stroke();
        if (!KR) { g.lineWidth = 3.4; g.beginPath(); g.moveTo(X(rx * 0.86), cy + 3); g.lineTo(X(rx * 1.2), cy - 3); g.stroke(); }
        return;
      }
      var top = calm ? 0.12 : 0;         // ほほえみは 少し 目を ほそめる
      g.save(); g.beginPath();
      if (KR) { g.moveTo(X(-rx), cy + 2); g.bezierCurveTo(X(-rx * 0.8), cy - ry * 0.95, X(rx * 0.5), cy - ry * 1.25, X(rx * 1.05), cy - ry * 0.32); g.bezierCurveTo(X(rx * 1.0), cy + ry * 0.75, X(rx * 0.45), cy + ry, X(0), cy + ry * 0.98); g.bezierCurveTo(X(-rx * 0.7), cy + ry * 0.95, X(-rx), cy + ry * 0.5, X(-rx), cy + 2); }
      else g.ellipse(cx, cy, rx, ry, 0, 0, PI * 2);
      g.clip(); g.fillStyle = '#ffffff'; g.fillRect(cx - 40, cy - 45, 80, 90);
      var ix = X(-1.5), iy = cy + ry * 0.06, irx = rx * (surprise ? 0.74 : 0.86), iry = ry * (surprise ? 0.78 : (KR ? 1.0 : 0.94));
      var gr2 = g.createLinearGradient(0, iy - iry, 0, iy + iry); gr2.addColorStop(0, shade(eye, -0.78)); gr2.addColorStop(0.42, shade(eye, -0.38)); gr2.addColorStop(0.78, shade(eye, 0.12)); gr2.addColorStop(1, shade(eye, 0.6));
      ell(ix, iy, irx, iry, shade(eye, -0.72)); ell(ix, iy + 0.4, irx - 2, iry - 2, gr2);
      ell(ix, iy + iry * 0.02, irx * 0.46, iry * 0.5, shade(eye, -0.86));                        // ひとみ
      g.save(); g.globalAlpha = 0.75; g.fillStyle = shade(eye, 0.72); g.beginPath(); g.ellipse(ix, iy + iry * 0.52, irx * 0.66, iry * 0.32, 0, 0, PI); g.fill(); g.restore();   // 下の 明るい うるおい
      ell(cx, cy - ry * 1.02, rx * 1.3, ry * (0.42 + top), 'rgba(60,34,60,0.34)');                // まつげの影
      ell(ix - irx * 0.36, iy - iry * 0.4, irx * 0.36, iry * 0.3, '#ffffff', 1, -0.25);            // ひかりは 両目とも 同じ がわ
      ell(ix + irx * 0.42, iy + iry * 0.36, irx * 0.17, iry * 0.14, '#ffffff', 0.95);
      if (!KR) ell(ix + irx * 0.5, iy - iry * 0.32, irx * 0.09, iry * 0.08, '#ffffff', 0.85);
      g.restore();
      // 上の まつげ: まん中が 太く・外がわで ぴんと はねる(ぬりつぶした形)
      g.fillStyle = line; g.beginPath();
      if (KR) { g.moveTo(X(-rx - 1.5), cy + 1); g.bezierCurveTo(X(-rx * 0.85), cy - ry * 1.05, X(rx * 0.5), cy - ry * 1.42, X(rx + 6), cy - ry * 0.62); g.lineTo(X(rx + 1), cy - ry * 0.2); g.bezierCurveTo(X(rx * 0.5), cy - ry * 0.98, X(-rx * 0.65), cy - ry * 0.78, X(-rx - 1.5), cy + 1); }
      else { g.moveTo(X(-rx - 0.5), cy - ry * 0.25); g.bezierCurveTo(X(-rx * 0.9), cy - ry * 1.16, X(rx * 0.75), cy - ry * 1.36, X(rx + 2), cy - ry * 0.52); g.quadraticCurveTo(X(rx + 6), cy - ry * 0.62, X(rx + 9), cy - ry * 0.86); g.quadraticCurveTo(X(rx + 7), cy - ry * 0.32, X(rx + 0.5), cy - ry * 0.14); g.bezierCurveTo(X(rx * 0.68), cy - ry * (1.02 - top), X(-rx * 0.72), cy - ry * (0.98 - top), X(-rx - 0.5), cy - ry * 0.25); }
      g.fill();
      g.strokeStyle = line; g.globalAlpha = 0.6; g.lineWidth = 2; g.beginPath(); g.moveTo(X(-rx * 0.4), cy + ry * (KR ? 0.97 : 0.95)); g.quadraticCurveTo(X(rx * 0.35), cy + ry * 1.05, X(rx * 0.78), cy + ry * 0.68); g.stroke(); g.globalAlpha = 1;
    });
    if (L.item === 'メガネ') {
      var gc = L.itemC || '#3a2a2a'; g.strokeStyle = gc; g.lineWidth = 4.4;
      [1, -1].forEach(function (sd) { var x = 128 + sd * EX; g.fillStyle = 'rgba(214,236,255,0.16)'; g.beginPath(); g.ellipse(x, EY + 1, 38, 37, 0, 0, PI * 2); g.fill(); g.stroke(); g.strokeStyle = 'rgba(255,255,255,0.6)'; g.lineWidth = 3; g.beginPath(); g.arc(x, EY + 1, 31, PI * 1.12, PI * 1.34); g.stroke(); g.strokeStyle = gc; g.lineWidth = 4.4; g.beginPath(); g.moveTo(x + sd * 38, EY - 4); g.lineTo(x + sd * 54, EY - 9); g.stroke(); });
      g.beginPath(); g.moveTo(128 - EX + 37, EY - 4); g.quadraticCurveTo(128, EY - 12, 128 + EX - 37, EY - 4); g.stroke();
    }
    g.strokeStyle = 'rgba(200,104,92,0.75)'; g.lineWidth = 2.6; g.beginPath(); g.moveTo(126.5, 168); g.quadraticCurveTo(128.5, 170, 130.5, 168); g.stroke();   // 鼻は 小さな 影だけ
    var my = KR ? 180 : 183; g.strokeStyle = KR ? '#6e3636' : '#8a3440'; g.lineWidth = 2.8;
    if (surprise) { ell(128, my + 4, 6.5, 8, '#9a3440'); ell(128, my + 8, 4, 3, '#ff8f9b'); }
    else if (kind === 'えがお' || happy) {
      var mw = KR ? 11 : 12.5, mh = KR ? 9 : 13; g.fillStyle = '#93323f'; g.beginPath(); g.moveTo(128 - mw, my); g.quadraticCurveTo(128, my + 3.5, 128 + mw, my); g.bezierCurveTo(128 + mw * 0.85, my + mh, 128 - mw * 0.85, my + mh, 128 - mw, my); g.closePath();
      g.save(); g.fill(); g.clip(); ell(128, my + mh * 0.92, mw * 0.62, mh * 0.42, '#ff8f9b'); g.restore(); g.stroke();
    } else { g.beginPath(); g.moveTo(119, my + 1); g.quadraticCurveTo(128, my + 8, 137, my + 1); g.stroke(); }
    return cv;
  }
  function shade(hex, t) { var c = parseInt(hex.slice(1), 16), r = c >> 16, gg = (c >> 8) & 255, b = c & 255; if (t > 0) { r += (255 - r) * t; gg += (255 - gg) * t; b += (255 - b) * t; } else { r *= 1 + t; gg *= 1 + t; b *= 1 + t; } return 'rgb(' + (r | 0) + ',' + (gg | 0) + ',' + (b | 0) + ')'; }

  function faceMesh(T, B, cv) {
    var pg = faceGeo(T, B, 16);
    var tx = new T.CanvasTexture(cv); tx.colorSpace = T.SRGBColorSpace; tx.anisotropy = 8;
    var mesh = new T.Mesh(pg, new T.MeshBasicMaterial({ map: tx, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, toneMapped: false }));
    mesh.renderOrder = 2; return mesh;
  }

  // ---------- 塗り(段の塗り・むらさきの影・ふちの光・髪のツヤ) ----------
  function toonMat(T, opt) {
    return new T.ShaderMaterial({
      vertexColors: true,
      uniforms: { uL: { value: new T.Vector3(-0.55, 0.6, 0.75).normalize() }, uShadow: { value: new T.Color(opt.shadow || '#a48bc6') }, uRim: { value: new T.Color(opt.rim || '#bcd2ff') }, uRimK: { value: opt.rimK == null ? 0.22 : opt.rimK }, uAmb: { value: new T.Color(opt.amb || '#f3e9e2') } },
      vertexShader: 'attribute float aM; varying vec3 vC; varying vec3 vN; varying vec3 vV; varying float vM; varying vec3 vNv;\n' +
        'void main(){ vC = color; vM = aM; vN = normalize(mat3(modelMatrix) * normal); vNv = normalize(normalMatrix * normal); vec4 wp = modelMatrix * vec4(position,1.0); vV = normalize(cameraPosition - wp.xyz); gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'uniform vec3 uL; uniform vec3 uShadow; uniform vec3 uRim; uniform float uRimK; uniform vec3 uAmb; varying vec3 vC; varying vec3 vN; varying vec3 vV; varying float vM; varying vec3 vNv;\n' +
        'void main(){ vec3 N = normalize(vN); float d = dot(N, uL) * 0.5 + 0.5;\n' +
        ' float soft = vM > 2.5 ? 0.1 : 0.03; float th = (vM > 1.5 && vM < 2.5) ? 0.3 : 0.47;\n' +
        ' float lit = smoothstep(th - soft, th + soft, d);\n' +
        ' vec3 col = mix(vC * uShadow, vC, lit);\n' +
        ' col *= mix(0.93, 1.04, clamp(N.y * 0.5 + 0.5, 0.0, 1.0)) * uAmb;\n' +
        ' float rim = pow(1.0 - max(dot(N, normalize(vV)), 0.0), 3.0); col += uRim * rim * uRimK * (1.0 - lit * 0.7);\n' +
        ' if (vM > 0.5 && vM < 1.5) { float y = normalize(vNv).y; float ring = smoothstep(0.32, 0.4, y) * (1.0 - smoothstep(0.52, 0.62, y)); col += vec3(0.3, 0.28, 0.34) * (0.4 + 0.6 * lit) * ring * 0.85; }\n' +
        ' gl_FragColor = vec4(col, 1.0);\n #include <tonemapping_fragment>\n #include <colorspace_fragment>\n }'
    });
  }
  function lineMat(T, w) {
    return new T.ShaderMaterial({
      vertexColors: true, side: T.BackSide,
      vertexShader: 'attribute float aM; varying vec3 vC; void main(){ vC = color; float ww = ' + w.toFixed(4) + ' * ((aM > 1.5 && aM < 2.5) ? 0.7 : 1.0); vec4 wp = modelMatrix * vec4(position + normal * ww, 1.0); gl_Position = projectionMatrix * viewMatrix * wp; }',
      fragmentShader: 'varying vec3 vC; void main(){ vec3 c = vC * vec3(0.075, 0.055, 0.08) + vec3(0.012, 0.006, 0.014); gl_FragColor = vec4(c, 1.0);\n #include <colorspace_fragment>\n }'
    });
  }

  function doll(T, L, opt) {
    opt = opt || {};
    var B = build(T, L, { lod: opt.lod }), geo = pose(T, B, opt.pose || "たつ"), grp = new T.Group();
    grp.add(new T.Mesh(geo, toonMat(T, opt)));
    if (opt.line !== 0) grp.add(new T.Mesh(geo, lineMat(T, opt.line || 0.0055)));
    var fm = faceMesh(T, B, face(L, opt.face)), pz = POSES[opt.pose || 'たつ'] || POSES['たつ'], ny = B.joints.NECK;   // 顔も 首のかしげに合わせる
    fm.geometry.translate(0, -ny, 0); fm.geometry.applyMatrix4(new T.Matrix4().makeRotationZ(pz.tilt)); fm.geometry.translate((pz.lean || 0) * 0.012, ny, 0);
    grp.add(fm);
    grp.userData = { top: B.top, D: B.D, tris: B.tris };
    return grp;
  }

  window.OBRA_avatar2 = { LOOKS: LOOKS, kisetsuOK: kisetsuOK, SKINS: SKINS, HAIR_C: HAIR_C, EYE_C: EYE_C, PAL: PAL, SWATCH: SWATCH, OPT: OPT, POSES: POSES,
    build: build, pose: pose, face: face, doll: doll, encode: encode, decode: decode, fromOld: fromOld, lookKey: lookKey, omakase: omakase, copy: copy, islandGeo: islandGeo };
})();
