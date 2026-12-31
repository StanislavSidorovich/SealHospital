#!/usr/bin/env node
/* 🕹️ Джойстик прогулки (js/roam.js) настоящими касаниями (CDP Input.dispatchTouchEvent) в headless Edge, четыре экрана.
   isle — виден в покое, 8 направлений, сила = скорость, два пальца (джойстик + ⤴), отпустила, отмена, смена вкладки, поворот экрана,
          короткое касание в зоне (точка и подпись), удержание вне зоны, разговор, лавка, рыбалка, «Идём ▶» и подписи не накрыты;
   cave, home, build — есть там, где ходят, и прячется в редакторе, на итогах и на выходе; mouse — на компьютере его нет.
   Запуск: node tools/joystick.js [--only=isle,home] [--size=phone,land,tab,tabland] [--lang=en] [--verbose]   Снимки — tools/out/joystick/ */
const { ROOT, findPlaywright, serve, launch } = require('./lib');
const fs = require('fs'), path = require('path');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a && a.split('=')[1].split(','); };
const ONLY = arg('only'), SIZE = arg('size'), LANG = (arg('lang') || ['ru'])[0], VERB = process.argv.includes('--verbose');
const OUT = path.join(ROOT, 'tools/out/joystick'); fs.mkdirSync(OUT, { recursive: true });
const SIZES = { phone: [360, 640], land: [640, 360], tab: [820, 1180], tabland: [1180, 820] };
const SAVE = { version: 2, free: true, progress: 12, shifts: 6, shells: 300, who: { name: 'Сабрина', g: 'f', asked: true },
  pet: { name: 'Тюпа', f: true, coat: 'snow', stage: 3, xp: 400, played: true, finds: ['a'], needs: { food: 1, fun: 1, sleep: 1, wash: 1 } },
  story: { open: 8, fest: [], seen: [0, 1, 2, 3, 4, 5, 6, 7], sa: true }, storm: { st: 4 }, home: { v: true, rooms: { games: 2, ocean: 2 } },
  adv: { tips: ['ch1', 'islfish'] }, coop: { wins: 3, resc: { wins: 3, lv: { bay: 1, fest: 1 } } }, pt: { blot: true, bear: true } };

(async () => {
  const pw = findPlaywright(), { srv, port } = await serve(), browser = await launch(pw); let failed = 0, passed = 0;
  const open = async ([w, h], touch, tag, ok) => {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: touch, isMobile: touch, deviceScaleFactor: 1 });
    await ctx.addInitScript(([s, l]) => { try{ if(!localStorage.getItem('sh.save')){ localStorage.setItem('sh.save', JSON.stringify(s)); localStorage.setItem('sh.lang', l); } }catch(e){} }, [SAVE, LANG]);
    const page = await ctx.newPage(); page.on('pageerror', e => ok(false, 'ошибка на странице: ' + e.stack.split('\n').slice(0, 3).join(' | ')));
    await page.goto(`http://127.0.0.1:${port}/`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => typeof $ === 'function' && !$('#intro').hidden, null, { timeout: 30000 }); await page.waitForTimeout(900);
    return { ctx, page };
  };
  const jobs = Object.keys(SIZES).filter(s => !SIZE || SIZE.includes(s)).flatMap(sz => ['isle', 'cave', 'home', 'build'].filter(p => !ONLY || ONLY.includes(p)).map(part => [sz, part]));
  const run = async ([sz, part]) => {
    const tag = `${sz}/${part}`, ok = (c, m) => { c ? passed++ : failed++; if(!c || VERB) console.log(`${c ? '  ·' : '  ✗'} ${tag}: ${m}`); };
    const { ctx, page } = await open(SIZES[sz], true, tag, ok), cdp = await ctx.newCDPSession(page), [W, H] = SIZES[sz];
    const ev = (f, a) => page.evaluate(f, a), wait = ms => page.waitForTimeout(ms), shot = n => page.screenshot({ path: path.join(OUT, `${sz}-${n}.png`) });
    const until = (f, t = 9000) => page.waitForFunction(f, null, { timeout: t }).then(() => true, () => false);
    const pts = new Map(), send = type => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchCancel' ? [] : [...pts].map(([id, p]) => ({ id, x: p[0], y: p[1] })) });
    const down = (id, x, y) => { pts.set(id, [x, y]); return send('touchStart'); }, move = (id, x, y) => { pts.set(id, [x, y]); return send('touchMove'); }, up = id => { pts.delete(id); return send(pts.size ? 'touchMove' : 'touchEnd'); };   // по протоколу: touchEnd отпускает всех, один палец — пропал из списка
    const joy = () => ev(() => { const r = JOY.el && JOY.el.getBoundingClientRect(); return { on: JOY.on, vis: !!r && r.width > 0 && getComputedStyle(JOY.el).visibility !== 'hidden', x: r ? r.x + r.width/2 : 0, y: r ? r.y + r.height/2 : 0, w: r ? r.width : 0, pid: JOY.pid, v: JOY.v.length() }; });
    // что ещё видно под кружком: кнопки и надписи
    const cover = () => ev(() => { const a = JOY.el.getBoundingClientRect(), bad = [];
      for(const e of document.querySelectorAll('#app button, #app .pill, .mg-hint, .toast, #homeCard, .isl-go, .isl-quest, .run-hud, .vs-chip, .gull-chip, .vs-btn')){ const r = e.getBoundingClientRect(), s = getComputedStyle(e);
        if(!r.width || s.visibility === 'hidden' || e.closest('#roamJoy') || (e.matches('.mg-hint, .toast') && !e.textContent)) continue;
        if(r.left < a.right && r.right > a.left && r.top < a.bottom && r.bottom > a.top) bad.push(e.id || e.className || e.textContent); }
      if(a.left < 0 || a.bottom > innerHeight) bad.push('за краем'); return bad; });
    const J = async (R, name) => {   // общая проверка на открытой прогулке; R — выражение состояния roam
      ok(await until(() => JOY.on, 12000), `${name}: кружок виден`); const q = await joy(); ok(q.vis && q.w >= (Math.min(W, H) >= 700 ? 140 : 110), `${name}: размер ${q.w | 0} px`);
      const c = await cover(); ok(!c.length, `${name}: под кружком ничего нет ${c}`);
      const vel = () => ev(R => { const r = eval(R); return [r.vel.x, r.vel.z]; }, R), at = [q.x + 12, q.y - 10], L = q.w*0.42;
      const zero = () => ev(R => { const r = eval(R); r.vel.set(0, 0, 0); r.goal = r.tgt = null; }, R);
      return { q, vel, at, L, zero };
    };
    try{
      if(part === 'isle' || part === 'cave'){
        await ev(() => { $('#btnIntroIsle').click(); }); await until(() => !!ISL && ISL.t > 0.8, 20000); await wait(300);
        if(part === 'isle'){ const h = await ev(() => mgHintEl.textContent); ok(LANG === 'en' ? /circle on the left/.test(h) : /кружок слева/.test(h), 'первая подсказка — про джойстик: ' + h); await shot('1-hint'); const c = await cover(); ok(!c.length, 'подсказка рядом, а не под кружком ' + c); }
        if(part === 'cave'){ await ev(() => { cvEnter(); }); await wait(1200); }
        const { q, vel, at, L, zero } = await J('ISL.R', part);
        const P0 = await ev(() => ISL.R.pos.toArray());
        if(part === 'isle') await ev(() => { window.__at = (x, z) => { const R = ISL.R; R.pos.set(x, islGround(x, z), z); R.vel.set(0, 0, 0); R.air = false; }; });
        const dirs = part === 'cave' ? [[0, -1], [1, -1]] : [[0, -1], [1, -1], [1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1]];
        for(const [dx, dy] of dirs){
          const l = Math.hypot(dx, dy); await ev(([p]) => { ISL.R.pos.fromArray(p); }, [P0]); await zero();
          await down(1, ...at); await move(1, at[0] + dx/l*L, at[1] + dy/l*L); await wait(450); const v = await vel(), s = Math.hypot(...v);
          if(dx === 1 && dy === -1) await shot(part + '-2-walk');
          await up(1); ok(s > 1 && (v[0]*dx + v[1]*dy)/l/s > 0.93, `направление ${dx},${dy}: (${v.map(x => x.toFixed(1))})`);
        }
        await wait(700); ok(Math.hypot(...await vel()) < 0.35, 'отпустила — остановился'); ok(Math.hypot((await joy()).x - q.x, (await joy()).y - q.y) < 1, 'кружок вернулся на место');
        // сила: чуть-чуть и до упора
        const sp = async k => { await ev(([p]) => { ISL.R.pos.fromArray(p); }, [P0]); await zero(); await down(1, ...at); await move(1, at[0], at[1] - q.w*0.36*k); await wait(700); const s = Math.hypot(...await vel()); await up(1); await wait(100); return s; };
        const a = await sp(0.45), b = await sp(1); ok(a > 0.4 && a < b*0.65, `сила: на треть ${a.toFixed(1)}, до упора ${b.toFixed(1)} м/с`);
        // два пальца
        const jb = await ev(() => { const r = $('.isl-jump').getBoundingClientRect(); return [r.x + r.width/2, r.y + r.height/2]; });
        await ev(([p]) => { ISL.R.pos.fromArray(p); }, [P0]); await zero(); await wait(200);
        await down(1, ...at); await move(1, at[0], at[1] - L); await wait(400); await down(2, ...jb); await wait(150);
        const two = await ev(() => ({ air: ISL.R.air, v: ISL.R.vel.length(), pid: JOY.pid })); ok(two.air && two.v > 1 && two.pid !== null, `два пальца: прыжок на ходу ${JSON.stringify(two)}`);
        await up(2); await wait(150); ok((await joy()).pid !== null && Math.hypot(...await vel()) > 1, 'прыжок отпустила — джойстик ведёт дальше'); await up(1); await wait(700);
        // отмена, вкладка, поворот экрана
        const hold = async () => { await ev(([p]) => { ISL.R.pos.fromArray(p); }, [P0]); await down(1, ...at); await move(1, at[0], at[1] - L); await wait(250); };
        const free = async m => { await wait(800); const j = await joy(); ok(j.pid === null && Math.hypot(...await vel()) < 0.35, m); pts.clear(); await send('touchCancel').catch(() => {}); };
        await hold(); await send('touchCancel'); await free('pointercancel — не залип');
        await hold(); await ev(() => { Object.defineProperty(document, 'hidden', { value: true, configurable: true }); document.dispatchEvent(new Event('visibilitychange')); delete document.hidden; }); await free('смена вкладки — не залип');
        await hold(); await page.setViewportSize({ width: H, height: W }); await free('поворот экрана — не залип');
        { const j = await joy(); ok(j.on && j.x < H/2 && j.y > W/2 && j.y + j.w/2 <= W, 'после поворота кружок слева внизу'); const c = await cover(); ok(!c.length, 'после поворота ничего не накрыл ' + c); }
        await page.setViewportSize({ width: W, height: H }); await wait(400);
        if(part === 'isle'){
          // короткое касание в зоне — точка; подпись места — идёт туда сам
          await zero(); await down(1, ...at); await wait(60); await up(1); await wait(60);
          ok(await ev(() => !!ISL.R.tgt && !ISL.R.goal), 'короткое касание в зоне — пошёл к точке'); await zero();
          await ev(() => { window.__hit = islHit; }); const lb = await ev(() => { const o = islRoot.userData.pl.shop; __at(o.pos.x + 4, o.pos.z + 5); return 1; }); await wait(1500);
          const lp = await ev(() => { const o = islRoot.userData.pl.shop, p = toScreen(o.lbl.getWorldPosition(new V3())); return [p.x, p.y, joyZone(p.x, p.y)]; });
          if(lp[0] > 5 && lp[1] > 5 && lp[0] < W - 5){ await down(1, lp[0], lp[1]); await wait(60); await up(1); await wait(60); ok(await ev(() => !!ISL.R.goal || !!ISL.near), `подпись места: идёт сам (в зоне: ${lp[2]})`); } void lb;
          // удержание вне зоны
          await ev(([p]) => { ISL.R.pos.fromArray(p); }, [P0]); await zero(); await wait(900); await down(1, W*0.8, H*0.35); await wait(600); const o = await ev(() => ({ h: ISL.R.hold, v: ISL.R.vel.x, j: JOY.pid })); ok(o.h && o.v > 0.5 && o.j === null, 'удержание вне зоны ведёт как раньше ' + JSON.stringify(o)); await up(1); await wait(500);
          // «Идём ▶» рядом с кружком
          await ev(() => { const o = islRoot.userData.pl.shop; __at(o.pos.x + 0.6, o.pos.z + 0.6); mgHint('Проверка подсказки у знака места'); }); await wait(900);
          { const c = await cover(), g = await ev(() => { const g = ISL.go.getBoundingClientRect(), j = $('.isl-jump').getBoundingClientRect(), h = mgHintEl.getBoundingClientRect(); const x = (a, b) => a.left < b.right && a.right > b.left && a.top < b.bottom && a.bottom > b.top; return { vis: !ISL.go.hidden, jump: x(g, j), hint: x(g, h), hj: x(h, j), top: Math.min(g.top, h.top) }; });
            ok(g.vis && !c.length && !g.jump && !g.hint && !g.hj && g.top >= 8, `«Идём ▶», подсказка, прыжок и кружок не мешают друг другу ${c} ${JSON.stringify(g)}`); await shot('3-go'); }
          await ev(() => { mgHint(''); });
          // разговор
          await ev(() => { window.__tk = talk([{ who: 'dad', t: 'Проверка' }]); }).catch(() => {}); await wait(400);
          if(await ev(() => document.body.classList.contains('talk-on'))) ok(!(await joy()).vis, 'в разговоре спрятан'); else ok(false, 'разговор не открылся');
          await ev(() => { const b = document.querySelector('.tk-skip'); for(let i = 0; i < 6 && tkOn; i++) document.querySelector('.talk').dispatchEvent(new PointerEvent('pointerdown', { bubbles: true })); if(tkOn && b) b.click(); }); await wait(900);
          await ev(() => { if(tkOn && tkSkip) tkSkip(); }); await wait(500); ok((await joy()).on, 'после разговора снова виден');
          // с пальцем на джойстике открылась лавка
          await down(1, ...at); await move(1, at[0], at[1] - L); await wait(200); await ev(() => { islShop('shop'); }); await wait(500); { const j = await joy(); ok(!j.on && j.pid === null, 'лавка: спрятан и отпущен'); } pts.clear(); await send('touchEnd').catch(() => {});
          await ev(() => { closeShop(); }); await wait(700); ok((await joy()).on && (await joy()).pid === null, 'лавку закрыли — снова виден');
          // рыбалка
          await down(1, ...at); await move(1, at[0], at[1] - L); await wait(200);
          await ev(() => { const o = islRoot.userData.fish.find(f => f.F.k === 'dock'); ISL.R.pos.copy(o.pos); islFish(o); }); await wait(1800); { const j = await joy(); ok(!j.on && j.pid === null, 'рыбалка: спрятан и отпущен'); } pts.clear(); await send('touchEnd').catch(() => {});
          await ev(() => { $('#btnRunHome').click(); }); await until(() => ISL && !ISL.fishing); await wait(900); ok((await joy()).on && Math.hypot(...await vel()) < 0.35, 'после рыбалки виден, малыш стоит');
          // мышь убирает
          await page.mouse.click(W*0.7, H*0.4); await wait(200); ok(!(await joy()).on, 'мышь: кружок убрали'); await down(1, W*0.7, H*0.4); await up(1); await wait(200); ok((await joy()).on, 'палец: вернулся');
        }
        if(part === 'cave') await ev(() => { cvExit(); }); await wait(500);
        await ev(() => { $('#btnRunHome').click(); }); await until(() => !ISL); await wait(600); ok(!(await joy()).on, 'ушли домой — спрятан');
      }
      if(part === 'home'){
        await ev(() => { $('#btnIntroPet').click(); }); await until(() => petMode && petSeal && !busy, 20000); await wait(900); await ev(() => { homeEnter(); }); await until(() => homeMode && !busy); await wait(1500);
        ok(!(await ev(() => JOY.on)), 'пока не ходим — кружка нет'); await ev(() => { $('#homeWalkBtn').click(); }); await until(() => HW); await wait(400);
        const { vel, at, L, zero } = await J('HW.R', 'иглу'); await shot('4-home');
        for(const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [1, -1]]){ const l = Math.hypot(dx, dy); await ev(() => { HW.R.pos.set(0.2, 0, 0.6); }); await zero(); await down(1, ...at); await move(1, at[0] + dx/l*L, at[1] + dy/l*L); await wait(350); const v = await vel(), s = Math.hypot(...v); await up(1); ok(s > 0.6 && (v[0]*dx + v[1]*dy)/l/s > 0.9, `иглу ${dx},${dy}: (${v.map(x => x.toFixed(1))})`); }
        await wait(700); ok(Math.hypot(...await vel()) < 0.35, 'отпустила — стоит');
        await zero(); await down(1, ...at); await wait(60); await up(1); await wait(80); ok(await ev(() => !!(HW && (HW.R.tgt || HW.R.goal || HW.R.air)) || busy || !mgRoot.hidden), 'короткое касание в зоне работает');
        await until(() => !busy && mgRoot.hidden, 12000); await wait(500);
        await down(1, ...at); await move(1, at[0], at[1] + L); await wait(150); await ev(() => { $('#homeEditBtn').click(); }); await wait(900); { const j = await joy(); ok(!j.on && j.pid === null, '«Обустроить»: спрятан и отпущен'); } pts.clear(); await send('touchEnd').catch(() => {});
      }
      if(part === 'build'){
        await ev(() => { $('#btnIntroPet').click(); }); await until(() => petMode && petSeal && !busy, 20000); await wait(900); await ev(() => { funPre = 'build'; petDo('fun'); }); await until(() => BD && BD.mode === 'edit', 15000); await wait(900);
        ok(!(await ev(() => JOY.on)), 'стройка: кружка нет'); await ev(() => { bdPlay(); }); await wait(900);
        const { vel, at, L, zero } = await J('BD.R', 'площадка'); await shot('5-build');
        await zero(); await down(1, ...at); await move(1, at[0], at[1] - L); await wait(350); const v = await vel(); ok(v[1] < -1, `ведёт вперёд (${v.map(x => x.toFixed(1))})`);
        await ev(() => { bdFinish(); }); await wait(500); { const j = await joy(); ok(!j.on && j.pid === null, 'финиш: спрятан и отпущен'); } pts.clear(); await send('touchEnd').catch(() => {});
        await ev(() => { bdPlay(); }); await wait(600); ok((await joy()).on && (await joy()).pid === null, '🔁 — снова виден'); await ev(() => { bdEdit(BD.i); }); await wait(500); ok(!(await joy()).on, 'обратно в стройку — спрятан');
      }
    }catch(e){ ok(false, 'сценарий упал: ' + e.message.split('\n')[0]); await shot('fail-' + part).catch(() => {}); }
    await ctx.close();
  };
  await Promise.all([1, 2, 3].map(async () => { while(jobs.length) await run(jobs.shift()); }));   // по три, как smoke.js
  if(!ONLY || ONLY.includes('mouse')){
    const ok = (c, m) => { c ? passed++ : failed++; if(!c || VERB) console.log(`${c ? '  ·' : '  ✗'} mouse: ${m}`); }, { ctx, page } = await open([1280, 800], false, 'mouse', ok);
    await page.evaluate(() => { $('#btnIntroIsle').click(); }); await page.waitForFunction(() => !!ISL); await page.waitForTimeout(1500);
    ok(!await page.evaluate(() => JOY.on), 'кружка нет'); ok(/мышь|mouse/.test(await page.evaluate(() => mgHintEl.textContent)), 'подсказка про стрелки и мышь');
    await page.mouse.move(100, 700); await page.mouse.down(); await page.waitForTimeout(500); ok(await page.evaluate(() => ISL.R.hold && JOY.pid === null && ISL.R.vel.length() > 0.5), 'мышь в левом углу ведёт как раньше'); await page.mouse.up();
    await page.keyboard.down('ArrowUp'); await page.waitForTimeout(500); ok(await page.evaluate(() => ISL.R.vel.z < -1), 'стрелки ведут'); await page.keyboard.up('ArrowUp'); await ctx.close();
  }
  await browser.close(); srv.close(); console.log(failed ? `✗ не прошло ${failed} (прошло ${passed})` : `✓ джойстик: ${passed} проверок`); process.exit(failed ? 1 : 0);
})();
