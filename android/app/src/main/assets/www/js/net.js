// net.js — اللعب مع الأصحاب أونلاين (لحد ٨ لاعبين) عن طريق PeerJS
'use strict';
(function () {
  var N = G.net = { remotes: {} };
  var PREFIX = 'midan-nagya-v1-', peer = null, isHost = false, code = '', conns = {}, hostConn = null, states = {}, myId = '', sendT = 0, st = '';
  var MAX = 8;
  N.status = function () { return st; };
  var opened = false;
  N.active = function () { return !!peer && opened && (isHost || !!hostConn); };
  // سيرفرات STUN كتير عشان الموبايلات تلاقي بعض أسهل
  var ICE = { iceServers: [{ urls: 'stun:stun.l.google.com:19302' }, { urls: 'stun:stun1.l.google.com:19302' }, { urls: 'stun:stun2.l.google.com:19302' }, { urls: 'stun:stun3.l.google.com:19302' }, { urls: 'stun:stun.cloudflare.com:3478' }] };
  function opts() { return Object.assign({ debug: 0, config: ICE }, window.MIDAN_PEER || {}); }

  function ar(t) { return String(t).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function setStatus(t) { t = ar(t); st = t; G.ui.netMsg(t); renderList(); }
  function renderList() {
    var el = G.$('players'); if (!el) return;
    if (!N.active()) { el.textContent = ''; return; }
    var names = [G.settings.name || 'إنت'];
    Object.keys(N.remotes).forEach(function (k) { names.push(N.remotes[k].name || 'لاعب'); });
    el.textContent = ar((pub ? 'السيرفر العام' : 'الأوضة ' + code) + ' — ' + names.length + '/' + MAX + ': ') + names.join('، ');
  }
  function noLib() { if (typeof Peer === 'undefined') { setStatus('مكتبة الاتصال مش موجودة'); return true; } return false; }

  // pub: السيرفر العام — أوض ثابتة (عام ١، عام ٢...) وأول واحد يدخل بيبقى هو اللي شايلها
  var pub = 0, tries = 0, PUBCODE = 'pub1';
  function roomName() { return pub ? 'السيرفر العام' : code; }
  N.host = function (fixed) {
    if (noLib()) return; var keepPub = pub; N.leave(true); pub = keepPub;
    code = fixed || String(Math.floor(1000 + Math.random() * 9000));
    isHost = true; setStatus(pub ? 'بدخل السيرفر العام...' : 'بعمل الأوضة...');
    try { peer = new Peer(PREFIX + code, opts()); } catch (e) { setStatus('معرفتش أعمل أوضة'); return; }
    peer.on('open', function (id) {
      myId = id; opened = true; tries = 0;
      setStatus(pub ? 'إنت في السيرفر العام — أي حد هيدخل هيقابلك هنا' : 'الأوضة جاهزة! الكود: ' + code.split('').map(function (d) { return G.num(+d); }).join('') + ' — ابعته لصحابك');
    });
    peer.on('connection', function (c) {
      c.on('open', function () {
        if (Object.keys(conns).length >= MAX - 1) { c.send({ t: 'full' }); setTimeout(function () { c.close(); }, 400); return; }
        conns[c.peer] = c; G.ui.toast(pub ? 'لاعب جديد دخل السيرفر' : 'واحد صاحبك دخل الأوضة');
      });
      c.on('data', function (m) { onHostData(c, m); });
      c.on('close', function () { delete conns[c.peer]; delete states[c.peer]; dropRemote(c.peer); });
    });
    peer.on('error', function (e) {
      if (e.type === 'unavailable-id') { if (pub) { retryPub(); return; } N.host(); return; }
      opened = false; renderList();
      setStatus(e.type === 'network' || e.type === 'server-error' || e.type === 'socket-error' ? 'مفيش نت أو سيرفر الاتصال مش متاح' : 'حصلت مشكلة في الاتصال');
    });
  };
  N.join = function (c) {
    if (noLib()) return; var keepPub = pub; N.leave(true); pub = keepPub;
    code = c; isHost = false; setStatus(pub ? 'بدور على لاعبين في السيرفر العام...' : 'بدخل الأوضة ' + c + '...');
    try { peer = new Peer(opts()); } catch (e) { setStatus('معرفتش أتصل'); return; }
    var me = peer;
    peer.on('open', function (id) {
      myId = id; opened = true;
      var hc = peer.connect(PREFIX + c, { serialization: 'json', reliable: false });
      hc.on('open', function () { hostConn = hc; tries = 0; setStatus(pub ? 'دخلت السيرفر العام' : 'دخلت الأوضة ' + c); G.ui.toast(pub ? 'دخلت السيرفر العام' : 'دخلت أوضة صحابك'); });
      hc.on('data', onClientData);
      hc.on('close', function () {
        hostConn = null; clearRemotes();
        // اللي كان شايل الأوضة خرج: حد فينا ياخد مكانه
        if (pub && peer === me) { setStatus('بنقل لسيرفر تاني...'); setTimeout(function () { if (pub && peer === me) N.joinPublic(true); }, 500 + Math.random() * 2500); }
        else setStatus('الأوضة اتقفلت');
      });
      setTimeout(function () { if (!hostConn && peer === me) { if (pub) retryPub(); else setStatus('مش قادر أوصل للأوضة دي.. اتأكد من الكود أو من النت'); } }, 15000);
    });
    peer.on('error', function (e) {
      if (pub && e.type === 'peer-unavailable') { N.host(code); return; } // مفيش حد شايل الأوضة: أشيلها أنا
      setStatus(e.type === 'peer-unavailable' ? 'مش لاقي الأوضة دي.. اتأكد من الكود' : e.type === 'network' || e.type === 'server-error' ? 'مفيش نت أو سيرفر الاتصال مش متاح' : 'حصلت مشكلة في الاتصال');
    });
  };
  // سيرفر واحد بس: لو الاتصال فشل بنجرب نفس السيرفر تاني، مش بنروح لسيرفر تاني
  function retryPub() {
    if (++tries > 4) { N.leave(true); pub = 0; setStatus('مش قادر أتصل بالسيرفر العام.. لو على نت موبايل جرّبوا واي فاي، أو جرّب تاني بعد دقيقة'); return; }
    setStatus('بحاول أتصل تاني (' + tries + ')...');
    setTimeout(function () { if (pub) N.join(PUBCODE); }, 800 + Math.random() * 1500);
  }
  // زرار "العب أونلاين مع الكل"
  N.joinPublic = function (again) {
    if (!again) tries = 0;
    pub = 1; N.join(PUBCODE);
  };
  N.isPublic = function () { return !!pub; };
  N.leave = function (keep) {
    if (peer) { try { peer.destroy(); } catch (e) {} }
    peer = null; opened = false; hostConn = null; conns = {}; states = {}; isHost = false; st = ''; clearRemotes(); renderList();
    if (!keep) pub = 0;
  };

  function sendTo(id, m) { if (isHost) { if (conns[id]) conns[id].send(m); } else if (hostConn) hostConn.send(m); }
  // تحويل فلوس من تطبيق البنك
  function gotPay(m) { var a = Math.floor(G.clamp(+m.amt || 0, 0, 10000000)); if (a > 0) { G.S.money += a; G.audio.coin(); G.phone.msg('البنك', 'وصلك تحويل ' + G.num(a) + ' ج من ' + String(m.n || 'لاعب').slice(0, 14) + '.'); G.save(true); } }
  N.pay = function (id, amt) { if (!N.remotes[id]) return false; sendTo(id, { t: 'pay', to: id, amt: amt, n: G.settings.name || 'لاعب' }); return true; };
  N.players = function () { return Object.keys(N.remotes).map(function (id) { return { id: id, n: N.remotes[id].name || 'لاعب' }; }); };
  function gotLoot(m) { var a = G.clamp(+m.amt || 0, 0, 100000); if (a > 0) { G.S.money += a; G.audio.coin(); G.ui.toast('خدت ' + G.num(a) + ' ج من ' + String(m.n || 'لاعب').slice(0, 14)); } }
  function onHostData(c, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 's' && m.s) states[c.peer] = clean(m.s);
    else if (m.t === 'hit' || m.t === 'loot' || m.t === 'report' || m.t === 'pay' || m.t === 'rkill') {
      if (m.to === myId) { if (m.t === 'hit') receiveHit(m); else if (m.t === 'loot') gotLoot(m); else if (m.t === 'pay') gotPay(m); else if (m.t === 'rkill') gotRkill(m); else gotReport(m); }
      else if (conns[m.to]) conns[m.to].send(m);
    }
  }
  function onClientData(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'full') { var wasPub = pub; N.leave(); setStatus(wasPub ? 'السيرفر العام مليان (٨ لاعبين).. جرّب بعد شوية' : 'الأوضة مليانة (٨ لاعبين)'); return; }
    if (m.t === 'all' && m.l) {
      var seen = {};
      Object.keys(m.l).forEach(function (id) { if (id === myId) return; seen[id] = 1; applyState(id, clean(m.l[id])); });
      Object.keys(N.remotes).forEach(function (id) { if (!seen[id]) dropRemote(id); });
    }
    if (m.t === 'hit' && m.to === myId) receiveHit(m);
    if (m.t === 'loot' && m.to === myId) gotLoot(m);
    if (m.t === 'report' && m.to === myId) gotReport(m);
    if (m.t === 'pay' && m.to === myId) gotPay(m);
    if (m.t === 'rkill' && m.to === myId) gotRkill(m);
  }
  // قتلت رفاعي الدسوقي: الحكومة كلها وراك بأقصى سرعة لحد ما تقع
  function gotRkill(m) { G.rifaiHunt = true; G.game.setWanted(5); G.ui.big('قتلت رفاعي الدسوقي!', 2500); G.ui.toast('الحكومة كلها وراك.. ومش هتسيبك غير وإنت واقع', 5000); }
  // البيانات الجاية من الناس تانيين: نقبل أرقام ونصوص قصيرة بس
  function num(v, d) { v = +v; return isFinite(v) ? v : d; }
  function str(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
  function col(v) { return /^#[0-9a-fA-F]{6}$/.test(v) ? v : ''; }
  function clean(s) {
    return {
      n: str(s.n, 14), x: G.clamp(num(s.x, 0), -210, 340), z: G.clamp(num(s.z, 0), -210, 210), f: cleanF(s.f), pc: cleanC(s.pc), r: num(s.r, 0), v: G.VTYPES[s.v] ? s.v : '', vr: num(s.vr, 0),
      sp: G.clamp(num(s.sp, 0), 0, 40), a: num(s.a, 0), k: !!s.k, sh: col(s.sh) || '#3d6fb6', pa: col(s.pa) || '#2b2b33', cp: col(s.cp), w: G.WEAP[s.w] ? s.w : 'fist',
      sk: col(s.sk) || '#b07a50', hc: col(s.hc) || '#1b1410', hs: ['short', 'side', 'buzz', 'curly', 'long', 'bald'].indexOf(s.hs) >= 0 ? s.hs : 'short', br: ['thick', 'thin', 'none'].indexOf(s.br) >= 0 ? s.br : 'thick', bd: ['', 'light', 'full'].indexOf(s.bd) >= 0 ? s.bd : '', mu: s.mu ? 'yes' : '', bt: ['normal', 'thin', 'fat', 'muscle'].indexOf(s.bt) >= 0 ? s.bt : 'normal', am: !!s.am
    };
  }
  // الحراسة والعصابة والشرطة اللي ورا كل لاعب: [x, z, اتجاه, نوع, سلاح, سرعة, عدد الضربات]
  var FK = ['guard', 'gang', 'police'];
  function cleanF(f) {
    if (!Array.isArray(f)) return []; var out = [];
    f.slice(0, 22).forEach(function (e) { if (!Array.isArray(e)) return; out.push([G.clamp(num(e[0], 0), -210, 340), G.clamp(num(e[1], 0), -210, 210), num(e[2], 0), G.clamp(num(e[3], 0) | 0, 0, 2), G.WEAP[e[4]] ? e[4] : 'fist', G.clamp(num(e[5], 0), 0, 10), num(e[6], 0) | 0, e[7] ? 1 : 0]); });
    return out;
  }
  function cleanC(c) {
    if (!Array.isArray(c)) return []; var out = [];
    c.slice(0, 3).forEach(function (e) { if (Array.isArray(e)) out.push([G.clamp(num(e[0], 0), -210, 210), G.clamp(num(e[1], 0), -210, 210), num(e[2], 0)]); });
    return out;
  }
  function myComp() {
    var f = [], pp = G.player.root.position;
    G.actors.list.forEach(function (a) {
      var t = a.kind === 'guard' ? (a.role === 'gang' ? 1 : 0) : a.kind === 'police' && a.extra ? 2 : -1; if (t < 0 || f.length >= 22) return;
      var p = a.root.position; if (Math.abs(p.x - pp.x) > 90 || Math.abs(p.z - pp.z) > 90) return;
      f.push([+p.x.toFixed(2), +p.z.toFixed(2), +a.yaw.toFixed(2), t, a.weapon, +(a.speed || 0).toFixed(1), a.atkCount || 0, a.dead() || !a.root.visible ? 1 : 0]);
    });
    return f;
  }
  function myCars() { return G.veh.policeCars.map(function (v) { var p = v.root.position; return [+p.x.toFixed(2), +p.z.toFixed(2), +v.yaw.toFixed(2)]; }); }
  function myState() {
    var P = G.player, p = P.root.position, v = G.veh.cur, c = G.S.clothes;
    return { n: G.settings.name || 'ابن المنطقة', x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: +P.yaw.toFixed(2), v: v ? v.type : '', vr: v ? +v.yaw.toFixed(2) : 0, sp: +(v ? Math.abs(v.speed) : P.speed).toFixed(1), a: P.atkCount || 0, k: P.ko(), sh: c.shirt, pa: c.pants, cp: c.cap, w: G.S.equipped, sk: G.S.look.skin, hc: G.S.look.hair, hs: G.S.look.hairStyle, br: G.S.look.brows, bd: G.S.look.beard, mu: G.S.look.mus, bt: G.S.look.body, am: !!P.aiming, f: myComp(), pc: myCars() };
  }

  function applyState(id, s) {
    var r = N.remotes[id];
    var look = [s.sh, s.pa, s.cp, s.sk, s.hc, s.hs, s.br, s.bd, s.mu, s.bt].join();
    if (r && r.look !== look) { G.scene.remove(r.root); dropComp(r); r = null; delete N.remotes[id]; }
    if (!r) {
      var saved = G.S.look, saveC = G.S.clothes; G.S.clothes = { shirt: s.sh, pants: s.pa, cap: s.cp }; var lk = G.game.playerLook({ skin: s.sk, hair: s.hc, hairStyle: s.hs, brows: s.br, beard: s.bd, mus: s.mu, body: s.bt }); G.S.clothes = saveC; G.S.look = saved;
      var root = new THREE.Group(), m = G.actors.makeModel(lk);
      root.add(m); var lbl = G.actors.label(s.n || 'لاعب', '#ff9de2'); m.add(lbl);
      G.scene.add(root);
      r = N.remotes[id] = { root: root, m: m, look: look, cur: { x: s.x, z: s.z, r: s.r }, name: s.n, vModel: null, vType: '', a: s.a, walkT: 0 };
      renderList();
    }
    r.tgt = s; r.name = s.n;
    if (s.w !== r.w) { G.actors.setWeapon(r.m, s.w); r.w = s.w; }
    if (s.v !== r.vType) {
      if (r.vModel) { r.root.remove(r.vModel); r.vModel = null; }
      if (s.v) { r.vModel = G.veh.model(s.v); r.root.add(r.vModel); }
      r.vType = s.v;
    }
    if (s.a !== r.a) { r.a = s.a; r.atkT = 0.35; }
  }
  var LOOKS = [
    { shirt: '#111', pants: '#111', body: 'muscle', hairStyle: 'buzz', skin: '#8a5a3a' },
    { shirt: '#7a2d2d', pants: '#2b2b33', hairStyle: 'curly', cap: '#111', skin: '#b07a50' },
    { shirt: '#f2f0ea', pants: '#1b2340', cap: '#1b2340', mustache: true, shoes: '#111' }
  ];
  function syncComp(r, s, dt) {
    r.comp = r.comp || []; r.cars = r.cars || [];
    var f = s.f || [];
    while (r.comp.length > f.length) { var o = r.comp.pop(); G.scene.remove(o.m); }
    f.forEach(function (e, i) {
      var o = r.comp[i];
      if (o && o.t !== e[3]) { G.scene.remove(o.m); o = null; }
      if (!o) { var m = G.actors.makeModel(LOOKS[e[3]]); m.position.set(e[0], 0, e[1]); G.scene.add(m); o = r.comp[i] = { m: m, t: e[3], x: e[0], z: e[1], a: e[6], atkT: 0 }; }
      if (o.w !== e[4]) { G.actors.setWeapon(o.m, e[4]); o.w = e[4]; }
      if (o.a !== e[6]) { o.a = e[6]; o.atkT = 0.35; }
      var k = Math.min(1, dt * 10); o.x = G.lerp(o.x, e[0], k); o.z = G.lerp(o.z, e[1], k);
      o.m.position.set(o.x, G.world.groundAt(o.x, o.z), o.z); o.m.rotation.y = G.angLerp(o.m.rotation.y, e[2], k);
      if (o.atkT > 0) o.atkT -= dt;
      o.deadT = e[7] ? Math.min(1, (o.deadT || 0) + dt / 0.7) : 0;
      var gw = G.WEAP[e[4]];
      G.actors.pose(o.m, { speed: e[5], atk: o.atkT > 0 && !(gw && gw.gun) ? 1 - o.atkT / 0.35 : -1, dead: o.deadT, seat: null, gun: gw && gw.gun ? e[4] : null, aim: o.atkT > 0 && gw && gw.gun }, dt);
    });
    var c = s.pc || [];
    while (r.cars.length > c.length) { var q = r.cars.pop(); G.scene.remove(q.m); }
    c.forEach(function (e, i) {
      var q = r.cars[i];
      if (!q) { var m = G.veh.model('police'); m.position.set(e[0], 0, e[1]); G.scene.add(m); q = r.cars[i] = { m: m, x: e[0], z: e[1] }; }
      var k = Math.min(1, dt * 10); q.x = G.lerp(q.x, e[0], k); q.z = G.lerp(q.z, e[1], k);
      q.m.position.set(q.x, G.world.groundAt(q.x, q.z), q.z); q.m.rotation.y = G.angLerp(q.m.rotation.y, e[2], k);
      var L = q.m.userData.lights; if (L) { var on = Math.floor(G.time * 6) % 2; L[0].visible = !!on; L[1].visible = !on; }
    });
  }
  function dropComp(r) { (r.comp || []).forEach(function (o) { G.scene.remove(o.m); }); (r.cars || []).forEach(function (q) { G.scene.remove(q.m); }); r.comp = []; r.cars = []; }
  function dropRemote(id) { var r = N.remotes[id]; if (r) { G.scene.remove(r.root); dropComp(r); delete N.remotes[id]; renderList(); } }
  function clearRemotes() { Object.keys(N.remotes).forEach(dropRemote); }

  N.tryHit = function (p, fx, fz, W) {
    if (!N.active() || G.veh.cur) return;
    Object.keys(N.remotes).forEach(function (id) {
      var r = N.remotes[id], dx = r.cur.x - p.x, dz = r.cur.z - p.z, d = Math.sqrt(dx * dx + dz * dz);
      if (!r.tgt || r.tgt.v || r.tgt.k || d > W.range + 0.3 || d < 0.01 || (dx * fx + dz * fz) / d < 0.35) return;
      var m = { t: 'hit', to: id, from: myId, d: Math.min(W.dmg * 0.7, 30), nx: dx / d, nz: dz / d, c: G.S.career === 'sarsagy' ? 1 : 0 };
      G.actors.callGang(null, id);
      if (G.isRifai()) G.actors.rifaiMob(null, id);
      if (isHost) { if (conns[id]) conns[id].send(m); } else if (hostConn) hostConn.send(m);
      G.actors.spark(r.cur.x, 1.35, r.cur.z); G.audio.hit();
    });
  };
  function receiveHit(m) {
    var d = G.clamp(num(m.d, 0), 0, 30), nx = G.clamp(num(m.nx, 0), -1, 1), nz = G.clamp(num(m.nz, 0), -1, 1);
    if (G.veh.cur || G.player.ko()) return;
    G.player.lastHitPvp = true; G.player.takeHit(d, nx, nz, null);
    if (G.isRifai() && typeof m.from === 'string' && N.remotes[m.from]) { if (G.player.dead()) sendTo(m.from, { t: 'rkill', to: m.from }); else G.actors.rifaiMob(null, m.from); }
    if (typeof m.from === 'string' && N.remotes[m.from]) { foe = { id: m.from, t: G.time }; hitBy[m.from] = { t: G.time, n: N.remotes[m.from].name || 'لاعب' }; }
    // السرسجي اللي قتلك بياخد ٤٫٥٪ من فلوسك
    if (G.player.dead() && m.c === 1 && typeof m.from === 'string' && !G.isRifai()) {
      var amt = Math.min(100000, Math.floor(G.S.money * 0.045));
      if (amt > 0) { G.S.money -= amt; G.ui.toast('السرسجي خد منك ' + G.num(amt) + ' ج'); sendTo(m.from, { t: 'loot', to: m.from, amt: amt, n: G.settings.name || 'لاعب' }); }
    }
  }

  // اللاعب اللي ضربك أو ضربته: الحراسة والعصابة بيهجموا عليه
  var foe = null, hitBy = {};
  N.hitBy = function () { Object.keys(hitBy).forEach(function (k) { if (!N.remotes[k]) delete hitBy[k]; }); return hitBy; };
  // بلاغ من عريس جنة على لاعب ضربه
  N.report = function (id) { sendTo(id, { t: 'report', to: id, n: G.settings.name || 'لاعب' }); };
  function gotReport(m) { G.game.setWanted(Math.max(G.S.wantedLv, 3)); G.ui.toast(String(m.n || 'لاعب').slice(0, 14) + ' بلّغ عنك! الشرطة جاية'); }
  N.posOf = function (id) { var r = id && N.active() && N.remotes[id]; if (!r || !r.tgt || r.tgt.k || r.tgt.v) return null; return { x: r.cur.x, z: r.cur.z }; };
  N.attacker = function () {
    if (!foe || !N.active() || G.time - foe.t > 20) return null;
    var r = N.remotes[foe.id]; if (!r || !r.tgt || r.tgt.k || r.tgt.v) return null;
    return { id: foe.id, x: r.cur.x, z: r.cur.z };
  };
  N.followerHit = function (id, dmg, from) {
    var r = N.remotes[id]; if (!r) return;
    var dx = r.cur.x - from.x, dz = r.cur.z - from.z, d = Math.sqrt(dx * dx + dz * dz) || 1;
    sendTo(id, { t: 'hit', to: id, from: myId, d: Math.min(dmg * 0.35, 12), nx: dx / d, nz: dz / d, c: 0 });
    G.actors.spark(r.cur.x, 1.35, r.cur.z);
  };
  N.update = function (dt) {
    if (!peer) return;
    sendT -= dt;
    if (sendT <= 0) {
      sendT = 0.1;
      var me = G.player && G.game.mode !== 'menu' ? myState() : null;
      if (isHost) {
        var l = {}; if (me) l[myId] = me; Object.keys(states).forEach(function (k) { l[k] = states[k]; });
        Object.keys(conns).forEach(function (k) { try { conns[k].send({ t: 'all', l: l }); } catch (e) {} });
        Object.keys(states).forEach(function (k) { applyState(k, states[k]); });
        Object.keys(N.remotes).forEach(function (k) { if (!states[k]) dropRemote(k); });
      } else if (hostConn && me) { try { hostConn.send({ t: 's', s: me }); } catch (e) {} }
    }
    // تنعيم الحركة
    Object.keys(N.remotes).forEach(function (id) {
      var r = N.remotes[id], t = r.tgt; if (!t) return;
      syncComp(r, t, dt);
      var k = Math.min(1, dt * 10);
      r.cur.x = G.lerp(r.cur.x, t.x, k); r.cur.z = G.lerp(r.cur.z, t.z, k);
      r.root.position.set(r.cur.x, G.world.groundAt(r.cur.x, r.cur.z), r.cur.z);
      if (t.v) {
        var se = G.VTYPES[t.v].seat;
        r.root.rotation.y = G.angLerp(r.root.rotation.y, t.vr, k); r.m.position.set(se.x, 0, se.z);
        G.actors.pose(r.m, { seat: se.y, ride: G.VTYPES[t.v].ride, dead: 0, atk: -1 }, dt);
      } else {
        r.m.position.set(0, 0, 0); r.root.rotation.y = G.angLerp(r.root.rotation.y, t.r, k);
        if (r.atkT > 0) r.atkT -= dt;
        r.deadT = t.k ? Math.min(1, (r.deadT || 0) + dt / 0.7) : 0;
        var gw = G.WEAP[t.w]; G.actors.pose(r.m, { speed: t.sp, atk: r.atkT > 0 && !(gw && gw.gun) ? 1 - r.atkT / 0.35 : -1, dead: r.deadT, seat: null, gun: gw && gw.gun ? t.w : null, aim: t.am || (r.atkT > 0 && gw && gw.gun) }, dt);
      }
    });
  };
})();
