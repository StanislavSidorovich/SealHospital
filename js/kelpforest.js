/* ---------------- «Спасаем потеряшку», уровень 5: «Подводный лес» (Спринт 5, задача 4) ----------------
   Калан-малыш Пуговка уплыл от мамы, пока она ныряла за ракушкой, и запутался в водорослях. Весь уровень — в море:
   Силач ныряет ⬇️ куда угодно, Прыгун под воду не может, зато выпрыгивает из воды высоко (и ещё раз в воздухе).
     🔧 ледяная стена до самого дна: Силач ныряет и тянет рычаг на дне — стена уходит в песок;
     🧊 толстая льдина: Прыгун запрыгивает на айсберг и тянет рычаг — водоросли подо льдом расступаются,
        Силач проплывает снизу, а Прыгун идёт по льдине сверху;
     🌊 сильное течение наверху: Прыгун прыгает по льдинкам, Силач ныряет поглубже — там тихо;
     🦦 Пуговка: Силач распутывает корешок на дне 🌿 (3 раза), Прыгун звонит в ракушку-колокольчик на айсберге 🔔 —
        мама слышит и спешит, да так, что закручивает водоворот 🌀 — Пуговку кружит.
   Финал «Живая верёвка» (что держало — то и спасёт): плетём верёвку из водорослей от айсберга до Пуговки, по льдинке за раз:
     🦘 Прыгун топает по льдинке — корешок под ней отпускает; 💪 Силач выдёргивает водоросль 🌿, всплывает и бросает вверх 🤾;
     Прыгун ловит её в прыжке. Мимо — плавает рядом, подбери и брось ещё. Три льдинки: топать больше, бросок выше, льдины чаще.
     Последний бросок — наоборот: бросает Прыгун, а выпрыгивает и ловит Силач. Из водоворота выныривает мама.
   3 жемчужинки 🦪: высоко над айсбергом (Прыгун), на дне под течением (Силач), над льдинками (Прыгун, двойной прыжок).
   Физика, пузыри, кнопки, сеть и итоги — общие, в rescue.js; тут только сам уровень (RS_LVS.kelp).
   Сеть: рычаги — qlv (общие), корешок — qknot, колокольчик — qbell, водоворот — qkfsw, мама приплыла — qkffree;
   верёвка — qkfl (весь шаг целиком, правее по kfKey — тот и верный; каждый шаг решает только тот, чьё это дело), льдины — qkfch.
   Подключается после glowcave.js. */
const KF = {
  ground:[[-3, 5, -9, 0.2]],                                  // камень на старте
  walls:[[-2.2, -1, 0.2, 7], [5, 66, -9, -4.5], [66, 68, -9, 2.2]],   // левый край, морское дно, скала в конце
  water:[5, 66],
  wall:{x0:12, x1:13, y0:-4.5, y1:4, down:5.8},               // ледяная стена до дна: рычаг 0 опускает её в песок
  berg:[17, 20, -2.5, 1.5],                                   // айсберг с рычагом 1 (только Прыгун)
  sheet:[23, 31, -0.7, 1.2],                                  // толстая льдина: сверху — Прыгун, снизу — Силач
  gate:{x0:27, x1:27.5, y0:-4.5, y1:-0.7},                    // водоросли подо льдом: рычаг 1
  floes:[[34.5, 36, -0.6, 0.3], [38.5, 40, -0.6, 0.3], [42.5, 44, -0.6, 0.3]],
  flow:[33, 46], flowV:-2.8,                                  // течение у поверхности (глубже −1,8 — тихо)
  berg2:[49, 51.5, -2.5, 1.5],                                // айсберг с ракушкой-колокольчиком
  levers:[{x:9, y:-4.5}, {x:18.5, y:1.5}],
  bell:{x:50.3, y:1.5},
  knot:{x:56, y:-4.5},
  pup:56, mom:66, momTo:62.7,
  swirl:{x:63.3, r:0.9},                                        // финал: водоворот кружит Пуговку
  hop:[[52.8, 54.2, -0.6, 0.3], [55.9, 57.3, -0.6, 0.3], [59, 60.4, -0.6, 0.3]],   // льдинки финала (всплывают)
  roots:[55.05, 58.15, 61.3], loopX:61.6,                       // водоросль справа под каждой льдинкой; куда летит последняя петля
  pearls:[{x:18.5, y:4.2}, {x:40.3, y:-4.1}, {x:41.3, y:3.2}]
};
const KF_KNOT = 3;   // сколько раз распутывать корешок
const KF_CHUNK = {every:2.6, v:1.9};   // льдины из водоворота: как часто, скорость
const KF_ROPE = [{stomp:2, pull:2, up:2.3}, {stomp:3, pull:2, up:2.6}, {stomp:4, pull:3, up:2.9}];   // шаг верёвки: сколько топать, дёргать, как высоко летит
const KF_FLY = 1.5;   // сколько летит водоросль, с

/* ---------- постройка ---------- */
const kfRoot = new THREE.Group(); kfRoot.visible = false; scene.add(kfRoot);
const KF_MAT = {sand:toon(0xF1DDB0), rock:toon(0x7F93AA), ice:RS_MAT.ice, snow:RS_MAT.snow, gate:RS_MAT.gate,
  kelp:toon(0x4FA877), kelp2:toon(0x6CC28C), shell:toon(0xFFC2D6), deep:toon(0x3F8FB8)};
const KF_WATER = new THREE.MeshBasicMaterial({color:0x4FA8D6, transparent:true, opacity:0.42, depthWrite:false});
const KFW = {};
let kfBuilt = false;
function kfBox(x0, x1, y0, y1, mat, zd = 1.1){ return rsBox(x0, x1, y0, y1, mat, zd, kfRoot); }
function kfIce(b){ kfBox(b[0], b[1], b[2], b[3], KF_MAT.ice); kfBox(b[0] + 0.02, b[1] - 0.02, b[3] - 0.02, b[3] + 0.1, KF_MAT.snow, 1.14); }
function kfBuild(){
  if(kfBuilt) return; kfBuilt = true;
  const K = KF, R = rsRand(23);
  // даль: небо, море, льдинки; под водой — тёмная толща, песок, водоросли, камешки
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(240, 30), toon(0xBDE5F4)); sky.position.copy(rsAt(30, 12, -9)); kfRoot.add(sky);
  const deep = new THREE.Mesh(new THREE.PlaneGeometry(240, 14), KF_MAT.deep); deep.position.copy(rsAt(30, RS_WS - 7, -6)); kfRoot.add(deep);
  const far = new THREE.Mesh(new THREE.PlaneGeometry(240, 80), toon(0x8FD0EA)); far.rotation.x = -Math.PI/2; far.position.copy(rsAt(30, RS_WS - 0.02, -46)); kfRoot.add(far);
  for(const [x, z, s] of [[-4, -26, 2], [10, -33, 2.6], [26, -28, 2], [40, -36, 3], [55, -27, 2.2], [70, -32, 2.6]]){
    const b = addOutline(new THREE.Mesh(new THREE.ConeGeometry(s, s*1.3, 6), toon(0xF3FAFD)), 1.03); b.position.copy(rsAt(x, s*0.4, z)); kfRoot.add(b);
  }
  for(const w of K.walls) kfBox(w[0], w[1], w[2], w[3], w[3] < -4 ? KF_MAT.sand : KF_MAT.rock);
  for(const g of K.ground){ kfBox(g[0], g[1], g[2], g[3], KF_MAT.rock); kfBox(g[0] + 0.02, g[1] - 0.02, g[3] - 0.02, g[3] + 0.1, KF_MAT.snow, 1.14); }
  KFW.sway = [];
  for(let x = 6; x < 65; x += 1.3 + R()*2.2){
    if(Math.abs(x - K.knot.x) < 1.2) continue;
    const k = dvKelp(1.6 + R()*3, R() < 0.5 ? 0x4FA877 : 0x6CC28C); k.position.copy(rsAt(x, -4.5, -1.2 - R()*3)); kfRoot.add(k); KFW.sway.push(k);
  }
  for(let i = 0; i < 16; i++){ const s = addOutline(new THREE.Mesh(SMALL, R() < 0.5 ? KF_MAT.rock : KF_MAT.shell), 1.08); s.scale.set(0.2 + R()*0.3, 0.14 + R()*0.15, 0.2); s.position.copy(rsAt(6 + R()*58, -4.45, -0.8 - R()*2)); kfRoot.add(s); }
  for(const b of [K.berg, K.berg2, K.sheet, ...K.floes]) kfIce(b);
  // вода: прозрачная толща спереди, светлая кромка
  const [wx0, wx1] = K.water, wm = new THREE.Mesh(new THREE.BoxGeometry(wx1 - wx0, RS_WS + 4.5, 2.4), KF_WATER);
  wm.position.copy(rsAt((wx0 + wx1)/2, (RS_WS - 4.5)/2)); wm.renderOrder = 2; kfRoot.add(wm);
  KFW.foam = new THREE.Mesh(new THREE.BoxGeometry(wx1 - wx0, 0.06, 2.42), new THREE.MeshBasicMaterial({color:0xEAF7FB, transparent:true, opacity:0.8}));
  KFW.foam.position.copy(rsAt((wx0 + wx1)/2, RS_WS)); kfRoot.add(KFW.foam);
  // течение: стрелочки влево у поверхности
  KFW.flow = [];
  const am = new THREE.SpriteMaterial({map:canvasTex(64, g => { g.strokeStyle = '#EAF7FB'; g.lineWidth = 10; g.lineCap = g.lineJoin = 'round'; g.beginPath(); g.moveTo(44, 14); g.lineTo(20, 32); g.lineTo(44, 50); g.stroke(); }), transparent:true, opacity:0.75, depthWrite:false});
  for(let x = K.flow[0] + 0.8; x < K.flow[1]; x += 1.6){ const a = new THREE.Sprite(am); a.scale.setScalar(0.42); a.position.copy(rsAt(x, RS_WS - 0.35, 1.3)); kfRoot.add(a); KFW.flow.push(a); }
  // ледяная стена и водоросли-ворота
  const W = K.wall; KFW.wall = {o:kfBox(W.x0, W.x1, W.y0, W.y1, KF_MAT.gate), k:0, s:{x0:W.x0, x1:W.x1, y0:W.y0, y1:W.y1, k:'wall'}};
  const G = K.gate, gg = new THREE.Group(); kfRoot.add(gg);
  for(let x = G.x0 + 0.05; x < G.x1; x += 0.22) for(const z of [-0.6, 0, 0.6]){ const k = dvKelp(G.y1 - G.y0, 0x3E9468, 5); k.position.set(x - (G.x0 + G.x1)/2, 0, z); gg.add(k); KFW.sway.push(k); }
  KFW.gate = {o:gg, k:0, s:{x0:G.x0, x1:G.x1, y0:G.y0, y1:G.y1, k:'gate'}};
  KFW.levers = K.levers.map(l => rsLeverObj(l, kfRoot));
  // ракушка-колокольчик на айсберге
  const bg = new THREE.Group(); bg.position.copy(rsAt(K.bell.x, K.bell.y, 0.2)); kfRoot.add(bg);
  const post = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1, 8), RS_MAT.wood), 1.2); post.position.y = 0.5; bg.add(post);
  const bar = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.6, 8), RS_MAT.wood), 1.2); bar.rotation.z = Math.PI/2; bar.position.set(0.25, 1, 0); bg.add(bar);
  const bell = new THREE.Group(); bell.position.set(0.45, 0.98, 0); bg.add(bell);
  const bs = addOutline(new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.34, 10, 1, true), KF_MAT.shell), 1.1); bs.material.side = THREE.DoubleSide; bs.position.y = -0.18; bell.add(bs);
  const cl = new THREE.Mesh(SMALL, inkMat); cl.scale.setScalar(0.05); cl.position.y = -0.34; bell.add(cl);
  KFW.bell = bell;
  // корешок на дне и водоросли, которыми запутался Пуговка
  const kn = addOutline(new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.09, 8, 16), KF_MAT.kelp), 1.1); kn.position.copy(rsAt(K.knot.x, K.knot.y + 0.2, 0.3)); kfRoot.add(kn);
  KFW.knotO = kn;
  KFW.tether = [-0.25, 0, 0.25].map((dx, i) => { const k = dvKelp(-0.5 - K.knot.y, i === 1 ? 0x3E9468 : 0x4FA877, 7); k.position.copy(rsAt(K.knot.x + dx, K.knot.y, 0.25)); kfRoot.add(k); KFW.sway.push(k); return k; });
  // водоворот: закрученная воронка у поверхности (крутится, пока Пуговку тянет)
  const sw = new THREE.Group(); sw.position.copy(rsAt(K.swirl.x, RS_WS - 0.05, 0)); kfRoot.add(sw);
  const swm = new THREE.MeshBasicMaterial({map:canvasTex(128, g => { g.strokeStyle = '#EAF7FB'; g.lineWidth = 7; g.lineCap = 'round'; for(let a = 0; a < 3; a++){ g.beginPath(); for(let t = 0; t < 1; t += 0.02){ const r = 8 + t*54, q = a*2.1 + t*7; g.lineTo(64 + Math.cos(q)*r, 64 + Math.sin(q)*r); } g.stroke(); } }), transparent:true, depthWrite:false, side:THREE.DoubleSide});
  const disc = new THREE.Mesh(new THREE.CircleGeometry(1.6, 32), swm); disc.rotation.x = -Math.PI/2; sw.add(disc);
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.3, 2.6, 24, 1, true), new THREE.MeshBasicMaterial({color:0x2F7FB0, transparent:true, opacity:0.35, depthWrite:false, side:THREE.DoubleSide}));
  cone.rotation.x = Math.PI; cone.position.y = -1.3; sw.add(cone);
  KFW.swirl = sw; sw.visible = false; sw.rotation.x = 0.35;   // чуть наклонена к нам — видно завиток
  // живая верёвка: льдинки, корешки под ними, водоросль в лапах / в полёте, готовые куски верёвки
  KFW.hop = K.hop.map(b => {
    const g = new THREE.Group(); g.position.copy(rsAt((b[0] + b[1])/2, 0)); kfRoot.add(g);
    const w = (b[1] - b[0])/2, pc = (m, y0, y1, z) => { const o = rsBox(-w, w, y0, y1, m, z, g); o.position.set(0, (y0 + y1)/2, 0); };
    pc(KF_MAT.ice, b[2], b[3], 0.9); pc(KF_MAT.snow, b[3] - 0.02, b[3] + 0.1, 0.94);
    return {g, k:0, dip:0, s:{x0:b[0], x1:b[1], y0:b[2], y1:b[3], k:'hop'}};
  });
  KFW.roots = K.roots.map(x => {
    const g = new THREE.Group(); g.position.copy(rsAt(x, -4.5, 0.5)); kfRoot.add(g);
    for(const dx of [-0.16, 0, 0.16]){ const k = dvKelp(1.5, dx ? 0x6CC28C : 0xA6D95E, 4); k.position.x = dx; g.add(k); }
    const gl = glow(0xFFF3A8, 1.9); gl.position.y = 0.7; g.add(gl); g.gl = gl;
    return g;
  });
  const leaf = (m, sc) => { const l = addOutline(new THREE.Mesh(SMALL, m), 1.12); l.scale.set(0.24*sc, 0.1*sc, 0.12*sc); return l; };
  const it = new THREE.Group(), ring = addOutline(new THREE.Mesh(new THREE.TorusGeometry(0.27, 0.08, 8, 18), toon(0xA6D95E)), 1.1); it.add(ring);
  for(let i = 0; i < 5; i++){ const l = leaf(KF_MAT.kelp2, 1), a = i*1.256; l.position.set(Math.cos(a)*0.36, Math.sin(a)*0.36, 0.04); l.rotation.z = a; it.add(l); }
  const ig = glow(0xFFF3A8, 1.5); ig.position.z = -0.1; it.add(ig); kfRoot.add(it); KFW.item = it;
  const top = i => i < 0 ? [K.berg2[1] - 0.2, K.berg2[3] + 0.15] : [(K.hop[i][0] + K.hop[i][1])/2, K.hop[i][3] + 0.16];
  KFW.links = K.hop.map((b, i) => {
    const g = new THREE.Group(), [x0, y0] = top(i - 1), [x1, y1] = top(i), n = 9; kfRoot.add(g);
    for(let j = 0; j <= n; j++){ const t = j/n, l = leaf(j % 2 ? KF_MAT.kelp : KF_MAT.kelp2, 1.15); l.position.copy(rsAt(x0 + (x1 - x0)*t, y0 + (y1 - y0)*t - Math.sin(t*Math.PI)*0.25, 0.95)); l.rotation.z = (j % 2 ? 0.45 : -0.45) + Math.atan2(y1 - y0, x1 - x0); g.add(l); }
    return g;
  });
  const rope = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1, 6), KF_MAT.kelp), 1.25); kfRoot.add(rope);
  KFW.rope = rope; KFW.chunks = []; KFW.fs = {r:0, k:0, s:0, n:0, p:0, x:0, t:0};
  RS_LVS.kelp.pearlO = rsPearlsBuild(RS_LVS.kelp);
}
function kfReset(){
  KFW.wall.k = 0; KFW.gate.k = 0;
  for(const l of KFW.levers){ l.on = false; l.arm.rotation.z = 0.7; }
  KFW.knot = 0; KFW.rung = false; KFW.free = false;
  KFW.sw = 0; KFW.chunkT = 1; KFW.chunkId = 0; KFW.sendT = 0; KFW.spin = 0;
  Object.assign(KFW.fs, {r:0, k:0, s:0, n:0, p:0, x:0, t:0});
  for(const h of KFW.hop){ h.k = h.dip = 0; h.g.visible = false; }
  KFW.swirl.visible = KFW.rope.visible = KFW.item.visible = false;
  for(const o of [...KFW.roots, ...KFW.links]) o.visible = false;
  for(const c of KFW.chunks) kfRoot.remove(c.o);
  KFW.chunks.length = 0;
  KFW.knotO.visible = true; KFW.knotO.scale.setScalar(1);
  for(const k of KFW.tether){ k.visible = true; k.scale.set(1, 1, 1); }
  kfSync();
}
function kfSync(){
  const W = KFW.wall, w = KF.wall, dy = -w.down*W.k;
  W.s.y0 = w.y0 + dy; W.s.y1 = w.y1 + dy; W.o.position.y = RS_POS.y + (w.y0 + w.y1)/2 + dy;
  const G = KFW.gate, g = KF.gate, gy = -(g.y1 - g.y0 + 0.1)*G.k;
  G.s.y0 = g.y0 + gy; G.s.y1 = g.y1 + gy; G.o.position.copy(rsAt((g.x0 + g.x1)/2, g.y0 + gy, 0)); G.o.visible = G.k < 0.999;
}

/* ---------- мир ---------- */
function kfWorld(dt){
  const W = KFW;
  W.wall.k = Math.min(W.levers[0].on ? 1 : 0, W.wall.k + dt*0.7);
  W.gate.k = Math.min(W.levers[1].on ? 1 : 0, W.gate.k + dt*0.9);
  for(const a of W.flow){ a.position.x -= dt*1.3; if(a.position.x < RS_POS.x + KF.flow[0] + 0.3) a.position.x += KF.flow[1] - KF.flow[0] - 0.6; }
  for(const k of W.sway){ const ph = k.userData.ph; k.userData.pivs.forEach((p, i) => p.rotation.z = Math.sin(now*1.1 + ph + i*0.55)*0.09); }
  if(W.bellT > now) W.bell.rotation.z = Math.sin(now*22)*0.5*(W.bellT - now);
  W.foam.position.y = RS_POS.y + RS_WS + Math.sin(now*2)*0.02;
  if(W.sw) kfSwirlStep(dt);
  kfSync();
}
function kfSolids(out){ out.push(KFW.wall.s, KFW.gate.s); for(const h of KFW.hop) if(h.k >= 1) out.push(h.s); }
// течение у поверхности уносит назад; глубоко (и нырнувшему) — тихо
function kfFlow(p){ if(p.kfBump > now) return -4.5; return !p.dive && p.y > -1.8 && p.x > KF.flow[0] && p.x < KF.flow[1] ? KF.flowV : 0; }
// у рычага и корешка на дне Силач держится лапой — не всплывает, пока не отплывёт
const kfHandle = p => p.role === 'strong' && p.inW && p.y < -3.6 && (
  (!KFW.levers[0].on && Math.abs(p.x - KF.levers[0].x) < 0.8) || (KFW.knot < KF_KNOT && Math.abs(p.x - KF.knot.x) < 0.9)
  || (KFW.sw === 1 && KFW.fs.r < 3 && KFW.fs.s === 0 && Math.abs(p.x - KF.roots[KFW.fs.r]) < 0.8));
// выпрыгнуть из воды на льдину, если плывёшь к ней и до верха можно достать
function kfPre(){
  for(const p of [Q.me, Q.pal]){
    if(!p || !rsLocal(p) || p.gone || p.bub) continue;
    if(kfHandle(p) && p.vy > 0) p.vy = 0;
    if(!p.inW || p.dive || p.vy > 0.5 || p.y < RS_FLOAT - 0.25 || p.jq > 0 || now - (p.wallT || 0) > 0.2) continue;
    const reach = p.role === 'jump' ? 1.9 : 0.75, ahead = p.x + p.face*(RS_HW + 0.2);
    if(Q.sol.some(s => !(s.k === 'hop' && p.role === 'strong') && ahead > s.x0 && ahead < s.x1 && s.y0 < 0.2 && s.y1 > RS_WS && s.y1 < reach)) p.jq = 0.15;
  }
}
function kfAct(me){
  if(me.bub) return null;
  if(me.role === 'strong' && KFW.knot < KF_KNOT && me.inW && me.y < -3.6 && Math.abs(me.x - KF.knot.x) < 0.9) return {k:'knot', ic:'🌿', aria:L('Распутать', 'Untangle')};
  if(!KFW.rung && !me.air && Math.abs(me.x - KF.bell.x) < 0.9 && Math.abs(me.y - KF.bell.y) < 0.2) return {k:'bell', ic:'🔔', aria:L('Позвонить', 'Ring')};
  if(KFW.sw === 1 && !Q.cage){
    const F = KFW.fs;
    if(F.r === 3) return me.role === 'jump' && F.s === 1 && kfOnHop(me, 2) ? {k:'loop', ic:'🤾', aria:L('Бросить петлю', 'Throw the loop')} : null;
    if(me.role !== 'strong' || !me.inW) return null;
    if(F.s === 0 && me.y < -3.6 && Math.abs(me.x - KF.roots[F.r]) < 0.9) return {k:'pluck', ic:'🌿', aria:L('Выдернуть водоросль', 'Pull out the kelp')};
    if(F.s === 1 && me.y > -1.8 && Math.abs(me.x - KF.roots[F.r]) < 2.6) return {k:'toss', ic:'🤾', aria:L('Бросить вверх', 'Toss it up')};
  }
  return null;
}
function kfDoAct(p, k){
  if(k === 'knot' && p.role === 'strong'){
    if(now - (p.knotT || 0) < 0.3) return;
    p.knotT = now; kfKnot();
  } else if(k === 'bell') kfBell();
  else if(k === 'pluck') kfPluck(p);
  else if(k === 'toss') kfToss(p);
  else if(k === 'loop') kfLoop(p);
}
function kfKnot(remote, n){
  if(KFW.knot >= KF_KNOT) return;
  KFW.knot = n != null ? n : KFW.knot + 1;
  if(!remote && Q.mode === 'net') netSend({t:'qknot', n:KFW.knot});
  const K = KF.knot, left = KF_KNOT - KFW.knot;
  sfx.rub(); burst(TEX.puff, rsAt(K.x, K.y + 0.4, 0.5), 8, 1.2, 0.3);
  KFW.knotO.scale.setScalar(1 - KFW.knot*0.25);
  if(left){ floatText(L(`Ещё ${left}!`, `${left} more!`), rsAt(K.x, K.y + 1.3), '#2F9E72'); return; }
  sfx.good(); KFW.knotO.visible = false;
  floatText(L('Распутали! 🌿', 'Untangled! 🌿'), rsAt(K.x, K.y + 1.3), '#2F9E72');
  for(const k of KFW.tether) tween(0.8, t => { k.scale.y = Math.max(0.01, 1 - t); }, ease.io).then(() => { k.visible = false; });
  if(Q.pup){ Q.pup.happy = now + 3; floatText(L('Ура, я свободен!', 'Yay, I\'m free!'), rsAt(Q.pup.x, 1.2), '#D9527E'); }
  Q.hintT = 0; kfFreeCheck();
}
function kfBell(remote){
  if(KFW.rung) return;
  KFW.rung = true; KFW.bellT = now + 1.4;
  if(!remote && Q.mode === 'net') netSend({t:'qbell'});
  sfx.ding(); setTimeout(() => sfx.ding(), 260);
  floatText(L('Дзинь-дзинь! 🔔', 'Ding-ding! 🔔'), rsAt(KF.bell.x, KF.bell.y + 1.7), '#D9527E');
  if(Q.pup) wait(0.8).then(() => { if(Q && !Q.cage) floatText(L('Мама, я тут!', 'Mom, I\'m here!'), rsAt(Q.pup.x, 1.2), '#6B6A7E'); });
  Q.hintT = 0; kfFreeCheck();
}
function kfFreeCheck(){ if(KFW.knot >= KF_KNOT && KFW.rung && !Q.cage && !KFW.sw) kfSwirl(); }
/* ---------- финал: водоворот и живая верёвка ----------
   Шаг верёвки KFW.fs: r — какой кусок (0–2 — льдинки, 3 — петля для Пуговки, 4 — всё), k — который бросок,
   s — где водоросль (0 на дне, 1 в лапах, 2 летит, 3 упала в воду), n — сколько топнули, p — сколько дёрнули.
   Кто решает: топнул и поймал — Прыгун, дёрнул, бросил и подобрал — Силач (в петле r = 3 — наоборот), у себя на экране.
   Оба шлют свой шаг целиком и раз в секунду повторяют: позже по kfKey — значит верный, так что разойтись нельзя. */
const kfKey = f => f.r*1e4 + f.k*10 + f.s;
const kfSeal = r => rsBoth().find(p => p.role === r);
const kfMine = r => { const p = kfSeal(r); return p && rsLocal(p) ? p : null; };   // этим тюленем управляют на этом экране
const kfMid = i => (KF.hop[i][0] + KF.hop[i][1])/2;
const kfOnHop = (p, i) => !!p && !p.bub && !p.inW && (p.kind === 'net' ? p.ng : !p.air) && Math.abs(p.x - kfMid(i)) < 1.1 && p.y > 0.1 && p.y < 0.6;
function kfSwirl(remote){
  const W = KFW; if(W.sw) return;
  W.sw = 1; W.swirl.visible = true; W.swirl.scale.setScalar(0.01); W.chunkT = 2;
  tween(0.8, k => W.swirl.scale.setScalar(Math.max(0.01, k)), ease.out);
  if(!remote && Q.mode === 'net') netSend({t:'qkfsw'});
  sfx.whoosh(); sfx.splash();
  if(Q.pup) floatText(L('Ой-ой! Меня кружит!', 'Whoa! I\'m spinning!'), rsAt(Q.pup.x, 1.2), '#D9527E');
  Q.said.clear(); Q.hintT = now + 0.2;
}
function kfSend(){ if(Q.mode === 'net'){ const F = KFW.fs; netSend({t:'qkfl', r:F.r, k:F.k, s:F.s, n:F.n, p:F.p, x:+F.x.toFixed(2)}); } }
function kfHear(m){
  const W = KFW, F = W.fs;
  if(W.sw === 2){ if(m.r < 4) netSend({t:'qkffree'}); return; }   // у меня уже спасли
  if(!W.sw) kfSwirl(true);
  const d = kfKey(m) - kfKey(F);
  if(d > 0) kfTo(m, true);
  else if(!d){ if(m.n > F.n){ F.n = m.n; kfThud(); } if(m.p > F.p) F.p = m.p; }
}
// перейти к шагу: звук, надпись, картинка — одинаково у себя и по сети
function kfTo(m, remote){
  const F = KFW.fs, r0 = F.r, solo = Q.mode === 'solo';
  Object.assign(F, {r:m.r, k:m.k || 0, s:m.s, n:m.n || 0, p:m.p || 0, x:m.x == null ? F.x : m.x, t:0});
  if(!remote) kfSend();
  const J = kfSeal('jump'), S = kfSeal('strong');
  if(F.r !== r0){
    const i = Math.min(2, F.r - 1);
    sfx.good(); sfx.sparkle();
    const at = F.r === 4 ? S : J; if(at) burst(TEX.star, rsAt(at.x, at.y + 1), 12, 2, 0.28);
    if(F.r === 4){ kfFree(); return; }
    floatText(L(`Поймали! 🌿 ${F.r}/3`, `Caught it! 🌿 ${F.r}/3`), rsAt(kfMid(i), 2.3), '#2F9E72');
    if(F.r === 3) floatText(L('Меняемся: лови ты!', 'Swap: you catch now!'), rsAt(kfMid(2) + 1, 3.1), '#D9527E');
    Q.hintT = now + 0.2;
  } else if(F.s === 1 && !F.k && F.r < 3){ sfx.pop(); burst(TEX.puff, rsAt(F.x, -4, 0.6), 10, 1.4, 0.35); floatText(L('Есть! 🌿', 'Got it! 🌿'), rsAt(F.x, -3), '#2F9E72'); }
  else if(F.s === 2){ sfx.whoosh(); floatText(L('Лови! 🤾', 'Catch! 🤾'), rsAt(F.x, F.r === 3 ? 2.4 : 0.9), '#3E8DB8'); if(solo && Q.me.role === (F.r === 3 ? 'jump' : 'strong')) rsSwap(); }
  else if(F.s === 3){ sfx.plop(); burst(TEX.puff, rsAt(F.x, RS_WS + 0.1, 0.5), 6, 1.2, 0.3); floatText(L('Плюх! Ещё разок', 'Splash! Once more'), rsAt(F.x, 0.9), '#6B6A7E'); if(solo && Q.me.role === (F.r === 3 ? 'strong' : 'jump')) rsSwap(); }
}
function kfThud(){   // топнули: льдинка присела, корешок внизу качнулся
  const F = KFW.fs, h = KFW.hop[F.r], need = KF_ROPE[F.r].stomp;
  h.dip = 1; sfx.thud(); KFW.rootT = now + 0.5;
  burst(TEX.puff, rsAt(KF.roots[F.r], -4, 0.6), 5, 1, 0.3);
  const done = F.n >= need;
  floatText(done ? L('Отпустила! 🌿', 'It let go! 🌿') : L(`Топ! ${F.n}/${need}`, `Stomp! ${F.n}/${need}`), rsAt(kfMid(F.r), 1.9), done ? '#2F9E72' : '#3E8DB8');
  if(done){ sfx.ding(); Q.hintT = now + 0.2; if(Q.mode === 'solo' && Q.me.role === 'jump') rsSwap(); }
}
function kfPluck(p){
  const F = KFW.fs; if(F.r > 2 || F.s !== 0 || now - (p.kfT || 0) < 0.25) return;
  p.kfT = now; KFW.rootT = now + 0.4; sfx.rub();
  if(F.n < KF_ROPE[F.r].stomp){ if(now > (p.kfSay || 0)){ p.kfSay = now + 1.5; floatText(L('Держится! Топните сверху 🦘', 'Stuck! Stomp up there 🦘'), rsAt(p.x, p.y + 1.6), '#6B6A7E'); } return; }
  F.p++; burst(TEX.puff, rsAt(KF.roots[F.r], -4.1, 0.6), 5, 1.2, 0.3);
  if(F.p >= KF_ROPE[F.r].pull) kfTo({r:F.r, k:0, s:1, x:p.x}); else kfSend();
}
function kfToss(p){
  const F = KFW.fs; if(F.r > 2 || F.s !== 1) return;
  if(!kfOnHop(kfSeal('jump'), F.r)){ if(now > (p.kfSay || 0)){ p.kfSay = now + 1.5; sfx.tick(); floatText(L('Подождём Прыгуна на льдинке 🦘', 'Wait for the jumper on the floe 🦘'), rsAt(p.x, p.y + 1.7), '#6B6A7E'); } return; }
  kfTo({r:F.r, k:F.k, s:2, x:p.x});
}
const kfByLoop = p => !!p && !p.bub && p.x > KF.hop[2][1] && Math.abs(p.x - KF.loopX) < 1.2 && p.y > -1.6;
function kfLoop(p){
  const F = KFW.fs; if(F.r !== 3 || F.s !== 1) return;
  if(!kfByLoop(kfSeal('strong'))){ if(now > (p.kfSay || 0)){ p.kfSay = now + 1.5; sfx.tick(); floatText(L('Подождём Силача у водоворота 💪', 'Wait for the strong one by the whirlpool 💪'), rsAt(p.x, p.y + 1.7), '#6B6A7E'); } return; }
  kfTo({r:3, k:F.k, s:2, x:p.x});
}
// где водоросль летит: вверх к льдинке, замерла над ней, мимо — в воду рядом; петля — дугой вниз к Силачу
function kfFly(){
  const F = KFW.fs, T = KF_FLY*(Q.mode === 'solo' ? 1.5 : 1), u = Math.min(1, F.t/T), mix = (a, b, k) => a + (b - a)*Math.max(0, Math.min(1, k));
  if(F.r === 3) return {u, T, x:mix(F.x, KF.loopX, u/0.45), y:u < 0.45 ? mix(1.2, 0.95, u/0.45) + Math.sin(u/0.45*Math.PI)*1.1 : mix(0.95, RS_WS, (u - 0.8)/0.2)};
  const up = KF_ROPE[F.r].up, a = mix(0, 1, u/0.5);
  return {u, T, x:u < 0.75 ? mix(F.x, kfMid(F.r), u/0.5) : mix(kfMid(F.r), KF.roots[F.r], (u - 0.75)/0.25), y:u < 0.75 ? mix(-0.4, up, Math.sin(a*Math.PI/2)) : mix(up, RS_WS, ((u - 0.75)/0.25)**2)};
}
function kfSwirlStep(dt){
  const W = KFW, F = W.fs, host = Q.mode !== 'net' || net.host, go = Q.st === 'go';
  W.spin += dt*(W.sw === 1 ? 4 + Math.min(3, F.r)*1.3 : 0.6);   // чем ближе верёвка, тем быстрее кружит
  W.swirl.rotation.y = -W.spin;
  W.hop.forEach((h, i) => {   // льдинки финала всплывают и приседают, когда топают
    if(h.k < 1){
      h.k = Math.min(1, h.k + dt*1.1); h.g.visible = true;
      if(h.k >= 1) for(const p of rsBoth()) if(rsLocal(p) && p.inW && p.x + RS_HW > h.s.x0 && p.x - RS_HW < h.s.x1 && p.y + RS_H > h.s.y0) p.y = h.s.y0 - RS_H - 0.05;   // кто был под ней — чуть глубже
    }
    h.dip = Math.max(0, h.dip - dt*4);
    h.g.position.y = RS_POS.y - (1 - ease.out(h.k))*2 - Math.sin(h.dip*Math.PI)*0.13 + Math.sin(now*1.7 + i)*0.015;
    h.g.rotation.z = Math.sin(now*1.3 + i*2)*0.015;
  });
  W.links.forEach((o, i) => { o.visible = F.r > i; });
  if(W.sw !== 1) return;
  W.roots.forEach((g, i) => {
    g.visible = i > F.r || (i === F.r && F.s === 0);
    const loose = i === F.r && F.n >= KF_ROPE[i].stomp;
    g.gl.visible = i === F.r; g.gl.material.opacity = loose ? 0.95 : 0.4 + Math.sin(now*4)*0.2;
    g.rotation.z = i === F.r && (W.rootT > now || loose) ? Math.sin(now*(loose ? 16 : 26))*0.16 : Math.sin(now*1.2 + i)*0.05;
  });
  if(!go) return;
  F.t += dt;
  const J = kfMine('jump'), S = kfMine('strong');
  // топает Прыгун: приземлился на свою льдинку
  if(J){
    const on = F.r < 3 && kfOnHop(J, F.r);
    if(on && J.kfUp && F.s === 0 && F.n < KF_ROPE[F.r].stomp){ F.n++; kfSend(); kfThud(); }
    J.kfUp = J.air && (J.kfUp || J.vy < -2);
  }
  // водоросль: в лапах, летит, плавает
  const it = W.item, hold = F.r === 3 ? kfSeal('jump') : kfSeal('strong');
  let ix = null, iy = 0;
  if(F.s === 1 && hold){ ix = hold.x; iy = hold.y + 1.15; }
  else if(F.s === 2){
    const f = kfFly(); ix = f.x; iy = f.y;
    const c = F.r === 3 ? S : J;   // ловит только тот, кто выпрыгнул
    if(c && !c.bub && c.air && !c.inW && f.u > 0.2 && Math.abs(c.x - f.x) < 1 && Math.abs(c.y + 0.6 - f.y) < 0.9){ it.visible = false; kfTo(F.r === 3 ? {r:4, s:0} : {r:F.r + 1, s:F.r === 2 ? 1 : 0}); return; }
    if(c && f.u >= 1) kfTo({r:F.r, k:F.k, s:3, x:f.x});
  } else if(F.s === 3){
    ix = F.x; iy = RS_WS + 0.1 + Math.sin(now*3)*0.05;
    if(F.r === 3){ if(J && F.t > 0.7) kfTo({r:3, k:F.k + 1, s:1}); }   // петлю вытянули обратно
    else if(S && S.inW && F.t > 0.3 && Math.abs(S.x - F.x) < 1.1 && S.y > -1.8) kfTo({r:F.r, k:F.k + 1, s:1, x:S.x});
  }
  it.visible = ix != null;
  if(it.visible){ it.position.copy(rsAt(ix, iy, 1.2)); it.scale.setScalar(1); it.rotation.set(0, 0, F.s === 2 ? now*7 : Math.sin(now*3)*0.15); }
  // петля на длинной верёвке
  W.rope.visible = F.r === 3 && it.visible;
  if(W.rope.visible){
    const a = rsAt(kfMid(2), 0.46, 0.95), b = it.position;
    W.rope.position.copy(a).lerp(b, 0.5); W.rope.scale.set(1, a.distanceTo(b), 1);
    W.rope.quaternion.setFromUnitVectors(new V3(0, 1, 0), b.clone().sub(a).normalize());
  }
  if(Q.mode === 'net' && (W.sendT -= dt) <= 0){ W.sendT = 1; kfSend(); }
  // льдины из водоворота плывут под водой: задела — отталкивает (со второй льдинки, дальше — чаще)
  if(host && F.r > 0 && F.r < 3 && (W.chunkT -= dt) <= 0){ W.chunkT = KF_CHUNK.every/F.r*(0.8 + Math.random()*0.4); kfChunk(++W.chunkId, -1.3 - Math.random()*2.6); }
  for(let i = W.chunks.length - 1; i >= 0; i--){
    const c = W.chunks[i];
    c.x -= KF_CHUNK.v*dt; c.o.position.copy(rsAt(c.x, c.y + Math.sin(now*3 + c.id)*0.1, 0.2)); c.o.rotation.z += dt*2;
    let gone = c.x < KF.berg2[1] + 0.4;
    if(!gone && S && S.inW && !(S.kfBump + 1 > now) && Math.abs(S.x - c.x) < 0.65 && c.y > S.y - 0.25 && c.y < S.y + RS_H + 0.1){ gone = true; S.kfBump = now + 0.25; sfx.boing(); floatText(L('Бум! 🧊', 'Bump! 🧊'), rsAt(S.x, S.y + 1.3), '#3E8DB8'); }
    if(gone){ burst(TEX.puff, rsAt(c.x, c.y, 0.4), 6, 1.2, 0.3); kfRoot.remove(c.o); W.chunks.splice(i, 1); }
  }
}
function kfChunk(id, y, remote){
  const W = KFW; if(W.chunks.some(c => c.id === id)) return;
  const o = addOutline(new THREE.Mesh(new THREE.DodecahedronGeometry(0.3), toon(0xA9CBE0)), 1.08); kfRoot.add(o);
  W.chunks.push({id, o, x:KF.swirl.x - 0.5, y});
  if(!remote && Q.mode === 'net') netSend({t:'qkfch', id, y:+y.toFixed(2)});
}
// Пинг в финале «в ногу»: топает, только когда ты нырнул; дёргает, только когда ты натопал; ловит то, что бросил ты. Стоишь — зовёт
function kfCall(p, t){ if(now > (p.aiCall || 0)){ if(p.aiCall) floatText(t, rsAt(p.x, p.y + 1.6), '#D9527E'); p.aiCall = now + (p.aiCall ? 4 : 2.5); } }
function kfRopeS(p){
  const F = KFW.fs, me = Q.me, far = true;
  if(F.r === 3){
    const f = F.s === 2 ? kfFly() : null, near = Math.abs(p.x - KF.loopX) < 0.5;
    if(near && F.s === 1) kfCall(p, L('Бросай петлю 🤾, я поймаю!', 'Throw the loop 🤾, I\'ll catch it!'));
    return {tx:KF.loopX, far, dive:p.x < KF.hop[2][1] + 0.3, jump:!!f && f.u > 0.4 && f.u < 0.8};
  }
  const rx = KF.roots[F.r], at = Math.abs(p.x - rx) < 0.6;
  if(F.s === 0){
    const loose = F.n >= KF_ROPE[F.r].stomp;
    if(at && p.y < -3.6 && !loose) kfCall(p, kfOnHop(me, F.r) ? L('Топай по льдинке! ⬆️', 'Stomp on the floe! ⬆️') : L('Прыгай на льдинку! 🦘', 'Jump onto the floe! 🦘'));
    return {tx:rx, far, dive:true, act:loose && at && p.y < -3.6 && now - (p.kfT || 0) > 0.32 ? 'pluck' : null};
  }
  if(F.s === 1){
    const on = kfOnHop(me, F.r), up = p.y > -1.5;
    if(up && !on) kfCall(p, L('Встань на льдинку — брошу! 🌿', 'Get on the floe — I\'ll toss it! 🌿'));
    return {tx:rx, far, act:up && on && F.t > 0.2 ? 'toss' : null};
  }
  return {tx:F.s === 3 ? F.x : rx, far};
}
function kfRopeJ(p){
  const F = KFW.fs, me = Q.me, i = Math.min(2, F.r), c = kfMid(i), far = true;
  if(!kfOnHop(p, i)){   // к своей льдинке: прыжок у края
    const from = p.ground && (p.ground.k === 'hop' || p.y > 1.3);
    return {tx:c, far, jump:!!from && KF.hop.concat([KF.berg2]).some(b => p.x > b[1] - 0.35 && p.x < b[1] + 0.45), up:p.inW};
  }
  if(F.r === 3){
    const by = kfByLoop(me); if(!by && F.s === 1) kfCall(p, L('Плыви к Пуговке — брошу петлю!', 'Swim to Button — I\'ll throw the loop!'));
    return {tx:c, far, act:by && F.s === 1 && F.t > 0.8 ? 'loop' : null};
  }
  if(F.s === 0 && F.n < KF_ROPE[i].stomp){
    const dive = me.inW && me.y < -2 && Math.abs(me.x - KF.roots[i]) < 2.5;
    if(!dive) kfCall(p, L('Ныряй к водоросли ⬇️, я топаю!', 'Dive to the kelp ⬇️, I\'ll stomp!'));
    return {tx:c, far, jump:dive};
  }
  if(F.s === 1 && me.y > -1.6) kfCall(p, L('Бросай мне! 🤾', 'Toss it to me! 🤾'));
  return {tx:c, far, jump:!p.air && F.s === 2 && kfFly().u > 0.28 && kfFly().u < 0.7, up:F.r === 2};
}
function kfLever(i){
  const at = i ? KF.gate : KF.wall;
  wait(0.5).then(() => { if(Q) floatText(i ? L('Водоросли расступились!', 'The kelp moved aside!') : L('Стена уходит в песок!', 'The wall sinks into the sand!'), rsAt((at.x0 + at.x1)/2, i ? -1.6 : 1.6), '#3E8DB8'); });
}

/* ---------- Пуговка и мама ---------- */
function kfOtter(sc){ const g = DV_MAKE.otter(); g.scale.setScalar(sc); return g; }
function kfSetup(){
  const pup = kfOtter(0.85), mom = kfOtter(1.45);
  kfRoot.add(pup); kfRoot.add(mom);
  Q.pup = {o:pup, x:KF.pup, z:0.45, tx:null, happy:0, callT:now + 3};
  Q.kfMom = {o:mom, x:KF.swirl.x, z:0.2, up:-2.2, tx:null};
  mom.visible = false;
  Q.fam = null;
}
function kfStep(dt, go){
  const P = Q.pup; if(!P) return;
  if(P.tx != null) P.x += (P.tx - P.x)*Math.min(1, dt*1.8);
  if(KFW.sw === 1){   // водоворот кружит (каждый считает сам — это только картинка)
    const a = KFW.spin*0.45, k = Math.min(1, dt*2.5), R = KF.swirl.r;
    P.x += (KF.swirl.x + Math.cos(a)*R - P.x)*k; P.z += (Math.sin(a)*0.8 - P.z)*k;
  } else P.z += (0.45 - P.z)*Math.min(1, dt*4);
  const bob = Math.sin(now*2.2)*0.05, hop = P.happy > now ? Math.abs(Math.sin(now*9))*0.18 : 0;
  P.o.position.copy(rsAt(P.x, RS_WS + 0.15 + bob + hop + (P.onMom ? 0.4 : 0), P.z));
  P.o.rotation.z = Math.sin(now*1.3)*0.1 + (KFW.knot < KF_KNOT ? Math.sin(now*6)*0.08 : 0);
  P.o.rotation.y = KFW.sw === 1 ? -KFW.spin*0.45 : 0;
  if(!Q.cage && !KFW.sw && now > P.callT && Q.me.x > 44){ P.callT = now + 4 + Math.random()*2; floatText(L('Ма-ма! Я запутался!', 'Mo-om! I\'m tangled!'), rsAt(P.x, 1.1), '#6B6A7E'); sfx.mama(); }
  const M = Q.kfMom;
  if(M.tx != null){ M.x += (M.tx - M.x)*Math.min(1, dt*1.5); M.up *= Math.exp(-dt*3.5); }
  M.o.position.copy(rsAt(M.x, RS_WS + 0.1 + M.up + Math.sin(now*2 + 1)*0.05, M.z));
  if(KFW.sw === 2 && P.onMom) KFW.item.position.copy(rsAt(M.x - 0.1, RS_WS + 0.3, M.z + 0.1));
  M.o.rotation.y = M.x > P.x + 0.3 ? Math.PI : 0;
  M.o.rotation.z = Math.sin(now*1.2)*0.06;
  // над айсбергом жемчужинка: подскажем Прыгуну (один раз)
  const me = Q.me;
  if(go && !kfPearlDone(0) && !Q.said.has('pearlK') && me.role === 'jump' && me.ground && Math.abs(me.y - KF.berg[3]) < 0.05 && me.x > KF.berg[0] && me.x < KF.berg[1]){
    Q.said.add('pearlK'); mgHint(L('Над айсбергом жемчужинка! Прыжок и ещё раз ⬆️⬆️', 'A pearl above the iceberg! Jump, then once more ⬆️⬆️')); Q.hintT = now + 5;
  }
}
const kfPearlDone = i => Q.pearl[i] || (rsResc().pearls.kelp || []).includes(i);
async function kfFree(remote){
  if(Q.cage) return;
  Q.cage = true; Q.st = 'end'; if(Q.actB) Q.actB.hidden = true;
  if(!remote && Q.mode === 'net') netSend({t:'qkffree'});
  const P = Q.pup, M = Q.kfMom, W = KFW;
  W.sw = 2; W.rope.visible = W.item.visible = false;
  for(const r of W.roots) r.visible = false;
  for(const c of W.chunks) kfRoot.remove(c.o);
  W.chunks.length = 0;
  tween(1.2, k => W.swirl.scale.setScalar(Math.max(0.01, 1 - k)), ease.io).then(() => { W.swirl.visible = false; });
  mgHint(L('Поймали! Водоворот стих… Кто это там? 👀', 'Got him! The whirlpool calmed down… Who\'s that? 👀')); sfx.good();
  Q.photoX = KF.momTo - 1.4;
  for(const p of [Q.me, Q.pal]) if(p && rsLocal(p) && !p.gone){ p.auto = p.role === 'jump' ? KF.hop[2][1] - 0.5 : KF.momTo - 1.5; if(p.bub) rsRevive(p); }
  await wait(0.6); if(!Q) return;
  M.o.visible = true; M.tx = KF.momTo; sfx.splash(); burst(TEX.puff, rsAt(M.x, 0.1, 0.5), 14, 2, 0.4);
  floatText(L('Пуговка!', 'Button!'), rsAt(KF.momTo, 1.4), '#D9527E');
  await wait(1.1); if(!Q) return;
  mgHint(L('Мама так спешила, что закрутила море! 🌀', 'Mom was in such a hurry, she made the sea spin! 🌀'));
  P.tx = KF.momTo; P.happy = now + 1;
  await wait(0.8); if(!Q) return;
  P.onMom = true; W.item.visible = true; W.item.rotation.set(1.3, 0, 0); W.item.scale.set(2.3, 1.5, 1.6); sfx.purr(); sfx.hug();
  burst(TEX.heart, rsAt(KF.momTo, 0.4), 18, 2.4, 0.34);
  floatText(L('Мама!', 'Mom!'), rsAt(KF.momTo, 1.4), '#D9527E');
  floatText(L('Завернёмся в водоросли — и не уплывём 💗', 'Wrapped in kelp, we won\'t drift apart 💗'), rsAt(KF.momTo, 2.2), '#D9527E');
  for(const p of [Q.me, Q.pal]) if(p && !p.gone){ p.m.flap = 1; setMood(p.m, 'happy'); }
  await wait(2.4); if(!Q) return;
  Q.end = 'win';
}

/* ---------- Пинг в море ---------- */
function kfAI(p, dt){ return p.role === 'jump' ? kfAIJ(p) : kfAIS(p); }
// Силач: рычаг на дне, под льдину, под течением глубоко, корешок
function kfAIS(p){
  const me = Q.me, W = KFW, K = KF;
  if(Q.cage) return {tx:p.x};
  if(!W.levers[0].on){
    const l = K.levers[0];
    if(Math.abs(p.x - l.x) < 0.5 && p.y < -3.9) rsLever(0);
    return {tx:l.x, dive:p.inW};
  }
  if(p.x < K.sheet[0] - 1.2){
    if(!W.levers[1].on || W.gate.k < 0.9) return {tx:Math.max(p.x, 15.2)};   // ждём у айсберга
    return {tx:K.sheet[0] + 1, dive:p.inW && p.x > 15};                      // под айсберг и под льдину
  }
  if(p.x < K.flow[1] + 0.5){
    if(!kfPearlDone(1) && p.x > K.flow[0]){ const P = K.pearls[1]; return {tx:P.x, dive:true}; }
    return {tx:K.flow[1] + 2, dive:p.inW && p.x < K.flow[1]};
  }
  if(W.knot < KF_KNOT){
    const n = K.knot, at = Math.abs(p.x - n.x) < 0.6 && p.y < -3.8;
    return {tx:n.x, dive:true, act:at ? 'knot' : null};
  }
  if(W.sw === 1) return kfRopeS(p);
  return {tx:Math.min(me.x - 1.2, 54)};
}
// Прыгун: на айсберг к рычагу, по толстой льдине, по льдинкам через течение, к колокольчику
function kfAIJ(p){
  const me = Q.me, W = KFW, K = KF;
  if(Q.cage) return {tx:p.x};
  const onTop = b => p.ground && !p.air && Math.abs(p.y - b[3]) < 0.05 && p.x > b[0] - 0.3 && p.x < b[1] + 0.3;
  if(p.x < K.wall.x1 + 0.3 && W.wall.k < 0.9) return {tx:10.5};
  if(!W.levers[1].on){
    const l = K.levers[1];
    if(onTop(K.berg)){ if(Math.abs(p.x - l.x) < 0.5) rsLever(1); return {tx:l.x}; }
    return {tx:K.berg[0] + 0.5, up:true};   // у айсберга сам выпрыгнет (kfPre), на макушке — ещё раз
  }
  if(p.x < K.sheet[1] - 0.3){
    if(onTop(K.berg)) return {tx:K.sheet[0] + 1.5, jump:p.x > K.berg[1] - 0.45, up:true};
    return {tx:K.sheet[1] - 0.2, up:true};
  }
  if(p.x < K.flow[1] + 0.5){
    if(onTop(K.sheet)) return {tx:K.floes[0][0] + 0.8, jump:p.x > K.sheet[1] - 0.15, up:true};
    for(let i = 0; i < K.floes.length; i++){
      const f = K.floes[i], nx = K.floes[i + 1];
      if(onTop(f)) return nx ? {tx:nx[0] + 0.7, jump:p.x > f[1] - 0.3, up:true} : {tx:K.berg2[0] - 0.8, jump:p.x > f[1] - 0.3};
    }
    if(p.air) return {tx:p.x + 1.5, up:true};
    return {tx:p.x - 1, up:true};   // в воде: течение несёт к льдинке — выпрыгнет на неё
  }
  if(W.sw === 1) return kfRopeJ(p);
  if(!W.rung){
    if(onTop(K.berg2)) return {tx:K.bell.x, act:Math.abs(p.x - K.bell.x) < 0.5 ? 'bell' : null};
    return {tx:K.berg2[0] + 0.5, up:true};
  }
  return {tx:p.x};
}

/* ---------- подсказки ---------- */
function kfSec(p){
  if(Q.cage) return 7;
  const x = p.x, W = KFW;
  if(W.sw === 1){ const F = W.fs; return F.r === 3 ? 14 : F.s === 0 ? (p.role === 'strong' && F.n >= KF_ROPE[F.r].stomp ? 12 : 11) : 13; }
  if(x > KF.flow[1] + 0.5) return 6;
  if(x > KF.flow[0] - 0.5) return 5;
  if(x > KF.sheet[0] - 0.5) return W.levers[1].on ? 4 : 3;
  if(x > KF.wall.x1) return W.levers[1].on ? 4 : 3;
  if(x > 4.2) return W.levers[0].on ? 10 : 1;
  return 0;
}
function kfHint(sec, role){
  const n = Q.pal && !Q.pal.gone ? Q.pal.name : '', J = role === 'jump', solo = Q.mode === 'solo';
  const nJ = solo ? L('Прыгун', 'the jumper') : n, nS = solo ? L('Силач', 'the strong one') : n;
  switch(sec){
    case 0: return L('Калан-малыш Пуговка потерялся в подводном лесу! Силач ныряет ⬇️, Прыгун высоко выпрыгивает из воды ⬆️⬆️', 'Button the baby sea otter is lost in the kelp forest! The strong one dives ⬇️, the jumper leaps high out of the water ⬆️⬆️');
    case 1: return J ? L(`Ледяная стена до самого дна! ${nS} нырнёт и потянет рычаг на дне`, `An ice wall down to the bottom! ${nS} dives and pulls the lever on the seabed`)
      : L('Ледяная стена до самого дна! Нырни ⬇️ и потяни рычаг на дне 🔧', 'An ice wall down to the bottom! Dive ⬇️ and pull the lever on the seabed 🔧');
    case 3: return J ? L(`Запрыгни на айсберг: из воды ⬆️ и ещё раз ⬆️. Потяни рычаг 🔧 — водоросли подо льдом откроются для ${ruOf(nS)}`, `Jump onto the iceberg: out of the water ⬆️ and again ⬆️. Pull the lever 🔧 — the kelp under the ice opens for ${nS}`)
      : L(`Подо льдом — ворота из водорослей. ${nJ} откроет их рычагом на айсберге, а ты ныряй под айсберг ⬇️`, `Kelp gates under the ice. ${nJ} opens them with the lever on the iceberg — you dive under the iceberg ⬇️`);
    case 4: return J ? L('Толстая льдина! Запрыгни наверх и иди по ней ➡️', 'Thick ice! Jump on top and walk across ➡️')
      : L('Нырни под айсберг и толстую льдину ⬇️ и плыви ➡️', 'Dive under the iceberg and the thick ice ⬇️ and swim ➡️');
    case 5: return J ? L('Сильное течение! Прыгай с льдинки на льдинку ⬆️', 'A strong current! Hop from floe to floe ⬆️')
      : L('Наверху сильное течение! Нырни поглубже ⬇️ — там тихо', 'A strong current up top! Dive deeper ⬇️ — it\'s calm down there');
    case 6: return J ? L(`Пуговка запутался! Запрыгни на айсберг и позвони в колокольчик 🔔 — мама услышит. А ${nS} распутает водоросли`, `Button is tangled! Jump onto the iceberg and ring the bell 🔔 — mom will hear. ${nS} untangles the kelp`)
      : L(`Пуговку держат водоросли! Нырни к корешку на дне и распутай 🌿🌿🌿. А ${nJ} позовёт маму колокольчиком`, `Kelp is holding Button! Dive to the root on the seabed and untangle it 🌿🌿🌿. ${nJ} calls mom with the bell`);
    case 7: return L('Пуговка нашёл маму! 💗', 'Button found his mom! 💗');
    case 11: return J ? L('Пуговку закружило! Топай по льдинке ⬆️⬆️ — водоросль внизу отпустит', 'Button is spinning! Stomp on the floe ⬆️⬆️ — the kelp below lets go')
      : L(`Сплетём верёвку для Пуговки! Ныряй ⬇️ к светящейся водоросли, а ${nJ} топнет сверху`, `Let's make a rope for Button! Dive ⬇️ to the glowing kelp while ${nJ} stomps above`);
    case 12: return L('Отпустила! Дёргай 🌿🌿', 'It let go! Pull 🌿🌿');
    case 13: return J ? L('Лови водоросль в прыжке ⬆️', 'Jump and catch the kelp ⬆️') : L(`Всплывай и бросай водоросль вверх 🤾 — ${nJ} поймает`, `Swim up and toss the kelp 🤾 — ${nJ} catches it`);
    case 14: return J ? L(`Теперь бросаешь ты! Нажми 🤾, когда ${nS} у водоворота`, `Your turn to throw! Press 🤾 when ${nS} is by the whirlpool`)
      : L('А теперь лови ты! Подплыви к Пуговке и выпрыгни за петлёй ⬆️', 'Now you catch! Swim to Button and leap for the loop ⬆️');
  }
  return '';
}
function kfStuck(dt){
  const me = Q.me, pal = Q.pal; if(!pal || pal.gone || Q.mode === 'solo' || me.bub) return;
  let key = '', say = '';
  if(me.x > KF.flow[1] + 0.5 && !Q.cage && KFW.knot >= KF_KNOT && !KFW.rung && me.role === 'strong'){ key = 'stuckK'; say = L(`Распутали! Теперь ${pal.name} позвонит в колокольчик 🔔`, `Untangled! Now ${pal.name} rings the bell 🔔`); }
  Q.stuckT = say ? (Q.stuckT || 0) + dt : 0;
  if(Q.stuckT > 2 && !Q.said.has(key)){ Q.said.add(key); mgHint(say); Q.hintT = now + 5; }
}
function kfCam(){
  const me = Q.me;
  if(Q.cage) return null;
  if(KFW.sw === 1) return KFW.spin < 11 ? [57.3, -0.7, 1.5] : [Math.max(me.x - 4.2, Math.min(me.x + 4.2, kfMid(Math.min(2, KFW.fs.r)) + (KFW.fs.r > 2 ? 1.6 : 1.9))), -0.8, 1.15];   // сначала — кого спасаем, потом ближе
  if(me.x > KF.flow[1] + 0.5) return [(KF.bell.x + KF.knot.x)/2, -0.6, 1.2];
  return null;
}
function kfWire(){
  netOn('qknot', m => { if(Q && Q.L.id === 'kelp') kfKnot(true, m.n); });
  netOn('qbell', () => { if(Q && Q.L.id === 'kelp') kfBell(true); });
  netOn('qkffree', () => { if(Q && Q.L.id === 'kelp') kfFree(true); });
  const on = (t, f) => netOn(t, m => { if(Q && Q.L.id === 'kelp') f(m); });
  on('qkfsw', () => kfSwirl(true));
  on('qkfl', kfHear);
  on('qkfch', m => kfChunk(m.id, m.y, true));
}

RS_LVS.kelp = {id:'kelp', ic:'🌿', name:() => L('Подводный лес', 'Kelp forest'),
  say:() => L('Калан-малыш запутался в водорослях. Силач ныряет, Прыгун выпрыгивает высоко: стена до дна, толстая льдина, течение — и колокольчик для мамы.', 'A baby sea otter is tangled in the kelp. The strong one dives, the jumper leaps high: a wall to the seabed, thick ice, a current — and a bell for mom.'),
  root:kfRoot, ground:KF.ground, walls:KF.walls, more:[KF.berg, KF.berg2, KF.sheet, ...KF.floes], water:KF.water,
  pearls:KF.pearls, pearlO:null,
  W:() => KFW, build:kfBuild, reset:kfReset, solids:kfSolids, world:kfWorld, pre:kfPre, flow:kfFlow, lever:kfLever,
  act:kfAct, doAct:kfDoAct, cam:kfCam,
  ai:kfAI, sec:kfSec, hint:kfHint, step:kfStep, stuck:kfStuck, wire:kfWire,
  setup:kfSetup,
  clean(){ if(Q.pup) kfRoot.remove(Q.pup.o); if(Q.kfMom) kfRoot.remove(Q.kfMom.o); for(const c of KFW.chunks) kfRoot.remove(c.o); KFW.chunks.length = 0; },
  endX:KF.momTo - 1.4, photoY:-0.2,
  photo:() => L('Пуговка и мама-калан', 'Button and his sea otter mom'),
  endTtl:() => L('Пуговка нашёл маму! 💗', 'Button found his mom! 💗'),
  endSay:() => L('Малыш-калан снова держит маму за лапку — всё благодаря вам 🦦', 'The baby otter is holding mom\'s paw again — all thanks to you 🦦')
};
