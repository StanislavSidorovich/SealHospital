/* ---------------- Сеть (Фаза 13): папа и Сабрина играют вместе из разных мест ----------------
   Телефоны соединяются напрямую (WebRTC) через библиотеку PeerJS (vendor/peerjs.min.js).
   Бесплатный сервер PeerJS только «знакомит» телефоны, дальше сообщения идут напрямую;
   если сети не пускают напрямую (разные роутеры, мобильный интернет) — через посредника Cloudflare TURN.
   Постоянного пароля в коде нет: временный пропуск на 2 часа выдаёт наш Worker (link-worker/, link.simexio.com),
   он же следит за месячным расходом. Пропуск просим ТОЛЬКО когда играют по сети: одиночная игра не делает запросов.
   Комната — код из пяти картинок (🐟🦀🐙…): один создаёт, второй вводит, хозяин отвечает «Пустить?» — до этого
   не идут ни данные игры, ни голос. Текстового чата нет. Голос через посредника — только у семьи (sh.family).
   По сети идут только ходы игры (маленькие JSON), сохранения у каждого свои.
   Голос: кнопка 🎤 (микрофон включается только по нажатию, эхо гасит браузер).
   Сеть работает на GitHub Pages и на localhost; в Artifact и с file:// режим «по сети» прячем.
   Подключается после neighbors.js и до boss.js. */
const NET_EMO = ['🐟', '🦀', '🐙', '🐳', '🐧', '⭐', '🍓', '🌈'];
const NET_PREFIX = 'sealhosp-v1-';
const netAvail = () => typeof Peer === 'function' && (location.protocol === 'https:' || /^(localhost|127\.)/.test(location.hostname))
  && window.top === window && !/claude|anthropic/.test(location.hostname);   // Artifact живёт во фрейме — там сеть не пускают
const NET_VER = 2;        // версия разговора между устройствами: старая и новая просят обновить игру, а не молчат
const NET_CODE_LEN = 5;   // картинок в коде комнаты (у «двери» столько же)
const NET_LINK = typeof window.NET_LINK === 'string' ? window.NET_LINK : 'https://link.simexio.com';   // подменяют проверки
const NET_STUN = [{urls:'stun:stun.l.google.com:19302'}, {urls:'stun:stun.cloudflare.com:3478'}];
const NET_REFRESH = 90*60*1000;   // пропуск живёт 2 часа: долгая игра через посредника тихо переподключается с новым
let netPassNow = null, netNoPass = '', netPassTried = 0;   // netNoPass — почему нет пропуска (мелкая подпись папе)
const netFamilyCode = () => { const c = store.get('sh.family', ''); return typeof c === 'string' ? c.slice(0, 64) : ''; };
const netFamily = () => !!netFamilyCode();
async function netPost(path, body){
  const stop = new AbortController(), t = setTimeout(() => stop.abort(), 4000);
  try{ return await fetch(NET_LINK + path, {method:'POST', body:JSON.stringify(body), signal:stop.signal}); }   // text/plain — без лишнего OPTIONS
  finally{ clearTimeout(t); }
}
const netPassAge = () => netPassNow ? Date.now() - netPassNow.at : Infinity;
// список посредников для WebRTC: напрямую (STUN) всегда, посредник — если Worker выдал пропуск
async function netIce(){
  if(netPassAge() > 10*60*1000 && Date.now() - netPassTried > 15000){
    try{
      const r = await netPost('/ice', netFamily() ? {code:netFamilyCode()} : {});
      const j = await r.json();
      if(r.ok && Array.isArray(j.iceServers)){ netPassNow = {ice:j.iceServers, at:Date.now(), ttl:(+j.ttl || 7200)*1000}; netNoPass = ''; }
      else{ netNoPass = String(j.why || r.status); netPassTried = Date.now(); }
    }catch(e){ netNoPass = 'no-link'; netPassTried = Date.now(); }
  }
  return netPassNow && netPassAge() < netPassNow.ttl ? NET_STUN.concat(netPassNow.ice) : NET_STUN;
}
// relay = false — без пропуска (🚪 дверь ждёт: пока не постучали, запросов нет)
async function netPeer(id, relay = true){
  const o = {config:{iceServers:relay ? await netIce() : NET_STUN}};
  return id ? new Peer(id, o) : new Peer(o);
}
// новые соединения этого Peer пойдут со свежим пропуском (PeerJS читает config при каждом соединении)
async function netFreshIce(p){ const ice = await netIce(); if(p && p.options && p.options.config) p.options.config.iceServers = ice; }
// keep — «Остров в гостях» (js/visit.js): игры в конце зовут netClose(), но соединение остаётся — после игры все снова на острове
const net = {gen:0, peer:null, conn:null, host:false, code:'', on:{}, lastIn:0, hb:null, mic:null, call:null, audio:null, lost:false, onLost:null, onBack:null, keep:false,
  friend:'', door:false, relay:false, palFam:false, since:0};   // friend — кого пустили (netGid), door — вошли через «дверь»

// постоянный номер этого устройства для «двери» (js/visit.js): вернулся тот же гость после обрыва — пускаем без вопроса
function netGid(){ let g = store.get('sh.gid', ''); if(typeof g !== 'string' || !/^[a-z0-9]{8,16}$/.test(g)){ g = Math.random().toString(36).slice(2, 12).padEnd(8, '0'); store.set('sh.gid', g); } return g; }
function netCodeText(code){ return [...code].map(d => NET_EMO[+d]).join(''); }
function netRandomCode(){ return Array.from({length:NET_CODE_LEN}, () => Math.floor(Math.random()*NET_EMO.length)).join(''); }
function netSend(m){ try{ if(net.conn && net.conn.open) net.conn.send(m); }catch(e){} }
function netOn(type, fn){ net.on[type] = fn; }
function netWire(conn){
  const old = net.conn;
  net.conn = conn; net.lastIn = net.since = performance.now();
  if(old && old !== conn) try{ old.close(); }catch(e){}   // переподключились — старую ниточку обрезаем
  conn.on('data', m => {
    if(net.conn !== conn) return;
    net.lastIn = performance.now();
    if(net.lost){ net.lost = false; netRecall(); if(net.onBack) net.onBack(); }
    if(m && m.t === 'hb'){ net.palFam = !!m.f; return; }
    const f = m && net.on[m.t]; if(f) f(m);
  });
  conn.on('close', () => { if(net.conn === conn && !net.lost){ net.lost = true; if(net.onLost) net.onLost(); } });
  clearInterval(net.hb);
  let tick = 0;
  const beat = () => netSend({t:'hb', f:netFamily() ? 1 : 0});
  beat();
  net.hb = setInterval(() => {
    beat(); tick++;
    if(net.relay && tick % 30 === 0) netRenew();
    if(!net.lost && performance.now() - net.lastIn > 5000){ net.lost = true; if(net.onLost) net.onLost(); }
    if(net.lost && tick % 3 === 0) netRetry();   // связь пропала — каждые 3 с стучимся снова
  }, 1000);
  netRelayCheck(conn);
  if(old && old !== conn && !net.lost) netRecall();   // заменили ниточку на ходу (свежий пропуск) — голос тоже перезваниваем
}
// долгая игра через посредника: хозяин держит пропуск свежим, гость раз в NET_REFRESH переподключается с новым
function netRenew(){
  const p = net.peer; if(!p || p.destroyed || net.lost) return;
  if(net.host){ if(netPassAge() > 20*60*1000) netFreshIce(p); return; }
  if(performance.now() - net.since < NET_REFRESH) return;
  net.since = performance.now();
  netFreshIce(p).then(() => { if(net.peer === p && !net.lost) netConnect(p, c => netWire(c)); });
}
function netConnect(p, then){
  const c = p.connect(NET_PREFIX + net.code, {reliable:true, metadata:{name:pname(), gid:netGid(), v:NET_VER}});
  c.on('open', () => then(c));
  return c;
}
// переподключение с тем же кодом: гость стучится в ту же комнату, хозяин ждёт; оба возвращаются на сервер-«знакомщик»
function netRetry(){
  const p = net.peer; if(!p || p.destroyed) return;
  if(p.disconnected){ try{ p.reconnect(); }catch(e){} return; }
  if(net.host) return;
  if(netPassNow && netPassAge() > NET_REFRESH) netFreshIce(p);
  netConnect(p, c => { if(net.lost && net.conn !== c) netWire(c); else if(net.conn !== c) c.close(); });
}
// голос после переподключения: звонит гость со своим микрофоном; хозяин — если гость не позвонил сам
function netRecall(){
  if(!net.mic || !net.peer || !net.conn) return;
  const before = net.call;
  const call = () => {
    if(!net.mic || !netLive() || (net.host && net.call !== before)) return;
    if(net.call) try{ net.call.close(); }catch(e){}
    netDial();
  };
  if(net.host) setTimeout(call, 1500); else call();
}
// 🛰️ в углу — связь идёт через посредника (тратит общий бесплатный лимит), без значка — напрямую
function netRelayOf(pc, then){
  if(!pc || !pc.getStats) return;
  pc.getStats().then(st => {
    let pair = null;
    st.forEach(r => { if(r.type === 'transport' && r.selectedCandidatePairId) pair = st.get(r.selectedCandidatePairId); });
    if(!pair) st.forEach(r => { if(r.type === 'candidate-pair' && r.state === 'succeeded' && (r.nominated || r.selected)) pair = r; });
    const loc = pair && st.get(pair.localCandidateId), rem = pair && st.get(pair.remoteCandidateId);
    if(pair) then(!!((loc && loc.candidateType === 'relay') || (rem && rem.candidateType === 'relay')));
  }).catch(() => {});
}
function netRelayCheck(conn){
  const look = () => netRelayOf(conn.peerConnection, on => { if(net.conn !== conn) return; net.relay = on; netSat(on); netVoiceCheck(); });
  look(); setTimeout(look, 4000);
}
function netSat(on){
  let el = document.getElementById('netSat');
  if(on && !el){ el = document.createElement('div'); el.id = 'netSat'; el.textContent = '🛰️'; el.title = L('Связь через ретранслятор', 'Connected via relay'); document.body.appendChild(el); }
  if(el) el.hidden = !on;
}
/* ---------- знакомство: кто, какой версии и пустить ли ---------- */
const netOld = c => !(c && c.metadata && c.metadata.v >= NET_VER);
function netSay(c, m){ try{ c.send(m); }catch(e){} }
function netNo(c, busy){ netSay(c, {t:'nope', busy:!!busy}); setTimeout(() => { try{ c.close(); }catch(e){} }, 600); }
// старая игра ничего не знает про версии: на её «привет» отвечаем «не сейчас», чтобы не висела
function netTurnAway(c){ c.on('data', m => { if(m && m.t === 'hi') netNo(c); }); setTimeout(() => netNo(c), 4000); }
// гость после соединения ждёт: версию, а потом «заходи» (in). Ничего своего до этого не шлёт. done('') — пустили
function netEnter(c, onAsk, done){
  let ver = false, asked = false, over = false, t = null;
  const wait = s => { clearTimeout(t); t = setTimeout(() => end('timeout'), s*1000); };
  const end = why => { if(over) return; over = true; clearTimeout(t); c.off('data', on); c.off('close', gone); done(why); };
  const gone = () => end('timeout');
  const on = m => {
    if(!m) return;
    if(m.t === 'nope') return end(m.busy ? 'busy' : 'no');
    if(!ver){
      if(m.t !== 'ver') return end('old');   // старая игра сразу шлёт своё
      if(m.v > NET_VER) return end('new');
      ver = true; net.door = !!m.door;
      return;
    }
    if(m.t === 'in') return end('');
    if(m.t === 'wait'){ wait(40); if(!asked){ asked = true; if(onAsk) onAsk(); } }
  };
  c.on('data', on); c.on('close', gone); c.on('open', () => wait(8));
}
// почему не вышло — словами. 'peer-unavailable' (такой комнаты нет) каждый экран называет по-своему
function netFailText(why){
  if(why === 'old') return L('У напарника старая версия игры. Пусть закроет её и откроет снова 🔄', 'Your partner has an old version of the game. Ask them to close it and open it again 🔄');
  if(why === 'new') return L('Пора обновить игру: закрой её и открой снова 🔄', 'Time to update the game: close it and open it again 🔄');
  if(why === 'no') return L('Сейчас не пускают. Попробуй чуть позже 🙂', 'They can\'t let you in right now. Try a bit later 🙂');
  if(why === 'busy') return L('Там сейчас играют с кем-то. Постучи чуть позже 🙂', 'They are playing with someone right now. Knock a bit later 🙂');
  return L('Сейчас не получается соединиться. Попробуйте с одного Wi-Fi', 'Can\'t connect right now. Try from the same Wi-Fi') + netWhy(why);
}

// создать комнату: ждём второго и спрашиваем «Пустить?» — cb('code', код) | cb('ask', {name, yes, no}) | cb('joined') | cb('old') | cb('fail', why)
function netHost(cb){
  netClose(true); net.host = true;
  const gen = net.gen;
  let pend = null;
  const knock = c => {
    if(netOld(c)){ netTurnAway(c); if(!net.friend) cb('old'); return; }
    netSay(c, {t:'ver', v:NET_VER});
    const gid = String(c.metadata.gid || '');
    if(net.friend){   // в комнате только двое: потерявшегося своего пускаем обратно, других — нет
      if(gid !== net.friend) return netNo(c, true);
      netSay(c, {t:'in'}); netWire(c); return;
    }
    if(pend) return netNo(c, true);
    pend = c;
    netSay(c, {t:'wait'});
    const iv = setInterval(() => netSay(c, {t:'wait'}), 10000);
    const over = () => { clearInterval(iv); if(pend !== c) return false; pend = null; return true; };
    c.on('close', () => { if(over() && gen === net.gen) cb('code', net.code); });
    cb('ask', {name:whoNameL(String(c.metadata.name || '').replace(/[<>&"]/g, '').slice(0, 16)),
      yes(){ if(!over() || !c.open) return cb('code', net.code); net.friend = gid; netSay(c, {t:'in'}); netWire(c); cb('joined'); },
      no(){ if(over()) netNo(c); cb('code', net.code); }});
  };
  const tryCode = async left => {
    const code = netRandomCode(), p = await netPeer(NET_PREFIX + code);
    if(gen !== net.gen){ p.destroy(); return; }   // пока ждали пропуск, ушли с экрана
    net.peer = p; net.code = code;
    p.on('open', () => cb('code', code));
    p.on('connection', c => c.on('open', () => knock(c)));
    p.on('call', call => netAnswer(call));
    p.on('error', e => {
      if(e.type === 'unavailable-id' && left > 0){ p.destroy(); return tryCode(left - 1); }   // такой код уже занят — берём другой
      if(!net.conn) cb('fail', e.type);
    });
  };
  tryCode(4);
}
// войти по коду: cb('joined') | cb('fail', why); onAsk — нас увидели и решают, пускать ли
function netJoin(code, cb, onAsk){
  netClose(true); net.host = false; net.code = code;
  const gen = net.gen;
  let done = false;
  const fail = why => { if(done || gen !== net.gen) return; done = true; cb('fail', why); };   // после входа ошибки молчат — обрыв чинит netRetry
  netPeer().then(p => {
    if(gen !== net.gen){ p.destroy(); return; }
    net.peer = p;
    p.on('open', () => {
      let opened = false;
      const c = netConnect(p, () => { opened = true; });
      netEnter(c, () => { if(!done && gen === net.gen && onAsk) onAsk(); }, why => {
        if(why) return fail(why);
        if(done || gen !== net.gen) return;
        done = true; netWire(c); cb('joined');
      });
      setTimeout(() => { if(!opened) fail('timeout'); }, 15000);
    });
    p.on('call', call => netAnswer(call));
    p.on('error', e => fail(e.type));   // peer-unavailable — такой комнаты нет
  }).catch(() => fail('error'));
}
// force — закрыть по-настоящему; без него в гостях (net.keep) только снимаем обработчики игры, а ниточка остаётся
function netClose(force){
  if(net.keep && !force){ net.on = {}; net.onLost = net.onBack = null; return; }
  net.keep = false;
  net.gen++;
  clearInterval(net.hb); net.hb = null;
  netMicOff(true);
  try{ if(net.conn) net.conn.close(); }catch(e){}
  if(!(typeof doorTakeBack === 'function' && doorTakeBack(net.peer))) try{ if(net.peer) net.peer.destroy(); }catch(e){}   // 🚪 дверь (js/visit.js) забирает свой код обратно
  net.peer = net.conn = null; net.on = {}; net.lost = false; net.onLost = net.onBack = null;
  net.friend = ''; net.door = net.relay = net.palFam = false;
  netSat(false);
}
const netLive = () => !!(net.conn && net.conn.open && !net.lost);
// стучится то же устройство, что уже в комнате (перезагрузили страницу, а мы ещё не заметили обрыва) — пускаем вместо старой ниточки
const netSame = c => { const a = c && c.metadata, b = net.conn && net.conn.metadata; return !!(a && b && a.gid && a.gid === b.gid); };
// телефон уснул или переключились в другое приложение: вернулись — сразу стучимся снова, не ждём таймера
document.addEventListener('visibilitychange', () => {
  if(document.hidden || !net.conn) return;
  const p = net.peer; if(p && !p.destroyed && p.disconnected) try{ p.reconnect(); }catch(e){}
  if(net.lost) netRetry();
});

/* ---------- голос: 🎤 включает свой микрофон и звонит второму; второй слышит и может включить свой ---------- */
function netPlay(stream){
  if(!net.audio){ net.audio = document.createElement('audio'); net.audio.autoplay = true; net.audio.playsInline = true; document.body.appendChild(net.audio); }
  net.audio.srcObject = stream; net.audio.play().catch(() => {});
}
// через посредника голос тратит вчетверо больше самой игры — поэтому только когда обе стороны своя семья
const netVoiceOk = () => !net.relay || netFamily() && net.palFam;
function netVoiceSay(){ toast(L('Связь через посредника 🛰️ — голос тут выключен. Созвонитесь по телефону 📞', 'Connected via relay 🛰️ — voice is off here. Call each other on the phone 📞'), 4200); }
function netVoiceCheck(){
  if(netVoiceOk() || !(net.mic || net.call)) return;
  netMicOff(true);
  document.querySelectorAll('.co-mic.on').forEach(b => { b.classList.remove('on'); b.textContent = '🎤'; });
  netVoiceSay();
}
// у звонка своё соединение: может уйти через посредника, даже когда игра идёт напрямую
function netCallWire(call){
  call.on('stream', netPlay);
  setTimeout(() => { if(net.call === call) netRelayOf(call.peerConnection, on => { if(!on || net.call !== call) return; net.relay = true; netSat(true); netVoiceCheck(); }); }, 4000);
}
function netDial(){ net.call = net.peer.call(net.conn.peer, net.mic); netCallWire(net.call); }
function netAnswer(call){
  if(!net.conn || call.peer !== net.conn.peer || !netVoiceOk()){ try{ call.close(); }catch(e){} return; }   // чужих и лишний голос не слушаем
  if(net.call && net.call !== call) try{ net.call.close(); }catch(e){}
  net.call = call;
  call.answer(net.mic || undefined);   // без своего микрофона — только слушаем
  netCallWire(call);
}
// true — включён, false — не разрешили, null — тут голос выключен (объяснение уже показано)
async function netMicOn(){
  if(net.mic) return true;
  if(!netVoiceOk()){ netVoiceSay(); return null; }
  try{ net.mic = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true, noiseSuppression:true, autoGainControl:true}}); }
  catch(e){ return false; }
  if(net.peer && net.conn){
    if(net.call) try{ net.call.close(); }catch(e){}
    netDial();
  }
  return true;
}
function netMicOff(all){
  if(net.mic){ net.mic.getTracks().forEach(t => t.stop()); net.mic = null; }
  if(all){
    if(net.call) try{ net.call.close(); }catch(e){}
    net.call = null;
    if(net.audio){ net.audio.srcObject = null; net.audio.remove(); net.audio = null; }
  }
}

// 📤 ссылка-приглашение: …/?room=КОД&g=игра — напарник нажимает в WhatsApp и сразу входит в комнату (js/coop.js, coopFromLink)
function netInviteUrl(code, g, room){
  const u = new URL(location.href); u.search = ''; u.hash = '';
  u.searchParams.set('room', code); if(room) u.searchParams.set('r', '1');   // r — комната, а не постоянная 🚪 дверь g = g || (typeof coGame === 'string' ? coGame : ''); if(g) u.searchParams.set('g', g);
  return u.href;
}
// g и text — своя игра и свои слова (🚪 «дверь для папы» в js/visit.js зовёт в гости)
async function netShare(code, g, text){
  const url = netInviteUrl(code, g, !text); text = text || L(`Поиграем вместе? 🦭 Комната ${netCodeText(code)} — нажми на ссылку:`, `Let's play together! 🦭 Room ${netCodeText(code)} — tap the link:`);
  try{ if(navigator.share){ await navigator.share({title:L('Тюлений остров', 'Seal World'), text, url}); return; } }catch(e){ if(e && e.name === 'AbortError') return; }
  try{ await navigator.clipboard.writeText(`${text} ${url}`); toast(L('Ссылка скопирована — вставь её в WhatsApp 📋', 'Link copied — paste it into WhatsApp 📋'), 3200); }
  catch(e){ prompt(L('Скопируй ссылку:', 'Copy the link:'), url); }
}

// мелкая подпись с причиной — папе, чтобы понять, что сломалось
const netWhy = why => why ? `<br><small class="net-why">(${String(why).replace(/[^\w-]/g, '')}${netNoPass ? ', ' + netNoPass.replace(/[^\w-]/g, '') : ''})</small>` : '';

/* ---------- экран «Играем вместе»: создать комнату или войти по коду ----------
   Возвращает 'ok' (соединились), или null (передумали). only — 'host' | 'join': сразу создать комнату или ввести код (без выбора). */
async function netLobby(only){
  const direct = !!only;
  mgOpen('');
  const panel = mgNode('div', 'mg-panel net-lobby', `
    <p class="ttl display">${L('Играем по сети 🌐', 'Play online 🌐')}</p>
    <p class="got">${L('Один создаёт комнату, второй вводит её код из пяти картинок.', 'One of you makes a room, the other types in its code of five pictures.')}</p>
    ${save.story ? `<p class="got small-note">📖 ${L(`Играете по истории? Комнату создаёт тот, у кого больше глав: играем в его мире (у тебя открыто глав: ${save.story.open} из 8)`, `Playing the story? The one with more chapters makes the room: you play in their world (you have ${save.story.open} of 8 chapters open)`)}</p>` : ''}
    <div class="row col"><button class="btn" data-k="host">${L('Создать комнату', 'Make a room')}</button>
    <button class="btn ghost" data-k="join">${L('У меня есть код', 'I have a code')}</button></div>
    <button class="btn ghost small" data-k="no">${L('Назад', 'Back')}</button>`);
  const pick = () => new Promise(r => panel.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => { sfx.tap(); r(b.dataset.k); }; }));
  const set = html => { panel.innerHTML = html; };
  for(;;){
    const k = only || await pick(); only = null;
    if(k === 'no'){ netClose(true); mgClose(); return null; }
    if(k === 'host'){
      set(`<p class="ttl display">${L('Комната', 'Room')}</p><p class="net-code" aria-live="polite">…</p>
        <p class="got net-say">${L('Подключаемся…', 'Connecting…')}</p>
        <div class="row net-ask" style="display:none"><button class="btn" data-k="yes">${L('Пустить!', 'Let them in!')}</button><button class="btn ghost" data-k="nope">${L('Не пускать', 'No')}</button></div>
        <button class="btn net-share" data-k="share" hidden>📤 ${L('Позвать ссылкой', 'Invite with a link')}</button>
        <button class="btn ghost small" data-k="no">${L('Назад', 'Back')}</button>`);
      const ok = await new Promise(r => {
        const ask = panel.querySelector('.net-ask'), say = panel.querySelector('.net-say');
        netHost((st, v) => {
          ask.style.display = st === 'ask' ? '' : 'none';
          if(st === 'ask'){ sfx.good(); say.textContent = L(`Стучится ${v.name || 'Доктор'}. Пустить?`, `${v.name || 'Doctor'} is knocking. Let them in?`);
            panel.querySelector('[data-k="yes"]').onclick = () => { sfx.tap(); v.yes(); };
            panel.querySelector('[data-k="nope"]').onclick = () => { sfx.tap(); v.no(); };
          }
          if(st === 'old') say.textContent = netFailText('old');
          if(st === 'code'){
            panel.querySelector('.net-code').textContent = netCodeText(v); sfx.good();
            panel.querySelector('.net-say').textContent = L('Скажи этот код напарнику или отправь ссылку — и ждём ✨', 'Tell this code to your partner or send a link — and wait ✨');
            const sb = panel.querySelector('[data-k="share"]'); sb.hidden = false; sb.onclick = () => { sfx.tap(); netShare(v); };
          }
          if(st === 'joined') r(true);
          if(st === 'fail') say.innerHTML = netFailText(v);
        });
        panel.querySelector('[data-k="no"]').onclick = () => { sfx.tap(); r(false); };
      });
      if(ok){ mgClose(); return 'ok'; }
      netClose(true); mgClose(); return direct ? null : netLobby();
    }
    if(k === 'join'){
      let code = '';
      set(`<p class="ttl display">${L('Введи код', 'Enter the code')}</p><p class="net-code">${'<i>?</i>'.repeat(NET_CODE_LEN)}</p>
        <div class="net-emo">${NET_EMO.map((e, i) => `<button data-e="${i}" aria-label="${e}">${e}</button>`).join('')}</div>
        <p class="got net-say">${L('Картинок пять. Если у напарника только три — пусть обновит игру 🔄', 'There are five pictures. If your partner sees only three, they need to update the game 🔄')}</p>
        <div class="row"><button class="btn ghost small" data-k="back">⌫</button><button class="btn ghost small" data-k="no">${L('Назад', 'Back')}</button></div>`);
      const show = () => { panel.querySelector('.net-code').innerHTML = Array.from({length:NET_CODE_LEN}, (_, i) => i).map(i => code[i] !== undefined ? NET_EMO[+code[i]] : '<i>?</i>').join(''); };
      const res = await new Promise(r => {
        const go = () => {
          panel.querySelector('.net-say').textContent = L('Стучимся в комнату…', 'Knocking on the room…');
          netJoin(code, (st, why) => {
            if(st === 'joined') return r(true);
            panel.querySelector('.net-say').innerHTML = why === 'peer-unavailable' ? L('Такой комнаты нет. Проверь картинки!', 'There is no such room. Check the pictures!') : netFailText(why);
            sfx.bad(); code = ''; show();
          }, () => { panel.querySelector('.net-say').textContent = L('Тук-тук! Ждём, когда пустят… 🚪', 'Knock knock! Waiting to be let in… 🚪'); });
        };
        panel.querySelectorAll('[data-e]').forEach(b => b.onclick = () => { if(code.length >= NET_CODE_LEN) return; sfx.tap(); code += b.dataset.e; show(); if(code.length === NET_CODE_LEN) go(); });
        panel.querySelector('[data-k="back"]').onclick = () => { sfx.tap(); code = code.slice(0, -1); show(); };
        panel.querySelector('[data-k="no"]').onclick = () => { sfx.tap(); r(false); };
      });
      if(res){ sfx.good(); mgClose(); return 'ok'; }
      netClose(true); mgClose(); return direct ? null : netLobby();
    }
  }
}

/* ---------- ⚙️ семейный код: папа вводит один раз на обоих устройствах (sh.family), проверяет Worker ---------- */
(function familyWire(){
  const blk = $('#familyBlock'); if(!blk) return;
  const inp = $('#familyIn'), btn = $('#btnFamily'), note = $('#familyNote');
  const render = msg => {
    const on = netFamily();
    blk.hidden = !netAvail(); inp.hidden = on; inp.value = '';
    btn.textContent = on ? L('Убрать код', 'Remove the code') : L('Проверить и сохранить', 'Check and save');
    note.textContent = msg || (on ? L('✓ Семейный код есть: голос работает и через посредника 🛰️', '✓ Family code saved: voice works through the relay 🛰️ too')
      : L('Для своей семьи: один и тот же код на обоих устройствах — и голос будет даже через посредника 🛰️.', 'For your own family: the same code on both devices keeps voice on even through the relay 🛰️.'));
  };
  btn.addEventListener('click', async () => {
    sfx.tap(); netPassNow = null; netPassTried = 0;
    if(netFamily()){ store.set('sh.family', ''); return render(); }
    const code = inp.value.trim(); if(!code) return;
    btn.disabled = true;
    let msg = L('Не получилось проверить. Попробуй ещё раз позже.', 'Could not check it. Try again later.');
    try{
      const r = await netPost('/family', {code}), j = await r.json();
      if(r.ok && j.family){ store.set('sh.family', code); msg = ''; }
      else if(r.ok) msg = L('Код не подошёл. Проверь буквы.', 'That code does not match. Check the letters.');
    }catch(e){}
    btn.disabled = false; render(msg);
  });
  for(const id of ['#btnSettings', '#btnIntroSet']) if($(id)) $(id).addEventListener('click', () => render());
  render();
})();
