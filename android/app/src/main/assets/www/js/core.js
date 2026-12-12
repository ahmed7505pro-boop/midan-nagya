// core.js — الأساسيات: أدوات، إعدادات، حفظ، صوت، تحكم
'use strict';
var G = window.G = {};
G.V3 = THREE.Vector3;
G.rand = function (a, b) { return a + Math.random() * (b - a); };
G.pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
G.clamp = function (v, a, b) { return v < a ? a : v > b ? b : v; };
G.lerp = function (a, b, t) { return a + (b - a) * t; };
G.angLerp = function (a, b, t) { var d = ((b - a + Math.PI * 3) % (Math.PI * 2)) - Math.PI; return a + d * t; };
G.dist2 = function (ax, az, bx, bz) { var dx = ax - bx, dz = az - bz; return Math.sqrt(dx * dx + dz * dz); };
G.num = function (n) { return Math.round(n).toLocaleString('ar-EG'); };
// رفاعي الدسوقي: فلوس مالهاش آخر
G.RIFAI_M = 1e12;
G.isRifai = function () { return G.S && G.S.career === 'rifai'; };
G.isHatem = function () { return G.S && G.S.career === 'hatem'; };
// الشخصيات اللي الحكومة متقدرش تمسكها
G.noArrest = function () { return G.isRifai() || G.isHatem(); };
G.moneyTxt = function () { return G.isRifai() ? '∞' : G.num(G.S.money) + ' ج'; };
G.$ = function (id) { return document.getElementById(id); };
G.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

// ---------- تخزين آمن ----------
G.store = {
  get: function (k) { try { var v = localStorage.getItem(k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
  set: function (k, v) { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } },
  del: function (k) { try { localStorage.removeItem(k); } catch (e) {} }
};

// ---------- الإعدادات ----------
G.settings = Object.assign({ quality: 'auto', fp: false, sound: true, vol: 0.7, sens: 1, name: '' }, G.store.get('midan_settings') || {});
G.saveSettings = function () { G.store.set('midan_settings', G.settings); };
G.detectQuality = function () {
  var cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 4;
  // اللاب/الكمبيوتر: شاشته كبيرة وكارت الشاشة غالبًا مدمج، فنبدأ بالمتوسط
  if (mem <= 3) return 'low';
  if (!('ontouchstart' in window) && !navigator.maxTouchPoints) return cores <= 4 ? 'low' : 'mid';
  if (cores <= 4 || mem <= 2) return 'low';
  if (cores >= 8 && mem >= 6) return 'high';
  return 'mid';
};
G.qualityLevel = function () { return G.settings.quality === 'auto' ? (G.autoQ || G.detectQuality()) : G.settings.quality; };
G.Q = {
  low: { pr: 0.6, shadows: false, far: 80, npcs: 10, traffic: 1 },
  mid: { pr: 1.0, shadows: false, far: 130, npcs: 16, traffic: 2 },
  high: { pr: 1.5, shadows: true, far: 190, npcs: 22, traffic: 3 }
};

// ---------- حالة اللاعب والحفظ ----------
G.newState = function () {
  return {
    money: 50, rep: 0, hp: 100, time: 9, introDone: false,
    pos: [0, 0, -96], weapons: ['fist'], equipped: 'fist', unlocked: ['fist'],
    vehicles: [], clothes: { shirt: '#3d6fb6', pants: '#2b2b33', cap: '' }, look: { skin: '#b07a50', hairStyle: 'short', hair: '#1b1410', brows: 'thick', beard: '', mus: '', body: 'normal' }, career: 'groom', guards: 0, msgs: [], stock: 0, mugged: 0, ammo: {}, stolen: [], robbed: {}, days: 0,
    done: {}, wantedLv: 0
  };
};
G.S = G.newState();
G.hasSave = function () { return !!G.store.get('midan_save_v2'); };
G.save = function (quiet) {
  if (G.player) { var p = G.player.root.position; G.S.pos = [p.x, 0, p.z]; }
  G.S.wantedLv = 0;
  var ok = G.store.set('midan_save_v2', G.S);
  if (!quiet && G.ui) G.ui.toast(ok ? 'اتحفظت اللعبة' : 'معرفتش أحفظ اللعبة');
};
G.store.del('midan_save_v1'); // بداية جديدة للكل
  G.load = function () {
  var s = G.store.get('midan_save_v2');
  G.S = Object.assign(G.newState(), s || {});
  return !!s;
};

// ---------- الصوت ----------
G.audio = (function () {
  var ctx = null, master = null, eng = null, siren = null;
  function init() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.connect(ctx.destination); setVol();
    } catch (e) { ctx = null; }
  }
  function setVol() { if (master) master.gain.value = G.settings.sound ? G.settings.vol : 0; }
  function tone(freq, dur, type, vol, slide) {
    if (!ctx) return;
    var o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.type = type || 'square'; o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(slide, t + dur);
    g.gain.setValueAtTime(vol || 0.2, t); g.gain.exponentialRampToValueAtTime(0.001, t + dur);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.02);
  }
  function noise(dur, vol, fq) {
    if (!ctx) return;
    var n = Math.floor(ctx.sampleRate * dur), b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (var i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / n);
    var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    s.buffer = b; f.type = 'lowpass'; f.frequency.value = fq || 900; g.gain.value = vol || 0.4;
    s.connect(f); f.connect(g); g.connect(master); s.start();
  }
  function engine(on, rpm, kind) {
    if (!ctx) return;
    if (on && !eng) {
      var o = ctx.createOscillator(), o2 = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o2.type = 'square'; f.type = 'lowpass'; f.frequency.value = 600; g.gain.value = 0.0;
      o.connect(f); o2.connect(f); f.connect(g); g.connect(master); o.start(); o2.start();
      eng = { o: o, o2: o2, g: g, f: f };
    }
    if (!on && eng) { var e = eng; eng = null; e.g.gain.setTargetAtTime(0, ctx.currentTime, 0.05); setTimeout(function () { try { e.o.stop(); e.o2.stop(); } catch (x) {} }, 300); return; }
    if (eng) {
      var base = kind === 'bike' ? 55 : kind === 'tuktuk' ? 42 : kind === 'bus' ? 30 : 36;
      var fq = base + rpm * base * 2.2;
      eng.o.frequency.setTargetAtTime(fq, ctx.currentTime, 0.05);
      eng.o2.frequency.setTargetAtTime(fq * 0.5, ctx.currentTime, 0.05);
      eng.g.gain.setTargetAtTime(0.09 + rpm * 0.07, ctx.currentTime, 0.05);
    }
  }
  function sirenOn(on) {
    if (!ctx) return;
    if (on && !siren) {
      var o = ctx.createOscillator(), g = ctx.createGain(), l = ctx.createOscillator(), lg = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = 750; l.frequency.value = 1.2; lg.gain.value = 200; g.gain.value = 0.05;
      l.connect(lg); lg.connect(o.frequency); o.connect(g); g.connect(master); o.start(); l.start();
      siren = { o: o, l: l, g: g };
    } else if (!on && siren) { try { siren.o.stop(); siren.l.stop(); } catch (e) {} siren = null; }
  }
  var amb = null;
  function ambient(on) {
    if (!ctx) return;
    if (on && !amb) {
      var n = ctx.sampleRate * 2, b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0), last = 0;
      for (var i = 0; i < n; i++) { last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02; d[i] = last * 3.5; }
      var s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = b; s.loop = true; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0.12;
      s.connect(f); f.connect(g); g.connect(master); s.start(); amb = { s: s, g: g };
    } else if (!on && amb) { try { amb.s.stop(); } catch (e) {} amb = null; }
  }
  function farHorn() { var f = G.pick([380, 420, 520, 640]); tone(f, 0.25, 'square', 0.025); tone(f * 1.26, 0.25, 'square', 0.018); }
  return {
    init: init, setVol: setVol, engine: engine, siren: sirenOn, ambient: ambient, farHorn: farHorn,
    hit: function () { noise(0.18, 0.5, 700); tone(140, 0.15, 'square', 0.15, 60); },
    bang: function (big) { noise(big ? 0.35 : 0.2, big ? 0.9 : 0.7, big ? 1600 : 2600); tone(big ? 90 : 160, 0.12, 'square', 0.2, 40); },
    swing: function () { noise(0.12, 0.15, 2500); },
    coin: function () { tone(880, 0.08, 'square', 0.12); setTimeout(function () { tone(1320, 0.12, 'square', 0.12); }, 80); },
    horn: function (k) { var f = k === 'tuktuk' ? 620 : k === 'bike' ? 700 : 400; tone(f, 0.35, 'square', 0.12); tone(f * 1.26, 0.35, 'square', 0.08); },
    ok: function () { tone(523, 0.1, 'triangle', 0.2); setTimeout(function () { tone(784, 0.18, 'triangle', 0.2); }, 100); },
    bad: function () { tone(220, 0.3, 'sawtooth', 0.15, 110); },
    click: function () { tone(660, 0.04, 'square', 0.06); }
  };
})();

// ---------- التحكم ----------
G.input = { mx: 0, my: 0, run: false, atk: false, int: false, horn: false, camDX: 0, camDY: 0, keys: {} };
G.setupInput = function () {
  var I = G.input, joy = G.$('joy'), knob = G.$('knob'), kI = knob.firstElementChild;
  var jId = null, jx = 0, jy = 0, camT = I._camT = {};
  joy.addEventListener('touchstart', function (e) {
    e.preventDefault(); var t = e.changedTouches[0]; if (jId !== null) return;
    jId = t.identifier; jx = t.clientX; jy = t.clientY;
    knob.style.display = 'block'; knob.style.left = (jx - 60) + 'px'; knob.style.top = (jy - 60) + 'px';
  }, { passive: false });
  function jMove(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === jId) {
        var dx = t.clientX - jx, dy = t.clientY - jy, l = Math.sqrt(dx * dx + dy * dy), m = 50;
        if (l > m) { dx *= m / l; dy *= m / l; }
        I.mx = dx / m; I.my = dy / m; kI.style.transform = 'translate(' + dx + 'px,' + dy + 'px)';
      } else if (camT[t.identifier]) {
        var c = camT[t.identifier]; I.camDX += t.clientX - c.x; I.camDY += t.clientY - c.y; c.x = t.clientX; c.y = t.clientY;
      }
    }
  }
  function jEnd(e) {
    for (var i = 0; i < e.changedTouches.length; i++) {
      var t = e.changedTouches[i];
      if (t.identifier === jId) { jId = null; I.mx = I.my = 0; knob.style.display = 'none'; kI.style.transform = ''; }
      delete camT[t.identifier];
    }
  }
  window.addEventListener('touchmove', jMove, { passive: false });
  window.addEventListener('touchend', jEnd); window.addEventListener('touchcancel', jEnd);
  // سحب الكاميرا من أي مكان فاضي في الشاشة
  G.$('gl').addEventListener('touchstart', function (e) {
    var t = e.changedTouches[0]; camT[t.identifier] = { x: t.clientX, y: t.clientY };
  }, { passive: true });
  var md = false, lx = 0, ly = 0;
  G.$('gl').addEventListener('mousedown', function (e) { md = true; lx = e.clientX; ly = e.clientY; });
  window.addEventListener('mouseup', function () { md = false; });
  window.addEventListener('mousemove', function (e) { if (md) { I.camDX += e.clientX - lx; I.camDY += e.clientY - ly; lx = e.clientX; ly = e.clientY; } });
  I.held = {};
  function hold(id, key) {
    var b = G.$(id);
    b.addEventListener('touchstart', function (e) { e.preventDefault(); e.stopPropagation(); I[key] = true; I.held[key] = true; G.audio.init();
      // زرار الضرب والتنشين: تقدر تسحب صباعك عليهم عشان تحرك مكان النيشان
      if (key === 'atk' || key === 'aimT') { var t = e.changedTouches[0]; camT[t.identifier] = { x: t.clientX, y: t.clientY }; } }, { passive: false });
    b.addEventListener('touchend', function () { I.held[key] = false; }); b.addEventListener('touchcancel', function () { I.held[key] = false; });
    b.addEventListener('mousedown', function () { I[key] = true; I.held[key] = true; });
    window.addEventListener('mouseup', function () { I.held[key] = false; });
  }
  // لما يكون صباع على الجويستيك، الأزرار العادية (القوايم والموبايل والأسلحة) لازم تشتغل برضه
  document.addEventListener('touchstart', function (e) {
    if (e.touches.length < 2) return;
    var t = e.changedTouches[0], el = t && document.elementFromPoint(t.clientX, t.clientY), b = el && el.closest('button, #mini');
    if (!b || b.disabled || b.closest('#acts') || b.id === 'joy') return;
    e.preventDefault(); G.audio.init();
    if (b.id === 'mini') { b.dispatchEvent(new PointerEvent('pointerdown', { pointerId: 900 + t.identifier, clientX: t.clientX, clientY: t.clientY, bubbles: true })); b.dispatchEvent(new PointerEvent('pointerup', { pointerId: 900 + t.identifier, clientX: t.clientX, clientY: t.clientY, bubbles: true })); }
    else b.click();
  }, { capture: true, passive: false });
  hold('bAtk', 'atk'); hold('bInt', 'int'); hold('bHorn', 'horn'); hold('bJump', 'jump'); hold('bAim', 'aimT');
  var run = G.$('bRun');
  function tRun(e) { if (e) { e.preventDefault(); e.stopPropagation(); } I.run = !I.run; run.classList.toggle('on', I.run); }
  run.addEventListener('touchstart', tRun, { passive: false });
  run.addEventListener('click', function () { tRun(); }); // اللمس بيلغي الكليك تلقائيًا
  window.addEventListener('keydown', function (e) {
    I.keys[e.code] = true;
    if (e.code === 'Space') { I.atk = true; I.held.atk = true; }
    if (e.code === 'KeyE') I.int = true;
    if (e.code === 'KeyH') I.horn = true;
    if (e.code === 'KeyF') I.jump = true;
    if (e.code === 'KeyR') I.aimT = true;
    if (e.code === 'ShiftLeft') { I.run = true; run.classList.add('on'); }
  });
  window.addEventListener('keyup', function (e) {
    I.keys[e.code] = false; if (e.code === 'Space') I.held.atk = false;
    if (e.code === 'ShiftLeft') { I.run = false; run.classList.remove('on'); }
  });
};
G.readMove = function () {
  var I = G.input, k = I.keys, x = I.mx, y = I.my;
  if (k.KeyW || k.ArrowUp) y = -1; if (k.KeyS || k.ArrowDown) y = 1;
  if (k.KeyA || k.ArrowLeft) x = -1; if (k.KeyD || k.ArrowRight) x = 1;
  return { x: x, y: y };
};
