/* ---------------- 🏥 Больница прямо на острове: прототип («единый остров», заход 3) ----------------
   Работает только по ?hosp=island (HOSP_ISL в world.js); без флага ни одна функция отсюда не зовётся.
   Приём тот же, что с уголком малыша, но наоборот: игры больницы считают от начала координат, поэтому переехал не она,
   а остров — ISL_POS (js/pet.js) ставит его так, что льдина больницы стоит у южного берега, в HOSP_AT. Пациенты, гости,
   «Скорая», лупа и лечение не переписаны: слева, справа и впереди льдины — море, сзади — остров.
   Вход: подошла к крыльцу (hiPorch) → «Больница ▶» → камера приближается (camEase), малыш садится у скамейки (HI_SEAT) и ждёт.
   Фон: за пациентом остров уходит в голубую дымку (hiFog), звёздочки спрятаны — белый тюлень не теряется на белом снегу.
   Выход: кнопка 🏝️ в любой миг → камера отъезжает, малыш сам выходит на крыльцо (hiWalkOut) — не в уголок и без вспышки.
   Пока гуляем, пациента видно с острова: hiRest сажает его на место, если ушли посреди прыжка.
   Подключается после island.js и isledeco.js. */
const HI_SEAT = new V3(-4.3, 0.22, -5.3), HI_YAW = 0.65;   // где ждёт малыш, пока лечим: у скамейки на берегу (от центра льдины) — крупный план не закрывает
const hiW = (x, z) => [HOSP_AT[0] + x, HOSP_AT[1] + z];       // от центра льдины → координаты острова

/* ---------- что стоит на острове ---------- */
function hiPorch(g){   // крыльцо: доски с берега на льдину и два фонарика с крестиками; низкое — не спорит с пациентом впереди
  for(let i = 0; i < 4; i++) islBox(g, i % 2 ? 0xB88A5E : 0xA87B52, 1.25, 0.12, 0.5, 0, 0.05, -0.5 + i*0.54, 1.02);
  const pink = new THREE.MeshBasicMaterial({color:0xFF6F95});
  for(const x of [-1, 1]){
    islCyl(g, 0x8C6A52, 0.06, 0.07, 0.5, x, 0.25, -0.6, 10, 1.15);
    islBox(g, 0xFFFDF8, 0.38, 0.38, 0.38, x, 0.62, -0.6, 1.06);
    for(const z of [-0.8, -0.4]) for(const [w, h] of [[0.26, 0.09], [0.09, 0.26]]){ const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, 0.03), pink); b.position.set(x, 0.62, z); g.add(b); }
  }
}
function hiBuild(G){   // по чему ходим у больницы; на месте старой — снежный холм, на нём осталась звёздочка
  const [hx, hz] = HOSP_AT, old = [-22, -19];
  const m = addOutline(new THREE.Mesh(new THREE.SphereGeometry(2.6, 32, 16, 0, Math.PI*2, 0, Math.PI/2), toon(0xC4D2E4)), 1.02); m.position.set(old[0], islTerrain(...old), old[1]); G.add(m);
  ISL_SOLID.push({dome:true, x:old[0], z:old[1], r:2.6, y:islTerrain(...old)},
    {cyl:true, x:hx, z:hz, r:3.25, h:0.25},                                   // льдина
    {dome:true, x:hx + IGLOO_POS.x, z:hz + IGLOO_POS.z, r:1.1, y:0.25},       // домик больницы
    {cyl:true, x:hx, z:hz, r:0.95, h:2.0, on:() => !!S && S.seal.root.parent && S.seal.root.visible && S.seal.root.position.lengthSq() < 0.5});   // пациент: сквозь него не ходим
}

/* ---------- малыш рядом с доктором ---------- */
let hiTwin = null, hiOut = false, hiSat = false, hiMove = null, hiHeld = null;
const hiCan = () => !!petSeal && !!save.pet && !petSeal.sleeping;
const hiNear = s => s.root.position.length() < 12;   // малыш у крыльца
function hiSit(){   // дошлёпать до своего места у пациента (ведёт hiTick: пауза больницы его не касается)
  if(!hiCan()) return;
  const r = petSeal.root, d = r.position.distanceTo(HI_SEAT);
  hiSat = true; hiMove = {from:r.position.clone(), yaw:r.rotation.y, t:0, dur:Math.max(0.3, Math.min(1.6, d*0.22))};
}
function hiTick(dt){
  if(hiPin){ if(S === hiPin && S.stage === 'arriving') hiPose(); else hiPin = null; }
  const s = petSeal; if(!s) return;
  if(hiTwin){   // «малыш в гости»: это тот же малыш — у скамейки его пока нет, а на прогулке он с нами
    const on = extraSeals.has(hiTwin), away = petMode;
    s.root.visible = !on || away; hiTwin.root.visible = !away; if(!on) hiTwin = null;
  }
  if(ISL || petMode && !hiMove) return;
  if(!petMode) s.bubble.visible = false;   // пока лечим, в кадре один пузырь — пациента
  if(!hiMove) return void (hiSat && S && S.stage === 'cured' && (s.happyUntil = now + 1));
  const m = hiMove, r = s.root; m.t = Math.min(1, m.t + dt/m.dur);
  r.position.lerpVectors(m.from, HI_SEAT, m.t); r.position.y = m.from.y + (HI_SEAT.y - m.from.y)*m.t + Math.abs(Math.sin(m.t*Math.PI*4))*0.12;
  const go = Math.atan2(HI_SEAT.x - m.from.x, HI_SEAT.z - m.from.z), a = m.t < 0.8 ? go : HI_YAW, d = Math.atan2(Math.sin(a - r.rotation.y), Math.cos(a - r.rotation.y));
  r.rotation.y += d*Math.min(1, dt*10);
  if(m.t >= 1 && Math.abs(d) < 0.03){ r.position.copy(HI_SEAT); r.rotation.y = HI_YAW; hiMove = null; }
}

/* ---------- голубая дымка за пациентом ----------
   Раньше белый тюлень сидел на фоне моря; теперь за ним снег. Дымка начинается сразу за льдиной и плавно уходит, когда гуляем. */
const HI_HAZE = new THREE.Color(0x9AD6EE), HI_FOG = scene.fog.color.clone(), HI_LAST = HI_FOG.clone();
let hiK = 0;
function hiFog(dt){   // после islNearTick: он каждый кадр ставит обычный туман
  const on = !petMode && !ISL && !runCam.on;
  if(on && islBuilt) for(const st of islRoot.userData.stars) st.sp.visible = st.gl.visible = false;
  else if(hiStars && islBuilt) islStarsShow();
  hiStars = on;
  if(!FOG.color.equals(HI_LAST)) HI_FOG.copy(FOG.color);   // цвет сменила погода истории (stFog в story.js) — дымка поверх него
  if(!on && hiK < 0.002){ if(hiK){ hiK = 0; FOG.color.copy(HI_FOG); } HI_LAST.copy(FOG.color); return; }
  hiK = runCam.on && !ISL ? 0 : hiK + ((on ? 1 : 0) - hiK)*Math.min(1, dt*3.5);
  FOG.color.copy(HI_FOG).lerp(HI_HAZE, hiK); HI_LAST.copy(FOG.color);
  if(scene.fog !== FOG || !islRoot.visible) return;
  const D = camera.position.length();
  FOG.near = 45 + (D + 1 - 45)*hiK; FOG.far = 130 + (D + 40 - 130)*hiK;
}
let hiStars = false;

/* ---------- переходы: зовут setPetMode, goPet (js/pet.js) и isleGo (js/island.js) ---------- */
// камера рядом — едет плавно; издалека (иглу, игра из книжки) — под вспышку, как раньше
function hiSoft(on){
  if(on ? !hiOut : camera.position.length() > 36 || !$('#intro').hidden) return false;
  if(on || camOffWant.lengthSq() > 0.01) camEase();   // с острова камера уже едет (isleGo) — не начинаем заново
  return true;
}
function hiMoved(on){
  if(!on) return void (hiSat || hiSit());
  hiSat = false; hiMove = null;
  if(!hiOut && petSeal){ petSeal.root.position.copy(PET_SPOT); petSeal.root.rotation.set(0, 0, 0); }   // ушли не гулять, а в уголок
}
function hiLeave(){   // 🏝️ из больницы: даже если начали смену с первого экрана — выходим к крыльцу
  if(petMode || homeMode || !started || !shift || !hiCan() || !hiSat) return;
  if((busy || !mgRoot.hidden) && !mgCanPark()) return;
  const p = petSeal.root.position; isleFrom = {x:p.x - ISL_POS.x, z:p.z - ISL_POS.z}; hiOut = true;
}
function hiWalkOut(){
  hiOut = false; const o = islRoot.userData.pl.hosp, R = ISL.R;
  R.yaw = petSeal.root.rotation.y;
  R.goal = {p:() => o.pos, r:0.5};   // идёт сам; коснулась экрана — ведёт уже игрок
}
const hiWaits = () => { const w = mgParked && mgWho(); return w ? `🩺 ${stEsc(w.name)} ${L('ждёт', 'is waiting')}` : ''; };   // «Идём» у крыльца, если лечение на паузе

/* ---------- пауза лечения: пациента теперь видно с острова ---------- */
let hiHid = [], hiPin = null;   // пациент, чьё приплытие проматываем
function hiPose(){ const s = S.seal, r = s.root; r.position.set(0, 0.25, 0); r.rotation.y = 0; r.visible = true; s.swimming = false; s.inner.position.y = 0; }
function hiRest(){
  for(const p of extraSeals) if(p !== hiTwin && Math.hypot(p.root.position.x, p.root.position.z) > 0.5){ p.root.visible = false; hiHid.push(p); }   // «Скорая»: ещё плывёт или уже уплывает
  const r = S && S.seal.root; hiHeld = null; if(!r) return;
  if(S.stage === 'arriving'){   // уплыли смотреть остров, пока он плывёт, — доплывёт и сядет
    hiPose(); hiHeld = 'come';
  } else if(S.stage === 'cured' && r.position.lengthSq() > 0.5){ r.visible = false; hiHeld = 'gone'; }   // уже уплывал домой
}
function hiWake(){
  for(const p of hiHid) p.root.visible = true; hiHid = [];
  const was = hiHeld, s = S && S.seal; hiHeld = null; if(!s) return;
  if(was === 'gone') s.root.visible = true;
  if(was !== 'come') return;
  hiPin = S;   // приплытие проматываем: пациент уже сидит на месте (hiTick держит его там)
  const me = S, id = setInterval(() => {
    if(S !== me || S.stage !== 'arriving' || petMode) return clearInterval(id);
    for(const tw of tweens) if(tw.at === 'hosp') tw.t0 = -1e9;
  }, 15);
}
// начали с первого экрана («Начать смену»): малыш уже здесь. Ушли в уголок — setPetMode вернёт его на место
if(HOSP_ISL && hiCan()){ petSeal.root.position.copy(HI_SEAT); petSeal.root.rotation.y = HI_YAW; hiSat = true; }
