#!/usr/bin/env node
/* Переезд на seal.simexio.com: оба адреса подставляются перехватом запросов (в интернет ничего не уходит),
   сохранения — выдуманные. Запуск: node tools/move.js [--only=full,again,...]. Снимки — в tools/out/. */
const fs = require('fs'), path = require('path'), cp = require('child_process');
process.env.PW_EXPERIMENTAL_SERVICE_WORKER_NETWORK_EVENTS = '1';   // чтобы перехватывать и запросы service worker'а
const { ROOT, findPlaywright, launch } = require('./lib');

const NEW = 'https://seal.simexio.com', OLD = 'https://stanislavsidorovich.github.io', OLD_GAME = OLD + '/SealHospital/';
const OUT = path.join(ROOT, 'tools', 'out');
const ONLY = (process.argv.find(a => a.startsWith('--only=')) || '').slice(7).split(',').filter(Boolean);
const TYPES = { '.html':'text/html; charset=utf-8', '.js':'text/javascript; charset=utf-8', '.css':'text/css', '.json':'application/json', '.png':'image/png' };

let failed = 0;
const ok = (cond, name, extra) => { console.log(`${cond ? '✓' : '✗'} ${name}${cond || extra === undefined ? '' : ' — ' + JSON.stringify(extra).slice(0, 600)}`); if(!cond) failed++; };
const eq = (a, b) => { const s = v => Array.isArray(v) ? '[' + v.map(s) + ']' : v && typeof v === 'object' ? '{' + Object.keys(v).sort().map(k => k + ':' + s(v[k])) + '}' : JSON.stringify(v); return s(a) === s(b); };

const PHOTO = 'data:image/jpeg;base64,/9j/4AAQSkZJRgABAQAAAQABAAD/2wBDAP//////////////////////////////////////////////////////////////////////////////////////wAALCAABAAEBAREA/8QAFAABAAAAAAAAAAAAAAAAAAAAA//EABQQAQAAAAAAAAAAAAAAAAAAAAD/2gAIAQEAAD8AN//Z';
// выдуманная семья: два игрока, все виды ключей
const FAMILY = {
  'sh.players': [{id:'p1', name:'Тестя'}, {id:'p2', name:'Проба'}],
  'sh.player': 'p2',
  'sh.save': {version:2, who:{name:'Тестя', g:'f', asked:true}, progress:12, shifts:4, shells:321, fish:2, owned:['hat'], decor:[], free:false,
    pet:{name:"Бу'ся", f:true, coat:'snow', stage:2, xp:40, played:true}, album:[{name:'Моти', img:PHOTO, d:1700000000000}, {name:'Буся', img:PHOTO, d:1700000100000, pet:true, stage:1, cap:'Знакомство «ура»'}],
    lv:{my:[{name:'Горка', ic:'🧱', p:[['g', 0, 1, 0]], ok:true, bt:12.3, bs:2}], got:[], n:1, day:{d:'x', n:1}}},
  'sh.save.p2': {version:2, who:{name:'Проба', g:'m', asked:true}, progress:3, shells:45, album:[]},
  'sh.lang': 'ru', 'sh.gid': 'abc123def456', 'sh.door': {p1:{on:true, code:'01234'}}, 'sh.family': 'test-family-code',
  'sh.icename': 'Тестя', 'sh.bg.memo.size': '12', 'sh.sndvotes': {a:1}
};
const RAW = ['sh.lang', 'sh.icename', 'sh.bg.memo.size'];
const pack = f => Object.fromEntries(Object.entries(f).map(([k, v]) => [k, RAW.includes(k) ? v : JSON.stringify(v)]));
const moveHash = f => '#move=' + encodeURIComponent(JSON.stringify({ v:1, k:pack(f) }));

async function route(ctx, opts){
  await ctx.route('**/*', r => {
    const u = new URL(r.request().url());
    if(u.hostname === 'math.simexio.com') return r.fulfill({ contentType:'text/html', body:'<!doctype html><title>math</title>' });
    const old = u.origin === OLD, neu = u.origin === NEW;
    if(!old && !neu) return r.abort();   // шрифты и прочее наружу не выпускаем
    let p = decodeURIComponent(u.pathname);
    if(old){ if(!p.startsWith('/SealHospital/')) return r.fulfill({ contentType:'text/html', body:'<!doctype html><title>другое приложение</title>' }); p = p.slice('/SealHospital'.length); }
    if(p === '/') p = '/index.html';
    if(opts.onlyMove && p.startsWith('/js/') && p !== '/js/move.js') return r.fulfill({ contentType:TYPES['.js'], body:'' });
    if(opts.onlyMove && p.startsWith('/vendor/')) return r.fulfill({ contentType:TYPES['.js'], body:'' });
    const f = path.join(ROOT, p);
    if(!f.startsWith(ROOT) || !fs.existsSync(f) || fs.statSync(f).isDirectory()) return r.fulfill({ status:404, contentType:'text/plain', body:'404' });
    return r.fulfill({ status:200, contentType:TYPES[path.extname(f)] || 'application/octet-stream', body:fs.readFileSync(f) });
  });
}

async function open(browser, { onlyMove = false, viewport = {width:360, height:640}, sw = 'block' } = {}){
  const ctx = await browser.newContext({ viewport, serviceWorkers:sw });
  const opts = { onlyMove };
  await route(ctx, opts);
  const page = await ctx.newPage(), errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 160)));
  return { ctx, page, errors, opts };
}
// положить ключи на адрес, не запуская игру
async function seed(page, origin, data){
  await page.goto(origin + (origin === OLD ? '/blank/' : '/blank.txt'));
  await page.evaluate(d => { localStorage.clear(); for(const [k, v] of Object.entries(d)) localStorage.setItem(k, v); }, data);
}
const dump = page => page.evaluate(() => Object.fromEntries(Object.keys(localStorage).map(k => [k, localStorage.getItem(k)])));
const parsed = d => Object.fromEntries(Object.entries(d).map(([k, v]) => { if(RAW.includes(k)) return [k, v]; try{ return [k, JSON.parse(v)]; }catch(e){ return [k, v]; } }));
const settle = page => page.waitForTimeout(900);
const gameUp = page => page.waitForFunction(() => typeof save === 'object' && !!document.getElementById('intro'), null, {timeout:30000});
const arrive = async (page, hash, { referer, query = '' } = {}) => { await page.goto('about:blank'); await page.goto(NEW + '/' + query + hash, { referer, waitUntil:'commit' }); await page.waitForFunction(() => document.getElementById('moveCard') || typeof save === 'object' || document.readyState === 'complete'); await settle(page); };
const card = page => page.evaluate(() => { const c = document.getElementById('moveCard'); return c ? c.innerText : ''; });
const press = async (page, txt) => { await page.locator('#moveCard button', { hasText:txt }).first().click(); await settle(page); };

const TESTS = {
  // приём: все ключи доехали без изменений (игровые скрипты заглушены — видно только работу move.js)
  async keys(browser){
    const t = await open(browser, { onlyMove:true });
    await arrive(t.page, moveHash(FAMILY), { referer:OLD + '/' });
    const got = parsed(await dump(t.page)), moved = got['sh.moved']; delete got['sh.moved'];
    const diff = [...new Set([...Object.keys(FAMILY), ...Object.keys(got)])].filter(k => !eq(FAMILY[k], got[k]));
    ok(!diff.length && Array.isArray(moved), 'все ключи до и после совпали (' + Object.keys(FAMILY).length + ')', diff.map(k => [k, got[k]]));
    ok(await t.page.evaluate(() => location.hash) === '', 'фрагмент убран из адреса');
    await t.ctx.close();
  },
  async again(browser){
    const t = await open(browser);
    await arrive(t.page, moveHash(FAMILY), { referer:OLD + '/' }); await gameUp(t.page);
    const one = await t.page.evaluate(() => ({ list:PLAYERS.list.length, cur:PLAYERS.cur, pet:save.who.name, shells:save.shells }));
    ok(one.list === 2 && one.cur === 'p2' && one.pet === 'Проба', 'игра открылась с двумя игроками, играет тот же', one);
    await arrive(t.page, moveHash(FAMILY), { referer:OLD + '/' }); await gameUp(t.page);
    ok(await t.page.evaluate(() => PLAYERS.list.length) === 2, 'повторный приход не делает копий');
    await t.page.evaluate(() => { save.shells += 7; persist(); });
    await arrive(t.page, moveHash(FAMILY), {}); await gameUp(t.page);
    ok(!(await card(t.page)) && await t.page.evaluate(() => PLAYERS.list.length) === 2 && await t.page.evaluate(() => save.shells) === 52, 'повтор после новой игры на новом адресе: ничего не спрашивает и не затирает');
    ok(!t.errors.length, 'ошибок на странице нет', t.errors);
    await t.ctx.close();
  },
  async busy(browser){
    const t = await open(browser);
    const mine = { version:2, who:{name:'Уже', g:'f', asked:true}, progress:50, shells:999 };
    await seed(t.page, NEW, { 'sh.save':JSON.stringify(mine), 'sh.players':JSON.stringify([{id:'p1', name:'Уже'}]), 'sh.player':'"p1"', 'sh.lang':'en' });
    await arrive(t.page, moveHash(FAMILY), { referer:OLD + '/' }); await gameUp(t.page);
    const r = await t.page.evaluate(() => ({ names:PLAYERS.list.map(p => p.name), p1:JSON.parse(localStorage['sh.save']), lang:localStorage['sh.lang'], cur:save.who.name, door:JSON.parse(localStorage['sh.door']) }));
    ok(r.p1.shells === 999 && r.p1.progress === 50, 'имевшееся сохранение не тронуто', r.p1);
    ok(r.names.length === 3 && r.cur === 'Проба', 'приехавшие добавлены отдельными игроками', r.names);
    ok(r.lang === 'en', 'настройка языка здесь сильнее приехавшей');
    ok(Object.keys(r.door)[0] !== 'p1' && r.door[Object.keys(r.door)[0]].code === '01234', 'дверь переехала за своим игроком', r.door);
    await t.ctx.close();
  },
  // пустой referrer: спросить; «нет» — ничего не меняет, «да» — переносит, дверь закрыта
  async ask(browser){
    const t = await open(browser);
    await arrive(t.page, moveHash(FAMILY), { query:'?lang=ru' });
    ok(/Перенести игру сюда/.test(await card(t.page)), 'без referrer спрашивает');
    ok(!(await dump(t.page))['sh.save'], 'до ответа ничего не записано и игра не запущена');
    await press(t.page, 'Нет'); await gameUp(t.page);
    ok(await t.page.evaluate(() => PLAYERS.list.length === 1 && !save.shells && !location.hash && location.search === '?lang=ru'), '«Нет»: игра пустая, параметры на месте');
    await arrive(t.page, moveHash(FAMILY), {}); await press(t.page, 'Да'); await gameUp(t.page);
    ok(await t.page.evaluate(() => PLAYERS.list.length === 2 && JSON.parse(localStorage['sh.save']).shells === 321 && JSON.parse(localStorage['sh.door']).p1.on === false), '«Да»: перенесено, дверь выключена');
    await arrive(t.page, moveHash(FAMILY), { referer:'https://example.com/' });
    ok(!(await card(t.page)), 'то же самое с чужого сайта — не спрашивает (нового нет)');
    await t.ctx.close();
  },
  // вкладка, открытая до переноса, не затирает приехавшее
  async stale(browser){
    const t = await open(browser);
    await t.page.goto(NEW + '/'); await gameUp(t.page);
    const two = await t.ctx.newPage();
    await two.goto(NEW + '/' + moveHash(FAMILY), { referer:OLD + '/' }); await gameUp(two);
    await t.page.evaluate(() => persist()); await settle(t.page);
    await t.page.close(); await settle(two);
    const d = await dump(two);
    ok(JSON.parse(d['sh.save']).shells === 321 && JSON.parse(d['sh.players']).length === 2, 'старая вкладка не записала пустое поверх');
    await t.ctx.close();
  },
  async broken(browser){
    for(const [name, hash] of [['обрезанная ссылка', moveHash(FAMILY).slice(0, 300)], ['не JSON', '#move=%%%'], ['не та версия', '#move=' + encodeURIComponent('{"v":9,"k":{}}')], ['слишком длинная', '#move=' + 'a'.repeat(1100000)]]){
      const t = await open(browser);
      await seed(t.page, NEW, { 'sh.save':JSON.stringify(FAMILY['sh.save.p2']) });
      await arrive(t.page, hash, { referer:OLD + '/' });
      ok(/Не получилось/.test(await card(t.page)) && JSON.parse((await dump(t.page))['sh.save']).shells === 45, name + ': сообщает и ничего не трогает');
      await press(t.page, 'Играть'); await gameUp(t.page);
      ok(!t.errors.length, name + ': игра запускается', t.errors);
      await t.ctx.close();
    }
  },
  async evil(browser){
    const X = '"><img src=x onerror="window.__x=1">';
    const poison = v => typeof v === 'string' ? (v.startsWith('data:') ? X : X + v) : Array.isArray(v) ? v.map(poison) : v && typeof v === 'object' ? Object.fromEntries(Object.entries(v).map(([k, x]) => [k, poison(x)])) : v;
    const bad = { ...FAMILY,
      'sh.save': { ...poison(FAMILY['sh.save']), version:2, owned:[X, 'constructor'], mail:{got:[{id:X, t:1}], d:X}, coop:{ice:{got:[X]}}, st:{t:100, g:{[X]:[99, 1, X]}}, story:{open:8, fin:{n:1, g:[X, X]}},
        lv:{my:[{name:X, ic:X, p:[['g', 0, 0, 0]], ok:true}], got:[{name:X, ic:X, from:X, p:[['g', 0, 0, 0]], nw:true}]}, album:[{name:X, img:'x" onerror="window.__x=1', d:1}, {name:X, img:PHOTO, d:1, cap:X, pet:true}] },
      'sh.save.p2': { version:2, who:{name:X, asked:true}, progress:'много', pet:'x', album:{}, lv:5, __proto__x:1 },
      'sh.players': [{id:'p1', name:X}, {id:'p2', name:X}, {id:X, name:X}], 'sh.icename':X, 'sh.door':{p1:{on:true, code:X}}, 'sh.gid':X, 'sh.lang':X, 'sh.bg.memo.size':X,
      'sh.evil':X, 'other':X };
    const t = await open(browser);
    await arrive(t.page, moveHash(bad), { referer:OLD + '/' }); await gameUp(t.page);
    const d = await dump(t.page);
    ok(!d['sh.evil'] && !d.other && d['sh.lang'] !== X && !d['sh.gid']?.includes('img'), 'чужие ключи и неверные значения не записаны');
    ok(!/[<>]|\\"></.test(Object.entries(d).filter(([k]) => /save|players|icename/.test(k)).map(x => x[1]).join()), 'в строках не осталось разметки');
    ok(JSON.parse(d['sh.save']).album.length === 1, 'фото не из data:image выброшены');
    await t.page.evaluate(async () => {
      const w = ms => new Promise(r => setTimeout(r, ms)), step = async f => { try{ f(); }catch(e){ setTimeout(() => { throw e; }); } await w(250); };
      await step(() => openSettings()); await step(() => { $('#dadStats').open = true; renderStats(); }); await step(() => { $('#settings').hidden = true; openAlbum(); });
      await step(() => { $('#album').hidden = true; $('#btnShop').click(); }); await step(() => { $('#btnShopClose').click(); $('#btnMail').click(); });
      await step(() => { $('#mail').hidden = true; stOpen('today'); }); await step(() => stOpen('book')); await step(() => { $('#story').hidden = true; $('#intro').hidden = true; started = true; iceGame('rand'); });
      await step(() => { mgClose(); goPet(true); }); await w(2500); await step(() => { funPre = 'build'; petDo('fun'); }); await w(2500);
    });
    ok(await t.page.evaluate(() => !window.__x && !document.querySelector('img[src="x"]')), 'чужой код не сработал и в разметку не попал');
    ok(!t.errors.length, 'ошибок на экранах нет', t.errors);
    await t.ctx.close();
  },
  async empty(browser){
    const t = await open(browser);
    await arrive(t.page, moveHash({}), { referer:OLD + '/' }); await gameUp(t.page);
    ok(!(await card(t.page)) && await t.page.evaluate(() => !location.hash && PLAYERS.list.length === 1 && !save.who.asked), 'пустая посылка: обычная новая игра');
    await arrive(t.page, moveHash({ 'sh.lang':'en' }), {});
    ok(!(await card(t.page)), 'только настройки: не спрашивает');
    await t.ctx.close();
  },
  async params(browser){
    const t = await open(browser);
    await t.page.goto(NEW + '/'); await gameUp(t.page);
    const code = await t.page.evaluate(() => iceEnc([0, 1, 2, 3]));
    await t.page.evaluate(() => localStorage.clear()); await t.page.close(); t.page = await t.ctx.newPage(); t.page.on('pageerror', e => t.errors.push(e.message));
    await t.page.goto(NEW + '/blank.txt'); await t.page.evaluate(() => localStorage.clear());
    await arrive(t.page, moveHash(FAMILY), { referer:OLD + '/', query:`?ice=${code}&from=%D0%A2&lang=en` }); await gameUp(t.page);
    await t.page.waitForTimeout(2500);
    const st = await t.page.evaluate(() => ({ n:PLAYERS.list.length, lang:LANG, panel:!!document.querySelector('.mg-panel'), url:location.search + location.hash }));
    ok(st.n === 2 && st.lang === 'en' && st.panel, '?ice= и ?lang= пережили переезд', st);
    await arrive(t.page, '', { query:'?room=01234&g=ping' }); await gameUp(t.page);
    ok(await t.page.evaluate(() => !location.search.includes('room')) && !t.errors.length, '?room= принят игрой', t.errors);
    await t.ctx.close();
  },
  async math(browser){
    for(const [w, h] of [[360, 640], [1280, 800]]){
      const t = await open(browser, { viewport:{width:w, height:h} });
      const kept = { 'sausage-profiles-v1':JSON.stringify([{id:'m1', name:'Счёт', state:{solved:5}}]), 'sausage-app-lang':'ru' };
      await seed(t.page, NEW, kept);
      await arrive(t.page, '', { query:'?room=01234' });
      ok(/Математика[\s\S]*Arctic[\s\S]*Тюлений остров[\s\S]*Seal World/.test(await card(t.page)), `${w}×${h}: экран выбора, оба языка`);
      ok(await t.page.evaluate(() => [...document.querySelectorAll('#moveCard button')].every(b => { const r = b.getBoundingClientRect(); return r.height >= 72 && r.bottom <= innerHeight && r.right <= innerWidth; })), `${w}×${h}: кнопки крупные и на экране`);
      fs.mkdirSync(OUT, { recursive:true });
      await t.page.screenshot({ path:path.join(OUT, `choose-${w}x${h}.png`) });
      if(w === 360){
        await press(t.page, 'Математика'); await t.page.waitForURL(/math\.simexio\.com/);
        const u = new URL(t.page.url()), sent = JSON.parse(decodeURIComponent(u.hash.slice(6)));
        ok(sent.v === 1 && eq(sent.k, kept) && !u.search, 'математика уезжает в формате seal-redirect, без параметров острова', t.page.url().slice(0, 200));
        await arrive(t.page, '', { query:'?room=01234' });
      }
      await press(t.page, 'Тюлений'); await gameUp(t.page);
      await arrive(t.page, ''); await gameUp(t.page);
      ok(!(await card(t.page)), `${w}×${h}: после выбора острова не спрашивает`);
      await t.page.evaluate(() => openSettings());
      ok(await t.page.locator('#btnMath').isVisible(), `${w}×${h}: в ⚙️ есть перенос математики`);
      await t.page.locator('#btnMath').click(); await settle(t.page);
      ok(/Математика/.test(await card(t.page)), `${w}×${h}: кнопка возвращает выбор`);
      await press(t.page, 'Тюлений'); await gameUp(t.page);
      ok(eq(Object.fromEntries(Object.entries(await dump(t.page)).filter(([k]) => k.startsWith('sausage-'))), kept) && !t.errors.length, `${w}×${h}: ключи sausage-… целы`, t.errors);
      await t.ctx.close();
    }
  },
  // со старого адреса на новый: настоящая игра играется на старом, потом переезжает
  async move(browser){
    const t = await open(browser);
    await t.ctx.unrouteAll(); await route(t.ctx, t.opts);
    // сохранения в том виде, в каком их пишет сама игра
    await seed(t.page, NEW, pack(FAMILY)); await t.page.goto(NEW + '/?test=1'); await gameUp(t.page);
    await t.page.evaluate(() => persist());
    const before = await dump(t.page); delete before['sh.doorLast']; delete before['sh.moved'];
    await t.ctx.close();
    const u = await open(browser);
    await seed(u.page, OLD, { ...before, 'sh.doorLast':'{"gid":"abc123def456","t":1}', 'other-app':'x' });
    const was = await dump(u.page);
    u.opts.onlyMove = true;   // на новом адресе работает только move.js: сравниваем ровно то, что приехало
    await u.page.goto(OLD_GAME + '?lang=ru&room=01234', { waitUntil:'commit' });
    await u.page.waitForURL(x => x.origin === NEW, { waitUntil:'commit' }); await u.page.waitForTimeout(1500);
    const after = await dump(u.page); delete after['sh.moved'];
    const a = parsed(before), b = parsed(after), diff = [...new Set([...Object.keys(a), ...Object.keys(b)])].filter(k => !eq(a[k], b[k]));
    ok(!diff.length, `со старого адреса на новый: все ключи совпали (${Object.keys(a).length})`, diff.map(k => [k, b[k]]));
    ok(new URL(u.page.url()).search === '?lang=ru&room=01234' && !new URL(u.page.url()).hash, 'параметры ссылки сохранены, фрагмента нет', u.page.url().slice(0, 200));
    await u.page.goto(OLD + '/blank/');
    ok(eq(await dump(u.page), was), 'на старом адресе ничего не записано и не удалено');
    u.opts.onlyMove = false;
    await u.page.goto(OLD_GAME, { waitUntil:'commit' }); await u.page.waitForURL(x => x.origin === NEW, { waitUntil:'commit' }); await gameUp(u.page);
    ok(!(await card(u.page)) && await u.page.evaluate(() => PLAYERS.list.length === 2 && save.album.length >= 0 && !location.hash) && !u.errors.length, 'повторный заход по старой ссылке: те же два игрока', u.errors);
    await u.ctx.close();
  },
  // старый адрес сам по себе: игра не запускается, чужое не трогаем, большое сохранение не теряется
  async old(browser){
    const t = await open(browser);
    await t.ctx.route(NEW + '/**', r => r.fulfill({ contentType:'text/html', body:'<!doctype html><title>new</title>' }));
    await seed(t.page, OLD, {});
    await t.page.goto(OLD_GAME + '?ice=abcd', { waitUntil:'commit' }); await t.page.waitForURL(x => x.origin === NEW);
    ok(t.page.url() === NEW + '/?ice=abcd', 'пустое сохранение: просто переход, параметры на месте', t.page.url());
    const big = n => ({ version:2, who:{name:'Тестя', asked:true}, progress:1, album:Array.from({length:n}, (_, i) => ({name:'Моти', img:PHOTO + 'A'.repeat(30000), d:i, pet:i < 2})) });
    await seed(t.page, OLD, { 'sh.save':JSON.stringify(big(40)) });
    await t.page.goto(OLD_GAME, { waitUntil:'commit' }); await t.page.waitForFunction(() => document.getElementById('moveCard')); await settle(t.page);
    let url = await t.page.getAttribute('#moveCard button[data-url]', 'data-url'), sent = JSON.parse(JSON.parse(decodeURIComponent(url.split('#move=')[1])).k['sh.save']);
    ok(t.page.url() === OLD_GAME && url.length < 1100000 && sent.album.filter(e => e.pet).length === 2 && sent.album.length === 12 && /фото/.test(await card(t.page)), 'альбом не влезает: часть фото остаётся, об этом сказано, ждём нажатия', [url.length, sent.album.length]);
    const huge = { version:2, who:{name:'Тестя', asked:true}, progress:7, shells:11, lv:{got:['x'.repeat(1100000)]} };
    await seed(t.page, OLD, { 'sh.save':JSON.stringify(huge) });
    await t.page.goto(OLD_GAME, { waitUntil:'commit' }); await t.page.waitForFunction(() => document.querySelector('#moveCard textarea')); await settle(t.page);
    const code = await t.page.inputValue('#moveCard textarea');
    ok(t.page.url() === OLD_GAME && code.startsWith('SEAL1.') && !(await t.page.getAttribute('#moveCard button[data-url]', 'data-url')).includes('#'), 'совсем не влезает: код для ручного переноса');
    await t.ctx.unroute(NEW + '/**'); await arrive(t.page, ''); await gameUp(t.page);
    ok(await t.page.evaluate(c => { const d = readCode(c); return !!d && d.shells === 11 && d.progress === 7; }, code), 'игра на новом адресе читает этот код');
    // значок «На экран Домой» на iPhone: сами не уходим
    await t.ctx.addInitScript(() => Object.defineProperty(navigator, 'standalone', { value:true }));
    await seed(t.page, OLD, { 'sh.save':JSON.stringify(FAMILY['sh.save']) });
    await t.page.goto(OLD_GAME, { waitUntil:'commit' }); await t.page.waitForFunction(() => document.getElementById('moveCard')); await settle(t.page);
    ok(t.page.url() === OLD_GAME && await t.page.locator('#moveCard textarea').count() === 1, 'значок на iPhone/iPad: показывает код и ждёт');
    await t.ctx.close();
  },
  // на старом адресе стоял прежний service worker игры
  async swold(browser){
    const ctx = await browser.newContext({ serviceWorkers:'allow' }), opts = {};
    await route(ctx, opts);
    let before = true;
    const was = f => cp.execFileSync('git', ['show', '7ac5087:' + f], { cwd:ROOT, maxBuffer:1 << 26 });
    await ctx.route(OLD_GAME + '**', r => {
      if(!before) return r.fallback();
      let p = new URL(r.request().url()).pathname.slice('/SealHospital/'.length) || 'index.html';
      try{ return r.fulfill({ contentType:TYPES[path.extname(p)] || 'application/octet-stream', body:was(p) }); }catch(e){ return r.fulfill({ status:404, body:'' }); }
    });
    await ctx.route(NEW + '/**', r => r.fulfill({ contentType:'text/html', body:'<!doctype html><title>new</title>' }));
    const page = await ctx.newPage();
    await page.goto(OLD_GAME); await gameUp(page); await page.evaluate(() => navigator.serviceWorker.ready);
    await page.waitForFunction(() => caches.keys().then(k => k.includes('sh-v25')));
    await page.evaluate(async () => { await caches.open('other-app-v1'); persist(); });
    before = false;
    await page.goto(OLD_GAME, { waitUntil:'commit' }); await page.waitForURL(x => x.origin === NEW, { timeout:20000 });
    ok(true, 'прежний service worker: при заходе сразу переход на новый адрес');
    await page.goto(OLD + '/blank/'); await page.waitForTimeout(1500);
    const st = await page.evaluate(async () => ({ regs:(await navigator.serviceWorker.getRegistrations()).length, caches:await caches.keys(), save:!!localStorage['sh.save'] }));
    ok(st.regs === 0 && eq(st.caches, ['other-app-v1']) && st.save, 'воркер и кэш sh-v убраны, чужой кэш и сохранение целы', st);
    await ctx.close();
  },
  // на адресе стоял service worker математики: новый убирает её кэш и обновляет вкладку
  async oldsw(browser){
    const ctx = await browser.newContext({ serviceWorkers:'allow' });
    // перехват Playwright не видит запросы service worker'а, поэтому «адрес» здесь — локальный сервер
    const http = require('http'); let math = true;
    const srv = http.createServer((q, r) => {
      let p = q.url.split('?')[0]; if(p === '/') p = '/index.html';
      if(math){
        const body = p === '/sw.js' ? "self.addEventListener('install',e=>{self.skipWaiting();e.waitUntil(caches.open('sausage-seal-v9').then(c=>c.put('./',new Response('<title>math</title>OLD',{headers:{'content-type':'text/html'}}))))});self.addEventListener('activate',e=>e.waitUntil(clients.claim()));self.addEventListener('fetch',e=>{if(e.request.mode==='navigate')e.respondWith(caches.match('./'))})" : "<title>math</title><script>navigator.serviceWorker.register('sw.js')</script>";
        r.writeHead(200, { 'content-type':p === '/sw.js' ? TYPES['.js'] : TYPES['.html'] }); return r.end(body);
      }
      const f = path.join(ROOT, p);
      if(!fs.existsSync(f) || fs.statSync(f).isDirectory()){ r.writeHead(404); return r.end(); }
      r.writeHead(200, { 'content-type':TYPES[path.extname(f)] || 'application/octet-stream', 'cache-control':'no-store' }); r.end(fs.readFileSync(f));
    });
    await new Promise(res => srv.listen(0, '127.0.0.1', res));
    const url = `http://localhost:${srv.address().port}/`, page = await ctx.newPage();
    await page.goto(url); await page.evaluate(() => navigator.serviceWorker.ready); await page.reload();
    ok(await page.evaluate(() => document.title) === 'math', 'до переезда: старая игра из кэша');
    math = false;
    await page.evaluate(() => { localStorage.setItem('sausage-app-lang', 'ru'); });
    // на localhost по http игра сама воркер не регистрирует — браузер обновляет старый sw.js при заходе
    await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r => r.update()));
    await page.waitForFunction(() => !!document.getElementById('moveCard'), null, { timeout:20000 }).catch(() => {});
    ok(/Во что играем/.test(await card(page)), 'вкладка сама обновилась и показывает новую игру (выбор)');
    await page.waitForTimeout(1500);
    const names = await page.evaluate(() => caches.keys());
    ok(!names.some(n => n.startsWith('sausage-seal-')), 'кэш математики убран', names);
    let loads = 0; page.on('load', () => loads++); await page.waitForTimeout(2500);
    ok(loads === 0, 'обновление было один раз');
    await ctx.close(); srv.close();
  }
};

(async () => {
  const browser = await launch(findPlaywright());
  for(const [name, fn] of Object.entries(TESTS)){
    if(ONLY.length && !ONLY.includes(name)) continue;
    console.log('— ' + name);
    try{ await fn(browser); }catch(e){ ok(false, name + ': ' + e.message.split('\n').slice(0, 3).join(' | ')); }
  }
  await browser.close();
  console.log(failed ? `\nОШИБОК: ${failed}` : '\nПереезд: всё прошло ✓');
  process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
