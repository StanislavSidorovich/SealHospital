#!/usr/bin/env node
/* 🏥 Прототип «больница прямо на острове» (js/hospisle.js, флаг ?hosp=island). Настоящие касания, 375×812. Сценарии:
     path  — подойти к крыльцу, войти без вспышки, уйти посреди лупы, вернуться на тот же миг, вылечить, уйти: малыш у крыльца;
     view  — четыре экрана: на подходе больница крупно и целиком над кнопкой, стрелка не на подписи, остров вернулся после лечения;
     first — «Начать смену» с первого экрана → выход к крыльцу; уголок → больница; новичок без малыша;
     event — «малыш в гости» и «Скорая»: малыш один, уход посреди события;
     duo   — хозяйка ушла в больницу: гость не выкинут и видит подпись, потом снова вместе;
     off   — без флага всё по-старому: остров далеко, знак на месте, вспышка есть;
     perf  — вызовы отрисовки, треугольники и время кадра (процессор замедлен в 4 раза), без флага и с ним;
     sheet — снимки «было → стало» в tools/out/hospital/sheet.png (сборка — python + Pillow).
   Запуск: node tools/hospisle.js [--only=path,perf] [--verbose] */
const { ROOT, findPlaywright, serve, launch } = require('./lib');
const fs = require('fs'), path = require('path');
const arg = k => { const a = process.argv.find(x => x.startsWith('--' + k + '=')); return a && a.split('=')[1]; };
const ONLY = arg('only') ? arg('only').split(',') : null, VERB = process.argv.includes('--verbose');
const OUT = path.join(ROOT, 'tools/out/hospital'); fs.mkdirSync(OUT, { recursive: true });
const SAVE = o => ({ version: 1, free: true, progress: 12, shifts: 6, shells: 300, who: { name: 'Аня', g: 'f', asked: true },
  pet: { name: 'Тюпа', f: true, coat: 'mint', stage: 2, xp: 200, played: true, finds: ['a'], needs: { food: 1, fun: 1, sleep: 1, bath: 1 } },
  story: { open: 8, fest: [1], seen: [0, 1, 2, 3, 4, 5, 6, 7], sa: true }, storm: { st: 4 }, home: { v: true },
  adv: { tips: ['ch1', 'isle', 'islfish', 'joy'] }, coop: { wins: 3, resc: { wins: 3, lv: { bay: 1, fest: 1 } } }, pt: { blot: true, bear: true }, hol: ['newyear-2026', 'newyear-2027'], ...o });
const SAME = () => { const pf = patientFor; patientFor = n => { let r = 11; const m = Math.random; Math.random = () => (r = (r*16807) % 2147483647)/2147483647; const p = pf(n); Math.random = m; return p; }; };
const SEED = () => { let r = 7; Math.random = () => (r = (r*16807) % 2147483647)/2147483647; };   // один и тот же пациент на обоих снимках

const F = {
  async path({ mk, ok }){
    const { page, S, shot } = await mk('hosp'); await S.isle();
    await page.evaluate(() => { window.__fl = 0; const f = flash; flash = () => { window.__fl++; f(); }; window.__jump = 0; const p = camera.position.clone(); let t0 = now; const g = () => { if(now > t0) window.__jump = Math.max(window.__jump, camera.position.distanceTo(p)/(now - t0)); t0 = now; p.copy(camera.position); requestAnimationFrame(g); }; g(); });
    ok(await page.evaluate(() => { const o = islRoot.userData.pl.hosp.pos; return Math.hypot(ISL_POS.x + o.x, ISL_POS.z + o.z) < 6 && islTerrain(HOSP_AT[0], HOSP_AT[1] - 4.3) > 0.2 && [-7.5, -3.4, 3.5, 9].every(x => islTerrain(HOSP_AT[0] + x, HOSP_AT[1] + 0.3) < -0.3) && [-3, 0, 3].every(x => islTerrain(HOSP_AT[0] + x, HOSP_AT[1] + 5) < -0.3); }), 'крыльцо на суше; слева, справа и впереди льдины — море');
    await S.walk(); ok(await S.until(() => ISL.near && ISL.near.k === 'hosp'), 'дошла до крыльца сама'); await page.waitForTimeout(500); const b = await S.box('.isl-go button'); ok(b && b.free && b.h >= 48, `кнопка «Больница» не меньше 48px (${b && b.h | 0})`);
    await page.evaluate(() => { window.__jump = 0; }); await S.tap('.isl-go button');
    ok(await S.until(() => !petMode && S && S.stage === 'arriving'), 'вошла: пациент плывёт'); await page.waitForTimeout(1500);
    ok(await page.evaluate(() => window.__fl === 0 && window.__jump < 45 && camOff.length() < 0.1), `камера приблизилась плавно, без вспышки (до ${await page.evaluate(() => window.__jump.toFixed(0))} м/с)`);
    ok(await page.evaluate(() => petSeal.root.position.distanceTo(HI_SEAT) < 0.1 && !petSeal.bubble.visible), 'малыш сидит рядом');
    ok(await S.until(() => S.stage === 'diagnose' && !mgRoot.hidden && S.seal.root.position.length() < 0.3, 9000), 'пациент на льдине, лупа'); await page.waitForTimeout(900);
    const st = () => page.evaluate(() => JSON.stringify([S.p.name, S.stage, S.found.size, mgHintEl.textContent, busy])), a = await st();
    await page.evaluate(() => { window.__jump = 0; }); await S.tap('#btnPet'); ok(await S.until(() => !!ISL, 4000), 'ушла посреди лупы — гуляет'); await page.waitForTimeout(1800);
    const c = await page.evaluate(() => { const o = islRoot.userData.pl.hosp.pos, r = S.seal.root; return { d: Math.hypot(ISL.R.pos.x - o.x, ISL.R.pos.z - o.z), fl: window.__fl, j: window.__jump, see: r.visible && r.position.length() < 0.3, go: ISL.go.textContent, name: S.p.name }; });
    ok(c.d < 1.5 && c.fl === 0 && c.j < 45, `она у крыльца, без вспышки (${c.d.toFixed(2)} м, до ${c.j.toFixed(0)} м/с)`); ok(c.see && c.go.includes(c.name), `пациента видно с острова, кнопка зовёт: «${c.go}»`); await shot('path-exit');
    await page.evaluate(() => { ISL.R.goal = null; ISL.R.key.set(0.3, 0, -1); }); await page.waitForTimeout(700); ok(await page.evaluate(d => { ISL.R.key.set(0, 0, 0); const o = islRoot.userData.pl.hosp.pos; return Math.hypot(ISL.R.pos.x - o.x, ISL.R.pos.z - o.z) > d + 0.8; }, c.d), 'от крыльца можно идти дальше');
    await S.at(); await S.tap('.isl-go button'); await S.until(() => !petMode); await page.waitForTimeout(1200); ok(await st() === a, 'вернулась — лечение с того же мига');
    // долечить: шаги подменяем (их проходит island1.js --hosp), объятие и одеяло — настоящие
    await page.evaluate(() => { mgClose(); tweens.length = 0; unfocusCam(); setBusy(false); S.done = new Set(S.needs); S.stage = 'hug'; renderCard(); $('#tools').hidden = true; hug(); }); await S.hug();
    ok(await S.until(() => !$('#cured').hidden, 20000), 'вылечен и уложен'); ok(await page.evaluate(() => save.progress === 13), 'засчитан один раз');
    await S.tap('#btnNext'); await page.waitForTimeout(2600); await S.tap('#btnPet'); ok(await S.until(() => !!ISL), 'ушла, пока приплывает следующий'); await page.waitForTimeout(1300);
    ok(await page.evaluate(() => { const o = islRoot.userData.pl.hosp.pos, r = S.seal.root; return Math.hypot(ISL.R.pos.x - o.x, ISL.R.pos.z - o.z) < 1.5 && !window.__fl && (!r.visible || r.position.length() < 0.3); }), 'снова у крыльца; никто не завис в прыжке'); await shot('path-next');
    await S.at(); await S.tap('.isl-go button'); ok(await S.until(() => S && S.stage === 'diagnose' && S.seal.root.visible, 15000), 'следующий пациент ждёт осмотра');
    await S.tap('#btnPet'); await S.until(() => !!ISL); await page.waitForTimeout(700); await S.tap('#btnRunHome'); ok(await S.until(() => !ISL && petMode && !busy, 9000) && await page.evaluate(() => petSeal.root.position.distanceTo(PET_SPOT) < 0.1), '🏠 — домой, в уголок');
    await page.waitForTimeout(700); await page.evaluate(() => { stGo('slide'); }); ok(await S.until(() => document.body.classList.contains('slide-on') || !!document.querySelector('.mg-panel'), 9000) && await page.evaluate(() => camera.position.length() > 1000 || !mgRoot.hidden), 'другие игры открываются');
  },
  async view({ mk, ok }){   // подход: больница целиком над кнопкой и крупно, стрелка не на подписи; в лечении дальнего острова нет, после — всё на месте
    await Promise.all([[375, 812], [360, 640], [1280, 800], [812, 375]].map(async ([width, height]) => {
      const t = `${width}×${height}`, { page, S, shot } = await mk('hosp', SAVE(), { width, height }); await page.evaluate(SAME); await S.isle(); const n0 = await page.evaluate(() => islRoot.children.length);
      const see = async what => {
        const q = await page.evaluate(() => {
          const r = e => { const b = e.getBoundingClientRect(); return { l: b.left, r: b.right, t: b.top, b: b.bottom }; }, pts = []; for(let i = 0; i < 24; i++) pts.push(toScreen(new THREE.Vector3(Math.cos(i*0.2618)*3.4, 0, Math.sin(i*0.2618)*3.4))); pts.push(toScreen(new THREE.Vector3(-1.7, 2.65, -2)));
          const xs = pts.map(p => p.x), ys = pts.map(p => p.y), l = islRoot.userData.pl.hosp.lbl, c = toScreen(l.getWorldPosition(new THREE.Vector3())), u = toScreen(l.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0))), m = Math.abs(c.y - u.y)*2, a = ISL.arrow.hidden ? null : r(ISL.arrow);
          const lb = { l: c.x - m*1.6, r: c.x + m*1.6, t: c.y - m*0.4, b: c.y + m*0.4 }, vis = l.material.opacity > 0.05, pill = r(ISL.qEl), me = toScreen(petSeal.root.position.clone().add(new THREE.Vector3(0, 0.6, 0))), hit = (a, b) => a.l < b.r && a.r > b.l && a.t < b.b && a.b > b.t;
          return { x0: Math.min(...xs), x1: Math.max(...xs), y0: Math.min(...ys), y1: Math.max(...ys), go: r(ISL.go).t, arr: !!a, cross: !!a && vis && hit(a, lb), under: vis && hit(pill, lb), vis, lb, me, W: innerWidth, H: innerHeight };
        });
        ok(q.x0 > 0 && q.x1 < q.W && q.y0 > 50 && q.y1 < q.go, `${t}, ${what}: больница целиком над кнопкой (${q.x0 | 0}…${q.x1 | 0} из ${q.W}, ${q.y0 | 0}…${q.y1 | 0}, кнопка с ${q.go | 0})`);
        ok((q.x1 - q.x0)/Math.min(q.W, q.H*0.8) > 0.6, `${t}, ${what}: крупно (${(100*(q.x1 - q.x0)/q.W).toFixed(0)}% ширины)`);
        ok(!q.cross, `${t}, ${what}: стрелка не на подписи`); ok(!q.under && (!q.vis || q.lb.l > 0 && q.lb.r < q.W && q.lb.t > 0) && q.me.x > 0 && q.me.x < q.W && q.me.y > 0 && q.me.y < q.go, `${t}, ${what}: малыш в кадре, подпись ${q.vis ? 'видна и не под наклейкой' : 'погасла'}`);
      };
      await S.walk(); await S.until(() => ISL.near && ISL.near.k === 'hosp'); await page.waitForTimeout(1800); await S.quiet(); await shot(`view-${width}-1`); await see('подошли');
      // стрелка в любую сторону не ложится на подпись
      ok(await page.evaluate(() => { const l = islRoot.userData.pl.hosp.lbl, c = toScreen(petSeal.root.position.clone().add(new THREE.Vector3(0, 0.6, 0))), q = toScreen(l.getWorldPosition(new THREE.Vector3())), u = toScreen(l.getWorldPosition(new THREE.Vector3()).add(new THREE.Vector3(0, 0.5, 0))), m = Math.abs(q.y - u.y)*2; for(let i = 0; i < 72; i++){ const a = i*Math.PI/36, r = hiArrowR(c, a) - 5; if(Math.abs(c.x + Math.sin(a)*r - q.x) < m*1.6 + 12 && Math.abs(c.y - Math.cos(a)*r - q.y) < m*0.4 + 12) return false; } return true; }), `${t}: стрелка обходит подпись со всех сторон`);
      await S.tap('.isl-go button'); await S.until(() => S && S.stage === 'diagnose' && !mgRoot.hidden, 15000); await page.waitForTimeout(1500); await shot(`view-${width}-2`);
      ok(await page.evaluate(() => hiFar.on && hiFar.box.children.length > 100), `${t}: пока лечим, дальнего острова на сцене нет`);
      await page.evaluate(() => { mgClose(); tweens.length = 0; S.p.ail.forEach(a => S.found.add(a)); S.stage = 'treat'; renderCard(); unfocusCam(); setBusy(false); }); await page.waitForTimeout(1900); await S.quiet(); await shot(`view-${width}-3`);
      await S.tap('#btnPet'); await S.until(() => !!ISL); await page.waitForTimeout(2600); await shot(`view-${width}-4`); await see('вышли посреди лечения');
      ok(await page.evaluate(n => !hiFar.on && !hiFar.box.children.length && islRoot.children.length === n && hiFar.lamps.every(l => l.visible && l.scale.x === 1), n0), `${t}: после выхода остров весь на месте`);
    }));
  },
  async first({ mk, ok }){
    const { page, S, shot } = await mk('hosp'); await page.evaluate(() => $('#btnStart').click()); ok(await S.until(() => S && S.stage === 'diagnose', 15000), '«Начать смену» — сразу лечим'); await page.waitForTimeout(600); await shot('first');
    await S.tap('#btnPet'); ok(await S.until(() => !!ISL), 'выход — на остров'); await page.waitForTimeout(1900); ok(await page.evaluate(() => { const o = islRoot.userData.pl.hosp.pos; return Math.hypot(ISL.R.pos.x - o.x, ISL.R.pos.z - o.z) < 1.5; }), 'к крыльцу');
    await S.tap('#btnRunHome'); await S.until(() => !ISL && petMode && !busy, 9000); await page.waitForTimeout(900); await shot('corner');
    await page.evaluate(() => { window.__fl = 0; const f = flash; flash = () => { window.__fl++; f(); }; }); await S.tap('#btnPet'); await S.until(() => !petMode); await page.waitForTimeout(2200);
    ok(await page.evaluate(() => window.__fl === 0 && petSeal.root.position.distanceTo(HI_SEAT) < 0.1 && S.stage === 'diagnose'), 'из уголка в больницу — без вспышки, малыш пришёл следом');
    const n = await mk('hosp', SAVE({ pet: null, progress: 0, shifts: 0, story: undefined, adv: { tips: ['ch1'] } })); await n.page.evaluate(() => { btFirstDay = async () => {}; $('#btnStart').click(); }); ok(await n.S.until(() => S && S.stage === 'diagnose', 15000), 'новичок без малыша лечит там же'); await n.shot('newbie');
  },
  async event({ mk, ok }){
    const { page, S, shot } = await mk('hosp'); await page.evaluate(() => $('#btnStart').click()); await S.until(() => S && S.stage === 'diagnose', 15000);
    const ev = async (n, wait) => { await page.evaluate(n => { mgClose(); tweens.length = 0; if(S) scene.remove(S.seal.root); S = null; $('#card').hidden = true; $('#tools').hidden = true; setBusy(true); window[n === 'pup' ? '__p' : '__n'] = 1; (n === 'pup' ? evPup : evNet)(); }, n); await page.waitForTimeout(wait); };
    const see = () => page.evaluate(() => ({ me: petSeal.root.visible, ex: [...extraSeals].map(p => [p.root.visible, +p.root.position.length().toFixed(1)]) }));
    await ev('pup', 900); let a = await see(); ok(!a.me && a.ex[0][0], 'малыш в гости: он один, не двое'); await S.tap('#btnPet'); await S.until(() => !!ISL); await page.waitForTimeout(600); a = await see(); ok(a.me && !a.ex[0][0], '…на прогулке тоже один');
    await S.at(); await S.tap('.isl-go button'); await S.until(() => !petMode); ok(await S.until(() => !!document.querySelector('.hug-ring'), 9000), '…вернулась — событие продолжилось'); await shot('event-pup');
    await page.evaluate(() => { extraSeals.forEach(p => scene.remove(p.root)); extraSeals.clear(); }); await page.waitForTimeout(200); ok((await see()).me, '…уплыл — малыш снова у скамейки');
    await ev('net', 1500); a = await see(); ok(a.me && a.ex[0][0], '«Скорая»: малыш на месте, пациент плывёт'); await S.tap('#btnPet'); await S.until(() => !!ISL); await page.waitForTimeout(400); ok(!(await see()).ex[0][0], '…ушла — никто не завис в прыжке');
    await S.at(); await S.tap('.isl-go button'); await S.until(() => !petMode); ok(await S.until(() => [...extraSeals][0].root.visible && !mgRoot.hidden && [...extraSeals][0].root.position.length() < 0.5, 12000), '…вернулась — «Скорая» продолжилась'); await page.waitForTimeout(900); await shot('event-net');
  },
  async duo({ mk, ok }){
    const { page, S, shot } = await mk('hosp'), g = await mk('hosp', SAVE({ who: { name: 'Папа', g: 'm', asked: true }, pet: { name: 'Пух', f: false, coat: 'sky', stage: 2, played: true, finds: [] } })), guest = g.page;
    for(const p of [page, guest]) await p.evaluate(() => { $('#btnIntroPet').click(); }); await page.waitForTimeout(1500);
    const wire = async (from, to, h) => { await from.exposeFunction('__relay', s => to.evaluate(m => { const f = net.on[m.t]; if(f) f(m); }, JSON.parse(s)).catch(() => {})); await from.evaluate(h => { net.conn = { open: true, send: m => window.__relay(JSON.stringify(m)) }; net.peer = { destroyed: false, disconnected: false, destroy(){}, reconnect(){} }; net.host = h; }, h); };
    await wire(page, guest, true); await wire(guest, page, false);
    await page.evaluate(() => { visitHost({ name: 'Пух', coat: 'sky', stage: 2, f: false, want: 'visitor' }); }); await guest.evaluate(() => { visitGuest({ name: 'Тюпа', coat: 'mint', stage: 2, f: true, want: 'visit' }); }); await page.waitForTimeout(4000);
    await page.evaluate(() => { funPre = 'isle'; petDo('fun'); }); ok(await g.S.until(() => !!(ISL && ISL.guest), 15000), 'гуляют вдвоём'); await page.waitForTimeout(900);
    await S.at(); await S.tap('.isl-go button'); await S.until(() => !petMode); ok(await g.S.until(() => !ISL && V && V.view && /больниц/i.test(mgHintEl.textContent), 9000), 'гость не выкинут и видит подпись про больницу'); await guest.waitForTimeout(1500); await shot('duo-host'); await g.shot('duo-guest');
    await S.tap('#btnPet'); ok(await S.until(() => !!ISL) && await g.S.until(() => !!(ISL && ISL.guest), 15000), 'хозяйка вышла — гость снова с ней'); ok(await page.evaluate(() => !!V) && await guest.evaluate(() => !!V), 'визит не закрывался');
  },
  async off({ mk, ok }){
    const { page, S } = await mk(''); await S.isle();
    ok(await page.evaluate(() => !HOSP_ISL && ISL_POS.x === -1400 && ISL_POS.z === 1400 && water.visible && ISL_PL.hosp.x === -22 && ISL_FLAT.length === 4 && IDE_PATHS[0][3][0] === -22 && ST_PLACES.hosp.x === 22), 'остров, знак, тропинка и карта — на старых местах');
    await page.evaluate(() => { window.__fl = 0; const f = flash; flash = () => { window.__fl++; f(); }; }); await S.at(); await S.tap('.isl-go button'); await S.until(() => !petMode); await page.waitForTimeout(600);
    ok(await page.evaluate(() => window.__fl === 2 && !islRoot.visible && petSeal.root.position.distanceTo(PET_SPOT) < 0.1 && scene.fog.far === 58), 'переход со вспышкой, острова в больнице не видно, малыш дома');
  },
  async perf({ mk, ok }){
    const rows = {};
    for(const q of ['', 'hosp']){
      const { page, S } = await mk(q), cdp = await page.context().newCDPSession(page); await page.evaluate(SEED);
      await page.evaluate(() => $('#btnStart').click()); await S.until(() => S && S.stage === 'diagnose' && !mgRoot.hidden, 15000); await page.waitForTimeout(1500);
      const m = async name => { await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 }); const r = await page.evaluate(async () => { const gl = renderer.getContext(), px = new Uint8Array(4), ts = []; for(let i = 0; i < 90; i++){ await new Promise(requestAnimationFrame); const t0 = performance.now(); frame(t0); gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); return { calls: renderer.info.render.calls, tris: renderer.info.render.triangles, med: +ts[45].toFixed(1), p95: +ts[85].toFixed(1) }; }); await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 }); (rows[name] = rows[name] || []).push(r); };
      await m('крупный план (лупа)'); await page.evaluate(() => { unfocusCam(); }); await page.waitForTimeout(1500); await m('общий план');
      await S.tap('#btnPet'); await page.waitForTimeout(600); await S.until(() => petMode); if(!q){ await page.waitForTimeout(600); await m('уголок (уже в игре)'); await page.evaluate(() => $('#btnGoIsle').click()); } else { await S.until(() => !!ISL); await page.waitForTimeout(2000); await m('у крыльца'); } if(!q){ await S.until(() => !!ISL); await page.waitForTimeout(1500); await m('прогулка (уже в игре)'); }
    }
    for(const [k, v] of Object.entries(rows)) console.log(`    ${k}: ` + v.map(r => `${r.calls} выз., ${(r.tris/1000).toFixed(0)}k тр., кадр ${r.med} мс (p95 ${r.p95})`).join('  →  '));
    ok(rows['крупный план (лупа)'].length === 2, 'замерено');
  },
  async sheet({ mk, ok }){
    await Promise.all(['', 'hosp'].map(async q => {
      const t = q ? 'new' : 'old', { page, S, shot } = await mk(q); await S.isle(); await page.evaluate(SAME); await page.evaluate(() => { const o = islRoot.userData.pl.hosp.pos; ISL.R.pos.set(o.x + 2.4, 0.25, o.z - 3.2); ISL.R.vel.set(0, 0, 0); }); await page.waitForTimeout(3800); await S.walk(); await S.until(() => ISL.near && ISL.near.k === 'hosp'); await page.waitForTimeout(1000); await shot(`${t}-1`);
      await S.tap('.isl-go button'); await page.waitForTimeout(q ? 420 : 320); await shot(`${t}-2`); await S.until(() => S && S.stage === 'diagnose' && !mgRoot.hidden, 15000); await page.waitForTimeout(1800); await S.quiet(); await shot(`${t}-3`);
      await page.evaluate(() => { const all = S.p.ail; mgClose(); tweens.length = 0; all.forEach(a => S.found.add(a)); S.stage = 'treat'; renderCard(); unfocusCam(); setBusy(false); }); await page.waitForTimeout(1900); await S.quiet(); await shot(`${t}-4`);
      const k = await page.evaluate(() => ['bandage', 'thermo', 'scarf', 'fish', 'medicine'].find(k => S.needs.includes(k))); await S.tap('#tool-' + k); await S.until(() => !mgRoot.hidden); await page.waitForTimeout(1800); await shot(`${t}-5`);
      await S.tap('#btnPet'); await S.until(() => !!ISL); await page.waitForTimeout(2100); await shot(`${t}-6`);
    }));
    for(const q of ['', 'hosp']){ const { page, S, shot } = await mk(q, SAVE(), { width: 1280, height: 800 }); await page.evaluate(SAME); await page.evaluate(() => $('#btnStart').click()); await S.until(() => S && S.stage === 'diagnose' && !mgRoot.hidden, 15000); await page.evaluate(() => { mgClose(); tweens.length = 0; S.p.ail.forEach(a => S.found.add(a)); S.stage = 'treat'; renderCard(); unfocusCam(); setBusy(false); }); await page.waitForTimeout(1900); await S.quiet(); await shot(`${q ? 'new' : 'old'}-wide`); }
    const r = require('child_process').spawnSync('python', [path.join(__dirname, 'hospsheet.py'), OUT], { encoding: 'utf8' }); ok(r.status === 0, 'лист собран ' + (r.stderr || ''));
  }
};

(async () => {
  const { srv, port } = await serve(), browser = await launch(findPlaywright()); let failed = 0;
  const run = async name => {
    const t0 = Date.now(), res = [], ctxs = [], ok = (c, m) => { res.push(!!c); if(VERB || !c) console.log(`    ${c ? '·' : '✗'} ${name}: ${m}`); };
    const mk = async (q, save = SAVE(), vp = { width: 375, height: 812 }) => {
      const ctx = await browser.newContext({ viewport: vp, hasTouch: vp.width < 800 }); ctxs.push(ctx); await ctx.addInitScript(s => { try{ if(!localStorage.getItem('sh.save')){ localStorage.setItem('sh.save', JSON.stringify(s)); localStorage.setItem('sh.lang', 'ru'); } }catch(e){} }, save);
      const page = await ctx.newPage(); page.on('pageerror', e => ok(false, `ошибка на странице: ${e.stack.split('\n').slice(0, 3).join(' | ')}`));
      await page.goto(`http://127.0.0.1:${port}/?test=1${q ? '&hosp=island' : ''}`, { waitUntil: 'domcontentloaded' }); await page.waitForFunction(() => typeof $ === 'function' && !$('#intro').hidden, null, { timeout: 30000 }); await page.waitForTimeout(700); await page.evaluate(() => { btCheck = () => false; stCheck = () => {}; });
      const S = {
        until: (fn, t = 8000) => page.waitForFunction(fn, null, { timeout: t }).then(() => true).catch(() => false),
        box: q => page.evaluate(q => { const e = [...document.querySelectorAll(q)].find(x => x.getClientRects().length); if(!e) return null; const r = e.getBoundingClientRect(), x = r.x + r.width/2, y = r.y + r.height/2, t = document.elementFromPoint(x, y); return { x, y, h: r.height, free: !!t && (t === e || e.contains(t)), by: t && (t.id || t.className) }; }, q),
        async tap(q){ await page.waitForSelector(q, { state: 'visible', timeout: 6000 }); await page.waitForTimeout(120); const b = await S.box(q); if(!b.free) ok(false, `кнопка ${q} закрыта: ${b.by}`); await page.mouse.click(b.x, b.y); },
        quiet: () => page.evaluate(() => { $('#toast').hidden = true; }),
        isle: async () => { await page.evaluate(() => $('#btnIntroIsle').click()); await S.until(() => !!ISL); await page.waitForTimeout(900); },
        walk: () => page.evaluate(() => { const o = islRoot.userData.pl.hosp; ISL.R.goal = { p: () => o.pos, r: 0.6 }; if(Math.hypot(ISL.R.pos.x - o.pos.x, ISL.R.pos.z - o.pos.z) > 9) ISL.R.pos.set(o.pos.x + 3, 0.25, o.pos.z - 7); }),
        at: async () => { await page.evaluate(() => { const o = islRoot.userData.pl.hosp; ISL.R.goal = null; ISL.R.pos.set(o.pos.x + 0.3, o.pos.y, o.pos.z); ISL.R.vel.set(0, 0, 0); ISL.near = null; }); await S.until(() => ISL.near && ISL.near.k === 'hosp' && !ISL.go.hidden); },
        async hug(){ await page.waitForSelector('.hug-ring', { timeout: 9000 }); await page.waitForTimeout(400); const r = await S.box('.hug-ring'); await page.mouse.move(r.x + 20, r.y); await page.mouse.down(); for(let a = 0; a < 90 && await page.evaluate(() => S.stage === 'hug'); a++){ await page.mouse.move(r.x + Math.cos(a*0.5)*30, r.y + Math.sin(a*0.5)*30); await page.waitForTimeout(45); } await page.mouse.up();
          await page.waitForSelector('.blanket-pull', { timeout: 15000 }); await page.waitForTimeout(400); const b = await S.box('.blanket-pull'); await page.mouse.move(b.x, b.y); await page.mouse.down(); await page.mouse.move(b.x, b.y - 420, { steps: 12 }); await page.waitForTimeout(100); await page.mouse.up(); }
      };
      return { page, S, shot: n => page.screenshot({ path: path.join(OUT, n + '.png') }) };
    };
    try{ await F[name]({ mk, ok }); }catch(e){ ok(false, 'сценарий упал: ' + e.stack.split('\n').slice(0, 3).join(' | ')); }
    const bad = res.filter(r => !r).length; failed += bad; console.log(`${bad ? '✗' : '✓'} ${name} (${res.length - bad}/${res.length}), ${((Date.now() - t0)/1000).toFixed(0)} с`);
    for(const c of ctxs) await c.close();
  };
  const names = Object.keys(F).filter(n => !ONLY || ONLY.includes(n)), solo = names.filter(n => n === 'perf'), rest = names.filter(n => n !== 'perf');
  await Promise.all([0, 1].map(async () => { while(rest.length) await run(rest.shift()); }));   // по два сразу; замер скорости — отдельно
  for(const n of solo) await run(n);
  await browser.close(); srv.close(); console.log(failed ? `\nне сошлось проверок: ${failed}` : '\nВсё сошлось ✓'); process.exit(failed ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
