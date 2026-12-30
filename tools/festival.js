#!/usr/bin/env node
/* 🐻‍❄️ Проверка финала «Праздника мам» (js/festival.js): headless-браузер, по-русски, одним «пальцем» — настоящие касания по кнопкам.
   Украшения собираем командой, дальше финал играет бот вместо ребёнка: от «Ура!» до экрана победы.
   Меряет две доли: «палец без дела» — ничего не нажимали дольше 1 с; «дело стоит» — то же, но увороты от снежков не в счёт
   (уворачиваешься, а к победе не ближе — так считал аудит 29.12).
   Случаи: jump, strong — с Пингом; solo — без напарника; idle — ребёнок ничего не делает (Пинг один не пройдёт, потом победа);
   net — по сети: два окна, хозяйка Прыгун, гость Силач (сообщения пересылает скрипт); left — то же, но гость ушёл на занозе.
   Запуск:  node tools/festival.js [--case=jump,strong,solo,idle,net,left] [--size=360x640] [--shots=папка] */
const { findPlaywright, serve, launch } = require('./lib');
const path = require('path'), fs = require('fs');
const arg = (k, d) => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a ? a.slice(k.length + 3) : d; };
const CASES = arg('case', 'jump,strong,solo').split(','), [VW, VH] = arg('size', '360x640').split('x').map(Number), SHOTS = arg('shots', '');
let fails = 0;
const ok = (c, msg) => { console.log(`${c ? '✓' : '✗'} ${msg}`); if(!c) fails++; };
const save = { version: 1, free: true, progress: 12, shifts: 6, shells: 300, who: { name: 'Сабрина', g: 'f', asked: true },
  pet: { name: 'Тюпа', f: true, coat: 'snow', stage: 3, played: true, finds: [] }, story: { open: 8, fest: [], seen: 8, sa: true },
  coop: { wins: 3, resc: { wins: 3, lv: { bay: 1, grot: 1, snow: 1, glow: 1, kelp: 1 } } }, adv: { tips: ['ch1', 'isle'] } };

/* на странице: что сейчас сделал бы ребёнок — {hold:'l'|'r'|null, tap:'jump'|'act'|null} */
const brain = () => {
  const W = FEW, me = Q.me, k = Q.actB.hidden ? '' : Q.actB.dataset.k, go = x => Math.abs(x - me.x) < 0.3 ? null : x > me.x ? 'r' : 'l';
  const out = { phase: W.phase, round: W.round, pulls: W.pulls, end: Q.end, st: Q.st, k, hold: null, tap: null };
  if(Q.st === 'end' && k === 'cheer'){ out.tap = 'act'; out.gap = 600; }
  if(Q.st !== 'go' || me.bub) return out;
  if(W.phase === 'party'){ if(me.x < 50.5) out.hold = 'r'; else { out.tap = 'act'; out.gap = 400; } }
  else if(W.phase === 'bear' && W.round === 0){
    const roll = me.role === 'jump' && W.balls.some(b => b.k === 'roll' && b.x > me.x && b.x - me.x < 1.4);
    const sh = W.balls.find(b => b.k === 'arc' && Math.abs(b.tx - me.x) < 0.9), mine = feToyOf(me);
    const free = FE.toys.map((t, i) => [t.x, i]).filter(t => FEW.balloons[t[1]].toy === 'free').sort((a, b) => Math.abs(a[0] - me.x) - Math.abs(b[0] - me.x))[0];
    if(roll){ out.tap = 'jump'; out.dodge = true; }
    else if(sh){ out.dodge = true; out.hold = sh.tx > me.x ? 'l' : 'r'; }
    else if(mine){ if(k === 'give') out.tap = 'act'; else out.hold = 'r'; }
    else if(free){ if(Math.abs(free[0] - me.x) < 0.5) { out.tap = 'jump'; out.gap = 700; } else out.hold = go(free[0]); }
  } else if(W.phase === 'bear' && W.round === 1){
    if(k !== 'feed') out.hold = 'r'; else if(feMouth() || Math.random() < 0.01) { out.tap = 'act'; out.gap = 700; }   // иногда промахивается
  } else if(W.phase === 'bear'){ if(!k) out.hold = 'r'; else if(k === 'sing'){ out.tap = 'act'; out.gap = 420; } }
  else if(W.phase === 'pull'){
    if(k !== 'pull') out.hold = go(W.bx - 1.5);
    else { const f = (now - W.beat0)/FE_BEAT.t % 1; if(f > 0.86 || f < 0.08){ out.tap = 'act'; out.gap = 500; } }
  }
  return out;
};

(async () => {
  const pw = findPlaywright(), { srv, port } = await serve(), browser = await launch(pw);
  if(SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const open = async tag => {
    const ctx = await browser.newContext({ viewport: { width: VW, height: VH }, hasTouch: true, isMobile: VW < 1000, locale: 'ru-RU' });
    await ctx.addInitScript(s => { try{ localStorage.setItem('sh.save', JSON.stringify(s)); localStorage.setItem('sh.lang', 'ru'); }catch(e){} }, save);
    const page = await ctx.newPage(); page.errs = []; page.tag = tag; page.cdp = await ctx.newCDPSession(page);
    page.on('pageerror', e => page.errs.push((e.stack || e.message).split('\n').slice(0, 2).join(' | ')));
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof $ === 'function' && !$('#intro').hidden, null, { timeout: 30000 });
    await page.waitForTimeout(1200);
    await page.evaluate(`window.__brain = ${brain}`);
    return page;
  };
  const begin = (page, mode) => page.evaluate(m => { $('#intro').hidden = true; started = true; rsLvPick = 'fest'; rsLvAuto = true; rescueGame(m); }, mode);
  const role = async (page, r) => { await page.waitForSelector('.rs-roles .picks', { state: 'attached' }); await page.waitForTimeout(500); await page.tap(`.rs-roles [data-r="${r}"]`); };
  const ready = async (page, x = 45.5) => {
    await page.waitForFunction(() => Q && Q.st === 'go');
    await page.evaluate(x => {   // украшения собраны, ты почти у стола; дальше — сама
      FEW.balloons.forEach((b, i) => feBal(i, true)); FEW.levers[0].on = true; feSledPark(true); feGarland(true);
      Q.me.x = x; if(Q.mode !== 'net') Q.pal.x = 44.5; Q.cx = 46;
      const P = performance, M = window.__m = { idle: 0, still: 0, all: 0, endIdle: 0, endAll: 0, last: P.now(), last2: P.now(), held: 0, held2: 0, dodge: false, ph: {}, taps: 0 };
      let t = P.now();
      addEventListener('pointerdown', () => { M.held = 1; M.taps++; M.last = P.now(); if(!M.dodge){ M.held2 = 1; M.last2 = M.last; } }, true);
      for(const e of ['pointerup', 'pointercancel']) addEventListener(e, () => { M.held = 0; M.last = P.now(); if(M.held2){ M.held2 = 0; M.last2 = M.last; } }, true);
      const f = () => { const n = P.now(), dt = (n - t)/1000; t = n;
        if(Q && FEW.phase !== 'prep' && !Q.end){ const wait = !M.held && n - M.last > 1000;
          if(Q.st === 'end'){ M.endAll += dt; if(wait) M.endIdle += dt; }
          else { M.all += dt; if(wait) M.idle += dt; if(!M.held2 && n - M.last2 > 1000) M.still += dt;
            const p = M.ph[FEW.phase + FEW.round] = M.ph[FEW.phase + FEW.round] || [0, 0]; p[0] += dt; if(wait) p[1] += dt; } }
        requestAnimationFrame(f); };
      f();
    }, x);
  };
  // один палец играет до победы (или пока until не скажет «хватит»)
  const play = async (page, until) => {
    const t0 = Date.now(), at = sel => page.evaluate(s => { const b = document.querySelector(s); if(!b || b.hidden) return null; const r = b.getBoundingClientRect(); return { x: r.x + r.width/2, y: r.y + r.height/2 }; }, sel);
    const touch = (type, p) => page.cdp.send('Input.dispatchTouchEvent', { type, touchPoints: p ? [p] : [] });
    let held = null, lastTap = 0, lastKey = '', lastShot = 0;
    page.shots = page.shots || 0;
    const release = async () => { if(held){ await touch('touchEnd'); held = null; } };
    while(Date.now() - t0 < 100000){
      const s = await page.evaluate(() => Q ? (FEW.phase === 'prep' ? { phase: 'prep', hold: 'r' } : (__m.dodge = false, window.__b = __brain(), __m.dodge = !!__b.dodge, __b)) : null);
      if(!s || s.end || (until && until(s))) break;
      const key = s.phase + s.round + s.st;
      if(SHOTS && s.phase !== 'prep' && (key !== lastKey || Date.now() - lastShot > 1700)){ lastKey = key; lastShot = Date.now(); await snap(page, key); }
      if(s.tap && Date.now() - lastTap > (s.gap || 230)){
        await release();
        const p = await at(s.tap === 'jump' ? '.rs-jump' : '.rs-act');
        if(p){ lastTap = Date.now(); await touch('touchStart', p); await page.waitForTimeout(40); await touch('touchEnd'); }
      } else if(!s.tap && s.hold !== held){
        await release();
        if(s.hold){ const p = await at('.rs-' + s.hold); await touch('touchStart', p); held = s.hold; }
      }
      await page.waitForTimeout(25);
    }
    await release();
  };
  const snap = (page, key) => page.screenshot({ path: path.join(SHOTS, `${page.tag}-${VW}-${String(page.shots++).padStart(2, '0')}-${key}.png`) });
  const finish = async page => {
    const won = await page.waitForSelector('.co-end', { timeout: 9000 }).then(() => true, () => false), m = await page.evaluate(() => __m);
    const pc = (a, b) => `${a.toFixed(1)} из ${b.toFixed(1)} с (${Math.round(a/b*100)}%)`;
    ok(won, `${page.tag} ${VW}x${VH}: победа`);
    console.log(`   до победы: палец без дела ${pc(m.idle, m.all)}; дело стоит ${pc(m.still, m.all)}; палец без дела вместе с концовкой ${pc(m.idle + m.endIdle, m.all + m.endAll)}; нажатий ${m.taps}`);
    console.log('   по частям: ' + Object.entries(m.ph).map(([k, v]) => `${k} ${pc(v[1], v[0])}`).join(' · '));
    if(SHOTS){ await page.waitForTimeout(900); await snap(page, 'win'); }
    ok(!page.errs.length, 'ошибок на странице нет' + (page.errs.length ? ': ' + page.errs.join(' ; ') : ''));
  };
  for(const c of CASES){
    if(c !== 'net' && c !== 'left'){
      const page = await open(c);
      await begin(page, c === 'solo' ? 'solo' : 'ping'); await role(page, c === 'strong' ? 'strong' : 'jump'); await ready(page);
      if(c === 'idle'){
        await play(page, s => s.phase === 'bear'); await page.waitForTimeout(20000);
        const r = await page.evaluate(() => ({ round: FEW.round, toys: feToys(), st: Q.st, bub: Q.me.bub, hint: mgHintEl.textContent }));
        ok(r.round === 0 && r.toys === 0 && r.st === 'go' && !r.bub, 'стою 20 с: Пинг один не проходит, снежки не мешают — ' + JSON.stringify(r));
      }
      await play(page); await finish(page); await page.context().close(); continue;
    }
    const A = await open(c + '-host'), B = await open(c + '-guest');
    for(const [pg, host] of [[A, true], [B, false]]) await pg.evaluate(h => { window.__out = []; net.host = h; net.conn = { open: true, send: m => __out.push(JSON.parse(JSON.stringify(m))) }; net.peer = { destroyed: false, destroy(){} }; }, host);
    let live = true;
    const give = (pg, ms) => ms.length && pg.evaluate(ms => { for(const m of ms) if(net.on[m.t]) net.on[m.t](m); }, ms);
    const relay = (async () => { while(live){ try{ await give(B, await A.evaluate(() => __out.splice(0))); await give(A, await B.evaluate(() => __out.splice(0))); }catch(e){} await new Promise(r => setTimeout(r, 40)); } })();
    await begin(B, 'net'); await begin(A, 'net'); await role(A, 'jump');
    await Promise.all([ready(A), ready(B, 44.5)]);
    if(c === 'net'){
      await Promise.all([play(A), play(B)]); await finish(A); await finish(B);
      const g = await Promise.all([A, B].map(p => p.evaluate(() => __m.taps)));
      ok(g[0] > 15 && g[1] > 15, `дело было у обоих: нажатий ${g.join(' и ')}`);
    } else {
      const stop = s => s.phase === 'pull' && s.pulls >= 6;
      await Promise.all([play(A, stop), play(B, stop)]);
      live = false; await relay; await A.evaluate(() => net.on.bye({ t: 'bye' }));   // хватило бы и пяти, а надо было восемь
      await play(A); await finish(A);
    }
    live = false; await relay; await A.context().close(); await B.context().close();
  }
  await browser.close(); srv.close();
  process.exit(fails ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
