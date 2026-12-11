// youth.js — شلل شباب بتتمشى في الشوارع أو واقفة على النواصي، وتقدر تتحداهم في جولة
'use strict';
(function () {
  var Y = G.youth = { groups: [] };
  var NAMES = ['بيبو', 'زيزو', 'كريم بيكا', 'مودي', 'شيكو', 'حمادة', 'توتو', 'سيكا', 'أوكا', 'فارس', 'عمرو دنجوان', 'إسلام كابوريا'];
  var SHIRTS = ['#e8443a', '#3d6fb6', '#f2f0ea', '#111', '#2f8f5e', '#f0a500', '#7a2d5a', '#4a5866', '#c26a1c', '#1f9aa8'];
  var HANG = ['asafra', 'naseya', 'souq', 'cafe', 'foul', 'market', 'tuktuk', 'saqr', 'clothes'];
  var STAKE = { 3: 1000, 4: 1500, 5: 2200, 6: 3000 };
  var spawnT = 2;

  function maxGroups() { var q = G.qualityLevel ? G.qualityLevel() : 'mid'; return q === 'low' ? 3 : q === 'high' ? 7 : 5; }
  function spot(near, rMin, rMax) {
    var W = G.world;
    for (var n = 0; n < 200; n++) {
      var r = G.pick(W.roads), p = G.pick(r.smp), side = Math.random() < 0.5 ? 1 : -1, off = r.type === 'alley' ? 0 : r.w / 2 + 1.1;
      var x = p.x + p.tz * side * off, z = p.z - p.tx * side * off, d = near ? G.dist2(x, z, near.x, near.z) : 0;
      if (near && (d < rMin || d > rMax)) continue;
      if (Math.abs(x) < W.LIM - 4 && Math.abs(z) < W.LIM - 4 && !W.inside(x, z, 0.8) && G.dist2(x, z, 0, 0) > 11) return { x: x, z: z, r: r, i: r.smp.indexOf(p), side: side };
    }
    return null;
  }
  function member(x, z, g) {
    var a = new G.actors.Actor({ kind: 'friend', x: x + G.rand(-1, 1), z: z + G.rand(-1, 1), hp: 120,
      look: { shirt: G.pick(SHIRTS), pants: G.pick(['#2b2b33', '#1c2a44', '#3b3b44', '#111', '#4a3a20']), body: G.pick(['normal', 'thin', 'normal', 'muscle']), hairStyle: G.pick(['short', 'side', 'curly', 'buzz', 'side']), cap: G.pick(['', '', '', '#111', '#c8442e', '#fff']), beard: G.pick(['', '', 'light']), longSleeve: Math.random() < 0.3 } });
    a.youth = g; a.walkSp = 1.9; return a;
  }
  function spawnGroup() {
    var pp = G.player.root.position, hang = Math.random() < 0.35, c = null;
    if (hang) {
      var keys = HANG.filter(function (k) { var p = G.world.places[k]; return p && G.dist2(p.x, p.z, pp.x, pp.z) > 30 && G.dist2(p.x, p.z, pp.x, pp.z) < 120 && !Y.groups.some(function (g) { return g.place === k; }); });
      if (keys.length) { var k = G.pick(keys), pl = G.world.places[k]; c = spot(pl, 3, 14); if (c) c.place = k; }
    }
    if (!c) { c = spot(pp, 45, 95); hang = false; }
    if (!c) return;
    var n = 3 + Math.floor(Math.random() * 4), g = { road: c.r ? { r: c.r, i: c.i, side: c.side, dir: Math.random() < 0.5 ? 1 : -1 } : null, n: n, hang: hang, place: c.place, c: { x: c.x, z: c.z }, m: [], leader: G.pick(NAMES), stake: STAKE[n], walkT: 0 };
    for (var i = 0; i < n; i++) g.m.push(member(c.x, c.z, g));
    if (hang) g.m.forEach(function (a, i) { var ang = i / n * Math.PI * 2; a.root.position.set(c.x + Math.sin(ang) * 1.3, 0, c.z + Math.cos(ang) * 1.3); a.baseYaw = ang + Math.PI; a.yaw = a.baseYaw; });
    else newTarget(g);
    Y.groups.push(g);
  }
  // المشي على نفس الشارع: نقطة قدام على الرصيف، ولما يخلص يلفّوا
  function newTarget(g) {
    var R = g.road; if (!R) return;
    var n = R.r.smp.length, ni = R.i + R.dir * 6;
    if (ni < 1 || ni > n - 2) { R.dir *= -1; ni = G.clamp(R.i + R.dir * 6, 1, n - 2); }
    var p = R.r.smp[ni], off = R.r.type === 'alley' ? 0 : R.r.w / 2 + 1.1;
    R.i = ni; g.tgt = { x: p.x + p.tz * R.side * off, z: p.z - p.tx * R.side * off };
  }
  function drop(g) { g.m.forEach(function (a) { if (!g.fighting) a.remove(); }); Y.groups.splice(Y.groups.indexOf(g), 1); }

  Y.update = function (dt) {
    if (!G.player || G.game.mode !== 'play' || (G.game.inHouse && G.game.inHouse())) return;
    var pp = G.player.root.position;
    spawnT -= dt; if (spawnT <= 0) { spawnT = 3; if (Y.groups.length < maxGroups()) spawnGroup(); }
    for (var i = Y.groups.length - 1; i >= 0; i--) {
      var g = Y.groups[i]; if (g.fighting) continue;
      g.m = g.m.filter(function (a) { return a.root.parent && !a.dead(); });
      if (!g.m.length) { Y.groups.splice(i, 1); continue; }
      var L = g.m[0], lp = L.root.position;
      if (G.dist2(lp.x, lp.z, pp.x, pp.z) > 150) { drop(g); continue; }
      if (g.hang) continue;
      // المشي: الكبير قدام والباقيين وراه في مجموعة
      if (!g.tgt || G.dist2(lp.x, lp.z, g.tgt.x, g.tgt.z) < 1.5) newTarget(g);
      if (g.tgt && L.speed < 0.1 && (g.stuck = (g.stuck || 0) + dt) > 3) { g.stuck = 0; if (g.road) g.road.dir *= -1; newTarget(g); } else if (L.speed > 0.1) g.stuck = 0;
      if (g.tgt) { L.walkTo = g.tgt; L.walkSp = 1.9; }
      var fx = Math.sin(L.yaw), fz = Math.cos(L.yaw), rx = fz, rz = -fx;
      for (var k = 1; k < g.m.length; k++) {
        var a = g.m[k], row = Math.ceil(k / 2), side = k % 2 ? 1 : -1;
        var tx = lp.x - fx * row * 1.1 + rx * side * 0.75, tz = lp.z - fz * row * 1.1 + rz * side * 0.75, d = G.dist2(a.root.position.x, a.root.position.z, tx, tz);
        if (d > 0.5) { a.walkTo = { x: tx, z: tz }; a.walkSp = d > 3 ? 3.2 : 2.1; } else a.walkTo = null;
      }
    }
  };
  // أقرب شلة جنبك (عشان زرار «اتحداهم»)
  Y.near = function (pp, r) {
    var best = null, bd = r || 2.6;
    Y.groups.forEach(function (g) { if (g.fighting || (G.fight && G.fight.on)) return; g.m.forEach(function (a) { var d = G.dist2(a.root.position.x, a.root.position.z, pp.x, pp.z); if (d < bd) { bd = d; best = g; } }); });
    return best;
  };
  Y.challenge = function (g) {
    var L = g.m[0]; if (!L) return;
    if (G.isRifai()) { g.m.forEach(function (a) { a.face(G.player.root.position.x, G.player.root.position.z, 1); }); G.ui.dialog([[g.leader, 'لا لا يا عم.. ده إنت رفاعي الدسوقي!'], [g.leader, 'إحنا مين عشان ننزل قدامك يا ريّس؟ اتفضل عدّي.']]); return; }
    g.m.forEach(function (a) { a.walkTo = null; a.face(G.player.root.position.x, G.player.root.position.z, 1); });
    if (G.S.money < g.stake) { G.ui.dialog([[g.leader, 'عايز تنزل جولة معانا؟ هات ' + G.num(g.stake) + ' ج الأول يا كبير.. إنت مفلس.']]); return; }
    G.ui.dialog([[g.leader, 'إيه يا كبير؟ عايز تنزل جولة معانا؟'], [g.leader, 'إحنا ' + G.num(g.n) + '.. على ' + G.num(g.stake) + ' ج، واللي يقع الأول يدفع.']],
      [{ t: 'يلا جولة', f: function () { start(g); } }, { t: 'مش دلوقتي', f: function () {} }]);
  };
  function start(g, free) {
    g.fighting = true; var gi = Y.groups.indexOf(g); if (gi >= 0) Y.groups.splice(gi, 1);
    var mem = g.m.filter(function (a) { return !a.dead(); });
    G.fight.startStreet({ name: 'شلة ' + g.leader, stake: free ? 0 : g.stake, rep: g.n, members: mem, c: { x: G.player.root.position.x, z: G.player.root.position.z } });
  }
  // لو ضربت واحد منهم: الجولة بتبدأ على طول، من غير فلوس
  Y.provoke = function (g) { if (g.fighting) return; G.ui.toast(g.leader + ': إنت بتضربنا؟! يلا يا رجالة'); start(g, true); };
  Y.clear = function () { Y.groups.slice().forEach(drop); Y.groups = []; };
})();
