/* ---------------- «Спасаем потеряшку», уровень 6: «Праздник мам» (Спринт 5, задача 4) ----------------
   Мамы всех потеряшек устраивают праздник в честь спасателей, но ветер разнёс украшения. Собираем праздник вдвоём:
     🎈 три шарика улетели высоко: Прыгун — двойным прыжком, самый высокий — с головы Силача;
     🎂 торт на санках: везёт Силач (🛷); мост через трещину поднят — Прыгун запрыгивает на полку и тянет рычаг;
     🏮 гирлянда: встаньте у двух столбиков и держите концы 🏮 вместе — повиснет и загорится.
   Всё готово — гости кричат «Ура!», и тут с сугроба прыгает 🐻‍❄️ белый медведь, рычит и утаскивает торт!
   Финал — успокоить медведя делом (проиграть нельзя; над ним облачко: настроение и чего он хочет):
     🎈 подпрыгни за шариком, донеси и подари (снежок попал — «пуф!», шарик улетел на место; катящиеся разбиваются о Силача);
     🍰 кидай кусочки торта, когда он открыл рот (закрыт — шлёп по носу, смешно);
     🎵 песенка по ролям: Прыгун поёт высоко, Силач — низко, ноты по очереди;
     ✋ медведь сел и плачет: в лапе ледяная заноза — тяни в такт, когда кольцо сжалось (мимо — щекотно, окно станет шире).
   Медведь-друг возвращает торт и остаётся. Пинг делает не больше, чем ты. Без напарника дел меньше (feNeed).
   3 жемчужинки 🦪: за шариками (Прыгун), на дне трещины (Силач ныряет), над столбиком гирлянды (Прыгун).
   Физика, пузыри, кнопки, сеть и итоги — общие, в rescue.js; тут только сам уровень (RS_LVS.fest).
   Сеть: шарик — qfbal, санки — qsled (ведёт тот, кто везёт), гирлянда — qgar, шаги медведя (ведёт хозяин) — qbear,
   снежки — qfeb/qfebx, шарик взял/подарил/упустил — qfet, кусочек — qfeat, нота — qfesong, тянем занозу — qfep, заноза вышла — qfeout. Подключается после kelpforest.js. */
const FE = {
  ground:[[-3, 26, -3.2, 0], [28, 71, -3.2, 0]],
  walls:[[-2.2, -1, 0, 8], [26, 28, -4.4, -3.2], [64, 65, 0, 3], [70, 71, 0, 8]],   // левый край, дно трещины, сугроб, край
  shelf:[22.4, 24.4, 1.7, 2.0],                                 // полка с рычагом моста (Прыгун)
  water:[26, 28],
  bridge:{x0:25.9, x1:28.1, y0:-0.25, y1:0},
  lever:{x:23.4, y:2.0},
  balloons:[{x:6, y:2.6, c:0xFF9BB8}, {x:9.2, y:2.9, c:0xFFD66B}, {x:12.8, y:3.9, c:0x9BD6F5}],
  spot:12.8,                                                    // где встать Силачу под самым высоким шариком
  sled:{x:18.5, stop:25.2, park:50.5},
  posts:[35, 43],
  table:56.5,
  rounds:[54.5, 58, 61.8],                                      // где стоит медведь: 🎈, 🍰, 🎵 (у сугроба)
  toys:[{x:49.6, y:1.75}, {x:50.6, y:1.9}, {x:51.6, y:1.8}],    // куда ветер от прыжка медведя сдул шарики — подпрыгнуть и достать
  pearls:[{x:15.8, y:2.7}, {x:27, y:-2.8}, {x:43, y:3.5}]
};
const FE_BALL = {r:0.3, v:3, roll:2.6, arc:3.4, fly:1.2};       // снежки: радиус, скорость, как часто, сколько летит дуга
const FE_COME = 48;                                            // докуда дойти, чтобы начался праздник
// сколько раз надо: [без напарника, с Пингом, по сети]; у Пинга в 🎈 и 🍰 своя доля, занозу считаем только твою
const FE_NEED = {toy:[2, 3, 3], eat:[3, 5, 6], pull:[5, 5, 8]};
const FE_MOUTH = {open:1.5, shut:0.9};                         // рот открыт / закрыт, с
const FE_SONG = [['jump', 2], ['strong', 0], ['jump', 3], ['jump', 4], ['strong', 1], ['strong', 2], ['jump', 3], ['strong', 0]];   // кто поёт и какую ноту
const FE_BEAT = {t:1.15, ok:0.26, more:0.07, max:0.5};         // такт занозы: период, окно ±, на сколько шире после промаха
const feNeed = k => FE_NEED[k][Q.mode === 'solo' ? 0 : Q.mode === 'net' ? 2 : 1];

/* ---------- постройка ---------- */
const feRoot = new THREE.Group(); feRoot.visible = false; scene.add(feRoot);
const FE_MAT = {white:toon(0xFFFFFF), cream:toon(0xF3EEE4), pink:toon(0xFFC2D6), cake:toon(0xFFE0B8), icing:toon(0xFF9BB8),
  berry:toon(0xE0445F), sled:toon(0xE07A5F), shadow:new THREE.MeshBasicMaterial({color:0x6B7FA6, transparent:true, opacity:0.35, depthWrite:false})};
const FEW = {};
let feBuilt = false;
function feBox(x0, x1, y0, y1, mat, zd = 1.1){ return rsBox(x0, x1, y0, y1, mat, zd, feRoot); }
function feBalloon(col){
  const g = new THREE.Group();
  const b = addOutline(new THREE.Mesh(SMALL, toon(col)), 1.08); b.scale.set(0.3, 0.36, 0.3); g.add(b);
  const hi = new THREE.Mesh(SMALL, whiteMat); hi.scale.setScalar(0.06); hi.position.set(-0.1, 0.12, 0.25); g.add(hi);
  const s = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.9, 4), inkMat); s.position.y = -0.8; g.add(s);
  return g;
}
function feCake(){
  const g = new THREE.Group();
  const a = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 0.36, 20), FE_MAT.cake), 1.06); a.position.y = 0.18; g.add(a);
  const b = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.3, 20), FE_MAT.icing), 1.07); b.position.y = 0.51; g.add(b);
  for(let i = 0; i < 6; i++){ const r = new THREE.Mesh(SMALL, FE_MAT.berry); r.scale.setScalar(0.06); r.position.set(Math.cos(i)*0.4, 0.38, Math.sin(i)*0.4); g.add(r); }
  const c = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.22, 8), toon(0xFFFDF8)), 1.2); c.position.y = 0.77; g.add(c);
  const f = glow(0xFFD66B, 0.45); f.position.y = 0.95; g.add(f);
  return g;
}
function feBearMake(){   // белый медведь: круглый, с румянцем; брови — сердитые, потом грустные и весёлые
  const g = new THREE.Group(), inner = new THREE.Group(); g.add(inner);
  const body = addOutline(new THREE.Mesh(SPH, FE_MAT.white), 1.04); body.scale.set(0.95, 0.9, 0.8); body.position.y = 0.95; inner.add(body);
  const belly = new THREE.Mesh(SPH, FE_MAT.cream); belly.scale.set(0.6, 0.6, 0.3); belly.position.set(0, 0.85, 0.58); inner.add(belly);
  for(const sd of [-1, 1]){ const f = addOutline(new THREE.Mesh(SMALL, FE_MAT.white), 1.08); f.scale.set(0.3, 0.2, 0.36); f.position.set(sd*0.45, 0.12, 0.3); inner.add(f); }
  const head = new THREE.Group(); head.position.set(0, 1.95, 0.15); inner.add(head);
  const h = addOutline(new THREE.Mesh(SPH, FE_MAT.white), 1.05); h.scale.set(0.6, 0.52, 0.52); head.add(h);
  for(const sd of [-1, 1]){
    const e = addOutline(new THREE.Mesh(SMALL, FE_MAT.white), 1.1); e.scale.setScalar(0.18); e.position.set(sd*0.4, 0.42, -0.05); head.add(e);
    const ei = new THREE.Mesh(SMALL, FE_MAT.pink); ei.scale.set(0.1, 0.1, 0.05); ei.position.set(sd*0.4, 0.42, 0.1); head.add(ei);
    const eye = new THREE.Mesh(SMALL, inkMat); eye.scale.setScalar(0.06); eye.position.set(sd*0.2, 0.08, 0.47); head.add(eye);
    const hl = new THREE.Mesh(SMALL, whiteMat); hl.scale.setScalar(0.022); hl.position.set(sd*0.2 + 0.02, 0.11, 0.52); head.add(hl);
    const bl = new THREE.Mesh(SMALL, new THREE.MeshBasicMaterial({color:0xFFB3C7})); bl.scale.set(0.09, 0.05, 0.02); bl.position.set(sd*0.34, -0.08, 0.44); head.add(bl);
  }
  const mz = new THREE.Mesh(SMALL, FE_MAT.cream); mz.scale.set(0.24, 0.17, 0.14); mz.position.set(0, -0.12, 0.44); head.add(mz);
  const nose = new THREE.Mesh(SMALL, inkMat); nose.scale.set(0.08, 0.055, 0.05); nose.position.set(0, -0.05, 0.57); head.add(nose);
  // рот: круглый (открыт — ждёт кусочек) и улыбка; спрятаны, пока не нужны (медведь ещё и в больнице, и в иглу)
  const mouth = new THREE.Group(); mouth.position.set(0, -0.27, 0.5); mouth.visible = false; head.add(mouth);
  const mo = new THREE.Mesh(SMALL, inkMat); mo.scale.set(0.13, 0.13, 0.06); mouth.add(mo);
  const tg = new THREE.Mesh(SMALL, FE_MAT.icing); tg.scale.set(0.08, 0.06, 0.04); tg.position.set(0, -0.05, 0.04); mouth.add(tg);
  const smile = new THREE.Mesh(new THREE.TorusGeometry(0.09, 0.016, 6, 14, Math.PI), inkMat); smile.rotation.z = Math.PI; smile.position.set(0, -0.14, 0.59); smile.visible = false; head.add(smile);
  const brows = [-1, 1].map(sd => { const b = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.035, 0.03), inkMat); b.position.set(sd*0.2, 0.2, 0.5); head.add(b); return b; });
  // лапа с ледяной занозой (поднимает её, когда плачет)
  const paw = new THREE.Group(); paw.position.set(0.62, 1.05, 0.25); inner.add(paw);
  const pw = addOutline(new THREE.Mesh(SMALL, FE_MAT.white), 1.08); pw.scale.set(0.24, 0.3, 0.24); paw.add(pw);
  const pad = new THREE.Mesh(SMALL, FE_MAT.pink); pad.scale.set(0.13, 0.13, 0.05); pad.position.set(0, 0.05, 0.22); paw.add(pad);
  const shard = addOutline(new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 6), RS_MAT.bar), 1.15); shard.position.set(0, 0.08, 0.3); shard.rotation.x = Math.PI/2; paw.add(shard);
  const other = addOutline(new THREE.Mesh(SMALL, FE_MAT.white), 1.08); other.scale.set(0.22, 0.28, 0.22); other.position.set(-0.62, 0.95, 0.25); inner.add(other);
  g.userData = {inner, head, brows, paw, shard, mouth, smile, other};
  return g;
}
function feBrows(mood){   // 'mad' — брови домиком вниз, 'hm' — почти ровно, 'sad' — вверх, 'ok' — улыбается
  const U = FEW.bear.userData, b = U.brows, a = mood === 'mad' ? 0.45 : mood === 'hm' ? 0.12 : mood === 'sad' ? -0.45 : 0;
  b[0].rotation.z = -a; b[1].rotation.z = a;
  b.forEach(o => o.visible = mood !== 'ok');
  U.smile.visible = mood === 'ok';
}
/* облачко над медведем: лицо и сколько ещё надо (сделанное — ярко, остальное — бледно); рисуем, только когда поменялось */
function feSignMake(){
  const c = document.createElement('canvas'); c.width = 320; c.height = 256;
  const t = new THREE.CanvasTexture(c), sp = new THREE.Sprite(new THREE.SpriteMaterial({map:t, transparent:true, depthWrite:false}));
  sp.scale.set(2.5, 2, 1); sp.visible = false; sp.renderOrder = 5; feRoot.add(sp);
  return {sp, c, t, key:''};
}
function feSignDraw(face, list){   // list — [[значок, сделано], …]
  const S = FEW.sign, key = face + list.map(l => l[0] + (l[1] ? 1 : 0)).join(''); if(S.key === key) return;
  S.key = key; S.pop = now;
  const g = S.c.getContext('2d'), F = '"Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
  g.clearRect(0, 0, 320, 256); g.fillStyle = '#FFFDF8'; g.strokeStyle = '#3B3A4A'; g.lineWidth = 8; g.lineJoin = 'round';
  g.beginPath(); g.moveTo(46, 8); g.lineTo(274, 8); g.quadraticCurveTo(312, 8, 312, 46); g.lineTo(312, 174); g.quadraticCurveTo(312, 212, 274, 212);
  g.lineTo(182, 212); g.lineTo(160, 246); g.lineTo(138, 212); g.lineTo(46, 212); g.quadraticCurveTo(8, 212, 8, 174); g.lineTo(8, 46); g.quadraticCurveTo(8, 8, 46, 8);
  g.fill(); g.stroke(); g.fillStyle = '#3B3A4A'; g.textAlign = 'center'; g.textBaseline = 'middle';
  const n = list.length, two = n > 6, row = two ? n/2 : n, w = Math.min(62, 280/Math.max(1, row));   // длинное — в два ряда
  g.font = `${n ? two ? 72 : 92 : 130}px ${F}`; g.fillText(face, 160, n ? two ? 54 : 68 : 118);
  g.font = `${Math.round(w*0.78)}px ${F}`;
  list.forEach((l, i) => { g.globalAlpha = l[1] ? 1 : 0.28; g.fillText(l[0], 160 + (i % row - (row - 1)/2)*w, two ? 122 + Math.floor(i/row)*56 : 164); });
  g.globalAlpha = 1; S.t.needsUpdate = true;
}
const feSlice = () => {   // кусочек торта
  const g = new THREE.Group();
  const a = addOutline(new THREE.Mesh(FE_SLICE, FE_MAT.cake), 1.1); g.add(a);
  const b = new THREE.Mesh(FE_SLICE, FE_MAT.icing); b.scale.y = 0.45; b.position.y = 0.13; g.add(b);
  const c = new THREE.Mesh(SMALL, FE_MAT.berry); c.scale.setScalar(0.06); c.position.set(0, 0.22, 0.14); g.add(c);
  return g;
};
const FE_SLICE = new THREE.CylinderGeometry(0.3, 0.3, 0.2, 6, 1, false, -0.45, 0.9);
function feBuild(){
  if(feBuilt) return; feBuilt = true;
  const F = FE, R = rsRand(29);
  // даль: море, льдинки, праздничный флажок
  const sea = new THREE.Mesh(new THREE.PlaneGeometry(240, 60), toon(0x6FC0DF)); sea.position.copy(rsAt(30, RS_WS - 30, -6)); feRoot.add(sea);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(240, 80), toon(0x8FD0EA)); far.rotation.x = -Math.PI/2; far.position.copy(rsAt(30, RS_WS - 0.02, -46)); feRoot.add(far);
  for(const [x, z, s] of [[-5, -28, 2], [9, -34, 2.8], [24, -27, 2.2], [38, -36, 3], [52, -29, 2.4], [68, -33, 2.8]]){
    const b = addOutline(new THREE.Mesh(new THREE.ConeGeometry(s, s*1.3, 6), toon(0xF3FAFD)), 1.03); b.position.copy(rsAt(x, s*0.4, z)); feRoot.add(b);
  }
  for(const g of F.ground){ feBox(g[0], g[1], g[2], g[3], RS_MAT.ice); feBox(g[0] + 0.02, g[1] - 0.02, g[3] - 0.02, g[3] + 0.1, RS_MAT.snow, 1.14); }
  for(const w of F.walls) feBox(w[0], w[1], w[2], w[3], w[3] <= 3 && w[2] >= 0 ? RS_MAT.snow : RS_MAT.cliff);
  const sh = F.shelf; feBox(sh[0], sh[1], sh[2], sh[3], RS_MAT.ice); feBox(sh[0] + 0.02, sh[1] - 0.02, sh[3] - 0.02, sh[3] + 0.1, RS_MAT.snow, 1.14);
  feBox(sh[0] + 0.8, sh[0] + 1.1, 0, sh[2], RS_MAT.wood, 0.14);   // столбик под полкой
  // вода в трещине
  const [wx0, wx1] = F.water, wm = new THREE.Mesh(new THREE.BoxGeometry(wx1 - wx0, RS_WS + 3.2, 2.4), RS_WATER);
  wm.position.copy(rsAt((wx0 + wx1)/2, (RS_WS - 3.2)/2)); wm.renderOrder = 2; feRoot.add(wm);
  // подъёмный мост: доска на петле у того берега
  const hinge = new THREE.Group(); hinge.position.copy(rsAt(F.bridge.x1, 0, 0)); feRoot.add(hinge);
  const plank = addOutline(new THREE.Mesh(new THREE.BoxGeometry(F.bridge.x1 - F.bridge.x0, 0.22, 1.6), RS_MAT.wood), 1.03); plank.position.x = -(F.bridge.x1 - F.bridge.x0)/2; hinge.add(plank);
  FEW.bridge = {hinge, k:0, s:{...F.bridge, k:'bridge'}};
  FEW.levers = [rsLeverObj(F.lever, feRoot)];
  // шарики
  FEW.balloons = F.balloons.map(b => { const o = feBalloon(b.c); feRoot.add(o); return {...b, o, got:false}; });
  // санки с тортом
  const sled = new THREE.Group(); feRoot.add(sled);
  const base = addOutline(new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.14, 0.9), FE_MAT.sled), 1.05); base.position.y = 0.2; sled.add(base);
  for(const z of [-0.36, 0.36]){ const r = addOutline(new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.05, 0.06), RS_MAT.wood), 1.1); r.position.set(0.05, 0.04, z); sled.add(r); }
  const cake = feCake(); cake.position.y = 0.28; sled.add(cake);
  const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 1, 5), inkMat); rope.rotation.z = Math.PI/2; feRoot.add(rope);
  FEW.sled = {o:sled, cake, rope, x:F.sled.x, by:null, park:false};
  // гирлянда: два столбика и фонарики — лежат на льду, повесят — загорятся
  for(const x of F.posts){ feBox(x - 0.08, x + 0.08, 0, 2.7, RS_MAT.wood, 0.1); const t = addOutline(new THREE.Mesh(SMALL, RS_MAT.lever), 1.1); t.scale.setScalar(0.13); t.position.copy(rsAt(x, 2.78, 0)); feRoot.add(t); }
  const cols = [0xFF9BB8, 0xFFD66B, 0x9BD6F5, 0x9BE3B5];
  FEW.lamps = [];
  for(let i = 0; i < 11; i++){
    const o = addOutline(new THREE.Mesh(SMALL, toon(cols[i % 4])), 1.1); o.scale.set(0.13, 0.17, 0.13); feRoot.add(o);
    const gl = glow(cols[i % 4], 0.8); gl.visible = false; o.add(gl);
    FEW.lamps.push({o, gl, k:i/10});
  }
  FEW.garland = {k:0, hung:false, t:0};
  // праздничная полянка: стол, флажки на верёвке, гости
  const tb = new THREE.Group(); tb.position.copy(rsAt(F.table, 0, -0.7)); feRoot.add(tb);
  const top = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.7, 0.7, 0.1, 24), toon(0xFFFDF8)), 1.05); top.position.y = 0.62; tb.add(top);
  const leg = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.14, 0.6, 10), RS_MAT.wood), 1.1); leg.position.y = 0.3; tb.add(leg);
  FEW.tableTop = 0.67;
  for(let x = 49; x < 63.5; x += 0.7){ const f = new THREE.Mesh(new THREE.CircleGeometry(0.18, 3), new THREE.MeshBasicMaterial({color:cols[Math.floor(x*1.43) % 4], side:THREE.DoubleSide})); f.position.copy(rsAt(x, 3.6 - Math.sin((x - 49)/14.5*Math.PI)*0.4, -2.2)); f.rotation.z = -Math.PI/2; feRoot.add(f); }
  // тени снежков-дуг
  FEW.balls = []; FEW.ballId = 0;
  FEW.bear = feBearMake(); feRoot.add(FEW.bear);
  FEW.sign = feSignMake();
  // кусочки торта на столе (остались, когда медведь утащил торт) и такт занозы: кольцо сжимается к лапе
  FEW.slices = Array.from({length:6}, (_, i) => { const o = feSlice(); o.position.copy(rsAt(FE.table - 0.4 + (i % 3)*0.4, FEW.tableTop + 0.12, -0.85 + Math.floor(i/3)*0.32)); o.visible = false; feRoot.add(o); return o; });
  FEW.fly = [];
  const ring = (r, w, c, o) => { const m = new THREE.Mesh(new THREE.RingGeometry(r - w, r, 40), new THREE.MeshBasicMaterial({color:c, transparent:true, opacity:o, depthTest:false, depthWrite:false, side:THREE.DoubleSide})); m.renderOrder = 6; m.visible = false; m.position.z = 0.55; FEW.bear.userData.paw.add(m); return m; };
  FEW.aim = ring(0.5, 0.07, 0x2F9E72, 0.95); FEW.ring = ring(0.5, 0.06, 0xD9527E, 0.95);
  RS_LVS.fest.pearlO = rsPearlsBuild(RS_LVS.fest);
}
function feReset(){
  const W = FEW;
  W.bridge.k = 0; W.levers[0].on = false; W.levers[0].arm.rotation.z = 0.7;
  for(const b of W.balloons){ b.got = false; b.o.visible = true; b.o.position.copy(rsAt(b.x, b.y)); b.o.scale.setScalar(1); }
  Object.assign(W.sled, {x:FE.sled.x, by:null, park:false, sent:0, t:0}); W.sled.cake.position.set(0, 0.28, 0); W.sled.o.add(W.sled.cake);
  Object.assign(W.garland, {k:0, hung:false, t:0});
  for(const l of W.lamps) l.gl.visible = false;
  for(const b of W.balls){ feRoot.remove(b.o); if(b.sh) feRoot.remove(b.sh); }
  W.balls.length = 0;
  const U = W.bear.userData;
  W.bear.visible = false; W.sign.sp.visible = false; W.sign.key = ''; U.shard.visible = true; U.shard.position.set(0, 0.08, 0.3); U.shard.rotation.z = 0;
  U.paw.position.y = 1.05; U.inner.rotation.z = 0; U.inner.scale.set(1, 1, 1); U.mouth.visible = false; W.aim.visible = W.ring.visible = false; feBrows('mad');
  for(const f of W.fly) feRoot.remove(f.o); W.fly.length = 0;
  for(const o of W.slices) o.visible = false;
  for(const b of W.balloons){ b.toy = ''; b.by = null; }
  Object.assign(W, {phase:'prep', round:0, pulls:0, rollT:1.6, arcT:2.6, fed:0, note:0, noteT:0, mouthT:0, chewT:0, gigT:0, hopT:0, beat0:0, beatN:-1, miss:0, busyT:0});
  feSync();
}
function feSync(){
  const B = FEW.bridge; B.hinge.rotation.z = -(1 - B.k)*Math.PI/2*0.96;   // поднят — стоит торчком у того берега
  const S = FEW.sled;
  S.o.position.copy(rsAt(S.x, 0, 0.35));
  const G = FEW.garland, [a, b] = FE.posts;
  for(const l of FEW.lamps){
    const x = a + (b - a)*l.k, hang = 2.55 - Math.sin(l.k*Math.PI)*0.55, low = 0.14 + Math.sin(l.k*Math.PI*5)*0.03;
    l.o.position.copy(rsAt(x, low + (hang - low)*G.k, G.k > 0.5 ? 0 : 0.5));
  }
}

/* ---------- мир ---------- */
const feNear = (p, x, r = 0.8) => p && !p.gone && !p.bub && Math.abs(p.x - x) < r && p.y < 0.3 && (p.kind === 'net' ? p.ng : !p.air);
function feWorld(dt){
  const W = FEW, S = W.sled;
  W.bridge.k = Math.min(W.levers[0].on ? 1 : 0, W.bridge.k + dt*1.2);
  // шарики: качаются; коснулся — полетел на праздник
  W.balloons.forEach((b, i) => {
    if(b.got) return;
    b.o.position.copy(rsAt(b.x + Math.sin(now*1.3 + i)*0.08, b.y + Math.sin(now*2 + i*2)*0.08, 0.2));
    if(Q.st !== 'go') return;
    for(const p of [Q.me, Q.pal]) if(p && rsLocal(p) && !p.gone && !p.bub && Math.abs(p.x - b.x) < RS_HW + 0.3 && b.y > p.y - 0.3 && b.y < p.y + RS_H + 0.2){ feBal(i); break; }
  });
  // санки: едут за Силачом на верёвке; мост поднят — дальше трещины не проедут
  if(S.by && !S.park){
    const p = S.by, want = p.x - 1.35;
    if(rsLocal(p)){
      const lim = W.bridge.k > 0.95 ? 99 : FE.sled.stop;
      if(want > S.x) S.x = Math.min(want, lim);
      if(p.x - S.x > 4.2 || p.bub){ feSledOff(p); }
      else if(S.x >= FE.sled.park) feSledPark();
      if(Q.mode === 'net' && Math.abs(S.x - (S.sent || 0)) > 0.01 && (S.t -= dt) <= 0){ S.t = 0.08; S.sent = S.x; netSend({t:'qsled', x:+S.x.toFixed(2)}); }
    }
    const rx = S.x + 0.7, dx = p.x - 0.3 - rx; W.sled.rope.visible = S.by && dx > 0.1;
    W.sled.rope.scale.y = Math.max(0.01, dx); W.sled.rope.position.copy(rsAt(rx + dx/2, 0.35, 0.35));
  } else W.sled.rope.visible = false;
  // гирлянда: держат оба конца — повисла
  const G = W.garland;
  if(!G.hung){
    const held = FE.posts.map(x => rsBoth().some(s => s.hold && feNear(s, x)));
    G.t = held[0] && held[1] ? G.t + dt : 0;
    if(G.t > 0.4) feGarland();
  } else if(G.k < 1) G.k = Math.min(1, G.k + dt*1.6);
  if(G.hung) for(const l of W.lamps) l.gl.material.opacity = 0.7 + Math.sin(now*4 + l.k*9)*0.3;
  // всё готово — праздник (и медведь)
  if(W.phase === 'prep' && Q.st === 'go' && W.balloons.every(b => b.got) && S.park && G.hung){
    // праздник (и медведь) — только когда ты дошла до стола, а не пока бегаешь за последним шариком (отзыв папы 01.10)
    const come = (Q.mode === 'net' ? rsBoth() : [Q.me]).every(s => s.bub || s.x > FE_COME);
    if(come) feParty();
    else if(!Q.said.has('feCome')){ Q.said.add('feCome'); mgHint(L('Всё собрали! Беги на праздник ➡️', 'All gathered! Run to the party ➡️')); Q.hintT = now + 5; }
  }
  if(W.phase === 'bear' || W.phase === 'pull' || W.phase === 'done') feBearStep(dt);
  feBalls(dt);
  feSync();
}
function feSolids(out){ if(FEW.bridge.k > 0.95) out.push(FEW.bridge.s); }
function feBal(i, remote){
  const b = FEW.balloons[i]; if(!b || b.got) return;
  b.got = true; sfx.pop(); sfx.coin();
  if(!remote && Q.mode === 'net') netSend({t:'qfbal', i});
  const n = FEW.balloons.filter(o => o.got).length;
  floatText(`🎈 ${n}/3`, rsAt(b.x, b.y + 0.7), '#D9527E');
  burst(TEX.star, rsAt(b.x, b.y), 8, 1.4, 0.22);
  const from = b.o.position.clone(), to = rsAt(FE.table - 1.6 + i*0.5, 3.1 + i*0.25, -0.9);
  tween(1.8, k => { b.o.position.lerpVectors(from, to, k); b.o.position.y += Math.sin(k*Math.PI)*2; }, ease.io);
  if(Q) Q.hintT = 0;
}
function feSledOn(p, remote){
  const S = FEW.sled; if(S.park || S.by === p) return;
  if(p.role !== 'strong'){ if(p === Q.me && now - (Q.heavyT || 0) > 2){ Q.heavyT = now; floatText(L('Тяжело! Это для Силача 💪', 'Too heavy! That\'s for the strong one 💪'), rsAt(p.x, p.y + 1.4)); } return; }
  S.by = p; sfx.tick();
  floatText(L('Поехали! 🛷', 'Off we go! 🛷'), rsAt(p.x, p.y + 1.4), '#2F9E72');
  if(!remote && Q.mode === 'net') netSend({t:'qsled', on:1});
  if(p === Q.me) Q.hintT = 0;
}
function feSledOff(p){
  const S = FEW.sled; S.by = null;
  if(p === Q.me || p.kind === 'ai') floatText(L('Ой, верёвка выскользнула!', 'Oops, the rope slipped!'), rsAt(p.x, p.y + 1.4), '#6B6A7E');
  if(Q.mode === 'net') netSend({t:'qsled', on:0, x:+S.x.toFixed(2)});
}
function feSledPark(remote){
  const S = FEW.sled; if(S.park) return;
  S.park = true; S.by = null; sfx.good();
  if(!remote && Q.mode === 'net') netSend({t:'qsled', park:1});
  floatText(L('Торт приехал! 🎂', 'The cake is here! 🎂'), rsAt(S.x, 1.6), '#D9527E');
  // торт — на стол
  const c = S.cake, from = c.getWorldPosition(new V3()), to = rsAt(FE.table, FEW.tableTop, -0.7);
  feRoot.attach(c);
  tween(0.9, k => { c.position.lerpVectors(feRoot.worldToLocal(from.clone()), feRoot.worldToLocal(to.clone()), k); c.position.y += Math.sin(k*Math.PI)*0.8; }, ease.io);
  if(Q) Q.hintT = 0;
}
function feGarland(remote){
  const G = FEW.garland; if(G.hung) return;
  G.hung = true; sfx.good(); sfx.sparkle();
  if(!remote && Q.mode === 'net') netSend({t:'qgar'});
  for(const s of rsBoth()) s.hold = false;
  for(const l of FEW.lamps) l.gl.visible = true;
  floatText(L('Гирлянда горит! 🏮', 'The garland is lit! 🏮'), rsAt((FE.posts[0] + FE.posts[1])/2, 3.2), '#D9527E');
  if(Q) Q.hintT = 0;
}

/* ---------- праздник и медведь ---------- */
async function feParty(){
  const W = FEW; if(W.phase !== 'prep') return;
  W.phase = 'party'; Q.hintT = 0;
  for(const g of Q.feGuests) g.hop = now + 2;
  floatText(L('Ура! Спасибо, спасатели!', 'Hooray! Thank you, rescuers!'), rsAt(56, 2.8), '#D9527E'); sfx.hug();
  await wait(2.2); if(!Q || W.phase !== 'party') return;
  // с сугроба прыгает медведь и хватает торт
  const B = W.bear; B.visible = true; feBrows('mad'); sfx.gloom();
  await tween(0.9, k => { B.position.copy(rsAt(67 - (67 - 58.8)*k, Math.sin(k*Math.PI)*2.5, 0)); }, t => t);
  if(!Q) return;
  sfx.thud(); burst(TEX.puff, rsAt(58.8, 0.2, 0.5), 14, 2, 0.45);
  floatText(L('Р-р-р! Торт мой!', 'Grrr! The cake is mine!'), rsAt(58.8, 3.4), '#3B3A4A');
  for(const g of Q.feGuests){ g.tz = -2.6; g.tx = 49.5 + (g.tx - 49.5)*0.25; g.scare = true; }
  for(let i = 0; i < feNeed('eat'); i++) W.slices[i].visible = true;   // от торта отвалились кусочки — ими и угостим
  // а шарики от его прыжка сдуло пониже — теперь их можно достать
  for(const b of W.balloons) b.toy = 'free';
  const c = FEW.sled.cake, from = c.position.clone();
  await tween(0.6, k => { c.position.lerpVectors(from, feRoot.worldToLocal(rsAt(63.2, 0, 0)), k); c.position.y += Math.sin(k*Math.PI)*1.2; }, ease.io);
  if(!Q) return;
  W.phase = 'bear'; W.round = 0; W.bx = 58.8; W.bTo = FE.rounds[0]; W.rollT = 1.6; W.arcT = 2.6; W.busyT = now;
  Q.hintT = 0;
}
// медведь: 🎈 сердится и кидает снежки → 🍰 голодный → 🎵 грустный, слушает → ✋ плачет, лапа с занозой → друг. Шаги считает хозяин
const feFace = () => { const W = FEW; return W.phase === 'done' ? '🥰' : W.phase === 'pull' ? (W.pulls ? '🥺' : '😢') : [feToys() ? '😮' : '😠', W.fed ? '😋' : '🤨', W.note > 3 ? '😌' : '🙁'][Math.min(2, W.round)]; };
const feToys = () => FEW.balloons.filter(b => b.toy === 'bear').length;
function feBearStep(dt){
  const W = FEW, B = W.bear, U = B.userData, host = Q.mode !== 'net' || net.host, go = Q.st === 'go';
  W.bx += (W.bTo - W.bx)*Math.min(1, dt*3);
  const hop = W.hopT > now ? Math.abs(Math.sin((W.hopT - now)*9))*0.25 : 0;
  B.position.copy(rsAt(W.bx, hop, 0));
  B.rotation.y += ((W.phase === 'bear' ? -0.75 : -0.35) - B.rotation.y)*Math.min(1, dt*4);
  const inner = U.inner, gig = W.gigT > now ? Math.sin(now*28)*0.05 : 0;   // хихикает — трясётся
  feToyStep(dt); feFlyStep(dt);
  // облачко: лицо и чего хочет
  const n = (ic, k, need) => Array.from({length:need}, (_, i) => [ic, i < k]);
  feSignDraw(feFace(), W.phase === 'done' ? [] : W.phase === 'pull' ? n('✋', W.pulls, feNeed('pull')) : W.round === 0 ? n('🎈', feToys(), feNeed('toy')) : W.round === 1 ? n('🍰', W.fed, feNeed('eat')) : n('🎵', W.note, FE_SONG.length));
  const S = W.sign, pop = 1 + Math.max(0, 0.25 - (now - (S.pop || 0)))*0.8;
  S.sp.visible = W.phase !== 'done' || go || now - W.busyT < 0.9; S.sp.scale.set(2.5*pop, 2*pop, 1); S.sp.position.copy(rsAt(W.bx - 0.35, 3.75 + hop, 0.6));
  let mouth = 0;
  if(W.phase === 'bear'){
    inner.scale.y = 1 + Math.sin(now*3)*0.02;
    inner.rotation.z = gig || (W.round === 0 && !feToys() ? Math.sin(now*34)*0.012 : W.round === 2 ? Math.sin(now*1.8)*0.02*(1 + W.note) : 0);   // злится — дрожит; под песенку — качается
    if(W.round === 1){
      const T = FE_MOUTH.open + FE_MOUTH.shut; W.mouthT += dt;
      if(W.mouthT > T) W.mouthT -= T;
      if(feMouth() || W.fly.length) mouth = 1;
    } else if(W.round === 2 && now - W.noteT < 0.35) mouth = 0.6;   // подпевает
    if(go){
      if(host && W.round === 0){
        const calm = 1 + feToys()*0.5;   // с каждым шариком кидает реже
        if((W.rollT -= dt) <= 0){ W.rollT = FE_BALL.roll*calm*(0.8 + Math.random()*0.4); feThrow('roll'); }
        if((W.arcT -= dt) <= 0){ W.arcT = FE_BALL.arc*calm*(0.8 + Math.random()*0.4); feThrow('arc'); }
      }
      const full = W.round === 0 ? feToys() >= feNeed('toy') : W.round === 1 ? W.fed >= feNeed('eat') : W.note >= FE_SONG.length;
      if(host && full && now - W.busyT > 0.7){ feRound(W.round + 1); if(Q.mode === 'net') netSend({t:'qbear', r:W.round}); }
    }
  } else if(W.phase === 'pull'){   // плачет, лапа с занозой вперёд; кольцо сжимается в такт
    if(go && W.pulls >= feNeed('pull')){ feOut(); return; }   // напарник ушёл — надо меньше, а уже сделано
    inner.rotation.z = gig || Math.sin(now*6)*0.03;
    U.paw.position.y = 1.35 + Math.sin(now*5)*0.02;
    U.shard.position.z = 0.3 + W.pulls/feNeed('pull')*0.3;
    const b = Math.floor((now - W.beat0)/FE_BEAT.t), k = (now - W.beat0)/FE_BEAT.t - b, off = Math.min(k, 1 - k)*FE_BEAT.t, hit = off < feWin();
    W.aim.visible = W.ring.visible = go;
    W.ring.scale.setScalar(1 + (1 - k)*1.7); W.aim.scale.setScalar(hit ? 1.12 : 1); W.aim.material.opacity = hit ? 1 : 0.45;
    if(b !== W.beatN){ W.beatN = b; if(go) marimba(pn(b % 2 ? 2 : 0), {vol:0.05, d:0.2}); }
    if(now > (W.cryT || 0)){ W.cryT = now + 6; floatText(L('У-у-у… лапка болит…', 'Boo-hoo… my paw hurts…'), rsAt(W.bx - 1.9, 2.5, 0.7), '#6B6A7E'); }
  } else { inner.rotation.z = gig; inner.scale.y = 1; W.aim.visible = W.ring.visible = false; }
  U.mouth.visible = mouth > 0 && !(W.chewT > now); U.mouth.scale.setScalar(mouth || 1);
  if(W.chewT > now) inner.scale.y = 1 + Math.sin(now*22)*0.03;   // жуёт
  // давно ничего не выходит — напомним, что делать
  if(go && now - W.busyT > 9){ W.busyT = now; rsHintNow(true); }
}
const feMouth = () => FEW.mouthT < FE_MOUTH.open;
const feWin = () => Math.min(FE_BEAT.max, FE_BEAT.ok + FEW.miss*FE_BEAT.more);
const feBusy = () => { FEW.busyT = now; };
function feBallsClear(){ const W = FEW; for(const b of W.balls){ feRoot.remove(b.o); if(b.sh) feRoot.remove(b.sh); } W.balls.length = 0; }
function feRound(r){
  const W = FEW; if(r <= W.round || W.phase !== 'bear') return;
  W.round = r; feBusy(); feBallsClear(); Q.hintT = 0;
  W.gigT = 0; W.mouthT = 0;
  if(r < FE.rounds.length){   // стесняется и пятится — но уже не рычит
    W.bTo = FE.rounds[r]; W.hopT = now + 0.7; sfx.purr();
    feBrows(r === 1 ? 'hm' : 'sad');
    floatText([L('Шарики! Мне?.. А ещё я голодный…', 'Balloons! For me?.. And I\'m hungry…'), L('Ням! Вкусно… А лапке грустно…', 'Yum! Tasty… But my paw is sad…')][r - 1], rsAt(W.bx - 1.9, 2.5, 0.7), '#D9527E');
    burst(TEX.heart, rsAt(W.bx, 2.3, 0.6), 6, 1.6, 0.26);
    if(r === 1) for(const b of W.balloons) if(b.toy !== 'bear') feToyFree(b);   // лишний шарик — обратно в воздух
    if(r === 2) for(const o of W.slices) o.visible = false;
    return;
  }
  // песенка успокоила: садится, плачет и сам показывает лапу
  W.phase = 'pull'; W.pulls = 0; W.miss = 0; W.beat0 = now; W.beatN = -1; W.cryT = now + 2.5; feBrows('sad');
  sfx.mama(); burst(TEX.puff, rsAt(W.bx, 0.3, 0.5), 8, 1.4, 0.36);
  floatText(L('Ай… у меня тут заноза…', 'Ouch… I have a splinter here…'), rsAt(W.bx - 1.9, 2.5, 0.7), '#6B6A7E');
}

/* ---------- 🎈 шарики медведю ---------- */
function feToyFree(b){ b.toy = 'free'; b.by = null; }
function feToyOf(p){ return FEW.balloons.find(b => b.toy === 'held' && b.by === p); }
function feToyTake(p, b, remote){
  if(!b || b.toy === 'bear' || (b.toy === 'held' && !(remote && !net.host))) return;   // схватили оба сразу — прав хозяин
  if(remote){ const mine = feToyOf(p); if(mine) feToyFree(mine); }
  b.toy = 'held'; b.by = p; feBusy(); sfx.pop();
  floatText(L('Есть! 🎈', 'Got it! 🎈'), rsAt(p.x, p.y + 1.5, 0.4), '#D9527E');
  if(!remote && Q.mode === 'net') netSend({t:'qfet', i:FEW.balloons.indexOf(b), k:'take'});
}
function feToyGive(p, remote){
  const b = feToyOf(p), W = FEW; if(!b) return;
  b.toy = 'bear'; b.by = null; p.gave = (p.gave || 0) + 1; feBusy();
  W.gigT = now + 0.6; W.hopT = now + 0.4; feBrows('hm'); sfx.giggle();
  burst(TEX.star, rsAt(W.bx - 0.4, 2.2, 0.7), 8, 1.6, 0.24);
  floatText([L('Р-р… ой! Шарик?', 'Grr… oh! A balloon?'), L('Хи-хи! Ещё!', 'Hee-hee! More!'), L('Какие красивые!', 'So pretty!')][Math.min(2, feToys() - 1)], rsAt(W.bx - 1.9, 2.5, 0.7), '#D9527E');
  if(!remote && Q.mode === 'net') netSend({t:'qfet', i:W.balloons.indexOf(b), k:'give'});
}
function feToyLost(p, remote){
  const b = feToyOf(p); if(!b) return;
  feToyFree(b);
  if(!remote && Q.mode === 'net') netSend({t:'qfet', i:FEW.balloons.indexOf(b), k:'lost'});
}
function feToyStep(dt){
  const W = FEW, k = Math.min(1, dt*6); let nB = 0;
  W.balloons.forEach((b, i) => {
    if(!b.toy) return;
    const t = FE.toys[i]; let x = t.x + Math.sin(now*1.3 + i)*0.08, y = t.y + 0.35 + Math.sin(now*2 + i*2)*0.07, z = 0.2;
    if(b.toy === 'held'){ if(!b.by || b.by.gone){ feToyFree(b); return; } x = b.by.x - b.by.face*0.25; y = b.by.y + 1.85; z = 0.1; }
    if(b.toy === 'bear'){ x = W.bx + 1.05 + nB*0.32; y = 2.5 + (nB % 2)*0.35 + Math.sin(now*2 + i)*0.05; z = -0.4; nB++; }
    b.o.position.lerp(rsAt(x, y, z), k);
    if(b.toy !== 'free' || W.phase !== 'bear' || W.round !== 0 || Q.st !== 'go') return;
    for(const p of [Q.me, Q.pal]) if(p && rsLocal(p) && !p.gone && !p.bub && !(p.inv > 0) && !feToyOf(p) && Math.abs(p.x - t.x) < 0.75 && p.y + RS_H + 0.35 > t.y && (p.kind !== 'ai' || p.aiToy === i)){ feToyTake(p, b); break; }
  });
}
function feSnow(p){   // снежок попал: «пуф!», отскочила, шарик улетел на своё место — и сразу играем дальше
  if(p.inv > 0) return;
  p.inv = 1.3; p.vx = -4.5; p.vy = 4; p.air = true; p.hold = false;
  sfx.plop(); burst(TEX.puff, rsAt(p.x, p.y + 0.8, 0.4), 14, 2, 0.42);
  floatText(feToyOf(p) && p.kind !== 'ai' ? L('Пуф! Шарик, стой!', 'Poof! Balloon, wait!') : L('Пуф! Щекотно!', 'Poof! That tickles!'), rsAt(p.x, p.y + 1.5, 0.4), '#3E8DB8');
  if(p.kind !== 'ai') feToyLost(p);   // Пинг свой держит крепко — ждать его не надо
}

/* ---------- 🍰 кусочки ---------- */
function feFeed(p, hit, remote){
  const W = FEW; if(W.phase !== 'bear' || W.round !== 1) return;
  if(!remote){
    if(now - (p.fedT || 0) < 0.45 || W.fed + W.fly.filter(f => f.hit).length >= feNeed('eat')) return;
    p.fedT = now; p.face = 1; hit = feMouth() || W.fly.some(f => f.hit);
    if(Q.mode === 'net') netSend({t:'qfeat', h:hit ? 1 : 0});
  }
  const o = feSlice(); feRoot.add(o); sfx.whoosh();
  W.fly.push({o, hit, p, k:0, x0:p.x + 0.3, y0:p.y + 0.9});
}
function feFlyStep(dt){
  const W = FEW;
  for(let i = W.fly.length - 1; i >= 0; i--){
    const f = W.fly[i], tx = W.bx - 0.45, ty = f.hit ? 1.7 : 1.95;
    f.k = Math.min(1, f.k + dt*2.2);
    f.o.position.copy(rsAt(f.x0 + (tx - f.x0)*f.k, f.y0 + (ty - f.y0)*f.k + Math.sin(f.k*Math.PI)*1.2, 0.6*f.k)); f.o.rotation.z -= dt*7;
    if(f.k < 1) continue;
    feRoot.remove(f.o); W.fly.splice(i, 1); feBusy();
    if(f.hit){
      W.fed++; f.p.fed = (f.p.fed || 0) + 1; W.chewT = now + 0.5; sfx.chomp();
      if(W.slices[feNeed('eat') - W.fed]) W.slices[feNeed('eat') - W.fed].visible = false;
      burst(TEX.heart, rsAt(tx, ty, 0.9), 5, 1.3, 0.24);
      floatText(W.fed === 1 ? L('Ам! Вкусно!', 'Yum! Tasty!') : L('Ням!', 'Nom!'), rsAt(W.bx - 1.9, 2.5, 0.7), '#D9527E');
    } else {
      W.gigT = now + 0.7; sfx.boing(); burst(TEX.puff, rsAt(tx, ty, 0.9), 10, 1.5, 0.34);
      floatText(L('Шлёп! Прямо в нос! Хи-хи', 'Splat! Right on the nose! Hee-hee'), rsAt(W.bx - 1.9, 2.5, 0.7), '#3E8DB8');
    }
  }
}

/* ---------- 🎵 песенка по ролям ---------- */
const feTurn = p => { const t = FE_SONG[FEW.note]; return !!t && (Q.mode === 'solo' || t[0] === p.role); };
function feSing(p, i, remote){
  const W = FEW; if(W.phase !== 'bear' || W.round !== 2 || !p) return;
  if(!remote){
    if(now - (p.singT || 0) < 0.22 || W.note >= FE_SONG.length) return;
    p.singT = now;
    if(!feTurn(p)){   // не её очередь — смешной «петух», песня не сбивается
      squeak(420, 900, 0.22, {vol:0.06}); W.gigT = now + 0.5;
      floatText(L('Кук-ка!.. Ой, не моя нота', 'Honk!.. Oops, not my note'), rsAt(p.x, p.y + 1.5, 0.4), '#6B6A7E');
      return;
    }
    i = W.note;
    if(Q.mode === 'net') netSend({t:'qfesong', i});
  }
  if(i < W.note || !FE_SONG[i]) return;
  const [role, n] = FE_SONG[i], hi = role === 'jump', f = pn(n + (hi ? 5 : 0));
  W.note = i + 1; W.noteT = now; feBusy();
  squeak(f, f*1.03, hi ? 0.32 : 0.42, {vol:0.07}); bell(f, {vol:0.04, d:0.6});
  p.m.flap = 1;
  floatText(hi ? '🎵' : '🎶', rsAt(p.x + 0.3, p.y + 1.4, 0.4), hi ? '#D9527E' : '#3E8DB8');
  for(let j = 0; j < 3; j++) emit(TEX.heart, rsAt(p.x + 0.4 + j*0.25, p.y + 1.1, 0.4), {v:new V3(2, 0.9, 0), life:0.8, size:0.22});
  if(W.note === 4) feBrows('ok');
}

function feThrow(k, remote, id, tx){
  const W = FEW;
  id = id || ++W.ballId;
  if(k === 'arc' && tx == null){   // целится в тюленя (чуть мимо), тень покажет куда
    const t = rsBoth().filter(s => !s.bub); const s = t[Math.floor(Math.random()*t.length)];
    tx = s ? s.x + (Math.random() - 0.5)*0.8 : W.bx - 4;
  }
  const o = addOutline(new THREE.Mesh(SMALL, FE_MAT.white), 1.08); o.scale.setScalar(FE_BALL.r*(k === 'arc' ? 1.5 : 1)); feRoot.add(o);
  const b = {id, k, o, x:W.bx - 0.9, y:k === 'arc' ? 2.2 : 0, t:0, x0:W.bx - 0.9, tx};
  if(k === 'arc'){ b.sh = new THREE.Mesh(new THREE.CircleGeometry(0.6, 20), FE_MAT.shadow); b.sh.rotation.x = -Math.PI/2; b.sh.position.copy(rsAt(tx, 0.03, 0.3)); feRoot.add(b.sh); }
  W.balls.push(b); sfx.whoosh();
  if(!remote && Q.mode === 'net') netSend({t:'qfeb', id, k, tx:tx != null ? +tx.toFixed(2) : null});
}
function feBallGone(i, send){
  const b = FEW.balls[i]; if(!b) return;
  burst(TEX.puff, rsAt(b.x, b.y + 0.3, 0.4), 8, 1.3, 0.34);
  feRoot.remove(b.o); if(b.sh) feRoot.remove(b.sh); FEW.balls.splice(i, 1);
  if(send && Q.mode === 'net') netSend({t:'qfebx', id:b.id});
}
function feBalls(dt){
  const W = FEW;
  for(let i = W.balls.length - 1; i >= 0; i--){
    const b = W.balls[i];
    let hit = false;
    if(b.k === 'roll'){
      b.x -= FE_BALL.v*dt; b.y = 0;
      b.o.position.copy(rsAt(b.x, FE_BALL.r, 0.1)); b.o.rotation.z += FE_BALL.v*dt/FE_BALL.r;
      hit = b.x < 48.5;
      for(const s of rsBoth()){
        if(hit || s.bub || Math.abs(s.x - b.x) > RS_HW + FE_BALL.r*0.8 || s.y > FE_BALL.r*2 - 0.05) continue;
        if(s.role === 'strong'){ hit = true; if(rsLocal(s)){ sfx.thud(); floatText(L('Бум! 💪', 'Boom! 💪'), rsAt(s.x, s.y + 1.4), '#3E8DB8'); } }
        else if(rsLocal(s) && s.inv <= 0){ hit = true; feSnow(s); }
      }
    } else {
      b.t += dt; const k = Math.min(1, b.t/FE_BALL.fly);
      b.x = b.x0 + (b.tx - b.x0)*k; b.y = 2.2*(1 - k) + Math.sin(k*Math.PI)*2.4;
      b.o.position.copy(rsAt(b.x, b.y + FE_BALL.r, 0.2));
      b.sh.scale.setScalar(0.4 + k*0.6); b.sh.material.opacity = 0.2 + k*0.25;
      if(k >= 1){
        hit = true; sfx.plop();
        for(const s of [Q.me, Q.pal]) if(s && rsLocal(s) && !s.gone && !s.bub && s.inv <= 0 && Math.abs(s.x - b.tx) < 0.75 && s.y < 1) feSnow(s);
      }
    }
    if(hit) feBallGone(i, b.k === 'roll');
  }
}
function fePull(p, remote){
  const W = FEW; if(W.phase !== 'pull' || W.pulls >= feNeed('pull')) return;
  if(!remote){
    const b = Math.round((now - W.beat0)/FE_BEAT.t), off = Math.abs(now - W.beat0 - b*FE_BEAT.t);
    if(p.beat === b) return;   // за один такт — один рывок
    if(off > feWin()){   // мимо такта: щекотно, а окно становится шире
      W.miss++; W.gigT = now + 0.5; feBusy(); sfx.giggle();
      floatText(L('Ой, щекотно! Жди кольцо', 'Hee, that tickles! Wait for the ring'), rsAt(W.bx - 1.9, 2.5, 0.7), '#3E8DB8');
      return;
    }
    p.beat = b;
    if(Q.mode === 'net') netSend({t:'qfep'});
  }
  W.pulls++; feBusy();
  sfx.good(); burst(TEX.star, rsAt(W.bx + 0.5, 1.5, 0.9), 8, 1.6, 0.24);
  p.vx = -2.5;
  if(Q.pal && Q.pal.kind === 'ai' && p === Q.me && Math.abs(Q.pal.x - W.bx) < 3) Q.pal.vx = -2.5;   // Пинг тянет вместе с тобой
  floatText([L('Раз!', 'Heave!'), L('И-и два!', 'Ho!')][W.pulls % 2 ? 0 : 1], rsAt(p.x, p.y + 1.5, 0.4), '#2F9E72');
  if(W.pulls >= feNeed('pull')) feOut(remote);
}
// концовка: торт едет на стол, а ты хлопаешь хлопушками (кнопка необязательная)
function rsActBtnFe(){ const b = Q.actB; if(!b) return; b.dataset.k = 'cheer'; b.textContent = '🎉'; b.setAttribute('aria-label', L('Хлопушка', 'Party popper')); b.hidden = false; }
function feCheer(p, remote){
  if(now - (p.cheerT || 0) < 0.22) return; p.cheerT = now;
  sfx.pop(); if(Math.random() < 0.4) sfx.sparkle();
  const x = p.x + 0.6 + Math.random()*1.6, y = 2 + Math.random()*0.9;
  burst(TEX.star, rsAt(x, y, 0.5), 8, 2.2, 0.26); burst(TEX.heart, rsAt(x, y, 0.5), 5, 1.8, 0.26);
  for(const g of Q.feGuests) if(!g.scare) g.hop = Math.max(g.hop, now + 0.5);
  if(!remote && Q.mode === 'net') netSend({t:'qfehey'});
}
async function feOut(remote){
  const W = FEW; if(W.phase !== 'pull') return;
  W.phase = 'done'; Q.cage = true; Q.st = 'end'; feBusy(); rsActBtnFe();
  if(!remote && Q.mode === 'net') netSend({t:'qfeout'});
  const B = W.bear, sh = B.userData.shard, from = sh.position.clone();
  sfx.pop(); sfx.good();
  tween(0.6, k => { sh.position.set(from.x, from.y + k*0.8, from.z + k*0.6); sh.rotation.z = k*4; }, ease.out).then(() => { sh.visible = false; });
  burst(TEX.star, rsAt(W.bx + 0.6, 1.6, 0.8), 14, 2, 0.26);
  mgHint(L('Заноза вышла! 💗', 'The splinter is out! 💗'));
  await wait(0.8); if(!Q) return;
  feBrows('ok'); B.userData.paw.position.y = 1.05;
  floatText(L('Ой, не болит!', 'Oh, it doesn\'t hurt!'), rsAt(W.bx, 3.4), '#D9527E');
  wait(0.9).then(() => { if(Q) floatText(L('Простите, что рычал…', 'Sorry I growled…'), rsAt(W.bx, 3), '#D9527E'); });
  burst(TEX.heart, rsAt(W.bx, 2.4), 12, 2, 0.3); sfx.purr();
  await wait(1.6); if(!Q) return;
  // медведь возвращает торт на стол, гости выходят
  const c = FEW.sled.cake, c0 = c.position.clone(), c1 = feRoot.worldToLocal(rsAt(FE.table, FEW.tableTop, -0.7));
  W.bTo = FE.table + 1.5;
  await tween(1.1, k => { c.position.lerpVectors(c0, c1, k); c.position.y += Math.sin(k*Math.PI)*1.4; }, ease.io);
  if(!Q) return;
  for(const g of Q.feGuests){ g.tz = g.z0; g.tx = g.x0; g.scare = false; g.hop = now + 3; }
  floatText(L('Медведь — тоже гость! 🐻‍❄️', 'The bear is a guest too! 🐻‍❄️'), rsAt(FE.table, 3.2), '#D9527E');
  sfx.hug();
  Q.photoX = FE.table - 0.6;
  for(const p of [Q.me, Q.pal]) if(p && rsLocal(p) && !p.gone){ p.auto = p.role === 'jump' ? FE.table - 1.6 : FE.table - 2.8; p.hold = false; if(p.bub) rsRevive(p); }
  for(let i = 0; i < 6; i++) wait(0.3*i).then(() => { if(Q) burst([TEX.star, TEX.heart][i % 2], rsAt(FE.table - 3 + i*1.2, 2.5 + Math.random(), 0.5), 12, 2.2, 0.3); });
  await wait(2); if(!Q) return;
  for(const p of [Q.me, Q.pal]) if(p && !p.gone){ p.m.flap = 1; setMood(p.m, 'happy'); }
  floatText(L('Спасибо, спасатели! 💗', 'Thank you, rescuers! 💗'), rsAt(FE.table, 3.8), '#D9527E');
  await wait(2.2); if(!Q) return;
  Q.end = 'win';
}

/* ---------- гости: все спасённые мамы и малыши ---------- */
function feSetup(){
  const G = [], add = (s, x, y = 0, z = -1.3) => { feRoot.add(s.root || s); G.push({s, x0:x, x, tx:x, z0:z, z, tz:z, y, hop:0, scare:false}); };
  const seal = (c, sc, scarf) => rsSealLook({c}, scarf, sc);
  const peng = (c, sc, col) => { const s = makePenguin({name:'', f:true, color:c}); setScarf(s, col, 'dots'); s.scarf.visible = true; s.scarf.scale.setScalar(1); s.root.scale.setScalar(sc); return s; };
  add(seal(0xB0BBCB, 0.5, '#FF7A9C'), 51.6); add(seal(0xB0BBCB, 0.28, '#FF7A9C'), 52.6, 0, -0.8);   // из Бухты
  add(peng(0x46557A, RS_SC*1.2, '#FFB547'), 58.6); add(peng(0x5C6FA6, RS_SC*0.62, '#FF7A9C'), 59.4, 0, -0.8);   // Пипа и мама
  add(seal(0xE3E9F2, 0.5, '#FFD66B'), 61.2); add(seal(0xFFFFFF, 0.28, '#FFD66B'), 62, 0, -0.8);   // Лучик и мама
  const om = DV_MAKE.otter(); om.scale.setScalar(1.3); add(om, 54, 0.15, -2); const op = DV_MAKE.otter(); op.scale.setScalar(0.75); add(op, 54, 0.45, -2);   // Пуговка на маме
  for(const g of G) if(g.s.root) g.s.root.rotation.y = -0.35;
  Q.feGuests = G;
  Q.fam = null;
}
function feStep(dt, go){
  for(const g of Q.feGuests){
    g.x += (g.tx - g.x)*Math.min(1, dt*2); g.z += (g.tz - g.z)*Math.min(1, dt*2);
    const hop = g.hop > now ? Math.abs(Math.sin(now*8 + g.x0))*0.2 : 0, sh = g.scare ? Math.sin(now*30 + g.x0)*0.02 : 0;
    const o = g.s.root || g.s;
    o.position.copy(rsAt(g.x + sh, g.y + hop, g.z));
    if(g.s.root){ g.s.flap = hop ? 1 : 0; updateSeal(g.s, now + g.x0, dt); }
  }
  const me = Q.me;
  if(go && me.x > 46.5 && FEW.phase === 'prep' && now > (Q.feAskT || 0)){
    Q.feAskT = now + 7;
    const miss = feMissing();
    if(miss) floatText(L(`Ещё нужно: ${miss}`, `Still needed: ${miss}`), rsAt(55, 2.6), '#6B6A7E');
  }
}
const feMissing = () => [FEW.balloons.every(b => b.got) ? '' : '🎈', FEW.sled.park ? '' : '🎂', FEW.garland.hung ? '' : '🏮'].join(' ').trim();
const fePearlDone = i => Q.pearl[i] || (rsResc().pearls.fest || []).includes(i);
function fePre(){
  for(const p of [Q.me, Q.pal]){   // из трещины сам выпрыгивает на берег, если плывёт к нему
    if(!p || !rsLocal(p) || p.gone || p.bub) continue;
    if(p.inW && !p.dive && p.vy <= 0.5 && p.y > RS_FLOAT - 0.25 && p.jq <= 0 && ((p.x > FE.water[1] - 0.8 && p.face > 0) || (p.x < FE.water[0] + 0.8 && p.face < 0)) && (Math.abs(p.vx) > 0.3 || now - (p.wallT || 0) < 0.2)) p.jq = 0.15;
  }
}
function feAct(me){
  if(me.bub) return null;
  const W = FEW, S = W.sled, d = W.bx - me.x;
  if(W.phase === 'party') return {k:'cheer', ic:'🎉', aria:L('Хлопушка', 'Party popper')};
  if(W.phase === 'pull') return Math.abs(d) < 2.2 ? {k:'pull', ic:'✋', aria:L('Тянуть занозу', 'Pull the splinter')} : null;
  if(W.phase === 'bear'){
    if(W.round === 0) return feToyOf(me) && d < 3 ? {k:'give', ic:'🎈', aria:L('Подарить шарик', 'Give the balloon')} : null;
    if(W.round === 1) return d < 5.5 ? {k:'feed', ic:'🍰', aria:L('Кинуть кусочек торта', 'Throw a slice of cake')} : null;
    if(d > 4.5) return null;
    return feTurn(me) ? {k:'sing', ic:'🎵', aria:L('Петь', 'Sing')} : {k:'hush', ic:'👂', aria:L('Слушаем напарника', 'Listen to your partner')};
  }
  if(me.air) return null;
  if(W.phase !== 'prep') return null;
  if(!W.garland.hung && FE.posts.some(x => feNear(me, x))) return {k:'hold', ic:'🏮', aria:L('Держать гирлянду', 'Hold the garland')};
  if(!S.park && S.by !== me && me.role === 'strong' && Math.abs(me.x - (S.x + 0.6)) < 1.1 && me.y < 0.3) return {k:'sled', ic:'🛷', aria:L('Везти санки', 'Pull the sled')};
  return null;
}
function feDoAct(p, k){
  if(k === 'pull'){ if(now - (p.pullT || 0) < 0.15) return; p.pullT = now; fePull(p); }
  else if(k === 'cheer') feCheer(p);
  else if(k === 'give') feToyGive(p);
  else if(k === 'feed') feFeed(p);
  else if(k === 'sing' || k === 'hush') feSing(p);
  else if(k === 'sled') feSledOn(p);
  else if(k === 'hold'){
    p.hold = !p.hold; p.face = 1; sfx.tick();
    if(p.hold) floatText(L('Держу! 🏮', 'Holding! 🏮'), rsAt(p.x, p.y + 1.4), '#D9527E');
    if(p === Q.me) Q.hintT = 0;
  }
}
function feLever(){ wait(0.5).then(() => { if(Q) floatText(L('Мост опускается!', 'The bridge is coming down!'), rsAt(27, 1.6), '#3E8DB8'); }); }

/* ---------- Пинг на празднике ---------- */
function feAI(p, dt){
  const o = p.role === 'jump' ? feAIJ(p) : feAIS(p);
  if(p.hold && Math.abs(o.tx - p.x) > 0.4) p.hold = false;
  return o;
}
function feBearAI(p){   // медведь: Пинг делает своё, но не больше, чем ты; от тени — в сторону
  const W = FEW, me = Q.me, J = p.role === 'jump', near = W.bTo - 2.4 - (J ? 0.6 : 0);
  if(W.phase === 'pull') return {tx:W.bx - (J ? 2.4 : 2)};   // держится за тебя и тянет вместе (fePull)
  if(W.phase !== 'bear') return {tx:J ? 52.6 : 51.4};
  const sh = W.balls.find(b => b.k === 'arc' && Math.abs(b.tx - p.x) < 1.1);
  if(sh) return {tx:sh.tx > p.x ? p.x - 1.6 : p.x + 1.6};
  const jump = J && !p.air && W.balls.some(b => b.k === 'roll' && b.x > p.x && b.x - p.x < 1.6);
  if(W.round === 0){
    if(feToyOf(p)) return {tx:W.bTo - 2.3, jump, act:W.bx - p.x < 2.9 ? 'give' : null};
    if(!p.gave && (me.gave || feToyOf(me))){   // после твоего первого — и он берёт один (остальные твои)
      const i = W.balloons.findIndex(b => b.toy === 'free');
      if(i >= 0){ p.aiToy = i; const x = FE.toys[i].x; return {tx:x, jump:jump || (Math.abs(p.x - x) < 0.35 && !p.air)}; }
    }
    return {tx:J ? Math.min(near, me.x - 1) : Math.min(near, me.x + 1.1), jump};   // Силач идёт впереди — снежки разбиваются о него
  }
  if(W.round === 1) return {tx:near - 0.6, act:(me.fed || 0) > (p.fed || 0) && feMouth() && !W.fly.length && now - W.busyT > 0.5 ? 'feed' : null};
  return {tx:near, act:W.bx - p.x < 4.5 && W.bx - me.x < 4.5 && feTurn(p) && now - W.noteT > 0.5 ? 'sing' : null};
}
function feAIS(p){
  const W = FEW, S = W.sled, me = Q.me;
  if(W.phase !== 'prep' && W.phase !== 'party') return feBearAI(p);
  if(!W.balloons[2].got){
    if(Math.abs(me.x - FE.spot) < 5) return {tx:FE.spot};   // подставить голову под самый высокий шарик
    return {tx:Math.min(FE.spot, Math.max(p.x, me.x + 1))};
  }
  if(!S.park){
    if(S.by !== p) return {tx:S.x + 0.6, act:Math.abs(p.x - (S.x + 0.6)) < 0.5 && !p.air ? 'sled' : null};
    if(W.bridge.k < 0.95) return {tx:FE.sled.stop + 1.2};
    if(!W.garland.hung){
      const x = me.hold && feNear(me, FE.posts[1]) ? FE.posts[0] : FE.posts[1];
      if(p.x > x - 0.3 && Math.abs(p.x - x) < 0.35 && !p.air) return p.hold ? {tx:p.x} : {tx:x, act:'hold'};
      return {tx:x};
    }
    return {tx:FE.sled.park + 1.6};
  }
  if(!W.garland.hung){
    const x = me.hold && feNear(me, FE.posts[1]) ? FE.posts[0] : FE.posts[1];
    return p.hold && feNear(p, x) ? {tx:p.x} : {tx:x, act:Math.abs(p.x - x) < 0.35 && !p.air && !p.hold ? 'hold' : null};
  }
  return {tx:p.role === 'jump' ? 52.6 : 51.4};
}
function feAIJ(p){
  const W = FEW, me = Q.me;
  if(W.phase !== 'prep' && W.phase !== 'party') return feBearAI(p);
  const at = x => Math.abs(p.x - x) < 0.3 && !p.air;
  for(let i = 0; i < 2; i++){ const b = W.balloons[i]; if(!b.got) return {tx:b.x, jump:at(b.x), up:true}; }
  if(!W.balloons[2].got){
    const B = W.balloons[2];
    if(p.ground) p.aiHead = p.ground.k === 'pal';
    if(Math.abs(me.x - FE.spot) < 0.6 && !me.air && me.y < 0.2){
      if(p.ground && p.ground.k === 'pal') return {tx:me.x, jump:true};
      if(p.air && p.aiHead) return {tx:me.x, up:true};
      if(p.air) return {tx:me.x};
      return {tx:me.x, jump:Math.abs(p.x - me.x) < 0.9};
    }
    return {tx:FE.spot - 1.6};
  }
  if(!W.levers[0].on){
    const sh = FE.shelf;
    if(p.ground && Math.abs(p.y - sh[3]) < 0.05){ if(at(FE.lever.x)) rsLever(0); return {tx:FE.lever.x}; }
    if(!p.air && p.x < sh[0] - 1.5) p.aiRun = true;
    if(!p.air && p.x > sh[0] - 0.2) p.aiRun = false;
    if(!p.aiRun) return {tx:sh[0] - 1.9};
    return {tx:sh[0] + 1, jump:!p.air && p.x > sh[0] - 1.45 && p.x < sh[0] - 0.8, up:true};
  }
  if(!W.garland.hung){
    const x = me.hold && feNear(me, FE.posts[0]) ? FE.posts[1] : FE.posts[0];
    return p.hold && feNear(p, x) ? {tx:p.x} : {tx:x, act:Math.abs(p.x - x) < 0.35 && !p.air && !p.hold ? 'hold' : null};
  }
  return {tx:p.role === 'jump' ? 52.6 : 51.4};
}

/* ---------- подсказки ---------- */
function feSec(p){
  const W = FEW;
  if(W.phase === 'done') return 9;
  if(W.phase === 'pull') return 8;
  if(W.phase === 'bear') return 7 + W.round*10;
  if(W.phase === 'party') return 11;
  if(p.x > 46.5) return 6;
  if(p.x > 31) return W.garland.hung ? 10 : 5;
  if(p.x > 16) return W.sled.by ? (W.bridge.k > 0.95 ? 10 : 4) : W.sled.park ? 10 : 3;
  if(p.x > 3.5) return W.balloons.every(b => b.got) ? 10 : 2;
  return 0;
}
function feHint(sec, role){
  const n = Q.pal && !Q.pal.gone ? Q.pal.name : '', J = role === 'jump', solo = Q.mode === 'solo';
  const nJ = solo ? L('Прыгун', 'the jumper') : n, nS = solo ? L('Силач', 'the strong one') : n;
  switch(sec){
    case 0: return L('Мамы потеряшек устраивают праздник в вашу честь! Но ветер разнёс украшения — соберите их ➡️', 'The lost pups\' moms are throwing a party for you! But the wind blew the decorations away — gather them ➡️');
    case 2: return J ? L(`Шарики улетели! Прыжок и ещё раз ⬆️⬆️. До самого высокого — с головы ${ruOf(nS)}`, `The balloons flew off! Jump, then once more ⬆️⬆️. The highest one — from ${nS}'s head`)
      : L(`Шарики высоко! Встань под самым высоким — ${nJ} запрыгнет тебе на голову 🎈`, `The balloons are high! Stand under the highest one — ${nJ} jumps on your head 🎈`);
    case 3: return J ? L(`Торт на санках — его повезёт ${nS}. А мост поднят: запрыгни на полку ⬆️⬆️ и потяни рычаг 🔧`, `The cake is on a sled — ${nS} pulls it. The bridge is up: jump onto the shelf ⬆️⬆️ and pull the lever 🔧`)
      : L('Торт на санках! Подойди и нажми 🛷 — повезёшь его на праздник', 'The cake is on a sled! Walk up and press 🛷 — pull it to the party');
    case 4: return J ? L('Мост поднят! Запрыгни на полку ⬆️⬆️ и потяни рычаг 🔧', 'The bridge is up! Jump onto the shelf ⬆️⬆️ and pull the lever 🔧')
      : L(`Мост поднят — санки не проедут. ${nJ} опустит его рычагом на полке`, `The bridge is up — the sled can't cross. ${nJ} lowers it with the lever on the shelf`);
    case 5: return L('Гирлянда! Встаньте у двух столбиков и держите концы 🏮 вместе', 'A garland! Stand by the two posts and hold both ends 🏮 together');
    case 6: return L(`Ещё нужно: ${feMissing()}`, `Still needed: ${feMissing()}`);
    case 7: return feToyOf(Q.me) ? L('Неси шарик медведю и нажми 🎈', 'Take the balloon to the bear and press 🎈') : L('Медведь сердится! Поймай шарик ⬆️ и подари', 'The bear is cross! Catch a balloon ⬆️ and give it to him');
    case 17: return L('Он голодный! Открыл рот — кидай 🍰', 'He\'s hungry! Mouth open — throw 🍰');
    case 27: return solo ? L('Спой ему 🎵', 'Sing to him 🎵') : L('Спойте по очереди! Твоя нота — жми 🎵', 'Sing in turns! Your note — press 🎵');
    case 8: return L('В лапе заноза! Кольцо сжалось — тяни ✋', 'A splinter! When the ring closes — pull ✋');
    case 11: return L('Всё готово! Праздник! 🎉', 'All set! Party time! 🎉');
    case 9: return L('Праздник! 🎉', 'Party time! 🎉');
  }
  return '';
}
function feStuck(dt){
  const me = Q.me, pal = Q.pal; if(!pal || pal.gone || Q.mode === 'solo' || me.bub) return;
  const W = FEW;
  let key = '', say = '';
  if(!W.balloons[2].got && me.role === 'strong' && Math.abs(pal.x - FE.spot) < 2.5 && Math.abs(me.x - FE.spot) > 0.6 && W.balloons[0].got && W.balloons[1].got){ key = 'stB'; say = L(`Встань под самым высоким шариком — ${pal.name} запрыгнет тебе на голову!`, `Stand under the highest balloon — ${pal.name} jumps on your head!`); }
  else if(!W.garland.hung && W.phase === 'prep' && FE.posts.some(x => pal.hold && feNear(pal, x)) && !me.hold){ key = 'stG'; say = L(`${pal.name} держит один конец — встань у другого столбика и держи 🏮`, `${pal.name} holds one end — go to the other post and hold 🏮`); }
  else if(W.phase === 'pull' && Math.abs(me.x - W.bx) > 2){ key = 'stP'; say = L('Подойди к медведю и тяни ✋', 'Walk up to the bear and pull ✋'); }
  Q.stuckT = say ? (Q.stuckT || 0) + dt : 0;
  if(Q.stuckT > 2.5 && !Q.said.has(key)){ Q.said.add(key); mgHint(say); Q.hintT = now + 5; }
}
function feCam(){
  const W = FEW;
  if(W.phase === 'party') return [Math.min(Q.me.x + 3.4, Math.max(Q.me.x + 1.5, 56)), 1.4, 1.2];   // ты всегда в кадре
  if(W.phase === 'bear' || W.phase === 'pull') return [Math.min(Q.me.x + 2.9, Math.max(Q.me.x + 0.8, W.bx - (W.round === 0 ? 1.9 : 0.8))), 1.3, W.phase === 'pull' ? 0.85 : 0.95];   // ближе: видно лицо и лапу
  return null;
}
function feWire(){
  const on = (t, f) => netOn(t, m => { if(Q && Q.L.id === 'fest') f(m); });
  on('qfbal', m => feBal(m.i, true));
  on('qsled', m => {
    const S = FEW.sled;
    if(m.park) return feSledPark(true);
    if(m.on === 1){ S.by = Q.pal; return; }
    if(m.on === 0){ S.by = null; if(m.x != null) S.x = m.x; return; }
    if(m.x != null && !rsLocal(S.by || {})) S.x = m.x;
  });
  on('qgar', () => feGarland(true));
  on('qbear', m => feRound(m.r));
  on('qfeb', m => { if(!FEW.balls.some(b => b.id === m.id)) feThrow(m.k, true, m.id, m.tx); });
  on('qfebx', m => { const i = FEW.balls.findIndex(b => b.id === m.id); if(i >= 0) feBallGone(i, false); });
  on('qfet', m => { const b = FEW.balloons[m.i]; if(!b) return;
    if(m.k === 'take') feToyTake(Q.pal, b, true);
    else if(m.k === 'give'){ if(b.toy !== 'bear'){ b.toy = 'held'; b.by = Q.pal; feToyGive(Q.pal, true); } }
    else feToyLost(Q.pal, true); });
  on('qfeat', m => feFeed(Q.pal, !!m.h, true));
  on('qfesong', m => feSing(Q.pal, m.i, true));
  on('qfehey', () => feCheer(Q.pal, true));
  on('qfep', () => fePull(Q.pal, true));
  on('qfeout', () => feOut(true));
}

RS_LVS.fest = {id:'fest', ic:'🎉', name:() => L('Праздник мам', 'Moms\' party'),
  say:() => L('Все спасённые мамы и малыши устраивают праздник! Соберите шарики, торт и гирлянду… а кто это рычит за сугробом?', 'All the rescued moms and pups are throwing a party! Gather the balloons, the cake and the garland… and who is growling behind the snowdrift?'),
  root:feRoot, ground:FE.ground, walls:FE.walls, more:[FE.shelf], water:FE.water, stack:true,
  pearls:FE.pearls, pearlO:null,
  W:() => FEW, build:feBuild, reset:feReset, solids:feSolids, world:feWorld, pre:fePre, lever:feLever,
  act:feAct, doAct:feDoAct, cam:feCam,
  ai:feAI, sec:feSec, hint:feHint, step:feStep, stuck:feStuck, wire:feWire,
  setup:feSetup,
  clean(){
    for(const g of Q.feGuests || []) feRoot.remove(g.s.root || g.s);
    const c = FEW.sled.cake; if(c.parent !== FEW.sled.o){ FEW.sled.o.add(c); c.position.set(0, 0.28, 0); c.rotation.set(0, 0, 0); }
    for(const b of FEW.balls){ feRoot.remove(b.o); if(b.sh) feRoot.remove(b.sh); }
    FEW.balls.length = 0;
    for(const f of FEW.fly) feRoot.remove(f.o); FEW.fly.length = 0;
  },
  endX:FE.table - 0.6, photoY:1.2,
  photo:() => L('Праздник мам и белый медведь', 'The moms\' party and the polar bear'),
  endTtl:() => L('Праздник мам! 🎉', 'The moms\' party! 🎉'),
  endSay:() => L('Все мамы и малыши вместе, а медведь теперь друг — спасибо, спасатели! 🐻‍❄️', 'All the moms and pups are together, and the bear is a friend now — thank you, rescuers! 🐻‍❄️')
};
