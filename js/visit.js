/* ---------------- «Остров в гостях» (Спринт 3, задача 4½) ----------------
   Играть вместе начинается там, где Сабрина сейчас: в уголке малыша. Папа (или друг) подключается по коду
   и приплывает к ней на льдину своим тюленем, а уже оттуда вместе выбирают игру — без меню «Вместе».
   Хозяйка острова — та, кто позвала (создала комнату): её уголок, её малыш и уход — всё как обычно,
   рядом стоит гость с именем над головой; коснись гостя — обнимешь 💗.
   Гость видит её малыша (копия по описанию из coHello) и её льдину: касание по льду — идёт туда,
   по малышу — гладит (💗 дружба малышу), 🐟 — угощает рыбкой (сытость), ⚽ — мяч туда-обратно (веселье).
   Угощений и мячей — по VS_MAX за визит; можно ли сейчас, решает хозяйка (малыш спит, сыт, она занята).
   🎮 «Играем!» у любого: выбираешь игру → второму приходит приглашение → оба сразу в игре (без комнаты и кода),
   а после игры — снова на острове: net.keep — игры в конце зовут netClose(), но ниточка остаётся (net.js).
   Сеть: гость шлёт 'vp' (где его тюлень), хозяйка — 'vh' (где малыш и где она сама: pet|sleep|home|away|game).
   'vpat', 'vfish', 'vball' — гость просит; 'vfx' — хозяйка отвечает, и оба показывают; 'vhug' — хозяйка обняла гостя;
   'vask' / 'vyes' / 'vno' — приглашение в игру; 'vbye' — визит окончен (👋 два раза).
   Вход: 🏝️ «В гости» в уголке малыша и вкладка 🏝️ в «Вместе»; кто вошёл по коду через любую игру «По сети»,
   а его позвали в гости, — сразу попадает на остров (coopNetGo в coop.js).
   Фото «В гостях» — в альбом хозяйке (раз в день). Сохранение: save.coop.visit = {n — визитов, d — день фото}.
   Хозяйка пошла гулять по острову — гость гуляет с ней по всему острову (vsWhere = 'isle', js/isleduo.js).
   Зашла в иглу — гость заходит следом (js/homeduo.js), на площадку 🧱 — тоже (js/buildduo.js: бегут по её уровню и строят вдвоём). Никого не выкидывает (02.10): связь ждём VS_LOST секунд (значок 📡),
   гость перезагрузил страницу — его 'hi' принимаем прямо в визите, по «двери» оборвалось совсем — гость стучится сам (vsRejoin), пускаем без вопроса (doorBack).
   Подключается после dive.js и gloom.js (нужны все игры) и до game.js. */
const VS_SPOT = new V3(-1.45, 0.25, 0.2);    // где гость встаёт на льдине (от PET_POS)
const VS_CAM = new V3(-0.6, 0.15, 0.9);      // пока гость рядом, камера чуть отъезжает: видно обоих
const VS_SC = 0.66;                          // в гостях все — малыши: взрослый тюлень папы не заслоняет её малыша
const VS_EDGE = new V3(-2.0, -0.55, 4.0);    // вода у самого берега: отсюда запрыгивает
const VS_SEA = new V3(-3.4, -0.55, 6.6);     // откуда приплывает: море перед уголком, слева
const VS_MAX = 3;                            // угощений и мячей за визит
const VS_PAT_XP = 6;                         // столько 💗 малышу за поглаживания гостя за визит
const VS_LOST = 240;                         // сколько секунд ждём пропавшую связь (телефон уснул, метро), прежде чем попрощаться
if(!save.coop.visit) save.coop.visit = {n:0, d:''};   // Pages мог отдать старый data.js
let V = null;   // идёт визит: {role:'host'|'guest', ...}
const vsW = p => PET_POS.clone().add(p);   // льдина → мир
const vsSc = d => Math.min(VS_SC, d && d.coat ? STAGES[Math.min(SHINY, Math.max(0, d.stage | 0))].sc : VS_SC);
const vsGames = () => ['build', 'slide', 'swim', 'chase', 'dive', 'road', 'fight', 'rescue', 'storm', 'bg'].filter(g => CO_GAMES[g] && (g === 'build'   // 🧱 площадка хозяйки (js/buildduo.js)
  ? typeof bdGo === 'function' && (V && V.role === 'guest' || typeof stGate !== 'function' || stGate('build') < 0) : coGamesOn().includes(g)));
const vsAng = (a, b) => ((b - a + Math.PI*3) % (Math.PI*2)) - Math.PI;   // кратчайший поворот от a к b
function vsSeal(d, name){
  const s = coSealOf(d && d.coat ? d : null); s.root.scale.setScalar(vsSc(d)); if(s.bubble) s.bubble.visible = false;
  scene.add(s.root);
  if(name){ s.lbl = textSprite(name, '#3E8DB8'); s.lbl.scale.set(0.85, 0.32, 1); s.lbl.visible = false; scene.add(s.lbl); }
  return s;
}
function vsLabel(s){ if(s.lbl){ s.lbl.visible = s.root.visible; s.lbl.position.copy(headTop(s)).add(new V3(0, 0.12, 0)); } }
function vsDrop(s){ if(!s) return; scene.remove(s.root); if(s.lbl) scene.remove(s.lbl); }

/* ---------- вход ---------- */
// из «Вместе» → 🏝️ или с пилюли в уголке: 'vhost' — позвать к себе, 'vjoin' — поплыть в гости.
// Хозяйка возвращается сразу (визит идёт сам, уголок живёт как обычно), гость — когда визит кончится.
async function visitGo(mode){
  if(V) return false;
  if(mode === 'vhost'){
    if(!save.pet || await netLobby('host') !== 'ok') return false;
    mgOpen(L('Здороваемся… 👋', 'Saying hello… 👋'));
    const pal = await coHello('visit'); mgClose();
    if(pal && pal.want === 'run' && typeof gullFly === 'function') return gullFly(pal);   // напарник в забеге — летим к нему чайкой
    if(!pal || !pal.want || pal.want === 'visit'){ toast(L('Не получилось поздороваться. Попробуйте ещё раз 🌊', 'Could not say hello. Try again 🌊')); netClose(true); return false; }
    visitHost(pal);
    return false;
  }
  if(await netLobby('join') !== 'ok') return false;
  mgOpen(L('Здороваемся… 👋', 'Saying hello… 👋'));
  const pal = await coHello('visitor'); mgClose();
  const w = pal && pal.want;
  if(w === 'visit' || w === 'run' || (w && CO_GAMES[w] && w !== 'code')) return coopNetGo(w, pal);   // позвали в гости — на остров; ждут в игре — в игру
  toast(L('Не получилось поздороваться. Попробуйте ещё раз 🌊', 'Could not say hello. Try again 🌊')); netClose(true);
  return false;
}
// пилюля 🏝️ «В гости» в уголке малыша
async function vsMenu(){
  if(V || busy || !mgRoot.hidden || !petMode) return;
  sfx.tap(); setBusy(true);
  mgOpen('');
  const panel = mgNode('div', 'mg-panel fun-pick vs-menu', `
    <p class="ttl display">🏝️ ${L('Остров в гостях', 'Island visit')}</p>
    <p class="got">${dadOr(L('Позови папу или друга: он приплывёт к тебе на остров, поможет с малышом — а потом выберете игру вместе.', 'Invite Dad or a friend: they swim over to your island, help with your pup — and then you pick a game together.'),
      L('Позови друга или папу: гость приплывёт к тебе на остров, поможет с малышом — а потом выберете игру вместе.', 'Invite a friend or Dad: they swim over to your island, help with your pup — and then you pick a game together.'))}</p>
    <div class="picks">
      <button data-k="vhost" class="wide"><span class="ic">🏝️</span><b>${L('Позвать к себе', 'Invite over')}</b><small>${L('создать комнату — и сказать код', 'make a room and tell the code')}</small></button>
      <button data-k="vjoin" class="wide"><span class="ic">⛵</span><b>${L('Поплыть в гости', 'Go visiting')}</b><small>${L('у меня есть код', 'I have a code')}</small></button>
    </div>
    <button class="btn ghost small" data-k="no">${L('Потом', 'Later')}</button>`);
  const k = await new Promise(r => panel.querySelectorAll('[data-k]').forEach(b => mgOn(b, 'click', () => { sfx.tap(); r(b.dataset.k); })));
  panel.classList.add('away'); await wait(0.2); mgClose();
  if(k !== 'no') await visitGo(k);
  setBusy(false); if(save.pet) petRefresh();
}
function vsBtnState(){
  let b = $('#visitBtn');
  const want = !V && netAvail() && !!save.pet && save.pet.played && !(typeof GL !== 'undefined' && GL && GL.home);
  if(!b){
    if(!want) return;
    b = document.createElement('button'); b.id = 'visitBtn'; b.className = 'vs-btn';
    b.innerHTML = `<span aria-hidden="true">🏝️</span> ${L('В гости', 'Visit')}`;
    b.setAttribute('aria-label', L('Позвать в гости или поплыть в гости', 'Invite a friend or go visiting'));
    b.addEventListener('click', vsMenu); document.body.appendChild(b);
  }
  b.hidden = !want;
}

/* ---------- общее: сердечки, микрофон, игры, приглашения ---------- */
function vsWire(){
  const host = V.role === 'host';
  netOn('emo', () => { const s = V && (host ? V.s : V.me.root.visible && V.me); if(s && s.root.visible){ burst(TEX.heart, headTop(s), 8, 1.6, 0.3); sfx.purr(); } });
  netOn('vask', m => vsAsked(m.g));
  netOn('vyes', m => { if(V && V.ask === m.g){ V.ask = null; vsStart(m.g); } });
  netOn('vno', () => { if(V && V.ask){ V.ask = null; toast(L(`${V.name}: давай чуть позже 🙂`, `${V.name}: a bit later 🙂`)); } });
  netOn('vbye', () => vsEnd('bye'));
  if(host){
    // гость перезагрузил страницу (телефон выгрузил вкладку) и снова поздоровался — он всё ещё в гостях: приплывает заново
    netOn('hi', () => {
      if(!V || V.game) return;
      netSend({t:'hi2', pet:coPetDesc(), want:'visit'});
      V.seen = -9; V.sw = true; V.landed = false; V.gin = false; V.hdKey = '';
      toast(L(`${V.name} снова в гостях! 💗`, `${V.name} is back! 💗`), 2800);
    });
    netOn('vp', vsHostPos);
    netOn('vpat', vsHostPat);
    netOn('vfish', () => vsHostFx('fish'));
    netOn('vball', () => vsHostFx('ball'));
  } else {
    netOn('vh', m => { if(V) V.h = m; });
    netOn('vfx', vsGuestFx);
    netOn('vhug', () => {
      if(!V || !V.view) return;
      burst(TEX.heart, headTop(V.me), 12, 2, 0.3); sfx.purr(); squash(V.me, 0.15, 0.35);
      if(!V.hugged){ V.hugged = true; toast(L('Тебя обнимают! 💗', 'You got a hug! 💗')); }
    });
  }
  if(typeof iduWire === 'function') iduWire();   // 🗺️ остров вдвоём (js/isleduo.js)
  if(typeof hdWire === 'function') hdWire();     // 🏠 иглу в гостях (js/homeduo.js)
  if(typeof bduWire === 'function') bduWire();   // 🧱 стройка вдвоём (js/buildduo.js)
  net.onLost = () => { if(V) toast(L('Связь потерялась… Ждём — она вернётся 🌊', 'Lost the connection… Waiting — it will come back 🌊')); };
  net.onBack = () => { if(V){ toast(L('Снова вместе! 💗', 'Together again! 💗')); if(V.role === 'host') vsSendHost(); } };
}
function vsMic(btn){   // 🎤 — как в парных играх, только кнопка живёт вне мини-игры
  if(net.mic){ btn.classList.add('on'); btn.textContent = '🎙️'; }
  btn.addEventListener('pointerdown', e => e.stopPropagation());
  btn.addEventListener('click', async e => {
    e.stopPropagation(); sfx.tap();
    if(net.mic){ netMicOff(false); btn.classList.remove('on'); btn.textContent = '🎤'; return; }
    const ok = await netMicOn();
    if(ok){ btn.classList.add('on'); btn.textContent = '🎙️'; toast(L('Микрофон включён — вас слышно 🎙️', 'Microphone on — you can be heard 🎙️')); }
    else if(ok === false) toast(L('Микрофон не разрешён. Можно созвониться по телефону 📞', 'The microphone is not allowed. You can call each other on the phone 📞'));
  });
}
function vsHeart(){ const s = V && (V.role === 'host' ? petSeal : V.me); if(!s) return; burst(TEX.heart, headTop(s), 8, 1.6, 0.3); sfx.purr(); netSend({t:'emo'}); }
function vsByeTap(){   // 👋 — два раза: случайно не уйти
  if(!V) return; sfx.tap();
  if(now - (V.byeT || -9) < 3) return vsEnd('me');
  V.byeT = now; toast(L('Нажми 👋 ещё раз — и попрощаемся', 'Tap 👋 again to say goodbye'), 2800);
}
const vsIsle = () => typeof iduOn === 'function' && iduOn();   // гуляем по острову вдвоём (js/isleduo.js): панели — поверх острова
const vsCanUi = () => V && !V.game && (vsIsle() ? !V.panel && !ISL.fishing && !ISL.cave && !ISL.over && !document.body.classList.contains('talk-on')
  : V.role === 'guest' ? V.view && !V.panel : petMode && !homeMode && !busy && mgRoot.hidden);
// 🎮 выбрать игру и позвать второго
async function vsPick(){
  if(!V || V.game || V.panel) return;
  if(V.ask) return toast(L('Уже позвали — ждём ответ ✨', 'Already asked — waiting for an answer ✨'));
  if(!vsCanUi()) return toast(L('Сначала закончи то, что начала 🙂', 'Finish what you started first 🙂'));
  sfx.tap();
  const g = await vsPanel(`<p class="ttl display">🎮 ${L('Во что играем вместе?', 'What shall we play together?')}</p>
    <div class="picks">${vsGames().map((g, i, a) => `<button data-k="${g}"${a.length % 2 && i === a.length - 1 ? ' class="wide"' : ''}><span class="ic">${CO_GAMES[g].ic}</span><b>${CO_GAMES[g].name()}</b></button>`).join('')}</div>
    <button class="btn ghost small" data-k="">${L('Потом', 'Later')}</button>`);
  if(!g || !V || V.game) return;
  vsAskGame(g);
}
function vsAskGame(g){
  if(g === 'build' && V.role === 'host') return bdVisitGo();   // на свою площадку хозяйка идёт сразу — гость придёт следом
  if(V.inv){ netSend({t:'vyes', g:V.inv}); return vsStart(V.inv); }   // пока выбирали, второй позвал сам — идём к нему
  V.ask = g; V.askT = now; netSend({t:'vask', g});
  toast(L(`Позвали: ${CO_GAMES[g].ic} ${CO_GAMES[g].name()}! Ждём ответ…`, `Invited: ${CO_GAMES[g].ic} ${CO_GAMES[g].name()}! Waiting for an answer…`), 3000);
}
/* ---------- 👫 «Поиграть» у малыша во время визита (хвост «Всё вдвоём», 13.10) ----------
   У игр, где гость может быть с ней, — значок 👫; касание — «Вдвоём или сама?», вдвоём — сразу приглашение гостю.
   '' — место, а не игра: гость приходит туда сам (остров — isleduo.js, площадка — buildduo.js), спрашивать нечего.
   Плитка «Вместе» в визите — 🎮 выбор игры вдвоём (vsPick), а не новая комната. */
const VS_FUN = {slide:'slide', swim:'swim', chase:'chase', dive:'dive', isle:'', build:''};
const vsFunOn = () => V && V.role === 'host' && !V.game;
const vsFunDuo = k => k in VS_FUN && (VS_FUN[k] === '' || vsGames().includes(VS_FUN[k]));
function vsFunMark(panel){
  if(!vsFunOn()) return;
  panel.querySelectorAll('.picks [data-k]').forEach(b => {
    if(vsFunDuo(b.dataset.k)) b.insertAdjacentHTML('beforeend', `<span class="vs-duo" aria-label="${L('можно вдвоём', 'for two')}">👫</span>`);
  });
  const c = panel.querySelector('.picks [data-k="coop"]');
  if(c){ c.querySelector('.ic').textContent = '🎮'; c.querySelector('b').textContent = L('Играем вдвоём', 'Play together'); c.querySelector('small').textContent = L(`${V.name} в гостях`, `${V.name} is visiting`); }
}
// выбрали плитку: вернёт ту же k (играем сама) или 'vs:игра' ('vs:' — открыть 🎮 выбор)
async function vsFunAsk(panel, k){
  if(!vsFunOn()) return k;
  if(k === 'coop') return 'vs:';
  const g = VS_FUN[k];
  if(!g || !vsFunDuo(k)) return k;
  panel.innerHTML = `<p class="ttl display">${CO_GAMES[g].ic} ${CO_GAMES[g].name()}</p>
    <p class="got">${L(`${V.name} в гостях. Играем вдвоём?`, `${V.name} is visiting. Play together?`)}</p>
    <div class="row col"><button class="btn" data-k="duo">👫 ${L('Вдвоём!', 'Together!')}</button><button class="btn ghost" data-k="solo">🦭 ${L(pg('Сам', 'Сама'), 'Just me')}</button></div>`;
  const a = await new Promise(r => panel.querySelectorAll('button').forEach(b => mgOn(b, 'click', () => { sfx.tap(); r(b.dataset.k); })));
  return a === 'duo' ? 'vs:' + g : k;
}
// после «Поиграть» (petDo ещё держит busy) — ждём спокойную минуту и зовём гостя
async function vsAfterFun(g){
  for(let i = 0; i < 50 && V && !vsCanUi(); i++) await wait(0.1);
  if(!V || V.game) return;
  if(!g) return vsPick();
  if(V.ask) return toast(L('Уже позвали — ждём ответ ✨', 'Already asked — waiting for an answer ✨'));
  vsAskGame(g);
}
// панель поверх уголка (хозяйка) или острова (гость); ответ — data-k нажатой кнопки
async function vsPanel(html){
  const host = V.role === 'host' && !vsIsle();
  V.panel = true;
  if(host){ setBusy(true); mgOpen(''); }
  const panel = mgNode('div', 'mg-panel fun-pick vs-pick', html);
  const k = await new Promise(r => { panel.querySelectorAll('[data-k]').forEach(b => b.addEventListener('click', e => { e.stopPropagation(); sfx.tap(); r(b.dataset.k); })); if(V) V.panelOff = () => r(''); });
  panel.classList.add('away'); await wait(0.2); panel.remove();
  if(host){ mgClose(); setBusy(false); }
  if(V){ V.panel = false; V.panelOff = null; }
  return k;
}
function vsAsked(g){
  if(!V || !CO_GAMES[g] || V.game) return;
  if(V.ask){ if(V.role === 'host') return; V.ask = null; }   // позвали одновременно — играем в то, что выбрала хозяйка
  V.inv = g; V.invShown = false;
  if(!vsCanUi() && !V.panel) toast(L(`${V.name} зовёт играть: ${CO_GAMES[g].ic} ${CO_GAMES[g].name()}!${V.role === 'host' && !petMode ? ' Загляни к малышу 🦭' : ''}`, `${V.name} asks you to play: ${CO_GAMES[g].ic} ${CO_GAMES[g].name()}!${V.role === 'host' && !petMode ? ' Pop over to your pup 🦭' : ''}`), 3600);
}
async function vsInvite(){
  const g = V.inv; V.invShown = true; sfx.ding();
  const k = await vsPanel(`<p class="ttl display">${CO_GAMES[g].ic} ${L('Играем?', 'Let\'s play?')}</p>
    <p class="got">${L(`${V.name} зовёт играть: ${CO_GAMES[g].name()}!`, `${V.name} asks you to play: ${CO_GAMES[g].name()}!`)}</p>
    <p class="got small-note">${CO_GAMES[g].say()}</p>
    <div class="row col"><button class="btn" data-k="yes">${L('Поехали! ✨', 'Let\'s go! ✨')}</button><button class="btn ghost" data-k="no">${L('Не сейчас', 'Not now')}</button></div>`);
  if(!V || V.inv !== g) return;
  V.inv = null;
  if(k === 'yes'){ netSend({t:'vyes', g}); vsStart(g); } else netSend({t:'vno'});
}
// оба в игре: по сети уже соединены, просто здороваемся (coopNet) — после игры снова на острове
async function vsStart(g){
  const v = V; if(!v || v.game) return;
  if(v.panelOff) v.panelOff();
  if(g === 'build'){ v.inv = v.ask = null; if(v.role === 'host') bdVisitGo(); return; }   // 🧱 не игра, а место: хозяйка идёт туда, гость — следом сам (js/buildduo.js)
  v.game = g; v.inv = null; v.ask = null;
  const host = v.role === 'host';
  // гуляли по острову (js/isleduo.js) — сначала уходим с острова; хозяйка после игры вернётся на то же место (isleFrom, из пещеры — ко входу), гость — за ней
  if(typeof ISL !== 'undefined' && ISL){
    ISL.done(host ? 'duo' : null);
    for(let i = 0; i < 50 && (ISL || (host && busy)); i++) await wait(0.1);
    if(V !== v) return;
  }
  if(host){
    if(!mgRoot.hidden) mgClose();
    setBusy(true); v.s.root.visible = false; if(v.s.lbl) v.s.lbl.visible = false; vsSendHost();
  } else if(v.view) vsGuestView(false);
  await wait(0.1);
  coGame = g;
  try{ await coopNet(g); }catch(e){ console.error(e); }
  if(host){
    const s = petSeal; if(s){ s.root.position.copy(PET_SPOT); s.happyUntil = now + 3; setMood(s, 'happy'); }
    setBusy(false); if(save.pet) petRefresh();
    v.game = null; isleBackSoon();   // и если визит кончился, пока играли
  }
  if(V !== v){ if(v.done) v.done(); return; }   // пока играли, визит кончился
  v.game = null;
  if(!net.peer || net.peer.destroyed || !net.conn) return vsEnd('lost');
  vsWire();
  if(!host) return vsGuestView(true);   // хозяйка вернётся на остров — гость пойдёт за ней сам (iduTick)
}
function vsEnd(why){
  const v = V; if(!v) return;
  V = null;
  if(v.panelOff) v.panelOff();
  if(why === 'me'){ netSend({t:'vbye'}); netSend({t:'bye'}); netSend({t:'dbye'}); }   // и из игры, если второй ещё там
  net.keep = false;
  setTimeout(() => { if(!V) netClose(true); }, why === 'me' ? 400 : 0);   // даём «пока» долететь
  const isle = typeof ISL !== 'undefined' && ISL, bd = typeof BD !== 'undefined' && BD;
  if(v.role === 'host'){
    vsChip(false);
    if(petMode && !homeMode && !runCam.on) camOffWant.copy(PET_POS).add(petView());
    if((isle || bd) && v.s.root.visible){ burst(TEX.puff, v.s.root.position.clone().add(new V3(0, 0.3, 0)), 12, 1.6, 0.45); sfx.pop(); }   // гуляли по острову или были на площадке — гость просто уплывает домой
    if(v.s.root.visible && !v.sw && !isle && !bd) vsSwimAway(v.s); else vsDrop(v.s);
  } else {
    if(isle && ISL.guest) ISL.done(null);
    if(bd && BD.guest) BD.done();
    if(v.inH && typeof hdOut === 'function') hdOut(v, true);
    if(v.view) vsGuestView(false, v);
    vsDrop(v.me); vsDrop(v.pup);
    if(why === 'lost' && v.door && !v.game){ vsRejoin(v.door, v.done); return; }   // пришли по «двери» — сами стучимся снова
    if(!v.game && v.done) v.done();
  }
  toast(why === 'bye' ? L(v.went ? `${v.name} ${v.went} домой. Приплывай ещё! 👋` : `${v.name}: пока-пока! Приплывай ещё 👋`, `${v.name} went home. Come again! 👋`)
    : why === 'lost' ? L('Связь потерялась… Можно позвать ещё раз 🌊', 'Lost the connection… You can invite again 🌊') : L('Пока-пока! 👋', 'Bye-bye! 👋'), 3200);
}
async function vsSwimAway(s){
  if(s.lbl) s.lbl.visible = false;
  const p0 = s.root.position.clone(), e = vsW(VS_EDGE), sea = vsW(VS_SEA);
  s.flap = 0.6; floatText(L('Пока-пока!', 'Bye-bye!'), headTop(s), '#3E8DB8');
  await tween(0.4, k => { s.root.rotation.y = -0.45*k; });   // к морю, на нас и влево
  await tween(0.75, k => { s.root.position.lerpVectors(p0, e, k); s.root.position.y += Math.sin(k*Math.PI)*1.1; }, ease.lin);
  sfx.splash(); burst(TEX.puff, e.clone().setY(0.1), 10, 1.6, 0.45); s.swimming = true;
  await tween(1.4, k => { s.root.position.lerpVectors(e, sea, k); s.inner.position.y = Math.sin(now*4)*0.06; }, ease.io);
  vsDrop(s);
}
/* ---------- 🚪 «Дверь для друга» (у Сабрины — «для папы»; Спринт 8, просьба папы 30.09: «мне всегда просто присоединиться, продолжить вместе в любой момент») ----------
   Включает папа в ⚙️ на устройстве Сабрины. У игрока появляется постоянный код двери (5 картинок) и одна ссылка навсегда:
   …/?room=КОД&g=visit — папа держит её в закладках. Пока игра открыта, дверь слушает (свой Peer с id NET_PREFIX + код);
   папа открыл ссылку → «Тук-тук!» → у Сабрины в спокойную минуту сцена «Стучится Папа. Пустить?» (talk в beats.js) →
   «Пустить!» — ниточка переходит в net, и дальше обычный «Остров в гостях» (visitHost), оттуда вместе в любую игру.
   «Не сейчас» или 2 минуты без ответа — гостю 'nope'. Занята другой игрой по сети — сразу 'nope' c busy.
   Пока ждём ответа, гостю раз в 15 с 'wait' (coHello в coop.js ждёт дольше). Настройка — localStorage sh.door = {игрок: {on, code}}:
   это настройка устройства, как язык (в код сохранения не входит — иначе дверь откроется сразу на двух устройствах). */
const DOOR_KEY = 'sh.door', DOOR_ASK = 600;   // сколько секунд гость может ждать ответа (Сабрина могла быть посреди игры)
const DOOR_LAST = 'sh.doorLast', DOOR_BACK = 30*60;   // тот же гость вернулся после обрыва в течение 30 мин — пускаем без вопроса
const DR = {peer:null, pend:null, retryAt:0, code:'', t0:0, owned:null};   // owned — дверь отдана визиту (net.peer), после визита вернётся
function doorCfg(){
  const all = store.get(DOOR_KEY, {}), c = all && typeof all === 'object' ? all[PLAYERS.cur] : null;
  return c && typeof c.code === 'string' && /^[0-7]{5}$/.test(c.code) ? {on:!!c.on, code:c.code} : {on:false, code:''};
}
function doorSet(c){ const all = store.get(DOOR_KEY, {}); const o = all && typeof all === 'object' ? all : {}; o[PLAYERS.cur] = c; store.set(DOOR_KEY, o); }
const doorNewCode = () => Array.from({length:5}, () => Math.floor(Math.random()*NET_EMO.length)).join('');
function doorShut(){
  if(DR.pend) doorNope(false);
  if(DR.peer && net.peer !== DR.peer) try{ DR.peer.destroy(); }catch(e){}
  DR.peer = null;
}
function doorOpen(code){
  DR.code = code; DR.retryAt = now + 20; DR.t0 = now;   // пока знакомимся с сервером — не дёргаем ещё раз
  netPeer(NET_PREFIX + code, false).then(p => {   // без пропуска: пока не постучали, запросов нет
    const c = doorCfg();
    if(!c.on || c.code !== code || DR.peer){ p.destroy(); return; }
    DR.peer = p;
    p.on('connection', conn => {
      netFreshIce(p);   // постучали — берём пропуск: для голоса и переподключений
      conn.on('open', () => {
        if(netOld(conn)){ netTurnAway(conn); return toast(netFailText('old'), 4200); }
        netSay(conn, {t:'ver', v:NET_VER, door:1});
        net.peer === p ? doorRejoin(conn) : doorKnock(conn);
      });
    });
    p.on('call', call => { if(net.peer === p) netAnswer(call); });
    p.on('disconnected', () => { DR.t0 = now; if(!p.destroyed) try{ p.reconnect(); }catch(e){} });
    p.on('error', e => {   // код занят (дверь открыта на другом устройстве или сервер ещё не забыл старую) — попробуем позже
      if(net.peer === p) return;
      if(['unavailable-id', 'network', 'server-error', 'socket-error', 'socket-closed'].includes(e.type)){ try{ p.destroy(); }catch(x){} if(DR.peer === p) DR.peer = null; DR.retryAt = now + 30; }
    });
  }).catch(() => { DR.retryAt = now + 30; });
}
// гость в гостях потерял связь и стучится снова — как в netHost: потерявшегося пускаем обратно
function doorRejoin(c){ if(net.conn && !netSame(c)) return netNo(c, true); netSay(c, {t:'in'}); netWire(c); }
// кто был в гостях последним (и когда виделись): вернулся после обрыва — свой, пускаем сразу
function doorLastSet(gid){ if(gid) store.set(DOOR_LAST, {gid, t:Date.now()}); }
function doorBack(gid){ const l = store.get(DOOR_LAST, null); return !!gid && !!l && l.gid === gid && Date.now() - (+l.t || 0) < DOOR_BACK*1000; }
function doorKnock(c){
  const say = m => { try{ c.send(m); }catch(e){} };
  if(DR.pend || V || netLive()) return netNo(c, true);
  const md = c.metadata && typeof c.metadata === 'object' ? c.metadata : {};
  const gid = typeof md.gid === 'string' ? md.gid.slice(0, 16) : '';
  DR.pend = {c, t:now, gid, back:doorBack(gid), name:typeof md.name === 'string' ? whoNameL(md.name.replace(/[<>&"]/g, '').slice(0, 16)) : '', asked:false};
  say({t:'wait'}); DR.pend.iv = setInterval(() => say({t:'wait'}), 10000);
  c.on('close', () => { if(DR.pend && DR.pend.c === c){ clearInterval(DR.pend.iv); DR.pend = null; } });
  sfx.thud(); setTimeout(() => sfx.thud(), 230);   // тук-тук
}
function doorNope(busy){
  const P = DR.pend; if(!P) return;
  DR.pend = null; clearInterval(P.iv);
  try{ P.c.send({t:'nope', busy}); }catch(e){}
  setTimeout(() => { try{ P.c.close(); }catch(e){} }, 600);
}
async function doorAsk(){
  const P = DR.pend; P.asked = true;
  const who = P.name || palDefault();
  const k = await talk([{who:'gull', t:L(`Тук-тук! 🚪 К тебе в гости стучится ${who}. Пустить?`, `Knock knock! 🚪 ${who} is at your door. Let them in?`)}],
    {btns:[{k:'yes', t:`🚪 ${L('Пустить!', 'Let them in!')}`}, {k:'no', t:L('Не сейчас', 'Not now'), ghost:true}]});
  if(DR.pend !== P) return toast(L('Гость ушёл — можно позвать ещё раз 🌊', 'The guest left — you can invite again 🌊'));
  if(k !== 'yes') return doorNope(false);
  doorLetIn(P);
}
// пустить: ниточка двери становится ниточкой визита. back — свой гость вернулся после обрыва (без вопроса)
async function doorLetIn(P, back){
  P.asked = true; DR.pend = null; clearInterval(P.iv); doorBadge();
  if(!P.c.open) return toast(L('Гость ушёл — можно позвать ещё раз 🌊', 'The guest left — you can invite again 🌊'));
  // гуляет по острову — гость приплывает прямо туда (js/isleduo.js; из пещеры — подождёт у входа)
  const p = DR.peer; DR.peer = null;
  netClose(true); net.host = true; net.peer = p; DR.owned = p; net.code = DR.code; netSay(P.c, {t:'in'}); netWire(P.c);
  const isl = typeof ISL !== 'undefined' && !!ISL;   // на острове слой мини-игр занят прогулкой: только тост, иначе она бы закрылась
  if(isl) toast(L('Здороваемся… 👋', 'Saying hello… 👋')); else mgOpen(L('Здороваемся… 👋', 'Saying hello… 👋'));
  const pal = await coHello('visit'); if(!isl) mgClose();
  if(!pal || !pal.want || pal.want === 'visit'){ toast(L('Не получилось поздороваться. Попробуйте ещё раз 🌊', 'Could not say hello. Try again 🌊')); netClose(true); return; }
  visitHost(pal);
  if(V){ V.door = true; V.gid = P.gid; doorLastSet(P.gid); if(back) toast(L(`${V.name} снова с тобой! 💗`, `${V.name} is back with you! 💗`), 3000); }
}
// визит кончился (netClose): код двери не отпускаем — сервер держит освободившийся код ещё минуту, и дверь бы долго не открылась
function doorTakeBack(p){
  if(!p || p !== DR.owned) return false;
  DR.owned = null;
  if(p.destroyed || DR.peer){ try{ p.destroy(); }catch(e){} return true; }
  DR.peer = p; DR.t0 = now; if(p.disconnected) try{ p.reconnect(); }catch(e){}
  return true;
}
function doorTick(){
  const c = doorCfg(), want = c.on && netAvail() && !!save.pet;
  if(!want){ if(DR.peer || DR.pend) doorShut(); return; }
  if(DR.peer && (DR.peer.destroyed || !DR.peer.open && now - DR.t0 > 25)){ try{ DR.peer.destroy(); }catch(e){} DR.peer = null; DR.retryAt = now + 5; }   // застряла — заново
  if(!DR.peer && now > DR.retryAt && !(net.peer && net.code === c.code)) doorOpen(c.code);
  const P = DR.pend; doorBadge(); if(!P) return;
  if(now - P.t > DOOR_ASK && !P.asked) return doorNope(false);
  if(!P.asked && typeof btCalm === 'function' && btCalm() && !V) P.back ? doorLetIn(P, true) : doorAsk();
}
// пока стучатся, а Сабрина занята (игра, больница) — значок сверху: «🚪 Папа у двери», откроем, как только освободится
function doorBadge(){
  const P = DR.pend, want = !!P && !P.asked && !V;
  let el = $('#doorBadge');
  if(!want){ if(el) el.remove(); return; }
  if(!el){
    el = document.createElement('button'); el.id = 'doorBadge'; el.className = 'door-badge';
    el.addEventListener('click', () => {
      sfx.tap(); const Q = DR.pend; if(!Q || Q.asked || V) return;
      if(typeof btCalm === 'function' && btCalm()) return Q.back ? doorLetIn(Q, true) : doorAsk();
      const who = Q.name || palDefault();
      toast(L(`${who} подождёт у двери — закончи, и сразу откроем 🚪`, `${who} will wait at the door — finish up and we will open right away 🚪`), 3200);
    });
    document.body.appendChild(el);
  }
  const t = `🚪 ${P.name || palDefault()} ${P.back ? L('возвращается', 'is coming back') : L('у двери', 'at the door')}`;
  if(el.textContent !== t) el.textContent = t;
}
// ⚙️: дверь вкл/выкл, код и «📤 Отправить ссылку»
function doorRender(){
  const blk = $('#doorBlock'); if(!blk) return;
  blk.hidden = !netAvail();
  const c = doorCfg();
  blk.querySelectorAll('#doorSeg button').forEach(b => b.classList.toggle('on', (b.dataset.d === '1') === c.on));
  $('#doorNote').textContent = c.on
    ? dadOr(L(`Дверь открыта ${netCodeText(c.code)} Пока игра открыта, папа может постучаться по своей ссылке — ты увидишь «Тук-тук!» и ${pg('сам решишь', 'сама решишь')}, пустить ли.`, `The door is open ${netCodeText(c.code)} While the game is open, Dad can knock with his link — you'll see “Knock knock!” and decide whether to let him in.`),
      L(`Дверь открыта ${netCodeText(c.code)} Пока игра открыта, по твоей ссылке можно постучаться — ты увидишь «Тук-тук!» и ${pg('сам решишь', 'сама решишь')}, пускать ли гостя.`, `The door is open ${netCodeText(c.code)} While the game is open, a friend can knock with your link — you'll see “Knock knock!” and decide whether to let them in.`))
    : dadOr(L('Включи — и папа сможет в любой момент постучаться к тебе в гости по одной постоянной ссылке.', 'Turn it on and Dad can knock and visit you any time with one permanent link.'),
      L('Включи — и друг сможет в любой момент постучаться к тебе в гости по одной постоянной ссылке.', 'Turn it on and a friend can knock and visit you any time with one permanent link.'));
  $('#btnDoorShare').hidden = !c.on;
}
(function doorWire(){
  const seg = $('#doorSeg'); if(!seg) return;
  seg.querySelectorAll('button').forEach(b => b.addEventListener('click', () => {
    const on = b.dataset.d === '1', c = doorCfg(); if(on === c.on) return;
    sfx.tap(); doorSet({on, code:c.code || doorNewCode()}); doorRender();
    if(on) toast(dadOr(L('🚪 Дверь открыта! Отправь папе ссылку — она не меняется', '🚪 The door is open! Send Dad the link — it never changes'),
      L('🚪 Дверь открыта! Отправь другу ссылку — она не меняется', '🚪 The door is open! Send a friend the link — it never changes')), 3400);
  }));
  $('#btnDoorShare').addEventListener('click', () => {
    sfx.tap(); const c = doorCfg(); if(!c.on) return;
    netShare(c.code, 'visit', L(`Моя дверь на Тюленьем острове 🚪 Нажми, когда захочешь в гости (ссылка постоянная):`, `My door in Seal World 🚪 Tap it whenever you want to visit (the link never changes):`));
  });
  for(const id of ['#btnSettings', '#btnIntroSet']) if($(id)) $(id).addEventListener('click', doorRender);
  doorRender();
})();

// кадр (зовёт frame() в game.js)
function visitTick(t, dt){
  vsBtnState();
  if((DR.tk = (DR.tk || 0) - dt) <= 0){ DR.tk = 1; doorTick(); }   // 🚪 раз в секунду хватает
  if(!V) return;
  if(net.lost) V.lostT = (V.lostT || 0) + dt; else V.lostT = 0;
  vsLostBadge(net.lost && V.lostT > 2);
  if(V.lostT > VS_LOST || (!V.game && !net.conn)) return vsEnd('lost');
  if(V.door && !net.lost && (V.lastT = (V.lastT || 0) - dt) <= 0){ V.lastT = 10; doorLastSet(V.gid); }   // «свой» гость — пока видимся
  if(V.ask && now - V.askT > 30){ V.ask = null; toast(L('Ответа нет — позови ещё раз 🎮', 'No answer — ask again 🎮')); }
  if(V.inv && !V.invShown && vsCanUi()) vsInvite();
  V.role === 'host' ? vsHostTick(dt) : vsGuestTick(dt);
  if(typeof iduTick === 'function') iduTick();   // 🗺️ хозяйка гуляет по острову — гость за ней (js/isleduo.js)
}

// 📡 связь пропала — значок сверху, пока ждём (игры и визит не закрываются)
function vsLostBadge(on){
  let el = $('#vsLost');
  if(!on){ if(el) el.remove(); return; }
  if(el) return;
  el = document.createElement('div'); el.id = 'vsLost'; el.className = 'vs-lost';
  el.textContent = L('📡 Связь пропала… ждём', '📡 Connection lost… waiting');
  document.body.appendChild(el);
}
// гость пришёл по «двери», связь пропала совсем — сам стучится снова (хозяйка пустит без вопроса: doorBack)
async function vsRejoin(code, done){
  let stop = false;
  mgOpen('');
  const panel = mgNode('div', 'mg-panel net-lobby', `<p class="ttl display">📡 ${L('Связь пропала', 'Lost the connection')}</p>
    <p class="got net-say">${L('Стучимся снова… 🚪', 'Knocking again… 🚪')}</p>
    <button class="btn ghost small" data-k="no">${L('Домой', 'Home')}</button>`);
  mgOn(panel.querySelector('[data-k="no"]'), 'click', () => { sfx.tap(); stop = true; netClose(true); });
  for(let i = 0; i < 15 && !stop; i++){
    await wait(i ? 8 : 2);
    if(stop || V) break;
    let why = '';
    const ok = await new Promise(r => netJoin(code, (st, w) => { why = w; r(st === 'joined'); },
      () => { panel.querySelector('.net-say').textContent = L('Тук-тук! Ждём, когда откроют… 🚪', 'Knock knock! Waiting for the door… 🚪'); }));
    if(stop) break;
    if(!ok){ netClose(true); if(why === 'no') break; continue; }   // там сказали «не сейчас»
    const pal = await coHello('visitor');
    if(stop) break;
    if(pal && pal.want === 'visit'){
      mgClose(); visitGuest(pal);
      if(V){ const nd = V.done; V.done = () => { nd(); if(done) done(); }; toast(L('Снова вместе! 💗', 'Together again! 💗'), 2600); }
      return;
    }
    netClose(true);
    if(pal && pal.nope) break;
  }
  if(!mgRoot.hidden) mgClose();
  if(!stop) toast(L('Не получилось вернуться. Постучи по ссылке ещё раз 🚪', 'Could not get back. Knock with the link again 🚪'), 4000);
  if(done) done();
}

/* =================== у хозяйки острова =================== */
function visitHost(pal){
  const name = (pal && pal.name) || palDefault();
  const anon = !(pal && pal.name) && !isSabrinaPlayer();   // имя по умолчанию, род неизвестен: went = '' → фразы без рода
  V = {role:'host', pal, name, went:anon ? '' : pal && pal.f ? 'уплыла' : 'уплыл', s:vsSeal(pal, name), p:VS_SEA.clone(), r:Math.PI/2, sw:true, hy:0,
    seen:-9, fish:0, ball:0, xp:0, sendT:0, photoT:0, photo:false, hugCd:0, landed:false};
  V.s.root.visible = false; V.s.swimming = true;
  net.keep = true;
  vsWire(); vsChip(true);
  save.coop.visit.n++; persist();
  toast(L(`${name} плывёт к тебе в гости! 🏝️`, `${name} is swimming over to visit you! 🏝️`), 3400);
}
function vsHostPos(m){
  if(!V || V.role !== 'host') return;
  const fresh = now - V.seen > 2;
  V.p.set(+m.x || 0, +m.y || 0, +m.z || 0); V.r = +m.r || 0; V.hy = +m.h || 0;
  V.gin = !!m.in; V.grm = HOME_ROOMS[m.rm] ? m.rm : 'hall';   // гость в иглу (js/homeduo.js): в какой комнате, координаты от её pos
  if(fresh){ V.s.root.position.copy(vsHB().add(V.p)); V.s.root.rotation.y = V.r; }
  if(V.sw && !m.sw && !fresh){   // запрыгнул на льдину
    sfx.thud(); burst(TEX.puff, vsW(V.p).setY(0.3), 8, 1.4, 0.4); squash(V.s, 0.2, 0.35);
    if(!V.landed){ V.landed = true; sfx.arf();
      toast(L(`${V.name} в гостях! Нажми на гостя — обнимешь 💗 А 🎮 внизу — выбрать игру вместе`, `${V.name} is visiting! Tap your guest for a hug 💗 And 🎮 below picks a game together`), 4200); }
  }
  V.sw = !!m.sw; V.s.swimming = V.sw; V.seen = now;
}
const vsHB = () => (V.gin ? HOME_ROOMS[V.grm || 'hall'].pos : PET_POS).clone();   // у хозяйки: от чего считать место гостя — льдина или комната иглу
function vsHostTick(dt){
  if(typeof hdHostStep === 'function') hdHostStep(dt);   // 🏠 в иглу — гостю расстановка мебели (js/homeduo.js)
  if(vsIsle() || (typeof bduOn === 'function' && bduOn())){ if((V.sendT -= dt) <= 0){ V.sendT = 0.2; vsSendHost(); } return; }   // на острове гостя ведёт js/isleduo.js, на площадке — js/buildduo.js
  const s = V.s, here = !V.game && now - V.seen < 2 && !net.lost && (V.gin ? homeMode && homeRoom === (V.grm || 'hall') : !homeMode);
  s.root.visible = here;
  if(here){
    s.root.position.lerp(vsHB().add(V.p), Math.min(1, dt*10)); s.inner.position.y = V.hy;
    s.root.rotation.y += vsAng(s.root.rotation.y, V.r)*Math.min(1, dt*8);
    updateSeal(s, now, dt);
  }
  vsLabel(s);
  if(petMode && !homeMode && !runCam.on){ camOffWant.copy(PET_POS).add(petView()); if(here) camOffWant.add(VS_CAM); }
  V.hugCd -= dt;
  // фото «В гостях» — когда оба на льдине, раз в день
  if(here && !V.sw && !V.photo && petSeal && petSeal.root.visible && !petSeal.sleeping && vsCanUi()){ if((V.photoT += dt) > 2.5){ V.photo = true; vsPhoto(); } }
  if((V.sendT -= dt) <= 0){ V.sendT = 0.2; vsSendHost(); }
  const chip = $('#visitChip');
  if(chip){ chip.classList.toggle('ask', !!V.ask); chip.classList.toggle('inv', !!V.inv); }
}
// где хозяйка: остров, больница (away), иглу, игра вдвоём, своя игра (play), малыш спит, уголок
function vsWhere(){ return typeof BD !== 'undefined' && BD && !BD.guest && !V.game ? 'build' : typeof ISL !== 'undefined' && ISL && !ISL.guest && !V.game ? 'isle' : !petMode ? 'away' : homeMode ? 'home' : V.game ? 'game'
  : runCam.on ? 'play' : petSeal && petSeal.sleeping ? 'sleep' : 'pet'; }
function vsSendHost(){
  const s = petSeal, w = vsWhere(), r = x => Math.round(x*100)/100, inH = w === 'home';
  const q = s ? s.root.position.clone().sub(inH ? HOME_ROOMS[homeRoom].pos : PET_POS) : new V3(0, 0.25, 0.2);
  netSend({t:'vh', x:r(q.x), y:r(q.y), z:r(q.z), r:s ? r(s.root.rotation.y) : 0, sc:s ? r(s.root.scale.x) : 0.62,
    v:!!s && s.root.visible && q.length() < 4 && (['pet', 'sleep', 'game'].includes(w) || inH), w, rm:inH ? homeRoom : '', ed:inH && homeEdit && homeRoom === 'hall' ? 1 : 0, md:s && now < s.happyUntil ? 1 : 0});
}
function vsPhoto(){
  const c = save.coop.visit, today = new Date().toDateString();
  if(c.d === today) return;
  c.d = today;
  const k = petSeal.root.scale.x, mid = petSeal.root.position.clone().lerp(V.s.root.position, 0.5);
  const img = snapshot({root:{position:mid, scale:{x:k}}}, 1.1 + petSeal.root.position.distanceTo(V.s.root.position)*0.55/k);
  albumAdd({name:L('В гостях', 'Visiting'), img, d:Date.now()}); renderAlbumCount(); persist();
  sfx.star(); toast(L('📷 Фото «В гостях» — в альбоме!', '📷 A “Visiting” photo is in the album!'), 3000);
}
// гость гладит малыша
function vsHostPat(){
  const s = petSeal; if(!V || !s || !petMode || homeMode && !(homeRoom === 'hall' && V.gin)) return;
  if(s.sleeping){ floatText('z-z…', headTop(s), '#8E99C9'); return netSend({t:'vfx', k:'no', why:'sleep'}); }
  burst(TEX.heart, headTop(s), 8, 1.6, 0.3); sfx.purr();
  if(!busy){ s.happyUntil = now + 2.5; setMood(s, 'happy'); squash(s, 0.12, 0.3); }
  if(!V.patSaid){ V.patSaid = true; floatText(L(`${V.name} гладит!`, `${V.name} pats!`), headTop(s).add(new V3(0, 0.4, 0)), '#3E8DB8'); }
  if(V.xp < VS_PAT_XP && !busy){ V.xp++; petGive(1); }
}
// гость просит: 🐟 или ⚽ — решает хозяйка
async function vsHostFx(k){
  const s = petSeal, p = save.pet; if(!V || !s || !p) return;
  const need = k === 'fish' ? 'food' : 'fun', n = k === 'fish' ? V.fish : V.ball;
  const why = !petMode || homeMode && !(homeRoom === 'hall' && V.gin && V.s.root.visible) || homeEdit ? 'away' : s.sleeping ? 'sleep' : busy || !mgRoot.hidden || !s.root.visible ? 'busy' : n >= VS_MAX ? 'max' : p.needs[need] >= 0.95 ? (k === 'fish' ? 'full' : 'fun') : '';
  if(why) return netSend({t:'vfx', k:'no', why});
  if(k === 'fish') V.fish++; else V.ball++;
  netSend({t:'vfx', k});
  setBusy(true); s.bubble.visible = false;
  if(k === 'fish') await vsFish(V.s, s); else await vsBall(V.s, s);
  if(p !== save.pet) return setBusy(false);
  p.needs[need] = Math.min(1, p.needs[need] + 0.25); s.happyUntil = now + 3; setMood(s, 'happy');
  petGive(2); persist(); renderPetBar();
  toast(k === 'fish' ? L(V.went ? `${V.name} ${V.pal && V.pal.f ? 'угостила' : 'угостил'} рыбкой! 🐟` : `${V.name}: вот рыбка! 🐟`, `${V.name} gave a fish! 🐟`) : L(`Мяч с гостем — вот весело! ⚽`, 'Ball with a guest — such fun! ⚽'), 2600);
  setBusy(false); petRefresh();
}
// касание хозяйки по гостю — обнять (зовёт petTap в pet.js)
function visitTap(e){
  if(!V || V.role !== 'host' || !V.s.root.visible || V.hugCd > 0) return false;
  const q = toScreen(worldOf(V.s, new V3(0, 0.1, 0.3)));
  if(Math.hypot(q.x - e.clientX, q.y - e.clientY) > 70) return false;
  V.hugCd = 0.8; burst(TEX.heart, headTop(V.s), 10, 1.8, 0.3); sfx.purr(); squash(V.s, 0.15, 0.35);
  netSend({t:'vhug'});
  return true;
}
// плашка хозяйки: гость рядом — 🎮 💗 🎤 👋
function vsChip(on){
  let el = $('#visitChip');
  if(!on){ if(el) el.remove(); return; }
  if(el) return;
  el = document.createElement('div'); el.id = 'visitChip'; el.className = 'vs-chip';
  el.innerHTML = `<span class="ic" aria-hidden="true">🏝️</span><span class="nm"></span>
    <button class="round vs-play" aria-label="${L('Играем вместе', 'Play together')}">🎮</button>
    <button class="round co-heart" aria-label="${L('Сердечко гостю', 'A heart for your guest')}">💗</button>
    <button class="round co-mic" aria-label="${L('Микрофон', 'Microphone')}">🎤</button>
    <button class="round vs-bye" aria-label="${L('Попрощаться', 'Say goodbye')}">👋</button>`;
  el.querySelector('.nm').textContent = V.name;
  document.body.appendChild(el);
  el.querySelector('.vs-play').addEventListener('click', () => { if(V && V.inv && !V.panel){ sfx.tap(); return vsInvite(); } vsPick(); });
  el.querySelector('.co-heart').addEventListener('click', vsHeart);
  vsMic(el.querySelector('.co-mic'));
  el.querySelector('.vs-bye').addEventListener('click', vsByeTap);
}

/* =================== у гостя =================== */
// pal — малыш хозяйки (из coHello): у себя строим такой же, свой малыш уступает ему место
function visitGuest(pal){
  if(V) return;
  const name = (pal && pal.name) || L('Малыш', 'The pup');
  V = {role:'guest', door:net.door ? net.code : '', pal, name, went:pal && pal.f ? 'ушла' : 'ушёл', me:vsSeal(coPetDesc(), ''), pup:vsSeal(pal, ''), pos:VS_SEA.clone(), tgt:null, yaw:Math.PI/2,
    sw:true, walkT:0, hy:0, sendT:0, h:null, hp:new V3(0, 0.25, 0.2), hv:false, w:'pet', cd:0, fxCd:0, view:false, arr:null, arrK:0, done:null, said:''};
  V.me.root.visible = V.pup.root.visible = false;
  net.keep = true;
  vsWire();
  save.coop.visit.n++; persist();
  const fin = new Promise(r => V.done = r);
  vsGuestView(true);
  return fin;   // вернёмся, когда визит кончится
}
function vsView(){ const sc = Math.max(V.h ? +V.h.sc || 0.62 : 0.62, V.me.root.scale.x*0.9), q = 1 - 0.75*(sc - STAGES[0].sc)/(STAGES[3].sc - STAGES[0].sc);
  return PET_POS.clone().add(new V3(0, -0.75*q, -2.2*q)).add(VS_CAM); }
// на остров (on) и обратно — к себе
function vsGuestView(on, v = V){
  if(on){
    v.view = true; v.hid = [];
    document.body.classList.add('visit-on');
    if(typeof petSeal !== 'undefined' && petSeal && petSeal.root.visible){ petSeal.root.visible = false; v.hid.push(petSeal.root); }   // Пинга-соседа прячет сам nbTick (runCam.on)
    mgOpen(L(`🏝️ Ты в гостях у малыша ${v.name}! Нажми на снег — пойдёшь туда, на малыша — погладишь 💗`, `🏝️ You are visiting ${v.name}! Tap the snow to walk there, tap the pup to pat it 💗`), {hintBottom:false});
    setTimeout(() => { if(V && V.view && mgHintEl.textContent.startsWith('🏝️')) mgHint(''); }, 6500);
    const bar = mgNode('div', 'vs-bar', `
      <button class="round vs-fish" aria-label="${L('Угостить рыбкой', 'Give a fish')}">🐟</button>
      <button class="round vs-ball" aria-label="${L('Поиграть в мяч', 'Play ball')}">⚽</button>
      <button class="round vs-play" aria-label="${L('Играем вместе', 'Play together')}">🎮</button>
      <button class="round co-heart" aria-label="${L('Сердечко', 'A heart')}">💗</button>
      <button class="round co-mic" aria-label="${L('Микрофон', 'Microphone')}">🎤</button>`);
    bar.querySelectorAll('button').forEach(b => mgOn(b, 'pointerdown', e => e.stopPropagation()));
    mgOn(bar.querySelector('.vs-fish'), 'click', () => vsAskFx('vfish'));
    mgOn(bar.querySelector('.vs-ball'), 'click', () => vsAskFx('vball'));
    mgOn(bar.querySelector('.vs-play'), 'click', () => { if(V && V.inv && !V.panel){ sfx.tap(); return vsInvite(); } vsPick(); });
    mgOn(bar.querySelector('.co-heart'), 'click', vsHeart);
    vsMic(bar.querySelector('.co-mic'));
    mgOn(mgRoot, 'pointerdown', e => { if(e.target.closest('button, .mg-panel')) return; e.preventDefault(); if(typeof hdeDown === 'function' && hdeDown(e)) return; vsGuestTap(e.clientX, e.clientY); });
    const homeB = document.createElement('button'); homeB.id = 'btnRunHome'; homeB.className = 'round home';
    homeB.innerHTML = '<span aria-hidden="true">👋</span>'; homeB.setAttribute('aria-label', L('Домой', 'Home')); $('#corner').prepend(homeB);
    homeB.addEventListener('click', vsByeTap); v.homeB = homeB;
    runCam.on = true; homeLights(false);
    const p0 = save.pet; save.pet = {name:v.name}; try{ drawSign(); }finally{ save.pet = p0; }   // на табличке — имя её малыша
    if(v.h && v.h.w === 'away') v.w = '';   // вернулся на льдину, а хозяйка в больнице — подпись «подожди» показать снова
    v.pos.copy(VS_SEA); v.sw = true; v.arr = 'swim'; v.tgt = null; v.yaw = Math.PI/2; v.said = '';
    v.me.root.visible = true; v.me.swimming = true; v.me.inner.rotation.set(0, 0, 0);
    const off = vsView(); runCam.pos.copy(camBase).add(off); runCam.look.copy(camTarget).add(off);
    flash(); sfx.splash();
    return;
  }
  v.view = false;
  if(v.inH && typeof hdOut === 'function') hdOut(v, true);   // был в иглу — сначала оттуда
  if(v.homeB) v.homeB.remove(); v.homeB = null;
  mgClose(); document.body.classList.remove('visit-on');
  for(const o of v.hid || []) o.visible = true; v.hid = [];
  v.me.root.visible = v.pup.root.visible = false;
  runCam.on = false; homeLights(false); drawSign();
}
function vsGuestTap(cx, cy){
  if(!V || !V.view || V.arr || V.panel) return;
  const P = V.pup;
  if(P.root.visible && (V.w !== 'home' || V.inH)){
    const q = toScreen(worldOf(P, new V3(0, 0.1, 0.3)));
    if(Math.hypot(q.x - cx, q.y - cy) < 80){
      if(V.cd > 0) return;
      V.cd = 1; netSend({t:'vpat'});
      burst(TEX.heart, headTop(P), 8, 1.6, 0.3); sfx.purr(); squash(P, 0.12, 0.3);
      const side = Math.sign(V.pos.x - V.hp.x) || -1;
      const t = new V3(V.hp.x + side*0.95, 0.25, V.hp.z + 0.1); V.tgt = V.inH ? hdClamp(t) : vsClamp(t);   // подходит поближе
      return;
    }
  }
  if(V.inH && hdTap(cx, cy)) return;   // 🏠 по вещи в прихожей — позвать малыша поиграть (js/homeduo.js)
  const nd = new THREE.Vector2(cx/innerWidth*2 - 1, -(cy/innerHeight)*2 + 1), ray = new THREE.Raycaster(), hit = new V3();
  ray.setFromCamera(nd, camera);
  if(ray.ray.intersectPlane(new THREE.Plane(new V3(0, 1, 0), -0.25), hit)){ V.tgt = V.inH ? hdClamp(hit.sub(HOME_ROOMS[V.hrm || 'hall'].pos)) : vsClamp(hit.sub(PET_POS)); sfx.tap(); }
}
function vsClamp(p){   // по льдине, не на малыша и не в иглу
  p.x = Math.max(-2.4, Math.min(2.4, p.x)); p.z = Math.max(-0.9, Math.min(1.7, p.z));
  const l = Math.hypot(p.x, p.z); if(l > 2.45){ p.x *= 2.45/l; p.z *= 2.45/l; }
  if(V.hv){ const d = new V3(p.x - V.hp.x, 0, p.z - V.hp.z), dl = d.length(); if(dl < 0.9){ if(dl < 0.01) d.set(-1, 0, 0); d.setLength(0.9); p.x = V.hp.x + d.x; p.z = V.hp.z + d.z; } }
  p.y = 0.25; return p;
}
function vsAskFx(k){
  if(!V || !V.view || V.arr) return;
  sfx.tap();
  if(V.fxCd > 0) return;
  V.fxCd = 2; netSend({t:k});
}
async function vsGuestFx(m){
  if(!V || !V.view) return;
  V.fxCd = 0;
  if(m.k === 'no'){
    const n = V.name, f = V.pal && V.pal.f;
    toast(m.why === 'sleep' ? L(`Тсс! ${n} спит 💤`, `Shh! ${n} is asleep 💤`) : m.why === 'full' ? L(`${n} уже ${f ? 'сыта' : 'сыт'}! 🐟`, `${n} is full already! 🐟`)
      : m.why === 'fun' ? L(`${n} уже ${f ? 'наигралась' : 'наигрался'} — давай попозже ⚽`, `${n} has played enough — a bit later ⚽`)
      : m.why === 'max' ? L('На сегодня хватит — спасибо! 💗', 'That\'s enough for today — thank you! 💗')
      : m.why === 'away' ? L(`${n} сейчас не у домика — подожди 🌊`, `${n} is not at home right now — wait a bit 🌊`) : L('Сейчас заняты — чуть позже 🙂', 'Busy right now — a bit later 🙂'), 2800);
    return;
  }
  if(m.k === 'fish') await vsFish(V.me, V.pup); else await vsBall(V.me, V.pup);
  if(V && !V.thx){ V.thx = true; addShells(2, toScreen(headTop(V.me))); floatText(L('Спасибо за помощь!', 'Thanks for helping!'), headTop(V.me), '#D9527E'); }
}
function vsGuestTick(dt){
  const v = V; if(!v.view) return;
  v.cd -= dt; v.fxCd -= dt;
  if(typeof hdGuestStep === 'function') hdGuestStep(dt);   // 🏠 хозяйка в иглу — и мы туда (js/homeduo.js)
  const me = v.me, h = v.h, B = v.inH ? HOME_ROOMS[v.hrm || 'hall'].pos : PET_POS, bw = p => B.clone().add(p);
  // малыш хозяйки — там, где у неё
  if(h){
    const vis = !!h.v, P = v.pup;
    v.hp.set(+h.x || 0, +h.y || 0.25, +h.z || 0.2);
    const inSame = v.inH ? h.w === 'home' && h.rm === v.hrm : h.w !== 'home';   // её малыш — там же, где мы (льдина или та же комната иглу)
    if(vis && inSame && !P.root.visible) P.root.position.copy(bw(v.hp));
    P.root.visible = vis && inSame; v.hv = P.root.visible;
    P.root.position.lerp(bw(v.hp), Math.min(1, dt*8)); P.root.rotation.y += vsAng(P.root.rotation.y, +h.r || 0)*Math.min(1, dt*8);
    if(+h.sc) P.root.scale.setScalar(+h.sc);
    const md = h.w === 'sleep' ? 'sleep' : h.md ? 'happy' : 'ok';
    if(P.md !== md){ P.md = md; setMood(P, md); }
    if(md === 'sleep' && (v.zT = (v.zT || 0) - dt) < 0){ v.zT = 1.2; floatText('z', worldOf(P, new V3(0.85, 0.35, 0.3)), '#8E99C9'); }
    if(v.w !== h.w || v.rm !== h.rm){ v.w = h.w; v.rm = h.rm; vsGuestSay(); }
  }
  updateSeal(v.pup, now, dt);
  // свой тюлень: приплывает, запрыгивает, ходит
  if(v.arr === 'swim'){
    const d = VS_EDGE.clone().sub(v.pos), l = d.length();
    if(l < 0.08){ v.arr = 'hop'; v.arrK = 0; v.yaw = 0; }
    else { v.pos.addScaledVector(d, Math.min(l, 2.6*dt)/l); v.yaw = Math.atan2(d.x, d.z); }
  } else if(v.arr === 'hop'){
    v.arrK = Math.min(1, v.arrK + dt/0.75);
    v.pos.lerpVectors(VS_EDGE, VS_SPOT, v.arrK); v.pos.y += Math.sin(v.arrK*Math.PI)*1.2;
    if(v.arrK >= 1){ v.arr = null; v.sw = false; me.swimming = false; me.inner.position.y = 0; sfx.thud(); squash(me, 0.2, 0.35); burst(TEX.puff, vsW(v.pos).setY(0.3), 8, 1.4, 0.4); }
  } else if(v.tgt){
    const d = v.tgt.clone().sub(v.pos); d.y = 0; const l = d.length();
    if(l > 0.05){ v.pos.addScaledVector(d, Math.min(l, 1.7*dt)/l); v.yaw = Math.atan2(d.x, d.z); v.walkT += dt; }
    else v.tgt = null;
  }
  const walking = !v.arr && !!v.tgt;
  v.hy = walking ? Math.abs(Math.sin(v.walkT*9))*0.12 : 0;
  if(!walking && !v.arr && !v.sw){ const look = v.hv ? Math.atan2(v.hp.x - v.pos.x, v.hp.z - v.pos.z)*0.5 : 0; v.yaw += vsAng(v.yaw, look)*Math.min(1, dt*3); }   // стоит — повернулся к малышу и к нам
  me.root.position.copy(bw(v.pos)); me.inner.position.y = v.sw ? Math.sin(now*4)*0.06 : v.hy;
  me.root.rotation.y += vsAng(me.root.rotation.y, v.yaw)*Math.min(1, dt*8);
  me.flap = walking || v.arr ? 0.4 : 0;
  updateSeal(me, now, dt);
  // камера — как в уголке у хозяйки
  if(v.inH) hdCam(dt);
  else { const off = vsView(); runCam.pos.lerp(camBase.clone().add(off), Math.min(1, dt*2)); runCam.look.lerp(camTarget.clone().add(off), Math.min(1, dt*2)); }
  if((v.sendT -= dt) <= 0){
    v.sendT = 0.125; const r = x => Math.round(x*100)/100;
    netSend({t:'vp', x:r(v.pos.x), y:r(v.pos.y), z:r(v.pos.z), r:r(me.root.rotation.y), sw:v.sw ? 1 : 0, h:r(v.hy), in:v.inH ? 1 : 0, rm:v.inH ? v.hrm : ''});
  }
}
function vsGuestSay(){   // где хозяйка: на льдине, в домике, в больнице, в игре, малыш спит
  const n = V.name, w = V.w;
  const say = w === 'home' ? (V.inH ? '' : L(`${n} в домике 🏠 Идём туда!`, `${n} is in the igloo 🏠 Let's go in!`))   // в иглу идём за ней в любую комнату (js/homeduo.js)
    : w === 'build' ? L(`${n} на площадке 🧱 Идём туда!`, `${n} is at the playground 🧱 Let's go!`)
    : w === 'play' ? L(`${n} играет 🎮 Скоро вернётся — подожди у домика`, `${n} is playing 🎮 Back soon — wait by the igloo`)
    : w === 'away' ? L('Все ушли в больницу 🏥 Подожди у домика 🌊', 'Everyone went to the hospital 🏥 Wait by the igloo 🌊')
    : w === 'game' ? L('Там играют… Скоро вернутся 🎮', 'They are playing… Back soon 🎮')
    : w === 'sleep' ? L(`${n} спит 💤 Тсс!`, `${n} is asleep 💤 Shh!`) : '';
  if(say) mgHint(say); else if(V.said && mgHintEl.textContent === V.said) mgHint('');
  V.said = say;
}

/* ---------- угощение и мяч: одинаково у обоих ---------- */
async function vsFish(vis, pup){
  const f = makeFish(); f.scale.setScalar(0.5); scene.add(f);
  sfx.whoosh();
  await tween(0.75, k => { const a = headTop(vis), c = worldOf(pup, new V3(0, 0.1, 0.7)); f.position.lerpVectors(a, c, k); f.position.y += Math.sin(k*Math.PI)*1.0; f.rotation.z = k*Math.PI*2; }, ease.lin);
  scene.remove(f);
  sfx.chomp(); setTimeout(() => sfx.chomp(), 180);
  floatText(L('Ням!', 'Nom!'), headTop(pup), '#D9527E'); burst(TEX.heart, headTop(pup), 6, 1.4, 0.26); squash(pup, 0.15, 0.3);
}
let vsBallM = null;
async function vsBall(vis, pup){
  if(!vsBallM){ const m = toon(0xFFFFFF); m.map = BALL_TEX; vsBallM = addOutline(new THREE.Mesh(new THREE.SphereGeometry(0.2, 24, 16), m), 1.07); }
  const b = vsBallM; scene.add(b);
  const top = s => headTop(s).add(new V3(0, 0.1, 0));
  for(let i = 0; i < 4; i++){
    const A = i % 2 ? pup : vis, B = i % 2 ? vis : pup;
    await tween(0.8, k => { b.position.lerpVectors(top(A), top(B), k); b.position.y += Math.sin(k*Math.PI)*1.1; b.rotation.z -= 0.15; }, ease.lin);
    sfx.boing(); squash(B, 0.14, 0.3);
  }
  scene.remove(b);
  burst(TEX.heart, top(pup), 8, 1.6, 0.28); floatText(L('Ура!', 'Yay!'), top(pup), '#D9527E'); sfx.giggle();
}

/* ---------- вкладка 🏝️ в «Вместе» (js/coop.js) ---------- */
if(typeof CO_GAMES !== 'undefined') CO_GAMES.visit = {ic:'🏝️', name:() => L('В гости', 'Visit'),
  say:() => L(`Позови к себе на остров — или поплыви в гости ${pg('сам', 'сама')}! Там вместе ухаживаете за малышом и оттуда выбираете игру.`, 'Invite someone to your island — or go visiting yourself! Look after the pup together and pick a game from there.'),
  wins:() => save.coop.visit.n ? `🏝️ ${L(`Встреч в гостях: ${save.coop.visit.n}`, `Visits: ${save.coop.visit.n}`)}` : '',
  picks:() => `${save.pet ? `<button data-k="vhost" class="wide"><span class="ic">🏝️</span><b>${L('Позвать к себе', 'Invite over')}</b><small>${L('на берег к малышу', 'to your pup\'s shore')}</small></button>` : ''}
    <button data-k="vjoin" class="wide"><span class="ic">⛵</span><b>${L('Поплыть в гости', 'Go visiting')}</b><small>${L('у меня есть код', 'I have a code')}</small></button>`};
