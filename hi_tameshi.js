/* 日付の確かめ(2026-12-26)
   アドレスに ?hi=2026-12-31T23:59:30 か ?hi=12-31 をつけると、島の時計を その日時(日本時間)から 動かす。季節の飾り・会社の飾り・花火の時間割などを 前もって 見るため。
   何も つけなければ 何もしない(ふつうの時計のまま)。index.html の いちばん先に 読む。 */
(function () {
  'use strict';
  var m = /[?&]hi=([^&]+)/.exec(location.search); if (!m) return;
  var D = Date, s = decodeURIComponent(m[1]), q = /^(?:(\d{4})-)?(\d{1,2})-(\d{1,2})(?:[T ](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/.exec(s); if (!q) return;
  var now = D.now(), j = new D(now + 9 * 3600e3), mo = +q[2], y = q[1] ? +q[1] : (mo < 6 && j.getUTCMonth() > 8 ? j.getUTCFullYear() + 1 : j.getUTCFullYear());
  var h = q[4] === undefined ? j.getUTCHours() : +q[4], mi = q[5] === undefined ? j.getUTCMinutes() : +q[5], se = +(q[6] || 0);
  var sh = D.UTC(y, mo - 1, +q[3], h, mi, se) - 9 * 3600e3 - now;
  function ND(a, b, c, d, e, f, g) {
    if (!(this instanceof ND)) return new D(D.now() + sh).toString();
    var n = arguments.length;
    return n === 0 ? new D(D.now() + sh) : (n === 1 ? new D(a) : new D(a, b, c === undefined ? 1 : c, d || 0, e || 0, f || 0, g || 0));
  }
  ND.now = function () { return D.now() + sh; }; ND.parse = D.parse; ND.UTC = D.UTC; ND.prototype = D.prototype;
  window.Date = ND; window.OBRA_HI = s;
})();
