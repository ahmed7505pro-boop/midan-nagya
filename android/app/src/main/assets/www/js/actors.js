// actors.js — الشخصيات: الموديلات، العناصر، القتال الخيالي، السكان، الشرطة، العصابة
'use strict';
(function () {
  var A = G.actors = { list: [] };
  var BOX = new THREE.BoxGeometry(1, 1, 1);
  function cm(hex) { return G.mat('c_' + hex, hex); }
  function part(parent, w, h, d, x, y, z, hex) {
    var m = new THREE.Mesh(BOX, cm(hex)); m.scale.set(w, h, d); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m;
  }

  // ---------- العناصر (شكل كرتوني بسيط) ----------
  G.WEAP = {
    fist: { name: 'إيدك', dmg: 8, range: 1.4, cd: 0.45, price: 0 },
    matwa: { name: 'مطوة', dmg: 12, range: 1.5, cd: 0.4, price: 150 },
    khashaba: { name: 'خشبة', dmg: 16, range: 1.9, cd: 0.6, price: 80 },
    sanga: { name: 'سنجة', dmg: 22, range: 2.0, cd: 0.7, price: 400 },
    satoor: { name: 'ساطور', dmg: 26, range: 1.7, cd: 0.8, price: 600 }
  };
  A.weaponModel = function (type) {
    var g = new THREE.Group();
    if (type === 'matwa') {
      part(g, 0.05, 0.05, 0.18, 0, 0, 0.06, '#1d1d1d'); part(g, 0.06, 0.06, 0.03, 0, 0, 0.16, '#c9c9c9');
      part(g, 0.015, 0.05, 0.2, 0, 0.005, 0.27, '#e6e6e6'); var tip = part(g, 0.015, 0.035, 0.06, 0, 0.012, 0.39, '#e6e6e6'); tip.rotation.x = 0.4;
    } else if (type === 'khashaba') {
      var c = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.028, 0.9, 6), cm('#c9a06a')); c.rotation.x = Math.PI / 2; c.position.z = 0.36; g.add(c);
      part(g, 0.07, 0.07, 0.04, 0, 0, -0.1, '#b48a55');
    } else if (type === 'sanga') {
      part(g, 0.05, 0.06, 0.2, 0, 0, 0.04, '#1d1d1d');
      for (var i = 0; i < 4; i++) { var s = part(g, 0.015, 0.09 + i * 0.012, 0.2, 0, 0.02 + i * i * 0.012, 0.22 + i * 0.18, '#e0e0e0'); s.rotation.x = -i * 0.12; }
    } else if (type === 'satoor') {
      var h = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.22, 6), cm('#7b4b2a')); h.rotation.x = Math.PI / 2; h.position.z = 0.05; g.add(h);
      part(g, 0.02, 0.22, 0.3, 0, -0.06, 0.3, '#d8d8d8'); part(g, 0.024, 0.03, 0.3, 0, 0.05, 0.3, '#555');
    }
    return g;
  };

  // ---------- موديل الشخصية ----------
  A.makeModel = function (o) {
    o = o || {};
    var skin = o.skin || G.pick(['#c68a5c', '#a8714a', '#d9a07a', '#8a5a3a']);
    var root = new THREE.Group(), body = new THREE.Group(); root.add(body);
    var lp = new THREE.Group(), rp = new THREE.Group(); lp.position.set(0.13, 0.9, 0); rp.position.set(-0.13, 0.9, 0);
    part(lp, 0.22, 0.88, 0.24, 0, -0.44, 0, o.pants || '#2b2b33'); part(rp, 0.22, 0.88, 0.24, 0, -0.44, 0, o.pants || '#2b2b33');
    part(lp, 0.24, 0.1, 0.32, 0, -0.86, 0.04, o.shoes || '#1a1a1a'); part(rp, 0.24, 0.1, 0.32, 0, -0.86, 0.04, o.shoes || '#1a1a1a');
    body.add(lp); body.add(rp);
    var torso = part(body, 0.52, 0.64, 0.3, 0, 1.22, 0, o.shirt || '#3d6fb6');
    if (o.robe) part(body, 0.56, 0.7, 0.34, 0, 0.75, 0, o.shirt);
    var la = new THREE.Group(), ra = new THREE.Group(); la.position.set(0.34, 1.5, 0); ra.position.set(-0.34, 1.5, 0);
    part(la, 0.16, 0.6, 0.18, 0, -0.3, 0, o.shirt || '#3d6fb6'); part(ra, 0.16, 0.6, 0.18, 0, -0.3, 0, o.shirt || '#3d6fb6');
    part(la, 0.14, 0.14, 0.14, 0, -0.66, 0, skin); part(ra, 0.14, 0.14, 0.14, 0, -0.66, 0, skin);
    body.add(la); body.add(ra);
    var hand = new THREE.Group(); hand.position.set(0, -0.68, 0.02); ra.add(hand);
    var head = new THREE.Group(); head.position.set(0, 1.74, 0); body.add(head);
    part(head, 0.34, 0.36, 0.34, 0, 0.02, 0, skin);
    part(head, 0.36, 0.1, 0.36, 0, 0.22, -0.01, o.hair || '#1b1410');
    part(head, 0.36, 0.2, 0.06, 0, 0.1, -0.17, o.hair || '#1b1410');
    part(head, 0.05, 0.05, 0.02, 0.08, 0.06, 0.175, '#111'); part(head, 0.05, 0.05, 0.02, -0.08, 0.06, 0.175, '#111');
    if (o.mustache) part(head, 0.16, 0.04, 0.03, 0, -0.04, 0.18, '#120d0a');
    if (o.beard) part(head, 0.3, 0.12, 0.05, 0, -0.12, 0.16, '#3a3a3a');
    var cap = null;
    if (o.cap) { cap = part(head, 0.38, 0.1, 0.38, 0, 0.27, 0, o.cap); part(head, 0.3, 0.03, 0.18, 0, 0.23, 0.24, o.cap); }
    if (o.hat) { part(head, 0.38, 0.14, 0.38, 0, 0.29, 0, o.hat); }
    root.userData = { body: body, lp: lp, rp: rp, la: la, ra: ra, head: head, hand: hand, torso: torso, weapon: null, wType: 'fist' };
    return root;
  };
  A.setWeapon = function (model, type) {
    var u = model.userData;
    if (u.wType === type && (u.weapon || type === 'fist')) return;
    if (u.weapon) { u.hand.remove(u.weapon); u.weapon = null; }
    u.wType = type;
    if (type && type !== 'fist') { u.weapon = A.weaponModel(type); u.hand.add(u.weapon); }
  };

  // اسم فوق الراس
  var labelCache = {};
  A.label = function (txt, color) {
    var k = txt + (color || '');
    if (!labelCache[k]) {
      var c = document.createElement('canvas'); c.width = 256; c.height = 64; var x = c.getContext('2d');
      x.fillStyle = 'rgba(27,23,20,.75)'; x.fillRect(20, 6, 216, 52);
      x.fillStyle = color || '#ffcc29'; x.font = 'bold 34px Cairo, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.direction = 'rtl';
      x.fillText(txt, 128, 34);
      var t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; labelCache[k] = t;
    }
    var s = new THREE.Sprite(new THREE.SpriteMaterial({ map: labelCache[k], depthTest: true, transparent: true }));
    s.scale.set(1.6, 0.4, 1); s.position.y = 2.35; return s;
  };

  // ---------- مؤثرات: كلام طاير ونجوم الدوخة ----------
  var fx = [];
  A.popup = function (txt, x, y, z, color) {
    var s = A.label(txt, color || '#fff'); s.position.set(x, y, z); s.scale.set(1.2, 0.3, 1);
    s.material = s.material.clone(); G.scene.add(s); fx.push({ s: s, t: 0 });
  };
  A.updateFx = function (dt) {
    for (var i = fx.length - 1; i >= 0; i--) {
      var f = fx[i]; f.t += dt; f.s.position.y += dt * 1.2; f.s.material.opacity = 1 - f.t;
      if (f.t > 1) { G.scene.remove(f.s); f.s.material.dispose(); fx.splice(i, 1); }
    }
  };
  var starG = new THREE.OctahedronGeometry(0.09, 0);
  function stars() {
    var g = new THREE.Group();
    for (var i = 0; i < 3; i++) { var m = new THREE.Mesh(starG, G.mat('star', '#ffd23a', { emissive: 0xffaa00, emissiveIntensity: 0.6 })); m.position.set(Math.cos(i * 2.1) * 0.35, 0, Math.sin(i * 2.1) * 0.35); g.add(m); }
    return g;
  }

  // ---------- الكائن الحي (لاعب أو شخصية) ----------
  function Actor(o) {
    this.kind = o.kind || 'resident';
    this.name = o.name || '';
    this.model = A.makeModel(o.look || {});
    this.root = this.model;
    this.root.position.set(o.x || 0, 0, o.z || 0);
    this.yaw = o.yaw || 0; this.root.rotation.y = this.yaw;
    this.hp = this.maxHp = o.hp || 60;
    this.speed = 0; this.walkT = Math.random() * 6; this.atkT = 0; this.cd = 0;
    this.state = 'idle'; this.koT = 0; this.weapon = o.weapon || 'fist';
    this.home = { x: o.x || 0, z: o.z || 0 }; this.target = null; this.fleeT = 0; this.talkT = 0;
    this.id = o.id || ''; this.lines = o.lines || null; this.dmgMul = o.dmgMul || 1;
    this.inVeh = null; this.defeated = false; this.r = 0.38;
    A.setWeapon(this.model, this.weapon);
    if (o.label) { this.lbl = A.label(o.label, o.labelColor); this.root.add(this.lbl); }
    G.scene.add(this.root);
    A.list.push(this);
  }
  A.Actor = Actor;
  Actor.prototype.remove = function () {
    G.scene.remove(this.root); var i = A.list.indexOf(this); if (i >= 0) A.list.splice(i, 1);
  };
  Actor.prototype.pos = function () { return this.root.position; };
  Actor.prototype.ko = function () { return this.state === 'ko'; };
  Actor.prototype.face = function (x, z, t) { this.yaw = G.angLerp(this.yaw, Math.atan2(x - this.root.position.x, z - this.root.position.z), t || 1); };
  Actor.prototype.move = function (dx, dz) {
    var p = this.root.position, r = G.world.collide(p.x + dx, p.z + dz, this.r);
    p.x = r.x; p.z = r.z; return r.hit;
  };
  Actor.prototype.attack = function () {
    if (this.cd > 0 || this.ko() || this.inVeh) return false;
    var W = G.WEAP[this.weapon] || G.WEAP.fist;
    this.cd = W.cd; this.atkT = 0.3; G.audio.swing(); this.atkCount = (this.atkCount || 0) + 1;
    var self = this, p = this.root.position, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), hitAny = false;
    A.list.forEach(function (t) {
      if (t === self || t.ko() || t.inVeh || t.kind === 'friend') return;
      if (self.kind !== 'player' && t.kind !== 'player') return; // الشخصيات بتضرب اللاعب بس
      var q = t.root.position, dx = q.x - p.x, dz = q.z - p.z, d = Math.sqrt(dx * dx + dz * dz);
      if (d > W.range + 0.3 || d < 0.01) return;
      if ((dx * fx + dz * fz) / d < 0.35) return;
      t.takeHit(W.dmg * self.dmgMul, dx / d, dz / d, self); hitAny = true;
    });
    if (this.kind === 'player' && G.net) G.net.tryHit(p, fx, fz, W);
    return hitAny;
  };
  var WORDS = ['طاخ!', 'بوم!', 'خد دي!', 'آه!'];
  Actor.prototype.takeHit = function (dmg, nx, nz, from) {
    if (this.ko()) return;
    this.hp -= dmg; G.audio.hit();
    var p = this.root.position;
    A.popup(G.pick(WORDS), p.x, 2.1, p.z, '#fff');
    this.knock = { x: nx * 5, z: nz * 5, t: 0.18 };
    this.hurtT = 0.25;
    if (this.onHit) this.onHit(from);
    if (this.hp <= 0) this.knockOut();
  };
  Actor.prototype.knockOut = function () {
    this.state = 'ko'; this.koT = this.kind === 'player' ? 2.5 : 7; this.hp = 0;
    if (!this.stars) { this.stars = stars(); this.stars.position.y = 0.6; this.root.add(this.stars); }
    this.stars.visible = true;
    var p = this.root.position; A.popup('دايخ...', p.x, 1.4, p.z, '#ffd23a');
    if (this.onKO) this.onKO();
  };
  Actor.prototype.wake = function () {
    this.state = 'idle'; this.hp = this.maxHp * 0.5; if (this.stars) this.stars.visible = false;
    this.model.userData.body.rotation.x = 0; this.model.userData.body.position.y = 0;
  };
  Actor.prototype.animate = function (dt) {
    var u = this.model.userData;
    if (this.knock) { this.move(this.knock.x * dt, this.knock.z * dt); this.knock.t -= dt; if (this.knock.t <= 0) this.knock = null; }
    if (this.cd > 0) this.cd -= dt;
    this.root.rotation.y = this.yaw;
    if (this.state === 'ko') {
      u.body.rotation.x = G.lerp(u.body.rotation.x, -Math.PI / 2, dt * 8); u.body.position.y = G.lerp(u.body.position.y, 0.2, dt * 8);
      if (this.stars) { this.stars.rotation.y += dt * 4; this.stars.position.set(0, 0.5, -1.7); }
      this.koT -= dt; if (this.koT <= 0 && this.kind !== 'player') this.wake();
      return;
    }
    if (this.inVeh) { u.lp.rotation.x = u.rp.rotation.x = -1.3; u.la.rotation.x = u.ra.rotation.x = -1.1; u.body.position.y = this.seatY || 0; return; }
    u.body.position.y = 0;
    var s = this.speed;
    if (s > 0.2) { this.walkT += dt * (2.5 + s * 1.6); var a = Math.sin(this.walkT) * Math.min(0.9, 0.25 + s * 0.12); u.lp.rotation.x = a; u.rp.rotation.x = -a; u.la.rotation.x = -a * 0.8; u.ra.rotation.x = a * 0.8; u.body.position.y = Math.abs(Math.cos(this.walkT)) * 0.05; }
    else { u.lp.rotation.x *= 0.8; u.rp.rotation.x *= 0.8; u.la.rotation.x *= 0.8; u.ra.rotation.x = u.ra.rotation.x * 0.8; this.walkT += dt; u.la.rotation.z = Math.sin(this.walkT * 1.5) * 0.03; }
    if (this.atkT > 0) { this.atkT -= dt; var k = 1 - this.atkT / 0.3; u.ra.rotation.x = -2.6 + k * 3.2; u.body.rotation.y = Math.sin(k * Math.PI) * -0.4; }
    else u.body.rotation.y *= 0.8;
    if (this.hurtT > 0) { this.hurtT -= dt; u.body.rotation.x = -0.25; } else u.body.rotation.x *= 0.8;
    if (this.talking) { u.head.rotation.x = Math.sin(G.time * 10) * 0.06; }
  };

  // ---------- مكان عشوائي على الرصيف ----------
  A.sidewalkPoint = function () {
    for (var n = 0; n < 20; n++) {
      var x, z;
      if (Math.random() < 0.5) { z = G.pick(G.world.roadsH) + G.pick([-7, 7]); x = G.rand(-108, 108); }
      else { x = G.pick(G.world.roadsV) + G.pick([-7, 7]); z = G.rand(-108, 108); }
      if (!G.world.inside(x, z) && G.dist2(x, z, 0, 0) > 9) return { x: x, z: z };
    }
    return { x: 7, z: 7 };
  };

  // ---------- الذكاء البسيط ----------
  var RES_LOOKS = [
    { shirt: '#e9e2d0', robe: true, mustache: true, hat: '#f2f0ea' },
    { shirt: '#6e4b8b', pants: '#333' }, { shirt: '#2f6b3a', pants: '#4b3b2b', cap: '#c8442e' },
    { shirt: '#3a3a3a', robe: true, hair: '#2a1f18' }, { shirt: '#c95b2e', pants: '#2b2b33', mustache: true },
    { shirt: '#6b8fa8', pants: '#1b2340' }, { shirt: '#8a6a4a', robe: true, beard: true, hat: '#e8e2cf' }
  ];
  var CHAT = ['صباح الفل يا معلم', 'إزيك يا بطل، منور المنطقة', 'الدنيا حر النهارده', 'وسّع يا عم الطريق', 'ربنا يسهلها', 'إنت ابن الحاج؟ ما شاء الله كبرت', 'الواد ده كان مسجون؟ بس جدع والله'];
  A.spawnResident = function () {
    var p = A.sidewalkPoint();
    var a = new Actor({ kind: 'resident', x: p.x, z: p.z, look: G.pick(RES_LOOKS), hp: 40 });
    a.target = A.sidewalkPoint();
    a.chat = G.pick(CHAT);
    a.onHit = function (from) { this.fleeT = 6; if (from !== G.player) return; G.game.crime(1, 'ضربت حد من أهل المنطقة'); G.S.rep = Math.max(0, G.S.rep - 1); };
    return a;
  };
  A.spawnPolice = function (x, z, chase) {
    var a = new Actor({ kind: 'police', x: x, z: z, hp: 70, weapon: 'khashaba', dmgMul: 0.4, look: { shirt: '#f2f0ea', pants: '#1b2340', cap: '#1b2340', mustache: true }, label: chase ? '' : '' });
    a.chase = !!chase; a.patrol = { x: x, z: z };
    a.onHit = function (from) { if (from === G.player) G.game.crime(1, 'ضربت عسكري!'); };
    return a;
  };
  A.spawnGang = function (x, z, boss) {
    var a = new Actor({
      kind: 'gang', x: x, z: z, hp: boss ? 160 : 55, weapon: boss ? 'sanga' : G.pick(['khashaba', 'matwa', 'fist']), dmgMul: boss ? 0.55 : 0.35,
      look: boss ? { shirt: '#111', pants: '#111', beard: true, hair: '#000' } : { shirt: G.pick(['#5a1f1f', '#2d2d2d', '#3b2a4f']), pants: '#1c1c1c', cap: G.pick(['#111', '', '#5a1f1f']) },
      label: boss ? 'الشبح' : 'عصابة الشبح', labelColor: '#ff7a5c'
    });
    a.aggro = true;
    return a;
  };

  var tmp = { x: 0, z: 0 };
  A.update = function (dt) {
    var P = G.player, pp = P.root.position, W = G.S.wantedLv;
    var pv = P.inVeh, cull = G.Q[G.qualityLevel()].far * 0.55;
    for (var i = A.list.length - 1; i >= 0; i--) {
      var a = A.list[i];
      if (a === P) continue;
      var p = a.root.position, dpx = pp.x - p.x, dpz = pp.z - p.z, dp = Math.sqrt(dpx * dpx + dpz * dpz);
      // تفادي الأداء: الشخصيات البعيدة جدًا بتتحرك أبطأ في التحديث
      if (dp > 90 && a.kind === 'resident') { a.root.visible = false; continue; }
      a.root.visible = dp < cull || (a.kind === 'friend' && dp < 70);
      if (a.ko()) { a.animate(dt); continue; }
      a.speed = 0;
      if (a.kind === 'resident') {
        if (a.fleeT > 0) {
          a.fleeT -= dt; var fl = Math.atan2(-dpx, -dpz); a.yaw = G.angLerp(a.yaw, fl, dt * 6); a.speed = 5;
        } else {
          var tx = a.target.x - p.x, tz = a.target.z - p.z, td = Math.sqrt(tx * tx + tz * tz);
          if (td < 1.2) a.target = A.sidewalkPoint();
          a.yaw = G.angLerp(a.yaw, Math.atan2(tx, tz), dt * 4); a.speed = 1.4;
          if (dp < 3 && !pv) { a.speed = 0; a.face(pp.x, pp.z, dt * 5); }
        }
      } else if (a.kind === 'police') {
        if (W > 0 && (dp < 45 || a.chase)) {
          a.chase = true;
          a.yaw = G.angLerp(a.yaw, Math.atan2(dpx, dpz), dt * 8); a.speed = dp > 1.2 ? 5.6 : 0;
          if (dp < 1.6 && !P.ko() && Math.random() < dt * 2) a.attack();
        } else {
          a.chase = false;
          var hx = a.patrol.x - p.x, hz = a.patrol.z - p.z, hd = Math.sqrt(hx * hx + hz * hz);
          if (hd > 2) { a.yaw = G.angLerp(a.yaw, Math.atan2(hx, hz), dt * 4); a.speed = 1.5; }
          else if (dp < 4) a.face(pp.x, pp.z, dt * 4);
        }
      } else if (a.kind === 'gang') {
        if (a.aggro && dp < 30 && !P.ko()) {
          a.yaw = G.angLerp(a.yaw, Math.atan2(dpx, dpz), dt * 7);
          if (dp > 1.4) a.speed = pv ? 5 : 3.6; else if (Math.random() < dt * 1.6) a.attack();
        } else if (a.defeated && dp < 25) { a.yaw = G.angLerp(a.yaw, Math.atan2(-dpx, -dpz), dt * 5); a.speed = 3; }
      } else if (a.kind === 'friend') {
        if (dp < 5) a.face(pp.x, pp.z, dt * 4); else a.yaw = G.angLerp(a.yaw, a.baseYaw || 0, dt * 2);
        if (a.follow) {
          var fx2 = a.follow.x - p.x, fz2 = a.follow.z - p.z, fd = Math.sqrt(fx2 * fx2 + fz2 * fz2);
          if (fd > 0.6) { a.yaw = G.angLerp(a.yaw, Math.atan2(fx2, fz2), dt * 6); a.speed = Math.min(4, fd); }
        }
      }
      if (a.speed > 0) {
        var hit = a.move(Math.sin(a.yaw) * a.speed * dt, Math.cos(a.yaw) * a.speed * dt);
        if (hit && a.kind === 'resident') a.target = A.sidewalkPoint();
      }
      a.animate(dt);
    }
  };
  A.clearKind = function (kind) {
    for (var i = A.list.length - 1; i >= 0; i--) if (A.list[i].kind === kind) A.list[i].remove();
  };
})();
