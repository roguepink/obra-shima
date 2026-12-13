/* オブラ・エテルナ 落とし穴うめ(2026-11-30 ノブさん「小さな落とし穴は必ず埋めて。穴だけは何かで埋める」)
   設計図 ana_ume.json(dougu/ana_ume_make.py が 全部歩く試しの結果から作る)
   ・うめる: 1.7m 四方の 石の台で、入ってきた所の高さまで うめる(上は 歩ける。見た目も 石でふさぐ)
   ・ふさぐ: のぼれたのに 下りられない 出っぱりの上には 立てない
   差しこみ部品(window.OBRA_PLUGINS)。three.js r128・ES5。座標はデータの x=東・y=北。three.js では (x, 高さ, -y)。 */
(function () {
  'use strict';
  var D = null, H = null, UME = [], FUS = [], built = false, HALF = 0.85;
  fetch('ana_ume.json').then(function (r) { return r.ok ? r.json() : null; }).then(function (j) { D = j || {}; if (H && !built) build(); }).catch(function () { D = {}; });
  function build() {
    built = true;
    UME = (D['うめる'] || []); FUS = (D['ふさぐ'] || []);
    if (!UME.length) return;
    var THREE = H.THREE, n = UME.length;
    var geo = new THREE.BoxGeometry(1, 1, 1); geo.translate(0, 0.5, 0);
    var mat = new THREE.MeshLambertMaterial({ color: 0xcfc3ad });
    var im = new THREE.InstancedMesh(geo, mat, n), m = new THREE.Matrix4(), c = new THREE.Color();
    UME.forEach(function (u, i) {
      var h = Math.max(0.2, u[3] - u[2]);
      m.makeScale(HALF * 2, h, HALF * 2); m.setPosition(u[0], u[2], -u[1]); im.setMatrixAt(i, m);
      c.setHSL(0.09, 0.18, 0.72 + ((i * 7919) % 13) / 13 * 0.08); im.setColorAt(i, c);
    });
    im.receiveShadow = true; H.scene.add(im);
  }
  function hit(L, x, y, g, lo, hi) {
    for (var i = 0; i < L.length; i++) { var u = L[i]; if (Math.abs(x - u[0]) < HALF && Math.abs(y - u[1]) < HALF && g > u[2] + lo && g < u[3] + hi) return u; }
    return null;
  }
  window.OBRA_PLUGINS = window.OBRA_PLUGINS || [];
  window.OBRA_PLUGINS.push({
    name: '落とし穴うめ',
    build: function (host) { H = host; if (D && !built) build(); },
    ground: function (x, y, g) { if (!UME.length || g === undefined) return null; var u = hit(UME, x, y, g, -0.5, 0.8); return u ? u[3] : null; },
    walk: function (x, y, g) { if (!FUS.length || g === undefined) return null; return hit(FUS, x, y, g, 0, 0) ? false : null; },
    info: function () { return { ume: UME.length, fusagu: FUS.length }; }
  });
})();
