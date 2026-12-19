/* nakama_mihari: 「ほかの人が見える島」の 言葉の見張り(2026-12-19 第1版)
   島(egakikata/nakama.js)と 集まり場のサーバー(server/nakama/worker.js)の 両方が、この1つのファイルを使う。
   (島の側だけだと すり抜けられるので、サーバーでも 同じ見張りをする。直すときは ここだけ直せば 両方に効く)
   ・名前: 悪い言葉・電話番号のような数字の並び・メール・ネットのアドレス・連絡先をきく言葉 が 1つでもあれば 通さない
   ・チャット: 同じものを「＊＊＊」に置きかえる
   ・見つけ方: 全角/半角・カタカナ/ひらがな・大文字/小文字 を そろえ、間の空白や記号を 飛ばして 探す(「シ ネ」「ｼﾈ」も見つかる)
   ・まちがって消さないように「よい言葉」(シネマ・くずもち・崩れ など)は よける
   言葉の表(WARUI・YOI)に 足すときは、ひらがな(漢字はそのまま)で書く。
   ES5・外の部品なし。ブラウザでは window.OBRA_MIHARI、サーバーでは globalThis.OBRA_MIHARI */
(function (G) {
  'use strict';
  var MASK = '＊＊＊';
  var NAME_MAX = 10, CHAT_MAX = 40;

  // 悪い言葉(代表的なもの)。ひらがな・小文字で書く(カタカナ・全角・半角は 自動で そろえる)
  var WARUI = [
    // 人を傷つける言葉
    'しね', '死ね', 'しんでくれ', '死んでくれ', 'ころす', '殺す', '殺せ', 'ころせ', 'ころしてやる', 'きえろ', '消えろ',
    'うざい', 'うぜえ', 'うぜー', 'きもい', 'きしょい', 'きっしょ', '気持ち悪い', 'ぶす', 'でぶ', 'くず', 'くそ', '糞',
    'ばかやろう', 'ばかやろ', 'ばーか', 'かす野郎', 'ごみくず', 'くたばれ',
    // 差別の言葉
    'きちがい', '気違い', 'きちげぇ', 'がいじ', 'かたわ', 'めくら', 'つんぼ', 'しなじん', '支那人', 'ちょうせんじん',
    // 性の言葉
    'ちんこ', 'ちんぽ', 'まんこ', 'おっぱい', 'せっくす', 'えっち', 'えろい', 'えろどうが', 'えろ動画', 'えろがぞう', 'えろ画像',
    'ぱんつみせ', 'れいぷ', 'ぽるの', 'おなにー', 'やらせろ',
    // 英語
    'fuck', 'shit', 'bitch', 'cunt', 'nigger', 'nigga', 'asshole', 'pussy', 'porn', 'sex', 'rape', 'kys', 'killyourself', 'whore', 'slut', 'faggot',
    // 連絡先をきく・教える言葉(個人情報を出さないため)
    'でんわばんごう', '電話番号', 'でんばん', '住所', 'じゅうしょおしえ', 'めあど', 'めーるあどれす', 'らいんこうかん', 'らいん交換', 'line交換', 'lineid', 'らいんid',
    'いんすたおしえ', 'あかうんとおしえ', 'あっとまーく', 'どっとこむ', 'どっとじぇーぴー', 'どっとねっと', 'えいちてぃーてぃーぴー'
  ];
  // よい言葉(悪い言葉が 中に入っていても 消さない)
  var YOI = [
    'しねま', 'しねん', 'しねら', 'しねぷれ', 'ころすけ', 'ぶすっ', 'でぶー', 'くずもち', 'くずきり', 'くずゆ', 'くずれ', 'くずす', 'くずし', 'くずさ', 'くずせ', 'くずの', 'くずは',
    'くそうず', 'がいじん', 'がいじゅ', 'えっちら', 'ちんこう', 'まんこう', 'すまんこ', 'sexy', 'sussex', 'essex', 'grape', 'drape', 'scrape', 'trapeze'
  ];

  // ---------- 文字を そろえる ----------
  function cps(s) { return Array.from ? Array.from(String(s || '')) : String(s || '').split(''); }   // 絵文字も 1文字として数える
  function kataToHira(ch) {
    var c = ch.charCodeAt(0);
    if (c >= 0x30A1 && c <= 0x30F6) return String.fromCharCode(c - 0x60);
    return ch;
  }
  function nfkc(ch) { try { return ch.normalize('NFKC'); } catch (e) { return ch; } }
  // 1文字ずつ そろえる。out: そろえた文字の並び・at: その文字が 元の何文字目か
  function soroe(A, keepSep) {
    var out = [], at = [];
    for (var i = 0; i < A.length; i++) {
      var n = nfkc(A[i]).toLowerCase(), B = cps(n);
      for (var k = 0; k < B.length; k++) {
        var c = kataToHira(B[k]);
        if (!keepSep && !/[0-9a-zぁ-ゖー一-鿿々〆]/.test(c)) continue;   // 言葉さがし: 文字(ひらがな・漢字・英数字・ー)だけ残す
        out.push(c); at.push(i);
      }
    }
    return { s: out.join(''), at: at, n: out };
  }
  // 漢数字も 数字に(電話番号さがし用)
  var KANSUJI = { '〇': '0', '零': '0', '一': '1', '二': '2', '三': '3', '四': '4', '五': '5', '六': '6', '七': '7', '八': '8', '九': '9' };

  // ---------- さがす ----------
  // 見つけた所(元の文字の 何文字目から 何文字目まで)を 返す
  function sagasu(text) {
    var A = cps(text), hits = [];
    function mark(i0, i1) { if (i1 >= i0) hits.push([i0, i1]); }
    // 1. 悪い言葉(空白・記号を飛ばして)
    var W = soroe(A, false), s = W.s;
    var ok = new Array(s.length);
    YOI.forEach(function (y) { var p = s.indexOf(y); while (p >= 0) { for (var q = p; q < p + y.length; q++) ok[q] = 1; p = s.indexOf(y, p + 1); } });
    WARUI.forEach(function (w) {
      var p = s.indexOf(w);
      while (p >= 0) {
        var allOk = true; for (var q = p; q < p + w.length; q++) if (!ok[q]) { allOk = false; break; }
        if (!allOk) mark(W.at[p], W.at[p + w.length - 1]);
        p = s.indexOf(w, p + 1);
      }
    });
    // 2. 数字の並び(電話番号のような): 数字の間に 空白・-・ー・.・( ) が入っていても 1つの並びとみる
    var R = soroe(A, true), rs = R.n;
    var i = 0;
    while (i < rs.length) {
      var d = KANSUJI[rs[i]] || rs[i];
      if (/[0-9]/.test(d) || (rs[i] === '+' && i + 1 < rs.length && /[0-9]/.test(KANSUJI[rs[i + 1]] || rs[i + 1]))) {
        var j = i, cnt = 0, first = null, gap = 0, last = i;
        while (j < rs.length) {
          var dj = KANSUJI[rs[j]] || rs[j];
          if (/[0-9]/.test(dj)) { cnt++; if (first === null) first = dj; last = j; gap = 0; }
          else if (/[\s\-‐-―−ーｰ.()+]/.test(rs[j]) && gap < 2) gap++;
          else break;
          j++;
        }
        if (cnt >= 9 || (first === '0' && cnt >= 7) || (rs[i] === '+' && cnt >= 8)) mark(R.at[i], R.at[last]);
        i = Math.max(j, i + 1);
      } else i++;
    }
    // 3. メール・アドレス・ID(そろえた文字で。空白は残す)
    var rstr = R.s, RX = [
      /[a-z0-9._%+\-]+\s*@\s*[a-z0-9\-]+(\s*[.。]\s*[a-z0-9\-]+)*/g,              // メール
      /@\s*[a-z0-9_.]{2,}/g,                                                     // @つきの名前(アカウント)
      /(h\s*t\s*t\s*p\s*s?\s*:?\s*\/\s*\/|www\s*[.。])\S*/g,                     // ネットのアドレス
      /[a-z0-9\-]+(\s*[.。]\s*[a-z0-9\-]+)*\s*[.。]\s*(com|net|org|jp|co|io|me|ly|be|gl|info|xyz|app|dev|tv|to|link|site|page|biz|us|uk|cn|kr|ru|tk|cc|ws|gg|online|shop|store|club|top|vip|live|fun)(?![a-z])(\s*\/\S*)?/g,
      /(^|[^a-z])id\s*[:=]\s*[a-z0-9_.\-]{3,}/g                                // id: のあとの アカウント名
    ];
    RX.forEach(function (rx) {
      rx.lastIndex = 0; var m;
      while ((m = rx.exec(rstr))) {
        if (!m[0].length) { rx.lastIndex++; continue; }
        // rstr の文字の位置 → 元の文字の位置(R.n は 1文字ずつ なので、文字の数で数える)
        var pre = cps(rstr.slice(0, m.index)).length, len = cps(m[0]).length;
        mark(R.at[pre], R.at[pre + len - 1]);
      }
    });
    return { A: A, hits: hits };
  }

  // ---------- 外から使うもの ----------
  function clean(s) { return cps(String(s || '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ')).join('').replace(/\s+/g, ' ').trim(); }
  // チャット: 見つけた所を ＊＊＊ に(1回 40文字まで)。返り値 { text, masked }
  function chat(s) {
    var t = cps(clean(s)).slice(0, CHAT_MAX).join('');
    if (!t) return { text: '', masked: false };
    var r = sagasu(t), A = r.A, cut = new Array(A.length);
    r.hits.forEach(function (h) { for (var i = h[0]; i <= h[1]; i++) cut[i] = 1; });
    var out = '', inCut = false, any = false;
    for (var i = 0; i < A.length; i++) {
      if (cut[i]) { if (!inCut) { out += MASK; inCut = true; any = true; } }
      else { out += A[i]; inCut = false; }
    }
    return { text: out, masked: any };
  }
  // 名前: 通すか(1〜10文字・悪い言葉などがない)。返り値 { ok, name, why }
  var YOYAKU = ['たいしょう', '大将', 'うんえい', '運営', 'かんりにん', '管理人', 'こうしき', '公式', 'admin', 'system', 'しすてむ'];   // 大将に なりすませないように(大将の合言葉で入るときだけ使える)。この言葉が 中に入っていたら だめ
  var YOYAKU_ONAJI = ['のぶ', 'nobu', 'のぶさん', 'nobusan', 'のぶたいしょう'];   // これと まったく同じ名前は だめ(「のぶこ」などは よい)
  function name(s, taishou) {
    var t = clean(s), n = cps(t).length;
    if (!n) return { ok: false, name: '', why: '名前を書いてください' };
    if (n > NAME_MAX) return { ok: false, name: t, why: '名前は ' + NAME_MAX + ' 文字までです' };
    if (sagasu(t).hits.length) return { ok: false, name: t, why: 'その名前は使えません(言葉・数字の並び・アドレスなど)' };
    if (!taishou) { var w = soroe(cps(t), false).s; for (var i = 0; i < YOYAKU.length; i++) if (w.indexOf(YOYAKU[i]) >= 0 || YOYAKU_ONAJI.indexOf(w) >= 0) return { ok: false, name: t, why: 'その名前は使えません(島の係の名前と まちがえやすいため)' }; }
    return { ok: true, name: t, why: '' };
  }

  G.OBRA_MIHARI = { chat: chat, name: name, NAME_MAX: NAME_MAX, CHAT_MAX: CHAT_MAX, MASK: MASK, _sagasu: sagasu };
})(typeof window !== 'undefined' ? window : globalThis);
