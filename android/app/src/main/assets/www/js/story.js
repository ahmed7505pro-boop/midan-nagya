// story.js — الشخصيات الأساسية، الحوارات، المهام، المحلات
'use strict';
(function () {
  var S = G.story = { active: null, step: 0, stepT: 0, timer: 0, spawned: [], cans: [] };
  var P = function () { return G.world.places; };

  // ---------- الأصحاب وأصحاب المحلات ----------
  S.npcs = {};
  var FR = [
    { id: 'hamo', name: 'حمو', look: { shirt: '#c8442e', pants: '#2b2b33', cap: '#111', mustache: false }, at: function () { return [11, -11, 0.6]; } },
    { id: 'abdo', name: 'عبده', look: { shirt: '#e9c46a', pants: '#3b3b46', hair: '#2a1a10' }, at: function () { return [13.2, -18.4, 0]; } },
    { id: 'reda', name: 'رضا', look: { shirt: '#1f8a83', pants: '#2b2b33', cap: '#ffcc29' }, at: function () { return [44.5, 12, 3.1]; } },
    { id: 'sayed', name: 'عم سيد', look: { shirt: '#8a8a8a', robe: true, mustache: true, hat: '#f2f0ea', skin: '#b07a50' }, at: function () { return [-24, 19.25, Math.PI]; }, shop: 'cafe' },
    { id: 'abuali', name: 'أبو علي', look: { shirt: '#f2f0ea', pants: '#555', mustache: true, beard: true }, at: function () { return [-26, -17.25, 0]; }, shop: 'foul' },
    { id: 'hajj', name: 'الحاج محمود', look: { shirt: '#e9e2d0', robe: true, beard: true, hat: '#e8e2cf' }, at: function () { return [31, 19.25, Math.PI]; }, shop: 'market' },
    { id: 'mido', name: 'ميدو', look: { shirt: '#7a2d5a', pants: '#1b2340', hair: '#3a2418' }, at: function () { return [31, -17.25, 0]; }, shop: 'clothes' },
    { id: 'gaber', name: 'الأسطى جابر', look: { shirt: '#2f3f5f', pants: '#2f3f5f', mustache: true, cap: '#2f3f5f' }, at: function () { return [83.25, -22, -Math.PI / 2]; }, shop: 'garage' },
    { id: 'zaki', name: 'عم زكي', look: { shirt: '#6b4a2f', robe: true, beard: true }, at: function () { return [75.25, -42, -Math.PI / 2]; }, shop: 'junk' },
    { id: 'amin', name: 'أمين الشرطة', look: { shirt: '#f2f0ea', pants: '#1b2340', cap: '#1b2340', mustache: true }, at: function () { return [-85.25, -24, Math.PI / 2]; }, shop: 'police' }
  ];
  S.spawnNpcs = function () {
    FR.forEach(function (f) {
      var a = f.at();
      var n = new G.actors.Actor({ kind: 'friend', x: a[0], z: a[1], yaw: a[2], look: f.look, label: f.name, hp: 999 });
      n.baseYaw = a[2]; n.id = f.id; n.name = f.name; n.shop = f.shop || null;
      S.npcs[f.id] = n;
    });
  };

  var CASUAL = {
    hamo: ['يا عم إنت وحشتنا والله، المنطقة من غيرك كانت ناشفة.', 'خلي بالك من عصابة الشبح، بقوا عاملين فيها كبار.', 'لو عايز فلوس، رضا دايمًا عنده شغل توكتوك.'],
    abdo: ['أنا قاعد هنا على الناصية من ساعة ما خرجت.. ولا اتحركت.', 'الشاي عند عم سيد مفيش زيه.', 'هاتلي معاك كيس شيبسي وإنت جاي.'],
    reda: ['التوكتوك ده رزقي يا صاحبي.', 'عايز توصيلة؟ أنا عندي زباين كتير، تعالى اشتغل معايا.', 'الزحمة النهارده مش طبيعية.'],
    sayed: ['أهلًا يا ابني، القهوة قهوتك.', 'تشرب شاي؟ عندنا أحلى شاي في نجيّة.'],
    gaber: ['الموتوسيكل محتاج صيانة كل شهر، ماتنساش.', 'عندي موتوسيكلات وتكاتك، اختار اللي يعجبك.'],
    zaki: ['خردة وعِدّة.. أي حاجة تلزمك.'],
    amin: ['عايز إيه يا ابني؟ ماتعملش مشاكل.'],
    abuali: ['الفول بالزيت الحار يعدل المزاج.'], hajj: ['اتفضل، السوبر ماركت فيه كل حاجة.'], mido: ['عندنا هدوم آخر موضة يا باشا.']
  };

  // ---------- المحلات ----------
  S.SHOPS = {
    cafe: { title: 'قهوة عم سيد', items: [{ n: 'كوباية شاي', p: 5, hp: 10 }, { n: 'قهوة مظبوط', p: 10, hp: 15 }, { n: 'حاجة ساقعة', p: 8, hp: 12 }, { n: 'سحلب', p: 15, hp: 25 }] },
    foul: { title: 'فول وطعمية أبو علي', items: [{ n: 'ساندوتش فول', p: 5, hp: 15 }, { n: 'ساندوتش طعمية', p: 5, hp: 15 }, { n: 'طبق فول بالزيت الحار', p: 15, hp: 40 }, { n: 'فطار عيلة كامل', p: 30, hp: 100 }] },
    market: { title: 'سوبر ماركت البركة', items: [{ n: 'إزازة مية', p: 5, hp: 10 }, { n: 'كانز بيبسي', p: 12, hp: 15 }, { n: 'كيس شيبسي', p: 7, hp: 10 }, { n: 'عصير مانجة', p: 10, hp: 20 }] },
    clothes: { title: 'محل هدوم الشياكة', clothes: true },
    garage: { title: 'جراج الأسطى جابر', garage: true },
    junk: { title: 'خردة وعِدّة', junk: true },
    police: { title: 'قسم شرطة نجيّة', police: true }
  };
  S.CLOTHES = [
    { n: 'قميص أزرق', slot: 'shirt', c: '#3d6fb6', p: 0 }, { n: 'تيشيرت أحمر', slot: 'shirt', c: '#c8442e', p: 100 },
    { n: 'تيشيرت أسود', slot: 'shirt', c: '#1d1d1d', p: 120 }, { n: 'قميص أصفر', slot: 'shirt', c: '#e9c46a', p: 150 },
    { n: 'ترينج أخضر', slot: 'shirt', c: '#2f8f5e', p: 180 }, { n: 'جلابية بيضا', slot: 'shirt', c: '#eeeeea', p: 250 },
    { n: 'بنطلون جينز', slot: 'pants', c: '#2b3f6b', p: 120 }, { n: 'بنطلون أسود', slot: 'pants', c: '#2b2b33', p: 0 },
    { n: 'بنطلون كاكي', slot: 'pants', c: '#9c8a5c', p: 140 },
    { n: 'كاب أسود', slot: 'cap', c: '#111111', p: 60 }, { n: 'كاب أحمر', slot: 'cap', c: '#c8442e', p: 60 },
    { n: 'طاقية بيضا', slot: 'cap', c: '#f2f0ea', p: 40 }, { n: 'من غير كاب', slot: 'cap', c: '', p: 0 }
  ];

  // ---------- المهام ----------
  function d(who, t) { return [who, t]; }
  S.M = [
    {
      id: 'm1', title: 'رجعة ابن المنطقة', giver: 'hamo', desc: 'روح قابل أصحابك عند الناصية.', reward: { money: 100, rep: 5 },
      steps: [
        { t: 'goto', place: 'naseya', r: 4, text: 'روح قابل أصحابك عند الناصية' },
        { t: 'talk', npc: 'hamo', text: 'كلّم حمو', lines: [d('حمو', 'لااا مش مصدق! الواد رجع يا جدعان!'), d('عبده', 'حمدالله على السلامة يا كبير، المنطقة نورت.'), d('حمو', 'خد الميت جنيه دول تمشّي بيهم حالك لحد ما نظبطك.'), d('حمو', 'ولما تفوق، عبده عايزك في حاجة.')] }
      ]
    },
    {
      id: 'm2', title: 'فطار الصحاب', giver: 'abdo', req: ['m1'], desc: 'هات فطار للشلة من عند أبو علي.', reward: { money: 0, rep: 5, weapon: 'khashaba' },
      offer: [d('عبده', 'بقولك إيه.. أنا هموت من الجوع.'), d('عبده', 'روح هاتلنا فول وطعمية من عند أبو علي، والفلوس عليك المرة دي.')],
      steps: [
        { t: 'goto', place: 'foul', r: 3.5, text: 'روح محل الفول والطعمية', pay: 30, payText: 'دفعت ٣٠ ج في الفطار' },
        { t: 'talk', npc: 'abdo', text: 'رجّع الفطار لعبده', lines: [d('عبده', 'الله عليك! ده إنت جدع والله.'), d('عبده', 'خد الخشبة دي معاك.. المنطقة مبقتش زي زمان.'), d('عبده', 'روح لرضا عند موقف التكاتك، عنده شغلانة.')] }
      ]
    },
    {
      id: 'm3', title: 'أول نقلة توكتوك', giver: 'reda', req: ['m2'], desc: 'خد توكتوك رضا ووصّل مشوار.', reward: { money: 150, rep: 5 },
      offer: [d('رضا', 'إنت سايق قبل كده؟ مش مهم، التوكتوك سهل.'), d('رضا', 'اركب التوكتوك بتاعي ووصّل الطلبية دي لحد بيت العيلة، وبعدين رجّعهولي.')],
      steps: [
        { t: 'enter', tag: 'reda', text: 'اركب توكتوك رضا' },
        { t: 'drive', x: -26, z: 63.5, r: 5, time: 120, text: 'وصّل الطلبية عند بيت العيلة' },
        { t: 'drive', x: 46, z: 20, r: 6, text: 'رجّع التوكتوك لموقف التكاتك' },
        { t: 'talk', npc: 'reda', text: 'كلّم رضا', lines: [d('رضا', 'يا سلام! سواق أسطى من أول مرة.'), d('رضا', 'خد ميه وخمسين جنيه، ولو عايز شغل تعالى في أي وقت.')] }
      ]
    },
    {
      id: 'm4', title: 'لفة بالموتوسيكلات', giver: 'hamo', req: ['m3'], desc: 'سباق موتوسيكلات حوالين المنطقة ضد حمو.', reward: { money: 300, rep: 10, weapon: 'matwa' },
      offer: [d('حمو', 'فاكر أيام السباقات؟ تعالى نشوف لسه بتعرف تسوق ولا السجن نسّاك.'), d('حمو', 'الموتوسيكل الأزرق ده ليك، اركب وورّيني.')],
      steps: [
        { t: 'enter', tag: 'raceBike', spawn: { type: 'bike', x: 3, z: -24, yaw: Math.PI }, text: 'اركب الموتوسيكل' },
        { t: 'race', text: 'اسبق حمو! عدّي على كل العلامات', pts: [[3, -40], [3, -63], [40, -63], [63, -57], [63, -20], [63, 30], [57, 63], [20, 63], [3, 57], [3, 14]] },
        { t: 'talk', npc: 'hamo', text: 'ارجع لحمو على الناصية', lines: [d('حمو', 'لا لا لا.. إنت لسه زي ما إنت!'), d('حمو', 'خد المطوة دي هدية.. للزينة بس يا عم، مانتش هتعمل بيها مشاكل.')] }
      ]
    },
    {
      id: 'm5', title: 'تحدي عبده', giver: 'abdo', req: ['m4'], desc: 'اجمع ٨ كانز فاضية حوالين الميدان قبل الوقت ما يخلص.', reward: { money: 200, rep: 5 },
      offer: [d('عبده', 'أراهنك بميتين جنيه.. مش هتعرف تلم ٨ كانز من حوالين الميدان في دقيقة وربع.'), d('عبده', 'يلا.. الوقت بدأ!')],
      steps: [{ t: 'collect', n: 8, time: 75, text: 'لمّ الكانز' }, { t: 'talk', npc: 'abdo', text: 'ارجع لعبده', lines: [d('عبده', 'ماشي يا عم.. كسبت. خد الميتين.')] }]
    },
    {
      id: 'm6', title: 'شاي عم سيد', giver: 'sayed', req: ['m2'], side: true, desc: 'وزّع الشاي على زباين عم سيد.', reward: { money: 120, rep: 5 },
      offer: [d('عم سيد', 'يا ابني الواد اللي بيوزع الشاي مجاش النهارده.'), d('عم سيد', 'وصّل التلات كوبايات دول للزباين بسرعة قبل ما يبردوا.')],
      steps: [
        { t: 'goto', x: -40, z: 7.5, r: 2.5, time: 40, text: 'وصّل الشاي للزبون الأول', deliver: true },
        { t: 'goto', x: -8, z: 25, r: 2.5, time: 40, text: 'وصّل الشاي للزبون التاني', deliver: true },
        { t: 'goto', x: -47, z: -7.5, r: 2.5, time: 40, text: 'وصّل الشاي للزبون التالت', deliver: true },
        { t: 'talk', npc: 'sayed', text: 'ارجع لعم سيد', lines: [d('عم سيد', 'تسلم إيدك يا ابني، ربنا يكرمك.')] }
      ]
    },
    {
      id: 'm7', title: 'عيال الحارة اللي جنب', giver: 'reda', req: ['m5'], minRep: 25, desc: 'عيال عصابة الشبح بيضايقوا رضا في الموقف.', reward: { money: 400, rep: 15 },
      offer: [d('رضا', 'إلحقني! عيال الشبح جايين يفرضوا إتاوة على الموقف.'), d('رضا', 'لازم حد يقفلهم.. إنت معايا؟')],
      steps: [
        { t: 'goto', x: 48, z: 22, r: 6, text: 'روح موقف التكاتك' },
        { t: 'fight', text: 'دوّخ عيال العصابة', spawn: [[50, 26], [46, 28], [52, 22]] },
        { t: 'talk', npc: 'reda', text: 'كلّم رضا', lines: [d('رضا', 'مش هيرجعوا تاني بعد العلقة دي!'), d('رضا', 'الموقف كله بيشكرك.. خد دول.')] }
      ]
    },
    {
      id: 'm8', title: 'الشنطة', giver: 'hamo', req: ['m7'], minRep: 35, desc: 'هات الشنطة من مخزن عصابة الشبح واهرب بيها.', reward: { money: 800, rep: 15, weapon: 'sanga' },
      offer: [d('حمو', 'الشبح خد شنطة فلوس الجمعية بتاعة الحارة وحطها في المخزن.'), d('حمو', 'هاتها ورجّعها، بس الحكومة هتبقى وراك.. اهرب وروح جراج جابر.')],
      steps: [
        { t: 'goto', x: 68, z: 89, r: 5, text: 'روح مخزن الشبح' },
        { t: 'pick', x: 100, z: 96, r: 2.2, text: 'خد الشنطة من جوه المخزن', guards: [[95, 92], [94, 100]], item: 'الشنطة' },
        { t: 'goto', place: 'garage', spawnKey: true, r: 6, text: 'اهرب وروح الجراج', escape: true }
      ]
    },
    {
      id: 'm9', title: 'موتوسيكل باسمك', giver: 'gaber', req: ['m4'], desc: 'اشتري موتوسيكل أو توكتوك من الجراج.', reward: { money: 0, rep: 10 },
      offer: [d('الأسطى جابر', 'كبرت وبقيت محتاج عجلة تمشي بيها.'), d('الأسطى جابر', 'اختار اللي يعجبك من عندي، وأنا هشيلهولك في الجراج.')],
      steps: [{ t: 'buy', text: 'اشتري موتوسيكل أو توكتوك من الجراج' }]
    },
    {
      id: 'm10', title: 'مواجهة الشبح', giver: 'hamo', req: ['m8', 'm9'], minRep: 60, desc: 'آخر مواجهة مع الشبح وعصابته في المخزن.', reward: { money: 1500, rep: 25, weapon: 'satoor' },
      offer: [d('حمو', 'الشبح عرف إنك إنت اللي خدت الشنطة، وباعت يقول عايزك في المخزن.'), d('حمو', 'النهارده يا نخلص منه يا يخلص مننا.. يلا بينا.')],
      steps: [
        { t: 'goto', x: 78, z: 89, r: 5, text: 'ادخل المخزن' },
        { t: 'fight', text: 'دوّخ الشبح وعصابته', spawn: [[86, 84], [86, 94], [92, 80], [92, 100]], boss: [96, 90] },
        { t: 'talk', npc: 'hamo', text: 'ارجع لحمو على الناصية', lines: [d('حمو', 'خلاص.. الشبح مشي من المنطقة ومش راجع.'), d('حمو', 'خد الساطور ده، علامة إنك بقيت كبير ميدان نجيّة.'), d('عبده', 'يعيش ابن المنطقة!')] }
      ], ending: true
    },
    {
      id: 'job', title: 'توصيلة توكتوك', giver: 'reda', req: ['m3'], repeat: true, desc: 'وصّل زبون بتوكتوك لأي مكان في المنطقة.', reward: { money: 0, rep: 1 },
      offer: [d('رضا', 'فيه زبون عايز يروح مشوار، خد أي توكتوك ووصّله.')],
      steps: [{ t: 'enterType', vtype: 'tuktuk', text: 'اركب أي توكتوك' }, { t: 'drive', rnd: true, r: 5, time: 90, text: 'وصّل الزبون', pay: true }]
    }
  ];
  S.byId = function (id) { for (var i = 0; i < S.M.length; i++) if (S.M[i].id === id) return S.M[i]; return null; };
  S.available = function (m) {
    if (G.S.done[m.id] && !m.repeat) return false;
    if (m.req) for (var i = 0; i < m.req.length; i++) if (!G.S.done[m.req[i]]) return false;
    return true;
  };
  S.repOk = function (m) { return !m.minRep || G.S.rep >= m.minRep; };
  S.offerFor = function (npcId) {
    var first = null;
    for (var i = 0; i < S.M.length; i++) {
      var m = S.M[i];
      if (m.giver !== npcId || !S.available(m)) continue;
      if (S.repOk(m)) return m;
      if (!first) first = m;
    }
    return first;
  };

  // ---------- علامة المهمة ----------
  var marker = null;
  function setMarker(x, z, color) {
    if (!marker) {
      marker = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 30, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffcc29, transparent: true, opacity: 0.35, depthWrite: false }));
      G.scene.add(marker);
    }
    marker.visible = true; marker.position.set(x, 15, z); marker.material.color.set(color || 0xffcc29);
    S.markerPos = { x: x, z: z };
  }
  function hideMarker() { if (marker) marker.visible = false; S.markerPos = null; }
  S.hideMarker = hideMarker;

  // ---------- تشغيل المهام ----------
  S.start = function (m) {
    if (S.active) S.fail('اتلغت المهمة اللي قبلها', true);
    S.active = m; S.step = -1; S.next();
    G.ui.big(m.title, 2200); G.audio.ok();
  };
  S.cur = function () { return S.active ? S.active.steps[S.step] : null; };
  S.next = function () {
    S.cleanupStep();
    S.step++;
    var st = S.cur();
    if (!st) return S.complete();
    S.stepT = 0; S.timer = st.time || 0;
    G.ui.objective(st.text);
    var pl = P();
    if (st.t === 'goto' || st.t === 'drive') {
      var tx = st.x, tz = st.z;
      if (st.place) { var pp = pl[st.place]; tx = st.spawnKey && pp.spawn ? pp.spawn.x : pp.x; tz = st.spawnKey && pp.spawn ? pp.spawn.z : pp.z; }
      if (st.rnd) { var pt = G.actors.sidewalkPoint(); var pp2 = G.player.root.position; for (var n = 0; n < 10 && G.dist2(pt.x, pt.z, pp2.x, pp2.z) < 50; n++) pt = G.actors.sidewalkPoint(); tx = pt.x; tz = pt.z; st._pay = 40 + Math.round(G.dist2(tx, tz, pp2.x, pp2.z) * 0.5); }
      st._x = tx; st._z = tz; setMarker(tx, tz);
      if (st.escape) { G.game.setWanted(Math.max(G.S.wantedLv, 2)); }
    } else if (st.t === 'talk') { var nn = S.npcs[st.npc].root.position; setMarker(nn.x, nn.z, 0x7affb0); }
    else if (st.t === 'enter') {
      var v = null;
      if (st.spawn) { v = G.veh.spawn({ type: st.spawn.type, x: st.spawn.x, z: st.spawn.z, yaw: st.spawn.yaw, tag: st.tag, friendly: true }); S.spawned.push(v); }
      else G.veh.list.forEach(function (q) { if (q.tag === st.tag) v = q; });
      if (v) setMarker(v.root.position.x, v.root.position.z, 0x7ac8ff); st._v = v;
    } else if (st.t === 'enterType') hideMarker();
    else if (st.t === 'race') {
      st._i = 0; setMarker(st.pts[0][0], st.pts[0][1], 0xff7a5c);
      var hp = S.npcs.hamo; hp.root.visible = false;
      var rb = G.veh.spawn({ type: 'bike', x: 0.5, z: -24, yaw: Math.PI, ai: 'race', color: '#c8442e' });
      rb.racePts = st.pts; rb.raceMax = 16.5; rb.wp = 0;
      var rider = G.actors.makeModel({ shirt: '#c8442e', cap: '#111' }); rider.position.y = 0.45; rider.userData.lp.rotation.x = rider.userData.rp.rotation.x = -1.3; rider.userData.la.rotation.x = rider.userData.ra.rotation.x = -1.1; rb.root.add(rider);
      S.spawned.push(rb); st._rival = rb;
    } else if (st.t === 'collect') {
      for (var c = 0; c < st.n; c++) {
        var cx, cz; do { cx = G.rand(-38, 38); cz = G.rand(-38, 38); } while (G.world.inside(cx, cz) || G.dist2(cx, cz, 0, 0) < 8);
        var can = new THREE.Mesh(G.world.CYL, G.mat('can', '#d22', { emissive: 0x551111 })); can.scale.set(0.3, 0.5, 0.3); can.position.set(cx, 0.6, cz); G.scene.add(can); S.cans.push(can);
      }
      st._got = 0; hideMarker();
    } else if (st.t === 'fight') {
      st._en = [];
      st.spawn.forEach(function (s) { st._en.push(G.actors.spawnGang(s[0], s[1], false)); });
      if (st.boss) st._en.push(G.actors.spawnGang(st.boss[0], st.boss[1], true));
      S.spawned = S.spawned.concat(st._en); hideMarker();
    } else if (st.t === 'pick') {
      setMarker(st.x, st.z, 0xff7a5c);
      var bag = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.3), G.mat('bag', '#6b3a2a')); bag.position.set(st.x, 0.3, st.z); G.scene.add(bag); st._bag = bag;
      (st.guards || []).forEach(function (s) { S.spawned.push(G.actors.spawnGang(s[0], s[1], false)); });
    } else if (st.t === 'buy') { setMarker(pl.garage.x, pl.garage.z, 0x7ac8ff); st._count = G.S.vehicles.length; }
  };
  S.cleanupStep = function () {
    var st = S.cur(); if (!st) return;
    if (st._bag) { G.scene.remove(st._bag); st._bag = null; }
  };
  S.cleanupAll = function () {
    S.cleanupStep();
    S.spawned.forEach(function (x) { x.remove(); }); S.spawned = [];
    S.cans.forEach(function (c) { G.scene.remove(c); }); S.cans = [];
    if (S.npcs.hamo) S.npcs.hamo.root.visible = true;
    if (G.veh.cur && G.veh.cur.tag === 'raceBike') G.game.exitVehicle(true);
    hideMarker(); G.ui.objective(null);
  };
  S.complete = function () {
    var m = S.active; S.cleanupAll(); S.active = null;
    var r = m.reward, msg = [];
    G.S.done[m.id] = true;
    var money = r.money || 0;
    if (m.id === 'job') money = S._jobPay || 60;
    if (money) { G.S.money += money; msg.push('+' + G.num(money) + ' ج'); }
    if (r.rep) { G.S.rep = Math.min(100, G.S.rep + r.rep); msg.push('سمعة +' + G.num(r.rep)); }
    if (r.weapon && G.S.unlocked.indexOf(r.weapon) < 0) { G.S.unlocked.push(r.weapon); }
    if (r.weapon && G.S.weapons.indexOf(r.weapon) < 0) { G.S.weapons.push(r.weapon); msg.push('خدت ' + G.WEAP[r.weapon].name); }
    G.audio.coin();
    G.ui.big(m.ending ? 'بقيت كبير ميدان نجيّة!' : 'المهمة خلصت', 2500);
    G.ui.toast(msg.join('  ·  '), 3500);
    G.save(true);
    if (m.id === 'm1') setTimeout(function () { G.ui.toast('عبده عايزك.. كلّمه على الناصية', 3500); }, 2600);
  };
  S.fail = function (why, silent) {
    if (!S.active) return;
    S.cleanupAll(); S.active = null;
    if (!silent) { G.audio.bad(); G.ui.big('المهمة فشلت', 2000); G.ui.toast(why || '', 3000); }
  };

  S.update = function (dt) {
    // الكانز بتلف
    for (var c = 0; c < S.cans.length; c++) S.cans[c].rotation.y += dt * 3;
    if (marker && marker.visible) marker.material.opacity = 0.25 + Math.sin(G.time * 4) * 0.1;
    var st = S.cur(); if (!st) return;
    var pp = G.player.root.position;
    S.stepT += dt;
    if (S.timer > 0) {
      S.timer -= dt; G.ui.timer(S.timer);
      if (S.timer <= 0) return S.fail('الوقت خلص!');
    } else G.ui.timer(null);
    if (st.t === 'goto' || st.t === 'drive') {
      if (st.t === 'drive' && !G.veh.cur) G.ui.objective(st.text + ' (اركب الأول)');
      else G.ui.objective(st.text);
      if (G.dist2(pp.x, pp.z, st._x, st._z) < st.r && (st.t === 'goto' || G.veh.cur)) {
        if (st.pay === 30) { if (G.S.money < 30) { G.ui.toast('معاكش ٣٠ ج للفطار!'); return S.fail('معاكش فلوس كفاية'); } G.S.money -= 30; G.ui.toast(st.payText); G.audio.coin(); }
        if (st.pay === true) { S._jobPay = st._pay; }
        if (st.deliver) { G.audio.coin(); G.ui.toast('اتفضل الشاي يا حاج'); }
        if (st.escape) { G.game.setWanted(0); G.ui.toast('الأسطى جابر دارَاك في الجراج.. الحكومة تاهت منك'); }
        S.next();
      }
    } else if (st.t === 'enter') {
      if (st._v) { var vp = st._v.root.position; setMarker(vp.x, vp.z, 0x7ac8ff); }
      if (G.veh.cur && G.veh.cur.tag === st.tag) S.next();
      if (st._v && Vremoved(st._v)) S.fail('العربية راحت');
    } else if (st.t === 'enterType') {
      if (G.veh.cur && G.veh.cur.type === st.vtype) S.next();
    } else if (st.t === 'race') {
      var cp = st.pts[st._i];
      if (G.dist2(pp.x, pp.z, cp[0], cp[1]) < 7) {
        st._i++; G.audio.click();
        if (st._i >= st.pts.length) {
          if (st._rival.finished) return S.fail('حمو سبقك! جرّب تاني');
          G.ui.toast('كسبت السباق!'); st._rival.finished = true;
          S.npcs.hamo.root.visible = true;
          return S.next();
        }
        setMarker(st.pts[st._i][0], st.pts[st._i][1], 0xff7a5c);
      }
      // حمو بيستنى لو سابقك بكتير
      var lead = st._rival.wp - st._i; st._rival.raceMax = lead > 1 ? 11 : lead < -1 ? 20 : 16.5;
      if (st._rival.finished && st._i < st.pts.length) return S.fail('حمو سبقك! جرّب تاني');
      G.ui.objective(st.text + ' (' + G.num(st._i) + '/' + G.num(st.pts.length) + ')');
    } else if (st.t === 'collect') {
      for (var i = S.cans.length - 1; i >= 0; i--) {
        var cn = S.cans[i];
        if (G.dist2(pp.x, pp.z, cn.position.x, cn.position.z) < 1.6) { G.scene.remove(cn); S.cans.splice(i, 1); st._got++; G.audio.coin(); }
      }
      G.ui.objective(st.text + ' (' + G.num(st._got) + '/' + G.num(st.n) + ')');
      if (st._got >= st.n) S.next();
    } else if (st.t === 'fight') {
      var left = 0; st._en.forEach(function (e) { if (!e.ko() && !e.defeated) left++; else e.defeated = true; });
      st._en.forEach(function (e) { if (e.defeated) e.aggro = false; });
      G.ui.objective(st.text + ' (فاضل ' + G.num(left) + ')');
      if (left === 0) S.next();
    } else if (st.t === 'pick') {
      if (st._bag) st._bag.rotation.y += dt;
      if (G.dist2(pp.x, pp.z, st.x, st.z) < st.r) { G.ui.toast('خدت ' + st.item + '! الحكومة جاية'); G.audio.ok(); S.next(); }
    } else if (st.t === 'buy') {
      if (G.S.vehicles.length > st._count) S.next();
    }
  };
  function Vremoved(v) { return G.veh.list.indexOf(v) < 0; }

  // ---------- التكلم مع الشخصيات ----------
  S.talkTo = function (n) {
    var st = S.cur();
    n.talking = true;
    var done = function () { n.talking = false; };
    if (st && st.t === 'talk' && st.npc === n.id) {
      G.ui.dialog(st.lines, null, function () { done(); S.next(); });
      return;
    }
    var m = S.offerFor(n.id);
    if (m && (!S.active || S.active.id !== m.id)) {
      if (!S.repOk(m)) { G.ui.dialog([[n.name, 'لسه بدري عليك.. سمعتك لازم توصل ' + G.num(m.minRep) + ' الأول.']], null, done); return; }
      var ch = [{ t: 'ماشي، يلا بينا', f: function () { done(); S.start(m); } }, { t: 'بعدين', f: done }];
      if (n.shop) ch.push({ t: 'عايز أشتري حاجة', f: function () { done(); G.ui.shop(n.shop); } });
      G.ui.dialog(m.offer || [[n.name, m.desc]], ch);
      return;
    }
    if (n.shop) { done(); G.ui.shop(n.shop); return; }
    G.ui.dialog([[n.name, G.pick(CASUAL[n.id] || ['أهلًا يا ابن المنطقة.'])]], null, done);
  };
})();
