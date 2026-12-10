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
      for (var i = 0; i < c; i++) { col[(vo + i) * 3] = tmpC.r; col[(vo + i) * 3 + 1] = tmpC.g; col[(vo + i) * 3 + 2] = tmpC.b; if (si) { si[(vo + i) * 4] = p.b; sw[(vo + i) * 4] = 1; } }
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
    satoor: { name: 'ساطور', dmg: 36, range: 1.7, cd: 0.8, price: 600 }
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
  function geoFor(o) {
    var key = JSON.stringify(o);
    if (gCache[key]) return gCache[key];
    var sk = o.skin, sh = o.shirt, pa = o.pants, hr = o.hair, sho = o.shoes || '#1a1a1a', p = [];
    // الوسط والبطن والصدر (أعرض عند الكتاف)
    seg(p, pa, 0, 0, 0.84, 1.02, [0.165, 0.105], [0.15, 0.1], 8);
    seg(p, sh, 1, 0, 1.0, 1.2, [0.15, 0.1], [0.17, 0.11], 8);
    seg(p, sh, 1, 0, 1.2, 1.42, [0.17, 0.11], [0.24, 0.125], 8, 0, 0.01);
    seg(p, sh, 1, 0, 1.42, 1.52, [0.24, 0.125], [0.15, 0.09], 8, 0.01);
    if (o.vest) { seg(p, o.vest, 1, 0, 1.06, 1.2, [0.158, 0.106], [0.178, 0.116], 8); seg(p, o.vest, 1, 0, 1.2, 1.4, [0.178, 0.116], [0.243, 0.13], 8); }
    // الرقبة والراس
    seg(p, sk, 2, 0, 1.5, 1.6, [0.06, 0.06], [0.055, 0.055], 6);
    seg(p, sk, 2, 0, 1.59, 1.68, [0.065, 0.075], [0.095, 0.1], 6, 0.01);
    seg(p, sk, 2, 0, 1.68, 1.8, [0.095, 0.1], [0.1, 0.11], 6, 0.01, -0.005);
    seg(p, sk, 2, 0, 1.8, 1.9, [0.1, 0.11], [0.06, 0.07], 6, 0.005);
    seg(p, hr, 2, 0, 1.78, 1.93, [0.106, 0.118], [0.065, 0.075], 6, -0.006);
    p.push(P(taper([0.02, 0.02], [0.012, 0.012], 0.06, 4), sk, 0, 1.75, 0.11, 1, 1, 1, 0.3, 0, 0, 2));
    p.push(P(new THREE.BoxGeometry(1, 1, 1), '#1a1410', 0.04, 1.77, 0.098, 0.03, 0.02, 0.01, 0, 0, 0, 2));
    p.push(P(new THREE.BoxGeometry(1, 1, 1), '#1a1410', -0.04, 1.77, 0.098, 0.03, 0.02, 0.01, 0, 0, 0, 2));
    if (o.mustache) p.push(P(new THREE.BoxGeometry(1, 1, 1), hr, 0, 1.715, 0.1, 0.08, 0.02, 0.02, 0, 0, 0, 2));
    if (o.beard) seg(p, o.beardC || '#3a3a3a', 2, 0, 1.6, 1.72, [0.07, 0.07], [0.1, 0.105], 6, 0.025, -0.01);
    if (o.cap) { seg(p, o.cap, 2, 0, 1.84, 1.95, [0.11, 0.12], [0.09, 0.1], 7); p.push(P(new THREE.BoxGeometry(1, 1, 1), o.cap, 0, 1.86, 0.15, 0.17, 0.02, 0.12, 0, 0, 0, 2)); }
    if (o.hat) seg(p, o.hat, 2, 0, 1.84, 1.96, [0.11, 0.115], [0.105, 0.11], 7);
    // الدراعات والرجلين
    [1, -1].forEach(function (s, i) {
      var sb = i ? 5 : 3, eb = i ? 6 : 4, tb = i ? 10 : 8, kb = i ? 11 : 9;
      seg(p, sh, sb, s * 0.27, 1.2, 1.47, [0.048, 0.048], [0.062, 0.062], 6);
      seg(p, o.longSleeve ? sh : sk, eb, s * 0.27, 0.97, 1.21, [0.036, 0.036], [0.047, 0.047], 6);
      seg(p, sk, eb, s * 0.27, 0.85, 0.97, [0.025, 0.035], [0.035, 0.04], 5);
      seg(p, pa, tb, s * 0.1, 0.5, 0.92, [0.062, 0.066], [0.088, 0.092], 6);
      seg(p, pa, kb, s * 0.1, 0.07, 0.51, [0.044, 0.048], [0.062, 0.066], 6);
      p.push(P(taper([0.05, 0.12], [0.045, 0.09], 0.08, 6), sho, s * 0.1, 0.04, 0.04, 1, 1, 1, 0, 0, 0, kb));
    });
    if (o.robe) seg(p, sh, 0, 0, 0.12, 1.02, [0.3, 0.22], [0.17, 0.115], 8);
    return (gCache[key] = bake(p, true));
  }
  var SKINS = ['#c68a5c', '#a8714a', '#d9a07a', '#8a5a3a', '#b07a50'];
  A.makeModel = function (o) {
    o = Object.assign({ skin: G.pick(SKINS), shirt: '#3d6fb6', pants: '#2b2b33', hair: '#1b1410' }, o || {});
    Object.keys(o).forEach(function (k) { if (o[k] === undefined || o[k] === '') delete o[k]; });
    if (!G.charMat) G.charMat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    var B = function (x, y, z, parent) { var b = new THREE.Bone(); b.position.set(x, y, z); if (parent) parent.add(b); return b; };
    var hips = B(0, 0.95, 0), chest = B(0, 0.2, 0, hips), head = B(0, 0.47, 0, chest);
    var shL = B(0.27, 0.32, 0, chest), elL = B(0, -0.26, 0, shL), shR = B(-0.27, 0.32, 0, chest), elR = B(0, -0.26, 0, shR), hand = B(0, -0.28, 0.01, elR);
    var thL = B(0.1, -0.03, 0, hips), knL = B(0, -0.42, 0, thL), thR = B(-0.1, -0.03, 0, hips), knR = B(0, -0.42, 0, thR);
    var bones = [hips, chest, head, shL, elL, shR, elR, hand, thL, knL, thR, knR];
    var mesh = new THREE.SkinnedMesh(geoFor(o), G.charMat);
    mesh.add(hips); mesh.updateMatrixWorld(true); mesh.bind(new THREE.Skeleton(bones));
    mesh.castShadow = true; mesh.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 1, 0), 1.8);
    var root = new THREE.Group(), body = new THREE.Group(); body.add(mesh); root.add(body);
    root.userData = { b: { hips: hips, chest: chest, head: head, shL: shL, elL: elL, shR: shR, elR: elR, hand: hand, thL: thL, knL: knL, thR: thR, knR: knR }, body: body, mesh: mesh, hand: hand, weapon: null, wType: 'fist', phase: Math.random() * 6, t: Math.random() * 9 };
    return root;
  };
  A.setWeapon = function (model, type) {
    var u = model.userData;
    if (u.wType === type && (u.weapon || type === 'fist')) return;
    if (u.weapon) { u.hand.remove(u.weapon); u.weapon = null; }
    u.wType = type;
    if (type && type !== 'fist') { u.weapon = A.weaponModel(type); if (u.weapon) u.hand.add(u.weapon); }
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
    var sp = st.speed || 0, run = G.clamp((sp - 3.5) / 3, 0, 1);
    if (sp > 0.25) {
      u.phase += dt * (2.4 + sp * 1.75);
      var s = Math.sin(u.phase), c = Math.cos(u.phase), amp = Math.min(0.32 + sp * 0.07, 0.55 + run * 0.3);
      b.thL.rotation.x = -s * amp; b.thR.rotation.x = s * amp;
      b.knL.rotation.x = 0.1 + Math.max(0, c) * amp * 1.7; b.knR.rotation.x = 0.1 + Math.max(0, -c) * amp * 1.7;
      b.shL.rotation.x = s * amp * 0.9; b.shR.rotation.x = -s * amp * 0.9;
      b.elL.rotation.x = b.elR.rotation.x = -0.25 - run * 0.9;
      b.hips.position.y = 0.95 + Math.abs(c) * (0.03 + run * 0.04) - run * 0.05;
      b.hips.rotation.y = s * 0.12; b.chest.rotation.y = -s * 0.2; b.chest.rotation.x = 0.04 + run * 0.25; b.head.rotation.x = -b.chest.rotation.x * 0.7;
    } else {
      var br = Math.sin(u.t * 1.8);
      b.chest.rotation.x = br * 0.02; b.head.rotation.y = Math.sin(u.t * 0.4) * 0.15; b.shL.rotation.x = br * 0.03; b.shR.rotation.x = -br * 0.03;
      b.hips.position.y = 0.95 - Math.max(0, br) * 0.005;
    }
    if (st.air) { b.thL.rotation.x = -0.9; b.knL.rotation.x = 1.3; b.thR.rotation.x = -0.2; b.knR.rotation.x = 0.7; b.shL.rotation.z = 0.6; b.shR.rotation.z = -0.6; b.shL.rotation.x = b.shR.rotation.x = -0.5; }
    if (st.atk >= 0) {
      var k = st.atk;
      if (k < 0.35) { var w = k / 0.35; b.shR.rotation.x = -2.5 * w; b.shR.rotation.z = -0.08 - 0.35 * w; b.chest.rotation.y = 0.45 * w; b.elR.rotation.x = -0.7 * w; }
      else { var kk = (k - 0.35) / 0.65, ek = 1 - Math.pow(1 - kk, 2); b.shR.rotation.x = -2.5 + ek * 3.2; b.shR.rotation.z = -0.43 + ek * 0.3; b.chest.rotation.y = 0.45 - ek * 0.85; b.elR.rotation.x = -0.7 * (1 - ek); b.chest.rotation.x += 0.15 * ek; }
      b.thL.rotation.x += -0.25; b.knL.rotation.x += 0.2; b.shL.rotation.x = -0.4;
    }
    if (st.hurt > 0) { b.chest.rotation.x -= 0.35 * st.hurt; b.head.rotation.x -= 0.3 * st.hurt; }
  };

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
  function Actor(o) {
    this.kind = o.kind || 'resident'; this.name = o.name || '';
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
  Actor.prototype.move = function (dx, dz) { var p = this.root.position, r = G.world.collide(p.x + dx, p.z + dz, this.r); p.x = r.x; p.z = r.z; return r.hit; };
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
    this.cd = W.cd; this.atkT = 0; this.atkCount = (this.atkCount || 0) + 1; this.pendingHit = 0.12; G.audio.swing();
    return true;
  };
  Actor.prototype.resolveHit = function () {
    var W = G.WEAP[this.weapon] || G.WEAP.fist, self = this, p = this.root.position, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    A.list.forEach(function (t) {
      if (t === self || t.dead() || t.inVeh || t.kind === 'friend' || t.kind === 'sitter' || t.kind === 'kid') return;
      if (self.kind !== 'player' && t.kind !== 'player') return;
      var q = t.root.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > W.range + 0.3 || d < 0.01 || (dx * fx + dz * fz) / d < 0.35) return;
      t.takeHit(W.dmg * self.dmgMul, dx / d, dz / d, self);
    });
    if (this.kind === 'player' && G.net) G.net.tryHit(p, fx, fz, W);
  };
  Actor.prototype.takeHit = function (dmg, nx, nz, from) {
    if (this.dead()) return;
    this.hp = Math.max(0, this.hp - dmg); G.audio.hit();
    var p = this.root.position; A.spark(p.x - nx * 0.3, 1.35, p.z - nz * 0.3);
    this.knock = { x: nx * 5, z: nz * 5, t: 0.15 }; this.hurtT = 0.25;
    if (this.bar && this.kind !== 'player') { this.bar.visible = true; this.barT = 5; A.setBar(this.bar, this.hp / this.maxHp); }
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
    var st = { speed: this.speed, atk: -1, seat: null, dead: 0, hurt: 0, air: this.y > 0.05 };
    if (this.state === 'dead') { this.deadT += dt; st.dead = Math.min(1, this.deadT / 0.7); }
    else {
      if (this.atkT >= 0) { this.atkT += dt / 0.35; if (this.atkT >= 1) this.atkT = -1; else st.atk = this.atkT; }
      if (this.hurtT > 0) { this.hurtT -= dt; st.hurt = this.hurtT / 0.25; }
      if (this.inVeh) { st.seat = this.seatH; st.ride = this.inVeh.T.ride; st.speed = 0; }
      else if (this.sit != null) st.seat = this.sit;
    }
    A.pose(this.model, st, dt);
  };

  // اسم فوق الراس
  var labelCache = {};
  A.label = function (txt, color) {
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
    a.onHit = function (from) { this.fleeT = 8; if (from === G.player && G.S.wantedLv === 0) G.game.crime(1, 'ضربت حد من أهل المنطقة'); };
    a.onDie = function (from) { if (from === G.player) { G.game.crime(2, 'قتلت واحد من أهل المنطقة!'); G.S.rep = Math.max(0, G.S.rep - 3); } };
    return a;
  };
  A.spawnPolice = function (x, z, chase) {
    var a = new Actor({ kind: 'police', x: x, z: z, hp: 110, weapon: 'shoma', dmgMul: 0.45, look: { shirt: '#f2f0ea', pants: '#1b2340', cap: '#1b2340', mustache: true, shoes: '#111' } });
    a.chase = !!chase; a.patrol = { x: x, z: z };
    a.onHit = function (from) { if (from === G.player) G.game.crime(1, 'ضربت عسكري!'); };
    a.onDie = function (from) { if (from === G.player) G.game.crime(2, 'قتلت عسكري!'); };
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
        if ((a.kind === 'resident' || a.kind === 'police') && a.deadT > 14) { a.root.position.y -= dt * 0.4; if (a.deadT > 17) { a.remove(); if (a.kind === 'resident') A.spawnResident(pp); } }
        continue;
      }
      if (dp > 110 && a.kind === 'resident') { a.remove(); A.spawnResident(pp); continue; }
      a.speed = 0;
      if (a.kind === 'resident') {
        if (a.fleeT > 0) { a.fleeT -= dt; a.yaw = G.angLerp(a.yaw, Math.atan2(-dpx, -dpz), dt * 6); a.speed = 5.5; }
        else {
          var tx = a.target.x - p.x, tz = a.target.z - p.z, td = Math.sqrt(tx * tx + tz * tz);
          if (td < 1.2) a.target = A.sidewalkPoint(p, 35);
          a.yaw = G.angLerp(a.yaw, Math.atan2(tx, tz), dt * 4); a.speed = 1.35;
          if (dp < 2.6 && !pv) { a.speed = 0; a.face(pp.x, pp.z, dt * 5); }
        }
      } else if (a.kind === 'police') {
        if (Wl > 0 && (dp < 45 || a.chase)) {
          a.chase = true; a.yaw = G.angLerp(a.yaw, Math.atan2(dpx, dpz), dt * 8); a.speed = dp > 1.3 ? 5.4 : 0;
          if (dp < 1.8 && !P.dead() && Math.random() < dt * 1.5) a.attack();
        } else {
          a.chase = false;
          var hx = a.patrol.x - p.x, hz = a.patrol.z - p.z, hd = Math.sqrt(hx * hx + hz * hz);
          if (hd > 2) { a.yaw = G.angLerp(a.yaw, Math.atan2(hx, hz), dt * 4); a.speed = 1.5; } else if (dp < 4) a.face(pp.x, pp.z, dt * 4);
        }
      } else if (a.kind === 'gang') {
        if (a.aggro && dp < 32 && !P.dead()) {
          a.yaw = G.angLerp(a.yaw, Math.atan2(dpx, dpz), dt * 7);
          if (dp > 1.5) a.speed = pv ? 5 : 3.8; else if (Math.random() < dt * 1.4) a.attack();
        }
      } else if (a.kind === 'kid') {
        var bl = a.ball, bp = bl.mesh.position, bx = bp.x - p.x, bz = bp.z - p.z, bd = Math.sqrt(bx * bx + bz * bz);
        if (bd > 0.6) { a.yaw = G.angLerp(a.yaw, Math.atan2(bx, bz), dt * 6); a.speed = Math.min(4, 1.5 + bd); }
        else { var ka = Math.atan2(a.home.x - bp.x, a.home.z - bp.z) + G.rand(-1.6, 1.6), kp = G.rand(3, 6); bl.vx = Math.sin(ka) * kp; bl.vz = Math.cos(ka) * kp; a.atkT = 0; }
        if (dp < 2) { a.face(pp.x, pp.z, dt * 4); a.speed = 0; }
      } else if (a.kind === 'friend') {
        if (dp < 5 && a.sit == null) a.face(pp.x, pp.z, dt * 4); else a.yaw = G.angLerp(a.yaw, a.baseYaw || 0, dt * 2);
      }
      if (a.speed > 0) {
        var hit = a.move(Math.sin(a.yaw) * a.speed * dt, Math.cos(a.yaw) * a.speed * dt);
        if (hit && a.kind === 'resident') a.target = A.sidewalkPoint(p, 35);
      }
      a.animate(dt);
    }
  };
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
