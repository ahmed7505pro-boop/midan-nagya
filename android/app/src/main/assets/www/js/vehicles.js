// vehicles.js — موتوسيكلات وتكاتك وميكروباصات وعربيات بشكل لو-بولي، الزحمة على الشوارع، البوكس
'use strict';
(function () {
  var Vh = G.veh = { list: [] };
  var P = function () { return G.actors.P.apply(null, arguments); };
  var BOX = new THREE.BoxGeometry(1, 1, 1);

  G.VTYPES = {
    bike: { name: 'موتوسيكل صيني', max: 21, acc: 13, turn: 2.5, r: 0.6, len: 0.9, price: 2000, seat: { y: 0.93, z: -0.22, x: 0 }, ride: true },
    sport: { name: 'موتوسيكل سبور', max: 28, acc: 17, turn: 2.6, r: 0.6, len: 0.9, price: 5000, seat: { y: 0.98, z: -0.3, x: 0 }, ride: true },
    tuktuk: { name: 'توكتوك', max: 15, acc: 8, turn: 2.1, r: 0.9, len: 1.1, price: 3500, seat: { y: 0.88, z: 0.22, x: 0 }, ride: true },
    hatch: { name: 'عربية جولف', max: 22, acc: 10, turn: 1.9, r: 1.0, len: 1.5, price: 9000, seat: { y: 0.36, z: -0.15, x: 0.36 } },
    car: { name: 'عربية ١٢٨', max: 20, acc: 9, turn: 1.8, r: 1.0, len: 1.7, price: 8000, seat: { y: 0.36, z: 0, x: 0.36 } },
    bus: { name: 'ميكروباص', max: 16, acc: 6, turn: 1.4, r: 1.2, len: 2.2, price: 0, seat: { y: 0.9, z: 1.5, x: 0.45 } },
    police: { name: 'بوكس شرطة', max: 22, acc: 11, turn: 2.0, r: 1.1, len: 1.8, price: 0, seat: { y: 0.36, z: 0, x: 0.36 } }
  };
  // متوازي أضلاع مسحوب: قاعدة (w0×l0) ورأس (w1×l1) مزحوح zo لقدام، بارتفاع h
  var prCache = {};
  function prism(w0, l0, w1, l1, h, zo) {
    var k = [w0, l0, w1, l1, h, zo || 0].join(); if (prCache[k]) return prCache[k];
    var g = new THREE.BoxGeometry(1, h, 1), p = g.attributes.position;
    for (var i = 0; i < p.count; i++) { var top = p.getY(i) > 0; p.setX(i, p.getX(i) * (top ? w1 : w0)); p.setZ(i, p.getZ(i) * (top ? l1 : l0) + (top ? (zo || 0) : 0)); }
    g.computeVertexNormals(); return (prCache[k] = g);
  }
  function poly(pts, width) { // شكل جانبي مسطح بالعرض (للموتوسيكل)
    var s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]); for (var i = 1; i < pts.length; i++) s.lineTo(pts[i][0], pts[i][1]);
    var g = new THREE.ExtrudeGeometry(s, { depth: width, bevelEnabled: false }); g.translate(0, 0, -width / 2); g.rotateY(-Math.PI / 2); g.deleteAttribute('uv'); return g;
  }
  var TIRE = new THREE.CylinderGeometry(1, 1, 1, 10), RIM = new THREE.CylinderGeometry(1, 1, 1, 7);
  function wheel(p, x, y, z, r, w) {
    p.push(P(TIRE, '#1b1b1b', x, y, z, r, w, r, 0, 0, Math.PI / 2));
    p.push(P(RIM, '#b9bcc0', x + (x >= 0 ? 0.01 : -0.01), y, z, r * 0.62, w + 0.02, r * 0.62, 0, 0, Math.PI / 2));
    p.push(P(RIM, '#6f7378', x + (x >= 0 ? 0.02 : -0.02), y, z, r * 0.2, w + 0.04, r * 0.2, 0, 0, Math.PI / 2));
  }
  function bx(p, c, x, y, z, w, h, l, rx) { p.push(P(BOX, c, x, y, z, w, h, l, rx || 0)); }

  var cache = {};
  function geo(type, color) {
    var key = type + color; if (cache[key]) return cache[key];
    var p = [], c = color, glass = '#202830';
    if (type === 'hatch') {
      wheel(p, 0.74, 0.32, 1.2, 0.32, 0.24); wheel(p, -0.74, 0.32, 1.2, 0.32, 0.24); wheel(p, 0.74, 0.32, -1.15, 0.32, 0.24); wheel(p, -0.74, 0.32, -1.15, 0.32, 0.24);
      p.push(P(prism(1.62, 3.75, 1.6, 3.7, 0.4), c, 0, 0.52, 0, 1, 1, 1));
      p.push(P(prism(1.6, 1.2, 1.54, 1.12, 0.1, -0.02), c, 0, 0.77, 1.28, 1, 1, 1));
      p.push(P(prism(1.54, 2.3, 1.34, 1.45, 0.56, -0.32), glass, 0, 1.0, -0.42, 1, 1, 1));
      p.push(P(prism(1.36, 1.5, 1.3, 1.42, 0.07), c, 0, 1.31, -0.74, 1, 1, 1));
      [1, -1].forEach(function (s) {
        bx(p, c, s * 0.71, 1.02, -0.38, 0.04, 0.5, 0.09);
        bx(p, '#111', s * 0.86, 0.92, 0.55, 0.12, 0.08, 0.14); bx(p, '#111', s * 0.82, 0.5, 0, 0.02, 0.12, 2.6);
      });
      bx(p, '#111', 0, 0.56, 1.88, 1.4, 0.2, 0.04); bx(p, '#111', 0, 0.38, 1.9, 1.66, 0.12, 0.12); bx(p, '#111', 0, 0.38, -1.88, 1.66, 0.14, 0.12);
      [0.43, 0.62].forEach(function (x) { [1, -1].forEach(function (s) { p.push(P(RIM, '#f4f1e6', s * x, 0.58, 1.9, 0.075, 0.04, 0.075, Math.PI / 2)); }); });
      bx(p, '#e08a1e', 0.75, 0.42, 1.92, 0.1, 0.06, 0.04); bx(p, '#e08a1e', -0.75, 0.42, 1.92, 0.1, 0.06, 0.04);
      bx(p, '#b3261e', 0.66, 0.66, -1.88, 0.26, 0.14, 0.04); bx(p, '#b3261e', -0.66, 0.66, -1.88, 0.26, 0.14, 0.04);
    } else if (type === 'car' || type === 'police') {
      wheel(p, 0.76, 0.33, 1.32, 0.33, 0.24); wheel(p, -0.76, 0.33, 1.32, 0.33, 0.24); wheel(p, 0.76, 0.33, -1.3, 0.33, 0.24); wheel(p, -0.76, 0.33, -1.3, 0.33, 0.24);
      p.push(P(prism(1.66, 4.25, 1.64, 4.2, 0.42), c, 0, 0.53, 0, 1, 1, 1));
      p.push(P(prism(1.62, 1.3, 1.58, 1.24, 0.08), c, 0, 0.78, 1.45, 1, 1, 1));
      p.push(P(prism(1.62, 1.0, 1.58, 0.96, 0.1), c, 0, 0.79, -1.6, 1, 1, 1));
      p.push(P(prism(1.56, 2.05, 1.36, 1.35, 0.55, -0.05), type === 'police' ? '#2c3d4c' : glass, 0, 1.01, -0.12, 1, 1, 1));
      p.push(P(prism(1.38, 1.4, 1.32, 1.32, 0.07), c, 0, 1.32, -0.16, 1, 1, 1));
      [1, -1].forEach(function (s) {
        bx(p, c, s * 0.725, 1.02, -0.1, 0.04, 0.5, 0.08);
        bx(p, '#111', s * 0.84, 0.55, 0, 0.02, 0.07, 3.2); bx(p, '#111', s * 0.88, 0.92, 0.75, 0.1, 0.08, 0.12);
      });
      bx(p, '#111', 0, 0.36, 2.15, 1.7, 0.16, 0.12); bx(p, '#111', 0, 0.36, -2.13, 1.7, 0.16, 0.12);
      bx(p, '#2b2b2b', 0, 0.58, 2.13, 0.6, 0.18, 0.04);
      [1, -1].forEach(function (s) { bx(p, '#f4f1e6', s * 0.58, 0.58, 2.13, 0.36, 0.16, 0.04); bx(p, '#e9b20e', s * 0.8, 0.58, 2.13, 0.08, 0.16, 0.05); bx(p, '#b3261e', s * 0.6, 0.65, -2.12, 0.34, 0.14, 0.04); });
      bx(p, '#f4f1e6', 0, 0.32, 2.22, 0.36, 0.08, 0.02);
      if (type === 'police') { bx(p, '#264d8c', 0, 0.62, 0, 1.68, 0.16, 4.22); bx(p, '#1b1b1b', 0, 1.4, -0.16, 1.0, 0.1, 0.3); }
    } else if (type === 'bus') {
      wheel(p, 0.9, 0.38, 1.45, 0.38, 0.26); wheel(p, -0.9, 0.38, 1.45, 0.38, 0.26); wheel(p, 0.9, 0.38, -1.5, 0.38, 0.26); wheel(p, -0.9, 0.38, -1.5, 0.38, 0.26);
      p.push(P(prism(1.92, 4.6, 1.92, 4.55, 0.95), c, 0, 0.85, 0, 1, 1, 1));
      p.push(P(prism(1.9, 4.5, 1.8, 3.9, 0.62, -0.28), glass, 0, 1.63, 0, 1, 1, 1));
      p.push(P(prism(1.82, 3.95, 1.78, 3.85, 0.14), c, 0, 2.01, -0.28, 1, 1, 1));
      [1, -1].forEach(function (s) { [-1.9, -0.9, 0.1, 1.1].forEach(function (z) { bx(p, c, s * 0.9, 1.63, z, 0.04, 0.62, 0.12); }); bx(p, c, s * 0.88, 1.63, 2.0, 0.04, 0.66, 0.1, 0.55); });
      bx(p, '#2f5fa7', 0, 0.95, 0, 1.94, 0.16, 4.62);
      bx(p, '#111', 0, 0.4, 2.32, 1.92, 0.16, 0.1); bx(p, '#111', 0, 0.4, -2.32, 1.92, 0.16, 0.1);
      [1, -1].forEach(function (s) { bx(p, '#f4f1e6', s * 0.62, 0.8, 2.31, 0.38, 0.18, 0.04); bx(p, '#b3261e', s * 0.75, 0.9, -2.31, 0.2, 0.3, 0.04); });
      bx(p, '#3a3a3a', 0, 2.14, -0.5, 1.5, 0.06, 2.4);
      for (var k = 0; k < 3; k++) bx(p, G.pick(['#c8442e', '#2f8f5e', '#e9c46a', '#6b4a2f']), G.rand(-0.4, 0.4), 2.33, -1.4 + k * 0.85, 0.7, 0.34, 0.6);
    } else if (type === 'tuktuk') {
      wheel(p, 0, 0.26, 1.15, 0.26, 0.16); wheel(p, 0.64, 0.26, -0.62, 0.26, 0.18); wheel(p, -0.64, 0.26, -0.62, 0.26, 0.18);
      bx(p, '#2b2b2b', 0, 0.42, -0.1, 1.15, 0.1, 2.1);
      bx(p, c, 0, 0.66, -0.6, 1.28, 0.42, 1.05);
      [1, -1].forEach(function (s) { p.push(P(prism(0.3, 0.6, 0.3, 0.52, 0.12), c, s * 0.64, 0.6, -0.62, 1, 1, 1)); });
      bx(p, '#8b6b52', 0, 0.94, -0.62, 1.12, 0.14, 0.5); bx(p, '#8b6b52', 0, 1.18, -0.92, 1.12, 0.42, 0.1);
      bx(p, c, 0, 0.72, 0.72, 0.92, 0.56, 0.62);
      p.push(P(prism(0.82, 0.42, 0.5, 0.3, 0.46, 0.06), c, 0, 0.68, 1.15, 1, 1, 1));
      [1, -1].forEach(function (s) { p.push(P(RIM, '#fff3c4', s * 0.22, 0.84, 1.33, 0.08, 0.05, 0.08, Math.PI / 2)); });
      bx(p, '#3a3a3a', 0, 0.84, 0.22, 0.46, 0.1, 0.4); bx(p, '#3a3a3a', 0, 1.08, 0.02, 0.46, 0.4, 0.08);
      p.push(P(RIM, '#222', 0, 1.12, 0.78, 0.025, 0.7, 0.025, 0, 0, Math.PI / 2));
      bx(p, '#7fa9c4', 0, 1.38, 0.98, 0.94, 0.52, 0.03, -0.2);
      bx(p, c, 0, 1.92, -0.1, 1.3, 0.07, 2.3); bx(p, c, 0, 1.8, 1.07, 1.3, 0.26, 0.07, 0.35); bx(p, c, 0, 1.82, -1.27, 1.3, 0.2, 0.07, -0.3);
      bx(p, '#ffcc29', 0, 1.97, 0.4, 0.34, 0.08, 0.18);
      [[0.6, 1.0], [-0.6, 1.0], [0.6, -1.1], [-0.6, -1.1]].forEach(function (q) { p.push(P(RIM, '#222', q[0], 1.35, q[1], 0.03, 1.12, 0.03)); });
    } else if (type === 'sport') {
      wheel(p, 0, 0.32, 0.72, 0.32, 0.14); wheel(p, 0, 0.32, -0.68, 0.32, 0.17);
      p.push({ g: poly([[0.95, 0.92], [0.72, 1.16], [0.36, 1.05], [0.2, 0.6], [0.55, 0.45]], 0.38), c: c, b: 0 });
      p.push({ g: poly([[0.36, 1.05], [0.06, 1.13], [-0.2, 0.98], [-0.04, 0.74], [0.26, 0.74]], 0.34), c: c, b: 0 });
      p.push({ g: poly([[0.26, 0.74], [-0.16, 0.7], [-0.1, 0.42], [0.32, 0.42]], 0.27), c: '#222', b: 0 });
      p.push({ g: poly([[-0.2, 0.98], [-0.88, 1.16], [-0.78, 1.04], [-0.3, 0.84]], 0.24), c: c, b: 0 });
      p.push({ g: poly([[0.72, 1.16], [0.6, 1.33], [0.48, 1.18]], 0.22), c: '#3c4650', b: 0 });
      bx(p, '#1b1b1b', 0, 1.02, -0.38, 0.28, 0.07, 0.42);
      p.push(P(prism(0.12, 0.5, 0.1, 0.45, 0.14), '#d9d9d9', 0.16, 0.6, -0.55, 1, 1, 1, -0.3));
      p.push(P(RIM, '#888', 0, 0.75, 0.82, 0.03, 0.75, 0.03, -0.35)); bx(p, '#222', 0, 1.12, 0.62, 0.62, 0.04, 0.04);
      bx(p, '#fff3c4', 0, 0.98, 0.93, 0.2, 0.08, 0.04);
    } else if (type === 'bike') {
      wheel(p, 0, 0.32, 0.7, 0.32, 0.12); wheel(p, 0, 0.32, -0.66, 0.32, 0.14);
      p.push({ g: poly([[0.42, 0.95], [0.1, 1.02], [-0.12, 0.92], [0.02, 0.78], [0.38, 0.8]], 0.3), c: c, b: 0 });
      bx(p, '#1b1b1b', 0, 0.98, -0.42, 0.26, 0.08, 0.62);
      p.push({ g: poly([[0.2, 0.75], [-0.18, 0.72], [-0.15, 0.42], [0.22, 0.42]], 0.26), c: '#555', b: 0 });
      p.push(P(RIM, '#999', 0, 0.72, 0.6, 0.03, 0.7, 0.03, -0.35));
      bx(p, '#222', 0, 1.12, 0.5, 0.7, 0.04, 0.04); p.push(P(RIM, '#fff3c4', 0, 1.02, 0.66, 0.09, 0.06, 0.09, Math.PI / 2));
      bx(p, c, 0, 0.67, 0.72, 0.16, 0.04, 0.5, -0.1); bx(p, c, 0, 0.7, -0.7, 0.18, 0.04, 0.5, 0.15);
      p.push(P(RIM, '#bbb', 0.15, 0.45, -0.45, 0.05, 0.8, 0.05, Math.PI / 2));
      bx(p, '#333', 0, 0.85, -0.9, 0.3, 0.05, 0.3);
    }
    return (cache[key] = G.actors.bake(p));
  }
  function model(type, color) {
    var c = color || (type === 'bike' ? G.pick(['#2f5fa7', '#1d1d1d', '#b3261e']) : type === 'sport' ? G.pick(['#3fae2a', '#c8442e', '#1f5fbf']) : type === 'tuktuk' ? G.pick(['#c8442e', '#2f5fa7', '#1f8a83', '#7a2d5a', '#e9b20e']) : type === 'bus' ? '#f2f0ea' : type === 'police' ? '#f2f0ea' : G.pick(['#e8e2cf', '#d63a2f', '#4a6fa5', '#d8b23a', '#3a3a3a', '#6b8f71']));
    if (!Vh.mat) Vh.mat = new THREE.MeshLambertMaterial({ vertexColors: true, flatShading: true });
    var g = new THREE.Group(), m = new THREE.Mesh(geo(type, c), Vh.mat); m.castShadow = true; g.add(m);
    if (type === 'police') {
      var l1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 5), new THREE.MeshBasicMaterial({ color: 0xff2b2b })), l2 = new THREE.Mesh(l1.geometry, new THREE.MeshBasicMaterial({ color: 0x2b5bff }));
      l1.position.set(0.28, 1.5, -0.16); l2.position.set(-0.28, 1.5, -0.16); g.add(l1); g.add(l2); g.userData.lights = [l1, l2];
    }
    g.userData.color = c; return g;
  }
  Vh.model = model;

  function Vehicle(o) {
    this.type = o.type; this.T = G.VTYPES[o.type];
    this.root = model(o.type, o.color); this.color = this.root.userData.color; this.root.position.set(o.x, 0, o.z);
    this.yaw = o.yaw || 0; this.speed = 0; this.steer = 0; this.ai = o.ai || null; this.owned = !!o.owned; this.friendly = !!o.friendly; this.tag = o.tag || '';
    this.aiSpeed = o.aiSpeed || 10; this.wp = 0;
    if (o.ai) {
      var d = this.aiDriver = G.actors.makeModel({ shirt: G.pick(['#555', '#e9e2d0', '#8a6a4a', '#2d4a7a']), mustache: true });
      var s = this.T.seat; d.position.set(s.x, 0, s.z); G.actors.pose(d, { seat: s.y, ride: this.T.ride, dead: 0, atk: -1 }, 0); this.root.add(d);
    }
    this.root.rotation.y = this.yaw; G.scene.add(this.root); Vh.list.push(this);
  }
  Vh.Vehicle = Vehicle;
  Vehicle.prototype.remove = function () { G.scene.remove(this.root); var i = Vh.list.indexOf(this); if (i >= 0) Vh.list.splice(i, 1); };
  Vehicle.prototype.physics = function (dt, thr, steer) {
    var T = this.T;
    if (thr > 0.05) this.speed += thr * T.acc * dt * (this.speed < 0 ? 2 : 1);
    else if (thr < -0.05) this.speed += thr * T.acc * dt * (this.speed > 0 ? 2 : 0.6);
    else this.speed *= Math.pow(0.35, dt);
    this.speed = G.clamp(this.speed, -T.max * 0.35, T.max);
    var sf = G.clamp(Math.abs(this.speed) / 6, 0, 1) * (this.speed >= 0 ? 1 : -1);
    this.steer = G.lerp(this.steer, steer, Math.min(1, dt * 8));
    this.yaw -= this.steer * T.turn * dt * sf;
    var p = this.root.position, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    var nx = p.x + fx * this.speed * dt, nz = p.z + fz * this.speed * dt;
    var r1 = G.world.collide(nx + fx * T.len, nz + fz * T.len, T.r), cx = r1.x - fx * T.len, cz = r1.z - fz * T.len;
    var r2 = G.world.collide(cx - fx * T.len, cz - fz * T.len, T.r); cx = r2.x + fx * T.len; cz = r2.z + fz * T.len;
    var hit = r1.hit || r2.hit;
    for (var i = 0; i < Vh.list.length; i++) {
      var o = Vh.list[i]; if (o === this) continue;
      var q = o.root.position, dx = cx - q.x, dz = cz - q.z; if (Math.abs(dx) > 6 || Math.abs(dz) > 6) continue;
      var d = Math.sqrt(dx * dx + dz * dz), R = T.r + o.T.r + 0.6;
      if (d < R && d > 0.01) { cx = q.x + dx / d * R; cz = q.z + dz / d * R; hit = true; o.speed *= 0.6; }
    }
    if (hit && Math.abs(this.speed) > 3) { if (this === Vh.cur && Math.abs(this.speed) > 9) G.audio.hit(); this.speed *= -0.25; }
    p.x = cx; p.z = cz; this.root.rotation.y = this.yaw;
    var gy = G.world.groundAt(cx, cz); p.y = gy > p.y ? G.lerp(p.y, gy, Math.min(1, dt * 14)) : Math.max(gy, p.y - dt * 4);
    var lean = T.ride && this.type !== 'tuktuk' ? -this.steer * sf * 0.35 : 0;
    this.root.rotation.z = G.lerp(this.root.rotation.z, lean, dt * 6);
    if (Math.abs(this.speed) > 4) {
      var A = G.actors.list;
      for (var j = 0; j < A.length; j++) {
        var a = A[j]; if (a.inVeh || a.dead() || a === G.player) continue;
        var ap = a.root.position, ex = ap.x - p.x, ez = ap.z - p.z; if (Math.abs(ex) > 4 || Math.abs(ez) > 4) continue;
        var ed = Math.sqrt(ex * ex + ez * ez);
        if (ed < T.r + T.len * 0.8) {
          if (a.kind === 'friend' || a.kind === 'sitter' || a.kind === 'kid' || a.kind === 'guard' || this !== Vh.cur) { a.move(ex / ed * 1.5, ez / ed * 1.5); continue; }
          a.carHitT = G.time; a.takeHit(Math.abs(this.speed) * 3, ex / ed, ez / ed, this === Vh.cur ? G.player : null); this.speed *= 0.7;
        }
      }
    }
  };
  Vh.spawn = function (o) { return new Vehicle(o); };

  // ---------- الزحمة: بتمشي على الشوارع وتختار سكة في كل تقاطع ----------
  function pickNext(v, nodeK) {
    var nd = G.world.nodes[nodeK], opts = nd.links.filter(function (l) { return l.road.type !== 'alley' && l.road !== v.road; });
    var l = opts.length ? G.pick(opts) : { road: v.road, fromStart: !v.fwd ? true : false };
    if (!opts.length) { l = { road: v.road, fromStart: nd.k === v.road.a }; }
    v.road = l.road; v.fwd = l.fromStart; v.si = v.fwd ? 0 : v.road.smp.length - 1;
  }
  function lanePt(v, i) {
    var s = v.road.smp[i], dir = v.fwd ? 1 : -1, off = v.road.w / 4;
    return [s.x + s.tz * dir * -off, s.z - s.tx * dir * -off];
  }
  Vh.spawnTraffic = function (n) {
    var types = ['bus', 'car', 'tuktuk', 'hatch', 'bus', 'tuktuk', 'bike', 'car', 'hatch', 'sport'], roads = G.world.roads.filter(function (r) { return r.type !== 'alley'; });
    for (var i = 0; i < n; i++) {
      var r = G.pick(roads), si = Math.floor(G.rand(0.2, 0.8) * r.smp.length);
      var v = new Vehicle({ type: types[i % types.length], x: 0, z: 0, ai: 'road', aiSpeed: G.rand(8, 11) });
      v.road = r; v.fwd = Math.random() < 0.5; v.si = si;
      var p = lanePt(v, si), q = lanePt(v, G.clamp(si + (v.fwd ? 2 : -2), 0, r.smp.length - 1));
      v.root.position.set(p[0], 0, p[1]); v.yaw = Math.atan2(q[0] - p[0], q[1] - p[1]);
    }
  };
  function aiDrive(v, dt) {
    var P = G.player, pp = P.root.position, p = v.root.position, tgt, limit = v.aiSpeed;
    if (v.ai === 'police') { tgt = [pp.x, pp.z]; limit = Vh.cur ? v.T.max * 0.85 : 7; }
    else if (v.ai === 'uber') { tgt = [pp.x, pp.z]; limit = 9; }
    else if (v.ai === 'race') { tgt = v.racePts[v.wp]; limit = v.raceMax; }
    else {
      var step = v.fwd ? 1 : -1, end = v.fwd ? v.road.smp.length - 1 : 0;
      tgt = lanePt(v, v.si);
      if (G.dist2(p.x, p.z, tgt[0], tgt[1]) < 4.5) {
        if (v.si === end) pickNext(v, v.fwd ? v.road.b : v.road.a); else v.si = G.clamp(v.si + step * 2, 0, v.road.smp.length - 1);
        tgt = lanePt(v, v.si);
      }
    }
    var dx = tgt[0] - p.x, dz = tgt[1] - p.z, d = Math.sqrt(dx * dx + dz * dz);
    if (v.ai === 'race' && d < 7) { v.wp++; if (v.wp >= v.racePts.length) { v.finished = true; v.wp = v.racePts.length - 1; } }
    var want = Math.atan2(dx, dz), diff = ((want - v.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    var steer = G.clamp(-diff * 2, -1, 1), thr = 1;
    if (Math.abs(diff) > 0.8) limit = Math.min(limit, 5);
    if (v.ai === 'road') {
      var fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), block = false;
      var check = function (q) { var ex = q.x - p.x, ez = q.z - p.z, ah = ex * fx + ez * fz, sd = Math.abs(ex * fz - ez * fx); return ah > 0 && ah < 7 + v.T.len && sd < 2; };
      if (check(pp)) block = true;
      for (var i = 0; i < Vh.list.length && !block; i++) { var o = Vh.list[i]; if (o !== v && Math.abs(o.root.position.x - p.x) < 12 && Math.abs(o.root.position.z - p.z) < 12 && check(o.root.position)) block = true; }
      if (block) { thr = -1; limit = 0; }
    }
    if ((v.ai === 'police' || v.ai === 'uber') && d < (v.ai === 'police' && !Vh.cur ? 7 : 5)) thr = -0.5;
    if (v.speed > limit) thr = -0.4;
    if (v.finished) thr = -1;
    v.physics(dt, thr, steer);
    if (v.root.userData.lights) { var on = Math.floor(G.time * 6) % 2; v.root.userData.lights[0].visible = !!on; v.root.userData.lights[1].visible = !on; }
  }
  Vh.cur = null;
  Vh.update = function (dt) {
    var cull = G.Q[G.qualityLevel()].far * 0.6, pp = G.player.root.position;
    for (var i = Vh.list.length - 1; i >= 0; i--) {
      var v = Vh.list[i]; if (v === Vh.cur) continue;
      var dp = G.dist2(v.root.position.x, v.root.position.z, pp.x, pp.z);
      if (!v.ai) { v.root.visible = dp < cull; if (Math.abs(v.speed) > 0.05) v.physics(dt, 0, 0); continue; }
      v.root.visible = dp < cull || v.ai === 'police' || v.ai === 'race';
      if (v.ai === 'road' && dp > 120) continue; // بعيدة: تستنى
      if (v.ai === 'parked') continue;
      aiDrive(v, dt);
    }
  };
  Vh.nearest = function (x, z, max) {
    var best = null, bd = max || 3;
    Vh.list.forEach(function (v) { if (v.ai === 'police' || v.ai === 'race' || v.ai === 'uber' || v.ai === 'parked') return; var p = v.root.position, d = G.dist2(x, z, p.x, p.z) - v.T.len * 0.5; if (d < bd) { bd = d; best = v; } });
    return best;
  };
  Vh.policeCars = [];
  Vh.updatePolice = function (lv) {
    var want = lv >= 3 ? (lv >= 5 ? 2 : 1) : 0;
    while (Vh.policeCars.length < want) {
      var pp = G.player.root.position, p = { x: pp.x, z: pp.z };
      for (var n = 0; n < 16; n++) { var a = Math.random() * 6.28; p = { x: pp.x + Math.cos(a) * 45, z: pp.z + Math.sin(a) * 45 }; if (G.world.isRoad(p.x, p.z) && !G.world.inside(p.x, p.z) && Math.abs(p.x) < 190 && Math.abs(p.z) < 190) break; }
      Vh.policeCars.push(new Vehicle({ type: 'police', x: p.x, z: p.z, ai: 'police' }));
    }
    while (Vh.policeCars.length > want) Vh.policeCars.pop().remove();
  };
})();
