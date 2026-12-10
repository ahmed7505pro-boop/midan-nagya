// vehicles.js — الموتوسيكلات والتكاتك والميكروباصات والعربيات + الزحمة والبوكس
'use strict';
(function () {
  var Vh = G.veh = { list: [] };
  var BOX = new THREE.BoxGeometry(1, 1, 1), WHEEL = new THREE.CylinderGeometry(1, 1, 1, 10);
  WHEEL.rotateZ(Math.PI / 2);
  function cm(h) { return G.mat('c_' + h, h); }
  function bx(g, w, h, d, x, y, z, c) { var m = new THREE.Mesh(BOX, cm(c)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; }
  function wheel(g, r, w, x, y, z, list) { var m = new THREE.Mesh(WHEEL, cm('#151515')); m.scale.set(w, r, r); m.position.set(x, y, z); g.add(m); list.push(m); return m; }

  G.VTYPES = {
    bike: { name: 'موتوسيكل صيني', max: 21, acc: 13, turn: 2.5, r: 0.6, len: 0.9, price: 2000, seatY: 0.35, show: true },
    sport: { name: 'موتوسيكل سبور', max: 28, acc: 17, turn: 2.6, r: 0.6, len: 0.9, price: 5000, seatY: 0.4, show: true },
    tuktuk: { name: 'توكتوك', max: 15, acc: 8, turn: 2.1, r: 0.9, len: 1.1, price: 3500, seatY: 0.45, show: true },
    car: { name: 'عربية ١٢٨', max: 20, acc: 9, turn: 1.8, r: 1.0, len: 1.6, price: 8000, seatY: 0.2, show: false },
    bus: { name: 'ميكروباص', max: 16, acc: 6, turn: 1.4, r: 1.2, len: 2.2, price: 0, seatY: 0.6, show: false },
    police: { name: 'بوكس شرطة', max: 22, acc: 11, turn: 2.0, r: 1.1, len: 1.8, price: 0, seatY: 0.3, show: false }
  };

  function model(type, color) {
    var g = new THREE.Group(), wh = [], c = color;
    if (type === 'bike' || type === 'sport') {
      c = c || (type === 'sport' ? '#c8442e' : '#2f5fa7');
      wheel(g, 0.32, 0.12, 0, 0.32, 0.75, wh); wheel(g, 0.32, 0.12, 0, 0.32, -0.7, wh);
      bx(g, 0.3, 0.35, 1.1, 0, 0.62, 0, c); bx(g, 0.32, 0.12, 0.7, 0, 0.86, -0.2, '#1b1b1b');
      bx(g, 0.08, 0.6, 0.08, 0, 0.75, 0.68, '#888'); bx(g, 0.75, 0.06, 0.06, 0, 1.08, 0.62, '#222');
      bx(g, 0.2, 0.15, 0.1, 0, 0.95, 0.78, '#ffe9a8');
      if (type === 'sport') bx(g, 0.34, 0.3, 0.4, 0, 0.88, 0.45, c);
    } else if (type === 'tuktuk') {
      c = c || G.pick(['#c8442e', '#2f5fa7', '#1f8a83', '#7a2d5a']);
      wheel(g, 0.25, 0.14, 0, 0.25, 1.0, wh); wheel(g, 0.25, 0.14, 0.62, 0.25, -0.55, wh); wheel(g, 0.25, 0.14, -0.62, 0.25, -0.55, wh);
      bx(g, 1.3, 0.5, 1.6, 0, 0.6, -0.3, c); bx(g, 0.5, 0.6, 0.5, 0, 0.75, 0.75, c);
      bx(g, 1.32, 0.08, 2.2, 0, 1.85, 0, '#1b1b1b'); bx(g, 0.06, 1.0, 0.06, 0.62, 1.35, 0.9, '#1b1b1b'); bx(g, 0.06, 1.0, 0.06, -0.62, 1.35, 0.9, '#1b1b1b');
      bx(g, 0.06, 1.0, 0.06, 0.62, 1.35, -1.05, '#1b1b1b'); bx(g, 0.06, 1.0, 0.06, -0.62, 1.35, -1.05, '#1b1b1b');
      bx(g, 1.2, 0.5, 0.04, 0, 1.45, 0.95, '#a6d0e8'); bx(g, 1.1, 0.25, 0.5, 0, 0.98, -0.6, '#6b3a2a');
      bx(g, 1.3, 0.12, 0.05, 0, 1.75, -1.08, '#ffcc29');
    } else if (type === 'car') {
      c = c || G.pick(['#e8e2cf', '#c8442e', '#2f5fa7', '#d8b23a', '#3a3a3a']);
      wheel(g, 0.32, 0.2, 0.78, 0.32, 1.1, wh); wheel(g, 0.32, 0.2, -0.78, 0.32, 1.1, wh); wheel(g, 0.32, 0.2, 0.78, 0.32, -1.1, wh); wheel(g, 0.32, 0.2, -0.78, 0.32, -1.1, wh);
      bx(g, 1.6, 0.55, 3.6, 0, 0.65, 0, c); bx(g, 1.45, 0.5, 1.8, 0, 1.18, -0.2, c);
      bx(g, 1.47, 0.36, 1.6, 0, 1.18, -0.2, '#8fb3c9'); bx(g, 1.62, 0.12, 0.1, 0, 0.6, 1.82, '#aaa');
      bx(g, 0.3, 0.15, 0.05, 0.55, 0.75, 1.81, '#fff6cc'); bx(g, 0.3, 0.15, 0.05, -0.55, 0.75, 1.81, '#fff6cc');
    } else if (type === 'bus') {
      c = c || '#f2f0ea';
      wheel(g, 0.38, 0.25, 0.95, 0.38, 1.5, wh); wheel(g, 0.38, 0.25, -0.95, 0.38, 1.5, wh); wheel(g, 0.38, 0.25, 0.95, 0.38, -1.5, wh); wheel(g, 0.38, 0.25, -0.95, 0.38, -1.5, wh);
      bx(g, 2, 1.9, 4.6, 0, 1.35, 0, c); bx(g, 2.02, 0.5, 4.2, 0, 1.75, -0.15, '#5f7f95');
      bx(g, 2.03, 0.18, 4.62, 0, 0.75, 0, '#2f5fa7'); bx(g, 1.8, 0.6, 0.05, 0, 1.7, 2.31, '#8fb3c9');
      bx(g, 1.9, 0.3, 2.8, 0, 2.45, -0.6, '#3a3a3a');
    } else if (type === 'police') {
      wheel(g, 0.34, 0.22, 0.85, 0.34, 1.2, wh); wheel(g, 0.34, 0.22, -0.85, 0.34, 1.2, wh); wheel(g, 0.34, 0.22, 0.85, 0.34, -1.2, wh); wheel(g, 0.34, 0.22, -0.85, 0.34, -1.2, wh);
      bx(g, 1.8, 0.7, 4, 0, 0.8, 0, '#f2f0ea'); bx(g, 1.7, 0.7, 1.8, 0, 1.45, 0.3, '#f2f0ea');
      bx(g, 1.72, 0.4, 1.6, 0, 1.45, 0.3, '#4a6a80'); bx(g, 1.82, 0.25, 4.02, 0, 0.95, 0, '#264d8c');
      bx(g, 1.8, 0.6, 2, 0, 1.2, -1, '#264d8c');
      var l1 = bx(g, 0.5, 0.18, 0.3, 0.35, 1.9, 0.3, '#ff2b2b'), l2 = bx(g, 0.5, 0.18, 0.3, -0.35, 1.9, 0.3, '#2b5bff');
      g.userData.lights = [l1, l2];
    }
    g.userData.wheels = wh;
    return g;
  }

  function Vehicle(o) {
    this.type = o.type; this.T = G.VTYPES[o.type]; this.color = o.color;
    this.root = model(o.type, o.color); this.root.position.set(o.x, 0, o.z);
    this.yaw = o.yaw || 0; this.speed = 0; this.steer = 0;
    this.driver = null; this.ai = o.ai || null; this.owned = !!o.owned; this.friendly = !!o.friendly;
    this.ownedIdx = o.ownedIdx; this.tag = o.tag || '';
    this.wp = 0; this.aiSpeed = o.aiSpeed || 10;
    if (o.ai) { this.aiDriver = G.actors.makeModel({ shirt: G.pick(['#555', '#e9e2d0', '#8a6a4a']), mustache: true }); this.aiDriver.position.set(this.type === 'bus' ? 0.5 : 0, this.T.seatY + 0.1, this.type === 'bus' ? 1.6 : 0); this.aiDriver.userData.lp.rotation.x = this.aiDriver.userData.rp.rotation.x = -1.3; this.root.add(this.aiDriver); }
    G.scene.add(this.root); Vh.list.push(this);
  }
  Vh.Vehicle = Vehicle;
  Vehicle.prototype.remove = function () { G.scene.remove(this.root); var i = Vh.list.indexOf(this); if (i >= 0) Vh.list.splice(i, 1); };
  Vehicle.prototype.pos = function () { return this.root.position; };

  // حركة وتصادم بدائرتين (قدام وورا)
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
    var r1 = G.world.collide(nx + fx * T.len, nz + fz * T.len, T.r);
    var cx = r1.x - fx * T.len, cz = r1.z - fz * T.len;
    var r2 = G.world.collide(cx - fx * T.len, cz - fz * T.len, T.r);
    cx = r2.x + fx * T.len; cz = r2.z + fz * T.len;
    var hit = r1.hit || r2.hit;
    // تصادم مع العربيات التانية
    for (var i = 0; i < Vh.list.length; i++) {
      var o = Vh.list[i]; if (o === this) continue;
      var q = o.root.position, dx = cx - q.x, dz = cz - q.z, d = Math.sqrt(dx * dx + dz * dz), R = T.r + o.T.r + 0.6;
      if (d < R && d > 0.01) { cx = q.x + dx / d * R; cz = q.z + dz / d * R; hit = true; o.speed *= 0.6; }
    }
    if (hit && Math.abs(this.speed) > 3) { if (this === Vh.cur && Math.abs(this.speed) > 9) G.audio.hit(); this.speed *= -0.25; }
    p.x = cx; p.z = cz;
    this.root.rotation.y = this.yaw;
    var lean = (this.type === 'bike' || this.type === 'sport') ? -this.steer * sf * 0.35 : 0;
    this.root.rotation.z = G.lerp(this.root.rotation.z, lean, dt * 6);
    var wh = this.root.userData.wheels; for (var w = 0; w < wh.length; w++) wh[w].rotation.x += this.speed * dt * 2.5;
    // دهس خيالي: الناس بتدوخ وتقع
    if (Math.abs(this.speed) > 4) {
      var A = G.actors.list;
      for (var j = 0; j < A.length; j++) {
        var a = A[j]; if (a.inVeh || a.ko() || a === G.player) continue;
        var ap = a.root.position, ex = ap.x - p.x, ez = ap.z - p.z, ed = Math.sqrt(ex * ex + ez * ez);
        if (ed < T.r + T.len * 0.8) {
          if (a.kind === 'friend') { a.move(ex / ed * 1.5, ez / ed * 1.5); continue; }
          a.takeHit(30, ex / ed, ez / ed, this === Vh.cur ? G.player : null); this.speed *= 0.7;
        }
      }
    }
  };

  Vh.spawn = function (o) { return new Vehicle(o); };
  Vh.model = model;

  // ---------- طرق الزحمة (يمين الطريق) ----------
  function loop(d, cw) {
    var pts = [[-d, -d], [d, -d], [d, d], [-d, d]];
    if (!cw) pts.reverse();
    // نزحزح المسار لليمين حسب الاتجاه
    var out = [];
    for (var i = 0; i < pts.length; i++) {
      var a = pts[i], b = pts[(i + 1) % pts.length], dx = Math.sign(b[0] - a[0]), dz = Math.sign(b[1] - a[1]);
      var ox = -dz * 3, oz = dx * 3; // يمين اتجاه الحركة
      out.push([a[0] + ox + dx * 4, a[1] + oz + dz * 4]); out.push([b[0] + ox - dx * 4, b[1] + oz - dz * 4]);
    }
    return out;
  }
  Vh.paths = [loop(60, true), loop(60, false)];
  Vh.spawnTraffic = function (n) {
    var types = ['bus', 'car', 'bus', 'tuktuk', 'car', 'bus'];
    for (var i = 0; i < n; i++) {
      var path = Vh.paths[i % 2], k = Math.floor(Math.random() * path.length), p = path[k];
      var v = new Vehicle({ type: types[i % types.length], x: p[0], z: p[1], ai: path, aiSpeed: G.rand(8, 11) });
      v.wp = (k + 1) % path.length;
      var q = path[v.wp]; v.yaw = Math.atan2(q[0] - p[0], q[1] - p[1]);
    }
  };

  function aiDrive(v, dt) {
    var tgt, P = G.player, pp = P.root.position, p = v.root.position;
    if (v.ai === 'police') tgt = [pp.x, pp.z];
    else if (v.ai === 'race') tgt = v.racePts[v.wp];
    else tgt = v.ai[v.wp];
    var dx = tgt[0] - p.x, dz = tgt[1] - p.z, d = Math.sqrt(dx * dx + dz * dz);
    if (v.ai !== 'police' && d < (v.ai === 'race' ? 7 : 5)) {
      v.wp++;
      if (v.ai === 'race') { if (v.wp >= v.racePts.length) { v.finished = true; v.wp = v.racePts.length - 1; } }
      else v.wp %= v.ai.length;
    }
    var want = Math.atan2(dx, dz), diff = ((want - v.yaw + Math.PI * 3) % (Math.PI * 2)) - Math.PI;
    var steer = G.clamp(-diff * 2, -1, 1), thr = 1, limit = v.ai === 'race' ? v.raceMax : v.ai === 'police' ? v.T.max * 0.85 : v.aiSpeed;
    // يقف لو فيه حد قدامه
    if (v.ai !== 'police' && v.ai !== 'race') {
      var fx = Math.sin(v.yaw), fz = Math.cos(v.yaw), block = false;
      var check = function (q) { var ex = q.x - p.x, ez = q.z - p.z, ahead = ex * fx + ez * fz, side = Math.abs(ex * fz - ez * fx); return ahead > 0 && ahead < 7 + v.T.len && side < 2; };
      if (check(pp)) block = true;
      for (var i = 0; i < Vh.list.length && !block; i++) if (Vh.list[i] !== v && check(Vh.list[i].root.position)) block = true;
      if (block) { thr = -1; limit = 0; }
    }
    if (v.ai === 'police' && d < 5) { thr = -0.5; }
    if (v.speed > limit) thr = -0.4;
    if (v.finished) { thr = -1; }
    v.physics(dt, thr, steer);
    if (v.root.userData.lights) { var on = Math.floor(G.time * 6) % 2; v.root.userData.lights[0].visible = !!on; v.root.userData.lights[1].visible = !on; }
  }

  Vh.cur = null;
  Vh.update = function (dt) {
    var cull = G.Q[G.qualityLevel()].far * 0.6, pp = G.player.root.position;
    for (var i = Vh.list.length - 1; i >= 0; i--) {
      var v = Vh.list[i];
      if (v === Vh.cur) continue;
      if (!v.ai) v.root.visible = G.dist2(v.root.position.x, v.root.position.z, pp.x, pp.z) < cull;
      if (v.ai) {
        var dp = G.dist2(v.root.position.x, v.root.position.z, G.player.root.position.x, G.player.root.position.z);
        if (dp > 100 && v.ai !== 'race' && v.ai !== 'police') { v.root.visible = false; continue; }
        v.root.visible = dp < cull || v.ai === 'police' || v.ai === 'race'; aiDrive(v, dt);
      } else if (Math.abs(v.speed) > 0.05) v.physics(dt, 0, 0);
    }
  };
  Vh.nearest = function (x, z, max) {
    var best = null, bd = max || 3;
    Vh.list.forEach(function (v) { if (v.ai === 'police' || v.ai === 'race') return; var p = v.root.position, d = G.dist2(x, z, p.x, p.z) - v.T.len * 0.5; if (d < bd) { bd = d; best = v; } });
    return best;
  };

  // ---------- البوكس في المطاردة ----------
  Vh.policeCars = [];
  Vh.updatePolice = function (lv) {
    var want = lv >= 2 ? Math.min(lv - 1, 2) : 0;
    while (Vh.policeCars.length < want) {
      var pp = G.player.root.position, a = Math.random() * 6.28, p;
      for (var n = 0; n < 12; n++) { p = { x: pp.x + Math.cos(a) * 45, z: pp.z + Math.sin(a) * 45 }; if (G.world.isRoad(p.x, p.z) && !G.world.inside(p.x, p.z)) break; a += 0.5; }
      var v = new Vehicle({ type: 'police', x: G.clamp(p.x, -110, 110), z: G.clamp(p.z, -110, 110), ai: 'police' });
      Vh.policeCars.push(v);
    }
    while (Vh.policeCars.length > want) Vh.policeCars.pop().remove();
  };
})();
