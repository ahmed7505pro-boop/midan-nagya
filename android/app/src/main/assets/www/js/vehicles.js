// vehicles.js — موتوسيكلات وتكاتك وميكروباصات وعربيات بشكل مدور، الزحمة على الشوارع، البوكس
'use strict';
(function () {
  var Vh = G.veh = { list: [] };
  var P = function () { return G.actors.P.apply(null, arguments); };
  var SPH = new THREE.SphereGeometry(0.5, 10, 7), CYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12), BOX = new THREE.BoxGeometry(1, 1, 1);
  var TIRE = new THREE.TorusGeometry(0.3, 0.085, 6, 14), HCYL = new THREE.CylinderGeometry(0.5, 0.5, 1, 12, 1, false, 0, Math.PI);

  // جنب العربية: شكل ثنائي بيتمد بالعرض بحواف مدورة (z للطول، y للارتفاع)
  function side(pts, width, bevel) {
    var s = new THREE.Shape(); s.moveTo(pts[0][0], pts[0][1]);
    for (var i = 1; i < pts.length; i++) {
      var p = pts[i];
      if (p.length === 4) s.quadraticCurveTo(p[2], p[3], p[0], p[1]); else s.lineTo(p[0], p[1]);
    }
    var g = new THREE.ExtrudeGeometry(s, { depth: width - bevel * 2, bevelEnabled: true, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 6 });
    g.translate(0, 0, -(width - bevel * 2) / 2);
    g.rotateY(-Math.PI / 2); // الطول يبقى على z
    g.deleteAttribute('uv');
    return g;
  }
  function wheel(p, x, y, z, r) {
    p.push(P(TIRE, '#151515', x, y, z, r / 0.3, r / 0.3, 1.4, 0, Math.PI / 2, 0));
    p.push(P(CYL, '#b8b8b8', x, y, z, r * 1.0, 0.12, r * 1.0, 0, 0, Math.PI / 2));
  }

  G.VTYPES = {
    bike: { name: 'موتوسيكل صيني', max: 21, acc: 13, turn: 2.5, r: 0.6, len: 0.9, price: 2000, seat: { y: 0.92, z: -0.2, x: 0 }, ride: true },
    sport: { name: 'موتوسيكل سبور', max: 28, acc: 17, turn: 2.6, r: 0.6, len: 0.9, price: 5000, seat: { y: 0.98, z: -0.25, x: 0 }, ride: true },
    tuktuk: { name: 'توكتوك', max: 15, acc: 8, turn: 2.1, r: 0.9, len: 1.1, price: 3500, seat: { y: 0.82, z: 0.45, x: 0 }, ride: true },
    car: { name: 'عربية ١٢٨', max: 20, acc: 9, turn: 1.8, r: 1.0, len: 1.6, price: 8000, seat: { y: 0.5, z: 0.05, x: 0.36 } },
    bus: { name: 'ميكروباص', max: 16, acc: 6, turn: 1.4, r: 1.2, len: 2.2, price: 0, seat: { y: 0.98, z: 1.45, x: 0.45 } },
    police: { name: 'بوكس شرطة', max: 22, acc: 11, turn: 2.0, r: 1.1, len: 1.8, price: 0, seat: { y: 0.6, z: 0.2, x: 0.4 } }
  };

  var cache = {};
  function geo(type, color) {
    var key = type + color; if (cache[key]) return cache[key];
    var p = [], c = color, g;
    if (type === 'bike' || type === 'sport') {
      wheel(p, 0, 0.36, 0.72, 0.33); wheel(p, 0, 0.36, -0.68, 0.33);
      p.push(P(CYL, '#777', 0, 0.62, 0, 0.09, 1.25, 0.09, Math.PI / 2 - 0.25, 0, 0));
      p.push(P(SPH, c, 0, 0.88, 0.28, 0.34, 0.26, 0.62));                  // التانك
      p.push(P(new THREE.CapsuleGeometry(0.15, 0.6, 3, 8), '#1b1b1b', 0, 0.86, -0.32, 1, 1, 1, Math.PI / 2, 0, 0)); // الكرسي
      p.push(P(CYL, '#888', 0, 0.82, 0.6, 0.06, 0.62, 0.06, -0.35, 0, 0));
      p.push(P(CYL, '#222', 0, 1.13, 0.68, 0.05, 0.72, 0.05, 0, 0, Math.PI / 2));
      p.push(P(SPH, '#ffe9a8', 0, 1.0, 0.82, 0.18, 0.18, 0.12));
      p.push(P(SPH, '#555', 0, 0.5, -0.05, 0.36, 0.32, 0.5));               // الموتور
      p.push(P(CYL, '#9a9a9a', 0.17, 0.42, -0.55, 0.09, 0.7, 0.09, Math.PI / 2, 0, 0)); // الشكمان
      if (type === 'sport') p.push(P(SPH, c, 0, 0.98, 0.55, 0.36, 0.42, 0.5));
      p.push(P(SPH, c, 0, 0.62, -0.72, 0.2, 0.12, 0.5));
    } else if (type === 'tuktuk') {
      wheel(p, 0, 0.27, 1.05, 0.26); wheel(p, 0.62, 0.27, -0.55, 0.26); wheel(p, -0.62, 0.27, -0.55, 0.26);
      g = side([[-1.15, 0.35], [-1.15, 1.0], [-0.2, 1.0], [0.5, 1.05], [0.95, 1.2, 0.95, 0.95], [1.05, 0.55], [0.9, 0.3, 1.05, 0.3], [-1.15, 0.35]], 1.3, 0.08); p.push({ g: g, c: c, b: 0 });
      p.push(P(HCYL, '#1b1b1b', 0, 1.6, -0.1, 0.68, 2.3, 0.45, 0, 0, Math.PI / 2));    // السقف المدور
      [[0.6, 0.85], [-0.6, 0.85], [0.6, -1.05], [-0.6, -1.05]].forEach(function (q) { p.push(P(CYL, '#1b1b1b', q[0], 1.35, q[1], 0.05, 0.7, 0.05)); });
      p.push(P(BOX, '#a6d0e8', 0, 1.35, 0.98, 1.1, 0.5, 0.03));
      p.push(P(new THREE.CapsuleGeometry(0.18, 0.8, 3, 8), '#6b3a2a', 0, 1.05, -0.55, 1, 1, 1, 0, 0, Math.PI / 2)); // كنبة الركاب
      p.push(P(SPH, '#ffe9a8', 0, 0.95, 1.08, 0.16, 0.16, 0.1));
      p.push(P(CYL, '#222', 0, 1.15, 0.8, 0.04, 0.6, 0.04, 0, 0, Math.PI / 2));
      p.push(P(BOX, '#ffcc29', 0, 1.82, -1.08, 1.2, 0.1, 0.04));
    } else if (type === 'car' || type === 'police') {
      var wc = type === 'police' ? '#4a6a80' : '#2f3b44';
      wheel(p, 0.74, 0.34, 1.15, 0.33); wheel(p, -0.74, 0.34, 1.15, 0.33); wheel(p, 0.74, 0.34, -1.15, 0.33); wheel(p, -0.74, 0.34, -1.15, 0.33);
      g = side([[-1.95, 0.35], [-2.0, 0.8], [-1.35, 0.88], [-0.75, 1.42, -1.2, 1.4], [0.45, 1.45], [1.05, 0.9, 0.95, 1.4], [1.95, 0.82], [2.0, 0.4, 2.05, 0.75], [-1.95, 0.35]], 1.62, 0.1); p.push({ g: g, c: c, b: 0 });
      g = side([[-1.15, 0.95], [-0.72, 1.36, -1.0, 1.33], [0.42, 1.39], [0.92, 0.95, 0.85, 1.32], [-1.15, 0.95]], 1.66, 0.02); p.push({ g: g, c: wc, b: 0 }); // الشبابيك
      p.push(P(SPH, '#fff6cc', 0.55, 0.72, 1.98, 0.24, 0.16, 0.1)); p.push(P(SPH, '#fff6cc', -0.55, 0.72, 1.98, 0.24, 0.16, 0.1));
      p.push(P(SPH, '#d62828', 0.6, 0.72, -1.98, 0.22, 0.14, 0.1)); p.push(P(SPH, '#d62828', -0.6, 0.72, -1.98, 0.22, 0.14, 0.1));
      p.push(P(CYL, '#aaa', 0, 0.45, 2.02, 0.12, 1.6, 0.12, 0, 0, Math.PI / 2)); p.push(P(CYL, '#aaa', 0, 0.45, -2.0, 0.12, 1.6, 0.12, 0, 0, Math.PI / 2));
      if (type === 'police') { p.push(P(BOX, '#264d8c', 0, 0.68, 0, 1.66, 0.18, 3.9)); p.push(P(BOX, '#222', 0, 1.52, -0.1, 1.1, 0.12, 0.35)); }
    } else if (type === 'bus') {
      wheel(p, 0.92, 0.4, 1.5, 0.38); wheel(p, -0.92, 0.4, 1.5, 0.38); wheel(p, 0.92, 0.4, -1.5, 0.38); wheel(p, -0.92, 0.4, -1.5, 0.38);
      g = side([[-2.3, 0.4], [-2.35, 2.05, -2.4, 1.3], [-1.9, 2.2], [1.45, 2.2], [2.25, 1.35, 2.1, 2.05], [2.35, 0.95], [2.3, 0.4], [-2.3, 0.4]], 1.95, 0.12); p.push({ g: g, c: c, b: 0 });
      g = side([[-2.1, 1.35], [1.55, 1.35], [1.65, 2.0], [-2.0, 2.0], [-2.1, 1.35]], 1.99, 0.02); p.push({ g: g, c: '#4f6b80', b: 0 });
      g = side([[1.7, 1.35], [2.2, 1.35], [1.62, 2.02], [1.7, 1.35]], 1.8, 0.02); p.push({ g: g, c: '#4f6b80', b: 0 });
      p.push(P(BOX, '#2f5fa7', 0, 0.85, 0, 2.0, 0.16, 4.5));
      p.push(P(BOX, '#3a3a3a', 0, 2.32, -0.6, 1.7, 0.12, 2.6));
      for (var k = 0; k < 3; k++) p.push(P(BOX, G.pick(['#c8442e', '#2f8f5e', '#e9c46a', '#555']), G.rand(-0.5, 0.5), 2.55, -1.5 + k * 0.9, 0.7, 0.4, 0.6));
      p.push(P(SPH, '#fff6cc', 0.65, 0.8, 2.33, 0.25, 0.2, 0.1)); p.push(P(SPH, '#fff6cc', -0.65, 0.8, 2.33, 0.25, 0.2, 0.1));
    }
    return (cache[key] = G.actors.bake(p));
  }
  function model(type, color) {
    var c = color || (type === 'bike' ? '#2f5fa7' : type === 'sport' ? '#c8442e' : type === 'tuktuk' ? G.pick(['#c8442e', '#2f5fa7', '#1f8a83', '#7a2d5a']) : type === 'bus' ? '#f2f0ea' : type === 'police' ? '#f2f0ea' : G.pick(['#e8e2cf', '#c8442e', '#2f5fa7', '#d8b23a', '#3a3a3a']));
    var g = new THREE.Group(), m = new THREE.Mesh(geo(type, c), G.world.flatMat); m.castShadow = true; g.add(m);
    if (type === 'police') {
      var l1 = new THREE.Mesh(new THREE.SphereGeometry(0.18, 8, 5), new THREE.MeshBasicMaterial({ color: 0xff2b2b })), l2 = new THREE.Mesh(l1.geometry, new THREE.MeshBasicMaterial({ color: 0x2b5bff }));
      l1.position.set(0.3, 1.62, -0.1); l2.position.set(-0.3, 1.62, -0.1); g.add(l1); g.add(l2); g.userData.lights = [l1, l2];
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
    var lean = T.ride && this.type !== 'tuktuk' ? -this.steer * sf * 0.35 : 0;
    this.root.rotation.z = G.lerp(this.root.rotation.z, lean, dt * 6);
    if (Math.abs(this.speed) > 4) {
      var A = G.actors.list;
      for (var j = 0; j < A.length; j++) {
        var a = A[j]; if (a.inVeh || a.dead() || a === G.player) continue;
        var ap = a.root.position, ex = ap.x - p.x, ez = ap.z - p.z; if (Math.abs(ex) > 4 || Math.abs(ez) > 4) continue;
        var ed = Math.sqrt(ex * ex + ez * ez);
        if (ed < T.r + T.len * 0.8) {
          if (a.kind === 'friend' || a.kind === 'sitter' || this !== Vh.cur) { a.move(ex / ed * 1.5, ez / ed * 1.5); continue; }
          a.takeHit(Math.abs(this.speed) * 3, ex / ed, ez / ed, this === Vh.cur ? G.player : null); this.speed *= 0.7;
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
    var types = ['bus', 'car', 'tuktuk', 'bus', 'car', 'tuktuk', 'bike', 'car'], roads = G.world.roads.filter(function (r) { return r.type !== 'alley'; });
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
    if (v.ai === 'police') { tgt = [pp.x, pp.z]; limit = v.T.max * 0.85; }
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
    if (v.ai === 'police' && d < 5) thr = -0.5;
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
      aiDrive(v, dt);
    }
  };
  Vh.nearest = function (x, z, max) {
    var best = null, bd = max || 3;
    Vh.list.forEach(function (v) { if (v.ai === 'police' || v.ai === 'race') return; var p = v.root.position, d = G.dist2(x, z, p.x, p.z) - v.T.len * 0.5; if (d < bd) { bd = d; best = v; } });
    return best;
  };
  Vh.policeCars = [];
  Vh.updatePolice = function (lv) {
    var want = lv >= 2 ? Math.min(lv - 1, 2) : 0;
    while (Vh.policeCars.length < want) {
      var pp = G.player.root.position, p = { x: pp.x, z: pp.z };
      for (var n = 0; n < 16; n++) { var a = Math.random() * 6.28; p = { x: pp.x + Math.cos(a) * 45, z: pp.z + Math.sin(a) * 45 }; if (G.world.isRoad(p.x, p.z) && !G.world.inside(p.x, p.z) && Math.abs(p.x) < 190 && Math.abs(p.z) < 190) break; }
      Vh.policeCars.push(new Vehicle({ type: 'police', x: p.x, z: p.z, ai: 'police' }));
    }
    while (Vh.policeCars.length > want) Vh.policeCars.pop().remove();
  };
})();
