// actors.js — الشخصيات: موديل مدور بعضم (مفاصل ركبة وكوع)، حركة، شريط صحة، موت، ذكاء السكان والشرطة والعصابات
'use strict';
(function () {
  var A = G.actors = { list: [] };
  var tmpC = new THREE.Color(), M4 = new THREE.Matrix4();
  G.charMat = null;

  // ---------- دمج أجزاء ملوّنة (للعِدّة والشخصيات) ----------
  function bake(parts, skinned) {
    var nv = 0, ni = 0;
    parts.forEach(function (p) { nv += p.g.attributes.position.count; ni += p.g.index ? p.g.index.count : p.g.attributes.position.count; });
    var pos = new Float32Array(nv * 3), nor = new Float32Array(nv * 3), col = new Float32Array(nv * 3), idx = new Uint16Array(ni);
    var si = skinned ? new Uint16Array(nv * 4) : null, sw = skinned ? new Float32Array(nv * 4) : null, vo = 0, io = 0;
    parts.forEach(function (p) {
      var g = p.g, c = g.attributes.position.count; tmpC.set(p.c);
      pos.set(g.attributes.position.array, vo * 3); nor.set(g.attributes.normal.array, vo * 3);
      for (var i = 0; i < c; i++) {
        if (p.vc) { col[(vo + i) * 3] = p.vc[i * 3]; col[(vo + i) * 3 + 1] = p.vc[i * 3 + 1]; col[(vo + i) * 3 + 2] = p.vc[i * 3 + 2]; }
        else { col[(vo + i) * 3] = tmpC.r; col[(vo + i) * 3 + 1] = tmpC.g; col[(vo + i) * 3 + 2] = tmpC.b; }
        if (si && p.vw) { var vw = p.vw[i]; for (var q0 = 0; q0 < 4; q0++) { si[(vo + i) * 4 + q0] = q0 < vw.length ? vw[q0][0] : 0; sw[(vo + i) * 4 + q0] = q0 < vw.length ? vw[q0][1] : 0; } }
        else if (si) {
          // مزج الوزن عند المفاصل عشان الجسم ينحني متصل من غير فتحات
          var bones = [p.b], ws = [1], y = g.attributes.position.getY(i);
          (p.j || []).forEach(function (jn) { var d = Math.abs(y - jn[0]); if (d < jn[2]) { var w = 0.5 * (1 - d / jn[2]); bones.push(jn[1]); ws.push(w); ws[0] -= w; } });
          for (var q = 0; q < 4; q++) { si[(vo + i) * 4 + q] = q < bones.length ? bones[q] : 0; sw[(vo + i) * 4 + q] = q < bones.length ? ws[q] : 0; }
        }
      }
      if (g.index) { var a = g.index.array; for (var j = 0; j < a.length; j++) idx[io++] = a[j] + vo; } else for (var k = 0; k < c; k++) idx[io++] = vo + k;
      vo += c;
    });
    var out = new THREE.BufferGeometry();
    out.setAttribute('position', new THREE.BufferAttribute(pos, 3)); out.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); out.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (si) { out.setAttribute('skinIndex', new THREE.BufferAttribute(si, 4)); out.setAttribute('skinWeight', new THREE.BufferAttribute(sw, 4)); }
    out.setIndex(new THREE.BufferAttribute(idx, 1)); out.computeBoundingSphere();
    return out;
  }
  A.bake = bake;
  function P(geo, c, x, y, z, sx, sy, sz, rx, ry, rz, b) {
    var g = geo.clone(); M4.compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx || 0, ry || 0, rz || 0)), new THREE.Vector3(sx || 1, sy || 1, sz || 1));
    g.applyMatrix4(M4); return { g: g, c: c, b: b || 0 };
  }
  A.P = P;
  var SPH = new THREE.SphereGeometry(0.5, 8, 6), SPHs = new THREE.SphereGeometry(0.5, 5, 3), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 6);
  var TOR = new THREE.TorusGeometry(0.05, 0.016, 4, 8);

  // ---------- العِدّة: أشكال كرتونية مدمجة ----------
  G.WEAP = {
    fist: { name: 'إيدك', dmg: 8, range: 1.4, cd: 0.45, price: 0 },
    matwa: { name: 'مطوة', dmg: 18, range: 1.5, cd: 0.4, price: 150 },
    khashaba: { name: 'خشبة', dmg: 15, range: 1.9, cd: 0.55, price: 60 },
    shoma: { name: 'شومة', dmg: 20, range: 2.0, cd: 0.6, price: 120 },
    ganzir: { name: 'جنزير', dmg: 24, range: 2.1, cd: 0.65, price: 250 },
    sanga: { name: 'سنجة', dmg: 30, range: 2.0, cd: 0.7, price: 400 },
    satoor: { name: 'ساطور', dmg: 36, range: 1.7, cd: 0.8, price: 600 },
    shakoosh: { name: 'شاكوش', dmg: 22, range: 1.5, cd: 0.5, price: 100 },
    saif: { name: 'سيف', dmg: 42, range: 2.3, cd: 0.85, price: 900 },
    pistol: { name: 'مسدس', dmg: 34, range: 26, cd: 0.42, price: 1200, gun: true, cone: 0.93, ammo: 12, ammoPrice: 120, mag: 12, reload: 1.2 },
    khartoush: { name: 'فرد خرطوش', dmg: 75, range: 11, cd: 0.55, price: 1800, gun: true, cone: 0.8, ammo: 6, ammoPrice: 150, mag: 2, reload: 1.6 },
    // الرشاش: للاعيبة بس (محدش من الحراسة أو العصابات بيمسكه)
    ak: { name: 'رشاش AK', dmg: 24, range: 32, cd: 0.1, price: 7000, gun: true, cone: 0.95, ammo: 30, ammoPrice: 250, mag: 30, reload: 2.0, auto: true, playerOnly: true }
  };
  var wCache = {};
  A.weaponModel = function (type) {
    if (!wCache[type]) {
      var p = [];
      if (type === 'matwa') { p.push(P(CYL, '#1d1d1d', 0, 0, 0.06, 0.05, 0.18, 0.06, Math.PI / 2)); p.push(P(SPHs, '#c9c9c9', 0, 0, 0.16, 0.07, 0.07, 0.05)); p.push(P(CYL, '#e6e6e6', 0, 0.005, 0.27, 0.015, 0.2, 0.05, Math.PI / 2)); p.push(P(SPHs, '#e6e6e6', 0, 0.01, 0.38, 0.015, 0.04, 0.08)); }
      else if (type === 'khashaba') { p.push(P(new THREE.CylinderGeometry(0.05, 0.028, 0.9, 7), '#c9a06a', 0, 0, 0.36, 1, 1, 1, Math.PI / 2)); p.push(P(SPHs, '#b48a55', 0, 0, -0.1, 0.07, 0.07, 0.07)); }
      else if (type === 'shoma') { p.push(P(new THREE.CylinderGeometry(0.055, 0.045, 1.25, 7), '#6b4a2f', 0, 0, 0.45, 1, 1, 1, Math.PI / 2)); p.push(P(SPHs, '#5a3c2c', 0, 0, 1.08, 0.13, 0.13, 0.13)); }
      else if (type === 'ganzir') { for (var i = 0; i < 9; i++) p.push(P(TOR, '#9aa0a6', 0, -0.02 * i, 0.06 + i * 0.075, 1, 1, 1, 0, i % 2 ? Math.PI / 2 : 0, 0)); p.push(P(CYL, '#222', 0, 0, -0.02, 0.06, 0.12, 0.06, Math.PI / 2)); }
      else if (type === 'sanga') { p.push(P(CYL, '#1d1d1d', 0, 0, 0.04, 0.055, 0.22, 0.06, Math.PI / 2)); for (var k = 0; k < 5; k++) p.push(P(new THREE.BoxGeometry(1, 1, 1), '#e0e0e0', 0, 0.01 + k * k * 0.011, 0.2 + k * 0.15, 0.016, 0.085 + k * 0.012, 0.17, -k * 0.11)); }
      else if (type === 'satoor') { p.push(P(CYL, '#7b4b2a', 0, 0, 0.05, 0.06, 0.24, 0.06, Math.PI / 2)); p.push(P(new THREE.BoxGeometry(1, 1, 1), '#d8d8d8', 0, -0.07, 0.31, 0.022, 0.24, 0.32)); p.push(P(CYL, '#555', 0, 0.05, 0.31, 0.03, 0.32, 0.03, Math.PI / 2)); }
      else if (type === 'shakoosh') { p.push(P(CYL, '#8a5a33', 0, 0, 0.17, 0.05, 0.36, 0.05, Math.PI / 2)); p.push(P(new THREE.BoxGeometry(1, 1, 1), '#777', 0, 0, 0.36, 0.06, 0.18, 0.07)); }
      else if (type === 'saif') { p.push(P(CYL, '#3a2a1a', 0, 0, 0.04, 0.05, 0.2, 0.05, Math.PI / 2)); p.push(P(new THREE.BoxGeometry(1, 1, 1), '#c9a227', 0, 0, 0.15, 0.2, 0.04, 0.04)); p.push(P(taper([0.012, 0.05], [0.006, 0.02], 0.85, 4), '#e8e8e8', 0, 0, 0.6, 1, 1, 1, Math.PI / 2)); }
      else if (type === 'pistol') { p.push(P(new THREE.BoxGeometry(1, 1, 1), '#222', 0, -0.05, -0.01, 0.04, 0.12, 0.05, -0.25)); p.push(P(new THREE.BoxGeometry(1, 1, 1), '#2b2b2b', 0, 0.03, 0.07, 0.045, 0.06, 0.2)); }
      else if (type === 'khartoush') { p.push(P(new THREE.BoxGeometry(1, 1, 1), '#6b4a2f', 0, -0.03, -0.12, 0.05, 0.09, 0.32)); p.push(P(CYL, '#333', 0.015, 0.02, 0.32, 0.03, 0.6, 0.03, Math.PI / 2)); p.push(P(CYL, '#333', -0.015, 0.02, 0.32, 0.03, 0.6, 0.03, Math.PI / 2)); p.push(P(new THREE.BoxGeometry(1, 1, 1), '#6b4a2f', 0, -0.02, 0.2, 0.05, 0.05, 0.18)); }
      else if (type === 'ak') {
        var BX = new THREE.BoxGeometry(1, 1, 1);
        p.push(P(BX, '#2a2a2a', 0, 0.03, 0.12, 0.05, 0.07, 0.42)); p.push(P(BX, '#7a4a26', 0, 0.0, -0.2, 0.045, 0.09, 0.26, 0.12)); p.push(P(BX, '#7a4a26', 0, 0.02, 0.38, 0.05, 0.05, 0.18));
        p.push(P(CYL, '#1e1e1e', 0, 0.045, 0.6, 0.022, 0.36, 0.022, Math.PI / 2)); p.push(P(CYL, '#1e1e1e', 0, 0.075, 0.47, 0.018, 0.26, 0.018, Math.PI / 2));
        p.push(P(BX, '#1e1e1e', 0, -0.07, 0.2, 0.035, 0.14, 0.06, -0.35)); p.push(P(BX, '#1e1e1e', 0, -0.15, 0.25, 0.035, 0.1, 0.06, -0.7)); p.push(P(BX, '#2a2a2a', 0, -0.06, 0.02, 0.035, 0.1, 0.04, -0.25));
        p.push(P(BX, '#1e1e1e', 0, 0.09, 0.74, 0.012, 0.04, 0.012));
      }
      wCache[type] = p.length ? bake(p) : null;
    }
    if (!wCache[type]) return null;
    var m = new THREE.Mesh(wCache[type], G.world.flatMat); m.castShadow = true; return m;
  };

  // ---------- الموديل بعضم: ميش واحد لكل شخصية ----------
  var gCache = {};
  // قطعة مسحوبة بأضلاع (شكل لو-بولي): قاعدة rb=[x,z] ورأس rt=[x,z]، بين ارتفاعين
  var tCache = {};
  function taper(rb, rt, h, sides, zt) {
    var k = rb + '|' + rt + '|' + h + '|' + sides + '|' + (zt || 0);
    if (tCache[k]) return tCache[k];
    var g = new THREE.CylinderGeometry(1, 1, h, sides, 1, false, Math.PI / sides), pos = g.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var top = pos.getY(i) > 0, r = top ? rt : rb;
      pos.setX(i, pos.getX(i) * r[0]); pos.setZ(i, pos.getZ(i) * r[1] + (top ? (zt || 0) : 0));
    }
    g.computeVertexNormals(); return (tCache[k] = g);
  }
  A.taper = taper;
  function seg(p, c, bone, x, y0, y1, rb, rt, sides, z, zt) { p.push(P(taper(rb, rt, y1 - y0, sides || 6, zt), c, x, (y0 + y1) / 2, z || 0, 1, 1, 1, 0, 0, 0, bone)); }
  // جسم من حلقات (زي الموديل المرجعي): كل حلقة [ارتفاع، نص العرض، نص العمق، زحزحة لقدام]
  function loft(rings, sides) {
    sides = sides || 8;
    var pos = [], idx = [], n = rings.length;
    for (var k = 0; k < n; k++) {
      var r = rings[k];
      for (var j = 0; j < sides; j++) { var a = j / sides * Math.PI * 2 + Math.PI / sides; pos.push(Math.sin(a) * r[1], r[0], Math.cos(a) * r[2] + (r[3] || 0)); }
    }
    for (k = 0; k < n - 1; k++) for (j = 0; j < sides; j++) {
      var a0 = k * sides + j, a1 = k * sides + (j + 1) % sides, b0 = a0 + sides, b1 = a1 + sides;
      if (rings[k + 1][0] >= rings[k][0]) idx.push(a0, a1, b1, a0, b1, b0); else idx.push(a0, b1, a1, a0, b0, b1);
    }
    var up = rings[n - 1][0] >= rings[0][0];
    var cb = pos.length / 3; pos.push(0, rings[0][0], rings[0][3] || 0); var ct = cb + 1; pos.push(0, rings[n - 1][0], rings[n - 1][3] || 0);
    for (j = 0; j < sides; j++) {
      var j1 = (j + 1) % sides, t0 = (n - 1) * sides;
      if (up) { idx.push(cb, j1, j); idx.push(ct, t0 + j, t0 + j1); } else { idx.push(cb, j, j1); idx.push(ct, t0 + j1, t0 + j); }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    return g;
  }
  A.loft = loft;
  // أنواع الجسم: عادي، تخين، رفيع، معضّل (بتكبر وتصغر الحلقات حسب الجزء)
  var BODY = {
    normal: { hip: [1, 1], waist: [1, 1], chest: [1, 1], up: 1, fore: 1, thigh: 1, shin: 1, ax: 1, belly: 0 },
    fat: { hip: [1.38, 1.42], waist: [1.62, 1.95], chest: [1.35, 1.55], up: 1.35, fore: 1.3, thigh: 1.45, shin: 1.25, ax: 1.22, belly: 0.1 },
    thin: { hip: [0.82, 0.82], waist: [0.76, 0.78], chest: [0.8, 0.78], up: 0.7, fore: 0.74, thigh: 0.72, shin: 0.8, ax: 0.9, belly: 0 },
    muscle: { hip: [1.04, 1.04], waist: [1.0, 1.04], chest: [1.38, 1.34], up: 1.55, fore: 1.4, thigh: 1.38, shin: 1.2, ax: 1.22, belly: 0 }
  };
  var CB = BODY.normal;
  A.armX = function (body) { return 0.25 * (BODY[body] || BODY.normal).ax; };
  function bodyRings(rings, bone) {
    return rings.map(function (r) {
      var sx = 1, sz = 1, fz = r[3] || 0;
      if (bone === 0) { sx = CB.hip[0]; sz = CB.hip[1]; }
      else if (bone === 1) { var w = G.clamp((r[0] - 1.18) / 0.15, 0, 1); sx = G.lerp(CB.waist[0], CB.chest[0], w); sz = G.lerp(CB.waist[1], CB.chest[1], w); if (r[0] > 1.02 && r[0] < 1.3) fz += CB.belly * Math.sin((r[0] - 1.02) / 0.28 * Math.PI); if (r[0] > 1.53) { sx = Math.min(sx, 1.15); sz = Math.min(sz, 1.15); } }
      else if (bone === 3 || bone === 5) sx = sz = CB.up;
      else if (bone === 4 || bone === 6) sx = sz = CB.fore;
      else if (bone === 8 || bone === 10) sx = sz = CB.thigh;
      else if (bone === 9 || bone === 11) sx = sz = CB.shin;
      return [r[0], r[1] * sx, r[2] * sz, fz];
    });
  }
  function L(p, c, bone, rings, x, sides, j) { var g = loft(bone === 2 || bone === 7 ? rings : bodyRings(rings, bone), sides); if (x) g.translate(x, 0, 0); p.push({ g: g, c: c, b: bone, j: j }); }
  // ===== جسم قطعة واحدة: حلقات متصلة من أول القطعة لآخرها، والوزن بيتوزع على العضم حسب الارتفاع =====
  // ring: [y, نص العرض, نص العمق, لقدام, لون]. لما اللون يتغير بنكرر الحلقة عشان الحد يبقى واضح
  // Z: { b: [عضم من تحت لفوق], cut: [حدود], band: [مدى المزج] }
  function cloft(p, rings, sides, Z, x, scaleFn) {
    var rr = [];
    rings.forEach(function (r, i) { var sc = scaleFn ? scaleFn(r[0]) : [1, 1]; var q = [r[0], r[1] * sc[0], r[2] * sc[1], r[3] || 0, r[4]]; if (i && rings[i - 1][4] !== r[4]) rr.push([q[0], q[1], q[2], q[3], r[4], true]); rr.push(q); });
    // الحلقة المكررة بتاخد لون الحلقة الجديدة؛ الحلقة اللي قبلها بلونها القديم
    var fixed = [];
    rr.forEach(function (q, i) { if (q[5]) { var prev = fixed[fixed.length - 1]; fixed.push([prev[0], prev[1], prev[2], prev[3], q[4]]); } else fixed.push(q); });
    var g = loft(fixed.map(function (q) { return [q[0], q[1], q[2], q[3]]; }), sides);
    if (x) g.translate(x, 0, 0);
    var n = g.attributes.position.count, vc = new Float32Array(n * 3), vw = [], pa = g.attributes.position;
    for (var i = 0; i < n; i++) {
      var ri = Math.min(Math.floor(i / sides), fixed.length - 1); if (i >= fixed.length * sides) ri = i === fixed.length * sides ? 0 : fixed.length - 1;
      tmpC.set(fixed[ri][4]); vc[i * 3] = tmpC.r; vc[i * 3 + 1] = tmpC.g; vc[i * 3 + 2] = tmpC.b;
      var y = pa.getY(i), k = 0; while (k < Z.cut.length && y > Z.cut[k]) k++;
      var w = [[Z.b[k], 1]];
      // قريب من الحد اللي تحت أو اللي فوق: نمزج مع العضمة اللي جنبها
      if (k > 0) { var d0 = y - Z.cut[k - 1], bd0 = Z.band[k - 1]; if (d0 < bd0) { var t0 = 0.5 * (1 - d0 / bd0); w = [[Z.b[k], 1 - t0], [Z.b[k - 1], t0]]; } }
      if (k < Z.cut.length) { var d1 = Z.cut[k] - y, bd1 = Z.band[k]; if (d1 < bd1) { var t1 = 0.5 * (1 - d1 / bd1); w[0][1] -= t1; w.push([Z.b[k + 1], t1]); } }
      vw.push(w);
    }
    p.push({ g: g, c: '#fff', b: Z.b[0], vc: vc, vw: vw });
  }
  // الجسم الأساسي من G.BODYMESH: ألوان لكل وش حسب المنطقة (جلد، قميص، بنطلون، جزمة، كم، حزام، دراع)
  var bodyCache = {};
  function baseBody(p, type, cols) {
    var M = G.BODYMESH[type] || G.BODYMESH.normal, F = M.f, V = M.v, nf = F.length / 3;
    var pos = new Float32Array(nf * 9), vc = new Float32Array(nf * 9), vw = [];
    var cc = cols.map(function (c) { var t = new THREE.Color(c); return [t.r, t.g, t.b]; });
    for (var f = 0; f < nf; f++) {
      var col = cc[M.r[f]];
      if (cols[7] && M.r[f] === 0) { var a0 = F[f * 3] * 3, a1 = F[f * 3 + 1] * 3, a2 = F[f * 3 + 2] * 3, cx = Math.abs(V[a0] + V[a1] + V[a2]) / 3, cy = (V[a0 + 1] + V[a1 + 1] + V[a2 + 1]) / 3; if (cx > 0.17 && cy > 0.99 && cy < 1.5) col = cc[7]; }
      for (var k = 0; k < 3; k++) {
        var vi = F[f * 3 + k], o = (f * 3 + k) * 3, w = M.w[vi];
        pos[o] = V[vi * 3]; pos[o + 1] = V[vi * 3 + 1]; pos[o + 2] = V[vi * 3 + 2];
        vc[o] = col[0]; vc[o + 1] = col[1]; vc[o + 2] = col[2];
        vw.push(w[0] === w[1] ? [[w[0], 1]] : [[w[0], w[2]], [w[1], 1 - w[2]]]);
      }
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.computeVertexNormals();
    p.push({ g: g, c: '#fff', b: 0, vc: vc, vw: vw });
  }
  function geoFor(o) {
    var key = JSON.stringify(o);
    if (gCache[key]) return gCache[key];
    var sk = o.skin, sh = o.shirt, pa = o.pants, hr = o.hair, sho = o.shoes || '#1a1a1a', p = [];
    CB = BODY[o.body] || BODY.normal;
    // مفاصل: [ارتفاع المفصل، العضمة التانية، مدى المزج]
    var WAIST = [1.04, 1, 0.07], NECK = [1.555, 1, 0.05];
    // الجسم كله ميش واحد متصل (زي الموديل المرجعي): الدراعات والرجلين والراس طالعين من نفس القطعة
    baseBody(p, o.body || 'normal', [sk, sh, pa, sho, o.longSleeve ? sh : sh, '#211c18', o.longSleeve ? sh : sk, o.longSleeve ? sh : null]);
    if (o.vest) L(p, o.vest, 1, [[1.05, 0.176, 0.12], [1.2, 0.19, 0.13, 0.01], [1.3, 0.218, 0.145, 0.026], [1.4, 0.242, 0.142, 0.016]], 0, 6, [[1.05, 0, 0.06]]);
    var hs = o.hairStyle || 'short';
    if (hs === 'short' || hs === 'side') {
      L(p, hr, 2, [[1.79, 0.102, 0.115, -0.01], [1.85, 0.096, 0.11, -0.008], [1.9, 0.073, 0.086, -0.012], [1.937, 0.027, 0.036, -0.012]]);
      L(p, hr, 2, [[1.7, 0.08, 0.04, -0.075], [1.79, 0.093, 0.05, -0.068]], 0, 6);
      if (hs === 'side') p.push(P(new THREE.BoxGeometry(1, 1, 1), hr, 0.03, 1.875, 0.085, 0.15, 0.04, 0.06, 0.25, 0, -0.25, 2));
    } else if (hs === 'buzz') {
      L(p, hr, 2, [[1.8, 0.1, 0.112, -0.008], [1.86, 0.094, 0.108, -0.006], [1.91, 0.07, 0.083, -0.01], [1.934, 0.026, 0.034, -0.012]]);
    } else if (hs === 'curly') {
      L(p, hr, 2, [[1.76, 0.112, 0.124, -0.015], [1.84, 0.125, 0.135, -0.01], [1.92, 0.105, 0.115, -0.012], [1.97, 0.05, 0.06, -0.012]], 0, 9);
      L(p, hr, 2, [[1.66, 0.09, 0.05, -0.08], [1.78, 0.115, 0.07, -0.07]], 0, 7);
    } else if (hs === 'long') {
      L(p, hr, 2, [[1.79, 0.104, 0.117, -0.01], [1.85, 0.098, 0.112, -0.008], [1.9, 0.074, 0.087, -0.012], [1.94, 0.028, 0.037, -0.012]]);
      L(p, hr, 2, [[1.52, 0.09, 0.04, -0.085], [1.62, 0.1, 0.05, -0.08], [1.8, 0.106, 0.07, -0.06]], 0, 7);
    }
    // الحواجب
    var bw = o.brows === 'thick' ? 0.024 : o.brows === 'thin' ? 0.011 : 0;
    if (bw) { p.push(P(new THREE.BoxGeometry(1, 1, 1), o.browC || hr, 0.04, 1.795, 0.11, 0.045, bw, 0.014, 0, 0, -0.12, 2)); p.push(P(new THREE.BoxGeometry(1, 1, 1), o.browC || hr, -0.04, 1.795, 0.11, 0.045, bw, 0.014, 0, 0, 0.12, 2)); }
    p.push(P(taper([0.018, 0.021], [0.011, 0.011], 0.055, 4), sk, 0, 1.74, 0.122, 1, 1, 1, 0.35, 0, 0, 2));
    // عينين: أبيض وسواد، وودان وشفايف
    [0.04, -0.04].forEach(function (ex) {
      p.push(P(SPHs, '#f3efe6', ex, 1.772, 0.1, 0.034, 0.02, 0.02, 0, 0, 0, 2));
      p.push(P(SPHs, '#1a1410', ex, 1.772, 0.111, 0.016, 0.016, 0.008, 0, 0, 0, 2));
      p.push(P(SPHs, sk, ex * 2.45, 1.765, -0.005, 0.022, 0.05, 0.034, 0, 0, 0, 2));
    });
    p.push(P(SPHs, '#8a4b3c', 0, 1.687, 0.104, 0.042, 0.011, 0.014, 0, 0, 0, 2));
    if (o.mustache) p.push(P(new THREE.BoxGeometry(1, 1, 1), hr, 0, 1.708, 0.112, 0.078, 0.017, 0.02, 0, 0, 0, 2));
    if (o.beard === 'long') { L(p, o.beardC || '#3a3a3a', 2, [[1.5, 0.02, 0.025, 0.07], [1.54, 0.055, 0.05, 0.065], [1.6, 0.08, 0.075, 0.05], [1.66, 0.094, 0.1, 0.03], [1.72, 0.097, 0.104, 0.014]], 0, 8); }
    else if (o.beard === 'thin') { L(p, o.beardC || '#3a3a3a', 2, [[1.632, 0.05, 0.056, 0.05], [1.65, 0.076, 0.086, 0.03], [1.69, 0.091, 0.101, 0.016]]); }
    else if (o.beard === 'light') L(p, o.beardC || '#3a3a3a', 2, [[1.61, 0.04, 0.045, 0.045], [1.645, 0.07, 0.08, 0.03], [1.69, 0.088, 0.1, 0.016]]);
    else if (o.beard) L(p, o.beardC || '#3a3a3a', 2, [[1.6, 0.047, 0.051, 0.042], [1.645, 0.074, 0.084, 0.028], [1.72, 0.09, 0.1, 0.012]]);
    if (o.cap) { L(p, o.cap, 2, [[1.83, 0.096, 0.108, -0.006], [1.89, 0.088, 0.1, -0.008], [1.94, 0.05, 0.06, -0.01]]); p.push(P(new THREE.BoxGeometry(1, 1, 1), o.cap, 0, 1.845, 0.15, 0.16, 0.018, 0.12, 0.1, 0, 0, 2)); }
    if (o.hat) L(p, o.hat, 2, [[1.82, 0.098, 0.108], [1.95, 0.094, 0.102]], 0, 8);
    [1, -1].forEach(function (s, i) {
      var sb = i ? 5 : 3, eb = i ? 6 : 4, tb = i ? 10 : 8, kb = i ? 11 : 9, x = s * 0.25 * CB.ax, ac = o.longSleeve ? sh : sk;
    });
    if (o.robe) L(p, sh, 0, [[1.04, 0.172, 0.117], [0.7, 0.23, 0.165], [0.35, 0.27, 0.195], [0.1, 0.29, 0.21]], 0, 9);
    return (gCache[key] = bake(p, true));
  }
  var SKINS = ['#c68a5c', '#a8714a', '#d9a07a', '#8a5a3a', '#b07a50'];
  A.makeModel = function (o) {
    o = Object.assign({ skin: G.pick(SKINS), shirt: '#3d6fb6', pants: '#2b2b33', hair: '#1b1410' }, o || {});
    Object.keys(o).forEach(function (k) { if (o[k] === undefined || o[k] === '') delete o[k]; });
    if (!G.charMat) G.charMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    var B = function (x, y, z, parent) { var b = new THREE.Bone(); b.position.set(x, y, z); if (parent) parent.add(b); return b; };
    var hips = B(0, 0.95, 0), chest = B(0, 0.2, 0, hips), head = B(0, 0.47, 0, chest);
    var ax = A.armX(o.body), shL = B(ax, 0.33, 0, chest), elL = B(0, -0.27, 0, shL), shR = B(-ax, 0.33, 0, chest), elR = B(0, -0.27, 0, shR), hand = B(0, -0.28, 0.01, elR);
    var thL = B(0.1, -0.02, 0, hips), knL = B(0, -0.4, 0, thL), thR = B(-0.1, -0.02, 0, hips), knR = B(0, -0.4, 0, thR);
    var bones = [hips, chest, head, shL, elL, shR, elR, hand, thL, knL, thR, knR];
    var mesh = new THREE.SkinnedMesh(geoFor(o), G.charMat);
    mesh.add(hips); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
    mesh.castShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.8);
    var root = new THREE.Group(), body = new THREE.Group(); body.add(mesh); root.add(body); if (o.scale) body.scale.setScalar(o.scale);
    root.userData = { b: { hips: hips, chest: chest, head: head, shL: shL, elL: elL, shR: shR, elR: elR, hand: hand, thL: thL, knL: knL, thR: thR, knR: knR }, body: body, mesh: mesh, hand: hand, weapon: null, wType: 'fist', phase: Math.random() * 6, t: Math.random() * 9 };
    return root;
  };
  A.setWeapon = function (model, type) {
    var u = model.userData;
    if (u.wType === type && (u.weapon || type === 'fist')) return;
    if (u.weapon) { u.hand.remove(u.weapon); u.weapon = null; }
    u.wType = type;
    if (type && type !== 'fist') { u.weapon = A.weaponModel(type); if (u.weapon) { if (G.WEAP[type] && G.WEAP[type].gun) { u.weapon.rotation.x = Math.PI / 2; u.weapon.position.set(0, -0.02, 0.03); } u.hand.add(u.weapon); } }
  };

  // ---------- الحركة (مشي، جري، وقفة، ضرب، قعدة، موت) ----------
  // st: { speed, atk (0..1 تقدم الضربة أو -1), seat (ارتفاع الكرسي أو null), dead (0..1), hurt, ride ('bike' للإيد قدام) }
  A.pose = function (model, st, dt) {
    var u = model.userData, b = u.b;
    u.t += dt;
    b.hips.position.y = 0.95; b.hips.rotation.set(0, 0, 0); b.chest.rotation.set(0, 0, 0); b.head.rotation.set(0, 0, 0);
    b.shL.rotation.set(0, 0, 0.08); b.shR.rotation.set(0, 0, -0.08); b.elL.rotation.set(-0.15, 0, 0); b.elR.rotation.set(-0.15, 0, 0);
    b.thL.rotation.set(0, 0, 0); b.thR.rotation.set(0, 0, 0); b.knL.rotation.set(0.05, 0, 0); b.knR.rotation.set(0.05, 0, 0);
    u.body.rotation.x = 0; u.body.position.y = 0;
    if (st.dead > 0) {
      var d = st.dead, e = d < 1 ? 1 - Math.pow(1 - d, 3) : 1;
      u.body.rotation.x = -Math.PI / 2 * e; u.body.position.y = 0.17 * e;
      b.shL.rotation.z = 0.08 + 1.3 * e; b.shR.rotation.z = -0.08 - 1.3 * e; b.thL.rotation.z = 0.25 * e; b.thR.rotation.z = -0.25 * e;
      b.knL.rotation.x = 0.3 * e; b.head.rotation.y = 0.5 * e;
      return;
    }
    if (st.seat != null) {
      b.hips.position.y = st.seat; b.thL.rotation.x = b.thR.rotation.x = -1.45; b.knL.rotation.x = b.knR.rotation.x = 1.45;
      if (st.ride) { b.shL.rotation.x = b.shR.rotation.x = -1.05; b.elL.rotation.x = b.elR.rotation.x = -0.35; b.chest.rotation.x = 0.18; b.head.rotation.x = -0.15; }
      else { b.shL.rotation.x = b.shR.rotation.x = -0.35; b.elL.rotation.x = b.elR.rotation.x = -0.9; b.chest.rotation.x = Math.sin(u.t * 1.7) * 0.02; }
      return;
    }
    // حركات جاهزة متحولة لعضمنا: وقفة، مشي، جري، نطة
    var sp = st.speed || 0;
    if (st.air && G.ANIMS) { clipPose(b, 'jump', Math.min(0.2 + (st.airT || 0) * 0.8, G.ANIMS.jump.d * 0.62), null, 0); b.hips.position.y = Math.min(b.hips.position.y, 0.95); }
    else if (sp > 0.25 && G.ANIMS) {
      var wr = G.clamp((sp - 3.6) / 2.4, 0, 1), D = G.lerp(2.3, 3.9, wr);
      u.ph = ((u.ph || 0) + (st.back ? -1 : 1) * dt * sp / D) % 1; if (u.ph < 0) u.ph += 1;
      clipPose(b, 'walk', u.ph * G.ANIMS.walk.d, 'run', wr, u.ph * G.ANIMS.run.d);
    } else if (G.ANIMS) clipPose(b, 'idle', (u.t * 0.9) % G.ANIMS.idle.d, null, 0);
    if (st.atk >= 0) {
      var k = st.atk, ty = st.atkType || 0, w, ek;
      if (ty === 1) { // ضربة راجعة من الشمال لليمين
        if (k < 0.3) { w = k / 0.3; b.shR.rotation.set(-1.5 * w, 0, 0.9 * w); b.elR.rotation.x = -1.2 * w; b.chest.rotation.y = -0.55 * w; }
        else { ek = 1 - Math.pow(1 - (k - 0.3) / 0.7, 2); b.shR.rotation.set(-1.5 + ek * 0.4, 0, 0.9 - ek * 2.0); b.elR.rotation.x = -1.2 + ek * 1.1; b.chest.rotation.y = -0.55 + ek * 1.05; }
        b.thR.rotation.x += -0.3; b.knR.rotation.x += 0.25; b.shL.rotation.set(-0.5, 0, 0.3); b.elL.rotation.x = -1;
      } else if (ty === 2) { // ضربة نازلة من فوق (الأقوى)
        if (k < 0.4) { w = k / 0.4; b.shR.rotation.set(-3.0 * w, 0, -0.15 * w); b.elR.rotation.x = -0.5 * w; b.chest.rotation.x = -0.15 * w; b.hips.position.y += 0.03 * w; b.shL.rotation.set(-2.6 * w, 0, 0.15); }
        else { ek = 1 - Math.pow(1 - (k - 0.4) / 0.6, 3); b.shR.rotation.set(-3.0 + ek * 2.6, 0, -0.15); b.elR.rotation.x = -0.5 + ek * 0.4; b.chest.rotation.x = -0.15 + ek * 0.55; b.hips.position.y -= 0.09 * ek; b.shL.rotation.set(-2.6 + ek * 2.2, 0, 0.15); b.thL.rotation.x = -0.55 * ek; b.knL.rotation.x = 0.7 * ek; b.knR.rotation.x = 0.45 * ek; }
      } else { // ضربة عادية من اليمين
        if (k < 0.35) { w = k / 0.35; b.shR.rotation.x = -2.5 * w; b.shR.rotation.z = -0.08 - 0.35 * w; b.chest.rotation.y = 0.45 * w; b.elR.rotation.x = -0.7 * w; }
        else { ek = 1 - Math.pow(1 - (k - 0.35) / 0.65, 2); b.shR.rotation.x = -2.5 + ek * 3.2; b.shR.rotation.z = -0.43 + ek * 0.3; b.chest.rotation.y = 0.45 - ek * 0.85; b.elR.rotation.x = -0.7 * (1 - ek); b.chest.rotation.x += 0.15 * ek; }
        b.thL.rotation.x += -0.25; b.knL.rotation.x += 0.2; b.shL.rotation.x = -0.4;
      }
    }
    if (st.handsUp) { b.shL.rotation.set(-2.85, 0, 0.35); b.shR.rotation.set(-2.85, 0, -0.35); b.elL.rotation.x = b.elR.rotation.x = -0.5; b.head.rotation.x = 0.15; }
    if (st.gun) {
      var two = st.gun === 'khartoush' || st.gun === 'ak';
      if (st.aim) {
        // تنشين: الدراع مفرود قدام على مستوى العين
        if (two) { b.shR.rotation.set(-1.35, 0, 0.35); b.elR.rotation.x = -0.35; b.shL.rotation.set(-1.25, 0, -0.7); b.elL.rotation.x = -0.25; b.chest.rotation.y = 0.25; }
        else { b.shR.rotation.set(-1.52, 0, 0.1); b.elR.rotation.x = 0; b.shL.rotation.set(-1.35, 0, -0.45); b.elL.rotation.x = -0.5; b.chest.rotation.y = 0.12; }
        b.head.rotation.x = 0.05;
      } else {
        // ماسك السلاح جنبه ومستعد
        if (two) { b.shR.rotation.set(-0.45, 0, 0.1); b.elR.rotation.x = -1.0; b.shL.rotation.set(-0.55, 0, -0.5); b.elL.rotation.x = -0.75; }
        else { b.shR.rotation.set(-0.35 + b.shR.rotation.x * 0.2, 0, -0.08); b.elR.rotation.x = -1.0; }
      }
    }
    if (st.reload) { b.shR.rotation.set(-0.55, 0, 0.15); b.elR.rotation.x = -1.35; b.shL.rotation.set(-0.95 + Math.sin(u.t * 9) * 0.15, 0, -0.35); b.elL.rotation.x = -1.5; b.chest.rotation.x += 0.12; b.head.rotation.x = 0.35; }
    if (st.land > 0) { var ld = Math.sin(st.land * Math.PI); b.hips.position.y -= 0.12 * ld; b.thL.rotation.x -= 0.45 * ld; b.thR.rotation.x -= 0.45 * ld; b.knL.rotation.x += 0.8 * ld; b.knR.rotation.x += 0.8 * ld; b.chest.rotation.x += 0.25 * ld; }
    if (st.hurt > 0) { b.chest.rotation.x -= 0.35 * st.hurt; b.head.rotation.x -= 0.3 * st.hurt; }
    blend(u, b, dt, st.atk >= 0 || st.dead > 0 ? 26 : 12);
  };
  // قراءة الحركة الجاهزة عند وقت معين (ومزج حركتين لو محتاج)
  var CB_ORDER = ['hips', 'chest', 'head', 'shL', 'elL', 'shR', 'elR', 'thL', 'knL', 'thR', 'knR'], qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qc = new THREE.Quaternion(), qd = new THREE.Quaternion();
  function sampleQ(c, t, bi, out) {
    t = ((t % c.d) + c.d) % c.d; var F = c.f, n = F.length, x = (t / c.d) * n, i0 = Math.floor(x) % n, i1 = (i0 + 1) % n, f = x - Math.floor(x), A = F[i0], B = F[i1], o = 1 + bi * 4;
    qc.set(A[o], A[o + 1], A[o + 2], A[o + 3]); qd.set(B[o], B[o + 1], B[o + 2], B[o + 3]); return out.copy(qc).slerp(qd, f);
  }
  function sampleY(c, t) { t = ((t % c.d) + c.d) % c.d; var F = c.f, n = F.length, x = (t / c.d) * n, i0 = Math.floor(x) % n, i1 = (i0 + 1) % n, f = x - Math.floor(x); return F[i0][0] + (F[i1][0] - F[i0][0]) * f; }
  function clipPose(b, n1, t1, n2, w, t2) {
    var A = G.ANIMS[n1], B2 = n2 ? G.ANIMS[n2] : null;
    for (var i = 0; i < CB_ORDER.length; i++) {
      sampleQ(A, t1, i, qa);
      if (B2 && w > 0) { sampleQ(B2, t2, i, qb); qa.slerp(qb, w); }
      b[CB_ORDER[i]].quaternion.copy(qa);
    }
    var y = sampleY(A, t1); if (B2 && w > 0) y = G.lerp(y, sampleY(B2, t2), w);
    b.hips.position.y = y;
  }
  // نعومة بين الحركات: كل عضمة بتروح لمكانها الجديد بالتدريج
  var BN = ['hips', 'chest', 'head', 'shL', 'elL', 'shR', 'elR', 'thL', 'knL', 'thR', 'knR'];
  function blend(u, b, dt, rate) {
    var P = u.prev, k = dt > 0 ? 1 - Math.exp(-dt * rate) : 1, i, r;
    if (!P) { P = u.prev = new Float32Array(BN.length * 3 + 1); k = 1; }
    for (i = 0; i < BN.length; i++) {
      r = b[BN[i]].rotation;
      r.x = P[i * 3] += (r.x - P[i * 3]) * k; r.y = P[i * 3 + 1] += (r.y - P[i * 3 + 1]) * k; r.z = P[i * 3 + 2] += (r.z - P[i * 3 + 2]) * k;
    }
    var n = BN.length * 3; if (!P[n]) P[n] = b.hips.position.y; b.hips.position.y = P[n] += (b.hips.position.y - P[n]) * k;
  }

  // ---------- شريط الصحة فوق الراس ----------
  var barBg = null, barMats = {};
  function barMat(c) { return barMats[c] || (barMats[c] = new THREE.SpriteMaterial({ color: c, depthTest: false, depthWrite: false })); }
  A.makeBar = function () {
    var g = new THREE.Group(); g.position.y = 2.25;
    var bg = new THREE.Sprite(barMat(0x1b1714)); bg.scale.set(0.95, 0.13, 1); bg.renderOrder = 10;
    var fg = new THREE.Sprite(barMat(0x5fd35a)); fg.scale.set(0.9, 0.08, 1); fg.renderOrder = 11;
    g.add(bg); g.add(fg); g.userData.fg = fg; g.visible = false; return g;
  };
  A.setBar = function (g, f) {
    f = G.clamp(f, 0.001, 1); var fg = g.userData.fg;
    fg.scale.x = 0.9 * f; fg.center.x = 0.5 / f;
    fg.material = barMat(f > 0.6 ? 0x5fd35a : f > 0.3 ? 0xf2c230 : 0xe8443a);
  };

  // ---------- شرارة الضربة ----------
  var fx = [], sparkMat = null;
  A.spark = function (x, y, z) {
    if (!sparkMat) { var c = document.createElement('canvas'); c.width = c.height = 64; var g = c.getContext('2d'), gr = g.createRadialGradient(32, 32, 2, 32, 32, 30); gr.addColorStop(0, 'rgba(255,255,230,1)'); gr.addColorStop(0.4, 'rgba(255,210,90,.8)'); gr.addColorStop(1, 'rgba(255,160,40,0)'); g.fillStyle = gr; g.fillRect(0, 0, 64, 64); sparkMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(c), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }); }
    var s = new THREE.Sprite(sparkMat.clone()); s.position.set(x, y, z); s.scale.set(0.3, 0.3, 1); G.scene.add(s); fx.push({ s: s, t: 0 });
  };
  A.popup = function (t, x, y, z) { A.spark(x, y, z); };
  A.updateFx = function (dt) {
    for (var i = fx.length - 1; i >= 0; i--) {
      var f = fx[i]; f.t += dt; var k = f.t / 0.25; f.s.scale.setScalar(0.3 + k * 0.9); f.s.material.opacity = 1 - k;
      if (k >= 1) { G.scene.remove(f.s); f.s.material.dispose(); fx.splice(i, 1); }
    }
  };

  // ---------- الكائن الحي ----------
  var UID = 0;
  function Actor(o) {
    this.kind = o.kind || 'resident'; this.name = o.name || ''; this.uid = ++UID; this.labelTxt = o.label || '';
    this.look = o.look || {};
    this.model = this.root = A.makeModel(this.look);
    this.root.position.set(o.x || 0, 0, o.z || 0);
    this.yaw = o.yaw || 0; this.root.rotation.y = this.yaw;
    this.hp = this.maxHp = o.hp || 100;
    this.speed = 0; this.atkT = -1; this.cd = 0; this.state = 'idle'; this.deadT = 0;
    this.weapon = o.weapon || 'fist'; this.dmgMul = o.dmgMul || 1;
    this.target = null; this.fleeT = 0; this.inVeh = null; this.r = 0.36; this.hurtT = 0; this.barT = 0;
    this.sit = o.sit == null ? null : o.sit;
    A.setWeapon(this.model, this.weapon);
    this.bar = A.makeBar(); this.root.add(this.bar);
    if (o.label) { this.lbl = A.label(o.label, o.labelColor); this.root.add(this.lbl); }
    if (o.showBar) { this.alwaysBar = true; this.bar.visible = true; A.setBar(this.bar, 1); if (this.lbl) this.lbl.position.y = 2.55; }
    G.scene.add(this.root); A.list.push(this);
  }
  A.Actor = Actor;
  Actor.prototype.remove = function () { G.scene.remove(this.root); var i = A.list.indexOf(this); if (i >= 0) A.list.splice(i, 1); };
  Actor.prototype.pos = function () { return this.root.position; };
  Actor.prototype.ko = function () { return this.state === 'dead'; };
  Actor.prototype.dead = function () { return this.state === 'dead'; };
  Actor.prototype.face = function (x, z, t) { this.yaw = G.angLerp(this.yaw, Math.atan2(x - this.root.position.x, z - this.root.position.z), t || 1); };
  Actor.prototype.move = function (dx, dz) { var p = this.root.position, r = G.world.collide(p.x + dx, p.z + dz, this.r); p.x = r.x; p.z = r.z; if (this !== G.player) p.y = G.world.groundAt(p.x, p.z); return r.hit; };
  Actor.prototype.setModel = function (look) {
    var old = this.model; this.look = look;
    var m = A.makeModel(look); m.position.copy(old.position); m.rotation.y = old.rotation.y;
    G.scene.remove(old); G.scene.add(m);
    if (this.bar) { old.remove(this.bar); m.add(this.bar); } if (this.lbl) { old.remove(this.lbl); m.add(this.lbl); }
    this.model = this.root = m; m.userData.wType = 'x'; A.setWeapon(m, this.weapon);
  };
  Actor.prototype.attack = function () {
    if (this.cd > 0 || this.dead() || this.inVeh) return false;
    var W = G.WEAP[this.weapon] || G.WEAP.fist;
    if (W.gun) return this.shoot(W);
    // كومبو: ٣ ضربات ورا بعض، التالتة أقوى ونازلة من فوق
    this.combo = this.kind === 'player' && G.time - (this.lastAtk || -9) < 0.85 && (this.combo || 0) < 2 ? (this.combo || 0) + 1 : 0; this.lastAtk = G.time;
    this.atkType = this.combo; this.atkDur = this.combo === 2 ? 0.46 : 0.34;
    this.cd = W.cd * (this.combo === 2 ? 1.25 : 0.85); this.atkT = 0; this.atkCount = (this.atkCount || 0) + 1; this.pendingHit = this.combo === 2 ? 0.24 : 0.12; G.audio.swing();
    if (this.kind === 'player') {
      // تثبيت على أقرب حد قدامك: بيلف ناحيته ويقرب خطوة
      var t = A.lockFor(this, 3.4); if (t) { var q = t.root.position, p = this.root.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.sqrt(dx * dx + dz * dz); this.yaw = Math.atan2(dx, dz); if (this.kind === 'player' && G.game.turnTo) G.game.turnTo(this.yaw); if (d > 1.25) this.lunge = { x: dx / d, z: dz / d, d: Math.min(d - 1.1, 1.2) }; }
    }
    return true;
  };
  // ضرب نار: بيختار أقرب هدف قدامه ومفيش حيطة بينهم
  Actor.prototype.shoot = function (W) {
    if (this.kind === 'player') {
      if (this.reloadT > 0) return false;
      if (G.isRifai()) { var rm = G.S.mag || (G.S.mag = {}), ra = G.S.ammo || (G.S.ammo = {}); rm[this.weapon] = W.mag || 30; ra[this.weapon] = 999; }
      var am = G.S.ammo || (G.S.ammo = {}), mg = G.S.mag || (G.S.mag = {}), k = this.weapon;
      if (!(mg[k] > 0)) { if (!A.reload(this)) { this.cd = 0.4; G.ui.toast('خلصت الطلقات! اشتري من المخزن السري'); G.audio.click(); } return false; }
      if (!G.isRifai()) { mg[k]--; if (!mg[k] && am[k] > 0) A.reload(this); }
    }
    this.cd = W.cd; this.aimT = 0.6; this.atkCount = (this.atkCount || 0) + 1;
    var self = this, p = this.root.position, best = null, bd = 1e9;
    if (self.arena) {
      var at = self.foeT; if (at && !at.dead() && G.dist2(at.root.position.x, at.root.position.z, p.x, p.z) <= W.range && A.clearLine(p.x, p.z, at.root.position.x, at.root.position.z)) best = at;
    } else if (self.hunt || self.mob) {
      var ht = self.hunt || self.mob.t; if (ht && !ht.dead() && G.dist2(ht.root.position.x, ht.root.position.z, p.x, p.z) <= W.range && A.clearLine(p.x, p.z, ht.root.position.x, ht.root.position.z)) best = ht;
    } else if (self.kind === 'guard') {
      var gt = self.target; if (gt && !gt.dead() && G.dist2(gt.root.position.x, gt.root.position.z, p.x, p.z) <= W.range && A.clearLine(p.x, p.z, gt.root.position.x, gt.root.position.z)) best = gt;
    } else A.list.forEach(function (t) {
      if (t === self || t.dead() || t.inVeh || (t.kind === 'friend' && !t.youth) || t.kind === 'sitter' || t.kind === 'kid' || t.kind === 'guard') return;
      if (self.kind !== 'player' && t.kind !== 'player') return;
      var q = t.root.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > W.range || d < 0.01) return;
      var c = (dx * Math.sin(self.yaw) + dz * Math.cos(self.yaw)) / d; if (c < W.cone - 0.25) return;
      if (!A.clearLine(p.x, p.z, q.x, q.z)) return;
      var score = d * (2 - c); if (score < bd) { bd = score; best = t; }
    });
    // تنشين حقيقي: الطلقة رايحة مكان علامة النيشان (مع رعشة بسيطة)، والراس ضربتها أقوى
    if (self.kind === 'player' && this.aiming && G.game.aimShot && !this.inVeh) {
      var R = G.game.aimShot(W), bt = R.t;
      self.yaw = Math.atan2(R.x - p.x, R.z - p.z);
      var afx = Math.sin(self.yaw), afz = Math.cos(self.yaw), mx = p.x + afx * 0.6 - afz * 0.2, mz = p.z + afz * 0.6 + afx * 0.2;
      G.audio.bang(W.dmg > 50); A.flash(mx, 1.42, mz);
      A.tracer(mx, mz, R.x, R.z, 1.45, R.y);
      if (!bt) A.spark(R.x, Math.max(0.05, R.y), R.z);
      else {
        var ad = G.dist2(p.x, p.z, R.x, R.z), afall = W.dmg > 50 ? G.clamp(1.3 - ad / W.range, 0.35, 1) : 1, agd = W.dmg * afall * self.dmgMul * (R.head ? 1.8 : 1);
        A.spark(R.x, R.y, R.z); bt.takeHit(agd, afx, afz, self);
        A.dmgNum(R.x, R.y + 0.5, R.z, agd, R.head);
        G.ui.hitMark && G.ui.hitMark(bt.dead() ? 'kill' : R.head ? 'head' : 'body');
      }
      G.fx.shake(W.dmg > 50 ? 0.12 : 0.04); G.fx.recoil(W.dmg > 50 ? 0.02 : W.auto ? 0.0018 : 0.006); G.game.vmKick && G.game.vmKick(W.dmg > 50 ? 0.09 : 0.04);
      if (G.net) G.net.tryHit(p, afx, afz, W); G.game.crime(1, 'ضرب نار في الشارع!', 0.25);
      return true;
    }
    if (best) self.yaw = Math.atan2(best.root.position.x - p.x, best.root.position.z - p.z);
    // الرشاش وإنت ماشي أو من غير تنشين بيتفرّق شوية
    if (self.kind === 'player' && W.auto && (!this.aiming || this.speed > 0.5) && best && Math.random() < 0.3) best = null, self.yaw += G.rand(-0.06, 0.06);
    var fx = Math.sin(self.yaw), fz = Math.cos(self.yaw), hx = p.x + fx * 0.6 - fz * 0.2, hz = p.z + fz * 0.6 + fx * 0.2;
    G.audio.bang(W.dmg > 50); A.spark(hx, 1.45, hz);
    var ex = best ? best.root.position.x : p.x + fx * W.range, ez = best ? best.root.position.z : p.z + fz * W.range;
    if (!best) { var steps = Math.ceil(W.range / 0.8); for (var si = 1; si <= steps; si++) { var tx = p.x + fx * si * 0.8, tz = p.z + fz * si * 0.8; if (G.world.inside(tx, tz)) { ex = tx; ez = tz; A.spark(tx, 1.3, tz); break; } } }
    A.tracer(hx, hz, ex, ez);
    if (best) { var dd = G.dist2(p.x, p.z, ex, ez), fall = W.dmg > 50 ? G.clamp(1.3 - dd / W.range, 0.35, 1) : 1, gd = W.dmg * fall * self.dmgMul; best.takeHit(gd, fx, fz, self); if (self.kind === 'player') { A.dmgNum(ex, 2.1, ez, gd, gd > 50); G.ui.hitMark && G.ui.hitMark(best.dead() ? 'kill' : 'body'); } }
    A.flash(hx, 1.42, hz);
    if (self.kind === 'player') G.fx.shake(W.dmg > 50 ? 0.16 : 0.07), G.fx.recoil(W.dmg > 50 ? 0.06 : 0.025);
    if (this.kind === 'player') { if (G.net) G.net.tryHit(p, fx, fz, W); G.game.crime(1, 'ضرب نار في الشارع!', 0.25); }
    return true;
  };
  A.clearLine = function (x0, z0, x1, z1) {
    var d = G.dist2(x0, z0, x1, z1), n = Math.ceil(d / 0.8);
    for (var i = 1; i < n; i++) { var t = i / n; if (G.world.inside(x0 + (x1 - x0) * t, z0 + (z1 - z0) * t)) return false; }
    return true;
  };
  var tracers = [];
  A.tracer = function (x0, z0, x1, z1, y0, y1) {
    var g = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(x0, y0 == null ? 1.45 : y0, z0), new THREE.Vector3(x1, y1 == null ? 1.3 : y1, z1)]);
    var l = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0xffe08a, transparent: true })); G.scene.add(l); tracers.push({ l: l, t: 0 });
  };
  A.updateTracers = function (dt) { for (var i = tracers.length - 1; i >= 0; i--) { var t = tracers[i]; t.t += dt; t.l.material.opacity = 1 - t.t / 0.12; if (t.t > 0.12) { G.scene.remove(t.l); t.l.geometry.dispose(); tracers.splice(i, 1); } } };
  Actor.prototype.resolveHit = function () {
    var W = G.WEAP[this.weapon] || G.WEAP.fist, self = this, p = this.root.position, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    A.list.forEach(function (t) {
      if (t === self || t.dead() || t.inVeh || (t.kind === 'friend' && !t.youth) || t.kind === 'sitter' || t.kind === 'kid') return;
      if (self.kind === 'guard') { if (t !== self.target) return; }
      else if (self.hunt) { if (t !== self.hunt) return; }
      else if (self.arena) { if (t !== self.foeT) return; }
      else if (self.mob) { if (t !== self.mob.t) return; }
      else if (self.kind !== 'player' && t.kind !== 'player') return;
      if (self.kind === 'player' && t.kind === 'guard') return;
      var q = t.root.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > W.range + 0.3 || d < 0.01 || (dx * fx + dz * fz) / d < 0.35) return;
      var fin = self.atkType === 2, dm = W.dmg * self.dmgMul * (fin ? 1.7 : self.atkType === 1 ? 1.15 : 1);
      t.takeHit(dm, dx / d, dz / d, self);
      if (fin && t.knock && self.kind === 'player') { t.knock.x *= 2.2; t.knock.z *= 2.2; t.knock.t = 0.22; }
      if (self.kind === 'player') { G.fx.hitStop(fin ? 0.09 : 0.05); G.fx.shake(fin ? 0.22 : 0.1); A.dmgNum(q.x, 2.1, q.z, dm, fin); }
    });
    if (this.kind === 'player' && G.net) G.net.tryHit(p, fx, fz, W);
  };
  Actor.prototype.takeHit = function (dmg, nx, nz, from) {
    if (this.dead()) return;
    // عريس الجنة: الشرطة متقدرش تأذيه
    if (this.kind === 'player' && G.S.career === 'groom' && from && from.kind === 'police' && !G.rifaiHunt) return;
    if (this.kind === 'player' && G.rifaiHunt && from && from.kind === 'police') dmg *= 4;
    if (this.kind === 'player' && from && from.root && from.kind !== 'police') { var L = this.attackers || (this.attackers = []); L = this.attackers = L.filter(function (x) { return x.a !== from; }); L.unshift({ a: from, t: G.time }); if (L.length > 5) L.pop(); }
    this.hp = Math.max(0, this.hp - dmg); G.audio.hit();
    var p = this.root.position; A.spark(p.x - nx * 0.3, 1.35, p.z - nz * 0.3);
    this.knock = { x: nx * 5, z: nz * 5, t: 0.15 }; this.hurtT = 0.25;
    if (this.bar && this.kind !== 'player') { this.bar.visible = true; this.barT = 5; A.setBar(this.bar, this.hp / this.maxHp); }
    if (this.kind === 'player' && from && from.root) { this.lastAttacker = from; this.lastAttackT = G.time; }
    if (from === G.player && this.youth && G.youth && !(G.fight && G.fight.on) && !G.isRifai()) G.youth.provoke(this.youth);
    // رفاعي: اللي يضربه أو يضربه هو.. الشارع كله ينزل فيه
    if (G.isRifai() && !(G.fight && G.fight.on)) {
      if (from === G.player && this.kind !== 'player' && this.kind !== 'guard' && !this.mob) A.rifaiMob(this, null);
      else if (this.kind === 'player' && from && from.root && from !== this && from.kind !== 'guard' && !from.mob) A.rifaiMob(from, null);
    }
    if (from === G.player && this.kind !== 'player' && this.kind !== 'guard' && this.carHitT !== G.time) A.callGang(this, null);
    if (this.onHit) this.onHit(from);
    if (this.hp <= 0) this.die(from);
  };
  Actor.prototype.die = function (from) {
    this.state = 'dead'; this.deadT = 0; this.hp = 0; this.sit = null;
    if (this.bar && !this.alwaysBar) this.bar.visible = false; if (this.bar && this.alwaysBar) A.setBar(this.bar, 0);
    if (this.onDie) this.onDie(from);
  };
  Actor.prototype.revive = function (hp) { this.state = 'idle'; this.deadT = 0; this.hp = hp || this.maxHp; this.model.position.y = 0; };
  Actor.prototype.animate = function (dt) {
    if (this.knock) { this.move(this.knock.x * dt, this.knock.z * dt); this.knock.t -= dt; if (this.knock.t <= 0) this.knock = null; }
    if (this.cd > 0) this.cd -= dt;
    if (this.pendingHit > 0) { this.pendingHit -= dt; if (this.pendingHit <= 0) this.resolveHit(); }
    this.root.rotation.y = this.yaw;
    if (this.barT > 0) { this.barT -= dt; if (this.barT <= 0 && !this.alwaysBar) this.bar.visible = false; }
    var st = { speed: this.speed, back: !!this.back, atk: -1, seat: null, dead: 0, hurt: 0, air: this.y > G.world.groundAt(this.root.position.x, this.root.position.z) + 0.05 };
    if (this.state === 'dead') { this.deadT += dt; st.dead = Math.min(1, this.deadT / 0.7); }
    else {
      if (this.atkT >= 0) { this.atkT += dt / (this.atkDur || 0.35); if (this.atkT >= 1) this.atkT = -1; else { st.atk = this.atkT; st.atkType = this.atkType || 0; } }
      if (this.lunge) { var lm = Math.min(this.lunge.d, dt * 7); this.move(this.lunge.x * lm, this.lunge.z * lm); this.lunge.d -= lm; if (this.lunge.d <= 0.01) this.lunge = null; }
      if (this.hurtT > 0) { this.hurtT -= dt; st.hurt = this.hurtT / 0.25; }
      var GW = G.WEAP[this.weapon]; if (GW && GW.gun && !this.inVeh) st.gun = this.weapon;
      if (this.aimT > 0) this.aimT -= dt;
      st.aim = this.aimT > 0 || !!this.aiming; if (this.heldT > 0) st.handsUp = true;
      if (this.reloadT > 0) { st.reload = true; st.aim = false; }
      if (this.landT > 0) { this.landT -= dt; st.land = Math.max(0, this.landT / 0.22); }
      if (st.air) { this.airT = (this.airT || 0) + dt; st.airT = this.airT; } else this.airT = 0;
      if (this.inVeh) { st.seat = this.seatH; st.ride = this.inVeh.T.ride; st.speed = 0; }
      else if (this.sit != null) st.seat = this.sit;
    }
    A.pose(this.model, st, dt);
  };

  // تعمير السلاح: من الطلقات اللي معاك للخزنة
  A.reload = function (P) {
    var k = P.weapon, W = G.WEAP[k]; if (!W || !W.gun || P.reloadT > 0) return false;
    var am = G.S.ammo || (G.S.ammo = {}), mg = G.S.mag || (G.S.mag = {}), need = (W.mag || W.ammo) - (mg[k] || 0);
    if (need <= 0 || !(am[k] > 0)) return false;
    P.reloadT = W.reload || 1.3; P.reloadW = k; G.audio.click();
    return true;
  };
  A.updateReload = function (P, dt) {
    if (!(P.reloadT > 0)) return;
    if (P.weapon !== P.reloadW) { P.reloadT = 0; return; }
    P.reloadT -= dt; if (P.reloadT > 0) return;
    var k = P.weapon, W = G.WEAP[k], am = G.S.ammo, mg = G.S.mag, take = Math.min((W.mag || W.ammo) - (mg[k] || 0), am[k] || 0);
    mg[k] = (mg[k] || 0) + take; am[k] -= take; G.audio.click();
  };
  // ---------- القتال: تثبيت الهدف، أرقام الضرب، وميض الطلقة ----------
  function hostileTo(a) { return !a.dead() && !a.inVeh && (a.kind !== 'friend' || a.youth) && a.kind !== 'sitter' && a.kind !== 'kid' && a.kind !== 'guard' && a.kind !== 'player'; }
  A.lockFor = function (self, range) {
    var p = self.root.position, fx = Math.sin(self.yaw), fz = Math.cos(self.yaw), best = null, bs = 1e9;
    A.list.forEach(function (t) {
      if (t === self || !hostileTo(t)) return;
      var q = t.root.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.sqrt(dx * dx + dz * dz); if (d > range || d < 0.01) return;
      var c = (dx * fx + dz * fz) / d; if (c < -0.2) return;
      var pri = (t.aggro || t.arena || (t.kind === 'police' && t.chase) || G.player.lastAttacker === t) ? 0.6 : 1, sc = d * (2 - c) * pri;
      if (sc < bs) { bs = sc; best = t; }
    });
    return best;
  };
  var ring = null;
  A.updateLock = function (P) {
    if (!ring) { ring = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.55, 24), new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide })); ring.rotation.x = -Math.PI / 2; ring.renderOrder = 3; G.scene.add(ring); }
    var W = G.WEAP[P.weapon] || G.WEAP.fist, t = null;
    if (!P.inVeh && !P.dead() && !W.gun) { t = A.lockFor(P, 4); if (t && !(t.aggro || t.arena || (t.kind === 'police' && t.chase) || P.lastAttacker === t)) t = null; }
    ring.visible = !!t; if (t) { var q = t.root.position; ring.position.set(q.x, q.y + 0.05, q.z); var sc = 1 + Math.sin(G.time * 8) * 0.06; ring.scale.set(sc, sc, sc); }
  };
  var nums = [];
  A.dmgNum = function (x, y, z, n, big) {
    var c = document.createElement('canvas'); c.width = 128; c.height = 64; var g = c.getContext('2d');
    g.font = (big ? '900 46px' : '800 36px') + ' Readex, Cairo, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.lineWidth = 7; g.strokeStyle = '#1b1410';
    var txt = String(Math.round(n)); g.strokeText(txt, 64, 34); g.fillStyle = big ? '#ffcc29' : '#fff'; g.fillText(txt, 64, 34);
    var t = new THREE.CanvasTexture(c), s = new THREE.Sprite(new THREE.SpriteMaterial({ map: t, depthTest: false, transparent: true }));
    s.position.set(x + G.rand(-0.3, 0.3), y, z + G.rand(-0.3, 0.3)); s.scale.set(big ? 1.1 : 0.85, big ? 0.55 : 0.42, 1); s.renderOrder = 5; G.scene.add(s);
    nums.push({ s: s, t: 0 }); if (nums.length > 10) { var o = nums.shift(); G.scene.remove(o.s); o.s.material.map.dispose(); o.s.material.dispose(); }
  };
  var flashes = [], flashMat = null;
  A.flash = function (x, y, z) {
    if (!flashMat) flashMat = new THREE.SpriteMaterial({ color: 0xffd36a, blending: THREE.AdditiveBlending, transparent: true, depthWrite: false });
    var s = new THREE.Sprite(flashMat); s.position.set(x, y, z); s.scale.set(0.55, 0.55, 1); G.scene.add(s); flashes.push({ s: s, t: 0 });
  };
  A.updateCombatFx = function (dt) {
    for (var i = nums.length - 1; i >= 0; i--) { var o = nums[i]; o.t += dt; o.s.position.y += dt * 1.2; o.s.material.opacity = 1 - Math.max(0, o.t - 0.45) / 0.35; if (o.t > 0.8) { G.scene.remove(o.s); o.s.material.map.dispose(); o.s.material.dispose(); nums.splice(i, 1); } }
    for (var j = flashes.length - 1; j >= 0; j--) { var f = flashes[j]; f.t += dt; if (f.t > 0.06) { G.scene.remove(f.s); flashes.splice(j, 1); } }
  };

  // اسم فوق الراس
  var labelCache = {};
  A.label = function (txt, color) {
    txt = G.T(txt);
    var k = txt + (color || '');
    if (!labelCache[k]) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 64; var x = c.getContext('2d');
      x.fillStyle = 'rgba(27,23,20,.75)'; x.beginPath(); if (x.roundRect) x.roundRect(20, 8, 216, 48, 14); else x.rect(20, 8, 216, 48); x.fill();
      x.fillStyle = color || '#ffcc29'; x.font = 'bold 32px Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl'; x.fillText(txt, 128, 34);
      var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; labelCache[k] = t;
    }
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelCache[k], transparent: true }));
    s.scale.set(1.5, 0.375, 1); s.position.y = 2.3; return s;
  };

  // ---------- أماكن المشي ----------
  A.sidewalkPoint = function (near, rad) {
    var W = G.world;
    for (var n = 0; n < 30; n++) {
      var r = G.pick(W.roads), p = G.pick(r.smp), side = Math.random() < 0.5 ? 1 : -1, off = r.type === 'alley' ? r.w / 2 - 0.7 : r.w / 2 + 1.1;
      var x = p.x + p.tz * side * off, z = p.z - p.tx * side * off;
      if (near && G.dist2(x, z, near.x, near.z) > (rad || 40)) continue;
      if (Math.abs(x) < W.LIM - 3 && Math.abs(z) < W.LIM - 3 && !W.inside(x, z, 0.5) && G.dist2(x, z, 0, 0) > 10) return { x: x, z: z };
    }
    return { x: 12, z: -10 };
  };

  var RES_LOOKS = [
    { shirt: '#e9e2d0', robe: true, mustache: true, hat: '#f2f0ea', longSleeve: true }, { shirt: '#6e4b8b', pants: '#333' }, { shirt: '#2f6b3a', pants: '#4b3b2b', cap: '#c8442e' },
    { shirt: '#3a3a3a', robe: true, longSleeve: true, hair: '#2a1f18' }, { shirt: '#c95b2e', pants: '#2b2b33', mustache: true }, { shirt: '#6b8fa8', pants: '#1b2340' },
    { shirt: '#8a6a4a', robe: true, beard: true, hat: '#e8e2cf', longSleeve: true }, { shirt: '#e9c46a', pants: '#2b3f6b', hair: '#2a1a10' }, { shirt: '#b3261e', vest: '#222', pants: '#222' },
    { shirt: '#2d4a7a', robe: true, longSleeve: true, hair: '#111', beard: true, beardC: '#666' }
  ];
  A.spawnResident = function (near) {
    var p = A.sidewalkPoint(near, 70);
    var a = new Actor({ kind: 'resident', x: p.x, z: p.z, look: G.pick(RES_LOOKS), hp: 60 });
    a.target = A.sidewalkPoint(a.root.position, 35);
    a.onHit = function (from) { this.fleeT = 8; this.giveT = 0; this.heldT = 0; if (this.carHitT === G.time) return; if (from === G.player && G.S.wantedLv === 0) G.game.crime(1, 'ضربت حد من أهل المنطقة'); };
    a.onDie = function (from) { if (from === G.player && this.carHitT !== G.time) { G.game.crime(2, 'قتلت واحد من أهل المنطقة!', 0.35); G.S.rep = Math.max(0, G.S.rep - 2); } };
    return a;
  };
  A.spawnPolice = function (x, z, chase) {
    var a = new Actor({ kind: 'police', x: x, z: z, hp: 110, weapon: 'shoma', dmgMul: 0.3, look: { shirt: '#f2f0ea', pants: '#1b2340', cap: '#1b2340', mustache: true, shoes: '#111' } });
    a.chase = !!chase; a.patrol = { x: x, z: z };
    a.onHit = function (from) { if (from === G.player && this.carHitT !== G.time) G.game.crime(1, 'ضربت عسكري!'); };
    a.onDie = function (from) { if (from === G.player && this.carHitT !== G.time) G.game.crime(2, 'قتلت عسكري!'); };
    return a;
  };
  A.spawnGang = function (x, z, boss, name) {
    var a = new Actor({
      kind: 'gang', x: x, z: z, hp: boss ? 220 : 90, weapon: boss ? 'sanga' : G.pick(['khashaba', 'matwa', 'shoma', 'fist']), dmgMul: boss ? 0.6 : 0.4,
      look: boss ? { shirt: '#111', pants: '#111', beard: true, hair: '#000', vest: '#5a1f1f' } : { shirt: G.pick(['#5a1f1f', '#2d2d2d', '#3b2a4f', '#4a3a20']), pants: '#1c1c1c', cap: G.pick(['#111', '', '#5a1f1f']) },
      label: name || (boss ? 'الشبح' : ''), labelColor: '#ff7a5c', showBar: !!boss || !!name
    });
    a.aggro = true; return a;
  };

  // ---------- الذكاء ----------
  A.update = function (dt) {
    var P = G.player, pp = P.root.position, Wl = G.S.wantedLv, pv = P.inVeh, cull = G.Q[G.qualityLevel()].far * 0.55;
    for (var i = A.list.length - 1; i >= 0; i--) {
      var a = A.list[i]; if (a === P) continue;
      var p = a.root.position, dpx = pp.x - p.x, dpz = pp.z - p.z, dp = Math.sqrt(dpx * dpx + dpz * dpz);
      a.root.visible = dp < cull || (a.kind === 'friend' && dp < 70) || a.alwaysBar;
      if (a.dead()) {
        a.animate(dt);
        if ((a.kind === 'resident' || a.kind === 'police' || a.kind === 'guard') && a.deadT > 14) { a.root.position.y -= dt * 0.4; if (a.deadT > 17) { a.remove(); if (a.kind === 'resident') A.spawnResident(pp); } }
        continue;
      }
      if (dp > 110 && a.kind === 'resident') { a.remove(); A.spawnResident(pp); continue; }
      a.speed = 0;
      if (a.kind === 'resident' && a.mob) {
        // الناس قالبة على اللي مد إيده على رفاعي
        var mb = a.mob, mt = mb.t, mpos = null;
        if (mt) { if (!mt.dead() && mt.root.parent) mpos = mt.root.position; }
        else if (mb.id && G.net && G.net.posOf) mpos = G.net.posOf(mb.id);
        if (!mpos || G.time - mb.T > 45) { a.mob = null; a.fleeT = 0; a.target = A.sidewalkPoint(p, 35); }
        else {
          var mx = mpos.x - p.x, mz = mpos.z - p.z, md = Math.sqrt(mx * mx + mz * mz);
          a.yaw = G.angLerp(a.yaw, Math.atan2(mx, mz), dt * 8);
          if (md > 1.4) a.speed = 6.4;
          if (md < 1.9 && Math.random() < dt * 2.2) { var mW = G.WEAP[a.weapon] || G.WEAP.fist; if (a.attack() && !mt && mb.id) G.net.followerHit(mb.id, mW.dmg, p); }
          if (md > 90) a.root.position.set(mpos.x + G.rand(-12, 12), 0, mpos.z + G.rand(-12, 12));
        }
      } else if (a.kind === 'resident' && a.cowerT > 0) {
        // اللي الناس نازلة فيه: متكتّف مكانه
        a.cowerT -= dt; a.model.rotation.z = Math.sin(G.time * 30) * 0.03; if (a.cowerT <= 0) a.model.rotation.z = 0;
      } else if (a.kind === 'resident') {
        if (a.heldT > 0) { a.heldT -= dt; a.face(pp.x, pp.z, dt * 6); a.model.rotation.z = Math.sin(G.time * 45) * 0.035; if (a.heldT <= 0) { a.model.rotation.z = 0; a.giveT = 4; } }
        else if (a.giveT > 0) {
          // المواطن قلقان وجاي يدّيك الفلوس
          a.giveT -= dt; a.face(pp.x, pp.z, dt * 8);
          if (dp > 1.1 && a.giveT > 0) a.speed = 1.7;
          else { a.giveT = 0; a.mugged = true; a.fleeT = 9; G.game.mugPay(a); }
        }
        else if (a.fleeT > 0) { a.fleeT -= dt; a.yaw = G.angLerp(a.yaw, Math.atan2(-dpx, -dpz), dt * 6); a.speed = 5.5; }
        else {
          var tx = a.target.x - p.x, tz = a.target.z - p.z, td = Math.sqrt(tx * tx + tz * tz);
          if (td < 1.2) a.target = A.sidewalkPoint(p, 35);
          a.yaw = G.angLerp(a.yaw, Math.atan2(tx, tz), dt * 4); a.speed = 1.35;
          if (dp < 2.6 && !pv) { a.speed = 0; a.face(pp.x, pp.z, dt * 5); }
        }
      } else if (a.kind === 'police' && a.hunt) {
        // عسكري جاي على حد اتبلّغ عنه (أو على اللي قتل رفاعي.. ودول سريعين)
        var ht = a.hunt, hsp = a.fast ? 7.8 : 5.5;
        if (ht.dead() || !ht.root.parent) { a.huntDone = (a.huntDone || 0) + dt; if (a.huntDone > 12) { a.remove(); continue; } }
        else { var hq = ht.root.position, hdx = hq.x - p.x, hdz = hq.z - p.z, hdd = Math.sqrt(hdx * hdx + hdz * hdz); a.yaw = G.angLerp(a.yaw, Math.atan2(hdx, hdz), dt * 8); var hgun = G.WEAP[a.weapon] && G.WEAP[a.weapon].gun, hr = hgun ? 12 : 1.9, hsee = !hgun || A.clearLine(p.x, p.z, hq.x, hq.z); if (hdd > hr - 0.6 || !hsee) a.speed = hsp; if (hdd < hr && hsee && Math.random() < dt * (a.fast ? (hgun ? 1.6 : 4) : 2.5)) a.attack(); if (hdd > 60) { a.root.position.set(hq.x + 6, 0, hq.z + 6); } }
      } else if (a.kind === 'police') {
        if (Wl > 0 && (dp < 45 || a.chase)) {
          a.chase = true; a.yaw = G.angLerp(a.yaw, Math.atan2(dpx, dpz), dt * 8); a.speed = dp > 1.3 ? (G.rifaiHunt ? 7.6 : 4.8) : 0;
          if (dp < 1.8 && !P.dead() && Math.random() < dt * (G.rifaiHunt ? 3 : 0.8)) a.attack();
          if (G.rifaiHunt && dp > 70) a.root.position.set(pp.x + G.rand(-20, 20), 0, pp.z + G.rand(-20, 20));
        } else {
          a.chase = false;
          var hx = a.patrol.x - p.x, hz = a.patrol.z - p.z, hd = Math.sqrt(hx * hx + hz * hz);
          if (hd > 2) { a.yaw = G.angLerp(a.yaw, Math.atan2(hx, hz), dt * 4); a.speed = 1.5; } else if (dp < 4) a.face(pp.x, pp.z, dt * 4);
        }
      } else if (a.kind === 'gang' && a.bank) {
        // حراسة البنك: ثابتين مكانهم لحد ما الإنذار يضرب، وبعدها ضرب نار من بعيد
        if (a.aggro && !P.dead() && dp < 45) {
          var bsee = A.clearLine(p.x, p.z, pp.x, pp.z), bW = G.WEAP[a.weapon] || G.WEAP.pistol, brg = Math.min(bW.range - 2, 14);
          a.yaw = G.angLerp(a.yaw, Math.atan2(dpx, dpz), dt * 7);
          if (dp > brg || !bsee) a.speed = 3.6; else if (Math.random() < dt * (bW.dmg > 50 ? 0.5 : 0.9)) a.attack();
        } else if (a.post) {
          var bx = a.post.x - p.x, bz = a.post.z - p.z, bd3 = Math.sqrt(bx * bx + bz * bz);
          if (bd3 > 0.6) { a.yaw = G.angLerp(a.yaw, Math.atan2(bx, bz), dt * 5); a.speed = 2; } else if (dp < 8) a.face(pp.x, pp.z, dt * 3);
        }
      } else if (a.kind === 'gang' && a.arena) {
        // جولة في القفص: يضرب أقرب واحد مننا (إنت أو عصابتك أو حراستك)
        var bt = null, bd2 = 1e9;
        A.list.forEach(function (e) { if (e.dead() || !(e === P || e.kind === 'guard')) return; var d2 = G.dist2(e.root.position.x, e.root.position.z, p.x, p.z); if (d2 < bd2) { bd2 = d2; bt = e; } });
        a.foeT = bt;
        if (bt) { var eq = bt.root.position, egun = G.WEAP[a.weapon] && G.WEAP[a.weapon].gun, er = egun ? 10 : 1.9; a.yaw = G.angLerp(a.yaw, Math.atan2(eq.x - p.x, eq.z - p.z), dt * 8); if (bd2 > er - 0.5) a.speed = 3.6; if (bd2 < er && Math.random() < dt * (egun ? 0.45 : 0.9)) a.attack(); }
      } else if (a.kind === 'gang') {
        if (a.aggro && dp < 32 && !P.dead()) {
          a.yaw = G.angLerp(a.yaw, Math.atan2(dpx, dpz), dt * 7);
          if (dp > 1.5) a.speed = pv ? 5 : 3.8; else if (Math.random() < dt * 1.4) a.attack();
        }
      } else if (a.kind === 'guard' && a.role === 'gang') {
        // العصابة: جايين من كل حتة على اللي إنت ضربته
        if (a.leaving) {
          a.leaveT -= dt; a.yaw = G.angLerp(a.yaw, a.leaveYaw, dt * 4); a.speed = 4.5;
          if (a.leaveT <= 0 || (dp > 30 && !a.root.visible)) { a.remove(); continue; }
        } else {
          var gt = a.target, gpos = null, rid = null;
          if (gt && (gt.dead() || !gt.root.parent)) gt = a.target = null;
          if (gt) gpos = gt.root.position;
          else if (a.remoteId && G.net && G.net.posOf) { gpos = G.net.posOf(a.remoteId); rid = a.remoteId; if (!gpos) a.remoteId = null; }
          if (!gpos || G.time - a.calledT > 40) { a.leaving = true; a.leaveT = 9; a.leaveYaw = Math.atan2(-dpx, -dpz) + G.rand(-1, 1); a.target = null; a.remoteId = null; }
          else {
            var cdx = gpos.x - p.x, cdz = gpos.z - p.z, cd2 = Math.sqrt(cdx * cdx + cdz * cdz);
            a.yaw = G.angLerp(a.yaw, Math.atan2(cdx, cdz), dt * 8);
            var gw = G.WEAP[a.weapon] || G.WEAP.fist, reach = gw.gun ? 11 : 1.9, see = !gw.gun || A.clearLine(p.x, p.z, gpos.x, gpos.z);
            var slow = G.fight && G.fight.on;
            if (cd2 > reach - 0.5 || !see) a.speed = slow ? 4.2 : 6.8;
            if (cd2 < reach && see && Math.random() < dt * (slow ? (gw.gun ? 0.55 : 1.1) : rid ? 1.5 : gw.gun ? 1.6 : 4)) { if (a.attack() && rid) G.net.followerHit(rid, gw.dmg, p); }
            if (cd2 > 120) { a.root.position.set(gpos.x + G.rand(-15, 15), 0, gpos.z + G.rand(-15, 15)); }
          }
        }
      } else if (a.kind === 'guard') {
        // البودي جارد: يمشي وراك ويحميك من أي حد بيضايقك (مش بيضرب اللي إنت ضربته)
        var thr = null, la = P.lastAttacker;
        if (la && !la.dead() && G.time - P.lastAttackT < 12 && G.dist2(la.root.position.x, la.root.position.z, pp.x, pp.z) < 25) thr = la;
        if (!thr) A.list.some(function (e) { if (!e.dead() && ((e.kind === 'gang' && e.aggro) || (e.kind === 'police' && e.chase)) && G.dist2(e.root.position.x, e.root.position.z, pp.x, pp.z) < 14) { thr = e; return true; } return false; });
        a.target = thr;
        var foe = !thr && G.net && G.net.attacker ? G.net.attacker() : null;
        if (foe && !pv && G.dist2(foe.x, foe.z, pp.x, pp.z) < 60) {
          var fdx = foe.x - p.x, fdz = foe.z - p.z, fd = Math.sqrt(fdx * fdx + fdz * fdz), fW = G.WEAP[a.weapon] || G.WEAP.fist, reach = fW.gun ? 11 : 1.7;
          a.yaw = G.angLerp(a.yaw, Math.atan2(fdx, fdz), dt * 8);
          if (fd > reach - 0.3) a.speed = 7;
          if (fd < reach && Math.random() < dt * (fW.gun ? 0.8 : 1.5) && a.attack()) G.net.followerHit(foe.id, fW.dmg, p);
          if (a.speed > 0) a.move(Math.sin(a.yaw) * a.speed * dt, Math.cos(a.yaw) * a.speed * dt);
          a.animate(dt); continue;
        }
        if (pv) { a.root.visible = false; a.root.position.set(pp.x - Math.sin(pv.yaw) * 3, 0, pp.z - Math.cos(pv.yaw) * 3); continue; }
        if (thr) { var tq = thr.root.position, tdx = tq.x - p.x, tdz = tq.z - p.z, td2 = Math.sqrt(tdx * tdx + tdz * tdz), gun = G.WEAP[a.weapon] && G.WEAP[a.weapon].gun; a.yaw = G.angLerp(a.yaw, Math.atan2(tdx, tdz), dt * 8); if (td2 > (gun ? 12 : 1.4) || (gun && !A.clearLine(p.x, p.z, tq.x, tq.z))) a.speed = 7; if (td2 < (gun ? 12 : 1.9) && Math.random() < dt * (gun ? 1.5 : 4)) a.attack(); }
        else { var off = a.slot, fdd = a.followD || 2.2, fx2 = pp.x + Math.sin(P.yaw + Math.PI + off) * fdd, fz2 = pp.z + Math.cos(P.yaw + Math.PI + off) * fdd, gx = fx2 - p.x, gz = fz2 - p.z, gd = Math.sqrt(gx * gx + gz * gz); if (gd > 0.8) { a.yaw = G.angLerp(a.yaw, Math.atan2(gx, gz), dt * 6); a.speed = Math.min(6.5, gd * 1.5); } else a.face(pp.x + Math.sin(P.yaw) * 6, pp.z + Math.cos(P.yaw) * 6, dt * 3); if (dp > 40) { a.root.position.set(fx2, 0, fz2); } }
      } else if (a.kind === 'kid') {
        var bl = a.ball, bp = bl.mesh.position, bx = bp.x - p.x, bz = bp.z - p.z, bd = Math.sqrt(bx * bx + bz * bz);
        if (bd > 0.6) { a.yaw = G.angLerp(a.yaw, Math.atan2(bx, bz), dt * 6); a.speed = Math.min(4, 1.5 + bd); }
        else { var ka = Math.atan2(a.home.x - bp.x, a.home.z - bp.z) + G.rand(-1.6, 1.6), kp = G.rand(3, 6); bl.vx = Math.sin(ka) * kp; bl.vz = Math.cos(ka) * kp; a.atkT = 0; }
        if (dp < 2) { a.face(pp.x, pp.z, dt * 4); a.speed = 0; }
      } else if (a.kind === 'friend') {
        if (a.walkTo) { var wx = a.walkTo.x - p.x, wz = a.walkTo.z - p.z, wd = Math.sqrt(wx * wx + wz * wz); if (wd > 0.4) { a.yaw = G.angLerp(a.yaw, Math.atan2(wx, wz), dt * 6); a.speed = a.walkSp || 3; } else { a.walkTo = null; if (a.onArrive) { var cb = a.onArrive; a.onArrive = null; cb(); } } }
        else if (dp < 5 && a.sit == null) a.face(pp.x, pp.z, dt * 4); else a.yaw = G.angLerp(a.yaw, a.baseYaw || 0, dt * 2);
      }
      if (a.speed > 0) {
        var hit = a.move(Math.sin(a.yaw) * a.speed * dt, Math.cos(a.yaw) * a.speed * dt);
        if (hit && a.kind === 'resident') a.target = A.sidewalkPoint(p, 35);
      }
      a.animate(dt);
    }
  };
  // الحراسة (البودي جارد) والعصابة: الاتنين بيمشوا وراك
  A.GUARD_LV = [{ n: 'عادي', w: 'shoma', hp: 160 }, { n: 'سيوف', w: 'saif', hp: 200 }, { n: 'مسدسات', w: 'pistol', hp: 240 }];
  var SLOTS = [[-0.55, 2.2], [0.55, 2.2], [-0.25, 3.3], [0.25, 3.3], [-0.9, 3.2], [0.9, 3.2], [0, 4.2]];
  A.spawnGuard = function (i, gang) {
    var pp = G.player.root.position, L = A.GUARD_LV[G.S.guardLv || 0], paid = !!G.S.gangPaid;
    var o = gang ? { kind: 'guard', x: pp.x - 2 + i * 0.5, z: pp.z - 2, hp: paid ? 200 : 130, weapon: paid ? 'sanga' : 'khashaba', dmgMul: paid ? 1.3 : 1, look: { shirt: G.pick(['#7a2d2d', '#2d4a7a', '#5a5a2d', '#333']), pants: '#2b2b33', body: G.pick(['normal', 'thin', 'muscle']), hairStyle: G.pick(['short', 'side', 'curly']), cap: G.pick(['', '#111', '#c8442e']), skin: G.pick(['#b07a50', '#8a5a3a', '#c99a6e']) } }
      : { kind: 'guard', x: pp.x - 2 + i, z: pp.z - 2, hp: L.hp, weapon: L.w, dmgMul: 1, look: { shirt: '#111', pants: '#111', body: 'muscle', hairStyle: 'buzz', skin: G.pick(['#8a5a3a', '#a8714a', '#55341f']) } };
    var g = new Actor(o); g.role = gang ? 'gang' : 'guard';
    var all = A.list.filter(function (a) { return a.kind === 'guard' && a.role !== 'gang'; }), s = SLOTS[(all.length - 1) % SLOTS.length]; g.slot = s[0]; g.followD = s[1];
    g.onDie = function () {
      if (gang) { G.S.gang = Math.max(0, (G.S.gang || 0) - 1); G.ui.toast('واحد من عصابتك وقع'); }
      else { G.S.guards = Math.max(0, (G.S.guards || 0) - 1); G.ui.toast('واحد من الحراسة وقع'); }
    };
    return g;
  };
  A.respawnFollowers = function () {
    for (var k = A.list.length - 1; k >= 0; k--) if (A.list[k].kind === 'guard' && A.list[k].role !== 'gang') A.list[k].remove();
    for (var i = 0; i < (G.S.guards || 0); i++) A.spawnGuard(i, false);
  };
  // واحد من العصابة: سلاح وشكل عشوائي، والسرعة واحدة للكل
  A.GANG_W = ['satoor', 'saif', 'sanga', 'matwa', 'satoor', 'saif'];
  A.gangMember = function (x, z) { return gangMember(x, z); };
  // مستويات العصابة (١ لـ ٥): كل مستوى صحة وضرب أعلى وسلاح أحسن، والخامس نصهم مسدسات ونصهم سيوف
  A.GANG_LV = [null,
    { w: ['khashaba', 'matwa', 'sanga'], hp: 140, dm: 1 },
    { w: ['sanga', 'satoor', 'matwa'], hp: 180, dm: 1.15 },
    { w: ['satoor', 'saif', 'sanga'], hp: 220, dm: 1.3 },
    { w: ['saif', 'saif', 'satoor', 'pistol'], hp: 270, dm: 1.45 },
    { w: ['pistol', 'saif'], hp: 330, dm: 1.6, half: true }];
  var gangN = 0;
  function gangMember(x, z) {
    var paid = !!G.S.gangPaid, L = A.GANG_LV[G.S.gangLv || 1], w = L.half ? L.w[(gangN++) % 2] : G.pick(L.w);
    var g = new Actor({ kind: 'guard', x: x, z: z, hp: Math.round(L.hp * (paid ? 1.3 : 1)), weapon: w, dmgMul: L.dm * (paid ? 1.25 : 1),
      look: { shirt: G.pick(['#7a2d2d', '#2d4a7a', '#5a5a2d', '#333', '#6b4a2f', '#e8e2cf', '#3a5f3a', '#7a2d5a']), pants: G.pick(['#2b2b33', '#1c1c1c', '#3b3b44', '#4a3a20']), body: G.pick(['normal', 'thin', 'fat', 'muscle']), hairStyle: G.pick(['short', 'side', 'curly', 'buzz', 'long']), cap: G.pick(['', '', '#111', '#c8442e']), beard: G.pick(['', '', 'light', true]), mustache: Math.random() < 0.4, vest: Math.random() < 0.25 ? '#222' : undefined, skin: G.pick(SKINS) } });
    g.role = 'gang'; g.onDie = function () { G.S.gang = Math.max(0, (G.S.gang || 0) - 1); G.ui.toast('واحد من عصابتك وقع'); };
    return g;
  }
  // أماكن يطلعوا منها: أبواب البيوت والحواري والرصيف، مش قدام عينك
  function gangSpots(c, n) {
    var W = G.world, pp = G.player.root.position, out = [];
    function ok(x, z) { var d = G.dist2(x, z, c.x, c.z); return d > 10 && d < 45 && G.dist2(x, z, pp.x, pp.z) > 8 && !W.inside(x, z, 0.4); }
    W.houses.forEach(function (h) { if (ok(h.x, h.z)) out.push({ x: h.x, z: h.z }); });
    (W.alleySpots || []).forEach(function (s) { if (ok(s.x, s.z)) out.push({ x: s.x, z: s.z }); });
    for (var t = 0; t < 60 && out.length < n * 2; t++) { var s = A.sidewalkPoint(c, 35); if (ok(s.x, s.z)) out.push(s); }
    out.sort(function () { return Math.random() - 0.5; });
    while (out.length < n) out.push({ x: c.x + G.rand(-25, 25), z: c.z + G.rand(-25, 25) });
    return out;
  }
  A.callGang = function (victim, remoteId) {
    var n = G.S.gang || 0; if (!n || (G.fight && G.fight.on)) return;
    var c = victim ? victim.root.position : (G.net.posOf(remoteId) || G.player.root.position);
    var have = A.list.filter(function (a) { return a.role === 'gang' && !a.dead(); });
    have.forEach(function (a) { a.leaving = false; a.target = victim; a.remoteId = remoteId; a.calledT = G.time; });
    var need = n - have.length; if (need <= 0) return;
    var sp = gangSpots(c, need);
    for (var i = 0; i < need; i++) { var g = gangMember(sp[i].x, sp[i].z); g.target = victim; g.remoteId = remoteId; g.calledT = G.time; }

  };
  // بلاغ عريس الجنة: عساكر بيجوا على اللي ضربه
  A.reportNPC = function (t) {
    var q = t.root.position;
    for (var i = 0; i < 2; i++) { var s = A.sidewalkPoint(q, 14), c = A.spawnPolice(s.x, s.z, false); c.hunt = t; c.dmgMul = 1.2; }
    if (t.kind === 'resident') t.fleeT = 0;
  };
  // رفاعي الدسوقي: الناس اللي في الشارع بتقلب على أي حد يضربه أو هو يضربه
  var MOB_W = ['shoma', 'khashaba', 'matwa', 'shakoosh', 'fist', 'ganzir'], lastMob = { t: null, id: null, T: -9 };
  A.rifaiMob = function (victim, remoteId) {
    if (lastMob.t === victim && lastMob.id === remoteId && G.time - lastMob.T < 2) return;
    lastMob = { t: victim, id: remoteId, T: G.time };
    var c = victim ? victim.root.position : (G.net && G.net.posOf(remoteId)); if (!c) return;
    // أقرب ٥ بس من الناس للي هيضربوه (عشان اللعبة متهنجش)
    var pp = G.player.root.position, n = 0;
    var C = A.list.filter(function (a) { return a.kind === 'resident' && !a.dead() && a !== victim && !a.mob && G.dist2(a.root.position.x, a.root.position.z, c.x, c.z) < 60; });
    C.sort(function (a, b) { return G.dist2(a.root.position.x, a.root.position.z, c.x, c.z) - G.dist2(b.root.position.x, b.root.position.z, c.x, c.z); });
    var cur = A.list.filter(function (a) { return a.mob && !a.dead(); });
    cur.forEach(function (a) { a.mob = { t: victim, id: remoteId, T: G.time }; n++; });
    C.slice(0, Math.max(0, 5 - cur.length)).forEach(function (a) {
      a.heldT = 0; a.giveT = 0; if (!a.weapon || a.weapon === 'fist') { var w = G.pick(MOB_W); a.weapon = w; A.setWeapon(a.model, w); } a.dmgMul = 0.8;
      a.mob = { t: victim, id: remoteId, T: G.time }; n++;
    });
    if (victim && victim.kind === 'resident') { victim.fleeT = 0; victim.cowerT = 30; }
    if (n) G.ui.toast(G.pick(['الناس قلبت عليه!', 'ده رفاعي الدسوقي يا ولاد! انزلوا فيه', 'رجالة الشارع نزلوا فيه ضرب']));
  };
  // لو حد قتل رفاعي: الحكومة كلها تفضل وراه لحد ما يقع، وبسرعة
  A.rifaiAvenge = function (t) {
    var q = t.root.position;
    for (var i = 0; i < 7; i++) { var s = A.sidewalkPoint(q, 18), c = A.spawnPolice(s.x, s.z, false); c.hunt = t; c.fast = true; c.dmgMul = 2.2; c.maxHp = c.hp = 180; c.weapon = i < 3 ? 'pistol' : 'shoma'; A.setWeapon(c.model, c.weapon); }
    if (t.kind === 'resident') t.fleeT = 0;
    G.ui.toast('الحكومة كلها نزلت ورا اللي قتل رفاعي!', 4000);
  };
  A.clearGang = function () { for (var k = A.list.length - 1; k >= 0; k--) if (A.list[k].role === 'gang') A.list[k].remove(); };
  // ---------- عيال بيلعبوا كورة ----------
  A.balls = [];
  A.spawnKids = function () {
    (G.world.kidSpots || []).forEach(function (h) {
      var ball = { mesh: new THREE.Mesh(new THREE.IcosahedronGeometry(0.14, 0), new THREE.MeshLambertMaterial({ color: 0xf2f0ea, flatShading: true })), vx: 0, vz: 0, home: h };
      ball.mesh.position.set(h.x, 0.14, h.z); G.scene.add(ball.mesh); A.balls.push(ball);
      for (var i = 0; i < 3; i++) {
        var k = new Actor({ kind: 'kid', x: h.x + G.rand(-3, 3), z: h.z + G.rand(-3, 3), look: { shirt: G.pick(['#e8443a', '#3d6fb6', '#ffcc29', '#2f8f5e']), pants: G.pick(['#2b3f6b', '#333']), hair: '#1b1410' }, hp: 9999 });
        k.model.scale.setScalar(0.68); k.ball = ball; k.home = h; k.r = 0.25;
      }
    });
  };
  A.updateBalls = function (dt) {
    A.balls.forEach(function (b) {
      var p = b.mesh.position, r = G.world.collide(p.x + b.vx * dt, p.z + b.vz * dt, 0.14);
      if (r.hit) { b.vx *= -0.6; b.vz *= -0.6; }
      p.x = r.x; p.z = r.z; b.vx *= Math.pow(0.4, dt); b.vz *= Math.pow(0.4, dt);
      if (G.dist2(p.x, p.z, b.home.x, b.home.z) > 9) { b.vx += (b.home.x - p.x) * dt; b.vz += (b.home.z - p.z) * dt; }
      b.mesh.rotation.x += b.vz * dt * 6; b.mesh.rotation.z -= b.vx * dt * 6;
    });
  };
  // ---------- قطط وكلاب ----------
  A.animals = [];
  function animalGeo(dog) {
    var c = dog ? G.pick(['#b08a5a', '#d8c39d', '#6b4a2f']) : G.pick(['#e08a3a', '#9a9a9a', '#f2f0ea', '#333']), p = [], s = dog ? 1 : 0.6;
    p.push(P(taper([0.12 * s, 0.3 * s], [0.11 * s, 0.28 * s], 0.22 * s, 6), c, 0, 0.42 * s, 0, 1, 1, 1, Math.PI / 2, 0, 0));
    p.push(P(taper([0.09 * s, 0.1 * s], [0.07 * s, 0.08 * s], 0.16 * s, 6), c, 0, 0.56 * s, 0.34 * s, 1, 1, 1, 0.3, 0, 0));
    p.push(P(new THREE.BoxGeometry(1, 1, 1), dog ? '#3a2a1a' : c, 0, 0.53 * s, 0.45 * s, 0.07 * s, 0.06 * s, 0.1 * s));
    [[1, 1], [-1, 1], [1, -1], [-1, -1]].forEach(function (q) { p.push(P(taper([0.03 * s, 0.03 * s], [0.035 * s, 0.035 * s], 0.34 * s, 4), c, q[0] * 0.08 * s, 0.17 * s, q[1] * 0.2 * s)); });
    p.push(P(taper([0.015, 0.015], [0.03 * s, 0.03 * s], 0.3 * s, 4), c, 0, 0.55 * s, -0.36 * s, 1, 1, 1, dog ? -0.6 : -0.2, 0, 0));
    [1, -1].forEach(function (q) { p.push(P(taper([0.03 * s, 0.02 * s], [0.001, 0.001], 0.08 * s, 3), c, q * 0.05 * s, 0.67 * s, 0.33 * s)); });
    return bake(p);
  }
  A.spawnAnimals = function () {
    for (var i = 0; i < 10; i++) {
      var dog = i % 3 === 0, pt = A.sidewalkPoint({ x: 0, z: 0 }, 120), m = new THREE.Mesh(animalGeo(dog), G.charMat); m.castShadow = true;
      m.position.set(pt.x, 0, pt.z); G.scene.add(m);
      A.animals.push({ m: m, home: pt, tgt: pt, dog: dog, t: Math.random() * 5, wait: 0 });
    }
  };
  A.updateAnimals = function (dt) {
    var pp = G.player.root.position, cull = G.Q[G.qualityLevel()].far * 0.5;
    A.animals.forEach(function (a) {
      var p = a.m.position, dpx = pp.x - p.x, dpz = pp.z - p.z, dp = Math.sqrt(dpx * dpx + dpz * dpz);
      a.m.visible = dp < cull; if (dp > 90) return;
      var sp = 0;
      if (dp < 3.5) { a.m.rotation.y = G.angLerp(a.m.rotation.y, Math.atan2(-dpx, -dpz), dt * 6); sp = a.dog ? 4 : 5; }
      else if (a.wait > 0) a.wait -= dt;
      else {
        var tx = a.tgt.x - p.x, tz = a.tgt.z - p.z, td = Math.sqrt(tx * tx + tz * tz);
        if (td < 0.8) { a.wait = G.rand(1, 5); a.tgt = A.sidewalkPoint(a.home, 18); }
        else { a.m.rotation.y = G.angLerp(a.m.rotation.y, Math.atan2(tx, tz), dt * 4); sp = a.dog ? 1.4 : 1.1; }
      }
      if (sp) { var r = G.world.collide(p.x + Math.sin(a.m.rotation.y) * sp * dt, p.z + Math.cos(a.m.rotation.y) * sp * dt, 0.2); p.x = r.x; p.z = r.z; if (r.hit) a.tgt = A.sidewalkPoint(a.home, 18); a.t += dt * sp * 4; p.y = Math.abs(Math.sin(a.t)) * 0.04; }
      else p.y = 0;
    });
  };
  A.clearKind = function (kind) { for (var i = A.list.length - 1; i >= 0; i--) if (A.list[i].kind === kind) A.list[i].remove(); };
})();
