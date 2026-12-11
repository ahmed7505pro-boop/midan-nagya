// world.js — بناء المنطقة: شوارع منحنية وحارات، مباني، محلات مليانة حاجات، إضاءة، تصادم، خريطة
'use strict';
(function () {
  var W = G.world = {};
  var LIM = 196;            // آخر الماب اللي تقدر توصله
  W.LIM = LIM;
  var mats = {};
  G.mat = function (key, color, opts) {
    if (mats[key]) return mats[key];
    var m = new THREE.MeshLambertMaterial(Object.assign({ color: color }, opts || {}));
    mats[key] = m; return m;
  };

  // ================= بناء ثابت مدموج (مقسم لمربعات عشان الأداء) =================
  var buckets = {}, TILE = 40, tmpC = new THREE.Color();
  var M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), E = new THREE.Euler(), V = new THREE.Vector3(), S3 = new THREE.Vector3();
  function push(kind, g, x, z) {
    var k = kind + ':' + Math.floor(x / TILE) + ',' + Math.floor(z / TILE);
    (buckets[k] = buckets[k] || []).push(g);
  }
  function shade(hex, k) { tmpC.set(hex); var t = k < 0 ? 0 : 1, a = Math.abs(k); return '#' + tmpC.setRGB(tmpC.r + (t - tmpC.r) * a, tmpC.g + (t - tmpC.g) * a, tmpC.b + (t - tmpC.b) * a).getHexString(); }
  function colorize(g, hex) {
    tmpC.set(hex);
    var n = g.attributes.position.count, c = new Float32Array(n * 3);
    for (var i = 0; i < n; i++) { c[i * 3] = tmpC.r; c[i * 3 + 1] = tmpC.g; c[i * 3 + 2] = tmpC.b; }
    g.setAttribute('color', new THREE.BufferAttribute(c, 3));
  }
  // يضيف شكل ملوّن للعالم: geo مشترك بيتنسخ
  function add(geo, hex, x, y, z, ry, sx, sy, sz, rx, rz) {
    var g = geo.clone();
    if (g.index === null) { /* ok */ }
    E.set(rx || 0, ry || 0, rz || 0); Q.setFromEuler(E); S3.set(sx || 1, sy || 1, sz || 1);
    M4.compose(V.set(x, y, z), Q, S3); g.applyMatrix4(M4);
    g.deleteAttribute('uv'); colorize(g, hex);
    push('flat', g, x, z);
  }
  W.add = add;
  function addRaw(g, x, z, kind) { push(kind || 'flat', g, x, z); }
  function merge(list, withUV) {
    var nv = 0, ni = 0, i, g;
    for (i = 0; i < list.length; i++) { g = list[i]; nv += g.attributes.position.count; ni += g.index ? g.index.count : g.attributes.position.count; }
    var pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), uv = withUV ? new Float32Array(nv * 2) : null;
    var idx = nv > 65535 ? new Uint32Array(ni) : new Uint16Array(ni), vo = 0, io = 0;
    for (i = 0; i < list.length; i++) {
      g = list[i]; var c = g.attributes.position.count;
      pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3); col.set(g.attributes.color.array, vo * 3);
      if (uv && g.attributes.uv) uv.set(g.attributes.uv.array, vo * 2);
      if (g.index) { var a = g.index.array; for (var j = 0; j < a.length; j++) idx[io++] = a[j] + vo; }
      else for (var k = 0; k < c; k++) idx[io++] = vo + k;
      vo += c; g.dispose();
    }
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    out.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
    out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (uv) out.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
    out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
    return out;
  }
  function flush(scene) {
    Object.keys(buckets).forEach(function (k) {
      var kind = k.split(':')[0], list = buckets[k];
      var mat = kind.indexOf('bld') === 0 ? W.bldMats[+kind.slice(3)] : kind === 'sky' ? W.skyMat : kind === 'sgn' ? W.signMat : W.flatMat;
      for (var s = 0; s < list.length; s += 1500) {
        var m = new THREE.Mesh(merge(list.slice(s, s + 1500), kind !== 'flat'), mat);
        m.receiveShadow = true; m.castShadow = kind !== 'sky';
        m.matrixAutoUpdate = false; m.updateMatrix(); scene.add(m);
      }
    });
    buckets = {};
  }

  // أشكال أساسية قليلة الأضلاع
  var BOX = new THREE.BoxGeometry(1, 1, 1), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 8), CYL6 = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
  var SPH = new THREE.SphereGeometry(0.5, 7, 5), HEMI = new THREE.SphereGeometry(0.5, 10, 4, 0, Math.PI * 2, 0, Math.PI / 2);
  var CONE = new THREE.ConeGeometry(0.5, 1, 8), TOR = new THREE.TorusGeometry(0.5, 0.06, 4, 6, Math.PI / 2);
  var HCYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 8, 1, false, 0, Math.PI); // نص اسطوانة (تندة مدورة)
  W.G = { BOX: BOX, CYL: CYL, SPH: SPH, HEMI: HEMI, CONE: CONE };
  W.BOX = BOX; W.CYL = CYL;

  // ================= التصادم بمستطيلات مايلة =================
  var CELL = 16, grid = {};
  W.obbs = [];
  function gkey(cx, cz) { return cx + ',' + cz; }
  function addOBB(cx, cz, hw, hd, ry, tag) {
    var o = { x: cx, z: cz, hw: hw, hd: hd, c: Math.cos(ry || 0), s: Math.sin(ry || 0), tag: tag || '', r: Math.sqrt(hw * hw + hd * hd) };
    W.obbs.push(o);
    for (var gx = Math.floor((cx - o.r) / CELL); gx <= Math.floor((cx + o.r) / CELL); gx++)
      for (var gz = Math.floor((cz - o.r) / CELL); gz <= Math.floor((cz + o.r) / CELL); gz++)
        (grid[gkey(gx, gz)] = grid[gkey(gx, gz)] || []).push(o);
    return o;
  }
  W.addOBB = addOBB;
  W.circles = [];
  W.collide = function (x, z, r) {
    var hit = false, a = grid[gkey(Math.floor(x / CELL), Math.floor(z / CELL))], seen = null;
    for (var ox = -1; ox <= 1; ox++) for (var oz = -1; oz <= 1; oz++) {
      a = grid[gkey(Math.floor(x / CELL) + ox, Math.floor(z / CELL) + oz)]; if (!a) continue;
      for (var i = 0; i < a.length; i++) {
        var o = a[i]; if (seen && seen.indexOf(o) >= 0) continue; (seen = seen || []).push(o);
        var dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz > (o.r + r) * (o.r + r)) continue;
        var lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
        var nx = G.clamp(lx, -o.hw, o.hw), nz = G.clamp(lz, -o.hd, o.hd), ex = lx - nx, ez = lz - nz, d2 = ex * ex + ez * ez;
        if (d2 >= r * r) continue;
        hit = true;
        if (d2 > 1e-6) { var d = Math.sqrt(d2); lx = nx + ex / d * r; lz = nz + ez / d * r; }
        else { var pxx = o.hw - Math.abs(lx), pzz = o.hd - Math.abs(lz); if (pxx < pzz) lx = (lx < 0 ? -1 : 1) * (o.hw + r); else lz = (lz < 0 ? -1 : 1) * (o.hd + r); }
        x = o.x + lx * o.c + lz * o.s; z = o.z - lx * o.s + lz * o.c;
      }
    }
    for (var j = 0; j < W.circles.length; j++) {
      var c = W.circles[j], cx = x - c.x, cz = z - c.z; if (Math.abs(cx) > c.r + r || Math.abs(cz) > c.r + r) continue;
      var dd = Math.sqrt(cx * cx + cz * cz), R = c.r + r;
      if (dd < R && dd > 0.0001) { hit = true; x = c.x + cx / dd * R; z = c.z + cz / dd * R; }
    }
    if (Math.abs(x) < 260) { if (x < -LIM) { x = -LIM; hit = true; } if (x > LIM) { x = LIM; hit = true; } if (z < -LIM) { z = -LIM; hit = true; } if (z > LIM) { z = LIM; hit = true; } }
    return { x: x, z: z, hit: hit };
  };
  // ارتفاع الأرض (الجزيرة اللي في نص الميدان بس)
  W.groundAt = function (x, z) {
    if (x > 12 || x < -12 || z > 12 || z < -12) return 0;
    var d = Math.sqrt(x * x + z * z); if (d >= 10.0) return 0; if (d <= 9.0) return 0.42;
    return 0.42 * (10.0 - d);
  };
  W.inside = function (x, z, pad) {
    var a = grid[gkey(Math.floor(x / CELL), Math.floor(z / CELL))]; if (!a) return false; pad = pad || 0;
    for (var i = 0; i < a.length; i++) {
      var o = a[i], dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c;
      if (Math.abs(lx) < o.hw + pad && Math.abs(lz) < o.hd + pad && o.tag !== 'prop') return true;
    }
    return false;
  };

  // ================= شبكة الشوارع =================
  // كل طريق: نقط بيتعمل منها منحنى، وعرض. الأطراف اللي بتتلاقى بتبقى تقاطعات.
  var RD = [
    // الطريق الرئيسي شرق-غرب (شارع نجيّة)
    { n: 'w1', w: 12, p: [[-200, 0], [-140, 3], [-100, 4]] }, { n: 'w2', w: 12, p: [[-100, 4], [-75, 5], [-50, 0]] },
    { n: 'w3', w: 12, p: [[-50, 0], [-25, -1], [0, 0]] }, { n: 'e1', w: 12, p: [[0, 0], [25, -3], [50, -5]] },
    { n: 'e2', w: 12, p: [[50, -5], [75, -8], [95, -6]] }, { n: 'e3', w: 12, p: [[95, -6], [118, -4], [140, -2]] }, { n: 'e4', w: 12, p: [[140, -2], [168, -5], [200, -8]] },
    // الطريق الرئيسي شمال-جنوب
    { n: 'n1', w: 12, p: [[2, -200], [3, -140], [4, -100]] }, { n: 'n2', w: 12, p: [[4, -100], [5, -75], [0, -50]] }, { n: 'n3', w: 12, p: [[0, -50], [-1, -25], [0, 0]] },
    { n: 's1', w: 12, p: [[0, 0], [-1, 25], [-2, 50]] }, { n: 's2', w: 12, p: [[-2, 50], [-5, 75], [-4, 100]] }, { n: 's3', w: 12, p: [[-4, 100], [-2, 125], [0, 150]] }, { n: 's4', w: 12, p: [[0, 150], [1, 172], [2, 200]] },
    // ناحية العصافرة
    { n: 'a1', w: 10, p: [[95, -6], [112, -28], [128, -60], [135, -95]] }, { n: 'a2', w: 10, p: [[135, -95], [165, -100], [200, -105]] },
    { n: 'a3', w: 10, p: [[135, -95], [132, -125], [130, -150]] }, { n: 'a4', w: 10, p: [[130, -150], [129, -175], [128, -200]] },
    { n: 'a5', w: 8, p: [[4, -100], [45, -112], [90, -102], [135, -95]] },
    // شوارع جانبية
    { n: 'k1', w: 8, p: [[-100, 4], [-102, -25], [-104, -50]] }, { n: 'k2', w: 8, p: [[-104, -50], [-103, -75], [-100, -100]] },
    { n: 'k3', w: 8, p: [[-100, -100], [-50, -105], [4, -100]] },
    { n: 'k4', w: 8, p: [[-100, 4], [-98, 25], [-96, 50]] }, { n: 'k5', w: 8, p: [[-96, 50], [-98, 75], [-100, 100]] },
    { n: 'k6', w: 8, p: [[-100, 100], [-50, 108], [-4, 100]] }, { n: 'k7', w: 8, p: [[-4, 100], [50, 94], [100, 100]] },
    { n: 'k8', w: 8, p: [[100, 100], [105, 75], [104, 50]] }, { n: 'k9', w: 8, p: [[104, 50], [100, 20], [95, -6]] },
    // حارات ضيقة ومتلوية
    { n: 'h1', w: 5, p: [[-50, 0], [-47, -15], [-56, -30], [-52, -45]] }, { n: 'h2', w: 5, p: [[-52, -45], [-35, -51], [-18, -45], [0, -50]] },
    { n: 'h3', w: 5, p: [[-52, -45], [-61, -60], [-58, -76]] }, { n: 'h4', w: 5, p: [[-52, -45], [-76, -49], [-104, -50]] },
    { n: 'h5', w: 5, p: [[50, -5], [47, -25], [56, -42], [50, -60]] }, { n: 'h6', w: 5, p: [[50, -60], [30, -63], [14, -55], [0, -50]] },
    { n: 'h7', w: 5, p: [[50, -60], [70, -70], [80, -86]] },
    { n: 'h8', w: 5, p: [[-2, 50], [-20, 47], [-35, 56], [-50, 50]] }, { n: 'h9', w: 5, p: [[-50, 50], [-44, 30], [-53, 15], [-50, 0]] },
    { n: 'h10', w: 5, p: [[-50, 50], [-70, 53], [-96, 50]] }, { n: 'h11', w: 5, p: [[-50, 50], [-56, 70], [-47, 86]] },
    { n: 'h12', w: 5, p: [[-2, 50], [25, 56], [50, 45]] }, { n: 'h13', w: 5, p: [[50, 45], [76, 53], [104, 50]] },
    { n: 'h14', w: 5, p: [[50, -5], [44, 15], [56, 30], [50, 45]] }, { n: 'h15', w: 5, p: [[50, 45], [44, 68], [56, 86]] },
    { n: 'h16', w: 5, p: [[135, -95], [154, -70], [165, -40]] }, { n: 'h17', w: 5, p: [[165, -40], [150, -20], [140, -2]] },
    { n: 'h18', w: 5, p: [[135, -95], [112, -118], [100, -145]] },
    { n: 'h19', w: 5, p: [[-100, 100], [-80, 130], [-58, 141], [-30, 136], [0, 150]] },
    { n: 'h20', w: 5, p: [[0, 150], [30, 145], [62, 156], [84, 146]] },
    { n: 'h21', w: 5, p: [[100, 100], [125, 112], [150, 100], [165, 70], [160, 35]] },
    // ميدان فيكتوريا (حتة العصابات) وميدان الساعة (حتة الأغنيا)
    { n: 'v1', w: 8, p: [[-100, -100], [-118, -110], [-132, -118]] },
    { n: 'c1', w: 8, p: [[-100, 100], [-117, 110], [-131, 118]] }
  ];
  W.roads = []; W.nodes = {}; W.roadByName = {};
  function nkey(p) { return Math.round(p[0]) + ',' + Math.round(p[1]); }
  function buildRoads() {
    RD.forEach(function (r, ri) {
      var pts = r.p.map(function (p) { return new THREE.Vector3(p[0], 0, p[1]); });
      var curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal');
      var len = curve.getLength(), n = Math.max(2, Math.ceil(len / 2.5));
      var sp = curve.getSpacedPoints(n), smp = [], acc = 0;
      for (var i = 0; i < sp.length; i++) {
        var a = sp[Math.max(0, i - 1)], b = sp[Math.min(sp.length - 1, i + 1)], tx = b.x - a.x, tz = b.z - a.z, tl = Math.sqrt(tx * tx + tz * tz) || 1;
        if (i) acc += sp[i].distanceTo(sp[i - 1]);
        smp.push({ x: sp[i].x, z: sp[i].z, tx: tx / tl, tz: tz / tl, s: acc });
      }
      var road = { id: ri, name: r.n, w: r.w, smp: smp, len: acc, a: nkey(r.p[0]), b: nkey(r.p[r.p.length - 1]), type: r.w >= 10 ? 'main' : r.w >= 8 ? 'street' : 'alley' };
      W.roads.push(road); W.roadByName[r.n] = road;
      [road.a, road.b].forEach(function (k, end) {
        var p = end ? r.p[r.p.length - 1] : r.p[0];
        var nd = W.nodes[k] = W.nodes[k] || { k: k, x: p[0], z: p[1], links: [] };
        nd.links.push({ road: road, fromStart: end === 0 });
      });
    });
    // شبكة للبحث السريع عن أقرب شارع
    W.roads.forEach(function (r) {
      for (var i = 0; i < r.smp.length - 1; i++) {
        var a = r.smp[i], b = r.smp[i + 1], cx = Math.floor((a.x + b.x) / 2 / 20), cz = Math.floor((a.z + b.z) / 2 / 20);
        for (var ox = -1; ox <= 1; ox++) for (var oz = -1; oz <= 1; oz++) { var k = (cx + ox) + ',' + (cz + oz); (rgrid[k] = rgrid[k] || []).push({ r: r, i: i }); }
      }
    });
  }
  var rgrid = {};
  // أقرب نقطة على أي شارع
  W.roadAt = function (x, z) {
    var a = rgrid[Math.floor(x / 20) + ',' + Math.floor(z / 20)], best = { d: 1e9, r: null, i: 0, t: 0 };
    if (!a) return best;
    for (var j = 0; j < a.length; j++) {
      var s = a[j], A = s.r.smp[s.i], B = s.r.smp[s.i + 1], bx = B.x - A.x, bz = B.z - A.z, l2 = bx * bx + bz * bz || 1;
      var t = G.clamp(((x - A.x) * bx + (z - A.z) * bz) / l2, 0, 1), px = A.x + bx * t, pz = A.z + bz * t, dx = x - px, dz = z - pz, d = Math.sqrt(dx * dx + dz * dz) - s.r.w / 2;
      if (d < best.d) best = { d: d, r: s.r, i: s.i, t: t, x: px, z: pz };
    }
    return best;
  };
  W.isRoad = function (x, z) { return W.roadAt(x, z).d < 0; };
  // مكان على شارع: نسبة من طوله وجنب معين
  W.onRoad = function (name, f, side, off) {
    var r = W.roadByName[name], target = r.len * f, i = 0;
    while (i < r.smp.length - 1 && r.smp[i + 1].s < target) i++;
    var p = r.smp[i], nx = p.tz, nz = -p.tx; // عمودي على الشارع
    var d = r.w / 2 + (off || 0);
    return { x: p.x + nx * side * d, z: p.z + nz * side * d, nx: nx * side, nz: nz * side, ry: Math.atan2(-nx * side, -nz * side), tx: p.tx, tz: p.tz, road: r };
  };

  function ribbon(r, width, y, hex, kind) {
    var n = r.smp.length, pos = new Float32Array(n * 6), nor = new Float32Array(n * 6), idx = [];
    for (var i = 0; i < n; i++) {
      var p = r.smp[i], nx = p.tz, nz = -p.tx;
      pos.set([p.x + nx * width / 2, y, p.z + nz * width / 2, p.x - nx * width / 2, y, p.z - nz * width / 2], i * 6);
      nor.set([0, 1, 0, 0, 1, 0], i * 6);
      if (i < n - 1) { var a = i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setIndex(idx);
    colorize(g, hex);
    // نقسم الشريط الطويل على المربعات حسب نصه
    var mid = r.smp[Math.floor(n / 2)]; addRaw(g, mid.x, mid.z, kind);
  }
  function drawRoads() {
    W.roads.forEach(function (r) {
      if (r.type === 'alley') { ribbon(r, r.w, 0.04, '#8a7c66'); return; }
      ribbon(r, r.w + 4, 0.05, '#a49b8b');           // رصيف
      ribbon(r, r.w, 0.07, r.type === 'main' ? '#46454b' : '#55545a'); // أسفلت
      if (r.type === 'main') for (var i = 2; i < r.smp.length - 2; i += 3) { var p = r.smp[i]; add(BOX, '#e8e2cf', p.x, 0.08, p.z, Math.atan2(p.tx, p.tz), 0.22, 0.02, 2.4); }
    });
    // تقاطعات وميادين
    Object.keys(W.nodes).forEach(function (k) {
      var nd = W.nodes[k], wmax = 0; nd.links.forEach(function (l) { wmax = Math.max(wmax, l.road.w); });
      if (nd.links.length > 1) {
        var sw = wmax >= 8 ? wmax + 4 : wmax;
        add(CYL, wmax >= 8 ? '#a49b8b' : '#8a7c66', nd.x, 0.045, nd.z, 0, sw, 0.04, sw);
        if (wmax >= 8) add(CYL, '#4a494f', nd.x, 0.075, nd.z, 0, wmax + 0.5, 0.02, wmax + 0.5);
      }
      // نهاية الماب: حاجز أحمر وأبيض
      if (Math.abs(nd.x) >= 199 || Math.abs(nd.z) >= 199) {
        var r0 = nd.links[0].road, p = nd.links[0].fromStart ? r0.smp[3] : r0.smp[r0.smp.length - 4];
        for (var b = -2; b <= 2; b++) { var bx = p.x + p.tz * b * r0.w / 5, bz = p.z - p.tx * b * r0.w / 5; add(BOX, b % 2 ? '#c8442e' : '#f2f0ea', bx, 0.55, bz, Math.atan2(p.tx, p.tz) + Math.PI / 2, r0.w / 5, 0.9, 0.3); }
        nd.end = true;
      }
    });
  }

  // ================= المباني =================
  var WALLS = ['#b9603f', '#d8c39d', '#a8a39a', '#e1a68e', '#9cc0c9', '#c9d39b', '#cf8a54', '#e9dcc0', '#8d6e5c', '#c7b8a2', '#b48b6e'];
  // ٥ أشكال شبابيك مختلفة: قوس، مستطيل بشيش، شباكين جنب بعض، باب بلكونة، شباك صغير مربع
  W.WINSTYLES = 5;
  function winTex(lit, st) {
    var c = document.createElement('canvas'); c.width = 64; c.height = 64; var x = c.getContext('2d');
    x.fillStyle = lit ? '#000' : '#fff'; x.fillRect(0, 0, 64, 64);
    if (!lit) { x.fillStyle = 'rgba(0,0,0,.1)'; x.fillRect(0, 58, 64, 6); x.fillStyle = 'rgba(0,0,0,.05)'; x.fillRect(0, 0, 64, 3); }
    var glass = lit ? '#ffcf7a' : '#363842', frame = '#6a4c32', pane = '#7d9fb6', shut = '#3f6b4a';
    function r(c2, a, b, w, h) { x.fillStyle = c2; x.fillRect(a, b, w, h); }
    if (st === 0) { // قوس
      x.fillStyle = glass; x.beginPath(); x.moveTo(20, 48); x.lineTo(20, 24); x.arc(32, 24, 12, Math.PI, 0); x.lineTo(44, 48); x.closePath(); x.fill();
      if (!lit) { r(frame, 16, 48, 32, 4); r(pane, 23, 22, 8, 24); r(pane, 33, 22, 8, 24); }
    } else if (st === 1) { // مستطيل بشيش مفتوح
      r(glass, 22, 14, 20, 34);
      if (!lit) { r(pane, 24, 16, 7, 30); r(pane, 33, 16, 7, 30); for (var i = 0; i < 6; i++) { r(shut, 10, 14 + i * 6, 10, 4); r(shut, 44, 14 + i * 6, 10, 4); } r(frame, 18, 48, 28, 3); }
    } else if (st === 2) { // شباكين جنب بعض
      r(glass, 10, 18, 18, 26); r(glass, 36, 18, 18, 26);
      if (!lit) { r(pane, 12, 20, 14, 10); r(pane, 38, 20, 14, 10); r(frame, 8, 44, 48, 3); r('#d8d0c0', 8, 14, 48, 3); }
    } else if (st === 3) { // باب بلكونة طويل بسور
      r(glass, 20, 8, 24, 50);
      if (!lit) { r(pane, 22, 10, 9, 22); r(pane, 33, 10, 9, 22); r('#4a3a2c', 22, 34, 20, 22); for (var j = 0; j < 6; j++) r('#2b2b2b', 14 + j * 7, 42, 2, 16); r('#2b2b2b', 12, 42, 40, 2); }
    } else { // شباك صغير مربع بحديد
      r(glass, 22, 20, 20, 20);
      if (!lit) { r(pane, 24, 22, 16, 16); for (var k = 0; k < 4; k++) r('#2b2b2b', 25 + k * 5, 20, 1.5, 20); r(frame, 20, 40, 24, 3); }
    }
    var t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  // عمارة: مركزها cx,cz ودورانها ry، الوش (+z المحلي) ناحية الشارع
  // ===== يافطات محلات مصرية (كلها في صورة واحدة عشان الخفة) =====
  var SIGNS = [['بقالة الأمانة', '#1f6f3a', '#fff'], ['صيدلية الشفا', '#0f7a6a', '#fff'], ['حلاق الأسطى', '#b3261e', '#fff'], ['موبايلات النور', '#1f4fa0', '#ffd23a'],
    ['عصير قصب', '#2f8f2e', '#fff6c0'], ['مكوجي الأمل', '#6b3fa0', '#fff'], ['كشري التحرير', '#c8442e', '#ffe9a8'], ['مخبز بلدي', '#8a5a2b', '#fff'],
    ['أدوات منزلية', '#e0a020', '#2a1a10'], ['كاوتش وبنشر', '#333333', '#ffcc29'], ['جزارة الحاج', '#8b1a1a', '#fff'], ['كبدة وسجق', '#d35400', '#fff'],
    ['ستوديو الأفراح', '#c2185b', '#fff'], ['خردوات', '#5d4037', '#ffe0b2'], ['عطارة', '#2e5e4e', '#f5e6a8'], ['فول وطعمية', '#f2c12e', '#7a1f12'],
    // إعلانات (للوحات الإعلانات اللي في الشوارع)
    ['شقق للبيع بالتقسيط', '#ffffff', '#c8102e'], ['دروس خصوصية', '#1e3a8a', '#fff'], ['مكرونة الهنا', '#f59e0b', '#7a1f12'], ['شاي الوزة', '#14532d', '#fde68a'],
    ['منظفات نضيف', '#0ea5e9', '#fff'], ['دهانات الصفا', '#7c3aed', '#fff'], ['مدرسة السواقة', '#111827', '#facc15'], ['صيانة تكييفات', '#e0f2fe', '#0c4a6e']];
  function signAtlas() {
    var c = document.createElement('canvas'); c.width = 512; c.height = 128 * SIGNS.length; var x = c.getContext('2d');
    SIGNS.forEach(function (s, i) {
      var y = i * 128; x.fillStyle = s[1]; x.fillRect(0, y, 512, 128);
      x.fillStyle = 'rgba(255,255,255,.12)'; x.fillRect(0, y, 512, 22); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, y + 110, 512, 18);
      x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 8; x.strokeRect(4, y + 4, 504, 120);
      x.fillStyle = s[2]; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = '70px Lalezar, Cairo, sans-serif'; x.fillText(s[0], 256, y + 68);
    });
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t;
  }
  var PLANE = new THREE.PlaneGeometry(1, 1);
  // يافطة من الأطلس على وش (لوكال: x يمين، z لبرّه)
  function signAt(cx, cz, ry, lx, ly, lz, w, idx) {
    var g = PLANE.clone(), n = SIGNS.length, i = idx % n, uv = g.attributes.uv;
    for (var k = 0; k < uv.count; k++) uv.setXY(k, uv.getX(k), 1 - (i + 1 - uv.getY(k)) / n);
    var c = Math.cos(ry), s = Math.sin(ry), x = cx + lx * c + lz * s, z = cz - lx * s + lz * c;
    E.set(0, ry, 0); Q.setFromEuler(E); M4.compose(V.set(x, ly, z), Q, S3.set(w, w / 4, 1)); g.applyMatrix4(M4);
    colorize(g, '#ffffff'); push('sgn', g, x, z);
  }
  W.signAt = signAt;
  function building(cx, cz, ry, w, d, floors, hex, opt) {
    opt = opt || {};
    var y0 = opt.y0 || 0, h = floors * 3.1, g = new THREE.BoxGeometry(w, h, d);
    var uv = g.attributes.uv, nW = Math.max(1, Math.round(w / 3)), nD = Math.max(1, Math.round(d / 3));
    for (var f = 0; f < 6; f++) {
      var su = f < 2 ? nD : nW, sv = floors; if (f === 2 || f === 3) { su = 0.01; sv = 0.01; }
      for (var v = 0; v < 4; v++) { var i = f * 4 + v; uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv); }
    }
    E.set(0, ry, 0); Q.setFromEuler(E); M4.compose(V.set(cx, y0 + h / 2, cz), Q, S3.set(1, 1, 1)); g.applyMatrix4(M4);
    colorize(g, hex); push('bld' + (opt.style != null ? opt.style : Math.floor(Math.random() * W.WINSTYLES)), g, cx, cz);
    if (!opt.noCol) addOBB(cx, cz, w / 2, d / 2, ry, 'b');
    var c = Math.cos(ry), s = Math.sin(ry);
    function L(lx, lz) { return [cx + lx * c + lz * s, cz - lx * s + lz * c]; }
    var top = y0 + h;
    // بلكونات بسور مدور على الوش
    if (!opt.plain && floors >= 2) {
      for (var fl = 1; fl < floors; fl++) {
        if (Math.random() < 0.45) continue;
        var bx = G.rand(-w / 2 + 1.6, w / 2 - 1.6), p = L(bx, d / 2 + 0.55), by = y0 + fl * 3.1 + 0.1;
        add(BOX, '#b7ab97', p[0], by, p[1], ry, 2.6, 0.18, 1.1);
        var q = L(bx, d / 2 + 1.05); add(CYL6, '#5b4a3c', q[0], by + 0.5, q[1], ry, 2.6, 0.06, 0.06, 0, Math.PI / 2);
        add(BOX, '#6b5a4a', q[0], by + 0.25, q[1], ry, 2.5, 0.5, 0.04);
        if (Math.random() < 0.4) { var lq = L(bx, d / 2 + 0.7); add(BOX, G.pick(['#e8443a', '#3d6fb6', '#f2f0ea', '#e9c46a']), lq[0], by + 0.75, lq[1], ry, 1.6, 0.5, 0.03); }
      }
      // تكييفات كتير وتحتها خط مية
      var nac = Math.random() < 0.7 ? 1 + Math.floor(Math.random() * 3) : 0;
      for (var ai = 0; ai < nac; ai++) { var ax2 = G.rand(-w / 2 + 0.8, w / 2 - 0.8), ay = y0 + (1 + Math.floor(Math.random() * (floors - 1))) * 3.1 + 1.9, ap = L(ax2, d / 2 + 0.25); add(BOX, '#e4e4e0', ap[0], ay, ap[1], ry, 0.9, 0.55, 0.5); add(BOX, '#9a9a94', ap[0], ay - 0.29, ap[1], ry, 0.8, 0.03, 0.42); }
      // حبل غسيل بهدوم ملونة
      if (Math.random() < 0.45) {
        var gy = y0 + (1 + Math.floor(Math.random() * (floors - 1))) * 3.1 + 1.0, gx = G.rand(-w / 2 + 1.5, w / 2 - 1.5), gp = L(gx, d / 2 + 0.35);
        add(BOX, '#3a3a3a', gp[0], gy + 0.45, gp[1], ry, 2.4, 0.02, 0.02);
        for (var ci = 0; ci < 4; ci++) { var cp = L(gx - 1.0 + ci * 0.65, d / 2 + 0.36); add(BOX, G.pick(['#e8443a', '#3d6fb6', '#f2f0ea', '#e9c46a', '#2f8f5e', '#7a2d5a', '#f08a00']), cp[0], gy + 0.15, cp[1], ry, 0.42, G.rand(0.45, 0.7), 0.03); }
      }
      // خطوط بين الأدوار وقاعدة غامقة تحت
      for (var bf = 1; bf < floors; bf++) { var bp2 = L(0, d / 2 + 0.03); add(BOX, shade(hex, -0.12), bp2[0], y0 + bf * 3.1, bp2[1], ry, w + 0.02, 0.14, 0.08); }
      if (!y0) { var pb = L(0, d / 2 + 0.03); add(BOX, shade(hex, -0.28), pb[0], 0.45, pb[1], ry, w + 0.04, 0.9, 0.08); }
    }
    // آخر دور طوب أحمر لسه ماتشطبش (شكل مصري جدًا)
    var brick = !opt.plain && floors >= 2 && Math.random() < 0.32;
    if (brick) {
      var bh = 2.6, by2 = y0 + h + bh / 2;
      var bw1 = L(0, -d / 2 + 0.12); add(BOX, '#b5532f', bw1[0], by2, bw1[1], ry, w, bh, 0.24);
      var bw2 = L(-w / 2 + 0.12, 0); add(BOX, '#a84a2a', bw2[0], by2, bw2[1], ry, 0.24, bh, d);
      if (Math.random() < 0.5) { var bw3 = L(w / 4, d / 2 - 0.12); add(BOX, '#b5532f', bw3[0], by2 - 0.4, bw3[1], ry, w / 2, bh - 0.8, 0.24); }
      [[-1, -1], [1, -1], [-1, 1], [1, 1]].forEach(function (q) { var cp2 = L(q[0] * (w / 2 - 0.2), q[1] * (d / 2 - 0.2)); add(BOX, '#9e9890', cp2[0], by2 + 0.2, cp2[1], ry, 0.35, bh + 0.4, 0.35); add(CYL6, '#5a3c2c', cp2[0], y0 + h + bh + 0.8, cp2[1], 0, 0.06, 0.9, 0.06); });
    }
    // سطح: سور، حديد، خزان مدور، دش
    add(BOX, '#b6aa98', cx, top + 0.25, cz, ry, w + 0.2, 0.5, d + 0.2);
    if (!opt.plain && !brick) {
      var nreb = 2 + Math.floor(Math.random() * 4);
      for (var k = 0; k < nreb; k++) { var rp = L(G.rand(-w / 2 + .4, w / 2 - .4), G.rand(-d / 2 + .4, d / 2 - .4)); add(CYL6, '#5a3c2c', rp[0], top + 0.8, rp[1], 0, 0.08, 1.5, 0.08); }
      if (Math.random() < 0.6) { var tp = L(G.rand(-w / 2 + 1, w / 2 - 1), G.rand(-d / 2 + 1, d / 2 - 1)); add(CYL, '#202226', tp[0], top + 0.75, tp[1], 0, 1.1, 1.3, 1.1); add(HEMI, '#202226', tp[0], top + 1.4, tp[1], 0, 1.1, 0.4, 1.1); }
      var nd = Math.random() < 0.6 ? 1 + Math.floor(Math.random() * 3) : 0;
      for (var di = 0; di < nd; di++) { var dp = L(G.rand(-w / 2 + 1, w / 2 - 1), G.rand(-d / 2 + 1, d / 2 - 1)); add(CYL6, '#777', dp[0], top + 0.45, dp[1], 0, 0.06, 0.9, 0.06); add(CYL, '#e8e8e8', dp[0], top + 0.95, dp[1], ry + G.rand(-0.6, 0.6), 0.8, 0.08, 0.8, -1.1); }
      // عشة حمام أحيانًا
      if (Math.random() < 0.12) { var pp2 = L(G.rand(-w / 4, w / 4), G.rand(-d / 4, d / 4)); add(BOX, '#7a5a3a', pp2[0], top + 1.3, pp2[1], ry, 1.6, 1.6, 1.4); add(BOX, '#5a3c2c', pp2[0], top + 2.2, pp2[1], ry, 1.9, 0.12, 1.7); }
    }
    if (!opt.plain && W.roofs) W.roofs.push({ x: cx, z: cz, ry: ry, w: w, d: d, top: top + 0.5, brick: brick });
  }
  W.building = building;

  // ================= يافطات بالعربي =================
  W.textTex = function (txt, bg, fg, w, h, font) {
    var c = document.createElement('canvas'); c.width = w || 512; c.height = h || 128; var x = c.getContext('2d');
    if (bg) { x.fillStyle = bg; x.fillRect(0, 0, c.width, c.height); x.strokeStyle = 'rgba(0,0,0,.35)'; x.lineWidth = 8; x.strokeRect(4, 4, c.width - 8, c.height - 8); }
    x.fillStyle = fg || '#000'; x.direction = 'rtl'; x.textAlign = 'center'; x.textBaseline = 'middle';
    x.font = font || '72px Lalezar, Cairo, sans-serif'; x.fillText(txt, c.width / 2, c.height / 2 + 4);
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  };
  function sign(txt, x, y, z, ry, w, bg, fg) {
    var m = new THREE.Mesh(new THREE.PlaneGeometry(w, w / 4), new THREE.MeshBasicMaterial({ map: W.textTex(txt, bg, fg), fog: true }));
    m.position.set(x, y, z); m.rotation.y = ry; G.scene.add(m); return m;
  }
  W.sign = sign;

  // ================= إطار محلي للمحلات =================
  // الأصل عند نص واجهة المحل على الرصيف، +z ناحية الشارع، المحل جوه z سالب
  function Frame(fr) {
    var c = Math.cos(fr.ry), s = Math.sin(fr.ry), o = this;
    this.fr = fr;
    this.P = function (lx, lz) { return { x: fr.x + lx * c + lz * s, z: fr.z - lx * s + lz * c }; };
    this.add = function (geo, hex, lx, ly, lz, lry, sx, sy, sz, rx, rz) { var p = o.P(lx, lz); add(geo, hex, p.x, ly, p.z, fr.ry + (lry || 0), sx, sy, sz, rx, rz); };
    this.box = function (lx0, lx1, lz0, lz1, tag) { var p = o.P((lx0 + lx1) / 2, (lz0 + lz1) / 2); return addOBB(p.x, p.z, Math.abs(lx1 - lx0) / 2, Math.abs(lz1 - lz0) / 2, fr.ry, tag); };
    this.circle = function (lx, lz, r) { var p = o.P(lx, lz); W.circles.push({ x: p.x, z: p.z, r: r }); };
    this.sign = function (txt, lx, ly, lz, w, bg, fg) { var p = o.P(lx, lz); return sign(txt, p.x, ly, p.z, fr.ry, w, bg, fg); };
    this.bld = function (lx, lz, w, d, floors, hex, opt) { var p = o.P(lx, lz); building(p.x, p.z, fr.ry, w, d, floors, hex, opt); };
    this.yaw = fr.ry;
  }
  W.Frame = Frame;

  // محل بواجهة مفتوحة: W عرض، D عمق
  function shop(f, o) {
    var Wd = o.w, D = o.d, h = o.h || 3.4, t = 0.3, col = o.color;
    f.add(BOX, o.floor || '#8f7f6c', 0, 0.06, -D / 2, 0, Wd, 0.06, D);
    f.add(BOX, col, 0, h + 0.15, -D / 2, 0, Wd + 0.3, 0.3, D + 0.3);
    if (o.backDoor) {
      // حيطة ورا فيها باب مفتوح
      var bd = o.backDoor / 2, sw = Wd / 2 - bd;
      f.add(BOX, col, -Wd / 2 + sw / 2, h / 2, -D + t / 2, 0, sw, h, t); f.box(-Wd / 2, -bd, -D, -D + t, 'w');
      f.add(BOX, col, Wd / 2 - sw / 2, h / 2, -D + t / 2, 0, sw, h, t); f.box(bd, Wd / 2, -D, -D + t, 'w');
      f.add(BOX, col, 0, (h + 2.6) / 2, -D + t / 2, 0, o.backDoor, h - 2.6, t);
      f.add(BOX, '#3a2a1e', -bd - 0.05, 1.3, -D + t + 0.02, 0, 0.12, 2.6, 0.1); f.add(BOX, '#3a2a1e', bd + 0.05, 1.3, -D + t + 0.02, 0, 0.12, 2.6, 0.1);
      f.add(BOX, '#4a3b30', -bd + 0.1, 1.3, -D + t + 0.6, 1.3, 0.08, 2.5, 1.4); // ضلفة الباب مفتوحة
    } else { f.add(BOX, col, 0, h / 2, -D + t / 2, 0, Wd, h, t); f.box(-Wd / 2, Wd / 2, -D, -D + t, 'w'); }
    f.add(BOX, col, -Wd / 2 + t / 2, h / 2, -D / 2, 0, t, h, D); f.box(-Wd / 2, -Wd / 2 + t, -D, 0, 'w');
    f.add(BOX, col, Wd / 2 - t / 2, h / 2, -D / 2, 0, t, h, D); f.box(Wd / 2 - t, Wd / 2, -D, 0, 'w');
    // عتبة فوق الباب وأعمدة مدورة
    f.add(BOX, col, 0, h - 0.35, -0.15, 0, Wd, 0.7, 0.3);
    f.add(CYL, col, -Wd / 2 + 0.35, h / 2, -0.15, 0, 0.5, h, 0.5); f.add(CYL, col, Wd / 2 - 0.35, h / 2, -0.15, 0, 0.5, h, 0.5);
    // تندة مدورة
    if (o.awn) { f.add(BOX, o.awn, 0, h - 0.45, 0.8, 0, Wd - 0.2, 0.06, 1.7, 0.32); for (var st = -Wd / 2 + 0.6; st < Wd / 2 - 0.3; st += 1.2) f.add(BOX, '#f2f0ea', st, h - 0.44, 0.8, 0, 0.5, 0.065, 1.72, 0.32); }
    if (o.sign) f.sign(o.sign, 0, h + 0.95, 0.12, Math.min(Wd - 1, 9), o.signBg, o.signFg);
    if (o.floors) f.bld(0, -D / 2, Wd + 0.3, D + 0.3, o.floors, o.bcol || G.pick(WALLS), { y0: h + 0.3, noCol: true });
    var info = { front: f.P(0, 2.2), yaw: f.yaw };
    if (o.counter !== false) {
      var cz = -D + 1.9;
      f.add(BOX, '#7b4b2a', 0, 0.55, cz, 0, Math.min(4.4, Wd - 2), 1.1, 0.8); f.add(BOX, '#b98a5a', 0, 1.12, cz, 0, Math.min(4.6, Wd - 1.8), 0.06, 0.95);
      f.box(-Math.min(4.4, Wd - 2) / 2, Math.min(4.4, Wd - 2) / 2, cz - 0.4, cz + 0.4, 'c');
      info.keeper = f.P(0, -D + 0.85); info.counter = f.P(0, cz + 1.4);
    }
    return info;
  }
  W.shop = shop;

  W.places = {}; W.reserved = []; W.outSeats = []; W.houses = []; W.roofs = [];
  function reserveF(f, lx0, lx1, lz0, lz1) { var p = f.P((lx0 + lx1) / 2, (lz0 + lz1) / 2); W.reserved.push({ x: p.x, z: p.z, hw: Math.abs(lx1 - lx0) / 2 + 0.5, hd: Math.abs(lz1 - lz0) / 2 + 0.5, c: Math.cos(f.yaw), s: Math.sin(f.yaw) }); }
  function inReserved(x, z) {
    for (var i = 0; i < W.reserved.length; i++) { var o = W.reserved[i], dx = x - o.x, dz = z - o.z, lx = dx * o.c - dz * o.s, lz = dx * o.s + dz * o.c; if (Math.abs(lx) < o.hw && Math.abs(lz) < o.hd) return true; }
    return false;
  }
  function fr(name, f, side, off) { return new Frame(W.onRoad(name, f, side, off === undefined ? 2 : off)); }

  // ================= المعالم =================
  function landmarks() {
    var f, i, k, info;
    // ---- الميدان: جزيرة بنخل وعمود علم ----
    // الجزيرة واطية ولها حرف مايل: تتمشي وتتنط وتتسرب عليها
    add(new THREE.CylinderGeometry(9.0, 10.0, 0.4, 28), '#a49b8b', 0, 0.2, 0, 0, 1, 1, 1); add(new THREE.CylinderGeometry(8.5, 8.5, 0.06, 28), '#5d9a40', 0, 0.42, 0, 0, 1, 1, 1);
    add(CYL, '#f2f0ea', 0, 2.3, 0, 0, 0.9, 4.4, 0.9);
    add(CYL, '#c8442e', 0, 4.8, 0, 0, 1.4, 0.5, 1.4); add(CYL, '#f2f0ea', 0, 5.3, 0, 0, 1.4, 0.5, 1.4); add(CYL, '#222', 0, 5.8, 0, 0, 1.4, 0.5, 1.4);
    W.circles.push({ x: 0, z: 0, r: 0.6 });
    palm(5, 3); palm(-5, -3); palm(-3, 5); palm(3, -5);
    [[5, 3], [-5, -3], [-3, 5], [3, -5]].forEach(function (q) { W.circles.push({ x: q[0], z: q[1], r: 0.35 }); });

    // ---- الناصية ----
    f = new Frame({ x: 15, z: -15, ry: -Math.PI / 4 }); W.places.naseya = { x: 13, z: -13, name: 'الناصية' };
    reserveF(f, -6, 6, -9, 1);
    f.add(BOX, '#ffcc29', 0, 1.25, -4, 0, 3.2, 2.5, 3); f.box(-1.6, 1.6, -5.5, -2.5);
    f.add(BOX, '#c8442e', 0, 2.6, -3.7, 0, 3.8, 0.1, 3.8, 0.12);
    f.sign('كشك الحاج', 0, 2.05, -2.45, 2.8, '#c8442e', '#fff');
    for (i = 0; i < 6; i++) f.add(BOX, G.pick(['#e94d3b', '#3d6fb6', '#e9c46a', '#2f8f5e']), -1.2 + i * 0.48, 1.85, -2.42, 0, 0.36, 0.5, 0.05);
    f.add(BOX, '#d8d8d8', 1.1, 0.7, -2.35, 0, 0.8, 1.4, 0.2);
    f.add(BOX, '#7b4b2a', -3.5, 0.45, -1, 0, 3.6, 0.12, 0.7); f.add(CYL6, '#7b4b2a', -5, 0.22, -1, 0, 0.12, 0.45, 0.12); f.add(CYL6, '#7b4b2a', -2, 0.22, -1, 0, 0.12, 0.45, 0.12); f.box(-5.3, -1.7, -1.35, -0.65, 'prop');
    f.add(CYL, '#2f8f5e', 3.2, 0.25, -1.2, 0, 0.5, 0.5, 0.5); f.add(CYL, '#e94d3b', 4.0, 0.25, -0.6, 0, 0.5, 0.5, 0.5);
    f.bld(0, -11, 10, 8, 4, WALLS[2]);
    W.places.naseya.bench = f.P(-3.5, -1); W.places.naseya.yaw = f.yaw; W.places.naseya.f = f;

    // ---- قهوة عم سيد ----
    f = fr('w3', 0.45, -1); reserveF(f, -9, 9, -13, 1);
    info = shop(f, { w: 16, d: 12, color: '#1f8a83', awn: '#c8442e', sign: 'قهوة عم سيد', signBg: '#1f8a83', signFg: '#ffcc29', floors: 3 });
    W.places.cafe = Object.assign(info, { name: 'القهوة', x: info.counter.x, z: info.counter.z });
    f.tag = 'cafe'; cafeInside(f, 16, 12);
    // ---- فول وطعمية ----
    f = fr('w3', 0.55, 1); reserveF(f, -7, 7, -11, 1);
    info = shop(f, { w: 12, d: 10, color: '#f2e2b8', awn: '#2a7a3a', sign: 'فول وطعمية أبو علي', signBg: '#fff6e0', signFg: '#2a7a3a', floors: 2 });
    W.places.foul = Object.assign(info, { name: 'الفول', x: info.counter.x, z: info.counter.z });
    foulInside(f, 12, 10);
    // ---- سوبر ماركت ----
    f = fr('e1', 0.6, -1); reserveF(f, -8, 8, -13, 1);
    info = shop(f, { w: 14, d: 12, color: '#e9e4d8', awn: '#2f5fa7', sign: 'سوبر ماركت البركة', signBg: '#2f5fa7', signFg: '#fff', floors: 3 });
    W.places.market = Object.assign(info, { name: 'السوبر ماركت', x: info.counter.x, z: info.counter.z });
    marketInside(f, 14, 12);
    // ---- محل هدوم ----
    f = fr('e1', 0.74, 1); reserveF(f, -6, 6, -11, 1);
    info = shop(f, { w: 10, d: 10, color: '#e7b9c9', awn: '#7a2d5a', sign: 'محل هدوم الشياكة', signBg: '#7a2d5a', signFg: '#fff', floors: 3 });
    W.places.clothes = Object.assign(info, { name: 'محل الهدوم', x: info.counter.x, z: info.counter.z });
    clothesInside(f, 10, 10);
    // ---- موقف التكاتك ----
    f = fr('s1', 0.62, -1, 1); reserveF(f, -9, 9, -16, 1);
    f.add(BOX, '#a49b8b', 0, 0.05, -8, 0, 18, 0.06, 16);
    f.add(CYL6, '#3b3b40', -8, 1.7, -0.5, 0, 0.15, 3.4, 0.15); f.sign('موقف التكاتك', -8, 3.5, -0.4, 3.2, '#ffcc29', '#1b1714');
    f.add(BOX, '#7b4b2a', 6, 0.45, -14, 0, 4, 0.12, 0.7);
    W.places.tuktuk = { x: f.P(0, -6).x, z: f.P(0, -6).z, name: 'موقف التكاتك', f: f };
    // ---- الجراج ----
    f = fr('e2', 0.55, -1); reserveF(f, -10, 10, -17, 1);
    info = shop(f, { w: 18, d: 16, color: '#6d6f75', awn: '#ffcc29', sign: 'جراج الأسطى جابر', signBg: '#1b1714', signFg: '#ffcc29', floors: 1, h: 4.2 });
    W.places.garage = Object.assign(info, { name: 'الجراج', x: info.counter.x, z: info.counter.z, spawn: f.P(0, 4.5), spawnYaw: f.yaw + Math.PI / 2 });
    garageInside(f, 18, 16);
    // ---- قسم الشرطة ----
    f = fr('w2', 0.5, 1); reserveF(f, -11, 11, -15, 1);
    info = shop(f, { w: 20, d: 14, color: '#e7e7ef', awn: '#264d8c', sign: 'قسم شرطة نجيّة', signBg: '#264d8c', signFg: '#fff', floors: 2, bcol: '#e7e7ef' });
    W.places.police = Object.assign(info, { name: 'القسم', x: info.counter.x, z: info.counter.z, spawn: f.P(0, 4) });
    policeInside(f, 20, 14);
    // ---- بيت البطل ----
    f = fr('s2', 0.5, 1); reserveF(f, -7, 7, -13, 1);
    info = shop(f, { w: 12, d: 12, color: '#d6b48e', awn: '#6b4a2f', sign: 'بيت العيلة', signBg: '#6b4a2f', signFg: '#ffcc29', floors: 2, counter: false });
    W.places.home = { name: 'البيت', x: f.P(0, -3).x, z: f.P(0, -3).z, front: f.P(0, 3.5), yaw: f.yaw };
    homeInside(f, 12, 12);
    // ---- المستشفى ----
    f = fr('k4', 0.6, 1); reserveF(f, -9, 9, -13, 1);
    info = shop(f, { w: 16, d: 12, color: '#f4f4f4', awn: '#2a9d8f', sign: 'مستشفى نجيّة العام', signBg: '#fff', signFg: '#c8102e', floors: 3, bcol: '#f0eee8' });
    W.places.hospital = Object.assign(info, { name: 'المستشفى', x: info.counter.x, z: info.counter.z, spawn: f.P(0, 3) });
    hospitalInside(f, 16, 12);
    // ---- الجامع بقبة ومادنة ----
    f = fr('n3', 0.35, -1, 2); reserveF(f, -9, 9, -16, 1); mosque(f);
    // ---- قهوة العصافرة (المعلم صقر) ----
    f = fr('a2', 0.18, 1); reserveF(f, -8, 8, -11, 1);
    info = shop(f, { w: 14, d: 10, color: '#7a4b2a', awn: '#1f8a83', sign: 'قهوة العصافرة', signBg: '#7a4b2a', signFg: '#ffcc29', floors: 2 });
    W.places.saqr = Object.assign(info, { name: 'قهوة العصافرة', x: info.counter.x, z: info.counter.z });
    f.tag = 'saqr'; cafeInside(f, 14, 10);
    W.places.asafra = { x: 135, z: -95, name: 'ميدان العصافرة' };
    // ---- سوق الجمعة: فرشات ----
    for (i = 0; i < 6; i++) { var sf = fr('a3', 0.15 + i * 0.13, i % 2 ? 1 : -1, 1.5); stall(sf); }
    W.places.souq = { x: 131, z: -128, name: 'سوق الجمعة' };
    // ---- مخازن سلاح سرية في آخر الحارات ----
    W.places.secret1 = secretShop('h3', 'مخزن عم شوقي');
    W.places.secret2 = secretShop('h11', 'ورشة بلية الحداد');
    // ---- مخزن الشبح ----
    hideout(); victoria(); clockSquare(); bank();
    // ---- المحطة اللي البطل بينزل فيها ----
    f = fr('n1', 0.35, 1, 1.5); reserveF(f, -3, 3, -3, 1);
    f.add(CYL6, '#3b3b40', 2, 1.4, -1, 0, 0.12, 2.8, 0.12); f.add(BOX, '#2f5fa7', 2, 2.9, -1, 0, 1.2, 0.6, 0.08);
    f.add(BOX, '#9aa0a6', 0, 2.55, -1.2, 0, 4, 0.08, 2, 0.1); f.add(BOX, '#7b4b2a', 0, 0.45, -1.6, 0, 3, 0.1, 0.5);
    var st = W.onRoad('n1', 0.35, 1, -3);
    W.places.stop = { x: st.x, z: st.z, name: 'المحطة', yaw: Math.atan2(st.tx, st.tz) };
    // ---- أماكن الحارات (للبضاعة والجولات) ----
    W.alleySpots = ['h3', 'h7', 'h11', 'h15', 'h18', 'h19', 'h20', 'h21', 'h1', 'h9', 'h13', 'h16'].map(function (n, j) {
      var p = W.onRoad(n, j % 2 ? 0.85 : 0.6, 0, 0); return { x: p.x, z: p.z, road: n };
    });
    // عربيات باعة على الأرصفة
    W.vendors = [['e1', 0.3, 1, 'بطاطا'], ['w2', 0.75, -1, 'فاكهة'], ['s2', 0.25, -1, 'ترمس'], ['a3', 0.45, 1, 'عرقسوس'], ['k7', 0.6, -1, 'فول'], ['n2', 0.4, 1, 'فاكهة']].map(function (v) {
      var fr2 = new Frame(W.onRoad(v[0], v[1], v[2], 1.2)); cart(fr2, v[3]); var kp = fr2.P(0.9, -0.6); return { x: kp.x, z: kp.z, yaw: fr2.yaw, kind: v[3] };
    });
    W.kidSpots = [W.places.tuktuk ? W.places.tuktuk.f.P(4, -12) : { x: 0, z: 40 }, W.alleySpots[6], W.alleySpots[1]].map(function (q) { return { x: q.x, z: q.z }; });
    W.places.sona = (function () { var p = W.onRoad('h5', 0.7, 1, 0.2); return { x: p.x, z: p.z, yaw: p.ry, name: 'سونة' }; })();
  }

  // ---------- محتويات المحلات (أشكال بسيطة ملونة) ----------
  function teaGlass(f, x, y, z) { f.add(CYL6, '#b3261e', x, y + 0.05, z, 0, 0.07, 0.1, 0.07); f.add(CYL6, '#dfe9ee', x, y + 0.14, z, 0, 0.075, 0.08, 0.075); }
  W.seats = [];
  function chair(f, x, z, ry, seat) { if (seat) { var sp = f.P(x, z); W.seats.push({ x: sp.x, z: sp.z, yaw: f.yaw + ry, tag: seat }); } f.add(BOX, '#2f8f5e', x, 0.42, z, ry, 0.45, 0.06, 0.45); for (var a = 0; a < 4; a++) f.add(CYL6, '#2f8f5e', x + (a % 2 ? .18 : -.18), 0.2, z + (a < 2 ? .18 : -.18), 0, 0.04, 0.4, 0.04); f.add(BOX, '#2f8f5e', x - Math.sin(ry) * 0.22, 0.7, z - Math.cos(ry) * 0.22, ry, 0.45, 0.5, 0.05); }
  function cafeInside(f, Wd, D) {
    var cols = Math.floor((Wd - 3) / 3.2);
    for (var r = 0; r < 2; r++) for (var c = 0; c < cols; c++) {
      var x = -Wd / 2 + 2.3 + c * 3.2, z = -2.2 - r * 3.4;
      f.add(CYL, '#c9c4b8', x, 0.75, z, 0, 0.95, 0.05, 0.95); f.add(CYL6, '#777', x, 0.38, z, 0, 0.08, 0.75, 0.08);
      teaGlass(f, x + 0.15, 0.78, z + 0.1); teaGlass(f, x - 0.2, 0.78, z - 0.12);
      if ((r + c) % 2) { f.add(BOX, '#7b4b2a', x, 0.8, z, 0.3, 0.6, 0.05, 0.42); f.add(BOX, '#e9dcc0', x, 0.83, z, 0.3, 0.55, 0.01, 0.37); }
      chair(f, x - 0.85, z, Math.PI / 2, f.tag); chair(f, x + 0.85, z, -Math.PI / 2, f.tag);
      f.circle(x, z, 0.5);
    }
    // التلفزيون والكنكة والرف
    f.add(BOX, '#1b1b1b', Wd / 2 - 0.35, 2.4, -D / 2, Math.PI / 2, 1.6, 0.95, 0.1); f.add(BOX, '#2d5d8a', Wd / 2 - 0.41, 2.4, -D / 2, Math.PI / 2, 1.45, 0.8, 0.02);
    f.add(BOX, '#7b4b2a', 0, 2.1, -D + 0.45, 0, 3.6, 0.08, 0.5);
    for (var j = 0; j < 7; j++) f.add(CYL6, G.pick(['#c6a15b', '#8b5a2b', '#dcdcdc']), -1.6 + j * 0.53, 2.32, -D + 0.45, 0, 0.22, 0.36, 0.22);
    f.add(SPH, '#c0c0c0', 1.2, 1.3, -D + 1.9, 0, 0.35, 0.3, 0.35); f.add(CYL6, '#c0c0c0', 1.2, 1.18, -D + 1.9, 0, 0.3, 0.12, 0.3);
    for (var g = 0; g < 5; g++) teaGlass(f, -1.4 + g * 0.3, 1.15, -D + 1.9);
    f.add(CYL6, '#2b2b2b', 0, 3.3, -D / 2, 0, 0.03, 0.6, 0.03); f.add(SPH, '#ffe8b0', 0, 2.95, -D / 2, 0, 0.35, 0.25, 0.35);
  }
  function foulInside(f, Wd, D) {
    var cz = -D + 1.9;
    f.add(CYL, '#9a9a9a', -1.2, 1.5, cz, 0, 0.9, 0.7, 0.9); f.add(HEMI, '#b0b0b0', -1.2, 1.85, cz, 0, 0.9, 0.35, 0.9); f.add(SPH, '#333', -1.2, 2.05, cz, 0, 0.12, 0.12, 0.12);
    f.add(BOX, '#d0d0d0', 0.9, 1.18, cz, 0, 1.2, 0.06, 0.6);
    for (var i = 0; i < 12; i++) f.add(SPH, '#6e4a22', 0.5 + (i % 4) * 0.25, 1.26, cz - 0.15 + Math.floor(i / 4) * 0.15, 0, 0.14, 0.12, 0.14);
    for (var b = 0; b < 4; b++) f.add(CYL, '#d9b77e', 2.1, 1.18 + b * 0.05, cz, 0, 0.5, 0.04, 0.5);
    f.add(BOX, '#f2f0ea', -Wd / 2 + 0.6, 1, -D + 1.1, 0, 0.9, 2, 0.8); f.add(BOX, '#9cc7df', -Wd / 2 + 0.6, 1.2, -D + 1.52, 0, 0.75, 1.4, 0.02);
    f.sign('فول ٥ ج — طعمية ٥ ج', 0, 2.7, -D + 0.32, 3.2, '#2a7a3a', '#fff');
    for (var s = 0; s < 3; s++) { f.add(CYL, '#c8442e', -2 + s * 2, 0.5, -2.5, 0, 0.45, 0.05, 0.45); f.add(CYL6, '#c8442e', -2 + s * 2, 0.25, -2.5, 0, 0.08, 0.5, 0.08); }
  }
  function marketInside(f, Wd, D) {
    var PC = ['#e94d3b', '#3d6fb6', '#e9c46a', '#2f8f5e', '#f2f0ea', '#f08c2e', '#7a2d5a'];
    for (var r = 0; r < 2; r++) {
      var z = -3 - r * 3.5;
      for (var s = -1; s <= 1; s += 2) {
        var x = s * 3; f.add(BOX, '#d9d0c0', x, 1, z, 0, 3.6, 2, 0.8); f.box(x - 1.8, x + 1.8, z - 0.4, z + 0.4, 'c');
        for (var lv = 0; lv < 3; lv++) for (var k = 0; k < 9; k++) {
          var c = G.pick(PC), hh = G.rand(0.2, 0.35);
          f.add(BOX, c, x - 1.6 + k * 0.4, 0.42 + lv * 0.62 + hh / 2, z + 0.25, 0, 0.3, hh, 0.22); f.add(BOX, c, x - 1.6 + k * 0.4, 0.42 + lv * 0.62 + hh / 2, z - 0.25, 0, 0.3, hh, 0.22);
        }
      }
    }
    // تلاجة حاجة ساقعة
    f.add(BOX, '#f2f0ea', Wd / 2 - 0.8, 1.1, -D + 2.5, 0, 1, 2.2, 0.9); f.box(Wd / 2 - 1.3, Wd / 2 - 0.3, -D + 2.05, -D + 2.95);
    for (var b = 0; b < 12; b++) f.add(CYL6, G.pick(['#b3261e', '#2f8f5e', '#f08c2e', '#1d1d1d']), Wd / 2 - 1.1 + (b % 3) * 0.3, 0.45 + Math.floor(b / 3) * 0.48, -D + 2.06, 0, 0.12, 0.3, 0.12);
    // صناديق فاكهة عند الباب
    for (var cbx = 0; cbx < 3; cbx++) { var xx = -Wd / 2 + 1.2 + cbx * 1.1; f.add(BOX, '#a77a48', xx, 0.3, -0.8, 0, 0.9, 0.5, 0.7); for (var fr2 = 0; fr2 < 6; fr2++) f.add(SPH, ['#e94d3b', '#f08c2e', '#9acd32'][cbx], xx - 0.25 + (fr2 % 3) * 0.25, 0.62, -0.95 + Math.floor(fr2 / 3) * 0.3, 0, 0.24, 0.22, 0.24); }
    f.add(BOX, '#333', 1.2, 1.28, -D + 1.9, 0, 0.5, 0.3, 0.4);
  }
  function clothesInside(f, Wd, D) {
    for (var r = 0; r < 2; r++) {
      var x = -Wd / 2 + 1.3 + r * (Wd - 2.6);
      f.add(CYL6, '#9aa0a6', x, 1.8, -D / 2, 0, 0.05, 0.05, D - 3, Math.PI / 2);
      for (var k = 0; k < 8; k++) f.add(BOX, G.pick(['#c8442e', '#3d6fb6', '#1d1d1d', '#e9c46a', '#2f8f5e', '#f2f0ea']), x, 1.3, -2 - k * 0.7, 0, 0.5, 0.9, 0.08);
    }
    // مانيكان مدورة
    for (var m = -1; m <= 1; m += 2) { f.add(CYL, '#e0d6c8', m * 1.3, 1.25, -2, 0, 0.45, 0.8, 0.3); f.add(SPH, '#e0d6c8', m * 1.3, 1.85, -2, 0, 0.3, 0.34, 0.3); f.add(CYL6, '#555', m * 1.3, 0.45, -2, 0, 0.06, 0.9, 0.06); f.add(CYL, '#555', m * 1.3, 0.03, -2, 0, 0.5, 0.05, 0.5); f.circle(m * 1.3, -2, 0.35); }
    f.add(BOX, '#cfe3ef', Wd / 2 - 0.18, 1.4, -D / 2 - 1, Math.PI / 2, 1.2, 2, 0.04);
    for (var s = 0; s < 4; s++) f.add(BOX, G.pick(['#2b3f6b', '#9c8a5c', '#2b2b33']), -1.5 + s * 0.8, 1.22, -D + 1.9, 0, 0.6, 0.12, 0.45);
  }
  function garageInside(f, Wd, D) {
    for (var t = 0; t < 3; t++) for (var h = 0; h < 4; h++) { var p = f.P(Wd / 2 - 1.4, -2.5 - t * 1.5); W.add(new THREE.TorusGeometry(0.42, 0.18, 5, 8), '#1c1c1c', p.x, 0.2 + h * 0.36, p.z, 0, 1, 1, 1, Math.PI / 2); }
    f.box(Wd / 2 - 2.1, Wd / 2 - 0.6, -6.2, -1.8, 'c');
    for (var b = 0; b < 4; b++) f.add(CYL, b % 2 ? '#1f5f9e' : '#c8442e', -Wd / 2 + 1, 0.55, -2 - b * 1.1, 0, 0.75, 1.1, 0.75);
    f.box(-Wd / 2 + 0.5, -Wd / 2 + 1.5, -6.2, -1.5, 'c');
    // حيطة العدة
    f.add(BOX, '#8a6a4a', 3, 1.8, -D + 0.33, 0, 4, 1.6, 0.05);
    for (var k = 0; k < 8; k++) f.add(BOX, '#9aa0a6', 1.3 + k * 0.48, 1.8, -D + 0.38, 0, 0.08, G.rand(0.5, 1.1), 0.04);
    f.add(BOX, '#555', -3.5, 0.5, -D + 2.4, 0, 2.4, 1, 1); f.add(BOX, '#888', -3.5, 1.02, -D + 2.4, 0, 2.5, 0.06, 1.1); f.box(-4.8, -2.2, -D + 1.8, -D + 2.9, 'c');
  }
  function policeInside(f, Wd, D) {
    for (var dsk = 0; dsk < 3; dsk++) {
      var x = -6 + dsk * 6, z = -4.5;
      f.add(BOX, '#6b4a2f', x, 0.75, z, 0, 2, 0.08, 1); f.add(BOX, '#6b4a2f', x, 0.38, z, 0, 1.9, 0.72, 0.9); f.box(x - 1, x + 1, z - 0.5, z + 0.5, 'c');
      f.add(BOX, '#222', x + 0.4, 1.05, z - 0.2, 0, 0.6, 0.45, 0.05); f.add(BOX, '#f2f0ea', x - 0.5, 0.81, z, 0.2, 0.4, 0.02, 0.5);
      chair(f, x, z - 1.0, 0);
    }
    // دواليب ملفات
    for (var c = 0; c < 3; c++) f.add(BOX, '#7d8590', -Wd / 2 + 0.6, 0.8, -7 - c * 1, 0, 0.8, 1.6, 0.9);
    f.box(-Wd / 2 + 0.2, -Wd / 2 + 1, -9.5, -6.5, 'c');
    // الحجز: قضبان مدورة
    var cx0 = Wd / 2 - 4.5;
    for (var b = 0; b < 12; b++) f.add(CYL6, '#555', cx0 + b * 0.35, 1.5, -D + 4, 0, 0.06, 3, 0.06);
    f.box(cx0, Wd / 2, -D + 3.9, -D + 4.1, 'w');
    f.add(BOX, '#6b4a2f', cx0 + 2, 0.45, -D + 1, 0, 3, 0.1, 0.6);
    var fp = f.P(-Wd / 2 + 1.2, -0.6); f.add(CYL6, '#3b3b40', -Wd / 2 + 1.2, 3, -0.6, 0, 0.1, 6, 0.1);
    var fl = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.2), new THREE.MeshBasicMaterial({ map: flagTex(), side: THREE.DoubleSide }));
    fl.position.set(fp.x, 5.3, fp.z); fl.rotation.y = f.yaw + Math.PI / 2; G.scene.add(fl);
  }
  function homeInside(f, Wd, D) {
    f.add(BOX, '#7f3d5c', -3.4, 0.4, -D + 2, 0, 2.2, 0.5, 3); f.add(BOX, '#f2f0ea', -3.4, 0.72, -D + 0.9, 0, 1.8, 0.2, 0.6); f.box(-4.5, -2.3, -D + 0.5, -D + 3.5, 'c');
    W.places.home && 0;
    f.add(BOX, '#6b4a2f', 3.6, 1.1, -D + 0.6, 0, 2, 2.2, 0.8); f.box(2.6, 4.6, -D + 0.2, -D + 1, 'c');
    // كنبة مدورة وتلفزيون
    f.add(BOX, '#3b5b8a', 3.8, 0.4, -4, Math.PI / 2, 2.6, 0.5, 0.9); f.add(CYL, '#3b5b8a', 4.2, 0.75, -4, 0, 0.5, 2.6, 0.5, Math.PI / 2, 0); f.box(3.3, 4.5, -5.3, -2.7, 'c');
    f.add(BOX, '#1b1b1b', -Wd / 2 + 0.4, 1.3, -4, Math.PI / 2, 1.4, 0.85, 0.08); f.add(BOX, '#6b4a2f', -Wd / 2 + 0.6, 0.4, -4, 0, 0.6, 0.8, 1.6);
    f.add(BOX, '#a8322a', 0, 0.08, -5, 0, 4, 0.02, 3); f.add(CYL, '#7b4b2a', 0, 0.35, -5, 0, 1.2, 0.08, 1.2); f.add(CYL6, '#f2f0ea', 0, 0.42, -5, 0, 0.3, 0.04, 0.3);
    f.add(BOX, '#f2f0ea', -Wd / 2 + 0.6, 0.9, -1.2, 0, 0.8, 1.8, 0.8);
    var bed = f.P(-3.4, -D + 2); W.places.homeBed = { x: bed.x, z: bed.z };
  }
  function hospitalInside(f, Wd, D) {
    for (var b = 0; b < 3; b++) { var x = -5 + b * 5; f.add(BOX, '#e8e8e8', x, 0.5, -D + 2.6, 0, 1.2, 0.2, 2.2); f.add(BOX, '#9aa0a6', x, 0.25, -D + 2.6, 0, 1.1, 0.5, 2); f.add(BOX, '#f2f0ea', x, 0.68, -D + 1.8, 0, 0.9, 0.15, 0.5); f.add(BOX, '#7fb8c9', x + 1.2, 1.4, -D + 2.6, 0, 0.05, 2, 2.4); f.box(x - 0.6, x + 0.6, -D + 1.5, -D + 3.7, 'c'); }
    f.add(BOX, '#c8102e', 0, 2.8, -D + 0.32, 0, 0.9, 0.25, 0.05); f.add(BOX, '#c8102e', 0, 2.8, -D + 0.32, 0, 0.25, 0.9, 0.05);
  }
  function mosque(f) {
    f.add(BOX, '#efe6d2', 0, 3, -8, 0, 14, 6, 12); f.box(-7, 7, -14, -2, 'b');
    f.add(CYL, '#efe6d2', 0, 6.4, -8, 0, 7, 0.8, 7); f.add(HEMI, '#2f8f5e', 0, 6.8, -8, 0, 7, 4.8, 7); f.add(CYL6, '#ffcc29', 0, 9.4, -8, 0, 0.08, 1.2, 0.08); f.add(SPH, '#ffcc29', 0, 10.1, -8, 0, 0.35, 0.35, 0.35);
    // المادنة
    f.add(CYL, '#efe6d2', 6, 7, -2.5, 0, 1.6, 14, 1.6); f.add(CYL, '#d9ccb0', 6, 11, -2.5, 0, 2.2, 0.35, 2.2); f.add(CYL, '#efe6d2', 6, 15, -2.5, 0, 1.2, 2, 1.2); f.add(CONE, '#2f8f5e', 6, 17, -2.5, 0, 1.4, 2.2, 1.4); f.circle(6, -2.5, 0.9);
    // باب بقوس
    f.add(HCYL, '#7b4b2a', 0, 2.5, -1.99, 0, 2.4, 0.06, 2.4, Math.PI / 2, 0); f.add(BOX, '#7b4b2a', 0, 1.25, -1.98, 0, 2.4, 2.5, 0.06);
    for (var w = -1; w <= 1; w += 2) { f.add(HCYL, '#36404a', w * 4, 3.6, -1.99, 0, 1.2, 0.06, 1.2, Math.PI / 2, 0); f.add(BOX, '#36404a', w * 4, 2.9, -1.98, 0, 1.2, 1.4, 0.06); }
  }
  function stall(f) {
    f.add(BOX, '#8a5a33', 0, 0.45, -1.2, 0, 2.4, 0.9, 1.2); f.box(-1.2, 1.2, -1.8, -0.6, 'prop');
    for (var i = 0; i < 8; i++) f.add(SPH, G.pick(['#e94d3b', '#f08c2e', '#9acd32', '#ffd23a', '#7a2d5a']), -0.9 + (i % 4) * 0.6, 1, -1.4 + Math.floor(i / 4) * 0.4, 0, 0.32, 0.28, 0.32);
    f.add(BOX, G.pick(['#c8442e', '#2f5fa7', '#2f8f5e']), 0, 2.35, -1.2, 0, 2.9, 0.06, 1.8, 0.15);
    f.add(CYL6, '#555', -1.2, 1.15, -0.65, 0, 0.05, 2.3, 0.05); f.add(CYL6, '#555', 1.2, 1.15, -0.65, 0, 0.05, 2.3, 0.05);
  }
  function cart(f, kind) {
    f.add(BOX, '#7b4b2a', 0, 0.75, -0.6, 0, 1.8, 0.1, 0.9); f.add(BOX, '#b9603f', 0, 0.55, -0.6, 0, 1.7, 0.35, 0.85);
    [-0.7, 0.7].forEach(function (x) { f.add(CYL, '#333', x, 0.3, -0.15, 0, 0.55, 0.06, 0.55, 0, Math.PI / 2); });
    if (kind === 'بطاطا') { f.add(CYL, '#333', -0.3, 1.05, -0.6, 0, 0.6, 0.5, 0.6); f.add(CYL6, '#333', -0.3, 1.7, -0.6, 0, 0.1, 0.9, 0.1); for (var i = 0; i < 4; i++) f.add(SPH, '#7a4a28', 0.4 + (i % 2) * 0.25, 0.86, -0.7 + Math.floor(i / 2) * 0.25, 0, 0.3, 0.16, 0.16); }
    else if (kind === 'فاكهة') { for (var j = 0; j < 9; j++) f.add(SPH, G.pick(['#e94d3b', '#f08c2e', '#9acd32', '#ffd23a']), -0.6 + (j % 3) * 0.45, 0.9, -0.85 + Math.floor(j / 3) * 0.25, 0, 0.26, 0.24, 0.26); f.add(BOX, '#2f8f5e', 0, 1.9, -0.6, 0, 2, 0.05, 1.2, 0.1); f.add(CYL6, '#555', -0.9, 1.35, -0.6, 0, 0.04, 1.1, 0.04); f.add(CYL6, '#555', 0.9, 1.35, -0.6, 0, 0.04, 1.1, 0.04); }
    else if (kind === 'عرقسوس') { f.add(CYL, '#c9a06a', 0, 1.1, -0.6, 0, 0.5, 0.6, 0.5); f.add(CYL6, '#ddd', 0, 1.45, -0.6, 0, 0.1, 0.2, 0.1); }
    else { f.add(CYL, '#9a9a9a', -0.2, 1.05, -0.6, 0, 0.6, 0.5, 0.6); f.add(HEMI, '#b0b0b0', -0.2, 1.3, -0.6, 0, 0.6, 0.25, 0.6); for (var k = 0; k < 4; k++) f.add(CYL6, '#d9b77e', 0.5, 0.85 + k * 0.05, -0.6, 0, 0.35, 0.04, 0.35); }
    f.box(-0.95, 0.95, -1.1, -0.1, 'prop');
  }
  function secretShop(road, name) {
    var r = W.roadByName[road], p = W.onRoad(road, 1, 0, 0), e = r.smp[r.smp.length - 1];
    // آخر الحارة مقفول بباب حديد ومخزن صغير
    var f = new Frame({ x: e.x + e.tx * 1, z: e.z + e.tz * 1, ry: Math.atan2(-e.tx, -e.tz) });
    reserveF(f, -5, 5, -9, 1);
    var info = shop(f, { w: 8, d: 7, color: '#4f4741', counter: true, h: 3 });
    f.add(BOX, '#2d2d2d', -3, 1.5, 0.05, 0, 2, 3, 0.1);
    for (var i = 0; i < 4; i++) f.add(BOX, '#6b4a2f', -3 + i * 0.6, 0.4, -5.6, 0, 0.5, 0.8, 0.5);
    f.add(BOX, '#3a2f28', 0, 2, -6.65, 0, 4, 1.6, 0.05);
    f.add(CYL6, '#c9a06a', -1.2, 2, -6.6, 0, 0.06, 1.2, 0.06, 0, 0.5); f.add(BOX, '#e0e0e0', 0, 2, -6.6, 0, 0.05, 0.25, 0.7); f.add(BOX, '#d8d8d8', 1.1, 2, -6.6, 0, 0.06, 0.22, 0.4);
    f.add(SPH, '#ffb84a', 0, 2.7, -3.5, 0, 0.25, 0.25, 0.25);
    return Object.assign(info, { name: name, x: info.counter.x, z: info.counter.z, secret: true });
  }
  function hideout() {
    var c = W.onRoad('h20', 1, 0, 0), e = W.roadByName.h20.smp[W.roadByName.h20.smp.length - 1];
    var f = new Frame({ x: e.x + e.tx * 2, z: e.z + e.tz * 2, ry: Math.atan2(-e.tx, -e.tz) });
    reserveF(f, -14, 14, -26, 1);
    f.add(BOX, '#7a6e5e', 0, 0.05, -12, 0, 28, 0.06, 26);
    function fence(x0, x1, z0, z1) { f.add(BOX, '#8a8f94', (x0 + x1) / 2, 1.3, (z0 + z1) / 2, 0, Math.abs(x1 - x0) + 0.1, 2.6, Math.abs(z1 - z0) + 0.1); f.box(x0, x1, z0, z1, 'w'); }
    fence(-14, -3, -0.2, 0.2); fence(3, 14, -0.2, 0.2); fence(-14.2, -13.8, -25, 0); fence(13.8, 14.2, -25, 0); fence(-14, 14, -25.2, -24.8);
    var info = shop(f, { w: 16, d: 10, color: '#5b5048', sign: 'مخزن', signBg: '#333', signFg: '#ddd', counter: false, h: 4, backDoor: 3.2 });
    f.add(SPH, '#ffb84a', 0, 3.5, -9.4, 0, 0.25, 0.25, 0.25);
    // المخزن نفسه ورا الحوش
    var g = new Frame({ x: f.P(0, -14).x, z: f.P(0, -14).z, ry: f.yaw });
    shop(g, { w: 16, d: 10, color: '#5b5048', sign: 'مخزن الشبح', signBg: '#222', signFg: '#e44', counter: false, h: 4 });
    for (var i = 0; i < 7; i++) { var lx = G.rand(-11, 11), lz = G.rand(-12, -3); if (Math.abs(lx) < 3) continue; f.add(BOX, '#8a5a33', lx, 0.6, lz, Math.random(), 1.2, 1.2, 1.2); f.box(lx - 0.7, lx + 0.7, lz - 0.7, lz + 0.7, 'prop'); }
    for (var b = 0; b < 4; b++) { g.add(CYL, '#3a5f3a', -6 + b * 1.1, 0.55, -8.5, 0, 0.75, 1.1, 0.75); }
    g.add(BOX, '#6b4a2f', 3, 0.75, -5, 0, 2, 0.08, 1.2);
    W.places.hideout = { x: f.P(0, 1.5).x, z: f.P(0, 1.5).z, name: 'مخزن الشبح', inside: g.P(0, -5), bag: g.P(4, -8), yard: f.P(0, -10), f: f, g: g };
    W.places.hideout.spots = [f.P(-6, -6), f.P(6, -8), f.P(-8, -11), f.P(8, -4), g.P(-4, -4)];
  }
  // ================= ميدان فيكتوريا: حتة العصابات وقفص الجولات =================
  function victoria() {
    var C = { x: -160, z: -140 }, f = new Frame({ x: C.x, z: C.z, ry: 0 }), i;
    reserveF(f, -32, 32, -32, 32);
    f.add(BOX, '#3a3634', 0, 0.03, 0, 0, 62, 0.04, 62);
    for (i = 0; i < 14; i++) f.add(BOX, '#2c2927', G.rand(-28, 28), 0.055, G.rand(-28, 28), Math.random() * 3, G.rand(2, 6), 0.02, G.rand(0.2, 0.5));
    var GR = ['#e8443a', '#3d9be9', '#f0c419', '#9b59b6', '#2ecc71', '#ff7f50', '#ffffff'];
    function wall(x0, x1, z0, z1) {
      var cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, lw = Math.abs(x1 - x0), ld = Math.abs(z1 - z0);
      f.add(BOX, '#5d5550', cx, 1.6, cz, 0, lw + 0.1, 3.2, ld + 0.1); f.box(x0, x1, z0, z1, 'w');
      var horiz = lw > ld, L = horiz ? lw : ld;
      for (var g = 0; g < L / 2.2; g++) { // جرافيتي
        if (Math.random() < 0.35) continue;
        var t = -L / 2 + 1 + g * 2.2, gw = G.rand(0.8, 1.9), gh = G.rand(0.5, 1.6), gy = G.rand(0.8, 2.3), col = G.pick(GR);
        [-1, 1].forEach(function (sd) { if (horiz) f.add(BOX, col, cx + t, gy, cz + sd * (ld / 2 + 0.07), 0, gw, gh, 0.03); else f.add(BOX, col, cx + sd * (lw / 2 + 0.07), gy, cz + t, 0, 0.03, gh, gw); });
      }
    }
    wall(-31, 31, -31.3, -30.7); wall(-31.3, -30.7, -31, 31); wall(-31, 31, 30.7, 31.3);
    wall(30.7, 31.3, -31, 4); wall(30.7, 31.3, 26, 31); // مدخل من ناحية الشارع
    // قفص الجولات
    var A = { x: 0, z: -8 }, H = 11;
    f.add(BOX, '#b89a6a', A.x, 0.06, A.z, 0, H * 2, 0.04, H * 2);
    function fence(x0, x1, z0, z1) {
      var horiz = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = horiz ? Math.abs(x1 - x0) : Math.abs(z1 - z0), n = Math.round(L / 0.55);
      for (var k = 0; k <= n; k++) { var t = k / n; f.add(BOX, k % 5 ? '#8f969c' : '#55595d', x0 + (x1 - x0) * t, 1.7, z0 + (z1 - z0) * t, 0, k % 5 ? 0.05 : 0.14, 3.4, k % 5 ? 0.05 : 0.14); }
      f.add(BOX, '#55595d', (x0 + x1) / 2, 3.4, (z0 + z1) / 2, 0, horiz ? L : 0.1, 0.1, horiz ? 0.1 : L); f.add(BOX, '#55595d', (x0 + x1) / 2, 0.3, (z0 + z1) / 2, 0, horiz ? L : 0.1, 0.08, horiz ? 0.08 : L);
      f.box(Math.min(x0, x1) - 0.1, Math.max(x0, x1) + 0.1, Math.min(z0, z1) - 0.1, Math.max(z0, z1) + 0.1, 'w');
    }
    fence(-H, H, A.z - H, A.z - H); fence(-H, -H, A.z - H, A.z + H); fence(H, H, A.z - H, A.z + H);
    fence(-H, -2.2, A.z + H, A.z + H); fence(2.2, H, A.z + H, A.z + H);
    [[-H, A.z - H], [H, A.z - H], [-H, A.z + H], [H, A.z + H]].forEach(function (q) { f.add(CYL6, '#333', q[0], 4.2, q[1], 0, 0.15, 1.6, 0.15); f.add(SPH, '#fff3c4', q[0], 5.1, q[1], 0, 0.5, 0.5, 0.5); });
    f.sign('قفص الجولات', 0, 4.4, A.z + H + 0.1, 6, '#111', '#e8443a');
    // براميل نار وكنب قديم
    [[20, -20], [-22, 18], [22, 20], [-24, -24], [8, 20]].forEach(function (q) { f.add(CYL, '#4a3a2a', q[0], 0.5, q[1], 0, 0.8, 1, 0.8); f.add(SPH, '#ff8a1e', q[0], 1.15, q[1], 0, 0.7, 0.6, 0.7); f.add(SPH, '#ffd25a', q[0], 1.3, q[1], 0, 0.35, 0.45, 0.35); f.circle(q[0], q[1], 0.5); });
    [[-24, 2], [24, -8]].forEach(function (q) { f.add(BOX, '#5a2d2d', q[0], 0.4, q[1], Math.PI / 2, 2.4, 0.5, 0.9); f.add(BOX, '#5a2d2d', q[0] + (q[0] < 0 ? -0.35 : 0.35), 0.85, q[1], Math.PI / 2, 2.4, 0.6, 0.2); f.box(q[0] - 0.5, q[0] + 0.5, q[1] - 1.2, q[1] + 1.2, 'prop'); });
    f.sign('ميدان فيكتوريا', 31.5, 4.2, 15, 7, '#1b1b1b', '#ffcc29');
    // عماير عادية حوالين الميدان زي باقي المنطقة
    function ring(side) {
      for (var t = -36; t < 36;) {
        var w = G.rand(7, 11), d = G.rand(8, 11), c = t + w / 2, off = 32 + d / 2 + 0.6, lx, lz, ry;
        if (side === 0) { lx = c; lz = -off; ry = 0; } else if (side === 1) { lx = -off; lz = c; ry = Math.PI / 2; } else if (side === 2) { lx = c; lz = off; ry = Math.PI; } else { lx = off; lz = c; ry = -Math.PI / 2; }
        var skip = side === 3 && c > -2;
        var q = f.P(lx, lz);
        if (!skip && Math.abs(q.x) < 192 && Math.abs(q.z) < 192 && !inReserved(q.x, q.z)) building(q.x, q.z, ry, w, d, 2 + Math.floor(Math.random() * 4), G.pick(WALLS));
        t += w + G.rand(0.3, 1.2);
      }
    }
    for (var sd = 0; sd < 4; sd++) ring(sd);
    var E1 = f.P(28, 15);
    W.places.victoria = { x: C.x, z: C.z, name: 'ميدان فيكتوريا', c: C, front: E1, cage: f.P(A.x, A.z), cageH: H, gate: f.P(A.x, A.z + H + 2.5),
      inside: [f.P(0, A.z + 6), f.P(0, A.z - 6)], gangSpots: [f.P(20, -2), f.P(-20, 14), f.P(-18, -24)] };
  }
  // ================= ميدان الساعة: حتة هادية وبيوت أغنيا =================
  function clockSquare() {
    var C = { x: -158, z: 142 }, f = new Frame({ x: C.x, z: C.z, ry: 0 }), i;
    reserveF(f, -32, 32, -32, 32);
    f.add(BOX, '#e7dfcf', 0, 0.03, 0, 0, 62, 0.04, 62);
    f.add(new THREE.CylinderGeometry(8.5, 8.5, 0.12, 24), '#5d9a40', 0, 0.08, 0, 0, 1, 1, 1);
    f.add(new THREE.CylinderGeometry(9.2, 9.2, 0.2, 24), '#c9bba0', 0, 0.06, 0, 0, 1, 1, 1);
    // برج الساعة
    f.add(BOX, '#cdbb98', 0, 1, 0, 0, 3.6, 2, 3.6); f.add(BOX, '#ebe0c8', 0, 8, 0, 0, 2.4, 12, 2.4); f.add(BOX, '#d9c9a8', 0, 15.5, 0, 0, 3.2, 3.2, 3.2);
    f.add(new THREE.ConeGeometry(0.5, 1, 4), '#4f8f7a', 0, 18.4, 0, Math.PI / 4, 4.4, 2.8, 4.4);
    [[0, 1.62, 0], [0, -1.62, Math.PI], [1.62, 0, Math.PI / 2], [-1.62, 0, -Math.PI / 2]].forEach(function (q) {
      f.add(CYL, '#fbfaf5', q[0], 15.5, q[1], q[2], 2.2, 0.08, 2.2, Math.PI / 2);
      var nx = Math.sin(q[2]) * 0.06, nz = Math.cos(q[2]) * 0.06;
      f.add(BOX, '#111', q[0] + nx, 15.85, q[1] + nz, q[2], 0.08, 0.75, 0.03); f.add(BOX, '#111', q[0] + nx + Math.cos(q[2]) * 0.25, 15.5, q[1] + nz - Math.sin(q[2]) * 0.25, q[2], 0.55, 0.08, 0.03);
    });
    f.circle(0, 0, 2.2);
    for (i = 0; i < 6; i++) { var a = i * Math.PI / 3; palm(C.x + Math.cos(a) * 6.5, C.z + Math.sin(a) * 6.5); W.circles.push({ x: C.x + Math.cos(a) * 6.5, z: C.z + Math.sin(a) * 6.5, r: 0.35 }); }
    for (i = 0; i < 4; i++) { var b = i * Math.PI / 2 + Math.PI / 4, bx = Math.cos(b) * 11, bz = Math.sin(b) * 11; f.add(BOX, '#6b4a2f', bx, 0.45, bz, -b, 2.2, 0.1, 0.6); f.add(BOX, '#333', bx, 0.22, bz, -b, 2, 0.44, 0.1); }
    // فيلات حوالين الميدان
    var V = [[-20, -21, 0], [0, -22, 0], [20, -21, 0], [-22, 0, Math.PI / 2], [-20, 21, Math.PI], [2, 22, Math.PI], [21, 22, Math.PI]];
    V.forEach(function (v, k) {
      var ry = Math.atan2(-v[0], -v[1]), vf = new Frame({ x: C.x + v[0], z: C.z + v[1], ry: ry }), col = G.pick(['#f4efe4', '#efe3c8', '#f2e6d8', '#e8eef0']);
      // الفيلا: لوكال +z ناحية الميدان
      var p = vf.P(0, -4);
      building(p.x, p.z, vf.yaw, 9, 7, 2, col, { plain: true, style: k % 5 });
      vf.add(new THREE.ConeGeometry(0.5, 1, 4), G.pick(['#b5452a', '#a0522d', '#8b3a2a']), 0, 6.2 + 1.2, -4, Math.PI / 4, 13.2, 2.4, 10.4);
      vf.add(BOX, '#3d7a3a', 0, 0.06, 1.2, 0, 9, 0.06, 3.4); // جنينة
      vf.add(BOX, '#d8cfbd', -4.6, 0.5, 1.2, 0, 0.25, 1, 3.6); vf.add(BOX, '#d8cfbd', 4.6, 0.5, 1.2, 0, 0.25, 1, 3.6);
      vf.add(BOX, '#d8cfbd', -3, 0.5, 2.9, 0, 3.4, 1, 0.25); vf.add(BOX, '#d8cfbd', 3, 0.5, 2.9, 0, 3.4, 1, 0.25);
      vf.box(-4.75, -4.45, -0.5, 3, 'w'); vf.box(4.45, 4.75, -0.5, 3, 'w'); vf.box(-4.7, -1.3, 2.75, 3.05, 'w'); vf.box(1.3, 4.7, 2.75, 3.05, 'w');
      vf.add(SPH, '#3f7f30', -3.2, 0.9, 1.4, 0, 1.4, 1.4, 1.4); vf.add(SPH, '#3f7f30', 3.2, 0.9, 1.4, 0, 1.2, 1.2, 1.2);
      vf.add(BOX, '#6b4a2f', 0, 1.15, -0.47, 0, 1.3, 2.3, 0.08); vf.add(BOX, '#e2b93b', 0.45, 1.15, -0.4, 0, 0.08, 0.08, 0.06);
      var dp = vf.P(0, 0.35); W.houses.push({ id: W.houses.length, x: dp.x, z: dp.z, yaw: vf.yaw, rich: true });
    });
    f.sign('ميدان الساعة', 31.5, 4.2, -14, 7, '#f4efe4', '#2b4f7a');
    W.places.clock = { x: C.x, z: C.z, name: 'ميدان الساعة', front: f.P(28, -14), peaceful: true };
  }
  // ================= البنك (جنب ميدان الساعة) =================
  // لوكال +z = واجهة البنك (ناحية الشارع اللي فوق)
  function bank() {
    var f = new Frame({ x: -70, z: 160, ry: Math.PI }), Wd = 11, D = 8, H = 5.6, t = 0.4;
    reserveF(f, -14, 14, -10, 17); reserveF(f, -3.2, 3.2, 17, 54);
    f.add(BOX, '#d9d1c0', 0, 0.03, 3.5, 0, 28, 0.06, 27);           // الساحة
    f.add(BOX, '#c9bfa9', 0, 0.035, 35, 0, 5.2, 0.05, 38);           // الممشى لحد الشارع
    // الحيطان
    function wall(x0, x1, z0, z1, col) { f.add(BOX, col || '#efe8d8', (x0 + x1) / 2, H / 2, (z0 + z1) / 2, 0, Math.abs(x1 - x0), H, Math.abs(z1 - z0)); f.box(x0, x1, z0, z1, 'w'); }
    wall(-Wd, Wd, -D - t, -D); wall(-Wd - t, -Wd, -D - t, D + t); wall(Wd, Wd + t, -D - t, D + t);
    wall(-Wd - t, -1.6, D, D + t); wall(1.6, Wd + t, D, D + t);
    f.add(BOX, '#efe8d8', 0, H - 0.7, D + t / 2, 0, 3.2, 1.4, t);    // فوق الباب
    f.add(BOX, '#e6dcc6', 0, H + 0.2, 0, 0, Wd * 2 + 1.4, 0.45, D * 2 + 1.4); // السقف
    f.add(BOX, '#cdbf9f', 0, H + 0.6, D + 0.9, 0, Wd * 2 + 2, 0.5, 1.2);
    // عواميد ودرج
    [-9, -6, -3, 3, 6, 9].forEach(function (x) { f.add(CYL6, '#f6f1e6', x, H / 2 + 0.25, D + 1.1, 0, 0.55, H - 0.5, 0.55); f.circle(x, D + 1.1, 0.35); });
    f.add(BOX, '#e2d9c6', 0, 0.12, D + 1.6, 0, Wd * 2 + 1, 0.24, 2.2); f.add(BOX, '#e2d9c6', 0, 0.06, D + 3, 0, Wd * 2 + 1, 0.12, 1.4);
    f.sign('بنك نجيّة', 0, H + 0.62, D + 1.52, 8, '#173f2a', '#f1d47a');
    // جوه: أرضية رخام، شبابيك صرف، والخزنة ورا
    f.add(BOX, '#f1ece2', 0, 0.05, 0, 0, Wd * 2, 0.04, D * 2);
    for (var gx = -9; gx <= 9; gx += 3) f.add(BOX, '#d8cfbf', gx, 0.075, 3, 0, 1.4, 0.01, 1.4);
    [[-10.6, -2.2], [2.2, 10.6]].forEach(function (q) {
      f.add(BOX, '#6b4a2f', (q[0] + q[1]) / 2, 0.55, 1, 0, q[1] - q[0], 1.1, 0.8); f.add(BOX, '#bcd7e0', (q[0] + q[1]) / 2, 1.5, 1.2, 0, q[1] - q[0], 0.8, 0.05);
      f.box(q[0], q[1], 0.6, 1.4, 'c');
    });
    for (var dk = -8; dk <= 8; dk += 4) if (dk) { f.add(BOX, '#3a3a3a', dk, 0.75, -0.3, 0, 1.4, 0.06, 0.7); }
    f.add(BOX, '#8f969c', -6.2, H / 2, -3.6, 0, 9.6, H, 0.5); f.box(-11, -1.4, -3.85, -3.35, 'w');
    f.add(BOX, '#8f969c', 6.2, H / 2, -3.6, 0, 9.6, H, 0.5); f.box(1.4, 11, -3.85, -3.35, 'w');
    f.add(BOX, '#8f969c', 0, H - 1.1, -3.6, 0, 2.8, 2.2, 0.5);
    W.bankDoorCol = f.box(-1.4, 1.4, -3.85, -3.35, 'w');
    // رفوف الخزنة
    [-6, 6].forEach(function (x) { f.add(BOX, '#555c62', x, 1.2, -7.4, 0, 6, 2.4, 0.8); f.box(x - 3, x + 3, -7.8, -7, 'c'); });
    f.add(SPH, '#fff3c4', -5, H - 0.3, 3, 0, 0.6, 0.25, 0.6); f.add(SPH, '#fff3c4', 5, H - 0.3, 3, 0, 0.6, 0.25, 0.6); f.add(SPH, '#fff3c4', 0, H - 0.3, -6, 0, 0.6, 0.25, 0.6);
    var d0 = f.P(0, -3.6), dIn = f.P(0, -2.3), v0 = f.P(0, -6.3), door = f.P(0, D + 2.2);
    W.places.bank = { name: 'البنك', x: f.P(0, 0).x, z: f.P(0, 0).z, f: f, yaw: f.yaw, vaultDoor: d0, c4Spot: dIn, vault: v0, door: door,
      guards: [f.P(-4.5, 5.5), f.P(4.5, 5.5), f.P(-7, -1.6), f.P(7, -1.6), f.P(0, 4)], tellers: [f.P(-6, -0.4), f.P(6, -0.4)],
      inBank: function (x, z) { var dx = x - f.fr.x, dz = z - f.fr.z; return Math.abs(dx) < Wd && Math.abs(dz) < D; } };
  }
  function palm(x, z) {
    add(CYL6, '#7a5a3a', x, 2.2, z, 0, 0.35, 4.4, 0.35, 0.05, 0);
    for (var i = 0; i < 6; i++) add(new THREE.ConeGeometry(0.35, 2.6, 4), '#3f7f30', x + Math.cos(i * 1.05) * 1.1, 4.1, z + Math.sin(i * 1.05) * 1.1, -i * 1.05, 1, 1, 0.4, 0, 1.25);
    W.circles.push({ x: x, z: z, r: 0.35 });
  }
  function tree(x, z) {
    add(CYL6, '#6b4a2f', x, 1.2, z, 0, 0.32, 2.4, 0.32);
    add(SPH, G.pick(['#4e8f3a', '#5d9a40', '#3f7f30']), x, 3.2, z, 0, 3.2, 2.6, 3.2); add(SPH, '#5d9a40', x + 0.6, 3.8, z - 0.4, 0, 2, 1.8, 2);
    W.circles.push({ x: x, z: z, r: 0.35 });
  }
  function flagTex() {
    var c = document.createElement('canvas'); c.width = 96; c.height = 64; var x = c.getContext('2d');
    x.fillStyle = '#ce1126'; x.fillRect(0, 0, 96, 22); x.fillStyle = '#fff'; x.fillRect(0, 21, 96, 22); x.fillStyle = '#111'; x.fillRect(0, 42, 96, 22);
    x.fillStyle = '#c09300'; x.beginPath(); x.arc(48, 32, 7, 0, 7); x.fill();
    var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }

  // ================= ملء الشوارع بالبيوت =================
  function okSpot(cx, cz, ry, w, d) {
    var c = Math.cos(ry), s = Math.sin(ry), pts = [[0, 0], [-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, d / 2], [0, -d / 2], [-w / 2, 0], [w / 2, 0]];
    for (var i = 0; i < pts.length; i++) {
      var x = cx + pts[i][0] * c + pts[i][1] * s, z = cz - pts[i][0] * s + pts[i][1] * c;
      if (Math.abs(x) > LIM - 2 || Math.abs(z) > LIM - 2) return false;
      if (W.roadAt(x, z).d < 0.25) return false;
      if (W.inside(x, z, 0.4) || inReserved(x, z)) return false;
      for (var j = 0; j < W.circles.length; j++) { var q = W.circles[j]; if (G.dist2(x, z, q.x, q.z) < q.r + 1) return false; }
    }
    return true;
  }
  function fillRoads() {
    W.roads.forEach(function (r) {
      var alley = r.type === 'alley', side;
      for (side = -1; side <= 1; side += 2) {
        for (var row = 0; row < (alley ? 1 : 2); row++) {
          var s = 6, back = 0;
          while (s < r.len - 6) {
            var w = alley ? G.rand(5, 8) : G.rand(7, 12), d = alley ? G.rand(6, 9) : G.rand(8, 12);
            var tgt = s + w / 2, i = 0; while (i < r.smp.length - 1 && r.smp[i + 1].s < tgt) i++;
            var p = r.smp[i], nx = p.tz * side, nz = -p.tx * side;
            var off = r.w / 2 + (alley ? 0.45 : 2.2) + (row ? 12.5 : 0) + d / 2;
            var cx = p.x + nx * off, cz = p.z + nz * off, ry = Math.atan2(-nx, -nz);
            if ((!row || Math.random() < 0.75) && okSpot(cx, cz, ry, w + 0.4, d)) {
              var fl = alley ? 2 + Math.floor(Math.random() * 3) : 3 + Math.floor(Math.random() * 4);
              building(cx, cz, ry, w, d, fl, G.pick(WALLS));
              // بيت ممكن يتسرق: باب أخضر
              if (!row && W.houses.length < 30 && Math.random() < 0.14) {
                var hf = new Frame({ x: cx - nx * (d / 2 + 0.02), z: cz - nz * (d / 2 + 0.02), ry: ry }), dx = G.rand(-w / 2 + 1.2, w / 2 - 1.2);
                hf.add(BOX, '#2f6b3a', dx, 1.1, 0.03, 0, 1.1, 2.2, 0.08); hf.add(BOX, '#d9b77e', dx + 0.38, 1.1, 0.09, 0, 0.08, 0.08, 0.05); hf.add(BOX, '#e9e2d0', dx, 2.35, 0.05, 0, 1.4, 0.15, 0.1);
                var hp = hf.P(dx, 1.3); W.houses.push({ id: W.houses.length, x: hp.x, z: hp.z, yaw: ry });
              }
              // دكان صغير في الدور الأرضي أحيانًا
              else if (!row && (alley ? Math.random() < 0.22 : Math.random() < 0.6)) { var sh = new Frame({ x: cx - nx * (d / 2 + 0.01), z: cz - nz * (d / 2 + 0.01), ry: ry }); dukkan(sh, Math.min(alley ? 2.6 : 3.6, w - 1)); if (!alley) W.outSeats.push({ f: sh, w: w }); }
            }
            s += w + G.rand(0.2, 1.6);
          }
        }
      }
    });
  }
  // ================= حواري جديدة في الأماكن الفاضية =================
  // حارة سد: بتطلع من شارع موجود لجوه الفاضي، وعلى جنبيها بيوت ودكاكين
  W.lanes = [];
  function emptyAt(x, z, r) { return Math.abs(x) < LIM - 4 && Math.abs(z) < LIM - 4 && !W.inside(x, z, r) && !inReserved(x, z) && W.roadAt(x, z).d > r; }
  function nearestRoad(x, z) {
    var best = { d: 1e9, r: null };
    W.roads.forEach(function (r) { for (var i = 0; i < r.smp.length; i += 2) { var p = r.smp[i], d = Math.hypot(x - p.x, z - p.z) - r.w / 2; if (d < best.d) best = { d: d, r: r, x: p.x, z: p.z }; } });
    return best;
  }
  function fillVoids() {
    var made = 0;
    for (var it = 0; it < 4000 && made < 220; it++) {
      var x = G.rand(-LIM + 8, LIM - 8), z = G.rand(-LIM + 8, LIM - 8);
      if (!emptyAt(x, z, 5)) continue;
      var rd = nearestRoad(x, z), dx, dz, sx, sz, lw = G.rand(4.2, 5.5);
      var bl = null, bld = 1e9; W.lanes.forEach(function (l) { var t = G.clamp(((x - l.ax) * l.dx + (z - l.az) * l.dz), 4, l.len - 4), px = l.ax + l.dx * t, pz = l.az + l.dz * t, d = Math.hypot(x - px, z - pz) - l.w / 2; if (d < bld) { bld = d; bl = l; } });
      if (rd.r && rd.d < 70 && rd.d <= bld + 6) { dx = x - rd.x; dz = z - rd.z; var L0 = Math.sqrt(dx * dx + dz * dz) || 1; dx /= L0; dz /= L0; sx = rd.x + dx * (rd.r.w / 2 - 0.3); sz = rd.z + dz * (rd.r.w / 2 - 0.3); }
      else {
        // متفرّعة من حارة جديدة قريبة
        var best = null, bd = 1e9; W.lanes.forEach(function (l) { var t = G.clamp(((x - l.ax) * l.dx + (z - l.az) * l.dz), 4, l.len - 4), px = l.ax + l.dx * t, pz = l.az + l.dz * t, d = Math.hypot(x - px, z - pz); if (d < bd) { bd = d; best = { x: px, z: pz, l: l }; } });
        if (!best || bd > 45) continue; dx = x - best.x; dz = z - best.z; var L1 = Math.sqrt(dx * dx + dz * dz) || 1; dx /= L1; dz /= L1; sx = best.x + dx * best.l.w / 2; sz = best.z + dz * best.l.w / 2;
      }
      // امشي لجوه لحد ما تخبط في حاجة
      var len = 0, nx = -dz, nz = dx;
      for (var s = 2; s < 95; s += 1) { var px = sx + dx * s, pz = sz + dz * s; if (!emptyAt(px, pz, 0.6) || !emptyAt(px + nx * lw / 2, pz + nz * lw / 2, 0.3) || !emptyAt(px - nx * lw / 2, pz - nz * lw / 2, 0.3)) break; len = s; }
      if (len < 16) continue;
      makeLane(sx, sz, dx, dz, len, lw); made++;
    }
    // تاني: حواري حرة في نص الأراضي الفاضية (بتتمد في الاتجاهين لحد ما تخبط)
    for (var it2 = 0; it2 < 5000 && made < 320; it2++) {
      var x2 = G.rand(-LIM + 8, LIM - 8), z2 = G.rand(-LIM + 8, LIM - 8);
      if (!emptyAt(x2, z2, 6)) continue;
      var nr = nearestRoad(x2, z2), a2 = nr.r ? Math.atan2(nr.x - x2, nr.z - z2) : Math.random() * 6.28; if (Math.random() < 0.5) a2 += Math.PI / 2;
      var ddx = Math.sin(a2), ddz = Math.cos(a2), nnx = -ddz, nnz = ddx, lw2 = G.rand(4.2, 5.5);
      function ext(sg) { var e = 0; for (var q = 1; q < 70; q++) { var px = x2 + ddx * q * sg, pz = z2 + ddz * q * sg; if (!emptyAt(px, pz, 0.6) || !emptyAt(px + nnx * lw2 / 2, pz + nnz * lw2 / 2, 0.3) || !emptyAt(px - nnx * lw2 / 2, pz - nnz * lw2 / 2, 0.3)) break; e = q; } return e; }
      var e1 = ext(1), e2 = ext(-1);
      if (e1 + e2 < 20) continue;
      makeLane(x2 - ddx * e2, z2 - ddz * e2, ddx, ddz, e1 + e2, lw2); made++;
    }
  }
  function makeLane(sx, sz, dx, dz, len, lw) {
      var nx = -dz, nz = dx;
      var ry = Math.atan2(dx, dz), cx = sx + dx * len / 2, cz = sz + dz * len / 2;
      add(BOX, '#8a7c66', cx, 0.03, cz, ry, lw, 0.04, len + 1);
      W.reserved.push({ x: cx, z: cz, c: Math.cos(ry), s: Math.sin(ry), hw: lw / 2 + 0.2, hd: len / 2 + 0.5 });
      var lane = { ax: sx, az: sz, dx: dx, dz: dz, len: len, w: lw, ry: ry }; W.lanes.push(lane);
      // بيوت ودكاكين على الجنبين
      for (var side = -1; side <= 1; side += 2) {
        var t = 1.5;
        while (t < len - 3) {
          var w = G.rand(5, 8), d = G.rand(6, 10), tt = t + w / 2, off = lw / 2 + 0.45 + d / 2;
          var bx = sx + dx * tt + nx * side * off, bz = sz + dz * tt + nz * side * off, bry = Math.atan2(-nx * side, -nz * side);
          if (okSpot(bx, bz, bry, w + 0.3, d)) {
            building(bx, bz, bry, w, d, 2 + Math.floor(Math.random() * 4), G.pick(WALLS));
            if (Math.random() < 0.3) { var sh = new Frame({ x: bx - nx * side * (d / 2 + 0.01), z: bz - nz * side * (d / 2 + 0.01), ry: bry }); dukkan(sh, Math.min(2.8, w - 1)); }
          }
          t += w + G.rand(0.2, 1.2);
        }
      }
      // لمبة وسلك فوق الحارة
      for (var q = 6; q < len - 3; q += 9) { var qx = sx + dx * q, qz = sz + dz * q; add(CYL6, '#222', qx, 4.3, qz, ry + Math.PI / 2, 0.025, lw + 1, 0.025, Math.PI / 2, 0); }
  }
  // دكان في الدور الأرضي: باب صاج نصه مفتوح، يافطة، تندة، وبضاعة برّه
  function dukkan(f, sw) {
    var kind = Math.floor(Math.random() * 16), open = Math.random() < 0.8, sh = open ? G.rand(0.5, 1.0) : 2.5;
    f.add(BOX, '#1d1a17', 0, 1.25, 0.02, 0, sw, 2.5, 0.04); // جوه الدكان غامق
    f.add(BOX, '#8d9196', 0, 2.5 - sh / 2, 0.06, 0, sw, sh, 0.06); // الباب الصاج
    for (var k = 0; k < Math.floor(sh / 0.18); k++) f.add(BOX, '#6f7378', 0, 2.5 - 0.1 - k * 0.18, 0.1, 0, sw, 0.03, 0.02);
    f.add(BOX, '#555', -sw / 2 - 0.06, 1.3, 0.08, 0, 0.12, 2.6, 0.12); f.add(BOX, '#555', sw / 2 + 0.06, 1.3, 0.08, 0, 0.12, 2.6, 0.12);
    var p = f.P(0, 0); signAt(p.x, p.z, f.yaw, 0, 3.05, 0.14, Math.min(sw + 0.6, 4.4), kind);
    f.add(BOX, G.pick(['#c8442e', '#2f5fa7', '#2f8f5e', '#ffcc29', '#e07b39']), 0, 2.7, 0.65, 0, sw + 0.3, 0.05, 1.2, 0.32);
    if (!open) return;
    f.add(SPH, '#fff2c0', 0, 2.4, 0.4, 0, 0.14, 0.14, 0.14);
    var r = Math.random();
    if (r < 0.35) { // صناديق خضار وفاكهة
      for (var i = -1; i <= 1; i += 2) { f.add(BOX, '#8a5a33', i * sw * 0.28, 0.35, 0.7, 0, 0.8, 0.5, 0.55); f.add(BOX, G.pick(['#e8762c', '#d9302a', '#6fae2f', '#f2c12e']), i * sw * 0.28, 0.65, 0.7, 0, 0.7, 0.14, 0.45); }
    } else if (r < 0.6) { // حاجات متعلقة
      for (var j = 0; j < 4; j++) f.add(BOX, G.pick(['#e8443a', '#3d6fb6', '#f2f0ea', '#e9c46a', '#2f8f5e']), -sw / 2 + 0.4 + j * (sw - 0.8) / 3, 2.05, 0.35, 0, 0.3, 0.45, 0.06);
    } else if (r < 0.8) { // تلاجة حاجة ساقعة برّه
      f.add(BOX, '#d32f2f', sw / 2 - 0.4, 0.8, 0.55, 0, 0.6, 1.6, 0.55); f.add(BOX, '#9fd3f0', sw / 2 - 0.4, 0.95, 0.83, 0, 0.45, 1.1, 0.02); f.box(sw / 2 - 0.7, sw / 2 - 0.1, 0.27, 0.83, 'prop');
    } else { // كراتين
      f.add(BOX, '#b38b5d', -sw / 2 + 0.5, 0.3, 0.6, 0.2, 0.6, 0.6, 0.6); f.add(BOX, '#a67c52', -sw / 2 + 0.5, 0.8, 0.6, -0.1, 0.5, 0.4, 0.5);
    }
  }
  function outdoorSeats() {
    W.outSeats.forEach(function (o) {
      if (Math.random() < 0.45) return;
      var x = G.rand(-o.w / 2 + 0.8, o.w / 2 - 0.8); chairW(o.f, x, 1.0, 0);
    });
  }
  function chairW(f, x, z, ry) {
    f.add(BOX, '#e9eef0', x, 0.42, z, ry, 0.42, 0.05, 0.42);
    [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]].forEach(function (q) { f.add(CYL6, '#e9eef0', x + q[0], 0.21, z + q[1], 0, 0.035, 0.42, 0.035); });
    f.add(BOX, '#e9eef0', x, 0.68, z - 0.2, ry, 0.42, 0.45, 0.04);
    var sp = f.P(x, z); W.seats.push({ x: sp.x, z: sp.z, yaw: f.yaw + ry, tag: 'out' });
  }
  function streetLife() {
    var lamps = [];
    W.roads.forEach(function (r) {
      if (r.type === 'alley') {
        // سلك نور فوق الحارة وزبالة على الجنب
        for (var j = 8; j < r.smp.length - 4; j += 9) {
          var a = r.smp[j], hw = r.w / 2 + 0.5, ang = Math.atan2(a.tx, a.tz);
          add(CYL6, '#222', a.x, 4.3, a.z, ang, 0.025, r.w + 1, 0.025, Math.PI / 2, 0); // سلك من الحيطة للحيطة
          add(CYL6, '#222', a.x, 4.15, a.z, 0, 0.02, 0.3, 0.02); lamps.push([a.x, a.z, 3.95]);
        }
        for (var zj = 4; zj < r.smp.length - 3; zj += 6) zeena(r.smp[zj], r.w + 1, 4.8);
        if (Math.random() < 0.7) { var tp = r.smp[Math.floor(r.smp.length / 2)]; add(SPH, '#4a4238', tp.x + tp.tz * (r.w / 2 - 0.4), 0.2, tp.z - tp.tx * (r.w / 2 - 0.4), 0, 1.2, 0.6, 1.2); }
        return;
      }
      if (r.type === 'street') for (var zz = 10; zz < r.smp.length - 6; zz += 16) zeena(r.smp[zz], r.w + 4.4, 5.6);
      for (var i = 6; i < r.smp.length - 4; i += 11) {
        var p = r.smp[i], side = (i / 11) % 2 ? 1 : -1, nx = p.tz * side, nz = -p.tx * side, d = r.w / 2 + 1.4;
        var x = p.x + nx * d, z = p.z + nz * d; if (W.inside(x, z)) continue;
        add(CYL6, '#3b3b40', x, 2.6, z, 0, 0.14, 5.2, 0.14);
        add(TOR, '#3b3b40', x - nx * 0.5, 5.2, z - nz * 0.5, Math.atan2(-nx, -nz) + Math.PI / 2, 1, 1, 1, 0, 0);
        lamps.push([x - nx * 1.0, z - nz * 1.0, 5.1]);
        if (Math.random() < 0.35) { var tx = p.x + nx * (d + 0.4) + p.tx * 4, tz = p.z + nz * (d + 0.4) + p.tz * 4; if (!W.inside(tx, tz, 1) && W.roadAt(tx, tz).d > 0.3) tree(tx, tz); }
      }
    });
    var bulbG = new THREE.SphereGeometry(0.25, 6, 4);
    W.lampMat = new THREE.MeshLambertMaterial({ color: 0x666666, emissive: 0xffd58a, emissiveIntensity: 0 });
    var im = new THREE.InstancedMesh(bulbG, W.lampMat, lamps.length), mm = new THREE.Matrix4();
    lamps.forEach(function (p, i) { mm.makeTranslation(p[0], p[2], p[1]); im.setMatrixAt(i, mm); });
    G.scene.add(im); W.lamps = lamps;
  }
  // زينة: حبل ملون عليه رايات صغيرة بين البيوت
  var FLAG = new THREE.ConeGeometry(0.16, 0.32, 3); FLAG.rotateX(Math.PI);
  function zeena(a, span, y) {
    var nx = a.tz, nz = -a.tx, ang = Math.atan2(a.tx, a.tz), n = Math.floor(span / 0.55), cols = ['#e8443a', '#ffcc29', '#2f8f5e', '#3d6fb6', '#f2f0ea', '#7a2d5a'];
    add(CYL6, '#333', a.x, y, a.z, ang, 0.015, span, 0.015, Math.PI / 2, 0);
    for (var i = 1; i < n; i++) { var t = -span / 2 + i * span / n, sag = Math.sin(i / n * Math.PI) * 0.35; add(FLAG, cols[i % cols.length], a.x + nx * t, y - 0.2 - sag, a.z + nz * t, ang, 1, 1, 0.25); }
  }
  // ================= حاجات كتير في الشوارع (Props) =================
  var SPHL = new THREE.SphereGeometry(0.5, 5, 3), CYL4 = new THREE.CylinderGeometry(0.5, 0.5, 1, 5);
  var PCOL = ['#c8442e', '#2f5fa7', '#2f8f5e', '#f2c12e', '#e07b39', '#7a2d5a', '#e8e8e8', '#333'];
  var PR = {
    crate: function (f, x, z) { var r = G.rand(-0.4, 0.4); f.add(BOX, G.pick(['#9a6b3e', '#8a5a33', '#a87a48']), x, 0.3, z, r, 0.62, 0.6, 0.62); f.add(BOX, '#6b4423', x, 0.3, z, r, 0.66, 0.08, 0.66); if (Math.random() < 0.4) f.add(BOX, '#a87a48', x + 0.05, 0.85, z, r + 0.3, 0.5, 0.5, 0.5); },
    plastic: function (f, x, z) { var c = G.pick(['#c8442e', '#2f5fa7', '#2f8f5e', '#f2c12e']), n = 1 + Math.floor(Math.random() * 3), r = G.rand(-0.3, 0.3); for (var i = 0; i < n; i++) { f.add(BOX, c, x, 0.17 + i * 0.32, z, r, 0.6, 0.3, 0.42); f.add(BOX, '#00000055' === c ? c : '#222', x, 0.24 + i * 0.32, z, r, 0.2, 0.06, 0.44); } },
    veg: function (f, x, z) { f.add(BOX, '#8a5a33', x, 0.25, z, 0, 0.7, 0.45, 0.5); f.add(SPHL, G.pick(['#e8762c', '#d9302a', '#6fae2f', '#f2c12e', '#7b3fa0']), x, 0.5, z, 0, 0.62, 0.22, 0.42); },
    bags: function (f, x, z) { var n = 2 + Math.floor(Math.random() * 3); for (var i = 0; i < n; i++) f.add(SPHL, G.pick(['#1b1b1b', '#262626', '#2a3a5a', '#3a3a3a']), x + G.rand(-0.45, 0.45), 0.22, z + G.rand(-0.35, 0.35), Math.random() * 3, G.rand(0.45, 0.65), G.rand(0.4, 0.55), G.rand(0.45, 0.65)); },
    jerry: function (f, x, z) { var n = 1 + Math.floor(Math.random() * 3); for (var i = 0; i < n; i++) { var c = G.pick(['#f2c12e', '#2f5fa7', '#2f8f5e', '#e8e8e8', '#c8442e']), xx = x + i * 0.34 - 0.3; f.add(BOX, c, xx, 0.24, z, 0, 0.3, 0.46, 0.2); f.add(BOX, c, xx, 0.52, z, 0, 0.1, 0.1, 0.06); } },
    barrel: function (f, x, z) { var n = 1 + Math.floor(Math.random() * 2); for (var i = 0; i < n; i++) { var xx = x + i * 0.65, c = G.pick(['#2f5fa7', '#8a3b1f', '#3a5f3a', '#555']); f.add(CYL, c, xx, 0.45, z, 0, 0.58, 0.9, 0.58); f.add(CYL4, '#222', xx, 0.9, z, 0, 0.6, 0.04, 0.6); } },
    chairs: function (f, x, z) { var c = G.pick(['#e9eef0', '#c8442e', '#2f5fa7', '#2f8f5e']); f.add(BOX, c, x, 0.7, z, 0, 0.7, 0.04, 0.7); f.add(CYL4, c, x, 0.35, z, 0, 0.08, 0.7, 0.08);
      [-0.6, 0.6].forEach(function (dx) { var r = dx < 0 ? Math.PI / 2 : -Math.PI / 2; f.add(BOX, c, x + dx, 0.42, z, 0, 0.42, 0.05, 0.42); f.add(BOX, c, x + dx + (dx < 0 ? -0.2 : 0.2), 0.68, z, 0, 0.04, 0.45, 0.42); [[-.17, -.17], [.17, -.17], [-.17, .17], [.17, .17]].forEach(function (q) { f.add(CYL4, c, x + dx + q[0], 0.21, z + q[1], 0, 0.035, 0.42, 0.035); }); }); },
    cooler: function (f, x, z) { f.add(BOX, '#f0f0f0', x, 0.5, z, 0, 0.42, 1.0, 0.4); f.add(CYL, '#6ec1f0', x, 1.2, z, 0, 0.3, 0.42, 0.3); f.add(BOX, '#333', x, 0.6, z + 0.21, 0, 0.12, 0.08, 0.04); f.box(x - 0.25, x + 0.25, z - 0.25, z + 0.25, 'prop'); },
    fridge: function (f, x, z) { var c = G.pick(['#c8102e', '#1e40af', '#0f766e']); f.add(BOX, c, x, 0.85, z, 0, 0.7, 1.7, 0.6); f.add(BOX, '#a5d8f3', x, 0.95, z + 0.31, 0, 0.55, 1.2, 0.02); f.add(BOX, '#fff', x, 1.62, z + 0.31, 0, 0.6, 0.14, 0.02); for (var i = 0; i < 3; i++) f.add(BOX, G.pick(PCOL), x, 0.55 + i * 0.35, z + 0.2, 0, 0.5, 0.12, 0.15); f.box(x - 0.36, x + 0.36, z - 0.31, z + 0.31, 'prop'); },
    display: function (f, x, z) { f.add(BOX, '#7a5a3a', x, 0.7, z, 0, 1.4, 0.06, 0.7); [[-0.6, -0.28], [0.6, -0.28], [-0.6, 0.28], [0.6, 0.28]].forEach(function (q) { f.add(BOX, '#5a3c2c', x + q[0], 0.35, z + q[1], 0, 0.05, 0.7, 0.05); }); for (var i = 0; i < 5; i++) f.add(BOX, G.pick(PCOL), x - 0.55 + i * 0.27, 0.82, z + G.rand(-0.2, 0.2), G.rand(-0.3, 0.3), 0.22, G.rand(0.1, 0.25), 0.22); f.box(x - 0.72, x + 0.72, z - 0.37, z + 0.37, 'prop'); },
    planter: function (f, x, z) { f.add(BOX, G.pick(['#9a5b3c', '#c8b89a', '#6b6b6b']), x, 0.25, z, 0, 0.55, 0.5, 0.55); f.add(SPHL, G.pick(['#4e8f3a', '#3f7f30', '#5d9a40']), x, 0.75, z, 0, 0.8, 0.75, 0.8); if (Math.random() < 0.3) f.add(SPHL, '#e8443a', x + 0.15, 1.05, z, 0, 0.15, 0.15, 0.15); },
    sapling: function (f, x, z) { f.add(CYL4, '#6b4a2f', x, 0.8, z, 0, 0.12, 1.6, 0.12); f.add(SPHL, G.pick(['#4e8f3a', '#5d9a40']), x, 1.9, z, 0, 1.3, 1.2, 1.3); f.add(BOX, '#8d8d8d', x, 0.1, z, 0, 0.8, 0.2, 0.8); },
    moto: function (f, x, z, ry) { var c = G.pick(['#c8102e', '#111', '#1e40af', '#e8e8e8', '#0f766e']); f.add(CYL4, '#151515', x, 0.3, z - 0.55, 0, 0.6, 0.1, 0.6, 0, Math.PI / 2); f.add(CYL4, '#151515', x, 0.3, z + 0.55, 0, 0.6, 0.1, 0.6, 0, Math.PI / 2);
      f.add(BOX, c, x, 0.55, z, 0, 0.22, 0.3, 0.9); f.add(BOX, '#222', x, 0.75, z - 0.15, 0, 0.24, 0.1, 0.55); f.add(BOX, '#888', x, 0.95, z + 0.45, 0, 0.6, 0.04, 0.04); f.add(BOX, c, x, 0.7, z + 0.5, 0, 0.2, 0.3, 0.12); },
    car: function (f, x, z) { var c = G.pick(['#e8e8e8', '#c8102e', '#1f2937', '#9ca3af', '#1e40af', '#f2c12e', '#14532d', '#7c2d12', '#e5d3b3']);
      f.add(BOX, c, x, 0.6, z, 0, 1.75, 0.6, 4.1); f.add(BOX, c, x, 1.12, z - 0.25, 0, 1.6, 0.5, 2.1); f.add(BOX, '#26323b', x, 1.12, z - 0.25, 0, 1.62, 0.4, 1.9);
      f.add(BOX, '#fff6c0', x - 0.6, 0.65, z + 2.06, 0, 0.3, 0.14, 0.02); f.add(BOX, '#fff6c0', x + 0.6, 0.65, z + 2.06, 0, 0.3, 0.14, 0.02); f.add(BOX, '#b91c1c', x - 0.6, 0.7, z - 2.06, 0, 0.3, 0.12, 0.02); f.add(BOX, '#b91c1c', x + 0.6, 0.7, z - 2.06, 0, 0.3, 0.12, 0.02);
      [[-0.85, 1.3], [0.85, 1.3], [-0.85, -1.3], [0.85, -1.3]].forEach(function (q) { f.add(CYL6, '#151515', x + q[0], 0.32, z + q[1], 0, 0.64, 0.26, 0.64, 0, Math.PI / 2); });
      f.box(x - 0.9, x + 0.9, z - 2.1, z + 2.1, 'prop'); },
    cart: function (f, x, z) { var c = G.pick(['#2f8f5e', '#c8442e', '#2f5fa7', '#f2c12e']); f.add(BOX, c, x, 0.85, z, 0, 1.6, 0.6, 0.9); f.add(BOX, '#e8e2cf', x, 1.2, z, 0, 1.6, 0.1, 0.9);
      f.add(CYL6, '#222', x - 0.5, 0.35, z + 0.5, 0, 0.7, 0.08, 0.7, 0, Math.PI / 2); f.add(CYL6, '#222', x - 0.5, 0.35, z - 0.5, 0, 0.7, 0.08, 0.7, 0, Math.PI / 2);
      f.add(CYL4, '#777', x + 0.3, 1.8, z, 0, 0.04, 1.2, 0.04); f.add(CONE, G.pick(['#c8442e', '#f2c12e', '#2f5fa7', '#fff']), x + 0.3, 2.55, z, 0, 2.1, 0.5, 2.1);
      for (var i = 0; i < 4; i++) f.add(SPHL, G.pick(['#e8762c', '#d9302a', '#6fae2f', '#f2c12e', '#8a5a33']), x - 0.55 + i * 0.36, 1.33, z, 0, 0.32, 0.18, 0.5);
      f.box(x - 0.85, x + 0.85, z - 0.5, z + 0.5, 'prop'); },
    tires: function (f, x, z) { var n = 2 + Math.floor(Math.random() * 4); for (var i = 0; i < n; i++) f.add(CYL6, '#1a1a1a', x + G.rand(-0.05, 0.05), 0.13 + i * 0.25, z, Math.random(), 0.75, 0.24, 0.75); if (Math.random() < 0.6) f.add(CYL6, '#222', x + 0.7, 0.38, z, 0, 0.75, 0.24, 0.75, Math.PI / 2 - 0.25, 0); },
    parts: function (f, x, z) { PR.tires(f, x, z); f.add(BOX, '#6b7280', x + 0.9, 0.12, z + 0.3, 0.4, 0.6, 0.24, 0.4); f.add(CYL6, '#4b5563', x - 0.8, 0.2, z + 0.2, 0, 0.4, 0.4, 0.4, Math.PI / 2, 0); f.add(BOX, '#991b1b', x + 0.2, 0.45, z - 0.5, 0, 0.6, 0.9, 0.4); f.add(BOX, '#57534e', x - 0.3, 0.06, z + 0.6, 0.7, 1.0, 0.06, 0.12); }
  };
  var JN = [];
  function nearJunction(x, z) { for (var i = 0; i < JN.length; i++) { var j = JN[i]; if ((j.x - x) * (j.x - x) + (j.z - z) * (j.z - z) < j.r * j.r) return true; } return false; }
  function freeSpot(x, z, pad) { return Math.abs(x) < 193 && Math.abs(z) < 193 && !W.inside(x, z, pad) && W.roadAt(x, z).d > 0.2 && !inReserved(x, z) && !nearJunction(x, z) && spaced(x, z, pad + 0.3); }
  var pgrid = {};
  function spaced(x, z, r) { var gx = Math.floor(x / 4), gz = Math.floor(z / 4); for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var a = pgrid[(gx + i) + ',' + (gz + j)]; if (a) for (var k = 0; k < a.length; k++) { var q = a[k]; if ((q[0] - x) * (q[0] - x) + (q[1] - z) * (q[1] - z) < (r + q[2]) * (r + q[2])) return false; } } return true; }
  function mark(x, z, r) { var key = Math.floor(x / 4) + ',' + Math.floor(z / 4); (pgrid[key] || (pgrid[key] = [])).push([x, z, r]); }
  function pickW(list) { var t = 0, i; for (i = 0; i < list.length; i++) t += list[i][1]; var r = Math.random() * t; for (i = 0; i < list.length; i++) { r -= list[i][1]; if (r <= 0) return list[i][0]; } return list[0][0]; }
  function place(kind, x, z, ry, rad) { var f = new Frame({ x: x, z: z, ry: ry }); PR[kind](f, 0, 0, 0); mark(x, z, rad); }
  function props() {
    // التقاطعات: متحطّش حاجة في نص الأسفلت
    Object.keys(W.nodes).forEach(function (k) { var nd = W.nodes[k], wm = 0; nd.links.forEach(function (l) { wm = Math.max(wm, l.road.w); }); JN.push({ x: nd.x, z: nd.z, r: wm * 0.75 + 3 }); });
    // سيب مكان قدام الأبواب والكراسي والبياعين
    W.houses.forEach(function (h) { mark(h.x, h.z, 2.6); });
    (W.seats || []).forEach(function (q) { mark(q.x, q.z, 0.9); });
    (W.vendors || []).forEach(function (q) { if (q.x != null) mark(q.x, q.z, 2); });
    (W.alleySpots || []).forEach(function (q) { mark(q.x, q.z, 1.5); });
    (W.kidSpots || []).forEach(function (q) { if (q.x != null) mark(q.x, q.z, 3); });
    var SIDE = [['crate', 14], ['plastic', 10], ['veg', 4], ['bags', 12], ['jerry', 6], ['barrel', 6], ['planter', 10], ['sapling', 4], ['moto', 9], ['cooler', 3], ['chairs', 4], ['tires', 2]];
    var ALLEY = [['crate', 10], ['plastic', 8], ['bags', 14], ['jerry', 8], ['barrel', 6], ['planter', 8], ['moto', 8], ['tires', 2]];
    W.roads.forEach(function (r) {
      var alley = r.type === 'alley', s, side, i, p, nx, nz, x, z, ry, off;
      function at(sv) { i = 0; while (i < r.smp.length - 1 && r.smp[i + 1].s < sv) i++; p = r.smp[i]; }
      // على الرصيف وجنب الحيطان
      for (s = 4; s < r.len - 4; s += alley ? G.rand(2.6, 5) : G.rand(2.2, 4.2)) {
        at(s); side = Math.random() < 0.5 ? -1 : 1; nx = p.tz * side; nz = -p.tx * side;
        off = alley ? r.w / 2 - 0.5 : r.w / 2 + G.rand(0.45, 1.6); x = p.x + nx * off; z = p.z + nz * off; ry = Math.atan2(-nx, -nz);
        var k = pickW(alley ? ALLEY : SIDE), rad = k === 'moto' ? 0.7 : k === 'chairs' ? 1 : 0.55;
        if (alley ? (Math.abs(x) < 193 && Math.abs(z) < 193 && !W.inside(x, z, 0.1) && !inReserved(x, z) && spaced(x, z, rad)) : freeSpot(x, z, rad)) place(k, x, z, k === 'moto' ? ry + G.rand(-0.4, 0.4) : ry, rad);
      }
      // عربيات مركونة نصها على الرصيف
      if (!alley) for (s = 14; s < r.len - 14; s += G.rand(12, 26)) {
        if (Math.random() < 0.35) continue;
        at(s); side = Math.random() < 0.5 ? -1 : 1; nx = p.tz * side; nz = -p.tx * side; off = r.w / 2 + 1.0;
        x = p.x + nx * off; z = p.z + nz * off; var ra = W.roadAt(x, z);
        if (ra.r !== r || W.inside(x, z, 1.2) || inReserved(x, z) || !spaced(x, z, 2.3) || Math.abs(x) > 190 || Math.abs(z) > 190) continue;
        var cf = new Frame({ x: x, z: z, ry: Math.atan2(p.tx, p.tz) + (Math.random() < 0.5 ? Math.PI : 0) }); PR.car(cf, 0, 0); mark(x, z, 2.3);
      }
      // أعمدة كهربا وسلك بينهم
      if (!alley) { var prev = null, ps = 20; side = Math.round(r.len) % 2 ? 1 : -1;
        for (s = 8; s < r.len - 8; s += 18) { at(s); nx = p.tz * side; nz = -p.tx * side; x = p.x + nx * (r.w / 2 + 0.3); z = p.z + nz * (r.w / 2 + 0.3);
          if (!freeSpot(x, z, 0.3)) { prev = null; continue; }
          add(CYL6, '#9a958c', x, 3.6, z, 0, 0.22, 7.2, 0.22); add(BOX, '#6b665e', x, 6.9, z, Math.atan2(p.tx, p.tz), 1.4, 0.1, 0.1); W.circles.push({ x: x, z: z, r: 0.18 }); mark(x, z, 0.4);
          if (prev) { var dx = x - prev[0], dz = z - prev[1], L = Math.sqrt(dx * dx + dz * dz); if (L < 26) [-0.55, 0.55].forEach(function (o) { var ox = p.tz * o, oz = -p.tx * o; add(CYL6, '#1a1a1a', (x + prev[0]) / 2 + ox, 6.75, (z + prev[1]) / 2 + oz, Math.atan2(dx, dz), 0.025, L, 0.025, Math.PI / 2, 0); }); }
          prev = [x, z];
        } }
    });
    // جوه الحواري الجديدة
    W.lanes.forEach(function (l) {
      var nx = -l.dz, nz = l.dx;
      for (var s = 3; s < l.len - 2; s += G.rand(2.5, 4.5)) {
        var side = Math.random() < 0.5 ? -1 : 1, x = l.ax + l.dx * s + nx * side * (l.w / 2 - 0.45), z = l.az + l.dz * s + nz * side * (l.w / 2 - 0.45), k = pickW(ALLEY);
        if (!W.inside(x, z, 0.1) && spaced(x, z, 0.55)) place(k, x, z, Math.atan2(-nx * side, -nz * side), 0.55);
      }
    });
    // قدام المحلات: بضاعة معروضة، تلاجات، كراسي وترابيزات
    W.outSeats.forEach(function (o) {
      var f = o.f, xs = [-o.w / 2 + 0.9, o.w / 2 - 0.9];
      xs.forEach(function (lx) {
        var p = f.P(lx, 1.9); if (!spaced(p.x, p.z, 0.7) || W.inside(p.x, p.z, 0.3) || W.roadAt(p.x, p.z).d < 0.2) return;
        var k = pickW([['display', 4], ['fridge', 3], ['plastic', 3], ['veg', 3], ['chairs', 3], ['cooler', 2], ['parts', 1]]);
        place(k, p.x, p.z, f.yaw, 0.8);
      });
    });
    // الأماكن الفاضية: كراكيب، عربيات بيع، لوحات إعلانات، شجر
    for (var gx = -188; gx <= 188; gx += 7) for (var gz = -188; gz <= 188; gz += 7) {
      var x = gx + G.rand(-2.5, 2.5), z = gz + G.rand(-2.5, 2.5), rd = W.roadAt(x, z);
      // بس جنب الشارع وقدام العماير، مش ورا العماير في الفاضي
      if (rd.d < 1.2 || rd.d > 9 || Math.random() < 0.35 || !freeSpot(x, z, 1.4) || !W.inside(x + (rd.x - x) * -0.6, z + (rd.z - z) * -0.6, 6)) continue;
      var face = rd.r ? Math.atan2(rd.x - x, rd.z - z) : Math.random() * 6.28, k = pickW([['junk', 6], ['cart', 2], ['bill', rd.d < 9 ? 2 : 0.3], ['sapling', 4], ['planter', 2], ['barrel', 2], ['car', rd.d < 10 ? 1.5 : 0.5], ['parts', 1.5], ['chairs', 1], ['bags', 2]]);
      if (k === 'junk') { var jf = new Frame({ x: x, z: z, ry: face }); PR.crate(jf, -0.5, 0); PR.bags(jf, 0.6, 0.3); if (Math.random() < 0.5) PR.plastic(jf, 0.1, -0.7); if (Math.random() < 0.4) PR.jerry(jf, 0.4, 0.8); mark(x, z, 1.4); }
      else if (k === 'bill') { var bf = new Frame({ x: x, z: z, ry: face }); bf.add(CYL6, '#555', -1.6, 2.4, 0, 0, 0.16, 4.8, 0.16); bf.add(CYL6, '#555', 1.6, 2.4, 0, 0, 0.16, 4.8, 0.16); bf.add(BOX, '#333', 0, 4.15, -0.04, 0, 4.4, 1.25, 0.08); signAt(x, z, face, 0, 4.15, 0.01, 4.2, 16 + Math.floor(Math.random() * 8)); bf.box(-1.7, 1.7, -0.15, 0.15, 'prop'); mark(x, z, 2.2); }
      else if (k === 'car') place('car', x, z, face + Math.PI / 2 + G.rand(-0.3, 0.3), 2.3);
      else place(k, x, z, face, 1.2);
    }
    // فوق الأسطح: كراتين وكراكيب وأصص وحبال غسيل
    W.roofs.forEach(function (o) {
      var n = Math.floor(Math.random() * 4), c = Math.cos(o.ry), sn = Math.sin(o.ry);
      for (var i = 0; i < n; i++) {
        var lx = G.rand(-o.w / 2 + 1, o.w / 2 - 1), lz = G.rand(-o.d / 2 + 1, o.d / 2 - 1), x = o.x + lx * c + lz * sn, z = o.z - lx * sn + lz * c, k = Math.random(), f = new Frame({ x: x, z: z, ry: o.ry + G.rand(-0.5, 0.5) }), y = o.top - 0.25;
        var g0 = f.add; f.add = function (geo, hex, a, b, cc, d, e, ff, gg, h, ii) { return g0.call(f, geo, hex, a, b + y, cc, d, e, ff, gg, h, ii); };
        if (k < 0.3) PR.crate(f, 0, 0); else if (k < 0.45) PR.plastic(f, 0, 0); else if (k < 0.6) PR.planter(f, 0, 0); else if (k < 0.7) PR.jerry(f, 0, 0); else if (k < 0.8) PR.bags(f, 0, 0);
        else if (k < 0.9) { f.add(BOX, G.pick(['#6b3a2a', '#3a4a6b', '#5a5a5a']), 0, 0.3, 0, 0, 1.8, 0.45, 0.8); f.add(BOX, '#5a3a2a', 0, 0.7, -0.35, 0, 1.8, 0.5, 0.15); }
        else { f.add(CYL6, '#555', -1.2, 0.8, 0, 0, 0.05, 1.6, 0.05); f.add(CYL6, '#555', 1.2, 0.8, 0, 0, 0.05, 1.6, 0.05); f.add(BOX, '#333', 0, 1.55, 0, 0, 2.4, 0.02, 0.02); for (var q = 0; q < 4; q++) f.add(BOX, G.pick(PCOL), -0.9 + q * 0.6, 1.25, 0, 0, 0.45, G.rand(0.4, 0.6), 0.03); }
      }
    });
  }
  // مباني بعيدة حوالين الماب (تشوفها ومتعرفش توصلها)
  function skyline() {
    var R0 = 204;
    for (var side = 0; side < 4; side++) for (var t = -240; t < 240; t += G.rand(9, 16)) {
      for (var row = 0; row < 3; row++) {
        var d = R0 + row * 16 + G.rand(0, 6), w = G.rand(8, 15), dd = G.rand(10, 14), h = G.rand(3, 9 + row * 3) | 0;
        var x = side < 2 ? t : (side === 2 ? d : -d), z = side < 2 ? (side === 0 ? d : -d) : t;
        var g = new THREE.BoxGeometry(side < 2 ? w : dd, h * 3.1, side < 2 ? dd : w);
        var uv = g.attributes.uv; for (var i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * 3, uv.getY(i) * h);
        g.translate(x, h * 3.1 / 2, z); colorize(g, G.pick(WALLS)); push('sky', g, x, z);
      }
    }
  }

  // ================= جوه البيت (أوضة بعيدة عن المدينة) =================
  W.IN = { x: 320, z: 0 };
  function interior() {
    var f = new Frame({ x: W.IN.x, z: W.IN.z, ry: 0 }), Wd = 12, D = 9;
    f.add(BOX, '#8a6a4a', 0, 0.02, 0, 0, Wd, 0.04, D); f.add(BOX, '#a8322a', 0, 0.05, -0.5, 0, 4, 0.02, 3);
    function wall(x0, x1, z0, z1) { f.add(BOX, '#d8c39d', (x0 + x1) / 2, 1.6, (z0 + z1) / 2, 0, Math.abs(x1 - x0), 3.2, Math.abs(z1 - z0)); f.box(x0, x1, z0, z1, 'w'); }
    wall(-Wd / 2, Wd / 2, -D / 2 - 0.2, -D / 2); wall(-Wd / 2 - 0.2, -Wd / 2, -D / 2, D / 2); wall(Wd / 2, Wd / 2 + 0.2, -D / 2, D / 2);
    wall(-Wd / 2, -0.8, D / 2, D / 2 + 0.2); wall(0.8, Wd / 2, D / 2, D / 2 + 0.2);
    f.add(BOX, '#2f6b3a', 0, 1.1, D / 2 + 0.1, 0, 1.6, 2.2, 0.06);
    f.box(-0.8, 0.8, D / 2, D / 2 + 0.2, 'w'); // الباب مقفول: الخروج من زرار «اخرج» بس
    // عفش: كنبة، تلفزيون، سرير، دولاب، ترابيزة، تلاجة
    f.add(BOX, '#3b5b8a', -3, 0.4, -3.6, 0, 3, 0.5, 0.9); f.add(BOX, '#3b5b8a', -3, 0.8, -4.0, 0, 3, 0.6, 0.25); f.box(-4.5, -1.5, -4.1, -3.1, 'c');
    f.add(BOX, '#6b4a2f', -3, 0.35, -0.2, 0, 2, 0.7, 0.6); f.box(-4, -2, -0.5, 0.1, 'c');
    f.add(BOX, '#7f3d5c', 4, 0.4, -2.8, 0, 2.2, 0.5, 3); f.add(BOX, '#f2f0ea', 4, 0.7, -4.0, 0, 1.8, 0.2, 0.5); f.box(2.9, 5.1, -4.3, -1.3, 'c');
    f.add(BOX, '#6b4a2f', 5.4, 1.1, 1.5, 0, 0.9, 2.2, 2); f.box(4.9, 5.9, 0.5, 2.5, 'c');
    f.add(CYL, '#7b4b2a', 0.5, 0.38, 1.5, 0, 1.4, 0.08, 1.4); f.add(CYL6, '#7b4b2a', 0.5, 0.19, 1.5, 0, 0.12, 0.38, 0.12); f.circle(0.5, 1.5, 0.7);
    f.add(BOX, '#f2f0ea', -5.4, 0.95, 2.6, 0, 0.9, 1.9, 0.8); f.box(-5.9, -4.9, 2.2, 3.0, 'c');
    f.add(SPH, '#ffe8b0', 0, 2.9, 0, 0, 0.4, 0.3, 0.4);
    W.inside_exit = f.P(0, D / 2 - 0.8); W.inside_entry = f.P(0, D / 2 - 3.2);
    // أماكن في الأوضة، وكل مكان ليه حاجات ممكن تلاقيها فيه
    function it(n, c, s, a, b) { return { n: n, c: c, s: s, v: [a, b] }; }
    W.lootSpots = [
      { p: f.P(-3, -0.2), top: 0.7, pool: [it('تلفزيون', '#1b1b1b', [1.1, 0.65, 0.08], 300, 450), it('بلايستيشن', '#f0f0f0', [0.4, 0.1, 0.3], 600, 1000), it('ريسيفر', '#222', [0.4, 0.08, 0.3], 80, 150), it('سماعة بلوتوث كبيرة', '#c8442e', [0.5, 0.3, 0.25], 150, 300)] },
      { p: f.P(5.0, 1.5), top: 0.9, pool: [it('علبة دهب', '#d4af37', [0.3, 0.2, 0.25], 500, 900), it('سلسلة فضة', '#cfd3d6', [0.2, 0.05, 0.2], 200, 350), it('برفان مستورد', '#7a4fb0', [0.12, 0.22, 0.12], 150, 280), it('شنطة ماركة', '#8a3d2a', [0.45, 0.3, 0.15], 300, 600)] },
      { p: f.P(0.5, 1.5), top: 0.42, pool: [it('لابتوب', '#444', [0.45, 0.04, 0.32], 300, 550), it('تابلت', '#2a2a2a', [0.3, 0.02, 0.22], 200, 400), it('كاميرا', '#111', [0.22, 0.15, 0.12], 250, 500), it('سماعات', '#ddd', [0.2, 0.18, 0.08], 80, 180)] },
      { p: f.P(4, -1.2), top: 0.19, pool: [it('فلوس في درج', '#6dbb4f', [0.3, 0.12, 0.2], 100, 700), it('ظرف فلوس', '#e8dcc0', [0.25, 0.03, 0.14], 200, 900), it('كيس عملة أجنبي', '#2e7d4f', [0.2, 0.15, 0.2], 400, 1200)] },
      { p: f.P(-3, -3.4), top: 0.65, pool: [it('موبايل', '#222', [0.08, 0.02, 0.16], 150, 400), it('موبايل جديد', '#556', [0.08, 0.02, 0.16], 500, 900), it('ريموت وساعة ذكية', '#333', [0.1, 0.04, 0.1], 120, 250)] },
      { p: f.P(-5.4, 2.0), top: 1.9, pool: [it('ساعة', '#c9c9c9', [0.12, 0.05, 0.12], 150, 300), it('راديو قديم', '#6b4a2f', [0.35, 0.2, 0.15], 60, 120), it('خرطوشة سجاير', '#c8102e', [0.25, 0.1, 0.12], 100, 200)] },
      { p: f.P(4, -3.2), top: 0.65, pool: [it('خاتم دهب', '#e2b93b', [0.08, 0.06, 0.08], 400, 800), it('ساعة دهب', '#d4af37', [0.12, 0.05, 0.12], 600, 1100), it('شنطة هدوم', '#2b4f7a', [0.5, 0.3, 0.3], 80, 160)] },
      { p: f.P(-5.2, -3.6), top: 0, pool: [it('مروحة', '#e7e7ef', [0.4, 0.9, 0.4], 90, 180), it('ميكروويف', '#d8d8d8', [0.5, 0.3, 0.35], 200, 350), it('شنطة سفر', '#444', [0.45, 0.65, 0.25], 150, 300), it('عجلة أطفال', '#3fae2a', [0.6, 0.5, 0.2], 120, 220)] }
    ];
  }
  // ================= البناء الكامل =================
  W.build = function (scene) {
    // نفس شكل المدينة كل مرة (عشان الحفظ والأماكن تفضل ثابتة)
    var seed = 20261210, rnd = Math.random;
    Math.random = function () { seed |= 0; seed = seed + 0x6D2B79F5 | 0; var t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
    try { buildAll(scene); } finally { Math.random = rnd; }
  };
  function buildAll(scene) {
    var wd = winTex(false), wl = winTex(true);
    W.bldMats = []; for (var ws = 0; ws < W.WINSTYLES; ws++) W.bldMats.push(new THREE.MeshLambertMaterial({ map: winTex(false, ws), vertexColors: true, emissive: 0xffffff, emissiveMap: winTex(true, ws), emissiveIntensity: 0 }));
    W.bldMat = W.bldMats[0];
    W.skyMat = new THREE.MeshLambertMaterial({ map: wd, vertexColors: true, emissive: 0xffffff, emissiveMap: wl, emissiveIntensity: 0 });
    W.flatMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    var at = signAtlas(); W.signMat = new THREE.MeshLambertMaterial({ map: at, vertexColors: true, emissive: 0xffffff, emissiveMap: at, emissiveIntensity: 0 });
    add(BOX, '#bba57f', 0, -0.06, 0, 0, 560, 0.1, 560);
    buildRoads(); drawRoads(); landmarks(); fillRoads(); fillVoids(); outdoorSeats(); streetLife(); skyline(); interior(); props();
    flush(scene);
    W.buildMini();
  }

  // ================= الليل والنهار =================
  W.setupLights = function (scene) {
    W.hemi = new THREE.HemisphereLight(0xfff1d6, 0x6b5a46, 0.9); scene.add(W.hemi);
    W.sun = new THREE.DirectionalLight(0xffe2b0, 1.6); scene.add(W.sun); scene.add(W.sun.target);
    var s = W.sun.shadow; s.mapSize.set(1024, 1024); s.camera.left = -40; s.camera.right = 40; s.camera.top = 40; s.camera.bottom = -40; s.camera.near = 1; s.camera.far = 160; s.bias = -0.0008;
    scene.fog = new THREE.Fog(0xcfe3ef, 30, 140); scene.background = new THREE.Color(0xcfe3ef);
  };
  var cDay = new THREE.Color(0xbcdcf0), cDusk = new THREE.Color(0xf0a070), cNight = new THREE.Color(0x141b30), cTmp = new THREE.Color();
  W.nightness = 0;
  // ================= السما: صورة للنهار وصورة لليل، وشمس وقمر بيتحركوا مع الوقت =================
  var SKY = null;
  W.setupSky = function (scene) {
    var L = new THREE.TextureLoader(), td = L.load('img/sky_day.jpg'), tn = L.load('img/sky_night.jpg');
    [td, tn].forEach(function (t) { t.wrapS = THREE.RepeatWrapping; t.minFilter = THREE.LinearFilter; t.generateMipmaps = false; });
    var mat = new THREE.ShaderMaterial({
      uniforms: { tDay: { value: td }, tNight: { value: tn }, mixN: { value: 0 }, tintAmt: { value: 0 }, tint: { value: new THREE.Color(1, 0.55, 0.3) }, fogCol: { value: new THREE.Color() }, spin: { value: 0 } },
      vertexShader: 'varying vec3 vDir; void main(){ vDir = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
      fragmentShader: 'uniform sampler2D tDay; uniform sampler2D tNight; uniform float mixN; uniform float tintAmt; uniform vec3 tint; uniform vec3 fogCol; uniform float spin; varying vec3 vDir;' +
        'void main(){ vec3 d = normalize(vDir); float u = atan(d.x, d.z) / 6.2831853 + 0.5 + spin; float v = asin(clamp(d.y,-1.0,1.0)) / 3.1415927 + 0.5;' +
        ' vec3 c = mix(texture2D(tDay, vec2(u, v)).rgb, texture2D(tNight, vec2(u * 1.0, v)).rgb, mixN);' +
        ' float h = 1.0 - clamp(d.y * 1.6, 0.0, 1.0); h = h * h; c = mix(c, c * tint * 1.6, tintAmt * h);' +
        ' float f = 1.0 - smoothstep(-0.03, 0.07, d.y); c = mix(c, fogCol, f * 0.85); gl_FragColor = vec4(c, 1.0); }',
      side: THREE.BackSide, depthWrite: false, fog: false
    });
    var dome = new THREE.Mesh(new THREE.SphereGeometry(185, 32, 16), mat); dome.renderOrder = -10; dome.frustumCulled = false; scene.add(dome);
    function spr(url, s) { var m = new THREE.Sprite(new THREE.SpriteMaterial({ map: L.load(url), fog: false, depthWrite: false, transparent: true })); m.scale.set(s, s, 1); m.renderOrder = -9; m.frustumCulled = false; scene.add(m); return m; }
    SKY = { dome: dome, mat: mat, sun: spr('img/sun.png', 26), moon: spr('img/moon.png', 14), dir: new THREE.Vector3() };
    SKY.sun.material.blending = THREE.AdditiveBlending;
  };
  W.updateSky = function (cam) {
    if (!SKY) return; var p = cam.position, U = SKY.mat.uniforms;
    // القبة لازم تبقى جوه مدى الكاميرا (بيتغير حسب الجودة)
    var R = cam.far * 0.82, k = R / 185;
    SKY.dome.position.copy(p); SKY.dome.scale.setScalar(k);
    var a = SKY.a || 0, sd = SKY.dir.set(Math.cos(a) * 0.85, Math.sin(a), 0.4).normalize(), D = R * 0.92;
    SKY.sun.position.set(p.x + sd.x * D, p.y + sd.y * D, p.z + sd.z * D); SKY.sun.visible = sd.y > -0.08; SKY.sun.scale.set(34 * k, 34 * k, 1);
    SKY.moon.position.set(p.x - sd.x * D, p.y - sd.y * D + 6 * k, p.z - sd.z * D); SKY.moon.visible = -sd.y > -0.12; SKY.moon.scale.set(19 * k, 19 * k, 1);
    U.spin.value = (G.time || 0) * 0.0015; // السحاب بيتحرك ببطء
  };
  W.setTime = function (h, scene, focus) {
    var a = (h - 6) / 12 * Math.PI, el = Math.sin(a), day = G.clamp(el * 2.5 + 0.2, 0, 1);
    W.nightness = 1 - day;
    if (day > 0.5) cTmp.copy(cDusk).lerp(cDay, (day - 0.5) * 2); else cTmp.copy(cNight).lerp(cDusk, day * 2);
    scene.background.copy(cTmp); scene.fog.color.copy(cTmp);
    W.sun.intensity = 0.15 + day * 1.5; W.sun.color.setHSL(0.1, 0.6, 0.55 + day * 0.3);
    W.hemi.intensity = 0.55 + day * 0.4; W.hemi.color.setHSL(day > 0.3 ? 0.1 : 0.62, 0.4, 0.5 + day * 0.3);
    var sx = Math.cos(a) * 60, sy = Math.max(el, 0.25) * 80;
    if (focus) { W.sun.position.set(focus.x + sx, sy, focus.z + 30); W.sun.target.position.set(focus.x, 0, focus.z); }
    if (SKY) {
      SKY.a = a; var U = SKY.mat.uniforms; U.mixN.value = 1 - G.clamp(el * 3 + 0.35, 0, 1); U.tintAmt.value = G.clamp(1 - Math.abs(el) * 3.2, 0, 1) * 0.85;
      U.fogCol.value.copy(scene.fog.color).convertLinearToSRGB();
      SKY.sun.material.color.setRGB(1, 0.75 + G.clamp(el * 2, 0, 0.25), 0.55 + G.clamp(el * 2, 0, 0.45));
    }
    var glow = G.clamp((0.6 - day) * 2, 0, 1);
    W.lampMat.emissiveIntensity = glow * 1.8; W.bldMats.forEach(function (m) { m.emissiveIntensity = glow * 0.85; }); W.skyMat.emissiveIntensity = glow * 0.6; if (W.signMat) W.signMat.emissiveIntensity = glow * 0.75;
  };

  // ================= مسار الـ GPS على الشوارع =================
  function nodeRoute(fromK, toK) {
    var dist = {}, prev = {}, done = {}, keys = Object.keys(W.nodes);
    keys.forEach(function (k) { dist[k] = 1e9; }); dist[fromK] = 0;
    for (;;) {
      var u = null, best = 1e9;
      for (var i = 0; i < keys.length; i++) { var k = keys[i]; if (!done[k] && dist[k] < best) { best = dist[k]; u = k; } }
      if (!u || u === toK) break; done[u] = 1;
      W.nodes[u].links.forEach(function (l) { var v = l.fromStart ? l.road.b : l.road.a, nd = dist[u] + l.road.len; if (nd < dist[v]) { dist[v] = nd; prev[v] = { k: u, road: l.road, fwd: l.fromStart }; } });
    }
    var out = [], k2 = toK; while (prev[k2]) { out.unshift(prev[k2]); k2 = prev[k2].k; }
    return { list: out, d: dist[toK] };
  }
  function partial(q, toEnd) { // نقط من مكان على الشارع لحد طرفه
    var r = q.r, pts = [];
    if (toEnd) for (var i = q.i + 1; i < r.smp.length; i++) pts.push([r.smp[i].x, r.smp[i].z]);
    else for (var j = q.i; j >= 0; j--) pts.push([r.smp[j].x, r.smp[j].z]);
    return pts;
  }
  W.route = function (fx, fz, tx, tz) {
    var A = W.roadAt(fx, fz), B = W.roadAt(tx, tz);
    if (!A.r || !B.r) return [[fx, fz], [tx, tz]];
    if (A.r === B.r) {
      var pts = [[fx, fz]], st = A.i, en = B.i;
      if (st <= en) for (var i = st + 1; i <= en; i++) pts.push([A.r.smp[i].x, A.r.smp[i].z]); else for (var j = st; j > en; j--) pts.push([A.r.smp[j].x, A.r.smp[j].z]);
      pts.push([tx, tz]); return pts;
    }
    var best = null;
    [[A.r.a, A.r.smp[A.i].s], [A.r.b, A.r.len - A.r.smp[A.i].s]].forEach(function (sa, ia) {
      [[B.r.a, B.r.smp[B.i].s], [B.r.b, B.r.len - B.r.smp[B.i].s]].forEach(function (sb, ib) {
        var rt = nodeRoute(sa[0], sb[0]), tot = sa[1] + rt.d + sb[1];
        if (!best || tot < best.t) best = { t: tot, rt: rt, ia: ia, ib: ib };
      });
    });
    var out = [[fx, fz]].concat(partial(A, best.ia === 1));
    best.rt.list.forEach(function (st2) { var s = st2.road.smp; if (st2.fwd) for (var a = 1; a < s.length; a++) out.push([s[a].x, s[a].z]); else for (var b = s.length - 2; b >= 0; b--) out.push([s[b].x, s[b].z]); });
    var tail = partial(B, best.ib === 1).reverse(); out = out.concat(tail); out.push([tx, tz]);
    return out;
  };

  // ================= الخريطة المصغرة =================
  W.MAPS = 1024; W.MAPW = 440;
  W.toMini = function (x, z) { return [(x + W.MAPW / 2) / W.MAPW * W.MAPS, (z + W.MAPW / 2) / W.MAPW * W.MAPS]; };
  W.buildMini = function () {
    var S = W.MAPS, c = document.createElement('canvas'); c.width = c.height = S; var x = c.getContext('2d'), k = S / W.MAPW;
    x.fillStyle = '#bba57f'; x.fillRect(0, 0, S, S);
    x.fillStyle = '#5c5246'; var b0 = W.toMini(-LIM, -LIM); x.globalAlpha = 0.35; x.fillRect(0, 0, S, b0[1]); x.fillRect(0, S - b0[1], S, b0[1]); x.fillRect(0, 0, b0[0], S); x.fillRect(S - b0[0], 0, b0[0], S); x.globalAlpha = 1;
    x.fillStyle = '#8b7d6b';
    W.obbs.forEach(function (o) {
      if (o.tag !== 'b' && o.tag !== 'w') return;
      var p = W.toMini(o.x, o.z); x.save(); x.translate(p[0], p[1]); x.rotate(-Math.atan2(o.s, o.c));
      x.fillRect(-o.hw * k, -o.hd * k, o.hw * 2 * k, o.hd * 2 * k); x.restore();
    });
    x.lineCap = 'round'; x.lineJoin = 'round';
    ['alley', 'street', 'main'].forEach(function (ty) {
      W.roads.forEach(function (r) {
        if (r.type !== ty) return;
        x.strokeStyle = ty === 'alley' ? '#9c8e76' : ty === 'street' ? '#5b5a60' : '#46454b'; x.lineWidth = r.w * k;
        x.beginPath(); r.smp.forEach(function (p, i) { var q = W.toMini(p.x, p.z); if (i) x.lineTo(q[0], q[1]); else x.moveTo(q[0], q[1]); }); x.stroke();
      });
    });
    x.strokeStyle = '#9c8e76'; (W.lanes || []).forEach(function (l) { x.lineWidth = l.w * k; var a = W.toMini(l.ax, l.az), b = W.toMini(l.ax + l.dx * l.len, l.az + l.dz * l.len); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.stroke(); });
    x.fillStyle = '#5d9a40'; [[0, 0, 8.5]].forEach(function (cc) { var q = W.toMini(cc[0], cc[1]); x.beginPath(); x.arc(q[0], q[1], cc[2] * k, 0, 7); x.fill(); });
    x.direction = 'rtl'; x.textAlign = 'center'; x.font = 'bold 17px Cairo, sans-serif';
    if (false) Object.keys(W.places).forEach(function (n) {
      var p = W.places[n]; if (!p || !p.name || n === 'stop' || n === 'sona' || p.secret) return;
      var q = W.toMini(p.x, p.z), tw = x.measureText(p.name).width + 14;
      x.fillStyle = 'rgba(27,23,20,.85)'; x.fillRect(q[0] - tw / 2, q[1] - 12, tw, 22); x.fillStyle = '#ffcc29'; x.fillText(p.name, q[0], q[1] + 6);
    });
    W.mini = c;
  };
})();
