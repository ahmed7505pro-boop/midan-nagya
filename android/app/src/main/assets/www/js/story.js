// story.js — الأصحاب والحوارات والمهام (قصة، بضاعة، جولات، توصيلات) والمحلات
'use strict';
(function () {
  var S = G.story = { active: null, step: 0, stepT: 0, timer: 0, spawned: [], cans: [], npcs: {} };
  var PL = function () { return G.world.places; };
  function d(who, t) { return [who, t]; }

  // ---------- الشخصيات الثابتة ----------
  function spots() {
    var p = PL(), nf = p.naseya.f, tf = p.tuktuk.f;
    return [
      { id: 'hamo', name: 'حمو', look: { shirt: '#c8442e', pants: '#2b2b33', cap: '#111' }, at: [nf.P(1.6, -0.6), nf.yaw] },
      { id: 'abdo', name: 'عبده', look: { shirt: '#e9c46a', pants: '#3b3b46', hair: '#2a1a10' }, at: [nf.P(-3.5, -1.05), nf.yaw], sit: 0.5 },
      { id: 'reda', name: 'رضا', look: { shirt: '#1f8a83', pants: '#2b2b33', cap: '#ffcc29' }, at: [tf.P(-6, -3), tf.yaw] },
      { id: 'sayed', name: 'عم سيد', look: { shirt: '#8a8a8a', robe: true, longSleeve: true, mustache: true, hat: '#f2f0ea', skin: '#b07a50' }, at: [p.cafe.keeper, p.cafe.yaw], shop: 'cafe' },
      { id: 'abuali', name: 'أبو علي', look: { shirt: '#f2f0ea', pants: '#555', mustache: true, beard: true }, at: [p.foul.keeper, p.foul.yaw], shop: 'foul' },
      { id: 'hajj', name: 'الحاج محمود', look: { shirt: '#e9e2d0', robe: true, longSleeve: true, beard: true, hat: '#e8e2cf' }, at: [p.market.keeper, p.market.yaw], shop: 'market' },
      { id: 'mido', name: 'ميدو', look: { shirt: '#7a2d5a', pants: '#1b2340', hair: '#3a2418' }, at: [p.clothes.keeper, p.clothes.yaw], shop: 'clothes' },
      { id: 'gaber', name: 'الأسطى جابر', look: { shirt: '#2f3f5f', pants: '#2f3f5f', mustache: true, cap: '#2f3f5f', longSleeve: true }, at: [p.garage.keeper, p.garage.yaw], shop: 'garage' },
      { id: 'amin', name: 'أمين الشرطة', look: { shirt: '#f2f0ea', pants: '#1b2340', cap: '#1b2340', mustache: true }, at: [p.police.keeper, p.police.yaw], shop: 'police' },
      { id: 'doctor', name: 'الدكتور', look: { shirt: '#f4f4f4', pants: '#5a7a9a', longSleeve: true, hair: '#444' }, at: [p.hospital.keeper, p.hospital.yaw], shop: 'hospital' },
      { id: 'saqr', name: 'المعلم صقر', look: { shirt: '#3b2a1a', robe: true, longSleeve: true, mustache: true, beard: true, hat: '#222' }, at: [p.saqr.keeper, p.saqr.yaw], shop: 'saqrcafe' },
      { id: 'shawky', name: 'عم شوقي', look: { shirt: '#4a3a20', robe: true, longSleeve: true, beard: true, beardC: '#999' }, at: [p.secret1.keeper, p.secret1.yaw], shop: 'secret' },
      { id: 'bilya', name: 'بلية الحداد', look: { shirt: '#333', pants: '#333', vest: '#6b4a2f', mustache: true }, at: [p.secret2.keeper, p.secret2.yaw], shop: 'secret' },
      { id: 'sona', name: 'سونة', look: { shirt: '#2d2d2d', pants: '#1b1b1b', cap: '#c8442e' }, at: [p.sona, p.sona.yaw] }
    ];
  }
  S.spawnNpcs = function () {
    spots().forEach(function (f) {
      var a = new G.actors.Actor({ kind: 'friend', x: f.at[0].x, z: f.at[0].z, yaw: f.at[1], look: f.look, label: f.name, hp: 9999, sit: f.sit });
      a.baseYaw = f.at[1]; a.id = f.id; a.name = f.name; a.shop = f.shop || null; S.npcs[f.id] = a;
    });
    // زباين قاعدين على القهاوي
    var seats = G.world.seats.slice(), n = 0;
    while (seats.length && n < 30) {
      var i = Math.floor(Math.random() * seats.length), s = seats.splice(i, 1)[0]; if (Math.random() < 0.35) continue;
      var sit = new G.actors.Actor({ kind: 'sitter', x: s.x, z: s.z, yaw: s.yaw, look: { shirt: G.pick(['#e9e2d0', '#6e4b8b', '#3a3a3a', '#8a6a4a']), robe: Math.random() < 0.5, longSleeve: true, mustache: Math.random() < 0.6 }, sit: 0.52, hp: 9999 });
      sit.baseYaw = s.yaw; n++;
    }
    // الباعة
    G.world.vendors.forEach(function (v, j) {
      var a = new G.actors.Actor({ kind: 'friend', x: v.x, z: v.z, yaw: v.yaw, look: { shirt: G.pick(['#e9e2d0', '#8a6a4a', '#3a3a3a']), robe: true, longSleeve: true, mustache: true, hat: '#f2f0ea' }, hp: 9999 });
      a.baseYaw = v.yaw; a.id = 'v' + j; a.name = 'بياع ' + v.kind; a.shop = 'cart_' + v.kind; S.npcs[a.id] = a;
    });
    G.actors.spawnKids(); G.actors.spawnAnimals();
  };

  var CASUAL = {
    hamo: ['يا عم إنت وحشتنا والله، المنطقة من غيرك كانت ناشفة.', 'البيوت اللي بابها أخضر أصحابها مسافرين.. لو زنقت في فلوس تعرف تتصرف.', 'خلي بالك من عصابة الشبح، بقوا عاملين فيها كبار.', 'لو عايز فلوس، رضا وسونة دايمًا عندهم شغل.'],
    abdo: ['أنا قاعد على الدكة دي من ساعة ما خرجت.. ولا اتحركت.', 'الشاي عند عم سيد مفيش زيه.', 'هاتلي معاك كيس شيبسي وإنت جاي.'],
    reda: ['التوكتوك ده رزقي يا صاحبي.', 'عايز توصيلة؟ تعالى اشتغل معايا.', 'الزحمة النهارده مش طبيعية.'],
    sona: ['البضاعة جاهزة.. بس الحكومة عينها مفتوحة.', 'لو سرقت حاجة من بيت، عم شوقي في آخر الحارة بيشتري من غير أسئلة.', 'إنت جديد في الشغلانة دي؟ خليك ناصح.'],
    saqr: ['اللي بيشتغل معايا بيكسب.. واللي بيلعب بديله بيتقطع.', 'اقعد يا ابن نجيّة، اشرب حاجة.'],
    shawky: ['مين اللي دلك على المكان ده؟ ماشي.. بس بقك مقفول.'], bilya: ['الحديد عندي سليم.. اختار.'],
    sayed: ['أهلًا يا ابني، القهوة قهوتك.'], gaber: ['عندي موتوسيكلات وتكاتك، اختار اللي يعجبك.'], amin: ['عايز إيه يا ابني؟ ماتعملش مشاكل.'],
    abuali: ['الفول بالزيت الحار يعدل المزاج.'], hajj: ['اتفضل، السوبر ماركت فيه كل حاجة.'], mido: ['عندنا هدوم آخر موضة يا باشا.'], doctor: ['ألف سلامة.. محتاج علاج؟']
  };

  // ---------- المحلات ----------
  S.SHOPS = {
    cafe: { title: 'قهوة عم سيد', items: [{ n: 'كوباية شاي', p: 5, hp: 10 }, { n: 'قهوة مظبوط', p: 10, hp: 15 }, { n: 'حاجة ساقعة', p: 8, hp: 12 }, { n: 'سحلب', p: 15, hp: 25 }] },
    saqrcafe: { title: 'قهوة العصافرة', items: [{ n: 'شاي كشري', p: 5, hp: 10 }, { n: 'ينسون', p: 7, hp: 12 }, { n: 'قرفة', p: 8, hp: 14 }] },
    foul: { title: 'فول وطعمية أبو علي', items: [{ n: 'ساندوتش فول', p: 5, hp: 15 }, { n: 'ساندوتش طعمية', p: 5, hp: 15 }, { n: 'طبق فول بالزيت الحار', p: 15, hp: 40 }, { n: 'فطار عيلة كامل', p: 30, hp: 100 }] },
    market: { title: 'سوبر ماركت البركة', items: [{ n: 'إزازة مية', p: 5, hp: 10 }, { n: 'كانز بيبسي', p: 12, hp: 15 }, { n: 'كيس شيبسي', p: 7, hp: 10 }, { n: 'عصير مانجة', p: 10, hp: 20 }] },
    hospital: { title: 'مستشفى نجيّة العام', items: [{ n: 'غيار على جرح', p: 25, hp: 35 }, { n: 'علاج كامل', p: 60, hp: 100 }] },
    'cart_بطاطا': { title: 'عربية البطاطا', items: [{ n: 'بطاطا مشوية', p: 10, hp: 20 }] },
    'cart_فاكهة': { title: 'عربية الفاكهة', items: [{ n: 'كيلو برتقان', p: 15, hp: 20 }, { n: 'موزتين', p: 8, hp: 12 }] },
    'cart_ترمس': { title: 'عربية الترمس', items: [{ n: 'كيس ترمس', p: 5, hp: 8 }, { n: 'حمص الشام', p: 7, hp: 12 }] },
    'cart_عرقسوس': { title: 'عرقسوس', items: [{ n: 'كوباية عرقسوس', p: 5, hp: 10 }, { n: 'كوباية تمر هندي', p: 5, hp: 10 }] },
    'cart_فول': { title: 'عربية فول', items: [{ n: 'ساندوتش فول', p: 5, hp: 15 }, { n: 'طبق فول', p: 12, hp: 30 }] },
    clothes: { title: 'محل هدوم الشياكة', clothes: true }, garage: { title: 'جراج الأسطى جابر', garage: true },
    secret: { title: 'مخزن سري', secret: true }, police: { title: 'قسم شرطة نجيّة', police: true }
  };
  S.CLOTHES = [
    { n: 'قميص أزرق', slot: 'shirt', c: '#3d6fb6', p: 0 }, { n: 'تيشيرت أحمر', slot: 'shirt', c: '#c8442e', p: 100 }, { n: 'تيشيرت أسود', slot: 'shirt', c: '#1d1d1d', p: 120 },
    { n: 'قميص أصفر', slot: 'shirt', c: '#e9c46a', p: 150 }, { n: 'ترينج أخضر', slot: 'shirt', c: '#2f8f5e', p: 180 }, { n: 'جلابية بيضا', slot: 'shirt', c: '#eeeeea', p: 250 },
    { n: 'بنطلون جينز', slot: 'pants', c: '#2b3f6b', p: 120 }, { n: 'بنطلون أسود', slot: 'pants', c: '#2b2b33', p: 0 }, { n: 'بنطلون كاكي', slot: 'pants', c: '#9c8a5c', p: 140 },
    { n: 'كاب أسود', slot: 'cap', c: '#111111', p: 60 }, { n: 'كاب أحمر', slot: 'cap', c: '#c8442e', p: 60 }, { n: 'طاقية بيضا', slot: 'cap', c: '#f2f0ea', p: 40 }, { n: 'من غير كاب', slot: 'cap', c: '', p: 0 }
  ];

  // ---------- أهداف الجولات ----------
  S.TARGETS = [
    { n: 'حمو السبح', place: 'ميدان العصافرة', at: function () { return PL().asafra; } },
    { n: 'عاطف الفرخة', place: 'سوق الجمعة', at: function () { return PL().souq; } },
    { n: 'كمال بلية', place: 'حارة الشيخ', at: function () { return G.world.alleySpots[10]; } },
    { n: 'سيد الأقرع', place: 'عزبة الصفيح', at: function () { return G.world.alleySpots[5]; } },
    { n: 'زيزو الدكش', place: 'موقف العصافرة', at: function () { return G.world.alleySpots[11]; } },
    { n: 'شحتة البرنس', place: 'حارة الجزارين', at: function () { return G.world.alleySpots[3]; } }
  ];

  // ---------- المهام ----------
  S.M = [
    { id: 'm1', title: 'رجعة ابن المنطقة', giver: 'hamo', desc: 'روح قابل أصحابك عند الناصية.', reward: { money: 100, rep: 5 },
      steps: [{ t: 'goto', place: 'naseya', r: 5, text: 'روح قابل أصحابك عند الناصية' },
        { t: 'talk', npc: 'hamo', text: 'كلّم حمو', lines: [d('حمو', 'لااا مش مصدق! الواد رجع يا جدعان!'), d('عبده', 'حمدالله على السلامة يا كبير، المنطقة نورت.'), d('حمو', 'خد الميت جنيه دول تمشّي بيهم حالك لحد ما نظبطك.'), d('حمو', 'ولما تفوق، عبده عايزك في حاجة.')] }] },
    { id: 'm2', title: 'فطار الصحاب', giver: 'abdo', req: ['m1'], desc: 'هات فطار للشلة من عند أبو علي.', reward: { money: 0, rep: 5, weapon: 'khashaba' },
      offer: [d('عبده', 'بقولك إيه.. أنا هموت من الجوع.'), d('عبده', 'روح هاتلنا فول وطعمية من عند أبو علي، والفلوس عليك المرة دي.')],
      steps: [{ t: 'goto', place: 'foul', r: 3.5, text: 'روح محل الفول والطعمية', pay: 30, payText: 'دفعت ٣٠ ج في الفطار' },
        { t: 'talk', npc: 'abdo', text: 'رجّع الفطار لعبده', lines: [d('عبده', 'الله عليك! ده إنت جدع والله.'), d('عبده', 'خد الخشبة دي معاك.. المنطقة مبقتش زي زمان.'), d('عبده', 'روح لرضا عند موقف التكاتك، عنده شغلانة.')] }] },
    { id: 'm3', title: 'أول نقلة توكتوك', giver: 'reda', req: ['m2'], desc: 'خد توكتوك رضا ووصّل مشوار.', reward: { money: 150, rep: 5 },
      offer: [d('رضا', 'إنت سايق قبل كده؟ مش مهم، التوكتوك سهل.'), d('رضا', 'اركب التوكتوك بتاعي ووصّل الطلبية دي لحد بيت العيلة، وبعدين رجّعهولي.')],
      steps: [{ t: 'enter', tag: 'reda', text: 'اركب توكتوك رضا' }, { t: 'drive', place: 'home', front: true, r: 6, time: 150, text: 'وصّل الطلبية عند بيت العيلة' },
        { t: 'drive', place: 'tuktuk', r: 8, text: 'رجّع التوكتوك لموقف التكاتك' },
        { t: 'talk', npc: 'reda', text: 'كلّم رضا', lines: [d('رضا', 'يا سلام! سواق أسطى من أول مرة.'), d('رضا', 'خد ميه وخمسين جنيه، ولو عايز شغل تعالى في أي وقت.')] }] },
    { id: 'm4', title: 'لفة بالموتوسيكلات', giver: 'hamo', req: ['m3'], desc: 'سباق موتوسيكلات في شوارع المنطقة ضد حمو.', reward: { money: 300, rep: 10, weapon: 'matwa' },
      offer: [d('حمو', 'فاكر أيام السباقات؟ تعالى نشوف لسه بتعرف تسوق ولا السجن نسّاك.'), d('حمو', 'الموتوسيكل الأزرق اللي على الطريق ده ليك، اركب وورّيني.')],
      steps: [{ t: 'enter', tag: 'raceBike', spawn: 'race', text: 'اركب الموتوسيكل' }, { t: 'race', text: 'اسبق حمو! عدّي على كل العلامات' },
        { t: 'talk', npc: 'hamo', text: 'ارجع لحمو على الناصية', lines: [d('حمو', 'لا لا لا.. إنت لسه زي ما إنت!'), d('حمو', 'خد المطوة دي هدية.. خليها معاك.')] }] },
    { id: 'm5', title: 'تحدي عبده', giver: 'abdo', req: ['m4'], desc: 'لمّ ٨ كانز فاضية حوالين الميدان قبل الوقت ما يخلص.', reward: { money: 200, rep: 5 },
      offer: [d('عبده', 'أراهنك بميتين جنيه.. مش هتعرف تلم ٨ كانز من حوالين الميدان في دقيقة ونص.'), d('عبده', 'يلا.. الوقت بدأ!')],
      steps: [{ t: 'collect', n: 8, time: 90, text: 'لمّ الكانز' }, { t: 'talk', npc: 'abdo', text: 'ارجع لعبده', lines: [d('عبده', 'ماشي يا عم.. كسبت. خد الميتين.')] }] },
    { id: 'm6', title: 'شاي عم سيد', giver: 'sayed', req: ['m2'], side: true, desc: 'وزّع الشاي على زباين عم سيد.', reward: { money: 120, rep: 5 },
      offer: [d('عم سيد', 'يا ابني الواد اللي بيوزع الشاي مجاش النهارده.'), d('عم سيد', 'وصّل الكوبايات دي للزباين بسرعة قبل ما يبردوا.')],
      steps: [{ t: 'goto', rnd: 'cafe', r: 2.8, time: 45, text: 'وصّل الشاي للزبون الأول', deliver: true }, { t: 'goto', rnd: 'cafe', r: 2.8, time: 45, text: 'وصّل الشاي للزبون التاني', deliver: true },
        { t: 'goto', rnd: 'cafe', r: 2.8, time: 45, text: 'وصّل الشاي للزبون التالت', deliver: true }, { t: 'talk', npc: 'sayed', text: 'ارجع لعم سيد', lines: [d('عم سيد', 'تسلم إيدك يا ابني، ربنا يكرمك.')] }] },
    { id: 'm7', title: 'عيال الحارة اللي جنب', giver: 'reda', req: ['m5'], minRep: 25, desc: 'عيال عصابة الشبح بيضايقوا رضا في الموقف.', reward: { money: 400, rep: 15 },
      offer: [d('رضا', 'إلحقني! عيال الشبح جايين يفرضوا إتاوة على الموقف.'), d('رضا', 'لازم حد يقفلهم.. إنت معايا؟')],
      steps: [{ t: 'goto', place: 'tuktuk', r: 9, text: 'روح موقف التكاتك' }, { t: 'fight', text: 'خلّص على عيال العصابة', spawnAt: 'tuktuk', n: 3 },
        { t: 'talk', npc: 'reda', text: 'كلّم رضا', lines: [d('رضا', 'مش هيرجعوا تاني بعد اللي حصل!'), d('رضا', 'الموقف كله بيشكرك.. خد دول.')] }] },
    { id: 'm8', title: 'الشنطة', giver: 'hamo', req: ['m7'], minRep: 35, desc: 'هات شنطة فلوس الجمعية من مخزن الشبح واهرب بيها.', reward: { money: 800, rep: 15, weapon: 'sanga' },
      offer: [d('حمو', 'الشبح خد شنطة فلوس الجمعية بتاعة الحارة وحطها في مخزنه.'), d('حمو', 'هاتها، بس الحكومة هتبقى وراك.. اهرب وروح جراج جابر.')],
      steps: [{ t: 'goto', place: 'hideout', r: 7, text: 'روح مخزن الشبح' }, { t: 'pick', text: 'خد الشنطة من جوه المخزن', item: 'الشنطة' },
        { t: 'goto', place: 'garage', spawnKey: true, r: 7, text: 'اهرب وروح الجراج', escape: true }] },
    { id: 'm9', title: 'موتوسيكل باسمك', giver: 'gaber', req: ['m4'], desc: 'اشتري موتوسيكل أو توكتوك من الجراج.', reward: { money: 0, rep: 10 },
      offer: [d('الأسطى جابر', 'كبرت وبقيت محتاج عجلة تمشي بيها.'), d('الأسطى جابر', 'اختار اللي يعجبك من عندي، وأنا هشيلهولك في الجراج.')],
      steps: [{ t: 'buy', text: 'اشتري موتوسيكل أو توكتوك من الجراج' }] },
    { id: 'm10', title: 'مواجهة الشبح', giver: 'hamo', req: ['m8', 'm9'], minRep: 60, desc: 'آخر مواجهة مع الشبح وعصابته في المخزن.', reward: { money: 1500, rep: 25, weapon: 'satoor' },
      offer: [d('حمو', 'الشبح عرف إنك إنت اللي خدت الشنطة، وباعت يقول عايزك في المخزن.'), d('حمو', 'النهارده يا نخلص منه يا يخلص مننا.. يلا بينا.')],
      steps: [{ t: 'goto', place: 'hideout', r: 7, text: 'ادخل مخزن الشبح' }, { t: 'fight', text: 'خلّص على الشبح وعصابته', spawnAt: 'hideout', n: 4, boss: true },
        { t: 'talk', npc: 'hamo', text: 'ارجع لحمو على الناصية', lines: [d('حمو', 'خلاص.. الشبح راح ومش راجع.'), d('حمو', 'خد الساطور ده، علامة إنك بقيت كبير ميدان نجيّة.'), d('عبده', 'يعيش ابن المنطقة!')] }], ending: true },
    { id: 'drug', title: 'بيع البضاعة', giver: 'sona', req: ['m4'], repeat: true, desc: 'خد البضاعة من سونة ووزّعها على الزباين في الحارات من غير ما الحكومة تاخد بالها.', reward: { money: 0, rep: 2 },
      offer: [d('سونة', 'معايا بضاعة لازم تتوزع النهارده على تلات زباين في الحارات.'), d('سونة', 'كل تسليمة بميت وخمسين.. وخلي عينك على الحكومة، لو عسكري شافك وإنت بتسلّم هتتطلب.')],
      steps: [{ t: 'deliver', n: 3, time: 200, text: 'سلّم البضاعة للزبون' }] },
    { id: 'jawla', title: 'جولة', giver: 'saqr', req: ['m7'], repeat: true, desc: 'المعلم صقر عنده ناس محتاجة تتربى. انزل الجولة وخلّص على الهدف.', reward: { money: 0, rep: 6 },
      offer: null, steps: [{ t: 'goto', target: true, r: 25, text: '' }, { t: 'kill', text: '' }, { t: 'escape', text: 'اهرب من الحكومة' }] },
    { id: 'cafejob', title: 'شغل في القهوة', giver: 'sayed', repeat: true, desc: 'وزّع طلبات قهوة عم سيد على الزباين.', reward: { money: 150, rep: 1 },
      offer: [d('عم سيد', 'الطلبات كتير النهارده.. وصّل الكوبايات دي للزباين قبل ما تبرد.')],
      steps: [{ t: 'goto', rnd: 'cafe', r: 2.8, time: 45, text: 'وصّل الطلب الأول', deliver: true }, { t: 'goto', rnd: 'cafe', r: 2.8, time: 45, text: 'وصّل الطلب التاني', deliver: true }, { t: 'goto', rnd: 'cafe', r: 2.8, time: 45, text: 'وصّل الطلب التالت', deliver: true }] },
    { id: 'bikejob', title: 'لفّة موتوسيكلات', giver: 'hamo', req: ['m1'], repeat: true, desc: 'لفّة سريعة بالموتوسيكل على العلامات قبل الوقت ما يخلص.', reward: { money: 250, rep: 2 },
      offer: [d('حمو', 'الشباب عاملين رهان: اللي يلف اللفة دي في أقل من دقيقة ونص ياخد ٢٥٠ ج.')],
      steps: [{ t: 'enter', tag: 'raceBike', spawn: 'race', text: 'اركب الموتوسيكل' }, { t: 'checkpoints', time: 90, text: 'عدّي على العلامات' }] },
    { id: 'job', title: 'توصيلة توكتوك', giver: 'reda', req: ['m3'], repeat: true, desc: 'وصّل زبون بتوكتوك لأي مكان في المنطقة.', reward: { money: 0, rep: 1 },
      offer: [d('رضا', 'فيه زبون عايز يروح مشوار، خد أي توكتوك ووصّله.')],
      steps: [{ t: 'enterType', vtype: 'tuktuk', text: 'اركب أي توكتوك' }, { t: 'drive', rnd: 'any', r: 6, time: 120, text: 'وصّل الزبون', pay: true }] }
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
    for (var i = 0; i < S.M.length; i++) { var m = S.M[i]; if (m.giver !== npcId || !S.available(m)) continue; if (S.repOk(m)) return m; if (!first) first = m; }
    return first;
  };
  S.nextTarget = function () { var i = (G.S.jawlaN || 0) % S.TARGETS.length; return S.TARGETS[i]; };

  // ---------- علامة المهمة ----------
  var marker = null;
  function setMarker(x, z, color) {
    if (!marker) { marker = new THREE.Mesh(new THREE.CylinderGeometry(1.1, 1.1, 30, 12, 1, true), new THREE.MeshBasicMaterial({ color: 0xffcc29, transparent: true, opacity: 0.35, depthWrite: false })); G.scene.add(marker); }
    marker.visible = true; marker.position.set(x, 15, z); marker.material.color.set(color || 0xffcc29); S.markerPos = { x: x, z: z }; S.routeT = 0;
  }
  function hideMarker() { if (marker) marker.visible = false; S.markerPos = null; S.route = null; if (gps) gps.visible = false; }
  // الخط الأصفر على الأرض قدامك: أسهم بتمشي على الطريق لحد المهمة
  var gps = null;
  function drawGps(R, pp) {
    if (!gps) {
      gps = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ color: 0xffd21f, transparent: true, opacity: 0.85, depthWrite: false, fog: false }));
      gps.renderOrder = 2; gps.frustumCulled = false; G.scene.add(gps);
    }
    if (!R || R.length < 2) { gps.visible = false; return; }
    var pts = [], step = 3, carry = 1.5, total = 0, MAX = 130;
    for (var i = 0; i < R.length - 1 && total < MAX; i++) {
      var ax = R[i][0], az = R[i][1], bx = R[i + 1][0], bz = R[i + 1][1], dx = bx - ax, dz = bz - az, L = Math.sqrt(dx * dx + dz * dz); if (L < 0.01) continue;
      var t = carry; while (t < L && total < MAX) { pts.push([ax + dx / L * t, az + dz / L * t, dx / L, dz / L]); t += step; total += step; }
      carry = t - L;
    }
    var pos = [];
    pts.forEach(function (q, k) {
      if (G.dist2(q[0], q[1], pp.x, pp.z) < 2.2) return;
      var fx = q[2], fz = q[3], rx = fz, rz = -fx, y = G.world.groundAt(q[0], q[1]) + 0.07, w = 1.25, len = 1.7, th = 0.55;
      // سهم على شكل ^ بسمك
      var tipx = q[0] + fx * len * 0.5, tipz = q[1] + fz * len * 0.5;
      [-1, 1].forEach(function (sd) {
        var ox = q[0] - fx * len * 0.5 + rx * w * sd, oz = q[1] - fz * len * 0.5 + rz * w * sd;
        var ix = ox + fx * th, iz = oz + fz * th, jx = tipx - fx * th, jz = tipz - fz * th;
        pos.push(ox, y, oz, tipx, y, tipz, jx, y, jz, ox, y, oz, jx, y, jz, ix, y, iz);
      });
    });
    // خط رفيع بيوصل الأسهم ببعض
    for (var k2 = 0; k2 < pts.length - 1; k2++) {
      var A = pts[k2], B = pts[k2 + 1]; if (G.dist2(A[0], A[1], pp.x, pp.z) < 2.2 || G.dist2(A[0], A[1], B[0], B[1]) > 3.5) continue;
      var hw = 0.16, yy = G.world.groundAt(A[0], A[1]) + 0.065, ax2 = A[0] + A[2] * 0.9, az2 = A[1] + A[3] * 0.9, bx2 = B[0] - B[2] * 0.9, bz2 = B[1] - B[3] * 0.9;
      pos.push(ax2 + A[3] * hw, yy, az2 - A[2] * hw, bx2 + B[3] * hw, yy, bz2 - B[2] * hw, bx2 - B[3] * hw, yy, bz2 + B[2] * hw,
        ax2 + A[3] * hw, yy, az2 - A[2] * hw, bx2 - B[3] * hw, yy, bz2 + B[2] * hw, ax2 - A[3] * hw, yy, az2 + A[2] * hw);
    }
    var g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    gps.geometry.dispose(); gps.geometry = g; gps.material.side = THREE.DoubleSide; gps.visible = pos.length > 0;
  }
  S.setMarker = setMarker;
  S.hideMarker = hideMarker;

  // ---------- تشغيل المهام ----------
  S.start = function (m) {
    if (S.active) S.fail('', true);
    S.active = m; S.step = -1;
    if (m.id === 'jawla') S.tgt = S.nextTarget();
    S.next(); G.ui.big(m.id === 'jawla' ? 'جولة: ' + S.tgt.n : m.title, 2200); G.audio.ok();
  };
  S.cur = function () { return S.active ? S.active.steps[S.step] : null; };
  function placePt(st) {
    var p = PL()[st.place];
    if (st.spawnKey && p.spawn) return p.spawn;
    if (st.front && p.front) return p.front;
    if (st.place === 'hideout') return p;
    return p;
  }
  S.next = function () {
    S.cleanupStep(); S.step++;
    var st = S.cur(); if (!st) return S.complete();
    S.stepT = 0; S.timer = st.time || 0;
    var pl = PL(), pp = G.player.root.position;
    st._text = st.text;
    if (st.t === 'goto' || st.t === 'drive') {
      var t;
      if (st.target) { t = S.tgt.at(); st._text = 'انزل جولة لـ' + S.tgt.n + ' في ' + S.tgt.place; }
      else if (st.rnd === 'cafe') t = G.actors.sidewalkPoint(pl.cafe, 45);
      else if (st.rnd === 'any') { t = G.actors.sidewalkPoint(); for (var n = 0; n < 15 && G.dist2(t.x, t.z, pp.x, pp.z) < 60; n++) t = G.actors.sidewalkPoint(); st._pay = 40 + Math.round(G.dist2(t.x, t.z, pp.x, pp.z) * 0.6); }
      else t = st.place ? placePt(st) : st;
      st._x = t.x; st._z = t.z; setMarker(t.x, t.z);
      if (st.escape) G.game.setWanted(Math.max(G.S.wantedLv, 2));
    } else if (st.t === 'talk') { var nn = S.npcs[st.npc].root.position; setMarker(nn.x, nn.z, 0x7affb0); }
    else if (st.t === 'enter') {
      var v = null;
      if (st.spawn === 'race') { var sp = G.world.onRoad('n3', 0.55, 0, -3); v = G.veh.spawn({ type: 'bike', x: sp.x, z: sp.z, yaw: Math.PI, tag: st.tag, friendly: true }); S.spawned.push(v); }
      else G.veh.list.forEach(function (q) { if (q.tag === st.tag) v = q; });
      if (v) setMarker(v.root.position.x, v.root.position.z, 0x7ac8ff); st._v = v;
    } else if (st.t === 'enterType') hideMarker();
    else if (st.t === 'checkpoints') { st.pts = raceRoute(); st._i = 0; setMarker(st.pts[0][0], st.pts[0][1], 0xff7a5c); }
    else if (st.t === 'race') {
      st.pts = raceRoute(); st._i = 0; setMarker(st.pts[0][0], st.pts[0][1], 0xff7a5c);
      S.npcs.hamo.root.visible = false;
      var s0 = G.world.onRoad('n3', 0.55, 0, 3);
      var rb = G.veh.spawn({ type: 'bike', x: s0.x, z: s0.z, yaw: Math.PI, ai: 'race', color: '#c8442e' }); rb.racePts = st.pts; rb.raceMax = 16.5; rb.wp = 0;
      var rider = G.actors.makeModel({ shirt: '#c8442e', cap: '#111', pants: '#2b2b33' }); var se = G.VTYPES.bike.seat; rider.position.set(0, 0, se.z); G.actors.pose(rider, { seat: se.y, ride: true, dead: 0, atk: -1 }, 0); rb.root.add(rider);
      S.spawned.push(rb); st._rival = rb;
    } else if (st.t === 'collect') {
      for (var c = 0; c < st.n; c++) {
        var q = G.actors.sidewalkPoint({ x: 0, z: 0 }, 50);
        var can = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.45, 10), new THREE.MeshLambertMaterial({ color: 0xdd2222, emissive: 0x551111 })); can.position.set(q.x, 0.6, q.z); G.scene.add(can); S.cans.push(can);
      }
      st._got = 0; hideMarker();
    } else if (st.t === 'fight') {
      st._en = []; var base = pl[st.spawnAt], pts = st.spawnAt === 'hideout' ? pl.hideout.spots : null;
      for (var e = 0; e < st.n; e++) { var at = pts ? pts[e % pts.length] : G.actors.sidewalkPoint(base, 14); st._en.push(G.actors.spawnGang(at.x, at.z, false)); }
      if (st.boss) { var bp = pl.hideout.inside; st._en.push(G.actors.spawnGang(bp.x, bp.z, true)); }
      S.spawned = S.spawned.concat(st._en); hideMarker();
    } else if (st.t === 'pick') {
      var b = pl.hideout.bag; setMarker(b.x, b.z, 0xff7a5c);
      var bag = new THREE.Mesh(new THREE.BoxGeometry(0.6, 0.4, 0.3), G.mat('bag', '#6b3a2a')); bag.position.set(b.x, 0.3, b.z); G.scene.add(bag); st._bag = bag; st._b = b;
      [pl.hideout.spots[0], pl.hideout.spots[4]].forEach(function (s) { S.spawned.push(G.actors.spawnGang(s.x, s.z, false)); });
    } else if (st.t === 'buy') { setMarker(pl.garage.x, pl.garage.z, 0x7ac8ff); st._count = G.S.vehicles.length; }
    else if (st.t === 'deliver') { st._left = st.n; st._spots = G.world.alleySpots.slice().sort(function () { return Math.random() - 0.5; }).slice(0, st.n); nextBuyer(st); }
    else if (st.t === 'kill') {
      var tp = S.tgt.at(); hideMarker();
      var tg = G.actors.spawnGang(tp.x, tp.z, false, S.tgt.n); tg.maxHp = tg.hp = 150; tg.weapon = 'sanga'; G.actors.setWeapon(tg.model, 'sanga'); tg.setModel({ shirt: '#5a1f1f', pants: '#1c1c1c', mustache: true, vest: '#222' });
      st._tg = tg; S.spawned.push(tg);
      for (var gI = 0; gI < 2; gI++) { var gp = G.actors.sidewalkPoint(tp, 10); S.spawned.push(G.actors.spawnGang(gp.x, gp.z, false)); }
      st._text = 'خلّص على ' + S.tgt.n;
    } else if (st.t === 'escape') { hideMarker(); if (G.S.wantedLv < 2) G.game.setWanted(2); }
    G.ui.objective(st._text);
  };
  function nextBuyer(st) {
    var sp = st._spots[st.n - st._left];
    if (st._buyer) st._buyer.remove();
    st._buyer = new G.actors.Actor({ kind: 'friend', x: sp.x, z: sp.z, look: { shirt: G.pick(['#555', '#7a5a3a', '#2d4a7a']), cap: '#111' }, label: 'زبون', hp: 9999 });
    st._buyer.id = 'buyer'; S.spawned.push(st._buyer); setMarker(sp.x, sp.z);
  }
  function raceRoute() {
    var W = G.world, seq = [['n3', -1], ['n2', -1], ['a5', 1], ['a1', -1], ['e2', -1], ['e1', -1]], out = [];
    seq.forEach(function (q, k) {
      var r = W.roadByName[q[0]], s = r.smp.slice(); if (q[1] < 0) s.reverse();
      for (var i = (k ? 10 : 12); i < s.length; i += 12) out.push([s[i].x, s[i].z]);
    });
    var last = W.roadByName.e1.smp[5]; out.push([last.x, last.z]);
    return out;
  }
  S.cleanupStep = function () { var st = S.cur(); if (!st) return; if (st._bag) { G.scene.remove(st._bag); st._bag = null; } };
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
    var r = m.reward, msg = [], money = r.money || 0;
    G.S.done[m.id] = true;
    if (m.id === 'job') money = S._jobPay || 60;
    if (m.id === 'jawla') { money = 700 + (G.S.jawlaN || 0) * 100; G.S.jawlaN = (G.S.jawlaN || 0) + 1; }
    if (m.id === 'drug') money = 0;
    if (money) { G.S.money += money; msg.push('+' + G.num(money) + ' ج'); }
    if (r.rep) { G.S.rep = Math.min(100, G.S.rep + r.rep); msg.push('سمعة +' + G.num(r.rep)); }
    if (r.weapon && G.S.weapons.indexOf(r.weapon) < 0) { G.S.weapons.push(r.weapon); if (G.S.quick && G.S.quick.length < 3) G.S.quick.push(r.weapon); msg.push('خدت ' + G.WEAP[r.weapon].name); }
    G.audio.coin(); G.ui.big(m.ending ? 'بقيت كبير ميدان نجيّة!' : 'المهمة خلصت', 2500); G.ui.toast(msg.join('  ·  '), 3500);
    G.save(true);
    if (m.id === 'm1') setTimeout(function () { G.ui.toast('عبده عايزك.. كلّمه على الدكة', 3500); }, 2600);
  };
  S.fail = function (why, silent) {
    if (!S.active) return;
    S.cleanupAll(); S.active = null;
    if (!silent) { G.audio.bad(); G.ui.big('المهمة فشلت', 2000); G.ui.toast(why || '', 3000); }
  };

  S.update = function (dt) {
    for (var c = 0; c < S.cans.length; c++) S.cans[c].rotation.y += dt * 3;
    if (marker && marker.visible) marker.material.opacity = 0.25 + Math.sin(G.time * 4) * 0.1;
    var pp = G.player.root.position;
    // مسار أصفر للمهمة
    if (S.markerPos) { S.routeT -= dt; if (S.routeT <= 0) { S.routeT = 1; S.route = G.world.route(pp.x, pp.z, S.markerPos.x, S.markerPos.z); drawGps(S.route, pp); } if (gps) gps.material.opacity = 0.6 + Math.sin(G.time * 4) * 0.25; }
    var st = S.cur(); if (!st || G.game.inHouse()) return;
    S.stepT += dt;
    if (S.timer > 0) { S.timer -= dt; G.ui.timer(S.timer); if (S.timer <= 0) return S.fail('الوقت خلص!'); } else G.ui.timer(null);
    if (st.t === 'goto' || st.t === 'drive') {
      G.ui.objective(st.t === 'drive' && !G.veh.cur ? st._text + ' (اركب الأول)' : st._text);
      if (G.dist2(pp.x, pp.z, st._x, st._z) < st.r && (st.t === 'goto' || G.veh.cur)) {
        if (st.pay === 30) { if (G.S.money < 30) return S.fail('معاكش ٣٠ ج للفطار'); G.S.money -= 30; G.ui.toast(st.payText); G.audio.coin(); }
        if (st.pay === true) S._jobPay = st._pay;
        if (st.deliver) { G.audio.coin(); G.ui.toast('اتفضل الشاي يا حاج'); }
        if (st.escape) { G.game.setWanted(0); G.ui.toast('الأسطى جابر دارَاك في الجراج.. الحكومة تاهت منك'); }
        S.next();
      }
    } else if (st.t === 'enter') {
      if (st._v) setMarker(st._v.root.position.x, st._v.root.position.z, 0x7ac8ff);
      if (G.veh.cur && G.veh.cur.tag === st.tag) S.next();
      else if (st._v && G.veh.list.indexOf(st._v) < 0) S.fail('المركبة راحت');
    } else if (st.t === 'enterType') { if (G.veh.cur && G.veh.cur.type === st.vtype) S.next(); }
    else if (st.t === 'checkpoints') {
      var c2 = st.pts[st._i];
      if (G.dist2(pp.x, pp.z, c2[0], c2[1]) < 8) { st._i++; G.audio.click(); if (st._i >= st.pts.length) return S.next(); setMarker(st.pts[st._i][0], st.pts[st._i][1], 0xff7a5c); }
      G.ui.objective(st._text + ' (' + G.num(st._i) + '/' + G.num(st.pts.length) + ')');
    }
    else if (st.t === 'race') {
      var cp = st.pts[st._i];
      if (G.dist2(pp.x, pp.z, cp[0], cp[1]) < 8) {
        st._i++; G.audio.click();
        if (st._i >= st.pts.length) { if (st._rival.finished) return S.fail('حمو سبقك! جرّب تاني'); G.ui.toast('كسبت السباق!'); st._rival.finished = true; S.npcs.hamo.root.visible = true; return S.next(); }
        setMarker(st.pts[st._i][0], st.pts[st._i][1], 0xff7a5c);
      }
      var lead = st._rival.wp - st._i; st._rival.raceMax = lead > 1 ? 11 : lead < -1 ? 20 : 16.5;
      if (st._rival.finished && st._i < st.pts.length) return S.fail('حمو سبقك! جرّب تاني');
      G.ui.objective(st._text + ' (' + G.num(st._i) + '/' + G.num(st.pts.length) + ')');
    } else if (st.t === 'collect') {
      for (var i = S.cans.length - 1; i >= 0; i--) { var cn = S.cans[i]; if (G.dist2(pp.x, pp.z, cn.position.x, cn.position.z) < 1.8) { G.scene.remove(cn); S.cans.splice(i, 1); st._got++; G.audio.coin(); } }
      G.ui.objective(st._text + ' (' + G.num(st._got) + '/' + G.num(st.n) + ')');
      if (st._got >= st.n) S.next();
    } else if (st.t === 'fight') {
      var left = 0; st._en.forEach(function (e) { if (!e.dead()) left++; });
      G.ui.objective(st._text + ' (فاضل ' + G.num(left) + ')');
      if (left === 0) S.next();
    } else if (st.t === 'pick') {
      if (st._bag) st._bag.rotation.y += dt;
      if (G.dist2(pp.x, pp.z, st._b.x, st._b.z) < 2.3) { G.ui.toast('خدت ' + st.item + '! الحكومة جاية'); G.audio.ok(); S.next(); }
    } else if (st.t === 'buy') { if (G.S.vehicles.length > st._count) S.next(); }
    else if (st.t === 'deliver') {
      var b = st._buyer.root.position;
      G.ui.objective(st._text + ' (' + G.num(st.n - st._left + 1) + '/' + G.num(st.n) + ')');
      if (G.dist2(pp.x, pp.z, b.x, b.z) < 2.6 && !G.veh.cur) {
        G.S.money += 150; G.audio.coin(); G.ui.toast('+١٥٠ ج — اتسلّمت');
        var seen = G.actors.list.some(function (a) { return a.kind === 'police' && !a.dead() && G.dist2(a.root.position.x, a.root.position.z, pp.x, pp.z) < 30; });
        if (seen) G.game.crime(1, 'عسكري شافك وإنت بتسلّم');
        st._left--; if (st._left <= 0) { st._buyer.remove(); return S.next(); }
        nextBuyer(st);
      }
    } else if (st.t === 'kill') {
      var tg = st._tg, tp = tg.root.position;
      if (!tg.dead()) setMarker(tp.x, tp.z, 0xff5c4a);
      else { G.ui.toast(S.tgt.n + ' خلص.. اهرب!'); return S.next(); }
    } else if (st.t === 'escape') {
      G.ui.objective(st._text + (G.S.wantedLv ? ' ' + '★'.repeat(G.S.wantedLv) : ''));
      if (G.S.wantedLv === 0) S.next();
    }
  };

  // ---------- الكلام مع الشخصيات ----------
  S.talkTo = function (n) {
    var st = S.cur(); n.talking = true;
    var done = function () { n.talking = false; };
    if (st && st.t === 'talk' && st.npc === n.id) { G.ui.dialog(st.lines, null, function () { done(); S.next(); }); return; }
    var m = S.offerFor(n.id);
    if (m && (!S.active || S.active.id !== m.id)) {
      if (!S.repOk(m)) { G.ui.dialog([[n.name, 'لسه بدري عليك.. سمعتك لازم توصل ' + G.num(m.minRep) + ' الأول.']], n.shop ? [{ t: 'عايز أشتري حاجة', f: function () { done(); G.ui.shop(n.shop); } }, { t: 'ماشي', f: done }] : null, done); return; }
      var offer = m.offer;
      if (m.id === 'jawla') { var tg = S.nextTarget(); offer = [[n.name, 'فيه واحد اسمه ' + tg.n + ' مزوّدها في ' + tg.place + '.'], [n.name, 'انزله جولة.. وخلّص عليه. والفلوس عندي.']]; }
      var ch = [{ t: 'ماشي، يلا بينا', f: function () { done(); S.start(m); } }, { t: 'بعدين', f: done }];
      if (n.shop) ch.push({ t: 'عايز أشتري حاجة', f: function () { done(); G.ui.shop(n.shop); } });
      G.ui.dialog(offer || [[n.name, m.desc]], ch); return;
    }
    if (n.shop) { done(); G.ui.shop(n.shop); return; }
    G.ui.dialog([[n.name, G.pick(CASUAL[n.id] || ['أهلًا يا ابن المنطقة.'])]], null, done);
  };
})();
