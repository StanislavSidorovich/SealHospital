/* Переезд на https://seal.simexio.com. Подключается ПЕРВЫМ, в <head>: всё здесь происходит раньше,
   чем игра прочтёт сохранения.
   • Приём: #move=<encodeURIComponent({v:1, k:{ключ: текст}})> — все ключи sh.* со старого адреса.
     Ссылку может сделать кто угодно, поэтому берём только известные ключи, проверяем типы и размеры, в строках
     убираем < > " . Не затираем: если слот занят, приехавший добавляется отдельным игроком; то же самое
     второй раз не добавляется (отметки в sh.moved). Пришли не со старого адреса — сначала спрашиваем.
   • Раньше на этом адресе жила математика (ключи sausage-…): спрашиваем, куда идти, и даём увезти её на
     math.simexio.com в том же формате, что games/math/seal-redirect. Ключи sausage-… не удаляем.
   • Отдача: на старом адресе (stanislavsidorovich.github.io/SealHospital/) игра не запускается: собираем sh.*
     и уходим на новый. Там ничего не пишем и не удаляем; убираем только свой service worker и кэш sh-v….
   Пока на экране наша карточка, игры нет: остаток index.html превращается в скрытый текст (<plaintext>),
   ни один скрипт после этого не выполняется. После ответа — перезагрузка.
   На file://, в Claude Artifact и на других адресах файл ничего не делает. */
(() => {
  const OLD_ORIGIN = 'https://stanislavsidorovich.github.io';
  const HOSTS = ['seal.simexio.com', 'localhost', '127.0.0.1'];
  const PREFIX = '#move=', MAX_CHARS = 1000000, DONE_KEY = 'sh.moved', CHOICE_KEY = 'sh.mathchoice';
  const MATH_URL = 'https://math.simexio.com/';

  const get = k => { try{ return localStorage.getItem(k); }catch(e){ return null; } };
  const parse = t => { try{ return JSON.parse(t); }catch(e){ return undefined; } };
  const isObj = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const keys = () => { try{ return Object.keys(localStorage); }catch(e){ return []; } };

  /* Открытая раньше вкладка держит старый список игроков и при закрытии записала бы его поверх приехавших:
     data.js спрашивает это перед каждой записью, и такая вкладка вместо записи перезагружается. */
  let seen = get(DONE_KEY);
  window.movedSinceLoad = () => {
    if(get(DONE_KEY) === seen) return false;
    location.reload(); return true;
  };

  const oldHome = location.origin === OLD_ORIGIN && /^\/SealHospital(\/|$)/.test(location.pathname);
  if(!oldHome && !HOSTS.includes(location.hostname)) return;

  /* ---------------- что может приехать ---------------- */
  const SAVE_RE = /^sh\.save(\.p\d{1,3})?$/, BG_RE = /^sh\.bg\.[a-z0-9]{2,12}\.[a-z0-9]{1,12}$/i;
  const BAD_WORD = /^(__proto__|constructor|prototype|toString|valueOf|toJSON|hasOwnProperty)$/;
  const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,[A-Za-z0-9+/]+=*$/;
  const saveKeyOf = id => id === 'p1' ? 'sh.save' : 'sh.save.' + id;
  const text = (v, max = 500) => BAD_WORD.test(v) ? '' : v.slice(0, max).replace(/</g, '‹').replace(/>/g, '›').replace(/"/g, '”');
  function clean(v, depth = 0){
    if(v === null || typeof v === 'boolean') return v;
    if(typeof v === 'number') return Number.isFinite(v) ? v : undefined;
    if(typeof v === 'string') return text(v);
    if(depth > 8 || typeof v !== 'object') return undefined;
    if(Array.isArray(v)) return v.slice(0, 2000).map(x => { const c = clean(x, depth + 1); return c === undefined ? null : c; });
    const out = {};
    for(const k of Object.keys(v).slice(0, 1000)){
      if(BAD_WORD.test(k) || k.length > 60 || /[<>"'`&]/.test(k)) continue;
      const c = clean(v[k], depth + 1); if(c !== undefined) out[k] = c;
    }
    return out;
  }
  const cleanAlbum = a => (Array.isArray(a) ? a : []).slice(-60)
    .filter(e => isObj(e) && typeof e.img === 'string' && e.img.length < 300000 && PHOTO_RE.test(e.img) && typeof e.name === 'string')
    .map(e => ({...clean({...e, img:''}), img:e.img}));
  // тип каждого поля сохранения; не тот тип — поле выбрасываем, значение по умолчанию поставит sanitize() в data.js
  const TYPES = {album:'a', owned:'a', decor:'a', hol:'a', progress:'n', fish:'n', shells:'n', shifts:'n', muted:'b', music:'b', free:'b'};
  for(const k of ['who', 'pet', 'mail', 'home', 'adv', 'sea', 'nb', 'coop', 'dive', 'st', 'story', 'storm', 'sl', 'pt', 'bg', 'isl', 'sw', 'lv']) TYPES[k] = 'o';
  const fits = (t, v) => t === 'a' ? Array.isArray(v) : t === 'n' ? Number.isFinite(v) : t === 'b' ? typeof v === 'boolean' : v === null || isObj(v);
  function cleanSave(raw){
    if(typeof raw !== 'string') return null;
    const d = parse(raw);
    if(!isObj(d) || !Number.isInteger(d.version) || d.version < 1 || d.version > 20) return null;
    const album = cleanAlbum(d.album), out = clean({...d, album:[]});
    for(const k of Object.keys(out)) if(TYPES[k] && !fits(TYPES[k], out[k])) delete out[k];
    out.album = album;
    return out;
  }
  // есть ли в сохранении что терять: имя уже выбрано или что-то сделано
  const hasData = s => !!(s && (s.who && s.who.asked || s.progress || s.shifts || s.pet || s.shells || s.fish ||
    s.owned && s.owned.length || s.album && s.album.length || s.mail && s.mail.got && s.mail.got.length));
  const stable = v => Array.isArray(v) ? '[' + v.map(stable).join() + ']'
    : isObj(v) ? '{' + Object.keys(v).sort().map(k => JSON.stringify(k) + ':' + stable(v[k])).join() + '}' : JSON.stringify(v);
  const canon = s => stable({...s, album:undefined, version:0});   // одно и то же сохранение, с фото или без
  const stamp = s => { const t = canon(s); let h = 5381; for(let i = 0; i < t.length; i++) h = (h*33 + t.charCodeAt(i)) >>> 0; return t.length + ':' + h; };

  // Остальные ключи: вернуть то, что можно записать (строку), или undefined.
  const jsonAs = (check, max = 20000) => raw => {
    if(raw.length > max) return undefined;
    const v = parse(raw), c = v === undefined ? undefined : check(v);
    return c === undefined ? undefined : JSON.stringify(c);
  };
  const OTHER = {
    'sh.lang':    r => r === 'ru' || r === 'en' ? r : undefined,
    'sh.icename': r => text(r, 16),
    'sh.family':  jsonAs(v => typeof v === 'string' && v.length <= 64 ? v : undefined, 500),   // только уходит на link.simexio.com, в разметку не попадает
    'sh.gid':     jsonAs(v => typeof v === 'string' && /^[a-z0-9]{8,16}$/.test(v) ? v : undefined, 100),
    'sh.album':   jsonAs(v => Array.isArray(v) ? cleanAlbum(v) : undefined, MAX_CHARS),
    'sh.progress':jsonAs(v => Number.isFinite(v) ? v : undefined, 30),
    'sh.muted':   jsonAs(v => typeof v === 'boolean' ? v : undefined, 10),
    'sh.sndvotes': jsonAs(v => isObj(v) ? clean(v) : undefined),
    'sh.tunevotes':jsonAs(v => isObj(v) ? clean(v) : undefined)
  };

  /* Что изменится на этом устройстве. Ничего не пишет: writes — пары [ключ, строка], added — приехавшие игроки. */
  function plan(k, trusted){
    const writes = [], added = [];
    const names = new Map(), oldList = parse(k['sh.players']);
    for(const p of Array.isArray(oldList) ? oldList.slice(0, 50) : [])
      if(isObj(p) && /^p\d{1,3}$/.test(p.id)) names.set(p.id, typeof p.name === 'string' ? text(p.name, 12) : '');
    for(const key of Object.keys(k)) if(SAVE_RE.test(key)){ const id = key.slice(8) || 'p1'; if(!names.has(id)) names.set(id, ''); }
    if(!names.has('p1') && ['sh.album', 'sh.progress', 'sh.muted'].some(x => x in k)) names.set('p1', '');

    const hereList = parse(get('sh.players'));
    const list = (Array.isArray(hereList) ? hereList : []).filter(p => isObj(p) && /^p\d{1,3}$/.test(p.id)).map(p => ({...p}));
    if(!list.length) list.push({id:'p1', name:''});
    const hereIds = new Set([...list.map(p => p.id), ...keys().filter(x => SAVE_RE.test(x)).map(x => x.slice(8) || 'p1')]);
    const hereSave = id => { const r = get(saveKeyOf(id)); return r === null ? null : parse(r); };
    // свободный слот: ничего нет или пустое сохранение; нечитаемое не трогаем
    const free = id => { if(get(saveKeyOf(id)) === null) return true; const s = hereSave(id); return isObj(s) && !hasData(s); };
    const before = parse(get(DONE_KEY)), done = Array.isArray(before) ? before : [], stamps = [];
    const map = new Map(), claimed = new Set();

    for(const [oldId, listName] of names){
      let save = cleanSave(k[saveKeyOf(oldId)]);
      if(!save && oldId === 'p1' && k[saveKeyOf(oldId)] === undefined){   // самые старые три ключа, ещё без sh.save
        const al = parse(k['sh.album']), pr = parse(k['sh.progress']);
        if(al || pr) save = {version:1, album:cleanAlbum(al), progress:Number.isFinite(pr) ? pr : 0, muted:parse(k['sh.muted']) === true};
      }
      if(!hasData(save)) continue;
      const mark = stamp(save), c = canon(save);
      const twin = [...hereIds].find(id => { const s = hereSave(id); return isObj(s) && canon(s) === c; });
      if(twin){ map.set(oldId, twin); if(!done.includes(mark)) stamps.push(mark); continue; }
      if(done.includes(mark)) continue;
      const open = id => !claimed.has(id) && free(id);
      let id = open(oldId) ? oldId : list.map(p => p.id).find(open);
      for(let n = 1; !id; n++) if(!hereIds.has('p' + n) && !claimed.has('p' + n)) id = 'p' + n;
      claimed.add(id); map.set(oldId, id); stamps.push(mark);
      const name = listName || (save.who && typeof save.who.name === 'string' ? save.who.name.slice(0, 12) : '');
      const entry = list.find(p => p.id === id);
      if(entry) entry.name = name; else list.push({id, name});
      writes.push([saveKeyOf(id), JSON.stringify(save)]);
      added.push({id, oldId, name, save});
    }

    if(added.length){
      writes.push(['sh.players', JSON.stringify(list)]);
      const cur = map.get(parse(k['sh.player']) || 'p1') || added[0].id;
      writes.push(['sh.player', JSON.stringify(cur)]);
    }
    for(const [key, raw] of Object.entries(k)){
      const check = OTHER[key] || (BG_RE.test(key) ? r => /^[\w-]{0,20}$/.test(r) ? r : undefined : null);
      const v = check && get(key) === null ? check(raw) : undefined;
      if(v !== undefined) writes.push([key, v]);
    }
    // 🚪 дверь — по игрокам. Пришли не со старого адреса — код сохраняем, но дверь оставляем закрытой.
    const door = parse(k['sh.door']), mine = parse(get('sh.door'));
    if(isObj(door)){
      const out = isObj(mine) ? {...mine} : {};
      let changed = false;
      for(const [oldId, c] of Object.entries(door)){
        const id = map.get(oldId);
        if(!id || out[id] || !isObj(c) || !/^[0-7]{5}$/.test(c.code)) continue;
        out[id] = {on:trusted && !!c.on, code:c.code}; changed = true;
      }
      if(changed) writes.push(['sh.door', JSON.stringify(out)]);
    }
    if(stamps.length) writes.push([DONE_KEY, JSON.stringify([...done, ...stamps].slice(-100))]);   // последней: не записалось раньше — в следующий раз попробуем снова
    return {writes, added};
  }
  function apply(p){
    try{ for(const [k, v] of p.writes) localStorage.setItem(k, v); }catch(e){ return false; }
    seen = get(DONE_KEY);
    return true;
  }

  /* ---------------- карточка вместо игры ---------------- */
  let box = null;
  const el = (tag, txt, css) => { const e = document.createElement(tag); if(txt) e.textContent = txt; if(css) e.style.cssText = css; box.appendChild(e); return e; };
  const BTN = 'display:block;box-sizing:border-box;width:100%;min-height:72px;margin:14px 0 0;padding:12px;font:800 22px/1.25 system-ui,sans-serif;color:#3B3A4A;border:2.5px solid #3B3A4A;border-radius:20px;box-shadow:0 4px 0 #3B3A4A;cursor:pointer;white-space:pre-line;';
  const button = (txt, onClick, color = '#FFFDF8') => { const b = el('button', txt, BTN + 'background:' + color); b.addEventListener('click', onClick); return b; };
  const title = t => el('h1', t, 'font-size:24px;margin:0 0 8px;white-space:pre-line');
  const note = t => el('p', t, 'margin:8px 0;white-space:pre-line');
  function screen(worker = true){
    document.write('<plaintext style="display:none">');   // игра дальше не запустится и ничего не запишет; не window.stop(): после него страница так и остаётся «не загруженной»
    document.body && document.body.remove();
    const body = document.createElement('body');
    body.style.cssText = 'margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;background:linear-gradient(#BDE5F4,#EAF7FB);color:#3B3A4A;font:17px/1.4 system-ui,sans-serif;text-align:center';
    document.documentElement.appendChild(body);
    box = document.createElement('main'); box.id = 'moveCard';
    box.style.cssText = 'box-sizing:border-box;width:100%;max-width:440px;padding:18px';
    body.appendChild(box);
    // новый service worker должен встать и здесь: он убирает офлайн-копию математики
    if(worker && 'serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) navigator.serviceWorker.register('sw.js').catch(() => {});
  }

  /* ---------------- отдача (только старый адрес) ---------------- */
  const NEW_URL = 'https://seal.simexio.com/';
  const STAYS = ['sh.doorLast', DONE_KEY, CHOICE_KEY];
  // photos: сколько фото пациентов оставить у каждого (фото своего малыша остаются, пока photos не 0)
  function packOld(photos){
    const k = {};
    for(const key of keys()){
      if(!key.startsWith('sh.') || STAYS.includes(key)) continue;
      let v = get(key);
      const s = photos !== Infinity && SAVE_RE.test(key) ? parse(v) : null;
      if(isObj(s) && Array.isArray(s.album)){
        let left = photos;
        s.album = photos ? s.album.slice().reverse().filter(e => e && e.pet || left-- > 0).reverse() : [];
        v = JSON.stringify(s);
      }
      if(v !== null && !(photos !== Infinity && key === 'sh.album')) k[key] = v;
    }
    return Object.keys(k).length ? PREFIX + encodeURIComponent(JSON.stringify({v:1, k})) : '';
  }
  // тот же «код сохранения», что в ⚙️ (makeCode в data.js; data.js здесь не грузится)
  function codeOf(save){
    const b = btoa(unescape(encodeURIComponent(JSON.stringify({...save, album:[]})))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
    let h = 5381; for(let i = 0; i < b.length; i++) h = ((h*33) ^ b.charCodeAt(i)) >>> 0;
    return `SEAL1.${h.toString(36)}.${b}`;
  }
  // убрать свой service worker и только его кэш: адрес github.io общий с другими приложениями автора
  function cleanUp(){
    const here = new URL('./', location.href).href;
    // прежний воркер ещё дописывает в кэш то, что запросила эта страница, — даём ей догрузиться
    return new Promise(r => addEventListener('load', () => setTimeout(r, 500))).then(async () => {
      if(navigator.serviceWorker && navigator.serviceWorker.getRegistrations)
        for(const r of await navigator.serviceWorker.getRegistrations()) if(r.scope === here) await r.unregister();
      if(window.caches) for(const n of await caches.keys()) if(/^sh-v\d+$/.test(n)) await caches.delete(n);
    }).catch(() => {});
  }
  function send(){
    let f = packOld(Infinity), cut = false;
    for(const photos of [10, 0]) if(f.length > MAX_CHARS){ f = packOld(photos); cut = true; }
    const big = f.length > MAX_CHARS;
    const url = NEW_URL + location.search + (big ? '' : f);
    // значок «На экран Домой» на iPhone/iPad хранит игру отдельно от Safari: переход может открыться там, где значок её не увидит
    const icon = navigator.standalone === true;
    screen(false);
    title('Остров переехал на seal.simexio.com\nSeal Island has moved');
    if(icon) note('Это значок на экране. Скопируй код, открой новый адрес в браузере и вставь код в ⚙️ → «Код сохранения».\nThis is a home screen icon. Copy the code, open the new address and paste it into ⚙️ → Save code.');
    else if(big) note('Игра слишком большая для ссылки. Скопируй код и вставь на новом адресе в ⚙️ → «Код сохранения» (второму игроку сначала «➕ Новый игрок»).\nThe game is too large for a link. Copy the code and paste it at the new address: ⚙️ → Save code.');
    else if(cut) note('Всё переедет, кроме части фото из альбома: они не помещаются и остаются здесь.\nEverything moves except some album photos: they do not fit and stay here.');
    else note('Забираем твою игру с собой…\nTaking your game along…');
    if(icon || big) for(const key of keys().filter(x => SAVE_RE.test(x)).sort()){
      const s = parse(get(key));
      if(isObj(s) && hasData(s)) manualBlock(`🦭 ${s.who && s.who.name || ''}`, codeOf(s));
    }
    button('Перейти / Go ▶', () => location.assign(url), '#DDF5EA').dataset.url = url;
    const waited = new Promise(r => setTimeout(r, 3000));
    Promise.race([cleanUp(), waited]).then(() => { if(!icon && !big && !cut) location.replace(url); });
  }

  /* ---------------- приём ---------------- */
  const clearHash = () => { try{ history.replaceState(null, '', location.pathname + location.search); }catch(e){} };
  function summary(a){
    const pet = a.save.pet && a.save.pet.name;
    return `🦭 ${a.name || 'Игрок / Player'}${pet ? ` · ${pet}` : ''} · вылечено / healed: ${a.save.progress || 0} · 🐚 ${a.save.shells || 0}`;
  }
  // true — на экране карточка, дальше ничего не делаем
  function receive(){
    if(!location.hash.startsWith(PREFIX)) return false;
    const raw = location.hash.slice(PREFIX.length);
    let data;
    try{ if(raw.length <= MAX_CHARS + 1000) data = JSON.parse(decodeURIComponent(raw)); }catch(e){}
    const broken = !isObj(data) || data.v !== 1 || !isObj(data.k);
    const trusted = document.referrer.startsWith(OLD_ORIGIN + '/');
    let p = null;
    if(!broken){
      const k = Object.fromEntries(Object.entries(data.k).filter(([, v]) => typeof v === 'string'));
      try{ p = plan(k, trusted); }catch(e){}
    }
    const done = () => { clearHash(); location.reload(); };
    if(!p){
      clearHash(); screen();
      title('Не получилось перенести игру\nThe saved game did not arrive');
      note('Ничего не пропало: всё осталось на старом адресе. Открой старую ссылку ещё раз.\nNothing is lost: it is still at the old address. Open the old link again.');
      button('Играть / Play', () => location.reload(), '#DDF5EA');
      return true;
    }
    const full = () => {
      title('Не хватило места\nNot enough room');
      note('Браузер не дал записать сохранение. На старом адресе всё цело.\nThe browser refused to store the game. It is still safe at the old address.');
    };
    if(trusted){
      if(apply(p)){ clearHash(); return false; }
      clearHash(); screen(); full(); button('Играть / Play', () => location.reload()); return true;
    }
    if(!p.added.length){ clearHash(); return false; }   // нового нет — спрашивать не о чем
    screen();
    title('Перенести игру сюда?\nMove this saved game here?');
    for(const a of p.added) note(summary(a));
    note('Соглашайся, только если это твоя игра. То, что уже есть здесь, останется.\nSay yes only if this is your game. What is already here stays.');
    button('✅ Да, перенести\nYes, move it', () => { if(apply(p)) done(); else { box.textContent = ''; full(); button('OK', done); } }, '#DDF5EA');
    button('Нет / No', done);
    return true;
  }

  /* ---------------- математика, которая жила здесь раньше ---------------- */
  const mathKeys = () => keys().filter(k => k.startsWith('sausage-') && k !== 'sausage-moved-v1');
  const ISLAND_PARAMS = ['room', 'g', 'r', 'ice', 'from', 'lv', 'n', 'i', 'math', 'test', 'holiday'];
  function mathFragment(damaged){
    const k = {};
    for(const key of mathKeys()) if(damaged || !key.startsWith('sausage-profiles-damaged')) k[key] = get(key);
    return PREFIX + encodeURIComponent(JSON.stringify({v:1, k}));
  }
  function toMath(){
    let f = mathFragment(true);
    if(f.length > MAX_CHARS + PREFIX.length) f = mathFragment(false);
    const q = new URLSearchParams(location.search); ISLAND_PARAMS.forEach(x => q.delete(x));
    const url = MATH_URL + (String(q) ? '?' + q : '');
    if(f.length <= MAX_CHARS + PREFIX.length) return location.assign(url + f);
    // не влезает в адрес: каждый игрок текстом для «Родителям → Импорт»
    box.textContent = '';
    title('Математика: перенести вручную\nMath: move by hand');
    note('В новой игре создай игрока, открой «Родителям», вставь блок и нажми «Импорт».\nIn the new game create a player, open Parents, paste a block and press Import.');
    const players = parse(get('sausage-profiles-v1'));
    for(const pl of Array.isArray(players) ? players : []){
      if(!pl || !pl.state) continue;
      manualBlock(String(pl.name || 'Player'), JSON.stringify({profile:{name:pl.name, emoji:pl.emoji}, state:pl.state}));
    }
    button('Открыть / Open math.simexio.com', () => location.assign(url));
  }
  function manualBlock(name, value){
    note(name);
    const a = el('textarea', '', 'box-sizing:border-box;width:100%;height:5em'); a.readOnly = true; a.value = value;
    button('Скопировать / Copy', () => { a.select(); try{ document.execCommand('copy'); }catch(e){} });
  }
  function choose(){
    const q = new URLSearchParams(location.search);
    if(!mathKeys().length || (get(CHOICE_KEY) && !q.has('math'))) return false;
    screen();
    title('Во что играем?\nWhat shall we play?');
    button('🧮 Математика\nArctic Math Rescue', toMath);
    button('🦭 Тюлений остров\nSeal Island', () => {
      try{ localStorage.setItem(CHOICE_KEY, 'island'); }catch(e){}
      if(q.has('math')){ q.delete('math'); location.replace(location.pathname + (String(q) ? '?' + q : '')); }
      else location.reload();
    }, '#DDF5EA');
    return true;
  }

  if(oldHome) return send();

  // ссылку переноса открыли в уже открытой вкладке — меняется только «хвост», нужна перезагрузка
  addEventListener('hashchange', () => { if(location.hash.startsWith(PREFIX)) location.reload(); });
  addEventListener('pageshow', () => window.movedSinceLoad());

  if(receive()) return;
  if(choose()) return;
  // после выбора острова путь к переносу математики остаётся в ⚙️
  addEventListener('DOMContentLoaded', () => {
    const block = document.getElementById('mathBlock');
    if(!block || !mathKeys().length) return;
    block.hidden = false;
    document.getElementById('btnMath').addEventListener('click', () => location.assign(location.pathname + '?math=1'));
  });
})();
