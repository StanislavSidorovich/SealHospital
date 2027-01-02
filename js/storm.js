/* ---------------- 🌪️ Великий шторм (Спринт 5, задача 7 — глава 8 «Книги острова») ----------------
   Одна угроза, с которой не подружишься: стихия. Шторм и большая вода идут на остров, и все объединяются.
   Четыре части, каждая — своя маленькая игра на 1,5–3 минуты; прошла часть — «Дальше ▶» или домой (прогресс не теряется):
   1. 🚨 Тревога — море лезет на льдину: малыши идут за тобой цепочкой в иглу. Волны катятся по полосам (чайка кричит
      «Волна!»), а дважды — во всю льдину: сухо только за спиной медведя.
   2. 🛟 Спасаем всех — открытое море, мы на плоту. Соседа подняло на гребень — коснись, летит спасательный круг; потом
      тяни верёвку пальцем вниз. Спасённые тянут вместе с тобой. Промах — акула принесёт круг обратно.
   3. 🗼 Держим маяк — волна выше стены: чиним трещины, а на волну-великана зовём друзей (Туча, акула, медведь, Клякса);
      в третий раз — всех сразу, и толкаем её вместе.
   4. 🌈 Глаз бури — темно, Клякса светит, Туча держит ветер. Подъём по винтовой лестнице маяка: 🌬️ ветер — держи палец
      на экране, иначе сдует на пару ступенек. Наверху — крути пальцем вокруг лампы → маяк загорелся, шторм уходит, радуга.
   Проиграть нельзя: ошибка откатывает чуть назад, после 2–3 промахов сами приходят друзья (мама Пипы, медведь, Туча).
   Одна, с Пингом (сам делает свою часть) или вдвоём по сети. По сети главный — хозяин комнаты: волны, малыши, соседи,
   трещины и порывы ветра решает он, каждый сам водит своего тюленя. Прогресс сюжета пишется у хозяина (чей мир),
   гость получает ракушки и фото.
   Сохранение — save.storm = {st — сколько частей пройдено (0…4), n — сколько раз прогнали шторм до конца, d — день
   последней игры (награда за повтор — раз в день), net — сколько раз играли вместе} (sanitizeStorm в data.js).
   Подключается после visit.js, до story.js. */
const SM_POS = new V3(0, 0, 1000);
const smAt = (x, z, y = 0) => new V3(SM_POS.x + x, 0.25 + y, SM_POS.z + z);
const smRoot = new THREE.Group(); smRoot.visible = false; scene.add(smRoot);
const SM_SC = 0.42;                          // размер тюленей
const SM_GIFT = [15, 15, 20, 30], SM_AGAIN = 5;   // ракушки за часть в первый раз; повтор — раз в день
const smDay = () => new Date().toDateString();
const smOn = () => save.story.open >= 8 || save.storm.st > 0;   // глава 8 открыта — шторм идёт
const smPlay = () => smOn() || save.free;   // 🔓 «Все игры открыты» (⚙️): до главы 8 шторм — тренировка, сюжет не двигается
const SM_PARTS = [
  {ic:'🚨', name:L('Тревога', 'The alarm')},
  {ic:'🛟', name:L('Спасаем всех', 'Save everyone')},
  {ic:'🗼', name:L('Держим маяк', 'Hold the lighthouse')},
  {ic:'🌈', name:L('Глаз бури', 'The eye of the storm')}
];
let SM = null;

/* ---------- общее: небо, дождь, молнии, маяк ---------- */
let smSkyDark = null, smSkyBright = null, smRain = null;
function smBuildOnce(){
  if(smRain) return;
  smSkyDark = crSkyTex(['#4E5873', '#8C98B3']);
  smSkyBright = crSkyTex(['#9ED8F0', '#FFF1DA']);
  const N = reduced ? 90 : 220, geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(N*6), 3));
  smRain = new THREE.LineSegments(geo, new THREE.LineBasicMaterial({color:0xE2ECF8, transparent:true, opacity:0.5}));
  smRain.frustumCulled = false;
  smRain.userData.p = Array.from({length:N}, () => ({x:(Math.random() - 0.5)*18, y:Math.random()*11, z:(Math.random() - 0.5)*16}));
  smRoot.add(smRain);
}
function smFxStep(dt){
  const r = smRain, P = r.userData.p, a = r.geometry.attributes.position.array, c = runCam.look, k = SM.rain;
  r.visible = k > 0.02; r.material.opacity = 0.5*k;
  if(r.visible){
    const w = SM.wind;
    for(let i = 0; i < P.length; i++){
      const p = P[i]; p.y -= dt*12; p.x -= dt*3.5*w;
      if(p.y < -1.5){ p.y = 9 + Math.random()*2; p.x = (Math.random() - 0.5)*18 + 2*w; p.z = (Math.random() - 0.5)*16; }
      const j = i*6; a[j] = c.x + p.x; a[j + 1] = c.y + p.y - 3; a[j + 2] = c.z + p.z;
      a[j + 3] = a[j] + 0.16*w; a[j + 4] = a[j + 1] + 0.6; a[j + 5] = a[j + 2];
    }
    r.geometry.attributes.position.needsUpdate = true;
  }
  if(k > 0.5 && (SM.boltT -= dt) <= 0){ SM.boltT = 6 + Math.random()*6; SM.flashK = 1; setTimeout(smThunder, 280); }
  SM.flashK = Math.max(0, SM.flashK - dt*4);
  SM.t += dt; if(SM.sea){ SM.sea.u.uT.value = SM.t; SM.sea.u.uL.value = 0.72 + SM.light*0.5 + SM.flashK*0.25; }
  HEMI.intensity = SM.light + SM.flashK*(SM.part < 3 ? 0.3 : 0.7); sun.intensity = SM.light*0.9 + SM.flashK*0.3;
}
// гром — мягкий и далёкий (не пугаем)
function smThunder(){ if(!SM || typeof noise !== 'function') return; noise(1.5, {vol:0.09, freq:170, type:'lowpass', att:0.05}); tone(55, 1.1, {type:'triangle', vol:0.06, to:42, att:0.06}); }
function smWindSfx(){ if(typeof noise === 'function') noise(1.3, {vol:0.07, freq:700, to:1700, att:0.35}); }
// маяк: полосатая башня, наверху — лампа под стеклом. userData.lamp — светящийся шар, glow — ореол, beam — луч
function smLighthouse(h = 7.2){
  const g = new THREE.Group(), n = 6, seg = h/n;
  for(let i = 0; i < n; i++){
    const r0 = 1.25 - i*0.06, r1 = r0 - 0.06;
    const m = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(r1, r0, seg, 28), toon(i % 2 ? 0xFFFFFF : 0xFF9BB8)), 1.02); m.position.y = seg*(i + 0.5); g.add(m);
  }
  const top = h, rt = 1.25 - n*0.06;
  const deck = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(rt + 0.35, rt + 0.3, 0.16, 28), toon(0xFFFDF8)), 1.04); deck.position.y = top + 0.08; g.add(deck);
  const glass = new THREE.Mesh(new THREE.CylinderGeometry(rt*0.75, rt*0.75, 0.9, 20), new THREE.MeshBasicMaterial({color:0xDFF3FF, transparent:true, opacity:0.45})); glass.position.y = top + 0.61; g.add(glass);
  const lamp = new THREE.Mesh(SMALL, new THREE.MeshBasicMaterial({color:0x8A8FA6})); lamp.scale.setScalar(0.34); lamp.position.y = top + 0.6; g.add(lamp);
  const roof = addOutline(new THREE.Mesh(new THREE.ConeGeometry(rt*0.95, 0.75, 20), toon(0xD9527E)), 1.05); roof.position.y = top + 1.43; g.add(roof);
  const ball = addOutline(new THREE.Mesh(SMALL, toon(0xFFD66B)), 1.1); ball.scale.setScalar(0.12); ball.position.y = top + 1.88; g.add(ball);
  const door = new THREE.Mesh(new THREE.CircleGeometry(0.38, 20, 0, Math.PI), new THREE.MeshBasicMaterial({color:0x5C6E91})); door.position.set(0, 0.02, 1.26); g.add(door);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.puff, color:0xFFE38A, transparent:true, depthWrite:false, opacity:0})); glow.scale.setScalar(0.1); glow.position.y = top + 0.6; g.add(glow);
  const beam = new THREE.Group(); beam.position.y = top + 0.6; beam.visible = false; g.add(beam);
  for(const sd of [-1, 1]){
    const c = new THREE.Mesh(new THREE.ConeGeometry(1.4, 9, 20, 1, true), new THREE.MeshBasicMaterial({color:0xFFF3B0, transparent:true, opacity:0.28, depthWrite:false, side:THREE.DoubleSide}));
    c.rotation.z = sd*Math.PI/2; c.position.x = sd*4.6; beam.add(c);
  }
  g.userData = {lamp, glow, beam, top};
  return g;
}
function smIgloo(sc = 1){
  const g = new THREE.Group();
  g.add(addOutline(new THREE.Mesh(new THREE.SphereGeometry(1.1, 28, 14, 0, Math.PI*2, 0, Math.PI/2), toon(0xFFFFFF)), 1.03));
  const tun = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.46, 0.7, 18, 1, false, -Math.PI/2, Math.PI), toon(0xFFFFFF)), 1.05);
  tun.rotation.x = Math.PI/2; tun.position.set(0, 0, 1.05); g.add(tun);
  const door = new THREE.Mesh(new THREE.CircleGeometry(0.32, 18, 0, Math.PI), new THREE.MeshBasicMaterial({color:0x5C6E91})); door.position.set(0, 0, 1.41); g.add(door);
  g.userData.door = door; g.scale.setScalar(sc);
  return g;
}
function smWater(col = 0x4F86A8){
  const w = new THREE.Mesh(new THREE.PlaneGeometry(90, 90), toon(col)); w.rotation.x = -Math.PI/2; w.position.copy(smAt(0, 0, -0.32)); SM.grp.add(w); return w;
}
/* ---------- настоящее море: одна сетка, волны считает видеокарта (smSeaY — та же формула для всего, что плавает) ---------- */
// кружево пены: края «ячеек» (один раз на всю игру)
let smLace = null;
function smLaceTex(){
  if(smLace) return smLace;
  let r = 11; const rnd = () => (r = (r*16807) % 2147483647)/2147483647, N = 26, pts = Array.from({length:N}, () => [rnd()*128, rnd()*128]);
  smLace = canvasTex(128, (g, w) => {
    const im = g.createImageData(w, w);
    for(let y = 0; y < w; y++) for(let x = 0; x < w; x++){
      let a = 1e9, b = 1e9;
      for(const [px, py] of pts){ let dx = Math.abs(px - x), dy = Math.abs(py - y); if(dx > 64) dx = 128 - dx; if(dy > 64) dy = 128 - dy; const d = Math.sqrt(dx*dx + dy*dy); if(d < a){ b = a; a = d; } else if(d < b) b = d; }
      const v = Math.max(0, 255 - (b - a)*26), i = (y*w + x)*4; im.data[i] = im.data[i + 1] = im.data[i + 2] = v; im.data[i + 3] = 255;
    }
    g.putImageData(im, 0, 0);
  });
  smLace.wrapS = smLace.wrapT = THREE.RepeatWrapping; return smLace;
}
const SM_K = 0.68, SM_W = 1.65;   // длина вала ≈9 м, период ≈3,8 с, катится к камере
// amp — высота волн, rect = [x, z, полширины, полдлины] — вокруг чего кипит пена (льдина, плот, берег)
function smSea(amp, rect = [0, 0, 0, 0], calm = 0){   // calm = 1 — под rect вода спокойная (не лезет сквозь льдину)
  const m = new THREE.ShaderMaterial({fog:true, uniforms:Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), {
    uT:{value:0}, uA:{value:amp}, uL:{value:1}, uB:{value:new THREE.Vector3(-99, 2.6, 0)}, uR:{value:new THREE.Vector4(...rect)}, uF:{value:smLaceTex()}, uC:{value:calm}}),
  vertexShader:`uniform float uT, uA, uC; uniform vec3 uB; uniform vec4 uR; varying vec2 vP; varying float vH, vB;
    #include <fog_pars_vertex>
    void main(){
      vec2 p = position.xz; vP = p;
      float s = sin(p.y*${SM_K} - uT*${SM_W} + 0.5*sin(p.x*0.32 + uT*0.2)); s = 2.0*pow((s + 1.0)*0.5, 1.6) - 1.0;
      vH = s*0.7 + sin(p.y*1.05 + p.x*0.75 - uT*2.1)*0.18 + sin(p.x*1.3 - p.y*0.4 + uT*1.5)*0.12;
      float d = (p.y - uB.x)/uB.y; vB = exp(-d*d);
      vec2 q = abs(p - uR.xy) - uR.zw; float land = uC*(1.0 - smoothstep(-0.6, 0.9, max(q.x, q.y)));
      vec4 mvPosition = modelViewMatrix*vec4(p.x, mix(vH*uA + vB*uB.z, -0.12, land), p.y, 1.0);
      gl_Position = projectionMatrix*mvPosition;
      #include <fog_vertex>
    }`,
  fragmentShader:`uniform float uT, uA, uL; uniform vec3 uB; uniform vec4 uR; uniform sampler2D uF; varying vec2 vP; varying float vH, vB;
    #include <fog_pars_fragment>
    void main(){
      vec2 w = vP + 0.35*vec2(sin(vP.y*1.9 + uT*0.7), sin(vP.x*1.7 - uT*0.6)) + 0.14*vec2(sin(vP.y*4.7), cos(vP.x*4.3 + uT));   // кружево волнистое, а не прямые трещины
      float l1 = texture2D(uF, w*0.085 + vec2(uT*0.012, -uT*0.05)).r, l2 = texture2D(uF, w*0.19 + vec2(-uT*0.02, -uT*0.09)).r;
      float h = vH + vB*uB.z*0.9 + (l1 - 0.35)*0.35;
      vec3 c = mix(vec3(0.16, 0.36, 0.52), vec3(0.22, 0.47, 0.63), step(-0.35, h));
      c = mix(c, vec3(0.32, 0.61, 0.75), step(0.2, h)); c = mix(c, vec3(0.50, 0.77, 0.85), step(0.62, h));
      float foam = smoothstep(0.35, 1.0, vH + vB*uB.z*0.25)*(0.35 + uA*0.5) + 0.09;   // на гребнях пена гуще
      if(uR.z > 0.0){ vec2 q = abs(vP - uR.xy) - uR.zw; float e = length(max(q, 0.0)); foam += 0.95*(1.0 - smoothstep(0.1, 1.1 + 0.25*sin(uT*1.8 + vP.x + vP.y), e)); }
      float f = smoothstep(1.02, 1.1, foam + max(l1, l2*0.92)*0.95);
      c = mix(c, vec3(0.95, 0.985, 1.0), f);
      gl_FragColor = vec4(c*uL, 1.0);
      #include <fog_fragment>
    }`});
  const geo = new THREE.PlaneGeometry(64, 74, 40, 96); geo.rotateX(-Math.PI/2); geo.translate(0, 0, -16);
  const w = new THREE.Mesh(geo, m); w.frustumCulled = false; w.position.copy(smAt(0, 0, -0.32)); SM.grp.add(w);
  SM.sea = {m, u:m.uniforms}; return w;
}
function smSeaY(x, z){
  const u = SM.sea.u, t = SM.t; let s = Math.sin(z*SM_K - t*SM_W + 0.5*Math.sin(x*0.32 + t*0.2)); s = 2*Math.pow((s + 1)*0.5, 1.6) - 1;
  const d = (z - u.uB.value.x)/u.uB.value.y;
  return (s*0.7 + Math.sin(z*1.05 + x*0.75 - t*2.1)*0.18 + Math.sin(x*1.3 - z*0.4 + t*1.5)*0.12)*u.uA.value + Math.exp(-d*d)*u.uB.value.z - 0.32;
}
/* ---------- волна с гребнем: загнутый профиль, белая губа, пухлая пена. Стоит вдоль x, падает в сторону +z. ----------
   set(f, lean): f(0…1) — рост волны по длине (так медведь «разрезает» её), lean — насколько завалилась вперёд */
const SM_PROF = [[-1.25, 0], [-0.95, 0.12], [-0.68, 0.34], [-0.44, 0.62], [-0.2, 0.86], [0.06, 0.98], [0.3, 0.99], [0.5, 0.88], [0.6, 0.7], [0.5, 0.68], [0.36, 0.72], [0.2, 0.62], [0.12, 0.42], [0.16, 0.2], [0.42, 0.02], [0.7, -0.05]];
const smPuffGeo = new THREE.SphereGeometry(1, 9, 7), smM4 = new THREE.Matrix4();
function smBreaker(len, h){
  const J = Math.max(10, Math.round(len*4)), K = SM_PROF.length, geo = new THREE.BufferGeometry(), pos = new Float32Array((J + 1)*K*3), col = new Float32Array((J + 1)*K*3), idx = [];
  const C = [[0.2, 0.5, 0.7], [0.32, 0.67, 0.84], [0.5, 0.83, 0.93], [1, 1, 1]];
  for(let j = 0; j <= J; j++) for(let k = 0; k < K; k++){
    const lip = k >= 6 + (j % 3 === 0 ? 1 : 0) && k <= 9, c = C[lip ? 3 : k >= 4 && k <= 11 ? 2 : k === 3 || k === 12 || k === 13 && j % 2 ? 1 : 0]; col.set(c, (j*K + k)*3);
    if(j < J && k < K - 1){ const a = j*K + k, b = a + K; idx.push(a, b, a + 1, b, b + 1, a + 1); }
  }
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); geo.setIndex(idx);
  const g = new THREE.Group(), mesh = new THREE.Mesh(geo, new THREE.MeshToonMaterial({color:0xFFFFFF, vertexColors:true, side:THREE.DoubleSide})); mesh.frustumCulled = false; g.add(mesh);
  const n = Math.round(len*(h > 2 ? 3 : 4.5)), pf = new THREE.InstancedMesh(smPuffGeo, toon(0xFFFFFF), n); pf.frustumCulled = false; g.add(pf);
  const end = q => Math.pow(Math.sin(Math.PI*Math.min(1, Math.max(0, q)*0.94 + 0.03)), 0.5);   // к краям сходит на нет
  let tick = 0;
  g.userData = {h, set(f = () => 1, lean = 0){
    const at = (q, u, v) => { const s = end(q)*f(q)*g.userData.h, w = 1 + 0.05*Math.sin(q*len*2.6 + now*5); return [(q - 0.5)*len, v*s*w, (u + lean*v*v)*Math.max(0.25, Math.min(1, s/h))*h*0.8]; };
    for(let j = 0; j <= J; j++) for(let k = 0; k < K; k++) pos.set(at(j/J, SM_PROF[k][0], SM_PROF[k][1]), (j*K + k)*3);
    geo.attributes.position.needsUpdate = true; if(tick++ % 4 === 0) geo.computeVertexNormals();   // блики можно и пореже
    for(let i = 0; i < n; i++){
      const q = (i + 0.5)/n, a = i*2.4, p = at(q, 0.42 + 0.12*Math.sin(a), 0.93 + 0.05*Math.cos(a*1.7)), s = Math.min(0.34, 0.13 + 0.08*h)*(0.75 + 0.35*Math.sin(a*3.1 + now*4))*Math.min(1, end(q)*f(q)*1.3);
      smM4.makeScale(s, s*0.85, s).setPosition(p[0], p[1], p[2]); pf.setMatrixAt(i, smM4);
    }
    pf.instanceMatrix.needsUpdate = true;
  }};
  g.userData.set(); return g;
}
function smFoamAt(x, z, y, v, size = 0.5){ emit(TEX.puff, smAt(x, z, y), {v, g:2, life:0.6, size, grow:1}); }
// надпись, которую не срежет край экрана
function smFloat(t, pos, col){
  const p = pos.clone(), d = camera.position.distanceTo(p), hw = d*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)*camera.aspect;
  const k = Math.max(1, Math.min(hw*0.92, d*0.115*(t.length > 16 ? 1.45 : 1))/0.95), m = Math.max(0, hw - 0.98*k), c = camera.position.x;   // вдали — крупнее, длинная — шире
  p.x = Math.max(c - m, Math.min(c + m, p.x)); floatText(t, p, col); parts[parts.length - 1].sp.scale.set(1.9*k, 0.71*k, 1);
}
// льдина с неровным краем и снегом сверху
function smFloe(hx, hz, seed = 1){
  const sh = new THREE.Shape(), n = 44;
  for(let i = 0; i <= n; i++){
    const a = i/n*Math.PI*2, c = Math.cos(a), s = Math.sin(a), k = 1 + 0.025*Math.sin(a*5 + seed) + 0.02*Math.sin(a*9 + seed*2), e = 0.3;
    const x = Math.sign(c)*Math.pow(Math.abs(c), e)*hx*k, y = Math.sign(s)*Math.pow(Math.abs(s), e)*hz*k; i ? sh.lineTo(x, y) : sh.moveTo(x, y);
  }
  const geo = new THREE.ExtrudeGeometry(sh, {depth:0.5, bevelEnabled:true, bevelSize:0.08, bevelThickness:0.08, bevelSegments:1}); geo.rotateX(-Math.PI/2); geo.translate(0, -0.58, 0);
  const top = toon(0xFFFFFF); top.map = smSnowTex();
  return addOutline(new THREE.Mesh(geo, [top, toon(0x9CCBE6)]), 1.012);
}
let smSnow = null;
function smSnowTex(){   // сугробики, голубые окошки льда и трещинки; координаты — метры, картинка повторяется
  if(smSnow) return smSnow;
  let r = 5; const rnd = () => (r = (r*16807) % 2147483647)/2147483647;
  smSnow = canvasTex(256, (g, w) => {
    g.fillStyle = '#C6DBE8'; g.fillRect(0, 0, w, w);
    const all = fn => { for(const dx of [-w, 0, w]) for(const dy of [-w, 0, w]){ g.save(); g.translate(dx, dy); fn(); g.restore(); } };
    for(let i = 0; i < 9; i++){ const x = rnd()*w, y = rnd()*w, s = 14 + rnd()*20; all(() => { g.fillStyle = '#A9C5D8'; g.beginPath(); g.ellipse(x + 3, y + 5, s, s*0.5, 0.2, 0, 7); g.fill(); g.fillStyle = '#DCEAF2'; g.beginPath(); g.ellipse(x, y, s, s*0.5, 0.2, 0, 7); g.fill(); }); }
    for(let i = 0; i < 2; i++){ const x = rnd()*w, y = rnd()*w, s = 13 + rnd()*8; all(() => { g.fillStyle = '#8BC0DF'; g.beginPath(); g.ellipse(x, y, s, s*0.6, 0.4, 0, 7); g.fill(); g.strokeStyle = '#D6EEFA'; g.lineWidth = 3; g.beginPath(); g.moveTo(x - 6, y); g.lineTo(x + 2, y - 5); g.stroke(); }); }
    g.fillStyle = '#FFFFFF'; for(let i = 0; i < 24; i++) g.fillRect(rnd()*w, rnd()*w, 2, 2);
  });
  smSnow.wrapS = smSnow.wrapT = THREE.RepeatWrapping; smSnow.repeat.set(0.22, 0.22); return smSnow;
}
// смешная ошибка: после «плюха» на макушке остаётся морская звезда, потом соскакивает
function smStarHat(o){
  if(!o.seal || o.hat) return;
  const s = smBake(DV_MAKE.starfish()); s.scale.setScalar(0.75); s.position.y = 2.15; o.root.add(s); o.hat = s;
  setTimeout(() => { o.root.remove(s); o.hat = null; if(SM) emit(TEX.star, o.root.getWorldPosition(new V3()).add(new V3(0, 0.9, 0)), {v:new V3(0.8, 2, 0), g:5, life:0.7, size:0.22, spin:6}); }, 2600);
}
// склеить неподвижную модель (20–30 кусочков) в 3 сетки: мультяшная, плоская, контур. Прозрачное, с картинкой и keep не трогаем
const smBakeMat = {toon:null, flat:null};
function smBake(g, keep = []){
  if(!smBakeMat.toon){ smBakeMat.toon = new THREE.MeshToonMaterial({color:0xFFFFFF, vertexColors:true}); smBakeMat.flat = new THREE.MeshBasicMaterial({color:0xFFFFFF, vertexColors:true}); }
  const B = {toon:[], flat:[], ink:[]}, skip = new Set(keep.filter(Boolean)), gone = [];
  const walk = (o, m) => {
    if(skip.has(o) || !o.visible) return; if(o !== g){ o.updateMatrix(); m = m.clone().multiply(o.matrix); }
    const t = o.isMesh && !o.isInstancedMesh && !Array.isArray(o.material) && o.material;
    if(t && !t.transparent && !t.map && !t.vertexColors){ B[t === outlineMat ? 'ink' : t.type === 'MeshToonMaterial' ? 'toon' : 'flat'].push([o.geometry, m, t.color]); gone.push(o); }
    for(const c of o.children) walk(c, m);
  };
  walk(g, new THREE.Matrix4());
  for(const o of gone){ const e = new THREE.Object3D(); e.position.copy(o.position); e.quaternion.copy(o.quaternion); e.scale.copy(o.scale); for(const c of o.children.slice()) e.add(c); if(o.parent){ o.parent.add(e); o.parent.remove(o); } }   // пустышка держит то, что не склеили
  const v = new V3(), N = new THREE.Matrix3();
  for(const [k, list] of Object.entries(B)){
    if(!list.length) continue;
    const nv = list.reduce((a, [q]) => a + q.attributes.position.count, 0), pos = new Float32Array(nv*3), nor = new Float32Array(nv*3), col = new Float32Array(nv*3), idx = []; let b = 0;
    for(const [q, m, c] of list){
      const p = q.attributes.position, n = q.attributes.normal, flip = m.determinant() < 0; N.getNormalMatrix(m);
      for(let i = 0; i < p.count; i++){ v.fromBufferAttribute(p, i).applyMatrix4(m).toArray(pos, (b + i)*3); if(n) v.fromBufferAttribute(n, i).applyMatrix3(N).normalize().toArray(nor, (b + i)*3); c.toArray(col, (b + i)*3); }
      const J = q.index ? q.index.array : null, cnt = J ? J.length : p.count; for(let i = 0; i < cnt; i += 3){ const A = J ? J[i] : i, D = J ? J[i + 1] : i + 1, E = J ? J[i + 2] : i + 2; idx.push(b + A, b + (flip ? E : D), b + (flip ? D : E)); }
      b += p.count;
    }
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setIndex(idx);
    if(k !== 'ink'){ geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3)); }
    g.add(new THREE.Mesh(geo, k === 'ink' ? outlineMat : smBakeMat[k]));
  }
  return g;
}
const smTail = sh => sh.children.find(c => c.position.x === -1.0);   // хвост акулы машет — его не склеиваем
function smShark(sc){ const s = DV_MAKE.shark(); smBake(s, [smTail(s)]); s.scale.setScalar(sc); return s; }
function smTower(sc){ const l = smLighthouse(), u = l.userData; smBake(l, [u.lamp]); l.scale.setScalar(sc); return l; }
// друзья из команды
function smBear(sc){ const b = feBearMake(), u = b.userData; if(u.shard) u.shard.visible = false; if(u.brows) u.brows.forEach(o => o.visible = false); smBake(b); b.scale.setScalar(sc); return b; }
function smBlot(sc){ const b = smBake(glOctoModel()); b.scale.setScalar(sc); const l = new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.puff, color:0xC9B6FF, transparent:true, depthWrite:false, opacity:0.55})); l.scale.setScalar(6); b.add(l); return b; }
// круг света под ногами: «сюда!»
function smSpot(rx, rz, col = 0xFFD66B){
  const m = new THREE.Mesh(new THREE.CircleGeometry(1, 36), new THREE.MeshBasicMaterial({color:col, transparent:true, opacity:0, depthWrite:false})); m.rotation.x = -Math.PI/2; m.scale.set(rx, rz, 1); return m;
}

/* ---------- тюлени и друзья на сцене ---------- */
function smActor(root, seal, kind, x, z, yawOff = 0){
  SM.grp.add(root);
  return {root, seal, kind, x, z, y:0, vy:0, yaw:0, yawOff, tumble:0, hop:0, nx:x, nz:z, ny:0, aiT:0};
}
function smMe(){ const s = coSealOf(coPetDesc()); s.root.scale.setScalar(SM_SC); return s; }
function smPalSeal(){
  if(SM.mode === 'ping'){ const m = makePenguin(PENG); m.root.scale.setScalar(SM_SC*0.95); return m; }
  const s = coSealOf(SM.pal0); s.root.scale.setScalar(SM_SC); return s;
}
const smAng = (a, b) => { let d = a - b; while(d > Math.PI) d -= Math.PI*2; while(d < -Math.PI) d += Math.PI*2; return d; };
function smDraw(o, dt){
  if(!o || !o.root.visible && !o.show) return;
  o.root.position.copy(smAt(o.x, o.z, o.y + (o.hop ? Math.abs(Math.sin(o.hop))*0.07 : 0)));
  o.root.rotation.y += smAng(o.yaw + o.yawOff, o.root.rotation.y)*Math.min(1, dt*9);
  if(o.seal){
    o.seal.inner.rotation.x = o.tumble > 0 ? -(1 - o.tumble/0.8)*Math.PI*2 : 0;
    o.seal.inner.position.y = o.tumble > 0 ? Math.sin((1 - o.tumble/0.8)*Math.PI)*0.4 : 0;
    updateSeal(o.seal, now + o.x, dt);
  }
  if(o.tumble > 0) o.tumble = Math.max(0, o.tumble - dt);
}
function smMoveTo(o, tx, tz, v, dt){
  const dx = tx - o.x, dz = tz - o.z, d = Math.hypot(dx, dz);
  if(d < 0.06){ o.hop = 0; return true; }
  const s = Math.min(d, v*dt); o.x += dx/d*s; o.z += dz/d*s; o.yaw = Math.atan2(dx, dz); o.hop += dt*14;
  return false;
}
function smSay(t, ms = 2400){ mgHint(t); setTimeout(() => { if(SM && mgHintEl.textContent === t) mgHint(''); }, ms); }
// камера: смотрим на look под углом pitch и отъезжаем так, чтобы влезло W в ширину и H в глубину
function smCam(look, W, H, pitch, k = 1){
  const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov)/2), a = Math.min(camera.aspect, 1.5);
  const d = Math.max(W/2/(tv*a), H*Math.sin(pitch)/2/tv, 5);
  const pos = look.clone().add(new V3(0, Math.sin(pitch)*d, Math.cos(pitch)*d));
  if(k >= 1){ runCam.pos.copy(pos); runCam.look.copy(look); } else { runCam.pos.lerp(pos, k); runCam.look.lerp(look, k); }
}
const smRay = new THREE.Raycaster(), smNdc = new THREE.Vector2();
function smGround(cx, cy, y = 0.25){   // точка касания на льду (плоскость y)
  smNdc.set(cx/innerWidth*2 - 1, -(cy/innerHeight)*2 + 1); smRay.setFromCamera(smNdc, camera);
  const p = new V3(); if(!smRay.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), -y), p)) return null;
  return {x:p.x - SM_POS.x, z:p.z - SM_POS.z};
}
// значок-надпись с общей текстурой (волн и соседей много — не плодим холсты)
const smSpriteMat = {};
function smSprite(text, color){
  const k = text + color, m = smSpriteMat[k] || (smSpriteMat[k] = textSprite(text, color).material);
  const sp = new THREE.Sprite(m); sp.scale.set(1.9, 0.71, 1); sp.renderOrder = 10; return sp;
}
function smHud(html){ if(!SM.hud) SM.hud = mgNode('div', 'run-hud sm-hud', ''); if(SM.hudHtml !== html){ SM.hudHtml = html; SM.hud.innerHTML = html; } }
function smBar(k){ return `<span class="bar"><i style="width:${Math.round(Math.max(0, Math.min(1, k))*100)}%"></i></span>`; }
const smPart = () => `<span class="pill">${SM_PARTS[SM.part].ic} ${SM.part + 1}/4</span>`;
// промах: после нескольких сами приходят друзья (SM.D.help)
function smMiss(){ SM.misses++; if(!SM.helped && SM.D.helpAt && SM.misses >= SM.D.helpAt && SM.host){ SM.helped = true; SM.D.help(); } }
// Пинг и друзья-помощники идут «в ногу»: делают не больше, чем ты, плюс чуть-чуть (lead). Сидишь без дела —
// они ждут и зовут тебя, а не проходят часть сами: победа в финале должна быть твоей. Напарник по сети — не бот.
// SM.P.bt — сколько сделали боты, SM.P.mt — сколько ты.
const smBot = o => !!o && o !== SM.me && o.kind !== 'net';
const smBotMay = (lead, add = 0) => (SM.P.bt || 0) + add < (SM.P.mt || 0) + lead;
function smBotWait(o, ru, en){
  const P = SM.P; if(P.waitSaid && now < P.waitSaid) return;
  P.waitSaid = now + 7;
  (SM.part < 3 ? smFloat : floatText)(L(ru, en), (o.root ? o.root.getWorldPosition(new V3()) : smAt(o.x, o.z)).add(new V3(0, 1.2, 0)), '#D9527E');
}

/* =====================================================================================================
   Часть 1. 🚨 Тревога — море лезет на льдину: отведи малышей в иглу-убежище.
   Волны катятся по полосам (чайка предупреждает), а дважды приходит волна во всю льдину: сухо только за спиной медведя
   ===================================================================================================== */
const P1_DOOR = {x:0, z:-3.95}, P1_W = 3.25, P1_ZB = 4.8, P1_ZT = -3.5;
const P1_PUPS = [
  {n:L('Пипа', 'Pipa'), peng:0x5C6FA6, at:[-2.4, 3.4]},
  {n:L('Лучик', 'Little Ray'), c:0xFFFFFF, sc:'#FFD66B', at:[2.5, 2.6]},
  {n:L('Пуговка', 'Button'), otter:true, at:[-2.6, -1.2]},
  {n:L('Кроха', 'Tiny'), c:0xC6D3E4, sc:'#9FD8B8', at:[2.4, -2.2]},
  {n:L('Снежинка', 'Snowflake'), c:0xE9DDCB, sc:'#B9A0F2', at:[-0.3, 1.2]},
  {n:L('Бусинка', 'Bead'), c:0xB8C4D6, sc:'#8FCBFF', at:[0.9, 4.4]},
  {n:L('Пушинка', 'Fluff'), c:0xF3EEE4, sc:'#FFB86B', at:[-1.4, -2.9]}
];
const P1_WARN = 1.9, P1_GAP = 3.8, P1_V = 2.7, P1_CHAIN = 2;   // за хвостик держатся не больше двоих
const P1_BIG = [2, 5], P1_BWARN = 4.2, P1_BZ = 0.5;   // после скольких спасённых — волна во всю льдину; сколько она собирается; где встаёт медведь
const P1_BHOME = {x:2.5, z:-3.5};
const P1 = {
  helpAt:2,
  intro:() => [L('Небо потемнело… Идёт Великий шторм! 🌪️', 'The sky went dark… The Great Storm is coming! 🌪️'),
    L('Подойди к малышам — пойдут за тобой, по двое. Веди в иглу 🏠', 'Walk up to the little ones — they follow you, two at a time. Lead them to the igloo 🏠'),
    L('Синяя полоса — тут прокатится волна! 🌊', 'A blue stripe — a wave will roll here! 🌊')],
  setup(){
    const G = SM.grp, P = SM.P;
    smSea(0.26, [0, -0.3, 3.7, 5.8], 1);
    const floe = smFloe(3.75, 5.9); floe.position.copy(smAt(0, -0.3, 0)); G.add(floe);
    const ig = smIgloo(1.05); smBake(ig, [ig.userData.door]); ig.position.copy(smAt(0, -5.3)); G.add(ig); P.ig = ig;
    ig.userData.door.material.color.setHex(0xFFC861);   // в убежище горит свет
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.puff, color:0xFFD98A, transparent:true, depthWrite:false, opacity:0.7})); gl.scale.setScalar(2.1); gl.position.copy(smAt(0, -3.7, 0.75)); G.add(gl); P.doorGlow = gl;
    for(const [x, z, s] of [[-2.8, -4.6, 0.55], [2.8, -4.6, 0.55]]){ const i2 = smBake(smIgloo(s)); i2.position.copy(smAt(x, z)); i2.rotation.y = -x*0.12; G.add(i2); }
    const lh = smTower(0.6); lh.position.copy(smAt(-3.6, -17, -0.3)); G.add(lh);
    P.pups = P1_PUPS.map((d, i) => {
      let root, seal = null, off = 0;
      if(d.otter){ root = smBake(DV_MAKE.otter()); root.scale.setScalar(0.55); off = -Math.PI/2; }
      else if(d.peng){ seal = makePenguin({name:'', f:true, color:d.peng}); seal.root.scale.setScalar(0.26); root = seal.root; }
      else { seal = rsSealLook({c:d.c}, d.sc, 0.28); root = seal.root; }
      const a = smActor(root, seal, 'pup', d.at[0] + (Math.random() - 0.5)*0.5, d.at[1] + (Math.random() - 0.5)*0.4, off);
      a.yaw = 0; return Object.assign(a, {i, n:d.n, c:0, ord:0, inSh:false, callT:now + 2 + i*1.3, shake:0});
    });
    const ms = smMe(); SM.me = smActor(ms.root, ms, 'me', SM.host ? -0.6 : 0.6, 4);
    P.waves = []; P.waveT = 3.2; P.dir = 1; P.ord = 0; P.inSh = 0; P.sendT = 0; P.big = null; P.bigN = 0;
    P.gull = makeGull(); P.gull.scale.setScalar(0.8); P.gull.children.forEach(c => { if(c.children.length) smBake(c); }); G.add(P.gull); P.gullAt = smAt(3.4, -11, 3.8); P.gull.position.copy(P.gullAt);
    // медведь-волнорез: сидит у иглу, а перед большой волной выходит на середину
    P.bear = smActor(smBear(0.6), null, 'bear', P1_BHOME.x, P1_BHOME.z);
    P.dry = smSpot(1.35, 1.1); G.add(P.dry);
    P.wet = new THREE.Mesh(new THREE.PlaneGeometry(7.3, 11.4), new THREE.MeshBasicMaterial({color:0x2E6FA8, transparent:true, opacity:0, depthWrite:false})); P.wet.rotation.x = -Math.PI/2; P.wet.position.copy(smAt(0, -0.3, 0.012)); G.add(P.wet);
    // управление: веди пальцем по льду — тюлень идёт туда (или просто коснись, куда идти)
    let hold = null;
    const aim = e => { const p = smGround(e.clientX, e.clientY); if(p){ SM.me.tx = Math.max(-P1_W, Math.min(P1_W, p.x)); SM.me.tz = Math.max(-4.6, Math.min(P1_ZB, p.z)); } };
    mgOn(mgRoot, 'pointerdown', e => { if(e.target.closest('button') || SM.st !== 'go') return; e.preventDefault(); hold = e.pointerId; aim(e); });
    mgOn(mgRoot, 'pointermove', e => { if(hold === e.pointerId && SM.st === 'go') aim(e); });
    const up = e => { if(hold === e.pointerId) hold = null; };
    mgOn(mgRoot, 'pointerup', up); mgOn(mgRoot, 'pointercancel', up);
    const keys = {};
    mgOn(window, 'keydown', e => { if(/^Arrow/.test(e.key)){ e.preventDefault(); keys[e.key] = true; } });
    mgOn(window, 'keyup', e => { keys[e.key] = false; });
    P.keys = keys;
  },
  hud(){ const P = SM.P; smHud(`${smPart()}<span class="pill">🏠 <b>${P.inSh}/${P.pups.length}</b></span>${smBar(P.inSh/P.pups.length)}`); },
  step(dt){
    const P = SM.P, me = SM.me, go = SM.st === 'go';
    // своё управление
    if(go && me.tumble <= 0){
      const k = P.keys, kx = (k.ArrowRight ? 1 : 0) - (k.ArrowLeft ? 1 : 0), kz = (k.ArrowDown ? 1 : 0) - (k.ArrowUp ? 1 : 0);
      if(kx || kz){ me.tx = Math.max(-P1_W, Math.min(P1_W, me.x + kx)); me.tz = Math.max(-4.6, Math.min(P1_ZB, me.z + kz)); }
      if(me.tx != null){ if(smMoveTo(me, me.tx, me.tz, P1_V, dt)) me.tx = null; }
      else me.hop = 0;
    }
    // Пинг и мама-помощница (у хозяина)
    if(SM.host && go){
      if(SM.pal && SM.pal.kind === 'ping' && SM.pal.tumble <= 0) p1AI(SM.pal, dt, 2, 2);
      for(const n of SM.npc) if(n.tumble <= 0) p1AI(n, dt, 3, 1.8);
    }
    if(SM.pal && SM.pal.kind === 'net') smPalFollow(SM.pal, dt);
    if(!SM.host) for(const n of SM.npc) smPalFollow(n, dt);
    // волны: по полосам, а после 2-го и 5-го малыша — во всю льдину
    if(SM.host && go && !P.big && P.inSh < P.pups.length){
      if(P.inSh >= P1_BIG[P.bigN] && !P.waves.length) p1Big(-P.dir);
      else if(!(P.inSh >= P1_BIG[P.bigN]) && (P.waveT -= dt) <= 0){ P.waveT = P1_GAP*(SM.helped ? 1.15 : 1)*(0.9 + Math.random()*0.25); p1Wave(); }
    }
    p1Waves(dt); p1BigStep(dt);
    // малыши: цепочкой за тем, кто ведёт; кто свободен — дрожит и зовёт маму
    if(SM.host){
      for(const a of p1Leaders()) if(a.o.tumble <= 0 && go) for(const p of P.pups) if(!p.c && !p.inSh && Math.hypot(p.x - a.o.x, p.z - a.o.z) < 0.85){
        if(p1Bot(a.c) && !p1BotMay()) continue;   // бот не убегает вперёд тебя
        if(P.pups.filter(q => q.c === a.c && !q.inSh).length >= p1Max(a.c)){
          if(a.c === 1 && !P.big && now > (P.fullT || 0)){ P.fullT = now + 4; smFloat(L('Сначала отведи этих двоих! 🏠', 'Take these two home first! 🏠'), smAt(a.o.x, a.o.z, 1.3), '#6B6A7E'); }
          continue;
        }
        p.c = a.c; p.ord = ++P.ord; sfx.arf(); smFloat(L(`${p.n}: иду! 💗`, `${p.n}: coming! 💗`), smAt(p.x, p.z, 0.9), '#D9527E');
      }
      for(const a of p1Leaders()){
        const line = P.pups.filter(p => p.c === a.c && !p.inSh).sort((u, v) => u.ord - v.ord);
        let lead = a.o;
        for(const p of line){ const d = Math.hypot(lead.x - p.x, lead.z - p.z); if(d > 0.5) smMoveTo(p, lead.x, lead.z, Math.min(4.5, (d - 0.5)*6 + 1), dt); else p.hop = 0; lead = p; }
        if(line.length && go && Math.hypot(a.o.x - P1_DOOR.x, a.o.z - P1_DOOR.z) < 1.3) for(const p of line) p1Home(p);
      }
      if(P.big && P.big.st === 'warn'){ const d = p1Dry(); P.pups.forEach((p, i) => { if(!p.c && !p.inSh && p.tumble <= 0) smMoveTo(p, d.x + Math.sin(i*2.4)*0.7, d.z + Math.cos(i*2.4)*0.6, 2.1, dt); }); }   // малыши сами бегут за медведя
      if((P.sendT -= dt) <= 0 && SM.mode === 'net'){ P.sendT = 0.12; netSend({t:'sme', k:'pu', a:P.pups.map(p => [+p.x.toFixed(2), +p.z.toFixed(2), p.c, p.inSh ? 1 : 0])}); }
    } else for(const p of P.pups) if(!p.inSh){ const d = Math.hypot(p.nx - p.x, p.nz - p.z); if(d > 0.02) smMoveTo(p, p.nx, p.nz, Math.max(1, d*8), dt); else p.hop = 0; }
    for(const p of P.pups){
      if(p.inSh) continue;
      if(!p.c){ p.shake = Math.sin(now*40)*0.02; if(now > p.callT && go && !P.big){ p.callT = now + 5 + Math.random()*4; smFloat(L('Ма-ма!', 'Mo-om!'), smAt(p.x, p.z, 0.9), '#6B6A7E'); } }
      else p.shake = 0;
      smDraw(p, dt); p.root.position.x += p.shake;
    }
    // чайка-разведчица
    const gl = P.gull, gt = P.gullT || P.gullAt;
    gl.position.lerp(gt, Math.min(1, dt*1.6)); gl.rotation.y = Math.atan2(gt.x - gl.position.x, gt.z - gl.position.z) || gl.rotation.y;
    gl.children[0].rotation.z = Math.sin(now*12)*0.15;
    P.doorGlow.material.opacity = 0.55 + Math.sin(now*3)*0.12;
    smCam(smAt(0, 0.1, 0.35), 8, 14.4, 0.85);
    this.hud();
    if(SM.host && go && !P.big && P.inSh >= P.pups.length) p1Win();
  },
  help(){   // мама Пипы прибегает помогать
    const s = makePenguin({name:'', f:true, color:0x46557A}); s.root.scale.setScalar(0.34);
    const n = smActor(s.root, s, 'npc', P1_DOOR.x, P1_DOOR.z + 0.3); SM.npc.push(n);
    toast(L('Мама Пипы спешит на помощь! 🐧💗', 'Pipa’s mom is coming to help! 🐧💗'), 2600); sfx.good();
    if(SM.mode === 'net') netSend({t:'sme', k:'npc'});
  }
};
/* ---------- волна во всю льдину: медведь выходит на середину, за его спиной сухо ----------
   P.big = {dir — куда катится, st: warn → go, t, x — где гребень, o — волна} */
const p1Dry = () => { const d = SM.P.big ? SM.P.big.dir : 1; return {x:d*0.95, z:P1_BZ}; };
const p1Safe = o => { const q = p1Dry(); return Math.abs(o.x - q.x) < 1.6 && Math.abs(o.z - q.z) < 1.3; };
function p1Big(dir){
  const P = SM.P; P.bigN++; P.dir = dir;
  const o = smBreaker(12.6, 2.1); o.rotation.y = dir*Math.PI/2; SM.grp.add(o);
  P.big = {dir, st:'warn', t:0, x:-dir*5.6, o, hit:new Set()};
  if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'big', d:dir});
  const q = p1Dry(); P.dry.position.copy(smAt(q.x, q.z, 0.025)); P.gullT = smAt(-dir*2, P1_BZ - 1, 3); sfx.caw(); smWindSfx();
  mgHint(L('Большая волна! Беги за медведя 🐻‍❄️', 'A big wave! Run behind the bear 🐻‍❄️'));
}
function p1BigStep(dt){
  const P = SM.P, b = P.big, B = P.bear;
  const bx = b ? -b.dir*0.5 : P1_BHOME.x, bz = b ? P1_BZ : P1_BHOME.z;
  if(smMoveTo(B, bx, bz, b ? 4.6 : 2, dt)) B.yaw = b ? -b.dir*Math.PI/2*0.75 : 0;   // лицом к волне
  smDraw(B, dt);
  const hold = b && b.st === 'go' && Math.abs(b.x - B.x) < 1.6; B.root.rotation.x = hold ? 0.12 + Math.sin(now*40)*0.02 : 0;
  P.wet.material.opacity += ((b ? b.st === 'warn' ? 0.2 + 0.08*Math.sin(now*6) : 0.3 : 0) - P.wet.material.opacity)*Math.min(1, dt*3);
  P.dry.material.opacity += ((b ? 0.75 + 0.15*Math.sin(now*6) : 0) - P.dry.material.opacity)*Math.min(1, dt*5);
  if(!b) return;
  b.t += dt;
  const T = P1_BWARN*(SM.helped ? 1.25 : 1), open = Math.max(0, Math.min(1, (b.dir*(b.x - B.x) + 0.9)*1.6)), cut = z => { const q = Math.max(0, Math.min(1, (Math.abs(z - P1_BZ) - 1)/1.7)); return 1 - open*(1 - q*q*(3 - 2*q))*0.97; };   // медведь разрезает волну
  if(b.st === 'warn'){
    const k = Math.min(1, b.t/T); b.x = -b.dir*(5.6 - k*1.5); b.o.userData.h = 0.6 + 1.5*k;
    if(b.t > 1.4 && !b.said){ b.said = true; smFloat(L('Ко мне! Я заслоню! 🐻‍❄️', 'Come to me! I’ll shield you! 🐻‍❄️'), smAt(B.x, B.z, 3.3), '#D9527E'); }
    if(b.t >= T && SM.st === 'go'){ b.st = 'go'; P.gullT = null; sfx.splash(); smThunder(); mgHint(''); }
  } else {
    b.x += b.dir*6.2*dt;
    for(let i = 0; i < 2; i++){ const z = -5.6 + Math.random()*11; if(cut(z) > 0.3) smFoamAt(b.x + b.dir*0.6, z, 0.9, new V3(b.dir*2, 1.6, 0), 0.6); }
    if(!b.crash && b.dir*(b.x - B.x) > -0.5){ b.crash = true; sfx.splash(); for(let i = 0; i < 12; i++) smFoamAt(B.x - b.dir*0.4, P1_BZ + (Math.random() - 0.5)*2, 1.2, new V3((Math.random() - 0.5)*3, 2.5 + Math.random()*2, (Math.random() - 0.5)*4), 0.7); smFloat(L('Держу-у!', 'Holding!'), smAt(B.x, B.z, 3.3), '#2E6FA8'); }
    const at = o => Math.abs(o.x - b.x) < 0.6 && !b.hit.has(o) && !p1Safe(o);
    if(SM.st === 'go' && at(SM.me)){ b.hit.add(SM.me); p1Splash(SM.me, b.dir); if(SM.mode === 'net' && !SM.host) netSend({t:'sme', k:'spl', d:b.dir}); }
    if(SM.host){
      for(const o of [SM.pal, ...SM.npc]) if(o && o.kind !== 'net' && at(o)){ b.hit.add(o); p1Splash(o, b.dir); }
      for(const p of P.pups) if(!p.c && !p.inSh && at(p)){ b.hit.add(p); p.x = Math.max(-P1_W, Math.min(P1_W, p.x + b.dir*0.8)); p.tumble = 0.6; }
    }
    if(b.dir*b.x > 6.4){
      SM.grp.remove(b.o); P.big = null; P.waveT = 2;
      if(!b.hit.has(SM.me) && SM.st === 'go'){ sfx.good(); burst(TEX.heart, smAt(B.x, B.z, 1.8), 8, 1.8, 0.28); smFloat(L('Все сухие! Спасибо, медведь! 💗', 'All dry! Thank you, bear! 💗'), smAt(0, B.z, 2.4), '#D9527E'); }
      return;
    }
  }
  b.o.position.copy(smAt(b.x, -0.3, -0.12)); b.o.userData.set(q => cut(b.dir > 0 ? -0.3 + (0.5 - q)*12.6 : -0.3 + (q - 0.5)*12.6), b.st === 'go' ? 0.35 : 0);
}
// кто ведёт малышей: c — 1 хозяин, 2 напарник (Пинг или гость), 3 мама-помощница (с точки зрения хозяина)
function p1Leaders(){
  const out = [{o:SM.me, c:1}];
  if(SM.pal && !SM.pal.gone) out.push({o:SM.pal, c:2});
  SM.npc.forEach(n => out.push({o:n, c:3}));
  return out;
}
// сколько малышей может вести: я и напарник по сети — двоих, Пинг и мама-помощница — по одному (главное делаешь ты)
const p1Max = c => c === 1 || c === 2 && SM.pal && SM.pal.kind === 'net' ? P1_CHAIN : 1;
// Пинг и мама-помощница ведут малышей «в ногу» с тобой (smBotMay): в домике и на хвостике у ботов — не больше твоих + 2
const P1_LEAD = 2;
const p1Bot = c => c === 3 || c === 2 && SM.pal && SM.pal.kind === 'ping';
const p1Count = bot => SM.P.pups.filter(p => !p.inSh && p.c && p1Bot(p.c) === bot).length;
const p1BotMay = () => { const P = SM.P; return (P.bt || 0) + p1Count(true) < (P.mt || 0) + p1Count(false) + P1_LEAD; };
function p1AI(a, dt, c, v){
  const P = SM.P, mine = P.pups.filter(p => p.c === c && !p.inSh), bot = a !== SM.me && p1Bot(c);
  const free = bot && !p1BotMay() ? [] : P.pups.filter(p => !p.c && !p.inSh);
  let tx = a.x, tz = a.z;
  if(bot && !free.length && !mine.length && P.pups.some(p => !p.c && !p.inSh)){   // ждёт у убежища и зовёт тебя
    tx = P1_DOOR.x + (c === 2 ? -1.5 : 1.5); tz = P1_DOOR.z + 1.2;
    if(c === 2) smBotWait(a, 'Твоя очередь! Приведи малыша 💪', 'Your turn! Bring a little one 💪');
  }
  else if(mine.length >= p1Max(c) || (!free.length && mine.length)){ tx = P1_DOOR.x; tz = P1_DOOR.z + 0.6; }
  else if(free.length){
    // ближайший свободный — но не тот, к которому идёт игрок
    const myT = a === SM.me ? null : SM.me.tx != null ? {x:SM.me.tx, z:SM.me.tz} : SM.me;
    const cost = p => Math.hypot(p.x - a.x, p.z - a.z) + (myT && Math.hypot(p.x - myT.x, p.z - myT.z) < 1 ? 3 : 0);
    free.sort((p, q) => cost(p) - cost(q));
    tx = free[0].x; tz = free[0].z;
  }
  if(P.big){ const d = p1Dry(); tx = d.x + (c === 2 ? 0.5 : -0.5); tz = d.z + 0.4; }   // большая волна — вместе со всеми за медведя
  for(const w of P.waves) if(Math.abs(a.z - w.z) < 1.05 && (w.st === 'warn' || w.dir*(a.x - w.x) > -0.8)){ tz = a.z < w.z ? w.z - 1.3 : w.z + 1.3; tx = a.x; }   // уходит с синей полосы
  smMoveTo(a, Math.max(-P1_W, Math.min(P1_W, tx)), Math.max(-4.6, Math.min(P1_ZB, tz)), v, dt);
}
function p1Wave(z, dir){
  const P = SM.P, spawn = z == null;
  if(spawn){
    P.dir = -P.dir; dir = P.dir;
    const busy = SM.helped ? [SM.me.z] : [];
    for(let i = 0; i < 6; i++){ z = P1_ZT + 0.6 + Math.random()*(P1_ZB - P1_ZT - 1.2); if(!busy.some(b => Math.abs(b - z) < 0.6)) break; }
    z = +z.toFixed(2);
    if(SM.mode === 'net') netSend({t:'sme', k:'w1', z, d:dir});
  }
  const warn = new THREE.Mesh(new THREE.PlaneGeometry(7.4, 1.6), new THREE.MeshBasicMaterial({color:0x2E6FA8, transparent:true, opacity:0, depthWrite:false}));
  warn.rotation.x = -Math.PI/2; warn.position.copy(smAt(0, z, 0.02)); SM.grp.add(warn);
  const roll = smBreaker(1.9, 0.95); roll.rotation.y = dir*Math.PI/2; roll.visible = false; SM.grp.add(roll);
  const w = {z, dir, st:'warn', t:0, x:-dir*4.6, warn, roll, hit:new Set()};
  P.waves.push(w);
  P.gullT = smAt(-dir*2.8, z, 2.4); sfx.caw();
  setTimeout(() => { if(SM && SM.P === P) smFloat(L('Волна! 🌊', 'Wave! 🌊'), smAt(-dir*2.2, z, 1.9), '#2E6FA8'); }, 300);
}
function p1Waves(dt){
  const P = SM.P, warnT = P1_WARN*(SM.helped ? 1.3 : 1);
  P.waves = P.waves.filter(w => {
    w.t += dt;
    if(w.st === 'warn'){
      w.warn.material.opacity = 0.16 + 0.14*Math.sin(w.t*12);
      if(w.t >= warnT){ w.st = 'go'; w.roll.visible = true; sfx.splash(); P.gullT = null; }
      return true;
    }
    w.x += w.dir*8.5*dt; w.warn.material.opacity = Math.max(0, w.warn.material.opacity - dt*0.6);
    w.roll.position.copy(smAt(w.x, w.z, 0)); w.roll.userData.set(() => Math.min(1, 0.6 + (w.t - warnT)*2), 0.25 + Math.sin(w.t*9)*0.1);
    if(Math.random() < 0.5) emit(TEX.puff, smAt(w.x, w.z + (Math.random() - 0.5)*1.4, 0.45), {v:new V3(w.dir*1.5, 1.2, 0), life:0.5, size:0.45, grow:1});
    const hitAt = o => Math.abs(o.z - w.z) < 0.85 && Math.abs(o.x - w.x) < 0.45 && !w.hit.has(o);
    if(hitAt(SM.me) && SM.st === 'go'){ w.hit.add(SM.me); p1Splash(SM.me, w.dir); if(SM.mode === 'net' && !SM.host) netSend({t:'sme', k:'spl', d:w.dir}); }
    if(SM.host){
      for(const o of [SM.pal, ...SM.npc]) if(o && o.kind !== 'net' && hitAt(o)){ w.hit.add(o); p1Splash(o, w.dir); }
      for(const p of P.pups) if(!p.c && !p.inSh && hitAt(p)){ w.hit.add(p); p.x = Math.max(-P1_W, Math.min(P1_W, p.x + w.dir*0.8)); p.tumble = 0.6; smFloat(L('Ой!', 'Oops!'), smAt(p.x, p.z, 0.8)); }
    }
    if(Math.abs(w.x) > 5){ SM.grp.remove(w.warn); SM.grp.remove(w.roll); return false; }
    return true;
  });
}
// волна накрыла: плюх — отнесло чуть в сторону, малыши разбегаются рядом (не теряются)
function p1Splash(o, dir){
  o.tumble = 0.8; o.tx = null; o.x = Math.max(-P1_W, Math.min(P1_W, o.x + dir*0.9));
  sfx.plop(); burst(TEX.drop, smAt(o.x, o.z, 0.5), 8, 1.6, 0.18);
  smFloat(o.kind === 'ping' ? L('Кря! 💦', 'Quack! 💦') : L('Плюх! 💦', 'Splash! 💦'), smAt(o.x, o.z, 1.1), '#2E6FA8');
  smStarHat(o);
  if(o === SM.me){ sfx.arf(); smMiss(); if(SM.misses === 1) smSay(L('Ничего! Малыши рядом — собери их снова 💗', 'It’s okay! The little ones are close — gather them again 💗'), 2600); }
  if(!SM.host) return;
  const c = o === SM.me ? 1 : o === SM.pal ? 2 : 3;
  for(const p of SM.P.pups) if(p.c === c && !p.inSh){ p.c = 0; p.x = Math.max(-P1_W, Math.min(P1_W, p.x + dir*0.6 + (Math.random() - 0.5)*0.6)); p.z += (Math.random() - 0.5)*0.6; p.tumble = 0.6; }
}
function p1Home(p){
  const P = SM.P; if(p.inSh) return;
  if(p1Bot(p.c)) P.bt = (P.bt || 0) + 1; else if(p.c === 1) P.mt = (P.mt || 0) + 1;
  p.inSh = true; p.c = 0; P.inSh++;
  sfx.coin(); smFloat(L(`${p.n} в домике! 🏠`, `${p.n} is safe! 🏠`), smAt(P1_DOOR.x, P1_DOOR.z, 1.3), '#D9527E');
  const from = p.root.position.clone(), to = smAt(P1_DOOR.x, P1_DOOR.z - 0.6), s0 = p.root.scale.x;
  tween(0.5, k => { p.root.position.lerpVectors(from, to, k); p.root.scale.setScalar(s0*(1 - k*0.8)); }, ease.io).then(() => { p.root.visible = false; });
}
function p1Win(){
  SM.st = 'end';
  if(SM.mode === 'net') netSend({t:'sme', k:'win'});
  p1WinFx();
}
async function p1WinFx(){
  SM.st = 'end'; sfx.good();
  mgHint(L('Все малыши в убежище! Молодец 💗', 'All the little ones are safe! Well done 💗'));
  const ig = SM.P.ig;
  burst(TEX.heart, ig.position.clone().add(new V3(0, 1.4, 0)), 14, 2, 0.3);
  await tween(0.5, k => ig.scale.setScalar(1.05*(1 + Math.sin(k*Math.PI)*0.12)), ease.lin);
  await wait(1.6); if(SM) SM.end = 'win';
}
function p1Net(m){
  const P = SM.P;
  if(m.k === 'w1' && !SM.host) p1Wave(m.z, m.d);
  else if(m.k === 'pu' && !SM.host) m.a.forEach(([x, z, c, i], j) => { const p = P.pups[j]; if(!p) return; p.nx = x; p.nz = z;
    if(c !== p.c && c === 2 && !p.c) sfx.arf();
    p.c = c; if(i && !p.inSh){ p.inSh = true; P.inSh++; p1HomeFx(p); } });
  else if(m.k === 'spl' && SM.host && SM.pal){ const pl = SM.pal; for(const p of P.pups) if(p.c === 2 && !p.inSh){ p.c = 0; p.x += m.d*0.6 + (Math.random() - 0.5)*0.6; p.tumble = 0.6; } pl.tumble = 0.8; }
  else if(m.k === 'npc' && !SM.host){ const s = makePenguin({name:'', f:true, color:0x46557A}); s.root.scale.setScalar(0.34); SM.npc.push(smActor(s.root, s, 'npc', P1_DOOR.x, P1_DOOR.z + 0.3)); toast(L('Мама Пипы спешит на помощь! 🐧💗', 'Pipa’s mom is coming to help! 🐧💗'), 2600); }
  else if(m.k === 'np' && !SM.host) m.a.forEach(([x, z], j) => { const n = SM.npc[j]; if(n){ n.nx = x; n.nz = z; } });
  else if(m.k === 'win' && !SM.host) p1WinFx();
}
function p1HomeFx(p){ sfx.coin(); smFloat(L(`${p.n} в домике! 🏠`, `${p.n} is safe! 🏠`), smAt(P1_DOOR.x, P1_DOOR.z, 1.3), '#D9527E'); p.root.visible = false; }

/* =====================================================================================================
   Часть 2. 🛟 Спасаем всех — открытое море: мы на плоту, большие валы то поднимают соседей, то прячут.
   Коснись соседа на гребне — летит спасательный круг; потом тяни верёвку пальцем к себе. Спасённые тянут вместе с тобой
   ===================================================================================================== */
const P2_NB = [   // w — сколько тянуть (в высотах экрана), z — как далеко
  {n:L('Мама-калан', 'Mommy otter'), w:0.7, z:-6, off:-Math.PI/2, make(){ const g = DV_MAKE.otter(); g.scale.setScalar(0.95); return g; }},
  {n:L('Черепаха', 'The turtle'), w:0.8, z:-7, off:-Math.PI/2, make(){ const g = DV_MAKE.turtle(); g.scale.setScalar(0.7); return g; }},
  {n:L('Мама Лучика', 'Little Ray’s mom'), w:0.9, z:-9.5, make(){ const s = rsSealLook({c:0xE3E9F2}, '#FFD66B', 0.42); return s.root; }},
  {n:L('Крабик', 'The crab'), w:0.8, z:-7.5, make(){ const g = DV_MAKE.crab(); g.scale.setScalar(1); return g; }},
  {n:L('Пингвинёнок', 'The penguin chick'), w:0.8, z:-10, make(){ const s = makePenguin({name:'', f:true, color:0x7C8DB5}); s.root.scale.setScalar(0.36); return s.root; }},
  {n:L('Белый медведь', 'The polar bear'), w:1.9, z:-8, big:true, make(){ return smBear(0.42); }},   // тяжёлый — тут и пригодятся все спасённые
  // маленькая история Пинга: его льдину с домиком уносит, он боится — малыш подбадривает (p2PingMeet)
  {n:L('Пинг', 'Ping'), w:1.6, z:-7.5, ping:true, make(){ const s = makePenguin(PENG); s.root.scale.setScalar(0.38); return s.root; }}
];
const P2_CHEER = [   // малыш подбадривает — Пинг отвечает
  [L('Пинг, я здесь! Не бойся!', 'Ping, I’m here! Don’t be scared!'), L('Правда? Ты рядом?..', 'Really? You’re here?..')],
  [L('Ты самый храбрый пингвин!', 'You’re the bravest penguin!'), L('Я… я храбрый!', 'I… I am brave!')],
  [L('Лови круг — мы тебя вытянем!', 'Catch the ring — we’ll pull you in!'), L('Бросай! Я готов! 💙', 'Throw it! I’m ready! 💙')]
];
const P2_SEAT = [[-1.3, 0.62], [-0.42, 0.78], [-1.42, -0.4], [0.42, 0.74], [1.2, 0.6], [1.42, -0.35]];
const P2_OK = 0.02;   // насколько соседа должно поднять, чтобы круг долетел (доля высоты волны)
const p2Amp = () => 0.42 + SM.P.got*0.055;
const p2Ok = r => r.brave || SM.helped || (r.y + 0.32)/Math.max(0.2, SM.sea.u.uA.value) > P2_OK;
const P2 = {
  helpAt:3,
  intro:() => [L('Шторм расколол льдины! Соседей уносит в море 🌊', 'The storm broke the ice! Our neighbors are drifting out to sea 🌊'),
    L('Соседа подняло на волну — коснись его, бросим круг! 🛟', 'A wave lifts a neighbor — tap them to throw the ring! 🛟'),
    L('Поймал? Тяни пальцем вниз ⬇️', 'Got it? Pull down with your finger ⬇️')],
  setup(){
    const G = SM.grp, P = SM.P;
    P.sea = smSea(0.42, [0, 0, 1.75, 0.95]);
    Object.assign(P, {on:[], got:0, rid:0, queue:P2_NB.map((d, i) => i), nbT:0, zT:0, kT:0, big:null, bigs:0, hand:{}, y:0, pull:0, side:1, camY:0});
    const raft = new THREE.Group(); G.add(raft); P.raft = raft; raft.rotation.order = 'YXZ';
    for(let i = 0; i < 6; i++){ const log = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 3.5 - (i % 2)*0.16, 12), toon(i % 2 ? 0xB98956 : 0xC99A6B)), 1.05); log.rotation.z = Math.PI/2; log.position.set(0, 0, -0.93 + i*0.37); raft.add(log); }
    for(const x of [-1.25, 1.25]){ const b = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 2.2), toon(0xFFFDF8)); b.position.set(x, 0.2, 0); raft.add(b); }
    smBake(raft);
    // акула тянет плот и приносит круг, если промахнулись; Клякса светит с носа
    const sh = smShark(0.7); G.add(sh); P.shark = sh; P.shAt = {x:-1.5, z:-3.1, a:2.3};
    P.sRope = smRope(5, 0xC9A06B); G.add(P.sRope);
    const bl = smBlot(0.3); bl.position.set(1.3, 0.3, -0.8); raft.add(bl); P.blot = bl;
    const lh = smTower(0.62); G.add(lh); P.lh = lh; const u = lh.userData; u.lamp.material.color.setHex(0xFFF1B8); u.glow.material.opacity = 0.8; u.glow.scale.setScalar(3);
    P.bergs = []; for(let i = 0; i < 8; i++){ const s = 1.6 + (i*7 % 5)*0.4, b = makeBerg(s, i + 3); b.position.copy(smAt((i % 2 ? 1 : -1)*(7 + (i*5 % 7)*1.6), -14 - i*4.2, -0.5)); G.add(b); P.bergs.push(b); }
    for(const w of [1, 2]){ const ring = smRing(); ring.visible = false; G.add(ring); const rope = smRope(8, 0xF1E4C8); rope.visible = false; G.add(rope); P.hand[w] = {ring, rope, r:null, fly:null, back:0}; }
    const s = smMe(); s.root.scale.setScalar(0.46); SM.me = p2Crew(s, 'me', SM.host ? -0.5 : 0.45);
    let g = null; const ok = () => SM && SM.st === 'go';
    mgOn(mgRoot, 'pointerdown', e => {
      if(e.target.closest('button')) return; e.preventDefault(); if(!ok()) return;
      g = {id:e.pointerId, y:e.clientY, x:e.clientX};
      const P = SM.P, h = P.hand[p2Who()];
      if(P.cheer) return p2Cheer(1);
      if(h.r){ p2Pull(0.05); return; }   // уже держим верёвку: и касание чуть-чуть тянет
      if(h.fly || h.back > 0) return;
      let best = null, bd = Math.max(80, innerWidth*0.2);
      for(const r of P.on){ if(r.st !== 'sea' || !r.ready) continue; const q = toScreen(r.o.position.clone().add(new V3(0, 0.5, 0))), d = Math.hypot(q.x - e.clientX, q.y - e.clientY); if(d < bd){ bd = d; best = r; } }
      if(best) p2Throw(best); else sfx.tick();
    });
    mgOn(mgRoot, 'pointermove', e => {
      if(!g || g.id !== e.pointerId || !ok()) return;
      const dy = e.clientY - g.y, dx = Math.abs(e.clientX - g.x); g.y = e.clientY; g.x = e.clientX;
      if(!SM.P.cheer && (dy > 0 || dx > 0)) p2Pull((Math.max(0, dy) + dx*0.25)/innerHeight);
    });
    const up = e => { if(g && g.id === e.pointerId) g = null; };
    mgOn(mgRoot, 'pointerup', up); mgOn(mgRoot, 'pointercancel', up);
    mgOn(window, 'keydown', e => {
      if(!ok() || !/^(Arrow(Up|Down)| )$/.test(e.key)) return; e.preventDefault();
      const P = SM.P, h = P.hand[p2Who()]; if(P.cheer){ if(!e.repeat) p2Cheer(1); return; }
      if(h.r) p2Pull(0.06); else if(!h.fly && h.back <= 0 && !e.repeat){ const r = P.on.filter(r => r.st === 'sea' && r.ready).sort((a, b) => p2Ok(b) - p2Ok(a))[0]; if(r) p2Throw(r); }
    });
  },
  hud(){ const P = SM.P; smHud(`${smPart()}<span class="pill">🛟 <b>${P.got}/${P2_NB.length}</b></span>${smBar(P.got/P2_NB.length)}`); },
  step(dt){
    const P = SM.P, go = SM.st === 'go', S = SM.sea.u;
    S.uA.value += (p2Amp() - S.uA.value)*Math.min(1, dt*0.5); SM.light += (0.56 - P.got*0.012 - SM.light)*Math.min(1, dt);
    if(SM.host && go) p2Spawn(dt);
    if(SM.mode === 'net' && SM.host && (P.zT -= dt) <= 0){ P.zT = 0.5; netSend({t:'sme', k:'z2', z:+SM.t.toFixed(2)}); }
    // девятый вал: поднимает всех разом
    if(P.big){ P.big.z += dt*8; S.uB.value.set(P.big.z, 3, 1.7); if(P.big.z > -3 && !P.big.said){ P.big.said = true; sfx.whoosh(); smFloat(L('У-у-ух! 🌊', 'Whe-e-e! 🌊'), smAt(0, 0, P.y + 2.4), '#2E6FA8'); } if(P.big.z > 18){ P.big = null; S.uB.value.z = 0; } }
    // плот качается на волне
    P.y = smSeaY(0, 0) + 0.34; const tilt = (smSeaY(0, 1) - smSeaY(0, -1))/2, roll = (smSeaY(1.4, 0) - smSeaY(-1.4, 0))/2.8;
    P.raft.position.copy(smAt(0, 0, P.y)); P.raft.rotation.set(tilt*0.9, 0, roll*0.8);
    P.pull = Math.max(0, P.pull - dt*2.4);
    // камера: из-за плота в море; едет вверх-вниз вместе с волной
    const asp = camera.aspect, far = Math.max(1, Math.min(1.42, 0.66/asp)); P.camY += (P.y - P.camY)*Math.min(1, dt*2.5);
    runCam.pos.copy(smAt(0, 9.2*far, 4.3*far + P.camY*0.5)); runCam.look.copy(smAt(0, -3.4, 0.95 + P.camY*0.35));
    P.hw = z => Math.min(4.2, (9.2*far - z)*Math.tan(THREE.MathUtils.degToRad(camera.fov)/2)*asp*0.7);
    for(const r of P.on) p2Float(r, dt);
    for(const w of [1, 2]) p2Hand(w, dt);
    if(SM.host) for(const r of P.on) if(r.st === 'rope' && r.k > 0 && now - r.pT > 0.7) r.k = Math.max(0, r.k - dt*0.04);   // отпустила — волна чуть относит
    if(SM.mode === 'net' && SM.host && (P.kT -= dt) <= 0){ P.kT = 0.15; const a = P.on.filter(r => r.st === 'rope').map(r => [r.id, +r.k.toFixed(3)]); if(a.length) netSend({t:'sme', k:'k', a}); }
    // акула с верёвкой
    const A = P.shAt, sh = P.shark, fetch = P.fetch, tx = fetch ? fetch.x : -1.5 + Math.sin(now*0.8)*0.25, tz = fetch ? fetch.z : -3.1, dx = tx - A.x, dz = tz - A.z, d = Math.hypot(dx, dz);
    if(d > 0.05){ const s = Math.min(d, dt*(fetch ? 9 : 5)); A.x += dx/d*s; A.z += dz/d*s; }
    if(fetch && d < 0.6){ sfx.coin(); P.fetch = null; smFloat(L('Держи круг! 🦈', 'Here’s the ring! 🦈'), smAt(A.x, A.z, 0.4), '#D9527E'); }
    A.a += smAng(d > 0.4 ? Math.atan2(-dz, dx) : 2.3, A.a)*Math.min(1, dt*6);
    sh.position.copy(smAt(A.x, A.z, smSeaY(A.x, A.z) + 0.1)); sh.rotation.set(0, A.a, Math.sin(now*6)*0.05);
    const tail = sh.children.find(c => c.position.x === -1.0); if(tail) tail.rotation.y = Math.sin(now*8)*0.4;
    P.sRope.visible = !fetch && d < 0.6; if(P.sRope.visible) P.sRope.userData.set(sh.position.clone().add(new V3(0.45, 0.15, 0.4)), P.raft.localToWorld(new V3(-1.2, 0.1, -1.05)), 0.1);
    // маяк на горизонте всё ближе
    const lz = -44 + P.got*3; P.lz = P.lz == null ? lz : P.lz + (lz - P.lz)*Math.min(1, dt*0.4); P.lh.position.copy(smAt(-P.hw(P.lz)*0.35 - 1, P.lz, -0.6)); P.lh.userData.beam.visible = true; P.lh.userData.beam.rotation.y = now*0.6;
    for(const p of [SM.me, SM.pal]) if(p) p2Draw(p, dt);
    P.raft.children.forEach(o => { if(o.userData.crew){ o.position.y = o.userData.y + Math.abs(Math.sin(now*3 + o.position.x*2))*0.05; o.rotation.x = -P.pull*0.28; } });
    if(SM.pal && SM.pal.kind === 'ping' && go && !P.cheer && !P.hand[1].r && P.on.some(r => r.st === 'sea' && r.ready) && now - (P.act || SM.t0 || now) > 7) smBotWait(SM.pal, 'Бросай круг, когда подняло! 🛟', 'Throw when they’re up high! 🛟');
    if(P.act == null) P.act = now;
    this.hud();
  },
  help(){   // Клякса ныряет и держит льдины соседей над водой: теперь круг долетает всегда
    const P = SM.P; if(P.blot.parent) P.blot.parent.remove(P.blot); SM.grp.add(P.blot); P.blotSea = true; P.blot.scale.setScalar(0.4); sfx.good();
    smSay(L('Клякса поднимает льдинку — бросай! 🐙', 'Blot is lifting the floe — throw now! 🐙'), 2600);
    if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'hlp'});
  }
};
const p2Who = () => SM.host ? 1 : 2;   // чья рука: 1 — хозяин, 2 — гость
function p2Crew(s, kind, x){ SM.P.raft.add(s.root); return {root:s.root, seal:s, kind, x, y:0, tumble:0, gone:false, yaw:Math.PI}; }
const p2Swimmer = (s, kind) => p2Crew(s, kind, SM.host ? 0.45 : -0.5);   // напарник (stormRun)
function smRing(){
  const g = new THREE.Group(), R = 0.34;
  g.add(addOutline(new THREE.Mesh(new THREE.TorusGeometry(R, 0.12, 10, 28), toon(0xFFFDF8)), 1.1));
  for(let i = 0; i < 4; i++){ const a = new THREE.Mesh(new THREE.TorusGeometry(R, 0.127, 10, 8, Math.PI/5), toon(0xE05A5A)); a.rotation.z = i*Math.PI/2; g.add(a); }
  smBake(g); g.rotation.x = -Math.PI/2; return g;
}
const smRopeGeo = new THREE.CylinderGeometry(0.035, 0.035, 1, 6), smUp = new V3(0, 1, 0);
function smRope(n, col){   // верёвка из n звеньев с провисом
  const g = new THREE.Group(), m = toon(col), a = new V3(), b = new V3();
  const im = new THREE.InstancedMesh(smRopeGeo, m, n), c = new THREE.Object3D(); im.frustumCulled = false; g.add(im);
  g.userData.set = (p, q, sag) => { const at = (k, o) => { o.lerpVectors(p, q, k); o.y -= Math.sin(k*Math.PI)*sag; return o; };
    for(let i = 0; i < n; i++){ at(i/n, a); at((i + 1)/n, b); c.position.copy(a).add(b).multiplyScalar(0.5); const l = a.distanceTo(b); c.scale.set(1, l, 1); c.quaternion.setFromUnitVectors(smUp, b.sub(a).normalize()); c.updateMatrix(); im.setMatrixAt(i, c.matrix); } im.instanceMatrix.needsUpdate = true; };
  return g;
}
/* ---------- соседи в море ----------
   P.on: {id, n — кто (P2_NB), fx — место по ширине −1…1, z, st: sea → rope, k — сколько подтянули 0…1, w — кто тянет, ready — приплыл на место} */
function p2Spawn(dt){
  const P = SM.P; if((P.nbT -= dt) > 0 || !P.queue.length || P.cheer) return;
  const n = P.queue[0], d = P2_NB[n], max = d.ping || d.big || P.got < 1 ? 1 : 2;   // медведь и Пинг — по одному: вся команда занята ими
  if(P.on.length >= max || P.on.some(r => P2_NB[r.n].big)) return;
  if(P.got >= 2 + P.bigs*2 && P.bigs < 2 && !P.big){ P.bigs++; p2Big(); P.nbT = 2.5; return; }
  P.queue.shift(); P.nbT = 1.6; P.side = -P.side;
  const m = {id:P.rid++, n, fx:d.ping || d.big ? 0.25 : +(P.side*(0.35 + Math.random()*0.5)).toFixed(2)};
  p2Add(m); if(SM.mode === 'net') netSend({t:'sme', k:'nb', r:m});
}
function p2Big(){
  SM.P.big = {z:-42}; smWindSfx(); smSay(L('Большая волна! Держитесь! 🌊', 'A big wave! Hold tight! 🌊'), 2200);
  if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'bg'});
}
function p2Add(m){
  const P = SM.P, d = P2_NB[m.n], g = new THREE.Group(), r = {...m, z:-26, y:0, st:'sea', k:0, kk:0, pT:0, o:g, ready:false}; SM.grp.add(g);
  const fl = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.9, 0.34, 18), [toon(0x9CCBE6), toon(0xDDEBF3), toon(0x9CCBE6)]), 1.05); g.add(fl);
  const fo = new THREE.Mesh(new THREE.RingGeometry(0.85, 1.25, 24), new THREE.MeshBasicMaterial({color:0xFFFFFF, transparent:true, opacity:0.6, depthWrite:false})); fo.rotation.x = -Math.PI/2; fo.position.y = 0.03; g.add(fo); r.foam = fo;
  const o = smBake(new THREE.Group().add(d.make())); o.position.y = 0.17; o.rotation.y = d.off || 0; g.add(o); r.m = o;
  const sp = smSprite('🆘', '#D9527E'); sp.position.y = d.big ? 2.5 : 1.85; sp.scale.multiplyScalar(1.5); g.add(sp); r.sp = sp;
  const go = smSprite('🛟', '#D9527E'); go.position.y = sp.position.y; go.visible = false; g.add(go); r.go = go;
  if(d.ping){   // льдина Пинга: пошире, с его голубым домиком (js/neighbors.js)
    r.ping = true; fl.scale.set(1.5, 1, 1.2); fo.scale.set(1.5, 1.2, 1); o.position.x = 0.5;
    const h = smBake(nbHouse()); h.scale.setScalar(0.72); h.position.set(-0.55, 0.17, -0.1); h.rotation.y = 0.5; g.add(h);
    p2PingSwept(); smSay(L('Это домик Пинга! Его уносит! 🏠🌊', 'It’s Ping’s little house! It’s drifting away! 🏠🌊'), 3000);
  }
  P.on.push(r);
}
function p2Float(r, dt){
  const P = SM.P, d = P2_NB[r.n];
  if(!r.ready){ r.z += Math.max(1.2, (d.z - r.z)*1.5)*dt; if(r.z >= d.z - 0.15){ r.z = d.z; r.ready = true; if(r.ping && SM.host) p2PingMeet(r); } }
  r.kk += (r.k - r.kk)*Math.min(1, dt*8);
  const z = r.z + (-1.9 - r.z)*r.kk, x = r.fx*P.hw(r.z)*(1 - r.kk*0.75); r.x = x; r.cz = z;
  let y = smSeaY(x, z); if(SM.helped && r.st === 'sea') y = Math.max(y, SM.sea.u.uA.value*0.35 - 0.32); r.y = y;
  r.o.position.copy(smAt(x, z, y + 0.12)); r.o.rotation.set((smSeaY(x, z + 0.8) - smSeaY(x, z - 0.8))/1.6*0.8, 0, (smSeaY(x + 0.8, z) - smSeaY(x - 0.8, z))/1.6*0.8 + Math.sin(now*2 + r.id)*0.04);
  const up = r.st === 'sea' && r.ready && !P.cheer && p2Ok(r) && (!r.ping || r.brave), base = 1.5;
  r.go.visible = up; r.sp.visible = r.st === 'sea' && !up && !P.cheer; r.go.scale.set(1.9*base*(1.15 + Math.sin(now*9)*0.12), 0.71*base*(1.15 + Math.sin(now*9)*0.12), 1);
  r.foam.material.opacity = 0.45 + Math.sin(now*3 + r.id)*0.2;
  r.m.rotation.z = r.ping && !r.brave ? Math.sin(now*22)*0.07 : r.st === 'rope' ? 0 : Math.sin(now*5 + r.id)*0.08;   // машут; Пинг дрожит, пока боится
}
// бросок: круг летит полсекунды. Попал — сосед держится, теперь тянем; волна спрятала — плюх, акула принесёт круг
function p2Throw(r){
  const P = SM.P, ok = p2Ok(r) ? 1 : 0, w = p2Who(); P.act = now;
  if(!SM.host){ if(now < (P.askT || 0)) return; P.askT = now + 0.8; netSend({t:'sme', k:'ask', id:r.id, ok}); return; }
  p2Fly(r, w, ok);
}
function p2Fly(r, w, ok){
  const P = SM.P, h = P.hand[w]; if(h.r || h.fly || r.st !== 'sea') return;
  if(ok) r.st = 'held';
  h.fly = {r, ok, t:0}; h.ring.visible = h.rope.visible = true; sfx.whoosh();
  if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'fly', id:r.id, w, ok});
}
function p2HandPos(w){ const p = w === p2Who() ? SM.me : SM.pal && !SM.pal.gone ? SM.pal : SM.me; return p.root.getWorldPosition(new V3()).add(new V3(0, 0.55, -0.35)); }
function p2Hand(w, dt){
  const P = SM.P, h = P.hand[w]; if(h.back > 0) h.back -= dt;
  if(h.fly){
    const f = h.fly; f.t += dt/0.5; const k = Math.min(1, f.t), a = p2HandPos(w), b = f.r.o.position.clone().add(new V3(f.ok ? 0 : 0.9, 0.35, f.ok ? 0.4 : 1.1));
    h.ring.position.lerpVectors(a, b, k); h.ring.position.y += Math.sin(k*Math.PI)*2; h.ring.rotation.z += dt*9; h.rope.userData.set(a, h.ring.position, 0.1);
    if(k >= 1){
      h.fly = null;
      if(f.ok){ h.r = f.r; f.r.st = 'rope'; f.r.w = w; f.r.pT = now; sfx.good(); burst(TEX.star, f.r.o.position.clone().add(new V3(0, 0.9, 0)), 6, 1.6, 0.24);
        smFloat(P2_NB[f.r.n].big ? L('Я тяжёлый! Тяните все!', 'I’m heavy! Pull, everyone!') : L('Поймал! Тяни!', 'Got it! Pull!'), f.r.o.position.clone().add(new V3(0, 2, 0)), '#D9527E');
        if(w === p2Who() && !P.tipP){ P.tipP = true; mgHint(L('Тяни верёвку: пальцем вниз ⬇️', 'Pull the rope: finger down ⬇️')); } }
      else {
        h.ring.visible = h.rope.visible = false; h.back = 1.3; P.fetch = {x:f.r.x + 0.9, z:f.r.cz + 1.1}; sfx.plop(); burst(TEX.drop, h.ring.position, 8, 1.8, 0.2);
        smFloat(L('Плюх! Волна спрятала 🙈', 'Plop! The wave hid them 🙈'), h.ring.position.clone().add(new V3(0, 1.1, 0)), '#2E6FA8');
        if(w === p2Who()){ sfx.arf(); if(SM.host) smMiss(); if(!P.tipM){ P.tipM = true; smSay(L('Жди, когда соседа поднимет — появится 🛟', 'Wait until the wave lifts them — you’ll see 🛟'), 2600); } }
      }
    }
  } else if(h.r){
    const r = h.r; h.ring.position.copy(r.o.position).add(new V3(0, 0.45, 0.55)); h.ring.rotation.z = 0; h.rope.userData.set(p2HandPos(w), h.ring.position, 0.45*(1 - Math.min(1, P.pull*2)));
  }
}
function p2Pull(d){
  const P = SM.P, w = p2Who(), r = P.hand[w].r; if(!r || d <= 0) return;
  P.act = now; P.pull = Math.min(1, P.pull + d*4); if(Math.random() < d*12) sfx.tick();
  if(P.tipP === true && r.k > 0.3){ P.tipP = 1; if(/Тяни вер|Pull the/.test(mgHintEl.textContent)) mgHint(''); }
  if(!SM.host){ P.sendK = (P.sendK || 0) + d; if(P.sendK > 0.03){ netSend({t:'sme', k:'pl', d:+P.sendK.toFixed(3)}); P.sendK = 0; } return; }
  p2PullDo(r, d);
}
function p2PullDo(r, d){   // спасённые и Пинг помогают: чем нас больше, тем легче
  const P = SM.P; if(r.st !== 'rope') return; r.pT = now;
  r.k = Math.min(1, r.k + d*(1 + P.got*0.07 + (SM.pal && SM.pal.kind === 'ping' && !SM.pal.gone ? 0.15 : 0))/P2_NB[r.n].w);
  if(Math.random() < 0.3) smFoamAt(r.x + (Math.random() - 0.5), r.cz + 0.9, 0.1, new V3(0, 0.8, 0.8), 0.45);
  if(P2_NB[r.n].big && r.k > 0.45 && !r.yo){ r.yo = true; smFloat(L('Раз-два — взяли! 💪', 'Heave-ho! 💪'), smAt(0, 0.4, P.y + 2), '#D9527E'); sfx.arf(); }
  if(r.k >= 1) p2Got(r, r.w);
}
// сосед у плота: прыгает к нам и дальше тянет вместе со всеми
function p2Got(r, who){
  const P = SM.P; if(r.st === 'got') return;
  r.st = 'got'; r.k = 1; P.got++; P.mt = (P.mt || 0) + 1; P.on = P.on.filter(q => q !== r);
  if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'got', id:r.id, w:who});
  for(const w of [1, 2]){ const h = P.hand[w]; if(h.r === r || h.fly && h.fly.r === r){ h.r = h.fly = null; h.ring.visible = h.rope.visible = false; } }
  if(/Тяни вер|Pull the/.test(mgHintEl.textContent)) mgHint('');
  r.sp.visible = r.go.visible = false;
  if(r.ping) return p2PingSaved(r);
  const d = P2_NB[r.n], m = r.m, seat = P2_SEAT[r.n];
  sfx.good(); smFloat(L(`${d.n}: спасибо! 💗`, `${d.n}: thank you! 💗`), r.o.position.clone().add(new V3(0, 1.9, 0)), '#D9527E');
  const from = m.getWorldPosition(new V3()), yaw = (d.off || 0) + 0.2; r.o.remove(m); SM.grp.add(m); m.position.copy(from); m.rotation.set(0, d.off || 0, 0);
  tween(0.7, k => { const to = P.raft.localToWorld(new V3(seat[0], 0.2, seat[1])); m.position.lerpVectors(from, to, k); m.position.y += Math.sin(k*Math.PI)*1.3; }, ease.lin)
    .then(() => { if(!SM || SM.P !== P) return; SM.grp.remove(m); m.position.set(seat[0], 0.2, seat[1]); m.rotation.y = yaw; m.userData.crew = true; m.userData.y = 0.2; P.raft.add(m); burst(TEX.heart, P.raft.position.clone().add(new V3(0, 1, 0)), 6, 1.4, 0.25); });
  const o = r.o, x0 = o.position.x; tween(1.4, k => { o.position.x = x0 + (r.fx < 0 ? -1 : 1)*k*4; o.position.y -= k*0.02; }, ease.lin).then(() => { if(SM && SM.P === P) SM.grp.remove(o); });   // пустая льдинка уплывает
  P.nbT = Math.min(P.nbT, 0.6);
}
/* ---------- маленькая история Пинга ----------
   Последний сосед — сам Пинг: шторм оторвал его льдинку с домиком. Он дрожит и боится; коснись экрана 3 раза — малыш
   подбадривает, Пинг отвечает. Осмелел — бросаем круг и тянем вместе с домиком. С Пингом-напарником: он сам кидается к домику.
   По сети решает хозяин: встретили (cm), подбодрили (cn), спасли (got). */
function p2PingSwept(){
  const p = SM.pal; if(!p || p.kind !== 'ping' || p.gone) return;
  sfx.plop(); smFloat(L('Мой домик! Его уносит!', 'My little house! It’s drifting away!'), p.root.getWorldPosition(new V3()).add(new V3(0, 1.4, 0)), '#D9527E');
  p.gone = true; burst(TEX.drop, p.root.getWorldPosition(new V3()), 8, 1.8, 0.2);
}
function p2PingMeet(r){
  const P = SM.P; if(P.cheer || r.st !== 'sea' || r.brave) return;
  P.cheer = {r, n:0, t:0}; if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'cm', id:r.id});
  sfx.bad(); smFloat(L('Мне страшно! 😰', 'I’m scared! 😰'), r.o.position.clone().add(new V3(0, 2.1, 0)), '#2E6FA8');
  mgHint(L('Пинг боится! Нажимай — подбодри его 💗', 'Ping is scared! Tap to cheer him up 💗'));
}
function p2Cheer(who){
  const P = SM.P, c = P.cheer; if(!c || SM.st !== 'go') return;
  if(who === 1) P.act = now;
  if(!SM.host){ if(now - c.t < 0.5) return; c.t = now; netSend({t:'sme', k:'cheer'}); sfx.purr(); return; }
  if(now - c.t < 0.9 || c.n >= P2_CHEER.length){ sfx.purr(); burst(TEX.heart, c.r.o.position.clone().add(new V3(0, 0.9, 0)), 3, 1, 0.2); return; }   // сердечки летят, а слова — по одному
  c.t = now; c.n++;
  if(SM.mode === 'net') netSend({t:'sme', k:'cn', n:c.n, w:who});
  p2CheerFx(c.n, who);
}
function p2CheerFx(n, who){
  const P = SM.P, c = P.cheer; if(!c) return;
  c.n = n; c.t = now;
  const [me, ping] = P2_CHEER[n - 1], r = c.r;
  sfx.purr(); smFloat(me, smAt(0, 0, P.y + 1.7), '#D9527E');
  burst(TEX.heart, r.o.position.clone().add(new V3(0, 0.9, 0)), 6, 1.4, 0.25);
  setTimeout(() => { if(SM && SM.P === P) smFloat(ping, r.o.position.clone().add(new V3(0, 2.1, 0)), '#2E6FA8'); }, 800);
  if(n < P2_CHEER.length) mgHint(L(`Ещё! 💗 ${n}/${P2_CHEER.length}`, `More! 💗 ${n}/${P2_CHEER.length}`));
  else { mgHint(''); setTimeout(() => { if(SM && SM.P === P && P.cheer === c){ P.cheer = null; r.brave = true; smSay(L('Пинг готов! Бросай круг 🛟', 'Ping is ready! Throw the ring 🛟'), 2400); } }, 1300); }
}
function p2PingSaved(r){
  const P = SM.P, pal = SM.pal; sfx.good(); sfx.arf();
  if(pal && pal.kind === 'ping' && pal.gone){ r.o.remove(r.m); pal.gone = false; pal.tumble = 0; pal.jump = 1; }
  else { const m = r.m; tween(0.5, k => { m.position.y = 0.17 + Math.sin(k*Math.PI)*0.7; }, ease.lin); m.rotation.z = 0; }   // прыгает от радости
  const o = r.o; burst(TEX.heart, o.position.clone().add(new V3(0, 1, 0)), 12, 2, 0.35);
  P.tow = {o}; mgHint(L('Пинг спасён — вместе с домиком! 🏠💙', 'Ping is saved — house and all! 🏠💙'));
  if(P.got >= P2_NB.length && SM.host) setTimeout(() => { if(SM && SM.P === P) p2Win(); }, 1500);
}
function p2Win(){ if(SM.st !== 'go') return; SM.st = 'end'; if(SM.mode === 'net') netSend({t:'sme', k:'win'}); p2WinFx(); }
async function p2WinFx(){
  SM.st = 'end'; sfx.good();
  mgHint(L('Все на плоту! Акула везёт нас к маяку 🗼', 'Everyone’s on the raft! The shark takes us to the lighthouse 🗼'));
  burst(TEX.heart, SM.P.raft.position.clone().add(new V3(0, 1.4, 0)), 16, 2.4, 0.32);
  await wait(2.6); if(SM) SM.end = 'win';
}
function p2Draw(p, dt){
  const P = SM.P, s = p.seal, w = p === SM.me ? p2Who() : 3 - p2Who(), h = P.hand[w], pull = p.kind === 'ping' || h.r ? P.pull : 0;
  s.root.visible = !p.gone;
  const to = h.r || h.fly && h.fly.r; p.yaw += smAng(to ? Math.PI : Math.PI - (p.x < 0 ? 2.3 : -2.3), p.yaw)*Math.min(1, dt*6);   // ждёт — вполоборота к нам, тянет — лицом к морю
  if(p.jump > 0) p.jump = Math.max(0, p.jump - dt*2);
  s.root.position.set(p.x, 0.2 + Math.sin((p.jump || 0)*Math.PI)*0.9, -0.42 + pull*0.12); s.root.rotation.set(0, p.yaw, 0);
  s.inner.rotation.x = pull ? -0.3*pull : 0; s.flap = pull > 0.1 ? 0.9 : 0.3;
  updateSeal(s, now + p.x, dt);
  if(p === SM.me && P.blotSea){ const r = P.on.find(r => r.st === 'sea'); const b = P.blot; if(r) b.position.lerp(r.o.position.clone().add(new V3(0.75, -0.25, 0.75)), Math.min(1, dt*4)); else b.position.lerp(smAt(1.9, -1.6, smSeaY(1.9, -1.6)), Math.min(1, dt*3)); }
  if(p === SM.me && P.tow){ const o = P.tow.o, x = 0.9, z = -2; o.position.lerp(smAt(x, z, smSeaY(x, z) + 0.12), Math.min(1, dt*3)); }
}
function p2Net(m){
  const P = SM.P, by = id => P.on.find(q => q.id === id);
  if(m.k === 'nb' && !SM.host) p2Add(m.r);
  else if(m.k === 'bg' && !SM.host) p2Big();
  else if(m.k === 'hlp' && !SM.host){ SM.helped = true; P2.help(); }
  else if(m.k === 'z2' && !SM.host){ const d = m.z - SM.t; SM.t = Math.abs(d) > 1 ? m.z : SM.t + d*0.4; }
  else if(m.k === 'ask' && SM.host){ const r = by(m.id); if(r) p2Fly(r, 2, m.ok); }
  else if(m.k === 'fly' && !SM.host){ const r = by(m.id); if(r) p2Fly(r, m.w, m.ok); }
  else if(m.k === 'pl' && SM.host){ const r = P.hand[2].r; if(r){ P.pull = Math.min(1, P.pull + m.d*4); p2PullDo(r, m.d); } }
  else if(m.k === 'k' && !SM.host) m.a.forEach(([id, k]) => { const r = by(id); if(r){ if(k > r.k) P.pull = Math.min(1, P.pull + (k - r.k)*3); r.k = k; } });
  else if(m.k === 'cm' && !SM.host){ const r = by(m.id); if(r) p2PingMeet(r); }
  else if(m.k === 'cheer' && SM.host) p2Cheer(2);
  else if(m.k === 'cn' && !SM.host) p2CheerFx(m.n, m.w);
  else if(m.k === 'got' && !SM.host){ const r = by(m.id); if(r) p2Got(r, m.w); else P.got++; }
  else if(m.k === 'win' && !SM.host) p2WinFx();
}

/* =====================================================================================================
   Часть 3. 🗼 Держим маяк — волна выше стены: чиним трещины, а на волну-великана зовём друзей.
   Три захода: чиним (P3_NEED) → великан. 1-й — зовём Тучу, 2-й — акулу и медведя, 3-й — всех четверых, а потом толкаем все вместе.
   Великан не наступает, пока не позвали: стоит, ворчит и брызгается (новая трещина) — спешить не надо, но и стоять незачем
   ===================================================================================================== */
const P3_N = 5, p3X = i => (i - 2)*1.18, P3_WZ = -1.3, P3_STAND = 0.35, P3_FIX = 0.45;
const P3_NEED = [[4, 4, 4], [4, 5, 6]];   // сколько починок в каждом заходе: одной / вдвоём
const P3_LEAD = 3;   // Пинг чинит не больше, чем ты, плюс три
const P3_TEAM = {
  cloud:{ic:'☁️', say:L('Дую-у-у! 💨', 'Whoo-oosh! 💨')},
  shark:{ic:'🦈', say:L('Хвостом её! 🦈', 'Tail splash! 🦈')},
  bear:{ic:'🐻‍❄️', say:L('Лови снежок! ☃️', 'Catch a snowball! ☃️')},
  blot:{ic:'🐙', say:L('Чернильный чих! 🐙', 'Ink sneeze! 🐙')}
};
const P3_GIANT = [['cloud'], ['shark', 'bear'], ['cloud', 'shark', 'bear', 'blot']], P3_PUSH = 6, P3_GZ = -6;
const P3_CRACK = [1, 2].map(lv => canvasTex(128, (g, w, h) => {
  g.lineCap = 'round'; g.lineJoin = 'round';
  for(const [lw, c] of [[lv > 1 ? 16 : 13, '#3B3A4A'], [lv > 1 ? 8 : 6, lv > 1 ? '#5FB8E8' : '#8FD3F5']]){
    g.lineWidth = lw; g.strokeStyle = c; g.beginPath();
    g.moveTo(64, 6); g.lineTo(52, 40); g.lineTo(72, 62); g.lineTo(56, 96); g.lineTo(66, 122);
    g.moveTo(52, 40); g.lineTo(28, 50); g.moveTo(72, 62); g.lineTo(98, 70);
    if(lv > 1){ g.moveTo(56, 96); g.lineTo(26, 110); g.moveTo(72, 62); g.lineTo(96, 30); g.moveTo(28, 50); g.lineTo(12, 76); }
    g.stroke();
  }
}));
const p3Sum = (a, n) => a.slice(0, n).reduce((s, x) => s + x, 0);
const P3 = {
  helpAt:2,
  intro:() => [L('Волны бьют в ледяную стену у маяка! 🗼', 'Waves are hitting the ice wall by the lighthouse! 🗼'),
    L('Вся команда здесь: Туча, акула, медведь и Клякса 💪', 'The whole team is here: the Cloud, the shark, the bear and Blot 💪'),
    L('Трещина? Коснись её — починим! 🧊', 'A crack? Tap it — we’ll fix it! 🧊')],
  setup(){
    const G = SM.grp, P = SM.P;
    smSea(0.42, [0, 1.7, 4.4, 2.9], 1);
    const ground = smFloe(4.4, 3.1, 3); ground.position.copy(smAt(0, 1.8, 0)); G.add(ground);
    const lh = smTower(0.62); lh.position.copy(smAt(-3.3, 2.9, -0.05)); G.add(lh); P.lh = lh;
    lh.userData.lamp.material.color.setHex(0xFFF1B8); lh.userData.beam.children.forEach(c => c.material.opacity = 0.16);
    P.blocks = [];
    for(let i = 0; i < P3_N; i++){
      const g = new THREE.Group(); g.position.copy(smAt(p3X(i), P3_WZ, 0)); G.add(g);
      const b = addOutline(new THREE.Mesh(new THREE.BoxGeometry(1.14, 1.15, 0.75), toon(0xAEDDF3)), 1.03); b.position.y = 0.5; g.add(b);
      const cap = new THREE.Mesh(new THREE.SphereGeometry(0.62, 16, 8), toon(0xFFFFFF)); cap.scale.set(1, 0.28, 0.68); cap.position.y = 1.07;
      const hl = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.55), new THREE.MeshBasicMaterial({color:0xE8F8FF})); hl.position.set(-0.4, 0.6, 0.385); hl.rotation.z = -0.2; g.add(smBake(new THREE.Group().add(cap, hl)));
      const cr = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.98), new THREE.MeshBasicMaterial({map:P3_CRACK[0], transparent:true, depthWrite:false})); cr.position.set(0, 0.5, 0.39); cr.visible = false; g.add(cr);
      P.blocks.push({i, lv:0, g, cr, sprayT:0, mat:b.material});
    }
    P.need = P3_NEED[SM.mode === 'solo' ? 0 : 1]; P.total = p3Sum(P.need, 3);
    Object.assign(P, {waves:[], waveT:2, pr:0, act:0, leaks:0, g:null, push:0, camK:0, shakeT:0});
    // команда на своих местах
    const cl = makeCloud(); cloudKind(cl, true); cl.scale.setScalar(0.5); G.add(cl);
    const sh = smShark(0.9); G.add(sh);
    const bear = smBear(0.48); G.add(bear); const blot = smBlot(0.55); G.add(blot);
    P.team = {
      cloud:{o:cl, at:[-1.9, 3.7, -4.2], yaw:0.25}, shark:{o:sh, at:[1.75, null, -4.4], yaw:-Math.PI/2 - 0.5},
      bear:{o:bear, at:[1.75, 0, 2.5], yaw:-0.3}, blot:{o:blot, at:[-1.9, null, -4.1], yaw:0.3}
    };
    for(const [k, f] of Object.entries(P.team)){ f.k = k; f.busy = 0; const s = smSprite(P3_TEAM[k].ic + ' !', '#D9527E'); s.visible = false; G.add(s); f.sp = s; const c = smSpot(1, 1); c.rotation.x = 0; c.material.map = TEX.puff; c.material.needsUpdate = true; c.visible = false; G.add(c); f.halo = c; }
    // запас льдинок у медведя
    const pile = new THREE.Group(); G.add(pile);
    for(const [x, y, z] of [[0, 0, 0], [0.5, 0, 0.1], [0.25, 0.36, 0.05]]){ const c = addOutline(new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.36, 0.4), toon(0xC4E6F6)), 1.06); c.position.copy(smAt(2.45 + x, 1.35 + z, 0.18 + y)); pile.add(c); }
    smBake(pile);
    const ms = smMe(); SM.me = smActor(ms.root, ms, 'me', SM.host ? -0.65 : 0.65, P3_STAND); SM.me.tgt = null; SM.me.fix = 0;
    mgOn(mgRoot, 'pointerdown', e => {
      if(e.target.closest('button') || SM.st !== 'go') return; e.preventDefault();
      const P = SM.P, far = (o, y) => { const s = toScreen(o.position.clone().add(new V3(0, y, 0))); return Math.hypot(s.x - e.clientX, s.y - e.clientY); };
      if(P.g && P.g.st === 'push') return p3Push(1);
      if(P.g && P.g.st === 'call'){   // великан ждёт: сначала смотрим, не позвали ли друга
        let f = null, fd = Math.max(70, innerWidth*0.16);
        for(const k of P.g.need) if(!P.g.did.has(k)){ const d = Math.min(far(P.team[k].o, 0.5), far(P.team[k].sp, 0)); if(d < fd){ fd = d; f = k; } }
        if(f && !P.blocks.some(b => b.lv > 0 && far(b.g, 0.5) < fd)) return p3Call(f);
      }
      let best = -1, bd = Math.max(80, innerWidth*0.2);
      for(const b of P.blocks){ const d = far(b.g, 0.5); if(d < bd){ bd = d; best = b.i; } }
      if(best < 0) return;
      SM.me.tgt = best; sfx.tap();
    });
    mgOn(window, 'keydown', e => {
      if(SM.st !== 'go') return; const n = +e.key, g = SM.P.g;
      if(n >= 1 && n <= 5) SM.me.tgt = n - 1;
      else if(e.key === ' ' && !e.repeat && g){ e.preventDefault(); if(g.st === 'push') p3Push(1); else if(g.st === 'call'){ const k = g.need.find(k => !g.did.has(k)); if(k) p3Call(k); } }
    });
  },
  hud(){ const P = SM.P, g = P.g; smHud(`${smPart()}<span class="pill">${g ? `🌊 <b>${P.act + 1}/3</b>` : `🧊 <b>${P.act > 2 ? P.total : Math.max(0, P.pr - p3Sum(P.need, P.act))}/${P.act > 2 ? P.total : P.need[P.act]}</b>`}</span>${smBar((P.act > 2 ? 99 : P.pr + P.act*3 + (g ? g.did.size/g.need.length*2 : 0))/(P.total + 9))}`); },
  step(dt){
    const P = SM.P, go = SM.st === 'go';
    for(const o of [SM.me, SM.pal]){ if(!o || o.gone || o.kind === 'net') continue; if(o.kind !== 'me' && go && SM.host) p3AI(o); p3Walk(o, dt); }
    if(SM.pal && SM.pal.kind === 'net') smPalFollow(SM.pal, dt);
    if(SM.host && go && !P.g){
      if(P.pr >= p3Sum(P.need, P.act + 1)){ if(!P.waves.length) p3Giant(P.act); }
      else if((P.waveT -= dt) <= 0){ P.waveT = Math.max(2.1, 3.1 - P.act*0.35)*(SM.helped ? 1.12 : 1)*(0.9 + Math.random()*0.2); p3Wave(); }
    }
    P.waves = P.waves.filter(w => {
      w.z += dt*5.4; w.t += dt; w.o.position.copy(smAt(w.x, w.z, smSeaY(w.x, w.z) + 0.1)); w.o.userData.set(() => Math.min(1, w.t*1.2), Math.max(0, (w.z + 5)*0.12));
      if(Math.random() < 0.3) smFoamAt(w.x + (Math.random() - 0.5)*w.len, w.z + 0.5, 0.8, new V3(0, 1, 1), 0.45);
      w.marks.forEach((m, j) => m.position.y = P.blocks[w.a + j].g.position.y + 1.75 + Math.abs(Math.sin(now*6))*0.12);
      if(w.z >= P3_WZ - 0.7){ SM.grp.remove(w.o); w.marks.forEach(m => SM.grp.remove(m)); p3Hit(w); return false; }
      return true;
    });
    for(const b of P.blocks){
      b.cr.visible = b.lv > 0; if(b.lv) b.cr.material.map = P3_CRACK[b.lv - 1];
      b.mat.color.setHex(b.lv === 2 ? 0x86C0E0 : b.lv ? 0x9CD0EA : 0xAEDDF3);
      if(b.lv === 2 && (b.sprayT -= dt) <= 0){ b.sprayT = 0.12; emit(TEX.drop, b.g.position.clone().add(new V3((Math.random() - 0.5)*0.6, 0.6, 0.4)), {v:new V3((Math.random() - 0.5), 1.2, 1.6), g:4, life:0.6, size:0.12}); }
    }
    p3GiantStep(dt); p3TeamStep(dt);
    const u = P.lh.userData; u.glow.material.opacity = 0.6 + Math.sin(now*3)*0.12; u.glow.scale.setScalar(2.4); u.beam.rotation.y = now*0.5; u.beam.visible = P.camK < 0.5;
    // камера: сначала показывает маяк и всех, потом встаёт за стеной; перед великаном отъезжает вверх
    P.camK += ((SM.st === 'ready' && now - (P.t0 = P.t0 || now) < 2 ? 0 : 1) - P.camK)*Math.min(1, dt*1.6);
    P.up = (P.up || 0) + ((P.g ? 1 : 0) - (P.up || 0))*Math.min(1, dt*1.5); P.shakeT = Math.max(0, P.shakeT - dt);
    const tv = Math.tan(THREE.MathUtils.degToRad(camera.fov)/2), d = Math.max(3.15/(tv*Math.min(camera.aspect, 1.5)), 4.9/tv), q = 0.5 - P.up*0.13, k = ease.io(Math.min(1, P.camK)), sk = P.shakeT*0.12;
    const look = smAt(-2.4*(1 - k) + Math.sin(now*50)*sk, -0.9 + (1 - k)*2, 0.75 + (1 - k)*1.2 + P.up*0.5 + Math.cos(now*43)*sk);
    runCam.look.copy(look); runCam.pos.copy(look).add(new V3(0, Math.sin(q)*d, Math.cos(q)*d));
    this.hud();
  },
  help(){   // Клякса забирается на стену и держит щупальцами: больше не протекает
    const P = SM.P; P.team.blot.at = [0, 1.15, P3_WZ - 0.1]; P.team.blot.wall = true;
    toast(L('Клякса держит стену! 🐙💜', 'Blot is holding the wall! 🐙💜'), 2600); sfx.good();
    if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'hlp3'});
  }
};
function p3Walk(o, dt){
  const P = SM.P;
  if(o.fix > 0){
    o.fix -= dt; o.z = P3_STAND - 0.45; o.hop += dt*20;
    if(o.fix <= 0){
      o.hop = 0; const i = o.tgt; o.tgt = null;
      if(SM.host) p3Fix(i, o); else if(o === SM.me) netSend({t:'sme', k:'fix', i});
    }
  } else if(o.tgt != null){
    const tx = p3X(o.tgt) + (o === SM.me ? -0.12 : 0.42);   // вдвоём у одного блока — рядом, а не друг в друге
    o.z += (P3_STAND - o.z)*Math.min(1, dt*8);
    if(smMoveTo(o, tx, o.z, 3.8, dt)){
      const b = P.blocks[o.tgt];
      if(b.lv > 0){ o.fix = P3_FIX; o.yaw = Math.PI; sfx.tick(); }
      else { if(o === SM.me) smFloat(L('Тут крепко 👍', 'This one is fine 👍'), b.g.position.clone().add(new V3(0, 1.4, 0))); o.tgt = null; }
    }
  } else { o.z += (P3_STAND - o.z)*Math.min(1, dt*8); o.hop = 0; o.yaw = SM.P.g ? Math.PI : o.x < 0 ? 0.35 : -0.35; }
  smDraw(o, dt);
}
function p3AI(o){   // Пинг: к самой большой трещине, куда не идёшь ты
  if(o.tgt != null || o.fix > 0) return;
  if(!smBotMay(P3_LEAD)){ if(o.kind === 'ping' && SM.P.blocks.some(b => b.lv > 0)) smBotWait(o, 'Твоя очередь! Коснись льдинки с трещиной 🧊', 'Your turn! Tap a cracked block 🧊'); return; }
  const P = SM.P, busy = new Set([SM.me.tgt, SM.pal && SM.pal.tgt].filter(v => v != null));
  const c = P.blocks.filter(b => b.lv > 0 && !busy.has(b.i)).sort((a, b) => b.lv - a.lv || Math.abs(p3X(a.i) - o.x) - Math.abs(p3X(b.i) - o.x));
  if(c.length) o.tgt = c[0].i;
}
function p3Wave(a, n){
  const P = SM.P, spawn = a == null;
  if(spawn){ n = Math.random() < 0.25 + P.act*0.25 ? 2 : 1; a = Math.floor(Math.random()*(P3_N - n + 1)); if(SM.mode === 'net') netSend({t:'sme', k:'w3', a, n}); }
  const len = n*1.18 + 0.5, o = smBreaker(len, 1.25 + P.act*0.2), x = (p3X(a) + p3X(a + n - 1))/2;
  const marks = [];   // «!» над блоками, куда ударит волна
  for(let i = a; i < a + n; i++){ const m = smSprite('❗', '#D9527E'); m.scale.multiplyScalar(1.2); m.position.copy(P.blocks[i].g.position).add(new V3(0, 1.75, 0)); SM.grp.add(m); marks.push(m); }
  SM.grp.add(o); P.waves.push({a, n, len, o, x, z:-12, t:0, marks});
}
function p3Hit(w){
  const P = SM.P; let leak = false;
  sfx.splash(); for(let i = 0; i < 6; i++) smFoamAt(w.x + (Math.random() - 0.5)*w.len, P3_WZ - 0.3, 1.1, new V3((Math.random() - 0.5)*2, 2 + Math.random()*1.5, 0.6), 0.55);
  if(!SM.host) return;
  for(let i = w.a; i < w.a + w.n; i++){ const b = P.blocks[i]; if(b.lv < 2) b.lv++; else leak = true; }
  if(leak && !SM.helped){
    P.leaks++; smMiss();
    smFloat(L('Протекло! 💦', 'A leak! 💦'), smAt(w.x, P3_WZ, 1.8), '#2E6FA8'); burst(TEX.drop, smAt(w.x, P3_WZ + 0.6, 0.8), 12, 1.8, 0.16); smStarHat(SM.me);
    if(P.leaks === 1) smSay(L('Сначала чини, где капает! 🧊', 'Fix the dripping ones first! 🧊'), 2200);
  }
  p3Sync();
}
function p3Fix(i, o){
  const P = SM.P, b = P.blocks[i]; if(!b || !b.lv) return;
  b.lv--; if(!P.g && P.act < 3) P.pr++;
  if(o === SM.me) P.mt = (P.mt || 0) + 1; else if(smBot(o)) P.bt = (P.bt || 0) + 1;
  p3FixFx(b); p3Sync();
}
function p3FixFx(b){   // медведь подаёт льдинку, она встаёт в стену
  const P = SM.P; sfx.thud(); sfx.lever();
  const cube = addOutline(new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.4, 0.3), toon(0xC4E6F6)), 1.06), from = P.team.bear.o.position.clone().add(new V3(0, 1.3, 0)), to = b.g.position.clone().add(new V3(0, 0.6, 0.4)); SM.grp.add(cube); P.team.bear.toss = 0.4;
  tween(0.35, k => { cube.position.lerpVectors(from, to, k); cube.position.y += Math.sin(k*Math.PI)*1; cube.rotation.x = k*6; }, ease.lin).then(() => { if(SM) SM.grp.remove(cube); burst(TEX.star, b.g.position.clone().add(new V3(0, 0.8, 0.4)), 5, 1.2, 0.2); });
  smFloat(b.lv ? L('Ещё разок!', 'One more!') : '+1 🧊', b.g.position.clone().add(new V3(0, 1.6, 0)), '#3E8DB8');
}
/* ---------- волна-великан ----------
   P.g = {a — заход, need — кого звать, did, st: come → call → (push) → fall, z, h, o, face} */
function p3Giant(a){
  const P = SM.P, o = smBreaker(9.4, 4.1), H = 2.5 + a*0.8; o.userData.h = H; SM.grp.add(o);
  // ворчливая мордашка: волна большая, но не страшная
  const face = new THREE.Group(); o.add(face); const eyes = [];
  for(const sd of [-1, 1]){
    const e = new THREE.Mesh(SMALL, inkMat); e.scale.set(0.13, 0.17, 0.06); e.position.set(sd*0.5, 0, 0); face.add(e); eyes.push(e);
    const h = new THREE.Mesh(SMALL, whiteMat); h.scale.setScalar(0.045); h.position.set(sd*0.5 + 0.04, 0.06, 0.06); face.add(h);
    const bl = new THREE.Mesh(new THREE.CircleGeometry(0.16, 16), new THREE.MeshBasicMaterial({color:0xFF9BB8, transparent:true, opacity:0.75})); bl.position.set(sd*0.85, -0.22, 0); face.add(bl);
    const br = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.07, 0.05), inkMat); br.position.set(sd*0.5, 0.33, 0.02); br.rotation.z = sd*0.35; face.add(br); eyes.push(br);
  }
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.04, 6, 14, Math.PI), inkMat); mouth.position.set(0, -0.32, 0.02); face.add(mouth);
  P.g = {a, need:P3_GIANT[a], did:new Set(), st:'come', z:-15, h:H, H, o, face, eyes, mouth, t:0, spit:5, tilt:0, n:0};
  if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'gi', a});
  smWindSfx(); smThunder(); sfx.caw(); mgHint(L('Ой-ой… Волна-великан! 🌊', 'Uh-oh… A giant wave! 🌊'));
}
function p3CallHint(){
  const g = SM.P.g, left = g.need.filter(k => !g.did.has(k)); if(!left.length) return;
  mgHint(g.a === 0 ? L('Позови Тучу — коснись её! ☁️', 'Call the Cloud — tap her! ☁️') : L(`Зови друзей! ${left.map(k => P3_TEAM[k].ic).join(' ')}`, `Call your friends! ${left.map(k => P3_TEAM[k].ic).join(' ')}`));
}
function p3GiantStep(dt){
  const P = SM.P, g = P.g; if(!g) return;
  g.t += dt;
  if(g.st === 'come'){ g.z += (P3_GZ + 0.4 - g.z)*Math.min(1, dt*1.5); if(g.z > P3_GZ){ g.st = 'call'; p3CallHint(); } }
  else if(g.st === 'call' && SM.host && SM.st === 'go'){
    if((g.spit -= dt) <= 0){   // ждать можно сколько угодно, но великан брызгается
      g.spit = 5.5; const b = P.blocks[Math.floor(Math.random()*P3_N)]; if(b.lv < 2) b.lv++; p3Sync(); sfx.plop();
      smFloat(L('Бу-бу-бу!', 'Grumble!'), smAt(0, g.z + 1, g.h + 0.5), '#2E6FA8'); burst(TEX.drop, b.g.position.clone().add(new V3(0, 1.2, 0)), 6, 1.4, 0.18);
    }
    if(g.did.size === g.need.length && (g.done = (g.done || 0) + dt) > 1.1) p3GiantNext();
  }
  const want = g.st === 'push' ? 2.3 : g.H*(1 - 0.5*g.did.size/g.need.length*(g.a === 2 ? 0.5 : 1)); if(g.st !== 'fall') g.h += (want - g.h)*Math.min(1, dt*3);
  g.tilt += ((g.st === 'push' ? 0.45 - g.n/P3_PUSH*0.9 : g.st === 'fall' ? g.a === 2 ? -1.1 : 0.9 : 0.12 + Math.sin(now*1.6)*0.1) - g.tilt)*Math.min(1, dt*5);
  g.o.userData.h = g.h; g.o.userData.set(() => 1, g.tilt);
  g.o.position.copy(smAt(0, g.z, -0.4 + Math.sin(now*2)*0.06));
  g.face.position.set(Math.sin(now*0.9)*0.25, g.h*0.5, g.h*0.12 + 0.35 + Math.max(0, g.tilt)*0.3); g.face.rotation.x = -0.1; g.face.scale.setScalar(Math.max(0.4, g.h*0.34));
  if(Math.random() < 0.2) smFoamAt((Math.random() - 0.5)*6.5, g.z + 1, g.h*0.8, new V3(0, 0.5, 0.8), 0.6);
}
// зовём друга: каждый сбивает волну по-своему
function p3Call(k){
  const P = SM.P, g = P.g; if(!g || g.st !== 'call' || g.did.has(k) || !g.need.includes(k)) return;
  if(!SM.host){ netSend({t:'sme', k:'call', f:k}); return; }
  p3CallFx(k); if(SM.mode === 'net') netSend({t:'sme', k:'call', f:k});
}
function p3CallFx(k){
  const P = SM.P, g = P.g; if(!g || g.did.has(k)) return;
  g.did.add(k); g.spit = 6; const f = P.team[k], o = f.o, at = () => smAt(0, g.z + 0.9, g.h*0.75); f.busy = 1.3;
  sfx.good(); smFloat(P3_TEAM[k].say, o.position.clone().add(new V3(0, k === 'cloud' ? -1 : 1.4, 0)), '#D9527E');
  if(k === 'cloud'){ smWindSfx(); for(let i = 0; i < 9; i++) setTimeout(() => { if(SM && SM.P === P) emit(TEX.puff, o.position.clone().add(new V3(0.3, -0.2, 0.4)), {v:new V3(2 + Math.random(), -1.2 + Math.random()*0.6, -0.6), life:0.9, size:0.5, grow:1.4}); }, i*90); }
  else if(k === 'shark') setTimeout(() => { if(!SM || SM.P !== P) return; sfx.splash(); burst(TEX.drop, at(), 14, 3, 0.3); for(let i = 0; i < 8; i++) smFoamAt((Math.random() - 0.5)*3, g.z + 1, 1, new V3((Math.random() - 0.5)*3, 2.5, 0), 0.7); }, 600);
  else {
    const ball = addOutline(new THREE.Mesh(SMALL, toon(k === 'bear' ? 0xFFFFFF : 0x9B7BEA)), 1.08); ball.scale.setScalar(k === 'bear' ? 0.42 : 0.3); SM.grp.add(ball); const from = o.position.clone().add(new V3(0, 1.2, 0)); sfx.whoosh();
    tween(0.65, q => { ball.position.lerpVectors(from, at(), q); ball.position.y += Math.sin(q*Math.PI)*1.6; }, ease.lin).then(() => { if(!SM || SM.P !== P) return; SM.grp.remove(ball); sfx.plop();
      for(let i = 0; i < 9; i++){ emit(TEX.puff, at(), {v:new V3((Math.random() - 0.5)*4, Math.random()*2, 1), g:3, life:0.8, size:0.4, grow:1}); if(k === 'blot') parts[parts.length - 1].sp.material.color.setHex(0x8E6FE0); }
      if(k === 'blot') smFloat(L('Ап… чхи-буль!', 'Ah… choo-blub!'), smAt(0, g.z + 1, g.h + 0.4), '#2E6FA8'); });
  }
  if(g.did.size < g.need.length) p3CallHint(); else mgHint('');
}
function p3GiantNext(){ const g = SM.P.g; if(g.a === 2) p3PushStart(); else p3Fall(); if(SM.mode === 'net') netSend({t:'sme', k:g.a === 2 ? 'gpush' : 'gfall'}); }
function p3PushStart(){ const P = SM.P; P.g.st = 'push'; P.g.n = 0; for(const b of P.blocks) b.lv = 0; SM.me.tgt = null; SM.me.fix = 0; sfx.caw(); mgHint(L('Все вместе! Жми, жми, жми! 💪', 'All together! Tap, tap, tap! 💪')); }
function p3Push(){
  const P = SM.P, g = P.g; if(!g || g.st !== 'push' || now - (P.pushT || 0) < 0.16) return; P.pushT = now;
  if(!SM.host){ netSend({t:'sme', k:'ph'}); p3PushFx(); return; }
  p3PushDo();
}
function p3PushDo(){
  const P = SM.P, g = P.g; if(!g || g.st !== 'push') return;
  g.n++; p3PushFx(); if(SM.mode === 'net') netSend({t:'sme', k:'pn', n:g.n});
  if(g.n >= P3_PUSH){ p3Fall(); if(SM.mode === 'net') netSend({t:'sme', k:'gfall'}); }
}
function p3PushFx(){ const P = SM.P; P.heave = 1; P.shakeT = 0.3; sfx.thud(); sfx.whoosh(); for(let i = 0; i < 3; i++) emit(TEX.star, smAt((Math.random() - 0.5)*5, P3_WZ, 1.2), {v:new V3(0, 1.5, -1.5), life:0.6, size:0.25, spin:4}); }
// великан падает: первые два — на стену маленьким «плюх», последний — от нас, в море, и хихикает
function p3Fall(){
  const P = SM.P, g = P.g; if(!g || g.st === 'fall') return;
  g.st = 'fall'; mgHint(''); g.eyes.forEach((e, i) => { if(i % 2) e.visible = false; }); g.mouth.rotation.z = Math.PI; g.mouth.position.y = -0.18;
  const h0 = g.h, z0 = g.z, last = g.a === 2; sfx.splash(); smThunder();
  tween(last ? 1.3 : 0.8, k => { g.h = Math.max(0.05, h0*(1 - k)); g.z = z0 + (last ? -5 : 2.4)*k; }, ease.io).then(() => {
    if(!SM || SM.P !== P) return; SM.grp.remove(g.o); P.g = null; P.shakeT = 0.5; sfx.splash();
    for(let i = 0; i < 16; i++) smFoamAt((Math.random() - 0.5)*6, last ? -7 : P3_WZ - 0.4, 0.8, new V3((Math.random() - 0.5)*3, 3 + Math.random()*2.5, last ? -1 : 0.8), 0.9);
    smFloat(last ? L('Буль… Ладно, ухожу!', 'Blub… Fine, I’m off!') : L('Плюх! Всего-то! 💦', 'Plop! That’s all! 💦'), smAt(0, last ? -5 : P3_WZ, 2.3), '#2E6FA8');
    P.act++; P.waveT = 2.2;
    if(last){ if(SM.host) p3Win(); }
    else { if(SM.host){ P.blocks[1].lv = Math.max(1, P.blocks[1].lv); P.blocks[3].lv = Math.max(1, P.blocks[3].lv); p3Sync(); } smSay(P.act === 1 ? L('Волны растут — чиним дальше! 🧊', 'The waves are growing — keep fixing! 🧊') : L('Последний заход! Держимся! 💪', 'The last round! Hold on! 💪'), 2200); }
  });
}
function p3TeamStep(dt){
  const P = SM.P, g = P.g; P.heave = Math.max(0, (P.heave || 0) - dt*4);
  for(const f of Object.values(P.team)){
    const o = f.o, sea = f.at[1] == null, act = f.busy > 0 ? Math.sin((1.3 - f.busy)/1.3*Math.PI) : 0; f.busy = Math.max(0, f.busy - dt);
    let [x, y, z] = f.at; x += Math.sin(now*0.7 + z)*0.12;
    if(sea) y = smSeaY(x, z) + (f.k === 'blot' ? 0 : 0.08); else if(f.k === 'cloud') y += Math.sin(now*1.5)*0.12;
    if(f.k === 'shark'){ y += act*2; z -= act*0.4; x -= act*1.2; o.rotation.z = act*0.9; const t = o.children.find(c => c.position.x === -1.0); if(t) t.rotation.y = Math.sin(now*8)*0.4; }
    else if(f.k === 'cloud'){ x += act*0.6; o.scale.setScalar(0.5*(1 + act*0.35)); }
    else if(f.k === 'blot') y += act*0.8 + (f.wall ? Math.sin(now*3)*0.02 : 0);
    else { f.toss = Math.max(0, (f.toss || 0) - dt); y += act*0.35 + f.toss*0.3; o.rotation.x = -act*0.25; }
    if(g && g.st === 'push' && f.k !== 'cloud'){ if(f.k === 'bear'){ x = 2.1; z = 0.4; } y += P.heave*0.25; }
    o.position.lerp(smAt(x, z, y), Math.min(1, dt*(act ? 14 : 6)));
    const call = !!g && g.st === 'call' && g.need.includes(f.k) && !g.did.has(f.k), tall = f.k === 'bear' ? 2.3 : f.k === 'cloud' ? 1 : 1.35;
    o.rotation.y = g && f.k === 'bear' && !call ? Math.PI*0.95 : f.yaw + Math.sin(now*0.8 + z)*0.1;
    f.sp.visible = f.halo.visible = call;
    if(call){ f.sp.position.copy(o.position).add(new V3(0, tall + Math.abs(Math.sin(now*5))*0.18, 0.2)); f.sp.scale.set(2.1, 0.79, 1); f.halo.position.copy(o.position).add(new V3(0, f.k === 'bear' ? 1.15 : 0.45, -0.7)); f.halo.quaternion.copy(camera.quaternion); f.halo.scale.setScalar((f.k === 'bear' ? 1.2 : 1.7) + Math.sin(now*5)*0.2); f.halo.material.opacity = 0.85; }
  }
  if(P.heave > 0 || g && g.st === 'push') for(const p of [SM.me, SM.pal]) if(p && !p.gone){ p.root.position.z -= 0.45; p.root.rotation.x = -P.heave*0.3; }
  if(!g || g.st !== 'push') for(const p of [SM.me, SM.pal]) if(p) p.root.rotation.x = 0;
}
function p3Sync(){ const P = SM.P; if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'blk', lv:P.blocks.map(b => b.lv), pr:P.pr}); }
function p3Win(){ SM.st = 'end'; if(SM.mode === 'net') netSend({t:'sme', k:'win'}); p3WinFx(); }
async function p3WinFx(){
  SM.st = 'end'; sfx.good();
  const P = SM.P; P.waves.forEach(w => { SM.grp.remove(w.o); w.marks.forEach(m => SM.grp.remove(m)); }); P.waves = [];
  if(P.g){ SM.grp.remove(P.g.o); P.g = null; }
  mgHint(L('Маяк выстоял! Вместе мы сильнее волны 🗼💪', 'The lighthouse held! Together we’re stronger than the wave 🗼💪'));
  for(const b of P.blocks){ b.lv = 0; burst(TEX.star, b.g.position.clone().add(new V3(0, 1, 0.3)), 4, 1.2, 0.2); }
  for(const f of Object.values(P.team)) burst(TEX.heart, f.o.position.clone().add(new V3(0, 1, 0)), 4, 1.4, 0.26);
  SM.rain = 0.5; await wait(2.8); if(SM) SM.end = 'win';
}
function p3Net(m){
  const P = SM.P;
  if(m.k === 'w3' && !SM.host) p3Wave(m.a, m.n);
  else if(m.k === 'blk' && !SM.host){ m.lv.forEach((v, i) => { const b = P.blocks[i], was = b.lv; b.lv = v; if(v < was) p3FixFx(b); }); P.pr = m.pr; }
  else if(m.k === 'fix' && SM.host) p3Fix(m.i, SM.pal);
  else if(m.k === 'hlp3' && !SM.host){ SM.helped = true; P3.help(); }
  else if(m.k === 'gi' && !SM.host) p3Giant(m.a);
  else if(m.k === 'call'){ if(SM.host) p3Call(m.f); else { if(P.g && P.g.st === 'come') P.g.st = 'call'; p3CallFx(m.f); } }
  else if(m.k === 'gpush' && !SM.host){ if(P.g) p3PushStart(); }
  else if(m.k === 'ph' && SM.host) p3PushDo();
  else if(m.k === 'pn' && !SM.host){ if(P.g){ P.g.n = m.n; p3PushFx(); } }
  else if(m.k === 'gfall' && !SM.host) p3Fall();
  else if(m.k === 'win' && !SM.host) p3WinFx();
}

/* =====================================================================================================
   Часть 4. 🌈 Глаз бури: подъём на маяк в ветер и зажечь лампу
   ===================================================================================================== */
const P4_R = 1.95, P4_TURNS = 2, P4_H = 7.2, P4_V = 0.052, P4_A0 = 0.35;
const P4_SPIN = [3, 4];   // сколько оборотов пальцем вокруг лампы: одной / вдвоём (напарник крутит тоже)
const P4_LEAD = 0.5;   // Пинг крутит лампу, только пока крутишь ты (не дальше твоего + пол-оборота)
const p4Ang = h => P4_A0 - h*P4_TURNS*Math.PI*2;
const p4Pos = (h, dr = 0) => { const a = p4Ang(h); return {x:Math.sin(a)*(P4_R + dr), z:Math.cos(a)*(P4_R + dr), y:0.15 + h*(P4_H - 0.15)}; };
const P4 = {
  helpAt:1,
  intro:() => [L('Глаз бури: стало тихо и темно… Клякса светит, Туча держит ветер ☁️🐙', 'The eye of the storm: it’s quiet and dark… Blot shines, the Cloud holds back the wind ☁️🐙'),
    L('Поднимись на маяк и зажги его! 🗼', 'Climb the lighthouse and light it up! 🗼'),
    L('🌬️ Ветер! Нажми и держи палец на экране — тогда не сдует ✋', '🌬️ Wind! Press and hold your finger on the screen — then it won’t blow you away ✋')],
  setup(){
    const G = SM.grp, P = SM.P;
    smWater(0x3F6F90);
    const rock = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 4.2, 1.2, 10), toon(0xA9B8C8)), 1.02); rock.position.copy(smAt(0, 0, -0.85)); G.add(rock);
    const lh = smLighthouse(P4_H); lh.position.copy(smAt(0, 0, -0.25)); G.add(lh); P.lh = lh;
    // винтовая лестница с перилами
    const n = 44, stepM = toon(0xFFFDF8), railM = toon(0xD9527E);
    for(let i = 0; i < n; i++){
      const h = i/(n - 1), p = p4Pos(h, 0), a = p4Ang(h);
      const st = addOutline(new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.1, 0.5), stepM), 1.05); st.position.copy(smAt(p.x, p.z, p.y - 0.2)); st.rotation.y = a; G.add(st);
      if(i % 3 === 0){ const q = p4Pos(h, 0.42); const post = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.55, 6), railM); post.position.copy(smAt(q.x, q.z, q.y + 0.05)); G.add(post); }
    }
    const pts = []; for(let i = 0; i <= 120; i++){ const q = p4Pos(i/120, 0.42); pts.push(smAt(q.x, q.z, q.y + 0.32)); }
    G.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 240, 0.035, 6), railM));
    // Клякса светит рядом, Туча держит ветер
    const blot = glOctoModel(); blot.scale.setScalar(0.3); G.add(blot); P.blot = blot;
    const bg = new THREE.Sprite(new THREE.SpriteMaterial({map:TEX.puff, color:0xC9B6FF, transparent:true, depthWrite:false, opacity:0.7})); bg.scale.setScalar(2.6); G.add(bg); P.blotGlow = bg;
    const cl = makeCloud(); cloudKind(cl, true); cl.scale.setScalar(0.7); G.add(cl); P.cloud = cl;
    const ms = smMe(); SM.me = {root:ms.root, seal:ms, kind:'me', h:0, tumble:0, hold:false, top:false}; G.add(ms.root);
    P.g = {st:'calm', t:3.5, n:0}; P.spin = 0; P.lit = false; P.camA = p4Ang(0); P.tip = 0;
    SM.light = 0.5; SM.rain = 0.35; SM.wind = 0.4;
    // управление: держать палец = держаться; наверху — крутить вокруг лампы
    let last = null;
    const down = e => { if(e.target.closest('button')) return; e.preventDefault(); SM.me.hold = true; last = e.pointerId === undefined ? null : {id:e.pointerId, a:p4TouchA(e)}; };
    mgOn(mgRoot, 'pointerdown', down);
    mgOn(mgRoot, 'pointermove', e => {
      if(!last || last.id !== e.pointerId || !p4Spinning()) return;
      const a = p4TouchA(e); let d = a - last.a; while(d > Math.PI) d -= Math.PI*2; while(d < -Math.PI) d += Math.PI*2;
      last.a = a; p4SpinAdd(Math.min(0.6, Math.abs(d))/(Math.PI*2));
    });
    const up = e => { if(last && last.id === e.pointerId) last = null; SM.me.hold = false; };
    mgOn(mgRoot, 'pointerup', up); mgOn(mgRoot, 'pointercancel', up);
    mgOn(window, 'keydown', e => { if(e.key === ' ' || e.key === 'ArrowUp'){ e.preventDefault(); SM.me.hold = true; if(p4Spinning() && !e.repeat) p4SpinAdd(0.25); } });
    mgOn(window, 'keyup', e => { if(e.key === ' ' || e.key === 'ArrowUp') SM.me.hold = false; });
  },
  hud(){
    const P = SM.P, sp = p4Spinning() || P.lit;
    smHud(`${smPart()}<span class="pill">${sp ? `💡 <b>${Math.min(P.spin, P.need()).toFixed(1).replace('.0', '')}/${P.need()}</b>` : `🗼 <b>${Math.round(SM.me.h*100)}%</b>`}</span>${smBar(sp ? P.spin/P.need() : SM.me.h)}`
      + `<span class="sm-hold${SM.me.hold ? ' on' : ''}${P.g.st === 'warn' || P.g.st === 'blow' ? ' warn' : ''}" aria-hidden="true">✋</span>`);
  },
  step(dt){
    const P = SM.P, me = SM.me, go = SM.st === 'go';
    P.need = () => P4_SPIN[SM.pal && !SM.pal.gone ? 1 : 0];
    // порывы ветра (решает хозяин)
    if(SM.host && go && !P.lit) p4Gust(dt);
    // подъём
    for(const p of [me, SM.pal]){
      if(!p || p.gone || p.kind === 'net') continue;
      if(p.kind === 'ping') p.hold = P.g.st === 'warn' ? Math.random() < 0.6 || p.hold : P.g.st === 'blow' ? p.hold || Math.random() < 0.03 : false;
      if(go && !p.top && p.tumble <= 0 && !(p.hold && P.g.st !== 'calm')){ p.h = Math.min(1, p.h + P4_V*dt*(p.hold ? 0.3 : 1)); p.hop = (p.hop || 0) + dt*12; }
      if(p.h >= 1 && !p.top){ p.top = true; if(p === me){ sfx.good(); smSay(L('Наверху! 🗼', 'At the top! 🗼'), 1600); } }
    }
    if(SM.pal && SM.pal.kind === 'net' && !SM.pal.gone){ const p = SM.pal; p.h += (p.nh - p.h)*Math.min(1, dt*8); }
    if(SM.pal && SM.pal.kind === 'ping' && p4Spinning()){   // Пинг крутит вместе с тобой, но не вместо тебя
      if(smBotMay(P4_LEAD)){ P.bt = (P.bt || 0) + dt*0.28; p4SpinAdd(dt*0.28, true); }
      else smBotWait(SM.pal, 'Крути со мной — зажжём вместе! 🔄', 'Spin with me — let’s light it together! 🔄');
    }
    if(!P.tip && me.top && !p4Spinning()){ P.tip = 1; smSay(L('Подожди напарника — зажжём вместе! 💗', 'Wait for your partner — we’ll light it together! 💗'), 2400); }
    if(P.tip < 2 && p4Spinning()){ P.tip = 2; mgHint(L('Крути пальцем по кругу вокруг лампы! 🔄💡', 'Swirl your finger around the lamp! 🔄💡')); }
    // тюлени на лестнице
    [me, SM.pal].forEach((p, j) => {
      if(!p || p.gone) return;
      const q = p4Pos(p.h, j ? 0.18 : -0.12), a = p4Ang(p.h), s = p.seal, blow = P.g.st === 'blow' && p.hold;
      p.root.position.copy(smAt(q.x, q.z, q.y + (p.hop && !p.top ? Math.abs(Math.sin(p.hop))*0.05 : 0)));
      p.root.rotation.set(0, a - Math.PI/2 + (p.top ? Math.PI/2 : 0), 0);
      if(s){
        s.inner.rotation.x = p.tumble > 0 ? -(1 - p.tumble/0.8)*Math.PI*2 : 0;
        s.inner.rotation.z = blow ? Math.sin(now*30)*0.05 : 0; s.flap = blow ? 0.2 : p.top ? 0.6 : 0.3;
        s.body.scale.y *= blow ? 0.85 : 1;
        updateSeal(s, now + j, dt);
      }
      if(p.tumble > 0) p.tumble = Math.max(0, p.tumble - dt);
    });
    // Клякса светит рядом со мной (чуть ближе к камере), Туча — справа в небе, дует навстречу ветру
    const right = new V3(Math.cos(P.camA), 0, -Math.sin(P.camA)), toward = new V3(Math.sin(P.camA), 0, Math.cos(P.camA));
    const mw = me.root.position, bt = mw.clone().addScaledVector(toward, 0.9).addScaledVector(right, -0.55); bt.y += 0.75 + Math.sin(now*2)*0.1;
    P.blot.position.lerp(bt, Math.min(1, dt*3)); P.blot.rotation.y = P.camA;
    P.blotGlow.position.copy(P.blot.position); P.blotGlow.material.opacity = P.lit ? 0 : 0.55 + Math.sin(now*3)*0.1;
    const cy = Math.min(P4_H + 2.2, me.h*(P4_H - 0.15) + 2.7), ct = smAt(0, 0, cy + Math.sin(now*1.5)*0.15).addScaledVector(right, 1.5).addScaledVector(toward, 2.6);
    P.cloud.position.lerp(ct, Math.min(1, dt*2));
    P.cloud.rotation.y = P.camA; P.cloud.scale.setScalar(0.6*(P.g.st === 'blow' && P.g.block ? 1.25 : 1));
    if(P.g.st === 'blow' && Math.random() < 0.7) p4WindFx();
    // лампа
    const u = P.lh.userData, k = P.lit ? 1 : Math.min(1, P.spin/P.need());
    u.lamp.material.color.setRGB(0.54 + k*0.46, 0.56 + k*0.4, 0.65 - k*0.1); u.glow.material.opacity = k*0.9; u.glow.scale.setScalar(0.4 + k*(P.lit ? 5 : 2.2));
    if(P.lit){ u.beam.visible = true; u.beam.rotation.y += dt*1.1; }
    // камера вокруг маяка — со стороны тюленя
    if(!P.fin){
      const want = p4Ang(me.h) + 0.3; P.camA += smAng(want, P.camA)*Math.min(1, dt*1.5);
      const top = me.top || p4Spinning(), y = top ? P4_H + 0.4 : me.h*(P4_H - 0.15) + 0.4;
      const far = Math.max(1, Math.min(1.45, 0.62/camera.aspect)), R = (top ? 12 : 11)*far;
      runCam.pos.lerp(smAt(Math.sin(P.camA)*R, Math.cos(P.camA)*R, y + 2.4*far), Math.min(1, dt*3));
      runCam.look.lerp(smAt(Math.sin(P.camA)*1.2, Math.cos(P.camA)*1.2, y + (top ? 0.5 : 0.1)), Math.min(1, dt*3));
    }
    this.hud();
  },
  help(){
    floatText(L('Я держу ветер! 💨☁️', 'I’m holding back the wind! 💨☁️'), SM.P.cloud.position.clone().add(new V3(0, 1.1, 0)), '#3E8DB8');
    smSay(L('Туча дует навстречу ветру — теперь полегче! ☁️', 'The Cloud blows against the wind — easier now! ☁️'), 2400);
  }
};
function p4Spinning(){ const P = SM.P; return SM.me.top && (!SM.pal || SM.pal.gone || SM.pal.h >= 0.99) && !P.lit; }
function p4TouchA(e){ const s = toScreen(SM.P.lh.userData.lamp.getWorldPosition(new V3())); return Math.atan2(e.clientY - s.y, e.clientX - s.x); }
function p4SpinAdd(d, bot){
  const P = SM.P; if(P.lit || SM.st !== 'go') return;
  if(!bot) P.mt = (P.mt || 0) + d;
  if(!bot && Math.random() < d*6) emit(TEX.star, P.lh.userData.lamp.getWorldPosition(new V3()), {v:new V3((Math.random() - 0.5)*2, 1.2, (Math.random() - 0.5)*2), life:0.6, size:0.2, spin:4});
  if(!SM.host){ P.spin += d; P.sendSpin = (P.sendSpin || 0) + d; if(P.sendSpin > 0.1){ netSend({t:'sme', k:'spin', d:+P.sendSpin.toFixed(3)}); P.sendSpin = 0; } return; }
  const was = Math.floor(P.spin); P.spin += d;
  if(Math.floor(P.spin) > was){ sfx.sparkle(); if(SM.mode === 'net') netSend({t:'sme', k:'sp', v:+P.spin.toFixed(2)}); }
  if(P.spin >= P.need()) p4Light();
}
function p4Gust(dt){
  const P = SM.P, g = P.g;
  g.t -= dt;
  if(g.st === 'calm' && g.t <= 0){
    g.st = 'warn'; g.t = 1.45; g.n++; g.block = g.n % 2 === 0 || SM.helped && g.n % 3 !== 1;   // Туча держит каждый 2-й порыв (после промаха — чаще)
    p4GustFx('warn');
  } else if(g.st === 'warn' && g.t <= 0){ g.st = 'blow'; g.t = 1.1; g.hit = new Set(); p4GustFx('blow'); }
  else if(g.st === 'blow'){
    for(const p of [SM.me, SM.pal]) if(p && !p.gone && p.kind !== 'net' && !p.hold && !p.top && !g.hit.has(p) && !g.block && g.t < 0.8) p4Slide(p);
    if(g.t <= 0){ g.st = 'calm'; g.t = 3.2 + Math.random()*1.4; p4GustFx('calm'); }
  }
}
function p4GustFx(st){
  const P = SM.P, g = P.g;
  if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'g4', st, b:g.block ? 1 : 0});
  g.st = st;
  if(st === 'warn'){ smWindSfx(); if(!SM.me.top) mgHint(L('🌬️ Ветер! Держись — нажми и держи ✋', '🌬️ Wind! Hold on — press and hold ✋')); SM.wind = 1.4; }
  else if(st === 'blow'){ if(g.block){ floatText(L('Держу! ☁️💨', 'Got it! ☁️💨'), P.cloud.position.clone().add(new V3(0, 1, 0)), '#3E8DB8'); sfx.whoosh(); } SM.wind = g.block ? 0.8 : 2.2; }
  else { SM.wind = 0.4; if(!p4Spinning() && !P.lit && mgHintEl.textContent.includes('🌬️')) mgHint(''); }
}
function p4Slide(p){
  const P = SM.P; P.g.hit.add(p);
  p.tumble = 0.8; p.h = Math.max(0, p.h - (SM.helped ? 0.04 : 0.07));
  sfx.whoosh(); floatText(p.kind === 'ping' ? L('Кря-а-а!', 'Qua-a-ack!') : L('Уууух!', 'Wheee!'), SM.grp.localToWorld(p.root.position.clone()).add(new V3(0, 0.8, 0)), '#3E8DB8');
  if(p === SM.me){ sfx.arf(); smMiss(); if(SM.misses === 1 && !SM.helped) smSay(L('Сдуло на пару ступенек! Держись, когда дует ✋', 'Blown down a couple of steps! Hold on when it blows ✋'), 2400); }
}
function p4WindFx(){
  const c = runCam.look, a = SM.P.camA;
  const side = new V3(Math.cos(a), 0, -Math.sin(a));
  emit(TEX.dot, c.clone().add(side.clone().multiplyScalar(-4)).add(new V3(0, (Math.random() - 0.3)*3, 0)), {v:side.clone().multiplyScalar(9), life:0.8, size:0.07});
}
function p4Light(){ const P = SM.P; if(P.lit) return; P.lit = true; SM.st = 'end'; if(SM.mode === 'net' && SM.host) netSend({t:'sme', k:'lit'}); p4Finale(); }
// маяк горит — шторм уходит, радуга, все друзья внизу на льдине
async function p4Finale(){
  const P = SM.P; P.lit = true; SM.st = 'end'; P.fin = true;
  sfx.grow(); mgHint(L('Маяк горит! ✨', 'The lighthouse is shining! ✨'));
  burst(TEX.star, P.lh.userData.lamp.getWorldPosition(new V3()), 18, 3, 0.3);
  // друзья на льдине перед маяком
  const F = new THREE.Group(); SM.grp.add(F); P.friends = F;
  const floe = addOutline(new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.5, 20), toon(0xD6EAF5)), 1.02); floe.scale.z = 0.55; floe.position.copy(smAt(0, 6.4, -0.3)); F.add(floe);
  const pals = [];
  const put = (o, x, z, sc, yaw = 0) => { o.position.copy(smAt(x, 6.4 + z, 0)); o.scale.setScalar(sc); o.rotation.y = yaw; F.add(o); pals.push(o); };
  put(makePenguin(PENG).root, -1.6, 0.2, 0.3);
  put(feBearMake(), 1.9, -0.4, 0.26);
  put(DV_MAKE.otter(), 0.9, 0.9, 0.5, -Math.PI/2);
  put(DV_MAKE.turtle(), -0.6, 1.1, 0.4, -Math.PI/2);
  put(DV_MAKE.crab(), 2.6, 0.7, 0.55);
  put(makePenguin({name:'', f:true, color:0x5C6FA6}).root, -2.5, 0.8, 0.2);
  put(rsSealLook({c:0xFFFFFF}, '#FFD66B', 0.22).root, 0.1, 0.4, 0.22);
  const sh = DV_MAKE.shark(); sh.scale.setScalar(0.6); sh.rotation.y = -Math.PI/2 + 0.4; sh.position.copy(smAt(-3.6, 8.3, -0.15)); F.add(sh);
  const gl = makeGull(); gl.scale.setScalar(0.9); gl.position.copy(smAt(-1, 5.8, 3.4)); F.add(gl);
  // радуга
  const rb = new THREE.Group(); rb.position.copy(smAt(0, -3, -0.3)); F.add(rb);
  ['#FF8FA3', '#FFB86B', '#FFE38A', '#9FE3A8', '#8FCBFF', '#B9A0F2'].forEach((c, i) => {
    const t = new THREE.Mesh(new THREE.TorusGeometry(9.5 - i*0.32, 0.17, 8, 64, Math.PI), new THREE.MeshBasicMaterial({color:c, transparent:true, opacity:0, depthWrite:false})); rb.add(t);
  });
  // шторм уходит
  const from = {rain:SM.rain, light:SM.light, wind:SM.wind}, pos0 = runCam.pos.clone(), look0 = runCam.look.clone();
  const far = Math.max(1, Math.min(1.45, 0.62/camera.aspect)), posT = smAt(0.4, 15 + 8*far, 4 + 2*far), lookT = smAt(0, 2.4, 3.9);
  let bgSwap = false;
  await tween(3.2, k => {
    SM.rain = from.rain*(1 - k); SM.light = from.light + (0.78 - from.light)*k; SM.wind = from.wind*(1 - k);
    runCam.pos.lerpVectors(pos0, posT, k); runCam.look.lerpVectors(look0, lookT, k);
    rb.children.forEach(t => t.material.opacity = Math.max(0, k*1.4 - 0.4)*0.85);
    if(k > 0.5 && !bgSwap){ bgSwap = true; scene.background = smSkyBright; scene.fog = new THREE.Fog(0xEAF7FB, 30, 90); sun.color.setHex(0xFFF1D6); }
  }, ease.io);
  if(!SM) return;
  SM.boltT = 1e9; sfx.hug();
  mgHint(L('Шторм ушёл! Над островом радуга 🌈', 'The storm is gone! A rainbow over the island 🌈'));
  pals.forEach((o, i) => setTimeout(() => { if(SM && SM.P === P) tween(0.4, k => o.position.y = smAt(0, 0, Math.sin(k*Math.PI)*0.5).y, ease.lin); }, 300 + i*140));
  burst(TEX.heart, smAt(0, 6.4, 1.2), 20, 2.4, 0.32);
  await wait(1.2); if(!SM) return;
  P.photo = snapshot({root:{position:smAt(0, 4.6, 1.2), scale:{x:1}}}, 5.6);
  await wait(1.4); if(SM) SM.end = 'win';
}
function p4Net(m){
  const P = SM.P;
  if(m.k === 'g4' && !SM.host){ P.g.block = !!m.b; if(m.st === 'blow'){ P.g.hit = new Set(); P.g.t = 1.1; } p4GustFx(m.st); }
  else if(m.k === 'spin' && SM.host) p4SpinAdd(m.d, true);
  else if(m.k === 'sp' && !SM.host){ P.spin = Math.max(P.spin, m.v); sfx.sparkle(); }
  else if(m.k === 'lit' && !SM.host) p4Finale();
}
// у гостя: свой порыв считаем сами (хозяин прислал только «дует»)
function p4GuestGust(dt){
  const P = SM.P, g = P.g;
  if(SM.host || g.st !== 'blow') return;
  g.t -= dt;
  if(!SM.me.hold && !SM.me.top && !g.hit.has(SM.me) && !g.block && g.t < 0.8) p4Slide(SM.me);
}

/* ---------- напарник по сети: плавно к тому, что прислал ---------- */
function smPalFollow(p, dt){
  if(p.gone) return;
  const d = Math.hypot(p.nx - p.x, p.nz - p.z);
  if(d > 0.03){ smMoveTo(p, p.nx, p.nz, Math.max(1.2, d*8), dt); } else p.hop = 0;
  if(p.ntb && p.tumble <= 0) p.tumble = 0.8;
}
function smNetStep(dt){
  if(SM.mode !== 'net' || (SM.sendT -= dt) > 0) return;
  SM.sendT = 0.09;
  const me = SM.me, m = {t:'smp', x:+(me.x || 0).toFixed(2), z:+(me.z || 0).toFixed(2), y:+(me.y || 0).toFixed(2), h:+(me.h || 0).toFixed(3), tb:me.tumble > 0.6 ? 1 : 0, g:me.tgt != null ? me.tgt : -1, f:me.fix > 0 ? 1 : 0};
  netSend(m);
  if(SM.host && SM.part === 0 && SM.npc.length) netSend({t:'sme', k:'np', a:SM.npc.map(n => [+n.x.toFixed(2), +n.z.toFixed(2)])});
}
function smNetWire(){
  netOn('smp', m => {
    const p = SM && SM.pal; if(!p || p.kind !== 'net') return;
    if(SM.part === 1) return;   // на плоту напарник стоит рядом
    if(SM.part === 3){ p.nh = m.h; if(m.tb && p.tumble <= 0) p.tumble = 0.8; if(m.h >= 1) p.top = true; }
    else { p.nx = m.x; p.nz = m.z; p.ntb = !!m.tb; if(SM.part === 2){ p.tgt = m.g >= 0 ? m.g : null; p.fixing = !!m.f; } }
  });
  netOn('sme', m => { if(!SM) return; [p1Net, p2Net, p3Net, p4Net][SM.part](m); });
  netOn('emo', () => { const p = SM && SM.pal; if(p){ burst(TEX.heart, p.root.getWorldPosition(new V3()).add(new V3(0, 0.6, 0)), 8, 1.6, 0.3); sfx.purr(); } });
  netOn('bye', () => {
    if(!SM || !SM.pal) return;
    SM.pal.gone = true; SM.pal.root.visible = false;
    toast(SM.host ? L('Напарник ушёл домой 👋 Играем дальше!', 'Your partner went home 👋 Let’s carry on!') : L('Хозяин комнаты ушёл домой 👋', 'The room host went home 👋'), 3000);
    if(SM.host && SM.part === 0) for(const p of SM.P.pups) if(p.c === 2 && !p.inSh) p.c = 0;   // малыши напарника остаются ждать на льдине
    if(SM.onBye) SM.onBye();
  });
  net.onLost = () => { if(SM && SM.pal) mgHint(L('Связь пропала… играем дальше 🌊', 'Lost the connection… keep playing 🌊')); };
  net.onBack = () => { if(SM && SM.pal){ mgHint(''); toast(L('Снова вместе! 💗', 'Together again! 💗')); } };
}

/* ---------- одна часть шторма: возвращает {win, part, ...} или null (ушли домой) ---------- */
async function stormRun(mode, pal0, part){
  smBuildOnce();
  sfx.whoosh(); flash();
  const fog = scene.fog, bg = scene.background, sunC = sun.color.getHex();
  scene.fog = new THREE.Fog(0x7E8AA6, 24, 80); scene.background = smSkyDark; sun.color.setHex(0xC9D2E6);
  smRoot.visible = true; runCam.on = true;
  waterGeo.computeVertexNormals = () => {};   // море больницы за километр отсюда и не видно — не считаем его блики каждый кадр
  document.body.classList.add('run-on', 'storm-on');
  const homeB = document.createElement('button'); homeB.id = 'btnRunHome'; homeB.className = 'round home';
  homeB.innerHTML = '<span aria-hidden="true">🏠</span>'; homeB.setAttribute('aria-label', L('Домой', 'Home')); $('#corner').prepend(homeB);
  let done; const fin = new Promise(r => done = r);
  homeB.addEventListener('click', () => { sfx.tap(); done('quit'); });
  const host = mode !== 'net' || net.host;
  SM = {mode, host, part, pal0, st:'ready', grp:new THREE.Group(), me:null, pal:null, npc:[], hud:null, end:null, misses:0, helped:false,
    rain:1, wind:1, light:0.5, flashK:0, boltT:2.5, sendT:0, t:0, sea:null, P:{}, D:null, onBye:null};
  smRoot.add(SM.grp);
  // по сети: хозяин говорит, какую часть играем (у гостя сюжет может быть в другом месте)
  if(mode === 'net'){
    smNetWire();
    if(net.host){ await Promise.race([new Promise(r => netOn('smready', r)), wait(8), fin]); netSend({t:'smgo', part}); }
    else {
      const g = new Promise(r => netOn('smgo', m => r(m))), iv = setInterval(() => netSend({t:'smready'}), 400);
      netSend({t:'smready'}); const m = await Promise.race([g, fin]); clearInterval(iv);
      if(m && m.part >= 0 && m.part < 4) SM.part = part = m.part;
    }
  }
  if(!host) SM.onBye = () => done('left');   // у гостя всё решает хозяин: он ушёл — и мы домой
  const D = SM.D = [P1, P2, P3, P4][part];
  mgOpen('', {hintBottom:true});
  D.setup();
  // напарник
  const palX = SM.host ? 0.6 : -0.6;
  if(mode !== 'solo'){
    const s = smPalSeal(), kind = mode === 'ping' ? 'ping' : 'net';
    if(part === 1) SM.pal = p2Swimmer(s, kind);
    else if(part === 3){ SM.pal = {root:s.root, seal:s, kind, h:0, nh:0, tumble:0, hold:false, top:false}; SM.grp.add(s.root); }
    else { SM.pal = smActor(s.root, s, kind, palX, part === 0 ? 4 : P3_STAND); SM.pal.tgt = null; SM.pal.fix = 0; }
  }
  const btns = mgNode('div', 'co-btns', mode !== 'solo' ? `<button class="round co-heart" aria-label="${L('Сердечко напарнику', 'A heart for your partner')}">💗</button>` : '');
  const hb = btns.querySelector('.co-heart');
  if(hb) mgOn(hb, 'pointerdown', e => {
    e.stopPropagation(); e.preventDefault(); sfx.purr();
    burst(TEX.heart, SM.me.root.getWorldPosition(new V3()).add(new V3(0, 0.6, 0)), 8, 1.6, 0.3);
    if(mode === 'net') netSend({t:'emo'});
    else if(SM.pal) setTimeout(() => { if(SM && SM.pal){ burst(TEX.heart, SM.pal.root.getWorldPosition(new V3()).add(new V3(0, 0.6, 0)), 8, 1.6, 0.3); } }, 700);
  });
  mgTick(dt => {
    if(!SM) return;
    D.step(dt);
    if(part === 3) p4GuestGust(dt);
    if(SM.part === 0 || SM.part === 2) for(const n of SM.npc) smDraw(n, dt);
    if(SM.part === 0 && SM.pal) smDraw(SM.pal, dt);
    if(SM.part === 0) smDraw(SM.me, dt);
    if(SM.part === 2 && SM.pal && SM.pal.kind === 'net'){ smDraw(SM.pal, dt); }
    smFxStep(dt); smNetStep(dt);
    if(SM.end) done(SM.end);
  });
  const tick = t => Promise.race([wait(t), fin]);
  sfx.grr();
  const lines = D.intro(), first = save.storm.st <= part;
  for(const [i, t] of lines.entries()){ if(i && !first && i < lines.length - 1) continue; mgHint(t); await tick(i ? 2.6 : 2.2); if(SM && SM.end) break; }
  if(SM && !SM.end && part !== 3) for(const n of ['3', '2', '1']){ mgHint(n); sfx.tick(); await tick(0.45); }
  if(SM && !SM.end && SM.st === 'ready'){ SM.st = 'go'; mgHint(part === 3 ? L('Вверх! 🗼', 'Up we go! 🗼') : L('Вперёд! 💪', 'Go! 💪')); sfx.arf(); setTimeout(() => { if(SM && /💪|🗼/.test(mgHintEl.textContent) && !/Держись|Hold/.test(mgHintEl.textContent)) mgHint(''); }, 1200); }
  const how = await fin;
  let res = null;
  if(how === 'win') res = smResults();
  if(how === 'quit' && mode === 'net') netSend({t:'bye'});
  let next = null;
  if(res){ mgHint(''); next = await smPanel(res); }
  mgHint(''); mgClose();
  SM.grp.traverse(o => { if(o.isInstancedMesh) o.dispose(); });
  smRoot.remove(SM.grp);
  SM = null;
  homeB.remove(); document.body.classList.remove('run-on', 'storm-on');
  smRoot.visible = false; runCam.on = false; homeLights(false);
  delete waterGeo.computeVertexNormals;
  scene.fog = fog; scene.background = bg; sun.color.setHex(sunC);
  return res ? {res, next} : null;
}

/* ---------- награда и итоги части ---------- */
function smResults(){
  const s = save.storm, part = SM.part, today = smDay();
  const first = SM.host && s.st <= part && smOn();   // тренировка до главы 8 сюжет не двигает
  let gift = 0;
  if(first){ s.st = part + 1; gift = SM_GIFT[part]; }
  else if(s.d !== today) gift = SM_AGAIN;
  if(part === 3 && SM.host && smOn()) s.n++;
  s.d = today; if(SM.mode === 'net') s.net++;
  let photo = null;
  if(part === 3 && SM.P.photo){ photo = SM.P.photo; albumAdd({name:SM.mode === 'net' ? L('Мы вместе: радуга', 'Together: the rainbow') : L('Радуга после шторма', 'Rainbow after the storm'), img:photo, d:Date.now()}); renderAlbumCount(); }
  persist();
  return {part, gift, first, photo, mode:SM.mode};
}
const SM_WIN = [
  () => L('Все малыши в убежище! 🏠', 'All the little ones are safe! 🏠'),
  () => L('Все соседи спасены! 🛟', 'All the neighbors are saved! 🛟'),
  () => L('Маяк выстоял! 🗼', 'The lighthouse held! 🗼'),
  () => L('Шторм ушёл! 🌈', 'The storm is gone! 🌈')
];
const SM_NEXT = [
  () => L('А волны всё выше… Льдины откалываются, соседей уносит!', 'But the waves keep rising… Floes are breaking off, the neighbors are drifting away!'),
  () => L('Акула везёт плот к маяку, а волны бьют в его стену…', 'The shark takes the raft to the lighthouse, but the waves hit its wall…'),
  () => L('Вдруг всё стихло — это глаз бури. Надо зажечь маяк!', 'Suddenly it’s quiet — it’s the eye of the storm. We must light the lighthouse!'),
  () => L('Все вместе — и никакой шторм не страшен 💗', 'All together — no storm is scary 💗')
];
async function smPanel(r){
  const net1 = r.mode === 'net', last = r.part === 3, canNext = !last && (!net1 || net.host);
  const panel = mgNode('div', 'mg-panel run-end co-end sm-end', `
    <p class="ttl display">${SM_WIN[r.part]()}</p>
    ${r.photo ? `<img class="co-photo" src="${r.photo}" alt=""><p class="got">📷 ${L('Фото — в альбоме', 'The photo is in the album')}</p>` : ''}
    <p class="got">${SM_NEXT[r.part]()}</p>
    ${last && save.storm.n === 1 && r.first ? `<p class="got">🎉 ${L('Друзья готовят праздник! Открой Книгу острова 📖', 'Your friends are getting a party ready! Open the Island book 📖')}</p>` : ''}
    ${!last ? `<p class="got sm-steps">${SM_PARTS.map((p, i) => `<span class="${i <= r.part ? 'ok' : ''}">${p.ic}</span>`).join('')}</p>` : ''}
    <p class="earned display">${r.gift ? `+${r.gift} 🐚` : ''}</p>
    <p class="got co-wait" hidden></p>
    <div class="row">${canNext ? `<button class="btn" data-k="next">${L('Дальше ▶', 'Next ▶')}</button>` : ''}<button class="btn${canNext ? ' ghost' : ''}" data-k="home">${L('Домой 🏠', 'Home 🏠')}</button></div>`);
  if(r.gift) setTimeout(() => addShells(r.gift, {x:innerWidth/2, y:innerHeight*0.4}), 900);
  if(save.pet && typeof petGive === 'function' && petSeal) setTimeout(() => { try{ petGive(4); }catch(e){} }, 1500);
  sfx.hug();
  const k = await new Promise(res => {
    panel.querySelectorAll('[data-k]').forEach(b => mgOn(b, 'click', () => { sfx.tap(); res(b.dataset.k); }));
    if(net1 && !net.host && !last){ const w = panel.querySelector('.co-wait'); w.hidden = false; w.textContent = L('Напарник решает: дальше или домой…', 'Your partner is deciding: next or home…'); netOn('smnext', () => res('next')); }
    if(net1) netOn('bye', () => { const w = panel.querySelector('.co-wait'); w.hidden = false; w.textContent = L('Напарник ушёл домой 👋', 'Your partner went home 👋'); const nb = panel.querySelector('[data-k="next"]'); if(nb && !net.host) nb.remove(); if(!net.host) res('home'); });
  });
  if(net1){ if(k === 'next' && net.host) netSend({t:'smnext'}); if(k === 'home') netSend({t:'bye'}); }
  panel.classList.add('away'); await wait(0.25);
  return k === 'next';
}

/* ---------- какую часть играть: следующую по сюжету; шторм уже пройден — выбрать ---------- */
async function smPickPart(){
  const st = save.storm.st, drill = !smOn();
  if(st < 4 && !drill) return st;
  mgOpen('');
  const panel = mgNode('div', 'mg-panel fun-pick sm-pick', `
    <p class="ttl display">🌪️ ${L('Великий шторм', 'The Great Storm')}</p>
    <p class="got">${drill ? L('Тренировка! Настоящий шторм придёт в главе 8. Какую часть сыграем?', 'Practice! The real storm comes in chapter 8. Which part shall we play?') : L('Какую часть сыграем ещё раз?', 'Which part shall we play again?')}</p>
    <div class="picks">${SM_PARTS.map((p, i) => `<button data-k="${i}"><span class="ic">${p.ic}</span><b>${p.name}</b></button>`).join('')}</div>
    <button class="btn ghost small" data-k="no">${L('Потом', 'Later')}</button>`);
  const k = await new Promise(r => panel.querySelectorAll('[data-k]').forEach(b => mgOn(b, 'click', () => { sfx.tap(); r(b.dataset.k); })));
  mgClose();
  return k === 'no' ? null : +k;
}
// вход: из «Вместе» (по сети, с Пингом, одна) и из «Книги острова»
async function stormGame(mode, pal0 = null){
  let part = mode === 'net' && !net.host ? 0 : await smPickPart(), res = null;
  if(part == null){ if(mode === 'net') netClose(); return null; }
  for(;;){
    const r = await stormRun(mode, pal0, part);
    if(!r) break;
    res = r.res;
    if(!r.next || r.res.part >= 3) break;
    part = r.res.part + 1;
  }
  if(mode === 'net') netClose();
  return res;
}
if(typeof CO_GAMES !== 'undefined') CO_GAMES.storm = {ic:'🌪️', name:() => L('Шторм', 'Storm'),
  say:() => { const st = save.storm.st;
    if(!smOn()) return L('Тренировка шторма: выбери любую часть! Настоящий шторм придёт в главе 8 📖', 'Storm practice: pick any part! The real storm comes in chapter 8 📖');
    return st >= 4 ? dadOr(L('Шторм позади — но можно сыграть любую часть ещё раз, с Пингом или с папой!', 'The storm is over — but you can play any part again, with Ping or with Dad!'), L('Шторм позади — но можно сыграть любую часть ещё раз, с Пингом или с другом!', 'The storm is over — but you can play any part again, with Ping or with a friend!'))
      : L(`Идёт Великий шторм! Все друзья вместе спасают остров. Часть ${st + 1} из 4: ${SM_PARTS[st].ic} ${SM_PARTS[st].name}`, `The Great Storm is coming! All the friends save the island together. Part ${st + 1} of 4: ${SM_PARTS[st].ic} ${SM_PARTS[st].name}`); },
  wins:() => save.storm.st ? SM_PARTS.map((p, i) => i < save.storm.st ? p.ic : '▫️').join(' ') : ''};
