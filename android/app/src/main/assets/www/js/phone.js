// phone.js — الموبايل: رسايل، أوبر، الحساب، وتطبيقات حسب المهنة (شغلانات، البضاعة، الحراسة، بيوت فاضية)
'use strict';
(function () {
  var Ph = G.phone = {}, E = G.esc, $ = G.$;

  // ---------- الرسايل ----------
  Ph.msg = function (from, text, quiet) {
    var m = G.S.msgs || (G.S.msgs = []);
    m.unshift({ f: from, t: text, h: G.S.time, r: false }); if (m.length > 40) m.pop();
    if (!quiet) G.audio.click();
    Ph.badge();
  };
  Ph.badge = function () {
    var n = (G.S.msgs || []).filter(function (x) { return !x.r; }).length, b = $('bPhone');
    if (b) { var s = b.querySelector('em'); s.textContent = n ? G.num(n) : ''; s.classList.toggle('hide', !n); }
  };
  Ph.welcome = function () {
    G.S.msgs = [];
    Ph.msg('حمو', 'حمدالله على السلامة يا كبير! أنا مستنيك على الناصية.', true);
    var c = G.S.career;
    if (c === 'groom') Ph.msg('رضا', 'لو عايز تشتغل: توكتوك عندي، وعم سيد محتاج حد في القهوة، وحمو بيعمل لفّات بالموتوسيكلات. افتح تطبيق «شغلانات».', true);
    if (c === 'dealer') Ph.msg('المورّد', 'نزّلتلك تطبيق «البضاعة». اشتري بضاعة منه، والطلبات هتجيلك على نفس التطبيق. ولو خايف على نفسك، تطبيق «الحراسة» فيه رجالة يمشوا وراك.', true);
    if (c === 'rifai') Ph.msg('حمو', 'المنطقة كلها تحت أمرك يا ريّس رفاعي. البضاعة والشغلانات والبيوت كلها على موبايلك.. وأي محل تدخله، الحساب خالص.', true);
    if (c === 'hatem') Ph.msg('عم سيد', 'القهوة قهوتك يا معلم حاتم.. أي حاجة تطلبها من أي قهوة ببلاش، والحكومة عارفة إنك كبيرها ومحدش يقدر يمسكك.', true);
    if (c === 'sarsagy') Ph.msg('سونة', 'البيوت اللي بابها أخضر أصحابها مسافرين.. وتطبيق «بيوت فاضية» هيدلك عليها. وأي حد ماشي لوحده في الشارع ممكن تثبّته.', true);
    Ph.badge();
  };

  // ---------- واجهة الموبايل ----------
  // أيقونات التطبيقات (رسم بسيط)
  var IC = {
    msgs: '<path d="M4 5h16v11H9l-5 4z"/>',
    uber: '<path d="M5 15l1.5-5h11l1.5 5v4h-2v-2H7v2H5z"/><circle cx="8" cy="15" r="1.2" fill="#000"/><circle cx="16" cy="15" r="1.2" fill="#000"/>',
    me: '<circle cx="12" cy="8" r="4"/><path d="M4 20c0-4 4-6 8-6s8 2 8 6z"/>',
    jobs: '<path d="M9 6V4h6v2h5v13H4V6zm2 0h2V5h-2z"/>',
    drug: '<path d="M3 8l9-4 9 4-9 4zM3 9l8 4v8l-8-4zm18 0v8l-8 4v-8z"/>',
    guard: '<path d="M12 2l8 3v6c0 5-3.5 9-8 11-4.5-2-8-6-8-11V5z"/>',
    houses: '<path d="M12 3l9 8h-3v9h-5v-6h-2v6H6v-9H3z"/>',
    gang: '<circle cx="8" cy="8" r="3"/><circle cx="16" cy="8" r="3"/><path d="M2 19c0-3 3-5 6-5s6 2 6 5zM10 19c0-3 3-5 6-5s6 2 6 5z"/>',
    report: '<path d="M12 2l2 4 4.5.5-3.3 3 1 4.5L12 11.8 7.8 14l1-4.5L5.5 6.5 10 6z"/><path d="M6 16h12v5H6z"/>',
    bank: '<path d="M12 2l10 5v2H2V7zM4 10h3v8H4zm6.5 0h3v8h-3zM17 10h3v8h-3zM2 19h20v3H2z"/>',
    estate: '<path d="M4 21V7l8-4v18zm10 0V10h6v11zM6 9h2v2H6zm0 4h2v2H6zm4-4h0zm-4 0"/><path d="M8 9h2v2H8zm0 4h2v2H8z" fill="#0004"/>'
  };
  function icon(k) { return '<svg viewBox="0 0 24 24" fill="#fff">' + (IC[k] || '') + '</svg>'; }
  function screen(title, body, back) {
    var wasPhone = $('modalP').classList.contains('phone');
    G.ui.modal('<div class="ph-bar"><span>' + clock() + '</span><span class="ph-isl"></span><span class="ph-sig"><i></i><i></i><i></i><b></b></span></div>' +
      '<div class="ph-top"><button class="ph-back" data-a="' + (back ? 'home' : 'close') + '" aria-label="رجوع"><svg viewBox="0 0 24 24" width="22" height="22"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></button><b>' + E(title) + '</b></div>' +
      '<div class="ph-body' + (back ? '' : ' home') + '">' + body + '</div><button class="ph-home" data-a="close" aria-label="اقفل"></button>', Ph.acts);
    $('modalP').classList.add('phone'); $('modalP').classList.toggle('app', !!back);
    var b = $('modalP').querySelector('.ph-body'), K = G.ui.keepScroll;
    if (K && K.t === title) b.scrollTop = K.y; // نفس التطبيق: خليك مكانك
    else if (wasPhone) b.classList.add('slide');
  }
  function clock() { var h = Math.floor(G.S.time), m = Math.floor((G.S.time - h) * 60); return G.num(h) + ':' + (m < 10 ? '٠' : '') + G.num(m); }
  function apps() {
    var c = G.S.career, a = [['msgs', 'رسايل', '#25b45a', 'رسايل'], ['uber', 'أوبر', '#222222', 'أوبر'], ['me', 'حسابي', '#3d7fe0', 'أنا']];
    if (c === 'groom') { a.push(['jobs', 'شغلانات', '#f0a500', 'شغل']); a.push(['report', 'بلّغ', '#2c5aa0', 'بلاغ']); }
    if (c === 'rifai') { a.push(['jobs', 'شغلانات', '#f0a500', 'شغل']); a.push(['drug', 'البضاعة', '#9b3b8a', 'بضاعة']); }
    if (c === 'hatem') { a.push(['jobs', 'شغلانات', '#f0a500', 'شغل']); }
    if (c === 'dealer') { a.push(['drug', 'البضاعة', '#9b3b8a', 'بضاعة']); a.push(['guard', 'الحراسة', '#4a5866', 'حماية']); }
    a.push(['houses', 'بيوت فاضية', '#e0503a', 'بيوت']);
    if (c !== 'rifai') a.push(['gang', 'العصابة', '#c26a1c', 'عصابة']);
    a.push(['estate', 'عقارات', '#1f9aa8', 'عقار']);
    a.push(['bank', 'البنك', '#0f5132', 'بنك']);
    return a;
  }
  Ph.open = function () {
    var n = (G.S.msgs || []).filter(function (x) { return !x.r; }).length;
    var h = '<div class="ph-apps">' + apps().map(function (a, i) {
      return '<button class="ph-app" style="animation-delay:' + (i * 0.03) + 's" data-a="' + a[0] + '"><i style="background:linear-gradient(160deg,' + a[2] + 'dd,' + a[2] + ')">' + icon(a[0]) + (a[0] === 'msgs' && n ? '<em>' + G.num(n) + '</em>' : '') + '</i><span>' + E(a[1]) + '</span></button>';
    }).join('') + '</div>';
    screen('موبايلك', h);
  };
  Ph.acts = {
    home: function () { Ph.open(); },
    msgs: function () {
      var m = G.S.msgs || [], h = m.length ? m.map(function (x) { return '<div class="row"><div class="info"><b>' + E(x.f) + '</b><small>' + E(x.t) + '</small></div></div>'; }).join('') : '<p>مفيش رسايل.</p>';
      m.forEach(function (x) { x.r = true; }); Ph.badge(); screen('الرسايل', h, true);
    },
    me: function () {
      var C = G.ui.CAREERS[G.S.career] || {};
      screen('حسابي', '<div class="row"><div class="info">المهنة<small>' + E(C.n || '') + '</small></div></div><div class="row"><div class="info">الفلوس<small>' + G.num(G.S.money) + ' ج</small></div></div><div class="row"><div class="info">السمعة<small>' + G.num(G.S.rep) + '</small></div></div><div class="row"><div class="info">المهام اللي خلصت<small>' + G.num(Object.keys(G.S.done).length) + '</small></div></div>' + (G.S.career === 'dealer' ? '<div class="row"><div class="info">البضاعة اللي معاك<small>' + G.num(G.S.stock || 0) + ' وحدة</small></div></div>' : ''), true);
    },
    uber: function () { uberScreen(); },
    ride: function (i) { requestRide(+i); },
    cancelRide: function () { cancelRide(); Ph.acts.uber(); },
    jobs: function () {
      var J = [['job', 'سواق توكتوك', 'خد أي توكتوك ووصّل زباين'], ['cafejob', 'شغل في القهوة', 'وزّع طلبات عم سيد على الزباين'], ['bikejob', 'لفّة موتوسيكلات', 'عدّي على العلامات بسرعة قبل الوقت ما يخلص']];
      screen('شغلانات', J.map(function (j) { return '<div class="row"><div class="info">' + E(j[1]) + '<small>' + E(j[2]) + '</small></div><button data-a="startJob" data-i="' + j[0] + '">ابدأ</button></div>'; }).join(''), true);
    },
    startJob: function (id) {
      var m = G.story.byId(id); if (!m) return;
      if (G.story.active) { G.ui.toast('خلّص اللي في إيدك الأول'); return; }
      G.ui.close(); G.story.start(m);
    },
    houses: function () {
      var pp = G.player.root.position, list = G.world.houses.filter(function (h) { return G.S.robbed[h.id] !== G.S.days; }).map(function (h) { return { h: h, d: G.dist2(h.x, h.z, pp.x, pp.z) }; }).sort(function (a, b) { return a.d - b.d; }).slice(0, 4);
      screen('بيوت فاضية', '<p>البيوت دي بابها أخضر وأصحابها مسافرين. بالليل أأمن.</p>' + list.map(function (x) { return '<div class="row"><div class="info">بيت على بعد ' + G.num(x.d) + ' متر</div><button data-a="markHouse" data-i="' + x.h.id + '">حدد على الخريطة</button></div>'; }).join(''), true);
    },
    markHouse: function (id) {
      var h = G.world.houses[+id]; if (G.story.active) { Ph.pin = { x: h.x, z: h.z }; G.ui.close(); G.ui.toast('البيت متعلّم بمربع أخضر كبير على الخريطة'); return; } G.story.setMarker(h.x, h.z, 0x3fae2a); G.ui.close(); G.ui.toast('الخط الأصفر على الخريطة بيوديك للبيت');
    },
    drug: function () { drugScreen(); },
    buyStock: function (n) {
      n = +n; var price = n * 10;
      if (G.S.money < price) { G.ui.toast('معاكش فلوس كفاية'); return; }
      G.S.money -= price; G.S.stock = (G.S.stock || 0) + n; G.audio.coin(); drugScreen();
    },
    takeOrder: function (i) { takeOrder(+i); },
    dropOrder: function () { dropOrder(); drugScreen(); },
    guard: function () { guardScreen(); },
    hire: function () {
      if ((G.S.guards || 0) >= GMAX) return; if (G.S.money < 1500) { G.ui.toast('الحارس بـ١٥٠٠ ج'); return; }
      G.S.money -= 1500; G.S.guards = (G.S.guards || 0) + 1; G.actors.respawnFollowers(); G.audio.ok(); guardScreen();
    },
    upGuard: function () {
      var lv = G.S.guardLv || 0, c = UP[lv + 1]; if (!c || G.S.money < c) return;
      G.S.money -= c; G.S.guardLv = lv + 1; G.actors.respawnFollowers(); G.audio.ok();
      G.ui.toast('الحراسة بقت ماسكة ' + G.actors.GUARD_LV[lv + 1].n); guardScreen();
    },
    fire: function () { G.S.guards = 0; G.actors.respawnFollowers(); guardScreen(); },
    // ---------- العصابة ----------
    gang: function () { gangScreen(); },
    recruit: function () {
      if ((G.S.gang || 0) >= 14) return; if (G.S.money < 800) { G.ui.toast('محتاج ٨٠٠ ج'); return; }
      G.S.money -= 800; G.S.gang = (G.S.gang || 0) + 1; G.audio.ok(); gangScreen();
    },
    paySal: function () { G.S.gangPaid = !G.S.gangPaid; G.ui.toast(G.S.gangPaid ? 'هتدفع رواتب كل يوم.. الرجالة بقوا أقوى' : 'وقفت الرواتب.. ممكن حد منهم يسيبك'); gangScreen(); },
    disband: function () { G.S.gang = 0; G.actors.clearGang(); gangScreen(); },
    upGang: function () {
      var lv = G.S.gangLv || 1, c = GUP[lv + 1]; if (!c || G.S.money < c) return;
      G.S.money -= c; G.S.gangLv = lv + 1; G.actors.clearGang(); G.audio.ok(); G.ui.toast('العصابة كلها بقت مستوى ' + G.num(lv + 1)); G.save(true); gangScreen();
    },
    // ---------- بلّغ (عريس الجنة) ----------
    report: function () { reportScreen(); },
    rep: function (i) {
      var L = reportList(), e = L[+i]; if (!e) return;
      Ph.reported = Ph.reported || {}; Ph.reported[e.key] = G.time;
      if (e.a) G.actors.reportNPC(e.a); else if (e.id) G.net.report(e.id);
      G.audio.ok(); G.ui.toast('بلّغت عن ' + e.n + '.. الشرطة في الطريق'); reportScreen();
    },
    // ---------- البنك: تحويل فلوس لأي حد معاك في السيرفر ----------
    bank: function () { bankScreen(); },
    payTo: function (id) { bankTo = id; bankScreen(); },
    sendPay: function () {
      var inp = document.getElementById('bankAmt'), v = Math.floor(+(inp && inp.value.replace(/[٠-٩]/g, function (c) { return '٠١٢٣٤٥٦٧٨٩'.indexOf(c); })) || 0);
      if (!bankTo || !(v > 0)) { G.ui.toast('اكتب المبلغ'); return; }
      if (v > G.S.money) { G.ui.toast('معاكش المبلغ ده'); return; }
      var pl = G.net.players().filter(function (p) { return p.id === bankTo; })[0];
      if (!pl || !G.net.pay(bankTo, v)) { G.ui.toast('اللاعب ده مش في السيرفر دلوقتي'); return; }
      G.S.money -= v; G.audio.coin(); G.ui.toast('حوّلت ' + G.num(v) + ' ج لـ' + pl.n); G.save(true); bankTo = null; bankScreen();
    },
    // ---------- العقارات ----------
    estate: function () { estateScreen(); },
    buyEst: function (k) {
      var e = Ph.ESTATE.filter(function (x) { return x.k === k; })[0]; G.S.estates = G.S.estates || {};
      if (!e || G.S.money < e.p) return; G.S.money -= e.p; G.S.estates[k] = (G.S.estates[k] || 0) + 1; G.audio.coin();
      G.ui.toast('اشتريت ' + e.n + '! هيجيلك ' + G.num(e.inc) + ' ج كل يوم'); G.save(true); estateScreen();
    }
  };
  var bankTo = null;
  function bankScreen() {
    var on = G.net.active && G.net.active(), L = on ? G.net.players() : [], h = '<div class="row"><div class="info">رصيدك<small>' + G.num(G.S.money) + ' ج</small></div></div>';
    if (!on) h += '<p>البنك بيحوّل للاعيبة اللي معاك في السيرفر. ادخل الأونلاين الأول.</p>';
    else if (!L.length) h += '<p>مفيش حد معاك في السيرفر دلوقتي.</p>';
    else if (bankTo) {
      var pl = L.filter(function (p) { return p.id === bankTo; })[0];
      h += '<h3>تحويل لـ' + E(pl ? pl.n : '') + '</h3><div class="row"><input id="bankAmt" type="text" inputmode="numeric" placeholder="المبلغ" style="flex:1"><button data-a="sendPay">حوّل</button></div><div class="row"><button class="alt" data-a="payTo" data-i="">رجوع للاعيبة</button></div>';
    } else h += '<h3>اختار مين تحوّله</h3>' + L.map(function (p) { return '<div class="row"><div class="info">' + E(p.n) + '</div><button data-a="payTo" data-i="' + E(p.id) + '">حوّل</button></div>'; }).join('');
    screen('البنك', h, true);
  }
  var GMAX = 4, UP = [0, 6000, 15000], GUP = [0, 0, 8000, 16000, 28000, 45000];
  var GLV_D = ['', 'خشب ومطاوي وسِنَج', 'سِنَج وسواطير ومطاوي', 'سواطير وسيوف وسِنَج', 'سيوف وسواطير، وشوية مسدسات', 'نصهم مسدسات ونصهم سيوف'];
  function reportList() {
    var out = [], P = G.player, rp = Ph.reported || {};
    (P.attackers || []).forEach(function (x, i) { if (G.time - x.t < 90 && !x.a.dead() && x.a.root.parent) out.push({ a: x.a, n: x.a.labelTxt || (x.a.kind === 'gang' ? 'واحد من العصابة' : 'واحد من الشارع'), t: x.t, key: 'a' + x.a.uid }); });
    var H = G.net.hitBy ? G.net.hitBy() : {};
    Object.keys(H).forEach(function (id) { if (G.time - H[id].t < 90) out.push({ id: id, n: H[id].n, t: H[id].t, key: 'p' + id }); });
    return out.map(function (e) { e.done = rp[e.key] && G.time - rp[e.key] < 60; return e; });
  }
  function reportScreen() {
    var L = reportList();
    screen('بلّغ', '<p>أي حد ضربك في آخر دقيقة ونص هيظهر هنا. بلّغ عنه والشرطة تيجي عليه.</p>' + (L.length ? L.map(function (e, i) { return '<div class="row"><div class="info">' + E(e.n) + '<small>ضربك من ' + G.num(Math.round(G.time - e.t)) + ' ثانية</small></div><button data-a="rep" data-i="' + i + '"' + (e.done ? ' disabled' : '') + '>' + (e.done ? 'اتبلّغ' : 'بلّغ') + '</button></div>'; }).join('') : '<p>محدش ضربك الفترة اللي فاتت.</p>'), true);
  }
  Ph.ESTATE = [
    { k: 'room', n: 'أوضة فوق السطح', p: 8000, inc: 300 },
    { k: 'flat', n: 'شقة في نجيّة', p: 25000, inc: 1000 },
    { k: 'shop', n: 'محل في السوق', p: 60000, inc: 2500 },
    { k: 'kiosk', n: 'كشك على الناصية', p: 90000, inc: 3800 },
    { k: 'cafe', n: 'قهوة', p: 150000, inc: 6500 },
    { k: 'bld', n: 'عمارة ٥ أدوار', p: 400000, inc: 18000 }
  ];
  function estateScreen() {
    var E2 = G.S.estates || {}, tot = 0; Ph.ESTATE.forEach(function (e) { tot += (E2[e.k] || 0) * e.inc; });
    screen('عقارات', '<p>كل عقار بيجيبلك فلوس كل يوم في اللعبة (كل ١٠ دقايق تقريبًا). دخلك دلوقتي: ' + G.num(tot) + ' ج في اليوم.</p>' +
      Ph.ESTATE.map(function (e) { var n = E2[e.k] || 0; return '<div class="row"><div class="info">' + E(e.n) + '<small>بيجيب ' + G.num(e.inc) + ' ج في اليوم' + (n ? ' — معاك ' + G.num(n) : '') + '</small></div><button data-a="buyEst" data-i="' + e.k + '"' + (G.S.money < e.p ? ' disabled' : '') + '>' + G.num(e.p) + ' ج</button></div>'; }).join(''), true);
  }
  function gangScreen() {
    var n = G.S.gang || 0, sal = n * 400;
    screen('العصابة', '<p>عصابتك لحد ١٤ واحد، مش ماشيين وراك. أول ما تضرب حد، بيطلعوا من البيوت والحواري ومن كل حتة ويخلّصوا عليه، وبعدين يمشوا. ماسكين سواطير وسيوف وسِنَج ومطاوي. لو دفعت رواتب بيبقوا أقوى، ولو مادفعتش ممكن حد يسيبك.</p>' +
      '<div class="row"><div class="info">معاك<small>' + G.num(n) + ' من ١٤</small></div></div>' +
      '<div class="row"><div class="info">ضم واحد للعصابة<small>٨٠٠ ج مرة واحدة</small></div><button data-a="recruit"' + (n >= 14 || G.S.money < 800 ? ' disabled' : '') + '>ضمّه</button></div>' +
      (function () { var lv = G.S.gangLv || 1, nx = GUP[lv + 1]; return '<div class="row"><div class="info">مستوى العصابة: ' + G.num(lv) + ' من ٥<small>' + GLV_D[lv] + '</small></div></div>' +
        (nx ? '<div class="row"><div class="info">طوّر العصابة كلها لمستوى ' + G.num(lv + 1) + '<small>' + GLV_D[lv + 1] + '، وصحة وضرب أقوى</small></div><button data-a="upGang"' + (G.S.money < nx ? ' disabled' : '') + '>' + G.num(nx) + ' ج</button></div>' : ''); })() +
      '<div class="row"><div class="info">الرواتب<small>' + (G.S.gangPaid ? 'شغالة: ' + G.num(sal) + ' ج كل يوم (٤٠٠ للواحد)' : 'مش بتدفع رواتب') + '</small></div><button ' + (G.S.gangPaid ? 'class="red" ' : '') + 'data-a="paySal">' + (G.S.gangPaid ? 'وقّف الرواتب' : 'ادفع رواتب') + '</button></div>' +
      (n ? '<div class="row"><div class="info">فُض العصابة</div><button class="red" data-a="disband">فضّها</button></div>' : ''), true);
  }
  // يوم جديد في اللعبة: دخل العقارات ورواتب العصابة
  Ph.newDay = function () {
    var E2 = G.S.estates || {}, inc = 0; Ph.ESTATE.forEach(function (e) { inc += (E2[e.k] || 0) * e.inc; });
    if (inc) { G.S.money += inc; Ph.msg('العقارات', 'إيجار النهارده وصل: ' + G.num(inc) + ' ج.'); G.audio.coin(); }
    var n = G.S.gang || 0; if (!n) return;
    if (G.S.gangPaid) {
      var sal = n * 400;
      if (G.S.money >= sal) { G.S.money -= sal; Ph.msg('العصابة', 'الرجالة قبضوا ' + G.num(sal) + ' ج.. وشاكرين.'); }
      else { G.S.gangPaid = false; Ph.msg('العصابة', 'معاكش فلوس للرواتب، فوقّفناها.'); }
    } else if (Math.random() < 0.35) { G.S.gang = n - 1; Ph.msg('العصابة', 'واحد من الرجالة مشي.. قال مفيش فلوس مفيش شغل.'); }
  };

  // ---------- أوبر ----------
  var ride = null;
  function dests() {
    var P = G.world.places, out = [];
    ['home', 'naseya', 'cafe', 'market', 'garage', 'hospital', 'police', 'tuktuk', 'saqr', 'asafra', 'souq', 'hideout', 'victoria', 'clock'].forEach(function (k) { var p = P[k]; if (p) out.push({ n: p.name, x: (p.front || p).x, z: (p.front || p).z }); });
    return out;
  }
  function fare(d) { var pp = G.player.root.position; return Math.round(10 + G.dist2(pp.x, pp.z, d.x, d.z) * 0.35); }
  function uberScreen() {
    if (ride) { screen('أوبر', '<p>' + (ride.arrived ? 'الكابتن وصل! اركب العربية اللي جنبك.' : 'الكابتن جاي في الطريق...') + '</p><p>رايح: ' + E(ride.d.n) + ' — ' + G.num(ride.fare) + ' ج</p><button class="red close" data-a="cancelRide">الغي الرحلة</button>', true); return; }
    var h = '<p>اختار رايح فين، والعربية هتيجي لحد عندك.</p>' + dests().map(function (d, i) { var f = fare(d); return '<div class="row"><div class="info">' + E(d.n) + '<small>' + G.num(f) + ' ج</small></div><button data-a="ride" data-i="' + i + '"' + (G.S.money < f ? ' disabled' : '') + '>اطلب</button></div>'; }).join('');
    screen('أوبر', h, true);
  }
  function requestRide(i) {
    if (G.veh.cur) { G.ui.toast('انزل من المركبة الأول'); return; }
    var d = dests()[i], f = fare(d); if (G.S.money < f) return;
    var pp = G.player.root.position, best = null;
    for (var n = 0; n < 40; n++) { var a = Math.random() * 6.28, r = 25 + Math.random() * 15, x = pp.x + Math.cos(a) * r, z = pp.z + Math.sin(a) * r; if (G.world.isRoad(x, z) && !G.world.inside(x, z, 1) && Math.abs(x) < 190 && Math.abs(z) < 190) { best = { x: x, z: z }; break; } }
    if (!best) best = { x: pp.x + 4, z: pp.z };
    var car = G.veh.spawn({ type: 'hatch', x: best.x, z: best.z, ai: 'uber', color: '#111111' });
    ride = { d: d, fare: f, car: car, t: 0, arrived: false };
    G.ui.close(); Ph.msg('أوبر', 'الكابتن محمود جاي في عربية جولف سودا.. استناه.');
  }
  function cancelRide() { if (ride) { ride.car.remove(); ride = null; } }
  Ph.rideCar = function () { return ride && ride.arrived ? ride.car : null; };
  Ph.update = function (dt) {
    if (ride) {
      ride.t += dt;
      var pp = G.player.root.position, cp = ride.car.root.position, d = G.dist2(pp.x, pp.z, cp.x, cp.z);
      if (!ride.arrived && (d < 7 || ride.t > 25)) {
        if (d >= 7) { var r2 = G.world.collide(pp.x + 3, pp.z, 1.2); cp.set(r2.x, 0, r2.z); }
        ride.arrived = true; ride.car.speed = 0; ride.car.ai = 'parked'; G.audio.horn('car'); G.ui.toast('الكابتن وصل.. اركب');
      }
      if (ride.arrived) G.story.setMarker(cp.x, cp.z, 0x7ac8ff);
    }
    updateOrders(dt);
  };
  Ph.takeRide = function () {
    var r = ride; if (!r) return; ride = null;
    G.S.money -= r.fare; G.game.fadeTo(r.d.x, r.d.z, 'وصلت ' + r.d.n, function () { r.car.remove(); });
    G.story.hideMarker();
  };

  // ---------- البضاعة (للديلر) ----------
  var NAMES = ['أبو كريم', 'شادي', 'تيتو', 'الواد بيبو', 'كوكو', 'عصام', 'حودة', 'سيكا', 'ميشو', 'زيكا'];
  Ph.orders = []; var orderT = 5, active = null;
  function newOrder() {
    var sp = G.pick(G.world.alleySpots.concat([G.actors.sidewalkPoint(), G.actors.sidewalkPoint()])), q = G.pick([100, 150, 200, 250, 300]);
    var tot = 20000 + Math.floor(Math.random() * 31) * 1000;
    return { n: G.pick(NAMES), x: sp.x, z: sp.z, q: q, p: Math.round(tot / q) };
  }
  function updateOrders(dt) {
    if ((G.S.career !== 'dealer' && !G.isRifai()) || G.game.mode !== 'play') return;
    if (!G.S.hagMsg) { G.S.hagMsg = 1; Ph.msg('عم شوقي', 'سمعت إنك بتسرق بيوت كمان.. هات المسروقات عندي في المخزن، ولو معاك ٥ وحدات بضاعة ادّيهوملي وأنا أديك سعر أعلى.'); }
    orderT -= dt;
    updateCouriers(dt);
    if (orderT <= 0) { orderT = 12; if (Ph.orders.length < 12) { var o = newOrder(); Ph.orders.push(o); Ph.msg('البضاعة', o.n + ' عايز ' + o.q + ' وحدة بـ' + o.p + ' ج للوحدة.'); } }
    if (active) {
      var pp = G.player.root.position, b = active.buyer.root.position;
      if (!G.story.active) G.story.setMarker(b.x, b.z, 0xb05cff);
      if (!G.veh.cur && G.dist2(pp.x, pp.z, b.x, b.z) < 2.6) {
        var money = active.q * active.p; G.S.money += money; G.S.stock -= active.q; G.audio.coin();
        G.ui.big('+' + G.num(money) + ' ج', 1800); G.S.rep = Math.min(100, G.S.rep + 1);
        if (G.game.witnessed(30)) G.game.crime(2, 'عسكري شافك وإنت بتسلّم البضاعة');
        active.buyer.remove(); active = null; G.story.hideMarker(); G.save(true);
      }
    }
  }
  function drugScreen() {
    var h = '<div class="row"><div class="info">البضاعة اللي معاك<small>' + G.num(G.S.stock || 0) + ' وحدة</small></div></div><h3>الطلبات</h3>';
    var buy = '<h3>اشتري بضاعة</h3><div class="row"><div class="info">اشتري ١٠ وحدات<small>١٠ ج للوحدة</small></div><button data-a="buyStock" data-i="10">١٠٠ ج</button></div>' +
      '<div class="row"><div class="info">اشتري ٥٠ وحدة<small>١٠ ج للوحدة</small></div><button data-a="buyStock" data-i="50">٥٠٠ ج</button></div>' +
      '<div class="row"><div class="info">اشتري ١٠٠ وحدة<small>١٠ ج للوحدة</small></div><button data-a="buyStock" data-i="100">١٬٠٠٠ ج</button></div>' +
      '<div class="row"><div class="info">اشتري ٣٠٠ وحدة<small>١٠ ج للوحدة</small></div><button data-a="buyStock" data-i="300">٣٬٠٠٠ ج</button></div>';
    if (active) h += '<div class="row"><div class="info">شغال على طلب ' + E(active.n) + '<small>' + G.num(active.q) + ' وحدة — العلامة البنفسجي على الخريطة</small></div><button class="red" data-a="dropOrder">الغي</button></div>';
    else if (!Ph.orders.length) h += '<p>مفيش طلبات دلوقتي.. استنى شوية.</p>';
    else Ph.orders.forEach(function (o, i) { var ok = (G.S.stock || 0) >= o.q, okC = ok && G.S.money >= COURIER; h += '<div class="row"><div class="info">' + E(o.n) + '<small>' + G.num(o.q) + ' وحدة × ' + G.num(o.p) + ' = ' + G.num(o.q * o.p) + ' ج' + (ok ? '' : ' — معاكش كفاية') + '</small></div><button data-a="takeOrder" data-i="' + i + '"' + (ok ? '' : ' disabled') + '>وصّلها</button><button class="alt" data-a="courier" data-i="' + i + '"' + (okC ? '' : ' disabled') + '>مندوب ٢٬٥٠٠ ج</button></div>'; });
    if (couriers.length) h += '<h3>المناديب في الطريق</h3>' + couriers.map(function (c) { return '<div class="row"><div class="info">مندوب رايح لـ' + E(c.o.n) + '<small>' + G.num(c.o.q) + ' وحدة — هيوصل بعد ' + G.num(Math.ceil(c.t)) + ' ثانية</small></div></div>'; }).join('');
    if (Ph.orders.length > 1) { h = h.replace('<h3>الطلبات</h3>', '<h3>الطلبات</h3><div class="row"><div class="info">ابعت مناديب لكل الطلبات<small>٢٬٥٠٠ ج للمندوب، وكل واحد بيوصّل طلب</small></div><button data-a="courierAll">ابعت الكل</button></div>'); }
    screen('البضاعة', h + buy, true);
  }
  // المناديب: كل مندوب بيوصّل طلب لوحده، وتقدر تبعت كذا واحد في نفس الوقت
  var COURIER = 2500, couriers = [];
  function sendCourier(i, quiet) {
    var o = Ph.orders[i]; if (!o) return false;
    if ((G.S.stock || 0) < o.q) { if (!quiet) G.ui.toast('معاكش بضاعة كفاية للطلب ده'); return false; }
    if (G.S.money < COURIER) { if (!quiet) G.ui.toast('المندوب بـ٢٬٥٠٠ ج'); return false; }
    Ph.orders.splice(i, 1); G.S.money -= COURIER; G.S.stock -= o.q;
    couriers.push({ o: o, t: 10 }); G.audio.coin(); return true;
  }
  function updateCouriers(dt) {
    for (var i = couriers.length - 1; i >= 0; i--) {
      var c = couriers[i]; c.t -= dt; if (c.t > 0) continue;
      couriers.splice(i, 1);
      if (Math.random() < 0.01) { Ph.msg('المندوب', 'الحكومة مسكتني وأنا رايح لـ' + c.o.n + '.. البضاعة راحت.'); continue; }
      var m = c.o.q * c.o.p; G.S.money += m; G.S.rep = Math.min(100, G.S.rep + 1); G.audio.coin();
      G.ui.toast('المندوب وصّل لـ' + c.o.n + ': +' + G.num(m) + ' ج'); G.save(true);
    }
  }
  Ph.acts.courier = function (i) { sendCourier(+i); drugScreen(); };
  Ph.acts.courierAll = function () {
    var n = 0; for (var i = Ph.orders.length - 1; i >= 0; i--) if (sendCourier(i, true)) n++;
    G.ui.toast(n ? 'بعت ' + G.num(n) + ' مندوب' : 'معاكش بضاعة أو فلوس كفاية'); drugScreen();
  };
  function takeOrder(i) {
    if (active) dropOrder();
    var o = Ph.orders.splice(i, 1)[0]; if (!o) return;
    o.buyer = new G.actors.Actor({ kind: 'friend', x: o.x, z: o.z, look: { shirt: G.pick(['#555', '#7a5a3a', '#2d4a7a']), cap: '#111' }, label: o.n, hp: 9999 });
    o.buyer.id = 'buyer'; active = o; G.ui.close(); G.ui.toast('روح لـ' + o.n + ' على العلامة البنفسجي');
  }
  function dropOrder() { if (active) { active.buyer.remove(); active = null; G.story.hideMarker(); } }
  Ph.target = function () { return active ? active.buyer.root.position : Ph.pin || null; };
  Ph.reset = function () { dropOrder(); cancelRide(); Ph.orders = []; couriers.forEach(function (c) { G.S.stock = (G.S.stock || 0) + c.o.q; }); couriers = []; orderT = 5; };

  // ---------- الحراسة ----------
  function guardScreen() {
    var n = G.S.guards || 0, lv = G.S.guardLv || 0, L = G.actors.GUARD_LV, nx = UP[lv + 1];
    screen('الحراسة', '<p>بودي جارد بيمشي وراك ويضرب أي حد يقرّب منك. الحد ٤.</p><div class="row"><div class="info">معاك<small>' + G.num(n) + ' من ٤ — ماسكين: ' + E(L[lv].n) + '</small></div></div>' +
      '<div class="row"><div class="info">أجّر حارس<small>١٬٥٠٠ ج</small></div><button data-a="hire"' + (n >= GMAX || G.S.money < 1500 ? ' disabled' : '') + '>أجّر</button></div>' +
      (nx ? '<div class="row"><div class="info">طوّرهم: ' + E(L[lv + 1].n) + '<small>' + (lv === 0 ? 'سيوف بدل الشوم، وصحة أكتر' : 'مسدسات.. أقوى حاجة، بيضربوا من بعيد') + '</small></div><button data-a="upGuard"' + (G.S.money < nx ? ' disabled' : '') + '>' + G.num(nx) + ' ج</button></div>' : '<div class="row"><div class="info">الحراسة متطوّرة لآخر حاجة<small>ماسكين مسدسات</small></div></div>') +
      (n ? '<div class="row"><div class="info">اصرف الحراسة</div><button class="red" data-a="fire">اصرفهم</button></div>' : ''), true);
  }
})();
