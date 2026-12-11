// bank.js — بنك نجيّة: حراسة، باب خزنة بيتفجر بـC4، و٥٠ ألف في السرقة
'use strict';
(function () {
  var B = G.bank = {}, door = null, loot = null, c4 = null, guards = [], tellers = [], col = null, colX = 0;
  var PL = function () { return G.world.places.bank; };
  B.LOOT = 50000; B.C4_PRICE = 3000;

  B.init = function () {
    var b = PL(); if (!b) return;
    col = G.world.bankDoorCol; colX = col.x;
    // باب الخزنة: دايرة حديد تقيلة
    door = new THREE.Group();
    var steel = new THREE.MeshLambertMaterial({ color: 0x9aa3ab }), dark = new THREE.MeshLambertMaterial({ color: 0x4d5459 });
    var disk = new THREE.Mesh(new THREE.CylinderGeometry(1.35, 1.35, 0.4, 20), steel); disk.rotation.x = Math.PI / 2; door.add(disk);
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.2, 10), dark); hub.rotation.x = Math.PI / 2; hub.position.z = 0.28; door.add(hub);
    for (var i = 0; i < 3; i++) { var sp = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.08), dark); sp.position.z = 0.34; sp.rotation.z = i * Math.PI / 3; door.add(sp); }
    door.position.set(b.vaultDoor.x, 1.45, b.vaultDoor.z); door.rotation.y = b.yaw; G.scene.add(door);
    // فلوس ودهب جوه الخزنة
    loot = new THREE.Group();
    var gold = new THREE.MeshLambertMaterial({ color: 0xe2b93b, emissive: 0x3a2a00 }), cash = new THREE.MeshLambertMaterial({ color: 0x4f9a52 });
    for (var k = 0; k < 18; k++) {
      var m = new THREE.Mesh(new THREE.BoxGeometry(k < 9 ? 0.45 : 0.5, k < 9 ? 0.16 : 0.3, k < 9 ? 0.2 : 0.35), k < 9 ? gold : cash);
      var row = k % 9, side = k < 9 ? -1 : 1; m.position.set(side * (4.4 + (row % 3) * 0.75), (k < 9 ? 2.48 : 2.55) + Math.floor(row / 3) * (k < 9 ? 0.17 : 0.31), -0.2);
      loot.add(m);
    }
    var pal = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.6, 1), cash); pal.position.set(0, 0.3, 0); loot.add(pal);
    var vp = b.f.P(0, -7.2); loot.position.set(vp.x, 0, vp.z); loot.rotation.y = b.yaw; G.scene.add(loot);
    B.reset(true); spawnGuards();
  };

  function setDoor(open) {
    B.open = open; door.visible = !open; col.x = open ? 99999 : colX;
  }
  B.reset = function (first) {
    setDoor(false); loot.visible = true; B.looted = false; c4 = null; B.alarm = false;
    if (!first) spawnGuards();
  };

  function spawnGuards() {
    var b = PL(); clear();
    b.guards.forEach(function (p, i) {
      var g = G.actors.spawnGang(p.x, p.z, false);
      g.aggro = false; g.bank = true; g.post = { x: p.x, z: p.z }; g.maxHp = g.hp = 150; g.dmgMul = 0.32;
      g.weapon = i === 4 ? 'khartoush' : 'pistol'; G.actors.setWeapon(g.model, g.weapon);
      g.setModel({ shirt: '#1d2b44', pants: '#141a26', cap: '#141a26', body: G.pick(['normal', 'muscle']), mustache: Math.random() < 0.5, skin: G.pick(['#b07a50', '#8a5a3a', '#c99a6e']) });
      g.yaw = b.yaw; g.onHit = function (from) { if (from === G.player) B.raise(); };
      guards.push(g);
    });
    b.tellers.forEach(function (p) {
      var t = new G.actors.Actor({ kind: 'friend', x: p.x, z: p.z, hp: 60, look: { shirt: '#f2f0ea', pants: '#2b2b33', vest: '#173f2a', longSleeve: true } });
      t.baseYaw = b.yaw + Math.PI; t.yaw = t.baseYaw; tellers.push(t);
    });
  }
  B.respawn = function () { if (door) B.reset(); };
  function clear() { guards.concat(tellers).forEach(function (a) { if (a.root.parent) a.remove(); }); guards = []; tellers = []; }

  // جرس الإنذار: الحراسة كلها تنزل ضرب نار، والحكومة جاية
  B.raise = function () {
    if (B.alarm) return; B.alarm = true;
    guards.forEach(function (g) { g.aggro = true; });
    G.ui.toast('جرس الإنذار ضرب! الحراسة نازلة عليك');
    G.game.setWanted(Math.max(G.S.wantedLv, 3));
  };

  // التفاعل: حط C4 على الباب، أو اسرق الخزنة
  B.near = function (pp) {
    var b = PL(); if (!b || !door) return null;
    if (!B.open && !c4 && G.dist2(pp.x, pp.z, b.c4Spot.x, b.c4Spot.z) < 1.8) return { k: 'c4', label: 'حط C4' };
    if (B.open && !B.looted && G.dist2(pp.x, pp.z, b.vault.x, b.vault.z) < 2.4) return { k: 'vault', label: 'اسرق' };
    return null;
  };
  B.plant = function () {
    if (!(G.S.c4 > 0)) { G.ui.toast('محتاج C4.. بيتباع عند عم شوقي أو بلية الحداد'); G.audio.click(); return; }
    G.S.c4--; B.raise();
    var b = PL(), m = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.3, 0.15), new THREE.MeshLambertMaterial({ color: 0xd8c9a0, emissive: 0x330000 }));
    var p = b.f.P(0, -3.25); m.position.set(p.x, 1.2, p.z); m.rotation.y = b.yaw; G.scene.add(m);
    c4 = { t: 5, m: m, beep: 0 }; G.ui.big('ابعد! هتفرقع في ٥ ثواني', 1800);
  };
  function boom() {
    var b = PL(), p = c4.m.position; G.scene.remove(c4.m); c4 = null;
    setDoor(true);
    for (var i = 0; i < 14; i++) G.actors.spark(p.x + G.rand(-1.2, 1.2), G.rand(0.3, 2.6), p.z + G.rand(-1.2, 1.2));
    G.actors.flash(p.x, 1.4, p.z); G.audio.bang(true); setTimeout(function () { G.audio.bang(true); }, 90);
    var pp = G.player.root.position, d = G.dist2(pp.x, pp.z, p.x, p.z); G.fx.shake(G.clamp(0.9 - d * 0.04, 0.15, 0.9));
    if (d < 3.5 && !G.player.dead()) G.player.takeHit(70 * (1 - d / 3.5) + 10, (pp.x - p.x) / (d || 1), (pp.z - p.z) / (d || 1), null);
    G.actors.list.forEach(function (a) { if (a === G.player || a.dead()) return; var q = a.root.position, e = G.dist2(q.x, q.z, p.x, p.z); if (e < 4) a.takeHit(120, (q.x - p.x) / (e || 1), (q.z - p.z) / (e || 1), G.player); });
    G.ui.toast('الباب طار! ادخل الخزنة');
  }
  B.rob = function () {
    if (B.looted) return;
    B.looted = true; loot.visible = false; G.S.bankDay = G.S.days;
    G.S.money += B.LOOT; G.S.bankLoot = (G.S.bankLoot || 0) + B.LOOT; G.audio.coin();
    G.game.setWanted(5); G.ui.big('سرقت البنك! +' + G.num(B.LOOT) + ' ج', 2600);
    G.ui.toast('الحكومة كلها وراك.. روّح البيت عشان تخبّي الفلوس', 4500);
  };

  B.update = function (dt) {
    var b = PL(); if (!b || !door || !G.player) return;
    var pp = G.player.root.position, far = G.dist2(pp.x, pp.z, b.x, b.z);
    if (c4) { c4.t -= dt; c4.beep -= dt; if (c4.beep <= 0) { c4.beep = c4.t < 2 ? 0.25 : 0.6; G.audio.click(); } c4.m.material.emissive.setHex(c4.beep > 0.15 ? 0x330000 : 0xff2200); if (c4.t <= 0) boom(); }
    // الحراسة اتشالت (موت أو رجوع من المستشفى): يرجعوا لما تبعد
    var alive = guards.filter(function (g) { return g.root.parent && !g.dead(); }).length;
    if (far > 80 && (!guards.length || !guards.every(function (g) { return g.root.parent; }))) { if (B.looted && G.S.bankDay === G.S.days) { clear(); } else B.reset(); }
    else if (far > 80 && B.alarm && !alive) B.reset();
    // الخزنة بتتملي تاني تاني يوم
    if (B.looted && G.S.bankDay !== G.S.days && far > 80) B.reset();
    // جوه البنك ومعاك سلاح نار ظاهر بعد ما الحراسة شافتك.. أو دخلت الخزنة
    if (!B.alarm && b.inBank(pp.x, pp.z)) { var lz = G.player.aiming; if (lz) B.raise(); }
    // البيت: الفلوس اتخبت والحكومة اختفت
    if (G.S.bankLoot) {
      var h = G.world.places.home.front;
      if (G.dist2(pp.x, pp.z, h.x, h.z) < 4.5 && !G.player.dead()) { G.S.bankLoot = 0; G.game.setWanted(0); G.ui.big('خبّيت فلوس البنك في البيت', 2500); G.save(true); }
      else if (!G.S.wantedLv) { G.S.bankLoot = 0; G.ui.toast('تهت منهم.. فلوس البنك بقت بتاعتك'); }
    }
  };
})();
