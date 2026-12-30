#!/usr/bin/env node
/* 🔑 Проверка комнаты по сети (js/net.js) по-настоящему — два headless Edge и сервер PeerJS (нужен интернет).
   Выдаватель пропусков (link.simexio.com) подменён: настоящий TURN без ключей не проверить.
   Что проверяет: одиночная игра не ходит наружу; код из 5 картинок; до «Пустить!» ничего не идёт; «Не пускать»;
   голос через посредника только у семьи; тихое переподключение долгой игры; старая и новая версии не висят молча.
   Запуск:  node tools/room.js */
const { findPlaywright, serve, launch } = require('./lib');
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? '✓' : '✗'} ${msg}`); if(!c) fails++; };
const FAMILY = 'semya-2026-tjulen';
(async () => {
  const pw = findPlaywright(), { srv, port } = await serve(), base = `http://localhost:${port}`;
  const browser = await launch(pw);
  const save = (name, g) => ({ version: 1, progress: 12, shifts: 6, shells: 300, who: { name, g, asked: true },
    pet: { name: 'Тюпа', f: true, coat: 'pink', stage: 3, played: true, finds: ['a'] }, story: { open: 4, fest: [], seen: 4, sa: false }, adv: { tips: ['ch1', 'isle'] } });
  let mode = 'ok';
  const mk = async (s, tag) => {
    const ctx = await browser.newContext({ viewport: { width: 375, height: 812 }, hasTouch: true, serviceWorkers: 'block' });
    await ctx.addInitScript(s => { try{ localStorage.setItem('sh.save', JSON.stringify(s)); }catch(e){} }, s);
    const asked = [];
    await ctx.route('https://link.simexio.com/**', route => {
      const url = route.request().url(), body = JSON.parse(route.request().postData() || '{}');
      asked.push({ path: new URL(url).pathname, code: body.code });
      const headers = { 'access-control-allow-origin': base };
      if(url.endsWith('/family')) return route.fulfill({ status: 200, headers, json: { family: body.code === FAMILY } });
      if(mode === 'limit') return route.fulfill({ status: 503, headers, json: { why: 'limit' } });
      return route.fulfill({ status: 200, headers, json: { iceServers: [{ urls: ['stun:stun.cloudflare.com:3478'] }], ttl: 7200, family: body.code === FAMILY } });
    });
    const page = await ctx.newPage();
    const outside = [];
    page.on('request', r => { const u = r.url(); if(/^(https?|wss?):/.test(u) && !u.startsWith(base) && !/kaspersky|fonts\.(googleapis|gstatic)/i.test(u)) outside.push(u); });
    page.on('pageerror', e => { console.log(`${tag} PAGEERROR`, e.message); fails++; });
    await page.goto(base + '/?test=1', { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof $ === 'function' && !$('#intro').hidden, null, { timeout: 30000 });
    await page.evaluate(() => { $('#btnIntroPet').click(); });
    await page.waitForTimeout(1500);
    return Object.assign(page, { asked, outside });
  };
  const host = await mk(save('Сабрина', 'f'), 'host'), guest = await mk(save('Папа', 'm'), 'guest');
  await host.waitForTimeout(4000);
  ok(!host.outside.length && !guest.outside.length, 'одиночная игра: ни одного запроса наружу (кроме шрифтов) ' + [...host.outside, ...guest.outside].slice(0, 3).join(' '));

  const sayG = () => guest.evaluate(() => (document.querySelector('.net-lobby .net-say') || {}).textContent || '');
  const makeRoom = async () => {
    await host.evaluate(() => { visitGo('vhost'); });
    await host.waitForFunction(() => net.peer && net.peer.open, null, { timeout: 30000 });
    return host.evaluate(() => net.code);
  };
  const typeCode = async code => {
    await guest.evaluate(() => { visitGo('vjoin'); });
    await guest.waitForSelector('.net-emo button');
    for(const d of code) await guest.click(`.net-emo button[data-e="${d}"]`);
  };
  const askShown = () => host.waitForFunction(() => { const a = document.querySelector('.net-ask'); return a && a.style.display !== 'none'; }, null, { timeout: 30000 });

  // «Не пускать»
  let code = await makeRoom();
  ok(/^[0-7]{5}$/.test(code), `код комнаты из пяти картинок (${code})`);
  ok(host.asked.length === 1, 'пропуск спросили только при создании комнаты');
  await typeCode(code); await askShown();
  await guest.waitForTimeout(7000);   // дольше пятисекундного «связь пропала»
  ok(await guest.evaluate(() => !net.conn) && await host.evaluate(() => !net.conn && !V), 'пока не пустили: соединения для игры нет ни у кого');
  ok(/пустят/i.test(await sayG()), 'гость видит «ждём, когда пустят»');
  await host.click('.net-ask [data-k="nope"]');
  await guest.waitForFunction(() => /не пускают|играют/i.test((document.querySelector('.net-lobby .net-say') || {}).textContent || ''), null, { timeout: 15000 }).catch(() => {});
  ok(/не пускают/i.test(await sayG()), '«Не пускать»: гостю сказали — ' + await sayG());
  ok(await host.evaluate(() => net.peer && !net.conn), 'комната у хозяйки осталась открытой');

  // старая игра стучится в новую комнату
  const old = await guest.evaluate(code => new Promise(res => {
    const p = new Peer(); setTimeout(() => res('silent'), 15000);
    p.on('open', () => { const c = p.connect(NET_PREFIX + code, {reliable:true, metadata:{name:'Старый', gid:'oldoldold1'}});
      c.on('open', () => setTimeout(() => c.send({t:'hi', want:'fight'}), 200)); c.on('data', m => { if(m.t === 'nope'){ p.destroy(); res('nope'); } }); });
  }), code);
  ok(old === 'nope', 'старая версия получает «не сейчас», а не тишину');
  ok(/старая версия/i.test(await host.textContent('.net-say')), 'хозяйка видит просьбу обновить игру напарника');

  // пускаем
  await guest.click('.net-lobby [data-k="no"]'); await guest.waitForTimeout(800);
  await typeCode(code); await askShown();
  await host.click('.net-ask [data-k="yes"]');
  await host.waitForFunction(() => typeof V !== 'undefined' && V && V.role === 'host', null, { timeout: 30000 });
  await guest.waitForFunction(() => typeof V !== 'undefined' && V && V.role === 'guest', null, { timeout: 30000 });
  await host.waitForTimeout(3000);
  ok(await host.evaluate(() => V.landed), '«Пустить!»: гость в гостях');
  ok(await guest.evaluate(() => net.door === false && V.door === ''), 'комната не считается «дверью»');

  // голос через посредника
  const voice = p => p.evaluate(async () => { net.relay = true; const r = [netVoiceOk(), await netMicOn()]; net.relay = false; return r; });
  const v1 = await voice(host);
  ok(v1[0] === false && v1[1] === null, 'через посредника без семейного кода голос выключен');
  for(const p of [host, guest]) await p.evaluate(c => { store.set('sh.family', c); }, FAMILY);
  await host.waitForTimeout(2500);
  ok(await host.evaluate(() => { net.relay = true; const r = netVoiceOk(); net.relay = false; return r; }), 'с кодом на обоих устройствах голос разрешён');
  await guest.evaluate(() => { store.set('sh.family', ''); });
  await host.waitForTimeout(2500);
  ok(!(await host.evaluate(() => { net.relay = true; const r = netVoiceOk(); net.relay = false; return r; })), 'код только у одного — выключен');

  // долгая игра через посредника: тихое переподключение со свежим пропуском
  const before = await guest.evaluate(() => { window.__old = net.conn; net.relay = true; net.since -= NET_REFRESH + 1000; netPassNow = null; netRenew(); return 1; });
  await guest.waitForFunction(() => net.conn && net.conn !== window.__old && net.conn.open, null, { timeout: 30000 }).catch(() => {});
  await host.waitForTimeout(7000);
  ok(before && await guest.evaluate(() => net.conn !== window.__old && !net.lost && !!V) && await host.evaluate(() => !net.lost && !!V && V.landed), 'переподключились на ходу, визит не прервался');
  ok(guest.asked.filter(a => a.path === '/ice').length >= 2, 'перед этим взят новый пропуск');
  await host.evaluate(() => { vsEnd('me'); }); await host.waitForTimeout(2000);
  await guest.evaluate(() => { if(!mgRoot.hidden) mgClose(); });

  // новая игра стучится в старую комнату: старый хозяин сразу шлёт своё, без версии
  await host.evaluate(() => new Promise(res => { window.__p = new Peer(NET_PREFIX + '012'); __p.on('open', res); __p.on('connection', c => c.on('open', () => setInterval(() => c.send({t:'hb'}), 1000))); }));
  const r = await guest.evaluate(() => new Promise(res => netJoin('012', (st, why) => res(why || st))));
  ok(r === 'old', 'старая комната: новая игра просит обновить (' + r + ')');
  await guest.evaluate(() => netClose(true)); await host.evaluate(() => __p.destroy());

  // лимит вышел: пропуска нет, напрямую всё равно соединяемся
  mode = 'limit';
  for(const p of [host, guest]) await p.evaluate(() => { netPassNow = null; netPassTried = 0; });
  code = await makeRoom(); await typeCode(code); await askShown(); await host.click('.net-ask [data-k="yes"]');
  await guest.waitForFunction(() => typeof V !== 'undefined' && V && V.role === 'guest', null, { timeout: 30000 }).catch(() => {});
  ok(await guest.evaluate(() => !!V && netNoPass === 'limit'), 'лимит вышел: прямая связь работает');
  ok(/одного Wi-Fi/.test(await guest.evaluate(() => netFailText('timeout'))), 'при неудаче — «попробуйте с одного Wi-Fi»');

  // ⚙️ семейный код
  await host.evaluate(() => { vsEnd('me'); store.set('sh.family', ''); }); await host.waitForTimeout(1500);
  const fam = async value => host.evaluate(async v => { $('#btnSettings').click(); $('#familyIn').value = v; $('#btnFamily').click(); await new Promise(r => setTimeout(r, 1500)); return [netFamily(), $('#familyNote').textContent]; }, value);
  const bad = await fam('не тот'); ok(!bad[0] && /не подошёл/.test(bad[1]), 'неверный семейный код не сохраняется');
  const good = await fam(FAMILY); ok(good[0] && /есть/.test(good[1]), 'верный семейный код сохранён');
  await host.screenshot({ path: require('os').tmpdir() + '/room-settings.png' });

  await browser.close(); srv.close();
  console.log(fails ? `✗ ошибок: ${fails}` : '✓ всё прошло');
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error('FAIL', e.message); process.exit(1); });
