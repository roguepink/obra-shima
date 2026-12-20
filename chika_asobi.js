/* オブラ・エテルナ 地下の鍾乳洞の「あそび」  2026-12-04
   ノブさん「歩いててワクワクする仕組みを色々。お店の仕組み・ゲームをする場所・実際の映画館に入る雰囲気・ちゃんとした動画を流す演出・名所」
   eiga.js が 岩・ランタン・映画館の箱・お店の箱を作ったあと、ここを呼ぶ(API に 道具が入っている)。
   ・映画館: 入ると 明かりが落ち、幕が開いて 本物の動画が流れる(音は ボタンで)。画面の光が 客席にあたる。
   ・光るかけら: 歩いて集める(この端末に覚える)。お店で使える。
   ・お店: ランタン屋(手のランタンの色)・鉱石あめ屋・地図屋(地図が見られる)・ポップコーン・博物館・カフェ・光の的あて・写真館。
   ・あそび: ろうそく灯しの間・鍾乳石の音階(さわると鳴る・まねっこ)・願いのろうそく。
   音は さわったときだけ鳴る(その端末で)。 */
(function () {
  'use strict';
  window.OBRA_chika_asobi = { build: function (A) {
    var THREE = A.THREE, group = A.group, U = A.U, K = A.K, host = A.host, KEI = A.kei, P = A.P, TAU = Math.PI * 2;
    var tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpS = new THREE.Vector3(), tmpP = new THREE.Vector3(), tmpE = new THREE.Euler(), tmpC = new THREE.Color();
    var rr = K.rnd(2026);
    function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
    function face(x, y, tx, ty) { return Math.atan2(-(tx - x), ty - y); }

    // ================= 覚えておくこと(この端末だけ) =================
    var KEY = 'obra_chika_v1', ST = { kak: [], lan: 'daidai', own: { daidai: 1 }, map: 0, wish: 0, prize: {}, candy: 0, pop: 0 };
    try { var sv = JSON.parse(localStorage.getItem(KEY) || 'null'); if (sv) ST = Object.assign(ST, sv); } catch (e) {}
    function save() { try { localStorage.setItem(KEY, JSON.stringify(ST)); } catch (e) {} }
    function found() { return ST.kak.filter(function (i) { return i >= 0; }).length; }
    function coins() { return found() + (ST.bonus || 0) - (ST.spent || 0); }
    function bonus(n) { ST.bonus = (ST.bonus || 0) + n; save(); hud(); }
    function spend(n) { if (coins() < n) return false; ST.spent = (ST.spent || 0) + n; save(); hud(); return true; }

    // ================= 画面の部品(かけらの数・案内の板・地図) =================
    var css = document.createElement('style');
    css.textContent = [
      '#ugHud{position:absolute;left:max(12px,env(safe-area-inset-left));top:calc(max(12px,env(safe-area-inset-top)) + 108px);display:flex;gap:6px;z-index:5;pointer-events:auto}',
      '#ugHud button,#ugHud span{font:600 14px/1 "Hiragino Sans",sans-serif;color:#f3e6c8;border-radius:999px;padding:8px 12px;border:1px solid rgba(255,230,180,.35);background:rgba(28,20,12,.72)}',
      '#ugPanel{position:absolute;left:50%;transform:translateX(-50%);bottom:calc(max(18px,env(safe-area-inset-bottom)) + 150px);width:min(92vw,420px);border-radius:16px;padding:12px 14px;z-index:6;color:#f6ead2;font:14px/1.5 "Hiragino Sans",sans-serif}',
      '#ugPanel h4{margin:0 0 2px;font:700 16px/1.3 "Hiragino Mincho ProN",serif;color:#ffe0a0}',
      '#ugPanel p{margin:0 0 8px;font-size:13px;opacity:.9}',
      '#ugPanel .row{display:flex;flex-wrap:wrap;gap:6px}',
      '#ugPanel button{font:600 13px/1 "Hiragino Sans",sans-serif;color:#2a1a08;background:#f0d39a;border:0;border-radius:999px;padding:9px 12px;min-height:36px}',
      '#ugPanel button.on{background:#9fe0ff}#ugPanel button[disabled]{opacity:.45}',
      '#ugPanel.mini{padding:8px 12px;width:min(94vw,400px)}#ugPanel.mini h4{white-space:nowrap;overflow:hidden;text-overflow:ellipsis}#ugPanel.mini .row{flex-wrap:nowrap}#ugPanel.mini button{padding:7px 9px;min-height:32px;white-space:nowrap}',
      '#ugMap{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;background:rgba(0,0,0,.55);z-index:20}',
      '#ugMap canvas{width:min(92vw,560px);height:auto;border-radius:14px;box-shadow:0 8px 40px rgba(0,0,0,.6)}',
      '#ugPhoto{position:absolute;inset:0;display:flex;flex-direction:column;gap:10px;align-items:center;justify-content:center;background:rgba(0,0,0,.7);z-index:21;color:#fff;font:14px "Hiragino Sans",sans-serif}',
      '#ugPhoto img{max-width:90vw;max-height:70vh;border-radius:6px}#ugPhoto a,#ugPhoto button{color:#2a1a08;background:#f0d39a;border:0;border-radius:999px;padding:10px 16px;font-weight:700;text-decoration:none}'
    ].join('\n');
    document.head.appendChild(css);
    var hudEl = document.createElement('div'); hudEl.id = 'ugHud'; hudEl.hidden = true; document.body.appendChild(hudEl);
    var panel = document.createElement('div'); panel.id = 'ugPanel'; panel.className = 'glass'; panel.hidden = true; document.body.appendChild(panel);
    ['pointerdown', 'pointerup', 'click'].forEach(function (ev) { panel.addEventListener(ev, function (e) { e.stopPropagation(); }); hudEl.addEventListener(ev, function (e) { e.stopPropagation(); }); });
    var NK = (KEI.kakera || []).length;
    function hud() {
      var h = '<span>💎 ' + coins() + '<small style="opacity:.7"> ・ 見つけた ' + ST.kak.length + '/' + NK + '</small></span>';
      if (ST.map) h += '<button id="ugMapBtn">🗺 地図</button>';
      if (ST.pop > 0) h += '<span>🍿</span>';
      hudEl.innerHTML = h;
      var mb = document.getElementById('ugMapBtn'); if (mb) mb.onclick = showMap;
    }
    var panelKey = '';
    function openPanel(key, html, bind) {
      if (panelKey === key) return; panelKey = key; panel.innerHTML = html; panel.hidden = false; panel.classList.toggle('mini', key.indexOf('room') === 0); if (bind) bind(panel);
    }
    function closePanel() { if (!panelKey && panel.hidden) return; panelKey = ''; panel.hidden = true; panel.innerHTML = ''; }      // 2026-12-05 作り直し待ち(key が空)の板も 閉じる
    function refreshPanel() { var k = panelKey; panelKey = ''; return k; }
    function toast(t) { if (host.hint) host.hint(t); }

    // ================= 音(さわったときだけ・その端末で) =================
    var AC = null;
    function ac() { if (!AC) { try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { AC = null; } } if (AC && AC.state === 'suspended') AC.resume(); return AC; }
    function bell(freq, vol, len) {
      var c = ac(); if (!c) return; var t = c.currentTime, out = c.createGain(); out.gain.value = vol || 0.22; out.connect(c.destination);
      [[1, 1], [2.76, 0.35], [5.4, 0.12], [8.9, 0.05]].forEach(function (pt) {
        var o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.value = freq * pt[0];
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(pt[1], t + 0.008); g.gain.exponentialRampToValueAtTime(0.0008, t + (len || 2.4) / Math.sqrt(pt[0]));
        o.connect(g); g.connect(out); o.start(t); o.stop(t + (len || 2.4) + 0.1);
      });
    }
    function chime() { bell(1318.5, 0.12, 1.2); setTimeout(function () { bell(1975.5, 0.1, 1.4); }, 90); }

    // ================= 光るかけら =================
    var KAK = KEI.kakera || [], kakIm = null, kakGot = {};
    ST.kak.forEach(function (i) { kakGot[i] = 1; });
    if (KAK.length) {
      var og = new THREE.OctahedronGeometry(0.5, 0); og.scale(0.55, 1.0, 0.55);
      kakIm = new THREE.InstancedMesh(og, A.gemMat(true), KAK.length);
      KAK.forEach(function (k, i) { kakIm.setColorAt(i, tmpC.setHSL((i * 0.137) % 1, 0.7, 0.62)); });
      kakIm.instanceColor.needsUpdate = true; kakIm.frustumCulled = false; kakIm.renderOrder = 7; group.add(kakIm);
      var kg = A.glowPoints(KAK.map(function (k, i) { return [k[0], k[1], k[2], 1.6, i * 1.7]; }), [0.7, 0.9, 1.0], 2.2, 3, 60, 2.0);
    }
    function kakTick(t, p) {
      if (!kakIm) return;
      for (var i = 0; i < KAK.length; i++) {
        var k = KAK[i];
        if (kakGot[i]) { tmpS.set(0, 0, 0); tmpM.makeScale(0, 0, 0); kakIm.setMatrixAt(i, tmpM); continue; }
        var dx = p.x - k[0], dy = p.y - k[1], dz = p.g + 0.9 - k[2];
        if (dx * dx + dy * dy < 1.7 * 1.7 && Math.abs(dz) < 2.0) {
          kakGot[i] = 1; ST.kak.push(i); save(); hud(); chime();
          toast('💎 光るかけらを 見つけた!  ' + found() + ' / ' + NK + (found() === NK ? '  ── ぜんぶ そろいました!' : ''));
          continue;
        }
        tmpE.set(0, t * 1.4 + i, 0); tmpQ.setFromEuler(tmpE); tmpS.set(0.55, 0.55, 0.55); tmpP.set(k[0], k[2] + Math.sin(t * 2 + i) * 0.12, -k[1]); tmpM.compose(tmpP, tmpQ, tmpS); kakIm.setMatrixAt(i, tmpM);
      }
      kakIm.instanceMatrix.needsUpdate = true;
    }

    // ================= 手のランタン(ランタン屋で 色をかえる) =================
    var LANC = {
      daidai: ['だいだい', [1.0, 0.72, 0.45], 0], ao: ['あお', [0.55, 0.78, 1.0], 3], midori: ['みどり', [0.6, 1.0, 0.65], 4], momo: ['もも', [1.0, 0.6, 0.85], 5],
      murasaki: ['むらさき', [0.8, 0.6, 1.0], 6], kin: ['金(明るい)', [1.0, 0.86, 0.5], 9], niji: ['にじ', null, 14]
    };      // メダルの大広間の交換所の色(L[3] = 'medal')は chika_casino.js が足す
    function lanColor(t) {
      var L = LANC[ST.lan] || LANC.daidai;
      if (!L[1]) { tmpC.setHSL((t * 0.05) % 1, 0.75, 0.68); U.uLanC.value.copy(tmpC); return; }
      U.uLanC.value.setRGB(L[1][0], L[1][1], L[1][2]);
    }

    // ================= 映画館 =================
    var ROOMS = A.rooms || [];
    var smp = document.createElement('canvas'); smp.width = 8; smp.height = 4; var sctx = null; try { sctx = smp.getContext('2d', { willReadFrequently: true }); } catch (e) {}
    ROOMS.forEach(function (R) {
      R.st = { open: 0, house: 1, inside: false, vid: null, tex: null, mat: null, err: false, lastS: 0 };
      // ポスターの立て看板(通りの 入口の両がわ)
      if (R.film && R.film.poster) {
        var tl = new THREE.TextureLoader(), mt = new THREE.MeshBasicMaterial({ color: 0x9a8a78 }); mt.toneMapped = false;
        tl.load(R.film.poster, function (tx) { tx.colorSpace = THREE.SRGBColorSpace; mt.map = tx; mt.needsUpdate = true; });
        var st = A.Lc(R.T.door[0], R.T.door[1]);
        [-1, 1].forEach(function (sd) {
          var p = P(st[0] - 5.0, st[1] + sd * 2.9), f = P(st[0] - 14, st[1] + sd * 2.9), z = R.T.z;
          var pl = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 1.6), mt); pl.position.set(p[0], z + 1.25, -p[1]); pl.lookAt(new THREE.Vector3(f[0], z + 1.25, -f[1])); group.add(pl);
          var fr = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.85, 0.06), A.MAT_DECO); fr.position.copy(pl.position); fr.quaternion.copy(pl.quaternion); fr.translateZ(-0.05);
          var g = fr.geometry, n = g.attributes.position.count, al = new Float32Array(n * 3), ex = new Float32Array(n * 3), Lx = A.lightAt(p[0], p[1], z + 1.3);
          for (var i = 0; i < n; i++) { al[i * 3] = 0.42; al[i * 3 + 1] = 0.28; al[i * 3 + 2] = 0.16; ex[i * 3] = Lx * 0.8; ex[i * 3 + 1] = 0.8; ex[i * 3 + 2] = 0.1; }
          g.setAttribute('aAlb', new THREE.BufferAttribute(al, 3)); g.setAttribute('aExt', new THREE.BufferAttribute(ex, 3)); group.add(fr);
          var leg = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.7, 0.08), A.MAT_DECO); leg.geometry.setAttribute('aAlb', new THREE.BufferAttribute(al.slice(0, leg.geometry.attributes.position.count * 3), 3)); leg.geometry.setAttribute('aExt', new THREE.BufferAttribute(ex.slice(0, leg.geometry.attributes.position.count * 3), 3));
          leg.position.set(p[0], z + 0.3, -p[1]); group.add(leg);
        });
      }
      // 看板のまわりの 電球(順に光る)
      if (R.sign) {
        R.sign.updateMatrixWorld(); var bl = [], v = new THREE.Vector3(), W2 = 1.9, H2 = 0.66, k = 0;
        for (var x = -W2; x <= W2 + 0.01; x += 0.24) { [H2, -H2].forEach(function (y) { v.set(x, y, 0.04); R.sign.localToWorld(v); bl.push([v.x, -v.z, v.y, 0.7, (k++) * 0.55]); }); }
        for (var y = -H2 + 0.24; y < H2; y += 0.24) { [W2, -W2].forEach(function (xx) { v.set(xx, y, 0.04); R.sign.localToWorld(v); bl.push([v.x, -v.z, v.y, 0.7, (k++) * 0.55]); }); }
        A.glowPoints(bl, [1.0, 0.82, 0.45], 1.6, 2.5, 14, 4.0);
      }
    });
    function getVideo(R) {
      var S = R.st; if (S.vid || S.err || !R.film) return S.vid;
      var v = document.createElement('video'); v.src = R.film.src; v.loop = true; v.muted = true; v.playsInline = true; v.setAttribute('playsinline', ''); v.setAttribute('webkit-playsinline', ''); v.preload = 'auto'; v.crossOrigin = 'anonymous';
      v.addEventListener('error', function () { S.err = true; toast('動画を 読みこめませんでした'); });
      S.vid = v; S.tex = new THREE.VideoTexture(v); S.tex.colorSpace = THREE.SRGBColorSpace;
      S.mat = new THREE.MeshBasicMaterial({ map: S.tex, color: 0x000000 }); S.mat.toneMapped = false;
      return v;
    }
    function roomPanel(R) {
      var S = R.st, f = R.film, on = S.vid && !S.vid.muted;
      openPanel('room' + R.name + (on ? 1 : 0), '<h4 style="font-size:14px">🎬 ' + R.name + ' 上映中「' + f.title + '」<small style="opacity:.75;font-weight:400"> ' + f.len + '</small></h4><div class="row">' +
        '<button id="ugSnd" class="' + (on ? 'on' : '') + '">' + (on ? '🔊 音を消す' : '🔈 音を出す') + '</button><button id="ugSeat">💺 席にすわる</button><button id="ugTop">⏮ 最初から</button></div>', function () {
        document.getElementById('ugSnd').onclick = function () { var v = getVideo(R); if (!v) return; v.muted = !v.muted; if (!v.muted) { v.volume = 1; } var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); refreshPanel(); roomPanel(R); };
        document.getElementById('ugSeat').onclick = function () { var s = R.seat; if (host.teleport) host.teleport(s.at[0], s.at[1], face(s.at[0], s.at[1], s.face[0], s.face[1]), s.z, 0.06); };
        document.getElementById('ugTop').onclick = function () { var v = getVideo(R); if (v) { try { v.currentTime = 0; } catch (e) {} var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); } };
      });
    }
    function roomTick(dt, p) {
      var anyIn = null;
      ROOMS.forEach(function (R) {
        var S = R.st, inside = R.box.inside(p.x, p.y, p.g + 1), near = Math.hypot(p.x - R.box.c[0], p.y - R.box.c[1]) < 40 && Math.abs(p.g - R.T.z) < 6;
        if (near) getVideo(R);
        if (inside) anyIn = R;
        if (inside && !S.inside) {
          toast('🎬 ' + R.name + ' ・ ただいま上映中「' + R.film.title + '」 ── 明かりが 落ちます');
          var v = getVideo(R); if (v) { var pr = v.play(); if (pr && pr.catch) pr.catch(function () {}); }
        }
        if (!inside && S.inside && S.vid) { S.vid.pause(); }
        S.inside = inside;
        var tgtH = inside ? 0.16 : 1.0; S.house += (tgtH - S.house) * Math.min(1, dt * (inside ? 0.9 : 2.5)); R.u.uHouse.value = S.house;
        var tgtO = inside ? 1 : 0; S.open += (tgtO - S.open) * Math.min(1, dt * (inside ? 0.45 : 1.5));
        var eo = S.open * S.open * (3 - 2 * S.open);
        R.curt.forEach(function (c) {
          if (!c.base) c.base = c.m.position.clone();
          var b = R.box, ca = Math.cos(b.rot), sa = Math.sin(b.rot), lb = c.dir * c.w * eo * 0.98;
          c.m.position.set(c.base.x - sa * lb, c.base.y, c.base.z - ca * lb);
        });
        // 画面: 幕が開くと 動画に。画面の光を 客席へ
        if (S.vid && S.mat && !S.err && S.vid.readyState >= 2) {
          if (R.screen.material !== S.mat) R.screen.material = S.mat;
          var br = clamp((S.open - 0.25) / 0.6, 0, 1); S.mat.color.setRGB(br, br, br);
          S.lastS += dt;
          if (sctx && S.lastS > 0.2 && inside) {
            S.lastS = 0;
            try { sctx.drawImage(S.vid, 0, 0, 8, 4); var d = sctx.getImageData(0, 0, 8, 4).data, r = 0, g = 0, bb = 0; for (var i = 0; i < d.length; i += 4) { r += d[i]; g += d[i + 1]; bb += d[i + 2]; } var n = d.length / 4 * 255; R.u.uScr.value.setRGB(r / n * br * 0.5, g / n * br * 0.5, bb / n * br * 0.5); } catch (e) { sctx = null; }
          }
          if (!inside) R.u.uScr.value.multiplyScalar(Math.max(0, 1 - dt * 3));
        } else if (R.screen.material !== R.idleMat && (!S.mat || S.err)) R.screen.material = R.idleMat;
      });
      return anyIn;
    }

    // ================= お店 =================
    var SHOPS = A.shops || [];
    // 地図屋の壁の地図・博物館の化石・写真館の背景(絵は その場で描く)
    function wallPic(spec, w, h, draw) {
      if (!spec) return;
      var tx = K.srgb(K.canvasTex(512, Math.round(512 * h / w), draw, false)), m = new THREE.MeshBasicMaterial({ map: tx, color: 0x8a7e70 }); m.toneMapped = false;
      var pl = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); pl.position.set(spec.c[0], spec.z, -spec.c[1]); pl.lookAt(new THREE.Vector3(spec.face[0], spec.z, -spec.face[1])); group.add(pl);
    }
    function drawCaveMap(g, W_, H_, me) {
      g.fillStyle = '#e9dcb8'; g.fillRect(0, 0, W_, H_);
      var xs = [], ys = []; KEI.edges.forEach(function (e) { var a = A.Lc(e.a[0], e.a[1]), b = A.Lc(e.b[0], e.b[1]); xs.push(a[0], b[0]); ys.push(a[1], b[1]); });
      var x0 = Math.min.apply(null, xs) - 10, x1 = Math.max.apply(null, xs) + 10, y0 = Math.min.apply(null, ys) - 10, y1 = Math.max.apply(null, ys) + 10, sc = Math.min((W_ - 40) / (x1 - x0), (H_ - 70) / (y1 - y0));
      function M(x, y) { var l = A.Lc(x, y); return [20 + (l[0] - x0) * sc, 50 + (y1 - l[1]) * sc]; }
      g.fillStyle = '#5a3a1e'; g.font = 'bold ' + Math.round(W_ / 22) + 'px "Hiragino Mincho ProN", serif'; g.textAlign = 'center'; g.fillText('地底劇場 ・ 鍾乳洞の地図', W_ / 2, 34);
      var hc = KEI.hall; var hp = M(hc.c[0], hc.c[1]); g.fillStyle = 'rgba(120,80,40,0.25)'; g.beginPath(); g.ellipse(hp[0], hp[1], hc.ra * sc, hc.rb * sc, 0, 0, TAU); g.fill();
      g.strokeStyle = '#6a4a2a'; g.lineCap = 'round';
      KEI.edges.forEach(function (e) { var a = M(e.a[0], e.a[1]), b = M(e.b[0], e.b[1]); g.lineWidth = Math.max(1.5, e.w * sc * 0.55); g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke(); });
      g.font = Math.round(W_ / 40) + 'px "Hiragino Sans", sans-serif'; g.fillStyle = '#3a2410';
      [[hc.c, '大空洞'], [KEI.lake.c, '地底湖']].forEach(function (q) { var m = M(q[0][0], q[0][1]); g.fillText(q[1], m[0], m[1]); });
      ROOMS.forEach(function (R) { var m = M(R.box.c[0], R.box.c[1]); g.fillStyle = '#8a1c1c'; g.fillRect(m[0] - 9, m[1] - 9, 18, 18); g.fillStyle = '#3a2410'; g.fillText(R.name, m[0], m[1] + 22); });
      (KEI.cells || []).forEach(function (c) { if (!c.name) return; var m = M(c.c[0], c.c[1]); g.fillStyle = '#2a5a8a'; g.beginPath(); g.arc(m[0], m[1], 7, 0, TAU); g.fill(); g.fillStyle = '#3a2410'; g.fillText(c.name, m[0], m[1] + 20); });
      if (me) { var mp = M(me.x, me.y); g.fillStyle = '#e8401c'; g.beginPath(); g.arc(mp[0], mp[1], 8, 0, TAU); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 2; g.stroke(); g.fillStyle = '#e8401c'; g.fillText('いまここ', mp[0], mp[1] - 14); }
      // まだ見つけていない かけら(地図を持っているとき)
      if (me) { g.fillStyle = 'rgba(40,140,220,0.8)'; KAK.forEach(function (k, i) { if (kakGot[i]) return; var m = M(k[0], k[1]); g.beginPath(); g.arc(m[0], m[1], 3.5, 0, TAU); g.fill(); }); }
    }
    SHOPS.forEach(function (S) {
      if (S.mapWall) wallPic(S.mapWall, 4.6, 2.6, function (g, W_, H_) { drawCaveMap(g, W_, H_, null); });
      if (S.fossil) wallPic(S.fossil, 3.0, 1.9, function (g, W_, H_) {
        g.fillStyle = '#4a4038'; g.fillRect(0, 0, W_, H_); g.strokeStyle = '#d8c8a0'; g.lineWidth = 6;
        g.beginPath(); for (var t = 0; t < 26; t += 0.05) { var r = 6 * Math.exp(0.18 * t); g.lineTo(W_ * 0.32 + Math.cos(t) * r, H_ * 0.55 + Math.sin(t) * r); } g.stroke();
        for (var t2 = 2; t2 < 26; t2 += 0.55) { var r1 = 6 * Math.exp(0.18 * t2), r0 = 6 * Math.exp(0.18 * (t2 - TAU)); g.beginPath(); g.moveTo(W_ * 0.32 + Math.cos(t2) * r0, H_ * 0.55 + Math.sin(t2) * r0); g.lineTo(W_ * 0.32 + Math.cos(t2) * r1, H_ * 0.55 + Math.sin(t2) * r1); g.lineWidth = 2; g.stroke(); }
        g.fillStyle = '#f0e0b8'; g.font = 'bold 34px "Hiragino Mincho ProN", serif'; g.fillText('アンモナイト', W_ * 0.62, H_ * 0.42); g.font = '22px "Hiragino Sans", sans-serif'; g.fillText('約 1億年前の 海の生きもの', W_ * 0.6, H_ * 0.56); g.fillText('石灰岩は 海の底で できた', W_ * 0.6, H_ * 0.68);
      });
      if (S.backdrop) wallPic(S.backdrop, 5.2, 3.2, function (g, W_, H_) {
        var gr = g.createLinearGradient(0, 0, 0, H_); gr.addColorStop(0, '#0a1424'); gr.addColorStop(1, '#2a1e14'); g.fillStyle = gr; g.fillRect(0, 0, W_, H_);
        for (var i = 0; i < 160; i++) { g.fillStyle = 'rgba(120,220,255,' + (0.3 + Math.random() * 0.7) + ')'; g.fillRect(Math.random() * W_, Math.random() * H_ * 0.5, 2, 2); }
        g.fillStyle = 'rgba(255,240,200,0.35)'; g.beginPath(); g.moveTo(W_ * 0.42, 0); g.lineTo(W_ * 0.58, 0); g.lineTo(W_ * 0.7, H_); g.lineTo(W_ * 0.3, H_); g.fill();
        g.fillStyle = '#f0d898'; g.font = 'bold 40px Didot, serif'; g.textAlign = 'center'; g.fillText('OBRA ETERNA', W_ / 2, H_ * 0.86);
      });
    });
    // 光の的あての 的(壁で 左右に動く)
    var MATO = null;
    SHOPS.forEach(function (S) {
      if (!S.targets) return;
      var b = S.box, tx = K.srgb(K.canvasTex(128, 128, function (g, W_, H_) { var c = ['#ff5a5a', '#ffffff', '#ff5a5a', '#ffffff', '#ffd040']; for (var i = 0; i < 5; i++) { g.fillStyle = c[i]; g.beginPath(); g.arc(64, 64, 62 - i * 12.5, 0, TAU); g.fill(); } }, false));
      var ms = []; for (var i = 0; i < 5; i++) { var m = new THREE.Mesh(new THREE.CircleGeometry(0.42, 24), new THREE.MeshBasicMaterial({ map: tx, transparent: true })); m.material.toneMapped = false; group.add(m); ms.push({ m: m, ph: i * 1.3, sp: 0.5 + i * 0.17, z: S.targets.z + 0.9 + (i % 3) * 0.95, hit: 0 }); }
      MATO = { S: S, ms: ms, left: 0, score: 0, on: false, orbs: [] };
    });
    function matoTick(t, dt) {
      if (!MATO) return; var b = MATO.S.box, la = MATO.S.targets.la;
      MATO.ms.forEach(function (o) { var lb = Math.sin(t * o.sp + o.ph) * (b.w / 2 - 0.8); var p = b.Wp(la, lb); o.lb = lb; o.m.position.set(p[0], o.z, -p[1]); var f = b.Wp(la - 3, lb); o.m.lookAt(new THREE.Vector3(f[0], o.z, -f[1])); o.hit = Math.max(0, o.hit - dt * 2); o.m.scale.setScalar(1 + o.hit * 0.6); o.m.material.color.setRGB(1 + o.hit * 2, 1 + o.hit * 2, 1 + o.hit); });
      MATO.orbs = MATO.orbs.filter(function (o) { o.t += dt; var k = Math.min(1, o.t / o.dur); o.m.position.lerpVectors(o.a, o.b, k); if (k >= 1) { group.remove(o.m); return false; } return true; });
    }
    var orbGeo = new THREE.SphereGeometry(0.12, 10, 8), orbMat = new THREE.MeshBasicMaterial({ color: 0x9fe8ff }); orbMat.toneMapped = false;
    function matoThrow(ray) {
      if (!MATO || !MATO.on || MATO.left <= 0) return false;
      var b = MATO.S.box, la = MATO.S.targets.la, ca = Math.cos(b.rot), sa = Math.sin(b.rot);
      var pp = b.Wp(la, 0), n = new THREE.Vector3(ca, 0, -sa), pl = new THREE.Plane().setFromNormalAndCoplanarPoint(n, new THREE.Vector3(pp[0], 0, -pp[1])), hitP = new THREE.Vector3();
      if (!ray.intersectPlane(pl, hitP)) return true;
      MATO.left--; var best = null;
      MATO.ms.forEach(function (o) { var d = o.m.position.distanceTo(hitP); if (d < 0.5 && (!best || d < best.d)) best = { o: o, d: d }; });
      var om = new THREE.Mesh(orbGeo, orbMat); group.add(om); MATO.orbs.push({ m: om, a: ray.origin.clone().add(ray.direction.clone().multiplyScalar(0.6)), b: hitP.clone(), t: 0, dur: 0.28 });
      setTimeout(function () {
        if (best) { best.o.hit = 1; MATO.score++; bell(880 + MATO.score * 110, 0.12, 0.8); } else bell(220, 0.06, 0.4);
        if (MATO.left <= 0) {
          MATO.on = false; var msg = '🎯 おわり! 当たり ' + MATO.score + ' / 10';
          if (MATO.score >= 6 && !ST.prize.mato) { ST.prize.mato = 1; bonus(3); msg += '  ── すごい! かけら 3こ プレゼント 💎'; }
          toast(msg);
        }
        refreshPanel(); shopPanel(MATO.S);
      }, 280);
      return true;
    }
    function shopPanel(S) {
      var ty = S.type, h = '<h4>' + S.name + '</h4>', bind = null, key = 'shop' + S.name + coins() + ST.lan + (MATO && MATO.S === S ? MATO.left + '_' + MATO.score + MATO.on : '');
      if (!ty) { h += '<p>入るお店を まっています。</p>'; }
      else if (ty === 'lantern') {
        h += '<p>手に持つランタンの色を かえられます(💎 光るかけら で)。</p><div class="row">';
        Object.keys(LANC).forEach(function (k) { var L = LANC[k], own = ST.own[k], cur = ST.lan === k; if (L[3] === 'medal' && !own) return; h += '<button data-l="' + k + '" class="' + (cur ? 'on' : '') + '"' + (!own && coins() < L[2] ? ' disabled' : '') + '>' + L[0] + (own ? (cur ? ' ✓' : '') : ' 💎' + L[2]) + '</button>'; });
        h += '</div>';
        bind = function (el) { el.querySelectorAll('button[data-l]').forEach(function (b) { b.onclick = function () { var k = b.dataset.l, L = LANC[k]; if (!ST.own[k]) { if (!spend(L[2])) return; ST.own[k] = 1; } ST.lan = k; save(); chime(); toast('🏮 ランタンを「' + L[0] + '」に しました'); refreshPanel(); shopPanel(S); }; }); };
      } else if (ty === 'candy') {
        var FL = ['ルビーあめ(いちご味)', 'サファイアあめ(ソーダ味)', 'エメラルドあめ(メロン味)', 'こはくあめ(はちみつ味)', 'アメジストあめ(ぶどう味)', 'すいしょうあめ(はっか味)'];
        h += '<p>宝石のような あめ。💎1 で ひとつ。いままでに ' + ST.candy + 'こ。</p><div class="row"><button id="ugBuy"' + (coins() < 1 ? ' disabled' : '') + '>🍬 あめを買う 💎1</button></div>';
        bind = function () { document.getElementById('ugBuy').onclick = function () { if (!spend(1)) return; ST.candy++; save(); chime(); toast('🍬 ' + FL[Math.floor(Math.random() * FL.length)] + ' を もらいました'); refreshPanel(); shopPanel(S); }; };
      } else if (ty === 'chizu') {
        h += ST.map ? '<p>地図は もう持っています。右上の「🗺 地図」で 見られます。まだ見つけていない かけらも 青い点で のっています。</p><div class="row"><button id="ugSee">🗺 地図を見る</button></div>'
          : '<p>鍾乳洞の地図。いまいる場所と、まだ見つけていない かけらの場所が 分かります。</p><div class="row"><button id="ugBuy"' + (coins() < 5 ? ' disabled' : '') + '>🗺 地図を買う 💎5</button></div>';
        bind = function () { var b = document.getElementById('ugBuy'); if (b) b.onclick = function () { if (!spend(5)) return; ST.map = 1; save(); hud(); chime(); toast('🗺 地図を 手に入れました'); refreshPanel(); shopPanel(S); showMap(); }; var s2 = document.getElementById('ugSee'); if (s2) s2.onclick = showMap; };
      } else if (ty === 'popcorn') {
        h += '<p>映画のおともに。キャラメル味と しお味。</p><div class="row"><button id="ugBuy"' + (coins() < 1 ? ' disabled' : '') + '>🍿 ポップコーン 💎1</button></div>';
        bind = function () { document.getElementById('ugBuy').onclick = function () { if (!spend(1)) return; ST.pop = 1; save(); hud(); bell(660, 0.08, 0.3); setTimeout(function () { bell(990, 0.08, 0.3); }, 120); toast('🍿 ポップコーンを持って、映画館へ どうぞ'); refreshPanel(); shopPanel(S); }; };
      } else if (ty === 'annai') {
        h += '<p>ようこそ 地底劇場へ。光るかけら(💎)は 鍾乳洞の あちこちに 60こ。お店で つかえます。映画館は 映画館の通りに 3つ。大空洞には 天空の石橋・白糸の滝・見晴らしの岩山。奥には 巨大水晶の間。</p>';
      } else if (ty === 'museum') {
        h += '<p>鍾乳洞は 石灰岩に しみこんだ雨水が、長い時間をかけて とかして できます。つらら石は 1cm のびるのに 数十年〜百年。ガラスの中は むらさき水晶・ほたる石・こはく など。</p>';
      } else if (ty === 'cafe') {
        h += '<p>ひと休み。ろうそくの明かりで。</p><div class="row"><button data-m="地底ラテ ☕" data-c="2"' + (coins() < 2 ? ' disabled' : '') + '>☕ 地底ラテ 💎2</button><button data-m="しずくのゼリー 🍮" data-c="2"' + (coins() < 2 ? ' disabled' : '') + '>🍮 しずくのゼリー 💎2</button><button data-m="ろうそくケーキ 🎂" data-c="3"' + (coins() < 3 ? ' disabled' : '') + '>🎂 ろうそくケーキ 💎3</button></div>';
        bind = function (el) { el.querySelectorAll('button[data-m]').forEach(function (b) { b.onclick = function () { if (!spend(+b.dataset.c)) return; chime(); toast(b.dataset.m + ' ── ほっと ひと息'); refreshPanel(); shopPanel(S); }; }); };
      } else if (ty === 'matoate') {
        if (MATO && MATO.on) h += '<p>画面の 的を さわって 光の玉を 投げよう!  のこり ' + MATO.left + ' ・ 当たり ' + MATO.score + '</p>';
        else h += '<p>動く的に 光の玉を 当てるゲーム。10回 投げて 6回 当てたら かけら3こ。' + (MATO && MATO.score ? ' (前回 ' + MATO.score + ' 当たり)' : '') + '</p><div class="row"><button id="ugGo">🎯 はじめる</button></div>';
        bind = function () { var b = document.getElementById('ugGo'); if (b) b.onclick = function () { MATO.on = true; MATO.left = 10; MATO.score = 0; var c = S.box, f = c.Wp(MATO.S.targets.la, 0), p0 = c.Wp(-1.9, 0); if (host.teleport) host.teleport(p0[0], p0[1], face(p0[0], p0[1], f[0], f[1]), c.z, 0.05); refreshPanel(); shopPanel(S); }; };
      } else if (ty === 'shashin') {
        h += '<p>記念写真を とります。画面に写っている けしきが 写真になります(ふちに 日付)。</p><div class="row"><button id="ugShot">📸 写真をとる</button></div>';
        bind = function () { document.getElementById('ugShot').onclick = takePhoto; };
      }
      openPanel(key, h, bind);
    }
    function takePhoto() {
      var r = host.renderer; if (!r) return;
      try {
        closePanel(); r.render(host.scene || group.parent, host.camera); var src = r.domElement, W_ = src.width, H_ = src.height;
        var c = document.createElement('canvas'), pad = Math.round(W_ * 0.04); c.width = W_ + pad * 2; c.height = H_ + pad * 3; var g = c.getContext('2d');
        g.fillStyle = '#f4ead4'; g.fillRect(0, 0, c.width, c.height); g.drawImage(src, pad, pad);
        var d = new Date(), ds = d.getFullYear() + '.' + (d.getMonth() + 1) + '.' + d.getDate();
        g.fillStyle = '#5a3a1e'; g.font = 'bold ' + Math.round(pad * 0.75) + 'px "Hiragino Mincho ProN", serif'; g.fillText('OBRA ETERNA ・ 地底劇場  ' + ds, pad, H_ + pad * 2.2);
        var url = c.toDataURL('image/jpeg', 0.9), box = document.createElement('div'); box.id = 'ugPhoto';
        box.innerHTML = '<img alt="記念写真"><div style="display:flex;gap:10px"><a download="obra_kinen_' + ds + '.jpg">💾 保存する</a><button>とじる</button></div>';
        box.querySelector('img').src = url; box.querySelector('a').href = url; box.querySelector('button').onclick = function () { box.remove(); };
        ['pointerdown', 'pointerup'].forEach(function (ev) { box.addEventListener(ev, function (e) { e.stopPropagation(); }); });
        document.body.appendChild(box); bell(1600, 0.06, 0.25);
      } catch (e) { toast('写真を とれませんでした'); }
    }
    function showMap() {
      var p = host.getPos(), c = document.createElement('canvas'); c.width = 900; c.height = 760; drawCaveMap(c.getContext('2d'), 900, 760, p);
      var box = document.createElement('div'); box.id = 'ugMap'; box.appendChild(c); box.onclick = function () { box.remove(); };
      ['pointerdown', 'pointerup'].forEach(function (ev) { box.addEventListener(ev, function (e) { e.stopPropagation(); }); });
      document.body.appendChild(box);
    }

    // ================= 動くろうそく(ゲーム・願い) =================
    function flameSet(list) {      // list: [x, y, z(炎の根もと), 大きさ]  大きさ 0 = 消えている
      var g = new THREE.PlaneGeometry(1, 1).translate(0.5, 0.5, 0), uvA = g.attributes.uv;
      for (var i = 0; i < uvA.count; i++) uvA.setXY(i, g.attributes.position.getX(i), g.attributes.position.getY(i));
      var out = {};
      [false, true].forEach(function (glow) {
        var ig = new THREE.InstancedBufferGeometry(); ig.index = g.index; ig.setAttribute('position', g.attributes.position); ig.setAttribute('uv', uvA);
        var arr = new Float32Array(list.length * 4); list.forEach(function (q, i) { arr[i * 4] = q[0]; arr[i * 4 + 1] = q[2]; arr[i * 4 + 2] = -q[1]; arr[i * 4 + 3] = rr() * 50; });
        ig.setAttribute('aC', new THREE.InstancedBufferAttribute(arr, 4)); ig.instanceCount = list.length;
        var im = new THREE.InstancedMesh(ig, A.flameMat(glow, false), list.length); im.frustumCulled = false; im.renderOrder = 5; group.add(im); out[glow ? 'g' : 'f'] = im;
      });
      out.set = function (i, s) { tmpM.makeScale(s, s, s); out.f.setMatrixAt(i, tmpM); out.g.setMatrixAt(i, tmpM); out.f.instanceMatrix.needsUpdate = true; out.g.instanceMatrix.needsUpdate = true; };
      list.forEach(function (q, i) { out.set(i, q[3]); });
      return out;
    }
    var waxGeo = new THREE.CylinderGeometry(0.06, 0.07, 1, 8, 1); waxGeo.translate(0, 0.5, 0);
    (function () { var n = waxGeo.attributes.position.count, a = new Float32Array(n * 3); for (var i = 0; i < n; i++) { a[i * 3] = 0.93; a[i * 3 + 1] = 0.88; a[i * 3 + 2] = 0.76; } waxGeo.setAttribute('aAlb', new THREE.BufferAttribute(a, 3)); })();
    function waxes(list) {   // [x, y, z, 高さ]
      var im = new THREE.InstancedMesh(waxGeo, A.MAT_FORM, list.length);
      list.forEach(function (q, i) { tmpQ.identity(); tmpS.set(1, q[3], 1); tmpP.set(q[0], q[2], -q[1]); tmpM.compose(tmpP, tmpQ, tmpS); im.setMatrixAt(i, tmpM); im.setColorAt(i, tmpC.setRGB(A.lightAt(q[0], q[1], q[2] + 0.4) * 0.6 + 0.2, 0.9, 0.9)); });
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; group.add(im); return im;
    }
    // ろうそく灯しの間
    var GAME = null, GC = (KEI.cells || []).filter(function (c) { return c.kind === 'game'; })[0];
    if (GC) {
      var cl = [], wl = [], N = 16;
      for (var i = 0; i < N; i++) { var a = i / N * TAU, r = (i % 2 ? 0.66 : 0.48), x = GC.c[0] + Math.cos(a) * GC.ra * r, y = GC.c[1] + Math.sin(a) * GC.rb * r, h = 0.35 + (i % 3) * 0.18; wl.push([x, y, GC.z, h]); cl.push([x, y, GC.z + h + 0.02, 0]); }
      waxes(wl); var fs = flameSet(cl);
      GAME = { c: cl, fs: fs, lit: [], on: false, t: 0, lim: 34, done: !!ST.prize.candle };
      if (GAME.done) cl.forEach(function (q, i) { fs.set(i, 1.0); });
    }
    function gameTick(dt, p) {
      if (!GAME) return false; var inRoom = Math.hypot(p.x - GC.c[0], p.y - GC.c[1]) < GC.ra + 1.5 && Math.abs(p.g - GC.z) < 3;
      if (GAME.on) {
        GAME.t += dt;
        GAME.c.forEach(function (q, i) { if (!GAME.lit[i] && Math.hypot(p.x - q[0], p.y - q[1]) < 1.35) { GAME.lit[i] = 1; GAME.fs.set(i, 1.0); bell(523.25 * Math.pow(2, (i % 8) / 12 * 2), 0.07, 0.7); } });
        var n = GAME.lit.filter(Boolean).length;
        if (n >= GAME.c.length) { GAME.on = false; var msg = '🕯 ぜんぶ灯った! ' + GAME.t.toFixed(1) + '秒'; if (!ST.prize.candle) { ST.prize.candle = 1; bonus(3); msg += '  ── かけら 3こ プレゼント 💎'; } GAME.done = true; toast(msg); chime(); refreshPanel(); }
        else if (GAME.t > GAME.lim) { GAME.on = false; toast('⌛ 時間ぎれ… ' + n + ' / ' + GAME.c.length + ' 本。もう一度!'); GAME.c.forEach(function (q, i) { GAME.fs.set(i, 0); }); GAME.lit = []; refreshPanel(); }
        else if (inRoom) { openPanel('game' + Math.ceil(GAME.lim - GAME.t) + '_' + n, '<h4>🕯 ろうそく灯しの間</h4><p>のこり ' + Math.ceil(GAME.lim - GAME.t) + ' 秒 ・ ' + n + ' / ' + GAME.c.length + ' 本 ── ろうそくの そばを 歩くと 灯ります</p>'); }
      } else if (inRoom) {
        openPanel('game_idle' + GAME.done, '<h4>🕯 ろうそく灯しの間</h4><p>' + GAME.lim + '秒で 16本の ろうそくを ぜんぶ 灯せるかな? そばを 歩くと 灯ります。' + (GAME.done ? '(クリアずみ ✓)' : ' はじめてクリアすると かけら3こ。') + '</p><div class="row"><button id="ugGame">▶ はじめる</button></div>', function () {
          document.getElementById('ugGame').onclick = function () { GAME.on = true; GAME.t = 0; GAME.lit = []; GAME.c.forEach(function (q, i) { GAME.fs.set(i, 0); }); var d = GC.door; if (host.teleport) host.teleport(d[0], d[1], face(d[0], d[1], GC.c[0], GC.c[1]), GC.z, 0); panelKey = ''; };
        });
      }
      return inRoom;
    }
    // 願いのろうそく(ほこら)
    var WISH = null, SH = (KEI.cells || []).filter(function (c) { return c.kind === 'shrine'; })[0];
    if (SH) {
      var wl2 = [], cl2 = [];
      for (var k = 0; k < 48; k++) { var ring = Math.floor(k / 16), a2 = (k % 16) / 16 * TAU + ring * 0.2, r2 = 0.7 + ring * 0.45, x2 = SH.c[0] + Math.cos(a2) * r2, y2 = SH.c[1] + Math.sin(a2) * r2, h2 = 0.18 + ring * 0.08 + (k % 3) * 0.04; wl2.push([x2, y2, SH.z, h2]); cl2.push([x2, y2, SH.z + h2 + 0.02, k < ST.wish ? 0.9 : 0]); }
      var wfs = flameSet(cl2), wwx = waxes(wl2);
      WISH = { c: cl2, fs: wfs };
    }
    function wishTick(p) {
      if (!WISH) return false; var inR = Math.hypot(p.x - SH.c[0], p.y - SH.c[1]) < SH.ra + 0.8 && Math.abs(p.g - SH.z) < 2.5;
      if (inR) openPanel('wish' + ST.wish, '<h4>🕯 願いのろうそく</h4><p>ろうそくを 1本 灯して、願いごとを。灯したろうそくは この端末に 残ります(いま ' + ST.wish + ' 本)。</p><div class="row"><button id="ugWish"' + (ST.wish >= WISH.c.length ? ' disabled' : '') + '>🕯 灯す</button></div>', function () {
        document.getElementById('ugWish').onclick = function () { if (ST.wish >= WISH.c.length) return; WISH.fs.set(ST.wish, 0.9); ST.wish++; save(); bell(392, 0.12, 3.2); setTimeout(function () { bell(587.3, 0.08, 3.0); }, 260); toast('🕯 願いが とどきますように'); };
      });
      return inR;
    }
    // 鍾乳石の音階(さわると鳴る・まねっこ)
    var ORG = null, OC = (KEI.cells || []).filter(function (c) { return c.kind === 'organ'; })[0];
    if (OC) {
      var NOTE = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66, 1318.51, 1567.98, 1760.0], st2 = [], cols = [];
      var g0;
      NOTE.forEach(function (f, i) {
        var a3 = i / NOTE.length * TAU, x3 = OC.c[0] + Math.cos(a3) * OC.ra * 0.5, y3 = OC.c[1] + Math.sin(a3) * OC.rb * 0.5, top = OC.z + OC.h * 0.8, len = OC.h * 0.8 - 2.0 - (i % 5) * 0.25 + 0.6;
        st2.push({ x: x3, y: y3, top: top, len: len, f: f, glow: 0 }); tmpC.setHSL(i / NOTE.length * 0.85, 0.7, 0.62); cols.push([tmpC.r, tmpC.g, tmpC.b]);
      });
      // 2026-12-06 細かく描き直し: 前は 色つきの 細い円すい。いまは 太さの ちがう でこぼこの鍾乳石(根もとに 小さな つらら)・
      //   先に 光るしずく・床に 光の輪。さわると しずくと 輪が ぱっと光って 輪が広がる
      g0 = A.lumpyCone(12, 12, true, 0.13);
      var gm = A.gemMat(false), im = new THREE.InstancedMesh(g0, gm, st2.length * 3);
      st2.forEach(function (s, i) {
        tmpE.set(0, i * 2.1, 0); tmpQ.setFromEuler(tmpE); tmpS.set(0.34 + (i % 3) * 0.05, s.len, 0.34 + (i % 3) * 0.05); tmpP.set(s.x, s.top, -s.y); tmpM.compose(tmpP, tmpQ, tmpS); im.setMatrixAt(i, tmpM); im.setColorAt(i, tmpC.setRGB(cols[i][0], cols[i][1], cols[i][2]));
        for (var q = 0; q < 2; q++) {          // 根もとの 小さな つらら(同じ色・うすく)
          var an = i * 1.3 + q * 2.6, k = st2.length + i * 2 + q;
          tmpQ.identity(); tmpS.set(0.16, s.len * (0.28 + q * 0.12), 0.16); tmpP.set(s.x + Math.cos(an) * 0.42, s.top + 0.1, -(s.y + Math.sin(an) * 0.42)); tmpM.compose(tmpP, tmpQ, tmpS);
          im.setMatrixAt(k, tmpM); im.setColorAt(k, tmpC.setRGB(cols[i][0] * 0.6, cols[i][1] * 0.6, cols[i][2] * 0.6));
        }
      });
      im.instanceMatrix.needsUpdate = true; im.instanceColor.needsUpdate = true; im.renderOrder = 6; group.add(im);
      // 先の 光るしずく と 床の 光の輪(足し算の光)
      var dropM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }); dropM.toneMapped = false;
      var ringM = new THREE.ShaderMaterial({ uniforms: { uT: U.uT }, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide,
        vertexShader: 'varying vec2 vU; varying vec3 vC; void main(){ vU = uv * 2.0 - 1.0;\n#ifdef USE_INSTANCING_COLOR\n vC = instanceColor;\n#else\n vC = vec3(1.0);\n#endif\n gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform float uT; varying vec2 vU; varying vec3 vC; void main(){ float r = length(vU); if (r > 1.0) discard; float ring = exp(-pow((r - 0.62) * 9.0, 2.0)) + exp(-pow((r - 0.25) * 12.0, 2.0)) * 0.4; float a = ring * (0.85 + 0.15 * sin(uT * 2.0 + r * 9.0)); gl_FragColor = vec4(vC * a, 1.0); }' });
      ringM.fog = false; ringM.toneMapped = false;
      var drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.075, 10, 8), dropM, st2.length), rings = new THREE.InstancedMesh(new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), ringM, st2.length);
      drops.renderOrder = 7; rings.renderOrder = 7; group.add(drops); group.add(rings);
      ORG = { s: st2, im: im, cols: cols, seq: [], want: null, step: 0, playing: false, drops: drops, rings: rings };
      var organFx = function (i, t) {        // しずく(ゆれて光る)と 輪(さわると 大きく 明るく)
        var s = st2[i], gl = s.glow, k = 0.35 + gl * 2.6 + 0.1 * Math.sin(t * 2.3 + i);
        tmpQ.identity(); tmpS.setScalar(1 + gl * 0.8); tmpP.set(s.x, s.top - s.len - 0.06 - 0.03 * Math.sin(t * 1.7 + i * 0.7), -s.y); tmpM.compose(tmpP, tmpQ, tmpS); drops.setMatrixAt(i, tmpM); drops.setColorAt(i, tmpC.setRGB(cols[i][0] * (0.6 + k), cols[i][1] * (0.6 + k), cols[i][2] * (0.6 + k)));
        tmpS.setScalar(0.55 + gl * 1.6 * (1.2 - gl)); tmpP.set(s.x, OC.z + 0.05, -s.y); tmpM.compose(tmpP, tmpQ, tmpS); rings.setMatrixAt(i, tmpM); rings.setColorAt(i, tmpC.setRGB(cols[i][0] * (0.25 + gl * 1.2), cols[i][1] * (0.25 + gl * 1.2), cols[i][2] * (0.25 + gl * 1.2)));
      };
      st2.forEach(function (s, i) { organFx(i, 0); });
      drops.instanceMatrix.needsUpdate = true; drops.instanceColor.needsUpdate = true; rings.instanceMatrix.needsUpdate = true; rings.instanceColor.needsUpdate = true;
      ORG.fx = organFx;
    }
    function organHit(i) {
      var s = ORG.s[i]; s.glow = 1; bell(s.f, 0.2, 2.6);
      if (ORG.want && !ORG.playing) {
        if (ORG.want[ORG.step] === i) { ORG.step++; if (ORG.step >= ORG.want.length) { var msg = '🎵 ぴったり!'; if (!ST.prize.organ) { ST.prize.organ = 1; bonus(3); msg += ' かけら 3こ プレゼント 💎'; } ORG.want = null; setTimeout(function () { toast(msg); chime(); }, 400); refreshPanel(); } }
        else { ORG.want = null; toast('🎵 ざんねん… もう一度 お手本を聞いてね'); refreshPanel(); }
      }
    }
    function organTick(t, dt, p) {
      if (!ORG) return false;
      ORG.s.forEach(function (s, i) { if (s.glow > 0) { s.glow = Math.max(0, s.glow - dt * 1.2); var k = 1 + s.glow * 2.2; ORG.im.setColorAt(i, tmpC.setRGB(ORG.cols[i][0] * k, ORG.cols[i][1] * k, ORG.cols[i][2] * k)); ORG.im.instanceColor.needsUpdate = true; } });
      var nearO = Math.hypot(p.x - OC.c[0], p.y - OC.c[1]) < 40;      // しずくと 輪は 近いときだけ 動かす
      ORG.drops.visible = ORG.rings.visible = nearO;
      if (nearO) { for (var oi = 0; oi < ORG.s.length; oi++) ORG.fx(oi, t); ORG.drops.instanceMatrix.needsUpdate = true; ORG.drops.instanceColor.needsUpdate = true; ORG.rings.instanceMatrix.needsUpdate = true; ORG.rings.instanceColor.needsUpdate = true; }
      var inR = Math.hypot(p.x - OC.c[0], p.y - OC.c[1]) < OC.ra + 0.8 && Math.abs(p.g - OC.z) < 3;
      if (inR) openPanel('organ' + (ORG.want ? 'w' + ORG.step : '') + (ORG.playing ? 'p' : ''), '<h4>🎵 鍾乳石の音階</h4><p>' + (ORG.want ? 'お手本と 同じ順に、鍾乳石を さわってね(' + ORG.step + ' / ' + ORG.want.length + ')' : '色のついた 鍾乳石を さわると 音が鳴ります。「まねっこ」で お手本と同じ順に さわれたら かけら3こ。') + '</p><div class="row"><button id="ugMane"' + (ORG.playing ? ' disabled' : '') + '>🎵 まねっこ(お手本を聞く)</button></div>', function () {
        document.getElementById('ugMane').onclick = function () {
          var seq = [], n = 5; for (var i = 0; i < n; i++) seq.push(Math.floor(Math.random() * ORG.s.length));
          ORG.want = seq; ORG.step = 0; ORG.playing = true; refreshPanel();
          seq.forEach(function (k, j) { setTimeout(function () { organHit(k); if (j === seq.length - 1) setTimeout(function () { ORG.playing = false; refreshPanel(); }, 500); }, 600 + j * 700); });
        };
      });
      return inR;
    }

    // ================= さわったもの(鍾乳石・的) =================
    var ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), downXY = null;
    var cvs = host.renderer ? host.renderer.domElement : null;
    if (cvs) {
      cvs.addEventListener('pointerdown', function (e) { downXY = [e.clientX, e.clientY]; });
      window.addEventListener('pointerup', function (e) {
        if (!downXY || e.target !== cvs || Math.abs(e.clientX - downXY[0]) > 8 || Math.abs(e.clientY - downXY[1]) > 8) return;
        var rc = cvs.getBoundingClientRect(); ndc.set((e.clientX - rc.left) / rc.width * 2 - 1, -((e.clientY - rc.top) / rc.height) * 2 + 1); ray.setFromCamera(ndc, host.camera);
        if (MATO && MATO.on) { ac(); if (matoThrow(ray.ray)) { e.stopPropagation(); e.stopImmediatePropagation(); return; } }
        if (ORG && ORG.near) {
          var best = -1, bd = 1e9, v = new THREE.Vector3();
          ORG.s.forEach(function (s, i) { var a = new THREE.Vector3(s.x, s.top, -s.y), b = new THREE.Vector3(s.x, s.top - s.len, -s.y), cp = new THREE.Vector3(), cr = new THREE.Vector3(); var d2 = ray.ray.distanceSqToSegment(a, b, cr, cp); if (d2 < 0.45 * 0.45 && d2 < bd) { bd = d2; best = i; } });
          if (best >= 0) { organHit(best); e.stopPropagation(); e.stopImmediatePropagation(); }
        }
      }, true);
    }

    // ================= 地底ゲームセンター(chika_game.js) =================
    var GCEN = null;
    if (window.OBRA_chika_game) { try { GCEN = OBRA_chika_game.build(A, { ST: ST, save: save, coins: coins, spend: spend, bonus: bonus, hud: hud, openPanel: openPanel, closePanel: closePanel, refreshPanel: function () { refreshPanel(); hud(); }, toast: toast, bell: bell, chime: chime, ac: ac }); } catch (e) { console.error('ゲームセンター', e); } }
    var CASI = null;      // 2026-12-05 メダルの大広間
    if (window.OBRA_chika_casino) { try { CASI = OBRA_chika_casino.build(A, { ST: ST, save: save, coins: coins, spend: spend, bonus: bonus, hud: hud, openPanel: openPanel, closePanel: closePanel, refreshPanel: function () { refreshPanel(); hud(); }, toast: toast, bell: bell, chime: chime, ac: ac, LANC: LANC }); } catch (e) { console.error('メダルの大広間', e); } }
    // ================= 毎こま =================
    var under = false;
    K.TICKS.push(function (dt, t) {
      var p = host.getPos(); if (!p) return;
      var hT = host.hTerrain ? host.hTerrain(p.x, p.y) : 1e9, d = Math.hypot(p.x - KEI.hall.c[0], p.y - KEI.hall.c[1]);
      var u2 = p.g < hT - 2.5 && d < 300;
      if (u2 !== under) { under = u2; hudEl.hidden = !under; if (!under) closePanel(); else hud(); }
      lanColor(t);
      if (ST.lan === 'kin') U.uLan.value *= 1.7;
      if (!under) { ROOMS.forEach(function (R) { if (R.st.vid && !R.st.vid.paused) R.st.vid.pause(); }); return; }
      kakTick(t, p); matoTick(t, dt);
      var R = roomTick(dt, p), used = false;
      if (R) { roomPanel(R); used = true; }
      if (!used && GCEN) used = GCEN.tick(dt, t, p); if (!used && CASI) used = CASI.tick(dt, t, p);
      if (!used) { for (var i = 0; i < SHOPS.length; i++) if (SHOPS[i].box.inside(p.x, p.y, p.g + 1)) { shopPanel(SHOPS[i]); used = true; break; } }
      if (!used) used = gameTick(dt, p) || used; else gameTick(dt, p);
      if (!used) used = wishTick(p);
      if (ORG) ORG.near = organTick(t, dt, p) && !used;
      if (ORG && ORG.near) used = true;
      if (!used) closePanel();
    });
    hud();
    return { gc: GCEN, cas: CASI, state: function () { return ST; }, save: save, coins: coins, spend: spend,   // save・coins・spend: 地上のゲーム広場(game_hiroba.js)も使う 2026-12-21
      rooms: ROOMS, mato: function () { return MATO; }, game: function () { return GAME; }, organ: function () { return ORG; } };
  } };
})();
