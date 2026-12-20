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
  function lookKey(L) { return encode(L).join(','); }
  // おまかせ: 見本から1つ選び、髪の色・顔・小物を少し変える(合う色の中で)
  function omakase(rnd) {
    rnd = rnd || Math.random; var L = copy(LOOKS[Math.floor(rnd() * LOOKS.length)]);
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
      var x = p.getX(i), y = p.getY(i) - HR * 0.1, yy = y / (HR * 1.02), k = headK(yy), ch = cheekK(yy), rx = HR * k * ch, rz = HR * k * 0.97, q = 1 - (x * x) / (rx * rx) - yy * yy;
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
  // 頭の形(y は -1〜1)。あごは 小さく、ほおは 少しふっくら。顔の板も 同じ形にそわせる。
  function headK(y) { if (y >= 0) return 1; var k = 1 - 0.22 * y * y - 1.1 * Math.pow(Math.max(0, -y - 0.32), 2); return Math.max(0.18, k); }
  function cheekK(y) { return (y < 0 && y > -0.75) ? 1 + 0.035 * Math.sin((-y) / 0.75 * Math.PI) : 1; }
  function dims(body) {
    // ふつう: 身長 約1.46m・約4.8頭身(かわいさ優先)。ちび: 約3頭身。
    if (body === 'ちび') return { s: 0.8, HY: 0.92, HR: 0.16, NECK: 0.73, SH: 0.12, HIP: 0.4, ARM: 0.34 };
    if (body === 'おとこ') return { s: 1.1, HY: 1.45, HR: 0.146, NECK: 1.245, SH: 0.19, HIP: 0.77, ARM: 0.57 };   // 大人の男の人: 約1.62m・肩はば広め・頭は小さめ
    return { s: 1, HY: 1.235, HR: 0.152, NECK: 1.03, SH: 0.152, HIP: 0.64, ARM: 0.47 };
  }

  function build(T, L, opt) {
    var Q = opt && opt.lod ? 0.42 : 1, QS = function (n) { return Math.max(3, Math.round(n * Q)); };
    if (Q < 1) T = lodT(T, QS);   // 軽い形: 丸い部品の きざみを 全部へらす
    var D = dims(L.body), s = D.s, P = new Parts(T), skin = SKINS[L.skin] || SKINS[0], hairC = (typeof L.hairC === 'string' && L.hairC.charAt(0) === '#') ? L.hairC : (HAIR_C[L.hairC] || HAIR_C[0]);   // '#' の色も そのまま 使える(作品のキャラ用 2026-12-21)
    var V = function (x, y, z) { return new T.Vector3(x, y, z); };
    function lathe(pts, col, seg, part, mat) { P.add(new T.LatheGeometry(pts.map(function (q) { return new T.Vector2(q[0], q[1]); }), seg || 20), col, [0, 0, 0], null, null, part, mat); }
    function ball(r, col, pos, scl, w, h, part, rot, mat) { P.add(new T.SphereGeometry(r, w || 12, h || 8), col, pos, rot || null, scl, part, mat); }
    function tube(a, b, ra, rb, col, part, seg, mat) {
      var d = new T.Vector3().subVectors(b, a), len = d.length();
      P.add(new T.CylinderGeometry(rb, ra, len, seg || 12, 1, false), col, [(a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2], new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize()), null, part, mat);
    }
    var HY = D.HY, HR = D.HR, HIP = D.HIP, SH = D.SH, NK = D.NECK, i, j;

    // ===== 足とくつ =====
    [1, -1].forEach(function (sd) {
      var pt = sd > 0 ? 1 : 2, x = sd * 0.062 * s, legC = L.bot === 'ズボン' ? L.botC : L.leg;
      if (L.bot === 'ショート') ball(0.05 * s, L.botC, [x, HIP - 0.06 * s, 0], [1.25, 1.4, 1.2], 12, 8, pt, null, 3);
      tube(V(x, HIP + 0.02, 0), V(x * 0.98, HIP * 0.5, 0.008), 0.06 * s, 0.042 * s, legC, pt, 14);
      ball(0.043 * s, legC, [x * 0.98, HIP * 0.5, 0.008], null, 10, 7, pt);
      tube(V(x * 0.98, HIP * 0.5, 0.008), V(x * 0.96, 0.085 * s, 0), 0.041 * s, 0.03 * s, legC, pt, 14);
      ball(0.044 * s, legC, [x * 0.975, HIP * 0.36, -0.006 * s], [1, 1.9, 1.05], 12, 8, pt);   // ふくらはぎ
      tube(V(x * 0.96, 0.16 * s, 0), V(x * 0.96, 0.03 * s, 0.004), 0.041 * s, 0.043 * s, L.shoe, pt, 12);
      ball(0.046 * s, L.shoe, [x * 0.96, 0.042 * s, 0.03 * s], [0.95, 0.72, 1.45], 12, 8, pt);
      P.add(new T.CylinderGeometry(0.05 * s, 0.05 * s, 0.012, 14), '#3a2a2a', [x * 0.96, 0.006, 0.022 * s], null, [0.95, 1, 1.5], pt);   // くつ底
      tube(V(x * 0.96, 0.168 * s, 0), V(x * 0.96, 0.148 * s, 0), 0.046 * s, 0.046 * s, L.top2 || '#fff', pt, 12, 3);
    });
    // ===== 下 =====
    if (L.bot === 'スカート') {
      var top = HIP + 0.09 * s, bot = HIP - 0.17 * s;
      var skirt = new T.LatheGeometry([new T.Vector2(0.001, bot), new T.Vector2(0.2 * s, bot), new T.Vector2(0.15 * s, HIP), new T.Vector2(0.118 * s, top), new T.Vector2(0.001, top)], 40);
      var sp = skirt.attributes.position;
      for (i = 0; i < sp.count; i++) { var x0 = sp.getX(i), z0 = sp.getZ(i), y0 = sp.getY(i), r0 = Math.hypot(x0, z0); if (r0 < 0.01) continue; var an = Math.atan2(z0, x0), f = (top - y0) / (top - bot), wv = 1 + 0.07 * f * Math.cos(an * 16); sp.setXYZ(i, x0 * wv, y0, z0 * wv); }
      skirt.computeVertexNormals(); P.add(skirt, L.botC, [0, 0, 0], null, null, 0, 3);
    } else if (L.bot === 'ショート') {
      lathe([[0.001, HIP - 0.11 * s], [0.155 * s, HIP - 0.11 * s], [0.14 * s, HIP + 0.02], [0.118 * s, HIP + 0.1 * s], [0.001, HIP + 0.1 * s]], L.botC, 24, 0, 3);
      P.add(new T.BoxGeometry(0.006, 0.12 * s, 0.006), L.top2 || '#fff', [0, HIP - 0.04, 0.142 * s]);
    } else {
      lathe([[0.001, HIP - 0.07 * s], [0.12 * s, HIP - 0.07 * s], [0.128 * s, HIP + 0.04], [0.118 * s, HIP + 0.1 * s], [0.001, HIP + 0.1 * s]], L.botC, 18, 0, 3);
    }
    // ===== 上の服 =====
    var hem = L.top === 'コート' ? (L.bot === 'スカート' ? 0.04 : 0.17) : -0.02;
    lathe([[0.001, HIP - hem * s], [0.175 * s + hem * 0.15, HIP - hem * s], [0.14 * s, HIP + 0.04], [0.118 * s, HIP + 0.17 * s], [0.13 * s, NK - 0.15 * s], [SH - 0.012, NK - 0.07 * s], [SH * 0.78, NK - 0.025 * s], [0.06 * s, NK], [0.001, NK]], L.topC, 32, 0, 3);
    if (L.top === 'コート') {
      lathe([[0.001, HIP - hem * s - 0.012], [0.178 * s + hem * 0.15, HIP - hem * s - 0.012], [0.18 * s + hem * 0.15, HIP - hem * s + 0.026], [0.001, HIP - hem * s + 0.026]], L.top2, 32, 0, 3);
      P.add(new T.BoxGeometry(0.02 * s, (NK - HIP + hem * s) * 0.9, 0.012), L.top2, [0.012 * s, (NK + HIP - hem * s) / 2 - 0.03, 0.131 * s], [-0.06, 0, 0]);
      [0, 1, 2].forEach(function (b) { ball(0.011 * s, '#6a4a3a', [-0.025 * s, HIP + 0.04 + b * 0.085 * s, 0.137 * s - b * 0.003], [1, 1, 0.5], 8, 6); });
      [1, -1].forEach(function (sd) { P.add(new T.BoxGeometry(0.06 * s, 0.045 * s, 0.01), L.top2, [sd * 0.085 * s, HIP + 0.01, 0.145 * s], [0, sd * 0.35, 0]); });
      P.add(new T.TorusGeometry(0.075 * s, 0.03 * s, 10, 22), L.top2, [0, NK - 0.012, 0.004], [Math.PI / 2 - 0.18, 0, 0], [1.05, 1, 1], 0, 3);
    } else if (L.top === 'セーター') {   // タートルネック・すそと そで口の ゴム編み
      P.add(new T.CylinderGeometry(0.052 * s, 0.062 * s, 0.07 * s, 18, 1, true), L.topC, [0, NK + 0.012, 0.002], null, null, 0, 3);
      P.add(new T.TorusGeometry(0.054 * s, 0.014 * s, 8, 20), L.topC, [0, NK + 0.045 * s, 0.002], [Math.PI / 2, 0, 0], null, 0, 3);
      lathe([[0.001, HIP - 0.04], [(L.bot === 'スカート' ? 0.168 : 0.15) * s, HIP - 0.04], [(L.bot === 'スカート' ? 0.17 : 0.152) * s, HIP + 0.01], [0.001, HIP + 0.01]], L.top2, 28, 0, 3);
    } else if (L.top === 'ダウン') {   // ふくらんだ段
      for (var dn = 0; dn < 4; dn++) { var yy0 = HIP + 0.0 + dn * (NK - HIP - 0.06) / 4; P.add(new T.TorusGeometry(0.128 * s + (dn === 3 ? -0.005 : 0.004), 0.034 * s, 8, 26), L.topC, [0, yy0 + 0.03, 0], [Math.PI / 2, 0, 0], [1, 0.88, 1], 0, 3); }
      P.add(new T.CylinderGeometry(0.06 * s, 0.075 * s, 0.06 * s, 18, 1, true), L.topC, [0, NK + 0.005, 0], null, null, 0, 3);
      P.add(new T.BoxGeometry(0.012 * s, NK - HIP, 0.01), L.top2, [0, (NK + HIP) / 2, 0.148 * s]);
    } else if (L.top === 'パーカー') {
      P.add(new T.BoxGeometry(0.15 * s, 0.07 * s, 0.03 * s), L.top2, [0, HIP + 0.06 * s, 0.118 * s], [-0.12, 0, 0]);
      P.add(new T.SphereGeometry(0.13 * s, 16, 10, 0, Math.PI * 2, 0, Math.PI * 0.6), L.topC, [0, NK - 0.03, -0.075 * s], [-1.75, 0, 0], [1.05, 0.95, 0.75], 0, 3);
      P.add(new T.TorusGeometry(0.07 * s, 0.022 * s, 8, 20), L.topC, [0, NK - 0.012, 0.004], [Math.PI / 2 - 0.15, 0, 0], null, 0, 3);
      [1, -1].forEach(function (sd) { tube(V(sd * 0.028 * s, NK - 0.03, 0.08 * s), V(sd * 0.032 * s, NK - 0.16 * s, 0.112 * s), 0.0055, 0.0055, L.top2, 0, 5); ball(0.009, L.top2, [sd * 0.032 * s, NK - 0.165 * s, 0.112 * s], null, 6, 4); });
      lathe([[0.001, HIP - 0.035], [(L.bot === 'スカート' ? 0.168 : 0.152) * s, HIP - 0.035], [(L.bot === 'スカート' ? 0.17 : 0.152) * s, HIP], [0.001, HIP]], L.top2, 28, 0, 3);
    }
    var neckC = new T.Color(skin).multiply(new T.Color('#e2bfc4')).getStyle();
    tube(V(0, NK - 0.03, 0), V(0, HY - HR * 0.55, 0.004), 0.035 * s, 0.031 * s, neckC, 7, 12, 0);   // 首(あごの影の色)
    // ===== 腕(上腕3/4・前腕5/6)。手は2本。 =====
    [1, -1].forEach(function (sd) {
      var up = sd > 0 ? 3 : 4, lo = sd > 0 ? 5 : 6;
      var S = V(sd * (SH - 0.016), NK - 0.065 * s, 0), E = V(sd * (SH + 0.022 * s), S.y - D.ARM * 0.47, -0.012), W = V(sd * (SH + 0.01 * s), S.y - D.ARM * 0.92, 0.04 * s);
      ball(0.05 * s, L.topC, [S.x, S.y, S.z], [1, 1.05, 1], 12, 8, up, null, 3);
      tube(S, E, 0.05 * s, 0.043 * s, L.topC, up, 12, 3);
      ball(0.043 * s, L.topC, [E.x, E.y, E.z], null, 10, 7, lo, null, 3);
      tube(E, W, 0.043 * s, 0.047 * s, L.topC, lo, 12, 3);
      tube(V(W.x, W.y + 0.016, W.z), V(W.x, W.y - 0.012, W.z + 0.002), 0.05 * s, 0.05 * s, L.top2 || L.topC, lo, 12, 3);
      ball(0.03 * s, skin, [W.x - sd * 0.004, W.y - 0.04 * s, W.z + 0.004], [0.78, 1.12, 0.62], 12, 8, lo, null, 2);
      ball(0.012 * s, skin, [W.x - sd * 0.018 * s, W.y - 0.032 * s, W.z + 0.016 * s], [1, 1.5, 1], 8, 6, lo, null, 2);
    });
    if (L.item === 'マフラー') {
      P.add(new T.TorusGeometry(0.066 * s, 0.03 * s, 10, 22), L.itemC, [0, NK + 0.005, 0.008], [Math.PI / 2 - 0.15, 0, 0], [1.08, 1, 1], 0, 3);
      P.add(new T.BoxGeometry(0.05 * s, 0.15 * s, 0.022 * s), L.itemC, [0.05 * s, NK - 0.09 * s, 0.1 * s], [0.18, 0, 0.1], null, 0, 3);
      P.add(new T.BoxGeometry(0.052 * s, 0.012 * s, 0.024 * s), L.top2 || '#fff', [0.052 * s, NK - 0.16 * s, 0.112 * s], [0.18, 0, 0.1], null, 0, 3);
    }
    // ===== 頭(たまご形・ほおが ふっくら・あごは 小さく) =====
    var head = new T.SphereGeometry(HR, 28, 20), hp = head.attributes.position;
    for (i = 0; i < hp.count; i++) {
      var y = hp.getY(i) / HR, x = hp.getX(i), z = hp.getZ(i), k = headK(y), cheek = cheekK(y);
      hp.setXYZ(i, x * k * cheek, hp.getY(i) * (y < 0 ? 1.02 : 1.0), z * k * 0.97);
    }
    head.computeVertexNormals();
    var hn = head.attributes.normal;   // 顔に 影の帯を出さない(前を向いた面を 前にそろえる)
    for (i = 0; i < hn.count; i++) { var nz = hn.getZ(i); if (nz > -0.1) { var w2 = Math.min(1, (nz + 0.1) * 1.6), nx = hn.getX(i), ny = hn.getY(i); var tx = nx * (1 - w2 * 0.6), ty = ny * (1 - w2 * 0.6) + 0.08 * w2, tz = nz + w2 * 1.2, ln = Math.hypot(tx, ty, tz); hn.setXYZ(i, tx / ln, ty / ln, tz / ln); } }
    P.add(head, skin, [0, HY, 0], null, null, 7, 2);
    [1, -1].forEach(function (sd) { ball(0.022 * s, skin, [sd * HR * 0.97, HY - 0.018, -0.008], [0.5, 0.9, 0.75], 8, 6, 7, null, 2); });

    // ===== 髪 =====
    var C = V(0, HY + HR * 0.04, -HR * 0.02), HRr = HR * 1.07;
    function sph(th, ph, r) { r = r || HRr; return V(Math.sin(th) * Math.sin(ph) * r, Math.cos(th) * r, Math.sin(th) * Math.cos(ph) * r).add(C); }   // th: てっぺんから・ph: 正面0
    function outOf(p) { return new T.Vector3().subVectors(p, C); }
    function hs(a, b, c, w, th) { P.add(strand(T, a, b, c, w, th, outOf, Q < 1 ? 3 : 8), hairC, [0, 0, 0], null, null, 7, 1); }
    P.add(new T.SphereGeometry(HRr, 28, 12, 0, Math.PI * 2, 0, 1.05), hairC, [C.x, C.y, C.z], null, [1.0, 1.04, 1.02], 7, 1);
    var MH = L.hair === 'ツンツン' || L.hair === 'さっぱり' || (L.kao === 'きりっ' && L.hair === 'ショート');   // 男の人の 短い髪(横とうしろを 短く)
    P.add(new T.SphereGeometry(MH ? HRr * 0.97 : HRr, 22, 12, Math.PI * 0.72, Math.PI * 1.56, 0.95, MH ? 0.85 : 1.2), hairC, [C.x, C.y, C.z], null, MH ? [0.98, 1.02, 1.0] : [1.0, 1.04, 1.02], 7, 1);
    // 前髪 9本(まん中は短く・横ほど長く・毛先は少し内向き)
    for (j = -4; j <= 4; j++) {
      var ph = j * 0.2, len = 1.3 + Math.abs(j) * 0.07 + (j % 2 ? 0.07 : 0), wob = (j % 2 ? 0.05 : -0.03);
      if (L.hair === 'ツンツン') { len -= 0.22; wob += 0.06; } else if (L.hair === 'さっぱり') { len -= 0.18 + (j > 0 ? 0.06 : 0); ph += 0.22; }
      hs(sph(0.5, ph * 0.8), sph(0.95, ph * 0.95, HRr * 1.12), sph(len, ph * 0.92 - Math.sign(j) * 0.04 + wob, HRr * 1.04), HR * 0.21, HR * 0.07);
    }
    [1, -1].forEach(function (sd) {   // 横の髪
      if (MH) { hs(sph(0.75, sd * 1.25), sph(1.25, sd * 1.32, HRr * 1.05), sph(1.72, sd * 1.25, HRr * 0.97), HR * 0.22, HR * 0.07); hs(sph(0.8, sd * 1.6), sph(1.3, sd * 1.7, HRr * 1.06), sph(1.68, sd * 1.7, HRr * 0.97), HR * 0.24, HR * 0.07); return; }
      hs(sph(0.75, sd * 1.25), sph(1.4, sd * 1.32, HRr * 1.1), sph(2.2, sd * 1.18, HRr * 0.98), HR * 0.24, HR * 0.08);
      hs(sph(0.8, sd * 1.6), sph(1.5, sd * 1.7, HRr * 1.12), sph(2.05, sd * 1.65, HRr * 1.0), HR * 0.26, HR * 0.08);
    });
    for (j = 0; j < 7; j++) { var pb = Math.PI * (0.72 + j * 0.093); if (MH) hs(sph(0.9, pb), sph(1.45, pb, HRr * 1.06), sph(1.85 + (j % 2) * 0.08, pb, HRr * 0.96), HR * 0.3, HR * 0.08); else hs(sph(0.9, pb), sph(1.6, pb, HRr * 1.12), sph(2.15 + (j % 2) * 0.12, pb, HRr * 0.95), HR * 0.32, HR * 0.09); }   // うしろ
    var st = L.hair;
    if (st === 'ボブ') {
      for (j = 0; j < 11; j++) { var pb2 = Math.PI * (0.58 + j * 0.084), c2 = sph(2.35, pb2, HRr * 1.02); c2.y = HY - HR * 0.95; hs(sph(1.1, pb2, HRr * 1.05), sph(1.9, pb2, HRr * 1.24), c2, HR * 0.34, HR * 0.1); }
    } else if (st === 'ロング') {
      for (j = 0; j < 9; j++) { var pl = Math.PI * (0.66 + j * 0.085), cL = sph(2.3, pl, HRr * 1.05); cL.y = HY - HR * (2.6 + (j % 3) * 0.25); cL.z -= HR * 0.15; hs(sph(1.2, pl, HRr * 1.04), sph(2.1, pl, HRr * 1.18), cL, HR * 0.38, HR * 0.1); }
      [1, -1].forEach(function (sd) { var cF = sph(2.3, sd * 1.05, HRr); cF.y = HY - HR * 2.2; cF.z += HR * 0.25; hs(sph(1.2, sd * 1.15), sph(2.0, sd * 1.2, HRr * 1.12), cF, HR * 0.26, HR * 0.08); });
    } else if (st === 'ポニー') {
      var tie = sph(1.25, Math.PI, HRr); ball(HR * 0.1, L.top2 || '#c4464a', [tie.x, tie.y, tie.z - HR * 0.02], null, 8, 6, 7);
      for (j = 0; j < 5; j++) hs(V(tie.x, tie.y, tie.z - HR * 0.05), V(tie.x + (j - 2) * HR * 0.1, tie.y + HR * 0.15, tie.z - HR * 0.6), V(tie.x + (j - 2) * HR * 0.06, HY - HR * (1.9 + (j % 2) * 0.3), tie.z - HR * 0.45), HR * 0.3, HR * 0.12);
    } else if (st === 'ツイン') {
      [1, -1].forEach(function (sd) {
        var tt = sph(0.95, sd * 2.1, HRr); ball(HR * 0.1, L.top2 || '#f19ab8', [tt.x, tt.y, tt.z], null, 8, 6, 7);
        for (var q = 0; q < 4; q++) hs(tt.clone(), V(tt.x + sd * HR * 0.9, tt.y + HR * 0.1, tt.z), V(tt.x + sd * HR * (0.65 + q * 0.08), HY - HR * (1.5 + q * 0.25), tt.z - HR * (0.1 + q * 0.06)), HR * 0.42, HR * 0.16);
      });
    } else if (st === 'おだんご') {
      [1, -1].forEach(function (sd) { var bb = sph(0.55, sd * 2.3, HRr * 1.15); ball(HR * 0.36, hairC, [bb.x, bb.y, bb.z], null, 14, 10, 7, null, 1); });
    } else if (st === 'ツンツン') {   // 上に はねる 毛先
      if (!L.hat || L.hat === 'なし') for (j = 0; j < 14; j++) { var pt2 = 0.55 + j * (Math.PI * 2 - 1.1) / 13, t0 = [0.45, 0.75, 1.05][j % 3]; hs(sph(t0 + 0.12, pt2), sph(t0 - 0.02, pt2, HRr * 1.18), sph(t0 - 0.22, pt2 + 0.1, HRr * 1.36), HR * 0.3, HR * 0.11); }   // 帽子のときは 出さない
    } else if (st === 'さっぱり') {   // 横に 分けて 流す
      for (j = 0; j < 6; j++) { var ps = -0.9 + j * 0.34; hs(sph(0.3, -0.5), sph(0.7, ps, HRr * 1.16), sph(1.05, ps + 0.35, HRr * 1.1), HR * 0.3, HR * 0.1); }
    } else if (st === 'ショート') {
      for (j = 0; j < 6; j++) { var pz = Math.PI * 2 * j / 6 + 0.4; hs(sph(0.15, pz), sph(0.55, pz, HRr * 1.18), sph(0.95, pz + 0.2, HRr * 1.12), HR * 0.28, HR * 0.1); }
    }
    if (L.ahoge && (!L.hat || L.hat === 'なし')) hs(sph(0.12, 0.3), V(C.x + HR * 0.25, C.y + HRr * 1.55, C.z + HR * 0.15), V(C.x + HR * 0.42, C.y + HRr * 1.3, C.z + HR * 0.35), HR * 0.12, HR * 0.05);   // アホ毛
    // ===== 頭の物 =====
    if (L.hat === 'ニット') {
      P.add(new T.SphereGeometry(HR * 1.17, 28, 12, 0, Math.PI * 2, 0, 1.42), L.hatC, [0, HY + HR * 0.33, -HR * 0.05], [-0.16, 0, 0], [1, 1.1, 1.02], 7, 3);
      P.add(new T.TorusGeometry(HR * 1.13, HR * 0.14, 10, 32), L.hatC, [0, HY + HR * 0.6, -HR * 0.03], [Math.PI / 2 - 0.16, 0, 0], null, 7, 3);
      ball(HR * 0.3, L.hatC, [0, HY + HR * 1.75, -HR * 0.38], null, 14, 10, 7, null, 3);
    } else if (L.hat === 'ベレー') {
      ball(1, L.hatC, [HR * 0.18, HY + HR * 0.95, -HR * 0.08], [HR * 1.22, HR * 0.4, HR * 1.18], 24, 10, 7, [0.1, 0, -0.2], 3);
      tube(V(HR * 0.22, HY + HR * 1.28, -HR * 0.08), V(HR * 0.24, HY + HR * 1.42, -HR * 0.08), HR * 0.03, HR * 0.02, L.hatC, 7, 6);
    }

    if (L.hat === 'キャップ') {
      P.add(new T.SphereGeometry(HR * 1.13, 26, 10, 0, Math.PI * 2, 0, 1.3), L.hatC, [0, HY + HR * 0.4, -HR * 0.05], [-0.18, 0, 0], [1, 0.95, 1.04], 7, 3);
      P.add(new T.CylinderGeometry(HR * 0.66, HR * 0.66, HR * 0.06, 22, 1, false, -Math.PI / 2, Math.PI), L.hatC, [0, HY + HR * 0.68, HR * 0.72], [-0.28, 0, 0], [1.05, 1, 1.1], 7, 3);
      ball(HR * 0.09, L.top2 || L.hatC, [0, HY + HR * 1.36, -HR * 0.12], null, 8, 6, 7);
    } else if (L.hat === 'ねこみみ') {
      [1, -1].forEach(function (sd) {
        P.add(new T.ConeGeometry(HR * 0.32, HR * 0.55, 4, 1), hairC, [sd * HR * 0.62, HY + HR * 1.05, -HR * 0.08], [0.05, Math.PI / 4, -sd * 0.42], [1, 1, 0.5], 7, 1);
        P.add(new T.ConeGeometry(HR * 0.19, HR * 0.36, 4, 1), '#f7b8c8', [sd * HR * 0.63, HY + HR * 1.02, -HR * 0.03], [0.05, Math.PI / 4, -sd * 0.42], [1, 1, 0.3], 7, 2);
      });
    } else if (L.hat === 'リボン') {
      var rbC = L.hatC; ball(HR * 0.1, rbC, [HR * 0.55, HY + HR * 0.92, HR * 0.05], null, 8, 6, 7);
      [1, -1].forEach(function (sd) { P.add(new T.ConeGeometry(HR * 0.22, HR * 0.38, 4, 1), rbC, [HR * 0.55 + sd * HR * 0.2, HY + HR * 0.94, HR * 0.05], [0, 0, sd * Math.PI / 2 - 0.15 * sd], [1, 1, 0.45], 7, 3); });
    } else if (L.hat === 'サンタ') {
      P.add(new T.ConeGeometry(HR * 1.08, HR * 1.5, 20, 4, true), '#d23a3a', [HR * 0.1, HY + HR * 1.25, -HR * 0.1], [-0.25, 0, -0.35], null, 7, 3);
      P.add(new T.TorusGeometry(HR * 1.06, HR * 0.17, 10, 30), '#fff7f0', [0, HY + HR * 0.6, -HR * 0.03], [Math.PI / 2 - 0.16, 0, 0], null, 7, 3);
      ball(HR * 0.22, '#fff7f0', [HR * 0.72, HY + HR * 1.78, -HR * 0.52], null, 12, 8, 7, null, 3);
    }
    // ===== 小物: イヤーマフ・ヘッドホン =====
    if (L.item === 'イヤーマフ' || L.item === 'ヘッドホン') {
      var ic = L.itemC, mf = L.item === 'イヤーマフ';
      [1, -1].forEach(function (sd) { ball(HR * (mf ? 0.32 : 0.28), ic, [sd * HR * 1.02, HY - HR * 0.05, -HR * 0.02], [0.6, 1, 1], 12, 8, 7, null, mf ? 3 : 0); });
      P.add(new T.TorusGeometry(HR * 1.08, HR * 0.05, 6, 24, Math.PI), mf ? (L.top2 || ic) : '#3a3a44', [0, HY + HR * 0.02, -HR * 0.06], [0, 0, 0], [1, 1.12, 1], 7);
    }
    var body = new T.BufferGeometry();
    body.setAttribute('position', new T.BufferAttribute(new Float32Array(P.p), 3));
    body.setAttribute('normal', new T.BufferAttribute(new Float32Array(P.n), 3));
    body.setAttribute('color', new T.BufferAttribute(new Float32Array(P.c), 3));
    body.setAttribute('aP', new T.BufferAttribute(new Float32Array(P.k), 1));
    body.setAttribute('aM', new T.BufferAttribute(new Float32Array(P.m), 1));
    var hatTop = L.hat === 'ニット' ? 2.05 : L.hat === 'サンタ' ? 2.1 : L.hat === 'ねこみみ' ? 1.65 : L.hat === 'ベレー' ? 1.45 : 1.25;
    return { geo: body, D: D, tris: P.tris(), top: HY + HR * hatTop, faceAt: { y: HY, r: HR },
      joints: { S: [SH - 0.016, NK - 0.065 * s], E: D.ARM * 0.47, HIP: HIP, NECK: NK - 0.02 } };
  }

  // ---------- ポーズ(しるしの部分を回す) ----------
  // lean: 体重をのせる足(1/-1)・tilt: 首のかしげ・arm: [左, 右] = [肩の前後, 肩の開き, ひじの曲げ]
  var POSES = {
    'たつ': { lean: 1, tilt: 0.1, arm: [[0.12, 0.05, 0.35], [0.1, 0.08, 0.5]] },
    'てをふる': { lean: -1, tilt: -0.12, arm: [[0.1, 0.05, 0.3], [0.2, 2.35, 1.35]] },
    'ばんざい': { lean: 0, tilt: 0.05, arm: [[0.15, 2.7, 0.35], [0.15, 2.7, 0.35]] },
    'ガッツ': { lean: 1, tilt: 0.14, arm: [[0.1, 0.06, 0.4], [0.55, 0.32, 2.05]] }
  };
  function pose(T, B, name) {
    var pz = POSES[name] || POSES['たつ'], g = B.geo.clone(), P = g.attributes.position, N = g.attributes.normal, K = g.attributes.aP, J = B.joints;
    var v = new T.Vector3(), n = new T.Vector3(), i, k;
    function rotAbout(i, piv, q) { v.fromBufferAttribute(P, i).sub(piv).applyQuaternion(q).add(piv); P.setXYZ(i, v.x, v.y, v.z); n.fromBufferAttribute(N, i).applyQuaternion(q); N.setXYZ(i, n.x, n.y, n.z); }
    var Q = function (x, y, z) { return new T.Quaternion().setFromEuler(new T.Euler(x, y, z, 'YXZ')); };
    [0, 1].forEach(function (ai) {
      var sd = ai === 0 ? 1 : -1, a = pz.arm[ai], S = new T.Vector3(sd * J.S[0], J.S[1], 0);
      var qU = Q(-a[0], 0, sd * a[1]), E = new T.Vector3(sd * 0.02, -J.E, -0.012).applyQuaternion(qU).add(S);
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

  // ---------- 顔の絵 ----------
  function face(L, kind) {
    var S = 512, cv = document.createElement('canvas'); cv.width = cv.height = S;
    var g = cv.getContext('2d'), eye = EYE_C[L.eye] || EYE_C[0], line = '#3a2228';
    kind = kind || L.face || 'えがお';
    g.scale(2, 2);   // 256 の座標で描く
    function ell(x, y, rx, ry, col, a, rot) { g.save(); g.globalAlpha = a == null ? 1 : a; g.fillStyle = col; g.beginPath(); g.ellipse(x, y, rx, ry, rot || 0, 0, Math.PI * 2); g.fill(); g.restore(); }
    [1, -1].forEach(function (sd) {   // ほお
      var cx = 128 + sd * 60, cy = 160, gr = g.createRadialGradient(cx, cy, 2, cx, cy, 24);
      var bk = L.kao === 'きりっ' ? 0.18 : 0.5; gr.addColorStop(0, 'rgba(255,120,140,' + bk + ')'); gr.addColorStop(1, 'rgba(255,120,140,0)'); g.fillStyle = gr; g.fillRect(cx - 28, cy - 28, 56, 56);
      if (L.kao === 'きりっ') return;
      g.strokeStyle = 'rgba(230,90,110,0.55)'; g.lineWidth = 1.6; g.lineCap = 'round';
      for (var q = -1; q <= 1; q++) { g.beginPath(); g.moveTo(cx + q * 7 - 3, cy + 4); g.lineTo(cx + q * 7 + 3, cy - 4); g.stroke(); }
    });
    var happy = kind === 'にこっ', surprise = kind === 'びっくり', KR = L.kao === 'きりっ';
    [1, -1].forEach(function (sd) {
      var cx = 128 + sd * 42, cy = 124, rx = KR ? 19 : 21, ry = KR ? (surprise ? 23 : 19) : (surprise ? 29 : 27);
      g.strokeStyle = '#5a3a30'; g.lineWidth = KR ? 5.2 : 3.2; g.lineCap = 'round';   // まゆ(きりっは 太く まっすぐ 少し上がる)
      if (KR) { g.beginPath(); g.moveTo(cx - sd * 16, cy - (surprise ? 38 : 30)); g.quadraticCurveTo(cx + sd * 2, cy - (surprise ? 44 : 35), cx + sd * 18, cy - (surprise ? 40 : 34)); g.stroke(); }
      else { g.beginPath(); g.moveTo(cx - sd * 14, cy - (surprise ? 46 : 40)); g.quadraticCurveTo(cx + sd * 2, cy - (surprise ? 52 : 45), cx + sd * 17, cy - (surprise ? 46 : 41)); g.stroke(); }
      if (happy) {
        g.strokeStyle = line; g.lineWidth = 5; g.beginPath(); g.arc(cx, cy + 10, 17, Math.PI * 1.12, Math.PI * 1.88); g.stroke();
        g.lineWidth = 3; g.beginPath(); g.moveTo(cx + sd * 16, cy + 2); g.lineTo(cx + sd * 22, cy - 2); g.stroke(); return;
      }
      ell(cx, cy, rx, ry, '#ffffff');
      g.save(); g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); g.clip();
      ell(cx, cy - ry * 0.85, rx * 1.2, ry * 0.45, 'rgba(120,110,160,0.35)');
      var ix = cx + sd * 1, iy = cy + 3, irx = rx * 0.86, iry = ry * 0.9;
      var gr2 = g.createLinearGradient(0, iy - iry, 0, iy + iry); gr2.addColorStop(0, '#24161c'); gr2.addColorStop(0.35, shade(eye, -0.35)); gr2.addColorStop(0.75, eye); gr2.addColorStop(1, shade(eye, 0.55));
      ell(ix, iy, irx, iry, gr2);
      g.strokeStyle = shade(eye, -0.5); g.lineWidth = 1.5; g.beginPath(); g.ellipse(ix, iy, irx, iry, 0, 0, Math.PI * 2); g.stroke();
      ell(ix, iy + 2, irx * 0.42, iry * 0.46, '#1a1014');
      ell(ix, iy + iry * 0.55, irx * 0.6, iry * 0.22, shade(eye, 0.7), 0.6);
      ell(ix - sd * irx * 0.35, iy - iry * 0.42, irx * 0.34, iry * 0.26, '#ffffff', 0.98, -0.4 * sd);
      ell(ix + sd * irx * 0.3, iy + iry * 0.4, irx * 0.14, iry * 0.12, '#ffffff', 0.9);
      ell(ix + sd * irx * 0.45, iy - iry * 0.1, 1.6, 1.6, '#ffffff', 0.8);
      g.restore();
      g.strokeStyle = line; g.lineCap = 'round'; g.lineJoin = 'round';
      g.lineWidth = 5.5; g.beginPath(); g.ellipse(cx, cy + 1, rx + 1, ry + 1, 0, Math.PI * 1.05, Math.PI * 1.95); g.stroke();
      if (!KR) { g.lineWidth = 3.5; g.beginPath(); g.moveTo(cx + sd * (rx - 1), cy - ry * 0.45); g.quadraticCurveTo(cx + sd * (rx + 6), cy - ry * 0.6, cx + sd * (rx + 9), cy - ry * 0.85); g.stroke();
      g.lineWidth = 2.5; g.beginPath(); g.moveTo(cx + sd * (rx + 1), cy - ry * 0.2); g.lineTo(cx + sd * (rx + 7), cy - ry * 0.3); g.stroke(); }
      g.lineWidth = 2; g.globalAlpha = 0.8; g.beginPath(); g.ellipse(cx, cy, rx, ry, 0, Math.PI * (sd > 0 ? 0.08 : 0.55), Math.PI * (sd > 0 ? 0.45 : 0.92)); g.stroke();
      if (!KR) { g.lineWidth = 1.5; g.beginPath(); g.moveTo(cx + sd * rx * 0.78, cy + ry * 0.7); g.lineTo(cx + sd * rx * 0.95, cy + ry * 0.92); g.stroke(); } g.globalAlpha = 1;
    });
    if (L.item === 'メガネ') { g.strokeStyle = L.itemC || '#3a2a2a'; g.lineWidth = 3.2; [1, -1].forEach(function (sd) { g.beginPath(); g.roundRect ? g.roundRect(128 + sd * 42 - 27, 100, 54, 48, 14) : g.rect(128 + sd * 42 - 27, 100, 54, 48); g.stroke(); }); g.beginPath(); g.moveTo(113, 116); g.quadraticCurveTo(128, 110, 143, 116); g.stroke(); g.fillStyle = 'rgba(200,230,255,0.12)'; g.fillRect(74, 100, 108, 48); }
    g.strokeStyle = 'rgba(190,110,100,0.8)'; g.lineWidth = 2; g.beginPath(); g.moveTo(129, 150); g.lineTo(127, 155); g.stroke();
    g.lineWidth = 2.6; g.strokeStyle = '#7a2e34'; g.lineJoin = 'round';
    if (KR) g.strokeStyle = '#6a3a34';
    if ((kind === 'えがお' || happy) && KR) { g.fillStyle = '#7a3a3a'; g.beginPath(); g.moveTo(117, 166); g.quadraticCurveTo(128, 180, 139, 166); g.quadraticCurveTo(128, 169, 117, 166); g.fill(); g.stroke(); }
    else if (kind === 'えがお' || happy) {
      g.fillStyle = '#9a3440'; g.beginPath(); g.moveTo(114, 166); g.quadraticCurveTo(128, 186, 142, 166); g.quadraticCurveTo(128, 170, 114, 166); g.fill(); g.stroke();
      g.save(); g.clip(); ell(128, 181, 9, 6, '#ff8a96'); g.restore();
    } else if (surprise) { ell(128, 172, 6, 8, '#9a3440'); g.stroke(); }
    else { g.beginPath(); g.moveTo(119, 168); g.quadraticCurveTo(128, 174, 137, 168); g.stroke(); }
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

  window.OBRA_avatar2 = { LOOKS: LOOKS, SKINS: SKINS, HAIR_C: HAIR_C, EYE_C: EYE_C, PAL: PAL, SWATCH: SWATCH, OPT: OPT, POSES: POSES,
    build: build, pose: pose, face: face, doll: doll, encode: encode, decode: decode, fromOld: fromOld, lookKey: lookKey, omakase: omakase, copy: copy, islandGeo: islandGeo };
})();
