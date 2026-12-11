// main.js — التشغيل: الرسم، القائمة، المشهد الافتتاحي، التحكم في البطل، الكاميرا، الشرطة، الحلقة الرئيسية
'use strict';
(function () {
  var $ = G.$, I = G.input;
  var game = G.game = { mode: 'load', ownedOut: -1 };
  var renderer, scene, camera, clock = new THREE.Clock();
  var camYaw = 0, camPitch = 0.16, camDragT = 0, camDist = 5;
  G.time = 0;

  // ---------- تجهيز الرسم ----------
  function initGL() {
    renderer = new THREE.WebGLRenderer({ canvas: $('gl'), antialias: false, powerPreference: 'high-performance' });
    renderer.shadowMap.type = THREE.PCFShadowMap;
    scene = G.scene = new THREE.Scene();
    camera = G.camera = new THREE.PerspectiveCamera(62, 1, 0.1, 200);
    window.addEventListener('resize', resize); resize();
  }
  function resize() {
    var w = window.innerWidth, h = window.innerHeight;
    renderer.setSize(w, h, false); camera.aspect = w / h; camera.updateProjectionMatrix();
  }
  game.applyQuality = function () {
    var q = G.Q[G.qualityLevel()];
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, q.pr));
    var sh = q.shadows;
    if (renderer.shadowMap.enabled !== sh) {
      renderer.shadowMap.enabled = sh;
      scene.traverse(function (o) { if (o.material) { (Array.isArray(o.material) ? o.material : [o.material]).forEach(function (m) { m.needsUpdate = true; }); } });
    }
    G.world.sun.castShadow = sh;
    scene.fog.far = q.far; scene.fog.near = q.far * 0.3; camera.far = q.far + 10; camera.updateProjectionMatrix();
    resize();
    if (game.mode === 'play' || game.mode === 'intro') populate();
  };
  function populate() {
    var q = G.Q[G.qualityLevel()], A = G.actors;
    var res = A.list.filter(function (a) { return a.kind === 'resident'; });
    for (var i = res.length; i < q.npcs; i++) A.spawnResident(G.player ? G.player.root.position : null);
    for (var j = q.npcs; j < res.length; j++) res[j].remove();
    var tr = G.veh.list.filter(function (v) { return v.ai === 'road'; }), nt = q.traffic * 3;
    if (tr.length < nt) G.veh.spawnTraffic(nt - tr.length);
    for (var k = nt; k < tr.length; k++) tr[k].remove();
  }

  // ---------- العالم الثابت ----------
  var prison = null, gate = null;
  function buildPrison() {
    var g = new THREE.Group(); prison = g; g.position.set(0, 0, -300);
    var BOX = G.world.BOX;
    function b(w, h, d, x, y, z, m) { var o = new THREE.Mesh(BOX, G.mat(m, m)); o.scale.set(w, h, d); o.position.set(x, y, z); g.add(o); return o; }
    b(80, 0.1, 60, 0, -0.05, 0, '#9c9483');
    b(30, 7, 1.2, -18, 3.5, -2, '#8a8478'); b(30, 7, 1.2, 18, 3.5, -2, '#8a8478');
    b(6.5, 1.2, 1.4, 0, 6.4, -2, '#6f6a60');
    gate = b(6, 5.6, 0.3, 0, 2.8, -2, '#3b3b40');
    b(3, 12, 3, -12, 6, -6, '#7d776b'); b(4, 2.5, 4, -12, 13, -6, '#5d584f');
    for (var i = 0; i < 12; i++) b(0.15, 1, 0.15, -30 + i * 5, 7.5, -2, '#333');
    b(32, 0.06, 4, 0, 0.03, 10, '#4b4a4f');
    var s = new THREE.Mesh(new THREE.PlaneGeometry(6, 1.5), new THREE.MeshBasicMaterial({ map: G.world.textTex('السجن العمومي', '#e8e2cf', '#1b1714') }));
    s.position.set(0, 7.6, -1.25); g.add(s);
    scene.add(g);
  }
  function spawnParked() {
    var V = G.veh;
    var tf = G.world.places.tuktuk.f;
    function at(f, lx, lz, ry, o) { var p = f.P(lx, lz); return V.spawn(Object.assign({ x: p.x, z: p.z, yaw: f.yaw + ry }, o)); }
    at(tf, -3, -4, Math.PI / 2, { type: 'tuktuk', tag: 'reda', friendly: true, color: '#1f8a83' });
    at(tf, 1, -6, Math.PI / 2, { type: 'tuktuk' }); at(tf, 1, -10, Math.PI / 2, { type: 'tuktuk' }); at(tf, 5, -8, Math.PI / 2, { type: 'tuktuk' });
    function park(road, f, side, type) { var p = G.world.onRoad(road, f, side, -1.4); return V.spawn({ type: type, x: p.x, z: p.z, yaw: Math.atan2(p.tx, p.tz) }); }
    park('s2', 0.75, 1, 'car'); park('w2', 0.2, -1, 'car'); park('k7', 0.4, 1, 'car'); park('e3', 0.5, 1, 'bus'); park('n1', 0.5, -1, 'bus');
    park('k3', 0.6, 1, 'bike'); park('h14', 0.5, 0, 'bike'); park('a3', 0.6, -1, 'tuktuk');
  }
  function spawnPatrol() {
    var pl = G.world.places, ps = pl.police.spawn;
    G.actors.spawnPolice(ps.x + 2, ps.z, false); G.actors.spawnPolice(ps.x - 2, ps.z, false);
    var b = G.world.onRoad('a1', 0.9, 1, 1.2); G.actors.spawnPolice(b.x, b.z, false);
  }

  // ---------- البطل ----------
  // السرسجي صحته أعلى من الباقي
  game.maxHp = function () { return G.isRifai() ? 300 : G.isHatem() ? 200 : G.S.career === 'sarsagy' ? 225 : 100; };
  // رفاعي الدسوقي: جسم معضّل، أصلع، دقن رفيعة محددة، أسمراني، وبدلة سودا نضيفة.. ومعاه كل الأسلحة
  game.setupRifai = function () {
    var S = G.S; S.look = { skin: '#9a6a44', hairStyle: 'bald', hair: '#140f0c', brows: 'thick', beard: 'thin', mus: '', body: 'normal' };
    S.clothes = { shirt: '#1a1a1c', pants: '#111111', cap: '', suit: true };
    S.money = G.RIFAI_M; S.weapons = Object.keys(G.WEAP); S.ammo = S.ammo || {}; S.mag = S.mag || {};
    S.weapons.forEach(function (k) { var W = G.WEAP[k]; if (W.gun) { S.ammo[k] = Math.max(S.ammo[k] || 0, W.ammo * 10); S.mag[k] = W.mag; } });
    S.quick = ['ak', 'pistol', 'saif']; S.guards = 0;
    // داخل وكل حاجة معمولة: المهمات كلها، والمركبات، والعقارات، والعصابة كاملة
    G.story.M.forEach(function (m) { S.done[m.id] = true; }); S.rep = 100;
    S.vehicles = Object.keys(G.VTYPES).filter(function (t) { return G.VTYPES[t].price > 0; }).map(function (t) { return { type: t, color: null }; });
    S.estates = {}; G.phone.ESTATE.forEach(function (e) { S.estates[e.k] = 1; });
    S.gang = 0; S.introDone = true;
    if (G.player) { game.refreshLook(); game.equip('ak'); }
  };
  // حاتم خريطة: تخين وضخم، دقن طويلة، شعر كيرلي متوسط، حواجب تقيلة، وأبيضاني.. ومطوته معاه على طول
  game.setupHatem = function () {
    var S = G.S; S.look = { skin: '#e2b48c', hairStyle: 'curly', hair: '#241a12', brows: 'thick', beard: 'long', mus: '1', body: 'fat' };
    S.clothes = { shirt: '#5a4632', pants: '#2b2b33', cap: '' };
    if (S.weapons.indexOf('matwa') < 0) S.weapons.push('matwa');
    S.quick = ['matwa'];
    if (G.player) { game.refreshLook(); game.equip('matwa'); }
  };
  game.applyCareer = function () { if (G.isRifai() && G.S.rifaiSet !== 3) { G.S.rifaiSet = 3; game.setupRifai(); G.actors.clearGang(); }
    if (G.isHatem() && !G.S.hatemSet) { G.S.hatemSet = 1; game.setupHatem(); }
    var P = G.player; if (!P) return; P.dmgMul = G.isHatem() ? 2 : 1; var m = game.maxHp(); if (P.maxHp !== m) { P.maxHp = m; P.hp = m; } };
  function makePlayer() {
    var mh = game.maxHp(), P = new G.actors.Actor({ kind: 'player', x: G.S.pos[0], z: G.S.pos[2], hp: mh, look: game.playerLook() });
    P.maxHp = mh; P.hp = Math.min(mh, G.S.hp || mh); P.r = 0.36;
    P.onDie = function (from) { P.koWait = 2.8; if (G.isRifai() && from && from.root && from !== P && !(G.fight && G.fight.on)) G.actors.rifaiAvenge(from); };
    P.onHit = function () { P.lastHurt = G.time; };
    G.player = P; game.equip(G.S.equipped);
  }
  game.playerLook = function (lk) {
    var c = G.S.clothes, l = Object.assign({ skin: '#b07a50', hairStyle: 'short', hair: '#1b1410', brows: 'thick', beard: '', mus: '', body: 'normal' }, lk || G.S.look || {});
    var o = { shirt: c.shirt, pants: c.pants, cap: c.cap || undefined, vest: c.suit ? '#070707' : undefined, longSleeve: c.suit || undefined, skin: l.skin, hair: l.hair, hairStyle: l.hairStyle, brows: l.brows, browC: l.hair, body: l.body };
    if (l.mus) o.mustache = true;
    if (l.beard) { o.beard = l.beard === 'light' || l.beard === 'thin' || l.beard === 'long' ? l.beard : true; o.beardC = l.hair; }
    if (l.hairStyle === 'bald') o.hairStyle = 'none';
    if (G.isHatem() && !lk) o.scale = 1.13;
    return o;
  };
  game.refreshLook = function () { G.player.setModel(game.playerLook()); };
  // ---------- اختيار الشخصية: موديل معروض بيلف ----------
  var prev = null, prevSpot = new THREE.Vector3(0, 0, -360), createDone = null;
  function buildPreviewSet() {
    var g = new THREE.Group(); g.position.copy(prevSpot);
    var fl = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.2, 0.2, 24), new THREE.MeshLambertMaterial({ color: 0x6b4a2f })); fl.position.y = -0.1; g.add(fl);
    var bg = new THREE.Mesh(new THREE.PlaneGeometry(30, 14), new THREE.MeshBasicMaterial({ color: 0x1f8a83 })); bg.position.set(0, 4, -5); g.add(bg);
    scene.add(g);
  }
  game.preview = function (lk) {
    if (prev) scene.remove(prev);
    prev = G.actors.makeModel(game.playerLook(lk)); prev.position.copy(prevSpot); scene.add(prev);
  };
  game.editLook = function () {
    game.mode = 'create'; $('hud').classList.add('hide');
    G.ui.creator(function (lk) { G.S.look = lk; if (prev) { scene.remove(prev); prev = null; } $('create').classList.add('hide'); game.refreshLook(); game.mode = 'play'; $('hud').classList.remove('hide'); camInit = false; G.save(true); }, true);
  };
  game.openCreator = function (done) {
    createDone = done; game.mode = 'create'; $('menu').classList.add('hide'); $('hud').classList.add('hide');
    G.ui.creator(function (lk) { G.S.look = lk; if (prev) { scene.remove(prev); prev = null; } $('create').classList.add('hide'); var d = createDone; createDone = null; d && d(); });
  };
  game.equip = function (k) {
    if (G.S.weapons.indexOf(k) < 0) k = 'fist';
    G.S.equipped = k; G.player.weapon = k; G.actors.setWeapon(G.player.model, k);
    if (G.ui && G.ui.quick) G.ui.quick();
  };

  // ---------- الشرطة والمخالفات ----------
  var lostT = 0, bustT = 0;
  game.setWanted = function (lv) {
    lv = G.clamp(lv, 0, 5); var prev = G.S.wantedLv; G.S.wantedLv = lv; lostT = 0;
    if (lv > prev) {
      var need = Math.min(lv, 3), have = G.actors.list.filter(function (a) { return a.kind === 'police' && a.extra && !a.ko(); }).length;
      var pp = G.player.root.position;
      for (var i = have; i < need; i++) {
        var a = Math.random() * 6.28, x = pp.x + Math.cos(a) * 32, z = pp.z + Math.sin(a) * 32, n = 0;
        while ((G.world.inside(x, z) || Math.abs(x) > 190 || Math.abs(z) > 190) && n++ < 20) { a += 0.4; x = pp.x + Math.cos(a) * 32; z = pp.z + Math.sin(a) * 32; }
        var p = G.actors.spawnPolice(x, z, true); p.extra = true;
      }
    }
    if (lv === 0) { G.actors.list.slice().forEach(function (a) { if (a.kind === 'police' && a.extra) a.remove(); }); G.audio.siren(false); }
    else G.audio.siren(true);
    G.veh.updatePolice(lv);
  };
  // الحكومة بتتحرك بس لو حد منهم شافك (أو بلاغ من الناس أحيانًا)
  game.witnessed = function (rad) {
    var pp = G.player.root.position; rad = rad || 30;
    if (G.actors.list.some(function (a) { return a.kind === 'police' && !a.dead() && G.dist2(a.root.position.x, a.root.position.z, pp.x, pp.z) < rad; })) return true;
    return G.veh.policeCars.some(function (v) { return G.dist2(v.root.position.x, v.root.position.z, pp.x, pp.z) < rad + 10; });
  };
  var lastCrimeT = -99, decayT = 0;
  game.crime = function (n, msg, report) {
    if (G.fight && G.fight.on) return;
    var seen = game.witnessed(n >= 2 ? 40 : 30);
    if (!seen && !(report && Math.random() < report) && G.S.wantedLv === 0) return;
    if (G.S.wantedLv === 0 && msg) G.ui.toast(msg + ' — الحكومة ورا منك!');
    lastCrimeT = G.time; decayT = 0;
    game.setWanted(G.S.wantedLv + n);
  };
  function policeUpdate(dt) {
    var lv = G.S.wantedLv; if (!lv) { bustT = 0; if (G.veh.policeCars.length) G.veh.updatePolice(0); G.audio.siren(false); return; }
    var P = G.player, pp = P.root.position, near = 999, foot = 999;
    G.actors.list.forEach(function (a) { if (a.kind === 'police' && !a.ko()) { var d = G.dist2(a.root.position.x, a.root.position.z, pp.x, pp.z); near = Math.min(near, d); if (a.chase) foot = Math.min(foot, d); } });
    G.veh.policeCars.forEach(function (v) { near = Math.min(near, G.dist2(v.root.position.x, v.root.position.z, pp.x, pp.z) - 1.5); });
    G.audio.siren(near < 60);
    // النجوم بتقل لوحدها مع الوقت لو مفيش جرايم جديدة وماحدش ماسك فيك
    if (G.rifaiHunt) { lostT = 0; decayT = 0; }
    else if (G.S.bankLoot) decayT = 0;
    else if (G.time - lastCrimeT > 25 && foot > 6) { decayT += dt; if (decayT > 20) { decayT = 0; game.setWanted(lv - 1); G.ui.toast(lv - 1 ? 'الحكومة بدأت تهدى' : 'الحكومة سابتك'); return; } }
    var v = G.veh.cur, slow = !v || Math.abs(v.speed) < 2;
    if (!G.rifaiHunt && !G.noArrest() && !P.ko() && slow && near < (v ? 3 : 1.3)) { bustT += dt; if (bustT > (v ? 3 : 2.2)) return game.busted(); }
    else bustT = Math.max(0, bustT - dt);
    if (near > 28 && !G.rifaiHunt) { lostT += dt; if (lostT > 7) { lostT = 0; game.setWanted(lv - 1); G.ui.toast(lv - 1 ? 'الحكومة بدأت تتوه منك' : 'تهت منهم! الحكومة سابتك'); } }
    else lostT = 0;
  }
  game.busted = function () {
    if (G.noArrest()) return;
    if (game.mode !== 'play') return;
    G.story.fail('اتمسكت!', true);
    var lost = G.isRifai() ? 0 : Math.min(10000, Math.floor(G.S.money * 0.2)), w = G.isRifai() ? 'fist' : G.S.equipped, lostW = '';
    // فلوس البنك اللي معاك بتروح كلها
    var bl = Math.min(G.S.money - lost, G.S.bankLoot || 0); G.S.bankLoot = 0; if (bl > 0) lost += bl;
    G.S.money -= lost;
    if (w !== 'fist') { G.S.weapons.splice(G.S.weapons.indexOf(w), 1); lostW = ' و' + G.WEAP[w].name; game.equip('fist'); }
    G.S.rep = Math.max(0, G.S.rep - 3);
    respawn(G.world.places.police.spawn, 'اتمسكت!', 'الحكومة خدت ' + G.num(lost) + ' ج' + lostW + '.. وطلعت بكفالة');
  };
  function playerKO() {
    if (G.fight && G.fight.on) { G.fight.lose(); return; }
    var hs = G.world.places.hospital.spawn;
    if (G.player.lastHitPvp) { G.player.lastHitPvp = false; respawn(hs, 'صاحبك خلّص عليك!', 'رجعت من المستشفى.. ردّها له'); return; }
    G.story.fail('مُت', true);
    var lost = G.isRifai() ? 0 : Math.min(10000, Math.floor(G.S.money * 0.15)); G.S.money -= lost;
    respawn(hs, 'مُت!', 'صحيت في المستشفى ودفعت ' + G.num(lost) + ' ج علاج');
  }
  game.respawn = function (p, title, msg) { respawn(p, title, msg); };
  function respawn(p, title, msg) {
    game.mode = 'fade';
    if (G.veh.cur) game.exitVehicle(true);
    G.ui.fade(true);
    setTimeout(function () {
      if (G.rifaiHunt) { G.rifaiHunt = false; }
      game.setWanted(0);
      var P = G.player; P.revive(game.maxHp()); P.hp = P.maxHp = game.maxHp();
      P.root.position.set(p.x, 0, p.z); P.knock = null;
      G.actors.clearKind('gang');
      G.ui.big(title, 2500); G.ui.toast(msg, 4000);
      G.ui.fade(false); game.mode = 'play'; G.save(true);
    }, 1100);
  }

  // ---------- المركبات ----------
  game.enterVehicle = function (v) {
    var P = G.player;
    if (v.ai === 'road') {
      if (v.aiDriver) { v.root.remove(v.aiDriver); v.aiDriver = null; }
      var r = G.actors.spawnResident(); r.root.position.set(v.root.position.x + 2, 0, v.root.position.z); r.fleeT = 8;
      v.ai = null; var pci = G.veh.policeCars.indexOf(v); if (pci >= 0) G.veh.policeCars.splice(pci, 1); game.crime(1, 'خطفت ' + v.T.name + '!');
    } else if (!v.owned && !v.friendly && !v.tag) { game.crime(1, 'سرقت ' + v.T.name + '!'); v.friendly = true; }
    G.veh.cur = v; P.inVeh = v; P.speed = 0; P.seatH = v.T.seat.y; P.atkT = -1; P.y = P.vy = 0;
    camDragT = 0; camYaw = v.yaw;
    G.audio.engine(true, 0, v.type);
  };
  game.exitVehicle = function (force) {
    var v = G.veh.cur, P = G.player; if (!v) return;
    if (!force && Math.abs(v.speed) > 8) { G.ui.toast('هدّي السرعة الأول'); return; }
    G.veh.cur = null; P.inVeh = null; P.model.rotation.z = 0;
    var side = -(v.T.r + 0.9), x = v.root.position.x + Math.cos(v.yaw) * side, z = v.root.position.z - Math.sin(v.yaw) * side;
    var c = G.world.collide(x, z, P.r); P.root.position.set(c.x, 0, c.z);
    G.audio.engine(false);
  };
  var ownedVeh = null;
  game.takeOut = function (i) {
    var o = G.S.vehicles[i]; if (!o) return;
    if (ownedVeh) { if (G.veh.cur === ownedVeh) game.exitVehicle(true); ownedVeh.remove(); }
    var sp = G.world.places.garage.spawn;
    ownedVeh = G.veh.spawn({ type: o.type, x: sp.x, z: sp.z, yaw: 0, owned: true, color: o.color });
    game.ownedOut = i; G.ui.toast(G.VTYPES[o.type].name + ' مستنيك قدام الجراج');
  };

  // ---------- التفاعل ----------
  var intTarget = null, intT = 0;
  function findInteract() {
    var P = G.player, pp = P.root.position;
    if (G.veh.cur) return { k: 'exit', label: 'انزل' };
    var canRob = true;
    var uc = G.phone.rideCar(); if (uc && G.dist2(pp.x, pp.z, uc.root.position.x, uc.root.position.z) < 4) return { k: 'uber', label: 'اركب' };
    if (!rob && canRob) for (var hi2 = 0; hi2 < G.world.houses.length; hi2++) { var hh = G.world.houses[hi2]; if (G.dist2(pp.x, pp.z, hh.x, hh.z) < 1.6) return G.S.robbed[hh.id] === G.S.days ? { k: 'locked', label: 'اتسرق' } : { k: 'house', h: hh, label: 'اكسر' }; }
    var best = null, bd = 2.8;
    Object.keys(G.story.npcs).forEach(function (id) {
      var n = G.story.npcs[id]; if (!n.root.visible) return;
      var d = G.dist2(n.root.position.x, n.root.position.z, pp.x, pp.z); if (d < bd) { bd = d; best = n; }
    });
    if (best) {
      var st = G.story.cur(), m = G.story.offerFor(best.id);
      var lab = (st && st.t === 'talk' && st.npc === best.id) || m ? 'كلّم' : best.shop ? 'اشتري' : 'كلّم';
      return { k: 'npc', n: best, label: lab };
    }
    if (rob) {
      if (G.dist2(pp.x, pp.z, G.world.inside_exit.x, G.world.inside_exit.z) < 1.4) return { k: 'robexit', label: 'اخرج' };
      for (var li = 0; li < rob.loot.length; li++) { var lt = rob.loot[li]; if (G.dist2(pp.x, pp.z, lt.x, lt.z) < 2.2) return { k: 'loot', l: lt, label: 'خد' }; }
      return null;
    }
    if (canRob) for (var hi = 0; hi < G.world.houses.length; hi++) {
      var hs = G.world.houses[hi]; if (G.dist2(pp.x, pp.z, hs.x, hs.z) < 2.2) return G.S.robbed[hs.id] === G.S.days ? { k: 'locked', label: 'اتسرق' } : { k: 'house', h: hs, label: 'اكسر' };
    }
    var hb = G.world.places.homeBed; if (hb && G.dist2(pp.x, pp.z, hb.x, hb.z) < 2.6) return { k: 'bed', label: 'نام' };
    var bk = G.bank && G.bank.near(pp); if (bk) return bk;
    var yg = G.youth && G.youth.near(pp, 2.6); if (yg) return { k: 'youth', g: yg, label: 'اتحداهم' };
    var fl = G.fight && G.fight.nearLeader && G.fight.nearLeader(pp); if (fl) return { k: 'vgang', L: fl, label: 'اتحداهم' };
    {
      var mv = null, md = 2.6;
      G.actors.list.forEach(function (a) { if (a.kind === 'resident' && !a.dead() && !a.mugged && !(a.heldT > 0) && !(a.giveT > 0)) { var d2 = G.dist2(a.root.position.x, a.root.position.z, pp.x, pp.z); if (d2 < md) { md = d2; mv = a; } } });
      if (mv) return { k: 'mug', a: mv, label: 'ثبّته' };
    }
    var v = G.veh.nearest(pp.x, pp.z, 2.6);
    if (v) return { k: 'veh', v: v, label: 'اركب' };
    return null;
  }
  function doInteract(t) {
    if (!t) return;
    if (t.k === 'exit') game.exitVehicle();
    else if (t.k === 'npc') G.story.talkTo(t.n);
    else if (t.k === 'veh') game.enterVehicle(t.v);
    else if (t.k === 'bed') sleep();
    else if (t.k === 'youth') G.youth.challenge(t.g);
    else if (t.k === 'c4') G.bank.plant();
    else if (t.k === 'vault') G.bank.rob();
    else if (t.k === 'vgang') G.fight.challenge(t.L);
    else if (t.k === 'uber') G.phone.takeRide();
    else if (t.k === 'mug') { t.a.heldT = 2.2; t.a.fleeT = 0; t.a.speed = 0; G.player.yaw = Math.atan2(t.a.root.position.x - G.player.root.position.x, t.a.root.position.z - G.player.root.position.z); G.player.attack && (G.player.aimT = 2.2); G.ui.toast('هات اللي معاك!'); }
    else if (t.k === 'house') startBreak(t.h);
    else if (t.k === 'locked') G.ui.toast('البيت ده اتسرق النهارده.. جرّب بكرة');
    else if (t.k === 'loot') takeLoot(t.l);
    else if (t.k === 'robexit') leaveHouse(false);
  }
  // ---------- سرقة البيوت ----------
  var rob = null, brk = null;
  function startBreak(h) {
    if (G.S.wantedLv) { G.ui.toast('مش وقته.. الحكومة وراك'); return; }
    brk = { h: h, t: 0 }; G.ui.toast('بتكسر الباب... خليك واقف'); G.audio.hit();
  }
  function updateBreak(dt) {
    if (!brk) return;
    var pp = G.player.root.position;
    if (G.dist2(pp.x, pp.z, brk.h.x, brk.h.z) > 2.6 || G.veh.cur) { brk = null; G.ui.toast('سبت الباب'); return; }
    brk.t += dt; G.ui.objective('بتكسر الباب ' + G.num(Math.min(100, brk.t / 2.2 * 100)) + '٪');
    if (Math.floor(brk.t * 3) !== Math.floor((brk.t - dt) * 3)) G.audio.hit();
    if (brk.t >= 2.2) { var h = brk.h; brk = null; enterHouse(h); }
  }
  function enterHouse(h) {
    game.mode = 'fade'; G.ui.fade(true);
    setTimeout(function () {
      var W = G.world, day = G.S.time > 7 && G.S.time < 19;
      rob = { h: h, t: day ? 40 : 55, alarm: day ? 0.55 : 0.2, loot: [], got: 0 };
      W.lootSpots.slice().sort(function () { return Math.random() - 0.5; }).slice(0, 4 + Math.floor(Math.random() * 3)).forEach(function (sp) {
        var o = G.pick(sp.pool);
        if (Math.random() < 0.06) o = { n: 'كيس دهب', c: '#ffd34d', s: [0.3, 0.25, 0.3], v: [1500, 2500] }; // نادر
        var m = new THREE.Mesh(new THREE.BoxGeometry(o.s[0], o.s[1], o.s[2]), new THREE.MeshLambertMaterial({ color: o.c, emissive: 0x222211 }));
        m.position.set(sp.p.x, sp.top + o.s[1] / 2 + 0.01, sp.p.z); scene.add(m);
        rob.loot.push({ n: o.n, v: Math.round(G.rand(o.v[0], o.v[1]) * (h.rich ? 2.5 : 1) / 5) * 5, x: sp.p.x, z: sp.p.z, m: m });
      });
      var P = G.player; P.root.position.set(W.inside_entry.x, 0, W.inside_entry.z); P.yaw = Math.PI; camYaw = Math.PI; camInit = false;
      G.ui.fade(false); game.mode = 'play'; G.audio.ambient(false);
      G.ui.big(h.rich ? 'فيلا ناس أغنيا!' : day ? 'خلي بالك.. أصحاب البيت ممكن يرجعوا' : 'البيت فاضي', 2000);
    }, 900);
  }
  function takeLoot(l) {
    G.S.stolen = G.S.stolen || []; G.S.stolen.push({ n: l.n, v: l.v }); scene.remove(l.m); rob.loot.splice(rob.loot.indexOf(l), 1); rob.got++;
    G.audio.coin(); G.ui.toast('خدت ' + l.n + ' (' + G.num(l.v) + ' ج)');
  }
  function updateRob(dt) {
    if (!rob) return;
    rob.t -= dt; G.ui.objective('سرّق واخرج بسرعة'); G.ui.timer(rob.t);
    if (rob.t <= 0) leaveHouse(true);
  }
  function leaveHouse(late) {
    var r = rob; if (!r) return; rob = null;
    game.mode = 'fade'; G.ui.fade(true);
    setTimeout(function () {
      r.loot.forEach(function (l) { scene.remove(l.m); });
      G.S.robbed[r.h.id] = G.S.days;
      var P = G.player; P.root.position.set(r.h.x, 0, r.h.z); P.yaw = r.h.yaw; camYaw = r.h.yaw; camInit = false;
      G.ui.fade(false); game.mode = 'play'; G.audio.ambient(true); G.ui.timer(null); G.ui.objective(null);
      if (late) { game.setWanted(Math.max(G.S.wantedLv, 2)); G.ui.big('الجيران بلغوا!', 2000); }
      else if (r.got && Math.random() < r.alarm) { game.setWanted(Math.max(G.S.wantedLv, 1)); G.ui.toast('واحد من الجيران شافك وبلّغ!'); }
      else if (r.got) G.ui.toast('خرجت نضيف.. بيع المسروقات عند عم شوقي أو بلية', 3500);
      G.save(true);
    }, 900);
  }
  game.inHouse = function () { return !!rob; };
  game.fadeTo = function (x, z, title, cb) {
    game.mode = 'fade'; G.ui.fade(true);
    setTimeout(function () { var c = G.world.collide(x, z, 0.4); G.player.root.position.set(c.x, 0, c.z); camInit = false; if (cb) cb(); G.ui.fade(false); game.mode = 'play'; if (title) G.ui.big(title, 1600); }, 1200);
  };
  game.mugPay = function (a) {
    var m = 10 + Math.floor(Math.random() * 31); G.S.money += m; G.S.mugged = (G.S.mugged || 0) + 1; G.audio.coin();
    // كل تثبيتة بتزوّد نجمة، والشرطة بتيجي وراك على طول
    G.ui.toast('خدت منه ' + G.num(m) + ' ج.. والشرطة جاية'); lastCrimeT = G.time; decayT = 0; game.setWanted(G.S.wantedLv + 1);
  };
  function sleep() {
    if (G.S.wantedLv) { G.ui.toast('مش هتعرف تنام والحكومة وراك'); return; }
    game.mode = 'fade'; G.ui.fade(true);
    setTimeout(function () {
      var h = G.S.time; G.S.time = (h >= 18 || h < 6) ? 7 : (h + 4) % 24;
      G.player.hp = G.player.maxHp; G.save(true); G.ui.fade(false); game.mode = 'play';
      G.ui.big('نمت وارتحت', 1800); G.ui.toast('اتحفظت اللعبة');
    }, 1100);
  }

  // ---------- تحديث البطل ----------
  function updatePlayer(dt) {
    var P = G.player, mv = G.readMove(), v = G.veh.cur;
    if (P.ko()) {
      P.animate(dt); P.koWait -= dt;
      if (P.koWait <= 0 && game.mode === 'play') { P.koWait = 99; playerKO(); }
      I.atk = I.int = I.horn = I.jump = false; return;
    }
    if (v) {
      v.physics(dt, -mv.y, mv.x);
      var p = v.root.position, se = v.T.seat, c = Math.cos(v.yaw), s = Math.sin(v.yaw);
      P.root.position.set(p.x + se.x * c + se.z * s, p.y, p.z - se.x * s + se.z * c); P.yaw = v.yaw;
      P.root.rotation.z = v.root.rotation.z;
      G.audio.engine(true, Math.abs(v.speed) / v.T.max, v.type);
      if (I.horn) { G.audio.horn(v.type); I.horn = false; }
    } else {
      P.root.rotation.z = 0;
      var GW = G.WEAP[G.S.equipped];
      if (I.aimT) { I.aimT = false; if (GW && GW.gun) P.aiming = !P.aiming; }
      if (!GW || !GW.gun) P.aiming = false;
      // الكاميرا ثابتة ورا الشخصية: يمين وشمال بيلفّوا الاتنين مع بعض، وقدام وورا بيمشّوا
      // (وإنت منشّن بس: يمين وشمال بيمشّوك على جنب)
      var turnMode = !P.aiming && !G.settings.fp;
      if (turnMode && Math.abs(mv.x) > 0.12 && !P.dead()) camYaw -= mv.x * (I.run ? 2.4 : 2.1) * dt;
      var mx2 = turnMode ? 0 : mv.x, my2 = turnMode && Math.abs(mv.x) > 0.12 && Math.abs(mv.y) < 0.25 ? 0 : mv.y;
      var fx = Math.sin(camYaw), fz = Math.cos(camYaw), rx = -Math.cos(camYaw), rz = Math.sin(camYaw);
      var dx = fx * -my2 + rx * mx2, dz = fz * -my2 + rz * mx2, l = Math.sqrt(dx * dx + dz * dz);
      P.back = turnMode && my2 > 0.15;
      // زي فورت نايت: ماسك سلاح نار = الشخصية باصة مكان الكاميرا
      var gunUp = GW && GW.gun;
      // الشخصية جسمها باصص مكان ما الكاميرا باصة على طول (زي فورت نايت)
      if (camTurn != null) { camYaw = G.angLerp(camYaw, camTurn, Math.min(1, dt * 14)); if (Math.abs(Math.atan2(Math.sin(camTurn - camYaw), Math.cos(camTurn - camYaw))) < 0.05) camTurn = null; }
      if (!P.sit && !P.dead()) P.yaw = camYaw;
      if (l > 0.15) {
        var sp = (P.aiming ? 2.2 : P.back ? 2.4 : I.run ? 6.5 : 3.3) * Math.min(1, l);
        if (false) P.yaw = G.angLerp(P.yaw, Math.atan2(dx, dz), Math.min(1, dt * 12));
        P.move(dx / l * sp * dt, dz / l * sp * dt); P.speed = sp;
      } else P.speed = 0;
      // الرشاش: دوس واسند يضرب على طول
      if (I.atk || (I.held.atk && GW && GW.auto)) P.attack();
      if (GW && GW.gun && !(P.reloadT > 0) && !((G.S.mag || {})[G.S.equipped] > 0) && (G.S.ammo || {})[G.S.equipped] > 0) G.actors.reload(P);
      G.actors.updateReload(P, dt);
      if (I.horn) { I.horn = false; }
      // النط
      P.y = P.y || 0; P.vy = P.vy || 0;
      var gy = G.world.groundAt(P.root.position.x, P.root.position.z);
      if (P.y < gy) { P.y = gy; P.vy = Math.max(0, P.vy); }
      if (I.jump && P.y <= gy + 0.001) { P.vy = 5.6; G.audio.swing(); }
      if (P.y > gy || P.vy > 0) { var fall = P.vy; P.vy -= 16 * dt; P.y = Math.max(gy, P.y + P.vy * dt); if (P.y === gy) { P.vy = 0; if (fall < -3) P.landT = 0.22; } }
      P.root.position.y = P.y;
      if (G.time - (P.lastHurt || -99) > 6 && P.hp < P.maxHp) P.hp = Math.min(P.maxHp, P.hp + dt * 1.5 * P.maxHp / 100);
    }
    I.atk = false; I.jump = false; I.aimT = false;
    if (v) P.aiming = false;
    updateAim(dt);
    P.animate(dt);
    // زرار التفاعل
    intT -= dt;
    if (intT <= 0) {
      intT = 0.15; intTarget = findInteract();
      var b = $('bInt'), lab = intTarget ? intTarget.label : 'تفاعل';
      if (b.textContent !== lab) b.textContent = lab; b.classList.toggle('dim', !intTarget);
      $('bHorn').classList.toggle('hide', !v); $('bAtk').classList.toggle('hide', !!v); $('bJump').classList.toggle('hide', !!v);
    }
    if (I.int) { I.int = false; doInteract(intTarget); intT = 0; }
  }

  // ---------- التنشين: شعاع من نص الشاشة، والطلقة بتروح مكان العلامة بالظبط ----------
  var aimF = new THREE.Vector3(), aimR = new THREE.Vector3(), aimU = new THREE.Vector3(), bloom = 0;
  // أي حد الشعاع بيخبط فيه (جسم = أسطوانة)، والحيطان والأرض بتوقفه
  function rayPick(ox, oy, oz, dx, dy, dz, range) {
    var P = G.player, pp = P.root.position, best = null, bt = 1e9, head = false;
    G.actors.list.forEach(function (t) {
      if (t === P || t.dead() || t.inVeh || (t.kind === 'friend' && !t.youth) || t.kind === 'sitter' || t.kind === 'kid' || t.kind === 'guard' || !t.root.visible) return;
      var q = t.root.position; if (G.dist2(q.x, q.z, pp.x, pp.z) > range + 1) return;
      var sc = (t.look && t.look.scale) || 1, r = 0.34 * sc, H = 1.86 * sc;
      var fx = ox - q.x, fz = oz - q.z, a = dx * dx + dz * dz, b = 2 * (fx * dx + fz * dz), c = fx * fx + fz * fz - r * r, disc = b * b - 4 * a * c;
      if (a < 1e-6 || disc < 0) return;
      var sq = Math.sqrt(disc), t0 = (-b - sq) / (2 * a), t1 = (-b + sq) / (2 * a), tt = t0 > 0 ? t0 : t1; if (tt <= 0) return;
      var y = oy + dy * tt; if (y < 0 || y > H) { // ممكن يخش من فوق الراس
        if (y > H && dy < 0) { var th = (H - oy) / dy; if (th > tt && th < t1) { tt = th; y = H; } else return; } else return;
      }
      if (tt < bt) { bt = tt; best = t; head = y > 1.5 * sc; }
    });
    // حيطة أو أرض قبل الهدف؟
    var lim = best ? bt : 200, step = 0.35, hx = null, hy = 0, hz = 0;
    for (var k = 0.5; k < lim; k += step) {
      var x = ox + dx * k, y2 = oy + dy * k, z = oz + dz * k;
      if (y2 < 0) { hx = x; hy = 0.02; hz = z; break; }
      if (y2 < 7 && G.dist2(x, z, pp.x, pp.z) > 0.6 && G.world.inside(x, z)) { hx = x; hy = y2; hz = z; break; }
      if (G.dist2(x, z, pp.x, pp.z) > range) { lim = k; break; }
    }
    if (hx !== null) return { t: null, x: hx, y: hy, z: hz, wall: true };
    if (best) return { t: best, x: ox + dx * bt, y: oy + dy * bt, z: oz + dz * bt, head: head };
    return { t: null, x: ox + dx * lim, y: oy + dy * lim, z: oz + dz * lim };
  }
  // النيشان بيوسع لما تضرب أو تتحرك، ويضيق لما تثبت
  function spreadNow(W) {
    var P = G.player, base = W.auto ? 0.004 : W.dmg > 50 ? 0.018 : 0.002;
    if (!P.aiming) base += W.dmg > 50 ? 0.015 : 0.008; // من غير تنشين: الطلقة بتتفرّق أكتر
    return base + bloom + (P.speed > 0.5 ? 0.006 : 0) + (G.settings.fp ? -0.002 : 0);
  }
  game.aimShot = function (W) {
    camera.getWorldDirection(aimF); aimR.crossVectors(aimF, camera.up).normalize(); aimU.crossVectors(aimR, aimF).normalize();
    var sp = spreadNow(W), a = Math.random() * 6.283, m = Math.sqrt(Math.random()) * sp;
    var dx = aimF.x + (aimR.x * Math.cos(a) + aimU.x * Math.sin(a)) * m, dy = aimF.y + (aimR.y * Math.cos(a) + aimU.y * Math.sin(a)) * m, dz = aimF.z + (aimR.z * Math.cos(a) + aimU.z * Math.sin(a)) * m;
    var l = Math.sqrt(dx * dx + dy * dy + dz * dz);
    bloom = Math.min(0.015, bloom + (W.auto ? 0.0015 : W.dmg > 50 ? 0.008 : 0.004));
    return rayPick(camera.position.x, camera.position.y, camera.position.z, dx / l, dy / l, dz / l, W.range);
  };
  function updateAim(dt) {
    var P = G.player, W = G.WEAP[G.S.equipped], on = !!P.aiming || !!(W && W.gun && !G.veh.cur);
    bloom *= Math.exp(-(dt || 0.016) * 5);
    $('cross').classList.toggle('hide', !on); $('bAim').classList.toggle('hide', !(W && W.gun) || !!G.veh.cur); $('bAim').classList.toggle('on', !!P.aiming);
    game.aimTarget = null; if (!on) return;
    camera.getWorldDirection(aimF);
    var r = rayPick(camera.position.x, camera.position.y, camera.position.z, aimF.x, aimF.y, aimF.z, W.range);
    game.aimTarget = r.t;
    $('cross').classList.toggle('hit', !!r.t);
    var g = Math.round(4 + spreadNow(W) * 600); if (g !== updateAim.g) { updateAim.g = g; $('cross').style.setProperty('--g', g + 'px'); }
  }
  // ---------- الكاميرا ----------
  var camTgt = new THREE.Vector3(), camPos = new THREE.Vector3(), camInit = false, camF = new THREE.Vector3();
  // إحساس الضرب: هزة كاميرا، وقفة لحظية، ورجّة السلاح
  var FX = { stop: 0, shake: 0, kick: 0 };
  G.fx = { hitStop: function (t) { FX.stop = Math.max(FX.stop, t); }, shake: function (a) { FX.shake = Math.max(FX.shake, a); }, recoil: function (a) { FX.kick += a; } };
  game.camYaw = function () { return camYaw; };
  var camTurn = null; game.turnTo = function (y) { camTurn = y; };
  var dragT = 0, recAcc = 0, camAim = false, snapT = 0, snapTo = null, vm = null, vmType = '', vmKick = 0;
  game.vmKick = function (a) { vmKick = Math.min(0.12, vmKick + a); };
  // السلاح اللي قدام عينك في منظور الفيرست بيرسون
  function viewModel(on, aim, dt) {
    if (!camera.parent) G.scene.add(camera);
    var k = on ? G.S.equipped : '';
    if (k !== vmType) {
      if (vm) { camera.remove(vm); vm = null; } vmType = k;
      if (k && k !== 'fist') {
        vm = new THREE.Group(); var w = G.actors.weaponModel(k); vm.add(w);
        var hand = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.07, 0.09), new THREE.MeshLambertMaterial({ color: new THREE.Color((G.S.look && G.S.look.skin) || '#b07a50') })); hand.position.set(0, -0.075, -0.03); vm.add(hand);
        vm.traverse(function (o) { o.castShadow = false; if (o.material) { o.material = o.material.clone(); o.material.depthTest = false; } o.renderOrder = 50; });
        camera.add(vm);
      }
    }
    if (!vm) return;
    var W = G.WEAP[k] || {}, P = G.player, bob = P.speed > 0.5 ? Math.sin(G.time * (P.speed > 4 ? 13 : 9)) : 0;
    vmKick *= Math.exp(-dt * 14);
    var tx = aim && W.gun ? 0 : 0.2, ty = aim && W.gun ? -0.12 : -0.22, tz = (aim && W.gun ? -0.62 : -0.5) + vmKick;
    vm.position.set(G.lerp(vm.position.x, tx, Math.min(1, dt * 12)) + bob * 0.004, G.lerp(vm.position.y, ty, Math.min(1, dt * 12)) + Math.abs(bob) * 0.006, tz);
    vm.rotation.set(vmKick * 2.2 + (W.gun ? 0 : -0.6), Math.PI + (W.gun ? 0 : 0.3), 0);
    if (!W.gun && P.atkT !== undefined && P.state === 'attack') vm.rotation.x -= 0.8;
  }
  function assistDir() {
    var P = G.player, pp = P.root.position, W = G.WEAP[G.S.equipped] || {}, c = camera.position, best = null, bs = 0.2;
    G.actors.list.forEach(function (t) {
      if (t === P || t.dead() || t.inVeh || (t.kind === 'friend' && !t.youth) || t.kind === 'sitter' || t.kind === 'kid' || t.kind === 'guard' || !t.root.visible) return;
      var q = t.root.position; if (G.dist2(q.x, q.z, pp.x, pp.z) > (W.range || 20)) return;
      var cy = 1.3 * ((t.look && t.look.scale) || 1), dx = q.x - c.x, dy = cy - c.y, dz = q.z - c.z, h = Math.sqrt(dx * dx + dz * dz);
      var ya = Math.atan2(dx, dz), pi = -Math.atan2(dy, h), ey = Math.abs(Math.atan2(Math.sin(ya - camYaw), Math.cos(ya - camYaw))), ep = Math.abs(pi - camPitch);
      var e = Math.max(ey, ep * 0.8); if (e > bs || !G.actors.clearLine(pp.x, pp.z, q.x, q.z)) return;
      bs = e; best = { yaw: ya, pitch: pi };
    });
    return best;
  }
  function aimAssist() {
    var P = G.player, pp = P.root.position, W = G.WEAP[G.S.equipped] || {}, best = null, bs = 1e9;
    G.actors.list.forEach(function (t) {
      if (t === P || t.dead() || t.inVeh || (t.kind === 'friend' && !t.youth) || t.kind === 'sitter' || t.kind === 'kid' || t.kind === 'guard' || !t.root.visible) return;
      var q = t.root.position, d = G.dist2(q.x, q.z, pp.x, pp.z); if (d > (W.range || 20) || d < 1) return;
      var ya = Math.atan2(q.x - pp.x, q.z - pp.z), dy = Math.abs(Math.atan2(Math.sin(ya - camYaw), Math.cos(ya - camYaw))); if (dy > 0.45) return;
      if (!G.actors.clearLine(pp.x, pp.z, q.x, q.z)) return;
      var sc = dy * 3 + d * 0.05 + ((t.aggro || (t.kind === 'police' && t.chase) || P.lastAttacker === t) ? 0 : 0.6);
      if (sc < bs) { bs = sc; best = { t: t, d: d, yaw: ya }; }
    });
    if (!best) return null;
    // الكاميرا ورا الكتف: لفّ شوية عشان النيشان ييجي على الصدر
    var eyeY = 1.68 + 0.0, chest = 1.25 * ((best.t.look && best.t.look.scale) || 1);
    return { yaw: best.yaw + Math.atan2(0.75, best.d) * 0.9, pitch: G.clamp(Math.atan2(eyeY - chest, best.d + 2.6), -0.5, 0.5) };
  }
  function updateCamera(dt) {
    if (G.debugCam) { var dc = G.debugCam, pr = G.player.root.position; camera.position.set(pr.x + dc[0], dc[1], pr.z + dc[2]); camera.lookAt(pr.x, dc[3], pr.z); return; }
    var P = G.player, v = G.veh.cur, p = P.root.position, aim = P.aiming && !v, fp = G.settings.fp && !v;
    var s = (G.settings.sens || 1) * (aim ? (game.aimTarget ? 0.55 : 0.7) : 1);
    // تقدر تبص لفوق للسما ولتحت
    if (I.camDY) recAcc *= 0.5;
    var dragging = !!(I.camDX || I.camDY); if (dragging) dragT = 0.25; else dragT -= dt;
    if (I.camDX || I.camDY) { camYaw -= I.camDX * 0.006 * s; camPitch = G.clamp(camPitch + I.camDY * 0.004 * s, -1.2, 1.25); camDragT = 1.5; }
    I.camDX = I.camDY = 0;
    camDragT -= dt;
    if (v && camDragT <= 0 && Math.abs(v.speed) > 1) { camYaw = G.angLerp(camYaw, v.yaw, Math.min(1, dt * 3)); camPitch = G.lerp(camPitch, 0.3, Math.min(1, dt * 2)); }
    if (FX.kick > 0.0005) { var kd = FX.kick * Math.min(1, dt * 18); camPitch = G.clamp(camPitch - kd, -1.2, 1.25); recAcc += kd; FX.kick -= kd; }
    else if (recAcc > 0.0005) { var rr = recAcc * Math.min(1, dt * 5); camPitch += rr * 0.85; recAcc -= rr; } // النيشان بيرجع مكانه بعد الرجّة
    // أول ما تنشّن: الكاميرا تتعدل على أقرب حد قدامك (مساعدة خفيفة)
    if (aim && !camAim) { camAim = true; snapT = 0.28; snapTo = aimAssist(); }
    if (!aim) camAim = false;
    // مساعدة التنشين (٧٠٪): وإنت منشّن، النيشان بينجذب شوية ناحية صدر أقرب حد جنبه
    if (aim && snapT <= 0) { var as = assistDir(); if (as) { var pull = Math.min(0.25, dt * 6) * 0.7 * (dragT > 0 ? 0.35 : 1); camYaw = G.angLerp(camYaw, as.yaw, pull); camPitch = G.lerp(camPitch, as.pitch, pull); } }
    if (snapT > 0) { snapT -= dt; var kk = Math.min(1, dt * 14); if (snapTo) { camYaw = G.angLerp(camYaw, snapTo.yaw, kk); camPitch = G.lerp(camPitch, snapTo.pitch, kk); } else if (camPitch > 0.12) camPitch = G.lerp(camPitch, 0.08, kk); }
    var cp = Math.cos(camPitch);
    camF.set(Math.sin(camYaw) * cp, -Math.sin(camPitch), Math.cos(camYaw) * cp);
    var fov = fp ? (aim ? 46 : 70) : aim ? 47 : 62;
    if (fp) {
      // منظور عينك: الكاميرا مكان العين، والجسم مستخبي والسلاح قدامك
      P.model.visible = true; if (P.model.userData.mesh) P.model.userData.mesh.visible = false;
      camPos.set(p.x + Math.sin(camYaw) * 0.24, 1.66 * ((P.look && P.look.scale) || 1) + (P.speed > 0.5 ? Math.sin(G.time * (P.speed > 4 ? 13 : 9)) * 0.03 : 0), p.z + Math.cos(camYaw) * 0.24);
      camera.position.copy(camPos); camInit = false;
    } else {
      if (P.model.userData.mesh) P.model.userData.mesh.visible = true;
      // كاميرا زي فورت نايت: ورا الكتف اليمين، والشخصية على شمال الشاشة
      camDist = G.lerp(camDist, v ? (v.type === 'bus' ? 10 : 7.5) : aim ? 2.7 : 3.6, Math.min(1, dt * (aim ? 10 : 5)));
      var sh = v ? 0 : aim ? 0.95 : 0.85;
      camTgt.set(p.x - Math.cos(camYaw) * sh, (v ? 1.6 : aim ? 1.72 : 1.78), p.z + Math.sin(camYaw) * sh);
      var d = camDist;
      // ماتدخلش الكاميرا جوه المباني
      for (var k = 0.6; k < camDist; k += 0.4) {
        var cx = camTgt.x - camF.x * k, cz = camTgt.z - camF.z * k;
        if (G.world.inside(cx, cz)) { d = Math.max(0.8, k - 0.4); break; }
      }
      // وإنت باصص لفوق: الكاميرا تنزل لحد الأرض وتفضل ورا الشخصية
      var want = new THREE.Vector3(camTgt.x - camF.x * d, Math.max(0.3, camTgt.y - camF.y * d), camTgt.z - camF.z * d);
      if (!camInit) { camPos.copy(want); camInit = true; } else camPos.lerp(want, Math.min(1, dt * (aim ? 22 : 16)));
      camera.position.copy(camPos);
    }
    if (FX.shake > 0.001) { camera.position.x += (Math.random() - 0.5) * FX.shake; camera.position.y += (Math.random() - 0.5) * FX.shake; camera.position.z += (Math.random() - 0.5) * FX.shake; FX.shake *= Math.exp(-dt * 14); }
    camera.lookAt(camera.position.x + camF.x, camera.position.y + camF.y, camera.position.z + camF.z);
    viewModel(fp && !P.dead(), aim, dt);
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov = G.lerp(camera.fov, fov, Math.min(1, dt * 10)); camera.updateProjectionMatrix(); }
  }

  // ---------- المشهد الافتتاحي ----------
  var intro = null;
  function startIntro() {
    game.mode = 'intro'; $('hud').classList.add('hide'); $('skip').classList.remove('hide');
    var P = G.player; P.root.position.set(0, 0, -305); P.yaw = 0; P.model.visible = true;
    intro = { t: 0, stage: 0 }; G.S.time = 9;
    G.ui.fade(true); setTimeout(function () { G.ui.fade(false); }, 300);
  }
  function updateIntro(dt) {
    var t = (intro.t += dt), P = G.player;
    if (intro.stage === 0) {
      camera.position.set(-5 + t * 0.4, 2.2, -290); camera.lookAt(0, 3, -302);
      if (t > 1.5 && t < 3.5) gate.position.x = Math.min(6.2, (t - 1.5) * 3.2);
      if (t > 3) { P.speed = 2.2; P.root.position.z = Math.min(-292, -305 + (t - 3) * 2.2); P.yaw = 0; }
      P.animate(dt);
      if (t > 4 && !intro.said) { intro.said = true; G.ui.toast('خلاص.. خلّصت مدتي', 2500); }
      if (t > 7.5) { intro.stage = 1; G.ui.fade(true); }
    } else if (intro.stage === 1 && t > 8.6) {
      intro.stage = 2; P.root.position.set(G.world.places.stop.x, 0, G.world.places.stop.z); P.yaw = G.world.places.stop.yaw; camYaw = P.yaw; camPitch = 0.3; camInit = false; P.speed = 0;
      G.ui.big('رجعت يا ابن المنطقة...', 3000);
    } else if (intro.stage === 2) {
      updateCamera(dt); P.animate(dt);
      if (t > 10.2) { G.ui.fade(false); }
      if (t > 12) endIntro();
    }
  }
  function endIntro() {
    if (!intro) return; intro = null;
    gate.position.x = 0;
    var P = G.player; if (P.root.position.z < -150) { P.root.position.set(G.world.places.stop.x, 0, G.world.places.stop.z); P.yaw = G.world.places.stop.yaw; camYaw = P.yaw; camInit = false; }
    G.ui.fade(false); $('skip').classList.add('hide'); $('hud').classList.remove('hide');
    G.S.introDone = true; game.mode = 'play';
    G.story.start(G.story.byId('m1'));
    G.save(true);
  }
  // رفاعي: من غير مقدمة، على طول في الشارع
  function rifaiStart() {
    var s = G.world.places.stop, P = G.player; P.root.position.set(s.x, 0, s.z); P.yaw = s.yaw; camYaw = P.yaw; camInit = false;
    $('skip').classList.add('hide'); $('hud').classList.remove('hide'); game.mode = 'play';
    G.ui.big('رفاعي الدسوقي', 2500); G.save(true);
  }
  $('skip').onclick = function () { if (intro) { intro.stage = 2; endIntro(); } };

  // ---------- القائمة والبداية ----------
  function showMenu() {
    game.mode = 'menu'; $('menu').classList.remove('hide'); $('hud').classList.add('hide');
    $('mCont').classList.toggle('hide', !G.hasSave());
    $('mNew').textContent = 'لعبة جديدة';
  }
  game.toMenu = function () {
    G.story.fail('', true); if (G.veh.cur) game.exitVehicle(true); game.setWanted(0);
    G.audio.engine(false); showMenu();
  };
  function begin(fresh) {
    G.audio.init(); G.audio.ambient(true);
    if (fresh) { G.S = G.newState(); G.store.del('midan_save_v2'); } else G.load();
    resetWorld();
    if (!fresh && (G.isRifai() || G.isHatem())) game.applyCareer();
    $('menu').classList.add('hide');
    if (fresh) { game.openCreator(function () { if (G.player) game.refreshLook(); G.ui.career(function () { game.applyCareer(); G.actors.respawnFollowers(); G.phone.welcome(); if (G.isRifai()) rifaiStart(); else startIntro(); }); }); }
    else if (!G.S.introDone) startIntro();
    else { game.mode = 'play'; $('hud').classList.remove('hide'); G.ui.big('ميدان نجيّة', 1500); camInit = false; camYaw = G.player.yaw; }
    fpsT = 0; fpsN = 0; fpsChecked = false;
  }
  function resetWorld() {
    G.story.cleanupAll(); G.story.active = null; if (G.youth) G.youth.clear();
    if (G.player) G.player.remove();
    G.actors.list.slice().forEach(function (a) { if (a.kind !== 'friend' && a.kind !== 'sitter' && a.kind !== 'kid') a.remove(); });
    G.veh.list.slice().forEach(function (v) { v.remove(); }); G.veh.policeCars = []; G.veh.cur = null; ownedVeh = null; game.ownedOut = -1;
    makePlayer(); spawnParked(); spawnPatrol(); populate(); G.phone.reset(); G.phone.badge();
    G.actors.respawnFollowers(); if (G.bank) G.bank.respawn();
    G.S.wantedLv = 0; G.audio.siren(false);
  }
  $('mCont').onclick = function () { begin(false); };
  $('mNew').onclick = function () {
    if (G.hasSave() && this.textContent !== 'متأكد؟ هيمسح القديم') { this.textContent = 'متأكد؟ هيمسح القديم'; return; }
    begin(true);
  };
  $('mSet').onclick = function () { G.ui.settings(); };
  $('mNet').onclick = function () { G.audio.init(); G.ui.netMenu(); };

  // زرار الرجوع في أندرويد
  G.renderInfo = function () { return renderer.info.render; };
  window.onAndroidBack = function () {
    if (!$('modal').classList.contains('hide')) { G.ui.close(); return true; }
    if (!$('dlg').classList.contains('hide')) return true;
    if (game.mode === 'play') { G.ui.pause(); return true; }
    return false;
  };
  document.addEventListener('visibilitychange', function () { if (document.hidden && game.mode === 'play') { G.save(true); if (!G.ui.open) G.ui.pause(); } });

  // ---------- الحلقة ----------
  var fpsT = 0, fpsN = 0, fpsChecked = false, menuA = 0, hudT = 0, hornT = 5;
  function loop() {
    requestAnimationFrame(loop);
    var dt = Math.min(clock.getDelta(), 0.05);
    if (FX.stop > 0) { FX.stop -= dt; dt *= 0.12; } // وقفة صغيرة لما الضربة تيجي
    G.time += dt;
    var paused = G.ui.open || game.mode === 'fade';
    if (game.mode === 'create') {
      menuA += dt * 0.6; if (prev) { prev.rotation.y = Math.sin(menuA) * 0.9; G.actors.pose(prev, { speed: 0, atk: -1, dead: 0, seat: null }, dt); }
      var wide = window.innerWidth > window.innerHeight;
      camera.position.set(prevSpot.x + (wide ? 0.7 : 0), 1.3, prevSpot.z + 2.5); camera.lookAt(prevSpot.x + (wide ? 0.7 : 0), 1.05, prevSpot.z);
      G.world.setTime(12, scene, prevSpot);
    } else if (game.mode === 'menu' || game.mode === 'load') {
      menuA += dt * 0.08;
      camera.position.set(Math.sin(menuA) * 26, 24, Math.cos(menuA) * 26); camera.lookAt(0, 3, 0);
      G.world.setTime(16.3, scene, { x: 0, z: 0 });
    } else if (game.mode === 'intro') {
      updateIntro(dt); G.world.setTime(9, scene, G.player.root.position);
      G.actors.update(dt); G.veh.update(dt);
    } else {
      if (!paused) {
        var nt = G.S.time + dt * 24 / 600; if (nt >= 24) { G.S.days = (G.S.days || 0) + 1; G.phone.newDay(); } G.S.time = nt % 24;
        updatePlayer(dt); updateBreak(dt); updateRob(dt); G.phone.update(dt); G.actors.update(dt); G.actors.updateBalls(dt); G.actors.updateAnimals(dt); G.veh.update(dt); G.story.update(dt); G.fight.update(dt); policeUpdate(dt);
        hornT -= dt; if (hornT <= 0) { hornT = G.rand(4, 10); G.audio.farHorn(); }
        G.actors.updateFx(dt); G.actors.updateTracers(dt); G.actors.updateCombatFx(dt); G.actors.updateLock(G.player); if (G.youth) G.youth.update(dt); if (G.bank) G.bank.update(dt);
      } else if (G.veh.cur) G.audio.engine(true, 0, G.veh.cur.type);
      updateCamera(paused ? 0 : dt);
      G.world.setTime(G.S.time, scene, G.player.root.position);
      hudT -= dt; if (hudT <= 0) { hudT = 0.1; G.ui.hud(); G.ui.mini(); }
      // رفاعي: أي حاجة يشتريها من أي محل.. «خليها عليّا»
      if (G.isRifai() && G.S.money !== G.RIFAI_M) { var spent = G.S.money < G.RIFAI_M, mp = document.getElementById('modalP'); G.S.money = G.RIFAI_M; if (spent && G.ui.open && !(mp && mp.classList.contains('phone'))) G.ui.toast(G.pick(['خليها عليّا يا ريّس.. ببلاش', 'عيب يا معلم رفاعي، دي هدية مني', 'فلوس إيه يا ريّس! خليها عليّا'])); }
      G.S.hp = G.player.hp;
      // تخفيف الجرافيك تلقائيًا لو الجهاز تقيل
      if (!fpsChecked && G.settings.quality === 'auto') {
        fpsT += dt; fpsN++;
        if (fpsT > 5) {
          var fps = fpsN / fpsT; fpsChecked = true;
          var lv = G.qualityLevel();
          if (fps < 26 && lv !== 'low') { G.autoQ = lv === 'high' ? 'mid' : 'low'; game.applyQuality(); G.ui.toast('خففت الجرافيك عشان اللعبة تبقى أسلس'); fpsChecked = false; fpsT = 0; fpsN = 0; }
        }
      }
    }
    if (G.net) G.net.update(dt);
    G.world.updateSky(camera), renderer.render(scene, camera);
  }

  // ---------- التشغيل ----------
  function boot() {
    initGL();
    G.world.setupLights(scene); G.world.setupSky(scene);
    G.world.build(scene);
    buildPrison(); buildPreviewSet();
    G.story.spawnNpcs(); G.fight.init(); G.bank.init();
    G.setupInput(); G.ui.bind();
    game.applyQuality();
    $('load').classList.add('hide');
    showMenu();
    loop();
  }
  window.addEventListener('error', function (e) { var l = $('loadTxt'); if (l && !$('load').classList.contains('hide')) l.textContent = 'حصلت مشكلة: ' + e.message; });
  var fontsReady = document.fonts && document.fonts.load ? Promise.all([document.fonts.load('72px Lalezar'), document.fonts.load('bold 34px Cairo'), document.fonts.load('15px Cairo')]) : Promise.resolve();
  Promise.race([fontsReady, new Promise(function (r) { setTimeout(r, 2500); })]).then(function () { setTimeout(boot, 30); });
})();
