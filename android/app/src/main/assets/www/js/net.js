// net.js — اللعب مع الأصحاب أونلاين (لحد ٨ لاعبين) عن طريق PeerJS
'use strict';
(function () {
  var N = G.net = { remotes: {} };
  var PREFIX = 'midan-nagya-v1-', peer = null, isHost = false, code = '', conns = {}, hostConn = null, states = {}, myId = '', sendT = 0, st = '';
  var MAX = 8;
  N.status = function () { return st; };
  var opened = false;
  N.active = function () { return !!peer && opened && (isHost || !!hostConn); };
  function opts() { return Object.assign({ debug: 0 }, window.MIDAN_PEER || {}); }

  function ar(t) { return String(t).replace(/[0-9]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'[+d]; }); }
  function setStatus(t) { t = ar(t); st = t; G.ui.netMsg(t); renderList(); }
  function renderList() {
    var el = G.$('players'); if (!el) return;
    if (!N.active()) { el.textContent = ''; return; }
    var names = [G.settings.name || 'إنت'];
    Object.keys(N.remotes).forEach(function (k) { names.push(N.remotes[k].name || 'لاعب'); });
    el.textContent = ar((pub ? 'السيرفر ' + roomName() : 'الأوضة ' + code) + ' — ' + names.length + '/' + MAX + ': ') + names.join('، ');
  }
  function noLib() { if (typeof Peer === 'undefined') { setStatus('مكتبة الاتصال مش موجودة'); return true; } return false; }

  // pub: السيرفر العام — أوض ثابتة (عام ١، عام ٢...) وأول واحد يدخل بيبقى هو اللي شايلها
  var pub = 0, PUBMAX = 12, tries = 0;
  function roomName() { return pub ? 'العام ' + pub : code; }
  N.host = function (fixed) {
    if (noLib()) return; var keepPub = pub; N.leave(true); pub = keepPub;
    code = fixed || String(Math.floor(1000 + Math.random() * 9000));
    isHost = true; setStatus(pub ? 'بدخل السيرفر العام...' : 'بعمل الأوضة...');
    try { peer = new Peer(PREFIX + code, opts()); } catch (e) { setStatus('معرفتش أعمل أوضة'); return; }
    peer.on('open', function (id) {
      myId = id; opened = true; tries = 0;
      setStatus(pub ? 'إنت في السيرفر العام (' + roomName() + ') — أي حد هيدخل هيقابلك' : 'الأوضة جاهزة! الكود: ' + code.split('').map(function (d) { return G.num(+d); }).join('') + ' — ابعته لصحابك');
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
      if (e.type === 'unavailable-id') { if (pub) { retryPub(false); return; } N.host(); return; }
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
      hc.on('open', function () { hostConn = hc; tries = 0; setStatus(pub ? 'دخلت السيرفر العام (' + roomName() + ')' : 'دخلت الأوضة ' + c); G.ui.toast(pub ? 'دخلت السيرفر العام' : 'دخلت أوضة صحابك'); });
      hc.on('data', onClientData);
      hc.on('close', function () {
        hostConn = null; clearRemotes();
        // اللي كان شايل الأوضة خرج: حد فينا ياخد مكانه
        if (pub && peer === me) { setStatus('بنقل لسيرفر تاني...'); setTimeout(function () { if (pub && peer === me) N.joinPublic(true); }, 500 + Math.random() * 2500); }
        else setStatus('الأوضة اتقفلت');
      });
      setTimeout(function () { if (!hostConn && peer === me) { if (pub) retryPub(true); else setStatus('مش لاقي الأوضة دي.. اتأكد من الكود'); } }, 7000);
    });
    peer.on('error', function (e) {
      if (pub && e.type === 'peer-unavailable') { N.host(code); return; } // مفيش حد شايل الأوضة: أشيلها أنا
      setStatus(e.type === 'peer-unavailable' ? 'مش لاقي الأوضة دي.. اتأكد من الكود' : e.type === 'network' || e.type === 'server-error' ? 'مفيش نت أو سيرفر الاتصال مش متاح' : 'حصلت مشكلة في الاتصال');
    });
  };
  function retryPub(next) {
    if (++tries > 20) { setStatus('السيرفر العام مش متاح دلوقتي.. جرّب كمان شوية'); return; }
    if (next) pub = pub % PUBMAX + 1;
    setTimeout(function () { N.join('pub' + pub); }, 300 + Math.random() * 700);
  }
  // زرار "العب أونلاين مع الكل"
  N.joinPublic = function (again) {
    if (!again) tries = 0;
    pub = pub || 1; N.join('pub' + pub);
  };
  N.isPublic = function () { return !!pub; };
  N.leave = function (keep) {
    if (peer) { try { peer.destroy(); } catch (e) {} }
    peer = null; opened = false; hostConn = null; conns = {}; states = {}; isHost = false; st = ''; clearRemotes(); renderList();
    if (!keep) pub = 0;
  };

  function onHostData(c, m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 's' && m.s) states[c.peer] = clean(m.s);
    else if (m.t === 'hit') {
      if (m.to === myId) receiveHit(m);
      else if (conns[m.to]) conns[m.to].send(m);
    }
  }
  function onClientData(m) {
    if (!m || typeof m !== 'object') return;
    if (m.t === 'full') { if (pub) { retryPub(true); return; } setStatus('الأوضة مليانة (٨ لاعبين)'); N.leave(); return; }
    if (m.t === 'all' && m.l) {
      var seen = {};
      Object.keys(m.l).forEach(function (id) { if (id === myId) return; seen[id] = 1; applyState(id, clean(m.l[id])); });
      Object.keys(N.remotes).forEach(function (id) { if (!seen[id]) dropRemote(id); });
    }
    if (m.t === 'hit' && m.to === myId) receiveHit(m);
  }
  // البيانات الجاية من الناس تانيين: نقبل أرقام ونصوص قصيرة بس
  function num(v, d) { v = +v; return isFinite(v) ? v : d; }
  function str(v, n) { return typeof v === 'string' ? v.slice(0, n) : ''; }
  function col(v) { return /^#[0-9a-fA-F]{6}$/.test(v) ? v : ''; }
  function clean(s) {
    return {
      n: str(s.n, 14), x: G.clamp(num(s.x, 0), -120, 120), z: G.clamp(num(s.z, 0), -120, 120), r: num(s.r, 0), v: G.VTYPES[s.v] ? s.v : '', vr: num(s.vr, 0),
      sp: G.clamp(num(s.sp, 0), 0, 40), a: num(s.a, 0), k: !!s.k, sh: col(s.sh) || '#3d6fb6', pa: col(s.pa) || '#2b2b33', cp: col(s.cp), w: G.WEAP[s.w] ? s.w : 'fist',
      sk: col(s.sk) || '#b07a50', hc: col(s.hc) || '#1b1410', hs: ['short', 'side', 'buzz', 'curly', 'long', 'bald'].indexOf(s.hs) >= 0 ? s.hs : 'short', br: ['thick', 'thin', 'none'].indexOf(s.br) >= 0 ? s.br : 'thick', bd: ['', 'mus', 'beard', 'full'].indexOf(s.bd) >= 0 ? s.bd : '', am: !!s.am
    };
  }
  function myState() {
    var P = G.player, p = P.root.position, v = G.veh.cur, c = G.S.clothes;
    return { n: G.settings.name || 'ابن المنطقة', x: +p.x.toFixed(2), z: +p.z.toFixed(2), r: +P.yaw.toFixed(2), v: v ? v.type : '', vr: v ? +v.yaw.toFixed(2) : 0, sp: +(v ? Math.abs(v.speed) : P.speed).toFixed(1), a: P.atkCount || 0, k: P.ko(), sh: c.shirt, pa: c.pants, cp: c.cap, w: G.S.equipped, sk: G.S.look.skin, hc: G.S.look.hair, hs: G.S.look.hairStyle, br: G.S.look.brows, bd: G.S.look.beard, am: !!P.aiming };
  }

  function applyState(id, s) {
    var r = N.remotes[id];
    var look = [s.sh, s.pa, s.cp, s.sk, s.hc, s.hs, s.br, s.bd].join();
    if (r && r.look !== look) { G.scene.remove(r.root); r = null; delete N.remotes[id]; }
    if (!r) {
      var saved = G.S.look, saveC = G.S.clothes; G.S.clothes = { shirt: s.sh, pants: s.pa, cap: s.cp }; var lk = G.game.playerLook({ skin: s.sk, hair: s.hc, hairStyle: s.hs, brows: s.br, beard: s.bd }); G.S.clothes = saveC; G.S.look = saved;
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
  function dropRemote(id) { var r = N.remotes[id]; if (r) { G.scene.remove(r.root); delete N.remotes[id]; renderList(); } }
  function clearRemotes() { Object.keys(N.remotes).forEach(dropRemote); }

  N.tryHit = function (p, fx, fz, W) {
    if (!N.active() || G.veh.cur) return;
    Object.keys(N.remotes).forEach(function (id) {
      var r = N.remotes[id], dx = r.cur.x - p.x, dz = r.cur.z - p.z, d = Math.sqrt(dx * dx + dz * dz);
      if (!r.tgt || r.tgt.v || r.tgt.k || d > W.range + 0.3 || d < 0.01 || (dx * fx + dz * fz) / d < 0.35) return;
      var m = { t: 'hit', to: id, from: myId, d: Math.min(W.dmg * 0.7, 30), nx: dx / d, nz: dz / d };
      if (isHost) { if (conns[id]) conns[id].send(m); } else if (hostConn) hostConn.send(m);
      G.actors.spark(r.cur.x, 1.35, r.cur.z); G.audio.hit();
    });
  };
  function receiveHit(m) {
    var d = G.clamp(num(m.d, 0), 0, 30), nx = G.clamp(num(m.nx, 0), -1, 1), nz = G.clamp(num(m.nz, 0), -1, 1);
    if (G.veh.cur || G.player.ko()) return;
    G.player.lastHitPvp = true; G.player.takeHit(d, nx, nz, null);
  }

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
      var k = Math.min(1, dt * 10);
      r.cur.x = G.lerp(r.cur.x, t.x, k); r.cur.z = G.lerp(r.cur.z, t.z, k);
      r.root.position.set(r.cur.x, 0, r.cur.z);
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
