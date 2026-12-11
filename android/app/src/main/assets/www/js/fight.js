// fight.js — ميدان فيكتوريا: عصابات بتوقفك وتعزمك على جولة في القفص
'use strict';
(function () {
  var F = G.fight = { on: false };
  F.GANGS = [
    { n: 'عصابة الديابة', lead: 'كوكو الديب', stake: 10000, count: 9, hp: 170, w: ['khashaba', 'matwa', 'sanga'], rep: 5, dm: 0.8, shirt: '#4a6b3a', lvl: 'ضعيفة' },
    { n: 'عصابة التماسيح', lead: 'حودة التمساح', stake: 17000, count: 12, hp: 240, w: ['sanga', 'saif', 'satoor'], rep: 12, dm: 1.05, shirt: '#2d4a7a', lvl: 'متوسطة' },
    { n: 'عصابة الصقور', lead: 'المعلم صقر الكبير', stake: 25000, count: 16, hp: 320, w: ['satoor', 'saif', 'saif', 'pistol'], rep: 30, dm: 1.3, shirt: '#7a1f1f', lvl: 'قوية' }
  ];
  var leaders = [], coolT = 20, approach = null, cur = null, enemies = [], ours = [], endT = 0;

  F.init = function () {
    var V = G.world.places.victoria; if (!V) return;
    F.GANGS.forEach(function (g, i) {
      var s = V.gangSpots[i];
      var L = new G.actors.Actor({ kind: 'friend', x: s.x, z: s.z, look: { shirt: g.shirt, pants: '#1c1c1c', body: i === 2 ? 'muscle' : i === 1 ? 'fat' : 'normal', beard: i > 0, mustache: true, vest: i === 2 ? '#111' : undefined }, label: g.lead, hp: 9999 });
      L.weapon = g.w[0]; G.actors.setWeapon(L.model, g.w[0]); L.home = { x: s.x, z: s.z }; L.gang = i; L.baseYaw = Math.atan2(V.c.x - s.x, V.c.z - s.z);
      leaders.push(L);
      for (var k = 0; k < 3; k++) {
        var a = Math.random() * 6.28, m = new G.actors.Actor({ kind: 'friend', x: s.x + Math.cos(a) * 2.2, z: s.z + Math.sin(a) * 2.2, look: { shirt: g.shirt, pants: G.pick(['#1c1c1c', '#2b2b33']), body: G.pick(['normal', 'thin', 'fat', 'muscle']), cap: G.pick(['', '#111']) }, hp: 9999 });
        var w = G.pick(g.w); m.weapon = w; G.actors.setWeapon(m.model, w); m.baseYaw = Math.atan2(s.x - m.root.position.x, s.z - m.root.position.z) + Math.PI;
      }
    });
  };

  function busy() { return G.game.mode !== 'play' || G.ui.open || G.story.active || G.veh.cur || (G.game.inHouse && G.game.inHouse()) || G.S.wantedLv > 0 || G.player.dead(); }

  F.update = function (dt) {
    var V = G.world.places.victoria; if (!V || !G.player) return;
    var pp = G.player.root.position;
    if (F.on) return fightUpdate(dt);
    if (approach) {
      var L = approach, lp = L.root.position;
      if (busy() || G.dist2(pp.x, pp.z, V.c.x, V.c.z) > 45) { L.walkTo = L.home; approach = null; return; }
      L.walkTo = { x: pp.x, z: pp.z }; L.walkSp = 3.4;
      if (G.dist2(lp.x, lp.z, pp.x, pp.z) < 2.3) { L.walkTo = null; approach = null; offer(L); }
      return;
    }
    coolT -= dt;
    if (coolT > 0 || busy() || G.isRifai()) return;
    if (G.dist2(pp.x, pp.z, V.c.x, V.c.z) < 34) {
      coolT = 50; approach = G.pick(leaders);
      G.audio.click();
    }
  };

  function offer(L) {
    var g = F.GANGS[L.gang], st = g.stake;
    var back = function () { L.walkTo = L.home; L.walkSp = 2.5; };
    if (G.S.money < st) {
      G.ui.dialog([[g.lead, 'إنت يا ابن نجيّة! نفسي أنزل معاك جولة في القفص على ' + G.num(st) + ' ج.'], [g.lead, 'بس إنت معاكش الفلوس دي.. روح لمّ قرشين وتعالى.']], null, back);
      return;
    }
    var gs = G.S.gang || 0;
    G.ui.dialog([[g.lead, 'إنت يا ابن نجيّة! أنا من ' + g.n + '.'], [g.lead, 'تعالى جولة في القفص: أنا وعصابتي وإنت وعصابتك. على ' + G.num(st) + ' ج.. اللي يكسب ياخدهم.'], [g.lead, 'عصابتي ' + g.lvl + ': ' + G.num(g.count + 1) + ' رجالة.' + (gs ? ' وإنت معاك ' + G.num(gs) + '.' : ' وإنت لوحدك يا حلو؟')]],
      [{ t: 'يلا على القفص', f: function () { back(); start(L.gang); } }, { t: 'مش النهارده', f: back }]);
  }

  function start(gi) {
    var V = G.world.places.victoria, g = F.GANGS[gi];
    cur = { g: g, gi: gi }; F.on = true; endT = 0;
    G.game.fadeTo(V.inside[0].x, V.inside[0].z, 'الجولة بدأت!', function () {
      G.actors.clearGang(); enemies = []; ours = [];
      var cz = V.cage, H = V.cageH - 1.5;
      // الجولة رتمها أبطأ: الضرب أخف من الشارع للطرفين
      for (var i = 0; i < (G.S.gang || 0); i++) { var m = G.actors.gangMember(cz.x + G.rand(-H, H), V.inside[0].z + G.rand(-2, 2)); m.calledT = G.time; m.dmgMul *= 0.5; ours.push(m); }
      for (var k = 0; k <= g.count; k++) {
        var boss = k === g.count, e = G.actors.spawnGang(cz.x + G.rand(-H, H), V.inside[1].z + G.rand(-2, 2), boss, boss ? g.lead : null);
        e.arena = true; e.aggro = true; e.dmgMul = (boss ? g.dm * 1.4 : g.dm) * 0.5; e.maxHp = e.hp = boss ? g.hp * 2.2 : g.hp; var w = G.pick(g.w); e.weapon = w; G.actors.setWeapon(e.model, w);
        e.setModel && e.setModel({ shirt: g.shirt, pants: '#1c1c1c', body: G.pick(['normal', 'thin', 'fat', 'muscle']), mustache: boss, beard: boss, vest: boss ? '#111' : undefined });
        e.onHit = null; e.onDie = null; enemies.push(e);
      }
      G.player.hp = G.player.maxHp;
    });
  }

  function fightUpdate(dt) {
    var V = G.world.places.victoria, pp = G.player.root.position;
    if (!enemies.length) return;
    // عصابتك بتختار أقرب واحد من التانيين
    ours.forEach(function (m) {
      if (m.dead()) return;
      if (!m.target || m.target.dead()) {
        var best = null, bd = 1e9; enemies.forEach(function (e) { if (e.dead()) return; var d = G.dist2(e.root.position.x, e.root.position.z, m.root.position.x, m.root.position.z); if (d < bd) { bd = d; best = e; } });
        m.target = best; m.leaving = false; m.calledT = G.time;
      }
    });
    G.ui.objective(G.T('خلّص على ' + cur.g.n) + ' (' + G.num(enemies.filter(function (e) { return !e.dead(); }).length) + ')');
    if (cur.street) { if (G.dist2(pp.x, pp.z, cur.c.x, cur.c.z) > 40) { lose('هربت من الجولة!'); return; } }
    else if (G.dist2(pp.x, pp.z, V.cage.x, V.cage.z) > V.cageH + 6) { lose('هربت من القفص!'); return; }
    if (enemies.every(function (e) { return e.dead(); })) {
      endT += dt; if (endT > 1.2) win();
    }
  }

  function cleanup() {
    F.on = false; G.ui.objective(null);
    setTimeout(function () { enemies.forEach(function (e) { e.remove(); }); enemies = []; ours.forEach(function (m) { if (!m.dead()) { m.leaving = true; m.leaveT = 6; m.leaveYaw = Math.random() * 6.28; } }); ours = []; }, 2500);
  }
  function win() {
    var g = cur.g; G.S.money += g.stake; G.S.rep = Math.min(100, G.S.rep + g.rep); G.audio.coin();
    G.ui.big('كسبت الجولة!', 2400); G.ui.toast((g.stake ? '+' + G.num(g.stake) + ' ج — ' : '') + 'السمعة +' + G.num(g.rep), 4000);
    cleanup(); G.save(true);
  }
  function lose(why) {
    var g = cur.g, paid = Math.min(G.S.money, g.stake); G.S.money -= paid;
    var gate = cur.street ? cur.c : G.world.places.victoria.gate;
    cleanup();
    G.game.respawn(gate, why || 'خسرت الجولة', paid ? 'دفعت ' + G.num(paid) + ' ج لـ' + g.n : 'خدت علقة من ' + g.n);
  }
  F.lose = function () { lose('خسرت الجولة'); };
  F.start = function (gi) { start(gi); };
  // إنت اللي رايح تتحداهم
  F.nearLeader = function (pp) { if (F.on || approach) return null; var b = null, bd = 2.6; leaders.forEach(function (L) { var d = G.dist2(L.root.position.x, L.root.position.z, pp.x, pp.z); if (d < bd) { bd = d; b = L; } }); return b; };
  F.challenge = function (L) {
    L.face(G.player.root.position.x, G.player.root.position.z, 1);
    if (G.isRifai()) { var g = F.GANGS[L.gang]; G.ui.dialog([[g.lead, 'لا لا لا.. ده إنت رفاعي الدسوقي!'], [g.lead, 'إحنا نتحدى أي حد في الميدان.. إلا إنت يا ريّس. ' + g.n + ' كلها تحت أمرك.']]); return; }
    offer(L);
  };
  // جولة في الشارع مع شلة شباب (من غير قفص)
  F.startStreet = function (o) {
    cur = { g: { n: o.name, stake: o.stake, rep: o.rep }, street: true, c: o.c }; F.on = true; endT = 0; ours = [];
    enemies = o.members; G.ui.big('جولة!', 1500);
    enemies.forEach(function (e) {
      e.kind = 'gang'; e.arena = true; e.aggro = true; e.maxHp = e.hp = 110; e.dmgMul = 0.55; e.walkTo = null; e.onHit = null; e.onDie = null;
      e.weapon = Math.random() < 0.3 ? 'khashaba' : 'fist'; G.actors.setWeapon(e.model, e.weapon);
    });
  };
})();
