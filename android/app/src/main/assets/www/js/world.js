// world.js — بناء ميدان نجيّة: الشوارع، المباني، المحلات، الإضاءة، التصادم، الخريطة المصغرة
'use strict';
(function () {
  var W = G.world = {};
  var mats = {};
  G.mat = function (key, color, opts) {
    if (mats[key]) return mats[key];
    var o = Object.assign({ color: color }, opts || {});
    var m = new THREE.MeshLambertMaterial(o);
    mats[key] = m; return m;
  };

  // ---------- دمج الأشكال الثابتة لتقليل عدد مرات الرسم ----------
  var bucket = {};
  var tmpM = new THREE.Matrix4(), tmpQ = new THREE.Quaternion(), tmpE = new THREE.Euler(), tmpS = new THREE.Vector3();
  function add(geo, matKey, x, y, z, ry, sx, sy, sz) {
    tmpE.set(0, ry || 0, 0); tmpQ.setFromEuler(tmpE); tmpS.set(sx || 1, sy || 1, sz || 1);
    tmpM.compose(new THREE.Vector3(x, y, z), tmpQ, tmpS);
    var g = geo.clone(); g.applyMatrix4(tmpM);
    (bucket[matKey] = bucket[matKey] || []).push(g);
  }
  W.add = add;
  function merge(list) {
    var nv = 0, ni = 0, i, g;
    for (i = 0; i < list.length; i++) { g = list[i]; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    var pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), uv = new Float32Array(nv * 2);
    var idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni);
    var vo = 0, io = 0;
    for (i = 0; i < list.length; i++) {
      g = list[i]; var c = g.attributes.position.count;
      pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3);
      if (g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
      if (g.index) { var a = g.index.array; for (var j = 0; j < a.length; j++) idx[io++] = a[j] + vo; }
      else { for (var k = 0; k < c; k++) idx[io++] = vo + k; }
      vo += c; g.dispose();
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1));
    out.computeBoundingSphere();
    return out;
  }
  function flush(scene) {
    Object.keys(bucket).forEach(function (k) {
      var m = new THREE.Mesh(merge(bucket[k]), mats[k]);
      m.receiveShadow = true; m.castShadow = k.indexOf('ground') < 0 && k.indexOf('road') < 0;
      m.matrixAutoUpdate = false; m.updateMatrix();
      scene.add(m);
    });
    bucket = {};
  }

  // ---------- التصادم ----------
  var CELL = 16, grid = {};
  W.boxes = []; W.circles = [];
  function key(cx, cz) { return cx + ',' + cz; }
  function addBox(x0, x1, z0, z1, tag) {
    var b = { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0: Math.min(z0, z1), z1: Math.max(z0, z1), tag: tag || '' };
    W.boxes.push(b);
    for (var cx = Math.floor(b.x0 / CELL); cx <= Math.floor(b.x1 / CELL); cx++)
      for (var cz = Math.floor(b.z0 / CELL); cz <= Math.floor(b.z1 / CELL); cz++)
        (grid[key(cx, cz)] = grid[key(cx, cz)] || []).push(b);
    return b;
  }
  W.addBox = addBox;
  W.near = function (x, z) {
    var a = grid[key(Math.floor(x / CELL), Math.floor(z / CELL))]; return a || [];
  };
  // يحرك دايرة نصف قطرها r ويرجّع الموضع المصحح
  W.collide = function (x, z, r) {
    var hit = false, seen = [];
    for (var ox = -1; ox <= 1; ox++) for (var oz = -1; oz <= 1; oz++) {
      var a = grid[key(Math.floor(x / CELL) + ox, Math.floor(z / CELL) + oz)];
      if (!a) continue;
      for (var i = 0; i < a.length; i++) {
        var b = a[i]; if (seen.indexOf(b) >= 0) continue; seen.push(b);
        var nx = G.clamp(x, b.x0, b.x1), nz = G.clamp(z, b.z0, b.z1);
        var dx = x - nx, dz = z - nz, d2 = dx * dx + dz * dz;
        if (d2 < r * r) {
          hit = true;
          if (d2 > 1e-6) { var d = Math.sqrt(d2); x = nx + dx / d * r; z = nz + dz / d * r; }
          else {
            var l = x - b.x0, rr = b.x1 - x, t = z - b.z0, bb = b.z1 - z, m = Math.min(l, rr, t, bb);
            if (m === l) x = b.x0 - r; else if (m === rr) x = b.x1 + r; else if (m === t) z = b.z0 - r; else z = b.z1 + r;
          }
        }
      }
    }
    for (var j = 0; j < W.circles.length; j++) {
      var c = W.circles[j], ddx = x - c.x, ddz = z - c.z, dd = Math.sqrt(ddx * ddx + ddz * ddz), R = c.r + r;
      if (dd < R && dd > 0.0001) { hit = true; x = c.x + ddx / dd * R; z = c.z + ddz / dd * R; }
    }
    var L = 118; if (x < -L) { x = -L; hit = true; } if (x > L) { x = L; hit = true; } if (z < -L) { z = -L; hit = true; } if (z > L) { z = L; hit = true; }
    return { x: x, z: z, hit: hit };
  };
  W.inside = function (x, z) {
    var a = W.near(x, z);
    for (var i = 0; i < a.length; i++) { var b = a[i]; if (x > b.x0 && x < b.x1 && z > b.z0 && z < b.z1) return true; }
    return false;
  };

  // ---------- قوام الشبابيك ----------
  function winTex(lit) {
    var c = document.createElement('canvas'); c.width = 64; c.height = 64;
    var x = c.getContext('2d');
    x.fillStyle = lit ? '#000' : '#fff'; x.fillRect(0, 0, 64, 64);
    if (!lit) { x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(0, 58, 64, 6); }
    x.fillStyle = lit ? '#ffcf7a' : '#3b3d45'; x.fillRect(18, 16, 28, 30);
    if (!lit) { x.fillStyle = '#7a5a3a'; x.fillRect(14, 46, 36, 4); x.fillStyle = '#6b8fa8'; x.fillRect(20, 18, 11, 26); x.fillRect(33, 18, 11, 26); }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace;
    t.magFilter = THREE.NearestFilter;
    return t;
  }
  var WALLS = ['#b9603f', '#d8c39d', '#a8a39a', '#e1a68e', '#9cc0c9', '#c9d39b', '#cf8a54', '#e9dcc0', '#8d6e5c'];
  var winD, winL;
  function bMat(i) {
    return G.mat('bld' + i, WALLS[i], { map: winD, emissive: 0xffffff, emissiveMap: winL, emissiveIntensity: 0 });
  }
  W.bldMats = [];

  function scaleUV(g, su, sv) {
    var uv = g.attributes.uv;
    for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  var BOX = new THREE.BoxGeometry(1, 1, 1);
  function building(x0, x1, z0, z1, floors, ci, baseY) {
    var w = x1 - x0, d = z1 - z0, h = floors * 3.2, y0 = baseY || 0;
    var g = new THREE.BoxGeometry(w, h, d);
    // كل وش ياخد عدد شبابيك حسب طوله
    var uv = g.attributes.uv, nW = Math.max(1, Math.round(w / 3.2)), nD = Math.max(1, Math.round(d / 3.2));
    for (var f = 0; f < 6; f++) {
      var su = (f < 2) ? nD : nW, sv = floors;
      if (f === 2 || f === 3) { su = 0.01; sv = 0.01; }
      for (var v = 0; v < 4; v++) { var i = f * 4 + v; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); }
    }
    g.translate((x0 + x1) / 2, y0 + h / 2, (z0 + z1) / 2);
    (bucket['bld' + ci] = bucket['bld' + ci] || []).push(g);
    if (!baseY) addBox(x0, x1, z0, z1, 'b');
    // حديد على السطح وخزان مية — شكل البيوت الشعبية
    var top = y0 + h;
    if (Math.random() < 0.8) {
      var n = 2 + Math.floor(Math.random() * 4);
      for (var k = 0; k < n; k++) add(BOX, 'rebar', G.rand(x0 + .4, x1 - .4), top + 0.7, G.rand(z0 + .4, z1 - .4), 0, 0.08, 1.4, 0.08);
    }
    if (Math.random() < 0.5) add(CYL, 'tank', G.rand(x0 + 1, x1 - 1), top + 0.55, G.rand(z0 + 1, z1 - 1), 0, 0.7, 1.1, 0.7);
    if (Math.random() < 0.35) add(BOX, 'dish', G.rand(x0 + 1, x1 - 1), top + 0.5, G.rand(z0 + 1, z1 - 1), Math.random() * 3, 0.9, 0.9, 0.1);
    add(BOX, 'parapet', (x0 + x1) / 2, top + 0.2, (z0 + z1) / 2, 0, w + 0.2, 0.4, d + 0.2);
  }
  var CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 8);
  W.CYL = CYL; W.BOX = BOX;

  // ---------- يافطات بالعربي ----------
  W.textTex = function (txt, bg, fg, w, h, font) {
    var c = document.createElement('canvas'); c.width = w || 512; c.height = h || 128;
    var x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 8; x.strokeRect(4, 4, c.width - 8, c.height - 8); }
    x.fillStyle = fg || '#000'; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = (font || '72px Lalezar, Cairo, sans-serif');
    x.fillText(txt, c.width / 2, c.height / 2 + 4);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 2;
    return t;
  };
  function sign(scene, txt, x, y, z, ry, w, bg, fg) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: W.textTex(txt, bg, fg) }));
    m.position.set(x, y, z); m.rotation.y = ry; scene.add(m); return m;
  }
  W.sign = sign;

  // ---------- محل بواجهة مفتوحة تقدر تدخله ----------
  // open: الاتجاه المفتوح n(z-) s(z+) e(x+) w(x-)
  function shop(scene, o) {
    var x0 = o.x0, x1 = o.x1, z0 = o.z0, z1 = o.z1, h = o.h || 3.4, t = 0.3, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    var wk = 'shop_' + o.color;
    G.mat(wk, o.color);
    add(BOX, 'floor', cx, 0.03, cz, 0, x1 - x0, 0.06, z1 - z0);
    add(BOX, wk, cx, h + 0.15, cz, 0, x1 - x0 + 0.4, 0.3, z1 - z0 + 0.4);
    function wall(ax0, ax1, az0, az1) { add(BOX, wk, (ax0 + ax1) / 2, h / 2, (az0 + az1) / 2, 0, ax1 - ax0, h, az1 - az0); addBox(ax0, ax1, az0, az1, 'w'); }
    if (o.open !== 'n') wall(x0, x1, z0, z0 + t);
    if (o.open !== 's') wall(x0, x1, z1 - t, z1);
    if (o.open !== 'w') wall(x0, x0 + t, z0, z1);
    if (o.open !== 'e') wall(x1 - t, x1, z0, z1);
    // عمودين على الواجهة
    var sx, sz, ry, sw;
    if (o.open === 'n' || o.open === 's') {
      var zz = o.open === 'n' ? z0 : z1;
      wall(x0, x0 + 0.5, zz - 0.25, zz + 0.25); wall(x1 - 0.5, x1, zz - 0.25, zz + 0.25);
      sx = cx; sz = zz + (o.open === 'n' ? -0.32 : 0.32); ry = o.open === 'n' ? Math.PI : 0; sw = Math.min(x1 - x0 - 1, 9);
      add(BOX, 'awn_' + o.awn, cx, h - 0.3, zz + (o.open === 'n' ? -0.9 : 0.9), 0, x1 - x0, 0.12, 1.8);
    } else {
      var xx = o.open === 'w' ? x0 : x1;
      wall(xx - 0.25, xx + 0.25, z0, z0 + 0.5); wall(xx - 0.25, xx + 0.25, z1 - 0.5, z1);
      sx = xx + (o.open === 'w' ? -0.32 : 0.32); sz = cz; ry = o.open === 'w' ? -Math.PI / 2 : Math.PI / 2; sw = Math.min(z1 - z0 - 1, 9);
      add(BOX, 'awn_' + o.awn, xx + (o.open === 'w' ? -0.9 : 0.9), h - 0.3, cz, 0, 1.8, 0.12, z1 - z0);
    }
    G.mat('awn_' + o.awn, o.awn || '#2a7');
    if (o.sign) sign(scene, o.sign, sx, h + 0.9, sz, ry, sw, o.signBg || '#ffcc29', o.signFg || '#7a1a10');
    if (o.floors) building(x0, x1, z0, z1, o.floors, o.ci || 1, h + 0.3);
    // الكاونتر جوه عند الحيطة الورانية
    var c = { x: cx, z: cz };
    if (o.counter !== false) {
      if (o.open === 'n') { add(BOX, 'counter', cx, 0.55, z1 - 1.6, 0, Math.min(4, x1 - x0 - 2), 1.1, 0.8); addBox(cx - 2, cx + 2, z1 - 2, z1 - 1.2, 'c'); c = { x: cx, z: z1 - 2.8 }; }
      if (o.open === 's') { add(BOX, 'counter', cx, 0.55, z0 + 1.6, 0, Math.min(4, x1 - x0 - 2), 1.1, 0.8); addBox(cx - 2, cx + 2, z0 + 1.2, z0 + 2, 'c'); c = { x: cx, z: z0 + 2.8 }; }
      if (o.open === 'w') { add(BOX, 'counter', x1 - 1.6, 0.55, cz, 0, 0.8, 1.1, Math.min(4, z1 - z0 - 2)); addBox(x1 - 2, x1 - 1.2, cz - 2, cz + 2, 'c'); c = { x: x1 - 2.8, z: cz }; }
      if (o.open === 'e') { add(BOX, 'counter', x0 + 1.6, 0.55, cz, 0, 0.8, 1.1, Math.min(4, z1 - z0 - 2)); addBox(x0 + 1.2, x0 + 2, cz - 2, cz + 2, 'c'); c = { x: x0 + 2.8, z: cz }; }
    }
    return c;
  }

  // ---------- الأماكن ----------
  W.places = {};
  W.reserved = [];
  function reserve(x0, x1, z0, z1) { W.reserved.push({ x0: x0, x1: x1, z0: z0, z1: z1 }); }
  function overlapsReserved(x0, x1, z0, z1) {
    for (var i = 0; i < W.reserved.length; i++) { var r = W.reserved[i]; if (x0 < r.x1 + 1 && x1 > r.x0 - 1 && z0 < r.z1 + 1 && z1 > r.z0 - 1) return true; }
    return false;
  }
  W.roadsH = [-60, 0, 60]; W.roadsV = [-60, 0, 60]; W.RW = 12;
  W.isRoad = function (x, z) {
    for (var i = 0; i < 3; i++) { if (Math.abs(z - W.roadsH[i]) < 6) return true; if (Math.abs(x - W.roadsV[i]) < 6) return true; }
    return false;
  };

  W.lampBulbs = null;
  W.build = function (scene) {
    winD = winTex(false); winL = winTex(true);
    for (var i = 0; i < WALLS.length; i++) W.bldMats.push(bMat(i));
    G.mat('ground', '#c4ad86'); G.mat('road', '#4b4a4f'); G.mat('line', '#e8e2cf'); G.mat('walk', '#a39b8c');
    G.mat('rebar', '#5a3c2c'); G.mat('tank', '#202226'); G.mat('dish', '#e8e8e8'); G.mat('parapet', '#b6aa98');
    G.mat('floor', '#8f7f6c'); G.mat('counter', '#7b4b2a'); G.mat('wood', '#8a5a33'); G.mat('green', '#4e8f3a');
    G.mat('trunk', '#6b4a2f'); G.mat('pole', '#3b3b40'); G.mat('metal', '#9aa0a6'); G.mat('red', '#c8442e');
    G.mat('white', '#f2f0ea'); G.mat('blue', '#2f5fa7'); G.mat('black', '#222'); G.mat('yellow', '#ffcc29');
    G.mat('chair', '#2f8f5e'); G.mat('tire', '#1c1c1c'); G.mat('pot', '#b8b8b8'); G.mat('shelf', '#d9d0c0');
    G.mat('grass', '#5d9a40'); G.mat('wall2', '#d6cbb5'); G.mat('pwall', '#e7e7ef'); G.mat('pblue', '#264d8c');
    G.mat('bed', '#7f3d5c'); G.mat('rug', '#a8322a');

    // الأرض والشوارع
    add(BOX, 'ground', 0, -0.05, 0, 0, 250, 0.1, 250);
    W.roadsH.forEach(function (z) { add(BOX, 'road', 0, 0.01, z, 0, 240, 0.04, W.RW); for (var x = -116; x < 116; x += 8) add(BOX, 'line', x, 0.04, z, 0, 3, 0.02, 0.25); });
    W.roadsV.forEach(function (x) { add(BOX, 'road', x, 0.012, 0, 0, W.RW, 0.04, 240); for (var z = -116; z < 116; z += 8) add(BOX, 'line', x, 0.045, z, 0, 0.25, 0.02, 3); });
    // الرصيف
    W.roadsH.forEach(function (z) { add(BOX, 'walk', 0, 0.06, z - 7, 0, 240, 0.12, 2); add(BOX, 'walk', 0, 0.06, z + 7, 0, 240, 0.12, 2); });
    W.roadsV.forEach(function (x) { add(BOX, 'walk', x - 7, 0.065, 0, 0, 2, 0.12, 240); add(BOX, 'walk', x + 7, 0.065, 0, 0, 2, 0.12, 240); });

    // جزيرة الميدان في النص
    add(CYL, 'walk', 0, 0.15, 0, 0, 13, 0.3, 13);
    add(CYL, 'grass', 0, 0.32, 0, 0, 12, 0.1, 12);
    add(CYL, 'white', 0, 2.2, 0, 0, 0.9, 4.2, 0.9);
    add(BOX, 'red', 0, 4.6, 0, 0, 1.5, 0.5, 1.5); add(BOX, 'white', 0, 5.1, 0, 0, 1.5, 0.5, 1.5); add(BOX, 'black', 0, 5.6, 0, 0, 1.5, 0.5, 1.5);
    W.circles.push({ x: 0, z: 0, r: 6.3 });
    palm(4, 3); palm(-4, -3); palm(-3, 4); palm(3, -4);

    // ---- الناصية الرئيسية ----
    reserve(8, 22, -22, -8);
    W.places.naseya = { x: 12, z: -12, name: 'الناصية' };
    add(BOX, 'yellow', 18, 1.2, -18, 0, 3, 2.4, 3); addBox(16.5, 19.5, -19.5, -16.5);
    add(BOX, 'red', 18, 2.55, -18, 0, 3.6, 0.3, 3.6);
    sign(scene, 'كشك الحاج', 18, 2.0, -16.45, 0, 2.8, '#c8442e', '#fff');
    add(BOX, 'wood', 13, 0.45, -19.5, 0, 4, 0.15, 0.8); add(BOX, 'wood', 11.3, 0.22, -19.5, 0, 0.2, 0.45, 0.6); add(BOX, 'wood', 14.7, 0.22, -19.5, 0, 0.2, 0.45, 0.6);
    addBox(11, 15, -19.9, -19.1);
    reserve(8, 22, -34, -24); building(8, 22, -34, -24, 4, 2);

    // ---- قهوة عم سيد ----
    reserve(-32, -14, 8, 22);
    var cafeC = shop(scene, { x0: -32, x1: -16, z0: 8, z1: 20, open: 'n', color: '#1f8a83', awn: '#c8442e', sign: 'قهوة عم سيد', signBg: '#1f8a83', signFg: '#ffcc29', floors: 3, ci: 1 });
    W.places.cafe = { x: cafeC.x, z: cafeC.z, name: 'القهوة' };
    for (var t = 0; t < 4; t++) { var tx = -29 + t * 4, tz = 12.5; table(tx, tz); }
    add(BOX, 'black', -24, 2.2, 19.6, 0, 2.2, 1.3, 0.1);

    // ---- فول وطعمية ----
    reserve(-34, -16, -20, -8);
    var foulC = shop(scene, { x0: -32, x1: -20, z0: -18, z1: -8, open: 's', color: '#f2e2b8', awn: '#2a7a3a', sign: 'فول وطعمية أبو علي', signBg: '#fff6e0', signFg: '#2a7a3a', floors: 2, ci: 3 });
    W.places.foul = { x: foulC.x, z: foulC.z, name: 'الفول' };
    add(CYL, 'pot', -26, 1.35, -16.4, 0, 0.9, 0.6, 0.9);
    add(BOX, 'wood', -36, 0.6, -9.5, 0, 2.2, 1.2, 1.2); add(CYL, 'pot', -36, 1.5, -9.5, 0, 0.8, 0.6, 0.8); addBox(-37.1, -34.9, -10.1, -8.9);

    // ---- سوبر ماركت ----
    reserve(22, 40, 8, 22);
    var smC = shop(scene, { x0: 24, x1: 38, z0: 8, z1: 20, open: 'n', color: '#e9e4d8', awn: '#2f5fa7', sign: 'سوبر ماركت البركة', signBg: '#2f5fa7', signFg: '#fff', floors: 3, ci: 4 });
    W.places.market = { x: smC.x, z: smC.z, name: 'السوبر ماركت' };
    for (var s = 0; s < 3; s++) { add(BOX, 'shelf', 26.5 + s * 4.5, 1, 13, 0, 0.8, 2, 3.4); addBox(26.1 + s * 4.5, 26.9 + s * 4.5, 11.3, 14.7); }

    // ---- محل هدوم ----
    reserve(24, 38, -20, -8);
    var clC = shop(scene, { x0: 26, x1: 36, z0: -18, z1: -8, open: 's', color: '#e7b9c9', awn: '#7a2d5a', sign: 'محل هدوم الشياكة', signBg: '#7a2d5a', signFg: '#fff', floors: 3, ci: 3 });
    W.places.clothes = { x: clC.x, z: clC.z, name: 'محل الهدوم' };
    add(BOX, 'metal', 27.5, 1.6, -13, 0, 0.1, 0.1, 3); add(BOX, 'red', 27.5, 1.1, -12, 0, 0.5, 0.9, 0.3); add(BOX, 'blue', 27.5, 1.1, -14, 0, 0.5, 0.9, 0.3);

    // ---- موقف التكاتك ----
    reserve(40, 56, 8, 34);
    W.places.tuktuk = { x: 46, z: 14, name: 'موقف التكاتك' };
    add(BOX, 'walk', 48, 0.05, 21, 0, 14, 0.1, 24);
    add(BOX, 'pole', 42, 1.6, 9, 0, 0.15, 3.2, 0.15);
    sign(scene, 'موقف التكاتك', 42, 3.4, 8.9, Math.PI, 3.2, '#ffcc29', '#1b1714');

    // ---- الجراج ومحل الخردة ----
    reserve(66, 88, -34, -10);
    var garC = shop(scene, { x0: 68, x1: 84, z0: -30, z1: -14, open: 'w', color: '#6d6f75', awn: '#ffcc29', sign: 'جراج الأسطى جابر', signBg: '#1b1714', signFg: '#ffcc29', counter: true, floors: 1, ci: 2 });
    W.places.garage = { x: garC.x, z: garC.z, name: 'الجراج', spawn: { x: 63.5, z: -22 } };
    for (var ti = 0; ti < 3; ti++) add(CYL, 'tire', 82, 0.25 + ti * 0.42, -16.5, 0, 1.1, 0.38, 1.1);
    addBox(81.4, 82.6, -17.1, -15.9);
    reserve(66, 80, -48, -36);
    var junkC = shop(scene, { x0: 68, x1: 76, z0: -46, z1: -38, open: 'w', color: '#8a6a4a', awn: '#555', sign: 'خردة وعِدّة', signBg: '#555', signFg: '#ffcc29', floors: 0 });
    W.places.junk = { x: junkC.x, z: junkC.z, name: 'محل الخردة' };

    // ---- قسم الشرطة ----
    reserve(-88, -66, -38, -10);
    var polC = shop(scene, { x0: -86, x1: -68, z0: -34, z1: -14, open: 'e', color: '#e7e7ef', awn: '#264d8c', sign: 'قسم شرطة نجيّة', signBg: '#264d8c', signFg: '#fff', floors: 2, ci: 7 });
    W.places.police = { x: polC.x, z: polC.z, name: 'القسم', spawn: { x: -64, z: -24 } };
    add(BOX, 'pole', -67, 3, -12, 0, 0.12, 6, 0.12);
    var flag = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshBasicMaterial({ map: flagTex(), side: THREE.DoubleSide }));
    flag.position.set(-67, 5.3, -11.1); flag.rotation.y = Math.PI / 2; scene.add(flag);

    // ---- بيت البطل ----
    reserve(-34, -16, 66, 82);
    var homeC = shop(scene, { x0: -32, x1: -20, z0: 68, z1: 80, open: 'n', color: '#d6b48e', awn: '#6b4a2f', sign: 'بيت العيلة', signBg: '#6b4a2f', signFg: '#ffcc29', floors: 2, ci: 1, counter: false });
    W.places.home = { x: -26, z: 74, name: 'البيت' };
    add(BOX, 'bed', -29.5, 0.45, 77, 0, 2.2, 0.6, 3); addBox(-30.6, -28.4, 75.5, 78.5);
    add(BOX, 'wood', -21.5, 1.1, 78.8, 0, 2, 2.2, 0.8); addBox(-22.5, -20.5, 78.4, 79.3);
    add(BOX, 'rug', -26, 0.07, 73, 0, 3, 0.02, 2);

    // ---- مخزن عصابة الشبح ----
    reserve(70, 108, 70, 108);
    W.places.hideout = { x: 86, z: 86, name: 'المخزن' };
    add(BOX, 'walk', 89, 0.05, 89, 0, 36, 0.1, 36);
    function fence(x0, x1, z0, z1) { add(BOX, 'metal', (x0 + x1) / 2, 1.2, (z0 + z1) / 2, 0, x1 - x0, 2.4, z1 - z0); addBox(x0, x1, z0, z1); }
    fence(72, 106, 71, 71.4); fence(72, 106, 106.6, 107); fence(105.6, 106, 71, 107); fence(72, 72.4, 71, 84); fence(72, 72.4, 94, 107);
    shop(scene, { x0: 88, x1: 104, z0: 88, z1: 104, open: 'w', color: '#5b5048', awn: '#333', sign: 'مخزن', signBg: '#333', signFg: '#ddd', counter: false });
    for (var cr = 0; cr < 5; cr++) { var cx = G.rand(76, 86), cz = G.rand(76, 102); add(BOX, 'wood', cx, 0.6, cz, Math.random(), 1.2, 1.2, 1.2); addBox(cx - .7, cx + .7, cz - .7, cz + .7); }
    W.places.bag = { x: 100, z: 96, name: 'الشنطة' };

    // ---- محطة الوصول ----
    W.places.stop = { x: 3.5, z: -95, name: 'المحطة' }; reserve(6, 14, -106, -94);
    add(BOX, 'pole', 8, 1.4, -102, 0, 0.12, 2.8, 0.12); add(BOX, 'blue', 8, 2.9, -102, 0, 1.2, 0.6, 0.08);
    add(BOX, 'metal', 9.5, 2.5, -100, 0, 2, 0.08, 4); add(BOX, 'metal', 10.4, 1.25, -100, 0, 0.08, 2.5, 4);

    // ---- باقي البيوت والعماير الشعبية ----
    var xr = [[-110, -66], [-54, -6], [6, 54], [66, 110]], zr = xr;
    for (var bx = 0; bx < 4; bx++) for (var bz = 0; bz < 4; bz++) fillBlock(xr[bx][0] + 2, xr[bx][1] - 2, zr[bz][0] + 2, zr[bz][1] - 2);

    // عواميد النور
    var lampPos = [];
    W.roadsH.forEach(function (z) { for (var x = -108; x <= 108; x += 24) if (Math.abs(x) > 10) lampPos.push([x + 3, z - 6.7]); });
    W.roadsV.forEach(function (x) { for (var z = -108; z <= 108; z += 24) if (Math.abs(z) > 10) lampPos.push([x + 6.7, z + 9]); });
    lampPos.forEach(function (p) { add(BOX, 'pole', p[0], 2.5, p[1], 0, 0.15, 5, 0.15); });
    var bulbG = new THREE.BoxGeometry(0.6, 0.25, 0.6);
    W.lampMat = new THREE.MeshLambertMaterial({ color: 0x555555, emissive: 0xffd58a, emissiveIntensity: 0 });
    var im = new THREE.InstancedMesh(bulbG, W.lampMat, lampPos.length), mm = new THREE.Matrix4();
    lampPos.forEach(function (p, i) { mm.makeTranslation(p[0], 5.05, p[1]); im.setMatrixAt(i, mm); });
    scene.add(im);
    W.lamps = lampPos;

    // شجر متفرق على الأرصفة
    for (var tr = 0; tr < 26; tr++) {
      var px, pz;
      if (Math.random() < 0.5) { px = G.rand(-108, 108); pz = G.pick(W.roadsH) + G.pick([-7.2, 7.2]); }
      else { pz = G.rand(-108, 108); px = G.pick(W.roadsV) + G.pick([-7.2, 7.2]); }
      if (Math.abs(px) < 16 && Math.abs(pz) < 16) continue;
      tree(px, pz);
    }
    flush(scene);
    W.buildMini();
  };

  function palm(x, z) {
    add(CYL, 'trunk', x, 2, z, 0, 0.35, 4, 0.35);
    for (var i = 0; i < 5; i++) add(BOX, 'green', x + Math.cos(i * 1.26) * 1.1, 4.1, z + Math.sin(i * 1.26) * 1.1, -i * 1.26, 2.4, 0.12, 0.6);
  }
  var ICO = new THREE.IcosahedronGeometry(1, 0);
  function tree(x, z) {
    add(CYL, 'trunk', x, 1.2, z, 0, 0.3, 2.4, 0.3);
    add(ICO, 'green', x, 3.2, z, Math.random() * 3, 1.6, 1.4, 1.6);
    W.circles.push({ x: x, z: z, r: 0.35 });
  }
  function table(x, z) {
    add(CYL, 'metal', x, 0.75, z, 0, 0.9, 0.06, 0.9); add(CYL, 'metal', x, 0.38, z, 0, 0.1, 0.75, 0.1);
    add(BOX, 'chair', x - 0.9, 0.25, z, 0, 0.5, 0.5, 0.5); add(BOX, 'chair', x + 0.9, 0.25, z, 0, 0.5, 0.5, 0.5);
    W.circles.push({ x: x, z: z, r: 0.5 });
  }
  function flagTex() {
    var c = document.createElement('canvas'); c.width = 96; c.height = 64; var x = c.getContext('2d');
    x.fillStyle = '#ce1126'; x.fillRect(0, 0, 96, 22); x.fillStyle = '#fff'; x.fillRect(0, 21, 96, 22); x.fillStyle = '#111'; x.fillRect(0, 42, 96, 22);
    x.fillStyle = '#c09300'; x.beginPath(); x.arc(48, 32, 7, 0, 7); x.fill();
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  W.blocks = [];
  function fillBlock(x0, x1, z0, z1) {
    W.blocks.push({ x0: x0, x1: x1, z0: z0, z1: z1 });
    // صف مباني على كل ضلع من البلوك
    var depth;
    function row(axis, fixed0, fixed1, from, to) {
      var p = from;
      while (p < to - 4) {
        var w = G.rand(7, 12); if (p + w > to) w = to - p;
        if (w < 4) break;
        var bx0, bx1, bz0, bz1;
        if (axis === 'x') { bx0 = p; bx1 = p + w; bz0 = fixed0; bz1 = fixed1; } else { bz0 = p; bz1 = p + w; bx0 = fixed0; bx1 = fixed1; }
        if (!overlapsReserved(bx0, bx1, bz0, bz1) && Math.random() < 0.93) {
          building(bx0 + 0.15, bx1 - 0.15, bz0, bz1, 2 + Math.floor(Math.random() * 4), Math.floor(Math.random() * WALLS.length));
        }
        p += w;
      }
    }
    depth = G.rand(9, 11);
    row('x', z0 + 2, z0 + 2 + depth, x0 + 2, x1 - 2);
    row('x', z1 - 2 - depth, z1 - 2, x0 + 2, x1 - 2);
    row('z', x0 + 2, x0 + 2 + depth, z0 + 2 + depth + 1, z1 - 2 - depth - 1);
    row('z', x1 - 2 - depth, x1 - 2, z0 + 2 + depth + 1, z1 - 2 - depth - 1);
  }

  // ---------- الليل والنهار ----------
  W.setupLights = function (scene) {
    W.hemi = new THREE.HemisphereLight(0xfff1d6, 0x6b5a46, 0.9); scene.add(W.hemi);
    W.sun = new THREE.DirectionalLight(0xffe2b0, 1.6); scene.add(W.sun); scene.add(W.sun.target);
    var s = W.sun.shadow; s.mapSize.set(1024, 1024); s.camera.left = -40; s.camera.right = 40; s.camera.top = 40; s.camera.bottom = -40; s.camera.near = 1; s.camera.far = 160; s.bias = -0.0008;
    scene.fog = new THREE.Fog(0xcfe3ef, 30, 140);
    scene.background = new THREE.Color(0xcfe3ef);
  };
  var cDay = new THREE.Color(0xbcdcf0), cDusk = new THREE.Color(0xf0a070), cNight = new THREE.Color(0x10162a), cTmp = new THREE.Color();
  W.nightness = 0;
  W.setTime = function (h, scene, focus) {
    var a = (h - 6) / 12 * Math.PI; // شروق 6 وغروب 18
    var el = Math.sin(a), day = G.clamp(el * 2.5 + 0.2, 0, 1);
    W.nightness = 1 - day;
    if (day > 0.5) cTmp.copy(cDusk).lerp(cDay, (day - 0.5) * 2); else cTmp.copy(cNight).lerp(cDusk, day * 2);
    scene.background.copy(cTmp); scene.fog.color.copy(cTmp);
    W.sun.intensity = 0.15 + day * 1.5;
    W.sun.color.setHSL(0.1, 0.6, 0.55 + day * 0.3);
    W.hemi.intensity = 0.5 + day * 0.45;
    W.hemi.color.setHSL(day > 0.3 ? 0.1 : 0.62, 0.4, 0.5 + day * 0.3);
    var sx = Math.cos(a) * 60, sy = Math.max(el, 0.25) * 80;
    if (focus) { W.sun.position.set(focus.x + sx, sy, focus.z + 30); W.sun.target.position.set(focus.x, 0, focus.z); }
    var glow = G.clamp((0.6 - day) * 2, 0, 1);
    W.lampMat.emissiveIntensity = glow * 1.6;
    for (var i = 0; i < W.bldMats.length; i++) W.bldMats[i].emissiveIntensity = glow * 0.9;
  };

  // ---------- الخريطة المصغرة ----------
  W.mini = null;
  W.toMini = function (x, z, S) { return [(x + 120) / 240 * S, (z + 120) / 240 * S]; };
  W.buildMini = function () {
    var S = 520, c = document.createElement('canvas'); c.width = c.height = S; var x = c.getContext('2d');
    x.fillStyle = '#c4ad86'; x.fillRect(0, 0, S, S);
    x.fillStyle = '#4b4a4f';
    var k = S / 240;
    W.roadsH.forEach(function (z) { x.fillRect(0, (z - 6 + 120) * k, S, 12 * k); });
    W.roadsV.forEach(function (xx) { x.fillRect((xx - 6 + 120) * k, 0, 12 * k, S); });
    x.fillStyle = '#5d9a40'; x.beginPath(); x.arc(120 * k, 120 * k, 6 * k, 0, 7); x.fill();
    x.fillStyle = '#8b7d6b';
    W.boxes.forEach(function (b) { if (b.tag === 'b') x.fillRect((b.x0 + 120) * k, (b.z0 + 120) * k, (b.x1 - b.x0) * k, (b.z1 - b.z0) * k); });
    x.fillStyle = '#6a5c4b';
    W.boxes.forEach(function (b) { if (b.tag === 'w') x.fillRect((b.x0 + 120) * k, (b.z0 + 120) * k, Math.max(2, (b.x1 - b.x0) * k), Math.max(2, (b.z1 - b.z0) * k)); });
    x.direction = 'rtl'; x.textAlign = 'center'; x.font = 'bold 15px Cairo, sans-serif';
    Object.keys(W.places).forEach(function (n) {
      var p = W.places[n]; if (n === 'bag' || n === 'stop') return;
      var px = (p.x + 120) * k, pz = (p.z + 120) * k;
      x.fillStyle = '#1b1714'; x.fillRect(px - 32, pz - 11, 64, 20);
      x.fillStyle = '#ffcc29'; x.fillText(p.name, px, pz + 5);
    });
    W.mini = c;
  };
})();
