/* オブラ・エテルナ 地下の鍾乳洞(アリの巣)と映画館  2026-11-27 作り直し
   ノブさん「迷路のように・行き止まり・つながる所・1周回れる・かなり大がかりに。お店は箱で。本物の鍾乳洞のごつごつ。
            ろうそくの明かりを本物っぽく。天井がめちゃめちゃ高い大広間をスポットに。イメージはアリの巣の集合住宅」
   岩の形とろうそくの光(岩の影つき)は dougu/chika_make.py が前もって作る(chika.b64.txt と chika_kei.json)。
   ここでは それを読んで、岩・鍾乳石・ろうそくの炎・映画館・お店・舞台などを置き、歩ける所を登録する。 */
(function () {
  'use strict';
  window.OBRA_eiga = { build: function (host, K) {
    var THREE = host.THREE, scene = host.scene, V = host.V, hex = host.hex, Geo = host.Geo, hTerr = host.hTerrain, W = host.W, rr = K.rnd(1895);
    var SK = window.OBRA_SEKKEI && window.OBRA_SEKKEI.chika;
    if (!SK || !SK.kei || !SK.mesh) { console.warn('地下のデータがありません'); return null; }
    var KEI = SK.kei, TAU = Math.PI * 2;
    function lerp(a, b, t) { return a + (b - a) * t; }
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    var CI = W.cine, ux = Math.cos(CI.a), uy = Math.sin(CI.a), MX = CI.hx + ux * CI.rm, MY = CI.hy + uy * CI.rm, Z = CI.z;
    function P(a, b) { return [MX - ux * a + -uy * b, MY - uy * a + ux * b]; }
    function Lc(x, y) { var dx = x - MX, dy = y - MY; return [-(dx * ux + dy * uy), -dx * uy + dy * ux]; }
    var group = new THREE.Group(); scene.add(group);
    var ORG = KEI.origin, CCOL = KEI.candleColor, HALL = KEI.hall, HF = HALL.floor;

    // ================= 材料(岩のシェーダー) =================
    var U = { uT: { value: 0 }, uCam: { value: new THREE.Vector3() }, uOrg: { value: new THREE.Vector3(ORG[0], ORG[2], -ORG[1]) },
      uLan: { value: 0.0 }, uExp: { value: 1.25 }, uAmb: { value: 0.01 }, uCC: { value: new THREE.Color(CCOL[0], CCOL[1], CCOL[2]) },
      uBeamC: { value: new THREE.Vector3() }, uBeamTop: { value: 0 }, uBeamI: { value: 1.0 }, uBeamCol: { value: new THREE.Color(1.0, 0.93, 0.78) }, uBeamR: { value: 6.0 },
      uPool: { value: new THREE.Vector3() }, uPoolI: { value: 1.0 }, uLanC: { value: new THREE.Color(1.0, 0.72, 0.45) },
      uIwa: { value: (function () { var t = new THREE.DataTexture(new Uint8Array([140, 128, 128, 255]), 1, 1); t.needsUpdate = true; return t; })() } };
    // 2026-12-05 岩の細かい模様(ひび・くぼみ・地層のすじ)の絵。dougu/iwa_tex.py が作る。形は ふやさず 近くで 細かく見せる
    new THREE.TextureLoader().load('iwa.jpg', function (t) {
      t.wrapS = t.wrapT = THREE.RepeatWrapping; if ('colorSpace' in t) t.colorSpace = THREE.NoColorSpace; t.generateMipmaps = true; t.minFilter = THREE.LinearMipmapLinearFilter;
      try { t.anisotropy = Math.min(4, host.renderer.capabilities.getMaxAnisotropy()); } catch (e) {}
      U.uIwa.value = t;
    });
    var SKY = KEI.skylight, IZ = KEI.izumi;
    if (SKY) { U.uBeamC.value.set(SKY.c[0], HF, -SKY.c[1]); U.uBeamTop.value = SKY.top + 2; U.uBeamR.value = SKY.r * 1.05; }
    if (IZ) U.uPool.value.set(IZ.c[0], HF - 0.12, -IZ.c[1]);
    var VS = [
      'attribute vec3 aAlb;', '#ifndef USE_INSTANCING_COLOR', 'attribute vec3 aExt;', '#endif', '#ifdef LDIR', 'attribute vec3 aDir; varying vec3 vDir;', '#endif',
      'varying vec3 vW; varying vec3 vN; varying vec3 vAlb; varying vec3 vExt;',
      'void main(){',
      ' vec3 n = normal; vec4 wp;',
      '#ifdef USE_INSTANCING',
      ' wp = modelMatrix * instanceMatrix * vec4(position, 1.0); n = mat3(modelMatrix) * mat3(instanceMatrix) * n;',
      '#else',
      ' wp = modelMatrix * vec4(position, 1.0); n = mat3(modelMatrix) * n;',
      '#endif',
      '#ifdef USE_INSTANCING_COLOR', ' vExt = vec3(instanceColor.x, instanceColor.y, 0.15) * vec3(1.0, 1.0, 1.0);', '#else', ' vExt = aExt;', '#endif',
      ' vAlb = aAlb;', '#ifdef LDIR', ' vDir = aDir;', '#endif',
      '#ifdef USE_INSTANCING_COLOR', ' vAlb *= 0.75 + 0.5 * instanceColor.z;', '#endif',
      ' vW = wp.xyz; vN = n; gl_Position = projectionMatrix * viewMatrix * wp; }'].join('\n');
    var FS = [
      'uniform float uT; uniform float uLan; uniform float uExp; uniform float uAmb; uniform vec3 uCam; uniform vec3 uOrg; uniform vec3 uCC;',
      'uniform vec3 uBeamC; uniform float uBeamTop; uniform float uBeamI; uniform vec3 uBeamCol; uniform float uBeamR; uniform vec3 uPool; uniform float uPoolI; uniform vec3 uLanC; uniform sampler2D uIwa;',
      '#ifdef THEATER', 'uniform float uHouse; uniform vec3 uScr; uniform vec3 uScrP;', '#endif',
      'varying vec3 vW; varying vec3 vN; varying vec3 vAlb; varying vec3 vExt;', '#ifdef LDIR', 'varying vec3 vDir;', '#endif',
      'float h3(vec3 p){ p = fract(p * 0.3183099 + vec3(0.11, 0.17, 0.23)); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }',
      'float vn(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);',
      ' return mix(mix(mix(h3(i), h3(i + vec3(1.0,0.0,0.0)), f.x), mix(h3(i + vec3(0.0,1.0,0.0)), h3(i + vec3(1.0,1.0,0.0)), f.x), f.y),',
      '            mix(mix(h3(i + vec3(0.0,0.0,1.0)), h3(i + vec3(1.0,0.0,1.0)), f.x), mix(h3(i + vec3(0.0,1.0,1.0)), h3(i + vec3(1.0,1.0,1.0)), f.x), f.y), f.z); }',
      'void main(){',
      ' vec3 q = vW - uOrg; vec3 N = normalize(vN); if (!gl_FrontFacing) N = -N; vec3 N0 = N;',
      ' float det = 1.0;',
      '#ifdef DETAIL',
      ' float n0 = vn(q * 1.3); float e = 0.15;',
      ' vec3 g = vec3(vn(q * 1.3 + vec3(e,0.0,0.0)) - n0, vn(q * 1.3 + vec3(0.0,e,0.0)) - n0, vn(q * 1.3 + vec3(0.0,0.0,e)) - n0);',
      // 細かい模様の絵を 3方向から(つなぎ目なし)。赤=明るさのむら、緑青=でこぼこの向き
      ' vec3 aw = pow(abs(N0), vec3(4.0)); aw /= (aw.x + aw.y + aw.z);',
      ' vec3 tx = texture2D(uIwa, q.zy * 0.62).rgb; vec3 ty = texture2D(uIwa, q.xz * 0.62).rgb; vec3 tz = texture2D(uIwa, q.xy * 0.62).rgb;',
      ' float th = tx.r * aw.x + ty.r * aw.y + tz.r * aw.z;',
      ' vec2 nx = tx.gb * 2.0 - 1.0; vec2 ny = ty.gb * 2.0 - 1.0; vec2 nz = tz.gb * 2.0 - 1.0;',
      ' vec3 tn = vec3(0.0, nx.y, nx.x) * aw.x + vec3(ny.x, 0.0, ny.y) * aw.y + vec3(nz.x, nz.y, 0.0) * aw.z;',
      ' float fade = 1.0 - smoothstep(12.0, 38.0, length(uCam - vW));',
      ' N = normalize(N - g * 3.2 + tn * 1.5 * fade);',
      ' det = (0.76 + 0.36 * n0) * mix(1.0, 0.5 + 0.95 * th, 0.8);',
      ' det *= 0.9 + 0.1 * sin(q.y * 7.0 + n0 * 6.0);',
      '#endif',
      ' vec3 alb = vAlb * det;',
      ' float L = vExt.x; float ao = vExt.y; float wet = vExt.z;',
      '#ifdef LDIR',
      ' float da = clamp(length(vDir) * 1.2, 0.0, 1.0); vec3 ld = vDir / max(length(vDir), 0.001);',
      ' float ratio = (0.18 + max(dot(N, ld), 0.0)) / (0.18 + max(dot(N0, ld), 0.0));',
      ' L *= mix(1.0, clamp(ratio, 0.15, 2.2), da * 0.9);',
      '#endif',
      ' float ph = vn(q * 0.13) * 14.0;',
      ' float fl = 1.0 + 0.085 * sin(uT * 7.3 + ph) + 0.05 * sin(uT * 12.7 + ph * 1.7) + 0.035 * sin(uT * 23.1 + ph * 2.9);',
      ' vec3 lc = uCC * L * fl * (0.55 + 0.45 * ao);',
      ' vec3 tl = uCam - vW; float d = max(length(tl), 0.01); vec3 l = tl / d;',
      ' float lam = max(dot(N, l), 0.0);',
      ' vec3 lan = uLanC * uLan * lam / (1.0 + d * d / 6.0);',
      ' vec3 amb = vec3(0.30, 0.34, 0.42) * uAmb * (0.25 + 0.75 * ao);',
      '#ifdef THEATER',
      ' lc *= uHouse; vec3 ts = uScrP - vW; float tsd = max(length(ts), 0.5);',
      ' lc += uScr * (0.2 + 0.8 * max(dot(N, ts / tsd), 0.0)) / (1.0 + tsd * tsd / 70.0) * 7.0;',
      '#endif',
      ' vec3 c = alb * (lc + lan + amb);',
      ' float sp = pow(max(dot(N, l), 0.0), 26.0) * wet * (uLan * 0.6 / (1.0 + d * d / 12.0) + L * 0.12);',
      ' c += vec3(1.0, 0.8, 0.6) * sp;',
      // 光の天窓: 床のスポット・柱から散る光・筒の壁
      ' vec2 dh = vW.xz - uBeamC.xz; float rh = length(dh);',
      ' float spot = smoothstep(uBeamR + 2.0, uBeamR - 1.5, rh) * max(N.y, 0.0) * (1.0 - smoothstep(uBeamC.y + 2.0, uBeamC.y + 6.0, vW.y));',
      ' vec3 tb = vec3(uBeamC.x, clamp(vW.y, uBeamC.y, uBeamTop), uBeamC.z) - vW; float db = max(length(tb), 0.5);',
      ' float scat = (0.15 + 0.85 * max(dot(N, tb / db), 0.0)) / (1.0 + db * db / 220.0);',
      ' float shaftW = smoothstep(uBeamTop - 30.0, uBeamTop, vW.y) * (1.0 - smoothstep(uBeamR + 6.0, uBeamR + 12.0, rh));',
      ' c += alb * uBeamCol * uBeamI * (spot * 1.8 + scat * 0.35 + shaftW * 0.9);',
      // 光の泉の 水のゆらぎ模様
      ' float dp = length(vW.xz - uPool.xz);',
      ' if (dp < 13.0 && vW.y < uPool.y + 8.0) { float fa = (1.0 - dp / 13.0) * (1.0 - max(vW.y - uPool.y, 0.0) / 8.0);',
      '  float ca = sin(vW.x * 2.3 + uT * 1.1 + sin(vW.z * 1.7 - uT * 0.8) * 2.0) * sin(vW.z * 2.1 - uT * 0.9 + sin(vW.x * 1.3 + uT) * 2.0);',
      '  c += alb * (vec3(0.2, 0.8, 1.0) * pow(abs(ca), 3.0) * 1.3 + vec3(0.06, 0.32, 0.45)) * uPoolI * fa; }',
      ' c = vec3(1.0) - exp(-c * uExp);',
      ' gl_FragColor = linearToOutputTexel(vec4(c, 1.0)); }'].join('\n');
    function rockMat(o) {
      o = o || {};
      var m = new THREE.ShaderMaterial({ uniforms: o.uniforms || U, vertexShader: VS, fragmentShader: FS, side: o.side || THREE.FrontSide, defines: Object.assign(o.detail ? { DETAIL: '' } : {}, o.ldir ? { LDIR: '' } : {}, o.theater ? { THEATER: '' } : {}) });
      m.fog = false; m.toneMapped = false; return m;
    }
    var MAT_ROCK = rockMat({ detail: true, ldir: true }), MAT_DECO = rockMat({ side: THREE.DoubleSide }), MAT_FORM = rockMat({ detail: true, side: THREE.DoubleSide }), MAT_STONE = rockMat({ detail: true, side: THREE.DoubleSide });

    // ================= ろうそくの表(光を焼くため) =================
    var CAND = KEI.candles.map(function (c) { return c.slice(); });    // [x, y, z(底), 大きさ, 種類]
    var EXTRA = [];   // JS で足す ろうそく(映画館・お店の中)
    function addCandle(x, y, z, s, kind) { var c = [x, y, z, s || 1, kind || 1]; EXTRA.push(c); return c; }
    var LONLY = [];   // 2026-12-05 光だけ(ろうそくは描かない): ゲームセンターの天井の明かり
    function addLight(x, y, z, s) { LONLY.push([x, y, z, s || 1, 0]); }
    var GRID = null, GC = 8;
    function buildGrid() {
      GRID = {}; CAND.concat(EXTRA).concat(LONLY).forEach(function (c) { var k = Math.floor(c[0] / GC) + ',' + Math.floor(c[1] / GC); (GRID[k] = GRID[k] || []).push(c); });
    }
    function lightAt(x, y, z, nx, ny, nz, R) {      // 世界の座標(z が上)。岩の影は見ない
      R = R || 18; var L = 0, i0 = Math.floor((x - R) / GC), i1 = Math.floor((x + R) / GC), j0 = Math.floor((y - R) / GC), j1 = Math.floor((y + R) / GC);
      for (var i = i0; i <= i1; i++) for (var j = j0; j <= j1; j++) {
        var arr = GRID[i + ',' + j]; if (!arr) continue;
        for (var k = 0; k < arr.length; k++) {
          var c = arr[k], dx = c[0] - x, dy = c[1] - y, dz = c[2] + 0.18 - z, d2 = dx * dx + dy * dy + dz * dz;
          if (d2 > R * R) continue;
          var d = Math.sqrt(d2) + 1e-6, lam = nx === undefined ? 1 : (dx * nx + dy * ny + dz * nz) / d;
          if (lam < -0.25) continue;
          L += c[3] * (0.3 + 0.7 * Math.max(0, lam)) / (0.35 + d2) * Math.exp(-d * 0.12);
        }
      }
      return L;
    }
    // Geo(島の形の部品)→ 岩の材料の形(ろうそくの光を焼く)
    function toMesh(geo, mat, o) {
      o = o || {}; var n = geo.p.length / 3, ext = new Float32Array(n * 3);
      for (var i = 0; i < n; i++) {
        var x = geo.p[i * 3], y = -geo.p[i * 3 + 2], z = geo.p[i * 3 + 1];
        var nx = geo.n[i * 3], ny = -geo.n[i * 3 + 2], nz = geo.n[i * 3 + 1];
        var L = lightAt(x + nx * 0.05, y + ny * 0.05, z + nz * 0.05, o.flat ? undefined : nx, ny, nz);
        ext[i * 3] = L * (o.gain || 1); ext[i * 3 + 1] = o.ao === undefined ? 0.85 : o.ao; ext[i * 3 + 2] = o.wet || 0.05;
      }
      var g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(geo.p, 3));
      g.setAttribute('normal', new THREE.Float32BufferAttribute(geo.n, 3));
      g.setAttribute('aAlb', new THREE.Float32BufferAttribute(geo.c, 3));
      g.setAttribute('aExt', new THREE.BufferAttribute(ext, 3));
      g.computeBoundingSphere();
      var m = new THREE.Mesh(g, mat || MAT_DECO); m.castShadow = false; m.receiveShadow = false; group.add(m); return m;
    }

    // ================= 岩(前もって作った網) =================
    var ROCKS = [];
    (function () {
      var bin = atob(SK.mesh), n = bin.length, u8 = new Uint8Array(n);
      for (var i = 0; i < n; i++) u8[i] = bin.charCodeAt(i);
      var dv = new DataView(u8.buffer); if (String.fromCharCode(u8[0], u8[1], u8[2], u8[3]) !== 'CHK3') throw new Error('地下の網の形式');
      var nc = dv.getUint32(4, true), OX = dv.getFloat32(8, true), OY = dv.getFloat32(12, true), OZ = dv.getFloat32(16, true), off = 20, LMAX = KEI.lmax;
      function p4(v) { return (v + 3) & ~3; }
      var SRGB = new Float32Array(256); for (i = 0; i < 256; i++) SRGB[i] = Math.pow(i / 255, 2.2);
      for (var c = 0; c < nc; c++) {
        var nv = dv.getUint32(off, true), ni = dv.getUint32(off + 4, true), flag = dv.getUint32(off + 8, true); off += 12;
        var p16 = new Int16Array(u8.buffer.slice(off, off + nv * 6)); off += p4(nv * 6);
        var alb = u8.subarray(off, off + nv * 3); off += p4(nv * 3);
        var ex = u8.subarray(off, off + nv * 3); off += p4(nv * 3);
        var dr = new Int8Array(u8.buffer.slice(off, off + nv * 3)); off += p4(nv * 3);
        var idx = new Uint16Array(u8.buffer.slice(off, off + ni * 2)); off += p4(ni * 2);
        var pos = new Float32Array(nv * 3), A = new Float32Array(nv * 3), E = new Float32Array(nv * 3), D = new Float32Array(nv * 3);
        for (var v0 = 0; v0 < nv * 3; v0++) D[v0] = dr[v0] / 127;
        for (var v = 0; v < nv; v++) {
          pos[v * 3] = OX + p16[v * 3] / 100; pos[v * 3 + 1] = OZ + p16[v * 3 + 1] / 100; pos[v * 3 + 2] = -OY + p16[v * 3 + 2] / 100;
          A[v * 3] = SRGB[alb[v * 3]]; A[v * 3 + 1] = SRGB[alb[v * 3 + 1]]; A[v * 3 + 2] = SRGB[alb[v * 3 + 2]];
          var lq = ex[v * 3] / 255; E[v * 3] = lq * lq * LMAX; E[v * 3 + 1] = ex[v * 3 + 1] / 255; E[v * 3 + 2] = ex[v * 3 + 2] / 255;
        }
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aAlb', new THREE.BufferAttribute(A, 3)); g.setAttribute('aExt', new THREE.BufferAttribute(E, 3)); g.setAttribute('aDir', new THREE.BufferAttribute(D, 3));
        g.setIndex(new THREE.BufferAttribute(idx, 1)); g.computeVertexNormals(); g.computeBoundingSphere();
        if (flag === 1) {      // 入口の外の 岩の顔(お日さまで照らす)
          var col = new Float32Array(nv * 3), TINT = [0.34, 0.31, 0.25]; for (var v1 = 0; v1 < nv * 3; v1++) col[v1] = A[v1] * TINT[v1 % 3];
          g.setAttribute('color', new THREE.BufferAttribute(col, 3));
          var mo = new THREE.Mesh(g, K.lam({ vertexColors: true })); mo.castShadow = true; mo.receiveShadow = true; scene.add(mo); continue;
        }
        var m = new THREE.Mesh(g, MAT_ROCK); m.castShadow = false; m.receiveShadow = false; group.add(m); ROCKS.push(m);
      }
    })();

    // ================= 鍾乳石 =================
    var tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpE = new THREE.Euler(), tmpC = new THREE.Color();
    function lumpyCone(seg, rings, down, wob) {       // 高さ1・根もとの半径1 の でこぼこの円すい(down: 下向き)
      var g = new THREE.BufferGeometry(), pos = [], alb = [], idx = [];
      for (var r = 0; r <= rings; r++) {
        var t = r / rings, rad = Math.pow(1 - t, 1.25) * (1 + 0.12 * Math.sin(t * 9.0)), y = down ? -t : t;
        for (var s = 0; s <= seg; s++) {
          var a = s / seg * TAU, w = 1 + wob * Math.sin(a * 3 + r * 1.7) + wob * 0.6 * Math.sin(a * 5 - r);
          pos.push(Math.cos(a) * rad * w, y, Math.sin(a) * rad * w);
          var tone = down ? (0.95 - 0.12 * t) : (0.8 + 0.15 * t);
          alb.push(0.80 * tone, 0.74 * tone, 0.63 * tone);
        }
      }
      for (r = 0; r < rings; r++) for (s = 0; s < seg; s++) {
        var a0 = r * (seg + 1) + s, b0 = a0 + 1, c0 = a0 + seg + 1, d0 = c0 + 1;
        if (down) idx.push(a0, b0, c0, b0, d0, c0); else idx.push(a0, c0, b0, b0, c0, d0);
      }
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aAlb', new THREE.Float32BufferAttribute(alb, 3));
      g.setIndex(idx); g.computeVertexNormals(); return g;
    }
    // 2026-12-06 重さ: たくさん並べる物(つらら石 4467本など)は、28m のます目ごとに 分けて、
    //   画面の外のます目と 遠います目(cut m より先)は 描かない。前は 1つにまとめて いつも ぜんぶ描いていた(大広間で 37万三角形)。
    var CHUNKS = [];
    function splitInst(im, cell, cut) {
      var n = im.count, A = im.instanceMatrix.array, C = im.instanceColor ? im.instanceColor.array : null, B = {};
      for (var i = 0; i < n; i++) { var k = Math.floor(A[i * 16 + 12] / cell) + ',' + Math.floor(A[i * 16 + 14] / cell); (B[k] = B[k] || []).push(i); }
      var par = im.parent || group, out = [];
      Object.keys(B).forEach(function (k) {
        var L = B[k], m = new THREE.InstancedMesh(im.geometry, im.material, L.length);
        L.forEach(function (src, j) { m.instanceMatrix.array.set(A.subarray(src * 16, src * 16 + 16), j * 16); if (C) m.setColorAt(j, tmpC.setRGB(C[src * 3], C[src * 3 + 1], C[src * 3 + 2])); });
        m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true;
        m.renderOrder = im.renderOrder; m.castShadow = false; m.computeBoundingSphere(); m.frustumCulled = true;
        par.add(m); out.push(m); CHUNKS.push({ m: m, c: m.boundingSphere.center.clone(), r: m.boundingSphere.radius, cut: cut || 0 });
      });
      par.remove(im); return out;
    }
    function instForms(list, geo, place, colOf, cut) {
      if (!list.length) return null;
      var im = new THREE.InstancedMesh(geo, MAT_FORM, list.length);
      list.forEach(function (s, i) { place(s); im.setMatrixAt(i, tmpM); var c = colOf(s); im.setColorAt(i, tmpC.setRGB(c[0], c[1], c[2])); });
      im.instanceMatrix.needsUpdate = true; if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.frustumCulled = false; im.castShadow = false; group.add(im);
      if (cut && list.length > 150) return splitInst(im, 28, cut);
      return im;
    }
    // つらら石 [x, y, z(根), 長さ, 太さ, 光, 陰]
    instForms(KEI.stal, lumpyCone(7, 6, true, 0.16), function (s) {
      tmpE.set((rr() - 0.5) * 0.12, rr() * TAU, (rr() - 0.5) * 0.12); tmpQ.setFromEuler(tmpE); tmpS.set(s[4], s[3], s[4]); tmpP.set(s[0], s[2], -s[1]); tmpM.compose(tmpP, tmpQ, tmpS);
    }, function (s) { return [s[5], 0.55 + 0.45 * s[6], 0.4 + rr() * 0.6]; }, 95);
    // ストロー(細い管のつらら)
    instForms(KEI.straw, new THREE.CylinderGeometry(0.022, 0.03, 1, 5, 1, true).translate(0, -0.5, 0).setAttribute('aAlb', new THREE.Float32BufferAttribute(new Array(12 * 3).fill(0.86), 3)), function (s) {
      tmpQ.identity(); tmpS.set(1, s[3], 1); tmpP.set(s[0], s[2], -s[1]); tmpM.compose(tmpP, tmpQ, tmpS);
    }, function (s) { return [s[4] * 1.3, 0.8, 0.9]; }, 50);
    // 石筍 [x, y, z(根), 高さ, 太さ, 光, 陰]
    instForms(KEI.mite, lumpyCone(8, 6, false, 0.18), function (s) {
      tmpE.set((rr() - 0.5) * 0.08, rr() * TAU, (rr() - 0.5) * 0.08); tmpQ.setFromEuler(tmpE); tmpS.set(s[4], s[3], s[4]); tmpP.set(s[0], s[2], -s[1]); tmpM.compose(tmpP, tmpQ, tmpS);
    }, function (s) { return [s[5], 0.5 + 0.5 * s[6], 0.3 + rr() * 0.6]; }, 95);
    // 歩けない床の 小石・岩くず(2026-12-05: 平らな所=歩ける、ごろごろ=歩けない)
    (function () {
      var g = new THREE.IcosahedronGeometry(1, 0), p = g.attributes.position;
      for (var i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.25 * Math.sin(x * 5.1 + y * 3.3) + 0.18 * Math.sin(z * 6.3 - x * 2.7); p.setXYZ(i, x * k, y * k * 0.62, z * k); }
      g.computeVertexNormals(); var n = p.count, al = new Float32Array(n * 3); for (i = 0; i < n * 3; i += 3) { al[i] = 0.6; al[i + 1] = 0.53; al[i + 2] = 0.42; }
      g.setAttribute('aAlb', new THREE.BufferAttribute(al, 3));
      instForms(KEI.rubble || [], g, function (s) { tmpE.set(rr() * 0.6, rr() * TAU, rr() * 0.6); tmpQ.setFromEuler(tmpE); tmpS.set(s[3] * (0.8 + rr() * 0.6), s[3], s[3] * (0.8 + rr() * 0.6)); tmpP.set(s[0], s[2], -s[1]); tmpM.compose(tmpP, tmpQ, tmpS); }, function (s) { return [s[4], 0.75, 0.25 + rr() * 0.6]; }, 55);
    })();
    // 床の はしの ころがった岩
    (function () {
      var g = new THREE.IcosahedronGeometry(1, 1), p = g.attributes.position;
      for (var i = 0; i < p.count; i++) { var x = p.getX(i), y = p.getY(i), z = p.getZ(i), k = 1 + 0.22 * Math.sin(x * 4.1 + y * 2.3) + 0.15 * Math.sin(z * 5.3 - x * 1.7); p.setXYZ(i, x * k, y * k * 0.7, z * k); }
      g = g.index ? g.toNonIndexed() : g; g.computeVertexNormals(); var n = g.attributes.position.count, al = new Float32Array(n * 3); for (i = 0; i < n * 3; i += 3) { al[i] = 0.55; al[i + 1] = 0.48; al[i + 2] = 0.38; }
      g.setAttribute('aAlb', new THREE.BufferAttribute(al, 3));
      instForms(KEI.boul || [], g, function (s) { tmpE.set(rr() * 0.4, rr() * TAU, rr() * 0.4); tmpQ.setFromEuler(tmpE); tmpS.set(s[3] * (0.8 + rr() * 0.5), s[3], s[3] * (0.8 + rr() * 0.5)); tmpP.set(s[0], s[2], -s[1]); tmpM.compose(tmpP, tmpQ, tmpS); }, function (s) { return [s[5], 0.5 + 0.5 * s[6], 0.3 + rr() * 0.5]; }, 75);
    })();
    // カーテン(波うつ石の幕・ベーコンのような しま)
    (function () {
      var pos = [], alb = [], ext = [], idx = [], base = 0;
      KEI.curt.forEach(function (c) {
        var n = c.p.length, rows = 6; if (n < 3) return;
        for (var i = 0; i < n; i++) {
          var t = i / (n - 1), fold = Math.sin(i * 0.95) * 0.22 + Math.sin(i * 0.37) * 0.12;
          var hh = c.h * (0.45 + 0.55 * Math.sin(Math.PI * t)) * (0.85 + 0.15 * Math.sin(i * 1.7));
          for (var r = 0; r <= rows; r++) {
            var v = r / rows, out = fold * (0.4 + v) + 0.04;
            pos.push(c.p[i][0] + c.n[0] * out, c.z + 0.2 - v * hh, -(c.p[i][1] + c.n[1] * out));
            var band = Math.sin((v * hh) * 6.5 + i * 0.05) > 0.35 ? 1 : 0, edge = v > 0.85 ? 1 : 0;
            if (band) alb.push(0.6, 0.38, 0.22); else alb.push(0.76, 0.69, 0.57);
            if (edge) { alb[alb.length - 3] = 0.95; alb[alb.length - 2] = 0.9; alb[alb.length - 1] = 0.82; }
            ext.push(c.lit * (0.8 + 0.3 * v), 0.6, 0.35);
          }
        }
        for (i = 0; i < n - 1; i++) for (var r2 = 0; r2 < rows; r2++) { var a = base + i * (rows + 1) + r2, b = a + rows + 1; idx.push(a, b, a + 1, b, b + 1, a + 1); }
        base += n * (rows + 1);
      });
      if (!pos.length) return;
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aAlb', new THREE.Float32BufferAttribute(alb, 3)); g.setAttribute('aExt', new THREE.Float32BufferAttribute(ext, 3));
      g.setIndex(idx); g.computeVertexNormals(); var m = new THREE.Mesh(g, MAT_FORM); group.add(m);
    })();

    // ================= 歩ける所 =================
    // 2026-12-05 岩の形から じかに作った「床の表」(chika_make.py)。床がある・頭の上が空いている・壁から少し離れている所だけ歩ける
    //   (前は 道の帯で決めていたので、岩のでっぱりの中に入って 外が丸見えになったり、見えている床に行けなかったりした)
    var WG = KEI.walkgrid, WGO = null, WGH = null, EIGA_GAPS = 0;
    (function () {
      var bc = atob(WG.cnt), nn = WG.nx * WG.ny, off = new Int32Array(nn + 1), t = 0;
      for (var q = 0; q < nn; q++) { off[q] = t; t += (bc.charCodeAt(q >> 2) >> ((q & 3) * 2)) & 3; }
      off[nn] = t;
      var bh = atob(WG.h), hs = new Float32Array(t);
      for (q = 0; q < t; q++) { var v = bh.charCodeAt(q * 2) | (bh.charCodeAt(q * 2 + 1) << 8); hs[q] = (v > 32767 ? v - 65536 : v) / 100; }
      WGO = off; WGH = hs;
    })();
    function wgNear(i, j, z, tol) {        // その柱の床のうち z に いちばん近いもの
      if (i < 0 || j < 0 || i >= WG.nx || j >= WG.ny) return null;
      var c = i * WG.ny + j, b = null, bd = tol;
      for (var k = WGO[c]; k < WGO[c + 1]; k++) { var d = Math.abs(WGH[k] - z); if (d <= bd) { bd = d; b = WGH[k]; } }
      return b;
    }
    function wgAt(x, y) {                  // その場所の 床の高さ(重なっていれば いくつも)
      var fi = (x - WG.x0) / WG.s, fj = (y - WG.y0) / WG.s, i = Math.floor(fi), j = Math.floor(fj), ti = fi - i, tj = fj - j;
      if (i < 0 || j < 0 || i >= WG.nx - 1 || j >= WG.ny - 1) return null;
      var ni = ti < 0.5 ? i : i + 1, nj = tj < 0.5 ? j : j + 1, c = ni * WG.ny + nj;
      if (WGO[c] === WGO[c + 1]) return null;
      var out = [];
      for (var k = WGO[c]; k < WGO[c + 1]; k++) {
        var h = WGH[k], a = wgNear(i, j, h, 0.7), b = wgNear(i + 1, j, h, 0.7), cc = wgNear(i, j + 1, h, 0.7), d = wgNear(i + 1, j + 1, h, 0.7);
        if (a !== null && b !== null && cc !== null && d !== null) out.push(a * (1 - ti) * (1 - tj) + b * ti * (1 - tj) + cc * (1 - ti) * tj + d * ti * tj);
        else out.push(h);
      }
      return out;
    }
    K.SURF.push({ bb: [WG.x0, WG.y0, WG.x0 + WG.s * (WG.nx - 1), WG.y0 + WG.s * (WG.ny - 1)], h: wgAt });
    // 2026-12-14 ノブさん「少しでも止まるような形にしちゃダメ」: 床の表に 1m ほどの すき間がある道(壁ぞいに下りる道の段の切れ目など)を、
    //   前後の床の高さで なだらかにつなぐ。道の中心線を 0.25m ずつ見て、床がない所だけ うめる(床がある所は さわらない)
    var GAPS = [];
    (KEI.walk && KEI.walk.paths || []).forEach(function (pp) {
      if (pp.walk === false) return;
      var A = pp.p[0], B = pp.p[1], L = Math.hypot(B[0] - A[0], B[1] - A[1]); if (L < 0.5) return;
      var n = Math.ceil(L / 0.25), hs = [], miss = 0;
      for (var i = 0; i <= n; i++) {
        var t = i / n, x = A[0] + (B[0] - A[0]) * t, y = A[1] + (B[1] - A[1]) * t, z = A[2] + (B[2] - A[2]) * t, a = wgAt(x, y), h = null;
        if (a) for (var k = 0; k < a.length; k++) if (Math.abs(a[k] - z) < 1.6 && (h === null || Math.abs(a[k] - z) < Math.abs(h - z))) h = a[k];
        hs.push(h); if (h === null) miss++;
      }
      if (!miss || miss === hs.length) return;
      for (i = 0; i <= n; i++) if (hs[i] === null) {
        var i0 = i - 1; while (i0 >= 0 && hs[i0] === null) i0--;
        var i1 = i + 1; while (i1 <= n && hs[i1] === null) i1++;
        var h0 = i0 >= 0 ? hs[i0] : null, h1 = i1 <= n ? hs[i1] : null;
        if (h0 === null && h1 === null) continue;
        if (h0 === null || h1 === null) continue;          // 道のはし(行き止まり)は うめない
        if (i1 - i0 > 24) continue;                         // 6m 以上 床がない所は 本当に ない(うめない)
        for (var j = i0 + 1; j < i1; j++) hs[j] = h0 + (h1 - h0) * (j - i0) / (i1 - i0), hs[j] = { v: hs[j] };
        i = i1;
      }
      var fill = []; for (i = 0; i <= n; i++) if (hs[i] && typeof hs[i] === 'object') fill.push([i / n, hs[i].v]);
      if (fill.length) GAPS.push({ A: A, B: B, L: L, w: Math.max(1.2, (pp.w || 3) / 2 - 0.4), f: fill, n: n });
    });
    if (GAPS.length) K.SURF.push({ bb: [WG.x0, WG.y0, WG.x0 + WG.s * (WG.nx - 1), WG.y0 + WG.s * (WG.ny - 1)], h: function (x, y) {
      var out = null;
      for (var q = 0; q < GAPS.length; q++) {
        var G = GAPS[q], vx = G.B[0] - G.A[0], vy = G.B[1] - G.A[1], t = ((x - G.A[0]) * vx + (y - G.A[1]) * vy) / (G.L * G.L);
        if (t < -0.02 || t > 1.02) continue;
        if (Math.abs(-(x - G.A[0]) * vy + (y - G.A[1]) * vx) / G.L > G.w) continue;
        for (var k = 0; k < G.f.length; k++) if (Math.abs(G.f[k][0] - t) <= 0.6 / G.n + 0.5 / G.L) { (out = out || []).push(G.f[k][1]); break; }
      }
      return out;
    } });
    EIGA_GAPS = GAPS.length;
    // 大広間の床(2026-12-04 歩いて回れる自然の地形: うねり・段々の池・岩山。高さは chika_make.py が作った表)
    var HL = HALL.local, HG = HALL.hg, HGD = (function () { var b = atob(HG.cm), n = b.length >> 1, a = new Int16Array(n); for (var i = 0; i < n; i++) { var v = b.charCodeAt(i * 2) | (b.charCodeAt(i * 2 + 1) << 8); a[i] = v > 32767 ? v - 65536 : v; } return a; })();
    function hgAt(la, lb) {
      var fa = clamp((la - HG.a0) / HG.step, 0, HG.na - 1.001), fb = clamp((lb - HG.b0) / HG.step, 0, HG.nb - 1.001), i = Math.floor(fa), j = Math.floor(fb), ta = fa - i, tb = fb - j, NB = HG.nb;
      return (HGD[i * NB + j] * (1 - ta) * (1 - tb) + HGD[(i + 1) * NB + j] * ta * (1 - tb) + HGD[i * NB + j + 1] * (1 - ta) * tb + HGD[(i + 1) * NB + j + 1] * ta * tb) / 100;
    }
    function hallFloor(x, y) {
      var l = Lc(x, y);
      if (KEI.izumi && Math.hypot(l[0] - KEI.izumi.local[0], l[1] - KEI.izumi.local[1]) < KEI.izumi.r + 0.3) return null;   // 光の泉の中
      return HF + hgAt(l[0], l[1]);
    }
    (function () {
      var pts = [], rA = HALL.ra - HALL.walkR, rB = HALL.rb - HALL.walkR;
      for (var i = 0; i < 48; i++) { var t = i / 48 * TAU, p = P(HL[0] + rA * Math.cos(t), HL[1] + rB * Math.sin(t)); pts.push(p); }
      // 床は 床の表(上)が答える。ここでは 柱と石筍の森を ふさぐだけ
      HALL.cols.forEach(function (c) { var bp = []; for (var i = 0; i < 12; i++) { var a = i / 12 * TAU, r = c[4] * (1 + c[5] * 0.9) + 0.4; bp.push([c[0] + Math.cos(a) * r, c[1] + Math.sin(a) * r]); } K.blockPoly(bp, HF - 1, HF + 30); });
      // 2026-12-06 滝の根もと(段々の池の いちばん上の 壁ぎわ)に 目の高さが 岩の中に入る 小さな所があり、そこから 外が見えた → ふさぐ
      [[-662.6, 178.5, -3.1, 1.0]].forEach(function (q) { var bp = []; for (var i = 0; i < 10; i++) { var a = i / 10 * TAU; bp.push([q[0] + Math.cos(a) * q[3], q[1] + Math.sin(a) * q[3]]); } K.blockPoly(bp, q[2] - 1.5, q[2] + 2.5); });
      (HALL.forest ? HALL.forest.list : []).forEach(function (f) { var bp = []; for (var i = 0; i < 10; i++) { var a = i / 10 * TAU, r = f[4] * 1.25 + 0.25; bp.push([f[0] + Math.cos(a) * r, f[1] + Math.sin(a) * r]); } K.blockPoly(bp, f[2] - 1, f[2] + f[3]); });
    })();

    // ================= 飾り(木・石) =================
    var deco = new Geo(), wood = new Geo(), stone = new Geo(), outW = new Geo(), TERW = [];
    var LIME = [hex('#8a7a60'), hex('#7c6c54'), hex('#958468'), hex('#6f6150')];
    var oldW = [hex('#6b4e36'), hex('#5a4030'), hex('#7a5a40')];
    // 入口(2026-12-04 作り直し): 岩を彫った石の大門。円柱・アーチ・かなめ石・銘板・鉄の扉・ランタン・石だたみ
    var FA = -8.4, rotIn = Math.atan2(-uy, -ux), GATE = { a: 6.2 };
    (function () {
      var g = outW, A0 = GATE.a, ST = [hex('#968871'), hex('#887b65'), hex('#a3957d'), hex('#7c705c')], DK = hex('#5a5044');
      var LB = function (a, b, z0, z1, da, db, col) { var p = P(a, b); K.bx(g, p[0], p[1], z0, z1, da, db, rotIn, col); };
      var r2 = K.rnd(4242);
      // 石の壁(切り石を ずらして積む)。まん中にアーチの口
      var Rr = 2.45, zs = Z + 2.3;       // アーチの半径と 起点の高さ
      for (var row = 0; row < 11; row++) {
        var z0 = Z - 0.4 + row * 0.82, z1 = z0 + 0.8, off = (row % 2) * 0.6;
        for (var bb = -7.0 + off; bb < 7.0; bb += 1.2) {
          var b0 = Math.max(-7.0, bb), b1 = Math.min(7.0, bb + 1.18), bc = (b0 + b1) / 2, zc = (z0 + z1) / 2;
          var inArch = Math.abs(bc) < Rr + 0.15 && (zc < zs || Math.hypot(bc, zc - zs) < Rr + 0.15);
          if (inArch) continue;
          var dep = 1.6 + r2() * 0.25;
          LB(A0 + dep / 2 - r2() * 0.08, bc, z0, z1 - 0.04, dep, b1 - b0 - 0.05, ST[Math.floor(r2() * 4)]);
        }
      }
      // アーチの石(くさび石)と かなめ石
      var NV = 13;
      for (var i = 0; i < NV; i++) {
        var t0 = Math.PI * i / NV, t1 = Math.PI * (i + 1) / NV, tm = (t0 + t1) / 2, rm = Rr + 0.45;
        var bcx = Math.cos(tm) * rm, zc2 = zs + Math.sin(tm) * rm, key = i === (NV - 1) / 2;
        var w = (key ? 1.25 : 1.0) * 2 * rm * Math.sin(Math.PI / NV / 2) + 0.1;
        LB(A0 - 0.18, bcx, zc2 - (key ? 0.62 : 0.48), zc2 + (key ? 0.72 : 0.48), 0.5, w, key ? hex('#d6cbb2') : ST[i % 3]);
      }
      [-1, 1].forEach(function (sd) { for (var zz = Z - 0.4; zz < zs; zz += 0.75) LB(A0 - 0.12, sd * (Rr + 0.42), zz, zz + 0.72, 0.4, 0.8, ST[(zz * 7 | 0) % 4]); });
      // アーチの奥: 石を組んだ なめらかな トンネル(岩の ぎざぎざを かくす。奥ほど暗い)
      (function () {
        var mas = K.srgb(K.canvasTex(256, 256, function (c, W_, H_) {
          c.fillStyle = '#5e5242'; c.fillRect(0, 0, W_, H_); var rw = 32;
          for (var y = 0; y < H_; y += rw) { var off = (y / rw) % 2 ? 24 : 0; for (var x = -48 + off; x < W_; x += 48) { var l = 70 + Math.random() * 30; c.fillStyle = 'rgb(' + (l + 22 | 0) + ',' + (l + 10 | 0) + ',' + (l - 6 | 0) + ')'; c.fillRect(x + 2, y + 2, 44, rw - 4); } }
        }, true));
        mas.wrapS = mas.wrapT = THREE.RepeatWrapping;
        var NA = 26, NL = 8, LEN = 5.2, pos = [], uv = [], col = [], idx = [], ri = Rr + 0.02;
        var prof = [];      // 横の形: 左の壁 → アーチ → 右の壁
        prof.push([-ri, Z - 0.7]); for (var i = 0; i <= NA; i++) { var t = Math.PI * (1 - i / NA); prof.push([Math.cos(t) * ri, zs + Math.sin(t) * ri]); } prof.push([ri, Z - 0.7]);
        var plen = [0]; for (i = 1; i < prof.length; i++) plen.push(plen[i - 1] + Math.hypot(prof[i][0] - prof[i - 1][0], prof[i][1] - prof[i - 1][1]));
        for (var j = 0; j <= NL; j++) {
          var aa = A0 - 0.25 + LEN * j / NL, dz = aa > 7 ? (aa - 7) * 3 / 11 : 0, sh = Math.max(0.1, 1 - j / NL * 0.9);
          for (i = 0; i < prof.length; i++) { var bz = prof[i][1] - (i === 0 || i === prof.length - 1 ? dz : 0), q = P(aa, prof[i][0]); pos.push(q[0], bz, -q[1]); uv.push(plen[i] / 1.6, (aa - A0) / 1.6); col.push(sh, sh * 0.96, sh * 0.9); }
        }
        var NP = prof.length;
        for (j = 0; j < NL; j++) for (i = 0; i < NP - 1; i++) { var a = j * NP + i, b = a + 1, c2 = a + NP, d = c2 + 1; idx.push(a, c2, b, b, c2, d); }
        var g2 = new THREE.BufferGeometry(); g2.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g2.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g2.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g2.setIndex(idx); g2.computeVertexNormals();
        var vm = new THREE.Mesh(g2, new THREE.MeshLambertMaterial({ map: mas, vertexColors: true, side: THREE.DoubleSide })); vm.receiveShadow = true; scene.add(vm);
      })();
      // 円柱(みぞ付き)・台座・柱頭
      [-1, 1].forEach(function (sd) {
        var bcol = sd * 4.25, ac = A0 - 0.85;
        LB(ac, bcol, Z - 0.3, Z + 0.9, 1.6, 1.6, DK); LB(ac, bcol, Z + 0.9, Z + 1.15, 1.35, 1.35, ST[2]);
        var cp = P(ac, bcol), cyl = new THREE.CylinderGeometry(0.52, 0.6, 6.3, 20, 1), pz = cyl.attributes.position;
        for (var v = 0; v < pz.count; v++) { var an = Math.atan2(pz.getZ(v), pz.getX(v)), fl = 1 - 0.07 * Math.pow(Math.abs(Math.cos(an * 10)), 3); pz.setX(v, pz.getX(v) * fl); pz.setZ(v, pz.getZ(v) * fl); }
        cyl.computeVertexNormals(); var cm = new THREE.Mesh(cyl, K.lam({ color: 0xaa9e84 })); cm.position.set(cp[0], Z + 1.15 + 3.15, -cp[1]); cm.castShadow = true; cm.receiveShadow = true; scene.add(cm);
        LB(ac, bcol, Z + 7.45, Z + 7.75, 1.25, 1.25, ST[1]); LB(ac, bcol, Z + 7.75, Z + 8.1, 1.55, 1.55, ST[2]);
      });
      // 横の梁(エンタブラチュア)・軒
      LB(A0 - 0.6, 0, Z + 8.1, Z + 9.5, 1.5, 10.9, ST[0]); LB(A0 - 0.75, 0, Z + 9.5, Z + 9.95, 1.8, 11.6, ST[2]); LB(A0 - 0.55, 0, Z + 9.95, Z + 10.6, 1.4, 8.0, ST[1]);
      for (var dt = -5.2; dt <= 5.2; dt += 0.65) LB(A0 - 1.42, dt, Z + 9.32, Z + 9.5, 0.2, 0.3, ST[3]);       // 歯のような飾り
      // 銘板(金の文字)
      var plate = K.srgb(K.canvasTex(1024, 192, function (c, W_, H_) {
        var gr = c.createLinearGradient(0, 0, 0, H_); gr.addColorStop(0, '#3a2c1e'); gr.addColorStop(1, '#241a10'); c.fillStyle = gr; c.fillRect(0, 0, W_, H_);
        c.strokeStyle = '#c8a050'; c.lineWidth = 6; c.strokeRect(10, 10, W_ - 20, H_ - 20);
        c.fillStyle = '#e8c878'; c.textAlign = 'center'; c.textBaseline = 'middle';
        c.font = '600 64px Didot, "Times New Roman", serif'; c.fillText('OBRA  ETERNA', W_ / 2, H_ * 0.38);
        c.font = '34px "Hiragino Mincho ProN", serif'; c.fillText('── 地底劇場 ・ 鍾乳洞 ──', W_ / 2, H_ * 0.76);
      }, false));
      var pp = P(A0 - 1.37, 0), pm = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.25), new THREE.MeshLambertMaterial({ map: plate, emissive: 0x2a1c08 }));
      pm.position.set(pp[0], Z + 8.8, -pp[1]); var fc = P(A0 - 8, 0); pm.lookAt(new THREE.Vector3(fc[0], Z + 8.8, -fc[1])); scene.add(pm);
      // かなめ石の ∞ の印
      var inf = K.srgb(K.canvasTex(128, 128, function (c, W_, H_) { c.fillStyle = '#d6cbb2'; c.fillRect(0, 0, W_, H_); c.strokeStyle = '#8a7a5a'; c.lineWidth = 9; c.font = 'bold 96px serif'; c.fillStyle = '#7a6a4a'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('∞', W_ / 2, H_ / 2 + 4); }, false));
      var kp = P(A0 - 0.45, 0), km = new THREE.Mesh(new THREE.PlaneGeometry(0.85, 0.85), new THREE.MeshLambertMaterial({ map: inf })); km.position.set(kp[0], zs + Rr + 0.5, -kp[1]); km.lookAt(new THREE.Vector3(fc[0], zs + Rr + 0.5, -fc[1])); scene.add(km);
      // 鉄の扉(内がわに開いて 壁ぞいに)
      var IR = hex('#1e1c1a');
      [-1, 1].forEach(function (sd) {
        for (var k = 0; k <= 8; k++) { var u = k / 8 * 2.3, h = 3.6 + 0.5 * Math.sin(k / 8 * Math.PI); LB(A0 + 0.2 + u, sd * 2.25, Z, Z + h, 0.07, 0.07, IR); }
        [0.3, 1.8, 3.3].forEach(function (zz) { LB(A0 + 0.2 + 1.15, sd * 2.25, Z + zz, Z + zz + 0.09, 2.35, 0.08, IR); });
      });
      // 石だたみの前庭と 低い石の手すり
      for (var aa = -13; aa < A0 + 0.2; aa += 1.1) for (var b2 = (aa > 1 ? -7.2 : -5.2); b2 < (aa > 1 ? 7.2 : 5.2); b2 += 1.05) {
        var cc = ST[Math.floor(r2() * 4)]; LB(aa + 0.55 + (r2() - 0.5) * 0.1, b2 + 0.52, Z - 0.3, Z + 0.035 + r2() * 0.02, 1.04, 1.0, cc);
      }
      [-1, 1].forEach(function (sd) {
        for (var a3 = -12.5; a3 < A0 - 1.6; a3 += 2.2) { LB(a3 + 1.1, sd * 5.9, Z - 0.3, Z + 0.75, 2.15, 0.55, ST[1]); LB(a3 + 1.1, sd * 5.9, Z + 0.75, Z + 0.92, 2.2, 0.68, ST[2]); }
      });
    })();
    K.addMesh(outW, K.lam({ vertexColors: true }));
    K.surfPoly([P(1.0, -5.0), P(GATE.a - 0.2, -5.0), P(GATE.a - 0.2, 5.0), P(1.0, 5.0)], Z + 0.04);      // 前庭(穴のあいた所)も歩ける
    function signTex(w, h, bg, fg, line1, line2, font1) {
      return K.srgb(K.canvasTex(w, h, function (g, W_, H_) {
        g.fillStyle = bg; g.fillRect(0, 0, W_, H_); g.strokeStyle = fg; g.lineWidth = Math.max(4, H_ / 20); g.strokeRect(6, 6, W_ - 12, H_ - 12);
        g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; g.font = font1 || ('bold ' + Math.round(H_ * 0.36) + 'px "Hiragino Mincho ProN", serif');
        g.fillText(line1, W_ / 2, line2 ? H_ * 0.4 : H_ / 2);
        if (line2) { g.font = Math.round(H_ * 0.18) + 'px "Hiragino Sans", sans-serif'; g.fillText(line2, W_ / 2, H_ * 0.76); }
      }, false));
    }
    var signMats = [];
    function signAt(x, y, z, faceX, faceY, w, h, tex, lit) {      // face: 看板が向く先
      var m = new THREE.MeshBasicMaterial({ map: tex, color: 0xffffff, fog: false }); m.toneMapped = false; signMats.push([m, lit]);
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); pl.position.set(x, z, -y); pl.lookAt(new THREE.Vector3(faceX, z, -faceY)); group.add(pl); return pl;
    }
    // 前庭の立て札(案内)
    (function () { var sp0 = P(-11.5, 4.3), outP = P(-20, 4.3), pg = new Geo(); K.bx(pg, sp0[0], sp0[1], Z, Z + 1.3, 0.14, 0.14, 0, oldW[0]); K.addMesh(pg, K.lam({ vertexColors: true }));
      var sg = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 0.75), new THREE.MeshLambertMaterial({ map: signTex(440, 150, '#3e2c1e', '#f0dcb0', '地底劇場 ・ 鍾乳洞', '映画館 ・ 大空洞 ・ 天空の石橋 ・ 巨大水晶の間 ・ お店') }));
      sg.position.set(sp0[0], Z + 1.65, -sp0[1]); sg.lookAt(new THREE.Vector3(outP[0], Z + 1.65, -outP[1])); scene.add(sg); })();

    // 入口の石段(段の長さも高さも ばらばら)
    KEI.edges.forEach(function (e) {
      if (e.t !== 'stair') return;
      var A = e.a, B = e.b, L = Math.hypot(B[0] - A[0], B[1] - A[1]), d = [(B[0] - A[0]) / L, (B[1] - A[1]) / L], rot = Math.atan2(d[1], d[0]), s = 0;
      if (Math.abs(B[2] - A[2]) < 0.3) return;
      while (s < L - 0.3) {
        var run = 0.7 + rr() * 1.1, t = Math.min(1, (s + run) / L), zt = lerp(A[2], B[2], (s + run * 0.5) / L), c = [A[0] + d[0] * (s + run / 2) + (rr() - 0.5) * 0.4 * -d[1], A[1] + d[1] * (s + run / 2) + (rr() - 0.5) * 0.4 * d[0]];
        K.bx(stone, c[0], c[1], zt - 0.6, zt + 0.03, run + 0.25, 2.4 + rr() * 0.9, rot + (rr() - 0.5) * 0.3, LIME[Math.floor(rr() * 4)], { top: true });
        s += run;
      }
    });

    // ---------- 箱(映画館・お店) ----------
    function makeBox(s) {
      var c = s.c, rot = s.rot, ca = Math.cos(rot), sa = Math.sin(rot);
      var b = { c: c, w: s.w, d: s.d, z: s.z, h: s.h, rot: rot };
      b.Wp = function (la, lb) { return [c[0] + ca * la - sa * lb, c[1] + sa * la + ca * lb]; };
      b.W = function (la, lb, zz) { var p = b.Wp(la, lb); return V(p[0], p[1], zz); };
      b.local = function (x, y) { var dx = x - c[0], dy = y - c[1]; return [dx * ca + dy * sa, -dx * sa + dy * ca]; };
      b.inside = function (x, y, zz) { var l = b.local(x, y); return Math.abs(l[0]) < b.d / 2 - 0.15 && Math.abs(l[1]) < b.w / 2 - 0.15 && zz > b.z - 0.1 && zz < b.z + b.h - 0.1; };
      return b;
    }
    function buildBoxIn(geo, v, cols, door) {     // 内がわ(1m ごと)。手前の面(la = -d/2)は入口の穴をあける
      var w = v.w, d = v.d, z = v.z, h = v.h;
      function face(f, col, isFront) {
        for (var i = 0; i < f.nu; i++) for (var j = 0; j < f.nv; j++) {
          var a = f.at(i, j), b = f.at(i + 1, j), cc = f.at(i + 1, j + 1), dd = f.at(i, j + 1);
          if (isFront && door) { var mlb = f.lb(i + 0.5), mz = z + (j + 0.5) * h / f.nv; if (Math.abs(mlb) < door.w / 2 && mz < z + door.h) continue; }
          geo.quad(a, b, cc, dd, [i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1], typeof col === 'function' ? col(i, j) : col);
        }
      }
      var nu = Math.ceil(w), nd = Math.ceil(d), nh = Math.ceil(h);
      face({ nu: nd, nv: nh, at: function (u, vv) { return v.W(-d / 2 + u * d / nd, -w / 2, z + vv * h / nh); } }, cols.wall);
      face({ nu: nd, nv: nh, at: function (u, vv) { return v.W(d / 2 - u * d / nd, w / 2, z + vv * h / nh); } }, cols.wall);
      face({ nu: nu, nv: nh, at: function (u, vv) { return v.W(-d / 2, w / 2 - u * w / nu, z + vv * h / nh); }, lb: function (u) { return w / 2 - u * w / nu; } }, cols.back, true);
      face({ nu: nu, nv: nh, at: function (u, vv) { return v.W(d / 2, -w / 2 + u * w / nu, z + vv * h / nh); } }, cols.front);
      face({ nu: nd, nv: nu, at: function (u, vv) { return v.W(-d / 2 + u * d / nd, -w / 2 + vv * w / nu, z); } }, cols.floor);
      face({ nu: nd, nv: nu, at: function (u, vv) { return v.W(-d / 2 + u * d / nd, w / 2 - vv * w / nu, z + h); } }, cols.ceil);
    }

    // ---------- 3つの映画館(2026-12-04 本物の映画館らしく: 椅子・幕・暗くなる明かり・画面の光・本物の動画) ----------
    var screens = [], DEFER = [];
    var FILMS = {
      wa: { src: 'eiga/kokorojoto.mp4', title: '心上等', sub: '三味線ライブ MV', len: '3分', poster: 'eiga/poster_wa.jpg' },
      yo: { src: 'eiga/omochabako.mp4', title: 'ひみつのおもちゃ箱', sub: 'ハロウィンの MV', len: '1分28秒', poster: 'eiga/poster_yo.jpg' },
      mirai: { src: 'eiga/obertura.mp4', title: 'OBERTURA ── 序曲', sub: 'オブラ・エテルナ 第一楽章', len: '3分37秒', poster: 'eiga/poster_mirai.jpg' }
    };
    function screenMat(kind) {
      var u = { t: { value: 0 }, k: { value: kind === 'wa' ? 0 : (kind === 'yo' ? 1 : 2) } };
      screens.push(u);
      var m = new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
        fragmentShader: 'uniform float t; uniform float k; varying vec2 vU;' +
          'void main(){ vec2 p = vU; float tt = t*0.12; vec3 sky = mix(vec3(0.98,0.62,0.36), vec3(0.22,0.32,0.62), p.y);' +
          ' if (k > 1.5) sky = mix(vec3(0.05,0.02,0.15), vec3(0.2,0.05,0.4), p.y) + 0.25*vec3(0.5+0.5*sin(p.x*12.0+tt*8.0), 0.3, 0.5+0.5*cos(p.y*9.0-tt*6.0));' +
          ' if (k < 0.5) sky = mix(vec3(0.95,0.85,0.75), vec3(0.6,0.7,0.85), p.y);' +
          ' float sun = smoothstep(0.12, 0.1, distance(p, vec2(0.5+0.2*sin(tt), 0.45+0.1*cos(tt*0.7))));' +
          ' float sea = step(p.y, 0.32 + 0.015*sin(p.x*30.0 + tt*20.0));' +
          ' vec3 c = sky + sun*vec3(1.0,0.9,0.6); c = mix(c, vec3(0.1,0.35,0.5) + 0.08*sin(p.x*60.0+tt*30.0), sea);' +
          ' float vig = smoothstep(0.75, 0.35, distance(p, vec2(0.5)));' +
          ' gl_FragColor = vec4(c*(0.35+0.3*vig), 1.0); }' });
      m.fog = false; return m;
    }
    // 椅子の形(ひとつ分。座面・背もたれ・ひじ掛け)。種類で色と形を変える
    function chairGeo(k) {
      // 2026-12-06 細かく描き直し: 前は 箱を4つ(四角い椅子)。いまは まるい ふちの クッション・後ろへ そった背もたれ・ひじ掛けの まるい先・金の ふち(洋)
      var cu = k === 'wa' ? hex('#a8282a') : (k === 'yo' ? hex('#8e1420') : hex('#e8eaf0')), fr = k === 'wa' ? hex('#3a2416') : (k === 'yo' ? hex('#c09040') : hex('#6a7080'));
      var cu2 = [cu[0] * 0.78, cu[1] * 0.78, cu[2] * 0.78];
      function soft(w, h, d, x, y, z, rnd, tilt) {      // まるい ふちの箱(はこの角を 半径 rnd で まるめる)
        var sg = rnd > 0.045 ? 3 : 2, g = new THREE.BoxGeometry(w, h, d, sg, 2, sg), p = g.attributes.position, hx = w / 2, hy = h / 2, hz = d / 2;
        for (var i = 0; i < p.count; i++) {
          var X = p.getX(i), Y = p.getY(i), Z = p.getZ(i), cx = Math.max(-hx + rnd, Math.min(hx - rnd, X)), cy = Math.max(-hy + rnd, Math.min(hy - rnd, Y)), cz = Math.max(-hz + rnd, Math.min(hz - rnd, Z));
          var dx = X - cx, dy = Y - cy, dz = Z - cz, L = Math.hypot(dx, dy, dz);
          if (L > 1e-6) { p.setXYZ(i, cx + dx / L * rnd, cy + dy / L * rnd, cz + dz / L * rnd); }
        }
        if (tilt) g.rotateZ(tilt);
        g.translate(x, y, z); return g;
      }
      // 向き: x が前(画面がわ)のマイナス = 背もたれは -x。y が上。z が よこ
      var L = [];
      L.push([soft(0.46, 0.4, 0.46, 0.0, 0.2, 0, 0.04), fr]);                         // 脚の台
      L.push([soft(0.54, 0.14, 0.54, 0.03, 0.48, 0, 0.06), cu]);                      // 座面(クッション)
      L.push([soft(0.13, 0.66, 0.54, -0.27, 0.84, 0, 0.06, 0.12), cu]);               // 背もたれ(少し後ろへ)
      L.push([soft(0.05, 0.5, 0.42, -0.2, 0.86, 0, 0.02, 0.12), cu2]);                // 背もたれの まん中の すじ
      [-1, 1].forEach(function (sd) {
        L.push([soft(0.44, 0.06, 0.07, -0.02, 0.69, sd * 0.31, 0.025), fr]);          // ひじ掛け
        L.push([soft(0.07, 0.26, 0.06, -0.02, 0.55, sd * 0.31, 0.02), fr]);
      });
      if (k === 'yo') L.push([soft(0.16, 0.07, 0.6, -0.32, 1.17, 0, 0.03, 0.12), fr]);
      if (k === 'mirai') L.push([soft(0.15, 0.1, 0.5, -0.31, 1.1, 0, 0.04, 0.12), hex('#9fe8ff')]);
      var bg = mergeGeos(L); bg.deleteAttribute('color'); return bg;      // three の向き(x=前うしろ・y=上・z=よこ)は 前の K.bx の椅子と同じ
    }
    var ROOMS = [], scrL = [];
    KEI.theaters.forEach(function (T) {
      var b = makeBox(T), k = T.kind, R = { name: T.name, sub: T.sub, kind: k, box: b, film: FILMS[k], T: T }; ROOMS.push(R);
      var tu = Object.assign({}, U, { uHouse: { value: 1.0 }, uScr: { value: new THREE.Color(0, 0, 0) }, uScrP: { value: new THREE.Vector3() } });
      R.u = tu; R.mat = rockMat({ uniforms: tu, theater: true, side: THREE.DoubleSide });
      var tg = new Geo(), cols, ZF = T.z, ROT = b.rot;
      var tat = function (i, j) { return (i + j) % 2 ? hex('#a9a26c') : hex('#b8ad78'); };
      if (k === 'wa') cols = { wall: function (i, j) { return j < 2 ? hex('#4a3324') : ((i % 2) ? hex('#f3e6c4') : hex('#3e2a1e')); }, back: hex('#3e2a1e'), front: hex('#2a1c14'), floor: tat, ceil: function (i, j) { return (i % 3 === 0 || j % 3 === 0) ? hex('#3a2618') : hex('#6a4a32'); } };
      else if (k === 'yo') cols = { wall: function (i, j) { return (i % 4 === 0) ? hex('#c99a3e') : (j < 2 ? hex('#5a1018') : hex('#8e1c26')); }, back: hex('#6a141c'), front: hex('#2a0a0e'), floor: hex('#7a1820'), ceil: function (i, j) { return ((i + j) % 4 === 0) ? hex('#d8b060') : hex('#5a1820'); } };
      else cols = { wall: function (i, j) { return (i % 3 === 0) ? hex('#f4f4f6') : hex('#1a1c22'); }, back: hex('#101216'), front: hex('#06070a'), floor: function (i, j) { return (i % 6 === 0) ? hex('#2a2e38') : hex('#14161c'); }, ceil: function (i, j) { return (j % 3 === 0) ? hex('#e8eaf0') : hex('#0e1014'); } };
      buildBoxIn(tg, b, cols, { w: 3.2, h: 3.9 });
      var scW = k === 'mirai' ? 16 : 13.6, scH = k === 'mirai' ? 6.6 : 5.9, scZ = ZF + 1.7 + scH / 2;
      var sc = new THREE.Mesh(new THREE.PlaneGeometry(scW, scH, k === 'mirai' ? 16 : 1, 1), screenMat(k));
      if (k === 'mirai') { var pa = sc.geometry.attributes.position; for (var i = 0; i < pa.count; i++) { var xx = pa.getX(i); pa.setZ(i, -Math.pow(xx / (scW / 2), 2) * 1.6); } pa.needsUpdate = true; }
      var cp = b.W(10.85, 0, scZ); sc.position.copy(cp); sc.lookAt(b.W(0, 0, scZ)); group.add(sc);
      R.screen = sc; R.scW = scW; R.scH = scH; R.idleMat = sc.material;
      tu.uScrP.value.copy(b.W(9.5, 0, scZ));
      var sp_ = b.Wp(10.5, 0); scrL.push([sp_[0], sp_[1], ZF + 4]);
      // 画面のふち(黒い幕)と 舞台
      var fr = function (la, lb, z0, z1, w, d, col) { var p = b.Wp(la, lb); K.bx(tg, p[0], p[1], z0, z1, w, d, ROT, col); };
      fr(10.95, 0, ZF + 1.7 - 0.25, ZF + 1.7, 0.1, scW + 0.6, hex('#050505')); fr(10.95, 0, scZ + scH / 2, scZ + scH / 2 + 0.25, 0.1, scW + 0.6, hex('#050505'));
      fr(10.95, -scW / 2 - 0.2, ZF + 1.45, scZ + scH / 2 + 0.25, 0.1, 0.4, hex('#050505')); fr(10.95, scW / 2 + 0.2, ZF + 1.45, scZ + scH / 2 + 0.25, 0.1, 0.4, hex('#050505'));
      fr(9.8, 0, ZF, ZF + 0.85, 2.3, 18.6, k === 'mirai' ? hex('#1c2028') : hex('#3a2616'));       // 舞台
      // 客席: 後ろほど高い段(段の上に椅子)。左右のかたまりの間が通路
      var rows = 9, chairs = [], rowLa = function (r) { return 4.2 - r * 1.42; };
      for (var r = 0; r < rows; r++) {
        var la = rowLa(r), zr = ZF + r * 0.2;
        [-1, 1].forEach(function (sd) {
          var mid = b.Wp(la - 0.1, sd * 4.85); if (r > 0) K.bx(tg, mid[0], mid[1], ZF, zr, 1.42, 7.3, ROT, k === 'wa' ? hex('#5a3a24') : (k === 'yo' ? hex('#5e1018') : hex('#1a1d24')));
          for (var c = 0; c < 9; c++) { var lb = sd * (1.5 + c * 0.75); chairs.push([b.Wp(la, lb), zr]); }
        });
      }
      [-1, 1].forEach(function (sd) {
        var bp = [b.Wp(rowLa(rows - 1) - 0.8, sd * 1.15), b.Wp(rowLa(0) + 0.5, sd * 1.15), b.Wp(rowLa(0) + 0.5, sd * 8.7), b.Wp(rowLa(rows - 1) - 0.8, sd * 8.7)];
        K.blockPoly(bp, ZF - 0.5, ZF + 3);
      });
      R.seat = { at: b.Wp(rowLa(4), 0), z: ZF, face: b.Wp(10, 0) };
      DEFER.push(function () {
        var cg = chairGeo(k), im = new THREE.InstancedMesh(cg, R.mat, chairs.length);
        chairs.forEach(function (c, i) {
          tmpE.set(0, ROT, 0); tmpQ.setFromEuler(tmpE); tmpS.set(1, 1, 1); tmpP.set(c[0][0], c[1], -c[0][1]); tmpM.compose(tmpP, tmpQ, tmpS); im.setMatrixAt(i, tmpM);
          im.setColorAt(i, tmpC.setRGB(lightAt(c[0][0], c[0][1], c[1] + 0.8) * 0.9, 0.8, 0.5));
        });
        im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; group.add(im);
      });
      // 幕(和=定式幕 黒・柿色・萌黄のたてじま が横へ引かれる / 洋=赤いビロードが左右へ / 未来=光の幕)
      R.curt = [];
      function curtain(lb0, lb1, colf) {
        var g = new Geo(), nx = 26, nz = 6, z0 = ZF + 0.85, z1 = scZ + scH / 2 + 0.9;
        for (var i = 0; i < nx; i++) for (var j = 0; j < nz; j++) {
          var u0 = i / nx, u1 = (i + 1) / nx, f0 = Math.sin(u0 * nx * Math.PI) * 0.18, f1 = Math.sin(u1 * nx * Math.PI) * 0.18;
          var a0 = b.W(10.4 + f0, lerp(lb0, lb1, u0), lerp(z0, z1, j / nz)), a1 = b.W(10.4 + f1, lerp(lb0, lb1, u1), lerp(z0, z1, j / nz));
          var a2 = b.W(10.4 + f1, lerp(lb0, lb1, u1), lerp(z0, z1, (j + 1) / nz)), a3 = b.W(10.4 + f0, lerp(lb0, lb1, u0), lerp(z0, z1, (j + 1) / nz));
          g.quad(a0, a1, a2, a3, [0, 0], [1, 0], [1, 1], [0, 1], colf(u0, j));
        }
        return g;
      }
      if (k === 'wa') {
        var JS = [hex('#141010'), hex('#c8602a'), hex('#2e5a2a')];
        var gw = curtain(-scW / 2 - 0.8, scW / 2 + 0.8, function (u) { return JS[Math.floor(u * 9) % 3]; });
        DEFER.push(function () { var m = toMesh(gw, R.mat, { gain: 0.9 }); R.curt.push({ m: m, dir: 1, w: scW + 1.6 }); });
      } else if (k === 'yo') {
        [-1, 1].forEach(function (sd) {
          var gy = curtain(sd < 0 ? -scW / 2 - 1.0 : 0, sd < 0 ? 0 : scW / 2 + 1.0, function (u, j) { return j === 0 ? hex('#c09040') : hex('#8a0c18'); });
          DEFER.push(function () { var m = toMesh(gy, R.mat, { gain: 0.9 }); R.curt.push({ m: m, dir: sd, w: scW / 2 + 1.0 }); });
        });
        fr(10.3, 0, scZ + scH / 2 + 0.5, scZ + scH / 2 + 1.5, 0.4, scW + 3, hex('#8a0c18')); fr(10.25, 0, scZ + scH / 2 + 0.45, scZ + scH / 2 + 0.6, 0.45, scW + 3, hex('#d8a848'));
      }
      var cnd = function (la, lb, zz, s) { var p = b.Wp(la, lb); addCandle(p[0], p[1], zz, s, 2); };
      if (k === 'wa') {
        fr(10.4, -scW / 2 - 0.9, ZF, ZF + 8, 0.6, 0.8, hex('#3a2618')); fr(10.4, scW / 2 + 0.9, ZF, ZF + 8, 0.6, 0.8, hex('#3a2618')); fr(10.4, 0, ZF + 7.6, ZF + 8.4, 0.6, scW + 2.6, hex('#3a2618'));
        for (var lw = -8; lw <= 6; lw += 3.5) { [-1, 1].forEach(function (sd) { var ap = b.Wp(lw, sd * 9.0); K.bx(tg, ap[0], ap[1], ZF + 2.2, ZF + 3.0, 0.5, 0.5, 0, hex('#f6e8c6')); cnd(lw, sd * 9.0, ZF + 2.35, 1.1); }); }
      } else if (k === 'yo') {
        fr(10.3, -scW / 2 - 1.2, ZF, ZF + 8.6, 0.8, 1.2, hex('#d8b060')); fr(10.3, scW / 2 + 1.2, ZF, ZF + 8.6, 0.8, 1.2, hex('#d8b060'));
        for (var cw = -8; cw <= 6; cw += 3.5) { [-1, 1].forEach(function (sd) { for (var q = -1; q <= 1; q++) cnd(cw, sd * 9.1 + q * 0.22, ZF + 3.0 + Math.abs(q) * -0.18, 0.9); }); }
        [-4, 2].forEach(function (la2) { for (var t = 0; t < 10; t++) { var ch = b.Wp(la2 + Math.cos(t / 10 * TAU) * 1.3, Math.sin(t / 10 * TAU) * 1.3); addCandle(ch[0], ch[1], ZF + 6.9, 0.85, 2); } });
      } else {
        for (var mw = -10; mw <= 8; mw += 1.5) { [-1, 1].forEach(function (sd) { cnd(mw, sd * 9.15, ZF + 0.25, 0.6); }); }
        for (var rb = -9; rb <= 9; rb += 3) { fr(rb, -9.3, ZF, ZF + 8.8, 0.35, 0.35, hex('#f6f6f8')); fr(rb, 9.3, ZF, ZF + 8.8, 0.35, 0.35, hex('#f6f6f8')); }
      }
      // 出口の灯り(緑の非常口のかわりに、小さな行灯)
      DEFER.push(function () { toMesh(tg, R.mat, { gain: 0.85 }); });
      // 通りに向いた看板
      var door = T.door;
      var tex = K.srgb(K.canvasTex(512, 160, function (gg, w, h) {
        gg.fillStyle = k === 'wa' ? '#3a2618' : (k === 'yo' ? '#5a1018' : '#101216'); gg.fillRect(0, 0, w, h);
        gg.strokeStyle = k === 'wa' ? '#e8d4a0' : (k === 'yo' ? '#e2b860' : '#9fe8ff'); gg.lineWidth = 6; gg.strokeRect(8, 8, w - 16, h - 16);
        gg.fillStyle = gg.strokeStyle; gg.textAlign = 'center'; gg.textBaseline = 'middle';
        gg.font = (k === 'wa' ? 'bold 62px "Hiragino Mincho ProN", serif' : (k === 'yo' ? 'bold 50px Didot, serif' : '600 50px "Helvetica Neue", sans-serif')); gg.fillText(T.name, w / 2, h / 2 - 18);
        gg.font = '24px "Hiragino Sans", sans-serif'; gg.fillText('上映中 「' + FILMS[k].title + '」', w / 2, h - 30);
      }, false));
      var st = Lc(door[0], door[1]), sp2 = P(st[0] - 7.2, st[1]);
      R.sign = signAt(sp2[0], sp2[1], ZF + 4.6, sp2[0] + (sp2[0] - door[0]), sp2[1] + (sp2[1] - door[1]), 3.6, 1.12, tex, 1);
      R.mouth = sp2; R.street = P(st[0] - 8.6, st[1]);
      // 入口の門
      [-1, 1].forEach(function (sd) { var pp2 = b.Wp(-b.d / 2 - 0.25, sd * 1.9); K.bx(wood, pp2[0], pp2[1], ZF, ZF + 4.2, 0.35, 0.35, ROT, oldW[0]); });
      var sl2 = b.Wp(-b.d / 2 - 0.6, 0); K.bx(wood, sl2[0], sl2[1], ZF - 1.0, ZF + 0.03, 1.6, 4.2, ROT, oldW[1]);
      var tp = b.Wp(-b.d / 2 - 0.25, 0); K.bx(deco, tp[0], tp[1], ZF + 4.0, ZF + 4.45, 0.4, 4.6, ROT, hex(k === 'wa' ? '#3a2618' : (k === 'yo' ? '#b8902e' : '#e8eaf0')));
    });

    // ---------- お店の箱(2026-12-04 中身のあるお店に。残りは 空き店舗) ----------
    var SHOPS = [], SHOPINFO = {
      lantern: ['ランタン屋「灯(ともしび)」', '手のランタンの色を かえられます', '#3a2410', '#ffd890'],
      candy: ['鉱石あめ屋「きらり」', '宝石のような あめ', '#3a1a3a', '#ffc8f0'],
      chizu: ['地図屋「アリの巣」', '鍾乳洞の地図', '#22301e', '#e8f0c8'],
      popcorn: ['ポップコーン売店', '映画のおともに', '#7a1418', '#fff0c0'],
      museum: ['鉱石と化石の博物館', '地下の たからもの', '#1c2430', '#cfe6ff'],
      cafe: ['地底カフェ「しずく」', 'ひと休み', '#3a2a1c', '#f6e2c0'],
      matoate: ['光の的あて', 'ゲーム ・ 10回 投げられます', '#1a1440', '#c8f0ff'],
      shashin: ['写真館「ひかり」', '記念写真が とれます', '#2a2018', '#f0e0c0'],
      annai: ['案内所', '地底劇場の 地図と案内', '#1e2a36', '#d8ecff']
    };
    var SHOPITEM = [];       // 光る品物(あとで 宝石の材料で描く) [x, y, z, 大きさ, 色r, g, b, 形]
    KEI.shops.forEach(function (S, n) {
      var b = makeBox(S), z = S.z, ROT = b.rot, ty = S.type, info = SHOPINFO[ty];
      var name = info ? info[0] : KEI.boxcfg['名前の札'] + ' ' + '①②③④⑤⑥⑦⑧⑨⑩⑪⑫'.charAt(n), sub = info ? info[1] : KEI.boxcfg['下の札'];
      SHOPS.push({ box: b, name: name, type: ty, sub: sub });
      var plaster = function (i, j) { return j === 0 ? hex('#6a5038') : ((i + j) % 3 ? hex('#e6d6b8') : hex('#dccaa8')); };
      if (ty === 'popcorn') plaster = function (i, j) { return j === 0 ? hex('#5a1010') : (i % 2 ? hex('#c8202a') : hex('#f4ece0')); };
      if (ty === 'matoate') plaster = function (i, j) { return j === 0 ? hex('#141030') : (((i + j) % 2) ? hex('#2a2470') : hex('#1c1850')); };
      if (ty === 'museum') plaster = function (i, j) { return j === 0 ? hex('#1a2028') : hex('#2c3644'); };
      var plank = function (i, j) { return (i % 2) ? hex('#8a6440') : hex('#7a5636'); };
      buildBoxIn(deco, b, { wall: plaster, back: ty === 'matoate' ? hex('#141030') : hex('#d8c6a2'), front: plaster, floor: plank, ceil: function (i, j) { return i % 2 ? hex('#5a4030') : hex('#cbb894'); } }, { w: 2.4, h: 3.0 });
      for (var la = -b.d / 2 + 1; la < b.d / 2; la += 1.6) { var bp = b.Wp(la, 0); K.bx(deco, bp[0], bp[1], z + b.h - 0.35, z + b.h - 0.02, 0.22, b.w - 0.1, ROT, hex('#4e3626')); }
      var fd = -b.d / 2 - 0.12;
      [-1.35, 1.35].forEach(function (lb) { var q = b.Wp(fd, lb); K.bx(wood, q[0], q[1], z, z + 3.25, 0.3, 0.3, ROT, oldW[0]); });
      var q2 = b.Wp(fd, 0); K.bx(wood, q2[0], q2[1], z + 3.0, z + 3.35, 0.32, 3.3, ROT, oldW[1]);
      [-2.7, 2.7].forEach(function (lb) {
        var q = b.Wp(fd, lb); K.bx(wood, q[0], q[1], z + 1.0, z + 1.12, 0.12, 1.5, ROT, oldW[2]); K.bx(wood, q[0], q[1], z + 2.3, z + 2.42, 0.12, 1.5, ROT, oldW[2]);
        for (var m = -1; m <= 1; m++) { var q3 = b.Wp(fd, lb + m * 0.7); K.bx(wood, q3[0], q3[1], z + 1.0, z + 2.42, 0.1, 0.1, ROT, oldW[2]); }
      });
      for (var i = 0; i < Math.ceil(b.w); i++) for (var j = 0; j < Math.ceil(b.h); j++) {
        var lb0 = -b.w / 2 + i * b.w / Math.ceil(b.w), lb1 = lb0 + b.w / Math.ceil(b.w), z0 = z + j * b.h / Math.ceil(b.h), z1 = z0 + b.h / Math.ceil(b.h);
        if (Math.abs((lb0 + lb1) / 2) < 1.2 && (z0 + z1) / 2 < z + 3.0) continue;
        var win = Math.abs(Math.abs((lb0 + lb1) / 2) - 2.7) < 0.75 && (z0 + z1) / 2 > z + 1.0 && (z0 + z1) / 2 < z + 2.4;
        deco.quad(b.W(fd - 0.02, lb1, z0 - (j === 0 ? 0.8 : 0)), b.W(fd - 0.02, lb0, z0 - (j === 0 ? 0.8 : 0)), b.W(fd - 0.02, lb0, z1), b.W(fd - 0.02, lb1, z1), [0, 0], [1, 0], [1, 1], [0, 1], win ? hex(info ? '#ffd090' : '#e8b878') : (j === 0 ? hex('#4e3a2a') : hex('#a89676')));
      }
      var sill = b.Wp(fd - 0.7, 0); K.bx(wood, sill[0], sill[1], z - 1.0, z + 0.03, 1.8, 3.6, ROT, oldW[1]);
      var sg = b.Wp(fd - 0.08, 0), face = b.Wp(fd - 5, 0);
      signAt(sg[0], sg[1], z + 3.8, face[0], face[1], 3.0, 0.82, signTex(400, 110, info ? info[2] : '#3a2a1c', info ? info[3] : '#f0dcb0', name, sub, info ? 'bold 34px "Hiragino Mincho ProN", serif' : null), 1);
      [[b.d / 2 - 0.3, -b.w / 2 + 1.2], [b.d / 2 - 0.3, b.w / 2 - 1.2], [0, -b.w / 2 + 0.3], [0, b.w / 2 - 0.3]].forEach(function (q) {
        var p = b.Wp(q[0], q[1]); addCandle(p[0], p[1], z + 1.9, 1.0, 2); K.bx(wood, p[0], p[1], z + 1.78, z + 1.9, 0.5, 0.5, ROT, oldW[1]);
      });
      // ---- お店ごとの中身 ----
      var D = deco, at = function (la2, lb2) { return b.Wp(la2, lb2); }, box = function (la2, lb2, z0, z1, dl, dw, col) { var p = at(la2, lb2); K.bx(D, p[0], p[1], z0, z1, dl, dw, ROT, col); };
      var counter = function (col) { box(b.d / 2 - 1.6, 0, z, z + 1.0, 0.7, 4.6, col || hex('#6a4a2e')); box(b.d / 2 - 1.6, 0, z + 1.0, z + 1.08, 0.85, 4.8, hex('#8a6a46')); };
      var shelves = function (sd, n) { for (var t = 0; t < n; t++) box(0.3, sd * (b.w / 2 - 0.35), z + 0.7 + t * 0.75, z + 0.76 + t * 0.75, 4.6, 0.55, hex('#5a3e28')); };
      var item = function (la2, lb2, zz, s, c, f) { var p = at(la2, lb2); SHOPITEM.push([p[0], p[1], zz, s, c[0], c[1], c[2], f || 0]); };
      if (ty === 'lantern') {
        counter(); [-1, 1].forEach(function (sd) { shelves(sd, 3); for (var t = 0; t < 3; t++) for (var u = -1.8; u <= 1.8; u += 0.6) { var CL = [[1, 0.6, 0.25], [0.4, 0.7, 1], [0.5, 1, 0.5], [1, 0.45, 0.8], [0.8, 0.5, 1], [1, 0.9, 0.4]][((t * 7 + Math.round(u * 5)) % 6 + 6) % 6]; item(0.3 + u, sd * (b.w / 2 - 0.35), z + 0.78 + t * 0.75, 0.75, CL, 9); } });
      } else if (ty === 'candy') {
        counter(hex('#7a3a5a')); [-1, 1].forEach(function (sd) { shelves(sd, 3); for (var t = 0; t < 3; t++) for (var u = -1.8; u <= 1.8; u += 0.45) { var CL = [[1, 0.4, 0.6], [0.4, 0.9, 1], [1, 0.85, 0.3], [0.6, 1, 0.5], [0.8, 0.5, 1]][(t * 3 + Math.round(u * 7) + 20) % 5]; item(0.3 + u, sd * (b.w / 2 - 0.35), z + 0.78 + t * 0.75, 0.22, CL, 1); } });
        for (var cj = -1.6; cj <= 1.6; cj += 0.8) item(b.d / 2 - 1.6, cj, z + 1.1, 0.3, [1, 0.6, 0.8], 2);
      } else if (ty === 'annai') {
        counter(hex('#3a4a5a')); SHOPS[SHOPS.length - 1].mapWall = { c: at(b.d / 2 - 0.08, 0), z: z + 2.3, face: at(0, 0) };
      } else if (ty === 'chizu') {
        counter(hex('#4a3a24')); shelves(-1, 3); shelves(1, 3);
        for (var t2 = 0; t2 < 3; t2++) for (var u2 = -1.8; u2 <= 1.8; u2 += 0.3) box(0.3 + u2, (b.w / 2 - 0.4), z + 0.78 + t2 * 0.75, z + 0.95 + t2 * 0.75, 0.12, 0.42, [hex('#e8dcb8'), hex('#d8c8a0'), hex('#c8b890')][Math.floor(u2 * 10 + t2) & 1]);
        SHOPS[SHOPS.length - 1].mapWall = { c: at(b.d / 2 - 0.08, 0), z: z + 2.3, face: at(0, 0) };
      } else if (ty === 'popcorn') {
        box(b.d / 2 - 1.8, 0, z, z + 1.0, 1.0, 3.2, hex('#c8202a')); box(b.d / 2 - 1.8, 0, z + 1.0, z + 1.1, 1.1, 3.4, hex('#f0c040'));
        item(b.d / 2 - 1.8, 0, z + 1.1, 1.0, [1, 0.85, 0.4], 3);       // ポップコーンの機械(光る箱)
        for (var pk = -2.4; pk <= 2.4; pk += 0.6) { box(b.d / 2 - 0.45, pk, z + 1.4, z + 1.75, 0.3, 0.3, hex('#f4f0e8')); box(b.d / 2 - 0.45, pk, z + 1.48, z + 1.58, 0.31, 0.31, hex('#d02028')); }
      } else if (ty === 'museum') {
        for (var mc = 0; mc < 3; mc++) [-1, 1].forEach(function (sd) {
          var la3 = -1.8 + mc * 1.9, lb3 = sd * 2.6; box(la3, lb3, z, z + 0.9, 1.1, 1.1, hex('#3a4656'));
          var CL = [[0.6, 0.4, 1], [0.3, 1, 0.8], [1, 0.5, 0.3], [0.4, 0.7, 1], [1, 0.9, 0.5], [1, 0.4, 0.7]][(mc * 2 + (sd > 0 ? 1 : 0))];
          for (var cr = 0; cr < 5; cr++) item(la3 + (cr - 2) * 0.12, lb3 + ((cr * 7) % 3 - 1) * 0.15, z + 0.9, 0.35 + (cr % 3) * 0.12, CL, 4);
        });
        SHOPS[SHOPS.length - 1].fossil = { c: at(b.d / 2 - 0.08, 0), z: z + 2.3, face: at(0, 0) };
      } else if (ty === 'cafe') {
        counter(hex('#5a3a22'));
        [[-1.5, -1.8], [-1.5, 1.8], [1.0, -1.9], [1.0, 1.9]].forEach(function (t) {
          box(t[0], t[1], z, z + 0.72, 0.12, 0.12, hex('#3a2a1c')); box(t[0], t[1], z + 0.72, z + 0.77, 0.9, 0.9, hex('#8a6440'));
          [-1, 1].forEach(function (sd) { box(t[0] + sd * 0.75, t[1], z, z + 0.45, 0.42, 0.42, hex('#6a4a30')); box(t[0] + sd * 0.95, t[1], z + 0.45, z + 1.0, 0.06, 0.42, hex('#6a4a30')); });
          var p = at(t[0], t[1]); addCandle(p[0], p[1], z + 0.77, 0.8, 1);
        });
        for (var cu = -1.6; cu <= 1.6; cu += 0.55) box(b.d / 2 - 1.6, cu, z + 1.08, z + 1.2, 0.1, 0.1, hex('#f4f0e8'));
      } else if (ty === 'matoate') {
        box(-1.2, 0, z, z + 1.0, 0.25, b.w - 0.6, hex('#e0c040'));       // 投げる線の台
        SHOPS[SHOPS.length - 1].targets = { la: b.d / 2 - 0.15, z: z };
      } else if (ty === 'shashin') {
        box(b.d / 2 - 0.15, 0, z + 0.1, z + 3.6, 0.06, 5.6, hex('#3a4a6a'));     // 背景の幕
        box(-0.6, 0, z, z + 1.3, 0.08, 0.08, hex('#2a2018')); box(-0.6, 0, z + 1.3, z + 1.7, 0.55, 0.45, hex('#3a2a1a')); box(-0.25, 0, z + 1.42, z + 1.58, 0.25, 0.2, hex('#1a1a1a'));
        [-1, 1].forEach(function (sd) { for (var fr = 0; fr < 3; fr++) box(-1.5 + fr * 1.5, sd * (b.w / 2 - 0.06), z + 1.7, z + 2.6, 1.1, 0.05, hex('#c8a060')); });
        SHOPS[SHOPS.length - 1].backdrop = { c: at(b.d / 2 - 0.22, 0), z: z + 1.9, face: at(0, 0) };
      }
    });

    // ---------- 大広間: 舞台・客席・祭壇・棚の手すり ----------
    (function () {
      var rotH = HALL.rot;
      // 見晴らし窓の棚: 木の手すり(低い柵とロープ)
      HALL.balc.forEach(function (bc) {
        var W0 = bc.wall, E0 = bc.end, d = [E0[0] - W0[0], E0[1] - W0[1]], L = Math.hypot(d[0], d[1]); d = [d[0] / L, d[1] / L];
        var nr = [-d[1], d[0]], rotB = Math.atan2(d[1], d[0]);
        for (var sd = -1; sd <= 1; sd += 2) for (var m = 0; m <= 4; m++) { var t = m / 4 * (L - 0.4), p = [W0[0] + d[0] * t + nr[0] * sd * 2.0, W0[1] + d[1] * t + nr[1] * sd * 2.0]; K.bx(wood, p[0], p[1], W0[2], W0[2] + 1.05, 0.14, 0.14, rotB, oldW[0]); }
        for (sd = -1; sd <= 1; sd += 2) { var pm = [W0[0] + d[0] * (L - 0.4) / 2 + nr[0] * sd * 2.0, W0[1] + d[1] * (L - 0.4) / 2 + nr[1] * sd * 2.0]; K.bx(wood, pm[0], pm[1], W0[2] + 0.95, W0[2] + 1.05, L - 0.4, 0.1, rotB, oldW[1]); }
        var toBridge = HALL.bridge && HALL.bridge.ends && HALL.bridge.ends.indexOf(bc.at) >= 0;
        if (!toBridge) { var pe = [W0[0] + d[0] * (L - 0.4), W0[1] + d[1] * (L - 0.4)]; K.bx(wood, pe[0], pe[1], W0[2] + 0.95, W0[2] + 1.05, 0.1, 4.0, rotB, oldW[1]); }
      });
      // 段々の池(石灰の白い ふち と 前の面。水面は あとで)
      var TR = HALL.terr;
      if (TR) {
        var tc = TR.c, ax = TR.ax, sp = TR.spread * Math.PI / 180, NA = 30;
        var tl = function (r, ang) { var c = Math.cos(ang), s2 = Math.sin(ang), dx = ax[0] * c - ax[1] * s2, dy = ax[0] * s2 + ax[1] * c; return P(tc[0] + dx * r, tc[1] + dy * r); };
        var WH = [hex('#ece6d6'), hex('#e2dac6'), hex('#f2eee2')], FACE = [hex('#d8cfb8'), hex('#cfc4aa'), hex('#e0d8c4')];
        for (var bd = 0; bd < TR.n; bd++) {
          var rin = bd === 0 ? 0.3 : TR.r0 + (bd - 1) * TR.dr, rout = TR.r0 + bd * TR.dr, lev = HF + (TR.n - bd) * TR.dz, lev2 = lev - TR.dz;
          var na = Math.max(8, Math.round(NA * rout / 12));
          for (var ia = 0; ia < na; ia++) {
            var a0 = -sp + 2 * sp * ia / na, a1 = -sp + 2 * sp * (ia + 1) / na;
            var wob0 = 0.12 * Math.sin(a0 * 23 + bd * 1.7), wob1 = 0.12 * Math.sin(a1 * 23 + bd * 1.7);
            var o0 = tl(rout + wob0, a0), o1 = tl(rout + wob1, a1), i0 = tl(rout - 0.38 + wob0, a0), i1 = tl(rout - 0.38 + wob1, a1);
            var ct = WH[(ia + bd) % 3], cf = FACE[(ia * 3 + bd) % 3];
            stone.quad(V(i0[0], i0[1], lev + 0.06), V(o0[0], o0[1], lev + 0.06), V(o1[0], o1[1], lev + 0.06), V(i1[0], i1[1], lev + 0.06), [0, 0], [1, 0], [1, 1], [0, 1], ct);       // ふちの上
            var ii0 = tl(rout - 0.42 + wob0, a0), ii1 = tl(rout - 0.42 + wob1, a1);
            stone.quad(V(ii1[0], ii1[1], lev - 0.05), V(ii0[0], ii0[1], lev - 0.05), V(i0[0], i0[1], lev + 0.06), V(i1[0], i1[1], lev + 0.06), [0, 0], [1, 0], [1, 1], [0, 1], ct);  // 内がわ
            var nd = 3;   // 前の面: 下へいくほど ふくらむ(石灰が たれた形)
            for (var q2 = 0; q2 < nd; q2++) {
              var za = lev + 0.06 - (lev + 0.06 - (lev2 - 0.12)) * q2 / nd, zb = lev + 0.06 - (lev + 0.06 - (lev2 - 0.12)) * (q2 + 1) / nd;
              var pa = 0.18 * Math.pow(q2 / nd, 1.4), pb = 0.18 * Math.pow((q2 + 1) / nd, 1.4);
              var dr0 = 0.06 * Math.sin(a0 * 61 + q2), dr1 = 0.06 * Math.sin(a1 * 61 + q2);
              var f0a = tl(rout + wob0 + pa + dr0, a0), f1a = tl(rout + wob1 + pa + dr1, a1), f0b = tl(rout + wob0 + pb + dr0, a0), f1b = tl(rout + wob1 + pb + dr1, a1);
              stone.quad(V(f0b[0], f0b[1], zb), V(f1b[0], f1b[1], zb), V(f1a[0], f1a[1], za), V(f0a[0], f0a[1], za), [0, 0], [1, 0], [1, 1], [0, 1], cf);
            }
          }
          // 水面(ふちの内がわ)
          var inner = [], outer = [];
          for (ia = 0; ia <= na; ia++) { var aa = -sp + 2 * sp * ia / na, wb = 0.12 * Math.sin(aa * 23 + bd * 1.7); inner.push(tl(rin + (bd === 0 ? 0 : 0.02), aa)); outer.push(tl(rout - 0.4 + wb, aa)); }
          TERW.push([inner, outer, lev - 0.035]);
        }
      }
      // 黄金柱の名札
      var g = HALL.gold, hc = HALL.c, dir = [hc[0] - g.c[0], hc[1] - g.c[1]], dl = Math.hypot(dir[0], dir[1]); dir = [dir[0] / dl, dir[1] / dl];
      var sp3 = [g.c[0] + dir[0] * (g.r * 2.0 + 1.6), g.c[1] + dir[1] * (g.r * 2.0 + 1.6)];
      K.bx(wood, sp3[0], sp3[1], HF, HF + 1.0, 0.14, 0.14, 0, oldW[0]);
      signAt(sp3[0], sp3[1], HF + 1.25, sp3[0] + dir[0] * 4, sp3[1] + dir[1] * 4, 1.5, 0.5, signTex(300, 100, '#3a2a1c', '#f3d98a', g.name, '高さ 約20m の石の柱'), 1);
    })();

    // ---------- 百枚皿(水のたまった石の段々)と地底湖 ----------
    var waterU = { uT: U.uT, uCam: U.uCam, uCC: U.uCC };
    var waterMat = new THREE.ShaderMaterial({ uniforms: waterU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
      vertexShader: 'attribute float aL; varying vec3 vW; varying float vL; void main(){ vec4 w = modelMatrix * vec4(position,1.0); vW = w.xyz; vL = aL; gl_Position = projectionMatrix * viewMatrix * w; }',
      fragmentShader: 'uniform float uT; uniform vec3 uCam; uniform vec3 uCC; varying vec3 vW; varying float vL;' +
        'void main(){ vec3 v = normalize(uCam - vW); float fr = pow(1.0 - max(v.y, 0.0), 3.0);' +
        ' float rip = sin(vW.x * 3.1 + uT * 1.3) * sin(vW.z * 2.7 - uT * 1.1) * 0.5 + sin((vW.x + vW.z) * 7.0 + uT * 2.0) * 0.25;' +
        ' vec3 deep = vec3(0.012, 0.035, 0.04); vec3 shal = vec3(0.10, 0.26, 0.22);' +
        ' vec3 c = deep * 0.5 + shal * 0.05 * min(vL, 2.0) + uCC * min(vL, 3.0) * 0.035 * (0.3 + 0.7 * fr) * (0.8 + 0.3 * rip);' +
        ' c = vec3(1.0) - exp(-c * 1.6); gl_FragColor = linearToOutputTexel(vec4(c, 0.88 + 0.1 * fr)); }' });
    waterMat.fog = false;
    var WATERS = [];     // 反射を描く水面 [x, y, z, 半径]
    function waterPoly(pts, z) {
      var pos = [], L = [], idx = [], cx = 0, cy = 0; pts.forEach(function (p) { cx += p[0]; cy += p[1]; }); cx /= pts.length; cy /= pts.length;
      pos.push(cx, z, -cy); L.push(lightAt(cx, cy, z + 0.05));
      pts.forEach(function (p) { pos.push(p[0], z, -p[1]); L.push(lightAt(p[0], p[1], z + 0.05)); });
      for (var i = 0; i < pts.length; i++) idx.push(0, 1 + i, 1 + (i + 1) % pts.length);
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 1)); g.setIndex(idx);
      var m = new THREE.Mesh(g, waterMat); m.renderOrder = 2; group.add(m); return m;
    }
    var POOLGEO = [];
    var terrMat = waterMat.clone(); terrMat.uniforms = waterU;
    terrMat.fragmentShader = waterMat.fragmentShader.replace('vec3 deep = vec3(0.012, 0.035, 0.04); vec3 shal = vec3(0.10, 0.26, 0.22);', 'vec3 deep = vec3(0.03, 0.10, 0.11); vec3 shal = vec3(0.30, 0.62, 0.60);');
    function waterStrip(inner, outer, z) {
      var pos = [], L = [], idx = [];
      for (var i = 0; i < inner.length; i++) { [inner[i], outer[i]].forEach(function (p) { pos.push(p[0], z, -p[1]); L.push(lightAt(p[0], p[1], z + 0.05) + 0.06); }); }
      for (i = 0; i < inner.length - 1; i++) { var a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
      var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('aL', new THREE.Float32BufferAttribute(L, 1)); g.setIndex(idx);
      var m = new THREE.Mesh(g, terrMat); m.renderOrder = 2; group.add(m); return m;
    }
    KEI.pools.forEach(function (pl) {
      var d = pl.dir, nr = [-d[1], d[0]], pts = [], rim = [];
      for (var i = 0; i < 20; i++) {
        var t = i / 20 * TAU, u = Math.cos(t) * pl.len / 2, w = Math.sin(t) * pl.wid / 2 * (1 + 0.12 * Math.sin(t * 3 + pl.c[0]));
        pts.push([pl.c[0] + d[0] * u + nr[0] * w, pl.c[1] + d[1] * u + nr[1] * w]);
      }
      POOLGEO.push([pts, pl]);
      // 下がわの ふち(白い石灰の土手): 楕円の下半分
      for (i = 0; i <= 14; i++) {
        var t2 = (-0.5 + i / 14) * Math.PI * 1.1, u2 = Math.cos(t2) * pl.len / 2, w2 = Math.sin(t2) * pl.wid / 2;
        rim.push([pl.c[0] + d[0] * u2 + nr[0] * w2, pl.c[1] + d[1] * u2 + nr[1] * w2]);
      }
      for (i = 0; i < rim.length - 1; i++) {
        var a = rim[i], b = rim[i + 1], L = Math.hypot(b[0] - a[0], b[1] - a[1]);
        var hr = 0.5 + 0.5 * Math.sin(i / (rim.length - 1) * Math.PI); K.bx(stone, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, pl.water - 0.8, pl.water + 0.03 * hr, L + 0.08, 0.1 + 0.16 * hr, Math.atan2(b[1] - a[1], b[0] - a[0]), hex('#b8a98c'));
      }
    });
    // 地底湖の水面
    var LK = KEI.lake, lakePts = [];
    for (var li = 0; li < 40; li++) { var lt = li / 40 * TAU; lakePts.push(P(LK.local[0] + LK.ra * 1.08 * Math.cos(lt), LK.local[1] + LK.rb * 1.08 * Math.sin(lt))); }

    // ---------- 地底ゲームセンター(2026-12-05 ノブさん「クリスタルを使うゲームを4つ。UFOキャッチャー・射的・積み上げバランス・パズル。映画館の近く」) ----------
    //   箱・入口・看板・じゅうたん・光る管・天井の明かりは ここ。ゲーム機と遊びは chika_game.js
    var ARC = null;
    (KEI.arcades || []).forEach(function (T) {
      if (T.kind === 'casino') return;          // メダルの大広間は 下で別に作る
      var b = makeBox(T), z = T.z, ROT = b.rot, D = deco;
      ARC = { box: b, T: T, neon: [] };
      var at = function (la, lb) { return b.Wp(la, lb); }, box = function (la, lb, z0, z1, dl, dw, col, g) { var p = at(la, lb); K.bx(g || D, p[0], p[1], z0, z1, dl, dw, ROT, col); };
      var rnd = K.rnd(777);
      var CONF = [hex('#ff5aa8'), hex('#38d8ff'), hex('#ffd54a'), hex('#7cff7a'), hex('#b07cff')];
      buildBoxIn(D, b, {
        wall: function (i, j) { return j === 0 ? hex('#2a1e48') : ((i % 4 === 0) ? hex('#4a3a8a') : hex('#3a2c70')); },
        back: function (i, j) { return j === 0 ? hex('#2a1e48') : hex('#3c2e76'); },
        front: function (i, j) { return j === 0 ? hex('#2a1e48') : hex('#40327c'); },
        floor: function (i, j) { var r = Math.sin(i * 12.9898 + j * 78.233) * 43758.5453; r -= Math.floor(r); return r < 0.12 ? CONF[Math.floor(r * 31) % 5] : ((i + j) % 2 ? hex('#2a2266') : hex('#352a7a')); },
        ceil: function (i, j) { return (i % 3 === 0 || j % 3 === 0) ? hex('#3a2c6a') : hex('#120c26'); }
      }, { w: 4.0, h: 3.6 });
      // 光る管(ネオンのかわりの 光る線)。かべに 2段・天井のふち
      function neonLine(la0, lb0, la1, lb1, zz, col) { var a = at(la0, lb0), c = at(la1, lb1), L = Math.hypot(c[0] - a[0], c[1] - a[1]); ARC.neon.push([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2, zz, L, Math.atan2(c[1] - a[1], c[0] - a[0]), col]); }
      var hw = b.w / 2 - 0.06, hd = b.d / 2 - 0.06;
      [[2.6, '#ff4fa0'], [b.h - 0.5, '#36d6ff']].forEach(function (q) {
        neonLine(-hd + 0.4, -hw, hd, -hw, z + q[0], q[1]); neonLine(-hd + 0.4, hw, hd, hw, z + q[0], q[1]); neonLine(hd, -hw, hd, hw, z + q[0], q[1]);
        neonLine(-hd, -hw, -hd, -2.4, z + q[0], q[1]); neonLine(-hd, 2.4, -hd, hw, z + q[0], q[1]);
      });
      // 天井の明かり(見えない光の点で 部屋を照らす)+ 小さな電球の列
      for (var la = -hd + 2.5; la < hd; la += 3.5) for (var lb = -hw + 2.2; lb < hw; lb += 3.4) { var lp = at(la, lb); addLight(lp[0], lp[1], z + 3.6, 4.6); ARC.lamps = ARC.lamps || []; ARC.lamps.push([la, lb]); }
      // 入口の外: アーチの看板(電球のふち)・柱
      var fd = -b.d / 2 - 0.15;
      [-2.4, 2.4].forEach(function (lb2) { box(fd, lb2, z, z + 4.4, 0.5, 0.5, hex('#3a2a6a'), wood); box(fd - 0.02, lb2, z + 4.0, z + 4.4, 0.6, 0.6, hex('#ffd54a'), wood); });
      box(fd, 0, z + 3.6, z + 4.5, 0.4, 5.4, hex('#2a1e52'), wood);
      var sill = at(fd - 0.9, 0); K.bx(wood, sill[0], sill[1], z - 1.0, z + 0.03, 2.2, 4.8, ROT, hex('#3a2a52'));
      // 入口の まわりの かべ(外がわ)
      for (var i = 0; i < Math.ceil(b.w); i++) for (var j = 0; j < Math.ceil(b.h); j++) {
        var lb0 = -b.w / 2 + i * b.w / Math.ceil(b.w), lb1 = lb0 + b.w / Math.ceil(b.w), z0 = z + j * b.h / Math.ceil(b.h), z1 = z0 + b.h / Math.ceil(b.h);
        if (Math.abs((lb0 + lb1) / 2) < 2.0 && (z0 + z1) / 2 < z + 3.6) continue;
        D.quad(b.W(fd - 0.02, lb1, z0 - (j === 0 ? 0.8 : 0)), b.W(fd - 0.02, lb0, z0 - (j === 0 ? 0.8 : 0)), b.W(fd - 0.02, lb0, z1), b.W(fd - 0.02, lb1, z1), [0, 0], [1, 0], [1, 1], [0, 1], (i + j) % 2 ? hex('#2a2058') : hex('#33276a'));
      }
      var sgTex = K.srgb(K.canvasTex(1024, 300, function (g, W_, H_) {
        var gr = g.createLinearGradient(0, 0, 0, H_); gr.addColorStop(0, '#2a1060'); gr.addColorStop(1, '#120830'); g.fillStyle = gr; g.fillRect(0, 0, W_, H_);
        for (var q = 0; q < 46; q++) { var x = 24 + q * (W_ - 48) / 45; [18, H_ - 18].forEach(function (yy) { g.fillStyle = q % 2 ? '#ffe680' : '#ff8ad0'; g.beginPath(); g.arc(x, yy, 7, 0, Math.PI * 2); g.fill(); }); }
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.shadowColor = '#ff4fa0'; g.shadowBlur = 24; g.fillStyle = '#fff2fb'; g.font = 'bold 104px "Hiragino Sans", sans-serif'; g.fillText('地底ゲームセンター', W_ / 2, H_ * 0.42);
        g.shadowColor = '#36d6ff'; g.shadowBlur = 14; g.fillStyle = '#c8f4ff'; g.font = 'bold 40px "Hiragino Sans", sans-serif'; g.fillText('UFOキャッチャー ・ 射的 ・ 積み上げ ・ パズル', W_ / 2, H_ * 0.78);
      }, false));
      var sp = at(fd - 0.1, 0), sface = at(fd - 6, 0);
      ARC.sign = signAt(sp[0], sp[1], z + 5.4, sface[0], sface[1], 6.4, 1.88, sgTex, 'out');
      // 通りに 立て看板(どっちに あるか)
      var dr = T.door, st0 = Lc(dr[0], dr[1]);
      ARC.mouth = at(fd - 3.5, 0);
    });

    // ---------- メダルの大広間(2026-12-05 ノブさん「カジノのようなメダルゲーム。プッシャー・スロット・ルーレットを本格的に。オブラ・エテルナのイメージで」) ----------
    //   スペインの古い大広間: 紺の壁・金の柱とアーチ・青いタイルの腰壁・格子の天井・赤いじゅうたん。台と遊びは chika_casino.js
    var CAS = null;
    (KEI.arcades || []).forEach(function (T) {
      if (T.kind !== 'casino') return;
      var b = makeBox(T), z = T.z, ROT = b.rot, D = deco, hd = b.d / 2, hw = b.w / 2, H = b.h, NH = Math.ceil(H);
      CAS = { box: b, T: T, lamps: [], sconce: [], chand: [] };
      var at = function (la, lb) { return b.Wp(la, lb); };
      function box(la, lb, z0, z1, dl, dw, col, g, o) { var p = at(la, lb); K.bx(g || D, p[0], p[1], z0, z1, dl, dw, ROT, col, o); }
      var NAVY = hex('#1d2652'), DEEP = hex('#111733'), GOLD = hex('#c9a04a'), GOLD2 = hex('#e8c878'), GOLDD = hex('#7c5e2a'), IVORY = hex('#efe4c8'),
        RED = hex('#741524'), RED2 = hex('#8c1f30'), TB = hex('#2a58a2'), TW = hex('#efe8d6'), OCHRE = hex('#d9a35f');
      var CEN = b.W(0, 0, z + H / 2);
      function quadIn(p0, p1, p2, p3, col) {        // 部屋の まん中を向く面にする
        var n = new THREE.Vector3().subVectors(p1, p0).cross(new THREE.Vector3().subVectors(p3, p0)), m = p0.clone().add(p2).multiplyScalar(0.5);
        if (n.dot(CEN.clone().sub(m)) < 0) D.quad(p0, p3, p2, p1, [0, 0], [0, 1], [1, 1], [1, 0], col); else D.quad(p0, p1, p2, p3, [0, 0], [1, 0], [1, 1], [0, 1], col);
      }
      buildBoxIn(D, b, {
        wall: function (i, j) { return j >= NH - 1 ? RED : (j === NH - 2 ? DEEP : NAVY); },
        back: function (i, j) { return j >= NH - 1 ? RED : (j === NH - 2 ? DEEP : NAVY); },
        front: function (i, j) { return j >= NH - 1 ? RED : NAVY; },
        floor: function (i, j) { var lb = -hw + j + 0.5; if (Math.abs(lb) < 2.6) return (i + j) % 2 ? IVORY : hex('#26305e'); var q = (i + j) % 6, r = (i - j + 600) % 6; return (q === 0 && r === 0) ? hex('#b08a3e') : ((q === 0 || r === 0) ? hex('#5e1020') : RED); },
        ceil: function (i, j) { return hex('#141c42'); }
      }, { w: 5.0, h: 4.2 });
      // 壁の面の点(u: 壁にそった位置、off: 壁から部屋への出っぱり)
      var WALLS = [
        { P: function (u, zz, off) { return b.W(u, -hw + off, zz); }, u0: -hd, u1: hd, n: 8 },
        { P: function (u, zz, off) { return b.W(u, hw - off, zz); }, u0: -hd, u1: hd, n: 8 },
        { P: function (u, zz, off) { return b.W(hd - off, u, zz); }, u0: -hw, u1: hw, n: 6 },
        { P: function (u, zz, off) { return b.W(-hd + off, u, zz); }, u0: -hw, u1: hw, n: 6, front: true }
      ];
      // 青いタイルの腰壁(1m を 4×4 の ます)+ 砂の金の ふち
      var PAT = ['BWWB', 'WBBW', 'WBBW', 'BWWB'], TS = 0.25;
      WALLS.forEach(function (Wl) {
        var nU = Math.round((Wl.u1 - Wl.u0) / TS);
        for (var iu = 0; iu < nU; iu++) {
          var u0 = Wl.u0 + iu * TS, u1 = u0 + TS; if (Wl.front && Math.abs((u0 + u1) / 2) < 2.55) continue;
          for (var iv = 0; iv < 5; iv++) {
            var z0 = z + iv * TS, z1 = z0 + TS, col = iv === 4 ? OCHRE : (PAT[iv][((iu % 4) + 4) % 4] === 'B' ? TB : TW);
            quadIn(Wl.P(u0, z0, 0.03), Wl.P(u1, z0, 0.03), Wl.P(u1, z1, 0.03), Wl.P(u0, z1, 0.03), col);
          }
        }
      });
      // 柱(付け柱)と、柱の間の めくらアーチ(金のふち・奥は深い紺)。アーチの中に 壁の明かり
      var SPR = 4.4;          // アーチの 立ち上がりの高さ(床から)
      WALLS.forEach(function (Wl, wi) {
        var bay = (Wl.u1 - Wl.u0) / Wl.n;
        for (var k = 0; k <= Wl.n; k++) {
          var u = Wl.u0 + k * bay, p = Wl.P(u, z, 0.12);
          if (Wl.front && Math.abs(u) < 3.0) continue;          // 入口の まん中には 柱を立てない
          var plain = [p.x, -p.z];
          K.bx(D, plain[0], plain[1], z, z + 1.3, wi < 2 ? 0.62 : 0.3, wi < 2 ? 0.3 : 0.62, ROT, DEEP);
          K.bx(D, plain[0], plain[1], z + 1.3, z + H - 1.05, wi < 2 ? 0.46 : 0.22, wi < 2 ? 0.22 : 0.46, ROT, hex('#b08a3e'));
          K.bx(D, plain[0], plain[1], z + H - 1.25, z + H - 1.0, wi < 2 ? 0.62 : 0.3, wi < 2 ? 0.3 : 0.62, ROT, GOLD2);
        }
        for (k = 0; k < Wl.n; k++) {
          var c = Wl.u0 + (k + 0.5) * bay, r = bay / 2 - 0.42, zs = z + SPR;
          if (Wl.front && Math.abs(c) < 3.2) continue;
          // 奥(深い紺): 四角 + 半円
          quadIn(Wl.P(c - r, z + 1.32, 0.04), Wl.P(c + r, z + 1.32, 0.04), Wl.P(c + r, zs, 0.04), Wl.P(c - r, zs, 0.04), DEEP);
          for (var s = 0; s < 12; s++) {
            var a0 = Math.PI * s / 12, a1 = Math.PI * (s + 1) / 12;
            quadIn(Wl.P(c, zs, 0.04), Wl.P(c + Math.cos(a0) * r, zs + Math.sin(a0) * r, 0.04), Wl.P(c + Math.cos(a1) * r, zs + Math.sin(a1) * r, 0.04), Wl.P(c, zs, 0.04), DEEP);
            var R2 = r + 0.16;       // 金のふち
            quadIn(Wl.P(c + Math.cos(a0) * r, zs + Math.sin(a0) * r, 0.06), Wl.P(c + Math.cos(a0) * R2, zs + Math.sin(a0) * R2, 0.06), Wl.P(c + Math.cos(a1) * R2, zs + Math.sin(a1) * R2, 0.06), Wl.P(c + Math.cos(a1) * r, zs + Math.sin(a1) * r, 0.06), GOLD);
          }
          [-1, 1].forEach(function (sd) { var ua = c + sd * r, ub = c + sd * (r + 0.16); quadIn(Wl.P(Math.min(ua, ub), z + 1.3, 0.06), Wl.P(Math.max(ua, ub), z + 1.3, 0.06), Wl.P(Math.max(ua, ub), zs, 0.06), Wl.P(Math.min(ua, ub), zs, 0.06), GOLD); });
          // かなめ石
          var kp = Wl.P(c, zs + r + 0.1, 0.1); K.bx(D, kp.x, -kp.z, zs + r - 0.05, zs + r + 0.32, wi < 2 ? 0.26 : 0.12, wi < 2 ? 0.12 : 0.26, ROT, GOLD2);
          // 壁の明かり(燭台)
          var sp = Wl.P(c, z + 2.6, 0.22); K.bx(D, sp.x, -sp.z, z + 2.45, z + 2.6, 0.16, 0.16, ROT, GOLD); addLight(sp.x, -sp.z, z + 2.9, 1.5); CAS.sconce.push([sp.x, -sp.z, z + 2.7]);
        }
        // 金の なげし(上の ふち)と 腰のふち
        var mid = (Wl.u0 + Wl.u1) / 2, L = Wl.u1 - Wl.u0, q = Wl.P(mid, z, 0.14);
        K.bx(D, q.x, -q.z, z + H - 0.95, z + H - 0.72, wi < 2 ? L : 0.28, wi < 2 ? 0.28 : L, ROT, GOLD);
        var q2 = Wl.P(mid, z, 0.06); K.bx(D, q2.x, -q2.z, z + 1.25, z + 1.33, wi < 2 ? L : 0.12, wi < 2 ? 0.12 : L, ROT, GOLD2);
      });
      // 格子の天井(金茶の梁)
      for (var la = -hd + 2.0; la < hd - 0.5; la += 2.6) box(la, 0, z + H - 0.42, z + H - 0.01, 0.26, b.w - 0.1, GOLDD);
      for (var lb = -hw + 2.2; lb < hw - 0.5; lb += 2.2) box(0, lb, z + H - 0.42, z + H - 0.01, b.d - 0.1, 0.26, GOLDD);
      // 明かり: シャンデリア3つ(形は chika_casino.js)+ 天井の やわらかい光
      [-7.5, 0, 7.5].forEach(function (la2) { var p = at(la2, 0); addLight(p[0], p[1], z + H - 2.6, 9.0); CAS.chand.push([la2, 0]); });
      for (la = -hd + 3; la < hd; la += 5) for (lb = -hw + 3.5; lb < hw; lb += 7.5) { var lp = at(la, lb); addLight(lp[0], lp[1], z + 4.2, 3.2); CAS.lamps.push([la, lb]); }
      // 入口の外: 柱2本とアーチの看板
      var fd = -hd - 0.15;
      [-3.1, 3.1].forEach(function (lb2) {
        box(fd - 0.2, lb2, z, z + 0.5, 0.9, 0.9, DEEP, wood); box(fd - 0.2, lb2, z + 0.5, z + 5.0, 0.62, 0.62, IVORY, wood); box(fd - 0.2, lb2, z + 5.0, z + 5.35, 0.85, 0.85, GOLD2, wood);
        var lp2 = at(fd - 1.2, lb2); addLight(lp2[0], lp2[1], z + 3.4, 2.4);
      });
      box(fd - 0.2, 0, z + 5.35, z + 6.0, 0.8, 7.2, GOLDD, wood);
      for (var i = 0; i < Math.ceil(b.w); i++) for (var j = 0; j < NH; j++) {
        var lb0 = -hw + i * b.w / Math.ceil(b.w), lb1 = lb0 + b.w / Math.ceil(b.w), z0 = z + j * H / NH, z1 = z0 + H / NH;
        if (Math.abs((lb0 + lb1) / 2) < 2.5 && (z0 + z1) / 2 < z + 4.2) continue;
        D.quad(b.W(fd - 0.02, lb1, z0 - (j === 0 ? 0.8 : 0)), b.W(fd - 0.02, lb0, z0 - (j === 0 ? 0.8 : 0)), b.W(fd - 0.02, lb0, z1), b.W(fd - 0.02, lb1, z1), [0, 0], [1, 0], [1, 1], [0, 1], j === 0 ? DEEP : ((i + j) % 2 ? hex('#1c2550') : hex('#222c5c')));
      }
      var sill = at(fd - 1.2, 0); K.bx(wood, sill[0], sill[1], z - 1.0, z + 0.03, 3.0, 6.4, ROT, RED);
      var cTex = K.srgb(K.canvasTex(1024, 300, function (g, W_, H_) {
        var gr = g.createLinearGradient(0, 0, 0, H_); gr.addColorStop(0, '#1b2558'); gr.addColorStop(1, '#0c1230'); g.fillStyle = gr; g.fillRect(0, 0, W_, H_);
        g.strokeStyle = '#e3c27a'; g.lineWidth = 8; g.strokeRect(14, 14, W_ - 28, H_ - 28); g.lineWidth = 2; g.strokeRect(28, 28, W_ - 56, H_ - 56);
        for (var q = 0; q < 34; q++) { var x = 48 + q * (W_ - 96) / 33; g.fillStyle = q % 2 ? '#ffe9a8' : '#f6c560'; g.beginPath(); g.arc(x, 28, 5, 0, Math.PI * 2); g.fill(); g.beginPath(); g.arc(x, H_ - 28, 5, 0, Math.PI * 2); g.fill(); }
        g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillStyle = '#e3c27a'; g.font = '36px Didot, "Bodoni 72", "Times New Roman", serif'; g.fillText('S A L Ó N   D E   M E D A L L A S', W_ / 2, H_ * 0.27);
        g.shadowColor = '#f6c560'; g.shadowBlur = 18; g.fillStyle = '#fff6dc'; g.font = 'bold 100px "Hiragino Mincho ProN", "Yu Mincho", serif'; g.fillText('メダルの大広間', W_ / 2, H_ * 0.56);
        g.shadowBlur = 0; g.fillStyle = '#c8c0aa'; g.font = '30px "Hiragino Sans", sans-serif'; g.fillText('スロット ・ ルーレット ・ バカラ ・ タロット ・ ダービー', W_ / 2, H_ * 0.82);
      }, false));
      var sp2 = at(fd - 0.65, 0), sf2 = at(fd - 7, 0);
      CAS.sign = signAt(sp2[0], sp2[1], z + 6.9, sf2[0], sf2[1], 6.8, 2.0, cTex, 'out');
      CAS.mouth = at(fd - 3.5, 0);
    });

    // ================= 光を焼いて、飾りを置く =================
    CAND = CAND.concat(EXTRA); buildGrid();
    toMesh(deco, MAT_DECO, { gain: 0.8 }); toMesh(stone, MAT_STONE, { wet: 0.3, gain: 0.6, ao: 0.7 });
    DEFER.forEach(function (f) { f(); });
    toMesh(wood, MAT_DECO);
    POOLGEO.forEach(function (q) { waterPoly(q[0], q[1].water); WATERS.push([q[1].c[0], q[1].c[1], q[1].water, Math.max(q[1].len, q[1].wid)]); });
    waterPoly(lakePts, LK.water); WATERS.push([LK.c[0], LK.c[1], LK.water, Math.max(LK.ra, LK.rb) * 1.1]);
    TERW.forEach(function (w) { waterStrip(w[0], w[1], w[2]); });
    signMats.forEach(function (sm) {     // 看板の明るさ(ろうそくの光)
      var m = sm[0]; if (sm[1] === 'out') return;
      m.color.setRGB(0.55, 0.42, 0.3);
    });

    // ================= ろうそく(ろう・炎・光のにじみ・水の映りこみ) =================
    var NC = CAND.length;
    var waxG = (function () {      // 少し たれた ろう
      var g = new THREE.CylinderGeometry(0.055, 0.068, 1, 8, 3), p = g.attributes.position;
      for (var i = 0; i < p.count; i++) { var y = p.getY(i); if (y < 0.4) { var a = Math.atan2(p.getZ(i), p.getX(i)); var s = 1 + 0.18 * Math.max(0, Math.sin(a * 3)) * (0.4 - y); p.setX(i, p.getX(i) * s); p.setZ(i, p.getZ(i) * s); } }
      g.translate(0, 0.5, 0); var n = p.count, alb = new Float32Array(n * 3); for (i = 0; i < n; i++) { alb[i * 3] = 0.93; alb[i * 3 + 1] = 0.88; alb[i * 3 + 2] = 0.76; }
      g.setAttribute('aAlb', new THREE.BufferAttribute(alb, 3)); g.computeVertexNormals(); return g;
    })();
    var wax = new THREE.InstancedMesh(waxG, MAT_FORM, NC), CH = [];
    CAND.forEach(function (c, i) {
      var s = c[3], kind = c[4], h = (kind === 4 ? 0.06 : (kind === 6 ? 0.1 : (0.16 + rr() * 0.32))) * (0.7 + 0.3 * s), r = kind === 4 ? 1.5 : (kind === 6 ? 0.85 : (0.75 + 0.35 * s));
      tmpQ.identity(); tmpS.set(r, h, r); tmpP.set(c[0], c[2], -c[1]); tmpM.compose(tmpP, tmpQ, tmpS); wax.setMatrixAt(i, tmpM);
      wax.setColorAt(i, tmpC.setRGB(2.4 + s, 0.9, 0.9)); CH.push(h);
    });
    wax.instanceMatrix.needsUpdate = true; wax.instanceColor.needsUpdate = true; wax.frustumCulled = false; group.add(wax);
    // 浮かぶろうそくの小さな木の台(湖)
    // 炎と光のにじみ: カメラを向く板(シェーダーで形をつくる)
    function flameMat(glow, refl) {
      var m = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uRefl: { value: refl ? 1 : 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: [
          'attribute vec4 aC; uniform float uT; uniform float uRefl; varying vec2 vU; varying float vF;',
          'void main(){',
          ' float ph = aC.w; float fl = 1.0 + 0.10 * sin(uT * 8.1 + ph) + 0.06 * sin(uT * 13.3 + ph * 1.9) + 0.04 * sin(uT * 27.0 + ph * 3.1);',
          ' vF = fl; vU = uv;',
          ' vec3 c = aC.xyz; vec4 mv = viewMatrix * vec4(c, 1.0);',
          ' float s = ' + (glow ? '1.1' : '0.085') + ' * instanceMatrix[0][0];',
          ' float hgt = ' + (glow ? '1.0' : '2.6') + ' * fl;',
          ' vec2 o = (uv - vec2(0.5, ' + (glow ? '0.5' : '0.18') + ')) * vec2(s, s * hgt);',
          ' o.x += ' + (glow ? '0.0' : '(uv.y * uv.y) * 0.035 * sin(uT * 5.3 + ph) * instanceMatrix[0][0]') + ';',
          ' if (uRefl > 0.5) { o.y = -o.y; o.x += sin(uT * 2.0 + c.x * 3.0 + uv.y * 6.0) * 0.03 * uv.y; }',
          ' mv.xy += o; gl_Position = projectionMatrix * mv; }'].join('\n'),
        fragmentShader: glow ? [
          'uniform float uRefl; varying vec2 vU; varying float vF;',
          'void main(){ float d = length(vU - 0.5) * 2.0; float a = exp(-d * d * 4.5) * 0.30 * vF + exp(-d * d * 40.0) * 0.35; if (uRefl > 0.5) a *= 0.45;',
          ' gl_FragColor = vec4(vec3(1.0, 0.55, 0.22) * a, 1.0); }'].join('\n') : [
          'uniform float uRefl; varying vec2 vU; varying float vF;',
          'void main(){ vec2 p = vU - vec2(0.5, 0.18); p.x *= 2.4;',
          ' float r = length(vec2(p.x, p.y * (p.y > 0.0 ? 0.62 : 1.6)));',
          ' float body = smoothstep(0.42, 0.05, r + max(p.y, 0.0) * 0.12);',
          ' float core = smoothstep(0.16, 0.0, length(vec2(p.x * 1.2, (p.y - 0.06) * 0.9)));',
          ' float blue = smoothstep(0.16, 0.0, length(vec2(p.x, (p.y + 0.06) * 1.4))) * (1.0 - smoothstep(-0.05, 0.05, p.y));',
          ' vec3 c = vec3(1.0, 0.45, 0.12) * body + vec3(1.0, 0.92, 0.7) * core * 1.4 + vec3(0.15, 0.25, 0.9) * blue * 0.6;',
          ' c *= vF; if (uRefl > 0.5) c *= 0.5;',
          ' gl_FragColor = vec4(c, 1.0); }'].join('\n') });
      m.fog = false; m.toneMapped = false; return m;
    }
    function flameMesh(list, glow, refl) {
      var g = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0);
      var uvA = g.attributes.uv; for (var i = 0; i < uvA.count; i++) { uvA.setXY(i, g.attributes.position.getX(i), g.attributes.position.getY(i)); }
      var ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position); ig.setAttribute('uv', uvA);
      var arr = new Float32Array(list.length * 4);
      list.forEach(function (q, i) { arr[i * 4] = q[0]; arr[i * 4 + 1] = q[1]; arr[i * 4 + 2] = q[2]; arr[i * 4 + 3] = q[3]; });
      var at = new THREE.InstancedBufferAttribute(arr, 4); ig.setAttribute('aC', at); ig.instanceCount = list.length;
      var im = new THREE.InstancedMesh(ig, flameMat(glow, refl), list.length);
      list.forEach(function (q, i) { tmpM.makeScale(q[4], q[4], q[4]); im.setMatrixAt(i, tmpM); });
      im.frustumCulled = false; im.renderOrder = 5; group.add(im); im.userData.attr = at; return im;
    }
    var FL = [], RF = [];
    CAND.forEach(function (c, i) {
      var top = c[2] + CH[i], s = c[3]; FL.push([c[0], top + 0.02, -c[1], rr() * 50, 0.8 + 0.3 * s]);
      for (var w = 0; w < WATERS.length; w++) {
        var q = WATERS[w]; if (Math.hypot(c[0] - q[0], c[1] - q[1]) < q[3] + 4 && top > q[2] - 0.05 && top < q[2] + 6) { RF.push([c[0], 2 * q[2] - top - 0.02, -c[1], FL[i][3], FL[i][4], i]); break; }
      }
    });
    var flames = flameMesh(FL, false, false), glows = flameMesh(FL, true, false);
    var rflames = RF.length ? flameMesh(RF, false, true) : null, rglows = RF.length ? flameMesh(RF, true, true) : null;
    // 浮かぶろうそくは ゆっくり ただよう
    var FLOAT = (LK.floating || []).filter(function (i) { return i < KEI.candles.length; });

    // ================= 道しるべ(迷路の分かれ道) =================
    var N = KEI.nodes, wood2 = new Geo();
    function guide(at, toward, text1, text2) {
      var a = N[at], b = N[toward]; if (!a || !b) return;
      var d = [b[0] - a[0], b[1] - a[1]], L = Math.hypot(d[0], d[1]); d = [d[0] / L, d[1] / L];
      var p = [a[0] + d[0] * 2.2 - d[1] * 1.4, a[1] + d[1] * 2.2 + d[0] * 1.4];
      K.bx(wood2, p[0], p[1], a[2], a[2] + 2.1, 0.14, 0.14, 0, oldW[0]);
      signAt(p[0] + d[0] * 0.1, p[1] + d[1] * 0.1, a[2] + 2.0, p[0] - d[1] * 5, p[1] + d[0] * 5, 1.6, 0.42, signTex(320, 84, '#3e2c1e', '#f0dcb0', text1, text2, 'bold 30px "Hiragino Sans", sans-serif'), 1);
    }
    guide('R1', 'n3', '→ 映画館の通り', '');
    guide('R11', 'so3', '→ 映画館の通り', '');
    guide('R4', 'f1', '→ 岩の割れ目', '');
    guide('hN', 'g1', '→ 百枚皿・地底湖', '');


    // ================= 光の天窓(大空洞のまん中) =================
    var BEAM = { I: 1, col: new THREE.Color(1, 0.93, 0.78) }, beamMats = [], surfOut = new Geo();
    function glowPoints(list, col, sizeK, minPx, maxPx, speed, wave) {
      var pos = new Float32Array(list.length * 3), ap = new Float32Array(list.length * 2);
      list.forEach(function (g, i) { pos[i * 3] = g[0]; pos[i * 3 + 1] = g[2]; pos[i * 3 + 2] = -g[1]; ap[i * 2] = g[3]; ap[i * 2 + 1] = g[4]; });
      var geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('aP', new THREE.BufferAttribute(ap, 2));
      var u = { uT: U.uT, uC: { value: new THREE.Color(col[0], col[1], col[2]) }, uI: { value: 1 }, uWC: { value: new THREE.Vector3() }, uWR: { value: -100 }, uWA: { value: 0 } };
      // wave: 2026-12-06 「ツチボタルの光の波」 光の輪が 天窓から まわりへ 広がる(uWC 中心・uWR 半径・uWA 強さ)
      var wv = wave ? ' float dw = length(position.xz - uWC.xz); float rg = exp(-pow((dw - uWR) / 7.0, 2.0)) * uWA; vA += rg * 2.4; vR = rg; gl_PointSize *= 1.0 + rg * 1.4;' : ' vR = 0.0;';
      var m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'attribute vec2 aP; uniform float uT; uniform vec3 uWC; uniform float uWR; uniform float uWA; varying float vA; varying float vR; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0);' +
          ' gl_PointSize = clamp(aP.x * ' + sizeK.toFixed(2) + ' * (300.0 / -mv.z), ' + minPx.toFixed(1) + ', ' + maxPx.toFixed(1) + ');' +
          ' vA = 0.55 + 0.45 * sin(uT * ' + speed.toFixed(2) + ' + aP.y) * sin(uT * ' + (speed * 0.37).toFixed(2) + ' + aP.y * 2.1);' + wv + ' gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform vec3 uC; uniform float uI; varying float vA; varying float vR; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-d * d * 5.0) * vA * uI; if (a < 0.01) discard; vec3 c = mix(uC, vec3(1.0, 0.92, 0.65), clamp(vR, 0.0, 1.0) * 0.7); gl_FragColor = vec4(c * a, 1.0); }' });
      m.fog = false; m.toneMapped = false;
      var pts = new THREE.Points(geo, m); pts.frustumCulled = false; pts.renderOrder = 6; group.add(pts); return u;
    }
    // ツチボタル(天井の青い星空)
    var GW = (KEI.glow && KEI.glow.length) ? glowPoints(KEI.glow, [0.32, 0.85, 1.0], 1.0, 1.4, 4.5, 0.9, true) : null, GWV = { last: -1 };
    if (GW && SKY) GW.uWC.value.set(SKY.c[0], 0, -SKY.c[1]);
    if (SKY && IZ) {
      var H0 = HF, H1 = SKY.top + 1.5, HB = H1 - H0;
      // 光の柱(外がわの やわらかい光と、内がわの芯)
      [[1.25, 0.98, 0.34], [0.62, 0.52, 0.42], [0.3, 0.24, 0.5]].forEach(function (q) {
        var g = new THREE.CylinderGeometry(SKY.r * q[1], SKY.r * q[0], HB, 40, 1, true); g.translate(0, HB / 2, 0);
        var u = { uT: U.uT, uI: { value: 1 }, uC: { value: BEAM.col }, uK: { value: q[2] } }; beamMats.push(u);
        var m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
          vertexShader: 'varying vec2 vU; varying float vF; void main(){ vU = uv; vec4 mv = modelViewMatrix * vec4(position, 1.0); vec3 n = normalize(normalMatrix * normal); vF = abs(dot(n, normalize(-mv.xyz))); gl_Position = projectionMatrix * mv; }',
          fragmentShader: 'uniform float uT; uniform float uI; uniform vec3 uC; uniform float uK; varying vec2 vU; varying float vF;' +
            'void main(){ float edge = pow(vF, 2.4); float h = vU.y; float fall = smoothstep(0.0, 0.06, h) * (0.5 + 0.5 * h) * (1.0 - smoothstep(0.93, 1.0, h) * 0.6);' +
            ' float st = 0.72 + 0.28 * sin(vU.x * 37.7 + sin(h * 5.0 + uT * 0.2) * 2.0) * sin(vU.x * 12.6 - uT * 0.13 + h * 3.0);' +
            ' float a = uI * uK * edge * fall * st; gl_FragColor = vec4(uC * a, 1.0); }' });
        m.fog = false; m.toneMapped = false;
        var bm = new THREE.Mesh(g, m); bm.position.set(SKY.c[0], H0, -SKY.c[1]); bm.renderOrder = 7; bm.frustumCulled = false; group.add(bm);
      });
      // 光の中を ただよう ちり
      (function () {
        var n = 1100, pos = new Float32Array(n * 3), a = new Float32Array(n * 4);
        for (var i = 0; i < n; i++) { var r = Math.sqrt(rr()) * SKY.r * 1.05; a[i * 4] = r; a[i * 4 + 1] = rr() * TAU; a[i * 4 + 2] = rr(); a[i * 4 + 3] = 0.004 + rr() * 0.01; pos[i * 3] = 0; pos[i * 3 + 1] = 0; pos[i * 3 + 2] = 0; }
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.BufferAttribute(a, 4));
        var u = { uT: U.uT, uI: { value: 1 }, uC: { value: BEAM.col }, uB: { value: new THREE.Vector3(SKY.c[0], H0, -SKY.c[1]) }, uH: { value: HB } }; beamMats.push(u);
        var m = new THREE.ShaderMaterial({ uniforms: u, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          vertexShader: 'attribute vec4 aD; uniform float uT; uniform vec3 uB; uniform float uH; varying float vA;' +
            'void main(){ float y = fract(aD.z - uT * aD.w * 0.6) ; float an = aD.y + uT * 0.03 + sin(uT * 0.2 + aD.z * 9.0) * 0.3;' +
            ' vec3 p = uB + vec3(cos(an) * aD.x, y * uH * 0.85, sin(an) * aD.x); vec4 mv = viewMatrix * vec4(p, 1.0);' +
            ' gl_PointSize = clamp(60.0 / -mv.z, 1.0, 5.0); vA = (0.5 + 0.5 * sin(uT * 2.0 + aD.z * 40.0)) * smoothstep(0.0, 0.1, y) * (1.0 - smoothstep(0.7, 1.0, y)); gl_Position = projectionMatrix * mv; }',
          fragmentShader: 'uniform vec3 uC; uniform float uI; varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-d * d * 4.0) * vA * uI * 0.9; gl_FragColor = vec4(uC * a, 1.0); }' });
        m.fog = false; m.toneMapped = false; var pt = new THREE.Points(g, m); pt.frustumCulled = false; pt.renderOrder = 8; group.add(pt);
      })();
      // 光の泉(青く光る水)
      var poolU = { uT: U.uT, uI: { value: 1 }, uB: { value: BEAM.col } };
      var poolMat = new THREE.ShaderMaterial({ uniforms: poolU, transparent: true, depthWrite: false, side: THREE.DoubleSide,
        vertexShader: 'varying vec3 vW; void main(){ vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform float uT; uniform float uI; uniform vec3 uB; varying vec3 vW;' +
          'void main(){ float ca = sin(vW.x * 2.6 + uT * 1.2 + sin(vW.z * 1.9 - uT * 0.7) * 2.0) * sin(vW.z * 2.4 - uT + sin(vW.x * 1.5 + uT * 0.9) * 2.0);' +
          ' vec3 c = vec3(0.02, 0.36, 0.55) * (0.55 + 0.55 * uI) + vec3(0.55, 0.95, 1.0) * pow(abs(ca), 4.0) * 0.55 + uB * uI * 0.12;' +
          ' gl_FragColor = linearToOutputTexel(vec4(c, 0.88)); }' });
      poolMat.fog = false; poolMat.toneMapped = false; beamMats.push(poolU);
      var pp = []; for (var pi = 0; pi < 48; pi++) { var pt2 = pi / 48 * TAU, rw = IZ.r * (1 + 0.06 * Math.sin(pt2 * 5) + 0.04 * Math.sin(pt2 * 3 + 1)); pp.push(P(IZ.local[0] + Math.cos(pt2) * rw, IZ.local[1] + Math.sin(pt2) * rw)); }
      (function () {
        var pos = [IZ.c[0], HF - 0.12, -IZ.c[1]], idx = []; pp.forEach(function (q) { pos.push(q[0], HF - 0.12, -q[1]); });
        for (var i = 0; i < pp.length; i++) idx.push(0, 1 + i, 1 + (i + 1) % pp.length);
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx);
        var m = new THREE.Mesh(g, poolMat); m.renderOrder = 3; group.add(m);
      })();
      WATERS.push([IZ.c[0], IZ.c[1], HF - 0.12, IZ.r]);
      // 泉のふちの白い石・コケ・シダ・水晶
      var ico = new THREE.IcosahedronGeometry(1, 1); ico = ico.index ? ico.toNonIndexed() : ico; ico.computeVertexNormals();   // r187 の正二十面体は はじめから index なし(警告が出ていた)
      function tinted(g0, rgb) { var g = g0.clone(), n = g.attributes.position.count, a = new Float32Array(n * 3); for (var i = 0; i < n; i++) { var k = 0.85 + 0.3 * ((i * 7919) % 13) / 13; a[i * 3] = rgb[0] * k; a[i * 3 + 1] = rgb[1] * k; a[i * 3 + 2] = rgb[2] * k; } g.setAttribute('aAlb', new THREE.BufferAttribute(a, 3)); return g; }
      var rim = [], moss = [], fern = [], crys = [];
      for (var k2 = 0; k2 < 70; k2++) { var t3 = k2 / 70 * TAU, rr2 = IZ.r + 0.25 + rr() * 0.4, q3 = P(IZ.local[0] + Math.cos(t3) * rr2, IZ.local[1] + Math.sin(t3) * rr2); rim.push([q3[0], q3[1], HF - 0.25, 0.3 + rr() * 0.35]); }
      for (k2 = 0; k2 < 1400 && (moss.length < 420 || fern.length < 420); k2++) {
        var t4 = rr() * TAU, r4 = IZ.r + 0.8 + Math.pow(rr(), 0.8) * (IZ.moss - IZ.r - 0.8), q4 = P(IZ.local[0] + Math.cos(t4) * r4, IZ.local[1] + Math.sin(t4) * r4);
        var zq = hallFloor(q4[0], q4[1]); if (zq === null) continue;
        if (rr() < 0.75) moss.push([q4[0], q4[1], zq - 0.05, 0.4 + rr() * 0.9, 0.1 + rr() * 0.22]);
        else { var nf = 4 + Math.floor(rr() * 3); for (var f2 = 0; f2 < nf; f2++) fern.push([q4[0], q4[1], zq, 0.5 + rr() * 0.9, f2 / nf * TAU + rr() * 0.5]); }
      }
      for (k2 = 0; k2 < 18; k2++) { var t5 = rr() * TAU, r5 = IZ.r + 0.5 + rr() * 1.8, q5 = P(IZ.local[0] + Math.cos(t5) * r5, IZ.local[1] + Math.sin(t5) * r5), nc2 = 3 + Math.floor(rr() * 5);
        for (var c3 = 0; c3 < nc2; c3++) crys.push([q5[0] + (rr() - 0.5) * 0.5, q5[1] + (rr() - 0.5) * 0.5, HF - 0.1, 0.25 + rr() * 0.75, rr() * TAU, 0.2 + rr() * 0.55]); }
      instForms(rim, tinted(ico, [0.86, 0.84, 0.78]), function (s) { tmpE.set(rr(), rr() * TAU, rr()); tmpQ.setFromEuler(tmpE); tmpS.set(s[3] * 1.3, s[3] * 0.6, s[3]); tmpP.set(s[0], s[2], -s[1]); tmpM.compose(tmpP, tmpQ, tmpS); }, function () { return [0.25, 0.8, 0.6]; });
      instForms(moss, tinted(lumpyCone(8, 3, false, 0.25), [0.16, 0.42, 0.12]), function (s) { tmpE.set(0, rr() * TAU, 0); tmpQ.setFromEuler(tmpE); tmpS.set(s[3], s[4], s[3]); tmpP.set(s[0], s[2], -s[1]); tmpM.compose(tmpP, tmpQ, tmpS); }, function () { return [0.15, 0.7, 0.5]; });
      instForms(fern, tinted(lumpyCone(4, 4, false, 0.05), [0.2, 0.5, 0.14]), function (s) { tmpE.set(0.95, s[4], 0, 'YXZ'); tmpQ.setFromEuler(tmpE); tmpS.set(0.14, s[3] * 0.6, 0.03); tmpP.set(s[0], s[2], -s[1]); tmpM.compose(tmpP, tmpQ, tmpS); }, function () { return [0.15, 0.7, 0.5]; });
      // 水晶(光を受けて 青白く光る)
      var crG = new THREE.ConeGeometry(1, 1, 6, 1); crG.translate(0, 0.5, 0);
      var crU = { uT: U.uT, uI: { value: 1 } }; beamMats.push(crU);
      var crM = new THREE.ShaderMaterial({ uniforms: crU, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        vertexShader: 'varying float vF; varying float vH; varying float vP; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vec4 mv = viewMatrix * w; vec3 n = normalize(normalMatrix * mat3(instanceMatrix) * normal); vF = 1.0 - abs(dot(n, normalize(-mv.xyz))); vH = position.y; vP = instanceMatrix[3][0] * 1.7 + instanceMatrix[3][2]; gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uT; uniform float uI; varying float vF; varying float vH; varying float vP; void main(){ float pul = 0.75 + 0.25 * sin(uT * 1.3 + vP); vec3 c = mix(vec3(0.35, 0.8, 1.0), vec3(0.9, 1.0, 1.0), vH) * (0.25 + 0.7 * pow(vF, 2.0)) * (0.5 + 0.6 * uI) * pul; gl_FragColor = vec4(c, 1.0); }' });
      crM.fog = false; crM.toneMapped = false;
      var crI = new THREE.InstancedMesh(crG, crM, crys.length);
      crys.forEach(function (c, i) { tmpE.set(Math.cos(c[4]) * c[5], 0, Math.sin(c[4]) * c[5]); tmpQ.setFromEuler(tmpE); tmpS.set(c[3] * 0.13, c[3], c[3] * 0.13); tmpP.set(c[0], c[2], -c[1]); tmpM.compose(tmpP, tmpQ, tmpS); crI.setMatrixAt(i, tmpM); });
      crI.renderOrder = 6; crI.frustumCulled = false; group.add(crI);
      // 見晴らし窓の口から もれる青い光(回廊から見つけやすく)
      glowPoints(HALL.balc.map(function (b) { return [b.wall[0] - b.dir[0] * 1.0, b.wall[1] - b.dir[1] * 1.0, b.wall[2] + 2.6, 3, 0]; }), [0.3, 0.6, 0.95], 4.0, 6, 90, 0.3);
      // 山の上: 天窓のまわりの木の柵と札(落ちないように)
      var RF = SKY.r + 2.2, np2 = Math.ceil(TAU * RF / 2.2), fp = [];
      for (var f3 = 0; f3 < np2; f3++) { var a3 = f3 / np2 * TAU; fp.push([SKY.c[0] + Math.cos(a3) * RF, SKY.c[1] + Math.sin(a3) * RF]); }
      fp.forEach(function (q, i) {
        var q2 = fp[(i + 1) % fp.length], z1 = hTerr(q[0], q[1]), z2 = hTerr(q2[0], q2[1]);
        K.bx(surfOut, q[0], q[1], z1 - 0.4, z1 + 1.15, 0.16, 0.16, 0, oldW[0]);
        var mx = (q[0] + q2[0]) / 2, my = (q[1] + q2[1]) / 2, L3 = Math.hypot(q2[0] - q[0], q2[1] - q[1]), zm = (z1 + z2) / 2, ro = Math.atan2(q2[1] - q[1], q2[0] - q[0]);
        K.bx(surfOut, mx, my, zm + 0.95, zm + 1.07, L3 + 0.1, 0.09, ro, oldW[1]); K.bx(surfOut, mx, my, zm + 0.45, zm + 0.55, L3 + 0.1, 0.08, ro, oldW[1]);
      });
      var bp2 = []; for (f3 = 0; f3 < 24; f3++) { var a4 = f3 / 24 * TAU; bp2.push([SKY.c[0] + Math.cos(a4) * (RF - 0.3), SKY.c[1] + Math.sin(a4) * (RF - 0.3)]); }
      K.blockPoly(bp2, SKY.top - 12, SKY.top + 12);
      var sgp = [SKY.c[0] + (MX - SKY.c[0]) / Math.hypot(MX - SKY.c[0], MY - SKY.c[1]) * (RF + 0.6), SKY.c[1] + (MY - SKY.c[1]) / Math.hypot(MX - SKY.c[0], MY - SKY.c[1]) * (RF + 0.6)];
      K.bx(surfOut, sgp[0], sgp[1], hTerr(sgp[0], sgp[1]) - 0.3, hTerr(sgp[0], sgp[1]) + 1.5, 0.14, 0.14, 0, oldW[0]);
      var sgM = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 0.6), new THREE.MeshLambertMaterial({ map: signTex(360, 120, '#3e2c1e', '#f0dcb0', '光の天窓', 'のぞきこむと 下に 大空洞') }));
      sgM.position.set(sgp[0], hTerr(sgp[0], sgp[1]) + 1.7, -sgp[1]); sgM.lookAt(new THREE.Vector3(sgp[0] + (sgp[0] - SKY.c[0]), hTerr(sgp[0], sgp[1]) + 1.7, -(sgp[1] + (sgp[1] - SKY.c[1])))); scene.add(sgM);
      K.addMesh(surfOut, K.lam({ vertexColors: true }));
    }
    // ================= 大空洞への道しるべ(分かれ道ごと) =================
    var orbs = [];
    (KEI.guides || []).forEach(function (g) {
      var d = [g[3], g[4]], pr = [-d[1], d[0]], p = [g[0] + d[0] * 1.3 - pr[0] * 1.7, g[1] + d[1] * 1.3 - pr[1] * 1.7], z = g[2], dist = Math.max(10, Math.round(g[5] / 10) * 10);
      K.bx(wood2, p[0], p[1], z, z + 2.35, 0.14, 0.14, 0, oldW[0]);
      [1, -1].forEach(function (sd) {
        var n = [pr[0] * sd, pr[1] * sd], f = [-n[0], -n[1]], right = [f[1], -f[0]], toRight = d[0] * right[0] + d[1] * right[1] > 0;
        var tex = signTex(360, 96, '#1c2a3a', '#bfe8ff', toRight ? '大空洞 →' : '← 大空洞', '✨ 光の天窓まで あと ' + dist + 'm', 'bold 38px "Hiragino Sans", sans-serif');
        signAt(p[0] + n[0] * 0.03, p[1] + n[1] * 0.03, z + 2.05, p[0] + n[0] * 5, p[1] + n[1] * 5, 1.5, 0.4, tex, 1);
      });
      orbs.push([p[0], p[1], z + 2.6, 1.0, g[5] * 0.1]);
    });
    if (orbs.length) glowPoints(orbs, [0.35, 0.78, 1.0], 4.0, 7, 90, 1.4);
    toMesh(wood2, MAT_DECO);

    // ================= 2026-12-04 鉄のランタン(壁の腕・柱・吊り・置き) =================
    function mergeGeos(list) {        // [geometry, 色[r,g,b]] を ひとつに(aAlb つき)
      var P_ = [], N_ = [], C_ = [];
      list.forEach(function (it) {
        var g = it[0].index ? it[0].toNonIndexed() : it[0]; g.computeVertexNormals();
        var p = g.attributes.position, n = g.attributes.normal;
        for (var i = 0; i < p.count; i++) { P_.push(p.getX(i), p.getY(i), p.getZ(i)); N_.push(n.getX(i), n.getY(i), n.getZ(i)); C_.push(it[1][0], it[1][1], it[1][2]); }
      });
      var bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(P_, 3)); bg.setAttribute('normal', new THREE.Float32BufferAttribute(N_, 3)); bg.setAttribute('aAlb', new THREE.Float32BufferAttribute(C_, 3)); bg.setAttribute('color', new THREE.Float32BufferAttribute(C_, 3));
      return bg;
    }
    var IRONC = [0.075, 0.065, 0.058];
    var lanternGeo = (function () {
      var L = [];
      function bxg(w, h, d, x, y, z) { var g = new THREE.BoxGeometry(w, h, d); g.translate(x, y, z); return g; }
      L.push([bxg(0.31, 0.04, 0.31, 0, 0.02, 0), IRONC]);
      [[-1, -1], [1, -1], [1, 1], [-1, 1]].forEach(function (k) { L.push([bxg(0.028, 0.37, 0.028, k[0] * 0.128, 0.225, k[1] * 0.128), IRONC]); });
      L.push([bxg(0.32, 0.03, 0.32, 0, 0.425, 0), IRONC]);
      var roof = new THREE.ConeGeometry(0.22, 0.15, 4, 1); roof.rotateY(Math.PI / 4); roof.translate(0, 0.515, 0); L.push([roof, IRONC]);
      var tor = new THREE.TorusGeometry(0.045, 0.012, 4, 10); tor.translate(0, 0.635, 0); L.push([tor, IRONC]);
      [-1, 1].forEach(function (k) { L.push([bxg(0.24, 0.015, 0.012, 0, 0.22, k * 0.128), IRONC]); L.push([bxg(0.012, 0.015, 0.24, k * 0.128, 0.22, 0), IRONC]); });
      return mergeGeos(L);
    })();
    var glassMatOf = function (outdoor) {
      var m = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uO: { value: outdoor ? 1 : 0 } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vU; varying float vP; varying vec3 vC; void main(){ vU = uv; vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vP = dot(w.xyz, vec3(0.31, 0.17, 0.43));' +
          '\n#ifdef USE_INSTANCING_COLOR\n vC = instanceColor;\n#else\n vC = vec3(1.0, 0.62, 0.28);\n#endif\n gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform float uT; uniform float uO; varying vec2 vU; varying float vP; varying vec3 vC; void main(){ vec2 q = abs(vU - vec2(0.5, 0.42)) * 2.0;' +
          ' float e = (1.0 - q.x * 0.75) * (1.0 - min(q.y, 1.0) * 0.6); float fl = 0.88 + 0.07 * sin(uT * 7.7 + vP) + 0.05 * sin(uT * 13.1 + vP * 2.3);' +
          ' vec3 c = vC * (0.18 + 0.5 * e * e) * fl * (uO > 0.5 ? 1.4 : 1.0); gl_FragColor = vec4(c, 1.0); }' });
      m.fog = false; m.toneMapped = false; return m;
    };
    var glassGeo = new THREE.BoxGeometry(0.235, 0.36, 0.235); glassGeo.translate(0, 0.225, 0);
    var LANS = (KEI.lanterns || []).map(function (L) { return { x: L[0], y: L[1], z: L[2], s: L[3], t: L[4], dx: L[5], dy: L[6], wx: L[8], wy: L[9], zf: L[10] }; });
    SHOPITEM.forEach(function (it) { if (it[7] === 9) LANS.push({ x: it[0], y: it[1], z: it[2], s: it[3], t: 3, dx: 1, dy: 0, tint: [it[4], it[5], it[6]] }); });
    var ironG = new Geo(), IRH = hex('#141210');
    var lanFrames = new THREE.InstancedMesh(lanternGeo, MAT_FORM, LANS.length), lanGlass = new THREE.InstancedMesh(glassGeo, glassMatOf(false), LANS.length);
    LANS.forEach(function (L, i) {
      var sc = clamp(1.05 * L.s, 0.7, 2.1), yaw = Math.atan2(L.dy, L.dx);
      tmpE.set(0, yaw, 0); tmpQ.setFromEuler(tmpE); tmpS.set(sc, sc, sc); tmpP.set(L.x, L.z, -L.y); tmpM.compose(tmpP, tmpQ, tmpS);
      lanFrames.setMatrixAt(i, tmpM); lanGlass.setMatrixAt(i, tmpM);
      lanFrames.setColorAt(i, tmpC.setRGB(Math.min(4, lightAt(L.x, L.y, L.z + 0.3 * sc) * 0.35 + 0.05), 0.85, 0.5));
      var tc = L.tint || [1.0, 0.62, 0.28]; lanGlass.setColorAt(i, tmpC.setRGB(tc[0], tc[1], tc[2]));
      var topZ = L.z + 0.66 * sc;
      if (L.t === 0) {         // 壁の腕
        var mx = (L.wx + L.x) / 2, my = (L.wy + L.y) / 2, ln = Math.hypot(L.x - L.wx, L.y - L.wy) + 0.1, ro = Math.atan2(L.y - L.wy, L.x - L.wx);
        K.bx(ironG, mx, my, topZ + 0.1, topZ + 0.15, ln, 0.045, ro, IRH);
        K.bx(ironG, L.wx + Math.cos(ro) * 0.04, L.wy + Math.sin(ro) * 0.04, topZ - 0.35, topZ + 0.22, 0.05, 0.16, ro, IRH);
        var bm = [L.wx + (L.x - L.wx) * 0.45, L.wy + (L.y - L.wy) * 0.45]; K.bx(ironG, bm[0], bm[1], topZ - 0.12, topZ + 0.1, 0.04, 0.04, ro, IRH);
        K.bx(ironG, L.x, L.y, topZ - 0.02, topZ + 0.12, 0.025, 0.025, 0, IRH);
      } else if (L.t === 1 && L.zf !== undefined) {   // 柱
        K.bx(ironG, L.x, L.y, L.zf, L.zf + 0.14, 0.26, 0.26, yaw, IRH); K.bx(ironG, L.x, L.y, L.zf, L.z, 0.075, 0.075, yaw, IRH);
        K.bx(ironG, L.x, L.y, L.z - 0.04, L.z + 0.005, 0.2, 0.2, yaw, IRH);
      } else if (L.t === 2 && L.zf !== undefined) {   // 吊り(くさり)
        K.bx(ironG, L.x, L.y, topZ, L.zf, 0.03, 0.03, 0, IRH);
      }
    });
    lanFrames.instanceMatrix.needsUpdate = true; lanFrames.instanceColor.needsUpdate = true; group.add(lanFrames);
    lanGlass.instanceMatrix.needsUpdate = true; if (lanGlass.instanceColor) lanGlass.instanceColor.needsUpdate = true; lanGlass.renderOrder = 6; group.add(lanGlass);
    splitInst(lanFrames, 28, 70); splitInst(lanGlass, 28, 0);      // 2026-12-06 重さ: ランタンも ます目に分ける(わくは 70m より先は描かない。光るガラスは 遠くても見える)
    toMesh(ironG, MAT_DECO, { gain: 0.5, ao: 0.8 });

    // ================= 宝石の材料(水晶・あめ・鉱石) =================
    var gemU = { uT: U.uT, uI: { value: 1 } };
    function gemMat(add) {
      var m = new THREE.ShaderMaterial({ uniforms: gemU, transparent: true, depthWrite: !add, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending,
        vertexShader: 'varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vP; varying float vH; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vec4 mv = viewMatrix * w;' +
          ' vN = normalize(normalMatrix * mat3(instanceMatrix) * normal); vV = normalize(-mv.xyz); vP = dot(instanceMatrix[3].xyz, vec3(0.37, 0.11, 0.53)); vH = clamp(position.y, 0.0, 1.0);' +
          '\n#ifdef USE_INSTANCING_COLOR\n vC = instanceColor;\n#else\n vC = vec3(0.7, 0.9, 1.0);\n#endif\n gl_Position = projectionMatrix * mv; }',
        fragmentShader: 'uniform float uT; uniform float uI; varying vec3 vN; varying vec3 vV; varying vec3 vC; varying float vP; varying float vH;' +
          'void main(){ vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; float f = 1.0 - abs(dot(n, normalize(vV))); float fr = pow(f, 1.6);' +
          ' float pul = 0.78 + 0.22 * sin(uT * 1.1 + vP * 7.0); float facet = 0.85 + 0.15 * sin(dot(n, vec3(9.0, 13.0, 7.0)));' +
          ' vec3 c = vC * (0.16 + 0.5 * fr + 0.38 * vH) * pul * facet * uI + vec3(1.0) * pow(f, 7.0) * 0.4;' +
          ' float sp = pow(max(dot(n, normalize(vec3(0.3, 0.9, 0.4))), 0.0), 40.0); c += vec3(1.0) * sp * 0.5;' +
          ' gl_FragColor = vec4(c, ' + (add ? '1.0' : '0.62 + 0.35 * fr') + '); }' });
      m.fog = false; m.toneMapped = false; return m;
    }
    var prismGeo = (function () { var a = new THREE.CylinderGeometry(0.5, 0.5, 0.78, 6, 1); a.translate(0, 0.39, 0); var b2 = new THREE.ConeGeometry(0.5, 0.22, 6, 1); b2.translate(0, 0.89, 0); return mergeGeos([[a, [1, 1, 1]], [b2, [1, 1, 1]]]); })();
    var beadGeo = new THREE.IcosahedronGeometry(0.5, 1); beadGeo.translate(0, 0.5, 0);
    var boxGlowGeo = new THREE.BoxGeometry(1, 1, 1); boxGlowGeo.translate(0, 0.5, 0);
    function gems(list, geo, add) {        // list: [x, y, z, 太さ, 高さ, かたむき, 向き, r, g, b]
      if (!list.length) return null;
      var im = new THREE.InstancedMesh(geo, gemMat(add), list.length);
      list.forEach(function (c, i) {
        tmpE.set(Math.cos(c[6]) * c[5], c[6] * 0.7, Math.sin(c[6]) * c[5], 'YXZ'); tmpQ.setFromEuler(tmpE); tmpS.set(c[3], c[4], c[3]); tmpP.set(c[0], c[2], -c[1]); tmpM.compose(tmpP, tmpQ, tmpS);
        im.setMatrixAt(i, tmpM); im.setColorAt(i, tmpC.setRGB(c[7], c[8], c[9]));
      });
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.renderOrder = 6; im.frustumCulled = false; group.add(im); return im;
    }
    // お店の品物
    var SI1 = [], SI2 = [], SI3 = [];
    SHOPITEM.forEach(function (it) {
      if (it[7] === 9) return;
      if (it[7] === 1 || it[7] === 2) SI1.push([it[0], it[1], it[2], it[3] * (it[7] === 2 ? 1.2 : 0.8), it[3] * (it[7] === 2 ? 1.6 : 0.8), 0, rr() * TAU, it[4], it[5], it[6]]);
      else if (it[7] === 3) SI3.push([it[0], it[1], it[2], 0.8, 1.0, 0, 0, it[4], it[5], it[6]]);
      else if (it[7] === 4) SI2.push([it[0], it[1], it[2], it[3] * 0.32, it[3], 0.25 * (rr() - 0.5), rr() * TAU, it[4], it[5], it[6]]);
    });
    gems(SI1, beadGeo, false); gems(SI2, prismGeo, false); gems(SI3, boxGlowGeo, true);

    // ================= 水晶の庭(大広間) =================
    var GDN = [], GDN_B = [];
    if (HALL.garden) {
      var GA = HALL.garden, PAL = [[0.72, 0.45, 1.0], [0.85, 0.6, 1.0], [0.6, 0.85, 1.0], [1.0, 0.7, 0.85], [0.9, 0.95, 1.0]];
      for (var gk = 0; gk < GA.n; gk++) {
        var ga = rr() * TAU, gr = Math.sqrt(rr()) * GA.r, gq = P(GA.local[0] + Math.cos(ga) * gr, GA.local[1] + Math.sin(ga) * gr), gz = hallFloor(gq[0], gq[1]);
        if (gz === null) continue;
        var pc = PAL[gk % PAL.length], nc = 3 + Math.floor(rr() * 5), big = rr() < 0.3 ? 2.2 : 1;
        for (var ci = 0; ci < nc; ci++) { var h = (0.4 + rr() * 1.3) * big; GDN.push([gq[0] + (rr() - 0.5) * 0.6, gq[1] + (rr() - 0.5) * 0.6, gz - 0.1, h * 0.28, h, 0.15 + rr() * 0.5, rr() * TAU, pc[0], pc[1], pc[2]]); }
        if (big > 1) GDN_B.push([gq[0], gq[1], gz, 1.0]);
      }
      gems(GDN, prismGeo, false);
      GDN_B.forEach(function (q) { var bp = []; for (var i = 0; i < 8; i++) { var a = i / 8 * TAU; bp.push([q[0] + Math.cos(a) * 1.0, q[1] + Math.sin(a) * 1.0]); } K.blockPoly(bp, q[2] - 1, q[2] + 3); });
    }

    // ================= 巨大水晶の間(ナイカの洞窟のような 交差する柱) =================
    var CRY = (KEI.cells || []).filter(function (c) { return c.kind === 'crystal'; })[0], CRYB = [];
    if (CRY) {
      var cc = Math.cos(CRY.rot), cs = Math.sin(CRY.rot), cr2 = K.rnd(9187);
      var cw = function (u, w) { return [CRY.c[0] + u * cc - w * cs, CRY.c[1] + u * cs + w * cc]; };
      for (var bi = 0; bi < 46; bi++) {
        var th = cr2() * TAU, ph = (cr2() - 0.5) * 0.9, zb = CRY.z + 0.2 + cr2() * CRY.h * 0.65;
        var s0 = cw(Math.cos(th) * CRY.ra * 0.92, Math.sin(th) * CRY.rb * 0.92);
        var tgt = cw((cr2() - 0.5) * CRY.ra * 0.8, (cr2() - 0.5) * CRY.rb * 0.8), dz = (cr2() - 0.35) * 5;
        var len = 4 + cr2() * 11, rad = 0.25 + cr2() * 0.85, dx = tgt[0] - s0[0], dy = tgt[1] - s0[1], dl = Math.hypot(dx, dy) + 1e-6;
        var d3 = [dx / dl, dy / dl, dz / Math.max(dl, 4)], n3 = Math.hypot(d3[0], d3[1], d3[2]); d3 = [d3[0] / n3, d3[1] / n3, d3[2] / n3];
        // 歩く所(まん中・低い所)にかかる柱は 高く持ち上げる
        var mid = [s0[0] + d3[0] * len * 0.6, s0[1] + d3[1] * len * 0.6], ml = Math.hypot(mid[0] - CRY.c[0], mid[1] - CRY.c[1]);
        if (ml < Math.min(CRY.ra, CRY.rb) * 0.75 && zb + d3[2] * len * 0.6 < CRY.z + 4.0) { zb = CRY.z + 4.2 + cr2() * 3.5; d3[2] = Math.abs(d3[2]) * 0.3; }
        CRYB.push({ p: [s0[0], s0[1], zb], d: d3, len: len, r: rad });
      }
      // 2026-12-06 細かく描き直し: 前は 6角の筒に うすい ふた(箱に見えた)。
      //   いまは 平たい6角の刃の形(セレナイトらしく)・先は とがった くさび・たてに 8段(すじの陰が出る)・根もとに 小さな結晶の かたまり
      var bg = new THREE.CylinderGeometry(1, 1, 1, 6, 8); bg.translate(0, 0.5, 0);
      var tip = new THREE.ConeGeometry(1, 0.16, 6, 2); tip.translate(0, 1.08, 0);
      [bg, tip].forEach(function (g) { var pp = g.attributes.position; for (var i = 0; i < pp.count; i++) { pp.setZ(i, pp.getZ(i) * 0.58); var y = pp.getY(i); if (y > 1.0) pp.setX(i, pp.getX(i) * (1 - (y - 1.0) * 2.5)); } });
      var cgeo = mergeGeos([[bg, [1, 1, 1]], [tip, [1, 1, 1]]]);
      // 根もとの 小さな結晶(柱1本に 3〜5本・壁から 生えているように)
      var root = [];
      CRYB.forEach(function (B) { var nk = 3 + Math.floor(cr2() * 3); for (var k = 0; k < nk; k++) { var a2 = cr2() * TAU, rr2 = B.r * (0.9 + cr2() * 0.8); root.push({ p: [B.p[0] + Math.cos(a2) * rr2, B.p[1] + Math.sin(a2) * rr2, B.p[2] + (cr2() - 0.5) * B.r], d: [B.d[0] + (cr2() - 0.5) * 0.9, B.d[1] + (cr2() - 0.5) * 0.9, B.d[2] + (cr2() - 0.3) * 0.9], len: 0.8 + cr2() * 2.2, r: B.r * (0.18 + cr2() * 0.25) }); } });
      // 石膏(セレナイト)の柱: 乳白色・中に金色の光・たての すじ・ふちが光る・ときどき 光が根もとから先へ走る
      var selU = { uT: U.uT, uCam: U.uCam };
      var selM = new THREE.ShaderMaterial({ uniforms: selU, transparent: true, depthWrite: true, side: THREE.DoubleSide,
        vertexShader: 'varying vec3 vN; varying vec3 vW; varying float vH; varying float vL; varying float vP; varying vec3 vO; void main(){ vec4 w = modelMatrix * instanceMatrix * vec4(position, 1.0); vW = w.xyz; vO = position;' +
          ' vN = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vH = position.y; vP = dot(instanceMatrix[3].xyz, vec3(0.37, 0.11, 0.53));' +
          '\n#ifdef USE_INSTANCING_COLOR\n vL = instanceColor.x;\n#else\n vL = 1.0;\n#endif\n gl_Position = projectionMatrix * viewMatrix * w; }',
        fragmentShader: 'uniform float uT; uniform vec3 uCam; varying vec3 vN; varying vec3 vW; varying float vH; varying float vL; varying float vP; varying vec3 vO;' +
          'void main(){ vec3 n = normalize(vN); vec3 v = normalize(uCam - vW); if (dot(n, v) < 0.0) n = -n; float f = 1.0 - max(dot(n, v), 0.0);' +
          ' float st = 0.72 + 0.28 * sin(vH * 46.0 + vP * 3.0) * sin(vH * 13.0 - vP) + 0.08 * sin(vO.x * 60.0 + vH * 7.0);' +
          ' float glow = 0.5 + 0.5 * sin(uT * 0.7 + vP * 5.0 + vH * 4.0);' +
          ' float run = smoothstep(0.10, 0.0, abs(fract(uT * 0.09 + vP * 0.13) * 1.6 - 0.3 - vH));' +
          ' float edge = smoothstep(0.80, 0.97, max(abs(vO.x) * 1.15, abs(vO.z) * 1.9));' +
          ' vec3 milky = vec3(0.93, 0.89, 0.78); vec3 inner = vec3(1.0, 0.68, 0.32);' +
          ' vec3 c = milky * (0.10 + 0.55 * pow(f, 1.5)) * st * (0.6 + 0.5 * vL) + inner * (0.12 + 0.14 * glow) * (1.0 - f * 0.6);' +
          ' c += vec3(1.0, 0.95, 0.85) * edge * (0.18 + 0.2 * vL) + vec3(1.0, 0.78, 0.4) * run * 0.9;' +
          ' float d = length(uCam - vW); c += vec3(1.0, 0.8, 0.55) * pow(max(dot(n, v), 0.0), 18.0) * 0.5 / (1.0 + d * d / 30.0);' +
          ' c = vec3(1.0) - exp(-c * 1.6); gl_FragColor = linearToOutputTexel(vec4(c, 0.55 + 0.4 * f + 0.05 * edge)); }' });
      selM.fog = false; selM.toneMapped = false;
      var allB = CRYB.concat(root);
      var cim = new THREE.InstancedMesh(cgeo, selM, allB.length), up = new THREE.Vector3(0, 1, 0), dv = new THREE.Vector3(), tq2 = new THREE.Quaternion();
      allB.forEach(function (B, i) {
        dv.set(B.d[0], B.d[2], -B.d[1]).normalize(); tmpQ.setFromUnitVectors(up, dv); tq2.setFromAxisAngle(up, (i * 2.399) % TAU); tmpQ.multiply(tq2); tmpS.set(B.r, B.len, B.r); tmpP.set(B.p[0], B.p[2], -B.p[1]); tmpM.compose(tmpP, tmpQ, tmpS);
        cim.setMatrixAt(i, tmpM); var mp = [B.p[0] + B.d[0] * B.len * 0.5, B.p[1] + B.d[1] * B.len * 0.5, B.p[2] + B.d[2] * B.len * 0.5]; cim.setColorAt(i, tmpC.setRGB(Math.min(1.5, lightAt(mp[0], mp[1], mp[2]) * 0.8 + 0.25), 0, 0));
      });
      cim.instanceMatrix.needsUpdate = true; cim.instanceColor.needsUpdate = true; cim.renderOrder = 6; group.add(cim);
      // 床の小さな水晶と きらきら
      var small = [];
      for (var sk = 0; sk < 90; sk++) { var u = (cr2() - 0.5) * 2 * CRY.ra * 0.85, w2 = (cr2() - 0.5) * 2 * CRY.rb * 0.85; if ((u / CRY.ra) * (u / CRY.ra) + (w2 / CRY.rb) * (w2 / CRY.rb) > 0.75) { var p = cw(u, w2), h2 = 0.3 + cr2() * 1.2; small.push([p[0], p[1], CRY.z - 0.1, h2 * 0.25, h2, 0.2 + cr2() * 0.6, cr2() * TAU, 0.95, 0.88, 0.7]); } }
      gems(small, prismGeo, false);
      glowPoints((function () { var a = []; for (var i = 0; i < 260; i++) { var p = cw((cr2() - 0.5) * 2 * CRY.ra * 0.9, (cr2() - 0.5) * 2 * CRY.rb * 0.9); a.push([p[0], p[1], CRY.z + 0.5 + cr2() * CRY.h * 0.8, 0.5 + cr2(), cr2() * 6]); } return a; })(), [1.0, 0.92, 0.7], 0.8, 1.2, 3.5, 2.2);
    }

    // ================= 白糸の滝 =================
    var FALLU = null;
    if (HALL.fall && HALL.terr) {
      var FLc = HALL.fall, w0 = FLc.wall, f0 = FLc.foot, ztop = HF + FLc.h, zbot = HF + HALL.terr.top - 0.04;
      var hd = [f0[0] - w0[0], f0[1] - w0[1]], hl = Math.hypot(hd[0], hd[1]) + 1e-6, nr = [-hd[1] / hl, hd[0] / hl];
      var inn = [HALL.c[0] - w0[0], HALL.c[1] - w0[1]], il = Math.hypot(inn[0], inn[1]); inn = [inn[0] / il, inn[1] / il];
      var start = [w0[0] - inn[0] * 1.2, w0[1] - inn[1] * 1.2];
      FALLU = { uT: U.uT, uI: { value: 1 } };
      [[1.0, 1.0, 0], [1.7, 0.45, 0.6], [0.55, 0.9, 1.7]].forEach(function (Ly) {
        var N = 40, pos = [], uv = [], idx = [];
        for (var i = 0; i <= N; i++) {
          var s = i / N, k = Math.sqrt(s), cx = start[0] + (f0[0] - start[0]) * k, cy = start[1] + (f0[1] - start[1]) * k, z = ztop - (ztop - zbot) * s, wd = (1.1 + 1.3 * s) * Ly[0];
          var nx = -(f0[1] - start[1]), ny = f0[0] - start[0], nl = Math.hypot(nx, ny) + 1e-6; nx /= nl; ny /= nl;
          pos.push(cx + nx * wd, z, -(cy + ny * wd), cx - nx * wd, z, -(cy - ny * wd)); uv.push(0, s, 1, s);
          if (i < N) { var a = i * 2; idx.push(a, a + 1, a + 3, a, a + 3, a + 2); }
        }
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
        var m = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uI: FALLU.uI, uA: { value: Ly[1] }, uS: { value: Ly[2] } }, transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending,
          vertexShader: 'varying vec2 vU; void main(){ vU = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
          fragmentShader: 'uniform float uT; uniform float uI; uniform float uA; uniform float uS; varying vec2 vU;' +
            'float h(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }' +
            'float n(vec2 p){ vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }' +
            'void main(){ float x = vU.x, y = vU.y; float edge = smoothstep(0.0, 0.18, x) * smoothstep(1.0, 0.82, x);' +
            ' float st = n(vec2(x * 26.0 + uS * 7.0, y * 2.2 - uT * (2.2 + uS))) * 0.55 + n(vec2(x * 70.0, y * 7.0 - uT * 4.6)) * 0.45;' +
            ' float a = edge * smoothstep(0.42, 0.95, st) * uA * (0.55 + 0.45 * smoothstep(0.0, 0.08, y)) * (1.0 + y * 0.3);' +
            ' vec3 c = mix(vec3(0.35, 0.5, 0.6), vec3(0.95, 0.93, 0.86), st * st) * a * 0.48 * uI; gl_FragColor = vec4(c, 1.0); }' });
        m.fog = false; m.toneMapped = false; var fm = new THREE.Mesh(g, m); fm.renderOrder = 7; fm.frustumCulled = false; group.add(fm);
      });
      // しぶき(はね上がる 水の粒)と もや
      (function () {
        var n = 420, pos = new Float32Array(n * 3), a = new Float32Array(n * 4);
        for (var i = 0; i < n; i++) { a[i * 4] = rr() * TAU; a[i * 4 + 1] = 0.6 + rr() * 2.2; a[i * 4 + 2] = rr(); a[i * 4 + 3] = 1.5 + rr() * 2.5; }
        var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('aD', new THREE.BufferAttribute(a, 4));
        var m = new THREE.ShaderMaterial({ uniforms: { uT: U.uT, uB: { value: new THREE.Vector3(f0[0], zbot, -f0[1]) } }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
          vertexShader: 'attribute vec4 aD; uniform float uT; uniform vec3 uB; varying float vA; void main(){ float t = fract(aD.z + uT / aD.w * 1.6); float sp = aD.y;' +
            ' vec3 p = uB + vec3(cos(aD.x) * sp * t * 1.4, (sp * 1.6) * t - 4.9 * t * t * 0.9 + 0.1, sin(aD.x) * sp * t * 1.4); vec4 mv = viewMatrix * vec4(p, 1.0);' +
            ' gl_PointSize = clamp(42.0 / -mv.z, 1.0, 5.0); vA = (1.0 - t) * smoothstep(0.0, 0.05, t); gl_Position = projectionMatrix * mv; }',
          fragmentShader: 'varying float vA; void main(){ float d = length(gl_PointCoord - 0.5) * 2.0; float a = exp(-d * d * 4.0) * vA * 0.4; gl_FragColor = vec4(vec3(0.75, 0.85, 0.95) * a, 1.0); }' });
        m.fog = false; m.toneMapped = false; var pt = new THREE.Points(g, m); pt.frustumCulled = false; pt.renderOrder = 8; group.add(pt);
      })();
      glowPoints((function () { var a = []; for (var i = 0; i < 26; i++) { var r = rr() * 3.2, an = rr() * TAU; a.push([f0[0] + Math.cos(an) * r, f0[1] + Math.sin(an) * r, zbot + 0.3 + rr() * 2.5, 6 + rr() * 6, rr() * 6]); } return a; })(), [0.13, 0.15, 0.17], 1.6, 8, 90, 0.4);
    }

    // ================= 名所の立て札 =================
    var wood3 = new Geo();
    function signPost(x, y, z, tx, ty, t1, t2) {
      K.bx(wood3, x, y, z, z + 1.45, 0.14, 0.14, 0, oldW[0]);
      signAt(x, y, z + 1.55, tx, ty, 1.8, 0.56, signTex(360, 112, '#3a2a1c', '#f3d98a', t1, t2), 1);
    }
    if (HALL.fall) { var sf = P(HALL.terr.c[0] + HALL.terr.ax[0] * 26, HALL.terr.c[1] + HALL.terr.ax[1] * 26); signPost(sf[0], sf[1], hallFloor(sf[0], sf[1]) || HF, HALL.c[0], HALL.c[1], HALL.fall.name + ' と 段々の池', '石灰が つくった 白い段々'); }
    if (HALL.mound) { var sm = P(HALL.mound.local[0] - HALL.mound.r - 1.2, HALL.mound.local[1] + 1.5); signPost(sm[0], sm[1], hallFloor(sm[0], sm[1]) || HF, HALL.c[0], HALL.c[1], HALL.mound.name, 'てっぺんから 大空洞が 見わたせます'); }
    if (HALL.forest) { var sfo = P(HALL.forest.local[0] - HALL.forest.r - 1.0, HALL.forest.local[1] - 2); signPost(sfo[0], sfo[1], hallFloor(sfo[0], sfo[1]) || HF, HALL.c[0], HALL.c[1], '石筍の森', '何万年も かけて のびた 石の木'); }
    if (HALL.garden) { var sgd = P(HALL.garden.local[0] + HALL.garden.r + 1.2, HALL.garden.local[1] + 1); signPost(sgd[0], sgd[1], hallFloor(sgd[0], sgd[1]) || HF, HALL.c[0], HALL.c[1], '水晶の庭', 'むらさき水晶と すき通る水晶'); }
    if (HALL.bridge && HALL.bridge.p.length) { var bpe = HALL.bridge.p[0], bp1 = HALL.bridge.p[1]; signPost(bpe[0] + (bpe[1] - bp1[1]) * 0.5, bpe[1] - (bpe[0] - bp1[0]) * 0.5, bpe[2], bp1[0], bp1[1], HALL.bridge.name, '光の柱の そばを わたる'); }
    if (CRY) { signPost(CRY.door[0] + CRY.dir[1] * 1.8, CRY.door[1] - CRY.dir[0] * 1.8, CRY.z, CRY.door[0] - CRY.dir[0] * 4, CRY.door[1] - CRY.dir[1] * 4, CRY.name, 'メキシコの ナイカの洞窟のように'); }
    (KEI.cells || []).forEach(function (c) { if (c.kind === 'organ' || c.kind === 'game') signPost(c.door[0] + c.dir[1] * 1.6, c.door[1] - c.dir[0] * 1.6, c.z, c.door[0] - c.dir[0] * 4, c.door[1] - c.dir[1] * 4, c.name, c.kind === 'organ' ? '鍾乳石を さわると 音が鳴ります' : 'ろうそくを ぜんぶ 灯してね'); });
    toMesh(wood3, MAT_DECO);

    // 石の橋の ロープの手すり(柱のランタンを つなぐ)
    if (HALL.bridge && HALL.bridge.p.length > 2) {
      var ropeG = new Geo(), BPT = HALL.bridge.p, bw = HALL.bridge.w * 0.36;
      [-1, 1].forEach(function (sd) {
        for (var i = 0; i < BPT.length - 1; i++) {
          var A = BPT[i], B = BPT[i + 1], d = [B[0] - A[0], B[1] - A[1]], L = Math.hypot(d[0], d[1]); d = [d[0] / L, d[1] / L];
          var nr2 = [-d[1] * sd * bw, d[0] * sd * bw], m2 = [(A[0] + B[0]) / 2 + nr2[0], (A[1] + B[1]) / 2 + nr2[1]], zm = (A[2] + B[2]) / 2;
          K.bx(ropeG, m2[0], m2[1], zm + 0.88, zm + 0.93, L + 0.05, 0.04, Math.atan2(d[1], d[0]), hex('#6a4a2a'));
          K.bx(ropeG, m2[0], m2[1], zm + 0.45, zm + 0.49, L + 0.05, 0.035, Math.atan2(d[1], d[0]), hex('#6a4a2a'));
        }
      });
      toMesh(ropeG, MAT_DECO, { gain: 0.7 });
    }

    // ================= 動き =================
    var hand = 0, lastArea = '', inside = false, flAttr = flames.userData.attr, glAttr = glows.userData.attr;
    var AREAS = [
      { n: '天空の石橋(光の柱のそば・高さ 約22m)', f: function (x, y, g) { if (!HALL.bridge || !HALL.bridge.p.length) return false; for (var i = 0; i < HALL.bridge.p.length; i++) { var q = HALL.bridge.p[i]; if (Math.hypot(x - q[0], y - q[1]) < 3.4 && Math.abs(g - q[2]) < 1.5) return true; } return false; } },
      { n: '見晴らしの岩山', f: function (x, y, g) { var m = HALL.mound; if (!m) return false; var l = Lc(x, y); return Math.hypot(l[0] - m.local[0], l[1] - m.local[1]) < m.r * 0.6 && g > HF + 1.5; } },
      { n: '白糸の滝 と 段々の池', f: function (x, y, g) { var t = HALL.terr; if (!t) return false; var l = Lc(x, y); return Math.hypot(l[0] - t.c[0], l[1] - t.c[1]) < t.r0 + t.n * t.dr && g > HF + 0.2 && g < HF + 4.5; } },
      { n: '石筍の森', f: function (x, y, g) { var m = HALL.forest; if (!m) return false; var l = Lc(x, y); return Math.hypot(l[0] - m.local[0], l[1] - m.local[1]) < m.r + 1 && g < HF + 3; } },
      { n: '水晶の庭', f: function (x, y, g) { var m = HALL.garden; if (!m) return false; var l = Lc(x, y); return Math.hypot(l[0] - m.local[0], l[1] - m.local[1]) < m.r + 1.5 && g < HF + 3; } },
      { n: '巨大水晶の間', f: function (x, y, g) { if (!CRY) return false; return Math.hypot(x - CRY.c[0], y - CRY.c[1]) < CRY.ra + 1 && Math.abs(g - CRY.z) < 3; } },
      { n: '大空洞 ・ 光の天窓(天井の高さ 約50m)', f: function (x, y, g) { var l = Lc(x, y), u = (l[0] - HL[0]) / HALL.ra, w = (l[1] - HL[1]) / HALL.rb; return u * u + w * w < 1 && g < HF + 7; } },
      { n: '地底湖 ・ 浮かぶろうそく', f: function (x, y, g) { var l = Lc(x, y), u = (l[0] - LK.local[0]) / LK.ra, w = (l[1] - LK.local[1]) / LK.rb; return u * u + w * w < 1.2 && g < LK.water + 3; } },
      { n: '大空洞の回廊(ぐるっと1周)', f: function (x, y, g) { var l = Lc(x, y), u = (l[0] - HL[0]) / 50, w = (l[1] - HL[1]) / 44; var r = Math.sqrt(u * u + w * w); return r > 0.85 && r < 1.15 && g > 12 && g < 20; } },
      { n: '映画館の通り', f: function (x, y, g) { var l = Lc(x, y); return Math.abs(l[0] - 52) < 5 && Math.abs(l[1]) < 42 && Math.abs(g - 12) < 1.5; } },
      { n: '百枚皿(水のたまった石の段々)', f: function (x, y, g) { var l = Lc(x, y); return l[0] > 180 && l[0] < 204 && l[1] > 28 && l[1] < 70 && g < -5; } }
    ];
    var chunkTick = 0, DEEP = { on: false, n: 0, L: 5 }, MOUTH = P(2, 0);
    function markDeep() {      // 地下の物・明かり・空の玉(半径 3000m より大きい)を 層 DEEP にも入れる
      group.traverse(function (o) { o.layers.enable(DEEP.L); });
      scene.traverse(function (o) {
        if (o.isLight || o.isCamera) { o.layers.enable(DEEP.L); return; }
        if (o.parent !== scene || o === group) return;
        var g = o.geometry; if (!g) return; if (!g.boundingSphere) g.computeBoundingSphere();
        if (g.boundingSphere && g.boundingSphere.radius > 3000) o.layers.enable(DEEP.L);
      });
    }
    K.TICKS.push(function (dt, t) {
      U.uT.value = t; screens.forEach(function (u) { u.t.value = t; });
      var tm = window.__obra && window.__obra.state ? window.__obra.state().time : 'day';
      if (tm !== BEAM.tm) {
        BEAM.tm = tm; var bc = tm === 'night' ? [0.55, 0.68, 1.0, 0.5] : (tm === 'sunset' ? [1.0, 0.62, 0.36, 0.75] : [1.0, 0.93, 0.78, 1.0]);
        BEAM.col.setRGB(bc[0], bc[1], bc[2]); U.uBeamCol.value.copy(BEAM.col); BEAM.I = bc[3]; U.uBeamI.value = bc[3]; beamMats.forEach(function (u) { u.uI.value = bc[3]; });
      }
      var p = host.getPos(), cam = host.camera ? host.camera.position : null;
      if (cam) U.uCam.value.copy(cam); else U.uCam.value.set(p.x, p.g + 1.6, -p.y);
      var d = Math.hypot(p.x - HALL.c[0], p.y - HALL.c[1]);
      group.visible = d < 420;
      var under = p.g < hTerr(p.x, p.y) - 2.5 && d < 260;
      hand += ((under ? 1 : 0) - hand) * Math.min(1, dt * 2); U.uLan.value = hand * 0.16;
      if (under && !inside && host.hint) host.hint('地下の鍾乳洞 ・ アリの巣の迷路');
      if (under !== inside) scene.children.forEach(function (o) { if (o.userData && o.userData.sea) o.visible = !under; });   // 海の面は地下まで のびているので隠す
      if (under !== inside && host.camera) { host.camera.near = under ? 0.07 : 0.3; host.camera.updateProjectionMatrix(); }   // 2026-12-05 地下では カメラの手前の切り取りを短く(近くの岩が切れて 外が見えないように)
      inside = under;
      // 2026-12-06 ツチボタルの光の波: 48秒ごとに 天窓から 光の輪が 広がる(10秒)。天窓の光の柱も いっしょに 明るくなる
      if (GW) {
        var wph = t % 48, wOn = wph < 10;
        GW.uWR.value = wOn ? wph * 11 - 6 : -100; GW.uWA.value = wOn ? Math.sin(Math.min(1, wph / 1.2) * Math.PI / 2) * (1 - Math.max(0, wph - 7) / 3) : 0;
        if (beamMats.length) { var bb = BEAM.I * (1 + (wOn ? 0.8 * GW.uWA.value * Math.max(0, 1 - wph / 4) : 0)); beamMats.forEach(function (u) { u.uI.value = bb; }); U.uBeamI.value = bb; }
        var wk = Math.floor(t / 48);
        if (wOn && wph > 0.3 && wk !== GWV.last && under && host.hint && Math.hypot(p.x - SKY.c[0], p.y - SKY.c[1]) < 90) { GWV.last = wk; host.hint('✨ ツチボタルの 光の波'); }
      }
      // 2026-12-06 重さ: 遠い つらら石・ランタンの わくは 描かない(8こまに1回 決める)
      if ((++chunkTick & 7) === 0 && cam) for (var ci = 0; ci < CHUNKS.length; ci++) { var ch = CHUNKS[ci]; if (ch.cut) ch.m.visible = cam.distanceTo(ch.c) - ch.r < ch.cut; }
      // 2026-12-06 重さ: 入口から 38m より奥(外が見えない所)では、地上の物(町・木・山)と 太陽の影の計算を やめる。
      //   前は 地下にいても 地上の 約170万三角形(影の計算 約107万をふくむ)を 毎こま描いていた。
      //   部品の visible は さわらず「写す層」で分ける(地下の物・明かり・空の玉だけ 層 DEEP に入れ、カメラを その層だけにする)
      var deep = under && Math.hypot(p.x - MOUTH[0], p.y - MOUTH[1]) > 38 && !window.OBRA_CHIKA_FULL;
      if (deep && (!DEEP.on || (++DEEP.n % 40) === 0)) markDeep();
      if (deep !== DEEP.on && host.camera) {
        DEEP.on = deep;
        if (deep) host.camera.layers.set(DEEP.L); else host.camera.layers.set(0);
        if (host.renderer) host.renderer.shadowMap.autoUpdate = !deep;
      }
      // 浮かぶろうそくの ただよい
      for (var i = 0; i < FLOAT.length; i++) {
        var k = FLOAT[i], c = CAND[k], ox = Math.sin(t * 0.13 + k) * 0.6, oy = Math.cos(t * 0.11 + k * 1.7) * 0.6;
        tmpQ.identity(); tmpS.set(1.5, CH[k], 1.5); tmpP.set(c[0] + ox, c[2] + 0.01 * Math.sin(t * 1.3 + k), -(c[1] + oy)); tmpM.compose(tmpP, tmpQ, tmpS); wax.setMatrixAt(k, tmpM);
        flAttr.setXYZ(k, c[0] + ox, c[2] + CH[k] + 0.02, -(c[1] + oy)); glAttr.setXYZ(k, c[0] + ox, c[2] + CH[k] + 0.02, -(c[1] + oy));
      }
      if (FLOAT.length) { wax.instanceMatrix.needsUpdate = true; flAttr.needsUpdate = true; glAttr.needsUpdate = true; }
      if (under && SKY) {
        var ds = Math.hypot(p.x - SKY.c[0], p.y - SKY.c[1]), nearH = ds < 80 && ds > 42;
        if (nearH && !BEAM.near && host.hint) host.hint('✨ この先に 大空洞(光の天窓)'); BEAM.near = nearH;
      }
      if (under && host.hint) {
        var nm = '';
        for (var a = 0; a < AREAS.length; a++) if (AREAS[a].f(p.x, p.y, p.g)) { nm = AREAS[a].n; break; }
        var inBox = false; ROOMS.forEach(function (R) { if (R.box.inside(p.x, p.y, p.g + 1)) inBox = true; }); SHOPS.forEach(function (S) { if (S.box.inside(p.x, p.y, p.g + 1)) inBox = true; });
        if (inBox) nm = lastArea;      // 映画館・お店の中は あそびの板が 名前を出す
        if (nm && nm !== lastArea) host.hint(nm);
        lastArea = nm;
      }
    });
    // 名所(メニューから飛ぶ所)
    function spot(key) {
      function face(x, y, tx, ty) { return Math.atan2(-(tx - x), ty - y); }
      if (key === 'ughall') { var p = P(HL[0] - 5, HL[1] - 16), sc = IZ ? IZ.c : P(HL[0], HL[1]); return { x: p[0], y: p[1], g: HF, yaw: face(p[0], p[1], sc[0], sc[1]), pitch: 0.3 }; }
      if (key === 'ugsky' && SKY) { var a0 = Math.atan2(MY - SKY.c[1], MX - SKY.c[0]) + 0.7, sp = [SKY.c[0] + Math.cos(a0) * (SKY.r + 3.0), SKY.c[1] + Math.sin(a0) * (SKY.r + 3.0)]; return { x: sp[0], y: sp[1], g: hTerr(sp[0], sp[1]), yaw: face(sp[0], sp[1], SKY.c[0], SKY.c[1]), pitch: -0.62 }; }
      if (key === 'uglake') { var q = KEI.nodes.k2, c = LK.c; return { x: q[0], y: q[1], g: q[2], yaw: face(q[0], q[1], c[0], c[1]), pitch: -0.05 }; }
      if (key === 'ugbridge' && HALL.bridge && HALL.bridge.p.length) { var bp = HALL.bridge.p, i0 = Math.floor(bp.length * 0.3), b0 = bp[i0], b1 = bp[i0 + 3]; return { x: b0[0], y: b0[1], g: b0[2], yaw: face(b0[0], b0[1], b1[0], b1[1]), pitch: -0.12 }; }
      if (key === 'ugfall' && HALL.terr) { var t = HALL.terr, an = 0.38, cx = Math.cos(an), sx = Math.sin(an), dvx = t.ax[0] * cx - t.ax[1] * sx, dvy = t.ax[0] * sx + t.ax[1] * cx, fp = P(t.c[0] + dvx * 26.5, t.c[1] + dvy * 26.5), ft = P(t.c[0] + t.ax[0] * 6, t.c[1] + t.ax[1] * 6); return { x: fp[0], y: fp[1], g: hallFloor(fp[0], fp[1]) || HF, yaw: face(fp[0], fp[1], ft[0], ft[1]), pitch: 0.28 }; }
      if (key === 'ugcrystal' && CRY) { return { x: CRY.door[0], y: CRY.door[1], g: CRY.z, yaw: face(CRY.door[0], CRY.door[1], CRY.c[0], CRY.c[1]), pitch: 0.1 }; }
      if (key === 'ugcasino' && CAS) { var ic = CAS.box.Wp(-CAS.box.d / 2 + 1.8, 0), tc = CAS.box.Wp(4, 0); return { x: ic[0], y: ic[1], g: CAS.box.z, yaw: face(ic[0], ic[1], tc[0], tc[1]), pitch: -0.02 }; }
      if (key === 'ugarcade' && ARC) { var ib = ARC.box.Wp(-ARC.box.d / 2 + 1.6, 0), tb = ARC.box.Wp(4, 0); return { x: ib[0], y: ib[1], g: ARC.box.z, yaw: face(ib[0], ib[1], tb[0], tb[1]), pitch: -0.05 }; }
      if (key === 'ugcine' && ROOMS[1]) { var R = ROOMS[1], st = R.street; return { x: st[0], y: st[1], g: R.T.z, yaw: face(st[0], st[1], R.mouth[0], R.mouth[1]), pitch: 0.05 }; }
      if (key === 'ugmound' && HALL.mound) { var m = HALL.mound.top; return { x: m[0] - 1.2, y: m[1], g: m[2], yaw: face(m[0], m[1], HALL.c[0], HALL.c[1]), pitch: 0.18 }; }
      return null;
    }
    var API = { gaps: function () { return EIGA_GAPS; }, rooms: ROOMS, shops: SHOPS, arcade: ARC, casino: CAS, addLight: addLight, P: P, Lc: Lc, MX: MX, MY: MY, spot: spot, kei: KEI, hallFloor: hallFloor, cry: CRY,
      info: function () { return { candles: CAND.length, rocks: ROCKS.length, stal: KEI.stal.length, lanterns: LANS.length }; },
      THREE: THREE, group: group, U: U, K: K, host: host, signTex: signTex, signAt: signAt, gems: gems, gemMat: gemMat, prismGeo: prismGeo, beadGeo: beadGeo,
      lightAt: lightAt, flameMat: flameMat, lanternGeo: lanternGeo, glassMatOf: glassMatOf, glowPoints: glowPoints, rockMat: rockMat, MAT_FORM: MAT_FORM, MAT_DECO: MAT_DECO, toMesh: toMesh, Geo: Geo, hex: hex, V: V, lumpyCone: lumpyCone };
    if (window.OBRA_chika_asobi) { try { API.asobi = OBRA_chika_asobi.build(API); } catch (e) { console.error('地下のあそび', e); } }
    return API;
  } };
})();
