/* 和のイルミネーションの「絵」(2026-12-23)。wa_akari.js が使う。
   1枚の大きな絵に、提灯・和傘・竹あかり・手まり・金魚・折り鶴・藤・桜などの柄を まとめて描く(描く回数を減らして軽くするため)。
   A = 昼の色、E = 夜に光る色。ほかに 石だたみに映す模様(MO)と 道の名前の行灯(KA)。
   古い iPhone でも動くよう、新しい書き方(=> や let など)は使わない。 */
(function () {
  'use strict';
  var TAU = Math.PI * 2, WE = window.OBRA_waE = {};
  function rnd(a) { return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
  function mk(w, h, sc) { var c = document.createElement('canvas'); c.width = w * sc; c.height = h * sc; var g = c.getContext('2d'); g.scale(sc, sc); return [c, g]; }

  // 1ますずつ 別の紙に描いてから 貼る(iPhone では 切り抜きだけだと となりの柄が はみ出した 2026-12-23)
  function betsu(g, x, y, S, sc, kuro, f) { var t = mk(S, S, sc); if (kuro) { t[1].fillStyle = '#000'; t[1].fillRect(0, 0, S, S); } f(t[1]); g.drawImage(t[0], x, y, S, S); t[0].width = t[0].height = 0; }

  // ---------- 柄の部品 ----------
  function sakura(g, x, y, r, c, cc, rot) {      // 桜の花(5枚の花びら・先が割れている)
    g.save(); g.translate(x, y); g.rotate(rot || 0); g.fillStyle = c;
    for (var i = 0; i < 5; i++) { g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(-r * 0.62, -r * 0.35, -r * 0.42, -r * 0.98, -r * 0.13, -r); g.lineTo(0, -r * 0.84); g.lineTo(r * 0.13, -r); g.bezierCurveTo(r * 0.42, -r * 0.98, r * 0.62, -r * 0.35, 0, 0); g.fill(); g.rotate(TAU / 5); }
    if (cc) { g.fillStyle = cc; g.beginPath(); g.arc(0, 0, r * 0.13, 0, TAU); g.fill(); g.strokeStyle = cc; g.lineWidth = Math.max(0.6, r * 0.03); for (i = 0; i < 10; i++) { g.beginPath(); g.moveTo(0, 0); g.lineTo(0, -r * 0.4); g.stroke(); g.rotate(TAU / 10); } }
    g.restore();
  }
  function momiji(g, x, y, r, c, rot) {          // もみじの葉
    g.save(); g.translate(x, y); g.rotate(rot || 0); g.fillStyle = c; g.beginPath();
    var L = [0.5, 0.82, 0.98, 1.05, 0.98, 0.82, 0.5], A = [-2.25, -1.45, -0.72, 0, 0.72, 1.45, 2.25];
    g.moveTo(0, r * 0.22);
    for (var i = 0; i < 7; i++) { var a = A[i] - Math.PI / 2, n = (i < 6 ? (A[i] + A[i + 1]) / 2 : 3.0) - Math.PI / 2; if (i === 0) g.lineTo(Math.cos(-2.8 - Math.PI / 2) * r * 0.25, Math.sin(-2.8 - Math.PI / 2) * r * 0.25);
      g.quadraticCurveTo(Math.cos(a - 0.2) * r * 0.6 * L[i], Math.sin(a - 0.2) * r * 0.6 * L[i], Math.cos(a) * r * L[i], Math.sin(a) * r * L[i]); g.quadraticCurveTo(Math.cos(a + 0.2) * r * 0.6 * L[i], Math.sin(a + 0.2) * r * 0.6 * L[i], Math.cos(n) * r * 0.3, Math.sin(n) * r * 0.3); }
    g.closePath(); g.fill(); g.strokeStyle = c; g.lineWidth = r * 0.06; g.beginPath(); g.moveTo(0, 0); g.lineTo(0, r * 0.65); g.stroke(); g.restore();
  }
  function seigaiha(g, x0, y0, w, h, r, c, lw) { // 青海波
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.strokeStyle = c; g.lineWidth = lw || 2;
    for (var j = -1, y = y0; y < y0 + h + r * 2; j++, y += r / 2) for (var x = x0 - r + (j % 2 ? r : 0); x < x0 + w + r; x += r * 2) [1, 0.7, 0.4].forEach(function (k) { g.beginPath(); g.arc(x, y + r, r * k, Math.PI, 0); g.stroke(); });
    g.restore();
  }
  function asanoha(g, x0, y0, w, h, s, c, lw) {  // 麻の葉
    g.save(); g.beginPath(); g.rect(x0, y0, w, h); g.clip(); g.strokeStyle = c; g.lineWidth = lw || 2;
    var H = s * Math.sqrt(3) / 2;
    for (var j = -1; j * H < h + H * 2; j++) for (var i = -1; i * s < w + s * 2; i++) {
      var x = x0 + i * s + (j % 2 ? s / 2 : 0), y = y0 + j * H, P = [[x, y], [x + s, y], [x + s / 2, y + H]], Q = [[x, y], [x + s / 2, y + H], [x - s / 2, y + H]];
      [P, Q].forEach(function (T) { var cx = (T[0][0] + T[1][0] + T[2][0]) / 3, cy = (T[0][1] + T[1][1] + T[2][1]) / 3; g.beginPath(); g.moveTo(T[0][0], T[0][1]); g.lineTo(T[1][0], T[1][1]); g.lineTo(T[2][0], T[2][1]); g.closePath(); T.forEach(function (t) { g.moveTo(cx, cy); g.lineTo(t[0], t[1]); }); g.stroke(); });
    }
    g.restore();
  }
  function tsuru(g, x, y, s, c, fl) {            // 飛ぶ鶴
    g.save(); g.translate(x, y); g.scale(fl ? -s : s, s); g.fillStyle = c; g.strokeStyle = c;
    g.beginPath(); g.moveTo(-0.1, 0); g.bezierCurveTo(-0.15, -0.5, -0.5, -0.8, -0.95, -0.9); g.bezierCurveTo(-0.75, -0.65, -0.72, -0.45, -0.45, -0.1); g.bezierCurveTo(-0.3, 0.08, 0, 0.12, 0.2, 0.06); g.closePath(); g.fill();
    g.beginPath(); g.moveTo(0, 0); g.bezierCurveTo(0.12, -0.45, 0.42, -0.75, 0.62, -1.0); g.bezierCurveTo(0.6, -0.65, 0.5, -0.3, 0.24, 0.04); g.closePath(); g.fill();
    g.lineWidth = 0.05; g.lineCap = 'round'; g.beginPath(); g.moveTo(0.15, 0.02); g.quadraticCurveTo(0.6, 0.05, 0.98, -0.18); g.stroke(); g.beginPath(); g.moveTo(-0.4, 0.02); g.lineTo(-1.1, 0.24); g.moveTo(-0.38, 0.05); g.lineTo(-1.05, 0.32); g.lineWidth = 0.025; g.stroke();
    g.restore();
  }
  WE.sakura = sakura;

  // ================= 大きな絵(2048×1024) =================
  // 左半分: 和傘 4枚(512)。右半分: 16 ます(256)
  var CELL = WE.CELL = { sakuraC: 0, aka: 1, ai: 2, tsuki: 3, takeA: 4, takeB: 5, temA: 6, temB: 7, temC: 8, kingyo: 9, tsuru: 10, fuji: 11, hana: 12, tourou: 13, hasu: 14, iro: 15 };
  WE.IRO = { ki: 0, kuro: 1, wara: 2, ha: 3, shu: 4, kin: 5, murasaki: 6, shiro: 7, hiA: 8, hiB: 9, ishi: 10, take: 11 };
  function box(i) { return i >= 100 ? [((i - 100) % 2) * 512, Math.floor((i - 100) / 2) * 512, 512, 512] : [1024 + (i % 4) * 256, Math.floor(i / 4) * 256, 256, 256]; }
  WE.uv = function (i, sub) {     // その柄の [左, 下, 幅, 高さ](0〜1)。i = 100〜103 は 和傘、sub = 色見本の番号
    var b = box(i), e = 1.5; if (sub !== undefined) { b = [b[0] + (sub % 4) * 64 + 20, b[1] + Math.floor(sub / 4) * 64 + 20, 24, 24]; e = 0; }
    return [(b[0] + e) / 2048, 1 - (b[1] + b[3] - e) / 1024, (b[2] - e * 2) / 2048, (b[3] - e * 2) / 1024];
  };
  WE.atlas = function (karui) {
    var sc = karui ? 0.5 : 1, a = mk(2048, 1024, sc), e = mk(2048, 1024, sc), A = a[1], E = e[1], r = rnd(77), i, k;
    E.fillStyle = '#000'; E.fillRect(0, 0, 2048, 1024);
    function cell(n, f) { var b = box(n); [A, E].forEach(function (g, j) { betsu(g, b[0], b[1], b[2], sc, j === 1, function (t) { f(t, b[2], j === 1); }); }); }
    // 光る絵 = 昼の絵 × 明るさのむら
    function hikari(g, S, stops, cy) { g.globalCompositeOperation = 'multiply'; var q = g.createRadialGradient(S / 2, S * (cy || 0.5), 0, S / 2, S * (cy || 0.5), S * 0.72); stops.forEach(function (s) { q.addColorStop(s[0], s[1]); }); g.fillStyle = q; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over'; }
    // ---- 提灯 ----
    function chou(n, base, f, glow) {
      cell(n, function (g, S, em) {
        g.fillStyle = base; g.fillRect(0, 0, S, S); f(g, S);
        g.strokeStyle = 'rgba(60,30,10,0.20)'; g.lineWidth = 1.6; for (var y = 22; y < S - 20; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
        g.strokeStyle = 'rgba(255,255,255,0.16)'; g.lineWidth = 1.4; for (y = 24; y < S - 20; y += 11) { g.beginPath(); g.moveTo(0, y); g.lineTo(S, y); g.stroke(); }
        if (em) { g.globalCompositeOperation = 'multiply'; var q = g.createLinearGradient(0, 0, 0, S); q.addColorStop(0.06, '#8a4a1c'); q.addColorStop(0.35, glow[0]); q.addColorStop(0.62, glow[1]); q.addColorStop(0.94, '#a8601f'); g.fillStyle = q; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over'; }
        g.fillStyle = em ? '#000' : '#17110d'; g.fillRect(0, 0, S, 18); g.fillRect(0, S - 18, S, 18); if (!em) { g.fillStyle = '#a8843a'; g.fillRect(0, 14, S, 3); g.fillRect(0, S - 17, S, 3); }
      });
    }
    chou(CELL.sakuraC, '#f7ecd6', function (g, S) { [0.25, 0.75].forEach(function (u) { sakura(g, u * S, S * 0.5, 44, '#d9486a', '#f7ecd6'); }); [0, 0.5, 1].forEach(function (u) { sakura(g, u * S, S * 0.33, 16, '#e88aa0', '#fff', 0.4); sakura(g, u * S + 14, S * 0.7, 13, '#e88aa0', '#fff', 1); }); }, ['#ffd9a0', '#ffc070']);
    chou(CELL.aka, '#d5281e', function (g, S) { g.fillStyle = '#f8ead2'; g.fillRect(0, S * 0.36, S, S * 0.28); for (var x = 0; x < 8; x++) { g.fillStyle = '#d5281e'; g.beginPath(); g.arc((x + 0.5) * S / 8, S * 0.5, 11, 0, TAU); g.fill(); g.fillStyle = '#f8ead2'; g.beginPath(); g.arc((x + 0.5) * S / 8, S * 0.5, 4, 0, TAU); g.fill(); } }, ['#ffc890', '#ffb070']);
    chou(CELL.ai, '#2f5fa8', function (g, S) { g.fillStyle = '#eef3f4'; g.fillRect(0, 0, S, S * 0.46); seigaiha(g, 0, S * 0.46, S, S * 0.5, 16, '#eef3f4', 2.4); [0.25, 0.75].forEach(function (u) { tsuru(g, u * S, S * 0.38, 34, '#2f5fa8'); }); }, ['#fff0d4', '#ffe2b8']);
    // ---- 月(うさぎの影) ----
    cell(CELL.tsuki, function (g, S, em) {
      g.fillStyle = '#f6e9bf'; g.fillRect(0, 0, S, S); var q = rnd(5); for (var i = 0; i < 70; i++) { g.fillStyle = 'rgba(196,160,92,' + (0.05 + q() * 0.10) + ')'; g.beginPath(); g.ellipse(q() * S, S * (0.1 + q() * 0.8), 8 + q() * 26, 6 + q() * 16, q() * 3, 0, TAU); g.fill(); }
      [0.25, 0.75].forEach(function (u) { g.save(); g.translate(u * S, S * 0.55); g.scale(0.62, 1); g.fillStyle = 'rgba(176,132,66,0.62)'; g.beginPath(); g.ellipse(0, 10, 24, 20, 0, 0, TAU); g.fill(); g.beginPath(); g.arc(-24, -10, 13, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-22, -34, 5, 17, -0.15, 0, TAU); g.fill(); g.beginPath(); g.ellipse(-31, -32, 5, 16, -0.45, 0, TAU); g.fill(); g.beginPath(); g.arc(25, 14, 8, 0, TAU); g.fill(); g.fillRect(-58, 8, 20, 24); g.restore(); });
      if (em) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffe9b8'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over'; }
    });
    // ---- 竹あかり(竹に穴をあけて 中から光らせる) ----
    function take(n, holes) {
      cell(n, function (g, S, em) {
        var q = g.createLinearGradient(0, 0, 0, S); if (em) { q.addColorStop(0, '#2a1c06'); q.addColorStop(0.5, '#1a1204'); q.addColorStop(1, '#2e1e06'); } else { q.addColorStop(0, '#8fa04c'); q.addColorStop(0.5, '#6f8a3c'); q.addColorStop(1, '#86974a'); } g.fillStyle = q; g.fillRect(0, 0, S, S);
        if (!em) { for (var x = 0; x < S; x += 5) { g.fillStyle = 'rgba(' + (r() < 0.5 ? '40,60,16' : '200,205,130') + ',' + r() * 0.13 + ')'; g.fillRect(x, 0, 3, S); } [0.34, 0.69].forEach(function (y) { g.fillStyle = '#c4c488'; g.fillRect(0, y * S - 3, S, 5); g.fillStyle = '#3f4f1e'; g.fillRect(0, y * S + 2, S, 3); }); }
        holes.forEach(function (h) { [0, 0.5].forEach(function (o) { var x = (h[0] * 0.5 + o) * S, y = h[1] * S, R = h[2]; if (em) { var gg = g.createRadialGradient(x, y, 0, x, y, R * 2.6); gg.addColorStop(0, 'rgba(255,170,60,0.75)'); gg.addColorStop(1, 'rgba(255,120,20,0)'); g.fillStyle = gg; g.beginPath(); g.arc(x, y, R * 2.6, 0, TAU); g.fill(); g.fillStyle = '#ffe6b0'; } else g.fillStyle = '#2a2410'; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); }); });
      });
    }
    (function () {
      var h1 = [], h2 = [], a, c;
      [[0.5, 0.52], [0.0, 0.18], [1.0, 0.18], [0.0, 0.86], [1.0, 0.86]].forEach(function (p, j) { h1.push([p[0], p[1], 6]); for (a = 0; a < 6; a++) for (c = 1; c < 4; c++) h1.push([p[0] + Math.cos(a * TAU / 6) * c * 0.115, p[1] + Math.sin(a * TAU / 6) * c * 0.052, 5.2 - c]); for (a = 0; a < 12; a++) h1.push([p[0] + Math.cos((a + 0.5) * TAU / 12) * 0.37, p[1] + Math.sin((a + 0.5) * TAU / 12) * 0.165, 2.4]); });
      for (a = 0; a < 26; a++) h2.push([0.5 + Math.cos(a / 26 * TAU) * 0.27, 0.3 + Math.sin(a / 26 * TAU) * 0.13, 3]); for (a = 0; a < 5; a++) for (c = 0; c < 7; c++) { var t = a * TAU / 5 - 1.57 + (c - 3) * 0.13, q2 = 0.10 + 0.13 * (1 - Math.abs(c - 3) / 4.5); h2.push([0.5 + Math.cos(t) * q2, 0.3 + Math.sin(t) * q2 * 0.48, 2.6]); }
      for (a = 0; a < 40; a++) h2.push([(a / 40), 0.62 + Math.sin(a / 40 * TAU * 2) * 0.02, 2.8]); for (a = 0; a < 44; a++) h2.push([r(), 0.68 + r() * 0.27, 1.6 + r() * 2.6]); for (a = 0; a < 20; a++) h2.push([r(), 0.05 + r() * 0.08, 1.6 + r() * 1.6]);
      take(CELL.takeA, h1); take(CELL.takeB, h2);
    })();
    // ---- 手まり ----
    function temari(n, base, c1, c2, c3) {
      cell(n, function (g, S, em) {
        g.fillStyle = base; g.fillRect(0, 0, S, S);
        for (var k = 0; k < 8; k++) { var x = (k + 0.5) * S / 8; [[1.0, k % 2 ? c1 : c2], [0.72, '#f7eedd'], [0.5, k % 2 ? c2 : c1], [0.26, c3]].forEach(function (q) { g.fillStyle = q[1]; g.beginPath(); g.moveTo(x, S * (0.5 - 0.44 * q[0])); g.quadraticCurveTo(x + S / 15 * q[0], S * 0.5, x, S * (0.5 + 0.44 * q[0])); g.quadraticCurveTo(x - S / 15 * q[0], S * 0.5, x, S * (0.5 - 0.44 * q[0])); g.fill(); }); }
        g.strokeStyle = c3; g.lineWidth = 2; for (k = 0; k < 8; k++) { g.beginPath(); g.moveTo(k * S / 8, S * 0.06); g.lineTo(k * S / 8, S * 0.94); g.stroke(); } g.fillStyle = c3; g.fillRect(0, S * 0.485, S, 3); g.fillRect(0, S * 0.507, S, 3); g.fillStyle = '#f7eedd'; g.fillRect(0, S * 0.495, S, 3);
        g.strokeStyle = 'rgba(0,0,0,0.10)'; g.lineWidth = 1; for (k = 0; k < 90; k++) { g.beginPath(); g.moveTo(k * S / 90, 0); g.lineTo(k * S / 90, S); g.stroke(); }
        if (em) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffd8a4'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over'; }
      });
    }
    temari(CELL.temA, '#b8202c', '#e8506a', '#f0a030', '#f6d468'); temari(CELL.temB, '#5a3a94', '#9a6ad0', '#e88ab8', '#f6d468'); temari(CELL.temC, '#1f5a78', '#3a9aa8', '#8ac060', '#f6d468');
    // ---- 金魚提灯(横から見た絵。左がわ 3割は しっぽ) ----
    cell(CELL.kingyo, function (g, S, em) {
      var q = g.createLinearGradient(0, 0, 0, S); q.addColorStop(0, '#d8281c'); q.addColorStop(0.5, '#ea4a2c'); q.addColorStop(0.62, '#fff2e0'); q.addColorStop(1, '#fff6ea'); g.fillStyle = q; g.fillRect(0, 0, S, S);
      g.fillStyle = '#d8281c'; g.fillRect(0, 0, S * 0.3, S); g.fillStyle = '#ff9a6a'; for (var k = 0; k < 7; k++) { g.beginPath(); g.moveTo(S * 0.3, S * 0.5); g.lineTo(0, S * (k / 7 + 0.03)); g.lineTo(0, S * (k / 7 + 0.075)); g.closePath(); g.fill(); }
      g.strokeStyle = 'rgba(255,220,170,0.75)'; g.lineWidth = 2; for (var y = 0; y < 4; y++) for (var x = 0; x < 5; x++) { g.beginPath(); g.arc(S * (0.40 + x * 0.075 + (y % 2) * 0.037), S * (0.18 + y * 0.10), S * 0.038, 1.6, 4.7); g.stroke(); }
      g.strokeStyle = 'rgba(90,20,10,0.20)'; g.lineWidth = 1.5; for (x = 0.34; x < 1; x += 0.055) { g.beginPath(); g.moveTo(S * x, 0); g.lineTo(S * x, S); g.stroke(); }
      g.fillStyle = '#fffdf4'; g.beginPath(); g.arc(S * 0.86, S * 0.40, S * 0.062, 0, TAU); g.fill(); g.fillStyle = '#15100e'; g.beginPath(); g.arc(S * 0.87, S * 0.40, S * 0.038, 0, TAU); g.fill();
      if (em) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffcf98'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over'; }
    });
    // ---- 折り鶴の千代紙 ----
    cell(CELL.tsuru, function (g, S, em) {
      g.fillStyle = '#fbf6ec'; g.fillRect(0, 0, S, S); g.globalAlpha = 0.32; asanoha(g, 0, 0, S, S, 42, '#c9a24a', 1.6); g.globalAlpha = 1; for (var k = 0; k < 9; k++) sakura(g, S * ((k * 0.37) % 1), S * ((k * 0.61 + 0.1) % 1), 15, '#ef9ab0', '#fff', k);
      if (em) { g.globalCompositeOperation = 'multiply'; g.fillStyle = '#ffe6c4'; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over'; }
    });
    // ---- 藤の花房(すきとおる所あり) ----
    (function () {
      var P = [], q = rnd(9); for (var k = 0; k < 230; k++) { var t = Math.pow(q(), 0.8), w = 0.40 * Math.pow(1 - t, 0.62) + 0.035; P.push([0.5 + (q() * 2 - 1) * w, 0.03 + t * 0.94, 9.5 * (1 - t * 0.55), t, q()]); }
      P.sort(function (a, b) { return a[4] - b[4]; });
      cell(CELL.fuji, function (g, S, em) { if (!em) g.clearRect(0, 0, S, S); P.forEach(function (p) { var L = em ? 46 + p[4] * 26 - p[3] * 14 : 60 + p[4] * 24 - p[3] * 10; g.fillStyle = 'hsl(' + (266 + p[4] * 26) + ',' + (62 + p[3] * 12) + '%,' + L + '%)'; g.beginPath(); g.ellipse(p[0] * S, p[1] * S, p[2], p[2] * 0.72, p[4] * 3, 0, TAU); g.fill(); g.fillStyle = 'rgba(255,244,255,0.75)'; g.beginPath(); g.arc(p[0] * S, p[1] * S - 1, p[2] * 0.3, 0, TAU); g.fill(); }); });
    })();
    // ---- 桜の花のかたまり(すきとおる所あり) ----
    (function () {
      var P = [], q = rnd(21); for (var k = 0; k < 34; k++) { var a = q() * TAU, d = Math.sqrt(q()) * 0.38; P.push([0.5 + Math.cos(a) * d, 0.5 + Math.sin(a) * d, 20 + q() * 14, q() * 3, q()]); }
      cell(CELL.hana, function (g, S, em) { if (!em) g.clearRect(0, 0, S, S); P.forEach(function (p) { sakura(g, p[0] * S, p[1] * S, p[2], em ? 'hsl(342,80%,' + (52 + p[4] * 20) + '%)' : 'hsl(345,72%,' + (78 + p[4] * 14) + '%)', '#e0607e', p[3]); }); });
    })();
    // ---- 流し灯籠の紙(「灯」の字と桜) ----
    cell(CELL.tourou, function (g, S, em) {
      g.fillStyle = '#f8ecd2'; g.fillRect(0, 0, S, S); sakura(g, S * 0.26, S * 0.74, 26, '#e88aa0', '#fff', 0.3); sakura(g, S * 0.74, S * 0.24, 20, '#e88aa0', '#fff', 1.3);
      if (em) hikari(g, S, [[0, '#ffe0a4'], [0.5, '#ffb050'], [1, '#c86a1c']], 0.62);
      g.fillStyle = '#2a1a10'; g.font = '600 ' + S * 0.5 + 'px "Hiragino Mincho ProN","Yu Mincho",serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('灯', S / 2, S * 0.5);
      g.fillStyle = em ? '#000' : '#5a3a22'; g.fillRect(0, 0, S, 12); g.fillRect(0, S - 14, S, 14); g.fillRect(0, 0, 12, S); g.fillRect(S - 12, 0, 12, S);
    });
    // ---- 蓮の花びら ----
    cell(CELL.hasu, function (g, S, em) { var q = g.createLinearGradient(0, S, 0, 0); q.addColorStop(0, em ? '#ffe0a0' : '#fff6e8'); q.addColorStop(0.45, em ? '#ff9aa8' : '#ffd6dc'); q.addColorStop(1, em ? '#d23a6a' : '#ee7a9a'); g.fillStyle = q; g.fillRect(0, 0, S, S); g.strokeStyle = 'rgba(200,60,100,0.28)'; g.lineWidth = 2; for (var k = 1; k < 9; k++) { g.beginPath(); g.moveTo(S * 0.5, S); g.quadraticCurveTo(S * k / 9, S * 0.5, S * (0.5 + (k / 9 - 0.5) * 0.3), 0); g.stroke(); } });
    // ---- 色見本(木・黒・縄・葉・朱・金・紫・白・光る2色・石・竹) ----
    cell(CELL.iro, function (g, S, em) { ['#6a4a30', '#17120f', '#c2a566', '#3f6a34', '#c0281e', '#d8aa3c', '#6a3f9a', '#f2ede0', '#ffe0a8', '#ff9a50', '#77746c', '#7d8f44'].forEach(function (c, k) { g.fillStyle = em ? ({ 8: '#ffdc9c', 9: '#ff7a30', 4: '#2a0604', 5: '#5a3c0c', 6: '#1c0a30', 7: '#3a3020' }[k] || '#000') : c; g.fillRect((k % 4) * 64, Math.floor(k / 4) * 64, 64, 64); }); });
    // ---- 和傘 4枚(上から見た丸い絵。すみは 木と黒の色) ----
    function kasa(n, f) {
      cell(100 + n, function (g, S, em) {
        var C = S / 2, R = S * 0.485; g.fillStyle = em ? '#000' : '#6a4a30'; g.fillRect(0, 0, S, S); if (!em) { g.fillStyle = '#17120f'; g.fillRect(S * 0.9, 0, S * 0.1, S * 0.1); }
        g.save(); g.beginPath(); g.arc(C, C, R, 0, TAU); g.clip(); f(g, C, R);
        for (var k = 0; k < 32; k++) { var a = k / 32 * TAU; g.strokeStyle = 'rgba(50,20,10,0.42)'; g.lineWidth = 1.8; g.beginPath(); g.moveTo(C + Math.cos(a) * R * 0.05, C + Math.sin(a) * R * 0.05); g.lineTo(C + Math.cos(a) * R, C + Math.sin(a) * R); g.stroke(); var g2 = 'rgba(0,0,0,0.07)'; if (k % 2) { g.fillStyle = g2; g.beginPath(); g.moveTo(C, C); g.arc(C, C, R, a, a + TAU / 32); g.fill(); } }
        [0.42, 0.45].forEach(function (q) { g.strokeStyle = 'rgba(250,230,190,0.30)'; g.lineWidth = 1.2; g.beginPath(); g.arc(C, C, R * q, 0, TAU); g.stroke(); });
        g.strokeStyle = 'rgba(40,14,8,0.65)'; g.lineWidth = 5; g.beginPath(); g.arc(C, C, R - 2, 0, TAU); g.stroke();
        if (em) hikari(g, S, [[0, '#ffe2b0'], [0.28, '#ffcf90'], [0.52, '#e89a58'], [0.68, '#a85c2c']]);
        g.fillStyle = em ? '#000' : '#17120f'; g.beginPath(); g.arc(C, C, R * 0.05, 0, TAU); g.fill(); g.restore();
      });
    }
    function ring(g, C, a, b, c) { g.fillStyle = c; g.beginPath(); g.arc(C, C, b, 0, TAU); g.arc(C, C, a, 0, TAU, true); g.fill(); }
    kasa(0, function (g, C, R) { ring(g, C, 0, R, '#c8201c'); ring(g, C, R * 0.52, R * 0.70, '#fbf0dc'); ring(g, C, 0, R * 0.16, '#8a1210'); });
    kasa(1, function (g, C, R) { var q = g.createRadialGradient(C, C, 0, C, C, R); q.addColorStop(0, '#6a3aa8'); q.addColorStop(0.45, '#9a6cd0'); q.addColorStop(0.75, '#dcc6f0'); q.addColorStop(1, '#8450b8'); g.fillStyle = q; g.fillRect(0, 0, C * 2, C * 2); var t = rnd(3); for (var k = 0; k < 16; k++) for (var j = 0; j < 9; j++) { var a = k / 16 * TAU + (t() - 0.5) * 0.12 * (1 - j / 9), d = R * (0.5 + j * 0.045); g.fillStyle = j % 2 ? '#7a44b4' : '#f4e8fc'; g.beginPath(); g.arc(C + Math.cos(a) * d, C + Math.sin(a) * d, 6.5 * (1 - j / 13), 0, TAU); g.fill(); } });
    kasa(2, function (g, C, R) { ring(g, C, 0, R, '#1f4a86'); ring(g, C, R * 0.30, R * 0.55, '#f6f2e6'); g.save(); g.beginPath(); g.arc(C, C, R, 0, TAU); g.arc(C, C, R * 0.68, 0, TAU, true); g.clip(); for (var k = 0; k < 30; k++) { var a = k / 30 * TAU; g.strokeStyle = '#d6e6f4'; g.lineWidth = 2.4; [26, 17, 8].forEach(function (q) { g.beginPath(); g.arc(C + Math.cos(a) * R * 0.97, C + Math.sin(a) * R * 0.97, q, 0, TAU); g.stroke(); }); } g.restore(); });
    kasa(3, function (g, C, R) { ring(g, C, 0, R, '#fbeee4'); ring(g, C, R * 0.80, R, '#f0a8b8'); ring(g, C, 0, R * 0.2, '#e07a94'); var t = rnd(8); for (var k = 0; k < 15; k++) { var a = k / 15 * TAU + t() * 0.2, d = R * (0.36 + (k % 3) * 0.17); sakura(g, C + Math.cos(a) * d, C + Math.sin(a) * d, 28 - (k % 3) * 5, k % 2 ? '#ea7a98' : '#f6b2c2', '#fff4e8', a); } });
    return [a[0], e[0]];
  };

  // ================= 石だたみや壁に映す模様(8ます。1ます 512) =================
  // 0 桜の輪  1 麻の葉の丸  2 青海波の丸  3 もみじ  4 桜の枝(壁)  5 鶴と月(壁)  6 やわらかい丸(照り返し)  7 水のゆらぎ
  WE.MOYOU = { sakura: 0, asa: 1, nami: 2, momiji: 3, eda: 4, tsuru: 5, maru: 6, mizu: 7 };
  WE.moyouUv = function (i) { var e = 2; return [((i % 4) * 512 + e) / 2048, 1 - ((Math.floor(i / 4) + 1) * 512 - e) / 1024, (512 - e * 2) / 2048, (512 - e * 2) / 1024]; };
  WE.moyou = function (karui) {
    var m = mk(2048, 1024, karui ? 0.5 : 1), g = m[1], r = rnd(31); g.fillStyle = '#000'; g.fillRect(0, 0, 2048, 1024);
    function cell(i, f) { betsu(g, (i % 4) * 512, Math.floor(i / 4) * 512, 512, karui ? 0.5 : 1, true, function (t) { f(t, 512); }); }
    function fade(g, S, a) { g.globalCompositeOperation = 'multiply'; var q = g.createRadialGradient(S / 2, S / 2, 0, S / 2, S / 2, S / 2); q.addColorStop(a, '#fff'); q.addColorStop(0.97, '#000'); g.fillStyle = q; g.fillRect(0, 0, S, S); g.globalCompositeOperation = 'source-over'; }
    cell(0, function (g, S) { var k, a; g.strokeStyle = '#8a8a8a'; g.lineWidth = 3; g.beginPath(); g.arc(256, 256, 236, 0, TAU); g.stroke(); for (k = 0; k < 12; k++) { a = k / 12 * TAU; sakura(g, 256 + Math.cos(a) * 190, 256 + Math.sin(a) * 190, k % 2 ? 40 : 28, '#d8d8d8', '#222', a); } sakura(g, 256, 256, 104, '#fff', '#222', 0); for (k = 0; k < 26; k++) { a = r() * TAU; var d = 115 + r() * 40; g.fillStyle = '#aaa'; g.beginPath(); g.ellipse(256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 9, 5, a, 0, TAU); g.fill(); } });
    cell(1, function (g, S) { asanoha(g, 0, 0, S, S, 86, '#fff', 7); fade(g, S, 0.72); g.strokeStyle = '#ddd'; g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 238, 0, TAU); g.stroke(); });
    cell(2, function (g, S) { seigaiha(g, 0, 0, S, S, 46, '#fff', 6); fade(g, S, 0.72); g.strokeStyle = '#ddd'; g.lineWidth = 8; g.beginPath(); g.arc(256, 256, 238, 0, TAU); g.stroke(); });
    cell(3, function (g, S) { for (var k = 0; k < 17; k++) { var a = k * 2.4, d = 18 + Math.sqrt(k) * 50; momiji(g, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 40 + r() * 26, 'rgb(' + [0, 0, 0].map(function () { return 0; }).join(',') + ')', 0); momiji(g, 256 + Math.cos(a) * d, 256 + Math.sin(a) * d, 36 + (k % 4) * 9, k % 3 ? '#fff' : '#b0b0b0', a + 1); } fade(g, S, 0.8); });
    cell(4, function (g, S) {        // 桜の枝: 太い枝が ななめに のび、小枝と花が つく
      g.strokeStyle = '#8e8e8e'; g.lineCap = 'round'; var P = []; for (var k = 0; k <= 20; k++) { var t = k / 20; P.push([8 + t * 480, 420 - 300 * Math.pow(t, 0.8) + Math.sin(t * 9) * 16]); }
      for (k = 1; k <= 20; k++) { g.lineWidth = 17 * (1 - k / 22) + 2; g.beginPath(); g.moveTo(P[k - 1][0], P[k - 1][1]); g.lineTo(P[k][0], P[k][1]); g.stroke(); }
      for (k = 3; k <= 20; k += 2) { var sd = (k >> 1) % 2 ? 1 : -1, a = -0.55 + sd * (0.75 + r() * 0.4), L = 55 + r() * 60, x = P[k][0], y = P[k][1], x2 = x + Math.cos(a) * L, y2 = y + Math.sin(a) * L; g.lineWidth = 4; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo((x + x2) / 2 + 8, (y + y2) / 2 - 8 * sd, x2, y2); g.stroke();
        sakura(g, x2, y2, 24 + r() * 12, '#fff', '#444', r() * 3); sakura(g, (x + x2) / 2 + 6, (y + y2) / 2, 15 + r() * 10, '#d8d8d8', '#444', r() * 3); if (r() < 0.6) sakura(g, x2 + 22, y2 + 20, 13, '#bbb', '#333', r()); }
      for (k = 0; k < 9; k++) { g.fillStyle = '#c8c8c8'; g.beginPath(); g.ellipse(180 + r() * 300, 330 + r() * 160, 9, 5, r() * 3, 0, TAU); g.fill(); }
    });
    cell(5, function (g, S) { g.fillStyle = '#b0b0b0'; g.beginPath(); g.arc(350, 170, 118, 0, TAU); g.fill(); tsuru(g, 300, 300, 150, '#fff'); tsuru(g, 130, 420, 78, '#e8e8e8'); tsuru(g, 120, 200, 58, '#d8d8d8'); });
    cell(6, function (g, S) { var q = g.createRadialGradient(256, 256, 0, 256, 256, 250); q.addColorStop(0, '#fff'); q.addColorStop(0.25, '#909090'); q.addColorStop(0.6, '#282828'); q.addColorStop(1, '#000'); g.fillStyle = q; g.fillRect(0, 0, S, S); });
    cell(7, function (g, S) { g.strokeStyle = '#d8d8d8'; for (var k = 0; k < 46; k++) { var x = r() * S, y = r() * S, R = 26 + r() * 40; g.lineWidth = 2.5 + r() * 4; g.globalAlpha = 0.35 + r() * 0.5; g.beginPath(); for (var j = 0; j <= 48; j++) { var a = j / 48 * TAU, q = R * (0.95 + 0.16 * Math.sin(a * 3 + k) + 0.09 * Math.sin(a * 5 + k * 2.3)); g[j ? 'lineTo' : 'moveTo'](x + Math.cos(a) * q * 1.3, y + Math.sin(a) * q * 0.8); } g.stroke(); } g.globalAlpha = 1; fade(g, S, 0.6); });
    return m[0];
  };

  // ================= 名前の行灯(たて書き。左から 1枚ずつ) =================
  WE.kanban = function (names, karui) {
    var n = names.length, m = mk(128 * n, 512, karui ? 0.5 : 1), g = m[1];
    names.forEach(function (t, i) {
      var x = i * 128, q = g.createLinearGradient(0, 0, 0, 512); q.addColorStop(0, '#f0d3a0'); q.addColorStop(0.45, '#fdf0d2'); q.addColorStop(1, '#eec88c'); g.fillStyle = q; g.fillRect(x, 0, 128, 512);
      g.globalAlpha = 0.5; sakura(g, x + 26, 478, 18, '#e88aa0', '#fff', 0.2); sakura(g, x + 98, 34, 15, '#e88aa0', '#fff', 1); sakura(g, x + 62, 492, 11, '#e88aa0', '#fff', 2); g.globalAlpha = 1;
      var ch = t.split(''), st = Math.min(88, 410 / ch.length); g.fillStyle = '#2a1810'; g.font = '600 ' + Math.round(st * 0.94) + 'px "Hiragino Mincho ProN","Yu Mincho",serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
      ch.forEach(function (c, k) { g.fillText(c, x + 64, 256 + (k - (ch.length - 1) / 2) * st); });
    });
    return m[0];
  };
})();
