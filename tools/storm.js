#!/usr/bin/env node
/* 🌪️ Шторм настоящими касаниями (CDP touch) от начала до победы: каждая часть, любой размер экрана.
   Запуск:  node tools/storm.js [--parts=1,2,3,4] [--size=360x640] [--mode=solo|ping|net] [--shots=папка] [--idle=20] [--clumsy] [--lang=ru]
   --mode=net  две страницы вдвоём (сеть-заглушка, как в duo.js): оба играют, победа нужна у обоих;
   --shots   снимок каждые 4 с и итог; --idle=N — N секунд ничего не трогать: победы быть не должно;
   --clumsy  игрок сначала ошибается (проверка помощи друзей). Печатает время части, промахи, кадры/с и ошибки. */
const fs = require('fs'), path = require('path');
const { findPlaywright, serve, launch } = require('./lib');
const arg = (k, d) => { const a = process.argv.find(x => x === '--' + k || x.startsWith('--' + k + '=')); return a ? (a.includes('=') ? a.split('=')[1] : true) : d; };
const [W, H] = String(arg('size', '360x640')).split('x').map(Number), PARTS = String(arg('parts', '1,2,3,4')).split(',').map(Number);
const MODE = arg('mode', 'ping'), SHOTS = arg('shots', ''), IDLE = +arg('idle', 0), CLUMSY = !!arg('clumsy', false), LANG = arg('lang', 'ru');
const save = { version: 1, free: true, progress: 12, shifts: 6, shells: 300, who: { name: 'Сабрина', g: 'f', asked: true },
  pet: { name: 'Тюпа', f: true, coat: 'snow', stage: 3, played: true, finds: ['a'] }, story: { open: 8, fest: [], seen: [], sa: true },
  storm: { st: 0 }, dive: { n: 5, seen: [] }, coop: { wins: 3 }, pt: { blot: true, bear: true } };

/* Что нужно сделать сейчас: смотрим на сцену, как глазами, и возвращаем одно касание. {k:'hold'|'tap'|'swipe'|'up'|'none', x, y, dx, dy} */
function look(){
  const P = SM.P, me = SM.me, my = SM.host ? 1 : 2, scr = (x, z, y = 0) => { const s = toScreen(smAt(x, z, y)); return { x: s.x, y: s.y }; };
  if(SM.st !== 'go') return { k: 'none' };
  if(SM.part === 0){
    const mine = P.pups.filter(p => p.c === my && !p.inSh), free = P.pups.filter(p => !p.c && !p.inSh).sort((a, b) => Math.hypot(a.x - me.x, a.z - me.z) - Math.hypot(b.x - me.x, b.z - me.z));
    let t = mine.length >= 2 || !free.length ? { x: 0, z: -3.6 } : free[0];
    const w = P.waves.find(w => Math.abs(me.z - w.z) < 1.1);
    if(P.big) t = p1Dry();   // большая волна — за медведя
    else if(w) t = { x: me.x, z: me.z < w.z ? w.z - 1.5 : w.z + 1.5 };
    return { k: 'hold', ...scr(t.x, t.z) };
  }
  const mid = o => toScreen(o.position.clone().add(new V3(0, 0.5, 0)));
  if(SM.part === 1){
    if(P.cheer) return { k: 'tap', x: innerWidth/2, y: innerHeight*0.6 };
    const h = P.hand[my];
    if(h.r) return { k: 'swipe', x: innerWidth/2, y: innerHeight*0.45, dx: 0, dy: innerHeight*0.25 };
    if(h.fly || h.back > 0) return { k: 'none' };
    const r = P.on.find(r => r.st === 'sea' && r.go.visible); if(!r) return { k: 'none' };   // ждём 🛟, как ребёнок
    const s = mid(r.o); return { k: 'tap', x: s.x, y: s.y };
  }
  if(SM.part === 2){
    if(P.g && P.g.st === 'push') return { k: 'tap', x: innerWidth/2, y: innerHeight*0.6 };
    if(P.g && P.g.st === 'call'){ const k = P.g.need.find(k => !P.g.did.has(k)); if(k){ const s = mid(P.team[k].o); return { k: 'tap', x: s.x, y: s.y }; } }
    if(me.tgt != null) return { k: 'none' };
    const b = P.blocks.filter(b => b.lv > 0).sort((a, b) => b.lv - a.lv)[0]; if(!b) return { k: 'none' };
    const s = mid(b.g); return { k: 'tap', x: s.x, y: s.y };
  }
  if(p4Spinning()){ const s = toScreen(P.lh.userData.lamp.getWorldPosition(new V3())), a = now*7; return { k: 'hold', x: s.x + Math.cos(a)*70, y: s.y + Math.sin(a)*70 }; }
  return P.g.st === 'calm' ? { k: 'up' } : { k: 'hold', x: innerWidth/2, y: innerHeight*0.7 };
}

(async () => {
  const pw = findPlaywright(), { srv, port } = await serve(), browser = await launch(pw);
  let bad = 0;
  for(const part of PARTS){
    const errors = [], net = MODE === 'net', pages = [];
    for(let i = 0; i < (net ? 2 : 1); i++){
      const ctx = await browser.newContext({ viewport: { width: W, height: H }, hasTouch: true, isMobile: W < 700, deviceScaleFactor: 1 });
      await ctx.addInitScript(([s, p, l]) => { s.storm.st = p; try{ localStorage.setItem('sh.save', JSON.stringify(s)); localStorage.setItem('sh.lang', l); }catch(e){} }, [save, part - 1, LANG]);
      const page = await ctx.newPage(), cdp = await ctx.newCDPSession(page);
      page.on('pageerror', e => errors.push((i ? 'гость: ' : '') + (e.stack || e.message).split('\n').slice(0, 2).join(' | ')));
      await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
      await page.waitForFunction(() => typeof $ === 'function' && !document.getElementById('intro').hidden, null, { timeout: 30000 });
      pages.push({ page, ctx, down: null, T: (type, x, y) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' ? [] : [{ x: Math.max(2, Math.min(W - 2, x)), y: Math.max(2, Math.min(H - 2, y)) }] }) });
    }
    if(net) for(const [i, me] of pages.entries()){
      const to = pages[1 - i].page;
      await me.page.exposeFunction('__relay', s => to.evaluate(m => { const f = net.on[m.t]; if(f) f(m); }, JSON.parse(s)).catch(() => {}));
      await me.page.evaluate(h => { net.conn = {open:true, send:m => window.__relay(JSON.stringify(m))}; net.peer = {destroyed:false, disconnected:false, destroy(){}, reconnect(){}}; net.host = h; }, i === 0);
    }
    await pages[0].page.waitForTimeout(1200);
    for(const p of pages) await p.page.evaluate(([m, p]) => { $('#intro').hidden = true; started = true; window.__fr = []; let l = performance.now(); const f = t => { __fr.push(t - l); l = t; requestAnimationFrame(f); }; requestAnimationFrame(f); stormRun(m, m === 'net' ? coPetDesc() : null, p); }, [MODE, part - 1]);
    const up = async p => { if(p.down){ await p.T('touchEnd'); p.down = null; } };
    const t0 = Date.now(), page = pages[0].page; let shotT = 0, n = 0, res = 'время вышло', goT = 0, info = {};
    const shot = async name => { if(!SHOTS) return; fs.mkdirSync(SHOTS, { recursive: true }); for(const [i, p] of pages.entries()) await p.page.screenshot({ path: path.join(SHOTS, `p${part}-${W}x${H}-${i ? 'гость-' : ''}${name}.png`) }); };
    const play = async p => {
      const a = await p.page.evaluate(`(SM ? (${look})() : {k:'none'})`);
      if(a.k === 'hold'){ await p.T(p.down ? 'touchMove' : 'touchStart', a.x, a.y); p.down = a; }
      else if(a.k === 'up') await up(p);
      else if(a.k === 'tap'){ await up(p); await p.T('touchStart', a.x, a.y); await p.T('touchEnd'); await p.page.waitForTimeout(60); }
      else if(a.k === 'swipe'){ await up(p); await p.T('touchStart', a.x, a.y); for(let i = 1; i <= 3; i++) await p.T('touchMove', a.x + a.dx*i/3, a.y + a.dy*i/3); await p.T('touchEnd'); await p.page.waitForTimeout(90); }
    };
    while(Date.now() - t0 < 150000){
      const st = await page.evaluate(() => ({ st: SM && SM.st, end: !!document.querySelector('.sm-end'), miss: SM ? SM.misses : 0, helped: SM && SM.helped, prog: SM ? (document.querySelector('.sm-hud') || {}).textContent : '' }));
      if(st.st) info = st;
      if(st.st === 'go' && !goT){ goT = Date.now(); await page.evaluate(() => { __fr.length = 0; }); }
      if(st.end){
        res = 'победа'; for(const p of pages) await up(p); await page.waitForTimeout(900);
        if(net && !await pages[1].page.evaluate(() => !!document.querySelector('.sm-end'))) res = 'у гостя нет победы';
        await shot('win'); break;
      }
      if(SHOTS && Date.now() - t0 > shotT){ shotT += 4000; await shot(String(n++).padStart(2, '0')); }
      if(IDLE){ if(goT && Date.now() - goT > IDLE*1000){ res = 'без игрока не пройдена: ' + st.prog; break; } await page.waitForTimeout(200); continue; }
      if(CLUMSY && goT && !info.helped){   // лезет под волны, бросает круг мимо, трещины не чинит
        await page.evaluate(() => { const P = SM.P; if(SM.st !== 'go') return; if(SM.part === 0){ const w = P.waves[0]; if(w){ SM.me.tx = SM.me.x; SM.me.tz = w.z; } } else if(SM.part === 1){ const h = P.hand[1], r = P.on.find(r => r.st === 'sea' && r.ready && !p2Ok(r)); if(r && !h.r && !h.fly && h.back <= 0) p2Throw(r); } });
        await page.waitForTimeout(100); continue;
      }
      await Promise.all(pages.map(play)); await page.waitForTimeout(40);
    }
    const f = await page.evaluate(() => { const a = __fr.slice().sort((x, y) => x - y); return { fps: Math.round(1000*a.length/a.reduce((s, x) => s + x, 0)), p95: Math.round(a[Math.floor(a.length*0.95)]), calls: renderer.info.render.calls, tris: renderer.info.render.triangles, st: save.storm.st }; });
    const ok = !errors.length && (IDLE ? res.startsWith('без') : res === 'победа') && (!CLUMSY || info.helped); if(!ok) bad++;
    console.log(`${ok ? '✓' : '✗'} часть ${part} ${W}x${H} ${MODE}: ${res} · ${goT ? Math.round((Date.now() - goT)/1000) : '?'} с · промахов ${info.miss}${info.helped ? ' (помощь пришла)' : ''} · ${f.fps} к/с, p95 ${f.p95} мс, вызовов ${f.calls}, треуг. ${f.tris} · save.st=${f.st}`);
    for(const e of new Set(errors)) console.log('  ! ' + e);
    for(const p of pages) await p.ctx.close();
  }
  await browser.close(); srv.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
