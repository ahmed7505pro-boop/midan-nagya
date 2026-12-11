// ui.js — الواجهة: العدادات، الحوار، المحلات، القوائم، الخريطة المصغرة
'use strict';
(function () {
  var U = G.ui = {}, $ = G.$, E = G.esc;
  var acts = {};
  U.open = false;

  // ---------- عام ----------
  var toastT = null;
  U.toast = function (t, ms) {
    var el = $('toast'); el.textContent = t || ''; el.style.opacity = 1;
    clearTimeout(toastT); toastT = setTimeout(function () { el.style.opacity = 0; }, ms || 2200);
  };
  // إشعار صغير جنب الموبايل (مش في نص الشاشة)
  $('ammo').addEventListener('click', function () { if (G.player) G.actors.reload(G.player); });
  var hmT = null;
  // علامة الإصابة: ٤ شرط مايلة حوالين النيشان.. أبيض للجسم، أحمر للراس، وأكبر لو وقع
  U.hitMark = function (k) { var c = $('hmk'); if (!c) return; c.className = ''; void c.offsetWidth; c.className = 'on ' + (k || 'body'); clearTimeout(hmT); hmT = setTimeout(function () { c.className = ''; }, k === 'kill' ? 380 : 220); if (k === 'head' || k === 'kill') G.audio.click(); };
  var notifT = null;
  U.notif = function (from, text) {
    var el = $('notif'); $('notifF').textContent = from; $('notifT').textContent = text.length > 70 ? text.slice(0, 68) + '…' : text;
    el.classList.remove('hide', 'out'); void el.offsetWidth; el.classList.add('in');
    clearTimeout(notifT); notifT = setTimeout(function () { el.classList.remove('in'); el.classList.add('out'); notifT = setTimeout(function () { el.classList.add('hide'); }, 300); }, 3200);
  };
  var bigT = null;
  U.big = function (t, ms) {
    var el = $('big'); el.textContent = t; el.classList.add('on');
    clearTimeout(bigT); bigT = setTimeout(function () { el.classList.remove('on'); }, ms || 2000);
  };
  U.fade = function (on) { $('fade').classList.toggle('on', on); };
  U.objective = function (t) { var o = $('obj'); if (!t) { o.classList.add('hide'); return; } o.classList.remove('hide'); if ($('objT').textContent !== t) $('objT').textContent = t; };
  U.timer = function (s) { $('timer').textContent = s == null ? '' : '⏱ ' + G.num(Math.max(0, Math.ceil(s))); };

  // ---------- العدادات ----------
  var last = {};
  U.hud = function () {
    var S = G.S;
    if (last.m !== S.money) { $('money').textContent = G.moneyTxt(); last.m = S.money; }
    if (last.r !== S.rep) { $('rep').textContent = 'السمعة: ' + G.num(S.rep); last.r = S.rep; }
    var hp = G.player ? Math.max(0, G.player.hp) : 100;
    var hpp = G.player ? hp / (G.player.maxHp || 100) * 100 : 100;
    if (last.h !== Math.round(hpp)) { $('hpI').style.width = hpp + '%'; last.h = Math.round(hpp); }
    var h = Math.floor(S.time), mnt = Math.floor((S.time - h) * 60 / 10) * 10, tag = h < 12 ? 'ص' : 'م', h12 = h % 12 || 12;
    var ck = G.num(h12) + ':' + (mnt < 10 ? '٠' : '') + G.num(mnt) + ' ' + tag;
    if (last.c !== ck) { $('clock').textContent = ck; last.c = ck; }
    var W = G.WEAP[S.equipped], rl = G.player && G.player.reloadT > 0, at = W && W.gun ? G.isRifai() ? '∞' : (rl ? 'بيعمّر...' : G.num((S.mag || {})[S.equipped] || 0) + ' / ' + G.num((S.ammo || {})[S.equipped] || 0)) : '';
    if (last.a !== at) { $('ammo').textContent = at; $('ammo').classList.toggle('hide', !at); last.a = at; }
    var lv = (S.stolen || []).reduce(function (t, x) { return t + x.v; }, 0), lt = lv ? 'مسروقات: ' + G.num(lv) + ' ج' : '';
    if (last.l !== lt) { $('loot').textContent = lt; $('loot').classList.toggle('hide', !lt); last.l = lt; }
    U.quick();
    var w = S.wantedLv; if (last.w !== w) { $('wanted').textContent = w ? '★'.repeat(w) + '☆'.repeat(5 - w) : ''; last.w = w; }
  };

  // ---------- الخريطة المصغرة ----------
  var mc = $('miniC'), mx = mc.getContext('2d');
  function fitMini() {
    var el = $('mini'), r = el.getBoundingClientRect(), dpr = Math.min(window.devicePixelRatio || 1, 2), w = Math.round(Math.min(1100, r.width * dpr)); if (r.width < 20) return;
    if (mc.width !== w) { mc.width = mc.height = w; }
  }
  // الخريطة الكبيرة: زوم بالصوابع أو بالأزرار، واسحب عشان تتحرك فيها
  var MZ = U.mapZoom = { z: 1, cx: 0, cz: 0 }, ptrs = {}, moved = false, pinch0 = 0, z0 = 1, el0 = $('mini');
  function isBig() { return el0.classList.contains('big'); }
  function setZoom(z) {
    var W = G.world, old = MZ.z; MZ.z = G.clamp(z, 1, 5);
    if (old <= 1 && MZ.z > 1 && G.player) { MZ.cx = G.player.root.position.x; MZ.cz = G.player.root.position.z; }
    clampMZ(); $('zoomIn').disabled = MZ.z >= 5; $('zoomOut').disabled = MZ.z <= 1;
  }
  function clampMZ() { var W = G.world, half = W.MAPW / 2 - W.MAPW / MZ.z / 2; MZ.cx = G.clamp(MZ.cx, -half, half); MZ.cz = G.clamp(MZ.cz, -half, half); }
  function toggleMap() { el0.classList.toggle('big'); $('mapZoom').classList.toggle('hide', !isBig()); if (!isBig()) MZ.z = 1; setZoom(MZ.z); fitMini(); }
  el0.addEventListener('pointerdown', function (e) {
    ptrs[e.pointerId] = { x: e.clientX, y: e.clientY }; try { el0.setPointerCapture(e.pointerId); } catch (er) {}
    var k = Object.keys(ptrs); if (k.length === 1) moved = false;
    if (k.length === 2) { var a = ptrs[k[0]], b = ptrs[k[1]]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y) || 1; z0 = MZ.z; moved = true; }
  });
  el0.addEventListener('pointermove', function (e) {
    var p = ptrs[e.pointerId]; if (!p) return;
    var dx = e.clientX - p.x, dy = e.clientY - p.y; p.x = e.clientX; p.y = e.clientY;
    if (!isBig()) return;
    var k = Object.keys(ptrs);
    if (k.length >= 2) { var a = ptrs[k[0]], b = ptrs[k[1]]; setZoom(z0 * Math.hypot(a.x - b.x, a.y - b.y) / pinch0); return; }
    if (Math.abs(dx) + Math.abs(dy) > 0) { p.t = (p.t || 0) + Math.abs(dx) + Math.abs(dy); if (p.t > 8) moved = true; }
    if (MZ.z > 1 && moved) { var span = G.world.MAPW / MZ.z, r = el0.getBoundingClientRect(); MZ.cx -= dx * span / r.width; MZ.cz -= dy * span / r.height; clampMZ(); }
  });
  function up(e) { if (!ptrs[e.pointerId]) return; delete ptrs[e.pointerId]; if (!Object.keys(ptrs).length && !moved && e.type === 'pointerup') toggleMap(); }
  el0.addEventListener('pointerup', up); el0.addEventListener('pointercancel', up);
  $('zoomIn').addEventListener('click', function () { G.audio.click(); setZoom(MZ.z * 1.6); });
  $('zoomOut').addEventListener('click', function () { G.audio.click(); setZoom(MZ.z / 1.6); });
  $('zoomClose').addEventListener('click', function () { G.audio.click(); if (isBig()) toggleMap(); });
  window.addEventListener('resize', fitMini); setTimeout(fitMini, 500);
  U.mini = function () {
    if (!G.world.mini || !G.player) return;
    if (mc.width < 40 || (U._fitT = (U._fitT || 0) + 1) % 20 === 0) fitMini();
    var big = G.$('mini').classList.contains('big'), S = mc.width, src = G.world.mini, W = G.world, u = S / 260;
    var pp = G.player.root.position, k = src.width / W.MAPW, span = big ? W.MAPW / MZ.z : 95;
    if (pp.x > 260) { mx.fillStyle = '#2b2620'; mx.fillRect(0, 0, S, S); mx.fillStyle = '#ffcc29'; mx.font = 'bold ' + Math.round(16 * u) + 'px Cairo'; mx.textAlign = 'center'; mx.direction = G.lang === 'en' ? 'ltr' : 'rtl'; mx.fillText(G.T('جوه البيت'), S / 2, S / 2); return; } // متر ظاهر في الخريطة
    var cx = big ? (MZ.z > 1 ? MZ.cx : 0) : pp.x, cz = big ? (MZ.z > 1 ? MZ.cz : 0) : pp.z, sc = S / span;
    mx.save(); mx.fillStyle = '#2b2620'; mx.fillRect(0, 0, S, S);
    var sx = (cx - span / 2 + W.MAPW / 2) * k, sz = (cz - span / 2 + W.MAPW / 2) * k;
    mx.drawImage(src, sx, sz, span * k, span * k, 0, 0, S, S);
    function pt(x, z) { return [(x - cx) * sc + S / 2, (z - cz) * sc + S / 2]; }
    // الخط الأصفر لمكان المهمة
    var R = G.story.route;
    if (R && R.length > 1) {
      mx.lineCap = 'round'; mx.lineJoin = 'round';
      mx.strokeStyle = 'rgba(0,0,0,.55)'; mx.lineWidth = (big ? 6 : 8) * u; mx.beginPath(); R.forEach(function (q, i) { var a = pt(q[0], q[1]); if (i) mx.lineTo(a[0], a[1]); else mx.moveTo(a[0], a[1]); }); mx.stroke();
      mx.strokeStyle = '#ffd23a'; mx.lineWidth = (big ? 3.5 : 5) * u; mx.stroke();
    }
    // أسامي الأماكن بحجم ثابت يتقري
    mx.direction = 'rtl'; mx.textAlign = 'center'; mx.textBaseline = 'middle'; mx.font = 'bold ' + Math.round((big ? 11 : 12) * u) + 'px Cairo, sans-serif';
    Object.keys(W.places).forEach(function (n) {
      var pl = W.places[n]; if (!pl || !pl.name || n === 'stop' || n === 'sona' || pl.secret) return;
      var q = pt(pl.x, pl.z); if (q[0] < -40 || q[1] < -20 || q[0] > S + 40 || q[1] > S + 20) return;
      var tw = mx.measureText(G.T(pl.name)).width + 8 * u;
      mx.fillStyle = 'rgba(27,23,20,.82)'; mx.fillRect(q[0] - tw / 2, q[1] - 9 * u, tw, 18 * u); mx.fillStyle = '#ffcc29'; mx.fillText(G.T(pl.name), q[0], q[1] + u);
    });
    function dot(x, z, c, r) { r *= u; var q = pt(x, z); q[0] = G.clamp(q[0], 6 * u, S - 6 * u); q[1] = G.clamp(q[1], 6 * u, S - 6 * u); mx.fillStyle = c; mx.beginPath(); mx.arc(q[0], q[1], r, 0, 7); mx.fill(); mx.strokeStyle = '#000'; mx.lineWidth = 2 * u; mx.stroke(); }
    Object.keys(G.story.npcs).forEach(function (id) {
      var n = G.story.npcs[id]; if (!n.root.visible) return; var m = G.story.offerFor(id);
      if (m && !G.story.active && (!m.repeat || id === 'sona' || id === 'saqr')) dot(n.root.position.x, n.root.position.z, '#7affb0', 6);
    });
    G.actors.list.forEach(function (a) { if (a.dead()) return; if (a.kind === 'police' && a.chase) dot(a.root.position.x, a.root.position.z, '#4f7bff', 4); if (a.kind === 'gang') dot(a.root.position.x, a.root.position.z, '#ff5c4a', 4); });
    if (!big) W.houses.forEach(function (h) { if (G.S.robbed[h.id] === G.S.days) return; var q = pt(h.x, h.z); if (q[0] < 0 || q[1] < 0 || q[0] > S || q[1] > S) return; mx.fillStyle = '#3fae2a'; mx.fillRect(q[0] - 4 * u, q[1] - 4 * u, 8 * u, 8 * u); mx.strokeStyle = '#000'; mx.lineWidth = 1.5 * u; mx.strokeRect(q[0] - 4 * u, q[1] - 4 * u, 8 * u, 8 * u); });
    G.veh.policeCars.forEach(function (v) { dot(v.root.position.x, v.root.position.z, '#4f7bff', 5); });
    G.story.cans.forEach(function (c) { dot(c.position.x, c.position.z, '#ff3b3b', 4); });
    if (G.net && G.net.remotes) Object.keys(G.net.remotes).forEach(function (kk) { var r = G.net.remotes[kk]; dot(r.cur.x, r.cur.z, '#ff9de2', 5); });
    if (G.story.markerPos) dot(G.story.markerPos.x, G.story.markerPos.z, '#ffcc29', 7);
    var pt2 = G.phone.target && G.phone.target(); if (pt2) dot(pt2.x, pt2.z, '#b05cff', 8);
    var q = pt(pp.x, pp.z), yaw = G.veh.cur ? G.veh.cur.yaw : G.player.yaw;
    mx.translate(q[0], q[1]); mx.rotate(-yaw + Math.PI); mx.scale(u, u);
    mx.fillStyle = '#fff'; mx.beginPath(); mx.moveTo(0, -9); mx.lineTo(6, 7); mx.lineTo(0, 3); mx.lineTo(-6, 7); mx.closePath(); mx.fill(); mx.strokeStyle = '#000'; mx.lineWidth = 2; mx.stroke();
    mx.restore();
  };

  // ---------- الحوار ----------
  var dq = null, dqI = 0, dqCh = null, dqCb = null;
  U.dialog = function (lines, choices, cb) {
    dq = lines; dqI = 0; dqCh = choices; dqCb = cb; U.open = true;
    $('dlg').classList.remove('hide'); showLine();
  };
  function showLine() {
    var l = dq[dqI]; $('dlgName').textContent = l[0]; $('dlgText').textContent = l[1];
    var last = dqI === dq.length - 1, ch = $('dlgCh'); ch.innerHTML = '';
    $('dlgNext').style.display = last && dqCh ? 'none' : '';
    if (last && dqCh) dqCh.forEach(function (c, i) { var b = document.createElement('button'); b.textContent = c.t; if (i) b.className = 'alt'; b.onclick = function (e) { e.stopPropagation(); endDialog(); c.f(); }; ch.appendChild(b); });
  }
  function endDialog() { $('dlg').classList.add('hide'); U.open = false; dq = null; }
  $('dlg').addEventListener('click', function () {
    if (!dq) return;
    if (dqI < dq.length - 1) { dqI++; showLine(); G.audio.click(); return; }
    if (dqCh) return;
    var cb = dqCb; endDialog(); if (cb) cb();
  });

  // ---------- النوافذ ----------
  var closeT = null, openT = null;
  U.modal = function (html, handlers) {
    acts = handlers || {}; var m = $('modal'), p = $('modalP'), fresh = m.classList.contains('hide') || m.classList.contains('closing');
    clearTimeout(closeT); m.classList.remove('closing');
    // لو بنعيد رسم نفس القايمة (زي لما تشتري) خليك في نفس المكان من غير ما ترجع لفوق
    var keep = !fresh && U.open, st1 = p.scrollTop, pb = p.querySelector('.ph-body'), st2 = pb ? pb.scrollTop : 0, ttl = p.querySelector('.ph-top b'), t0 = ttl ? ttl.textContent : null;
    p.classList.remove('phone', 'app'); p.innerHTML = html; m.classList.remove('hide');
    // سهم رجوع فوق في كل قايمة (الموبايل ليه سهمه)
    if (html.indexOf('ph-bar') < 0) p.insertAdjacentHTML('afterbegin', '<button class="pnl-back alt" data-a="__back" aria-label="رجوع"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button>');
    if (keep) { p.scrollTop = st1; U.keepScroll = { y: st2, t: t0 }; } else U.keepScroll = null;
    if (fresh && !U.open) { p.classList.remove('opening'); void p.offsetWidth; p.classList.add('opening'); clearTimeout(openT); openT = setTimeout(function () { p.classList.remove('opening'); }, 600); }
    U.open = true;
  };
  U.close = function () {
    var m = $('modal'); U.open = false; m.classList.add('closing');
    clearTimeout(closeT); closeT = setTimeout(function () { m.classList.add('hide'); m.classList.remove('closing'); }, 170);
    if (U.onClose) { var f = U.onClose; U.onClose = null; f(); }
  };
  // دوسة في أي حتة برّه القايمة = رجوع
  $('modal').addEventListener('click', function (e) {
    if (e.target !== $('modal') || !U.open) return;
    G.audio.click(); if (acts.done) return acts.done(); U.close();
  });
  $('modalP').addEventListener('click', function (e) {
    var b = e.target.closest('[data-a]'); if (!b || b.disabled) return;
    var a = b.getAttribute('data-a'), arg = b.getAttribute('data-i');
    G.audio.click();
    if (a === 'close') return U.close();
    if (a === '__back') { if (acts.done) return acts.done(); return U.close(); }
    if (acts[a]) acts[a](arg, b);
  });
  var CLOSE = '<button class="close alt" data-a="close">رجوع</button>';

  // ---------- المحلات ----------
  U.shop = function (key) {
    var sh = G.story.SHOPS[key];
    if (sh.clothes) return U.clothes();
    if (sh.garage) return U.garage();
    if (sh.secret) return U.secret(G.story.npcs.shawky && G.dist2(G.player.root.position.x, G.player.root.position.z, G.story.npcs.shawky.root.position.x, G.story.npcs.shawky.root.position.z) < 6 ? 'مخزن عم شوقي' : 'ورشة بلية الحداد');
    if (sh.police) return U.police();
    var h = '<h2>' + E(sh.title) + '</h2><p>معاك ' + G.num(G.S.money) + ' ج — الصحة ' + G.num(G.player.hp) + '٪</p>';
    sh.items.forEach(function (it, i) {
      var fr = G.isHatem(); h += '<div class="row"><div class="info">' + E(it.n) + '<small>+' + G.num(it.hp) + ' صحة</small></div><button data-a="buy" data-i="' + i + '"' + (!fr && G.S.money < it.p ? ' disabled' : '') + '>' + (fr ? 'ببلاش' : G.num(it.p) + ' ج') + '</button></div>';
    });
    U.modal(h + CLOSE, {
      buy: function (i) {
        var it = sh.items[+i], fr = G.isHatem(); if (!fr && G.S.money < it.p) return;
        if (!fr) G.S.money -= it.p; G.player.hp = Math.min(G.player.maxHp || 100, G.player.hp + it.hp); G.audio.coin();
        U.toast(fr ? 'على حساب القهوة يا معلم حاتم — ' + it.n : 'بالهنا والشفا — ' + it.n); U.shop(key);
      }
    });
  };
  U.clothes = function () {
    var c = G.S.clothes, h = '<h2>محل هدوم الشياكة</h2><p>معاك ' + G.num(G.S.money) + ' ج</p>';
    G.story.CLOTHES.forEach(function (it, i) {
      var on = c[it.slot] === it.c;
      h += '<div class="row"><div class="info"><span class="sw" style="background:' + (it.c || 'transparent') + '"></span> ' + E(it.n) + '</div>' +
        (on ? '<button class="alt" disabled>لابسه</button>' : '<button data-a="buy" data-i="' + i + '"' + (G.S.money < it.p ? ' disabled' : '') + '>' + (it.p ? G.num(it.p) + ' ج' : 'البس') + '</button>') + '</div>';
    });
    U.modal(h + CLOSE, {
      buy: function (i) {
        var it = G.story.CLOTHES[+i]; if (G.S.money < it.p) return;
        G.S.money -= it.p; G.S.clothes[it.slot] = it.c; G.game.refreshLook(); G.audio.coin(); U.toast('شكلك بقى عالمي'); U.clothes();
      }
    });
  };
  U.garage = function () {
    var h = '<h2>جراج الأسطى جابر</h2><p>معاك ' + G.num(G.S.money) + ' ج</p><h3>للبيع</h3>';
    ['bike', 'sport', 'tuktuk', 'car', 'hatch'].forEach(function (t) {
      var T = G.VTYPES[t];
      h += '<div class="row"><div class="info">' + E(T.name) + '<small>أقصى سرعة ' + G.num(T.max * 4) + ' كيلو في الساعة</small></div><button data-a="buy" data-i="' + t + '"' + (G.S.money < T.price ? ' disabled' : '') + '>' + G.num(T.price) + ' ج</button></div>';
    });
    h += '<h3>مركباتك</h3>' + ownedRows(true);
    U.modal(h + CLOSE, {
      buy: function (t) {
        var T = G.VTYPES[t]; if (G.S.money < T.price) return;
        G.S.money -= T.price; G.S.vehicles.push({ type: t, color: null }); G.audio.ok(); G.save(true);
        U.toast('مبروك! ' + T.name + ' بقى بتاعك ومركون في الجراج'); U.garage();
      },
      out: function (i) { U.close(); G.game.takeOut(+i); }
    });
  };
  function ownedRows(atGarage) {
    if (!G.S.vehicles.length) return '<p>لسه معندكش مركبات. اشتري من جراج الأسطى جابر.</p>';
    var h = '';
    G.S.vehicles.forEach(function (v, i) {
      var T = G.VTYPES[v.type], outNow = G.game.ownedOut === i;
      h += '<div class="row"><div class="info">' + E(T.name) + (outNow ? '<small>برّه دلوقتي</small>' : '<small>في الجراج</small>') + '</div>' +
        (atGarage ? '<button data-a="out" data-i="' + i + '">طلّعه</button>' : '') + '</div>';
    });
    return h;
  }
  U.secret = function (title) {
    var h = '<h2>' + E(title || 'مخزن سري') + '</h2><p>بيع وشرا من غير أسئلة. معاك ' + G.num(G.S.money) + ' ج</p>';
    var st = G.S.stolen || [], sv = st.reduce(function (t, x) { return t + x.v; }, 0);
    if (sv) h += '<div class="row"><div class="info">بيع المسروقات<small>' + E(st.map(function (x) { return x.n; }).join('، ')) + '</small></div><button data-a="sell">' + G.num(sv) + ' ج</button></div>';
    var canHaggle = sv && (G.S.career === 'dealer' || G.isRifai()) && title === 'مخزن عم شوقي';
    if (canHaggle) h += '<div class="row"><div class="info">فاصل عم شوقي<small>' + ((G.S.stock || 0) >= 5 ? 'هتدّيله ٥ وحدات بضاعة على البيعة وتاخد سعر أعلى' : 'محتاج ٥ وحدات بضاعة معاك عشان تفاصل') + '</small></div><button data-a="haggle"' + ((G.S.stock || 0) < 5 ? ' disabled' : '') + '>فاصل</button></div>';
    Object.keys(G.WEAP).forEach(function (k) {
      if (k === 'fist') return; var W = G.WEAP[k], has = G.S.weapons.indexOf(k) >= 0;
      h += '<div class="row"><div class="info">' + E(W.name) + '<small>' + (W.gun ? 'سلاح نار — مداه ' + G.num(W.range) + ' متر' : 'قوة الضربة ' + G.num(W.dmg)) + (has ? ' — معاك' : '') + '</small></div>' +
        (has ? '<button class="alt" data-a="eq" data-i="' + k + '">امسكها</button>' : '<button data-a="buy" data-i="' + k + '"' + (G.S.money < W.price ? ' disabled' : '') + '>' + G.num(W.price) + ' ج</button>') + '</div>';
      if (W.gun && has) h += '<div class="row"><div class="info">طلقات ' + E(W.name) + '<small>معاك ' + G.num((G.S.ammo || {})[k] || 0) + ' — العلبة فيها ' + G.num(W.ammo) + '</small></div><button data-a="ammo" data-i="' + k + '"' + (G.S.money < W.ammoPrice ? ' disabled' : '') + '>' + G.num(W.ammoPrice) + ' ج</button></div>';
    });
    h += '<div class="row"><div class="info">C4 متفجرات<small>بتفجّر بيها باب خزنة البنك — معاك ' + G.num(G.S.c4 || 0) + '</small></div><button data-a="c4"' + (G.S.money < G.bank.C4_PRICE ? ' disabled' : '') + '>' + G.num(G.bank.C4_PRICE) + ' ج</button></div>';
    U.modal(h + CLOSE, {
      c4: function () { if (G.S.money < G.bank.C4_PRICE) return; G.S.money -= G.bank.C4_PRICE; G.S.c4 = (G.S.c4 || 0) + 1; G.audio.coin(); U.toast('خدت C4.. حطه على باب الخزنة'); U.secret(title); },
      buy: function (k) { var W = G.WEAP[k]; if (G.S.money < W.price) return; G.S.money -= W.price; G.S.weapons.push(k); if (G.S.quick && G.S.quick.length < 3) G.S.quick.push(k); if (W.gun) { G.S.ammo = G.S.ammo || {}; G.S.ammo[k] = (G.S.ammo[k] || 0) + W.ammo; } G.game.equip(k); G.audio.coin(); U.toast('خدت ' + W.name + ' وبقت في إيدك'); U.secret(title); },
      ammo: function (k) { var W = G.WEAP[k]; if (G.S.money < W.ammoPrice) return; G.S.money -= W.ammoPrice; G.S.ammo = G.S.ammo || {}; G.S.ammo[k] = (G.S.ammo[k] || 0) + W.ammo; G.audio.coin(); U.secret(title); },
      haggle: function () {
        if ((G.S.stock || 0) < 5) return;
        var v = (G.S.stolen || []).reduce(function (t, x) { return t + x.v; }, 0), k = G.rand(1.45, 1.9), got = Math.round(v * k / 5) * 5;
        G.S.stock -= 5; G.S.money += got; G.S.stolen = []; G.S.soldLoot = (G.S.soldLoot || 0) + 1; G.audio.coin();
        U.toast('عم شوقي: «ماشي يا عم، علشان خاطر البضاعة» — خدت ' + G.num(got) + ' ج بدل ' + G.num(v)); G.save(true); U.secret(title);
      },
      sell: function () { var v = (G.S.stolen || []).reduce(function (t, x) { return t + x.v; }, 0); G.S.money += v; G.S.stolen = []; G.S.soldLoot = (G.S.soldLoot || 0) + 1; G.audio.coin(); U.toast('بعت المسروقات بـ' + G.num(v) + ' ج'); G.save(true); U.secret(title); },
      eq: function (k) { G.game.equip(k); U.toast('مسكت ' + G.WEAP[k].name); U.secret(title); }
    });
  };
  U.police = function () {
    var lv = G.S.wantedLv, fine = lv * 200;
    var h = '<h2>قسم شرطة نجيّة</h2>' + (lv ? '<p>إنت مطلوب! تقدر تدفع غرامة وتتصالح.</p><div class="row"><div class="info">دفع غرامة</div><button data-a="pay"' + (G.S.money < fine ? ' disabled' : '') + '>' + G.num(fine) + ' ج</button></div>' : '<p>أمين الشرطة: ورقك سليم، امشي من غير مشاكل.</p>');
    U.modal(h + CLOSE, { pay: function () { if (G.S.money < fine) return; G.S.money -= fine; G.game.setWanted(0); U.toast('اتصالحت مع الحكومة'); U.close(); } });
  };

  // ---------- القوائم ----------
  U.missions = function () {
    var h = '<h2>المهام</h2>', S = G.story;
    if (S.active) h += '<div class="row"><div class="info"><b>شغال دلوقتي: ' + E(S.active.title) + '</b><small>' + E(S.active.desc) + '</small></div><button class="red" data-a="cancel">الغيها</button></div>';
    S.M.forEach(function (m) {
      if (S.active && S.active.id === m.id) return;
      var st, giver = m.giver ? S.npcs[m.giver].name : '';
      if (G.S.done[m.id] && !m.repeat) st = 'خلصت ✓';
      else if (S.available(m)) st = (S.repOk(m) ? 'متاحة عند ' : 'محتاجة سمعة ' + G.num(m.minRep) + ' — عند ') + giver;
      else st = 'مقفولة لسه';
      h += '<div class="row"><div class="info">' + E(m.title) + (m.side ? ' (جانبية)' : '') + '<small>' + E(m.desc) + ' — ' + E(st) + '</small></div>' +
        (S.available(m) && !G.S.done[m.id] || (m.repeat && S.available(m)) ? '<button class="alt" data-a="way" data-i="' + m.id + '">حدد المكان</button>' : '') + '</div>';
    });
    U.modal(h + CLOSE, {
      cancel: function () { S.fail('', true); U.toast('اتلغت المهمة'); U.missions(); },
      way: function (id) {
        var m = S.byId(id), n = S.npcs[m.giver]; if (!n) return;
        S.markerPos = { x: n.root.position.x, z: n.root.position.z }; U.close(); U.toast('العلامة الصفرا على الخريطة عند ' + n.name);
      }
    });
  };
  // ---------- شريط الأسلحة السريع (٣ تحت الشاشة) ----------
  function quickList() {
    var S = G.S, ok = function (k) { return S.weapons.indexOf(k) >= 0; }, q = (S.quick || []).filter(ok);
    if (!S.quick) S.weapons.forEach(function (k) { if (q.length < 3 && k !== 'fist' && ok(k)) q.push(k); });
    S.quick = q; return q;
  }
  var lastQ = '';
  U.quick = function () {
    var q = quickList(), hide = !G.player || !!G.veh.cur || G.game.mode !== 'play' || !q.length, key = q.join(',') + '|' + G.S.equipped + '|' + hide;
    if (key === lastQ) return; lastQ = key;
    var el = $('quick'); el.classList.toggle('hide', hide); if (hide) return;
    el.innerHTML = q.map(function (k) { return '<button data-k="' + k + '" class="' + (G.S.equipped === k ? 'on' : '') + '">' + E(G.WEAP[k].name) + '</button>'; }).join('');
  };
  $('quick').addEventListener('click', function (e) {
    var b = e.target.closest('button'); if (!b) return; G.audio.click();
    var k = b.getAttribute('data-k'); G.game.equip(G.S.equipped === k ? 'fist' : k); lastQ = ''; U.quick();
  });
  U.inventory = function () {
    var q = quickList();
    var h = '<h2>الشنطة</h2><p>اختار العِدّة اللي في إيدك. وتقدر تحط ٣ أسلحة تحت الشاشة تبدّل بينهم بسرعة.</p>';
    G.S.weapons.forEach(function (k) {
      var W = G.WEAP[k], inQ = q.indexOf(k) >= 0;
      h += '<div class="row"><div class="info">' + E(W.name) + (G.S.equipped === k ? ' — في إيدك' : '') + '<small>' + (W.gun ? 'طلقات ' + G.num(((G.S.ammo || {})[k] || 0) + ((G.S.mag || {})[k] || 0)) : 'قوة ' + G.num(W.dmg)) + '</small></div>' +
        (G.S.equipped === k ? '' : '<button data-a="eq" data-i="' + k + '">امسكه</button>') +
        (k === 'fist' ? '' : '<button class="alt" data-a="qt" data-i="' + k + '"' + (!inQ && q.length >= 3 ? ' disabled' : '') + '>' + (inQ ? 'شيله من تحت' : 'حطه تحت') + '</button>') + '</div>';
    });
    h += '<p>الصحة: ' + G.num(G.player.hp) + '٪ — الفلوس: ' + G.num(G.S.money) + ' ج</p>';
    U.modal(h + CLOSE, {
      eq: function (k) { G.game.equip(k); U.inventory(); },
      qt: function (k) { var q2 = quickList(), i = q2.indexOf(k); if (i >= 0) q2.splice(i, 1); else if (q2.length < 3) q2.push(k); lastQ = ''; U.quick(); U.inventory(); }
    });
  };
  U.vehicles = function () {
    var g = G.world.places.garage, pp = G.player.root.position, near = G.dist2(pp.x, pp.z, g.x, g.z) < 12;
    var h = '<h2>المركبات</h2>' + (near ? '' : '<p>روح جراج الأسطى جابر عشان تطلّع مركبة.</p>') + ownedRows(near);
    U.modal(h + CLOSE, { out: function (i) { U.close(); G.game.takeOut(+i); } });
  };
  U.pause = function () {
    U.modal('<h2>استراحة</h2><div class="pgrid">' +
      '<button data-a="resume">كمّل اللعب</button><button class="alt" data-a="save">احفظ اللعبة</button>' +
      '<button class="alt" data-a="look">غيّر شكلك</button><button class="alt" data-a="net">أونلاين</button><button class="alt" data-a="set">الإعدادات</button><button class="red" data-a="menu">القائمة الرئيسية</button></div>', {
      resume: U.close, save: function () { G.save(); },
      set: function () { U.settings(U.pause); },
      net: function () { U.netMenu(); },
      look: function () { U.close(); var gm = G.game.mode; G.game.editLook(); },
      menu: function () { G.save(true); U.close(); G.game.toMenu(); }
    });
  };
  U.settings = function (back) {
    var s = G.settings;
    function seg(key, opts) { return '<div class="seg">' + opts.map(function (o) { return '<button data-a="' + key + '" data-i="' + o[0] + '" class="' + (String(s[key]) === String(o[0]) ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>'; }
    var h = '<h2>الإعدادات</h2>' +
      '<div class="row"><div class="info">جودة الجرافيك<small>الخفيفة للأجهزة الضعيفة</small></div>' + seg('quality', [['auto', 'تلقائي'], ['low', 'خفيفة'], ['mid', 'متوسطة'], ['high', 'عالية']]) + '</div>' +
      '<div class="row"><div class="info">اللغة<small>Language</small></div>' + seg('lang', [['ar', 'العربية'], ['en', 'English']]) + '</div>' +
      '<div class="row"><div class="info">الصوت</div>' + seg('sound', [['true', 'شغال'], ['false', 'مقفول']]) + '</div>' +
      '<div class="row"><div class="info">علو الصوت</div><input type="range" id="sVol" min="0" max="1" step="0.1" value="' + s.vol + '"></div>' +
      '<div class="row"><div class="info">الكاميرا<small>من ورا الشخصية، أو من عينها (First Person)</small></div>' + seg('fp', [['false', 'من ورا'], ['true', 'من عينك']]) + '</div>' +
      '<div class="row"><div class="info">حساسية الكاميرا</div><input type="range" id="sSens" min="0.4" max="2" step="0.1" value="' + s.sens + '"></div>' +
      '<div class="row"><div class="info">اسمك في اللعب الجماعي</div><input type="text" id="sName" maxlength="14" value="' + E(s.name) + '"></div>' +
      '<div class="row"><div class="info">مسح التقدم<small>هيبدأ من الأول</small></div><button class="red" data-a="wipe">امسح</button></div>' +
      '<button class="close" data-a="done">تمام</button>';
    U.onClose = null;
    U.modal(h, {
      quality: function (v) { s.quality = v; G.saveSettings(); G.game.applyQuality(); U.settings(back); },
      lang: function (v) { if ((s.lang || 'ar') === v) return; s.lang = v; G.saveSettings(); if (G.game.mode === 'play' && G.save) G.save(true); location.reload(); },
      fp: function (v) { s.fp = v === 'true'; G.saveSettings(); U.settings(back); },
      sound: function (v) { s.sound = v === 'true'; G.saveSettings(); G.audio.setVol(); U.settings(back); },
      wipe: function (v, b) { if (b.textContent !== 'متأكد؟') { b.textContent = 'متأكد؟'; return; } G.store.del('midan_save_v2'); U.toast('اتمسح التقدم'); U.close(); G.game.toMenu(); },
      done: function () { readInputs(); U.close(); if (back) back(); }
    });
    function readInputs() {
      var v = $('sVol'), se = $('sSens'), n = $('sName');
      if (v) s.vol = +v.value; if (se) s.sens = +se.value; if (n) s.name = n.value.trim().slice(0, 14);
      G.saveSettings(); G.audio.setVol();
    }
  };
  U.netMenu = function () {
    var s = G.settings, N = G.net;
    var h = '<h2>أونلاين</h2><p>لازم النت يكون شغال. تقدر تدخل السيرفر العام مع أي حد، أو تعمل أوضة خاصة لصحابك بكود.</p>' +
      '<div class="row"><div class="info">اسمك</div><input type="text" id="nName" maxlength="14" value="' + E(s.name) + '"></div>' +
      '<div class="row"><div class="info"><b>العب أونلاين مع الكل</b><small>سيرفر واحد لكل اللاعبين (لحد ٨): أي حد دايس الزرار ده هتلاقيه معاك</small></div><button data-a="pub">ادخل الأونلاين</button></div>' +
      '<div class="row"><div class="info">اعمل أوضة جديدة لصحابك بس</div><button class="alt" data-a="host">اعمل أوضة</button></div>' +
      '<div class="row"><div class="info">ادخل أوضة صاحبك</div><input type="text" id="nCode" maxlength="6" inputmode="numeric" placeholder="الكود"><button data-a="join">ادخل</button></div>' +
      (N.status() ? '<div class="row"><div class="info">' + E(N.status()) + '</div><button class="red" data-a="leave">اخرج من الأوضة</button></div>' : '') +
      '<div id="msgNet"></div>' + CLOSE;
    U.modal(h, {
      host: function () { saveName(); N.host(); },
      pub: function () { saveName(); N.joinPublic(); },
      join: function () { saveName(); var c = ($('nCode').value || '').replace(/[^0-9٠-٩]/g, ''); c = c.replace(/[٠-٩]/g, function (d) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(d); }); if (c.length < 4) { U.netMsg('اكتب الكود صح (٤ أرقام)'); return; } N.join(c); },
      leave: function () { N.leave(); U.netMenu(); }
    });
    function saveName() { var n = $('nName'); s.name = (n && n.value.trim()) || 'ابن المنطقة'; s.name = s.name.slice(0, 14); G.saveSettings(); }
  };
  // ---------- اختيار الشخصية ----------
  U.creator = function (done, editing) {
    var L = Object.assign({ skin: '#b07a50', hairStyle: 'short', hair: '#1b1410', brows: 'thick', beard: '', mus: '', body: 'normal' }, G.S.look || {});
    var BT = [['normal', 'عادي'], ['thin', 'رفيع'], ['fat', 'تخين'], ['muscle', 'معضّل']], MU = [['', 'من غير'], ['yes', 'شنب']];
    var SK = ['#e2b48e', '#d39b6e', '#b07a50', '#95623d', '#734a2c', '#55341f'];
    var HS = [['short', 'قصير'], ['side', 'مفروق'], ['buzz', 'زيرو'], ['curly', 'كيرلي'], ['long', 'طويل'], ['bald', 'أصلع']];
    var HC = ['#111111', '#2a1a10', '#4a2e1a', '#7a5230', '#8a8a8a', '#6b2e1a'];
    var BR = [['thick', 'تقيلة'], ['thin', 'رفيعة'], ['none', 'من غير']];
    var BD = [['', 'من غير'], ['light', 'خفيفة'], ['full', 'تقيلة']];
    function row(title, key, opts, col) {
      return '<h3>' + title + '</h3><div class="sws">' + opts.map(function (o) {
        var v = col ? o : o[0], on = L[key] === v ? ' on' : '';
        return col ? '<button class="c' + on + '" data-k="' + key + '" data-v="' + v + '" style="background:' + v + '" aria-label="لون"></button>' : '<button class="' + on.trim() + '" data-k="' + key + '" data-v="' + v + '">' + o[1] + '</button>';
      }).join('') + '</div>';
    }
    function draw() {
      var h = '<h2>' + (editing ? 'غيّر شكلك' : 'اعمل شخصيتك') + '</h2>' + row('الجسم', 'body', BT) + row('لون البشرة', 'skin', SK, true) + row('الشعر', 'hairStyle', HS) + row('لون الشعر والحواجب', 'hair', HC, true) +
        row('الحواجب', 'brows', BR) + row('الدقن', 'beard', BD) + row('الشنب', 'mus', MU) +
        '<div class="row" style="border:0;margin-top:10px"><button class="alt" id="crRnd">شكل عشوائي</button><button id="crGo">' + (editing ? 'حفظ' : 'ابدأ') + '</button></div>';
      $('createP').innerHTML = h; G.game.preview(L);
    }
    $('createP').onclick = function (e) {
      var b = e.target.closest('button'); if (!b) return; G.audio.click();
      if (b.id === 'crGo') { G.S.look = L; done(L); return; }
      if (b.id === 'crRnd') { L = { skin: G.pick(SK), hairStyle: G.pick(HS)[0], hair: G.pick(HC), brows: G.pick(BR)[0], beard: G.pick(BD)[0], mus: G.pick(MU)[0], body: G.pick(BT)[0] }; draw(); return; }
      var k = b.getAttribute('data-k'); if (k) { L[k] = b.getAttribute('data-v'); draw(); }
    };
    $('create').classList.remove('hide'); draw();
  };
  // ---------- اختيار المهنة ----------
  U.CAREERS = {
    groom: { n: 'عريس جنة', d: 'شغلك على قدك: سواق توكتوك، وشغل في القهاوي، ولفّات بالموتوسيكلات. الشرطة متقدرش تأذيك، وعندك تطبيق «بلّغ» تبلّغ بيه الشرطة على أي حد يضربك. وتقدر تسرق البيوت وتعمل عصابة', d: 'شغلك على قدك: سواق توكتوك، وشغل في القهاوي، ولفّات بالموتوسيكلات. وتقدر تسرق البيوت وتثبّت الناس في الشارع.', c: '#2f8f5e' },
    dealer: { n: 'ديلر', d: 'بتبيع بضاعة بكميات كبيرة من تطبيق مخصوص على موبايلك، وفلوسك كتير. وتقدر تأجّر لحد ٤ بودي جارد وتطوّرهم، وتمسك أي سلاح، وتسرق بيوت وتفاصل عم شوقي في المسروقات', d: 'بتبيع بضاعة بكميات كبيرة من تطبيق مخصوص على موبايلك، وفلوسك كتير. وتقدر تأجّر لحد ٤ بودي جارد وتطوّرهم. وتقدر تسرق بيوت، ولو معاك بضاعة تفاصل عم شوقي في المسروقات. عيبها: مش هتقدر تشيل غير مطوة ومسدس.', c: '#7a2d5a' },
    rifai: { n: 'رفاعي الدسوقي', hidden: true, d: 'كبير المنطقة. معاك كل الأسلحة، وفلوسك مالهاش آخر، وكل تطبيقات الديلر والسرسجي على موبايلك (من غير بودي جارد). أي حد يمد إيده عليك أو تضربه، الشارع كله يقلب عليه. ومحدش في فيكتوريا يقدر يتحداك. ولو حد قتلك، الحكومة كلها تفضل وراه لحد ما يقع.', c: '#d4af37' },
    hatem: { n: 'حاتم خريطة', hidden: true, d: 'صاحب القهوة وأضخم واحد في المنطقة. صحته ٢٠٠، ومطوته معاه على طول، وضربته بضعف أي حد. أي حاجة من أي قهوة ببلاش، والحكومة متقدرش تمسكه.', c: '#c98a3a' },
    sarsagy: { n: 'سرسجي', d: 'ملكش شغلانة: بتسرق البيوت وتثبّت الناس في الشارع. صحتك أعلى من الكل (٢٢٥ بدل ١٠٠). ولما تقتل لاعب أونلاين بتاخد ٤٫٥٪ من فلوسه', d: 'ملكش شغلانة: بتسرق البيوت وتثبّت الناس في الشارع. ولما تقتل لاعب أونلاين بتاخد ٤٫٥٪ من فلوسه.', c: '#c8442e' }
  };
  function codes() { try { return JSON.parse(localStorage.getItem('mn_codes') || '[]'); } catch (e) { return []; } }
  var CODES = { '9419': 'rifai', '9494': 'hatem' };
  U.career = function (done) {
    var got = codes();
    var h = '<h2>اختار مهنتك</h2><p>المهنة بتحدد شغلك والتطبيقات اللي على موبايلك. مش هتقدر تغيّرها غير بلعبة جديدة.</p>';
    Object.keys(U.CAREERS).forEach(function (k) { var c = U.CAREERS[k]; if (c.hidden && got.indexOf(k) < 0) return; h += '<div class="row"><div class="info"><b style="color:' + c.c + ';filter:brightness(1.6)">' + c.n + '</b><small>' + E(c.d) + '</small></div><button data-c="' + k + '">اختار</button></div>'; });
    h += '<h3>أكواد الشخصيات</h3><div class="row"><input id="crCode" type="text" inputmode="numeric" maxlength="4" placeholder="كود من ٤ أرقام" style="flex:1;text-align:center;letter-spacing:6px"><button class="alt" id="crCodeGo">فعّل</button></div>';
    $('createP').innerHTML = h; $('create').classList.remove('hide');
    $('createP').onclick = function (e) {
      if (e.target.id === 'crCodeGo') {
        var v = ($('crCode').value || '').replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); }).trim(), k = CODES[v];
        if (!/^\d{4}$/.test(v)) { U.toast('الكود ٤ أرقام'); return; }
        if (!k) { G.audio.click(); U.toast('الكود غلط'); return; }
        var L = codes(); if (L.indexOf(k) < 0) { L.push(k); try { localStorage.setItem('mn_codes', JSON.stringify(L)); } catch (x) {} }
        G.audio.ok(); U.toast('اتفتحت شخصية ' + U.CAREERS[k].n); U.career(done); return;
      }
      var b = e.target.closest('[data-c]'); if (!b) return; G.audio.ok(); G.S.career = b.getAttribute('data-c'); $('create').classList.add('hide'); done(); };
  };
  U.netMsg = function (t) { var m = $('msgNet'); if (m) m.textContent = t; else U.toast(t, 3500); };

  // أزرار الـ HUD
  U.bind = function () {
    $('bPause').onclick = function () { if (!U.open) U.pause(); };
    $('bMis').onclick = function () { if (!U.open) U.missions(); };
    $('bInv').onclick = function () { if (!U.open) U.inventory(); };
    $('bVeh').onclick = function () { if (!U.open) U.vehicles(); };
    $('bPhone').onclick = function () { if (!U.open) G.phone.open(); };
  };
})();
